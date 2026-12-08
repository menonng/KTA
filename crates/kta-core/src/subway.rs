//! Underground: Hongik Univ. station on Line 2 (홍대입구역 239).
//!
//! Layout (서울교통공사 안내 기준): B1 맞이방 (concourse) with ticket machines and
//! gate lines, B2 island platform (섬식 1면 2선) with full-height platform screen
//! doors. The station box sits on the OSM station node, aligned with the Line 2
//! tunnel centrelines; every street entrance gets a 1:2 stair down from the
//! open end of its canopy, a landing and a straight passage to the nearest
//! concourse mouth.
//!
//! Spaces are oriented rectangles with a flat or ramped floor. Walls come from
//! rectangle edges that no other space of the same level continues across;
//! stairs cut holes in the concourse floor. Collision uses one wall grid per
//! level (concourse, platform), picked by the walker's height.

use crate::data::{Entrance, MapData};
use crate::geom::{closest_on_segment, dist2, P2};
use crate::sim::SegGrid;

pub const CONCOURSE: u8 = 0;
pub const CORRIDOR: u8 = 1;
pub const EXIT_STAIR: u8 = 2;
pub const PLATFORM: u8 = 3;
pub const PLAT_STAIR: u8 = 4;
/// A shop bay opening off a concourse wall (added by the game from the station's shop list).
pub const SHOP: u8 = 5;
/// Clear height of a shop bay (the hall's wall above the opening carries the shop's sign).
pub const H_SHOP: f32 = 2.6;

/// Floor levels (m): street 0, concourse, platform.
pub const Y_CONCOURSE: f32 = -5.6;
/// Street entrance: the stair opening in the pavement, from its open end (the top step) to the
/// portal where the stair passes under the slab. The entrance point is the opening's centre.
pub const ENT_OPEN_LEN: f32 = 6.4;
/// Clear half width of a street stair (3.0 m between the parapet walls).
pub const ENT_HALF_W: f32 = 1.5;
/// Granite parapet walls round the opening: thickness and height above the pavement.
pub const ENT_WALL: f32 = 0.3;
pub const ENT_PARAPET: f32 = 1.05;
/// Soffit of the slab at the portal (2.6 m headroom over the step below it).
pub const ENT_SOFFIT: f32 = -0.55;
pub const Y_PLATFORM: f32 = -11.8;
/// Clear height of the concourse and passages, platform hall.
pub const H_CONCOURSE: f32 = 3.1;
pub const H_PLATFORM: f32 = 4.4;
/// Island platform: 10-car trains (200 m), 10 m wide; tracks at +-7 m.
pub const PLATFORM_HALF_LEN: f32 = 102.0;
pub const PLATFORM_HALF_W: f32 = 5.0;
pub const TRACK_OFFSET: f32 = 7.2;

/// Feature records for the renderer (kind, x, y, z, yaw, a, b).
pub const F_STATION: f32 = 0.0; // a = line, b = station name index
pub const F_GATES: f32 = 1.0; // a = width of the gate line
pub const F_MACHINES: f32 = 2.0; // a = count
pub const F_EXIT_SIGN: f32 = 3.0; // a = exit number
pub const F_ESCALATOR: f32 = 4.0; // a = run length, b = rise (signed: + goes up along yaw)
pub const F_SHUTTER: f32 = 5.0; // closed shutter across a passage: a = width, b = exit number
pub const F_TRANSFER: f32 = 6.0; // transfer passage: from (x, z) to (a, b)

/// AREX / Gyeongui-Jungang island platform: 8-car trains (160 m) with some spare length.
pub const AR_PLATFORM_HALF_LEN: f32 = 84.0;
/// Transfer passage half width (7 m between the walls).
pub const TRANSFER_HALF_W: f32 = 3.5;

#[derive(Clone, Debug)]
pub struct Space {
    pub c: P2,
    pub yaw: f32,
    pub hx: f32,
    pub hz: f32,
    /// Floor height at local z = -hz and z = +hz (ramps for stairs).
    pub y0: f32,
    pub y1: f32,
    /// Clear height above the floor.
    pub clear: f32,
    pub kind: u8,
    /// 0 = concourse level (incl. passages and street stairs), 1 = platform level.
    pub level: u8,
    /// Street stair: the -z edge opens to the street (no wall).
    pub open_start: bool,
}

impl Space {
    fn axes(&self) -> (P2, P2) {
        let (s, c) = self.yaw.sin_cos();
        ([c, -s], [s, c])
    }
    pub fn local(&self, p: P2) -> P2 {
        let (ax, az) = self.axes();
        let d = [p[0] - self.c[0], p[1] - self.c[1]];
        [d[0] * ax[0] + d[1] * ax[1], d[0] * az[0] + d[1] * az[1]]
    }
    pub fn world(&self, l: P2) -> P2 {
        let (ax, az) = self.axes();
        [self.c[0] + ax[0] * l[0] + az[0] * l[1], self.c[1] + ax[1] * l[0] + az[1] * l[1]]
    }
    pub fn contains(&self, p: P2, margin: f32) -> bool {
        let l = self.local(p);
        l[0].abs() <= self.hx + margin && l[1].abs() <= self.hz + margin
    }
    pub fn floor(&self, p: P2) -> f32 {
        let l = self.local(p);
        let t = ((l[1] + self.hz) / (2.0 * self.hz)).clamp(0.0, 1.0);
        self.y0 + (self.y1 - self.y0) * t
    }
    fn corners(&self) -> [P2; 4] {
        [self.world([-self.hx, -self.hz]), self.world([self.hx, -self.hz]), self.world([self.hx, self.hz]), self.world([-self.hx, self.hz])]
    }
}

pub struct Underground {
    pub spaces: Vec<Space>,
    /// Wall pieces: x0, z0, x1, z1, floor y0, floor y1 (at each end), clear height, level.
    pub walls: Vec<f32>,
    pub features: Vec<f32>,
    grids: [SegGrid; 2],
    /// Collision segments per level and their top heights (kept to add furniture later).
    segs: [Vec<[P2; 2]>; 2],
    tops: [Vec<f32>; 2],
}

impl Default for Underground {
    fn default() -> Self {
        Underground {
            spaces: Vec::new(),
            walls: Vec::new(),
            features: Vec::new(),
            grids: [SegGrid::from_segments(&[], &[], 12.0), SegGrid::from_segments(&[], &[], 12.0)],
            segs: [Vec::new(), Vec::new()],
            tops: [Vec::new(), Vec::new()],
        }
    }
}

fn rect_between(a: P2, b: P2, half_w: f32, y: f32, kind: u8, level: u8, ext: f32) -> Space {
    let d = [b[0] - a[0], b[1] - a[1]];
    let l = (d[0] * d[0] + d[1] * d[1]).sqrt().max(1e-3);
    Space { c: [(a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5], yaw: d[0].atan2(d[1]), hx: half_w, hz: l * 0.5 + ext, y0: y, y1: y, clear: H_CONCOURSE, kind, level, open_start: false }
}

/// Side platforms (상대식 2면 2선): the two tracks run down the middle of the hall, the screen
/// doors stand SIDE_EDGE either side of its axis and each platform lies between its doors and
/// the outer wall. The platform space of such a station is the whole hall (half width
/// SIDE_HALF_W); an island platform's space is the platform itself.
pub const SIDE_EDGE: f32 = 3.8;
pub const SIDE_HALF_W: f32 = 8.6;

/// The station's own record (서울교통공사 역사심도정보): platform depth below the street and
/// whether it has side platforms. None for lines the table does not cover.
pub fn station_real(name: &str, line: u8) -> Option<(f32, bool)> {
    let n = name.strip_suffix('역').filter(|b| *b == "서울").unwrap_or(name);
    crate::station_depth::STATION_DEPTH.iter().find(|r| r.0 == line && r.1 == n).map(|r| (r.2, r.3))
}

/// Platform floor and form of a station box: the real depth where the table has it (kept
/// within what one flight from the concourse can reach, and clear of the concourse slab),
/// else the line's usual depth and an island.
fn box_form(m: &MapData, st: &crate::data::Station) -> (f32, bool) {
    line_form(m.names.get(st.name as usize).map_or("", |n| n.as_str()), box_line(m, st))
}

fn line_form(name: &str, line: u8) -> (f32, bool) {
    match station_real(name, line) {
        Some((d, side)) => (-d.clamp(10.2, 27.2), side),
        None => (platform_y(line), false),
    }
}

/// Nodes of one name within this many metres are one station (시청's Line 1 and 2 nodes
/// stand 316 m apart, joined by a long transfer passage); farther, two stations.
const SAME_STATION: f32 = 350.0;

/// Lines the game builds platforms for.
fn line_built(l: u8) -> bool {
    (1..=9).contains(&l) || l == 30 || l == 31
}

/// Platform floor of a line's stations. The order follows how deep the lines were dug (Line 1
/// by cut and cover just under the street; Lines 3 and 4 below the older ones; Lines 5 and 6
/// and the airport railroad bored deepest); the depths themselves are the game's, compressed
/// so that one flight from the concourse reaches every platform.
pub fn platform_y(line: u8) -> f32 {
    match line {
        1 => -10.2,
        2 => Y_PLATFORM,
        3 => -13.0,
        4 => -13.8,
        5 => -16.2,
        6 => -15.6,
        7..=9 => -15.0,
        30 => -12.4,
        31 => -16.4,
        _ => Y_PLATFORM,
    }
}

/// The line whose box a station gets where the map's node belongs to another of its lines
/// (서울역: the node is Line 1's, the hall built here is Line 4's).
fn box_line(m: &MapData, st: &crate::data::Station) -> u8 {
    match m.names.get(st.name as usize).map(|n| n.as_str()) {
        Some("서울역") => 4,
        _ => st.line,
    }
}

/// What one street entrance takes up: its opening, stair and landing with the walls round them.
pub fn entrance_rect(e: &Entrance) -> Space {
    let (sn, cs) = e.yaw.sin_cos();
    let back = ENT_OPEN_LEN * 0.5 + ENT_WALL;
    let fwd = -Y_CONCOURSE * 2.0 - ENT_OPEN_LEN * 0.5 + 3.0 + 0.3;
    let mid = (fwd - back) * 0.5;
    Space { c: [e.x + sn * mid, e.z + cs * mid], yaw: e.yaw, hx: 1.8 + ENT_WALL, hz: (fwd + back) * 0.5, y0: 0.0, y1: 0.0, clear: 0.0, kind: 255, level: 0, open_start: false }
}

/// Two oriented rectangles overlap (separating axes).
pub fn rects_overlap(a: &Space, b: &Space) -> bool {
    let (ca, cb) = (a.corners(), b.corners());
    for s in [a, b] {
        let (ax, az) = s.axes();
        for n in [ax, az] {
            let pr = |cs: &[P2; 4]| cs.iter().fold((f32::MAX, f32::MIN), |m, c| { let d = c[0] * n[0] + c[1] * n[1]; (m.0.min(d), m.1.max(d)) });
            let (pa, pb) = (pr(&ca), pr(&cb));
            if pa.1 < pb.0 || pb.1 < pa.0 {
                return false;
            }
        }
    }
    true
}

/// The map gives where each exit stands; which way its stair runs is estimated from the street.
/// Two exits a few metres apart can so be given stairs that run into each other. Turn such
/// stairs about (first one of the pair, then both) until they clear each other and every other
/// exit. Returns how many exits were turned.
pub fn settle_entrances(es: &mut [Entrance]) -> usize {
    let pi = std::f32::consts::PI;
    let clash = |es: &[Entrance], i: usize, skip: usize| (0..es.len()).any(|k| k != i && k != skip && rects_overlap(&entrance_rect(&es[i]), &entrance_rect(&es[k])));
    let mut turned = 0;
    for i in 0..es.len() {
        for j in i + 1..es.len() {
            if (es[i].x - es[j].x).abs() > 40.0 || (es[i].z - es[j].z).abs() > 40.0 || !rects_overlap(&entrance_rect(&es[i]), &entrance_rect(&es[j])) {
                continue;
            }
            let (yi, yj) = (es[i].yaw, es[j].yaw);
            let half = std::f32::consts::FRAC_PI_2;
            let tries = [(0.0, pi), (pi, 0.0), (pi, pi), (0.0, half), (0.0, -half), (half, 0.0), (-half, 0.0), (pi, half), (pi, -half), (half, pi), (-half, pi)];
            let mut ok = false;
            for (di, dj) in tries {
                es[i].yaw = (yi + di).rem_euclid(2.0 * pi);
                es[j].yaw = (yj + dj).rem_euclid(2.0 * pi);
                if !rects_overlap(&entrance_rect(&es[i]), &entrance_rect(&es[j])) && !clash(es, i, j) && !clash(es, j, i) {
                    turned += (di != 0.0) as usize + (dj != 0.0) as usize;
                    ok = true;
                    break;
                }
            }
            if !ok {
                es[i].yaw = yi;
                es[j].yaw = yj;
            }
        }
    }
    turned
}

/// Station frame: a zero-size space used for its local/world transforms.
fn frame(c: P2, yaw: f32) -> Space {
    Space { c, yaw, hx: 0.0, hz: 0.0, y0: 0.0, y1: 0.0, clear: 0.0, kind: 255, level: 0, open_start: false }
}

/// Entrances farther than this from both station halls are other stations' exits: their
/// stairs end at a closed shutter.
const REACH: f32 = 420.0;
/// AREX / Gyeongui-Jungang hall: half width and the longest half length of the concourse.
const AR_HALF_W: f32 = 8.0;
const AR_MAX_HALF: f32 = 150.0;
/// Gate lines and ticket machines along the station axis (from the station node).
const GATE_Z: f32 = 44.0;
const MACH_Z: f32 = 53.0;

/// One station hall: its frame (at the station node, along the tracks), the concourse
/// rectangle (in frame coordinates, z from z0 to z1) and how passages meet it.
struct Hall {
    f: Space,
    hx: f32,
    z0: f32,
    z1: f32,
    /// Line 2 box: fixed mouths at the ends and sides. Empty = passages meet the long side
    /// squarely wherever they arrive (the AREX hall).
    mouths: Vec<P2>,
}

impl Hall {
    /// Distance from p to the concourse rectangle.
    fn dist(&self, p: P2) -> f32 {
        let l = self.f.local(p);
        let dx = (l[0].abs() - self.hx).max(0.0);
        let dz = (l[1] - l[1].clamp(self.z0, self.z1)).abs();
        (dx * dx + dz * dz).sqrt()
    }

    /// Where a passage from p joins the concourse: the joint and a knee that makes the
    /// last leg meet the wall squarely. Joints stay out of the paid area and clear of the
    /// ticket machines.
    fn joint(&self, p: P2) -> (P2, P2) {
        if !self.mouths.is_empty() {
            let m = *self.mouths.iter().min_by(|a, b| dist2(**a, p).partial_cmp(&dist2(**b, p)).unwrap()).unwrap();
            let l = self.f.local(p);
            let ml = self.f.local(m);
            return (self.f.world([l[0], ml[1]]), m);
        }
        let l = self.f.local(p);
        let mut z = l[1].clamp(self.z0 + 3.0, self.z1 - 3.0);
        if z.abs() < GATE_Z + 4.0 {
            z = if z < 0.0 { -(GATE_Z + 4.5) } else { GATE_Z + 4.5 };
        }
        if (z.abs() - MACH_Z).abs() < 3.2 && l[0] < 0.0 {
            z = z.signum() * (MACH_Z + 3.5);
        }
        let side = if l[0] < 0.0 { -self.hx } else { self.hx };
        if l[0].abs() <= self.hx {
            // Arrives above the hall: straight along the axis.
            let j = self.f.world([l[0], z]);
            return (j, j);
        }
        (self.f.world([l[0], z]), self.f.world([side, z]))
    }
}

impl Underground {
    /// Builds the map's stations: the Line 2 box nearest the map origin and, when the map has
    /// one close by, the AREX / Gyeongui-Jungang hall with the transfer passage between; then
    /// one box for every other station that street entrances can reach.
    pub fn new(m: &MapData) -> Underground {
        let mut u = Underground::default();
        let Some(st) = m.stations.iter().filter(|s| s.line == 2).min_by(|a, b| (a.x * a.x + a.z * a.z).partial_cmp(&(b.x * b.x + b.z * b.z)).unwrap()) else {
            return u;
        };
        let c = [st.x, st.z];
        // Track axis, folded so "along" points roughly east (stable naming of the ends).
        let mut yaw = st.yaw;
        if yaw.sin() < 0.0 {
            yaw += std::f32::consts::PI;
        }
        let station = frame(c, yaw);
        let at = |x: f32, z: f32| station.world([x, z]);
        let (yp, side) = box_form(m, st);
        u.features.extend_from_slice(&[F_STATION, c[0], yp, c[1], yaw, st.line as f32, st.name as f32]);

        // Concourse (B1) and platform (B2).
        let cc_half = [11.0, 62.0];
        u.spaces.push(Space { c, yaw, hx: cc_half[0], hz: cc_half[1], y0: Y_CONCOURSE, y1: Y_CONCOURSE, clear: H_CONCOURSE, kind: CONCOURSE, level: 0, open_start: false });
        u.platform(&station, PLATFORM_HALF_LEN, cc_half[0], yp, side);
        let mouths = vec![at(0.0, -cc_half[1]), at(0.0, cc_half[1]), at(-cc_half[0], -52.0), at(cc_half[0], -52.0), at(-cc_half[0], 52.0), at(cc_half[0], 52.0)];
        let mut halls = vec![Hall { f: station.clone(), hx: cc_half[0], z0: -cc_half[1], z1: cc_half[1], mouths }];

        // AREX (31) / Gyeongui-Jungang (30): one hall under 경의선숲길 at their station node.
        let ar = m
            .stations
            .iter()
            .filter(|s| s.line == 31 || s.line == 30)
            .filter(|s| dist2([s.x, s.z], c) < 600.0 * 600.0)
            .min_by(|a, b| (a.line != 31).cmp(&(b.line != 31)).then(dist2([a.x, a.z], c).partial_cmp(&dist2([b.x, b.z], c)).unwrap()));
        if let Some(a) = ar {
            let ac = [a.x, a.z];
            let mut ayaw = a.yaw;
            if ayaw == 0.0 {
                // No rail centreline in the data: the line between its neighbouring stations.
                let mut nb: Vec<&crate::data::Station> = m.stations.iter().filter(|s| s.line == a.line && dist2([s.x, s.z], ac) > 100.0).collect();
                nb.sort_by(|p, q| dist2([p.x, p.z], ac).partial_cmp(&dist2([q.x, q.z], ac)).unwrap());
                if nb.len() >= 2 {
                    ayaw = (nb[1].x - nb[0].x).atan2(nb[1].z - nb[0].z);
                }
            }
            if ayaw.sin() < 0.0 {
                ayaw += std::f32::consts::PI;
            }
            let af = frame(ac, ayaw);
            // The concourse runs along the line far enough to meet its own exits.
            let (mut z0, mut z1) = (-62.0f32, 62.0f32);
            for e in &m.entrances {
                let p = [e.x, e.z];
                let (da, dl) = (dist2(p, ac).sqrt(), halls[0].dist(p));
                if da < REACH && da < dl {
                    let l = af.local(p);
                    z0 = z0.min(l[1] + 14.0);
                    z1 = z1.max(l[1] - 14.0);
                }
            }
            let (z0, z1) = (z0.max(-AR_MAX_HALF), z1.min(AR_MAX_HALF));
            let cc = af.world([0.0, (z0 + z1) * 0.5]);
            u.spaces.push(Space { c: cc, yaw: ayaw, hx: AR_HALF_W, hz: (z1 - z0) * 0.5, y0: Y_CONCOURSE, y1: Y_CONCOURSE, clear: H_CONCOURSE, kind: CONCOURSE, level: 0, open_start: false });
            // the stairs must end inside the hall, however deep the line runs
            let ayp = platform_y(a.line).max(Y_CONCOURSE - ((z1 - z0) * 0.5 - 26.0).max(6.2) / 1.75);
            u.features.extend_from_slice(&[F_STATION, ac[0], ayp, ac[1], ayaw, a.line as f32, a.name as f32]);
            u.platform(&af, AR_PLATFORM_HALF_LEN, AR_HALF_W, ayp, false);
            let hall = Hall { f: af.clone(), hx: AR_HALF_W, z0, z1, mouths: Vec::new() };
            // Transfer passage (환승통로): from the Line 2 box end nearest the hall, out along
            // the Line 2 axis, then across to the hall's side.
            let ends = [at(0.0, -cc_half[1]), at(0.0, cc_half[1])];
            let m0 = *ends.iter().min_by(|p, q| hall.dist(**p).partial_cmp(&hall.dist(**q)).unwrap()).unwrap();
            let out = station.local(m0)[1].signum();
            let stub = at(0.0, out * (cc_half[1] + 14.0));
            let (knee, j) = hall.joint(stub);
            u.spaces.push(rect_between(m0, stub, TRANSFER_HALF_W, Y_CONCOURSE, CORRIDOR, 0, TRANSFER_HALF_W));
            u.spaces.push(rect_between(stub, knee, TRANSFER_HALF_W, Y_CONCOURSE, CORRIDOR, 0, TRANSFER_HALF_W));
            if dist2(knee, j) > 0.01 {
                u.spaces.push(rect_between(knee, j, TRANSFER_HALF_W, Y_CONCOURSE, CORRIDOR, 0, TRANSFER_HALF_W));
            }
            u.features.extend_from_slice(&[F_TRANSFER, m0[0], Y_CONCOURSE, m0[1], 0.0, j[0], j[1]]);
            halls.push(hall);
        }

        // Every other station of the map gets its own box: one hall per station name (a
        // transfer station's lines share it), at the node of its oldest line, where at least
        // two street entrances can reach it and no hall already stands.
        let mut done: Vec<u16> = vec![st.name];
        if let Some(a) = ar {
            done.push(a.name);
        }
        const ORDER: [u8; 12] = [2, 1, 4, 3, 5, 6, 7, 8, 9, 0, 30, 31];
        let rank = |l: u8| ORDER.iter().position(|&o| o == l).unwrap_or(ORDER.len());
        for cand in &m.stations {
            if done.contains(&cand.name) {
                continue;
            }
            done.push(cand.name);
            let nodes: Vec<&crate::data::Station> = m.stations.iter().filter(|s| s.name == cand.name).collect();
            let p = *nodes.iter().min_by_key(|s| rank(s.line)).unwrap();
            let pc = [p.x, p.z];
            if halls.iter().any(|h| h.dist(pc) < 170.0) {
                continue;
            }
            let near = m.entrances.iter().filter(|e| nodes.iter().any(|s| dist2([e.x, e.z], [s.x, s.z]) < 300.0 * 300.0)).count();
            if near < 2 {
                continue;
            }
            // Track axis: the node's own, else towards the next station of its line, else
            // another node of the same station.
            let mut pyaw = p.yaw;
            if pyaw == 0.0 {
                let nb = m.stations.iter().filter(|s| s.line == p.line && s.line != 0 && s.name != p.name).min_by(|a, b| dist2([a.x, a.z], pc).partial_cmp(&dist2([b.x, b.z], pc)).unwrap());
                if let Some(nb) = nb {
                    pyaw = (nb.x - p.x).atan2(nb.z - p.z);
                } else if let Some(o) = nodes.iter().find(|s| s.yaw != 0.0) {
                    pyaw = o.yaw;
                }
            }
            if pyaw.sin() < 0.0 {
                pyaw += std::f32::consts::PI;
            }
            let f = frame(pc, pyaw);
            let (pyp, pside) = box_form(m, p);
            let pline = box_line(m, p);
            u.features.extend_from_slice(&[F_STATION, pc[0], pyp, pc[1], pyaw, pline as f32, p.name as f32]);
            u.spaces.push(Space { c: pc, yaw: pyaw, hx: cc_half[0], hz: cc_half[1], y0: Y_CONCOURSE, y1: Y_CONCOURSE, clear: H_CONCOURSE, kind: CONCOURSE, level: 0, open_start: false });
            u.platform(&f, PLATFORM_HALF_LEN, cc_half[0], pyp, pside);
            let w = |x: f32, z: f32| f.world([x, z]);
            let mouths = vec![w(0.0, -cc_half[1]), w(0.0, cc_half[1]), w(-cc_half[0], -52.0), w(cc_half[0], -52.0), w(-cc_half[0], 52.0), w(cc_half[0], 52.0)];
            halls.push(Hall { f: f.clone(), hx: cc_half[0], z0: -cc_half[1], z1: cc_half[1], mouths });
            let first = halls.len() - 1;

            // The station's other lines (환승역): each its own platform under its own node, at
            // its line's depth, with a transfer passage at concourse level to the first hall.
            // A node of the same name farther off than SAME_STATION is another station of that
            // name (신촌 on the Gyeongui-Jungang line): a hall of its own with its own exits.
            let name = m.names.get(p.name as usize).map_or("", |n| n.as_str());
            let mut lines: Vec<(u8, &crate::data::Station)> = Vec::new();
            for q in nodes.iter().copied() {
                if line_built(q.line) && q.line != pline && !lines.iter().any(|l| l.0 == q.line) {
                    lines.push((q.line, q));
                }
            }
            lines.sort_by_key(|l| rank(l.0));
            for (ql, q) in lines {
                let qn = [q.x, q.z];
                let apart = dist2(qn, pc).sqrt();
                if apart > SAME_STATION {
                    let nq = m.entrances.iter().filter(|e| dist2([e.x, e.z], qn) < 300.0 * 300.0).count();
                    if nq < 2 || halls.iter().any(|h| h.dist(qn) < 170.0) {
                        continue;
                    }
                }
                let mut qyaw = if apart < 40.0 { pyaw } else { q.yaw };
                if qyaw == 0.0 {
                    qyaw = m
                        .stations
                        .iter()
                        .filter(|s| s.line == ql && s.name != q.name)
                        .min_by(|a, b| dist2([a.x, a.z], qn).partial_cmp(&dist2([b.x, b.z], qn)).unwrap())
                        .map_or(pyaw, |nb| (nb.x - q.x).atan2(nb.z - q.z));
                }
                if qyaw.sin() < 0.0 {
                    qyaw += std::f32::consts::PI;
                }
                let (mut qy, qside) = line_form(name, ql);
                // Where its node is the first hall's own (one node for both lines), beside it.
                let base = if apart < 40.0 { f.world([cc_half[0] + AR_HALF_W + 14.0, 0.0]) } else { qn };
                let bf = frame(base, qyaw);
                // Try the node first, then along its line and to either side, until the
                // platform and its stairs keep clear of the platforms and stairs already dug.
                let mut placed = None;
                'tries: for (ox, oz) in [(0.0, 0.0), (0.0, 40.0), (0.0, -40.0), (24.0, 0.0), (-24.0, 0.0), (0.0, 75.0), (0.0, -75.0), (24.0, 40.0), (-24.0, -40.0)] {
                    for deeper in [0.0f32, 6.5] {
                        let y = (qy - deeper).max(-27.2);
                        let qc = bf.world([ox, oz]);
                        let qf = frame(qc, qyaw);
                        let mut t = Underground::default();
                        t.platform(&qf, PLATFORM_HALF_LEN, cc_half[0], y, qside);
                        let clash = t.spaces.iter().any(|a| {
                            u.spaces.iter().any(|b| {
                                let dug = |k: u8| k == PLATFORM || k == PLAT_STAIR;
                                if !dug(a.kind) || !dug(b.kind) || !rects_overlap(a, b) {
                                    return false;
                                }
                                // platforms stacked a storey apart may cross
                                !(a.kind == PLATFORM && b.kind == PLATFORM && (a.y0 - b.y0).abs() >= H_PLATFORM + 1.5)
                            })
                        });
                        if !clash {
                            placed = Some((qc, y));
                            break 'tries;
                        }
                    }
                }
                let Some((qc, y)) = placed else { continue };
                qy = y;
                let qf = frame(qc, qyaw);
                u.features.extend_from_slice(&[F_STATION, qc[0], qy, qc[1], qyaw, ql as f32, p.name as f32]);
                u.spaces.push(Space { c: qc, yaw: qyaw, hx: cc_half[0], hz: cc_half[1], y0: Y_CONCOURSE, y1: Y_CONCOURSE, clear: H_CONCOURSE, kind: CONCOURSE, level: 0, open_start: false });
                u.platform(&qf, PLATFORM_HALF_LEN, cc_half[0], qy, qside);
                let qh = Hall { f: qf, hx: cc_half[0], z0: -cc_half[1], z1: cc_half[1], mouths: Vec::new() };
                if apart <= SAME_STATION && halls[first].dist(qc) > 0.0 && qh.dist(pc) > 0.0 {
                    // 환승통로: out of the first hall towards the other, then into it squarely
                    let (k1, j1) = halls[first].joint(qc);
                    let (k2, j2) = qh.joint(k1);
                    let legs = [j1, k1, k2, j2];
                    for w2 in legs.windows(2) {
                        if dist2(w2[0], w2[1]) > 0.01 {
                            u.spaces.push(rect_between(w2[0], w2[1], TRANSFER_HALF_W, Y_CONCOURSE, CORRIDOR, 0, TRANSFER_HALF_W));
                        }
                    }
                    u.features.extend_from_slice(&[F_TRANSFER, j1[0], Y_CONCOURSE, j1[1], 0.0, j2[0], j2[1]]);
                }
                halls.push(qh);
            }
        }

        // Street entrances: stair from the canopy's open end, landing, passage to its hall.
        for e in &m.entrances {
            let (sn, cs) = e.yaw.sin_cos();
            let az = [sn, cs];
            let depth = -Y_CONCOURSE;
            let run = depth * 2.0;
            let top = [e.x - az[0] * ENT_OPEN_LEN * 0.5, e.z - az[1] * ENT_OPEN_LEN * 0.5];
            let sc = [top[0] + az[0] * run * 0.5, top[1] + az[1] * run * 0.5];
            u.spaces.push(Space { c: sc, yaw: e.yaw, hx: ENT_HALF_W, hz: run * 0.5, y0: 0.0, y1: Y_CONCOURSE, clear: 3.0, kind: EXIT_STAIR, level: 0, open_start: true });
            let bottom = [top[0] + az[0] * run, top[1] + az[1] * run];
            let land_end = [bottom[0] + az[0] * 3.0, bottom[1] + az[1] * 3.0];
            u.spaces.push(rect_between(bottom, land_end, 1.8, Y_CONCOURSE, CORRIDOR, 0, 0.3));
            let h = halls.iter().min_by(|a, b| a.dist(land_end).partial_cmp(&b.dist(land_end)).unwrap()).unwrap();
            if h.dist(land_end) > REACH {
                // Another station's exit: the stair ends at its closed shutter.
                u.features.extend_from_slice(&[F_SHUTTER, land_end[0], Y_CONCOURSE, land_end[1], e.yaw, 3.6, e.exit_no as f32]);
                continue;
            }
            // Exit number sign over the passage at the landing, facing back down the passage.
            if e.exit_no > 0 {
                u.features.extend_from_slice(&[F_EXIT_SIGN, land_end[0], Y_CONCOURSE + 2.55, land_end[1], e.yaw + std::f32::consts::PI, e.exit_no as f32, 0.0]);
            }
            // Passage in two legs (along the station axis, then across) so it meets the hall squarely.
            let (knee, j) = h.joint(land_end);
            u.spaces.push(rect_between(land_end, knee, 2.0, Y_CONCOURSE, CORRIDOR, 0, 2.0));
            if dist2(knee, j) > 0.01 {
                u.spaces.push(rect_between(knee, j, 2.0, Y_CONCOURSE, CORRIDOR, 0, 2.0));
            }
        }
        u.build_walls();
        u
    }

    /// Island platform under a hall: two stairs up from its centre line, each with an
    /// escalator pair beside it; gate lines across the concourse and ticket machines.
    fn platform(&mut self, f: &Space, half_len: f32, cc_hx: f32, yp: f32, side: bool) {
        let yaw = f.yaw;
        let hx = if side { SIDE_HALF_W } else { PLATFORM_HALF_W };
        self.spaces.push(Space { c: f.c, yaw, hx, hz: half_len, y0: yp, y1: yp, clear: H_PLATFORM, kind: PLATFORM, level: 1, open_start: false });
        let rise = Y_CONCOURSE - yp;
        // a short flight at the pitch of a stair, a long one at an escalator's 30 degrees
        let run = rise * if rise > 6.6 { 1.75 } else { 2.0 };
        // The flights start 22 m from the middle and run outwards, ending short of the gate
        // lines; a deep station's long bank starts nearer the middle instead.
        let start = if run <= 20.0 { 22.0 } else { (42.0 - run).max(4.0) };
        for sgn in [-1.0f32, 1.0] {
            let z0 = start * sgn;
            let zc = z0 + run * 0.5 * sgn;
            let syaw = if sgn > 0.0 { yaw } else { yaw + std::f32::consts::PI };
            if side {
                // one stair against the outer wall of each platform
                for sx in [-1.0f32, 1.0] {
                    let sc = f.world([sx * (SIDE_HALF_W - 1.2), zc]);
                    self.spaces.push(Space { c: sc, yaw: syaw, hx: 1.2, hz: run * 0.5, y0: yp, y1: Y_CONCOURSE, clear: 3.0, kind: PLAT_STAIR, level: 1, open_start: false });
                }
                continue;
            }
            let sc = f.world([-0.9, zc]);
            self.spaces.push(Space { c: sc, yaw: syaw, hx: 1.5, hz: run * 0.5, y0: yp, y1: Y_CONCOURSE, clear: 3.0, kind: PLAT_STAIR, level: 1, open_start: false });
            let ec = f.world([1.6, zc]);
            self.features.extend_from_slice(&[F_ESCALATOR, ec[0], yp, ec[1], syaw, run, rise]);
        }
        for sgn in [-1.0f32, 1.0] {
            let g = f.world([0.0, GATE_Z * sgn]);
            self.features.extend_from_slice(&[F_GATES, g[0], Y_CONCOURSE, g[1], yaw, cc_hx * 2.0, 0.0]);
            let mc = f.world([-cc_hx + 0.45, MACH_Z * sgn]);
            self.features.extend_from_slice(&[F_MACHINES, mc[0], Y_CONCOURSE, mc[1], yaw + std::f32::consts::FRAC_PI_2, 4.0, 0.0]);
        }
    }

    /// Floors that meet at p within a step of each other count as one surface.
    fn joined(&self, i: usize, p: P2, y: f32) -> bool {
        self.spaces.iter().enumerate().any(|(j, s)| {
            j != i && (s.level == self.spaces[i].level || s.kind == PLAT_STAIR || self.spaces[i].kind == PLAT_STAIR) && s.contains(p, 0.0) && (s.floor(p) - y).abs() < 0.4 && !self.in_hole(j, p)
        })
    }

    /// A platform stair opens a hole in the concourse floor above it.
    fn in_hole(&self, i: usize, p: P2) -> bool {
        let s = &self.spaces[i];
        if s.kind == PLATFORM {
            // the stair stands on the platform: under its flight there is no platform to walk
            return self.spaces.iter().any(|h| h.kind == PLAT_STAIR && h.contains(p, -0.01));
        }
        if s.kind != CONCOURSE && s.kind != CORRIDOR {
            return false;
        }
        self.spaces.iter().any(|h| h.kind == PLAT_STAIR && h.contains(p, -0.01) && h.floor(p) < s.floor(p) - 0.3)
    }

    fn build_walls(&mut self) {
        let mut segs: [Vec<[P2; 2]>; 2] = [Vec::new(), Vec::new()];
        let mut walls = Vec::new();
        let step = 0.5f32;
        for (i, s) in self.spaces.iter().enumerate() {
            let cs = s.corners();
            for e in 0..4 {
                if e == 0 && s.open_start {
                    continue;
                }
                let (a, b) = (cs[e], cs[(e + 1) % 4]);
                let len = dist2(a, b).sqrt();
                // Outward normal: an edge is open only where another floor continues past it.
                // (Testing a point on the edge itself would also open edges that two parallel
                // passages merely share, leaving a gap along their outer sides.)
                let mid = [(a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5];
                let mut nrm = [b[1] - a[1], a[0] - b[0]];
                let nl = (nrm[0] * nrm[0] + nrm[1] * nrm[1]).sqrt().max(1e-6);
                nrm = [nrm[0] / nl, nrm[1] / nl];
                if (mid[0] + nrm[0] - s.c[0]) * nrm[0] + (mid[1] + nrm[1] - s.c[1]) * nrm[1] < 0.0 {
                    nrm = [-nrm[0], -nrm[1]];
                }
                let n = (len / step).ceil().max(1.0) as usize;
                let at = |t: f32| [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
                let open_at = |t: f32| {
                    let p = at(t);
                    self.joined(i, [p[0] + nrm[0] * 0.05, p[1] + nrm[1] * 0.05], s.floor(p))
                };
                // Where the edge turns from closed (tc) to open (to): bisected to a few mm, so a
                // wall runs right up to the opening instead of stopping at the last 0.5 m sample
                // (which left a slot at every junction). Walls overlap the opening by 8 cm so
                // the two spaces' walls always meet.
                let cross = |mut tc: f32, mut to: f32| {
                    for _ in 0..10 {
                        let m = (tc + to) * 0.5;
                        if open_at(m) {
                            to = m;
                        } else {
                            tc = m;
                        }
                    }
                    (tc + to) * 0.5
                };
                let ov = 0.08 / len.max(1e-3);
                // At a shallow crossing the outward probe finds the opening early; walk the wall
                // on along the edge (up to 0.6 m) until the edge itself is inside the other floor.
                let inside = |t: f32| {
                    let p = at(t);
                    let y = s.floor(p);
                    self.spaces.iter().enumerate().any(|(j, o)| j != i && (o.level == s.level || o.kind == PLAT_STAIR || s.kind == PLAT_STAIR) && o.contains(p, 0.0) && (o.floor(p) - y).abs() < 0.4)
                };
                let reach = |t: f32, dir: f32| {
                    let dt = 0.02 / len.max(1e-3);
                    let mut u = t;
                    for _ in 0..30 {
                        if inside(u) || u <= 0.0 || u >= 1.0 {
                            break;
                        }
                        u = (u + dir * dt).clamp(0.0, 1.0);
                    }
                    u
                };
                let mut run: Option<f32> = None;
                let mut last_t = 0.0f32;
                for k in 0..=n {
                    let t = k as f32 / n as f32;
                    let open = open_at(t);
                    match (open, run) {
                        (false, None) => run = Some(if k == 0 { 0.0 } else { (reach(cross(t, last_t), -1.0) - ov).max(0.0) }),
                        (true, Some(t0)) => {
                            let t1 = (reach(cross(last_t, t), 1.0) + ov).min(1.0);
                            push_wall(&mut walls, &mut segs, s, at(t0), at(t1));
                            run = None;
                        }
                        _ => {}
                    }
                    last_t = t;
                }
                if let Some(t0) = run {
                    push_wall(&mut walls, &mut segs, s, at(t0), b);
                }
            }
        }
        // Hole railings: glass balustrades along the sides and low end of each platform stair,
        // on the concourse level; the stair sides are solid walls on the platform level too.
        for s in self.spaces.iter().filter(|s| s.kind == PLAT_STAIR) {
            let cs = s.corners();
            for (a, b) in [(cs[1], cs[2]), (cs[3], cs[0])] {
                segs[0].push([a, b]);
                segs[1].push([a, b]);
            }
            // The low end is a railing round the hole upstairs and the way out downstairs.
            segs[0].push([cs[0], cs[1]]);
        }
        let feats = self.features.clone();
        for f in feats.chunks(7) {
            let (kind, x, z, yaw, a) = (f[0], f[1], f[3], f[4], f[5]);
            let (sn, csn) = yaw.sin_cos();
            let ax = [csn, -sn];
            let az = [sn, csn];
            let pt = |u: f32, v: f32| [x + ax[0] * u + az[0] * v, z + ax[1] * u + az[1] * v];
            if kind == F_GATES {
                // Gate cabinets every 1.0 m with 0.6 m passages; the outer 2 m are fence.
                let half = a * 0.5;
                let mut u0 = -half;
                while u0 < half {
                    let fence = u0 < -half + 2.0 || u0 > half - 3.0;
                    let w = if fence { 1.0 } else { 0.4 };
                    segs[0].push([pt(u0, 0.0), pt(u0 + w, 0.0)]);
                    if !fence {
                        // Cabinet depth (1.2 m) so nobody slips diagonally through.
                        segs[0].push([pt(u0, -0.6), pt(u0, 0.6)]);
                        segs[0].push([pt(u0 + w, -0.6), pt(u0 + w, 0.6)]);
                    }
                    u0 += 1.0;
                }
            } else if kind == F_MACHINES {
                let half = a * 0.55;
                let q = [pt(-half, -0.35), pt(half, -0.35), pt(half, 0.35), pt(-half, 0.35)];
                for k in 0..4 {
                    segs[0].push([q[k], q[(k + 1) % 4]]);
                }
            } else if kind == F_ESCALATOR {
                // Escalator pair beside the stair: solid on both levels (ride is not simulated).
                let (run, _) = (f[5], f[6]);
                let q = [pt(-1.15, 0.0), pt(1.15, 0.0), pt(1.15, run), pt(-1.15, run)];
                let q: Vec<P2> = q.iter().map(|p| [p[0] - az[0] * run * 0.5, p[1] - az[1] * run * 0.5]).collect();
                for k in 0..4 {
                    segs[0].push([q[k], q[(k + 1) % 4]]);
                    segs[1].push([q[k], q[(k + 1) % 4]]);
                }
            }
        }
        // Screen doors along both platform edges (the platform space edge already walls them).
        // Side platforms: the screen doors stand inside the space, either side of the tracks.
        for sp in self.spaces.iter().filter(|s| s.kind == PLATFORM && s.hx > 7.0) {
            for sx in [-SIDE_EDGE, SIDE_EDGE] {
                segs[1].push([sp.world([sx, -sp.hz]), sp.world([sx, sp.hz])]);
            }
        }
        self.walls = walls;
        self.tops = [vec![50.0; segs[0].len()], vec![50.0; segs[1].len()]];
        self.segs = segs;
        self.rebuild_grids();
    }

    fn rebuild_grids(&mut self) {
        self.grids = [SegGrid::from_segments(&self.segs[0], &self.tops[0], 12.0), SegGrid::from_segments(&self.segs[1], &self.tops[1], 12.0)];
    }

    /// Shop bays off the concourse walls: per bay 5 floats — centre x, z, yaw (local +z points
    /// into the bay, away from the hall), half width along the wall, half depth. Each becomes a
    /// space on the concourse floor, so the walls open where a bay meets its hall and close round
    /// the bay. Call before `add_boxes` (the walls are derived again).
    pub fn add_bays(&mut self, b: &[f32]) {
        for q in b.chunks_exact(5) {
            self.spaces.push(Space { c: [q[0], q[1]], yaw: q[2], hx: q[3], hz: q[4], y0: Y_CONCOURSE, y1: Y_CONCOURSE, clear: H_SHOP, kind: SHOP, level: 0, open_start: false });
        }
        self.build_walls();
    }

    /// Solid furniture (columns, benches, bins): per box 10 floats — level (0 concourse,
    /// 1 platform), top height, then four corners x, z in order.
    pub fn add_boxes(&mut self, b: &[f32]) {
        for q in b.chunks_exact(10) {
            let lv = (q[0] as usize).min(1);
            for k in 0..4 {
                let a = [q[2 + k * 2], q[3 + k * 2]];
                let c = [q[2 + ((k + 1) % 4) * 2], q[3 + ((k + 1) % 4) * 2]];
                self.segs[lv].push([a, c]);
                self.tops[lv].push(q[1]);
            }
        }
        self.rebuild_grids();
    }

    fn level_of(y: f32) -> usize {
        if y > (Y_CONCOURSE + Y_PLATFORM) * 0.5 { 0 } else { 1 }
    }

    pub fn grid(&self, y: f32) -> &SegGrid {
        &self.grids[Self::level_of(y)]
    }

    /// Floor under p nearest to the walker's current height (None = no space here).
    pub fn floor(&self, p: P2, y: f32) -> Option<f32> {
        let mut best: Option<f32> = None;
        for (i, s) in self.spaces.iter().enumerate() {
            if !s.contains(p, 0.0) || self.in_hole(i, p) {
                continue;
            }
            let f = s.floor(p);
            if (f - y).abs() < 0.7 && best.map_or(true, |b| (f - y).abs() < (b - y).abs()) {
                best = Some(f);
            }
        }
        best
    }

    /// Ceiling above p at the walker's height (for the camera).
    pub fn ceiling(&self, p: P2, y: f32) -> f32 {
        let mut c = f32::MAX;
        for (i, s) in self.spaces.iter().enumerate() {
            if s.contains(p, 0.3) && !self.in_hole(i, p) {
                let f = s.floor(p);
                if (f - y).abs() < 1.5 {
                    c = c.min(f + s.clear);
                }
            }
        }
        // Over a platform stair the hall is open up to the concourse ceiling.
        if c == f32::MAX { 0.0 } else { c }
    }

    /// The street stair whose open end p has stepped into, if any.
    pub fn stair_entry(&self, p: P2) -> Option<f32> {
        self.spaces.iter().filter(|s| s.kind == EXIT_STAIR && s.contains(p, 0.0)).map(|s| s.floor(p)).next()
    }
}

fn push_wall(walls: &mut Vec<f32>, segs: &mut [Vec<[P2; 2]>; 2], s: &Space, a: P2, b: P2) {
    if dist2(a, b) < 0.01 {
        return;
    }
    walls.extend_from_slice(&[a[0], a[1], b[0], b[1], s.floor(a), s.floor(b), s.clear, s.level as f32]);
    segs[s.level as usize].push([a, b]);
    if s.kind == PLAT_STAIR {
        segs[0].push([a, b]);
    }
}

#[allow(dead_code)]
fn near_seg(p: P2, a: P2, b: P2) -> f32 {
    let (c, _) = closest_on_segment(p, a, b);
    dist2(p, c).sqrt()
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::data::Station;

    fn map() -> MapData {
        MapData {
            stations: vec![Station { x: 0.0, z: 0.0, yaw: std::f32::consts::FRAC_PI_2, line: 2, name: 0 }],
            entrances: vec![Entrance { x: 30.0, z: 40.0, yaw: 0.0, exit_no: 1 }],
            ..Default::default()
        }
    }

    #[test]
    fn a_walker_can_go_down_to_the_platform_and_back() {
        let mut u = Underground::new(&map());
        // shop bays re-derive the walls; furniture boxes come after (as the renderer does)
        u.add_bays(&[]);
        for st in u.spaces.clone().iter().filter(|s| s.kind == PLAT_STAIR) {
            for dir in [-1.0f32, 1.0] {
                // down: from the concourse beyond the high end; up: from the platform beyond the low end
                let mut p = st.world([0.0, -dir * (st.hz + 1.0)]);
                let mut y = if dir < 0.0 { Y_CONCOURSE } else { st.y0 };
                let goal = if dir < 0.0 { st.y0 } else { Y_CONCOURSE };
                let d = st.world([0.0, 1.0]);
                let o = st.world([0.0, 0.0]);
                let step = [(d[0] - o[0]) * 0.05 * dir, (d[1] - o[1]) * 0.05 * dir];
                for _ in 0..((2.0 * st.hz + 2.5) / 0.05) as usize {
                    let prev = p;
                    p = [p[0] + step[0], p[1] + step[1]];
                    u.grid(y).resolve(&mut p, 0.3);
                    match u.floor(p, y) {
                        Some(f) => y = f,
                        None => p = prev,
                    }
                }
                assert!((y - goal).abs() < 0.05, "stuck at y {y} (wanted {goal}) at {p:?}, stair {:?} hz {}", st.c, st.hz);
            }
        }
    }

    #[test]
    fn a_shop_bay_opens_off_the_hall_wall() {
        let mut u = Underground::new(&map());
        // Hall of the test map: yaw 90 deg, so its long axis runs along world x and the side
        // walls lie at z = -11 and z = +11. A bay 4 m wide, 3 m deep beyond the z = +11 wall.
        let p_in = [0.0f32, 12.5];
        assert!(u.floor(p_in, Y_CONCOURSE).is_none());
        let before = u.walls.len();
        u.add_bays(&[0.0, 12.49, 0.0, 2.0, 1.51]);
        assert!((u.floor(p_in, Y_CONCOURSE).unwrap() - Y_CONCOURSE).abs() < 1e-3);
        assert!(u.walls.len() > before);
        // The way in is clear: no wall piece crosses the bay's mouth between hall and bay.
        let crosses = u.walls.chunks(8).any(|w| w[7] == 0.0 && (w[1] - 11.0).abs() < 0.05 && (w[3] - 11.0).abs() < 0.05 && w[0].min(w[2]) < -0.5 && w[0].max(w[2]) > 0.5);
        assert!(!crosses);
        assert!((u.ceiling(p_in, Y_CONCOURSE) - (Y_CONCOURSE + H_SHOP)).abs() < 1e-3);
    }

    #[test]
    fn stair_leads_down_to_the_concourse() {
        let u = Underground::new(&map());
        // Top of the street stair: just inside the open end.
        let top = [30.0, 40.0 - ENT_OPEN_LEN * 0.5 + 0.05];
        assert!(u.stair_entry(top).unwrap() > -0.1);
        // Halfway down.
        let mid = [30.0, 40.0 - ENT_OPEN_LEN * 0.5 + 5.6];
        let f = u.floor(mid, -2.8).unwrap();
        assert!((f + 2.8).abs() < 0.2, "{f}");
        // The concourse floor at the station centre.
        assert_eq!(u.floor([0.0, 0.0], Y_CONCOURSE), Some(Y_CONCOURSE));
        // Platform below it.
        assert_eq!(u.floor([0.0, 0.0], Y_PLATFORM), Some(Y_PLATFORM));
        assert!(!u.walls.is_empty());
    }

    #[test]
    fn concourse_has_a_hole_over_each_platform_stair() {
        let u = Underground::new(&map());
        // Station axis is +x (yaw pi/2); stair centre at along 22 + 6.2 = 28.2, across -0.9.
        let over = [28.2, 0.9];
        assert_eq!(u.floor(over, Y_CONCOURSE), None);
        // On the stair at mid height.
        let f = u.floor(over, (Y_CONCOURSE + Y_PLATFORM) * 0.5).unwrap();
        assert!((f - (Y_CONCOURSE + Y_PLATFORM) * 0.5).abs() < 0.3);
    }

    #[test]
    fn arex_hall_and_transfer_passage() {
        let mut m = map();
        m.stations.push(Station { x: 270.0, z: -110.0, yaw: 0.8, line: 31, name: 1 });
        // An AREX exit by its hall, and another station's exit far away.
        m.entrances.push(Entrance { x: 300.0, z: -40.0, yaw: 3.9, exit_no: 7 });
        m.entrances.push(Entrance { x: 1500.0, z: 900.0, yaw: 0.0, exit_no: 2 });
        let u = Underground::new(&m);
        let n = |k: f32| u.features.chunks(7).filter(|f| f[0] == k).count();
        assert_eq!(n(F_STATION), 2);
        assert_eq!(n(F_TRANSFER), 1);
        assert_eq!(n(F_SHUTTER), 1);
        assert_eq!(u.spaces.iter().filter(|s| s.kind == PLATFORM).count(), 2);
        // The AREX concourse and platform at its node.
        assert_eq!(u.floor([270.0, -110.0], Y_CONCOURSE), Some(Y_CONCOURSE));
        // (the airport railroad lies deeper than Line 2)
        let ay = u.features.chunks(7).filter(|f| f[0] == F_STATION).nth(1).unwrap()[2];
        assert!(ay < Y_PLATFORM - 1.0);
        assert_eq!(u.floor([270.0, -110.0], ay), Some(ay));
        // Walk the transfer passage: every point between its ends has a concourse-level floor.
        let t = u.features.chunks(7).find(|f| f[0] == F_TRANSFER).unwrap();
        let (a, b) = ([t[1], t[3]], [t[5], t[6]]);
        let corner = u.spaces.iter().filter(|s| s.kind == CORRIDOR && (s.hx - TRANSFER_HALF_W).abs() < 1e-3).count();
        assert!(corner >= 2);
        assert!(u.floor(a, Y_CONCOURSE).is_some() && u.floor(b, Y_CONCOURSE).is_some());
    }

    #[test]
    fn a_transfer_station_gets_a_platform_per_line() {
        let mut m = map();
        // Station 5: Line 2 and Line 5 nodes 160 m apart, crossing; a Line 30 node of the same
        // name 900 m off is another station (its own hall, no passage).
        m.stations.push(Station { x: 900.0, z: 0.0, yaw: 1.5, line: 2, name: 5 });
        m.stations.push(Station { x: 1000.0, z: 125.0, yaw: 0.3, line: 5, name: 5 });
        m.stations.push(Station { x: 900.0, z: 900.0, yaw: 1.0, line: 30, name: 5 });
        for (x, z) in [(860.0, 40.0), (950.0, -40.0), (1040.0, 160.0), (860.0, 950.0), (950.0, 860.0)] {
            m.entrances.push(Entrance { x, z, yaw: 0.0, exit_no: 1 });
        }
        let u = Underground::new(&m);
        let st: Vec<&[f32]> = u.features.chunks(7).filter(|f| f[0] == F_STATION && f[6] == 5.0).collect();
        assert_eq!(st.iter().map(|f| f[5] as u8).collect::<Vec<_>>(), vec![2, 5, 30]);
        // each line's platform at its own depth, standing where its floor is
        for f in &st {
            assert_eq!(u.floor([f[1], f[3]], f[2]), Some(f[2]), "line {}", f[5]);
        }
        // one passage joins the Line 2 and Line 5 halls (the other 신촌 stands alone)
        let t: Vec<&[f32]> = u.features.chunks(7).filter(|f| f[0] == F_TRANSFER).collect();
        assert_eq!(t.len(), 1);
        assert!(u.floor([t[0][1], t[0][3]], Y_CONCOURSE).is_some() && u.floor([t[0][5], t[0][6]], Y_CONCOURSE).is_some());
        // no stair of one line cuts through another line's platform
        let dug: Vec<&Space> = u.spaces.iter().filter(|s| s.kind == PLATFORM || s.kind == PLAT_STAIR).collect();
        for (i, a) in dug.iter().enumerate() {
            for b in &dug[i + 1..] {
                if rects_overlap(a, b) && (a.kind == PLAT_STAIR || b.kind == PLAT_STAIR) {
                    assert!((a.y0 - b.y0).abs() < 0.01, "stair through another platform");
                }
            }
        }
    }

    #[test]
    fn every_reachable_station_gets_a_hall() {
        let mut m = map();
        // A second station 800 m away with two exits (its line unknown, no track axis), a second
        // node of the same station, and a third station with a single exit.
        m.stations.push(Station { x: 800.0, z: 100.0, yaw: 0.0, line: 0, name: 5 });
        m.stations.push(Station { x: 830.0, z: 120.0, yaw: 1.2, line: 4, name: 5 });
        m.stations.push(Station { x: -900.0, z: 0.0, yaw: 0.4, line: 6, name: 6 });
        m.entrances.push(Entrance { x: 760.0, z: 160.0, yaw: 0.0, exit_no: 1 });
        m.entrances.push(Entrance { x: 880.0, z: 60.0, yaw: 3.1, exit_no: 2 });
        m.entrances.push(Entrance { x: -930.0, z: 30.0, yaw: 0.0, exit_no: 1 });
        let u = Underground::new(&m);
        let st: Vec<&[f32]> = u.features.chunks(7).filter(|f| f[0] == F_STATION).collect();
        assert_eq!(st.len(), 2);
        // The hall stands at the Line 4 node (known lines before unknown ones), named 5.
        assert_eq!((st[1][1], st[1][3], st[1][5], st[1][6]), (830.0, 120.0, 4.0, 5.0));
        assert_eq!(st[1][2], platform_y(4));
        assert_eq!(u.floor([830.0, 120.0], platform_y(4)), Some(platform_y(4)));
        // Its exits lead in; the lone exit of the third station ends at a shutter.
        assert_eq!(u.features.chunks(7).filter(|f| f[0] == F_SHUTTER).count(), 1);
        assert_eq!(u.features.chunks(7).filter(|f| f[0] == F_EXIT_SIGN).count(), 3);
    }
}
