//! Lays out the hillside pilot zone and reports it (crate::hill), with the layout as JSON for
//! looking at from above:
//! cargo run --release -p kta-core --example hill_dump -- web/public/data/tiles seoul web/public/data/seoul.terrain.bin web/public/data/seoul.hillside.json > out.json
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
    let t = kta_core::terrain::Terrain::from_bin(&std::fs::read(&a[3]).unwrap()).expect("terrain");
    w.set_terrain(t);
    let flat = kta_core::hill::flat_from_json(&std::fs::read_to_string(&a[4]).unwrap());
    let t0 = std::time::Instant::now();
    let dirty = w.set_hill(&flat);
    let ms = t0.elapsed().as_secs_f32() * 1000.0;
    let h = w.hill.as_ref().unwrap();
    let tr = w.terrain.as_ref().unwrap();
    let walls: Vec<f32> = h.pieces.iter().map(|p| p.1).collect();
    let tall = walls.iter().copied().fold(0.0f32, f32::max);
    let lifts: Vec<f32> = h.terraces.iter().map(|te| te.h - tr.pad(&w.map.buildings[te.bld as usize].pts)).collect();
    eprintln!(
        "hill: {:.1} ms, terraces {}, treads {}, ramps {}, humps {}, wall pieces {} (tallest {:.2} m), chunks to mesh {}, mean lift over old pad {:.2} m (max {:.2})",
        ms,
        h.terraces.len(),
        h.treads.len(),
        h.ramps.len(),
        h.bumps.len(),
        h.pieces.len(),
        tall,
        dirty.len(),
        lifts.iter().sum::<f32>() / lifts.len().max(1) as f32,
        lifts.iter().copied().fold(0.0f32, f32::max)
    );
    let r = |v: f32| (v * 100.0).round() / 100.0;
    let pts = |v: &[[f32; 2]]| v.iter().map(|p| format!("[{},{}]", r(p[0]), r(p[1]))).collect::<Vec<_>>().join(",");
    let mut o = String::from("{\"terraces\":[");
    o += &h.terraces.iter().map(|te| format!("{{\"h\":{},\"b\":{},\"f\":[{},{}],\"p\":[{}]}}", r(te.h), te.bld, r(te.front[0]), r(te.front[1]), pts(&te.pts))).collect::<Vec<_>>().join(",\n");
    o += "],\"treads\":[";
    o += &h.treads.iter().map(|td| format!("{{\"h\":{},\"p\":[{}]}}", r(td.h), pts(&td.q))).collect::<Vec<_>>().join(",\n");
    o += "],\"ramps\":[";
    o += &h.ramps.iter().map(|rp| format!("{{\"w\":{},\"p\":[{}]}}", r(rp.w), pts(&rp.pts))).collect::<Vec<_>>().join(",\n");
    o += "],\"pieces\":[";
    o += &h.pieces.iter().map(|(q, hh)| format!("{{\"h\":{},\"p\":[{}]}}", r(*hh), pts(q))).collect::<Vec<_>>().join(",\n");
    o += "]}";
    println!("{o}");
}
