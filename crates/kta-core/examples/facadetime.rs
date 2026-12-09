//! Time of kta_core::facade::styles over a region and the share of each facade type per zone.
//! Usage: facadetime <tiles_dir> <region>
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
    let m = kta_core::data::parse(&out).unwrap();
    let t = std::time::Instant::now();
    let zs = kta_core::mesh::zones(&m);
    let tz = t.elapsed().as_secs_f64() * 1e3;
    let t = std::time::Instant::now();
    let st = kta_core::facade::styles(&m, &zs);
    let ts = t.elapsed().as_secs_f64() * 1e3;
    println!("buildings {} zones {:.1} ms styles {:.1} ms", m.buildings.len(), tz, ts);
    let mats = ["render", "red_brick", "dark_brick", "tile", "mosaic", "concrete", "metal", "granite"];
    let fens = ["punch", "ribbon", "fins", "curtain"];
    for z in 0..8u8 {
        let mut h = std::collections::BTreeMap::new();
        let mut n = 0;
        for (i, &s) in st.iter().enumerate() {
            if zs[i] != z {
                continue;
            }
            n += 1;
            let k = if s >> 3 == 3 { "curtain".to_string() } else { format!("{}/{}", mats[(s & 7) as usize], fens[(s >> 3) as usize]) };
            *h.entry(k).or_insert(0) += 1;
        }
        let mut v: Vec<_> = h.into_iter().collect();
        v.sort_by(|a, b| b.1.cmp(&a.1));
        let line: Vec<String> = v.iter().take(9).map(|(k, c)| format!("{} {:.0}%", k, *c as f32 * 100.0 / n.max(1) as f32)).collect();
        println!("zone {} ({}): {}", z, n, line.join(", "));
    }
}
