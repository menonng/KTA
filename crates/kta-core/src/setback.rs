//! Buildings pulled back off the carriageway. The building register and the street map are
//! surveyed separately, so in dense blocks a footprint's corner often lies a metre or two over a
//! street's centre line: drawn as it is, a wall stands in the road and no car gets through.
//! `Roads::building` moves such corners back to a clear distance from the centre line, on the
//! side the building stands; `Roads::carry` moves what hangs on those walls (signs) with them.
//! Used by the data tool on built tiles (`kta-datatool --patch-setback`), not at load.

use crate::data::{road, Building, Road, Sign, ONEWAY};
use crate::geom;

type P2 = [f32; 2];

const C: f32 = 32.0;

/// Clear distance from a road's centre line to the nearest wall (m), or 0 for ways walls may
/// stand on (footways, service ways into buildings, bus lanes of a wider road).
pub fn clear(r: &Road) -> f32 {
    match r.kind & !ONEWAY {
        road::RESIDENTIAL => 1.8,
        road::LINK => (r.width * 0.5 - 0.5).max(1.8),
        road::PRIMARY | road::SECONDARY | road::TERTIARY => (r.width * 0.5 - 1.0).max(1.8),
        _ => 0.0,
    }
}

/// A corner further over the centre line than this is not an overlap of two surveys but a
/// building that spans the street: left alone.
const DEEP: f32 = 4.0;

pub struct Roads {
    segs: Vec<(P2, P2, f32)>,
    grid: std::collections::HashMap<(i32, i32), Vec<u32>>,
}

#[derive(Default, Debug, Clone, Copy)]
pub struct Stats {
    pub moved: usize,
    pub corners: usize,
    pub collapsed: usize,
    pub spans: usize,
    pub signs: usize,
    pub removed: usize,
    pub signs_removed: usize,
}

fn key(x: f32, z: f32) -> (i32, i32) {
    ((x / C).floor() as i32, (z / C).floor() as i32)
}

impl Roads {
    pub fn new<'a>(roads: impl Iterator<Item = &'a Road>) -> Roads {
        let mut segs = Vec::new();
        let mut grid: std::collections::HashMap<(i32, i32), Vec<u32>> = Default::default();
        for r in roads {
            let c = clear(r);
            if c <= 0.0 {
                continue;
            }
            for w in r.pts.windows(2) {
                let (a, b) = (w[0], w[1]);
                if geom::dist2(a, b) < 1e-4 {
                    continue;
                }
                let pad = c + DEEP;
                let (k0, k1) = (key(a[0].min(b[0]) - pad, a[1].min(b[1]) - pad), key(a[0].max(b[0]) + pad, a[1].max(b[1]) + pad));
                for cx in k0.0..=k1.0 {
                    for cz in k0.1..=k1.1 {
                        grid.entry((cx, cz)).or_default().push(segs.len() as u32);
                    }
                }
                segs.push((a, b, c));
            }
        }
        Roads { segs, grid }
    }

    /// `p` moved off every centre line it is too close to, to the side `home` (the building's
    /// middle) lies on. None when it stands clear already.
    fn push(&self, p: P2, home: P2) -> Option<P2> {
        let mut q = p;
        let mut moved = false;
        for _ in 0..2 {
            let Some(ids) = self.grid.get(&key(q[0], q[1])) else { break };
            let mut again = false;
            for &i in ids {
                let (a, b, c) = self.segs[i as usize];
                let (dx, dz) = (b[0] - a[0], b[1] - a[1]);
                let len = dx.hypot(dz);
                let (ux, uz) = (dx / len, dz / len);
                // along and across the segment (across: + to the right of a -> b)
                let t = (q[0] - a[0]) * ux + (q[1] - a[1]) * uz;
                if t < -c || t > len + c {
                    continue;
                }
                let s = (q[0] - a[0]) * uz - (q[1] - a[1]) * ux;
                let h = (home[0] - a[0]) * uz - (home[1] - a[1]) * ux;
                // the building itself stands on the centre line: the street runs through it
                if h.abs() < c + 0.5 {
                    continue;
                }
                let side = h.signum();
                let d = s * side;
                // (a corner already at the line, give or take the tiles' rounding, stays)
                if d >= c - 0.08 || d < -DEEP {
                    continue;
                }
                // past the segment's end only the round of its cap counts
                if (t < 0.0 || t > len) && seg_d2(q, a, b) >= c * c {
                    continue;
                }
                let k = (c - d) * side;
                q = [q[0] + uz * k, q[1] - ux * k];
                moved = true;
                again = true;
            }
            if !again {
                break;
            }
        }
        moved.then_some(q)
    }

    /// Pull one footprint back. Returns the old outline if any corner moved.
    pub fn building(&self, b: &mut Building, st: &mut Stats) -> Option<Vec<P2>> {
        if b.pts.len() < 3 {
            return None;
        }
        let home = geom::centroid(&b.pts);
        let mut new = b.pts.clone();
        let mut n = 0;
        for p in new.iter_mut() {
            if let Some(q) = self.push(*p, home) {
                *p = q;
                n += 1;
            }
        }
        if n == 0 {
            return None;
        }
        let (a0, a1) = (geom::signed_area(&b.pts), geom::signed_area(&new));
        // Turned inside out or shrunk to a sliver: not a corner over the kerb, leave it.
        if a0 * a1 <= 0.0 || a1.abs() < a0.abs() * 0.45 || a1.abs() < 8.0 {
            st.collapsed += 1;
            return None;
        }
        st.moved += 1;
        st.corners += n;
        Some(std::mem::replace(&mut b.pts, new))
    }

    /// Does a centre line still cross this footprint (a building spanning the street)?
    pub fn spans(&self, b: &Building) -> bool {
        let n = b.pts.len();
        (0..n).any(|i| {
            let (p, q) = (b.pts[i], b.pts[(i + 1) % n]);
            let m = [(p[0] + q[0]) * 0.5, (p[1] + q[1]) * 0.5];
            self.grid.get(&key(m[0], m[1])).is_some_and(|ids| ids.iter().any(|&j| {
                let (a, c, _) = self.segs[j as usize];
                crosses(p, q, a, c)
            }))
        })
    }
}

fn crosses(p: P2, q: P2, a: P2, b: P2) -> bool {
    let o = |u: P2, v: P2, w: P2| (v[0] - u[0]) * (w[1] - u[1]) - (v[1] - u[1]) * (w[0] - u[0]);
    o(p, q, a) * o(p, q, b) < 0.0 && o(a, b, p) * o(a, b, q) < 0.0
}

/// Signs hung on (or stood before) walls that moved go with them: each sign within reach of an
/// old wall takes that wall's shift at its place along it.
pub fn carry(signs: &mut [Sign], walls: &[(Vec<P2>, Vec<P2>)]) -> usize {
    let mut grid: std::collections::HashMap<(i32, i32), Vec<(u32, u32)>> = Default::default();
    for (wi, (old, new)) in walls.iter().enumerate() {
        for i in 0..old.len() {
            let j = (i + 1) % old.len();
            if old[i] == new[i] && old[j] == new[j] {
                continue;
            }
            let (k0, k1) = (key(old[i][0].min(old[j][0]) - 2.5, old[i][1].min(old[j][1]) - 2.5), key(old[i][0].max(old[j][0]) + 2.5, old[i][1].max(old[j][1]) + 2.5));
            for cx in k0.0..=k1.0 {
                for cz in k0.1..=k1.1 {
                    grid.entry((cx, cz)).or_default().push((wi as u32, i as u32));
                }
            }
        }
    }
    let mut n = 0;
    for s in signs.iter_mut() {
        let p = [s.x, s.z];
        // standing signs are out on the pavement before the wall
        let reach: f32 = if s.mount == 3 { 2.2 } else { 0.9 };
        let mut best: Option<(f32, P2)> = None;
        for &(wi, i) in grid.get(&key(p[0], p[1])).map(|v| v.as_slice()).unwrap_or(&[]) {
            let (old, new) = &walls[wi as usize];
            let (i, j) = (i as usize, (i as usize + 1) % old.len());
            let c = geom::closest_on_segment(p, old[i], old[j]).0;
            let d2 = geom::dist2(p, c);
            if d2 >= reach * reach || best.is_some_and(|b| b.0 <= d2) {
                continue;
            }
            let len = geom::dist2(old[i], old[j]).sqrt().max(1e-3);
            let u = geom::dist2(old[i], c).sqrt() / len;
            let shift = [(new[i][0] - old[i][0]) * (1.0 - u) + (new[j][0] - old[j][0]) * u, (new[i][1] - old[i][1]) * (1.0 - u) + (new[j][1] - old[j][1]) * u];
            best = Some((d2, shift));
        }
        if let Some((_, sh)) = best {
            if sh[0].abs() + sh[1].abs() > 0.01 {
                s.x += sh[0];
                s.z += sh[1];
                n += 1;
            }
        }
    }
    n
}

/// Squared distance from a point to a segment. (`geom::closest_on_segment` hands back the point
/// and how far along it is, not how far away.)
fn seg_d2(p: P2, a: P2, b: P2) -> f32 {
    geom::dist2(p, geom::closest_on_segment(p, a, b).0)
}

/// A footprint this small with a street's centre line still through it is a shed or a lean-to
/// surveyed onto the alley: it is taken out, with its signs (`drop_signs`).
pub const SMALL: f32 = 100.0;

/// Signs of footprints that were removed: those inside one, or on or just before its walls and
/// no nearer to a wall of a building that stays (`kept`: the outlines that remain). Returns how
/// many went.
pub fn drop_signs(signs: &mut Vec<Sign>, gone: &[Vec<P2>], kept: &[&[P2]]) -> usize {
    let cells = |f: &[P2], pad: f32| {
        let (mut x0, mut z0, mut x1, mut z1) = (f32::MAX, f32::MAX, f32::MIN, f32::MIN);
        for p in f {
            x0 = x0.min(p[0]);
            z0 = z0.min(p[1]);
            x1 = x1.max(p[0]);
            z1 = z1.max(p[1]);
        }
        let (k0, k1) = (key(x0 - pad, z0 - pad), key(x1 + pad, z1 + pad));
        (k0.0..=k1.0).flat_map(move |cx| (k0.1..=k1.1).map(move |cz| (cx, cz)))
    };
    let mut grid: std::collections::HashMap<(i32, i32), (Vec<u32>, Vec<u32>)> = Default::default();
    for (i, f) in gone.iter().enumerate() {
        for c in cells(f, 2.5) {
            grid.entry(c).or_default().0.push(i as u32);
        }
    }
    for (i, f) in kept.iter().enumerate() {
        for c in cells(f, 2.5) {
            if let Some(e) = grid.get_mut(&c) {
                e.1.push(i as u32);
            }
        }
    }
    // Squared distance from a point to the nearest edge of an outline.
    let edge = |p: P2, f: &[P2]| (0..f.len()).map(|k| seg_d2(p, f[k], f[(k + 1) % f.len()])).fold(f32::MAX, f32::min);
    let before = signs.len();
    signs.retain(|s| {
        let p = [s.x, s.z];
        let reach: f32 = if s.mount == 3 { 2.2 } else { 0.9 };
        let Some((g, k)) = grid.get(&key(p[0], p[1])) else { return true };
        if g.iter().any(|&i| geom::point_in_polygon(p, &gone[i as usize])) {
            return false;
        }
        let dg = g.iter().map(|&i| edge(p, &gone[i as usize])).fold(f32::MAX, f32::min);
        if dg >= reach * reach {
            return true;
        }
        let dk = k.iter().map(|&i| edge(p, kept[i as usize])).fold(f32::MAX, f32::min);
        dk < dg
    });
    before - signs.len()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_corner_over_the_centre_line_is_pulled_back_and_its_sign_goes_with_it() {
        let street = Road { pts: vec![[0.0, -50.0], [0.0, 50.0]], kind: road::RESIDENTIAL, width: 6.0, name: 0 };
        let roads = Roads::new([&street].into_iter());
        // a house east of the street whose west wall lies 0.5 m beyond the centre line
        let mut b = Building { pts: vec![[-0.5, 0.0], [9.0, 0.0], [9.0, 8.0], [-0.5, 8.0]], height: 9.0, ..Default::default() };
        let mut st = Stats::default();
        let old = roads.building(&mut b, &mut st).expect("moved");
        assert_eq!(st.corners, 2);
        for p in &b.pts {
            assert!(p[0] >= 1.8 - 1e-3, "corner at {p:?} still in the street");
        }
        assert_eq!(b.pts[1], [9.0, 0.0]);
        // a wall sign on the old west wall
        let mut signs = vec![Sign { x: -0.6, y: 3.0, z: 4.0, ..Default::default() }];
        assert_eq!(carry(&mut signs, &[(old, b.pts.clone())]), 1);
        assert!((signs[0].x - 1.7).abs() < 0.01, "sign at {}", signs[0].x);
        // the neighbour's sign across the street, in the same grid cell, stays where it is
        let mut far = vec![Sign { x: -6.0, y: 3.0, z: 4.0, ..Default::default() }, Sign { x: 4.0, y: 3.0, z: 20.0, ..Default::default() }];
        assert_eq!(carry(&mut far, &[(roads_old(), b.pts.clone())]), 0);
        assert_eq!((far[0].x, far[1].x), (-6.0, 4.0));
        // a block the street runs through is left as it is
        let mut span = Building { pts: vec![[-6.0, 20.0], [6.0, 20.0], [6.0, 30.0], [-6.0, 30.0]], height: 9.0, ..Default::default() };
        assert!(roads.building(&mut span, &mut st).is_none());
        assert!(roads.spans(&span));
    }

    fn roads_old() -> Vec<P2> {
        vec![[-0.5, 0.0], [9.0, 0.0], [9.0, 8.0], [-0.5, 8.0]]
    }

    #[test]
    fn a_removed_shed_takes_its_own_signs_and_not_the_neighbours() {
        let shed: Vec<P2> = vec![[-2.0, 0.0], [2.0, 0.0], [2.0, 4.0], [-2.0, 4.0]];
        let house: Vec<P2> = vec![[2.6, 0.0], [10.0, 0.0], [10.0, 4.0], [2.6, 4.0]];
        let mut signs = vec![
            Sign { x: 0.0, y: 3.0, z: 2.0, ..Default::default() },   // inside the shed
            Sign { x: 0.0, y: 3.0, z: -0.3, ..Default::default() },  // on its front wall
            Sign { x: 2.45, y: 3.0, z: 2.0, ..Default::default() },  // on the house's side wall, nearer to it
            Sign { x: 6.0, y: 3.0, z: -0.3, ..Default::default() },  // on the house's front
            Sign { x: 0.0, y: 3.0, z: -20.0, ..Default::default() }, // far away
        ];
        assert_eq!(drop_signs(&mut signs, &[shed], &[&house]), 2);
        assert_eq!(signs.iter().map(|s| s.x).collect::<Vec<_>>(), vec![2.45, 6.0, 0.0]);
    }
}
