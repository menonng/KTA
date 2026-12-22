//! Stations built underground although the railway beside them runs on the surface or on a
//! viaduct. cargo run --release -p kta-core --example surfacestations -- <tiles> seoul
use kta_core::{data, geom::{closest_on_segment, dist2}, subway};
fn main() {
    let a: Vec<String> = std::env::args().collect();
    let mut names: Vec<_> = std::fs::read_dir(&a[1]).unwrap().map(|e| e.unwrap().path()).filter(|p| p.file_name().unwrap().to_string_lossy().starts_with(&format!("{}_", a[2]))).collect();
    names.sort();
    let mut m = data::MapData::default();
    for (i, p) in names.iter().enumerate() {
        let t = data::parse(&std::fs::read(p).unwrap()).unwrap();
        if i == 0 { m = t } else { m.merge(t) }
    }
    for s in &m.stations {
        let p = [s.x, s.z];
        let mut v: Vec<(f32, u8, u8, i8, u8)> = m.tracks.iter().filter_map(|t| {
            let d = t.pts.windows(2).map(|w| dist2(closest_on_segment(p, w[0], w[1]).0, p).sqrt()).fold(f32::MAX, f32::min);
            (d < 60.0).then_some((d, t.kind, t.flags, t.layer, t.n))
        }).collect();
        v.sort_by(|a, b| a.0.total_cmp(&b.0));
        let name = m.name(s.name);
        println!("{name} L{} ({:.0}, {:.0}) above {} tracks {:?}", s.line, s.x, s.z, subway::above_form(name, s.line).is_some(), v.iter().take(8).map(|t| (t.0.round() as i32, t.1, t.2, t.3)).collect::<Vec<_>>());
    }
}
