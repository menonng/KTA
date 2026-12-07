// Lists street entrances that stand on or against one another:
// cargo run -p kta-core --example entrances -- web/public/data/tiles junggu
use kta_core::{data, subway};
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
    let count = |m: &data::MapData| { let mut c = 0; for i in 0..m.entrances.len() { for j in i + 1..m.entrances.len() { if subway::rects_overlap(&subway::entrance_rect(&m.entrances[i]), &subway::entrance_rect(&m.entrances[j])) { c += 1; println!("  overlap {} {} / {}", m.names[m.stations.iter().min_by(|a, b| ((a.x - m.entrances[i].x).powi(2) + (a.z - m.entrances[i].z).powi(2)).partial_cmp(&((b.x - m.entrances[i].x).powi(2) + (b.z - m.entrances[i].z).powi(2))).unwrap()).unwrap().name as usize], m.entrances[i].exit_no, m.entrances[j].exit_no); } } } c };
    println!("overlapping before: {}", count(&m));
    let t = subway::settle_entrances(&mut m.entrances);
    println!("turned {t}, overlapping after: {}", count(&m));
    let station = |e: &data::Entrance| {
        m.stations.iter().min_by(|a, b| ((a.x - e.x).powi(2) + (a.z - e.z).powi(2)).partial_cmp(&((b.x - e.x).powi(2) + (b.z - e.z).powi(2))).unwrap()).map(|s| m.names[s.name as usize].clone()).unwrap_or_default()
    };
    let all = a.get(3).map_or(false, |s| s == "all");
    let mut n = 0;
    for (i, e) in m.entrances.iter().enumerate() {
        if all {
            println!("{:>8} {:>2}번 ({:>7.1}, {:>7.1}) yaw {:>5.2}", station(e), e.exit_no, e.x, e.z, e.yaw);
        }
        for f in &m.entrances[i + 1..] {
            let d = ((e.x - f.x).powi(2) + (e.z - f.z).powi(2)).sqrt();
            if d < 16.0 {
                n += 1;
                println!("{} {}번 / {} {}번: {:.1} m apart, yaw {:.2} / {:.2}", station(e), e.exit_no, station(f), f.exit_no, d, e.yaw, f.yaw);
            }
        }
    }
    println!("entrances {}, close pairs {}", m.entrances.len(), n);
}
