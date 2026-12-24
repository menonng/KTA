//! Finds the way of each transfer passage of `station_links.rs` through the ground between the
//! two boxes: a passage of the row's width from one line's wall to the other's, in straight legs,
//! with the ramps or stairs its floors need, clear (0.3 m) of every hall, platform, track, flight,
//! street stair and passage already dug, and as near the row's real length as there is room for.
//! Run by `examples/linkplan.rs`, which writes `station_link_paths.rs`; the game only lays what is
//! written there.

use crate::data::MapData;
use crate::geom::{dist2, P2};
use crate::station_links::{Kind, LinkRow, Port, FORM_CROSS, STATION_LINKS, USE_EXIT};
use crate::subway::*;

/// Grid step (m), and what a turn costs as much as.
const G: f32 = 1.0;
const TURN: f32 = 6.0;
/// Clear of what is dug, sideways and (slab) up and down.
const SIDE: f32 = 0.3;
const SLAB: f32 = 0.4;
const DIRS: [(i32, i32); 4] = [(1, 0), (0, 1), (-1, 0), (0, -1)];

struct Grid {
    f: Space,
    x0: f32,
    z0: f32,
    w: usize,
    h: usize,
}

impl Grid {
    fn at(&self, ix: usize, iz: usize) -> P2 {
        self.f.world([self.x0 + ix as f32 * G, self.z0 + iz as f32 * G])
    }
    fn dir(&self, d: usize) -> P2 {
        let (a, b) = (self.f.world([DIRS[d].0 as f32, DIRS[d].1 as f32]), self.f.c);
        [a[0] - b[0], a[1] - b[1]]
    }
}

/// Everything dug, as boxes a passage must keep clear of.
pub struct Dug(Vec<Space>);

impl Dug {
    fn hits(&self, r: &Space) -> bool {
        self.0.iter().any(|o| {
            if o.y0.min(o.y1) - SLAB >= r.y0.max(r.y1) + r.clear || r.y0.min(r.y1) - SLAB >= o.y0.max(o.y1) + o.clear || !rects_overlap(r, o) {
                return false;
            }
            let (nx, nz) = ((r.hx * 2.0 / 0.7).ceil() as i32, (r.hz * 2.0 / 0.7).ceil().max(1.0) as i32);
            (0..=nx).any(|i| {
                (0..=nz).any(|k| {
                    let p = r.world([r.hx * (i as f32 / nx as f32 * 2.0 - 1.0), r.hz * (k as f32 / nz as f32 * 2.0 - 1.0)]);
                    let (fr, fo) = (r.floor(p), o.floor(p));
                    o.contains(p, 0.0) && fo - SLAB < fr + r.clear && fr - SLAB < fo + o.clear
                })
            })
        })
    }
}

/// The same by grid cell, for a passage square of half width `h` along the grid standing there:
/// which boxes it would touch, so that a floor is tried in no time.
struct Cover {
    cells: Vec<Vec<u16>>,
    w: usize,
}

impl Cover {
    fn new(g: &Grid, dug: &Dug, h: f32) -> Cover {
        let mut cells = vec![Vec::new(); g.w * g.h];
        for (k, o) in dug.0.iter().enumerate() {
            let t = (o.yaw - g.f.yaw).sin_cos();
            let e = h * (t.0.abs() + t.1.abs());
            let l = g.f.local(o.c);
            let r = (o.hx + e).hypot(o.hz + e);
            let lim = |v: f32, n: usize| v.clamp(0.0, n as f32) as usize;
            for iz in lim(l[1] - r - g.z0, g.h)..lim(l[1] + r - g.z0 + 1.0, g.h) {
                for ix in lim(l[0] - r - g.x0, g.w)..lim(l[0] + r - g.x0 + 1.0, g.w) {
                    let q = o.local(g.at(ix, iz));
                    if q[0].abs() < o.hx + e && q[1].abs() < o.hz + e {
                        cells[iz * g.w + ix].push(k as u16);
                    }
                }
            }
        }
        Cover { cells, w: g.w }
    }
    /// A passage with its floor at y could stand on cell (ix, iz).
    fn free(&self, dug: &Dug, g: &Grid, h: f32, ix: usize, iz: usize, y: f32) -> bool {
        self.cells[iz * self.w + ix].iter().all(|&k| {
            let o = &dug.0[k as usize];
            let (f, d) = (o.floor(g.at(ix, iz)), (o.y1 - o.y0).abs() / (2.0 * o.hz) * h);
            f - d - SLAB >= y + H_CONCOURSE || y - SLAB >= f + d + o.clear
        })
    }
}

#[derive(Clone, Copy)]
enum Back {
    None,
    /// From the wall point of a port.
    Start(P2),
    /// From node state i on the same floor; over a flight of this many cells from it.
    Step(usize),
    Slope(usize, f32),
}

/// The ways out of one box at floor y, on to floor yt: least cost (cm) and length to every cell, by
/// direction and phase (0: at y, 1: at yt).
struct Flood {
    cost: Vec<u32>,
    len: Vec<f32>,
    back: Vec<Back>,
}

fn run_of(rise: f32) -> f32 {
    let r = rise.abs();
    if r <= 1.6 {
        r * 8.0
    } else if r > 6.6 {
        r * 1.75
    } else {
        r * 2.0
    }
}

#[allow(clippy::too_many_arguments)]
fn flood(g: &Grid, dug: &Dug, cov: &Cover, h: &Hall, port: Port, paid: bool, hw: f32, y: f32, yt: f32) -> Flood {
    let n = g.w * g.h * 8;
    let id = |x: usize, z: usize, d: usize, ph: usize| (z * g.w + x) * 8 + ph * 4 + d;
    let mut fl = Flood { cost: vec![u32::MAX; n], len: vec![0.0; n], back: vec![Back::None; n] };
    let mut open = std::collections::BinaryHeap::new();
    let flat = (y - yt).abs() < 0.05;
    let mut free = vec![0u8; g.w * g.h * 2];
    let mut is_free = |x: usize, z: usize, ph: usize| {
        let k = (z * g.w + x) * 2 + ph;
        if free[k] == 0 {
            free[k] = if cov.free(dug, g, hw + SIDE, x, z, if ph == 0 { y } else { yt }) { 1 } else { 2 };
        }
        free[k] == 1
    };
    // the way out through the wall, square to it
    let wall = if matches!(port, Port::Side(_)) { SIDE_HALF_W } else { h.hx };
    let ok_z = |z: f32, sx: f32| {
        if matches!(port, Port::Side(_)) {
            return z.abs() < h.half - hw - 2.0;
        }
        let clear_gap = h.gap.is_none_or(|q| z < q[0] - hw - 0.5 || z > q[1] + hw + 0.5);
        if paid && h.py < h.gy - 0.1 {
            // (a hall under the gates' floor: all of it is inside)
            clear_gap && z > h.z0 + hw + 0.6 && z < h.z1 - hw - 0.6
        } else if paid {
            clear_gap && z > -h.gz[0] + hw + 1.2 && z < h.gz[1] - hw - 1.2
        } else {
            let e = if z < 0.0 { (-z - h.gz[0], -h.z0 + z) } else { (z - h.gz[1], h.z1 - z) };
            e.0 > hw + 1.2 && e.1 > hw + 0.5 && (sx > 0.0 || (e.0 - 12.5).abs() > hw + 2.6)
        }
    };
    let ds: Vec<P2> = (0..4).map(|d| g.dir(d)).collect();
    for iz in 0..g.h {
        for ix in 0..g.w {
            let p = g.at(ix, iz);
            let l = h.f.local(p);
            if matches!(port, Port::Side(k) if (k as f32) * l[0] < 0.0) {
                continue;
            }
            let off = l[0].abs() - wall;
            if off < hw + 2.0 * SIDE + 0.1 || off > hw + 9.0 || !ok_z(l[1], l[0]) || !is_free(ix, iz, 0) {
                continue;
            }
            let sx = l[0].signum();
            let door = h.f.world([wall * sx, l[1]]);
            // (outside the wall, clear; a couple of metres inside it, no flight in the way)
            let a = h.f.world([(wall + SIDE + 0.05) * sx, l[1]]);
            let inner = h.f.world([(wall - 1.8) * sx, l[1]]);
            let leg = Space { hx: hw + SIDE, ..rect_between(a, p, hw, y, CORRIDOR, 0, 0.0) };
            let sill = rect_between(inner, door, hw, y, CORRIDOR, 0, -0.05);
            if dug.hits(&leg) || dug.0.iter().any(|o| o.kind == PLAT_STAIR && (o.y0.min(o.y1) - y).abs().min((o.y0.max(o.y1) - y).abs()) < 1.0 && rects_overlap(o, &sill)) {
                continue;
            }
            let out = [(p[0] - door[0]) / off, (p[1] - door[1]) / off];
            for d in 0..4 {
                let t = if out[0] * ds[d][0] + out[1] * ds[d][1] > 0.99 { 0.0 } else { TURN };
                if out[0] * ds[d][0] + out[1] * ds[d][1] < -0.3 {
                    continue;
                }
                let k = id(ix, iz, d, 0);
                let c = ((off + t) * 100.0) as u32;
                if c < fl.cost[k] {
                    fl.cost[k] = c;
                    fl.len[k] = off;
                    fl.back[k] = Back::Start(door);
                    open.push(std::cmp::Reverse((c, k)));
                }
            }
        }
    }
    let run = run_of(yt - y);
    let cells = ((2.0 * hw + run) / G).ceil() as i32;
    while let Some(std::cmp::Reverse((c, k))) = open.pop() {
        if c > fl.cost[k] {
            continue;
        }
        let (d, ph) = (k % 4, k / 4 % 2);
        let (ix, iz) = (k / 8 % g.w, k / 8 / g.w);
        let mut go = |fl: &mut Flood, j: usize, add: f32, len: f32, b: Back| {
            let nc = c + (add * 100.0) as u32;
            if nc < fl.cost[j] {
                fl.cost[j] = nc;
                fl.len[j] = fl.len[k] + len;
                fl.back[j] = b;
                open.push(std::cmp::Reverse((nc, j)));
            }
        };
        for nd in [(d + 1) % 4, (d + 3) % 4] {
            go(&mut fl, id(ix, iz, nd, ph), TURN, 0.0, Back::Step(k));
        }
        let to = |s: i32| {
            let (jx, jz) = (ix as i32 + DIRS[d].0 * s, iz as i32 + DIRS[d].1 * s);
            (jx >= 0 && jz >= 0 && (jx as usize) < g.w && (jz as usize) < g.h).then_some((jx as usize, jz as usize))
        };
        if let Some((jx, jz)) = to(1) {
            if is_free(jx, jz, ph) {
                go(&mut fl, id(jx, jz, d, ph), G, G, Back::Step(k));
            }
        }
        if ph == 0 && !flat {
            if let Some((jx, jz)) = to(cells) {
                if is_free(jx, jz, 1) {
                    let l = cells as f32 * G;
                    let ok = (1..cells).all(|k| {
                        let t = ((k as f32 * G - hw) / (l - 2.0 * hw)).clamp(0.0, 1.0);
                        let (qx, qz) = to(k).unwrap();
                        cov.free(dug, g, hw + SIDE, qx, qz, y + (yt - y) * t)
                    });
                    if ok {
                        go(&mut fl, id(jx, jz, d, 1), l, l, Back::Slope(k, hw));
                    }
                }
            }
        }
    }
    if flat {
        // (both phases are one)
        for q in 0..g.w * g.h {
            for d in 0..4 {
                let (a, b) = (q * 8 + d, q * 8 + 4 + d);
                fl.cost[b] = fl.cost[a];
                fl.len[b] = fl.len[a];
                fl.back[b] = if fl.cost[a] < u32::MAX { Back::Step(a) } else { Back::None };
            }
        }
    }
    fl
}

/// The way from the wall to node state k: points with their floors.
fn trace(g: &Grid, fl: &Flood, mut k: usize, y: f32, yt: f32) -> Vec<[f32; 3]> {
    let mut v = Vec::new();
    loop {
        let p = g.at(k / 8 % g.w, k / 8 / g.w);
        let ya = if k / 4 % 2 == 1 { yt } else { y };
        v.push([p[0], p[1], ya]);
        match fl.back[k] {
            Back::Start(q) => {
                v.push([q[0], q[1], y]);
                break;
            }
            Back::Step(j) => k = j,
            Back::Slope(j, hw) => {
                let q = g.at(j / 8 % g.w, j / 8 / g.w);
                let l = (p[0] - q[0]).hypot(p[1] - q[1]);
                let at = |t: f32| [q[0] + (p[0] - q[0]) * t / l, q[1] + (p[1] - q[1]) * t / l];
                let (a, b) = (at(l - hw), at(hw));
                v.push([a[0], a[1], yt]);
                v.push([b[0], b[1], y]);
                k = j;
            }
            Back::None => break,
        }
    }
    v.reverse();
    v
}

/// Drop repeated points and those in the middle of a straight.
fn tidy(v: Vec<[f32; 3]>) -> Vec<[f32; 3]> {
    let mut o: Vec<[f32; 3]> = Vec::new();
    for p in v {
        if let Some(q) = o.last() {
            if (q[0] - p[0]).hypot(q[1] - p[1]) < 0.02 {
                continue;
            }
        }
        while o.len() >= 2 {
            let (a, b) = (o[o.len() - 2], o[o.len() - 1]);
            let (u, w) = ([b[0] - a[0], b[1] - a[1]], [p[0] - b[0], p[1] - b[1]]);
            let (lu, lw) = (u[0].hypot(u[1]), w[0].hypot(w[1]));
            let straight = (u[0] * w[1] - u[1] * w[0]).abs() < 0.002 * lu * lw && u[0] * w[0] + u[1] * w[1] > 0.0;
            if straight && (a[2] - b[2]).abs() < 0.02 && (b[2] - p[2]).abs() < 0.02 {
                o.pop();
            } else {
                break;
            }
        }
        o.push(p);
    }
    o
}

/// Length of a way over the plan.
pub fn length(v: &[[f32; 3]]) -> f32 {
    v.windows(2).map(|w| (w[0][0] - w[1][0]).hypot(w[0][1] - w[1][1])).sum()
}

/// Legs that are not neighbours run into each other.
fn tangled(v: &[[f32; 3]], hw: f32) -> bool {
    let r: Vec<Space> = v.windows(2).map(|w| Space { y1: w[1][2], ..rect_between([w[0][0], w[0][1]], [w[1][0], w[1][1]], hw + SIDE, w[0][2], CORRIDOR, 0, 0.0) }).collect();
    (0..r.len()).any(|i| (i + 2..r.len()).any(|j| {
        let near = (i + 1..j).map(|k| r[k].hz * 2.0).sum::<f32>() < hw * 2.0 + 1.0;
        !near && rects_overlap(&r[i], &r[j]) && (r[i].y0.min(r[i].y1) - r[j].y0.max(r[j].y1)).max(r[j].y0.min(r[j].y1) - r[i].y0.max(r[i].y1)) < H_CONCOURSE + SLAB
    }))
}

/// Two consecutive legs that fold back on each other.
fn folds(v: &[[f32; 3]]) -> bool {
    v.windows(3).any(|w| {
        let (a, b) = ([w[1][0] - w[0][0], w[1][1] - w[0][1]], [w[2][0] - w[1][0], w[2][1] - w[1][1]]);
        a[0] * b[0] + a[1] * b[1] < -0.35 * a[0].hypot(a[1]) * b[0].hypot(b[1])
    })
}

/// How far a walker goes inside the box between the door at p and the foot of its nearest
/// flight to the platform (0 for a door on the platform itself).
fn inside(u: &Underground, h: &Hall, port: Port, p: [f32; 3]) -> f32 {
    if h.gy > h.y {
        return 0.0;
    }
    if matches!(port, Port::Side(_)) {
        return 0.0;
    }
    u.spaces
        .iter()
        .filter(|s| s.kind == PLAT_STAIR && h.f.local(s.c)[0].abs() < h.hx && h.f.local(s.c)[1].abs() < h.half && s.y1.max(s.y0) - h.py < 0.1 && s.y0.min(s.y1) >= h.yp - 0.1)
        .map(|s| {
            let top = s.world([0.0, s.hz]);
            if (s.y1 - h.py).abs() > 0.1 {
                return f32::MAX;
            }
            // (and the further flights of a stack: their slope to the platform)
            (top[0] - p[0]).hypot(top[1] - p[1]) + (h.py - h.yp) * 2.0
        })
        .fold(f32::MAX, f32::min)
}

pub struct Planned {
    pub path: Vec<[f32; 3]>,
    pub shortest: f32,
    pub inside: f32,
    pub tier: u8,
}

fn plan_link(u: &Underground, full: &[Space], exits: &[Space], a: &Hall, b: &Hall, row: &LinkRow, want: f32, extra: &[Space]) -> Option<Planned> {
    let hw = row.hw;
    let f = frame(a.f.c, a.f.yaw);
    // the grid: round both boxes
    let (mut x0, mut x1, mut z0, mut z1) = (f32::MAX, f32::MIN, f32::MAX, f32::MIN);
    for h in [a, b] {
        for (x, z) in [(-h.hx, h.z0), (h.hx, h.z0), (-h.hx, h.z1), (h.hx, h.z1)] {
            let l = f.local(h.f.world([x, z]));
            (x0, x1, z0, z1) = (x0.min(l[0]), x1.max(l[0]), z0.min(l[1]), z1.max(l[1]));
        }
    }
    let m = 30.0 + (want * 0.25).min(60.0);
    let g = Grid { f, x0: x0 - m, z0: z0 - m, w: ((x1 - x0 + 2.0 * m) / G) as usize, h: ((z1 - z0 + 2.0 * m) / G) as usize };
    let floor = |h: &Hall, p: Port| match p {
        Port::Side(_) => h.yp,
        Port::Hall => {
            if row.paid {
                h.py
            } else {
                h.y
            }
        }
    };
    let (ya, yb) = (floor(a, row.pa), floor(b, row.pb));
    for tier in row.first as u8..2u8 {
        let mut dug: Vec<Space> = full.to_vec();
        dug.extend(extra.iter().cloned());
        dug.extend(exits.iter().filter(|s| tier == 0 || s.kind == EXIT_STAIR || s.hz <= 4.0).cloned());
        let dug = Dug(dug.into_iter().filter(|o| {
            let l = g.f.local(o.c);
            let r = o.hx + o.hz;
            l[0] + r > g.x0 && l[1] + r > g.z0 && l[0] - r < g.x0 + g.w as f32 * G && l[1] - r < g.z0 + g.h as f32 * G
        }).collect());
        let cov = Cover::new(&g, &dug, hw + SIDE);
        // (what the search takes cell by cell, looked at once more leg by leg)
        let clear = |v: &[[f32; 3]]| {
            v.windows(2).enumerate().all(|(i, w)| {
                let (p, q) = ([w[0][0], w[0][1]], [w[1][0], w[1][1]]);
                let l = dist2(p, q).sqrt();
                let at = |t: f32| [p[0] + (q[0] - p[0]) * t / l, p[1] + (q[1] - p[1]) * t / l];
                let (a, b) = (if i == 0 { 0.4 } else { 0.0 }, if i + 2 == v.len() { 0.4 } else { 0.0 });
                l < a + b + 0.2 || !dug.hits(&Space { y1: w[1][2], ..rect_between(at(a), at(l - b), hw + 0.1, w[0][2], CORRIDOR, 0, 0.0) })
            })
        };
        let mut best: Option<(f32, Planned)> = None;
        // floors the long part may run at: either hall's, or a storey over or under them
        let mut floors = if row.mid != 0.0 { vec![row.mid] } else { vec![ya, yb] };
        for y in [ya.min(yb) - 5.0, (ya + yb) * 0.5, ya.max(yb) + 4.0, ya.min(yb) - 9.0] {
            if row.mid == 0.0 && y < -4.2 && floors.iter().all(|q| (q - y).abs() > 1.7) {
                floors.push(y);
            }
        }
        for (fi, yt) in floors.into_iter().enumerate() {
            let fa = flood(&g, &dug, &cov, a, row.pa, row.paid, hw, ya, yt);
            let fb = flood(&g, &dug, &cov, b, row.pb, row.paid, hw, yb, yt);
            let mut cand: Vec<(f32, f32, usize, usize)> = Vec::new();
            let mut least = f32::MAX;
            for q in 0..g.w * g.h {
                for d in 0..4 {
                    let i = q * 8 + 4 + d;
                    if fa.cost[i] == u32::MAX {
                        continue;
                    }
                    for e in 0..4 {
                        let j = q * 8 + 4 + e;
                        if e == d || fb.cost[j] == u32::MAX {
                            continue;
                        }
                        let turn = if (d + 2) % 4 == e { 0.0 } else { TURN };
                        let (c, l) = ((fa.cost[i] + fb.cost[j]) as f32 / 100.0 + turn, fa.len[i] + fb.len[j]);
                        least = least.min(l);
                        cand.push((c, l, i, j));
                    }
                }
            }
            if std::env::var_os("KTA_DEBUG_PLAN").is_some() {
                let n = |f: &Flood, ph: usize| f.cost.iter().enumerate().filter(|(i, c)| i / 4 % 2 == ph && **c < u32::MAX).count() / 4;
                eprintln!("  tier {tier} floors {ya:.2} {yt:.2} {yb:.2}: cells reached {} {} | {} {}, ways {}, shortest {least:.0}", n(&fa, 0), n(&fa, 1), n(&fb, 0), n(&fb, 1), cand.len());
            }
            if cand.is_empty() {
                continue;
            }
            // (a real length shorter than the ground allows: the shortest way)
            let bends = |c: f32, l: f32| (c - l).max(0.0);
            let want = want;
            let score = |c: f32, l: f32| if want > 0.0 { (l - want).abs() + bends(c, l) * 0.5 } else { c } + if fi > 1 { 15.0 } else { 0.0 };
            cand.sort_by(|p, q| score(p.0, p.1).total_cmp(&score(q.0, q.1)));
            let mut seen: std::collections::HashSet<(i32, i32)> = Default::default();
            let mut tried = 0;
            for &(c, l, i, j) in &cand {
                let sc = score(c, l);
                if best.as_ref().is_some_and(|b| b.0 <= sc) || tried > 600 {
                    break;
                }
                let key = ((i / 8 % g.w) as i32 / 4, (i / 8 / g.w) as i32 / 4);
                if want > 0.0 && l > least + 20.0 && !seen.insert(key) {
                    continue;
                }
                tried += 1;
                let mut v = trace(&g, &fa, i, ya, yt);
                let mut w = trace(&g, &fb, j, yb, yt);
                w.reverse();
                v.extend(w);
                let v = tidy(v);
                if tangled(&v, hw) || folds(&v) || !clear(&v) {
                    continue;
                }
                let ins = inside(u, a, row.pa, v[0]) + inside(u, b, row.pb, v[v.len() - 1]);
                best = Some((sc, Planned { path: v, shortest: least, inside: ins, tier }));
                break;
            }
        }
        if let Some((_, p)) = best {
            return Some(p);
        }
    }
    None
}

/// Plans every link of the table (or of the stations named) on map m: (station, row, the way).
/// The others keep the way they have.
pub fn plan_all(m: &MapData, only: &[String]) -> Vec<(&'static str, usize, Option<Planned>)> {
    let (u, halls) = Underground::halls(m);
    let whole = Underground::new(m);
    let exits: Vec<Space> = whole.spaces.iter().zip(&whole.tags).filter(|(_, t)| t.usage == USE_EXIT).map(|(s, _)| s.clone()).collect();
    // what is dug: the boxes (their tracks and the tunnels a way past their ends), escalators and
    // the passages of links not planned again now
    let names: Vec<&str> = STATION_LINKS.iter().map(|s| s.name).filter(|n| only.is_empty() || only.iter().any(|o| o == n)).collect();
    let mine = |i: usize| {
        let t = &u.tags[i];
        t.link > 0 && t.form != FORM_CROSS && names.contains(&depth_key(&m.names[t.name as usize - 1]).as_str()) && matches!(u.links[t.link as usize - 1].kind, Kind::Passage | Kind::Drop)
    };
    let mut full = Vec::new();
    for (i, s) in u.spaces.iter().enumerate() {
        if mine(i) {
            continue;
        }
        if s.kind == PLATFORM {
            full.push(Space { hx: s.hx.max(SIDE_HALF_W) - 0.2, y0: s.y0 - 1.4, y1: s.y0 - 1.4, clear: s.clear + 1.4, hz: s.hz + 40.0, ..s.clone() });
        } else {
            full.push(s.clone());
        }
    }
    for f in u.features.chunks(7).filter(|f| f[0] == F_ESCALATOR) {
        full.push(Space { c: [f[1], f[3]], yaw: f[4], hx: 1.15, hz: f[5] * 0.5, y0: f[2], y1: f[2] + f[6], clear: 3.0, kind: PLAT_STAIR, level: 1, open_start: false, outline: None });
    }
    let mut out = Vec::new();
    for row in STATION_LINKS.iter().filter(|s| names.contains(&s.name)) {
        let of = |line: u8| halls.iter().find(|h| h.line == line && depth_key(&m.names[h.name as usize]) == row.name);
        let mut extra: Vec<Space> = Vec::new();
        for (i, l) in row.links.iter().enumerate().filter(|(_, l)| matches!(l.kind, Kind::Passage | Kind::Drop)) {
            let (Some(a), Some(b)) = (of(l.a), of(l.b)) else {
                out.push((row.name, i, None));
                continue;
            };
            let foot = drop_foot(a, b);
            let (a, shaft) = if l.kind == Kind::Drop { (&foot, (a.y - b.py) * 2.0 + 15.0) } else { (a, 0.0) };
            let l = &LinkRow { walk: (l.walk - shaft).max(0.0), ..*l };
            // the passage's real length, or what is left of the whole walk's when the parts inside
            // the two boxes are taken off (which depend on where the doors come to be)
            let mut want = if l.len > 0.0 { l.len } else { (l.walk - 50.0).max(1.0) };
            let mut p = plan_link(&u, &full, &exits, a, b, l, want, &extra);
            for _ in 0..2 {
                let Some(q) = p.as_ref().filter(|q| l.len == 0.0 && l.walk > 0.0 && (length(&q.path) + q.inside - l.walk).abs() > 5.0) else { break };
                let next = (l.walk - q.inside).max(1.0);
                if next < q.shortest && want < q.shortest || (next - want).abs() < 2.0 {
                    break;
                }
                want = next;
                p = plan_link(&u, &full, &exits, a, b, l, want, &extra).or(p);
            }
            if let Some(p) = &p {
                for w in p.path.windows(2) {
                    extra.push(Space { y1: w[1][2], ..rect_between([w[0][0], w[0][1]], [w[1][0], w[1][1]], l.hw + SIDE, w[0][2], CORRIDOR, 0, if w[0][2] == w[1][2] { l.hw } else { 0.0 }) });
                }
            }
            eprintln!("{} {}-{}: {}", row.name, l.a, l.b, p.as_ref().map_or("no way".into(), |p| format!("{:.0} m, inside {:.0}", length(&p.path), p.inside)));
            out.push((row.name, i, p));
        }
    }
    out
}
