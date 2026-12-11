//! Lists the streets that carry median bus lanes: length, how many ribbons are one-way and how
//! many carry both directions, and the widths met. Usage: buslanes <tiles_dir> <region>
use kta_core::data::{road, ONEWAY};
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
    let w = kta_core::World::new(&out, 20261127, 0).unwrap();
    let m = &w.map;
    // street -> (metres, one-way ribbons, two-way ribbons, min width, max width, a point on it)
    let mut by: std::collections::BTreeMap<String, (f32, u32, u32, f32, f32, [f32; 2])> = Default::default();
    for (i, r) in m.roads.iter().enumerate() {
        if r.kind & !ONEWAY != road::BUS || r.pts.len() < 2 {
            continue;
        }
        let name = if r.name != 0 { format!("{} (일반 차로로 그림)", m.name(r.name)) } else { kta_core::streets::street_of(m, i, None).map_or("(이름 없음)".to_string(), |n| m.name(n).to_string()) };
        let len: f32 = r.pts.windows(2).map(|p| ((p[1][0] - p[0][0]).powi(2) + (p[1][1] - p[0][1]).powi(2)).sqrt()).sum();
        let e = by.entry(name).or_insert((0.0, 0, 0, f32::MAX, 0.0, r.pts[r.pts.len() / 2]));
        e.0 += len;
        if r.kind & ONEWAY != 0 { e.1 += 1 } else { e.2 += 1 }
        e.3 = e.3.min(r.width);
        e.4 = e.4.max(r.width);
    }
    let mut v: Vec<_> = by.into_iter().collect();
    v.sort_by(|a, b| b.1 .0.partial_cmp(&a.1 .0).unwrap());
    for (n, (len, ow, tw, lo, hi, p)) in v {
        println!("{:>7.0} m  one-way {:>3}  two-way {:>3}  width {:.1}..{:.1}  at ({:.0}, {:.0})  {}", len, ow, tw, lo, hi, p[0], p[1], n);
    }
}
