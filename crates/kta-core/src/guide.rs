//! Road-surface colour guide lines (노면색깔유도선, 도로교통법 시행규칙 별표 6 525의3; 경찰청
//! 교통노면표시 설치·관리 업무편람 2023 제3장 27절) at the junctions where street photos show
//! them (docs/implementation-plan.md 2026-12-18 (71)).
//!
//! A band is 0.48 m wide on the centre of a lane. Outside a junction it is solid with a white
//! chevron (45 deg to the band's edges, 90 deg inside, 0.40 m stroke, as wide as the band) every
//! 3.0 m on roads of 50 km/h or less (4.0 m for 60-70, 5.0 m for 80-90, 6.5 m above); it starts
//! with a 45 deg point and ends with a 45 deg notch. Inside the junction it is dashed (3.0 m paint,
//! 1.2 m gap) along the cubic the traffic drives (render/traffic.ts joins lane ends the same way).
//! Where a direction arrow sits in the lane, the band leaves it 1.0 m before and after, with
//! straight ends, and the first chevron after it is 0.40 m on. Bands stop short of stop lines,
//! leave crosswalks clear and never run along a median bus lane.
//!
//! Each site is a list of bands; a band is a list of legs, each a point on a carriageway
//! (lat/lon, the bearing of travel, the lane counted from the left of travel). The first leg's
//! band starts `lead` before its stop line (or right after the junction behind it), each later
//! leg is reached through a junction, and the last runs `tail` metres (at most to its stop line).
//! A band of one leg runs from `lead` before its point to `tail` after it.
//! The output is lane-mark decals (crate::lanes::STRIDE floats, tiles crate::lanes::tile::GUIDE_*)
//! by streaming cell, drawn with the other lane marks by render/lanemarks.ts.

use crate::data::{road, MapData, ONEWAY};
use crate::geom::{closest_on_segment, dist2, P2};
use crate::lanes::{self, tile, Crossings, Joints, Walk};
use crate::stream::{CellIndex, Key, CELL};

/// World origin (tools/world/areas.py ORIGIN, 홍대입구역) and the tools' projection.
const ORIGIN: (f64, f64) = (37.5572933, 126.9254895);

/// Game x, z of a WGS 84 point (tools/world/areas.py `xz`).
pub fn xz(lat: f64, lon: f64) -> P2 {
    let kx = 111320.0 * ORIGIN.0.to_radians().cos();
    [((lon - ORIGIN.1) * kx) as f32, (-(lat - ORIGIN.0) * 110574.0) as f32]
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Status {
    /// Seen in street-level photos (Mapillary): place, lanes and turn matched to them.
    Confirmed,
    /// On the city's list only: placed from the junction's geometry.
    Estimated,
}

pub struct Leg {
    pub lat: f64,
    pub lon: f64,
    /// Bearing of travel, degrees clockwise from north.
    pub bearing: f32,
    /// Lane counted from the left of travel (0: next to the centre line or median).
    pub lane: u8,
}

pub struct Band {
    pub legs: &'static [Leg],
    /// Light green (a second direction, or the band that joins another); pink otherwise.
    pub green: bool,
    /// Band length before the first stop line (m), cut at the junction behind.
    pub lead: f32,
    /// Band length after the last junction (m), cut at the next stop line.
    pub tail: f32,
}

pub struct Site {
    pub name: &'static str,
    pub status: Status,
    /// Speed limit of the approach (km/h): sets the chevron spacing.
    pub limit: u8,
    pub bands: &'static [Band],
}

const fn leg(lat: f64, lon: f64, bearing: f32, lane: u8) -> Leg {
    Leg { lat, lon, bearing, lane }
}

/// Guide-line sites inside the map. Photos: Mapillary images by id in the doc (71); the
/// research summary lists the city's other sites (숭례문, 한국은행 앞, 녹사평역, 영등포로터리,
/// 서빙고 신동아쇼핑, 원남·혜화동 outside the map), not placed: without a photo neither the
/// approach nor the lanes could be told from the junction alone.
pub const SITES: &[Site] = &[
    // 서울역 교차로, 한강대로 northbound: the sign over the approach gives 염천교 lanes 1-3,
    // 숭례문 4-6, 퇴계로 7; the band runs in the leftmost straight-on lane through the 퇴계로
    // junction and the 서울역 junction (photos 1087831942568406, 931983604728398).
    Site {
        name: "서울역 교차로 (한강대로 북행)",
        status: Status::Confirmed,
        limit: 50,
        bands: &[Band { legs: &[leg(37.555032, 126.973088, 0.0, 2), leg(37.556172, 126.973119, 6.0, 0), leg(37.556796, 126.972913, 350.0, 0)], green: false, lead: 80.0, tail: 30.0 }],
    },
    // 삼각지 교차로 (서울지방보훈청 앞): from 한강대로 southbound the two lanes beside the bus lane
    // turn left into 이태원로 eastbound, one band each, on into 이태원로's lanes (photos
    // 222864430352536, 1291160678136009, 1709299256150598, 1398279460968300).
    Site {
        name: "삼각지 교차로 (보훈청 앞)",
        status: Status::Confirmed,
        limit: 50,
        bands: &[
            Band { legs: &[leg(37.535914, 126.973936, 207.0, 0), leg(37.535360, 126.974420, 122.0, 0)], green: false, lead: 50.0, tail: 45.0 },
            Band { legs: &[leg(37.535914, 126.973936, 207.0, 1), leg(37.535360, 126.974420, 122.0, 1)], green: false, lead: 50.0, tail: 45.0 },
        ],
    },
    // 삼일대로 northbound between 마른내로 and 을지로 (명동성당 교차로 북쪽): a band in the lane
    // beside the median bus lane on through 을지로, and one from 마른내로's right turn into the
    // next lane (photos 1064295865531296, 653103520698485, 985990060313206, 972626835001473).
    Site {
        name: "삼일대로 명동 (마른내로~을지로)",
        status: Status::Confirmed,
        limit: 50,
        bands: &[
            // (from right after 마른내로: the photos show it there)
            Band { legs: &[leg(37.565252, 126.987780, 358.0, 0), leg(37.566337, 126.987666, 358.0, 0)], green: false, lead: 200.0, tail: 25.0 },
            Band { legs: &[leg(37.564625, 126.988165, 282.0, 0), leg(37.565252, 126.987780, 358.0, 1)], green: false, lead: 30.0, tail: 60.0 },
        ],
    },
    // 세종대로 northbound out of the junction at 숭례문: one light green band in each of the three
    // lanes nearest the centre, from the crossing to about 25 m on, where the 50s are painted
    // (photos 1310916950198046, 626914213600792, 1154430506142904; what leads into it was not seen).
    Site {
        name: "숭례문 교차로 (세종대로 북행)",
        status: Status::Confirmed,
        limit: 50,
        bands: &[
            Band { legs: &[leg(37.560847, 126.975775, 17.0, 0)], green: true, lead: 0.0, tail: 23.0 },
            Band { legs: &[leg(37.560847, 126.975775, 17.0, 1)], green: true, lead: 0.0, tail: 23.0 },
            Band { legs: &[leg(37.560847, 126.975775, 17.0, 2)], green: true, lead: 0.0, tail: 23.0 },
        ],
    },
];

pub const WIDTH: f32 = 0.48;
/// Decal piece holding one chevron (the chevron itself is 0.64 m deep: 0.40 m stroke + the
/// 0.24 m its point stands out on a 0.48 m band); the atlas slot is drawn to this length.
pub const CHEVRON_PIECE: f32 = 0.8;
/// Start and end pieces (45 deg point / notch: 0.24 m on a 0.48 m band).
pub const END_PIECE: f32 = 0.6;
pub const DASH: f32 = 3.0;
pub const DASH_GAP: f32 = 1.2;
/// Clear length before and after a direction arrow, and the first chevron after a restart.
const ARROW_CLEAR: f32 = 1.0;
const FIRST_CHEVRON: f32 = 0.4;

/// Chevron spacing by the approach's speed limit (편람 표 3-4), start to start.
pub fn spacing(limit: u8) -> f32 {
    match limit {
        0..=50 => 3.0,
        51..=70 => 4.0,
        71..=90 => 5.0,
        _ => 6.5,
    }
}

fn near_ids(ix: &CellIndex, p: P2, r: f32) -> Vec<u32> {
    let mut v = Vec::new();
    let (x0, x1) = (((p[0] - r) / CELL).floor() as i32, ((p[0] + r) / CELL).floor() as i32);
    let (z0, z1) = (((p[1] - r) / CELL).floor() as i32, ((p[1] + r) / CELL).floor() as i32);
    for cz in z0..=z1 {
        for cx in x0..=x1 {
            if let Some(ids) = ix.roads.get(&(cx, cz)) {
                v.extend_from_slice(ids);
            }
        }
    }
    v.sort_unstable();
    v.dedup();
    v
}

/// Offset (left of the road's point order) of lane `k` from the left of travel.
fn lane_off(m: &MapData, i: usize, fwd: bool, k: u8) -> f32 {
    let pl = lanes::plan(m, i);
    let half = m.roads[i].width * 0.5;
    if m.roads[i].kind & ONEWAY != 0 {
        let k = k.min(pl.fwd.max(1) - 1) as f32;
        half - pl.margin - (k + 0.5) * pl.lane_w
    } else if fwd {
        -(pl.gap * 0.5 + (k.min(pl.fwd.max(1) - 1) as f32 + 0.5) * pl.lane_w)
    } else {
        pl.gap * 0.5 + (k.min(pl.back.max(1) - 1) as f32 + 0.5) * pl.lane_w
    }
}

/// One lane followed through plain joints (degree 2) in the direction of travel.
struct Run<'a> {
    m: &'a MapData,
    /// (road, travelled along its point order, walk, lane offset, start along the run)
    pieces: Vec<(usize, bool, Walk<'a>, f32, f32)>,
    len: f32,
}

impl<'a> Run<'a> {
    /// Lane centre at `s` along the run: point, unit tangent of travel, surface height, road.
    fn at(&self, s: f32) -> (P2, P2, f32, usize) {
        let s = s.clamp(0.0, self.len);
        let k = self.pieces.iter().rposition(|p| p.4 <= s).unwrap_or(0);
        let (i, fwd, w, off, s0) = (&self.pieces[k].0, self.pieces[k].1, &self.pieces[k].2, self.pieces[k].3, self.pieces[k].4);
        let local = s - s0;
        let (p, t, y) = w.off(if fwd { local } else { w.len() - local }, off);
        (p, if fwd { t } else { [-t[0], -t[1]] }, y, *i)
    }

    /// Travel end of the last piece / start of the first: (vertex, is a junction).
    fn end_vertex(&self, j: &Joints, last: bool) -> (P2, bool) {
        let (i, fwd) = if last { (self.pieces[self.pieces.len() - 1].0, self.pieces[self.pieces.len() - 1].1) } else { (self.pieces[0].0, self.pieces[0].1) };
        let pts = &self.m.roads[i].pts;
        let v = if fwd == last { pts[pts.len() - 1] } else { pts[0] };
        (v, j.degree(v) >= 3)
    }
}

/// The marked carriageway at `p` driven along `bearing`, as a run around it, and `p`'s place on it.
fn run_at<'a>(m: &'a MapData, ix: &CellIndex, j: &Joints, p: P2, bearing: f32, lane: u8) -> Option<(Run<'a>, f32)> {
    let b = [bearing.to_radians().sin(), -bearing.to_radians().cos()];
    let mut best: Option<(f32, usize, bool, f32)> = None;
    for ri in near_ids(ix, p, 40.0) {
        let i = ri as usize;
        let r = &m.roads[i];
        if !lanes::marked(r.kind) || r.pts.len() < 2 {
            continue;
        }
        let mut acc = 0.0;
        for s in r.pts.windows(2) {
            let l = dist2(s[0], s[1]).sqrt().max(1e-4);
            let (q, u) = closest_on_segment(p, s[0], s[1]);
            let d = dist2(p, q).sqrt();
            let dot = ((s[1][0] - s[0][0]) * b[0] + (s[1][1] - s[0][1]) * b[1]) / l;
            let fwd = dot > 0.0;
            if d <= r.width * 0.5 + 4.0 && dot.abs() > 0.6 && (fwd || r.kind & ONEWAY == 0) && best.map_or(true, |bb| d < bb.0) {
                best = Some((d, i, fwd, acc + u * l));
            }
            acc += l;
        }
    }
    let (_, i0, fwd0, s_on) = best?;
    let mut list = vec![(i0, fwd0)];
    // follow plain joints: forward (up to 600 m) and back (up to 250 m)
    for ahead in [true, false] {
        let mut total = 0.0;
        for _ in 0..16 {
            let (i, fwd) = if ahead { *list.last().unwrap() } else { list[0] };
            let pts = &m.roads[i].pts;
            total += Walk::new(m, i).len();
            if total > if ahead { 600.0 } else { 250.0 } {
                break;
            }
            let v = if fwd == ahead { pts[pts.len() - 1] } else { pts[0] };
            if j.degree(v) != 2 {
                break;
            }
            let Some(&(o, starts)) = j.ends_at(v).iter().find(|&&(o, _)| o as usize != i) else { break };
            let o = o as usize;
            // ahead: travel away from v (along the order if it starts there); behind: into v
            let ofwd = if ahead { starts } else { !starts };
            if !lanes::marked(m.roads[o].kind) || (!ofwd && m.roads[o].kind & ONEWAY != 0) || list.iter().any(|&(x, _)| x == o) {
                break;
            }
            if ahead {
                list.push((o, ofwd));
            } else {
                list.insert(0, (o, ofwd));
            }
        }
    }
    let mut pieces = Vec::new();
    let mut s = 0.0;
    let mut at_p = 0.0;
    for (i, fwd) in list {
        let w = Walk::new(m, i);
        let l = w.len();
        if i == i0 {
            at_p = s + if fwd { s_on } else { l - s_on };
        }
        pieces.push((i, fwd, w, lane_off(m, i, fwd, lane), s));
        s += l;
    }
    Some((Run { m, pieces, len: s }, at_p))
}

/// Whether the lane point at `s` lies where another marked carriageway crosses the run.
fn crossed(run: &Run, c: &Crossings, s: f32) -> bool {
    let (p, t, y, i) = run.at(s);
    c.crossed(i as u32, p, y, t)
}

/// Stop line ahead of `from`: at the painted one (crate::lanes) where the run ends in the
/// junction, else 5 m before the first crossing carriageway.
fn stop_ahead(run: &Run, j: &Joints, c: &Crossings, from: f32) -> Option<f32> {
    let mut s = from;
    let mut hit = None;
    while s < run.len {
        if crossed(run, c, s) {
            hit = Some(s);
            break;
        }
        s += 1.0;
    }
    let (_, junction) = run.end_vertex(j, true);
    let by_end = junction.then(|| {
        let (i, fwd, w, ..) = &run.pieces[run.pieces.len() - 1];
        let r = &run.m.roads[*i];
        run.len - lanes::mouth(Some(c), w, *i, r.width * 0.5, *fwd).max(lanes::stop_back(r.width))
    });
    match (hit, by_end) {
        (Some(h), Some(e)) if (e - h).abs() < 30.0 => Some(e),
        (Some(h), _) => Some(h - 5.0),
        (None, e) => e,
    }
}

/// Where the lane leaves the junction behind `to`: the painted lines' start where the run
/// starts in the junction, else 5 m past the last crossing carriageway; 0 when none.
fn entry_behind(run: &Run, j: &Joints, c: &Crossings, to: f32) -> f32 {
    let mut s = to;
    let mut hit = None;
    while s > 0.0 {
        if crossed(run, c, s) {
            hit = Some(s);
            break;
        }
        s -= 1.0;
    }
    let (_, junction) = run.end_vertex(j, false);
    let by_start = junction.then(|| {
        let (i, fwd, w, ..) = &run.pieces[0];
        let r = &run.m.roads[*i];
        lanes::mouth(Some(c), w, *i, r.width * 0.5, !*fwd).max(lanes::stop_back(r.width))
    });
    match (hit, by_start) {
        (Some(h), Some(b)) if (b - h).abs() < 30.0 => b,
        (Some(h), _) => h + 5.0,
        (None, b) => b.unwrap_or(0.0),
    }
}

/// Lengths along the run kept clear for the direction arrows crate::lanes paints before each
/// stop line on the run (8 m and 28 m back, 5 m long).
fn arrow_gaps(run: &Run, j: &Joints, c: &Crossings) -> Vec<(f32, f32)> {
    let mut g = Vec::new();
    let (_, junction) = run.end_vertex(j, true);
    if !junction {
        return g;
    }
    let (i, fwd, w, ..) = &run.pieces[run.pieces.len() - 1];
    let r = &run.m.roads[*i];
    let len = w.len();
    let sb = lanes::mouth(Some(c), w, *i, r.width * 0.5, *fwd).max(lanes::stop_back(r.width));
    if len < sb + 6.0 {
        return g;
    }
    for at in [8.0f32, 28.0] {
        if len - sb - at < 6.0 {
            continue;
        }
        let centre = run.len - sb - at;
        g.push((centre - 2.5 - ARROW_CLEAR, centre + 2.5 + ARROW_CLEAR));
    }
    g
}

struct Paint<'a> {
    m: &'a MapData,
    /// Median bus lanes near the site.
    near: Vec<u32>,
    /// Crosswalks near the site (5 floats each, as props::crosswalks).
    crosswalks: Vec<f32>,
    v: Vec<f32>,
    seed: u32,
    base: f32,
}

impl Paint<'_> {
    /// Whether a piece centred at `p` along `t`, `l` long, would lie on a crosswalk.
    fn on_crosswalk(&self, p: P2, t: P2, l: f32) -> bool {
        [-0.5f32, 0.0, 0.5].iter().any(|&f| {
            let q = [p[0] + t[0] * l * f, p[1] + t[1] * l * f];
            self.crosswalks.chunks_exact(5).any(|c| {
                let (sn, cs) = c[2].sin_cos();
                let d = [q[0] - c[0], q[1] - c[1]];
                (d[0] * sn + d[1] * cs).abs() < c[4] * 0.5 + 0.4 && (d[0] * cs - d[1] * sn).abs() < c[3] * 0.5 + 0.3
            })
        })
    }

    /// Whether `p` is on a median bus lane.
    fn on_busway(&self, p: P2) -> bool {
        self.near.iter().any(|&ri| {
            let r = &self.m.roads[ri as usize];
            r.pts.windows(2).any(|s| {
                    let (q, _) = closest_on_segment(p, s[0], s[1]);
                    dist2(p, q) < (r.width * 0.5 + 0.2).powi(2)
                })
        })
    }

    fn put(&mut self, p: P2, y: f32, t: P2, l: f32, piece: f32, solid: bool) {
        if self.on_crosswalk(p, t, l) || (solid && self.on_busway(p)) {
            return;
        }
        self.seed = self.seed.wrapping_mul(1664525).wrapping_add(1013904223);
        self.v.extend_from_slice(&[p[0], y, p[1], t[0].atan2(t[1]), WIDTH, l, self.base + piece, (self.seed >> 8) as f32 / 16777216.0]);
    }

    /// A piece from a to b along the run.
    fn piece(&mut self, run: &Run, a: f32, b: f32, piece: f32) {
        let (p, t, y, _) = run.at((a + b) * 0.5);
        self.put(p, y, t, b - a, piece, true);
    }

    /// Plain band from a to b in pieces of at most 4 m (so it follows curves).
    fn plain(&mut self, run: &Run, a: f32, b: f32) {
        let n = ((b - a) / 4.0).ceil().max(1.0);
        let l = (b - a) / n;
        if l < 0.02 {
            return;
        }
        for k in 0..n as usize {
            self.piece(run, a + k as f32 * l, a + (k + 1) as f32 * l, tile::G_PLAIN);
        }
    }

    /// Solid band with chevrons from a to b, cut round the arrow gaps; `start` / `end`: the
    /// band's own ends (pointed / notched), else straight.
    fn solid(&mut self, run: &Run, a: f32, b: f32, gaps: &[(f32, f32)], period: f32, start: bool, end: bool) {
        let mut parts = vec![(a, b, start, end)];
        for &(g0, g1) in gaps {
            let mut next = Vec::new();
            for (x0, x1, s, e) in parts {
                if g1 <= x0 || g0 >= x1 {
                    next.push((x0, x1, s, e));
                    continue;
                }
                if g0 > x0 {
                    next.push((x0, g0, s, false));
                }
                if g1 < x1 {
                    next.push((g1, x1, false, e));
                }
            }
            parts = next;
        }
        for (x0, x1, s0, e0) in parts {
            if x1 - x0 < 1.0 {
                continue;
            }
            let mut s = x0;
            if s0 {
                self.piece(run, s, s + END_PIECE, tile::G_START);
                s += END_PIECE;
            }
            let stop = if e0 { x1 - END_PIECE } else { x1 };
            let mut c = (x0 + FIRST_CHEVRON).max(s);
            while c + CHEVRON_PIECE <= stop {
                self.plain(run, s, c);
                self.piece(run, c, c + CHEVRON_PIECE, tile::G_CHEVRON);
                s = c + CHEVRON_PIECE;
                c += period;
            }
            self.plain(run, s, stop);
            if e0 {
                self.piece(run, stop, x1, tile::G_END);
            }
        }
    }

    /// Dashes along the cubic from `p0` (along `t0`) to `p1` (along `t1`), the traffic's turn.
    fn dashes(&mut self, p0: P2, t0: P2, y0: f32, p1: P2, t1: P2, y1: f32) {
        let k = dist2(p0, p1).sqrt() * 0.42;
        let c = [p0, [p0[0] + t0[0] * k, p0[1] + t0[1] * k], [p1[0] - t1[0] * k, p1[1] - t1[1] * k], p1];
        let bez = |u: f32| {
            let v = 1.0 - u;
            let (a, b, cc, d) = (v * v * v, 3.0 * v * v * u, 3.0 * v * u * u, u * u * u);
            [a * c[0][0] + b * c[1][0] + cc * c[2][0] + d * c[3][0], a * c[0][1] + b * c[1][1] + cc * c[2][1] + d * c[3][1]]
        };
        const N: usize = 200;
        let mut pts = Vec::with_capacity(N + 1);
        let mut cum = Vec::with_capacity(N + 1);
        let mut acc = 0.0;
        for n in 0..=N {
            let q = bez(n as f32 / N as f32);
            if let Some(&last) = pts.last() {
                acc += dist2(last, q).sqrt();
            }
            pts.push(q);
            cum.push(acc);
        }
        let at = |s: f32| {
            let k = cum.partition_point(|&x| x < s).clamp(1, N);
            let u = ((s - cum[k - 1]) / (cum[k] - cum[k - 1]).max(1e-5)).clamp(0.0, 1.0);
            ([pts[k - 1][0] + (pts[k][0] - pts[k - 1][0]) * u, pts[k - 1][1] + (pts[k][1] - pts[k - 1][1]) * u], s / acc.max(1e-3))
        };
        if acc < DASH {
            return;
        }
        let n = ((acc + DASH_GAP) / (DASH + DASH_GAP)).floor();
        let lead = (acc - (n * DASH + (n - 1.0) * DASH_GAP)) * 0.5;
        for i in 0..n as usize {
            let s0 = lead + i as f32 * (DASH + DASH_GAP);
            let (a, _) = at(s0);
            let (b, _) = at(s0 + DASH);
            let (m, u) = at(s0 + DASH * 0.5);
            let d = [b[0] - a[0], b[1] - a[1]];
            let l = (d[0] * d[0] + d[1] * d[1]).sqrt().max(1e-4);
            self.put(m, y0 + (y1 - y0) * u, [d[0] / l, d[1] / l], DASH, tile::G_DASH, false);
        }
    }
}

/// All decals of one site (any cell).
pub fn site_decals(m: &MapData, ix: &CellIndex, j: &Joints, crosswalks: &[f32], site: &Site, seed: u32) -> Vec<f32> {
    let Some(anchor) = site.bands.first().and_then(|b| b.legs.first()).map(|l| xz(l.lat, l.lon)) else { return Vec::new() };
    // (marked roads reaching within 350 m: the legs lie within about 250 m of the first)
    let ids: Vec<u32> = near_ids(ix, anchor, 350.0).into_iter().filter(|&ri| { let r = &m.roads[ri as usize]; lanes::marked(r.kind) && r.pts.iter().any(|p| (p[0] - anchor[0]).abs() < 350.0 && (p[1] - anchor[1]).abs() < 350.0) }).collect();
    let far = |s: f32| [anchor[0] + s * 450.0, anchor[1] + s * 450.0];
    let cross = Crossings::new(m, &ids, [anchor[0] - CELL * 0.5, anchor[1] - CELL * 0.5]).with(lanes::Street::near(crosswalks, &[], &[], far(-1.0), far(1.0)));
    // what the pieces are checked against, cut down to the site once
    let near = near_ids(ix, anchor, 400.0).into_iter().filter(|&ri| m.roads[ri as usize].kind & !ONEWAY == road::BUS).collect();
    let crosswalks = crosswalks.chunks_exact(5).filter(|c| (c[0] - anchor[0]).abs() < 450.0 && (c[1] - anchor[1]).abs() < 450.0).flatten().copied().collect();
    let mut out = Paint { m, near, crosswalks, v: Vec::new(), seed: 0x9e37_79b9 ^ seed, base: 0.0 };
    let period = spacing(site.limit);
    for band in site.bands {
        out.base = if band.green { tile::GUIDE_GREEN } else { tile::GUIDE_PINK };
        let runs: Option<Vec<(Run, f32)>> = band.legs.iter().map(|l| run_at(m, ix, j, xz(l.lat, l.lon), l.bearing, l.lane)).collect();
        let Some(runs) = runs else { continue };
        let last = runs.len() - 1;
        // (start, end) of each leg's solid stretch; stop line and entry by leg
        let mut ends = Vec::new();
        let mut ok = true;
        for (k, (run, at)) in runs.iter().enumerate() {
            let stop = stop_ahead(run, j, &cross, *at);
            let (a, b) = if last == 0 {
                ((at - band.lead).max(0.0), (at + band.tail).min(run.len))
            } else if k == 0 {
                let Some(st) = stop else {
                    ok = false;
                    break;
                };
                ((st - band.lead).max(entry_behind(run, j, &cross, (st - 2.0).max(0.0))), st - 0.3)
            } else {
                let e = entry_behind(run, j, &cross, *at);
                let b = if k == last { stop.map_or(e + band.tail, |st| (e + band.tail).min(st - 0.3)) } else if let Some(st) = stop { st - 0.3 } else {
                    ok = false;
                    break;
                };
                (e, b)
            };
            if b - a < 2.0 {
                ok = false;
                break;
            }
            ends.push((a, b));
        }
        if !ok {
            continue;
        }
        for (k, (run, _)) in runs.iter().enumerate() {
            let (a, b) = ends[k];
            out.solid(run, a, b, &arrow_gaps(run, j, &cross), period, k == 0, k == last);
            if k < last {
                let (p0, t0, y0, _) = run.at(b + 0.3);
                let (nrun, _) = &runs[k + 1];
                let (p1, t1, y1, _) = nrun.at(ends[k + 1].0);
                out.dashes(p0, t0, y0, p1, t1, y1);
            }
        }
    }
    out.v
}

/// Guide-line decals whose centre is in streaming cell `k`; `cache`: one slot per site in
/// SITES, filled on the first cell that needs the site.
pub fn cell(m: &MapData, ix: &CellIndex, j: &Joints, crosswalks: &[f32], k: Key, cache: &[std::cell::OnceCell<Vec<f32>>]) -> Vec<f32> {
    let lo = [k.0 as f32 * CELL, k.1 as f32 * CELL];
    let hi = [lo[0] + CELL, lo[1] + CELL];
    let mut v = Vec::new();
    for (si, site) in SITES.iter().enumerate() {
        // sites reach at most a few hundred metres from their first leg
        let Some(a) = site.bands.first().and_then(|b| b.legs.first()).map(|l| xz(l.lat, l.lon)) else { continue };
        if a[0] < lo[0] - 600.0 || a[0] > hi[0] + 600.0 || a[1] < lo[1] - 600.0 || a[1] > hi[1] + 600.0 {
            continue;
        }
        let Some(slot) = cache.get(si) else { continue };
        for d in slot.get_or_init(|| site_decals(m, ix, j, crosswalks, site, si as u32)).chunks_exact(lanes::STRIDE) {
            if d[0] >= lo[0] && d[0] < hi[0] && d[2] >= lo[1] && d[2] < hi[1] {
                v.extend_from_slice(d);
            }
        }
    }
    v
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::data::Road;

    fn latlon(p: P2) -> (f64, f64) {
        let kx = 111320.0 * ORIGIN.0.to_radians().cos();
        (ORIGIN.0 - p[1] as f64 / 110574.0, ORIGIN.1 + p[0] as f64 / kx)
    }

    #[test]
    fn sites_project_like_the_tools() {
        // tools/world/areas.py xz() of the first 서울역 leg and of the origin
        let p = xz(37.555032, 126.973088);
        assert!((p[0] - 4200.5).abs() < 0.2 && (p[1] - 250.0).abs() < 0.2, "{p:?}");
        assert_eq!(xz(ORIGIN.0, ORIGIN.1), [0.0, 0.0]);
        assert!(SITES.iter().all(|s| !s.bands.is_empty() && s.bands.iter().all(|b| !b.legs.is_empty() && b.legs.iter().all(|l| l.lane < 6))));
    }

    #[test]
    fn a_band_runs_on_the_lane_centre_to_the_stop_line_then_dashes_through_the_junction() {
        let mut m = MapData::default();
        // a four-lane one-way arterial northbound (−z) through a junction with a two-way street
        m.roads.push(Road { pts: vec![[100.0, 400.0], [100.0, 200.0]], kind: road::PRIMARY | ONEWAY, width: 13.0, name: 0 });
        m.roads.push(Road { pts: vec![[100.0, 200.0], [100.0, 0.0]], kind: road::PRIMARY | ONEWAY, width: 13.0, name: 0 });
        m.roads.push(Road { pts: vec![[0.0, 200.0], [100.0, 200.0]], kind: road::SECONDARY, width: 12.0, name: 0 });
        m.roads.push(Road { pts: vec![[100.0, 200.0], [200.0, 200.0]], kind: road::SECONDARY, width: 12.0, name: 0 });
        let ix = CellIndex::new(&m);
        let j = lanes::joints(&m);
        let (a, b) = (latlon([100.0, 300.0]), latlon([100.0, 150.0]));
        let legs: &'static [Leg] = Box::leak(vec![leg(a.0, a.1, 0.0, 1), leg(b.0, b.1, 0.0, 1)].into_boxed_slice());
        let bands: &'static [Band] = Box::leak(vec![Band { legs, green: false, lead: 50.0, tail: 30.0 }].into_boxed_slice());
        let site = Site { name: "test", status: Status::Estimated, limit: 50, bands };
        // signals: a pedestrian crossing across the arm and the stop line behind it
        let cw = [100.0f32, 212.0, 0.0, 13.0, 3.6];
        let v = site_decals(&m, &ix, &j, &cw, &site, 1);
        let d: Vec<&[f32]> = v.chunks_exact(lanes::STRIDE).collect();
        let kind = |t: f32| d.iter().filter(|x| (x[6] - tile::GUIDE_PINK - t).abs() < 0.01).count();
        assert_eq!((kind(tile::G_START), kind(tile::G_END)), (1, 1), "{d:?}");
        // lane 1 from the left of four 3.1 m lanes: 1.55 m left (west) of the centreline
        let lane_x = 100.0 - (6.5 - 0.3 - 1.5 * 3.1);
        let stop = 212.0 + 3.3;
        let marks = lanes::cell(&m, &ix, &j, (&cw, &[100.0, stop, 0.0, 12.4], &[100.0, 200.0, 6.5, 0.0]), (0, 0));
        let arrows: Vec<f32> = marks.chunks_exact(lanes::STRIDE).filter(|x| x[6] >= tile::AHEAD && x[6] < tile::GUIDE_PINK && (x[0] - lane_x).abs() < 0.1).map(|x| x[2]).collect();
        assert_eq!(arrows.len(), 2, "{arrows:?}");
        let mut chevrons = Vec::new();
        for x in &d {
            let (z, half) = (x[2], x[5] * 0.5);
            assert!((x[4] - WIDTH).abs() < 1e-6);
            if (x[6] - tile::GUIDE_PINK - tile::G_DASH).abs() < 0.01 {
                // dashes between the stop line and the far side's entry, 3 m each
                assert!(z - half > 190.0 && z + half < stop + 0.01 && (x[5] - DASH).abs() < 1e-3, "dash at {z}");
                continue;
            }
            assert!((x[0] - lane_x).abs() < 0.02, "off the lane centre: {x:?}");
            assert!(z > stop + 0.25 || z < 191.0, "band piece at {z} over the junction (stop line {stop})");
            if z > stop {
                assert!(z - half >= stop + 0.29 && z + half <= stop + 50.01, "approach piece {z} ± {half}");
                for &a in &arrows {
                    assert!(z + half <= a - 2.5 - 0.99 || z - half >= a + 2.5 + 0.99, "piece {z} ± {half} on the arrow at {a}");
                }
            } else {
                assert!(z + half <= 200.0 - 9.0 && z - half >= 200.0 - 9.35 - 30.0 - 0.01, "exit piece {z} ± {half}");
            }
            if (x[6] - tile::GUIDE_PINK - tile::G_CHEVRON).abs() < 0.01 {
                chevrons.push(z);
            }
        }
        assert!(kind(tile::G_DASH) >= 3, "{} dashes", kind(tile::G_DASH));
        // chevrons every 3 m within a stretch (50 km/h)
        chevrons.sort_by(|a, b| a.partial_cmp(b).unwrap());
        let steps: Vec<f32> = chevrons.windows(2).map(|w| w[1] - w[0]).collect();
        assert!(steps.iter().filter(|s| (*s - 3.0).abs() < 0.02).count() * 10 >= steps.len() * 6, "{steps:?}");
        assert!(steps.iter().all(|s| *s > 2.98), "{steps:?}");
    }
}
