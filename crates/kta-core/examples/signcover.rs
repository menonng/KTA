//! How much of the shop walls the map's signs cover: for each street-facing wall of a shop
//! building (`Building::shop`, `street` edges, 3.2 m or longer), the share of the ground floor
//! (0-4.2 m: the shop glass and its fascia over it) and of the next three floors (4.2-13.2 m, as far as the building goes) that flat
//! wall signs and window lettering cover, and how many projecting (vertical) signs hang on it.
//! Street photographs (docs (74)) put signs on 40-80 % of the lower four floors of a shop street.
//! Usage: signcover <tiles_dir> <region> [x,z,r ...]   (no points: the whole map)
use kta_core::data;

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
    if std::env::var("COUNT").is_ok() {
        let (mut shop, mut street_only, mut none) = (0, 0, 0);
        for b in &m.buildings {
            let st = b.street.iter().any(|&x| x);
            if b.shop { shop += 1 } else if st { street_only += 1 } else { none += 1 }
        }
        println!("buildings: shop {shop}, street walls but no shop {street_only}, neither {none}");
        return;
    }
    // SHOW=x,z,r: the shop buildings there (height, storeys, kind, per-wall shop flags)
    if let Ok(v) = std::env::var("SHOW") {
        let v: Vec<f32> = v.split(',').map(|x| x.parse().unwrap()).collect();
        for b in &m.buildings {
            if b.pts.iter().any(|p| (p[0] - v[0]).hypot(p[1] - v[1]) < v[2]) {
                let fl: String = (0..b.pts.len()).map(|j| if b.street.get(j).copied().unwrap_or(false) { if b.shop { '1' } else { '3' } } else { '0' }).collect();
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
            if !b.shop || b.pts.len() < 3 {
                continue;
            }
            let c = b.pts[0];
            if (c[0] - cx).abs() > *r || (c[1] - cz).abs() > *r {
                continue;
            }
            let n = b.pts.len();
            for ei in 0..n {
                if !b.street.get(ei).copied().unwrap_or(false) {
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
            "{name:>18}: shop walls {walls} ({:.0} m), ground-floor cover {:.1} %, floors 2-4 cover {:.1} % (of {tall_walls} walls), projecting {:.2} per wall",
            wall_len,
            100.0 * g_cov / g_area.max(1.0),
            100.0 * u_cov / u_area.max(1.0),
            blades as f64 / walls.max(1) as f64
        );
    }
}
