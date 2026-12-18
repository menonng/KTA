//! Places what the use points of a map call for and writes web/public/data/<region>.uses.json,
//! which the game loads after its first frames (render/fuel.ts, render/uses.ts):
//!   - `fuel`: gas-station forecourts (crates/kta-core/src/complex.rs `place_fuel`)
//!   - `restyle`: the facade type the building of a use takes (World::set_uses): churches standing
//!     on their own in red or dark brick, hospitals in pale tile with ribbon windows, district
//!     offices in granite, community centres, post offices, libraries, hotels and motels
//!   - `sites`: what render/uses.ts dresses near the player (crosses, bell towers, name signs,
//!     flagpoles, canopies, clinic sign stacks, motel signs): the building, its street front and
//!     the clear depth in front of it
//!   - `arcades`: the alleys of the traditional markets the arcade roofs go over (points along
//!     each, its half width and the market's name number; + 100 where the alley is the market's
//!     own mapped area rather than a road)
//! Usage: uses_geo <tiles_dir> <region> <uses_pts.txt> <out.json>
//! (uses_pts.txt comes from tools/world/uses_osm.py; it is raw data and never committed.)
use kta_core::complex::{self, Index};
use kta_core::data::{kind, road, Building, MapData};
use kta_core::facade::{fen, mat, ty};
use kta_core::geom::{self, P2};

/// Site codes (render/uses.ts `CODE`).
mod code {
    pub const CHURCH_ROOF: u8 = 1;
    pub const CHURCH: u8 = 2;
    pub const CATHOLIC: u8 = 3;
    pub const HOSPITAL: u8 = 4;
    pub const CLINIC: u8 = 5;
    pub const GU: u8 = 6;
    pub const DONG: u8 = 7;
    pub const POST: u8 = 8;
    pub const LIBRARY: u8 = 9;
    pub const HOTEL: u8 = 10;
    pub const MOTEL: u8 = 11;
}

fn hash(mut x: u32) -> u32 {
    x ^= x >> 16;
    x = x.wrapping_mul(0x7feb_352d);
    x ^= x >> 15;
    x = x.wrapping_mul(0x846c_a68b);
    x ^= x >> 16;
    x
}

/// The facade shader's paint pick (render/world.ts `pr`): an integer hash of the seed in [0, 1).
fn paint_pick(seed: u32) -> f32 {
    let mut u = seed.wrapping_mul(0x9E37_79B1);
    u ^= u >> 15;
    u = u.wrapping_mul(0x85EB_CA77);
    u ^= u >> 13;
    (u >> 8) as f32 / 16_777_216.0
}

/// A low seed byte for which the shader's colour pick `paint_pick(seed)` falls inside [lo, hi)
/// (with a margin), so a use gets the paint its photographs show; the building's own byte when
/// none does.
fn low_for(b: &Building, style: u8, zone: u8, lo: f32, hi: f32) -> u8 {
    let own = (b.seed & 0xff) as u8;
    let start = hash(b.seed as u32) & 0xff;
    for k in 0..256u32 {
        let low = ((start + k) & 0xff) as u8;
        let pr = paint_pick(kta_core::facade::pack_low(low, zone, style) as u32);
        if pr >= lo + 0.03 && pr < hi - 0.03 {
            return low;
        }
    }
    own
}

fn bounds(p: &[P2]) -> (P2, P2) {
    let (mut lo, mut hi) = ([f32::MAX; 2], [f32::MIN; 2]);
    for q in p {
        lo = [lo[0].min(q[0]), lo[1].min(q[1])];
        hi = [hi[0].max(q[0]), hi[1].max(q[1])];
    }
    (lo, hi)
}

fn edge_dist(p: P2, poly: &[P2]) -> f32 {
    let n = poly.len();
    (0..n).map(|i| geom::dist2(geom::closest_on_segment(p, poly[i], poly[(i + 1) % n]).0, p)).fold(f32::MAX, f32::min).sqrt()
}

struct Ctx<'a> {
    m: &'a MapData,
    ix: &'a Index,
}

impl Ctx<'_> {
    /// The building holding p, or the nearest within r (m) by its walls; apartment blocks never.
    fn building(&self, p: P2, r: f32, largest: bool) -> Option<u32> {
        let near = self.ix.buildings([p[0] - r, p[1] - r], [p[0] + r, p[1] + r]);
        let ok = |bi: &u32| {
            let b = &self.m.buildings[*bi as usize];
            b.kind != kind::APARTMENT && b.pts.len() >= 3
        };
        if let Some(&bi) = near.iter().filter(|b| ok(b)).find(|&&bi| geom::point_in_polygon(p, &self.m.buildings[bi as usize].pts)) {
            return Some(bi);
        }
        let mut best: Option<(f32, u32)> = None;
        for bi in near.into_iter().filter(ok) {
            let b = &self.m.buildings[bi as usize];
            let d = edge_dist(p, &b.pts);
            if d > r {
                continue;
            }
            let s = if largest { -geom::signed_area(&b.pts).abs() } else { d };
            if best.map_or(true, |q| s < q.0) {
                best = Some((s, bi));
            }
        }
        best.map(|b| b.1)
    }

    /// On a carriageway (with `pad` m to spare) or a footway's own band.
    fn on_road(&self, q: P2, pad: f32) -> bool {
        self.ix.segments([q[0] - 30.0, q[1] - 30.0], [q[0] + 30.0, q[1] + 30.0]).iter().any(|&(ri, si)| {
            let r = &self.m.roads[ri as usize];
            let (a, b) = (r.pts[si as usize], r.pts[si as usize + 1]);
            let hw = r.width * 0.5 + pad;
            geom::dist2(geom::closest_on_segment(q, a, b).0, q) < hw * hw
        })
    }

    fn in_building(&self, q: P2) -> bool {
        self.ix.buildings([q[0] - 0.5, q[1] - 0.5], [q[0] + 0.5, q[1] + 0.5]).iter().any(|&bi| geom::point_in_polygon(q, &self.m.buildings[bi as usize].pts))
    }

    /// The street front: the longest wall facing a street (the longest wall nearest a road when
    /// none is marked), as (a, b, outward normal, clear depth in front of it, up to 6 m).
    fn front(&self, b: &Building) -> (P2, P2, P2, f32) {
        let n = b.pts.len();
        let len = |i: usize| geom::dist2(b.pts[i], b.pts[(i + 1) % n]).sqrt();
        let mut best = (0usize, -1.0f32);
        for i in 0..n {
            let s = len(i) * if b.street.get(i).copied().unwrap_or(false) { 4.0 } else { 1.0 };
            let mid = [(b.pts[i][0] + b.pts[(i + 1) % n][0]) * 0.5, (b.pts[i][1] + b.pts[(i + 1) % n][1]) * 0.5];
            let s = s / (1.0 + 0.02 * self.road_dist(mid).min(60.0));
            if s > best.1 {
                best = (i, s);
            }
        }
        let (a, c) = (b.pts[best.0], b.pts[(best.0 + 1) % n]);
        let l = geom::dist2(a, c).sqrt().max(1e-3);
        let u = [(c[0] - a[0]) / l, (c[1] - a[1]) / l];
        let mid = [(a[0] + c[0]) * 0.5, (a[1] + c[1]) * 0.5];
        let mut nn = [u[1], -u[0]];
        if geom::point_in_polygon([mid[0] + nn[0] * 0.3, mid[1] + nn[1] * 0.3], &b.pts) {
            nn = [-nn[0], -nn[1]];
        }
        let hw = (l * 0.5 - 0.5).clamp(0.5, 3.0);
        let mut room = 0.0;
        let mut t = 0.75;
        while t <= 6.0 {
            let ok = [-hw, 0.0, hw].iter().all(|&s| {
                let q = [mid[0] + u[0] * s + nn[0] * t, mid[1] + u[1] * s + nn[1] * t];
                !self.in_building(q) && !self.on_road(q, 0.4)
            });
            if !ok {
                break;
            }
            room = t;
            t += 0.25;
        }
        (a, c, nn, room)
    }

    fn road_dist(&self, p: P2) -> f32 {
        let mut d = f32::MAX;
        for (ri, si) in self.ix.segments([p[0] - 40.0, p[1] - 40.0], [p[0] + 40.0, p[1] + 40.0]) {
            let r = &self.m.roads[ri as usize];
            let (a, b) = (r.pts[si as usize], r.pts[si as usize + 1]);
            d = d.min(geom::dist2(geom::closest_on_segment(p, a, b).0, p).sqrt() - r.width * 0.5);
        }
        d.max(0.0)
    }
}

/// The centre line of a long thin area (a street mapped as its own area) and its half width:
/// the outline is cut at its two farthest corners into two sides, walked together by the share
/// of their lengths. None unless it is thin (under 14 m wide) and keeps its width.
fn strip_centre(poly: &[P2]) -> Option<(Vec<P2>, f32)> {
    let mut p: Vec<P2> = poly.to_vec();
    if p.len() > 2 && geom::dist2(p[0], *p.last().unwrap()) < 0.01 {
        p.pop();
    }
    let n = p.len();
    if n < 4 {
        return None;
    }
    let area = geom::signed_area(&p).abs();
    let per: f32 = (0..n).map(|i| geom::dist2(p[i], p[(i + 1) % n]).sqrt()).sum();
    if 2.0 * area / per > 14.0 || per < 50.0 {
        return None;
    }
    let (mut ia, mut ib, mut best) = (0, 0, 0.0);
    for i in 0..n {
        for j in i + 1..n {
            let d = geom::dist2(p[i], p[j]);
            if d > best {
                (ia, ib, best) = (i, j, d);
            }
        }
    }
    let chain = |from: usize, to: usize| -> Vec<P2> {
        let mut c = vec![p[from]];
        let mut k = from;
        while k != to {
            k = (k + 1) % n;
            c.push(p[k]);
        }
        c
    };
    let s1 = chain(ia, ib);
    let mut s2 = chain(ib, ia);
    s2.reverse();
    let at = |c: &[P2], f: f32| -> P2 {
        let total: f32 = c.windows(2).map(|s| geom::dist2(s[0], s[1]).sqrt()).sum();
        let mut want = f * total;
        for s in c.windows(2) {
            let l = geom::dist2(s[0], s[1]).sqrt();
            if want <= l && l > 0.0 {
                let t = want / l;
                return [s[0][0] + (s[1][0] - s[0][0]) * t, s[0][1] + (s[1][1] - s[0][1]) * t];
            }
            want -= l;
        }
        *c.last().unwrap()
    };
    let len = best.sqrt();
    let k = (len / 6.0).ceil().max(2.0) as usize;
    let near = |c: &[P2], q: P2| -> P2 {
        let mut b = (f32::MAX, q);
        for s in c.windows(2) {
            let f = geom::closest_on_segment(q, s[0], s[1]).0;
            let d = geom::dist2(f, q);
            if d < b.0 {
                b = (d, f);
            }
        }
        b.1
    };
    // each point along one side with the nearest of the other (side alleys on either side give
    // a far pair: left out below)
    let mut pairs = Vec::new();
    for i in 0..=k {
        let f = 0.04 + 0.92 * i as f32 / k as f32;
        let a = at(&s1, f);
        let b = near(&s2, a);
        let b2 = at(&s2, f);
        let a2 = near(&s1, b2);
        let (a, b) = if geom::dist2(a, b) <= geom::dist2(a2, b2) { (a, b) } else { (a2, b2) };
        pairs.push(([(a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5], geom::dist2(a, b).sqrt() * 0.5));
    }
    let mut hws: Vec<f32> = pairs.iter().map(|p| p.1).collect();
    hws.sort_by(|a, b| a.partial_cmp(b).unwrap());
    let med = hws[hws.len() / 2];
    if std::env::var("DIAG").is_ok() {
        eprintln!("strip ({:.0},{:.0}) w {:.1} med {med:.1} k {k}", p[0][0], p[0][1], 2.0 * area / per);
    }
    if !(1.5..=7.0).contains(&med) {
        return None;
    }
    let line: Vec<P2> = pairs.iter().filter(|p| p.1 < med * 1.8 && p.1 > med * 0.4).map(|p| p.0).collect();
    (line.len() >= 3).then_some((line, med))
}

/// Fictional market names (docs/brand-bible.md 3.9), as render/uses.ts `MARKETS` lists them.
const MARKETS: usize = 12;

fn main() {
    let a: Vec<String> = std::env::args().collect();
    if a.len() < 5 {
        eprintln!("usage: uses_geo <tiles_dir> <region> <uses_pts.txt> <out.json>");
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
    let w = kta_core::World::new(&blob, 20261127, 0).unwrap();
    let ix = Index::new(&w.map);
    let (mut lo, mut hi) = ([f32::MAX; 2], [f32::MIN; 2]);
    for b in &w.map.buildings {
        for p in &b.pts {
            lo = [lo[0].min(p[0]), lo[1].min(p[1])];
            hi = [hi[0].max(p[0]), hi[1].max(p[1])];
        }
    }
    let inside = |p: P2| p[0] >= lo[0] && p[1] >= lo[1] && p[0] <= hi[0] && p[1] <= hi[1];
    let text = std::fs::read_to_string(&a[3]).unwrap();
    let mut pts: Vec<(String, P2, String)> = Vec::new();
    let mut areas: Vec<Vec<P2>> = Vec::new();
    for line in text.lines() {
        let f: Vec<&str> = line.split_whitespace().collect();
        if f.len() >= 4 && f[0] == "U" {
            let p = [f[2].parse::<f32>().unwrap(), f[3].parse::<f32>().unwrap()];
            if inside(p) {
                pts.push((f[1].to_string(), p, f.get(4).unwrap_or(&"n").to_string()));
            }
        } else if f.len() >= 9 && f[0] == "M" {
            let v: Vec<f32> = f[1..].iter().map(|s| s.parse().unwrap()).collect();
            let poly: Vec<P2> = v.chunks_exact(2).map(|c| [c[0], c[1]]).collect();
            if inside(poly[0]) {
                areas.push(poly);
            }
        }
    }

    // ------------------------------------------------------------------ gas stations
    let (mut seen, mut placed) = (0, 0);
    let mut fuel: Vec<f32> = Vec::new();
    let mut taken: Vec<[f32; 2]> = Vec::new();
    for (k, p, _) in &pts {
        if k != "fuel" {
            continue;
        }
        let p = *p;
        seen += 1;
        // the same station mapped as a node and as an area
        if taken.iter().any(|q| (q[0] - p[0]).hypot(q[1] - p[1]) < 40.0) {
            continue;
        }
        if let Some(s) = complex::place_fuel(&w.map, &ix, p, (p[0] * 7.0 + p[1] * 13.0) as i32 as u32) {
            taken.push(p);
            placed += 1;
            for v in [s.c[0], s.c[1], s.yaw, s.len, s.dep, s.brand as f32] {
                fuel.push((v * 100.0).round() / 100.0);
            }
        }
    }
    eprintln!("fuel points in the map {seen}, stations placed {placed}");

    // ------------------------------------------------------------------ buildings of a use
    let cx = Ctx { m: &w.map, ix: &ix };
    let mut used = vec![false; w.map.buildings.len()];
    let mut restyle: Vec<f32> = Vec::new();
    let mut sites: Vec<f32> = Vec::new();
    let mut count = std::collections::BTreeMap::<&str, (u32, u32)>::new();
    let order = ["hospital", "civic", "church", "hotel", "motel", "clinic"];
    for want in order {
        for (k, p, sub) in &pts {
            if k != want {
                continue;
            }
            let p = *p;
            count.entry(want).or_default().0 += 1;
            let area_el = sub.starts_with('w');
            let r = match want {
                "hospital" if area_el => 30.0,
                "clinic" | "motel" | "hotel" => 8.0,
                _ => 10.0,
            };
            let Some(bi) = cx.building(p, r, want == "hospital" && area_el) else { continue };
            let i = bi as usize;
            let b = &w.map.buildings[i];
            let barea = geom::signed_area(&b.pts).abs();
            let h = b.height.max(3.0);
            // a hospital's other buildings take its looks, nothing more
            if want == "hospital" && sub.contains('p') {
                let q = if geom::point_in_polygon(p, &b.pts) { p } else { geom::centroid(&b.pts) };
                if !used[i] && geom::point_in_polygon(q, &b.pts) {
                    used[i] = true;
                    let st = ty(mat::TILE, fen::RIBBON);
                    let low = low_for(b, st, w.zones[i], 0.84, 1.0);
                    restyle.extend_from_slice(&[q[0], q[1], st as f32, (1 | ((low as u32 + 1) << 1)) as f32]);
                }
                continue;
            }
            if used[i] {
                continue;
            }
            let seed = hash(b.seed as u32 ^ (p[0] as i32 as u32).wrapping_mul(7919));
            let (code, style, flags, low): (u8, Option<u8>, u32, Option<(f32, f32)>) = match want {
                "church" if sub.contains('c') => {
                    if area_el && barea < 4000.0 {
                        (code::CATHOLIC, Some(ty(mat::RED_BRICK, fen::PUNCH)), 1, Some((0.0, 0.55)))
                    } else if h <= 45.0 && barea >= 50.0 {
                        (code::CHURCH_ROOF, None, 0, None)
                    } else {
                        continue;
                    }
                }
                "church" => {
                    if area_el && barea < 4000.0 && h <= 30.0 {
                        let dark = seed % 10 < 3;
                        (code::CHURCH, Some(ty(if dark { mat::DARK_BRICK } else { mat::RED_BRICK }, fen::PUNCH)), 1, Some(if dark { (0.0, 0.4) } else { (0.0, 0.8) }))
                    } else if h <= 45.0 && barea >= 50.0 {
                        (code::CHURCH_ROOF, None, 0, None)
                    } else {
                        continue;
                    }
                }
                "hospital" => (code::HOSPITAL, Some(ty(mat::TILE, fen::RIBBON)), 1, Some((0.84, 1.0))),
                "clinic" => (code::CLINIC, None, 0, None),
                "civic" => {
                    if sub.ends_with(".gu") {
                        (code::GU, Some(ty(mat::GRANITE, fen::FINS)), 1, Some((0.0, 0.3)))
                    } else if sub.ends_with(".dong") {
                        (code::DONG, Some(ty(mat::TILE, fen::PUNCH)), 1, Some((0.0, 0.3)))
                    } else if sub.ends_with(".post") {
                        (code::POST, Some(ty(mat::RED_BRICK, fen::PUNCH)), 0, Some((0.0, 0.55)))
                    } else if sub.ends_with(".lib") && barea >= 150.0 {
                        (code::LIBRARY, Some(ty(mat::GRANITE, fen::RIBBON)), 1, Some((0.74, 0.84)))
                    } else {
                        continue;
                    }
                }
                "hotel" if h >= 12.0 => (code::HOTEL, Some(if seed % 3 == 0 { ty(mat::GRANITE, fen::PUNCH) } else { ty(mat::METAL, fen::RIBBON) }), 0, None),
                "hotel" | "motel" => (code::MOTEL, Some(ty(mat::TILE, fen::PUNCH)), 1, None),
                _ => continue,
            };
            used[i] = true;
            let q = if geom::point_in_polygon(p, &b.pts) { p } else { geom::centroid(&b.pts) };
            if !geom::point_in_polygon(q, &b.pts) {
                // a concave outline: a point just inside the first wall
                continue;
            }
            if let Some(st) = style {
                let zone = w.zones[i];
                let low = low.map_or((b.seed & 0xff) as u8, |(lo, hi)| low_for(b, st, zone, lo, hi));
                // flags: bit 0 no shop fronts, bits 1-8 the low seed byte + 1 (0: keep its own)
                restyle.extend_from_slice(&[q[0], q[1], st as f32, (flags | ((low as u32 + 1) << 1)) as f32]);
            }
            let (fa, fb, _, room) = cx.front(b);
            for v in [code as f32, (seed % 997) as f32, q[0], q[1], fa[0], fa[1], fb[0], fb[1], room] {
                sites.push((v * 100.0).round() / 100.0);
            }
            count.entry(want).or_default().1 += 1;
        }
    }
    for (k, (s, p)) in &count {
        eprintln!("{k}: points {s}, sites {p}");
    }

    // ------------------------------------------------------------------ market arcades
    for (k, p, _) in &pts {
        if k == "market" {
            let poly: Vec<P2> = (0..16).map(|i| {
                let t = i as f32 / 16.0 * std::f32::consts::TAU;
                [p[0] + t.cos() * 45.0, p[1] + t.sin() * 45.0]
            }).collect();
            // (a node inside a mapped market area adds nothing)
            if !areas.iter().any(|a| geom::point_in_polygon(*p, a)) {
                areas.push(poly);
            }
        }
    }
    if let Ok(v) = std::env::var("ROADS_AT") {
        let q: Vec<f32> = v.split(',').map(|s| s.parse().unwrap()).collect();
        for (ri, si) in ix.segments([q[0] - 40.0, q[1] - 40.0], [q[0] + 40.0, q[1] + 40.0]) {
            let r = &w.map.roads[ri as usize];
            let (a, b) = (r.pts[si as usize], r.pts[si as usize + 1]);
            eprintln!("road {ri} kind {} width {:.1} seg ({:.0},{:.0})-({:.0},{:.0})", r.kind, r.width, a[0], a[1], b[0], b[1]);
        }
        for (mi, poly) in areas.iter().enumerate() {
            if geom::point_in_polygon([q[0], q[1]], poly) || geom::dist2(poly[0], [q[0], q[1]]) < 150.0 * 150.0 {
                eprintln!("area {mi}: {:?}", poly.iter().map(|p| [p[0] as i32, p[1] as i32]).collect::<Vec<_>>());
            }
        }
    }
    let mut arcades: Vec<f32> = Vec::new();
    let mut runs: Vec<Vec<P2>> = Vec::new();
    let mut n_markets = 0;
    for (mi, poly) in areas.iter().enumerate() {
        let ar = geom::signed_area(poly).abs();
        if !(300.0..=70_000.0).contains(&ar) {
            continue;
        }
        let (blo, bhi) = bounds(poly);
        // (only where the map has the market's buildings: an area past the tiles' buildings
        // would get a roof standing in an empty field)
        let near = ix.buildings([blo[0] - 10.0, blo[1] - 10.0], [bhi[0] + 10.0, bhi[1] + 10.0]).len();
        if near < 8 {
            eprintln!("market {mi} ({:.0}, {:.0}): {near} buildings round it, left out", poly[0][0], poly[0][1]);
            continue;
        }
        let mut found = 0;
        let mut seen_roads = std::collections::HashSet::new();
        for (ri, _) in ix.segments(blo, bhi) {
            if !seen_roads.insert(ri) {
                continue;
            }
            let r = &w.map.roads[ri as usize];
            let k = r.kind & !kta_core::data::ONEWAY;
            if std::env::var("DIAG").is_ok() && r.pts.iter().any(|q| geom::point_in_polygon(*q, poly)) {
                eprintln!("market {mi} ({:.0}, {:.0}) road kind {k} width {:.1} pts {}", poly[0][0], poly[0][1], r.width, r.pts.len());
            }
            if !(k == road::RESIDENTIAL || k == road::SERVICE || k == road::PEDESTRIAN || k == road::FOOTWAY) || r.width > 10.0 {
                continue;
            }
            // sample every 2 m; runs of points inside the market area
            let mut cur: Vec<P2> = Vec::new();
            let flush = |cur: &mut Vec<P2>, runs: &mut Vec<Vec<P2>>, arcades: &mut Vec<f32>, found: &mut i32| {
                let len: f32 = cur.windows(2).map(|s| geom::dist2(s[0], s[1]).sqrt()).sum();
                if len >= 14.0 && !runs.iter().any(|o| cur.iter().all(|q| o.windows(2).any(|s| geom::dist2(geom::closest_on_segment(*q, s[0], s[1]).0, *q) < 9.0))) {
                    // thin to a point every 6 m or so
                    let mut out = vec![cur[0]];
                    for q in &cur[1..] {
                        if geom::dist2(*q, *out.last().unwrap()) >= 36.0 {
                            out.push(*q);
                        }
                    }
                    if geom::dist2(*cur.last().unwrap(), *out.last().unwrap()) > 1.0 {
                        out.push(*cur.last().unwrap());
                    }
                    arcades.push(out.len() as f32);
                    arcades.push((r.width * 0.5 * 100.0).round() / 100.0);
                    arcades.push((mi % MARKETS) as f32);
                    for q in &out {
                        arcades.push((q[0] * 100.0).round() / 100.0);
                        arcades.push((q[1] * 100.0).round() / 100.0);
                    }
                    runs.push(cur.clone());
                    *found += 1;
                }
                cur.clear();
            };
            for s in r.pts.windows(2) {
                let l = geom::dist2(s[0], s[1]).sqrt();
                let n = (l / 2.0).ceil().max(1.0) as i32;
                for j in 0..n {
                    let t = j as f32 / n as f32;
                    let q = [s[0][0] + (s[1][0] - s[0][0]) * t, s[0][1] + (s[1][1] - s[0][1]) * t];
                    if geom::point_in_polygon(q, poly) {
                        cur.push(q);
                    } else if !cur.is_empty() {
                        flush(&mut cur, &mut runs, &mut arcades, &mut found);
                    }
                }
            }
            if let Some(q) = r.pts.last() {
                if geom::point_in_polygon(*q, poly) {
                    cur.push(*q);
                }
            }
            if !cur.is_empty() {
                flush(&mut cur, &mut runs, &mut arcades, &mut found);
            }
        }
        // A market street mapped as the street's own area (망원 and the like): its centre line.
        if found == 0 {
            if let Some((line, hw)) = strip_centre(poly) {
                arcades.push(line.len() as f32);
                arcades.push((hw * 100.0).round() / 100.0);
                // (+ 100: the street is the market's own area, no carriageway down it)
                arcades.push((mi % MARKETS) as f32 + 100.0);
                for q in &line {
                    arcades.push((q[0] * 100.0).round() / 100.0);
                    arcades.push((q[1] * 100.0).round() / 100.0);
                }
                runs.push(line);
                found += 1;
            }
        }
        if found > 0 {
            n_markets += 1;
        }
    }
    eprintln!("market areas {}, with arcades {n_markets}, arcade runs {}", areas.len(), runs.len());

    let j = |v: &[f32]| v.iter().map(|v| format!("{v}")).collect::<Vec<_>>().join(",");
    std::fs::write(
        &a[4],
        format!("{{\"v\":2,\"fuel\":[{}],\n\"restyle\":[{}],\n\"sites\":[{}],\n\"arcades\":[{}]}}\n", j(&fuel), j(&restyle), j(&sites), j(&arcades)),
    )
    .unwrap();
}
