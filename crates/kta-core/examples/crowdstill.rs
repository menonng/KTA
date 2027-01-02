//! Who near a place does not get anywhere in half a minute, and what the crowd says he is doing (crowd.info).
//! Usage: crowdstill <tiles_dir> <region> [crowd] [x,z,height ...]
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
    let places: Vec<Vec<f32>> = a[4..].iter().map(|s| s.split(',').map(|x| x.parse().unwrap()).collect()).collect();
    let mut b = kta_core::WorldBoot::new(&out, 20261127, n).unwrap();
    if let Some(t) = kta_core::terrain::Terrain::for_check(&a[1], &a[2]) {
        b.set_land(t);
    }
    while !b.step() {}
    let mut w = b.finish();
    for p in places {
        w.place_player(p[0] + 900.0, p[1], 0.0, 0.0);
        w.driving = true;
        for _ in 0..30 {
            w.step(1.0 / 30.0, 0, [0.0, 1.0]);
        }
        w.place_player(p[0], p[1], 0.0, 0.0);
        w.floor = p.get(2).copied().unwrap_or(0.0);
        for _ in 0..30 * 20 {
            w.step(1.0 / 30.0, 0, [0.0, 1.0]);
        }
        let n = w.crowd.out.len() / 4;
        let was: Vec<[f32; 2]> = (0..n).map(|i| [w.crowd.out[i * 4], w.crowd.out[i * 4 + 1]]).collect();
        let info: Vec<String> = (0..n).map(|i| w.crowd.doing(i)).collect();
        let mut far = vec![0f32; n];
        for _ in 0..30 * 30 {
            w.step(1.0 / 30.0, 0, [0.0, 1.0]);
            for i in 0..n.min(w.crowd.out.len() / 4) {
                far[i] = far[i].max((w.crowd.out[i * 4] - was[i][0]).hypot(w.crowd.out[i * 4 + 1] - was[i][1]));
            }
        }
        let near: Vec<usize> = (0..n).filter(|&i| (was[i][0] - p[0]).hypot(was[i][1] - p[1]) < 50.0).collect();
        let still: Vec<usize> = near.iter().copied().filter(|&i| far[i] < 1.5).collect();
        println!("{:.0},{:.0}: {} near, {} do not get anywhere", p[0], p[1], near.len(), still.len());
        let mut by = std::collections::BTreeMap::new();
        for &i in &still {
            *by.entry(format!("{} {}", if w.crowd.aloft(i).is_some() { "aloft" } else { "street" }, info[i])).or_insert(0) += 1;
        }
        println!("  {by:?}");
    }
}
