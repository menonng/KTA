//! What the signs at the signals say (kta_core::streetsigns), round a place or as counts:
//! `roadnames <tiles_dir> seoul [x z r]`.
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
    let w = kta_core::World::new(&out, 1, 10).unwrap();
    let t = std::time::Instant::now();
    let s = w.street_signs();
    println!("{} plates, {} boards, {:.0} ms", s.plates.len() / 3, s.boards.len() / 10, t.elapsed().as_secs_f32() * 1e3);
    let n = |v: f32| w.map.name(v as u16);
    let f: Vec<f32> = a[3..].iter().map(|v| v.parse().unwrap()).collect();
    let near = |x: f32, z: f32| f.len() < 3 || (x - f[0]).hypot(z - f[1]) < f[2];
    let mut names = std::collections::BTreeMap::new();
    for p in s.plates.chunks(3) {
        let h = &w.props.signal_heads[p[0] as usize * 7..][..7];
        *names.entry(n(p[1])).or_insert(0) += 1;
        if f.len() == 3 && near(h[1], h[2]) {
            println!("plate {:.0} {:.0} yaw {:.2} reach {:.1}: {} {}", h[1], h[2], h[3], h[6], n(p[1]), p[2]);
        }
    }
    for b in s.boards.chunks(10) {
        if near(b[0], b[1]) {
            println!("board {:.0} {:.0} yaw {:.2} {:.0} m: ^{} <{} ({}) >{} ({})", b[0], b[1], b[2], b[4], n(b[5]), n(b[6]), n(b[8]), n(b[7]), n(b[9]));
        }
    }
    if f.is_empty() {
        println!("{names:?}");
    }
}
