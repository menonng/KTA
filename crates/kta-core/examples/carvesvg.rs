//! Footprints, streets, the bands kept clear (`roadclear`) and light boxes round a point, as an
//! SVG; footprints still reaching into a band in red. Usage: carvesvg <tiles_dir> <region> <x> <z> [r=40] > out.svg
use kta_core::{data, roadclear};
fn main() {
    let a: Vec<String> = std::env::args().collect();
    let mut map: Option<data::MapData> = None;
    for e in std::fs::read_dir(&a[1]).unwrap() {
        let p = e.unwrap().path();
        if !p.file_name().unwrap().to_string_lossy().starts_with(&format!("{}_", a[2])) {
            continue;
        }
        let m = data::parse(&std::fs::read(&p).unwrap()).unwrap();
        match &mut map {
            None => map = Some(m),
            Some(b) => b.merge(m),
        }
    }
    let m = map.unwrap();
    let (x, z): (f32, f32) = (a[3].parse().unwrap(), a[4].parse().unwrap());
    let r: f32 = a.get(5).and_then(|s| s.parse().ok()).unwrap_or(40.0);
    let bands = roadclear::Bands::new(m.roads.iter());
    let s = 800.0 / (2.0 * r);
    let px = |p: [f32; 2]| format!("{:.1},{:.1}", (p[0] - x + r) * s, (p[1] - z + r) * s);
    let near = |p: &[[f32; 2]]| p.iter().any(|q| (q[0] - x).abs() < r * 1.5 && (q[1] - z).abs() < r * 1.5);
    let mut out = String::from("<svg xmlns='http://www.w3.org/2000/svg' width='800' height='800' style='background:#f4f1ea'>\n");
    for rd in &m.roads {
        if !near(&rd.pts) {
            continue;
        }
        let c = roadclear::band(rd);
        let pts: Vec<String> = rd.pts.iter().map(|&p| px(p)).collect();
        if c > 0.0 {
            out += &format!("<polyline points='{}' fill='none' stroke='#c9d3e0' stroke-width='{:.1}' stroke-linejoin='round'/>\n", pts.join(" "), c * 2.0 * s);
        }
        out += &format!("<polyline points='{}' fill='none' stroke='#5a6b80' stroke-width='1'/>\n", pts.join(" "));
    }
    for b in &m.buildings {
        if !near(&b.pts) {
            continue;
        }
        let pts: Vec<String> = b.pts.iter().map(|&p| px(p)).collect();
        // footprints that still reach into a band are drawn red
        let lo = b.pts.iter().fold([f32::MAX; 2], |m, p| [m[0].min(p[0]), m[1].min(p[1])]);
        let hi = b.pts.iter().fold([f32::MIN; 2], |m, p| [m[0].max(p[0]), m[1].max(p[1])]);
        let bad = bands.near(lo, hi).iter().any(|&i| bands.reaches(&b.pts, i as usize));
        out += &format!("<polygon points='{}' fill='{}' fill-opacity='0.45' stroke='#3d342b' stroke-width='1'/>\n", pts.join(" "), if bad { "#b04a3a" } else { "#8a7a6a" });
    }
    for sg in m.signs.iter().filter(|s| s.mount == 3) {
        if (sg.x - x).abs() < r && (sg.z - z).abs() < r {
            out += &format!("<circle cx='{:.1}' cy='{:.1}' r='3' fill='#2f6f8f'/>\n", (sg.x - x + r) * s, (sg.z - z + r) * s);
        }
    }
    out += "</svg>\n";
    print!("{out}");
}
