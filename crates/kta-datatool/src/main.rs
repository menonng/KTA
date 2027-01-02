//! Converts an OpenStreetMap XML extract into the compact KTA1 tile plus a
//! sign label table. Brand names are mapped to parody names (docs/brand-bible.md);
//! independent shops get generic category signs instead of their real names.
//!
//! Usage: kta-datatool <input.osm> <out_dir> <name> [signreq_dir] [gis.tsv] [trees.tsv]

use kta_core::data::{self, kind, node, road, species, stop, Building, Entrance, MapData, Node, Road, Sign, Station, Stop, Tree};
use kta_core::geom::{clean_polygon, closest_on_segment, point_in_polygon, signed_area, P2};
use std::collections::HashMap;
use std::fmt::Write as _;

mod buildings;
mod mouths;
mod passages;
mod roads;

type Tags<'a> = HashMap<&'a str, &'a str>;

fn tags_of<'a>(n: roxmltree::Node<'a, 'a>) -> Tags<'a> {
    let mut t = HashMap::new();
    for c in n.children().filter(|c| c.has_tag_name("tag")) {
        if let (Some(k), Some(v)) = (c.attribute("k"), c.attribute("v")) {
            t.insert(k, v);
        }
    }
    t
}

fn hash(mut x: u64) -> u64 {
    x ^= x >> 33;
    x = x.wrapping_mul(0xff51afd7ed558ccd);
    x ^= x >> 33;
    x = x.wrapping_mul(0xc4ceb9fe1a85ec53);
    x ^= x >> 33;
    x
}

fn parse_num(s: &str) -> Option<f32> {
    let t: String = s.chars().take_while(|c| c.is_ascii_digit() || *c == '.').collect();
    t.parse().ok()
}

/// The line one station number belongs to: "626" Line 6, "K312" / "P..." Gyeongui-Jungang (30),
/// "A02" AREX (31), "D07" the Sinbundang line (32), "K210" to "K272" the Suin-Bundang line (33);
/// anything else (GTX-A's "X106") 0.
fn line_of_ref(r: &str) -> u8 {
    let r = r.trim();
    match r.chars().next() {
        Some('K') if r.len() == 4 && r.starts_with("K2") => 33,
        Some('K') | Some('P') => 30,
        Some('A') => 31,
        Some('D') => 32,
        Some(c) if c.is_ascii_digit() => c.to_digit(10).unwrap() as u8,
        _ => 0,
    }
}

/// Every line a station node's ref names, in order: one node often stands for a transfer
/// station's lines together ("529;626" 공덕, "238,622" 합정, "135;K110" 용산).
fn lines_of_refs(r: &str) -> Vec<u8> {
    let mut out: Vec<u8> = Vec::new();
    for l in r.split([';', ',', '/']).map(line_of_ref) {
        if l != 0 && !out.contains(&l) {
            out.push(l);
        }
    }
    out
}

/// A rail way's line: its own number, else by the Korail line's name (경의선 / 용산선 / 경원선:
/// the Gyeongui-Jungang service; 경부선: Line 1 trains).
use kta_core::data::rail_line;

/// Lines the game builds platforms for.
fn line_built(l: u8) -> bool {
    (1..=9).contains(&l) || (30..=33).contains(&l)
}

/// The nearest point and direction of line `l`'s track within `reach` m of `p`: (d², point, yaw).
fn nearest_track(rails: &[(u8, Vec<P2>)], p: P2, l: u8, reach: f32) -> Option<(f32, P2, f32)> {
    let mut best: Option<(f32, P2, f32)> = None;
    for (k, pts) in rails {
        if *k != l {
            continue;
        }
        for s in pts.windows(2) {
            let (c, _) = closest_on_segment(p, s[0], s[1]);
            let d = kta_core::geom::dist2(p, c);
            if d < reach * reach && best.is_none_or(|b| d < b.0) {
                best = Some((d, c, (s[1][0] - s[0][0]).atan2(s[1][1] - s[0][1])));
            }
        }
    }
    best
}

/// The lines a station node stands for: those its ref names; else (no ref) on a subway node
/// (station=subway) the subway lines whose tracks pass within 60 m (불광 3 and 6, 영등포구청 2
/// and 5); else the nearest line within 120 m. (Korail and AREX tunnels run side by side under
/// 경의선숲길, so a train node takes only its nearest: 서강대 is not an AREX stop.)
fn station_lines(rf: &str, station: &str, rails: &[(u8, Vec<P2>)], p: P2) -> (Vec<u8>, bool) {
    let named = lines_of_refs(rf);
    if !named.is_empty() || !rf.trim().is_empty() {
        return (named, false);
    }
    let mut near: Vec<(f32, u8)> = Vec::new();
    for l in if station == "subway" { &[1u8, 2, 3, 4, 5, 6, 7, 8, 9][..] } else { &[][..] } {
        let l = *l;
        if let Some((d, _, _)) = nearest_track(rails, p, l, 60.0) {
            near.push((d, l));
        }
    }
    near.sort_by(|a, b| a.0.partial_cmp(&b.0).unwrap());
    if near.is_empty() {
        let mut best = (f32::MAX, 0u8);
        for l in [1u8, 2, 3, 4, 5, 6, 7, 8, 9, 30, 31, 32, 33] {
            if let Some((d, _, _)) = nearest_track(rails, p, l, 120.0) {
                if d < best.0 {
                    best = (d, l);
                }
            }
        }
        return (if best.1 != 0 { vec![best.1] } else { Vec::new() }, true);
    }
    (near.into_iter().map(|n| n.1).collect(), true)
}

/// `kta-datatool --patch-stations <tiles_dir> <region> <stations.json> [x,z ...]`: rebuilds
/// only the station list of a tiled region from OSM station nodes (Overpass shape: railway=station
/// nodes with name / ref), and drops the street entrances standing at the given points. Every
/// other table is written back byte for byte, so a fix to how stations are read needs neither
/// the raw OSM extract, the building register, the trees nor the store data of a full build.
fn patch_stations(args: &[String]) {
    let (dir, region, src) = (std::path::Path::new(&args[2]), args[3].as_str(), &args[4]);
    let drops: Vec<P2> = args[5..]
        .iter()
        .map(|a| {
            let v: Vec<f32> = a.split(',').map(|x| x.parse().expect("x,z")).collect();
            [v[0], v[1]]
        })
        .collect();
    let man_path = dir.parent().unwrap().join(format!("{region}.tiles.json"));
    let man_txt = std::fs::read_to_string(&man_path).expect("tiles manifest");
    let man: serde_json::Value = serde_json::from_str(&man_txt).unwrap();
    let t = man["tile"].as_f64().unwrap() as f32;
    let mut tiles: Vec<((i32, i32), String, MapData)> = Vec::new();
    for e in man["tiles"].as_array().unwrap() {
        let f = e["file"].as_str().unwrap().to_string();
        let bytes = std::fs::read(dir.parent().unwrap().join(&f)).unwrap();
        let m = data::parse(&bytes).unwrap();
        let ij = (e["ix"].as_i64().unwrap() as i32, e["iz"].as_i64().unwrap() as i32);
        let off = [(ij.0 as f32 + 0.5) * t, (ij.1 as f32 + 0.5) * t];
        assert!(data::write_tile(&m, off) == bytes, "{f} does not read back byte for byte");
        tiles.push((ij, f, m));
    }
    let (lat0, lon0) = (tiles[0].2.origin_lat, tiles[0].2.origin_lon);
    let pr = Proj::new(lat0, lon0);
    let rails: Vec<(u8, Vec<P2>)> = tiles.iter().flat_map(|(_, _, m)| m.rails.iter().map(|r| (rail_line(r.kind, m.name(r.name)), r.pts.clone()))).collect();
    let keys: Vec<(i32, i32)> = tiles.iter().map(|(ij, _, _)| *ij).collect();
    let tile_of = |p: P2| keys.iter().position(|ij| *ij == ((p[0] / t).floor() as i32, (p[1] / t).floor() as i32));
    let mut changed = vec![false; tiles.len()];
    let j: serde_json::Value = serde_json::from_str(&std::fs::read_to_string(src).expect("stations json")).unwrap();
    for e in j["elements"].as_array().unwrap() {
        if e["type"] != "node" || e["tags"]["railway"] != "station" {
            continue;
        }
        let p = pr.p(e["lat"].as_f64().unwrap(), e["lon"].as_f64().unwrap());
        let Some(home) = tile_of(p) else { continue };
        let name = match e["tags"]["name"].as_str().unwrap_or("") {
            "서울" => "서울역",
            n => n,
        };
        let (lines, inferred) = station_lines(e["tags"]["ref"].as_str().unwrap_or(""), e["tags"]["station"].as_str().unwrap_or(""), &rails, p);
        let lines: Vec<u8> = lines.into_iter().filter(|l| line_built(*l)).collect();
        // This node's own entries (the full build put one at the node), and every entry of the name.
        let at_node: Vec<(usize, usize)> = tiles
            .iter()
            .enumerate()
            .flat_map(|(ti, (_, _, m))| m.stations.iter().enumerate().filter(move |(_, s)| m.name(s.name) == name && (s.x - p[0]).abs() < 1.0 && (s.z - p[1]).abs() < 1.0).map(move |(si, _)| (ti, si)))
            .collect();
        let has = |tiles: &Vec<((i32, i32), String, MapData)>, l: u8| tiles.iter().any(|(_, _, m)| m.stations.iter().any(|s| s.line == l && m.name(s.name) == name && kta_core::geom::dist2([s.x, s.z], p) < 600.0 * 600.0));
        for &l in &lines {
            if has(&tiles, l) {
                continue;
            }
            // The track of that line by the node: its platform's place and axis.
            let (q, yaw) = match nearest_track(&rails, p, l, 300.0) {
                Some((_, c, y)) => (c, y),
                None => (p, 0.0),
            };
            // An entry at this node whose line it does not stand for (0, or one another node of
            // the name already gives) takes the missing line; else a new entry on that track.
            let spare = at_node.iter().copied().find(|&(ti, si)| {
                let s = &tiles[ti].2.stations[si];
                !lines.contains(&s.line) && (s.line == 0 || tiles.iter().map(|(_, _, m)| m.stations.iter().filter(|o| o.line == s.line && m.name(o.name) == name).count()).sum::<usize>() > 1)
            });
            if let Some((ti, si)) = spare {
                let s = &mut tiles[ti].2.stations[si];
                eprintln!("  {name}: entry at ({:.0}, {:.0}) line {} -> {l}", s.x, s.z, s.line);
                s.line = l;
                s.yaw = yaw;
                changed[ti] = true;
            } else {
                let ti = tile_of(q).unwrap_or(home);
                let m = &mut tiles[ti].2;
                let ni = m.intern(name);
                m.stations.push(Station { x: q[0], z: q[1], yaw, line: l, name: ni });
                changed[ti] = true;
                eprintln!("  {name}: line {l} added at ({:.0}, {:.0}){}", q[0], q[1], if inferred { " (no ref: from the tracks)" } else { "" });
            }
        }
    }
    for d in &drops {
        for (ti, (_, _, m)) in tiles.iter_mut().enumerate() {
            let before = m.entrances.len();
            m.entrances.retain(|e| kta_core::geom::dist2([e.x, e.z], *d) > 4.0);
            if m.entrances.len() != before {
                changed[ti] = true;
                eprintln!("  entrance at ({:.0}, {:.0}) dropped", d[0], d[1]);
            }
        }
    }
    let mut man_out = man_txt.clone();
    for (ti, ((ix, iz), f, m)) in tiles.iter().enumerate() {
        if !changed[ti] {
            continue;
        }
        let off = [(*ix as f32 + 0.5) * t, (*iz as f32 + 0.5) * t];
        let b = data::write_tile(m, off);
        let old = std::fs::metadata(dir.parent().unwrap().join(f)).unwrap().len();
        let key = format!("\"file\":\"{f}\",\"bytes\":{old}}}");
        assert!(man_out.contains(&key), "manifest entry for {f}");
        man_out = man_out.replace(&key, &format!("\"file\":\"{f}\",\"bytes\":{}}}", b.len()));
        std::fs::write(dir.parent().unwrap().join(f), &b).unwrap();
        eprintln!("wrote {f} ({old} -> {} bytes)", b.len());
    }
    std::fs::write(&man_path, man_out).unwrap();
}

/// Pulls footprints back off the carriageways (kta_core::setback) across a set of maps that
/// share one coordinate frame (the tiles of a region, or one whole map); signs follow their walls.
fn setback_maps(maps: &mut [&mut MapData]) -> (kta_core::setback::Stats, Vec<bool>) {
    use kta_core::setback;
    let roads = setback::Roads::new(maps.iter().flat_map(|m| m.roads.iter()));
    let mut st = setback::Stats::default();
    let mut walls: Vec<(Vec<P2>, Vec<P2>)> = Vec::new();
    let mut changed = vec![false; maps.len()];
    let mut gone: Vec<Vec<P2>> = Vec::new();
    for (i, m) in maps.iter_mut().enumerate() {
        for b in m.buildings.iter_mut() {
            if let Some(old) = roads.building(b, &mut st) {
                walls.push((old, b.pts.clone()));
                changed[i] = true;
            }
        }
        // Small footprints a street still runs through go (sheds surveyed onto the alley).
        let before = m.buildings.len();
        m.buildings.retain(|b| {
            if b.pts.len() < 3 || !roads.spans(b) {
                return true;
            }
            if signed_area(&b.pts).abs() < setback::SMALL {
                gone.push(b.pts.clone());
                return false;
            }
            st.spans += 1;
            true
        });
        st.removed += before - m.buildings.len();
        changed[i] |= before != m.buildings.len();
    }
    let kept: Vec<Vec<P2>> = if gone.is_empty() { Vec::new() } else { maps.iter().flat_map(|m| m.buildings.iter().map(|b| b.pts.clone())).collect() };
    let kept: Vec<&[P2]> = kept.iter().map(|v| v.as_slice()).collect();
    for (i, m) in maps.iter_mut().enumerate() {
        let n = setback::carry(&mut m.signs, &walls);
        st.signs += n;
        let d = setback::drop_signs(&mut m.signs, &gone, &kept);
        st.signs_removed += d;
        changed[i] |= n > 0 || d > 0;
    }
    (st, changed)
}

/// Footprints bigger than this (m²) that a street takes more than a sliver of are left as they
/// are and listed: a mall or a station hall over a road tunnel, not a survey mismatch.
const ROADCLEAR_HUGE: f32 = 5000.0;
/// The share of a huge footprint a cut has to leave for it to be made.
const ROADCLEAR_HUGE_LEFT: f32 = 0.6;

/// A second piece of a cut footprint thinner than about twice this (m) is a shaving, not a house.
const ROADCLEAR_THIN: f32 = 0.75;

/// Pieces of a cut footprint smaller than this (m²), or thinner than about 0.7 m on average, go.
const ROADCLEAR_MIN: f32 = 6.0;

/// A footprint less the bands it reaches into: None when it reaches none, Some(Err) when the cut
/// would leave it with a hole (left as it is), else the pieces left, largest first (none when
/// nothing big enough is). New walls along a band are street faces; the others keep theirs.
fn roadclear_carve(b: &Building, bands: &kta_core::roadclear::Bands) -> Option<Result<Vec<Building>, ()>> {
    use geo::{Area, BooleanOps, Coord, LineString, MultiPolygon, Polygon};
    if b.pts.len() < 3 {
        return None;
    }
    let (mut lo, mut hi) = ([f32::MAX; 2], [f32::MIN; 2]);
    for p in &b.pts {
        lo = [lo[0].min(p[0]), lo[1].min(p[1])];
        hi = [hi[0].max(p[0]), hi[1].max(p[1])];
    }
    let hit: Vec<usize> = bands.near(lo, hi).into_iter().map(|i| i as usize).filter(|&i| bands.reaches(&b.pts, i)).collect();
    if hit.is_empty() {
        return None;
    }
    let ring = |p: &[P2]| LineString::from(p.iter().map(|q| Coord { x: q[0] as f64, y: q[1] as f64 }).collect::<Vec<_>>());
    let mut cur = MultiPolygon::new(vec![Polygon::new(ring(&b.pts), vec![])]);
    for i in hit {
        let cap = Polygon::new(ring(&bands.capsule(i)), vec![]);
        cur = cur.difference(&cap);
    }
    let sign = signed_area(&b.pts).signum();
    let mut out = Vec::new();
    let mut parts = cur.0;
    parts.sort_by(|x, y| y.unsigned_area().partial_cmp(&x.unsigned_area()).unwrap());
    for poly in parts {
        // (a sliver of a hole is the overlay's rounding; a real one means a band inside the block)
        let hole = |l: &LineString<f64>| {
            let p: Vec<P2> = l.0.iter().map(|c| [c.x as f32, c.y as f32]).collect();
            signed_area(&p).abs()
        };
        if poly.interiors().iter().any(|l| hole(l) > 2.0) {
            return Some(Err(()));
        }
        let mut pts: Vec<P2> = poly.exterior().0.iter().map(|c| [c.x as f32, c.y as f32]).collect();
        if pts.len() > 1 && pts[0] == pts[pts.len() - 1] {
            pts.pop();
        }
        // (points closer than 2 cm: the tiles round to centimetres)
        pts.dedup_by(|a, b| (a[0] - b[0]).hypot(a[1] - b[1]) < 0.02);
        while pts.len() > 3 && (pts[0][0] - pts[pts.len() - 1][0]).hypot(pts[0][1] - pts[pts.len() - 1][1]) < 0.02 {
            pts.pop();
        }
        if pts.len() < 3 {
            continue;
        }
        if signed_area(&pts).signum() != sign {
            pts.reverse();
        }
        let area = signed_area(&pts).abs();
        let per: f32 = (0..pts.len()).map(|k| { let (p, q) = (pts[k], pts[(k + 1) % pts.len()]); (p[0] - q[0]).hypot(p[1] - q[1]) }).sum();
        if area < ROADCLEAR_MIN || area < per * if out.is_empty() { 0.35 } else { ROADCLEAR_THIN } {
            continue;
        }
        // Which wall each edge is: on an old one it keeps that wall's street face, along a band
        // it faces the street now.
        let n = pts.len();
        let street: Vec<bool> = (0..n)
            .map(|k| {
                let (p, q) = (pts[k], pts[(k + 1) % n]);
                let m = [(p[0] + q[0]) * 0.5, (p[1] + q[1]) * 0.5];
                let on_old = (0..b.pts.len()).find(|&j| {
                    let c = closest_on_segment(m, b.pts[j], b.pts[(j + 1) % b.pts.len()]).0;
                    (c[0] - m[0]).hypot(c[1] - m[1]) < 0.03
                });
                match on_old {
                    Some(j) => b.street.get(j).copied().unwrap_or(false),
                    None => bands.on_edge(m),
                }
            })
            .collect();
        out.push(Building { pts, street, ..b.clone() });
    }
    out.sort_by(|x, y| signed_area(&y.pts).abs().partial_cmp(&signed_area(&x.pts).abs()).unwrap());
    Some(Ok(out))
}

/// Cut every footprint back off the band cars drive along each street (`roadclear`), and move
/// light boxes and wall signs with it. `keep`: centres of footprints to leave alone (lifted onto
/// piers over a through road at load, or by a landmark model). Changed maps are flagged.
/// `extra`: more strips (from, to, half width) to clear, as `--patch-passages` finds them.
fn roadclear_maps(maps: &mut [&mut MapData], keep: &[P2], extra: &[(P2, P2, f32)]) -> (kta_core::roadclear::Stats, Vec<bool>) {
    use kta_core::roadclear;
    let mut bands = roadclear::Bands::new(maps.iter().flat_map(|m| m.roads.iter()));
    for &(a, b, c) in extra {
        bands.add(a, b, c);
    }
    let mut st = roadclear::Stats::default();
    let mut changed = vec![false; maps.len()];
    // outlines cut back (as they were), by 32 m cell, for the wall signs
    let cell = |x: f32, z: f32| ((x / 32.0).floor() as i32, (z / 32.0).floor() as i32);
    let mut cut_cells: HashMap<(i32, i32), Vec<usize>> = HashMap::new();
    let mut cut_old: Vec<Vec<P2>> = Vec::new();
    for (mi, m) in maps.iter_mut().enumerate() {
        let mut extra = Vec::new();
        let mut gone = Vec::new();
        for (bi, b) in m.buildings.iter_mut().enumerate() {
            let c = kta_core::geom::centroid(&b.pts);
            let area = signed_area(&b.pts).abs();
            if keep.iter().any(|k| (k[0] - c[0]).hypot(k[1] - c[1]) < 1.0) {
                continue;
            }
            let Some(res) = roadclear_carve(b, &bands) else { continue };
            let pieces = match res {
                Ok(p) if area <= ROADCLEAR_HUGE || p.iter().map(|q| signed_area(&q.pts).abs()).sum::<f32>() >= area * ROADCLEAR_HUGE_LEFT => p,
                _ => {
                    st.kept += 1;
                    eprintln!("  left as it is: {area:.0} m2 footprint at ({:.0}, {:.0}){}", c[0], c[1], if area > ROADCLEAR_HUGE { "" } else { " (the cut would leave a hole)" });
                    continue;
                }
            };
            for p in &b.pts {
                cut_cells.entry(cell(p[0], p[1])).or_default().push(cut_old.len());
            }
            cut_old.push(b.pts.clone());
            let left: f32 = pieces.iter().map(|p| signed_area(&p.pts).abs()).sum();
            st.area += (area - left).max(0.0) as f64;
            changed[mi] = true;
            let mut it = pieces.into_iter();
            match it.next() {
                Some(first) => {
                    st.cut += 1;
                    *b = first;
                    let rest: Vec<Building> = it.collect();
                    st.split += (!rest.is_empty()) as usize;
                    if !rest.is_empty() && std::env::var("ROADCLEAR_LIST").is_ok() {
                        let sizes: Vec<String> = std::iter::once(&*b).chain(rest.iter()).map(|p| format!("{:.0}", signed_area(&p.pts).abs())).collect();
                        eprintln!("  split {area:.0} m2 at ({:.1}, {:.1}) into {}", c[0], c[1], sizes.join(" + "));
                    }
                    extra.extend(rest);
                }
                None => {
                    st.removed += 1;
                    gone.push(bi);
                }
            }
        }
        for &bi in gone.iter().rev() {
            m.buildings.remove(bi);
        }
        m.buildings.extend(extra);
    }
    // Buildings by 16 m cell, for "is there a wall here" (a light box needs room off the band).
    let mut bgrid: HashMap<(i32, i32), Vec<(usize, usize)>> = HashMap::new();
    for (mi, m) in maps.iter().enumerate() {
        for (bi, b) in m.buildings.iter().enumerate() {
            let (mut lo, mut hi) = ([f32::MAX; 2], [f32::MIN; 2]);
            for p in &b.pts {
                lo = [lo[0].min(p[0]), lo[1].min(p[1])];
                hi = [hi[0].max(p[0]), hi[1].max(p[1])];
            }
            for cx in (lo[0] / 16.0).floor() as i32..=(hi[0] / 16.0).floor() as i32 {
                for cz in (lo[1] / 16.0).floor() as i32..=(hi[1] / 16.0).floor() as i32 {
                    bgrid.entry((cx, cz)).or_default().push((mi, bi));
                }
            }
        }
    }
    let outlines: Vec<Vec<Vec<P2>>> = maps.iter().map(|m| m.buildings.iter().map(|b| b.pts.clone()).collect()).collect();
    let walls = |p: P2, r: f32| {
        let k = ((p[0] / 16.0).floor() as i32, (p[1] / 16.0).floor() as i32);
        let mut hit = false;
        for dx in -1..=1 {
            for dz in -1..=1 {
                for &(mi, bi) in bgrid.get(&(k.0 + dx, k.1 + dz)).map(|v| v.as_slice()).unwrap_or(&[]) {
                    let f = &outlines[mi][bi];
                    if point_in_polygon(p, f) || (0..f.len()).any(|i| {
                        let c = closest_on_segment(p, f[i], f[(i + 1) % f.len()]).0;
                        (c[0] - p[0]).hypot(c[1] - p[1]) < r
                    }) {
                        hit = true;
                    }
                }
            }
        }
        hit
    };
    for (mi, m) in maps.iter_mut().enumerate() {
        let before = m.signs.len();
        let mut moved = 0;
        let mut boxes = 0;
        m.signs.retain_mut(|s| {
            if s.mount == 3 {
                return match bands.free_box(s, &walls) {
                    Ok(true) => {
                        boxes += 1;
                        true
                    }
                    Ok(false) => true,
                    Err(()) => false,
                };
            }
            // A sign on a wall that was cut back moves with the wall: as far out in front of the
            // new wall line as it stood in front of the old one.
            let p = [s.x, s.z];
            let (k0, k1) = (cell(p[0] - 1.2, p[1] - 1.2), cell(p[0] + 1.2, p[1] + 1.2));
            let mut best: Option<f32> = None;
            for cx in k0.0..=k1.0 {
                for cz in k0.1..=k1.1 {
                    for &oi in cut_cells.get(&(cx, cz)).map(|v| v.as_slice()).unwrap_or(&[]) {
                        let f = &cut_old[oi];
                        let d = (0..f.len()).map(|i| { let c = closest_on_segment(p, f[i], f[(i + 1) % f.len()]).0; (c[0] - p[0]).hypot(c[1] - p[1]) }).fold(f32::MAX, f32::min);
                        let front = if point_in_polygon(p, f) { -0.02 } else { d.min(0.9) };
                        if d < 1.2 || front < 0.0 {
                            best = Some(best.map_or(front, |b: f32| b.min(front)));
                        }
                    }
                }
            }
            if let Some(front) = best {
                if bands.free_sign(s, front) {
                    moved += 1;
                }
            }
            true
        });
        let dropped = before - m.signs.len();
        st.boxes += m.signs.iter().filter(|s| s.mount == 3).count() + dropped;
        st.boxes_moved += boxes;
        st.boxes_dropped += dropped;
        st.signs_moved += moved;
        changed[mi] |= boxes > 0 || dropped > 0 || moved > 0;
    }
    (st, changed)
}

/// `kta-datatool --patch-roadclear <tiles_dir> <region> [--dry]`: cuts the footprints of built
/// tiles back off the carriageways (splitting those a street runs through), moves light boxes off
/// them, and rewrites the tiles that changed. Footprints lifted onto piers at load
/// (`overroad::find`) and those by a landmark (`<region>.landmarks.json`, 60 m) stay.
/// `--patch-passages` (passages.rs) goes after it: it cuts those left here and the service roads.
fn patch_roadclear(args: &[String]) {
    let (dir, region) = (std::path::Path::new(&args[2]), args[3].as_str());
    let dry = args.iter().any(|a| a == "--dry");
    let man_path = dir.parent().unwrap().join(format!("{region}.tiles.json"));
    let man_txt = std::fs::read_to_string(&man_path).expect("tiles manifest");
    let man: serde_json::Value = serde_json::from_str(&man_txt).unwrap();
    let t = man["tile"].as_f64().unwrap() as f32;
    let mut tiles: Vec<((i32, i32), String, MapData)> = Vec::new();
    for e in man["tiles"].as_array().unwrap() {
        let f = e["file"].as_str().unwrap().to_string();
        let bytes = std::fs::read(dir.parent().unwrap().join(&f)).unwrap();
        let m = data::parse(&bytes).unwrap();
        let ij = (e["ix"].as_i64().unwrap() as i32, e["iz"].as_i64().unwrap() as i32);
        let off = [(ij.0 as f32 + 0.5) * t, (ij.1 as f32 + 0.5) * t];
        assert!(data::write_tile(&m, off) == bytes, "{f} does not read back byte for byte");
        tiles.push((ij, f, m));
    }
    // What stays: footprints lifted over a through road, and those by a landmark model.
    let mut merged = MapData::default();
    for (_, _, m) in &tiles {
        merged.merge(m.clone());
    }
    let mut keep: Vec<P2> = kta_core::overroad::find(&merged).iter().map(|&(bi, _, _)| kta_core::geom::centroid(&merged.buildings[bi].pts)).collect();
    let lm_path = dir.parent().unwrap().join(format!("{region}.landmarks.json"));
    let marks: Vec<P2> = std::fs::read_to_string(&lm_path)
        .ok()
        .and_then(|s| serde_json::from_str::<serde_json::Value>(&s).ok())
        .and_then(|v| v["landmarks"].as_array().cloned())
        .unwrap_or_default()
        .iter()
        .filter_map(|l| Some([l["x"].as_f64()? as f32, l["z"].as_f64()? as f32]))
        .collect();
    for b in &merged.buildings {
        if b.pts.len() >= 3 {
            let c = kta_core::geom::centroid(&b.pts);
            if marks.iter().any(|m| (m[0] - c[0]).hypot(m[1] - c[1]) < 60.0) {
                keep.push(c);
            }
        }
    }
    let total: usize = tiles.iter().map(|t| t.2.buildings.len()).sum();
    let (st, changed) = {
        let mut maps: Vec<&mut MapData> = tiles.iter_mut().map(|t| &mut t.2).collect();
        let (mut st, mut changed) = roadclear_maps(&mut maps, &keep, &[]);
        // A second pass for what the first left reaching into a band next to the one it was cut
        // off (and boxes moved from one band into another's).
        let (s2, c2) = roadclear_maps(&mut maps, &keep, &[]);
        st.cut += s2.cut;
        st.split += s2.split;
        st.removed += s2.removed;
        st.area += s2.area;
        st.boxes_moved += s2.boxes_moved;
        st.boxes_dropped += s2.boxes_dropped;
        st.signs_moved += s2.signs_moved;
        for (c, d) in changed.iter_mut().zip(c2) {
            *c |= d;
        }
        (st, changed)
    };
    eprintln!(
        "{} of {total} footprints cut back off the streets ({} split where a street runs through, {:.0} m2 given to the streets), {} taken out (nothing big enough left), {} left alone (lifted, by a landmark or huge); of {} light boxes {} moved off the lanes, {} dropped (no room); {} wall signs moved with their walls",
        st.cut, st.split, st.area, st.removed, st.kept, st.boxes, st.boxes_moved, st.boxes_dropped, st.signs_moved
    );
    if dry {
        return;
    }
    let mut man_out = man_txt.clone();
    // (a box the first pass moves and the second moves back leaves its tile as it was)
    let mut wrote = 0;
    for (ti, ((ix, iz), f, m)) in tiles.iter().enumerate() {
        if !changed[ti] {
            continue;
        }
        let off = [(*ix as f32 + 0.5) * t, (*iz as f32 + 0.5) * t];
        let (b, path) = (data::write_tile(m, off), dir.parent().unwrap().join(f));
        if std::fs::read(&path).unwrap() != b {
            std::fs::write(&path, &b).unwrap();
            wrote += 1;
        }
    }
    // Every entry's byte count from the file as it now is (a merge can bring a manifest whose
    // counts are another branch's).
    for (_, f, _) in &tiles {
        let len = std::fs::metadata(dir.parent().unwrap().join(f)).unwrap().len();
        let key = format!("\"file\":\"{f}\",\"bytes\":");
        let at = man_out.find(&key).unwrap_or_else(|| panic!("manifest entry for {f}")) + key.len();
        let end = at + man_out[at..].find(|c: char| !c.is_ascii_digit()).unwrap();
        man_out.replace_range(at..end, &len.to_string());
    }
    std::fs::write(&man_path, man_out).unwrap();
    eprintln!("wrote {wrote} tiles");
}

/// --patch-railland <tiles dir> <region> <terrain.bin>: takes the metro's viaducts out of the
/// shipped height field and levels the ground of the elevated stations (kta_core::raillevel
/// settle_land). Run after tools/world/terrain_geo.py has made the field anew.
fn patch_railland(args: &[String]) {
    let mut names: Vec<_> = std::fs::read_dir(&args[2]).unwrap().map(|e| e.unwrap().path()).filter(|p| p.file_name().unwrap().to_string_lossy().starts_with(&format!("{}_", args[3]))).collect();
    names.sort();
    let mut m = MapData::default();
    for p in &names {
        m.merge(data::parse(&std::fs::read(p).unwrap()).unwrap());
    }
    let mut bytes = std::fs::read(&args[4]).unwrap();
    let mut land = kta_core::terrain::Terrain::from_bin(&bytes).expect("a terrain.bin");
    let unit = f32::from_le_bytes(bytes[28..32].try_into().unwrap());
    let (n, down, up) = kta_core::raillevel::settle_land(&m, &mut land);
    for (k, t) in land.t.iter().enumerate() {
        bytes[36 + k * 2..38 + k * 2].copy_from_slice(&((t / unit).round() as u16).to_le_bytes());
    }
    std::fs::write(&args[4], &bytes).unwrap();
    eprintln!("{n} of {} points changed, {down:.2} to {up:+.2} m", land.t.len());
}

/// `kta-datatool --patch-setback <tiles_dir> <region> [--dry]`: pulls the footprints of built
/// tiles back off the carriageways and rewrites the tiles that changed (every other table is
/// written back as read). `--dry` only reports.
fn patch_setback(args: &[String]) {
    let (dir, region) = (std::path::Path::new(&args[2]), args[3].as_str());
    let dry = args.iter().any(|a| a == "--dry");
    let man_path = dir.parent().unwrap().join(format!("{region}.tiles.json"));
    let man_txt = std::fs::read_to_string(&man_path).expect("tiles manifest");
    let man: serde_json::Value = serde_json::from_str(&man_txt).unwrap();
    let t = man["tile"].as_f64().unwrap() as f32;
    let mut tiles: Vec<((i32, i32), String, MapData)> = Vec::new();
    for e in man["tiles"].as_array().unwrap() {
        let f = e["file"].as_str().unwrap().to_string();
        let bytes = std::fs::read(dir.parent().unwrap().join(&f)).unwrap();
        let m = data::parse(&bytes).unwrap();
        let ij = (e["ix"].as_i64().unwrap() as i32, e["iz"].as_i64().unwrap() as i32);
        let off = [(ij.0 as f32 + 0.5) * t, (ij.1 as f32 + 0.5) * t];
        assert!(data::write_tile(&m, off) == bytes, "{f} does not read back byte for byte");
        tiles.push((ij, f, m));
    }
    let total: usize = tiles.iter().map(|t| t.2.buildings.len()).sum();
    let (st, changed) = {
        let mut maps: Vec<&mut MapData> = tiles.iter_mut().map(|t| &mut t.2).collect();
        setback_maps(&mut maps)
    };
    eprintln!("{} of {total} footprints pulled back ({} corners), {} left as they were (would collapse), {} signs moved with their walls; {} small footprints a street ran through removed with {} signs, {} larger ones still span a street", st.moved, st.corners, st.collapsed, st.signs, st.removed, st.signs_removed, st.spans);
    if dry {
        return;
    }
    let mut man_out = man_txt.clone();
    for (ti, ((ix, iz), f, m)) in tiles.iter().enumerate() {
        if !changed[ti] {
            continue;
        }
        let off = [(*ix as f32 + 0.5) * t, (*iz as f32 + 0.5) * t];
        let b = data::write_tile(m, off);
        let old = std::fs::metadata(dir.parent().unwrap().join(f)).unwrap().len();
        let key = format!("\"file\":\"{f}\",\"bytes\":{old}}}");
        assert!(man_out.contains(&key), "manifest entry for {f}");
        man_out = man_out.replace(&key, &format!("\"file\":\"{f}\",\"bytes\":{}}}", b.len()));
        std::fs::write(dir.parent().unwrap().join(f), &b).unwrap();
    }
    std::fs::write(&man_path, man_out).unwrap();
    eprintln!("wrote {} tiles", changed.iter().filter(|c| **c).count());
}

struct Proj {
    lat0: f64,
    lon0: f64,
    kx: f64,
    kz: f64,
}

impl Proj {
    fn new(lat0: f64, lon0: f64) -> Proj {
        Proj { lat0, lon0, kx: 111_320.0 * lat0.to_radians().cos(), kz: 110_574.0 }
    }
    fn p(&self, lat: f64, lon: f64) -> P2 {
        [((lon - self.lon0) * self.kx) as f32, (-(lat - self.lat0) * self.kz) as f32]
    }
}

const LIMIT: f32 = 1400.0;

/// A public facility from OSM: a point (in some building) or its grounds.
struct Place {
    kind: &'static str,
    name: String,
    p: P2,
    poly: Vec<P2>,
}

/// What lies in a school's or campus's grounds (OSM areas inside its outline): pitches with their
/// sport and surface, bleachers, lawns and woods, car parks, playgrounds.
struct GroundFeat {
    kind: &'static str,
    sport: String,
    surface: String,
    pts: Vec<P2>,
}

fn ground_kind(t: &HashMap<&str, &str>) -> Option<&'static str> {
    if t.get("layer").and_then(|v| v.parse::<i32>().ok()).map_or(false, |l| l < 0) || t.contains_key("building") {
        return None;
    }
    match (t.get("leisure").copied(), t.get("landuse").copied(), t.get("natural").copied(), t.get("amenity").copied()) {
        (Some("pitch"), _, _, _) => Some("pitch"),
        (Some("track"), _, _, _) => Some("track"),
        (Some("bleachers"), _, _, _) => Some("stand"),
        (Some("playground"), _, _, _) => Some("play"),
        (Some("park" | "garden"), _, _, _) | (_, Some("grass" | "forest" | "village_green"), _, _) | (_, _, Some("wood" | "scrub" | "grassland"), _) => Some("green"),
        (_, _, _, Some("parking")) if t.get("parking").map_or(true, |v| *v == "surface") => Some("parking"),
        _ => None,
    }
}

fn facility_kind(t: &HashMap<&str, &str>) -> Option<&'static str> {
    match t.get("amenity").copied() {
        Some("police") => Some("police"),
        Some("fire_station") => Some("fire"),
        Some("hospital") => Some("hospital"),
        Some("school") => Some("school"),
        Some("university") => Some("university"),
        _ => None,
    }
}

/// The areas of the one world ("seoul"), in a single frame (origin: the first centre): id,
/// centre (lat, lon), the 구 it stands for. The first SQUARE_AREAS are built LIMIT out from their
/// centre and their squares overlap; the rest of the world is the 구 outlines of
/// tools/world/extent.json (KTA_EXTENT), each area being the part of its 구 nearest its centre.
/// Centres: the neighbourhood's main station or 행정동 cluster (docs/implementation-plan.md 3.4.4).
const AREAS: &[(&str, f64, f64, &str)] = &[
    ("hongdae", 37.5572933, 126.9254895, "마포구"),
    ("sinchon", 37.5585, 126.95075, "마포구"),
    ("junggu", 37.5644035, 126.9759626, "중구"),
    ("yeouido", 37.5250, 126.9260, "영등포구"),
    ("yeongdeungpo", 37.5170, 126.9070, "영등포구"),
    ("mullae", 37.5270, 126.8940, "영등포구"),
    ("singil", 37.5060, 126.9180, "영등포구"),
    ("daerim", 37.4935, 126.8960, "영등포구"),
    ("yongsan", 37.5300, 126.9650, "용산구"),
    ("itaewon", 37.5345, 126.9946, "용산구"),
    ("huam", 37.5455, 126.9700, "용산구"),
    ("ichon", 37.5205, 126.9770, "용산구"),
    ("susaek", 37.5820, 126.9010, "은평구"),
    ("eungam", 37.5960, 126.9150, "은평구"),
    ("nokbeon", 37.6050, 126.9330, "은평구"),
    ("yeonsinnae", 37.6190, 126.9180, "은평구"),
    ("jingwan", 37.6380, 126.9190, "은평구"),
    // the south-east (docs/notes/southeast.md), built by itself and joined by examples/mapjoin.rs
    ("banpo", 37.5065, 127.0030, "서초구"),
    ("seocho", 37.4925, 127.0130, "서초구"),
    ("sinsa", 37.5200, 127.0230, "강남구"),
    ("cheongdam", 37.5220, 127.0470, "강남구"),
    ("gangnam", 37.5000, 127.0310, "강남구"),
    ("samseong", 37.5080, 127.0600, "강남구"),
    ("jamsil", 37.5110, 127.0830, "송파구"),
    ("seokchon", 37.5090, 127.1060, "송파구"),
];
const SQUARE_AREAS: usize = 3;

/// The world beyond the area squares on a 20 m raster: 0 outside, 1 within the buffer around a
/// 구 outline, 2 + k inside the outline of the k-th 구 in `gus`.
struct Extent {
    x0: f32,
    z0: f32,
    nx: usize,
    nz: usize,
    cells: Vec<u8>,
    gus: Vec<String>,
}
const EXTENT_STEP: f32 = 20.0;

impl Extent {
    fn at(&self, p: P2) -> u8 {
        let (i, j) = (((p[0] - self.x0) / EXTENT_STEP).floor(), ((p[1] - self.z0) / EXTENT_STEP).floor());
        if i < 0.0 || j < 0.0 || i as usize >= self.nx || j as usize >= self.nz {
            return 0;
        }
        self.cells[j as usize * self.nx + i as usize]
    }
    fn load(path: &str, pr: &Proj) -> Option<Extent> {
        let j: serde_json::Value = serde_json::from_str(&std::fs::read_to_string(path).ok()?).ok()?;
        let buf = j["buffer"].as_f64().unwrap_or(150.0) as f32;
        let mut gus: Vec<String> = Vec::new();
        let mut polys: Vec<(Vec<P2>, u8)> = Vec::new();
        for p in j["polys"].as_array()? {
            let ring: Vec<P2> = p["ring"].as_array()?.iter().map(|q| pr.p(q[0].as_f64().unwrap(), q[1].as_f64().unwrap())).collect();
            let gu = p["gu"].as_str().unwrap_or("");
            // Only a 구 with areas of its own decides the area; a link strip only adds ground.
            let k = if AREAS.iter().any(|a| a.3 == gu) {
                let k = gus.iter().position(|g| g == gu).unwrap_or_else(|| {
                    gus.push(gu.to_string());
                    gus.len() - 1
                });
                2 + k as u8
            } else {
                1
            };
            polys.push((ring, k));
        }
        let (mut lo, mut hi) = ([f32::MAX; 2], [f32::MIN; 2]);
        for (r, _) in &polys {
            for q in r {
                lo = [lo[0].min(q[0]), lo[1].min(q[1])];
                hi = [hi[0].max(q[0]), hi[1].max(q[1])];
            }
        }
        let (x0, z0) = (lo[0] - buf - EXTENT_STEP, lo[1] - buf - EXTENT_STEP);
        let nx = ((hi[0] + buf + EXTENT_STEP - x0) / EXTENT_STEP).ceil() as usize;
        let nz = ((hi[1] + buf + EXTENT_STEP - z0) / EXTENT_STEP).ceil() as usize;
        let mut cells = vec![0u8; nx * nz];
        for (ring, k) in &polys {
            let (mut a, mut b) = ([f32::MAX; 2], [f32::MIN; 2]);
            for q in ring {
                a = [a[0].min(q[0]), a[1].min(q[1])];
                b = [b[0].max(q[0]), b[1].max(q[1])];
            }
            let (i0, i1) = (((a[0] - buf - x0) / EXTENT_STEP) as usize, (((b[0] + buf - x0) / EXTENT_STEP) as usize + 1).min(nx));
            let (j0, j1) = (((a[1] - buf - z0) / EXTENT_STEP) as usize, (((b[1] + buf - z0) / EXTENT_STEP) as usize + 1).min(nz));
            for jz in j0..j1 {
                for ix in i0..i1 {
                    let c = &mut cells[jz * nx + ix];
                    if *c >= 2 {
                        continue;
                    }
                    let p = [x0 + (ix as f32 + 0.5) * EXTENT_STEP, z0 + (jz as f32 + 0.5) * EXTENT_STEP];
                    if kta_core::geom::point_in_polygon(p, ring) {
                        *c = *k;
                    } else if *c == 0 {
                        let n = ring.len();
                        let near = (0..n).any(|e| {
                            let (q, _) = kta_core::geom::closest_on_segment(p, ring[e], ring[(e + 1) % n]);
                            kta_core::geom::dist2(p, q) < buf * buf
                        });
                        if near {
                            *c = 1;
                        }
                    }
                }
            }
        }
        Some(Extent { x0, z0, nx, nz, cells, gus })
    }
}

thread_local! {
    /// Area centres in map metres (a single region: itself at the origin), their 구, and whether
    /// the area is built as a square around its centre.
    static CENTRES: std::cell::RefCell<Vec<(&'static str, P2, &'static str, bool)>> = std::cell::RefCell::new(vec![("hongdae", [0.0, 0.0], "마포구", true)]);
    static EXTENT: std::cell::RefCell<Option<Extent>> = std::cell::RefCell::new(None);
    /// Area whose signs are being made, and the area of every label made so far.
    static CUR_AREA: std::cell::Cell<u8> = std::cell::Cell::new(0);
    static LABEL_AREA: std::cell::RefCell<Vec<u8>> = std::cell::RefCell::new(Vec::new());
}

fn in_square(p: P2) -> bool {
    CENTRES.with(|c| c.borrow().iter().any(|(_, q, _, sq)| *sq && (p[0] - q[0]).abs() < LIMIT && (p[1] - q[1]).abs() < LIMIT))
}

fn inside(p: P2) -> bool {
    in_square(p) || EXTENT.with(|e| e.borrow().as_ref().map_or(false, |e| e.at(p) > 0))
}

/// Index of the area a point belongs to. Inside the outline of a 구 that has areas: the nearest
/// (square distance) of that 구's areas; else inside an area square: the nearest square area;
/// else the nearest area. web/src/world/areas.ts (areaAt) applies the same rule.
fn area_ix(p: P2) -> usize {
    let gu: Option<String> = EXTENT.with(|e| {
        e.borrow().as_ref().and_then(|e| {
            let k = e.at(p);
            (k >= 2).then(|| e.gus[(k - 2) as usize].clone())
        })
    });
    let sq = in_square(p);
    CENTRES.with(|c| {
        let c = c.borrow();
        let d = |q: &P2| (p[0] - q[0]).abs().max((p[1] - q[1]).abs());
        let best = |ok: &dyn Fn(usize) -> bool| (0..c.len()).filter(|&i| ok(i)).min_by(|a, b| d(&c[*a].1).total_cmp(&d(&c[*b].1)));
        gu.as_deref()
            .and_then(|g| best(&|i| c[i].2 == g))
            .or_else(|| if sq { best(&|i| c[i].3) } else { None })
            .or_else(|| best(&|_| true))
            .unwrap_or(0)
    })
}

fn area_of(p: P2) -> &'static str {
    CENTRES.with(|c| c.borrow()[area_ix(p)].0)
}

fn set_area(p: P2) {
    CUR_AREA.with(|c| c.set(area_ix(p) as u8));
}

/// One sign-image request per placed sign. The sign generator (tools/signgen)
/// turns these into finished artwork: fictional shop names, fonts, layout.
struct Label {
    kind: &'static str,
    cat: String,
    brand: String,
    fg: &'static str,
    bg: &'static str,
    w: f32,
    h: f32,
    seed: u64,
    floor: u32,
    tenants: Vec<&'static str>,
}

fn push_label(labels: &mut Vec<Label>, l: Label) -> u16 {
    labels.push(l);
    LABEL_AREA.with(|a| a.borrow_mut().push(CUR_AREA.with(|c| c.get())));
    (labels.len() - 1) as u16
}

const GENERIC_PALETTE: [(&str, &str); 8] = [
    ("#C8102E", "#FFE14D"),
    ("#1D4E9E", "#FFFFFF"),
    ("#FFD400", "#C8102E"),
    ("#0B7A3E", "#FFFFFF"),
    ("#111111", "#FFD400"),
    ("#FFFFFF", "#C8102E"),
    ("#5B2C83", "#FFFFFF"),
    ("#E8650A", "#FFFFFF"),
];

/// Returns (text, fg, bg, is_brand) for a POI, or None if it gets no sign.
fn classify(t: &Tags, id: u64) -> Option<(String, &'static str, &'static str, bool)> {
    let name = t.get("name").copied().unwrap_or("");
    let brand = t.get("brand").or(t.get("brand:ko")).copied().unwrap_or("");
    let en = t.get("name:en").copied().unwrap_or("");
    let all = format!("{} | {} | {}", name, brand, en);
    let has = |s: &str| all.contains(s);
    let word_cu = name == "CU" || brand == "CU" || name.starts_with("CU ") || has("씨유");

    let b = |txt: &str, fg: &'static str, bg: &'static str| Some((txt.to_string(), fg, bg, true));
    // Parody brands (design kept, name changed). Order matters.
    if has("GS25") {
        return b("GG24", "#FFFFFF", "#00A0E2");
    }
    if word_cu {
        return b("CUZ", "#FFFFFF", "#652F8D");
    }
    if has("세븐일레븐") || has("7-Eleven") || has("7-ELEVEN") || has("7-eleven") {
        return b("식스텐", "#FFFFFF", "#F47920");
    }
    if has("스타벅스") || has("Starbucks") {
        return b("스타덕스", "#FFFFFF", "#00704A");
    }
    if has("메가박스") || has("MEGABOX") || has("Megabox") {
        return b("기가박스", "#FFFFFF", "#351F66");
    }
    if has("메가MGC") || has("메가커피") || has("MEGA MGC") || has("MGC") {
        return b("기가커피", "#3A2416", "#FFD400");
    }
    if has("빽다방") {
        return b("빡다방", "#1B3A8F", "#FFE600");
    }
    if has("올리브영") || has("Olive Young") || has("OLIVE YOUNG") {
        return b("올리브올드", "#FFFFFF", "#8DC63F");
    }
    if has("다이소") || has("Daiso") || has("DAISO") {
        return b("다사소", "#FFFFFF", "#E60012");
    }
    if has("롯데리아") || has("Lotteria") {
        return b("라떼리아", "#FFFFFF", "#DA291C");
    }
    // Fast food (parody names verified in brand-bible.md).
    let fast_food = t.get("amenity") == Some(&"fast_food") || t.get("amenity") == Some(&"restaurant");
    if has("맥도날드") || has("McDonald") {
        return b("맥로날드", "#FFFFFF", "#27272A");
    }
    if has("버거킹") || has("Burger King") || has("BURGER KING") {
        return b("버거퀸", "#D62300", "#502314");
    }
    if has("맘스터치") || has("Mom's Touch") {
        return b("맘스펀치", "#FFFFFF", "#D7141A");
    }
    if has("노브랜드") || has("No brand Burger") || has("No Brand Burger") || has("NO BRAND") {
        return b("노네임 버거", "#111111", "#FFD400");
    }
    if has("KFC") {
        return b("KFZ", "#FFFFFF", "#C8102E");
    }
    if fast_food && (name == "Subway" || name.contains("써브웨이") || brand == "Subway") {
        return b("써브와이", "#FFFFFF", "#00873C");
    }
    if has("쉐이크쉑") || has("Shake Shack") {
        return b("쉐이크쇼크", "#FFFFFF", "#202124");
    }
    if has("롯데시네마") {
        return b("라떼시네마", "#FFFFFF", "#ED1C24");
    }
    if has("롯데") {
        let txt = name.replace("롯데", "라떼");
        return b(if txt.is_empty() { "라떼" } else { &txt }, "#FFFFFF", "#DA291C");
    }
    if has("신세계") {
        let txt = name.replace("신세계", "신세기");
        return b(if txt.is_empty() { "신세기" } else { &txt }, "#FFFFFF", "#333333");
    }
    if has("무신사") || has("MUSINSA") {
        return b(if has("스탠다드") || has("STANDARD") { "뭐신사 스탠다드" } else { "뭐신사" }, "#FFFFFF", "#000000");
    }
    if has("엽기떡볶이") {
        return b("기겁떡볶이", "#FFFFFF", "#C8102E");
    }
    if has("CGV") {
        return b("CZV", "#FFFFFF", "#E71A0F");
    }
    if has("인생네컷") {
        return b("인생여덟컷", "#FFFFFF", "#111111");
    }
    if has("우리은행") || has("Woori") {
        return b("너희은행", "#FFFFFF", "#0067AC");
    }
    if has("SK텔레콤") || has("T world") || has("티월드") || has("SKT") {
        return b("SQ텔레콤", "#FFFFFF", "#EA002C");
    }
    if has("LG U+") || has("LGU+") || has("유플러스") {
        return b("LZ U-", "#FFFFFF", "#E6007E");
    }
    if brand == "KT" || name.starts_with("KT ") || has("KT플라자") {
        return b("QT", "#FF3B30", "#1A1A1A");
    }
    // 삼성(심송) appears on billboards only: a conglomerate-named shop front on
    // a Hongdae street reads wrong, so electronics stores fall through to the
    // generic phone/electronics category below.
    if has("따릉이") || has("Ttareungyi") {
        return b("또롱이", "#FFFFFF", "#3BAA34");
    }

    // Generic category signs (no real small-business names).
    let amenity = t.get("amenity").copied().unwrap_or("");
    let shop = t.get("shop").copied().unwrap_or("");
    let tourism = t.get("tourism").copied().unwrap_or("");
    let cuisine = t.get("cuisine").copied().unwrap_or("");
    let h = hash(id);
    let pick = |v: &[&str]| v[(h % v.len() as u64) as usize].to_string();
    let txt: Option<String> = if let Some(c) = t.get("kta:cat") {
        Some(c.to_string())
    } else if has("노래") || amenity == "karaoke_box" {
        Some(if has("코인") { "coinkaraoke".into() } else { "karaoke".into() })
    } else if has("PC") || has("피시") || amenity == "internet_cafe" {
        Some("pc".into())
    } else if has("버거") || has("Burger") || has("맥도날드") || has("KFC") || has("맘스터치") || cuisine.contains("burger") {
        Some("burger".into())
    } else if has("파리바게") || has("뚜레쥬르") || shop == "bakery" {
        Some("bakery".into())
    } else if has("은행") || amenity == "bank" {
        Some("bank".into())
    } else {
        match (amenity, shop, tourism) {
            ("cafe", _, _) => Some(pick(&["cafe", "cafe", "dessert", "cafe"])),
            ("restaurant", _, _) => Some(match cuisine {
                c if c.contains("korean") => pick(&["korean", "baekban", "gukbap"]),
                c if c.contains("chicken") => "chicken".into(),
                c if c.contains("sushi") => "sushi".into(),
                c if c.contains("ramen") => "ramen".into(),
                c if c.contains("japanese") => pick(&["japanese", "ramen", "izakaya", "sushi"]),
                _ if has("마라") || has("양꼬치") => "mala".into(),
                c if c.contains("chinese") => "chinese".into(),
                c if c.contains("vietnam") => "vietnamese".into(),
                c if c.contains("thai") => "thai".into(),
                c if c.contains("indian") => "indian".into(),
                c if c.contains("mexican") => "mexican".into(),
                c if c.contains("pizza") => "pizza".into(),
                c if c.contains("italian") => "italian".into(),
                c if c.contains("barbecue") || c.contains("bbq") => "bbq".into(),
                c if c.contains("western") || c.contains("steak") => "western".into(),
                _ => pick(&["restaurant", "restaurant", "restaurant", "snack"]),
            }),
            ("fast_food", _, _) => Some(pick(&["snack", "snack", "tteokbokki"])),
            ("bar", _, _) | ("pub", _, _) => Some(pick(&["bar", "bar", "hof", "bar", "pocha"])),
            ("nightclub", _, _) => Some("club".into()),
            ("pharmacy", _, _) => Some("pharmacy".into()),
            ("clinic", _, _) | ("doctors", _, _) => Some("clinic".into()),
            ("dentist", _, _) => Some("dentist".into()),
            ("hospital", _, _) => Some("clinic".into()),
            ("place_of_worship", _, _) if t.get("religion") == Some(&"christian") => Some("church".into()),
            ("ice_cream", _, _) => Some("icecream".into()),
            (_, "convenience", _) => Some("mart".into()),
            (_, "clothes", _) | (_, "boutique", _) | (_, "fashion", _) => Some(pick(&["clothes", "vintage", "clothes"])),
            (_, "shoes", _) => Some("shoes".into()),
            (_, "cosmetics", _) | (_, "beauty", _) => Some(pick(&["cosmetics", "nail"])),
            (_, "hairdresser", _) => Some("hair".into()),
            (_, "mobile_phone", _) | (_, "electronics", _) => Some("phone".into()),
            (_, "optician", _) => Some("optician".into()),
            (_, "books", _) => Some("books".into()),
            (_, "supermarket", _) => Some("mart".into()),
            (_, "gift", _) | (_, "variety_store", _) => Some("gift".into()),
            (_, "tattoo", _) => Some("tattoo".into()),
            (_, "massage", _) => Some("massage".into()),
            (_, "laundry", _) | (_, "dry_cleaning", _) => Some("laundry".into()),
            (_, "stationery", _) => Some("stationery".into()),
            (_, "musical_instrument", _) | (_, "music", _) => Some("music".into()),
            (_, "alcohol", _) => Some("liquor".into()),
            (_, "photo", _) => Some("photo".into()),
            (_, _, "hostel") | (_, _, "guest_house") => Some("guesthouse".into()),
            (_, _, "hotel") => Some("hotel".into()),
            _ => None,
        }
    };
    let txt = txt?;
    let (bg, fg) = GENERIC_PALETTE[(hash(id ^ 0x9e37) % GENERIC_PALETTE.len() as u64) as usize];
    Some((txt, fg, bg, false))
}

/// Clamp that tolerates lo > hi (returns the midpoint).
fn sclamp(v: f32, lo: f32, hi: f32) -> f32 {
    if lo > hi { (lo + hi) * 0.5 } else { v.clamp(lo, hi) }
}

fn char_units(s: &str) -> f32 {
    s.chars().map(|c| if c.is_ascii() { if c == ' ' { 0.35 } else { 0.62 } } else { 1.0 }).sum()
}

/// Trades that mark Hongdae out from other districts, read from a store-register row
/// (소상공인시장진흥공단 상가(상권)정보: kind `cat3` and shop name). The register has no kind for
/// most of them (live clubs are "주점", guesthouses "펜션", art-entrance academies "미술학원",
/// 화방 "문구/회화용품"), so the name decides where the kind alone cannot.
/// A landmark modelled by hand (tools/asset-pipeline/blender/landmarks.py): where the real one
/// stands (centroid of its OSM outline), the compass bearing its front faces, and the box (model
/// metres: x0, y0, x1, y1, front at -y) inside which generated buildings are dropped.
struct Landmark {
    region: &'static str,
    id: &'static str,
    name: &'static str,
    lat: f64,
    lon: f64,
    bearing: f32,
    clear: [f32; 4],
}
const LANDMARKS: &[Landmark] = &[
    Landmark { region: "junggu", id: "sungnyemun", name: "숭례문", lat: 37.559972, lon: 126.975376, bearing: 222.0, clear: [-34.0, -12.0, 34.0, 12.0] },
    Landmark { region: "junggu", id: "cityhall_old", name: "서울도서관", lat: 37.566337, lon: 126.977815, bearing: 180.0, clear: [-37.0, -25.0, 47.0, 25.0] },
    Landmark { region: "junggu", id: "cityhall_new", name: "서울특별시청", lat: 37.566632, lon: 126.978206, bearing: 180.0, clear: [-36.0, -19.0, 74.0, 33.0] },
    Landmark { region: "junggu", id: "station_old", name: "옛 서울역", lat: 37.555915, lon: 126.971632, bearing: 90.0, clear: [-62.0, -13.0, 78.0, 18.0] },
    Landmark { region: "junggu", id: "bok", name: "화폐박물관", lat: 37.561997, lon: 126.980608, bearing: 142.6, clear: [-32.0, -26.0, 38.0, 32.0] },
    Landmark { region: "junggu", id: "cathedral", name: "명동성당", lat: 37.563177, lon: 126.987392, bearing: 331.0, clear: [-18.0, -43.0, 16.0, 18.0] },
    Landmark { region: "junggu", id: "daehanmun", name: "대한문", lat: 37.56504, lon: 126.976551, bearing: 105.0, clear: [-12.0, -8.0, 12.0, 8.0] },
    Landmark { region: "seoul", id: "gwanghwamun", name: "광화문", lat: 37.575927, lon: 126.976817, bearing: 181.5, clear: [-26.0, -54.0, 26.0, 8.0] },
    Landmark { region: "seoul", id: "geunjeongjeon", name: "근정전", lat: 37.578544, lon: 126.976991, bearing: 182.3, clear: [-28.0, -38.0, 28.0, 21.0] },
    Landmark { region: "seoul", id: "geunjeongmun", name: "근정문", lat: 37.577728, lon: 126.976945, bearing: 182.3, clear: [-12.0, -9.0, 12.0, 9.0] },
    Landmark { region: "seoul", id: "heungnyemun", name: "흥례문", lat: 37.576953, lon: 126.976904, bearing: 182.0, clear: [-12.0, -9.0, 12.0, 9.0] },
    Landmark { region: "seoul", id: "geonchunmun", name: "건춘문", lat: 37.578135, lon: 126.979344, bearing: 93.3, clear: [-11.0, -5.0, 11.0, 5.0] },
    Landmark { region: "seoul", id: "yeongchumun", name: "영추문", lat: 37.578759, lon: 126.974046, bearing: 265.6, clear: [-11.0, -5.0, 11.0, 5.0] },
    Landmark { region: "seoul", id: "sinmumun", name: "신무문", lat: 37.583537, lon: 126.975520, bearing: 348.3, clear: [-11.0, -5.0, 11.0, 5.0] },
    Landmark { region: "seoul", id: "dongsipjagak", name: "동십자각", lat: 37.576110, lon: 126.979424, bearing: 168.7, clear: [-9.0, -6.0, 6.0, 6.0] },
    Landmark { region: "seoul", id: "assembly", name: "국회의사당", lat: 37.531895, lon: 126.914156, bearing: 141.9, clear: [-99.0, -97.0, 99.0, 78.0] },
    Landmark { region: "seoul", id: "jongno", name: "종각타워", lat: 37.570732, lon: 126.983598, bearing: 180.0, clear: [-32.0, -34.0, 32.0, 34.0] },
    Landmark { region: "seoul", id: "kyobo", name: "생명보험빌딩", lat: 37.570967, lon: 126.977722, bearing: 270.0, clear: [-49.0, -3.0, 49.0, 57.0] },
    Landmark { region: "seoul", id: "sejong", name: "세종문화회관", lat: 37.572580, lon: 126.976309, bearing: 90.0, clear: [-102.0, -6.0, 38.0, 125.0] },
    Landmark { region: "seoul", id: "assemblymuseum", name: "국회박물관", lat: 37.531862, lon: 126.919087, bearing: 232.1, clear: [-76.0, -26.0, 22.0, 38.0] },
    Landmark { region: "seoul", id: "assemblymembers", name: "국회의원회관", lat: 37.529122, lon: 126.913705, bearing: 141.9, clear: [-65.0, -82.0, 97.0, 72.0] },
    Landmark { region: "seoul", id: "nalibrary", name: "국회도서관", lat: 37.531224, lon: 126.917165, bearing: 232.1, clear: [-50.0, -52.0, 50.0, 36.0] },
    Landmark { region: "seoul", id: "sotonggwan", name: "국회소통관", lat: 37.530315, lon: 126.912839, bearing: 142.1, clear: [-56.0, -40.0, 56.0, 40.0] },
];

/// Landmarks of the western areas not modelled yet (hooks): area, id, name, approximate centre.
/// When a model exists, an entry moves to LANDMARKS with the centroid of its OSM outline, the
/// bearing of its front and its clear box (plan 3.4.4).
#[allow(dead_code)]
const LANDMARK_HOOKS: &[(&str, &str, &str, f64, f64)] = &[
    ("yeouido", "tower63", "63빌딩", 37.5198, 126.9403),
    ("yeouido", "ifc", "IFC서울", 37.5251, 126.9255),
    ("yeouido", "parc1", "파크원", 37.5264, 126.9284),
    ("yeouido", "yeouido_park", "여의도공원", 37.5262, 126.9227),
    ("yeongdeungpo", "times_square", "타임스퀘어", 37.5171, 126.9033),
    ("yeongdeungpo", "ydp_station", "영등포역", 37.5156, 126.9077),
    ("yongsan", "yongsan_station", "용산역", 37.5298, 126.9648),
    ("yongsan", "war_memorial", "전쟁기념관", 37.5365, 126.9772),
    ("yongsan", "amorepacific", "아모레퍼시픽 본사", 37.5287, 126.9686),
    ("ichon", "museum", "국립중앙박물관", 37.5239, 126.9803),
    ("itaewon", "namsan_tower", "N서울타워", 37.5512, 126.9882),
];

fn signature_kind(region: &str, cat3: &str, name: &str) -> Option<&'static str> {
    let has = |ws: &[&str]| ws.iter().any(|w| name.contains(w));
    if region == "junggu" {
        // 중구's own trades: the print shops of 을지로 and 충무로, jewellers, the cloth, bag and
        // kitchenware dealers of 남대문, travel agents upstairs, the money changers and souvenir
        // shops of 명동, the lighting and tool shops of 을지로.
        if has(&["환전"]) {
            return Some("exchange");
        }
        if has(&["인삼", "홍삼", "기념품"]) || cat3.contains("기념품") {
            return Some("souvenir");
        }
        return Some(if cat3.contains("명함/간판/광고물") || cat3.contains("인쇄") {
            "print"
        } else if cat3.contains("귀금속") {
            "jewelry"
        } else if cat3.contains("여행사") {
            "travel"
        } else if cat3.contains("실/섬유") {
            "fabric"
        } else if cat3.contains("가방") {
            "bag"
        } else if cat3.contains("주방/가정용품") {
            "kitchen"
        } else if cat3.contains("조명") || cat3.contains("전기용품") {
            "lighting"
        } else if cat3.contains("철물") || cat3.contains("공구") {
            "tools"
        } else {
            return None;
        });
    }
    if region != "hongdae" {
        return None;
    }
    let drinking = cat3.contains("주점") || cat3.contains("생맥주") || cat3.contains("오락장");
    if has(&["피어싱", "타투"]) {
        return Some("tattoo");
    }
    if has(&["타로", "사주"]) || cat3.contains("점술") {
        return Some("tarot");
    }
    if drinking && has(&["라이브", "재즈", "홀"]) {
        return Some("livehall");
    }
    if drinking && has(&["클럽"]) && !has(&["당구", "골프", "헬스"]) {
        return Some("club");
    }
    if has(&["게스트하우스", "호스텔", "게하", "게스트"]) {
        return Some("guesthouse");
    }
    match cat3 {
        "미술학원" => Some("art_academy"),
        "문구/회화용품 소매업" => Some(if has(&["화방", "그림", "아트", "렘브란트", "크래프트", "화구"]) { "artshop" } else { "stationery" }),
        "중고 상품 소매업" => (!has(&["기타", "아이티", "컴퓨터", "폰"])).then_some("vintage"),
        "장난감 소매업" => Some("toy"),
        "음반/비디오물 소매업" => Some("record"),
        "악기 소매업" => Some("music"),
        "꽃집" => Some("flower"),
        "기타 예술/스포츠 교육기관" | "레크리에이션 교육기관" => Some("dance"),
        "기타 오락장" | "기타 오락관련 서비스업" => Some(if has(&["보드", "다이스"]) {
            "boardgame"
        } else if has(&["방탈출", "이스케이프", "키", "클루", "엑스케이프", "비밀", "상상"]) {
            "escape"
        } else if has(&["연습실", "합주"]) {
            "studio"
        } else if cat3 == "기타 오락장" {
            "boardgame"
        } else {
            return None;
        }),
        "사진촬영업" => has(&["네컷", "셀프", "셀픽", "포토", "필름"]).then_some("photobooth"),
        _ => None,
    }
}

fn main() {
    let args: Vec<String> = std::env::args().collect();
    if args.get(1).map(String::as_str) == Some("--patch-stations") && args.len() >= 5 {
        return patch_stations(&args);
    }
    if args.get(1).map(String::as_str) == Some("--patch-railland") && args.len() >= 5 {
        return patch_railland(&args);
    }
    if args.get(1).map(String::as_str) == Some("--patch-buildings") && args.len() >= 5 {
        return buildings::patch_buildings(&args);
    }
    if args.get(1).map(String::as_str) == Some("--patch-setback") && args.len() >= 4 {
        return patch_setback(&args);
    }
    if args.get(1).map(String::as_str) == Some("--patch-roadclear") && args.len() >= 4 {
        return patch_roadclear(&args);
    }
    if args.get(1).map(String::as_str) == Some("--patch-passages") && args.len() >= 6 {
        return passages::patch_passages(&args);
    }
    if args.get(1).map(String::as_str) == Some("--patch-roads") && args.len() >= 5 {
        return roads::patch_roads(&args);
    }
    if args.get(1).map(String::as_str) == Some("--patch-roadjoins") && args.len() >= 4 {
        return roads::patch_roadjoins(&args);
    }
    if args.get(1).map(String::as_str) == Some("--patch-mouths") && args.len() >= 4 {
        return mouths::patch_mouths(&args);
    }
    if args.get(1).map(String::as_str) == Some("--patch-ownways") && args.len() >= 4 {
        return roads::patch_ownways(&args);
    }
    if args.get(1).map(String::as_str) == Some("--patch-exits")&& args.len() >= 5 {
        return roads::patch_exits(&args);
    }
    if args.get(1).map(String::as_str) == Some("--patch-roadgaps") && args.len() >= 5 {
        return roads::patch_roadgaps(&args);
    }
    if args.len() < 4 {
        eprintln!("usage: kta-datatool <input.osm> <out_dir> <name>");
        std::process::exit(2);
    }
    // The region decides the origin station and which register extracts are read.
    let region = args[3].clone();
    let region = region.as_str();
    let origin_station = match region {
        "junggu" => "시청",
        "sinchon" => "신촌",
        _ => "홍대입구",
    };
    let text = std::fs::read_to_string(&args[1]).expect("read osm");
    let doc = roxmltree::Document::parse(&text).expect("parse osm");
    let root = doc.root_element();

    let mut nodes: HashMap<i64, (f64, f64)> = HashMap::new();
    let mut poi_nodes = Vec::new();
    let mut station_pts = Vec::new();
    let mut entrance_nodes = Vec::new();
    // Bus stops (lat, lon, name, shelter tag) and signal / crossing nodes.
    let mut stop_nodes: Vec<(f64, f64, String, Option<bool>)> = Vec::new();
    // Public facilities (police, fire, hospital, school, university): kind, OSM name, lat, lon.
    let mut place_nodes: Vec<(&'static str, String, f64, f64)> = Vec::new();
    let mut places: Vec<Place> = Vec::new();
    let mut ground_feats: Vec<GroundFeat> = Vec::new();
    let mut feature_nodes: Vec<(f64, f64, u8)> = Vec::new();
    let mut bounds = None;
    let mut bbox = (0.0f64, 0.0f64, 0.0f64, 0.0f64);
    for n in root.children().filter(|n| n.is_element()) {
        match n.tag_name().name() {
            "bounds" => {
                let g = |k| n.attribute(k).and_then(|v: &str| v.parse::<f64>().ok()).unwrap_or(0.0);
                bounds = Some(((g("minlat") + g("maxlat")) * 0.5, (g("minlon") + g("maxlon")) * 0.5));
                bbox = (g("minlat"), g("maxlat"), g("minlon"), g("maxlon"));
            }
            "node" => {
                let id: i64 = n.attribute("id").unwrap().parse().unwrap();
                let lat: f64 = n.attribute("lat").unwrap().parse().unwrap();
                let lon: f64 = n.attribute("lon").unwrap().parse().unwrap();
                nodes.insert(id, (lat, lon));
                let t = tags_of(n);
                if t.is_empty() {
                    continue;
                }
                let name = t.get("name").copied().unwrap_or("");
                let is_station = t.get("railway") == Some(&"station") || t.get("public_transport") == Some(&"station");
                if is_station && name.contains(origin_station) {
                    station_pts.push((lat, lon));
                }
                if t.get("railway") == Some(&"subway_entrance") || t.get("entrance") == Some(&"subway") {
                    let r = t.get("ref").or(t.get("name")).copied().unwrap_or("");
                    let no = parse_num(r.trim_start_matches(|c: char| !c.is_ascii_digit())).unwrap_or(0.0) as u8;
                    entrance_nodes.push((lat, lon, no));
                }
                if t.get("highway") == Some(&"bus_stop") || (t.get("public_transport") == Some(&"platform") && t.get("bus") == Some(&"yes")) {
                    let shelter = t.get("shelter").map(|v| *v == "yes");
                    stop_nodes.push((lat, lon, name.to_string(), shelter));
                }
                match (t.get("highway").copied(), t.get("crossing").copied()) {
                    (Some("traffic_signals"), _) => feature_nodes.push((lat, lon, node::SIGNALS)),
                    (Some("crossing"), Some("traffic_signals")) => feature_nodes.push((lat, lon, node::CROSSING_SIGNALS)),
                    (Some("crossing"), Some("marked" | "zebra" | "uncontrolled")) => feature_nodes.push((lat, lon, node::CROSSING_MARKED)),
                    _ => {}
                }
                if let Some(k) = facility_kind(&t) {
                    place_nodes.push((k, name.to_string(), lat, lon));
                }
                if t.contains_key("shop") || t.contains_key("amenity") || t.contains_key("tourism") {
                    poi_nodes.push((id, lat, lon, t));
                }
            }
            _ => {}
        }
    }
    // A region that bridges two others sits midway between them, so that its square overlaps
    // both by the same width (신촌·아현: between 홍대입구 and 시청).
    let (lat0, lon0) = if region == "seoul" {
        (AREAS[0].1, AREAS[0].2)
    } else if region == "sinchon" {
        (37.5585, 126.95075)
    } else if !station_pts.is_empty() {
        let k = station_pts.len() as f64;
        (station_pts.iter().map(|p| p.0).sum::<f64>() / k, station_pts.iter().map(|p| p.1).sum::<f64>() / k)
    } else {
        bounds.unwrap_or((37.5572, 126.9245))
    };
    let pr = Proj::new(lat0, lon0);
    let whole = region == "seoul";
    CENTRES.with(|c| {
        *c.borrow_mut() = if whole {
            AREAS.iter().enumerate().map(|(i, (n, la, lo, gu))| (*n, pr.p(*la, *lo), *gu, i < SQUARE_AREAS)).collect()
        } else {
            let n = match region { "junggu" => "junggu", "sinchon" => "sinchon", _ => "hongdae" };
            vec![(n, [0.0, 0.0], AREAS.iter().find(|a| a.0 == n).map_or("", |a| a.3), true)]
        }
    });
    // The world beyond the squares: the 구 outlines (tools/world/extent.py).
    if whole {
        let path = std::env::var("KTA_EXTENT").unwrap_or_else(|_| "tools/world/extent.json".into());
        let e = Extent::load(&path, &pr);
        match &e {
            Some(e) => eprintln!("extent {}: {}x{} cells, {:.1} km2, 구 {:?}", path, e.nx, e.nz, e.cells.iter().filter(|c| **c > 0).count() as f32 * EXTENT_STEP * EXTENT_STEP / 1e6, e.gus),
            None => eprintln!("extent {}: none (area squares only)", path),
        }
        EXTENT.with(|x| *x.borrow_mut() = e);
    }
    // Store register extract (상가(상권)정보, tools/world): KTA_BIZ, else data-src/biz/<region>_stores.tsv.
    let biz_path = std::env::var("KTA_BIZ").unwrap_or_else(|_| format!("data-src/biz/{}_stores.tsv", region));
    // Chain stores missing from OSM. Coordinates: Nominatim geocodes of the
    // published addresses where known (맘스터치 랩 양화로 129, 쉐이크쉑 양화로 186);
    // McDonald's / Burger King are approximate spots on 양화로 between them
    // (exact branch addresses could not be confirmed).
    let extra: Vec<(i64, f64, f64, &str)> = if region == "hongdae" || whole { vec![
        (-9_000_001, 37.5550608, 126.9206937, "맘스터치"),
        (-9_000_002, 37.5576790, 126.9258420, "쉐이크쉑"),
        (-9_000_003, 37.5559300, 126.9224100, "맥도날드"),
        (-9_000_004, 37.5568100, 126.9241300, "버거킹"),
    ] } else { Vec::new() };
    // Convenience stores from the store register (real positions; brand names become the
    // parody brands through the usual brand mapping). OSM nodes of the same brand within
    // 20 m are kept instead.
    if let Ok(txt) = std::fs::read_to_string(&biz_path) {
        let mut added = 0;
        for (k, line) in txt.lines().filter(|l| !l.starts_with('#')).enumerate() {
            let f: Vec<&str> = line.split('\t').collect();
            if f.len() < 6 || f[4] != "편의점" {
                continue;
            }
            let nm = f[5];
            let brand: &'static str = if nm.contains("GS25") || nm.contains("지에스25") {
                "GS25"
            } else if nm.contains("씨유") || nm.starts_with("CU") {
                "CU"
            } else if nm.contains("세븐일레븐") {
                "세븐일레븐"
            } else if nm.contains("이마트24") || nm.contains("이마트 24") {
                "이마트24"
            } else {
                continue;
            };
            let (Ok(lat), Ok(lon)) = (f[0].parse::<f64>(), f[1].parse::<f64>()) else { continue };
            let near_dup = poi_nodes.iter().any(|(_, la, lo, t)| {
                let same = t.get("name").map_or(false, |n| n.contains(brand) || (brand == "CU" && n.contains("씨유")) || (brand == "GS25" && n.contains("지에스")));
                same && ((la - lat) * 110_574.0).hypot((lo - lon) * 88_200.0) < 20.0
            });
            if near_dup {
                continue;
            }
            let mut t: Tags = HashMap::new();
            t.insert("name", brand);
            t.insert("brand", brand);
            t.insert("shop", "convenience");
            poi_nodes.push((-8_000_000 - k as i64, lat, lon, t));
            added += 1;
        }
        eprintln!("convenience stores from the store register: {} added", added);
        // The trades that mark Hongdae out, at their registered positions and floors. Only the
        // kind and the place are taken: the names on the signs are made up like every other shop.
        const LEVELS: [&str; 10] = ["0", "0", "1", "2", "3", "4", "5", "6", "7", "8"];
        let mut tally: std::collections::BTreeMap<&'static str, u32> = Default::default();
        for (k, line) in txt.lines().filter(|l| !l.starts_with('#')).enumerate() {
            let f: Vec<&str> = line.split('\t').collect();
            if f.len() < 7 {
                continue;
            }
            let (Ok(lat), Ok(lon)) = (f[0].parse::<f64>(), f[1].parse::<f64>()) else { continue };
            let area = area_of(pr.p(lat, lon));
            let Some(cat) = signature_kind(area, f[4], f[5]) else { continue };
            // The register leaves the floor blank for many rows: travel agents are upstairs
            // offices, the rest are taken as street-level shops.
            let floor = f[6].trim().parse::<usize>().unwrap_or(if cat == "travel" { 3 } else { 1 }).min(9);
            // 중구 holds thousands of print shops, jewellers and travel agents: every second or
            // third gets its own sign, the rest stay in the general mix.
            if area != "hongdae" && hash(k as u64 ^ 0x51ed) % 100 >= (if matches!(cat, "print" | "travel") { 30 } else { 50 }) {
                continue;
            }
            let mut t: Tags = HashMap::new();
            t.insert("kta:cat", cat);
            t.insert("shop", "yes");
            t.insert("level", LEVELS[floor]);
            poi_nodes.push((-7_000_000 - k as i64, lat, lon, t));
            *tally.entry(cat).or_insert(0) += 1;
        }
        eprintln!("{} trades from the store register (real positions): {:?}", region, tally);
    }
    for (id, lat, lon, name) in extra {
        let mut t: Tags = HashMap::new();
        t.insert("name", name);
        t.insert("amenity", "fast_food");
        poi_nodes.push((id, lat, lon, t));
    }

    let mut ways: HashMap<i64, Vec<i64>> = HashMap::new();
    let mut buildings: Vec<Building> = Vec::new();
    let mut roads: Vec<Road> = Vec::new();
    // String table (road and stop names); entry 0 = unnamed.
    let mut names: Vec<String> = vec![String::new()];
    let mut name_ix: HashMap<String, u16> = HashMap::new();
    let mut intern = |s: &str, names: &mut Vec<String>| -> u16 {
        if s.is_empty() {
            return 0;
        }
        *name_ix.entry(s.to_string()).or_insert_with(|| {
            names.push(s.to_string());
            (names.len() - 1) as u16
        })
    };

    let make_building = |id: u64, ring: Vec<P2>, t: &Tags| -> Option<Building> {
        let mut pts = ring;
        if !pts.iter().all(|p| inside(*p)) {
            return None;
        }
        clean_polygon(&mut pts, 0.25);
        if pts.len() < 3 {
            return None;
        }
        let area = signed_area(&pts).abs();
        if area < 6.0 {
            return None;
        }
        let bt = t.get("building").copied().unwrap_or("yes");
        if bt == "roof" || bt == "no" {
            return None;
        }
        let k = match bt {
            "apartments" => kind::APARTMENT,
            "office" => kind::OFFICE,
            "industrial" | "warehouse" | "factory" | "manufacture" => kind::INDUSTRIAL,
            "house" | "detached" | "residential" | "semidetached_house" | "dormitory" | "terrace" => kind::RESIDENTIAL,
            "commercial" | "retail" | "hotel" | "mixed" => kind::COMMERCIAL,
            "school" | "university" | "college" | "church" | "public" | "civic" | "hospital" | "government" => kind::PUBLIC,
            "train_station" | "transportation" | "station" => kind::TRANSPORT,
            _ => kind::OTHER,
        };
        let h = hash(id);
        let r = (h % 1000) as f32 / 1000.0;
        let levels_tag = t.get("building:levels").and_then(|v| parse_num(v));
        let height = if let Some(hm) = t.get("height").or(t.get("building:height")).and_then(|v| parse_num(v)) {
            hm
        } else if let Some(lv) = levels_tag {
            lv * 3.3 + 0.6
        } else {
            let lv = match bt {
                "house" | "detached" => 2.0,
                "apartments" if area > 800.0 => 12.0 + (r * 8.0).floor(),
                "apartments" => 4.0 + (r * 2.0).floor(),
                "church" => 3.0,
                "school" | "university" | "college" => 5.0,
                _ if area < 150.0 => 2.0 + (r * 3.0).floor(),
                _ if area < 600.0 => 3.0 + (r * 4.0).floor(),
                _ if area < 2000.0 => 5.0 + (r * 5.0).floor(),
                _ => 8.0 + (r * 7.0).floor(),
            };
            lv * 3.3 + 0.6
        };
        let height = height.clamp(3.0, 600.0);
        Some(Building {
            pts,
            height,
            levels: (height / 3.3).round().clamp(1.0, 255.0) as u8,
            kind: k,
            seed: (h >> 16) as u16,
            ..Default::default()
        })
    };

    for w in root.children().filter(|n| n.has_tag_name("way")) {
        let id: i64 = w.attribute("id").unwrap().parse().unwrap();
        let refs: Vec<i64> = w
            .children()
            .filter(|c| c.has_tag_name("nd"))
            .filter_map(|c| c.attribute("ref").and_then(|r| r.parse().ok()))
            .collect();
        let t = tags_of(w);
        let pts: Vec<P2> = refs.iter().filter_map(|r| nodes.get(r)).map(|&(la, lo)| pr.p(la, lo)).collect();
        if let Some(k) = facility_kind(&t) {
            if pts.len() >= 4 && refs.first() == refs.last() {
                let c = kta_core::geom::centroid(&pts);
                if inside(c) {
                    places.push(Place { kind: k, name: t.get("name").copied().unwrap_or("").to_string(), p: c, poly: pts.clone() });
                }
            }
        }
        if let Some(k) = ground_kind(&t) {
            if pts.len() >= 4 && refs.first() == refs.last() && pts.len() == refs.len() {
                let f = |k: &str| t.get(k).copied().unwrap_or("").to_string();
                ground_feats.push(GroundFeat { kind: k, sport: f("sport"), surface: f("surface"), pts: pts.clone() });
            }
        }
        if t.contains_key("building") && refs.len() >= 4 && refs.first() == refs.last() {
            if let Some(b) = make_building(id as u64, pts.clone(), &t) {
                buildings.push(b);
            }
        } else if let Some(&hw) = t.get("highway") {
            let skip = matches!(hw, "corridor" | "steps" | "platform" | "construction" | "proposed" | "elevator")
                || t.get("tunnel").map_or(false, |v| *v != "no")
                || t.get("area") == Some(&"yes")
                || t.get("layer").and_then(|v| v.parse::<i32>().ok()).map_or(false, |l| l < 0);
            let rk = match hw {
                "primary" | "trunk" | "motorway" => road::PRIMARY,
                "secondary" => road::SECONDARY,
                "tertiary" => road::TERTIARY,
                "primary_link" | "secondary_link" | "tertiary_link" | "trunk_link" | "motorway_link" => road::LINK,
                "residential" | "unclassified" | "living_street" => road::RESIDENTIAL,
                "service" => road::SERVICE,
                "pedestrian" => road::PEDESTRIAN,
                "footway" | "path" | "cycleway" => road::FOOTWAY,
                "busway" => road::BUS,
                _ => 0,
            };
            if !skip && rk != 0 {
                let ow = t.get("oneway").copied().unwrap_or("");
                let oneway = matches!(ow, "yes" | "1" | "true" | "-1") || t.get("junction") == Some(&"roundabout");
                let reverse = ow == "-1";
                let default_w = match rk {
                    road::PRIMARY => 24.0,
                    road::SECONDARY => 16.0,
                    road::TERTIARY => 11.0,
                    road::LINK => 8.0,
                    road::RESIDENTIAL => 6.0,
                    road::SERVICE => 4.0,
                    road::PEDESTRIAN => 8.0,
                    // One median bus lane per direction (3.5 m) plus its share of the marking.
                    road::BUS => 5.0,
                    _ => 2.6,
                };
                let lanes_w = if rk == road::BUS { None } else { t.get("lanes").and_then(|v| parse_num(v)).map(|l| l * 3.25 + 1.0) };
                let width = t
                    .get("width")
                    .and_then(|v| parse_num(v))
                    .or(lanes_w)
                    .unwrap_or(if oneway { default_w * 0.5 + 1.0 } else { default_w })
                    .clamp(1.5, 60.0);
                let rk = if oneway { rk | data::ONEWAY } else { rk };
                let name = intern(t.get("name").copied().unwrap_or(""), &mut names);
                let mut pts = pts;
                if reverse {
                    pts.reverse();
                }
                // Split into runs that stay inside the quantization range.
                let mut run: Vec<P2> = Vec::new();
                let flush = |run: &mut Vec<P2>, roads: &mut Vec<Road>| {
                    run.dedup_by(|a, b| kta_core::geom::dist2(*a, *b) < 0.01);
                    if run.len() >= 2 {
                        roads.push(Road { pts: std::mem::take(run), kind: rk, width, name });
                    } else {
                        run.clear();
                    }
                };
                for p in pts {
                    if inside(p) {
                        run.push(p);
                    } else {
                        flush(&mut run, &mut roads);
                    }
                }
                flush(&mut run, &mut roads);
            }
        }
        ways.insert(id, refs);
    }

    // Multipolygon building relations: use closed outer rings.
    for r in root.children().filter(|n| n.has_tag_name("relation")) {
        let t = tags_of(r);
        if !t.contains_key("building") || t.get("type") != Some(&"multipolygon") {
            continue;
        }
        let id: u64 = r.attribute("id").unwrap().parse().unwrap();
        for m in r.children().filter(|c| c.has_tag_name("member")) {
            if m.attribute("type") != Some("way") || m.attribute("role") != Some("outer") {
                continue;
            }
            let wid: i64 = m.attribute("ref").unwrap().parse().unwrap();
            if let Some(refs) = ways.get(&wid) {
                if refs.len() >= 4 && refs.first() == refs.last() {
                    let pts: Vec<P2> = refs.iter().filter_map(|r| nodes.get(r)).map(|&(la, lo)| pr.p(la, lo)).collect();
                    if let Some(b) = make_building(id ^ wid as u64, pts, &t) {
                        buildings.push(b);
                    }
                }
            }
        }
    }

    // Real footprints, heights and floor counts (국토교통부 GIS건물통합정보,
    // clipped by tools/asset-pipeline/extract_buildings.py) replace the OSM
    // buildings when the file is there. OSM heights fill gaps where the
    // register has neither height nor floors.
    let gis_path = args.get(5).cloned().unwrap_or_else(|| format!("data-src/gis/{}_buildings.tsv", region));
    if let Ok(txt) = std::fs::read_to_string(&gis_path) {
        let osm_b = std::mem::take(&mut buildings);
        let (mut n_h, mut n_fl, mut n_fb) = (0, 0, 0);
        for (li, line) in txt.lines().enumerate() {
            if line.starts_with('#') || line.trim().is_empty() {
                continue;
            }
            let f: Vec<&str> = line.split('\t').collect();
            if f.len() < 4 {
                continue;
            }
            let h: f32 = f[0].parse().unwrap_or(0.0);
            let fl: f32 = f[1].parse().unwrap_or(0.0);
            let k: u8 = f[2].parse().unwrap_or(0);
            let mut pts: Vec<P2> = f[3]
                .split(';')
                .filter_map(|q| {
                    let (a, b) = q.split_once(',')?;
                    Some(pr.p(a.parse().ok()?, b.parse().ok()?))
                })
                .collect();
            if !pts.iter().all(|p| inside(*p)) {
                continue;
            }
            clean_polygon(&mut pts, 0.25);
            if pts.len() < 3 {
                continue;
            }
            let area = signed_area(&pts).abs();
            if area < 6.0 {
                continue;
            }
            let id = hash(0x6a15 + li as u64);
            let height = if h > 2.5 {
                n_h += 1;
                h
            } else if fl > 0.0 {
                n_fl += 1;
                fl * 3.3 + 0.6
            } else {
                n_fb += 1;
                let c = pts.iter().fold([0.0f32, 0.0], |s, p| [s[0] + p[0], s[1] + p[1]]);
                let c = [c[0] / pts.len() as f32, c[1] / pts.len() as f32];
                osm_b
                    .iter()
                    .find(|b| kta_core::geom::point_in_polygon(c, &b.pts))
                    .map(|b| b.height)
                    .unwrap_or(if area < 120.0 { 6.6 } else { 9.9 })
            };
            let height = height.clamp(3.0, 600.0);
            let levels = if fl > 0.0 { fl } else { (height / 3.3).round() };
            buildings.push(Building {
                pts,
                height,
                levels: levels.clamp(1.0, 255.0) as u8,
                kind: k.min(7),
                seed: (id >> 16) as u16,
                ..Default::default()
            });
        }
        eprintln!("GIS buildings: {} (height {}, floors {}, fallback {}) replacing {} OSM buildings", buildings.len(), n_h, n_fl, n_fb, osm_b.len());
    }

    // Gate buildings: a tall block that a carriageway runs straight through (OSM maps the
    // footprint over the road, e.g. 홍문관, the campus gate the road passes under). The ground
    // floors are split into two wings either side of the road; the part over the road becomes a
    // portal the game builds as a block standing on the wings (places.json "portals").
    let mut portals: Vec<(Vec<P2>, f32, f32, P2, P2)> = Vec::new();
    {
        let clip = |poly: &[P2], n: P2, c: f32| -> Vec<P2> {
            // Keep the side where n.p >= c (Sutherland-Hodgman against one line).
            let mut out = Vec::new();
            for i in 0..poly.len() {
                let a = poly[(i + poly.len() - 1) % poly.len()];
                let b = poly[i];
                let da = n[0] * a[0] + n[1] * a[1] - c;
                let db = n[0] * b[0] + n[1] * b[1] - c;
                let cut = |t: f32| [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
                if db >= 0.0 {
                    if da < 0.0 {
                        out.push(cut(da / (da - db)));
                    }
                    out.push(b);
                } else if da >= 0.0 {
                    out.push(cut(da / (da - db)));
                }
            }
            out
        };
        let mut split: Vec<(usize, Vec<Building>)> = Vec::new();
        // Road boxes: most roads are rejected by box alone (the map holds ~10^5 of them).
        let road_box: Vec<[f32; 4]> = roads
            .iter()
            .map(|r| r.pts.iter().fold([f32::MAX, f32::MAX, f32::MIN, f32::MIN], |b, p| [b[0].min(p[0]), b[1].min(p[1]), b[2].max(p[0]), b[3].max(p[1])]))
            .collect();
        for (bi, b) in buildings.iter().enumerate() {
            if b.height < 25.0 {
                continue;
            }
            let (mut lo, mut hi) = ([f32::MAX; 2], [f32::MIN; 2]);
            for p in &b.pts {
                lo = [lo[0].min(p[0]), lo[1].min(p[1])];
                hi = [hi[0].max(p[0]), hi[1].max(p[1])];
            }
            let mut best: Option<(f32, P2, P2, f32)> = None;
            for (ri, r) in roads.iter().enumerate() {
                let bx = road_box[ri];
                if bx[2] < lo[0] - 30.0 || bx[0] > hi[0] + 30.0 || bx[3] < lo[1] - 30.0 || bx[1] > hi[1] + 30.0 {
                    continue;
                }
                let k = r.kind & !data::ONEWAY;
                if !matches!(k, road::PRIMARY | road::SECONDARY | road::TERTIARY | road::RESIDENTIAL | road::SERVICE | road::LINK) {
                    continue;
                }
                if r.pts.iter().all(|p| p[0] < lo[0] - 30.0 || p[0] > hi[0] + 30.0 || p[1] < lo[1] - 30.0 || p[1] > hi[1] + 30.0) {
                    continue;
                }
                // Walk the road in half-metre steps: the stretch inside the footprint, entered and left.
                let mut first: Option<P2> = None;
                let mut last: Option<P2> = None;
                let (mut was_in, mut entered, mut left) = (false, false, false);
                for (si, sg) in r.pts.windows(2).enumerate() {
                    let l = kta_core::geom::dist2(sg[0], sg[1]).sqrt();
                    let steps = (l / 0.5).ceil().max(1.0) as usize;
                    for k in 0..=steps {
                        if si > 0 && k == 0 {
                            continue;
                        }
                        let t = k as f32 / steps as f32;
                        let q = [sg[0][0] + (sg[1][0] - sg[0][0]) * t, sg[0][1] + (sg[1][1] - sg[0][1]) * t];
                        let inn = kta_core::geom::point_in_polygon(q, &b.pts);
                        if inn {
                            if first.is_none() {
                                entered = si > 0 || k > 0;
                                first = Some(q);
                            }
                            last = Some(q);
                        } else if was_in {
                            left = true;
                        }
                        was_in = inn;
                    }
                }
                if let (Some(a), Some(c)) = (first, last) {
                    let len = kta_core::geom::dist2(a, c).sqrt();
                    if entered && left && len > 6.0 && best.map_or(true, |x| len > x.0) {
                        best = Some((len, a, c, r.width));
                    }
                }
            }
            let Some((_, a, c, w)) = best else { continue };
            let d = [c[0] - a[0], c[1] - a[1]];
            let l = (d[0] * d[0] + d[1] * d[1]).sqrt();
            let n = [-d[1] / l, d[0] / l];
            let c0 = n[0] * a[0] + n[1] * a[1];
            let hw = (w * 0.5 + 3.5).clamp(8.0, 12.0);
            let wing_l = clip(&b.pts, n, c0 + hw);
            let wing_r = clip(&b.pts, [-n[0], -n[1]], -(c0 - hw));
            let mid = clip(&clip(&b.pts, [-n[0], -n[1]], -(c0 + hw)), n, c0 - hw);
            let area = |p: &[P2]| kta_core::geom::signed_area(p).abs();
            // A gate: two real wings either side and a narrow span over the road. A road that only
            // clips a corner or runs along a wall (the data a little off) is not one.
            let total = area(&b.pts);
            if area(&wing_l) < 0.15 * total || area(&wing_r) < 0.15 * total || area(&mid) > 0.3 * total {
                continue;
            }
            let mut parts = Vec::new();
            for w in [wing_l, wing_r] {
                if w.len() >= 3 && area(&w) > 30.0 {
                    let mut nb = b.clone();
                    nb.street = vec![false; w.len()];
                    nb.pts = w;
                    parts.push(nb);
                }
            }
            if mid.len() < 3 || area(&mid) < 20.0 {
                continue;
            }
            let y0 = (b.height * 0.33).clamp(8.0, 24.0);
            eprintln!("portal: a {:.0} m building split round the road at ({:.0}, {:.0}), opening {:.0} m wide, {:.0} m high", b.height, (a[0] + c[0]) * 0.5, (a[1] + c[1]) * 0.5, hw * 2.0, y0);
            portals.push((mid, y0, b.height, a, c));
            split.push((bi, parts));
        }
        for (bi, parts) in split.into_iter().rev() {
            buildings.splice(bi..bi + 1, parts);
        }
    }

    // Hand-built landmarks stand where the real ones do: the generated buildings under them go,
    // and the game gets each one's position and heading (rotation about the vertical that turns
    // the model's front, +z, to face the bearing).
    let mut landmarks_js = String::from("{\"landmarks\":[");
    {
        let mut n = 0;
        for l in LANDMARKS.iter().filter(|l| whole || l.region == region) {
            let c = pr.p(l.lat, l.lon);
            if !inside(c) {
                continue;
            }
            let b = l.bearing.to_radians();
            let (f, r) = ([b.sin(), -b.cos()], [-b.cos(), -b.sin()]);
            let before = buildings.len();
            buildings.retain(|bd| {
                let m = bd.pts.iter().fold([0.0f32, 0.0], |s, p| [s[0] + p[0], s[1] + p[1]]);
                let d = [m[0] / bd.pts.len() as f32 - c[0], m[1] / bd.pts.len() as f32 - c[1]];
                let (x, y) = (d[0] * r[0] + d[1] * r[1], -(d[0] * f[0] + d[1] * f[1]));
                !(x > l.clear[0] && x < l.clear[2] && y > l.clear[1] && y < l.clear[3])
            });
            eprintln!("landmark {}: at {:.0},{:.0}, {} generated buildings dropped", l.id, c[0], c[1], before - buildings.len());
            let _ = write!(landmarks_js, "{}{{\"id\":\"{}\",\"name\":\"{}\",\"x\":{:.2},\"z\":{:.2},\"yaw\":{:.4}}}", if n > 0 { "," } else { "" }, l.id, l.name, c[0], c[1], f[0].atan2(f[1]));
            n += 1;
        }
        landmarks_js.push_str("]}");
    }

    // Subway entrances, oriented along the nearest road.
    let nearest_road_dir = |p: P2| -> f32 {
        let mut best = (f32::MAX, 0.0f32);
        for r in &roads {
            for s in r.pts.windows(2) {
                let (c, _) = closest_on_segment(p, s[0], s[1]);
                let d2 = kta_core::geom::dist2(p, c);
                if d2 < best.0 {
                    best = (d2, (s[1][0] - s[0][0]).atan2(s[1][1] - s[0][1]));
                }
            }
        }
        best.1
    };
    // The OSM node marks the top step. The opening (stair plus parapets) runs along the road,
    // down towards the station (at the origin), and is slid sideways or along until it is clear
    // of buildings, carriageways and the other openings, with room to walk up to its open end.
    let mut entrances: Vec<Entrance> = Vec::new();
    // Station nodes (any line) from the subway extract: each stair descends towards the station
    // it belongs to, since the passage under it heads that way.
    let station_nodes: Vec<P2> = {
        let sp = std::path::Path::new(&args[1]).with_file_name(format!("{}_subway.json", args[3]));
        std::fs::read_to_string(&sp)
            .ok()
            .and_then(|t| serde_json::from_str::<serde_json::Value>(&t).ok())
            .map(|j| {
                j["elements"]
                    .as_array()
                    .map(|a| a.iter().filter(|e| e["type"] == "node" && e["tags"]["railway"] == "station").map(|e| pr.p(e["lat"].as_f64().unwrap(), e["lon"].as_f64().unwrap())).collect())
                    .unwrap_or_default()
            })
            .unwrap_or_default()
    };
    {
        use kta_core::subway::{ENT_HALF_W, ENT_OPEN_LEN, ENT_WALL};
        let (hw, hl) = (ENT_HALF_W + ENT_WALL + 0.15, ENT_OPEN_LEN * 0.5 + ENT_WALL + 0.15);
        let car_road = |k: u8| !matches!(k & !data::ONEWAY, data::road::PEDESTRIAN | data::road::FOOTWAY);
        for (lat, lon, no) in &entrance_nodes {
            let p = pr.p(*lat, *lon);
            if !inside(p) {
                continue;
            }
            let near_b: Vec<&Vec<P2>> = buildings
                .iter()
                .filter(|b| b.pts.iter().any(|q| (q[0] - p[0]).abs() < 30.0 && (q[1] - p[1]).abs() < 30.0))
                .map(|b| &b.pts)
                .collect();
            let near_r: Vec<(P2, P2, f32)> = roads
                .iter()
                .filter(|r| car_road(r.kind))
                .flat_map(|r| r.pts.windows(2).map(move |w| (w[0], w[1], r.width * 0.5 + 0.35)))
                .filter(|(a, b, _)| kta_core::geom::dist2(p, closest_on_segment(p, *a, *b).0) < 40.0 * 40.0)
                .collect();
            let blocked = |q: P2| near_b.iter().any(|b| point_in_polygon(q, b));
            let on_road = |q: P2| near_r.iter().any(|(a, b, w)| kta_core::geom::dist2(q, closest_on_segment(q, *a, *b).0) < w * w);
            let d = nearest_road_dir(p);
            let home = station_nodes.iter().copied().min_by(|a, b| kta_core::geom::dist2(*a, p).partial_cmp(&kta_core::geom::dist2(*b, p)).unwrap()).unwrap_or([0.0, 0.0]);
            if std::env::var("KTA_ENT_DEBUG").is_ok() {
                let (sn, cs) = d.sin_cos();
                for (nm, r) in [("+x", [cs, -sn]), ("-x", [-cs, sn])] {
                    let mut t = 0.0f32;
                    let (mut tb, mut tr) = (f32::NAN, f32::NAN);
                    while t < 25.0 {
                        let q = [p[0] + r[0] * t, p[1] + r[1] * t];
                        if tb.is_nan() && blocked(q) { tb = t; }
                        if tr.is_nan() && on_road(q) { tr = t; }
                        t += 0.1;
                    }
                    eprintln!("  exit {} side {}: building at {:.1} m, carriageway at {:.1} m", no, nm, tb, tr);
                }
                for r in roads.iter().filter(|r| r.pts.windows(2).any(|w| kta_core::geom::dist2(p, closest_on_segment(p, w[0], w[1]).0) < 15.0 * 15.0)) {
                    eprintln!("  road kind {} width {:.1} name {}", r.kind, r.width, r.name);
                }
            }
            let mut best = (f32::MAX, Entrance { x: p[0], z: p[1], yaw: d, exit_no: *no });
            // Close by first; a wider search only where the pavement there is taken.
            for range in [9.0f32, 16.0] {
                if best.0 < 20.0 {
                    break;
                }
                for flip in [0.0f32, std::f32::consts::PI] {
                    let yaw = d + flip;
                    let (sn, cs) = yaw.sin_cos();
                    let (f, r) = ([sn, cs], [cs, -sn]);
                    for si in -(range * 4.0) as i32..=(range * 4.0) as i32 {
                        let side = si as f32 * 0.25;
                        for along in (0..=(range as i32 * 2)).map(|k| if k % 2 == 0 { k as f32 * 0.5 } else { -(k as f32 + 1.0) * 0.5 }) {
                            let c = [p[0] + f[0] * (hl - 0.15 + along) + r[0] * side, p[1] + f[1] * (hl - 0.15 + along) + r[1] * side];
                            let at = |lx: f32, lz: f32| [c[0] + r[0] * lx + f[0] * lz, c[1] + r[1] * lx + f[1] * lz];
                            // Towards its station: the passage below heads that way.
                            let mut cost = side.abs() + along.abs() * 0.6 + if f[0] * (home[0] - c[0]) + f[1] * (home[1] - c[1]) < 0.0 { 6.0 } else { 0.0 };
                            let mut lz = -hl;
                            while lz <= hl + 1e-3 {
                                let mut lx = -hw;
                                while lx <= hw + 1e-3 {
                                    let q = at(lx, lz);
                                    if blocked(q) || on_road(q) {
                                        cost += 25.0;
                                    }
                                    lx += hw / 3.0;
                                }
                                lz += 0.5;
                            }
                            // An apron before the open end to walk in from.
                            for lx in [-1.0f32, 0.0, 1.0] {
                                for lz in [-hl - 0.7, -hl - 1.5] {
                                    let q = at(lx * ENT_HALF_W, lz);
                                    if blocked(q) {
                                        cost += 8.0;
                                    }
                                    if on_road(q) {
                                        cost += 3.0;
                                    }
                                }
                            }
                            for o in &entrances {
                                if kta_core::geom::dist2(c, [o.x, o.z]) < (2.0 * hl + 1.0).powi(2) {
                                    cost += 40.0;
                                }
                            }
                            if cost < best.0 {
                                best = (cost, Entrance { x: c[0], z: c[1], yaw, exit_no: *no });
                            }
                        }
                    }
                }
            }
            {
                let e = &best.1;
                let (sn, cs) = e.yaw.sin_cos();
                let (mut nb, mut nr) = (0, 0);
                for i in 0..=12 {
                    for j in 0..=6 {
                        let (lx, lz) = (-hw + j as f32 * hw / 3.0, -hl + i as f32 * hl / 6.0);
                        let q = [e.x + cs * lx + sn * lz, e.z - sn * lx + cs * lz];
                        nb += blocked(q) as u32;
                        nr += on_road(q) as u32;
                    }
                }
                eprintln!("entrance {} at ({:.1}, {:.1}) cost {:.1} moved {:.1} m, samples in buildings {} on carriageway {}", no, e.x, e.z, best.0, kta_core::geom::dist2([e.x, e.z], p).sqrt(), nb, nr);
            }
            entrances.push(best.1);
        }
    }

    // Public facilities: point places (a 치안센터 in a shop row) and grounds (a school, a campus).
    // Their buildings are public: no shop fronts or shop signs on them.
    for (k, name, lat, lon) in &place_nodes {
        let p = pr.p(*lat, *lon);
        // A university mapped as a point is a department office, not a campus.
        if !inside(p) || *k == "university" || places.iter().any(|q| q.kind == *k && (kta_core::geom::point_in_polygon(p, &q.poly) || kta_core::geom::dist2(q.p, p) < 60.0 * 60.0)) {
            continue;
        }
        places.push(Place { kind: k, name: name.clone(), p, poly: Vec::new() });
    }
    {
        let mut marked = 0;
        for pl in &places {
            if pl.poly.is_empty() {
                // The building the point stands in, or the nearest wall within 10 m.
                let mut best: Option<(f32, usize)> = None;
                for (bi, b) in buildings.iter().enumerate() {
                    let d = if kta_core::geom::point_in_polygon(pl.p, &b.pts) {
                        0.0
                    } else {
                        (0..b.pts.len()).map(|i| kta_core::geom::dist2(closest_on_segment(pl.p, b.pts[i], b.pts[(i + 1) % b.pts.len()]).0, pl.p)).fold(f32::MAX, f32::min).sqrt()
                    };
                    if d < 10.0 && best.map_or(true, |x| d < x.0) {
                        best = Some((d, bi));
                    }
                }
                if let Some((_, bi)) = best {
                    buildings[bi].kind = kind::PUBLIC;
                    marked += 1;
                }
            } else {
                for b in buildings.iter_mut() {
                    if kta_core::geom::point_in_polygon(kta_core::geom::centroid(&b.pts), &pl.poly) {
                        b.kind = kind::PUBLIC;
                        // The school's or campus's own buildings get their own facade styles.
                        b.grounds = match pl.kind {
                            "school" => kta_core::data::grounds::SCHOOL,
                            "university" => kta_core::data::grounds::CAMPUS,
                            _ => b.grounds,
                        };
                        marked += 1;
                    }
                }
            }
        }
        eprintln!("public facilities: {} ({} buildings made public)", places.len(), marked);
    }

    // Road segments on a grid, each in every cell its box (padded by half its width and
    // ROAD_PAD) touches. road_dist's callers ask whether a road is within a few metres, so it
    // looks only at the point's cell: any road whose edge is nearer than ROAD_PAD is there.
    const ROAD_CELL: f32 = 32.0;
    const ROAD_PAD: f32 = 8.0;
    let mut road_cells: HashMap<(i32, i32), Vec<(u32, u32)>> = HashMap::new();
    for (ri, r) in roads.iter().enumerate() {
        for (si, sg) in r.pts.windows(2).enumerate() {
            let pad = r.width * 0.5 + ROAD_PAD;
            let (x0, x1) = (((sg[0][0].min(sg[1][0]) - pad) / ROAD_CELL).floor() as i32, ((sg[0][0].max(sg[1][0]) + pad) / ROAD_CELL).floor() as i32);
            let (z0, z1) = (((sg[0][1].min(sg[1][1]) - pad) / ROAD_CELL).floor() as i32, ((sg[0][1].max(sg[1][1]) + pad) / ROAD_CELL).floor() as i32);
            for cx in x0..=x1 {
                for cz in z0..=z1 {
                    road_cells.entry((cx, cz)).or_default().push((ri as u32, si as u32));
                }
            }
        }
    }
    let road_dist = |p: P2| -> (f32, u8) {
        let mut best = (f32::MAX, 0u8);
        let key = ((p[0] / ROAD_CELL).floor() as i32, (p[1] / ROAD_CELL).floor() as i32);
        for &(ri, si) in road_cells.get(&key).map(|v| v.as_slice()).unwrap_or(&[]) {
            let r = &roads[ri as usize];
            let (c, _) = closest_on_segment(p, r.pts[si as usize], r.pts[si as usize + 1]);
            let d = kta_core::geom::dist2(p, c).sqrt() - r.width * 0.5;
            if d < best.0 {
                best = (d, r.kind & !data::ONEWAY);
            }
        }
        best
    };
    // Street-facing walls (a point 5 m out from the wall middle lies on a
    // road) and shop fronts (commercial / generic buildings, some houses).
    for (bi, b) in buildings.iter_mut().enumerate() {
        let n = b.pts.len();
        b.street = (0..n)
            .map(|ei| {
                let (a, c) = (b.pts[ei], b.pts[(ei + 1) % n]);
                let d = [c[0] - a[0], c[1] - a[1]];
                let len = (d[0] * d[0] + d[1] * d[1]).sqrt();
                if len < 2.0 {
                    return false;
                }
                // Probe 4 m and 9 m out (wide pavements and plazas count too).
                [4.0f32, 9.0].iter().any(|&o| {
                    let m = [a[0] + d[0] * 0.5 + d[1] / len * o, a[1] + d[1] * 0.5 - d[0] / len * o];
                    road_dist(m).0 < 3.0
                })
            })
            .collect();
        let any = b.street.iter().any(|&f| f);
        let roll = hash(bi as u64 ^ 0x5409) % 100;
        b.shop = any
            && match b.kind {
                kind::COMMERCIAL | kind::OTHER => roll < 92,
                kind::RESIDENTIAL => roll < 35,
                kind::OFFICE => roll < 70,
                kind::INDUSTRIAL => roll < 30,
                kind::APARTMENT => roll < 10,
                _ => false,
            };
    }
    {
        // Building stock by use and district, counted and by floor area (footprint x floors).
        let mut t = vec![[[0.0f64; 2]; 8]; CENTRES.with(|c| c.borrow().len())];
        for b in buildings.iter() {
            if b.pts.len() < 3 {
                continue;
            }
            let c0 = kta_core::geom::centroid(&b.pts);
            let ai = area_ix(c0).min(t.len() - 1);
            let fa = kta_core::geom::signed_area(&b.pts).abs() as f64 * b.levels.max(1) as f64;
            t[ai][(b.kind & 7) as usize][0] += 1.0;
            t[ai][(b.kind & 7) as usize][1] += fa;
        }
        for (ai, row) in t.iter().enumerate() {
            let n: f64 = row.iter().map(|c| c[0]).sum();
            let f: f64 = row.iter().map(|c| c[1]).sum();
            let names = ["other", "lowres", "shop", "public", "transport", "apartment", "office", "industry"];
            let line: Vec<String> = (0..8).map(|k| format!("{} {:.1}%/{:.1}%", names[k], 100.0 * row[k][0] / n.max(1.0), 100.0 * row[k][1] / f.max(1.0))).collect();
            eprintln!("stock[{}] n={} (count%/floor-area%): {}", CENTRES.with(|c| c.borrow()[ai].0), n, line.join(", "));
        }
    }
    let faces_road = |bi: usize, ei: usize| -> bool { buildings[bi].street.get(ei).copied().unwrap_or(false) };
    // Signs: map POIs to labels and place them on the nearest building wall.
    let mut labels: Vec<Label> = Vec::new();
    let mut occupancy: HashMap<(usize, usize), Vec<(f32, f32, u32)>> = HashMap::new();
    let mut signs: Vec<Sign> = Vec::new();
    let (mut brand_count, mut generic_count, mut skipped) = (0, 0, 0);
    let mut poi_fronts: Vec<(usize, usize)> = Vec::new();
    // Ground-floor shop fronts (building, edge, centre s, width, category) that
    // get window decals, awnings and standing boards later.
    let mut fronts: Vec<(usize, usize, f32, f32, String)> = Vec::new();
    // Rooftop neon crosses (one shared artwork) for churches.
    let mut cross_label: Option<u16> = None;
    let mut roof_cross = |labels: &mut Vec<Label>, signs: &mut Vec<Sign>, b: &Building, a: P2, dir: P2, nrm: P2, s: f32| {
        let li = *cross_label.get_or_insert_with(|| push_label(labels, Label { kind: "cross", cat: "church".into(), brand: String::new(), fg: "", bg: "", w: 1.1, h: 2.0, seed: 7, floor: 0, tenants: vec![] }));
        signs.push(Sign { x: a[0] + dir[0] * s - nrm[0] * 1.2, z: a[1] + dir[1] * s - nrm[1] * 1.2, y: b.height + 0.5 + 1.0, yaw: nrm[0].atan2(nrm[1]), w: 1.1, h: 2.0, label: li, vertical: true, mount: 5 });
    };
    // Buildings by their first corner on a 120 m grid (the reach of the search below).
    let mut bld_cells: HashMap<(i32, i32), Vec<u32>> = HashMap::new();
    for (bi, b) in buildings.iter().enumerate() {
        if let Some(c) = b.pts.first() {
            bld_cells.entry(((c[0] / 120.0).floor() as i32, (c[1] / 120.0).floor() as i32)).or_default().push(bi as u32);
        }
    }
    let mut near_b: Vec<u32> = Vec::new();
    for (id, lat, lon, t) in &poi_nodes {
        let Some((txt, fg, bg, is_brand)) = classify(t, *id as u64) else { continue };
        let p = pr.p(*lat, *lon);
        if !inside(p) {
            continue;
        }
        set_area(p);
        // Nearest street-facing wall within 30 m (side and back walls only
        // win when no street-facing wall is close).
        let mut best: Option<(f32, usize, usize, f32)> = None;
        near_b.clear();
        let (kx, kz) = ((p[0] / 120.0).floor() as i32, (p[1] / 120.0).floor() as i32);
        for dx in -1..=1 {
            for dz in -1..=1 {
                near_b.extend_from_slice(bld_cells.get(&(kx + dx, kz + dz)).map(|v| v.as_slice()).unwrap_or(&[]));
            }
        }
        // Same order as a pass over all buildings (ties go to the lower index).
        near_b.sort_unstable();
        for &bi in &near_b {
            let (bi, b) = (bi as usize, &buildings[bi as usize]);
            let c = b.pts[0];
            if (c[0] - p[0]).abs() > 120.0 || (c[1] - p[1]).abs() > 120.0 {
                continue;
            }
            let n = b.pts.len();
            for ei in 0..n {
                let (cp, tt) = closest_on_segment(p, b.pts[ei], b.pts[(ei + 1) % n]);
                let d2 = kta_core::geom::dist2(p, cp);
                if d2 >= 900.0 {
                    continue;
                }
                let score = d2 + if faces_road(bi, ei) { 0.0 } else { 350.0 };
                if best.map_or(true, |bb| score < bb.0) {
                    best = Some((score, bi, ei, tt));
                }
            }
        }
        let Some((_, bi, ei, tt)) = best else {
            skipped += 1;
            continue;
        };
        let b = &buildings[bi];
        let n = b.pts.len();
        let (a, c) = (b.pts[ei], b.pts[(ei + 1) % n]);
        let d = [c[0] - a[0], c[1] - a[1]];
        let len = (d[0] * d[0] + d[1] * d[1]).sqrt();
        if len < 1.0 {
            skipped += 1;
            continue;
        }
        let dir = [d[0] / len, d[1] / len];
        let nrm = [dir[1], -dir[0]];
        // Generic shops get a fictional name later (about 4-6 characters).
        let units = if is_brand { char_units(&txt) } else { 3.0 + (hash(*id as u64 ^ 0x77) % 4) as f32 };
        let (cat, brand) = if is_brand { ("brand".to_string(), txt.clone()) } else { (txt.clone(), String::new()) };
        let seed = hash(*id as u64 ^ 0xa5a5);
        let hsh = hash(*id as u64 ^ 0x51ed);
        let vertical = !is_brand && b.height >= 9.0 && hsh % 3 == 0 && units <= 6.0;
        let start_floor = t.get("level").and_then(|v| parse_num(v)).unwrap_or(0.0).max(0.0) as u32;
        if vertical {
            let h = (units * 0.62 + 0.6).min(b.height - 4.5).min(5.5);
            if h < 1.6 || len < 1.6 {
                skipped += 1;
                continue;
            }
            let s = sclamp(tt * len, 0.6, len - 0.6);
            let occ = occupancy.entry((bi, ei)).or_default();
            if occ.iter().any(|&(s0, s1, f)| f == 99 && s > s0 - 2.0 && s < s1 + 2.0) {
                skipped += 1;
                continue;
            }
            occ.push((s, s, 99));
            let li = push_label(&mut labels, Label { kind: "vert", cat: cat.clone(), brand: brand.clone(), fg, bg, w: 0.72, h, seed, floor: 0, tenants: vec![] });
            signs.push(Sign {
                x: a[0] + dir[0] * s + nrm[0] * 0.55,
                z: a[1] + dir[1] * s + nrm[1] * 0.55,
                y: 3.7 + h * 0.5,
                yaw: dir[0].atan2(dir[1]),
                w: 0.72,
                h,
                label: li,
                vertical: true,
                mount: 0,
            });
        } else {
            let mut w = (units * 0.8 + 1.4).max(len * 0.7).clamp(2.4, 10.0);
            if w > len - 0.3 {
                w = len - 0.3;
            }
            if w < 1.2 {
                skipped += 1;
                continue;
            }
            let s = sclamp(tt * len, w * 0.5 + 0.15, len - w * 0.5 - 0.15);
            let hgt = 1.15;
            let occ = occupancy.entry((bi, ei)).or_default();
            let mut floor = start_floor;
            let mut placed = false;
            while floor < 12 {
                // Every floor's sign sits on the band above its windows (the
                // ground fascia included), not across the glass.
                let y = floor as f32 * 3.3 + 3.55;
                if y + hgt * 0.5 > b.height - 0.2 {
                    break;
                }
                let s0 = s - w * 0.5;
                let s1 = s + w * 0.5;
                if !occ.iter().any(|&(o0, o1, f)| f == floor && s0 < o1 + 0.2 && s1 > o0 - 0.2) {
                    occ.push((s0, s1, floor));
                    if floor == 0 {
                        poi_fronts.push((bi, ei));
                        if !is_brand {
                            fronts.push((bi, ei, s, w, cat.clone()));
                        }
                    }
                    let hh = if floor == 0 { hgt } else { 0.95 };
                    let li = push_label(&mut labels, Label { kind: if floor == 0 { "fascia" } else { "upper" }, cat: cat.clone(), brand: brand.clone(), fg, bg, w, h: hh, seed, floor, tenants: vec![] });
                    signs.push(Sign {
                        x: a[0] + dir[0] * s + nrm[0] * 0.25,
                        z: a[1] + dir[1] * s + nrm[1] * 0.25,
                        y,
                        yaw: nrm[0].atan2(nrm[1]),
                        w,
                        h: hh,
                        label: li,
                        vertical: false,
                mount: 0,
                    });
                    if floor == 0 && matches!(brand.as_str(), "GG24" | "CUZ") {
                        // Fabric canopy under the fascia (bronze / dark grey on the real stores).
                        let li = push_label(&mut labels, Label { kind: "awning", cat: "brand".into(), brand: brand.clone(), fg, bg, w: 1.2, h: 0.62, seed, floor: 0, tenants: vec![] });
                        let p = [a[0] + dir[0] * s + nrm[0] * 0.02, a[1] + dir[1] * s + nrm[1] * 0.02];
                        signs.push(Sign { x: p[0], z: p[1], y: 2.66, yaw: nrm[0].atan2(nrm[1]), w: (w - 0.1).min(9.0), h: 1.15, label: li, vertical: false, mount: 2 });
                    }
                    if floor == 0 && brand == "식스텐" {
                        // Printed band over the windows (logo + 삼각김밥 ...), as on the real shop fronts.
                        let li = push_label(&mut labels, Label { kind: "band", cat: "brand".into(), brand: brand.clone(), fg, bg, w, h: 0.4, seed, floor: 0, tenants: vec![] });
                        signs.push(Sign { x: a[0] + dir[0] * s + nrm[0] * 0.31, z: a[1] + dir[1] * s + nrm[1] * 0.31, y: 2.48, yaw: nrm[0].atan2(nrm[1]), w, h: 0.4, label: li, vertical: false, mount: 0 });
                    }
                    if cat == "church" && b.height < 40.0 {
                        roof_cross(&mut labels, &mut signs, b, a, dir, nrm, s);
                    }
                    if floor == 0 && brand == "스타덕스" {
                        let r = 0.45;
                        let sd = if s + w * 0.5 + 0.55 < len - 0.2 {
                            s + w * 0.5 + 0.55
                        } else if s - w * 0.5 - 0.55 > 0.2 {
                            s - w * 0.5 - 0.55
                        } else {
                            -1.0
                        };
                        let (sd, yd) = if sd > 0.0 { (sd, 3.55) } else { (sclamp(s + w * 0.5 - 0.6, 0.6, len - 0.6), 4.75) };
                        if yd + r < b.height - 0.2 {
                            let li = push_label(&mut labels, Label { kind: "disc", cat: "brand".into(), brand: brand.clone(), fg, bg, w: 2.0 * r, h: 2.0 * r, seed, floor: 0, tenants: vec![] });
                            signs.push(Sign { x: a[0] + dir[0] * sd + nrm[0] * 0.62, z: a[1] + dir[1] * sd + nrm[1] * 0.62, y: yd, yaw: dir[0].atan2(dir[1]), w: 2.0 * r, h: 2.0 * r, label: li, vertical: true, mount: 4 });
                        }
                    }
                    placed = true;
                    break;
                }
                floor += 1;
            }
            if !placed {
                skipped += 1;
                continue;
            }
        }
        if is_brand {
            brand_count += 1;
        } else {
            generic_count += 1;
        }
    }


    // A wall carrying a real shop's sign is a shop front, whatever the probe said.
    for &(bi, ei) in &poi_fronts {
        buildings[bi].shop = true;
        if let Some(f) = buildings[bi].street.get_mut(ei) {
            *f = true;
        }
    }
    // ---- Streetscape density pass (generic names only; brands via billboards) ----
    // Category mixes (weights) typical of Hongdae streets.
    const GROUND_DEFAULT: &[(&str, u32)] = &[
        ("cafe", 14), ("restaurant", 12), ("clothes", 10), ("hair", 7), ("bar", 6), ("pocha", 1), ("cosmetics", 5), ("snack", 5),
        ("hof", 4), ("vintage", 4), ("bbq", 4), ("dessert", 4), ("gift", 4), ("photo", 3), ("nail", 3), ("chicken", 3), ("korean", 3),
        ("japanese", 3), ("coinkaraoke", 3), ("realestate", 3), ("ramen", 2), ("chinese", 2), ("bakery", 2), ("karaoke", 2), ("shoes", 2),
        ("phone", 2), ("mart", 2), ("studio", 2), ("arcade", 2), ("izakaya", 2), ("western", 2), ("burger", 2), ("tteokbokki", 2),
        ("pc", 1), ("pharmacy", 1), ("laundry", 1), ("tattoo", 1), ("escape", 1), ("boardgame", 1), ("icecream", 1), ("liquor", 1),
        ("sushi", 1), ("mala", 2), ("vietnamese", 1), ("thai", 1), ("italian", 2), ("mexican", 1), ("indian", 1),
        ("optician", 1), ("books", 1), ("pizza", 1), ("massage", 1),
    ];
    const UPPER_DEFAULT: &[(&str, u32)] = &[
        ("academy", 8), ("music_academy", 6), ("clinic", 6), ("karaoke", 6), ("pc", 6), ("pilates", 5), ("billiards", 5), ("studio", 5),
        ("dentist", 4), ("hof", 4), ("bar", 4), ("roomcafe", 4), ("escape", 4), ("hair", 4), ("cafe", 4), ("realestate", 3), ("coinkaraoke", 3),
        ("manga", 3), ("boardgame", 3), ("nail", 3), ("arcade", 2), ("massage", 2), ("restaurant", 2), ("izakaya", 1),
    ];
    const VERT: &[(&str, u32)] = &[
        ("karaoke", 6), ("pc", 5), ("hof", 5), ("billiards", 4), ("bar", 4), ("club", 2), ("livehall", 2), ("tattoo", 2), ("art_academy", 3), ("dance", 2), ("roomcafe", 3), ("arcade", 3), ("pocha", 1),
        ("restaurant", 4), ("cafe", 3), ("hair", 3), ("clinic", 2), ("dentist", 2), ("academy", 2), ("coinkaraoke", 3),
    ];
    // Real mix from the store register (소상공인시장진흥공단 상가(상권)정보, data-src/biz):
    // ground-floor and upper-floor shops counted by kind and mapped to sign categories.
    // Offices (design, advertising, consulting, architects) mostly show only small window
    // lettering upstairs, drawn as studio signs at a reduced rate.
    const BIZ_MAP: &[(&str, &str)] = &[
        ("카페", "cafe"), ("백반/한정식", "baekban"), ("국밥", "gukbap"), ("해장국", "gukbap"), ("요리 주점", "pocha"), ("일반 유흥 주점", "bar"),
        ("호프", "hof"), ("생맥주", "hof"), ("일식 회/초밥", "sushi"), ("일식 면", "ramen"), ("일식 카레", "japanese"), ("기타 일식", "japanese"),
        ("경양식", "western"), ("파스타", "italian"), ("피자", "pizza"), ("햄버거", "burger"), ("치킨", "chicken"), ("김밥/만두/분식", "snack"),
        ("떡볶이", "tteokbokki"), ("돼지고기", "bbq"), ("소고기", "bbq"), ("곱창", "bbq"), ("빵/도넛", "bakery"), ("아이스크림", "icecream"),
        ("기타 비알코올", "dessert"), ("중국집", "chinese"), ("마라탕", "mala"), ("베트남", "vietnamese"), ("태국", "thai"), ("인도", "indian"),
        ("멕시코", "mexican"), ("국수/칼국수", "korean"), ("기타 한식", "restaurant"), ("미용실", "hair"), ("네일숍", "nail"), ("피부 관리실", "massage"),
        ("마사지", "massage"), ("화장품", "cosmetics"), ("의류 소매", "clothes"), ("신발", "shoes"), ("액세서리/잡화", "gift"), ("중고 의류", "vintage"),
        ("부동산 중개", "realestate"), ("사진촬영", "photo"), ("노래방", "karaoke"), ("코인", "coinkaraoke"), ("PC방", "pc"), ("당구장", "billiards"),
        ("방탈출", "escape"), ("보드게임", "boardgame"), ("만화방", "manga"), ("오락", "arcade"), ("슈퍼마켓", "mart"), ("약국", "pharmacy"),
        ("안경", "optician"), ("서점", "books"), ("세탁", "laundry"), ("문신", "tattoo"), ("휴대폰", "phone"), ("통신기기", "phone"),
        ("입시·교과학원", "academy"), ("외국어학원", "academy"), ("음악학원", "music_academy"), ("미술학원", "academy"), ("기술/직업 훈련학원", "academy"),
        ("필라테스", "pilates"), ("요가", "pilates"), ("헬스", "pilates"), ("의원", "clinic"), ("치과", "dentist"), ("한의원", "clinic"),
        ("주류 소매", "liquor"), ("시각 디자인", "studio"), ("광고 대행", "studio"), ("인테리어 디자인", "studio"), ("제품 디자인", "studio"),
        ("패션/섬유", "studio"), ("건축 설계", "studio"), ("녹음", "studio"),
    ];
    // One mix per area: the fronts of each area are drawn from its own register rows.
    let n_areas = CENTRES.with(|c| c.borrow().len());
    let area_name = |a: usize| CENTRES.with(|c| c.borrow()[a].0);
    let mut mix_g: Vec<HashMap<&'static str, u32>> = vec![HashMap::new(); n_areas];
    let mut mix_u: Vec<HashMap<&'static str, u32>> = vec![HashMap::new(); n_areas];
    if let Ok(txt) = std::fs::read_to_string(&biz_path) {
        for line in txt.lines().filter(|l| !l.starts_with('#')) {
            let f: Vec<&str> = line.split('\t').collect();
            if f.len() < 7 {
                continue;
            }
            // Rows of the map only: the register extract covers the whole box around it.
            let ai = match (f[0].parse::<f64>(), f[1].parse::<f64>()) {
                (Ok(lat), Ok(lon)) if inside(pr.p(lat, lon)) => area_ix(pr.p(lat, lon)),
                (Ok(_), Ok(_)) => continue,
                _ => 0,
            };
            // An area's own trades already stand at their registered positions (above).
            if signature_kind(area_name(ai), f[4], f[5]).is_some() {
                continue;
            }
            let Some(&(_, key)) = BIZ_MAP.iter().find(|(pat, _)| f[4].contains(pat)) else { continue };
            let floor = f[6].trim();
            let upstairs = floor.parse::<i32>().map_or(false, |n| n >= 2);
            // Offices upstairs: about one in three shows lettering worth a sign.
            let w = if key == "studio" { 1 } else { 3 };
            *(if upstairs { mix_u[ai].entry(key) } else { mix_g[ai].entry(key) }).or_insert(0) += w;
        }
    }
    let mut ground_w: Vec<Vec<(&'static str, u32)>> = Vec::new();
    let mut upper_w: Vec<Vec<(&'static str, u32)>> = Vec::new();
    for ai in 0..n_areas {
        let (mut g, mut u) = (std::mem::take(&mut mix_g[ai]), std::mem::take(&mut mix_u[ai]));
        // Trades the register files under a general kind or does not hold at all: self-photo
        // booths (under 사진촬영업), tattoo studios (not a registrable trade), clubs and live
        // clubs (주점), record shops, tarot. A handful of each among the generated fronts, so
        // the streets between the registered ones read as Hongdae too. This part is a
        // judgement, not a count.
        if area_name(ai) == "hongdae" && !g.is_empty() {
            for (k, w) in [("photobooth", 24), ("vintage", 12), ("tattoo", 9), ("club", 6), ("livehall", 9), ("record", 6), ("tarot", 6), ("artshop", 3)] {
                *g.entry(k).or_insert(0) += w;
            }
            for (k, w) in [("tattoo", 12), ("art_academy", 9), ("dance", 9), ("tarot", 6), ("guesthouse", 9), ("livehall", 3)] {
                *u.entry(k).or_insert(0) += w;
            }
        }
        let mut gv: Vec<(&'static str, u32)> = g.into_iter().collect();
        let mut uv: Vec<(&'static str, u32)> = u.into_iter().collect();
        gv.sort();
        uv.sort();
        eprintln!("store register mix ({}): ground {:?}", area_name(ai), { let mut t = gv.clone(); t.sort_by(|a, b| b.1.cmp(&a.1)); t.truncate(12); t });
        // Too few rows to speak for an area (a strip of a neighbouring register): the default mix.
        ground_w.push(if gv.iter().map(|x| x.1).sum::<u32>() < 600 { GROUND_DEFAULT.to_vec() } else { gv });
        upper_w.push(if uv.iter().map(|x| x.1).sum::<u32>() < 300 { UPPER_DEFAULT.to_vec() } else { uv });
    }
    fn wpick(list: &[(&'static str, u32)], r: f32) -> &'static str {
        let total: u32 = list.iter().map(|x| x.1).sum();
        let mut v = (r * total as f32) as u32;
        for &(k, w) in list {
            if v < w {
                return k;
            }
            v -= w;
        }
        list[0].0
    }
    /// Shared artwork pools for density signs: a design is reused only where
    /// its other copies are far away (out of sight), which keeps the sign
    /// atlas bounded while every shop front still gets a sign.
    struct Pool {
        ix: Vec<u16>,
        uses: Vec<Vec<P2>>,
        h: u64,
    }
    impl Pool {
        fn pick(&mut self, p: P2) -> usize {
            let mut best = (0usize, -1.0f32);
            for _ in 0..28 {
                self.h = hash(self.h);
                let k = (self.h % self.ix.len() as u64) as usize;
                let dmin = self.uses[k].iter().map(|q| kta_core::geom::dist2(p, *q)).fold(f32::MAX, f32::min);
                if dmin > 280.0 * 280.0 {
                    best = (k, dmin);
                    break;
                }
                if dmin > best.1 {
                    best = (k, dmin);
                }
            }
            self.uses[best.0].push(p);
            best.0
        }
    }
    let make_pool = |labels: &mut Vec<Label>, kind: &'static str, n: usize, list: &[(&'static str, u32)], w: f32, hs: &[f32], salt: u64| -> Pool {
        let mut ix = Vec::new();
        let mut h = salt;
        for k in 0..n {
            h = hash(h);
            let cat = wpick(list, (h % 10_000) as f32 / 10_000.0);
            let hh = hs[k % hs.len()];
            ix.push(push_label(labels, Label { kind, cat: cat.into(), brand: String::new(), fg: "", bg: "", w, h: hh, seed: hash(h ^ 0xfeed) % 4_294_967_296, floor: 1, tenants: vec![] }));
        }
        Pool { uses: vec![Vec::new(); ix.len()], ix, h: salt ^ 0x1234 }
    };
    // Pools per area: the made-up names on the fronts carry the area's own place names.
    let (mut pools_f, mut pools_u, mut pools_s, mut pools_v) = (Vec::new(), Vec::new(), Vec::new(), Vec::new());
    for ai in 0..n_areas {
        CUR_AREA.with(|c| c.set(ai as u8));
        let k = ai as u64 * 0x9e37;
        // The extent areas are many and share the atlas: a quarter of the designs each (a design
        // still never repeats within sight; the pool just reuses it sooner).
        let q = if CENTRES.with(|c| c.borrow()[ai].3) { 4 } else { 1 };
        pools_f.push(make_pool(&mut labels, "fascia", 140 * q, &ground_w[ai], 6.5, &[1.15], 0xf1 + k));
        pools_u.push(make_pool(&mut labels, "upper", 55 * q, &upper_w[ai], 6.0, &[0.95], 0xf2 + k));
        pools_s.push(make_pool(&mut labels, "sheet", 40 * q, &upper_w[ai], 6.0, &[0.95], 0xf5 + k));
        pools_v.push(make_pool(&mut labels, "vert", 50 * q, VERT, 0.72, &[2.6, 3.2, 3.8, 4.4], 0xf3 + k));
    }
    let ads: [(&str, &str, &str); 12] = [
        ("기가커피", "#3A2416", "#FFD400"), ("라떼", "#FFFFFF", "#DA291C"), ("심송", "#FFFFFF", "#1428A0"),
        ("CUZ", "#FFFFFF", "#652F8D"), ("스타덕스", "#FFFFFF", "#00704A"), ("농담식품 매운라면", "#FFFFFF", "#C8102E"),
        ("참아슬", "#FFFFFF", "#0B6E4F"), ("다음처럼", "#FFFFFF", "#1D4E9E"), ("올리브올드", "#FFFFFF", "#8DC63F"),
        ("꾸팡", "#FFFFFF", "#E8501E"), ("배달의겨레", "#FFFFFF", "#2AC1BC"), ("코코아T", "#1A1A1A", "#FFE000"),
    ];
    let mut extra_n = 0usize;
    let mut ground_n = 0usize;
    for bi in 0..buildings.len() {
        let b = &buildings[bi];
        if !b.shop {
            continue;
        }
        let ai = area_ix(b.pts[0]);
        CUR_AREA.with(|c| c.set(ai as u8));
        let (pool_f, pool_u, pool_s, pool_v) = (&mut pools_f[ai], &mut pools_u[ai], &mut pools_s[ai], &mut pools_v[ai]);
        let upper: &[(&'static str, u32)] = &upper_w[ai];
        let n = b.pts.len();
        let lv = b.levels as u32;
        let mut h = hash(bi as u64 * 31 + 7);
        let mut rnd = || {
            h = hash(h);
            (h % 10_000) as f32 / 10_000.0
        };
        // Longest street-facing edge carries the upper-floor signage.
        let mut main_edge: Option<(usize, f32)> = None;
        for ei in 0..n {
            if !b.street[ei] {
                continue;
            }
            let (a, c) = (b.pts[ei], b.pts[(ei + 1) % n]);
            let d = [c[0] - a[0], c[1] - a[1]];
            let len = (d[0] * d[0] + d[1] * d[1]).sqrt();
            if main_edge.map_or(true, |m| len > m.1) {
                main_edge = Some((ei, len));
            }
            if len < 3.2 {
                continue;
            }
            let dir = [d[0] / len, d[1] / len];
            let nrm = [dir[1], -dir[0]];
            // Ground floor: one fascia per shop bay (4-8 m), unless a POI sign is there.
            let bays = ((len / 6.0).round() as usize).max(1);
            let bw = len / bays as f32;
            for k in 0..bays {
                let s = bw * (k as f32 + 0.5);
                let w = (bw - 0.45).clamp(2.2, 9.0).min(len - 0.3);
                let occ = occupancy.entry((bi, ei)).or_default();
                if occ.iter().any(|&(o0, o1, f)| f == 0 && s - w * 0.5 < o1 + 0.2 && s + w * 0.5 > o0 - 0.2) {
                    continue;
                }
                if rnd() < 0.06 {
                    // Empty unit: roller shutter down (mount 6 = shutter model, no artwork).
                    let p = [a[0] + dir[0] * s + nrm[0] * 0.16, a[1] + dir[1] * s + nrm[1] * 0.16];
                    signs.push(Sign { x: p[0], z: p[1], y: 0.0, yaw: nrm[0].atan2(nrm[1]), w: w.min(len - 0.3), h: 2.7, label: 0, vertical: false, mount: 6 });
                    continue;
                }
                occ.push((s - w * 0.5, s + w * 0.5, 0));
                let p = [a[0] + dir[0] * s + nrm[0] * 0.25, a[1] + dir[1] * s + nrm[1] * 0.25];
                let k = pool_f.pick(p);
                let li = pool_f.ix[k];
                signs.push(Sign { x: p[0], z: p[1], y: 3.55, yaw: nrm[0].atan2(nrm[1]), w, h: 1.15, label: li, vertical: false, mount: 0 });
                fronts.push((bi, ei, s, w, labels[li as usize].cat.clone()));
                ground_n += 1;
            }
        }
        let Some((ei, len)) = main_edge else { continue };
        if lv < 3 || len < 3.0 {
            continue;
        }
        let (a, c) = (b.pts[ei], b.pts[(ei + 1) % n]);
        let d = [c[0] - a[0], c[1] - a[1]];
        let dir = [d[0] / len, d[1] / len];
        let nrm = [dir[1], -dir[0]];
        // Upper-floor horizontal signs and window lettering.
        let k = 1 + (rnd() * (lv.min(5) - 1) as f32) as u32;
        for _ in 0..k {
            let floor = 1 + (rnd() * (lv - 1) as f32) as u32;
            let w = (4.4f32).max(len * (0.45 + rnd() * 0.3)).min(len - 0.4).min(9.0);
            if w < 1.5 {
                continue;
            }
            let s = sclamp(rnd() * len, w * 0.5 + 0.2, len - w * 0.5 - 0.2);
            // Window lettering goes on the glass; panels on the band above the windows.
            let sheet = rnd() < 0.42;
            let y = floor as f32 * 3.3 + if sheet { 1.75 } else { 3.55 };
            if y + 0.6 > b.height - 0.1 {
                continue;
            }
            let occ = occupancy.entry((bi, ei)).or_default();
            if occ.iter().any(|&(o0, o1, f)| f == floor && s - w * 0.5 < o1 + 0.2 && s + w * 0.5 > o0 - 0.2) {
                continue;
            }
            occ.push((s - w * 0.5, s + w * 0.5, floor));
            let p = [a[0] + dir[0] * s + nrm[0] * 0.25, a[1] + dir[1] * s + nrm[1] * 0.25];
            let li = if sheet {
                let k = pool_s.pick(p);
                pool_s.ix[k]
            } else {
                let k = pool_u.pick(p);
                pool_u.ix[k]
            };
            signs.push(Sign { x: p[0], z: p[1], y, yaw: nrm[0].atan2(nrm[1]), w, h: 0.95, label: li, vertical: false, mount: 0 });
            extra_n += 1;
        }
        // Top-floor church with its rooftop neon cross.
        if lv >= 4 && lv <= 9 && rnd() < 0.035 {
            let floor = lv - 2;
            let w = (len * 0.5).clamp(3.0, 5.5).min(len - 0.4);
            let y = floor as f32 * 3.3 + 3.55;
            let s = len * 0.5;
            let occ = occupancy.entry((bi, ei)).or_default();
            if w > 2.0 && y + 0.6 < b.height && !occ.iter().any(|&(o0, o1, f)| f == floor && s - w * 0.5 < o1 + 0.2 && s + w * 0.5 > o0 - 0.2) {
                occ.push((s - w * 0.5, s + w * 0.5, floor));
                let li = push_label(&mut labels, Label { kind: "upper", cat: "church".into(), brand: String::new(), fg: "", bg: "", w, h: 0.95, seed: (rnd() * 4.0e9) as u64, floor, tenants: vec![] });
                signs.push(Sign { x: a[0] + dir[0] * s + nrm[0] * 0.25, z: a[1] + dir[1] * s + nrm[1] * 0.25, y, yaw: nrm[0].atan2(nrm[1]), w, h: 0.95, label: li, vertical: false, mount: 0 });
                roof_cross(&mut labels, &mut signs, b, a, dir, nrm, s);
                extra_n += 1;
            }
        }
        // Projecting signs at an edge end: a tenant directory column (one panel
        // per floor, very common on Korean mixed-use buildings) or single signs.
        if rnd() < 0.62 {
            let s = if rnd() < 0.5 { 0.7 } else { len - 0.7 };
            if rnd() < 0.5 && lv >= 4 {
                let floors = (lv - 1).min(5);
                let mut tenants = Vec::new();
                for _ in 0..floors {
                    tenants.push(wpick(upper, rnd()));
                }
                let y0 = 3.75;
                let hh = (floors as f32 * 3.3 - 0.5).min(b.height - y0 - 0.4);
                if hh > 2.5 {
                    let li = push_label(&mut labels, Label { kind: "stack", cat: "stack".into(), brand: String::new(), fg: "", bg: "", w: 1.05, h: hh, seed: (rnd() * 4.0e9) as u64, floor: 1, tenants });
                    signs.push(Sign { x: a[0] + dir[0] * s + nrm[0] * 0.75, z: a[1] + dir[1] * s + nrm[1] * 0.75, y: y0 + hh * 0.5, yaw: dir[0].atan2(dir[1]), w: 1.05, h: hh, label: li, vertical: true, mount: 0 });
                    extra_n += 1;
                }
            } else {
                let mut y0 = 3.9;
                for _ in 0..(1 + (rnd() < 0.4) as u32) {
                    let p = [a[0] + dir[0] * s + nrm[0] * 0.6, a[1] + dir[1] * s + nrm[1] * 0.6];
                    let k = pool_v.pick(p);
                    let li = pool_v.ix[k];
                    let hh = labels[li as usize].h;
                    if y0 + hh > b.height - 0.3 {
                        pool_v.uses[k].pop();
                        break;
                    }
                    signs.push(Sign { x: p[0], z: p[1], y: y0 + hh * 0.5, yaw: dir[0].atan2(dir[1]), w: 0.72, h: hh, label: li, vertical: true, mount: 0 });
                    y0 += hh + 0.25;
                    extra_n += 1;
                }
            }
        }
        // Vacancy banners (임대) on some upper floors.
        if rnd() < 0.045 {
            let floor = 1 + (rnd() * (lv - 1) as f32) as u32;
            let w = (len * 0.6).clamp(3.0, 6.0).min(len - 0.4);
            let y = floor as f32 * 3.3 + 1.4;
            let s = len * (0.3 + rnd() * 0.4);
            let occ = occupancy.entry((bi, ei)).or_default();
            if w > 2.0 && y + 0.6 < b.height && !occ.iter().any(|&(o0, o1, f)| f == floor && s - w * 0.5 < o1 + 0.2 && s + w * 0.5 > o0 - 0.2) {
                occ.push((s - w * 0.5, s + w * 0.5, floor));
                let li = push_label(&mut labels, Label { kind: "banner", cat: "rent".into(), brand: String::new(), fg: "", bg: "", w, h: 0.9, seed: (rnd() * 4.0e9) as u64, floor, tenants: vec![] });
                signs.push(Sign { x: a[0] + dir[0] * s + nrm[0] * 0.12, z: a[1] + dir[1] * s + nrm[1] * 0.12, y, yaw: nrm[0].atan2(nrm[1]), w, h: 0.9, label: li, vertical: false, mount: 0 });
                extra_n += 1;
            }
        }
    }
    eprintln!("density pass: ground fascia +{}, upper/projecting/banners +{}", ground_n, extra_n);

    // ---- Shop-front extras: window decals, awnings, standing light boxes ----
    // Pools per trade group so a café never shows a dental-clinic decal.
    fn group_of(cat: &str) -> &'static str {
        match cat {
            "cafe" | "dessert" | "bakery" | "icecream" => "cafe",
            "restaurant" | "korean" | "baekban" | "gukbap" | "bbq" | "snack" | "tteokbokki" | "chicken" | "japanese" | "ramen" | "izakaya" | "sushi" | "chinese"
            | "mala" | "vietnamese" | "thai" | "italian" | "pizza" | "western" | "mexican" | "indian" | "burger" | "pocha" => "food",
            "hof" | "bar" | "club" | "livehall" | "liquor" => "bar",
            "clothes" | "vintage" | "shoes" | "gift" | "cosmetics" | "books" | "stationery" | "music" | "mart" | "phone" | "optician" | "tattoo" | "artshop" | "toy" | "record" | "flower"
            | "jewelry" | "fabric" | "bag" | "kitchen" | "lighting" | "tools" | "souvenir" => "retail",
            _ => "service",
        }
    }
    let group_pool = |labels: &mut Vec<Label>, kind: &'static str, group: &'static str, n: usize, w: f32, h: f32, salt: u64| -> Pool {
        let mut ix = Vec::new();
        let mut hh = salt;
        for _ in 0..n {
            hh = hash(hh);
            ix.push(push_label(labels, Label { kind, cat: group.into(), brand: String::new(), fg: "", bg: "", w, h, seed: hh % 4_294_967_296, floor: 0, tenants: vec![] }));
        }
        Pool { uses: vec![Vec::new(); ix.len()], ix, h: salt ^ 0x5678 }
    };
    let groups = ["cafe", "food", "bar", "retail", "service"];
    let mut decal_pools: Vec<Pool> = groups.iter().enumerate().map(|(k, g)| group_pool(&mut labels, "decal", g, [40, 50, 24, 44, 36][k], 1.7, 0.55, 0xd0 + k as u64)).collect();
    let mut stand_pools: Vec<Pool> = groups.iter().enumerate().map(|(k, g)| group_pool(&mut labels, "stand", g, [26, 34, 16, 14, 14][k], 0.58, 1.05, 0x5a + k as u64)).collect();
    let mut awning_pools: Vec<Pool> = ["cafe", "food", "retail"].iter().enumerate().map(|(k, g)| group_pool(&mut labels, "awning", g, [26, 26, 14][k], 1.2, 0.62, 0xa0 + k as u64)).collect();
    let (mut n_decal, mut n_awning, mut n_stand) = (0usize, 0usize, 0usize);
    for (fi, (bi, ei, s, w, cat)) in fronts.iter().enumerate() {
        let b = &buildings[*bi];
        let n = b.pts.len();
        let (a, c) = (b.pts[*ei], b.pts[(*ei + 1) % n]);
        let d = [c[0] - a[0], c[1] - a[1]];
        let len = (d[0] * d[0] + d[1] * d[1]).sqrt();
        if len < 2.0 {
            continue;
        }
        let dir = [d[0] / len, d[1] / len];
        let nrm = [dir[1], -dir[0]];
        let g = group_of(cat);
        let gi = groups.iter().position(|x| *x == g).unwrap();
        let mut h = hash(fi as u64 * 977 + 13);
        let mut rnd = || {
            h = hash(h);
            (h % 10_000) as f32 / 10_000.0
        };
        let at = |sv: f32, out: f32| [a[0] + dir[0] * sv + nrm[0] * out, a[1] + dir[1] * sv + nrm[1] * out];
        let face_yaw = nrm[0].atan2(nrm[1]);
        // Awning under the fascia: cafés, bakeries, some restaurants and shops.
        let p_awn = match g { "cafe" => 0.34, "food" => 0.16, "retail" => 0.12, _ => 0.0 };
        let awning = rnd() < p_awn && *w >= 2.4;
        if awning {
            let ai = match g { "cafe" => 0, "food" => 1, _ => 2 };
            let aw = (*w - 0.2).min(7.0);
            let p = at(*s, 0.02);
            let k = awning_pools[ai].pick(p);
            let li = awning_pools[ai].ix[k];
            signs.push(Sign { x: p[0], z: p[1], y: 2.64, yaw: face_yaw, w: aw, h: 1.0, label: li, vertical: false, mount: 2 });
            n_awning += 1;
        }
        // Window lettering on the shop glass (one or two panes).
        if rnd() < 0.55 {
            let count = if *w > 5.0 && rnd() < 0.4 { 2 } else { 1 };
            for j in 0..count {
                let sv = if count == 1 { *s + (rnd() - 0.5) * (*w * 0.3) } else { *s + (j as f32 - 0.5) * *w * 0.5 };
                let dw = (1.7f32).min(*w * 0.42);
                if dw < 0.9 {
                    continue;
                }
                let y = if awning { 1.55 } else { 1.75 + rnd() * 0.3 };
                let p = at(sv, 0.035);
                let k = decal_pools[gi].pick(p);
                let li = decal_pools[gi].ix[k];
                signs.push(Sign { x: p[0], z: p[1], y, yaw: face_yaw, w: dw, h: dw * 0.55 / 1.7, label: li, vertical: false, mount: 1 });
                n_decal += 1;
            }
        }
        // Standing light box on the pavement by the door.
        let p_stand = match g { "food" => 0.42, "cafe" => 0.36, "bar" => 0.4, "retail" => 0.12, _ => 0.18 };
        if rnd() < p_stand {
            let side = if rnd() < 0.5 { -1.0 } else { 1.0 };
            let sv = sclamp(*s + side * (*w * 0.5 - 0.45), 0.5, len - 0.5);
            let p = at(sv, 1.05);
            let k = stand_pools[gi].pick(p);
            let li = stand_pools[gi].ix[k];
            signs.push(Sign { x: p[0], z: p[1], y: 0.06 + 1.05 * 0.5, yaw: dir[0].atan2(dir[1]), w: 0.58, h: 1.05, label: li, vertical: true, mount: 3 });
            n_stand += 1;
        }
    }
    eprintln!("shop fronts: {} (decals {}, awnings {}, standing boards {})", fronts.len(), n_decal, n_awning, n_stand);
    // Rooftop billboards on taller buildings along major roads.
    let mut cand: Vec<(f32, usize, usize)> = Vec::new();
    for (bi, b) in buildings.iter().enumerate() {
        if b.height < 16.0 {
            continue;
        }
        let n = b.pts.len();
        for ei in 0..n {
            let (a, c) = (b.pts[ei], b.pts[(ei + 1) % n]);
            let d = [c[0] - a[0], c[1] - a[1]];
            let len = (d[0] * d[0] + d[1] * d[1]).sqrt();
            if len < 7.0 {
                continue;
            }
            let nrm = [d[1] / len, -d[0] / len];
            let mid = [a[0] + d[0] * 0.5 + nrm[0] * 4.0, a[1] + d[1] * 0.5 + nrm[1] * 4.0];
            let (dist, rk) = road_dist(mid);
            if dist < 5.0 && matches!(rk, road::PRIMARY | road::SECONDARY) {
                cand.push((b.height + len * 0.1, bi, ei));
            }
        }
    }
    cand.sort_by(|x, y| y.0.partial_cmp(&x.0).unwrap());
    let mut used: HashMap<usize, ()> = HashMap::new();
    let mut boards = 0usize;
    for &(_, bi, ei) in &cand {
        if boards >= 14 || used.contains_key(&bi) {
            continue;
        }
        used.insert(bi, ());
        let b = &buildings[bi];
        let n = b.pts.len();
        let (a, c) = (b.pts[ei], b.pts[(ei + 1) % n]);
        let d = [c[0] - a[0], c[1] - a[1]];
        let len = (d[0] * d[0] + d[1] * d[1]).sqrt();
        let nrm = [d[1] / len, -d[0] / len];
        let (txt, fg, bg) = ads[boards % ads.len()];
        let w = (len * 0.8).min(13.0);
        let hh = 3.2;
        let li = push_label(&mut labels, Label { kind: "board", cat: "brand".into(), brand: txt.to_string(), fg, bg, w, h: hh, seed: hash(bi as u64 ^ 0xb0), floor: 0, tenants: vec![] });
        signs.push(Sign {
            x: a[0] + d[0] * 0.5 - nrm[0] * 0.4,
            z: a[1] + d[1] * 0.5 - nrm[1] * 0.4,
            y: b.height + 1.4 + hh * 0.5,
            yaw: nrm[0].atan2(nrm[1]),
            w,
            h: hh,
            label: li,
            vertical: false,
                mount: 0,
        });
        boards += 1;
    }
    eprintln!("rooftop billboards {}", boards);
    // Subway exit number signs above the open end of each entrance canopy.
    for e in &entrances {
        if e.exit_no == 0 {
            continue;
        }
        let (fx, fz) = (e.yaw.sin(), e.yaw.cos());
        let li = push_label(&mut labels, Label { kind: "exit", cat: "exit".into(), brand: e.exit_no.to_string(), fg: "", bg: "", w: 1.9, h: 0.6, seed: e.exit_no as u64, floor: 0, tenants: vec![] });
        // On the canopy's front fascia (see web/src/render/entrance.ts).
        let o = kta_core::subway::ENT_OPEN_LEN * 0.5 + 0.9;
        signs.push(Sign { x: e.x - fx * o, y: 3.06, z: e.z - fz * o, yaw: e.yaw + std::f32::consts::PI, w: 1.9, h: 0.6, label: li, vertical: false, mount: 0 });
    }

    // Nothing else stands in a stair opening or on its parapets (A-boards, shop signs that
    // stick out from a wall close by).
    {
        use kta_core::subway::{ENT_HALF_W, ENT_OPEN_LEN, ENT_WALL};
        let before = signs.len();
        signs.retain(|g| {
            labels[g.label as usize].kind == "exit"
                || !entrances.iter().any(|e| {
                    let (sn, cs) = e.yaw.sin_cos();
                    let (dx, dz) = (g.x - e.x, g.z - e.z);
                    (dx * cs - dz * sn).abs() < ENT_HALF_W + ENT_WALL + 0.4 && (dx * sn + dz * cs).abs() < ENT_OPEN_LEN * 0.5 + ENT_WALL + 0.4
                })
        });
        eprintln!("signs dropped from subway openings: {}", before - signs.len());
    }
    // ---- Signs must not overlap on a facade: keep the first placed (real shops, then the
    // density pass) and drop later signs whose rectangles collide on the same wall plane.
    {
        let before = signs.len();
        let mut grid: HashMap<(i32, i32), Vec<usize>> = HashMap::new();
        let mut kept: Vec<Sign> = Vec::with_capacity(signs.len());
        for sg in signs.drain(..) {
            let (sn, cs) = sg.yaw.sin_cos();
            let tan = [cs, -sn];
            let key = ((sg.x / 6.0).floor() as i32, (sg.z / 6.0).floor() as i32);
            let mut clash = false;
            'outer: for dx in -1..=1 {
                for dz in -1..=1 {
                    if let Some(list) = grid.get(&(key.0 + dx, key.1 + dz)) {
                        for &j in list {
                            let o = &kept[j];
                            // Same facing (within ~10 degrees) and on the same plane (within 0.35 m).
                            let dyaw = ((o.yaw - sg.yaw + std::f32::consts::PI).rem_euclid(std::f32::consts::TAU) - std::f32::consts::PI).abs();
                            if dyaw > 0.18 {
                                continue;
                            }
                            let d = [o.x - sg.x, o.z - sg.z];
                            let off = d[0] * sn + d[1] * cs;
                            if off.abs() > 0.35 {
                                continue;
                            }
                            let along = d[0] * tan[0] + d[1] * tan[1];
                            let (aw, ah) = (sg.w, sg.h);
                            let (bw, bh) = (o.w, o.h);
                            let ox = (aw + bw) * 0.5 - along.abs();
                            let oy = (ah + bh) * 0.5 - (o.y - sg.y).abs();
                            if ox > 0.05 && oy > 0.05 {
                                clash = true;
                                break 'outer;
                            }
                        }
                    }
                }
            }
            if !clash {
                grid.entry(key).or_default().push(kept.len());
                kept.push(sg);
            }
        }
        signs = kept;
        eprintln!("sign overlap pass: dropped {} of {}", before - signs.len(), before);
    }

    // ---- Street trees: surveyed positions and species (서울시 가로수 위치정보) ----
    // tools/asset-pipeline/fetch_trees.sh writes the TSV (lat, lon, species, ...).
    // Without it the prop placer falls back to procedural ginkgo rows.
    let tree_path = args.get(6).cloned().unwrap_or_else(|| format!("data-src/trees/{}_trees.tsv", region));
    let mut trees: Vec<Tree> = Vec::new();
    if let Ok(txt) = std::fs::read_to_string(&tree_path) {
        let mut seen: HashMap<(i32, i32), ()> = HashMap::new();
        for line in txt.lines() {
            if line.starts_with('#') {
                continue;
            }
            let f: Vec<&str> = line.split('\t').collect();
            if f.len() < 3 {
                continue;
            }
            let (Ok(lat), Ok(lon)) = (f[0].parse::<f64>(), f[1].parse::<f64>()) else { continue };
            let p = pr.p(lat, lon);
            // Only where the OSM extract has streets around the tree.
            if !inside(p) || lat < bbox.0 || lat > bbox.1 || lon < bbox.2 || lon > bbox.3 {
                continue;
            }
            // The register lists a few trees twice (same spot, two managers).
            if seen.insert(((p[0] * 2.0).round() as i32, (p[1] * 2.0).round() as i32), ()).is_some() {
                continue;
            }
            let sp = f[2];
            let species = if sp.starts_with("은행나무") {
                species::GINKGO
            } else if sp.contains("버즘") || sp.contains("플라타너스") {
                species::PLANE
            } else if sp.starts_with("느티") {
                species::ZELKOVA
            } else if sp.starts_with("이팝") {
                species::FRINGE
            } else if sp.contains("벚") || sp.starts_with("살구") || sp.starts_with("매화") {
                species::CHERRY
            } else if sp.starts_with("회화") {
                species::PAGODA
            } else if sp.contains("소나무") || sp.contains("향나무") || sp.contains("주목") {
                species::PINE
            } else if sp.contains("단풍") || sp.starts_with("복자기") {
                species::MAPLE
            } else {
                species::OTHER
            };
            let h = hash(((p[0] * 20.0) as i64 as u64) << 20 ^ (p[1] * 20.0) as i64 as u64);
            trees.push(Tree { x: p[0], z: p[1], species, size: (h % 256) as u8 });
        }
        eprintln!("street trees: {} from {}", trees.len(), tree_path);
    }

    // ---- Median bus lanes: continuous corridor from the OSM pieces ----
    median_bus_corridor(&mut roads);

    // ---- Bus stops: snapped to the kerb of the nearest carriageway ----
    // Two passes: the median platforms decide where the carriageways beside the bus lanes
    // run (they are pushed clear of lanes and platforms), then the kerbside stops are
    // placed against the moved kerbs.
    let mut stops: Vec<Stop> = Vec::new();
    for pass in 0..2 {
    stops.clear();
    let nearest_carriageway = |p: P2| -> Option<(f32, P2, P2, &Road)> {
        let mut best: Option<(f32, P2, P2, &Road)> = None;
        for r in &roads {
            let base = r.kind & !data::ONEWAY;
            if !matches!(base, road::PRIMARY | road::SECONDARY | road::TERTIARY | road::LINK | road::RESIDENTIAL | road::BUS) {
                continue;
            }
            for s in r.pts.windows(2) {
                let (c, _) = closest_on_segment(p, s[0], s[1]);
                // Distance to the carriageway edge, not the centreline.
                let d = kta_core::geom::dist2(p, c).sqrt() - r.width * 0.5;
                let l = kta_core::geom::dist2(s[0], s[1]).sqrt().max(1e-3);
                let dir = [(s[1][0] - s[0][0]) / l, (s[1][1] - s[0][1]) / l];
                if best.map_or(true, |b| d < b.0) {
                    best = Some((d, c, dir, r));
                }
            }
        }
        best
    };
    // Nearest median busway centreline (OSM highway=busway) within 11 m.
    let nearest_busway = |p: P2| -> Option<(f32, P2, P2, &Road)> {
        let mut best: Option<(f32, P2, P2, &Road)> = None;
        for r in roads.iter().filter(|r| r.kind & !data::ONEWAY == road::BUS) {
            for s in r.pts.windows(2) {
                let (c, _) = closest_on_segment(p, s[0], s[1]);
                let d = kta_core::geom::dist2(p, c).sqrt();
                let l = kta_core::geom::dist2(s[0], s[1]).sqrt().max(1e-3);
                if d < 11.0 && best.map_or(true, |b| d < b.0) {
                    best = Some((d, c, [(s[1][0] - s[0][0]) / l, (s[1][1] - s[0][1]) / l], r));
                }
            }
        }
        best
    };
    // Distance of each median stop to its busway (merge keeps the closest).
    let mut stop_bd: Vec<f32> = Vec::new();
    for (lat, lon, name, shelter) in &stop_nodes {
        let p = pr.p(*lat, *lon);
        if !inside(p) {
            continue;
        }
        // Stops named after a station exit (…출구) are kerbside, even next to the bus lane.
        let bus = if name.contains("출구") { None } else { nearest_busway(p) };
        let bd = bus.map_or(f32::MAX, |b| b.0);
        let Some((_, c, dir, r)) = bus.or_else(|| nearest_carriageway(p)) else { continue };
        let base = r.kind & !data::ONEWAY;
        let nrm = [dir[1], -dir[0]];
        let side = if (p[0] - c[0]) * nrm[0] + (p[1] - c[1]) * nrm[1] >= 0.0 { 1.0 } else { -1.0 };
        let half = r.width * 0.5;
        let (kind, off) = if base == road::BUS {
            // 홍대입구 median stop: 스마트쉘터 since 2021-08-27 (서울시 미디어허브).
            (if name.contains("홍대입구") { stop::MEDIAN_SMART } else { stop::MEDIAN }, half + 1.6)
        } else {
            let main = matches!(base, road::PRIMARY | road::SECONDARY | road::TERTIARY);
            let k = match shelter {
                Some(true) => stop::SHELTER,
                Some(false) => stop::POLE,
                None if main => stop::SHELTER,
                None => stop::POLE,
            };
            (k, half + if k == stop::POLE { 0.5 } else { 1.5 })
        };
        let q = [c[0] + nrm[0] * side * off, c[1] + nrm[1] * side * off];
        // Face the bus: towards the carriageway.
        let face = [-nrm[0] * side, -nrm[1] * side];
        let yaw = face[0].atan2(face[1]);
        // OSM often has the platform and the pole a few metres apart: keep one.
        // A median platform is one per direction (several nodes along it).
        let same_dir = |s: &Stop| (((s.yaw - yaw + std::f32::consts::PI).rem_euclid(std::f32::consts::TAU)) - std::f32::consts::PI).abs() < 1.0;
        let reach = if kind >= stop::MEDIAN { 60.0 } else { 15.0 };
        if let Some(j) = stops.iter().position(|s| kta_core::geom::dist2([s.x, s.z], q) < reach * reach && names[s.name as usize] == *name && (kind < stop::MEDIAN || same_dir(s))) {
            if kind >= stop::MEDIAN && bd < stop_bd[j] {
                stops[j].x = q[0];
                stops[j].z = q[1];
                stops[j].yaw = yaw;
                stop_bd[j] = bd;
            }
            continue;
        }
        let ni = intern(name, &mut names);
        stops.push(Stop { x: q[0], z: q[1], yaw, kind, name: ni });
        stop_bd.push(bd);
    }
    if pass == 1 {
        eprintln!(
        "bus stops: {} ({} median, {} shelters, {} poles)",
        stops.len(),
        stops.iter().filter(|s| s.kind >= stop::MEDIAN).count(),
        stops.iter().filter(|s| s.kind == stop::SHELTER || s.kind == stop::SMART).count(),
        stops.iter().filter(|s| s.kind == stop::POLE).count()
        );
        break;
    }
    // Dual carriageways next to a median busway: OSM lane counts (turn pockets
    // included) make the halves overlap the bus lanes and platforms, so narrow
    // each half to the space between its centreline and the busway (leaving
    // a 3.2 m platform beside median stops, 0.4 m elsewhere).
    {
        let bus: Vec<(P2, P2, f32)> = roads
            .iter()
            .filter(|r| r.kind & !data::ONEWAY == road::BUS)
            .flat_map(|r| r.pts.windows(2).map(move |s| (s[0], s[1], r.width * 0.5)))
            .collect();
        let platforms: Vec<P2> = stops.iter().filter(|s| s.kind >= stop::MEDIAN).map(|s| [s.x, s.z]).collect();
        let plat_len: Vec<f32> = stops.iter().filter(|s| s.kind >= stop::MEDIAN).map(|s| if s.kind == stop::MEDIAN_SMART { 24.0 } else { 15.0 }).collect();
        let mut shrunk = 0;
        for r in roads.iter_mut() {
            let base = r.kind & !data::ONEWAY;
            if !matches!(base, road::PRIMARY | road::SECONDARY | road::TERTIARY) {
                continue;
            }
            let mut half = r.width * 0.5;
            for s in r.pts.windows(2) {
                let l = kta_core::geom::dist2(s[0], s[1]).sqrt();
                if l < 1e-3 {
                    continue;
                }
                let dir = [(s[1][0] - s[0][0]) / l, (s[1][1] - s[0][1]) / l];
                let n = (l / 4.0).ceil() as usize;
                for k in 0..=n {
                    let t = k as f32 / n as f32;
                    let p = [s[0][0] + (s[1][0] - s[0][0]) * t, s[0][1] + (s[1][1] - s[0][1]) * t];
                    for &(a, b, bh) in &bus {
                        let bl = kta_core::geom::dist2(a, b).sqrt().max(1e-3);
                        let bd = [(b[0] - a[0]) / bl, (b[1] - a[1]) / bl];
                        if (bd[0] * dir[0] + bd[1] * dir[1]).abs() < 0.85 {
                            continue;
                        }
                        let (c, u) = closest_on_segment(p, a, b);
                        if u <= 0.0 || u >= 1.0 {
                            continue;
                        }
                        let d = kta_core::geom::dist2(p, c).sqrt();
                        // Platform room only on the side of the busway where the platform stands.
                        let side = |q: P2| bd[0] * (q[1] - c[1]) - bd[1] * (q[0] - c[0]);
                        let gap = if platforms.iter().any(|q| kta_core::geom::dist2(*q, p) < 30.0 * 30.0 && side(*q) * side(p) > 0.0) { 3.2 } else { 0.4 };
                        if d > 1.5 && d < half + bh + gap {
                            half = (d - bh - gap).max(3.3);
                        }
                    }
                }
            }
            if half < r.width * 0.5 - 0.05 {
                r.width = half * 2.0;
                shrunk += 1;
            }
        }
        // OSM draws a half that carries its own bus lane down the middle of lane + bus lane,
        // so its centreline sits on (or beside) the bus lane and the platform: move such a
        // half sideways until its inner edge clears the bus lane (0.4 m) and, beside a
        // platform, the platform too (3.2 m, tapering off over 22 m past its ends).
        let mut moved = 0;
        // Vertices shared with other roads (junctions) move along: old position -> new.
        let vkey = |p: P2| ((p[0] * 20.0).round() as i64, (p[1] * 20.0).round() as i64);
        let mut carried: std::collections::HashMap<(i64, i64), (P2, f32)> = std::collections::HashMap::new();
        let mut own: Vec<(usize, usize, (i64, i64))> = Vec::new();
        for (ri, r) in roads.iter_mut().enumerate() {
            let base = r.kind & !data::ONEWAY;
            if r.kind & data::ONEWAY == 0 || !matches!(base, road::PRIMARY | road::SECONDARY | road::TERTIARY) {
                continue;
            }
            let half = r.width * 0.5;
            let close = r.pts.iter().any(|p| bus.iter().any(|&(a, b, _)| kta_core::geom::dist2(closest_on_segment(*p, a, b).0, *p) < 26.0 * 26.0));
            if !close {
                continue;
            }
            // Stations every 5 m at most.
            let mut pts: Vec<P2> = vec![r.pts[0]];
            let mut orig: Vec<usize> = vec![0];
            for s in r.pts.windows(2) {
                let n = (kta_core::geom::dist2(s[0], s[1]).sqrt() / 5.0).ceil().max(1.0) as usize;
                for k in 1..=n {
                    let t = k as f32 / n as f32;
                    pts.push([s[0][0] + (s[1][0] - s[0][0]) * t, s[0][1] + (s[1][1] - s[0][1]) * t]);
                }
                orig.push(pts.len() - 1);
            }
            let n = pts.len();
            let mut need = vec![0.0f32; n];
            let mut out = vec![[0.0f32; 2]; n];
            for i in 0..n {
                let (a, b) = (pts[i.saturating_sub(1)], pts[(i + 1).min(n - 1)]);
                let l = kta_core::geom::dist2(a, b).sqrt().max(1e-3);
                let dir = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
                // Away from the median: the right-hand side of the direction of travel.
                let right = [-dir[1], dir[0]];
                out[i] = right;
                let p = pts[i];
                let mut best: Option<(f32, P2, P2, f32)> = None;
                for &(a, b, bh) in &bus {
                    let bl = kta_core::geom::dist2(a, b).sqrt().max(1e-3);
                    let bd = [(b[0] - a[0]) / bl, (b[1] - a[1]) / bl];
                    if (bd[0] * dir[0] + bd[1] * dir[1]).abs() < 0.85 {
                        continue;
                    }
                    let (c, u) = closest_on_segment(p, a, b);
                    if u <= 0.0 || u >= 1.0 {
                        continue;
                    }
                    let d = kta_core::geom::dist2(p, c).sqrt();
                    // Signed: how far to the right of the bus lane this point is.
                    let sd = (p[0] - c[0]) * right[0] + (p[1] - c[1]) * right[1];
                    if d < 20.0 && sd > -2.5 && best.map_or(true, |x| d < x.0) {
                        best = Some((sd, c, bd, bh));
                    }
                }
                let Some((sd, c, bd, bh)) = best else { continue };
                let mut gap = 0.4f32;
                for (q, hl) in platforms.iter().zip(&plat_len) {
                    let v = [q[0] - c[0], q[1] - c[1]];
                    // Platform on this half's side of the bus lane?
                    if v[0] * right[0] + v[1] * right[1] < 0.5 || v[0] * v[0] + v[1] * v[1] > 70.0 * 70.0 {
                        continue;
                    }
                    let along = (v[0] * bd[0] + v[1] * bd[1]).abs();
                    let k = ((hl + 25.0 - along) / 22.0).clamp(0.0, 1.0);
                    gap = gap.max(0.4 + 2.8 * k);
                }
                need[i] = (bh + gap + half - sd).max(0.0);
            }
            if need.iter().all(|&x| x < 0.05) {
                continue;
            }
            // Widen the pushed stretch a little, then ease it in and out.
            let dil: Vec<f32> = (0..n).map(|i| (i.saturating_sub(1)..(i + 2).min(n)).map(|j| need[j]).fold(0.0, f32::max)).collect();
            let sm: Vec<f32> = (0..n)
                .map(|i| {
                    let (a, b) = (i.saturating_sub(2), (i + 3).min(n));
                    dil[a..b].iter().sum::<f32>() / (b - a) as f32
                })
                .collect();
            for i in 0..n {
                let k = sm[i].max(need[i]);
                if orig.contains(&i) {
                    let key = vkey(pts[i]);
                    let np = [pts[i][0] + out[i][0] * k, pts[i][1] + out[i][1] * k];
                    let e = carried.entry(key).or_insert((np, k));
                    if k > e.1 {
                        *e = (np, k);
                    }
                    own.push((ri, i, key));
                }
                pts[i] = [pts[i][0] + out[i][0] * k, pts[i][1] + out[i][1] * k];
            }
            r.pts = pts;
            moved += 1;
        }
        // Joints between moved pieces agree on one position; side streets and crossing
        // roads keep meeting the carriageway at the moved vertex.
        for &(ri, i, key) in &own {
            roads[ri].pts[i] = carried[&key].0;
        }
        let was_moved: std::collections::HashSet<usize> = own.iter().map(|o| o.0).collect();
        for (ri, r) in roads.iter_mut().enumerate() {
            if was_moved.contains(&ri) {
                continue;
            }
            for p in r.pts.iter_mut() {
                if let Some(c) = carried.get(&vkey(*p)) {
                    *p = c.0;
                }
            }
        }
        if pass == 0 {
            eprintln!("carriageways narrowed beside median busways: {}, moved clear of them: {}", shrunk, moved);
        }
    }
    }

    let mut nodes_out: Vec<Node> = Vec::new();
    for (lat, lon, k) in &feature_nodes {
        let p = pr.p(*lat, *lon);
        if inside(p) {
            nodes_out.push(Node { x: p[0], z: p[1], kind: *k });
        }
    }

    // ---- Subway: rail centrelines and stations (Overpass extract, OSM ODbL) ----
    // data-src/osm/<name>_subway.json: railway=subway ways (out geom), stations, entrances.
    let mut rails: Vec<Road> = Vec::new();
    let mut stations: Vec<Station> = Vec::new();
    let sub_path = std::path::Path::new(&args[1]).with_file_name(format!("{}_subway.json", args[3]));
    if let Ok(txt) = std::fs::read_to_string(&sub_path) {
        let j: serde_json::Value = serde_json::from_str(&txt).expect("subway json");
        let els = j["elements"].as_array().cloned().unwrap_or_default();
        let line_of = |name: &str, r: &str| -> u8 {
            // "6호선", "서울 지하철 1호선": the number just before 호선
            if let Some(head) = name.strip_suffix("호선") {
                let digits: String = head.chars().rev().take_while(|c| c.is_ascii_digit()).collect::<Vec<_>>().into_iter().rev().collect();
                if let Ok(n) = digits.parse::<u8>() {
                    return n;
                }
            }
            match r.chars().next() {
                Some('K') | Some('P') => 30, // Gyeongui-Jungang (Seoul / Korail numbering)
                Some('A') => 31,
                Some(c) if c.is_ascii_digit() => r.split(',').next().and_then(|x| x.get(0..1)).and_then(|d| d.parse().ok()).unwrap_or(0),
                _ => 0,
            }
        };
        for e in &els {
            if e["type"] != "way" {
                continue;
            }
            let name = e["tags"]["name"].as_str().unwrap_or("");
            let pts: Vec<P2> = e["geometry"].as_array().map(|g| g.iter().map(|q| pr.p(q["lat"].as_f64().unwrap(), q["lon"].as_f64().unwrap())).collect()).unwrap_or_default();
            // Keep the part inside the tile range.
            let pts: Vec<P2> = pts.into_iter().filter(|p| inside(*p)).collect();
            if pts.len() >= 2 {
                let ni = intern(name, &mut names);
                rails.push(Road { pts, kind: line_of(name, ""), width: 0.0, name: ni });
            }
        }
        // Each rail way's line, Korail ways by name (경원선 too: 이촌, 서빙고, 한남).
        let line_rails: Vec<(u8, Vec<P2>)> = rails.iter().map(|r| (rail_line(r.kind, names.get(r.name as usize).map_or("", |n| n.as_str())), r.pts.clone())).collect();
        for e in &els {
            if e["type"] != "node" || e["tags"]["railway"] != "station" {
                continue;
            }
            let p = pr.p(e["lat"].as_f64().unwrap(), e["lon"].as_f64().unwrap());
            if !inside(p) {
                continue;
            }
            // Korail calls 서울역 "서울": one station, one name.
            let name = match e["tags"]["name"].as_str().unwrap_or("") {
                "서울" => "서울역",
                // (잠실(송파구청): without the second name)
                n => n.split('(').next().unwrap_or(n).trim(),
            };
            let rf = e["tags"]["ref"].as_str().unwrap_or("");
            // Every line the node stands for: one node is often a transfer station's lines
            // together ("529;626" 공덕). No ref (OSM has 18 such here: 대흥, 애오개, 광흥창, ...):
            // the lines whose tracks pass by (see station_lines). A ref on a line the game does
            // not run, such as GTX-A's X106, stays 0.
            let (lines, inferred) = station_lines(rf, e["tags"]["station"].as_str().unwrap_or(""), &line_rails, p);
            let lines = if lines.is_empty() { vec![0] } else { lines };
            let ni = intern(name, &mut names);
            for (k, &line) in lines.iter().enumerate() {
                if k > 0 && stations.iter().any(|s| s.line == line && s.name == ni && kta_core::geom::dist2([s.x, s.z], p) < 600.0 * 600.0) {
                    continue;
                }
                // The first line at the node, with the nearest centreline's axis (any line's when
                // unknown); every further line on its own track by the node.
                let (q, yaw) = if k == 0 {
                    let mut best = (f32::MAX, 0.0f32);
                    for (_, pts) in line_rails.iter().filter(|(l, _)| line == 0 || *l == line) {
                        for s in pts.windows(2) {
                            let (c, _) = closest_on_segment(p, s[0], s[1]);
                            let d = kta_core::geom::dist2(p, c);
                            if d < best.0 {
                                best = (d, (s[1][0] - s[0][0]).atan2(s[1][1] - s[0][1]));
                            }
                        }
                    }
                    (p, best.1)
                } else {
                    match nearest_track(&line_rails, p, line, 300.0) {
                        Some((_, c, y)) => (c, y),
                        None => (p, 0.0),
                    }
                };
                if inferred {
                    eprintln!("  station {name}: no ref, line {line} from the tracks");
                }
                stations.push(Station { x: q[0], z: q[1], yaw, line, name: ni });
            }
        }
        eprintln!("subway: {} rail ways, {} stations", rails.len(), stations.len());
    }

    // The campus's buildings with their heights (places.json, written below).
    let place_blds: Vec<String> = places
        .iter()
        .map(|pl| {
            if pl.kind != "university" || pl.poly.is_empty() {
                return String::new();
            }
            let flat = |pts: &[P2]| pts.iter().flat_map(|p| [format!("{:.1}", p[0]), format!("{:.1}", p[1])]).collect::<Vec<String>>().join(",");
            buildings
                .iter()
                .filter(|b| kta_core::geom::point_in_polygon(kta_core::geom::centroid(&b.pts), &pl.poly))
                .map(|b| format!("{{\"h\":{:.1},\"p\":[{}]}}", b.height, flat(&b.pts)))
                .collect::<Vec<String>>()
                .join(",")
        })
        .collect();
    let mut map = MapData { origin_lat: lat0, origin_lon: lon0, buildings, roads, entrances, signs, names, trees, stops, nodes: nodes_out, rails, stations, ..Default::default() };
    // Footprints over a street's centre line (two surveys that do not quite agree) step back.
    let (sb, _) = setback_maps(&mut [&mut map]);
    eprintln!("setback: {} footprints pulled back ({} corners), {} signs moved, {} small footprints in a street removed", sb.moved, sb.corners, sb.signs, sb.removed);
    // What still stands in a carriageway is cut back off it (the street wins); footprints the
    // client lifts onto piers stay. (Landmarks are only known to --patch-roadclear.)
    let keep: Vec<P2> = kta_core::overroad::find(&map).iter().map(|&(bi, _, _)| kta_core::geom::centroid(&map.buildings[bi].pts)).collect();
    let (rc, _) = roadclear_maps(&mut [&mut map], &keep, &[]);
    eprintln!("roadclear: {} footprints cut back ({} split), {} removed; light boxes {} moved, {} dropped", rc.cut, rc.split, rc.removed, rc.boxes_moved, rc.boxes_dropped);
    let out_dir = std::path::Path::new(&args[2]);
    std::fs::create_dir_all(out_dir).unwrap();
    // KTA_TILE=<metres>: split the region into tiles on the world grid (origin at the region's
    // station), one file each plus <name>.tiles.json; the client loads the tiles it needs.
    let bin = match std::env::var("KTA_TILE").ok().and_then(|v| v.parse::<f32>().ok()) {
        Some(t) => {
            let tiles = split_tiles(&map, t);
            let tdir = out_dir.join("tiles");
            std::fs::create_dir_all(&tdir).unwrap();
            let mut man = format!("{{\"name\":\"{}\",\"tile\":{},\"origin\":[{:.7},{:.7}],\"tiles\":[", args[3], t, lat0, lon0);
            let mut total = 0;
            for (i, ((ix, iz), b)) in tiles.iter().enumerate() {
                let f = format!("{}_{}_{}.bin", args[3], ix, iz);
                std::fs::write(tdir.join(&f), b).unwrap();
                total += b.len();
                let _ = write!(man, "{}{{\"ix\":{},\"iz\":{},\"file\":\"tiles/{}\",\"bytes\":{}}}", if i > 0 { "," } else { "" }, ix, iz, f, b.len());
            }
            man.push_str("]}\n");
            std::fs::write(out_dir.join(format!("{}.tiles.json", args[3])), man).unwrap();
            let _ = std::fs::remove_file(out_dir.join(format!("{}.bin", args[3])));
            eprintln!("tiles: {} of {} m", tiles.len(), t);
            vec![0u8; total]
        }
        None => {
            let bin = data::write(&map);
            std::fs::write(out_dir.join(format!("{}.bin", args[3])), &bin).unwrap();
            bin
        }
    };

    let req_dir = std::path::Path::new(args.get(4).map(String::as_str).unwrap_or("data-src/gen"));
    std::fs::create_dir_all(req_dir).unwrap();
    let esc = |t: &str| t.replace('\\', "\\\\").replace('"', "\\\"");
    let mut js = String::from("{\"attribution\":\"© OpenStreetMap contributors (ODbL)\",\"signs\":[");
    for (i, l) in labels.iter().enumerate() {
        if i > 0 {
            js.push_str(",\n");
        }
        let ten: Vec<String> = l.tenants.iter().map(|t| format!("\"{}\"", t)).collect();
        let _ = write!(
            js,
            "{{\"k\":\"{}\",\"c\":\"{}\",\"t\":\"{}\",\"fg\":\"{}\",\"bg\":\"{}\",\"w\":{:.2},\"h\":{:.2},\"s\":{},\"f\":{},\"ten\":[{}]}}",
            l.kind, l.cat, esc(&l.brand), l.fg, l.bg, l.w, l.h, l.seed % 4_294_967_296, l.floor, ten.join(",")
        );
        // The area a sign stands in (the one world only): the sign generator names it after that area.
        if whole {
            js.pop();
            let _ = write!(js, ",\"r\":\"{}\"}}", area_name(LABEL_AREA.with(|a| a.borrow()[i]) as usize));
        }
    }
    js.push_str("]}");
    std::fs::write(req_dir.join(format!("{}.signreq.json", args[3])), js).unwrap();
    // Facilities for the game (names are made up at run time from the 동; these are the
    // OSM kinds, positions and grounds).
    {
        let mut js = String::from("{\"places\":[");
        for (i, pl) in places.iter().enumerate() {
            if i > 0 {
                js.push(',');
            }
            let flat = |pts: &[P2]| pts.iter().flat_map(|p| [format!("{:.1}", p[0]), format!("{:.1}", p[1])]).collect::<Vec<String>>().join(",");
            js += &format!("{{\"k\":\"{}\",\"n\":\"{}\",\"x\":{:.1},\"z\":{:.1},\"poly\":[{}]", pl.kind, esc(&pl.name), pl.p[0], pl.p[1], flat(&pl.poly));
            if !pl.poly.is_empty() && (pl.kind == "school" || pl.kind == "university") {
                // The grounds: what OSM maps inside the outline, and the heights of the buildings
                // standing in it (the campus gate spans the road between the wings of the tallest).
                let g: Vec<String> = ground_feats
                    .iter()
                    .filter(|f| kta_core::geom::point_in_polygon(kta_core::geom::centroid(&f.pts), &pl.poly))
                    .map(|f| format!("{{\"t\":\"{}\",\"s\":\"{}\",\"u\":\"{}\",\"p\":[{}]}}", f.kind, esc(&f.sport), esc(&f.surface), flat(&f.pts[..f.pts.len() - 1])))
                    .collect();
                js += &format!(",\"g\":[{}],\"b\":[{}]", g.join(","), place_blds[i]);
            }
            js.push('}');
        }
        js.push_str("],\"portals\":[");
        for (i, (mid, y0, h, a, c)) in portals.iter().enumerate() {
            let flat: Vec<String> = mid.iter().flat_map(|p| [format!("{:.1}", p[0]), format!("{:.1}", p[1])]).collect();
            js += &format!("{}{{\"y0\":{:.1},\"h\":{:.1},\"a\":[{:.1},{:.1}],\"b\":[{:.1},{:.1}],\"p\":[{}]}}", if i > 0 { "," } else { "" }, y0, h, a[0], a[1], c[0], c[1], flat.join(","));
        }
        js.push_str("]}");
        std::fs::write(out_dir.join(format!("{}.places.json", args[3])), js).unwrap();
    }
    std::fs::write(out_dir.join(format!("{}.landmarks.json", args[3])), landmarks_js).unwrap();
    let _ = std::fs::remove_file(out_dir.join(format!("{}.labels.json", args[3])));

    eprintln!(
        "origin {:.6},{:.6} | buildings {} roads {} trees {} stops {} nodes {} entrances {} signs {} (brand {}, generic {}, skipped {}) labels {} | {} bytes",
        lat0,
        lon0,
        map.buildings.len(),
        map.roads.len(),
        map.trees.len(),
        map.stops.len(),
        map.nodes.len(),
        map.entrances.len(),
        map.signs.len(),
        brand_count,
        generic_count,
        skipped,
        labels.len(),
        bin.len()
    );
}


/// Median bus lanes (양화·신촌로 중앙버스전용차로).
///
/// OSM maps the median busway only as short pieces around the stops, and each piece starts
/// and ends on the general carriageway's centreline (where the buses merge). Drawn as a red
/// lane, those ends cut diagonally across two general lanes. The real road has a continuous
/// median bus lane per direction, beside the centre line, which shifts sideways only at the
/// staggered stops. So: along every carriageway that runs beside an OSM busway (same street
/// name), sample stations every 4 m and place that direction's bus lane
///   - on its own OSM busway where one is mapped (taper ends dropped),
///   - else 3.5 m beside the opposite direction's OSM busway where that one is mapped,
///   - else half a lane (1.75 m) from the middle between the two carriageways,
/// smooth the result over about 50 m, and break it where a through road crosses.
fn median_bus_corridor(roads: &mut Vec<Road>) {
    use kta_core::geom::dist2;
    let base = |r: &Road| r.kind & !data::ONEWAY;
    let main = |r: &Road| matches!(base(r), road::PRIMARY | road::SECONDARY | road::TERTIARY) && r.kind & data::ONEWAY != 0;
    let norm = |v: P2| {
        let l = (v[0] * v[0] + v[1] * v[1]).sqrt().max(1e-6);
        [v[0] / l, v[1] / l]
    };
    let segs = |r: &Road| -> Vec<(P2, P2, P2)> {
        r.pts.windows(2).filter(|s| dist2(s[0], s[1]) > 1e-4).map(|s| (s[0], s[1], norm([s[1][0] - s[0][0], s[1][1] - s[0][1]]))).collect()
    };
    let cw: Vec<(P2, P2, P2)> = roads.iter().filter(|r| main(r)).flat_map(|r| segs(r)).collect();
    // Nearest carriageway segment with the given heading (dot > 0.85) or the opposite one.
    let near_cw = |p: P2, d: P2, same: bool, max: f32| -> Option<(f32, P2)> {
        let mut best: Option<(f32, P2)> = None;
        for &(a, b, sd) in &cw {
            let dot = sd[0] * d[0] + sd[1] * d[1];
            if (same && dot < 0.85) || (!same && dot > -0.85) {
                continue;
            }
            let (c, _) = closest_on_segment(p, a, b);
            let dd = dist2(p, c).sqrt();
            if dd < max && best.map_or(true, |x| dd < x.0) {
                best = Some((dd, c));
            }
        }
        best
    };
    // OSM busway pieces, taper ends dropped (nodes on a same-heading carriageway centreline).
    let mut osm: Vec<(Vec<P2>, P2)> = Vec::new(); // points, mean heading
    for r in roads.iter().filter(|r| base(r) == road::BUS) {
        let mut pts = r.pts.clone();
        let heading = norm([pts[pts.len() - 1][0] - pts[0][0], pts[pts.len() - 1][1] - pts[0][1]]);
        while pts.len() > 2 && near_cw(pts[0], heading, true, 2.0).is_some() {
            pts.remove(0);
        }
        while pts.len() > 2 && near_cw(pts[pts.len() - 1], heading, true, 2.0).is_some() {
            pts.pop();
        }
        osm.push((pts, heading));
    }
    if osm.is_empty() {
        return;
    }
    let near_osm = |p: P2, d: P2, same: bool| -> Option<P2> {
        let mut best: Option<(f32, P2)> = None;
        for (pts, h) in &osm {
            let dot = h[0] * d[0] + h[1] * d[1];
            if (same && dot < 0.7) || (!same && dot > -0.7) {
                continue;
            }
            for s in pts.windows(2) {
                let (c, u) = closest_on_segment(p, s[0], s[1]);
                if u <= 0.0 || u >= 1.0 {
                    continue;
                }
                let dd = dist2(p, c).sqrt();
                if dd < 14.0 && best.map_or(true, |x| dd < x.0) {
                    best = Some((dd, c));
                }
            }
        }
        best.map(|b| b.1)
    };
    // Streets with a median busway: names of carriageways running beside an OSM piece.
    let mut names = std::collections::HashSet::new();
    for r in roads.iter().filter(|r| main(r) && r.name != 0) {
        if segs(r).iter().any(|&(a, b, d)| {
            let m = [(a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5];
            near_osm(m, d, true).is_some() || near_osm(m, d, false).is_some()
        }) {
            names.insert(r.name);
        }
    }
    // Through roads (for the breaks at junctions).
    let crossing: Vec<(P2, P2, P2, f32)> = roads
        .iter()
        .filter(|r| base(r) != road::BUS && !matches!(base(r), road::FOOTWAY | road::PEDESTRIAN | road::SERVICE))
        .flat_map(|r| segs(r).into_iter().map(move |(a, b, d)| (a, b, d, r.width * 0.5)))
        .collect();
    let mut lanes: Vec<Vec<P2>> = Vec::new();
    for r in roads.iter().filter(|r| main(r) && names.contains(&r.name)) {
        // Stations along the carriageway: (lane point, heading, opposite carriageway found).
        let mut st: Vec<(P2, P2, bool)> = Vec::new();
        for (a, b, d) in segs(r) {
            let n = (dist2(a, b).sqrt() / 4.0).ceil().max(1.0) as usize;
            for k in 0..n {
                let t = k as f32 / n as f32;
                let p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
                let Some((sep, q)) = near_cw(p, d, false, 30.0) else {
                    st.push((p, d, false));
                    continue;
                };
                if !(8.0..=30.0).contains(&sep) {
                    st.push((p, d, false));
                    continue;
                }
                let m = [(p[0] + q[0]) * 0.5, (p[1] + q[1]) * 0.5];
                let own = norm([p[0] - m[0], p[1] - m[1]]); // towards this carriageway
                let lane = if let Some(o) = near_osm(m, d, true) {
                    o
                } else if let Some(o) = near_osm(m, d, false) {
                    [o[0] + own[0] * 3.5, o[1] + own[1] * 3.5]
                } else {
                    [m[0] + own[0] * 1.75, m[1] + own[1] * 1.75]
                };
                st.push((lane, d, true));
            }
        }
        let valid: Vec<bool> = st.iter().map(|s| s.2).collect();
        // Smooth over +-6 stations within each valid run.
        let mut sm = st.iter().map(|s| s.0).collect::<Vec<_>>();
        for i in 0..st.len() {
            if !valid[i] {
                continue;
            }
            let (mut x, mut z, mut w) = (0.0, 0.0, 0.0);
            for j in i.saturating_sub(6)..(i + 7).min(st.len()) {
                if valid[j] {
                    x += st[j].0[0];
                    z += st[j].0[1];
                    w += 1.0;
                }
            }
            sm[i] = [x / w, z / w];
        }
        // Runs, broken at invalid stations and where a through road crosses the lane.
        let mut run: Vec<P2> = Vec::new();
        for i in 0..st.len() {
            let p = sm[i];
            let d = st[i].1;
            let cut = !valid[i]
                || crossing.iter().any(|&(a, b, cd, hw)| {
                    (cd[0] * d[0] + cd[1] * d[1]).abs() < 0.6 && {
                        let (c, u) = closest_on_segment(p, a, b);
                        u > 0.0 && u < 1.0 && dist2(p, c).sqrt() < hw + 1.5
                    }
                });
            if cut {
                if run.len() >= 4 {
                    lanes.push(std::mem::take(&mut run));
                }
                run.clear();
            } else {
                run.push(p);
            }
        }
        if run.len() >= 4 {
            lanes.push(run);
        }
    }
    let old = roads.iter().filter(|r| base(r) == road::BUS).count();
    roads.retain(|r| base(r) != road::BUS);
    let n = lanes.len();
    let total: f32 = lanes.iter().map(|l| l.windows(2).map(|s| dist2(s[0], s[1]).sqrt()).sum::<f32>()).sum();
    for pts in lanes {
        roads.push(Road { pts, kind: road::BUS | data::ONEWAY, width: 3.5, name: 0 });
    }
    eprintln!("median bus lanes: {} OSM pieces -> {} runs, {:.0} m", old, n, total);
}

/// Cut a region into square tiles of `t` metres on the world grid. Everything goes to the tile
/// of its position (buildings: centroid; lines: centre of their extent),
/// so a feature belongs to exactly one tile and may overhang it. Lines longer than a tile are
/// cut into pieces first, which keeps every stored point within the i16 x 5 cm range around
/// its tile's centre.
fn split_tiles(m: &MapData, t: f32) -> Vec<((i32, i32), Vec<u8>)> {
    use std::collections::BTreeMap;
    let key = |p: P2| ((p[0] / t).floor() as i32, (p[1] / t).floor() as i32);
    let mut tiles: BTreeMap<(i32, i32), MapData> = BTreeMap::new();
    let empty = || MapData { origin_lat: m.origin_lat, origin_lon: m.origin_lon, names: vec![String::new()], ..Default::default() };
    macro_rules! at {
        ($p:expr) => {
            tiles.entry(key($p)).or_insert_with(empty)
        };
    }
    // Pieces of a polyline no wider than `t` in either axis.
    let pieces = |pts: &[P2]| -> Vec<Vec<P2>> {
        let mut dense = vec![pts[0]];
        for w in pts.windows(2) {
            let n = (kta_core::geom::dist2(w[0], w[1]).sqrt() / (t * 0.5)).ceil().max(1.0) as usize;
            for k in 1..=n {
                let f = k as f32 / n as f32;
                dense.push([w[0][0] + (w[1][0] - w[0][0]) * f, w[0][1] + (w[1][1] - w[0][1]) * f]);
            }
        }
        if dense.len() <= 2 && pts.len() == 2 && kta_core::geom::dist2(pts[0], pts[1]) < t * t * 0.25 {
            return vec![pts.to_vec()];
        }
        let mut out = Vec::new();
        let mut cur: Vec<P2> = Vec::new();
        let (mut lo, mut hi) = ([f32::MAX; 2], [f32::MIN; 2]);
        for &p in &dense {
            let nlo = [lo[0].min(p[0]), lo[1].min(p[1])];
            let nhi = [hi[0].max(p[0]), hi[1].max(p[1])];
            if cur.len() >= 2 && (nhi[0] - nlo[0] > t || nhi[1] - nlo[1] > t) {
                let last = *cur.last().unwrap();
                out.push(std::mem::take(&mut cur));
                cur.push(last);
                lo = last;
                hi = last;
            }
            cur.push(p);
            lo = [lo[0].min(p[0]), lo[1].min(p[1])];
            hi = [hi[0].max(p[0]), hi[1].max(p[1])];
        }
        if cur.len() >= 2 {
            out.push(cur);
        }
        // Keep the original vertices where no cut was needed (dense points only add weight).
        if out.len() == 1 {
            return vec![pts.to_vec()];
        }
        out
    };
    let mid = |pts: &[P2]| {
        let (mut lo, mut hi) = ([f32::MAX; 2], [f32::MIN; 2]);
        for p in pts {
            lo = [lo[0].min(p[0]), lo[1].min(p[1])];
            hi = [hi[0].max(p[0]), hi[1].max(p[1])];
        }
        [(lo[0] + hi[0]) * 0.5, (lo[1] + hi[1]) * 0.5]
    };
    for b in &m.buildings {
        let n = b.pts.len().max(1) as f32;
        let c = [b.pts.iter().map(|p| p[0]).sum::<f32>() / n, b.pts.iter().map(|p| p[1]).sum::<f32>() / n];
        at!(c).buildings.push(b.clone());
    }
    for r in &m.roads {
        for pts in pieces(&r.pts) {
            let c = mid(&pts);
            let tm = at!(c);
            let name = tm.intern(m.name(r.name));
            tm.roads.push(Road { pts, kind: r.kind, width: r.width, name });
        }
    }
    for r in &m.rails {
        for pts in pieces(&r.pts) {
            let c = mid(&pts);
            let tm = at!(c);
            let name = tm.intern(m.name(r.name));
            tm.rails.push(Road { pts, kind: r.kind, width: r.width, name });
        }
    }
    for e in &m.entrances {
        at!([e.x, e.z]).entrances.push(e.clone());
    }
    for s in &m.signs {
        at!([s.x, s.z]).signs.push(s.clone());
    }
    for tr in &m.trees {
        at!([tr.x, tr.z]).trees.push(tr.clone());
    }
    for s in &m.stops {
        let tm = at!([s.x, s.z]);
        let name = tm.intern(m.name(s.name));
        tm.stops.push(Stop { name, ..s.clone() });
    }
    for n in &m.nodes {
        at!([n.x, n.z]).nodes.push(n.clone());
    }
    for s in &m.stations {
        let tm = at!([s.x, s.z]);
        let name = tm.intern(m.name(s.name));
        tm.stations.push(Station { name, ..s.clone() });
    }
    tiles
        .into_iter()
        .map(|((ix, iz), tm)| {
            let off = [(ix as f32 + 0.5) * t, (iz as f32 + 0.5) * t];
            ((ix, iz), data::write_tile(&tm, off))
        })
        .collect()
}
