//! The raised railways laid over the land (crate::railway gives the levels on a flat map).
//!
//! The screen lifts everything by the land under it (crate::terrain), a viaduct too: at one height
//! over the street it copied every dip and bump. A line is built on a profile of its own, long
//! straight grades joined by long curves, so what is worked out here is the rail level over the
//! sea, the land and the height over the street together; the height over the street follows.
//!
//! The rules: at most `GRADE` (35 per mille, the limit of a metro's running line: 도시철도건설규칙;
//! 서울시 지하철 설계기준 gives the same) and vertical curves of about 3,000 m radius (the same
//! standard's, wherever the grade changes by more than 5 per mille), which the smoothing over
//! `EVEN` metres comes to. Kept as they are: the level beside an elevated station's platform
//! (`subway::above_rail`), a line's way into a tunnel, track at grade away from a viaduct. Over a road
//! there is `OVER` to the rails, under a road's deck `CLEAR_RAIL`; elsewhere `LEAST` at the least.

use crate::data::{road, track, MapData, ONEWAY};
use crate::geom::{closest_on_segment, dist2, FastMap, P2};
use crate::railway::{cell, elevated, GRADE};
use crate::roadlevel::{CLEAR_RAIL, VIADUCT};
use std::cmp::Reverse;
use std::collections::BinaryHeap;

/// Rails over a road's surface: 4.5 m of headroom (도로의 구조·시설 기준에 관한 규칙) and the
/// girder drawn (2 m).
pub const OVER: f32 = 6.5;
/// Lowest rail level on a viaduct where no road passes under (m over the street).
pub const LEAST: f32 = 5.6;
/// The smoothing's reach (standard deviation, m).
const EVEN: f32 = 80.0;
/// A viaduct is carried on into track at grade no farther than this (m).
const REACH: f32 = 700.0;
/// Rounds of raising the line where it came out too low (or lowering where too high).
const ROUNDS: usize = 6;
/// The easing out of a level that had to be kept (m).
const EASE: f32 = 260.0;
/// Half the easing of a ramp's foot onto the ground (m of height).
const FOOT: f32 = 0.7;

#[derive(Clone, Copy, PartialEq)]
struct Dist(f32, u32);
impl Eq for Dist {}
impl PartialOrd for Dist {
    fn partial_cmp(&self, o: &Self) -> Option<std::cmp::Ordering> {
        Some(self.cmp(o))
    }
}
impl Ord for Dist {
    fn cmp(&self, o: &Self) -> std::cmp::Ordering {
        self.0.total_cmp(&o.0).then(self.1.cmp(&o.1))
    }
}

/// Neighbours of each node, flat: (start per node, (node, metres)).
struct Net {
    start: Vec<u32>,
    nb: Vec<(u32, f32)>,
}

impl Net {
    fn new(n: usize, links: &[(u32, u32, f32)]) -> Net {
        let mut start = vec![0u32; n + 1];
        for &(a, b, _) in links {
            start[a as usize + 1] += 1;
            start[b as usize + 1] += 1;
        }
        for i in 0..n {
            start[i + 1] += start[i];
        }
        let (mut at, mut nb) = (start.clone(), vec![(0u32, 0.0f32); links.len() * 2]);
        for &(a, b, l) in links {
            for (x, y) in [(a, b), (b, a)] {
                nb[at[x as usize] as usize] = (y, l);
                at[x as usize] += 1;
            }
        }
        Net { start, nb }
    }
    fn of(&self, i: usize) -> &[(u32, f32)] {
        &self.nb[self.start[i] as usize..self.start[i + 1] as usize]
    }
    /// The least of `from + slope * distance` at every node, and the node it comes from.
    fn spread(&self, from: &[f32], slope: f32) -> (Vec<f32>, Vec<u32>) {
        let mut v = from.to_vec();
        let mut src: Vec<u32> = (0..from.len() as u32).collect();
        let mut q: BinaryHeap<Reverse<Dist>> = v.iter().enumerate().filter(|(_, d)| d.is_finite()).map(|(i, &d)| Reverse(Dist(d, i as u32))).collect();
        while let Some(Reverse(Dist(d, i))) = q.pop() {
            if d > v[i as usize] {
                continue;
            }
            for &(j, l) in self.of(i as usize) {
                let w = d + slope * l;
                if w < v[j as usize] - 1e-5 {
                    v[j as usize] = w;
                    src[j as usize] = src[i as usize];
                    q.push(Reverse(Dist(w, j)));
                }
            }
        }
        (v, src)
    }
    /// Rounds of the neighbours' mean that spread a value over about `EVEN` metres.
    fn even(&self, v: &mut Vec<f32>, step: f32) {
        let mut w = v.clone();
        for _ in 0..(2.0 * (EVEN / step).powi(2)).ceil() as usize {
            for i in 0..v.len() {
                let (mut a, mut b) = (0.0f32, 0.0f32);
                for &(j, l) in self.of(i) {
                    a += v[j as usize] / l;
                    b += 1.0 / l;
                }
                w[i] = if b > 0.0 { 0.5 * v[i] + 0.5 * a / b } else { v[i] };
            }
            std::mem::swap(v, &mut w);
        }
    }
}

/// The far end of a line's own bridge over the Han, whose track the river renderer draws
/// (render/hanriver.ts): a raised line's loose end across the water, each heading for the other.
/// Pairs of (track, last point?).
pub fn river_spans(m: &MapData) -> Vec<[(u32, bool); 2]> {
    let key = |p: P2| ((p[0] * 2.0).round() as i32, (p[1] * 2.0).round() as i32);
    let mut uses: FastMap<(i32, i32), u32> = FastMap::default();
    for t in m.tracks.iter().filter(|t| t.kind == track::SUBWAY) {
        for p in &t.pts {
            *uses.entry(key(*p)).or_default() += 1;
        }
    }
    let mut ends: Vec<(u32, bool, P2, P2)> = Vec::new();
    for (ti, t) in m.tracks.iter().enumerate() {
        let n = t.pts.len();
        if n < 2 || !elevated(t.kind, t.flags) {
            continue;
        }
        for (last, a, b) in [(false, t.pts[1], t.pts[0]), (true, t.pts[n - 2], t.pts[n - 1])] {
            if uses[&key(b)] == 1 {
                let l = dist2(a, b).sqrt().max(1e-3);
                ends.push((ti as u32, last, b, [(b[0] - a[0]) / l, (b[1] - a[1]) / l]));
            }
        }
    }
    let mut out = Vec::new();
    let mut used = vec![false; ends.len()];
    for i in 0..ends.len() {
        // the end straight ahead: the one farthest from being off to the side
        let mut best: Option<(f32, usize)> = None;
        for j in 0..ends.len() {
            let (a, b) = (&ends[i], &ends[j]);
            let l = dist2(a.2, b.2).sqrt();
            if used[i] || used[j] || i == j || !(200.0..2000.0).contains(&l) {
                continue;
            }
            let d = [(b.2[0] - a.2[0]) / l, (b.2[1] - a.2[1]) / l];
            let (ca, cb) = (a.3[0] * d[0] + a.3[1] * d[1], -(b.3[0] * d[0] + b.3[1] * d[1]));
            let off = 2.0 - ca - cb;
            if ca > 0.94 && cb > 0.94 && best.map_or(true, |x| off < x.0) {
                best = Some((off, j));
            }
        }
        if let Some((_, j)) = best {
            used[i] = true;
            used[j] = true;
            out.push([(ends[i].0, ends[i].1), (ends[j].0, ends[j].1)]);
        }
    }
    out
}

/// The rail levels over the street, laid over `m.land`. `flat`: the levels on a flat map, per
/// track point. `roads`: road segments by cell near the tracks (crate::railway).
pub(crate) fn lay(m: &MapData, flat: Vec<Vec<f32>>, roads: &FastMap<(i32, i32), Vec<(u32, u32)>>) -> Vec<Vec<f32>> {
    let Some(land) = m.land.as_deref() else { return flat };
    let key = |p: P2| ((p[0] * 2.0).round() as i32, (p[1] * 2.0).round() as i32);
    // nodes: the points of every track of a kind with raised ones, shared where tracks meet
    let mut id: FastMap<(i32, i32), u32> = FastMap::default();
    let mut pos: Vec<P2> = Vec::new();
    let mut raised: Vec<bool> = Vec::new();
    let mut ids: Vec<Vec<u32>> = Vec::with_capacity(m.tracks.len());
    let mut links: Vec<(u32, u32, f32)> = Vec::new();
    for t in &m.tracks {
        if t.kind != track::SUBWAY {
            ids.push(Vec::new());
            continue;
        }
        let v: Vec<u32> = t
            .pts
            .iter()
            .map(|&p| {
                let i = *id.entry(key(p)).or_insert_with(|| {
                    pos.push(p);
                    raised.push(false);
                    (pos.len() - 1) as u32
                });
                raised[i as usize] |= elevated(t.kind, t.flags);
                i
            })
            .collect();
        for w in v.windows(2) {
            if w[0] != w[1] {
                links.push((w[0], w[1], dist2(pos[w[0] as usize], pos[w[1] as usize]).sqrt().max(0.5)));
            }
        }
        ids.push(v);
    }
    if !raised.iter().any(|&r| r) {
        return flat;
    }
    // over the river, where the line has no track here
    const STEP: f32 = 8.0;
    for [a, b] in river_spans(m) {
        let end = |e: (u32, bool)| if e.1 { *ids[e.0 as usize].last().unwrap() } else { ids[e.0 as usize][0] };
        let (a, b) = (end(a), end(b));
        let (p, q) = (pos[a as usize], pos[b as usize]);
        let l = dist2(p, q).sqrt();
        let n = (l / STEP).ceil() as usize;
        let mut last = a;
        for k in 1..=n {
            let i = if k == n {
                b
            } else {
                let u = k as f32 / n as f32;
                pos.push([p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u]);
                raised.push(true);
                (pos.len() - 1) as u32
            };
            links.push((last, i, l / n as f32));
            last = i;
        }
    }
    let n = pos.len();
    let net = Net::new(n, &links);
    let ground: Vec<f32> = pos.iter().map(|p| land.at(p[0], p[1])).collect();
    // how far along the line from the nearest viaduct
    let away = net.spread(&raised.iter().map(|&r| if r { 0.0 } else { f32::INFINITY }).collect::<Vec<_>>(), 1.0).0;
    let above = crate::subway::above_stations(m);
    let kept: Vec<Option<f32>> = (0..n).map(|i| if raised[i] { crate::subway::above_rail(&above, pos[i]).map(|r| ground[i] + r.max(VIADUCT)) } else { None }).collect();
    // a line's way into its tunnel (or off the map) is on the ground: nothing carries on from it
    // here, though a railway of the map does
    let mut fix = kept.clone();
    // the least and the most the rails may stand at
    let (mut lo, mut hi) = (vec![f32::NEG_INFINITY; n], vec![f32::INFINITY; n]);
    for i in 0..n {
        if let Some(v) = kept[i] {
            (lo[i], hi[i]) = (v, v);
            continue;
        }
        if !raised[i] {
            if net.of(i).len() == 1 && away[i] < REACH {
                fix[i] = Some(ground[i]);
                hi[i] = ground[i];
            }
            continue;
        }
        let mut over = LEAST;
        let mut under = f32::INFINITY;
        for &(ri, si) in roads.get(&cell(pos[i])).map_or(&[][..], |v| v) {
            let r = &m.roads[ri as usize];
            if !matches!(r.kind & !ONEWAY, road::PRIMARY | road::SECONDARY | road::TERTIARY | road::RESIDENTIAL | road::SERVICE | road::LINK | road::BUS) {
                continue;
            }
            let (c, _) = closest_on_segment(pos[i], r.pts[si as usize], r.pts[si as usize + 1]);
            if dist2(c, pos[i]) > (r.width * 0.5 + 4.0).powi(2) {
                continue;
            }
            let h = m.road_lift(ri as usize, c);
            if h > VIADUCT + 2.0 {
                under = under.min(h - CLEAR_RAIL);
            } else {
                over = over.max(h.max(0.0) + OVER);
            }
        }
        lo[i] = ground[i] + over;
        // (where both cannot be had, the headroom under the rails)
        hi[i] = ground[i] + under.max(over);
    }
    // what the line would like to be: the usual height over the street
    let mut want: Vec<f32> = (0..n).map(|i| if raised[i] { kept[i].unwrap_or(ground[i] + VIADUCT).clamp(lo[i], hi[i]) } else { f32::NEG_INFINITY }).collect();
    let mut most = hi.clone();
    let mut y = Vec::new();
    for round in 0..ROUNDS {
        // no steeper than GRADE from any height it has to have, down onto the track at grade
        let up = net.spread(&want.iter().map(|v| -v).collect::<Vec<_>>(), GRADE).0;
        let cap = net.spread(&most, GRADE).0;
        y = (0..n).map(|i| (-up[i]).min(cap[i])).collect::<Vec<f32>>();
        // (a line with no viaduct in reach is left out: it stays on the ground)
        for i in 0..n {
            if !y[i].is_finite() {
                y[i] = ground[i] - 50.0;
            }
        }
        net.even(&mut y, STEP);
        if round + 1 == ROUNDS {
            break;
        }
        for i in 0..n {
            if raised[i] && y[i] < lo[i] {
                want[i] += lo[i] - y[i] + 0.02;
            }
            if hi[i].is_finite() && y[i] > hi[i] {
                most[i] -= y[i] - hi[i] + 0.02;
            }
        }
    }
    // the levels to keep to the millimetre, eased out past them
    let (d, src) = net.spread(&fix.iter().map(|f| if f.is_some() { 0.0 } else { f32::INFINITY }).collect::<Vec<_>>(), 1.0);
    let off: Vec<f32> = (0..n).map(|i| fix[i].map_or(0.0, |f| f - y[i])).collect();
    let h: Vec<f32> = (0..n)
        .map(|i| {
            let mut v = y[i];
            if d[i] < EASE {
                let t = d[i] / EASE;
                v += off[src[i] as usize] * (1.0 - t * t * (3.0 - 2.0 * t));
            }
            let v = v - ground[i];
            if raised[i] {
                return v.max(0.0);
            }
            if away[i] >= REACH {
                return 0.0;
            }
            // the foot of the ramp eases onto the ground, and none goes on past REACH
            let v = if v <= -FOOT { 0.0 } else if v >= FOOT { v } else { (v + FOOT).powi(2) / (4.0 * FOOT) };
            v * ((REACH - away[i]) / 250.0).clamp(0.0, 1.0)
        })
        .collect();
    let mut out = flat;
    for (ti, v) in ids.iter().enumerate() {
        for (k, &i) in v.iter().enumerate() {
            out[ti][k] = h[i as usize];
        }
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::data::{Road, Way};
    use crate::railway::Railway;
    use crate::terrain::Terrain;

    /// Two kilometres of viaduct over bumpy land, then track at grade to x = 4000.
    fn line() -> MapData {
        let mut m = MapData::default();
        m.tracks.push(Way { pts: vec![[0.0, 0.0], [2000.0, 0.0]], kind: track::SUBWAY, n: 2, width: 7.0, layer: 1, flags: track::BRIDGE, name: 0 });
        m.tracks.push(Way { pts: vec![[2000.0, 0.0], [4000.0, 0.0]], kind: track::SUBWAY, n: 2, width: 7.0, layer: 0, flags: 0, name: 0 });
        m.roads.push(Road { pts: vec![[900.0, -100.0], [900.0, 100.0]], kind: road::SECONDARY, width: 12.0, ..Default::default() });
        crate::subway::densify_above_tracks(&mut m);
        // 4 m of swell every 300 m and a hump of 2 m every 80 m
        let (nx, nz) = (211, 21);
        let t = (0..nx * nz).map(|k| {
            let x = (k % nx) as f32 * 20.0 - 100.0;
            10.0 + 2.0 * (x / 300.0 * std::f32::consts::TAU).sin() + (x / 80.0 * std::f32::consts::TAU).sin()
        });
        m.land = Some(std::sync::Arc::new(Terrain::new(-100.0, -200.0, 20.0, nx, nz, t.collect()).unwrap()));
        m
    }

    #[test]
    fn a_viaduct_runs_on_its_own_grade_over_the_bumps_and_comes_down_to_the_ground() {
        let m = line();
        let rw = Railway::new(&m);
        let land = m.land.as_ref().unwrap();
        let pts: Vec<(P2, f32)> = m.tracks.iter().zip(&rw.ys).flat_map(|(t, y)| t.pts.iter().copied().zip(y.iter().copied())).collect();
        let up: Vec<&(P2, f32)> = pts.iter().filter(|q| q.0[0] < 2000.0).collect();
        let y = |q: &(P2, f32)| q.1 + land.at(q.0[0], q.0[1]);
        let mut last: Option<f32> = None;
        for w in up.windows(2) {
            let g = (y(w[1]) - y(w[0])) / (w[1].0[0] - w[0].0[0]).max(0.1);
            assert!(g.abs() < GRADE + 0.002, "grade {g} at {:?}", w[0].0);
            // (a 3,000 m curve turns 8 m of track by 0.27 %)
            assert!(last.map_or(true, |l| (g - l).abs() < 0.0045), "bend at {:?}: {last:?} {g}", w[0].0);
            last = Some(g);
        }
        assert!(up.iter().all(|q| q.1 > LEAST - 0.1 && q.1 < 14.0));
        assert!(up.iter().filter(|q| (q.0[0] - 900.0).abs() < 8.0).all(|q| q.1 > OVER - 0.1), "headroom over the road");
        // on the ground from REACH past the viaduct on, and never under it
        assert!(pts.iter().all(|q| q.1 >= 0.0 && (q.0[0] < 2000.0 + REACH || q.1 == 0.0)));
        // as it was on a flat map
        let flat = Railway::new(&MapData { land: None, ..m.clone() });
        assert!((flat.ys[0][100] - VIADUCT).abs() < 1e-3);
    }

    #[test]
    fn a_line_over_the_river_is_paired_bank_to_bank() {
        let mut m = MapData::default();
        for (z, dir) in [(0.0, 1.0f32), (4.0, 1.0)] {
            m.tracks.push(Way { pts: vec![[0.0, z], [300.0 * dir, z]], kind: track::SUBWAY, n: 1, width: 3.0, layer: 1, flags: track::BRIDGE, name: 0 });
            m.tracks.push(Way { pts: vec![[1300.0, z], [1600.0, z]], kind: track::SUBWAY, n: 1, width: 3.0, layer: 1, flags: track::BRIDGE, name: 0 });
        }
        let s = river_spans(&m);
        assert_eq!(s.len(), 2, "{s:?}");
        assert!(s.iter().all(|[a, b]| a.1 != b.1 && a.0 % 2 != b.0 % 2));
    }
}
