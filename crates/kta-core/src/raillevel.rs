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
/// The most the line may ask over what it has to have, to come out right after the smoothing (m).
const PUSH: f32 = 5.0;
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

/// A track alongside, on the same deck: (node, the other track's nodes either side of it, how far
/// between them, how much the two go together: 0.5 at most).
type Twin = (u32, u32, u32, f32, f32);

/// Brings the tracks of a double line to one level (each keeps the land under itself).
fn together(v: &mut [f32], twins: &[Twin]) {
    let to: Vec<f32> = twins.iter().map(|&(i, a, b, u, w)| w * (v[a as usize] * (1.0 - u) + v[b as usize] * u - v[i as usize])).collect();
    for (t, d) in twins.iter().zip(to) {
        v[t.0 as usize] += d;
    }
}

/// The twins of the raised nodes: the nearest raised segment of another track within 7.5 m that
/// runs the same way.
fn twins(pos: &[P2], raised: &[bool], ids: &[Vec<u32>]) -> Vec<Twin> {
    let mut grid: FastMap<(i32, i32), Vec<(u32, u32)>> = FastMap::default();
    let up = |v: &[u32]| raised[v[0] as usize] && raised[v[1] as usize] && v[0] != v[1];
    for (ti, v) in ids.iter().enumerate() {
        for (k, w) in v.windows(2).enumerate().filter(|(_, w)| up(w)) {
            let (a, b) = (cell(pos[w[0] as usize]), cell(pos[w[1] as usize]));
            for x in a.0.min(b.0) - 1..=a.0.max(b.0) + 1 {
                for z in a.1.min(b.1) - 1..=a.1.max(b.1) + 1 {
                    grid.entry((x, z)).or_default().push((ti as u32, k as u32));
                }
            }
        }
    }
    let mut out: FastMap<u32, (f32, Twin)> = FastMap::default();
    for (ti, v) in ids.iter().enumerate() {
        for (k, &i) in v.iter().enumerate().filter(|(_, &i)| raised[i as usize]) {
            let p = pos[i as usize];
            let (e, f) = (pos[v[k.saturating_sub(1)] as usize], pos[v[(k + 1).min(v.len() - 1)] as usize]);
            let l = dist2(e, f).sqrt().max(1e-3);
            for &(tj, sj) in grid.get(&cell(p)).map_or(&[][..], |g| g) {
                if tj as usize == ti {
                    continue;
                }
                let (a, b) = (ids[tj as usize][sj as usize], ids[tj as usize][sj as usize + 1]);
                let (pa, pb) = (pos[a as usize], pos[b as usize]);
                let (c, u) = closest_on_segment(p, pa, pb);
                let d = dist2(c, p).sqrt();
                let m = dist2(pa, pb).sqrt().max(1e-3);
                let cos = ((f[0] - e[0]) * (pb[0] - pa[0]) + (f[1] - e[1]) * (pb[1] - pa[1])) / (l * m);
                if a == i || b == i || !(1.0..7.5).contains(&d) || cos.abs() < 0.95 || out.get(&i).is_some_and(|o| o.0 <= d) {
                    continue;
                }
                out.insert(i, (d, (i, a, b, u, 0.5 * ((7.5 - d) / 2.0).min(1.0))));
            }
        }
    }
    let mut v: Vec<Twin> = out.into_values().map(|t| t.1).collect();
    v.sort_by_key(|t| t.0);
    v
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
    fn even(&self, v: &mut Vec<f32>, step: f32, twins: &[Twin]) {
        let mut w = v.clone();
        for r in 0..(2.0 * (EVEN / step).powi(2)).ceil() as usize {
            if r % 10 == 0 {
                together(v, twins);
            }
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

/// How far off a viaduct the land beside it is read (m), and how far over the higher of the two
/// sides the land under it may stand.
const SIDE: f32 = 50.0;
const RIDGE: f32 = 1.0;
/// The level ground of an elevated station: half its width (a grid square past the platforms),
/// how far past the platform's ends, and the steepest it goes back to the land around, along the
/// line (the trains run in and out at the platform's height over the street) and off it.
const YARD: [f32; 2] = [36.0, 20.0];
const YARD_GRADE: [f32; 2] = [0.015, 0.05];

/// Takes the metro's own viaducts out of the land. The 1:5,000 map's spot heights stand on
/// structures too: the land under Line 2 between 대림 and 구로디지털단지 came out as a ridge 5-7 m
/// high and 40 m wide, on the viaduct's centre line all along, and the street under it, the piers
/// and the rails kept over it climbed over it. The land there is held to `RIDGE` over the higher
/// of its two sides `SIDE` metres off. Then the ground of every elevated station is made level
/// along the platform, which stands at one height over the street and has to come out level.
/// Run once on the shipped field (kta-datatool --patch-railland); a second run changes
/// little. Returns the points changed and the most one went down and up.
pub fn settle_land(m: &MapData, land: &mut crate::terrain::Terrain) -> (usize, f32, f32) {
    let was = land.clone();
    let range = |lo: f32, hi: f32, o: f32, n: usize| {
        let f = |v: f32| ((v - o) / was.step).clamp(0.0, n as f32 - 1.0);
        f(lo).ceil() as usize..=f(hi).floor() as usize
    };
    let mut near: FastMap<usize, (f32, P2, P2)> = FastMap::default();
    for t in m.tracks.iter().filter(|t| elevated(t.kind, t.flags)) {
        for w in t.pts.windows(2) {
            let l = dist2(w[0], w[1]).sqrt();
            if l < 1e-3 {
                continue;
            }
            for j in range(w[0][1].min(w[1][1]) - SIDE, w[0][1].max(w[1][1]) + SIDE, was.z0, was.nz) {
                for i in range(w[0][0].min(w[1][0]) - SIDE, w[0][0].max(w[1][0]) + SIDE, was.x0, was.nx) {
                    let p = [was.x0 + i as f32 * was.step, was.z0 + j as f32 * was.step];
                    let (c, _) = closest_on_segment(p, w[0], w[1]);
                    let d = dist2(c, p).sqrt();
                    let e = near.entry(j * was.nx + i).or_insert((SIDE, c, [0.0; 2]));
                    if d < e.0 {
                        *e = (d, c, [(w[1][1] - w[0][1]) / l, -(w[1][0] - w[0][0]) / l]);
                    }
                }
            }
        }
    }
    for (k, (d, c, n)) in near {
        if d < SIDE {
            let side = |s: f32| was.at(c[0] + n[0] * s, c[1] + n[1] * s);
            land.t[k] = land.t[k].min(side(SIDE).max(side(-SIDE)) + RIDGE);
        }
    }
    for (c, yaw, half) in crate::subway::above_platforms(m) {
        let ax = [yaw.sin(), yaw.cos()];
        let n = (half / 4.0).ceil() as i32;
        let level = (-n..=n).map(|k| k as f32 / n as f32 * half).map(|s| land.at(c[0] + ax[0] * s, c[1] + ax[1] * s)).sum::<f32>() / (2 * n + 1) as f32;
        let r = half + YARD[0] + YARD[1] + 300.0;
        for j in range(c[1] - r, c[1] + r, was.z0, was.nz) {
            for i in range(c[0] - r, c[0] + r, was.x0, was.nx) {
                let d = [was.x0 + i as f32 * was.step - c[0], was.z0 + j as f32 * was.step - c[1]];
                let (a, b) = ((d[0] * ax[0] + d[1] * ax[1]).abs() - half - YARD[1], (d[0] * ax[1] - d[1] * ax[0]).abs() - YARD[0]);
                let off = (a.max(0.0) * YARD_GRADE[0]).hypot(b.max(0.0) * YARD_GRADE[1]);
                let t = &mut land.t[j * was.nx + i];
                *t = t.clamp((level - off).max(0.0), level + off);
            }
        }
    }
    // The yards of the ground-level stations (crate::station_surface): one level under all their
    // platforms, the middle one of the land there (the map's contours carry the footbridges' and
    // the station building's spot heights: 용산's yard rose 4 m from end to end).
    let yards = crate::station_surface::yards(m);
    for (at, yaw, r) in yards {
        let ax = [yaw.sin(), yaw.cos()];
        let world = |u: f32, v: f32| [at[0] + ax[0] * u - ax[1] * v, at[1] + ax[1] * u + ax[0] * v];
        let mut h: Vec<f32> = Vec::new();
        for i in 0..=((r[1] - r[0]) / 10.0) as i32 {
            for j in 0..=((r[3] - r[2]) / 10.0) as i32 {
                let p = world(r[0] + i as f32 * 10.0, r[2] + j as f32 * 10.0);
                h.push(land.at(p[0], p[1]));
            }
        }
        h.sort_by(f32::total_cmp);
        let level = h[h.len() / 2];
        let far = (r[1] - r[0]).max(r[3] - r[2]) * 0.5 + 300.0;
        let mid = world((r[0] + r[1]) * 0.5, (r[2] + r[3]) * 0.5);
        for j in range(mid[1] - far, mid[1] + far, was.z0, was.nz) {
            for i in range(mid[0] - far, mid[0] + far, was.x0, was.nx) {
                let d = [was.x0 + i as f32 * was.step - at[0], was.z0 + j as f32 * was.step - at[1]];
                let (u, v) = (d[0] * ax[0] + d[1] * ax[1], d[1] * ax[0] - d[0] * ax[1]);
                // (a grid square past the edge, so that the ground between its points is level)
                let g = was.step;
                let off = ((r[0] - g - u).max(u - r[1] - g).max(0.0) * YARD_GRADE[0]).hypot((r[2] - g - v).max(v - r[3] - g).max(0.0) * YARD_GRADE[1]);
                let t = &mut land.t[j * was.nx + i];
                *t = t.clamp((level - off).max(0.0), level + off);
            }
        }
    }
    let by = || land.t.iter().zip(&was.t).map(|(a, b)| a - b);
    (by().filter(|d| d.abs() > 0.005).count(), by().fold(0.0, f32::min), by().fold(0.0, f32::max))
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
    // (beside a track kept at a level, the other track of the line at the same one)
    let twins = twins(&pos, &raised, &ids);
    for &(i, a, b, _, w) in &twins {
        if let (None, Some(p), Some(q)) = (kept[i as usize], kept[a as usize], kept[b as usize]) {
            if w > 0.4 {
                fix[i as usize] = Some((p + q) * 0.5);
            }
        }
    }
    let kept = fix.clone();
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
        net.even(&mut y, STEP, &twins);
        if round + 1 == ROUNDS {
            break;
        }
        for i in 0..n {
            // (the levels to keep are put back below: asked for more every round because the
            // smoothing cuts them, they would drag the whole line up with them)
            if fix[i].is_some() {
                continue;
            }
            if raised[i] && y[i] < lo[i] {
                want[i] = (want[i] + lo[i] - y[i] + 0.05).min(lo[i] + PUSH);
            }
            if hi[i].is_finite() && y[i] > hi[i] {
                most[i] = (most[i] - (y[i] - hi[i] + 0.02)).max(hi[i] - PUSH);
            }
        }
    }
    // the levels to keep to the millimetre, eased out past them
    let (d, src) = net.spread(&fix.iter().map(|f| if f.is_some() { 0.0 } else { f32::INFINITY }).collect::<Vec<_>>(), 1.0);
    let off: Vec<f32> = (0..n).map(|i| fix[i].map_or(0.0, |f| f - y[i])).collect();
    for i in 0..n {
        if d[i] < EASE {
            let t = d[i] / EASE;
            y[i] += off[src[i] as usize] * (1.0 - t * t * (3.0 - 2.0 * t));
        }
    }
    let loose: Vec<Twin> = twins.into_iter().filter(|t| fix[t.0 as usize].is_none()).collect();
    for _ in 0..4 {
        together(&mut y, &loose);
    }
    let h: Vec<f32> = (0..n)
        .map(|i| {
            let v = y[i] - ground[i];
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
    fn the_ridge_of_a_viaduct_comes_off_the_land_and_two_tracks_share_a_level() {
        let mut m = line();
        let mut t = Terrain::new(-100.0, -200.0, 20.0, 211, 21, vec![5.0; 211 * 21]).unwrap();
        for i in 0..100 {
            t.t[10 * 211 + i] = 12.0;
        }
        settle_land(&m, &mut t);
        assert!(t.at(900.0, 0.0) <= 5.0 + RIDGE + 1e-3);
        assert_eq!(t.at(900.0, 100.0), 5.0);
        // a second track 4.5 m off, on land that leans across
        let mut o = m.tracks[0].clone();
        o.pts.iter_mut().for_each(|p| p[1] = 4.5);
        m.tracks.push(o);
        for (k, v) in t.t.iter_mut().enumerate() {
            *v = 10.0 + (k / 211) as f32;
        }
        m.land = Some(std::sync::Arc::new(t.clone()));
        let rw = Railway::new(&m);
        for k in 0..m.tracks[2].pts.len() {
            let y = |ti: usize| rw.ys[ti][k] + t.at(m.tracks[ti].pts[k][0], m.tracks[ti].pts[k][1]);
            assert!((y(0) - y(2)).abs() < 0.1, "{k}: {} {}", y(0), y(2));
        }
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
