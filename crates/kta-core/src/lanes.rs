//! Lane plan and painted lane markings of the through roads (docs/implementation-plan.md
//! 2026-12-10 (33)). OSM rarely says how many lanes a Seoul road has (`lanes` on a quarter to
//! most arterials, `turn:lanes` almost never), so the plan comes from the road class, its width,
//! one-way and the `lanes` tag where there is one, and the traffic (render/traffic.ts) drives the
//! same lanes this paints.
//!
//! Marks after the road-marking rules (도로교통법 시행규칙 별표 6): centre line yellow, double
//! solid on arterials, solid on collectors, dashed 3 m + 3 m on narrow two-way streets; lane
//! lines white dashed, l1 5 m + l2 8 m on arterials and 3 m + 5 m elsewhere (l2 = 1-2 x l1),
//! solid over the last 30 m into a junction (진로변경제한선); edge lines white solid; stop
//! line 0.45 m across the approach lanes where the traffic stops (the same distance from the
//! junction as render/traffic.ts ends its lanes); direction arrows 8 m and 28 m before it;
//! where a road drops or adds a lane at a plain joint, the lane line turns into a 30 m taper;
//! where a ramp leaves a through road, the gore between them is hatched (안전지대 사선).
//! Line widths, arrow size and the hatch spacing are within the rule's ranges or estimates.
//!
//! Output is a decal list (STRIDE floats each: x, y, z, yaw, width, length, tile, seed) by
//! streaming cell, drawn by render/lanemarks.ts; a decal belongs to the cell its centre is in.

use crate::data::{road, MapData, ONEWAY};
use crate::geom::{closest_on_segment, dist2, FastMap, P2};
use crate::stream::{CellIndex, Key, CELL};

pub const STRIDE: usize = 8;

pub mod tile {
    pub const WHITE: f32 = 0.0;
    pub const YELLOW: f32 = 1.0;
    pub const AHEAD: f32 = 2.0;
    pub const LEFT: f32 = 3.0;
    pub const AHEAD_LEFT: f32 = 4.0;
    pub const AHEAD_RIGHT: f32 = 5.0;
    /// Colour guide lines (crate::guide): pink pieces from 8, light green from 13, each colour
    /// plain band, band with a white chevron, start, end and an in-junction dash (+0..+4).
    pub const GUIDE_PINK: f32 = 8.0;
    pub const GUIDE_GREEN: f32 = 13.0;
    pub const G_PLAIN: f32 = 0.0;
    pub const G_CHEVRON: f32 = 1.0;
    pub const G_START: f32 = 2.0;
    pub const G_END: f32 = 3.0;
    pub const G_DASH: f32 = 4.0;
}

/// Lanes of one road: per direction (forward = point order), lane width, the gap the centre
/// line takes, and the margin to each edge.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Plan {
    pub fwd: u8,
    pub back: u8,
    pub lane_w: f32,
    pub gap: f32,
    pub margin: f32,
}

/// Roads painted with lanes (the ones traffic drives): arterials, collectors and ramps.
pub fn marked(kind: u8) -> bool {
    matches!(kind & !ONEWAY, road::PRIMARY | road::SECONDARY | road::TERTIARY | road::LINK)
}

pub(crate) fn arterial(kind: u8) -> bool {
    matches!(kind & !ONEWAY, road::PRIMARY | road::SECONDARY)
}

pub fn plan(m: &MapData, i: usize) -> Plan {
    let r = &m.roads[i];
    let w = r.width;
    let tagged = m.ext(i).lanes as usize;
    let margin = 0.3;
    if r.kind & ONEWAY != 0 {
        let fit = ((w - 2.0 * margin) / 3.25).round().clamp(1.0, 6.0) as usize;
        // a tagged count only as far as lanes of 2.75 m fit the mapped width
        let room = ((w - 2.0 * margin) / 2.75).floor().max(1.0) as usize;
        let n = if tagged > 0 { tagged.min(room).max(1) } else if r.kind & !ONEWAY == road::LINK { if w < 7.0 { 1 } else { 2 } } else { fit };
        return Plan { fwd: n as u8, back: 0, lane_w: (w - 2.0 * margin) / n as f32, gap: 0.0, margin };
    }
    let gap = if arterial(r.kind) { 0.5 } else { 0.15 };
    let half = w * 0.5 - margin - gap * 0.5;
    let fit = (half / 3.25).round().clamp(1.0, 5.0) as usize;
    let room = (half / 2.75).floor().max(1.0) as usize;
    let n = if tagged >= 2 { (tagged / 2).min(room).max(1) } else { fit };
    Plan { fwd: n as u8, back: n as u8, lane_w: half.max(1.5) / n as f32, gap, margin }
}

/// Junction degree by vertex (carriageways only), for stop lines, solid lines and tapers.
#[derive(Default)]
pub struct Joints {
    deg: FastMap<(i32, i32), u8>,
    /// Roads starting / ending at each vertex: (road, at start).
    ends: FastMap<(i32, i32), Vec<(u32, bool)>>,
}

fn key(p: P2) -> (i32, i32) {
    ((p[0] * 10.0).round() as i32, (p[1] * 10.0).round() as i32)
}

fn car(kind: u8) -> bool {
    !matches!(kind & !ONEWAY, road::FOOTWAY | road::PEDESTRIAN)
}

pub fn joints(m: &MapData) -> Joints {
    let mut deg: FastMap<(i32, i32), u8> = FastMap::default();
    let mut ends: FastMap<(i32, i32), Vec<(u32, bool)>> = FastMap::default();
    for (i, r) in m.roads.iter().enumerate() {
        if !car(r.kind) || r.pts.len() < 2 {
            continue;
        }
        let n = r.pts.len();
        for (k, p) in r.pts.iter().enumerate() {
            let e = deg.entry(key(*p)).or_insert(0);
            *e = e.saturating_add(if k == 0 || k == n - 1 { 1 } else { 2 });
        }
        ends.entry(key(r.pts[0])).or_default().push((i as u32, true));
        ends.entry(key(r.pts[n - 1])).or_default().push((i as u32, false));
    }
    Joints { deg, ends }
}

impl Joints {
    pub(crate) fn degree(&self, p: P2) -> u8 {
        self.deg.get(&key(p)).copied().unwrap_or(0)
    }
    /// Roads starting (true) or ending (false) at vertex `p`.
    pub(crate) fn ends_at(&self, p: P2) -> &[(u32, bool)] {
        self.ends.get(&key(p)).map_or(&[], |v| v.as_slice())
    }
}

/// Distance from a junction to the stop line (render/traffic.ts ends its lanes there).
pub fn stop_back(w: f32) -> f32 {
    (3.0 + w * 0.45).min(9.0) + 0.5
}

/// A road's centreline walked by distance: point, unit tangent, height over the street.
pub(crate) struct Walk<'a> {
    m: &'a MapData,
    i: usize,
    pts: &'a [P2],
    cum: Vec<f32>,
}

impl<'a> Walk<'a> {
    pub(crate) fn new(m: &'a MapData, i: usize) -> Walk<'a> {
        let pts = &m.roads[i].pts;
        let mut cum = vec![0.0];
        for s in pts.windows(2) {
            cum.push(cum.last().unwrap() + dist2(s[0], s[1]).sqrt());
        }
        Walk { m, i, pts, cum }
    }
    pub(crate) fn len(&self) -> f32 {
        *self.cum.last().unwrap()
    }
    fn at(&self, s: f32) -> (P2, P2) {
        let s = s.clamp(0.0, self.len());
        let k = match self.cum.binary_search_by(|v| v.partial_cmp(&s).unwrap()) {
            Ok(k) => k.min(self.pts.len() - 2),
            Err(k) => (k.max(1) - 1).min(self.pts.len() - 2),
        };
        let l = (self.cum[k + 1] - self.cum[k]).max(1e-4);
        let u = ((s - self.cum[k]) / l).clamp(0.0, 1.0);
        let (a, b) = (self.pts[k], self.pts[k + 1]);
        ([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u], [(b[0] - a[0]) / l, (b[1] - a[1]) / l])
    }
    /// Point `o` to the left of the centreline at distance `s`, its tangent and surface height.
    pub(crate) fn off(&self, s: f32, o: f32) -> (P2, P2, f32) {
        let (c, t) = self.at(s);
        let p = [c[0] + t[1] * o, c[1] - t[0] * o];
        (p, t, crate::mesh::road_y(self.m.roads[self.i].kind & !ONEWAY) + 0.012 + self.m.road_lift(self.i, c))
    }
}

/// Marked carriageway segments of one streaming cell on an 8 m grid: where another marked road
/// crosses this one (inside a junction) no line or arrow is painted.
pub(crate) struct Crossings<'a> {
    m: &'a MapData,
    lo: P2,
    n: i32,
    cells: Vec<Vec<(u32, u32)>>,
}

const XC: f32 = 8.0;

impl<'a> Crossings<'a> {
    pub(crate) fn new(m: &'a MapData, ids: &[u32], lo: P2) -> Crossings<'a> {
        let n = (CELL / XC) as i32 + 2;
        let mut cells = vec![Vec::new(); (n * n) as usize];
        for &ri in ids {
            let r = &m.roads[ri as usize];
            // marked roads only: lane lines run on past an alley's mouth
            if !marked(r.kind) {
                continue;
            }
            let h = r.width * 0.5;
            for (si, s) in r.pts.windows(2).enumerate() {
                let x0 = ((s[0][0].min(s[1][0]) - h - lo[0]) / XC).floor() as i32 + 1;
                let x1 = ((s[0][0].max(s[1][0]) + h - lo[0]) / XC).floor() as i32 + 1;
                let z0 = ((s[0][1].min(s[1][1]) - h - lo[1]) / XC).floor() as i32 + 1;
                let z1 = ((s[0][1].max(s[1][1]) + h - lo[1]) / XC).floor() as i32 + 1;
                for cz in z0.max(0)..=z1.min(n - 1) {
                    for cx in x0.max(0)..=x1.min(n - 1) {
                        cells[(cz * n + cx) as usize].push((ri, si as u32));
                    }
                }
            }
        }
        Crossings { m, lo, n, cells }
    }

    /// Whether another carriageway at about height `y` crosses road `own` (running along `t`) at `p`.
    pub(crate) fn crossed(&self, own: u32, p: P2, y: f32, t: P2) -> bool {
        let cx = ((p[0] - self.lo[0]) / XC).floor() as i32 + 1;
        let cz = ((p[1] - self.lo[1]) / XC).floor() as i32 + 1;
        if cx < 0 || cz < 0 || cx >= self.n || cz >= self.n {
            return false;
        }
        self.cells[(cz * self.n + cx) as usize].iter().any(|&(ri, si)| {
            if ri == own {
                return false;
            }
            let r = &self.m.roads[ri as usize];
            let (a, b) = (r.pts[si as usize], r.pts[si as usize + 1]);
            let (c, _) = closest_on_segment(p, a, b);
            let h = r.width * 0.5 - 0.3;
            if h <= 0.0 || dist2(c, p) > h * h {
                return false;
            }
            let d = [b[0] - a[0], b[1] - a[1]];
            let l = (d[0] * d[0] + d[1] * d[1]).sqrt().max(1e-3);
            // a road alongside (the next piece, the other carriageway) is no crossing
            if ((d[0] * t[0] + d[1] * t[1]) / l).abs() > 0.8 {
                return false;
            }
            let yy = crate::mesh::road_y(r.kind & !ONEWAY) + 0.012 + self.m.road_lift(ri as usize, c);
            (yy - y).abs() < 2.0
        })
    }
}

struct Out<'a> {
    lo: P2,
    hi: P2,
    v: &'a mut Vec<f32>,
    seed: u32,
    road: u32,
    cross: Option<&'a Crossings<'a>>,
}

impl Out<'_> {
    /// A stop line: across the road, never cut by the crossing check.
    fn put_across(&mut self, p: P2, y: f32, t: P2, w: f32, l: f32) {
        let c = self.cross.take();
        self.put(p, y, [-t[1], t[0]], w, l, tile::WHITE);
        self.cross = c;
    }

    fn put(&mut self, p: P2, y: f32, t: P2, w: f32, l: f32, tile: f32) {
        if p[0] < self.lo[0] || p[0] >= self.hi[0] || p[1] < self.lo[1] || p[1] >= self.hi[1] {
            return;
        }
        if self.cross.is_some_and(|c| c.crossed(self.road, p, y, t)) {
            return;
        }
        self.seed = self.seed.wrapping_mul(1664525).wrapping_add(1013904223);
        self.v.extend_from_slice(&[p[0], y, p[1], t[0].atan2(t[1]), w, l, tile, (self.seed >> 8) as f32 / 16777216.0]);
    }
}

/// A line `o` to the left of road `i` from s0 to s1: dashes (l1, l2) or solid (l2 = 0, laid in
/// pieces of at most 4 m so it follows curves), `solid_end`: solid over the last metres.
fn line(o: &mut Out, w: &Walk, off: f32, s0: f32, s1: f32, width: f32, l1: f32, l2: f32, tile: f32, solid_from: f32) {
    let mut s = s0;
    while s < s1 - 0.2 {
        let solid = l2 <= 0.0 || s >= solid_from;
        let len = if solid { (s1 - s).min(4.0) } else { l1.min(s1 - s) };
        let (p, t, y) = w.off(s + len * 0.5, off);
        o.put(p, y, t, width, len, tile);
        s += if solid { len } else { l1 + l2 };
    }
}

/// Decals of the lane markings whose centre is in streaming cell `k`.
pub fn cell(m: &MapData, ix: &CellIndex, j: &Joints, k: Key) -> Vec<f32> {
    let mut v = Vec::new();
    let lo = [k.0 as f32 * CELL, k.1 as f32 * CELL];
    let hi = [lo[0] + CELL, lo[1] + CELL];
    let Some(ids) = ix.roads.get(&k) else { return v };
    let cross = Crossings::new(m, ids, lo);
    for &ri in ids {
        let i = ri as usize;
        let r = &m.roads[i];
        if !marked(r.kind) || r.pts.len() < 2 {
            continue;
        }
        let mut o = Out { lo, hi, v: &mut v, seed: ri.wrapping_mul(2654435761), road: ri, cross: Some(&cross) };
        road_marks(m, j, i, r.kind, &mut o, Some(ids));
    }
    v
}

fn road_marks(m: &MapData, j: &Joints, i: usize, kind: u8, o: &mut Out, near: Option<&[u32]>) {
    let r = &m.roads[i];
    let w = Walk::new(m, i);
    let len = w.len();
    if len < 4.0 {
        return;
    }
    let pl = plan(m, i);
    let half = r.width * 0.5;
    let art = arterial(kind);
    let (l1, l2) = if art { (5.0, 8.0) } else { (3.0, 5.0) };
    let (j0, j1) = (j.degree(r.pts[0]) >= 3, j.degree(r.pts[r.pts.len() - 1]) >= 3);
    // stop lines where the road leaves the junction's crossing carriageways (OSM draws many
    // junctions as a knot of short ways: a way can end well inside one), at least stop_back
    let sb = stop_back(r.width);
    let (sb0, sb1) = (mouth(o.cross, &w, i, half, false).max(sb), mouth(o.cross, &w, i, half, true).max(sb));
    // painted between the stop lines (or the whole length at a plain joint)
    let (s0, s1) = (if j0 { sb0 } else { 0.0 }, if j1 { len - sb1 } else { len });
    if s1 - s0 < 2.0 {
        return;
    }
    let edge = half - 0.25;
    let oneway = r.kind & ONEWAY != 0;
    if oneway {
        // left edge yellow on a divided road's carriageway (white on a ramp), right edge white;
        // beside a median bus lane its blue line parts the traffic: no yellow there, and where
        // asphalt fills the gap up to it (mesh::median_fill) the edge is a lane line
        let left = if kind & !ONEWAY == road::LINK { tile::WHITE } else { tile::YELLOW };
        let mg = crate::streets::median_gap(m, i, near);
        if !mg.any() {
            line(o, &w, edge, s0, s1, 0.15, 0.0, 0.0, left, 0.0);
        } else {
            let state = |k: usize| match (mg.gap[k], mg.gap[k + 1]) {
                (Some(a), Some(b)) if a.max(b) >= 0.8 => 2u8,
                (Some(_), Some(_)) => 1,
                _ => 0,
            };
            let ns = mg.pts.len();
            let mut k0 = 0;
            while k0 + 1 < ns {
                let st = state(k0);
                let mut k1 = k0 + 1;
                while k1 + 1 < ns && state(k1) == st {
                    k1 += 1;
                }
                let (a, b) = (mg.cum[k0].max(s0), mg.cum[k1].min(s1));
                if b > a {
                    match st {
                        0 => line(o, &w, edge, a, b, 0.15, 0.0, 0.0, left, 0.0),
                        2 => line(o, &w, edge + 0.25, a, b, 0.12, l1, l2, tile::WHITE, if j1 { s1 - 30.0 } else { f32::MAX }),
                        _ => {}
                    }
                }
                k0 = k1;
            }
        }
        line(o, &w, -edge, s0, s1, 0.15, 0.0, 0.0, tile::WHITE, 0.0);
        for k in 1..pl.fwd {
            let off = half - pl.margin - k as f32 * pl.lane_w;
            line(o, &w, off, s0, s1, 0.12, l1, l2, tile::WHITE, if j1 { s1 - 30.0 } else { f32::MAX });
        }
        approach(o, &w, pl, j1, len, sb1, half - pl.margin, -1.0, art);
    } else {
        // centre line
        if art {
            for d in [-0.175f32, 0.175] {
                line(o, &w, d, s0, s1, 0.15, 0.0, 0.0, tile::YELLOW, 0.0);
            }
        } else if r.width >= 8.0 {
            line(o, &w, 0.0, s0, s1, 0.15, 0.0, 0.0, tile::YELLOW, 0.0);
        } else {
            line(o, &w, 0.0, s0, s1, 0.15, 3.0, 3.0, tile::YELLOW, f32::MAX);
        }
        for sd in [1.0f32, -1.0] {
            line(o, &w, sd * edge, s0, s1, 0.15, 0.0, 0.0, tile::WHITE, 0.0);
            let n = if sd < 0.0 { pl.fwd } else { pl.back };
            for k in 1..n {
                let off = sd * (pl.gap * 0.5 + k as f32 * pl.lane_w);
                // the solid stretch is before the junction each direction drives into
                let (from, to) = if sd < 0.0 { (if j1 { s1 - 30.0 } else { f32::MAX }, 0.0) } else { (f32::MAX, if j0 { s0 + 30.0 } else { 0.0 }) };
                if sd > 0.0 && to > s0 {
                    line(o, &w, off, s0, to.min(s1), 0.12, 0.0, 0.0, tile::WHITE, 0.0);
                    line(o, &w, off, to.min(s1), s1, 0.12, l1, l2, tile::WHITE, f32::MAX);
                } else {
                    line(o, &w, off, s0, s1, 0.12, l1, l2, tile::WHITE, from);
                }
            }
        }
        // forward traffic stops at the far end (lanes right of the centre), backward at the start
        approach(o, &w, pl, j1, len, sb1, -pl.gap * 0.5, -1.0, art);
        approach_back(o, &w, pl, j0, sb0, art);
    }
    taper(m, j, i, &w, pl, o);
    gore(m, j, i, &w, o);
}

/// Distance from the start (or the end) of road `i` back to where its whole width is clear of
/// the marked roads crossing it, plus 1.5 m (0 when nothing crosses there; at most 60 m).
pub(crate) fn mouth(cross: Option<&Crossings>, w: &Walk, i: usize, half: f32, at_end: bool) -> f32 {
    let Some(c) = cross else { return 0.0 };
    let len = w.len();
    let mut d = 0.0f32;
    let mut last = None;
    let mut clear = 0.0f32;
    // (a dual carriageway crosses twice with its median between: a clear run of 8 m ends it)
    while d < len.min(60.0) {
        let s = if at_end { len - d } else { d };
        let crossed = [0.0f32, half - 0.5, -(half - 0.5)].iter().any(|&off| {
            let (p, t, y) = w.off(s, off);
            c.crossed(i as u32, p, y, t)
        });
        if crossed {
            last = Some(d);
            clear = 0.0;
        } else {
            clear += 1.0;
            if clear > 8.0 && (last.is_some() || d > half + 8.0) {
                break;
            }
        }
        d += 1.0;
    }
    last.map_or(0.0, |l| l + 2.5)
}

/// Stop line and arrows for the forward approach into the far end: lanes from offset `from`
/// stepping towards `dir` (−1: to the right of travel).
fn approach(o: &mut Out, w: &Walk, pl: Plan, junction: bool, len: f32, sb: f32, from: f32, dir: f32, art: bool) {
    if !junction || len < sb + 6.0 {
        return;
    }
    let n = pl.fwd as usize;
    let span = n as f32 * pl.lane_w;
    let (p, t, y) = w.off(len - sb, from + dir * span * 0.5);
    o.put_across(p, y, t, 0.45, span);
    for at in [8.0f32, 28.0] {
        if len - sb - at < 6.0 {
            continue;
        }
        for k in 0..n {
            let tile = arrow(k, n, art);
            let (p, t, y) = w.off(len - sb - at, from + dir * (k as f32 + 0.5) * pl.lane_w);
            o.put(p, y, t, 1.0, 5.0, tile);
        }
    }
}

/// The backward approach of a two-way road: it drives against the point order to the start.
fn approach_back(o: &mut Out, w: &Walk, pl: Plan, junction: bool, sb: f32, art: bool) {
    let len = w.len();
    if !junction || len < sb + 6.0 {
        return;
    }
    let n = pl.back as usize;
    let span = n as f32 * pl.lane_w;
    let (p, t, y) = w.off(sb, pl.gap * 0.5 + span * 0.5);
    o.put_across(p, y, t, 0.45, span);
    for at in [8.0f32, 28.0] {
        if len - sb - at < 6.0 {
            continue;
        }
        for k in 0..n {
            let (p, t, y) = w.off(sb + at, pl.gap * 0.5 + (k as f32 + 0.5) * pl.lane_w);
            o.put(p, y, [-t[0], -t[1]], 1.0, 5.0, arrow(k, n, art));
        }
    }
}

/// Lane k counted from the centre (leftmost): left turns from the leftmost lane of a multi-lane
/// arterial approach, right turns with straight on from the kerb lane, straight on between.
fn arrow(k: usize, n: usize, art: bool) -> f32 {
    if n >= 2 && art && k == 0 {
        tile::LEFT
    } else if n >= 2 && k == n - 1 {
        tile::AHEAD_RIGHT
    } else if n == 1 && art {
        tile::AHEAD_LEFT
    } else {
        tile::AHEAD
    }
}

/// A lane dropped or added where this road meets the next at a plain joint: the outer lane
/// line turns into a 30 m taper to the narrower road's edge line.
fn taper(m: &MapData, j: &Joints, i: usize, w: &Walk, pl: Plan, o: &mut Out) {
    let r = &m.roads[i];
    let last = r.pts[r.pts.len() - 1];
    if j.degree(last) != 2 || r.kind & ONEWAY == 0 {
        return;
    }
    let Some(next) = j.ends.get(&key(last)).and_then(|l| l.iter().find(|&&(o2, start)| o2 as usize != i && start)) else { return };
    let nx = next.0 as usize;
    if !marked(m.roads[nx].kind) || m.roads[nx].kind & ONEWAY == 0 {
        return;
    }
    let pn = plan(m, nx);
    if pn.fwd >= pl.fwd {
        return;
    }
    // this road is wider: its rightmost lane ends over the last 30 m
    let len = w.len();
    let s0 = (len - 30.0).max(0.0);
    let from = r.width * 0.5 - pl.margin - (pl.fwd - 1) as f32 * pl.lane_w;
    let to = -(r.width * 0.5 - 0.25);
    let steps = ((len - s0) / 3.0).ceil().max(1.0) as usize;
    for k in 0..steps {
        let u = (k as f32 + 0.5) / steps as f32;
        let off = from + (to - from) * u;
        let (p, t, y) = w.off(s0 + (len - s0) * u, off);
        let lean = (to - from) / (len - s0).max(1.0);
        let d = [t[0] + t[1] * lean, t[1] - t[0] * lean];
        o.put(p, y, d, 0.15, (len - s0) / steps as f32 + 0.1, tile::WHITE);
    }
}

/// The gore where a ramp leaves a through road: diagonal white stripes between the two edges
/// over the first 40 m of the ramp, while they are 0.6-8 m apart.
fn gore(m: &MapData, j: &Joints, i: usize, w: &Walk, o: &mut Out) {
    let r = &m.roads[i];
    if r.kind & !ONEWAY != road::LINK || j.degree(r.pts[0]) < 3 {
        return;
    }
    let Some(list) = j.ends.get(&key(r.pts[0])) else { return };
    // the through road continuing from the same node
    let main = list.iter().map(|&(o2, _)| o2 as usize).find(|&o2| o2 != i && matches!(m.roads[o2].kind & !ONEWAY, road::PRIMARY | road::SECONDARY));
    let Some(mi) = main else { return };
    let mr = &m.roads[mi];
    let half = r.width * 0.5;
    let mut s = 6.0;
    while s < w.len().min(40.0) {
        let (c, t) = w.at(s);
        // nearest point of the main road and which side of the ramp it is on
        let mut best = (f32::MAX, [0.0, 0.0]);
        for sg in mr.pts.windows(2) {
            let (q, _) = closest_on_segment(c, sg[0], sg[1]);
            let d = dist2(q, c);
            if d < best.0 {
                best = (d, q);
            }
        }
        let d = best.0.sqrt();
        let gap = d - half - mr.width * 0.5;
        if gap > 8.0 {
            break;
        }
        if gap > 0.6 {
            let side = if (best.1[0] - c[0]) * t[1] - (best.1[1] - c[1]) * t[0] > 0.0 { 1.0 } else { -1.0 };
            let (p, _, y) = w.off(s, side * (half + gap * 0.5));
            let dir = [t[0] + t[1] * side, t[1] - t[0] * side];
            let l = (dir[0] * dir[0] + dir[1] * dir[1]).sqrt();
            o.put(p, y, [dir[0] / l, dir[1] / l], 0.3, gap * 1.41, tile::WHITE);
        }
        s += 2.5;
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::data::Road;

    #[test]
    fn a_six_lane_arterial_into_a_junction_gets_its_lines_stop_line_and_arrows() {
        let mut m = MapData::default();
        m.roads.push(Road { pts: vec![[200.0, 0.0], [200.0, 200.0]], kind: road::PRIMARY, width: 21.0, name: 0 });
        m.roads.push(Road { pts: vec![[100.0, 200.0], [200.0, 200.0]], kind: road::SECONDARY, width: 12.0, name: 0 });
        m.roads.push(Road { pts: vec![[200.0, 200.0], [300.0, 200.0]], kind: road::SECONDARY, width: 12.0, name: 0 });
        let p = plan(&m, 0);
        assert_eq!((p.fwd, p.back), (3, 3), "{p:?}");
        let ix = CellIndex::new(&m);
        let j = joints(&m);
        let v = cell(&m, &ix, &j, (0, 0));
        let n = v.len() / STRIDE;
        assert!(n > 50, "{n} decals");
        let tiles: Vec<f32> = v.chunks(STRIDE).map(|d| d[6]).collect();
        for t in [tile::LEFT, tile::AHEAD, tile::YELLOW, tile::AHEAD_RIGHT] {
            assert!(tiles.contains(&t), "no tile {t}: {:?}", v.chunks(STRIDE).filter(|d| d[6] > 1.5).collect::<Vec<_>>());
        }
        // a stop line across the three forward lanes, stop_back from the junction
        let stop = v.chunks(STRIDE).find(|d| (d[4] - 0.45).abs() < 1e-3 && d[2] > 150.0).expect("stop line");
        assert!((stop[2] - (200.0 - stop_back(21.0))).abs() < 0.6 && (stop[5] - 3.0 * p.lane_w).abs() < 0.01);
    }
}
