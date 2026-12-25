//! Where people can stand about: the walkway bands, walls and carriageways round a point, as a
//! character map (one per half metre) for laying out the places of sim/gather.ts.
//! `#` within 0.35 m of a wall or a thing, `=` carriageway, `.` in a walkway's band, ` ` free.
//! Usage: walkways <tiles_dir> <region> <x> <z> [half size m]
use kta_core::geom::closest_on_segment;

fn main() {
    let a: Vec<String> = std::env::args().collect();
    let mut names: Vec<_> = std::fs::read_dir(&a[1]).unwrap().map(|e| e.unwrap().path()).filter(|p| p.file_name().unwrap().to_string_lossy().starts_with(&format!("{}_", a[2]))).collect();
    names.sort();
    let parts: Vec<Vec<u8>> = names.iter().map(|p| std::fs::read(p).unwrap()).collect();
    let mut out = b"KTAM".to_vec();
    out.extend((parts.len() as u32).to_le_bytes());
    parts.iter().for_each(|p| out.extend((p.len() as u32).to_le_bytes()));
    parts.iter().for_each(|p| out.extend(p));
    let mut w = kta_core::World::new(&out, 20261127, 8).unwrap();
    w.release_boot();
    let (x, z): (f32, f32) = (a[3].parse().unwrap(), a[4].parse().unwrap());
    let h: f32 = a.get(5).map_or(20.0, |s| s.parse().unwrap());
    let lanes = w.crowd.lanes_near([x, z], h * 1.5);
    let n = (h * 4.0) as i32;
    for j in 0..=n {
        let q = z - h + j as f32 * 0.5;
        let row: String = (0..=n)
            .map(|i| {
                let p = [x - h + i as f32 * 0.5, q];
                let r = w.resolve_circle(p[0], p[1], 0.35);
                if (r[0] - p[0]).hypot(r[1] - p[1]) > 1e-3 {
                    '#'
                } else if w.crowd.streets().is_some_and(|s| s.inside(p)) {
                    '='
                } else if lanes.iter().any(|l| {
                    let (c, _) = closest_on_segment(p, l.0, l.1);
                    let d = (c[0] - p[0]).hypot(c[1] - p[1]);
                    if l.2 > 3.0 { (d - l.2).abs() < 0.4 } else { d < l.2 + 0.3 }
                }) {
                    '.'
                } else {
                    ' '
                }
            })
            .collect();
        println!("{q:7.1} {row}");
    }
    for l in &lanes {
        println!("{:.1?} -> {:.1?} half width {:.1}", l.0, l.1, l.2);
    }
}
