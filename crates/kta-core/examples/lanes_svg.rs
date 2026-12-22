//! Picture of the lane generator (kta_core::lanes) around a point: carriageways in grey, the
//! painted decals in white / yellow, arrows as filled marks, plus each road's lane plan.
//! Usage: lanes_svg <tiles_dir> <region> <x> <z> [half=120] [out.svg]
use kta_core::lanes::{self, tile, STRIDE};
use kta_core::stream::CELL;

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
    let (x, z): (f32, f32) = (a[3].parse().unwrap(), a[4].parse().unwrap());
    let h: f32 = a.get(5).map_or(120.0, |s| s.parse().unwrap());
    let path = a.get(6).cloned().unwrap_or_else(|| "lanes.svg".into());
    let w = kta_core::World::new(&out, 20261127, 0).unwrap();
    let (x0, z0) = (x - h, z - h);
    let s = 1000.0 / (2.0 * h);
    let px = |p: [f32; 2]| ((p[0] - x0) * s, (p[1] - z0) * s);
    let mut svg = format!("<svg xmlns='http://www.w3.org/2000/svg' width='1000' height='1000' viewBox='0 0 1000 1000'><rect width='1000' height='1000' fill='#5d6b58'/>\n");
    let mut plans = String::new();
    for (i, r) in w.map.roads.iter().enumerate() {
        if !r.pts.iter().any(|p| (p[0] - x).abs() < h * 1.5 && (p[1] - z).abs() < h * 1.5) || r.kind & 0x7f == 7 {
            continue;
        }
        let d: Vec<String> = r.pts.iter().map(|p| {
            let (a, b) = px(*p);
            format!("{a:.1},{b:.1}")
        }).collect();
        svg += &format!("<polyline points='{}' fill='none' stroke='#3a3a3a' stroke-width='{:.1}' stroke-linejoin='round'/>\n", d.join(" "), r.width * s);
        if lanes::marked(r.kind) || r.kind & 0x7f == 10 {
            // road id at its middle point, with an arrow mark of the point order
            let k = r.pts.len() / 2;
            let (a, b) = px(r.pts[k.min(r.pts.len() - 1)]);
            svg += &format!("<text x='{a:.0}' y='{b:.0}' font-size='13' fill='#7fd7ff'>{i}{}</text>\n", if r.kind & 0x80 != 0 { ">" } else { "" });
        }
        if lanes::marked(r.kind) {
            let p = lanes::plan(&w.map, i);
            plans += &format!("road {i} kind {} width {:.1} lanes {}+{} lane width {:.2}\n", r.kind & 0x7f, r.width, p.fwd, p.back, p.lane_w);
        }
    }
    let (c0, c1) = (((x - h) / CELL).floor() as i32, ((x + h) / CELL).floor() as i32);
    let (r0, r1) = (((z - h) / CELL).floor() as i32, ((z + h) / CELL).floor() as i32);
    let mut n = 0;
    let mut guide = 0;
    let mut arrows: Vec<(f32, f32, f32, f32, f32)> = Vec::new();
    for cz in r0..=r1 {
        for cx in c0..=c1 {
            for d in w.lane_marks_cell(cx, cz).chunks(STRIDE) {
                let (a, b) = px([d[0], d[2]]);
                if !(0.0..1000.0).contains(&a) || !(0.0..1000.0).contains(&b) {
                    continue;
                }
                n += 1;
                guide += (d[6] >= tile::GUIDE_PINK) as usize;
                if d[6] >= tile::AHEAD && d[6] < tile::GUIDE_PINK {
                    arrows.push(((d[0] - x).hypot(d[2] - z), d[0], d[2], d[3], d[6]));
                }
                // guide bands: pink / light green, chevron pieces white
                let g = d[6] - tile::GUIDE_PINK;
                let col = if d[6] == tile::YELLOW { "#e0b030" } else if g >= 0.0 && (g - tile::G_CHEVRON).abs() < 0.1 || (g - 5.0 - tile::G_CHEVRON).abs() < 0.1 { "#ffffff" } else if g >= 5.0 { "#a8d898" } else if g >= 0.0 { "#e07898" } else { "#f2f2ee" };
                let deg = -d[3].to_degrees();
                let (ww, ll) = (d[4] * s, d[5] * s);
                if d[6] >= tile::AHEAD && d[6] < tile::GUIDE_PINK {
                    // arrow: shaft and head along +z (local), bent for turns
                    let bend = if d[6] == tile::LEFT || d[6] == tile::AHEAD_LEFT { -1.0 } else if d[6] == tile::AHEAD_RIGHT { 1.0 } else { 0.0 };
                    svg += &format!("<g transform='translate({a:.1},{b:.1}) rotate({deg:.1})'><rect x='{:.1}' y='{:.1}' width='{:.1}' height='{:.1}' fill='{col}'/><polygon points='{:.1},{:.1} {:.1},{:.1} {:.1},{:.1}' fill='{col}'/>{}</g>\n",
                        -ww * 0.15, -ll * 0.5, ww * 0.3, ll * 0.7, -ww * 0.5, ll * 0.2, ww * 0.5, ll * 0.2, 0.0, ll * 0.5,
                        if bend != 0.0 { format!("<polygon points='0,{:.1} {:.1},{:.1} {:.1},{:.1}' fill='{col}'/>", -ll * 0.05, bend * ww * 1.2, ll * 0.05, bend * ww * 0.2, ll * 0.15) } else { String::new() });
                } else {
                    svg += &format!("<rect x='{:.2}' y='{:.2}' width='{:.2}' height='{:.2}' fill='{col}' transform='translate({a:.1},{b:.1}) rotate({deg:.1})'/>\n", -ww * 0.5, -ll * 0.5, ww, ll);
                }
            }
        }
    }
    svg += "</svg>\n";
    // time of the lane-mark cells drawn, with and without the guide lines
    let t0 = std::time::Instant::now();
    for cz in r0..=r1 {
        for cx in c0..=c1 {
            std::hint::black_box(w.lane_marks_cell(cx, cz));
        }
    }
    let t1 = std::time::Instant::now();
    for cz in r0..=r1 {
        for cx in c0..=c1 {
            std::hint::black_box(kta_core::lanes::cell(&w.map, &w.cells, &w.levels.joints, (&w.props.crosswalks, &w.props.stop_lines, &w.props.signal_points), (cx, cz)));
        }
    }
    println!("lane-mark cells: {:.1} ms with guide lines (cached), {:.1} ms without", (t1 - t0).as_secs_f64() * 1e3, t1.elapsed().as_secs_f64() * 1e3);
    for (si, site) in kta_core::guide::SITES.iter().enumerate() {
        let t = std::time::Instant::now();
        let v = kta_core::guide::site_decals(&w.map, &w.cells, &w.levels.joints, &w.props.crosswalks, site, si as u32);
        println!("guide site {}: {} pieces, laid in {:.2} ms", site.name, v.len() / STRIDE, t.elapsed().as_secs_f64() * 1e3);
    }
    std::fs::write(&path, svg).unwrap();
    print!("{plans}");
    // nearest arrows (where to look in the game: x, z, heading of travel, tile)
    arrows.sort_by(|a, b| a.0.partial_cmp(&b.0).unwrap());
    for a in arrows.iter().take(6) {
        println!("arrow at ({:.1}, {:.1}) yaw {:.2} tile {}", a.1, a.2, a.3, a.4);
    }
    println!("{n} decals ({guide} guide-line pieces) -> {path}");
}
