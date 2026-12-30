//! The roads and tunnels below the street, for tools/world/road_level.py: one JSON array of
//! [half width, [[x, y, z], ...]] (m; y under the street) per way that goes down a metre or more.
//! cargo run --release -p kta-core --example sunkroads -- <tiles dir> [region] > sunk.json
use kta_core::{
    data,
    roadlevel::Levels,
    terrain::Terrain,
};

fn main() {
    let a: Vec<String> = std::env::args().collect();
    let region = a.get(2).map_or("seoul", |s| s);
    let mut names: Vec<_> = std::fs::read_dir(&a[1]).unwrap().map(|e| e.unwrap().path()).filter(|p| p.file_name().unwrap().to_string_lossy().starts_with(&format!("{region}_"))).collect();
    names.sort();
    let mut m = data::MapData::default();
    for (i, p) in names.iter().enumerate() {
        let t = data::parse(&std::fs::read(p).unwrap()).unwrap();
        if i == 0 {
            m = t
        } else {
            m.merge(t)
        }
    }
    m.land = Some(std::sync::Arc::new(Terrain::for_check(&a[1], region).unwrap()));
    // (way, half width, points, then x, y, z of each)
    let l = Levels::new(&m).flatten();
    let (mut i, mut out) = (0, Vec::new());
    while i < l.len() {
        let n = l[i + 2] as usize;
        let p = &l[i + 3..i + 3 + n * 3];
        if p.iter().skip(1).step_by(3).any(|&y| y <= -1.0) {
            let pts: Vec<String> = p.chunks(3).map(|q| format!("[{:.3},{:.3},{:.3}]", q[0], q[1], q[2])).collect();
            out.push(format!("[{:.3},[{}]]", l[i + 1], pts.join(",")));
        }
        i += 3 + n * 3;
    }
    println!("[{}]", out.join(",\n"));
}
