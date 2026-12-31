//! The bridges that cross the Han and its riverside parks. They stand on piers: the land under
//! them stays the park's (0) and the deck has a height of its own, straight from where it leaves
//! the levee to where it comes down on the other side (crate::roadlevel holds the profiles).
//!
//! The deck's level is that of the land where a road on the ground meets it (a junction, the
//! levee road it crosses at street level); between such places it is drawn taut like a string over
//! whatever land is higher (노들섬). Viaducts along the bank and their ramps (`MOTORROAD`) are not
//! among them: they stand on the levee, side by side with it.
//!
//! The approaches and ramps a bridge carries on into (bridges too, but not over the river) are laid
//! with it: crate::roadlevel had them come down to the street where they meet it. They keep the
//! headroom they have over what they cross. A park's own drive that joins a bridge climbs to it.
//!
//! What runs on a bridge without being part of it in the map (its footways, the bus lanes between
//! the carriageways) takes the height of the carriageway beside it.

use crate::data::{ext, road, vkey, MapData, RoadExt, ONEWAY};
use crate::geom::{closest_on_segment, dist2, FastMap, P2};
use crate::terrain::Terrain;

/// Is it a bridge across the river, by its flags?
pub fn crosses(flags: u8) -> bool {
    flags & (ext::RIVER | ext::BRIDGE | ext::MOTORROAD) == ext::RIVER | ext::BRIDGE
}

/// Pieces of a river bridge the map's tags did not reach (`ext` unknown): a way that carries a
/// bridge's carriageway straight on over the river has the bridge's tags. (index, tags)
pub fn untagged(m: &MapData) -> Vec<(usize, RoadExt)> {
    let main = |k: u8| matches!(k & !ONEWAY, road::PRIMARY | road::SECONDARY | road::TERTIARY);
    // per end of a bridge: the way, and the direction it leaves the bridge in
    let mut ends: FastMap<(i32, i32), (usize, P2)> = FastMap::default();
    for (i, r) in m.roads.iter().enumerate() {
        let n = r.pts.len();
        if n < 2 || !main(r.kind) || !crosses(m.ext(i).flags) {
            continue;
        }
        for (a, b) in [(r.pts[1], r.pts[0]), (r.pts[n - 2], r.pts[n - 1])] {
            let l = dist2(a, b).sqrt().max(1e-3);
            ends.insert(vkey(b), (i, [(b[0] - a[0]) / l, (b[1] - a[1]) / l]));
        }
    }
    let mut out = Vec::new();
    for (i, r) in m.roads.iter().enumerate() {
        let n = r.pts.len();
        if n < 2 || !main(r.kind) || m.ext(i).known() {
            continue;
        }
        for (a, b) in [(r.pts[0], r.pts[1]), (r.pts[n - 1], r.pts[n - 2])] {
            let Some(&(w, d)) = ends.get(&vkey(a)) else { continue };
            let l = dist2(a, b).sqrt().max(1e-3);
            if m.roads[w].kind == r.kind && (d[0] * (b[0] - a[0]) + d[1] * (b[1] - a[1])) / l > 0.97 {
                out.push((i, m.ext(w)));
                break;
            }
        }
    }
    out
}

/// A way for `lay`: its points, half width, class and tags.
pub struct Line<'a> {
    pub wi: usize,
    pub pts: &'a [P2],
    pub half: f32,
    pub kind: u8,
    pub flags: u8,
}

/// Two ways cross without meeting: (line, segment, t) twice.
pub type Cross = (usize, usize, f32, usize, usize, f32);

/// What crate::roadlevel laid before: the height of a car road's node at a point of the map, and
/// that of way `wi` where it passes a point.
pub struct Before<'a> {
    pub node: &'a dyn Fn((i32, i32)) -> Option<f32>,
    pub on: &'a dyn Fn(usize, P2) -> f32,
    /// Where a way is crossed: (line, segment, t, the line passes over, the other way: a track
    /// past the last line, a tunnel `usize::MAX`).
    pub crossed: &'a [(usize, usize, f32, bool, usize)],
}

/// A deck's profile: the way, its points, their height over the land.
pub struct Deck {
    pub wi: usize,
    pub p: Vec<P2>,
    pub y: Vec<f32>,
    /// In `p`: the way's own points.
    pub own: Vec<usize>,
}

const STEP: f32 = 10.0;
/// Points of the finished profile (the land is a 20 m grid).
const FINE: f32 = 4.0;
/// A deck lower than this all along lies on the ground (m).
const LOW: f32 = 0.05;
/// A footway this far out from a carriageway's pavement is still on its bridge (m).
const BESIDE: f32 = 6.0;
/// A deck's slab beside its carriageway (its pavement and parapet, m), and how stiffly two decks
/// that overlap by it are held together (a string's metre is 1).
const SLAB: f32 = 4.5;
const BIND: f32 = 1.0;
const LOOSE: f32 = 200.0;

/// The land in the riverside parks is lower than this (m).
pub const PARK: f32 = 1.0;
/// An approach stands at least this part of its height before over the land.
const KEEP: f32 = 0.7;
/// A drive's ramp up to a bridge.
const DRIVE: f32 = 0.1;

/// The steepest a bridge climbs from where it meets a road on the ground to clear the next one.
const CLIMB: f32 = 0.07;

/// How steeply a path or a bus lane leaves a bridge.
fn fall(k: u8) -> f32 {
    if k == road::BUS { DRIVE } else { crate::roadlevel::STAIR_GRADE }
}

fn at(p: &[P2], s: usize, t: f32) -> P2 {
    [p[s][0] + (p[s + 1][0] - p[s][0]) * t, p[s][1] + (p[s + 1][1] - p[s][1]) * t]
}

fn makes_land(k: u8) -> bool {
    matches!(k, road::PRIMARY | road::SECONDARY | road::TERTIARY | road::LINK)
}

/// The profiles of the river's bridges over `land` (`cross`: those met at street level).
pub fn lay(lines: &[Line], cross: &[Cross], land: &Terrain, was: &Before) -> Vec<Deck> {
    let car = |l: &Line| !matches!(l.kind, road::FOOTWAY | road::PEDESTRIAN | road::BUS) && l.pts.len() >= 2;
    let deck: Vec<bool> = lines.iter().map(|l| car(l) && crosses(l.flags)).collect();
    if !deck.iter().any(|&d| d) {
        return Vec::new();
    }
    let on_land = |p: P2| land.at(p[0], p[1]);
    // the approaches: bridges that carry on from one, up to where they are back on the ground
    let small = |k: u8| !makes_land(k);
    let mut of_node: FastMap<(i32, i32), Vec<usize>> = FastMap::default();
    for (i, l) in lines.iter().enumerate() {
        if car(l) {
            for p in l.pts {
                of_node.entry(vkey(*p)).or_default().push(i);
            }
        }
    }
    let carries_on = |i: usize| lines[i].flags & (ext::RIVER | ext::BRIDGE) == ext::BRIDGE;
    let mut laid = deck.clone();
    let mut todo: Vec<usize> = (0..lines.len()).filter(|&i| deck[i]).collect();
    while let Some(i) = todo.pop() {
        for p in lines[i].pts {
            let l = &of_node[&vkey(*p)];
            // (where a road on the ground meets it too, that is where it comes down)
            if l.iter().any(|&j| !laid[j] && !carries_on(j) && !small(lines[j].kind)) {
                continue;
            }
            for &j in l {
                if !laid[j] && carries_on(j) {
                    laid[j] = true;
                    todo.push(j);
                }
            }
        }
    }
    // where a road that is not laid here meets one that is (a small one in a park climbs to it)
    let mut met: FastMap<(i32, i32), bool> = FastMap::default();
    for (k, l) in &of_node {
        if l.iter().any(|&i| laid[i]) {
            let p = [k.0 as f32 * crate::data::Q, k.1 as f32 * crate::data::Q];
            met.insert(*k, l.iter().any(|&i| !laid[i] && !(small(lines[i].kind) && on_land(p) < PARK)));
        }
    }
    // unknowns: every 10 m, shared where bridges meet; y over the sea, `held` where it is known
    let (mut y, mut floor, mut held): (Vec<f32>, Vec<f32>, Vec<bool>) = Default::default();
    let mut id_of: FastMap<(i32, i32), usize> = FastMap::default();
    let mut nb: Vec<Vec<(u32, f32)>> = Vec::new();
    let mut pos: Vec<P2> = Vec::new();
    // per crossing point of a bridge with (t, what it crosses): held at street level, or one with it
    let mut ins: Vec<Vec<(usize, f32, usize, bool)>> = vec![Vec::new(); lines.len()];
    for (xi, x) in cross.iter().enumerate() {
        for (a, s, t, b) in [(x.0, x.1, x.2, x.3), (x.3, x.4, x.5, x.0)] {
            if !deck[a] || !car(&lines[b]) {
                continue;
            }
            // (the parks' own drives pass under it)
            if deck[b] || makes_land(lines[b].kind) {
                ins[a].push((s, t, xi, deck[b]));
            }
        }
    }
    // A road, or a railway, that the map has pass under a bridge stays on the ground and the bridge
    // stands clear of it: (segment, t) -> how high over the land the deck has to be there. (What
    // still does not fit crate::roadlevel digs.)
    let mut clear: Vec<Vec<(usize, f32, f32)>> = vec![Vec::new(); lines.len()];
    for &(l, s, t, over, o) in was.crossed {
        if !deck[l] || !over || o == usize::MAX {
            continue;
        }
        let up = if let Some(b) = lines.get(o) {
            if laid[o] || !car(b) || !(makes_land(b.kind) || on_land(at(lines[l].pts, s, t)) >= PARK) {
                continue;
            }
            (was.on)(b.wi, at(lines[l].pts, s, t)).max(0.0) + crate::roadlevel::CLEAR_ROAD
        } else {
            crate::roadlevel::CLEAR_RAIL
        };
        clear[l].push((s, t, up));
    }
    for (l, c) in clear.iter().enumerate() {
        ins[l].retain(|x| x.3 || !c.iter().any(|c| c.0 == x.0 && c.1 == x.1));
    }
    // an approach keeps its height over what it crosses, and stays under what crosses it
    let mut keep: Vec<Vec<(usize, f32, bool)>> = vec![Vec::new(); lines.len()];
    for &(l, s, t, over, _) in was.crossed {
        if laid[l] && !deck[l] {
            keep[l].push((s, t, over));
        }
    }
    let mut goal: Vec<(usize, f32)> = Vec::new();
    let mut joint: FastMap<usize, usize> = FastMap::default();
    let add = |y: &mut Vec<f32>, floor: &mut Vec<f32>, held: &mut Vec<bool>, nb: &mut Vec<Vec<(u32, f32)>>, pos: &mut Vec<P2>, p: P2, h: Option<f32>| -> usize {
        let g = on_land(p);
        y.push(g + h.unwrap_or(0.0));
        floor.push(g);
        held.push(h.is_some());
        nb.push(Vec::new());
        pos.push(p);
        y.len() - 1
    };
    // per bridge: (distance along, unknown)
    let mut chain: Vec<Vec<(f32, usize)>> = vec![Vec::new(); lines.len()];
    for (li, l) in lines.iter().enumerate() {
        if !laid[li] {
            continue;
        }
        ins[li].sort_by(|a, b| (a.0, a.1).partial_cmp(&(b.0, b.1)).unwrap());
        let mut s = 0.0f32;
        for i in 0..l.pts.len() {
            let p = l.pts[i];
            let k = vkey(p);
            let id = *id_of.entry(k).or_insert_with(|| {
                let h = met.get(&k).copied().unwrap_or(false).then(|| (was.node)(k).unwrap_or(0.0));
                add(&mut y, &mut floor, &mut held, &mut nb, &mut pos, p, h)
            });
            chain[li].push((s, id));
            let Some(&q) = l.pts.get(i + 1) else { break };
            let len = dist2(p, q).sqrt();
            let over: Vec<(f32, f32)> = clear[li].iter().filter(|c| c.0 == i).map(|c| (c.1, c.2)).collect();
            let mut along: Vec<(f32, Option<(usize, bool)>)> = ins[li].iter().filter(|c| c.0 == i).map(|c| (c.1, Some((c.2, c.3)))).collect();
            let n = (len / STEP).ceil() as usize;
            along.extend((1..n).map(|j| (j as f32 / n as f32, None)).filter(|a| ins[li].iter().all(|c| c.0 != i || (c.1 - a.0).abs() * len > 2.0)));
            along.extend(keep[li].iter().filter(|c| c.0 == i).map(|c| (c.1, Some((usize::MAX, c.2)))));
            along.extend(over.iter().map(|c| (c.0, None)));
            along.sort_by(|a, b| a.0.total_cmp(&b.0));
            for (t, x) in along {
                let c = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
                let id = match x {
                    Some((usize::MAX, over)) => {
                        let h = (was.on)(l.wi, c);
                        let id = add(&mut y, &mut floor, &mut held, &mut nb, &mut pos, c, (!over).then_some(h));
                        floor[id] += h.max(0.0);
                        y[id] = y[id].max(floor[id]);
                        id
                    }
                    None if !deck[li] => {
                        let id = add(&mut y, &mut floor, &mut held, &mut nb, &mut pos, c, None);
                        floor[id] += KEEP * (was.on)(l.wi, c).max(0.0);
                        y[id] = floor[id];
                        id
                    }
                    Some((xi, true)) => *joint.entry(xi).or_insert_with(|| add(&mut y, &mut floor, &mut held, &mut nb, &mut pos, c, None)),
                    Some((_, false)) => add(&mut y, &mut floor, &mut held, &mut nb, &mut pos, c, Some(0.0)),
                    None => add(&mut y, &mut floor, &mut held, &mut nb, &mut pos, c, None),
                };
                if let Some(c) = over.iter().find(|c| c.0 == t) {
                    goal.push((id, c.1));
                }
                chain[li].push((s + len * t, id));
            }
            s += len;
        }
        for w in chain[li].windows(2) {
            let ((s0, a), (s1, b)) = (w[0], w[1]);
            if a != b {
                let k = 1.0 / (s1 - s0).max(0.5);
                nb[a].push((b as u32, k));
                nb[b].push((a as u32, k));
            }
        }
    }
    // The deck clears what it passes over as far as a climb from the ground allows.
    if !goal.is_empty() {
        let mut most: Vec<f32> = (0..y.len()).map(|i| if held[i] { y[i] } else { f32::MAX }).collect();
        let mut todo: std::collections::VecDeque<usize> = (0..y.len()).filter(|&i| held[i]).collect();
        while let Some(i) = todo.pop_front() {
            for &(j, k) in &nb[i] {
                let v = most[i] + CLIMB / k;
                if v + 1e-3 < most[j as usize] {
                    most[j as usize] = v;
                    todo.push_back(j as usize);
                }
            }
        }
        for &(i, up) in &goal {
            if !held[i] {
                floor[i] = floor[i].max((on_land(pos[i]) + up).min(most[i]));
                y[i] = y[i].max(floor[i]);
            }
        }
    }
    // where the map ends in the middle of a bridge, its carriageways end at one level
    let mut tie = Vec::new();
    for li in (0..lines.len()).filter(|&i| deck[i]) {
        for &(_, a) in chain[li].first().into_iter().chain(chain[li].last()) {
            if held[a] || nb[a].len() != 1 {
                continue;
            }
            for lj in (0..lines.len()).filter(|&j| deck[j] && j != li) {
                let r = lines[li].half + lines[lj].half + BESIDE;
                if let Some(b) = chain[lj].iter().map(|c| c.1).filter(|&b| dist2(pos[a], pos[b]) < r * r).min_by(|&b, &c| dist2(pos[a], pos[b]).total_cmp(&dist2(pos[a], pos[c]))) {
                    tie.push((a, b));
                }
            }
        }
    }
    for (a, b) in tie {
        nb[a].push((b as u32, 5.0));
        nb[b].push((a as u32, 5.0));
    }
    // Where it crosses a viaduct along the bank and comes out level with it, it stays so.
    string(&mut y, &floor, &held, &nb, 0.005);
    for &(l, s, t, _, o) in was.crossed {
        if !deck[l] || o >= lines.len() || laid[o] || !car(&lines[o]) {
            continue;
        }
        let (a, b) = (lines[l].pts[s], lines[l].pts[s + 1]);
        let c = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
        let h = (was.on)(lines[o].wi, c);
        if let Some(&(_, i)) = chain[l].iter().min_by(|p, q| dist2(pos[p.1], c).total_cmp(&dist2(pos[q.1], c))).filter(|_| h > 0.3) {
            held[i] |= (y[i] - floor[i] - h).abs() < 0.5;
        }
    }
    // Carriageways so close that one's slab reaches under the other's lanes are one deck there (the
    // two halves of a bridge, a ramp before it parts from it): held together, however each goes on.
    let mut seg: FastMap<(i32, i32), Vec<(usize, usize, usize)>> = FastMap::default();
    let cell32 = |p: P2| ((p[0] / 32.0).floor() as i32, (p[1] / 32.0).floor() as i32);
    for li in (0..lines.len()).filter(|&i| laid[i]) {
        for w in chain[li].windows(2).filter(|w| w[0].1 != w[1].1) {
            let (a, b) = (pos[w[0].1], pos[w[1].1]);
            let r = lines[li].half + SLAB + 10.0;
            let (c0, c1) = (cell32([a[0].min(b[0]) - r, a[1].min(b[1]) - r]), cell32([a[0].max(b[0]) + r, a[1].max(b[1]) + r]));
            for z in c0.1..=c1.1 {
                for x in c0.0..=c1.0 {
                    seg.entry((x, z)).or_default().push((li, w[0].1, w[1].1));
                }
            }
        }
    }
    let mut bind = Vec::new();
    for li in (0..lines.len()).filter(|&i| laid[i]) {
        let c = &chain[li];
        for k in 0..c.len() {
            let i = c[k].1;
            let (e, f) = (pos[c[k.saturating_sub(1)].1], pos[c[(k + 1).min(c.len() - 1)].1]);
            let l = dist2(e, f).sqrt().max(1e-3);
            for &(lj, a, b) in seg.get(&cell32(pos[i])).into_iter().flatten() {
                // (of an approach only its ramps: a flyover goes up beside the street it leaves)
                let one = |x: usize, y: usize| deck[x] && (deck[y] || lines[y].kind == road::LINK);
                if lj == li || a == i || b == i || !(one(li, lj) || one(lj, li)) {
                    continue;
                }
                let (p, q) = (pos[a], pos[b]);
                let (n, t) = closest_on_segment(pos[i], p, q);
                let m = dist2(p, q).sqrt().max(1e-3);
                let with = ((q[0] - p[0]) * (f[0] - e[0]) + (q[1] - p[1]) * (f[1] - e[1])).abs() / (l * m);
                if t > 0.0 && t < 1.0 && with > 0.95 && dist2(n, pos[i]).sqrt() < lines[li].half + lines[lj].half + SLAB {
                    bind.push((i, a, b, t));
                }
            }
        }
    }
    // (loose towards where one of them comes down on a road and the other does not)
    let mut free = vec![f32::MAX; y.len()];
    for c in chain.iter().filter(|c| !c.is_empty()) {
        for back in [false, true] {
            let mut last = f32::MAX;
            for k in 0..c.len() {
                let (s, i) = c[if back { c.len() - 1 - k } else { k }];
                if held[i] {
                    last = s;
                }
                if last < f32::MAX {
                    free[i] = free[i].min((s - last).abs());
                }
            }
        }
    }
    for (i, a, b, t) in bind {
        // (a spring from i to the point t of the way from a to b: the same pull on all three)
        let (u, w) = (1.0 - t, BIND * (free[i].min(free[a]).min(free[b]) / LOOSE).min(1.0).powi(2));
        nb[i].extend([(a as u32, w * u), (b as u32, w * t)]);
        nb[a].extend([(i as u32, w * u), (b as u32, -w * u * t)]);
        nb[b].extend([(i as u32, w * t), (a as u32, -w * u * t)]);
    }
    string(&mut y, &floor, &held, &nb, 0.001);
    let mut out = Vec::new();
    // the carriageways' levels by 32 m cell, for what runs beside them
    let mut near: FastMap<(i32, i32), Vec<([P2; 2], [f32; 2], f32)>> = FastMap::default();
    let cell = |p: P2| ((p[0] / 32.0).floor() as i32, (p[1] / 32.0).floor() as i32);
    for (li, l) in lines.iter().enumerate() {
        if !laid[li] {
            continue;
        }
        let level = |s: f32| {
            let c = &chain[li];
            let k = c.partition_point(|e| e.0 < s).clamp(1, c.len() - 1);
            let (a, b) = (c[k - 1], c[k]);
            let t = ((s - a.0) / (b.0 - a.0).max(1e-3)).clamp(0.0, 1.0);
            y[a.1] + (y[b.1] - y[a.1]) * t
        };
        let (p, s, own) = dense(l.pts);
        let abs: Vec<f32> = s.iter().map(|&s| level(s)).collect();
        for k in 1..p.len() {
            let (a, b) = (p[k - 1], p[k]);
            let e = ([a, b], [abs[k - 1], abs[k]], l.half);
            let r = l.half + BESIDE;
            let (c0, c1) = (cell([a[0].min(b[0]) - r, a[1].min(b[1]) - r]), cell([a[0].max(b[0]) + r, a[1].max(b[1]) + r]));
            for z in c0.1..=c1.1 {
                for x in c0.0..=c1.0 {
                    near.entry((x, z)).or_default().push(e);
                }
            }
        }
        finish(l.wi, p, own, &abs, land, &mut out);
    }
    // the parks' drives that join one climb to it, and those that join them on the way
    let mut top: FastMap<(i32, i32), f32> = met.iter().filter(|(_, on)| !**on).map(|(k, _)| (*k, y[id_of[k]])).collect();
    let mut drives: FastMap<usize, (Vec<P2>, Vec<f32>, Vec<usize>, Vec<f32>)> = FastMap::default();
    for _ in 0..4 {
        let mut more = false;
        for (i, l) in lines.iter().enumerate() {
            if laid[i] || !car(l) || !small(l.kind) || !l.pts.iter().any(|p| top.contains_key(&vkey(*p))) {
                continue;
            }
            let (p, s, own, abs) = drives.entry(i).or_insert_with(|| {
                let (p, s, own) = dense(l.pts);
                let abs = p.iter().map(|&p| on_land(p) + (was.on)(l.wi, p)).collect();
                (p, s, own, abs)
            });
            let base = abs.clone();
            for (v, &k) in l.pts.iter().zip(own.iter()) {
                let Some(&t) = top.get(&vkey(*v)).filter(|&&t| t > base[k] + 0.05) else { continue };
                // as long as a drive's ramp, or the whole way where it is short
                let run = ((t - base[k]) / DRIVE).min(s[k].max(s[s.len() - 1] - s[k]) - 4.0).max(6.0);
                for j in 0..p.len() {
                    abs[j] = abs[j].max(base[j] + (t - base[k]) * (1.0 - ((s[j] - s[k]).abs() / run).min(1.0)));
                }
                more = true;
            }
            for (v, &k) in l.pts.iter().zip(own.iter()) {
                if abs[k] > base[k] + 0.05 {
                    let e = top.entry(vkey(*v)).or_insert(abs[k]);
                    *e = e.max(abs[k]);
                }
            }
        }
        if !more {
            break;
        }
    }
    let mut ids: Vec<usize> = drives.keys().copied().collect();
    ids.sort_unstable();
    for i in ids {
        let (p, _, own, abs) = drives.remove(&i).unwrap();
        finish(lines[i].wi, p, own, &abs, land, &mut out);
    }
    // footways and bus lanes on the bridges
    let mut paths: Vec<(usize, Vec<P2>, Vec<usize>, Vec<f32>)> = Vec::new();
    for (li, l) in lines.iter().enumerate() {
        if car(l) || l.pts.len() < 2 {
            continue;
        }
        let (p, s, own) = dense(l.pts);
        let mut lv: Vec<Option<f32>> = vec![None; p.len()];
        for k in 0..p.len() {
            let (a, b) = if k + 1 < p.len() { (p[k], p[k + 1]) } else { (p[k - 1], p[k]) };
            let n = dist2(a, b).sqrt().max(1e-3);
            let u = [(b[0] - a[0]) / n, (b[1] - a[1]) / n];
            let mut best = f32::MAX;
            for ([c, d], h, half) in near.get(&cell(p[k])).into_iter().flatten() {
                let (q, t) = closest_on_segment(p[k], *c, *d);
                let e = dist2(q, p[k]).sqrt();
                let m = dist2(*c, *d).sqrt().max(1e-3);
                // (a path that crosses under it is not on it)
                let with = ((d[0] - c[0]) * u[0] + (d[1] - c[1]) * u[1]).abs() / m;
                if e < half + BESIDE && e < best && with > 0.9 {
                    best = e;
                    lv[k] = Some(h[0] + (h[1] - h[0]) * t);
                }
            }
        }
        // on it for a good part of its way, and where the deck is up
        let up = |k: usize| lv[k].is_some_and(|h| h - on_land(p[k]) > 0.5);
        let on: f32 = (1..p.len()).filter(|&k| up(k) && up(k - 1)).map(|k| s[k] - s[k - 1]).sum();
        if on < 40.0 && on < 0.6 * s[s.len() - 1] || on < 8.0 {
            continue;
        }
        // where it leaves the bridge it comes down to the ground as steeply as steps (a bus: as a drive)
        let steep = fall(l.kind);
        let mut abs: Vec<f32> = (0..p.len()).map(|k| lv[k].map_or(on_land(p[k]), |h| h.max(on_land(p[k])))).collect();
        for k in 1..p.len() {
            if lv[k].is_none() {
                abs[k] = abs[k].max(abs[k - 1] - steep * (s[k] - s[k - 1]));
            }
        }
        for k in (0..p.len() - 1).rev() {
            if lv[k].is_none() {
                abs[k] = abs[k].max(abs[k + 1] - steep * (s[k + 1] - s[k]));
            }
        }
        paths.push((li, p, own, abs));
    }
    // A piece of a path on the ground under the bridge runs as it does too: one that joins nothing
    // up there at either end, only ways on the ground, stays with them.
    let mut meets: FastMap<(i32, i32), u32> = FastMap::default();
    for l in lines.iter().filter(|l| l.pts.len() >= 2) {
        for p in l.pts {
            *meets.entry(vkey(*p)).or_default() += 1;
        }
    }
    loop {
        let mut up: FastMap<(i32, i32), u32> = FastMap::default();
        for q in &paths {
            for p in lines[q.0].pts {
                *up.entry(vkey(*p)).or_default() += 1;
            }
        }
        let n = paths.len();
        paths.retain(|(_, p, _, abs)| {
            let e = p.len() - 1;
            [0, e].iter().any(|&i| {
                let k = vkey(p[i]);
                abs[i] - on_land(p[i]) < 0.5 || meets[&k] == 1 || up[&k] > 1 || of_node.get(&k).is_some_and(|v| v.iter().any(|&j| laid[j]))
            })
        });
        if paths.len() == n {
            break;
        }
    }
    // Where they meet they are at one height, and at the height of the carriageway they join.
    let mut node: FastMap<(i32, i32), f32> = FastMap::default();
    for _ in 0..3 {
        node.clear();
        for (li, p, own, abs) in &paths {
            for (v, &k) in lines[*li].pts.iter().zip(own) {
                let key = vkey(*v);
                let road = match id_of.get(&key) {
                    Some(&i) => Some(y[i]),
                    None => top.get(&key).copied().or_else(|| of_node.contains_key(&key).then(|| on_land(p[k]) + (was.node)(key).unwrap_or(0.0))),
                };
                let e = node.entry(key).or_insert(road.unwrap_or(abs[k]));
                if road.is_none() {
                    *e = e.max(abs[k]);
                }
            }
        }
        for (li, p, own, abs) in &mut paths {
            let steep = fall(lines[*li].kind);
            for (v, &k) in lines[*li].pts.iter().zip(own.iter()) {
                let t = node[&vkey(*v)];
                if (t - abs[k]).abs() < 0.05 {
                    continue;
                }
                let up = t > abs[k];
                for j in 0..p.len() {
                    let d = steep * dist2(p[j], p[k]).sqrt();
                    abs[j] = if up { abs[j].max(t - d) } else { abs[j].min(t + d) };
                }
            }
        }
    }
    for (li, p, own, abs) in paths {
        finish(lines[li].wi, p, own, &abs, land, &mut out);
    }
    out
}

/// The string, over-relaxed: every free height the mean of its neighbours', not below its floor.
fn string(y: &mut [f32], floor: &[f32], held: &[bool], nb: &[Vec<(u32, f32)>], tol: f32) {
    for _ in 0..4000 {
        let mut most = 0.0f32;
        for i in 0..y.len() {
            if held[i] || nb[i].is_empty() {
                continue;
            }
            let (mut a, mut b) = (0.0, 0.0);
            for &(j, w) in &nb[i] {
                a += y[j as usize] * w;
                b += w;
            }
            let v = (y[i] + 1.93 * (a / b - y[i])).max(floor[i]);
            most = most.max((v - y[i]).abs());
            y[i] = v;
        }
        if most < tol {
            break;
        }
    }
}

/// A line with points every `FINE` m at most: the points, the distance along, which are its own.
fn dense(pts: &[P2]) -> (Vec<P2>, Vec<f32>, Vec<usize>) {
    let (mut p, mut s, mut own) = (vec![pts[0]], vec![0.0f32], vec![0usize]);
    let mut s0 = 0.0;
    for w in pts.windows(2) {
        let len = dist2(w[0], w[1]).sqrt();
        let n = ((len / FINE).ceil() as usize).max(1);
        for k in 1..=n {
            let t = k as f32 / n as f32;
            p.push([w[0][0] + (w[1][0] - w[0][0]) * t, w[0][1] + (w[1][1] - w[0][1]) * t]);
            s.push(s0 + len * t);
        }
        s0 += len;
        own.push(p.len() - 1);
    }
    (p, s, own)
}

fn finish(wi: usize, p: Vec<P2>, own: Vec<usize>, abs: &[f32], land: &Terrain, out: &mut Vec<Deck>) {
    let y: Vec<f32> = p.iter().zip(abs).map(|(p, a)| (a - land.at(p[0], p[1])).max(0.0)).collect();
    if y.iter().any(|&v| v > LOW) {
        out.push(Deck { wi, p, y, own });
    }
}
