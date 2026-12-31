//! Planned stations at street level: the "surface" block of a station's plan
//! (`station_shape`, web/public/data/stations/*.json).
//!
//! The plan's own floors, stairs and gates are walked and drawn like any other's; a floor with
//! "open" has no ceiling and no walls. The block says what the city round it has to give way with:
//!   "tracks":   [ { "line", "platform": place in `platforms`, "map": [a point on each of the map's
//!                 tracks that become the platform's two], "drop": [a point on tracks that go] } ]
//!   "building": { "at": a point in the map's building, "parts": [ { "poly", "under": its underside
//!                 (0 = on the ground), "top": its top (0 = the map's), "hall": (drawing only) } ] }
//!   "clear":    [ points in buildings that go ]
//!   "station":  a point: the station is put there where the tiles have none of its name and line
//!   "canopy":   (drawing only)
//!   "walls":    [ [a, b] ] walls on the street, 2.4 m high
//! `settle` does that to the map, before anything is built from it.

use crate::data::{Building, MapData, Way};
use crate::geom::{closest_on_segment, dist2, point_in_polygon, signed_area, P2};
use crate::overroad::Lifted;
use crate::station_shape::{Plan, Plat, J};
use crate::subway::{depth_key, frame};

/// Tracks run straight along the platform's doors for this much beyond them, then ease back.
const STRAIGHT: f32 = 32.0;
const BLEND: f32 = 90.0;
/// A track's middle from the platform's edge.
const TRACK_OFF: f32 = 1.85;

#[derive(Clone, Debug, Default)]
pub struct Tracks {
    pub platform: usize,
    pub map: Vec<P2>,
    pub drop: Vec<P2>,
}

#[derive(Clone, Debug, Default)]
pub struct Part {
    pub poly: Vec<P2>,
    pub under: f32,
    pub top: f32,
}

#[derive(Clone, Debug, Default)]
pub struct Block {
    pub tracks: Vec<Tracks>,
    pub at: Option<P2>,
    pub parts: Vec<Part>,
    pub clear: Vec<P2>,
    /// Where the station stands, for one the tiles leave out.
    pub station: Option<P2>,
    pub walls: Vec<[P2; 2]>,
}

/// The block of a plan's file, if it has one.
pub fn read(j: &J, platforms: usize) -> Result<Option<Block>, String> {
    let s = j.get("surface");
    if !matches!(s, J::Obj(_)) {
        return Ok(None);
    }
    let mut b = Block::default();
    for t in s.list("tracks") {
        let platform = t.f("platform", 0.0) as usize;
        if platform >= platforms {
            return Err(format!("surface: tracks of platform {platform}, which is not there"));
        }
        b.tracks.push(Tracks { platform, map: t.get("map").points()?, drop: t.get("drop").points()? });
    }
    let h = s.get("building");
    b.at = h.get("at").point();
    for p in h.list("parts") {
        let poly: Vec<P2> = p.get("poly").points()?;
        if poly.len() < 3 {
            return Err("surface: a building's part needs a poly".into());
        }
        b.parts.push(Part { poly, under: p.f("under", 0.0), top: p.f("top", 0.0) });
    }
    b.clear = s.get("clear").points()?;
    b.station = s.get("station").point();
    for w in s.list("walls") {
        let p: Vec<P2> = w.points()?;
        if p.len() == 2 {
            b.walls.push([p[0], p[1]]);
        }
    }
    Ok(Some(b))
}

/// A point well inside a ring (of any shape): the middle of its fattest triangle fan piece.
fn inside_point(r: &[P2]) -> P2 {
    let n = r.len();
    let mut best = (0.0f32, r[0]);
    for i in 0..n {
        for k in 2..n {
            let (a, b, c) = (r[i], r[(i + 1) % n], r[(i + k) % n]);
            let m = [(a[0] + b[0] + c[0]) / 3.0, (a[1] + b[1] + c[1]) / 3.0];
            let area = ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])).abs();
            if area > best.0 && point_in_polygon(m, r) {
                best = (area, m);
            }
        }
    }
    best.1
}

fn smooth(t: f32) -> f32 {
    let t = t.clamp(0.0, 1.0);
    t * t * (3.0 - 2.0 * t)
}

/// Where the platform's tracks lie across its axis.
fn track_at(q: &Plat) -> f32 {
    if q.side { q.edge - TRACK_OFF } else { q.edge + TRACK_OFF }
}

fn edge_dist(p: P2, poly: &[P2]) -> f32 {
    (0..poly.len()).map(|i| dist2(closest_on_segment(p, poly[i], poly[(i + 1) % poly.len()]).0, p).sqrt()).fold(f32::MAX, f32::min)
}

/// Lay the map's tracks along a platform's edges, bent as its axis is, and ease them back.
fn settle_tracks(m: &mut MapData, q: &Plat, t: &Tracks) {
    let half = q.len() * 0.5 + STRAIGHT;
    let off = track_at(q);
    let side = |p: &P2| {
        let v = q.local(*p)[0];
        (v, off.copysign(v))
    };
    // what each of them has across the axis there, where it goes, and whether it ends there
    let to: Vec<(f32, f32, bool)> = t.map.iter().map(|p| (side(p), false)).chain(t.drop.iter().map(|p| (side(p), true))).map(|((a, b), d)| (a, b, d)).collect();
    let mid = q.at(0.0).0;
    let reach = half + BLEND;
    let mut pieces: Vec<Way> = Vec::new();
    for w in m.tracks.iter_mut() {
        if !w.pts.windows(2).any(|s| dist2(closest_on_segment(mid, s[0], s[1]).0, mid) < reach * reach) {
            continue;
        }
        let mut pts: Vec<P2> = vec![w.pts[0]];
        for s in w.pts.windows(2) {
            let near = dist2(closest_on_segment(mid, s[0], s[1]).0, mid) < (reach + 30.0) * (reach + 30.0);
            let n = if near { (dist2(s[0], s[1]).sqrt() / 6.0).ceil().max(1.0) as usize } else { 1 };
            for i in 1..=n {
                let k = i as f32 / n as f32;
                pts.push(if i == n { s[1] } else { [s[0][0] + (s[1][0] - s[0][0]) * k, s[0][1] + (s[1][1] - s[0][1]) * k] });
            }
        }
        let mut hit = false;
        let mut cut = vec![false; pts.len()];
        for (i, p) in pts.iter_mut().enumerate() {
            let [v, z] = q.local(*p);
            let past = z.abs();
            if past > reach {
                continue;
            }
            let k = 1.0 - smooth((past - half) / BLEND);
            let Some(&(v0, v1, drop)) = to.iter().min_by(|a, b| (a.0 - v).abs().total_cmp(&(b.0 - v).abs())) else { continue };
            if (v0 - v).abs() > 1.55 + 0.012 * past {
                continue;
            }
            cut[i] = drop && k > 0.98;
            let (c, yaw) = q.at(z);
            *p = frame(c, yaw).world([v + (v1 - v) * k, 0.0]);
            hit = true;
        }
        if !hit {
            continue;
        }
        let mut runs: Vec<Vec<P2>> = vec![Vec::new()];
        for (p, c) in pts.iter().zip(&cut) {
            if *c {
                runs.push(Vec::new());
            } else {
                runs.last_mut().unwrap().push(*p);
            }
        }
        runs.retain(|r| r.len() > 1);
        let mut it = runs.into_iter();
        w.pts = it.next().unwrap_or_default();
        for r in it {
            pieces.push(Way { pts: r, ..w.clone() });
        }
    }
    m.tracks.extend(pieces);
    m.tracks.retain(|t| t.pts.len() > 1);
}

/// Whether a small building of the map stands in the station: a quarter of it on a platform in the
/// open, a tenth of it through a floor over the street, any of it on a flight
/// that climbs from there, or a corner of it well inside a platform.
fn in_the_way(plan: &Plan, r: &[P2]) -> bool {
    let (mut lo, mut hi) = (r[0], r[0]);
    for p in r {
        lo = [lo[0].min(p[0]), lo[1].min(p[1])];
        hi = [hi[0].max(p[0]), hi[1].max(p[1])];
    }
    if (hi[0] - lo[0]).max(hi[1] - lo[1]) > 45.0 {
        return false;
    }
    let (mut all, mut deck, mut hall) = (0, 0, 0);
    let n = 12;
    for i in 0..n * n {
        let q = [lo[0] + (hi[0] - lo[0]) * ((i % n) as f32 + 0.5) / n as f32, lo[1] + (hi[1] - lo[1]) * ((i / n) as f32 + 0.5) / n as f32];
        if !point_in_polygon(q, r) {
            continue;
        }
        all += 1;
        deck += plan.floors.iter().any(|f| f.open && point_in_polygon(q, &f.outline)) as i32;
        hall += plan.floors.iter().any(|f| !f.open && f.y > 0.5 && point_in_polygon(q, &f.outline)) as i32;
        let on = plan.exits.iter().filter(|x| x.path[0][2] > 0.5).any(|x| x.path.windows(2).any(|s| dist2(closest_on_segment(q, [s[0][0], s[0][1]], [s[1][0], s[1][1]]).0, q) < (x.w * 0.5 + 0.3).powi(2)));
        if on {
            return true;
        }
    }
    // (a corner standing well inside a platform's edge bars it as much as a whole house does)
    let corner = r.iter().any(|&q| plan.floors.iter().any(|f| f.open && point_in_polygon(q, &f.outline) && edge_dist(q, &f.outline) > 0.8));
    corner || deck * 4 > all || hall * 10 > all
}

/// The outline the way round the tiles have theirs (else the walls face inwards).
fn wound(p: &[P2]) -> Vec<P2> {
    let mut q = p.to_vec();
    if signed_area(p) < 0.0 {
        q.reverse();
    }
    q
}

/// The station's building in its parts, and what stands where the platforms are gone.
fn settle_buildings(m: &mut MapData, plan: &Plan, b: &Block) -> Vec<Lifted> {
    let mut lifted = Vec::new();
    let mut gone: Vec<Vec<P2>> = Vec::new();
    let mut kept: Vec<Building> = Vec::new();
    if !b.parts.is_empty() {
        // (where the map has no building for it the parts stand all the same)
        let old = b.at.and_then(|c| m.buildings.iter().position(|q| q.pts.len() > 2 && point_in_polygon(c, &q.pts))).map(|i| m.buildings.remove(i));
        let was = old.clone().unwrap_or(Building { height: 12.0, levels: 2, ..Default::default() });
        for p in &b.parts {
            let height = if p.top > 0.0 { p.top } else { was.height };
            if p.under > 0.0 {
                lifted.push(Lifted { pts: p.poly.clone(), height, base: p.under, piers: Vec::new() });
            } else {
                kept.push(Building { pts: wound(&p.poly), height, levels: if p.top > 0.0 { (height / 4.5).max(1.0) as u8 } else { was.levels }, shop: false, ..was.clone() });
            }
        }
        gone.extend(old.map(|q| q.pts));
    }
    // (all that is asked of a building lies on the floors, flights and points of the plan: what
    // stands clear of their bounds, nearly the whole city, is not looked at)
    let mut near = [f32::MAX, f32::MAX, f32::MIN, f32::MIN];
    let mut reach = |p: P2, r: f32| near = [near[0].min(p[0] - r), near[1].min(p[1] - r), near[2].max(p[0] + r), near[3].max(p[1] + r)];
    plan.floors.iter().flat_map(|f| &f.outline).for_each(|p| reach(*p, 0.1));
    plan.exits.iter().for_each(|x| x.path.iter().for_each(|p| reach([p[0], p[1]], x.w * 0.5 + 0.4)));
    b.clear.iter().for_each(|c| reach(*c, 0.1));
    let on_deck = |p: P2| plan.floors.iter().any(|f| f.open && point_in_polygon(p, &f.outline));
    m.buildings.retain(|q| {
        if q.pts.len() < 3 || (0..2).any(|k| q.pts.iter().all(|p| p[k] < near[k]) || q.pts.iter().all(|p| p[k] > near[k + 2])) {
            return true;
        }
        let n = q.pts.len() as f32;
        let mid = q.pts.iter().fold([0.0f32; 2], |a, p| [a[0] + p[0] / n, a[1] + p[1] / n]);
        let out = on_deck(mid) || in_the_way(plan, &q.pts) || b.clear.iter().any(|c| point_in_polygon(*c, &q.pts));
        if out {
            gone.push(q.pts.clone());
        }
        !out
    });
    // (a station's walls carry no shop fronts, nor does what the map has within its footprint)
    for q in m.buildings.iter_mut().filter(|q| q.shop && q.pts.len() > 2) {
        let n = q.pts.len() as f32;
        let mid = q.pts.iter().fold([0.0f32; 2], |a, p| [a[0] + p[0] / n, a[1] + p[1] / n]);
        if gone.iter().any(|g| point_in_polygon(mid, g)) {
            q.shop = false;
            gone.push(q.pts.clone());
        }
    }
    m.bare.extend(kept.iter().map(|q| inside_point(&q.pts)));
    m.buildings.extend(kept);
    // the signs of the walls that went
    if !gone.is_empty() {
        let c = plan.floors[0].outline[0];
        let near = |p: P2| dist2(p, c) < 600.0 * 600.0;
        let stays: Vec<Vec<P2>> = m.buildings.iter().filter(|q| q.shop && q.pts.len() > 2 && near(q.pts[0])).map(|q| q.pts.clone()).collect();
        m.signs.retain(|g| {
            let p = [g.x, g.z];
            !near(p) || !gone.iter().any(|q| edge_dist(p, q) < 1.2 || point_in_polygon(p, q)) || stays.iter().any(|q| edge_dist(p, q) < 1.2)
        });
    }
    lifted
}

/// Give every planned station at street level its ground: call before `station_shape::set_plans`.
/// Returns the buildings lifted off the tracks.
pub fn settle(m: &mut MapData, plans: &[Plan]) -> Vec<Lifted> {
    let mut out = Vec::new();
    for p in plans {
        let Some(b) = &p.surface else { continue };
        let known = |m: &MapData| m.stations.iter().any(|s| p.lines.contains(&s.line) && depth_key(m.name(s.name)) == depth_key(&p.name));
        if let Some(at) = b.station.filter(|_| !known(m)) {
            // (a station the tiles do not have; its tracks tell whether this part of the map is loaded)
            if m.tracks.iter().any(|w| w.pts.windows(2).any(|s| dist2(closest_on_segment(at, s[0], s[1]).0, at) < 60.0 * 60.0)) {
                let q = &p.platforms[b.tracks.first().map_or(0, |t| t.platform)];
                m.names.push(p.name.clone());
                m.stations.push(crate::data::Station { x: at[0], z: at[1], yaw: q.at(0.0).1, line: p.lines[0], name: (m.names.len() - 1) as u16 });
            }
        }
        if !known(m) {
            continue;
        }
        for t in &b.tracks {
            settle_tracks(m, &p.platforms[t.platform], t);
        }
        out.extend(settle_buildings(m, p, b));
    }
    out
}

/// On (or within `r` of) an open floor of a planned station: no mast, fence or tree stands there.
/// (No platform is a kilometre long: asked of the whole city's street things.)
pub fn on_platform(m: &MapData, p: P2, r: f32) -> bool {
    m.plans.as_ref().is_some_and(|q| q.list.iter().any(|q| q.surface.is_some() && q.floors.iter().any(|f| f.open && dist2(p, f.outline[0]) < (1000.0 + r).powi(2) && (point_in_polygon(p, &f.outline) || edge_dist(p, &f.outline) < r))))
}

/// The yards of the planned stations at street level, levelled as those of
/// (crate::raillevel): middle, yaw of the tracks, u0, u1, v0, v1.
pub fn yards(m: &MapData) -> Vec<(P2, f32, [f32; 4])> {
    let Some(plans) = &m.plans else { return Vec::new() };
    let mut out = Vec::new();
    for p in plans.list.iter().filter(|p| p.surface.is_some()) {
        let Some(q) = p.platforms.iter().find(|q| q.floors.iter().any(|id| p.floors.iter().any(|f| f.open && f.id == *id))) else { continue };
        let (at, yaw) = q.at(0.0);
        let (s, c) = yaw.sin_cos();
        let mut r = [f32::MAX, f32::MIN, f32::MAX, f32::MIN];
        for e in p.floors.iter().filter(|f| f.open).flat_map(|f| &f.outline) {
            let d = [e[0] - at[0], e[1] - at[1]];
            let (u, v) = (d[0] * s + d[1] * c, -d[0] * c + d[1] * s);
            r = [r[0].min(u), r[1].max(u), r[2].min(v), r[3].max(v)];
        }
        out.push((at, yaw, [r[0] - 10.0, r[1] + 10.0, r[2] - 8.0, r[3] + 8.0]));
    }
    out
}
