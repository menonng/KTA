//! Drives a car-sized circle along every street under a building (crate::passage) and measures
//! the room over it with the land: `shut` and `low` should both be 0.
//! Usage: passages <tiles_dir> <region> [radius=0.9]
use kta_core::geom::{closest_on_segment, point_in_polygon};

/// A car or a van goes under with this much over the street.
const ROOM: f32 = 2.7;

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
    let r: f32 = a.get(3).and_then(|s| s.parse().ok()).unwrap_or(0.9);
    let land = kta_core::terrain::Terrain::for_check(&a[1], &a[2]);
    let t = kta_core::terrain::Terrain::for_check(&a[1], &a[2]);
    let mut w = kta_core::World::new_on(&out, 20261127, 0, land).unwrap();
    match kta_core::terrain::Terrain::for_check(&a[1], &a[2]) {
        Some(l) => w.set_terrain(l),
        None => w.passage_pads = vec![0.0; w.map.passages.len()],
    };
    let (mut shut, mut low, mut none, mut hung) = (0, 0, 0, 0);
    for (i, p) in w.map.passages.iter().enumerate() {
        let c = p.b.pts.iter().fold([0.0f32; 2], |s, q| [s[0] + q[0] / p.b.pts.len() as f32, s[1] + q[1] / p.b.pts.len() as f32]);
        let (mut m, mut hit, mut room, mut ways) = (0, 0, f32::MAX, 0);
        for road in &w.map.roads {
            let mut under = false;
            for s in road.pts.windows(2) {
                let l = (s[1][0] - s[0][0]).hypot(s[1][1] - s[0][1]);
                let n = (l / 0.5).ceil().max(1.0) as i32;
                for k in 0..=n {
                    let f = k as f32 / n as f32;
                    let q = [s[0][0] + (s[1][0] - s[0][0]) * f, s[0][1] + (s[1][1] - s[0][1]) * f];
                    if !point_in_polygon(q, &p.b.pts) {
                        continue;
                    }
                    under = true;
                    m += 1;
                    let e = w.resolve_circle(q[0], q[1], r);
                    if (e[0] - q[0]).hypot(e[1] - q[1]) > 0.02 {
                        println!("  stopped at ({:.1}, {:.1}) road kind {} width {}, pushed to ({:.1}, {:.1})", q[0], q[1], road.kind, road.width, e[0], e[1]);
                    }
                    hit += ((e[0] - q[0]).hypot(e[1] - q[1]) > 0.02) as i32;
                    if let Some(t) = &t {
                        room = room.min(w.passage_soffit(i) + w.passage_pads[i] - t.at(q[0], q[1]));
                    }
                }
            }
            ways += under as i32;
        }
        shut += (hit > 0) as i32;
        low += (room < ROOM) as i32;
        none += (ways == 0) as i32;
        // Signs of the wall that stood across the street, hanging in the opening now.
        for g in &w.map.signs {
            let n = p.b.pts.len();
            let open = (0..n).any(|k| {
                let (c, t) = closest_on_segment([g.x, g.z], p.b.pts[k], p.b.pts[(k + 1) % n]);
                p.b.street[k] && t > 0.0 && t < 1.0 && (c[0] - g.x).hypot(c[1] - g.z) < 0.8
            });
            if matches!(g.mount, 0 | 1 | 2 | 4) && open && g.y - g.h * 0.5 < p.clear - 0.1 {
                hung += 1;
                println!("  sign at ({:.1}, {:.1}, {:.1}) {:.1} x {:.1} mount {}", g.x, g.y, g.z, g.w, g.h, g.mount);
            }
        }
        println!("({:.0}, {:.0}) height {:.1} clear {:.1}, streets {ways}, samples {m}, stopped {hit}, least room {room:.2} m, parts {}", c[0], c[1], p.b.height, p.clear, w.passage_parts[i].len());
    }
    println!("passages {}, shut {shut}, low {low}, without a street {none}, signs in the openings {hung}", w.map.passages.len());
}
