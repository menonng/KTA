//! How close people walk to one another: a minute of the street round each place, as it was without
//! `sim/apart.rs` and with it. Usage: crowdgap <tiles_dir> <region> [crowd] [x,z ...]
//! Prints, of the people within 60 m: how many, those whose nearest neighbour is under 0.35 m and under 0.55 m,
//! those inside something solid, the middle distance to the nearest, and the time of a step.
fn main() {
    let a: Vec<String> = std::env::args().collect();
    let mut names: Vec<_> = std::fs::read_dir(&a[1]).unwrap().map(|e| e.unwrap().path()).filter(|p| p.file_name().unwrap().to_string_lossy().starts_with(&format!("{}_", a[2]))).collect();
    names.sort();
    let parts: Vec<Vec<u8>> = names.iter().map(|p| std::fs::read(p).unwrap()).collect();
    let mut out = b"KTAM".to_vec();
    out.extend((parts.len() as u32).to_le_bytes());
    parts.iter().for_each(|p| out.extend((p.len() as u32).to_le_bytes()));
    parts.iter().for_each(|p| out.extend(p));
    let n: usize = a.get(3).and_then(|s| s.parse().ok()).unwrap_or(420);
    let places: Vec<[f32; 2]> = if a.len() > 4 { a[4..].iter().map(|s| { let v: Vec<f32> = s.split(',').map(|x| x.parse().unwrap()).collect(); [v[0], v[1]] }).collect() } else { vec![[4112.0, 232.0], [4208.0, 200.0], [0.0, 20.0], [5230.0, -560.0], [4600.0, -900.0]] };
    let mut b = kta_core::WorldBoot::new(&out, 20261127, n).unwrap();
    if let Some(t) = kta_core::terrain::Terrain::for_check(&a[1], &a[2]) {
        b.set_land(t);
    }
    while !b.step() {}
    let mut w = b.finish();
    for p in places {
        for on in [false, true] {
            w.crowd.spaced = on;
            w.place_player(p[0] + 900.0, p[1], 0.0, 0.0);
            w.driving = true;
            for _ in 0..30 {
                w.step(1.0 / 30.0, 0, [0.0, 1.0]);
            }
            w.place_player(p[0], p[1], 0.0, 0.0);
            let mut aloft = 0usize;
            let (mut all, mut near, mut close, mut solid, mut ds, mut us) = (0usize, 0usize, 0usize, 0usize, Vec::new(), 0u128);
            for f in 0..60 * 60 {
                let t = std::time::Instant::now();
                w.step(1.0 / 60.0, 0, [0.0, 1.0]);
                us += t.elapsed().as_micros();
                if f < 1200 || f % 60 != 0 {
                    continue;
                }
                let q: Vec<[f32; 2]> = w.crowd.out.chunks_exact(4).filter(|o| (o[0] - p[0]).hypot(o[1] - p[1]) < 60.0).map(|o| [o[0], o[1]]).collect();
                aloft += (0..w.crowd.out.len() / 4).filter(|&i| w.crowd.aloft(i).is_some() && (w.crowd.out[i * 4] - p[0]).hypot(w.crowd.out[i * 4 + 1] - p[1]) < 120.0).count();
                for (i, c) in q.iter().enumerate() {
                    let d = q.iter().enumerate().filter(|(j, _)| *j != i).map(|(_, e)| (c[0] - e[0]).hypot(c[1] - e[1])).fold(99.0, f32::min);
                    all += 1;
                    near += (d < 0.35) as usize;
                    close += (d < 0.55) as usize;
                    solid += w.grid.deepest(*c, 0.1).is_some() as usize;
                    ds.push(d);
                }
            }
            ds.sort_by(f32::total_cmp);
            let pc = |k: usize| 100.0 * k as f32 / all.max(1) as f32;
            println!("{:>6.0},{:<6.0} {}  people {:>4}  under 0.35 m {:>5.1} %  under 0.55 m {:>5.1} %  in something {:>4.1} %  middle gap {:.2} m  step {} us  on decks within 120 m {}", p[0], p[1], if on { "now   " } else { "before" }, all / 40, pc(near), pc(close), pc(solid), ds.get(ds.len() / 2).copied().unwrap_or(0.0), us / 3600, aloft / 40);
        }
    }
}
