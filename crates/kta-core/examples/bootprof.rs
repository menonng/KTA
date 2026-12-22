//! Boot of a region's tiles, part by part (crate::prof), with the checksum of what the boot placed
//! (the same as `steptime`'s "props hash"). Usage: bootprof <tiles_dir> <region> [runs]
//! (LAND=<region>.terrain.bin: with the land, as the game boots)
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
    let runs: usize = a.get(3).and_then(|s| s.parse().ok()).unwrap_or(1);
    kta_core::prof::enable();
    let land = std::env::var("LAND").ok().map(|p| kta_core::terrain::Terrain::from_bin(&std::fs::read(p).unwrap()).unwrap());
    let mut sums: Vec<(&'static str, f64, f64)> = Vec::new();
    for run in 0..runs {
        let t = std::time::Instant::now();
        let mut b = kta_core::WorldBoot::new(&out, 20261127, 228).unwrap();
        if let Some(t) = &land {
            b.set_land(t.clone());
        }
        while !b.step() {}
        let mut w = b.finish();
        if let Some(t) = &land {
            w.set_terrain(t.clone());
        }
        let total = t.elapsed().as_secs_f64() * 1e3;
        let mut log = kta_core::prof::take();
        log.push(("TOTAL", total));
        for (n, ms) in log {
            match sums.iter_mut().find(|s| s.0 == n) {
                Some(s) => {
                    s.1 += ms;
                    s.2 = s.2.min(ms);
                }
                None => sums.push((n, ms, ms)),
            }
        }
        if run == 0 && std::env::var("NOHASH").is_err() {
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
            // The other map-wide lists the client takes at start.
            let mut g = 0xcbf29ce484222325u64;
            let mut eat = |x: f32| g = (g ^ x.to_bits() as u64).wrapping_mul(0x100000001b3);
            let p = &w.props;
            for v in [&p.crosswalks, &p.lamps, &p.tactile, &p.signal_sites, &p.signal_points, &p.signal_heads, &p.stop_lines, &p.signal_y] {
                v.iter().for_each(|x| eat(*x));
            }
            for (q, t) in &p.platforms {
                q.iter().for_each(|p| (eat(p[0]), eat(p[1])).1);
                eat(*t);
            }
            // The walking surface, sampled every 1.3 m over 7 x 7 ground cells round the middle.
            let mut gh = 0xcbf29ce484222325u64;
            for cz in -3..=3 {
                for cx in -3..=3 {
                    let (_, gr) = kta_core::stream::road_cell(&w.map, &w.cells, &w.props.crosswalks, &w.props.platforms, (cx, cz), false);
                    for i in 0..394 {
                        for j in 0..394 {
                            let y = gr.height([cx as f32 * 512.0 + i as f32 * 1.3 + 0.21, cz as f32 * 512.0 + j as f32 * 1.3 + 0.47]);
                            gh = (gh ^ y.to_bits() as u64).wrapping_mul(0x100000001b3);
                        }
                    }
                }
            }
            println!("ground hash {gh:016x}");
            println!("lists hash {g:016x} (crosswalks {}, lamps {}, tactile {}, heads {})", p.crosswalks.len() / 5, p.lamps.len() / 3, p.tactile.len() / 7, p.signal_heads.len() / 7);
        }
    }
    for (n, s, mn) in &sums {
        println!("{n:28} mean {:8.1} ms  min {mn:8.1}", s / runs as f64);
    }
}
