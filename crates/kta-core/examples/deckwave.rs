//! How much the decks go up and down on the screen (their height and the land's together):
//! deckwave <tiles> <region> <terrain.bin> — before (over the street) and after (laid over the land).
use kta_core::{data, geom::dist2, roadlevel::Levels, terrain::Terrain};
fn main() {
    let a: Vec<String> = std::env::args().collect();
    let mut names: Vec<_> = std::fs::read_dir(&a[1]).unwrap().map(|e| e.unwrap().path()).filter(|p| p.file_name().unwrap().to_string_lossy().starts_with(&format!("{}_", a[2]))).collect();
    names.sort();
    let mut m = data::MapData::default();
    for (i, p) in names.iter().enumerate() {
        let t = data::parse(&std::fs::read(p).unwrap()).unwrap();
        if i == 0 { m = t } else { m.merge(t) }
    }
    let land = std::sync::Arc::new(Terrain::from_bin(&std::fs::read(&a[3]).unwrap()).unwrap());
    let before = Levels::new(&m);
    m.land = Some(land.clone());
    let t0 = std::time::Instant::now();
    let after = Levels::new(&m);
    println!("solve {:.0} ms", t0.elapsed().as_secs_f64() * 1e3);
    for (name, lv) in [("before", &before), ("after", &after)] {
        // the change of grade over 20 m either side, on the screen
        let (mut len, mut bad, mut bad2, mut worst) = (0.0f32, 0.0f32, 0.0f32, Vec::new());
        let (mut mx, mut steep) = (0.0f32, 0.0f32);
        for wi in 0..lv.prof.len() {
            let Some((p, h)) = lv.profile(wi) else { continue };
            let mut s = vec![0.0f32];
            for q in p.windows(2) { s.push(s.last().unwrap() + dist2(q[0], q[1]).sqrt()); }
            let y: Vec<f32> = p.iter().zip(h).map(|(q, h)| land.at(q[0], q[1]) + h).collect();
            let at = |d: f32| { let i = s.partition_point(|&v| v <= d).clamp(1, s.len() - 1); y[i - 1] + (y[i] - y[i - 1]) * ((d - s[i - 1]) / (s[i] - s[i - 1]).max(1e-3)) };
            for i in 0..p.len() {
                if h[i] < 3.0 || s[i] < 20.0 || s[i] + 20.0 > *s.last().unwrap() { continue; }
                let step = if i > 0 { s[i] - s[i - 1] } else { 0.0 };
                let (g0, g1) = ((at(s[i]) - at(s[i] - 20.0)) / 20.0, (at(s[i] + 20.0) - at(s[i])) / 20.0);
                let c = (g1 - g0).abs();
                len += step; mx = mx.max(h[i]);
                if c > 0.04 { bad += step; }
                if c > 0.08 { bad2 += step; worst.push((c, p[i], h[i])); }
                if g0.abs() > 0.09 { steep += step; }
            }
        }
        worst.sort_by(|a, b| b.0.total_cmp(&a.0));
        println!("{name}: decks {:.1} km, grade changes > 4 % in 40 m on {:.1} km, > 8 % on {:.2} km; steeper than 9 % {:.1} km; highest {mx:.1} m; {:?}", len / 1e3, bad / 1e3, bad2 / 1e3, steep / 1e3, worst.iter().take(4).collect::<Vec<_>>());
    }
}
