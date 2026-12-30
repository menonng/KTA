//! People and pedestrian signals, without a browser: walks the crowd round a few junctions for
//! some minutes and counts how crossings are begun, who waits, and who is on a carriageway with
//! traffic without being on a crossing. No cars (tools/checks/crossing.mjs runs the real traffic).
//! PRESS=2: a crowded street (Crowd::set_press).
//! Usage: crosscheck <tiles_dir> <region> [crowd] [minutes] [x,z ...]
use kta_core::sim::{CROSSING, PARKED, STAND_SIGNAL};

fn main() {
    let a: Vec<String> = std::env::args().collect();
    let mut names: Vec<_> = std::fs::read_dir(&a[1]).unwrap().map(|e| e.unwrap().path()).filter(|p| p.file_name().unwrap().to_string_lossy().starts_with(&format!("{}_", a[2]))).collect();
    names.sort();
    let parts: Vec<Vec<u8>> = names.iter().map(|p| std::fs::read(p).unwrap()).collect();
    let mut out = b"KTAM".to_vec();
    out.extend((parts.len() as u32).to_le_bytes());
    parts.iter().for_each(|p| out.extend((p.len() as u32).to_le_bytes()));
    parts.iter().for_each(|p| out.extend(p));
    let crowd: usize = a.get(3).and_then(|s| s.parse().ok()).unwrap_or(320);
    let minutes: f32 = a.get(4).and_then(|s| s.parse().ok()).unwrap_or(5.0);
    let mut at: Vec<[f32; 2]> = a.iter().skip(5).filter_map(|s| s.split_once(',').map(|(x, z)| [x.parse().unwrap(), z.parse().unwrap()])).collect();
    let mut w = kta_core::World::new(&out, 20261127, crowd).unwrap();
    w.release_boot();
    if let Some(k) = std::env::var("PRESS").ok().and_then(|s| s.parse().ok()) {
        w.crowd.set_press(k);
    }
    let st = w.crowd.streets().unwrap();
    let (n, sig, small) = (st.list.len(), st.list.iter().filter(|c| c.site >= 0).count(), st.list.iter().filter(|c| c.small()).count());
    let mut ws: Vec<f32> = st.list.iter().map(|c| c.width).collect();
    ws.sort_by(|a, b| a.total_cmp(b));
    println!("crossings {n} (painted crosswalks {}), signalled {sig}, small {small}, width p50 {:.1} p90 {:.1} p99 {:.1} max {:.1}", w.props.crosswalk_info.len(), ws[n / 2], ws[n * 9 / 10], ws[n * 99 / 100], ws[n - 1]);
    if at.is_empty() {
        // The squares with the most signalled crossings, apart from each other.
        let mut n: std::collections::HashMap<(i32, i32), u32> = Default::default();
        st.list.iter().filter(|c| c.site >= 0).for_each(|c| *n.entry(((c.e[0][0] / 200.0).floor() as i32, (c.e[0][1] / 200.0).floor() as i32)).or_default() += 1);
        let mut v: Vec<_> = n.into_iter().collect();
        v.sort_by_key(|(k, n)| (u32::MAX - n, *k));
        for (k, _) in v {
            let p = [k.0 as f32 * 200.0 + 100.0, k.1 as f32 * 200.0 + 100.0];
            if at.len() < 6 && at.iter().all(|q| (q[0] - p[0]).hypot(q[1] - p[1]) > 900.0) {
                at.push(p);
            }
        }
    }
    for p in at {
        w.spawn(p[0], p[1]);
        w.crowd.tally = Default::default();
        let (mut frames, mut wait, mut most, mut on, mut off, mut solo, mut out_n, mut jump, mut ms) = (0u32, 0usize, 0usize, 0usize, 0usize, 0usize, 0usize, 0u32, 0.0f64);
        let mut solid = 0usize;
        let mut last: Vec<[f32; 2]> = Vec::new();
        let dt = 1.0 / 30.0;
        let mut worst = Vec::new();
        // How long each one has been on a crossing, or off one on the roadway (s), and the longest.
        let mut since = vec![[0.0f32; 2]; crowd];
        let mut longest = [0.0f32; 2];
        for f in 0..((minutes + 1.0) * 60.0 / dt) as u32 {
            w.crowd.clock = f as f32 * dt;
            let t = std::time::Instant::now();
            w.step(dt, 0, [0.0, 1.0]);
            if f as f32 * dt < 60.0 {
                w.crowd.tally = Default::default();
                continue;
            }
            ms += t.elapsed().as_secs_f64() * 1e3;
            frames += 1;
            let c = &w.crowd;
            let s = c.streets().unwrap();
            let mut nw = 0;
            for i in 0..crowd {
                let q = [c.out[i * 4], c.out[i * 4 + 1]];
                if q[0] >= PARKED {
                    continue;
                }
                out_n += 1;
                if f % 15 == 0 {
                    let r = w.resolve_circle(q[0], q[1], 0.2);
                    solid += ((r[0] - q[0]).hypot(r[1] - q[1]) > 0.05) as usize;
                }
                nw += (c.info[i] & 7 == STAND_SIGNAL) as usize;
                let crossing = c.info[i] & CROSSING != 0;
                for (k, on) in [crossing, !crossing && s.inside(q)].into_iter().enumerate() {
                    since[i][k] = if on { since[i][k] + dt } else { 0.0 };
                    longest[k] = longest[k].max(since[i][k]);
                }
                on += crossing as usize;
                if !crossing && s.inside(q) {
                    off += 1;
                    solo += (c.info[i] & 8 == 0) as usize;
                    if worst.len() < 6 && f % 97 == 0 {
                        worst.push((q, c.info[i]));
                    }
                }
                if let Some(l) = last.get(i) {
                    let d = (l[0] - q[0]).hypot(l[1] - q[1]);
                    // (a longer one is somebody else's arrival out of sight; past 200 m nobody is drawn
                    // and people are put back beside their company)
                    let j = d > 0.45 && d < 9.0 && (q[0] - p[0]).hypot(q[1] - p[1]) < 200.0;
                    jump += j as u32;
                    if j && std::env::var("JUMPS").is_ok() {
                        println!("jump {i} {d:.2} m {:?} -> {q:?} info {}", l, c.info[i]);
                    }
                }
            }
            wait += nw;
            most = most.max(nw);
            last = (0..crowd).map(|i| [c.out[i * 4], c.out[i * 4 + 1]]).collect();
        }
        let per = |n: usize| n as f64 / frames as f64;
        let t = &w.crowd.tally;
        println!("({:.0}, {:.0}): {:.0} out, waiting {:.1} (most {most}), crossing {:.1}, on the roadway off a crossing {:.2} (alone {:.2}), jumps {jump}, {:.3} ms/step", p[0], p[1], per(out_n), per(wait), per(on), per(off), per(solo), ms / frames as f64);
        println!("    in a wall or a thing: {:.2} % of them", solid as f64 * 1500.0 / out_n.max(1) as f64);
        println!("    longest on a crossing {:.0} s, on the roadway off one {:.0} s", longest[0], longest[1]);
        println!("    {t:?} mean wait {:.1} s", t.wait_s / t.waits.max(1) as f32);
        if !worst.is_empty() {
            println!("    off crossings at {worst:?}");
        }
    }
}
