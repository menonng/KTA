//! The lie of the land (web/src/render/terrain.ts). The physics stay on the flat local plane;
//! the screen lifts every vertex by the height field T. A building is lifted by one height for
//! all of it, its pad, so its roof and its rows of windows stay level. The pad is the ground where
//! the building meets its street (`pad_on`): doors, shop fronts and signs stand clear of the land;
//! downhill walls stand on a plinth. The core meshes the buildings, so it keeps the field to give
//! every building vertex its pad (`MeshBuf::pad`).

use crate::data::{road, MapData, ONEWAY};
use crate::geom::P2;

/// How far the uphill side of a building may sink below the land (m). Until 2026-12-17 a pad was
/// the lowest corner whatever the slope, and the uphill walls of big buildings on steep ground
/// went up to 25 m into the hill.
pub const SINK: f32 = 2.5;
/// How far the land may cover a wall that faces a street (m), and a wall that faces none. With
/// SINK alone (until 2026-12-22) 43,000 buildings stood more than 0.6 m deep in their own street,
/// doors and shop fronts and all.
pub const SINK_STREET: f32 = 0.1;
pub const SINK_BACK: f32 = 1.0;

/// Where the streets are, as a bitmap of 4 m squares: within `REACH` of a carriageway's or a
/// walking street's edge.
pub struct Streets {
    x0: f32,
    z0: f32,
    nx: usize,
    bits: Vec<u64>,
}

const SQ: f32 = 4.0;
/// A wall this near a street's edge faces it (a pavement and a front yard).
const REACH: f32 = 7.0;

impl Streets {
    pub fn new(m: &MapData) -> Self {
        let (mut lo, mut hi) = ([f32::MAX; 2], [f32::MIN; 2]);
        for p in m.buildings.iter().flat_map(|b| b.pts.iter()) {
            for k in 0..2 {
                lo[k] = lo[k].min(p[k]);
                hi[k] = hi[k].max(p[k]);
            }
        }
        if lo[0] > hi[0] {
            return Streets { x0: 0.0, z0: 0.0, nx: 0, bits: Vec::new() };
        }
        let (nx, nz) = (((hi[0] - lo[0]) / SQ) as usize + 1, ((hi[1] - lo[1]) / SQ) as usize + 1);
        let mut s = Streets { x0: lo[0], z0: lo[1], nx, bits: vec![0; (nx * nz + 63) / 64] };
        for (ri, r) in m.roads.iter().enumerate() {
            // (nothing opens onto a motorway, a deck or a footpath)
            if r.kind & !ONEWAY == road::FOOTWAY || m.ext(ri).flags & (crate::data::ext::MOTORROAD | crate::data::ext::BRIDGE) != 0 {
                continue;
            }
            let w = r.width * 0.5 + REACH;
            for q in r.pts.windows(2) {
                let (a, b) = (q[0], q[1]);
                let d = [b[0] - a[0], b[1] - a[1]];
                let l2 = d[0] * d[0] + d[1] * d[1];
                let at = |v: f32, o: f32, n: usize| (((v - o) / SQ).floor().max(0.0) as usize).min(n - 1);
                for j in at(a[1].min(b[1]) - w, s.z0, nz)..=at(a[1].max(b[1]) + w, s.z0, nz) {
                    for i in at(a[0].min(b[0]) - w, s.x0, nx)..=at(a[0].max(b[0]) + w, s.x0, nx) {
                        let c = [s.x0 + (i as f32 + 0.5) * SQ - a[0], s.z0 + (j as f32 + 0.5) * SQ - a[1]];
                        let t = if l2 > 0.0 { ((c[0] * d[0] + c[1] * d[1]) / l2).clamp(0.0, 1.0) } else { 0.0 };
                        let (ex, ez) = (c[0] - d[0] * t, c[1] - d[1] * t);
                        if ex * ex + ez * ez <= w * w {
                            s.bits[(j * nx + i) >> 6] |= 1 << ((j * nx + i) & 63);
                        }
                    }
                }
            }
        }
        s
    }

    pub fn at(&self, p: P2) -> bool {
        let (i, j) = ((p[0] - self.x0) / SQ, (p[1] - self.z0) / SQ);
        if i < 0.0 || j < 0.0 || i as usize >= self.nx {
            return false;
        }
        let k = j as usize * self.nx + i as usize;
        self.bits.get(k >> 6).is_some_and(|w| w >> (k & 63) & 1 == 1)
    }
}

/// A height field on a regular grid: point (i, j) at (x0 + i * step, z0 + j * step), row z.
#[derive(Clone, Debug, Default, PartialEq)]
pub struct Terrain {
    pub x0: f32,
    pub z0: f32,
    pub step: f32,
    pub nx: usize,
    pub nz: usize,
    /// T per point (m above the riverside streets).
    pub t: Vec<f32>,
    /// Points where the field deep underground differs from what `deep` works out, and by how much
    /// (tools/world/road_level.py: level across the road tunnels under the hills).
    pub deeper: Vec<(u32, f32)>,
}

impl Terrain {
    /// `t`: the heights, then for each of `deeper` its point and its difference.
    pub fn new(x0: f32, z0: f32, step: f32, nx: usize, nz: usize, mut t: Vec<f32>) -> Option<Self> {
        if nx < 2 || nz < 2 || step <= 0.0 || t.len() < nx * nz || (t.len() - nx * nz) % 2 != 0 {
            return None;
        }
        let deeper = t[nx * nz..].chunks(2).map(|q| (q[0] as u32, q[1])).filter(|q| (q.0 as usize) < nx * nz).collect();
        t.truncate(nx * nz);
        Some(Terrain { x0, z0, step, nx, nz, t, deeper })
    }

    /// The land for the check programs in examples/, as the game loads it: <region>.terrain.bin
    /// beside the tiles directory. `LAND=<file>` reads another, `LAND=off` leaves the land flat.
    pub fn for_check(tiles_dir: &str, region: &str) -> Option<Self> {
        let path = match std::env::var("LAND") {
            Ok(v) if v == "off" || v == "0" => {
                eprintln!("land: flat");
                return None;
            }
            Ok(v) => std::path::PathBuf::from(v),
            Err(_) => std::path::Path::new(tiles_dir.trim_end_matches('/')).parent().unwrap_or(std::path::Path::new("")).join(format!("{region}.terrain.bin")),
        };
        eprintln!("land: {}", path.display());
        Some(Terrain::from_bin(&std::fs::read(&path).unwrap_or_else(|e| panic!("{}: {e} (LAND=off for none)", path.display()))).expect("terrain"))
    }

    /// Decode a <region>.terrain.bin ('KTAT', version, x0, z0, step, nx, nz, unit, base, then
    /// nx * nz uint16 heights in `unit` m, then the blocks 'RIVR' and 'DEEP'; as
    /// web/src/render/terrain.ts loadTerrain).
    pub fn from_bin(b: &[u8]) -> Option<Self> {
        if b.len() < 36 || &b[0..4] != b"KTAT" {
            return None;
        }
        let f = |o: usize| f32::from_le_bytes([b[o], b[o + 1], b[o + 2], b[o + 3]]);
        let u = |o: usize| u32::from_le_bytes([b[o], b[o + 1], b[o + 2], b[o + 3]]) as usize;
        let (nx, nz, unit) = (u(20), u(24), f(28));
        if b.len() < 36 + nx * nz * 2 {
            return None;
        }
        let mut t: Vec<f32> = (0..nx * nz).map(|k| u16::from_le_bytes([b[36 + k * 2], b[37 + k * 2]]) as f32 * unit).collect();
        let mut o = 36 + nx * nz * 2;
        if b.get(o..o + 4) == Some(b"RIVR") {
            o += 4 + (nx * nz + 7) / 8;
        }
        if b.get(o..o + 4) == Some(b"DEEP") {
            for q in b[o + 8..].chunks_exact(6).take(u32::from_le_bytes([b[o + 4], b[o + 5], b[o + 6], b[o + 7]]) as usize) {
                t.push(u32::from_le_bytes([q[0], q[1], q[2], q[3]]) as f32);
                t.push(i16::from_le_bytes([q[4], q[5]]) as f32 * unit);
            }
        }
        Terrain::new(f(8), f(12), f(16), nx, nz, t)
    }

    /// T at (x, z): bilinear, clamped at the edges, the same way as the shader (ktaTerrS).
    pub fn at(&self, x: f32, z: f32) -> f32 {
        let gx = ((x - self.x0) / self.step).clamp(0.0, self.nx as f32 - 1.001);
        let gz = ((z - self.z0) / self.step).clamp(0.0, self.nz as f32 - 1.001);
        let (i, j) = (gx.floor() as usize, gz.floor() as usize);
        let (fx, fz) = (gx - i as f32, gz - j as f32);
        let k = j * self.nx + i;
        let (a, b, c, d) = (self.t[k], self.t[k + 1], self.t[k + self.nx], self.t[k + self.nx + 1]);
        let top = a + (b - a) * fx;
        let bot = c + (d - c) * fx;
        top + (bot - top) * fz
    }

    /// The field deep underground (Tu of web/src/render/terrain.ts setTerrain, but for the river).
    pub fn deep(&self) -> Terrain {
        let (nx, nz) = (self.nx, self.nz);
        let blur = |t: &mut Vec<f32>, r: usize| {
            let w = (2 * r + 1) as f32;
            let mut line = Vec::new();
            let mut pass = |t: &mut Vec<f32>, n: usize, at: &dyn Fn(usize) -> usize| {
                line.clear();
                line.extend((0..n).map(|i| t[at(i)]));
                let mut s: f32 = (0..2 * r + 1).map(|i| line[i.saturating_sub(r).min(n - 1)]).sum();
                for i in 0..n {
                    t[at(i)] = s / w;
                    s += line[(i + r + 1).min(n - 1)] - line[i.saturating_sub(r)];
                }
            };
            for j in 0..nz {
                pass(t, nx, &|i| j * nx + i);
            }
            for i in 0..nx {
                pass(t, nz, &|j| j * nx + i);
            }
        };
        let (mut tu, mut near) = (self.t.clone(), self.t.clone());
        for _ in 0..3 {
            blur(&mut tu, 7);
        }
        for _ in 0..2 {
            blur(&mut near, 2);
        }
        for (k, v) in tu.iter_mut().enumerate() {
            *v = v.min(near[k]).min(self.t[k] + 0.5);
        }
        for &(k, d) in &self.deeper {
            tu[k as usize] += d;
        }
        Terrain { t: tu, ..self.clone() }
    }

    /// How far a point `y` m over the street is drawn above where it is (`deep`: `Terrain::deep`).
    pub fn warp(&self, deep: &Terrain, x: f32, y: f32, z: f32) -> f32 {
        let (t, d) = (self.at(x, z), self.at(x, z) - deep.at(x, z));
        t - d * ((-2.0 - y) / d.max(8.0)).clamp(0.0, 1.0)
    }

    /// The local height of what is drawn at height `w` (`warp` undone).
    pub fn local(&self, deep: &Terrain, x: f32, w: f32, z: f32) -> f32 {
        let (mut lo, mut hi) = (w - self.at(x, z).max(deep.at(x, z)) - 0.01, w - self.at(x, z).min(deep.at(x, z)) + 0.01);
        for _ in 0..24 {
            let m = (lo + hi) * 0.5;
            if m + self.warp(deep, x, m, z) < w {
                lo = m;
            } else {
                hi = m;
            }
        }
        (lo + hi) * 0.5
    }

    /// The pad of an outline: the lowest T at its corners, but no more than `SINK` below the
    /// highest: on a steep footprint the uphill side sinks that far (a half-sunk ground floor, as
    /// Seoul's hillside houses have) and the downhill side stands on a plinth (`edge_low`,
    /// `World::plinths`).
    /// As web/src/render/terrain.ts padOf.
    pub fn pad(&self, pts: &[P2]) -> f32 {
        let (mut lo, mut hi) = (f32::INFINITY, f32::NEG_INFINITY);
        for p in pts {
            let t = self.at(p[0], p[1]);
            lo = lo.min(t);
            hi = hi.max(t);
        }
        if lo.is_finite() {
            lo.max(hi - SINK)
        } else {
            0.0
        }
    }

    /// The pad of a building on its streets: as high as the ground at the walls that face one
    /// (less SINK_STREET), and nowhere more than SINK_BACK under the ground behind.
    pub fn pad_on(&self, pts: &[P2], streets: &Streets) -> f32 {
        let (mut hi, mut st, mut lo) = (f32::NEG_INFINITY, f32::NEG_INFINITY, f32::INFINITY);
        for (i, &a) in pts.iter().enumerate() {
            let b = pts[(i + 1) % pts.len()];
            let n = ((b[0] - a[0]).hypot(b[1] - a[1]) / 3.0).ceil().max(1.0) as usize;
            for k in 0..n {
                let u = k as f32 / n as f32;
                let p = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
                let t = self.at(p[0], p[1]);
                hi = hi.max(t);
                lo = lo.min(t);
                if t > st && streets.at(p) {
                    st = t;
                }
            }
        }
        if !lo.is_finite() {
            return 0.0;
        }
        lo.max(hi - SINK_BACK).max(st - SINK_STREET)
    }

    /// The highest T round an outline.
    pub fn highest(&self, pts: &[P2]) -> f32 {
        let mut hi = f32::NEG_INFINITY;
        for (i, &a) in pts.iter().enumerate() {
            let b = pts[(i + 1) % pts.len()];
            let n = ((b[0] - a[0]).hypot(b[1] - a[1]) / 3.0).ceil().max(1.0) as usize;
            for k in 0..n {
                let u = k as f32 / n as f32;
                hi = hi.max(self.at(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u));
            }
        }
        if hi.is_finite() { hi } else { 0.0 }
    }

    /// The lowest T along the edge a -> b (ends and every 3 m between): a plinth under a lifted
    /// wall reaches down this far.
    pub fn edge_low(&self, a: P2, b: P2) -> f32 {
        let l = (b[0] - a[0]).hypot(b[1] - a[1]);
        let n = (l / 3.0).ceil().max(1.0) as usize;
        (0..=n)
            .map(|k| {
                let u = k as f32 / n as f32;
                self.at(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u)
            })
            .fold(f32::INFINITY, f32::min)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn samples_bilinear_and_pads_at_the_lowest_corner() {
        // 3 x 2 grid, 10 m: T rises 1 m per 10 m eastwards, 2 m southwards.
        let t = vec![0.0, 1.0, 2.0, 2.0, 3.0, 4.0];
        let tr = Terrain::new(0.0, 0.0, 10.0, 3, 2, t).unwrap();
        assert!((tr.at(5.0, 0.0) - 0.5).abs() < 1e-4);
        assert!((tr.at(5.0, 5.0) - 1.5).abs() < 1e-4);
        // clamped past the edge
        assert!((tr.at(-50.0, 0.0) - 0.0).abs() < 1e-4);
        assert!(tr.at(100.0, 100.0) > 3.9);
        let pts = [[2.0, 2.0], [8.0, 2.0], [8.0, 8.0], [2.0, 8.0]];
        assert!((tr.pad(&pts) - (0.2 + 0.4)).abs() < 1e-4);
        assert!(Terrain::new(0.0, 0.0, 10.0, 3, 2, vec![0.0; 5]).is_none());
        // what comes after the heights moves the deep field only
        let flat = Terrain::new(0.0, 0.0, 10.0, 3, 2, vec![1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 4.0, -0.5]).unwrap();
        assert!((flat.at(10.0, 9.99) - 1.0).abs() < 1e-3 && (flat.deep().at(10.0, 9.99) - 0.5).abs() < 1e-2);
    }

    #[test]
    fn steep_footprints_sink_no_more_than_sink() {
        // T rises 1 m per m eastwards: a 20 m wide house spans 20 m of rise.
        let t: Vec<f32> = (0..9).map(|k| (k % 3) as f32 * 10.0).collect();
        let tr = Terrain::new(0.0, 0.0, 10.0, 3, 3, t).unwrap();
        let pts = [[0.0, 0.0], [20.0, 0.0], [20.0, 10.0], [0.0, 10.0]];
        let pad = tr.pad(&pts);
        assert!((pad - (20.0 - SINK)).abs() < 0.05); // (the far edge is clamped 0.001 cell in)
        // the downhill (west) wall stands on a plinth down to the ground under it
        assert!(tr.edge_low([0.0, 10.0], [0.0, 0.0]).abs() < 1e-4);
        assert!((tr.edge_low([0.0, 0.0], [20.0, 0.0]) - 0.0).abs() < 1e-4);
    }
}
