//! Surface and elevated railways (`MapData::tracks`, docs/implementation-plan.md 2026-12-10 (33)):
//! the rail level along each track, the fences and walls that keep people and cars off the track
//! bed, the piers of the viaducts, and the level crossings' orientation. Not the subway: its
//! tunnels are `MapData::rails` (crate::subway), and the river bridges are the river renderer's.
//!
//! Rules (the numbers are estimates; no survey of these structures was at hand):
//! - Rail level (on a flat map; crate::raillevel lays it over the land): the elevated metro (Line 2's viaducts, `track::SUBWAY` with `BRIDGE`) at
//!   `roadlevel::VIADUCT` (8 m, the height the road solver keeps clear under it); every other
//!   track at the ground. Where a viaduct runs on into track at grade, the grade down is at most
//!   `GRADE` (3.5 %), carried onto the track at grade as an embankment ramp.
//! - Track bed at grade: a fence each side (`FENCE`, a 1.8 m mesh fence; a 3 m noise wall
//!   where housing is within `HOUSING` of that side), broken wherever a road or a path meets the
//!   track (level crossings, underpasses) and between tracks side by side. Embankment ramps
//!   (`LOW`..`HIGH` over the ground) get retaining walls instead.
//! - Viaducts (`HIGH` and over): a pier every `PIER_STEP` on the centreline, left out where a
//!   road passes under.
//! - A track at grade over a road sunk under it rides a short deck (`deck` points).

use crate::data::{road, track, MapData, ONEWAY};
use crate::geom::{closest_on_segment, dist2, FastMap, P2};
use crate::roadlevel::VIADUCT;

pub const GRADE: f32 = 0.035;
/// Below: a fence at grade; from here to HIGH: an embankment ramp with retaining walls.
pub const LOW: f32 = 1.2;
pub const HIGH: f32 = 4.5;
pub const PIER_STEP: f32 = 25.0;
/// Fence offset from the track bed's edge (the walkway beside the ballast).
const FENCE_OUT: f32 = 1.0;
const HOUSING: f32 = 30.0;

pub mod fence {
    pub const MESH: u8 = 0;
    pub const NOISE: u8 = 1;
    pub const RETAIN: u8 = 2;
}

pub struct Fence {
    pub track: u32,
    pub side: i8,
    pub kind: u8,
    pub pts: Vec<P2>,
    pub ys: Vec<f32>,
}

/// Columns of a pier under an elevated station stand this far apart (m).
pub const STATION_COLS: f32 = 9.0;

#[derive(Clone, Copy)]
pub struct RailPier {
    pub p: P2,
    /// Unit direction of the track.
    pub dir: P2,
    /// Half the deck width.
    pub half: f32,
    /// Rail level.
    pub h: f32,
}

/// A road across track `track` from `s0` to `s1` m along it: at grade (`level`, a level
/// crossing: the bed comes down to the road) or sunk under it (the track rides a deck).
#[derive(Clone, Copy, Debug)]
pub struct Span {
    pub track: u32,
    pub s0: f32,
    pub s1: f32,
    pub level: bool,
}

#[derive(Default)]
pub struct Stats {
    pub elevated: f32,
    pub fence: f32,
    pub decks: usize,
    /// Solve time by part (ms): profile, track and road grids, housing, the tracks' walk.
    pub ms: [f32; 4],
}

pub struct Railway {
    /// Rail level over the ground per track point.
    pub ys: Vec<Vec<f32>>,
    /// Where a road crosses a track at grade or under it.
    pub spans: Vec<Span>,
    /// Per track point: another track alongside on the left (bit 0) or right (bit 1).
    pub beside: Vec<Vec<u8>>,
    pub fences: Vec<Fence>,
    pub piers: Vec<RailPier>,
    pub stats: Stats,
}

/// Milliseconds since `new` for the stats (0 in the browser build, which has no clock here).
struct Clock {
    #[cfg(not(target_arch = "wasm32"))]
    t: std::time::Instant,
}

impl Clock {
    fn new() -> Clock {
        Clock {
            #[cfg(not(target_arch = "wasm32"))]
            t: std::time::Instant::now(),
        }
    }
    fn ms(&self) -> f32 {
        #[cfg(not(target_arch = "wasm32"))]
        return self.t.elapsed().as_secs_f32() * 1e3;
        #[cfg(target_arch = "wasm32")]
        return 0.0;
    }
}

const GC: f32 = 16.0;

pub(crate) fn cell(p: P2) -> (i32, i32) {
    ((p[0] / GC).floor() as i32, (p[1] / GC).floor() as i32)
}

/// Segments of every road (paths included) on a 16 m grid, padded by the road's half width, in
/// the cells `near` holds (those along the tracks) only.
fn road_grid(m: &MapData, near: &FastMap<(i32, i32), ()>) -> FastMap<(i32, i32), Vec<(u32, u32)>> {
    let mut g: FastMap<(i32, i32), Vec<(u32, u32)>> = FastMap::default();
    for (ri, r) in m.roads.iter().enumerate() {
        let pad = r.width * 0.5 + 2.0;
        for (si, s) in r.pts.windows(2).enumerate() {
            let (k0, k1) = (cell([s[0][0].min(s[1][0]) - pad, s[0][1].min(s[1][1]) - pad]), cell([s[0][0].max(s[1][0]) + pad, s[0][1].max(s[1][1]) + pad]));
            if (k1.0 - k0.0 + 1) * (k1.1 - k0.1 + 1) > 4000 {
                continue;
            }
            for z in k0.1..=k1.1 {
                for x in k0.0..=k1.0 {
                    if near.contains_key(&(x, z)) {
                        g.entry((x, z)).or_default().push((ri as u32, si as u32));
                    }
                }
            }
        }
    }
    g
}

fn seg_grid(ways: &[Vec<P2>], pads: &[f32]) -> FastMap<(i32, i32), Vec<(u32, u32)>> {
    let mut g: FastMap<(i32, i32), Vec<(u32, u32)>> = FastMap::default();
    for (wi, pts) in ways.iter().enumerate() {
        let pad = pads[wi];
        for (si, s) in pts.windows(2).enumerate() {
            let (k0, k1) = (cell([s[0][0].min(s[1][0]) - pad, s[0][1].min(s[1][1]) - pad]), cell([s[0][0].max(s[1][0]) + pad, s[0][1].max(s[1][1]) + pad]));
            for z in k0.1..=k1.1 {
                for x in k0.0..=k1.0 {
                    g.entry((x, z)).or_default().push((wi as u32, si as u32));
                }
            }
        }
    }
    g
}

pub(crate) fn elevated(kind: u8, flags: u8) -> bool {
    kind == track::SUBWAY && flags & track::BRIDGE != 0
}

impl Railway {
    pub fn new(m: &MapData) -> Railway {
        let clock = Clock::new();
        let tracks: Vec<Vec<P2>> = m.tracks.iter().map(|t| t.pts.clone()).collect();
        let tgrid = seg_grid(&tracks, &m.tracks.iter().map(|t| t.width * 0.5 + 3.0).collect::<Vec<_>>());
        // the cells along the tracks (the bed and HOUSING beyond): only there are roads and
        // houses looked up
        let reach = (HOUSING / GC).ceil() as i32;
        let near: FastMap<(i32, i32), ()> = tgrid.keys().map(|k| (*k, ())).collect();
        // 64 m blocks along the tracks and one block round them (for the housing lookup)
        let mut blocks: FastMap<(i32, i32), ()> = FastMap::default();
        for k in tgrid.keys() {
            for dz in -1..=1 {
                for dx in -1..=1 {
                    blocks.insert(((k.0 >> 2) + dx, (k.1 >> 2) + dz), ());
                }
            }
        }
        let roads = road_grid(m, &near);
        let t_grids = clock.ms();
        // the levels on a flat map, laid over the land where there is one
        let ys = crate::raillevel::lay(m, Self::profile(m), &roads);
        let t_profile = clock.ms();
        // 16 m cells within about HOUSING of a housing footprint's corner
        let mut homes: FastMap<(i32, i32), ()> = FastMap::default();
        for b in &m.buildings {
            if crate::data::kind::housing(b.kind & 7) {
                for p in &b.pts {
                    let k = cell(*p);
                    if !blocks.contains_key(&(k.0 >> 2, k.1 >> 2)) {
                        continue;
                    }
                    for dz in -reach..=reach {
                        for dx in -reach..=reach {
                            homes.insert((k.0 + dx, k.1 + dz), ());
                        }
                    }
                }
            }
        }
        let mut stats = Stats::default();
        let t_homes = clock.ms();
        // A road (or a path) meeting the point: (it is there, it is sunk under the rails).
        let road_at = |p: P2, pad: f32| -> (bool, bool) {
            let mut found = (false, false);
            if let Some(l) = roads.get(&cell(p)) {
                for &(ri, si) in l {
                    let r = &m.roads[ri as usize];
                    let (c, _) = closest_on_segment(p, r.pts[si as usize], r.pts[si as usize + 1]);
                    let h = r.width * 0.5 + pad;
                    if dist2(c, p) < h * h {
                        found.0 = true;
                        if m.road_lift(ri as usize, c) < -2.0 {
                            found.1 = true;
                            break;
                        }
                    }
                }
            }
            found
        };
        let other_track = |own: usize, p: P2| -> bool {
            tgrid.get(&cell(p)).is_some_and(|l| {
                l.iter().any(|&(ti, si)| {
                    if ti as usize == own {
                        return false;
                    }
                    let t = &m.tracks[ti as usize];
                    let (c, _) = closest_on_segment(p, t.pts[si as usize], t.pts[si as usize + 1]);
                    let h = t.width * 0.5 + 1.5;
                    dist2(c, p) < h * h
                })
            })
        };
        // (platforms at ground level stand where the fence would)
        let stops = crate::surface_station::on_map(m);
        let near_xing = |p: P2| m.xings.iter().any(|x| (x.x - p[0]).abs() < 14.0 && (x.z - p[1]).abs() < 14.0);
        let housing_near = |p: P2| homes.contains_key(&cell(p));
        let mut spans = Vec::new();
        let mut fences = Vec::new();
        let mut piers = Vec::new();
        let mut beside = Vec::with_capacity(m.tracks.len());
        for (ti, t) in m.tracks.iter().enumerate() {
            let n = t.pts.len();
            let y = &ys[ti];
            let half = t.width * 0.5;
            // another track alongside, 4.5 m off to the left (bit 0) or right (bit 1): OSM maps
            // each track of a double line as its own way; the two share a bed or a deck
            let mut nb = vec![0u8; n];
            for k in 0..n {
                let (a, b) = (t.pts[k.saturating_sub(1)], t.pts[(k + 1).min(n - 1)]);
                let l = dist2(a, b).sqrt().max(1e-3);
                let nl = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l];
                for (bit, s) in [(1u8, 1.0f32), (2, -1.0)] {
                    let q = [t.pts[k][0] + nl[0] * s * (half + 3.0), t.pts[k][1] + nl[1] * s * (half + 3.0)];
                    if other_track(ti, q) {
                        nb[k] |= bit;
                    }
                }
            }
            beside.push(nb);
            // roads across the track at grade (level crossings) or sunk under it (a deck), metre
            // by metre along it
            let mut along = 0.0f32;
            let mut open: Option<(f32, bool)> = None;
            for k in 0..n.saturating_sub(1) {
                let (a, b) = (t.pts[k], t.pts[k + 1]);
                let l = dist2(a, b).sqrt();
                let steps = l.ceil().max(1.0) as usize;
                for s in 0..steps {
                    let u = s as f32 / steps as f32;
                    let c = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
                    let h = y[k] + (y[k + 1] - y[k]) * u;
                    let here = along + l * u;
                    let (on, sunk) = if h < LOW { road_at(c, 0.0) } else { (false, false) };
                    match (on, open) {
                        (true, None) => open = Some((here, sunk)),
                        (true, Some((s0, sk))) => open = Some((s0, sk || sunk)),
                        (false, Some((s0, sk))) => {
                            spans.push(Span { track: ti as u32, s0, s1: here, level: !sk });
                            stats.decks += sk as usize;
                            open = None;
                        }
                        _ => {}
                    }
                }
                along += l;
            }
            if let Some((s0, sk)) = open {
                spans.push(Span { track: ti as u32, s0, s1: along, level: !sk });
            }
            // fences (or retaining walls) each side, sampled every ~5 m
            for side in [1.0f32, -1.0] {
                let mut run: Vec<(P2, f32)> = Vec::new();
                let mut kind_run = u8::MAX;
                let flush = |run: &mut Vec<(P2, f32)>, kind: u8, fences: &mut Vec<Fence>, stats: &mut Stats| {
                    if run.len() >= 2 {
                        stats.fence += run.windows(2).map(|w| dist2(w[0].0, w[1].0).sqrt()).sum::<f32>();
                        fences.push(Fence { track: ti as u32, side: side as i8, kind, pts: run.iter().map(|q| q.0).collect(), ys: run.iter().map(|q| q.1).collect() });
                    }
                    run.clear();
                };
                for k in 0..n.saturating_sub(1) {
                    let (a, b) = (t.pts[k], t.pts[k + 1]);
                    let l = dist2(a, b).sqrt();
                    if l < 1e-3 {
                        continue;
                    }
                    let d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
                    let nrm = [d[1] * side, -d[0] * side];
                    let steps = (l / 5.0).ceil().max(1.0) as usize;
                    for s in 0..=steps {
                        if s == steps && k + 1 < n - 1 {
                            continue;
                        }
                        let u = s as f32 / steps as f32;
                        let c = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
                        let h = y[k] + (y[k + 1] - y[k]) * u;
                        let off = half + if h >= LOW { 0.3 } else { FENCE_OUT };
                        let q = [c[0] + nrm[0] * off, c[1] + nrm[1] * off];
                        let kind = if h >= LOW { fence::RETAIN } else if housing_near(q) { fence::NOISE } else { fence::MESH };
                        let ok = h < HIGH && !road_at(q, 1.5).0 && !road_at(c, 1.0).0 && !other_track(ti, q) && !near_xing(c) && !crate::surface_station::on_platform(&stops, q);
                        if !ok || (kind != kind_run && !run.is_empty()) {
                            // a kind change keeps the line joined: the new run starts where the old ended
                            let last = run.last().copied();
                            flush(&mut run, kind_run, &mut fences, &mut stats);
                            if ok {
                                if let Some(lp) = last {
                                    run.push(lp);
                                }
                            }
                        }
                        if ok {
                            run.push((q, if h >= LOW { h } else { 0.0 }));
                            kind_run = kind;
                        }
                    }
                }
                flush(&mut run, kind_run, &mut fences, &mut stats);
            }
            // piers under the viaduct
            let mut along = 0.0f32;
            let mut next = PIER_STEP * 0.5;
            for k in 0..n.saturating_sub(1) {
                let (a, b) = (t.pts[k], t.pts[k + 1]);
                let l = dist2(a, b).sqrt();
                if y[k] >= HIGH || y[k + 1] >= HIGH {
                    stats.elevated += l;
                }
                while next <= along + l && l > 1e-3 {
                    let u = (next - along) / l;
                    let c = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
                    let h = y[k] + (y[k + 1] - y[k]) * u;
                    if h >= HIGH && !road_at(c, 1.5).0 {
                        piers.push(RailPier { p: c, dir: [(b[0] - a[0]) / l, (b[1] - a[1]) / l], half, h });
                    }
                    next += PIER_STEP;
                }
                along += l;
            }
        }
        stats.ms = [t_profile - t_grids, t_grids, t_homes - t_profile, clock.ms() - t_homes];
        // one pier for the two tracks of a double line on its deck (a cap beam across both)
        let mut merged: Vec<RailPier> = Vec::new();
        for p in piers {
            if let Some(q) = merged.iter_mut().find(|q| dist2(q.p, p.p) < 7.5 * 7.5 && (q.h - p.h).abs() < 1.0) {
                let d = dist2(q.p, p.p).sqrt();
                q.p = [(q.p[0] + p.p[0]) * 0.5, (q.p[1] + p.p[1]) * 0.5];
                q.half = q.half.max(p.half) + d * 0.5;
                // (the two decks are level with each other: over the land between them, halfway)
                q.h = (q.h + p.h) * 0.5;
                continue;
            }
            merged.push(p);
        }
        // (under an elevated station the piers carry its concourse: crate::subway)
        let above = crate::subway::above_stations(m);
        for p in merged.iter_mut() {
            if let Some((h, half)) = crate::subway::above_pier(&above, p.p) {
                p.h = h;
                p.half = half;
            }
        }
        Railway { ys, beside, spans, fences, piers: merged, stats }
    }

    /// Rail level per track point: the viaducts high, the rest at the ground, joined by grades.
    fn profile(m: &MapData) -> Vec<Vec<f32>> {
        let key = |p: P2| ((p[0] * 2.0).round() as i32, (p[1] * 2.0).round() as i32);
        let mut base = Vec::with_capacity(m.tracks.len() + 1);
        let mut id = 0usize;
        let mut joins: FastMap<(i32, i32), Vec<usize>> = FastMap::default();
        for t in &m.tracks {
            base.push(id);
            for p in &t.pts {
                joins.entry(key(*p)).or_default().push(id);
                id += 1;
            }
        }
        base.push(id);
        let mut h = vec![0.0f32; id];
        let mut owner = vec![(0u32, 0u32); id];
        // (over an elevated station the rails run at its platform's level: crate::subway)
        let above = crate::subway::above_stations(m);
        for (ti, t) in m.tracks.iter().enumerate() {
            for k in 0..t.pts.len() {
                owner[base[ti] + k] = (ti as u32, k as u32);
                if elevated(t.kind, t.flags) {
                    h[base[ti] + k] = crate::subway::above_rail(&above, t.pts[k]).map_or(VIADUCT, |r| r.max(VIADUCT));
                }
            }
        }
        // max envelope: a point is at least its neighbour's level less the grade
        let mut heap: std::collections::BinaryHeap<(u32, usize)> = (0..id).filter(|&i| h[i] > 0.0).map(|i| ((h[i] * 1000.0) as u32, i)).collect();
        while let Some((hv, i)) = heap.pop() {
            if (h[i] * 1000.0) as u32 != hv {
                continue;
            }
            let (ti, k) = (owner[i].0 as usize, owner[i].1 as usize);
            let t = &m.tracks[ti];
            let mut nb: Vec<(usize, f32)> = Vec::new();
            if k > 0 {
                nb.push((i - 1, dist2(t.pts[k], t.pts[k - 1]).sqrt()));
            }
            if k + 1 < t.pts.len() {
                nb.push((i + 1, dist2(t.pts[k], t.pts[k + 1]).sqrt()));
            }
            if let Some(l) = joins.get(&key(t.pts[k])) {
                nb.extend(l.iter().filter(|&&j| j != i).map(|&j| (j, 0.0)));
            }
            for (j, d) in nb {
                let v = h[i] - GRADE * d;
                if v > h[j] + 1e-3 {
                    h[j] = v;
                    heap.push(((v * 1000.0) as u32, j));
                }
            }
        }
        m.tracks.iter().enumerate().map(|(ti, t)| h[base[ti]..base[ti] + t.pts.len()].to_vec()).collect()
    }

    /// Solid lines for the street grid: fences and walls as thin quads, piers as boxes.
    pub fn obstacles(&self) -> Vec<([P2; 4], f32)> {
        let mut out = Vec::new();
        for f in &self.fences {
            let (hw, ht) = match f.kind {
                fence::NOISE => (0.15, 3.0),
                fence::RETAIN => (0.3, 3.0),
                _ => (0.08, 1.8),
            };
            // one box per straight stretch, not per sample (fewer obstacles to grid at boot)
            for (a, e) in crate::geom::straight_runs(&f.pts, 0.1, 24.0) {
                if let Some(q) = crate::geom::seg_box(f.pts[a], f.pts[e], hw) {
                    out.push((q, ht));
                }
            }
        }
        for (i, p) in self.piers.iter().enumerate() {
            let (a, b) = (1.2f32, 1.0f32);
            let (d, n) = (p.dir, [p.dir[1], -p.dir[0]]);
            for c in self.columns_of(i) {
                let q = |s: f32, t: f32| [c[0] + d[0] * s * b + n[0] * t * a, c[1] + d[1] * s * b + n[1] * t * a];
                out.push(([q(-1.0, -1.0), q(1.0, -1.0), q(1.0, 1.0), q(-1.0, 1.0)], p.h));
            }
        }
        out
    }

    /// The columns of pier `i`: one under a double-track deck, two `STATION_COLS` apart under an
    /// elevated station (도림천 river plan 2002, sections NO.29+50 to 30+50 at 대림).
    fn columns_of(&self, i: usize) -> impl Iterator<Item = P2> + '_ {
        let p = &self.piers[i];
        let k: &'static [f32] = if p.half > 7.0 { &[-0.5, 0.5] } else { &[0.0] };
        k.iter().map(move |k| [p.p[0] + p.dir[1] * STATION_COLS * k, p.p[1] - p.dir[0] * STATION_COLS * k])
    }

    /// Every column of the viaducts' piers: its centre and the track's direction there.
    pub fn pier_columns(&self) -> Vec<(P2, P2)> {
        (0..self.piers.len()).flat_map(|i| self.columns_of(i).map(move |c| (c, self.piers[i].dir))).collect()
    }

    /// For the renderer: per track kind, n, width, flags, point count, span count, then x, rail
    /// level, z, beside (bits: a track alongside left 1, right 2) per point, then s0, s1, level
    /// (1) or deck (0) per span.
    pub fn flatten_tracks(&self, m: &MapData) -> Vec<f32> {
        let mut o = Vec::new();
        for (ti, t) in m.tracks.iter().enumerate() {
            let sp: Vec<&Span> = self.spans.iter().filter(|s| s.track as usize == ti).collect();
            o.extend_from_slice(&[t.kind as f32, t.n as f32, t.width, t.flags as f32, t.pts.len() as f32, sp.len() as f32]);
            for (k, p) in t.pts.iter().enumerate() {
                o.extend_from_slice(&[p[0], self.ys[ti][k], p[1], self.beside[ti][k] as f32]);
            }
            for s in sp {
                o.extend_from_slice(&[s.s0, s.s1, if s.level { 1.0 } else { 0.0 }]);
            }
        }
        o
    }

    /// Per fence: kind, side, point count, then x, y, z per point.
    pub fn flatten_fences(&self) -> Vec<f32> {
        let mut o = Vec::new();
        for f in &self.fences {
            o.extend_from_slice(&[f.kind as f32, f.side as f32, f.pts.len() as f32]);
            for (p, y) in f.pts.iter().zip(&f.ys) {
                o.extend_from_slice(&[p[0], *y, p[1]]);
            }
        }
        o
    }

    /// Per pier: x, z, dir x, dir z, half width, rail level.
    pub fn flatten_piers(&self) -> Vec<f32> {
        self.piers.iter().flat_map(|p| [p.p[0], p.p[1], p.dir[0], p.dir[1], p.half, p.h]).collect()
    }
}

/// Level crossings for the renderer: x, z, kind, the track's direction (x, z), the road's
/// direction (x, z) and half width (0 when no road is found within 12 m), and how far the
/// crossing's tracks reach from its centre, per crossing (9 floats).
pub fn crossings(m: &MapData) -> Vec<f32> {
    let mut o = Vec::new();
    // OSM puts a crossing node on every track: one crossing for nodes within 15 m of each other
    let mut groups: Vec<(P2, u32, u8)> = Vec::new();
    for x in &m.xings {
        if let Some(g) = groups.iter_mut().find(|g| g.2 == x.kind && dist2(g.0, [x.x, x.z]) < 15.0 * 15.0) {
            let n = g.1 as f32;
            g.0 = [(g.0[0] * n + x.x) / (n + 1.0), (g.0[1] * n + x.z) / (n + 1.0)];
            g.1 += 1;
        } else {
            groups.push(([x.x, x.z], 1, x.kind));
        }
    }
    for (p, _, kind) in groups {
        let x = crate::data::Xing { x: p[0], z: p[1], kind };
        // how far the group's tracks reach from its centre
        let reach = m.xings.iter().filter(|g| g.kind == kind && dist2([g.x, g.z], p) < 15.0 * 15.0).map(|g| dist2([g.x, g.z], p).sqrt()).fold(0.0f32, f32::max);
        let mut tdir = [1.0, 0.0];
        let mut best = f32::MAX;
        for t in &m.tracks {
            for s in t.pts.windows(2) {
                let (c, _) = closest_on_segment(p, s[0], s[1]);
                let d = dist2(c, p);
                if d < best {
                    best = d;
                    let l = dist2(s[0], s[1]).sqrt().max(1e-3);
                    tdir = [(s[1][0] - s[0][0]) / l, (s[1][1] - s[0][1]) / l];
                }
            }
        }
        let mut rdir = [0.0, 0.0];
        let mut half = 0.0;
        let mut rb = 144.0f32;
        for r in &m.roads {
            let foot = matches!(r.kind & !ONEWAY, road::FOOTWAY | road::PEDESTRIAN);
            if foot != (x.kind == crate::data::xing::FOOT) {
                continue;
            }
            for s in r.pts.windows(2) {
                let (c, _) = closest_on_segment(p, s[0], s[1]);
                let d = dist2(c, p);
                if d < rb {
                    rb = d;
                    let l = dist2(s[0], s[1]).sqrt().max(1e-3);
                    rdir = [(s[1][0] - s[0][0]) / l, (s[1][1] - s[0][1]) / l];
                    half = r.width * 0.5;
                }
            }
        }
        o.extend_from_slice(&[x.x, x.z, x.kind as f32, tdir[0], tdir[1], rdir[0], rdir[1], half, reach]);
    }
    o
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::data::{Road, Way, Xing};

    #[test]
    fn a_viaduct_ramps_down_onto_the_track_at_grade_and_fences_break_at_the_crossing() {
        let mut m = MapData::default();
        // a viaduct 0..200 joining track at grade 200..800, a road across the track at x = 600
        m.tracks.push(Way { pts: (0..=20).map(|i| [i as f32 * 10.0, 0.0]).collect(), kind: track::SUBWAY, n: 2, width: 7.0, layer: 1, flags: track::BRIDGE, name: 0 });
        m.tracks.push(Way { pts: (20..=80).map(|i| [i as f32 * 10.0, 0.0]).collect(), kind: track::SUBWAY, n: 2, width: 7.0, layer: 0, flags: 0, name: 0 });
        m.roads.push(Road { pts: vec![[600.0, -100.0], [600.0, 100.0]], kind: road::SECONDARY, width: 12.0, ..Default::default() });
        m.xings.push(Xing { x: 600.0, z: 0.0, kind: crate::data::xing::FULL });
        let rw = Railway::new(&m);
        assert!((rw.ys[0][10] - VIADUCT).abs() < 1e-3);
        // 8 m at 3.5 %: about 229 m of ramp
        assert!(rw.ys[1][10] > 4.0 && rw.ys[1][10] < 5.0, "{}", rw.ys[1][10]);
        assert!(rw.ys[1][40] < 1e-3);
        // piers where the rails are 4.5 m up or more (the ramp to about x = 300), and fences each
        // side broken at the road
        assert!(!rw.piers.is_empty() && rw.piers.iter().all(|p| p.p[0] < 305.0));
        let at = |x: f32| rw.fences.iter().any(|f| f.pts.windows(2).any(|w| (w[0][0] - x) * (w[1][0] - x) <= 0.0));
        assert!(at(500.0) && at(700.0) && !at(600.0));
        assert!(rw.fences.iter().any(|f| f.kind == fence::RETAIN));
        // the road at x = 600 is 400 m along the second track, 12 m wide
        assert!(rw.spans.iter().any(|s| s.level && s.track == 1 && (s.s0 - 394.0).abs() < 1.5 && (s.s1 - 406.0).abs() < 1.5), "{:?}", rw.spans);
        let x = crossings(&m);
        assert_eq!(x.len(), 9);
        assert!((x[3].abs() - 1.0).abs() < 1e-3 && (x[6].abs() - 1.0).abs() < 1e-3 && (x[7] - 6.0).abs() < 1e-3);
    }
}
