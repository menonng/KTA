//! Street entrances (their openings with the parapets) standing in a carriageway.
//! cargo run --release -p kta-core --example entroad -- <tiles> seoul
use kta_core::{data, geom, subway};
fn main() {
    let a: Vec<String> = std::env::args().collect();
    let mut map: Option<data::MapData> = None;
    let mut fs: Vec<_> = std::fs::read_dir(&a[1]).unwrap().map(|e| e.unwrap().path()).filter(|p| p.file_name().unwrap().to_string_lossy().starts_with(&format!("{}_", a[2]))).collect();
    fs.sort();
    for p in fs {
        let m = data::parse(&std::fs::read(&p).unwrap()).unwrap();
        match &mut map {
            None => map = Some(m),
            Some(b) => b.merge(m),
        }
    }
    let m = map.unwrap();
    let mut n = 0;
    for e in &m.entrances {
        let r = subway::entrance_rect(e).corners();
        let mut worst: (f32, usize) = (0.0, 0);
        for (ri, rd) in m.roads.iter().enumerate().filter(|(_, r)| !matches!(r.kind & 0x7f, data::road::PEDESTRIAN | data::road::FOOTWAY)) {
            if (rd.pts[0][0] - e.x).abs() > 1500.0 || m.ext(ri).layer != 0 || m.ext(ri).flags & 0x18 != 0 {
                continue;
            }
            for i in 0..4 {
                for k in 0..8 {
                    let t = k as f32 / 8.0;
                    let q = [r[i][0] + (r[(i + 1) % 4][0] - r[i][0]) * t, r[i][1] + (r[(i + 1) % 4][1] - r[i][1]) * t];
                    for s in rd.pts.windows(2) {
                        let d = rd.width * 0.5 - geom::dist2(geom::closest_on_segment(q, s[0], s[1]).0, q).sqrt();
                        if d > worst.0 {
                            worst = (d, ri);
                        }
                    }
                }
            }
        }
        if worst.0 > 0.3 {
            n += 1;
            println!("exit {} ({:.1}, {:.1}) {:.1} m into road {} kind {} w {:.1} {}", e.exit_no, e.x, e.z, worst.0, worst.1, m.roads[worst.1].kind & 0x7f, m.roads[worst.1].width, m.name(m.roads[worst.1].name));
        }
    }
    println!("entrances in a carriageway: {n} of {}", m.entrances.len());
}
