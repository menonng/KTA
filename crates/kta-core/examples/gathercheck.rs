//! People standing together (sim/gather.rs), without a browser: walks the crowd round one ring of
//! listeners on the real map for some minutes and counts how full it gets, how close people stand,
//! and who walks through it. Usage: gathercheck <tiles_dir> <region> <x> <z> <yaw> <r> [crowd] [player x z]
use kta_core::sim::PARKED;

fn main() {
    let a: Vec<String> = std::env::args().collect();
    let mut names: Vec<_> = std::fs::read_dir(&a[1]).unwrap().map(|e| e.unwrap().path()).filter(|p| p.file_name().unwrap().to_string_lossy().starts_with(&format!("{}_", a[2]))).collect();
    names.sort();
    let parts: Vec<Vec<u8>> = names.iter().map(|p| std::fs::read(p).unwrap()).collect();
    let mut out = b"KTAM".to_vec();
    out.extend((parts.len() as u32).to_le_bytes());
    parts.iter().for_each(|p| out.extend((p.len() as u32).to_le_bytes()));
    parts.iter().for_each(|p| out.extend(p));
    let f = |i: usize, d: f32| a.get(i).map_or(d, |s| s.parse().unwrap());
    let (x, z, yaw, r, crowd) = (f(3, 0.0), f(4, 0.0), f(5, 0.0), f(6, 3.0), f(7, 320.0) as usize);
    let mut w = kta_core::World::new(&out, 20261127, crowd).unwrap();
    w.release_boot();
    if let Some(k) = std::env::var("PRESS").ok().and_then(|s| s.parse().ok()) {
        w.crowd.set_press(k);
    }
    // GATHER=<file>: the client's own places (a line of places, a line of circles), the player
    // jumping there from 180 m off (looking that way) after half a minute; how many stand at each company by the time.
    if let Ok(p) = std::env::var("GATHER") {
        let t = std::fs::read_to_string(p).unwrap();
        let l: Vec<Vec<f32>> = t.lines().map(|l| l.split(',').filter_map(|v| v.parse().ok()).collect()).collect();
        w.crowd.set_active(crowd * 6 / 10);
        w.crowd.set_gather(&l[0], &l[1]);
        w.spawn(x - 160.0, z + 90.0);
        for n in 0..(100.0 / 0.05) as usize {
            if n == 600 {
                w.spawn(x + 6.0, z + 6.0);
                println!("-- there");
            }
            w.step(0.05, 0, [-0.7, -0.7]);
            if n < 600 { w.crowd.set_view([x - 160.0, z + 90.0], [0.87, -0.49]) } else { w.crowd.set_view([x + 6.0, z + 6.0], [-0.7, -0.7]) }
            if n % 100 == 0 {
                let mut c = [0; 8];
                w.crowd.gathered().chunks_exact(4).for_each(|q| c[q[3] as usize] += 1);
                let near = (0..crowd).filter(|&i| (w.crowd.out[i * 4] - x).hypot(w.crowd.out[i * 4 + 1] - z) < 30.0).count();
                println!("{:3} s: {:?}, {near} people within 30 m", n / 20, &c[..5]);
            }
        }
        return;
    }
    // JUMPS=x,z,seconds;...: how many of the street's people are out, and near, after each jump.
    if let Ok(j) = std::env::var("JUMPS") {
        w.crowd.set_active(crowd * 2 / 3);
        let nums = |p: String| -> Vec<Vec<f32>> { std::fs::read_to_string(p).unwrap().lines().map(|l| l.split(',').filter_map(|v| v.parse().ok()).collect()).collect() };
        // DOORS=<file>: the client's doors (x, z, kind, ..); PLACES=<file>: its places, as for GATHER.
        if let Ok(p) = std::env::var("DOORS") {
            w.crowd.set_doors(nums(p)[0].chunks_exact(3).map(|c| kta_core::sim::Door { p: [c[0], c[1]], kind: c[2] as u8 }).collect());
        }
        // (they reach the core half a second after the first jump, as in the game)
        let mut places = std::env::var("PLACES").ok().map(nums);
        // WALK=x,z;x,z;..: on foot along these points first (1.4 m/s, looking ahead): who is in view.
        if let Ok(t) = std::env::var("WALK") {
            let t: Vec<[f32; 2]> = t.split(';').map(|p| p.split_once(',').map(|(x, z)| [x.parse().unwrap(), z.parse().unwrap()]).unwrap()).collect();
            w.spawn(t[0][0], t[0][1]);
            let mut n = 0;
            for e in t.windows(2) {
                let l = (e[1][0] - e[0][0]).hypot(e[1][1] - e[0][1]);
                let f = [(e[1][0] - e[0][0]) / l, (e[1][1] - e[0][1]) / l];
                for k in 0..(l / 0.07) as usize {
                    let p = [e[0][0] + f[0] * k as f32 * 0.07, e[0][1] + f[1] * k as f32 * 0.07];
                    w.player.state[0] = p[0];
                    w.player.state[2] = p[1];
                    if let Some(l) = places.take_if(|_| n == 10) {
                        w.crowd.set_gather(&l[0], &l[1]);
                    }
                    w.step(0.05, 0, f);
                    if n % 400 == 0 {
                        let seen = |r: f32| (0..crowd).filter(|&i| { let v = [w.crowd.out[i * 4] - p[0], w.crowd.out[i * 4 + 1] - p[1]]; let d = v[0].hypot(v[1]); d < r && v[0] * f[0] + v[1] * f[1] > 0.6 * d }).count();
                        // (and what the others do: standing within 60 m by why, indoors)
                        let mut why = [0; 8];
                        (0..crowd).filter(|&i| (w.crowd.out[i * 4] - p[0]).hypot(w.crowd.out[i * 4 + 1] - p[1]) < 60.0).for_each(|i| why[(w.crowd.info[i] & 7) as usize] += 1);
                        let inside = (0..crowd * 2 / 3).filter(|&i| w.crowd.out[i * 4] >= kta_core::sim::PARKED).count();
                        println!("{:3} s ({:.0}, {:.0}): ahead within 30/60/80/100 m {:?}, round 60 m by standing {why:?}, not out {inside}", n / 20, p[0], p[1], [30.0, 60.0, 80.0, 100.0].map(seen));
                    }
                    n += 1;
                }
            }
        }
        for q in j.split(';') {
            let q: Vec<f32> = q.split(',').map(|v| v.parse().unwrap()).collect();
            w.spawn(q[0], q[1]);
            for n in 0..=(q[2] / 0.05) as usize {
                if n % 100 == 0 {
                    let at = |i: usize| [w.crowd.out[i * 4], w.crowd.out[i * 4 + 1]];
                    let near = |r: f32| (0..crowd).filter(|&i| (at(i)[0] - q[0]).hypot(at(i)[1] - q[1]) < r).count();
                    println!("({}, {}) {:3} s: out {} of {}, within 30/60/100/200 m {:?}", q[0], q[1], n / 20, near(1e5), crowd * 2 / 3, [30.0, 60.0, 100.0, 200.0].map(near));
                }
                if let Some(l) = places.take_if(|_| n == 10) {
                    w.crowd.set_gather(&l[0], &l[1]);
                }
                w.step(0.05, 0, [0.0, 1.0]);
            }
            let mut c = [0; 8];
            w.crowd.gathered().chunks_exact(4).for_each(|q| c[q[3] as usize] += 1);
            println!("standing at each company: {:?}", &c[..5]);
        }
        return;
    }
    // The ring as sim/gather.ts lays it out (without its gaps).
    let (sx, sz) = (x - yaw.sin() * 1.5, z - yaw.cos() * 1.5);
    let mut s = Vec::new();
    for k in 0..12 {
        let rad = r * 0.85 + 0.9 + (k / 7) as f32 * 0.85;
        let t = yaw + (k % 7) as f32 * 0.24 - 0.72;
        let p = |q: f32| [sx + t.sin() * q, sz + t.cos() * q];
        s.extend([p(rad)[0], p(rad)[1], t + 3.14, p(r * 0.85 + 2.9)[0], p(r * 0.85 + 2.9)[1], 0.0, 1.0, 150.0]);
    }
    w.crowd.set_gather(&s, &[x, z, r]);
    w.spawn(f(8, x - 40.0), f(9, z + 40.0));
    let (mut full, mut frames, mut near, mut through, mut most) = (0usize, 0usize, f32::MAX, 0usize, 0usize);
    let dt = 1.0 / 30.0;
    // (who brushed past whom lately: did they come to stand here, had they just left)
    let (mut last_on, mut brush) = (vec![-1i32; crowd], Vec::<(usize, i32)>::new());
    let (mut come, mut leave, mut pass) = (0, 0, 0);
    for n in 0..(8.0 * 60.0 / dt) as usize {
        w.crowd.clock = n as f32 * dt;
        w.step(dt, 0, [0.0, 1.0]);
        let n = n as i32;
        let c = &w.crowd;
        let on: Vec<usize> = c.gathered().chunks_exact(4).map(|q| q[0] as usize).collect();
        if n % 1800 == 0 {
            println!("{:.0} min: {} standing", n as f32 * dt / 60.0, on.len());
        }
        on.iter().for_each(|&i| last_on[i] = n);
        brush.retain(|&(j, t)| {
            if last_on[j] > t {
                come += 1;
            } else if n - t > 450 {
                pass += 1;
            } else {
                return true;
            }
            false
        });
        if n < 1800 {
            continue;
        }
        let at = |i: usize| [c.out[i * 4], c.out[i * 4 + 1]];
        frames += 1;
        full += on.len();
        most = most.max(on.len());
        for &i in &on {
            for j in 0..crowd {
                let (p, q) = (at(i), at(j));
                let d = (p[0] - q[0]).hypot(p[1] - q[1]);
                if j != i && q[0] < PARKED && on.contains(&j) {
                    near = near.min(d);
                } else if j != i && d < 0.35 {
                    through += 1;
                    if last_on[j] >= 0 && n - last_on[j] < 300 {
                        leave += 1;
                    } else {
                        brush.push((j, n));
                    }
                }
            }
        }
    }
    println!("standing {:.1} of 12 (most {most}), closest two {near:.2} m apart, passers-by within 0.35 m of someone standing {:.2} % of the time", full as f32 / frames as f32, 100.0 * through as f32 / frames as f32);
    println!("of those (frames): coming to stand {come}, just leaving {leave}, passing {pass}");
}
