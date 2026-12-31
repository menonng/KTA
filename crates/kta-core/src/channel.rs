//! The streams of the map (도림천, 불광천, 홍제천, 안양천, 여의도 샛강, 청계천): open channels metres below the streets
//! beside them, with terraces to walk on, low-water beds to wade in, decks across at street level
//! and stairs down (data: tools/world/streams_geo.py, <region>.streams.json; the picture:
//! web/src/render/streams.ts).
//!
//! A stream is a row of sections, one every dozen metres. Heights are metres under the street
//! beside the stream. Whatever lies in the opening at street level leaves it (footways, trees,
//! street furniture, small buildings); where a street overhangs the channel (도림천 at Daerim) the
//! bed goes on under it to the retaining wall, on columns. Whoever is down there walks as on any
//! road off the ground (`World::on_level`): `surface` gives the height, `low` the walls.

use crate::data::{road, MapData, ONEWAY};
use crate::geom::{closest_on_segment, dist2, FastMap, P2};
use crate::sim::SegGrid;

/// Numbers per section in the flat data.
const ROW: usize = 13;
const CELL: f32 = 32.0;
/// Height of the parapets along the openings and the decks (m).
pub const PARAPET: f32 = 1.1;
/// Stairs along the wall (form 0): from the opening's edge inward (m), half of the landing.
pub const STAIR_IN: f32 = 2.4;
pub const STAIR_OUT: f32 = 0.25;
pub const LANDING: f32 = 1.1;
/// Run per metre of drop, and the landing half way down (m).
pub const RUN: f32 = 1.75;
pub const REST: f32 = 1.2;
/// A town brook's wall (form 3): planted ledge behind its head (m), its head under the street.
const LEDGE: f32 = 1.2;
const HEAD: f32 = -1.1;

/// Upright walls with the stairs along them (forms 0 and 3), not slopes with stairs straight down.
fn walled(form: u8) -> bool {
    form == 0 || form == 3
}
/// Half width of the stairs straight down a slope (form 1).
pub const SLOPE_STAIR: f32 = 1.3;

#[derive(Clone, Copy, Debug)]
pub struct Sec {
    pub c: P2,
    pub n: P2,
    /// Opening each side (m from the centreline; 0: covered), and the wall's foot each side.
    pub o: [f32; 2],
    pub w: [f32; 2],
    /// Deepest bed under the street, terrace over the bed's floor.
    pub depth: f32,
    pub berm: f32,
    /// Half of the low-water channel, half of the water, depth of the groove the water runs in.
    pub low: f32,
    pub water: f32,
    pub groove: f32,
    /// The land at the centre, smoothed along the stream (0 on a flat map).
    pub land: f32,
    /// Street beside the valley over the land at its centre, each side (form 2: the land falls into it).
    pub edge: [f32; 2],
    /// A stair along the wall comes down here, each side: the walk keeps off its strip.
    pub stair: [bool; 2],
}

pub struct Stream {
    /// 0: retaining walls over a revetment, 1: slopes from the street down, 2: a wide valley with a
    /// wood on its floor (샛강): slopes, the sections across the valley and the brook winding in it, 3: a brook in the old town
    /// (청계천): dressed walls with a planted ledge over them, a walk at their foot.
    pub form: u8,
    pub secs: Vec<Sec>,
    pub s: Vec<f32>,
}

/// What crosses at street level: kind 0 road, 1 footbridge, 2 railway; width to the left and right.
pub struct Deck {
    pub stream: usize,
    pub kind: u8,
    pub l: f32,
    pub r: f32,
    pub pts: Vec<P2>,
}

#[derive(Clone, Copy, Debug)]
pub struct Stair {
    pub stream: usize,
    pub s: f32,
    /// 0: the -n side, 1: the +n side.
    pub side: usize,
    pub dir: f32,
}

/// Where a point is in a stream's own frame.
#[derive(Clone, Copy, Debug)]
pub struct Hit {
    pub stream: usize,
    pub i: usize,
    pub t: f32,
    pub s: f32,
    pub d: f32,
}

impl std::fmt::Debug for Channels {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        write!(f, "Channels({} streams, {} decks)", self.streams.len(), self.decks.len())
    }
}

#[derive(Default)]
pub struct Channels {
    pub streams: Vec<Stream>,
    pub decks: Vec<Deck>,
    pub stairs: Vec<Stair>,
    pub stones: Vec<(usize, f32)>,
    drop: Vec<[f32; 3]>,
    /// Streams that open into the big river: stream, distance along it where either edge meets the
    /// river's bank (no parapet beyond, no wall across the end).
    mouths: Vec<(usize, [f32; 2])>,
    landings: Vec<P2>,
    grid: FastMap<(i32, i32), Vec<(u16, u16)>>,
    dgrid: FastMap<(i32, i32), Vec<(u16, u16)>>,
    /// Walls, columns and stair sides below the street.
    pub low: Option<SegGrid>,
    /// Columns under the overhanging streets and the decks: x, z, yaw, half x, half z, top y, kind.
    pub columns: Vec<[f32; 7]>,
    /// Viaduct piers that stand in the bed: x, z, yaw, half x, half z.
    pub feet: Vec<[f32; 5]>,
    /// The wood on a wide valley's floor (form 2): x, z, height (m), kind (0 willow, 1 poplar), 0..1.
    pub trees: Vec<[f32; 5]>,
    /// (style, points): 0 along an opening, 1 along a deck.
    pub parapets: Vec<(u8, Vec<P2>)>,
}

/// The profile of one side: (distance from the centreline, height) outward. `P` numbers.
pub const P: usize = 8;
pub type Profile = [[f32; 2]; P];

impl Sec {
    /// Bed groove, groove edge, floor, low channel's edge, terrace, wall or slope foot, revetment
    /// top (form 0) or mid slope, street.
    pub fn profile(&self, form: u8, k: usize) -> Profile {
        let w = self.w[k];
        let floor = -self.depth + self.groove;
        let terr = (floor + self.berm).min(-0.6);
        let low = self.low;
        let d4 = low + self.berm * if form == 3 { 0.5 } else { 1.5 };
        if form == 3 {
            // (where a stair comes down along it the wall is upright to the street)
            let (d5, d6, y6) = if self.stair[k] { (w - 0.1, w - 0.05, terr * 0.5) } else { (w - LEDGE - 0.1, w - LEDGE, HEAD) };
            return [[0.0, -self.depth], [self.water * 0.8, -self.depth], [self.water + 0.3, floor], [low, terr - 0.12], [d4, terr], [d5.max(d4 + 0.2), terr + 0.04], [d6, y6], [w, -0.04]];
        }
        let (d5, d6, y6) = if form == 0 {
            // (the terrace reaches to under the opening's edge, where the stairs come down; with
            // no street over the channel the wall is upright all the way)
            let d5 = (w - ((w - d4) * 0.3).clamp(0.3, 4.5)).max(self.o[k].min(w - 0.1));
            (d5, w - 0.05, terr * 0.58)
        } else {
            let run = ((self.edge[k].max(0.0) - terr) * 1.75).min((w - d4) * 0.55).max(0.5);
            (w - run, w - run * 0.5, terr * 0.5)
        };
        [[0.0, -self.depth], [self.water * 0.8, -self.depth], [self.water + 0.6, floor], [low, floor + 0.12], [d4, terr], [d5.max(d4 + 0.2), terr + 0.08], [d6, y6], [w, 0.0]]
    }

    /// The water's surface (m under the street).
    pub fn water_y(&self) -> f32 {
        -self.depth + self.groove - 0.1
    }

    /// The walk on the terrace: inner and outer edge (None: no room).
    pub fn walk(&self, form: u8, k: usize) -> Option<[f32; 2]> {
        let p = self.profile(form, k);
        if form == 3 {
            // (up to the wall's foot, or to the stair's side)
            let b = p[5][0].min(if self.stair[k] { self.o[k] - STAIR_IN - 0.15 } else { f32::MAX });
            let a = (p[4][0] + 0.1).max(b - 3.8);
            return (b - a > 1.4).then_some([a, b]);
        }
        let (a, b) = (p[4][0] + 0.4, p[5][0] - 0.3);
        let b = if form == 0 && self.o[k] > 9.0 { b.min(self.o[k] - if self.stair[k] { STAIR_IN + 0.15 } else { 0.3 }) } else { b };
        if b - a < if self.stair[k] { 1.5 } else { 2.0 } {
            return None;
        }
        let a = if form >= 1 { a + ((b - a - 3.8) * 0.3).clamp(0.0, 14.0) } else { a };
        Some([a, (a + 3.8).min(b)])
    }
}

fn lerp(a: f32, b: f32, t: f32) -> f32 {
    a + (b - a) * t
}

fn along(p: &Profile, d: f32) -> f32 {
    for w in p.windows(2) {
        if d <= w[1][0] {
            let l = (w[1][0] - w[0][0]).max(1e-4);
            return lerp(w[0][1], w[1][1], ((d - w[0][0]) / l).clamp(0.0, 1.0));
        }
    }
    0.0
}

fn cell(p: P2) -> (i32, i32) {
    ((p[0] / CELL).floor() as i32, (p[1] / CELL).floor() as i32)
}

fn cells(lo: P2, hi: P2) -> impl Iterator<Item = (i32, i32)> {
    let ((x0, z0), (x1, z1)) = (cell(lo), cell(hi));
    (z0..=z1).flat_map(move |z| (x0..=x1).map(move |x| (x, z)))
}

impl Channels {
    /// Decode the flat numbers of <region>.streams.json: [streams, (form, sections, 13 each)..,
    /// decks, (stream, kind, left, right, points, x z ..).., stairs, 4 each, stones, 2 each,
    /// buildings to drop, 3 each, verges, mouths, 3 each].
    pub fn new(f: &[f32], land: Option<&crate::terrain::Terrain>) -> Option<Channels> {
        let mut at = 0usize;
        let mut take = |n: usize| -> Option<&[f32]> {
            let v = f.get(at..at + n)?;
            at += n;
            Some(v)
        };
        let mut o = Channels::default();
        for _ in 0..take(1)?[0] as usize {
            let h = take(2)?;
            let (form, n) = (h[0] as u8, h[1] as usize);
            let mut secs = Vec::with_capacity(n);
            for _ in 0..n {
                let r = take(ROW)?;
                secs.push(Sec { c: [r[0], r[1]], n: [r[2], r[3]], o: [r[4], r[5]], w: [r[6], r[7]], depth: r[8], berm: r[9], low: r[10], water: r[11], groove: r[12], land: 0.0, edge: [0.0; 2], stair: [false; 2] });
            }
            if n < 2 {
                return None;
            }
            if let Some(t) = land {
                let raw: Vec<f32> = secs.iter().map(|q| t.at(q.c[0], q.c[1])).collect();
                for i in 0..n {
                    let (a, b) = (i.saturating_sub(3), (i + 4).min(n));
                    secs[i].land = raw[a..b].iter().sum::<f32>() / (b - a) as f32;
                }
                if form == 2 {
                    for q in &mut secs {
                        for (k, sg) in [(0, -1.0), (1, 1.0)] {
                            q.edge[k] = t.at(q.c[0] + q.n[0] * q.w[k] * sg, q.c[1] + q.n[1] * q.w[k] * sg) - q.land;
                        }
                    }
                }
            }
            let mut s = vec![0.0f32; n];
            for i in 1..n {
                s[i] = s[i - 1] + dist2(secs[i - 1].c, secs[i].c).sqrt();
            }
            o.streams.push(Stream { form, secs, s });
        }
        for _ in 0..take(1)?[0] as usize {
            let h = take(5)?.to_vec();
            let pts = take(h[4] as usize * 2)?.chunks_exact(2).map(|c| [c[0], c[1]]).collect();
            o.decks.push(Deck { stream: h[0] as usize, kind: h[1] as u8, l: h[2], r: h[3], pts });
        }
        for _ in 0..take(1)?[0] as usize {
            let h = take(4)?;
            o.stairs.push(Stair { stream: h[0] as usize, s: h[1], side: h[2] as usize & 1, dir: h[3] });
        }
        for _ in 0..take(1)?[0] as usize {
            let h = take(2)?;
            o.stones.push((h[0] as usize, h[1]));
        }
        for _ in 0..take(1)?[0] as usize {
            let h = take(3)?;
            o.drop.push([h[0], h[1], h[2]]);
        }
        // (the verges are the renderer's)
        for _ in 0..take(1).map_or(0, |v| v[0] as usize) {
            let n = take(4)?[3] as usize;
            take(n)?;
        }
        for _ in 0..take(1).map_or(0, |v| v[0] as usize) {
            let h = take(3)?;
            o.mouths.push((h[0] as usize, [h[1], h[2]]));
        }
        for j in 0..o.stairs.len() {
            let q = o.stairs[j];
            let len = o.stair_len(&q);
            let st = &mut o.streams[q.stream];
            if walled(st.form) {
                let pad = if st.form == 3 { 13.0 } else { 6.0 }; // (3: both sections about it)
                let (a, b) = (q.s - q.dir * 3.0, q.s + q.dir * (LANDING + len + 3.0));
                for (e, s) in st.secs.iter_mut().zip(&st.s) {
                    e.stair[q.side] |= *s > a.min(b) - pad && *s < a.max(b) + pad;
                }
            }
        }
        for (k, st) in o.streams.iter().enumerate() {
            for (i, q) in st.secs.windows(2).enumerate() {
                let (mut lo, mut hi) = ([f32::MAX; 2], [f32::MIN; 2]);
                for e in q {
                    for (sg, w) in [(-1.0, e.w[0]), (1.0, e.w[1])] {
                        for j in 0..2 {
                            let v = e.c[j] + e.n[j] * w * sg;
                            lo[j] = lo[j].min(v - 1.0);
                            hi[j] = hi[j].max(v + 1.0);
                        }
                    }
                }
                for c in cells(lo, hi) {
                    o.grid.entry(c).or_default().push((k as u16, i as u16));
                }
            }
        }
        let l: Vec<P2> = o.stairs.iter().map(|q| o.point(q.stream, q.s, (o.open_at(q.stream, q.s, q.side).0 + 1.0) * if q.side == 0 { -1.0 } else { 1.0 })).collect();
        o.landings = l;
        for (k, d) in o.decks.iter().enumerate() {
            let r = d.l.max(d.r) + 1.0;
            for (i, q) in d.pts.windows(2).enumerate() {
                let lo = [q[0][0].min(q[1][0]) - r, q[0][1].min(q[1][1]) - r];
                let hi = [q[0][0].max(q[1][0]) + r, q[0][1].max(q[1][1]) + r];
                for c in cells(lo, hi) {
                    o.dgrid.entry(c).or_default().push((k as u16, i as u16));
                }
            }
        }
        Some(o)
    }

    /// The flat numbers out of the committed json ("flat": [..]), for the check programs.
    pub fn flat_from_json(s: &str) -> Vec<f32> {
        let Some(a) = s.find("\"flat\":[") else { return Vec::new() };
        let b = s[a..].find(']').map_or(s.len(), |k| a + k);
        s[a + 8..b].split(',').filter_map(|v| v.trim().parse().ok()).collect()
    }

    /// Between which sections `p` lies and how far from the centreline: the point of the ruled
    /// surface through the sections, as the renderer draws it.
    pub fn at(&self, p: P2) -> Option<Hit> {
        self.near(p, 0.0)
    }

    /// As `at`, up to `pad` m past the channel's own width.
    fn near(&self, p: P2, pad: f32) -> Option<Hit> {
        let l = self.grid.get(&cell(p))?;
        let mut best: Option<(f32, Hit)> = None;
        for &(k, i) in l {
            let st = &self.streams[k as usize];
            let (a, b) = (&st.secs[i as usize], &st.secs[i as usize + 1]);
            // t with p on the line through the section at t: f(t) = cross(p - c(t), n(t)) = 0
            let f = |t: f32| {
                let c = [lerp(a.c[0], b.c[0], t), lerp(a.c[1], b.c[1], t)];
                let n = [lerp(a.n[0], b.n[0], t), lerp(a.n[1], b.n[1], t)];
                ((p[0] - c[0]) * n[1] - (p[1] - c[1]) * n[0], c, n)
            };
            let (f0, f1) = (f(0.0).0, f(1.0).0);
            if f0 * f1 > 0.0 {
                continue;
            }
            // (nearly linear; two steps of the secant)
            let (mut t0, mut t1, mut g0, mut g1) = (0.0f32, 1.0f32, f0, f1);
            let mut t = 0.0;
            for _ in 0..4 {
                let den = g1 - g0;
                t = if den.abs() < 1e-9 { t0 } else { (t0 - g0 * (t1 - t0) / den).clamp(0.0, 1.0) };
                let g = f(t).0;
                if g * g0 <= 0.0 {
                    t1 = t;
                    g1 = g;
                } else {
                    t0 = t;
                    g0 = g;
                }
                if g.abs() < 1e-3 {
                    break;
                }
            }
            let (_, c, n) = f(t);
            let d = ((p[0] - c[0]) * n[0] + (p[1] - c[1]) * n[1]) / (n[0] * n[0] + n[1] * n[1]).max(1e-6);
            let k2 = (d > 0.0) as usize;
            if d.abs() > lerp(a.w[k2], b.w[k2], t) + pad {
                continue;
            }
            let h = Hit { stream: k as usize, i: i as usize, t, s: lerp(st.s[i as usize], st.s[i as usize + 1], t), d };
            if best.map_or(true, |b| d.abs() < b.0) {
                best = Some((d.abs(), h));
            }
        }
        best.map(|b| b.1)
    }

    fn opening(&self, h: &Hit) -> f32 {
        let st = &self.streams[h.stream];
        let k = (h.d > 0.0) as usize;
        lerp(st.secs[h.i].o[k], st.secs[h.i + 1].o[k], h.t)
    }

    /// Height of the channel at a hit: the profile between the two sections, held level across
    /// although the screen lifts every point by the land under it (crate::terrain).
    fn height(&self, h: &Hit, p: P2, land: Option<&crate::terrain::Terrain>) -> f32 {
        let st = &self.streams[h.stream];
        let k = (h.d > 0.0) as usize;
        let (pa, pb) = (st.secs[h.i].profile(st.form, k), st.secs[h.i + 1].profile(st.form, k));
        let mut m = pa;
        for j in 0..P {
            for c in 0..2 {
                m[j][c] = lerp(pa[j][c], pb[j][c], h.t);
            }
        }
        let y = along(&m, h.d.abs());
        y + self.level(h, p, y, land)
    }

    fn level(&self, h: &Hit, p: P2, y: f32, land: Option<&crate::terrain::Terrain>) -> f32 {
        let Some(t) = land else { return 0.0 };
        let st = &self.streams[h.stream];
        let (qa, qb) = (&st.secs[h.i], &st.secs[h.i + 1]);
        let c = lerp(qa.land, qb.land, h.t);
        if st.form == 2 {
            // the floor lies level whatever the land does; the slope goes straight up to the street
            let k = (h.d > 0.0) as usize;
            let (pa, pb) = (qa.profile(2, k), qb.profile(2, k));
            let (d5, y5, w) = (lerp(pa[5][0], pb[5][0], h.t), lerp(pa[5][1], pb[5][1], h.t), lerp(pa[7][0], pb[7][0], h.t));
            let here = t.at(p[0], p[1]);
            let f = ((h.d.abs() - d5) / (w - d5).max(0.1)).clamp(0.0, 1.0);
            return if f <= 0.0 { c - here } else { lerp(c + y5, c + lerp(qa.edge[k], qb.edge[k], h.t), f) - here - y };
        }
        (c - t.at(p[0], p[1])).clamp(-2.0, 2.0) * (-y / 2.5).clamp(0.0, 1.0)
    }

    /// Terrace height at a place along a side.
    fn terrace(&self, stream: usize, s: f32, side: usize) -> Option<(f32, f32)> {
        let st = &self.streams[stream];
        let i = st.s.partition_point(|&v| v <= s).clamp(1, st.s.len() - 1) - 1;
        let t = ((s - st.s[i]) / (st.s[i + 1] - st.s[i]).max(1e-3)).clamp(0.0, 1.0);
        let (a, b) = (st.secs[i].profile(st.form, side), st.secs[i + 1].profile(st.form, side));
        Some((lerp(a[4][1], b[4][1], t), lerp(st.secs[i].o[side], st.secs[i + 1].o[side], t)))
    }

    /// Length of a stair's run beyond its landing (form 0).
    pub fn stair_len(&self, q: &Stair) -> f32 {
        self.terrace(q.stream, q.s, q.side).map_or(0.0, |t| -t.0 * RUN + REST)
    }

    /// Height of a stair along the wall `e` metres beyond its landing, for a drop of `y` (< 0).
    pub fn stair_y(y: f32, e: f32) -> f32 {
        let half = -y * RUN * 0.5;
        if e <= 0.0 {
            0.0
        } else if e < half {
            y * 0.5 * e / half
        } else if e < half + REST {
            y * 0.5
        } else {
            (y * 0.5 + y * 0.5 * (e - half - REST) / half).max(y)
        }
    }

    fn stair_at(&self, h: &Hit) -> Option<f32> {
        let k = (h.d > 0.0) as usize;
        for q in self.stairs.iter().filter(|q| q.stream == h.stream && q.side == k && walled(self.streams[q.stream].form)) {
            let e = (h.s - q.s) * q.dir - LANDING;
            if e < -2.0 * LANDING || e > 24.0 {
                continue;
            }
            let o = self.opening(h);
            let d = h.d.abs();
            if d > o + 0.05 || d < o - STAIR_IN {
                continue;
            }
            let (y, _) = self.terrace(q.stream, q.s + q.dir * (LANDING + e.max(0.0)), k)?;
            let (yt, _) = self.terrace(q.stream, q.s, k)?;
            if e <= -yt * RUN + REST {
                return Some(Self::stair_y(yt, e).max(y));
            }
        }
        None
    }

    /// The deck over `p`, if any.
    pub fn deck_at(&self, p: P2, pad: f32) -> Option<usize> {
        for &(k, i) in self.dgrid.get(&cell(p))? {
            let d = &self.decks[k as usize];
            let (a, b) = (d.pts[i as usize], d.pts[i as usize + 1]);
            let (c, _) = closest_on_segment(p, a, b);
            let left = (b[1] - a[1]) * (p[0] - a[0]) - (b[0] - a[0]) * (p[1] - a[1]) > 0.0;
            let w = if left { d.l } else { d.r } + pad;
            if w > 0.0 && dist2(c, p) < w * w {
                return Some(k as usize);
            }
        }
        None
    }

    /// No ground at street level at `p`: over the open channel, off every deck and landing.
    pub fn void(&self, p: P2) -> bool {
        self.at(p).is_some_and(|h| h.d.abs() < self.opening(&h) && self.deck_at(p, 0.0).is_none() && !self.stair_at(&h).is_some_and(|y| y > -0.45))
    }

    /// Inside an opening (a deck or not over it) by at least `inset`.
    pub fn in_opening(&self, p: P2, inset: f32) -> bool {
        self.near(p, (-inset).max(0.0)).is_some_and(|h| self.opening(&h) > 0.0 && h.d.abs() < self.opening(&h) - inset)
    }

    /// Within `r` of where a stair begins on the street.
    pub fn at_landing(&self, p: P2, r: f32) -> bool {
        self.landings.iter().any(|q| dist2(*q, p) < r * r)
    }

    /// Height of the channel under `p` whatever is above it (a stair counts).
    pub fn bed(&self, p: P2, land: Option<&crate::terrain::Terrain>) -> Option<f32> {
        let h = self.at(p)?;
        Some(self.stair_at(&h).unwrap_or_else(|| self.height(&h, p, land)))
    }

    /// As `bed`, without the stairs.
    pub fn ground(&self, p: P2, land: Option<&crate::terrain::Terrain>) -> Option<f32> {
        self.at(p).map(|h| self.height(&h, p, land))
    }

    /// The surface nearest `y` within `tol`.
    pub fn surface(&self, p: P2, y: f32, tol: f32, land: Option<&crate::terrain::Terrain>) -> Option<f32> {
        self.bed(p, land).filter(|b| (b - y).abs() <= tol)
    }

    /// How deep the water is over the bed at `p` (0: dry).
    pub fn wade(&self, p: P2, land: Option<&crate::terrain::Terrain>) -> f32 {
        let Some(h) = self.at(p) else { return 0.0 };
        let st = &self.streams[h.stream];
        let w = lerp(st.secs[h.i].water_y(), st.secs[h.i + 1].water_y(), h.t);
        let w = w + self.level(&h, p, w, land);
        (w - self.height(&h, p, land)).max(0.0)
    }

    /// A point of a stream's frame.
    pub fn point(&self, stream: usize, s: f32, d: f32) -> P2 {
        let st = &self.streams[stream];
        let i = st.s.partition_point(|&v| v <= s).clamp(1, st.s.len() - 1) - 1;
        let t = ((s - st.s[i]) / (st.s[i + 1] - st.s[i]).max(1e-3)).clamp(0.0, 1.0);
        let (a, b) = (&st.secs[i], &st.secs[i + 1]);
        [lerp(a.c[0], b.c[0], t) + lerp(a.n[0], b.n[0], t) * d, lerp(a.c[1], b.c[1], t) + lerp(a.n[1], b.n[1], t) * d]
    }

    /// Sections a..=b of a stream for the renderer, `SECTION` numbers each: x, z, normal, opening
    /// each side, wall each side, water level, then per side the profile (distance, height) x 8
    /// and the walk's edges (-1: none).
    pub fn sections(&self, stream: usize, a: usize, b: usize, land: Option<&crate::terrain::Terrain>) -> Vec<f32> {
        let mut o = Vec::new();
        let Some(st) = self.streams.get(stream) else { return o };
        for i in a..=b.min(st.secs.len() - 1) {
            let q = &st.secs[i];
            let wy = q.water_y();
            o.extend([q.c[0], q.c[1], q.n[0], q.n[1], q.o[0], q.o[1], q.w[0], q.w[1], wy + self.lift(stream, i, 0.0, wy, land)]);
            for k in 0..2 {
                let sg = if k == 0 { -1.0 } else { 1.0 };
                for [d, y] in q.profile(st.form, k) {
                    o.extend([d, y + self.lift(stream, i, d * sg, y, land)]);
                }
                let w = q.walk(st.form, k).unwrap_or([-1.0; 2]);
                o.extend(w);
            }
        }
        o
    }

    /// The levelling of `height` at section `i`, distance `d`.
    fn lift(&self, stream: usize, i: usize, d: f32, y: f32, land: Option<&crate::terrain::Terrain>) -> f32 {
        let q = &self.streams[stream].secs[i];
        let h = if i + 1 < self.streams[stream].secs.len() { Hit { stream, i, t: 0.0, s: 0.0, d } } else { Hit { stream, i: i - 1, t: 1.0, s: 0.0, d } };
        self.level(&h, [q.c[0] + q.n[0] * d, q.c[1] + q.n[1] * d], y, land)
    }

    /// The openings as a cut mask of n x n cells from (x0, z0): a signed distance to the edge over
    /// +-`range` m in a byte (128 the edge, more inside). Only the segments in `on` (stream << 16
    /// | segment) are cut: those the renderer has built.
    pub fn mask(&self, x0: f32, z0: f32, n: usize, c: f32, range: f32, on: &[u32]) -> Vec<u8> {
        let mut m = vec![0u8; n * n];
        for &q in on {
            let (k, i) = ((q >> 16) as usize, (q & 0xffff) as usize);
            let Some(st) = self.streams.get(k) else { continue };
            if i + 1 >= st.secs.len() {
                continue;
            }
            let (mut lo, mut hi) = ([f32::MAX; 2], [f32::MIN; 2]);
            for e in [&st.secs[i], &st.secs[i + 1]] {
                for (sg, w) in [(-1.0, e.o[0]), (1.0, e.o[1])] {
                    for j in 0..2 {
                        let v = e.c[j] + e.n[j] * (w + range) * sg;
                        lo[j] = lo[j].min(v);
                        hi[j] = hi[j].max(v);
                    }
                }
            }
            let ix = |v: f32, o: f32| ((v - o) / c).floor().clamp(0.0, n as f32) as usize;
            for zi in ix(lo[1], z0)..(ix(hi[1], z0) + 1).min(n) {
                for xi in ix(lo[0], x0)..(ix(hi[0], x0) + 1).min(n) {
                    let p = [x0 + (xi as f32 + 0.5) * c, z0 + (zi as f32 + 0.5) * c];
                    let (a, b) = (&st.secs[i], &st.secs[i + 1]);
                    // (the section line through p, as in `at`; past the segment's ends it stays off
                    // by `over`: its neighbour's cell, if that one is built)
                    let f = |t: f32| {
                        let c = [lerp(a.c[0], b.c[0], t), lerp(a.c[1], b.c[1], t)];
                        let n = [lerp(a.n[0], b.n[0], t), lerp(a.n[1], b.n[1], t)];
                        ((p[0] - c[0]) * n[1] - (p[1] - c[1]) * n[0], c, n)
                    };
                    let (f0, f1) = (f(0.0).0, f(1.0).0);
                    let mut t = if (f1 - f0).abs() < 1e-9 { 0.0 } else { (-f0 / (f1 - f0)).clamp(0.0, 1.0) };
                    let g = f(t).0;
                    let den = if g * f0 < 0.0 { (g - f0) / t.max(1e-6) } else { (f1 - g) / (1.0 - t).max(1e-6) };
                    if den.abs() > 1e-6 {
                        t = (t - g / den).clamp(0.0, 1.0);
                    }
                    let (over, ce, nn) = f(t);
                    let over = over.abs();
                    let d = (p[0] - ce[0]) * nn[0] + (p[1] - ce[1]) * nn[1];
                    let side = (d > 0.0) as usize;
                    // (at the stream's own ends to the headwall there, however coarse the cells: past it
                    // is ground, and nothing under it)
                    let len = dist2(a.c, b.c).sqrt();
                    let first = if i == 0 { t * len - if t == 0.0 { over } else { 0.0 } } else { f32::MAX };
                    let last = if i + 2 == st.secs.len() && !self.mouths.iter().any(|q| q.0 == k) { (1.0 - t) * len - if t == 1.0 { over } else { 0.0 } } else { f32::MAX };
                    let mut sd = (lerp(a.o[side], b.o[side], t) - d.abs()).min(0.75 * c - over).min(first).min(last);
                    if sd <= -range {
                        continue;
                    }
                    if let Some(l) = self.dgrid.get(&cell(p)) {
                        for &(k, i) in l {
                            let e = &self.decks[k as usize];
                            let (a, b) = (e.pts[i as usize], e.pts[i as usize + 1]);
                            let (q, _) = closest_on_segment(p, a, b);
                            let left = (b[1] - a[1]) * (p[0] - a[0]) - (b[0] - a[0]) * (p[1] - a[1]) > 0.0;
                            sd = sd.min(dist2(q, p).sqrt() - if left { e.l } else { e.r });
                        }
                    }
                    let v = (128.0 + sd / range * 127.0).clamp(0.0, 255.0) as u8;
                    let e = &mut m[zi * n + xi];
                    *e = (*e).max(v);
                }
            }
        }
        m
    }

    pub fn open_at(&self, stream: usize, s: f32, side: usize) -> (f32, f32) {
        let st = &self.streams[stream];
        let i = st.s.partition_point(|&v| v <= s).clamp(1, st.s.len() - 1) - 1;
        let t = ((s - st.s[i]) / (st.s[i + 1] - st.s[i]).max(1e-3)).clamp(0.0, 1.0);
        let (a, b) = (&st.secs[i], &st.secs[i + 1]);
        (lerp(a.o[side], b.o[side], t), lerp(a.w[side], b.w[side], t))
    }

    /// How far out a town brook's wall stands on a side.
    fn wall_foot(&self, stream: usize, s: f32, side: usize) -> f32 {
        let st = &self.streams[stream];
        let i = st.s.partition_point(|&v| v <= s).clamp(1, st.s.len() - 1) - 1;
        let t = ((s - st.s[i]) / (st.s[i + 1] - st.s[i]).max(1e-3)).clamp(0.0, 1.0);
        lerp(st.secs[i].profile(3, side)[6][0], st.secs[i + 1].profile(3, side)[6][0], t)
    }

    /// Take out of the map what stands in the openings: the footways and car parks' lanes down by the water (the
    /// crowd gets the terraces' own walks, `walks`), trees, small buildings.
    pub fn clear_map(&self, m: &mut MapData) -> [usize; 3] {
        let mut n = [0usize; 3];
        let have_ext = m.road_ext.len() == m.roads.len();
        let (roads, exts) = (std::mem::take(&mut m.roads), std::mem::take(&mut m.road_ext));
        for (i, r) in roads.into_iter().enumerate() {
            let e = exts.get(i).copied();
            let keep = |r, m: &mut MapData| {
                m.roads.push(r);
                if have_ext {
                    m.road_ext.push(e.unwrap());
                }
            };
            if !matches!(r.kind & !ONEWAY, road::FOOTWAY | road::SERVICE | road::PEDESTRIAN) || !r.pts.iter().any(|p| self.grid.contains_key(&cell(*p))) && r.pts.len() > 1 && !r.pts.windows(2).any(|s| self.in_opening([(s[0][0] + s[1][0]) * 0.5, (s[0][1] + s[1][1]) * 0.5], 0.0)) {
                keep(r, m);
                continue;
            }
            // pieces of the footway outside the openings or on a deck
            let mut fine: Vec<P2> = vec![r.pts[0]];
            for s in r.pts.windows(2) {
                let k = (dist2(s[0], s[1]).sqrt() / 2.0).ceil().max(1.0) as usize;
                for j in 1..=k {
                    let t = j as f32 / k as f32;
                    fine.push(if j == k { s[1] } else { [lerp(s[0][0], s[1][0], t), lerp(s[0][1], s[1][1], t)] });
                }
            }
            let out: Vec<bool> = fine.iter().map(|&p| self.in_opening(p, 0.0) && self.deck_at(p, 0.5).is_none()).collect();
            if !out.iter().any(|&b| b) {
                keep(r, m);
                continue;
            }
            n[0] += 1;
            let mut a = 0;
            while a < fine.len() {
                if out[a] {
                    a += 1;
                    continue;
                }
                let mut b = a;
                while b + 1 < fine.len() && !out[b + 1] {
                    b += 1;
                }
                if b - a >= 2 {
                    let mut q = r.clone();
                    q.pts = fine[a..=b].to_vec();
                    keep(q, m);
                }
                a = b + 1;
            }
        }
        let t0 = m.trees.len();
        m.trees.retain(|t| !self.in_opening([t.x, t.z], -0.6) && !self.at_landing([t.x, t.z], 1.6));
        n[1] = t0 - m.trees.len();
        let b0 = m.buildings.len();
        m.buildings.retain(|b| {
            let k = b.pts.len().max(1) as f32;
            let c = [b.pts.iter().map(|p| p[0]).sum::<f32>() / k, b.pts.iter().map(|p| p[1]).sum::<f32>() / k];
            !self.drop.iter().any(|d| (d[0] - c[0]).abs() < 0.8 && (d[1] - c[1]).abs() < 0.8)
        });
        n[2] = b0 - m.buildings.len();
        n
    }

    /// The walks on the terraces, for the crowd (points about 12 m apart, half width).
    pub fn walks(&self) -> Vec<(Vec<P2>, f32)> {
        let mut out = Vec::new();
        for st in &self.streams {
            for k in 0..2 {
                let sg = if k == 0 { -1.0 } else { 1.0 };
                let mut cur: Vec<P2> = Vec::new();
                for q in &st.secs {
                    match q.walk(st.form, k) {
                        Some([a, b]) => {
                            let d = (a + b) * 0.5 * sg;
                            cur.push([q.c[0] + q.n[0] * d, q.c[1] + q.n[1] * d]);
                        }
                        None => {
                            if cur.len() > 3 {
                                out.push((std::mem::take(&mut cur), 1.2));
                            }
                            cur.clear();
                        }
                    }
                }
                if cur.len() > 3 {
                    out.push((cur, 1.2));
                }
            }
        }
        out
    }

    /// A road in a cutting or an underpass beside a stream (모래내로 along 홍제천) keeps its walls:
    /// the channel's own wall under the street stops short of it.
    fn off_cuttings(&mut self, m: &MapData) {
        let mut cut: Vec<(usize, usize, usize, f32)> = Vec::new();
        for i in 0..m.roads.len() {
            let Some((pts, hs)) = m.road_profile(i) else { continue };
            if hs.iter().all(|h| *h > -0.5) {
                continue;
            }
            let w = m.roads[i].width * 0.5;
            for (q, h) in pts.windows(2).zip(hs.windows(2)) {
                let l = dist2(q[0], q[1]).sqrt().max(1e-3);
                let d = [(q[1][0] - q[0][0]) / l, (q[1][1] - q[0][1]) / l];
                let n = (l / 2.0).ceil() as usize;
                for j in 0..=n {
                    let t = j as f32 / n as f32;
                    if lerp(h[0], h[1], t) > -0.3 {
                        continue;
                    }
                    for sg in [-w, 0.0, w] {
                        let p = [lerp(q[0][0], q[1][0], t) - d[1] * sg, lerp(q[0][1], q[1][1], t) + d[0] * sg];
                        if let Some(h) = self.at(p) {
                            cut.push((h.stream, h.i, (h.d > 0.0) as usize, h.d.abs()));
                        }
                    }
                }
            }
        }
        for (k, i, side, d) in cut {
            let secs = &mut self.streams[k].secs;
            // (one crossing under the stream itself is left)
            if d < secs[i].o[side].min(secs[i + 1].o[side]) {
                continue;
            }
            for e in &mut secs[i..=i + 1] {
                e.w[side] = e.w[side].min((d - 0.7).max(e.o[side] + 0.1));
            }
        }
    }

    /// Is the parapet of stream `k` open between its points `i` and `i + 1` of `n` (1.5 m apart)?
    fn wade_in(&self, k: usize, i: usize, n: usize) -> bool {
        let st = &self.streams[k];
        st.form == 1 && i % 24 == 12 && st.secs[i * (st.secs.len() - 1) / n.max(1)].depth < 2.0
    }

    /// Those ways into a shallow brook: stream, distance along it.
    pub fn wade_ins(&self) -> Vec<(usize, f32)> {
        let mut out = Vec::new();
        for (k, st) in self.streams.iter().enumerate() {
            let total = st.s[st.s.len() - 1];
            let n = (total / 1.5).ceil() as usize;
            out.extend((0..n).filter(|&i| self.wade_in(k, i, n)).map(|i| (k, total * (i as f32 + 0.5) / n as f32)));
        }
        out
    }

    /// Everything solid: fills `columns`, `feet`, `parapets` and `low`, returns the street's part
    /// (parapets, stair rails) as obstacle boxes. `piers`: viaduct piers (centre, direction, half
    /// along, half across) that may stand in the bed.
    pub fn build_solids(&mut self, piers: &[(P2, P2, f32, f32)], m: &MapData) -> Vec<([P2; 4], f32)> {
        self.off_cuttings(m);
        let mut street = Vec::new();
        let mut segs: Vec<[P2; 2]> = Vec::new();
        let rail = |a: P2, b: P2, street: &mut Vec<([P2; 4], f32)>| {
            if let Some(q) = crate::geom::seg_box(a, b, 0.16) {
                street.push((q, PARAPET));
            }
        };
        let mut parapets = Vec::new();
        // carriageways near the streams: nothing stands on them
        let mut cw: FastMap<(i32, i32), Vec<(P2, P2, f32)>> = FastMap::default();
        for (i, r) in m.roads.iter().enumerate() {
            if r.kind & !ONEWAY == road::FOOTWAY {
                continue;
            }
            for s in r.pts.windows(2) {
                let w = r.width * 0.5 + 0.35;
                let (lo, hi) = ([s[0][0].min(s[1][0]) - w, s[0][1].min(s[1][1]) - w], [s[0][0].max(s[1][0]) + w, s[0][1].max(s[1][1]) + w]);
                for c in cells(lo, hi) {
                    if self.grid.contains_key(&c) && m.road_lift(i, s[0]) < 2.0 {
                        cw.entry(c).or_default().push((s[0], s[1], w));
                    }
                }
            }
        }
        let on_road = |p: P2| {
            cw.get(&cell(p)).is_some_and(|l| l.iter().any(|(a, b, w)| {
                let (c, _) = closest_on_segment(p, *a, *b);
                dist2(c, p) < w * w
            }))
        };
        for (k, st) in self.streams.iter().enumerate() {
            let total = *st.s.last().unwrap();
            for side in 0..2 {
                let sg = if side == 0 { -1.0 } else { 1.0 };
                // the retaining wall, and the stream's ends
                if walled(st.form) {
                    let n = (total / 2.0).ceil() as usize;
                    for i in 0..n {
                        let (s0, s1) = (total * i as f32 / n as f32, total * (i + 1) as f32 / n as f32);
                        let ((o, w), (_, w1)) = (self.open_at(k, s0, side), self.open_at(k, s1, side));
                        // (open where a stair's landing comes in right over the wall)
                        if w - o < 1.5 && self.stairs.iter().any(|q| q.stream == k && q.side == side && s1 > q.s - LANDING && s0 < q.s + LANDING) {
                            continue;
                        }
                        let (w, w1) = if st.form == 3 { (self.wall_foot(k, s0, side), self.wall_foot(k, s1, side)) } else { (w, w1) };
                        segs.push([self.point(k, s0, sg * w), self.point(k, s1, sg * w1)]);
                    }
                }
                let mouth = self.mouths.iter().find(|q| q.0 == k).map(|q| q.1[side]);
                for e in [&st.secs[0], &st.secs[st.secs.len() - 1]].iter().take(if mouth.is_some() { 1 } else { 2 }) {
                    segs.push([e.c, [e.c[0] + e.n[0] * e.w[side] * sg, e.c[1] + e.n[1] * e.w[side] * sg]]);
                }
                // the parapet along the opening, broken at decks and stairs
                let mut cur: Vec<P2> = Vec::new();
                let n = (total / 1.5).ceil() as usize;
                for i in 0..=n {
                    let s = total * i as f32 / n as f32;
                    let (o, _) = self.open_at(k, s, side);
                    let p = self.point(k, s, sg * (o + 0.16));
                    let gap = self.stairs.iter().any(|q| q.stream == k && q.side == side && (q.s - s).abs() < if walled(st.form) { LANDING } else { SLOPE_STAIR });
                    if o < 1.0 || gap || mouth.is_some_and(|m| s > m) || on_road(p) || self.deck_at(p, 0.1).is_some() {
                        if cur.len() > 1 {
                            parapets.push((0u8, std::mem::take(&mut cur)));
                        }
                        cur.clear();
                    } else {
                        cur.push(p);
                        // (a shallow brook in a park: a way in for people every 36 m, too narrow for a car)
                        if self.wade_in(k, i, n) && cur.len() > 1 {
                            parapets.push((0, std::mem::take(&mut cur)));
                        }
                    }
                }
                if cur.len() > 1 {
                    parapets.push((0, cur));
                }
                // columns under an overhanging street
                if st.form == 0 {
                    let mut s = 4.0;
                    while s < total - 4.0 {
                        let (o, w) = self.open_at(k, s, side);
                        if w - o > 3.0 {
                            let st2 = &st.secs[(s / total * (st.secs.len() - 1) as f32) as usize];
                            let yaw = (st2.n[0]).atan2(st2.n[1]);
                            self.columns.push([self.point(k, s, sg * (o + 1.3))[0], self.point(k, s, sg * (o + 1.3))[1], yaw, 0.45, 0.45, -0.9, 0.0]);
                            if w - o > 9.0 {
                                let d = sg * (o + 1.3 + (w - o) * 0.5);
                                self.columns.push([self.point(k, s, d)[0], self.point(k, s, d)[1], yaw, 0.45, 0.45, -0.9, 0.0]);
                            }
                        }
                        s += 8.0;
                    }
                }
            }
        }
        // stairs along the wall: rails for the street, sides for whoever is below
        for q in &self.stairs {
            let st = &self.streams[q.stream];
            let sg = if q.side == 0 { -1.0 } else { 1.0 };
            if !walled(st.form) {
                continue;
            }
            let len = self.stair_len(q);
            let at = |e: f32, inn: f32| {
                let s = q.s + q.dir * (LANDING + e);
                let (o, _) = self.open_at(q.stream, s, q.side);
                self.point(q.stream, s, sg * (o - inn))
            };
            let n = ((len + 2.0 * LANDING) / 3.0).ceil() as usize;
            for j in 0..n {
                let (e0, e1) = (lerp(-2.0 * LANDING, len, j as f32 / n as f32), lerp(-2.0 * LANDING, len, (j + 1) as f32 / n as f32));
                let (a, b) = (at(e0, STAIR_IN), at(e1, STAIR_IN));
                segs.push([a, b]);
                rail(a, b, &mut street);
                if e1 > 0.0 {
                    let (a, b) = (at(e0.max(0.0), STAIR_OUT), at(e1, STAIR_OUT));
                    segs.push([a, b]);
                }
            }
            let (a, b) = (at(-2.0 * LANDING, STAIR_IN), at(-2.0 * LANDING, STAIR_OUT));
            segs.push([a, b]);
            rail(a, b, &mut street);
        }
        // the decks' parapets and the piers under them
        for (di, d) in self.decks.iter().enumerate() {
            let st = &self.streams[d.stream];
            let line = |off: f32| -> Vec<P2> {
                let mut out = Vec::new();
                for (i, s) in d.pts.windows(2).enumerate() {
                    let l = dist2(s[0], s[1]).sqrt().max(1e-3);
                    let nn = [(s[1][1] - s[0][1]) / l * off, -(s[1][0] - s[0][0]) / l * off];
                    let k = (l / 1.5).ceil() as usize;
                    for j in (if i == 0 { 0 } else { 1 })..=k {
                        let t = j as f32 / k as f32;
                        out.push([lerp(s[0][0], s[1][0], t) + nn[0], lerp(s[0][1], s[1][1], t) + nn[1]]);
                    }
                }
                out
            };
            if d.kind != 2 {
                for off in [d.l, -d.r] {
                    let mut cur: Vec<P2> = Vec::new();
                    for p in line(off - 0.1 * off.signum()) {
                        let other = self.deck_at(p, 0.0).is_some_and(|k| k != di) || self.decks.iter().enumerate().any(|(k, e)| k != di && e.kind != 1 && e.pts.windows(2).any(|s| {
                            let (c, _) = closest_on_segment(p, s[0], s[1]);
                            dist2(c, p).sqrt() < e.l.min(e.r) - 0.1
                        }));
                        if self.in_opening(p, -0.3) && !other && !on_road(p) {
                            cur.push(p);
                        } else {
                            if cur.len() > 1 {
                                parapets.push((1, std::mem::take(&mut cur)));
                            }
                            cur.clear();
                        }
                    }
                    if cur.len() > 1 {
                        parapets.push((1, cur));
                    }
                }
                // (a landing under a station's exit ends over the channel)
                let n = d.pts.len();
                for (a, b) in [(d.pts[0], d.pts[1]), (d.pts[n - 1], d.pts[n - 2])] {
                    if d.kind == 1 && self.in_opening(a, 1.0) {
                        let l = dist2(a, b).sqrt().max(1e-3);
                        let u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
                        let q = |w: f32| [a[0] + u[0] * 0.1 + u[1] * w, a[1] + u[1] * 0.1 - u[0] * w];
                        parapets.push((1, vec![q(-d.l), q(d.l)]));
                    }
                }
            }
            // two rows of columns on the terraces' inner edges, more over a wide floor
            let mut last = 13.0f32; // (metres since the last row)
            for (i, s) in d.pts.windows(2).enumerate() {
                let _ = i;
                let l = dist2(s[0], s[1]).sqrt().max(1e-3);
                let u = [(s[1][0] - s[0][0]) / l, (s[1][1] - s[0][1]) / l];
                let k = (l / 0.5).ceil() as usize;
                let mut was: Option<f32> = None;
                for j in 0..=k {
                    let t = j as f32 / k as f32;
                    let p = [lerp(s[0][0], s[1][0], t), lerp(s[0][1], s[1][1], t)];
                    let Some(h) = self.at(p) else { continue };
                    let low = lerp(st.secs[h.i.min(st.secs.len() - 1)].low, st.secs[(h.i + 1).min(st.secs.len() - 1)].low, h.t);
                    let g = h.d.abs() - low - 0.2;
                    last += l / k as f32;
                    let wide = st.form == 2 && h.d.abs() > low + 3.0 && last > 26.0 && self.in_opening(p, 6.0);
                    if h.stream == d.stream && (wide || was.is_some_and(|w| w * g < 0.0)) {
                        last = 0.0;
                        let yaw = u[0].atan2(u[1]);
                        let m = ((d.l + d.r) / 5.5).ceil().max(1.0) as usize;
                        for q in 0..m {
                            let off = d.l - (d.l + d.r) * (q as f32 + 0.5) / m as f32;
                            self.columns.push([p[0] + u[1] * off, p[1] - u[0] * off, yaw, 0.55, 0.55, -1.0, 1.0 + d.kind as f32]);
                        }
                    }
                    was = Some(g);
                }
            }
        }
        for (p, dir, a, b) in piers {
            if self.at(*p).is_some() {
                self.feet.push([p[0], p[1], dir[0].atan2(dir[1]), *b, *a]);
            }
        }
        for (_, p) in &parapets {
            for (a, b) in crate::geom::straight_runs(p, 0.1, 18.0) {
                rail(p[a], p[b], &mut street);
            }
        }
        let boxes = self.columns.iter().map(|c| [c[0], c[1], c[2], c[3], c[4]]).chain(self.feet.iter().copied());
        for [x, z, yaw, hx, hz] in boxes {
            let (s, c) = yaw.sin_cos();
            let q = |u: f32, v: f32| [x + u * hx * c + v * hz * s, z - u * hx * s + v * hz * c];
            let k = [q(-1.0, -1.0), q(1.0, -1.0), q(1.0, 1.0), q(-1.0, 1.0)];
            for i in 0..4 {
                segs.push([k[i], k[(i + 1) % 4]]);
            }
        }
        self.trees = self.wood();
        for t in &self.trees {
            let r = 0.24;
            let k = [[t[0] - r, t[1] - r], [t[0] + r, t[1] - r], [t[0] + r, t[1] + r], [t[0] - r, t[1] + r]];
            for i in 0..4 {
                segs.push([k[i], k[(i + 1) % 4]]);
            }
        }
        let hs = vec![0.0; segs.len()];
        self.low = Some(SegGrid::from_segments(&segs, &hs, 8.0));
        self.parapets = parapets;
        street
    }

    /// The wood of the wide valleys: willows on a jittered 7.5 m grid of the world with clearings
    /// between, off the water, the walks, the bridges and the piers; a row of poplars beside the
    /// walks here and there. Places by a hash of the ground, so nothing else moves them.
    fn wood(&self) -> Vec<[f32; 5]> {
        const C: f32 = 7.5;
        let hash = |x: i32, z: i32, s: u32| {
            let mut h = (x as u32).wrapping_mul(374761393) ^ (z as u32).wrapping_mul(668265263) ^ s.wrapping_mul(1274126177);
            h = (h ^ (h >> 13)).wrapping_mul(1274126177);
            ((h ^ (h >> 16)) & 0xffffff) as f32 / 16777216.0
        };
        // (smooth noise with cells of `c` m)
        let noise = |p: P2, c: f32, s: u32| {
            let (x, z) = (p[0] / c, p[1] / c);
            let (i, j) = (x.floor(), z.floor());
            let e = |t: f32| t * t * (3.0 - 2.0 * t);
            let (u, v) = (e(x - i), e(z - j));
            let q = |a: i32, b: i32| hash(i as i32 + a, j as i32 + b, s);
            lerp(lerp(q(0, 0), q(1, 0), u), lerp(q(0, 1), q(1, 1), u), v)
        };
        let clear = |p: P2| {
            self.deck_at(p, 3.0).is_none()
                && !self.at_landing(p, 5.0)
                && !self.columns.iter().map(|c| [c[0], c[1]]).chain(self.feet.iter().map(|c| [c[0], c[1]])).any(|c| dist2(c, p) < 9.0)
        };
        let mut out = Vec::new();
        // the town brook: a willow on the planted strip between the walk and the water here and there,
        // past the paved banks by the square
        for (k, st) in self.streams.iter().enumerate().filter(|(_, s)| s.form == 3) {
            for i in 28..(st.s[st.s.len() - 1] / 11.0) as i32 {
                let s = (i as f32 + 0.5 * hash(i, 0, 21)) * 11.0;
                let side = (hash(i, 1, 22) < 0.5) as usize;
                let j = st.s.partition_point(|&v| v <= s).clamp(1, st.s.len() - 1) - 1;
                let p = self.point(k, s, (st.secs[j].low - 0.35) * if side == 0 { -1.0 } else { 1.0 });
                if hash(i, 2, 23) < 0.45 && self.in_opening(p, 3.0) && clear(p) && !self.stones.iter().any(|q| q.0 == k && (q.1 - s).abs() < 5.0) {
                    out.push([p[0], p[1], 3.6 + 2.8 * hash(i, 3, 24), 0.0, hash(i, 4, 25)]);
                }
            }
        }
        for (k, st) in self.streams.iter().enumerate().filter(|(_, s)| s.form == 2) {
            let mut seen: std::collections::HashSet<(i32, i32)> = Default::default();
            for q in &st.secs {
                let m = (q.o[0].max(q.o[1]) / C).ceil() as i32;
                let (ci, cj) = ((q.c[0] / C).floor() as i32, (q.c[1] / C).floor() as i32);
                for i in ci - m..=ci + m {
                    for j in cj - m..=cj + m {
                        if !seen.insert((i, j)) {
                            continue;
                        }
                        let p = [(i as f32 + 0.15 + 0.7 * hash(i, j, 1)) * C, (j as f32 + 0.15 + 0.7 * hash(i, j, 2)) * C];
                        let Some(h) = self.at(p).filter(|h| h.stream == k) else { continue };
                        let (a, b) = (&st.secs[h.i], &st.secs[h.i + 1]);
                        let (side, d) = ((h.d > 0.0) as usize, h.d.abs());
                        let low = lerp(a.low, b.low, h.t);
                        if d < low + 0.5 || d > self.opening(&h) - 2.5 {
                            continue;
                        }
                        if let (Some(u), Some(v)) = (a.walk(2, side), b.walk(2, side)) {
                            if d > lerp(u[0], v[0], h.t) - 1.6 && d < lerp(u[1], v[1], h.t) + 1.6 {
                                continue;
                            }
                        }
                        // (dense by the brook, glades of grass and reed further off)
                        let n = noise(p, 34.0, 5);
                        if hash(i, j, 3) > 1.25 - 1.5 * (n - 0.3).max(0.0) * ((d - low) / 25.0).clamp(0.3, 1.0) || n > 0.8 && d > low + 8.0 || !clear(p) {
                            continue;
                        }
                        // (old ones and young ones; in places only low willow scrub, some of it left out)
                        let e = hash(i, j, 4);
                        let tall = if noise(p, 23.0, 7) > 0.6 {
                            if hash(i, j, 10) < 0.35 {
                                continue;
                            }
                            2.6 + 1.8 * e
                        } else {
                            5.5 + 8.5 * e.powf(1.6)
                        };
                        out.push([p[0], p[1], tall, 0.0, hash(i, j, 6)]);
                    }
                }
            }
            // poplars in a row outside the walk, over stretches
            for side in 0..2 {
                let sg = if side == 0 { -1.0 } else { 1.0 };
                for i in 1..(st.s[st.s.len() - 1] / 6.0) as i32 {
                    let s = i as f32 * 6.0;
                    let j = st.s.partition_point(|&v| v <= s).clamp(1, st.s.len() - 1) - 1;
                    let Some(w) = st.secs[j].walk(2, side) else { continue };
                    let p = self.point(k, s, sg * (w[1] + 2.2));
                    if noise(p, 160.0, 9 + side as u32) < 0.52 || !self.in_opening(p, 6.0) || !clear(p) {
                        continue;
                    }
                    let e = hash(p[0] as i32, p[1] as i32, 8);
                    out.push([p[0], p[1], 12.0 + 5.0 * e, 1.0, e]);
                }
            }
        }
        out
    }

    /// A station's shaft that goes down through a channel (subway.rs `shaft`: from the elevated
    /// hall to the line under the bed) stands in it in a box of concrete: walls (kind 4 columns to
    /// the street) and a lid (kind 5) from where its own roof has gone under the street.
    pub fn add_shafts(&mut self, spaces: &[crate::subway::Space]) {
        let mut segs = Vec::new();
        for s in spaces.iter().filter(|s| s.kind == crate::subway::CORRIDOR && s.y0 < -1.0 && s.y1 == 0.0) {
            let wet = |z: f32| self.in_opening(s.world([0.0, z]), 0.0);
            if !wet(-s.hz) && !wet(s.hz) {
                continue;
            }
            const T: f32 = 0.15;
            let (hx, hz) = (s.hx + 2.0 * T, s.hz + 2.0 * T);
            for (c, a, b) in [([-hx + T, 0.0], T, hz), ([hx - T, 0.0], T, hz), ([0.0, -hz + T], hx, T), ([0.0, hz - T], hx, T)] {
                let c = s.world(c);
                self.columns.push([c[0], c[1], s.yaw, a, b, 0.05, 4.0]);
            }
            let hole = (s.clear * 2.0 * s.hz / (s.y1 - s.y0)).min(s.hz * 2.0);
            let c = s.world([0.0, -hole * 0.5]);
            self.columns.push([c[0], c[1], s.yaw, hx, s.hz - hole * 0.5, 0.05, 5.0]);
            let k = [s.world([-hx, -hz]), s.world([hx, -hz]), s.world([hx, hz]), s.world([-hx, hz])];
            segs.extend((0..4).map(|i| [k[i], k[(i + 1) % 4]]));
        }
        if let (Some(g), false) = (&self.low, segs.is_empty()) {
            segs.extend(g.segs.iter().copied());
            self.low = Some(SegGrid::from_segments(&segs, &vec![0.0; segs.len()], 8.0));
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    /// A straight stream along +x, 80 m, wall form, streets overhanging the +n side by 10 m.
    fn stream() -> Channels {
        let mut f = vec![1.0, 0.0, 9.0];
        for i in 0..9 {
            f.extend([i as f32 * 10.0, 0.0, 0.0, 1.0, 18.0, 18.0, 18.0, 28.0, 7.0, 1.2, 9.0, 4.0, 0.4]);
        }
        f.extend([1.0, 0.0, 0.0, 4.0, 4.0, 2.0, 20.0, -20.0, 20.0, 20.0]); // a road across at x = 20
        f.extend([1.0, 0.0, 40.0, 1.0, 1.0]); // a stair on the +n side at s = 40, down toward +s
        f.extend([0.0, 0.0]);
        let mut c = Channels::new(&f, None).unwrap();
        c.build_solids(&[([60.0, 0.0], [1.0, 0.0], 1.2, 0.9)], &MapData::default());
        c
    }

    #[test]
    fn section_goes_down_from_the_street_to_the_water() {
        let c = stream();
        assert!((c.bed([50.0, 0.0], None).unwrap() + 7.0).abs() < 1e-3);
        assert!(c.wade([50.0, 0.0], None) > 0.2);
        let terr = c.bed([50.0, -12.0], None).unwrap();
        assert!((-5.6..-5.2).contains(&terr), "{terr}");
        assert_eq!(c.wade([50.0, -12.0], None), 0.0);
        assert!(c.bed([50.0, 30.0], None).is_none());
        // under the street: the bed goes on, but there is ground over it
        assert!(c.bed([50.0, 22.0], None).is_some() && !c.void([50.0, 22.0]));
        assert!(c.void([50.0, 5.0]) && !c.void([20.0, 5.0]));
    }

    #[test]
    fn a_stair_leads_from_the_street_to_the_terrace() {
        let c = stream();
        let mut y = 0.0f32;
        let mut x = 40.0;
        while x < 55.0 {
            let h = c.bed([x, 16.6], None).unwrap();
            assert!((h - y).abs() < 0.25, "step of {} at {x}", h - y);
            y = h;
            x += 0.2;
        }
        assert!((-5.6..-5.2).contains(&y), "{y}");
        // the parapet along the opening is open at the landing only
        assert!(!c.parapets.iter().any(|(_, p)| p.iter().any(|q| q[1] > 17.0 && (q[0] - 40.0).abs() < 1.0)));
        assert!(c.parapets.iter().any(|(_, p)| p.iter().any(|q| q[1] > 17.0 && (q[0] - 45.0).abs() < 1.0)));
    }

    #[test]
    fn solids_stand_in_the_bed() {
        let c = stream();
        assert!(!c.columns.is_empty() && c.feet.len() == 1);
        let mut p = [60.0, 1.0];
        c.low.as_ref().unwrap().resolve(&mut p, 0.4);
        assert!(p[1] > 1.2);
    }
}
