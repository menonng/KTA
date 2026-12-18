//! Raised surfaces (pavement, kerb, median platforms) over the median bus lanes: samples each bus
//! ribbon every 2 m along and every 0.25 m across, and counts samples whose walking surface is
//! above the carriageway. Usage: busoverlap <tiles_dir> <region>
use kta_core::data::{road, ONEWAY};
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
    let w = kta_core::World::new(&out, 20261127, 0).unwrap();
    let m = &w.map;
    let (mut total, mut raised) = (0u64, 0u64);
    // samples by lateral offset (-1.75..1.75 m, 0.25 m bins; + is the ribbon's left)
    let mut by_off = [0u64; 15];
    let mut spots: Vec<(f32, [f32; 2], String, f32)> = Vec::new();
    for (i, r) in m.roads.iter().enumerate() {
        if r.kind & !ONEWAY != road::BUS || r.pts.len() < 2 || kta_core::streets::general_bus_lane(m, i) {
            continue;
        }
        let h = r.width * 0.5;
        for s in r.pts.windows(2) {
            let d = [s[1][0] - s[0][0], s[1][1] - s[0][1]];
            let l = (d[0] * d[0] + d[1] * d[1]).sqrt();
            if l < 0.01 {
                continue;
            }
            let (t, n) = ([d[0] / l, d[1] / l], [d[1] / l, -d[0] / l]);
            let mut a = 1.0;
            while a < l - 1.0 {
                let c = [s[0][0] + t[0] * a, s[0][1] + t[1] * a];
                let mut worst = 0.0f32;
                for (k, o) in (0..15).map(|k| (k, -h + k as f32 * 0.25)).filter(|(_, o)| o.abs() <= h) {
                    let p = [c[0] + n[0] * o, c[1] + n[1] * o];
                    total += 1;
                    let y = w.ground_height(p);
                    if y > 0.05 {
                        raised += 1;
                        by_off[k] += 1;
                        worst = worst.max(o.abs());
                    }
                }
                if worst > 0.0 {
                    let name = kta_core::streets::street_of(m, i, None).map_or("?".to_string(), |n| m.name(n).to_string());
                    spots.push((worst, c, name, 0.0));
                }
                a += 2.0;
            }
        }
    }
    println!("samples {} raised {} ({:.2} %)", total, raised, raised as f64 * 100.0 / total.max(1) as f64);
    for (k, c) in by_off.iter().enumerate() {
        println!("  offset {:+.2}: {}", -1.75 + k as f32 * 0.25, c);
    }
    let mut per: std::collections::BTreeMap<String, u32> = Default::default();
    for s in &spots {
        *per.entry(s.2.clone()).or_default() += 1;
    }
    for (n, c) in &per {
        println!("  {} {} stations (2 m) with raised ground", n, c);
    }
    for s in spots.iter().step_by((spots.len() / 25).max(1)) {
        println!("  at ({:.1}, {:.1}) {}", s.1[0], s.1[1], s.2);
    }
}
