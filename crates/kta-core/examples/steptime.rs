//! Frame-by-frame World::step timing while the player stands, then glides north at 15 m/s
//! (as `__kta.glide(0, 15)` in the browser). Usage: steptime <tiles_dir> <region> [crowd]
//! (LAND=<terrain.bin>: with the land's heights, as the game boots)
fn main() {
    let a: Vec<String> = std::env::args().collect();
    let mut parts: Vec<Vec<u8>> = Vec::new();
    let mut names: Vec<_> = std::fs::read_dir(&a[1]).unwrap().map(|e| e.unwrap().path()).filter(|p| p.file_name().unwrap().to_string_lossy().starts_with(&format!("{}_", a[2]))).collect();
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
    let crowd: usize = a.get(3).and_then(|s| s.parse().ok()).unwrap_or(228);
    // Boot stages (what the loading screen waits for in GameBoot).
    let t = std::time::Instant::now();
    let mut b = kta_core::WorldBoot::new(&out, 20261127, crowd).unwrap();
    if let Some(t) = kta_core::terrain::Terrain::for_check(&a[1], &a[2]) {
        b.set_land(t);
    }
    // (the stations' plans: PLANS, PLANS_ALL as station_shape::plans_for_check)
    b.plans_for_check(&a[1]);
    let mut st = vec![("parse", t.elapsed().as_secs_f64() * 1e3)];
    if let Ok(p) = std::env::var("LAND") {
        b.set_land(kta_core::terrain::Terrain::from_bin(&std::fs::read(p).unwrap()).unwrap());
    }
    loop {
        let t = std::time::Instant::now();
        let done = b.step();
        st.push(("stage", t.elapsed().as_secs_f64() * 1e3));
        if done {
            break;
        }
    }
    let t = std::time::Instant::now();
    let mut w = b.finish();
    st.push(("finish", t.elapsed().as_secs_f64() * 1e3));
    println!("boot ms: {}", st.iter().map(|(n, ms)| format!("{n} {ms:.0}")).collect::<Vec<_>>().join(", "));
    {
        // What the boot placed: obstacles, kit obstacles, parked cars, wires, and the prop cells
        // round the middle of the map (a change to the placement code must leave these alone).
        let mut h = 0xcbf29ce484222325u64;
        let mut eat = |x: f32| h = (h ^ x.to_bits() as u64).wrapping_mul(0x100000001b3);
        for (q, t) in &w.props.obstacles {
            q.iter().for_each(|p| (eat(p[0]), eat(p[1])).1);
            eat(*t);
        }
        for (q, a, b) in &w.props.kit_obstacles {
            q.iter().for_each(|p| (eat(p[0]), eat(p[1])).1);
            eat(*a);
            eat(*b);
        }
        w.props.parked.iter().for_each(|x| eat(*x));
        w.props.wire_spans.iter().for_each(|x| eat(*x));
        for cz in -40..40 {
            for cx in -40..40 {
                w.prop_cell_instances(cx, cz).iter().for_each(|x| eat(*x));
            }
        }
        println!("props hash {h:016x} (obstacles {}, kit {}, parked {})", w.props.obstacles.len(), w.props.kit_obstacles.len(), w.props.parked.len() / 5);
    }
    let e = w.map.entrances.iter().find(|e| e.exit_no == 9).or(w.map.entrances.first()).cloned().unwrap();
    let (x0, z0) = (e.x + e.yaw.cos() * 4.0, e.z - e.yaw.sin() * 4.0);
    w.spawn(x0, z0);
    w.release_boot();
    let dt = 1.0 / 60.0;
    let (mut tot, mut n, mut worst) = (0.0f64, 0u32, (0.0f64, 0u32));
    let mut slow = Vec::new();
    for f in 0..(110 * 60) {
        let gliding = f >= 20 * 60;
        if gliding {
            let p = w.player.state;
            w.spawn(p[0], p[2] + 15.0 * dt);
        }
        let b0 = w.ground.builds.get();
        let t = std::time::Instant::now();
        w.step(dt, 0, [0.0, 1.0]);
        let ms = t.elapsed().as_secs_f64() * 1000.0;
        tot += ms;
        n += 1;
        if ms > worst.0 {
            worst = (ms, f);
        }
        if ms > 8.0 {
            slow.push((f, ms, w.ground.builds.get() - b0));
        }
    }
    eprintln!("frames {n} mean {:.2} ms worst {:.1} ms at frame {}", tot / n as f64, worst.0, worst.1);
    eprintln!("slow frames (>8 ms): {}", slow.len());
    for (f, ms, b) in slow.iter().take(40) {
        eprintln!("  frame {f:5} ({:5.1} s) {ms:7.1} ms  ground cells built {b}", *f as f32 / 60.0);
    }
    // What the renderer's streaming asks for per frame: building chunks (near and far form) and
    // road cells around the start.
    let mut near: Vec<(f32, usize)> = (0..w.chunk_plan.len()).map(|i| (w.chunk_plan[i].bounds, i)).map(|(b, i)| ((b[0] - x0).hypot(b[2] - z0), i)).collect();
    near.sort_by(|a, b| a.0.total_cmp(&b.0));
    for far in [false, true] {
        let mut v: Vec<f64> = Vec::new();
        for &(_, i) in near.iter().take(60) {
            let t = std::time::Instant::now();
            w.build_chunk(i, far);
            v.push(t.elapsed().as_secs_f64() * 1000.0);
        }
        v.sort_by(|a, b| a.total_cmp(b));
        eprintln!("chunk far={far}: mean {:.1} ms p90 {:.1} max {:.1}", v.iter().sum::<f64>() / v.len() as f64, v[v.len() * 9 / 10], v[v.len() - 1]);
    }
    let mut v: Vec<f64> = Vec::new();
    let mut hash = 0xcbf29ce484222325u64;
    let (cx, cz) = ((x0 / 512.0).floor() as i32, (z0 / 512.0).floor() as i32);
    for dx in -2..=2 {
        for dz in -2..=2 {
            let mut best = f64::MAX;
            for _ in 0..3 {
                let t = std::time::Instant::now();
                w.build_road_cell(cx + dx, cz + dz);
                best = best.min(t.elapsed().as_secs_f64() * 1000.0);
            }
            v.push(best);
            let r = &w.roads;
            for x in r.pos.iter().chain(r.attr.iter()) {
                hash = (hash ^ x.to_bits() as u64).wrapping_mul(0x100000001b3);
            }
            for x in r.nrm.iter() {
                hash = (hash ^ *x as u8 as u64).wrapping_mul(0x100000001b3);
            }
            for x in r.idx.iter() {
                hash = (hash ^ *x as u64).wrapping_mul(0x100000001b3);
            }
            let t = std::time::Instant::now();
            w.build_strip_cell(cx + dx, cz + dz, false);
            w.build_strip_cell(cx + dx, cz + dz, true);
            v.push(-t.elapsed().as_secs_f64() * 1000.0);
        }
    }
    // Height-only builds (no mesh) must give the same walking surface.
    let mut diff = 0u32;
    for dx in -2..=2 {
        for dz in -2..=2 {
            let k = (cx + dx, cz + dz);
            let (_, g0) = kta_core::stream::road_cell(&w.map, &w.cells, &w.props.crosswalks, &w.props.platforms, k, false);
            let (_, g1) = kta_core::stream::road_cell(&w.map, &w.cells, &w.props.crosswalks, &w.props.platforms, k, true);
            for i in 0..512 {
                for j in 0..512 {
                    let p = [k.0 as f32 * 512.0 + i as f32 + 0.37, k.1 as f32 * 512.0 + j as f32 + 0.61];
                    if g0.height(p).to_bits() != g1.height(p).to_bits() {
                        diff += 1;
                    }
                }
            }
        }
    }
    eprintln!("height-only vs meshed surface: {diff} differing samples of {}", 25 * 512 * 512);
    // Height-only builds (what the crowd, the player and the boot sweep ask for).
    let mut h = Vec::new();
    for dx in -2..=2 {
        for dz in -2..=2 {
            let mut best = f64::MAX;
            for _ in 0..3 {
                let t = std::time::Instant::now();
                let _ = kta_core::stream::road_cell(&w.map, &w.cells, &w.props.crosswalks, &w.props.platforms, (cx + dx, cz + dz), false);
                best = best.min(t.elapsed().as_secs_f64() * 1000.0);
            }
            h.push(best);
        }
    }
    eprintln!("height-only cell: mean {:.1} max {:.1} ms", h.iter().sum::<f64>() / h.len() as f64, h.iter().cloned().fold(0.0, f64::max));
    let road: Vec<f64> = v.iter().copied().filter(|x| *x >= 0.0).collect();
    let strip: Vec<f64> = v.iter().copied().filter(|x| *x < 0.0).map(|x| -x).collect();
    eprintln!("road cell hash {hash:016x}");
    eprintln!("road cell: mean {:.1} max {:.1} ms; skirt+spill: mean {:.1} max {:.1} ms", road.iter().sum::<f64>() / road.len() as f64, road.iter().cloned().fold(0.0, f64::max), strip.iter().sum::<f64>() / strip.len() as f64, strip.iter().cloned().fold(0.0, f64::max));
}
