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
    /// Not paint: a piece of the median rail (중앙분리대 휀스) standing on the centre line.
    pub const RAIL: f32 = -1.0;
    pub const WHITE: f32 = 0.0;
    pub const YELLOW: f32 = 1.0;
    pub const AHEAD: f32 = 2.0;
    pub const LEFT: f32 = 3.0;
    pub const AHEAD_LEFT: f32 = 4.0;
    pub const AHEAD_RIGHT: f32 = 5.0;
    /// Right turn only, and left or right (no way ahead).
    pub const RIGHT: f32 = 6.0;
    pub const LEFT_RIGHT: f32 = 7.0;
    /// Colour guide lines (crate::guide): pink pieces from 8, light green from 13, each colour
    /// plain band, band with a white chevron, start, end and an in-junction dash (+0..+4).
    pub const GUIDE_PINK: f32 = 8.0;
    pub const GUIDE_GREEN: f32 = 13.0;
    pub const G_PLAIN: f32 = 0.0;
    pub const G_CHEVRON: f32 = 1.0;
    pub const G_START: f32 = 2.0;
    pub const G_END: f32 = 3.0;
    pub const G_DASH: f32 = 4.0;
    /// The speed limit in figures (노면표시 517), in every lane out of a junction.
    pub const SPEED50: f32 = 18.0;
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
    crate::data::vkey(p)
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
    /// Distance along of the point nearest `p`, the offset of `p` to the left, the tangent there.
    fn project(&self, p: P2) -> (f32, f32, P2) {
        let mut best = (f32::MAX, 0.0, 0.0, [1.0, 0.0]);
        for (k, s) in self.pts.windows(2).enumerate() {
            let (c, _) = closest_on_segment(p, s[0], s[1]);
            let d = dist2(c, p);
            if d < best.0 {
                let l = (self.cum[k + 1] - self.cum[k]).max(1e-4);
                let t = [(s[1][0] - s[0][0]) / l, (s[1][1] - s[0][1]) / l];
                best = (d, self.cum[k] + dist2(s[0], c).sqrt(), (p[0] - s[0][0]) * t[1] - (p[1] - s[0][1]) * t[0], t);
            }
        }
        (best.1, best.2, best.3)
    }
    /// Normal to the left at vertex `k`, mitred as the drawn strip is (mesh::ribbon), seen from
    /// the segment starting (`after`) or ending there.
    fn mitre(&self, k: usize, after: bool) -> P2 {
        let dir = |k: usize| {
            let (a, b) = (self.pts[k], self.pts[k + 1]);
            let l = dist2(a, b).sqrt().max(1e-6);
            [(b[0] - a[0]) / l, (b[1] - a[1]) / l]
        };
        let own = dir(if after { k } else { k - 1 });
        let n = [own[1], -own[0]];
        if k == 0 || k + 1 == self.pts.len() {
            return n;
        }
        let (a, b) = (dir(k - 1), dir(k));
        if a[0] * b[0] + a[1] * b[1] < -0.26 {
            return n;
        }
        let s = [a[0] + b[0], a[1] + b[1]];
        let l = (s[0] * s[0] + s[1] * s[1]).sqrt().max(1e-6);
        let nv = [s[1] / l, -s[0] / l];
        let q = 1.0 / (nv[0] * n[0] + nv[1] * n[1]).max(0.5);
        [nv[0] * q, nv[1] * q]
    }
    /// Point `o` to the left of the centreline at distance `s`, its tangent and surface height.
    pub(crate) fn off(&self, s: f32, o: f32) -> (P2, P2, f32) {
        let (c, t) = self.at(s);
        let s = s.clamp(0.0, self.len());
        let k = match self.cum.binary_search_by(|v| v.partial_cmp(&s).unwrap()) {
            Ok(k) => k.min(self.pts.len() - 2),
            Err(k) => (k.max(1) - 1).min(self.pts.len() - 2),
        };
        let u = ((s - self.cum[k]) / (self.cum[k + 1] - self.cum[k]).max(1e-4)).clamp(0.0, 1.0);
        let (n0, n1) = (self.mitre(k, true), self.mitre(k + 1, false));
        let n = [n0[0] + (n1[0] - n0[0]) * u, n0[1] + (n1[1] - n0[1]) * u];
        let p = [c[0] + n[0] * o, c[1] + n[1] * o];
        (p, t, crate::mesh::road_y(self.m.roads[self.i].kind & !ONEWAY) + 0.012 + self.m.road_lift(self.i, if self.m.levels.as_ref().is_some_and(|l| l.deck[self.i]) { p } else { c }))
    }
}

/// Marked carriageway segments of one streaming cell on an 8 m grid: where another marked road
/// crosses this one (inside a junction) no line or arrow is painted.
pub(crate) struct Crossings<'a> {
    m: &'a MapData,
    lo: P2,
    n: i32,
    cells: Vec<Vec<(u32, u32)>>,
    street: Street,
}

/// The pedestrian crossings (x, z, yaw away from the junction, width, length), the stop lines the
/// signals paint (x, z, yaw against the traffic, width) and the signalised vertices (x, z, half
/// width, site) near a cell: `Props::crosswalks`, `stop_lines`, `signal_points`.
#[derive(Clone, Default)]
pub struct Street {
    pub crosswalks: Vec<f32>,
    pub stops: Vec<f32>,
    pub points: Vec<f32>,
}

impl Street {
    pub fn near(crosswalks: &[f32], stops: &[f32], points: &[f32], lo: P2, hi: P2) -> Street {
        fn cut(v: &[f32], n: usize, lo: P2, hi: P2) -> Vec<f32> {
            v.chunks_exact(n).filter(|c| c[0] > lo[0] && c[0] < hi[0] && c[1] > lo[1] && c[1] < hi[1]).flatten().copied().collect()
        }
        Street { crosswalks: cut(crosswalks, 5, lo, hi), stops: cut(stops, 4, lo, hi), points: cut(points, 4, lo, hi) }
    }

    fn site(&self, p: P2) -> Option<f32> {
        self.points.chunks_exact(4).find(|q| (q[0] - p[0]).abs() < 0.4 && (q[1] - p[1]).abs() < 0.4).map(|q| q[3])
    }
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
        Crossings { m, lo, n, cells, street: Street::default() }
    }

    /// With the crossings and stop lines of the streets here.
    pub(crate) fn with(mut self, street: Street) -> Crossings<'a> {
        self.street = street;
        self
    }

    /// Whether a mark of road `own` at `p` (running along `t`) lies in the lanes of a road beside
    /// it: two ways drawn over each other where a ramp or a slip joins, or where a street splits.
    /// The larger road keeps its lines and arrows; an edge line inside another road going the same
    /// way is dropped whichever it is (there is no edge there). Two one-way carriageways running
    /// against each other keep the marks on their own side of the middle of what they share.
    fn alongside(&self, own: u32, p: P2, y: f32, t: P2, edge: bool) -> bool {
        let me = &self.m.roads[own as usize];
        let one = me.kind & ONEWAY != 0;
        let mut own_deep = f32::NAN;
        self.beside(p, t, own, 0.6, y, &mut |r, id, c, deep| {
            if one && c < 0.0 && r.kind & ONEWAY != 0 {
                if edge {
                    return false; // (`line` has moved it to the middle already)
                }
                if own_deep.is_nan() {
                    own_deep = me.pts.windows(2).map(|s| me.width * 0.5 - dist2(closest_on_segment(p, s[0], s[1]).0, p).sqrt()).fold(f32::MIN, f32::max);
                }
                return deep > own_deep + 0.01;
            }
            let rank = |k: u32| (self.m.roads[k as usize].kind & !ONEWAY, -(self.m.roads[k as usize].width * 4.0) as i32, k);
            edge || rank(id) < rank(own)
        })
    }

    /// How far `p`, on the left edge line of one-way road `own` going along `t`, lies inside a
    /// one-way carriageway coming the other way.
    fn oncoming(&self, own: u32, p: P2, y: f32, t: P2) -> f32 {
        let mut d = 0.0f32;
        self.beside(p, t, own, 0.0, y, &mut |r, _, c, deep| {
            if c < 0.0 && r.kind & ONEWAY != 0 {
                d = d.max(deep);
            }
            false
        });
        d
    }

    /// The marked roads running within 37 degrees of `t` that hold `p` at least `inset` from their
    /// edge at its height: road, id, cosine to `t`, depth inside its edge. True when `f` is for one.
    fn beside(&self, p: P2, t: P2, own: u32, inset: f32, y: f32, f: &mut dyn FnMut(&crate::data::Road, u32, f32, f32) -> bool) -> bool {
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
            let d = [b[0] - a[0], b[1] - a[1]];
            let l = (d[0] * d[0] + d[1] * d[1]).sqrt().max(1e-3);
            let u = [d[0] / l, d[1] / l];
            // (beside its length, not past its end: the next way of the same street)
            let al = (p[0] - a[0]) * u[0] + (p[1] - a[1]) * u[1];
            let sd = (p[0] - a[0]) * u[1] - (p[1] - a[1]) * u[0];
            let deep = r.width * 0.5 - sd.abs();
            let c = u[0] * t[0] + u[1] * t[1];
            if al < 0.0 || al > l || deep < inset || c.abs() < 0.8 {
                return false;
            }
            let yy = crate::mesh::road_y(r.kind & !ONEWAY) + 0.012 + self.m.road_lift(ri as usize, [a[0] + u[0] * al, a[1] + u[1] * al]);
            (yy - y).abs() < 0.6 && f(r, ri, c, deep)
        })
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
    /// Laying an edge line.
    edge: bool,
    /// ... on the median side of a one-way carriageway.
    median: bool,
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
        if self.cross.is_some_and(|c| c.alongside(self.road, p, y, t, self.edge)) {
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
        let mut len = if solid { (s1 - s).min(4.0) } else { l1.min(s1 - s) };
        // (an edge line at a bend: only a short piece across the corner, a long one cuts it, off
        // the asphalt; not where it is moved off the oncoming lanes below)
        if solid {
            let k = w.cum.partition_point(|&c| c <= s + 0.45);
            if k + 1 < w.cum.len() {
                let v = w.cum[k];
                let ((_, a), (_, b)) = (w.at(v - 0.05), w.at(v + 0.05));
                let dot = a[0] * b[0] + a[1] * b[1];
                let hairpin = dot < -0.26;
                // A hairpin (not mitred): the line stops where the two legs part, on both sides.
                let lead = if !hairpin {
                    0.5
                } else {
                    let (q, t) = w.at(v - 0.05);
                    let (p, _, _) = w.off(v - 0.05, off);
                    let inner = (p[0] - q[0]) * (b[0] - t[0]) + (p[1] - q[1]) * (b[1] - t[1]) > 0.0;
                    if inner { (off.abs() * ((1.0 - dot) / (1.0 + dot).max(1e-3)).sqrt()).min(12.0) } else { 4.0 }
                };
                let moved = || {
                    let (p, t, y) = w.off(v, off);
                    o.median && o.cross.is_some_and(|c| c.oncoming(o.road, p, y, t) > 0.4)
                };
                if (hairpin || (a[0] * b[1] - a[1] * b[0]).abs() > 0.08) && v - lead < s + len && !moved() {
                    if v - lead - s > 0.3 {
                        len = v - lead - s;
                    } else if hairpin {
                        s = v + lead;
                        continue;
                    } else {
                        len = (v + 0.5 - s).min(len);
                    }
                }
            }
        }
        // laid between its two ends, so it turns with a bend instead of stepping at the vertex
        let (mut a, t, y0) = w.off(s, off);
        let (mut b, u, y1) = w.off(s + len, off);
        if o.median {
            // over the oncoming carriageway: along the middle of what the two share
            for (p, t, y) in [(&mut a, t, y0), (&mut b, u, y1)] {
                let d = o.cross.map_or(0.0, |c| c.oncoming(o.road, *p, y, t));
                if d > 0.4 {
                    let q = (d - 0.25) * 0.5;
                    *p = [p[0] - t[1] * q, p[1] + t[0] * q];
                }
            }
        }
        let l = dist2(a, b).sqrt();
        let d = [(b[0] - a[0]) / l.max(1e-4), (b[1] - a[1]) / l.max(1e-4)];
        // (inside a tight bend the offset line runs back on itself: nothing there)
        if l > 0.1 && d[0] * t[0] + d[1] * t[1] > 0.3 {
            o.put([(a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5], (y0 + y1) * 0.5, d, width, l, tile);
        }
        s += if solid { len } else { l1 + l2 };
    }
}

/// Decals of the lane markings whose centre is in streaming cell `k`. `street`: the crossings, the
/// signals' stop lines and the signalised vertices of the map (`Street`).
pub fn cell(m: &MapData, ix: &CellIndex, j: &Joints, street: (&[f32], &[f32], &[f32]), k: Key) -> Vec<f32> {
    let mut v = Vec::new();
    let lo = [k.0 as f32 * CELL, k.1 as f32 * CELL];
    let hi = [lo[0] + CELL, lo[1] + CELL];
    let Some(ids) = ix.roads.get(&k) else { return v };
    let far = 90.0;
    let near = Street::near(street.0, street.1, street.2, [lo[0] - far, lo[1] - far], [hi[0] + far, hi[1] + far]);
    let cross = Crossings::new(m, ids, lo).with(near);
    let net = Net::new(m, Some(ids));
    for &ri in ids {
        let i = ri as usize;
        let r = &m.roads[i];
        if !marked(r.kind) || r.pts.len() < 2 {
            continue;
        }
        let mut o = Out { lo, hi, v: &mut v, seed: ri.wrapping_mul(2654435761), road: ri, cross: Some(&cross), edge: false, median: false };
        road_marks(m, j, &net, i, r.kind, &mut o, Some(ids));
    }
    // (30 round the schools: crate::marks letters those; not where a photograph shows 50)
    if v.chunks_exact(STRIDE).any(|d| d[6] == tile::SPEED50) {
        let zones = crate::marks::schools(m, ix, k);
        let kept: Vec<f32> = v.chunks_exact(STRIDE).filter(|d| d[6] != tile::SPEED50 || LIMIT_AT.iter().any(|l| dist2(l.0, [d[0], d[2]]) < 225.0) || zones.iter().all(|z| dist2(*z, [d[0], d[2]]) > crate::marks::ZONE_R * crate::marks::ZONE_R)).flatten().copied().collect();
        v = kept;
    }
    v
}

/// A stretch of a road without lines (a junction, a pedestrian crossing), from `a` to `b` along it.
#[derive(Clone, Copy, Debug)]
struct Cut {
    a: f32,
    b: f32,
    /// Where the traffic driving with (0) and against (1) the point order stops for it, and
    /// whether the signals (render/signals.ts) paint that line already.
    stop: [Option<(f32, bool)>; 2],
}

/// Where the lines of road `i` break off, sorted and joined. A junction is a vertex three marked
/// arms meet at: an alley or a driveway joining does not stop the lines. The lines end at the
/// pedestrian crossing of that arm (its stop line) where there is one; without one, the arm that
/// ends on another street or stands at signals ends clear of it, and the street that runs on
/// through an unsignalised junction keeps its lines.
fn cuts(m: &MapData, net: &Net, i: usize, w: &Walk, cross: &Crossings) -> Vec<Cut> {
    let r = &m.roads[i];
    let (half, len) = (r.width * 0.5, w.len());
    let oneway = r.kind & ONEWAY != 0;
    let st = &cross.street;
    let forks: Vec<(usize, f32, Option<f32>)> = (0..r.pts.len()).filter(|&k| net.at(r.pts[k]).len() > 1 && net.marked_arms(m, r.pts[k]) >= 3).map(|k| (k, w.cum[k], st.site(r.pts[k]))).collect();
    let mut out: Vec<Cut> = Vec::new();
    // the crossings on this road: (along, towards which side its junction lies)
    let level = |p: P2| m.road_lift(i, p).abs() < 0.6;
    let mut bands: Vec<(f32, f32)> = Vec::new();
    for c in st.crosswalks.chunks_exact(5) {
        let p = [c[0], c[1]];
        let (s, o, t) = w.project(p);
        let u = c[2].sin() * t[0] + c[2].cos() * t[1];
        if o.abs() < half * 0.7 && s > 0.0 && s < len && u.abs() > 0.8 && level(p) {
            bands.push((s, -u.signum()));
        }
    }
    let mut stops: Vec<(f32, usize)> = Vec::new();
    for c in st.stops.chunks_exact(4) {
        let p = [c[0], c[1]];
        let (s, o, t) = w.project(p);
        let u = -(c[2].sin() * t[0] + c[2].cos() * t[1]);
        if o.abs() < half * 0.7 && s > 0.0 && s < len && u.abs() > 0.8 && level(p) {
            stops.push((s, (u < 0.0) as usize));
        }
    }
    // sides of the forks a crossing takes care of
    let mut done: Vec<(usize, bool)> = Vec::new();
    for &(s, to) in &bands {
        let mut c = Cut { a: s - 2.1, b: s + 2.1, stop: [None, None] };
        for &(q, d) in &stops {
            // (the traffic meets its line before the band)
            let before = if d == 0 { s - q } else { q - s };
            if (1.8..5.5).contains(&before) {
                c.stop[d] = Some((q, true));
                (c.a, c.b) = (c.a.min(q), c.b.max(q));
            }
        }
        let fork = forks.iter().filter(|f| (f.1 - s) * to > 0.0 && (f.1 - s).abs() < 45.0).min_by(|x, y| (x.1 - s).abs().total_cmp(&(y.1 - s).abs()));
        if let Some(f) = fork {
            (c.a, c.b) = (c.a.min(f.1), c.b.max(f.1));
            done.push((f.0, to < 0.0));
        }
        out.push(c);
    }
    for (q, &(k, s, site)) in forks.iter().enumerate() {
        for ahead in [true, false] {
            if (ahead && k + 1 == r.pts.len()) || (!ahead && k == 0) || done.contains(&(k, ahead)) {
                continue;
            }
            // inside one signalised junction: nothing between its vertices
            let next = if ahead { forks.get(q + 1) } else { q.checked_sub(1).map(|q| &forks[q]) };
            // (nor between the two carriageways of a street this one runs onto behind a crossing)
            let twin = |n: &&(usize, f32, Option<f32>)| (n.1 - s).abs() < 16.0 && done.contains(&(n.0, ahead));
            if let Some(n) = next.filter(|n| (n.1 - s).abs() < 45.0 && site.is_some() && n.2 == site || twin(n)) {
                out.push(Cut { a: s.min(n.1), b: s.max(n.1), stop: [None, None] });
                continue;
            }
            let t = {
                let (_, t) = w.at(if ahead { s + 0.5 } else { s - 0.5 });
                if ahead { [-t[0], -t[1]] } else { t }
            };
            if site.is_none() && runs_on(m, net, i, k, t) {
                continue;
            }
            let back = mouth_at(Some(cross), w, i, half, s, ahead).max(stop_back(r.width));
            let e = if ahead { (s + back).min(len) } else { (s - back).max(0.0) };
            let mut c = Cut { a: s.min(e), b: s.max(e), stop: [None, None] };
            // traffic coming to the vertex along this side
            let d = ahead as usize;
            let room = if ahead { len - e } else { e };
            if !(oneway && ahead) && r.kind & !ONEWAY != road::LINK && room > 6.0 {
                c.stop[d] = Some((e, false));
            }
            out.push(c);
        }
    }
    out.sort_by(|x, y| x.a.total_cmp(&y.a));
    let mut joined: Vec<Cut> = Vec::new();
    for c in out {
        match joined.last_mut() {
            // (a stretch under 4 m between two breaks carries no lines worth having)
            Some(p) if c.a < p.b + 4.0 => {
                // of two lines for one direction the first met counts
                p.stop[0] = p.stop[0].or(c.stop[0]);
                p.stop[1] = c.stop[1].or(p.stop[1]);
                p.b = p.b.max(c.b);
            }
            _ => joined.push(c),
        }
    }
    joined
}

/// Whether the street of road `i` runs on past its vertex `k`, arriving along `t`: the way itself
/// goes on, or another way of its class or a larger one leaves nearly straight ahead.
fn runs_on(m: &MapData, net: &Net, i: usize, k: usize, t: P2) -> bool {
    let r = &m.roads[i];
    let p = r.pts[k];
    if k > 0 && k + 1 < r.pts.len() {
        return true;
    }
    net.at(p).iter().any(|&(o, v)| {
        let q = &m.roads[o as usize];
        if o as usize == i || !marked(q.kind) || q.kind & !ONEWAY > r.kind & !ONEWAY {
            return false;
        }
        let v = v as usize;
        [v.checked_sub(1), Some(v + 1)].into_iter().flatten().filter(|&n| n < q.pts.len()).any(|n| {
            let d = [q.pts[n][0] - p[0], q.pts[n][1] - p[1]];
            (d[0] * t[0] + d[1] * t[1]) > 0.85 * (d[0] * d[0] + d[1] * d[1]).sqrt()
        })
    })
}

/// Where street photographs show the figures and the rule in `road_marks` does not come to them:
/// a point on the carriageway and the bearing of travel (Mapillary 364182652786084; 1154430506142904).
const LIMIT_AT: &[(P2, f32)] = &[([4275.0, 94.0], 67.0), ([4448.4, -420.5], 17.0)];

/// The limit in figures in every lane going one way (0: with the point order) at `s` along road.
fn limit(o: &mut Out, w: &Walk, pl: Plan, half: f32, oneway: bool, s: f32, d: usize) {
    let way = if d == 0 { 1.0f32 } else { -1.0 };
    let (sg, first) = if d == 0 { (-1.0f32, if oneway { half - pl.margin } else { -pl.gap * 0.5 }) } else { (1.0, pl.gap * 0.5) };
    for q in 0..if d == 0 { pl.fwd } else { pl.back } {
        let (p, t, y) = w.off(s, first + sg * (q as f32 + 0.5) * pl.lane_w);
        o.put(p, y, [t[0] * way, t[1] * way], 1.7, 5.0, tile::SPEED50);
    }
}

fn road_marks(m: &MapData, j: &Joints, net: &Net, i: usize, kind: u8, o: &mut Out, near: Option<&[u32]>) {
    let r = &m.roads[i];
    let w = Walk::new(m, i);
    let len = w.len();
    if len < 4.0 {
        return;
    }
    let pl = plan(m, i);
    let half = r.width * 0.5;
    let art = arterial(kind);
    let oneway = r.kind & ONEWAY != 0;
    let mg = if oneway { Some(crate::streets::median_gap(m, i, near)) } else { None };
    let cross = o.cross.unwrap();
    let cs = cuts(m, net, i, &w, cross);
    // painted between the breaks
    let mut from = 0.0f32;
    for k in 0..=cs.len() {
        let to = cs.get(k).map_or(len, |c| c.a);
        if to - from > 2.0 {
            let before = k.checked_sub(1).is_some_and(|k| cs[k].stop[1].is_some());
            let after = cs.get(k).is_some_and(|c| c.stop[0].is_some());
            lines(m, r.width, pl, kind, o, &w, mg.as_ref(), (from, to), (before, after));
        }
        if let Some(c) = cs.get(k) {
            // forward traffic stops at the break's near end, backward at its far end
            for (d, room) in [(0usize, c.a - from), (1, cs.get(k + 1).map_or(len, |n| n.a) - c.b)] {
                let Some((s, painted)) = c.stop[d] else { continue };
                let n = if d == 0 { pl.fwd } else { pl.back } as usize;
                if n == 0 {
                    continue;
                }
                // lanes from the centre (or the left edge) outwards, in the driver's frame
                let (sg, first) = if d == 0 { (-1.0f32, if oneway { half - pl.margin } else { -pl.gap * 0.5 }) } else { (1.0, pl.gap * 0.5) };
                if !painted {
                    let (p, t, y) = w.off(s, first + sg * n as f32 * pl.lane_w * 0.5);
                    o.put_across(p, y, t, 0.45, n as f32 * pl.lane_w);
                }
                // the turns at the junction beyond the line
                let way = if d == 0 { 1.0f32 } else { -1.0 };
                let v = (0..r.pts.len()).filter(|&q| (w.cum[q] - s) * way > 0.0 && (w.cum[q] - s).abs() < 48.0 && net.marked_arms(m, r.pts[q]) >= 3).min_by(|&a, &b| (w.cum[a] - s).abs().total_cmp(&(w.cum[b] - s).abs()));
                let Some(v) = v else { continue };
                let (_, t) = w.at(w.cum[v] - way * 0.5);
                let turns = net.exits(m, r.pts[v], i as u32, [t[0] * way, t[1] * way]);
                for at in [8.0f32, 28.0] {
                    if room - at < 5.0 {
                        continue;
                    }
                    for q in 0..n {
                        let (p, t, y) = w.off(s - way * at, first + sg * (q as f32 + 0.5) * pl.lane_w);
                        o.put(p, y, [t[0] * way, t[1] * way], 1.0, 5.0, arrow(q, n, art, turns));
                    }
                }
            }
            // the limit, painted 30 m out of the junction where the street runs on for a while (50 on
            // the city's arterials; street photographs at 서울역 and 숭례문 show it in every lane)
            if art && !crate::roadside::no_walking(m, i) && (0..r.pts.len()).any(|q| w.cum[q] >= c.a - 0.5 && w.cum[q] <= c.b + 0.5 && net.marked_arms(m, r.pts[q]) >= 3) {
                for (d, s, room) in [(0usize, c.b + 30.0, cs.get(k + 1).map_or(len, |n| n.a) - c.b), (1, c.a - 30.0, c.a - from)] {
                    let n = if d == 0 { pl.fwd } else { pl.back } as usize;
                    // (clear of the arrows before the next line, 8 and 28 m back)
                    if n < 2 || room < 46.0 || (room - 58.0).abs() < 6.5 {
                        continue;
                    }
                    limit(o, &w, pl, half, oneway, s, d);
                }
            }
            from = c.b;
        }
    }
    for &(p, b) in LIMIT_AT {
        let (s, off, t) = w.project(p);
        let u = t[0] * b.to_radians().sin() - t[1] * b.to_radians().cos();
        if art && off.abs() < half && s > 0.0 && s < len && u.abs() > 0.85 && (u > 0.0 || !oneway) {
            limit(o, &w, pl, half, oneway, s, (u < 0.0) as usize);
        }
    }
    taper(m, j, i, &w, pl, &cs, o);
    gore(m, j, i, &w, o);
}

/// Streets with a rail of posts and two bars between their two carriageways, seen on street
/// photographs (을지로 from 시청 to 을지로2가, June 2025; on to 3가 there are only the lines); the
/// others are not looked at yet.
pub(crate) const RAIL_STREETS: [&str; 1] = ["을지로"];

/// The lines of one unbroken stretch `span` of a road; `stops`: whether the traffic stops at its
/// start (coming backwards) and its end, where the lane lines are solid over the last 30 m.
#[allow(clippy::too_many_arguments)]
fn lines(m: &MapData, width: f32, pl: Plan, kind: u8, o: &mut Out, w: &Walk, mg: Option<&crate::streets::MedianGap>, span: (f32, f32), stops: (bool, bool)) {
    let (s0, s1) = span;
    let (j0, j1) = stops;
    let half = width * 0.5;
    let art = arterial(kind);
    let (l1, l2) = if art { (5.0, 8.0) } else { (3.0, 5.0) };
    let edge = half - 0.25;
    if let Some(mg) = mg {
        // left edge yellow on a divided road's carriageway (white on a ramp), right edge white;
        // beside a median bus lane its blue line parts the traffic: no yellow there, and where
        // asphalt fills the gap up to it (mesh::median_fill) the edge is a lane line
        let left = if kind & !ONEWAY == road::LINK { tile::WHITE } else { tile::YELLOW };
        o.edge = true;
        o.median = true;
        if !mg.any() {
            line(o, w, edge, s0, s1, 0.15, 0.0, 0.0, left, 0.0);
        } else {
            let flat = |k: usize| m.road_lift(w.i, mg.pts[k]).abs() < 0.3;
            // (towards the oncoming carriageway its yellow line stays, whatever lies between)
            let state = |k: usize| if !flat(k) || !flat(k + 1) || mg.facing[k].is_some() || mg.facing[k + 1].is_some() { 0 } else { match (mg.gap[k], mg.gap[k + 1]) {
                (Some(a), Some(b)) if a.max(b) >= 0.8 => 2u8,
                (Some(_), Some(_)) => 1,
                _ => 0,
            } };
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
                        0 => line(o, w, edge, a, b, 0.15, 0.0, 0.0, left, 0.0),
                        2 => line(o, w, edge + 0.25, a, b, 0.12, l1, l2, tile::WHITE, if j1 { s1 - 30.0 } else { f32::MAX }),
                        _ => {}
                    }
                }
                k0 = k1;
            }
        }
        o.median = false;
        if let Some(mg) = Some(mg).filter(|_| RAIL_STREETS.contains(&m.name(m.roads[w.i].name))) {
            for k in 0..mg.pts.len().saturating_sub(1) {
                let (a, b) = (mg.cum[k].max(s0 + 1.0), mg.cum[k + 1].min(s1 - 1.0));
                if let (true, Some(g), Some(h), Some(j)) = (b > a + 0.5, mg.gap[k], mg.gap[k + 1], mg.facing[k]) {
                    // (once for the two of them)
                    if (w.i as u32) < j {
                        line(o, w, half + (g + h) * 0.5, a, b, 0.1, 0.0, 0.0, tile::RAIL, 0.0);
                    }
                }
            }
        }
        line(o, w, -edge, s0, s1, 0.15, 0.0, 0.0, tile::WHITE, 0.0);
        o.edge = false;
        for k in 1..pl.fwd {
            let off = half - pl.margin - k as f32 * pl.lane_w;
            line(o, w, off, s0, s1, 0.12, l1, l2, tile::WHITE, if j1 { s1 - 30.0 } else { f32::MAX });
        }
        return;
    }
    // centre line
    if art {
        for d in [-0.175f32, 0.175] {
            line(o, w, d, s0, s1, 0.15, 0.0, 0.0, tile::YELLOW, 0.0);
        }
    } else if width >= 8.0 {
        line(o, w, 0.0, s0, s1, 0.15, 0.0, 0.0, tile::YELLOW, 0.0);
    } else {
        line(o, w, 0.0, s0, s1, 0.15, 3.0, 3.0, tile::YELLOW, f32::MAX);
    }
    for sd in [1.0f32, -1.0] {
        o.edge = true;
        line(o, w, sd * edge, s0, s1, 0.15, 0.0, 0.0, tile::WHITE, 0.0);
        o.edge = false;
        let n = if sd < 0.0 { pl.fwd } else { pl.back };
        for k in 1..n {
            let off = sd * (pl.gap * 0.5 + k as f32 * pl.lane_w);
            // the solid stretch is before the junction each direction drives into
            if sd > 0.0 && j0 {
                let to = (s0 + 30.0).min(s1);
                line(o, w, off, s0, to, 0.12, 0.0, 0.0, tile::WHITE, 0.0);
                line(o, w, off, to, s1, 0.12, l1, l2, tile::WHITE, f32::MAX);
            } else {
                line(o, w, off, s0, s1, 0.12, l1, l2, tile::WHITE, if sd < 0.0 && j1 { s1 - 30.0 } else { f32::MAX });
            }
        }
    }
}

/// Distance from the start (or the end) of road `i` back to where its whole width is clear of
/// the marked roads crossing it, plus 1.5 m (0 when nothing crosses there; at most 60 m); to the
/// stop line where a pedestrian crossing lies across this end.
pub(crate) fn mouth(cross: Option<&Crossings>, w: &Walk, i: usize, half: f32, at_end: bool) -> f32 {
    let len = w.len();
    if let Some(c) = cross {
        let mut best: Option<f32> = None;
        for q in c.street.crosswalks.chunks_exact(5) {
            let (s, o, t) = w.project([q[0], q[1]]);
            let out = q[2].sin() * t[0] + q[2].cos() * t[1];
            let d = if at_end { len - s } else { s };
            if o.abs() < half * 0.7 && s > 0.0 && s < len && d < 45.0 && if at_end { out < -0.8 } else { out > 0.8 } && best.map_or(true, |b| d > b) {
                best = Some(d);
            }
        }
        if let Some(d) = best {
            return d + 3.3;
        }
    }
    mouth_at(cross, w, i, half, if at_end { len } else { 0.0 }, !at_end)
}

/// `mouth` from a vertex `s0` along the road, forwards (`ahead`) or back, by the roads alone.
fn mouth_at(cross: Option<&Crossings>, w: &Walk, i: usize, half: f32, s0: f32, ahead: bool) -> f32 {
    let Some(c) = cross else { return 0.0 };
    let len = if ahead { w.len() - s0 } else { s0 };
    let mut d = 0.0f32;
    let mut last = None;
    let mut clear = 0.0f32;
    // (a dual carriageway crosses twice with its median between: a clear run of 8 m ends it)
    while d < len.min(60.0) {
        let s = if ahead { s0 + d } else { s0 - d };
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

/// The arrow of lane `k` of `n`, counted from the centre (leftmost), given the turns there are
/// (`Net::exits`): left turns from the leftmost lane, right turns from the kerb lane shared with the
/// way ahead, straight on between; at the foot of a T the lanes part left and right.
fn arrow(k: usize, n: usize, art: bool, turns: u8) -> f32 {
    let has = |t: u8| turns & t != 0;
    let (s, l, r) = (has(STRAIGHT), has(LEFT_TURN), has(RIGHT_TURN));
    if n == 1 {
        return match (s, l, r) {
            (true, true, _) if art => tile::AHEAD_LEFT,
            (true, false, true) if art => tile::AHEAD_RIGHT,
            (true, ..) => tile::AHEAD,
            (false, true, true) => tile::LEFT_RIGHT,
            (false, true, false) => tile::LEFT,
            (false, false, true) => tile::RIGHT,
            _ => tile::AHEAD,
        };
    }
    if !s {
        return match (l, r) {
            (true, true) if k * 2 < n => tile::LEFT,
            (true, true) => tile::RIGHT,
            (true, false) => tile::LEFT,
            (false, true) => tile::RIGHT,
            _ => tile::AHEAD,
        };
    }
    if k == 0 && l {
        // (two lanes on a side street: the left one goes ahead as well)
        if art || n >= 3 { tile::LEFT } else { tile::AHEAD_LEFT }
    } else if k == n - 1 && r {
        tile::AHEAD_RIGHT
    } else {
        tile::AHEAD
    }
}

/// A lane dropped or added where this road meets the next (or the one before it) at a plain joint:
/// the outer lane line turns into a 30 m taper to the edge line.
fn taper(m: &MapData, j: &Joints, i: usize, w: &Walk, pl: Plan, breaks: &[Cut], o: &mut Out) {
    let r = &m.roads[i];
    if r.kind & ONEWAY == 0 {
        return;
    }
    for ending in [true, false] {
        let at = if ending { r.pts[r.pts.len() - 1] } else { r.pts[0] };
        if j.degree(at) != 2 {
            continue;
        }
        let Some(other) = j.ends.get(&key(at)).and_then(|l| l.iter().find(|&&(o2, start)| o2 as usize != i && start == ending)) else { continue };
        let ox = other.0 as usize;
        if !marked(m.roads[ox].kind) || m.roads[ox].kind & ONEWAY == 0 || plan(m, ox).fwd >= pl.fwd {
            continue;
        }
        // this road is wider: its rightmost lane ends over the last 30 m, or opens over the first
        let len = w.len();
        let run = len.min(30.0);
        let from = r.width * 0.5 - pl.margin - (pl.fwd - 1) as f32 * pl.lane_w;
        let to = -(r.width * 0.5 - 0.25);
        let steps = (run / 3.0).ceil().max(1.0) as usize;
        let lean = (to - from) / run.max(1.0) * if ending { 1.0 } else { -1.0 };
        for k in 0..steps {
            let u = (k as f32 + 0.5) / steps as f32;
            let s = if ending { len - run + run * u } else { run * (1.0 - u) };
            if breaks.iter().any(|c| s > c.a - 1.5 && s < c.b + 1.5) {
                continue; // (a crossing or a junction)
            }
            let (p, t, y) = w.off(s, from + (to - from) * u);
            let d = [t[0] + t[1] * lean, t[1] - t[0] * lean];
            o.put(p, y, d, 0.15, run / steps as f32 + 0.1, tile::WHITE);
        }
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

/// Turns open at a junction (`Net::exits`).
pub const STRAIGHT: u8 = 1;
pub const LEFT_TURN: u8 = 2;
pub const RIGHT_TURN: u8 = 4;

/// Where the carriageways share a vertex: which roads pass or end there, and what can be driven
/// from there. Built for a streaming cell's roads (`ids`) or for the whole map.
#[derive(Default)]
pub struct Net {
    at: FastMap<(i32, i32), Vec<(u32, u32)>>,
}

impl Net {
    pub fn new(m: &MapData, ids: Option<&[u32]>) -> Net {
        let mut at: FastMap<(i32, i32), Vec<(u32, u32)>> = FastMap::default();
        let mut file = |i: u32| {
            let r = &m.roads[i as usize];
            // (median bus lanes overlay the street: no junction of their own)
            if !car(r.kind) || r.kind & !ONEWAY == road::BUS || r.pts.len() < 2 {
                return;
            }
            for (k, p) in r.pts.iter().enumerate() {
                at.entry(key(*p)).or_default().push((i, k as u32));
            }
        };
        match ids {
            Some(l) => l.iter().for_each(|&i| file(i)),
            None => (0..m.roads.len() as u32).for_each(&mut file),
        }
        Net { at }
    }

    /// (road, vertex) of every carriageway through `p`.
    pub fn at(&self, p: P2) -> &[(u32, u32)] {
        self.at.get(&key(p)).map_or(&[], |v| v.as_slice())
    }

    /// Arms of marked roads leaving vertex `p`.
    pub fn marked_arms(&self, m: &MapData, p: P2) -> usize {
        self.at(p)
            .iter()
            .filter(|q| marked(m.roads[q.0 as usize].kind))
            .map(|&(i, k)| if k == 0 || k as usize + 1 == m.roads[i as usize].pts.len() { 1 } else { 2 })
            .sum()
    }

    /// The turns open to traffic arriving at vertex `v` along road `from` heading `t`: each way
    /// out is followed through the knot of short ways a wide junction is drawn as (branching
    /// within 34 m), one-way streets only their own way, and judged by its heading 50 m on.
    /// Driveways do not count.
    pub fn exits(&self, m: &MapData, v: P2, from: u32, t: P2) -> u8 {
        let mut out = 0u8;
        let mut seen: Vec<(u32, u32, bool)> = Vec::new();
        // (road, vertex, forward, distance so far, turned so far)
        let mut stack: Vec<(u32, u32, bool, f32, f32, P2)> = Vec::new();
        let push = |stack: &mut Vec<(u32, u32, bool, f32, f32, P2)>, p: P2, back: Option<(u32, bool)>, d: f32, a: f32, h: P2, only_ahead: bool| {
            for &(i, k) in self.at(p) {
                let r = &m.roads[i as usize];
                if r.kind & !ONEWAY == road::SERVICE {
                    continue;
                }
                for fwd in [true, false] {
                    if (!fwd && r.kind & ONEWAY != 0) || back == Some((i, !fwd)) {
                        continue;
                    }
                    let n = if fwd { k as usize + 1 } else { (k as usize).wrapping_sub(1) };
                    if n >= r.pts.len() {
                        continue;
                    }
                    let q = r.pts[n];
                    let l = dist2(p, q).sqrt().max(1e-4);
                    let u = [(q[0] - p[0]) / l, (q[1] - p[1]) / l];
                    // + to the driver's right (x east, z south)
                    let da = (h[0] * u[1] - h[1] * u[0]).atan2(h[0] * u[0] + h[1] * u[1]);
                    // (no doubling back, nor a spiral)
                    if da.abs() > 2.5 || (a + da).abs() > 2.7 || (only_ahead && da.abs() > 0.6) {
                        continue;
                    }
                    stack.push((i, k, fwd, d, a + da, u));
                }
            }
        };
        let arrive = self.at(v).iter().find(|q| q.0 == from).map(|q| {
            // the approach drove point order when the segment behind the vertex runs along `t`
            let r = &m.roads[from as usize].pts;
            let k = q.1 as usize;
            let along = |a: P2, b: P2| (b[0] - a[0]) * t[0] + (b[1] - a[1]) * t[1];
            (from, if k > 0 && k + 1 < r.len() { along(r[k - 1], r[k + 1]) > 0.0 } else if k > 0 { true } else { false })
        });
        push(&mut stack, v, arrive, 0.0, 0.0, t, false);
        while let Some((i, k, fwd, d, a, u)) = stack.pop() {
            if seen.contains(&(i, k, fwd)) || seen.len() > 200 {
                continue;
            }
            seen.push((i, k, fwd));
            let r = &m.roads[i as usize];
            let n = if fwd { k as usize + 1 } else { k as usize - 1 };
            let (p, q) = (r.pts[k as usize], r.pts[n]);
            let d1 = d + dist2(p, q).sqrt();
            let end = d1 >= 50.0 || (self.at(q).len() < 2 && (n == 0 || n + 1 == r.pts.len()));
            if end {
                let deg = a.to_degrees();
                out |= if deg.abs() < 38.0 { STRAIGHT } else if deg.abs() > 150.0 { 0 } else if deg < 0.0 { LEFT_TURN } else { RIGHT_TURN };
                continue;
            }
            push(&mut stack, q, Some((i, fwd)), d1, a, u, d1 > 34.0);
        }
        out
    }

    /// The marked junction (three marked arms or more) ahead of `p`, driving road `i` along `t`,
    /// within `reach` metres: the turns open there and the vertex. Plain joints are driven through.
    pub fn exits_ahead(&self, m: &MapData, i: u32, p: P2, t: P2, reach: f32) -> Option<(u8, P2)> {
        let pts = &m.roads[i as usize].pts;
        let near = (0..pts.len() - 1).min_by(|&a, &b| {
            let d = |k: usize| dist2(closest_on_segment(p, pts[k], pts[k + 1]).0, p);
            d(a).total_cmp(&d(b))
        })?;
        let (a, b) = (pts[near], pts[near + 1]);
        let mut fwd = (b[0] - a[0]) * t[0] + (b[1] - a[1]) * t[1] > 0.0;
        let (mut i, mut k, mut from, mut d) = (i, if fwd { near + 1 } else { near }, p, 0.0f32);
        for _ in 0..200 {
            let pts = &m.roads[i as usize].pts;
            let v = pts[k];
            let l = dist2(from, v).sqrt();
            d += l;
            if d > reach {
                return None;
            }
            if self.marked_arms(m, v) >= 3 {
                let b = pts[if fwd { k - 1 } else { k + 1 }];
                let bl = dist2(b, v).sqrt().max(1e-4);
                return Some((self.exits(m, v, i, [(v[0] - b[0]) / bl, (v[1] - b[1]) / bl]), v));
            }
            from = v;
            if if fwd { k + 1 < pts.len() } else { k > 0 } {
                k = if fwd { k + 1 } else { k - 1 };
                continue;
            }
            let &(o, ok) = self.at(v).iter().find(|q| q.0 != i && marked(m.roads[q.0 as usize].kind))?;
            fwd = ok == 0;
            if !fwd && m.roads[o as usize].kind & ONEWAY != 0 {
                return None;
            }
            i = o;
            k = if fwd { 1 } else { ok as usize - 1 };
        }
        None
    }
}

/// A roundabout: one-way pieces closing a round loop.
#[derive(Clone, Debug)]
pub struct Roundabout {
    pub c: P2,
    /// Radius of the carriageway's centre line (mean), the least one, its half width.
    pub r: f32,
    pub r_min: f32,
    pub half: f32,
    pub roads: Vec<u32>,
}

/// The roundabouts of the map: one-way ways (one closed way, or up to twelve end to end) that
/// turn once round, always to the left, in small steps, at about one distance from the middle.
pub fn roundabouts(m: &MapData) -> Vec<Roundabout> {
    let mut starts: FastMap<(i32, i32), Vec<u32>> = FastMap::default();
    let one = |i: usize| {
        let r = &m.roads[i];
        car(r.kind) && r.kind & ONEWAY != 0 && !matches!(r.kind & !ONEWAY, road::BUS) && r.pts.len() >= 2
    };
    for i in 0..m.roads.len() {
        if one(i) {
            starts.entry(key(m.roads[i].pts[0])).or_default().push(i as u32);
        }
    }
    let turn = |a: P2, b: P2, c: P2| {
        let (u, w) = ([b[0] - a[0], b[1] - a[1]], [c[0] - b[0], c[1] - b[1]]);
        (u[0] * w[1] - u[1] * w[0]).atan2(u[0] * w[0] + u[1] * w[1])
    };
    let mut out: Vec<Roundabout> = Vec::new();
    let mut used = vec![false; m.roads.len()];
    for s in 0..m.roads.len() {
        if used[s] || !one(s) {
            continue;
        }
        let mut ring: Vec<P2> = m.roads[s].pts.clone();
        let mut roads = vec![s as u32];
        let mut len = 0.0f32;
        let ok = loop {
            len = ring.windows(2).map(|w| dist2(w[0], w[1]).sqrt()).sum::<f32>().max(len);
            if len > 300.0 || roads.len() > 12 {
                break false;
            }
            let n = ring.len();
            if key(ring[0]) == key(ring[n - 1]) {
                break true;
            }
            // the way on that bears left the most gently
            let (a, b) = (ring[n - 2], ring[n - 1]);
            let next = starts.get(&key(b)).into_iter().flatten().copied().filter(|q| !roads.contains(q)).map(|q| (turn(a, b, m.roads[q as usize].pts[1]), q)).filter(|q| q.0 < 0.2 && q.0 > -1.2).min_by(|x, y| x.0.total_cmp(&y.0));
            let Some((_, q)) = next else { break false };
            ring.extend_from_slice(&m.roads[q as usize].pts[1..]);
            roads.push(q);
        };
        if !ok || ring.len() < 6 {
            continue;
        }
        let n = ring.len() - 1;
        let mut c = [0.0f32; 2];
        let mut all = 0.0f32;
        for w in ring.windows(2) {
            let l = dist2(w[0], w[1]).sqrt();
            c = [c[0] + (w[0][0] + w[1][0]) * 0.5 * l, c[1] + (w[0][1] + w[1][1]) * 0.5 * l];
            all += l;
        }
        c = [c[0] / all, c[1] / all];
        let mut sum = 0.0f32;
        let mut worst = 0.0f32;
        for k in 0..n {
            let t = turn(ring[(k + n - 1) % n], ring[k], ring[k + 1]);
            sum += t;
            worst = worst.max(t.abs());
        }
        let d: Vec<f32> = ring.iter().map(|p| dist2(*p, c).sqrt()).collect();
        let (lo, hi) = d.iter().fold((f32::MAX, 0.0f32), |a, &b| (a.0.min(b), a.1.max(b)));
        if (sum + std::f32::consts::TAU).abs() > 0.6 || worst > 1.15 || lo < hi * 0.55 || hi > 45.0 {
            continue;
        }
        let half = roads.iter().map(|&q| m.roads[q as usize].width * 0.5).fold(0.0, f32::max);
        // the least distance of the ring itself (its chords come nearer than its corners)
        let r_min = ring.windows(2).map(|w| dist2(closest_on_segment(c, w[0], w[1]).0, c).sqrt()).fold(f32::MAX, f32::min);
        for &q in &roads {
            used[q as usize] = true;
        }
        out.push(Roundabout { c, r: all / std::f32::consts::TAU, r_min, half, roads });
    }
    out
}

/// The islands in the middle of the roundabouts: outlines of 32 corners, the carriageways'
/// inner edges kept clear all round. None where another road runs through the middle, where the
/// ring is off the ground, or where less than 0.8 m would be left.
pub fn islands(m: &MapData) -> Vec<Vec<P2>> {
    const N: usize = 32;
    roundabouts(m)
        .iter()
        .filter(|q| q.roads.iter().all(|&i| m.road_lift(i as usize, m.roads[i as usize].pts[0]).abs() < 0.3))
        .filter_map(|q| {
            let far = q.r + 40.0;
            let segs: Vec<(P2, P2, f32)> = m
                .roads
                .iter()
                .enumerate()
                .filter(|(_, r)| car(r.kind))
                .flat_map(|(i, r)| r.pts.windows(2).map(move |s| (i, s[0], s[1], r.width * 0.5)))
                .filter(|s| (s.1[0].min(s.2[0]) - q.c[0]) < far && (s.1[0].max(s.2[0]) - q.c[0]) > -far && (s.1[1].min(s.2[1]) - q.c[1]) < far && (s.1[1].max(s.2[1]) - q.c[1]) > -far)
                .filter(|s| m.road_lift(s.0, s.1).abs() < 0.3)
                .map(|s| (s.1, s.2, s.3))
                .collect();
            let clear = |p: P2| segs.iter().all(|s| dist2(closest_on_segment(p, s.0, s.1).0, p) > s.2 * s.2);
            let mut out = Vec::with_capacity(N);
            for k in 0..N {
                let (sn, cs) = (k as f32 / N as f32 * std::f32::consts::TAU).sin_cos();
                let mut d = 0.0f32;
                while d < q.r + 20.0 && clear([q.c[0] + cs * (d + 0.1), q.c[1] + sn * (d + 0.1)]) {
                    d += 0.1;
                }
                if d < 0.8 {
                    return None;
                }
                out.push([q.c[0] + cs * d, q.c[1] + sn * d]);
            }
            Some(out)
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::data::Road;

    #[test]
    fn a_ring_of_one_way_pieces_is_a_roundabout_with_an_island() {
        let mut m = MapData::default();
        // to the left round (100, 100), 12 m to the middle of a 6 m carriageway
        let at = |k: usize| {
            let (s, c) = (-(k as f32) / 16.0 * std::f32::consts::TAU).sin_cos();
            [100.0 + 12.0 * c, 100.0 + 12.0 * s]
        };
        for h in 0..2 {
            m.roads.push(Road { pts: (h * 8..=h * 8 + 8).map(at).collect(), kind: road::TERTIARY | ONEWAY, width: 6.0, name: 0 });
        }
        m.roads.push(Road { pts: vec![at(0), [200.0, 100.0]], kind: road::TERTIARY, width: 6.0, name: 0 });
        let i = islands(&m);
        assert_eq!(i.len(), 1);
        assert!(i[0].iter().all(|p| (7.8..=9.05).contains(&dist2(*p, [100.0, 100.0]).sqrt())), "{:?}", i[0]);
        // a road straight through the middle leaves none
        m.roads.push(Road { pts: vec![[0.0, 100.0], [100.0, 100.0], [100.0, 0.0]], kind: road::TERTIARY, width: 6.0, name: 0 });
        assert!(islands(&m).is_empty());
    }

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
        let v = cell(&m, &ix, &j, (&[], &[], &[]), (0, 0));
        let n = v.len() / STRIDE;
        assert!(n > 50, "{n} decals");
        let tiles: Vec<f32> = v.chunks(STRIDE).map(|d| d[6]).collect();
        // the foot of a T: left and right only
        assert!(!tiles.contains(&tile::AHEAD) && !tiles.contains(&tile::AHEAD_RIGHT), "an arrow into the houses");
        for t in [tile::LEFT, tile::YELLOW, tile::RIGHT] {
            assert!(tiles.contains(&t), "no tile {t}: {:?}", v.chunks(STRIDE).filter(|d| d[6] > 1.5).collect::<Vec<_>>());
        }
        // a stop line across the three forward lanes, stop_back from the junction
        let stop = v.chunks(STRIDE).find(|d| (d[4] - 0.45).abs() < 1e-3 && d[2] > 150.0).expect("stop line");
        assert!((stop[2] - (200.0 - stop_back(21.0))).abs() < 0.6 && (stop[5] - 3.0 * p.lane_w).abs() < 0.01);
        // with a street going on past signals and a crossing: left, ahead, ahead or right; the
        // signals' own stop line is the only one, and nothing is painted from it to the junction
        m.roads.push(Road { pts: vec![[200.0, 200.0], [200.0, 400.0]], kind: road::PRIMARY, width: 21.0, name: 0 });
        let (ix, j) = (CellIndex::new(&m), joints(&m));
        let (cz, sz) = (200.0 - 15.0, 200.0 - 18.3);
        let v = cell(&m, &ix, &j, (&[200.0, cz, std::f32::consts::PI, 21.0, 3.6], &[195.0, sz, std::f32::consts::PI, 10.0], &[200.0, 200.0, 10.5, 0.0]), (0, 0));
        let north: Vec<&[f32]> = v.chunks(STRIDE).filter(|d| (d[0] - 200.0).abs() < 10.5 && d[2] < 200.0).collect();
        for t in [tile::LEFT, tile::AHEAD, tile::AHEAD_RIGHT] {
            assert!(north.iter().any(|d| d[6] == t), "no tile {t}");
        }
        assert!(north.iter().all(|d| d[2] < sz + 0.1 && d[4] < 0.4 || d[4] > 0.9), "{north:?}");
    }
}
