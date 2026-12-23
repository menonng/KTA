//! Faults of the streets at grade, over the whole map (about a minute): what the road mesh, the
//! pavements, the lane marks and the crossings do where ways meet. Everything is measured on what
//! is drawn (the road-cell triangles rasterised at 0.25 m, the decals of `World::lane_marks_cell`,
//! the crossings and stop lines of `Props`), not on the rules that made it.
//!
//! Usage: junctioncheck <tiles_dir> <region> [out.csv]          count; every place in the csv
//!        junctioncheck <tiles_dir> <region> at <half> <out_dir> <x,z> [<x,z> ...]   pictures (ppm)
use kta_core::data::{road, ONEWAY};
use kta_core::geom::{closest_on_segment, dist2, P2};
use kta_core::lanes::{self, tile, STRIDE};
use kta_core::stream::CELL;
use std::collections::{BTreeMap, HashMap};

const RES: f32 = 0.25;
/// raster bits
const CAR: u8 = 1;
const PAVE: u8 = 2;
const FOOT: u8 = 4;
/// inside the round-ended strip of some carriageway: asphalt is expected
const WANT: u8 = 8;
const SEEN: u8 = 16;
const BUILT: u8 = 32;

fn car(kind: u8) -> bool {
    !matches!(kind & !ONEWAY, road::FOOTWAY | road::PEDESTRIAN)
}

fn unit(a: P2, b: P2) -> P2 {
    let d = [b[0] - a[0], b[1] - a[1]];
    let l = d[0].hypot(d[1]).max(1e-6);
    [d[0] / l, d[1] / l]
}

struct Raster {
    lo: P2,
    n: usize,
    px: Vec<u8>,
    /// Triangles facing down (not drawn: the material shows front faces): place, m2, kind.
    down: Vec<(P2, f32, u8)>,
}

impl Raster {
    fn new(lo: P2, size: f32) -> Raster {
        let n = (size / RES).round() as usize;
        Raster { lo, n, px: vec![0; n * n], down: Vec::new() }
    }
    fn at(&self, p: P2) -> u8 {
        let (i, j) = (((p[0] - self.lo[0]) / RES).floor(), ((p[1] - self.lo[1]) / RES).floor());
        if i < 0.0 || j < 0.0 || i as usize >= self.n || j as usize >= self.n {
            return 0;
        }
        self.px[j as usize * self.n + i as usize]
    }
    /// Convex polygon, pixel centres inside.
    fn poly(&mut self, p: &[P2], bit: u8) {
        let (mut z0, mut z1) = (f32::MAX, f32::MIN);
        for q in p {
            z0 = z0.min(q[1]);
            z1 = z1.max(q[1]);
        }
        let n = self.n as f32;
        let j0 = ((z0 - self.lo[1]) / RES - 0.5).ceil().max(0.0);
        let j1 = ((z1 - self.lo[1]) / RES - 0.5).floor().min(n - 1.0);
        let mut j = j0;
        while j <= j1 {
            let z = self.lo[1] + (j + 0.5) * RES;
            let (mut x0, mut x1) = (f32::MAX, f32::MIN);
            for k in 0..p.len() {
                let (a, b) = (p[k], p[(k + 1) % p.len()]);
                if (a[1] <= z) != (b[1] <= z) {
                    let x = a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]);
                    x0 = x0.min(x);
                    x1 = x1.max(x);
                }
            }
            if x0 <= x1 {
                let i0 = ((x0 - self.lo[0]) / RES - 0.5).ceil().max(0.0) as usize;
                let i1 = ((x1 - self.lo[0]) / RES - 0.5).floor().min(n - 1.0);
                if i1 >= 0.0 {
                    let row = j as usize * self.n;
                    for i in i0..=(i1 as usize) {
                        self.px[row + i] |= bit;
                    }
                }
            }
            j += 1.0;
        }
    }
    fn disc(&mut self, c: P2, r: f32, bit: u8) {
        let q: Vec<P2> = (0..20).map(|k| (k as f32 / 20.0 * std::f32::consts::TAU).sin_cos()).map(|(s, k)| [c[0] + r * k, c[1] + r * s]).collect();
        self.poly(&q, bit);
    }
    /// Connected pieces of the pixels `on` (4-neighbours): (pixels, a pixel of it, touches the
    /// raster's border, mean pixel).
    fn pieces(&mut self, on: impl Fn(u8) -> bool, max: usize) -> Vec<(usize, P2, bool)> {
        let n = self.n;
        let mut out = Vec::new();
        let mut stack = Vec::new();
        for v in self.px.iter_mut() {
            *v &= !SEEN;
        }
        for s in 0..n * n {
            if self.px[s] & SEEN != 0 || !on(self.px[s]) {
                continue;
            }
            self.px[s] |= SEEN;
            stack.push(s);
            let (mut c, mut edge, mut sx, mut sz) = (0usize, false, 0.0f64, 0.0f64);
            while let Some(i) = stack.pop() {
                c += 1;
                let (x, z) = (i % n, i / n);
                sx += x as f64;
                sz += z as f64;
                edge |= x == 0 || z == 0 || x == n - 1 || z == n - 1;
                let mut go = |k: usize| {
                    if self.px[k] & SEEN == 0 && on(self.px[k]) {
                        self.px[k] |= SEEN;
                        stack.push(k);
                    }
                };
                if x > 0 {
                    go(i - 1)
                }
                if x + 1 < n {
                    go(i + 1)
                }
                if z > 0 {
                    go(i - n)
                }
                if z + 1 < n {
                    go(i + n)
                }
            }
            if c <= max {
                let m = [self.lo[0] + (sx / c as f64) as f32 * RES, self.lo[1] + (sz / c as f64) as f32 * RES];
                out.push((c, m, edge));
            }
        }
        out
    }
}

fn load(dir: &str, region: &str) -> kta_core::World {
    let mut parts: Vec<Vec<u8>> = Vec::new();
    let mut names: Vec<_> = std::fs::read_dir(dir).unwrap().map(|e| e.unwrap().path()).filter(|p| p.file_name().unwrap().to_string_lossy().starts_with(&format!("{region}_"))).collect();
    names.sort();
    for p in names {
        parts.push(std::fs::read(&p).unwrap());
    }
    let mut out = b"KTAM".to_vec();
    out.extend((parts.len() as u32).to_le_bytes());
    for p in &parts {
        out.extend((p.len() as u32).to_le_bytes());
    }
    for p in &parts {
        out.extend(p);
    }
    kta_core::World::new(&out, 20261127, 0).unwrap()
}

/// The street surfaces of one streaming cell as drawn.
fn surface(w: &kta_core::World, k: (i32, i32), degree: &HashMap<(i32, i32), (u8, f32, f32)>) -> Raster {
    let m = &w.map;
    let lo = [k.0 as f32 * CELL, k.1 as f32 * CELL];
    let hi = [lo[0] + CELL, lo[1] + CELL];
    let mut ra = Raster::new(lo, CELL);
    let empty = Vec::new();
    let ids = w.cells.roads.get(&k).unwrap_or(&empty);
    let mut rb = kta_core::mesh::RoadBuf::default();
    for &i in ids {
        kta_core::mesh::road_ribbon(&mut rb, m, i as usize, Some(ids));
    }
    kta_core::mesh::joint_fill(&mut rb, m, ids, Some(([lo[0] - 32.0, lo[1] - 32.0], [hi[0] + 32.0, hi[1] + 32.0])));
    kta_core::kerb::build_some(m, ids, &[], Some(&mut rb), Some((lo, hi)));
    for t in rb.idx.chunks_exact(3) {
        let v = |i: u32| {
            let i = i as usize * 3;
            [rb.pos[i], rb.pos[i + 1], rb.pos[i + 2]]
        };
        let (a, b, c) = (v(t[0]), v(t[1]), v(t[2]));
        if a[1].abs().max(b[1].abs()).max(c[1].abs()) > 0.6 {
            continue; // a deck or a cutting
        }
        let kind = (rb.attr[t[0] as usize * 4 + 2] as u32 & 15) as u8;
        let bit = match kind {
            kta_core::kerb::SIDEWALK => PAVE,
            kta_core::kerb::KERB | kta_core::kerb::SKIRT => continue,
            road::FOOTWAY | road::PEDESTRIAN => FOOT,
            _ => CAR,
        };
        let (e, g) = ([b[0] as f64 - a[0] as f64, b[2] as f64 - a[2] as f64], [c[0] as f64 - a[0] as f64, c[2] as f64 - a[2] as f64]);
        let up = g[0] * e[1] - g[1] * e[0]; // twice the area, positive facing up
        if up < -2e-3 {
            let p = [(a[0] + b[0] + c[0]) / 3.0, (a[2] + b[2] + c[2]) / 3.0];
            if p[0] >= lo[0] && p[0] < hi[0] && p[1] >= lo[1] && p[1] < hi[1] {
                ra.down.push((p, (-up * 0.5) as f32, bit));
            }
            continue;
        }
        ra.poly(&[[a[0], a[2]], [b[0], b[2]], [c[0], c[2]]], bit);
    }
    for &i in ids {
        let r = &m.roads[i as usize];
        if !car(r.kind) || m.road_profile(i as usize).is_some() {
            continue;
        }
        let h = r.width * 0.5 - 0.15;
        let n = r.pts.len();
        for s in r.pts.windows(2) {
            let t = unit(s[0], s[1]);
            let q = [t[1] * h, -t[0] * h];
            ra.poly(&[[s[0][0] + q[0], s[0][1] + q[1]], [s[1][0] + q[0], s[1][1] + q[1]], [s[1][0] - q[0], s[1][1] - q[1]], [s[0][0] - q[0], s[0][1] - q[1]]], WANT);
        }
        for (k, p) in r.pts.iter().enumerate() {
            // (a dead end stays square, and so does a wide road's end on a narrower one)
            let e = degree.get(&key(*p)).copied().unwrap_or_default();
            if (k > 0 && k + 1 < n) || e.0 >= 2 {
                ra.disc(*p, h.min(e.2 - 0.15), WANT);
            }
        }
    }
    if let Some(l) = w.cells.buildings.get(&k) {
        for &i in l {
            // (a rough box is enough: only whether a bare piece holds a building)
            let c = kta_core::geom::centroid(&m.buildings[i as usize].pts);
            ra.disc(c, 1.0, BUILT);
        }
    }
    ra
}

fn key(p: P2) -> (i32, i32) {
    ((p[0] * 10.0).round() as i32, (p[1] * 10.0).round() as i32)
}

/// Roads near a point: carriageway segments on a 16 m grid.
struct Near<'a> {
    m: &'a kta_core::data::MapData,
    g: HashMap<(i32, i32), Vec<(u32, u32)>>,
}

impl<'a> Near<'a> {
    fn new(m: &'a kta_core::data::MapData) -> Near<'a> {
        let mut g: HashMap<(i32, i32), Vec<(u32, u32)>> = HashMap::new();
        for (i, r) in m.roads.iter().enumerate() {
            if !lanes::marked(r.kind) {
                continue;
            }
            let h = r.width * 0.5 + 1.0;
            for (s, w) in r.pts.windows(2).enumerate() {
                let c = |v: f32| (v / 16.0).floor() as i32;
                for z in c(w[0][1].min(w[1][1]) - h)..=c(w[0][1].max(w[1][1]) + h) {
                    for x in c(w[0][0].min(w[1][0]) - h)..=c(w[0][0].max(w[1][0]) + h) {
                        g.entry((x, z)).or_default().push((i as u32, s as u32));
                    }
                }
            }
        }
        Near { m, g }
    }
    /// Marked carriageways holding `p` at least `inset` from their edge: (road, tangent, signed
    /// distance right of the centre line).
    fn over(&self, p: P2, inset: f32) -> Vec<(u32, P2, f32)> {
        let mut out: Vec<(u32, P2, f32)> = Vec::new();
        let k = ((p[0] / 16.0).floor() as i32, (p[1] / 16.0).floor() as i32);
        for &(i, s) in self.g.get(&k).map_or(&[][..], |v| v) {
            let r = &self.m.roads[i as usize];
            let (a, b) = (r.pts[s as usize], r.pts[s as usize + 1]);
            let (c, _) = closest_on_segment(p, a, b);
            let h = r.width * 0.5 - inset;
            if h <= 0.0 || dist2(c, p) > h * h || self.m.road_lift(i as usize, c).abs() > 0.6 {
                continue;
            }
            let t = unit(a, b);
            let off = (p[0] - a[0]) * -t[1] + (p[1] - a[1]) * t[0];
            match out.iter_mut().find(|o| o.0 == i) {
                Some(o) if o.2.abs() > off.abs() => *o = (i, t, off),
                Some(_) => {}
                None => out.push((i, t, off)),
            }
        }
        out
    }
}

struct Faults(BTreeMap<&'static str, (f64, Vec<(f32, P2)>)>);

impl Faults {
    fn add(&mut self, k: &'static str, p: P2, size: f32) {
        let e = self.0.entry(k).or_default();
        e.0 += size as f64;
        e.1.push((size, p));
    }
}

fn main() {
    let a: Vec<String> = std::env::args().collect();
    let t0 = std::time::Instant::now();
    let w = load(&a[1], &a[2]);
    let m = &w.map;
    eprintln!("map ready {:.1} s", t0.elapsed().as_secs_f32());
    // arms at each vertex and the two widest half widths
    let mut degree: HashMap<(i32, i32), (u8, f32, f32)> = HashMap::new();
    for (i, r) in m.roads.iter().enumerate().filter(|(_, r)| car(r.kind) && r.pts.len() > 1) {
        for (k, p) in r.pts.iter().enumerate() {
            if m.road_lift(i, *p).abs() > 0.05 {
                continue; // (a deck's or a cutting's end is crate::roadlevel's)
            }
            let e = degree.entry(key(*p)).or_default();
            for _ in 0..if k == 0 || k + 1 == r.pts.len() { 1 } else { 2 } {
                e.0 += 1;
                let h = r.width * 0.5;
                (e.1, e.2) = if h > e.1 { (h, e.1) } else { (e.1, e.2.max(h)) };
            }
        }
    }
    if a.get(3).is_some_and(|s| s == "at") {
        let half: f32 = a[4].parse().unwrap();
        for s in &a[6..] {
            let (x, z) = s.split_once(',').unwrap();
            let c = [x.parse::<f32>().unwrap(), z.parse::<f32>().unwrap()];
            picture(&w, &degree, c, half, &format!("{}/{:.0}_{:.0}.ppm", a[5], c[0], c[1]));
        }
        return;
    }
    let mut f = Faults(BTreeMap::new());

    // ---- surfaces: holes, slivers of ground and pavement, pavement under the lanes
    let px = RES * RES;
    for k in w.cells.list() {
        let mut ra = surface(&w, k, &degree);
        for (p, a2, _) in std::mem::take(&mut ra.down) {
            f.add("street triangle facing down, so not drawn (m2)", p, a2);
        }
        for (n, p, _) in ra.pieces(|v| v & WANT != 0 && v & (CAR | PAVE | FOOT) == 0, usize::MAX) {
            if n as f32 * px >= 0.25 {
                f.add("hole in the carriageway where ways meet (m2)", p, n as f32 * px);
            }
        }
        for (n, p, edge) in ra.pieces(|v| v & (CAR | PAVE | FOOT) == 0, 640) {
            if !edge && n as f32 * px >= 0.25 && ra.at(p) & BUILT == 0 {
                f.add("bare ground sliver under 40 m2 shut in by roads (m2)", p, n as f32 * px);
            }
        }
        for (n, p, edge) in ra.pieces(|v| v & PAVE != 0 && v & CAR == 0, 128) {
            if !edge && n as f32 * px >= 0.12 {
                f.add("pavement piece under 8 m2 (m2)", p, n as f32 * px);
            }
        }
    }
    eprintln!("surfaces {:.1} s", t0.elapsed().as_secs_f32());

    // ---- marks
    let near = Near::new(m);
    let cw: Vec<&[f32]> = w.props.crosswalks.chunks_exact(5).collect();
    let mut cwg: HashMap<(i32, i32), Vec<usize>> = HashMap::new();
    let g32 = |p: P2| ((p[0] / 32.0).floor() as i32, (p[1] / 32.0).floor() as i32);
    for (i, c) in cw.iter().enumerate() {
        cwg.entry(g32([c[0], c[1]])).or_default().push(i);
    }
    // crossings near p: (index, along the road from the junction outwards, sideways)
    let on_cw = |p: P2| -> Vec<(usize, f32, f32)> {
        let k = g32(p);
        let mut v = Vec::new();
        for z in -1..=1 {
            for x in -1..=1 {
                for &i in cwg.get(&(k.0 + x, k.1 + z)).map_or(&[][..], |v| v) {
                    let c = cw[i];
                    let (sn, cs) = c[2].sin_cos();
                    let d = [p[0] - c[0], p[1] - c[1]];
                    v.push((i, d[0] * sn + d[1] * cs, d[0] * cs - d[1] * sn));
                }
            }
        }
        v
    };
    for c in &cw {
        // a crossing whose band lies in the lanes of a road it does not cross
        let (sn, cs) = c[2].sin_cos();
        let mut bad = 0;
        for k in -4..=4 {
            let o = k as f32 / 4.0 * (c[3] * 0.5 - 0.8);
            for e in [-1.2f32, 1.2] {
                let p = [c[0] + cs * o + sn * e, c[1] - sn * o + cs * e];
                bad += near.over(p, 0.8).iter().any(|(_, t, _)| (t[0] * sn + t[1] * cs).abs() < 0.7) as usize;
            }
        }
        if bad >= 3 {
            f.add("crossing lying in the lanes of the road it runs beside (of 18 samples)", [c[0], c[1]], bad as f32);
        }
    }
    // stop lines: (x, z, travel direction, width, who)
    let mut stops: Vec<(P2, P2, f32, u8)> = w.props.stop_lines.chunks_exact(4).map(|s| ([s[0], s[1]], [-s[2].sin(), -s[2].cos()], s[3], 0)).collect();
    let mut arrows: Vec<(P2, P2, f32)> = Vec::new();
    let (mut lines_m, mut arrow_n) = (0.0f64, 0usize);
    // one decal list per cell; the arrows and stop lines are looked at after
    let mut leans: HashMap<(i32, i32), Vec<P2>> = HashMap::new();
    let mut over_x: HashMap<(i32, i32), (f32, P2)> = HashMap::new();
    let mut over_cw: HashMap<(i32, i32), (f32, P2)> = HashMap::new();
    let mut off_road: HashMap<(i32, i32), (f32, P2)> = HashMap::new();
    let mut inside: HashMap<(i32, i32), (f32, P2)> = HashMap::new();
    for k in w.cells.list() {
        let mut ra: Option<Raster> = None;
        for d in w.lane_marks_cell(k.0, k.1).chunks_exact(STRIDE) {
            let (p, t, l) = ([d[0], d[2]], [d[3].sin(), d[3].cos()], d[5]);
            if d[6] >= tile::GUIDE_PINK || d[1].abs() > 0.6 {
                continue;
            }
            if d[6] >= tile::AHEAD {
                arrows.push((p, t, d[6]));
                arrow_n += 1;
                continue;
            }
            if (d[4] - 0.45).abs() < 1e-3 {
                stops.push((p, [0.0, 0.0], l, 1));
                continue;
            }
            if d[4] > 0.2 {
                continue; // gore hatching
            }
            lines_m += l as f64;
            let g = |h: &mut HashMap<(i32, i32), (f32, P2)>| {
                let e = h.entry(g32(p)).or_insert((0.0, p));
                e.0 += l;
            };
            let on = near.over(p, 0.8);
            if d[4] < 0.17 && !on.is_empty() && on.iter().all(|(_, u, _)| (0.026..0.42).contains(&(u[0] * t[1] - u[1] * t[0]).abs())) {
                leans.entry(g32(p)).or_default().push(p);
            }
            if on.iter().any(|(_, u, _)| (u[0] * t[0] + u[1] * t[1]).abs() < 0.8) {
                g(&mut over_x);
            } else if on.len() >= 2 {
                // over the lanes of a road alongside, away from its own lines
                let stray = on.iter().any(|&(i, u, off)| {
                    let (r, pl) = (&m.roads[i as usize], lanes::plan(m, i as usize));
                    let c = u[0] * t[0] + u[1] * t[1];
                    if c.abs() < 0.8 {
                        return false;
                    }
                    // (two one-way carriageways against each other share a yellow line along the
                    // middle of what they overlap)
                    if d[6] == tile::YELLOW && r.kind & ONEWAY != 0 {
                        let deep = r.width * 0.5 - off.abs();
                        if on.iter().any(|&(o, u2, off2)| {
                            let q = &m.roads[o as usize];
                            o != i && q.kind & ONEWAY != 0 && u[0] * u2[0] + u[1] * u2[1] < 0.0 && (q.width * 0.5 - off2.abs() - deep).abs() < 0.8
                        }) {
                            return false;
                        }
                    }
                    let own: Vec<f32> = if r.kind & ONEWAY != 0 { (1..pl.fwd).map(|k| -r.width * 0.5 + pl.margin + k as f32 * pl.lane_w).collect() } else { (0..pl.fwd).flat_map(|k| [1.0f32, -1.0].map(|s| s * (pl.gap * 0.5 + k as f32 * pl.lane_w))).collect() };
                    own.iter().all(|o| (o - off).abs() > 0.6)
                });
                if stray {
                    g(&mut inside);
                }
            }
            if on_cw(p).iter().any(|&(i, al, sd)| al.abs() < cw[i][4] * 0.5 && sd.abs() < cw[i][3] * 0.5 - 0.5) {
                g(&mut over_cw);
            }
            let ra = ra.get_or_insert_with(|| surface(&w, k, &degree));
            // (a deck's or a cutting's own lines lie on asphalt drawn elsewhere)
            if ra.at(p) & CAR == 0 && d[1].abs() < 0.12 {
                g(&mut off_road);
            }
        }
    }
    for (h, n) in [
        (over_x, "line through a crossing road's lanes (m)"),
        (inside, "line inside the lanes of a road alongside (m)"),
        (over_cw, "line over a pedestrian crossing (m)"),
        (off_road, "line off the asphalt (m)"),
    ] {
        for (_, (l, p)) in h {
            if l >= 1.0 {
                f.add(n, p, l);
            }
        }
    }
    eprintln!("marks {:.1} s", t0.elapsed().as_secs_f32());
    let mut sg: HashMap<(i32, i32), Vec<usize>> = HashMap::new();
    for (i, s) in stops.iter().enumerate() {
        sg.entry(g32(s.0)).or_default().push(i);
    }
    let net = lanes::Net::new(m, None);
    // vertices with three marked arms or more
    let mut forks: HashMap<(i32, i32), Vec<P2>> = HashMap::new();
    for p in m.roads.iter().filter(|r| lanes::marked(r.kind)).flat_map(|r| &r.pts) {
        if net.at(*p).len() > 1 && net.marked_arms(m, *p) >= 3 {
            forks.entry(g32(*p)).or_default().push(*p);
        }
    }
    for (i, s) in stops.iter().enumerate() {
        // (measured against the traffic's own direction where it is known: both ways of a street stop
        // on the near side of a crossing between junctions)
        let mut c = on_cw(s.0);
        for e in &mut c {
            let (sn, cs) = cw[e.0][2].sin_cos();
            if s.1[0] * sn + s.1[1] * cs > 0.0 {
                e.1 = -e.1;
            }
        }
        // on a crossing's band, or between it and its junction
        if c.iter().any(|&(k, al, sd)| al.abs() < cw[k][4] * 0.5 + 0.1 && sd.abs() < cw[k][3] * 0.5) {
            f.add("stop line on a pedestrian crossing", s.0, 1.0);
        } else if c.iter().any(|&(k, al, sd)| al < 0.0 && al > -12.0 && sd.abs() < cw[k][3] * 0.5) && !c.iter().any(|&(k, al, sd)| (1.8..6.0).contains(&al) && sd.abs() < cw[k][3] * 0.5) {
            f.add("stop line past the crossing, on the junction side", s.0, 1.0);
        }
        // (the decal's direction is not stored: only the place of its own road counts)
        if s.3 == 1 {
            let k = g32(s.0);
            let twin = (-1..=1).flat_map(|z| (-1..=1).map(move |x| (k.0 + x, k.1 + z))).filter_map(|k| sg.get(&k)).flatten().any(|&o| {
                let q = &stops[o];
                if o == i || q.3 != 0 {
                    return false;
                }
                let d = [s.0[0] - q.0[0], s.0[1] - q.0[1]];
                let (al, sd) = (d[0] * q.1[0] + d[1] * q.1[1], d[0] * q.1[1] - d[1] * q.1[0]);
                al.abs() < 14.0 && sd.abs() < q.2 * 0.5
            });
            if twin {
                f.add("two stop lines on one approach", s.0, 1.0);
            }
            // where no marked road crosses: an alley or a driveway joins there
            if !(-1..=1).flat_map(|z| (-1..=1).map(move |x| (k.0 + x, k.1 + z))).filter_map(|k| forks.get(&k)).flatten().any(|q| dist2(*q, s.0) < 24.0 * 24.0) && !c.iter().any(|&(k, al, sd)| al.abs() < 14.0 && sd.abs() < cw[k][3] * 0.5) {
                f.add("stop line where only an alley joins", s.0, 1.0);
            }
        }
    }
    // ---- arrows against the turns there are
    for (p, t, tl) in &arrows {
        let Some(&(on, _, _)) = near.over(*p, 0.2).iter().max_by(|a, b| (a.1[0] * t[0] + a.1[1] * t[1]).abs().total_cmp(&(b.1[0] * t[0] + b.1[1] * t[1]).abs())) else { continue };
        let Some((e, _)) = net.exits_ahead(m, on, *p, *t, 70.0) else {
            f.add("turn arrow with no junction ahead", *p, 1.0);
            continue;
        };
        let need = match *tl {
            tile::LEFT => lanes::LEFT_TURN,
            tile::AHEAD => lanes::STRAIGHT,
            tile::AHEAD_LEFT => lanes::STRAIGHT | lanes::LEFT_TURN,
            tile::AHEAD_RIGHT => lanes::STRAIGHT | lanes::RIGHT_TURN,
            tile::RIGHT => lanes::RIGHT_TURN,
            _ => lanes::LEFT_TURN | lanes::RIGHT_TURN,
        };
        if e & need != need {
            f.add("turn arrow pointing where there is no way", *p, 1.0);
        }
        if on_cw(*p).iter().any(|&(k, al, sd)| al.abs() < cw[k][4] * 0.5 + 2.5 && sd.abs() < cw[k][3] * 0.5) {
            f.add("turn arrow on a pedestrian crossing", *p, 1.0);
        }
        if near.over(*p, 0.5).iter().any(|(_, u, _)| (u[0] * t[0] + u[1] * t[1]).abs() < 0.8) {
            f.add("turn arrow in a crossing road", *p, 1.0);
        }
    }

    // ---- lane counts at plain joints
    let mut lane_joints = 0;
    // eased: a line leaning against its road by 1.5 to 25 degrees (a taper) within 32 m
    let eased = |e: P2| {
        let k = g32(e);
        (-1..=1).flat_map(|z| (-1..=1).map(move |x| (k.0 + x, k.1 + z))).filter_map(|k| leans.get(&k)).flatten().any(|q| dist2(*q, e) < 32.0 * 32.0)
    };
    for (i, r) in m.roads.iter().enumerate() {
        if !lanes::marked(r.kind) || r.pts.len() < 2 || m.road_profile(i).is_some() {
            continue;
        }
        let e = r.pts[r.pts.len() - 1];
        if degree.get(&key(e)).map(|d| d.0) != Some(2) {
            continue;
        }
        let Some(o) = net.at(e).iter().map(|q| q.0 as usize).find(|&o| o != i) else { continue };
        if !lanes::marked(m.roads[o].kind) || (m.roads[o].kind ^ r.kind) & ONEWAY != 0 {
            continue;
        }
        lane_joints += 1;
        let (p, q) = (lanes::plan(m, i), lanes::plan(m, o));
        if (p.fwd, p.back) != (q.fwd, q.back) {
            if !eased(e) {
                f.add("lane count jumps at a plain joint without a taper", e, (p.fwd as f32 - q.fwd as f32).abs());
            }
        } else if (p.lane_w * p.fwd as f32 - q.lane_w * q.fwd as f32).abs() > 1.0 && !eased(e) {
            f.add("carriageway edge jumps over 1 m at a plain joint", e, (r.width - m.roads[o].width).abs());
        }
    }

    // ---- roundabouts
    let rb = lanes::roundabouts(m);
    for r in &rb {
        if w.ground_height(r.c) < 0.05 {
            f.add("roundabout without a circular island (radius m)", r.c, r.r);
        }
    }

    // ---- the paths of the traffic: lanes and the curves joining them (render/traffic.ts)
    let ln = traffic_lanes(m);
    let mut kerbed = 0.0;
    let mut turns = 0;
    let raised = |p: P2| w.ground_height(p) > 0.05;
    let mut order: Vec<usize> = (0..ln.len()).collect();
    order.sort_by_key(|&i| kta_core::stream::cell_of(ln[i].0[0]));
    let mut starts: HashMap<(i32, i32), Vec<usize>> = HashMap::new();
    for (i, l) in ln.iter().enumerate() {
        starts.entry(g32(l.0[0])).or_default().push(i);
    }
    for &i in &order {
        let l = &ln[i];
        let mut run = 0.0;
        for s in l.0.windows(2) {
            let (t, len) = (unit(s[0], s[1]), dist2(s[0], s[1]).sqrt());
            let mut d = 0.0;
            while d < len {
                let p = [s[0][0] + t[0] * d, s[0][1] + t[1] * d];
                if [-0.85f32, 0.85].iter().any(|o| raised([p[0] - t[1] * o, p[1] + t[0] * o])) {
                    run += 1.0;
                    if run == 1.0 {
                        f.add("pavement or platform in a traffic lane", p, 1.0);
                    }
                }
                d += 1.0;
            }
        }
        kerbed += run;
        let n = l.0.len();
        let (e, dir) = (l.0[n - 1], unit(l.0[n - 2], l.0[n - 1]));
        let k = g32(e);
        for b in (-1..=1).flat_map(|z| (-1..=1).map(move |x| (k.0 + x, k.1 + z))).filter_map(|k| starts.get(&k)).flatten() {
            let q = &ln[*b];
            let s = q.0[0];
            let bd = unit(q.0[0], q.0[1]);
            let d = dist2(e, s).sqrt();
            if *b == i || !(1.0..=30.0).contains(&d) || dir[0] * bd[0] + dir[1] * bd[1] < -0.3 || (s[0] - e[0]) * dir[0] + (s[1] - e[1]) * dir[1] < 0.5 {
                continue;
            }
            turns += 1;
            let c = d * 0.42;
            let (c1, c2) = ([e[0] + dir[0] * c, e[1] + dir[1] * c], [s[0] - bd[0] * c, s[1] - bd[1] * c]);
            let mut hit = 0;
            for u in 1..20 {
                let u = u as f32 / 20.0;
                let v = 1.0 - u;
                let g = |a: usize| v * v * v * e[a] + 3.0 * v * v * u * c1[a] + 3.0 * v * u * u * c2[a] + u * u * u * s[a];
                hit += raised([g(0), g(1)]) as usize;
            }
            if hit >= 2 {
                f.add("turning path of the traffic over a pavement", [(e[0] + s[0]) * 0.5, (e[1] + s[1]) * 0.5], hit as f32);
            }
        }
    }

    println!("roads {}, crossings {}, stop lines {}, line decals {:.0} km, arrows {}, plain joints {}, roundabouts {}, lanes {} ({:.0} m under pavement), turning paths {}", m.roads.len(), cw.len(), stops.len(), lines_m / 1000.0, arrow_n, lane_joints, rb.len(), ln.len(), kerbed, turns);
    let mut rows = String::new();
    for (k, (sum, v)) in f.0.iter_mut() {
        v.sort_by(|a, b| b.0.total_cmp(&a.0));
        let top: Vec<String> = v.iter().take(4).map(|s| format!("({:.0},{:.0}) {:.1}", s.1[0], s.1[1], s.0)).collect();
        println!("{:>7}  {:<64} sum {:>9.1}   {}", v.len(), k, sum, top.join("  "));
        for s in v.iter() {
            rows += &format!("{k};{:.1};{:.1};{:.2}\n", s.1[0], s.1[1], s.0);
        }
    }
    // junctions with several faults: where to look first
    let mut hot: HashMap<(i32, i32), (f32, P2, usize)> = HashMap::new();
    for (sum, v) in f.0.values() {
        let mean = (*sum as f32 / v.len() as f32).max(1e-3);
        for s in v {
            let e = hot.entry(((s.1[0] / 60.0).floor() as i32, (s.1[1] / 60.0).floor() as i32)).or_insert((0.0, s.1, 0));
            e.0 += (s.0 / mean).min(3.0);
            e.2 += 1;
        }
    }
    let mut hot: Vec<_> = hot.into_values().collect();
    hot.sort_by(|a, b| b.0.total_cmp(&a.0));
    println!("most faults in 60 m: {}", hot.iter().take(24).map(|h| format!("{:.0},{:.0}({})", h.1[0], h.1[1], h.2)).collect::<Vec<_>>().join(" "));
    if let Some(p) = a.get(3) {
        std::fs::write(p, rows).unwrap();
    }
    eprintln!("done {:.1} s", t0.elapsed().as_secs_f32());
}

/// The lanes render/traffic.ts `buildLanes` drives (offset lines trimmed at both ends).
fn traffic_lanes(m: &kta_core::data::MapData) -> Vec<(Vec<P2>, u32)> {
    let mut out = Vec::new();
    for (i, r) in m.roads.iter().enumerate() {
        if !lanes::marked(r.kind) || r.pts.len() < 2 || m.road_profile(i).is_some() {
            continue;
        }
        let pl = lanes::plan(m, i);
        let end = (3.0 + r.width * 0.45).min(9.0);
        let one = r.kind & ONEWAY != 0;
        for rev in [false, true] {
            if one && rev {
                continue;
            }
            let pts: Vec<P2> = if rev { r.pts.iter().rev().copied().collect() } else { r.pts.clone() };
            for k in 0..pl.fwd {
                let off = if one { -r.width * 0.5 + pl.margin + (k as f32 + 0.5) * pl.lane_w } else { pl.gap * 0.5 + (k as f32 + 0.5) * pl.lane_w };
                let n = pts.len();
                let line: Vec<P2> = (0..n)
                    .map(|j| {
                        let a = if j > 0 { unit(pts[j - 1], pts[j]) } else { unit(pts[0], pts[1]) };
                        let b = if j + 1 < n { unit(pts[j], pts[j + 1]) } else { a };
                        let (na, nb) = ([-a[1], a[0]], [-b[1], b[0]]);
                        let s = [na[0] + nb[0], na[1] + nb[1]];
                        let l = s[0].hypot(s[1]).max(1e-4);
                        let q = [s[0] / l, s[1] / l];
                        let kk = off / (q[0] * na[0] + q[1] * na[1]).max(0.5);
                        [pts[j][0] + q[0] * kk, pts[j][1] + q[1] * kk]
                    })
                    .collect();
                if let Some(t) = trim(&line, end) {
                    out.push((t, i as u32));
                }
            }
        }
    }
    out
}

fn trim(p: &[P2], e: f32) -> Option<Vec<P2>> {
    let mut cum = vec![0.0f32];
    for s in p.windows(2) {
        cum.push(cum.last().unwrap() + dist2(s[0], s[1]).sqrt());
    }
    let len = *cum.last().unwrap();
    if len < 2.0 * e + 6.0 {
        return None;
    }
    let at = |s: f32| {
        let k = cum.iter().rposition(|&c| c <= s).unwrap().min(p.len() - 2);
        let u = (s - cum[k]) / (cum[k + 1] - cum[k]).max(1e-4);
        [p[k][0] + (p[k + 1][0] - p[k][0]) * u, p[k][1] + (p[k + 1][1] - p[k][1]) * u]
    };
    let mut out = vec![at(e)];
    out.extend(p.iter().zip(&cum).filter(|(_, &c)| c > e + 0.01 && c < len - e - 0.01).map(|(q, _)| *q));
    out.push(at(len - e));
    Some(out)
}

/// The streets round `c` from above, as drawn: asphalt dark, pavement light, crossings, lines,
/// arrows, stop lines (the signals' ones in orange), holes in red.
fn picture(w: &kta_core::World, degree: &HashMap<(i32, i32), (u8, f32, f32)>, c: P2, half: f32, path: &str) {
    const N: usize = 1000;
    let mut img = vec![0u8; N * N * 3];
    let s = 2.0 * half / N as f32;
    let cells: Vec<(i32, i32)> = {
        let f = |v: f32| (v / CELL).floor() as i32;
        (f(c[1] - half)..=f(c[1] + half)).flat_map(|z| (f(c[0] - half)..=f(c[0] + half)).map(move |x| (x, z))).collect()
    };
    let ras: Vec<_> = cells.iter().map(|&k| surface(w, k, degree)).collect();
    for j in 0..N {
        for i in 0..N {
            let p = [c[0] - half + (i as f32 + 0.5) * s, c[1] - half + (j as f32 + 0.5) * s];
            let k = kta_core::stream::cell_of(p);
            let Some(n) = cells.iter().position(|q| *q == k) else { continue };
            let v = ras[n].at(p);
            let col = if v & CAR != 0 { [70, 70, 74] } else if v & PAVE != 0 { [176, 170, 160] } else if v & WANT != 0 { [220, 40, 30] } else if v & FOOT != 0 { [128, 118, 100] } else { [84, 106, 76] };
            img[(j * N + i) * 3..][..3].copy_from_slice(&col);
        }
    }
    let mut quad = |p: P2, yaw: f32, wd: f32, ln: f32, col: [u8; 3], stripe: bool| {
        let (sn, cs) = yaw.sin_cos();
        let r = (wd.hypot(ln) * 0.5 / s) as i32 + 1;
        let (ci, cj) = (((p[0] - c[0] + half) / s) as i32, ((p[1] - c[1] + half) / s) as i32);
        for j in (cj - r).max(0)..(cj + r).min(N as i32) {
            for i in (ci - r).max(0)..(ci + r).min(N as i32) {
                let d = [c[0] - half + (i as f32 + 0.5) * s - p[0], c[1] - half + (j as f32 + 0.5) * s - p[1]];
                let (al, sd) = (d[0] * sn + d[1] * cs, d[0] * cs - d[1] * sn);
                if al.abs() < ln * 0.5 && sd.abs() < (wd * 0.5).max(s * 0.6) && (!stripe || (sd + 100.0).fract() < 0.5) {
                    img[(j as usize * N + i as usize) * 3..][..3].copy_from_slice(&col);
                }
            }
        }
    };
    for q in w.props.crosswalks.chunks_exact(5) {
        quad([q[0], q[1]], q[2], q[3] - 1.0, q[4], [235, 235, 235], true);
    }
    for q in w.props.stop_lines.chunks_exact(4) {
        quad([q[0], q[1]], q[2], q[3], 0.45, [255, 160, 40], false);
    }
    for &k in &cells {
        for d in w.lane_marks_cell(k.0, k.1).chunks_exact(STRIDE) {
            if d[1].abs() > 0.6 {
                continue;
            }
            let p = [d[0], d[2]];
            let (sn, cs) = d[3].sin_cos();
            // offset in the arrow's own frame: along, to the driver's left (+x of the decal)
            let o = |al: f32, lf: f32| [p[0] + sn * al + cs * lf, p[1] + cs * al - sn * lf];
            let white = [240, 240, 236];
            if d[6] < 1.5 {
                quad(p, d[3], d[4], d[5], if d[6] > 0.5 { [230, 180, 50] } else { white }, false);
            } else if d[6] < tile::GUIDE_PINK {
                let cyan = [120, 220, 255];
                quad(o(-1.0, 0.0), d[3], 0.3, 3.0, cyan, false);
                if matches!(d[6], tile::AHEAD | tile::AHEAD_LEFT | tile::AHEAD_RIGHT) {
                    quad(o(1.5, 0.0), d[3], 0.3, 2.4, cyan, false);
                    quad(o(1.9, 0.0), d[3], 0.9, 0.7, cyan, false);
                }
                let left = matches!(d[6], tile::LEFT | tile::AHEAD_LEFT) || d[6] == tile::LEFT_RIGHT;
                let right = matches!(d[6], tile::AHEAD_RIGHT) || d[6] == tile::RIGHT || d[6] == tile::LEFT_RIGHT;
                if left {
                    quad(o(0.5, 0.8), d[3], 1.4, 0.4, cyan, false);
                }
                if right {
                    quad(o(0.5, -0.8), d[3], 1.4, 0.4, cyan, false);
                }
            } else {
                quad(p, d[3], d[4], d[5], [226, 130, 160], false);
            }
        }
    }
    let mut out = format!("P6\n{N} {N}\n255\n").into_bytes();
    out.extend(img);
    std::fs::write(path, out).unwrap();
}
