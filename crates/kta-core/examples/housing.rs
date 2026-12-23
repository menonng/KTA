//! Is housing swollen? What the apartment complexes (web/public/data/<region>.complexes.json) cover
//! and change, against the buildings of the map.
//! Usage: housing <tiles_dir> <region> <complexes.json> [prune]
//! `prune` writes the file again without the sites and blocks that are none (complex::prune).
use kta_core::{complex, data::kind, geom};

fn main() {
    let a: Vec<String> = std::env::args().collect();
    let mut names: Vec<_> = std::fs::read_dir(&a[1]).unwrap().map(|e| e.unwrap().path()).filter(|p| p.file_name().unwrap().to_string_lossy().starts_with(&format!("{}_", a[2]))).collect();
    names.sort();
    let parts: Vec<Vec<u8>> = names.iter().map(|p| std::fs::read(p).unwrap()).collect();
    let mut blob = b"KTAM".to_vec();
    blob.extend((parts.len() as u32).to_le_bytes());
    for p in &parts {
        blob.extend((p.len() as u32).to_le_bytes());
    }
    for p in &parts {
        blob.extend(p);
    }
    let w = kta_core::World::new(&blob, 20261127, 0).unwrap();
    let text = std::fs::read_to_string(&a[3]).unwrap();
    let s = &text[text.find("\"flat\":[").unwrap() + 8..text.rfind(']').unwrap()];
    let flat: Vec<f32> = s.split(',').map(|v| v.trim().parse().unwrap()).collect();
    let mut list = complex::parse_flat(&flat);
    if a.get(4).is_some_and(|v| v == "prune") {
        let ix = complex::index_for(&w.map, &list);
        let (sites, blocks) = complex::prune(&w.map, &ix, &mut list);
        println!("pruned {sites} sites, {blocks} blocks");
        let v: Vec<String> = complex::to_flat(&list).iter().map(|v| v.to_string()).collect();
        std::fs::write(&a[3], format!("{{\"v\":1,\"count\":{},\"flat\":[{}]}}\n", list.len(), v.join(","))).unwrap();
    }
    let b = &w.map.buildings;
    let area = |i: usize| geom::signed_area(&b[i].pts).abs();
    // by kind: count, footprint, floor area
    let mut t = std::collections::BTreeMap::<u8, (usize, f64, f64)>::new();
    for i in 0..b.len() {
        let e = t.entry(b[i].kind).or_default();
        e.0 += 1;
        e.1 += area(i) as f64;
        e.2 += area(i) as f64 * complex::levels(&b[i]) as f64;
    }
    for (k, v) in &t {
        println!("kind {k}: {} buildings, footprint {:.0} ha, floors {:.0} ha", v.0, v.1 / 1e4, v.2 / 1e4);
    }
    let ix = complex::index_for(&w.map, &list);
    let ap = complex::apply(&w.map, &ix, &list);
    let mut by = std::collections::BTreeMap::<u8, (usize, f64)>::new();
    for &i in &ap.to_apt {
        let e = by.entry(b[i as usize].kind).or_default();
        e.0 += 1;
        e.1 += area(i as usize) as f64;
    }
    println!("turned into apartment blocks by the complexes: {} {:?} (kind: count, m2; apartments are kind {})", ap.to_apt.len(), by, kind::APARTMENT);
    // outlines over one another, and what stands in them
    let cs: Vec<[f32; 2]> = list.iter().map(|c| geom::centroid(&c.outline)).collect();
    for i in 0..list.len() {
        for j in 0..list.len() {
            if i != j && geom::point_in_polygon(cs[i], &list[j].outline) {
                println!("overlap: {i} ({:.0},{:.0}) lies in {j}", cs[i][0], cs[i][1]);
            }
        }
    }
    let mut rows: Vec<(f32, String)> = Vec::new();
    let (mut ta, mut tb, mut to) = (0.0, 0.0, 0.0);
    for (k, c) in list.iter().enumerate() {
        let site = geom::signed_area(&c.outline).abs();
        let (mut n, mut o, mut ap_a, mut ot_a, mut fl) = (0, 0, 0.0, 0.0, 0.0);
        for i in 0..b.len() {
            if (b[i].pts[0][0] - cs[k][0]).abs() > 700.0 || (b[i].pts[0][1] - cs[k][1]).abs() > 700.0 {
                continue;
            }
            if geom::point_in_polygon(geom::centroid(&b[i].pts), &c.outline) {
                if b[i].kind == kind::APARTMENT {
                    n += 1;
                    ap_a += area(i);
                    fl += area(i) * complex::levels(&b[i]);
                } else {
                    o += 1;
                    ot_a += area(i);
                }
            }
        }
        ta += site;
        tb += ap_a;
        to += ot_a;
        rows.push((ot_a / (ap_a + 1.0), format!("{k} ({:.0},{:.0}) site {site:.0} m2: {n} blocks {ap_a:.0} m2 (plot ratio {:.0} %), other {o} {ot_a:.0} m2", cs[k][0], cs[k][1], 100.0 * fl / site)));
    }
    println!("sites {:.0} ha, blocks {:.1} ha, other buildings in them {:.1} ha", ta / 1e4, tb / 1e4, to / 1e4);
    rows.sort_by(|p, q| q.0.total_cmp(&p.0));
    for r in rows.iter().take(25) {
        println!("{}", r.1);
    }
}
