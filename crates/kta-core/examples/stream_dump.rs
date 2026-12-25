//! What the map holds along given lines, as JSON for tools/world/streams_geo.py: roads (kind,
//! width, pavements, flags, layer, whether they leave the ground), railway tracks, buildings and
//! subway entrances with a corner within r of a point of the lines.
//! stream_dump <tiles_dir> <region> <points.txt: "x z" a line, spaced under r> [r=160]
//! with PLANS=web/public/data/stations PLANS_ALL=1 (every planned station's exits as well)
use kta_core::{data, roadside};
use std::collections::HashSet;

fn main() {
    let a: Vec<String> = std::env::args().collect();
    let mut parts: Vec<Vec<u8>> = Vec::new();
    let mut names: Vec<_> = std::fs::read_dir(&a[1]).unwrap().map(|e| e.unwrap().path()).filter(|p| p.file_name().unwrap().to_string_lossy().starts_with(&format!("{}_", a[2]))).collect();
    names.sort();
    for p in names {
        parts.push(std::fs::read(&p).unwrap());
    }
    let mut out = b"KTAM".to_vec();
    out.extend((parts.len() as u32).to_le_bytes());
    for p in &parts {
        out.extend((p.len() as u32).to_le_bytes());
    }
    for p in &parts {
        out.extend(p);
    }
    let r: f32 = a.get(4).and_then(|s| s.parse().ok()).unwrap_or(160.0);
    let mut near: HashSet<(i32, i32)> = HashSet::new();
    const C: f32 = 20.0;
    for l in std::fs::read_to_string(&a[3]).unwrap().lines() {
        let v: Vec<f32> = l.split_whitespace().map(|q| q.parse().unwrap()).collect();
        let n = (r / C).ceil() as i32;
        let (i, j) = ((v[0] / C).floor() as i32, (v[1] / C).floor() as i32);
        for dj in -n..=n {
            for di in -n..=n {
                near.insert((i + di, j + dj));
            }
        }
    }
    let hit = |p: &[[f32; 2]]| {
        p.iter().any(|q| near.contains(&((q[0] / C).floor() as i32, (q[1] / C).floor() as i32)))
            || p.windows(2).any(|s| {
                let n = ((s[1][0] - s[0][0]).hypot(s[1][1] - s[0][1]) / C).ceil().max(1.0) as i32;
                (0..n).any(|k| {
                    let t = k as f32 / n as f32;
                    near.contains(&(((s[0][0] + (s[1][0] - s[0][0]) * t) / C).floor() as i32, ((s[0][1] + (s[1][1] - s[0][1]) * t) / C).floor() as i32))
                })
            })
    };
    let w = kta_core::World::new(&out, 20261127, 0).unwrap();
    let pts = |p: &[[f32; 2]]| p.iter().map(|q| format!("[{:.2},{:.2}]", q[0], q[1])).collect::<Vec<_>>().join(",");
    let mut o: Vec<String> = Vec::new();
    for (i, b) in w.map.buildings.iter().enumerate().filter(|(_, b)| hit(&b.pts)) {
        o.push(format!("{{\"i\":{i},\"h\":{:.1},\"kind\":{},\"pts\":[{}]}}", b.height, b.kind, pts(&b.pts)));
    }
    println!("{{\"buildings\":[{}],", o.join(",\n"));
    o.clear();
    for (i, q) in w.map.roads.iter().enumerate().filter(|(_, q)| hit(&q.pts)) {
        let e = w.map.ext(i);
        let ys: Vec<String> = q.pts.iter().map(|p| format!("{:.1}", w.map.road_lift(i, *p))).collect();
        let main = q.kind & !data::ONEWAY != data::road::FOOTWAY;
        let pv = |s: f32| if main { roadside::pavement(&w.map, i, s) } else { 0.0 };
        o.push(format!("{{\"i\":{i},\"k\":{},\"one\":{},\"w\":{:.2},\"l\":{:.2},\"r\":{:.2},\"flags\":{},\"layer\":{},\"y\":[{}],\"pts\":[{}]}}", q.kind & !data::ONEWAY, (q.kind & data::ONEWAY != 0) as u8, q.width, pv(1.0), pv(-1.0), e.flags, e.layer, ys.join(","), pts(&q.pts)));
    }
    println!("\"roads\":[{}],", o.join(",\n"));
    o.clear();
    for t in w.map.tracks.iter().filter(|t| hit(&t.pts)) {
        o.push(format!("{{\"layer\":{},\"w\":{:.1},\"pts\":[{}]}}", t.layer, t.width, pts(&t.pts)));
    }
    println!("\"tracks\":[{}],", o.join(",\n"));
    o.clear();
    for e in w.map.entrances.iter().filter(|e| hit(&[[e.x, e.z]])) {
        o.push(format!("[{:.1},{:.1},{}]", e.x, e.z, e.exit_no));
    }
    // the station exits' flights: mouth first, and whether they climb
    // (of the stations as generated and, with PLANS=<folder>, of the planned ones as well: a station's
    // plan is switched on later, and a stream suits both)
    let runs = |w: &kta_core::World| -> Vec<String> { w.under.exit_runs.iter().zip(&w.under.exit_paths).filter(|(_, p)| hit(p)).map(|(r, p)| format!("{{\"up\":{},\"pts\":[{}]}}", (r[4] > 0.0) as u8, pts(p))).collect() };
    let mut exits = runs(&w);
    if std::env::var("PLANS").is_ok_and(|p| p != "off") {
        let more = runs(&kta_core::World::for_check(&out, 20261127, 0, &a[1], &a[2]).unwrap());
        exits.extend(more.into_iter().filter(|e| !exits.contains(e)).collect::<Vec<_>>());
    }
    println!("\"exits\":[{}],", exits.join(","));
    let rail = w.levels.rail.as_ref().unwrap();
    let piers: Vec<String> = rail.pier_columns().iter().map(|c| c.0).chain(w.levels.piers.iter().map(|p| p.p)).filter(|p| hit(&[*p])).map(|p| format!("[{:.1},{:.1}]", p[0], p[1])).collect();
    println!("\"piers\":[{}],", piers.join(","));
    println!("\"entrances\":[{}]}}", o.join(","));
}
