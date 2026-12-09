// Lists buildings whose footprint a through road runs under for a long way (elevated stations,
// buildings bridging a street): cargo run --release -p kta-core --example overroad -- web/public/data/tiles seoul
use kta_core::data;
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
    let m = map.unwrap();
    let t = std::time::Instant::now();
    let hits = kta_core::overroad::find(&m);
    eprintln!("{} of {} buildings, {:.1} ms", hits.len(), m.buildings.len(), t.elapsed().as_secs_f64() * 1e3);
    for (bi, len, kind) in hits {
        let b = &m.buildings[bi];
        let (mut cx, mut cz) = (0.0, 0.0);
        for p in &b.pts {
            cx += p[0];
            cz += p[1];
        }
        let n = b.pts.len() as f32;
        println!("b{bi} at ({:.0}, {:.0}) h {:.0} kind {} pts {} under-road {:.0} m (road kind {})", cx / n, cz / n, b.height, b.kind & 7, b.pts.len(), len, kind);
    }
}
