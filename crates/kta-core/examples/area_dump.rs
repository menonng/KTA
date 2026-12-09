// Dumps what the map holds around a station exit (or a point) as JSON, for looking at a
// troubled block from above:
// cargo run --release -p kta-core --example area_dump -- web/public/data/tiles seoul 당산 6 250 > out.json
// cargo run --release -p kta-core --example area_dump -- web/public/data/tiles seoul @x,z 250 > out.json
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
    let (cx, cz, r) = if let Some(p) = a[3].strip_prefix('@') {
        let v: Vec<f32> = p.split(',').map(|s| s.parse().unwrap()).collect();
        (v[0], v[1], a[4].parse::<f32>().unwrap())
    } else {
        let no: u8 = a[4].parse().unwrap();
        let near = |e: &data::Entrance| {
            m.stations.iter().min_by(|p, q| ((p.x - e.x).powi(2) + (p.z - e.z).powi(2)).partial_cmp(&((q.x - e.x).powi(2) + (q.z - e.z).powi(2))).unwrap()).map(|s| m.name(s.name).to_string()).unwrap_or_default()
        };
        let e = m.entrances.iter().find(|e| e.exit_no == no && near(e).starts_with(&a[3])).expect("no such exit");
        (e.x, e.z, a[5].parse::<f32>().unwrap())
    };
    let inr = |p: &[f32; 2]| (p[0] - cx).abs() < r && (p[1] - cz).abs() < r;
    let pts = |v: &[[f32; 2]]| v.iter().map(|p| format!("[{:.1},{:.1}]", p[0], p[1])).collect::<Vec<_>>().join(",");
    let mut o = format!("{{\"c\":[{cx:.1},{cz:.1}],\"r\":{r},\n\"buildings\":[");
    o += &m.buildings.iter().filter(|b| b.pts.iter().any(inr)).map(|b| format!("{{\"h\":{:.1},\"k\":{},\"p\":[{}]}}", b.height, b.kind, pts(&b.pts))).collect::<Vec<_>>().join(",\n");
    o += "],\n\"roads\":[";
    o += &m.roads.iter().filter(|b| b.pts.iter().any(inr)).map(|b| format!("{{\"k\":{},\"w\":{:.1},\"n\":\"{}\",\"p\":[{}]}}", b.kind, b.width, m.name(b.name), pts(&b.pts))).collect::<Vec<_>>().join(",\n");
    o += "],\n\"rails\":[";
    o += &m.rails.iter().filter(|b| b.pts.iter().any(inr)).map(|b| format!("{{\"k\":{},\"p\":[{}]}}", b.kind, pts(&b.pts))).collect::<Vec<_>>().join(",\n");
    o += "],\n\"entrances\":[";
    o += &m.entrances.iter().filter(|e| inr(&[e.x, e.z])).map(|e| format!("{{\"x\":{:.1},\"z\":{:.1},\"yaw\":{:.2},\"no\":{}}}", e.x, e.z, e.yaw, e.exit_no)).collect::<Vec<_>>().join(",");
    o += "],\n\"stations\":[";
    o += &m.stations.iter().filter(|e| inr(&[e.x, e.z])).map(|e| format!("{{\"x\":{:.1},\"z\":{:.1},\"line\":{},\"n\":\"{}\"}}", e.x, e.z, e.line, m.name(e.name))).collect::<Vec<_>>().join(",");
    o += "]}";
    println!("{o}");
}
