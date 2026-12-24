//! Stations at ground level (지상역): the platforms stand beside the real railway of the map, and
//! the concourse lies over the tracks (선상역사) with a stair down to each platform and stairs
//! and footbridges out to the street. `crate::subway` calls in here for the stations of `SURFACE`
//! and builds every other one as before; the spaces, gates, walls and walking are its own, so the
//! same rules carry a walker, the trains, the fare gates and the signs.
//!
//! Each station is a table row in its own frame: `at` a point on the map, `yaw` the direction of
//! its tracks (u, metres along them; v is to the right of u), measured from OpenStreetMap's
//! platforms, platform edges, stairs and tracks (ODbL, as the map itself). What is not on any map
//! (floor heights, stair widths, gate places) is marked ESTIMATED.
//!
//! What a row does to the map before anything is built from it (`settle`): the tracks through the
//! game's platforms are laid straight at the trains' places and eased back to their own line past
//! the platforms' ends, the building over the tracks is lifted off them, the station's exits are
//! put where they really are.

use crate::data::{Building, Entrance, MapData, UpExit};
use crate::geom::{dist2, P2};
use crate::overroad::Lifted;
use crate::station_links::{SpaceTag, USE_EXIT};
use crate::subway::*;

/// Two tracks the game's trains run on, between the two platforms that face them (a side-platform
/// box of `subway`, platform edges SIDE_EDGE either side of the middle).
pub struct Pair {
    pub line: u8,
    /// Middle of the pair, and the train's middle along the track.
    pub u: f32,
    pub v: f32,
    /// The map's tracks that become this pair (their v at `u`), smaller v first.
    pub tracks: [f32; 2],
    /// Tracks of the map between them that the box has no room for: laid onto the nearer one.
    pub drop: &'static [f32],
}

/// A platform's floor beyond what the pairs' own boxes cover: v0, v1, u0, u1, floor.
pub type Deck = [f32; 5];

/// A flight from the concourse's long side down to a platform: the middle of the stair (v), the
/// side of the concourse it leaves by (-1 / +1 along u), the platform's floor, half width, and
/// whether an escalator stands beside it.
pub struct Flight {
    pub v: f32,
    pub side: f32,
    pub y: f32,
    pub hw: f32,
    pub esc: bool,
}

/// A street exit: its number, the foot of its stair (u, v), the way the stair climbs (du, dv),
/// half width, flights, the run of each and of the landings between; then the covered way from the
/// stair's head (corner by corner, u, v) to the concourse's edge, half width `bridge`.
pub struct Exit {
    pub no: u8,
    pub foot: P2,
    pub dir: P2,
    pub hw: f32,
    pub flights: usize,
    pub run: f32,
    pub landing: f32,
    pub way: &'static [P2],
    pub bridge: f32,
}

pub struct Surface {
    /// As `subway::depth_key` spells it, and the lines the row builds (the first is the one whose
    /// node brings the station up).
    pub name: &'static str,
    pub at: P2,
    pub yaw: f32,
    pub pairs: &'static [Pair],
    pub decks: &'static [Deck],
    /// Concourse: middle and half width along the tracks, its ends across them, floor, clear height.
    pub hall_u: f32,
    pub hall_hx: f32,
    pub hall_v: [f32; 2],
    pub yc: f32,
    pub clear: f32,
    /// The gate lines (v): the paid part lies between them. The card machines beside each.
    pub gates: [f32; 2],
    pub machines: [f32; 2],
    pub flights: &'static [Flight],
    pub exits: &'static [Exit],
    /// Doors of the concourse that stay shut (they lead into the building over the station):
    /// exit number, u, v, the way they face (radians from the frame's yaw).
    pub shut: &'static [(u8, f32, f32, f32)],
    /// The building over the tracks (a point of its footprint, in the frame): the parts of its
    /// footprint lifted off the tracks and those left on the ground (u0, u1, v0, v1, underside: 0 =
    /// on the ground); what is in no part goes. Then footprints that go whole.
    pub over: P2,
    pub parts: &'static [[f32; 5]],
    pub clear_away: &'static [P2],
    /// The outer walls beside the outermost tracks (u0, u1, v).
    pub walls: &'static [[f32; 3]],
}

/// Floor of a high platform (고상: 1,135 mm over the rail) over the street, where the game's train
/// floor meets it (`RAIL_BELOW`), and of a low one (저상, 500 mm over the rail; the railway's rail
/// head stands 0.46 m over the ground: render/railway.ts).
pub const HIGH: f32 = RAIL_BELOW;
pub const LOW: f32 = 0.96;

/// Tracks lie straight this far past a pair's platform ends, and are back on their own line after
/// so much more.
const STRAIGHT: f32 = 32.0;
const BLEND: f32 = 90.0;

pub const SURFACE: &[Surface] = &[
    // 용산. Platforms, their edges and heights, the exits, the way across at the third floor (u = 5)
    // with the wide stair down to the square and the footbridge west to exit 3: OpenStreetMap
    // (ways 458500957.., 1471179697.., 406447428, 677040046; 2026-12-22). 3F concourse over the
    // tracks: ko.wikipedia, namu.wiki. Screen doors only at the high platforms. ESTIMATED: the
    // concourse's floor height and its width along the tracks, the platform stairs' places.
    // The pass track between the 경의중앙 pair is laid onto its neighbour, and that pair stands
    // 2 m nearer together than it does (the game's side platforms are 7.6 m apart, these 11 m).
    Surface {
        name: "용산",
        at: [3414.0, 3057.0],
        yaw: 2.3066434,
        pairs: &[
            Pair { line: 1, u: 41.0, v: 23.5, tracks: [20.9, 25.9], drop: &[] },
            Pair { line: 30, u: 41.0, v: 58.3, tracks: [54.3, 61.4], drop: &[57.2] },
        ],
        decks: &[
            // 6 (its far face unused), 5·4, 3·2, 1: what the boxes leave of them
            [8.9, 14.9, -61.0, -35.0, HIGH],
            [8.9, 14.9, -35.0, -4.0, HIGH],
            [8.9, 14.9, -4.0, 20.0, HIGH],
            [8.9, 14.9, 20.0, 52.0, HIGH],
            [8.9, 14.9, 52.0, 143.0, HIGH],
            [8.9, 19.7, -133.0, -61.0, HIGH],
            [8.9, 19.7, 143.0, 216.0, HIGH],
            [32.1, 35.0, -61.0, -4.0, HIGH],
            [32.1, 35.0, -4.0, 20.0, HIGH],
            [32.1, 35.0, 20.0, 143.0, HIGH],
            [27.3, 35.0, -133.0, -61.0, HIGH],
            [27.3, 35.0, 143.0, 216.0, HIGH],
            [44.3, 49.7, -61.0, -35.0, HIGH],
            [44.3, 49.7, -35.0, -4.0, HIGH],
            [44.3, 49.7, -4.0, 20.0, HIGH],
            [44.3, 49.7, 20.0, 52.0, HIGH],
            [44.3, 49.7, 52.0, 143.0, HIGH],
            [44.3, 54.5, -133.0, -61.0, HIGH],
            [44.3, 54.5, 143.0, 216.0, HIGH],
            [66.9, 69.4, -61.0, -4.0, HIGH],
            [66.9, 69.4, -4.0, 20.0, HIGH],
            [66.9, 69.4, 20.0, 143.0, HIGH],
            [62.1, 69.4, -133.0, -61.0, HIGH],
            [62.1, 69.4, 143.0, 216.0, HIGH],
            // 13·12, 10·9, 8·7: low platforms (일반·고속열차)
            [-50.0, -38.9, -169.0, 257.0, LOW],
            [-26.6, -17.7, -163.0, 257.0, LOW],
            [-10.3, 0.7, -200.0, 219.0, LOW],
        ],
        hall_u: 8.0,
        hall_hx: 13.0,
        hall_v: [-56.0, 81.5],
        yc: 8.4,
        clear: 11.0,
        gates: [4.8, 73.0],
        machines: [-14.0, 77.5],
        flights: &[
            Flight { v: -45.0, side: -1.0, y: LOW, hw: 1.7, esc: true },
            Flight { v: -22.2, side: -1.0, y: LOW, hw: 1.7, esc: true },
            Flight { v: -22.2, side: 1.0, y: LOW, hw: 1.7, esc: false },
            Flight { v: -5.0, side: -1.0, y: LOW, hw: 1.7, esc: true },
            Flight { v: -5.0, side: 1.0, y: LOW, hw: 1.7, esc: false },
            Flight { v: 12.4, side: -1.0, y: HIGH, hw: 1.7, esc: true },
            Flight { v: 12.4, side: 1.0, y: HIGH, hw: 1.7, esc: false },
            Flight { v: 31.4, side: -1.0, y: HIGH, hw: 1.7, esc: false },
            Flight { v: 31.4, side: 1.0, y: HIGH, hw: 1.7, esc: false },
            Flight { v: 48.3, side: -1.0, y: HIGH, hw: 1.7, esc: false },
            Flight { v: 48.3, side: 1.0, y: HIGH, hw: 1.7, esc: true },
            Flight { v: 67.6, side: -1.0, y: HIGH, hw: 1.4, esc: false },
            Flight { v: 67.6, side: 1.0, y: HIGH, hw: 1.4, esc: false },
        ],
        exits: &[
            Exit { no: 1, foot: [8.0, 110.5], dir: [0.0, -1.0], hw: 7.5, flights: 2, run: 12.0, landing: 5.0, way: &[], bridge: 0.0 },
            Exit { no: 3, foot: [122.0, -203.0], dir: [-1.0, 0.0], hw: 1.7, flights: 2, run: 8.4, landing: 2.5, way: &[[99.5, -203.0], [99.5, -44.0], [21.0, -44.0]], bridge: 2.2 },
        ],
        shut: &[(2, 20.9, 77.5, std::f32::consts::FRAC_PI_2)],
        over: [100.0, 30.0],
        parts: &[[-150.0, -21.0, -70.0, 72.0, 7.1], [37.0, 200.0, -70.0, 72.0, 7.1], [-90.0, 0.0, 72.0, 130.0, 0.0], [27.0, 200.0, 72.0, 130.0, 0.0]],
        clear_away: &[[4.0, 108.0], [14.0, 76.0], [-123.0, 67.0]],
        walls: &[[-141.0, 195.0, -56.4], [-133.0, 216.0, 69.6]],
    },
];

/// The row of a station's line, by its name on the map.
pub fn of(name: &str, line: u8) -> Option<&'static Surface> {
    let k = depth_key(name);
    SURFACE.iter().find(|s| s.name == k && s.pairs.iter().any(|p| p.line == line))
}

impl Surface {
    /// Direction of u and v on the map.
    fn axes(&self) -> (P2, P2) {
        let (s, c) = self.yaw.sin_cos();
        ([s, c], [-c, s])
    }
    pub fn world(&self, u: f32, v: f32) -> P2 {
        let (a, b) = self.axes();
        [self.at[0] + a[0] * u + b[0] * v, self.at[1] + a[1] * u + b[1] * v]
    }
    pub fn local(&self, p: P2) -> P2 {
        let (a, b) = self.axes();
        let d = [p[0] - self.at[0], p[1] - self.at[1]];
        [d[0] * a[0] + d[1] * a[1], d[0] * b[0] + d[1] * b[1]]
    }
    /// Every platform floor: v0, v1, u0, u1, floor (the pairs' platforms, then the decks).
    pub fn platforms(&self) -> Vec<Deck> {
        let mut v = Vec::new();
        for p in self.pairs {
            let l = platform_half(p.line);
            v.push([p.v - SIDE_HALF_W, p.v - SIDE_EDGE, p.u - l, p.u + l, HIGH]);
            v.push([p.v + SIDE_EDGE, p.v + SIDE_HALF_W, p.u - l, p.u + l, HIGH]);
        }
        v.extend_from_slice(self.decks);
        v
    }
    /// The ground under its platforms and concourse: u0, u1, v0, v1.
    pub fn yard(&self) -> [f32; 4] {
        self.platforms().iter().fold([self.hall_u - self.hall_hx, self.hall_u + self.hall_hx, self.hall_v[0], self.hall_v[1]], |a, d| [a[0].min(d[2]), a[1].max(d[3]), a[2].min(d[0]), a[3].max(d[1])])
    }
    /// p stands within m of a platform.
    fn on_platform(&self, p: P2, m: f32) -> bool {
        if dist2(p, self.at) > 400.0 * 400.0 {
            return false;
        }
        let [u, v] = self.local(p);
        self.platforms().iter().any(|d| v > d[0] - m && v < d[1] + m && u > d[2] - m && u < d[3] + m)
    }
    /// The middle of the concourse between its gates, and its frame's yaw (z across the tracks).
    fn hall_frame(&self) -> (P2, f32) {
        (self.world(self.hall_u, (self.gates[0] + self.gates[1]) * 0.5), self.yaw - std::f32::consts::FRAC_PI_2)
    }
}

/// Half length of a line's platform box (`subway::above_hall`'s).
pub fn platform_half(line: u8) -> f32 {
    line_cars(line) * 10.0 + 2.0
}

/// A railway fence would stand on a surface station's platform there (crate::railway leaves it out).
pub fn on_platform(near: &[&'static Surface], p: P2) -> bool {
    near.iter().any(|s| s.on_platform(p, 0.6))
}

/// The rows whose station is on the map.
pub fn on_map(m: &MapData) -> Vec<&'static Surface> {
    SURFACE.iter().filter(|s| m.stations.iter().any(|t| dist2([t.x, t.z], s.at) < 300.0 * 300.0 && m.names.get(t.name as usize).is_some_and(|n| depth_key(n) == s.name))).collect()
}

/// Everything a surface station changes on the map, before anything is built from it: tracks,
/// buildings, exits. Returns the parts of buildings lifted off the tracks.
pub fn settle(m: &mut MapData) -> Vec<Lifted> {
    let mut out = Vec::new();
    for s in on_map(m) {
        for p in s.pairs {
            settle_tracks(m, s, p);
        }
        out.extend(settle_buildings(m, s));
        settle_exits(m);
    }
    out
}

fn smooth(t: f32) -> f32 {
    let t = t.clamp(0.0, 1.0);
    t * t * (3.0 - 2.0 * t)
}

/// The two tracks of a pair straight and SIDE_EDGE from its platforms along them, eased back.
fn settle_tracks(m: &mut MapData, s: &Surface, p: &Pair) {
    let half = platform_half(p.line) + STRAIGHT;
    let track = SIDE_EDGE - 1.85;
    // where each of the map's tracks goes (v at p.u, to v); the last ones are cut where they meet
    // the track they are laid onto
    let mut to: Vec<(f32, f32, bool)> = vec![(p.tracks[0], p.v - track, false), (p.tracks[1], p.v + track, false)];
    for &d in p.drop {
        let a = if (d - p.tracks[0]).abs() < (d - p.tracks[1]).abs() { p.v - track } else { p.v + track };
        to.push((d, a, true));
    }
    let mut pieces = Vec::new();
    for t in m.tracks.iter_mut() {
        if !t.pts.windows(2).any(|w| dist2(w[0], s.at).min(dist2(w[1], s.at)) < 700.0 * 700.0) {
            continue;
        }
        // points every 6 m, so the eased line is a curve
        let mut pts: Vec<P2> = vec![t.pts[0]];
        for w in t.pts.windows(2) {
            let l = dist2(w[0], w[1]).sqrt();
            let near = [w[0], w[1]].iter().any(|q| s.local(*q)[0].abs() < half + BLEND + 260.0) || s.local(w[0])[0] * s.local(w[1])[0] < 0.0;
            let n = if near { (l / 6.0).ceil().max(1.0) as usize } else { 1 };
            for i in 1..n {
                let k = i as f32 / n as f32;
                pts.push([w[0][0] + (w[1][0] - w[0][0]) * k, w[0][1] + (w[1][1] - w[0][1]) * k]);
            }
            pts.push(w[1]);
        }
        let mut hit = false;
        let mut cut = vec![false; pts.len()];
        // (a track is followed from the platforms outwards by its own v there: `lane`)
        for (i, q) in pts.iter_mut().enumerate() {
            let [u, v] = s.local(*q);
            let off = (u - p.u).abs();
            if off > half + BLEND {
                continue;
            }
            let w = 1.0 - smooth((off - half) / BLEND);
            // the source track nearest this point (sources drift by a metre or two along the platforms)
            let Some(&(v0, v1, drop)) = to.iter().min_by(|a, b| (a.0 - v).abs().total_cmp(&(b.0 - v).abs())) else { continue };
            if (v0 - v).abs() > 1.55 + 0.012 * off {
                continue;
            }
            let nv = v + (v1 - v) * w;
            cut[i] = drop && w > 0.98;
            *q = s.world(u, nv);
            hit = true;
        }
        if !hit {
            continue;
        }
        if cut.iter().any(|c| *c) {
            // what is left of it either side
            let mut run: Vec<P2> = Vec::new();
            let mut runs: Vec<Vec<P2>> = Vec::new();
            for (q, c) in pts.iter().zip(&cut) {
                if *c {
                    if run.len() > 1 {
                        runs.push(std::mem::take(&mut run));
                    }
                    run.clear();
                } else {
                    run.push(*q);
                }
            }
            if run.len() > 1 {
                runs.push(run);
            }
            let mut it = runs.into_iter();
            t.pts = it.next().unwrap_or_default();
            for r in it {
                pieces.push(crate::data::Way { pts: r, ..t.clone() });
            }
        } else {
            t.pts = pts;
        }
    }
    m.tracks.extend(pieces);
    m.tracks.retain(|t| t.pts.len() > 1);
}

/// `poly` cut to the rectangle u0..u1, v0..v1 of the frame (Sutherland-Hodgman).
fn clip(s: &Surface, poly: &[P2], r: &[f32; 5]) -> Vec<P2> {
    let mut v: Vec<P2> = poly.iter().map(|p| s.local(*p)).collect();
    for (ax, lim, sg) in [(0usize, r[0], 1.0f32), (0, r[1], -1.0), (1, r[2], 1.0), (1, r[3], -1.0)] {
        let d = |p: &P2| (p[ax] - lim) * sg;
        let mut o: Vec<P2> = Vec::new();
        for i in 0..v.len() {
            let (a, b) = (v[i], v[(i + 1) % v.len()]);
            let (da, db) = (d(&a), d(&b));
            if da >= 0.0 {
                o.push(a);
            }
            if (da >= 0.0) != (db >= 0.0) {
                let t = da / (da - db);
                o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
            }
        }
        v = o;
    }
    v.dedup_by(|a, b| dist2(*a, *b) < 0.04);
    while v.len() > 1 && dist2(v[0], v[v.len() - 1]) < 0.04 {
        v.pop();
    }
    v.iter().map(|p| s.world(p[0], p[1])).collect()
}

fn edge_dist(p: P2, poly: &[P2]) -> f32 {
    (0..poly.len()).map(|i| dist2(crate::geom::closest_on_segment(p, poly[i], poly[(i + 1) % poly.len()]).0, p).sqrt()).fold(f32::MAX, f32::min)
}

fn settle_buildings(m: &mut MapData, s: &Surface) -> Vec<Lifted> {
    let mut lifted = Vec::new();
    let mut gone: Vec<Vec<P2>> = Vec::new();
    let mut kept: Vec<Building> = Vec::new();
    if !s.parts.is_empty() {
        let c = s.world(s.over[0], s.over[1]);
        if let Some(i) = m.buildings.iter().position(|b| b.pts.len() > 2 && crate::geom::point_in_polygon(c, &b.pts)) {
            let b = m.buildings.remove(i);
            for r in s.parts {
                let pts = clip(s, &b.pts, r);
                if pts.len() < 3 {
                    continue;
                }
                if r[4] > 0.0 {
                    lifted.push(Lifted { pts, height: b.height, base: r[4], piers: Vec::new() });
                } else {
                    kept.push(Building { pts, ..b.clone() });
                }
            }
            gone.push(b.pts);
        }
    }
    let away: Vec<P2> = s.clear_away.iter().map(|q| s.world(q[0], q[1])).collect();
    let plats = s.platforms();
    m.buildings.retain(|b| {
        let near = b.pts.len() > 2 && dist2(b.pts[0], s.at) < 400.0 * 400.0;
        // (and whatever small footprint stands on a platform: its canopies, mapped as buildings)
        let mid = b.pts.iter().fold([0.0f32; 2], |a, p| [a[0] + p[0] / b.pts.len() as f32, a[1] + p[1] / b.pts.len() as f32]);
        let on = near && {
            let [u, v] = s.local(mid);
            plats.iter().any(|d| v > d[0] && v < d[1] && u > d[2] && u < d[3])
        };
        let out = near && (on || away.iter().any(|c| crate::geom::point_in_polygon(*c, &b.pts)));
        if out {
            gone.push(b.pts.clone());
        }
        !out
    });
    m.buildings.extend(kept.iter().cloned());
    // signs hung where an exit's stair now stands, or its columns
    m.signs.retain(|g| {
        let p = [g.x, g.z];
        dist2(p, s.at) > 400.0 * 400.0 || {
            let l = s.local(p);
            !s.exits.iter().any(|x| {
                let d = [l[0] - x.foot[0], l[1] - x.foot[1]];
                let len = x.flights as f32 * (x.run + x.landing);
                let (a, w) = (d[0] * x.dir[0] + d[1] * x.dir[1], (d[0] * x.dir[1] - d[1] * x.dir[0]).abs());
                a > -3.0 && a < len && w < x.hw + 3.0
            })
        }
    });
    // the signs of the walls that went
    if !gone.is_empty() {
        let stays: Vec<Vec<P2>> = m.buildings.iter().filter(|b| b.pts.len() > 2 && dist2(b.pts[0], s.at) < 400.0 * 400.0).map(|b| b.pts.clone()).collect();
        m.signs.retain(|g| {
            let p = [g.x, g.z];
            if dist2(p, s.at) > 400.0 * 400.0 || !gone.iter().any(|q| edge_dist(p, q) < 1.2 || crate::geom::point_in_polygon(p, q)) {
                return true;
            }
            stays.iter().any(|q| edge_dist(p, q) < 1.2)
        });
    }
    lifted
}

/// The station's exits where they are (the map's own stand on the ground inside the building, or
/// are missing). Done again it changes nothing.
pub fn settle_exits(m: &mut MapData) {
    for s in on_map(m) {
        let (ends, reach) = (s.exits.iter().map(|x| s.world(x.foot[0], x.foot[1])).collect::<Vec<_>>(), s.hall_hx.max(80.0));
        // the map's exits within the station's own ground: by the hall, or beside one of its own exits
        m.entrances.retain(|e| {
            let p = [e.x, e.z];
            let [u, v] = s.local(p);
            let own = (u - s.hall_u).abs() < reach && v > s.hall_v[0] - 20.0 && v < s.hall_v[1] + 34.0;
            !(own || ends.iter().any(|q| dist2(*q, p) < 20.0 * 20.0))
        });
        let (a, b) = s.axes();
        for x in s.exits {
            // (an entrance's middle lies half its opening up the stair from the foot)
            let d = [a[0] * x.dir[0] + b[0] * x.dir[1], a[1] * x.dir[0] + b[1] * x.dir[1]];
            let f = s.world(x.foot[0], x.foot[1]);
            m.entrances.push(Entrance { x: f[0] + d[0] * ENT_OPEN_LEN * 0.5, z: f[1] + d[1] * ENT_OPEN_LEN * 0.5, yaw: d[0].atan2(d[1]).rem_euclid(std::f32::consts::TAU), exit_no: x.no, ..Default::default() });
        }
    }
}

/// The surface station's exit an entrance of the map is.
pub fn exit_of(e: &Entrance) -> Option<(&'static Surface, &'static Exit)> {
    SURFACE.iter().flat_map(|s| s.exits.iter().map(move |x| (s, x))).find(|(s, x)| {
        let f = s.world(x.foot[0], x.foot[1]);
        e.exit_no == x.no && dist2(f, [e.x, e.z]) < 25.0
    })
}

/// `MapData::up_exits`' entry for it.
pub fn up_exit(i: usize, e: &Entrance, s: &Surface) -> UpExit {
    UpExit { i, yaw: e.yaw, y: s.yc, turn: 0.0 }
}

impl Underground {
    /// A surface station's platforms, concourse, flights and gates. Returns its halls, one a line
    /// (they share the one concourse).
    pub(crate) fn surface_halls(&mut self, s: &'static Surface, name: u16) -> Vec<Hall> {
        let (c, hyaw) = s.hall_frame();
        let f = frame(c, hyaw);
        let mid = (s.gates[0] + s.gates[1]) * 0.5;
        let (z0, z1) = (s.hall_v[0] - mid, s.hall_v[1] - mid);
        let gz = (s.gates[1] - s.gates[0]) * 0.5;
        let mut halls = Vec::new();
        for (i, p) in s.pairs.iter().enumerate() {
            let pc = s.world(p.u, p.v);
            let half = platform_half(p.line);
            self.features.extend_from_slice(&[F_STATION, pc[0], HIGH, pc[1], s.yaw, p.line as f32, name as f32]);
            // (F_ABOVE's bits: 1 built, 4 side platforms, 8 at ground level, drawn by
            // render/surfacestation.ts)
            self.features.extend_from_slice(&[F_ABOVE, pc[0], HIGH, pc[1], s.yaw, s.yc, 13.0]);
            if i == 0 {
                self.spaces.push(Space { c: f.world([0.0, (z0 + z1) * 0.5]), yaw: hyaw, hx: s.hall_hx, hz: (z1 - z0) * 0.5, y0: s.yc, y1: s.yc, clear: s.clear, kind: CONCOURSE, level: 0, open_start: false });
            }
            self.spaces.push(Space { c: pc, yaw: s.yaw, hx: SIDE_HALF_W, hz: half, y0: HIGH, y1: HIGH, clear: H_PLATFORM, kind: PLATFORM, level: 1, open_start: false });
            self.tag(SpaceTag { line: p.line, name: name + 1, ..SpaceTag::default() });
            halls.push(Hall { f: f.clone(), hx: s.hall_hx, z0, z1, mouths: vec![f.world([0.0, z0]), f.world([0.0, z1])], y: s.yc, ty: s.yc, gz: [gz; 2], line: p.line, name, yp: HIGH, half, side: true, gy: s.yc, py: s.yc, gap: None });
        }
        // the platforms' further floors, whose they are: the nearest pair's
        let line_at = |v: f32| s.pairs.iter().min_by(|a, b| (a.v - v).abs().total_cmp(&(b.v - v).abs())).map_or(0, |p| p.line);
        for d in s.decks {
            let c = s.world((d[2] + d[3]) * 0.5, (d[0] + d[1]) * 0.5);
            self.spaces.push(Space { c, yaw: s.yaw, hx: (d[1] - d[0]) * 0.5, hz: (d[3] - d[2]) * 0.5, y0: d[4], y1: d[4], clear: H_PLATFORM, kind: DECK, level: 1, open_start: false });
            self.tag(SpaceTag { line: line_at((d[0] + d[1]) * 0.5), name: name + 1, ..SpaceTag::default() });
        }
        for w in s.flights {
            let rise = s.yc - w.y;
            let run = flight_run(rise);
            let u = s.hall_u + w.side * (s.hall_hx + run * 0.5);
            // up runs back towards the concourse
            let yaw = if w.side < 0.0 { s.yaw } else { s.yaw + std::f32::consts::PI };
            // (stair and escalator side by side about the middle)
            let (off, eoff) = if w.esc { (-1.3, w.hw + 0.05) } else { (0.0, 0.0) };
            let sc = s.world(u, w.v + off);
            self.spaces.push(Space { c: sc, yaw, hx: w.hw, hz: run * 0.5, y0: w.y, y1: s.yc, clear: 3.0, kind: PLAT_STAIR, level: 1, open_start: false });
            if w.esc {
                let ec = s.world(u, w.v + eoff);
                self.features.extend_from_slice(&[F_ESCALATOR, ec[0], w.y, ec[1], yaw, run, rise]);
            }
            self.tag(SpaceTag { line: line_at(w.v), name: name + 1, ..SpaceTag::default() });
        }
        for (k, sgn) in [(0usize, -1.0f32), (1, 1.0)] {
            let gp = f.world([0.0, gz * sgn]);
            self.features.extend_from_slice(&[F_GATES, gp[0], s.yc, gp[1], hyaw, s.hall_hx * 2.0, sgn]);
            let mc = f.world([-s.hall_hx + 0.45, s.machines[k] - mid]);
            self.features.extend_from_slice(&[F_MACHINES, mc[0], s.yc, mc[1], hyaw + std::f32::consts::FRAC_PI_2, 4.0, 0.0]);
        }
        for &(no, u, v, turn) in s.shut {
            let p = s.world(u, v);
            self.features.extend_from_slice(&[F_EXIT_SIGN, p[0], s.yc + 2.95, p[1], hyaw - turn, no as f32, 0.0]);
        }
        // On the street the platforms are solid (their backs and ends), and the outer walls.
        for d in s.platforms() {
            self.street.push(([s.world(d[2], d[0]), s.world(d[3], d[0]), s.world(d[3], d[1]), s.world(d[2], d[1])], d[4] + 1.1));
        }
        for w in s.walls {
            self.street.push(([s.world(w[0], w[2] - 0.2), s.world(w[1], w[2] - 0.2), s.world(w[1], w[2] + 0.2), s.world(w[0], w[2] + 0.2)], 6.0));
        }
        halls
    }

    /// The climb of a surface station's street exit: its flights, the landings between and the way
    /// on into the concourse.
    pub(crate) fn surface_exit(&mut self, s: &Surface, x: &Exit, line: u8, name: u16) {
        let (a, b) = s.axes();
        let d = [a[0] * x.dir[0] + b[0] * x.dir[1], a[1] * x.dir[0] + b[1] * x.dir[1]];
        let yaw = d[0].atan2(d[1]);
        let go = |p: P2, l: f32| [p[0] + d[0] * l, p[1] + d[1] * l];
        let foot = s.world(x.foot[0], x.foot[1]);
        let rise = s.yc / x.flights as f32;
        let mut p = foot;
        let mut path = vec![foot];
        let from = self.spaces.len();
        for k in 0..x.flights {
            let y = rise * k as f32;
            if k > 0 {
                self.spaces.push(rect_between(p, go(p, x.landing), x.hw + 0.3, y, CORRIDOR, 0, 0.0));
                p = go(p, x.landing);
                path.push(p);
            }
            self.spaces.push(Space { c: go(p, x.run * 0.5), yaw, hx: x.hw, hz: x.run * 0.5, y0: y, y1: y + rise, clear: 3.0, kind: EXIT_STAIR, level: 0, open_start: k == 0 });
            p = go(p, x.run);
            path.push(p);
        }
        // On the street: what is lower than a head is solid (but the first metre, to step on).
        for q in &self.spaces[from..] {
            if q.y0.min(q.y1) > 2.6 {
                continue;
            }
            let l0 = if q.open_start { -q.hz + 1.0 } else { -q.hz };
            let w = q.hx + if q.kind == EXIT_STAIR { ENT_WALL } else { 0.0 };
            self.street.push(([q.world([-w, l0]), q.world([w, l0]), q.world([w, q.hz]), q.world([-w, q.hz])], q.y0.max(q.y1) + 1.1));
        }
        let mut last = p;
        for (i, w) in x.way.iter().enumerate() {
            let q = s.world(w[0], w[1]);
            // (square corners; the first and last ends stop at the stair and the concourse)
            let l = dist2(last, q).sqrt().max(1e-3);
            let e = [(q[0] - last[0]) / l, (q[1] - last[1]) / l];
            let t = if i + 1 < x.way.len() { x.bridge } else { 0.0 };
            let q2 = [q[0] + e[0] * t, q[1] + e[1] * t];
            let start = if i == 0 { last } else { [last[0] - e[0] * x.bridge, last[1] - e[1] * x.bridge] };
            self.spaces.push(rect_between(start, q2, x.bridge, s.yc, CORRIDOR, 0, 0.0));
            last = q;
        }
        // the walking line ends on the floor past the stair's head
        let end = if x.way.is_empty() { go(p, 3.0) } else { s.world(x.way[0][0], x.way[0][1]) };
        path.push(end);
        self.exit_paths.push(path);
        self.exit_runs.push([foot[0], foot[1], end[0], end[1], s.yc, 0.0]);
        self.tag(SpaceTag { line, usage: USE_EXIT, name: name + 1, ..SpaceTag::default() });
        let sg = go(p, if x.way.is_empty() { 0.6 } else { 0.2 });
        self.features.extend_from_slice(&[F_EXIT_SIGN, sg[0], s.yc + 2.55, sg[1], yaw + std::f32::consts::PI, x.no as f32, 0.0]);
    }
}

/// The rows on the map for the client (render/surfacestation.ts), as JSON: the frame, platforms,
/// concourse, flights and exits in it.
pub fn json(m: &MapData) -> String {
    let list = |v: Vec<String>| format!("[{}]", v.join(","));
    let nums = |v: &[f32]| list(v.iter().map(|x| x.to_string()).collect());
    list(
        on_map(m)
            .iter()
            .map(|s| {
                format!(
                    "{{\"name\":\"{}\",\"at\":{},\"yaw\":{},\"yc\":{},\"clear\":{},\"hall\":{},\"gates\":{},\"pairs\":{},\"decks\":{},\"flights\":{},\"exits\":{},\"shut\":{},\"walls\":{},\"parts\":{}}}",
                    s.name,
                    nums(&s.at),
                    s.yaw,
                    s.yc,
                    s.clear,
                    nums(&[s.hall_u, s.hall_hx, s.hall_v[0], s.hall_v[1]]),
                    nums(&s.gates),
                    list(s.pairs.iter().map(|p| nums(&[p.line as f32, p.u, p.v, platform_half(p.line)])).collect()),
                    list(s.decks.iter().map(|d| nums(d)).collect()),
                    list(s.flights.iter().map(|w| nums(&[w.v, w.side, w.y, w.hw, w.esc as u8 as f32, flight_run(s.yc - w.y)])).collect()),
                    list(
                        s.exits
                            .iter()
                            .map(|x| {
                                format!(
                                    "{{\"no\":{},\"foot\":{},\"dir\":{},\"hw\":{},\"flights\":{},\"run\":{},\"landing\":{},\"way\":{},\"bridge\":{}}}",
                                    x.no,
                                    nums(&x.foot),
                                    nums(&x.dir),
                                    x.hw,
                                    x.flights,
                                    x.run,
                                    x.landing,
                                    list(x.way.iter().map(|w| nums(w)).collect()),
                                    x.bridge
                                )
                            })
                            .collect()
                    ),
                    list(s.shut.iter().map(|d| nums(&[d.0 as f32, d.1, d.2, d.3])).collect()),
                    list(s.walls.iter().map(|w| nums(w)).collect()),
                    list(s.parts.iter().map(|w| nums(w)).collect()),
                )
            })
            .collect(),
    )
}

#[cfg(test)]
mod tests {
    use super::*;

    /// Every row hangs together: flights end on a platform at their height, the ways of the exits
    /// end at the concourse, no stair is steeper than one may walk.
    #[test]
    fn rows_hang_together() {
        for s in SURFACE {
            let plats = s.platforms();
            for w in s.flights {
                let u = s.hall_u + w.side * (s.hall_hx + flight_run(s.yc - w.y) + 1.0);
                assert!(plats.iter().any(|d| (d[4] - w.y).abs() < 0.01 && w.v > d[0] && w.v < d[1] && u > d[2] && u < d[3]), "{}: flight at v {} side {} ends on nothing", s.name, w.v, w.side);
            }
            for x in s.exits {
                assert!(s.yc / (x.flights as f32 * x.run) < 0.62, "{} exit {} too steep", s.name, x.no);
                let l = x.flights as f32 * (x.run + x.landing) - x.landing;
                let head = [x.foot[0] + x.dir[0] * l, x.foot[1] + x.dir[1] * l];
                let end = x.way.last().copied().unwrap_or(head);
                let (du, dv) = ((end[0] - s.hall_u).abs() - s.hall_hx, (s.hall_v[0] - end[1]).max(end[1] - s.hall_v[1]));
                assert!(du < 0.05 && dv < 0.05 && du.max(dv) > -0.05, "{} exit {} does not meet the concourse: {du} {dv}", s.name, x.no);
            }
            let y = s.world(12.0, -34.0);
            let l = s.local(y);
            assert!((l[0] - 12.0).abs() < 0.01 && (l[1] + 34.0).abs() < 0.01);
        }
    }
}
