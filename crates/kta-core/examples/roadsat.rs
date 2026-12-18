//! Roads near a point and a cross-section of the walking surface there. Usage:
//! roadsat <tiles_dir> <region> x z [r]
use kta_core::data::ONEWAY;
type P2 = [f32; 2];
fn main() {
    let a: Vec<String> = std::env::args().collect();
    let (x, z): (f32, f32) = (a[3].parse().unwrap(), a[4].parse().unwrap());
    let rr: f32 = a.get(5).map_or(25.0, |s| s.parse().unwrap());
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
    let w = kta_core::World::new(&out, 20261127, 0).unwrap();
    let m = &w.map;
    let p = [x, z];
    let mut dir = [1.0f32, 0.0];
    let mut near: Vec<(usize, P2)> = Vec::new();
    for (i, r) in m.roads.iter().enumerate() {
        let mut best = (f32::MAX, 0usize, 0.0f32);
        for (k, s) in r.pts.windows(2).enumerate() {
            let (q, _) = kta_core::geom::closest_on_segment(p, s[0], s[1]);
            let d = ((q[0] - p[0]).powi(2) + (q[1] - p[1]).powi(2)).sqrt();
            if d < best.0 {
                let dd = [s[1][0] - s[0][0], s[1][1] - s[0][1]];
                let l = (dd[0] * dd[0] + dd[1] * dd[1]).sqrt().max(1e-6);
                // signed: + left of the point order
                let side = (dd[0] * (p[1] - s[0][1]) - dd[1] * (p[0] - s[0][0])) / l;
                best = (d, k, side);
            }
        }
        if best.0 > rr {
            continue;
        }
        let s = &r.pts[best.1..best.1 + 2];
        let dd = [s[1][0] - s[0][0], s[1][1] - s[0][1]];
        let l = (dd[0] * dd[0] + dd[1] * dd[1]).sqrt().max(1e-6);
        if r.kind & !ONEWAY == kta_core::data::road::BUS {
            dir = [dd[0] / l, dd[1] / l];
        }
        let e = m.ext(i);
        near.push((i, kta_core::geom::closest_on_segment(p, s[0], s[1]).0));
        println!(
            "road {:>6} kind {:>2}{} w {:>4.1} name {:<14} p is {:+6.2} m left of its line; dir ({:+.2},{:+.2}) pave L {:.1} R {:.1} flags {:#x} general_bus {}",
            i, r.kind & !ONEWAY, if r.kind & ONEWAY != 0 { "o" } else { " " }, r.width, m.name(r.name), best.2, dd[0] / l, dd[1] / l,
            kta_core::roadside::pavement(m, i, 1.0), kta_core::roadside::pavement(m, i, -1.0), e.flags, kta_core::streets::general_bus_lane(m, i)
        );
    }
    // Cross-section across the bus lane direction
    let n = [dir[1], -dir[0]];
    for (i, q) in &near {
        let r = &m.roads[*i];
        let o = (q[0] - x) * n[0] + (q[1] - z) * n[1];
        println!("  road {:>6} kind {:>2} centre at {:+6.2} spans {:+6.2}..{:+6.2}", i, r.kind & !ONEWAY, o, o - r.width * 0.5, o + r.width * 0.5);
    }
    for st in &m.stops {
        let d = ((st.x - x).powi(2) + (st.z - z).powi(2)).sqrt();
        if d < rr {
            let o = (st.x - x) * n[0] + (st.z - z) * n[1];
            let f = st.yaw.sin() * n[0] + st.yaw.cos() * n[1];
            println!("  stop kind {} at {:+6.2} (dist {:.1}) face.n {:+.2}", st.kind, o, d, f);
        }
    }
    for (q, h) in &w.props.platforms {
        let c = [(q[0][0] + q[2][0]) * 0.5, (q[0][1] + q[2][1]) * 0.5];
        if ((c[0] - x).powi(2) + (c[1] - z).powi(2)).sqrt() < rr + 20.0 {
            let os: Vec<String> = q.iter().map(|p| format!("{:+.2}", (p[0] - x) * n[0] + (p[1] - z) * n[1])).collect();
            println!("  platform h {:.2} corners across {}", h, os.join(" "));
        }
    }
    let mut line = String::new();
    for k in -60..=60 {
        let o = k as f32 * 0.5;
        let q = [x + n[0] * o, z + n[1] * o];
        let h = w.ground_height(q);
        line.push(if h > 0.2 { '#' } else if h > 0.05 { '=' } else { '.' });
    }
    println!("cross-section -30..30 m (left = -n side), '=' kerb-height, '#' higher:\n{}", line);
}
