//! How much of the shop walls the map's signs cover: for each street-facing wall of a shop
//! building (`Building::shop`, `street` edges, 3.2 m or longer), the share of the ground floor
//! (0-4.2 m: the shop glass and its fascia over it) and of the next three floors (4.2-13.2 m, as far as the building goes) that flat
//! wall signs and window lettering cover, and how many projecting (vertical) signs hang on it.
//! Street photographs (docs (74)) put signs on 40-80 % of the lower four floors of a shop street.
//! WALLS=main (or minor) measures instead the street walls with no shop front on a main road (or
//! a back street) of buildings that are not apartment blocks (kta_core::streetwall, docs (75);
//! the client's use sites are not known here); WALLS=shopmain the shop walls on a main road.
//! The map is read as the game reads it: shops thinned by kta_core::shopsense (docs (101));
//! RAW=1 measures the tiles as they are.
//! Usage: signcover <tiles_dir> <region> [x,z,r ...]   (no points: the whole map)
use kta_core::{data, streetwall};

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
    let mut m = map.unwrap();
    if std::env::var("RAW").is_err() {
        let zones = kta_core::mesh::zones(&m);
        let (n, gone) = kta_core::shopsense::tame(&mut m, &zones);
        println!("made-up shops closed: {n} buildings, {gone} signs");
    }
    let all: Vec<u32> = (0..m.roads.len() as u32).collect();
    let roads = streetwall::Roads::new(&m, &all);
    // the wall class facade_cell gives (1 shop front, 3 / 4 street wall without one, 0 other)
    let class = |b: &data::Building, ei: usize| -> u8 {
        if !b.street.get(ei).copied().unwrap_or(false) {
            0
        } else if b.shop {
            1
        } else if b.kind == data::kind::APARTMENT {
            0
        } else {
            roads.faces(b.pts[ei], b.pts[(ei + 1) % b.pts.len()])
        }
    };
    // TIME=1: what the wall classes cost World::facade_cell, per streaming cell (its roads binned,
    // then the street walls of its buildings probed), the slowest cells
    if std::env::var("TIME").is_ok() {
        let ix = kta_core::stream::CellIndex::new(&m);
        let mut t: Vec<(f64, (i32, i32), usize)> = Vec::new();
        for (k, ids) in &ix.buildings {
            let t0 = std::time::Instant::now();
            let no = Vec::new();
            let r = streetwall::Roads::new(&m, ix.roads.get(k).unwrap_or(&no));
            let mut n = 0;
            for &bi in ids {
                let b = &m.buildings[bi as usize];
                for ei in 0..b.pts.len() {
                    if b.street.get(ei).copied().unwrap_or(false) {
                        n += (r.faces(b.pts[ei], b.pts[(ei + 1) % b.pts.len()]) > 0) as usize;
                    }
                }
            }
            t.push((t0.elapsed().as_secs_f64() * 1e3, *k, n));
        }
        t.sort_by(|a, b| b.0.partial_cmp(&a.0).unwrap());
        let sum: f64 = t.iter().map(|x| x.0).sum();
        println!("{} cells, {:.1} ms in all; slowest {:?}", t.len(), sum, &t[..5.min(t.len())]);
        return;
    }
    if std::env::var("COUNT").is_ok() {
        let (mut shop, mut street_only, mut none) = (0, 0, 0);
        let mut walls = [0usize; 5];
        let mut wlen = [0.0f64; 5];
        for b in &m.buildings {
            let st = b.street.iter().any(|&x| x);
            if b.shop { shop += 1 } else if st { street_only += 1 } else { none += 1 }
            for ei in 0..b.pts.len() {
                let c = class(b, ei) as usize;
                let (p, q) = (b.pts[ei], b.pts[(ei + 1) % b.pts.len()]);
                walls[c] += 1;
                wlen[c] += (q[0] - p[0]).hypot(q[1] - p[1]) as f64;
            }
        }
        println!("buildings: shop {shop}, street walls but no shop {street_only}, neither {none}");
        println!("walls: shop {} ({:.0} km), main road no shop {} ({:.0} km), back street no shop {} ({:.0} km)", walls[1], wlen[1] / 1e3, walls[3], wlen[3] / 1e3, walls[4], wlen[4] / 1e3);
        // by zone (kta_core::mesh::zone) and storeys: km of wall, classes 1 / 3 / 4 / 0
        let zones = kta_core::mesh::zones(&m);
        let mut by = std::collections::BTreeMap::<(u8, bool), [f64; 5]>::new();
        for (bi, b) in m.buildings.iter().enumerate() {
            if b.pts.len() < 3 {
                continue;
            }
            let tall = b.height >= 9.5;
            for ei in 0..b.pts.len() {
                let (p, q) = (b.pts[ei], b.pts[(ei + 1) % b.pts.len()]);
                by.entry((zones[bi], tall)).or_default()[class(b, ei) as usize] += (q[0] - p[0]).hypot(q[1] - p[1]) as f64 / 1e3;
            }
        }
        // FAR=1: of the other walls, those with a road 2-16 m in front and no building between
        let far = std::env::var("FAR").is_ok();
        let mut bgrid = std::collections::HashMap::<(i32, i32), Vec<usize>>::new();
        if far {
            for (bi, b) in m.buildings.iter().enumerate() {
                if b.pts.len() < 3 {
                    continue;
                }
                let (mut lo, mut hi) = ([f32::MAX; 2], [f32::MIN; 2]);
                for p in &b.pts {
                    lo = [lo[0].min(p[0]), lo[1].min(p[1])];
                    hi = [hi[0].max(p[0]), hi[1].max(p[1])];
                }
                for gx in (lo[0] / 32.0).floor() as i32..=(hi[0] / 32.0).floor() as i32 {
                    for gz in (lo[1] / 32.0).floor() as i32..=(hi[1] / 32.0).floor() as i32 {
                        bgrid.entry((gx, gz)).or_default().push(bi);
                    }
                }
            }
        }
        let mut farkm = std::collections::BTreeMap::<(u8, bool), [f64; 5]>::new();
        for (bi, b) in m.buildings.iter().enumerate() {
            if !far || b.pts.len() < 3 || b.kind == data::kind::APARTMENT {
                continue;
            }
            for ei in 0..b.pts.len() {
                if class(b, ei) != 0 || b.street.get(ei).copied().unwrap_or(false) {
                    continue;
                }
                let (p, q) = (b.pts[ei], b.pts[(ei + 1) % b.pts.len()]);
                let len = (q[0] - p[0]).hypot(q[1] - p[1]);
                if len < 3.0 {
                    continue;
                }
                let blocked = |x: [f32; 2]| {
                    bgrid.get(&((x[0] / 32.0).floor() as i32, (x[1] / 32.0).floor() as i32)).map_or(false, |v| v.iter().any(|&o| o != bi && kta_core::geom::point_in_polygon(x, &m.buildings[o].pts)))
                };
                let c = roads.probe(p, q, &[1.5, 4.0, 7.0, 10.0, 13.0, 16.0], blocked);
                farkm.entry((zones[bi], b.height >= 9.5)).or_default()[c as usize] += len as f64 / 1e3;
            }
        }
        for ((z, t), v) in by {
            let f = farkm.get(&(z, t)).copied().unwrap_or_default();
            println!("zone {z} {}: shop {:.0} km, main no shop {:.0} km, back no shop {:.0} km, other {:.0} km (of it in view of a main road {:.0}, a back street {:.0})", if t { ">=3 storeys" } else { "lower" }, v[1], v[3], v[4], v[0], f[3], f[4]);
        }
        return;
    }
    let want: u8 = match std::env::var("WALLS").as_deref() {
        Ok("main") => streetwall::MAIN,
        Ok("minor") => streetwall::MINOR,
        Ok("shopmain") => 5,
        _ => 1,
    };
    // the walls measured: class `want`, or (5) the shop walls on a main road
    let sel = |b: &data::Building, ei: usize| -> bool {
        if want == 5 {
            class(b, ei) == 1 && roads.faces(b.pts[ei], b.pts[(ei + 1) % b.pts.len()]) == streetwall::MAIN
        } else {
            class(b, ei) == want
        }
    };
    // ROADS=x,z,r: the main roads there (kind, width, the points within r)
    if let Ok(v) = std::env::var("ROADS") {
        let v: Vec<f32> = v.split(',').map(|x| x.parse().unwrap()).collect();
        for r in &m.roads {
            let k = r.kind & !data::ONEWAY;
            let near: Vec<String> = r.pts.iter().filter(|p| (p[0] - v[0]).hypot(p[1] - v[1]) < v[2]).map(|p| format!("({:.0},{:.0})", p[0], p[1])).collect();
            if !near.is_empty() && (k <= data::road::TERTIARY || k == data::road::BUS) {
                println!("kind {k} width {:.1} name {} {}", r.width, r.name, near.join(" "));
            }
        }
        return;
    }
    // SHOW=x,z,r: the shop buildings there (height, storeys, kind, per-wall shop flags)
    if let Ok(v) = std::env::var("SHOW") {
        let v: Vec<f32> = v.split(',').map(|x| x.parse().unwrap()).collect();
        for b in &m.buildings {
            if b.pts.iter().any(|p| (p[0] - v[0]).hypot(p[1] - v[1]) < v[2]) {
                let fl: String = (0..b.pts.len()).map(|j| char::from(b'0' + class(b, j))).collect();
                let n = b.pts.len();
                let nrm: Vec<String> = (0..n)
                    .filter(|&j| b.street.get(j).copied().unwrap_or(false))
                    .map(|j| {
                        let (p, q) = (b.pts[j], b.pts[(j + 1) % n]);
                        let l = (q[0] - p[0]).hypot(q[1] - p[1]);
                        format!("{:.0}m n({:.1},{:.1})", l, (q[1] - p[1]) / l, -(q[0] - p[0]) / l)
                    })
                    .collect();
                println!("h {:.1} lv {} kind {} shop {} walls {} first ({:.0}, {:.0}) street {:?}", b.height, b.levels, b.kind, b.shop, fl, b.pts[0][0], b.pts[0][1], nrm);
                if std::env::var("PTS").is_ok() {
                    let pts: Vec<String> = b.pts.iter().map(|p| format!("({:.1},{:.1})", p[0], p[1])).collect();
                    println!("    area {:.0} (signed) pts {}", kta_core::geom::signed_area(&b.pts), pts.join(" "));
                }
            }
        }
        return;
    }
    let mut areas: Vec<(String, [f32; 3])> = a[3..]
        .iter()
        .map(|s| {
            let v: Vec<f32> = s.split(',').map(|x| x.parse().unwrap()).collect();
            (s.clone(), [v[0], v[1], v[2]])
        })
        .collect();
    if areas.is_empty() {
        areas.push(("map".into(), [0.0, 0.0, 1.0e9]));
    }
    // signs on a coarse grid (16 m) for the wall lookups
    const G: f32 = 16.0;
    let mut grid: std::collections::HashMap<(i32, i32), Vec<usize>> = std::collections::HashMap::new();
    for (i, s) in m.signs.iter().enumerate() {
        grid.entry(((s.x / G).floor() as i32, (s.z / G).floor() as i32)).or_default().push(i);
    }
    for (name, [cx, cz, r]) in &areas {
        let (mut walls, mut wall_len) = (0usize, 0.0f64);
        let (mut g_area, mut g_cov, mut u_area, mut u_cov, mut blades, mut tall_walls) = (0.0f64, 0.0f64, 0.0f64, 0.0f64, 0usize, 0usize);
        for b in &m.buildings {
            if b.pts.len() < 3 || ((want == 1 || want == 5) && !b.shop) {
                continue;
            }
            let c = b.pts[0];
            if (c[0] - cx).abs() > *r || (c[1] - cz).abs() > *r {
                continue;
            }
            let n = b.pts.len();
            for ei in 0..n {
                if !sel(b, ei) {
                    continue;
                }
                let (p, q) = (b.pts[ei], b.pts[(ei + 1) % n]);
                let d = [q[0] - p[0], q[1] - p[1]];
                let len = (d[0] * d[0] + d[1] * d[1]).sqrt();
                if len < 3.2 {
                    continue;
                }
                let dir = [d[0] / len, d[1] / len];
                walls += 1;
                wall_len += len as f64;
                let top = b.height.min(13.2);
                g_area += (len * 4.2) as f64;
                if top > 4.2 {
                    u_area += (len * (top - 4.2)) as f64;
                    tall_walls += 1;
                }
                let (gx0, gx1) = (((p[0].min(q[0]) - 2.0) / G).floor() as i32, ((p[0].max(q[0]) + 2.0) / G).floor() as i32);
                let (gz0, gz1) = (((p[1].min(q[1]) - 2.0) / G).floor() as i32, ((p[1].max(q[1]) + 2.0) / G).floor() as i32);
                for gx in gx0..=gx1 {
                    for gz in gz0..=gz1 {
                        let Some(v) = grid.get(&(gx, gz)) else { continue };
                        for &i in v {
                            let s = &m.signs[i];
                            let rx = s.x - p[0];
                            let rz = s.z - p[1];
                            let along = rx * dir[0] + rz * dir[1];
                            let off = (rx * dir[1] - rz * dir[0]).abs();
                            if along < -0.5 || along > len + 0.5 || off > 1.3 {
                                continue;
                            }
                            if s.vertical {
                                if s.mount == 0 || s.mount == 4 {
                                    blades += 1;
                                }
                                continue;
                            }
                            if s.mount > 1 {
                                continue; // awnings, stands, shutters
                            }
                            let (y0, y1) = (s.y - s.h * 0.5, s.y + s.h * 0.5);
                            let w = s.w.min(len) as f64;
                            g_cov += w * (y1.min(4.2) - y0.max(0.0)).max(0.0) as f64;
                            u_cov += w * (y1.min(top) - y0.max(4.2)).max(0.0) as f64;
                        }
                    }
                }
            }
        }
        println!(
            "{name:>18}: walls ({}) {walls} ({:.0} m), ground-floor cover {:.1} %, floors 2-4 cover {:.1} % (of {tall_walls} walls), projecting {:.2} per wall",
            ["", "shop", "", "main road, no shop", "back street, no shop", "shop, main road"][want as usize],
            wall_len,
            100.0 * g_cov / g_area.max(1.0),
            100.0 * u_cov / u_area.max(1.0),
            blades as f64 / walls.max(1) as f64
        );
    }
}
