//! Buildings a street's centre line still crosses (after setback): sizes and how far the street
//! runs inside them, and whether it goes right through or ends inside.
//! Usage: spans <tiles_dir> <region>
use kta_core::{data, geom, setback};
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
    let roads = setback::Roads::new(m.roads.iter());
    let mut areas = Vec::new();
    for b in &m.buildings {
        if b.pts.len() >= 3 && roads.spans(b) {
            areas.push((geom::signed_area(&b.pts).abs(), b.height, geom::centroid(&b.pts)));
        }
    }
    areas.sort_by(|x, y| x.0.partial_cmp(&y.0).unwrap());
    let n = areas.len();
    println!("{n} spanning footprints; area quartiles {:.0} / {:.0} / {:.0} m2, largest {:.0}", areas[n / 4].0, areas[n / 2].0, areas[3 * n / 4].0, areas[n - 1].0);
    for lim in [60.0, 100.0, 150.0, 300.0, 1000.0] {
        println!("  under {lim:.0} m2: {}", areas.iter().filter(|x| x.0 < lim).count());
    }
    for x in areas.iter().rev().take(8) {
        println!("  big: {:.0} m2 h {:.0} at ({:.0}, {:.0})", x.0, x.1, x.2[0], x.2[1]);
    }
    // How each carriageway meets the footprints it runs into: right through (in and out), or
    // ending inside (a dead end or a way that starts there).
    let (mut through, mut ends, mut by_kind) = (0, 0, std::collections::BTreeMap::<u8, usize>::new());
    for b in &m.buildings {
        if b.pts.len() < 3 || !roads.spans(b) {
            continue;
        }
        for r in &m.roads {
            if setback::clear(r) <= 0.0 {
                continue;
            }
            let inside: Vec<bool> = r.pts.iter().map(|p| geom::point_in_polygon(*p, &b.pts)).collect();
            let crossings = (0..b.pts.len())
                .map(|i| {
                    let (p, q) = (b.pts[i], b.pts[(i + 1) % b.pts.len()]);
                    r.pts.windows(2).filter(|w| cross(p, q, w[0], w[1])).count()
                })
                .sum::<usize>();
            if crossings == 0 {
                continue;
            }
            *by_kind.entry(r.kind & 0x7f).or_default() += 1;
            if inside[0] || inside[inside.len() - 1] {
                ends += 1;
            } else {
                through += 1;
            }
        }
    }
    println!("ways into spanning footprints: {through} right through, {ends} ending inside; by kind {by_kind:?}");
}

fn cross(p: [f32; 2], q: [f32; 2], a: [f32; 2], b: [f32; 2]) -> bool {
    let o = |u: [f32; 2], v: [f32; 2], w: [f32; 2]| (v[0] - u[0]) * (w[1] - u[1]) - (v[1] - u[1]) * (w[0] - u[0]);
    o(p, q, a) * o(p, q, b) < 0.0 && o(a, b, p) * o(a, b, q) < 0.0
}
