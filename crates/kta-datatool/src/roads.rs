//! `kta-datatool --patch-roads <tiles_dir> <region> <osm_dir> [--dry]`: reads OSM road and rail
//! ways (the official API's `/map` chunks reduced to JSON: `{"ways": [{id, tags, geom: [[lat,
//! lon] ..]}], "xnodes": [{id, lat, lon, tags}]}`) and stores in the built tiles what a full
//! build threw away:
//!
//! - per road (matched to its OSM way by geometry) its structure (bridge, layer, motorroad,
//!   ramp), tagged lanes, and the roadside decided by rules (pavement or not, and where not,
//!   guardrail / concrete barrier / noise wall): docs/implementation-plan.md 2026-12-10 (33);
//! - road tunnels and underpasses (`tunnel`, `layer` < 0);
//! - surface and elevated railway tracks, and level crossings.
//!
//! Every other table is written back as read. Running it again gives the same tiles (all four
//! things are worked out from scratch each time), so it can follow any other patch.

use kta_core::data::{self, edge, ext, road, track, xing, MapData, RoadExt, Way, Xing, ONEWAY};
use kta_core::geom::{closest_on_segment, dist2, point_in_polygon, P2};
use std::collections::{BTreeMap, HashMap};

/// The urban expressways (도시고속도로) when a way lacks `motorroad=yes`.
const MOTOR_NAMES: &[&str] = &["강변북로", "올림픽대로", "내부순환로", "서부간선도로", "북부간선도로", "동부간선도로", "강남순환로", "경부고속도로"];

struct OsmWay {
    id: i64,
    tags: HashMap<String, String>,
    pts: Vec<P2>,
}

impl OsmWay {
    fn tag(&self, k: &str) -> &str {
        self.tags.get(k).map_or("", |s| s.as_str())
    }
    fn layer(&self) -> i32 {
        self.tag("layer").trim().parse::<i32>().unwrap_or(0)
    }
    fn bridge(&self) -> bool {
        let b = self.tag("bridge");
        !b.is_empty() && b != "no"
    }
    fn tunnel(&self) -> bool {
        let t = self.tag("tunnel");
        (!t.is_empty() && t != "no") || self.layer() < 0
    }
}

/// Road class of a `highway` value (as the full build maps it), 0 for none.
fn road_kind(hw: &str) -> u8 {
    match hw {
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
    }
}

fn parse_num(s: &str) -> Option<f32> {
    let t: String = s.trim().chars().take_while(|c| c.is_ascii_digit() || *c == '.').collect();
    t.parse().ok()
}

/// Carriageway width as the full build works it out (width, lanes, class default).
fn road_width(w: &OsmWay, rk: u8, oneway: bool) -> f32 {
    let default_w = match rk {
        road::PRIMARY => 24.0,
        road::SECONDARY => 16.0,
        road::TERTIARY => 11.0,
        road::LINK => 8.0,
        road::RESIDENTIAL => 6.0,
        road::SERVICE => 4.0,
        road::PEDESTRIAN => 8.0,
        road::BUS => 5.0,
        _ => 2.6,
    };
    let lanes_w = if rk == road::BUS { None } else { parse_num(w.tag("lanes")).map(|l| l * 3.25 + 1.0) };
    parse_num(w.tag("width")).or(lanes_w).unwrap_or(if oneway { default_w * 0.5 + 1.0 } else { default_w }).clamp(1.5, 60.0)
}

/// Segments of some ways in a coarse grid (cell `c` m): (way, segment) per cell.
struct SegIndex {
    c: f32,
    cells: HashMap<(i32, i32), Vec<(u32, u32)>>,
}

impl SegIndex {
    fn new(c: f32) -> SegIndex {
        SegIndex { c, cells: HashMap::new() }
    }
    fn add(&mut self, wi: usize, pts: &[P2]) {
        for (si, s) in pts.windows(2).enumerate() {
            let (x0, x1) = ((s[0][0].min(s[1][0]) / self.c).floor() as i32, (s[0][0].max(s[1][0]) / self.c).floor() as i32);
            let (z0, z1) = ((s[0][1].min(s[1][1]) / self.c).floor() as i32, (s[0][1].max(s[1][1]) / self.c).floor() as i32);
            if (x1 - x0 + 1) * (z1 - z0 + 1) > 4000 {
                continue;
            }
            for z in z0..=z1 {
                for x in x0..=x1 {
                    self.cells.entry((x, z)).or_default().push((wi as u32, si as u32));
                }
            }
        }
    }
    fn near(&self, p: P2, r: f32, out: &mut Vec<(u32, u32)>) {
        out.clear();
        let (x0, x1) = (((p[0] - r) / self.c).floor() as i32, ((p[0] + r) / self.c).floor() as i32);
        let (z0, z1) = (((p[1] - r) / self.c).floor() as i32, ((p[1] + r) / self.c).floor() as i32);
        for z in z0..=z1 {
            for x in x0..=x1 {
                if let Some(l) = self.cells.get(&(x, z)) {
                    out.extend_from_slice(l);
                }
            }
        }
        out.sort_unstable();
        out.dedup();
    }
}

fn unit(a: P2, b: P2) -> P2 {
    let d = [b[0] - a[0], b[1] - a[1]];
    let l = (d[0] * d[0] + d[1] * d[1]).sqrt().max(1e-6);
    [d[0] / l, d[1] / l]
}

/// Samples along a polyline every `step` m, `skip` m in from both ends: (point, direction).
fn samples(pts: &[P2], step: f32, skip: f32) -> Vec<(P2, P2)> {
    let total: f32 = pts.windows(2).map(|w| dist2(w[0], w[1]).sqrt()).sum();
    let mut out = Vec::new();
    let skip = skip.min(total * 0.3);
    let mut s = skip;
    while s <= total - skip + 1e-3 {
        let mut acc = 0.0;
        for w in pts.windows(2) {
            let l = dist2(w[0], w[1]).sqrt();
            if acc + l >= s && l > 1e-4 {
                let t = (s - acc) / l;
                out.push(([w[0][0] + (w[1][0] - w[0][0]) * t, w[0][1] + (w[1][1] - w[0][1]) * t], unit(w[0], w[1])));
                break;
            }
            acc += l;
        }
        s += step;
    }
    out
}

/// The Han inside the map (`<region>.river.json`): the water outline less its islands.
struct River {
    water: Vec<P2>,
    islands: Vec<Vec<P2>>,
}

impl River {
    fn load(path: &std::path::Path) -> Option<River> {
        let v: serde_json::Value = serde_json::from_str(&std::fs::read_to_string(path).ok()?).ok()?;
        let ring = |a: &serde_json::Value| -> Vec<P2> { a.as_array().map(|a| a.iter().filter_map(|p| Some([p[0].as_f64()? as f32, p[1].as_f64()? as f32])).collect()).unwrap_or_default() };
        let water = ring(&v["water"]);
        let islands = v["islands"].as_array().map(|a| a.iter().map(|i| ring(if i.is_array() && i[0].is_array() && i[0][0].is_array() { &i[0] } else { i })).collect()).unwrap_or_default();
        Some(River { water, islands })
    }
    fn wet(&self, p: P2) -> bool {
        point_in_polygon(p, &self.water) && !self.islands.iter().any(|i| i.len() >= 3 && point_in_polygon(p, i))
    }
    /// Over the water or within `m` metres of it.
    fn near(&self, p: P2, m: f32) -> bool {
        if self.wet(p) {
            return true;
        }
        let m2 = m * m;
        self.water.windows(2).any(|s| {
            if (p[0] - s[0][0]).abs() > 3000.0 && (p[0] - s[1][0]).abs() > 3000.0 {
                return false;
            }
            let (c, _) = closest_on_segment(p, s[0], s[1]);
            dist2(c, p) < m2
        })
    }
}

#[derive(Default)]
struct Stats {
    roads: usize,
    matched: usize,
    motor: usize,
    bridges: usize,
    river: usize,
    walk_sides: usize,
    walk_dropped: usize,
    barrier_sides: [usize; 4],
    tunnels: usize,
    tracks: usize,
    track_km: f32,
    xings: usize,
}

pub fn patch_roads(args: &[String]) {
    let (dir, region, osm_dir) = (std::path::Path::new(&args[2]), args[3].as_str(), std::path::Path::new(&args[4]));
    let dry = args.iter().any(|a| a == "--dry");
    let man_path = dir.parent().unwrap().join(format!("{region}.tiles.json"));
    let man_txt = std::fs::read_to_string(&man_path).expect("tiles manifest");
    let man: serde_json::Value = serde_json::from_str(&man_txt).unwrap();
    let t = man["tile"].as_f64().unwrap() as f32;
    let (lat0, lon0) = (man["origin"][0].as_f64().unwrap(), man["origin"][1].as_f64().unwrap());
    let (kx, kz) = (111_320.0 * lat0.to_radians().cos(), 110_574.0);
    let proj = |la: f64, lo: f64| -> P2 { [((lo - lon0) * kx) as f32, (-(la - lat0) * kz) as f32] };
    let mut tiles: Vec<((i32, i32), String, MapData, Vec<u8>)> = Vec::new();
    for e in man["tiles"].as_array().unwrap() {
        let f = e["file"].as_str().unwrap().to_string();
        let bytes = std::fs::read(dir.parent().unwrap().join(&f)).unwrap();
        let m = data::parse(&bytes).unwrap();
        let ij = (e["ix"].as_i64().unwrap() as i32, e["iz"].as_i64().unwrap() as i32);
        let off = [(ij.0 as f32 + 0.5) * t, (ij.1 as f32 + 0.5) * t];
        assert!(data::write_tile(&m, off) == bytes, "{f} does not read back byte for byte");
        tiles.push((ij, f, m, bytes));
    }
    let tile_at: HashMap<(i32, i32), usize> = tiles.iter().enumerate().map(|(i, t)| (t.0, i)).collect();
    let key = |p: P2| ((p[0] / t).floor() as i32, (p[1] / t).floor() as i32);

    // OSM ways, each once (chunks overlap), in id order.
    let mut by_id: BTreeMap<i64, OsmWay> = BTreeMap::new();
    let mut xnodes: BTreeMap<i64, (P2, HashMap<String, String>)> = BTreeMap::new();
    let mut files: Vec<_> = std::fs::read_dir(osm_dir).expect("osm dir").filter_map(|e| e.ok()).map(|e| e.path()).filter(|p| p.extension().map_or(false, |x| x == "json")).collect();
    files.sort();
    for f in &files {
        let Ok(txt) = std::fs::read_to_string(f) else { continue };
        let Ok(v) = serde_json::from_str::<serde_json::Value>(&txt) else { continue };
        for w in v["ways"].as_array().into_iter().flatten() {
            let id = w["id"].as_i64().unwrap_or(0);
            let pts: Vec<P2> = w["geom"].as_array().into_iter().flatten().filter_map(|p| Some(proj(p[0].as_f64()?, p[1].as_f64()?))).collect();
            if pts.len() < 2 || by_id.get(&id).map_or(false, |o| o.pts.len() >= pts.len()) {
                continue;
            }
            let tags = w["tags"].as_object().map(|o| o.iter().map(|(k, v)| (k.clone(), v.as_str().unwrap_or("").to_string())).collect()).unwrap_or_default();
            by_id.insert(id, OsmWay { id, tags, pts });
        }
        for n in v["xnodes"].as_array().into_iter().flatten() {
            let (Some(id), Some(la), Some(lo)) = (n["id"].as_i64(), n["lat"].as_f64(), n["lon"].as_f64()) else { continue };
            let tags = n["tags"].as_object().map(|o| o.iter().map(|(k, v)| (k.clone(), v.as_str().unwrap_or("").to_string())).collect()).unwrap_or_default();
            xnodes.insert(id, (proj(la, lo), tags));
        }
    }
    let ways: Vec<OsmWay> = by_id.into_values().collect();
    eprintln!("{} OSM ways, {} crossing nodes from {} chunk files", ways.len(), xnodes.len(), files.len());
    let river = River::load(&dir.parent().unwrap().join(format!("{region}.river.json")));

    // Car ways by class, footways (pavement evidence).
    let mut car = SegIndex::new(20.0);
    let mut foot = SegIndex::new(20.0);
    for (i, w) in ways.iter().enumerate() {
        let rk = road_kind(w.tag("highway"));
        if rk == 0 || w.tag("area") == "yes" {
            continue;
        }
        if rk == road::FOOTWAY || rk == road::PEDESTRIAN {
            if w.tag("footway") != "crossing" && !w.tunnel() {
                foot.add(i, &w.pts);
            }
        } else if !w.tunnel() {
            car.add(i, &w.pts);
        }
    }

    // Buildings of all tiles (walls by a road; housing for noise walls).
    let mut walls = SegIndex::new(20.0);
    let mut wall_pts: Vec<(Vec<P2>, bool)> = Vec::new();
    for (_, _, m, _) in &tiles {
        for b in &m.buildings {
            if b.pts.len() >= 3 {
                let mut ring = b.pts.clone();
                ring.push(b.pts[0]);
                walls.add(wall_pts.len(), &ring);
                wall_pts.push((ring, kta_core::data::kind::housing(b.kind)));
            }
        }
    }

    let mut st = Stats::default();
    let mut new_ext: Vec<Vec<RoadExt>> = Vec::new();
    let mut near = Vec::new();
    for (_, _, m, _) in &tiles {
        let mut out = Vec::with_capacity(m.roads.len());
        for r in &m.roads {
            st.roads += 1;
            out.push(road_ext(r, &ways, &car, &foot, &walls, &wall_pts, river.as_ref(), &mut near, &mut st));
        }
        new_ext.push(out);
    }

    // Tunnels, tracks and crossings, each in the tile its piece's middle falls in.
    let mut tunnels: Vec<Vec<Way>> = vec![Vec::new(); tiles.len()];
    let mut tracks: Vec<Vec<Way>> = vec![Vec::new(); tiles.len()];
    let mut xings: Vec<Vec<Xing>> = vec![Vec::new(); tiles.len()];
    let mut names: Vec<Vec<String>> = vec![Vec::new(); tiles.len()];
    for w in &ways {
        let rk = road_kind(w.tag("highway"));
        let rail = w.tag("railway");
        let way = if rk != 0 && !matches!(rk, road::FOOTWAY | road::PEDESTRIAN) && w.tunnel() && w.tag("area") != "yes" {
            let ow = w.tag("oneway");
            let oneway = matches!(ow, "yes" | "1" | "true" | "-1") || w.tag("junction") == "roundabout";
            let mut pts = w.pts.clone();
            if ow == "-1" {
                pts.reverse();
            }
            let layer = if w.layer() < 0 { w.layer() } else { -1 };
            Some((Way { pts, kind: rk | if oneway { ONEWAY } else { 0 }, n: parse_num(w.tag("lanes")).unwrap_or(0.0) as u8, width: road_width(w, rk, oneway), layer: layer.max(-9) as i8, flags: 0, name: 0 }, true))
        } else if matches!(rail, "rail" | "light_rail" | "subway" | "narrow_gauge") && !w.tunnel() {
            let svc = w.tag("service");
            let kind = if rail == "subway" {
                track::SUBWAY
            } else {
                match svc {
                    "yard" => track::YARD,
                    "siding" | "spur" | "crossover" => track::SIDING,
                    _ => track::MAIN,
                }
            };
            let mut flags = 0;
            if w.bridge() || w.layer() > 0 {
                flags |= track::BRIDGE;
            }
            if w.tag("embankment") == "yes" {
                flags |= track::EMBANKMENT;
            }
            if w.tag("cutting") == "yes" {
                flags |= track::CUTTING;
            }
            if !w.tag("electrified").is_empty() && w.tag("electrified") != "no" {
                flags |= track::ELECTRIFIED;
            }
            let n = parse_num(w.tag("tracks")).map_or(1, |v| v.clamp(1.0, 8.0) as u8);
            Some((Way { pts: w.pts.clone(), kind, n, width: 3.0 + 4.0 * (n as f32 - 1.0), layer: w.layer().clamp(0, 9) as i8, flags, name: 0 }, false))
        } else {
            None
        };
        let Some((way, tunnel)) = way else { continue };
        let name = w.tag("name").to_string();
        // Runs inside the built tiles (tracks: off the river, which draws its own rail decks).
        let mut runs: Vec<Vec<P2>> = Vec::new();
        let mut cur: Vec<P2> = Vec::new();
        for p in densify(&way.pts, 10.0) {
            let ok = tile_at.contains_key(&key(p)) && (tunnel || river.as_ref().map_or(true, |r| !r.near(p, 12.0)));
            if ok {
                cur.push(p);
            } else if cur.len() >= 2 {
                runs.push(std::mem::take(&mut cur));
            } else {
                cur.clear();
            }
        }
        if cur.len() >= 2 {
            runs.push(cur);
        }
        for run in runs {
            let run = simplify(&run, 0.05);
            for piece in pieces(&run, t) {
                let (lo, hi) = bbox(&piece);
                let ti = tile_at[&key([(lo[0] + hi[0]) * 0.5, (lo[1] + hi[1]) * 0.5])];
                let len: f32 = piece.windows(2).map(|s| dist2(s[0], s[1]).sqrt()).sum();
                let mut wp = way.clone();
                wp.pts = piece;
                let ni = names[ti].iter().position(|n| *n == name).unwrap_or_else(|| {
                    names[ti].push(name.clone());
                    names[ti].len() - 1
                });
                wp.name = ni as u16;
                if tunnel {
                    st.tunnels += 1;
                    tunnels[ti].push(wp);
                } else {
                    st.tracks += 1;
                    st.track_km += len / 1000.0;
                    tracks[ti].push(wp);
                }
            }
        }
        let _ = w.id;
    }
    // Level crossings the chunks have no node for: a surface track and a street at grade sharing
    // a vertex (the crossing node itself).
    {
        let q = data::vkey;
        let mut road_v: HashMap<(i32, i32), u8> = HashMap::new();
        for w in &ways {
            let rk = road_kind(w.tag("highway"));
            if rk == 0 || w.tunnel() || w.bridge() || w.layer() != 0 {
                continue;
            }
            let foot = matches!(rk, road::FOOTWAY | road::PEDESTRIAN);
            for &p in &w.pts {
                let e = road_v.entry(q(p)).or_insert(2);
                *e = (*e).min(if foot { 1 } else { 0 });
            }
        }
        let mut seen: std::collections::BTreeSet<(i32, i32)> = xnodes.values().map(|(p, _)| q(*p)).collect();
        for w in &ways {
            if !matches!(w.tag("railway"), "rail" | "light_rail") || w.tunnel() || w.bridge() || w.layer() != 0 {
                continue;
            }
            for &p in &w.pts {
                let k = q(p);
                if let Some(&kind) = road_v.get(&k) {
                    if kind < 2 && seen.insert(k) {
                        let mut tags = HashMap::new();
                        tags.insert("railway".to_string(), if kind == 0 { "level_crossing" } else { "crossing" }.to_string());
                        xnodes.insert(-(xnodes.len() as i64) - 1, (p, tags));
                    }
                }
            }
        }
    }
    for (p, tags) in xnodes.values() {
        let Some(&ti) = tile_at.get(&key(*p)) else { continue };
        let kind = match (tags.get("railway").map(|s| s.as_str()), tags.get("crossing:barrier").map(|s| s.as_str())) {
            (Some("crossing"), _) => xing::FOOT,
            (Some("level_crossing"), Some("full" | "yes" | "double_full")) => xing::FULL,
            (Some("level_crossing"), Some("no")) => xing::LIGHTS,
            (Some("level_crossing"), _) => xing::HALF,
            _ => continue,
        };
        st.xings += 1;
        xings[ti].push(Xing { x: p[0], z: p[1], kind });
    }

    eprintln!(
        "{} roads, {} matched to OSM ways: {} motorroad, {} bridge or raised, {} by the river; {} sides with a pavement, {} pavements taken off by the rules; sides with guardrail {}, barrier {}, noise wall {}",
        st.roads, st.matched, st.motor, st.bridges, st.river, st.walk_sides, st.walk_dropped, st.barrier_sides[1], st.barrier_sides[2], st.barrier_sides[3]
    );
    eprintln!("{} tunnel pieces, {} track pieces ({:.1} km), {} level crossings", st.tunnels, st.tracks, st.track_km, st.xings);
    if dry {
        return;
    }
    let mut written = 0;
    let mut man_out = man_txt.clone();
    for (ti, ((ix, iz), f, m, old)) in tiles.iter_mut().enumerate() {
        m.road_ext = if m.roads.is_empty() { Vec::new() } else { std::mem::take(&mut new_ext[ti]) };
        // Names: those of the road tables first (indices kept), the new ones after.
        m.tunnels.clear();
        m.tracks.clear();
        let tn = std::mem::take(&mut tunnels[ti]);
        let tr = std::mem::take(&mut tracks[ti]);
        // Drop names only the old tunnel / track lists used? They stay (harmless, a few bytes).
        let remap: Vec<u16> = names[ti].iter().map(|n| m.intern(n)).collect();
        m.tunnels = tn.into_iter().map(|mut w| (w.name = remap[w.name as usize], w).1).collect();
        m.tracks = tr.into_iter().map(|mut w| (w.name = remap[w.name as usize], w).1).collect();
        m.xings = std::mem::take(&mut xings[ti]);
        let off = [(*ix as f32 + 0.5) * t, (*iz as f32 + 0.5) * t];
        let b = data::write_tile(m, off);
        if b != *old {
            std::fs::write(dir.parent().unwrap().join(&*f), &b).unwrap();
            written += 1;
        }
        let key = format!("\"file\":\"{f}\",\"bytes\":");
        let at = man_out.find(&key).unwrap_or_else(|| panic!("manifest entry for {f}")) + key.len();
        let end = at + man_out[at..].find(|c: char| !c.is_ascii_digit()).unwrap();
        man_out.replace_range(at..end, &b.len().to_string());
    }
    std::fs::write(&man_path, man_out).unwrap();
    eprintln!("wrote {written} tiles");
}

fn bbox(p: &[P2]) -> (P2, P2) {
    let (mut lo, mut hi) = ([f32::MAX; 2], [f32::MIN; 2]);
    for q in p {
        lo = [lo[0].min(q[0]), lo[1].min(q[1])];
        hi = [hi[0].max(q[0]), hi[1].max(q[1])];
    }
    (lo, hi)
}

/// Extra points so no step is longer than `step` (for clipping against tiles and the river).
fn densify(pts: &[P2], step: f32) -> Vec<P2> {
    let mut out = vec![pts[0]];
    for w in pts.windows(2) {
        let n = (dist2(w[0], w[1]).sqrt() / step).ceil().max(1.0) as usize;
        for k in 1..=n {
            let f = k as f32 / n as f32;
            out.push([w[0][0] + (w[1][0] - w[0][0]) * f, w[0][1] + (w[1][1] - w[0][1]) * f]);
        }
    }
    out
}

/// Drops points that lie on the line between their neighbours (within `tol` m).
fn simplify(pts: &[P2], tol: f32) -> Vec<P2> {
    let mut out: Vec<P2> = vec![pts[0]];
    for i in 1..pts.len() {
        if i + 1 < pts.len() {
            let a = *out.last().unwrap();
            let (c, _) = closest_on_segment(pts[i], a, pts[i + 1]);
            if dist2(c, pts[i]) < tol * tol {
                continue;
            }
        }
        out.push(pts[i]);
    }
    out
}

/// Pieces of a polyline whose box is no wider than `t` (the cut point in both).
fn pieces(pts: &[P2], t: f32) -> Vec<Vec<P2>> {
    let mut out = Vec::new();
    let mut cur: Vec<P2> = Vec::new();
    let (mut lo, mut hi) = ([f32::MAX; 2], [f32::MIN; 2]);
    for &p in pts {
        let nlo = [lo[0].min(p[0]), lo[1].min(p[1])];
        let nhi = [hi[0].max(p[0]), hi[1].max(p[1])];
        if cur.len() >= 2 && (nhi[0] - nlo[0] > t * 0.9 || nhi[1] - nlo[1] > t * 0.9) {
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
    out
}

/// Fraction of samples along one side of a road (`sd` > 0 left) that `hit` says yes to.
fn side_share(pts: &[P2], sd: f32, mut hit: impl FnMut(P2, P2, P2) -> bool) -> f32 {
    let s = samples(pts, 8.0, 6.0);
    if s.is_empty() {
        return 0.0;
    }
    let n = s.iter().filter(|(p, d)| hit(*p, *d, [d[1] * sd, -d[0] * sd])).count();
    n as f32 / s.len() as f32
}

#[allow(clippy::too_many_arguments)]
fn road_ext(r: &data::Road, ways: &[OsmWay], car: &SegIndex, foot: &SegIndex, walls: &SegIndex, wall_pts: &[(Vec<P2>, bool)], river: Option<&River>, near: &mut Vec<(u32, u32)>, st: &mut Stats) -> RoadExt {
    let base = r.kind & !ONEWAY;
    let oneway = r.kind & ONEWAY != 0;
    let mut e = RoadExt::default();
    if r.pts.len() < 2 || matches!(base, road::FOOTWAY | road::PEDESTRIAN) {
        return e;
    }
    // The OSM way: vote by length over the road's segments (same class, parallel, within 1.5 m).
    let mut votes: HashMap<u32, f32> = HashMap::new();
    let mut total = 0.0;
    for s in r.pts.windows(2) {
        let l = dist2(s[0], s[1]).sqrt();
        total += l;
        if l < 0.05 {
            continue;
        }
        let d = unit(s[0], s[1]);
        let n = ((l / 6.0).ceil() as usize).clamp(1, 40);
        for k in 0..n {
            let f = (k as f32 + 0.5) / n as f32;
            let p = [s[0][0] + (s[1][0] - s[0][0]) * f, s[0][1] + (s[1][1] - s[0][1]) * f];
            car.near(p, 1.5, near);
            let mut best = (2.25f32, u32::MAX);
            for &(wi, si) in near.iter() {
                let w = &ways[wi as usize];
                let wk = road_kind(w.tag("highway"));
                if wk != base && !(base == road::LINK && wk == road::PRIMARY) {
                    continue;
                }
                let (a, b) = (w.pts[si as usize], w.pts[si as usize + 1]);
                let dd = unit(a, b);
                if (dd[0] * d[0] + dd[1] * d[1]).abs() < 0.9 {
                    continue;
                }
                let (c, _) = closest_on_segment(p, a, b);
                let q = dist2(c, p);
                if q < best.0 {
                    best = (q, wi);
                }
            }
            if best.1 != u32::MAX {
                *votes.entry(best.1).or_default() += l / n as f32;
            }
        }
    }
    let mut vs: Vec<(u32, f32)> = votes.into_iter().collect();
    vs.sort_by(|a, b| b.1.partial_cmp(&a.1).unwrap().then(a.0.cmp(&b.0)));
    let Some(&(wi, v)) = vs.first().filter(|v| v.1 >= total * 0.3) else { return e };
    let _ = v;
    let w = &ways[wi as usize];
    st.matched += 1;
    e.flags |= ext::KNOWN;
    let hw = w.tag("highway");
    let bridge = w.bridge();
    let layer = if w.layer() == 0 && bridge { 1 } else { w.layer() };
    e.layer = layer.clamp(-9, 9) as i8;
    e.lanes = parse_num(w.tag("lanes")).unwrap_or(0.0).clamp(0.0, 16.0) as u8;
    let named_motor = MOTOR_NAMES.iter().any(|n| w.tag("name").starts_with(n));
    let motor = w.tag("motorroad") == "yes" || hw == "motorway" || (hw == "trunk" && named_motor && w.tag("motorroad") != "no");
    let ramp = matches!(hw, "trunk_link" | "motorway_link") || (base == road::LINK && w.tag("motorroad") == "yes");
    if motor || ramp {
        e.flags |= ext::MOTORROAD;
        st.motor += 1;
    }
    if ramp {
        e.flags |= ext::RAMP;
    }
    if bridge || layer > 0 {
        e.flags |= ext::BRIDGE;
        st.bridges += 1;
    }
    if river.map_or(false, |rv| r.pts.iter().any(|&p| rv.near(p, 25.0)) || densify(&r.pts, 20.0).iter().any(|&p| rv.wet(p))) {
        e.flags |= ext::RIVER;
        st.river += 1;
    }
    let raised = e.flags & ext::BRIDGE != 0;
    let river_deck = e.flags & ext::RIVER != 0;
    let h = r.width * 0.5;
    let mut walk = [false; 2];
    let mut edges = [edge::NONE; 2];
    for (k, sd) in [1.0f32, -1.0].into_iter().enumerate() {
        // 4.3 rule 1-2: expressways, their ramps and raised ramps have no pavement.
        if motor || ramp {
            let housing = side_share(&r.pts, sd, |p, _d, n| {
                let q = [p[0] + n[0] * (h + 25.0), p[1] + n[1] * (h + 25.0)];
                walls.near(q, 25.0, near);
                near.iter().any(|&(bi, _)| wall_pts[bi as usize].1)
            });
            edges[k] = if raised || river_deck {
                edge::BARRIER
            } else if oneway && sd > 0.0 {
                // the median side of one carriageway
                edge::BARRIER
            } else if housing > 0.3 {
                edge::NOISE
            } else {
                edge::GUARDRAIL
            };
            continue;
        }
        if !matches!(base, road::PRIMARY | road::SECONDARY | road::TERTIARY) {
            // links, lanes and alleys: no pavement (as before); a raised link has a parapet
            if raised && !river_deck && base == road::LINK {
                edges[k] = edge::BARRIER;
            }
            continue;
        }
        // Separately drawn pavement or a parallel footway within 12 m of the kerb.
        let sep = side_share(&r.pts, sd, |p, d, n| {
            let q = [p[0] + n[0] * (h + 5.0), p[1] + n[1] * (h + 5.0)];
            foot.near(q, 8.0, near);
            near.iter().any(|&(fi, si)| {
                let fw = &ways[fi as usize];
                let (a, b) = (fw.pts[si as usize], fw.pts[si as usize + 1]);
                let dd = unit(a, b);
                if (dd[0] * d[0] + dd[1] * d[1]).abs() < 0.85 {
                    return false;
                }
                let (c, _) = closest_on_segment(p, a, b);
                let v = [c[0] - p[0], c[1] - p[1]];
                let lat = v[0] * n[0] + v[1] * n[1];
                let along = v[0] * d[0] + v[1] * d[1];
                lat > h - 0.5 && lat < h + 12.0 && along.abs() < 6.0
            })
        });
        // sidewalk tags (rule 4)
        let tag_side = |key: &str| -> Option<bool> {
            match w.tag(key) {
                "yes" | "both" => Some(true),
                "no" | "none" => Some(false),
                "separate" => None,
                _ => None,
            }
        };
        let side_key = if sd > 0.0 { "sidewalk:left" } else { "sidewalk:right" };
        let tagged = tag_side(side_key).or_else(|| tag_side("sidewalk:both")).or_else(|| match w.tag("sidewalk") {
            "both" | "yes" => Some(true),
            "no" | "none" => Some(false),
            "left" => Some(sd > 0.0),
            "right" => Some(sd < 0.0),
            _ => None,
        });
        // 'left' / 'right' of the way's own direction: our point order is reversed for oneway=-1
        let tagged = if w.tag("oneway") == "-1" && matches!(w.tag("sidewalk"), "left" | "right") { tagged.map(|_| matches!((w.tag("sidewalk"), sd > 0.0), ("left", false) | ("right", true))) } else { tagged };
        let default = if oneway { sd < 0.0 } else { true };
        let mut yes = match tagged {
            Some(v) => v,
            None if sep > 0.35 => true,
            None if raised && !river_deck => false,
            None => default,
        };
        // 4.3 rule 5: walls standing at the carriageway (no room for a pavement).
        if yes && tagged.is_none() && sep <= 0.35 {
            let hug = side_share(&r.pts, sd, |p, d, n| {
                let q = [p[0] + n[0] * (h + 0.5), p[1] + n[1] * (h + 0.5)];
                walls.near(q, 3.0, near);
                near.iter().any(|&(bi, si)| {
                    let ring = &wall_pts[bi as usize].0;
                    let (c, _) = closest_on_segment(p, ring[si as usize], ring[si as usize + 1]);
                    let v = [c[0] - p[0], c[1] - p[1]];
                    let lat = v[0] * n[0] + v[1] * n[1];
                    lat > -0.5 && lat < h + 1.0 && (v[0] * d[0] + v[1] * d[1]).abs() < 4.0
                })
            });
            if hug > 0.5 {
                yes = false;
                st.walk_dropped += 1;
            }
        }
        if !yes && default && tagged.is_none() && raised {
            st.walk_dropped += 1;
        }
        walk[k] = yes;
        if !yes && raised && !river_deck {
            edges[k] = edge::BARRIER;
        }
    }
    if walk[0] {
        e.flags |= ext::WALK_L;
        st.walk_sides += 1;
    }
    if walk[1] {
        e.flags |= ext::WALK_R;
        st.walk_sides += 1;
    }
    for k in 0..2 {
        st.barrier_sides[edges[k] as usize] += 1;
    }
    e.edge = edges[0] | (edges[1] << 4);
    e
}

/// `kta-datatool --patch-roadgaps <tiles_dir> <region> <roads.osm> [--dry]`: the full build kept
/// only the vertices inside the 구 outline, so a road that leaves it for a moment (or whose OSM way
/// has one vertex outside) stops in mid air and starts again further on. This puts the missing
/// stretches back: OSM ways of car roads that no built road covers, joined into a graph, kept
/// where they lead from one end the build left loose to another built road within `REACH` m.
/// A trunk road's carriageway that does not come back goes on beside the opposite one.
/// Run again it finds nothing left to add.
pub fn patch_roadgaps(args: &[String]) {
    const REACH: f32 = 700.0;
    let (dir, region) = (std::path::Path::new(&args[2]), args[3].as_str());
    let dry = args.iter().any(|a| a == "--dry");
    let (man_path, man_txt, t, mut tiles) = read_tiles(dir, region);
    let man: serde_json::Value = serde_json::from_str(&man_txt).unwrap();
    let (lat0, lon0) = (man["origin"][0].as_f64().unwrap(), man["origin"][1].as_f64().unwrap());
    let (kx, kz) = (111_320.0 * lat0.to_radians().cos(), 110_574.0);
    let tile_at: HashMap<(i32, i32), usize> = tiles.iter().enumerate().map(|(i, t)| (t.0, i)).collect();
    let key = |p: P2| ((p[0] / t).floor() as i32, (p[1] / t).floor() as i32);

    let txt = std::fs::read_to_string(&args[4]).expect("roads.osm");
    let doc = roxmltree::Document::parse(&txt).expect("parse osm");
    let mut nodes: HashMap<i64, P2> = HashMap::new();
    let mut ways: Vec<OsmWay> = Vec::new();
    let mut refs: Vec<Vec<i64>> = Vec::new();
    for n in doc.root_element().children() {
        let num = |k: &str| n.attribute(k).and_then(|v| v.parse::<f64>().ok());
        if n.has_tag_name("node") {
            if let (Some(id), Some(la), Some(lo)) = (n.attribute("id").and_then(|v| v.parse().ok()), num("lat"), num("lon")) {
                nodes.insert(id, [((lo - lon0) * kx) as f32, (-(la - lat0) * kz) as f32]);
            }
        } else if n.has_tag_name("way") {
            let tags: HashMap<String, String> = n.children().filter(|c| c.has_tag_name("tag")).filter_map(|c| Some((c.attribute("k")?.to_string(), c.attribute("v")?.to_string()))).collect();
            let mut ids: Vec<i64> = n.children().filter(|c| c.has_tag_name("nd")).filter_map(|c| c.attribute("ref")?.parse().ok()).filter(|r| nodes.contains_key(r)).collect();
            if tags.get("oneway").map_or(false, |v| v == "-1") {
                ids.reverse();
            }
            let pts: Vec<P2> = ids.iter().map(|r| nodes[r]).collect();
            let w = OsmWay { id: n.attribute("id").and_then(|v| v.parse().ok()).unwrap_or(0), tags, pts };
            if ids.len() >= 2 && !OWN_WAYS.iter().any(|o| o.0 == w.id) && !w.tunnel() && w.tag("area") != "yes" && road_kind(w.tag("highway")) != 0 {
                ways.push(w);
                refs.push(ids);
            }
        }
    }
    eprintln!("{} car ways in {}", ways.len(), args[4]);

    // The built car roads, and the ends only one of them has.
    let vk = data::vkey;
    let mut built = SegIndex::new(20.0);
    let mut lines: Vec<(Vec<P2>, u8, f32, i8)> = Vec::new();
    let mut deg: HashMap<(i32, i32), (u32, bool)> = HashMap::new();
    for (_, _, m) in &tiles {
        for (ri, r) in m.roads.iter().enumerate() {
            let base = r.kind & !ONEWAY;
            let car = !matches!(base, road::FOOTWAY | road::PEDESTRIAN | road::BUS);
            for (i, p) in r.pts.iter().enumerate() {
                let d = deg.entry(vk(*p)).or_default();
                d.0 += 1;
                d.1 |= car && (i == 0 || i + 1 == r.pts.len());
            }
            if car {
                built.add(lines.len(), &r.pts);
                lines.push((r.pts.clone(), r.kind, r.width, m.ext(ri).layer as i8));
            }
        }
    }
    let loose = |p: P2| deg.get(&vk(p)).map_or(false, |d| d.0 == 1 && d.1);
    let mut near = Vec::new();
    // Is this spot of a way already road? (a built one along it)
    let mut covered = |p: P2, d: P2, oneway: bool, w: f32| -> bool {
        built.near(p, 9.0, &mut near);
        near.iter().any(|&(li, si)| {
            let (l, k, lw, _) = &lines[li as usize];
            let (a, b) = (l[si as usize], l[si as usize + 1]);
            let dd = unit(a, b);
            let c = dd[0] * d[0] + dd[1] * d[1];
            if (if oneway && k & ONEWAY != 0 { c } else { c.abs() }) < 0.8 {
                return false;
            }
            let (q, _) = closest_on_segment(p, a, b);
            dist2(q, p).sqrt() < (w.min(*lw) * 0.55).clamp(2.5, 7.0)
        })
    };

    // Uncovered stretches: way, points, and at each end what it meets (a built road's point).
    struct Gap {
        way: usize,
        pts: Vec<P2>,
        ends: [i64; 2],
        len: f32,
    }
    let mut gaps: Vec<Gap> = Vec::new();
    let mut use_n: HashMap<i64, u32> = HashMap::new();
    for r in &refs {
        for i in r {
            *use_n.entry(*i).or_default() += 1;
        }
    }
    for (wi, w) in ways.iter().enumerate() {
        let rk = road_kind(w.tag("highway"));
        let oneway = matches!(w.tag("oneway"), "yes" | "1" | "true" | "-1") || w.tag("junction") == "roundabout";
        let width = road_width(w, rk, oneway);
        // Samples every 4 m at most, with the way's own nodes among them.
        let mut s: Vec<(P2, i64, bool)> = Vec::new();
        for (i, seg) in w.pts.windows(2).enumerate() {
            let l = dist2(seg[0], seg[1]).sqrt();
            if l < 0.05 {
                continue;
            }
            let (d, n) = (unit(seg[0], seg[1]), (l / 4.0).ceil().max(1.0) as usize);
            for k in 0..n {
                let f = k as f32 / n as f32;
                let g = (k as f32 + 0.5) / n as f32;
                let at = |f: f32| [seg[0][0] + (seg[1][0] - seg[0][0]) * f, seg[0][1] + (seg[1][1] - seg[0][1]) * f];
                let mid = at(g);
                let there = tile_at.contains_key(&key(mid));
                s.push((at(f), if k == 0 { refs[wi][i] } else { 0 }, covered(mid, d, oneway, width) || !there));
            }
        }
        if s.is_empty() {
            continue;
        }
        s.push((*w.pts.last().unwrap(), *refs[wi].last().unwrap(), true));
        // Runs of uncovered steps, cut where another way shares the node.
        let mut i = 0;
        while i + 1 < s.len() {
            if s[i].2 {
                i += 1;
                continue;
            }
            let a = i;
            let mut b = i;
            while b + 1 < s.len() && !s[b].2 {
                b += 1;
                if s[b].1 != 0 && use_n[&s[b].1] > 1 {
                    break;
                }
            }
            let pts: Vec<P2> = s[a..=b].iter().map(|q| q.0).collect();
            let len = pts.windows(2).map(|q| dist2(q[0], q[1]).sqrt()).sum();
            // An end inside a way has a node of its own (negative: way and sample).
            let id = |k: usize| if s[k].1 != 0 { s[k].1 } else { -((wi as i64) << 20 | k as i64) - 1 };
            gaps.push(Gap { way: wi, pts, ends: [id(a), id(b)], len });
            i = b;
        }
    }
    // What a graph node touches of the built network: a loose end near it, else the nearest road.
    let mut anchor: HashMap<i64, (P2, bool)> = HashMap::new();
    let ends_list: Vec<P2> = lines.iter().flat_map(|l| [l.0[0], *l.0.last().unwrap()]).filter(|p| loose(*p)).collect();
    let mut hits = Vec::new();
    for g in &gaps {
        for (e, p) in [(g.ends[0], g.pts[0]), (g.ends[1], *g.pts.last().unwrap())] {
            if anchor.contains_key(&e) {
                continue;
            }
            if let Some(q) = ends_list.iter().filter(|q| dist2(**q, p) < 81.0).min_by(|a, b| dist2(**a, p).total_cmp(&dist2(**b, p))) {
                anchor.insert(e, (*q, true));
                continue;
            }
            built.near(p, 3.0, &mut hits);
            let mut best = (9.0f32, p);
            for &(li, si) in &hits {
                // (a road of another layer only passes over or under here)
                if lines[li as usize].3 as i32 != ways[g.way].layer() {
                    continue;
                }
                let l = &lines[li as usize].0;
                // a built vertex if there is one close by, else the point on the line
                for q in [l[si as usize], l[si as usize + 1]] {
                    let d = dist2(q, p) * 0.5;
                    if d < best.0 {
                        best = (d, q);
                    }
                }
                let (q, _) = closest_on_segment(p, l[si as usize], l[si as usize + 1]);
                if dist2(q, p) < best.0 {
                    best = (dist2(q, p), q);
                }
            }
            if best.0 < 9.0 {
                anchor.insert(e, (best.1, false));
            }
        }
    }
    // From every loose end: the shortest way along the gaps to any other built point.
    let mut adj: HashMap<i64, Vec<usize>> = HashMap::new();
    for (i, g) in gaps.iter().enumerate() {
        adj.entry(g.ends[0]).or_default().push(i);
        adj.entry(g.ends[1]).or_default().push(i);
    }
    let mut keep: std::collections::BTreeSet<usize> = Default::default();
    let mut starts: Vec<(i64, P2)> = anchor.iter().filter(|(_, a)| a.1).map(|(k, a)| (*k, a.0)).collect();
    starts.sort_by_key(|s| s.0);
    let mut joined = 0;
    for &(s, sp) in &starts {
        let mut d: BTreeMap<i64, (f32, usize)> = BTreeMap::new();
        d.insert(s, (0.0, usize::MAX));
        let mut open = vec![s];
        let mut goal: Option<(f32, i64)> = None;
        while let Some(k) = open.iter().enumerate().min_by(|a, b| d[a.1].0.total_cmp(&d[b.1].0)).map(|v| v.0) {
            let n = open.swap_remove(k);
            let dn = d[&n].0;
            if n != s && anchor.get(&n).map_or(false, |a| dist2(a.0, sp) > 4.0) {
                goal = Some((dn, n));
                break;
            }
            for &gi in adj.get(&n).into_iter().flatten() {
                let g = &gaps[gi];
                let o = if g.ends[0] == n { g.ends[1] } else { g.ends[0] };
                let v = dn + g.len;
                if v < REACH && d.get(&o).map_or(true, |q| v < q.0) {
                    d.insert(o, (v, gi));
                    if !open.contains(&o) {
                        open.push(o);
                    }
                }
            }
        }
        if let Some((_, mut n)) = goal {
            joined += 1;
            while n != s {
                let gi = d[&n].1;
                keep.insert(gi);
                let g = &gaps[gi];
                n = if g.ends[0] == n { g.ends[1] } else { g.ends[0] };
            }
        }
    }

    // A carriageway that never comes back to the map still goes on as far as the opposite one is
    // built beside it (it was cut where its own way left the outline, on a bridge even).
    let mut twins = 0;
    for &(s, sp) in &starts {
        if gaps.iter().enumerate().any(|(i, g)| keep.contains(&i) && g.ends.contains(&s)) {
            continue;
        }
        let (mut n, mut seen, mut run) = (s, vec![s], 0.0);
        while let Some(&gi) = adj.get(&n).into_iter().flatten().find(|&&gi| {
            let (g, w) = (&gaps[gi], &ways[gaps[gi].way]);
            let o = if g.ends[0] == n { g.ends[1] } else { g.ends[0] };
            matches!(w.tag("highway"), "motorway" | "trunk") && w.tag("oneway") == "yes" && !seen.contains(&o)
        }) {
            let (g, w) = (&gaps[gi], &ways[gaps[gi].way]);
            let (rk, fwd) = (road_kind(w.tag("highway")), g.ends[0] == n);
            let mut pts = g.pts.clone();
            if !fwd {
                pts.reverse();
            }
            let mut beside = |p: P2, d: P2| {
                built.near(p, 40.0, &mut hits);
                hits.iter().any(|&(li, si)| {
                    let (l, k, _, _) = &lines[li as usize];
                    let (a, b) = (l[si as usize], l[si as usize + 1]);
                    let (dd, ab) = (unit(a, b), dist2(a, b).max(1e-6));
                    let t = ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / ab;
                    let c = (dd[0] * d[0] + dd[1] * d[1]) * if fwd { 1.0 } else { -1.0 };
                    k & ONEWAY != 0 && k & !ONEWAY == rk && c < -0.8 && (0.0..=1.0).contains(&t) && dist2(closest_on_segment(p, a, b).0, p) < 1600.0
                })
            };
            let mut m = 1;
            while m < pts.len() && beside(pts[m], unit(pts[m - 1], pts[m])) {
                m += 1;
            }
            let (whole, way, last) = (m == pts.len(), g.way, if fwd { g.ends[1] } else { g.ends[0] });
            if m > 1 {
                pts.truncate(m);
                run += pts.windows(2).map(|q| dist2(q[0], q[1]).sqrt()).sum::<f32>();
                if whole {
                    keep.insert(gi);
                } else {
                    let end = i64::MIN + gaps.len() as i64;
                    let ends = if fwd { [n, end] } else { [end, n] };
                    if !fwd {
                        pts.reverse();
                    }
                    keep.insert(gaps.len());
                    gaps.push(Gap { way, pts, ends, len: 0.0 });
                }
            }
            if !whole {
                break;
            }
            seen.push(last);
            n = last;
        }
        if run > 0.0 {
            twins += 1;
            eprintln!("  the carriageway ending at ({:.0}, {:.0}) goes on {run:.0} m beside the opposite one", sp[0], sp[1]);
        }
    }

    // Streets at grade must not run through buildings that stand there.
    let mut walls = SegIndex::new(20.0);
    let mut wall_pts: Vec<(Vec<P2>, bool)> = Vec::new();
    for (_, _, m) in &tiles {
        for b in m.buildings.iter().filter(|b| b.pts.len() >= 3) {
            let mut ring = b.pts.clone();
            ring.push(b.pts[0]);
            walls.add(wall_pts.len(), &ring);
            wall_pts.push((ring, kta_core::data::kind::housing(b.kind)));
        }
    }
    let river = River::load(&dir.parent().unwrap().join(format!("{region}.river.json")));
    let mut car = SegIndex::new(20.0);
    for (i, w) in ways.iter().enumerate() {
        car.add(i, &w.pts);
    }
    let foot = SegIndex::new(20.0);
    let mut st = Stats::default();
    let mut near2 = Vec::new();
    let (mut n_add, mut km, mut blocked, mut by_kind) = (0, 0.0f32, 0, [0u32; 16]);
    // Pieces of one way that follow each other become one road again.
    let mut left: Vec<usize> = keep.into_iter().collect();
    left.sort_by_key(|&i| (gaps[i].way, i));
    let mut k = 0;
    while k < left.len() {
        let g0 = &gaps[left[k]];
        let (wi, first) = (g0.way, g0.ends[0]);
        let mut pts = g0.pts.clone();
        let mut last = g0.ends[1];
        while k + 1 < left.len() && gaps[left[k + 1]].way == wi && gaps[left[k + 1]].ends[0] == last {
            k += 1;
            pts.extend_from_slice(&gaps[left[k]].pts[1..]);
            last = gaps[left[k]].ends[1];
        }
        k += 1;
        let w = &ways[wi];
        let n = pts.len();
        // Vertices other pieces join at stay; the rest of the 4 m samples go.
        let shared: Vec<P2> = refs[wi].iter().filter(|r| use_n[*r] > 1).map(|r| nodes[r]).collect();
        let mut out = vec![pts[0]];
        let mut from = 0;
        for i in 1..n {
            if i + 1 == n || shared.iter().any(|q| dist2(*q, pts[i]) < 0.01) {
                out.extend_from_slice(&simplify(&pts[from..=i], 0.03)[1..]);
                from = i;
            }
        }
        if let Some(a) = anchor.get(&first) {
            out[0] = a.0;
        }
        if let Some(a) = anchor.get(&last) {
            *out.last_mut().unwrap() = a.0;
        }
        out.dedup_by(|a, b| dist2(*a, *b) < 0.04);
        if out.len() < 2 {
            continue;
        }
        let rk = road_kind(w.tag("highway"));
        let raised = w.bridge() || w.layer() > 0;
        if !raised {
            let hit = densify(&out, 3.0).iter().any(|p| {
                walls.near(*p, 60.0, &mut near2);
                let mut b: Vec<u32> = near2.iter().map(|q| q.0).collect();
                b.dedup();
                b.iter().any(|&b| point_in_polygon(*p, &wall_pts[b as usize].0))
            });
            if hit {
                blocked += 1;
                continue;
            }
        }
        let oneway = matches!(w.tag("oneway"), "yes" | "1" | "true" | "-1") || w.tag("junction") == "roundabout";
        for piece in pieces(&densify(&out, t * 0.45), t) {
            // (the vertices other pieces join at stay here too)
            let mut thin = vec![piece[0]];
            let mut from = 0;
            for i in 1..piece.len() {
                if i + 1 == piece.len() || shared.iter().any(|q| dist2(*q, piece[i]) < 0.01) {
                    thin.extend_from_slice(&simplify(&piece[from..=i], 0.03)[1..]);
                    from = i;
                }
            }
            let piece = thin;
            let (lo, hi) = bbox(&piece);
            let Some(&ti) = tile_at.get(&key([(lo[0] + hi[0]) * 0.5, (lo[1] + hi[1]) * 0.5])) else { continue };
            let len: f32 = piece.windows(2).map(|s| dist2(s[0], s[1]).sqrt()).sum();
            let r = data::Road { pts: piece, kind: rk | if oneway { ONEWAY } else { 0 }, width: road_width(w, rk, oneway), name: 0 };
            let mut e = road_ext(&r, &ways, &car, &foot, &walls, &wall_pts, river.as_ref(), &mut near2, &mut st);
            e.flags |= ext::KNOWN;
            if dry || std::env::var("LIST").is_ok() {
                println!("{:.0} m {} '{}' layer {} ({:.0}, {:.0}) -> ({:.0}, {:.0}) way {}", len, w.tag("highway"), w.tag("name"), e.layer, r.pts[0][0], r.pts[0][1], r.pts.last().unwrap()[0], r.pts.last().unwrap()[1], w.id);
            }
            let m = &mut tiles[ti].2;
            let name = m.intern(w.tag("name"));
            m.road_ext.resize(m.roads.len(), RoadExt::default());
            m.roads.push(data::Road { name, ..r });
            m.road_ext.push(e);
            n_add += 1;
            km += len / 1000.0;
            by_kind[rk as usize & 15] += 1;
        }
    }
    eprintln!("{} loose ends, {} on a missing stretch, {} joined; {} roads added ({:.1} km, by kind {:?}), {} left out for a building in the way", ends_list.len(), starts.len(), joined, n_add, km, by_kind, blocked);
    if dry {
        return;
    }
    let n = join_ends(&mut tiles, false);
    eprintln!("{n} road ends on another road's line joined to it");
    write_tiles(dir, &man_path, &man_txt, &tiles, t);
}

pub type Tiles = Vec<((i32, i32), String, MapData)>;

/// The tiles as they are on disk (each must read back byte for byte), the manifest and its text.
pub fn read_tiles(dir: &std::path::Path, region: &str) -> (std::path::PathBuf, String, f32, Tiles) {
    let man_path = dir.parent().unwrap().join(format!("{region}.tiles.json"));
    let man_txt = std::fs::read_to_string(&man_path).expect("tiles manifest");
    let man: serde_json::Value = serde_json::from_str(&man_txt).unwrap();
    let t = man["tile"].as_f64().unwrap() as f32;
    let mut tiles: Tiles = Vec::new();
    for e in man["tiles"].as_array().unwrap() {
        let f = e["file"].as_str().unwrap().to_string();
        let bytes = std::fs::read(dir.parent().unwrap().join(&f)).unwrap();
        let m = data::parse(&bytes).unwrap();
        let ij = (e["ix"].as_i64().unwrap() as i32, e["iz"].as_i64().unwrap() as i32);
        assert!(data::write_tile(&m, [(ij.0 as f32 + 0.5) * t, (ij.1 as f32 + 0.5) * t]) == bytes, "{f} does not read back byte for byte");
        tiles.push((ij, f, m));
    }
    (man_path, man_txt, t, tiles)
}

/// Writes the tiles that changed and their sizes in the manifest.
pub fn write_tiles(dir: &std::path::Path, man_path: &std::path::Path, man_txt: &str, tiles: &Tiles, t: f32) {
    let mut man_out = man_txt.to_string();
    let mut written = Vec::new();
    for ((ix, iz), f, m) in tiles {
        let b = data::write_tile(m, [(*ix as f32 + 0.5) * t, (*iz as f32 + 0.5) * t]);
        let path = dir.parent().unwrap().join(f);
        if std::fs::read(&path).unwrap() != b {
            std::fs::write(&path, &b).unwrap();
            written.push(f.as_str());
        }
        let key = format!("\"file\":\"{f}\",\"bytes\":");
        let at = man_out.find(&key).unwrap_or_else(|| panic!("manifest entry for {f}")) + key.len();
        let end = at + man_out[at..].find(|c: char| !c.is_ascii_digit()).unwrap();
        man_out.replace_range(at..end, &b.len().to_string());
    }
    std::fs::write(man_path, man_out).unwrap();
    eprintln!("wrote {} tiles: {}", written.len(), written.join(" "));
}

/// How near a road's end lies to the middle of another's segment to be on it (m; the tiles keep
/// 0.1 m).
const ON_LINE: f32 = 0.15;

/// Puts a vertex into every car road where the end of another one lies on it between two of its
/// own: ways are joined where they share a vertex, and only there. An end some road already shares
/// is left alone, and so is one on a road of another layer (it passes over or under), unless the
/// two are bridge and approach (one `ext::BRIDGE`, the end's own line running on along the other).
/// Where the other road has a vertex within `ON_LINE` (a road cut at a tile border, the cut rounded
/// one way in one tile and the other way in the next) the end moves onto it instead.
fn join_ends(tiles: &mut Tiles, say: bool) -> usize {
    let vk = data::vkey;
    let car = |r: &data::Road| !matches!(r.kind & !ONEWAY, road::FOOTWAY | road::PEDESTRIAN | road::BUS) && r.pts.len() >= 2;
    let mut uses: HashMap<(i32, i32), u32> = HashMap::new();
    let mut at: Vec<(usize, usize)> = Vec::new();
    let mut segs = SegIndex::new(20.0);
    for (ti, (_, _, m)) in tiles.iter().enumerate() {
        for (ri, r) in m.roads.iter().enumerate().filter(|q| car(q.1)) {
            for p in &r.pts {
                *uses.entry(vk(*p)).or_default() += 1;
            }
            segs.add(at.len(), &r.pts);
            at.push((ti, ri));
        }
    }
    // (road, its segment, how far along it, the vertex)
    let mut put: Vec<(usize, u32, f32, P2)> = Vec::new();
    // (road, which vertex, where to)
    let mut moved: Vec<(usize, usize, P2)> = Vec::new();
    let mut near = Vec::new();
    for (li, &(ti, ri)) in at.iter().enumerate() {
        let m = &tiles[ti].2;
        let r = &m.roads[ri];
        for (ei, e, b) in [(0, r.pts[0], r.pts[1]), (r.pts.len() - 1, r.pts[r.pts.len() - 1], r.pts[r.pts.len() - 2])] {
            if uses[&vk(e)] != 1 {
                continue;
            }
            segs.near(e, 1.0, &mut near);
            let mut best: Option<(f32, usize, u32, f32)> = None;
            for &(o, si) in &near {
                if o as usize == li {
                    continue;
                }
                let (tj, rj) = at[o as usize];
                let (n, q) = (&tiles[tj].2, &tiles[tj].2.roads[rj]);
                let (a, c) = (q.pts[si as usize], q.pts[si as usize + 1]);
                let (p, u) = closest_on_segment(e, a, c);
                let d = dist2(p, e).sqrt();
                let (ea, eo) = (m.ext(ri), n.ext(rj));
                let (da, dc) = (unit(b, e), unit(a, c));
                let along = (da[0] * dc[0] + da[1] * dc[1]).abs() > 0.8;
                let level = ea.layer == eo.layer || (along && (ea.flags ^ eo.flags) & ext::BRIDGE != 0);
                if d < ON_LINE && best.map_or(true, |b| d < b.0) {
                    if level {
                        best = Some((d, o as usize, si, u));
                    } else if say {
                        println!("left ({:.1}, {:.1}): layers {} and {}", e[0], e[1], ea.layer, eo.layer);
                    }
                }
            }
            if let Some((d, o, si, u)) = best {
                if say {
                    let q = &tiles[at[o].0].2.roads[at[o].1];
                    println!("({:.1}, {:.1}) kind {} on kind {} '{}', {d:.2} m off its line, in {}", e[0], e[1], r.kind & !ONEWAY, q.kind & !ONEWAY, tiles[at[o].0].2.name(q.name), tiles[at[o].0].1);
                }
                let q = &tiles[at[o].0].2.roads[at[o].1].pts;
                match [q[si as usize], q[si as usize + 1]].into_iter().find(|v| dist2(*v, e).sqrt() < ON_LINE) {
                    Some(v) => {
                        *uses.entry(vk(v)).or_default() += 1;
                        moved.push((li, ei, v));
                    }
                    None => put.push((o, si, u, e)),
                }
            }
        }
    }
    // from the far end of each road, so that the segment numbers hold
    put.sort_by(|a, b| (a.0, b.1).cmp(&(b.0, a.1)).then(b.2.total_cmp(&a.2)));
    let n = put.len() + moved.len();
    for (l, i, v) in moved {
        let (ti, ri) = at[l];
        tiles[ti].2.roads[ri].pts[i] = v;
    }
    for (o, si, _, p) in put {
        let (ti, ri) = at[o];
        tiles[ti].2.roads[ri].pts.insert(si as usize + 1, p);
    }
    n
}

/// A street's end that sits on a flyover passing straight over it goes to the end of a street of its class,
/// up to 12 m off the way it heads (at 독립문 통일로 had come up against the flyover, which then came
/// down to it in the middle of the junction). Returns how many moved.
fn off_flyovers(tiles: &mut Tiles) -> usize {
    let vk = data::vkey;
    let main = |r: &data::Road| matches!(r.kind & !ONEWAY, road::PRIMARY | road::SECONDARY | road::TERTIARY) && r.pts.len() >= 2;
    // per point: (kind, on a bridge, the ways out of it)
    let mut at: HashMap<(i32, i32), Vec<(u8, bool, Vec<P2>)>> = HashMap::new();
    for (_, _, m) in tiles.iter() {
        for (ri, r) in m.roads.iter().enumerate().filter(|q| q.1.pts.len() >= 2) {
            if matches!(r.kind & !ONEWAY, road::FOOTWAY | road::PEDESTRIAN | road::BUS) {
                continue;
            }
            for (i, &p) in r.pts.iter().enumerate() {
                let out = [i.checked_sub(1), (i + 1 < r.pts.len()).then_some(i + 1)].into_iter().flatten().map(|j| unit(p, r.pts[j])).collect();
                at.entry(vk(p)).or_default().push((r.kind & !ONEWAY, m.ext(ri).flags & ext::BRIDGE != 0, out));
            }
        }
    }
    let streets: Vec<(P2, u8)> = at.iter().flat_map(|(k, l)| l.iter().filter(|q| !q.1 && q.2.len() == 1).map(move |q| ([k.0 as f32 * data::Q, k.1 as f32 * data::Q], q.0))).collect();
    let mut n = 0;
    for (_, _, m) in tiles.iter_mut() {
        for ri in 0..m.roads.len() {
            if !main(&m.roads[ri]) || m.ext(ri).flags & ext::BRIDGE != 0 || m.ext(ri).layer != 0 {
                continue;
            }
            let (kind, l) = (m.roads[ri].kind & !ONEWAY, m.roads[ri].pts.len());
            for (e, b) in [(0, 1), (l - 1, l - 2)] {
                let (p, q) = (m.roads[ri].pts[e], m.roads[ri].pts[b]);
                let others = &at[&vk(p)];
                let up: Vec<P2> = others.iter().filter(|o| o.1).flat_map(|o| o.2.iter().copied()).collect();
                let through = up.iter().enumerate().any(|(i, a)| up[i + 1..].iter().any(|c| a[0] * c[0] + a[1] * c[1] < -0.94));
                if !through || others.iter().filter(|o| !o.1).count() != 1 {
                    continue;
                }
                let d = unit(q, p);
                let to = streets.iter().filter(|s| s.1 == kind && vk(s.0) != vk(p) && vk(s.0) != vk(q) && dist2(s.0, p) < 144.0 && { let u = unit(q, s.0); u[0] * d[0] + u[1] * d[1] > 0.8 }).min_by(|a, b| dist2(a.0, p).total_cmp(&dist2(b.0, p)));
                if let Some(s) = to {
                    println!("({:.1}, {:.1}) '{}' off the flyover to ({:.1}, {:.1})", p[0], p[1], m.name(m.roads[ri].name), s.0[0], s.0[1]);
                    m.roads[ri].pts[e] = s.0;
                    n += 1;
                }
            }
        }
    }
    n
}

/// `kta-datatool --patch-roadjoins <tiles_dir> <region> [--dry]`: `join_ends` on built tiles. Run
/// again it changes nothing. `--patch-roadgaps` does the same after what it adds.
pub fn patch_roadjoins(args: &[String]) {
    let dir = std::path::Path::new(&args[2]);
    let (man_path, man_txt, t, mut tiles) = read_tiles(dir, &args[3]);
    let n = join_ends(&mut tiles, true);
    eprintln!("{n} road ends on another road's line joined to it");
    eprintln!("{} street ends off a flyover", off_flyovers(&mut tiles));
    if !args.iter().any(|a| a == "--dry") {
        write_tiles(dir, &man_path, &man_txt, &tiles, t);
    }
}

/// Ways that a hand-built site draws itself, so they are not streets of the map: (way, a point on
/// it). The driving ramps before 국회의사당 and the bridge between them are part of its model.
const OWN_WAYS: [(i64, P2); 3] = [(639689392, [-998.6, 2895.6]), (639689395, [-957.5, 2863.0]), (639689397, [-916.0, 2830.5])];
/// Streets a hand-built site leaves open where OSM has a tunnel (points, width; one way): under
/// that bridge.
const OWN_LINKS: [(&[P2], f32); 1] = [(&[[-933.0, 2855.0], [-970.0, 2885.0]], 3.0)];

/// `kta-datatool --patch-ownways <tiles_dir> <region>`: takes `OWN_WAYS` out of the tiles and joins
/// the streets of `OWN_LINKS`. Running it again changes nothing.
pub fn patch_ownways(args: &[String]) {
    let dir = std::path::Path::new(&args[2]);
    let (man_path, man_txt, t, mut tiles) = read_tiles(dir, &args[3]);
    let (mut out, mut add) = (0, 0);
    for (_, _, m) in tiles.iter_mut() {
        m.road_ext.resize(m.roads.len(), RoadExt::default());
        let keep: Vec<bool> = m
            .roads
            .iter()
            .map(|r| r.kind & !ONEWAY == road::SERVICE && r.pts.len() == 2)
            .zip(&m.roads)
            .map(|(service, r)| !(service && OWN_WAYS.iter().any(|w| dist2(closest_on_segment(w.1, r.pts[0], r.pts[1]).0, w.1) < 1.0)))
            .collect();
        out += keep.iter().filter(|k| !**k).count();
        let mut k = keep.iter();
        m.roads.retain(|_| *k.next().unwrap());
        let mut k = keep.iter();
        m.road_ext.retain(|_| *k.next().unwrap());
    }
    for (pts, width) in OWN_LINKS {
        // its ends are the ends of the streets there
        let end = |p: P2| tiles.iter().flat_map(|t| t.2.roads.iter()).flat_map(|r| [r.pts[0], *r.pts.last().unwrap()]).filter(|q| dist2(*q, p) < 4.0).min_by(|a, b| dist2(*a, p).total_cmp(&dist2(*b, p))).unwrap_or(p);
        let pts: Vec<P2> = pts.iter().map(|&p| end(p)).collect();
        if tiles.iter().any(|t| t.2.roads.iter().any(|r| r.pts.len() == 2 && dist2(r.pts[0], pts[0]) < 0.1 && dist2(r.pts[1], pts[1]) < 0.1)) {
            continue;
        }
        let at = ((pts[0][0] / t).floor() as i32, (pts[0][1] / t).floor() as i32);
        if let Some(q) = tiles.iter_mut().find(|q| q.0 == at) {
            q.2.roads.push(data::Road { pts, kind: road::SERVICE | ONEWAY, width, name: 0 });
            q.2.road_ext.push(RoadExt { flags: ext::KNOWN, ..RoadExt::default() });
            add += 1;
        }
    }
    eprintln!("{out} streets out that a hand-built site draws itself, {add} joined under one");
    if !args.iter().any(|a| a == "--dry") {
        write_tiles(dir, &man_path, &man_txt, &tiles, t);
    }
}

/// `kta-datatool --patch-exits <tiles_dir> <region> x,z [x,z ...] [--dry]`: street entrances of
/// the subway that a road added later runs through (`examples/entroad.rs` lists them) go to the
/// nearest place, up to 20 m off and turned as they are, where their opening is clear of every
/// carriageway, building and other opening. One that stands clear is left alone.
pub fn patch_exits(args: &[String]) {
    use kta_core::subway::{entrance_rect, rects_overlap, settle_entrances};
    const REACH: f32 = 20.0;
    let dir = std::path::Path::new(&args[2]);
    let (man_path, man_txt, t, mut tiles) = read_tiles(dir, &args[3]);
    for a in args[4..].iter().filter(|a| !a.starts_with("--")) {
        let v: Vec<f32> = a.split(',').map(|x| x.parse().expect("x,z")).collect();
        let to = [v[0], v[1]];
        let Some((ti, ei)) = tiles.iter().enumerate().flat_map(|(ti, t)| t.2.entrances.iter().enumerate().map(move |(ei, e)| (ti, ei, dist2([e.x, e.z], to)))).filter(|e| e.2 < 4.0).min_by(|a, b| a.2.total_cmp(&b.2)).map(|e| (e.0, e.1)) else {
            eprintln!("no entrance at {a}");
            continue;
        };
        let e = data::Entrance { ..tiles[ti].2.entrances[ei] };
        let at = [e.x, e.z];
        let near = |p: P2, r: f32| (p[0] - at[0]).abs() < r && (p[1] - at[1]).abs() < r;
        let (mut segs, mut walls, mut others) = (Vec::new(), Vec::new(), Vec::new());
        for (_, _, m) in &tiles {
            for (ri, r) in m.roads.iter().enumerate().filter(|(_, r)| !matches!(r.kind & !ONEWAY, road::PEDESTRIAN | road::FOOTWAY)) {
                if m.ext(ri).layer == 0 {
                    segs.extend(r.pts.windows(2).filter(|s| dist2(closest_on_segment(at, s[0], s[1]).0, at) < 60.0 * 60.0).map(|s| (s[0], s[1], r.width * 0.5 + 0.35)));
                }
            }
            walls.extend(m.buildings.iter().filter(|b| b.pts.iter().any(|&p| near(p, 80.0))).map(|b| b.pts.clone()));
            others.extend(m.entrances.iter().filter(|o| near([o.x, o.z], 60.0) && [o.x, o.z] != at).map(|o| data::Entrance { ..*o }));
        }
        // (as the game has them: turned out of each other's way)
        settle_entrances(&mut others);
        let clear = |x: f32, z: f32| {
            let c = data::Entrance { x, z, ..e };
            let rect = entrance_rect(&c);
            let q = rect.corners();
            !others.iter().any(|o| rects_overlap(&rect, &entrance_rect(o)))
                && (0..=8).all(|i| {
                    (0..=4).all(|j| {
                        // (corners in order round the opening)
                        let (u, w) = (i as f32 / 8.0, j as f32 / 4.0);
                        let mix = |k: usize| (q[0][k] * (1.0 - u) + q[1][k] * u) * (1.0 - w) + (q[3][k] * (1.0 - u) + q[2][k] * u) * w;
                        let p = [mix(0), mix(1)];
                        segs.iter().all(|s| dist2(closest_on_segment(p, s.0, s.1).0, p) >= s.2 * s.2) && !walls.iter().any(|b| point_in_polygon(p, b))
                    })
                })
        };
        let n = (REACH * 4.0) as i32;
        let mut best = (-n..=n)
            .flat_map(|i| (-n..=n).map(move |j| (i as f32 * 0.25, j as f32 * 0.25)))
            .map(|(x, z)| (x.hypot(z), x, z))
            .filter(|c| c.0 <= REACH)
            .collect::<Vec<_>>();
        best.sort_by(|a, b| a.0.total_cmp(&b.0));
        match best.into_iter().find(|&(_, x, z)| clear(e.x + x, e.z + z)) {
            Some((d, x, z)) => {
                eprintln!("exit {} at ({:.1}, {:.1}) moved {d:.1} m to ({:.1}, {:.1})", e.exit_no, e.x, e.z, e.x + x, e.z + z);
                let o = &mut tiles[ti].2.entrances[ei];
                (o.x, o.z) = (e.x + x, e.z + z);
            }
            None => eprintln!("exit {} at ({:.1}, {:.1}): no clear place within {REACH} m", e.exit_no, e.x, e.z),
        }
    }
    if !args.iter().any(|a| a == "--dry") {
        write_tiles(dir, &man_path, &man_txt, &tiles, t);
    }
}
