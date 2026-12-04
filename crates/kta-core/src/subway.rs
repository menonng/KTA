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

impl Underground {
    /// Builds the Line 2 station nearest the map origin that has entrances.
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
        let station = Space { c, yaw, hx: 0.0, hz: 0.0, y0: 0.0, y1: 0.0, clear: 0.0, kind: 255, level: 0, open_start: false };
        let at = |x: f32, z: f32| station.world([x, z]);
        u.features.extend_from_slice(&[F_STATION, c[0], Y_PLATFORM, c[1], yaw, st.line as f32, st.name as f32]);

        // Concourse (B1) and platform (B2).
        let cc_half = [11.0, 62.0];
        u.spaces.push(Space { c, yaw, hx: cc_half[0], hz: cc_half[1], y0: Y_CONCOURSE, y1: Y_CONCOURSE, clear: H_CONCOURSE, kind: CONCOURSE, level: 0, open_start: false });
        u.spaces.push(Space { c, yaw, hx: PLATFORM_HALF_W, hz: PLATFORM_HALF_LEN, y0: Y_PLATFORM, y1: Y_PLATFORM, clear: H_PLATFORM, kind: PLATFORM, level: 1, open_start: false });
        // Two stairs up from the platform centre line, each with an escalator pair beside it.
        let rise = Y_CONCOURSE - Y_PLATFORM;
        let run = rise * 2.0;
        for sgn in [-1.0f32, 1.0] {
            let z0 = 22.0 * sgn;
            let zc = z0 + run * 0.5 * sgn;
            let sc = at(-0.9, zc);
            let syaw = if sgn > 0.0 { yaw } else { yaw + std::f32::consts::PI };
            u.spaces.push(Space { c: sc, yaw: syaw, hx: 1.5, hz: run * 0.5, y0: Y_PLATFORM, y1: Y_CONCOURSE, clear: 3.0, kind: PLAT_STAIR, level: 1, open_start: false });
            let ec = at(1.6, zc);
            u.features.extend_from_slice(&[F_ESCALATOR, ec[0], Y_PLATFORM, ec[1], syaw, run, rise]);
        }
        // Gate lines across the concourse, ticket machines in the free areas.
        for sgn in [-1.0f32, 1.0] {
            let g = at(0.0, 44.0 * sgn);
            u.features.extend_from_slice(&[F_GATES, g[0], Y_CONCOURSE, g[1], yaw, cc_half[0] * 2.0, 0.0]);
            let mc = at(-cc_half[0] + 0.45, 53.0 * sgn);
            u.features.extend_from_slice(&[F_MACHINES, mc[0], Y_CONCOURSE, mc[1], yaw + std::f32::consts::FRAC_PI_2, 4.0, 0.0]);
        }

        // Street entrances: stair from the canopy's open end, landing, passage to a concourse mouth.
        let mouths = [at(0.0, -cc_half[1]), at(0.0, cc_half[1]), at(-cc_half[0], -52.0), at(cc_half[0], -52.0), at(-cc_half[0], 52.0), at(cc_half[0], 52.0)];
        let ents: Vec<&Entrance> = m.entrances.iter().collect();
        for e in ents {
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
            // Exit number sign over the passage at the landing, facing back down the passage.
            if e.exit_no > 0 {
                u.features.extend_from_slice(&[F_EXIT_SIGN, land_end[0], Y_CONCOURSE + 2.55, land_end[1], e.yaw + std::f32::consts::PI, e.exit_no as f32, 0.0]);
            }
            let mouth = *mouths.iter().min_by(|a, b| dist2(**a, land_end).partial_cmp(&dist2(**b, land_end)).unwrap()).unwrap();
            // Passage in two legs (along the station axis, then across) so it meets the box squarely.
            let l = station.local(land_end);
            let ml = station.local(mouth);
            let knee = station.world([l[0], ml[1]]);
            u.spaces.push(rect_between(land_end, knee, 2.0, Y_CONCOURSE, CORRIDOR, 0, 2.0));
            u.spaces.push(rect_between(knee, mouth, 2.0, Y_CONCOURSE, CORRIDOR, 0, 2.0));
        }
        u.build_walls();
        u
    }

    /// Floors that meet at p within a step of each other count as one surface.
    fn joined(&self, i: usize, p: P2, y: f32) -> bool {
        self.spaces.iter().enumerate().any(|(j, s)| {
            j != i && (s.level == self.spaces[i].level || s.kind == PLAT_STAIR) && s.contains(p, 0.0) && (s.floor(p) - y).abs() < 0.4 && !self.in_hole(j, p)
        })
    }

    /// A platform stair opens a hole in the concourse floor above it.
    fn in_hole(&self, i: usize, p: P2) -> bool {
        let s = &self.spaces[i];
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
                    self.spaces.iter().enumerate().any(|(j, o)| j != i && (o.level == s.level || o.kind == PLAT_STAIR) && o.contains(p, 0.0) && (o.floor(p) - y).abs() < 0.4)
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
        // on the concourse level; the stair sides are solid walls on the platform level.
        for s in self.spaces.iter().filter(|s| s.kind == PLAT_STAIR) {
            let cs = s.corners();
            for (a, b) in [(cs[1], cs[2]), (cs[3], cs[0]), (cs[0], cs[1])] {
                segs[0].push([a, b]);
                segs[1].push([a, b]);
            }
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
        self.walls = walls;
        self.tops = [vec![50.0; segs[0].len()], vec![50.0; segs[1].len()]];
        self.segs = segs;
        self.rebuild_grids();
    }

    fn rebuild_grids(&mut self) {
        self.grids = [SegGrid::from_segments(&self.segs[0], &self.tops[0], 12.0), SegGrid::from_segments(&self.segs[1], &self.tops[1], 12.0)];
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
}
