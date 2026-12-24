// Walks every planned station (crate::station_shape) with the game's own rules, as a person does: from
// every exit through the gates to every platform and back, and between all its lines. Prints each way
// that is not there or on which the walker sticks, and stairs that run through a lift's shaft; exits 1
// when there is any:
// cargo run --release -p kta-core --example planwalk -- web/public/data/tiles seoul web/public/data/stations/*.json
// (test: a made-up station on an empty map: planwalk -- test - crates/kta-core/tests/data/station_l.json)
use kta_core::{data, station_shape as shape, subway};

/// Walk along the way: how far short of its end he comes to stand.
fn walk(u: &subway::Underground, way: &[[f32; 3]]) -> Result<f32, [f32; 3]> {
    let mut p = [way[0][0], way[0][2]];
    let mut y = way[0][1];
    let mut m = 0.0;
    for w in &way[1..] {
        let mut best = f32::MAX;
        let mut idle = 0;
        loop {
            let d = [w[0] - p[0], w[2] - p[1]];
            let l = d[0].hypot(d[1]);
            if l < 0.12 {
                break;
            }
            if l < best - 0.005 {
                (best, idle) = (l, 0);
            } else {
                idle += 1;
                if idle > 60 {
                    if std::env::var_os("WHERE").is_some() {
                        println!("    making for {w:?}; floor {:?}; walls near:", u.floor(p, y));
                        let mut t = [p[0] + d[0] / l * 0.05, p[1] + d[1] / l * 0.05];
                        u.grid(y).resolve(&mut t, kta_core::sim::BODY_R);
                        println!("      a step from {p:.3?} ends at {t:.3?}, floor there {:?}", u.floor(t, y));
                        for (q, b, d) in u.solids_near(p, y, 0.6) {
                            println!("      {q:.2?} band {b:.2?} at {d:.3}");
                        }
                    }
                    return Err([p[0], y, p[1]]);
                }
            }
            let s = 0.08f32.min(l);
            let old = p;
            p = [p[0] + d[0] / l * s, p[1] + d[1] / l * s];
            u.grid(y).resolve(&mut p, kta_core::sim::BODY_R);
            match u.floor(p, y) {
                Some(f) => y = f,
                None => p = old,
            }
            m += (p[0] - old[0]).hypot(p[1] - old[1]);
        }
    }
    let e = way[way.len() - 1];
    if (y - e[1]).abs() > 0.3 { Err([p[0], y, p[1]]) } else { Ok(m) }
}

/// Stairs and exits that run through a lift's shaft (2.4 m square) between its lowest and highest floor.
fn in_shafts(plan: &shape::Plan) -> Vec<String> {
    let mut v = Vec::new();
    for l in &plan.lifts {
        let ys: Vec<f32> = l.floors.iter().map(|id| plan.floors.iter().find(|f| f.id == *id).map_or(0.0, |f| f.y)).collect();
        let (lo, hi) = (ys.iter().copied().fold(f32::MAX, f32::min), ys.iter().copied().fold(f32::MIN, f32::max));
        let ways = plan.stairs.iter().map(|s| (format!("the stair {} - {}", s.from, s.to), &s.path, s.w)).chain(plan.exits.iter().map(|e| (format!("exit {:?}", e.no), &e.path, e.w)));
        for (name, path, w) in ways {
            // the shaft's square by 0.2 m cells
            let mut area = 0.0;
            for i in 0..144 {
                let (a, b) = ((i % 12) as f32 * 0.2 - 1.1, (i / 12) as f32 * 0.2 - 1.1);
                let (s, c) = l.yaw.sin_cos();
                let q = [l.at[0] + c * a + s * b, l.at[1] - s * a + c * b];
                let hit = path.windows(2).any(|p| {
                    let d = [p[1][0] - p[0][0], p[1][1] - p[0][1]];
                    let m = d[0].hypot(d[1]).max(1e-3);
                    let r = [q[0] - p[0][0], q[1] - p[0][1]];
                    let (t, u) = ((r[0] * d[0] + r[1] * d[1]) / m, (r[0] * d[1] - r[1] * d[0]) / m);
                    let y = p[0][2] + (p[1][2] - p[0][2]) * t / m;
                    (0.0..=m).contains(&t) && u.abs() < w * 0.5 && y + 2.1 > lo && y < hi + 2.4
                });
                area += hit as u8 as f32 * 0.04;
            }
            if area > 0.1 {
                v.push(format!("{name} runs through the lift at {:.1}, {:.1} ({}): {area:.1} m2", l.at[0], l.at[1], l.floors.join(" - ")));
            }
        }
    }
    v
}

fn main() {
    let a: Vec<String> = std::env::args().collect();
    let mut plans = Vec::new();
    for f in &a[3..] {
        if f.ends_with("index.json") {
            continue;
        }
        match shape::read(&std::fs::read_to_string(f).unwrap()) {
            Ok(v) => plans.extend(v),
            Err(e) => {
                println!("{f}: {e}");
                std::process::exit(1);
            }
        }
    }
    let mut m = if a[1] == "test" {
        let mut m = data::MapData::default();
        for p in &plans {
            for q in &p.platforms {
                m.stations.push(data::Station { x: q.at(0.0).0[0], z: q.at(0.0).0[1], yaw: q.at(0.0).1, line: q.line, name: m.names.len() as u16 });
            }
            m.names.push(p.name.clone());
        }
        m
    } else {
        let mut map: Option<data::MapData> = None;
        for e in std::fs::read_dir(&a[1]).unwrap() {
            let p = e.unwrap().path();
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
        m
    };
    // (as the game does: the tracks, and a station the tiles leave out)
    kta_core::station_surface::settle(&mut m, &plans);
    let (moved, added, gone) = shape::set_plans(&mut m, plans);
    println!("map entrances moved on to the plans' exits {moved}, added {added}, taken away {gone}");
    let t = std::time::Instant::now();
    let u = subway::Underground::new(&m);
    println!("underground laid in {:.2} s", t.elapsed().as_secs_f32());
    let Some(list) = m.plans.clone() else {
        println!("none of these stations is on the map");
        return;
    };
    let mut bad = 0;
    // QUICK=1: only whether there is a way, not walked
    let quick = std::env::var_os("QUICK").is_some();
    let mut n = 0;
    let mut told: std::collections::HashMap<(String, String), usize> = Default::default();
    for (k, b) in u.shapes.iter().enumerate() {
        let plan = &list.list[b.plan];
        for q in in_shafts(plan) {
            println!("  {}: {q}", plan.name);
            bad += 1;
        }
        let t = std::time::Instant::now();
        let nav = u.nav_of(k).unwrap();
        let t0 = std::time::Instant::now();
        let tn = t.elapsed().as_secs_f32() * 1000.0;
        let t = std::time::Instant::now();
        let sh = u.shape(&m, k);
        let mut kinds = std::collections::BTreeMap::new();
        let mut i = 0;
        while i < sh.len() {
            *kinds.entry(sh[i] as i32).or_insert(0) += 1;
            i += 2 + sh[i + 1] as usize;
        }
        println!("{}: lines {:?}, walking grid {tn:.0} ms, drawing call {} floats in {:.0} ms, chunks {kinds:?}", plan.name, plan.lines, sh.len(), t.elapsed().as_secs_f32() * 1000.0);
        // the ends: a step in from each exit's top, and two points on each platform's sides
        let mut ends: Vec<(String, u8, Vec<[f32; 3]>)> = Vec::new();
        for x in &plan.exits {
            let e = x.path.len();
            let (t, b) = (x.path[e - 1], x.path[e - 2]);
            let l = (b[0] - t[0]).hypot(b[1] - t[1]);
            let (ex, ez) = ((b[0] - t[0]) / l, (b[1] - t[1]) / l);
            // (one place in each lane, where rides and rails part the flight)
            let lanes = x.form.parts.len().max(1);
            let v = (0..lanes)
                .map(|k| {
                    let side = x.w * ((k as f32 + 0.5) / lanes as f32 - 0.5);
                    [t[0] - ez * side + ex * 0.6, t[2] + (b[2] - t[2]) * 0.6 / l, t[1] + ex * side + ez * 0.6]
                })
                .collect();
            ends.push((if x.no.1 > 0 { format!("exit {}-{}", x.no.0, x.no.1) } else { format!("exit {}", x.no.0) }, 255, v));
        }
        for (q, &i) in plan.platforms.iter().zip(&b.plats) {
            let s = &u.spaces[i];
            for side in [-1.0f32, 1.0] {
                if q.side && (q.floors.len() == 1 && !plan.floors.iter().any(|f| q.floors.contains(&f.id) && f.outline.iter().any(|p| q.local(*p)[0] * side > q.edge + 0.5))) {
                    continue; // (a line with one platform beside it)
                }
                let x = side * if q.side { q.edge + 0.9 } else { q.edge - 0.9 };
                // (at the nearest place to stand by the doors: a column, a room or a well may be there)
                let v = [-0.8f32, 0.0, 0.8]
                    .iter()
                    .map(|z| {
                        let at = |t: f32| {
                            let (c, yaw) = q.at(z * q.len() * 0.5 + t);
                            let p = subway::frame(c, yaw).world([x, 0.0]);
                            [p[0], s.y0, p[1]]
                        };
                        (0..40).map(|k| if k % 2 == 0 { k as f32 * 0.25 } else { -0.25 * (k + 1) as f32 }).map(at).find(|p| u.floor([p[0], p[2]], p[1]).is_some_and(|y| (y - p[1]).abs() < 0.1) && u.solids_near([p[0], p[2]], p[1], 0.3).is_empty()).unwrap_or(at(0.0))
                    })
                    .collect();
                ends.push((format!("line {} side {}", q.line, if side < 0.0 { "a" } else { "b" }), q.line, v));
            }
        }
        // each stair, exit and gate line by itself, both ways (an escalator alone: its own way)
        let mut one = |what: String, w: f32, a: [f32; 3], b: [f32; 3], up: bool, down: bool, path: &[[f32; 3]]| {
            for (p, q, on) in [(a, b, up), (b, a, down)] {
                if on && u.way(&nav, p, q, w * 0.5, w * 0.5).map_or(true, |w| w.len() > 1 && w.windows(2).map(|s| (s[0][0] - s[1][0]).hypot(s[0][2] - s[1][2])).sum::<f32>() > 3.0 * (a[0] - b[0]).hypot(a[2] - b[2]) + 25.0) {
                    println!("  PIECE {what} cannot be walked from {:.1}, {:.1}, {:.1} to {:.1}, {:.1}, {:.1}", p[0], p[1], p[2], q[0], q[1], q[2]);
                    if std::env::var_os("WHERE").is_some() && p[1] < q[1] {
                        // what stands in the way along its middle line
                        for g in path.windows(2) {
                            let l = (g[1][0] - g[0][0]).hypot(g[1][1] - g[0][1]).max(0.01);
                            for k in 0..=(l / 0.3) as usize {
                                let t = k as f32 * 0.3 / l;
                                let c = [g[0][0] + (g[1][0] - g[0][0]) * t, g[0][1] + (g[1][1] - g[0][1]) * t];
                                let y0 = g[0][2] + (g[1][2] - g[0][2]) * t;
                                match u.floor(c, y0 + 0.5) {
                                    Some(y) => u.solids_near(c, y, 0.3).iter().for_each(|(g, b, m)| println!("   P at {c:.2?}, height {y:.2} (plan {y0:.2}): {g:.2?} band {b:.2?} at {m:.2}")),
                                    None => println!("   P at {c:.2?}: no floor near {y0:.2}"),
                                }
                            }
                        }
                    }
                }
            }
        };
        // (just past its ends, on the floors it joins)
        let past = |e: [f32; 3], i: [f32; 3], d: f32| {
            let l = (e[0] - i[0]).hypot(e[1] - i[1]).max(1e-3);
            [e[0] + (e[0] - i[0]) / l * d, e[2], e[1] + (e[1] - i[1]) / l * d]
        };
        for (k, s) in plan.stairs.iter().enumerate() {
            let n = s.path.len();
            let up = s.form.parts.is_empty() || s.form.parts.iter().any(|p| *p >= 0);
            let down = s.form.parts.is_empty() || s.form.parts.iter().any(|p| *p <= 0);
            one(format!("stair {k} {} - {}", s.from, s.to), s.w, past(s.path[0], s.path[1], 0.5), past(s.path[n - 1], s.path[n - 2], 0.5), up, down, &s.path);
        }
        for x in &plan.exits {
            let n = x.path.len();
            let up = x.form.parts.is_empty() || x.form.parts.iter().any(|p| *p >= 0);
            let down = x.form.parts.is_empty() || x.form.parts.iter().any(|p| *p <= 0);
            one(format!("exit {:?} {}", x.no, x.floor), x.w, past(x.path[0], x.path[1], 0.5), past(x.path[n - 1], x.path[n - 2], -0.6), up, down, &x.path);
        }
        for (k, g) in plan.gates.iter().enumerate() {
            let y = plan.floors.iter().find(|f| f.id == g.floor).unwrap().y_at(g.a);
            let l = (g.b[0] - g.a[0]).hypot(g.b[1] - g.a[1]);
            let v = [-(g.b[1] - g.a[1]) / l * 1.5, (g.b[0] - g.a[0]) / l * 1.5];
            let c = [(g.a[0] + g.b[0]) * 0.5, (g.a[1] + g.b[1]) * 0.5];
            one(format!("gate {k} {} lanes {}", g.floor, g.lanes), l * 0.8, [c[0] - v[0], y, c[1] - v[1]], [c[0] + v[0], y, c[1] + v[1]], true, true, &[]);
        }
        for a in &ends {
            for b in &ends {
                if std::ptr::eq(a, b) || (a.1 == 255 && b.1 == 255) || (a.1 == b.1 && a.1 < 255 && std::env::var_os("SAME").is_none()) {
                    continue;
                }
                // (an exit with rides up alone is no way in)
                if a.1 == 255 && plan.exits.iter().any(|x| !x.form.parts.is_empty() && x.form.parts.iter().all(|p| *p > 0) && a.0 == if x.no.1 > 0 { format!("exit {}-{}", x.no.0, x.no.1) } else { format!("exit {}", x.no.0) }) {
                    continue;
                }
                for i in if quick { 1..2 } else { 0..3 } {
                    // (end to end, middle to middle; the exits have one point)
                    let (p, q) = (a.2[i.min(a.2.len() - 1)], b.2[i.min(b.2.len() - 1)]);
                    n += 1;
                    // (the mouth of an exit is as wide as its stair)
                    let reach = |e: u8| if e == 255 { 0.6f32 } else { 0.0 };
                    // (a ride goes one way: any lane of an exit's stair will do)
                    let (from, to) = (if a.1 == 255 { a.2.clone() } else { vec![p] }, if b.1 == 255 { b.2.clone() } else { vec![q] });
                    let r = from.iter().flat_map(|p| to.iter().map(move |q| (*p, *q))).find_map(|(p, q)| u.way(&nav, p, q, reach(a.1), reach(b.1)));
                    let what = match &r {
                        None => Some(match from
                            .iter()
                            .filter_map(|p| u.way_end(&nav, *p, q, reach(a.1)).map(|e| ((e[0] - p[0]).hypot(e[2] - p[2]), e)))
                            .max_by(|a, b| a.0.total_cmp(&b.0))
                            .map(|e| e.1)
                        {
                            Some(e) => {
                                if std::env::var_os("WHERE").is_some() {
                                    println!("    making for {q:?}");
                                    for (q, b, d) in u.solids_near([e[0], e[2]], e[1], 2.0) {
                                        println!("      {q:.2?} band {b:.2?} at {d:.3}");
                                    }
                                }
                                format!("no way past {:.1}, {:.1}, {:.1}", e[0], e[1], e[2])
                            }
                            None => "no way: nowhere to stand at the start".to_string(),
                        }),
                        Some(w) => {
                            if quick {
                                continue;
                            }
                            walk(&u, w).err().map(|e| format!("sticks at {:.1}, {:.1}, {:.1}", e[0], e[1], e[2]))
                        }
                    };
                    if let Some(w) = what {
                        bad += 1;
                        let c = w.chars().filter(|c| !c.is_ascii_digit()).collect::<String>() + &a.0;
                        let k = told.entry((c, w.clone())).or_insert(0);
                        *k += 1;
                        if *k > 1 {
                            continue;
                        }
                        println!("  {} -> {} ({:.0}, {:.0}, {:.0} to {:.0}, {:.0}, {:.0}): {w}", a.0, b.0, p[0], p[1], p[2], q[0], q[1], q[2]);
                    }
                }
            }
        }
        println!("  walked in {:.0} s", t0.elapsed().as_secs_f32());
        // the triangles face up, and cover the floors
        let mut i = 0;
        while i < sh.len() {
            let len = sh[i + 1] as usize;
            if sh[i] == 2.0 {
                let v = &sh[i + 2..i + 2 + len];
                let mut area = 0.0;
                let mut down = 0;
                for t in v[5..].chunks(6) {
                    let c = (t[3] - t[1]) * (t[4] - t[0]) - (t[2] - t[0]) * (t[5] - t[1]);
                    area += c * 0.5;
                    down += (c < 0.0) as usize;
                }
                println!("  floor {} y {:.1}: {} triangles, {area:.0} m2, facing down {down}", plan.floors[v[0] as usize].id, v[3], (v.len() - 5) / 6);
                bad += (down > 0) as usize;
            }
            i += 2 + len;
        }
    }
    println!("ways {n}, wrong {bad}");
    std::process::exit((bad > 0) as i32);
}
