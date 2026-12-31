// Walks between the platforms of every interchange with the game's floor and wall rules: for every
// pair of its lines, both ways, first with the fare gates shut (a transfer inside the gates), then
// with them open. Prints the shortest walk from platform to platform beside the real one, and ends
// with 1 if any pair is not joined, or one the table joins inside the gates only through them.
//   cargo run --release -p kta-core --example linkwalk -- web/public/data/tiles seoul [station ...]
// MIDDLE=1: also from the middle of each platform to the middle of the other (slow).
// WAYS=<file>: also writes every way walked (x, floor, z), for tools/checks/transfers.mjs.
// CHANGES=<file> (with PLANS=<folder> PLANS_ALL=1): writes the walks between the lines of the planned
// stations for route search (web/public/data/seoul.changes.json: "name|line|line": [metres,
// 1 inside the gates]). CHECK=<file>: compares with that file instead; more than 3 m off ends with 1.
// WALKS=<file>: also writes the walks of the table's links, for examples/linkplan.
use kta_core::station_links::{station_row, Kind};
use kta_core::{data, subway};
use std::collections::{BinaryHeap, HashMap};

const G: f32 = 0.5;

struct Net<'a> {
    u: &'a subway::Underground,
    cells: HashMap<(i32, i32), Vec<(f32, u32)>>,
    pts: Vec<([f32; 2], f32)>,
}

impl Net<'_> {
    fn node(&mut self, k: (i32, i32), y: f32) -> usize {
        let v = self.cells.entry(k).or_default();
        if let Some(n) = v.iter().find(|n| (n.0 - y).abs() < 0.6) {
            return n.1 as usize;
        }
        let i = self.pts.len();
        v.push((y, i as u32));
        self.pts.push(([k.0 as f32 * G, k.1 as f32 * G], y));
        i
    }
    /// One lattice step as the game takes it; None where a wall, a shut gate or no floor stops it.
    fn step(&self, i: usize, d: (i32, i32)) -> Option<((i32, i32), f32)> {
        let (p, mut y) = self.pts[i];
        let n = if d.0 != 0 && d.1 != 0 { 3 } else { 2 };
        let to = [p[0] + d.0 as f32 * G, p[1] + d.1 as f32 * G];
        for k in 1..=n {
            let w = [p[0] + (to[0] - p[0]) * k as f32 / n as f32, p[1] + (to[1] - p[1]) * k as f32 / n as f32];
            let mut q = w;
            self.u.grid(y).resolve(&mut q, 0.27);
            self.u.resolve_gates(&mut q, 0.27, y, f32::NEG_INFINITY);
            if (q[0] - w[0]).abs() + (q[1] - w[1]).abs() > 0.02 {
                return None;
            }
            y = self.u.floor(w, y)?;
        }
        Some((((to[0] / G).round() as i32, (to[1] / G).round() as i32), y))
    }
}

/// The two platforms' standing room of a box (one for an island): lattice points on them.
fn sides(u: &subway::Underground, p: &subway::Space) -> Vec<Vec<((i32, i32), f32)>> {
    let side = p.hx > 7.0;
    let mut v: Vec<Vec<((i32, i32), f32)>> = vec![Vec::new(); if side { 2 } else { 1 }];
    let r = p.hz + p.hx;
    let (cx, cz) = ((p.c[0] / G) as i32, (p.c[1] / G) as i32);
    let n = (r / G) as i32;
    for ix in cx - n..=cx + n {
        for iz in cz - n..=cz + n {
            let q = [ix as f32 * G, iz as f32 * G];
            let l = p.local(q);
            if l[0].abs() > p.hx - 0.3 || l[1].abs() > p.hz - 0.5 || (side && l[0].abs() < subway::SIDE_EDGE + 0.4) || u.floor(q, p.y0).is_none_or(|f| (f - p.y0).abs() > 0.05) {
                continue;
            }
            let mut c = q;
            u.grid(p.y0).resolve(&mut c, 0.27);
            if (c[0] - q[0]).abs() + (c[1] - q[1]).abs() < 0.02 {
                v[if side && l[0] > 0.0 { 1 } else { 0 }].push(((ix, iz), p.y0));
            }
        }
    }
    v
}

/// The lattice point of a platform's standing room nearest its middle that is not shut in (behind
/// a stair): one from which the platform's end is reached.
fn middle(u: &subway::Underground, part: &[((i32, i32), f32)], p: &subway::Space) -> Vec<((i32, i32), f32)> {
    let d = |k: &((i32, i32), f32)| (k.0 .0 as f32 * G - p.c[0]).hypot(k.0 .1 as f32 * G - p.c[1]);
    let mut v = part.to_vec();
    v.sort_by(|a, b| d(a).total_cmp(&d(b)));
    let end = vec![v[v.len() - 1]];
    v.iter().step_by(5).take(60).find(|q| walk(u, &[**q], &[end.clone()], 260.0, None)[0].is_some()).into_iter().copied().collect()
}

/// Shortest walk from the platform points `from` to each set in `to` (m; None: no way).
fn walk(u: &subway::Underground, from: &[((i32, i32), f32)], to: &[Vec<((i32, i32), f32)>], limit: f32, mut way: Option<&mut Vec<[f32; 3]>>) -> Vec<Option<f32>> {
    let mut net = Net { u, cells: HashMap::new(), pts: Vec::new() };
    let mut dist: Vec<f32> = Vec::new();
    let mut back: Vec<usize> = Vec::new();
    let mut open = BinaryHeap::new();
    let mut goal: HashMap<(i32, i32), Vec<(f32, usize)>> = HashMap::new();
    for (k, t) in to.iter().enumerate() {
        for p in t {
            goal.entry(p.0).or_default().push((p.1, k));
        }
    }
    let mut found = vec![None; to.len()];
    for p in from {
        let i = net.node(p.0, p.1);
        dist.resize(net.pts.len(), f32::MAX);
        dist[i] = 0.0;
        back.resize(net.pts.len(), usize::MAX);
        open.push((std::cmp::Reverse(0u32), i));
    }
    while let Some((std::cmp::Reverse(c), i)) = open.pop() {
        if c > (dist[i] * 1000.0) as u32 + 1 {
            continue;
        }
        let (p, y) = net.pts[i];
        let k = ((p[0] / G).round() as i32, (p[1] / G).round() as i32);
        if let Some(v) = goal.get(&k) {
            for (gy, t) in v {
                if (gy - y).abs() < 0.2 && found[*t].is_none() {
                    found[*t] = Some(dist[i]);
                    if let Some(w) = way.take() {
                        let mut j = i;
                        while j != usize::MAX {
                            w.push([net.pts[j].0[0], net.pts[j].1, net.pts[j].0[1]]);
                            j = back[j];
                        }
                        w.reverse();
                    }
                }
            }
            if found.iter().all(|f| f.is_some()) {
                break;
            }
        }
        if dist[i] > limit {
            break;
        }
        for d in [(1, 0), (0, 1), (-1, 0), (0, -1), (1, 1), (1, -1), (-1, 1), (-1, -1)] {
            let Some((q, yq)) = net.step(i, d) else { continue };
            let j = net.node(q, yq);
            dist.resize(net.pts.len(), f32::MAX);
            let l = dist[i] + (((d.0 * d.0 + d.1 * d.1) as f32).sqrt() * G).hypot(yq - y);
            if l < dist[j] - 1e-4 {
                dist[j] = l;
                back.resize(net.pts.len(), usize::MAX);
                back[j] = i;
                open.push((std::cmp::Reverse((l * 1000.0) as u32), j));
            }
        }
    }
    found
}

fn main() {
    let a: Vec<String> = std::env::args().collect();
    let mut files: Vec<_> = std::fs::read_dir(&a[1]).unwrap().map(|e| e.unwrap().path()).collect();
    files.sort();
    let mut map: Option<data::MapData> = None;
    for p in files {
        if !p.file_name().unwrap().to_string_lossy().starts_with(&format!("{}_", a[2])) {
            continue;
        }
        let m = data::parse(&std::fs::read(&p).unwrap()).unwrap();
        match &mut map {
            None => map = Some(m),
            Some(b) => b.merge(m),
        }
    }
    let mut m = map.unwrap();
    subway::settle_entrances(&mut m.entrances);
    subway::Underground::settle_against_halls(&mut m);
    kta_core::station_shape::lay_for_check(&mut m, &a[1]);
    let mut u = subway::Underground::new(&m);
    // (transfer gates open to any card that is in: they do not count as leaving)
    let shut: Vec<_> = u.gates.iter().filter(|g| !g.transfer).cloned().collect();
    let (all, all_gates) = (u.spaces.clone(), shut);
    // the interchanges: boxes of one name within 600 m
    let boxes: Vec<(String, u8, [f32; 2], f32)> = u.features.chunks(7).filter(|f| f[0] == subway::F_STATION).map(|f| (subway::depth_key(&m.names[f[6] as usize]), f[5] as u8, [f[1], f[3]], f[2])).collect();
    if std::env::var_os("BOXES").is_some() {
        boxes.iter().for_each(|b| println!("box {b:?}"));
    }
    // (the name on the map, without its brackets and 역)
    let full = |key: &str| m.stations.iter().map(|s| &m.names[s.name as usize]).find(|n| subway::depth_key(n) == key).map_or(key.to_string(), |n| n.split('(').next().unwrap().trim_end().trim_end_matches('역').to_string());
    let mut changes: std::collections::BTreeMap<String, (u32, bool)> = Default::default();
    let middles = std::env::var_os("MIDDLE").is_some();
    let (mut out, mut ways) = (String::new(), String::new());
    let (mut pairs, mut bad, mut outside, mut shut_out) = (0, 0, 0, 0);
    for (i, b) in boxes.iter().enumerate() {
        for c in &boxes[i + 1..] {
            if b.0 != c.0 || (b.2[0] - c.2[0]).hypot(b.2[1] - c.2[1]) > 600.0 || (a.len() > 3 && !a[3..].contains(&b.0)) {
                continue;
            }
            // (out over the street in reality too: nothing to walk down here)
            if station_row(&b.0).is_some_and(|r| r.links.iter().any(|l| l.kind == Kind::Street && ((l.a, l.b) == (b.1, c.1) || (l.b, l.a) == (b.1, c.1)))) {
                println!("{} {}-{}: over the street", b.0, b.1, c.1);
                continue;
            }
            let plat = |q: &(String, u8, [f32; 2], f32)| all.iter().filter(|s| s.kind == subway::PLATFORM && (s.y0 - q.3).abs() < 0.05).min_by(|x, y| (x.c[0] - q.2[0]).hypot(x.c[1] - q.2[1]).total_cmp(&(y.c[0] - q.2[0]).hypot(y.c[1] - q.2[1]))).unwrap().clone();
            let (p, q) = (plat(b), plat(c));
            // (gates far off are left out)
            let mid = [(p.c[0] + q.c[0]) * 0.5, (p.c[1] + q.c[1]) * 0.5];
            let r = (p.c[0] - q.c[0]).hypot(p.c[1] - q.c[1]) * 0.5 + 170.0;
            u.gates = all_gates.iter().filter(|g| (g.a[0] - mid[0]).hypot(g.a[1] - mid[1]) < r).cloned().collect();
            let (mut sp, mut sq) = (sides(&u, &p), sides(&u, &q));
            // (a planned line may have a platform on one side only)
            if p.outline.is_some() {
                sp.retain(|v| !v.is_empty());
            }
            if q.outline.is_some() {
                sq.retain(|v| !v.is_empty());
            }
            if sp.is_empty() || sq.is_empty() {
                println!("{} {}-{}: nowhere to stand on a platform", b.0, b.1, c.1);
                bad += 1;
                continue;
            }
            let mut res = String::new();
            let mut ok = true;
            let mut best = [f32::MAX; 2];
            let mut paid = true;
            // from every platform to every other: edge to edge, and middle to middle
            let (mut near, mut mid) = (Vec::new(), Vec::new());
            let (from_plat, to_plat) = (p.clone(), q.clone());
            for (k, (from, to)) in [(&sp, &sq), (&sq, &sp)].into_iter().enumerate() {
                for part in from {
                    let mut way = Vec::new();
                    let mut r = walk(&u, part, to, 1500.0, (k == 0).then_some(&mut way));
                    if !way.is_empty() {
                        ways.push_str(&format!("{}\t{}\t{}\t{}\n", b.0, b.1, c.1, way.iter().map(|p| format!("{:.2} {:.2} {:.2}", p[0], p[1], p[2])).collect::<Vec<_>>().join(";")));
                    }
                    if r.iter().any(|x| x.is_none()) {
                        paid = false;
                        for g in 0..u.gates.len() {
                            u.set_gate_open(g, true);
                        }
                        r = walk(&u, part, to, 1500.0, None);
                        for g in 0..u.gates.len() {
                            u.set_gate_open(g, false);
                        }
                    }
                    for x in r.iter().flatten().filter(|_| k == 0) {
                        near.push(*x);
                    }
                    if k == 0 && paid && middles {
                        let m = middle(&u, part, &from_plat);
                        let mids: Vec<_> = to.iter().map(|t| middle(&u, t, &to_plat)).collect();
                        mid.extend(walk(&u, &m, &mids, 1500.0, None).into_iter().flatten());
                    }
                    for x in &r {
                        match x {
                            Some(l) => best[k] = best[k].min(*l),
                            None => ok = false,
                        }
                    }
                }
            }
            pairs += 1;
            // (each pair with the shorter of the ways the table gives for it)
            let row = station_row(&b.0).and_then(|r| r.links.iter().enumerate().find(|(_, l)| (l.a, l.b) == (b.1, c.1) || (l.b, l.a) == (b.1, c.1)));
            let real = row.map_or(0.0, |r| r.1.walk);
            if ok {
                if p.outline.is_some() && b.1 != c.1 {
                    // (a line with several platforms: the nearest)
                    let w = (best[0].min(best[1]).round() as u32, paid);
                    let v = changes.entry(format!("{}|{}|{}", full(&b.0), b.1.min(c.1), b.1.max(c.1))).or_insert(w);
                    if (!w.1, w.0) < (!v.1, v.0) {
                        *v = w;
                    }
                }
                out.push_str(&format!("{}\t{}\t{}\t{:.1}\n", b.0, b.1, c.1, best[0].min(best[1])));
            }
            if !ok {
                bad += 1;
            } else if !paid {
                outside += 1;
                shut_out += row.is_some_and(|r| r.1.paid) as usize;
            }
            res.push_str(&format!("{} {}-{}: ", b.0, b.1, c.1));
            if ok {
                res.push_str(&format!("{:.0} m there, {:.0} m back (real {:.0}), {}{}", best[0], best[1], real, if paid { "inside the gates" } else { "THROUGH THE GATES" }, if row.is_some_and(|r| r.1.paid) && !paid { " (should be inside)" } else { "" }));
            } else {
                res.push_str("NOT JOINED");
            }
            let list = |v: &[f32]| v.iter().map(|x| format!("{x:.0}")).collect::<Vec<_>>().join(" ");
            let mean = |v: &[f32]| v.iter().sum::<f32>() / v.len().max(1) as f32;
            println!("{res}\n    platform by platform {} (mean {:.0}); from middle to middle {} (mean {:.0})", list(&near), mean(&near), list(&mid), mean(&mid));
        }
    }
    println!("pairs of lines {pairs}, not joined {bad}, only through the gates {outside}");
    if let Ok(f) = std::env::var("CHANGES") {
        let rows: Vec<String> = changes.iter().map(|(k, (w, paid))| format!("  \"{k}\": [{w}, {}]", *paid as u8)).collect();
        std::fs::write(f, format!("{{\n{}\n}}\n", rows.join(",\n"))).unwrap();
    }
    if let Ok(f) = std::env::var("CHECK") {
        // ("name|a|b": [metres, inside], one to a line)
        let kept: HashMap<String, (u32, bool)> = std::fs::read_to_string(f).unwrap().lines().filter_map(|l| {
            let (k, v) = l.trim().trim_end_matches(',').split_once("\": [")?;
            let (w, p) = v.trim_end_matches(']').split_once(", ")?;
            Some((k.trim_start_matches('"').to_string(), (w.parse().ok()?, p == "1")))
        }).collect();
        for (k, w) in &changes {
            if !kept.get(k).is_some_and(|v| v.1 == w.1 && v.0.abs_diff(w.0) <= 3) {
                println!("seoul.changes.json: {k} is {:?}, walked {w:?}", kept.get(k));
                bad += 1;
            }
        }
    }
    if let Ok(f) = std::env::var("WALKS") {
        std::fs::write(f, out).unwrap();
    }
    if let Ok(f) = std::env::var("WAYS") {
        std::fs::write(f, ways).unwrap();
    }
    if bad + shut_out > 0 {
        std::process::exit(1);
    }
}
