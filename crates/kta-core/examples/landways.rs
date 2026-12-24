//! The map's ways as JSON, for the tools that shape the land (tools/world/river_banks.py):
//! per road its class, width, `ext` flags, name, points and height over a flat street
//! (grade separation, solved without the land); the metro's lines and the tracks likewise.
//! Usage: landways <tiles_dir> <region> > ways.json
use kta_core::{data, riverdeck, roadlevel::Levels};

fn pts(p: &[[f32; 2]]) -> String {
    p.iter().map(|q| format!("[{:.1},{:.1}]", q[0], q[1])).collect::<Vec<_>>().join(",")
}

fn main() {
    let a: Vec<String> = std::env::args().collect();
    let mut names: Vec<_> = std::fs::read_dir(&a[1])
        .unwrap()
        .map(|e| e.unwrap().path())
        .filter(|p| p.file_name().unwrap().to_string_lossy().starts_with(&format!("{}_", a[2])))
        .collect();
    names.sort();
    let mut m = data::MapData::default();
    for p in &names {
        m.merge(data::parse(&std::fs::read(p).unwrap()).unwrap());
    }
    for (i, e) in riverdeck::untagged(&m) {
        eprintln!("tagged as the bridge it carries on: road {i} {:?}", m.name(m.roads[i].name));
        m.road_ext[i] = e;
    }
    let lv = Levels::new(&m);
    println!("{{\"roads\":[");
    for (i, r) in m.roads.iter().enumerate() {
        let ys: Vec<String> = r.pts.iter().map(|p| format!("{:.1}", lv.height_on(i, *p))).collect();
        println!(
            "{}{{\"k\":{},\"w\":{:.1},\"f\":{},\"n\":{:?},\"p\":[{}],\"y\":[{}]}}",
            if i == 0 { "" } else { "," },
            r.kind & !data::ONEWAY,
            r.width,
            m.ext(i).flags,
            m.name(r.name),
            pts(&r.pts),
            ys.join(",")
        );
    }
    println!("],\"rails\":[");
    for (i, r) in m.rails.iter().enumerate() {
        println!("{}{{\"line\":{},\"p\":[{}]}}", if i == 0 { "" } else { "," }, data::rail_line(r.kind, m.name(r.name)), pts(&r.pts));
    }
    println!("],\"tracks\":[");
    for (i, t) in m.tracks.iter().enumerate() {
        println!("{}{{\"k\":{},\"f\":{},\"w\":{:.1},\"p\":[{}]}}", if i == 0 { "" } else { "," }, t.kind, t.flags, t.width, pts(&t.pts));
    }
    println!("]}}");
}
