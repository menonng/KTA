// Lists the subway stations and entrances of a region's tiles: cargo run -p kta-core --example stations -- web/public/data/tiles junggu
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
    for s in &m.stations {
        let near = m.entrances.iter().filter(|e| ((e.x - s.x).powi(2) + (e.z - s.z).powi(2)).sqrt() < 300.0).count();
        println!("{:>10} line {:>2} at ({:>6.0}, {:>6.0}) yaw {:>5.2} exits<300m {}", m.names[s.name as usize], s.line, s.x, s.z, s.yaw, near);
    }
    println!("entrances {}", m.entrances.len());
}
