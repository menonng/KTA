//! What the collision grid holds round a point: probe <tiles_dir> <region> <x> <z> [r=8]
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
    let r: f32 = a.get(5).and_then(|s| s.parse().ok()).unwrap_or(8.0);
    let w = kta_core::World::new(&out, 20261127, 0).unwrap();
    let d = |p: [f32; 2]| ((p[0] - x).powi(2) + (p[1] - z).powi(2)).sqrt();
    for c in w.props.parked.chunks(5) {
        if d([c[0], c[1]]) < r {
            println!("parked ({:.1}, {:.1}) yaw {:.2} type {}", c[0], c[1], c[2], c[3]);
        }
    }
    for (q, h) in &w.props.obstacles {
        let c = [(q[0][0] + q[2][0]) * 0.5, (q[0][1] + q[2][1]) * 0.5];
        if d(c) < r {
            println!("obstacle ({:.1}, {:.1}) size {:.1} x {:.1} h {h:.1}", c[0], c[1], d2(q[0], q[1]), d2(q[1], q[2]));
        }
    }
    for (q, h, _) in &w.props.kit_obstacles {
        let c = [(q[0][0] + q[2][0]) * 0.5, (q[0][1] + q[2][1]) * 0.5];
        if d(c) < r {
            println!("kit obstacle ({:.1}, {:.1}) size {:.1} x {:.1} h {h:.1}", c[0], c[1], d2(q[0], q[1]), d2(q[1], q[2]));
        }
    }
    for s in &w.grid.segs {
        let c = [(s[0][0] + s[1][0]) * 0.5, (s[0][1] + s[1][1]) * 0.5];
        if d(c) < r {
            println!("seg ({:.1}, {:.1})-({:.1}, {:.1})", s[0][0], s[0][1], s[1][0], s[1][1]);
        }
    }
    for rd in &w.map.roads {
        for s in rd.pts.windows(2) {
            // (the second value is the place along the segment, not a distance)
            let (c, _) = kta_core::geom::closest_on_segment([x, z], s[0], s[1]);
            if d(c) < r {
                println!("road kind {} width {:.1} nearest ({:.1}, {:.1}) seg ({:.1}, {:.1})-({:.1}, {:.1})", rd.kind, rd.width, c[0], c[1], s[0][0], s[0][1], s[1][0], s[1][1]);
            }
        }
    }
}
fn d2(a: [f32; 2], b: [f32; 2]) -> f32 {
    ((a[0] - b[0]).powi(2) + (a[1] - b[1]).powi(2)).sqrt()
}
