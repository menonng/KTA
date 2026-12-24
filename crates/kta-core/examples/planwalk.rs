// Walks every planned station (crate::station_shape) with the game's own rules, as a person does: from
// every exit through the gates to every platform and back, and between all its lines. Prints each way
// that is not there or on which the walker sticks; exits 1 when any is:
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
                        for (q, i) in u.near_walls(p, 0.8) {
                            println!("      {q:.2?} space {i} kind {} form {}", u.spaces[i].kind, u.tags[i].form);
                        }
                    }
                    return Err([p[0], y, p[1]]);
                }
            }
            let s = 0.05f32.min(l);
            let old = p;
            p = [p[0] + d[0] / l * s, p[1] + d[1] / l * s];
            u.grid(y).resolve(&mut p, 0.25);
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
                m.stations.push(data::Station { x: (q.a[0] + q.b[0]) * 0.5, z: (q.a[1] + q.b[1]) * 0.5, yaw: (q.b[0] - q.a[0]).atan2(q.b[1] - q.a[1]), line: q.line, name: m.names.len() as u16 });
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
    let (moved, added, gone) = shape::set_plans(&mut m, plans);
    println!("map entrances moved on to the plans' exits {moved}, added {added}, taken away {gone}");
    let t = std::time::Instant::now();
    let u = subway::Underground::new(&m);
    println!("underground laid in {:.2} s", t.elapsed().as_secs_f32());
    let list = m.plans.clone().unwrap();
    let mut bad = 0;
    let mut n = 0;
    for (k, b) in u.shapes.iter().enumerate() {
        let plan = &list.list[b.plan];
        let t = std::time::Instant::now();
        let nav = u.nav_of(k).unwrap();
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
            let s = 0.6 / l;
            ends.push((format!("exit {}-{}", x.no.0, x.no.1), 255, vec![[t[0] + (b[0] - t[0]) * s, t[2] + (b[2] - t[2]) * s, t[1] + (b[1] - t[1]) * s]]));
        }
        for (q, &i) in plan.platforms.iter().zip(&b.plats) {
            let s = &u.spaces[i];
            for side in [-1.0f32, 1.0] {
                let x = side * if q.side { q.edge + 0.9 } else { q.edge - 0.9 };
                let v = [-0.8f32, 0.0, 0.8].iter().map(|z| s.world([x, z * s.hz])).map(|p| [p[0], s.y0, p[1]]).collect();
                ends.push((format!("line {} side {}", q.line, if side < 0.0 { "a" } else { "b" }), q.line, v));
            }
        }
        for a in &ends {
            for b in &ends {
                if std::ptr::eq(a, b) || (a.1 == 255 && b.1 == 255) {
                    continue;
                }
                // (from the middle to every point, and back from every point)
                for (p, q) in a.2.iter().flat_map(|p| b.2.iter().map(move |q| (*p, *q))) {
                    n += 1;
                    let r = u.way(&nav, p, q);
                    let what = match &r {
                        None => Some("no way".to_string()),
                        Some(w) => {
                            let mut v = vec![p];
                            v.extend(w);
                            walk(&u, &v).err().map(|e| format!("sticks at {:.1}, {:.1}, {:.1}", e[0], e[1], e[2]))
                        }
                    };
                    if let Some(w) = what {
                        bad += 1;
                        println!("  {} -> {} ({:.0}, {:.0}, {:.0} to {:.0}, {:.0}, {:.0}): {w}", a.0, b.0, p[0], p[1], p[2], q[0], q[1], q[2]);
                    }
                }
            }
        }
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
