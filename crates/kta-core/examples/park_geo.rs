//! Parks and green areas for the whole map (docs/implementation-plan.md (48)): reads the green
//! polygons, the places other layers draw and the mapped points of tools/world/park_osm.py, cuts
//! them back from the buildings, roads and paths of the tiles, lays out each park (planting
//! belts, playgrounds, outdoor gym, pergola, pavilion, benches, lamps, toilets, drinking
//! fountains, name boards, low fences, park trees) and writes web/public/data/<region>.parks.json,
//! which the game loads after its first frames (web/src/render/parks.ts). The tiles are not changed.
//!
//! Usage: park_geo <tiles_dir> <region> <parks.txt> <complexes.json> <out.json>
//!   OBS=<file>   also write every collision box the game will add (x z yaw hw hd h a line), for
//!                lanecheck / drivecheck (PARKOBS=<file>)
//!   VIEW=x,z,half,out.ppm   draw the ground classes round a point (1 px = 1 m)
use kta_core::complex;
use kta_core::data::{road, ONEWAY};
use kta_core::geom::{self, P2};
use std::collections::HashMap;

/// Block size (m): the game builds one block at a time. Divides the 1000 m tiles.
const B: i32 = 250;
const BN: usize = B as usize;

// Ground classes written out (web/src/render/parks.ts `G`).
const OUT: u8 = 0;
const LAWN: u8 = 1;
const DIRT: u8 = 2;
const FOREST: u8 = 3;
const BED: u8 = 4;
const RUBBER: u8 = 5;
const PAVE: u8 = 6;
const COURT: u8 = 7;
const PAD: u8 = 8;
// Working classes (written as OUT).
const ROADC: u8 = 20;
const PATHC: u8 = 21;
const BLD: u8 = 22;
const EXCL: u8 = 23;

const fn green(v: u8) -> bool {
    v >= 1 && v <= 8
}

// Polygon classes (tools/world/park_osm.py).
const C_PARK: u8 = 1;
const C_GARDEN: u8 = 2;
const C_PLAY: u8 = 3;
const C_PITCH: u8 = 4;
const C_GRASS: u8 = 5;
const C_WOOD: u8 = 6;
const C_CEMETERY: u8 = 7;
const C_FITNESS: u8 = 8;

// Park types.
const T_CHILD: u8 = 0;
const T_SMALL: u8 = 1;
const T_NEIGH: u8 = 2;
const T_TRAIL: u8 = 3;
const T_HILL: u8 = 4;

// Items (web/src/render/parks.ts `I`): kind, x, z, yaw, a, b.
const I_BENCH: f32 = 1.0;
const I_LAMP: f32 = 2.0;
const I_PERGOLA: f32 = 3.0;
const I_PAVILION: f32 = 4.0;
const I_FIT: f32 = 5.0;
const I_PLAY: f32 = 6.0;
const I_TOILET: f32 = 7.0;
const I_DRINK: f32 = 8.0;
const I_SIGN: f32 = 9.0;
/// x0 z0 x1 z1 h in place of x z yaw a b.
const I_FENCE: f32 = 10.0;
const I_NET: f32 = 11.0;
const I_TABLE: f32 = 12.0;

/// Fictional park names (docs/brand-bible.md 3.8, web/src/render/parks.ts `NAMES`).
const N_NAMES: u32 = 24;

struct Poly {
    cls: u8,
    sport: u8,
    hint: u8,
    rings: Vec<Vec<P2>>,
    lo: P2,
    hi: P2,
    area: f32,
    per: f32,
    ptype: u8,
}

struct Blk {
    v: Vec<u8>,
    /// Index + 1 of the park polygon a cell belongs to (0: none).
    park: Vec<u32>,
    /// An existing prop obstacle (pole, cabinet) stands on or by the cell.
    prop: Vec<bool>,
    items: Vec<f32>,
    solid: Vec<f32>,
    trees: Vec<(f32, f32, u8, u8)>,
}

struct Raster {
    blocks: HashMap<(i32, i32), Blk>,
}

fn bkey(x: f32, z: f32) -> (i32, i32) {
    ((x / B as f32).floor() as i32, (z / B as f32).floor() as i32)
}

impl Raster {
    fn idx(x: f32, z: f32) -> ((i32, i32), usize) {
        let k = bkey(x, z);
        let i = ((x - (k.0 * B) as f32).floor() as usize).min(BN - 1);
        let j = ((z - (k.1 * B) as f32).floor() as usize).min(BN - 1);
        (k, j * BN + i)
    }
    fn get(&self, x: f32, z: f32) -> u8 {
        let (k, i) = Raster::idx(x, z);
        self.blocks.get(&k).map_or(OUT, |b| b.v[i])
    }
    fn park(&self, x: f32, z: f32) -> u32 {
        let (k, i) = Raster::idx(x, z);
        self.blocks.get(&k).map_or(0, |b| b.park[i])
    }
    fn prop(&self, x: f32, z: f32) -> bool {
        let (k, i) = Raster::idx(x, z);
        self.blocks.get(&k).map_or(false, |b| b.prop[i])
    }
    fn set(&mut self, x: f32, z: f32, v: u8) {
        let (k, i) = Raster::idx(x, z);
        if let Some(b) = self.blocks.get_mut(&k) {
            b.v[i] = v;
        }
    }
}

/// Scanline fill of rings (even-odd) over a grid of cell centres: calls f(i, j) per cell inside.
fn scan(rings: &[Vec<P2>], x0: f32, z0: f32, w: usize, h: usize, mut f: impl FnMut(usize, usize)) {
    let mut xs: Vec<f32> = Vec::new();
    let (mut zlo, mut zhi) = (f32::MAX, f32::MIN);
    for r in rings {
        for p in r {
            zlo = zlo.min(p[1]);
            zhi = zhi.max(p[1]);
        }
    }
    let j0 = ((zlo - z0 - 0.5).floor().max(0.0)) as usize;
    let j1 = (((zhi - z0 - 0.5).ceil()).max(-1.0) as i64).min(h as i64 - 1);
    if j1 < 0 {
        return;
    }
    for j in j0..=(j1 as usize) {
        let z = z0 + j as f32 + 0.5;
        xs.clear();
        for r in rings {
            let n = r.len();
            for e in 0..n {
                let (a, b) = (r[e], r[(e + 1) % n]);
                if (a[1] > z) != (b[1] > z) {
                    xs.push(a[0] + (z - a[1]) / (b[1] - a[1]) * (b[0] - a[0]));
                }
            }
        }
        xs.sort_by(|a, b| a.partial_cmp(b).unwrap());
        for p in xs.chunks_exact(2) {
            let i0 = (p[0] - x0 - 0.5).ceil().max(0.0) as i64;
            let i1 = ((p[1] - x0 - 0.5).floor() as i64).min(w as i64 - 1);
            for i in i0..=i1 {
                f(i as usize, j);
            }
        }
    }
}

fn ring_area(r: &[P2]) -> f32 {
    geom::signed_area(r).abs()
}

fn ring_per(r: &[P2]) -> f32 {
    (0..r.len()).map(|e| geom::dist2(r[e], r[(e + 1) % r.len()]).sqrt()).sum()
}

/// Chamfer distance (m, cell 1 m) to the nearest cell where `src` is true.
fn chamfer(src: &[bool], w: usize, h: usize) -> Vec<f32> {
    let mut d: Vec<f32> = src.iter().map(|&s| if s { 0.0 } else { 1e6 }).collect();
    const D1: f32 = 1.0;
    const D2: f32 = 1.4142;
    for j in 0..h {
        for i in 0..w {
            let k = j * w + i;
            let mut v = d[k];
            if i > 0 {
                v = v.min(d[k - 1] + D1);
            }
            if j > 0 {
                v = v.min(d[k - w] + D1);
                if i > 0 {
                    v = v.min(d[k - w - 1] + D2);
                }
                if i + 1 < w {
                    v = v.min(d[k - w + 1] + D2);
                }
            }
            d[k] = v;
        }
    }
    for j in (0..h).rev() {
        for i in (0..w).rev() {
            let k = j * w + i;
            let mut v = d[k];
            if i + 1 < w {
                v = v.min(d[k + 1] + D1);
            }
            if j + 1 < h {
                v = v.min(d[k + w] + D1);
                if i + 1 < w {
                    v = v.min(d[k + w + 1] + D2);
                }
                if i > 0 {
                    v = v.min(d[k + w - 1] + D2);
                }
            }
            d[k] = v;
        }
    }
    d
}

/// The hash the game uses too (web/src/render/parks.ts `hash2`).
fn hash2(a: i32, b: i32) -> u32 {
    let mut h = (a as u32).wrapping_mul(0x9E37_79B1) ^ (b as u32).wrapping_mul(0x85EB_CA77);
    h ^= h >> 15;
    h = h.wrapping_mul(0x2C1B_3C6D);
    h ^= h >> 12;
    h = h.wrapping_mul(0x297A_2D39);
    h ^= h >> 15;
    h
}

/// Forest trees (web/src/render/parks.ts `forestTrees`): one per 5 m cell of the world grid,
/// jittered, where the ground 1.5 m round is all forest floor. (x, z, pine, scale)
const FS: f32 = 5.0;
/// Does a collision box (x z yaw hw hd h) reach a footway's drawn width, or a road's carriageway
/// and pavement? (footway, road). Sampled at the centre, the corners and every 0.5 m of the edges.
fn on_way(m: &kta_core::data::MapData, ix: &complex::Index, c: &[f32]) -> (bool, bool) {
    let (sn, cs) = c[2].sin_cos();
    let (ax, az) = ([cs, -sn], [sn, cs]);
    let (ni, nj) = ((c[3] / 0.5).ceil().max(1.0) as i32, (c[4] / 0.5).ceil().max(1.0) as i32);
    let mut pts = Vec::new();
    for i in -ni..=ni {
        for j in -nj..=nj {
            if i.abs() == ni || j.abs() == nj || (i == 0 && j == 0) {
                let (u, v) = (c[3] * i as f32 / ni as f32, c[4] * j as f32 / nj as f32);
                pts.push([c[0] + ax[0] * u + az[0] * v, c[1] + ax[1] * u + az[1] * v]);
            }
        }
    }
    let r = c[3].max(c[4]) + 13.0;
    let (mut f, mut rr) = (false, false);
    for &(ri, si) in &ix.segments([c[0] - r, c[1] - r], [c[0] + r, c[1] + r]) {
        let rd = &m.roads[ri as usize];
        let kind = rd.kind & !ONEWAY;
        let foot = kind == road::FOOTWAY || kind == road::PEDESTRIAN;
        let rad = if foot { rd.width * 0.5 } else { rd.width * 0.5 + kta_core::kerb::pavement_width(rd.kind) };
        let (pa, pb) = (rd.pts[si as usize], rd.pts[si as usize + 1]);
        if pts.iter().any(|&q| geom::dist2(geom::closest_on_segment(q, pa, pb).0, q) < rad * rad) {
            if foot {
                f = true;
            } else {
                rr = true;
            }
        }
    }
    (f, rr)
}

fn forest_trees(r: &Raster, k: (i32, i32), out: &mut Vec<(f32, f32, bool, f32)>) {
    let n = (B as f32 / FS) as i32;
    for gj in 0..n {
        for gi in 0..n {
            let (wi, wj) = (k.0 * n + gi, k.1 * n + gj);
            let h = hash2(wi, wj);
            let jx = (h & 1023) as f32 / 1023.0 - 0.5;
            let jz = ((h >> 10) & 1023) as f32 / 1023.0 - 0.5;
            let x = (wi as f32 + 0.5 + jx * 0.8) * FS;
            let z = (wj as f32 + 0.5 + jz * 0.8) * FS;
            if r.get(x, z) != FOREST || r.get(x + 1.5, z) != FOREST || r.get(x - 1.5, z) != FOREST || r.get(x, z + 1.5) != FOREST || r.get(x, z - 1.5) != FOREST {
                continue;
            }
            let pine = ((h >> 20) & 255) < 110;
            let s = 0.8 + ((h >> 28) & 15) as f32 / 15.0 * 0.5;
            out.push((x, z, pine, s));
        }
    }
}

/// A park laid out on its own raster (its box and a margin).
struct Local {
    x0: f32,
    z0: f32,
    w: usize,
    h: usize,
    inside: Vec<bool>,
    cls: Vec<u8>,
    d_out: Vec<f32>,
    d_path: Vec<f32>,
    d_road: Vec<f32>,
    taken: Vec<bool>,
}

impl Local {
    fn at(&self, p: P2) -> Option<usize> {
        let i = (p[0] - self.x0).floor();
        let j = (p[1] - self.z0).floor();
        if i < 0.0 || j < 0.0 || i >= self.w as f32 || j >= self.h as f32 {
            return None;
        }
        Some(j as usize * self.w + i as usize)
    }
    fn centre(&self, k: usize) -> P2 {
        [self.x0 + (k % self.w) as f32 + 0.5, self.z0 + (k / self.w) as f32 + 0.5]
    }
    /// Every cell of a box (centre, yaw, half sizes) is inside, free and at least `edge` m from
    /// the outside; `path` m from paths and `road` m from roads.
    fn fits(&self, c: P2, yaw: f32, hx: f32, hz: f32, edge: f32, path: f32, road: f32) -> bool {
        let (s, co) = yaw.sin_cos();
        let mut u = -hx;
        while u <= hx + 0.01 {
            let mut v = -hz;
            while v <= hz + 0.01 {
                let p = [c[0] + co * u + s * v, c[1] - s * u + co * v];
                let Some(k) = self.at(p) else { return false };
                if !self.inside[k] || self.taken[k] || self.d_out[k] < edge || self.d_path[k] < path || self.d_road[k] < road {
                    return false;
                }
                v += 0.7;
            }
            u += 0.7;
        }
        true
    }
    fn take(&mut self, c: P2, yaw: f32, hx: f32, hz: f32) {
        let (s, co) = yaw.sin_cos();
        let mut u = -hx;
        while u <= hx + 0.01 {
            let mut v = -hz;
            while v <= hz + 0.01 {
                if let Some(k) = self.at([c[0] + co * u + s * v, c[1] - s * u + co * v]) {
                    self.taken[k] = true;
                }
                v += 0.5;
            }
            u += 0.5;
        }
    }
}

/// Direction of the longest edge of the outer rings (radians, as a yaw: local +z along it).
fn main_axis(p: &Poly) -> f32 {
    let mut best = (0.0, 0.0f32);
    for r in &p.rings {
        for e in 0..r.len() {
            let (a, b) = (r[e], r[(e + 1) % r.len()]);
            let l = geom::dist2(a, b);
            if l > best.0 {
                best = (l, (b[0] - a[0]).atan2(b[1] - a[1]));
            }
        }
    }
    best.1
}

/// Minus the distance from cell k to c (a score: nearer is higher).
fn near(l: &Local, k: usize, c: P2) -> f32 {
    let q = l.centre(k);
    -((q[0] - c[0]).powi(2) + (q[1] - c[1]).powi(2)).sqrt()
}

fn push_box(solid: &mut Vec<f32>, c: P2, yaw: f32, lx: f32, lz: f32, hw: f32, hd: f32, h: f32) {
    let (s, co) = yaw.sin_cos();
    solid.extend_from_slice(&[c[0] + co * lx + s * lz, c[1] - s * lx + co * lz, yaw, hw, hd, h]);
}

/// Collision boxes of an item (web/src/render/parks.ts draws to the same sizes).
fn item_solid(it: &[f32], solid: &mut Vec<f32>) {
    let (c, yaw) = ([it[1], it[2]], it[3]);
    let k = it[0];
    if k == I_BENCH {
        push_box(solid, c, yaw, 0.0, 0.0, 0.8, 0.25, 0.5);
    } else if k == I_LAMP {
        push_box(solid, c, yaw, 0.0, 0.0, 0.09, 0.09, 4.0);
    } else if k == I_PERGOLA {
        for (u, v) in [(-2.3, -1.8), (2.3, -1.8), (2.3, 1.8), (-2.3, 1.8)] {
            push_box(solid, c, yaw, u, v, 0.1, 0.1, 2.6);
        }
        for v in [-1.1, 1.1] {
            push_box(solid, c, yaw, 0.0, v, 0.8, 0.25, 0.5);
        }
        push_box(solid, c, yaw, 0.0, 0.0, 0.6, 0.35, 0.75);
    } else if k == I_PAVILION {
        push_box(solid, c, yaw, 0.0, 0.0, 2.2, 2.2, 0.45);
        for (u, v) in [(-1.8, -1.8), (1.8, -1.8), (1.8, 1.8), (-1.8, 1.8)] {
            push_box(solid, c, yaw, u, v, 0.11, 0.11, 2.8);
        }
    } else if k == I_FIT {
        push_box(solid, c, yaw, 0.0, 0.0, 0.45, 0.6, 1.7);
    } else if k == I_PLAY {
        push_box(solid, c, yaw, -2.5, 0.0, 1.2, 1.2, 2.9);
        for u in [1.1, 4.9] {
            push_box(solid, c, yaw, u, 2.6, 0.06, 0.45, 2.3);
        }
        for (u, v) in [(2.2, -2.5), (4.0, -2.0)] {
            push_box(solid, c, yaw, u, v, 0.18, 0.4, 0.75);
        }
    } else if k == I_TOILET {
        push_box(solid, c, yaw, 0.0, 0.0, 2.0, 1.5, 3.0);
    } else if k == I_DRINK {
        push_box(solid, c, yaw, 0.0, 0.0, 0.22, 0.22, 0.95);
    } else if k == I_SIGN {
        push_box(solid, c, yaw, 0.0, 0.0, 0.9, 0.12, 1.6);
    } else if k == I_TABLE {
        push_box(solid, c, yaw, 0.0, 0.0, 0.9, 0.8, 0.75);
    } else if k == I_FENCE || k == I_NET {
        let (a, b, h) = ([it[1], it[2]], [it[3], it[4]], it[5]);
        let len = geom::dist2(a, b).sqrt();
        if len > 0.2 {
            let y = (b[0] - a[0]).atan2(b[1] - a[1]);
            push_box(solid, [(a[0] + b[0]) / 2.0, (a[1] + b[1]) / 2.0], y, 0.0, 0.0, 0.05, len / 2.0, h);
        }
    }
}

fn main() {
    let a: Vec<String> = std::env::args().collect();
    if a.len() < 6 {
        eprintln!("usage: park_geo <tiles_dir> <region> <parks.txt> <complexes.json> <out.json>");
        std::process::exit(2);
    }
    // ---- the map
    let mut parts: Vec<Vec<u8>> = Vec::new();
    let mut tiles = std::collections::HashSet::new();
    let mut names: Vec<_> = std::fs::read_dir(&a[1]).unwrap().map(|e| e.unwrap().path()).filter(|p| p.file_name().unwrap().to_string_lossy().starts_with(&format!("{}_", a[2]))).collect();
    names.sort();
    for p in names {
        let stem = p.file_stem().unwrap().to_string_lossy().to_string();
        let f: Vec<&str> = stem.split('_').collect();
        if f.len() >= 3 {
            // (the last two parts of the name: seoul_se_9_6)
            if let (Ok(x), Ok(z)) = (f[f.len() - 2].parse::<i32>(), f[f.len() - 1].parse::<i32>()) {
                tiles.insert((x, z));
            }
        }
        parts.push(std::fs::read(&p).unwrap());
    }
    let mut blob = b"KTAM".to_vec();
    blob.extend((parts.len() as u32).to_le_bytes());
    for p in &parts {
        blob.extend((p.len() as u32).to_le_bytes());
    }
    for p in &parts {
        blob.extend(p);
    }
    let t0 = std::time::Instant::now();
    let w = kta_core::World::new(&blob, 20261127, 0).unwrap();
    let m = &w.map;
    eprintln!("world {} buildings, {} roads, {} tiles ({:.1} s)", m.buildings.len(), m.roads.len(), tiles.len(), t0.elapsed().as_secs_f32());
    let ix = complex::Index::new(m);

    // ---- inputs
    let text = std::fs::read_to_string(&a[3]).unwrap();
    let mut polys: Vec<Poly> = Vec::new();
    let mut excl: Vec<Vec<P2>> = Vec::new();
    let mut points: Vec<(u8, P2)> = Vec::new();
    let mut river: Option<(f32, f32, f32, usize, usize, Vec<bool>)> = None;
    for line in text.lines() {
        let f: Vec<&str> = line.split_whitespace().collect();
        let num = |i: usize| -> f32 { f.get(i).and_then(|s| s.parse().ok()).unwrap_or(0.0) };
        match f.first().copied() {
            Some("G") => {
                let (cls, sport, hint) = (num(1) as u8, num(2) as u8, num(3) as u8);
                let nr = num(5) as usize;
                let mut at = 6;
                let mut rings = Vec::new();
                for _ in 0..nr {
                    let n = num(at) as usize;
                    let pts: Vec<P2> = (0..n).map(|k| [num(at + 1 + 2 * k), num(at + 2 + 2 * k)]).collect();
                    at += 1 + 2 * n;
                    if pts.len() >= 3 {
                        rings.push(pts);
                    }
                }
                if rings.is_empty() {
                    continue;
                }
                let all: Vec<P2> = rings.iter().flatten().copied().collect();
                let (lo, hi) = complex::bounds(&all);
                // outer minus inner, as rings are even-odd: the largest ring is the outer
                let mut ar: Vec<f32> = rings.iter().map(|r| ring_area(r)).collect();
                ar.sort_by(|a, b| b.partial_cmp(a).unwrap());
                let area = ar[0] - ar[1..].iter().sum::<f32>().min(ar[0] * 0.9);
                let per = rings.iter().map(|r| ring_per(r)).sum();
                polys.push(Poly { cls, sport, hint, rings, lo, hi, area, per, ptype: 255 });
            }
            Some("X") => {
                let n = num(1) as usize;
                excl.push((0..n).map(|k| [num(2 + 2 * k), num(3 + 2 * k)]).collect());
            }
            Some("F") => points.push((num(1) as u8, [num(2), num(3)])),
            Some("R") => {
                let (x0, z0, cell, rw, rh) = (num(1), num(2), num(3), num(4) as usize, num(5) as usize);
                let mut v = vec![false; rw * rh];
                let (mut k, mut on) = (0usize, false);
                for s in &f[6..] {
                    let n: usize = s.parse().unwrap_or(0);
                    if on {
                        for q in k..(k + n).min(v.len()) {
                            v[q] = true;
                        }
                    }
                    k += n;
                    on = !on;
                }
                river = Some((x0, z0, cell, rw, rh, v));
            }
            _ => {}
        }
    }
    // the complexes draw their own grounds
    let cx = complex::parse_flat(&complex::flat_from_json(&std::fs::read_to_string(&a[4]).unwrap_or_default()));
    for c in &cx {
        excl.push(c.outline.clone());
    }
    eprintln!("osm: {} green polygons, {} left-out rings ({} complexes), {} points", polys.len(), excl.len(), cx.len(), points.len());

    // ---- park types
    let wood_rings: Vec<usize> = (0..polys.len()).filter(|&i| polys[i].cls == C_WOOD).collect();
    for i in 0..polys.len() {
        if polys[i].cls != C_PARK {
            continue;
        }
        let p = &polys[i];
        let width = 2.0 * p.area / p.per.max(1.0);
        let len = (p.hi[0] - p.lo[0]).hypot(p.hi[1] - p.lo[1]);
        // how much of it a wood covers (by its bounding boxes; enough to tell a hill park)
        let wooded: f32 = wood_rings.iter().map(|&j| {
            let q = &polys[j];
            let ox = (p.hi[0].min(q.hi[0]) - p.lo[0].max(q.lo[0])).max(0.0);
            let oz = (p.hi[1].min(q.hi[1]) - p.lo[1].max(q.lo[1])).max(0.0);
            (ox * oz).min(q.area)
        }).sum::<f32>() / p.area.max(1.0);
        let t = match p.hint {
            1 => T_CHILD,
            2 => T_SMALL,
            4 => T_TRAIL,
            5 => T_HILL,
            3 if wooded > 0.6 || p.area > 120_000.0 => T_HILL,
            3 => T_NEIGH,
            _ if width < 28.0 && len > 180.0 => T_TRAIL,
            _ if wooded > 0.6 || p.area > 120_000.0 => T_HILL,
            _ if p.area < 2_500.0 => T_CHILD,
            _ => T_NEIGH,
        };
        polys[i].ptype = t;
    }

    // ---- rasters, block by block
    let mut r = Raster { blocks: HashMap::new() };
    let tile_ok = |k: (i32, i32)| tiles.contains(&((k.0 * B).div_euclid(1000), (k.1 * B).div_euclid(1000)));
    let mut by_block: HashMap<(i32, i32), Vec<usize>> = HashMap::new();
    for (pi, p) in polys.iter().enumerate() {
        let (a0, a1) = (bkey(p.lo[0], p.lo[1]), bkey(p.hi[0], p.hi[1]));
        for bj in a0.1..=a1.1 {
            for bi in a0.0..=a1.0 {
                if tile_ok((bi, bj)) {
                    by_block.entry((bi, bj)).or_default().push(pi);
                }
            }
        }
    }
    let base = |p: &Poly| -> u8 {
        match p.cls {
            C_PARK => match p.ptype {
                T_CHILD => DIRT,
                T_SMALL => PAVE,
                T_HILL => FOREST,
                _ => LAWN,
            },
            C_WOOD => FOREST,
            C_GRASS | C_CEMETERY => LAWN,
            C_GARDEN => {
                if p.area < 600.0 {
                    BED
                } else {
                    LAWN
                }
            }
            C_PITCH => {
                if p.sport == 1 {
                    DIRT
                } else {
                    COURT
                }
            }
            C_PLAY => RUBBER,
            C_FITNESS => PAD,
            _ => LAWN,
        }
    };
    // drawing order: parks first, what lies in them over
    let order = [C_PARK, C_WOOD, C_CEMETERY, C_GRASS, C_GARDEN, C_PITCH, C_PLAY, C_FITNESS];
    let mut keys: Vec<(i32, i32)> = by_block.keys().copied().collect();
    keys.sort();
    let t1 = std::time::Instant::now();
    for &k in &keys {
        let (x0, z0) = ((k.0 * B) as f32, (k.1 * B) as f32);
        let mut b = Blk { v: vec![OUT; BN * BN], park: vec![0; BN * BN], prop: vec![false; BN * BN], items: Vec::new(), solid: Vec::new(), trees: Vec::new() };
        let list = &by_block[&k];
        for &c in &order {
            for &pi in list {
                let p = &polys[pi];
                if p.cls != c {
                    continue;
                }
                let v = base(p);
                let park = c == C_PARK;
                scan(&p.rings, x0, z0, BN, BN, |i, j| {
                    b.v[j * BN + i] = v;
                    if park {
                        b.park[j * BN + i] = pi as u32 + 1;
                    }
                });
            }
        }
        let (lo, hi) = ([x0, z0], [x0 + B as f32, z0 + B as f32]);
        // the paths, then the roads, then the buildings
        let segs = ix.segments(lo, hi);
        for pass in 0..2 {
            for &(ri, si) in &segs {
                let rd = &m.roads[ri as usize];
                let kind = rd.kind & !ONEWAY;
                let foot = kind == road::FOOTWAY || kind == road::PEDESTRIAN;
                if foot != (pass == 0) {
                    continue;
                }
                let (pa, pb) = (rd.pts[si as usize], rd.pts[si as usize + 1]);
                let rad = if foot { rd.width * 0.5 + 0.2 } else { rd.width * 0.5 + kta_core::kerb::pavement_width(rd.kind) + 0.6 };
                let val = if foot { PATHC } else { ROADC };
                let (i0, i1) = (((pa[0].min(pb[0]) - rad - x0).floor().max(0.0)) as usize, ((pa[0].max(pb[0]) + rad - x0).ceil().max(0.0) as usize).min(BN - 1));
                let (j0, j1) = (((pa[1].min(pb[1]) - rad - z0).floor().max(0.0)) as usize, ((pa[1].max(pb[1]) + rad - z0).ceil().max(0.0) as usize).min(BN - 1));
                if pa[0].max(pb[0]) + rad < x0 || pa[0].min(pb[0]) - rad > x0 + B as f32 || pa[1].max(pb[1]) + rad < z0 || pa[1].min(pb[1]) - rad > z0 + B as f32 {
                    continue;
                }
                for j in j0..=j1 {
                    for i in i0..=i1 {
                        let q = j * BN + i;
                        let cv = b.v[q];
                        if !(green(cv) || cv == PATHC) {
                            continue;
                        }
                        let cc = [x0 + i as f32 + 0.5, z0 + j as f32 + 0.5];
                        if geom::dist2(geom::closest_on_segment(cc, pa, pb).0, cc) <= rad * rad {
                            b.v[q] = val;
                        }
                    }
                }
            }
        }
        for bi in ix.buildings(lo, hi) {
            let bd = &m.buildings[bi as usize];
            scan(std::slice::from_ref(&bd.pts), x0, z0, BN, BN, |i, j| {
                if b.v[j * BN + i] != OUT {
                    b.v[j * BN + i] = BLD;
                }
            });
        }
        // left out: what other layers draw
        for ring in &excl {
            let (elo, ehi) = complex::bounds(ring);
            if ehi[0] < lo[0] || elo[0] > hi[0] || ehi[1] < lo[1] || elo[1] > hi[1] {
                continue;
            }
            scan(std::slice::from_ref(ring), x0, z0, BN, BN, |i, j| {
                if green(b.v[j * BN + i]) || b.v[j * BN + i] == PATHC {
                    b.v[j * BN + i] = EXCL;
                }
            });
        }
        if let Some((rx0, rz0, rc, rw, rh, rv)) = &river {
            for q in 0..BN * BN {
                if !green(b.v[q]) {
                    continue;
                }
                let (x, z) = (x0 + (q % BN) as f32 + 0.5, z0 + (q / BN) as f32 + 0.5);
                let (ri, rj) = (((x - rx0) / rc).floor(), ((z - rz0) / rc).floor());
                if ri >= 0.0 && rj >= 0.0 && (ri as usize) < *rw && (rj as usize) < *rh && rv[rj as usize * rw + ri as usize] {
                    b.v[q] = EXCL;
                }
            }
        }
        r.blocks.insert(k, b);
    }
    // existing obstacles (poles, cabinets, bus stops): items keep 1 m clear of them
    for (q, _) in &w.props.obstacles {
        let (lo, hi) = complex::bounds(q);
        let mut z = lo[1] - 1.0;
        while z <= hi[1] + 1.0 {
            let mut x = lo[0] - 1.0;
            while x <= hi[0] + 1.0 {
                let (k, i) = Raster::idx(x, z);
                if let Some(b) = r.blocks.get_mut(&k) {
                    b.prop[i] = true;
                }
                x += 0.5;
            }
            z += 0.5;
        }
    }
    let mut cnt = [0usize; 9];
    for b in r.blocks.values() {
        for &v in &b.v {
            if green(v) {
                cnt[v as usize] += 1;
            }
        }
    }
    eprintln!("raster: {} blocks ({:.1} s); m2 lawn {} dirt {} forest {} bed {} rubber {} pave {} court {} pad {}", r.blocks.len(), t1.elapsed().as_secs_f32(), cnt[1], cnt[2], cnt[3], cnt[4], cnt[5], cnt[6], cnt[7], cnt[8]);

    // ---- lay out each park
    let mut items: Vec<[f32; 6]> = Vec::new();
    let mut trees: Vec<(f32, f32, u8, u8)> = Vec::new();
    let mut signs: Vec<(P2, u32)> = Vec::new();
    let mut stats = [0usize; 13];
    let mut laid = 0usize;
    let mut by_type = [0usize; 5];
    let mut drawn_type = [0usize; 5];
    let mut why_not = [0usize; 6];
    // points by 64 m cell
    let mut pts_ix: HashMap<(i32, i32), Vec<usize>> = HashMap::new();
    for (i, (_, p)) in points.iter().enumerate() {
        pts_ix.entry(((p[0] / 64.0).floor() as i32, (p[1] / 64.0).floor() as i32)).or_default().push(i);
    }
    let mut order_p: Vec<usize> = (0..polys.len()).filter(|&i| matches!(polys[i].cls, C_PARK | C_GRASS | C_GARDEN | C_CEMETERY | C_PLAY | C_PITCH)).collect();
    // parks first (their playgrounds and courts are theirs), the rest after
    order_p.sort_by_key(|&i| if polys[i].cls == C_PARK { 0 } else { 1 });
    let mut done_play: Vec<bool> = vec![false; polys.len()];
    for &pi in &order_p {
        let p = &polys[pi];
        if p.cls == C_PARK {
            by_type[p.ptype as usize] += 1;
        }
        let pad = 6.0;
        let (lx0, lz0) = ((p.lo[0] - pad).floor(), (p.lo[1] - pad).floor());
        let lw = ((p.hi[0] + pad - lx0).ceil() as usize).max(1);
        let lh = ((p.hi[1] + pad - lz0).ceil() as usize).max(1);
        if lw * lh > 40_000_000 {
            continue;
        }
        let mut l = Local { x0: lx0, z0: lz0, w: lw, h: lh, inside: vec![false; lw * lh], cls: vec![OUT; lw * lh], d_out: Vec::new(), d_path: Vec::new(), d_road: Vec::new(), taken: vec![false; lw * lh] };
        let mut n_in = 0;
        // what lies under a park that is not drawn: left out (school, complex, river park...),
        // building, road, path, another park's, no tile
        let mut under = [0usize; 6];
        scan(&p.rings, lx0, lz0, lw, lh, |i, j| l.inside[j * lw + i] = true);
        for k in 0..lw * lh {
            let c = l.centre(k);
            let v = r.get(c[0], c[1]);
            l.cls[k] = v;
            if l.inside[k] {
                under[match v {
                    EXCL => 0,
                    BLD => 1,
                    ROADC => 2,
                    PATHC => 3,
                    OUT => 5,
                    _ => 4,
                }] += 1;
                // a park's cells are its own; the others' only where no park lies over them
                let own = if p.cls == C_PARK { r.park(c[0], c[1]) == pi as u32 + 1 } else { r.park(c[0], c[1]) == 0 };
                l.inside[k] = own && green(v);
                if l.inside[k] {
                    n_in += 1;
                }
                if r.prop(c[0], c[1]) {
                    l.taken[k] = true;
                }
            }
        }
        if n_in < 40 {
            if p.cls == C_PARK {
                let m = (0..6).max_by_key(|&q| under[q]).unwrap();
                why_not[if under.iter().sum::<usize>() == 0 { 5 } else { m }] += 1;
            }
            continue;
        }
        if p.cls == C_PARK {
            drawn_type[p.ptype as usize] += 1;
        }
        laid += 1;
        let ins: Vec<bool> = l.inside.clone();
        l.d_out = chamfer(&ins.iter().map(|&b| !b).collect::<Vec<_>>(), lw, lh);
        l.d_path = chamfer(&l.cls.iter().map(|&v| v == PATHC).collect::<Vec<_>>(), lw, lh);
        l.d_road = chamfer(&l.cls.iter().map(|&v| v == ROADC || v == BLD).collect::<Vec<_>>(), lw, lh);
        let seed = hash2(p.lo[0] as i32, p.lo[1] as i32);
        let rnd = |k: u32| (hash2(seed as i32, k as i32) & 0xffff) as f32 / 65535.0;
        let axis = main_axis(p);
        let area = n_in as f32;
        let mut out_items: Vec<[f32; 6]> = Vec::new();

        // planting belts along the streets and the walls round it
        let belt = if p.cls != C_PARK { 0.0 } else { match p.ptype { T_CHILD => 1.8, T_SMALL => 1.5, T_NEIGH => 2.6, T_TRAIL => 2.2, _ => 0.0 } };
        if belt > 0.0 && area > 150.0 {
            for k in 0..lw * lh {
                if l.inside[k] && l.d_out[k] <= belt && l.d_road[k] <= belt + 1.5 && l.d_path[k] > 1.2 && matches!(l.cls[k], DIRT | LAWN | PAVE) {
                    l.cls[k] = BED;
                    let c = l.centre(k);
                    r.set(c[0], c[1], BED);
                }
            }
        }
        let ptype = if p.cls == C_PARK { p.ptype } else { 255 };
        // best free spot for a box, scored: f(cell) higher is better
        let find = |l: &Local, hx: f32, hz: f32, yaw: f32, edge: f32, path: f32, score: &dyn Fn(usize) -> f32| -> Option<P2> {
            let mut best: Option<(f32, P2)> = None;
            let step = if l.w * l.h > 40_000 { 2 } else { 1 };
            for j in (0..l.h).step_by(step) {
                for i in (0..l.w).step_by(step) {
                    let k = j * l.w + i;
                    if !l.inside[k] || l.taken[k] || l.d_out[k] < edge.max(hx.min(hz)) {
                        continue;
                    }
                    let s = score(k);
                    if best.map_or(true, |b| s > b.0) {
                        let c = l.centre(k);
                        if l.fits(c, yaw, hx, hz, edge, path, 1.5) {
                            best = Some((s, c));
                        }
                    }
                }
            }
            best.map(|b| b.1)
        };
        let set_cls = |l: &mut Local, r: &mut Raster, c: P2, yaw: f32, hx: f32, hz: f32, v: u8| {
            let (s, co) = yaw.sin_cos();
            let mut u = -hx;
            while u <= hx {
                let mut w_ = -hz;
                while w_ <= hz {
                    let q = [c[0] + co * u + s * w_, c[1] - s * u + co * w_];
                    if let Some(k) = l.at(q) {
                        if l.inside[k] && green(l.cls[k]) {
                            l.cls[k] = v;
                            r.set(q[0], q[1], v);
                        }
                    }
                    w_ += 0.5;
                }
                u += 0.5;
            }
        };
        let cen = {
            let (mut sx, mut sz, mut n) = (0.0, 0.0, 0.0);
            for k in 0..lw * lh {
                if l.inside[k] {
                    let c = l.centre(k);
                    sx += c[0];
                    sz += c[1];
                    n += 1.0;
                }
            }
            [sx / n, sz / n]
        };

        // mapped points inside
        let mut mine: Vec<(u8, P2)> = Vec::new();
        {
            let (a0, a1) = (((p.lo[0] / 64.0).floor() as i32, (p.lo[1] / 64.0).floor() as i32), ((p.hi[0] / 64.0).floor() as i32, (p.hi[1] / 64.0).floor() as i32));
            for cz in a0.1..=a1.1 {
                for cxx in a0.0..=a1.0 {
                    if let Some(v) = pts_ix.get(&(cxx, cz)) {
                        for &i in v {
                            let (kind, q) = points[i];
                            if l.at(q).map_or(false, |k| l.inside[k]) {
                                mine.push((kind, q));
                            }
                        }
                    }
                }
            }
        }

        // playgrounds: the mapped ones (polygons), else one for a children's park
        let play_here = |c: P2, yaw: f32, l: &mut Local, out_items: &mut Vec<[f32; 6]>| {
            out_items.push([I_PLAY, c[0], c[1], yaw, 0.0, 0.0]);
            l.take(c, yaw, 6.6, 5.2);
        };
        if p.cls == C_PLAY && !done_play[pi] {
            let yaw = axis + std::f32::consts::FRAC_PI_2;
            let c = geom::centroid(&p.rings[0]);
            if l.fits(c, yaw, 5.8, 4.0, 0.3, 0.5, 1.0) {
                play_here(c, yaw, &mut l, &mut out_items);
            } else if let Some(c) = find(&l, 5.8, 4.0, yaw, 0.3, 0.5, &|k| near(&l, k,c)) {
                play_here(c, yaw, &mut l, &mut out_items);
            }
        }
        if p.cls == C_PARK {
            // the playground polygons in this park are laid out with it
            let mut had = false;
            for (qi, q) in polys.iter().enumerate() {
                if q.cls != C_PLAY || done_play[qi] || q.hi[0] < p.lo[0] || q.lo[0] > p.hi[0] || q.hi[1] < p.lo[1] || q.lo[1] > p.hi[1] {
                    continue;
                }
                let c = geom::centroid(&q.rings[0]);
                if !l.at(c).map_or(false, |k| l.inside[k]) {
                    continue;
                }
                done_play[qi] = true;
                had = true;
                let yaw = main_axis(q) + std::f32::consts::FRAC_PI_2;
                let spot = if l.fits(c, yaw, 5.8, 4.0, 0.5, 0.8, 1.0) { Some(c) } else { find(&l, 5.8, 4.0, yaw, 0.5, 0.8, &|k| near(&l, k,c)) };
                if let Some(c) = spot {
                    play_here(c, yaw, &mut l, &mut out_items);
                }
            }
            if !had && matches!(ptype, T_CHILD | T_NEIGH) && area > 260.0 {
                let yaw = axis + std::f32::consts::FRAC_PI_2;
                if let Some(c) = find(&l, 6.0, 4.6, yaw, 1.0, 1.0, &|k| l.d_out[k].min(9.0) + near(&l, k,cen) * 0.05) {
                    set_cls(&mut l, &mut r, c, yaw, 6.2, 4.8, RUBBER);
                    play_here(c, yaw, &mut l, &mut out_items);
                }
            }
        }

        // the outdoor gym (야외 운동기구): a row of machines on a rubber pad beside a path
        let gyms = mine.iter().filter(|q| q.0 == 5).count();
        let want_gym = p.cls == C_PARK && (gyms > 0 || match ptype { T_CHILD => area > 700.0, T_SMALL => area > 900.0, T_NEIGH | T_TRAIL | T_HILL => true, _ => false });
        let mut gym_at: Option<P2> = None;
        // a big park gets one about every 4 ha (the long trails and hills: along their paths)
        let reps = if matches!(ptype, T_NEIGH | T_TRAIL | T_HILL) { ((area / 40_000.0).ceil() as usize).clamp(1, 10) } else { 1 };
        let mut gyms_at: Vec<P2> = Vec::new();
        let targets: Vec<P2> = mine.iter().filter(|q| q.0 == 5).map(|q| q.1).collect();
        for rep in 0..if want_gym { reps.max(targets.len().min(10)) } else { 0 } {
            let n = if ptype == T_CHILD { 4 } else { 6 };
            let half = n as f32 * 1.1;
            let target = targets.get(rep).copied();
            for yaw in [axis, axis + std::f32::consts::FRAC_PI_2] {
                let far = |k: usize, gyms_at: &Vec<P2>| if gyms_at.iter().any(|g| near(&l, k, *g) > -200.0) { -1000.0 } else { 0.0 };
                let found = find(&l, 1.6, half, yaw, 1.0, 1.0, &|k| {
                    let dp = l.d_path[k];
                    let beside = if dp < 30.0 { -(dp - 3.0).abs() } else { -8.0 };
                    match target {
                        Some(t) => near(&l, k, t),
                        None => beside + l.d_out[k].min(4.0) * 0.3 + rnd(k as u32 ^ rep as u32) * 0.4 + far(k, &gyms_at),
                    }
                });
                let found = found.filter(|c| target.is_some() || !gyms_at.iter().any(|g| geom::dist2(*g, *c) < 200.0 * 200.0));
                if let Some(c) = found {
                    gyms_at.push(c);
                    set_cls(&mut l, &mut r, c, yaw, 1.7, half + 0.4, PAD);
                    let (s, co) = yaw.sin_cos();
                    for q in 0..n {
                        let v = -half + 1.1 + q as f32 * 2.2;
                        // machines face across the pad
                        out_items.push([I_FIT, c[0] + s * v, c[1] + co * v, yaw + std::f32::consts::FRAC_PI_2, ((seed as usize + q) % 6) as f32, 0.0]);
                    }
                    l.take(c, yaw, 2.2, half + 0.8);
                    gym_at = Some(c);
                    break;
                }
            }
        }
        // the pergola (퍼걸러) with two benches under it, the pavilion (정자) of the bigger parks
        let mut seat_at: Option<P2> = None;
        let shelters = mine.iter().filter(|q| q.0 == 4).count();
        if p.cls == C_PARK && (matches!(ptype, T_CHILD | T_SMALL) && area > 220.0 || matches!(ptype, T_NEIGH | T_TRAIL) || shelters > 0) {
            let reps = if matches!(ptype, T_NEIGH | T_TRAIL) { ((area / 30_000.0).ceil() as usize).clamp(1, 10) } else { 1 };
            let mut at: Vec<P2> = Vec::new();
            for rep in 0..reps {
                let found = find(&l, 2.8, 2.3, axis, 0.8, 0.8, &|k| {
                    let crowd = if at.iter().any(|g| near(&l, k, *g) > -150.0) { -1000.0 } else { 0.0 };
                    let gym = gyms_at.iter().map(|g| (12.0 + near(&l, k, *g)).max(0.0)).sum::<f32>();
                    -(l.d_path[k].min(20.0) - 3.0).abs() * 0.2 + l.d_out[k].min(5.0) * 0.2 - gym + crowd + rnd(k as u32 ^ (rep as u32 * 31)) * 0.3
                });
                let Some(c) = found.filter(|c| !at.iter().any(|g| geom::dist2(*g, *c) < 150.0 * 150.0)) else { break };
                out_items.push([I_PERGOLA, c[0], c[1], axis, 0.0, 0.0]);
                l.take(c, axis, 3.2, 2.7);
                seat_at.get_or_insert(c);
                at.push(c);
            }
        }
        if p.cls == C_PARK && (ptype == T_HILL && area > 3000.0 || ptype == T_NEIGH && area > 6000.0) {
            if let Some(c) = find(&l, 2.6, 2.6, axis, 1.5, 1.0, &|k| -(l.d_path[k].min(30.0) - 4.0).abs() * 0.3 + rnd(k as u32) * 0.5) {
                out_items.push([I_PAVILION, c[0], c[1], axis, 0.0, 0.0]);
                l.take(c, axis, 3.0, 3.0);
            }
        }
        // toilets and drinking fountains: the mapped ones, else one in a big park
        let mut toil: Vec<P2> = mine.iter().filter(|q| q.0 == 2).map(|q| q.1).collect();
        if toil.is_empty() && p.cls == C_PARK && (ptype == T_NEIGH && area > 15_000.0 || ptype == T_HILL && area > 30_000.0) {
            if let Some(c) = find(&l, 2.2, 1.7, axis, 1.0, 1.5, &|k| -(l.d_path[k].min(30.0) - 3.5).abs() - l.d_road[k].min(60.0) * 0.05) {
                toil.push(c);
            }
        }
        for c in toil.iter().take(2) {
            let c = if l.fits(*c, axis, 2.1, 1.6, 0.3, 0.6, 1.0) { Some(*c) } else { find(&l, 2.1, 1.6, axis, 0.3, 0.6, &|k| near(&l, k,*c)) };
            if let Some(c) = c {
                out_items.push([I_TOILET, c[0], c[1], axis, 0.0, 0.0]);
                l.take(c, axis, 2.4, 1.9);
            }
        }
        let mut drink: Vec<P2> = mine.iter().filter(|q| q.0 == 3).map(|q| q.1).collect();
        if drink.is_empty() && p.cls == C_PARK && matches!(ptype, T_NEIGH | T_HILL) {
            if let Some(g) = gym_at {
                drink.push(g);
            }
        }
        for c in drink.iter().take(2) {
            if let Some(c) = find(&l, 0.3, 0.3, axis, 0.5, 0.6, &|k| near(&l, k,*c)) {
                out_items.push([I_DRINK, c[0], c[1], axis, 0.0, 0.0]);
                l.take(c, axis, 0.6, 0.6);
            }
        }
        // picnic tables where mapped
        for q in mine.iter().filter(|q| q.0 == 7).take(4) {
            if l.fits(q.1, axis, 1.0, 0.9, 0.3, 0.5, 1.0) {
                out_items.push([I_TABLE, q.1[0], q.1[1], axis, 0.0, 0.0]);
                l.take(q.1, axis, 1.2, 1.1);
            }
        }

        // benches and lamps along the paths through it (every 16 m and 30 m), facing the path
        let lo2 = [p.lo[0], p.lo[1]];
        let hi2 = [p.hi[0], p.hi[1]];
        let mut acc_b = 7.0f32;
        let mut acc_l = 15.0f32;
        let mut lamps = 0;
        if p.cls == C_PARK || p.cls == C_GRASS && area > 1500.0 {
            for &(ri, si) in &ix.segments(lo2, hi2) {
                let rd = &m.roads[ri as usize];
                let kind = rd.kind & !ONEWAY;
                if kind != road::FOOTWAY && kind != road::PEDESTRIAN {
                    continue;
                }
                let (pa, pb) = (rd.pts[si as usize], rd.pts[si as usize + 1]);
                let len = geom::dist2(pa, pb).sqrt();
                if len < 1.0 {
                    continue;
                }
                let (ux, uz) = ((pb[0] - pa[0]) / len, (pb[1] - pa[1]) / len);
                let (nx, nz) = (-uz, ux);
                let mut t = 0.0;
                while t < len {
                    let step = (len - t).min(2.0);
                    t += step;
                    acc_b += step;
                    acc_l += step;
                    let at = [pa[0] + ux * t, pa[1] + uz * t];
                    if acc_b >= 16.0 {
                        for side in [1.0f32, -1.0] {
                            let off = rd.width * 0.5 + 1.0;
                            let c = [at[0] + nx * side * off, at[1] + nz * side * off];
                            // the bench faces the path: local +z towards it
                            let yaw = (-nx * side).atan2(-nz * side);
                            if l.at(c).map_or(false, |k| l.inside[k] && l.d_road[k] > 2.5) && l.fits(c, yaw, 0.85, 0.35, 0.0, 0.5, 2.5) {
                                out_items.push([I_BENCH, c[0], c[1], yaw, 0.0, 0.0]);
                                l.take(c, yaw, 1.2, 0.8);
                                acc_b = 0.0;
                                break;
                            }
                        }
                    }
                    if acc_l >= 30.0 {
                        for side in [-1.0f32, 1.0] {
                            let off = rd.width * 0.5 + 0.6;
                            let c = [at[0] + nx * side * off, at[1] + nz * side * off];
                            if l.at(c).map_or(false, |k| l.inside[k] && l.d_road[k] > 2.5) && l.fits(c, 0.0, 0.2, 0.2, 0.0, 0.3, 2.5) {
                                out_items.push([I_LAMP, c[0], c[1], 0.0, 0.0, 0.0]);
                                l.take(c, 0.0, 1.0, 1.0);
                                acc_l = 0.0;
                                lamps += 1;
                                break;
                            }
                        }
                    }
                }
            }
        }
        // a children's or small park: benches round the edge, lamps at two corners
        if p.cls == C_PARK && matches!(ptype, T_CHILD | T_SMALL) {
            let n_b = (area / 120.0).clamp(2.0, 6.0) as usize;
            for q in 0..n_b {
                let tgt = seat_at.unwrap_or(cen);
                if let Some(c) = find(&l, 0.85, 0.35, 0.0, 0.0, 0.5, &|k| {
                    let d = l.d_out[k];
                    -(d - 2.6).abs() * 2.0 + rnd(k as u32 ^ (q as u32 * 7919)) * 3.0
                }) {
                    // face the middle of the park
                    let yaw = (tgt[0] - c[0]).atan2(tgt[1] - c[1]);
                    if l.fits(c, yaw, 0.85, 0.35, 0.0, 0.5, 2.0) {
                        out_items.push([I_BENCH, c[0], c[1], yaw, 0.0, 0.0]);
                        l.take(c, yaw, 1.6, 1.2);
                    } else {
                        l.take(c, 0.0, 0.5, 0.5);
                    }
                }
            }
            if lamps == 0 {
                for q in 0..2 {
                    if let Some(c) = find(&l, 0.2, 0.2, 0.0, 0.6, 0.3, &|k| {
                        let d = l.d_out[k];
                        -(d - 1.2).abs() + rnd(k as u32 ^ (q as u32 * 104_729)) * 2.0 + if q == 1 { -near(&l, k,cen) * 0.02 } else { 0.0 }
                    }) {
                        out_items.push([I_LAMP, c[0], c[1], 0.0, 0.0, 0.0]);
                        l.take(c, 0.0, 6.0, 6.0);
                    }
                }
            }
        }
        // the name board at the entrance nearest a street
        if p.cls == C_PARK && area > 350.0 {
            if let Some(c) = find(&l, 0.95, 0.2, 0.0, 0.6, 1.6, &|k| -(l.d_out[k] - 1.0).abs() * 2.0 - l.d_road[k] + if l.d_path[k] < 6.0 { 2.0 } else { 0.0 }) {
                // face the nearest road: the direction l.d_road falls fastest
                let k = l.at(c).unwrap();
                let (i, j) = ((k % lw) as i64, (k / lw) as i64);
                let mut best = (l.d_road[k], 0.0f32, 1.0f32);
                for dj in -3i64..=3 {
                    for di in -3i64..=3 {
                        let (ii, jj) = (i + di, j + dj);
                        if ii < 0 || jj < 0 || ii >= lw as i64 || jj >= lh as i64 {
                            continue;
                        }
                        let d = l.d_road[jj as usize * lw + ii as usize];
                        if d < best.0 {
                            best = (d, di as f32, dj as f32);
                        }
                    }
                }
                let yaw = best.1.atan2(best.2);
                // a fictional name, not the same as a board within 700 m
                let suffix = match ptype { T_CHILD => 0, T_SMALL => 1, T_NEIGH => 2, T_TRAIL => 3, _ => 4 };
                let mut nm = hash2(c[0] as i32, c[1] as i32) % N_NAMES;
                for _ in 0..N_NAMES {
                    if !signs.iter().any(|(q, n)| *n == nm && geom::dist2(*q, c) < 700.0 * 700.0) {
                        break;
                    }
                    nm = (nm + 7) % N_NAMES;
                }
                signs.push((c, nm));
                if l.fits(c, yaw, 0.95, 0.2, 0.3, 1.0, 1.0) {
                    out_items.push([I_SIGN, c[0], c[1], yaw, nm as f32, suffix as f32]);
                    l.take(c, yaw, 1.4, 0.8);
                }
            }
        }
        // low fences round children's parks and gardens where a street or a wall is outside; the
        // tall net round the courts
        let fence_h = if p.cls == C_PITCH && p.sport == 2 { 3.6 } else if p.cls == C_PARK && ptype == T_CHILD || p.cls == C_GARDEN && area < 3000.0 { 0.7 } else { 0.0 };
        if fence_h > 0.0 {
            let court = fence_h > 1.0;
            for ring in &p.rings {
                let ccw = geom::signed_area(ring) > 0.0;
                let n = ring.len();
                // the gate of a court: in the middle of its longest edge
                let longest = (0..n).max_by(|&x, &y| geom::dist2(ring[x], ring[(x + 1) % n]).partial_cmp(&geom::dist2(ring[y], ring[(y + 1) % n])).unwrap()).unwrap_or(0);
                for e in 0..n {
                    let (pa, pb) = (ring[e], ring[(e + 1) % n]);
                    let len = geom::dist2(pa, pb).sqrt();
                    if len < 1.0 {
                        continue;
                    }
                    let (ux, uz) = ((pb[0] - pa[0]) / len, (pb[1] - pa[1]) / len);
                    // the inward normal: by the winding, checked against the raster at the middle
                    let (mut nx, mut nz) = if ccw { (-uz, ux) } else { (uz, -ux) };
                    let mid = [(pa[0] + pb[0]) / 2.0 + nx, (pa[1] + pb[1]) / 2.0 + nz];
                    if !l.at(mid).map_or(false, |k| l.inside[k]) {
                        nx = -nx;
                        nz = -nz;
                    }
                    let probe = |q: P2, d: f32| [q[0] + nx * d, q[1] + nz * d];
                    let mut run: Option<P2> = None;
                    let mut last = pa;
                    let mut t = 0.0;
                    while t <= len + 0.01 {
                        let q = [pa[0] + ux * t, pa[1] + uz * t];
                        let qi = probe(q, 0.4);
                        let ok_in = l.at(qi).map_or(false, |k| l.inside[k] && !l.taken[k] && l.d_path[k] > 1.8);
                        let outside = probe(q, -1.6);
                        let ov = r.get(outside[0], outside[1]);
                        let gate = court && e == longest && (t - len / 2.0).abs() < 0.8;
                        let ok = ok_in && !gate && (court || matches!(ov, OUT | ROADC | BLD | EXCL));
                        if ok {
                            if run.is_none() {
                                run = Some(qi);
                            }
                            last = qi;
                        }
                        if (!ok || t + 0.5 > len + 0.01 || run.map_or(false, |s| geom::dist2(s, last) > 36.0)) && run.is_some() {
                            let s = run.take().unwrap();
                            if geom::dist2(s, last) > 1.5 * 1.5 {
                                out_items.push([if court { I_NET } else { I_FENCE }, s[0], s[1], last[0], last[1], fence_h]);
                            }
                            if ok {
                                run = Some(qi);
                            }
                        }
                        t += 0.5;
                    }
                }
            }
        }

        // park trees: on the planting beds every 6 m, on the lawns every 10 m, round the edge of
        // the dirt and paved parks every 7 m, off the paths, roads and everything placed
        let species: &[u8] = match ptype {
            T_TRAIL => &[2, 4, 6, 2, 4, 6, 8],
            T_CHILD | T_SMALL => &[2, 4, 6, 7, 0, 8, 2],
            T_NEIGH => &[2, 4, 6, 5, 7, 2, 0],
            T_HILL => &[6, 6, 2, 4],
            _ => if p.cls == C_CEMETERY { &[6] } else { &[2, 6, 4, 0] },
        };
        let mut placed: Vec<P2> = Vec::new();
        let tree_ok = |l: &Local, c: P2, placed: &Vec<P2>, gap: f32| -> bool {
            let Some(k) = l.at(c) else { return false };
            l.inside[k] && !l.taken[k] && l.d_out[k] >= 0.8 && l.d_path[k] >= 1.6 && l.d_road[k] >= 2.2 && matches!(l.cls[k], BED | LAWN | DIRT | PAVE) && !placed.iter().any(|q| geom::dist2(*q, c) < gap * gap)
        };
        // mapped trees first
        for q in mine.iter().filter(|q| q.0 == 8) {
            if tree_ok(&l, q.1, &placed, 2.5) {
                placed.push(q.1);
                trees.push((q.1[0], q.1[1], species[(hash2(q.1[0] as i32, q.1[1] as i32) as usize) % species.len()], 8));
            }
        }
        if p.cls != C_PLAY && p.cls != C_PITCH {
            let sp_grid = 3.0;
            let (gi0, gj0) = ((lx0 / sp_grid).floor() as i32, (lz0 / sp_grid).floor() as i32);
            let (gi1, gj1) = (((lx0 + lw as f32) / sp_grid).ceil() as i32, ((lz0 + lh as f32) / sp_grid).ceil() as i32);
            for gj in gj0..gj1 {
                for gi in gi0..gi1 {
                    let h = hash2(gi ^ 0x5bd1, gj ^ 0x1b87);
                    let c = [(gi as f32 + 0.5 + ((h & 255) as f32 / 255.0 - 0.5) * 0.9) * sp_grid, (gj as f32 + 0.5 + (((h >> 8) & 255) as f32 / 255.0 - 0.5) * 0.9) * sp_grid];
                    let Some(k) = l.at(c) else { continue };
                    if !l.inside[k] {
                        continue;
                    }
                    let gap = match l.cls[k] {
                        BED => 6.0,
                        LAWN => if ptype == T_TRAIL { 7.0 } else { 10.0 },
                        DIRT | PAVE => if l.d_out[k] < 5.0 { 7.0 } else { 0.0 },
                        _ => 0.0,
                    };
                    if gap == 0.0 || !tree_ok(&l, c, &placed, gap) {
                        continue;
                    }
                    placed.push(c);
                    let sc = (((h >> 16) & 15) as u8).min(15);
                    trees.push((c[0], c[1], species[((h >> 20) as usize) % species.len()], sc));
                }
            }
        }
        for it in &out_items {
            stats[it[0] as usize] += 1;
        }
        items.extend(out_items);
    }
    eprintln!("parks by type (child, small, neighbourhood, trail, hill): found {:?}, drawn {:?}; areas laid out {}", by_type, drawn_type, laid);
    eprintln!("parks not drawn, by what mostly lies under them (left out, building, road, path, other green, no tile or none): {:?}", why_not);
    eprintln!("items: bench {} lamp {} pergola {} pavilion {} gym machines {} play {} toilet {} drink {} sign {} fence {} net {} table {}; park trees {}", stats[1], stats[2], stats[3], stats[4], stats[5], stats[6], stats[7], stats[8], stats[9], stats[10], stats[11], stats[12], trees.len());

    // ---- drop what reaches a footway or a pavement (raster cuts are by cell centre; a bench
    // or trunk near a bend can still lean over the path)
    let (n_items, n_trees) = (items.len(), trees.len());
    items.retain(|it| {
        let mut sol = Vec::new();
        item_solid(it, &mut sol);
        !sol.chunks(6).any(|c| {
            let (f, r) = on_way(m, &ix, c);
            f || r
        })
    });
    trees.retain(|t| {
        let (f, r) = on_way(m, &ix, &[t.0, t.1, 0.0, 0.2, 0.2, 3.0]);
        !(f || r)
    });
    eprintln!("left out on a footway or pavement: items {}, park trees {}", n_items - items.len(), n_trees - trees.len());
    // ---- into the blocks
    for it in &items {
        let (x, z) = if it[0] == I_FENCE || it[0] == I_NET { ((it[1] + it[3]) / 2.0, (it[2] + it[4]) / 2.0) } else { (it[1], it[2]) };
        if let Some(b) = r.blocks.get_mut(&bkey(x, z)) {
            b.items.extend_from_slice(it);
            item_solid(it, &mut b.solid);
        }
    }
    for t in &trees {
        if let Some(b) = r.blocks.get_mut(&bkey(t.0, t.1)) {
            b.trees.push(*t);
        }
    }
    // ---- write
    let mut obs_out = String::new();
    let mut s = String::with_capacity(4 << 20);
    s.push_str("{\"v\":1,\"block\":250,\"_doc\":\"Parks and green areas (crates/kta-core/examples/park_geo.rs from tools/world/park_osm.py). Derived from OpenStreetMap, (c) OpenStreetMap contributors, ODbL 1.0.\",\"blocks\":[\n");
    let num = |v: f32| -> String {
        let r = (v * 10.0).round() / 10.0;
        if r == r.trunc() { format!("{}", r as i64) } else { format!("{:.1}", r) }
    };
    let mut nblk = 0;
    let mut forest_n = 0usize;
    let mut first = true;
    for k in &keys {
        let b = &r.blocks[k];
        if !b.v.iter().any(|&v| green(v)) {
            continue;
        }
        // ground: runs of (length << 4 | class), LEB128, base64
        let mut bytes: Vec<u8> = Vec::new();
        let cls = |v: u8| if green(v) { v } else { OUT };
        let mut q = 0;
        while q < b.v.len() {
            let c = cls(b.v[q]);
            let mut e = q + 1;
            while e < b.v.len() && cls(b.v[e]) == c {
                e += 1;
            }
            let mut val = (((e - q) as u32) << 4) | c as u32;
            loop {
                let byte = (val & 127) as u8;
                val >>= 7;
                if val == 0 {
                    bytes.push(byte);
                    break;
                }
                bytes.push(byte | 128);
            }
            q = e;
        }
        let (x0, z0) = ((k.0 * B) as f32, (k.1 * B) as f32);
        let mut tb: Vec<u8> = Vec::new();
        for t in &b.trees {
            let xd = ((t.0 - x0) * 10.0).round().clamp(0.0, 2499.0) as u16;
            let zd = ((t.1 - z0) * 10.0).round().clamp(0.0, 2499.0) as u16;
            tb.extend_from_slice(&xd.to_le_bytes());
            tb.extend_from_slice(&zd.to_le_bytes());
            tb.push(t.2 | (t.3.min(15) << 4));
        }
        if !first {
            s.push_str(",\n");
        }
        first = false;
        // items: decimetres, the yaw (4th field, except on fences) in hundredths of a radian;
        // the collision boxes follow from them in the game (parks.ts `solidOf`, item_solid here)
        let fmt_item = |it: &[f32]| -> String {
            let fence = it[0] == I_FENCE || it[0] == I_NET;
            it.iter().enumerate().map(|(q, v)| if q == 3 && !fence { format!("{}", (v * 100.0).round() / 100.0) } else { num(*v) }).collect::<Vec<_>>().join(",")
        };
        s.push_str(&format!("{{\"b\":[{},{}],\"g\":\"{}\",\"t\":\"{}\",\"o\":[{}]}}", k.0, k.1, b64(&bytes), b64(&tb), b.items.chunks(6).map(|c| fmt_item(c)).collect::<Vec<_>>().join(",")));
        nblk += 1;
        // collision dump for the check tools: the same boxes as the game
        for c in b.solid.chunks(6) {
            obs_out.push_str(&format!("{} {} {} {} {} {}\n", c[0], c[1], c[2], c[3], c[4], c[5]));
        }
        for t in &b.trees {
            obs_out.push_str(&format!("{} {} 0 0.2 0.2 3\n", t.0, t.1));
        }
        let mut ft = Vec::new();
        forest_trees(&r, *k, &mut ft);
        forest_n += ft.len();
        for t in &ft {
            obs_out.push_str(&format!("{} {} 0 0.2 0.2 3\n", t.0, t.1));
        }
    }
    s.push_str("\n]}\n");
    std::fs::write(&a[5], &s).unwrap();
    eprintln!("wrote {} ({} bytes, {} blocks); forest trees (drawn by the game from the ground) {}", a[5], s.len(), nblk, forest_n);
    if let Ok(p) = std::env::var("OBS") {
        // check: no box reaches a footway (its drawn width) or a road's carriageway + pavement.
        // Each box is sampled at its centre, corners and edge points every 0.5 m.
        let (mut hit_foot, mut hit_road, mut ex) = (0usize, 0usize, Vec::new());
        for line in obs_out.lines() {
            let c: Vec<f32> = line.split(' ').map(|s| s.parse().unwrap()).collect();
            let (f, rr) = on_way(m, &ix, &c);
            hit_foot += f as usize;
            hit_road += rr as usize;
            if (f || rr) && ex.len() < 12 {
                ex.push(format!("({:.1}, {:.1}) {}x{} {}", c[0], c[1], c[3] * 2.0, c[4] * 2.0, if rr { "road" } else { "footway" }));
            }
        }
        eprintln!("obstacle boxes on a footway {}, on a road or its pavement {}; e.g. {:?}", hit_foot, hit_road, ex);
        std::fs::write(&p, obs_out).unwrap();
        eprintln!("obstacles -> {}", p);
    }
    if let Ok(v) = std::env::var("VIEW") {
        let f: Vec<&str> = v.split(',').collect();
        let (cx_, cz_, half): (f32, f32, f32) = (f[0].parse().unwrap(), f[1].parse().unwrap(), f[2].parse().unwrap());
        let n = (half * 2.0) as usize;
        let pal: [[u8; 3]; 25] = {
            let mut p = [[236u8, 232, 224]; 25];
            p[1] = [176, 168, 110];
            p[2] = [214, 196, 160];
            p[3] = [92, 110, 64];
            p[4] = [110, 84, 60];
            p[5] = [70, 130, 110];
            p[6] = [190, 120, 100];
            p[7] = [70, 120, 96];
            p[8] = [170, 70, 60];
            p[20] = [70, 70, 76];
            p[21] = [150, 150, 150];
            p[22] = [40, 40, 40];
            p[23] = [120, 160, 230];
            p
        };
        let mut px = format!("P6 {} {} 255\n", n, n).into_bytes();
        let mut img = vec![[236u8, 232, 224]; n * n];
        for j in 0..n {
            for i in 0..n {
                let (x, z) = (cx_ - half + i as f32 + 0.5, cz_ - half + j as f32 + 0.5);
                img[j * n + i] = pal[(r.get(x, z) as usize).min(24)];
            }
        }
        let mut mark = |x: f32, z: f32, rad: f32, col: [u8; 3]| {
            let rr = rad.ceil() as i32;
            for dj in -rr..=rr {
                for di in -rr..=rr {
                    let (i, j) = ((x - cx_ + half) as i32 + di, (z - cz_ + half) as i32 + dj);
                    if i >= 0 && j >= 0 && (i as usize) < n && (j as usize) < n && ((di * di + dj * dj) as f32) <= rad * rad {
                        img[j as usize * n + i as usize] = col;
                    }
                }
            }
        };
        for t in &trees {
            mark(t.0, t.1, 1.0, [20, 90, 30]);
        }
        for it in &items {
            if it[0] == I_FENCE || it[0] == I_NET {
                let len = ((it[3] - it[1]).powi(2) + (it[4] - it[2]).powi(2)).sqrt();
                let mut t = 0.0;
                while t <= len {
                    mark(it[1] + (it[3] - it[1]) * t / len.max(0.01), it[2] + (it[4] - it[2]) * t / len.max(0.01), 0.3, [10, 10, 10]);
                    t += 0.5;
                }
            } else {
                mark(it[1], it[2], 1.2, [230, 30, 160]);
            }
        }
        for p in &img {
            px.extend_from_slice(p);
        }
        std::fs::write(f[3], px).unwrap();
        eprintln!("view -> {}", f[3]);
    }
}

fn b64(b: &[u8]) -> String {
    const T: &[u8; 64] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    let mut s = String::with_capacity(b.len() * 4 / 3 + 4);
    for c in b.chunks(3) {
        let n = (c[0] as u32) << 16 | (*c.get(1).unwrap_or(&0) as u32) << 8 | *c.get(2).unwrap_or(&0) as u32;
        s.push(T[(n >> 18) as usize & 63] as char);
        s.push(T[(n >> 12) as usize & 63] as char);
        s.push(if c.len() > 1 { T[(n >> 6) as usize & 63] as char } else { '=' });
        s.push(if c.len() > 2 { T[n as usize & 63] as char } else { '=' });
    }
    s
}
