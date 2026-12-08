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
/// An intermediate floor of a deep station (B2, B3 ... above the platform): the landing hall
/// where one flight of the stack turns into the next. Its level is LEVEL_LANDING.
pub const LANDING: u8 = 6;
pub const LEVEL_LANDING: u8 = 2;
/// Least floor-to-floor height of a station's stack: a landing hall's clear height
/// (H_CONCOURSE), the slab under the floor above, and the platform hall's height under the
/// lowest landing.
pub const MIN_STOREY: f32 = 4.8;
/// A flight up to this rise opens through the floor above along its whole length (a well with
/// a balustrade, as a one-storey stair does); a longer one is an inclined tunnel that opens into
/// the floor above only for its last WELL_HEAD of rise, where the headroom needs it.
pub const WELL_RISE: f32 = 9.0;
pub const WELL_HEAD: f32 = 3.3;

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
    /// Collision by the walker's height (BIN_TOP downwards in BIN steps, `bin_grid` picks the
    /// grid of each bin): a street stair that runs over or down into a passage or hall, or a
    /// floor of a deep station's stack, only meets the walls at its height.
    grids: Vec<SegGrid>,
    bin_grid: Vec<usize>,
    empty: SegGrid,
    /// Collision segments per level, their top heights and the height band each one blocks
    /// (bottom, top; kept to add furniture later).
    segs: [Vec<[P2; 2]>; 2],
    tops: [Vec<f32>; 2],
    bands: [Vec<[f32; 2]>; 2],
}

/// Wall grids per walker height: from BIN_TOP down past the deepest floor, BIN apart.
const BIN_TOP: f32 = 0.5;
const BIN: f32 = 0.5;
/// About how many cells a wall grid may have (its cells grow where its walls spread far).
const GRID_CELLS: f32 = 12000.0;
/// What of a walker a wall can stop: from knee height to above the head (m over the feet).
const BODY_LO: f32 = 0.5;
const BODY_HI: f32 = 1.75;
const ANY: [f32; 2] = [f32::NEG_INFINITY, f32::INFINITY];

impl Default for Underground {
    fn default() -> Self {
        Underground {
            spaces: Vec::new(),
            walls: Vec::new(),
            features: Vec::new(),
            grids: Vec::new(),
            bin_grid: Vec::new(),
            empty: SegGrid::from_segments(&[], &[], 12.0),
            segs: [Vec::new(), Vec::new()],
            tops: [Vec::new(), Vec::new()],
            bands: [Vec::new(), Vec::new()],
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

/// Railway operators' stations (코레일 경의·중앙선 30, 공항철도 31), which the 서울교통공사 table
/// does not cover: (line, station, platform depth below ground in m, side platforms, basement
/// floors, how the depth was found). Where only the floor of the platform is known, the depth is
/// the median depth of the 서울교통공사 stations with that many basement floors (B2 12.96 m,
/// B4 24.29 m; station_depth.rs) and the row says ESTIMATED.
pub const RAIL_DEPTH: &[(u8, &str, f32, bool, u8, &str)] = &[
    // 공항철도 홍대입구: side platforms on B4 (namu.wiki, itwiki); depth not published. ESTIMATED.
    (31, "홍대입구", 24.29, true, 4, "estimated from B4"),
    // 공항철도 서울역: island platform on B7, 51.9 m (namu.wiki infobox).
    (31, "서울역", 51.90, false, 7, "namu.wiki"),
    // 경의·중앙선 가좌 (Yongsan line tunnel): side platforms on B4 (namu.wiki). ESTIMATED.
    (30, "가좌", 24.29, true, 4, "estimated from B4"),
    // 경의·중앙선 서강대: side platforms on B2 (namu.wiki). ESTIMATED.
    (30, "서강대", 12.96, true, 2, "estimated from B2"),
    // 경의·중앙선 서울역 and 신촌 stand at grade in reality. The game has no at-grade platforms,
    // so their boxes take the shallowest common form, B2. ESTIMATED (placeholder).
    (30, "서울역", 12.96, true, 2, "at grade in reality; B2 placeholder"),
    (30, "신촌", 12.96, false, 2, "at grade in reality; B2 placeholder"),
];

/// A station name as the depth tables spell it: no trailing 역 (the map has "서울역", the tables
/// "서울" for Line 1 and "서울역" for Line 4), no bracketed second name, and the tables' short
/// forms of a few names.
pub fn depth_key(name: &str) -> String {
    let mut n = name.trim();
    if let Some(i) = n.find('(') {
        n = n[..i].trim_end();
    }
    if n.chars().count() > 2 {
        n = n.strip_suffix('역').unwrap_or(n);
    }
    match n {
        "을지로3가" => "을지3가",
        "을지로4가" => "을지4가",
        other => other,
    }
    .to_string()
}

/// The station's own record: platform depth below the street (m), whether it has side
/// platforms, and how many basement floors it has. From 서울교통공사 역사심도정보 for Lines 1-8,
/// RAIL_DEPTH for the railway lines. None where neither has the station.
pub fn station_record(name: &str, line: u8) -> Option<(f32, bool, u8)> {
    let k = depth_key(name);
    crate::station_depth::STATION_DEPTH
        .iter()
        .find(|r| r.0 == line && depth_key(r.1) == k)
        .map(|r| (r.2, r.3, r.4))
        .or_else(|| RAIL_DEPTH.iter().find(|r| r.0 == line && depth_key(r.1) == k).map(|r| (r.2, r.3, r.4)))
}

/// Platform depth and side platforms of the station (see station_record).
pub fn station_real(name: &str, line: u8) -> Option<(f32, bool)> {
    station_record(name, line).map(|r| (r.0, r.1))
}

/// Platform floor, form and basement floors of a station box: the recorded depth (no clamping:
/// the climb from the concourse is built for whatever the depth is), else the line's usual
/// depth, an island and no floor count.
fn box_form(m: &MapData, st: &crate::data::Station) -> (f32, bool, u8) {
    line_form(m.names.get(st.name as usize).map_or("", |n| n.as_str()), box_line(m, st))
}

fn line_form(name: &str, line: u8) -> (f32, bool, u8) {
    match station_record(name, line) {
        Some((d, side, floors)) => (-d, side, floors),
        None => (platform_y(line), false, 0),
    }
}

/// How a box's platform is reached from its concourse (B1).
#[derive(Clone, Copy, Debug, PartialEq)]
pub enum Climb {
    /// One flight (with an escalator beside it on an island) at each end, through a well.
    Direct,
    /// One long inclined flight and escalator at each end, in a tunnel from the concourse to the
    /// platform's end (이대: 27 m deep on two floors).
    Incline,
    /// Intermediate floors (B2 .. above the platform): flights that turn back at a landing hall
    /// on every floor (충정로 Line 5: B5 at 31 m).
    Levels(u8),
}

/// Chooses the climb from the measured platform floor and the station's basement floors: an
/// intermediate floor for every basement floor between the concourse and the platform (fewer
/// where they would be lower than MIN_STOREY); a deep station with no floor between, an
/// incline; a shallow one, a single flight.
pub fn climb(yp: f32, floors: u8) -> Climb {
    let rise = Y_CONCOURSE - yp;
    let mut mezz = floors.saturating_sub(2);
    while mezz > 0 && rise / (mezz as f32 + 1.0) < MIN_STOREY {
        mezz -= 1;
    }
    if mezz > 0 {
        Climb::Levels(mezz)
    } else if rise <= WELL_RISE {
        Climb::Direct
    } else {
        Climb::Incline
    }
}

/// How far below the floor at its top a platform flight opens into that floor (see WELL_RISE).
pub fn well_depth(s: &Space) -> f32 {
    if (s.y1 - s.y0).abs() <= WELL_RISE {
        f32::INFINITY
    } else {
        WELL_HEAD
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
/// (the bank of machines stands against the -x wall between the side mouths and the hall's end,
/// clear of the passage that meets the wall at SIDE_MOUTH_Z)
const MACH_Z: f32 = 56.5;
/// Where the side passages of a box meet its long walls.
const SIDE_MOUTH_Z: f32 = 49.0;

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

    /// Ways a passage from p can join the concourse (knee, joint), the nearest mouth first.
    fn ways(&self, p: P2) -> Vec<(P2, P2)> {
        if self.mouths.is_empty() {
            return vec![self.joint(p)];
        }
        let mut ms = self.mouths.clone();
        ms.sort_by(|a, b| dist2(*a, p).partial_cmp(&dist2(*b, p)).unwrap());
        let l = self.f.local(p);
        ms.into_iter().map(|m| (self.f.world([l[0], self.f.local(m)[1]]), m)).collect()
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
            z = z.signum() * (MACH_Z - 3.6);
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
        let (mut u, halls) = Underground::halls(m);
        if !halls.is_empty() {
            u.entrances(m, &halls);
            u.build_walls();
        }
        u
    }

    /// Turns about the street stairs that would run down into a hall's paid area (past its gate
    /// lines) where the other way does not: the stair then lands outside the gates. The map
    /// gives where an exit stands; which way its stair runs is the game's estimate. Call before
    /// anything is built from the entrances. Returns how many were turned.
    pub fn settle_against_halls(m: &mut MapData) -> usize {
        let (_, halls) = Underground::halls(m);
        let paid = |e: &Entrance| {
            let r = entrance_rect(e);
            halls.iter().any(|h| rects_overlap(&r, &Space { c: h.f.c, yaw: h.f.yaw, hx: h.hx, hz: GATE_Z + 0.3, ..frame(h.f.c, h.f.yaw) }))
        };
        let mut turned = 0;
        for i in 0..m.entrances.len() {
            if !paid(&m.entrances[i]) {
                continue;
            }
            let mut f = m.entrances[i].clone();
            f.yaw = (f.yaw + std::f32::consts::PI).rem_euclid(std::f32::consts::TAU);
            let fr = entrance_rect(&f);
            if !paid(&f) && !m.entrances.iter().enumerate().any(|(k, o)| k != i && rects_overlap(&fr, &entrance_rect(o))) {
                m.entrances[i] = f;
                turned += 1;
            }
        }
        turned
    }

    /// The station boxes, halls, platforms and transfer passages (everything but the exits).
    fn halls(m: &MapData) -> (Underground, Vec<Hall>) {
        let mut u = Underground::default();
        let Some(st) = m.stations.iter().filter(|s| s.line == 2).min_by(|a, b| (a.x * a.x + a.z * a.z).partial_cmp(&(b.x * b.x + b.z * b.z)).unwrap()) else {
            return (u, Vec::new());
        };
        let c = [st.x, st.z];
        // Track axis, folded so "along" points roughly east (stable naming of the ends).
        let mut yaw = st.yaw;
        if yaw.sin() < 0.0 {
            yaw += std::f32::consts::PI;
        }
        let station = frame(c, yaw);
        let at = |x: f32, z: f32| station.world([x, z]);
        let (yp, side, floors) = box_form(m, st);
        u.features.extend_from_slice(&[F_STATION, c[0], yp, c[1], yaw, st.line as f32, st.name as f32]);

        // Concourse (B1) and platform (B2).
        let cc_half = [11.0, 62.0];
        u.spaces.push(Space { c, yaw, hx: cc_half[0], hz: cc_half[1], y0: Y_CONCOURSE, y1: Y_CONCOURSE, clear: H_CONCOURSE, kind: CONCOURSE, level: 0, open_start: false });
        u.platform_for(&station, PLATFORM_HALF_LEN, cc_half[0], yp, side, floors);
        let mouths = vec![at(0.0, -cc_half[1]), at(0.0, cc_half[1]), at(-cc_half[0], -SIDE_MOUTH_Z), at(cc_half[0], -SIDE_MOUTH_Z), at(-cc_half[0], SIDE_MOUTH_Z), at(cc_half[0], SIDE_MOUTH_Z)];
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
            // its recorded (or estimated, RAIL_DEPTH) depth and floors; the climb keeps within the
            // hall's middle whatever the depth
            let (ayp, aside, afl) = line_form(m.names.get(a.name as usize).map_or("", |n| n.as_str()), a.line);
            u.features.extend_from_slice(&[F_STATION, ac[0], ayp, ac[1], ayaw, a.line as f32, a.name as f32]);
            u.platform_for(&af, AR_PLATFORM_HALF_LEN, AR_HALF_W, ayp, aside, afl);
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
            let (pyp, pside, pfl) = box_form(m, p);
            let pline = box_line(m, p);
            u.features.extend_from_slice(&[F_STATION, pc[0], pyp, pc[1], pyaw, pline as f32, p.name as f32]);
            u.spaces.push(Space { c: pc, yaw: pyaw, hx: cc_half[0], hz: cc_half[1], y0: Y_CONCOURSE, y1: Y_CONCOURSE, clear: H_CONCOURSE, kind: CONCOURSE, level: 0, open_start: false });
            u.platform_for(&f, PLATFORM_HALF_LEN, cc_half[0], pyp, pside, pfl);
            let w = |x: f32, z: f32| f.world([x, z]);
            let mouths = vec![w(0.0, -cc_half[1]), w(0.0, cc_half[1]), w(-cc_half[0], -SIDE_MOUTH_Z), w(cc_half[0], -SIDE_MOUTH_Z), w(-cc_half[0], SIDE_MOUTH_Z), w(cc_half[0], SIDE_MOUTH_Z)];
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
                let (mut qy, qside, qfl) = line_form(name, ql);
                // Where its node is the first hall's own (one node for both lines), beside it.
                let base = if apart < 40.0 { f.world([cc_half[0] + AR_HALF_W + 14.0, 0.0]) } else { qn };
                let bf = frame(base, qyaw);
                // Try the node first, then along its line and to either side, until the
                // platform and its stairs keep clear of the platforms, stairs and landings
                // already dug; only where none of those does, a storey deeper than recorded.
                let mut placed = None;
                'tries: for deeper in [0.0f32, 6.5] {
                    for (ox, oz) in [(0.0, 0.0), (0.0, 40.0), (0.0, -40.0), (24.0, 0.0), (-24.0, 0.0), (0.0, 75.0), (0.0, -75.0), (24.0, 40.0), (-24.0, -40.0)] {
                        let y = qy - deeper;
                        let qc = bf.world([ox, oz]);
                        let qf = frame(qc, qyaw);
                        let mut t = Underground::default();
                        t.platform_for(&qf, PLATFORM_HALF_LEN, cc_half[0], y, qside, qfl);
                        let clash = t.spaces.iter().any(|a| {
                            u.spaces.iter().any(|b| {
                                let dug = |k: u8| k == PLATFORM || k == PLAT_STAIR || k == LANDING;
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
                u.platform_for(&qf, PLATFORM_HALF_LEN, cc_half[0], qy, qside, qfl);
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
        (u, halls)
    }

    /// Street entrances: stair from the canopy's open end, landing, passage to its hall.
    fn entrances(&mut self, m: &MapData, halls: &[Hall]) {
        let u = self;
        // Stairs and landings first, so the passages can keep out from under the low end of
        // every flight (where no one could walk beneath it).
        let mut ends: Vec<Option<(P2, usize)>> = Vec::new();
        let mut flights: Vec<Space> = Vec::new();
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
            // the flight below 2.4 m over the concourse floor, with its walls
            let low = 2.4 * run / depth;
            flights.push(Space { c: [bottom[0] - az[0] * low * 0.5, bottom[1] - az[1] * low * 0.5], yaw: e.yaw, hx: ENT_HALF_W + ENT_WALL, hz: low * 0.5, ..frame(bottom, e.yaw) });
            let h = (0..halls.len()).min_by(|a, b| halls[*a].dist(land_end).partial_cmp(&halls[*b].dist(land_end)).unwrap()).unwrap();
            if halls[h].dist(land_end) > REACH {
                // Another station's exit: the stair ends at its closed shutter.
                u.features.extend_from_slice(&[F_SHUTTER, land_end[0], Y_CONCOURSE, land_end[1], e.yaw, 3.6, e.exit_no as f32]);
                ends.push(None);
                continue;
            }
            ends.push(Some((land_end, h)));
            // Exit number sign over the passage at the landing, facing back down the passage.
            if e.exit_no > 0 {
                u.features.extend_from_slice(&[F_EXIT_SIGN, land_end[0], Y_CONCOURSE + 2.55, land_end[1], e.yaw + std::f32::consts::PI, e.exit_no as f32, 0.0]);
            }
        }
        // Passages in two legs (along the station axis, then across) so they meet the hall
        // squarely: to the nearest mouth whose legs pass under no low flight, unless that is
        // more than 60 m longer than the way to the nearest mouth.
        for (land_end, h) in ends.into_iter().flatten() {
            let legs = |(knee, j): (P2, P2)| {
                let mut v = vec![rect_between(land_end, knee, 2.0, Y_CONCOURSE, CORRIDOR, 0, 2.0)];
                if dist2(knee, j) > 0.01 {
                    v.push(rect_between(knee, j, 2.0, Y_CONCOURSE, CORRIDOR, 0, 2.0));
                }
                v
            };
            let len = |(knee, j): (P2, P2)| dist2(land_end, knee).sqrt() + dist2(knee, j).sqrt();
            let ways = halls[h].ways(land_end);
            let first = ways[0];
            let clear = |w: (P2, P2)| legs(w).iter().all(|l| !flights.iter().any(|f| rects_overlap(l, f)));
            let best = ways.iter().copied().filter(|w| len(*w) < len(first) + 60.0).find(|w| clear(*w)).unwrap_or(first);
            u.spaces.extend(legs(best));
        }
    }

    /// Island platform under a hall: two stairs up from its centre line, each with an
    /// escalator pair beside it; gate lines across the concourse and ticket machines.
    fn platform(&mut self, f: &Space, half_len: f32, cc_hx: f32, yp: f32, side: bool) {
        let yaw = f.yaw;
        let hx = if side { SIDE_HALF_W } else { PLATFORM_HALF_W };
        // (a shallow platform's hall is lower: its ceiling stays under the concourse slab)
        let clear = H_PLATFORM.min(Y_CONCOURSE - 0.4 - yp).max(3.0);
        self.spaces.push(Space { c: f.c, yaw, hx, hz: half_len, y0: yp, y1: yp, clear, kind: PLATFORM, level: 1, open_start: false });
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
        self.gates(f, cc_hx);
    }

    /// Gate lines across the concourse and ticket machines, at both ends of a box.
    fn gates(&mut self, f: &Space, cc_hx: f32) {
        let yaw = f.yaw;
        for sgn in [-1.0f32, 1.0] {
            let g = f.world([0.0, GATE_Z * sgn]);
            self.features.extend_from_slice(&[F_GATES, g[0], Y_CONCOURSE, g[1], yaw, cc_hx * 2.0, 0.0]);
            let mc = f.world([-cc_hx + 0.45, MACH_Z * sgn]);
            self.features.extend_from_slice(&[F_MACHINES, mc[0], Y_CONCOURSE, mc[1], yaw + std::f32::consts::FRAC_PI_2, 4.0, 0.0]);
        }
    }

    /// A box's platform and the way down to it, chosen from its measured depth and basement
    /// floors (see `climb`). Returns the climb built.
    fn platform_for(&mut self, f: &Space, half_len: f32, cc_hx: f32, yp: f32, side: bool, floors: u8) -> Climb {
        let c = climb(yp, floors);
        match c {
            Climb::Direct => self.platform(f, half_len, cc_hx, yp, side),
            Climb::Incline => self.platform_deep(f, half_len, cc_hx, yp, side, 0),
            Climb::Levels(m) => self.platform_deep(f, half_len, cc_hx, yp, side, m),
        }
        c
    }

    /// One bank of a flight in frame f: centred across the axis at x, along it at zc, running up
    /// along syaw from y0 to y1 over `run`. An island's bank is a stair with an escalator beside
    /// it; a side platform's, a stair against the wall.
    fn bank(&mut self, f: &Space, x: f32, zc: f32, syaw: f32, run: f32, y0: f32, y1: f32, side: bool) {
        if side {
            let sc = f.world([x, zc]);
            self.spaces.push(Space { c: sc, yaw: syaw, hx: 1.2, hz: run * 0.5, y0, y1, clear: 3.0, kind: PLAT_STAIR, level: 1, open_start: false });
            return;
        }
        let sc = f.world([x - 0.9, zc]);
        self.spaces.push(Space { c: sc, yaw: syaw, hx: 1.5, hz: run * 0.5, y0, y1, clear: 3.0, kind: PLAT_STAIR, level: 1, open_start: false });
        let ec = f.world([x + 1.6, zc]);
        self.features.extend_from_slice(&[F_ESCALATOR, ec[0], y0, ec[1], syaw, run, y1 - y0]);
    }

    /// A deep box: the platform under its hall and, at each end, either one long incline
    /// (`mezz` 0) or a stack of flights that turn back at a landing hall on every intermediate
    /// floor (`mezz` floors, evenly spaced between the concourse and the platform).
    ///
    /// The stack stands over the platform 22 m from the middle, like a one-storey stair: the
    /// first flight runs down inwards from the concourse; the next turns back outwards beside
    /// it, and so on, the lanes alternating so that each flight comes down through a well in
    /// the landing above and lands inside the landing below. The last flight lands on the
    /// platform (an island's middle, or against each side platform's outer wall).
    fn platform_deep(&mut self, f: &Space, half_len: f32, cc_hx: f32, yp: f32, side: bool, mezz: u8) {
        let yaw = f.yaw;
        let pi = std::f32::consts::PI;
        let hx = if side { SIDE_HALF_W } else { PLATFORM_HALF_W };
        self.spaces.push(Space { c: f.c, yaw, hx, hz: half_len, y0: yp, y1: yp, clear: H_PLATFORM, kind: PLATFORM, level: 1, open_start: false });
        let rise = Y_CONCOURSE - yp;
        // Lanes across the axis, the platform's own first: an island's in its middle with the
        // next beside it; a side platform's against its outer wall with the next inside it.
        let groups: Vec<[f32; 2]> = if side { vec![[-(SIDE_HALF_W - 1.2), -4.6], [SIDE_HALF_W - 1.2, 4.6]] } else { vec![[0.0, -5.3]] };
        if mezz == 0 {
            // Incline: at an escalator's 30 degrees, from the concourse inside the gate lines
            // down and outwards to near the platform's end.
            let run = rise * 1.732;
            let top = 30.0f32.min(half_len - 4.0 - run).max(4.0);
            for sgn in [-1.0f32, 1.0] {
                let zc = (top + run * 0.5) * sgn;
                // up the flight is inwards
                let syaw = if sgn > 0.0 { yaw + pi } else { yaw };
                for g in &groups {
                    self.bank(f, g[0], zc, syaw, run, yp, Y_CONCOURSE, side);
                }
            }
            self.gates(f, cc_hx);
            return;
        }
        let n = mezz as usize + 1;
        let h = rise / n as f32;
        let run = h * if h > 6.6 { 1.75 } else { 2.0 };
        let (zi, zo) = (22.0f32, 22.0 + run);
        for sgn in [-1.0f32, 1.0] {
            let zc = (zi + run * 0.5) * sgn;
            for k in 0..n {
                let y1 = Y_CONCOURSE - k as f32 * h;
                let y0 = if k + 1 == n { yp } else { y1 - h };
                let lane = (n - 1 - k) % 2;
                // flight 0 runs down inwards (up is outwards), flight 1 down outwards, ...
                let up_out = k % 2 == 0;
                let syaw = if (sgn > 0.0) == up_out { yaw } else { yaw + pi };
                for g in &groups {
                    self.bank(f, g[lane], zc, syaw, run, y0, y1, side);
                }
                if k == 0 {
                    continue;
                }
                // the landing on this floor: round both lanes, with room to turn at either end
                for g in &groups {
                    let ext = |x: f32| if side { [x - 1.5, x + 1.5] } else { [x - 2.7, x + 3.05] };
                    let (a, b) = (ext(g[0]), ext(g[1]));
                    let (x0, x1) = (a[0].min(b[0]), a[1].max(b[1]));
                    let c = f.world([(x0 + x1) * 0.5, (zi + zo) * 0.5 * sgn]);
                    self.spaces.push(Space { c, yaw, hx: (x1 - x0) * 0.5, hz: (zo - zi) * 0.5 + 4.0, y0: y1, y1, clear: H_CONCOURSE, kind: LANDING, level: LEVEL_LANDING, open_start: false });
                }
            }
        }
        self.gates(f, cc_hx);
    }

    /// Floors that meet at p within a step of each other count as one surface.
    fn joined(&self, i: usize, p: P2, y: f32) -> bool {
        self.spaces.iter().enumerate().any(|(j, s)| {
            j != i && (s.level == self.spaces[i].level || s.kind == PLAT_STAIR || self.spaces[i].kind == PLAT_STAIR) && s.contains(p, 0.0) && (s.floor(p) - y).abs() < 0.4 && !self.in_hole(j, p)
        })
    }

    /// A platform flight opens a hole in the floor at its top (all along a well, the last
    /// WELL_HEAD of rise of a tunnel), and where it stands in the hall at its foot there is no
    /// floor under it to walk.
    fn in_hole(&self, i: usize, p: P2) -> bool {
        let s = &self.spaces[i];
        if s.kind != CONCOURSE && s.kind != CORRIDOR && s.kind != PLATFORM && s.kind != LANDING {
            return false;
        }
        let y = s.floor(p);
        self.spaces.iter().any(|h| {
            if h.kind != PLAT_STAIR || !h.contains(p, -0.01) {
                return false;
            }
            let f = h.floor(p);
            let well = well_depth(h);
            if (h.y1 - y).abs() < 0.4 {
                return f < y - 0.3 && f > y - well;
            }
            // (a well's whole flight stands in the hall at its foot, as a one-storey stair on
            // its platform; a tunnel only up to that hall's ceiling)
            (h.y0 - y).abs() < 0.4 && (well.is_infinite() || f < y + s.clear)
        })
    }

    fn build_walls(&mut self) {
        let mut segs: [Vec<[P2; 2]>; 2] = [Vec::new(), Vec::new()];
        let mut bands: [Vec<[f32; 2]>; 2] = [Vec::new(), Vec::new()];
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
                    let q = [p[0] + nrm[0] * 0.05, p[1] + nrm[1] * 0.05];
                    self.joined(i, q, s.floor(p)) || self.stair_through(s, q)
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
                    self.spaces.iter().enumerate().any(|(j, o)| j != i && (o.level == s.level || o.kind == PLAT_STAIR || s.kind == PLAT_STAIR) && o.contains(p, 0.0) && (o.floor(p) - y).abs() < 0.4) || self.stair_through(s, p)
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
                            push_wall(&mut walls, &mut segs, &mut bands, s, at(t0), at(t1));
                            run = None;
                        }
                        _ => {}
                    }
                    last_t = t;
                }
                if let Some(t0) = run {
                    push_wall(&mut walls, &mut segs, &mut bands, s, at(t0), b);
                }
            }
        }
        // Hole railings: glass balustrades along the sides and low end of each platform stair's
        // opening in the floor at its top; the stair sides are solid walls down to its foot.
        bands[0].resize(segs[0].len(), ANY);
        for s in self.spaces.iter().filter(|s| s.kind == PLAT_STAIR) {
            let cs = s.corners();
            for (a, b) in [(cs[1], cs[2]), (cs[3], cs[0])] {
                rail(&mut segs[1], &mut bands[1], s, a, b);
            }
            // The low end of the opening is a railing upstairs (the way out downstairs).
            let t = (well_depth(s) / (s.y1 - s.y0).abs()).min(1.0);
            let lz = s.hz - 2.0 * s.hz * t;
            segs[1].push([s.world([-s.hx, lz]), s.world([s.hx, lz])]);
            bands[1].push([s.y1 - 0.3, s.y1 + 1.2]);
        }
        // (gate lines and machines stand on the concourse floor, so a street stair coming down
        // over them clears them)
        let conc = [Y_CONCOURSE - 0.3, Y_CONCOURSE + 2.2];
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
                    bands[0].push(conc);
                    if !fence {
                        // Cabinet depth (1.2 m) so nobody slips diagonally through.
                        segs[0].push([pt(u0, -0.6), pt(u0, 0.6)]);
                        segs[0].push([pt(u0 + w, -0.6), pt(u0 + w, 0.6)]);
                        bands[0].extend([conc, conc]);
                    }
                    u0 += 1.0;
                }
            } else if kind == F_MACHINES {
                let half = a * 0.55;
                let q = [pt(-half, -0.35), pt(half, -0.35), pt(half, 0.35), pt(-half, 0.35)];
                for k in 0..4 {
                    segs[0].push([q[k], q[(k + 1) % 4]]);
                    bands[0].push(conc);
                }
            } else if kind == F_ESCALATOR {
                // Escalator pair beside the stair: solid from its foot to the balustrade over its
                // top (ride is not simulated), like the stair's sides.
                let (run, rise) = (f[5], f[6]);
                let q = [pt(-1.15, 0.0), pt(1.15, 0.0), pt(1.15, run), pt(-1.15, run)];
                let q: Vec<P2> = q.iter().map(|p| [p[0] - az[0] * run * 0.5, p[1] - az[1] * run * 0.5]).collect();
                let e = Space { c: [x, z], yaw, hx: 1.15, hz: run * 0.5, y0: f[2], y1: f[2] + rise, clear: 3.0, kind: PLAT_STAIR, level: 1, open_start: false };
                for k in 0..4 {
                    rail(&mut segs[1], &mut bands[1], &e, q[k], q[(k + 1) % 4]);
                }
            }
        }
        // Screen doors along both platform edges (the platform space edge already walls them).
        // Side platforms: the screen doors stand inside the space, either side of the tracks.
        for sp in self.spaces.iter().filter(|s| s.kind == PLATFORM && s.hx > 7.0) {
            for sx in [-SIDE_EDGE, SIDE_EDGE] {
                segs[1].push([sp.world([sx, -sp.hz]), sp.world([sx, sp.hz])]);
                bands[1].push([sp.y0 - 0.05, sp.y0 + sp.clear]);
            }
        }
        // railings, gates, machines, escalators and screen doors stop a walker at any height
        for k in 0..2 {
            bands[k].resize(segs[k].len(), ANY);
        }
        self.walls = walls;
        self.tops = [vec![50.0; segs[0].len()], vec![50.0; segs[1].len()]];
        self.segs = segs;
        self.bands = bands;
        self.rebuild_grids();
    }

    /// A street stair passes through flat space `s` at p: its flight is there, above the floor
    /// but below the slab over it. The space's wall stays open across the flight (the stair comes
    /// down through it); the stair's own walls and the height bands keep both walkers apart.
    fn stair_through(&self, s: &Space, p: P2) -> bool {
        if s.level != 0 || s.y0 != s.y1 || s.kind == EXIT_STAIR || s.kind == PLAT_STAIR {
            return false;
        }
        self.spaces.iter().any(|t| t.kind == EXIT_STAIR && t.contains(p, 0.0) && {
            let f = t.floor(p);
            f > s.y0 + 0.4 && f < s.y0 + s.clear + 0.6
        })
    }

    fn rebuild_grids(&mut self) {
        // Per walker height, from BIN_TOP down past the deepest floor: the segments of every
        // level whose band meets the body of a walker standing anywhere in the bin. Stacked
        // floors (a landing over a platform, a concourse over a deep stair) so never meet each
        // other's walls. Neighbouring bins that hold the same segments share one grid; a grid
        // whose segments spread far (stations kilometres apart at one depth) gets coarser cells.
        let deepest = self.spaces.iter().map(|s| s.y0.min(s.y1)).fold(Y_PLATFORM, f32::min);
        let n = ((BIN_TOP - deepest + 1.0) / BIN).ceil() as usize;
        self.grids.clear();
        self.bin_grid.clear();
        let mut last: Option<Vec<(usize, usize)>> = None;
        for k in 0..n {
            let hi = BIN_TOP - k as f32 * BIN;
            let lo = hi - BIN;
            let mut ids = Vec::new();
            for lv in 0..2 {
                for (j, b) in self.bands[lv].iter().enumerate() {
                    if b[0] < hi + BODY_HI && b[1] > lo + BODY_LO {
                        ids.push((lv, j));
                    }
                }
            }
            if last.as_ref() != Some(&ids) {
                let sg: Vec<[P2; 2]> = ids.iter().map(|&(lv, j)| self.segs[lv][j]).collect();
                let tp: Vec<f32> = ids.iter().map(|&(lv, j)| self.tops[lv][j]).collect();
                let (mut mn, mut mx) = ([f32::MAX; 2], [f32::MIN; 2]);
                for q in sg.iter().flatten() {
                    mn = [mn[0].min(q[0]), mn[1].min(q[1])];
                    mx = [mx[0].max(q[0]), mx[1].max(q[1])];
                }
                let area = if sg.is_empty() { 0.0 } else { (mx[0] - mn[0]).max(1.0) * (mx[1] - mn[1]).max(1.0) };
                let cell = (area / GRID_CELLS).sqrt().max(12.0);
                self.grids.push(SegGrid::from_segments(&sg, &tp, cell));
                last = Some(ids);
            }
            self.bin_grid.push(self.grids.len() - 1);
        }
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
                // furniture stands on its level's floor: a stair passing above clears it
                // (on the platforms and landings: up to 5 m tall, a column, from its floor)
                self.bands[lv].push([if lv == 0 { Y_CONCOURSE - 0.3 } else { q[1] - 5.0 }, q[1]]);
            }
        }
        self.rebuild_grids();
    }

    /// Height bins, distinct wall grids, their cells and segments (memory check).
    pub fn grid_stats(&self) -> (usize, usize, usize, usize) {
        (self.bin_grid.len(), self.grids.len(), self.grids.iter().map(|g| g.w * g.h).sum(), self.grids.iter().map(|g| g.segs.len()).sum())
    }

    /// The walls that can stop a walker whose feet are at height y.
    pub fn grid(&self, y: f32) -> &SegGrid {
        if self.bin_grid.is_empty() {
            return &self.empty;
        }
        let k = ((BIN_TOP - y) / BIN).floor().clamp(0.0, (self.bin_grid.len() - 1) as f32) as usize;
        &self.grids[self.bin_grid[k]]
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

fn push_wall(walls: &mut Vec<f32>, segs: &mut [Vec<[P2; 2]>; 2], bands: &mut [Vec<[f32; 2]>; 2], s: &Space, a: P2, b: P2) {
    if dist2(a, b) < 0.01 {
        return;
    }
    walls.extend_from_slice(&[a[0], a[1], b[0], b[1], s.floor(a), s.floor(b), s.clear, s.level as f32]);
    let lv = (s.level as usize).min(1);
    if s.kind == PLAT_STAIR {
        rail(&mut segs[1], &mut bands[1], s, a, b);
        return;
    }
    if s.kind == EXIT_STAIR {
        // A street stair's walls in pieces of at most a metre, each blocking from under its
        // flight (the stair's slab) to its ceiling: a passage may run beneath the upper flight.
        let n = (dist2(a, b).sqrt()).ceil().max(1.0) as usize;
        for k in 0..n {
            let (t0, t1) = (k as f32 / n as f32, (k + 1) as f32 / n as f32);
            let p = [a[0] + (b[0] - a[0]) * t0, a[1] + (b[1] - a[1]) * t0];
            let q = [a[0] + (b[0] - a[0]) * t1, a[1] + (b[1] - a[1]) * t1];
            let (fp, fq) = (s.floor(p), s.floor(q));
            segs[lv].push([p, q]);
            bands[lv].push([fp.min(fq) - 0.3, fp.max(fq) + s.clear]);
        }
        return;
    }
    segs[lv].push([a, b]);
    bands[lv].push(if s.y0 != s.y1 { [s.y0.min(s.y1) - 0.05, s.y0.max(s.y1) + s.clear] } else { [s.y0 - 0.05, s.y0 + s.clear + 0.05] });
}

/// A wall along platform flight s from a to b: from under the flight up to the balustrade over
/// the opening at its top. A well's walls stand its whole height; a tunnel's, in pieces of at
/// most a metre, each from its own steps to its own ceiling (or the balustrade where it meets
/// the opening), so the floors it passes under keep their walls to themselves.
fn rail(segs: &mut Vec<[P2; 2]>, bands: &mut Vec<[f32; 2]>, s: &Space, a: P2, b: P2) {
    let (lo, hi) = (s.y0.min(s.y1), s.y0.max(s.y1));
    if well_depth(s).is_infinite() {
        segs.push([a, b]);
        bands.push([lo - 0.05, hi + 1.2]);
        return;
    }
    let n = (dist2(a, b).sqrt()).ceil().max(1.0) as usize;
    for k in 0..n {
        let (t0, t1) = (k as f32 / n as f32, (k + 1) as f32 / n as f32);
        let p = [a[0] + (b[0] - a[0]) * t0, a[1] + (b[1] - a[1]) * t0];
        let q = [a[0] + (b[0] - a[0]) * t1, a[1] + (b[1] - a[1]) * t1];
        let (fp, fq) = (s.floor(p), s.floor(q));
        segs.push([p, q]);
        bands.push([fp.min(fq) - 0.05, (fp.max(fq) + s.clear).min(hi + 1.2)]);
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

    /// Walks from p in steps of `d` with the game's floor and wall rules; returns where it ends.
    fn walk(u: &Underground, mut p: P2, mut y: f32, d: P2, n: usize) -> (P2, f32) {
        for _ in 0..n {
            let prev = p;
            p = [p[0] + d[0], p[1] + d[1]];
            u.grid(y).resolve(&mut p, crate::sim::BODY_R);
            match u.floor(p, y) {
                Some(f) => y = f,
                None => p = prev,
            }
        }
        (p, y)
    }

    #[test]
    fn a_street_stair_passes_over_a_passage() {
        // A passage along x at z = 0, and a street stair down along +z whose upper flight crosses
        // it (floor -0.5 .. -2.5 over the passage), landing beyond.
        let mut u = Underground::default();
        u.spaces.push(rect_between([-20.0, 0.0], [20.0, 0.0], 2.0, Y_CONCOURSE, CORRIDOR, 0, 0.0));
        u.spaces.push(Space { c: [0.0, 2.6], yaw: 0.0, hx: ENT_HALF_W, hz: 5.6, y0: 0.0, y1: Y_CONCOURSE, clear: 3.0, kind: EXIT_STAIR, level: 0, open_start: true });
        u.spaces.push(rect_between([0.0, 8.2], [0.0, 11.2], 1.8, Y_CONCOURSE, CORRIDOR, 0, 0.3));
        u.build_walls();
        // down the stair, over the passage, to the landing
        let (p, y) = walk(&u, [0.0, -2.95], 0.0, [0.0, 0.05], 260);
        assert!((y - Y_CONCOURSE).abs() < 0.01 && p[1] > 10.0, "stair walker stopped at {p:?} y {y}");
        // along the passage underneath it
        let (p, y) = walk(&u, [-15.0, 0.0], Y_CONCOURSE, [0.05, 0.0], 600);
        assert!((y - Y_CONCOURSE).abs() < 0.01 && p[0] > 14.0, "passage walker stopped at {p:?}");
        // and the passage is walled where no stair comes through
        let mut q = [-10.0, 1.9];
        u.grid(Y_CONCOURSE).resolve(&mut q, crate::sim::BODY_R);
        assert!(q[1] < 1.8);
    }

    #[test]
    fn side_mouths_are_clear_of_the_ticket_machines() {
        let u = Underground::new(&map());
        let f = frame([0.0, 0.0], std::f32::consts::FRAC_PI_2);
        for sx in [-1.0f32, 1.0] {
            for sz in [-1.0f32, 1.0] {
                for k in 0..15 {
                    let lz = sz * (SIDE_MOUTH_Z - 1.4 + k as f32 * 0.2);
                    let p = f.world([sx * 10.6, lz]);
                    let mut q = p;
                    u.grid(Y_CONCOURSE).resolve(&mut q, crate::sim::BODY_R);
                    assert!(dist2(p, q) < 1e-6, "mouth blocked at local ({}, {lz})", sx * 10.6);
                }
            }
        }
    }

    #[test]
    fn depth_records_match_the_map_names() {
        // the table writes Line 1's 서울역 as 서울 and Line 4's as 서울역; 애오개 is spelt 애오게 at source
        assert_eq!(station_real("서울역", 1).map(|r| r.0), Some(11.85));
        assert_eq!(station_real("서울역", 4).map(|r| r.0), Some(13.95));
        assert_eq!(station_real("애오개", 5).map(|r| r.0), Some(24.5));
        assert_eq!(station_real("을지로3가", 2).map(|r| r.0), Some(11.6));
        assert_eq!(station_record("홍대입구", 31).map(|r| r.2), Some(4));
        assert_eq!(climb(-10.05, 2), Climb::Direct);
        assert_eq!(climb(-27.31, 2), Climb::Incline);
        assert_eq!(climb(-30.94, 5), Climb::Levels(3));
        // 명동: B4 at 18.47 m, but two floors between would be lower than a storey
        assert_eq!(climb(-18.47, 4), Climb::Levels(1));
    }

    /// Every flight of a deep box walks top to foot, and each landing turns into the next flight.
    fn walk_down_every_flight(u: &Underground) {
        let flights: Vec<Space> = u.spaces.iter().filter(|s| s.kind == PLAT_STAIR).cloned().collect();
        for s in &flights {
            let d = s.world([0.0, -1.0]);
            let o = s.world([0.0, 0.0]);
            let (_, y) = walk(u, s.world([0.0, s.hz + 1.0]), s.y1, [(d[0] - o[0]) * 0.05, (d[1] - o[1]) * 0.05], ((2.0 * s.hz + 2.5) / 0.05) as usize);
            assert!((y - s.y0).abs() < 0.05, "stuck on the flight at {:?} at y {y}, want {}", s.c, s.y0);
            if (s.y0 - Y_CONCOURSE).abs() < 0.01 || !u.spaces.iter().any(|l| l.kind == LANDING && (l.y0 - s.y0).abs() < 0.01) {
                continue;
            }
            let t = flights.iter().filter(|t| (t.y1 - s.y0).abs() < 0.01 && t.hx == s.hx).min_by(|a, b| dist2(a.c, s.c).partial_cmp(&dist2(b.c, s.c)).unwrap()).unwrap();
            let (from, to) = (s.world([0.0, -s.hz - 1.2]), t.world([0.0, t.hz + 1.2]));
            let n = (dist2(from, to).sqrt() / 0.05).ceil() as usize;
            let (p, y) = walk(u, from, s.y0, [(to[0] - from[0]) / n as f32, (to[1] - from[1]) / n as f32], n);
            assert!(dist2(p, to) < 0.1 && (y - s.y0).abs() < 0.01, "stuck on the landing at {p:?}");
        }
    }

    #[test]
    fn a_deep_station_has_a_floor_for_each_basement_level() {
        // 충정로 Line 5: B5 at 30.94 m: three landings between the concourse and the platform
        // (a second station 900 m from the map's Line 2 box, with two exits)
        let mut m = map();
        m.names = vec!["".into(), "충정로".into()];
        m.stations.push(Station { x: 900.0, z: 0.0, yaw: 1.5, line: 5, name: 1 });
        m.entrances.push(Entrance { x: 860.0, z: 40.0, yaw: 0.0, exit_no: 1 });
        m.entrances.push(Entrance { x: 950.0, z: -40.0, yaw: 3.1, exit_no: 2 });
        let mut u = Underground::new(&m);
        u.add_bays(&[]);
        let plat = u.spaces.iter().find(|s| s.kind == PLATFORM && s.c[0] > 500.0).unwrap();
        assert!((plat.y0 + 30.94).abs() < 1e-3);
        let mut ys: Vec<f32> = u.spaces.iter().filter(|s| s.kind == LANDING).map(|s| s.y0).collect();
        ys.sort_by(|a, b| b.partial_cmp(a).unwrap());
        ys.dedup();
        assert_eq!(ys.len(), 3);
        for w in ys.windows(2) {
            assert!(w[0] - w[1] >= MIN_STOREY - 1e-3);
        }
        walk_down_every_flight(&u);
        // a walker on a landing does not meet the walls of the floor above or below
        let l = u.spaces.iter().find(|s| s.kind == LANDING).unwrap();
        let mut q = l.c;
        u.grid(l.y0).resolve(&mut q, crate::sim::BODY_R);
        assert!(u.floor(l.world([0.0, l.hz - 1.0]), l.y0).is_some());
    }

    #[test]
    fn a_deep_station_on_two_floors_has_long_inclines() {
        // 이대: 27.31 m on two floors: one long flight and escalator at each end
        let mut m = map();
        m.names = vec!["이대".into()];
        let mut u = Underground::new(&m);
        u.add_bays(&[]);
        assert_eq!(u.spaces.iter().filter(|s| s.kind == LANDING).count(), 0);
        let fl: Vec<&Space> = u.spaces.iter().filter(|s| s.kind == PLAT_STAIR).collect();
        assert_eq!(fl.len(), 2);
        for s in &fl {
            assert!((s.y0 + 27.31).abs() < 1e-3 && (s.y1 - Y_CONCOURSE).abs() < 1e-3);
            // the concourse is open over the top of the flight only, solid over the tunnel below
            let top = s.world([0.0, s.hz - 1.0]);
            assert_ne!(u.floor(top, Y_CONCOURSE), Some(Y_CONCOURSE));
            let low = s.world([0.0, s.hz - 20.0]);
            if u.spaces.iter().any(|c| c.kind == CONCOURSE && c.contains(low, 0.0)) {
                assert_eq!(u.floor(low, Y_CONCOURSE), Some(Y_CONCOURSE));
            }
        }
        walk_down_every_flight(&u);
    }

    #[test]
    fn a_stair_into_the_paid_area_is_turned_about() {
        let mut m = map();
        // An exit over the hall's paid area (the hall runs along x), its stair heading inwards.
        m.entrances = vec![Entrance { x: -50.0, z: 5.0, yaw: std::f32::consts::FRAC_PI_2, exit_no: 8 }];
        assert_eq!(Underground::settle_against_halls(&mut m), 1);
        assert!((m.entrances[0].yaw - 1.5 * std::f32::consts::PI).abs() < 1e-4);
        // A stair that already runs outwards stays as it is.
        assert_eq!(Underground::settle_against_halls(&mut m), 0);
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
