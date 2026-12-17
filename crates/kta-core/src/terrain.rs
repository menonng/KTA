//! The lie of the land (web/src/render/terrain.ts). The physics stay on the flat local plane;
//! the screen lifts every vertex by the height field T. A building is lifted by one height for
//! all of it, its pad: the lowest T round its outline, so its roof and its rows of windows stay
//! level (on a slope its uphill side sinks into the ground). The core meshes the buildings, so it
//! keeps the field to give every building vertex its pad (`MeshBuf::pad`).

use crate::geom::P2;

/// How far the uphill side of a building may sink below the land (m). Until 2026-12-17 a pad was
/// the lowest corner whatever the slope, and the uphill walls of big buildings on steep ground
/// went up to 25 m into the hill.
pub const SINK: f32 = 2.5;

/// A height field on a regular grid: point (i, j) at (x0 + i * step, z0 + j * step), row z.
#[derive(Clone, Debug, Default)]
pub struct Terrain {
    pub x0: f32,
    pub z0: f32,
    pub step: f32,
    pub nx: usize,
    pub nz: usize,
    /// T per point (m above the riverside streets).
    pub t: Vec<f32>,
}

impl Terrain {
    pub fn new(x0: f32, z0: f32, step: f32, nx: usize, nz: usize, t: Vec<f32>) -> Option<Self> {
        if nx < 2 || nz < 2 || step <= 0.0 || t.len() != nx * nz {
            return None;
        }
        Some(Terrain { x0, z0, step, nx, nz, t })
    }

    /// Decode a <region>.terrain.bin ('KTAT', version, x0, z0, step, nx, nz, unit, base, then
    /// nx * nz uint16 heights in `unit` m; as web/src/render/terrain.ts loadTerrain).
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
        let t = (0..nx * nz).map(|k| u16::from_le_bytes([b[36 + k * 2], b[37 + k * 2]]) as f32 * unit).collect();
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
