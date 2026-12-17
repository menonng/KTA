//! What the map holds round a point, as JSON: buildings (outline, height, levels, kind), roads,
//! subway entrances and wall signs within r. For laying out a hand-built landmark against the
//! map: site_dump <tiles_dir> <region> <x> <z> [r=120]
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
    let (x, z): (f32, f32) = (a[3].parse().unwrap(), a[4].parse().unwrap());
    let r: f32 = a.get(5).and_then(|s| s.parse().ok()).unwrap_or(120.0);
    let w = kta_core::World::new(&out, 20261127, 0).unwrap();
    let near = |p: &[[f32; 2]]| p.iter().any(|q| (q[0] - x).hypot(q[1] - z) < r);
    let pts = |p: &[[f32; 2]]| p.iter().map(|q| format!("[{:.1},{:.1}]", q[0], q[1])).collect::<Vec<_>>().join(",");
    println!("{{\"buildings\":[");
    let mut first = true;
    for (i, b) in w.map.buildings.iter().enumerate() {
        if !near(&b.pts) {
            continue;
        }
        println!("{}{{\"i\":{i},\"h\":{:.1},\"lv\":{},\"kind\":{},\"shop\":{},\"grounds\":{},\"seed\":{},\"pts\":[{}]}}", if first { "" } else { "," }, b.height, b.levels, b.kind, b.shop, b.grounds, b.seed, pts(&b.pts));
        first = false;
    }
    println!("],\"roads\":[");
    first = true;
    for r in &w.map.roads {
        if !near(&r.pts) {
            continue;
        }
        println!("{}{{\"k\":{},\"w\":{:.1},\"pts\":[{}]}}", if first { "" } else { "," }, r.kind, r.width, pts(&r.pts));
        first = false;
    }
    println!("],\"entrances\":[");
    first = true;
    for e in &w.map.entrances {
        if (e.x - x).hypot(e.z - z) > r {
            continue;
        }
        println!("{}{{\"x\":{:.1},\"z\":{:.1},\"yaw\":{:.3},\"no\":{}}}", if first { "" } else { "," }, e.x, e.z, e.yaw, e.exit_no);
        first = false;
    }
    println!("],\"signs\":[");
    first = true;
    for s in &w.map.signs {
        if (s.x - x).hypot(s.z - z) > r {
            continue;
        }
        println!("{}{{\"x\":{:.1},\"y\":{:.1},\"z\":{:.1},\"yaw\":{:.2},\"w\":{:.1},\"h\":{:.1},\"label\":{}}}", if first { "" } else { "," }, s.x, s.y, s.z, s.yaw, s.w, s.h, s.label);
        first = false;
    }
    println!("],\"lifted\":{}}}", w.lifted.iter().filter(|l| near(&l.pts)).count());
}
