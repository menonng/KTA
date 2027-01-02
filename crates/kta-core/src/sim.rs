//! Simulation: player movement with building collision, and pedestrians.
//! Uses a uniform grid of wall segments; no physics engine is needed yet.

use crate::cellgrid::CellGrid;
use crate::data::{road, MapData};
use crate::geom::{closest_on_segment, FastMap, P2};

mod ahead;
mod aloft;
mod apart;
pub mod aside;
pub mod bench;
pub mod gather;
pub mod cross;

pub struct SegGrid {
    pub min: P2,
    pub cell: f32,
    /// Extent of the grid in cells (the walls' bounding box).
    pub w: usize,
    pub h: usize,
    /// Segment ids per cell, stored sparsely (empty blocks of the box hold nothing).
    pub cells: CellGrid,
    pub segs: Vec<[P2; 2]>,
    /// Wall height per segment (for the camera ray test).
    pub heights: Vec<f32>,
    /// Segments [0, walls) are building outlines, [walls, walls + signs) standing light boxes,
    /// the rest obstacle quads (4 each, in the order given): `World::contact_at` tells them apart.
    pub walls: u32,
    pub signs: u32,
    /// Doorways cut in building walls (on the wall line, from the client: a street shop's door,
    /// a broken shop front) and the height of their head: walking passes there, and rays (the
    /// camera's, rounds) under the head; vehicles do not.
    pub gaps: Vec<([P2; 2], f32)>,
}

/// Room kept in a grid for the walls of what the client builds (`append_obstacles`).
const ROOM: usize = 120_000;

impl SegGrid {
    /// A grid over explicit wall segments (with heights for the camera ray).
    pub fn from_segments(segs: &[[P2; 2]], heights: &[f32], cell: f32) -> SegGrid {
        let mut mn = [f32::MAX, f32::MAX];
        let mut mx = [f32::MIN, f32::MIN];
        for s in segs {
            for p in s {
                mn = [mn[0].min(p[0]), mn[1].min(p[1])];
                mx = [mx[0].max(p[0]), mx[1].max(p[1])];
            }
        }
        if segs.is_empty() {
            mn = [0.0, 0.0];
            mx = [1.0, 1.0];
        }
        SegGrid::index(mn, mx, cell, segs.to_vec(), heights.to_vec())
    }

    /// Bin the segments into cells over [mn, mx].
    fn index(mn: P2, mx: P2, cell: f32, segs: Vec<[P2; 2]>, heights: Vec<f32>) -> SegGrid {
        let w = (((mx[0] - mn[0]) / cell).ceil() as usize).max(1) + 1;
        let h = (((mx[1] - mn[1]) / cell).ceil() as usize).max(1) + 1;
        let cells = CellGrid::build(w, h, &|f| {
            for (i, s) in segs.iter().enumerate() {
                let x0 = ((s[0][0].min(s[1][0]) - mn[0]) / cell).floor().max(0.0) as usize;
                let x1 = ((s[0][0].max(s[1][0]) - mn[0]) / cell).floor().max(0.0) as usize;
                let z0 = ((s[0][1].min(s[1][1]) - mn[1]) / cell).floor().max(0.0) as usize;
                let z1 = ((s[0][1].max(s[1][1]) - mn[1]) / cell).floor().max(0.0) as usize;
                f([x0, x1, z0, z1], i as u32);
            }
        });
        let walls = segs.len() as u32;
        SegGrid { min: mn, cell, w, h, cells, segs, heights, walls, signs: 0, gaps: Vec::new() }
    }

    /// The segment a circle at `p` (radius `r`) cuts deepest into: (segment id, depth, unit
    /// normal pointing from the wall to the circle). None when it touches nothing.
    pub fn deepest(&self, p: P2, r: f32) -> Option<(u32, f32, P2)> {
        let cx = ((p[0] - self.min[0]) / self.cell).floor() as i64;
        let cz = ((p[1] - self.min[1]) / self.cell).floor() as i64;
        let mut best: Option<(u32, f32, P2)> = None;
        for dz in -1..=1 {
            for dx in -1..=1 {
                let (x, z) = (cx + dx, cz + dz);
                if x < 0 || z < 0 || x >= self.w as i64 || z >= self.h as i64 {
                    continue;
                }
                for &si in self.cells.get(x, z) {
                    let s = self.segs[si as usize];
                    let (c, _) = closest_on_segment(p, s[0], s[1]);
                    let d = [p[0] - c[0], p[1] - c[1]];
                    let l2 = d[0] * d[0] + d[1] * d[1];
                    if l2 >= r * r {
                        continue;
                    }
                    let l = l2.sqrt();
                    let depth = r - l;
                    if best.is_some_and(|b| b.1 >= depth) {
                        continue;
                    }
                    let n = if l > 1e-5 {
                        [d[0] / l, d[1] / l]
                    } else {
                        let e = [s[1][0] - s[0][0], s[1][1] - s[0][1]];
                        let el = (e[0] * e[0] + e[1] * e[1]).sqrt().max(1e-5);
                        [e[1] / el, -e[0] / el]
                    };
                    best = Some((si, depth, n));
                }
            }
        }
        best
    }

    /// Approximate bytes held.
    pub fn bytes(&self) -> usize {
        self.cells.bytes() + self.segs.len() * 16 + self.heights.len() * 4
    }

    pub fn new(m: &MapData, cell: f32) -> SegGrid {
        SegGrid::with_obstacles(m, cell, &[])
    }

    /// Walls plus extra solid footprints (corner quads with a height), e.g.
    /// parked cars and street cabinets from the prop generator.
    pub fn with_obstacles(m: &MapData, cell: f32, obstacles: &[([P2; 4], f32)]) -> SegGrid {
        // (millions of them: at their size and a little more, where doubling left half the room empty)
        let n = m.buildings.iter().map(|b| b.pts.len()).sum::<usize>() + 4 * (m.signs.iter().filter(|s| s.mount == 3).count() + obstacles.len()) + ROOM;
        let mut segs = Vec::with_capacity(n);
        let mut heights = Vec::with_capacity(n);
        let mut mn = [f32::MAX, f32::MAX];
        let mut mx = [f32::MIN, f32::MIN];
        let mut walls = 0u32;
        for b in &m.buildings {
            walls += b.pts.len() as u32;
            let n = b.pts.len();
            for i in 0..n {
                let a = b.pts[i];
                let c = b.pts[(i + 1) % n];
                segs.push([a, c]);
                heights.push(b.height + if b.height > 5.0 { 0.9 } else { 0.0 });
                for p in [a, c] {
                    mn[0] = mn[0].min(p[0]);
                    mn[1] = mn[1].min(p[1]);
                    mx[0] = mx[0].max(p[0]);
                    mx[1] = mx[1].max(p[1]);
                }
            }
        }
        // Standing light boxes on the pavement are solid too (low: the camera
        // ray passes over them).
        for sg in m.signs.iter().filter(|s| s.mount == 3) {
            let (sn, cs) = sg.yaw.sin_cos();
            let ax = [cs, -sn]; // face width axis
            let az = [sn, cs]; // face normal
            let (hx, hz) = (sg.w * 0.5 + 0.07, 0.22);
            let c = [sg.x, sg.z];
            let corner = |i: f32, j: f32| [c[0] + ax[0] * hx * i + az[0] * hz * j, c[1] + ax[1] * hx * i + az[1] * hz * j];
            let q = [corner(-1.0, -1.0), corner(1.0, -1.0), corner(1.0, 1.0), corner(-1.0, 1.0)];
            for i in 0..4 {
                segs.push([q[i], q[(i + 1) % 4]]);
                heights.push(1.2);
            }
        }
        let signs = segs.len() as u32 - walls;
        for (q, hgt) in obstacles {
            for i in 0..4 {
                segs.push([q[i], q[(i + 1) % 4]]);
                heights.push(*hgt);
            }
        }
        if segs.is_empty() {
            mn = [0.0, 0.0];
            mx = [1.0, 1.0];
        }
        let mut g = SegGrid::index(mn, mx, cell, segs, heights);
        g.walls = walls;
        g.signs = signs;
        g
    }

    /// Every wall that can be told again from the map and the obstacles: (place in `segs`, wall, height).
    /// (What stands between them, the light boxes, may have left the map since.)
    fn known(&self, m: &MapData, obstacles: &[([P2; 4], f32)], f: &mut dyn FnMut(usize, [P2; 2], f32)) {
        let mut k = 0;
        for b in &m.buildings {
            let (n, h) = (b.pts.len(), b.height + if b.height > 5.0 { 0.9 } else { 0.0 });
            for i in 0..n {
                f(k, [b.pts[i], b.pts[(i + 1) % n]], h);
                k += 1;
            }
        }
        k = (self.walls + self.signs) as usize;
        for (q, h) in obstacles {
            for i in 0..4 {
                f(k, [q[i], q[(i + 1) % 4]], if *h < 0.0 { f32::NEG_INFINITY } else { *h });
                k += 1;
            }
        }
    }

    /// For the state a build keeps (web/scripts/bakecore.mjs): the walls that `unfold` can write again are
    /// zeroed, a fifth of the whole state that need not be sent. False (and nothing done) where they are not
    /// what the map and the obstacles say.
    pub fn fold(&mut self, m: &MapData, obstacles: &[([P2; 4], f32)]) -> bool {
        let walls: usize = m.buildings.iter().map(|b| b.pts.len()).sum();
        if walls != self.walls as usize || walls + self.signs as usize + obstacles.len() * 4 != self.segs.len() {
            return false;
        }
        let mut same = true;
        self.known(m, obstacles, &mut |k, s, h| same &= self.segs[k] == s && (self.heights[k] == h || h == f32::NEG_INFINITY && self.heights[k] < 0.0));
        if same {
            let (a, b) = (walls, walls + self.signs as usize);
            for v in [0..a, b..self.segs.len()] {
                self.segs[v.clone()].fill([[0.0; 2]; 2]);
                self.heights[v].fill(0.0);
            }
        }
        same
    }

    /// The walls `fold` took out, back in.
    pub fn unfold(&mut self, m: &MapData, obstacles: &[([P2; 4], f32)]) {
        let (mut segs, mut heights) = (std::mem::take(&mut self.segs), std::mem::take(&mut self.heights));
        self.known(m, obstacles, &mut |k, s, h| {
            segs[k] = s;
            heights[k] = h;
        });
        (self.segs, self.heights) = (segs, heights);
    }

    /// More obstacle quads after the ones the grid has: the same grid as `with_obstacles` over
    /// the longer list, without going over every wall of the map again.
    pub fn append_obstacles(&mut self, obstacles: &[([P2; 4], f32)]) {
        let (first, more) = (self.segs.len(), obstacles.len() * 4);
        if self.segs.capacity() - first < more {
            self.segs.reserve_exact(more + ROOM);
            self.heights.reserve_exact(more + ROOM);
        }
        for (q, hgt) in obstacles {
            for i in 0..4 {
                self.segs.push([q[i], q[(i + 1) % 4]]);
                // (under nothing: a stair the client draws; the player goes up it, the crowd and the cars keep off)
                self.heights.push(if *hgt < 0.0 { f32::NEG_INFINITY } else { *hgt });
            }
        }
        let (mn, cell) = (self.min, self.cell);
        let segs = &self.segs[first..];
        self.cells.append(&|f| {
            for (i, s) in segs.iter().enumerate() {
                let x0 = ((s[0][0].min(s[1][0]) - mn[0]) / cell).floor().max(0.0) as usize;
                let x1 = ((s[0][0].max(s[1][0]) - mn[0]) / cell).floor().max(0.0) as usize;
                let z0 = ((s[0][1].min(s[1][1]) - mn[1]) / cell).floor().max(0.0) as usize;
                let z1 = ((s[0][1].max(s[1][1]) - mn[1]) / cell).floor().max(0.0) as usize;
                f([x0, x1, z0, z1], (first + i) as u32);
            }
        });
    }

    /// First wall hit along the 3D segment a -> b (x, y, z), as a fraction of
    /// its length in [0, 1] (1 = clear). Used to keep the camera out of walls.
    pub fn raycast(&self, a: [f32; 3], b: [f32; 3]) -> f32 {
        let (x0, x1) = (a[0].min(b[0]), a[0].max(b[0]));
        let (z0, z1) = (a[2].min(b[2]), a[2].max(b[2]));
        let cx0 = (((x0 - self.min[0]) / self.cell).floor() as i64).max(0);
        let cx1 = (((x1 - self.min[0]) / self.cell).floor() as i64).min(self.w as i64 - 1);
        let cz0 = (((z0 - self.min[1]) / self.cell).floor() as i64).max(0);
        let cz1 = (((z1 - self.min[1]) / self.cell).floor() as i64).min(self.h as i64 - 1);
        let d = [b[0] - a[0], b[2] - a[2]];
        let mut best = 1.0f32;
        for z in cz0..=cz1 {
            for x in cx0..=cx1 {
                for &si in self.cells.get(x, z) {
                    let s = self.segs[si as usize];
                    let e = [s[1][0] - s[0][0], s[1][1] - s[0][1]];
                    let den = d[0] * e[1] - d[1] * e[0];
                    if den.abs() < 1e-8 {
                        continue;
                    }
                    let w = [s[0][0] - a[0], s[0][1] - a[2]];
                    let t = (w[0] * e[1] - w[1] * e[0]) / den;
                    let u = (w[0] * d[1] - w[1] * d[0]) / den;
                    if t >= 0.0 && t < best && (0.0..=1.0).contains(&u) {
                        let y = a[1] + (b[1] - a[1]) * t;
                        if y < self.heights[si as usize] && !(si < self.walls && !self.gaps.is_empty() && self.in_gap_under([a[0] + d[0] * t, a[2] + d[1] * t], y)) {
                            best = t;
                        }
                    }
                }
            }
        }
        best
    }

    /// On a doorway (`gaps`): within 8 cm of one.
    fn in_gap(&self, c: P2) -> bool {
        self.in_gap_under(c, f32::NEG_INFINITY)
    }

    /// On a doorway, under its head at height `y`.
    fn in_gap_under(&self, c: P2, y: f32) -> bool {
        self.gaps.iter().any(|(g, top)| {
            let (q, _) = closest_on_segment(c, g[0], g[1]);
            y < *top && (q[0] - c[0]).powi(2) + (q[1] - c[1]).powi(2) < 0.0064
        })
    }

    /// Push a circle out of nearby wall segments.
    pub fn resolve(&self, p: &mut P2, r: f32) {
        self.resolve_above(p, r, f32::NEG_INFINITY)
    }

    /// As `resolve`, but segments whose top is at or below `clear` (m, the same datum as the
    /// segment heights) are passed over (the player in the air over a bollard, a parked car's
    /// bonnet, a parapet, a station bench).
    pub fn resolve_above(&self, p: &mut P2, r: f32, clear: f32) {
        for _ in 0..3 {
            let cx = ((p[0] - self.min[0]) / self.cell).floor() as i64;
            let cz = ((p[1] - self.min[1]) / self.cell).floor() as i64;
            let mut moved = false;
            for dz in -1..=1 {
                for dx in -1..=1 {
                    // (a grid without walls has no corner to count from)
                    let x = cx.saturating_add(dx);
                    let z = cz.saturating_add(dz);
                    if x < 0 || z < 0 || x >= self.w as i64 || z >= self.h as i64 {
                        continue;
                    }
                    for &si in self.cells.get(x, z) {
                        if self.heights.get(si as usize).is_some_and(|&h| h <= clear) {
                            continue;
                        }
                        let s = self.segs[si as usize];
                        let (c, _) = closest_on_segment(*p, s[0], s[1]);
                        let d = [p[0] - c[0], p[1] - c[1]];
                        let l2 = d[0] * d[0] + d[1] * d[1];
                        if l2 < r * r && si < self.walls && self.in_gap(c) {
                            continue;
                        }
                        if l2 < r * r {
                            let l = l2.sqrt();
                            let (nx, nz) = if l > 1e-5 {
                                (d[0] / l, d[1] / l)
                            } else {
                                // On the wall: push along the outward normal.
                                let e = [s[1][0] - s[0][0], s[1][1] - s[0][1]];
                                let el = (e[0] * e[0] + e[1] * e[1]).sqrt().max(1e-5);
                                (e[1] / el, -e[0] / el)
                            };
                            p[0] += nx * (r - l);
                            p[1] += nz * (r - l);
                            moved = true;
                        }
                    }
                }
            }
            if !moved {
                break;
            }
        }
    }
}

pub mod input {
    pub const FWD: u32 = 1;
    pub const BACK: u32 = 2;
    pub const LEFT: u32 = 4;
    pub const RIGHT: u32 = 8;
    pub const RUN: u32 = 16;
}

/// Player state laid out for zero-copy reads from JS: x, y, z, yaw, speed, phase.
#[derive(Default)]
pub struct Player {
    pub state: [f32; 6],
    vel: P2,
    /// Height of the feet above the ground (jump / vault, set from JS): low walls under it are passed over.
    pub lift: f32,
    /// In the air: no steering, the take-off velocity carries on.
    pub air: bool,
    /// Sprint build-up 0..1 while the run key is held (a sprint takes a second to reach top speed).
    pub boost: f32,
    /// Velocity forced from JS during a vault / roll (m/s, zero = none).
    pub push: P2,
}

impl Player {
    /// The frame the player moves in turned by `a` (rad, about the vertical, the way headings
    /// grow): the velocity and any forced push are turned with it, so a walker carried over into
    /// a frame turned by `a` (the subway car's own room) keeps going the same way on screen.
    pub fn turn_frame(&mut self, a: f32) {
        let (s, c) = a.sin_cos();
        let t = |v: P2| [v[0] * c + v[1] * s, -v[0] * s + v[1] * c];
        self.vel = t(self.vel);
        self.push = t(self.push);
    }

    /// `base`: the floor the feet are lifted from, on the datum of the grid's heights (the street's
    /// heights are over the pavement, 0; the station's are absolute, so its floor height).
    pub fn step(&mut self, grid: &SegGrid, base: f32, dt: f32, bits: u32, fwd: P2) {
        let right = [-fwd[1], fwd[0]];
        let mut mv = [0.0f32, 0.0f32];
        if bits & input::FWD != 0 {
            mv[0] += fwd[0];
            mv[1] += fwd[1];
        }
        if bits & input::BACK != 0 {
            mv[0] -= fwd[0];
            mv[1] -= fwd[1];
        }
        if bits & input::RIGHT != 0 {
            mv[0] += right[0];
            mv[1] += right[1];
        }
        if bits & input::LEFT != 0 {
            mv[0] -= right[0];
            mv[1] -= right[1];
        }
        let l = (mv[0] * mv[0] + mv[1] * mv[1]).sqrt();
        // Walk at an unhurried city pace (Seoul pedestrians average about 1.3 m/s; the player a
        // little brisker). The run key is a sprint: off the mark at 3.4 m/s, building to an
        // all-out 6.6 m/s (about 24 km/h) over a second and a half.
        let run = bits & input::RUN != 0 && l > 1e-4;
        if self.air {
        } else if run {
            self.boost = (self.boost + dt / 1.5).min(1.0);
        } else {
            self.boost = (self.boost - dt * 2.5).max(0.0);
        }
        let speed = if run { 3.4 + 3.2 * self.boost * self.boost.sqrt() } else { 1.4 };
        let target = if l > 1e-4 { [mv[0] / l * speed, mv[1] / l * speed] } else { [0.0, 0.0] };
        if self.push[0] != 0.0 || self.push[1] != 0.0 {
            self.vel = self.push;
        }
        let k = if self.push[0] != 0.0 || self.push[1] != 0.0 { 0.0 } else if self.air { (dt * 0.6).min(1.0) } else if run { (dt * 6.0).min(1.0) } else { (dt * 10.0).min(1.0) };
        self.vel[0] += (target[0] - self.vel[0]) * k;
        self.vel[1] += (target[1] - self.vel[1]) * k;
        let mut p = [self.state[0], self.state[2]];
        p[0] += self.vel[0] * dt;
        p[1] += self.vel[1] * dt;
        grid.resolve_above(&mut p, crate::sim::BODY_R, if self.lift > 0.05 { base + self.lift } else { f32::NEG_INFINITY });
        self.state[0] = p[0];
        self.state[2] = p[1];
        let sp = (self.vel[0] * self.vel[0] + self.vel[1] * self.vel[1]).sqrt();
        if sp > 0.2 && !self.air {
            let want = self.vel[0].atan2(self.vel[1]);
            let mut d = want - self.state[3];
            while d > std::f32::consts::PI {
                d -= std::f32::consts::TAU;
            }
            while d < -std::f32::consts::PI {
                d += std::f32::consts::TAU;
            }
            self.state[3] += d * (dt * 12.0).min(1.0);
        }
        self.state[4] = sp;
        self.state[5] = (self.state[5] + dt * sp * 1.9) % 1000.0;
    }
}

/// A place people go into: a shop's door (DOOR_SHOP) or the top of a subway stair (DOOR_SUBWAY).
#[derive(Clone, Copy)]
pub struct Door {
    pub p: P2,
    pub kind: u8,
}

pub const DOOR_SHOP: u8 = 0;
pub const DOOR_SUBWAY: u8 = 1;
/// Not in at any door: taken off the street by game code (riding the subway as a commuter).
const DOOR_NONE: u8 = 255;

/// Pedestrians walking along walkable polylines. SoA output: x, z, yaw, phase.
///
/// Nobody pops in or out where the player could see it: people come out onto the street out of
/// sight (behind the camera or beyond drawing distance), go home only once out of sight, walk on
/// from street to street at junctions (and across at corners) instead of pacing one street, step
/// into shops and come back out of them, stand about for a while, and go down the subway stairs,
/// where the station's own walkers (sim/commuters.ts) carry on as the same person.
pub struct Crowd {
    pub out: Vec<f32>,
    agents: Vec<Agent>,
    paths: Vec<Vec<P2>>,
    /// The map's road each path is.
    roads: Vec<u32>,
    /// Paths from here on lie on the streams' terraces (crate::channel).
    low_from: usize,
    /// ... and from here on above it (sim/aloft.rs), with the height of each of their points.
    high_from: usize,
    heights: Vec<Vec<f32>>,
    widths: Vec<f32>,
    /// Walked along the sides (a pavement, or the edges of a wide street with cars), not all over it.
    sided: Vec<bool>,
    /// How far out beyond `widths` people spread over a main road's pavement (m).
    outer: Vec<f32>,
    /// One-way halves of a dual carriageway: the pavement is on the right only (the left is
    /// the median or the bus lanes).
    /// The one pavement side a main-road path has (-1 right, 1 left), 0 for both or none.
    right_only: Vec<i8>,
    seed: u32,
    /// Only the first `active` agents are out on the street; the rest have gone home. It is
    /// `target` plus those the station holds (`held`), so the street keeps its numbers while
    /// some of its people are down in the subway.
    active: usize,
    /// Where the player was a step ago, and seconds until more people come out ahead (sim/ahead.rs).
    eye_was: Option<P2>,
    fill_t: f32,
    /// The doors have just become known: who was put down before that where it is too full moves.
    thin: bool,
    /// How crowded the player's street gets (`set_press`).
    press: f32,
    target: usize,
    /// First flattened vertex index of each path, and for every vertex (CSR: junc_off, junc) the
    /// other paths' vertices at the same place: the junctions.
    voff: Vec<u32>,
    junc_off: Vec<u32>,
    junc: Vec<(u32, u32)>,
    doors: Vec<Door>,
    dgrid: FastMap<(i32, i32), Vec<u32>>,
    /// Walkway segments (path, segment) by SCELL square: finding walkways near a point without
    /// looking through the whole city.
    sgrid: FastMap<(i32, i32), Vec<(u32, u32)>>,
    /// The camera: position and unit forward (keeps arrivals and departures out of sight).
    view: Option<(P2, P2)>,
    /// For the game: [agent, kind, x, z] per event (kind 1: went down a subway stair at x, z;
    /// 2: jumped aside for the player).
    pub events: Vec<f32>,
    /// What each agent is doing, for the renderer (one byte each): low 3 bits the reason for
    /// standing (STAND_*; 0 walking), then IN_GROUP, JOGGING, GROUP_LEAD, CROSSING, SKIPPING.
    pub info: Vec<u8>,
    /// Kind of each walkway (road::*), for where people stop to smoke.
    kinds: Vec<u8>,
    /// Hour of the day (0..24), set by the game: runners come out mornings and evenings.
    hour: f32,
    /// The streets with traffic and their crossings, and where each agent is on the way over one
    /// (sim/cross.rs).
    streets: Option<std::rc::Rc<crate::crossing::Streets>>,
    trips: Vec<cross::Trip>,
    /// The signal clock in seconds, as the lamps show it (set by the game every frame).
    pub clock: f32,
    /// Moving vehicles near the player, `cross::CAR` numbers each (written by the game), how many.
    pub cars: Vec<f32>,
    pub ncars: usize,
    /// People on the crossings after the last step, `cross::USER` numbers each, how many.
    pub users: Vec<f32>,
    pub nusers: usize,
    pub tally: cross::Tally,
    /// Places to sit and who is on the way to one (sim/bench.rs); how likely people are to sit
    /// down (0 in the rain, 1 on a mild day); who can (a body without a seated pose cannot).
    /// Places to stand with others for a while and who does (sim/gather.rs).
    gather: gather::Gather,
    seats: Vec<bench::Seat>,
    seat_grid: FastMap<(i32, i32), Vec<u32>>,
    rests: Vec<bench::Rest>,
    asks: Vec<(u32, u32)>,
    pub rest: f32,
    pub sitters: Vec<bool>,
    pub sat: u32,
    /// How many sit, or are on their way to it: past a sixth of the crowd few more do.
    resting: u32,
    /// Out of the running player's way (sim/aside.rs): each one's step to the side, his velocity.
    asides: Vec<aside::Aside>,
    /// Kept off one another and off what stands about (sim/apart.rs): the shift of each; the room beside each path.
    apart: Vec<P2>,
    room: apart::Room,
    /// Off: as they walked before (examples/crowdgap.rs measures both).
    pub spaced: bool,
    player_was: Option<P2>,
    /// The player is on another level than the street (over it, under it): nobody makes way.
    pub player_off: bool,
    /// His height over the pavement (for who walks on a deck or an upper floor: sim/aloft.rs).
    pub player_y: f32,
    /// Steps so far; who has a moving car right in their way (looked at in turn, every 4th step).
    tick: u32,
    halted: Vec<bool>,
    player_v: P2,
}

/// Why someone stands still (Crowd::info low bits).
pub const STAND_PLAIN: u8 = 1;
/// Looking in a shop window (facing the shop door).
pub const STAND_WINDOW: u8 = 2;
/// Having a smoke at the side of a lane or an alley.
pub const STAND_SMOKE: u8 = 3;
/// At a corner, waiting to go on.
pub const STAND_WAIT: u8 = 4;
/// Stopped with their companions, talking.
pub const STAND_CHAT: u8 = 5;
/// Behind the kerb, waiting to cross.
pub const STAND_SIGNAL: u8 = 6;
/// Sitting on a bench.
pub const STAND_SIT: u8 = 7;
/// Walking with others (a pair or three abreast).
pub const IN_GROUP: u8 = 8;
/// Out for a run.
pub const JOGGING: u8 = 16;
/// The one the others in the group keep up with.
pub const GROUP_LEAD: u8 = 32;
/// On the roadway of a crossing.
pub const CROSSING: u8 = 64;
/// A child skipping a few steps ahead of the grown-up it is out with.
pub const SKIPPING: u8 = 128;
const NO_LEAD: u32 = u32::MAX;
/// A child walks this far to the side of the grown-up (m), and skips this much faster (m/s).
const CHILD_GAP: f32 = 0.46;
const SKIP_PACE: f32 = 0.85;

/// Position written for pedestrians not out right now (far from everything).
pub const PARKED: f32 = 1.0e6;
/// Collision radius of the player's body (half the model's shoulder width plus clothing).
pub const BODY_R: f32 = 0.27;

/// Pedestrians farther than this from the player are moved back near them (all beyond drawing).
const RECYCLE: f32 = 215.0;
/// Beyond this people are not drawn at any quality setting.
const UNSEEN: f32 = 200.0;
/// In a crowded street (`press` above 1) people may be put down even in view this far off (m).
const FAR_ENOUGH: f32 = 110.0;
const DCELL: f32 = 16.0;
const SCELL: f32 = 40.0;

const WALK: u8 = 0;
const TO_DOOR: u8 = 1;
const INSIDE: u8 = 2;
const OUT_DOOR: u8 = 3;
const STAND: u8 = 4;

#[derive(Clone, Copy)]
struct Agent {
    path: usize,
    seg: usize,
    t: f32,
    dir: f32,
    speed: f32,
    lateral: f32,
    /// Lateral offset being eased to (after turning a corner).
    lat_to: f32,
    /// 0..1: which line over a wide pavement (`Crowd::outer`).
    line: f32,
    phase: f32,
    /// Sidestep around the player (metres, eased).
    dodge: f32,
    /// Seconds left running from something frightening (gunfire, a blast).
    panic: f32,
    /// Seconds left off the street: game code is driving this person (hit, fleeing, lying down).
    park: f32,
    mode: u8,
    /// Kind of door gone in at (DOOR_NONE: taken off the street by game code).
    dkind: u8,
    /// Mode clock: progress 0..1 (to / out of a door) or seconds left (inside, standing).
    mt: f32,
    /// Where the walk to a door began, and the door (or corner) point itself.
    from: P2,
    spot: P2,
    /// Seconds to the next look round (a door to go into, a pause).
    look: f32,
    /// Beyond `active` and out of sight: gone home.
    away: bool,
    /// Down in the subway, where the station's walkers draw them (until `emerge` or `release`).
    held: bool,
    /// Seconds before another try at bringing this one back near the player.
    retry: f32,
    /// Walking with agent `lead` (an earlier index), `gap` metres to its side (NO_LEAD: alone).
    lead: u32,
    gap: f32,
    /// Goes running at the hours runners are out.
    runner: bool,
    /// Why they stand (STAND_*), and which way they face meanwhile.
    why: u8,
    face: f32,
    /// Where along the segment the pavement line meets a carriageway with traffic, and whether
    /// that has been looked up since they last changed segment, side or direction.
    stop_t: f32,
    checked: bool,
    /// How fast they went this step (m/s), for the gait and the traffic.
    pace: f32,
    /// Seconds left falling back into step with their companion (after a street was crossed).
    ease: f32,
    /// Seconds since they last turned back from a street with no way over (counted down).
    turned: f32,
    /// A child out with a grown-up (`lead`): how far ahead of them it has got (m), and the
    /// seconds of skipping left.
    child: bool,
    ahead: f32,
    skip: f32,
}

fn rng(state: &mut u32) -> f32 {
    *state ^= *state << 13;
    *state ^= *state >> 17;
    *state ^= *state << 5;
    (*state as f32) / (u32::MAX as f32)
}

fn dist(a: P2, b: P2) -> f32 {
    ((a[0] - b[0]).powi(2) + (a[1] - b[1]).powi(2)).sqrt()
}

fn dcell(p: P2) -> (i32, i32) {
    ((p[0] / DCELL).floor() as i32, (p[1] / DCELL).floor() as i32)
}

fn scell(p: P2) -> (i32, i32) {
    ((p[0] / SCELL).floor() as i32, (p[1] / SCELL).floor() as i32)
}

fn pcell(p: P2) -> (i32, i32) {
    ((p[0] / 24.0).floor() as i32, (p[1] / 24.0).floor() as i32)
}

/// The squares (`pcell`) with a road down in a cutting in them, or next to one.
fn pit_cells(m: &MapData) -> FastMap<(i32, i32), ()> {
    let mut o = FastMap::default();
    for (p, h) in m.levels.iter().flat_map(|l| l.prof.iter().flatten().flat_map(|(p, h)| p.iter().zip(h))) {
        if *h < -0.9 && *h > -11.0 {
            let c = pcell(*p);
            (-1..=1).for_each(|x| (-1..=1).for_each(|z| { o.insert((c.0 + x, c.1 + z), ()); }));
        }
    }
    o
}

/// The parts of street-level way `ri` people walk on, and how far they keep to its middle (their
/// usual `wide` otherwise): main roads (`side`: 1 only the left pavement, -1 the right, 0 both)
/// without the parts whose pavement would hang over an underpass beside it, footways narrower along
/// the edge of one, lanes without the stretch where they go down into one.
fn clear_of_pits(m: &MapData, pits: &FastMap<(i32, i32), ()>, ri: usize, main: bool, side: i8, wide: f32) -> Vec<(Vec<P2>, f32)> {
    let r = &m.roads[ri];
    let Some(lv) = m.levels.as_ref() else { return vec![(r.pts.clone(), wide)] };
    if let (false, Some((p, h))) = (main, &lv.prof[ri]) {
        if matches!(r.kind & !crate::data::ONEWAY, road::PEDESTRIAN | road::FOOTWAY) {
            return vec![(r.pts.clone(), wide)];
        }
        // (a lane that goes down under the street has walls at its kerbs there: nobody walks in it)
        let mut out: Vec<(Vec<P2>, f32)> = Vec::new();
        let mut run: Vec<P2> = Vec::new();
        for k in 0..=p.len() {
            if k < p.len() && h[k] > -0.6 {
                run.push(p[k]);
            } else if run.windows(2).map(|s| dist(s[0], s[1])).sum::<f32>() > 8.0 {
                out.push((std::mem::take(&mut run), wide));
            } else {
                run.clear();
            }
        }
        return out;
    }
    let near = r.pts.windows(2).any(|w| {
        let n = (dist(w[0], w[1]) / 12.0).ceil().max(1.0) as usize;
        (0..=n).any(|k| pits.contains_key(&pcell([w[0][0] + (w[1][0] - w[0][0]) * k as f32 / n as f32, w[0][1] + (w[1][1] - w[0][1]) * k as f32 / n as f32])))
    });
    if !near {
        return vec![(r.pts.clone(), wide)];
    }
    let pit = |q: P2| {
        // (over the roof of a tunnel and on a slab across the cutting they do walk)
        lv.surface(q, -6.0, 5.0).is_some_and(|s| (s.1 as usize) < lv.nr || s.0 > -4.6)
            && !lv.slabs.iter().any(|s| (s.0[0] - q[0]).abs() + (s.0[1] - q[1]).abs() < 80.0 && dist(closest_on_segment(q, s.0, s.1).0, q) < s.2)
    };
    let beside = |c: P2, t: P2, o: f32| [c[0] + t[1] * o, c[1] - t[0] * o];
    // 0: as ever, 1: to the middle, 2: nobody
    let class = |c: P2, t: P2| -> u8 {
        if main {
            let off = wide.max(r.width * 0.5 + 1.5);
            return 2 * [1.0f32, -1.0].iter().filter(|&&s| side as f32 != -s).any(|s| pit(beside(c, t, off * s))) as u8;
        }
        // (0.9 m: the wall and the railing on it)
        if pit(c) || pit(beside(c, t, 0.9)) || pit(beside(c, t, -0.9)) { 2 } else { (pit(beside(c, t, wide + 0.9)) || pit(beside(c, t, -wide - 0.9))) as u8 }
    };
    let mut out: Vec<(Vec<P2>, u8)> = Vec::new();
    for w in r.pts.windows(2) {
        let len = dist(w[0], w[1]).max(1e-3);
        let t = [(w[1][0] - w[0][0]) / len, (w[1][1] - w[0][1]) / len];
        let n = (len / 4.0).ceil().max(1.0) as usize;
        let at = |k: usize| if k == n { w[1] } else { [w[0][0] + (w[1][0] - w[0][0]) * k as f32 / n as f32, w[0][1] + (w[1][1] - w[0][1]) * k as f32 / n as f32] };
        for k in 0..n {
            let c = class([(at(k)[0] + at(k + 1)[0]) * 0.5, (at(k)[1] + at(k + 1)[1]) * 0.5], t);
            match out.last_mut() {
                Some(l) if l.1 == c && k > 0 => *l.0.last_mut().unwrap() = at(k + 1),
                Some(l) if l.1 == c => l.0.push(at(k + 1)),
                _ => out.push((vec![at(k), at(k + 1)], c)),
            }
        }
    }
    if out.iter().all(|p| p.1 == 0) {
        return vec![(r.pts.clone(), wide)];
    }
    out.into_iter().filter(|p| p.1 < 2 && p.0.windows(2).map(|s| dist(s[0], s[1])).sum::<f32>() > 8.0).map(|(p, c)| (p, if c == 1 { wide.min(0.3) } else { wide })).collect()
}

/// The carriageways with several lanes and the median bus lanes, by cell.
struct Lanes(FastMap<(i32, i32), Vec<(u32, P2, P2)>>);

impl Lanes {
    const CELL: f32 = 24.0;
    const STRIP: f32 = 5.0;
    fn new(m: &MapData) -> Lanes {
        let mut g: FastMap<(i32, i32), Vec<(u32, P2, P2)>> = FastMap::default();
        for (ri, r) in m.roads.iter().enumerate() {
            if !matches!(r.kind & !crate::data::ONEWAY, road::PRIMARY | road::SECONDARY | road::TERTIARY | road::BUS) {
                continue;
            }
            let c = |v: f32| (v / Self::CELL).floor() as i32;
            for s in r.pts.windows(2) {
                let h = r.width * 0.5 + Self::STRIP;
                for x in c(s[0][0].min(s[1][0]) - h)..=c(s[0][0].max(s[1][0]) + h) {
                    for z in c(s[0][1].min(s[1][1]) - h)..=c(s[0][1].max(s[1][1]) + h) {
                        g.entry((x, z)).or_default().push((ri as u32, s[0], s[1]));
                    }
                }
            }
        }
        Lanes(g)
    }
    /// Would people on side `sd` (1 left, -1 right) of road `ri` walk in the lanes of a street running beside it, for
    /// a third of its length or more?
    fn beside(&self, m: &MapData, ri: usize, sd: f32) -> bool {
        let r = &m.roads[ri];
        let off = (r.width * 0.5 + 1.5) * sd;
        let (mut n, mut hit) = (0, 0);
        for s in r.pts.windows(2) {
            let d = [s[1][0] - s[0][0], s[1][1] - s[0][1]];
            let l = (d[0] * d[0] + d[1] * d[1]).sqrt();
            if l < 0.05 {
                continue;
            }
            let t = [d[0] / l, d[1] / l];
            let k = (l / 3.0).ceil() as usize;
            for q in 0..k {
                let u = (q as f32 + 0.5) / k as f32;
                let c = [s[0][0] + d[0] * u, s[0][1] + d[1] * u];
                let p = [c[0] + t[1] * off, c[1] - t[0] * off];
                n += 1;
                let y = m.road_lift(ri, c);
                hit += self.0.get(&((p[0] / Self::CELL).floor() as i32, (p[1] / Self::CELL).floor() as i32)).is_some_and(|v| {
                    v.iter().any(|&(o, a, b)| {
                        let e = [b[0] - a[0], b[1] - a[1]];
                        let el = (e[0] * e[0] + e[1] * e[1]).sqrt().max(1e-4);
                        // (over the strip of asphalt to a median bus lane or to the street's other half too:
                        // streets::median_gap, mesh.rs fills it)
                        let q = &m.roads[o as usize];
                        let strip = q.kind & !crate::data::ONEWAY == road::BUS || (q.name == r.name && q.kind == r.kind && !m.name(r.name).is_empty());
                        let h = q.width * 0.5 + if strip { Self::STRIP } else { -0.2 };
                        let at = crate::geom::closest_on_segment(p, a, b).0;
                        o as usize != ri && ((e[0] * t[0] + e[1] * t[1]) / el).abs() > 0.85 && crate::geom::dist2(at, p) < h * h && (m.road_lift(o as usize, at) - y).abs() < 2.0
                    })
                }) as i32;
            }
        }
        n > 0 && hit * 3 >= n
    }
}

impl Crowd {
    pub fn new(m: &MapData, count: usize, seed: u32) -> Crowd {
        let mut paths = Vec::new();
        let mut path_roads = Vec::new();
        let mut widths = Vec::new();
        let (mut sided, mut outer): (Vec<bool>, Vec<f32>) = Default::default();
        // Which pavement a main-road path has: 0 both, -1 the right only, 1 the left only.
        let mut right_only = Vec::new();
        let mut kinds: Vec<u8> = Vec::new();
        let pits = pit_cells(m);
        let lanes = Lanes::new(m);
        for (ri, r) in m.roads.iter().enumerate() {
            let base = r.kind & !crate::data::ONEWAY;
            let ok = matches!(
                base,
                road::PEDESTRIAN | road::FOOTWAY | road::RESIDENTIAL | road::SERVICE | road::TERTIARY | road::SECONDARY | road::PRIMARY
            );
            if !ok || r.pts.len() < 2 || crate::roadside::no_walking(m, ri) || aloft::instead(m, ri) {
                continue;
            }
            let main = matches!(base, road::PRIMARY | road::SECONDARY | road::TERTIARY);
            // (nor on the median side, a one-way carriageway's left, where the bus lanes or the other half begin)
            let free = |sd: f32| crate::roadside::pavement(m, ri, sd) > 0.0 && !(main && sd > 0.0 && r.kind & crate::data::ONEWAY != 0 && lanes.beside(m, ri, sd));
            let (l, rt) = (free(1.0), free(-1.0));
            if main && !l && !rt {
                // no pavement either side (a raised road, walls at the kerb): nobody walks it
                continue;
            }
            // (over 3 m they keep to the two sides, off the carriageway: a pedestrian street has none,
            // so there they are all over the middle however wide it is, clear of what the shops put out:
            // render/frontage.ts)
            let half = (r.width * 0.5 - 0.6).max(0.0);
            let side = if main && !(l && rt) { if rt { -1i8 } else { 1 } } else { 0 };
            // (서울로 7017: its planters stand along both edges, render/placeseoullo.ts)
            let wide = if m.levels.as_ref().is_some_and(|l| l.sky.get(ri) == Some(&true)) { half.min(1.8) } else if main { r.width * 0.5 + 1.5 } else if base == road::PEDESTRIAN { half.min((half - 1.6).clamp(3.0, 5.5)) } else { half };
            for (p, w) in clear_of_pits(m, &pits, ri, main, side, wide) {
                paths.push(p);
                path_roads.push(ri as u32);
                widths.push(w);
                // (a street for walking is walked over its whole width, not in a file down either side)
                sided.push(w > 3.0 && !matches!(base, road::PEDESTRIAN | road::FOOTWAY));
                outer.push(match base {
                    road::PRIMARY => 1.0,
                    road::SECONDARY => 0.55,
                    road::TERTIARY => 0.2,
                    _ => 0.0,
                });
                right_only.push(side);
                kinds.push(base);
            }
        }
        let low_from = paths.len();
        for (p, w) in m.streams.iter().flat_map(|c| c.walks()) {
            paths.push(p);
            widths.push(w);
            sided.push(w > 3.0);
            outer.push(0.0);
            right_only.push(0);
            kinds.push(road::FOOTWAY);
        }
        let high_from = paths.len();
        let mut heights = Vec::new();
        for (p, w, y) in aloft::walks(m) {
            paths.push(p);
            widths.push(w);
            heights.push(y);
            sided.push(false);
            outer.push(0.0);
            right_only.push(0);
            kinds.push(road::PEDESTRIAN);
        }
        let mut s = seed | 1;
        let mut agents: Vec<Agent> = Vec::new();
        if !paths.is_empty() {
            for _ in 0..count {
                let path = (rng(&mut s) * paths.len() as f32) as usize % paths.len();
                let segs = paths[path].len() - 1;
                let w = widths[path];
                let side = if right_only[path] != 0 { right_only[path] as f32 } else if rng(&mut s) < 0.5 { -1.0 } else { 1.0 };
                let lateral = if sided[path] { side * w } else { (rng(&mut s) * 2.0 - 1.0) * w };
                agents.push(Agent {
                    path,
                    seg: (rng(&mut s) * segs as f32) as usize % segs,
                    t: rng(&mut s),
                    dir: if rng(&mut s) < 0.5 { 1.0 } else { -1.0 },
                    speed: 0.95 + rng(&mut s) * 0.45, // 0.95-1.4 m/s (mean about 1.2)
                    lateral,
                    lat_to: lateral,
                    line: rng(&mut s),
                    phase: rng(&mut s) * 10.0,
                    dodge: 0.0,
                    panic: 0.0,
                    park: 0.0,
                    mode: WALK,
                    dkind: DOOR_NONE,
                    mt: 0.0,
                    from: [0.0, 0.0],
                    spot: [0.0, 0.0],
                    look: rng(&mut s) * 4.0,
                    away: false,
                    held: false,
                    retry: 0.0,
                    lead: NO_LEAD,
                    gap: 0.0,
                    runner: false,
                    why: 0,
                    face: 0.0,
                    stop_t: 0.0,
                    checked: false,
                    pace: 0.0,
                    ease: 0.0,
                    turned: 0.0,
                    child: false,
                    ahead: 0.0,
                    skip: 0.0,
                });
            }
            // Friends, couples and colleagues: half of the people are out in pairs, threes and a few
            // fours (the next indices keep up with the first, side by side; a fourth a step
            // behind); a few run.
            let mut i = 0;
            while i < agents.len() {
                let r = rng(&mut s);
                if r < 0.04 {
                    agents[i].runner = true;
                    i += 1;
                    continue;
                }
                if r < 0.35 && i + 1 < agents.len() {
                    let more = rng(&mut s);
                    let side = if rng(&mut s) < 0.5 { 1.0 } else { -1.0 };
                    let lead = agents[i];
                    let gaps: &[f32] = if more < 0.11 && i + 3 < agents.len() {
                        &[0.62, -0.62, 0.32]
                    } else if more < 0.38 && i + 2 < agents.len() {
                        &[0.62, -0.62]
                    } else {
                        &[0.6]
                    };
                    for (k, g) in gaps.iter().enumerate() {
                        let f = &mut agents[i + 1 + k];
                        *f = Agent { lead: i as u32, gap: g * side, phase: lead.phase + 0.37 * (k + 1) as f32, ..lead };
                    }
                    i += 1 + gaps.len();
                    continue;
                }
                i += 1;
            }
        }
        let out = vec![0.0; agents.len() * 4];
        // Junctions: vertices of different paths within 1.6 m of each other.
        let mut voff = Vec::with_capacity(paths.len());
        let mut owner: Vec<(u32, u32)> = Vec::new();
        let mut verts: Vec<P2> = Vec::new();
        for (pi, p) in paths.iter().enumerate() {
            voff.push(verts.len() as u32);
            for (vi, q) in p.iter().enumerate() {
                verts.push(*q);
                owner.push((pi as u32, vi as u32));
            }
        }
        let vc = |p: P2| ((p[0] / 2.0).floor() as i32, (p[1] / 2.0).floor() as i32);
        let mut vg: FastMap<(i32, i32), Vec<u32>> = FastMap::default();
        for (k, q) in verts.iter().enumerate() {
            vg.entry(vc(*q)).or_default().push(k as u32);
        }
        let mut junc_off = Vec::with_capacity(verts.len() + 1);
        let mut junc = Vec::new();
        for (k, q) in verts.iter().enumerate() {
            junc_off.push(junc.len() as u32);
            let (cx, cz) = vc(*q);
            for dx in -1..=1 {
                for dz in -1..=1 {
                    if let Some(l) = vg.get(&(cx + dx, cz + dz)) {
                        for &o in l {
                            let o = o as usize;
                            if owner[o].0 != owner[k].0 && dist(verts[o], *q) < 1.6 {
                                junc.push(owner[o]);
                            }
                        }
                    }
                }
            }
        }
        junc_off.push(junc.len() as u32);
        let mut sgrid: FastMap<(i32, i32), Vec<(u32, u32)>> = FastMap::default();
        for (pi, p) in paths.iter().enumerate() {
            for (si, w) in p.windows(2).enumerate() {
                let n = (dist(w[0], w[1]) / (SCELL * 0.5)).ceil().max(1.0) as usize;
                let mut last = None;
                for k in 0..=n {
                    let t = k as f32 / n as f32;
                    let c = scell([w[0][0] + (w[1][0] - w[0][0]) * t, w[0][1] + (w[1][1] - w[0][1]) * t]);
                    if last != Some(c) {
                        let l = sgrid.entry(c).or_default();
                        if l.last() != Some(&(pi as u32, si as u32)) {
                            l.push((pi as u32, si as u32));
                        }
                        last = Some(c);
                    }
                }
            }
        }
        let active = agents.len();
        let mut c = Crowd {
            trips: vec![cross::Trip::NONE; agents.len()],
            streets: None,
            clock: 0.0,
            cars: vec![0.0; cross::MAX_CARS * cross::CAR],
            ncars: 0,
            users: vec![0.0; cross::MAX_USERS * cross::USER],
            nusers: 0,
            tally: cross::Tally::default(),
            gather: gather::Gather::default(),
            seats: Vec::new(),
            seat_grid: FastMap::default(),
            rests: vec![bench::Rest::NONE; agents.len()],
            asks: Vec::new(),
            rest: 0.0,
            sitters: Vec::new(),
            sat: 0,
            resting: 0,
            asides: vec![aside::Aside::default(); agents.len()],
            apart: Vec::new(),
            room: apart::Room::default(),
            spaced: true,
            player_was: None,
            player_off: false,
            player_y: 0.0,
            tick: 0,
            halted: vec![false; agents.len()],
            player_v: [0.0; 2],
            out,
            agents,
            paths,
            roads: path_roads,
            low_from,
            high_from,
            heights,
            widths,
            sided,
            outer,
            right_only,
            seed: s,
            active,
            target: active,
            eye_was: None,
            fill_t: 0.0,
            thin: false,
            press: 1.0,
            voff,
            junc_off,
            junc,
            doors: Vec::new(),
            dgrid: FastMap::default(),
            sgrid,
            view: None,
            events: Vec::new(),
            info: Vec::new(),
            kinds,
            hour: 13.0,
        };
        c.step(0.0, None);
        c
    }

    /// Do people keep to the two sides of this street (it has a carriageway)?
    fn sided(&self, path: usize) -> bool {
        self.sided[path]
    }

    /// Is agent `i` down on a stream's terrace?
    pub fn low(&self, i: usize) -> bool {
        self.agents.get(i).is_some_and(|a| a.path >= self.low_from && a.path < self.high_from)
    }

    pub fn len(&self) -> usize {
        self.agents.len()
    }

    /// Only the first `n` people are kept: a start made ahead of time (web/scripts/bakecore.mjs)
    /// has as many as any quality tier asks for. (A group's leader has the lowest number of it.)
    pub fn keep(&mut self, n: usize) {
        if n >= self.agents.len() {
            return;
        }
        self.agents.truncate(n);
        self.out.truncate(n * 4);
        self.trips.truncate(n);
        self.rests.truncate(n);
        self.asides.truncate(n);
        self.apart.truncate(n);
        self.halted.truncate(n);
        self.info.truncate(n);
        (self.target, self.active) = (n, n);
    }

    /// How many pedestrians are out (the first `n`; time of day and place set it).
    pub fn set_active(&mut self, n: usize) {
        self.target = n;
        self.active = n.min(self.agents.len());
    }

    /// How crowded the street the player is in gets against an ordinary one (1: ordinary; the
    /// client's table by kind of street and hour, web/src/sim/streetkinds.ts). More than 1 also
    /// draws those put back near the player closer to him and off the back lanes.
    pub fn set_press(&mut self, k: f32) {
        self.press = k.clamp(0.5, 3.0);
    }

    /// Hour of the day (0..24): runners are out in the morning and the evening.
    pub fn set_hour(&mut self, h: f32) {
        self.hour = h;
    }

    /// The camera's position and its forward direction on the ground.
    pub fn set_view(&mut self, c: P2, fwd: P2) {
        let l = (fwd[0] * fwd[0] + fwd[1] * fwd[1]).sqrt();
        self.view = if l > 1e-4 { Some((c, [fwd[0] / l, fwd[1] / l])) } else { None };
    }

    /// The doors people may go in at (replaces the list; those inside keep where they went in).
    pub fn set_doors(&mut self, doors: Vec<Door>) {
        self.dgrid.clear();
        for (k, d) in doors.iter().enumerate() {
            self.dgrid.entry(dcell(d.p)).or_default().push(k as u32);
        }
        self.thin |= self.doors.is_empty() && !doors.is_empty();
        self.doors = doors;
    }

    /// Scale one pedestrian's walking pace (age and build: older people walk slower).
    pub fn scale_speed(&mut self, i: usize, f: f32) {
        if let Some(a) = self.agents.get_mut(i) {
            a.speed *= f.clamp(0.4, 1.5);
        }
    }

    /// The child `i` is out with the grown-up `l` (an earlier index) from now on: hand in hand,
    /// near enough, at the child's pace. False if either of them is with somebody else already or
    /// `l` is a runner.
    pub fn pair_child(&mut self, i: usize, l: usize) -> bool {
        if l >= i || i >= self.agents.len() || self.agents[l].runner || self.agents[l].lead != NO_LEAD || self.agents[l].child {
            return false;
        }
        let k = |j: usize| self.agents.get(j).is_some_and(|b| b.lead == l as u32) || self.agents.iter().any(|b| b.child && b.lead == l as u32);
        if k(l + 1) || self.agents[i + 1..].iter().take(3).any(|b| b.lead == i as u32) {
            return false;
        }
        let speed = self.agents[i].speed.min(self.agents[l].speed);
        self.agents[l].speed = speed;
        let a = &mut self.agents[i];
        (a.child, a.runner, a.lead, a.gap, a.speed) = (true, false, l as u32, CHILD_GAP, speed);
        // (they meet out of sight)
        a.away = true;
        true
    }

    /// The road agent `i` walks along.
    pub fn road_of(&self, i: usize) -> Option<usize> {
        self.agents.get(i).and_then(|a| self.roads.get(a.path)).map(|&r| r as usize)
    }

    /// Agent `i` leaves the street for `secs` seconds (game code draws and moves the person
    /// meanwhile); afterwards it walks back in somewhere out of sight. 0 ends it now.
    pub fn park(&mut self, i: usize, secs: f32) {
        if let Some(a) = self.agents.get_mut(i) {
            a.park = secs.max(0.0);
            a.panic = 0.0;
            if secs <= 0.0 {
                a.away = true;
            }
        }
    }

    /// Something frightening at `c`: everyone within `r` metres runs away along their walkway
    /// for about `secs` seconds. Returns how many took fright.
    pub fn scare(&mut self, c: P2, r: f32, secs: f32) -> usize {
        let mut n = 0;
        for i in 0..self.active {
            let (x, z) = (self.out[i * 4], self.out[i * 4 + 1]);
            let v = [x - c[0], z - c[1]];
            if v[0] * v[0] + v[1] * v[1] > r * r {
                continue;
            }
            let k = 0.7 + 0.6 * rng(&mut self.seed);
            let a = &mut self.agents[i];
            if a.mode == STAND {
                a.mode = WALK;
            }
            let path = &self.paths[a.path];
            let d = [path[a.seg + 1][0] - path[a.seg][0], path[a.seg + 1][1] - path[a.seg][1]];
            // Along the walkway, whichever way leads away.
            a.dir = if v[0] * d[0] + v[1] * d[1] >= 0.0 { 1.0 } else { -1.0 };
            a.panic = a.panic.max(secs * k);
            a.checked = false;
            let on_trip = a.mode == cross::TRIP;
            if on_trip {
                self.flee_trip(i);
            }
            n += 1;
        }
        n
    }

    /// Someone for the subway: an agent out of sight, taken off the street until `emerge` or
    /// `release` (the station's walkers draw them meanwhile). -1 if nobody suitable.
    pub fn borrow(&mut self) -> i32 {
        let mut best = -1i32;
        let mut bd = 0.0;
        for i in 0..self.active {
            let a = &self.agents[i];
            if a.mode != WALK || a.park > 0.0 || a.away || self.out[i * 4] >= PARKED {
                continue;
            }
            let p = [self.out[i * 4], self.out[i * 4 + 1]];
            if !self.hidden(p) {
                continue;
            }
            let d = self.view.map(|(c, _)| dist(p, c)).unwrap_or(0.0) + rng(&mut self.seed) * 40.0;
            if d > bd {
                bd = d;
                best = i as i32;
            }
        }
        if best >= 0 {
            let a = &mut self.agents[best as usize];
            a.mode = INSIDE;
            a.dkind = DOOR_NONE;
            a.mt = 1.0e9;
            a.held = true;
        }
        best
    }

    /// A borrowed (or subway-going) agent comes up onto the street at `p` and walks off.
    pub fn emerge(&mut self, i: usize, p: P2) {
        if i >= self.agents.len() || self.agents[i].mode != INSIDE {
            return;
        }
        // nearest walkway point (squares round about, widening)
        let mut best = (usize::MAX, 0usize, 0.0f32, f32::MAX);
        let (cx, cz) = scell(p);
        for ring in 0..4i32 {
            for dx in -ring..=ring {
                for dz in -ring..=ring {
                    if dx.abs().max(dz.abs()) != ring {
                        continue;
                    }
                    let Some(l) = self.sgrid.get(&(cx + dx, cz + dz)) else { continue };
                    for &(pi, s) in l {
                        let pts = &self.paths[pi as usize];
                        let (q, t) = closest_on_segment(p, pts[s as usize], pts[s as usize + 1]);
                        let d = dist(p, q);
                        if d < best.3 {
                            best = (pi as usize, s as usize, t, d);
                        }
                    }
                }
            }
            if best.0 != usize::MAX {
                break;
            }
        }
        if best.0 == usize::MAX {
            return;
        }
        let (pi, s, t, _) = best;
        let pts = &self.paths[pi];
        let d = [pts[s + 1][0] - pts[s][0], pts[s + 1][1] - pts[s][1]];
        let len = (d[0] * d[0] + d[1] * d[1]).sqrt().max(0.01);
        let n = [d[1] / len, -d[0] / len];
        let base = [pts[s][0] + d[0] * t, pts[s][1] + d[1] * t];
        let lat_now = (p[0] - base[0]) * n[0] + (p[1] - base[1]) * n[1];
        let w = self.widths[pi];
        let lat = if self.right_only[pi] != 0 { w * self.right_only[pi] as f32 } else if self.sided(pi) { w.copysign(lat_now) } else { lat_now.clamp(-w, w) };
        let dir = if rng(&mut self.seed) < 0.5 { 1.0 } else { -1.0 };
        let a = &mut self.agents[i];
        a.path = pi;
        a.seg = s;
        a.t = t;
        a.dir = dir;
        a.lateral = lat;
        a.lat_to = lat;
        a.dodge = 0.0;
        a.checked = false;
        a.mode = OUT_DOOR;
        a.mt = 0.0;
        a.spot = p;
        a.dkind = DOOR_NONE;
        a.away = false;
        a.held = false;
    }

    /// A borrowed agent will not come up where it went down (rode off, or was let go): it comes
    /// back onto the street out of sight a while later.
    pub fn release(&mut self, i: usize) {
        if let Some(a) = self.agents.get_mut(i) {
            if a.mode == INSIDE {
                a.dkind = DOOR_NONE;
                a.mt = 20.0 + rng(&mut self.seed) * 120.0;
            }
            a.held = false;
        }
    }

    /// Out of the camera's sight: beyond drawing, or off to the side or behind at some distance.
    fn hidden(&self, p: P2) -> bool {
        match self.view {
            None => true,
            Some((c, f)) => {
                let v = [p[0] - c[0], p[1] - c[1]];
                let d = (v[0] * v[0] + v[1] * v[1]).sqrt();
                if d > UNSEEN {
                    return true;
                }
                if d < 22.0 {
                    return false;
                }
                (v[0] * f[0] + v[1] * f[1]) / d < 0.2
            }
        }
    }

    /// Position on the walkway (with the sidestep) and heading.
    fn walk_pos(&self, a: &Agent) -> (P2, f32) {
        let path = &self.paths[a.path];
        let p0 = path[a.seg];
        let p1 = path[a.seg + 1];
        let d = [p1[0] - p0[0], p1[1] - p0[1]];
        let len = (d[0] * d[0] + d[1] * d[1]).sqrt().max(0.01);
        let n = [d[1] / len, -d[0] / len];
        let x = p0[0] + d[0] * a.t + n[0] * (a.lateral + a.dodge);
        let z = p0[1] + d[1] * a.t + n[1] * (a.lateral + a.dodge);
        ([x, z], (d[0] * a.dir).atan2(d[1] * a.dir))
    }

    /// How many of the people who could be at `p` are, 0..1: by the shops and station exits within
    /// some 25 m, and company standing there. A back lane has a tenth of a shopping street's, and
    /// the streets with doors every few steps on both sides the most.
    fn pull(&self, p: P2) -> f32 {
        if self.doors.is_empty() {
            return 1.0;
        }
        let near = self.company_near(p, 35.0);
        (0.1 + 0.026 * self.doors_near(p) + if near { 0.35 } else { 0.0 }).min(1.0)
    }

    fn doors_near(&self, p: P2) -> f32 {
        let (cx, cz) = dcell(p);
        (-1..=1).flat_map(|dx| (-1..=1).map(move |dz| (cx + dx, cz + dz))).filter_map(|k| self.dgrid.get(&k)).map(|l| l.len()).sum::<usize>() as f32
    }

    /// Whether a walkway `half` m wide to each side has all the people it draws within 8 m of `p`:
    /// one to 20 m2 where there is no shop, one a square metre where every step has one, more in a
    /// street that is crowded at this hour (`press`). Set by eye against the photographs.
    fn full(&self, p: P2, half: f32) -> bool {
        // (by the doors alone: people who stand there must not make room for more; before the
        // doors are known a street full of shops, see `thin`)
        let pull = if self.doors.is_empty() { 1.0 } else { (0.1 + 0.026 * self.doors_near(p)).min(1.0) };
        let most = 2.0 + 16.0 * 2.0 * half * (0.05 + 1.2 * (pull - 0.12).max(0.0) * self.press.max(1.0));
        let n = self.out.chunks_exact(4).filter(|o| (o[0] - p[0]).abs() < 8.0 && (o[1] - p[1]).abs() < 8.0).count();
        n as f32 >= most
    }

    /// How far round the player a crowded street's people are kept when he does not see them (m):
    /// the more crowded, the nearer.
    fn reach(&self) -> f32 {
        (UNSEEN / self.press.max(1.0).sqrt()).max(100.0)
    }

    /// Put agent `i` on a walkway point 25..200 m from `c` and out of sight. False if none found.
    fn respawn(&mut self, i: usize, c: P2) -> bool {
        if self.sgrid.is_empty() {
            return false;
        }
        // Back beside the companion, if they are out walking where nobody sees.
        let lead = self.agents[i].lead;
        if lead != NO_LEAD {
            let l = lead as usize;
            let la = self.agents[l];
            let lp = [self.out[l * 4], self.out[l * 4 + 1]];
            if la.mode == WALK && !la.away && la.park <= 0.0 && !la.held && lp[0] < PARKED && self.hidden(lp) && dist(lp, c) < RECYCLE {
                let a = &mut self.agents[i];
                let (gap, phase) = (a.gap, a.phase);
                *a = Agent { lead, gap, phase, child: a.child, runner: false, retry: 0.0, why: 0, checked: false, ..la };
                // Where they are now, so keep_up finds them together this very frame.
                self.out[i * 4] = lp[0];
                self.out[i * 4 + 1] = lp[1];
                return true;
            }
            // (a child does not set out alone)
            if self.agents[i].child {
                return false;
            }
        }
        if self.begin_at_place(i, c) || self.begin_seated(i, c) {
            return true;
        }
        let mut fallback = None;
        // (a street nobody has seen yet has people right round the player; a crowded one as many at
        // every distance from him rather than over the area)
        let busy = self.press > 1.0;
        let from = if self.view.is_none() { 5.0 } else { 25.0f32 };
        for n in 0..44 {
            // a point in the ring, then a walkway segment in its square: most of them within 90 m,
            // where one sees who it is (two in three), the others even over the area
            let u = rng(&mut self.seed);
            let r = if n % 3 != 2 { from + (90.0 - from) * if busy { u } else { u.sqrt() } } else { (from * from + u * (UNSEEN * UNSEEN - from * from)).sqrt() };
            let th = rng(&mut self.seed) * std::f32::consts::TAU;
            let q = [c[0] + r * th.cos(), c[1] + r * th.sin()];
            let Some(l) = self.sgrid.get(&scell(q)) else { continue };
            let (path, seg) = l[((rng(&mut self.seed) * l.len() as f32) as usize).min(l.len() - 1)];
            let (path, seg) = (path as usize, seg as usize);
            let pts = &self.paths[path];
            let (_, t0) = closest_on_segment(q, pts[seg], pts[seg + 1]);
            let len = dist(pts[seg], pts[seg + 1]).max(0.01);
            let t = (t0 + (rng(&mut self.seed) * 2.0 - 1.0) * (SCELL * 0.5 / len)).clamp(0.0, 1.0);
            let p = [pts[seg][0] + (pts[seg + 1][0] - pts[seg][0]) * t, pts[seg][1] + (pts[seg + 1][1] - pts[seg][1]) * t];
            let d = dist(p, c);
            if !(from..UNSEEN).contains(&d) || busy && dist(p, [self.out[i * 4], self.out[i * 4 + 1]]) < 20.0 {
                continue;
            }
            // (more of them where the shops are, on the streets closed to cars above all; anywhere
            // rather than nowhere)
            let pull = self.pull(p);
            let street = match self.kinds[path] {
                road::PEDESTRIAN => 1.0,
                road::PRIMARY | road::SECONDARY | road::TERTIARY => 0.8,
                // (a lane with a door every few steps, all of them open: nearly a street of its own)
                _ => 0.35 + 0.55 * pull,
            };
            if n < 34 && rng(&mut self.seed) > pull.powf(self.press.max(1.0)) * street {
                continue;
            }
            // (nobody starts out on a roadway: a junction, a footway drawn along a street)
            let main = self.sided(path);
            if [1.0, -1.0, 0.0].into_iter().take(if main { 2 } else { 3 }).any(|sd| {
                let a = Agent { path, seg, t, lateral: self.widths[path] * sd, dodge: 0.0, ..self.agents[i] };
                self.streets().is_some_and(|s| s.inside(self.walk_pos(&a).0))
            })
            {
                continue;
            }
            // (in a crowded street somebody more a hundred metres off among all the others is not noticed)
            if busy && d > if self.hidden(p) { self.reach() } else { UNSEEN } {
                continue;
            }
            if !self.hidden(p) && !(busy && d > FAR_ENOUGH) {
                if d > 150.0 && fallback.is_none() {
                    fallback = Some((path, seg, t));
                }
                continue;
            }
            // (nor one more where it is full already: by a square with one path everybody would stand
            // in one line)
            if self.full(p, if main { 2.0 } else { self.widths[path] + 0.5 }) {
                continue;
            }
            self.place(i, path, seg, t);
            // (written down now: the next one put out this frame counts them)
            let at = self.walk_pos(&self.agents[i]).0;
            (self.out[i * 4], self.out[i * 4 + 1]) = (at[0], at[1]);
            return true;
        }
        if let Some((path, seg, t)) = fallback.filter(|_| self.view.is_none()) {
            self.place(i, path, seg, t);
            return true;
        }
        false
    }

    fn place(&mut self, i: usize, path: usize, seg: usize, t: f32) {
        let w = self.widths[path];
        let side = if self.right_only[path] != 0 { self.right_only[path] as f32 } else if rng(&mut self.seed) < 0.5 { -1.0 } else { 1.0 };
        let lat = if self.sided(path) { side * w } else { (rng(&mut self.seed) * 2.0 - 1.0) * w };
        let dir = if rng(&mut self.seed) < 0.5 { 1.0 } else { -1.0 };
        let look = rng(&mut self.seed) * 4.0;
        let a = &mut self.agents[i];
        a.path = path;
        a.seg = seg;
        a.t = t;
        a.dir = dir;
        a.lateral = lat;
        a.lat_to = lat;
        a.dodge = 0.0;
        a.panic = 0.0;
        a.mode = WALK;
        a.dkind = DOOR_NONE;
        a.look = look;
        a.away = false;
        a.checked = false;
        a.ease = 0.0;
    }

    /// At vertex `v` of path `a.path`: another path meeting there to turn into, if any (always
    /// at a path's end, now and then in its middle). Returns (path, vertex).
    fn junction(&mut self, path: usize, v: usize, at_end: bool) -> Option<(usize, usize)> {
        let k = self.voff[path] as usize + v;
        let (lo, hi) = (self.junc_off[k] as usize, self.junc_off[k + 1] as usize);
        if lo == hi || (!at_end && rng(&mut self.seed) > 0.3) {
            return None;
        }
        let j = lo + ((rng(&mut self.seed) * (hi - lo) as f32) as usize).min(hi - lo - 1);
        let (q, qv) = (self.junc[j].0 as usize, self.junc[j].1 as usize);
        // (few of a shopping street's crowd turn up a back lane)
        if self.press > 1.0 && !at_end {
            let on = |p: usize, v: usize| self.paths[p][if v + 2 < self.paths[p].len() { v + 2 } else { v.saturating_sub(2) }];
            if self.pull(on(q, qv)) < 0.6 * self.pull(self.paths[path][v]) && rng(&mut self.seed) > 0.2 {
                return None;
            }
        }
        Some((q, qv))
    }

    /// On to the next segment of the walkway, from where they are: on a wide road the pavement's
    /// line breaks at a bend by metres, so they ease over to it as they walk.
    fn round_bend(&self, a: &mut Agent, pos: P2) {
        let (p0, p1) = (self.paths[a.path][a.seg], self.paths[a.path][a.seg + 1]);
        let d = [p1[0] - p0[0], p1[1] - p0[1]];
        let len = (d[0] * d[0] + d[1] * d[1]).sqrt().max(0.01);
        let v = [pos[0] - p0[0], pos[1] - p0[1]];
        a.t = (v[0] * d[0] + v[1] * d[1]) / (len * len);
        a.lateral = (v[0] * d[1] - v[1] * d[0]) / len - a.dodge;
    }

    /// Turn agent `a` (now at `pos`) into path q at its vertex qv. A corner more than a step
    /// away (across the road) is walked to in a straight line.
    fn turn(&mut self, a: &mut Agent, pos: P2, q: usize, qv: usize) {
        let pts = &self.paths[q];
        let last = pts.len() - 1;
        let dir = if qv == 0 {
            1.0
        } else if qv == last {
            -1.0
        } else {
            // the way that does not lead back across the road, if there is one
            let ahead = |dd: f32| {
                let o = if dd > 0.0 { pts[qv + 1] } else { pts[qv - 1] };
                (o[0] - pts[qv][0]) * (pos[0] - pts[qv][0]) + (o[1] - pts[qv][1]) * (pos[1] - pts[qv][1])
            };
            let r = rng(&mut self.seed);
            let first = if r < 0.5 { 1.0 } else { -1.0 };
            if ahead(first) >= -1.0 { first } else { -first }
        };
        let (seg, t) = if dir > 0.0 { (qv, 0.0) } else { (qv - 1, 1.0) };
        let p0 = pts[seg];
        let p1 = pts[seg + 1];
        let d = [p1[0] - p0[0], p1[1] - p0[1]];
        let len = (d[0] * d[0] + d[1] * d[1]).sqrt().max(0.01);
        let n = [d[1] / len, -d[0] / len];
        let vtx = pts[qv];
        let lat_now = (pos[0] - vtx[0]) * n[0] + (pos[1] - vtx[1]) * n[1];
        let w = self.widths[q];
        let lat = if self.right_only[q] != 0 { w * self.right_only[q] as f32 } else if self.sided(q) { w.copysign(lat_now) } else { lat_now.clamp(-w, w) };
        a.path = q;
        a.seg = seg;
        a.t = t;
        a.dir = dir;
        a.lateral = lat;
        a.lat_to = lat;
        // (where they were stepping round somebody is in `lat` already: counted twice, it was a leap)
        a.dodge = 0.0;
        a.checked = false;
        let target = [vtx[0] + n[0] * lat, vtx[1] + n[1] * lat];
        if dist(target, pos) > 0.25 {
            a.mode = OUT_DOOR;
            a.mt = 0.0;
            a.spot = pos;
            a.dkind = DOOR_NONE;
        }
    }

    /// The nearest shop door within `r` metres of `p`.
    fn shop_near(&self, p: P2, r: f32) -> Option<P2> {
        let (cx, cz) = dcell(p);
        let mut best: Option<(P2, f32)> = None;
        for dx in -1..=1 {
            for dz in -1..=1 {
                if let Some(l) = self.dgrid.get(&(cx + dx, cz + dz)) {
                    for &k in l {
                        let d = self.doors[k as usize];
                        let e = dist(d.p, p);
                        if d.kind == DOOR_SHOP && e < r && best.map(|b| e < b.1).unwrap_or(true) {
                            best = Some((d.p, e));
                        }
                    }
                }
            }
        }
        best.map(|b| b.0)
    }

    /// Within a few metres of the end of the walkway segment ahead, where another walkway meets it.
    fn near_corner(&self, a: &Agent) -> bool {
        let path = &self.paths[a.path];
        let len = dist(path[a.seg], path[a.seg + 1]).max(0.01);
        let (v, left) = if a.dir > 0.0 { (a.seg + 1, (1.0 - a.t) * len) } else { (a.seg, a.t * len) };
        if left > 3.5 {
            return false;
        }
        let k = self.voff[a.path] as usize + v;
        self.junc_off[k + 1] > self.junc_off[k]
    }

    /// A door within a few steps of `p` worth going in at (subway stairs more often than shops).
    fn door_near(&mut self, p: P2) -> Option<Door> {
        if self.doors.is_empty() {
            return None;
        }
        let (cx, cz) = dcell(p);
        let mut found: Option<(Door, f32)> = None;
        for dx in -1..=1 {
            for dz in -1..=1 {
                if let Some(l) = self.dgrid.get(&(cx + dx, cz + dz)) {
                    for &k in l {
                        let d = self.doors[k as usize];
                        let e = dist(d.p, p);
                        // a subway entrance is seen from farther off than a shop door
                        let reach = if d.kind == DOOR_SUBWAY { 10.0 } else { 7.0 };
                        if e < reach && found.map(|f| e < f.1).unwrap_or(true) {
                            found = Some((d, e));
                        }
                    }
                }
            }
        }
        let (d, _) = found?;
        // (not over a road with traffic)
        if self.streets().is_some_and(|s| s.meets(p, d.p).is_some()) {
            return None;
        }
        // About every 7 minutes along a shopping street someone steps into a shop; somewhat
        // under half of those walking past a subway entrance go down.
        let chance = if d.kind == DOOR_SUBWAY { 0.12 } else { 0.008 };
        if rng(&mut self.seed) < chance {
            Some(d)
        } else {
            None
        }
    }

    pub fn step(&mut self, dt: f32, player: Option<P2>) {
        // (let go by the station but not back on the street yet: still somebody else's turn)
        let held = self.agents.iter().filter(|a| a.held || a.mode == INSIDE && a.dkind == DOOR_NONE).count();
        self.active = (self.target + held).min(self.agents.len());
        let active = self.active;
        let mut budget = 48; // respawn attempts this frame
        let new_scene = self.new_scene(player);
        let view = self.view;
        if new_scene {
            budget = self.agents.len();
            self.view = None;
            self.agents.iter_mut().for_each(|a| a.retry = 0.0);
        } else {
            self.fill_ahead(dt);
        }
        if let Some(c) = player.filter(|_| std::mem::take(&mut self.thin)) {
            let gone = |s: &Self, i: usize| s.out[i * 4] >= PARKED;
            // (a company goes with the one it follows: left behind, they would bring each other back)
            for follow in [false, true] {
                for i in 0..active {
                    let (a, p) = (self.agents[i], [self.out[i * 4], self.out[i * 4 + 1]]);
                    if !matches!(a.mode, WALK | STAND) || a.park > 0.0 || a.held || a.away || gone(self, i) || dist(p, c) < 12.0 || follow != (a.lead != NO_LEAD) {
                        continue;
                    }
                    let half = if self.sided(a.path) { 2.0 } else { self.widths[a.path] + 0.5 };
                    if if follow { gone(self, a.lead as usize) } else { self.full(p, half) } {
                        (self.out[i * 4], self.out[i * 4 + 1]) = (PARKED, PARKED);
                        self.agents[i].retry = 0.0;
                    }
                }
            }
        }
        self.player_moved(player, dt);
        self.tick = self.tick.wrapping_add(1);
        for i in 0..self.agents.len() {
            let mut a = self.agents[i];
            let o = i * 4;
            // Game code is driving this one.
            if a.park > 0.0 {
                a.park -= dt;
                if a.park <= 0.0 {
                    a.away = true;
                }
                self.out[o] = PARKED;
                self.out[o + 1] = PARKED;
                self.agents[i] = a;
                continue;
            }
            if i >= active {
                // Not wanted out now: home as soon as nobody sees (inside a shop or the subway, stay).
                let parked = self.out[o] >= PARKED;
                if a.away || a.mode == INSIDE || parked || self.hidden([self.out[o], self.out[o + 1]]) {
                    if a.mode != INSIDE {
                        a.away = true;
                    }
                    self.out[o] = PARKED;
                    self.out[o + 1] = PARKED;
                    self.agents[i] = a;
                    continue;
                }
            } else if a.away || (player.is_some() && self.out[o] >= PARKED && !matches!(a.mode, INSIDE | OUT_DOOR)) {
                // (OUT_DOOR: just coming out of a door, still written down as gone)
                // Back out: somewhere near the player, out of sight.
                a.retry -= dt;
                let ok = if let Some(c) = player {
                    if a.retry <= 0.0 && budget > 0 {
                        budget -= 1;
                        self.agents[i] = a;
                        let ok = self.respawn(i, c);
                        a = self.agents[i];
                        if !ok {
                            a.retry = 0.5 + rng(&mut self.seed);
                        }
                        ok
                    } else {
                        false
                    }
                } else {
                    a.away = false;
                    true
                };
                if !ok {
                    self.out[o] = PARKED;
                    self.out[o + 1] = PARKED;
                    self.agents[i] = a;
                    continue;
                }
            }
            if a.mode == INSIDE {
                a.mt -= dt;
                self.out[o] = PARKED;
                self.out[o + 1] = PARKED;
                // in a shop the player has gone far from: out of the back door (back near the player)
                if a.dkind == DOOR_SHOP && player.map(|c| dist(a.spot, c) > RECYCLE).unwrap_or(false) {
                    a.mt = 0.0;
                    a.dkind = DOOR_NONE;
                }
                if a.mt <= 0.0 {
                    a.held = false;
                    if a.dkind == DOOR_NONE {
                        a.away = true;
                        a.mode = WALK;
                    } else {
                        // back out of the door to the walkway
                        a.mode = OUT_DOOR;
                        a.mt = 0.0;
                    }
                }
                self.agents[i] = a;
                continue;
            }
            // Too far from the player (and so beyond drawing): brought back near them.
            if let Some(c) = player {
                let cur = [self.out[o], self.out[o + 1]];
                let d = dist(cur, c);
                // (in a crowded street also whoever has gone up a back lane or far off, behind him)
                let strayed = self.press > 1.0 && d > 45.0 && cur[0] < PARKED && self.hidden(cur) && (a.lead == NO_LEAD || dist(cur, [self.out[a.lead as usize * 4], self.out[a.lead as usize * 4 + 1]]) > 30.0) && (d > self.reach() + 15.0 || self.pull(cur) < 0.5);
                if cur[0] < PARKED && (d > if self.press > 1.0 { FAR_ENOUGH + 70.0 } else { RECYCLE } || strayed) && i < active {
                    a.retry -= dt;
                    if a.retry <= 0.0 && budget > 0 {
                        budget -= 1;
                        self.agents[i] = a;
                        if !self.respawn(i, c) {
                            self.agents[i].retry = 0.5 + rng(&mut self.seed);
                        } else if strayed {
                            // (time to walk somewhere before being looked at again)
                            self.agents[i].retry = 10.0;
                        }
                        a = self.agents[i];
                    }
                }
            }
            if a.child && self.lost(&a, i) {
                a.away = true;
                self.out[o] = PARKED;
                self.out[o + 1] = PARKED;
                self.agents[i] = a;
                continue;
            }
            let mut faced = None;
            let mut on_trip = None;
            if a.lead != NO_LEAD && self.on_trip_together(&a, i) {
                let l = a.lead as usize;
                on_trip = Some(self.beside(&mut a, i, l, dt));
            } else if a.lead != NO_LEAD && self.keep_up(&mut a, i) {
                // In step with the companion: their walk, our place beside them.
                let l = a.lead as usize;
                if a.child {
                    self.skip_along(&mut a, l, dt);
                }
                let (pos, yaw) = self.walk_pos(&a);
                if (0.3..5.0).contains(&dist(pos, self.place_of(i))) {
                    a.ease = a.ease.max(2.0);
                }
                let yaw = if a.mode == STAND && a.why == STAND_WINDOW {
                    a.face
                } else if a.mode == STAND {
                    // Stopped together: turned to each other, talking.
                    let lp = [self.out[l * 4], self.out[l * 4 + 1]];
                    let to = (lp[0] - pos[0]).atan2(lp[1] - pos[1]);
                    self.out[l * 4 + 2] = to + std::f32::consts::PI;
                    to
                } else {
                    yaw
                };
                faced = Some((pos, yaw));
            }
            let was_trip = matches!(a.mode, cross::TRIP | bench::REST | gather::GATHER);
            let together = on_trip.is_some();
            let (mut pos, yaw, moving) = match (on_trip, faced) {
                (Some(t), _) => t,
                (_, Some((p, y))) => (p, y, a.mode == WALK),
                _ => self.advance(&mut a, i, dt, player),
            };
            if a.ease > 0.0 && !together {
                // After a crossing, or with their companion gone another way: they walk over to
                // their place rather than jump to it.
                a.ease -= dt;
                let was = self.place_of(i);
                let d = [pos[0] - was[0], pos[1] - was[1]];
                let gone = (d[0] * d[0] + d[1] * d[1]).sqrt();
                let s = (a.pace.max(a.speed * if a.panic > 0.0 { 3.4 } else { 1.0 }) + 0.8) * dt;
                if gone > s && gone < 5.0 {
                    pos = [was[0] + d[0] / gone * s, was[1] + d[1] / gone * s];
                }
            }
            if !was_trip || !moving {
                let jog = self.jogging(&a);
                a.pace = if !moving { 0.0 } else if a.skip > 0.0 { a.speed + SKIP_PACE } else { a.speed * if a.panic > 0.0 { 3.4 } else if jog { 2.2 } else { 1.0 } };
            }
            a.phase += dt * a.pace * 1.9;
            let standing = a.mode == STAND && faced.is_none() && a.why != 0 && a.why != STAND_CHAT;
            let pos = self.step_aside(&a, i, pos, player, dt);
            self.out[o] = pos[0];
            self.out[o + 1] = pos[1];
            self.out[o + 2] = if standing { a.face } else { yaw };
            self.out[o + 3] = a.phase;
            self.agents[i] = a;
        }
        self.list_users(dt);
        // What each one is doing, for the renderer.
        self.info.resize(self.agents.len(), 0);
        self.resting = 0;
        for i in 0..self.agents.len() {
            let a = &self.agents[i];
            let mut b = if a.mode == STAND { a.why.max(STAND_PLAIN) } else if a.mode == cross::TRIP { self.trip_info(i) } else if a.mode == bench::REST { self.rest_info(i) } else if a.mode == gather::GATHER { self.stay_info(i) } else { 0 };
            if a.lead != NO_LEAD && a.lead as usize != i {
                let la = &self.agents[a.lead as usize];
                if la.mode == a.mode && la.path == a.path && la.seg == a.seg {
                    b |= IN_GROUP;
                }
            }
            if self.jogging(a) {
                b |= JOGGING;
            }
            if a.skip > 0.0 && b & 7 == 0 && a.mode == WALK {
                b |= SKIPPING;
            }
            self.info[i] = b;
            self.resting += (a.mode == bench::REST) as u32;
        }
        for i in 0..self.agents.len() {
            let l = self.agents[i].lead;
            if l != NO_LEAD && (self.info[i] & IN_GROUP) != 0 {
                self.info[l as usize] |= IN_GROUP | GROUP_LEAD;
            }
        }
        if new_scene {
            self.view = view;
        }
    }

    /// The walkway pieces within `r` of `p`: both ends and the half width walked.
    pub fn lanes_near(&self, p: P2, r: f32) -> Vec<(P2, P2, f32)> {
        let mut v = Vec::new();
        for (path, &w) in self.paths.iter().zip(&self.widths) {
            v.extend(path.windows(2).filter(|s| dist(closest_on_segment(p, s[0], s[1]).0, p) < r).map(|s| (s[0], s[1], w)));
        }
        v
    }

    /// Where agent `i` was last step but for a step aside.
    fn place_of(&self, i: usize) -> P2 {
        let s = self.asides[i].off;
        [self.out[i * 4] - s[0], self.out[i * 4 + 1] - s[1]]
    }

    /// A runner out at running hours (mornings, evenings), not frightened, on the walkway.
    fn jogging(&self, a: &Agent) -> bool {
        a.runner && (a.mode == WALK || a.mode == cross::TRIP) && a.panic <= 0.0 && ((6.0..9.0).contains(&self.hour) || (18.0..22.0).contains(&self.hour))
    }

    /// Now and then a child skips a few steps ahead, and is caught up with again: only with the
    /// grown-up walking on and no street close ahead.
    fn skip_along(&mut self, a: &mut Agent, l: usize, dt: f32) {
        let la = self.agents[l];
        let len = dist(self.paths[la.path][la.seg], self.paths[la.path][la.seg + 1]).max(0.01);
        let calm = la.mode == WALK && la.panic <= 0.0 && la.pace > 0.0;
        let clear = (la.stop_t - la.t) * la.dir * len > 9.0 && (if la.dir > 0.0 { 1.0 - la.t } else { la.t }) * len > 4.0;
        if a.skip > 0.0 && calm && clear {
            a.skip -= dt;
            a.ahead += SKIP_PACE * dt;
        } else {
            a.skip = 0.0;
            a.ahead = (a.ahead - 0.4 * dt).max(0.0);
            if calm && clear && a.ahead == 0.0 && rng(&mut self.seed) < dt / 16.0 {
                a.skip = 1.0 + rng(&mut self.seed) * 1.0;
            }
        }
        // (the place `keep_up` gave, moved up by that much)
        a.t = (a.t + la.dir * a.ahead / len).clamp(0.0, 1.0);
    }

    /// A child whose grown-up is gone or far off, where nobody sees: gone too, until they can be
    /// put side by side again.
    fn lost(&self, a: &Agent, i: usize) -> bool {
        let l = a.lead as usize;
        let (me, lp) = ([self.out[i * 4], self.out[i * 4 + 1]], [self.out[l * 4], self.out[l * 4 + 1]]);
        matches!(a.mode, WALK | STAND) && me[0] < PARKED && (lp[0] >= PARKED && self.agents[l].mode != INSIDE || dist(me, lp) > 6.0) && self.hidden(me)
    }

    /// Is the companion of `a` getting over a street, with them close by?
    fn on_trip_together(&self, a: &Agent, i: usize) -> bool {
        let l = a.lead as usize;
        let la = &self.agents[l];
        if la.mode != cross::TRIP || la.park > 0.0 || la.away || !(a.mode == WALK || a.mode == STAND || a.mode == cross::TRIP) {
            return false;
        }
        let (me, lp) = ([self.out[i * 4], self.out[i * 4 + 1]], [self.out[l * 4], self.out[l * 4 + 1]]);
        me[0] < PARKED && lp[0] < PARKED && dist(me, lp) < 5.0
    }

    /// Keep agent `a` (index i) beside its companion when both are out near each other: the
    /// companion's walk with our own side offset. False when they have drifted apart (one went
    /// into a shop or down the subway, or was recycled): each goes their own way until they meet
    /// again (respawn brings a follower back beside them).
    fn keep_up(&mut self, a: &mut Agent, i: usize) -> bool {
        let l = a.lead as usize;
        let la = self.agents[l];
        let o = i * 4;
        let lp = [self.out[l * 4], self.out[l * 4 + 1]];
        let me = [self.out[o], self.out[o + 1]];
        if la.park > 0.0 || la.away || la.held || lp[0] >= PARKED || me[0] >= PARKED {
            return false;
        }
        // Into a shop or down the stairs together.
        if la.mode == TO_DOOR && a.mode == WALK && dist(me, lp) < 4.0 {
            a.mode = TO_DOOR;
            a.from = me;
            a.spot = [la.spot[0] + a.gap * 0.4, la.spot[1] - a.gap * 0.4];
            a.dkind = la.dkind;
            a.mt = (la.mt - 0.05).max(0.0);
            return false;
        }
        if la.mode == INSIDE && a.mode == INSIDE && a.dkind == DOOR_SHOP && la.dkind == DOOR_SHOP && dist(a.spot, la.spot) < 2.0 {
            a.mt = la.mt + 0.6;
            return false;
        }
        // (over the street together: side by side again on the other pavement)
        if a.mode == cross::TRIP && matches!(la.mode, WALK | STAND) && a.ease > 0.0 && dist(me, lp) < 4.0 {
            a.mode = WALK;
        }
        if !(la.mode == WALK || la.mode == STAND) || !(a.mode == WALK || a.mode == STAND) || dist(me, lp) > 4.0 {
            return false;
        }
        let mut w = self.widths[la.path] + self.room_at(&la);
        if a.child {
            // On the side away from the traffic (a pavement has room there); in a lane on
            // whichever side there is room, staying on it while there is.
            if self.sided(la.path) {
                a.gap = CHILD_GAP.copysign(la.lateral);
                w += CHILD_GAP;
            } else if (la.lateral + a.gap).abs() > w && (la.lateral - a.gap).abs() <= w {
                a.gap = -a.gap;
            }
        }
        let mut lat = la.lateral + a.gap;
        let mut t = la.t;
        // (the fourth of a party: a step behind the others)
        let fourth = !a.child && i == l + 3;
        let len = dist(self.paths[la.path][la.seg], self.paths[la.path][la.seg + 1]).max(0.01);
        if fourth {
            t = (la.t - la.dir * 0.95 / len).clamp(0.0, 1.0);
        }
        // (nor where the place beside them is on the roadway: a narrow pavement, a street's mouth)
        let kerb = !a.child && self.streets().is_some_and(|s| s.inside(self.walk_pos(&Agent { lateral: lat, dodge: la.dodge, ..la }).0));
        if lat.abs() > w + 0.05 || kerb {
            // No room abreast on a narrow lane: one walks behind the other.
            lat = la.lateral;
            let back = if fourth { 2.55 } else if !a.child && i == l + 2 { 1.7 } else { 0.85 };
            t = (la.t - la.dir * back / len).clamp(0.0, 1.0);
        }
        a.path = la.path;
        a.seg = la.seg;
        a.t = t;
        a.dir = la.dir;
        a.speed = la.speed;
        a.lateral = lat;
        a.lat_to = lat;
        a.checked = false;
        a.dodge = la.dodge;
        a.panic = la.panic;
        a.mode = la.mode;
        a.mt = la.mt;
        // Looking in a window together, or turned to each other talking.
        a.why = if la.mode != STAND { 0 } else if la.why == STAND_WINDOW { STAND_WINDOW } else { STAND_CHAT };
        a.face = la.face;
        a.look = 10.0;
        true
    }

    /// One agent's step by mode. Returns position, heading and whether the legs move.
    fn advance(&mut self, a: &mut Agent, i: usize, dt: f32, player: Option<P2>) -> (P2, f32, bool) {
        match a.mode {
            TO_DOOR => {
                let l = dist(a.from, a.spot).max(0.05);
                a.mt += a.speed * dt / l;
                let k = a.mt.min(1.0);
                let p = [a.from[0] + (a.spot[0] - a.from[0]) * k, a.from[1] + (a.spot[1] - a.from[1]) * k];
                let yaw = (a.spot[0] - a.from[0]).atan2(a.spot[1] - a.from[1]);
                if a.mt >= 1.0 {
                    a.mode = INSIDE;
                    if a.dkind == DOOR_SUBWAY {
                        // down the stairs: the station takes over (or, unwatched, a long ride)
                        a.mt = 300.0 + rng(&mut self.seed) * 600.0;
                        a.held = true;
                        self.events.extend_from_slice(&[i as f32, 1.0, a.spot[0], a.spot[1]]);
                    } else {
                        a.mt = 20.0 + rng(&mut self.seed) * 160.0;
                    }
                }
                (p, yaw, true)
            }
            OUT_DOOR => {
                let (to, wyaw) = self.walk_pos(a);
                let l = dist(a.spot, to).max(0.05);
                let run = if a.panic > 0.0 { 3.0 } else { 1.0 };
                a.panic = (a.panic - dt).max(0.0);
                a.mt += a.speed * run * dt / l;
                let k = a.mt.min(1.0);
                let p = [a.spot[0] + (to[0] - a.spot[0]) * k, a.spot[1] + (to[1] - a.spot[1]) * k];
                let yaw = if l > 0.3 { (to[0] - a.spot[0]).atan2(to[1] - a.spot[1]) } else { wyaw };
                if a.mt >= 1.0 {
                    a.mode = WALK;
                    a.dkind = DOOR_NONE;
                }
                (p, yaw, true)
            }
            STAND => {
                a.mt -= dt;
                if a.mt <= 0.0 {
                    a.mode = WALK;
                }
                let (p, yaw) = self.walk_pos(a);
                (p, yaw, false)
            }
            cross::TRIP => self.trip(a, i, dt, player),
            bench::REST => self.rest(a, i, dt),
            gather::GATHER => self.stay(a, i, dt),
            _ => self.walk(a, i, dt, player),
        }
    }

    fn walk(&mut self, a: &mut Agent, i: usize, dt: f32, player: Option<P2>) -> (P2, f32, bool) {
        // Now and then: into a shop or down the subway, or stop for a while.
        a.look -= dt;
        if a.look <= 0.0 && self.up(a.path) {
            // (up there: a stop now and then, no doors, seats or corners of the street under it)
            a.look = 3.0 + rng(&mut self.seed) * 5.0;
            if rng(&mut self.seed) < 0.07 && !self.jogging(a) {
                (a.mode, a.why, a.face, a.mt) = (STAND, STAND_PLAIN, self.walk_pos(a).1, 5.0 + rng(&mut self.seed) * 40.0);
            }
        }
        if a.look <= 0.0 && a.panic <= 0.0 {
            a.look = 2.0 + rng(&mut self.seed) * 3.0;
            let (p, yaw) = self.walk_pos(a);
            let mut r = rng(&mut self.seed);
            // (nobody stands about in the mouth of a side street, where cars turn in)
            if r < 0.1 && !self.sided(a.path) && self.streets().is_some_and(|s| s.near(p, 3.5)) {
                r = 1.0;
            }
            let kind = self.kinds.get(a.path).copied().unwrap_or(0);
            let alley = matches!(kind, road::SERVICE | road::FOOTWAY) || self.widths[a.path] < 1.5;
            let runner = self.jogging(a);
            a.why = 0;
            // Something going on nearby: every other passer-by stops for it, if there is a place.
            if !runner && !a.child && rng(&mut self.seed) < 0.5 && self.look_for_place(i, p, player) {
                return (p, yaw, true);
            }
            let shop = if runner || r >= 0.05 { None } else { self.shop_near(p, 6.0) };
            if let Some(d) = shop {
                // A shop window: stop and look in.
                a.mode = STAND;
                a.why = STAND_WINDOW;
                a.face = (d[0] - p[0]).atan2(d[1] - p[1]);
                a.mt = 6.0 + rng(&mut self.seed) * 20.0;
            } else if !runner && alley && r < 0.065 {
                // A smoke at the side of the lane, half turned away from it.
                a.mode = STAND;
                a.why = STAND_SMOKE;
                a.face = yaw + if rng(&mut self.seed) < 0.5 { 1.4 } else { -1.4 };
                a.mt = 40.0 + rng(&mut self.seed) * 90.0;
            } else if !runner && r < 0.085 && self.near_corner(a) {
                // At a corner: a pause before going on.
                a.mode = STAND;
                a.why = STAND_WAIT;
                a.face = yaw;
                a.mt = 5.0 + rng(&mut self.seed) * 12.0;
            } else if !runner && r < 0.1 {
                a.mode = STAND;
                a.why = STAND_PLAIN;
                a.face = yaw;
                a.mt = 5.0 + rng(&mut self.seed) * 40.0;
            } else if runner {
                // runners keep running
            } else if self.rest > 0.0 && !self.seats.is_empty() && self.sitters.get(i).copied().unwrap_or(true) && rng(&mut self.seed) < if self.resting * 6 < self.active as u32 { 0.3 } else { 0.02 } * self.rest {
                self.look_for_seat(i, p, player);
            } else if let Some(d) = self.door_near(p) {
                a.mode = TO_DOOR;
                a.from = p;
                a.spot = d.p;
                a.dkind = d.kind;
                a.mt = 0.0;
                return (p, (d.p[0] - p[0]).atan2(d.p[1] - p[1]), true);
            }
        }
        let npts = self.paths[a.path].len();
        let (p0, p1) = (self.paths[a.path][a.seg], self.paths[a.path][a.seg + 1]);
        let d = [p1[0] - p0[0], p1[1] - p0[1]];
        let len = (d[0] * d[0] + d[1] * d[1]).sqrt().max(0.01);
        // Give way to the player: sidestep when they are in the way ahead, stop if too close.
        let mut go = 1.0;
        let fw = [d[0] / len * a.dir, d[1] / len * a.dir];
        let n = [d[1] / len, -d[0] / len];
        let b = [p0[0] + d[0] * a.t + n[0] * a.lateral, p0[1] + d[1] * a.t + n[1] * a.lateral];
        let mut want = 0.0;
        if let Some(pl) = player.filter(|_| self.with_player(a)) {
            let v = [pl[0] - b[0], pl[1] - b[1]];
            let along = v[0] * fw[0] + v[1] * fw[1];
            let lat = v[0] * n[0] + v[1] * n[1];
            if (-0.4..2.6).contains(&along) && (lat - a.dodge).abs() < 1.0 {
                want = if lat > 0.0 { lat - 1.0 } else { lat + 1.0 };
                want = want.clamp(-1.3, 1.3);
            }
            let gap = ((along).powi(2) + (lat - a.dodge).powi(2)).sqrt();
            if (0.0..0.75).contains(&along) && gap < 0.7 {
                go = 0.0;
            }
        }
        // Round a company standing in the way: early and at a walk's sideways pace.
        let round = self.round_company(b, fw, n, a.lateral, self.widths[a.path]);
        let step = (round.unwrap_or(want) - a.dodge) * (dt * 3.0).min(1.0);
        a.dodge += if round.is_some() || a.dodge.abs() > 1.35 { step.clamp(-dt, dt) } else { step };
        // Frightened: a run (about 4 m/s), not stopping for anyone. Runners: a jog (about 2.6 m/s).
        let pace = if a.panic > 0.0 {
            a.panic -= dt;
            go = 1.0;
            3.4
        } else if self.jogging(a) {
            2.2
        } else {
            1.0
        };
        // (each on his own line over a wide pavement: `lat_to` is its inner one)
        let lat_to = a.lat_to + if a.panic > 0.0 { 0.0 } else { self.spread(a).copysign(a.lat_to) };
        a.lateral += ((lat_to - a.lateral) * 0.8).clamp(-0.5, 0.5) * dt;
        // A street with traffic ahead of them: over it by the crossings (sim/cross.rs).
        if self.streets.is_some() && !self.up(a.path) {
            a.turned -= dt;
            if !a.checked {
                self.look_ahead(a);
            }
            if (a.stop_t - a.t) * a.dir * len < 4.5 {
                let (pos, yaw) = self.walk_pos(a);
                self.meet_road(a, i, pos);
                return (pos, yaw, go > 0.0);
            }
        }
        if a.panic <= 0.0 && self.car_passing(i, [d[0] / len * a.dir, d[1] / len * a.dir]) {
            go = 0.0;
        }
        a.t += a.dir * a.speed * pace * go * dt / len;
        if a.dir > 0.0 && a.t > 1.0 || a.dir < 0.0 && a.t < 0.0 {
            let fwd = a.dir > 0.0;
            let v = if fwd { a.seg + 1 } else { a.seg };
            let at_end = if fwd { v + 1 >= npts } else { v == 0 };
            let (pos, _) = self.walk_pos(a);
            let mut next = self.junction(a.path, v, at_end);
            if let (Some((q, _)), true) = (next, self.streets.is_some()) {
                // Into or out of a street with pavements: round the corner or over the crossings.
                if self.sided(a.path) || self.sided(q) {
                    if self.plan(a, i, pos, &[v], false) {
                        let (_, yaw) = self.walk_pos(&Agent { t: a.t.clamp(0.0, 1.0), ..*a });
                        return (pos, yaw, true);
                    }
                    next = None;
                }
            }
            a.checked = false;
            let was = *a;
            if let Some((q, qv)) = next {
                self.turn(a, pos, q, qv);
                if self.starts_on_road(a, pos) {
                    return self.stop_short(a, was, i, pos);
                }
                if a.mode == OUT_DOOR {
                    let (to, _) = self.walk_pos(a);
                    return (pos, (to[0] - pos[0]).atan2(to[1] - pos[1]), true);
                }
            } else if fwd {
                if !at_end {
                    a.seg += 1;
                    self.round_bend(a, pos);
                } else {
                    a.t = 1.0;
                    a.dir = -1.0;
                }
            } else if !at_end {
                a.seg -= 1;
                self.round_bend(a, pos);
            } else {
                a.t = 0.0;
                a.dir = 1.0;
            }
            if !at_end && self.starts_on_road(a, pos) {
                return self.stop_short(a, was, i, pos);
            }
        }
        let (p, yaw) = self.walk_pos(a);
        (p, yaw, go > 0.0)
    }

    /// Does the piece of walkway `a` has just come to, from `pos` off the road, begin on a
    /// carriageway with traffic (`look_ahead` only sees those met further along it)?
    fn starts_on_road(&self, a: &Agent, pos: P2) -> bool {
        self.streets().is_some_and(|s| s.inside(self.walk_pos(&Agent { lateral: a.lat_to, dodge: 0.0, ..*a }).0) && !s.inside(pos))
    }

    /// Not onto that piece: over the street by the crossings, or back the way they came.
    fn stop_short(&mut self, a: &mut Agent, was: Agent, i: usize, pos: P2) -> (P2, f32, bool) {
        *a = Agent { t: was.t.clamp(0.0, 1.0), ..was };
        a.stop_t = if a.dir > 0.0 { f32::MAX } else { f32::MIN };
        let (_, yaw) = self.walk_pos(a);
        self.meet_road(a, i, pos);
        (pos, yaw, true)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::data::Building;

    #[test]
    fn a_jump_clears_only_what_is_lower_than_the_feet() {
        // A bench 0.45 m high in a station hall whose floor is at -5.6 (heights are absolute).
        let g = SegGrid::from_segments(&[[[-1.0, 0.0], [1.0, 0.0]]], &[-5.15], 12.0);
        let mut p = [0.0, 0.1];
        g.resolve_above(&mut p, 0.27, -5.6 + 0.2);
        assert!(p[1] > 0.26, "a hop of 0.2 m went through the bench");
        let mut p = [0.0, 0.1];
        g.resolve_above(&mut p, 0.27, -5.6 + 0.6);
        assert!((p[1] - 0.1).abs() < 1e-6, "a 0.6 m jump should pass over it");
        let mut p = [0.0, 0.1];
        g.resolve(&mut p, 0.27);
        assert!(p[1] > 0.26);
    }

    #[test]
    fn turning_the_frame_turns_the_velocity() {
        let mut p = Player { state: [0.0; 6], vel: [0.0, 1.4], lift: 0.0, air: false, boost: 0.0, push: [0.0, 0.0] };
        // Heading +z, frame turned by +90 degrees: +x (atan2(x, z) = heading + 90 degrees).
        p.turn_frame(std::f32::consts::FRAC_PI_2);
        assert!((p.vel[0] - 1.4).abs() < 1e-5 && p.vel[1].abs() < 1e-5, "{:?}", p.vel);
        p.turn_frame(-std::f32::consts::FRAC_PI_2);
        assert!(p.vel[0].abs() < 1e-5 && (p.vel[1] - 1.4).abs() < 1e-5, "{:?}", p.vel);
    }

    /// What `fold` takes out of the walls `unfold` puts back.
    #[test]
    fn walls_fold_and_unfold() {
        let b = crate::data::Building { pts: vec![[0.0, 0.0], [9.0, 0.0], [9.0, 7.0]], height: 12.0, ..Default::default() };
        let m = MapData { buildings: vec![b], ..Default::default() };
        let obs = [([[20.0, 0.0], [21.0, 0.0], [21.0, 1.0], [20.0, 1.0]], 1.5)];
        let mut g = SegGrid::with_obstacles(&m, 12.0, &obs);
        let (segs, heights) = (g.segs.clone(), g.heights.clone());
        assert!(g.fold(&m, &obs));
        assert!(g.segs.iter().all(|s| *s == [[0.0; 2]; 2]));
        g.unfold(&m, &obs);
        assert!(g.segs == segs && g.heights == heights);
        assert!(!g.fold(&m, &[]));
    }

    #[test]
    fn camera_ray_hits_wall_below_roof_only() {
        let pts = vec![[0.0, 0.0], [10.0, 0.0], [10.0, 10.0], [0.0, 10.0]];
        let m = MapData { buildings: vec![Building { pts, height: 9.0, levels: 3, kind: 2, seed: 1, ..Default::default() }], ..Default::default() };
        let g = SegGrid::new(&m, 12.0);
        // From x = -5 towards x = 5 at head height: hits the wall at x = 0 (t = 0.5).
        let t = g.raycast([-5.0, 1.5, 5.0], [5.0, 1.5, 5.0]);
        assert!((t - 0.5).abs() < 1e-4, "{t}");
        // Above the parapet: clear.
        assert_eq!(g.raycast([-5.0, 12.0, 5.0], [5.0, 12.0, 5.0]), 1.0);
    }

    #[test]
    fn inactive_pedestrians_go_home_unseen_and_return_near_player() {
        let road = crate::data::Road { pts: vec![[0.0, 0.0], [400.0, 0.0]], kind: road::FOOTWAY, width: 4.0, name: 0 };
        let m = MapData { roads: vec![road], ..Default::default() };
        let mut c = Crowd::new(&m, 10, 7);
        // Looking along +x from x = 200: whoever is behind (x < 178) is out of sight.
        c.set_view([200.0, 0.0], [1.0, 0.0]);
        c.set_active(4);
        c.step(0.1, Some([200.0, 0.0]));
        for i in 4..10 {
            let (x, parked) = (c.out[i * 4], c.out[i * 4] >= PARKED);
            // those beyond `active` go home only out of sight
            if !parked {
                assert!(x > 178.0 && x - 200.0 < UNSEEN, "agent {i} at {x} still out");
            }
        }
        c.set_active(10);
        for _ in 0..20 {
            c.step(0.1, Some([200.0, 0.0]));
        }
        for i in 0..10 {
            let x = c.out[i * 4];
            assert!(x < PARKED && (x - 200.0).abs() < RECYCLE, "agent {i} at {x}");
        }
    }

    #[test]
    fn respawn_finds_walkways_near_the_player_on_a_city_sized_map() {
        // 400 streets over 20 km: only a few are within drawing distance of the player.
        let mut roads = Vec::new();
        for k in 0..400 {
            let x = (k % 20) as f32 * 1000.0;
            let z = (k / 20) as f32 * 1000.0;
            roads.push(crate::data::Road { pts: vec![[x, z], [x + 600.0, z]], kind: road::FOOTWAY, width: 4.0, name: 0 });
        }
        let m = MapData { roads, ..Default::default() };
        let mut c = Crowd::new(&m, 40, 11);
        let me = [10300.0, 10000.0];
        c.set_view(me, [1.0, 0.0]);
        for _ in 0..40 {
            c.step(0.1, Some(me));
        }
        let near = (0..40).filter(|&i| c.out[i * 4] < PARKED && dist([c.out[i * 4], c.out[i * 4 + 1]], me) < UNSEEN).count();
        assert!(near >= 36, "only {near} of 40 near the player");
    }

    #[test]
    fn the_street_keeps_its_numbers_when_the_station_lets_people_go() {
        let m = MapData { roads: vec![crate::data::Road { pts: vec![[-300.0, 0.0], [300.0, 0.0]], kind: road::PEDESTRIAN, width: 6.0, name: 0 }], ..Default::default() };
        let mut c = Crowd::new(&m, 60, 5);
        let me = [0.0, 0.0];
        c.set_active(30);
        c.set_view(me, [1.0, 0.0]);
        let run = |c: &mut Crowd, n: usize| (0..n).for_each(|_| c.step(0.1, Some(me)));
        let out = |c: &Crowd| (0..60).filter(|&i| c.out[i * 4] < PARKED).count();
        run(&mut c, 100);
        let gone: Vec<i32> = (0..12).map(|_| c.borrow()).filter(|&i| i >= 0).collect();
        assert!(gone.len() >= 8);
        run(&mut c, 100);
        gone.iter().for_each(|&i| c.release(i as usize));
        for _ in 0..20 {
            run(&mut c, 100);
            assert!(out(&c) >= 28, "only {} of 30 out", out(&c));
        }
    }

    #[test]
    fn people_come_out_of_the_shops_ahead() {
        // Walking along a shopping street, away from everybody who was put out of sight.
        let m = MapData { roads: vec![crate::data::Road { pts: vec![[-600.0, 0.0], [600.0, 0.0]], kind: road::PEDESTRIAN, width: 6.0, name: 0 }], ..Default::default() };
        let mut c = Crowd::new(&m, 80, 5);
        c.set_doors((0..240).map(|k| Door { p: [k as f32 * 5.0 - 600.0, 5.0], kind: DOOR_SHOP }).collect());
        let mut seen = 0;
        for n in 0..3000 {
            let x = -400.0 + n as f32 * 0.14;
            c.set_view([x - 4.0, 0.0], [1.0, 0.0]);
            let was = c.out.clone();
            c.step(0.1, Some([x, 0.0]));
            // nobody turns up in the open before his eyes, only at a door
            for i in 0..80 {
                let (p, q) = ([was[i * 4], was[i * 4 + 1]], [c.out[i * 4], c.out[i * 4 + 1]]);
                if n > 0 && p[0] >= PARKED && q[0] < PARKED && !c.hidden(q) {
                    assert!((q[1] - 5.0).abs() < 0.6, "{q:?} out of nowhere");
                }
            }
            if n % 100 == 99 {
                seen += (0..80).filter(|&i| (x + 5.0..x + 60.0).contains(&c.out[i * 4])).count();
            }
        }
        assert!(seen > 30 * 5, "only {:.1} within 60 m ahead", seen as f32 / 30.0);
    }

    #[test]
    fn more_people_where_the_shops_are() {
        let road = |z: f32| crate::data::Road { pts: vec![[-300.0, z], [300.0, z]], kind: road::PEDESTRIAN, width: 6.0, name: 0 };
        let m = MapData { roads: vec![road(0.0), road(120.0)], ..Default::default() };
        let mut c = Crowd::new(&m, 80, 5);
        c.set_doors((0..120).map(|k| Door { p: [k as f32 * 5.0 - 300.0, 5.0], kind: DOOR_SHOP }).collect());
        let me = [0.0, 60.0];
        c.set_view([900.0, 60.0], [1.0, 0.0]);
        for a in c.agents.iter_mut() {
            a.away = true;
        }
        for _ in 0..200 {
            c.step(0.05, Some(me));
        }
        let on = |z: f32| (0..80).filter(|&i| (c.out[i * 4 + 1] - z).abs() < 20.0).count();
        assert!(on(0.0) > 2 * on(120.0) && on(120.0) > 2, "{} by the shops, {} in the back lane", on(0.0), on(120.0));
    }

    #[test]
    fn street_keeps_its_numbers_while_the_station_holds_some() {
        let road = crate::data::Road { pts: vec![[0.0, 0.0], [400.0, 0.0]], kind: road::FOOTWAY, width: 4.0, name: 0 };
        let m = MapData { roads: vec![road], ..Default::default() };
        let mut c = Crowd::new(&m, 30, 5);
        let me = [200.0, 0.0];
        c.set_view([700.0, 0.0], [1.0, 0.0]); // the whole street is out of sight
        c.set_active(10);
        let out = |c: &Crowd| (0..30).filter(|&i| c.out[i * 4] < PARKED).count();
        for _ in 0..50 {
            c.step(0.1, Some(me));
        }
        assert_eq!(out(&c), 10);
        let taken: Vec<i32> = (0..6).map(|_| c.borrow()).collect();
        assert!(taken.iter().all(|&i| i >= 0));
        for _ in 0..50 {
            c.step(0.1, Some(me));
        }
        assert_eq!(out(&c), 10, "street refilled while six are down in the station");
        for &i in &taken {
            c.emerge(i as usize, [100.0, 2.0]);
        }
        for _ in 0..80 {
            c.step(0.1, Some(me));
        }
        assert_eq!(out(&c), 10, "back to ten once they came up");
    }

    #[test]
    fn companions_walk_side_by_side_and_stop_together() {
        let r = crate::data::Road { pts: vec![[0.0, 0.0], [300.0, 0.0]], kind: road::PEDESTRIAN, width: 6.0, name: 0 };
        let m = MapData { roads: vec![r], ..Default::default() };
        let mut c = Crowd::new(&m, 2, 11);
        for k in 0..2 {
            let ag = &mut c.agents[k];
            ag.path = 0;
            ag.seg = 0;
            ag.t = 0.2 + k as f32 * 0.005;
            ag.dir = 1.0;
            ag.lateral = 0.0;
            ag.lat_to = 0.0;
            ag.look = 1e9;
            ag.runner = false;
            ag.mode = WALK;
        }
        c.agents[0].lead = NO_LEAD;
        c.agents[1].lead = 0;
        c.agents[1].gap = 0.6;
        // (a few steps to fall in beside each other)
        for _ in 0..60 {
            c.step(0.05, None);
        }
        let x0 = c.out[0];
        for _ in 0..340 {
            c.step(0.05, None);
            let d = (c.out[0] - c.out[4]).hypot(c.out[1] - c.out[5]);
            assert!((0.5..0.7).contains(&d), "companions {d:.2} m apart");
        }
        assert!(c.out[0] - x0 > 10.0, "they walked on");
        assert_eq!(c.info[1] & IN_GROUP, IN_GROUP);
        assert_eq!(c.info[0] & (IN_GROUP | GROUP_LEAD), IN_GROUP | GROUP_LEAD);
        // The first one stops: the other stops too, and they turn to each other.
        c.agents[0].mode = STAND;
        c.agents[0].mt = 5.0;
        c.agents[0].why = STAND_PLAIN;
        c.agents[0].face = 0.0;
        for _ in 0..10 {
            c.step(0.05, None);
        }
        assert_eq!(c.info[1] & 7, STAND_CHAT);
        let (a, b) = ([c.out[0], c.out[1]], [c.out[4], c.out[5]]);
        let to = (a[0] - b[0]).atan2(a[1] - b[1]);
        assert!((c.out[6] - to).abs() < 1e-3, "follower faces the other one");
    }

    #[test]
    fn a_child_keeps_to_the_grown_ups_side_and_skips_now_and_then() {
        // A pavement 8 m from the middle of a main road: the child walks on the side of the houses.
        let r = crate::data::Road { pts: vec![[0.0, 0.0], [4000.0, 0.0]], kind: road::PRIMARY, width: 14.0, name: 0 };
        let m = MapData { roads: vec![r], ..Default::default() };
        let mut c = Crowd::new(&m, 2, 11);
        for k in 0..2 {
            let w = c.widths[0];
            let ag = &mut c.agents[k];
            (ag.lead, ag.runner, ag.look, ag.t, ag.dir, ag.speed) = (NO_LEAD, false, 1e9, 0.1, 1.0, if k == 0 { 1.4 } else { 0.9 });
            (ag.lateral, ag.lat_to, ag.mode) = (w, w, WALK);
        }
        c.set_streets(crate::crossing::Streets::new(&m, &[], &[]));
        assert!(!c.pair_child(0, 1), "the grown-up comes first");
        assert!(c.pair_child(1, 0));
        assert!(!c.pair_child(1, 0), "paired already");
        c.agents[1].away = false;
        let mut x0 = 0.0;
        let (mut skips, mut most) = (0, 0.0f32);
        for k in 0..12000 {
            c.step(0.05, None);
            if k < 100 {
                x0 = c.out[0];
                continue;
            }
            let d = [c.out[4] - c.out[0], c.out[5] - c.out[1]];
            assert!(d[0] > -0.1 && d[0] < 2.0, "{d:?}");
            assert!((d[1].abs() - CHILD_GAP).abs() < 0.02 && c.out[5].abs() > c.out[1].abs(), "{d:?}");
            most = most.max(d[0]);
            skips += (c.info[1] & SKIPPING != 0) as u32;
        }
        let pace = (c.out[0] - x0).abs() / 595.0;
        assert!((pace - 0.9).abs() < 0.02, "at the child's pace: {pace}");
        assert!(skips > 100 && skips < 3000 && most > 0.8, "{skips} {most}");
    }

    #[test]
    fn people_stop_at_shop_windows_facing_the_shop() {
        let r = crate::data::Road { pts: vec![[0.0, 0.0], [400.0, 0.0]], kind: road::RESIDENTIAL, width: 6.0, name: 0 };
        let m = MapData { roads: vec![r], ..Default::default() };
        let mut c = Crowd::new(&m, 40, 5);
        let doors: Vec<Door> = (0..80).map(|k| Door { p: [k as f32 * 5.0, 4.0], kind: DOOR_SHOP }).collect();
        c.set_doors(doors);
        let mut seen = false;
        for _ in 0..4000 {
            c.step(0.05, None);
            for i in 0..40 {
                if c.info[i] & 7 == STAND_WINDOW && c.out[i * 4] < PARKED {
                    // facing +z (the shops), give or take the angle to the nearest door
                    let yaw = c.out[i * 4 + 2];
                    assert!(yaw.cos() > 0.3, "window shopper faces {yaw:.2}");
                    seen = true;
                }
            }
        }
        assert!(seen, "nobody stopped at a window");
    }

    #[test]
    fn runners_run_only_at_running_hours() {
        let r = crate::data::Road { pts: vec![[0.0, 0.0], [600.0, 0.0]], kind: road::FOOTWAY, width: 3.0, name: 0 };
        let m = MapData { roads: vec![r], ..Default::default() };
        let mut c = Crowd::new(&m, 1, 3);
        let ag = &mut c.agents[0];
        ag.runner = true;
        ag.lead = NO_LEAD;
        ag.mode = WALK;
        ag.path = 0;
        ag.seg = 0;
        ag.t = 0.1;
        ag.dir = 1.0;
        ag.look = 1e9;
        let speed = ag.speed;
        let run = |c: &mut Crowd, h: f32| {
            c.set_hour(h);
            c.step(0.05, None);
            let x = c.out[0];
            for _ in 0..100 {
                c.step(0.05, None);
            }
            (c.out[0] - x) / 5.0
        };
        let noon = run(&mut c, 13.0);
        let eve = run(&mut c, 19.0);
        assert!((noon - speed).abs() < 0.05, "noon {noon}");
        assert!(eve > 2.0 * speed, "evening {eve}");
        assert_eq!(c.info[0] & JOGGING, JOGGING);
    }

    #[test]
    fn nobody_leaps_at_a_junction_while_stepping_round_the_player() {
        // Two walkways in a line, the player standing where they meet.
        let r = |a: P2, b: P2| crate::data::Road { pts: vec![a, b], kind: road::FOOTWAY, width: 5.0, name: 0 };
        let m = MapData { roads: vec![r([-60.0, 0.0], [20.0, 0.0]), r([20.0, 0.0], [100.0, 0.0])], ..Default::default() };
        let mut c = Crowd::new(&m, 40, 5);
        let pl = Some([20.4, 0.1]);
        c.step(0.0, pl);
        let at = |c: &Crowd| (0..40).map(|i| [c.out[i * 4], c.out[i * 4 + 1]]).collect::<Vec<P2>>();
        let mut last = at(&c);
        for _ in 0..60 * 120 {
            c.step(1.0 / 60.0, pl);
            let now = at(&c);
            for (a, b) in last.iter().zip(&now).filter(|(a, b)| a[0] < PARKED && b[0] < PARKED) {
                assert!(dist(*a, *b) < 0.26, "a leap: {a:?} -> {b:?}");
            }
            last = now;
        }
    }

    #[test]
    fn walkers_turn_at_junctions() {
        // An L: a walker reaching the corner goes on round it instead of turning back.
        let a = crate::data::Road { pts: vec![[0.0, 0.0], [20.0, 0.0]], kind: road::FOOTWAY, width: 2.0, name: 0 };
        let b = crate::data::Road { pts: vec![[20.0, 0.0], [20.0, 40.0]], kind: road::FOOTWAY, width: 2.0, name: 0 };
        let m = MapData { roads: vec![a, b], ..Default::default() };
        let mut c = Crowd::new(&m, 1, 3);
        let ag = &mut c.agents[0];
        ag.path = 0;
        ag.seg = 0;
        ag.t = 0.9;
        ag.dir = 1.0;
        ag.lateral = 0.0;
        ag.lat_to = 0.0;
        ag.look = 1e9;
        for _ in 0..200 {
            c.step(0.05, None);
        }
        assert!(c.out[1] > 3.0, "walker at {:?}", &c.out[0..2]);
    }

    #[test]
    fn subway_stair_hands_walkers_over() {
        let road = crate::data::Road { pts: vec![[0.0, 0.0], [100.0, 0.0]], kind: road::FOOTWAY, width: 2.0, name: 0 };
        let m = MapData { roads: vec![road], ..Default::default() };
        let mut c = Crowd::new(&m, 3, 11);
        c.set_doors(vec![Door { p: [50.0, 3.0], kind: DOOR_SUBWAY }]);
        let mut down = None;
        // (this seed makes one party of the three: one of them decides, so it takes a while)
        for _ in 0..60000 {
            c.step(0.05, None);
            if let Some(e) = c.events.chunks_exact(4).next() {
                down = Some(e[0] as usize);
                break;
            }
        }
        let i = down.expect("nobody went down the stair");
        c.step(0.05, None);
        assert!(c.out[i * 4] >= PARKED);
        c.emerge(i, [60.0, 3.0]);
        c.step(0.05, None);
        assert!((c.out[i * 4] - 60.0).abs() < 1.0 && c.out[i * 4 + 1] > 1.0, "{:?}", &c.out[i * 4..i * 4 + 2]);
    }

    #[test]
    fn a_child_is_out_as_much_as_anybody_and_never_alone() {
        let r = |a: P2, b: P2| crate::data::Road { pts: vec![a, b], kind: road::PEDESTRIAN, width: 6.0, name: 0 };
        let roads = (0..5).flat_map(|k| { let v = k as f32 * 50.0 - 100.0; [r([-150.0, v], [150.0, v]), r([v, -150.0], [v, 150.0])] }).collect();
        let m = MapData { roads, ..Default::default() };
        let mut c = Crowd::new(&m, 60, 5);
        c.set_doors((0..40).map(|k| Door { p: [k as f32 * 7.0 - 140.0, 4.0 + (k % 5) as f32 * 50.0 - 100.0], kind: if k % 9 == 0 { DOOR_SUBWAY } else { DOOR_SHOP } }).collect());
        let pairs: Vec<(usize, usize)> = (20..56).step_by(4).filter_map(|i| (i - 8..i).rev().find(|&l| c.pair_child(i, l)).map(|l| (i, l))).collect();
        assert!(pairs.len() > 5);
        c.set_view([0.0, 0.0], [0.0, 1.0]);
        let (mut out, mut all, mut alone, mut n) = (0, 0, 0, 0);
        for k in 0..30 * 600 {
            c.step(1.0 / 30.0, Some([0.0, 0.0]));
            if k < 1800 {
                continue;
            }
            n += 1;
            all += (0..60).filter(|&i| c.out[i * 4] < PARKED).count();
            for &(i, l) in &pairs {
                let (p, q) = ([c.out[i * 4], c.out[i * 4 + 1]], [c.out[l * 4], c.out[l * 4 + 1]]);
                out += (p[0] < PARKED) as usize;
                alone += (p[0] < PARKED && dist(p, q) > 5.0) as usize;
            }
        }
        let f = |x: usize, m: usize| x as f32 / (n * m) as f32;
        let (o, a, al) = (f(out, pairs.len()), f(alone, pairs.len()), f(all, 60));
        assert!(o > al * 0.6 && a < 0.04, "children out {o:.2} (alone {a:.2}), all {al:.2}");
    }
}
