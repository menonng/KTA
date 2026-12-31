//! Heights of the roads that leave the ground: overpasses, interchange ramps, viaducts over the
//! railway and underpasses (docs/implementation-plan.md 2026-12-10 (33)). The map is flat and
//! the core's ground has one height, so a road's height is a profile along it, worked out at load
//! from what `kta-datatool --patch-roads` stored (bridge, layer, tunnels) and from where roads and
//! tracks cross without meeting:
//!
//! - long bridges, raised expressway ramps and second-level decks want `DECK` m per layer;
//! - tunnels are laid out whole, ramp, mouth and covered part together, before anything else sinks
//!   (`underpass`), and go through a hill rather than over it (`through_hills`);
//! - junctions with a street at grade and everything by the Han stay at 0 (over the land the
//!   bridges across it then get their own height: crate::riverdeck);
//! - between them a road climbs or falls at most `GRADE`;
//! - where two roads (or a road and a track) cross without a shared node, the upper one (higher
//!   OSM layer) is raised until there is `CLEAR_ROAD` (`CLEAR_RAIL` over a track) between them, and
//!   where it cannot be (a junction too close), the lower one is lowered instead.
//!
//! Every height is then `clamp(lift + sink, -GRADE·d0, min(GRADE·d0, dips))` with d0 the distance
//! along the roads to the nearest pinned junction: each term changes by at most GRADE per metre,
//! so the profile does too. The deck height, grade and clearances are estimates (road structure
//! rule: 4.5 m headroom plus a 1.5-2.5 m deck; 6-8 % ramps), not survey values.

use crate::data::{ext, road, track, MapData, ONEWAY};
use crate::geom::{closest_on_segment, dist2, FastMap, P2};
use std::cmp::Ordering;
use std::collections::BinaryHeap;

mod underpass;
use underpass::{Foot, Site, Underpasses};

/// Deck top above the street per OSM layer (m).
pub const DECK: f32 = 6.5;
/// Steepest ramp (rise per metre).
pub const GRADE: f32 = 0.06;
/// Road under road: headroom 4.5 m plus the upper deck.
pub const CLEAR_ROAD: f32 = 5.8;
/// Road over a railway: overhead line clearance plus the deck.
pub const CLEAR_RAIL: f32 = 7.2;
/// Road tunnel floor below the street.
pub const TUNNEL: f32 = -7.5;
/// Bridges at least this long (or ramps, expressways, upper decks) are decks even where they
/// cross nothing; shorter ones (over a stream) stay at grade unless something passes beneath.
const LONG_BRIDGE: f32 = 100.0;

/// Way index: `map.roads` first, then `map.tunnels`.
#[derive(Default, Debug)]
pub struct Levels {
    /// Per way: None at grade, else its points (with the crossing points put in) and heights.
    pub prof: Vec<Option<(Vec<P2>, Vec<f32>)>>,
    pub nr: usize,
    /// Per way: a bridge across the Han off the ground (crate::riverdeck); render/hanriver.ts draws it.
    pub deck: Vec<bool>,
    /// Per way: a walk on a deck of its own (crate::skywalk).
    pub sky: Vec<bool>,
    /// The land, for the river's bridges (`lean`).
    land: Option<std::sync::Arc<crate::terrain::Terrain>>,
    /// Raised road ends no other way carries on from: (way, 0 first point / 1 last point).
    loose: std::collections::HashSet<(u32, u8)>,
    half: Vec<f32>,
    grid: FastMap<(i32, i32), Vec<(u32, u32)>>,
    /// raised ways, sunk ways, crossings looked at, crossings left short of headroom
    pub stats: [usize; 4],
    /// Underpasses laid out, left on the street, dug with the junctions beside them; footways they cut.
    pub under: [usize; 4],
    /// Footways over the open part of an underpass, on a slab of their own: from and to beyond the
    /// cutting's walls, half width.
    pub slabs: Vec<(P2, P2, f32)>,
    /// The carriageways by cell near the ways off the ground, built once for walls, piers and
    /// wall boxes (it was built three times over the whole map: ~0.2 s of boot).
    ground: std::sync::OnceLock<FastMap<(i32, i32), Vec<(u32, u32)>>>,
}

const GC: f32 = 16.0;
/// From this height on a river bridge is level across; lower down it leans into the land's fall (m).
pub const LEAN_IN: f32 = 1.5;

fn cell(p: P2) -> (i32, i32) {
    ((p[0] / GC).floor() as i32, (p[1] / GC).floor() as i32)
}

#[derive(Copy, Clone, PartialEq)]
struct Item(f32, u32);
impl Eq for Item {}
impl PartialOrd for Item {
    fn partial_cmp(&self, o: &Self) -> Option<Ordering> {
        Some(self.cmp(o))
    }
}
impl Ord for Item {
    fn cmp(&self, o: &Self) -> Ordering {
        self.0.partial_cmp(&o.0).unwrap_or(Ordering::Equal).then(self.1.cmp(&o.1))
    }
}

/// Spacing of a smoothed profile's points (m).
const SMOOTH_STEP: f32 = 2.5;
/// Width of the smoothing along a road (m, Gaussian sigma): the grade changes become vertical
/// curves some 40-60 m long instead of corners.
const SMOOTH_SIGMA: f32 = 9.0;
/// Most a smoothed height may differ from the solved one (m): the clearances stay.
const SMOOTH_MAX: f32 = 0.5;
/// Length of the easing where a road leaves the street (m): the ramp starts level.
const FOOT_EASE: f32 = 24.0;
/// Steepest path up to a road off the ground (1 in 8, as a footbridge's ramp).
const PATH_GRADE: f32 = 0.125;
/// Where a ramp does not fit, or would be a long trench, a path has steps: as steep as this when
/// there is room (about 15 cm on 35), at most `STAIR_MAX`.
pub const STAIR_GRADE: f32 = 0.42;
const STAIR_MAX: f32 = 0.7;
/// A path going down more than this takes steps (m).
const STAIR_FROM: f32 = 1.0;
/// Over a road this far down a footway goes straight on, on a slab (m).
const FOOT_SLAB: f32 = -3.2;
/// Steepest ramp a dead end is brought down to the street on: streets, service roads (car parks).
const LAND_GRADE: [f32; 2] = [0.08, 0.14];

/// A way's profile as the road builder would lay it: points every `SMOOTH_STEP`, the grade
/// changes rounded into curves (the solved profile is straight lines meeting at corners: the
/// deck, its parapets, a car and a walker all jolted at each one). The ends keep their heights
/// (other ways meet them there); wherever the road sits on the street it stays on it, and next to
/// such a place the rise starts level (a smoothstep over `FOOT_EASE`), as a ramp leaves the road.
/// The third list: where each of `pts` is in the result.
fn smooth_profile(pts: &[P2], hs: &[f32], must: &[bool]) -> (Vec<P2>, Vec<f32>, Vec<usize>) {
    if pts.len() < 2 {
        return (pts.to_vec(), hs.to_vec(), (0..pts.len()).collect());
    }
    let mut at = vec![0usize];
    // densify
    let (mut p, mut h, mut s) = (vec![pts[0]], vec![hs[0]], vec![0.0f32]);
    let mut keep: Vec<usize> = if must[0] { vec![0] } else { vec![] };
    for i in 1..pts.len() {
        let (a, b) = (pts[i - 1], pts[i]);
        let len = dist2(a, b).sqrt();
        let n = ((len / SMOOTH_STEP).ceil() as usize).max(1);
        for k in 1..=n {
            let t = k as f32 / n as f32;
            p.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
            h.push(hs[i - 1] + (hs[i] - hs[i - 1]) * t);
            s.push(s[s.len() - 1] + len / n as f32);
        }
        if must[i] {
            keep.push(p.len() - 1);
        }
        at.push(p.len() - 1);
    }
    let n = p.len();
    let ground = |v: f32| v.abs() < 0.02;
    // Gaussian along the road, the ends held by extending their heights beyond them
    let reach = 3.0 * SMOOTH_SIGMA;
    let mut g = vec![0.0f32; n];
    let mut lo = 0usize;
    for i in 0..n {
        while s[i] - s[lo] > reach {
            lo += 1;
        }
        let (mut sw, mut sv) = (0.0f32, 0.0f32);
        let mut add = |d: f32, v: f32| {
            let w = (-(d * d) / (2.0 * SMOOTH_SIGMA * SMOOTH_SIGMA)).exp();
            sw += w;
            sv += w * v;
        };
        let mut j = lo;
        while j < n && s[j] - s[i] <= reach {
            add(s[j] - s[i], h[j]);
            j += 1;
        }
        // beyond the ends: the end heights carried on (in step-sized samples)
        let mut d = s[i] - s[0] + SMOOTH_STEP;
        while d <= reach {
            add(d, h[0]);
            d += SMOOTH_STEP;
        }
        let mut d = s[n - 1] - s[i] + SMOOTH_STEP;
        while d <= reach {
            add(d, h[n - 1]);
            d += SMOOTH_STEP;
        }
        g[i] = sv / sw;
    }
    // the ends exact again, the difference faded out over the smoothing's reach
    let fade = |d: f32| {
        let t = (d / reach).clamp(0.0, 1.0);
        1.0 - t * t * (3.0 - 2.0 * t)
    };
    let (d0, d1) = (g[0] - h[0], g[n - 1] - h[n - 1]);
    for i in 0..n {
        g[i] -= d0 * fade(s[i] - s[0]) + d1 * fade(s[n - 1] - s[i]);
        g[i] = g[i].clamp(h[i] - SMOOTH_MAX, h[i] + SMOOTH_MAX);
        if ground(h[i]) {
            g[i] = h[i];
        }
    }
    // The crossings get their solved heights back as smooth bumps (a crest or the bottom of a dip
    // rounded off would lose clearance there).
    let mut up = vec![0.0f32; n];
    let mut down = vec![0.0f32; n];
    for &k in &keep {
        let dk = h[k] - g[k];
        if dk.abs() < 0.005 {
            continue;
        }
        for i in 0..n {
            let d = s[i] - s[k];
            if d.abs() > reach {
                continue;
            }
            let b = dk * (-(d * d) / (2.0 * SMOOTH_SIGMA * SMOOTH_SIGMA)).exp();
            if b > 0.0 {
                up[i] = up[i].max(b);
            } else {
                down[i] = down[i].min(b);
            }
        }
    }
    for i in 0..n {
        if !ground(h[i]) {
            g[i] += up[i] + down[i];
        }
    }
    // where the road leaves the street, the rise (or fall) starts level
    let feet: Vec<f32> = (0..n).filter(|&i| ground(h[i]) && ((i > 0 && !ground(h[i - 1])) || (i + 1 < n && !ground(h[i + 1])))).map(|i| s[i]).collect();
    if !feet.is_empty() {
        for i in 0..n {
            if ground(h[i]) {
                continue;
            }
            let d = feet.iter().map(|&f| (s[i] - f).abs()).fold(f32::MAX, f32::min);
            if d < FOOT_EASE {
                let t = d / FOOT_EASE;
                g[i] *= t * t * (3.0 - 2.0 * t);
            }
        }
    }
    (p, g, at)
}

/// Bends a smoothed profile through exact heights at some of its points ((index, height), in
/// order): each correction fades out over the smoothing's reach, or by the next fixed point.
fn hold(p: &[P2], g: &mut [f32], fix: &[(usize, f32)]) {
    let mut s = vec![0.0f32; p.len()];
    for i in 1..p.len() {
        s[i] = s[i - 1] + dist2(p[i - 1], p[i]).sqrt();
    }
    let d: Vec<(usize, f32)> = fix.iter().map(|&(i, h)| (i, h - g[i])).collect();
    let ease = |t: f32| {
        let t = t.clamp(0.0, 1.0);
        1.0 - t * t * (3.0 - 2.0 * t)
    };
    let reach = 3.0 * SMOOTH_SIGMA;
    let mut k = 0; // d[k] is the first fixed point at or after i
    for i in 0..p.len() {
        while k < d.len() && d[k].0 < i {
            k += 1;
        }
        let (a, b) = (k.checked_sub(1).map(|j| d[j]), d.get(k).copied());
        let span = match (a, b) {
            (Some(a), Some(b)) => (s[b.0] - s[a.0]).clamp(1e-3, reach),
            _ => reach,
        };
        g[i] += a.map_or(0.0, |a| a.1 * ease((s[i] - s[a.0]) / span)) + b.map_or(0.0, |b| b.1 * ease((s[b.0] - s[i]) / span));
    }
}

/// A road tunnel's height inside, and what lies between its ceiling and a stream's bed (m).
const TUNNEL_CLEAR: f32 = 6.2;
/// The steepest it goes down to pass under a bed near its mouth.
const TUNNEL_DIVE: f32 = 0.16;

/// Takes a tunnel's profile down under the channels it passes below, at the ramps' grade where
/// there is room and at `TUNNEL_DIVE` where not; its ends stay. Where it is over the bed (it comes
/// out on a bridge there) it is left as it is, and so are short ones.
fn under_streams(p: &[P2], g: &mut [f32], c: &crate::channel::Channels, land: Option<&crate::terrain::Terrain>) {
    let mut s = vec![0.0f32; p.len()];
    for i in 1..p.len() {
        s[i] = s[i - 1] + dist2(p[i - 1], p[i]).sqrt();
    }
    let long = *s.last().unwrap_or(&0.0);
    let n = p.len();
    let mut cap: Vec<f32> = p.iter().map(|&q| c.ground(q, land).map_or(f32::MAX, |b| b - TUNNEL_CLEAR)).collect();
    if long < 80.0 || !cap.iter().zip(g.iter()).any(|(c, g)| c < g) {
        return;
    }
    for run in [(0..n).collect::<Vec<_>>(), (0..n).rev().collect()] {
        let run: Vec<usize> = run.into_iter().take_while(|&i| cap[i] < f32::MAX).collect();
        if run.get(run.len() / 2).is_some_and(|&i| g[i] > cap[i] + TUNNEL_CLEAR + 0.5) {
            run.iter().for_each(|&i| cap[i] = f32::MAX);
        }
    }
    let ends = (g[0], g[n - 1]);
    for i in 1..n {
        cap[i] = cap[i].min(cap[i - 1] + GRADE * (s[i] - s[i - 1]));
    }
    for i in (0..n - 1).rev() {
        cap[i] = cap[i].min(cap[i + 1] + GRADE * (s[i + 1] - s[i]));
    }
    for i in 0..n {
        let least = (ends.0 - TUNNEL_DIVE * s[i]).max(ends.1 - TUNNEL_DIVE * (long - s[i]));
        g[i] = g[i].min(cap[i].max(least));
    }
}

/// How far along `p` from its start (m) the ways that start there too stay beside it, closer than
/// both their halves and the wall between them. (Those that go off the other way do not count.)
fn split_length<'a>(p: &[P2], half: f32, beside: impl Iterator<Item = (&'a [P2], f32)>) -> f32 {
    let mut first = 0.0f32;
    for (o, oh) in beside {
        let (mut s, need) = (0.0, half + oh + WALL_OUT + 0.3);
        let mut last = 0.0;
        for q in p.windows(2) {
            let len = dist2(q[0], q[1]).sqrt();
            let k = (len / 1.5).ceil().max(1.0);
            let mut near = false;
            for j in 0..k as usize {
                let u = (j as f32 + 1.0) / k;
                let c = [q[0][0] + (q[1][0] - q[0][0]) * u, q[0][1] + (q[1][1] - q[0][1]) * u];
                let d = o.windows(2).map(|e| {
                    let (f, _) = crate::geom::closest_on_segment(c, e[0], e[1]);
                    (dist2(c, f), dist2(f, p[0]))
                }).min_by(|a, b| a.0.total_cmp(&b.0)).unwrap();
                // (abreast of it, not just near the common start)
                near = d.0 < need * need && d.1 > 0.25;
                if near {
                    last = s + len * u;
                }
            }
            s += len;
            if !near && s > last + 6.0 || s > SPLIT_MAX {
                break;
            }
        }
        first = first.max(last.min(SPLIT_MAX));
    }
    first
}
/// The way down begins at most this far along a tunnel (m).
const SPLIT_MAX: f32 = 60.0;

/// One way's smoothed profile on its way into `Levels::prof`.
struct Smooth {
    wi: usize,
    p: Vec<P2>,
    g: Vec<f32>,
    /// (point, graph node) of the way's own points and crossings.
    nodes: Vec<(usize, u32)>,
}

/// Laid at its depth under the street a tunnel through a hill went up the hill and down again
/// under its slope, as steep as 1 in 1 (Geumhwa, Namsan). Where it is covered it goes through as
/// a tunnel does: no higher than a gentle grade from its lowest places on, over the sea, land
/// and all. What is not covered stays, and the gentlest grade that leaves the mouths where they
/// are is taken.
fn through_hills(ways: &mut [Smooth], nr: usize, half: &[f32], land: &crate::terrain::Terrain) {
    const GRADES: [f32; 9] = [0.02, 0.03, 0.04, 0.05, 0.06, 0.08, 0.1, 0.13, 0.17];
    const HILL: f32 = 12.0;
    let wis: Vec<usize> = (0..ways.len()).filter(|&i| ways[i].wi >= nr && ways[i].g.iter().any(|&g| g < -cover(half[ways[i].wi]))).collect();
    if wis.is_empty() {
        return;
    }
    let deep = land.deep();
    // the points of the tunnels, one where two of them meet
    let key = |p: P2| ((p[0] * 20.0).round() as i32, (p[1] * 20.0).round() as i32);
    let (mut id, mut at, mut adj): (FastMap<(i32, i32), u32>, Vec<(P2, f32, bool)>, Vec<Vec<(u32, f32)>>) = Default::default();
    let mut of: Vec<Vec<u32>> = Vec::new();
    for &i in &wis {
        // (close enough together to follow the land)
        let w = &mut ways[i];
        let mut k = 1;
        while k < w.p.len() {
            let d = dist2(w.p[k - 1], w.p[k]).sqrt();
            if d > 6.0 {
                let m = (d / 5.0).ceil();
                let (a, b, ga, gb) = (w.p[k - 1], w.p[k], w.g[k - 1], w.g[k]);
                for j in (1..m as usize).rev() {
                    let u = j as f32 / m;
                    w.p.insert(k, [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]);
                    w.g.insert(k, ga + (gb - ga) * u);
                }
                k += m as usize - 1;
            }
            k += 1;
        }
        let last = w.p.len() - 1;
        let mut l = Vec::new();
        for (k, &p) in w.p.iter().enumerate() {
            let n = *id.entry(key(p)).or_insert_with(|| {
                at.push((p, f32::MAX, false));
                adj.push(Vec::new());
                at.len() as u32 - 1
            });
            let q = &mut at[n as usize];
            q.1 = q.1.min(w.g[k] + land.warp(&deep, p[0], w.g[k], p[1]));
            q.2 |= w.g[k] > -cover(half[w.wi]) || k == 0 || k == last;
            if let Some(&b) = l.last() {
                let d = dist2(w.p[k - 1], p).sqrt();
                if b != n {
                    adj[n as usize].push((b, d));
                    adj[b as usize].push((n, d));
                }
            }
            l.push(n);
        }
        of.push(l);
    }
    // (an end inside, where tunnels meet, is free to go down)
    for (n, q) in at.iter_mut().enumerate() {
        if q.2 && adj[n].len() > 1 && q.1 < f32::MAX && of.iter().zip(&wis).all(|(l, &i)| l.iter().position(|&m| m == n as u32).map_or(true, |k| ways[i].g[k] < -cover(half[ways[i].wi]))) {
            q.2 = false;
        }
    }
    let mut done = vec![false; at.len()];
    let mut low: Vec<f32> = at.iter().map(|q| q.1).collect();
    for s in 0..at.len() {
        if done[s] {
            continue;
        }
        let mut c = vec![s as u32];
        done[s] = true;
        let mut i = 0;
        while i < c.len() {
            for &(m, _) in &adj[c[i] as usize] {
                if !done[m as usize] {
                    done[m as usize] = true;
                    c.push(m);
                }
            }
            i += 1;
        }
        for g in GRADES {
            let mut best: FastMap<u32, f32> = FastMap::default();
            let mut q: BinaryHeap<Item> = c.iter().map(|&n| Item(-at[n as usize].1, n)).collect();
            while let Some(Item(v, n)) = q.pop() {
                if best.contains_key(&n) {
                    continue;
                }
                best.insert(n, -v);
                for &(m, l) in &adj[n as usize] {
                    let w = -v + g * l;
                    if w < at[m as usize].1 && !best.contains_key(&m) {
                        q.push(Item(-w, m));
                    }
                }
            }
            if g == GRADES[GRADES.len() - 1] || c.iter().all(|&n| !at[n as usize].2 || best[&n] > at[n as usize].1 - 0.05) {
                // (from a mouth on a steep slope it goes down no faster than the steepest of them)
                let mut top: FastMap<u32, f32> = FastMap::default();
                let mut q: BinaryHeap<Item> = c.iter().filter(|&&n| at[n as usize].2).map(|&n| Item(at[n as usize].1, n)).collect();
                while let Some(Item(v, n)) = q.pop() {
                    if top.contains_key(&n) {
                        continue;
                    }
                    top.insert(n, v);
                    q.extend(adj[n as usize].iter().filter(|e| !top.contains_key(&e.0)).map(|&(m, l)| Item(v - GRADES[GRADES.len() - 1] * l, m)));
                }
                let to = |n: u32| {
                    let a = at[n as usize].1;
                    if at[n as usize].2 { a } else { best[&n].max(top.get(&n).copied().unwrap_or(f32::MIN)).min(a) }
                };
                // (only through a hill: the land's dips and the river's banks are not worth it)
                let mut seen: std::collections::HashSet<u32> = Default::default();
                for &n in &c {
                    if at[n as usize].1 - to(n) < 0.02 || !seen.insert(n) {
                        continue;
                    }
                    let (mut part, mut i) = (vec![n], 0);
                    while i < part.len() {
                        for &(m, _) in &adj[part[i] as usize] {
                            if at[m as usize].1 - to(m) >= 0.02 && seen.insert(m) {
                                part.push(m);
                            }
                        }
                        i += 1;
                    }
                    if part.iter().any(|&n| at[n as usize].1 - to(n) > HILL) {
                        part.iter().for_each(|&n| low[n as usize] = to(n));
                    }
                }
                break;
            }
        }
    }
    for (l, &i) in of.iter().zip(&wis) {
        let w = &mut ways[i];
        for (k, &n) in l.iter().enumerate() {
            let q = &at[n as usize];
            if !q.2 && low[n as usize] < q.1 - 0.02 {
                w.g[k] = w.g[k].min(land.local(&deep, q.0[0], low[n as usize], q.0[1]));
            }
        }
    }
}

/// Two tunnels that cross with no way from one into the other (the smoothed profiles, the land and the
/// streams can bring them within a few metres): the lower one goes down until the upper one's road
/// lies over its roof, at the ramps' grade, and what joins it goes with it; no mouth moves.
/// (a tunnel is drawn 5.2 m high, render/overpass.ts TUNNEL_H, and its roof and the road over it take the rest)
fn part_tunnels(ways: &mut [Smooth], nr: usize, half: &[f32]) {
    let wis: Vec<usize> = (0..ways.len()).filter(|&i| ways[i].wi >= nr && ways[i].p.len() > 1 && ways[i].g.iter().any(|&g| g < -cover(half[ways[i].wi]))).collect();
    const APART: f32 = 6.0;
    // the points of the tunnels, one where two of them meet at one height
    let key = |p: P2, g: f32| ((p[0] * 20.0).round() as i32, (p[1] * 20.0).round() as i32, (g * 2.0).round() as i32);
    let mut id: FastMap<(i32, i32, i32), u32> = FastMap::default();
    let (mut at, mut fixed, mut adj): (Vec<f32>, Vec<bool>, Vec<Vec<(u32, f32)>>) = Default::default();
    let mut of: Vec<Vec<u32>> = Vec::new();
    let mut grid: FastMap<(i32, i32), Vec<(u32, u32)>> = FastMap::default();
    for (n, &i) in wis.iter().enumerate() {
        let (w, h) = (&ways[i], half[ways[i].wi]);
        let mut l: Vec<u32> = Vec::new();
        for (k, (&p, &g)) in w.p.iter().zip(&w.g).enumerate() {
            let q = key(p, g);
            let near = (-1..=1).find_map(|d| id.get(&(q.0, q.1, q.2 + d)).copied().filter(|&m| (at[m as usize] - g).abs() < 0.35));
            let m = near.unwrap_or_else(|| {
                at.push(g);
                fixed.push(false);
                adj.push(Vec::new());
                id.insert(q, at.len() as u32 - 1);
                at.len() as u32 - 1
            });
            if g > -cover(h) || k == 0 || k == w.p.len() - 1 {
                fixed[m as usize] = true;
            }
            if let Some(&b) = l.last().filter(|&&b| b != m) {
                let d = dist2(w.p[k - 1], p).sqrt();
                adj[m as usize].push((b, d));
                adj[b as usize].push((m, d));
                let c = cell([(w.p[k - 1][0] + p[0]) * 0.5, (w.p[k - 1][1] + p[1]) * 0.5]);
                grid.entry(c).or_default().push((n as u32, k as u32 - 1));
            }
            l.push(m);
        }
        of.push(l);
    }
    // (an end inside, where tunnels meet, is free to go down)
    for (n, l) in of.iter().enumerate() {
        for &m in [l[0], l[l.len() - 1]].iter() {
            if adj[m as usize].len() > 1 && at[m as usize] < -cover(half[ways[wis[n]].wi]) {
                fixed[m as usize] = false;
            }
        }
    }
    // how much deeper each may go: nothing at a mouth, and `GRADE` steeper on from there (the profiles
    // are depths under the land, so on a hillside they are steep already)
    let mut room = vec![f32::MAX; at.len()];
    let mut q: BinaryHeap<Item> = fixed.iter().enumerate().filter(|e| *e.1).map(|(n, _)| Item(0.0, n as u32)).collect();
    while let Some(Item(v, n)) = q.pop() {
        if -v >= room[n as usize] {
            continue;
        }
        room[n as usize] = -v;
        q.extend(adj[n as usize].iter().map(|&(m, d)| Item(v - GRADE * d, m)));
    }
    // the crossings: the two pieces, and how far along each
    let mut xs: Vec<[(usize, usize, f32); 2]> = Vec::new();
    let mut cells: Vec<_> = grid.keys().copied().collect();
    cells.sort_unstable();
    for c in cells {
        for &(n, k) in &grid[&c] {
            for z in c.1 - 1..=c.1 + 1 {
                for x in c.0 - 1..=c.0 + 1 {
                    for &(o, j) in grid.get(&(x, z)).into_iter().flatten().filter(|&&(o, _)| o > n) {
                        let (a, b) = (&ways[wis[n as usize]].p, &ways[wis[o as usize]].p);
                        let (a0, a1, b0, b1) = (a[k as usize], a[k as usize + 1], b[j as usize], b[j as usize + 1]);
                        let (r, s) = ([a1[0] - a0[0], a1[1] - a0[1]], [b1[0] - b0[0], b1[1] - b0[1]]);
                        let den = r[0] * s[1] - r[1] * s[0];
                        if den.abs() < 0.05 * (dist2(a0, a1) * dist2(b0, b1)).sqrt() {
                            continue;
                        }
                        // (a point of one that lies on the other counts too)
                        let q = [b0[0] - a0[0], b0[1] - a0[1]];
                        let (t, u) = ((q[0] * s[1] - q[1] * s[0]) / den, (q[0] * r[1] - q[1] * r[0]) / den);
                        if (-0.01..=1.01).contains(&t) && (-0.01..=1.01).contains(&u) {
                            xs.push([(n as usize, k as usize, t.clamp(0.0, 1.0)), (o as usize, j as usize, u.clamp(0.0, 1.0))]);
                        }
                    }
                }
            }
        }
    }
    let was = at.clone();
    // down to `cap` where one is given, and what lies on either side with it, `GRADE` less steep
    let spread = |at: &mut [f32], cap: FastMap<u32, f32>| {
        let mut q: BinaryHeap<Item> = cap.iter().map(|(&n, &c)| Item(at[n as usize] - c, n)).collect();
        let mut done: std::collections::HashSet<u32> = Default::default();
        while let Some(Item(v, n)) = q.pop() {
            if v <= 0.0 || !done.insert(n) {
                continue;
            }
            at[n as usize] = (at[n as usize] - v).max(was[n as usize] - room[n as usize]).min(at[n as usize]);
            q.extend(adj[n as usize].iter().map(|&(m, d)| Item(v - GRADE * d, m)));
        }
    };
    for _ in 0..8 {
        let mut cap: FastMap<u32, f32> = FastMap::default();
        for x in &xs {
            let h = |e: (usize, usize, f32), v: &[f32]| v[of[e.0][e.1] as usize] * (1.0 - e.2) + v[of[e.0][e.1 + 1] as usize] * e.2;
            let (a, b) = (h(x[0], &was), h(x[1], &was));
            // (at one height they meet)
            if (a - b).abs() < 0.35 {
                continue;
            }
            let (up, low) = if a > b { (x[0], x[1]) } else { (x[1], x[0]) };
            let to = h(up, &at) - APART;
            if h(low, &at) > to + 0.02 {
                for m in [of[low.0][low.1], of[low.0][low.1 + 1]] {
                    let c = cap.entry(m).or_insert(f32::MAX);
                    *c = c.min(to);
                }
            }
        }
        if cap.is_empty() {
            break;
        }
        spread(&mut at, cap);
    }
    // two that run side by side, one's lanes over the other's (their widths are the map's guess), are
    // one hall: on one floor, the lower one's
    const TWIN: f32 = 3.2;
    let mut cap: FastMap<u32, f32> = FastMap::default();
    for (n, l) in of.iter().enumerate() {
        let (p, h) = (&ways[wis[n]].p, half[ways[wis[n]].wi]);
        for k in 0..p.len() {
            let (a, b) = (p[k.saturating_sub(1)], p[(k + 1).min(p.len() - 1)]);
            let d = [b[0] - a[0], b[1] - a[1]];
            let (c, g) = (cell(p[k]), at[l[k] as usize]);
            for z in c.1 - 1..=c.1 + 1 {
                for x in c.0 - 1..=c.0 + 1 {
                    for &(o, j) in grid.get(&(x, z)).into_iter().flatten().filter(|&&(o, _)| o as usize != n) {
                        let (o, j) = (o as usize, j as usize);
                        let (e, f) = (ways[wis[o]].p[j], ways[wis[o]].p[j + 1]);
                        let r = [f[0] - e[0], f[1] - e[1]];
                        let (rr, q) = (r[0] * r[0] + r[1] * r[1], [p[k][0] - e[0], p[k][1] - e[1]]);
                        let t = (q[0] * r[0] + q[1] * r[1]) / rr.max(1e-6);
                        let along = (d[0] * r[0] + d[1] * r[1]).abs() > 0.94 * ((d[0] * d[0] + d[1] * d[1]) * rr).sqrt();
                        let off = [q[0] - r[0] * t, q[1] - r[1] * t];
                        if !along || !(0.0..=1.0).contains(&t) || off[0].hypot(off[1]) > h + half[ways[wis[o]].wi] - 1.0 {
                            continue;
                        }
                        let y = at[of[o][j] as usize] * (1.0 - t) + at[of[o][j + 1] as usize] * t;
                        if y < g - 0.05 && y > g - TWIN {
                            let c = cap.entry(l[k]).or_insert(f32::MAX);
                            *c = c.min(y);
                        }
                    }
                }
            }
        }
    }
    spread(&mut at, cap);
    for (l, &i) in of.iter().zip(&wis) {
        for (k, &m) in l.iter().enumerate() {
            let d = was[m as usize] - at[m as usize];
            if d > 0.0 {
                ways[i].g[k] -= d;
            }
        }
    }
}

/// The screen lifts everything by the land under it (crate::terrain), a deck too: laid at a
/// height over the street it went up and down with every dip of the land. A bridge is built
/// straight from support to support, so what is laid out here is the deck's height over the sea,
/// the land and the profile together: over the land's bumps it is evened out (`EVEN` m), and
/// between the places it has to be as high as it is (the crossings, where the clearance counts,
/// and the crests) it is drawn taut like a string. It is never lower over the street than
/// `KEEP` of its solved height, nor over `MAX_FILL` higher; where the way stands on the street,
/// or goes under it, it stays.
fn lay_over_land(ways: &mut [Smooth], land: &crate::terrain::Terrain, crossing: &std::collections::HashSet<u32>) {
    const EVEN: f32 = 45.0;
    const KEEP: f32 = 0.7;
    const MAX_FILL: f32 = 18.0;
    // one unknown per profile point, shared where ways meet
    let mut at: FastMap<u32, u32> = FastMap::default();
    let (mut land_y, mut h0, mut held, mut firm): (Vec<f32>, Vec<f32>, Vec<bool>, Vec<bool>) = Default::default();
    let mut ids: Vec<Vec<u32>> = Vec::with_capacity(ways.len());
    let mut links: Vec<(u32, u32, f32)> = Vec::new();
    for w in ways.iter() {
        // (whatever is not `held` all along takes part: a low way left out kept its height where
        // the one it carries on into was moved)
        if w.g.iter().all(|&g| g < 0.05) {
            ids.push(Vec::new());
            continue;
        }
        let mut id = vec![u32::MAX; w.p.len()];
        for &(i, nd) in &w.nodes {
            id[i] = *at.entry(nd).or_insert_with(|| {
                land_y.push(land.at(w.p[i][0], w.p[i][1]));
                h0.push(w.g[i]);
                held.push(false);
                firm.push(false);
                (h0.len() - 1) as u32
            });
            let k = id[i] as usize;
            // (two ways may still differ a little at a node: the higher)
            h0[k] = h0[k].max(w.g[i]);
            held[k] |= w.g[i] < 0.05;
            firm[k] |= crossing.contains(&nd);
        }
        for i in 0..id.len() {
            if id[i] == u32::MAX {
                land_y.push(land.at(w.p[i][0], w.p[i][1]));
                h0.push(w.g[i]);
                held.push(w.g[i] < 0.05);
                firm.push(false);
                id[i] = (h0.len() - 1) as u32;
            }
            if i > 0 && id[i] != id[i - 1] {
                links.push((id[i - 1], id[i], dist2(w.p[i - 1], w.p[i]).sqrt().max(0.2)));
            }
        }
        ids.push(id);
    }
    let n = h0.len();
    if n == 0 {
        return;
    }
    // neighbours, flat
    let mut start = vec![0u32; n + 1];
    for &(a, b, _) in &links {
        start[a as usize + 1] += 1;
        start[b as usize + 1] += 1;
    }
    for i in 0..n {
        start[i + 1] += start[i];
    }
    let mut fill = start.clone();
    let mut nb = vec![(0u32, 0.0f32); links.len() * 2];
    for &(a, b, l) in &links {
        for (x, y) in [(a, b), (b, a)] {
            nb[fill[x as usize] as usize] = (y, 1.0 / l);
            fill[x as usize] += 1;
        }
    }
    let of = |i: usize| &nb[start[i] as usize..start[i + 1] as usize];
    let solved: Vec<f32> = (0..n).map(|i| land_y[i] + h0[i]).collect();
    // evened out: so many rounds of the neighbours' mean spread a point over EVEN metres
    let mut s = solved.clone();
    let rounds = (EVEN / SMOOTH_STEP).powi(2).ceil() as usize;
    let mut next = s.clone();
    for _ in 0..rounds {
        for i in 0..n {
            if held[i] {
                continue;
            }
            let (mut a, mut b) = (0.0, 0.0);
            for &(j, w) in of(i) {
                a += s[j as usize] * w;
                b += w;
            }
            if b > 0.0 {
                next[i] = 0.5 * s[i] + 0.5 * a / b;
            }
        }
        std::mem::swap(&mut s, &mut next);
    }
    let floor: Vec<f32> = (0..n).map(|i| if held[i] || firm[i] { solved[i] } else { s[i].max(land_y[i] + KEEP * h0[i]) }).collect();
    // the string: over-relaxed, kept on or over its supports
    let mut y = floor.clone();
    for _ in 0..240 {
        let mut most = 0.0f32;
        for i in 0..n {
            if held[i] {
                continue;
            }
            let (mut a, mut b) = (0.0, 0.0);
            for &(j, w) in of(i) {
                a += y[j as usize] * w;
                b += w;
            }
            if b <= 0.0 || start[i + 1] - start[i] < 2 {
                continue;
            }
            let v = (y[i] + 1.85 * (a / b - y[i])).max(floor[i]).min(solved[i] + MAX_FILL);
            most = most.max((v - y[i]).abs());
            y[i] = v;
        }
        if most < 0.004 {
            break;
        }
    }
    for (w, id) in ways.iter_mut().zip(&ids) {
        for (i, &k) in id.iter().enumerate() {
            let k = k as usize;
            if !held[k] {
                w.g[i] = y[k] - land_y[k];
            }
        }
    }
}

/// A dip's envelope is carried on this far above the street (the highest deck there is): a road
/// climbs out of an underpass onto a deck at its grade too, it does not start at the deck's height.
const HIGH: f32 = 3.0 * DECK;
/// The steepest a street climbs back from a junction that an underpass beside it takes down.
const STREET_GRADE: f32 = 0.12;

/// Upper envelope `max(seed - GRADE·d)` (only values above 0 kept). Beyond the nodes in `stop`
/// (junctions held at the street) it falls at `beyond` instead, or not at all there without one: a
/// ramp that comes down to a junction says nothing about the streets beyond it, but a junction an
/// underpass takes down takes the streets that meet there with it (left where they were they ended
/// in a cliff of its depth). The nodes in `hard` get no more than `HIGH`.
fn spread_max(adj: &[Vec<(u32, f32)>], seeds: &FastMap<u32, f32>, stop: &[bool], beyond: Option<f32>, hard: &[bool]) -> FastMap<u32, f32> {
    let mut best: FastMap<u32, f32> = FastMap::default();
    let mut past: FastMap<u32, ()> = FastMap::default();
    let mut q = BinaryHeap::new();
    for (&n, &v) in seeds {
        if v > 0.0 {
            q.push(Item(v, n));
        }
    }
    while let Some(Item(v, n)) = q.pop() {
        if best.get(&n).is_some_and(|&b| b >= v) {
            continue;
        }
        best.insert(n, v);
        let grade = if stop[n as usize] || past.contains_key(&n) {
            let Some(g) = beyond else { continue };
            past.insert(n, ());
            g
        } else {
            GRADE
        };
        for &(m, l) in &adj[n as usize] {
            let mut w = v - grade * l;
            if hard.get(m as usize) == Some(&true) {
                w = w.min(HIGH);
            }
            if grade != GRADE && w > 0.0 && best.get(&m).map_or(true, |&b| b < w) {
                past.insert(m, ());
            }
            if w > 0.0 && best.get(&m).map_or(true, |&b| b < w) {
                q.push(Item(w, m));
            }
        }
    }
    best
}

/// Distance along the roads from the nearest seed, only over `region` (None: everywhere).
fn distances(adj: &[Vec<(u32, f32)>], seeds: impl Iterator<Item = (u32, f32)>, region: Option<&FastMap<u32, f32>>, cap: f32) -> FastMap<u32, f32> {
    let mut best: FastMap<u32, f32> = FastMap::default();
    let mut q = BinaryHeap::new();
    for (n, d0) in seeds {
        q.push(Item(-d0, n));
    }
    while let Some(Item(nd, n)) = q.pop() {
        let d = -nd;
        if best.get(&n).is_some_and(|&b| b <= d) {
            continue;
        }
        best.insert(n, d);
        for &(m, l) in &adj[n as usize] {
            let e = d + l;
            if e < cap && region.map_or(true, |r| r.contains_key(&m)) && best.get(&m).map_or(true, |&b| b > e) {
                q.push(Item(-e, m));
            }
        }
    }
    best
}

/// Under this a raised road stands on a solid embankment between retaining walls; over it the
/// deck is open underneath on piers.
pub const OPEN_UNDER: f32 = 4.5;
/// Off the ground by more than this a road edge gets a wall (parapet, retaining wall).
pub const EDGE: f32 = 1.0;
/// A loose end higher than this is closed off (the renderer draws the wall from here on up).
pub const END_WALL: f32 = 0.3;
/// Edge walls stand this far outside the carriageway's half width (m).
pub const WALL_OUT: f32 = 0.45;
/// A tunnel deeper than this is covered: the street over it is whole (m). Shallower than that it is
/// a cutting like any other, open to the sky, but for where a building stands over it. (OSM tags
/// tunnels from the first metre of the ramp on, and a lane's own underpass has a low ceiling.)
pub fn cover(half: f32) -> f32 {
    if half <= 4.6 { 3.7 } else { 4.6 }
}

/// The ground is cut away over a road this far under it (render/overpass.ts SINK).
const SINK: f32 = -0.19;
/// Where the tunnels lie open (`Levels::open_cuts`).
#[derive(Default, Debug)]
pub struct OpenCuts {
    /// Way index, from and to (m along its profile).
    pub runs: Vec<(u32, f32, f32)>,
    /// Their middles every 2 m, by 8 m cell: the way, the point, how far the ground is cut away
    /// either side of it (0 where the road is too near the street for that).
    at: FastMap<(i32, i32), Vec<(u32, P2, f32)>>,
}

impl OpenCuts {
    /// Is the ground cut away within `pad` of `p`?
    pub fn over(&self, p: P2, pad: f32) -> bool {
        let (x, z) = ((p[0] / 8.0).floor() as i32, (p[1] / 8.0).floor() as i32);
        (-2..=2).any(|i| (-2..=2).any(|j| self.at.get(&(x + i, z + j)).is_some_and(|l| l.iter().any(|q| q.2 > 0.0 && dist2(q.1, p) < (q.2 + pad) * (q.2 + pad)))))
    }
}
/// Height band of the level collision grids (m).
pub const BAND: f32 = 1.0;

/// One run of a road edge off the ground: the parapet on a deck or ramp, which is also the
/// retaining wall down to the street under a low ramp, or the wall of a cutting.
#[derive(Clone, Debug)]
pub struct Wall {
    pub way: u32,
    pub side: f32,
    pub pts: Vec<P2>,
    /// Road surface height at each point.
    pub ys: Vec<f32>,
    /// Across the end of a deck the map does not carry on (`END_WALL` high enough).
    pub end: bool,
}

/// A pier under an open deck: foot centre, the deck's direction there, deck half width, deck height.
#[derive(Clone, Copy, Debug)]
pub struct Pier {
    pub p: P2,
    pub dir: P2,
    pub half: f32,
    pub h: f32,
    /// Under a bridge across the Han (`Levels::deck`).
    pub river: bool,
}

impl Levels {
    /// A bridge across the Han is level across, though heights are over the land and the land falls
    /// under it at a slant: what to add at `p` beside its middle `c`, `h` over the land there.
    pub fn lean(&self, wi: usize, c: P2, p: P2, h: f32) -> f32 {
        match &self.land {
            Some(l) if self.deck[wi] && h > 0.0 => ((l.at(c[0], c[1]) - l.at(p[0], p[1])) * (h / LEAN_IN).min(1.0)).max(-h),
            _ => 0.0,
        }
    }

    /// Way `wi` is one `lean` keeps level across.
    pub fn level_across(&self, wi: usize) -> bool {
        self.land.is_some() && self.deck[wi]
    }

    /// The walls along the edges of the roads off the ground, cut where the edge meets another
    /// carriageway at about the same height (a ramp merging, a street at grade crossing a cutting).
    pub fn walls(&self, m: &MapData) -> Vec<Wall> {
        let ground = self.ground.get_or_init(|| road_grid(m, self));
        let mut out = Vec::new();
        for (wi, p) in self.prof.iter().enumerate() {
            let Some((pts, hs)) = p else { continue };
            let half = self.half[wi];
            // the segment about three widths along the way from segment `i`
            let near_seg = |i: usize, step: isize| {
                let (mut k, mut s) = (i, 0.0f32);
                while s < half * 6.0 {
                    let Some(n) = k.checked_add_signed(step).filter(|&n| n + 1 < pts.len()) else { break };
                    k = n;
                    s += dist2(pts[k], pts[k + 1]).sqrt();
                }
                k
            };
            for side in [1.0f32, -1.0] {
                let mut run: Vec<(P2, f32)> = Vec::new();
                let flush = |run: &mut Vec<(P2, f32)>, out: &mut Vec<Wall>| {
                    if run.len() >= 2 {
                        out.push(Wall { way: wi as u32, side, pts: run.iter().map(|q| q.0).collect(), ys: run.iter().map(|q| q.1).collect(), end: false });
                    }
                    run.clear();
                };
                for (si, s) in pts.windows(2).enumerate() {
                    let len = dist2(s[0], s[1]).sqrt();
                    if len < 1e-3 {
                        continue;
                    }
                    let t = [(s[1][0] - s[0][0]) / len, (s[1][1] - s[0][1]) / len];
                    let n = [t[1] * side, -t[0] * side];
                    let k = (len / 2.0).ceil().max(1.0) as usize;
                    for j in 0..=k {
                        if j == k && si + 2 < pts.len() {
                            break; // the next segment starts here
                        }
                        let u = j as f32 / k as f32;
                        let c = [s[0][0] + (s[1][0] - s[0][0]) * u, s[0][1] + (s[1][1] - s[0][1]) * u];
                        let h = hs[si] + (hs[si + 1] - hs[si]) * u;
                        // the wall face a hard shoulder's width out, like the roadside barriers
                        let q = [c[0] + n[0] * (half + WALL_OUT), c[1] + n[1] * (half + WALL_OUT)];
                        let h = h + self.lean(wi, c, q, h);
                        // (inside a tight bend the edge of one leg runs across the other)
                        let own = half + WALL_OUT - 0.15;
                        let bend = |k: usize| k != si && dist2(closest_on_segment(q, pts[k], pts[k + 1]).0, q) < own * own;
                        let (k0, k1) = (near_seg(si, -1), near_seg(si, 1));
                        let open = h.abs() > EDGE && !(k0..=k1).any(bend) && !self.covered(q, h, wi as u32, &ground, m);
                        if open {
                            run.push((q, h));
                        } else {
                            flush(&mut run, &mut out);
                        }
                    }
                }
                flush(&mut run, &mut out);
            }
            // a deck the map does not carry on: closed off across its end
            for (end, i0, i1) in [(0usize, 0usize, 1usize), (1, pts.len() - 1, pts.len().saturating_sub(2))] {
                if pts.len() < 2 || !self.loose.contains(&(wi as u32, end as u8)) || hs[i0] < END_WALL {
                    continue;
                }
                let (a, b) = (pts[i1], pts[i0]);
                let len = dist2(a, b).sqrt().max(1e-3);
                let t = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
                let w = half + WALL_OUT;
                let c = [b[0] - t[0] * 0.4, b[1] - t[1] * 0.4];
                // drawn from right to left as seen looking out: its outside is ahead
                // (open where the other carriageway of the bridge, which ends further on, lies across it)
                let n = (2.0 * w).ceil() as usize;
                let at = |k: usize| {
                    let o = w - 2.0 * w * k as f32 / n as f32;
                    [c[0] - t[1] * o, c[1] + t[0] * o]
                };
                let mut k = 0;
                while k < n {
                    let shut = |k: usize| !self.beside(at(k), hs[i0], wi as u32) || !self.beside(at(k + 1), hs[i0], wi as u32);
                    let k0 = k;
                    while k < n && shut(k) {
                        k += 1;
                    }
                    if k > k0 {
                        out.push(Wall { way: wi as u32, side: -1.0, pts: vec![at(k0), at(k)], ys: vec![hs[i0]; 2], end: true });
                    }
                    k += 1;
                }
            }
        }
        self.close_joints(m, &mut out);
        self.close_forks(&mut out);
        out
    }

    /// In a cutting the walls of the ways that fork or meet there stop a few metres apart, and the
    /// ground is open between them: each end is joined to the nearest of another way's, where no
    /// carriageway lies between.
    fn close_forks(&self, out: &mut [Wall]) {
        const REACH: f32 = 9.0;
        let end = |w: &Wall, s: bool| if s { (w.pts[0], w.ys[0]) } else { (w.pts[w.pts.len() - 1], w.ys[w.ys.len() - 1]) };
        let ends: Vec<(usize, bool, P2, f32)> = (0..out.len())
            .filter(|&i| !out[i].end)
            .flat_map(|i| [(i, true), (i, false)])
            .map(|(i, s)| {
                let (p, y) = end(&out[i], s);
                (i, s, p, y)
            })
            .filter(|e| e.3 < -EDGE)
            .collect();
        let mut by: FastMap<(i32, i32), Vec<u32>> = FastMap::default();
        for (k, e) in ends.iter().enumerate() {
            by.entry(cell(e.2)).or_default().push(k as u32);
        }
        let mut pairs: Vec<(f32, u32, u32)> = Vec::new();
        for (k, e) in ends.iter().enumerate() {
            let c = cell(e.2);
            for q in (-1..=1).flat_map(|x| (-1..=1).map(move |z| (c.0 + x, c.1 + z))).filter_map(|c| by.get(&c)).flatten() {
                let f = &ends[*q as usize];
                let d = dist2(e.2, f.2).sqrt();
                if *q as usize > k && f.0 != e.0 && (out[f.0].way != out[e.0].way || out[f.0].side == out[e.0].side) && d < REACH && (e.3 - f.3).abs() < 1.5 {
                    pairs.push((d, k as u32, *q));
                }
            }
        }
        pairs.sort_by(|a, b| a.0.total_cmp(&b.0).then((a.1, a.2).cmp(&(b.1, b.2))));
        let mut used = vec![false; ends.len()];
        for (d, a, b) in pairs {
            let (e, f) = (ends[a as usize], ends[b as usize]);
            if used[a as usize] || used[b as usize] {
                continue;
            }
            let n = (d / 0.7).ceil() as usize;
            let across = (1..n).any(|k| {
                let t = k as f32 / n as f32;
                let (p, y) = ([e.2[0] + (f.2[0] - e.2[0]) * t, e.2[1] + (f.2[1] - e.2[1]) * t], e.3 + (f.3 - e.3) * t);
                self.grid.get(&cell(p)).into_iter().flatten().any(|&(wi, si)| {
                    let (pts, hs) = self.profile(wi as usize).unwrap();
                    let (c, t) = closest_on_segment(p, pts[si as usize], pts[si as usize + 1]);
                    let half = self.half[wi as usize] - 0.1;
                    // (not the round end of a way: nothing lies beyond it)
                    let past = t <= 0.0 && si == 0 || t >= 1.0 && si as usize + 2 == pts.len();
                    half > 1.3 && !past && dist2(c, p) < half * half && (hs[si as usize] + (hs[si as usize + 1] - hs[si as usize]) * t - y).abs() < 3.0
                })
            });
            if across {
                continue;
            }
            (used[a as usize], used[b as usize]) = (true, true);
            if d > 0.05 {
                let w = &mut out[e.0];
                let k = if e.1 { 0 } else { w.pts.len() };
                // (its samples stand as close as the others')
                for j in 1..=n {
                    let t = j as f32 / n as f32;
                    let at = if e.1 { 0 } else { k + j - 1 };
                    w.pts.insert(at, [e.2[0] + (f.2[0] - e.2[0]) * t, e.2[1] + (f.2[1] - e.2[1]) * t]);
                    w.ys.insert(at, e.3 + (f.3 - e.3) * t);
                }
            }
        }
    }

    /// Where a road off the ground changes its width between two of its pieces, each piece's wall
    /// stops short at the other's rounded end: the two ends are joined, if nothing else meets there.
    fn close_joints(&self, m: &MapData, out: &mut [Wall]) {
        const REACH: f32 = 6.0;
        let of = |w: usize| if w < self.nr { &m.roads[w].pts } else { &m.tunnels[w - self.nr].pts };
        let key = |p: P2| ((p[0] * 10.0).round() as i32, (p[1] * 10.0).round() as i32);
        // the ends of the walls near the end of their own piece: wall, at its start, the joint
        let mut at: FastMap<(i32, i32), Vec<(usize, bool)>> = FastMap::default();
        for (i, w) in out.iter().enumerate().filter(|(_, w)| !w.end) {
            let r = of(w.way as usize);
            for (start, q) in [(true, w.pts[0]), (false, w.pts[w.pts.len() - 1])] {
                for e in [r[0], r[r.len() - 1]] {
                    if dist2(q, e).sqrt() < self.half[w.way as usize] + REACH {
                        at.entry(key(e)).or_default().push((i, start));
                    }
                }
            }
        }
        at.retain(|_, v| v.len() > 1);
        let mut meet: FastMap<(i32, i32), u32> = FastMap::default();
        for r in m.roads.iter().map(|r| &r.pts).chain(m.tunnels.iter().map(|t| &t.pts)) {
            for (i, p) in r.iter().enumerate() {
                if at.contains_key(&key(*p)) {
                    // (a point inside a piece is two arms)
                    *meet.entry(key(*p)).or_default() += if i == 0 || i + 1 == r.len() { 1 } else { 2 };
                }
            }
        }
        let mut joints: Vec<_> = at.into_iter().filter(|(k, _)| meet.get(k) == Some(&2)).collect();
        joints.sort_by_key(|j| j.0);
        for (_, v) in joints {
            for (n, &(i, si)) in v.iter().enumerate() {
                for &(j, sj) in &v[n + 1..] {
                    let end = |w: &Wall, s: bool| if s { (w.pts[0], w.ys[0]) } else { (w.pts[w.pts.len() - 1], w.ys[w.ys.len() - 1]) };
                    let ((a, ya), (b, yb)) = (end(&out[i], si), end(&out[j], sj));
                    // (one side of the road goes on as the same side, or as the other where the pieces are drawn head to head)
                    let same = (out[i].side == out[j].side) == (si != sj);
                    let d = dist2(a, b).sqrt();
                    if out[i].way == out[j].way || !same || d > REACH || d < 0.05 || (ya - yb).abs() > 1.0 {
                        continue;
                    }
                    // (never across the carriageway)
                    let c = [(a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5];
                    let ways = [out[i].way as usize, out[j].way as usize];
                    let clear = self.half[ways[0]].min(self.half[ways[1]]);
                    if ways.iter().any(|&w| of(w).windows(2).any(|s| dist2(closest_on_segment(c, s[0], s[1]).0, c) < clear * clear)) {
                        continue;
                    }
                    let w = &mut out[i];
                    let k = if si { 0 } else { w.pts.len() };
                    w.pts.insert(k, b);
                    w.ys.insert(k, yb);
                }
            }
        }
    }

    /// Is point `q` on a carriageway off the ground other than `own`, at height `h`?
    fn beside(&self, q: P2, h: f32, own: u32) -> bool {
        self.grid.get(&cell(q)).into_iter().flatten().any(|&(wi, si)| {
            let (pts, hs) = self.profile(wi as usize).unwrap();
            let (si, half) = (si as usize, self.half[wi as usize]);
            let (c, t) = closest_on_segment(q, pts[si], pts[si + 1]);
            // (a parallel one runs on past the end only where the point is not beyond its own)
            wi != own && dist2(c, q) < half * half && t > 0.0 && t < 1.0 && (hs[si] + (hs[si + 1] - hs[si]) * t - h).abs() < 0.5
        })
    }

    /// Is edge point `q` (surface height `h`) on another carriageway at about that height?
    fn covered(&self, q: P2, h: f32, own: u32, ground: &FastMap<(i32, i32), Vec<(u32, u32)>>, m: &MapData) -> bool {
        if let Some(l) = self.grid.get(&cell(q)) {
            for &(wi, si) in l {
                if wi == own {
                    continue;
                }
                let (pts, hs) = self.profile(wi as usize).unwrap();
                let (a, b) = (pts[si as usize], pts[si as usize + 1]);
                let (c, t) = closest_on_segment(q, a, b);
                let hh = self.half[wi as usize] + 0.3;
                // Ramps side by side a little apart in height share one edge: no wall between them
                // (a body cannot step across more than the surface tolerance anyway, World::level_y).
                if dist2(c, q) < hh * hh && (hs[si as usize] + (hs[si as usize + 1] - hs[si as usize]) * t - h).abs() < 3.0 {
                    return true;
                }
            }
        }
        // (a road sinking beside a street that stays up is walled off from EDGE down, like any cutting)
        h > 0.0 && h < 1.5 && self.at_grade(m, ground, q, 0.3, own)
    }

    /// Is a carriageway lower than `top` at `q` (its half width plus `pad`), other than way `own`?
    fn road_below(&self, m: &MapData, ground: &FastMap<(i32, i32), Vec<(u32, u32)>>, q: P2, pad: f32, own: u32, top: f32) -> bool {
        let Some(l) = ground.get(&cell(q)) else { return false };
        l.iter().any(|&(ri, si)| {
            let r = &m.roads[ri as usize];
            let (c, _) = closest_on_segment(q, r.pts[si as usize], r.pts[si as usize + 1]);
            let hh = r.width * 0.5 + pad;
            ri != own && dist2(c, q) < hh * hh && self.height_on(ri as usize, c) < top
        })
    }

    /// Is a carriageway at street level (within EDGE of the ground) at `q` (its half width plus
    /// `pad`), other than way `own`?
    fn at_grade(&self, m: &MapData, ground: &FastMap<(i32, i32), Vec<(u32, u32)>>, q: P2, pad: f32, own: u32) -> bool {
        if self.slabs.iter().any(|s| (s.0[0] - q[0]).abs() + (s.0[1] - q[1]).abs() < 80.0 && dist2(closest_on_segment(q, s.0, s.1).0, q) < s.2 * s.2) {
            return true;
        }
        let Some(l) = ground.get(&cell(q)) else { return false };
        l.iter().any(|&(ri, si)| {
            if ri == own {
                return false;
            }
            let r = &m.roads[ri as usize];
            let (c, _) = closest_on_segment(q, r.pts[si as usize], r.pts[si as usize + 1]);
            let hh = r.width * 0.5 + pad;
            dist2(c, q) < hh * hh && (self.prof[ri as usize].is_none() || self.height_on(ri as usize, c).abs() < EDGE)
        })
    }

    /// Piers every ~30 m under the open decks, left out where a carriageway at grade passes under.
    pub fn piers(&self, m: &MapData) -> Vec<Pier> {
        let ground = self.ground.get_or_init(|| road_grid(m, self));
        let mut out = Vec::new();
        for (wi, p) in self.prof.iter().enumerate() {
            let Some((pts, hs)) = p else { continue };
            if wi >= self.nr {
                continue;
            }
            let half = self.half[wi];
            // The bridges over the river have one column or two: none of them in
            // a road below, the pier a little further on or back where one would.
            if self.deck[wi] {
                let mut cum = vec![0.0f32];
                for s in pts.windows(2) {
                    cum.push(cum[cum.len() - 1] + dist2(s[0], s[1]).sqrt());
                }
                let len = cum[cum.len() - 1];
                let cols: &[f32] = if half > 7.0 { &[-0.5, 0.5] } else { &[0.0] };
                let mut at = 15.0f32;
                while at < len {
                    for d in [0.0f32, 4.0, -4.0, 8.0, -8.0, 12.0, -12.0] {
                        let s = at + d;
                        if s < 2.0 || s > len - 2.0 {
                            continue;
                        }
                        let k = cum.partition_point(|&c| c < s).clamp(1, pts.len() - 1);
                        let l = (cum[k] - cum[k - 1]).max(1e-3);
                        let u = (s - cum[k - 1]) / l;
                        let (a, b) = (pts[k - 1], pts[k]);
                        let h = hs[k - 1] + (hs[k] - hs[k - 1]) * u;
                        if h < OPEN_UNDER {
                            break;
                        }
                        let (c, dir) = ([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u], [(b[0] - a[0]) / l, (b[1] - a[1]) / l]);
                        if cols.iter().all(|f| !self.road_below(m, &ground, [c[0] + dir[1] * half * f, c[1] - dir[0] * half * f], 1.8, wi as u32, h - 2.0)) {
                            out.push(Pier { p: c, dir, half, h, river: true });
                            break;
                        }
                    }
                    at += 30.0;
                }
                continue;
            }
            let mut next = 15.0f32;
            let mut along = 0.0f32;
            for (si, s) in pts.windows(2).enumerate() {
                let len = dist2(s[0], s[1]).sqrt();
                if len < 1e-3 {
                    continue;
                }
                while next <= along + len {
                    let u = (next - along) / len;
                    next += 30.0;
                    let h = hs[si] + (hs[si + 1] - hs[si]) * u;
                    if h < OPEN_UNDER {
                        continue;
                    }
                    let c = [s[0][0] + (s[1][0] - s[0][0]) * u, s[0][1] + (s[1][1] - s[0][1]) * u];
                    if !self.road_below(m, &ground, c, 2.0, wi as u32, h - 2.0) {
                        out.push(Pier { p: c, dir: [(s[1][0] - s[0][0]) / len, (s[1][1] - s[0][1]) / len], half, h, river: false });
                    }
                }
                along += len;
            }
        }
        out
    }

    /// Foot boxes of the piers (centre ± axes), for the street-level collision grid.
    pub fn pier_boxes(piers: &[Pier]) -> Vec<([P2; 4], f32)> {
        let mut o = Vec::new();
        for pr in piers {
            let n = [pr.dir[1], -pr.dir[0]];
            let cols: &[f32] = if pr.half > 7.0 { &[-0.5, 0.5] } else { &[0.0] };
            for &f in cols {
                let c = [pr.p[0] + n[0] * pr.half * f, pr.p[1] + n[1] * pr.half * f];
                let (a, b) = (0.9, 0.9);
                o.push((
                    [
                        [c[0] - pr.dir[0] * a - n[0] * b, c[1] - pr.dir[1] * a - n[1] * b],
                        [c[0] + pr.dir[0] * a - n[0] * b, c[1] + pr.dir[1] * a - n[1] * b],
                        [c[0] + pr.dir[0] * a + n[0] * b, c[1] + pr.dir[1] * a + n[1] * b],
                        [c[0] - pr.dir[0] * a + n[0] * b, c[1] - pr.dir[1] * a + n[1] * b],
                    ],
                    pr.h,
                ));
            }
        }
        o
    }

    /// Is `p` over (or within `pad` of) the lanes of a street that runs on past it at about height `h`?
    fn in_lanes(&self, p: P2, h: f32, pad: f32) -> bool {
        let k = cell(p);
        (-1..=1).flat_map(|x| (-1..=1).map(move |z| (k.0 + x, k.1 + z))).filter_map(|k| self.grid.get(&k)).flatten().any(|&(wi, si)| {
            let (pts, hs) = self.profile(wi as usize).unwrap();
            let si = si as usize;
            let (c, t) = closest_on_segment(p, pts[si], pts[si + 1]);
            let r = self.half[wi as usize] + WALL_OUT + pad;
            (wi as usize) < self.nr && self.half[wi as usize] > 1.3 && t > 0.0 && t < 1.0 && dist2(c, p) < r * r && (hs[si] + (hs[si + 1] - hs[si]) * t - h).abs() < 2.0
        })
    }

    /// The stretches of the tunnels that are not deep enough for a roof under the street.
    pub fn open_cuts(&self, m: &MapData) -> OpenCuts {
        let mut o = OpenCuts::default();
        // the samples shallow enough, then what buildings stand over them
        let mut all: Vec<(u32, Vec<(f32, P2, bool, f32, f32)>)> = Vec::new();
        let bc = |p: P2| ((p[0] / 48.0).floor() as i32, (p[1] / 48.0).floor() as i32);
        let mut over: FastMap<(i32, i32), Vec<u32>> = FastMap::default();
        for wi in self.nr..self.prof.len() {
            let Some((pts, hs)) = &self.prof[wi] else { continue };
            let deep = -cover(self.half[wi]);
            // (at street level nothing is cut, but the lawn laid over a tunnel stops at the lanes)
            let mut l = Vec::new();
            let mut s0 = 0.0;
            for i in 1..pts.len() {
                let len = dist2(pts[i - 1], pts[i]).sqrt();
                let k = (len / 2.0).ceil().max(1.0) as usize;
                for j in 0..k {
                    let u = (j as f32 + 0.5) / k as f32;
                    let p = [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * u, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * u];
                    let h = hs[i - 1] + (hs[i] - hs[i - 1]) * u;
                    let open = h > deep;
                    if open {
                        over.entry(bc(p)).or_default();
                    }
                    l.push((s0 + len * u, p, open, if h < SINK { self.half[wi] + WALL_OUT } else { self.half[wi] - 0.5 }, h));
                }
                s0 += len;
            }
            // (a tunnel that leaves a sunk road sideways has its mouth in that road's wall, not over
            // its lanes)
            let n = l.len();
            for ends in [(0..n).collect::<Vec<_>>(), (0..n).rev().collect()] {
                for j in ends {
                    let (s, p, _, _, h) = l[j];
                    if s.min(s0 - s) > 40.0 || !self.in_lanes(p, h, self.half[wi] * 0.6) {
                        break;
                    }
                    l[j].2 = true;
                    over.entry(bc(p)).or_default();
                }
            }
            all.push((wi as u32, l));
        }
        for (bi, b) in m.buildings.iter().enumerate() {
            let (mut lo, mut hi) = (b.pts[0], b.pts[0]);
            for p in &b.pts {
                lo = [lo[0].min(p[0]), lo[1].min(p[1])];
                hi = [hi[0].max(p[0]), hi[1].max(p[1])];
            }
            let (a, e) = (bc(lo), bc(hi));
            for x in a.0..=e.0 {
                for z in a.1..=e.1 {
                    if let Some(l) = over.get_mut(&(x, z)) {
                        l.push(bi as u32);
                    }
                }
            }
        }
        for (wi, l) in &mut all {
            for q in l.iter_mut().filter(|q| q.2) {
                q.2 = !over[&bc(q.1)].iter().any(|&b| crate::geom::point_in_polygon(q.1, &m.buildings[b as usize].pts));
            }
            let end = l.last().map_or(0.0, |q| q.0) + 1.0;
            let mut i = 0;
            while i < l.len() {
                let k = i;
                while i < l.len() && l[i].2 == l[k].2 {
                    i += 1;
                }
                if !l[k].2 {
                    continue;
                }
                // (a short rise between two covered parts, nearly as deep: the roof goes on)
                if k > 0 && i < l.len() && l[i - 1].0 - l[k].0 < 24.0 && l[k..i].iter().all(|q| q.4 < 1.0 - cover(self.half[*wi as usize])) {
                    continue;
                }
                let a = if k == 0 { 0.0 } else { (l[k - 1].0 + l[k].0) * 0.5 };
                let b = if i == l.len() { end } else { (l[i - 1].0 + l[i].0) * 0.5 };
                o.runs.push((*wi, a, b));
                for q in &l[k..i] {
                    o.at.entry(((q.1[0] / 8.0).floor() as i32, (q.1[1] / 8.0).floor() as i32)).or_default().push((*wi, q.1, q.3));
                }
            }
        }
        o
    }

    /// Low walls across the street over the mouths: where a cutting goes in under it.
    pub fn mouth_boxes(&self, m: &MapData, cuts: &OpenCuts) -> Vec<([P2; 4], f32)> {
        let ground = self.ground.get_or_init(|| road_grid(m, self));
        let mut o = Vec::new();
        let mut put = |c: P2, t: P2, w: f32| {
            if !self.at_grade(m, ground, c, 1.0, u32::MAX) {
                let n = [t[1] * w, -t[0] * w];
                if let Some(q) = crate::geom::seg_box([c[0] - n[0], c[1] - n[1]], [c[0] + n[0], c[1] + n[1]], 0.3) {
                    o.push((q, 1.0));
                }
            }
        };
        for wi in self.nr..self.prof.len() {
            let Some((pts, hs)) = &self.prof[wi] else { continue };
            let (w, deep) = (self.half[wi] + WALL_OUT + 0.3, cover(self.half[wi]));
            let mut s = 0.0;
            for i in 1..pts.len() {
                let len = dist2(pts[i - 1], pts[i]).sqrt().max(1e-3);
                let t = [(pts[i][0] - pts[i - 1][0]) / len, (pts[i][1] - pts[i - 1][1]) / len];
                for r in cuts.runs.iter().filter(|r| r.0 == wi as u32) {
                    for e in [r.1, r.2] {
                        let u = (e - s) / len;
                        let h = hs[i - 1] + (hs[i] - hs[i - 1]) * u;
                        if u > 0.0 && u <= 1.0 && h < 0.4 - deep {
                            put([pts[i - 1][0] + t[0] * u * len, pts[i - 1][1] + t[1] * u * len], t, w);
                        }
                    }
                }
                s += len;
            }
            // (deep from its first metre: the road before it is the cutting)
            let last = pts.len() - 1;
            for (i, j) in [(0, 1), (last, last - 1)] {
                if hs[i] < -deep && (0..self.nr).any(|r| self.prof[r].as_ref().is_some_and(|(q, _)| dist2(q[0], pts[i]) < 0.01 || dist2(q[q.len() - 1], pts[i]) < 0.01)) {
                    let len = dist2(pts[i], pts[j]).sqrt().max(1e-3);
                    put(pts[i], [(pts[i][0] - pts[j][0]) / len, (pts[i][1] - pts[j][1]) / len], w);
                }
            }
        }
        o
    }

    /// Does tunnel `wi` lie open at the point of it nearest `p`?
    fn open_beside(&self, cuts: &OpenCuts, wi: u32, p: P2) -> bool {
        let Some((pts, _)) = &self.prof[wi as usize] else { return false };
        let (mut best, mut s) = ((f32::MAX, 0.0), 0.0);
        for q in pts.windows(2) {
            let (c, t) = crate::geom::closest_on_segment(p, q[0], q[1]);
            let (d, len) = (dist2(p, c), dist2(q[0], q[1]).sqrt());
            if d < best.0 {
                best = (d, s + len * t);
            }
            s += len;
        }
        cuts.runs.iter().any(|r| r.0 == wi && best.1 >= r.1 && best.1 <= r.2)
    }

    /// Thin boxes along the walls that block the street: retaining walls under low ramps and the
    /// walls of cuttings (open decks are passed under).
    /// Left out: where a carriageway at grade crosses over a cutting or under a ramp, and tunnels
    /// where they are covered (`cuts`; the ground is whole over them).
    pub fn wall_boxes(&self, m: &MapData, walls: &[Wall], cuts: &OpenCuts) -> Vec<([P2; 4], f32)> {
        let ground = self.ground.get_or_init(|| road_grid(m, self));
        let mut o = Vec::new();
        let mut keep: Vec<bool> = Vec::new();
        for w in walls {
            let tunnel = w.way as usize >= self.nr;
            keep.clear();
            for (i, s) in w.pts.windows(2).enumerate() {
                let (h0, h1) = (w.ys[i], w.ys[i + 1]);
                let low = if w.end { END_WALL } else { EDGE };
                let c = [(s[0][0] + s[1][0]) * 0.5, (s[0][1] + s[1][1]) * 0.5];
                let open = !tunnel || self.open_beside(cuts, w.way, c);
                let blocks = |h: f32| open && ((h > low && h < OPEN_UNDER) || h < -EDGE);
                // another carriageway near street level here: the ramps run side by side
                keep.push((blocks(h0) || blocks(h1)) && !(self.at_grade(m, ground, c, 1.0, u32::MAX) || self.road_below(m, ground, c, 1.0, w.way, 3.0)));
            }
            // One box per straight stretch of kept samples (the walls are sampled every 2 m; one
            // box each was ~60k obstacles).
            let mut i = 0;
            while i < keep.len() {
                if !keep[i] {
                    i += 1;
                    continue;
                }
                let s = i;
                while i < keep.len() && keep[i] {
                    i += 1;
                }
                // segments s..i, points s..=i
                for (a, b) in crate::geom::straight_runs(&w.pts[s..=i], 0.1, 24.0) {
                    let (a, b) = (s + a, s + b);
                    let h = w.ys[a..=b].iter().fold(1.0f32, |m, &y| m.max(y));
                    if let Some(q) = crate::geom::seg_box(w.pts[a], w.pts[b], 0.2) {
                        o.push((q, h));
                    }
                }
            }
        }
        o
    }

    /// The walls with the doors in them that stations open through: middle of the opening, the way
    /// out on to the road, half width, height.
    pub fn doors(walls: Vec<Wall>, doors: &[(P2, P2, f32, f32)]) -> Vec<Wall> {
        const DEEP: f32 = 1.6;
        let mut walls = walls;
        for &(c, d, half, y) in doors {
            let mut out = Vec::with_capacity(walls.len() + 1);
            for w in walls {
                let near = w.pts.iter().zip(&w.ys).any(|(p, h)| dist2(*p, c) < (half + 6.0) * (half + 6.0) && (h - y).abs() < 1.5);
                if !near {
                    out.push(w);
                    continue;
                }
                let mut run: Vec<(P2, f32)> = Vec::new();
                let flush = |run: &mut Vec<(P2, f32)>, out: &mut Vec<Wall>| {
                    if run.len() >= 2 {
                        out.push(Wall { pts: run.iter().map(|q| q.0).collect(), ys: run.iter().map(|q| q.1).collect(), ..w.clone() });
                    }
                    run.clear();
                };
                for i in 0..w.pts.len() - 1 {
                    let (a, b, ha, hb) = (w.pts[i], w.pts[i + 1], w.ys[i], w.ys[i + 1]);
                    // the part of the piece inside the door's box (across it, and along the way out)
                    let (mut t0, mut t1) = (0.0f32, 1.0f32);
                    for (n, r) in [([-d[1], d[0]], half), (d, DEEP)] {
                        let u = (a[0] - c[0]) * n[0] + (a[1] - c[1]) * n[1];
                        let v = (b[0] - c[0]) * n[0] + (b[1] - c[1]) * n[1];
                        if (v - u).abs() < 1e-5 {
                            if u.abs() > r {
                                t1 = -1.0;
                            }
                            continue;
                        }
                        let (p, q) = ((-r - u) / (v - u), (r - u) / (v - u));
                        t0 = t0.max(p.min(q));
                        t1 = t1.min(p.max(q));
                    }
                    let at = |t: f32| ([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], ha + (hb - ha) * t);
                    if run.is_empty() && !(t0 <= 0.0 && t1 > t0) {
                        run.push((a, ha));
                    }
                    if t1 > t0 {
                        if t0 > 0.0 {
                            run.push(at(t0));
                        }
                        flush(&mut run, &mut out);
                        if t1 < 1.0 {
                            run.push(at(t1));
                            run.push((b, hb));
                        }
                    } else {
                        run.push((b, hb));
                    }
                }
                flush(&mut run, &mut out);
            }
            walls = out;
        }
        walls
    }

    /// Collision grids for whoever is on a road off the ground, by height band: the walls whose
    /// run passes within a band of that height.
    pub fn band_grids(walls: &[Wall]) -> FastMap<i32, crate::sim::SegGrid> {
        let mut by: FastMap<i32, (Vec<[P2; 2]>, Vec<f32>)> = FastMap::default();
        for w in walls {
            for (i, s) in w.pts.windows(2).enumerate() {
                // (a wall 2 m above or below belongs to another deck, not this one)
                let (lo, hi) = (w.ys[i].min(w.ys[i + 1]) - 0.9, w.ys[i].max(w.ys[i + 1]) + 0.9);
                for b in band(lo)..=band(hi) {
                    let e = by.entry(b).or_default();
                    e.0.push([s[0], s[1]]);
                    e.1.push(hi + 1.0);
                }
            }
        }
        by.into_iter().map(|(b, (s, h))| (b, crate::sim::SegGrid::from_segments(&s, &h, 8.0))).collect()
    }

    /// Flat list of walls for the renderer: way, side, n, then x, y, z per point.
    pub fn flatten_walls(walls: &[Wall]) -> Vec<f32> {
        let mut o = Vec::new();
        for w in walls {
            o.extend_from_slice(&[w.way as f32, w.side, w.pts.len() as f32]);
            for (p, y) in w.pts.iter().zip(&w.ys) {
                o.extend_from_slice(&[p[0], *y, p[1]]);
            }
        }
        o
    }
}

pub fn band(y: f32) -> i32 {
    (y / BAND).floor() as i32
}

/// Grid of the carriageways at grade (not footways) by GC cell: (road, segment), only in the
/// cells within one of a way off the ground (every query point is on or just beside one).
fn road_grid(m: &MapData, lv: &Levels) -> FastMap<(i32, i32), Vec<(u32, u32)>> {
    let mut g: FastMap<(i32, i32), Vec<(u32, u32)>> = FastMap::default();
    for &(x, z) in lv.grid.keys() {
        for dz in -1..=1 {
            for dx in -1..=1 {
                g.entry((x + dx, z + dz)).or_default();
            }
        }
    }
    for (ri, r) in m.roads.iter().enumerate() {
        if matches!(r.kind & !ONEWAY, road::FOOTWAY | road::PEDESTRIAN) {
            continue;
        }
        let pad = r.width * 0.5 + 2.0;
        for (si, s) in r.pts.windows(2).enumerate() {
            let (k0, k1) = (cell([s[0][0].min(s[1][0]) - pad, s[0][1].min(s[1][1]) - pad]), cell([s[0][0].max(s[1][0]) + pad, s[0][1].max(s[1][1]) + pad]));
            if (k1.0 - k0.0 + 1) * (k1.1 - k0.1 + 1) > 4000 {
                continue;
            }
            for z in k0.1..=k1.1 {
                for x in k0.0..=k1.0 {
                    if let Some(l) = g.get_mut(&(x, z)) {
                        l.push((ri as u32, si as u32));
                    }
                }
            }
        }
    }
    g.retain(|_, l| !l.is_empty());
    g
}

/// Height the solver gives a railway where a road crosses it: the elevated metro (Line 2 viaducts)
/// runs high on piers; the main lines run at grade or on short bridges over street underpasses.
pub fn track_height(t: &crate::data::Way) -> f32 {
    if t.kind == track::SUBWAY && t.flags & track::BRIDGE != 0 {
        VIADUCT
    } else {
        0.0
    }
}

/// Rail level of the elevated metro viaducts (estimate).
pub const VIADUCT: f32 = 8.0;

struct Way<'a> {
    pts: &'a [P2],
    half: f32,
    layer: i32,
    flags: u8,
    tunnel: bool,
    kind: u8,
}

fn seg_cross(a0: P2, a1: P2, b0: P2, b1: P2) -> Option<(f32, f32)> {
    let r = [a1[0] - a0[0], a1[1] - a0[1]];
    let s = [b1[0] - b0[0], b1[1] - b0[1]];
    let den = r[0] * s[1] - r[1] * s[0];
    if den.abs() < 1e-9 {
        return None;
    }
    let q = [b0[0] - a0[0], b0[1] - a0[1]];
    let t = (q[0] * s[1] - q[1] * s[0]) / den;
    let u = (q[0] * r[1] - q[1] * r[0]) / den;
    (t > 1e-4 && t < 1.0 - 1e-4 && u > 1e-4 && u < 1.0 - 1e-4).then_some((t, u))
}

type Xing = (u32, u32, f32, u32, u32, f32, f32);

/// A road that ends in the map (nothing carries it on) comes down to the street there, where that
/// costs no crossing its headroom and no building or other road is in the way: at `GRADE`, or as steep as
/// `LAND_GRADE` where it is short. What stays up is a viaduct cut off at the edge of the map over
/// streets it crosses: it keeps its closing wall.
#[allow(clippy::too_many_arguments)]
fn land_loose_ends(m: &MapData, ways: &[Way], wpts: &[Vec<(P2, u32)>], adj: &[Vec<(u32, f32)>], deg: &[u8], xs: &[Xing], xnode: &[u32], sgrid: &FastMap<(i32, i32), Vec<(u32, u32)>>, h: &mut [f32], track_y: impl Fn(&Xing) -> f32) {
    // (as the other ends are counted: a path on the end is carried down by it)
    let mut ends: Vec<(f32, u32, bool)> = Vec::new();
    for (wi, l) in wpts.iter().enumerate() {
        if ways[wi].tunnel || l.len() < 2 {
            continue;
        }
        for &(_, n) in [&l[0], &l[l.len() - 1]] {
            if deg[n as usize] == 1 && h[n as usize] > 0.02 {
                ends.push((h[n as usize], n, ways[wi].kind == road::SERVICE));
            }
        }
    }
    if ends.is_empty() {
        return;
    }
    ends.sort_by(|a, b| a.0.total_cmp(&b.0).then(a.1.cmp(&b.1)));
    // the upper side of each crossing: how high it has to stay
    let mut need: FastMap<u32, Vec<(usize, u32)>> = FastMap::default();
    for xi in 0..xs.len() {
        for (a, b) in [(xi * 2, xi * 2 + 1), (xi * 2 + 1, xi * 2)] {
            if xnode[a] != u32::MAX {
                need.entry(xnode[a]).or_default().push((xi, xnode[b]));
            }
        }
    }
    let mut place: FastMap<u32, (P2, f32)> = FastMap::default();
    for (_, n, service) in ends {
        for g in [GRADE, LAND_GRADE[service as usize]] {
            let reach = h[n as usize] / g + 40.0;
            let d = distances(adj, std::iter::once((n, 0.0)), None, reach);
            let down: Vec<(u32, f32)> = d.iter().filter(|&(&k, &d)| h[k as usize] > g * d + 0.01).map(|(&k, &d)| (k, g * d)).collect();
            // still high at the end of what was looked at: not a fall to the street
            let headroom = down.iter().all(|&(k, v)| {
                need.get(&k).map_or(true, |l| {
                    l.iter().all(|&(xi, o)| {
                        let other = if o == u32::MAX { track_y(&xs[xi]) } else { h[o as usize] };
                        let was = h[k as usize];
                        // (the lower one of the two only gains)
                        was < other || v - other >= xs[xi].6 - 0.05 || v >= was - 0.05
                    })
                })
            });
            if !headroom {
                if std::env::var_os("KTA_DEBUG_ENDS").is_some() {
                    eprintln!("loose end node {n} h {:.1} grade {g}: a crossing", h[n as usize]);
                }
                continue;
            }
            if place.is_empty() {
                for (wi, l) in wpts.iter().enumerate() {
                    for &(p, k) in l {
                        if h[k as usize] > 0.02 {
                            place.insert(k, (p, ways[wi].half));
                        }
                    }
                }
            }
            let spots: Vec<(P2, f32)> = down.iter().filter(|&&(k, v)| v < CLEAR_ROAD && h[k as usize] - v > 1.0).filter_map(|&(k, _)| place.get(&k).copied()).collect();
            let (lo, hi) = spots.iter().fold(([f32::MAX; 2], [f32::MIN; 2]), |a, s| ([a.0[0].min(s.0[0]), a.0[1].min(s.0[1])], [a.1[0].max(s.0[0]), a.1[1].max(s.0[1])]));
            let hit = m.buildings.iter().filter(|b| b.pts.len() >= 3 && b.pts.iter().any(|p| p[0] > lo[0] - 60.0 && p[0] < hi[0] + 60.0 && p[1] > lo[1] - 60.0 && p[1] < hi[1] + 60.0)).any(|b| {
                spots.iter().any(|&(p, half)| crate::geom::point_in_polygon(p, &b.pts) || (0..b.pts.len()).any(|i| dist2(closest_on_segment(p, b.pts[i], b.pts[(i + 1) % b.pts.len()]).0, p) < half * half))
            });
            if hit {
                if std::env::var_os("KTA_DEBUG_ENDS").is_some() {
                    eprintln!("loose end {:?} h {:.1}: a building", place.get(&n).map(|q| q.0), h[n as usize]);
                }
                break; // (a steeper one lands on the same ground)
            }
            // Roads beside or under it all along (they cross nowhere): not onto them, nor under.
            let now: FastMap<u32, f32> = down.iter().copied().collect();
            let blocked = down.iter().any(|&(k, v)| {
                let (Some(&(p, half)), was) = (place.get(&k), h[k as usize]) else { return false };
                let c = cell(p);
                (-1..=1).any(|dz| {
                    (-1..=1).any(|dx| {
                        sgrid.get(&(c.0 + dx, c.1 + dz)).into_iter().flatten().any(|&(wj, sj)| {
                            let o = &ways[wj as usize];
                            let (q, _) = closest_on_segment(p, o.pts[sj as usize], o.pts[sj as usize + 1]);
                            if dist2(q, p).sqrt() > half + o.half - 0.5 || wpts[wj as usize].iter().any(|e| e.1 == k) {
                                return false;
                            }
                            // its height there, before and after
                            let y = |f: &dyn Fn(u32) -> f32| {
                                let (mut best, mut y) = (f32::MAX, 0.0);
                                for e in wpts[wj as usize].windows(2) {
                                    let (c, t) = closest_on_segment(p, e[0].0, e[1].0);
                                    let d = dist2(c, p);
                                    if d < best {
                                        best = d;
                                        y = f(e[0].1) + (f(e[1].1) - f(e[0].1)) * t;
                                    }
                                }
                                y
                            };
                            let (y0, y1) = (y(&|n| h[n as usize]), y(&|n| now.get(&n).copied().unwrap_or(h[n as usize])));
                            let near = |a: f32, b: f32| (a - b).abs() > 1.0 && (a - b).abs() < CLEAR_ROAD - 1.3;
                            // (also: what was over it is not to come out under it)
                            near(v, y1) && !near(was, y0) || (was - y0 > 1.0 && v - y1 < -1.0)
                        })
                    })
                })
            });
            if std::env::var_os("KTA_DEBUG_ENDS").is_some() {
                eprintln!("loose end {:?} h {:.1} grade {g}: {}", place.get(&n).map(|q| q.0), h[n as usize], if blocked { "a road in the way" } else { "down" });
            }
            if blocked {
                continue;
            }
            for (k, v) in down {
                h[k as usize] = v;
            }
            break;
        }
    }
}

impl Levels {
    pub fn new(m: &MapData) -> Levels {
        let nr = m.roads.len();
        let mut ways: Vec<Way> = Vec::with_capacity(nr + m.tunnels.len());
        for (i, r) in m.roads.iter().enumerate() {
            let e = m.ext(i);
            ways.push(Way { pts: &r.pts, half: r.width * 0.5, layer: e.layer as i32, flags: e.flags, tunnel: false, kind: r.kind & !ONEWAY });
        }
        for t in &m.tunnels {
            ways.push(Way { pts: &t.pts, half: t.width * 0.5, layer: (t.layer as i32).min(-1), flags: 0, tunnel: true, kind: t.kind & !ONEWAY });
        }
        for (i, e) in crate::riverdeck::untagged(m) {
            (ways[i].flags, ways[i].layer) = (e.flags, e.layer as i32);
        }
        let car = |w: &Way| !matches!(w.kind, road::FOOTWAY | road::PEDESTRIAN | road::BUS) && w.pts.len() >= 2;
        let mut lv = Levels { prof: (0..ways.len()).map(|_| None).collect(), nr, deck: vec![false; ways.len()], sky: vec![false; ways.len()], land: m.land.clone(), half: ways.iter().map(|w| w.half).collect(), ..Default::default() };
        if m.tracks.is_empty() && !ways.iter().any(|w| w.tunnel || w.flags & ext::BRIDGE != 0) {
            return lv;
        }

        // Crossings without a shared node: (way a, seg, t), (way b or track !0, seg, t), clearance.
        let mut sgrid: FastMap<(i32, i32), Vec<(u32, u32)>> = FastMap::default();
        for (wi, w) in ways.iter().enumerate() {
            if !car(w) {
                continue;
            }
            for (si, s) in w.pts.windows(2).enumerate() {
                let (k0, k1) = (cell([s[0][0].min(s[1][0]), s[0][1].min(s[1][1])]), cell([s[0][0].max(s[1][0]), s[0][1].max(s[1][1])]));
                if (k1.0 - k0.0 + 1) * (k1.1 - k0.1 + 1) > 2000 {
                    continue;
                }
                for z in k0.1..=k1.1 {
                    for x in k0.0..=k1.0 {
                        sgrid.entry((x, z)).or_default().push((wi as u32, si as u32));
                    }
                }
            }
        }
        // (a, seg a, t a, b, seg b, t b, needed headroom); b >= ways.len() is track b - ways.len()
        let mut xs: Vec<(u32, u32, f32, u32, u32, f32, f32)> = Vec::new();
        let track_layer = |t: &crate::data::Way| if t.flags & track::BRIDGE != 0 { (t.layer as i32).max(1) } else { t.layer as i32 };
        let mut seen = std::collections::HashSet::new();
        let mut cand: Vec<(u32, u32)> = Vec::new();
        for (wi, w) in ways.iter().enumerate() {
            if !car(w) {
                continue;
            }
            for (si, s) in w.pts.windows(2).enumerate() {
                let (k0, k1) = (cell([s[0][0].min(s[1][0]), s[0][1].min(s[1][1])]), cell([s[0][0].max(s[1][0]), s[0][1].max(s[1][1])]));
                if (k1.0 - k0.0 + 1) * (k1.1 - k0.1 + 1) > 2000 {
                    continue;
                }
                cand.clear();
                for z in k0.1..=k1.1 {
                    for x in k0.0..=k1.0 {
                        if let Some(l) = sgrid.get(&(x, z)) {
                            cand.extend(l.iter().copied().filter(|&(wj, _)| wj as usize > wi));
                        }
                    }
                }
                cand.sort_unstable();
                cand.dedup();
                for &(wj, sj) in &cand {
                    let o = &ways[wj as usize];
                    if o.layer == w.layer {
                        continue;
                    }
                    let (b0, b1) = (o.pts[sj as usize], o.pts[sj as usize + 1]);
                    if let Some((t, u)) = seg_cross(s[0], s[1], b0, b1) {
                        if seen.insert((wi as u32, si as u32, wj, sj)) {
                            xs.push((wi as u32, si as u32, t, wj, sj, u, CLEAR_ROAD));
                        }
                    }
                }
            }
        }
        // roads over and under the railway (level crossings are at the same layer)
        for (ti, t) in m.tracks.iter().enumerate() {
            let tl = track_layer(t);
            for (sj, s) in t.pts.windows(2).enumerate() {
                let (k0, k1) = (cell([s[0][0].min(s[1][0]), s[0][1].min(s[1][1])]), cell([s[0][0].max(s[1][0]), s[0][1].max(s[1][1])]));
                if (k1.0 - k0.0 + 1) * (k1.1 - k0.1 + 1) > 2000 {
                    continue;
                }
                cand.clear();
                for z in k0.1..=k1.1 {
                    for x in k0.0..=k1.0 {
                        if let Some(l) = sgrid.get(&(x, z)) {
                            cand.extend_from_slice(l);
                        }
                    }
                }
                cand.sort_unstable();
                cand.dedup();
                for &(wi, si) in &cand {
                    let w = &ways[wi as usize];
                    if w.layer == tl || w.flags & ext::RIVER != 0 {
                        continue;
                    }
                    let (a0, a1) = (w.pts[si as usize], w.pts[si as usize + 1]);
                    if let Some((tt, u)) = seg_cross(a0, a1, s[0], s[1]) {
                        xs.push((wi, si as u32, tt, (ways.len() + ti) as u32, sj as u32, u, if w.layer > tl { CLEAR_RAIL } else { CLEAR_ROAD }));
                    }
                }
            }
        }
        lv.stats[2] = xs.len();
        // the footways over the tunnels and their ramps: way, its segment, how far along that
        let mut feet: Vec<(u32, u32, f32)> = Vec::new();
        let mut footed: std::collections::HashSet<(i32, i32)> = Default::default();
        {
            let span = |a: P2, b: P2| {
                let (k0, k1) = (cell([a[0].min(b[0]), a[1].min(b[1])]), cell([a[0].max(b[0]), a[1].max(b[1])]));
                (k0.0..=k1.0).flat_map(move |x| (k0.1..=k1.1).map(move |z| (x, z)))
            };
            let mut under: FastMap<(i32, i32), Vec<(u32, u32)>> = FastMap::default();
            // (what may be a ramp: anything that comes near a tunnel's end)
            let far = |p: P2| ((p[0] / underpass::REACH).floor() as i32, (p[1] / underpass::REACH).floor() as i32);
            let ends: std::collections::HashSet<(i32, i32)> = ways
                .iter()
                .filter(|w| w.tunnel && car(w))
                .flat_map(|w| [w.pts[0], w.pts[w.pts.len() - 1]])
                .flat_map(|p| (-1..=1).flat_map(move |i| (-1..=1).map(move |j| (far(p).0 + i, far(p).1 + j))))
                .collect();
            for (wi, w) in ways.iter().enumerate().filter(|(_, w)| car(w) && (w.tunnel || w.flags & (ext::BRIDGE | ext::RIVER) == 0 && w.pts.iter().any(|&p| ends.contains(&far(p))))) {
                for (si, s) in w.pts.windows(2).enumerate() {
                    span(s[0], s[1]).for_each(|k| under.entry(k).or_default().push((wi as u32, si as u32)));
                }
            }
            for w in ways.iter().filter(|w| !w.tunnel && w.layer >= 0 && w.flags & ext::BRIDGE == 0 && matches!(w.kind, road::FOOTWAY | road::PEDESTRIAN)) {
                footed.extend(w.pts.iter().filter(|p| under.contains_key(&cell(**p))).map(|p| crate::data::vkey(*p)));
                for s in w.pts.windows(2) {
                    cand.clear();
                    span(s[0], s[1]).for_each(|k| cand.extend(under.get(&k).into_iter().flatten().copied()));
                    cand.sort_unstable();
                    cand.dedup();
                    for &(ti, si) in &cand {
                        let t = &ways[ti as usize].pts;
                        if let Some((u, _)) = seg_cross(t[si as usize], t[si as usize + 1], s[0], s[1]) {
                            feet.push((ti, si, u));
                        }
                    }
                }
            }
            feet.sort_by(|a, b| (a.0, a.1).cmp(&(b.0, b.1)).then(a.2.total_cmp(&b.2)));
            // (two that cross at one place)
            feet.dedup_by(|a, b| (a.0, a.1) == (b.0, b.1) && (a.2 - b.2) * dist2(ways[a.0 as usize].pts[a.1 as usize], ways[a.0 as usize].pts[a.1 as usize + 1]).sqrt() < 0.5);
        }

        // The graph: every vertex (shared positions are one node), the crossing points (a node per
        // way: they are at different heights) and points every 12 m along bridges and tunnels.
        let key = crate::data::vkey;
        let mut node_of_key: FastMap<(i32, i32), u32> = FastMap::default();
        let mut adj: Vec<Vec<(u32, f32)>> = Vec::new();
        let mut deg: Vec<u8> = Vec::new();
        let mut capable: Vec<bool> = Vec::new();
        // per way: (point, node) in order
        let mut wpts: Vec<Vec<(P2, u32)>> = vec![Vec::new(); ways.len()];
        // inserted crossing points per way: (seg, t, slot in xs, a or b)
        let mut ins: Vec<Vec<(u32, f32, usize)>> = vec![Vec::new(); ways.len()];
        for (xi, x) in xs.iter().enumerate() {
            ins[x.0 as usize].push((x.1, x.2, xi * 2));
            if (x.3 as usize) < ways.len() {
                ins[x.3 as usize].push((x.4, x.5, xi * 2 + 1));
            }
        }
        for (fi, f) in feet.iter().enumerate() {
            ins[f.0 as usize].push((f.1, f.2, xs.len() * 2 + fi));
        }
        let mut xnode: Vec<u32> = vec![u32::MAX; xs.len() * 2 + feet.len()];
        let new_node = |adj: &mut Vec<Vec<(u32, f32)>>, deg: &mut Vec<u8>, capable: &mut Vec<bool>| {
            adj.push(Vec::new());
            deg.push(0);
            capable.push(false);
            (adj.len() - 1) as u32
        };
        for (wi, w) in ways.iter().enumerate() {
            if !car(w) {
                continue;
            }
            let structure = w.tunnel || w.flags & ext::BRIDGE != 0;
            let cap = !w.tunnel && w.flags & ext::BRIDGE == 0 && w.kind != road::LINK;
            ins[wi].sort_by(|a, b| (a.0, a.1).partial_cmp(&(b.0, b.1)).unwrap());
            let mut k = 0;
            let n = w.pts.len();
            let mut list: Vec<(P2, u32)> = Vec::new();
            for i in 0..n {
                let p = w.pts[i];
                let nd = *node_of_key.entry(key(p)).or_insert_with(|| new_node(&mut adj, &mut deg, &mut capable));
                deg[nd as usize] = deg[nd as usize].saturating_add(if i == 0 || i == n - 1 { 1 } else { 2 });
                capable[nd as usize] |= cap;
                list.push((p, nd));
                if i + 1 == n {
                    break;
                }
                let q = w.pts[i + 1];
                let len = dist2(p, q).sqrt();
                // points along this segment: crossings and (structures) every 12 m
                let mut along: Vec<(f32, Option<usize>)> = Vec::new();
                while k < ins[wi].len() && ins[wi][k].0 as usize == i {
                    along.push((ins[wi][k].1, Some(ins[wi][k].2)));
                    k += 1;
                }
                if structure && len > 12.0 {
                    let c = (len / 12.0).ceil() as usize;
                    for j in 1..c {
                        along.push((j as f32 / c as f32, None));
                    }
                }
                along.sort_by(|a, b| a.0.partial_cmp(&b.0).unwrap());
                for (t, slot) in along {
                    let nd = new_node(&mut adj, &mut deg, &mut capable);
                    if let Some(s) = slot {
                        xnode[s] = nd;
                    }
                    list.push(([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], nd));
                }
            }
            for e in list.windows(2) {
                let l = dist2(e[0].0, e[1].0).sqrt();
                if e[0].1 != e[1].1 {
                    adj[e[0].1 as usize].push((e[1].1, l));
                    adj[e[1].1 as usize].push((e[0].1, l));
                }
            }
            wpts[wi] = list;
        }
        // Pins: junctions with a street at grade; everything by the Han.
        let mut pin0: Vec<bool> = (0..adj.len()).map(|n| deg[n] >= 3 && capable[n]).collect();
        // Nodes that never sink: the river's main roads and whatever is in its parks (the small
        // streets and ramps by it over the parks' level may dip as any other), and the decks over something, a
        // road, a track or water. A deck over nothing (a stretch tagged with the bridge it carries
        // on from) goes down into the underpass at its end.
        let mut over = vec![false; ways.len()];
        for x in &xs {
            let l = if (x.3 as usize) < ways.len() { ways[x.3 as usize].layer } else { track_layer(&m.tracks[x.3 as usize - ways.len()]) };
            if ways[x.0 as usize].layer > l {
                over[x.0 as usize] = true;
            } else if (x.3 as usize) < ways.len() {
                over[x.3 as usize] = true;
            }
        }
        let wet = |p: P2| m.streams.as_ref().is_some_and(|c| c.ground(p, m.land.as_deref()).is_some());
        let park = |p: P2| m.land.as_ref().map_or(true, |l| l.at(p[0], p[1]) < crate::riverdeck::PARK);
        let mut hard: Vec<bool> = vec![false; adj.len()];
        for (wi, w) in ways.iter().enumerate() {
            if w.flags & ext::RIVER != 0 {
                for &(_, nd) in &wpts[wi] {
                    pin0[nd as usize] = true;
                }
            }
            if w.tunnel || w.flags & (ext::RIVER | ext::BRIDGE) == 0 {
                continue;
            }
            let deck = w.flags & ext::BRIDGE != 0 && (over[wi] || w.flags & ext::RIVER != 0 || wpts[wi].iter().any(|q| wet(q.0)));
            let main = matches!(w.kind, road::PRIMARY | road::SECONDARY | road::TERTIARY);
            for &(p, nd) in &wpts[wi] {
                hard[nd as usize] |= deck || w.flags & ext::RIVER != 0 && (main || park(p));
            }
        }
        // Targets of their own.
        let mut lift: FastMap<u32, f32> = FastMap::default();
        for (wi, w) in ways.iter().enumerate() {
            if !car(w) {
                continue;
            }
            if w.tunnel {
                continue;
            }
            if w.flags & ext::BRIDGE == 0 || w.flags & ext::RIVER != 0 {
                continue;
            }
            let len: f32 = w.pts.windows(2).map(|s| dist2(s[0], s[1]).sqrt()).sum();
            // (cut off by the edge of the map and over nothing: a bridge over a stream)
            let cut = [0, w.pts.len() - 1].iter().any(|&i| deg[node_of_key[&key(w.pts[i])] as usize] == 1);
            if w.layer < 2 && cut && ins[wi].is_empty() && w.flags & (ext::MOTORROAD | ext::RAMP) == 0 {
                continue;
            }
            if len >= LONG_BRIDGE || w.flags & (ext::MOTORROAD | ext::RAMP) != 0 || w.layer >= 2 {
                let t = DECK * w.layer.clamp(1, 3) as f32;
                for &(_, nd) in &wpts[wi] {
                    let e = lift.entry(nd).or_insert(0.0);
                    *e = e.max(t);
                }
            }
        }
        let mut dips: FastMap<u32, f32> = FastMap::default();
        let mut h: Vec<f32> = vec![0.0; adj.len()];
        let solve = |lift: &FastMap<u32, f32>, dips: &FastMap<u32, f32>, under: &Underpasses, h: &mut Vec<f32>| {
            h.iter_mut().for_each(|v| *v = 0.0);
            let l = spread_max(&adj, lift, &pin0, None, &[]);
            // (how far below `HIGH` over the street)
            let d = spread_max(&adj, &dips.iter().map(|(&n, &v)| (n, HIGH - v)).collect(), &pin0, Some(STREET_GRADE), &hard);
            let mut region: FastMap<u32, f32> = FastMap::default();
            for (&n, _) in l.iter().chain(d.iter().filter(|e| *e.1 > HIGH)) {
                region.insert(n, 0.0);
            }
            let d0 = distances(&adj, region.keys().filter(|&&n| pin0[n as usize]).map(|&n| (n, 0.0)), Some(&region), f32::MAX);
            for (&n, _) in region.iter() {
                let base = l.get(&n).copied().unwrap_or(0.0);
                let g0 = d0.get(&n).map_or(f32::MAX, |&x| GRADE * x);
                let up = g0.min(d.get(&n).map_or(f32::MAX, |&x| HIGH - x));
                let lo = -g0;
                h[n as usize] = base.max(lo).min(up);
            }
            for (&n, &y) in &under.y {
                let v = &mut h[n as usize];
                // (a deck a way climbs to beside it lifts nothing of the covered part)
                *v = if *v > 0.0 { v.min(under.room.get(&n).copied().unwrap_or(f32::MAX)) + y } else { v.min(y) };
            }
        };
        solve(&lift, &dips, &Underpasses::default(), &mut h);
        let stay: Vec<bool> = pin0.iter().zip(&hard).map(|(a, b)| *a || *b).collect();
        let mut on_foot: Vec<Foot> = feet.iter().enumerate().map(|(i, f)| Foot { node: xnode[xs.len() * 2 + i], tunnel: ways[f.0 as usize].tunnel }).collect();
        for w in ways.iter().filter(|w| car(w) && w.flags & ext::BRIDGE == 0) {
            on_foot.extend(w.pts.iter().filter(|p| footed.contains(&key(**p))).map(|p| Foot { node: node_of_key[&key(*p)], tunnel: w.tunnel }));
        }
        let under = Underpasses::new(&Site { m, ways: &ways, wpts: &wpts, adj: &adj, pin: &stay, lift: &h, xs: &xs, xnode: &xnode, feet: &on_foot });

        let height_at = |slot: usize, x: &(u32, u32, f32, u32, u32, f32, f32), h: &Vec<f32>| -> f32 {
            let b = slot % 2 == 1;
            if b && x.3 as usize >= ways.len() {
                return track_height(&m.tracks[x.3 as usize - ways.len()]);
            }
            let nd = xnode[slot];
            if nd == u32::MAX {
                0.0
            } else {
                h[nd as usize]
            }
        };
        let layer_of = |wi: u32| -> i32 {
            if (wi as usize) < ways.len() {
                ways[wi as usize].layer
            } else {
                track_layer(&m.tracks[wi as usize - ways.len()])
            }
        };
        // (in the riverside parks: the bridge gets its height over the land below, crate::riverdeck)
        let under_bridge = |x: &(u32, u32, f32, u32, u32, f32, f32), upper: u32| -> bool {
            let w = &ways[x.0 as usize];
            let (a, b) = (w.pts[x.1 as usize], w.pts[x.1 as usize + 1]);
            (upper as usize) < nr && crate::riverdeck::crosses(ways[upper as usize].flags) && m.land.as_ref().is_some_and(|l| l.at(a[0] + (b[0] - a[0]) * x.2, a[1] + (b[1] - a[1]) * x.2) < crate::riverdeck::PARK)
        };
        for round in 0..5 {
            solve(&lift, &dips, &under, &mut h);
            let mut short = 0;
            for (xi, x) in xs.iter().enumerate().filter(|(xi, _)| !under.skip.contains(xi)) {
                let (la, lb) = (layer_of(x.0), layer_of(x.3));
                let (ua, ub) = if la > lb { (xi * 2, xi * 2 + 1) } else { (xi * 2 + 1, xi * 2) };
                let (hu, hl) = (height_at(ua, x, &h), height_at(ub, x, &h));
                if hu - hl >= x.6 - 0.05 {
                    continue;
                }
                let upper_way = if ua % 2 == 0 { x.0 } else { x.3 };
                // (what is under a river bridge in a park: examples/riverdecks has its headroom)
                if !under_bridge(x, upper_way) {
                    short += 1;
                }
                let lower_way = if ub % 2 == 0 { x.0 } else { x.3 };
                // (an underpass is as deep as it can be; only a bridge is raised over it)
                let dig = under.dig.contains(&xi);
                if !dig && under.y.contains_key(&xnode[ub]) && ((upper_way as usize) >= ways.len() || ways[upper_way as usize].flags & ext::BRIDGE == 0) {
                    continue;
                }
                if round < 2 && !dig {
                    // raise the upper road (not a track, not a river deck)
                    if (upper_way as usize) < ways.len() && ways[upper_way as usize].flags & ext::RIVER == 0 && xnode[ua] != u32::MAX {
                        let e = lift.entry(xnode[ua]).or_insert(0.0);
                        *e = e.max(hl + x.6);
                    }
                } else if (lower_way as usize) < ways.len() && xnode[ub] != u32::MAX && (dig || !under.y.contains_key(&xnode[ub])) && !hard[xnode[ub] as usize] && !under_bridge(x, upper_way) {
                    let e = dips.entry(xnode[ub]).or_insert(0.0);
                    *e = e.min(hu - x.6);
                }
            }
            lv.stats[3] = short;
            if short == 0 {
                break;
            }
        }
        land_loose_ends(m, &ways, &wpts, &adj, &deg, &xs, &xnode, &sgrid, &mut h, |x| if x.3 as usize >= ways.len() { track_height(&m.tracks[x.3 as usize - ways.len()]) } else { 0.0 });
        // (an underpass laid out as one comes up to them by itself)
        let own = |n: u32| under.y.get(&n).copied().unwrap_or(0.0);
        // Decks and riverside roads never go below the ground; whatever sinks next to them (a
        // tunnel mouth, an underpass) climbs back to them at GRADE.
        {
            let mut region: FastMap<u32, f32> = FastMap::default();
            for (n, &v) in h.iter().enumerate() {
                if v < 0.0 {
                    region.insert(n as u32, 0.0);
                }
            }
            let seeds: Vec<(u32, f32)> = (0..h.len()).filter(|&n| hard[n] && h[n] < 0.0).map(|n| (n as u32, 0.0)).collect();
            if !seeds.is_empty() {
                let d = distances(&adj, seeds.into_iter(), Some(&region), -2.0 * TUNNEL / GRADE);
                for (&n, &dd) in &d {
                    let v = &mut h[n as usize];
                    *v = v.max((-GRADE * dd).min(own(n)));
                }
            }
        }
        // A dip beside one of them that is too deep for the way there comes up on a tunnel's slope.
        {
            let region: FastMap<u32, f32> = h.iter().enumerate().filter(|e| *e.1 < 0.0).map(|(n, _)| (n as u32, 0.0)).collect();
            let seeds: Vec<(u32, f32)> = region.keys().flat_map(|&n| adj[n as usize].iter().filter(|e| hard[e.0 as usize] && h[e.0 as usize] > -0.02).map(move |e| (n, e.1))).collect();
            for (&n, &dd) in &distances(&adj, seeds.into_iter(), Some(&region), -2.0 * TUNNEL / TUNNEL_DIVE) {
                h[n as usize] = h[n as usize].max((-TUNNEL_DIVE * dd).min(own(n)));
            }
        }
        // Profiles of the ways off the ground, and the query grid.
        // crossing points: their heights hold the clearances, the smoothing keeps them exact
        let crossing: std::collections::HashSet<u32> = xnode[..xs.len() * 2].iter().copied().filter(|&n| n != u32::MAX).collect();
        // Ways that share a node are smoothed one by one; `node_y` is the one height they all take
        // there (the mean of what the ways running through it came to, else of those ending).
        let mut smooth: Vec<Smooth> = Vec::new();
        for (wi, list) in wpts.into_iter().enumerate() {
            if list.is_empty() {
                continue;
            }
            let hs: Vec<f32> = list.iter().map(|&(_, nd)| h[nd as usize]).collect();
            let (mx, mn) = hs.iter().fold((0.0f32, 0.0f32), |a, &v| (a.0.max(v), a.1.min(v)));
            if mx < 0.02 && mn > -0.02 {
                continue;
            }
            if mx >= 0.02 {
                lv.stats[0] += 1;
            }
            if mn <= -0.02 {
                lv.stats[1] += 1;
            }
            let pts: Vec<P2> = list.iter().map(|q| q.0).collect();
            let must: Vec<bool> = list.iter().map(|&(_, nd)| crossing.contains(&nd)).collect();
            let (p, g, at) = smooth_profile(&pts, &hs, &must);
            let nodes = list.iter().zip(at).map(|(q, i)| (i, q.1)).collect();
            smooth.push(Smooth { wi, p, g, nodes });
        }
        let mut node_y: FastMap<u32, (f32, f32, bool)> = FastMap::default();
        for w in &smooth {
            for &(i, nd) in &w.nodes {
                if deg[nd as usize] < 2 {
                    continue;
                }
                let through = i != 0 && i + 1 != w.p.len();
                let e = node_y.entry(nd).or_insert((0.0, 0.0, through));
                if through && !e.2 {
                    *e = (0.0, 0.0, true);
                }
                if through == e.2 {
                    e.0 += w.g[i];
                    e.1 += 1.0;
                }
            }
        }
        // a node some way at grade also uses is at the ground
        let mut laid: FastMap<u32, f32> = FastMap::default();
        // the points of the paths on the river's bridges
        let mut up_paths: FastMap<(i32, i32), f32> = FastMap::default();
        let node_h = |nd: u32| -> Option<f32> {
            if h[nd as usize].abs() < 0.02 {
                return Some(0.0);
            }
            node_y.get(&nd).map(|e| e.0 / e.1)
        };
        for w in &mut smooth {
            let fix: Vec<(usize, f32)> = w
                .nodes
                .iter()
                .filter_map(|&(i, nd)| if crossing.contains(&nd) { Some((i, w.g[i])) } else if deg[nd as usize] >= 3 || (i == 0 || i + 1 == w.p.len()) && deg[nd as usize] >= 2 { Some((i, node_h(nd)?)) } else { None })
                .collect();
            let mut f2 = fix;
            f2.dedup_by_key(|q| q.0);
            hold(&w.p, &mut w.g, &f2);
            // (an underpass has its own curves: laid out as they are where nothing else moves it)
            if w.nodes.iter().all(|q| (h[q.1 as usize] - under.y.get(&q.1).copied().unwrap_or(0.0)).abs() < 0.05) {
                let mut s = 0.0;
                for i in 0..w.p.len() {
                    if i > 0 {
                        s += dist2(w.p[i - 1], w.p[i]).sqrt();
                    }
                    if let Some(y) = under.height(w.wi as u32, s) {
                        w.g[i] = y;
                    }
                }
            }
        }
        if let Some(land) = &m.land {
            lay_over_land(&mut smooth, land, &crossing);
            for w in &smooth {
                for &(i, nd) in &w.nodes {
                    laid.insert(nd, w.g[i]);
                }
            }
            // The bridges across the Han: at 0 so far, now at their own height over the park.
            let lines: Vec<crate::riverdeck::Line> = ways.iter().enumerate().filter(|(_, w)| !w.tunnel).map(|(wi, w)| crate::riverdeck::Line { wi, pts: w.pts, half: w.half, kind: w.kind, flags: w.flags }).collect();
            let meets = |s: u32| xnode[s as usize] == u32::MAX || h[xnode[s as usize] as usize].abs() < 0.3;
            let cross: Vec<crate::riverdeck::Cross> = xs
                .iter()
                .enumerate()
                .filter(|(i, x)| (x.0 as usize) < nr && (x.3 as usize) < nr && meets(*i as u32 * 2) && meets(*i as u32 * 2 + 1))
                .map(|(_, x)| (x.0 as usize, x.1 as usize, x.2, x.3 as usize, x.4 as usize, x.5))
                .collect();
            let mut crossed: Vec<(usize, usize, f32, bool, usize)> = Vec::new();
            for x in &xs {
                let over = layer_of(x.0) > layer_of(x.3);
                crossed.push((x.0 as usize, x.1 as usize, x.2, over, x.3 as usize));
                crossed.push((x.3 as usize, x.4 as usize, x.5, !over, x.0 as usize));
            }
            crossed.retain(|c| c.0 < nr);
            let node = |k: (i32, i32)| node_of_key.get(&k).map(|&n| laid.get(&n).copied().unwrap_or(h[n as usize]));
            let of_way: FastMap<usize, usize> = smooth.iter().enumerate().map(|(i, w)| (w.wi, i)).collect();
            let on = |wi: usize, p: P2| -> f32 {
                let Some(w) = of_way.get(&wi).map(|&i| &smooth[i]) else { return 0.0 };
                let mut best = (f32::MAX, 0.0);
                for (i, s) in w.p.windows(2).enumerate() {
                    let (c, t) = closest_on_segment(p, s[0], s[1]);
                    let d = dist2(c, p);
                    if d < best.0 {
                        best = (d, w.g[i] + (w.g[i + 1] - w.g[i]) * t);
                    }
                }
                best.1
            };
            let decks = crate::riverdeck::lay(&lines, &cross, land, &crate::riverdeck::Before { node: &node, on: &on, crossed: &crossed });
            // An underpass dug under a bridge that now stands high enough above the street anyway is
            // filled in again.
            let mut spare = dips.clone();
            {
                let of: FastMap<usize, usize> = decks.iter().enumerate().map(|(i, d)| (d.wi, i)).collect();
                for (xi, x) in xs.iter().enumerate() {
                    let (up, slot) = if layer_of(x.0) > layer_of(x.3) { (x.0, xi * 2 + 1) } else { (x.3, xi * 2) };
                    if (up as usize) >= nr || (x.0 as usize) >= nr || !car(&ways[up as usize]) || !dips.contains_key(&xnode[slot]) {
                        continue;
                    }
                    let Some(d) = of.get(&(up as usize)).map(|&i| &decks[i]) else { continue };
                    let (w, i) = (&ways[x.0 as usize], x.1 as usize);
                    let c = [w.pts[i][0] + (w.pts[i + 1][0] - w.pts[i][0]) * x.2, w.pts[i][1] + (w.pts[i + 1][1] - w.pts[i][1]) * x.2];
                    if d.p.iter().zip(&d.y).min_by(|a, b| dist2(*a.0, c).total_cmp(&dist2(*b.0, c))).is_some_and(|(_, &y)| y >= x.6) {
                        spare.remove(&xnode[slot]);
                    }
                }
            }
            if spare.len() < dips.len() {
                let (mut was, mut now) = (h.clone(), h.clone());
                solve(&lift, &dips, &under, &mut was);
                solve(&lift, &spare, &under, &mut now);
                // Every street it reaches moves by what the two smoothed profiles differ, and the
                // ways that meet there meet at one height (on a deck: at the deck's).
                let moved = |n: u32| (was[n as usize] - now[n as usize]).abs() > 0.02;
                let on_deck: FastMap<u32, f32> = decks.iter().flat_map(|d| d.own.iter().filter_map(|&i| Some((*node_of_key.get(&crate::data::vkey(d.p[i]))?, d.y[i])))).collect();
                for w in smooth.iter_mut().filter(|w| w.nodes.iter().any(|q| moved(q.1))) {
                    let pts: Vec<P2> = w.nodes.iter().map(|q| w.p[q.0]).collect();
                    let must: Vec<bool> = w.nodes.iter().map(|q| crossing.contains(&q.1)).collect();
                    let of = |h: &[f32]| smooth_profile(&pts, &w.nodes.iter().map(|q| h[q.1 as usize]).collect::<Vec<_>>(), &must).1;
                    let (a, b) = (of(&was), of(&now));
                    if a.len() != w.g.len() {
                        continue;
                    }
                    let fix: Vec<(usize, f32)> = w
                        .nodes
                        .iter()
                        .filter(|q| crossing.contains(&q.1) || deg[q.1 as usize] >= 3 || q.0 == 0 || q.0 + 1 == w.p.len())
                        .map(|&(i, n)| {
                            let y = if now[n as usize].abs() < 0.02 { 0.0 } else { w.g[i] + now[n as usize] - was[n as usize] };
                            (i, if moved(n) { on_deck.get(&n).copied().unwrap_or(y) } else { w.g[i] })
                        })
                        .collect();
                    for (i, g) in w.g.iter_mut().enumerate() {
                        *g = if b[i].abs() < 0.02 && *g < 0.02 { 0.0 } else { *g + b[i] - a[i] };
                    }
                    let mut fix = fix;
                    fix.dedup_by_key(|q| q.0);
                    hold(&w.p, &mut w.g, &fix);
                    for &(i, n) in &w.nodes {
                        laid.insert(n, w.g[i]);
                    }
                    if w.g.iter().all(|g| g.abs() < 0.02) {
                        w.g.iter_mut().for_each(|g| *g = 0.0);
                        lv.stats[1] -= 1;
                    }
                }
            }
            for d in decks {
                // (its pavements are part of the deck: someone on them is up there too)
                let w = &ways[d.wi];
                if crate::riverdeck::crosses(w.flags) || !car(w) {
                    lv.half[d.wi] += crate::kerb::pavement_width(w.kind);
                    lv.deck[d.wi] = true;
                }
                for &i in &d.own {
                    let k = crate::data::vkey(d.p[i]);
                    if let Some(&n) = node_of_key.get(&k) {
                        laid.insert(n, d.y[i]);
                    } else {
                        up_paths.insert(k, d.y[i]);
                    }
                }
                let new = Smooth { wi: d.wi, p: d.p, g: d.y, nodes: Vec::new() };
                match of_way.get(&d.wi) {
                    Some(&i) => smooth[i] = new,
                    None => {
                        lv.stats[0] += 1;
                        smooth.push(new);
                    }
                }
            }
        }
        // Paths that meet a road off the ground climb or go down to it (the solver leaves them out:
        // they never pin a road). From each node they share with one, back to the street at
        // `PATH_GRADE`, or on steps where that does not fit before the next road they meet or cross
        // (or would be a long trench). Where not even steps fit the path stays on the ground.
        let path = |w: &Way| matches!(w.kind, road::FOOTWAY | road::PEDESTRIAN) && !w.tunnel && w.pts.len() >= 2;
        // the sunk roads by the paths' points on them: how deep, half of the widest, all covered
        let mut sunk: FastMap<(i32, i32), (f32, f32, bool)> = FastMap::default();
        for w in ways.iter().filter(|w| car(w)) {
            for p in w.pts {
                let k = key(*p);
                let Some(&n) = node_of_key.get(&k) else { continue };
                let y = laid.get(&n).copied().unwrap_or(h[n as usize]);
                if y < -0.3 {
                    let e = sunk.entry(k).or_insert((y, 0.0, true));
                    *e = (e.0.max(y), e.1.max(w.half), e.2 && w.tunnel && y < -cover(w.half));
                }
            }
        }
        // (a path that ends down there goes down to it)
        let mut arms: FastMap<(i32, i32), u32> = FastMap::default();
        for w in ways.iter().filter(|w| path(w)) {
            for (i, p) in w.pts.iter().enumerate() {
                *arms.entry(key(*p)).or_default() += if i == 0 || i + 1 == w.pts.len() { 1 } else { 2 };
            }
        }
        let over = |k: &(i32, i32)| arms.get(k).is_some_and(|&n| n > 1) && sunk.get(k).is_some_and(|q| q.0 < FOOT_SLAB);
        let known = |k: (i32, i32)| -> Option<f32> { if over(&k) { return Some(0.0) } up_paths.get(&k).copied().or_else(|| node_of_key.get(&k).map(|&n| laid.get(&n).copied().or_else(|| node_h(n)).unwrap_or(h[n as usize]))) };
        let mut pid: FastMap<(i32, i32), u32> = FastMap::default();
        let mut padj: Vec<Vec<(u32, f32)>> = Vec::new();
        let mut pat: Vec<P2> = Vec::new();
        let mut pknown: Vec<Option<f32>> = Vec::new();
        if let Some(land) = &m.land {
            for i in 0..nr {
                if let Some((p, g)) = crate::skywalk::profile(m, i, land) {
                    lv.sky[i] = true;
                    lv.stats[0] += 1;
                    smooth.push(Smooth { wi: i, p, g, nodes: Vec::new() });
                }
            }
        }
        let paths: Vec<usize> = (0..ways.len()).filter(|&i| path(&ways[i]) && !lv.deck[i] && !lv.sky[i]).collect();
        for &wi in &paths {
            let w = &ways[wi];
            let mut last: Option<(u32, P2)> = None;
            for &p in w.pts {
                let n = *pid.entry(key(p)).or_insert_with(|| {
                    padj.push(Vec::new());
                    pat.push(p);
                    pknown.push(known(key(p)));
                    (padj.len() - 1) as u32
                });
                if let Some((l, q)) = last {
                    if l != n {
                        let d = dist2(p, q).sqrt();
                        padj[l as usize].push((n, d));
                        padj[n as usize].push((l, d));
                    }
                }
                last = Some((n, p));
            }
        }
        // Where the piece of path a -> b first comes onto a carriageway at the street (m from a).
        let onto_street = |a: P2, b: P2| -> Option<f32> {
            let mut first: Option<f32> = None;
            let l = dist2(a, b).sqrt();
            let (k0, k1) = (cell([a[0].min(b[0]), a[1].min(b[1])]), cell([a[0].max(b[0]), a[1].max(b[1])]));
            for z in k0.1..=k1.1 {
                for x in k0.0..=k1.0 {
                    for &(wj, sj) in sgrid.get(&(x, z)).into_iter().flatten() {
                        let o = &ways[wj as usize];
                        let (c, d) = (o.pts[sj as usize], o.pts[sj as usize + 1]);
                        let street = |p: P2| node_of_key.get(&key(p)).map_or(true, |&n| h[n as usize].abs() < 0.3);
                        if o.tunnel || !street(c) || !street(d) {
                            continue;
                        }
                        if let Some((t, _)) = seg_cross(a, b, c, d) {
                            let at = (t * l - o.half).max(0.0);
                            first = Some(first.map_or(at, |f| f.min(at)));
                        }
                    }
                }
            }
            first
        };
        // height, and how steeply the path leaves it
        let mut py: Vec<(f32, f32)>;
        // (a path that came up with a bridge and ends where the next one has no room to climb to it
        // comes down to that one instead)
        let mut falls: FastMap<(i32, i32), P2> = FastMap::default();
        loop {
        let before = falls.len();
        py = pknown.iter().map(|k| (k.unwrap_or(0.0), PATH_GRADE)).collect();
        for (src, k) in pknown.iter().enumerate() {
            let Some(v) = k.filter(|v| v.abs() > 0.05) else { continue };
            // the path nodes within the reach of a ramp, not past another road's node
            let reach = v.abs() / PATH_GRADE;
            let mut got: FastMap<u32, f32> = FastMap::default();
            let mut q = BinaryHeap::new();
            q.push(Item(0.0, src as u32));
            let mut slope: f32 = if v < -STAIR_FROM { STAIR_GRADE } else { PATH_GRADE };
            while let Some(Item(nd, n)) = q.pop() {
                if got.contains_key(&n) {
                    continue;
                }
                got.insert(n, -nd);
                if n as usize != src {
                    // as high as a road there is, or a dead end on the street
                    let there = pknown[n as usize].or((padj[n as usize].len() == 1).then_some(0.0));
                    if let Some(t) = there {
                        let left = v.abs() - (t * v.signum()).max(0.0);
                        if left > 0.05 {
                            slope = slope.max(left / (-nd).max(0.1));
                        }
                        continue;
                    }
                }
                for &(o, l) in &padj[n as usize] {
                    if !got.contains_key(&o) && -nd < reach {
                        if v < 0.0 {
                            if let Some(at) = onto_street(pat[n as usize], pat[o as usize]) {
                                slope = slope.max(-v / (at - nd).max(0.1));
                            }
                        }
                        q.push(Item(nd - l, o));
                    }
                }
            }
            if slope > STAIR_MAX {
                // too short even for steps: the difference stays, unless it is a step's height
                if v > 0.3 && up_paths.contains_key(&key(pat[src])) {
                    falls.insert(key(pat[src]), pat[src]);
                }
                py[src] = if v.abs() < 0.3 { (v, slope) } else { (0.0, PATH_GRADE) };
                continue;
            }
            py[src].1 = slope;
            for (n, d) in got {
                if pknown[n as usize].is_none() {
                    let y = (v.abs() - slope * d).max(0.0) * v.signum();
                    if y.abs() > py[n as usize].0.abs() {
                        py[n as usize] = (y, slope);
                    }
                }
            }
        }
        if falls.len() == before {
            break;
        }
        for (n, p) in pat.iter().enumerate() {
            if falls.contains_key(&key(*p)) {
                pknown[n] = Some(0.0);
            }
        }
        }
        for w in &mut smooth {
            if car(&ways[w.wi]) {
                continue;
            }
            for p in ways[w.wi].pts.iter().filter(|p| falls.contains_key(&key(**p))) {
                for (q, g) in w.p.iter().zip(w.g.iter_mut()) {
                    *g = g.min(STAIR_GRADE * dist2(*p, *q).sqrt());
                }
            }
        }
        for &wi in &paths {
            let w = &ways[wi];
            let hs: Vec<(f32, f32)> = w.pts.iter().map(|&p| py[pid[&key(p)] as usize]).collect();
            if hs.iter().all(|v| v.0.abs() < 0.05) {
                continue;
            }
            // Straight falls that reach the ground between two vertices get a point there; between
            // two raised ones the path runs across (a pavement on a deck), between two sunk ones it
            // comes up to the street if it is long enough.
            let (mut p2, mut h2) = (vec![w.pts[0]], vec![hs[0].0]);
            for i in 1..hs.len() {
                let (a, b, l) = (w.pts[i - 1], w.pts[i], dist2(w.pts[i - 1], w.pts[i]).sqrt());
                let ((ha, sa), (hb, sb)) = (hs[i - 1], hs[i]);
                // (across a sunk road it stays level with it as far as its edge)
                let pad = |p: P2, y: f32| if y < -0.3 { sunk.get(&key(p)).map_or(0.0, |q| (q.1 + 0.6).min(l * 0.45)) } else { 0.0 };
                let (da, db) = (pad(a, ha), pad(b, hb));
                let at = |f: f32| [a[0] + (b[0] - a[0]) * f / l, a[1] + (b[1] - a[1]) * f / l];
                if da > 0.0 {
                    p2.push(at(da));
                    h2.push(ha);
                }
                if !(ha > 0.02 && hb > 0.02) && l > 0.5 {
                    let (fa, fb) = (da + ha.abs() / sa, l - db - hb.abs() / sb);
                    if fa <= fb {
                        for f in [fa, fb] {
                            if f > 0.25 && f < l - 0.25 {
                                let t = f / l;
                                p2.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
                                h2.push(0.0);
                            }
                        }
                    }
                }
                if db > 0.0 {
                    p2.push(at(l - db));
                    h2.push(hb);
                }
                p2.push(b);
                h2.push(hb);
            }
            if h2.iter().any(|&y| y > 0.02) {
                lv.stats[0] += 1;
            }
            if h2.iter().any(|&y| y < -0.02) {
                lv.stats[1] += 1;
            }
            smooth.push(Smooth { wi, p: p2, g: h2, nodes: Vec::new() });
        }
        // The tunnels keep clear of the streams' beds.
        if let Some(c) = &m.streams {
            for w in smooth.iter_mut().filter(|w| w.wi >= nr) {
                under_streams(&w.p, &mut w.g, c, m.land.as_deref());
            }
        }
        if let Some(land) = &m.land {
            through_hills(&mut smooth, nr, &lv.half, land);
        }
        part_tunnels(&mut smooth, nr, &lv.half);
        // ends only one way has (of any kind)
        let mut uses: FastMap<(i32, i32), u32> = FastMap::default();
        for w in &ways {
            for p in w.pts {
                *uses.entry(key(*p)).or_default() += 1;
            }
        }
        for Smooth { wi, p: pts, g: hs, .. } in smooth {
            if hs.iter().all(|&y| y == 0.0) {
                continue;
            }
            // (the bridges reach from bank to bank; the map's edge cuts some)
            if wi < nr && (car(&ways[wi]) || lv.sky[wi]) {
                for (e, i) in [(0u8, 0usize), (1, pts.len() - 1)] {
                    if hs[i] > 0.02 && uses.get(&key(pts[i])) == Some(&1) {
                        lv.loose.insert((wi as u32, e));
                    }
                }
            }
            let half = lv.half[wi];
            for (si, s) in pts.windows(2).enumerate() {
                let (k0, k1) = (cell([s[0][0].min(s[1][0]) - half, s[0][1].min(s[1][1]) - half]), cell([s[0][0].max(s[1][0]) + half, s[0][1].max(s[1][1]) + half]));
                for z in k0.1..=k1.1 {
                    for x in k0.0..=k1.0 {
                        lv.grid.entry((x, z)).or_default().push((wi as u32, si as u32));
                    }
                }
            }
            lv.prof[wi] = Some((pts, hs));
        }
        // a tunnel that is no underpass is a piece of street, if it leads anywhere
        for &t in under.flat.iter().filter(|&&t| lv.prof[t as usize].is_none()).collect::<Vec<_>>() {
            let l = ways[t as usize].pts;
            if [l[0], l[l.len() - 1]].iter().all(|p| deg[node_of_key[&key(*p)] as usize] > 1) {
                lv.prof[t as usize] = Some((l.to_vec(), vec![0.0; l.len()]));
            }
        }
        lv.under = under.stats;
        // the footways that go straight over an open cutting: as far each way as a sunk road lies there
        let open = |p: P2| -> bool {
            lv.grid.get(&cell(p)).into_iter().flatten().any(|&(wi, si)| {
                let w = &ways[wi as usize];
                let Some((pts, hs)) = &lv.prof[wi as usize] else { return false };
                if !car(w) {
                    return false;
                }
                let (c, t) = closest_on_segment(p, pts[si as usize], pts[si as usize + 1]);
                let y = hs[si as usize] + (hs[si as usize + 1] - hs[si as usize]) * t;
                y < -0.3 && !(w.tunnel && y < -cover(w.half)) && dist2(c, p).sqrt() < w.half + WALL_OUT + 0.7
            })
        };
        let mut slabs = Vec::new();
        for &wi in &paths {
            let l = ways[wi].pts;
            for i in (0..l.len()).filter(|&i| over(&key(l[i])) && !sunk[&key(l[i])].2) {
                let mut ends: Vec<P2> = Vec::new();
                for j in [i.wrapping_sub(1), i + 1] {
                    let mut e = l[i];
                    if j < l.len() {
                        let d = dist2(l[i], l[j]).sqrt().max(1e-3);
                        let mut f = 0.0;
                        while f < d && open(e) {
                            f = (f + 0.25).min(d);
                            e = [l[i][0] + (l[j][0] - l[i][0]) * f / d, l[i][1] + (l[j][1] - l[i][1]) * f / d];
                        }
                    }
                    if dist2(e, l[i]) > 0.25 {
                        slabs.push((l[i], e, ways[wi].half.max(1.2) + 0.25));
                        ends.push(e);
                    }
                }
                // (one straight slab where it goes straight on)
                if let [a, b] = ends[..] {
                    if dist2(closest_on_segment(l[i], a, b).0, l[i]) < 0.04 {
                        let w = slabs.pop().unwrap().2;
                        slabs.pop();
                        slabs.push((a, b, w));
                    }
                }
            }
        }
        lv.slabs = slabs;
        lv
    }

    /// The profile of way `wi` (road index, or `nr` + tunnel index), None at grade.
    pub fn profile(&self, wi: usize) -> Option<(&[P2], &[f32])> {
        self.prof.get(wi).and_then(|p| p.as_ref()).map(|(a, b)| (a.as_slice(), b.as_slice()))
    }

    /// Height of way `wi` where it passes closest to `p` (0 at grade).
    pub fn height_on(&self, wi: usize, p: P2) -> f32 {
        let Some((pts, hs)) = self.profile(wi) else { return 0.0 };
        let mut best = (f32::MAX, 0.0);
        for (i, s) in pts.windows(2).enumerate() {
            let (c, t) = closest_on_segment(p, s[0], s[1]);
            let d = dist2(c, p);
            if d < best.0 {
                let h = hs[i] + (hs[i + 1] - hs[i]) * t;
                best = (d, h + self.lean(wi, c, p, h));
            }
        }
        best.1
    }

    /// The raised or sunk carriageway under `p` whose surface is nearest `y` (within `tol`):
    /// (surface height, way). Roads at grade are not listed.
    pub fn surface(&self, p: P2, y: f32, tol: f32) -> Option<(f32, u32)> {
        let l = self.grid.get(&cell(p))?;
        let mut best: Option<(f32, u32, f32)> = None;
        for &(wi, si) in l {
            let (pts, hs) = self.profile(wi as usize).unwrap();
            let (a, b) = (pts[si as usize], pts[si as usize + 1]);
            let (c, t) = closest_on_segment(p, a, b);
            let half = self.half[wi as usize];
            if dist2(c, p) > half * half {
                continue;
            }
            // (past the end of this piece, on the next one of the same way: on a steep hill the
            // piece behind would hold whoever goes down it at its own height)
            let next = if t <= 0.0 { (si as usize).checked_sub(1) } else if t >= 1.0 { Some(si as usize + 1) } else { None };
            if next.is_some_and(|n| n + 1 < pts.len() && dist2(closest_on_segment(p, pts[n], pts[n + 1]).0, p) < dist2(c, p)) {
                continue;
            }
            let hh = hs[si as usize] + (hs[si as usize + 1] - hs[si as usize]) * t;
            let hh = hh + self.lean(wi as usize, c, p, hh);
            if (hh - y).abs() > tol {
                continue;
            }
            // Where two ways' widths overlap (a ramp leaving the road beside it, the two halves of
            // a dual carriageway) the one whose middle is nearer is the one under the wheels or
            // feet; the height still counts, so a deck stacked over another is not taken for it.
            // (beyond the end of its way a road is what is there only where nothing else goes on)
            let past = t <= 0.0 && si == 0 || t >= 1.0 && si as usize + 2 == pts.len();
            let score = dist2(c, p).sqrt() / half.max(1.0) + (hh - y).abs() * 0.5 + if past { dist2(c, p).sqrt().min(2.0) } else { 0.0 };
            if best.map_or(true, |b| score < b.2) {
                best = Some((hh, wi, score));
            }
        }
        best.map(|b| (b.0, b.1))
    }

    /// Height of the river bridge over `p`, pavements included (the highest).
    pub fn deck_at(&self, p: P2) -> Option<f32> {
        let mut best: Option<f32> = None;
        for &(wi, si) in self.grid.get(&cell(p))? {
            if !self.deck[wi as usize] {
                continue;
            }
            let (pts, hs) = self.profile(wi as usize).unwrap();
            let (c, t) = closest_on_segment(p, pts[si as usize], pts[si as usize + 1]);
            let r = self.half[wi as usize] + WALL_OUT;
            if dist2(c, p) <= r * r {
                let h = hs[si as usize] + (hs[si as usize + 1] - hs[si as usize]) * t;
                let h = h + self.lean(wi as usize, c, p, h);
                best = Some(best.map_or(h, |b| b.max(h)));
            }
        }
        best
    }

    /// Ways off the ground within `r` of `p` (debug).
    pub fn near(&self, p: P2) -> Vec<u32> {
        let mut v: Vec<u32> = self.grid.get(&cell(p)).map(|l| l.iter().map(|q| q.0).collect()).unwrap_or_default();
        v.sort_unstable();
        v.dedup();
        v
    }

    /// Flat list for the renderer: per way off the ground: way, half width, n, then x, y, z.
    pub fn flatten(&self) -> Vec<f32> {
        let mut o = Vec::new();
        for (wi, p) in self.prof.iter().enumerate() {
            if let Some((pts, hs)) = p {
                o.extend_from_slice(&[wi as f32, self.half[wi], pts.len() as f32]);
                for (q, h) in pts.iter().zip(hs) {
                    o.extend_from_slice(&[q[0], *h, q[1]]);
                }
            }
        }
        o
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::data::{Road, RoadExt};

    fn flat(kind: u8, w: f32, pts: Vec<P2>) -> Road {
        Road { pts, kind, width: w, name: 0 }
    }

    #[test]
    fn a_door_opens_the_wall_it_stands_in_and_no_other() {
        let wall = |z: f32, y: f32| Wall { way: 1, side: 1.0, pts: (0..11).map(|i| [i as f32 * 2.0, z]).collect(), ys: vec![y; 11], end: false };
        // (the far side of the road, and a deck over it, keep theirs)
        let out = Levels::doors(vec![wall(0.0, -5.0), wall(-14.0, -5.0), wall(0.0, 3.0)], &[([9.0, 0.3], [0.0, -1.0], 1.8, -5.0)]);
        assert_eq!(out.len(), 4);
        assert!((out[0].pts.last().unwrap()[0] - 7.2).abs() < 1e-3 && (out[1].pts[0][0] - 10.8).abs() < 1e-3, "{:?}", out);
        assert!(out[..2].iter().all(|w| w.pts.len() == w.ys.len() && w.pts.len() > 1));
        assert_eq!((out[2].pts.len(), out[3].pts.len()), (11, 11));
    }

    #[test]
    fn overpass_climbs_over_the_street_and_meets_the_ground_at_its_junctions() {
        let mut m = MapData::default();
        // an east-west street, a north-south flyover crossing it without a node, joined to the
        // ground at both ends by streets at grade
        m.roads.push(flat(road::PRIMARY, 20.0, vec![[-300.0, 0.0], [300.0, 0.0]]));
        m.roads.push(flat(road::PRIMARY, 16.0, vec![[0.0, -400.0], [0.0, -150.0]]));
        m.roads.push(flat(road::PRIMARY, 16.0, vec![[0.0, -150.0], [0.0, 150.0]]));
        m.roads.push(flat(road::PRIMARY, 16.0, vec![[0.0, 150.0], [0.0, 400.0]]));
        m.roads.push(flat(road::SECONDARY, 10.0, vec![[-200.0, -400.0], [0.0, -400.0], [200.0, -400.0]]));
        m.roads.push(flat(road::SECONDARY, 10.0, vec![[-200.0, 400.0], [0.0, 400.0], [200.0, 400.0]]));
        m.road_ext = vec![RoadExt::default(); 6];
        for e in &mut m.road_ext {
            e.flags = ext::KNOWN;
        }
        m.road_ext[2] = RoadExt { flags: ext::KNOWN | ext::BRIDGE, layer: 1, lanes: 4, edge: 0 };
        let lv = Levels::new(&m);
        assert!(lv.stats[3] == 0, "crossings short of headroom: {:?}", lv.stats);
        let deck = lv.height_on(2, [0.0, 0.0]);
        assert!(deck >= CLEAR_ROAD - 0.1, "deck {deck}");
        assert!(lv.height_on(0, [0.0, 0.0]).abs() < 0.01, "the street stays at grade");
        // the junctions at both ends stay at grade and the ramps are no steeper than GRADE
        assert!(lv.height_on(1, [0.0, -400.0]).abs() < 0.01);
        assert!(lv.height_on(3, [0.0, 400.0]).abs() < 0.01);
        // (the eased foot of a ramp is a little steeper for a short way: GRADE x 1.3 at most)
        let (pts, hs) = lv.profile(2).unwrap();
        let mut grades = vec![];
        for i in 1..pts.len() {
            let d = dist2(pts[i - 1], pts[i]).sqrt();
            assert!((hs[i] - hs[i - 1]).abs() <= GRADE * 1.3 * d + 1e-3);
            grades.push((hs[i] - hs[i - 1]) / d.max(1e-3));
        }
        // no corners: the grade changes by little from one point to the next (2.5 m apart)
        for w in grades.windows(2) {
            assert!((w[1] - w[0]).abs() < 0.012, "grade jumps {} -> {}", w[0], w[1]);
        }
        // a car on the deck finds it; one on the street below does not
        assert!(lv.surface([2.0, 0.0], deck, 1.0).is_some_and(|s| s.1 == 2));
        assert!(lv.surface([2.0, 30.0], 0.0, 0.5).is_none() || lv.surface([2.0, 30.0], 0.0, 0.5).unwrap().0 < 0.5);
    }

    #[test]
    fn a_deck_the_map_cuts_off_comes_down_and_a_path_meets_a_dip() {
        let mut m = MapData::default();
        // a street, a flyover over it whose far end is where the map ends
        m.roads.push(flat(road::PRIMARY, 20.0, vec![[-300.0, 0.0], [300.0, 0.0]]));
        m.roads.push(flat(road::SECONDARY, 10.0, vec![[-200.0, -250.0], [0.0, -250.0], [200.0, -250.0]]));
        m.roads.push(flat(road::PRIMARY, 16.0, vec![[0.0, -250.0], [0.0, 300.0]]));
        // a street dipping under a railway, and a path that joins it down there
        m.roads.push(flat(road::SECONDARY, 10.0, vec![[2000.0, 0.0], [2200.0, 0.0], [2400.0, 0.0]]));
        m.roads.push(flat(road::FOOTWAY, 2.0, vec![[2200.0, 0.0], [2200.0, 60.0]]));
        m.road_ext = vec![RoadExt { flags: ext::KNOWN, layer: 0, lanes: 0, edge: 0 }; 5];
        m.road_ext[2] = RoadExt { flags: ext::KNOWN | ext::BRIDGE, layer: 1, lanes: 4, edge: 0 };
        m.tracks.push(crate::data::Way { pts: vec![[2210.0, -100.0], [2210.0, -20.0], [2210.0, 100.0]], kind: track::MAIN, n: 1, width: 3.0, layer: 1, flags: track::BRIDGE, name: 0 });
        let lv = Levels::new(&m);
        assert!(lv.height_on(2, [0.0, 0.0]) >= CLEAR_ROAD - 0.1);
        assert!(lv.height_on(2, [0.0, 300.0]).abs() < 0.3, "loose end {}", lv.height_on(2, [0.0, 300.0]));
        let (dip, path) = (lv.height_on(3, [2200.0, 0.0]), lv.height_on(4, [2200.0, 0.0]));
        assert!(dip < -2.0 && (dip - path).abs() < 0.1, "street {dip} path {path}");
        assert!(lv.height_on(4, [2200.0, 60.0]).abs() < 0.01);
    }

    #[test]
    fn a_dip_beside_a_junction_takes_its_streets_down_without_a_cliff() {
        let mut m = MapData::default();
        // a railway bridge 15 m from a junction of three streets
        m.roads.push(flat(road::SECONDARY, 10.0, vec![[-300.0, 0.0], [0.0, 0.0]]));
        m.roads.push(flat(road::SECONDARY, 10.0, vec![[0.0, 0.0], [300.0, 0.0]]));
        m.roads.push(flat(road::RESIDENTIAL, 6.0, vec![[0.0, 0.0], [0.0, 200.0]]));
        // and a ramp that ends on the street, up on a deck again within the dip's reach
        m.roads.push(flat(road::SECONDARY, 10.0, vec![[300.0, 0.0], [600.0, 0.0]]));
        m.road_ext = vec![RoadExt { flags: ext::KNOWN, layer: 0, lanes: 0, edge: 0 }; 4];
        m.road_ext[3] = RoadExt { flags: ext::KNOWN | ext::BRIDGE, layer: 2, lanes: 2, edge: 0 };
        for x in [15.0, 290.0] {
            m.tracks.push(crate::data::Way { pts: vec![[x, -100.0], [x, 100.0]], kind: track::MAIN, n: 1, width: 3.0, layer: 1, flags: track::BRIDGE, name: 0 });
        }
        let lv = Levels::new(&m);
        assert!(lv.height_on(2, [0.0, 0.0]) < -3.0, "the junction goes down: {}", lv.height_on(2, [0.0, 0.0]));
        assert!(lv.height_on(2, [0.0, 200.0]).abs() < 0.01 && lv.height_on(3, [450.0, 0.0]) > 3.0);
        for wi in 0..4 {
            let (p, h) = lv.profile(wi).unwrap();
            for i in 1..p.len() {
                let l = dist2(p[i], p[i - 1]).sqrt();
                assert!((h[i] - h[i - 1]).abs() < 0.2 * l + 0.05, "way {wi} at {:?}: {} -> {}", p[i], h[i - 1], h[i]);
            }
        }
    }
    #[test]
    fn an_underpass_goes_down_before_its_mouth_or_stays_on_the_street() {
        let mut m = MapData::default();
        // a street under a crossing one, tagged as a tunnel for the 40 m under it
        m.roads.push(flat(road::PRIMARY, 13.0, vec![[-200.0, 0.0], [-20.0, 0.0]]));
        m.roads.push(flat(road::PRIMARY, 13.0, vec![[20.0, 0.0], [200.0, 0.0]]));
        m.roads.push(flat(road::PRIMARY, 13.0, vec![[0.0, -200.0], [0.0, 200.0]]));
        // a footway over its way down, 4 m deep there, and one near its head
        m.roads.push(flat(road::FOOTWAY, 2.5, vec![[-60.0, -40.0], [-60.0, 0.0], [-60.0, 40.0]]));
        m.roads[0].pts = vec![[-200.0, 0.0], [-60.0, 0.0], [-20.0, 0.0]];
        // a few metres into a car park: no room for a way down
        m.roads.push(flat(road::SECONDARY, 10.0, vec![[1000.0, -100.0], [1000.0, 0.0], [1000.0, 100.0]]));
        m.road_ext = vec![RoadExt { flags: ext::KNOWN, layer: 0, lanes: 0, edge: 0 }; m.roads.len()];
        let tunnel = |pts: Vec<P2>, kind: u8, width: f32| crate::data::Way { pts, kind, n: 0, width, layer: -1, flags: 0, name: 0 };
        m.tunnels.push(tunnel(vec![[-20.0, 0.0], [20.0, 0.0]], road::PRIMARY, 13.0));
        m.tunnels.push(tunnel(vec![[1000.0, 0.0], [1008.0, 0.0]], road::SERVICE, 4.0));
        let lv = Levels::new(&m);
        assert_eq!(lv.under[..2], [1, 1]);
        assert!([-20.0, 0.0, 20.0].iter().all(|&x| lv.height_on(lv.nr, [x, 0.0]) < -5.3), "a lorry's height all along the covered part");
        assert!(lv.open_cuts(&m).runs.iter().all(|r| r.0 as usize != lv.nr) && lv.height_on(2, [0.0, 0.0]) == 0.0);
        assert!(lv.height_on(0, [-200.0, 0.0]).abs() < 0.01 && lv.height_on(0, [-60.0, 0.0]) < FOOT_SLAB);
        // the footway goes straight on, on a slab as long as the cutting is wide
        assert!(lv.height_on(3, [-60.0, 0.0]) == 0.0 && lv.slabs.len() == 1);
        let (a, b, _) = lv.slabs[0];
        assert!((13.9..20.0).contains(&dist2(a, b).sqrt()), "{a:?} {b:?}");
        assert!(lv.height_on(4, [1000.0, 0.0]) == 0.0);
    }

    #[test]
    fn a_tunnel_goes_through_the_hill_and_not_over_it() {
        let mut m = MapData::default();
        m.roads.push(flat(road::PRIMARY, 13.0, vec![[-700.0, 0.0], [-300.0, 0.0]]));
        m.roads.push(flat(road::PRIMARY, 13.0, vec![[300.0, 0.0], [700.0, 0.0]]));
        m.road_ext = vec![RoadExt { flags: ext::KNOWN, layer: 0, lanes: 0, edge: 0 }; 2];
        m.tunnels.push(crate::data::Way { pts: vec![[-300.0, 0.0], [300.0, 0.0]], kind: road::PRIMARY, n: 0, width: 13.0, layer: -1, flags: 0, name: 0 });
        let hill = |x: f32, z: f32| (80.0 - (x.hypot(z) - 60.0).max(0.0) * 0.4).max(0.0);
        let t = (0..121 * 121).map(|k| hill((k % 121) as f32 * 20.0 - 1200.0, (k / 121) as f32 * 20.0 - 1200.0)).collect();
        let land = std::sync::Arc::new(crate::terrain::Terrain::new(-1200.0, -1200.0, 20.0, 121, 121, t).unwrap());
        m.land = Some(land.clone());
        let lv = Levels::new(&m);
        let deep = land.deep();
        let (p, h) = lv.profile(lv.nr).unwrap();
        let y: Vec<f32> = p.iter().zip(h).map(|(p, &h)| h + land.warp(&deep, p[0], h, p[1])).collect();
        assert!(lv.height_on(lv.nr, [0.0, 0.0]) < -30.0);
        for i in 1..p.len() {
            assert!((y[i] - y[i - 1]).abs() < 0.07 * dist2(p[i], p[i - 1]).sqrt() + 0.05, "{:?}: {} -> {}", p[i], y[i - 1], y[i]);
        }
    }

    #[test]
    fn tunnels_that_cross_go_over_each_other() {
        let line = |a: P2, b: P2| (0..=80).map(|k| k as f32 / 80.0).map(|t| [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]).collect::<Vec<P2>>();
        let way = |wi, p: Vec<P2>, y: f32| Smooth { wi, g: vec![y; p.len()], p, nodes: Vec::new() };
        // two across each other two metres apart, and one that goes on from the end of the lower one
        let mut ways = [way(0, line([-200.0, 0.0], [200.0, 0.0]), -12.8), way(1, line([1.0, -200.0], [1.0, 200.0]), -15.0), way(2, line([1.0, 200.0], [300.0, 200.0]), -15.0)];
        part_tunnels(&mut ways, 0, &[4.5, 3.75, 3.75]);
        assert!(ways[0].g.iter().all(|&g| g == -12.8));
        let low = ways[1].g.iter().copied().fold(f32::MAX, f32::min);
        assert!((-18.9..-18.7).contains(&low), "{low}");
        assert!(ways[1].g.windows(2).all(|g| (g[1] - g[0]).abs() < GRADE * 5.0 + 0.01));
        assert!(ways[1].g[0] == -15.0 && ways[1].g[80] == ways[2].g[0]);
        // two side by side, half in each other, on one floor but at their mouths
        let mut ways = [way(0, line([0.0, 0.0], [400.0, 0.0]), -6.0), way(1, line([0.0, 5.0], [400.0, 5.0]), -4.9)];
        part_tunnels(&mut ways, 0, &[4.5, 4.5]);
        assert!(ways[0].g.iter().all(|&g| g == -6.0));
        assert!(ways[1].g[0] == -4.9 && ways[1].g[40] == -6.0 && ways[1].g[80] == -4.9);
    }

    #[test]
    fn a_street_under_a_rail_bridge_dips() {
        let mut m = MapData::default();
        m.roads.push(flat(road::SECONDARY, 10.0, vec![[-200.0, 0.0], [200.0, 0.0]]));
        m.road_ext = vec![RoadExt { flags: ext::KNOWN, layer: 0, lanes: 0, edge: 0 }];
        m.tracks.push(crate::data::Way { pts: vec![[0.0, -100.0], [0.0, 100.0]], kind: track::MAIN, n: 1, width: 3.0, layer: 1, flags: track::BRIDGE, name: 0 });
        // a short bridge over a stream
        m.roads.push(flat(road::RESIDENTIAL, 6.0, vec![[500.0, 0.0], [540.0, 0.0]]));
        m.road_ext.push(RoadExt { flags: ext::KNOWN | ext::BRIDGE, layer: 1, lanes: 0, edge: 0 });
        let lv = Levels::new(&m);
        assert!(lv.height_on(0, [0.0, 0.0]) <= -CLEAR_ROAD + 0.1, "{}", lv.height_on(0, [0.0, 0.0]));
        assert!(lv.height_on(1, [520.0, 0.0]).abs() < 0.01, "a short bridge over nothing stays at grade");
    }
}
