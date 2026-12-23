//! The street wins over the footprint. `setback` pulls back corners that lie a metre or two over
//! a street's centre line; what it leaves (a long wall that cuts across a carriageway with both
//! its ends outside, footprints a street runs right through, a way that ends inside a block) still
//! stood in the road: cars hit walls in the middle of their lane and the drawn block covered the
//! street. The data tool (`kta-datatool --patch-roadclear`) cuts every footprint back to the edge
//! of the band cars drive along each street (`band`, as round-ended strips `capsule`), splitting
//! it where a street runs through, and moves standing light boxes off that band (or drops them
//! where there is no room beside it). Not used at load.

use crate::data::{road, Road, Sign, ONEWAY};
use crate::geom;

type P2 = [f32; 2];

const C: f32 = 32.0;

/// Half width (m) of the band kept clear of walls along a road, or 0 for ways walls may stand
/// on. Main roads: the carriageway (lanes fill it, traffic.ts buildLanes) less a 0.2 m kerb
/// gutter; alleys: 1.8 m either side of the centre line, as `setback::clear` (their drawn width
/// often takes in the doorsteps; 3.6 m between walls is a car and room to open its doors).
pub fn band(r: &Road) -> f32 {
    match r.kind & !ONEWAY {
        road::RESIDENTIAL => 1.8,
        road::PRIMARY | road::SECONDARY | road::TERTIARY | road::LINK => (r.width * 0.5 - 0.2).max(1.8),
        _ => 0.0,
    }
}

/// Half width (m) kept clear along a service way that goes on through a footprint: a car and a
/// little over a metre. Service ways are not in `band` (walls may stand close to a driveway); the
/// data tool clears just the stretches a wall stands in (`kta-datatool --patch-passages`).
pub const SERVICE_BAND: f32 = 1.5;

/// Half width kept clear under a building the way runs through (crate::passage), 0 for ways no
/// car drives.
pub fn band_through(r: &Road) -> f32 {
    match r.kind & !ONEWAY {
        road::SERVICE => SERVICE_BAND,
        road::BUS => r.width * 0.5,
        _ => band(r),
    }
}

/// Overlaps shallower than this are rounding in the tiles, not walls in the road.
pub const EPS: f32 = 0.05;

pub struct Bands {
    /// a, b, half width
    segs: Vec<(P2, P2, f32)>,
    grid: std::collections::HashMap<(i32, i32), Vec<u32>>,
}

#[derive(Default, Debug, Clone, Copy)]
pub struct Stats {
    /// footprints cut back, of which split in two or more, and taken out (nothing big enough left)
    pub cut: usize,
    pub split: usize,
    pub removed: usize,
    /// footprint area given to the streets (m²)
    pub area: f64,
    /// footprints left alone: lifted on piers over a through road, by a landmark, huge, or
    /// one the cut would leave with a hole
    pub kept: usize,
    /// standing light boxes in all, moved off the band, and dropped (no room beside it)
    pub boxes: usize,
    pub boxes_moved: usize,
    pub boxes_dropped: usize,
    /// wall signs moved with the wall they hung on
    pub signs_moved: usize,
}

fn key(x: f32, z: f32) -> (i32, i32) {
    ((x / C).floor() as i32, (z / C).floor() as i32)
}

impl Bands {
    pub fn new<'a>(roads: impl Iterator<Item = &'a Road>) -> Bands {
        let mut segs = Vec::new();
        let mut grid: std::collections::HashMap<(i32, i32), Vec<u32>> = Default::default();
        for r in roads {
            let c = band(r);
            if c <= 0.0 {
                continue;
            }
            for w in r.pts.windows(2) {
                let (a, b) = (w[0], w[1]);
                if geom::dist2(a, b) < 1e-4 {
                    continue;
                }
                let pad = c + 1.0;
                let (k0, k1) = (key(a[0].min(b[0]) - pad, a[1].min(b[1]) - pad), key(a[0].max(b[0]) + pad, a[1].max(b[1]) + pad));
                for cx in k0.0..=k1.0 {
                    for cz in k0.1..=k1.1 {
                        grid.entry((cx, cz)).or_default().push(segs.len() as u32);
                    }
                }
                segs.push((a, b, c));
            }
        }
        Bands { segs, grid }
    }

    /// How many strips there are.
    pub fn len(&self) -> usize {
        self.segs.len()
    }

    pub fn is_empty(&self) -> bool {
        self.segs.is_empty()
    }

    /// One more strip to keep clear: from `a` to `b`, `c` m either side.
    pub fn add(&mut self, a: P2, b: P2, c: f32) {
        if geom::dist2(a, b) < 1e-4 {
            return;
        }
        let pad = c + 1.0;
        let (k0, k1) = (key(a[0].min(b[0]) - pad, a[1].min(b[1]) - pad), key(a[0].max(b[0]) + pad, a[1].max(b[1]) + pad));
        for cx in k0.0..=k1.0 {
            for cz in k0.1..=k1.1 {
                self.grid.entry((cx, cz)).or_default().push(self.segs.len() as u32);
            }
        }
        self.segs.push((a, b, c));
    }

    /// Segments whose band may reach into the box lo..hi.
    pub fn near(&self, lo: P2, hi: P2) -> Vec<u32> {
        let (k0, k1) = (key(lo[0], lo[1]), key(hi[0], hi[1]));
        let mut v = Vec::new();
        for cx in k0.0..=k1.0 {
            for cz in k0.1..=k1.1 {
                if let Some(ids) = self.grid.get(&(cx, cz)) {
                    v.extend_from_slice(ids);
                }
            }
        }
        v.sort_unstable();
        v.dedup();
        v
    }

    /// Does the outline reach into segment i's band (points within its half width of the
    /// segment, by more than EPS)?
    pub fn reaches(&self, pts: &[P2], i: usize) -> bool {
        let (a, b, c) = self.segs[i];
        let lim = (c - EPS) * (c - EPS);
        let n = pts.len();
        if pts.iter().any(|&p| geom::dist2(p, geom::closest_on_segment(p, a, b).0) < lim) {
            return true;
        }
        // an edge passing through the band with both ends outside it
        (0..n).any(|k| seg_seg_d2(pts[k], pts[(k + 1) % n], a, b) < lim)
    }

    /// Segment i's band as a polygon: a strip with round ends (12-gon caps drawn round the circle,
    /// so a wall cut along one stands clear of it), counter-clockwise in (x, z).
    pub fn capsule(&self, i: usize) -> Vec<P2> {
        let (a, b, c) = self.segs[i];
        let c = c / (std::f32::consts::PI / 12.0).cos() + 0.01;
        let (dx, dz) = (b[0] - a[0], b[1] - a[1]);
        let th = dz.atan2(dx);
        let mut out = Vec::with_capacity(14);
        // the cap round b (angles th - 90° .. th + 90°), then round a
        for (p, base) in [(b, th - std::f32::consts::FRAC_PI_2), (a, th + std::f32::consts::FRAC_PI_2)] {
            for k in 0..=6 {
                let ang = base + k as f32 * std::f32::consts::PI / 6.0;
                out.push([p[0] + c * ang.cos(), p[1] + c * ang.sin()]);
            }
        }
        out
    }

    /// Does p lie on the edge of some band (and inside none)? A wall there is a new street face.
    pub fn on_edge(&self, p: P2) -> bool {
        let mut edge = false;
        for i in self.near(p, p) {
            let (a, b, c) = self.segs[i as usize];
            let d = geom::dist2(p, geom::closest_on_segment(p, a, b).0).sqrt();
            if d < c - 0.08 {
                return false;
            }
            edge |= d < c + 0.08;
        }
        edge
    }

    /// Push a point (with a body `r` round it) off every band it is in, to the side it stands
    /// on. Returns the moved point, or None if it stands clear.
    fn push(&self, p: P2, r: f32, margin: f32) -> Option<P2> {
        let mut q = p;
        let mut moved = false;
        for _ in 0..3 {
            let mut again = false;
            for i in self.near([q[0] - r, q[1] - r], [q[0] + r, q[1] + r]) {
                let (a, b, c) = self.segs[i as usize];
                let (dx, dz) = (b[0] - a[0], b[1] - a[1]);
                let len = dx.hypot(dz);
                let (u, v) = ([dx / len, dz / len], [-dz / len, dx / len]);
                let d = [q[0] - a[0], q[1] - a[1]];
                let (t, s) = (d[0] * u[0] + d[1] * u[1], d[0] * v[0] + d[1] * v[1]);
                if t < -r || t > len + r {
                    continue;
                }
                let need = c + r + margin;
                // (within the tiles' rounding of where it should be: it is there)
                if s.abs() >= need - 0.03 {
                    continue;
                }
                // past the ends only the round cap counts
                if (t < 0.0 || t > len) && geom::dist2(q, geom::closest_on_segment(q, a, b).0) >= (need - 0.03) * (need - 0.03) {
                    continue;
                }
                let side = if s >= 0.0 { 1.0 } else { -1.0 };
                let k = (need - s.abs()) * side;
                q = [q[0] + v[0] * k, q[1] + v[1] * k];
                moved = true;
                again = true;
            }
            if !again {
                break;
            }
        }
        moved.then_some(q)
    }

    /// Is the point (radius r) clear of every band?
    pub fn clear_of(&self, p: P2, r: f32) -> bool {
        self.near([p[0] - r, p[1] - r], [p[0] + r, p[1] + r]).iter().all(|&i| {
            let (a, b, c) = self.segs[i as usize];
            geom::dist2(p, geom::closest_on_segment(p, a, b).0) >= (c + r - 0.03).powi(2)
        })
    }

    /// A standing light box (mount 3) off the bands: moved beside the band, or Err(()) when it
    /// cannot stand there (a wall in the way, `walls(p, r)`). Ok(false) when it stood clear.
    pub fn free_box(&self, s: &mut Sign, walls: &dyn Fn(P2, f32) -> bool) -> Result<bool, ()> {
        // its footprint as SegGrid takes it, (w/2 + 0.07) x 0.22, as a circle round it
        let r = (s.w * 0.5 + 0.07).hypot(0.22);
        let Some(q) = self.push([s.x, s.z], r, 0.1) else { return Ok(false) };
        if !self.clear_of(q, r) || walls(q, r * 0.6) {
            return Err(());
        }
        s.x = q[0];
        s.z = q[1];
        Ok(true)
    }

    /// A wall sign (or a rooftop cross) whose wall was cut back moves out with it: to `front`
    /// metres short of the band's edge (how far it stood out from its old wall; negative: back
    /// behind the edge, for one that was on the roof or inside the old outline).
    pub fn free_sign(&self, s: &mut Sign, front: f32) -> bool {
        match self.push([s.x, s.z], 0.0, -front) {
            Some(q) => {
                s.x = q[0];
                s.z = q[1];
                true
            }
            None => false,
        }
    }
}

/// Squared distance between segments p-q and a-b.
fn seg_seg_d2(p: P2, q: P2, a: P2, b: P2) -> f32 {
    let o = |u: P2, v: P2, w: P2| (v[0] - u[0]) * (w[1] - u[1]) - (v[1] - u[1]) * (w[0] - u[0]);
    if o(p, q, a) * o(p, q, b) < 0.0 && o(a, b, p) * o(a, b, q) < 0.0 {
        return 0.0;
    }
    let d = |x: P2, s0: P2, s1: P2| geom::dist2(x, geom::closest_on_segment(x, s0, s1).0);
    d(p, a, b).min(d(q, a, b)).min(d(a, p, q)).min(d(b, p, q))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_wall_across_the_band_reaches_it_and_the_capsule_covers_the_band() {
        let street = Road { pts: vec![[0.0, -50.0], [0.0, 50.0]], kind: road::RESIDENTIAL, width: 6.0, name: 0 };
        let bands = Bands::new([&street].into_iter());
        // a long wall across a corner of the band, both ends outside it
        assert!(bands.reaches(&[[-3.0, 20.0], [6.0, 11.0], [6.0, 20.0]], 0));
        // a house standing 1.8 m off the centre line (set back already) does not
        assert!(!bands.reaches(&[[1.8, 0.0], [9.0, 0.0], [9.0, 8.0], [1.8, 8.0]], 0));
        let cap = bands.capsule(0);
        assert!(geom::point_in_polygon([1.7, 0.0], &cap) && geom::point_in_polygon([0.0, 51.7], &cap));
        assert!(!geom::point_in_polygon([1.9, 0.0], &cap) && !geom::point_in_polygon([0.0, 52.0], &cap));
        assert!(bands.on_edge([1.8, 3.0]) && !bands.on_edge([1.0, 3.0]) && !bands.on_edge([3.0, 3.0]));
    }

    #[test]
    fn a_light_box_in_the_lane_moves_to_the_kerb_or_goes() {
        let street = Road { pts: vec![[0.0, -50.0], [0.0, 50.0]], kind: road::SECONDARY, width: 10.0, name: 0 };
        let bands = Bands::new([&street].into_iter());
        let mut s = Sign { x: 3.0, y: 0.0, z: 0.0, w: 0.6, mount: 3, ..Default::default() };
        assert_eq!(bands.free_box(&mut s, &|_, _| false), Ok(true));
        assert!(s.x >= 4.8 + 0.3, "box at {}", s.x);
        // no room: a wall right behind the kerb
        let mut s = Sign { x: -3.0, y: 0.0, z: 0.0, w: 0.6, mount: 3, ..Default::default() };
        assert_eq!(bands.free_box(&mut s, &|p, _| p[0] < -5.0), Err(()));
        let mut s = Sign { x: 7.0, y: 0.0, z: 0.0, w: 0.6, mount: 3, ..Default::default() };
        assert_eq!(bands.free_box(&mut s, &|_, _| false), Ok(false));
    }
}
