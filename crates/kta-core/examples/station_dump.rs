// Dumps the underground the game builds, station by station, as JSON (for the 3D structure
// viewer): every space (box, floor heights, clear height, kind, level), the station boxes with
// their line and platform floor, transfer passages, exit stairs, and the operator's recorded
// depth for comparison.
//   cargo run --release -p kta-core --example station_dump -- web/public/data/tiles seoul > out.json
use kta_core::data;
use kta_core::subway::{self, Underground};

fn esc(s: &str) -> String {
    s.replace('\\', "\\\\").replace('"', "\\\"")
}

fn main() {
    let a: Vec<String> = std::env::args().collect();
    let mut map: Option<data::MapData> = None;
    let mut files: Vec<_> = std::fs::read_dir(&a[1]).unwrap().map(|e| e.unwrap().path()).collect();
    files.sort();
    for p in files {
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
    let u = Underground::new(&m);
    // Station boxes: name, line, centre, platform floor, axis.
    struct Boxed {
        name: String,
        line: u8,
        x: f32,
        z: f32,
        y: f32,
        yaw: f32,
    }
    let mut boxes: Vec<Boxed> = Vec::new();
    let mut transfers: Vec<[f32; 4]> = Vec::new();
    for f in u.features.chunks(7) {
        if f[0] == subway::F_STATION {
            boxes.push(Boxed { name: m.names[f[6] as usize].clone(), line: f[5] as u8, x: f[1], z: f[3], y: f[2], yaw: f[4] });
        } else if f[0] == subway::F_TRANSFER {
            transfers.push([f[1], f[3], f[5], f[6]]);
        }
    }
    // Stations by name: the boxes of one name within 400 m.
    let mut groups: Vec<(String, Vec<usize>)> = Vec::new();
    for (i, b) in boxes.iter().enumerate() {
        let near = groups.iter_mut().find(|(n, ids)| *n == b.name && ids.iter().any(|&j| ((boxes[j].x - b.x).powi(2) + (boxes[j].z - b.z).powi(2)).sqrt() < 400.0));
        match near {
            Some((_, ids)) => ids.push(i),
            None => groups.push((b.name.clone(), vec![i])),
        }
    }
    let mut out = String::from("{\"stations\":[");
    for (gi, (name, ids)) in groups.iter().enumerate() {
        let cx = ids.iter().map(|&i| boxes[i].x).sum::<f32>() / ids.len() as f32;
        let cz = ids.iter().map(|&i| boxes[i].z).sum::<f32>() / ids.len() as f32;
        // Spaces belonging to this station: nearer its boxes than any other station's.
        let owner = |p: [f32; 2]| -> bool {
            let d = |b: &Boxed| (b.x - p[0]).powi(2) + (b.z - p[1]).powi(2);
            let mine = ids.iter().map(|&i| d(&boxes[i])).fold(f32::MAX, f32::min);
            let other = boxes.iter().enumerate().filter(|(i, _)| !ids.contains(i)).map(|(_, b)| d(b)).fold(f32::MAX, f32::min);
            mine <= other && mine < 600.0 * 600.0
        };
        if gi > 0 {
            out.push(',');
        }
        out.push_str(&format!("{{\"name\":\"{}\",\"x\":{:.1},\"z\":{:.1},\"lines\":[", esc(name), cx, cz));
        for (k, &i) in ids.iter().enumerate() {
            let b = &boxes[i];
            let real = subway::station_real(&b.name, b.line);
            if k > 0 {
                out.push(',');
            }
            out.push_str(&format!(
                "{{\"line\":{},\"x\":{:.1},\"z\":{:.1},\"floor\":{:.2},\"yaw\":{:.3},\"real\":{},\"side\":{}}}",
                b.line,
                b.x - cx,
                b.z - cz,
                b.y,
                b.yaw,
                real.map_or("null".to_string(), |r| format!("{:.2}", r.0)),
                real.map_or("null".to_string(), |r| r.1.to_string()),
            ));
        }
        out.push_str("],\"spaces\":[");
        let mut first = true;
        for s in &u.spaces {
            if !owner(s.c) {
                continue;
            }
            if !first {
                out.push(',');
            }
            first = false;
            out.push_str(&format!(
                "[{:.2},{:.2},{:.3},{:.2},{:.2},{:.2},{:.2},{:.2},{},{},{}]",
                s.c[0] - cx,
                s.c[1] - cz,
                s.yaw,
                s.hx,
                s.hz,
                s.y0,
                s.y1,
                s.clear,
                s.kind,
                s.level,
                s.open_start as u8
            ));
        }
        out.push_str("],\"transfers\":[");
        let tr: Vec<String> = transfers.iter().filter(|t| owner([t[0], t[1]])).map(|t| format!("[{:.1},{:.1},{:.1},{:.1}]", t[0] - cx, t[1] - cz, t[2] - cx, t[3] - cz)).collect();
        out.push_str(&tr.join(","));
        out.push_str("]}");
    }
    out.push_str("]}");
    println!("{}", out);
}
