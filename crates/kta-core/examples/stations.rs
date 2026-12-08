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
        println!("{:>10} line {:>2} at ({:>6.0}, {:>6.0}) yaw {:>5.2} ({:e}) exits<300m {}", m.names[s.name as usize], s.line, s.x, s.z, s.yaw, s.yaw, near);
    }
    println!("entrances {}", m.entrances.len());
    // The boxes the game builds: station, line, platform floor, axis.
    let u = kta_core::subway::Underground::new(&m);
    for f in u.features.chunks(7) {
        if f[0] == kta_core::subway::F_STATION {
            println!("box {:>10} line {:>2} at ({:>6.0}, {:>6.0}) floor {:>6.1} yaw {:>5.2}", m.names[f[6] as usize], f[5], f[1], f[3], f[2], f[4]);
        } else if f[0] == kta_core::subway::F_TRANSFER {
            println!("transfer ({:.0}, {:.0}) -> ({:.0}, {:.0})", f[1], f[3], f[5], f[6]);
        }
    }
}
