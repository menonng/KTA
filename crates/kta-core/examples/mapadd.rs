//! One more tile for a place the built tiles stop short of, from tiles kta-datatool built of it alone:
//! mapadd <tiles_dir> <region> <new_tiles_dir> <buildings.txt (tools/world/mapadd.py)> <x0,z0,x1,z1> <out.bin> [name=width,lanes ...]
//! Roads the map has already are left out (the others are cut where the map's end), and buildings that
//! stand on one of the map's. No signs: their designs are numbered over the whole map.
use kta_core::data::{self, Building, MapData, Road};
use kta_core::geom::{closest_on_segment, dist2, point_in_polygon, signed_area, P2};
fn load(dir: &str, region: &str, skip: &str) -> MapData {
    let mut names: Vec<_> = std::fs::read_dir(dir).unwrap().map(|e| e.unwrap().path()).filter(|p| { let n = p.file_name().unwrap().to_string_lossy().to_string(); n.starts_with(&format!("{region}_")) && n != skip }).collect();
    names.sort();
    let mut it = names.into_iter().map(|p| data::parse(&std::fs::read(p).unwrap()).unwrap());
    let mut m = it.next().unwrap();
    it.for_each(|t| m.merge(t));
    m
}
/// The nearest point of the map's roads of the same make (carriageways for one, ways on foot for the other).
fn near(m: &[&Road], foot: bool, p: P2) -> f32 {
    m.iter().filter(|r| is_foot(r.kind) == foot).flat_map(|r| r.pts.windows(2)).map(|s| dist2(closest_on_segment(p, s[0], s[1]).0, p)).fold(f32::MAX, f32::min).sqrt()
}
fn is_foot(k: u8) -> bool { matches!(k & !data::ONEWAY, data::road::FOOTWAY | data::road::PEDESTRIAN) }
fn main() {
    let a: Vec<String> = std::env::args().collect();
    let out_name = std::path::Path::new(&a[6]).file_name().unwrap().to_string_lossy().to_string();
    let (old, new) = (load(&a[1], &a[2], &out_name), load(&a[3], &a[2], ""));
    let bx: Vec<f32> = a[5].split(',').map(|v| v.parse().unwrap()).collect();
    let within = |p: P2| p[0] > bx[0] && p[1] > bx[1] && p[0] < bx[2] && p[1] < bx[3];
    let mut m = MapData { origin_lat: old.origin_lat, origin_lon: old.origin_lon, names: vec![String::new()], ..Default::default() };
    let close: Vec<&Road> = old.roads.iter().filter(|r| r.pts.iter().any(|p| p[0] > bx[0] - 300.0 && p[1] > bx[1] - 300.0 && p[0] < bx[2] + 300.0 && p[1] < bx[3] + 300.0)).collect();
    let ends: Vec<P2> = close.iter().flat_map(|r| [r.pts[0], *r.pts.last().unwrap()]).collect();
    let (mut whole, mut cut, mut gone) = (0, 0, 0);
    for (i, r) in new.roads.iter().enumerate() {
        if !r.pts.iter().any(|p| within(*p)) { continue; }
        let foot = is_foot(r.kind);
        let mine: Vec<bool> = r.pts.iter().map(|&p| near(&close, foot, p) > 1.5).collect();
        // (two points of the map's may still be joined by a way it lacks: its middle tells)
        let free: Vec<bool> = r.pts.windows(2).enumerate().map(|(k, s)| mine[k] || mine[k + 1] || near(&close, foot, [(s[0][0] + s[1][0]) * 0.5, (s[0][1] + s[1][1]) * 0.5]) > 1.5).collect();
        let mut runs: Vec<Vec<P2>> = Vec::new();
        let mut cur: Vec<P2> = Vec::new();
        for (k, s) in r.pts.windows(2).enumerate() {
            if !free[k] { if cur.len() > 1 { runs.push(std::mem::take(&mut cur)); } cur.clear(); continue; }
            // where the map's own road ends along this piece
            let end = |from: P2, to: P2| ends.iter().copied().filter(|e| { let (q, _) = closest_on_segment(*e, s[0], s[1]); dist2(q, *e) < 1.0 && dist2(*e, from) > 1.0 }).min_by(|p, q| dist2(*p, to).total_cmp(&dist2(*q, to)));
            if cur.is_empty() { cur.push(if mine[k] || !mine[k + 1] { s[0] } else { end(s[0], s[1]).unwrap_or(s[0]) }); }
            cur.push(if mine[k + 1] || !mine[k] { s[1] } else { end(s[1], s[0]).unwrap_or(s[1]) });
        }
        if cur.len() > 1 { runs.push(cur); }
        let len = |p: &Vec<P2>| p.windows(2).map(|s| dist2(s[0], s[1]).sqrt()).sum::<f32>();
        runs.retain(|p| len(p) > 2.0);
        match runs.len() { 0 => gone += 1, _ if free.iter().all(|f| *f) => whole += 1, _ => cut += 1 }
        // (measured in photographs)
        let wide = a[7..].iter().filter_map(|t| t.split_once('=')).find(|t| t.0 == new.name(r.name) && r.kind & !data::ONEWAY <= 3).map(|t| { let v = t.1.split_once(',').unwrap(); (v.0.parse::<f32>().unwrap(), v.1.parse::<f32>().unwrap()) });
        for pts in runs {
            let name = m.intern(new.name(r.name));
            m.roads.push(Road { pts, kind: r.kind, width: wide.map_or(r.width, |w| w.0), name });
            let mut e = new.road_ext.get(i).copied().unwrap_or_default();
            if let Some(w) = wide { e.lanes = w.1 as u8; }
            m.road_ext.push(e);
        }
    }
    println!("roads: {whole} whole, {cut} cut, {gone} the map has");
    let (mut n, mut on, mut shut) = (0, 0, 0);
    for l in std::fs::read_to_string(&a[4]).unwrap().lines() {
        let v: Vec<f32> = l.split(' ').map(|v| v.parse().unwrap()).collect();
        let mut pts: Vec<P2> = v[3..].chunks(2).map(|c| [c[0], c[1]]).collect();
        let c = [pts.iter().map(|p| p[0]).sum::<f32>() / pts.len() as f32, pts.iter().map(|p| p[1]).sum::<f32>() / pts.len() as f32];
        if !within(c) { continue; }
        if old.buildings.iter().any(|b| (b.pts[0][0] - c[0]).abs() < 200.0 && (point_in_polygon(c, &b.pts) || b.pts.iter().any(|p| point_in_polygon(*p, &pts)) || pts.iter().any(|p| point_in_polygon(*p, &b.pts)))) { on += 1; continue; }
        // (the tiles' own turn)
        if (signed_area(&pts) > 0.0) != (signed_area(&old.buildings[0].pts) > 0.0) { pts.reverse(); }
        // (outlines and streets of the source meet by a metre or two: the corners step back, what still stands in one is left out)
        let gap = |p: P2| m.roads.iter().chain(close.iter().copied()).filter(|r| !is_foot(r.kind)).flat_map(|r| r.pts.windows(2).map(move |s| (closest_on_segment(p, s[0], s[1]).0, r.width * 0.5 + 0.4))).map(|(c, hw)| (dist2(c, p).sqrt() - hw, c)).min_by(|a, b| a.0.total_cmp(&b.0)).unwrap();
        for p in pts.iter_mut() {
            for _ in 0..2 { let (g, c) = gap(*p); let l = dist2(c, *p).sqrt(); if g < 0.0 && g > -3.0 && l > 0.3 { for k in 0..2 { p[k] += (p[k] - c[k]) / l * -g; } } }
        }
        if (0..pts.len()).any(|i| { let (p, q) = (pts[i], pts[(i + 1) % pts.len()]); (0..=8).any(|k| gap([p[0] + (q[0] - p[0]) * k as f32 / 8.0, p[1] + (q[1] - p[1]) * k as f32 / 8.0]).0 < -0.5) }) { shut += 1; continue; }
        // a wall with a street before it: a road within 22 m of its middle, on its outer side
        let street = (0..pts.len()).map(|i| {
            let (p, q) = (pts[i], pts[(i + 1) % pts.len()]);
            let mid = [(p[0] + q[0]) * 0.5, (p[1] + q[1]) * 0.5];
            let l = dist2(p, q).sqrt().max(0.01);
            let mut nrm = [(q[1] - p[1]) / l, -(q[0] - p[0]) / l];
            if point_in_polygon([mid[0] + nrm[0] * 0.3, mid[1] + nrm[1] * 0.3], &pts) { nrm = [-nrm[0], -nrm[1]]; }
            l > 3.0 && m.roads.iter().filter(|r| !is_foot(r.kind)).chain(close.iter().copied().filter(|r| !is_foot(r.kind))).any(|r| r.pts.windows(2).any(|s| { let (c, _) = closest_on_segment(mid, s[0], s[1]); dist2(c, mid) < (r.width * 0.5 + 14.0).powi(2) && (c[0] - mid[0]) * nrm[0] + (c[1] - mid[1]) * nrm[1] > 0.0 }))
        }).collect();
        let seed = ((c[0] * 7.3).abs() as u32 * 31 + (c[1] * 5.1).abs() as u32 * 17) as u16;
        m.buildings.push(Building { pts, height: v[0], levels: v[1] as u8, kind: v[2] as u8, seed, shop: v[2] == 2.0, street, ..Default::default() });
        n += 1;
    }
    println!("buildings: {n} added, {on} on one of the map's, {shut} in a street");
    for s in &new.stops {
        if within([s.x, s.z]) && !old.stops.iter().any(|o| dist2([o.x, o.z], [s.x, s.z]) < 400.0) { let name = m.intern(new.name(s.name)); m.stops.push(data::Stop { name, ..s.clone() }); }
    }
    for s in &new.nodes {
        if within([s.x, s.z]) && !old.nodes.iter().any(|o| dist2([o.x, o.z], [s.x, s.z]) < 25.0) { m.nodes.push(s.clone()); }
    }
    println!("stops {} nodes {} trees {}", m.stops.len(), m.nodes.len(), m.trees.len());
    let b = data::write_tile(&m, [((bx[0] + bx[2]) * 0.5).round(), ((bx[1] + bx[3]) * 0.5).round()]);
    data::parse(&b).unwrap();
    std::fs::write(&a[6], &b).unwrap();
    println!("{} bytes", b.len());
}
