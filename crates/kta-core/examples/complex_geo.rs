//! Finds the apartment complexes of a map (crates/kta-core/src/complex.rs `detect`) and writes
//! web/public/data/<region>.complexes.json, which the game loads after its first frames.
//! Usage: complex_geo <tiles_dir> <region> <osm_complex.txt> <out.json>
//! (osm_complex.txt comes from tools/world/complex_osm.py; it is raw data and never committed.)
use kta_core::complex::{self, Inputs, LandPoly};

fn main() {
    let a: Vec<String> = std::env::args().collect();
    if a.len() < 5 {
        eprintln!("usage: complex_geo <tiles_dir> <region> <osm_complex.txt> <out.json>");
        std::process::exit(2);
    }
    let mut parts: Vec<Vec<u8>> = Vec::new();
    let mut names: Vec<_> = std::fs::read_dir(&a[1]).unwrap().map(|e| e.unwrap().path()).filter(|p| p.file_name().unwrap().to_string_lossy().starts_with(&format!("{}_", a[2]))).collect();
    names.sort();
    for p in names {
        parts.push(std::fs::read(&p).unwrap());
    }
    let mut blob = b"KTAM".to_vec();
    blob.extend((parts.len() as u32).to_le_bytes());
    for p in &parts {
        blob.extend((p.len() as u32).to_le_bytes());
    }
    for p in &parts {
        blob.extend(p);
    }
    let t0 = std::time::Instant::now();
    let w = kta_core::World::new(&blob, 20261127, 0).unwrap();
    eprintln!("world {} buildings, {} roads ({:.1} s)", w.map.buildings.len(), w.map.roads.len(), t0.elapsed().as_secs_f32());

    if std::env::var("KINDS").is_ok() {
        use kta_core::data::kind;
        let b5: Vec<&kta_core::data::Building> = w.map.buildings.iter().filter(|b| b.kind == kind::APARTMENT).collect();
        let blocks = b5.iter().filter(|b| complex::is_block(b)).count();
        let shop = b5.iter().filter(|b| b.shop).count();
        let bshop = b5.iter().filter(|b| b.shop && complex::is_block(b)).count();
        let small = b5.iter().filter(|b| !complex::is_block(b)).count();
        let lv: Vec<f32> = b5.iter().map(|b| complex::levels(b)).collect();
        let tall_shop = b5.iter().filter(|b| b.shop && complex::levels(b) >= 20.0).count();
        eprintln!("kind5 {} blocks {} small {} shop {} block+shop {} shop>=20lv {} median lv {:.0}", b5.len(), blocks, small, shop, bshop, tall_shop, { let mut l = lv.clone(); l.sort_by(|a, b| a.partial_cmp(b).unwrap()); l[l.len() / 2] });
    }
    let mut inp = Inputs::default();
    let text = std::fs::read_to_string(&a[3]).unwrap();
    for line in text.lines() {
        let f: Vec<&str> = line.split_whitespace().collect();
        let num = |i: usize| -> f32 { f.get(i).and_then(|s| s.parse().ok()).unwrap_or(0.0) };
        match f.first().copied() {
            Some("L") if f.len() >= 7 => {
                let n = num(6) as usize;
                let pts: Vec<[f32; 2]> = (0..n).map(|k| [num(7 + 2 * k), num(8 + 2 * k)]).collect();
                inp.polys.push(LandPoly { pts, named: num(2) > 0.0, year: num(3) as u16, apt: num(4) > 0.0, phase: num(5) as u8 });
            }
            Some("A") if f.len() >= 5 => inp.apts.push(([num(3), num(4)], num(1) as u16, num(2) as u8)),
            _ => {}
        }
    }
    eprintln!("osm: {} landuse rings, {} apartments", inp.polys.len(), inp.apts.len());
    let t1 = std::time::Instant::now();
    let (mut list, st) = complex::detect(&w.map, &inp);
    let ix = complex::index_for(&w.map, &list);
    eprintln!("pruned {:?}", complex::prune(&w.map, &ix, &mut list));
    eprintln!("{:?} ({:.1} s)", st, t1.elapsed().as_secs_f32());
    // KEEP=<complexes.json>: the complexes of that file stay as they are; only sites it does not
    // have go in, or replace one that has fewer blocks than the map now shows there. Those with no
    // block left standing are dropped.
    let list = match std::env::var("KEEP") {
        Ok(p) => {
            // (a kept site's blocks may have gone from the map since)
            let mut l = merge(&w.map, complex::parse_flat(&complex::flat_from_json(&std::fs::read_to_string(p).unwrap())), list);
            let ix = complex::index_for(&w.map, &l);
            eprintln!("pruned after KEEP {:?}", complex::prune(&w.map, &ix, &mut l));
            l
        }
        Err(_) => list,
    };
    let mut eras = [0usize; 4];
    for c in &list {
        eras[c.era as usize & 3] += 1;
    }
    eprintln!("complexes {} (osm {}, cluster {}); eras slab {} panel {} tower {} corridor {}", list.len(), st.from_osm, st.from_cluster, eras[0], eras[1], eras[2], eras[3]);

    let flat = complex::to_flat(&list);
    let mut s = String::with_capacity(flat.len() * 7);
    s.push_str("{\"v\":1,\"count\":");
    s.push_str(&list.len().to_string());
    s.push_str(",\"flat\":[");
    for (i, v) in flat.iter().enumerate() {
        if i > 0 {
            s.push(',');
        }
        let r = (v * 10.0).round() / 10.0;
        if r == r.trunc() {
            s.push_str(&format!("{}", r as i64));
        } else {
            s.push_str(&format!("{:.1}", r));
        }
    }
    s.push_str("]}\n");
    std::fs::write(&a[4], &s).unwrap();
    eprintln!("wrote {} ({} bytes)", a[4], s.len());

    // VIEW=x,z,half,out.ppm draws the sites round a point (1 px = 1 m) to check the layout by eye.
    if let Ok(v) = std::env::var("VIEW") {
        let f: Vec<&str> = v.split(',').collect();
        let (cx, cz, half): (f32, f32, f32) = (f[0].parse().unwrap(), f[1].parse().unwrap(), f[2].parse().unwrap());
        view(&w.map, &list, cx, cz, half, f[3]);
    }
}

fn merge(m: &kta_core::data::MapData, old: Vec<complex::Complex>, new: Vec<complex::Complex>) -> Vec<complex::Complex> {
    use kta_core::geom::point_in_polygon;
    let ix = complex::Index::new(m);
    let stands = |p: [f32; 2]| ix.buildings([p[0] - 8.0, p[1] - 8.0], [p[0] + 8.0, p[1] + 8.0]).iter().any(|&b| complex::levels(&m.buildings[b as usize]) >= 4.0 && (0..8).any(|k| point_in_polygon([p[0] + 8.0 * (k as f32 * 0.785).cos(), p[1] + 8.0 * (k as f32 * 0.785).sin()], &m.buildings[b as usize].pts)));
    let (mut gone, mut replaced, mut added) = (0, 0, 0);
    let mut out: Vec<complex::Complex> = Vec::new();
    for c in old {
        if c.dongs.iter().any(|d| stands(d.0)) {
            out.push(c);
        } else {
            gone += 1;
        }
    }
    for c in new {
        let over: Vec<usize> = (0..out.len())
            .filter(|&k| {
                let o = &out[k];
                c.dongs.iter().any(|d| point_in_polygon(d.0, &o.outline)) || o.dongs.iter().any(|d| point_in_polygon(d.0, &c.outline))
            })
            .collect();
        let had: usize = over.iter().map(|&k| out[k].dongs.len()).sum();
        if over.is_empty() {
            added += 1;
        } else if c.dongs.len() > had + had / 4 {
            replaced += over.len();
            for &k in over.iter().rev() {
                out.remove(k);
            }
        } else {
            continue;
        }
        out.push(c);
    }
    eprintln!("kept with KEEP: {gone} dropped (no block stands), {replaced} replaced by fuller ones, {added} new");
    out
}

fn view(m: &kta_core::data::MapData, list: &[complex::Complex], cx: f32, cz: f32, half: f32, out: &str) {
    use complex::{ground, item, Grid};
    let lo = [cx - half, cz - half];
    let hi = [cx + half, cz + half];
    let mut g = Grid::new(lo, hi, 1.0, 0.0);
    // 0 bg, 1..7 ground classes, 10 road, 11 building, 12 outline, 13 fence, 14 gate, 15 tree,
    // 16 stall, 17 item, 18 parked
    let ix = complex::Index::new(m);
    for &(ri, si) in &ix.segments(lo, hi) {
        let r = &m.roads[ri as usize];
        g.stroke(r.pts[si as usize], r.pts[si as usize + 1], r.width * 0.5, 10);
    }
    let mut lays = Vec::new();
    for c in list {
        let (a, b) = complex::bounds(&c.outline);
        if b[0] < lo[0] || a[0] > hi[0] || b[1] < lo[1] || a[1] > hi[1] {
            continue;
        }
        let l = complex::layout(m, &ix, c);
        let mut cnt = [0usize; 16];
        let mut flen = 0.0;
        for it in l.items.chunks(8) {
            cnt[(it[0] as usize).min(15)] += 1;
            if it[0] as u8 == item::FENCE {
                flen += ((it[4] - it[1]).powi(2) + (it[5] - it[2]).powi(2)).sqrt();
            }
        }
        let per: f32 = (0..c.outline.len()).map(|e| { let (p, q) = (c.outline[e], c.outline[(e + 1) % c.outline.len()]); ((p[0] - q[0]).powi(2) + (p[1] - q[1]).powi(2)).sqrt() }).sum();
        eprintln!("complex era {} name {} dongs {} gates {} | fence {} ({:.0} of {:.0} m) stall {} tree {} play {} label {} roof {} solid {}", c.era, c.name, c.dongs.len(), c.gates.len(), cnt[1], flen, per, cnt[2], cnt[3], cnt[4], cnt[11], cnt[14], l.solid.len());
        for j in 0..l.grid.h {
            for i in 0..l.grid.w {
                let v = l.grid.v[j * l.grid.w + i];
                if v != ground::OUT && v != ground::BUILDING && v != ground::ROAD {
                    if let Some(k) = g.at(l.grid.centre(i, j)) {
                        g.v[k] = v;
                    }
                }
            }
        }
        lays.push((c, l));
    }
    for bi in ix.buildings(lo, hi) {
        g.fill(&m.buildings[bi as usize].pts, 0.0, 11);
    }
    for (c, l) in &lays {
        let n = c.outline.len();
        for e in 0..n {
            g.stroke(c.outline[e], c.outline[(e + 1) % n], 0.3, 12);
        }
        for it in l.items.chunks(8) {
            let k = it[0] as u8;
            let p = [it[1], it[2]];
            match k {
                item::FENCE => g.stroke(p, [it[4], it[5]], 0.6, 13),
                item::TREE => g.stroke(p, p, 1.4, 15),
                item::STALL => g.stroke(p, p, 1.0, if it[4] > 0.5 { 18 } else { 16 }),
                _ => g.stroke(p, p, 1.6, 17),
            }
        }
        for q in &c.gates {
            g.stroke(q.p, q.p, if q.main { 3.0 } else { 1.8 }, 14);
        }
    }
    let pal: [[u8; 3]; 19] = [
        [236, 232, 224], [118, 160, 96], [196, 190, 180], [88, 88, 92], [176, 82, 70], [0, 0, 0], [0, 0, 0], [140, 120, 86],
        [0, 0, 0], [0, 0, 0], [60, 60, 66], [214, 200, 170], [30, 30, 200], [20, 20, 20], [230, 30, 160], [30, 110, 40],
        [255, 255, 255], [250, 140, 0], [40, 160, 230],
    ];
    let mut px = format!("P6 {} {} 255\n", g.w, g.h).into_bytes();
    for v in &g.v {
        px.extend_from_slice(&pal[(*v as usize).min(18)]);
    }
    std::fs::write(out, px).unwrap();
    eprintln!("view {} x {} -> {}", g.w, g.h, out);
}
