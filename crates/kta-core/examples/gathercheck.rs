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
    for n in 0..(8.0 * 60.0 / dt) as usize {
        w.crowd.clock = n as f32 * dt;
        w.step(dt, 0, [0.0, 1.0]);
        let c = &w.crowd;
        let on: Vec<usize> = c.gathered().chunks_exact(4).map(|q| q[0] as usize).collect();
        if n % 1800 == 0 {
            println!("{:.0} min: {} standing", n as f32 * dt / 60.0, on.len());
        }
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
                }
            }
        }
    }
    println!("standing {:.1} of 12 (most {most}), closest two {near:.2} m apart, passers-by within 0.35 m of someone standing {:.2} % of the time", full as f32 / frames as f32, 100.0 * through as f32 / frames as f32);
}
