// Dumps the underground the game builds, station by station, as JSON (for the 3D structure
// viewer): every space (box, floor heights, clear height, kind, level), the station boxes with
// their line and platform floor, transfer passages, exit stairs, and the operator's recorded
// depth for comparison.
//
// Each line ("lines"): its platform floor ("floor", m, negative below the street), the recorded
// platform depth and form ("real", "side"), the table's basement floor count ("floors"), how its
// platform is reached ("climb": direct, incline or levels), where the platform depth came from
// ("source"), and its passenger route (station_route.rs): "levels" from the top down, each
// {"y", "depth", "floor" (지하 N층, 0 unknown), "role" (entry: where the street exits land,
// outside the gates; hall: a further unpaid hall; gate: the fare gates; landing: a paid hall,
// transfer level or transit landing; platform), "inferred"}; "segments", the flight between each
// two levels {"rise", "form" (well: a stair and escalator through an opening in the upper floor,
// rise up to WELL_RISE; incline: a long flight in a tunnel)}; "route_source" (research, xlsx,
// fallback, placeholder ...) and "confidence"; "concourse": the top level's depth.
//
// Space record: centre x, z (from the station's centre), yaw, half widths hx, hz, floor y0 at
// the start and y1 at the end, clear height, kind, level, open start. Kinds: 0 hall (대합실, a
// full box-size floor at each level from the top down to the gate or transfer level), 1 passage
// (exit passages, landings of street stairs, transfer passages; y0 != y1 is a transfer ramp),
// 2 street stair, 3 platform, 4 platform flight (hall to hall, hall to platform, or within a
// stack), 5 shop, 6 landing (a level below the deepest hall, level 2). Transfers: from x, z, to
// x, z, from floor, to floor.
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
    // (settled as the game does on loading a map)
    let mut m = map.unwrap();
    subway::settle_entrances(&mut m.entrances);
    Underground::settle_against_halls(&mut m);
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
    let mut transfers: Vec<[f32; 6]> = Vec::new();
    for f in u.features.chunks(7) {
        if f[0] == subway::F_STATION {
            boxes.push(Boxed { name: m.names[f[6] as usize].clone(), line: f[5] as u8, x: f[1], z: f[3], y: f[2], yaw: f[4] });
        } else if f[0] == subway::F_TRANSFER {
            transfers.push([f[1], f[3], f[5], f[6], f[2], f[4]]);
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
            let rec = subway::station_record(&b.name, b.line);
            let floors = rec.map_or(0, |r| r.2);
            let route = subway::route_for(&b.name, b.line, b.y);
            let climb = route.climb();
            let rail = subway::RAIL_DEPTH.iter().find(|r| r.0 == b.line && subway::depth_key(r.1) == subway::depth_key(&b.name));
            let source = match (rec, rail) {
                (None, _) => "line default".to_string(),
                (Some(_), Some(r)) => r.5.to_string(),
                (Some(_), None) => "서울교통공사 역사심도정보".to_string(),
            };
            let levels: Vec<String> = route
                .levels
                .iter()
                .map(|l| format!("{{\"y\":{:.2},\"depth\":{:.2},\"floor\":{},\"role\":\"{}\",\"inferred\":{}}}", l.y, -l.y, l.floor, l.role.name(), l.inferred))
                .collect();
            let segments: Vec<String> = route
                .levels
                .windows(2)
                .map(|w| {
                    let rise = w[0].y - w[1].y;
                    format!("{{\"rise\":{:.2},\"form\":\"{}\"}}", rise, subway::flight_form(rise))
                })
                .collect();
            let cname = match climb {
                subway::Climb::Direct => "direct",
                subway::Climb::Incline => "incline",
                subway::Climb::Levels(_) => "levels",
            };
            if k > 0 {
                out.push(',');
            }
            out.push_str(&format!(
                "{{\"line\":{},\"x\":{:.1},\"z\":{:.1},\"floor\":{:.2},\"yaw\":{:.3},\"real\":{},\"side\":{},\"floors\":{},\"climb\":\"{}\",\"levels\":[{}],\"segments\":[{}],\"concourse\":{:.2},\"route_source\":\"{}\",\"confidence\":\"{}\",\"source\":\"{}\"}}",
                b.line,
                b.x - cx,
                b.z - cz,
                b.y,
                b.yaw,
                real.map_or("null".to_string(), |r| format!("{:.2}", r.0)),
                real.map_or("null".to_string(), |r| r.1.to_string()),
                floors,
                cname,
                levels.join(","),
                segments.join(","),
                -route.top(),
                esc(route.source),
                esc(route.confidence),
                esc(&source),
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
        let tr: Vec<String> = transfers.iter().filter(|t| owner([t[0], t[1]])).map(|t| format!("[{:.1},{:.1},{:.1},{:.1},{:.2},{:.2}]", t[0] - cx, t[1] - cz, t[2] - cx, t[3] - cz, t[4], t[5])).collect();
        out.push_str(&tr.join(","));
        out.push_str("]}");
    }
    out.push_str("]}");
    println!("{}", out);
}
