//! Stations as they really are: halls, passages and platforms with their own outline, stairs with
//! their landings and bends, exits, gates, lifts, rooms and columns, read from a plan
//! (web/public/data/stations/<key>.json) in place of the generator's boxes (subway.rs).
//!
//! A plan's floors become `Space`s whose rectangle is only their bounds and whose `outline` is the
//! shape: every rule of the underground (floor, walls, wells, grids, levels, rays) goes by
//! `Space::contains` and the outline's edges. A station with a plan loses the boxes, stairs,
//! passages and exits the generator gave it; every other keeps them as they were.
use crate::data::{Entrance, MapData};
use crate::geom::{closest_on_segment, dist2, P2};
use crate::station_links::{Belt, SpaceTag, USE_BOX, USE_EXIT, USE_TRANSFER};
use crate::subway::*;
use std::sync::Arc;

/// Form of the spaces of a planned station (SpaceTag::form): the client draws them from
/// `shape`, not from their rectangles.
pub const FORM_PLAN: u8 = 9;

// ------------------------------------------------------------------ outlines

/// A shape on the plan: inside its outer rings (two for the pair of side platforms) and outside
/// every cut (holes, rooms, lift shafts; they may overlap each other and the edge).
#[derive(Clone, Debug, Default)]
pub struct Outline {
    pub outer: Vec<Vec<P2>>,
    pub cuts: Vec<Vec<P2>>,
    /// Every edge, going along with the inside on the left, and the way out across it.
    pub edges: Vec<(P2, P2, P2)>,
    /// A sloping floor: its height runs from the first point's to the second's along the line
    /// between them and stays level beyond.
    pub grade: Option<[[f32; 3]; 2]>,
}

/// The height of a graded floor at p.
pub fn graded(g: &[[f32; 3]; 2], p: P2) -> f32 {
    let (a, b) = (g[0], g[1]);
    let d = [b[0] - a[0], b[1] - a[1]];
    let t = ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]) / (d[0] * d[0] + d[1] * d[1]).max(1e-6);
    a[2] + (b[2] - a[2]) * t.clamp(0.0, 1.0)
}

/// p is inside ring r.
pub fn in_ring(r: &[P2], p: P2) -> bool {
    let mut c = false;
    let mut j = r.len() - 1;
    for i in 0..r.len() {
        let (a, b) = (r[i], r[j]);
        if (a[1] > p[1]) != (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0] {
            c = !c;
        }
        j = i;
    }
    c
}

/// r going round with its own inside on the left (x east, z south) or on the right.
fn turned(mut r: Vec<P2>, left: bool) -> Vec<P2> {
    let n = r.len();
    let o = r[0];
    let area: f32 = (0..n).map(|i| (r[i][0] - o[0]) * (r[(i + 1) % n][1] - o[1]) - (r[(i + 1) % n][0] - o[0]) * (r[i][1] - o[1])).sum();
    if (area < 0.0) != left {
        r.reverse();
    }
    r
}

impl Outline {
    pub fn new(outer: Vec<Vec<P2>>, cuts: Vec<Vec<P2>>) -> Outline {
        let fix = |v: Vec<Vec<P2>>, left: bool| -> Vec<Vec<P2>> { v.into_iter().filter(|r| r.len() >= 3).map(|r| turned(r, left)).collect() };
        let (outer, cuts) = (fix(outer, true), fix(cuts, false));
        let mut edges = Vec::new();
        for r in outer.iter().chain(&cuts) {
            for i in 0..r.len() {
                let (a, b) = (r[i], r[(i + 1) % r.len()]);
                let l = dist2(a, b).sqrt();
                if l > 1e-4 {
                    edges.push((a, b, [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]));
                }
            }
        }
        Outline { outer, cuts, edges, grade: None }
    }

    pub fn inside(&self, p: P2) -> bool {
        self.outer.iter().any(|r| in_ring(r, p)) && !self.cuts.iter().any(|r| in_ring(r, p))
    }

    /// p lies in the shape, or within `margin` of it (negative: at least so far in from its edge).
    pub fn contains(&self, p: P2, margin: f32) -> bool {
        let c = self.inside(p);
        if margin == 0.0 || c == (margin > 0.0) {
            return c;
        }
        let near = self.edges.iter().any(|(a, b, _)| dist2(p, closest_on_segment(p, *a, *b).0) < margin * margin);
        near == (margin > 0.0)
    }
}

/// A flat space of this shape: its rectangle along `yaw` is the shape's bounds.
fn sheet(o: Arc<Outline>, yaw: f32, y: f32, clear: f32, kind: u8, level: u8) -> Space {
    let f = frame([0.0, 0.0], yaw);
    let (mut lo, mut hi) = ([f32::MAX; 2], [f32::MIN; 2]);
    for p in o.outer.iter().flatten() {
        let l = f.local(*p);
        for k in 0..2 {
            lo[k] = lo[k].min(l[k]);
            hi[k] = hi[k].max(l[k]);
        }
    }
    // (a sloping floor's heights are its outline's; these are their range)
    let (y0, y1) = o.grade.map_or((y, y), |g| (g[0][2].min(g[1][2]), g[0][2].max(g[1][2])));
    Space { c: f.world([(lo[0] + hi[0]) * 0.5, (lo[1] + hi[1]) * 0.5]), yaw, hx: (hi[0] - lo[0]) * 0.5, hz: (hi[1] - lo[1]) * 0.5, y0, y1, clear, kind, level, open_start: false, outline: Some(o) }
}

// ------------------------------------------------------------------ reading a plan

/// Just enough JSON for the plans.
#[derive(Clone, Debug)]
pub enum J {
    Null,
    Bool(bool),
    Num(f64),
    Str(String),
    Arr(Vec<J>),
    Obj(Vec<(String, J)>),
}

struct Reader<'a> {
    s: &'a [u8],
    i: usize,
}

impl Reader<'_> {
    fn ws(&mut self) {
        while self.i < self.s.len() && self.s[self.i].is_ascii_whitespace() {
            self.i += 1;
        }
    }
    fn err<T>(&self, what: &str) -> Result<T, String> {
        Err(format!("{what} at byte {}", self.i))
    }
    fn eat(&mut self, c: u8) -> bool {
        self.ws();
        let ok = self.s.get(self.i) == Some(&c);
        self.i += ok as usize;
        ok
    }
    fn word(&mut self, w: &str, v: J) -> Result<J, String> {
        if self.s[self.i..].starts_with(w.as_bytes()) {
            self.i += w.len();
            return Ok(v);
        }
        self.err("unknown word")
    }
    fn string(&mut self) -> Result<String, String> {
        if !self.eat(b'"') {
            return self.err("a string expected");
        }
        let mut o = Vec::new();
        loop {
            let Some(&c) = self.s.get(self.i) else { return self.err("string without an end") };
            self.i += 1;
            match c {
                b'"' => break,
                b'\\' => {
                    let Some(&e) = self.s.get(self.i) else { return self.err("string without an end") };
                    self.i += 1;
                    match e {
                        b'n' => o.push(b'\n'),
                        b't' => o.push(b'\t'),
                        b'u' => {
                            let h = self.s.get(self.i..self.i + 4).and_then(|h| std::str::from_utf8(h).ok()).and_then(|h| u32::from_str_radix(h, 16).ok());
                            let Some(h) = h else { return self.err("bad \\u") };
                            self.i += 4;
                            let ch = char::from_u32(h).unwrap_or('?');
                            o.extend_from_slice(ch.encode_utf8(&mut [0; 4]).as_bytes());
                        }
                        e => o.push(e),
                    }
                }
                c => o.push(c),
            }
        }
        String::from_utf8(o).map_err(|_| "not UTF-8".to_string())
    }
    fn value(&mut self) -> Result<J, String> {
        self.ws();
        match self.s.get(self.i) {
            Some(b'{') => {
                self.i += 1;
                let mut v = Vec::new();
                if self.eat(b'}') {
                    return Ok(J::Obj(v));
                }
                loop {
                    self.ws();
                    let k = self.string()?;
                    if !self.eat(b':') {
                        return self.err("':' expected");
                    }
                    v.push((k, self.value()?));
                    if self.eat(b'}') {
                        return Ok(J::Obj(v));
                    }
                    if !self.eat(b',') {
                        return self.err("',' expected");
                    }
                }
            }
            Some(b'[') => {
                self.i += 1;
                let mut v = Vec::new();
                if self.eat(b']') {
                    return Ok(J::Arr(v));
                }
                loop {
                    v.push(self.value()?);
                    if self.eat(b']') {
                        return Ok(J::Arr(v));
                    }
                    if !self.eat(b',') {
                        return self.err("',' expected");
                    }
                }
            }
            Some(b'"') => self.string().map(J::Str),
            Some(b't') => self.word("true", J::Bool(true)),
            Some(b'f') => self.word("false", J::Bool(false)),
            Some(b'n') => self.word("null", J::Null),
            Some(_) => {
                let a = self.i;
                while self.i < self.s.len() && matches!(self.s[self.i], b'0'..=b'9' | b'-' | b'+' | b'.' | b'e' | b'E') {
                    self.i += 1;
                }
                match std::str::from_utf8(&self.s[a..self.i]).ok().and_then(|t| t.parse().ok()) {
                    Some(n) => Ok(J::Num(n)),
                    None => self.err("a value expected"),
                }
            }
            None => self.err("text ends"),
        }
    }
}

impl J {
    pub fn parse(s: &str) -> Result<J, String> {
        let mut r = Reader { s: s.as_bytes(), i: 0 };
        let v = r.value()?;
        r.ws();
        if r.i < s.len() { r.err("more after the end") } else { Ok(v) }
    }
    pub(crate) fn get(&self, k: &str) -> &J {
        match self {
            J::Obj(v) => v.iter().find(|(n, _)| n == k).map_or(&J::Null, |x| &x.1),
            _ => &J::Null,
        }
    }
    pub(crate) fn list(&self, k: &str) -> &[J] {
        match self.get(k) {
            J::Arr(v) => v,
            _ => &[],
        }
    }
    fn num(&self) -> Option<f32> {
        match self {
            J::Num(n) => Some(*n as f32),
            _ => None,
        }
    }
    pub(crate) fn f(&self, k: &str, or: f32) -> f32 {
        self.get(k).num().unwrap_or(or)
    }
    fn text(&self, k: &str) -> &str {
        match self.get(k) {
            J::Str(s) => s,
            _ => "",
        }
    }
    pub(crate) fn point<const N: usize>(&self) -> Option<[f32; N]> {
        let J::Arr(v) = self else { return None };
        let mut o = [0.0; N];
        for (k, x) in o.iter_mut().enumerate() {
            *x = v.get(k)?.num()?;
        }
        Some(o)
    }
    pub(crate) fn points<const N: usize>(&self) -> Result<Vec<[f32; N]>, String> {
        match self {
            J::Arr(v) => v.iter().map(|p| p.point().ok_or(format!("a point of {N} numbers expected"))).collect(),
            _ => Ok(Vec::new()),
        }
    }
    fn rings(&self, k: &str) -> Result<Vec<Vec<P2>>, String> {
        self.list(k).iter().map(|r| r.points()).collect()
    }
}

#[derive(Clone, Copy, Debug, PartialEq)]
pub enum FloorRole {
    Hall,
    Platform,
    Passage,
    Mid,
}

#[derive(Clone, Debug)]
pub struct Floor {
    pub id: String,
    pub line: u8,
    pub role: FloorRole,
    pub y: f32,
    pub clear: f32,
    pub outline: Vec<P2>,
    pub holes: Vec<Vec<P2>>,
    pub paid: Vec<Vec<P2>>,
    /// Stretches of the outline that are a balustrade one sees over.
    pub rail: Vec<Vec<P2>>,
    pub grade: Option<[[f32; 3]; 2]>,
    /// Ceiling: 0 flat, 1 vault, 2 gable, 3 well, and how much higher its middle is.
    pub ceil: (u8, f32),
    /// In the open: no ceiling, no walls (crate::station_surface).
    pub open: bool,
}

/// What a stair is across: its parts side by side, from the left going up.
#[derive(Clone, Debug, Default)]
pub struct Form {
    /// 0 stair, +1 escalator up, -1 escalator down.
    pub parts: Vec<i8>,
    pub walkway: bool,
    pub ramp: bool,
}

impl Form {
    fn read(s: &str) -> Form {
        let mut f = Form::default();
        for p in s.split('+') {
            match p.trim() {
                "up" => f.parts.push(1),
                "down" => f.parts.push(-1),
                "walk" => f.walkway = true,
                "ramp" => f.ramp = true,
                _ => f.parts.push(0),
            }
        }
        f
    }

    /// Whether there are steps in it (not only escalators or a ramp).
    pub fn has_stair(&self) -> bool {
        !self.ramp && (self.parts.is_empty() || self.parts.contains(&0))
    }

    /// Where each part lies across a flight w wide, + to the right going up: from, to, part.
    fn across(&self, w: f32) -> Vec<(f32, f32, i8)> {
        let rides = self.parts.iter().filter(|p| **p != 0).count() as f32;
        let stairs = self.parts.len() as f32 - rides;
        let (rw, sw) = if rides == 0.0 {
            (0.0, w / stairs.max(1.0))
        } else if stairs == 0.0 {
            (w / rides, 0.0)
        } else {
            let rw = RIDE_W.min((w - 0.9 * stairs).max(0.8) / rides);
            (rw, (w - rw * rides) / stairs)
        };
        let mut at = -w * 0.5;
        self.parts
            .iter()
            .map(|p| {
                let a = at;
                at += if *p == 0 { sw } else { rw };
                (a, at, *p)
            })
            .collect()
    }
}

impl Floor {
    pub fn y_at(&self, p: P2) -> f32 {
        self.grade.as_ref().map_or(self.y, |g| graded(g, p))
    }
}

#[derive(Clone, Debug)]
pub struct Stair {
    pub from: String,
    pub to: String,
    /// Bottom first: x, z, y.
    pub path: Vec<[f32; 3]>,
    pub w: f32,
    pub form: Form,
}

#[derive(Clone, Debug)]
pub struct Exit {
    /// "1-2": 1 and 2.
    pub no: (u8, u8),
    pub osm: f32,
    pub floor: String,
    pub path: Vec<[f32; 3]>,
    pub w: f32,
    pub form: Form,
    /// It opens on a road off the ground (the deck beside the hall, the pavement of an underpass)
    /// at the height its path ends at, not on the street.
    pub road: bool,
}

impl Exit {
    /// The open end of one that opens on a road off the ground: middle, way out, half width, height.
    pub fn door(&self) -> Option<(P2, P2, f32, f32)> {
        let n = self.path.len();
        let (t, i) = (self.path[n - 1], self.path[n - 2]);
        let l = (t[0] - i[0]).hypot(t[1] - i[1]).max(1e-3);
        self.road.then(|| ([t[0], t[1]], [(t[0] - i[0]) / l, (t[1] - i[1]) / l], self.w * 0.5, t[2]))
    }
}

/// Where a planned exit opens on a road off the ground: the middle of its open end, the way out,
/// half its width, its height, its last space and the exit's place in `exit_paths`.
#[derive(Clone, Copy, Debug)]
pub struct RoadDoor {
    pub at: P2,
    pub out: P2,
    pub half: f32,
    pub y: f32,
    pub space: usize,
    pub exit: usize,
}

#[derive(Clone, Debug)]
pub struct Gate {
    pub floor: String,
    pub line: u8,
    pub a: P2,
    pub b: P2,
    pub lanes: usize,
    pub into: P2,
    pub transfer: bool,
}

#[derive(Clone, Debug)]
pub struct Lift {
    pub at: P2,
    pub yaw: f32,
    pub floors: Vec<String>,
}

#[derive(Clone, Debug)]
pub struct RoomBlock {
    pub floor: String,
    /// 0 other, 1 toilet, 2 office, 3 shop, 4 machine.
    pub kind: u8,
    pub poly: Vec<P2>,
    pub door: P2,
}

#[derive(Clone, Debug)]
pub struct Column {
    pub floor: String,
    pub at: P2,
    pub square: bool,
    pub size: f32,
}

#[derive(Clone, Debug)]
pub struct Plat {
    pub line: u8,
    pub side: bool,
    pub floors: Vec<String>,
    /// The middle between the tracks (sides) or of the island, running roughly east.
    pub axis: Vec<P2>,
    pub edge: f32,
}

impl Plat {
    pub fn len(&self) -> f32 {
        self.axis.windows(2).map(|w| dist2(w[0], w[1]).sqrt()).sum()
    }

    /// The point z metres along the axis from its middle, and the way it runs there.
    pub fn at(&self, z: f32) -> (P2, f32) {
        let mut t = z + self.len() * 0.5;
        let n = self.axis.len();
        for i in 0..n - 1 {
            let (a, b) = (self.axis[i], self.axis[i + 1]);
            let l = dist2(a, b).sqrt().max(1e-6);
            if t <= l || i == n - 2 {
                let d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
                return ([a[0] + d[0] * t, a[1] + d[1] * t], d[0].atan2(d[1]));
            }
            t -= l;
        }
        unreachable!()
    }

    /// p by the axis: + right of it as the station's frame has it (local x), and along it from
    /// its middle.
    pub fn local(&self, p: P2) -> [f32; 2] {
        let mut best = (f32::MAX, [0.0, 0.0]);
        let mut s = -self.len() * 0.5;
        let n = self.axis.len();
        for i in 0..n - 1 {
            let (a, b) = (self.axis[i], self.axis[i + 1]);
            let l = dist2(a, b).sqrt().max(1e-6);
            let d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
            let w = [p[0] - a[0], p[1] - a[1]];
            // (the ends run on straight)
            let t = (w[0] * d[0] + w[1] * d[1]).clamp(if i == 0 { f32::MIN } else { 0.0 }, if i == n - 2 { f32::MAX } else { l });
            let c = [w[0] - d[0] * t, w[1] - d[1] * t];
            let q = c[0].hypot(c[1]);
            if q < best.0 {
                best = (q, [q * (c[0] * d[1] - c[1] * d[0]).signum(), s + t]);
            }
            s += l;
        }
        best.1
    }
}

/// The widest a platform reaches from its axis to its doors (이대's island: 11 m).
const EDGE_MAX: f32 = 13.0;

/// The middle line of a long flat ring between its two long sides.
fn long_way(r: &[P2]) -> (P2, f32, f32, f32) {
    // the direction of its longest reach; middle, yaw, half width, half length
    let mut far = (0.0, r[0], r[1]);
    for a in r {
        for b in r {
            let d = dist2(*a, *b);
            if d > far.0 {
                far = (d, *a, *b);
            }
        }
    }
    // (the longest edge within 15 degrees of it: a diagonal is not the way the platform runs)
    let d0 = [far.2[0] - far.1[0], far.2[1] - far.1[1]];
    let e = (0..r.len())
        .map(|i| (r[i], r[(i + 1) % r.len()]))
        .filter(|(a, b)| ((b[0] - a[0]) * d0[0] + (b[1] - a[1]) * d0[1]).abs() > 0.96 * (dist2(*a, *b) * far.0).sqrt())
        .max_by(|a, b| dist2(a.0, a.1).total_cmp(&dist2(b.0, b.1)))
        .unwrap_or((far.1, far.2));
    let mut yaw = (e.1[0] - e.0[0]).atan2(e.1[1] - e.0[1]);
    if yaw.sin() < 0.0 {
        yaw += std::f32::consts::PI;
    }
    let f = frame([0.0, 0.0], yaw);
    let l: Vec<P2> = r.iter().map(|p| f.local(*p)).collect();
    let span = |k: usize| (l.iter().map(|p| p[k]).fold(f32::MAX, f32::min), l.iter().map(|p| p[k]).fold(f32::MIN, f32::max));
    let ((x0, x1), (z0, z1)) = (span(0), span(1));
    (f.world([(x0 + x1) * 0.5, (z0 + z1) * 0.5]), yaw, (x1 - x0) * 0.5, (z1 - z0) * 0.5)
}

/// The platforms of a plan that does not list them: a line's one platform floor is an island, two
/// are a pair of sides with the tracks between.
fn platforms_of(floors: &[Floor]) -> Vec<Plat> {
    let mut out: Vec<Plat> = Vec::new();
    let pf: Vec<&Floor> = floors.iter().filter(|f| f.role == FloorRole::Platform).collect();
    for f in &pf {
        if out.iter().any(|q| q.line == f.line) {
            continue;
        }
        let own: Vec<&&Floor> = pf.iter().filter(|g| g.line == f.line).collect();
        let ids = own.iter().map(|g| g.id.clone()).collect();
        if own.len() == 2 {
            let (a, b) = (&own[0].outline, &own[1].outline);
            // the edge of a towards b: from every corner of it the nearest point of b
            let near = |p: P2, r: &[P2]| ring_edges(r).map(|(u, v)| closest_on_segment(p, u, v).0).min_by(|x, y| dist2(p, *x).total_cmp(&dist2(p, *y))).unwrap();
            let mut mid: Vec<P2> = Vec::new();
            for (r, o) in [(a, b), (b, a)] {
                for p in r.iter() {
                    let q = near(*p, o);
                    let m = [(p[0] + q[0]) * 0.5, (p[1] + q[1]) * 0.5];
                    // (a corner of the outer edge sees b through its own platform)
                    let clear = (1..8).all(|k| !in_ring(r, [p[0] + (q[0] - p[0]) * k as f32 / 8.0, p[1] + (q[1] - p[1]) * k as f32 / 8.0]));
                    if clear {
                        mid.push(m);
                    }
                }
            }
            let (_, yaw, _, _) = long_way(a);
            let fr = frame([0.0, 0.0], yaw);
            mid.sort_by(|p, q| fr.local(*p)[1].total_cmp(&fr.local(*q)[1]));
            // the two edges' own points in one line, thinned to every 6 m
            let mut axis: Vec<P2> = Vec::new();
            for p in &mid {
                if axis.last().map_or(true, |q| dist2(*p, *q) > 36.0) {
                    axis.push(*p);
                }
            }
            if let Some(e) = mid.last() {
                let n = axis.len();
                if n > 1 && dist2(axis[n - 1], *e) > 0.01 {
                    axis[n - 1] = *e;
                }
            }
            if axis.len() > 1 {
                out.push(Plat { line: f.line, side: true, floors: ids, axis, edge: SIDE_EDGE });
            }
        } else if own.len() == 1 {
            let (c, yaw, hx, hz) = long_way(&f.outline);
            let fr = frame(c, yaw);
            out.push(Plat { line: f.line, side: false, floors: ids, axis: vec![fr.world([0.0, -hz]), fr.world([0.0, hz])], edge: hx.min(EDGE_MAX) });
        }
    }
    out
}

/// One station complex, as its file gives it.
#[derive(Clone, Debug)]
pub struct Plan {
    pub name: String,
    pub lines: Vec<u8>,
    pub floors: Vec<Floor>,
    pub platforms: Vec<Plat>,
    pub stairs: Vec<Stair>,
    pub exits: Vec<Exit>,
    pub gates: Vec<Gate>,
    pub lifts: Vec<Lift>,
    pub rooms: Vec<RoomBlock>,
    pub columns: Vec<Column>,
    pub moving: Vec<Moving>,
    /// What the city gives way with round a station at street level (crate::station_surface).
    pub surface: Option<crate::station_surface::Block>,
}

/// A moving walkway on a floor, running from a to b.
#[derive(Clone, Debug)]
pub struct Moving {
    pub floor: String,
    pub a: P2,
    pub b: P2,
    pub w: f32,
}

fn role(s: &str) -> FloorRole {
    match s {
        "platform" => FloorRole::Platform,
        "passage" => FloorRole::Passage,
        "mid" => FloorRole::Mid,
        _ => FloorRole::Hall,
    }
}

/// Every plan of a text: one station, or an array of them.
pub fn read(text: &str) -> Result<Vec<Plan>, String> {
    match J::parse(text)? {
        J::Arr(v) => v.iter().map(plan_of).collect(),
        j => Ok(vec![plan_of(&j)?]),
    }
}

/// `read`, leaving out the stations that cannot be read: those that can, and what was wrong.
pub fn read_good(text: &str) -> (Vec<Plan>, Vec<String>) {
    let list = match J::parse(text) {
        Ok(J::Arr(v)) => v,
        Ok(j) => vec![j],
        Err(e) => return (Vec::new(), vec![e]),
    };
    let (mut good, mut bad) = (Vec::new(), Vec::new());
    for j in &list {
        match plan_of(j) {
            Ok(p) => good.push(p),
            Err(e) => bad.push(e),
        }
    }
    (good, bad)
}

/// The plans for the check programs in examples/, as the game loads them: those of index.json in the
/// `stations` directory beside the tiles that are ready (`PLANS=<folder>` another one, `PLANS=off`
/// none, `PLANS=<file.json>,<file.json>` these alone, ready or not, `PLANS_ALL=1` those not ready too).
pub fn plans_for_check(tiles_dir: &str) -> Vec<Plan> {
    let dir = match std::env::var("PLANS").as_deref() {
        Ok("off") => return Vec::new(),
        Ok(d) if d.ends_with(".json") => {
            let mut out = Vec::new();
            for f in d.split(',') {
                let (good, bad) = read_good(&std::fs::read_to_string(f).expect(f));
                assert!(bad.is_empty(), "{f}: {bad:?}");
                out.extend(good);
            }
            eprintln!("station plans: {}", out.len());
            return out;
        }
        Ok(d) => std::path::PathBuf::from(d),
        _ => std::path::Path::new(tiles_dir.trim_end_matches('/')).with_file_name("stations"),
    };
    let all = std::env::var("PLANS_ALL").is_ok();
    let Ok(text) = std::fs::read_to_string(dir.join("index.json")) else { return Vec::new() };
    let J::Arr(list) = J::parse(&text).expect("index.json") else { panic!("index.json: a list is needed") };
    let mut out = Vec::new();
    for s in list.iter().filter(|s| all || !matches!(s.get("ready"), J::Bool(false))) {
        let (good, bad) = read_good(&std::fs::read_to_string(dir.join(format!("{}.json", s.text("key")))).unwrap_or_default());
        out.extend(good);
        for b in bad {
            eprintln!("plan left out: {b}");
        }
    }
    eprintln!("station plans: {}", out.len());
    out
}

/// `plans_for_check` laid into a map whose entrances are settled.
pub fn lay_for_check(m: &mut MapData, tiles_dir: &str) -> Vec<crate::overroad::Lifted> {
    let list = plans_for_check(tiles_dir);
    if list.is_empty() {
        return Vec::new();
    }
    let lifted = crate::station_surface::settle(m, &list);
    eprintln!("entrances moved, added, taken away: {:?}", set_plans(m, list));
    lifted
}

fn plan_of(j: &J) -> Result<Plan, String> {
    let name = j.text("name").to_string();
    let at = |what: &str, e: String| format!("{name} {what}: {e}");
    let line = |v: &J| v.f("line", 0.0) as u8;
    let mut p = Plan { name: name.clone(), lines: j.list("lines").iter().filter_map(|v| v.num()).map(|v| v as u8).collect(), floors: vec![], platforms: vec![], stairs: vec![], exits: vec![], gates: vec![], lifts: vec![], rooms: vec![], columns: vec![], moving: vec![], surface: None };
    if p.name.is_empty() || p.lines.is_empty() {
        return Err(at("", "name and lines are needed".into()));
    }
    for f in j.list("floors") {
        let id = f.text("id").to_string();
        let mut o = Floor { line: line(f), role: role(f.text("role")), y: f.f("y", f32::NAN), clear: f.f("clear", 3.0), outline: f.get("outline").points().map_err(|e| at(&id, e))?, holes: f.rings("holes").map_err(|e| at(&id, e))?, paid: f.rings("paid").map_err(|e| at(&id, e))?, rail: f.rings("rail").map_err(|e| at(&id, e))?, grade: None, ceil: (0, 0.0), open: matches!(f.get("open"), J::Bool(true)), id: id.clone() };
        let g: Vec<[f32; 3]> = f.get("grade").points().map_err(|e| at(&id, e))?;
        if g.len() == 2 && dist2([g[0][0], g[0][1]], [g[1][0], g[1][1]]) > 0.01 {
            o.grade = Some([g[0], g[1]]);
        }
        if o.outline.len() > 1 && dist2(o.outline[0], o.outline[o.outline.len() - 1]) < 1e-4 {
            o.outline.pop();
        }
        if o.outline.len() < 3 || !o.y.is_finite() {
            return Err(at(&id, "an outline and y are needed".into()));
        }
        if p.floors.iter().any(|q| q.id == id) {
            return Err(at(&id, "given twice".into()));
        }
        p.floors.push(o);
    }
    for c in j.list("ceil") {
        let k = match c.text("form") {
            "vault" => 1,
            "gable" => 2,
            "well" => 3,
            _ => 0,
        };
        if let Some(f) = p.floors.iter_mut().find(|f| f.id == c.text("floor")) {
            f.ceil = (k, c.f("rise", 0.0));
        }
    }
    let known = |id: &str, what: &str| if p.floors.iter().any(|f| f.id == id) { Ok(id.to_string()) } else { Err(at(what, format!("no floor '{id}'"))) };
    let ids = |v: &J| -> Vec<String> { v.list("floors").iter().filter_map(|s| if let J::Str(s) = s { Some(s.clone()) } else { None }).collect() };
    for q in j.list("platforms") {
        let mut ax: Vec<P2> = q.get("axis").points().map_err(|e| at("platform", e))?;
        if ax.len() < 2 {
            return Err(at("platform", "axis is two points or more".into()));
        }
        if ax[ax.len() - 1][0] < ax[0][0] {
            ax.reverse();
        }
        let floors = ids(q);
        for f in &floors {
            known(f, "platform")?;
        }
        let side = q.text("form") == "side";
        // (one side alone where a line has a single track)
        if floors.is_empty() || (side && floors.len() > 2) {
            return Err(at("platform", "its floors are needed: an island's, or one or two sides".into()));
        }
        p.platforms.push(Plat { line: line(q), side, floors, axis: ax, edge: q.f("edge", if side { SIDE_EDGE } else { PLATFORM_HALF_W }).clamp(1.5, EDGE_MAX) });
    }
    if p.platforms.is_empty() {
        p.platforms = platforms_of(&p.floors);
    }
    p.surface = crate::station_surface::read(j, p.platforms.len()).map_err(|e| at("", e))?;
    for (k, s) in j.list("stairs").iter().enumerate() {
        let what = format!("stair {k}");
        let path = s.get("path").points().map_err(|e| at(&what, e))?;
        if path.len() < 2 {
            return Err(at(&what, "a path of two points or more is needed".into()));
        }
        p.stairs.push(Stair { from: known(s.text("from"), &what)?, to: known(s.text("to"), &what)?, path, w: s.f("w", 3.0), form: Form::read(s.text("form")) });
    }
    for x in j.list("exits") {
        let no = match x.get("no") {
            J::Num(n) => format!("{n}"),
            _ => x.text("no").to_string(),
        };
        let what = format!("exit {no}");
        let path = x.get("path").points().map_err(|e| at(&what, e))?;
        if path.len() < 2 {
            return Err(at(&what, "a path of two points or more is needed".into()));
        }
        // (kept from the floor's end to the street's: an elevated station's is its lower one)
        let mut path: Vec<[f32; 3]> = path;
        let road = matches!(x.get("road"), J::Bool(true));
        if !road && path[0][2].abs() < path[path.len() - 1][2].abs() {
            path.reverse();
        }
        let mut q = no.split('-').map(|n| n.trim().parse().unwrap_or(0));
        p.exits.push(Exit { no: (q.next().unwrap_or(0), q.next().unwrap_or(0)), osm: x.f("osm", 0.0), floor: known(x.text("floor"), &what)?, path, w: x.f("w", 3.0), form: Form::read(x.text("form")), road });
    }
    let pt = |v: &J, k: &str, what: &str| v.get(k).point::<2>().ok_or(at(what, format!("'{k}' is a point")));
    for g in j.list("gates") {
        p.gates.push(Gate { floor: known(g.text("floor"), "gate")?, line: line(g), a: pt(g, "a", "gate")?, b: pt(g, "b", "gate")?, lanes: g.f("lanes", 4.0).max(1.0) as usize, into: pt(g, "into", "gate")?, transfer: matches!(g.get("transfer"), J::Bool(true)) });
    }
    for l in j.list("lifts") {
        p.lifts.push(Lift { at: pt(l, "at", "lift")?, yaw: l.f("yaw", 0.0), floors: ids(l) });
    }
    for r in j.list("rooms") {
        let poly: Vec<P2> = r.get("poly").points().map_err(|e| at("room", e))?;
        if poly.len() < 3 {
            continue;
        }
        let kind = match r.text("kind") {
            "toilet" => 1,
            "office" => 2,
            "shop" => 3,
            "machine" => 4,
            _ => 0,
        };
        p.rooms.push(RoomBlock { floor: known(r.text("floor"), "room")?, kind, door: r.get("door").point().unwrap_or(poly[0]), poly });
    }
    for v in j.list("moving") {
        let (a, b) = (pt(v, "a", "moving")?, pt(v, "b", "moving")?);
        let (a, b) = if v.f("way", 1.0) < 0.0 { (b, a) } else { (a, b) };
        p.moving.push(Moving { floor: known(v.text("floor"), "moving")?, a, b, w: v.f("w", 1.4) });
    }
    for c in j.list("columns") {
        p.columns.push(Column { floor: known(c.text("floor"), "column")?, at: pt(c, "at", "column")?, square: c.text("form") == "square", size: c.f("size", 0.8) });
    }
    Ok(p)
}

// ------------------------------------------------------------------ the street

/// The plans a map is built with, and which map entrance each of their exits has.
#[derive(Clone, Debug, Default)]
pub struct Plans {
    pub list: Vec<Plan>,
    /// Map entrance, plan, exit.
    pub exits: Vec<(usize, usize, usize)>,
}

impl MapData {
    /// Half the width of the planned exit whose stair record (`exit_runs`) is r.
    pub fn exit_half_at(&self, r: &[f32]) -> f32 {
        self.plans.as_ref().and_then(|p| p.exits.iter().map(|&(_, q, k)| &p.list[q].exits[k]).find(|x| x.path.last().is_some_and(|t| dist2([t[0], t[1]], [r[0], r[1]]) < 0.1)).map(|x| x.w * 0.5)).unwrap_or(ENT_HALF_W)
    }

    /// The open ends of the planned exits on to roads off the ground: middle, way out, half width, height.
    pub fn road_doors(&self) -> Vec<(P2, P2, f32, f32)> {
        let Some(p) = &self.plans else { return vec![] };
        p.exits
            .iter()
            .map(|&(_, q, k)| &p.list[q].exits[k])
            .filter_map(Exit::door)
            .collect()
    }

    /// Half the width of entrance i's opening in the pavement: its plan's, or the usual one.
    pub fn exit_half(&self, i: usize) -> f32 {
        self.plans.as_ref().and_then(|p| p.exits.iter().find(|x| x.0 == i).map(|&(_, p1, k)| p.list[p1].exits[k].w * 0.5)).unwrap_or(ENT_HALF_W)
    }
}

impl Plans {
    /// The ground plan of map entrance i's stair, where it is a planned elevated station's:
    /// middle, yaw, half sizes of each flight and landing.
    pub fn up_rects(&self, i: usize) -> Option<Vec<(P2, f32, f32, f32)>> {
        let &(_, p, k) = self.exits.iter().find(|x| x.0 == i)?;
        let x = &self.list[p].exits[k];
        if x.road {
            return Some(vec![]); // (nothing of it stands on the street)
        }
        Some(
            x.path
                .windows(2)
                .filter(|w| w[0][2].min(w[1][2]) < 3.0)
                .map(|w| {
                    let s = rect_between([w[0][0], w[0][1]], [w[1][0], w[1][1]], x.w * 0.5, 0.0, CORRIDOR, 0, 0.3);
                    (s.c, s.yaw, s.hx, s.hz)
                })
                .collect(),
        )
    }
}

/// How far a plan's exit may stand from the map entrance of its number, and how far round a
/// planned station's floors an entrance is taken for one of its own.
const CLAIM: f32 = 60.0;
const OWN: f32 = 45.0;

/// The top of an exit's stair and the way down it.
fn exit_top(x: &Exit) -> (P2, f32) {
    let n = x.path.len();
    let (t, b) = (x.path[n - 1], x.path[n - 2]);
    ([t[0], t[1]], (b[0] - t[0]).atan2(b[1] - t[1]))
}

/// Give the map its station plans: each exit takes the map entrance of its number (or the nearest
/// one left) and moves it on to the top of its own stair, or adds one; the planned stations' other
/// entrances go. Call once the entrances are settled and before anything is built from them.
/// Returns the entrances moved, added and taken away.
pub fn set_plans(m: &mut MapData, mut list: Vec<Plan>) -> (usize, usize, usize) {
    // (names as the depth tables write them: 을지로3가 is 을지3가 there)
    for q in list.iter_mut() {
        q.name = depth_key(&q.name).to_string();
    }
    // (a light map leaves most of the city's stations out)
    list.retain(|q| m.stations.iter().any(|s| q.lines.contains(&s.line) && depth_key(m.name(s.name)) == q.name));
    if list.is_empty() {
        return (0, 0, 0);
    }
    let half = ENT_OPEN_LEN * 0.5;
    let place = |x: &Exit| {
        let (t, yaw) = exit_top(x);
        Entrance { x: t[0] + yaw.sin() * half, z: t[1] + yaw.cos() * half, yaw: yaw.rem_euclid(std::f32::consts::TAU), exit_no: x.no.0 }
    };
    let n = m.entrances.len();
    let mut taken = vec![false; n];
    let mut exits: Vec<(usize, usize, usize)> = Vec::new();
    let (mut moved, mut added) = (0, 0);
    // (by number first, then whatever stands nearest)
    let mut open: Vec<(usize, usize)> = list.iter().enumerate().flat_map(|(p, q)| (0..q.exits.len()).map(move |k| (p, k))).collect();
    for by_no in [true, false] {
        open.retain(|&(p, k)| {
            let x = &list[p].exits[k];
            let e = place(x);
            let d = |i: &usize| dist2([m.entrances[*i].x, m.entrances[*i].z], [e.x, e.z]);
            let best = (0..n).filter(|&i| !taken[i] && (!by_no || m.entrances[i].exit_no == x.no.0)).min_by(|a, b| d(a).total_cmp(&d(b)));
            match best.filter(|i| d(i).sqrt() < if by_no { CLAIM } else { 15.0 }) {
                Some(i) => {
                    taken[i] = true;
                    m.entrances[i] = e;
                    exits.push((i, p, k));
                    moved += 1;
                    false
                }
                None => true,
            }
        });
    }
    // the entrances round the planned stations that no exit has
    let near = |p: P2| {
        list.iter().any(|q| {
            q.floors.iter().any(|f| {
                in_ring(&f.outline, p) || (0..f.outline.len()).any(|i| dist2(p, closest_on_segment(p, f.outline[i], f.outline[(i + 1) % f.outline.len()]).0) < OWN * OWN)
            })
        })
    };
    // (an exit nearer to a station without a plan is that one's)
    let planned = |s: &crate::data::Station| list.iter().any(|q| q.lines.contains(&s.line) && depth_key(m.name(s.name)) == q.name);
    let keep: Vec<bool> = (0..n)
        .map(|i| {
            let p = [m.entrances[i].x, m.entrances[i].z];
            let own = m.stations.iter().min_by(|a, b| dist2([a.x, a.z], p).total_cmp(&dist2([b.x, b.z], p))).is_some_and(planned);
            taken[i] || !(own && near(p))
        })
        .collect();
    let mut to = vec![usize::MAX; n];
    let mut k = 0;
    for i in 0..n {
        if keep[i] {
            to[i] = k;
            k += 1;
        }
    }
    let mut it = keep.iter();
    m.entrances.retain(|_| *it.next().unwrap());
    m.up_exits.retain_mut(|x| {
        x.i = to[x.i];
        x.i != usize::MAX
    });
    for x in exits.iter_mut() {
        x.0 = to[x.0];
    }
    let own: Vec<usize> = exits.iter().map(|x| x.0).collect();
    m.up_exits.retain(|x| !own.contains(&x.i));
    for (p, k) in open {
        exits.push((m.entrances.len(), p, k));
        m.entrances.push(place(&list[p].exits[k]));
        added += 1;
    }
    // elevated stations: their exits climb, and no map building stands where their floors are
    for &(i, p, k) in &exits {
        let y = list[p].exits[k].path[0][2];
        if y > 0.0 || list[p].exits[k].road {
            m.up_exits.push(crate::data::UpExit { i, yaw: m.entrances[i].yaw, y, turn: 0.0 });
        }
    }
    // (nor where their stairs come down: the map has those covered stairs as buildings too)
    let mut high: Vec<Vec<P2>> = list.iter().flat_map(|q| &q.floors).filter(|f| f.y > 1.0).map(|f| f.outline.clone()).collect();
    for x in list.iter().flat_map(|q| &q.exits).filter(|x| x.path[0][2] > 1.0) {
        for w in x.path.windows(2) {
            let r = rect_between([w[0][0], w[0][1]], [w[1][0], w[1][1]], x.w * 0.5 + 1.0, 0.0, EXIT_STAIR, 0, 0.0);
            high.push(r.corners().to_vec());
        }
    }
    if !high.is_empty() {
        let boxed: Vec<([f32; 4], Vec<P2>)> = high.into_iter().map(|r| (r.iter().fold([f32::MAX, f32::MAX, f32::MIN, f32::MIN], |b, p| [b[0].min(p[0]), b[1].min(p[1]), b[2].max(p[0]), b[3].max(p[1])]), r)).collect();
        m.buildings.retain(|b| {
            let bb = b.pts.iter().fold([f32::MAX, f32::MAX, f32::MIN, f32::MIN], |b, p| [b[0].min(p[0]), b[1].min(p[1]), b[2].max(p[0]), b[3].max(p[1])]);
            let near: Vec<&Vec<P2>> = boxed.iter().filter(|(r, _)| r[0] < bb[2] && bb[0] < r[2] && r[1] < bb[3] && bb[1] < r[3]).map(|r| &r.1).collect();
            if near.is_empty() || b.pts.len() < 3 {
                return true;
            }
            let (mut all, mut on) = (0, 0);
            let step = ((bb[2] - bb[0]).max(bb[3] - bb[1]) / 40.0).max(0.5);
            for i in 0..((bb[2] - bb[0]) / step) as usize + 1 {
                for j in 0..((bb[3] - bb[1]) / step) as usize + 1 {
                    let p = [bb[0] + (i as f32 + 0.5) * step, bb[1] + (j as f32 + 0.5) * step];
                    if in_ring(&b.pts, p) {
                        all += 1;
                        on += near.iter().any(|r| in_ring(r, p)) as u32;
                    }
                }
            }
            let out = on as f32 >= all as f32 * 0.4;
            if std::env::var_os("KTA_DEBUG_SLOTS").is_some() {
                eprintln!("building at {:.0?}, {:.1} m high: {:.2} of it under a planned station{}", b.pts[0], b.height, on as f32 / all.max(1) as f32, if out { ", taken out" } else { "" });
            }
            !out
        });
    }
    m.plans = Some(Arc::new(Plans { list, exits }));
    (moved, added, n - k)
}

// ------------------------------------------------------------------ laying a station

/// One piece of a stair or exit as it is built.
#[derive(Clone, Debug)]
pub struct Piece {
    pub space: usize,
    /// Stair number (exits: 1000 + number).
    pub stair: usize,
    /// Form bits of the drawing call (1 stair, 2 up, 4 down, 8 walkway, 16 ramp, 32 level).
    pub bits: u32,
    /// Bottom and top of its middle line (a corner landing: twice its middle), and its width.
    pub a: [f32; 3],
    pub b: [f32; 3],
    pub w: f32,
    /// Across it, + to the right going up: from, to, kind (1 stair, 2 up, 4 down).
    pub strips: Vec<[f32; 3]>,
    /// The landing at a corner.
    pub corner: Option<Vec<P2>>,
    /// Under the opening in the pavement.
    pub open: bool,
}

/// One planned station as it is built.
#[derive(Clone, Debug)]
pub struct Built {
    pub plan: usize,
    /// Its name (index into the map's names).
    pub name: u16,
    /// The space of each floor, and of each platform's train box.
    pub floors: Vec<usize>,
    pub plats: Vec<usize>,
    pub pieces: Vec<Piece>,
    /// Level strips from the ends of the stairs and exits into the floors they join (`aprons`).
    pub aprons: Vec<usize>,
    /// Fences between paid and unpaid ground: floor, ends.
    pub fences: Vec<(usize, P2, P2)>,
    /// Each stair's and exit's own spaces, and those of the floors it joins (`cut_kin`).
    pub runs: Vec<(Vec<usize>, Vec<usize>)>,
}

const PIECE_CLEAR: f32 = 3.0;
const LIFT_HALF: f32 = 1.2;
const RIDE_W: f32 = 1.2;
const WALKWAY_W: f32 = 1.4;

fn square(at: P2, yaw: f32, h: f32) -> Vec<P2> {
    let f = frame(at, yaw);
    vec![f.world([-h, -h]), f.world([h, -h]), f.world([h, h]), f.world([-h, h])]
}

fn hull(mut p: Vec<P2>) -> Vec<P2> {
    p.sort_by(|a, b| a[0].total_cmp(&b[0]).then(a[1].total_cmp(&b[1])));
    p.dedup_by(|a, b| dist2(*a, *b) < 1e-6);
    let cross = |o: P2, a: P2, b: P2| (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    let half = |it: &mut dyn Iterator<Item = &P2>| {
        let mut h: Vec<P2> = Vec::new();
        for &q in it {
            while h.len() > 1 && cross(h[h.len() - 2], h[h.len() - 1], q) <= 1e-5 {
                h.pop();
            }
            h.push(q);
        }
        h.pop();
        h
    };
    let mut a = half(&mut p.iter());
    a.extend(half(&mut p.iter().rev()));
    a
}

/// How far an end of a stair reaches into the floor it joins: the plan's mouths and edges meet to
/// within 0.25 m, not always square to each other (a slanting edge is followed as far as
/// APRON_MAX).
const APRON: f32 = 0.35;
const APRON_MAX: f32 = 1.2;

/// The aprons at the ends of a path (an exit's street end has none).
fn aprons(u: &mut Underground, path: &[[f32; 3]], w: f32, exit: bool, clear: f32, floors: [&[P2]; 2]) -> Vec<usize> {
    let n = path.len();
    let mut v = Vec::new();
    for (k, (e, i)) in [(path[0], path[1]), (path[n - 1], path[n - 2])].into_iter().take(if exit { 1 } else { 2 }).enumerate() {
        let l = (e[0] - i[0]).hypot(e[1] - i[1]).max(1e-3);
        let d = [(e[0] - i[0]) / l, (e[1] - i[1]) / l];
        let far = (-4..=4)
            .filter_map(|j| {
                let side = j as f32 / 4.0 * (w * 0.5 - 0.02);
                let at = |t: f32| [e[0] + d[0] * t - d[1] * side, e[1] + d[1] * t + d[0] * side];
                (0..=(APRON_MAX / 0.05) as usize).map(|t| t as f32 * 0.05).find(|&t| in_ring(floors[k], at(t)))
            })
            .fold(0.0f32, f32::max);
        let far = (far + 0.1).max(APRON);
        let o = [e[0] + d[0] * far, e[1] + d[1] * far];
        v.push(u.spaces.len());
        let mut s = rect_between([e[0], e[1]], o, w * 0.5, e[2], if exit { CORRIDOR } else { LANDING }, if exit { 0 } else { LEVEL_LANDING }, 0.0);
        s.clear = clear;
        u.spaces.push(s);
    }
    v
}

/// The steepest a flight gets (rise over run) before its stair shares the rise out anew.
const STEEP: f32 = 0.85;

/// The spaces of a stair or exit path (bottom first): its flights and level stretches with their
/// ends drawn back from each bend, and the landing that fills the bend.
fn lay_path(u: &mut Underground, stair: usize, path: &[[f32; 3]], w: f32, form: &Form, exit: bool, clear_at: &dyn Fn(P2, f32) -> f32) -> Vec<Piece> {
    let n = path.len();
    let hw = w * 0.5;
    let at = |i: usize| [path[i][0], path[i][1]];
    let dir = |i: usize| {
        let (a, b) = (at(i), at(i + 1));
        let l = dist2(a, b).sqrt().max(1e-6);
        ([(b[0] - a[0]) / l, (b[1] - a[1]) / l], l)
    };
    let mut out: Vec<Piece> = Vec::new();
    // how far each bend draws the pieces back
    let back: Vec<f32> = (0..n)
        .map(|i| {
            if i == 0 || i == n - 1 {
                return 0.0;
            }
            let ((d, l), (e, m)) = (dir(i - 1), dir(i));
            let c = (d[0] * e[0] + d[1] * e[1]).clamp(-1.0, 1.0);
            if c > 0.9986 {
                return 0.0;
            }
            // tan of half the angle, at most a square corner's
            let t = ((1.0 - c) / (1.0 + c).max(1e-3)).sqrt().min(1.0) * hw;
            // (a stretch between two bends is shared by both)
            let share = |l: f32, end: bool| if end { l } else { l * 0.5 };
            t.min(share(l, i == 1)).min(share(m, i == n - 2))
        })
        .collect();
    // The corners take their length off the flights: where that leaves one too steep to be a stair
    // (a short flight across between two square turns), the flights share the rise anew by the
    // length each keeps.
    let kept = |i: usize| (dir(i).1 - back[i] - back[i + 1]).max(0.0);
    let steep = |i: usize| (path[i + 1][2] - path[i][2]).abs() > 0.02 && (path[i + 1][2] - path[i][2]).abs() > kept(i) * STEEP;
    let mut even: Vec<[f32; 3]> = path.to_vec();
    if (0..n - 1).any(steep) {
        let climbs = |i: usize| (path[i + 1][2] - path[i][2]).abs() > 0.02;
        let all: f32 = (0..n - 1).filter(|&i| climbs(i)).map(kept).sum();
        if all > 0.1 {
            let rise = path[n - 1][2] - path[0][2];
            for i in 0..n - 1 {
                even[i + 1][2] = even[i][2] + if climbs(i) { rise * kept(i) / all } else { 0.0 };
            }
            even[n - 1][2] = path[n - 1][2];
        }
    }
    let path = &even[..];
    let (flat, slope) = if exit { (CORRIDOR, EXIT_STAIR) } else if form.ramp || form.walkway { (LANDING, CORRIDOR) } else { (LANDING, PLAT_STAIR) };
    for i in 0..n - 1 {
        let (d, l) = dir(i);
        let (t0, t1) = (back[i], l - back[i + 1]);
        let go = |t: f32| [path[i][0] + d[0] * t, path[i][1] + d[1] * t];
        let (ya, yb) = (path[i][2], path[i + 1][2]);
        if t1 - t0 > 0.03 {
            let level = (yb - ya).abs() < 0.02;
            // the top flight's upper part lies under the opening in the pavement (as wide as it is:
            // `MapData::exit_half`)
            let mut parts = vec![(t0, t1, w, false)];
            // (an elevated station's comes down on to the pavement, through no opening)
            if exit && i == n - 2 && !level && yb > ya && yb.abs() < 0.3 {
                let cut = t1 - ENT_OPEN_LEN;
                parts = if cut > t0 + 0.3 { vec![(t0, cut, w, false), (cut, t1, w, true)] } else { vec![(t0, t1, w, true)] };
            }
            for (p0, p1, w, open) in parts {
                let y = |t: f32| ya + (yb - ya) * (t - t0) / (t1 - t0);
                let (a, b) = (go(p0), go(p1));
                let (y0, y1) = if level { (ya, ya) } else { (y(p0), y(p1)) };
                // rising along local z, or for a street stair down from its open end
                let up = y1 >= y0;
                // (level on to a road off the ground: open at its start as well)
                let door = exit && i == n - 2 && level && yb.abs() > 0.3;
                let flip = door || !level && (slope == EXIT_STAIR || !up);
                let mut sp = if flip { rect_between(b, a, w * 0.5, y1, slope, 0, 0.0) } else { rect_between(a, b, w * 0.5, y0, if level { flat } else { slope }, 0, 0.0) };
                sp.y1 = if flip { y0 } else { y1 };
                sp.level = if sp.kind == PLAT_STAIR { 1 } else if sp.kind == LANDING { LEVEL_LANDING } else { 0 };
                // (the rest of a top flight cut at the opening's end runs under the pavement)
                sp.open_start = open || door || (exit && i == n - 2 && !level && (yb <= ya || yb.abs() > 0.3));
                let mid = [(a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5];
                sp.clear = if level { clear_at(mid, y0) } else { PIECE_CLEAR };
                let mut bits = level as u32 * 32 + form.ramp as u32 * 16 + form.walkway as u32 * 8;
                let mut strips: Vec<[f32; 3]> = Vec::new();
                // up along the piece: the way the rides are told apart by
                let (lo, hi, dd, yl, yh) = if up { (a, b, d, y0, y1) } else { (b, a, [-d[0], -d[1]], y1, y0) };
                let yaw = dd[0].atan2(dd[1]);
                let run = p1 - p0;
                let belt = |u: &mut Underground, r0: f32, r1: f32, v: f32| {
                    // (local x runs to the left of those going up)
                    let m = -(r0 + r1) * 0.5;
                    let ax = [yaw.cos(), -yaw.sin()];
                    let c = [mid[0] + ax[0] * m, mid[1] + ax[1] * m];
                    u.belts.push(Belt { c, yaw, hx: (r1 - r0) * 0.5 - 0.1, hz: run * 0.5, y0: yl, y1: yh, v });
                    let k = run.ceil().max(1.0) as usize;
                    for e in [r0, r1] {
                        if e.abs() > w * 0.5 - 0.05 {
                            continue;
                        }
                        for q in 0..k {
                            let g = |t: f32| [lo[0] + dd[0] * run * t - ax[0] * e, lo[1] + dd[1] * run * t - ax[1] * e];
                            let (t0, t1) = (q as f32 / k as f32, (q + 1) as f32 / k as f32);
                            u.guards.push(([g(t0), g(t1)], [yl + (yh - yl) * t0 - 0.1, yl + (yh - yl) * t1 + 1.1]));
                        }
                    }
                };
                if form.walkway && w >= 2.0 * WALKWAY_W {
                    let h = w * 0.5;
                    strips.push([h - WALKWAY_W, h, 2.0]);
                    strips.push([-h, -h + WALKWAY_W, 4.0]);
                    belt(u, h - WALKWAY_W, h, WALKWAY_V);
                    belt(u, -h, -h + WALKWAY_W, -WALKWAY_V);
                } else if !level && form.parts.iter().any(|p| *p != 0) {
                    let v = RIDE_V * run / run.hypot(yh - yl);
                    for (r0, r1, part) in form.across(w) {
                        let kind = [4.0, 1.0, 2.0][(part + 1) as usize];
                        strips.push([r0, r1, kind]);
                        bits |= kind as u32;
                        if part != 0 {
                            belt(u, r0, r1, v * part as f32);
                        }
                    }
                } else {
                    strips.push([-w * 0.5, w * 0.5, 1.0]);
                    bits |= (!level && !form.ramp) as u32;
                }
                let _ = hi;
                out.push(Piece { space: u.spaces.len(), stair, bits, a: [lo[0], lo[1], yl], b: [hi[0], hi[1], yh], w, strips, corner: None, open });
                u.spaces.push(sp);
            }
        }
        // the bend at the piece's end
        if i + 2 < n && back[i + 1] > 0.0 {
            let (e, _) = dir(i + 1);
            let (p, t) = (at(i + 1), back[i + 1]);
            let y = yb;
            let mut pts: Vec<P2> = Vec::new();
            for s in [-hw, hw] {
                pts.push([p[0] - d[0] * t - d[1] * s, p[1] - d[1] * t + d[0] * s]);
                pts.push([p[0] + e[0] * t - e[1] * s, p[1] + e[1] * t + e[0] * s]);
            }
            let c = d[0] * e[0] + d[1] * e[1];
            if c > -0.2 {
                // the outer corner, where the outer sides meet
                let turn = d[0] * e[1] - d[1] * e[0];
                let s = -turn.signum() * hw / (1.0 + c);
                pts.push([p[0] + (-d[1] - e[1]) * s, p[1] + (d[0] + e[0]) * s]);
            } else {
                for s in [-hw, hw] {
                    pts.push([p[0] + d[0] * hw - d[1] * s, p[1] + d[1] * hw + d[0] * s]);
                }
            }
            let poly = hull(pts);
            if poly.len() >= 3 {
                let o = Arc::new(Outline::new(vec![poly.clone()], vec![]));
                let sp = sheet(o, d[0].atan2(d[1]), y, clear_at(p, y), flat, if flat == LANDING { LEVEL_LANDING } else { 0 });
                out.push(Piece { space: u.spaces.len(), stair, bits: 32, a: [p[0], p[1], y], b: [p[0], p[1], y], w, strips: vec![], corner: Some(poly), open: false });
                u.spaces.push(sp);
            }
        }
    }
    out
}

/// The borders of the paid areas inside their floors, less the gates: walked in short steps, each
/// kept where the floor lies on both sides and no gate line stands.
fn fences(plan: &Plan, shape: &[Arc<Outline>]) -> Vec<(usize, P2, P2)> {
    const STEP: f32 = 0.1;
    let mut out: Vec<(usize, P2, P2)> = Vec::new();
    for (n, f) in plan.floors.iter().enumerate() {
        let gates: Vec<&Gate> = plan.gates.iter().filter(|g| g.floor == f.id).collect();
        let first = out.len();
        for (a, b) in f.paid.iter().flat_map(|r| ring_edges(r)) {
            let l = dist2(a, b).sqrt();
            if l < 0.05 {
                continue;
            }
            let nrm = [(b[1] - a[1]) / l, (a[0] - b[0]) / l];
            let k = (l / STEP).ceil() as usize;
            let at = |i: usize| [a[0] + (b[0] - a[0]) * i as f32 / k as f32, a[1] + (b[1] - a[1]) * i as f32 / k as f32];
            let need = |i: usize| {
                let p = [(at(i)[0] + at(i + 1)[0]) * 0.5, (at(i)[1] + at(i + 1)[1]) * 0.5];
                [0.3f32, -0.3].iter().all(|s| shape[n].inside([p[0] + nrm[0] * s, p[1] + nrm[1] * s]))
                    && !gates.iter().any(|g| dist2(p, closest_on_segment(p, g.a, g.b).0) < 0.09)
                    // (a flight's own walls stand there)
                    && !plan.stairs.iter().any(|s| (s.from == f.id || s.to == f.id) && s.path.windows(2).any(|w| dist2(p, closest_on_segment(p, [w[0][0], w[0][1]], [w[1][0], w[1][1]]).0) < (s.w * 0.5 + 0.05).powi(2)))
                    // (a border two areas share is one fence)
                    && !out[first..].iter().any(|(_, u, v)| dist2(p, closest_on_segment(p, *u, *v).0) < 0.01)
            };
            let keep: Vec<bool> = (0..k).map(need).collect();
            let mut i = 0;
            while i < k {
                if !keep[i] {
                    i += 1;
                    continue;
                }
                let j = (i..k).find(|&j| !keep[j]).unwrap_or(k);
                out.push((n, at(i), at(j)));
                i = j;
            }
        }
    }
    out
}

/// Clear height over a landing at p, y: up to PIECE_CLEAR, less under a floor of the station.
fn clear_under(plan: &Plan, p: P2, y: f32) -> f32 {
    let over = plan.floors.iter().filter(|f| f.y_at(p) > y + 2.2 && in_ring(&f.outline, p)).map(|f| f.y_at(p) - 0.4 - y).fold(PIECE_CLEAR, f32::min);
    over.max(2.1)
}

impl Underground {
    /// The space belongs to a planned station.
    pub fn planned(&self, i: usize) -> bool {
        self.tags.get(i).is_some_and(|t| t.form == FORM_PLAN)
    }

    /// Which spaces of planned stations are open to each other as they should be, for `cuts`: for
    /// each space its station, its stair (0: none) and the floors that stair joins.
    pub(crate) fn cut_kin(&self) -> Vec<Option<(usize, usize, Vec<usize>)>> {
        let mut v = vec![None; self.spaces.len()];
        for (n, b) in self.shapes.iter().enumerate() {
            for &i in b.floors.iter().chain(&b.plats) {
                v[i] = Some((n, 0, vec![]));
            }
            for (k, (own, floors)) in b.runs.iter().enumerate() {
                for &i in own {
                    v[i] = Some((n, k + 1, floors.clone()));
                }
            }
        }
        v
    }

    /// Put the planned stations in place of the boxes the generator gave them (their exits come
    /// with the other entrances).
    pub(crate) fn lay_plans(&mut self, m: &MapData) {
        let Some(plans) = m.plans.clone() else { return };
        // (all the generated parts go before the first plan is laid: what is laid keeps the numbers
        // of its spaces)
        let key: std::collections::HashMap<u16, String> = self.tags.iter().chain(&self.feature_tags).chain(&self.belt_tags).filter(|t| t.name > 0).map(|t| t.name - 1).chain(self.links.iter().map(|l| l.name)).collect::<std::collections::HashSet<_>>().into_iter().map(|n| (n, depth_key(m.name(n)).to_string())).collect();
        for plan in &plans.list {
            self.drop_generated(&key, plan);
        }
        for (pi, plan) in plans.list.iter().enumerate() {
            let names: Vec<u16> = m.stations.iter().filter(|s| plan.lines.contains(&s.line) && depth_key(m.name(s.name)) == plan.name).map(|s| s.name).collect();
            let name = names.first().copied().unwrap_or(0);
            let shape = self.lay_plan(plan, pi, name);
            self.shapes.push(shape);
        }
    }

    fn lay_plan(&mut self, plan: &Plan, pi: usize, name: u16) -> Built {
        let mut b = Built { plan: pi, name, floors: vec![], plats: vec![], pieces: vec![], aprons: vec![], fences: vec![], runs: vec![] };
        let tag = |line: u8, usage: u8| SpaceTag { line, usage, form: FORM_PLAN, name: name + 1, ..SpaceTag::default() };
        // the platforms' frames, at the middle of their axis (a curved one leaves it at its ends)
        let frames: Vec<(Space, f32)> = plan
            .platforms
            .iter()
            .map(|q| {
                let (c, yaw) = q.at(0.0);
                (frame(c, yaw), q.len() * 0.5)
            })
            .collect();
        for f in &plan.floors {
            let mut ring = f.outline.clone();
            // the platform's edge along the doors, exactly on the trains' line
            for q in plan.platforms.iter().filter(|q| q.floors.contains(&f.id)) {
                for p in ring.iter_mut() {
                    let l = q.local(*p);
                    if (l[0].abs() - q.edge).abs() < 0.35 && l[1].abs() < q.len() * 0.5 + 1.0 {
                        let (c, yaw) = q.at(l[1]);
                        *p = frame(c, yaw).world([q.edge * l[0].signum(), 0.0]);
                    }
                }
            }
            let mut cuts = f.holes.clone();
            cuts.extend(plan.rooms.iter().filter(|r| r.floor == f.id).map(|r| r.poly.clone()));
            cuts.extend(plan.lifts.iter().filter(|l| l.floors.contains(&f.id)).map(|l| square(l.at, l.yaw, LIFT_HALF)));
            // its rectangle along its longest edge
            let n = ring.len();
            let long = (0..n).map(|i| (ring[i], ring[(i + 1) % n])).max_by(|a, b| dist2(a.0, a.1).total_cmp(&dist2(b.0, b.1))).unwrap();
            let mut yaw = (long.1[0] - long.0[0]).atan2(long.1[1] - long.0[1]);
            if yaw.sin() < 0.0 {
                yaw += std::f32::consts::PI;
            }
            let kind = match f.role {
                FloorRole::Hall | FloorRole::Mid => CONCOURSE,
                FloorRole::Passage => CORRIDOR,
                FloorRole::Platform => LANDING,
            };
            b.floors.push(self.spaces.len());
            let mut o = Outline::new(vec![ring], cuts);
            o.grade = f.grade;
            if kind == LANDING {
                self.mids.push(self.spaces.len());
            }
            self.spaces.push(sheet(Arc::new(o), yaw, f.y, f.clear, kind, if kind == LANDING { LEVEL_LANDING } else { 0 }));
            self.tag(tag(f.line, USE_BOX));
        }
        // the box of each platform the trains and doors go by (no walls of its own)
        let floor_of = |id: &str| plan.floors.iter().position(|f| f.id == id).unwrap();
        for (q, (fr, hz)) in plan.platforms.iter().zip(&frames) {
            let own: Vec<Arc<Outline>> = q.floors.iter().map(|id| self.spaces[b.floors[floor_of(id)]].outline.clone().unwrap()).collect();
            let fl = &plan.floors[floor_of(&q.floors[0])];
            let hx = if q.side { own.iter().flat_map(|o| o.outer.iter().flatten()).map(|p| q.local(*p)[0].abs()).fold((q.edge + 1.0).max(7.1), f32::max) } else { q.edge };
            let o = Outline::new(own.iter().flat_map(|o| o.outer.clone()).collect(), own.iter().flat_map(|o| o.cuts.clone()).collect());
            b.plats.push(self.spaces.len());
            self.spaces.push(Space { hx, hz: *hz, y0: fl.y, y1: fl.y, clear: fl.clear, kind: PLATFORM, level: 1, open_start: !q.side, outline: Some(Arc::new(o)), ..fr.clone() });
            self.features.extend_from_slice(&[F_STATION, fr.c[0], fl.y, fr.c[1], fr.yaw, q.line as f32, name as f32]);
            self.tag(tag(q.line, USE_BOX));
        }
        for (k, s) in plan.stairs.iter().enumerate() {
            let line = plan.floors[floor_of(&s.from)].line;
            let to = plan.floors[floor_of(&s.to)].line;
            let p = lay_path(self, k, &s.path, s.w, &s.form, false, &|p, y| clear_under(plan, p, y));
            let ap = aprons(self, &s.path, s.w, false, 2.4, [&plan.floors[floor_of(&s.from)].outline, &plan.floors[floor_of(&s.to)].outline]);
            b.runs.push((p.iter().map(|p| p.space).chain(ap.iter().copied()).collect(), [&s.from, &s.to].iter().map(|f| b.floors[floor_of(f)]).collect()));
            b.pieces.extend(p);
            b.aprons.extend(ap);
            self.tag(SpaceTag { to: if to != line { to } else { 0 }, ..tag(line, USE_BOX) });
        }
        // (what stands about this station, for the questions below)
        let first = b.floors[0];
        let (mut lo, mut hi) = ([f32::MAX; 2], [f32::MIN; 2]);
        for p in self.spaces[first..].iter().flat_map(|s| s.corners()) {
            for k in 0..2 {
                (lo[k], hi[k]) = (lo[k].min(p[k]), hi[k].max(p[k]));
            }
        }
        let about = |s: &Space| {
            let r = s.hx.hypot(s.hz) + 1.5;
            (0..2).all(|k| s.c[k] + r > lo[k] && s.c[k] - r < hi[k])
        };
        self.index = SpaceIndex::of(&self.spaces, self.spaces.iter().enumerate().filter(|(_, s)| about(s)));
        // the floors a flight goes through on its way: a railing round the opening
        // (where the floor goes on beyond its edge, not between two parts of one opening)
        for (n, f) in plan.floors.iter().enumerate() {
            let open: Vec<Vec<P2>> = b.pieces.iter().filter_map(|p| self.through(p, f)).collect();
            for w in open {
                let y = f.y_at(w[0]);
                for (p, q) in ring_edges(&w) {
                    if let Some((p, q)) = self.well_edge(b.floors[n], &w, p, q) {
                        self.guards.push(([p, q], [y - 0.05, y + 1.1]));
                    }
                }
            }
        }
        for g in &plan.gates {
            let y = plan.floors[floor_of(&g.floor)].y_at(g.a);
            let l = dist2(g.a, g.b).sqrt().max(0.1);
            let d = [(g.b[0] - g.a[0]) / l, (g.b[1] - g.a[1]) / l];
            let yaw = (-d[1]).atan2(d[0]);
            let c = [(g.a[0] + g.b[0]) * 0.5, (g.a[1] + g.b[1]) * 0.5];
            let side = (g.into[0] - c[0]) * yaw.sin() + (g.into[1] - c[1]) * yaw.cos();
            let paid = if side > 0.0 { -1.0 } else { 1.0 };
            self.gate_lanes.push((self.features.len() / 7, g.lanes));
            self.features.extend_from_slice(&[F_GATES, c[0], y, c[1], yaw, l, if g.transfer { paid * 2.0 } else { paid }]);
        }
        for c in &plan.columns {
            let f = &plan.floors[floor_of(&c.floor)];
            let h = c.size * 0.5;
            let ring: Vec<P2> = if c.square { square(c.at, self.spaces[b.floors[floor_of(&c.floor)]].yaw, h) } else { (0..8).map(|k| (k as f32 + 0.5) * std::f32::consts::FRAC_PI_4).map(|t| [c.at[0] + h * 1.05 * t.cos(), c.at[1] + h * 1.05 * t.sin()]).collect() };
            for k in 0..ring.len() {
                let y = f.y_at(c.at);
                self.guards.push(([ring[k], ring[(k + 1) % ring.len()]], [y - 0.05, y + f.clear]));
            }
        }
        b.fences = fences(plan, &b.floors.iter().map(|&i| self.spaces[i].outline.clone().unwrap()).collect::<Vec<_>>());
        for (n, p, q) in &b.fences {
            let (y0, y1) = (plan.floors[*n].y_at(*p), plan.floors[*n].y_at(*q));
            self.guards.push(([*p, *q], [y0.min(y1) - 0.05, y0.max(y1) + GATE_FENCE_H]));
        }
        for v in &plan.moving {
            let f = &plan.floors[floor_of(&v.floor)];
            let (d, l) = ([v.b[0] - v.a[0], v.b[1] - v.a[1]], dist2(v.a, v.b).sqrt().max(0.1));
            let yaw = d[0].atan2(d[1]);
            let (y0, y1) = (f.y_at(v.a), f.y_at(v.b));
            self.belts.push(Belt { c: [(v.a[0] + v.b[0]) * 0.5, (v.a[1] + v.b[1]) * 0.5], yaw, hx: v.w * 0.5 - 0.1, hz: l * 0.5, y0, y1, v: WALKWAY_V });
            let k = (l / 2.0).ceil() as usize;
            for e in [-v.w * 0.5, v.w * 0.5] {
                for i in 0..k {
                    let at = |t: f32| [v.a[0] + d[0] * t + yaw.cos() * e, v.a[1] + d[1] * t - yaw.sin() * e];
                    let (t0, t1) = (i as f32 / k as f32, (i + 1) as f32 / k as f32);
                    let y = [y0 + (y1 - y0) * t0, y0 + (y1 - y0) * t1];
                    self.guards.push(([at(t0), at(t1)], [y[0].min(y[1]) - 0.1, y[0].max(y[1]) + 1.1]));
                }
            }
            self.tag(tag(f.line, USE_BOX));
        }
        b
    }

    /// The exit of a planned station that map entrance `ei` is: its stair and passage, and what is
    /// kept of every street stair (`exit_runs`, `exit_paths`). False: it is none.
    pub(crate) fn lay_plan_exit(&mut self, m: &MapData, ei: usize) -> bool {
        let Some(plans) = m.plans.clone() else { return false };
        let Some(&(_, p, k)) = plans.exits.iter().find(|x| x.0 == ei) else { return false };
        let plan = &plans.list[p];
        let x = &plan.exits[k];
        let f = plan.floors.iter().find(|f| f.id == x.floor).unwrap();
        let v = lay_path(self, 1000 + k, &x.path, x.w, &x.form, true, &|_, _| 2.8);
        if f.y_at([x.path[0][0], x.path[0][1]]) > 0.0 && !x.road {
            // on the street the flights and landings lower than a head are solid (the first metre
            // is where one steps on)
            for q in &v {
                let s = &self.spaces[q.space];
                if s.y0.min(s.y1) > 2.6 {
                    continue;
                }
                let l0 = if s.open_start { 1.0 - s.hz } else { -s.hz };
                let w = s.hx + ENT_WALL;
                self.street.push(([s.world([-w, l0]), s.world([w, l0]), s.world([w, s.hz]), s.world([-w, s.hz])], s.y0.max(s.y1) + 1.1));
            }
        }
        let ap = aprons(self, &x.path, x.w, true, 2.4, [&f.outline, &f.outline]);
        // (a top flight shorter than the opening: the landing after it lies open to the sky too)
        if let Some(s) = v.iter().map(|q| &self.spaces[q.space]).find(|s| s.open_start && s.y1 < s.y0 && s.hz * 2.0 < ENT_OPEN_LEN - 0.05) {
            let pit = Space { c: s.world([0.0, ENT_OPEN_LEN * 0.5 - s.hz]), hz: ENT_OPEN_LEN * 0.5, ..s.clone() };
            self.pits.push(pit);
        }
        let last = v.iter().rev().find(|q| q.corner.is_none()).map_or(0, |q| q.space);
        let Some(b) = self.shapes.iter_mut().find(|b| b.plan == p) else { return false };
        let on = b.floors[plan.floors.iter().position(|f| f.id == x.floor).unwrap()];
        b.runs.push((v.iter().map(|p| p.space).chain(ap.iter().copied()).collect(), vec![on]));
        b.pieces.extend(v);
        b.aprons.extend(ap);
        let name = b.name + 1;
        self.tag(SpaceTag { line: f.line, usage: USE_EXIT, form: FORM_PLAN, name, ..SpaceTag::default() });
        let (t, e) = (x.path[x.path.len() - 1], x.path[0]);
        self.exit_paths.push(x.path.iter().rev().map(|q| [q[0], q[1]]).collect());
        self.exit_runs.push([t[0], t[1], e[0], e[1], e[2], 0.0]);
        if let Some((at, out, half, y)) = x.door() {
            self.road_doors.push(RoadDoor { at, out, half, y, space: last, exit: self.exit_paths.len() - 1 });
        }
        true
    }

    /// Hall h is one the generator made for a planned station.
    pub(crate) fn plan_has(m: &MapData, line: u8, name: u16) -> bool {
        m.plans.as_ref().is_some_and(|p| p.list.iter().any(|q| q.lines.contains(&line) && depth_key(m.name(name)) == q.name))
    }

    /// Take away what the generator made for the plan's lines at its station.
    fn drop_generated(&mut self, key: &std::collections::HashMap<u16, String>, plan: &Plan) {
        let of = |t: &SpaceTag| t.name > 0 && t.form != FORM_PLAN && key[&(t.name - 1)] == plan.name && (plan.lines.contains(&t.line) || (t.usage == USE_TRANSFER && plan.lines.contains(&t.to)));
        let drop: Vec<bool> = self.tags.iter().map(of).collect();
        let fdrop: Vec<bool> = self.feature_tags.iter().map(of).collect();
        let bdrop: Vec<bool> = self.belt_tags.iter().map(of).collect();
        let keep = |d: Vec<bool>| {
            let mut i = 0;
            move || {
                i += 1;
                !d.get(i - 1).copied().unwrap_or(false)
            }
        };
        let mut k = keep(drop.clone());
        self.spaces.retain(|_| k());
        let mut k = keep(drop);
        self.tags.retain(|_| k());
        let mut k = keep(fdrop.clone());
        self.features = self.features.chunks(7).filter(|_| k()).flatten().copied().collect();
        // (the lane counts of stations laid before go by the feature's number)
        for g in self.gate_lanes.iter_mut() {
            g.0 -= fdrop[..g.0.min(fdrop.len())].iter().filter(|d| **d).count();
        }
        let mut k = keep(fdrop);
        self.feature_tags.retain(|_| k());
        let mut k = keep(bdrop.clone());
        self.belts.retain(|_| k());
        let mut k = keep(bdrop);
        self.belt_tags.retain(|_| k());
        // the links and their signs
        let gone: Vec<bool> = self.links.iter().map(|l| key[&l.name] == plan.name && (plan.lines.contains(&l.a) || plan.lines.contains(&l.b))).collect();
        let to: Vec<u16> = gone.iter().scan(0u16, |n, g| { *n += !g as u16; Some(if *g { u16::MAX } else { *n - 1 }) }).collect();
        self.signs.retain_mut(|s| {
            if let Some(&t) = to.get(s.link as usize) {
                s.link = t;
                return t != u16::MAX;
            }
            true
        });
        for t in self.tags.iter_mut().filter(|t| t.link > 0) {
            t.link = to.get(t.link as usize - 1).map_or(0, |&n| n.wrapping_add(1));
        }
        let mut k = keep(gone);
        self.links.retain(|_| k());
    }
}

// ------------------------------------------------------------------ what the client draws

/// A region cut into triangles: `edges` are every edge that can bound it, `within` tells what lies
/// in it. Exact whatever crosses what (a well over a hall's edge, rooms side by side): the plan is
/// cut into strips at every corner and crossing, and strips with the same sides are put together
/// again. Corners that lie on a neighbour's side are taken into it, so no seam opens.
pub fn triangles(edges: &[(P2, P2)], within: &dyn Fn(P2) -> bool) -> Vec<[P2; 3]> {
    type E = ([f64; 2], [f64; 2]);
    let es: Vec<E> = edges
        .iter()
        .map(|(a, b)| {
            let (a, b) = ([a[0] as f64, a[1] as f64], [b[0] as f64, b[1] as f64]);
            if a[1] <= b[1] { (a, b) } else { (b, a) }
        })
        .collect();
    let mut zs: Vec<f64> = es.iter().flat_map(|e| [e.0[1], e.1[1]]).collect();
    for i in 0..es.len() {
        for j in i + 1..es.len() {
            let (p, q) = (&es[i], &es[j]);
            if p.1[1] < q.0[1] || q.1[1] < p.0[1] {
                continue;
            }
            let (d, e) = ([p.1[0] - p.0[0], p.1[1] - p.0[1]], [q.1[0] - q.0[0], q.1[1] - q.0[1]]);
            let den = d[0] * e[1] - d[1] * e[0];
            if den.abs() < 1e-9 {
                continue;
            }
            let w = [q.0[0] - p.0[0], q.0[1] - p.0[1]];
            let (t, u) = ((w[0] * e[1] - w[1] * e[0]) / den, (w[0] * d[1] - w[1] * d[0]) / den);
            if (0.0..=1.0).contains(&t) && (0.0..=1.0).contains(&u) {
                zs.push(p.0[1] + d[1] * t);
            }
        }
    }
    zs.sort_by(f64::total_cmp);
    zs.dedup_by(|a, b| *a - *b < 1e-3);
    let x_at = |i: usize, z: f64| {
        let e = &es[i];
        e.0[0] + (e.1[0] - e.0[0]) * ((z - e.0[1]) / (e.1[1] - e.0[1]).max(1e-12)).clamp(0.0, 1.0)
    };
    // (left edge, right edge, top, bottom)
    let mut done: Vec<(usize, usize, f64, f64)> = Vec::new();
    let mut open: Vec<(usize, usize, f64, f64)> = Vec::new();
    for w in zs.windows(2) {
        let (z0, z1) = (w[0], w[1]);
        let m = (z0 + z1) * 0.5;
        let mut xs: Vec<(f64, usize)> = (0..es.len()).filter(|&i| es[i].0[1] <= m && es[i].1[1] > m).map(|i| (x_at(i, m), i)).collect();
        xs.sort_by(|a, b| a.0.total_cmp(&b.0).then(a.1.cmp(&b.1)));
        let mut row: Vec<(usize, usize)> = Vec::new();
        for k in 0..xs.len().saturating_sub(1) {
            let (a, b) = (xs[k], xs[k + 1]);
            if b.0 - a.0 < 1e-4 || !within([((a.0 + b.0) * 0.5) as f32, m as f32]) {
                continue;
            }
            match row.last_mut() {
                Some(r) if r.1 == a.1 => r.1 = b.1,
                _ => row.push((a.1, b.1)),
            }
        }
        let mut next = Vec::new();
        for (l, r) in row {
            match open.iter().position(|o| o.0 == l && o.1 == r) {
                Some(k) => {
                    let o = open.swap_remove(k);
                    next.push((l, r, o.2, z1));
                }
                None => next.push((l, r, z0, z1)),
            }
        }
        done.append(&mut open);
        open = next;
    }
    done.append(&mut open);
    let quads: Vec<[[f64; 2]; 4]> = done.iter().map(|&(l, r, z0, z1)| [[x_at(l, z0), z0], [x_at(r, z0), z0], [x_at(r, z1), z1], [x_at(l, z1), z1]]).collect();
    let corners: Vec<[f64; 2]> = quads.iter().flatten().copied().collect();
    let mut out = Vec::new();
    for q in &quads {
        let mut ring: Vec<[f64; 2]> = Vec::new();
        for k in 0..4 {
            let (a, b) = (q[k], q[(k + 1) % 4]);
            let d = [b[0] - a[0], b[1] - a[1]];
            let l2 = d[0] * d[0] + d[1] * d[1];
            ring.push(a);
            if l2 < 1e-8 {
                continue;
            }
            let mut on: Vec<(f64, [f64; 2])> = corners
                .iter()
                .filter_map(|c| {
                    let w = [c[0] - a[0], c[1] - a[1]];
                    let t = (w[0] * d[0] + w[1] * d[1]) / l2;
                    let off = (w[0] * d[1] - w[1] * d[0]).abs() / l2.sqrt();
                    (off < 1e-3 && t * l2.sqrt() > 1e-3 && (1.0 - t) * l2.sqrt() > 1e-3).then_some((t, *c))
                })
                .collect();
            on.sort_by(|a, b| a.0.total_cmp(&b.0));
            ring.extend(on.into_iter().map(|c| c.1));
        }
        ring.dedup_by(|a, b| (a[0] - b[0]).abs() < 1e-6 && (a[1] - b[1]).abs() < 1e-6);
        while ring.len() > 1 && (ring[0][0] - ring[ring.len() - 1][0]).abs() < 1e-6 && (ring[0][1] - ring[ring.len() - 1][1]).abs() < 1e-6 {
            ring.pop();
        }
        if ring.len() < 3 {
            continue;
        }
        let g = |p: [f64; 2]| [p[0] as f32, p[1] as f32];
        if ring.len() <= 4 {
            for k in 1..ring.len() - 1 {
                out.push([g(ring[0]), g(ring[k + 1]), g(ring[k])]);
            }
        } else {
            let n = ring.len() as f64;
            let c = [ring.iter().map(|p| p[0]).sum::<f64>() / n, ring.iter().map(|p| p[1]).sum::<f64>() / n];
            for k in 0..ring.len() {
                out.push([g(c), g(ring[(k + 1) % ring.len()]), g(ring[k])]);
            }
        }
    }
    // (a sliver may turn over as it is rounded)
    for t in out.iter_mut() {
        if (t[1][0] - t[0][0]) * (t[2][1] - t[0][1]) - (t[2][0] - t[0][0]) * (t[1][1] - t[0][1]) > 0.0 {
            t.swap(1, 2);
        }
    }
    out.retain(|t| ((t[1][0] - t[0][0]) * (t[2][1] - t[0][1]) - (t[2][0] - t[0][0]) * (t[1][1] - t[0][1])).abs() > 1e-6);
    out
}

fn ring_edges(r: &[P2]) -> impl Iterator<Item = (P2, P2)> + '_ {
    (0..r.len()).map(move |i| (r[i], r[(i + 1) % r.len()]))
}

/// The rectangle of space s between local z a and b, a little smaller where asked.
fn part(s: &Space, a: f32, b: f32) -> Vec<P2> {
    vec![s.world([-s.hx, a]), s.world([s.hx, a]), s.world([s.hx, b]), s.world([-s.hx, b])]
}

impl Underground {
    /// The part of edge p-q of the opening `w` in floor space `i` beyond which the floor goes on:
    /// where a railing belongs.
    fn well_edge(&self, i: usize, w: &[P2], p: P2, q: P2) -> Option<(P2, P2)> {
        let l = dist2(p, q).sqrt();
        if l < 0.05 {
            return None;
        }
        let mut n = [(q[1] - p[1]) / l * 0.15, (p[0] - q[0]) / l * 0.15];
        if in_ring(w, [(p[0] + q[0]) * 0.5 + n[0], (p[1] + q[1]) * 0.5 + n[1]]) {
            n = [-n[0], -n[1]];
        }
        let k = (l / 0.25).ceil() as usize;
        let at = |t: f32| [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
        let on: Vec<usize> = (0..k)
            .filter(|&j| {
                let c = at((j as f32 + 0.5) / k as f32);
                let o = [c[0] + n[0], c[1] + n[1]];
                self.spaces[i].contains(o, 0.0) && !self.in_hole(i, o)
            })
            .collect();
        let (a, b) = (*on.first()?, *on.last()? + 1);
        Some((at(a as f32 / k as f32), at(b as f32 / k as f32)))
    }

    /// The part of a flight that opens the floor at its top (its whole length for a well).
    fn well_of(&self, i: usize) -> Option<Vec<P2>> {
        let s = &self.spaces[i];
        if s.kind != PLAT_STAIR {
            return None;
        }
        let t = (self.flight_well(i, s) / (s.y1 - s.y0).abs().max(1e-3)).min(1.0);
        Some(part(s, s.hz - 2.0 * s.hz * t, s.hz))
    }

    /// The opening piece p needs in floor f that it goes through between its two ends.
    fn through(&self, p: &Piece, f: &Floor) -> Option<Vec<P2>> {
        let m = [(p.a[0] + p.b[0]) * 0.5, (p.a[1] + p.b[1]) * 0.5];
        let y = f.y_at(m);
        if p.stair >= 1000 || p.a[2] >= y - 0.4 {
            return None;
        }
        // (a landing or a lower flight less than a head under the floor the stair ends on)
        let near = p.b[2] < y - 0.4 && p.b[2] > y - THROUGH_HEAD;
        if let Some(c) = &p.corner {
            return near.then(|| c.clone()).filter(|w| hits(w, &f.outline));
        }
        if !near && p.b[2] <= y + 0.4 {
            return None;
        }
        self.rising(p.space, y - THROUGH_HEAD, y + f.clear).filter(|w| hits(w, &f.outline))
    }

    /// Where a sloped piece rises through the height y0..y1 (its floor), as a part of it.
    fn rising(&self, i: usize, y0: f32, y1: f32) -> Option<Vec<P2>> {
        let s = &self.spaces[i];
        let h = s.y1 - s.y0;
        if h.abs() < 0.05 {
            // (a landing on the way)
            return (s.y0 > y0 && s.y0 < y1).then(|| part(s, -s.hz, s.hz));
        }
        let z = |y: f32| (((y - s.y0) / h).clamp(0.0, 1.0) * 2.0 - 1.0) * s.hz;
        let (a, b) = (z(y0).min(z(y1)), z(y0).max(z(y1)));
        (b - a > 0.05).then(|| part(s, a, b))
    }

    /// Planned station k as the client draws it (plans' FORMAT.md, `under_shape`): chunks
    /// [type, n, ...n floats].
    pub fn shape(&self, m: &MapData, k: usize) -> Vec<f32> {
        let (Some(b), Some(plans)) = (self.shapes.get(k), m.plans.as_ref()) else { return Vec::new() };
        let plan = &plans.list[b.plan];
        let mut out: Vec<f32> = Vec::new();
        let mut put = |t: f32, v: &[f32]| {
            out.extend_from_slice(&[t, v.len() as f32]);
            out.extend_from_slice(v);
        };
        let flat = |v: &[P2]| -> Vec<f32> { v.iter().flat_map(|p| [p[0], p[1]]).collect() };
        let fi = |id: &str| plan.floors.iter().position(|f| f.id == id).unwrap();
        let mut bb = [f32::MAX, f32::MAX, f32::MIN, f32::MIN];
        for i in b.floors.iter().copied().chain(b.pieces.iter().map(|p| p.space)) {
            for p in self.spaces[i].corners() {
                bb = [bb[0].min(p[0]), bb[1].min(p[1]), bb[2].max(p[0]), bb[3].max(p[1])];
            }
        }
        put(1.0, &[b.name as f32, bb[0], bb[1], bb[2], bb[3], plan.floors.len() as f32]);
        // the wells in each floor and what rises through each ceiling
        // (those that go on through a floor come last)
        let ending: Vec<Vec<Vec<P2>>> = plan.floors.iter().map(|f| b.pieces.iter().filter(|p| p.corner.is_none() && (p.b[2] - f.y_at([p.b[0], p.b[1]])).abs() < 0.4).filter_map(|p| self.well_of(p.space)).filter(|w| hits(w, &f.outline)).collect()).collect();
        let wells: Vec<Vec<Vec<P2>>> = ending.iter().zip(&plan.floors).map(|(e, f)| e.iter().cloned().chain(b.pieces.iter().filter_map(|p| self.through(p, f))).collect()).collect();
        let on_through: Vec<usize> = ending.iter().map(|e| e.len()).collect();
        for (n, f) in plan.floors.iter().enumerate() {
            let o = self.spaces[b.floors[n]].outline.clone().unwrap();
            let r = match f.role {
                FloorRole::Hall => 0.0,
                FloorRole::Platform => 1.0,
                FloorRole::Passage => 2.0,
                FloorRole::Mid => 3.0,
            };
            let shape_with = |cuts: &[Vec<P2>]| -> Vec<[P2; 3]> {
                let edges: Vec<(P2, P2)> = o.edges.iter().map(|e| (e.0, e.1)).chain(cuts.iter().flat_map(|c| ring_edges(c))).collect();
                triangles(&edges, &|p| o.inside(p) && !cuts.iter().any(|c| in_ring(c, p)))
            };
            let mut v = vec![n as f32, f.line as f32, r, f.y, f.clear];
            // (flat, also where the floor slopes: the client lifts them by the plan's grade)
            v.extend(shape_with(&wells[n]).iter().flat_map(|t| flat(t)));
            put(2.0, &v);
            let top = f.y + f.clear;
            let through: Vec<Vec<P2>> = b.pieces.iter().filter(|p| p.a[2] < top && p.b[2] > top - 2.4 && p.a[2] > f.y - 0.5).filter_map(|p| p.corner.clone().or_else(|| self.rising(p.space, top - 2.4, top + 0.3))).filter(|w| hits(w, &f.outline)).collect();
            let mut v = vec![n as f32, f.ceil.0 as f32, f.ceil.1, top];
            v.extend(shape_with(&through).iter().flat_map(|t| flat(t)));
            // (none in the open: crate::station_surface)
            if !f.open {
                put(3.0, &v);
            }
        }
        self.wall_chunks(b, plan, &wells, &on_through, &mut put);
        for (n, p) in b.pieces.iter().enumerate() {
            let s = &self.spaces[p.space];
            if let Some(c) = &p.corner {
                let mut v = vec![p.stair as f32, p.a[2], s.clear];
                v.extend(flat(c));
                put(6.0, &v);
            } else {
                let mut v = vec![p.stair as f32, n as f32, p.bits as f32, p.a[0], p.a[1], p.a[2], p.b[0], p.b[1], p.b[2], p.w, s.clear];
                for q in &p.strips {
                    v.extend_from_slice(&[q[0], q[1], q[2], 0.0]);
                }
                put(5.0, &v);
            }
        }
        for g in &plan.gates {
            put(7.0, &[g.a[0], g.a[1], g.b[0], g.b[1], plan.floors[fi(&g.floor)].y_at(g.a), g.line as f32, g.lanes as f32, g.into[0], g.into[1], g.transfer as u8 as f32]);
        }
        for l in &plan.lifts {
            let mut ys: Vec<f32> = l.floors.iter().map(|f| plan.floors.iter().find(|q| q.id == *f).map_or(0.0, |q| q.y)).collect();
            ys.sort_by(f32::total_cmp);
            if ys.is_empty() {
                continue;
            }
            let mut v = vec![l.at[0], l.at[1], l.yaw, ys[0], ys[ys.len() - 1]];
            v.extend(ys);
            put(8.0, &v);
        }
        for r in &plan.rooms {
            let n = fi(&r.floor);
            let mut v = vec![n as f32, r.kind as f32, r.door[0], r.door[1], plan.floors[n].clear];
            v.extend(flat(&r.poly));
            put(9.0, &v);
        }
        for c in &plan.columns {
            let n = fi(&c.floor);
            let f = &plan.floors[n];
            put(10.0, &[n as f32, c.at[0], c.at[1], c.square as u8 as f32, c.size, f.y_at(c.at), f.y_at(c.at) + f.clear]);
        }
        for (q, &i) in plan.platforms.iter().zip(&b.plats) {
            let s = &self.spaces[i];
            let mut v = vec![q.line as f32, q.side as u8 as f32, s.c[0], s.c[1], s.yaw, s.hz, q.edge, s.y0];
            v.extend(q.floors.iter().map(|f| fi(f) as f32));
            v.extend(flat(&q.axis));
            put(11.0, &v);
        }
        for x in &plan.exits {
            let (t, yaw) = exit_top(x);
            put(12.0, &[x.no.0 as f32, x.no.1 as f32, t[0], t[1], yaw, x.path[0][0], x.path[0][1], x.path[0][2]]);
        }
        for (n, f) in plan.floors.iter().enumerate() {
            for r in &f.paid {
                let mut v = vec![n as f32];
                v.extend(flat(r));
                put(13.0, &v);
            }
        }
        for v in &plan.moving {
            let n = fi(&v.floor);
            let f = &plan.floors[n];
            put(15.0, &[n as f32, v.a[0], v.a[1], f.y_at(v.a), v.b[0], v.b[1], f.y_at(v.b), v.w]);
        }
        // the ceiling over the flights and landings where no floor's is over them
        for p in &b.pieces {
            let s = &self.spaces[p.space];
            let covered = |q: P2, y: f32| {
                plan.floors.iter().enumerate().any(|(n, f)| in_ring(&f.outline, q) && ((f.y_at(q) <= y + 0.3 && f.y_at(q) + f.clear > y + 1.9) || (f.y_at(q) > y && wells[n].iter().any(|w| in_ring(w, q)))))
            };
            if p.open {
                continue;
            }
            let mut v = vec![p.stair as f32];
            let top = |q: P2| {
                let y = s.floor(q) + s.clear;
                if p.stair >= 1000 { y.min(ENT_SOFFIT) } else { y }
            };
            if let Some(c) = &p.corner {
                let mid = [c.iter().map(|q| q[0]).sum::<f32>() / c.len() as f32, c.iter().map(|q| q[1]).sum::<f32>() / c.len() as f32];
                if !covered(mid, p.a[2]) {
                    for i in 1..c.len() - 1 {
                        for q in [c[0], c[i], c[i + 1]] {
                            v.extend_from_slice(&[q[0], top(q), q[1]]);
                        }
                    }
                }
            } else {
                let n = (2.0 * s.hz).ceil().max(1.0) as usize;
                for i in 0..n {
                    let z = |i: usize| s.hz * (2.0 * i as f32 / n as f32 - 1.0);
                    let q = part(s, z(i), z(i + 1));
                    let c = s.world([0.0, (z(i) + z(i + 1)) * 0.5]);
                    if covered(c, s.floor(c)) {
                        continue;
                    }
                    for t in [[0, 1, 2], [0, 2, 3]] {
                        for w in t {
                            v.extend_from_slice(&[q[w][0], top(q[w]), q[w][1]]);
                        }
                    }
                }
            }
            if v.len() > 1 {
                put(14.0, &v);
            }
        }
        // (and over the slanting ends between a stair's foot or head and the floor it does not
        // meet squarely, level with that floor's)
        for (own, floors) in &b.runs {
            let Some(stair) = b.pieces.iter().find(|p| own.contains(&p.space)).map(|p| p.stair) else { continue };
            for &i in own.iter().filter(|i| b.aprons.contains(i)) {
                let s = &self.spaces[i];
                let Some(f) = plan.floors.iter().enumerate().filter(|(n, _)| floors.contains(&b.floors[*n])).map(|(_, f)| f).min_by(|p, q| (p.y_at(s.c) - s.y0).abs().total_cmp(&(q.y_at(s.c) - s.y0).abs())) else { continue };
                let q = s.corners();
                if q.iter().all(|p| in_ring(&f.outline, *p)) {
                    continue;
                }
                let mut v = vec![stair as f32];
                for k in [0, 1, 2, 0, 2, 3] {
                    v.extend_from_slice(&[q[k][0], f.y_at(q[k]) + f.clear + 0.01, q[k][1]]);
                }
                put(14.0, &v);
            }
        }
        out
    }

    /// The WALL chunks of a planned station.
    fn wall_chunks(&self, b: &Built, plan: &Plan, wells: &[Vec<Vec<P2>>], on_through: &[usize], put: &mut dyn FnMut(f32, &[f32])) {
        type Run = (f32, f32, Vec<[f32; 4]>);
        let mut runs: Vec<Run> = Vec::new();
        // a wall piece goes on with the run before it where it starts at its end
        let add = |runs: &mut Vec<Run>, f: f32, kind: f32, a: [f32; 4], z: [f32; 4]| {
            if let Some(r) = runs.last_mut() {
                let e = r.2[r.2.len() - 1];
                if r.0 == f && r.1 == kind && (e[0] - a[0]).hypot(e[1] - a[1]) < 0.02 && (e[2] - a[2]).abs() < 0.02 && (e[3] - a[3]).abs() < 0.02 {
                    r.2.push(z);
                    return;
                }
            }
            runs.push((f, kind, vec![a, z]));
        };
        let owner: std::collections::HashMap<usize, usize> = b.floors.iter().enumerate().map(|(n, &i)| (i, n)).collect();
        let piece: std::collections::HashMap<usize, &Piece> = b.pieces.iter().map(|p| (p.space, p)).collect();
        // open air at q, height y: a floor of the station holds it
        let open_air = |q: P2, y: f32| plan.floors.iter().enumerate().any(|(n, f)| self.spaces[b.floors[n]].contains(q, 0.0) && f.y_at(q) - 0.1 < y && y < f.y_at(q) + f.clear);
        for (w, &i) in self.walls.chunks(8).zip(&self.wall_of) {
            let i = i as usize;
            let (a, z) = ([w[0], w[1]], [w[2], w[3]]);
            let l = dist2(a, z).sqrt();
            if l < 0.02 {
                continue;
            }
            if let Some(&n) = owner.get(&i) {
                let f = &plan.floors[n];
                let mid = [(a[0] + z[0]) * 0.5, (a[1] + z[1]) * 0.5];
                let on = |r: &[P2]| ring_edges(r).any(|(p, q)| dist2(mid, closest_on_segment(mid, p, q).0) < 4e-4);
                let mut kind = 0.0;
                if f.rail.iter().any(|r| r.windows(2).any(|w| dist2(mid, closest_on_segment(mid, w[0], w[1]).0) < 0.01)) {
                    let (ya, yz) = (f.y_at(a), f.y_at(z));
                    add(&mut runs, n as f32, 2.0, [a[0], a[1], ya, ya + 1.1], [z[0], z[1], yz, yz + 1.1]);
                    continue;
                }
                for r in plan.rooms.iter().filter(|r| r.floor == f.id) {
                    if on(&r.poly) {
                        let front = r.kind == 3 && dist2(r.door, closest_on_segment(r.door, a, z).0) < 0.09;
                        kind = if front { 4.0 } else { 5.0 };
                    }
                }
                if plan.lifts.iter().any(|l| l.floors.contains(&f.id) && on(&square(l.at, l.yaw, LIFT_HALF))) || f.holes.iter().any(|h| on(h)) {
                    kind = 5.0;
                }
                for (q, &p) in plan.platforms.iter().zip(&b.plats) {
                    if !q.floors.contains(&f.id) {
                        continue;
                    }
                    let l = q.local(mid);
                    // (between two corners of a curve the edge is a few centimetres nearer)
                    if (l[0].abs() - q.edge).abs() < 0.12 && l[1].abs() < self.spaces[p].hz - 0.05 {
                        kind = 3.0;
                    }
                }
                // (a platform in the open has its edge, no wall)
                if f.open && kind == 0.0 {
                    continue;
                }
                let (ya, yz) = (f.y_at(a), f.y_at(z));
                add(&mut runs, n as f32, kind, [a[0], a[1], ya, ya + f.clear], [z[0], z[1], yz, yz + f.clear]);
            } else if let Some(p) = piece.get(&i) {
                // (the walls of a stair in a tunnel of its own; in a hall it stands in the open)
                let s = &self.spaces[i];
                let mid = [(a[0] + z[0]) * 0.5, (a[1] + z[1]) * 0.5];
                // its own side on the left
                let left = [(z[1] - a[1]) / l, -(z[0] - a[0]) / l];
                let own = if p.corner.is_some() { s.contains([mid[0] + left[0] * 0.05, mid[1] + left[1] * 0.05], 0.0) } else { (s.c[0] - mid[0]) * left[0] + (s.c[1] - mid[1]) * left[1] > 0.0 };
                let (a, z, out) = if own { (a, z, [-left[0], -left[1]]) } else { (z, a, left) };
                let n = l.ceil().max(1.0) as usize;
                for k in 0..n {
                    let g = |t: f32| [a[0] + (z[0] - a[0]) * t, a[1] + (z[1] - a[1]) * t];
                    let in_hall = |t: f32| {
                        let d = g(t);
                        open_air([d[0] + out[0] * 0.1, d[1] + out[1] * 0.1], s.floor(d) + 1.2)
                    };
                    let v = |q: P2| [q[0], q[1], s.floor(q), s.floor(q) + s.clear];
                    // (a piece across the edge of a hall it meets at a slant: by tenths)
                    let open: [bool; 10] = std::array::from_fn(|j| in_hall((k as f32 + (j as f32 + 0.5) / 10.0) / n as f32));
                    let m = if open.iter().all(|o| *o == open[0]) { 1 } else { 10 };
                    for j in (0..m).filter(|j| !open[*j]) {
                        let at = |j: usize| g((k as f32 + j as f32 / m as f32) / n as f32);
                        add(&mut runs, p.stair as f32, 7.0, v(at(j)), v(at(j + 1)));
                    }
                }
            }
        }
        // the sides of the ways from a floor's edge to the foot or head of a stair that does not
        // start square on it
        for (w, &i) in self.walls.chunks(8).zip(&self.wall_of) {
            let i = i as usize;
            let Some(n) = b.runs.iter().filter(|_| b.aprons.contains(&i)).find(|r| r.0.contains(&i)).and_then(|r| r.1.iter().filter_map(|f| owner.get(f)).min_by(|p, q| { let d = |n: usize| (plan.floors[n].y_at(self.spaces[i].c) - self.spaces[i].y0).abs(); d(**p).total_cmp(&d(**q)) })) else { continue };
            let (f, s) = (&plan.floors[*n], &self.spaces[i]);
            let (a, z) = ([w[0], w[1]], [w[2], w[3]]);
            let l = dist2(a, z).sqrt().max(1e-3);
            let mid = [(a[0] + z[0]) * 0.5, (a[1] + z[1]) * 0.5];
            let left = [(z[1] - a[1]) / l, -(z[0] - a[0]) / l];
            let own = (s.c[0] - mid[0]) * left[0] + (s.c[1] - mid[1]) * left[1] > 0.0;
            let (a, z, out) = if own { (a, z, [-left[0], -left[1]]) } else { (z, a, left) };
            let k = (l / 0.05).ceil().max(1.0) as usize;
            let g = |t: usize| [a[0] + (z[0] - a[0]) * t as f32 / k as f32, a[1] + (z[1] - a[1]) * t as f32 / k as f32];
            for j in 0..k {
                let (c, e) = (g(j), g(j + 1));
                let m = [(c[0] + e[0]) * 0.5, (c[1] + e[1]) * 0.5];
                let inner = [m[0] - out[0] * 0.05, m[1] - out[1] * 0.05];
                if open_air([m[0] + out[0] * 0.05, m[1] + out[1] * 0.05], s.floor(m) + 1.2) || open_air(inner, s.floor(m) + 1.2) {
                    continue;
                }
                let v = |q: P2| [q[0], q[1], s.floor(q), s.floor(q) + f.clear.max(s.clear)];
                add(&mut runs, *n as f32, 1.0, v(c), v(e));
            }
        }
        // (under the flights that leave over a walker's head)
        for (i, a, z, ya, yz) in &self.under_walls {
            if let Some(&n) = owner.get(i) {
                let f = &plan.floors[n];
                add(&mut runs, n as f32, 0.0, [a[0], a[1], f.y_at(*a), *ya], [z[0], z[1], f.y_at(*z), *yz]);
            }
        }
        for (n, f) in plan.floors.iter().enumerate() {
            let o = self.spaces[b.floors[n]].outline.clone().unwrap();
            // lintels: over each opening, down to the ceiling of what opens there
            for (a, z, out) in o.edges.iter().filter(|_| !f.open) {
                let l = dist2(*a, *z).sqrt();
                let k = (l / 0.25).ceil().max(1.0) as usize;
                let g = |t: f32| [a[0] + (z[0] - a[0]) * t, a[1] + (z[1] - a[1]) * t];
                for j in 0..k {
                    let q = g((j as f32 + 0.5) / k as f32);
                    if !o.inside([q[0] - out[0] * 0.05, q[1] - out[1] * 0.05]) {
                        continue;
                    }
                    let q = [q[0] + out[0] * 0.06, q[1] + out[1] * 0.06];
                    // (over the foot of a flight, up to where its own ceiling is no lower)
                    let foot = b.pieces.iter().map(|p| &self.spaces[p.space]).filter(|s| s.y0 != s.y1 && s.contains(q, 0.3) && (s.floor(q) > f.y_at(q) - 0.4 || (s.floor(q) > f.y_at(q) - 2.4 && (s.y0.max(s.y1) - f.y_at(q)).abs() < 0.3)) && s.floor(q) < f.y_at(q) + f.clear).min_by(|s, t| s.floor(q).total_cmp(&t.floor(q)));
                    if let Some(s) = foot {
                        let (c, e) = (g(j as f32 / k as f32), g((j + 1) as f32 / k as f32));
                        let (tc, te) = (f.y_at(c) + f.clear, f.y_at(e) + f.clear);
                        // (a hand down behind the flight's own wall, which its foot cuts short)
                        let (wc, we) = ((s.floor(c) + s.clear - 0.3).min(tc), (s.floor(e) + s.clear - 0.3).min(te));
                        // (or its ceiling is the higher one: the step between them, seen from the flight)
                        let (hc, he) = (s.floor(c) + s.clear, s.floor(e) + s.clear);
                        if (s.floor(q) - f.y_at(q)).abs() < 0.4 && hc.min(he) > tc.max(te) + 0.02 {
                            add(&mut runs, n as f32, 1.0, [e[0], e[1], te, he], [c[0], c[1], tc, hc]);
                        }
                        if wc < tc - 0.01 || we < te - 0.01 {
                            add(&mut runs, n as f32, 1.0, [c[0], c[1], wc, tc], [e[0], e[1], we, te]);
                        }
                        continue;
                    }
                    let way = b.floors.iter().copied().chain(b.pieces.iter().map(|p| p.space)).filter(|&i| i != b.floors[n]).map(|i| &self.spaces[i]).filter(|s| s.contains(q, 0.0) && (s.floor(q) - f.y_at(q)).abs() < 0.4).map(|s| s.floor(q) + s.clear).fold(f32::MIN, f32::max);
                    let top = |p: P2| f.y_at(p) + f.clear;
                    if way > f32::MIN && way < top(q) - 0.05 {
                        let (c, e) = (g(j as f32 / k as f32), g((j + 1) as f32 / k as f32));
                        add(&mut runs, n as f32, 1.0, [c[0], c[1], way, top(c)], [e[0], e[1], way, top(e)]);
                    }
                }
            }
            for (wi, w) in wells[n].iter().enumerate() {
                // the balustrade along the sides where the floor goes on; not at the top end, the
                // way on to the stair, nor where one part of an opening meets the next
                // (people stand outside the well)
                let r = turned(w.clone(), false);
                let top = |a: P2, z: P2| wi < on_through[n] && [w[2], w[3]].iter().all(|q| dist2(*q, a) < 1e-6 || dist2(*q, z) < 1e-6);
                let m = r.len();
                let first = (0..m).find(|&i| top(r[i], r[(i + 1) % m])).map_or(0, |i| i + 1);
                let mut run: Vec<P2> = Vec::new();
                let mut rails: Vec<Vec<P2>> = Vec::new();
                for i in first..first + m {
                    let (a, z) = (r[i % m], r[(i + 1) % m]);
                    let e = if top(a, z) { None } else { self.well_edge(b.floors[n], w, a, z) };
                    match e {
                        Some((c, d)) if run.last().is_some_and(|l| dist2(*l, c) < 1e-4) => run.push(d),
                        e => {
                            rails.push(std::mem::take(&mut run));
                            run.extend(e.iter().flat_map(|e| [e.0, e.1]));
                        }
                    }
                }
                rails.push(run);
                for q in rails.into_iter().filter(|q| q.len() > 1) {
                    runs.push((n as f32, 2.0, q.iter().map(|q| [q[0], q[1], f.y_at(*q), f.y_at(*q) + 1.1]).collect()));
                }
                // its lining, from the ceiling under the floor up to the floor
                let c = [(w[0][0] + w[2][0]) * 0.5, (w[0][1] + w[2][1]) * 0.5];
                // (a flight's foot may stand on a floor whose edge lies short of the opening's middle)
                let ends = [c, [(w[0][0] + w[1][0]) * 0.5, (w[0][1] + w[1][1]) * 0.5], [(w[2][0] + w[3][0]) * 0.5, (w[2][1] + w[3][1]) * 0.5]];
                let low = plan.floors.iter().filter(|g| g.y < f.y - 1.0 && ends.iter().any(|c| in_ring(&g.outline, *c))).map(|g| g.y + g.clear).filter(|y| *y < f.y).fold(f.y - 0.6, f32::min);
                let r = turned(w.clone(), true);
                for (a, z) in ring_edges(&r) {
                    let l = dist2(a, z).sqrt().max(1e-3);
                    let out = [(a[0] + z[0]) * 0.5 + (z[1] - a[1]) / l * 0.15, (a[1] + z[1]) * 0.5 - (z[0] - a[0]) / l * 0.15];
                    let out = if in_ring(&r, out) { [a[0] + z[0] - out[0], a[1] + z[1] - out[1]] } else { out };
                    if !wells[n].iter().any(|q| in_ring(q, out)) {
                        add(&mut runs, n as f32, 6.0, [a[0], a[1], low, f.y_at(a)], [z[0], z[1], low, f.y_at(z)]);
                    }
                }
            }
            for (_, p, q) in b.fences.iter().filter(|x| x.0 == n) {
                let v = |q: P2| [q[0], q[1], f.y_at(q), f.y_at(q) + GATE_FENCE_H];
                add(&mut runs, n as f32, 8.0, v(*p), v(*q));
            }
        }
        for (f, kind, pts) in runs {
            let mut v = vec![f, kind];
            v.extend(pts.iter().flatten());
            put(4.0, &v);
        }
    }
}

/// Part of quad w lies over the ring.
fn hits(w: &[P2], ring: &[P2]) -> bool {
    let c = [(w[0][0] + w[2][0]) * 0.5, (w[0][1] + w[2][1]) * 0.5];
    in_ring(ring, c) || w.iter().any(|p| in_ring(ring, *p)) || ring.iter().any(|p| in_ring(w, *p))
}

// ------------------------------------------------------------------ the way on foot

/// Cells of the walking grid, and how clear of a wall its points are.
const CELL: f32 = 0.3;
const CLEAR: f32 = 0.27;
/// How far a cell's own clearance is looked for.
const SIGHT: f32 = 0.6;

/// A planned station's walkable places: for each cell the floors there (one over another), with
/// the way a belt carries.
pub struct Nav {
    x0: f32,
    z0: f32,
    w: usize,
    h: usize,
    /// Per cell the range of its nodes.
    first: Vec<u32>,
    /// Per node: its cell, floor, and the belt under it (0: none).
    cell: Vec<u32>,
    y: Vec<f32>,
    drift: Vec<P2>,
    /// How far the nearest solid is (up to SIGHT).
    room: Vec<f32>,
    /// Fare gate lanes: the nodes either side of the flaps and the points to walk by.
    lanes: Vec<(u32, u32, [f32; 3], [f32; 3])>,
    /// The nodes of `lanes`.
    mouths: std::collections::HashSet<u32>,
}

impl Nav {
    fn at(&self, i: usize) -> P2 {
        let c = self.cell[i] as usize;
        [self.x0 + ((c % self.w) as f32 + 0.5) * CELL, self.z0 + ((c / self.w) as f32 + 0.5) * CELL]
    }

    /// The node at p on the floor nearest y (within `tol`), or the nearest within r of it.
    fn near(&self, p: P2, y: f32, tol: f32, r: f32) -> Option<usize> {
        let (cx, cz) = (((p[0] - self.x0) / CELL).floor() as i64, ((p[1] - self.z0) / CELL).floor() as i64);
        let k = (r / CELL).ceil() as i64;
        let mut best: Option<(f32, usize)> = None;
        for dz in -k..=k {
            for dx in -k..=k {
                let (x, z) = (cx + dx, cz + dz);
                if x < 0 || z < 0 || x >= self.w as i64 || z >= self.h as i64 {
                    continue;
                }
                let c = z as usize * self.w + x as usize;
                for i in self.first[c] as usize..self.first[c + 1] as usize {
                    let d = dist2(self.at(i), p).sqrt() + (self.y[i] - y).abs() * 2.0;
                    if (self.y[i] - y).abs() <= tol && d <= r.max(CELL) + tol * 2.0 && best.map_or(true, |b| d < b.0) {
                        best = Some((d, i));
                    }
                }
            }
        }
        best.map(|b| b.1)
    }

    /// The nodes to start or end at for the spot p at height y: the nearest, or with a reach every
    /// one within it (across the mouth of an exit).
    fn spot(&self, p: [f32; 3], reach: f32) -> Vec<usize> {
        if reach <= 0.0 {
            return self.near([p[0], p[2]], p[1], 0.5, 1.5).into_iter().collect();
        }
        let k = (reach / CELL).ceil() as i32;
        let mut v: Vec<usize> = (-k..=k).flat_map(|x| (-k..=k).map(move |z| [p[0] + x as f32 * CELL, p[2] + z as f32 * CELL])).filter(|q| dist2(*q, [p[0], p[2]]) < reach * reach).filter_map(|q| self.near(q, p[1], 0.5, 0.0)).collect();
        v.sort_unstable();
        v.dedup();
        v
    }

    /// The nodes one step from i (and how far), not against a belt; `back`: those i is a step from.
    fn steps(&self, i: usize, back: bool, f: &mut dyn FnMut(usize, f32)) {
        let way = if back { -1.0 } else { 1.0 };
        let c = self.cell[i] as usize;
        let (cx, cz) = ((c % self.w) as i64, (c / self.w) as i64);
        for (dx, dz) in [(1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (1, -1), (-1, 1), (-1, -1)] {
            let (x, z) = (cx + dx, cz + dz);
            if x < 0 || z < 0 || x >= self.w as i64 || z >= self.h as i64 {
                continue;
            }
            let n = z as usize * self.w + x as usize;
            for j in self.first[n] as usize..self.first[n + 1] as usize {
                if (self.y[j] - self.y[i]).abs() > 0.36 {
                    continue;
                }
                let against = |b: P2| (b[0] * (dx as f32) + b[1] * (dz as f32)) * way < -1e-3;
                if against(self.drift[i]) || against(self.drift[j]) {
                    continue;
                }
                f(j, CELL * if dx != 0 && dz != 0 { std::f32::consts::SQRT_2 } else { 1.0 });
            }
        }
    }

    /// The straight line from node a to node b keeps to the floor.
    fn sees(&self, a: usize, b: usize) -> bool {
        self.along(a, b, &mut |_, _| {})
    }

    /// The same, telling the floor's height at each part (0..1) of the line.
    fn along(&self, a: usize, b: usize, f: &mut dyn FnMut(f32, f32)) -> bool {
        let (p, q) = (self.at(a), self.at(b));
        let l = dist2(p, q).sqrt();
        let n = (l / (CELL * 0.5)).ceil() as usize;
        let mut y = self.y[a];
        let d = [q[0] - p[0], q[1] - p[1]];
        for k in 1..=n {
            let t = k as f32 / n as f32;
            let Some(i) = self.near([p[0] + d[0] * t, p[1] + d[1] * t], y, 0.36, 0.0) else { return false };
            // (the line itself keeps a body's width from everything solid)
            let off = dist2(self.at(i), [p[0] + d[0] * t, p[1] + d[1] * t]).sqrt();
            if off > CELL * 0.72 || self.room[i] - off < 0.25 || self.drift[i][0] * d[0] + self.drift[i][1] * d[1] < -1e-3 {
                return false;
            }
            y = self.y[i];
            f(t, y);
        }
        (y - self.y[b]).abs() < 0.2
    }

    /// The line from node a to node b (a itself left out), with a point wherever the floor's slope
    /// changes: the head and foot of the flights it crosses.
    fn rise(&self, a: usize, b: usize, out: &mut Vec<[f32; 3]>) {
        let (p, q) = (self.at(a), self.at(b));
        let mut v = vec![(0.0, self.y[a])];
        self.along(a, b, &mut |t, y| v.push((t, y)));
        v.push((1.0, self.y[b]));
        let mut keep = vec![v.len() - 1];
        let mut todo = vec![(0, v.len() - 1)];
        while let Some((i, j)) = todo.pop() {
            let off = |k: usize| (v[k].1 - v[i].1 - (v[j].1 - v[i].1) * (v[k].0 - v[i].0) / (v[j].0 - v[i].0).max(1e-6)).abs();
            let Some(k) = (i + 1..j).max_by(|a, b| off(*a).total_cmp(&off(*b))).filter(|k| off(*k) > 0.15) else { continue };
            keep.push(k);
            todo.extend([(i, k), (k, j)]);
        }
        keep.sort_unstable();
        out.extend(keep.iter().map(|k| [p[0] + (q[0] - p[0]) * v[*k].0, v[*k].1, p[1] + (q[1] - p[1]) * v[*k].0]));
    }
}

fn bounds(s: &Space) -> [f32; 4] {
    s.corners().iter().fold([f32::MAX, f32::MAX, f32::MIN, f32::MIN], |b, p| [b[0].min(p[0]), b[1].min(p[1]), b[2].max(p[0]), b[3].max(p[1])])
}

/// A walking grid being made, a little at a time.
struct NavMaking {
    /// The station's own spaces alone.
    mini: Underground,
    bb: [f32; 4],
    walls: Vec<(P2, P2, [f32; 2])>,
    /// Cell and height of every place found so far.
    nodes: Vec<(u32, f32)>,
    /// What is being done (0 floors, 1 their order, 2 walls, 3 belts), at which space or wall or
    /// node, and in which row of it.
    part: u8,
    at: usize,
    row: usize,
    nav: Nav,
}

impl NavMaking {
    /// On with it for about `work` cells looked at; true when it is done.
    fn step(&mut self, u: &Underground, work: usize) -> bool {
        let (x0, z0, w, h) = (self.nav.x0, self.nav.z0, self.nav.w, self.nav.h);
        let mid = |c: usize| [x0 + ((c % w) as f32 + 0.5) * CELL, z0 + ((c / w) as f32 + 0.5) * CELL];
        let range = |q: [f32; 4]| {
            let f = |v: f32, o: f32, n: usize| (((v - o) / CELL).floor().max(0.0) as usize).min(n - 1);
            (f(q[0], x0, w), f(q[2], x0, w), f(q[1], z0, h), f(q[3], z0, h))
        };
        let index = |nodes: &[(u32, f32)]| {
            let mut first = vec![0u32; w * h + 1];
            for n in nodes {
                first[n.0 as usize + 1] += 1;
            }
            for i in 0..w * h {
                first[i + 1] += first[i];
            }
            first
        };
        let mut done = 0;
        // every floor at every cell: as a walker standing there would find it
        let mut on: Vec<bool> = Vec::new();
        let mut xs: Vec<f32> = Vec::new();
        while self.part == 0 {
            if done >= work {
                return false;
            }
            let Some(s) = self.mini.spaces.get(self.at) else {
                (self.part, self.at) = (1, 0);
                break;
            };
            let (a, b, c, d) = range(bounds(s));
            let z = c + self.row;
            if z > d {
                (self.at, self.row) = (self.at + 1, 0);
                continue;
            }
            self.row += 1;
            done += 8 + (b - a) / 8;
            on.clear();
            on.resize(b + 1 - a, s.outline.is_none());
            if let Some(o) = &s.outline {
                // (the row across the rings: what `Outline::inside` would say at each of its cells)
                let pz = mid(z * w)[1];
                for (rings, set) in [(&o.outer, true), (&o.cuts, false)] {
                    for r in rings {
                        xs.clear();
                        for i in 0..r.len() {
                            let (p, q) = (r[i], r[(i + 1) % r.len()]);
                            if (p[1] > pz) != (q[1] > pz) {
                                xs.push((q[0] - p[0]) * (pz - p[1]) / (q[1] - p[1]) + p[0]);
                            }
                        }
                        xs.sort_by(f32::total_cmp);
                        for v in xs.chunks_exact(2) {
                            let f = |v: f32| (((v - x0) / CELL - 0.5).ceil().max(a as f32) as usize).min(b + 1) - a;
                            on[f(v[0])..f(v[1]).max(f(v[0]))].fill(set);
                        }
                    }
                }
            }
            for x in a..=b {
                if !on[x - a] {
                    continue;
                }
                let k = z * w + x;
                let p = mid(k);
                if s.outline.is_none() && !s.contains(p, 0.0) {
                    continue;
                }
                done += 1;
                if !self.mini.in_hole(self.at, p) && !self.mini.under_flight(s, p) {
                    self.nodes.push((k as u32, s.floor(p)));
                }
            }
        }
        // (in their cells' order, the few of a cell by height; a pass over all of them at a time)
        while self.part == 1 {
            match self.at {
                0 => self.nav.first = index(&self.nodes),
                1 => {
                    let mut to = self.nav.first.clone();
                    let mut v = vec![(0, 0.0); self.nodes.len()];
                    for n in &self.nodes {
                        let i = &mut to[n.0 as usize];
                        v[*i as usize] = *n;
                        *i += 1;
                    }
                    self.nodes = v;
                }
                2 => {
                    for v in self.nodes.chunk_by_mut(|a, b| a.0 == b.0) {
                        if v.len() > 1 {
                            v.sort_by(|a, b| a.1.total_cmp(&b.1));
                        }
                    }
                    self.nodes.dedup_by(|a, b| a.0 == b.0 && (a.1 - b.1).abs() < 0.3);
                }
                _ => {
                    self.nav.first = index(&self.nodes);
                    self.nav.room = vec![SIGHT; self.nodes.len()];
                    self.part = 2;
                }
            }
            self.at = if self.part == 2 { 0 } else { self.at + 1 };
            if work < usize::MAX {
                return false;
            }
        }
        // less those too near a wall, column, cabinet or rail
        while self.part == 2 {
            if done >= work {
                return false;
            }
            let Some(&(a, b, band)) = self.walls.get(self.at) else {
                let mut it = self.nav.room.iter();
                self.nodes.retain(|_| *it.next().unwrap() >= CLEAR);
                self.nav.room.retain(|d| *d >= CLEAR);
                self.nav.first = index(&self.nodes);
                self.nav.cell = self.nodes.iter().map(|n| n.0).collect();
                self.nav.y = self.nodes.iter().map(|n| n.1).collect();
                self.nav.drift = vec![[0.0; 2]; self.nodes.len()];
                (self.part, self.at) = (3, 0);
                break;
            };
            self.at += 1;
            let (xa, xb, za, zb) = range([a[0].min(b[0]) - SIGHT, a[1].min(b[1]) - SIGHT, a[0].max(b[0]) + SIGHT, a[1].max(b[1]) + SIGHT]);
            let (d, l) = ([b[0] - a[0], b[1] - a[1]], dist2(a, b).sqrt().max(1e-6));
            for z in za..=zb {
                // (of a long slanting wall's box only the cells beside it)
                let (mut lo, mut hi) = (xa, xb);
                if d[1].abs() > 0.05 * l {
                    let m = a[0] + d[0] * (mid(z * w)[1] - a[1]) / d[1];
                    let reach = SIGHT * l / d[1].abs() + CELL;
                    lo = lo.max(((m - reach - x0) / CELL).floor().max(0.0) as usize);
                    hi = hi.min(((m + reach - x0) / CELL).ceil().max(0.0) as usize);
                }
                done += 1;
                for x in lo..=hi {
                    let c = z * w + x;
                    if self.nav.first[c] == self.nav.first[c + 1] {
                        continue;
                    }
                    done += 1;
                    let p = mid(c);
                    let d = dist2(p, closest_on_segment(p, a, b).0).sqrt();
                    if d >= SIGHT {
                        continue;
                    }
                    for i in self.nav.first[c] as usize..self.nav.first[c + 1] as usize {
                        let body = u.bin_of(self.nodes[i].1);
                        if band[0] < body[1] && band[1] > body[0] {
                            self.nav.room[i] = self.nav.room[i].min(d);
                        }
                    }
                }
            }
        }
        while self.part == 3 {
            if done >= work {
                return false;
            }
            let Some(q) = self.mini.belts.get(self.at) else { break };
            self.at += 1;
            // (the first belt there carries, as `carry` has it)
            let (s, c) = q.yaw.sin_cos();
            let (ex, ez) = (c.abs() * q.hx + s.abs() * q.hz, s.abs() * q.hx + c.abs() * q.hz);
            let (xa, xb, za, zb) = range([q.c[0] - ex, q.c[1] - ez, q.c[0] + ex, q.c[1] + ez]);
            for z in za..=zb {
                for i in self.nav.first[z * w + xa] as usize..self.nav.first[z * w + xb + 1] as usize {
                    done += 1;
                    if self.nav.drift[i] == [0.0; 2] {
                        self.nav.drift[i] = self.mini.carry(mid(self.nodes[i].0 as usize), self.nodes[i].1).unwrap_or([0.0; 2]);
                    }
                }
            }
        }
        for g in &u.gates {
            let c = [(g.a[0] + g.b[0]) * 0.5, (g.a[1] + g.b[1]) * 0.5];
            if c[0] < self.bb[0] || c[0] > self.bb[2] || c[1] < self.bb[1] || c[1] > self.bb[3] {
                continue;
            }
            let l = dist2(g.a, g.b).sqrt().max(1e-3);
            let v = [-(g.b[1] - g.a[1]) / l, (g.b[0] - g.a[0]) / l];
            let side = |s: f32| [c[0] + v[0] * s, c[1] + v[1] * s];
            let (p, q) = (side(-1.15), side(1.15));
            if let (Some(i), Some(j)) = (self.nav.near(p, g.y, 0.2, 0.6), self.nav.near(q, g.y, 0.2, 0.6)) {
                self.nav.mouths.extend([i as u32, j as u32]);
                self.nav.lanes.push((i as u32, j as u32, [p[0], g.y, p[1]], [q[0], g.y, q[1]]));
            }
        }
        self.part = 4;
        true
    }
}

impl Underground {
    /// The walls within r of p and the space each belongs to (for the checks).
    pub fn near_walls(&self, p: P2, r: f32) -> Vec<([f32; 8], usize)> {
        self.walls.chunks(8).zip(&self.wall_of).filter(|(w, _)| dist2(p, closest_on_segment(p, [w[0], w[1]], [w[2], w[3]]).0) < r * r).map(|(w, i)| (w.try_into().unwrap(), *i as usize)).collect()
    }

    /// Everything solid to a walker at p, y within r (for the checks): ends, height band, distance.
    pub fn solids_near(&self, p: P2, y: f32, r: f32) -> Vec<([f32; 4], [f32; 2], f32)> {
        let body = self.bin_of(y);
        let mut v = Vec::new();
        self.solid_in([p[0], p[1], p[0], p[1]], &mut |a, b, band| {
            let d = dist2(p, closest_on_segment(p, a, b).0).sqrt();
            if d < r && band[0] < body[1] && band[1] > body[0] {
                v.push(([a[0], a[1], b[0], b[1]], band, d));
            }
        });
        v
    }

    /// The walking grid of planned station k.
    pub fn nav_of(&self, k: usize) -> Option<Nav> {
        let mut m = self.nav_making(k)?;
        while !m.step(self, usize::MAX) {}
        Some(m.nav)
    }

    /// The same, to be made in steps.
    fn nav_making(&self, k: usize) -> Option<NavMaking> {
        let b = self.shapes.get(k)?;
        // (only the station's own pieces: asking the whole city's at every cell takes seconds)
        let ids = b.floors.iter().chain(&b.aprons).copied().chain(b.pieces.iter().map(|p| p.space));
        let mut mini = Underground::default();
        mini.spaces = ids.map(|i| self.spaces[i].clone()).collect();
        let bb = mini.spaces.iter().map(bounds).fold([f32::MAX, f32::MAX, f32::MIN, f32::MIN], |a, b| [a[0].min(b[0]), a[1].min(b[1]), a[2].max(b[2]), a[3].max(b[3])]);
        mini.belts = self.belts.iter().filter(|q| q.c[0] > bb[0] && q.c[0] < bb[2] && q.c[1] > bb[1] && q.c[1] < bb[3]).cloned().collect();
        let mut walls = Vec::new();
        self.solid_in(bb, &mut |a, b, band| walls.push((a, b, band)));
        let (w, h) = (((bb[2] - bb[0]) / CELL).ceil() as usize + 1, ((bb[3] - bb[1]) / CELL).ceil() as usize + 1);
        Some(NavMaking { mini, bb, walls, nodes: Vec::new(), part: 0, at: 0, row: 0, nav: Nav { x0: bb[0], z0: bb[1], w, h, first: Vec::new(), cell: Vec::new(), y: Vec::new(), drift: Vec::new(), room: Vec::new(), lanes: Vec::new(), mouths: Default::default() } })
    }

    /// The place nearest to b (counted 10 m a storey) that can be walked to from a (for the checks).
    pub fn way_end(&self, nav: &Nav, a: [f32; 3], b: [f32; 3], ra: f32) -> Option<[f32; 3]> {
        let starts = nav.spot(a, ra);
        let i = *starts.first()?;
        let mut seen = vec![false; nav.cell.len()];
        for i in &starts {
            seen[*i] = true;
        }
        let mut todo = starts;
        let far = |i: usize| dist2(nav.at(i), [b[0], b[2]]).sqrt() + (nav.y[i] - b[1]).abs() * 2.0;
        let mut best = i;
        while let Some(c) = todo.pop() {
            if far(c) < far(best) {
                best = c;
            }
            let mut go = |t: usize| {
                if !std::mem::replace(&mut seen[t], true) {
                    todo.push(t);
                }
            };
            nav.steps(c, false, &mut |t, _| go(t));
            for l in &nav.lanes {
                if l.0 as usize == c {
                    go(l.1 as usize);
                } else if l.1 as usize == c {
                    go(l.0 as usize);
                }
            }
        }
        Some([nav.at(best)[0], nav.y[best], nav.at(best)[1]])
    }

    /// Every wall a walker meets within bb: its ends and height band.
    fn solid_in(&self, bb: [f32; 4], f: &mut dyn FnMut(P2, P2, [f32; 2])) {
        self.each_wall(&mut |s, b| {
            if s[0][0].max(s[1][0]) >= bb[0] - 1.0 && s[0][0].min(s[1][0]) <= bb[2] + 1.0 && s[0][1].max(s[1][1]) >= bb[1] - 1.0 && s[0][1].min(s[1][1]) <= bb[3] + 1.0 {
                f(s[0], s[1], b);
            }
        });
        for g in &self.gates {
            f(g.a, g.b, [g.y, g.y + 1.0]);
        }
    }

    /// The way on foot from a to b (x, y, z) in planned station nav: through the lanes of the
    /// gates, round everything solid, with the belts. None: there is none.
    /// `ra`, `rb`: how far round a and b it may start and end (0: just there).
    pub fn way(&self, nav: &Nav, a: [f32; 3], b: [f32; 3], ra: f32, rb: f32) -> Option<Vec<[f32; 3]>> {
        let mut w = Walk::new(nav, (a, ra), vec![(b, rb)], false, 0);
        while !w.step(nav, 1 << 30) {}
        w.out.pop().filter(|w| !w.is_empty())
    }
}

/// Ways being looked for, a little at a time: from one place to one or more others, or (`back`) from
/// each of those to it.
struct Walk {
    a: ([f32; 3], f32),
    /// The places and how far round each a way may end (0: just there).
    goals: Vec<([f32; 3], f32)>,
    back: bool,
    /// Spreads people over a bank's lanes: what each costs differs by it (0: all the same).
    seed: u32,
    /// The nodes that end a way, and whose.
    ends: std::collections::HashMap<u32, Vec<usize>>,
    end: Vec<bool>,
    dist: Vec<f32>,
    from: Vec<u32>,
    done: Vec<bool>,
    /// The lane taken to come to a node.
    by: std::collections::HashMap<u32, usize>,
    heap: std::collections::BinaryHeap<(std::cmp::Reverse<u64>, u32)>,
    /// The ways found (empty: none yet, or none).
    out: Vec<Vec<[f32; 3]>>,
}

impl Walk {
    fn new(nav: &Nav, a: ([f32; 3], f32), goals: Vec<([f32; 3], f32)>, back: bool, seed: u32) -> Walk {
        let n = nav.cell.len();
        let mut w = Walk { a, out: vec![Vec::new(); goals.len()], goals, back, seed, ends: Default::default(), end: vec![false; n], dist: vec![f32::MAX; n], from: vec![u32::MAX; n], done: vec![false; n], by: Default::default(), heap: Default::default() };
        for (g, (b, r)) in w.goals.iter().enumerate() {
            for i in nav.spot(*b, *r) {
                w.end[i] = true;
                w.ends.entry(i as u32).or_default().push(g);
            }
        }
        for i in nav.spot(a.0, a.1) {
            w.dist[i] = 0.0;
            w.heap.push((w.key(nav, i, 0.0), i as u32));
        }
        w
    }

    /// The least it can still come to through node i, d into the way (to one goal; to many: d).
    fn key(&self, nav: &Nav, i: usize, d: f32) -> std::cmp::Reverse<u64> {
        let ahead = match self.goals[..] {
            [(b, r)] => (dist2(nav.at(i), [b[0], b[2]]).sqrt() - r).max(0.0),
            _ => 0.0,
        };
        std::cmp::Reverse(((d + ahead) * 1000.0) as u64)
    }

    /// On for `work` nodes; true when it is decided.
    fn step(&mut self, nav: &Nav, work: usize) -> bool {
        let mut n = 0;
        let mut next: Vec<(usize, f32, Option<usize>)> = Vec::with_capacity(12);
        while let Some((_, c)) = self.heap.pop() {
            let c = c as usize;
            if std::mem::replace(&mut self.done[c], true) {
                continue;
            }
            if self.end[c] {
                for g in self.ends[&(c as u32)].clone() {
                    if self.out[g].is_empty() {
                        self.out[g] = self.walked(nav, c, g);
                        n += work / 4; // (a way drawn straight takes as long as many steps)
                    }
                }
                if self.out.iter().all(|w| !w.is_empty()) {
                    return true;
                }
            }
            next.clear();
            nav.steps(c, self.back, &mut |t, l| next.push((t, l, None)));
            if nav.mouths.contains(&(c as u32)) {
                for (k, l) in nav.lanes.iter().enumerate() {
                    let more = if self.seed == 0 { 0.0 } else { ((k as u32 + 1).wrapping_mul(self.seed).wrapping_mul(2_654_435_761) >> 24) as f32 / 255.0 * 5.0 };
                    if l.0 as usize == c {
                        next.push((l.1 as usize, 2.5 + more, Some(k)));
                    } else if l.1 as usize == c {
                        next.push((l.0 as usize, 2.5 + more, Some(k)));
                    }
                }
            }
            for &(t, l, lane) in &next {
                let d = self.dist[c] + l;
                if d < self.dist[t] - 1e-5 {
                    self.dist[t] = d;
                    self.from[t] = c as u32;
                    if let Some(k) = lane {
                        self.by.insert(t as u32, k);
                    } else if nav.mouths.contains(&(t as u32)) {
                        self.by.remove(&(t as u32));
                    }
                    self.heap.push((self.key(nav, t, d), t as u32));
                }
            }
            n += 1;
            if n >= work {
                return false;
            }
        }
        true
    }

    /// The way between the start and node j of goal g as it is walked, in stretches between the
    /// gates, each pulled straight.
    fn walked(&self, nav: &Nav, j: usize, g: usize) -> Vec<[f32; 3]> {
        let mut nodes = vec![j];
        while self.from[nodes[nodes.len() - 1]] != u32::MAX {
            nodes.push(self.from[nodes[nodes.len() - 1]] as usize);
        }
        if !self.back {
            nodes.reverse();
        }
        // (the lane between two that follow each other: noted at the one found later)
        let lane = |p: usize, q: usize| self.by.get(&(if self.back { p } else { q } as u32)).map(|k| &nav.lanes[*k]);
        let mut out: Vec<[f32; 3]> = Vec::new();
        let mut at = 0;
        while at < nodes.len() {
            let mut to = at;
            while to + 1 < nodes.len() && lane(nodes[to], nodes[to + 1]).is_none() {
                to += 1;
            }
            let run = &nodes[at..=to];
            let mut k = 0;
            out.push([nav.at(run[0])[0], nav.y[run[0]], nav.at(run[0])[1]]);
            while k + 1 < run.len() {
                let mut step = 1;
                // (doubling, then halving: the farthest node in sight)
                let mut top = 2;
                while k + top < run.len() && nav.sees(run[k], run[k + top]) {
                    step = top;
                    top *= 2;
                }
                let mut hi = (k + top).min(run.len()) - k;
                while hi - step > 1 {
                    let m = (step + hi) / 2;
                    if k + m < run.len() && nav.sees(run[k], run[k + m]) { step = m } else { hi = m }
                }
                nav.rise(run[k], run[k + step], &mut out);
                k += step;
            }
            if to + 1 < nodes.len() {
                let l = lane(nodes[to], nodes[to + 1]).unwrap();
                out.extend(if l.0 as usize == nodes[to] { [l.2, l.3] } else { [l.3, l.2] });
            }
            at = to + 1;
        }
        let (last, r) = if self.back { self.a } else { self.goals[g] };
        if r <= 0.0 {
            out.push(last);
        }
        out
    }
}

/// The people's ways through the planned stations: the grids made so far, the one being made, and
/// the way being looked for.
#[derive(Default)]
pub struct Walks {
    navs: Vec<Option<Nav>>,
    making: Option<(usize, Box<NavMaking>)>,
    walk: Option<(usize, Walk)>,
}

impl Underground {
    /// Which planned station the point (x, y, z) stands in.
    pub fn plan_at(&self, p: [f32; 3]) -> Option<usize> {
        let on = |b: &Built| b.floors.iter().copied().chain(b.pieces.iter().map(|q| q.space)).any(|i| self.spaces[i].contains([p[0], p[2]], 0.3) && (self.spaces[i].floor([p[0], p[2]]) - p[1]).abs() < 1.0);
        self.shapes.iter().position(on)
    }

    /// Inside the fare gates of a planned station at (x, y, z): the line of that floor.
    pub fn paid_at(&self, m: &MapData, p: [f32; 3]) -> Option<u8> {
        let q = [p[0], p[2]];
        let b = &self.shapes[self.plan_at(p)?];
        let plan = &m.plans.as_ref()?.list[b.plan];
        let f = b.floors.iter().zip(&plan.floors).find(|(i, _)| self.spaces[**i].contains(q, 0.0) && (self.spaces[**i].floor(q) - p[1]).abs() < 1.0)?.1;
        (f.role == FloorRole::Platform || f.paid.iter().any(|r| in_ring(r, q))).then_some(f.line)
    }

    /// On with the walking grid of planned station k for about `work` cells; true once it is there.
    pub fn walk_grid(&mut self, k: usize, work: usize) -> bool {
        self.walks.navs.resize_with(self.shapes.len(), || None);
        if self.walks.navs.get(k).map_or(true, |n| n.is_some()) {
            return true;
        }
        let mut m = match self.walks.making.take() {
            Some((i, m)) if i == k => m,
            _ => match self.nav_making(k) {
                Some(m) => Box::new(m),
                None => return true,
            },
        };
        if m.step(self, work) {
            self.walks.navs[k] = Some(m.nav);
            return true;
        }
        self.walks.making = Some((k, m));
        false
    }

    /// Let the grid of planned station k go (nobody walks there any more).
    pub fn walk_drop(&mut self, k: usize) {
        if let Some(n) = self.walks.navs.get_mut(k) {
            *n = None;
        }
        self.walks.walk.take_if(|w| w.0 == k);
        self.walks.making.take_if(|m| m.0 == k);
    }

    /// Look for the ways on foot from a (x, y, z) to each of `goals` in planned station k, whose grid
    /// is there, or (`back`) from each of them to a. With each place goes how far round it one may
    /// start or end (the width of an exit, whose rides each go one way; 0: just there); `seed`:
    /// which of a bank's lanes suit this person.
    pub fn walk_ask(&mut self, k: usize, a: ([f32; 3], f32), goals: Vec<([f32; 3], f32)>, back: bool, seed: u32) -> bool {
        self.walks.walk = self.walks.navs.get(k).and_then(|n| n.as_ref()).map(|n| (k, Walk::new(n, a, goals, back, seed)));
        self.walks.walk.is_some()
    }

    /// On with it for `work` places; Some once it is decided: a way per goal (empty: there is none).
    pub fn walk_step(&mut self, work: usize) -> Option<Vec<Vec<[f32; 3]>>> {
        let Some((k, w)) = self.walks.walk.as_mut() else { return Some(Vec::new()) };
        let done = match self.walks.navs.get(*k).and_then(|n| n.as_ref()) {
            Some(n) => w.step(n, work),
            None => true,
        };
        done.then(|| self.walks.walk.take().map_or(Vec::new(), |w| w.1.out))
    }

    /// Street stair i (`exit_paths`) is a planned station's.
    pub fn exit_planned(&self, i: usize) -> bool {
        let p = self.exit_paths[i][0];
        self.here(p).any(|(k, s)| self.planned(k) && s.kind == EXIT_STAIR && s.contains(p, 0.1))
    }

    /// `route`, starting and ending anywhere within `r` of a and b.
    pub fn route_near(&mut self, a: [f32; 3], b: [f32; 3], r: f32) -> Vec<[f32; 3]> {
        let Some(k) = self.plan_at(a).or_else(|| self.plan_at(b)) else { return Vec::new() };
        self.walk_grid(k, usize::MAX);
        self.walk_ask(k, (a, r), vec![(b, r)], false, 0);
        self.walk_step(1 << 30).and_then(|mut w| w.pop()).unwrap_or_default()
    }

    /// The way on foot between two points (x, y, z) of a planned station, all at once; empty where
    /// neither stands in one or there is none.
    pub fn route(&mut self, a: [f32; 3], b: [f32; 3]) -> Vec<[f32; 3]> {
        let Some(k) = self.plan_at(a).filter(|k| self.plan_at(b) == Some(*k)) else { return Vec::new() };
        self.walk_grid(k, usize::MAX);
        self.walk_ask(k, (a, 0.0), vec![(b, 0.0)], false, 0);
        self.walk_step(1 << 30).and_then(|mut w| w.pop()).unwrap_or_default()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    const L: &str = include_str!("../tests/data/station_l.json");

    /// The made-up station on a map of nothing else.
    fn laid() -> (MapData, Underground) {
        let plans = read(L).unwrap();
        let mut m = MapData::default();
        for q in &plans[0].platforms {
            let (c, yaw) = q.at(0.0);
            m.stations.push(crate::data::Station { x: c[0], z: c[1], yaw, line: q.line, name: 0 });
        }
        m.names.push(plans[0].name.clone());
        set_plans(&mut m, plans);
        let u = Underground::new(&m);
        (m, u)
    }

    #[test]
    fn an_l_shaped_hall_has_its_corner() {
        let (_, u) = laid();
        assert_eq!(u.shapes.len(), 1);
        // in both arms of the L, not in the corner between them, nor in the hole or the shop
        for p in [[-50.0, 0.0], [0.0, 40.0]] {
            assert_eq!(u.floor(p, -6.0), Some(-6.0));
        }
        for p in [[-30.0, 30.0], [-13.0, -1.0], [8.0, 4.0]] {
            assert_eq!(u.floor(p, -6.0), None);
        }
    }

    #[test]
    fn one_walks_from_the_street_to_every_platform() {
        let (m, u) = laid();
        let nav = u.nav_of(0).unwrap();
        let plan = &m.plans.as_ref().unwrap().list[0];
        for x in &plan.exits {
            let t = x.path[x.path.len() - 1];
            for q in &plan.platforms {
                let (c, yaw) = q.at(30.0);
                let p = frame(c, yaw).world([if q.side { q.edge + 1.0 } else { 3.0 }, 0.0]);
                let y = plan.floors.iter().find(|f| f.id == q.floors[0]).unwrap().y;
                let w = u.way(&nav, [t[0], t[2], t[1]], [p[0], y, p[1]], 1.4, 0.0);
                assert!(w.is_some_and(|w| w.len() > 2), "exit {:?} to line {}", x.no, q.line);
            }
        }
    }

    #[test]
    fn triangles_cover_a_floor_once() {
        // a square with a hole that reaches over its edge
        let o = Outline::new(vec![vec![[0.0, 0.0], [10.0, 0.0], [10.0, 10.0], [0.0, 10.0]]], vec![vec![[6.0, 4.0], [12.0, 4.0], [12.0, 6.0], [6.0, 6.0]]]);
        let e: Vec<(P2, P2)> = o.edges.iter().map(|e| (e.0, e.1)).collect();
        let area: f32 = triangles(&e, &|p| o.inside(p)).iter().map(|t| ((t[1][0] - t[0][0]) * (t[2][1] - t[0][1]) - (t[2][0] - t[0][0]) * (t[1][1] - t[0][1])).abs() * 0.5).sum();
        assert!((area - 92.0).abs() < 0.01, "{area}");
    }

    #[test]
    fn a_faulty_plan_leaves_the_others() {
        let (good, bad) = read_good(&format!("[{L}, {{\"name\": \"x\", \"lines\": [1], \"floors\": [{{\"id\": \"a\"}}]}}]"));
        assert_eq!((good.len(), bad.len()), (1, 1));
    }
}
