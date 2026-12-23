//! `kta-datatool --patch-passages <tiles_dir> <region> <register.tsv> <passages.json> [--dry]`:
//! no way a car can drive runs into a building. `--patch-roadclear` cuts footprints off the
//! streets (main roads to alleys); this pass settles what it leaves, in this order:
//!
//! 1. Ways OSM tags as passing under a building (tools/world/passages_osm.py) that the build took
//!    for tunnels are laid at street level again, if they join the streets at both ends.
//! 2. Service ways that meet a wall. A dead end stops a car's nose short of the wall,
//!    or where walls either side leave a car no room. A private way (parking aisle,
//!    driveway) deep in a building, a way that stays in one for more than `LONG`, and any way into
//!    a landmark's own footprint stop at the walls either side. All others go on through: the
//!    footprint is cut back off them as off an alley, over that stretch only.
//! 3. Where the register's outline (as surveyed, before any cut) reaches `DEEP` or more to both
//!    sides of the street, the building is not a misfit of two surveys but stands over the street:
//!    the strip cut out of it comes back as a `data::Passage`, its storeys over the open street.
//!    So do the tagged ways' buildings. Single-storey ones stay cut.
//!
//! Run it after `--patch-roads` (which finds the tunnels again) and `--patch-roadclear`. Running
//! it again changes nothing: the passages are worked out afresh from the register each time.

use super::{roadclear_maps, signed_area};
use geo::{Area, BooleanOps, ConvexHull, Coord, LineString, MultiPolygon, Polygon};
use kta_core::data::{self, ext, road, Building, MapData, Passage, Road, RoadExt, ONEWAY};
use kta_core::geom::{centroid, clean_polygon, closest_on_segment, dist2, point_in_polygon, P2};
use kta_core::roadclear::{band_through, SERVICE_BAND};
use std::collections::{HashMap, HashSet};

/// How far a building reaches either side of a street that runs under it, at least (m):
/// setback.rs's limit of what two surveys may differ by.
const DEEP: f32 = 4.0;
/// Two storeys: lower than this nothing fits over the street.
const TALL: f32 = 7.0;
/// A way inside one building for longer than this is part of it (a car park, a concourse).
const LONG: f32 = 45.0;
/// Tagged ways longer than this are real tunnels or basements.
const TAGGED_MAX: f32 = 180.0;
/// A wall nearer to a service way's line than this stops a car on it.
const NEAR: f32 = 0.95;
const STEP: f32 = 0.25;
/// A way stopped less than this past one of its corners stops at the corner: so short a leg folds
/// the drawn ribbon over and leaves a hole in the asphalt.
const STUB: f32 = 2.0;

fn d(a: P2, b: P2) -> f32 {
    dist2(a, b).sqrt()
}

fn length(p: &[P2]) -> f32 {
    p.windows(2).map(|w| d(w[0], w[1])).sum()
}

/// The point `s` metres along a polyline (past its ends: straight on), and its direction.
fn at(p: &[P2], s: f32) -> (P2, P2) {
    let mut left = s;
    let n = p.len();
    for (i, w) in p.windows(2).enumerate() {
        let l = d(w[0], w[1]);
        if l < 1e-4 {
            continue;
        }
        let u = [(w[1][0] - w[0][0]) / l, (w[1][1] - w[0][1]) / l];
        if left <= l || i + 2 == n {
            return ([w[0][0] + u[0] * left, w[0][1] + u[1] * left], u);
        }
        left -= l;
    }
    (p[n - 1], [1.0, 0.0])
}

/// The part of a polyline between two distances along it.
fn sub(p: &[P2], s0: f32, s1: f32) -> Vec<P2> {
    let mut out = vec![at(p, s0).0];
    let mut s = 0.0;
    for w in p.windows(2) {
        s += d(w[0], w[1]);
        if s > s0 + 0.02 && s < s1 - 0.02 {
            out.push(w[1]);
        }
    }
    out.push(at(p, s1).0);
    out
}

fn line_dist(p: P2, l: &[P2]) -> f32 {
    l.windows(2).map(|w| dist2(p, closest_on_segment(p, w[0], w[1]).0)).fold(f32::MAX, f32::min).sqrt()
}

/// Polygons by the 24 m squares their boxes touch.
struct Feet {
    f: Vec<(usize, usize, Vec<P2>)>,
    grid: HashMap<(i32, i32), Vec<u32>>,
}

const C: f32 = 24.0;

fn cell(p: P2) -> (i32, i32) {
    ((p[0] / C).floor() as i32, (p[1] / C).floor() as i32)
}

fn bbox(p: &[P2]) -> (P2, P2) {
    p.iter().fold(([f32::MAX; 2], [f32::MIN; 2]), |(a, b), q| ([a[0].min(q[0]), a[1].min(q[1])], [b[0].max(q[0]), b[1].max(q[1])]))
}

impl Feet {
    fn new(it: impl Iterator<Item = (usize, usize, Vec<P2>)>) -> Feet {
        let mut o = Feet { f: Vec::new(), grid: HashMap::new() };
        for e in it {
            if e.2.len() < 3 {
                continue;
            }
            let (lo, hi) = bbox(&e.2);
            let (a, b) = (cell([lo[0] - 1.0, lo[1] - 1.0]), cell([hi[0] + 1.0, hi[1] + 1.0]));
            for x in a.0..=b.0 {
                for z in a.1..=b.1 {
                    o.grid.entry((x, z)).or_default().push(o.f.len() as u32);
                }
            }
            o.f.push(e);
        }
        o
    }
    fn of(maps: &[MapData]) -> Feet {
        Feet::new(maps.iter().enumerate().flat_map(|(mi, m)| m.buildings.iter().enumerate().map(move |(bi, b)| (mi, bi, b.pts.clone()))))
    }
    /// The footprints whose squares p is in.
    fn near(&self, p: P2) -> &[u32] {
        self.grid.get(&cell(p)).map_or(&[], |v| v.as_slice())
    }
    fn edge(&self, i: u32, p: P2) -> f32 {
        let f = &self.f[i as usize].2;
        (0..f.len()).map(|k| dist2(p, closest_on_segment(p, f[k], f[(k + 1) % f.len()]).0)).fold(f32::MAX, f32::min).sqrt()
    }
    /// How far p lies inside the footprint it is in (negative: how far off the nearest), and which.
    fn depth(&self, p: P2) -> (f32, Option<u32>) {
        let mut best = (-1.0f32, None);
        for &i in self.near(p) {
            let e = self.edge(i, p);
            let v = if point_in_polygon(p, &self.f[i as usize].2) { e } else { -e };
            if v > best.0 {
                best = (v, Some(i));
            }
        }
        best
    }
    /// Does a car on a way running along `u` find no room at p, or beside it (as
    /// kta-core/examples/lanecheck.rs measures)?
    fn shut(&self, p: P2, u: P2) -> bool {
        (-4..=4).all(|j| { let e = j as f32 * 0.3; self.depth([p[0] + u[1] * e, p[1] - u[0] * e]).0 > -0.9 })
    }
}

/// A way's new end (its last point) back at the corner before it when that is nearer than `STUB`.
fn no_stub(p: &mut Vec<P2>) -> bool {
    let n = p.len();
    while p.len() > 2 && d(p[p.len() - 1], p[p.len() - 2]) < STUB {
        p.pop();
    }
    p.len() < n
}

fn poly(p: &[P2]) -> Polygon<f64> {
    Polygon::new(LineString::from(p.iter().map(|q| Coord { x: q[0] as f64, y: q[1] as f64 }).collect::<Vec<_>>()), vec![])
}

fn ring(l: &LineString<f64>) -> Vec<P2> {
    let mut v: Vec<P2> = l.0.iter().map(|c| [c.x as f32, c.y as f32]).collect();
    if v.len() > 1 && v[0] == v[v.len() - 1] {
        v.pop();
    }
    v
}

/// Strips along a line as `roadclear` cuts them (one per segment, round ends), as one shape.
fn strip(l: &[P2], half: f32) -> MultiPolygon<f64> {
    let mut b = kta_core::roadclear::Bands::new(std::iter::empty());
    for w in l.windows(2) {
        b.add(w[0], w[1], half);
    }
    let mut out = MultiPolygon::new(vec![]);
    for i in 0..b.len() {
        out = out.union(&poly(&b.capsule(i)));
    }
    out
}

struct Tagged {
    kind: u8,
    width: f32,
    name: String,
    pts: Vec<P2>,
}

fn car(k: u8) -> bool {
    matches!(k & !ONEWAY, road::PRIMARY | road::SECONDARY | road::TERTIARY | road::RESIDENTIAL | road::SERVICE | road::LINK)
}

pub fn patch_passages(args: &[String]) {
    let (dir, region) = (std::path::Path::new(&args[2]), args[3].as_str());
    let base = dir.parent().unwrap();
    let dry = args.iter().any(|a| a == "--dry");
    let man_path = base.join(format!("{region}.tiles.json"));
    let man_txt = std::fs::read_to_string(&man_path).expect("tiles manifest");
    let man: serde_json::Value = serde_json::from_str(&man_txt).unwrap();
    let t = man["tile"].as_f64().unwrap() as f32;
    let (lat0, lon0) = (man["origin"][0].as_f64().unwrap(), man["origin"][1].as_f64().unwrap());
    let (kx, kz) = (111_320.0 * lat0.to_radians().cos(), 110_574.0);
    let proj = |la: f64, lo: f64| -> P2 { [((lo - lon0) * kx) as f32, (-(la - lat0) * kz) as f32] };
    let mut maps: Vec<MapData> = Vec::new();
    let mut files: Vec<((i32, i32), String, Vec<u8>)> = Vec::new();
    let off = |ij: (i32, i32)| [(ij.0 as f32 + 0.5) * t, (ij.1 as f32 + 0.5) * t];
    for e in man["tiles"].as_array().unwrap() {
        let f = e["file"].as_str().unwrap().to_string();
        let bytes = std::fs::read(base.join(&f)).unwrap();
        let m = data::parse(&bytes).unwrap();
        let ij = (e["ix"].as_i64().unwrap() as i32, e["iz"].as_i64().unwrap() as i32);
        assert!(data::write_tile(&m, off(ij)) == bytes, "{f} does not read back byte for byte");
        maps.push(m);
        files.push((ij, f, bytes));
    }
    let before: Vec<(usize, usize, usize)> = maps.iter().map(|m| (m.buildings.len(), m.roads.len(), m.tunnels.len())).collect();
    maps.iter_mut().for_each(|m| m.passages.clear());

    // The register's outlines as surveyed.
    let mut outlines: Vec<Vec<P2>> = Vec::new();
    for line in std::fs::read_to_string(&args[4]).expect("register").lines() {
        let f: Vec<&str> = line.split('\t').collect();
        if line.starts_with('#') || f.len() < 4 {
            continue;
        }
        let mut pts: Vec<P2> = f[3].split(';').filter_map(|q| q.split_once(',')).filter_map(|(a, b)| Some(proj(a.parse().ok()?, b.parse().ok()?))).collect();
        clean_polygon(&mut pts, 0.25);
        if pts.len() >= 3 {
            outlines.push(pts);
        }
    }
    let reg = Feet::new(outlines.iter().enumerate().map(|(i, o)| (0, i, o.clone())));

    let js: serde_json::Value = serde_json::from_str(&std::fs::read_to_string(&args[5]).expect("passages.json")).unwrap();
    let pts_of = |e: &serde_json::Value| -> Vec<P2> { e["p"].as_array().unwrap().iter().map(|q| proj(q[0].as_f64().unwrap(), q[1].as_f64().unwrap())).collect() };
    let private: Vec<Vec<P2>> = js["private"].as_array().unwrap().iter().map(pts_of).collect();
    let mut tagged: Vec<Tagged> = js["tagged"]
        .as_array()
        .unwrap()
        .iter()
        .map(|e| Tagged {
            kind: e["k"].as_u64().unwrap() as u8 | if e["ow"].as_bool().unwrap() { ONEWAY } else { 0 },
            width: 0.0,
            name: e["name"].as_str().unwrap().to_string(),
            pts: pts_of(e),
        })
        .filter(|w| w.pts.len() >= 2 && length(&w.pts) <= TAGGED_MAX)
        // (under a building of the register, or the short link between two that are)
        .filter(|w| {
            let l = length(&w.pts);
            let n = (l / 0.5).ceil() as usize;
            l < 5.0 || (0..=n).filter(|&i| reg.depth(at(&w.pts, l * i as f32 / n as f32).0).0 > 0.0).count() * 5 >= n
        })
        .collect();

    // Footprints that stay whole: gate buildings with their portals, landmarks and what stands on
    // piers over a through road already.
    let read = |f: String| std::fs::read_to_string(base.join(f)).ok().and_then(|s| serde_json::from_str::<serde_json::Value>(&s).ok()).unwrap_or_default();
    let marks: Vec<P2> = read(format!("{region}.landmarks.json"))["landmarks"].as_array().into_iter().flatten().filter_map(|l| Some([l["x"].as_f64()? as f32, l["z"].as_f64()? as f32])).collect();
    let portals: Vec<Vec<P2>> = read(format!("{region}.places.json"))["portals"]
        .as_array()
        .into_iter()
        .flatten()
        .map(|p| p["p"].as_array().unwrap().chunks(2).map(|c| [c[0].as_f64().unwrap() as f32, c[1].as_f64().unwrap() as f32]).collect())
        .collect();
    let by_mark = |p: &[P2]| { let c = centroid(p); marks.iter().any(|m| d(*m, c) < 60.0) };
    let mut merged = MapData::default();
    maps.iter().for_each(|m| merged.merge(m.clone()));
    let mut keep: Vec<P2> = kta_core::overroad::find(&merged).iter().map(|h| centroid(&merged.buildings[h.0].pts)).collect();
    keep.extend(merged.buildings.iter().filter(|b| b.pts.len() >= 3 && by_mark(&b.pts)).map(|b| centroid(&b.pts)));
    drop(merged);

    // 1. Tagged ways back at street level.
    let near_road = |maps: &[MapData], p: P2, r: f32| maps.iter().flat_map(|m| &m.roads).filter(|q| car(q.kind) && line_dist(p, &q.pts) < r).map(|q| (q.kind & !ONEWAY, q.width)).collect::<Vec<_>>();
    loop {
        // (joined at both ends to a street or to another of them; what is not falls away)
        let ends: Vec<[P2; 2]> = tagged.iter().map(|w| [w.pts[0], w.pts[w.pts.len() - 1]]).collect();
        let ok: Vec<bool> = tagged
            .iter()
            .enumerate()
            .map(|(i, w)| {
                let joins = |p: P2, r: f32| !near_road(&maps, p, r).is_empty() || tagged.iter().enumerate().any(|(j, v)| j != i && line_dist(p, &v.pts) < 0.5);
                // (a main road may end at the edge of the built map, short of the cross street)
                let far = if w.kind & !ONEWAY <= road::TERTIARY { 12.0 } else { 1.5 };
                ends[i].iter().all(|&p| joins(p, far)) && ends[i].iter().any(|&p| joins(p, 1.5))
            })
            .collect();
        if ok.iter().all(|&o| o) {
            break;
        }
        let mut it = ok.iter();
        tagged.retain(|_| *it.next().unwrap());
    }
    let mut laid = 0;
    for w in &mut tagged {
        let k = w.kind & !ONEWAY;
        let joined = [w.pts[0], w.pts[w.pts.len() - 1]].iter().flat_map(|&p| near_road(&maps, p, 1.5)).filter(|r| r.0 == k).map(|r| r.1).fold(0.0, f32::max);
        w.width = if joined > 0.0 { joined } else { [0.0, 6.5, 6.5, 6.5, 6.0, 4.0][k as usize] };
    }
    // (chains: a piece between two others takes their width)
    for i in 0..tagged.len() {
        let e = [tagged[i].pts[0], tagged[i].pts[tagged[i].pts.len() - 1]];
        let w = tagged.iter().filter(|v| v.kind == tagged[i].kind && e.iter().any(|&p| line_dist(p, &v.pts) < 0.5)).map(|v| v.width).fold(0.0, f32::max);
        tagged[i].width = w;
    }
    for w in &tagged {
        let l = length(&w.pts);
        let n = l.ceil() as usize;
        let k = w.kind & !ONEWAY;
        let samples: Vec<P2> = (0..=n).map(|i| at(&w.pts, l * i as f32 / n as f32).0).collect();
        let there = samples.iter().filter(|&&p| near_road(&maps, p, 0.8).iter().any(|r| r.0 == k)).count();
        if there * 10 < samples.len() * 8 {
            let mid = at(&w.pts, l * 0.5).0;
            let ij = ((mid[0] / t).floor() as i32, (mid[1] / t).floor() as i32);
            if let Some(mi) = files.iter().position(|f| f.0 == ij) {
                let name = maps[mi].intern(&w.name);
                if !maps[mi].road_ext.is_empty() {
                    maps[mi].road_ext.push(RoadExt { flags: ext::KNOWN, ..Default::default() });
                }
                maps[mi].roads.push(Road { pts: w.pts.clone(), kind: w.kind, width: w.width, name });
                laid += 1;
                eprintln!("  laid at street level: kind {k}, {l:.0} m at ({:.0}, {:.0}) {}", mid[0], mid[1], w.name);
            }
        }
        for m in maps.iter_mut() {
            m.tunnels.retain(|u| {
                let l = length(&u.pts);
                !(0..=8).all(|i| line_dist(at(&u.pts, l * i as f32 / 8.0).0, &w.pts) < 1.0)
            });
        }
    }
    // (A tunnel that comes out onto one of these, but goes nowhere itself: its lining would stand
    // in the street.)
    for m in maps.iter_mut() {
        m.tunnels.retain(|u| {
            let onto = |p: P2| tagged.iter().any(|w| line_dist(p, &w.pts) < 0.5);
            let stub = onto(u.pts[0]) || onto(u.pts[u.pts.len() - 1]);
            if stub {
                eprintln!("  tunnel onto a street at grade taken out: ({:.0}, {:.0}), {:.0} m", u.pts[0][0], u.pts[0][1], length(&u.pts));
            }
            !stub
        });
    }
    // Two carriageways side by side under one building: what stands between them is posts, not a
    // slice of the building.
    let mut extra: Vec<(P2, P2, f32)> = Vec::new();
    for (i, w) in tagged.iter().enumerate() {
        let l = length(&w.pts);
        let mut last: Option<(P2, f32)> = None;
        for s in 0..=(l / 2.0) as usize {
            let p = at(&w.pts, s as f32 * 2.0).0;
            let gap = tagged
                .iter()
                .enumerate()
                .filter(|(j, v)| *j > i && v.kind & !ONEWAY == w.kind & !ONEWAY && w.kind & !ONEWAY <= road::TERTIARY)
                .flat_map(|(_, v)| v.pts.windows(2).map(move |q| (closest_on_segment(p, q[0], q[1]).0, v.width)))
                .map(|(q, vw)| (d(p, q), q, (w.width + vw) * 0.5))
                .filter(|&(g, _, both)| g > both && g < both + 6.0)
                .min_by(|a, b| a.0.partial_cmp(&b.0).unwrap());
            let here = gap.map(|(g, q, _)| ([(p[0] + q[0]) * 0.5, (p[1] + q[1]) * 0.5], g * 0.5));
            if let (Some((a, ha)), Some((b, hb))) = (last, here) {
                extra.push((a, b, ha.max(hb)));
            }
            last = here;
        }
    }
    let medians = extra.clone();
    let on_tagged = |p: P2| tagged.iter().any(|w| line_dist(p, &w.pts) < 1.0);

    // 2. Service ways. Again until nothing is left to cut (a strip can bare the next wall).
    let vk = |p: P2| ((p[0] * 10.0).round() as i32, (p[1] * 10.0).round() as i32);
    let (mut stopped, mut parted, mut gone) = (0, 0, 0);
    let mut st = kta_core::roadclear::Stats::default();
    let mut met: HashSet<(usize, i32, i32)> = HashSet::new();
    let mut corners: HashSet<(i32, i32)> = HashSet::new();
    for round in 0..8 {
        // (as they will be read back: the tiles round to 5 cm)
        for (m, f) in maps.iter_mut().zip(&files) {
            *m = data::parse(&data::write_tile(m, off(f.0))).unwrap();
        }
        let feet = Feet::of(&maps);
        let mut deg: HashMap<(i32, i32), u32> = HashMap::new();
        for r in maps.iter().flat_map(|m| &m.roads) {
            r.pts.iter().for_each(|p| *deg.entry(vk(*p)).or_default() += 1);
        }
        let mut cuts = 0;
        for mi in 0..maps.len() {
            let m = &mut maps[mi];
            let mut add: Vec<(Road, Option<RoadExt>)> = Vec::new();
            let mut drop: Vec<usize> = Vec::new();
            for ri in 0..m.roads.len() {
                let r = &m.roads[ri];
                if r.kind & !ONEWAY != road::SERVICE || r.pts.len() < 2 {
                    continue;
                }
                let l = length(&r.pts);
                let n = (l / STEP).ceil().max(1.0) as usize;
                let pos = |i: usize| l * i as f32 / n as f32;
                let dep: Vec<(f32, Option<u32>)> = (0..=n).map(|i| feet.depth(at(&r.pts, pos(i)).0)).collect();
                let no_room = |i: usize| { let (p, u) = at(&r.pts, pos(i)); feet.shut(p, u) };
                let loose = [r.pts[0], r.pts[r.pts.len() - 1]].map(|p| deg[&vk(p)] == 1);
                let mut out: Vec<(f32, f32)> = Vec::new();
                let mut i = 0;
                while i <= n {
                    if dep[i].0 <= -NEAR {
                        i += 1;
                        continue;
                    }
                    let a = i;
                    while i <= n && dep[i].0 > -NEAR {
                        i += 1;
                    }
                    let b = i - 1;
                    let dead = a == 0 && loose[0] || b == n && loose[1];
                    let inn: Vec<usize> = (a..=b).filter(|&k| dep[k].0 > 0.0).collect();
                    let (Some(&i0), Some(&i1)) = (inn.first(), inn.last()) else {
                        // beside a wall, not in it
                        if !dead {
                            let p = sub(&r.pts, pos(a), pos(b));
                            extra.extend(p.windows(2).map(|w| (w[0], w[1], SERVICE_BAND)));
                            cuts += 1;
                        } else if let (Some(k0), Some(k1)) = ((a..=b).find(|&k| no_room(k)), (a..=b).rev().find(|&k| no_room(k))) {
                            // a loose end pinched between walls stops short of them
                            let head = a == 0 && loose[0] && !(b == n && loose[1] && n - k1 < k0);
                            out.push(if head { (0.0, pos(k1) + STEP + 0.1) } else { (pos(k0) - STEP - 0.1, l) });
                            stopped += 1;
                        }
                        continue;
                    };
                    let deepest = inn.iter().map(|&k| dep[k].0).fold(0.0, f32::max);
                    let mid = at(&r.pts, (pos(i0) + pos(i1)) * 0.5).0;
                    let held = inn.iter().filter_map(|&k| dep[k].1).any(|f| { let c = centroid(&feet.f[f as usize].2); keep.iter().any(|k| d(*k, c) < 1.0) });
                    let own = private.iter().any(|w| line_dist(mid, w) < 1.0) && deepest > 2.0;
                    let long = inn.len() as f32 * STEP > LONG && deepest > DEEP;
                    if on_tagged(mid) && !held {
                    } else if dead || held || own || long {
                        // (as far off the wall as a car's own nose needs)
                        let (mut k0, mut k1) = (i0, i1);
                        while k0 > a && no_room(k0 - 1) {
                            k0 -= 1;
                        }
                        while k1 < b && no_room(k1 + 1) {
                            k1 += 1;
                        }
                        let from = if a == 0 && loose[0] { 0.0 } else { (pos(k0) - STEP - 0.1).min(pos(i0) - 0.5) };
                        let to = if b == n && loose[1] { l } else { (pos(k1) + STEP + 0.1).max(pos(i1) + 0.5) };
                        out.push((from, to));
                        stopped += (dead && !held) as usize;
                        parted += (!dead || held) as usize;
                        continue;
                    }
                    let p = sub(&r.pts, pos(a), pos(b));
                    extra.extend(p.windows(2).map(|w| (w[0], w[1], SERVICE_BAND)));
                    met.insert((mi, mid[0] as i32, mid[1] as i32));
                    cuts += 1;
                }
                if out.is_empty() {
                    continue;
                }
                let mut s = 0.0;
                let mut left: Vec<Vec<P2>> = Vec::new();
                for (a, b) in out.into_iter().chain([(l, l)]) {
                    if a - s >= 2.0 {
                        let mut p = sub(&r.pts, s, a);
                        if a < l && no_stub(&mut p) {
                            corners.insert(vk(p[p.len() - 1]));
                        }
                        if s > 0.0 {
                            p.reverse();
                            if no_stub(&mut p) {
                                corners.insert(vk(p[p.len() - 1]));
                            }
                            p.reverse();
                        }
                        left.push(p);
                    }
                    s = b;
                }
                let e = m.road_ext.get(ri).copied();
                let mut it = left.into_iter();
                match it.next() {
                    Some(p) => {
                        add.extend(it.map(|p| (Road { pts: p, ..m.roads[ri].clone() }, e)));
                        m.roads[ri].pts = p;
                    }
                    None => drop.push(ri),
                }
            }
            gone += drop.len();
            for &ri in drop.iter().rev() {
                m.roads.remove(ri);
                if ri < m.road_ext.len() {
                    m.road_ext.remove(ri);
                }
            }
            for (r, e) in add {
                m.roads.push(r);
                if let Some(e) = e {
                    m.road_ext.push(e);
                }
            }
        }
        if cuts == 0 && (round > 0 || laid == 0) {
            break;
        }
        let mut refs: Vec<&mut MapData> = maps.iter_mut().collect();
        let (s, _) = roadclear_maps(&mut refs, &keep, &extra);
        st.cut += s.cut;
        st.split += s.split;
        st.removed += s.removed;
        st.area += s.area;
        st.boxes_moved += s.boxes_moved;
        st.boxes_dropped += s.boxes_dropped;
        st.signs_moved += s.signs_moved;
        st.kept = s.kept;
        extra = medians.clone();
    }
    // (another way's loose end as short past such a corner folds there as well)
    let mut deg: HashMap<(i32, i32), u32> = HashMap::new();
    maps.iter().flat_map(|m| &m.roads).flat_map(|r| &r.pts).for_each(|p| *deg.entry(vk(*p)).or_default() += 1);
    for r in maps.iter_mut().flat_map(|m| &mut m.roads).filter(|r| r.kind & !ONEWAY == road::SERVICE) {
        for _ in 0..2 {
            let n = r.pts.len();
            if n > 2 && deg[&vk(r.pts[n - 1])] == 1 && corners.contains(&vk(r.pts[n - 2])) && d(r.pts[n - 1], r.pts[n - 2]) < STUB {
                r.pts.pop();
            }
            r.pts.reverse();
        }
    }
    eprintln!("tagged ways {} ({laid} laid at street level); service ways: {} walls met and cut back, {stopped} dead ends stopped at the wall, {parted} parted by a building, {gone} gone (all inside one)", tagged.len(), met.len());
    eprintln!("footprints: {} cut back ({} split), {} taken out, {:.0} m2 given up, {} left alone; light boxes {} moved, {} dropped; {} wall signs moved", st.cut, st.split, st.removed, st.area, st.kept, st.boxes_moved, st.boxes_dropped, st.signs_moved);

    // 3. The storeys over the streets.
    let feet = Feet::of(&maps);
    let mut under: HashMap<usize, (Vec<(Vec<P2>, f32)>, f32, bool)> = HashMap::new();
    for r in maps.iter().flat_map(|m| &m.roads).filter(|r| car(r.kind)) {
        let half = band_through(r);
        let l = length(&r.pts);
        let n = (l / 0.5).ceil().max(1.0) as usize;
        let ps: Vec<(P2, P2)> = (0..=n).map(|i| at(&r.pts, l * i as f32 / n as f32)).collect();
        let mut seen: HashSet<u32> = HashSet::new();
        for (p, _) in &ps {
            seen.extend(reg.near(*p).iter().filter(|&&f| point_in_polygon(*p, &reg.f[f as usize].2)));
        }
        for f in seen {
            let o = &reg.f[f as usize].2;
            let ins: Vec<bool> = ps.iter().map(|q| point_in_polygon(q.0, o)).collect();
            let mut i = 0;
            while i <= n {
                if !ins[i] {
                    i += 1;
                    continue;
                }
                let a = i;
                while i <= n && ins[i] {
                    i += 1;
                }
                let b = i - 1;
                let run = (b - a) as f32 * l / n as f32;
                let tag = (a..=b).filter(|&k| on_tagged(ps[k].0)).count() * 2 > b - a;
                if run < if tag { 1.0 } else { 3.0 } || (run > LONG && !tag) {
                    continue;
                }
                let reaches = |k: usize, side: f32| {
                    let (p, u) = ps[k];
                    (1..=4).all(|j| { let e = DEEP * j as f32 / 4.0 * side; point_in_polygon([p[0] - u[1] * e, p[1] + u[0] * e], o) })
                };
                let both = (a..=b).filter(|&k| reaches(k, 1.0) && reaches(k, -1.0)).count();
                if !tag && both * 10 < (b - a + 1) * 6 {
                    continue;
                }
                let e = under.entry(f as usize).or_insert((Vec::new(), 0.0, false));
                e.0.push((sub(&r.pts, l * a as f32 / n as f32 - 3.0, l * b as f32 / n as f32 + 3.0), half));
                e.1 = e.1.max(if matches!(r.kind & !ONEWAY, road::RESIDENTIAL | road::SERVICE) { 3.8 } else { 4.6 });
                e.2 |= tag;
            }
        }
    }
    let mut order: Vec<usize> = under.keys().copied().collect();
    order.sort_unstable();
    let mut why: HashMap<&str, usize> = HashMap::new();
    for oi in order {
        let (lines, clear, tag) = &under[&oi];
        let o = &outlines[oi];
        let (lo, hi) = bbox(o);
        // the parts of it that stand: footprints that lie in it, of the building that has most of it
        let mut parts: Vec<u32> = Vec::new();
        let (a, b) = (cell(lo), cell(hi));
        for x in a.0..=b.0 {
            for z in a.1..=b.1 {
                parts.extend(feet.grid.get(&(x, z)).into_iter().flatten());
            }
        }
        parts.sort_unstable();
        parts.dedup();
        let shape = poly(o);
        let area = |i: u32| signed_area(&feet.f[i as usize].2).abs();
        let seed = |i: u32| { let f = &feet.f[i as usize]; maps[f.0].buildings[f.1].seed };
        let there = parts.clone();
        parts.retain(|&i| shape.intersection(&poly(&feet.f[i as usize].2)).unsigned_area() as f32 > area(i) * 0.7);
        let mut by: HashMap<u16, f32> = HashMap::new();
        parts.iter().for_each(|&i| *by.entry(seed(i)).or_default() += area(i));
        let most = by.iter().max_by(|a, b| a.1.partial_cmp(b.1).unwrap().then(a.0.cmp(b.0))).map(|e| *e.0);
        parts.retain(|&i| Some(seed(i)) == most);
        parts.sort_by(|&a, &b| area(b).partial_cmp(&area(a)).unwrap().then(a.cmp(&b)));
        let c = centroid(o);
        let mut skip = |s: &'static str| *why.entry(s).or_default() += 1;
        if parts.len() < if *tag { 1 } else { 2 } {
            skip("not split (one part or none stands)");
            continue;
        }
        // (streets that meet inside an outline: a corner the two maps draw differently, not a way
        // through one building)
        let way = |l: &[P2]| { let (a, b) = (l[0], l[l.len() - 1]); let n = d(a, b).max(0.01); [(b[0] - a[0]) / n, (b[1] - a[1]) / n] };
        if !tag && lines.iter().any(|(l, _)| { let (u, v) = (way(l), way(&lines[0].0)); (u[0] * v[0] + u[1] * v[1]).abs() < 0.85 }) {
            skip("a junction inside the outline");
            continue;
        }
        let first = &feet.f[parts[0] as usize];
        let like = maps[first.0].buildings[first.1].clone();
        if like.height < TALL {
            skip("single-storey");
            continue;
        }
        if by_mark(o) || portals.iter().any(|p| p.iter().any(|&q| point_in_polygon(q, o)) || d(centroid(p), c) < 25.0) {
            skip("a landmark or a gate building with its portal");
            continue;
        }
        let mut s = MultiPolygon::new(vec![]);
        for (l, half) in lines {
            s = s.union(&strip(l, *half + 0.03));
        }
        for &(a, b, h) in &medians {
            if point_in_polygon([(a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5], o) {
                s = s.union(&strip(&[a, b], h + 0.03));
            }
        }
        s = s.intersection(&shape);
        if parts.len() > 1 {
            let all = LineString::from(parts.iter().flat_map(|&i| feet.f[i as usize].2.iter().map(|q| Coord { x: q[0] as f64, y: q[1] as f64 })).collect::<Vec<_>>());
            s = s.intersection(&MultiPolygon::new(vec![all.convex_hull()]));
        }
        // (every footprint there, a neighbour surveyed into it as well)
        for &i in &there {
            s = s.difference(&poly(&feet.f[i as usize].2));
        }
        let mut made = false;
        for q in s.0 {
            let mut pts = ring(q.exterior());
            clean_polygon(&mut pts, 0.12);
            if pts.len() < 3 {
                continue;
            }
            if signed_area(&pts).signum() != signed_area(&like.pts).signum() {
                pts.reverse();
            }
            let area = signed_area(&pts).abs();
            // (the strip's own middle: shavings beside it go)
            let on = lines.iter().any(|(l, _)| { let n = length(l).ceil() as usize; (0..=n).any(|k| point_in_polygon(at(l, k as f32).0, &pts)) });
            if area < 6.0 || !on {
                continue;
            }
            let n = pts.len();
            let street = (0..n)
                .map(|k| {
                    let (a, b) = (pts[k], pts[(k + 1) % n]);
                    let m = [(a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5];
                    !there.iter().any(|&i| feet.edge(i, m) < 0.12)
                })
                .collect::<Vec<bool>>();
            if !street.iter().any(|&s| s) {
                continue;
            }
            let h = like.height.max(3.0);
            maps[first.0].passages.push(Passage { b: Building { pts, street, shop: false, ..like.clone() }, clear: clear.min(h - 2.8) });
            made = true;
            if std::env::var("PASSAGE_LIST").is_ok() {
                eprintln!("  passage ({:.0}, {:.0}) {area:.0} m2 h {h:.0} clear {:.1} {}", c[0], c[1], clear.min(h - 2.8), if *tag { "tagged" } else { "register" });
            }
        }
        if !made {
            skip("no strip left");
        }
    }
    let total: usize = maps.iter().map(|m| m.passages.len()).sum();
    eprintln!("{total} passages under buildings; crossed but not bridged: {why:?}");

    // 4. Signs of the wall that stood across a street hang in its opening now: up over the soffit,
    // onto the storeys there; what belongs on a shop front (window lettering, awnings) goes, and
    // so does a sign the building is too low for.
    let over: Vec<(Vec<P2>, Vec<bool>, f32, f32)> = maps.iter().flat_map(|m| &m.passages).map(|p| (p.b.pts.clone(), p.b.street.clone(), p.clear, p.b.height)).collect();
    let (mut raised, mut down) = (0, 0);
    for m in &mut maps {
        m.signs.retain_mut(|g| {
            if !matches!(g.mount, 0 | 1 | 2 | 4) {
                return true;
            }
            let q = [g.x, g.z];
            for (pts, street, clear, h) in &over {
                let n = pts.len();
                let hangs = (0..n).any(|k| {
                    let (c, t) = closest_on_segment(q, pts[k], pts[(k + 1) % n]);
                    // (lettering half over the opening's corner goes with it)
                    street[k] && (t > 0.0 && t < 1.0 && d(c, q) < 0.8 || matches!(g.mount, 1 | 2) && d(c, q) < 0.15)
                });
                // (4.65: web/src/render/terrain.ts wallBase takes a lower one for a shop front's)
                let y = (clear + g.h * 0.5 + 0.1).max(4.65);
                if !hangs || g.y >= y - 0.02 {
                    continue;
                }
                if matches!(g.mount, 1 | 2) || y + g.h * 0.5 > *h {
                    down += 1;
                    return false;
                }
                g.y = y;
                raised += 1;
            }
            true
        });
    }
    eprintln!("signs in the openings: {raised} raised over the soffit, {down} taken down");

    let mut man_out = man_txt.clone();
    let mut wrote = 0;
    for ((ij, f, old), (m, was)) in files.iter().zip(maps.iter().zip(&before)) {
        let new = data::write_tile(m, off(*ij));
        if new != *old {
            wrote += 1;
            eprintln!("  {f}: buildings {} -> {}, passages {}, roads {} -> {}, tunnels {} -> {}, {} -> {} bytes", was.0, m.buildings.len(), m.passages.len(), was.1, m.roads.len(), was.2, m.tunnels.len(), old.len(), new.len());
            if !dry {
                std::fs::write(base.join(f), &new).unwrap();
                let key = format!("\"file\":\"{f}\",\"bytes\":");
                let a = man_out.find(&key).unwrap_or_else(|| panic!("manifest entry for {f}")) + key.len();
                let b = a + man_out[a..].find(|c: char| !c.is_ascii_digit()).unwrap();
                man_out.replace_range(a..b, &new.len().to_string());
            }
        }
    }
    if !dry {
        std::fs::write(&man_path, man_out).unwrap();
    }
    eprintln!("{wrote} tiles {}", if dry { "would change" } else { "written" });
}
