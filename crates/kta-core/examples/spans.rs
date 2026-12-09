//! Buildings a street's centre line still crosses (after setback): sizes and how far the street
//! runs inside them. Usage: spans <tiles_dir> <region>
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
}
