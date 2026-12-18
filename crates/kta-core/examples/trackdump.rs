// Surface and elevated railway tracks near a point, with the rail level the railway solver gives
// each point (crate::railway): for placing elevated and at-grade stations on their viaducts.
// cargo run --release -p kta-core --example trackdump -- web/public/data/tiles seoul x z r
use kta_core::{data, railway};
fn main() {
    let a: Vec<String> = std::env::args().collect();
    let mut map: Option<data::MapData> = None;
    for e in std::fs::read_dir(&a[1]).unwrap() {
        let p = e.unwrap().path();
        let n = p.file_name().unwrap().to_string_lossy().to_string();
        if !n.starts_with(&format!("{}_", a[2])) {
            continue;
        }
        let m = data::parse(&std::fs::read(&p).unwrap()).unwrap();
        match &mut map {
            None => map = Some(m),
            Some(b) => b.merge(m),
        }
    }
    let mut m = map.unwrap();
    kta_core::subway::densify_above_tracks(&mut m);
    let (cx, cz, r): (f32, f32, f32) = (a[3].parse().unwrap(), a[4].parse().unwrap(), a[5].parse().unwrap());
    let rw = railway::Railway::new(&m);
    for p in &rw.piers {
        if (p.p[0] - cx).abs() < r && (p.p[1] - cz).abs() < r {
            println!("pier [{:.1}, {:.1}] half {:.1} h {:.2}", p.p[0], p.p[1], p.half, p.h);
        }
    }
    for (ti, t) in m.tracks.iter().enumerate() {
        if !t.pts.iter().any(|p| (p[0] - cx).abs() < r && (p[1] - cz).abs() < r) {
            continue;
        }
        println!("track {ti} kind {} n {} width {:.1} layer {} flags {} name {}", t.kind, t.n, t.width, t.layer, t.flags, m.name(t.name));
        for (k, p) in t.pts.iter().enumerate() {
            if (p[0] - cx).abs() < r && (p[1] - cz).abs() < r {
                println!("  [{:.1}, {:.1}] y {:.2}", p[0], p[1], rw.ys[ti][k]);
            }
        }
    }
}
