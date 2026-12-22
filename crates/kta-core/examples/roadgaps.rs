//! Roads the tiles broke: pairs of dead ends that look at each other (same class, about the same
//! width), as `x0 z0 x1 z1 kind width name` lines, for tools/world/road_gaps.py to compare with OSM.
//! cargo run --release -p kta-core --example roadgaps -- web/public/data/tiles seoul > gaps.txt
use kta_core::data::{self, road};
use std::collections::HashMap;

fn main() {
    let a: Vec<String> = std::env::args().collect();
    let mut names: Vec<_> = std::fs::read_dir(&a[1]).unwrap().map(|e| e.unwrap().path()).filter(|p| p.file_name().unwrap().to_string_lossy().starts_with(&format!("{}_", a[2]))).collect();
    names.sort();
    let mut m = data::MapData::default();
    for (i, p) in names.iter().enumerate() {
        let t = data::parse(&std::fs::read(p).unwrap()).unwrap();
        if i == 0 { m = t } else { m.merge(t) }
    }
    let key = |p: [f32; 2]| ((p[0] * 10.0).round() as i32, (p[1] * 10.0).round() as i32);
    let mut deg: HashMap<(i32, i32), u32> = HashMap::new();
    for r in &m.roads {
        for p in &r.pts {
            *deg.entry(key(*p)).or_default() += 1;
        }
    }
    let mut ends: Vec<([f32; 2], [f32; 2], usize)> = Vec::new();
    for (i, r) in m.roads.iter().enumerate() {
        if matches!(r.kind & 0x7f, road::FOOTWAY | road::PEDESTRIAN) || r.pts.len() < 2 {
            continue;
        }
        let n = r.pts.len();
        for (e, b) in [(r.pts[0], r.pts[1]), (r.pts[n - 1], r.pts[n - 2])] {
            if deg[&key(e)] == 1 {
                let l = (e[0] - b[0]).hypot(e[1] - b[1]).max(1e-3);
                ends.push((e, [(e[0] - b[0]) / l, (e[1] - b[1]) / l], i));
            }
        }
    }
    eprintln!("roads {}, dead ends {}", m.roads.len(), ends.len());
    let mut n = 0;
    for (i, a) in ends.iter().enumerate() {
        let mut best = (f32::MAX, 0usize);
        for (j, b) in ends.iter().enumerate() {
            if i == j || a.2 == b.2 {
                continue;
            }
            let v = [b.0[0] - a.0[0], b.0[1] - a.0[1]];
            let d = v[0].hypot(v[1]);
            if d > 420.0 || d < 0.3 || d >= best.0 {
                continue;
            }
            let (ca, cb) = ((v[0] * a.1[0] + v[1] * a.1[1]) / d, -(v[0] * b.1[0] + v[1] * b.1[1]) / d);
            if ca > 0.8 && cb > 0.8 && (m.roads[a.2].kind == m.roads[b.2].kind || (m.roads[a.2].width - m.roads[b.2].width).abs() < 0.6) {
                best = (d, j);
            }
        }
        if best.0 < f32::MAX && i < best.1 {
            let (b, r) = (&ends[best.1], &m.roads[a.2]);
            n += 1;
            println!("{:.2} {:.2} {:.2} {:.2} {} {:.1} {}", a.0[0], a.0[1], b.0[0], b.0[1], r.kind & 0x7f, r.width, m.names.get(r.name as usize).cloned().unwrap_or_default());
        }
    }
    eprintln!("facing pairs {n}");
    // every dead end on a road wider than a lane, for the map round it
    for e in &ends {
        let r = &m.roads[e.2];
        if matches!(r.kind & 0x7f, road::PRIMARY | road::SECONDARY | road::TERTIARY | road::LINK) {
            println!("END {:.2} {:.2} {} {:.1} {}", e.0[0], e.0[1], r.kind & 0x7f, r.width, m.names.get(r.name as usize).cloned().unwrap_or_default());
        }
    }
}
