//! Everything the map has round a point, as JSON (tracks, buildings, roads, entrances, stations,
//! station spaces) for laying out at-grade stations: tools draw it, tests read it.
//! cargo run --release -p kta-core --example surface_dump -- <tiles> seoul raw|built x,z,r [x,z,r ...] > out.json
use kta_core::{data, geom::P2, subway};
fn main() {
    let a: Vec<String> = std::env::args().collect();
    let mut names: Vec<_> = std::fs::read_dir(&a[1]).unwrap().map(|e| e.unwrap().path()).filter(|p| p.file_name().unwrap().to_string_lossy().starts_with(&format!("{}_", a[2]))).collect();
    names.sort();
    let mut m = data::MapData::default();
    for (i, p) in names.iter().enumerate() {
        let t = data::parse(&std::fs::read(p).unwrap()).unwrap();
        if i == 0 { m = t } else { m.merge(t) }
    }
    let built = a[3] == "built";
    let mut u = subway::Underground::default();
    if built {
        subway::strip_above_buildings(&mut m);
        subway::densify_above_tracks(&mut m);
        subway::settle_entrances(&mut m.entrances);
        subway::Underground::settle_against_halls(&mut m);
        u = subway::Underground::new(&m);
    }
    let pts = |v: &[P2]| format!("[{}]", v.iter().map(|p| format!("[{:.2},{:.2}]", p[0], p[1])).collect::<Vec<_>>().join(","));
    let mut out = Vec::new();
    for q in &a[4..] {
        let v: Vec<f32> = q.split(',').map(|t| t.parse().unwrap()).collect();
        let (c, r) = ([v[0], v[1]], v[2]);
        let near = |p: &P2| (p[0] - c[0]).abs() < r && (p[1] - c[1]).abs() < r;
        let seg_near = |v: &[P2]| v.windows(2).any(|w| { let (q, _) = kta_core::geom::closest_on_segment(c, w[0], w[1]); (q[0] - c[0]).hypot(q[1] - c[1]) < r });
        let tr: Vec<String> = m.tracks.iter().enumerate().filter(|(_, t)| seg_near(&t.pts)).map(|(i, t)| format!("{{\"i\":{i},\"kind\":{},\"n\":{},\"w\":{},\"layer\":{},\"flags\":{},\"name\":{:?},\"pts\":{}}}", t.kind, t.n, t.width, t.layer, t.flags, m.name(t.name), pts(&t.pts))).collect();
        let bl: Vec<String> = m.buildings.iter().enumerate().filter(|(_, b)| b.pts.iter().any(near)).map(|(i, b)| format!("{{\"i\":{i},\"h\":{:.1},\"kind\":{},\"lv\":{},\"pts\":{}}}", b.height, b.kind, b.levels, pts(&b.pts))).collect();
        let rd: Vec<String> = m.roads.iter().enumerate().filter(|(_, t)| seg_near(&t.pts)).map(|(i, t)| format!("{{\"i\":{i},\"kind\":{},\"w\":{},\"name\":{:?},\"layer\":{},\"flags\":{},\"pts\":{}}}", t.kind, t.width, m.name(t.name), m.road_ext.get(i).map_or(0, |e| e.layer), m.road_ext.get(i).map_or(0, |e| e.flags), pts(&t.pts))).collect();
        let en: Vec<String> = m.entrances.iter().enumerate().filter(|(_, e)| near(&[e.x, e.z])).map(|(i, e)| format!("[{i},{:.2},{:.2},{:.3},{}]", e.x, e.z, e.yaw, e.exit_no)).collect();
        let st: Vec<String> = m.stations.iter().filter(|s| near(&[s.x, s.z])).map(|s| format!("[{:.2},{:.2},{:.3},{},{:?}]", s.x, s.z, s.yaw, s.line, m.name(s.name))).collect();
        let sp: Vec<String> = u.spaces.iter().filter(|s| near(&s.c)).map(|s| format!("[{:.2},{:.2},{:.4},{:.2},{:.2},{:.2},{:.2},{:.2},{},{},{}]", s.c[0], s.c[1], s.yaw, s.hx, s.hz, s.y0, s.y1, s.clear, s.kind, s.level, s.open_start as u8)).collect();
        let sq: Vec<String> = u.street.iter().filter(|q| near(&q.0[0])).map(|(q, h)| format!("[{},{h:.2}]", pts(q))).collect();
        out.push(format!("{{\"c\":[{},{}],\"r\":{r},\"tracks\":[{}],\"buildings\":[{}],\"roads\":[{}],\"entrances\":[{}],\"stations\":[{}],\"spaces\":[{}],\"street\":[{}]}}", c[0], c[1], tr.join(","), bl.join(","), rd.join(","), en.join(","), st.join(","), sp.join(","), sq.join(",")));
    }
    println!("[{}]", out.join(",\n"));
}
