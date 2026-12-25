//! How the buildings sit on the land (crate::terrain): for each height field given, the spread of
//! T under every outline (how deep the uphill side sinks below its pad, the lowest T), and how
//! high each pad stands over the streets round it (buildings standing far over every street near
//! them sit on a slope the model has smeared, or on a real hill).
//! cargo run --release -p kta-core --example bldg_ground -- web/public/data/tiles seoul <terrain.bin> [<terrain.bin> ...] [--box x0,z0,x1,z1]
use kta_core::terrain::Terrain;

fn main() {
    let a: Vec<String> = std::env::args().collect();
    let mut names: Vec<_> = std::fs::read_dir(&a[1]).unwrap().map(|e| e.unwrap().path()).filter(|p| p.file_name().unwrap().to_string_lossy().starts_with(&format!("{}_", a[2]))).collect();
    names.sort();
    let parts: Vec<Vec<u8>> = names.iter().map(|p| std::fs::read(p).unwrap()).collect();
    let mut out = b"KTAM".to_vec();
    out.extend((parts.len() as u32).to_le_bytes());
    for p in &parts {
        out.extend((p.len() as u32).to_le_bytes());
    }
    for p in &parts {
        out.extend(p);
    }
    let mut w = kta_core::World::new(&out, 20261127, 0).unwrap();
    let mut bx = [f32::NEG_INFINITY, f32::NEG_INFINITY, f32::INFINITY, f32::INFINITY];
    let mut files = Vec::new();
    let mut i = 3;
    while i < a.len() {
        if a[i] == "--box" {
            let v: Vec<f32> = a[i + 1].split(',').map(|s| s.parse().unwrap()).collect();
            bx = [v[0], v[1], v[2], v[3]];
            i += 2;
        } else {
            files.push(a[i].clone());
            i += 1;
        }
    }
    // Street points: every road vertex, and points every 8 m along the roads, on a 50 m grid.
    let cell = 50.0f32;
    let mut grid: std::collections::HashMap<(i32, i32), Vec<[f32; 2]>> = Default::default();
    for r in &w.map.roads {
        for s in r.pts.windows(2) {
            let (p, q) = (s[0], s[1]);
            let l = ((q[0] - p[0]).powi(2) + (q[1] - p[1]).powi(2)).sqrt();
            let n = (l / 8.0).ceil().max(1.0) as usize;
            for k in 0..=n {
                let t = k as f32 / n as f32;
                let x = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
                grid.entry(((x[0] / cell).floor() as i32, (x[1] / cell).floor() as i32)).or_default().push(x);
            }
        }
    }
    let near_street = |c: [f32; 2]| -> Vec<[f32; 2]> {
        let (gi, gj) = ((c[0] / cell).floor() as i32, (c[1] / cell).floor() as i32);
        let mut v = Vec::new();
        for dj in -1..=1 {
            for di in -1..=1 {
                if let Some(p) = grid.get(&(gi + di, gj + dj)) {
                    v.extend(p.iter().copied().filter(|q| (q[0] - c[0]).hypot(q[1] - c[1]) < 60.0));
                }
            }
        }
        v
    };
    let pct = |v: &mut Vec<f32>, q: f32| -> f32 {
        if v.is_empty() {
            return 0.0;
        }
        v.sort_by(|a, b| a.partial_cmp(b).unwrap());
        v[((v.len() - 1) as f32 * q).round() as usize]
    };
    for f in &files {
        let t = Terrain::from_bin(&std::fs::read(f).unwrap()).expect("terrain");
        let (mut sink, mut over, mut padv, mut lift) = (Vec::new(), Vec::new(), Vec::new(), Vec::new());
        let mut tall: Vec<(f32, [f32; 2], f32)> = Vec::new();
        // buildings standing high on the land (pad over 80 m), counted on a 500 m grid
        let mut high: std::collections::BTreeMap<(i32, i32), (usize, f32)> = Default::default();
        let mut top: Vec<(f32, [f32; 2], f32, f32, f32)> = Vec::new();
        let mut worst: Vec<(f32, [f32; 2], f32)> = Vec::new();
        for b in &w.map.buildings {
            let n = b.pts.len() as f32;
            let c = [b.pts.iter().map(|p| p[0]).sum::<f32>() / n, b.pts.iter().map(|p| p[1]).sum::<f32>() / n];
            if c[0] < bx[0] || c[1] < bx[1] || c[0] > bx[2] || c[1] > bx[3] {
                continue;
            }
            let pad = t.pad(&b.pts);
            // the highest T on the outline (corners and every 4 m along the edges)
            let (mut hi, mut lo) = (f32::NEG_INFINITY, f32::INFINITY);
            for k in 0..b.pts.len() {
                let (p, q) = (b.pts[k], b.pts[(k + 1) % b.pts.len()]);
                let l = (q[0] - p[0]).hypot(q[1] - p[1]);
                let m = (l / 4.0).ceil().max(1.0) as usize;
                for s in 0..m {
                    let u = s as f32 / m as f32;
                    let v = t.at(p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u);
                    hi = hi.max(v);
                    lo = lo.min(v);
                }
            }
            sink.push(hi - pad);
            // how far the downhill side stands clear of the land (the plinth: render/plinths.ts)
            lift.push(pad - lo);
            if pad - lo > 3.0 {
                tall.push((pad - lo, c, hi - lo));
            }
            padv.push(pad);
            if pad > 80.0 {
                let e = high.entry(((c[0] / 500.0).floor() as i32, (c[1] / 500.0).floor() as i32)).or_insert((0, 0.0));
                e.0 += 1;
                e.1 = e.1.max(pad);
                let area = kta_core::geom::signed_area(&b.pts).abs();
                let sl = ((t.at(c[0] + 10.0, c[1]) - t.at(c[0] - 10.0, c[1])).hypot(t.at(c[0], c[1] + 10.0) - t.at(c[0], c[1] - 10.0))) / 20.0;
                top.push((pad, c, area, b.height, sl));
            }
            let st = near_street(c);
            if !st.is_empty() {
                let lo = st.iter().map(|p| t.at(p[0], p[1])).fold(f32::INFINITY, f32::min);
                over.push(pad - lo);
                if pad - lo > 10.0 {
                    worst.push((pad - lo, c, pad));
                }
            }
        }
        let cnt = |v: &[f32], x: f32| v.iter().filter(|&&s| s > x).count();
        let nb = sink.len();
        println!("{f}: {nb} buildings");
        println!(
            "  sinking (highest T on the outline - pad): p50 {:.2} p90 {:.2} p99 {:.2} max {:.1} m; > 2 m {}, > 4 m {}, > 8 m {}, > 15 m {}",
            pct(&mut sink.clone(), 0.5),
            pct(&mut sink.clone(), 0.9),
            pct(&mut sink.clone(), 0.99),
            sink.iter().copied().fold(0.0, f32::max),
            cnt(&sink, 2.0),
            cnt(&sink, 4.0),
            cnt(&sink, 8.0),
            cnt(&sink, 15.0)
        );
        println!(
            "  pad over the lowest street within 60 m ({} with a street): p50 {:.2} p90 {:.2} p99 {:.2} m; > 5 m {}, > 10 m {}, > 20 m {}",
            over.len(),
            pct(&mut over.clone(), 0.5),
            pct(&mut over.clone(), 0.9),
            pct(&mut over.clone(), 0.99),
            cnt(&over, 5.0),
            cnt(&over, 10.0),
            cnt(&over, 20.0)
        );
        println!(
            "  plinth (pad - lowest T on the outline): p50 {:.2} p90 {:.2} p99 {:.2} max {:.1} m; > 0.15 m {}, > 1 m {}, > 3 m {}, > 6 m {}",
            pct(&mut lift.clone(), 0.5),
            pct(&mut lift.clone(), 0.9),
            pct(&mut lift.clone(), 0.99),
            lift.iter().copied().fold(0.0, f32::max),
            cnt(&lift, 0.15),
            cnt(&lift, 1.0),
            cnt(&lift, 3.0),
            cnt(&lift, 6.0)
        );
        tall.sort_by(|a, b| b.0.partial_cmp(&a.0).unwrap());
        for (d, c, s) in tall.iter().take(5) {
            println!("    plinth {:.1} m at ({:.0}, {:.0}), outline spread {:.1} m", d, c[0], c[1], s);
        }
        println!("  pads over 50 m: {}, over 100 m: {}", cnt(&padv, 50.0), cnt(&padv, 100.0));
        let line: Vec<String> = high.iter().map(|((i, j), (n, m))| format!("({},{}) {} to {:.0}", i * 500, j * 500, n, m)).collect();
        println!("  pads over 80 m by 500 m cell (x0,z0): {}", line.join("; "));
        top.sort_by(|a, b| b.0.partial_cmp(&a.0).unwrap());
        for (p, c, a, h, sl) in top.iter().take(20) {
            println!("    pad {:.0} m at ({:.0}, {:.0}): {:.0} m2, {:.0} m tall, slope {:.0} %", p, c[0], c[1], a, h, sl * 100.0);
        }
        // the plinth walls the client draws (World::plinths), without the hillside pilot
        w.set_terrain(Terrain::from_bin(&std::fs::read(f).unwrap()).unwrap());
        let pl = w.plinths();
        let (mut area, mut walls, mut tallest) = (0.0f32, 0, 0.0f32);
        for q in pl.chunks(7) {
            let l = (q[2] - q[0]).hypot(q[3] - q[1]);
            walls += 1;
            area += l * -q[5];
            tallest = tallest.max(-q[5] - 0.4);
        }
        println!("  plinth walls: {walls}, {:.0} m2 of face (down to 0.4 m under the land), tallest {:.1} m", area, tallest);
        worst.sort_by(|a, b| b.0.partial_cmp(&a.0).unwrap());
        for (d, c, p) in worst.iter().take(8) {
            println!("    {:.1} m over its streets at ({:.0}, {:.0}), pad {:.1}", d, c[0], c[1], p);
        }
    }
}
