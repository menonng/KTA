//! Places what the use points of a map call for (crates/kta-core/src/complex.rs `place_fuel`:
//! gas-station forecourts for now) and writes web/public/data/<region>.uses.json, which the game
//! loads after its first frames.
//! Usage: uses_geo <tiles_dir> <region> <uses_pts.txt> <out.json>
//! (uses_pts.txt comes from tools/world/uses_osm.py; it is raw data and never committed.)
use kta_core::complex::{self, Index};

fn main() {
    let a: Vec<String> = std::env::args().collect();
    if a.len() < 5 {
        eprintln!("usage: uses_geo <tiles_dir> <region> <uses_pts.txt> <out.json>");
        std::process::exit(2);
    }
    let mut parts: Vec<Vec<u8>> = Vec::new();
    let mut names: Vec<_> = std::fs::read_dir(&a[1]).unwrap().map(|e| e.unwrap().path()).filter(|p| p.file_name().unwrap().to_string_lossy().starts_with(&format!("{}_", a[2]))).collect();
    names.sort();
    for p in names {
        parts.push(std::fs::read(&p).unwrap());
    }
    let mut blob = b"KTAM".to_vec();
    blob.extend((parts.len() as u32).to_le_bytes());
    for p in &parts {
        blob.extend((p.len() as u32).to_le_bytes());
    }
    for p in &parts {
        blob.extend(p);
    }
    let w = kta_core::World::new(&blob, 20261127, 0).unwrap();
    let ix = Index::new(&w.map);
    let (mut lo, mut hi) = ([f32::MAX; 2], [f32::MIN; 2]);
    for b in &w.map.buildings {
        for p in &b.pts {
            lo = [lo[0].min(p[0]), lo[1].min(p[1])];
            hi = [hi[0].max(p[0]), hi[1].max(p[1])];
        }
    }
    let text = std::fs::read_to_string(&a[3]).unwrap();
    let (mut seen, mut placed) = (0, 0);
    let mut fuel: Vec<f32> = Vec::new();
    let mut taken: Vec<[f32; 2]> = Vec::new();
    for line in text.lines() {
        let f: Vec<&str> = line.split_whitespace().collect();
        if f.len() < 4 || f[0] != "U" || f[1] != "fuel" {
            continue;
        }
        let p = [f[2].parse::<f32>().unwrap(), f[3].parse::<f32>().unwrap()];
        if p[0] < lo[0] || p[1] < lo[1] || p[0] > hi[0] || p[1] > hi[1] {
            continue;
        }
        seen += 1;
        if std::env::var("DIAG").is_ok() {
            let inside: Vec<String> = ix.buildings([p[0] - 1.0, p[1] - 1.0], [p[0] + 1.0, p[1] + 1.0]).iter().filter(|&&bi| kta_core::geom::point_in_polygon(p, &w.map.buildings[bi as usize].pts)).map(|&bi| { let b = &w.map.buildings[bi as usize]; format!("k{} h{:.1} lv{} n{}", b.kind, b.height, b.levels, b.pts.len()) }).collect();
            eprintln!("fuel ({:.0}, {:.0}) in {:?}", p[0], p[1], inside);
        }
        // the same station mapped as a node and as an area
        if taken.iter().any(|q| (q[0] - p[0]).hypot(q[1] - p[1]) < 40.0) {
            continue;
        }
        if let Some(s) = complex::place_fuel(&w.map, &ix, p, (p[0] * 7.0 + p[1] * 13.0) as i32 as u32) {
            taken.push(p);
            placed += 1;
            for v in [s.c[0], s.c[1], s.yaw, s.len, s.dep, s.brand as f32] {
                fuel.push((v * 100.0).round() / 100.0);
            }
        }
    }
    eprintln!("fuel points in the map {seen}, stations placed {placed}");
    let body: Vec<String> = fuel.iter().map(|v| format!("{v}")).collect();
    std::fs::write(&a[4], format!("{{\"v\":1,\"fuel\":[{}]}}\n", body.join(","))).unwrap();
}
