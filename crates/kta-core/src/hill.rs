//! Small steps on a hillside (the 1:1 pilot of 북아현동, web/public/data/<region>.hillside.json).
//!
//! The height field T (crate::terrain) is a 20 m grid: it makes the big slope of a hill, and the
//! screen bends to it, but the physics stay flat and nothing in T breaks: no retaining wall, no
//! house up on its own step, no stair. In a pilot zone this module adds the small steps, in the
//! physics and on the screen alike:
//!
//! - Terraces: every small house stands on a level platform (its yard, the footprint grown by a
//!   metre or so, never into a street's band nor another house). Its height H (absolute, the same
//!   frame as T) is the street at the house's front plus two or three doorsteps, kept between the
//!   lowest and the highest ground under it: downhill the platform stands on a retaining wall
//!   (축대) H - T high, uphill it meets the ground. The house is lifted by H (its pad) instead of
//!   the lowest T round its outline.
//! - Treads: along a steep lane (`walk_slope` and up) a stepped walkway runs beside the
//!   carriageway, a level tread every 15-18 cm of rise (the red stair walks of the hill lanes).
//! - Ramps and bumps: those lanes are paved in stone blocks and crossed by speed humps (drawn
//!   only, render/hillside.ts).
//!
//! Heights relative to the street the player and the pedestrians stand on are `top(p)`: the
//! highest platform or tread under p, H - T(p), never below 0. The client stands the player on
//! them as surfaces (web/src/play/climb.ts: a step up of 0.45 m is walked, a wall is climbed, an
//! edge is walked off and fallen from); the retaining walls higher than a step are solid in the
//! core (`pieces`, joined to the wall grid as thin boxes as tall as the wall there), so cars and
//! the player below are stopped, and the player standing on the platform passes them.

use crate::data::{grounds, road, MapData, ONEWAY};
use crate::geom::{self, FastMap, P2};
use crate::terrain::Terrain;

/// A step that is walked (web/src/play/climb.ts STEP): walls lower than this are not solid.
pub const STEP: f32 = 0.45;
/// Stair walk treads start this far from the lane's centre line: clear of a car in the lane plan's
/// lane of a 6 m two-way street (centre 1.39 m out, half width 0.93 m).
pub const TREAD_IN: f32 = 2.4;
/// Thickness of a retaining wall's collision box.
const WALL_T: f32 = 0.24;
/// Pieces a wall's collision is cut into along its edge (m).
const PIECE: f32 = 0.8;
const CELL: f32 = 16.0;

/// The zone and its rules (the "flat" of the json: x0, z0, x1, z1, seed, max house area (m²),
/// max house height (m), steepest lane slope without a stair walk, then records).
#[derive(Clone, Debug, Default)]
pub struct Spec {
    pub bbox: [f32; 4],
    pub seed: u32,
    pub max_area: f32,
    pub max_h: f32,
    pub walk_slope: f32,
}

#[derive(Clone, Debug)]
pub struct Terrace {
    pub pts: Vec<P2>,
    /// Absolute height of the platform (T frame).
    pub h: f32,
    /// The house on it.
    pub bld: u32,
    /// Where it is entered from the street (on its edge).
    pub front: P2,
    /// The mean of the house's corners (the client finds the house by it).
    pub c: P2,
}

/// One level tread of a stair walk: corners (along the lane, outer side), absolute top height.
#[derive(Clone, Debug)]
pub struct Tread {
    pub q: [P2; 4],
    pub h: f32,
}

/// A steep lane: paved in stone blocks between these points, drawn `w` wide.
#[derive(Clone, Debug)]
pub struct Ramp {
    pub pts: Vec<P2>,
    pub w: f32,
}

#[derive(Clone, Debug, Default)]
pub struct Hill {
    pub spec: Spec,
    pub terraces: Vec<Terrace>,
    pub treads: Vec<Tread>,
    pub ramps: Vec<Ramp>,
    /// Speed humps: x, z, direction across (unit), length.
    pub bumps: Vec<[f32; 5]>,
    /// Solid walls: (quad, height above the street) as `Props::obstacles`.
    pub pieces: Vec<([P2; 4], f32)>,
    /// Items per cell: terrace i, or tread i | 1 << 31.
    grid: FastMap<(i32, i32), Vec<u32>>,
}

fn hash(mut x: u32) -> u32 {
    x ^= x >> 16;
    x = x.wrapping_mul(0x7feb_352d);
    x ^= x >> 15;
    x = x.wrapping_mul(0x846c_a68b);
    x ^= x >> 16;
    x
}

fn rnd(seed: u32, k: u32) -> f32 {
    (hash(seed ^ k.wrapping_mul(0x9e37_79b9)) & 0xffff) as f32 / 65535.0
}

/// Half width of the band a street keeps clear of yards (m from its centre line).
fn clear_of(kind: u8, width: f32) -> f32 {
    match kind & !ONEWAY {
        // (two lanes of the core's lane plan and a car's half width: a 6 m street keeps 3.1 m)
        road::RESIDENTIAL => (width * 0.5).max(2.2) + 0.1,
        road::SERVICE => (width * 0.5).max(1.6) + 0.3,
        road::PEDESTRIAN | road::FOOTWAY => (width * 0.5).max(0.8) + 0.2,
        _ => width * 0.5 + 0.5,
    }
}

fn len(a: P2, b: P2) -> f32 {
    geom::dist2(a, b).sqrt()
}

fn bounds(p: &[P2]) -> [f32; 4] {
    let mut b = [f32::MAX, f32::MAX, f32::MIN, f32::MIN];
    for q in p {
        b = [b[0].min(q[0]), b[1].min(q[1]), b[2].max(q[0]), b[3].max(q[1])];
    }
    b
}

/// The outline grown by `d` (edges moved out, corners mitred, a mitre held to 2 d).
fn grow(p: &[P2], d: f32) -> Vec<P2> {
    let n = p.len();
    let s = if geom::signed_area(p) >= 0.0 { 1.0 } else { -1.0 };
    // outward normal of edge i (p[i] -> p[i+1]) for a polygon of signed area s
    let nrm = |i: usize| {
        let (a, b) = (p[i], p[(i + 1) % n]);
        let l = len(a, b).max(1e-6);
        [s * (b[1] - a[1]) / l, -s * (b[0] - a[0]) / l]
    };
    (0..n)
        .map(|i| {
            let (n0, n1) = (nrm((i + n - 1) % n), nrm(i));
            let m = [n0[0] + n1[0], n0[1] + n1[1]];
            let dot = 1.0 + n0[0] * n1[0] + n0[1] * n1[1];
            if dot < 1e-3 {
                return [p[i][0] + n1[0] * d, p[i][1] + n1[1] * d];
            }
            // mitre: m / dot * d (|m|^2 = 2 dot), held to 2 d
            let k = (d / dot).min(2.0 * d / (2.0 * dot).sqrt().max(1e-3));
            [p[i][0] + m[0] * k, p[i][1] + m[1] * k]
        })
        .collect()
}

/// Boxes bucketed by 16 m cells: which may hold a point.
struct Buckets(FastMap<(i32, i32), Vec<u32>>);

impl Buckets {
    fn new<'a>(boxes: impl Iterator<Item = (u32, [f32; 4])>, pad: f32) -> Self {
        let mut g: FastMap<(i32, i32), Vec<u32>> = FastMap::default();
        for (id, bx) in boxes {
            for cz in ((bx[1] - pad) / CELL).floor() as i32..=((bx[3] + pad) / CELL).floor() as i32 {
                for cx in ((bx[0] - pad) / CELL).floor() as i32..=((bx[2] + pad) / CELL).floor() as i32 {
                    g.entry((cx, cz)).or_default().push(id);
                }
            }
        }
        Buckets(g)
    }
    fn at(&self, p: P2) -> &[u32] {
        self.0.get(&((p[0] / CELL).floor() as i32, (p[1] / CELL).floor() as i32)).map_or(&[], |v| v.as_slice())
    }
}

impl Hill {
    pub fn parse_spec(flat: &[f32]) -> Option<Spec> {
        if flat.len() < 8 {
            return None;
        }
        Some(Spec { bbox: [flat[0], flat[1], flat[2], flat[3]], seed: flat[4] as u32, max_area: flat[5], max_h: flat[6], walk_slope: flat[7] })
    }

    pub fn inside(&self, p: P2) -> bool {
        let b = self.spec.bbox;
        p[0] > b[0] - 30.0 && p[0] < b[2] + 30.0 && p[1] > b[1] - 30.0 && p[1] < b[3] + 30.0
    }

    /// Lay the zone out over the map's houses and lanes.
    pub fn build(map: &MapData, t: &Terrain, spec: Spec) -> Hill {
        let bb = spec.bbox;
        let near = |p: P2, m: f32| p[0] > bb[0] - m && p[0] < bb[2] + m && p[1] > bb[1] - m && p[1] < bb[3] + m;
        // Streets round the zone: segments with the band they keep clear.
        let mut segs: Vec<(P2, P2, f32, u8, f32)> = Vec::new();
        for r in &map.roads {
            let rb = bounds(&r.pts);
            if rb[2] < bb[0] - 60.0 || rb[0] > bb[2] + 60.0 || rb[3] < bb[1] - 60.0 || rb[1] > bb[3] + 60.0 {
                continue;
            }
            let c = clear_of(r.kind, r.width);
            for w in r.pts.windows(2) {
                segs.push((w[0], w[1], c, r.kind & !ONEWAY, r.width));
            }
        }
        // (a yard is never more than 2 m from its house: streets within 8 m of a point are enough)
        let seg_b = Buckets::new(segs.iter().enumerate().map(|(i, s)| (i as u32, [s.0[0].min(s.1[0]), s.0[1].min(s.1[1]), s.0[0].max(s.1[0]), s.0[1].max(s.1[1])])), 8.0 + 4.0);
        let road_d = |p: P2| -> f32 {
            let mut m = 8.0f32;
            for &i in seg_b.at(p) {
                let s = &segs[i as usize];
                let (q, _) = geom::closest_on_segment(p, s.0, s.1);
                m = m.min(len(p, q) - s.2);
            }
            m
        };
        // Houses in and round the zone (others' footprints keep a yard out).
        let all: Vec<(u32, [f32; 4])> = map.buildings.iter().enumerate().filter(|(_, b)| b.pts.len() >= 3 && b.pts.iter().any(|p| near(*p, 40.0))).map(|(i, b)| (i as u32, bounds(&b.pts))).collect();
        let bld_b = Buckets::new(all.iter().copied(), 0.1);
        let in_other = |p: P2, me: u32| {
            bld_b.at(p).iter().any(|&i| {
                let bx = bounds(&map.buildings[i as usize].pts);
                i != me && p[0] > bx[0] && p[0] < bx[2] && p[1] > bx[1] && p[1] < bx[3] && geom::point_in_polygon(p, &map.buildings[i as usize].pts)
            })
        };
        let mut hill = Hill { spec: spec.clone(), ..Default::default() };
        // The lanes first: a yard keeps off the stair walk beside its street.
        hill.walks(map, t, &segs);
        let treads: Vec<([P2; 4], [f32; 4])> = hill.treads.iter().map(|td| (td.q, bounds(&td.q))).collect();
        let on_walk = |p: P2| treads.iter().any(|(q, bx)| p[0] > bx[0] - 0.1 && p[0] < bx[2] + 0.1 && p[1] > bx[1] - 0.1 && p[1] < bx[3] + 0.1 && geom::point_in_polygon(p, q));
        for &(bi, _) in &all {
            let b = &map.buildings[bi as usize];
            let c = geom::centroid(&b.pts);
            if !near(c, 0.0) || b.grounds != grounds::NONE || b.height > spec.max_h || geom::signed_area(&b.pts).abs() > spec.max_area {
                continue;
            }
            let seed = spec.seed ^ hash(bi);
            // The yard: grown 0.8-1.6 m, each corner drawn back to clear the streets and the neighbours.
            let yard = 0.8 + 0.8 * rnd(seed, 1);
            let grown = grow(&b.pts, yard);
            let ok = |q: P2| road_d(q) >= 0.0 && !in_other(q, bi) && !on_walk(q);
            let mut pts: Vec<P2> = b
                .pts
                .iter()
                .zip(&grown)
                .map(|(&p, &q)| {
                    if ok(q) {
                        return q;
                    }
                    let (mut lo, mut hi) = (0.0f32, 1.0f32);
                    for _ in 0..6 {
                        let m = 0.5 * (lo + hi);
                        if ok([p[0] + (q[0] - p[0]) * m, p[1] + (q[1] - p[1]) * m]) {
                            lo = m;
                        } else {
                            hi = m;
                        }
                    }
                    [p[0] + (q[0] - p[0]) * lo, p[1] + (q[1] - p[1]) * lo]
                })
                .collect();
            // (a corner drawn back past its neighbours can fold the outline: keep the footprint then)
            let a0 = geom::signed_area(&b.pts);
            let a1 = geom::signed_area(&pts);
            if a0.signum() != a1.signum() || a1.abs() < a0.abs() * 0.98 {
                pts = b.pts.clone();
            }
            // Its front: the nearest point of its edge to the nearest street it is entered from.
            let mut best = (f32::MAX, c);
            for s in &segs {
                if matches!(s.3, road::FOOTWAY) && s.4 < 1.0 {
                    continue;
                }
                let (q, _) = geom::closest_on_segment(c, s.0, s.1);
                let d = len(c, q);
                if d < best.0 {
                    best = (d, q);
                }
            }
            let n = pts.len();
            let mut front = pts[0];
            let mut fd = f32::MAX;
            for i in 0..n {
                let (q, _) = geom::closest_on_segment(best.1, pts[i], pts[(i + 1) % n]);
                let d = len(q, best.1);
                if d < fd {
                    fd = d;
                    front = q;
                }
            }
            let (mut lo, mut hi) = (f32::MAX, f32::MIN);
            for p in &pts {
                let h = t.at(p[0], p[1]);
                lo = lo.min(h);
                hi = hi.max(h);
            }
            // two or three doorsteps (15 cm) over the street at the front
            let rise = if rnd(seed, 2) < 0.5 { 0.3 } else { 0.42 };
            let h = if best.0 < 40.0 { (t.at(front[0], front[1]) + rise).max(lo + 0.15) } else { lo + 0.15 };
            hill.terraces.push(Terrace { pts, h, bld: bi, front, c });
        }
        // Retaining walls higher than a step are solid: thin boxes along the outline, outside it.
        for tr in &hill.terraces {
            let b = &map.buildings[tr.bld as usize];
            let n = tr.pts.len();
            let s = if geom::signed_area(&tr.pts) >= 0.0 { 1.0 } else { -1.0 };
            for i in 0..n {
                let (a, c) = (tr.pts[i], tr.pts[(i + 1) % n]);
                let l = len(a, c);
                if l < 0.05 {
                    continue;
                }
                let e = [(c[0] - a[0]) / l, (c[1] - a[1]) / l];
                let out = [s * e[1], -s * e[0]];
                let k = (l / PIECE).ceil().max(1.0) as usize;
                // (sub-pieces of PIECE m; a run of them within 0.3 m of height is one box)
                let at = |u: f32| [a[0] + (c[0] - a[0]) * u, a[1] + (c[1] - a[1]) * u];
                let wall = |u: f32| {
                    let p = at(u);
                    tr.h - t.at(p[0], p[1])
                };
                let on_wall = |m: P2| {
                    (0..b.pts.len()).any(|q| {
                        let (cp, _) = geom::closest_on_segment(m, b.pts[q], b.pts[(q + 1) % b.pts.len()]);
                        geom::dist2(cp, m) < 0.01
                    })
                };
                let o = [out[0] * WALL_T, out[1] * WALL_T];
                let mut run: Option<(f32, f32, f32, f32)> = None; // u0, u1, lo, hi
                let flush = |r: Option<(f32, f32, f32, f32)>, pieces: &mut Vec<([P2; 4], f32)>| {
                    if let Some((u0, u1, lo, _)) = r {
                        let (p0, p1) = (at(u0), at(u1));
                        // (the run's lowest, a little under: one climbing onto the terrace from
                        // below lands where the ground may be a little higher than at the wall)
                        let h = (lo - 0.15).max(STEP + 0.05);
                        pieces.push(([p0, p1, [p1[0] + o[0], p1[1] + o[1]], [p0[0] + o[0], p0[1] + o[1]]], h));
                    }
                };
                for j in 0..k {
                    let (u0, u1) = (j as f32 / k as f32, (j + 1) as f32 / k as f32);
                    let (w0, w1) = (wall(u0), wall(u1));
                    // (along the house's own wall it is that wall)
                    let solid = w0.max(w1) > STEP && !on_wall(at((u0 + u1) * 0.5));
                    if !solid {
                        flush(run.take(), &mut hill.pieces);
                        continue;
                    }
                    let (lo, hi) = (w0.min(w1), w0.max(w1));
                    run = match run {
                        Some((a0, _, l, h)) if h.max(hi) - l.min(lo) < 0.3 => Some((a0, u1, l.min(lo), h.max(hi))),
                        r => {
                            flush(r, &mut hill.pieces);
                            Some((u0, u1, lo, hi))
                        }
                    };
                }
                flush(run.take(), &mut hill.pieces);
            }
        }
        hill.index();
        hill
    }

    /// Stair walks, stone paving and humps along the steep lanes of the zone.
    fn walks(&mut self, map: &MapData, t: &Terrain, segs: &[(P2, P2, f32, u8, f32)]) {
        let bb = self.spec.bbox;
        let inb = |p: P2| p[0] > bb[0] && p[0] < bb[2] && p[1] > bb[1] && p[1] < bb[3];
        let houses: Vec<usize> = map.buildings.iter().enumerate().filter(|(_, b)| b.pts.iter().any(|p| p[0] > bb[0] - 30.0 && p[0] < bb[2] + 30.0 && p[1] > bb[1] - 30.0 && p[1] < bb[3] + 30.0)).map(|(i, _)| i).collect();
        let boxes: Vec<[f32; 4]> = houses.iter().map(|&i| bounds(&map.buildings[i].pts)).collect();
        let hb = Buckets::new(houses.iter().zip(&boxes).map(|(&i, bx)| (i as u32, *bx)), 0.1);
        let in_house = |p: P2| hb.at(p).iter().any(|&i| geom::point_in_polygon(p, &map.buildings[i as usize].pts));
        for (ri, r) in map.roads.iter().enumerate() {
            let k = r.kind & !ONEWAY;
            let rb = bounds(&r.pts);
            if !(k == road::RESIDENTIAL || k == road::SERVICE) || r.pts.len() < 2 || rb[2] < bb[0] || rb[0] > bb[2] || rb[3] < bb[1] || rb[1] > bb[3] {
                continue;
            }
            // Resample at 1 m: position, direction, slope.
            let mut samp: Vec<(P2, P2, f32)> = Vec::new();
            for w in r.pts.windows(2) {
                let l = len(w[0], w[1]);
                if l < 0.1 {
                    continue;
                }
                let d = [(w[1][0] - w[0][0]) / l, (w[1][1] - w[0][1]) / l];
                let n = l.ceil() as usize;
                for j in 0..n {
                    let u = j as f32 / n as f32 * l;
                    let p = [w[0][0] + d[0] * u, w[0][1] + d[1] * u];
                    let s = (t.at(p[0] + d[0] * 2.0, p[1] + d[1] * 2.0) - t.at(p[0] - d[0] * 2.0, p[1] - d[1] * 2.0)) / 4.0;
                    samp.push((p, d, s));
                }
            }
            // Runs steeper than walk_slope for 14 m and more (inside the zone).
            let mut steep = false;
            let mut i = 0;
            while i < samp.len() {
                if samp[i].2.abs() < self.spec.walk_slope || !inb(samp[i].0) {
                    i += 1;
                    continue;
                }
                let mut j = i;
                while j + 1 < samp.len() && samp[j + 1].2.abs() >= self.spec.walk_slope * 0.8 && inb(samp[j + 1].0) {
                    j += 1;
                }
                if j - i >= 14 {
                    self.lane(ri as u32, &samp[i..=j], t, segs, &in_house);
                    steep = true;
                }
                i = j + 1;
            }
            // A lane with a steep run is paved in stone blocks all along (inside the zone), its
            // gentler ends too: the paving stops short of the treads at TREAD_IN.
            if steep {
                let mut pts: Vec<P2> = Vec::new();
                for (p, _, _) in samp.iter().chain(std::iter::once(&([f32::MAX, f32::MAX], [0.0, 0.0], 0.0))) {
                    if inb(*p) {
                        pts.push(*p);
                    } else if pts.len() >= 2 {
                        self.ramps.push(Ramp { pts: std::mem::take(&mut pts), w: 2.0 * TREAD_IN - 0.1 });
                    } else {
                        pts.clear();
                    }
                }
            }
        }
    }

    fn lane(&mut self, ri: u32, run: &[(P2, P2, f32)], t: &Terrain, segs: &[(P2, P2, f32, u8, f32)], in_house: &dyn Fn(P2) -> bool) {
        // humps every ~22 m
        let mut k = 8;
        while k + 4 < run.len() {
            let (p, d, _) = run[k];
            self.bumps.push([p[0], p[1], -d[1], d[0], 3.2]);
            k += 22;
        }
        // The walk: treads beside the band cars keep, on the side with more room.
        let inner = TREAD_IN;
        let wide = 1.1f32;
        let seed = self.spec.seed ^ hash(ri.wrapping_add(77));
        let sb = Buckets::new(segs.iter().enumerate().map(|(i, s)| (i as u32, [s.0[0].min(s.1[0]), s.0[1].min(s.1[1]), s.0[0].max(s.1[0]), s.0[1].max(s.1[1])])), 2.0);
        let other_band = |p: P2| {
            sb.at(p).iter().any(|&i| {
                let s = &segs[i as usize];
                let (q, _) = geom::closest_on_segment(p, s.0, s.1);
                len(p, q) < s.2.min(1.8) - 0.05
            })
        };
        let mut best: Vec<Tread> = Vec::new();
        for side in [1.0f32, -1.0] {
            let mut out: Vec<Tread> = Vec::new();
            let mut a = 0usize;
            while a + 1 < run.len() {
                let s = run[a].2.abs().max(0.05);
                // one tread rises 15-17 cm
                let rise = 0.15 + 0.02 * rnd(seed, a as u32);
                let step = (rise / s).clamp(0.7, 2.4);
                let b = (a + step.round().max(1.0) as usize).min(run.len() - 1);
                let (p0, d0, _) = run[a];
                let (p1, d1, _) = run[b];
                let n0 = [-d0[1] * side, d0[0] * side];
                let n1 = [-d1[1] * side, d1[0] * side];
                let q = [
                    [p0[0] + n0[0] * inner, p0[1] + n0[1] * inner],
                    [p1[0] + n1[0] * inner, p1[1] + n1[1] * inner],
                    [p1[0] + n1[0] * (inner + wide), p1[1] + n1[1] * (inner + wide)],
                    [p0[0] + n0[0] * (inner + wide), p0[1] + n0[1] * (inner + wide)],
                ];
                let mid = [(q[0][0] + q[2][0]) * 0.5, (q[0][1] + q[2][1]) * 0.5];
                let free = q.iter().chain(std::iter::once(&mid)).all(|&c| !in_house(c) && !other_band(c));
                if free {
                    let h = q.iter().map(|c| t.at(c[0], c[1])).fold(f32::MIN, f32::max) + 0.03;
                    out.push(Tread { q, h });
                }
                a = b;
            }
            if out.len() > best.len() {
                best = out;
            }
        }
        // a walk of a few loose treads is not one
        if best.len() >= 6 {
            self.treads.extend(best);
        }
    }

    fn index(&mut self) {
        let mut g: FastMap<(i32, i32), Vec<u32>> = FastMap::default();
        let mut add = |bx: [f32; 4], id: u32| {
            for cz in (bx[1] / CELL).floor() as i32..=(bx[3] / CELL).floor() as i32 {
                for cx in (bx[0] / CELL).floor() as i32..=(bx[2] / CELL).floor() as i32 {
                    g.entry((cx, cz)).or_default().push(id);
                }
            }
        };
        for (i, tr) in self.terraces.iter().enumerate() {
            add(bounds(&tr.pts), i as u32);
        }
        for (i, td) in self.treads.iter().enumerate() {
            add(bounds(&td.q), i as u32 | 1 << 31);
        }
        self.grid = g;
    }

    /// Height of the walking surface over the street at p (0 off every platform and tread).
    pub fn top(&self, t: &Terrain, p: P2) -> f32 {
        let Some(list) = self.grid.get(&((p[0] / CELL).floor() as i32, (p[1] / CELL).floor() as i32)) else { return 0.0 };
        let mut h = f32::MIN;
        for &id in list {
            if id & 1 << 31 != 0 {
                let td = &self.treads[(id & !(1 << 31)) as usize];
                if td.h > h && geom::point_in_polygon(p, &td.q) {
                    h = td.h;
                }
            } else {
                let tr = &self.terraces[id as usize];
                if tr.h > h && geom::point_in_polygon(p, &tr.pts) {
                    h = tr.h;
                }
            }
        }
        if h == f32::MIN {
            0.0
        } else {
            (h - t.at(p[0], p[1])).max(0.0)
        }
    }

    /// For the client: records, flattened.
    /// - terrace: 0, n, h, building, front x, z, house centre x, z, then n corners
    /// - tread:   1, h, 4 corners
    /// - ramp:    2, n, w, then n points
    /// - hump:    3, x, z, across x, z, length
    pub fn layout(&self) -> Vec<f32> {
        let mut o = Vec::new();
        for tr in &self.terraces {
            o.extend([0.0, tr.pts.len() as f32, tr.h, tr.bld as f32, tr.front[0], tr.front[1], tr.c[0], tr.c[1]]);
            o.extend(tr.pts.iter().flatten());
        }
        for td in &self.treads {
            o.extend([1.0, td.h]);
            o.extend(td.q.iter().flatten());
        }
        for r in &self.ramps {
            o.extend([2.0, r.pts.len() as f32, r.w]);
            o.extend(r.pts.iter().flatten());
        }
        for b in &self.bumps {
            o.push(3.0);
            o.extend(b);
        }
        o
    }
}

/// The "flat" array of a hillside json (as complex::flat_from_json).
pub fn flat_from_json(s: &str) -> Vec<f32> {
    crate::complex::flat_from_json(s)
}

/// For the check tools (lanecheck, drivecheck): the land's heights from `terrain` (the client's
/// <region>.terrain.bin) and the hillside from `json` as the client loads them. Returns the
/// number of wall pieces added.
pub fn load_for_check(w: &mut crate::World, terrain: &str, json: &str) -> usize {
    let t = Terrain::from_bin(&std::fs::read(terrain).expect("terrain")).expect("terrain");
    w.set_terrain(t);
    w.set_hill(&flat_from_json(&std::fs::read_to_string(json).expect("hillside")));
    w.hill.as_ref().map_or(0, |h| h.pieces.len())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::data::{Building, Road};

    fn house(x: f32, z: f32, w: f32, d: f32) -> Building {
        Building { pts: vec![[x, z], [x + w, z], [x + w, z + d], [x, z + d]], height: 6.0, levels: 2, kind: 0, seed: 1, shop: false, street: vec![false; 4], grounds: 0, real: 0, row: 0 }
    }

    #[test]
    fn a_house_on_a_slope_stands_on_a_level_platform_with_a_wall_downhill() {
        // The land falls 20 cm per metre eastwards; a lane runs north-south at x = 0.
        let (nx, nz) = (20, 10);
        let t: Vec<f32> = (0..nx * nz).map(|k| 40.0 - 0.2 * ((k % nx) as f32 * 10.0 - 50.0)).collect();
        let tr = Terrain::new(-50.0, -50.0, 10.0, nx, nz, t).unwrap();
        let m = MapData {
            buildings: vec![house(3.0, 0.0, 10.0, 8.0)],
            roads: vec![Road { pts: vec![[0.0, -40.0], [0.0, 40.0]], kind: road::RESIDENTIAL, width: 4.0, name: 0 }],
            ..Default::default()
        };
        let spec = Spec { bbox: [-30.0, -30.0, 30.0, 30.0], seed: 7, max_area: 400.0, max_h: 16.0, walk_slope: 0.12 };
        let h = Hill::build(&m, &tr, spec);
        assert_eq!(h.terraces.len(), 1);
        let te = &h.terraces[0];
        // entered from the lane (west, uphill side): a doorstep or two above the street there
        let tf = tr.at(te.front[0], te.front[1]);
        assert!(te.h - tf > 0.25 && te.h - tf < 0.46, "front step {}", te.h - tf);
        // the yard keeps out of the lane's band
        assert!(te.pts.iter().all(|p| p[0] >= 2.19), "{:?}", te.pts);
        // downhill (east) it stands on a wall: 10 m at 20 % is 2 m and more
        let east = h.top(&tr, [13.5, 4.0]);
        assert!(east > 1.8, "east top {east}");
        assert!(h.top(&tr, [20.0, 4.0]) == 0.0);
        // ... which is solid there, and not at the front
        assert!(h.pieces.iter().any(|(q, hh)| q[0][0] > 13.0 && *hh > 1.5));
        assert!(!h.pieces.iter().any(|(q, _)| q[0][0] < 2.5 && q[1][0] < 2.5), "a wall in front of the door");
        // the house is lifted to the platform
        assert!(te.h > tr.pad(&m.buildings[0].pts) + 1.0);
    }

    #[test]
    fn a_steep_lane_gets_a_stair_walk_of_level_treads() {
        // Rising 18 % northwards (z falls), the lane along z.
        let (nx, nz) = (10, 20);
        let t: Vec<f32> = (0..nx * nz).map(|k| 30.0 + 0.18 * (100.0 - (k / nx) as f32 * 10.0)).collect();
        let tr = Terrain::new(-50.0, -100.0, 10.0, nx, nz, t).unwrap();
        let m = MapData { roads: vec![Road { pts: vec![[0.0, -80.0], [0.0, 60.0]], kind: road::RESIDENTIAL, width: 6.0, name: 0 }], ..Default::default() };
        let spec = Spec { bbox: [-40.0, -60.0, 40.0, 40.0], seed: 3, max_area: 400.0, max_h: 16.0, walk_slope: 0.12 };
        let h = Hill::build(&m, &tr, spec);
        assert_eq!(h.ramps.len(), 1);
        assert!(h.treads.len() > 30, "treads {}", h.treads.len());
        assert!(!h.bumps.is_empty());
        // every tread is at or above the ground under it, the walk rises in steps of 12-20 cm
        for td in &h.treads {
            for c in &td.q {
                assert!(td.h >= tr.at(c[0], c[1]));
                assert!(c[0].abs() >= super::TREAD_IN - 0.01, "tread in the band cars keep");
            }
        }
        let mut hs: Vec<f32> = h.treads.iter().map(|t| t.h).collect();
        hs.sort_by(|a, b| a.partial_cmp(b).unwrap());
        let steps: Vec<f32> = hs.windows(2).map(|w| w[1] - w[0]).collect();
        let mean = steps.iter().sum::<f32>() / steps.len() as f32;
        assert!(mean > 0.1 && mean < 0.22, "mean rise {mean}");
        // standing on a tread: a few cm to a step above the ground
        let c = h.treads[10].q;
        let mid = [(c[0][0] + c[2][0]) * 0.5, (c[0][1] + c[2][1]) * 0.5];
        let top = h.top(&tr, mid);
        assert!(top > 0.0 && top < 0.35, "{top}");
    }
}
