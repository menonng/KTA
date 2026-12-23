//! `kta-datatool --patch-buildings <tiles_dir> <region> <buildings.json> [--dry]`: takes out the
//! buildings that no longer stand, puts in those the national register lacks and corrects heights, as listed by
//! tools/world/mapcheck/buildpatch.py. Can be run again on patched tiles: a removed building is
//! found by place and height, an added one is known by its seed. Run it before `--patch-setback`
//! and `--patch-roadclear`, which cut the new outlines back off the streets.

use kta_core::data::{self, kind, Building, MapData};
use kta_core::geom::{clean_polygon, closest_on_segment, dist2, point_in_polygon, P2};
use std::collections::HashMap;

/// Tile height values are rounded, so a match allows this much.
const SAME_H: f32 = 0.15;

fn numbers(v: &serde_json::Value) -> Vec<f32> {
    v.as_array().unwrap().iter().map(|n| n.as_f64().unwrap() as f32).collect()
}

/// Storeys of a height: flats have lower ones than the 3.3 m of the rest.
fn levels_of(kind: u8, h: f32) -> u8 {
    let n = if kind == kind::APARTMENT { (h - 1.0) / 2.8 } else if kind == kind::RESIDENTIAL && h > 8.5 { (h - 1.6) / 2.6 } else { (h - 0.6) / 3.3 };
    n.round().clamp(1.0, 255.0) as u8
}

/// Walls that look on a street: the rule of the full build (a road edge within 3 m of a point 4 m
/// or 9 m out from the middle of the wall).
fn street_walls(pts: &[P2], roads: &HashMap<(i32, i32), Vec<(P2, P2, f32)>>) -> Vec<bool> {
    let near = |p: P2| {
        roads.get(&((p[0] / 32.0).floor() as i32, (p[1] / 32.0).floor() as i32)).is_some_and(|v| {
            v.iter().any(|&(a, b, half)| dist2(p, closest_on_segment(p, a, b).0).sqrt() - half < 3.0)
        })
    };
    (0..pts.len())
        .map(|i| {
            let (a, c) = (pts[i], pts[(i + 1) % pts.len()]);
            let (dx, dz) = (c[0] - a[0], c[1] - a[1]);
            let len = dx.hypot(dz);
            len >= 2.0 && [4.0f32, 9.0].iter().any(|&o| near([a[0] + dx * 0.5 + dz / len * o, a[1] + dz * 0.5 - dx / len * o]))
        })
        .collect()
}

pub fn patch_buildings(args: &[String]) {
    let (dir, region) = (std::path::Path::new(&args[2]), args[3].as_str());
    let dry = args.iter().any(|a| a == "--dry");
    let list: serde_json::Value = serde_json::from_str(&std::fs::read_to_string(&args[4]).expect("buildings file")).unwrap();
    let root = dir.parent().unwrap();
    let man_path = root.join(format!("{region}.tiles.json"));
    let man_txt = std::fs::read_to_string(&man_path).expect("tiles manifest");
    let man: serde_json::Value = serde_json::from_str(&man_txt).unwrap();
    let t = man["tile"].as_f64().unwrap() as f32;
    let mut tiles: Vec<([f32; 2], String, MapData, Vec<u8>)> = Vec::new();
    let mut at: HashMap<(i32, i32), usize> = HashMap::new();
    for e in man["tiles"].as_array().unwrap() {
        let f = e["file"].as_str().unwrap().to_string();
        let bytes = std::fs::read(root.join(&f)).unwrap();
        let m = data::parse(&bytes).unwrap();
        let ij = (e["ix"].as_i64().unwrap() as i32, e["iz"].as_i64().unwrap() as i32);
        let off = [(ij.0 as f32 + 0.5) * t, (ij.1 as f32 + 0.5) * t];
        assert!(data::write_tile(&m, off) == bytes, "{f} does not read back byte for byte");
        at.insert(ij, tiles.len());
        tiles.push((off, f, m, bytes));
    }
    let tile_of = |p: P2| ((p[0] / t).floor() as i32, (p[1] / t).floor() as i32);

    // The new buildings.
    let mut fresh: Vec<Building> = Vec::new();
    let mut ids: Vec<&str> = Vec::new();
    for a in list["add"].as_array().unwrap() {
        let mut pts: Vec<P2> = numbers(&a["p"]).chunks_exact(2).map(|c| [c[0], c[1]]).collect();
        clean_polygon(&mut pts, 0.4);
        if pts.len() < 3 {
            continue;
        }
        let height = a["h"].as_f64().unwrap() as f32;
        // Seeded by the OSM id without its version, so a later release keeps the look.
        let id = a["id"].as_str().unwrap();
        let (way, rest) = id.split_once('@').unwrap_or((id, ""));
        let part = rest.split_once('/').map_or("", |p| p.1);
        let seed = super::hash(way.bytes().chain(part.bytes()).fold(7u64, |h, c| h.wrapping_mul(131).wrapping_add(c as u64))) as u16;
        let k = a["k"].as_u64().unwrap() as u8;
        ids.push(id);
        fresh.push(Building {
            pts,
            height,
            levels: levels_of(k, height),
            kind: k,
            seed,
            grounds: a["g"].as_u64().unwrap_or(0) as u8,
            ..Default::default()
        });
    }
    let is_new = |b: &Building| {
        fresh.iter().any(|f| f.seed == b.seed && f.kind == b.kind && (f.height - b.height).abs() < SAME_H && dist2(f.pts[0], b.pts[0]) < 200.0 * 200.0)
    };

    // Out: the building over one of the listed points, of the listed height.
    let mut points: HashMap<(i32, i32), Vec<(P2, f32)>> = HashMap::new();
    let cell = |p: P2| ((p[0] / 20.0).floor() as i32, (p[1] / 20.0).floor() as i32);
    let listed = list["remove"].as_array().unwrap().len();
    for r in list["remove"].as_array().unwrap() {
        let v = numbers(r);
        for p in v[1..].chunks_exact(2) {
            points.entry(cell([p[0], p[1]])).or_default().push(([p[0], p[1]], v[0]));
        }
    }
    let mut gone: Vec<Vec<P2>> = Vec::new();
    for (_, _, m, _) in tiles.iter_mut() {
        m.buildings.retain(|b| {
            if b.pts.len() < 3 {
                return true;
            }
            let (mut lo, mut hi) = (b.pts[0], b.pts[0]);
            for p in &b.pts {
                lo = [lo[0].min(p[0]), lo[1].min(p[1])];
                hi = [hi[0].max(p[0]), hi[1].max(p[1])];
            }
            let (c0, c1) = (cell(lo), cell(hi));
            let hit = (c0.0..=c1.0).any(|x| {
                (c0.1..=c1.1).any(|z| {
                    points.get(&(x, z)).is_some_and(|v| v.iter().any(|(p, h)| (h - b.height).abs() < SAME_H && point_in_polygon(*p, &b.pts)))
                })
            });
            if hit && !is_new(b) {
                gone.push(b.pts.clone());
                return false;
            }
            true
        });
    }

    // Heights that OSM gives in storeys and the register had wrong.
    let mut raised = 0;
    for r in list["height"].as_array().into_iter().flatten() {
        let v = numbers(r);
        let p = [v[0], v[1]];
        let c = tile_of(p);
        for (ij, &ti) in &at {
            if (ij.0 - c.0).abs() > 1 || (ij.1 - c.1).abs() > 1 {
                continue;
            }
            for b in tiles[ti].2.buildings.iter_mut() {
                if (b.height - v[2]).abs() < SAME_H && point_in_polygon(p, &b.pts) {
                    b.height = v[3];
                    b.levels = levels_of(b.kind, v[3]);
                    raised += 1;
                }
            }
        }
    }

    // The same outline two times: the lower one goes.
    let mut twice = 0;
    for r in list["twice"].as_array().into_iter().flatten() {
        let v = numbers(r);
        let c = tile_of([v[0], v[1]]);
        let mut here: Vec<(usize, usize, f32)> = Vec::new();
        for (ij, &ti) in &at {
            if (ij.0 - c.0).abs() > 1 || (ij.1 - c.1).abs() > 1 {
                continue;
            }
            for (i, b) in tiles[ti].2.buildings.iter().enumerate() {
                let area = kta_core::geom::signed_area(&b.pts).abs();
                if b.pts.len() > 2 && area > v[2] * 0.75 && area < v[2] * 1.33 && point_in_polygon([v[0], v[1]], &b.pts) && !is_new(b) {
                    here.push((ti, i, b.height));
                }
            }
        }
        if here.len() == 2 {
            here.sort_by(|a, b| a.2.total_cmp(&b.2).then((a.0, a.1).cmp(&(b.0, b.1))));
            tiles[here[0].0].2.buildings.remove(here[0].1);
            twice += 1;
        }
    }

    // Kinds, then the housing whose height the build made of its storeys at 3.3 m each.
    let (mut kinds, mut lowered) = (0, 0);
    for r in list["kind"].as_array().into_iter().flatten() {
        let v = numbers(r);
        let c = tile_of([v[0], v[1]]);
        for (ij, &ti) in &at {
            if (ij.0 - c.0).abs() > 1 || (ij.1 - c.1).abs() > 1 {
                continue;
            }
            for b in tiles[ti].2.buildings.iter_mut() {
                if b.kind == v[2] as u8 && point_in_polygon([v[0], v[1]], &b.pts) && !is_new(b) {
                    b.kind = v[3] as u8;
                    kinds += 1;
                }
            }
        }
    }
    for (k, r) in list["storey"].as_object().into_iter().flatten() {
        let (k, v) = (k.parse::<u8>().unwrap(), numbers(r));
        for b in tiles.iter_mut().flat_map(|t| t.2.buildings.iter_mut()) {
            let n = b.levels as f32;
            if b.kind == k && n >= v[0] && n <= v[1] && (b.height - (n * 3.3 + 0.6)).abs() < 0.06 && !is_new(b) {
                b.height = ((n * v[2] + v[3]) * 10.0).round() / 10.0;
                lowered += 1;
            }
        }
    }

    // In: with the street walls and shop fronts of the full build's rules.
    let mut roads: HashMap<(i32, i32), Vec<(P2, P2, f32)>> = HashMap::new();
    for (_, _, m, _) in &tiles {
        for r in &m.roads {
            let half = r.width * 0.5;
            for s in r.pts.windows(2) {
                let k = |v: f32| (v / 32.0).floor() as i32;
                let pad = half + 3.0;
                for x in k(s[0][0].min(s[1][0]) - pad)..=k(s[0][0].max(s[1][0]) + pad) {
                    for z in k(s[0][1].min(s[1][1]) - pad)..=k(s[0][1].max(s[1][1]) + pad) {
                        roads.entry((x, z)).or_default().push((s[0], s[1], half));
                    }
                }
            }
        }
    }
    let have: std::collections::HashSet<(u16, u8)> = tiles.iter().flat_map(|t| t.2.buildings.iter().filter(|b| b.pts.len() > 2 && is_new(b)).map(|b| (b.seed, b.kind))).collect();
    let (mut added, mut there, mut outside, mut trees) = (0, 0, 0, 0);
    for (f, id) in fresh.iter().zip(&ids) {
        if have.contains(&(f.seed, f.kind)) {
            there += 1;
            continue;
        }
        let Some(&ti) = at.get(&tile_of(kta_core::geom::centroid(&f.pts))) else {
            outside += 1;
            continue;
        };
        let mut b = f.clone();
        b.street = street_walls(&b.pts, &roads);
        let share = match b.kind {
            kind::COMMERCIAL | kind::OTHER => 92,
            kind::OFFICE => 70,
            kind::RESIDENTIAL => 35,
            kind::INDUSTRIAL => 30,
            _ => 0,
        };
        b.shop = b.street.iter().any(|&w| w) && (super::hash(b.seed as u64 ^ 0x5409) % 100) < share;
        for (_, _, m, _) in tiles.iter_mut() {
            let n = m.trees.len();
            m.trees.retain(|t| (t.x - b.pts[0][0]).abs() > 300.0 || (t.z - b.pts[0][1]).abs() > 300.0 || !point_in_polygon([t.x, t.z], &b.pts));
            trees += n - m.trees.len();
        }
        tiles[ti].2.buildings.push(b);
        added += 1;
        if dry {
            eprintln!("  would go in: {id}");
        }
    }

    // Signs of the buildings that went.
    let kept: Vec<Vec<P2>> = tiles.iter().flat_map(|t| t.2.buildings.iter().map(|b| b.pts.clone())).collect();
    let kept: Vec<&[P2]> = kept.iter().map(|v| v.as_slice()).collect();
    let signs: usize = if gone.is_empty() { 0 } else { tiles.iter_mut().map(|t| kta_core::setback::drop_signs(&mut t.2.signs, &gone, &kept)).sum() };
    eprintln!("{} buildings out (of {listed} listed) with {signs} signs; {added} in, {there} already there, {outside} outside the tiles, {trees} trees under them gone; {raised} heights corrected; {twice} drawn twice taken out, {kinds} kinds, {lowered} storey heights", gone.len());
    if dry {
        return;
    }
    let (mut man_out, mut wrote) = (man_txt, 0);
    for (off, f, m, old) in &tiles {
        let b = data::write_tile(m, *off);
        if b != *old {
            std::fs::write(root.join(f), &b).unwrap();
            wrote += 1;
        }
        let key = format!("\"file\":\"{f}\",\"bytes\":");
        let p = man_out.find(&key).unwrap_or_else(|| panic!("manifest entry for {f}")) + key.len();
        let end = p + man_out[p..].find(|c: char| !c.is_ascii_digit()).unwrap();
        man_out.replace_range(p..end, &b.len().to_string());
    }
    std::fs::write(&man_path, man_out).unwrap();
    eprintln!("wrote {wrote} tiles");
}
