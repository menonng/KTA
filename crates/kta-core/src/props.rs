//! Seoul street kit: procedural props placed from the map with deterministic
//! rules (building seed / road index), streamed as merged meshes per 128 m
//! cell.
//!
//! The placement is run twice over (docs/implementation-plan.md 3.4.4 ⑤-1). Once at start for
//! the whole map, keeping only what the game uses everywhere: collision footprints, parked cars,
//! crossings, signals, lamps, tactile paving, overhead wire spans, and the alley clutter and
//! crossing parasols (decided against everything placed before them, so they are kept as placed).
//! Then again for one 128 m cell whenever the renderer asks for it, keeping only the primitives
//! and model instances inside that cell: every building, road, tree and stop draws from its own
//! random stream and asks the same map-wide index, so a cell comes out exactly as the whole-map
//! placement would have it (`cells_match_the_whole_map_build`).

use crate::cellgrid::CellGrid;
use crate::data::{kind, road, MapData, ONEWAY};
use crate::geom::{centroid, closest_on_segment, point_in_polygon, signed_area, FastMap, P2};
use std::collections::{HashMap, HashSet};
use crate::subway::{ENT_OPEN_LEN, ENT_PARAPET, ENT_WALL};
pub const CELL: f32 = 128.0;

pub type Key = (i32, i32);

fn key_of(x: f32, z: f32) -> Key {
    ((x / CELL).floor() as i32, (z / CELL).floor() as i32)
}

/// A surveyed tree is looked at for the cells within this distance (a tree standing in a
/// carriageway is moved to the kerb, at most a wide road's half width or two).
const TREE_REACH: f32 = 64.0;
/// Bus stops: their platform, shelter and pole stand within a few metres of the stop point.
const STOP_REACH: f32 = 32.0;

/// What a placement run keeps.
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Keep {
    /// Everything, for the whole map (the reference the cell builds are checked against).
    All,
    /// The map-wide lists only (start of the game).
    Global,
    /// The primitives and model instances of one cell only.
    Cell(Key),
}

#[derive(Clone, Copy)]
pub struct Rng(u32);

impl Rng {
    pub fn new(s: u32) -> Rng {
        Rng(s.wrapping_mul(2654435761).wrapping_add(0x9e3779b9) | 1)
    }
    pub fn f(&mut self) -> f32 {
        let mut x = self.0;
        x ^= x << 13;
        x ^= x >> 17;
        x ^= x << 5;
        self.0 = x;
        (x >> 8) as f32 / 16_777_216.0
    }
    pub fn range(&mut self, a: f32, b: f32) -> f32 {
        a + (b - a) * self.f()
    }
    pub fn pick<T: Copy>(&mut self, v: &[T]) -> T {
        v[((self.f() * v.len() as f32) as usize).min(v.len() - 1)]
    }
}

pub const SHAPE_BOX: u8 = 0;
pub const SHAPE_CYL: u8 = 1;
pub const SHAPE_OCT: u8 = 2;
pub const SHAPE_ICO: u8 = 3;

/// One primitive: box/cylinder (origin at bottom center) or octahedron (center).
#[derive(Clone, Copy, PartialEq, Debug)]
pub struct Prim {
    pub shape: u8,
    pub segs: u8,
    pub color: [u8; 4],
    pub pos: [f32; 3],
    pub yaw: f32,
    pub pitch: f32,
    pub size: [f32; 3],
    /// Drawn lifted by this (the pad of the building it is on, crate::terrain), not by the land
    /// under it; NO_PAD off the buildings.
    pub pad: f32,
}
/// No pad of its own: bends with the land.
pub const NO_PAD: f32 = f32::MIN;
/// The y of the vertex attribute `ktaPad` that switches its x on (web/src/render/terrain.ts PAD_ON).
const PAD_ON: f32 = 4096.0;

const fn rgb(c: u32) -> [u8; 4] {
    [(c >> 16) as u8, (c >> 8) as u8, c as u8, 255]
}
const fn glow(c: u32) -> [u8; 4] {
    [(c >> 16) as u8, (c >> 8) as u8, c as u8, 0]
}

/// Layers of the kit texture (web/src/render/kit/tex.ts `L`) the prop-cell primitives are drawn
/// with: what each is made of (painted post, cast iron, louvres...). The renderer reads a layer as
/// a pattern around its mean colour, so the colour given stays the base. Keep in step with `L`.
pub mod tl {
    pub const STEEL: u8 = 3;
    pub const PAINT: u8 = 4;
    pub const FRP: u8 = 14;
    pub const PLASTIC: u8 = 21;
    pub const GRANITE: u8 = 38;
    pub const BAG: u8 = 40;
    pub const WOOD: u8 = 42;
    pub const FABRIC: u8 = 43;
    pub const LAMPPOST: u8 = 47;
    pub const CASTIRON: u8 = 48;
    pub const SHUTBOX: u8 = 49;
    pub const LOUVRE: u8 = 50;
    pub const TARP: u8 = 51;
    pub const SOLAR: u8 = 52;
    pub const PAVE: u8 = 53;
    pub const CLOTH: u8 = 58;
}
/// A colour drawn with kit texture layer `layer`: the layer rides in the alpha as 254 - layer
/// (255 is plain, below 128 glows), so the mesh layout stays as it is.
const fn tx(c: u32, layer: u8) -> [u8; 4] {
    [(c >> 16) as u8, (c >> 8) as u8, c as u8, 254 - layer]
}

#[derive(Default)]
pub struct PropMesh {
    pub pos: Vec<f32>,
    pub nrm: Vec<i8>,
    pub col: Vec<u8>,
    pub idx: Vec<u32>,
    /// (pad, PAD_ON) or (0, 0) per vertex; empty when nothing in the cell has a pad.
    pub pad: Vec<f32>,
}

impl PropMesh {
    fn clear(&mut self) {
        self.pad.clear();
        self.pos.clear();
        self.nrm.clear();
        self.col.clear();
        self.idx.clear();
    }
    fn v(&mut self, p: [f32; 3], n: [f32; 3], c: [u8; 4]) -> u32 {
        let i = (self.pos.len() / 3) as u32;
        self.pos.extend_from_slice(&p);
        self.nrm.extend_from_slice(&[(n[0] * 127.0) as i8, (n[1] * 127.0) as i8, (n[2] * 127.0) as i8]);
        self.col.extend_from_slice(&c);
        i
    }
}

struct Xf {
    cy: f32,
    sy: f32,
    cp: f32,
    sp: f32,
    t: [f32; 3],
}

impl Xf {
    fn new(pr: &Prim) -> Xf {
        Xf { cy: pr.yaw.cos(), sy: pr.yaw.sin(), cp: pr.pitch.cos(), sp: pr.pitch.sin(), t: pr.pos }
    }
    /// Rotate (pitch about X, then yaw about Y). Local +z maps to (sin yaw, 0, cos yaw).
    fn rot(&self, v: [f32; 3]) -> [f32; 3] {
        let y = v[1] * self.cp - v[2] * self.sp;
        let z = v[1] * self.sp + v[2] * self.cp;
        [v[0] * self.cy + z * self.sy, y, -v[0] * self.sy + z * self.cy]
    }
    fn p(&self, v: [f32; 3]) -> [f32; 3] {
        let r = self.rot(v);
        [r[0] + self.t[0], r[1] + self.t[1], r[2] + self.t[2]]
    }
}

fn emit(m: &mut PropMesh, pr: &Prim) {
    let x = Xf::new(pr);
    let s = pr.size;
    let c = pr.color;
    match pr.shape {
        SHAPE_BOX => {
            let (hx, hz) = (s[0] * 0.5, s[2] * 0.5);
            // (normal, u axis, v axis, center offset)
            let faces: [([f32; 3], [f32; 3], [f32; 3], [f32; 3]); 6] = [
                ([0.0, 0.0, 1.0], [hx, 0.0, 0.0], [0.0, s[1] * 0.5, 0.0], [0.0, s[1] * 0.5, hz]),
                ([0.0, 0.0, -1.0], [-hx, 0.0, 0.0], [0.0, s[1] * 0.5, 0.0], [0.0, s[1] * 0.5, -hz]),
                ([1.0, 0.0, 0.0], [0.0, 0.0, -hz], [0.0, s[1] * 0.5, 0.0], [hx, s[1] * 0.5, 0.0]),
                ([-1.0, 0.0, 0.0], [0.0, 0.0, hz], [0.0, s[1] * 0.5, 0.0], [-hx, s[1] * 0.5, 0.0]),
                ([0.0, 1.0, 0.0], [hx, 0.0, 0.0], [0.0, 0.0, -hz], [0.0, s[1], 0.0]),
                ([0.0, -1.0, 0.0], [hx, 0.0, 0.0], [0.0, 0.0, hz], [0.0, 0.0, 0.0]),
            ];
            for (n, u, v, o) in faces {
                let nn = x.rot(n);
                let corner = |a: f32, b: f32| x.p([o[0] + u[0] * a + v[0] * b, o[1] + u[1] * a + v[1] * b, o[2] + u[2] * a + v[2] * b]);
                let i0 = m.v(corner(-1.0, -1.0), nn, c);
                let i1 = m.v(corner(1.0, -1.0), nn, c);
                let i2 = m.v(corner(1.0, 1.0), nn, c);
                let i3 = m.v(corner(-1.0, 1.0), nn, c);
                m.idx.extend_from_slice(&[i0, i1, i2, i0, i2, i3]);
            }
        }
        SHAPE_CYL => {
            let n = pr.segs.max(3) as usize;
            let (rx, rz) = (s[0] * 0.5, s[2] * 0.5);
            let base = (m.pos.len() / 3) as u32;
            for i in 0..=n {
                let a = i as f32 / n as f32 * std::f32::consts::TAU;
                let (ca, sa) = (a.cos(), a.sin());
                let nn = x.rot([ca, 0.0, sa]);
                m.v(x.p([ca * rx, 0.0, sa * rz]), nn, c);
                m.v(x.p([ca * rx, s[1], sa * rz]), nn, c);
            }
            for i in 0..n as u32 {
                let b0 = base + i * 2;
                let t0 = b0 + 1;
                let b1 = b0 + 2;
                let t1 = b0 + 3;
                m.idx.extend_from_slice(&[b0, t1, b1, b0, t0, t1]);
            }
            let up = x.rot([0.0, 1.0, 0.0]);
            let ctr = m.v(x.p([0.0, s[1], 0.0]), up, c);
            let ring = (m.pos.len() / 3) as u32;
            for i in 0..n {
                let a = i as f32 / n as f32 * std::f32::consts::TAU;
                m.v(x.p([a.cos() * rx, s[1], a.sin() * rz]), up, c);
            }
            for i in 0..n as u32 {
                m.idx.extend_from_slice(&[ctr, ring + (i + 1) % n as u32, ring + i]);
            }
        }
        _ => {
            let (rx, ry, rz) = (s[0] * 0.5, s[1] * 0.5, s[2] * 0.5);
            let oct_pts = [[rx, 0.0, 0.0], [-rx, 0.0, 0.0], [0.0, ry, 0.0], [0.0, -ry, 0.0], [0.0, 0.0, rz], [0.0, 0.0, -rz]];
            let oct_faces: [[usize; 3]; 8] = [[0, 2, 4], [4, 2, 1], [1, 2, 5], [5, 2, 0], [4, 3, 0], [1, 3, 4], [5, 3, 1], [0, 3, 5]];
            let t = 1.618034f32;
            let k = 1.0 / (1.0 + t * t).sqrt();
            let ico_unit = [
                [-1.0, t, 0.0], [1.0, t, 0.0], [-1.0, -t, 0.0], [1.0, -t, 0.0],
                [0.0, -1.0, t], [0.0, 1.0, t], [0.0, -1.0, -t], [0.0, 1.0, -t],
                [t, 0.0, -1.0], [t, 0.0, 1.0], [-t, 0.0, -1.0], [-t, 0.0, 1.0],
            ];
            let ico_faces: [[usize; 3]; 20] = [
                [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
                [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1],
            ];
            let ico_pts: Vec<[f32; 3]> = ico_unit.iter().map(|v| [v[0] * k * rx, v[1] * k * ry, v[2] * k * rz]).collect();
            let (pts, faces): (Vec<[f32; 3]>, Vec<[usize; 3]>) = if pr.shape == SHAPE_ICO {
                (ico_pts, ico_faces.to_vec())
            } else {
                (oct_pts.to_vec(), oct_faces.to_vec())
            };
            for f in faces {
                let a = pts[f[0]];
                let b = pts[f[1]];
                let cc = pts[f[2]];
                let e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
                let e2 = [cc[0] - a[0], cc[1] - a[1], cc[2] - a[2]];
                let mut nn = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
                let l = (nn[0] * nn[0] + nn[1] * nn[1] + nn[2] * nn[2]).sqrt().max(1e-6);
                nn = x.rot([nn[0] / l, nn[1] / l, nn[2] / l]);
                let i0 = m.v(x.p(a), nn, c);
                let i1 = m.v(x.p(b), nn, c);
                let i2 = m.v(x.p(cc), nn, c);
                m.idx.extend_from_slice(&[i0, i1, i2]);
            }
        }
    }
}

/// Marks for `Grid::near`: an id is taken once per query (a stamp per id; each query has its own
/// stamp), in place of a search through the list so far, which made the map-wide placement
/// quadratic in how many footprints and road pieces a query sees.
#[derive(Default)]
struct Seen {
    stamp: Vec<u32>,
    now: u32,
}

impl Seen {
    fn next(&mut self) {
        self.now = self.now.wrapping_add(1);
        if self.now == 0 {
            self.stamp.iter_mut().for_each(|s| *s = 0);
            self.now = 1;
        }
    }
    /// True the first time `id` comes up in this query.
    fn first(&mut self, id: u32) -> bool {
        let i = id as usize;
        if i >= self.stamp.len() {
            self.stamp.resize(i + 1, 0);
        }
        let new = self.stamp[i] != self.now;
        self.stamp[i] = self.now;
        new
    }
}

/// Uniform grid over 2D boxes (road segments, building footprints) for proximity queries,
/// stored sparsely (see `CellGrid`).
#[derive(Default)]
struct Grid {
    min: P2,
    cell: f32,
    w: i32,
    h: i32,
    cells: CellGrid,
}

impl Grid {
    /// `each` lists the box (lo, hi) of every id in id order (called twice).
    fn new(min: P2, max: P2, cell: f32, each: &dyn Fn(&mut dyn FnMut(P2, P2, u32))) -> Grid {
        let w = (((max[0] - min[0]) / cell).ceil() as i32).max(1) + 1;
        let h = (((max[1] - min[1]) / cell).ceil() as i32).max(1) + 1;
        let cells = CellGrid::build(w as usize, h as usize, &|f| {
            each(&mut |lo, hi, id| {
                let x0 = ((lo[0] - min[0]) / cell).floor().max(0.0) as i32;
                let x1 = (((hi[0] - min[0]) / cell).floor() as i32).min(w - 1);
                let z0 = ((lo[1] - min[1]) / cell).floor().max(0.0) as i32;
                let z1 = (((hi[1] - min[1]) / cell).floor() as i32).min(h - 1);
                if x0 <= x1 && z0 <= z1 {
                    f([x0 as usize, x1 as usize, z0 as usize, z1 as usize], id);
                }
            })
        });
        Grid { min, cell, w, h, cells }
    }
    /// Ids in the 3 x 3 cells round p, once each, in the order the cells list them.
    fn near(&self, p: P2, out: &mut Vec<u32>, seen: &mut Seen) {
        out.clear();
        seen.next();
        let cx = ((p[0] - self.min[0]) / self.cell).floor() as i32;
        let cz = ((p[1] - self.min[1]) / self.cell).floor() as i32;
        for z in cz - 1..=cz + 1 {
            for x in cx - 1..=cx + 1 {
                if x < 0 || z < 0 || x >= self.w || z >= self.h {
                    continue;
                }
                for &id in self.cells.get(x as i64, z as i64) {
                    if seen.first(id) {
                        out.push(id);
                    }
                }
            }
        }
    }
    /// Ids filed in the one cell holding p (none outside the grid).
    fn at(&self, p: P2) -> &[u32] {
        let cx = ((p[0] - self.min[0]) / self.cell).floor() as i32;
        let cz = ((p[1] - self.min[1]) / self.cell).floor() as i32;
        if cx < 0 || cz < 0 || cx >= self.w || cz >= self.h {
            return &[];
        }
        self.cells.get(cx as i64, cz as i64)
    }
    /// Ids in the cells over [lo, hi] (sorted, once each).
    fn ids_in(&self, lo: P2, hi: P2) -> Vec<u32> {
        let mut v = Vec::new();
        let x0 = ((lo[0] - self.min[0]) / self.cell).floor() as i64;
        let x1 = ((hi[0] - self.min[0]) / self.cell).floor() as i64;
        let z0 = ((lo[1] - self.min[1]) / self.cell).floor() as i64;
        let z1 = ((hi[1] - self.min[1]) / self.cell).floor() as i64;
        for z in z0..=z1 {
            for x in x0..=x1 {
                v.extend_from_slice(self.cells.get(x, z));
            }
        }
        v.sort_unstable();
        v.dedup();
        v
    }
    fn bytes(&self) -> usize {
        self.cells.bytes()
    }
}

/// Instanced CC0 models (web/public/models, order of MODEL_NAMES in the client).
pub const M_AIRCON: u8 = 0;
pub const M_POWERBOX: u8 = 1;
pub const M_CHAIR: u8 = 2;
pub const M_CRATE: u8 = 3;
pub const M_MANHOLE: u8 = 4;
pub const M_SHUTTER: u8 = 5;
pub const M_COVEREDCAR: u8 = 6;
pub const M_TREE: u8 = 7;
/// Street-tree species models follow the ginkgo: M_TREE + species::* (7..=15).
pub const M_SHELTER: u8 = 16;
pub const M_SMART_SHELTER: u8 = 17;
pub const M_STOP_POLE: u8 = 18;
pub const M_PARASOL: u8 = 19;

/// Alley kit records (web/src/render/kit/alley.ts), carried in the same per-cell instance lists as
/// the models (ids from 64 up; the client splits them off): model, x, y, z, yaw, then three
/// parameters. Clutter: variant / count, seed 0..1, density rank 0..1 (a tier draws the ranks
/// below its density, see `Props::kit_obstacles`).
/// Concrete utility pole (한전 콘크리트 전주): flags (bits 0-1 transformers, 2 telecom box,
/// 3 slack coil, 4 security light, 5 the road lies along +across), seed, height above ground
/// (POLE_EQUIP for the 16 m equipment pole that carries transformers, POLE_LINE for a 14 m line
/// pole).
pub const K_POLE: u8 = 64;
/// Height above ground (m) of a 16 m equipment pole (기기장치주: 2.5 m set in the ground, KEPCO
/// training-centre study 2007, table 3); the cross-arm 0.25 m under its top, the low-voltage line
/// at LV_LINE_Y and the telecom messengers at TEL_LINE_Y (table 2, equipment pole with telecom).
pub const POLE_EQUIP: f32 = 13.5;
/// Height above ground (m) of a 14 m line pole (2.4 m in the ground).
pub const POLE_LINE: f32 = 11.6;
/// Low-voltage (neutral rack) and the two telecom messenger heights on every pole: the lines run
/// level along the street whatever the pole; only the 22.9 kV arm follows the pole top.
pub const LV_LINE_Y: f32 = 8.3;
pub const TEL_LINE_Y: [f32; 2] = [7.4, 7.1];
/// One wire span between two points with catenary sag: ax, ay, az, bx, (yaw slot) by, bz, sag.
pub const K_SPAN: u8 = 65;
/// Traffic mirror (도로반사경) on its own post at an alley corner, facing the junction.
pub const K_MIRROR: u8 = 66;
/// Crime-prevention CCTV pole (방범 CCTV) with its yellow sign.
pub const K_CCTV: u8 = 67;
/// Above-ground fire hydrant (지상식 소화전).
pub const K_HYDRANT: u8 = 68;
/// Food-waste bin (음식물 쓰레기 수거용기, 120 L on wheels).
pub const K_FOODBIN: u8 = 69;
/// Stack of plastic beer crates.
pub const K_CRATES: u8 = 70;
/// A row of flower pots (화분).
pub const K_POTS: u8 = 71;
/// Styrofoam boxes used as vegetable beds (스티로폼 텃밭).
pub const K_STYRO: u8 = 72;
/// A bicycle parked against the wall.
pub const K_BIKE: u8 = 73;
/// Used-clothing bin (의류수거함).
pub const K_CLOTHBIN: u8 = 74;
/// Rooftop stair tower (계단실 / 옥탑): size, height + 10 x colour, depth.
pub const K_TOWER: u8 = 77;
/// Rooftop water tank; the yaw slot is the variant (0 stainless, 1 blue, 2 green, 3 ivory FRP,
/// 4 yellow PE, 5 blue PE, 6 grey PE): radius, height, on a stand (1) or not (0).
pub const K_TANK: u8 = 78;
/// Room built on the slab (옥탑방): width, colour index, depth.
pub const K_ROOFROOM: u8 = 79;
/// Bollard at a downtown crossing (자동차 진입억제용 말뚝), facing the road: parameter 0 is the
/// kind (0 black steel with a yellow band, 1 low round granite post).
pub const K_BOLLARD: u8 = 80;
/// Traffic cone left to keep a parking spot.
pub const K_CONE: u8 = 75;
/// Old tyres stacked by the wall (also kept for parking spots).
pub const K_TYRES: u8 = 76;

/// Tactile paving (점자블록) kinds for `Props::tactile`.
pub const TACTILE_DOTS: f32 = 0.0;
pub const TACTILE_LINES: f32 = 1.0;

/// Vehicle types (matches web/src/render/cars.ts CAR_TYPES) and their
/// footprint half-extents (width, length) in meters.
/// Width (m) a car parked in an alley leaves to drive past it, between it and whatever stands
/// across from it (walls, poles, other parked cars).
pub const PASS_LANE: f32 = 2.8;

/// How many of an alley's spots (6.2 m apart) get a car if there is room: on its parking side,
/// and on the other of a wide one.
const PARK_MAIN: f32 = 0.47;
const PARK_OTHER: f32 = 0.2;

pub const CAR_HALF: [(f32, f32); 10] = [(0.93, 2.42), (0.81, 1.82), (0.95, 2.34), (0.93, 2.42), (0.88, 2.56), (1.26, 5.5), (0.94, 2.5), (0.9, 2.12), (0.99, 2.58), (0.8, 1.8)];

/// A number that hangs on a place alone (to half a metre): what is drawn by lot from it stays the
/// same whatever changes elsewhere on the map, and in whatever order its tiles are read.
pub(crate) fn place_key(p: P2) -> u32 {
    ((p[0] * 2.0).round() as i32 as u32).wrapping_mul(0x9e37_79b1) ^ ((p[1] * 2.0).round() as i32 as u32).wrapping_mul(0x85eb_ca77).rotate_left(15)
}

/// The same for a road: its ends and kind.
fn road_key(r: &crate::data::Road) -> u32 {
    let e = |p: Option<&P2>| p.map_or(0, |p| place_key(*p));
    e(r.pts.first()) ^ e(r.pts.last()).rotate_left(11) ^ (r.kind as u32) << 24
}

/// Does some lane PASS_LANE wide lie clear of all `edges` within `half` of a street's line, over
/// the stretch a0..a1 along it? Edges: (across, along) of both ends. Returns its middle.
fn lane_past(edges: &[[f32; 4]], half: f32, a0: f32, a1: f32, hit: &mut Vec<(f32, f32)>) -> Option<f32> {
    hit.clear();
    for e in edges {
        let (mut p, mut q) = ([e[0], e[1]], [e[2], e[3]]);
        if p[1] > q[1] {
            std::mem::swap(&mut p, &mut q);
        }
        if q[1] < a0 || p[1] > a1 {
            continue;
        }
        let u = |a: f32| if q[1] - p[1] < 1e-4 { p[0] } else { p[0] + (q[0] - p[0]) * (a - p[1]) / (q[1] - p[1]) };
        let (u0, u1) = if q[1] - p[1] < 1e-4 { (p[0], q[0]) } else { (u(p[1].max(a0)), u(q[1].min(a1))) };
        if u0.max(u1) > -half && u0.min(u1) < half {
            hit.push((u0.min(u1), u0.max(u1)));
        }
    }
    hit.sort_unstable_by(|a, b| a.0.total_cmp(&b.0));
    // the gap nearest the middle of the street
    let mut best: Option<f32> = None;
    let mut from = -half;
    for &(a, b) in hit.iter().chain([&(half, half)]) {
        if a - from >= PASS_LANE {
            // (not `clamp`: rounding may put the two ends of a gap that just fits the wrong way round)
            let mid = 0f32.max(from + PASS_LANE * 0.5).min(a - PASS_LANE * 0.5);
            if best.map_or(true, |b| mid.abs() < b.abs()) {
                best = Some(mid);
            }
        }
        from = from.max(b);
    }
    best
}

fn pick_car(rng: &mut Rng, main: bool) -> u8 {
    let r = rng.f();
    if main {
        // Kerbside on main roads: taxis and delivery trucks, then private cars.
        if r < 0.32 { 3 } else if r < 0.6 { 4 } else if r < 0.75 { 6 } else if r < 0.88 { 2 } else { 8 }
    } else {
        // Residents' cars in the alleys, after Mapo-gu's registrations (see traffic.ts):
        // mid SUV, large and midsize sedans, compact, small SUV, minivan, kei and boxy kei, 1-ton trucks.
        let w: [(u8, f32); 9] = [(2, 21.8), (6, 21.7), (0, 14.9), (4, 9.1), (1, 9.0), (7, 8.5), (8, 8.2), (1, 4.8), (9, 2.0)];
        let mut q = r * w.iter().map(|x| x.1).sum::<f32>();
        for (t, wt) in w {
            if q < wt {
                return t;
            }
            q -= wt;
        }
        0
    }
}

/// Points hashed into square cells: "is any point within r of p" without a pass over all of
/// them (junctions, signal and crossing nodes: tens of thousands on the whole map).
#[derive(Default)]
struct PtGrid {
    cell: f32,
    /// Cell -> range of `pts`.
    map: FastMap<(i32, i32), (u32, u32)>,
    pts: Vec<P2>,
    /// Index of each point in the list it was built from.
    ids: Vec<u32>,
}

impl PtGrid {
    fn new(cell: f32, pts: &[P2]) -> PtGrid {
        let key = |p: &P2| ((p[0] / cell).floor() as i32, (p[1] / cell).floor() as i32);
        let mut order: Vec<u32> = (0..pts.len() as u32).collect();
        order.sort_by_key(|&i| key(&pts[i as usize]));
        let mut g = PtGrid { cell, map: FastMap::default(), pts: Vec::with_capacity(pts.len()), ids: Vec::with_capacity(pts.len()) };
        for i in order {
            let p = pts[i as usize];
            let n = g.pts.len() as u32;
            g.map.entry(key(&p)).or_insert((n, n)).1 = n + 1;
            g.pts.push(p);
            g.ids.push(i);
        }
        g
    }
    /// The nearest point within r of p (its index in the list the grid was built from).
    fn nearest(&self, p: P2, r: f32) -> Option<u32> {
        let (x0, x1) = (((p[0] - r) / self.cell).floor() as i32, ((p[0] + r) / self.cell).floor() as i32);
        let (z0, z1) = (((p[1] - r) / self.cell).floor() as i32, ((p[1] + r) / self.cell).floor() as i32);
        let mut best: Option<(f32, u32)> = None;
        for cx in x0..=x1 {
            for cz in z0..=z1 {
                if let Some(&(a, b)) = self.map.get(&(cx, cz)) {
                    for k in a as usize..b as usize {
                        let d = crate::geom::dist2(self.pts[k], p);
                        if d < r * r && best.map_or(true, |bb| d < bb.0) {
                            best = Some((d, self.ids[k]));
                        }
                    }
                }
            }
        }
        best.map(|b| b.1)
    }
    fn any_within(&self, p: P2, r: f32) -> bool {
        let (x0, x1) = (((p[0] - r) / self.cell).floor() as i32, ((p[0] + r) / self.cell).floor() as i32);
        let (z0, z1) = (((p[1] - r) / self.cell).floor() as i32, ((p[1] + r) / self.cell).floor() as i32);
        for cx in x0..=x1 {
            for cz in z0..=z1 {
                if let Some(&(a, b)) = self.map.get(&(cx, cz)) {
                    if self.pts[a as usize..b as usize].iter().any(|q| crate::geom::dist2(*q, p) < r * r) {
                        return true;
                    }
                }
            }
        }
        false
    }
    fn bytes(&self) -> usize {
        self.pts.len() * 12 + self.map.capacity() * 17
    }
}

/// The forecourt of the National Assembly (its lawns, the way between them and the drives in front):
/// no car is left at the kerb there, as photographs show.
const FORECOURT: [P2; 4] = [[-878.2, 3125.8], [-720.8, 3002.4], [-883.2, 2795.5], [-1040.5, 2918.9]];

/// Side (m) of a downtown cell (`Downtown`).
pub const DT_CELL: f32 = 100.0;
/// Cells either way that count towards a cell's share (5 x 5 cells: a 500 m square).
const DT_REACH: i32 = 2;
/// Share of the built footprint in office blocks from which a cell counts as downtown.
pub const DT_SHARE: f32 = 0.3;
/// Downtown avenue trees: height and crown-width factors over the street-tree models (a
/// ginkgo 11 m to about 14 m, a plane's crown 6.4 m to about 9 m across, the size the old rows
/// of 종로 and 세종대로 show in the photographs, 4-5 storeys).
const DT_TREE_GROW: (f32, f32) = (1.25, 1.45);
/// Spacing (m) of the downtown avenue rows where the survey has gaps (종로's surveyed trees
/// stand 7-10 m apart).
const DT_TREE_STEP: f32 = 8.0;

/// The central business districts (도심·부도심): where the office blocks stand, the streets are
/// dressed as the city centre is. Seoul had buried 62.2 % of its distribution lines by the end
/// of 2023 (서울시, mediahub.seoul.go.kr/archives/2012616), the arterials and the business
/// districts first: around 시청·광화문·종로 the poles, the wires and the corner mirrors of the
/// back streets are gone, the pavements are granite slabs, the street trees old and large.
///
/// Read off the map, not drawn by hand: per 100 m cell, the share of the built footprint over
/// the 500 m square around it that stands in office blocks (`mesh::zones` OFFICE, housing
/// excluded, so tall apartment blocks do not count). On the Seoul map 0.3 takes in 시청·광화문·
/// 종로1-2가·명동·여의도 and the 공덕 towers and none of 홍대 (its alleys stay below 0.3);
/// 익선동, 인사동 and the 세운·을지로 workshops stay out too, as their overhead lines do.
#[derive(Default)]
pub struct Downtown {
    /// Office share (0..1) of the cells that have buildings within reach.
    share: FastMap<(i32, i32), f32>,
}

impl Downtown {
    pub fn new(m: &MapData) -> Downtown {
        let zones = crate::mesh::zones(m);
        let key = |p: P2| ((p[0] / DT_CELL).floor() as i32, (p[1] / DT_CELL).floor() as i32);
        // per cell: footprint, office footprint
        let mut own: FastMap<(i32, i32), [f32; 2]> = FastMap::default();
        for (i, b) in m.buildings.iter().enumerate() {
            if b.pts.len() < 3 {
                continue;
            }
            let a = signed_area(&b.pts).abs();
            let e = own.entry(key(centroid(&b.pts))).or_insert([0.0; 2]);
            e[0] += a;
            if zones[i] == crate::mesh::zone::OFFICE && !kind::housing(b.kind) {
                e[1] += a;
            }
        }
        let mut sum: FastMap<(i32, i32), [f32; 2]> = FastMap::default();
        for (&k, e) in &own {
            for dz in -DT_REACH..=DT_REACH {
                for dx in -DT_REACH..=DT_REACH {
                    let t = sum.entry((k.0 + dx, k.1 + dz)).or_insert([0.0; 2]);
                    t[0] += e[0];
                    t[1] += e[1];
                }
            }
        }
        let share = sum.into_iter().filter(|(_, t)| t[1] > 0.0).map(|(k, t)| (k, t[1] / t[0].max(1.0))).collect();
        Downtown { share }
    }
    /// Office share of the cell at p (0 where no building is near).
    pub fn share(&self, p: P2) -> f32 {
        self.share.get(&((p[0] / DT_CELL).floor() as i32, (p[1] / DT_CELL).floor() as i32)).copied().unwrap_or(0.0)
    }
    /// Is p downtown?
    pub fn at(&self, p: P2) -> bool {
        self.share(p) >= DT_SHARE
    }
    /// The shares as a raster for the renderer: x0, z0 (corner of the first cell), cell size,
    /// width, height, then width x height shares (row by row, z rows).
    pub fn raster(&self) -> Vec<f32> {
        if self.share.is_empty() {
            return vec![0.0, 0.0, DT_CELL, 0.0, 0.0];
        }
        let (mut x0, mut z0, mut x1, mut z1) = (i32::MAX, i32::MAX, i32::MIN, i32::MIN);
        for &(x, z) in self.share.keys() {
            (x0, z0, x1, z1) = (x0.min(x), z0.min(z), x1.max(x), z1.max(z));
        }
        let (w, h) = ((x1 - x0 + 1) as usize, (z1 - z0 + 1) as usize);
        let mut out = vec![0.0f32; 5 + w * h];
        out[..5].copy_from_slice(&[x0 as f32 * DT_CELL, z0 as f32 * DT_CELL, DT_CELL, w as f32, h as f32]);
        for (&(x, z), &s) in &self.share {
            out[5 + (z - z0) as usize * w + (x - x0) as usize] = s;
        }
        out
    }
    fn bytes(&self) -> usize {
        self.share.capacity() * 13
    }
}

/// Junctions: road vertices shared by 2+ roads (0.5 m grid), in a fixed order (HashMap order is
/// random per run): point, its (road, vertex) list, the roads through it. Also the vertex map.
type Junctions = (FastMap<(i32, i32), Vec<(usize, usize)>>, Vec<(P2, Vec<(usize, usize)>, Vec<usize>)>);

fn junctions(m: &MapData) -> Junctions {
    let mut verts: FastMap<(i32, i32), Vec<(usize, usize)>> = FastMap::default();
    for (ri, r) in m.roads.iter().enumerate() {
        for (vi, p) in r.pts.iter().enumerate() {
            verts.entry(((p[0] * 2.0).round() as i32, (p[1] * 2.0).round() as i32)).or_default().push((ri, vi));
        }
    }
    let mut jlist: Vec<(P2, Vec<(usize, usize)>, Vec<usize>)> = Vec::new();
    let mut keys: Vec<&(i32, i32)> = verts.keys().collect();
    keys.sort();
    for key in keys {
        let list = &verts[key];
        let mut roads: Vec<usize> = list.iter().map(|x| x.0).collect();
        roads.sort();
        roads.dedup();
        if roads.len() < 2 {
            continue;
        }
        jlist.push(([key.0 as f32 * 0.5, key.1 as f32 * 0.5], list.clone(), roads));
    }
    (verts, jlist)
}

/// Road segments are filed in the index cells their bounds plus their half width plus this reach.
const ROAD_PAD: f32 = 6.0;
/// Building footprints are filed in the index cells their bounds plus this reach (m).
const BLD_PAD: f32 = 2.0;

/// One road segment for the proximity queries: ends, half width, kind, road index.
#[derive(Clone, Copy)]
struct RoadSeg {
    a: P2,
    b: P2,
    half: f32,
    kind: u8,
    road: u32,
}

/// The map-wide index the placement asks (nearest road, inside a building, nearest wall,
/// junctions): built once and kept, so a cell placed later sees the same answers.
#[derive(Default)]
pub struct PropIndex {
    road_grid: Grid,
    road_segs: Vec<RoadSeg>,
    bld_grid: Grid,
    /// Bounds of each building's footprint (x0, z0, x1, z1).
    bld_box: Vec<[f32; 4]>,
    /// Passages under buildings (crate::passage) by the 24 m squares they touch: nothing tall
    /// stands in one.
    over: crate::geom::FastMap<(i32, i32), Vec<u32>>,
    junctions: PtGrid,
    /// Surveyed street trees (their map positions).
    trees: PtGrid,
    /// Bus stops.
    stops: PtGrid,
    pub downtown: Downtown,
    /// Where no utility pole stands (`MapData::grounds`).
    pub grounds: crate::realuse::Areas,
    /// The style of the named avenue nearest each spot (crate::streets).
    pub streets: crate::streets::StreetStyles,
    /// The pavement people cross to get into and out of each street exit's stair.
    mouths: Mouths,
}

impl PropIndex {
    pub fn new(m: &MapData) -> PropIndex {
        let mut mn = [f32::MAX, f32::MAX];
        let mut mx = [f32::MIN, f32::MIN];
        for b in &m.buildings {
            for p in &b.pts {
                mn = [mn[0].min(p[0]), mn[1].min(p[1])];
                mx = [mx[0].max(p[0]), mx[1].max(p[1])];
            }
        }
        for r in &m.roads {
            for p in &r.pts {
                mn = [mn[0].min(p[0]), mn[1].min(p[1])];
                mx = [mx[0].max(p[0]), mx[1].max(p[1])];
            }
        }
        if mn[0] > mx[0] {
            mn = [0.0, 0.0];
            mx = [1.0, 1.0];
        }
        let mut road_segs = Vec::new();
        for (ri, r) in m.roads.iter().enumerate() {
            for s in r.pts.windows(2) {
                road_segs.push(RoadSeg { a: s[0], b: s[1], half: r.width * 0.5, kind: r.kind, road: ri as u32 });
            }
        }
        road_segs.shrink_to_fit();
        let road_grid = Grid::new(mn, mx, 24.0, &|f| {
            for (id, s) in road_segs.iter().enumerate() {
                let pad = s.half + ROAD_PAD;
                f([s.a[0].min(s.b[0]) - pad, s.a[1].min(s.b[1]) - pad], [s.a[0].max(s.b[0]) + pad, s.a[1].max(s.b[1]) + pad], id as u32);
            }
        });
        let bld_grid = Grid::new(mn, mx, 24.0, &|f| {
            for (i, b) in m.buildings.iter().enumerate() {
                let (lo, hi) = bbox(&b.pts);
                f([lo[0] - BLD_PAD, lo[1] - BLD_PAD], [hi[0] + BLD_PAD, hi[1] + BLD_PAD], i as u32);
            }
        });
        let bld_box = m.buildings.iter().map(|b| { let (lo, hi) = bbox(&b.pts); [lo[0], lo[1], hi[0], hi[1]] }).collect();
        let (_, jlist) = junctions(m);
        let pts: Vec<P2> = jlist.iter().map(|j| j.0).collect();
        let tree_pts: Vec<P2> = m.trees.iter().map(|t| [t.x, t.z]).collect();
        let stop_pts: Vec<P2> = m.stops.iter().map(|t| [t.x, t.z]).collect();
        let mut over: crate::geom::FastMap<(i32, i32), Vec<u32>> = Default::default();
        for (i, p) in m.passages.iter().enumerate() {
            let (lo, hi) = bbox(&p.b.pts);
            let c = |v: f32| (v / 24.0).floor() as i32;
            for x in c(lo[0] - 1.0)..=c(hi[0] + 1.0) {
                for z in c(lo[1] - 1.0)..=c(hi[1] + 1.0) {
                    over.entry((x, z)).or_default().push(i as u32);
                }
            }
        }
        PropIndex { road_grid, road_segs, bld_grid, bld_box, over, junctions: PtGrid::new(32.0, &pts), trees: PtGrid::new(32.0, &tree_pts), stops: PtGrid::new(32.0, &stop_pts), downtown: Downtown::new(m), grounds: crate::realuse::Areas::new(&m.grounds), streets: crate::streets::StreetStyles::new(m), mouths: Mouths::new(m) }
    }

    /// Approximate bytes held.
    pub fn bytes(&self) -> usize {
        self.road_grid.bytes() + self.bld_grid.bytes() + self.bld_box.capacity() * 16 + self.road_segs.capacity() * std::mem::size_of::<RoadSeg>() + self.junctions.bytes() + self.trees.bytes() + self.stops.bytes() + self.downtown.bytes() + self.streets.bytes()
    }
}

fn bbox(pts: &[P2]) -> (P2, P2) {
    let mut lo = [f32::MAX, f32::MAX];
    let mut hi = [f32::MIN, f32::MIN];
    for p in pts {
        lo = [lo[0].min(p[0]), lo[1].min(p[1])];
        hi = [hi[0].max(p[0]), hi[1].max(p[1])];
    }
    (lo, hi)
}

/// The primitives and model instances of one prop cell, raised onto the walking surface.
#[derive(Default)]
pub struct PropCell {
    pub key: Key,
    pub prims: Vec<Prim>,
    /// model, x, y, z, yaw, sx, sy, sz
    pub insts: Vec<[f32; 8]>,
}

pub struct Props {
    keep: Keep,
    /// The building being dressed, when its top storeys are set back (see `lower`).
    low: Option<(crate::data::Building, crate::massing::Mass, f32)>,
    cells: HashMap<Key, Vec<Prim>>,
    /// Model instances per cell: model, x, y, z, yaw, sx, sy, sz.
    insts: HashMap<Key, Vec<[f32; 8]>>,
    /// Instances decided once for the whole map, per cell, not yet raised onto the walking
    /// surface: the parked cars under covers and the alley clutter (it keeps clear of everything placed before it in map order, so
    /// a cell cannot redo it alone) and the crossing parasols (they need the walking surface).
    fixed: HashMap<Key, Vec<[f32; 8]>>,
    /// Cells something may stand in (a map-wide run does not place the building props, so every
    /// cell a building reaches into is listed).
    listed: HashSet<Key>,
    /// The index the placement asks, kept for the cell builds.
    ix: PropIndex,
    /// The subway entrances by cell, kept for the cell builds.
    ents: EntCells,
    /// Solid footprints (corner quads) for the collision grid: parked cars,
    /// street cabinets.
    pub obstacles: Vec<([P2; 4], f32)>,
    /// Footprints of the alley clutter (K_* records) with their density rank: solid only where a
    /// quality tier draws them (`kit_density`).
    pub kit_obstacles: Vec<([P2; 4], f32, f32)>,
    /// Overhead wire spans: ax, ay, az, bx, by, bz, sag, segments (a catenary of straight
    /// pieces). The client takes them once (`take_wire_spans`) and draws them as lines.
    pub wire_spans: Vec<f32>,
    /// Parked vehicles: x, z, yaw, type (see CAR_HALF), paint seed.
    pub parked: Vec<f32>,
    /// The lanes left open beside the parked cars (points along them), for the clutter to keep to.
    kept: Vec<P2>,
    /// Buildings whose own props (roof tanks, wall units ..) are not placed: a hand-built landmark
    /// stands in their place (crate::campus).
    pub bare: HashSet<u32>,
    /// x, z, yaw, width, length
    pub crosswalks: Vec<f32>,
    /// Per crosswalk: signal site (-1: a zebra without signals), signal group of the road it
    /// crosses, road kind (`road::*`).
    pub crosswalk_info: Vec<[i32; 3]>,
    /// x, z, height of the street lamps' heads
    pub lamps: Vec<f32>,
    /// Tactile paving: x, y, z, yaw, size x, size z, kind (TACTILE_*). Lines run along local z.
    pub tactile: Vec<f32>,
    /// Median bus platforms (raised walking surface): four corners each, height.
    pub platforms: Vec<([P2; 4], f32)>,
    /// Signalised junction sites: x, z, axis yaw (group 0 runs along it), id.
    pub signal_sites: Vec<f32>,
    /// Junction points of the sites: x, z, widest half width, site.
    pub signal_points: Vec<f32>,
    /// Signal heads: kind (0 vehicle 4-colour, 1 pedestrian), x, z, yaw (facing),
    /// group, site, cantilever reach.
    pub signal_heads: Vec<f32>,
    /// Stop lines: x, z, yaw (along the road, away from the junction), width.
    pub stop_lines: Vec<f32>,
    /// Walking-surface height under each signal head (set by `finish`).
    pub signal_y: Vec<f32>,
    pub scratch: PropMesh,
    /// Primitives in the cells built so far (statistics).
    pub prim_count: usize,
}

struct Ctx<'a> {
    m: &'a MapData,
    ix: &'a PropIndex,
    tmp: Vec<u32>,
    seen: Seen,
}

impl<'a> Ctx<'a> {
    /// Nearest road (distance beyond its edge, kind) within `r` of p.
    fn road_near(&mut self, p: P2, r: f32) -> Option<(f32, u8)> {
        // Every segment within r of p (r <= ROAD_PAD) is filed in p's own cell. The nearest wins
        // and the first of equals in the 3 x 3 order; equals of another kind (the own cell lists
        // them in another order) send the query round the 3 x 3 cells as before.
        let ix = self.ix;
        if r < ROAD_PAD - 0.05 {
            let mut best: Option<(f32, u8)> = None;
            let mut tie = false;
            for &i in ix.road_grid.at(p) {
                let RoadSeg { a, b, half, kind: k, .. } = ix.road_segs[i as usize];
                let (c, _) = closest_on_segment(p, a, b);
                let d = crate::geom::dist2(p, c).sqrt() - half;
                if d < r {
                    match best {
                        Some(bb) if d == bb.0 => tie |= k != bb.1,
                        Some(bb) if d > bb.0 => {}
                        _ => (best, tie) = (Some((d, k)), false),
                    }
                }
            }
            if !tie {
                return best;
            }
        }
        ix.road_grid.near(p, &mut self.tmp, &mut self.seen);
        let mut best: Option<(f32, u8)> = None;
        for &i in &self.tmp {
            let RoadSeg { a, b, half, kind: k, .. } = ix.road_segs[i as usize];
            let (c, _) = closest_on_segment(p, a, b);
            let d = crate::geom::dist2(p, c).sqrt() - half;
            if d < r && best.map_or(true, |bb| d < bb.0) {
                best = Some((d, k));
            }
        }
        best
    }
    /// The road segments to look at for a query reaching `reach` beyond a carriageway's edge:
    /// p's own cell if every segment that near is filed there (ROAD_PAD), else the 3 x 3 cells.
    /// Only for queries whose answer does not hang on the order (any).
    fn road_cands(&mut self, p: P2, reach: f32) -> &[u32] {
        if reach < ROAD_PAD - 0.05 {
            return self.ix.road_grid.at(p);
        }
        self.ix.road_grid.near(p, &mut self.tmp, &mut self.seen);
        &self.tmp
    }
    /// If p lies on a carriageway (or within `margin` of its edge), the point
    /// pushed out to `margin` beyond the edge, with that road's kind.
    fn out_of_carriageway(&mut self, p: P2, margin: f32) -> Option<(P2, u8)> {
        // As road_near: p's own cell when every carriageway within margin is filed there, unless
        // two of them press in exactly as far (then the 3 x 3 order decides, as before).
        if margin < ROAD_PAD - 0.05 {
            let mut best: Option<(f32, P2, u8)> = None;
            let mut tie = false;
            for &i in self.ix.road_grid.at(p) {
                if let Some((pen, q, k)) = Self::push_out(self.ix.road_segs[i as usize], p, margin) {
                    match best {
                        Some(bb) if pen == bb.0 => tie = true,
                        Some(bb) if pen < bb.0 => {}
                        _ => (best, tie) = (Some((pen, q, k)), false),
                    }
                }
            }
            if !tie {
                return best.map(|b| (b.1, b.2));
            }
        }
        self.ix.road_grid.near(p, &mut self.tmp, &mut self.seen);
        let mut best: Option<(f32, P2, u8)> = None;
        for &i in &self.tmp {
            if let Some((pen, q, k)) = Self::push_out(self.ix.road_segs[i as usize], p, margin) {
                if best.map_or(true, |bb| pen > bb.0) {
                    best = Some((pen, q, k));
                }
            }
        }
        best.map(|b| (b.1, b.2))
    }
    /// How far p lies within `margin` of a carriageway segment's edge, and p pushed out to
    /// `margin` beyond it (none for footways and pedestrian streets, or p further out).
    fn push_out(s: RoadSeg, p: P2, margin: f32) -> Option<(f32, P2, u8)> {
        let RoadSeg { a, b, half, kind: k, .. } = s;
        if matches!(k & !ONEWAY, road::FOOTWAY | road::PEDESTRIAN) {
            return None;
        }
        let (c, _) = closest_on_segment(p, a, b);
        let d = crate::geom::dist2(p, c).sqrt();
        if d >= half + margin {
            return None;
        }
        let n = if d > 1e-3 {
            [(p[0] - c[0]) / d, (p[1] - c[1]) / d]
        } else {
            let l = crate::geom::dist2(a, b).sqrt().max(1e-3);
            [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]
        };
        Some((half + margin - d, [c[0] + n[0] * (half + margin), c[1] + n[1] * (half + margin)], k))
    }
    /// Does p lie within `margin` of a carriageway general traffic drives (not a footway, a
    /// pedestrian street or a median busway)?
    fn in_traffic_lane(&mut self, p: P2, margin: f32) -> bool {
        self.in_lane(p, margin, false)
    }
    /// How far p lies inside a median bus lane (a drawn `road::BUS` ribbon not given back to the
    /// general traffic), and the unit direction out of it across the lane: None outside them.
    fn in_bus_lane(&mut self, p: P2) -> Option<(f32, P2)> {
        let m = self.m;
        let segs = &self.ix.road_segs;
        let mut best: Option<(f32, P2)> = None;
        for &i in self.road_cands(p, 0.0) {
            let RoadSeg { a, b, half, kind: k, road: r } = segs[i as usize];
            if k & !ONEWAY != road::BUS || crate::streets::general_bus_lane(m, r as usize) {
                continue;
            }
            let (c, _) = closest_on_segment(p, a, b);
            let d = crate::geom::dist2(p, c).sqrt();
            if d < half && best.map_or(true, |bb| half - d > bb.0) {
                let t = [b[0] - a[0], b[1] - a[1]];
                let l = (t[0] * t[0] + t[1] * t[1]).sqrt().max(1e-6);
                let mut n = [t[1] / l, -t[0] / l];
                if (p[0] - c[0]) * n[0] + (p[1] - c[1]) * n[1] < 0.0 {
                    n = [-n[0], -n[1]];
                }
                best = Some((half - d, n));
            }
        }
        best
    }
    /// As `in_traffic_lane`; with `main` only the roads the moving traffic drives (primary to
    /// tertiary and slip roads), not alleys and service ways.
    fn in_lane(&mut self, p: P2, margin: f32, main: bool) -> bool {
        let segs = &self.ix.road_segs;
        self.road_cands(p, margin).iter().any(|&i| {
            let RoadSeg { a, b, half, kind: k, .. } = segs[i as usize];
            let k = k & !ONEWAY;
            if matches!(k, road::FOOTWAY | road::PEDESTRIAN | road::BUS) || main && !matches!(k, road::PRIMARY | road::SECONDARY | road::TERTIARY | road::LINK) {
                return false;
            }
            let (c, _) = closest_on_segment(p, a, b);
            crate::geom::dist2(p, c) < (half + margin) * (half + margin)
        })
    }
    /// Does p lie within `margin` of the band a car drives along some road: the carriageway of a
    /// main road, the middle `setback::clear` metres either side of an alley's centre line (an
    /// alley's drawn width often takes in the doorsteps)?
    fn in_drive_band(&mut self, p: P2, margin: f32) -> bool {
        let segs = &self.ix.road_segs;
        self.road_cands(p, margin).iter().any(|&i| {
            let RoadSeg { a, b, half, kind: k, .. } = segs[i as usize];
            let band = match k & !ONEWAY {
                road::PRIMARY | road::SECONDARY | road::TERTIARY | road::LINK => half,
                road::RESIDENTIAL | road::SERVICE => half.min(1.8),
                _ => return false,
            };
            let (c, _) = closest_on_segment(p, a, b);
            crate::geom::dist2(p, c) < (band + margin) * (band + margin)
        })
    }
    /// Direction of the nearest road segment.
    fn road_dir(&mut self, p: P2) -> Option<P2> {
        self.ix.road_grid.near(p, &mut self.tmp, &mut self.seen);
        let mut best: Option<(f32, P2)> = None;
        for &i in &self.tmp {
            let RoadSeg { a, b, .. } = self.ix.road_segs[i as usize];
            let (c, _) = closest_on_segment(p, a, b);
            let d = crate::geom::dist2(p, c);
            if best.map_or(true, |bb| d < bb.0) {
                let l = crate::geom::dist2(a, b).sqrt().max(1e-3);
                best = Some((d, [(b[0] - a[0]) / l, (b[1] - a[1]) / l]));
            }
        }
        best.map(|b| b.1)
    }
    fn in_building(&mut self, p: P2, margin: f32) -> bool {
        // Every footprint p is in or within `margin` of has p inside its bounds + margin, and the
        // grid files each one in every cell its bounds + BLD_PAD reach: with margin <= BLD_PAD p's
        // own cell lists them all (the answer is only yes or no, so the order does not matter).
        let ix = self.ix;
        let own = margin < BLD_PAD - 0.05;
        if !own {
            ix.bld_grid.near(p, &mut self.tmp, &mut self.seen);
        }
        let ids: &[u32] = if own { ix.bld_grid.at(p) } else { &self.tmp };
        // (a passage has its building's walls beside it, so the cell is never empty there)
        if !ids.is_empty() && !ix.over.is_empty() {
            if let Some(v) = ix.over.get(&((p[0] / 24.0).floor() as i32, (p[1] / 24.0).floor() as i32)) {
                if v.iter().any(|&i| point_in_polygon(p, &self.m.passages[i as usize].b.pts)) {
                    return true;
                }
            }
        }
        for &i in ids {
            // (bounds first, a hair wider than the margin for rounding)
            let (bb, r) = (ix.bld_box[i as usize], margin + 0.01);
            if p[0] < bb[0] - r || p[0] > bb[2] + r || p[1] < bb[1] - r || p[1] > bb[3] + r {
                continue;
            }
            let b = &self.m.buildings[i as usize];
            if point_in_polygon(p, &b.pts) {
                return true;
            }
            if margin > 0.0 {
                let n = b.pts.len();
                for k in 0..n {
                    let (c, _) = closest_on_segment(p, b.pts[k], b.pts[(k + 1) % n]);
                    if crate::geom::dist2(p, c) < margin * margin {
                        return true;
                    }
                }
            }
        }
        false
    }
    /// Nearest building wall point within r: (point, outward normal).
    fn wall_near(&mut self, p: P2, r: f32) -> Option<(P2, P2)> {
        self.ix.bld_grid.near(p, &mut self.tmp, &mut self.seen);
        let mut best: Option<(f32, P2, P2)> = None;
        for &i in &self.tmp {
            let b = &self.m.buildings[i as usize];
            let n = b.pts.len();
            for k in 0..n {
                let (a, c) = (b.pts[k], b.pts[(k + 1) % n]);
                let (cp, _) = closest_on_segment(p, a, c);
                let d2 = crate::geom::dist2(p, cp);
                if d2 < r * r && best.map_or(true, |bb| d2 < bb.0) {
                    let d = [c[0] - a[0], c[1] - a[1]];
                    let l = (d[0] * d[0] + d[1] * d[1]).sqrt().max(1e-5);
                    best = Some((d2, cp, [d[1] / l, -d[0] / l]));
                }
            }
        }
        best.map(|b| (b.1, b.2))
    }
}

/// The listed indices, or all of 0..n.
fn pick(only: Option<&[u32]>, n: usize) -> Vec<u32> {
    only.map_or_else(|| (0..n as u32).collect(), |v| v.to_vec())
}

/// Does the segment a-b reach into the box |x| < h.x, |z| < h.z?
fn crosses(a: P2, b: P2, h: P2) -> bool {
    let (mut t0, mut t1) = (0.0f32, 1.0f32);
    for k in 0..2 {
        let d = b[k] - a[k];
        if d.abs() < 1e-6 {
            if a[k].abs() >= h[k] {
                return false;
            }
            continue;
        }
        let (u, v) = ((-h[k] - a[k]) / d, (h[k] - a[k]) / d);
        t0 = t0.max(u.min(v));
        t1 = t1.min(u.max(v));
    }
    t0 < t1
}

fn yaw_of(n: P2) -> f32 {
    n[0].atan2(n[1])
}

/// Subway entrances by 32 m cell (an opening and its pad span less than a cell): "does q stand in
/// a stair opening or on its parapets (plus pad)" without a pass over every entrance.
#[derive(Default)]
/// (Each entry: middle, yaw, half sizes across and along; an elevated station's exit, whose stair
/// climbs, takes its stair's whole ground plan.)
struct EntCells(FastMap<(i32, i32), Vec<(P2, f32, f32, f32)>>);

impl EntCells {
    fn new(m: &MapData) -> EntCells {
        let mut ent_cells: FastMap<(i32, i32), Vec<(P2, f32, f32, f32)>> = FastMap::default();
        for (i, e) in m.entrances.iter().enumerate() {
            let rects: Vec<(P2, f32, f32, f32)> = match m.up_exits.iter().find(|u| u.i == i) {
                Some(_) if m.plans.as_ref().is_some_and(|p| p.up_rects(i).is_some()) => m.plans.as_ref().unwrap().up_rects(i).unwrap(),
                Some(u) => crate::subway::up_footprint(e, u.yaw, u.y, u.turn).iter().map(|s| (s.c, s.yaw, s.hx - ENT_WALL, s.hz - ENT_WALL)).collect(),
                None => vec![([e.x, e.z], e.yaw, m.exit_half(i), ENT_OPEN_LEN * 0.5)],
            };
            for r in rects {
                let c = r.0;
                let k = ((c[0] / 32.0).floor() as i32, (c[1] / 32.0).floor() as i32);
                for dx in -1..=1 {
                    for dz in -1..=1 {
                        ent_cells.entry((k.0 + dx, k.1 + dz)).or_default().push(r);
                    }
                }
            }
        }
        EntCells(ent_cells)
    }
    fn hit(&self, q: P2, pad: f32) -> bool {
        self.0.get(&((q[0] / 32.0).floor() as i32, (q[1] / 32.0).floor() as i32)).map_or(false, |v| {
            v.iter().any(|(c, yaw, hx, hz)| {
                let (sn, cs) = yaw.sin_cos();
                let d = [q[0] - c[0], q[1] - c[1]];
                let lx = d[0] * cs - d[1] * sn;
                let lz = d[0] * sn + d[1] * cs;
                lx.abs() < hx + ENT_WALL + pad && lz.abs() < hz + ENT_WALL + pad
            })
        })
    }
    fn prims(&self, v: &mut Vec<Prim>) {
        if !self.0.is_empty() {
            v.retain(|pr| !self.hit([pr.pos[0], pr.pos[2]], 0.5));
        }
    }
    fn insts(&self, v: &mut Vec<[f32; 8]>) {
        if !self.0.is_empty() {
            v.retain(|i| !self.hit([i[1], i[3]], 0.9));
        }
    }
}

/// How far out of an exit's open end the pavement is kept clear of street trees (m).
pub const MOUTH_CLEAR: f32 = 4.5;

/// The clear pavement before the open end of each street exit (middle of it, yaw, half width).
#[derive(Default)]
struct Mouths(FastMap<(i32, i32), Vec<(P2, f32, f32)>>);

impl Mouths {
    fn new(m: &MapData) -> Mouths {
        let mut v: FastMap<(i32, i32), Vec<(P2, f32, f32)>> = FastMap::default();
        for (i, e) in m.entrances.iter().enumerate() {
            // (an elevated station's stair climbs from the street its own way)
            if m.up_exits.iter().any(|u| u.i == i) {
                continue;
            }
            let (sn, cs) = e.yaw.sin_cos();
            let d = (ENT_OPEN_LEN + MOUTH_CLEAR) * 0.5;
            let c = [e.x - sn * d, e.z - cs * d];
            let k = ((c[0] / 32.0).floor() as i32, (c[1] / 32.0).floor() as i32);
            for dx in -1..=1 {
                for dz in -1..=1 {
                    v.entry((k.0 + dx, k.1 + dz)).or_default().push((c, e.yaw, m.exit_half(i)));
                }
            }
        }
        Mouths(v)
    }
    /// The mouth a trunk at q stands in: the two places beside it, the nearer first.
    fn beside(&self, q: P2) -> Option<[P2; 2]> {
        let v = self.0.get(&((q[0] / 32.0).floor() as i32, (q[1] / 32.0).floor() as i32))?;
        v.iter().find_map(|&(c, yaw, hx)| {
            let (sn, cs) = yaw.sin_cos();
            let d = [q[0] - c[0], q[1] - c[1]];
            let (lx, lz) = (d[0] * cs - d[1] * sn, d[0] * sn + d[1] * cs);
            let w = hx + 0.45;
            if lx.abs() >= w || lz.abs() >= MOUTH_CLEAR * 0.5 {
                return None;
            }
            let at = |x: f32| [q[0] + cs * (x - lx), q[1] - sn * (x - lx)];
            let s = if lx < 0.0 { -1.0 } else { 1.0 };
            Some([at(s * (w + 0.5)), at(-s * (w + 0.5))])
        })
    }
}

/// From this drop on a building has lower storeys of its own (web/src/render/terrain.ts).
const LOWER_STOREY: f32 = 2.8;

/// Raise what stands on the ground onto the walking surface (raised pavements, ramps, platforms).
fn lift_prims(v: &mut [Prim], g: &dyn Fn(P2) -> f32) {
    for pr in v {
        if pr.pos[1] < 0.35 && pr.shape != SHAPE_OCT && pr.shape != SHAPE_ICO {
            pr.pos[1] += g([pr.pos[0], pr.pos[2]]);
        }
    }
}

fn lift_insts(v: &mut [[f32; 8]], g: &dyn Fn(P2) -> f32) {
    for it in v {
        // Manholes sit in the carriageway; everything else follows the ground.
        if it[2] < 0.35 && it[0] as u8 != M_MANHOLE {
            it[2] += g([it[1], it[3]]);
        }
    }
}

impl Props {
    fn empty(keep: Keep) -> Props {
        Props {
            keep,
            low: None,
            cells: HashMap::new(),
            insts: HashMap::new(),
            fixed: HashMap::new(),
            listed: HashSet::new(),
            ix: PropIndex::default(),
            ents: EntCells::default(),
            wire_spans: Vec::new(),
            crosswalks: Vec::new(),
            crosswalk_info: Vec::new(),
            lamps: Vec::new(),
            tactile: Vec::new(),
            platforms: Vec::new(),
            signal_sites: Vec::new(),
            signal_points: Vec::new(),
            signal_heads: Vec::new(),
            stop_lines: Vec::new(),
            signal_y: Vec::new(),
            scratch: PropMesh::default(),
            prim_count: 0,
            obstacles: Vec::new(),
            kit_obstacles: Vec::new(),
            parked: Vec::new(),
            kept: Vec::new(),
            bare: HashSet::new(),
        }
    }

    /// The map-wide placement (start of the game): collision footprints, parked cars, crossings,
    /// signals, lamps, wires, clutter. The building props are left to the cell builds. Call
    /// `finish` once the walking surface can be asked.
    pub fn new(m: &MapData) -> Props {
        Props::run(m, Keep::Global)
    }

    /// Everything for the whole map, kept per cell as the game held it before the cell builds
    /// (the reference for the tests and the native checks). Call `finish` after it too.
    pub fn whole(m: &MapData) -> Props {
        Props::run(m, Keep::All)
    }

    fn run(m: &MapData, keep: Keep) -> Props {
        let s = crate::prof::span("props index");
        let ix = PropIndex::new(m);
        drop(s);
        let mut p = Props::empty(keep);
        {
            let mut ctx = Ctx { m, ix: &ix, tmp: Vec::new(), seen: Seen::default() };
            if keep == Keep::All {
                p.place_buildings(&mut ctx, None);
            }
            let s = crate::prof::span("props streets");
            p.place_streets(&mut ctx, None);
            drop(s);
            let s = crate::prof::span("props trees+stops");
            p.place_trees(&mut ctx, None);
            p.place_stops(&mut ctx, None);
            drop(s);
            let s = crate::prof::span("props parking");
            p.place_parking(&mut ctx);
            drop(s);
            let s = crate::prof::span("props clutter");
            p.place_clutter(&mut ctx);
            drop(s);
        }
        let _s = crate::prof::span("props listed+ents");
        if keep == Keep::Global {
            // The building props come with the cells: list every cell a building reaches into.
            for b in &m.buildings {
                if b.pts.len() < 3 {
                    continue;
                }
                let (lo, hi) = bbox(&b.pts);
                let (k0, k1) = (key_of(lo[0] - 2.0, lo[1] - 2.0), key_of(hi[0] + 2.0, hi[1] + 2.0));
                for cz in k0.1..=k1.1 {
                    for cx in k0.0..=k1.0 {
                        p.listed.insert((cx, cz));
                    }
                }
            }
        }
        // Subway entrances: nothing may stand in a stair opening or on its parapets.
        let ents = EntCells::new(m);
        if !ents.0.is_empty() {
            for v in p.cells.values_mut() {
                ents.prims(v);
            }
            for v in p.insts.values_mut().chain(p.fixed.values_mut()) {
                ents.insts(v);
            }
            p.obstacles.retain(|(q, _)| !ents.hit([(q[0][0] + q[2][0]) * 0.5, (q[0][1] + q[2][1]) * 0.5], 0.8));
            p.kit_obstacles.retain(|(q, _, _)| !ents.hit([(q[0][0] + q[2][0]) * 0.5, (q[0][1] + q[2][1]) * 0.5], 0.8));
            let parked: Vec<f32> = p.parked.chunks(5).filter(|c| !ents.hit([c[0], c[1]], 1.6)).flatten().copied().collect();
            p.parked = parked;
        }
        // Parapet walls on both sides and across the portal end; the open end leads down. (An
        // elevated station's exit climbs instead: the station's own boxes, crate::subway.)
        for (i, e) in m.entrances.iter().enumerate() {
            if m.up_exits.iter().any(|u| u.i == i) {
                continue;
            }
            let (sn, cs) = e.yaw.sin_cos();
            let ax = [cs, -sn];
            let az = [sn, cs];
            let (hz, hw) = (ENT_OPEN_LEN * 0.5, m.exit_half(i));
            for sx in [-1.0f32, 1.0] {
                let o = sx * (hw + ENT_WALL * 0.5);
                p.obstacle([e.x + ax[0] * o, e.z + ax[1] * o], e.yaw, ENT_WALL * 0.5, hz, ENT_PARAPET);
            }
            let o = hz + ENT_WALL * 0.5;
            p.obstacle([e.x + az[0] * o, e.z + az[1] * o], e.yaw, hw + ENT_WALL, ENT_WALL * 0.5, ENT_PARAPET);
        }
        p.ix = ix;
        p.ents = ents;
        p.shrink();
        p
    }

    fn shrink(&mut self) {
        self.obstacles.shrink_to_fit();
        self.kit_obstacles.shrink_to_fit();
        self.wire_spans.shrink_to_fit();
        self.parked.shrink_to_fit();
        self.crosswalks.shrink_to_fit();
        self.lamps.shrink_to_fit();
        self.tactile.shrink_to_fit();
        self.platforms.shrink_to_fit();
        for v in self.fixed.values_mut() {
            v.shrink_to_fit();
        }
        self.fixed.shrink_to_fit();
        self.listed.shrink_to_fit();
    }

    /// Place prop cell `k` alone: the buildings, roads, trees and stops that reach into it are run
    /// again (each from its own random stream, against the kept index) and only what stands in
    /// the cell is kept; the map-wide clutter of the cell joins it, and the lot is raised onto the
    /// walking surface `g`.
    /// `pad`: a building's pad and how far it stands over the land at a point, on sloping land.
    pub fn cell(&self, m: &MapData, k: Key, g: &dyn Fn(P2) -> f32, pad: &dyn Fn(u32, P2) -> Option<(f32, f32)>) -> PropCell {
        let lo = [k.0 as f32 * CELL, k.1 as f32 * CELL];
        let hi = [lo[0] + CELL, lo[1] + CELL];
        let mut p = Props::empty(Keep::Cell(k));
        let mut ctx = Ctx { m, ix: &self.ix, tmp: Vec::new(), seen: Seen::default() };
        // Building props stand within 2 m of the footprint (the index boxes carry that pad).
        let mut blds = self.ix.bld_grid.ids_in(lo, hi);
        if !self.bare.is_empty() {
            blds.retain(|b| !self.bare.contains(b));
        }
        for &bi in &blds {
            let (np, ni) = (p.cells.get(&k).map_or(0, Vec::len), p.insts.get(&k).map_or(0, Vec::len));
            p.place_buildings(&mut ctx, Some(&[bi]));
            // What is on the roof or up on the wall goes up with the building; what stands at its
            // foot stays on the street, and so does a shop front's shutter box where the building
            // has lower storeys there (web/src/render/terrain.ts wallBase: the same rule).
            let roof = m.buildings[bi as usize].height.max(3.0);
            let on_it = |y: f32, d: f32| y >= roof - 0.01 || (y > 2.5 && (d <= LOWER_STOREY || y >= 4.6));
            for pr in p.cells.get_mut(&k).map_or(&mut [][..], |v| &mut v[np..]) {
                if let Some((h, d)) = pad(bi, [pr.pos[0], pr.pos[2]]) {
                    if on_it(pr.pos[1], d) {
                        pr.pad = h;
                    }
                }
            }
            for it in p.insts.get_mut(&k).map_or(&mut [][..], |v| &mut v[ni..]) {
                if let Some((_, d)) = pad(bi, [it[1], it[3]]) {
                    if on_it(it[2], d) {
                        it[2] += d;
                    }
                }
            }
        }
        // Road props stand within the road's half width + 4 m (the index boxes carry + 6 m).
        let mut roads: Vec<u32> = self.ix.road_grid.ids_in(lo, hi).into_iter().map(|s| self.ix.road_segs[s as usize].road).collect();
        roads.sort_unstable();
        roads.dedup();
        p.place_streets(&mut ctx, Some(&roads));
        let near = |x: f32, z: f32, r: f32| x > lo[0] - r && x < hi[0] + r && z > lo[1] - r && z < hi[1] + r;
        let trees: Vec<u32> = m.trees.iter().enumerate().filter(|(_, t)| near(t.x, t.z, TREE_REACH)).map(|(i, _)| i as u32).collect();
        p.place_trees(&mut ctx, Some(&trees));
        let stops: Vec<u32> = m.stops.iter().enumerate().filter(|(_, s)| near(s.x, s.z, STOP_REACH)).map(|(i, _)| i as u32).collect();
        p.place_stops(&mut ctx, Some(&stops));
        let mut prims = p.cells.remove(&k).unwrap_or_default();
        let mut insts = p.insts.remove(&k).unwrap_or_default();
        self.ents.prims(&mut prims);
        self.ents.insts(&mut insts);
        if let Some(f) = self.fixed.get(&k) {
            insts.extend_from_slice(f);
        }
        lift_prims(&mut prims, g);
        lift_insts(&mut insts, g);
        PropCell { key: k, prims, insts }
    }

    /// A whole-map run's cell `k` (Keep::All), raised onto `g` the way `cell` raises it.
    pub fn whole_cell(&self, k: Key, g: &dyn Fn(P2) -> f32) -> PropCell {
        let mut prims = self.cells.get(&k).cloned().unwrap_or_default();
        let mut insts = self.insts.get(&k).cloned().unwrap_or_default();
        if let Some(f) = self.fixed.get(&k) {
            insts.extend_from_slice(f);
        }
        lift_prims(&mut prims, g);
        lift_insts(&mut insts, g);
        PropCell { key: k, prims, insts }
    }

    fn global(&self) -> bool {
        !matches!(self.keep, Keep::Cell(_))
    }

    /// The downtown cells the placement dresses as the city centre (the renderer paves them).
    pub fn downtown(&self) -> &Downtown {
        &self.ix.downtown
    }

    /// The avenue styles (crate::streets) the placement and the renderer's pavements follow.
    pub fn streets(&self) -> &crate::streets::StreetStyles {
        &self.ix.streets
    }

    /// How far a thing `r` wide at (x, z, y) comes down where the top storeys of the building being
    /// dressed are set back (crate::massing): it stands on the terrace.
    fn lower(&self, p: [f32; 3], r: f32) -> f32 {
        let Some((b, mass, roof)) = &self.low else { return 0.0 };
        if p[1] < roof - 0.01 {
            return 0.0;
        }
        roof - [[0.0, 0.0], [r, r], [-r, r], [r, -r], [-r, -r]].iter().map(|o| mass.top_at(b, [p[0] + o[0], p[2] + o[1]], *roof)).fold(*roof, f32::min)
    }

    fn add(&mut self, mut pr: Prim) {
        pr.pos[1] -= self.lower(pr.pos, 0.35 * pr.size[0].max(pr.size[2]));
        let key = key_of(pr.pos[0], pr.pos[2]);
        match self.keep {
            Keep::Global => {
                self.listed.insert(key);
            }
            Keep::Cell(c) if c != key => {}
            _ => self.cells.entry(key).or_default().push(pr),
        }
    }

    fn inst(&mut self, model: u8, mut pos: [f32; 3], yaw: f32, scale: [f32; 3]) {
        pos[1] -= self.lower(pos, if model == K_TOWER || model == K_ROOFROOM { 0.4 * scale[0].max(scale[2]) } else { 0.6 });
        let key = key_of(pos[0], pos[2]);
        match self.keep {
            Keep::Global => {
                self.listed.insert(key);
            }
            Keep::Cell(c) if c != key => {}
            _ => self.insts.entry(key).or_default().push([model as f32, pos[0], pos[1], pos[2], yaw, scale[0], scale[1], scale[2]]),
        }
    }

    /// An instance decided by the map-wide run (see `fixed`).
    fn fixed_inst(&mut self, model: u8, pos: [f32; 3], yaw: f32, scale: [f32; 3]) {
        let key = key_of(pos[0], pos[2]);
        self.listed.insert(key);
        self.fixed.entry(key).or_default().push([model as f32, pos[0], pos[1], pos[2], yaw, scale[0], scale[1], scale[2]]);
    }

    /// Box footprint centred on c, rotated by yaw (local x = width, z = depth).
    fn obstacle(&mut self, c: P2, yaw: f32, hx: f32, hz: f32, height: f32) {
        if !self.global() {
            return;
        }
        let (sn, cs) = yaw.sin_cos();
        let ax = [cs, -sn];
        let az = [sn, cs];
        let corner = |i: f32, j: f32| [c[0] + ax[0] * hx * i + az[0] * hz * j, c[1] + ax[1] * hx * i + az[1] * hz * j];
        self.obstacles.push(([corner(-1.0, -1.0), corner(1.0, -1.0), corner(1.0, 1.0), corner(-1.0, 1.0)], height));
    }

    /// Approximate bytes held by the map-wide lists and the index.
    pub fn bytes(&self) -> usize {
        let fixed: usize = self.fixed.values().map(|v| v.capacity() * 32 + 32).sum();
        self.ix.bytes()
            + fixed
            + self.listed.capacity() * 9
            + self.obstacles.capacity() * 36
            + self.kit_obstacles.capacity() * 40
            + (self.wire_spans.capacity() + self.parked.capacity() + self.crosswalks.capacity() + self.lamps.capacity() + self.tactile.capacity()) * 4
    }
    fn bx(&mut self, pos: [f32; 3], yaw: f32, size: [f32; 3], color: [u8; 4]) {
        self.add(Prim { shape: SHAPE_BOX, segs: 0, color, pos, yaw, pitch: 0.0, size, pad: NO_PAD });
    }
    fn cyl(&mut self, pos: [f32; 3], r: f32, h: f32, segs: u8, color: [u8; 4]) {
        self.add(Prim { shape: SHAPE_CYL, segs, color, pos, yaw: 0.0, pitch: 0.0, size: [r * 2.0, h, r * 2.0], pad: NO_PAD });
    }
    fn ico(&mut self, pos: [f32; 3], yaw: f32, size: [f32; 3], color: [u8; 4]) {
        self.add(Prim { shape: SHAPE_ICO, segs: 0, color, pos, yaw, pitch: 0.0, size, pad: NO_PAD });
    }

    /// Wall and roof props of the buildings (all, or the listed ones in index order).
    fn place_buildings(&mut self, ctx: &mut Ctx, only: Option<&[u32]>) {
        let m = ctx.m;
        for bi in pick(only, m.buildings.len()) {
            let bi = bi as usize;
            let b = &m.buildings[bi];
            let n = b.pts.len();
            if n < 3 {
                continue;
            }
            let mut rng = Rng::new(b.seed as u32 * 7919 + bi as u32);
            let h = b.height.max(3.0);
            let steps = crate::massing::steps(b);
            self.low = (!steps.is_empty()).then(|| (b.clone(), crate::massing::Mass { zones: Vec::new(), steps, heads: Vec::new() }, h));
            let flat = crate::mesh::roof_style(b) != crate::mesh::roof::GABLE;
            let lv = b.levels.max(1) as usize;
            let area = signed_area(&b.pts).abs();
            // (an apartment block has no shop fronts: crate::complex::strip_shops; the draw stays)
            let shopish = (!kind::housing(b.kind) || rng.f() < 0.45) && b.kind != kind::APARTMENT;
            let villa = (b.kind == kind::RESIDENTIAL || b.kind == kind::OTHER) && (3..=6).contains(&lv) && area < 500.0;
            let c = centroid(&b.pts);
            let mut ac_left = if kind::housing(b.kind) { 7 } else { 5 };
            let mut best_edge: Option<(f32, usize, bool)> = None;
            for e in 0..n {
                let a = b.pts[e];
                let cc = b.pts[(e + 1) % n];
                let d = [cc[0] - a[0], cc[1] - a[1]];
                let len = (d[0] * d[0] + d[1] * d[1]).sqrt();
                if len < 2.0 {
                    continue;
                }
                let dir = [d[0] / len, d[1] / len];
                let nrm = [dir[1], -dir[0]];
                let yaw = yaw_of(nrm);
                let mid = [a[0] + d[0] * 0.5, a[1] + d[1] * 0.5];
                let street = ctx.road_near([mid[0] + nrm[0] * 3.0, mid[1] + nrm[1] * 3.0], 4.0);
                let facing = street.is_some();
                let alley = street.map_or(false, |s| matches!(s.1 & !ONEWAY, road::RESIDENTIAL | road::SERVICE | road::FOOTWAY));
                if best_edge.map_or(true, |be| (facing as u8, len) > (be.2 as u8, be.0)) {
                    best_edge = Some((len, e, facing));
                }
                let at = |u: f32, out: f32| [a[0] + dir[0] * u + nrm[0] * out, a[1] + dir[1] * u + nrm[1] * out];

                // Wall AC units (실외기) hanging under windows (not across the
                // ground-floor sign band of shop fronts).
                let first_floor = if facing && shopish { 2 } else { 1 };
                for f in first_floor..lv.min(9) {
                    if ac_left == 0 || len < 2.6 {
                        break;
                    }
                    if rng.f() < if b.kind == kind::RESIDENTIAL { 0.22 } else { 0.12 } {
                        // (The units themselves are the client's facade kit, lined up with the
                        // painted windows: the draws stay so the props after them do not move.)
                        let _ = (rng.range(0.6, len - 0.6), f, yaw);
                        ac_left -= 1;
                    }
                }

                // Ground floor shopfront kit on street-facing edges.
                if facing && shopish && len > 3.0 {
                    let w = (len - 0.5).min(9.0);
                    let u = len * 0.5;
                    let p = at(u, 0.16);
                    // Roller-shutter housing just under the sign band (awnings are
                    // printed fabric, drawn with the signs).
                    self.bx([p[0], 2.82, p[1]], yaw, [w, 0.24, 0.22], tx(0x8c9095, tl::SHUTBOX));
                    if rng.f() < 0.14 {
                        // Parked scooter along the wall.
                        let ps = at(rng.range(0.8, len - 0.8), 1.25);
                        let sy = yaw_of(dir);
                        let col = rng.pick(&[0xb02a2a, 0xe8e8e8, 0x222222, 0x2d4f8a]);
                        self.bx([ps[0], 0.25, ps[1]], sy, [0.45, 0.45, 1.5], tx(col, tl::PLASTIC));
                        self.bx([ps[0], 0.7, ps[1]], sy, [0.32, 0.12, 0.7], tx(0x1a1a1a, tl::FABRIC));
                        self.bx([ps[0], 0.7, ps[1] ], sy + 0.0, [0.4, 0.55, 0.06], tx(0x2a2a2a, tl::PLASTIC));
                    }
                }
                // Trash bag piles by alley walls.
                if alley && rng.f() < 0.1 {
                    let pt = at(rng.range(0.6, (len - 0.6).max(0.7)), 0.55);
                    for k in 0..3 {
                        let o = [rng.range(-0.4, 0.4), rng.range(-0.25, 0.25)];
                        let col = rng.pick(&[0x1b1b1d, 0x1b1b1d, 0xe5e5e0, 0x3f5f9a, 0x6a8a3a]);
                        let s = rng.range(0.45, 0.7);
                        self.ico([pt[0] + o[0], s * 0.4 + if k == 2 { 0.3 } else { 0.0 }, pt[1] + o[1]], rng.range(0.0, 3.0), [s, s * 0.8, s], tx(col, tl::BAG));
                    }
                }
            }

            // Drain pipes at one or two corners.
            for _ in 0..(1 + (rng.f() < 0.4) as usize) {
                let k = (rng.f() * n as f32) as usize % n;
                let p = b.pts[k];
                let prev = b.pts[(k + n - 1) % n];
                let next = b.pts[(k + 1) % n];
                let o = [(p[0] - prev[0]) + (p[0] - next[0]), (p[1] - prev[1]) + (p[1] - next[1])];
                let l = (o[0] * o[0] + o[1] * o[1]).sqrt().max(1e-4);
                // Drawn by the client's facade kit (선홈통 with their fittings).
                let _ = (o, l, rng.f());
            }

            // Rooftop clutter (옥상): stair tower (계단실/옥탑) by a corner and a
            // water tank on a stand on many mid-rise blocks.
            if flat && b.kind == kind::APARTMENT && h >= 8.0 {
                // An apartment block: a stair-and-lift head (계단실·승강기 기계실) over every core,
                // the cores along the long axis about 14 m apart (two flats a landing), set back
                // towards the north face. The water tank of the old blocks and the crown of the
                // new are the complex's (crate::complex::layout ROOF).
                let (l, w, ax) = crate::complex::obb(&b.pts);
                let cores = ((l / 14.0).round() as usize).clamp(1, 8);
                let nrm = [-ax[1], ax[0]];
                let back = if nrm[1] < 0.0 { 1.0 } else { -1.0 };
                let yaw = yaw_of(nrm);
                let (sz, depth) = ((w * 0.36).clamp(3.2, 5.0), (w * 0.42).clamp(3.6, 6.0));
                for k in 0..cores {
                    let t = (k as f32 + 0.5) / cores as f32 - 0.5;
                    let off = (w * 0.5 - depth * 0.5 - 0.6).max(0.0) * back;
                    let q = [c[0] + ax[0] * t * l + nrm[0] * off, c[1] + ax[1] * t * l + nrm[1] * off];
                    if crate::geom::point_in_polygon(q, &b.pts) {
                        self.inst(K_TOWER, [q[0], h, q[1]], yaw, [sz, 3.1, depth]);
                    }
                }
            } else if flat && h >= 8.0 && area > 45.0 {
                let k0 = (rng.f() * n as f32) as usize % n;
                let v0 = b.pts[k0];
                let dc = [c[0] - v0[0], c[1] - v0[1]];
                let dl = (dc[0] * dc[0] + dc[1] * dc[1]).sqrt().max(1e-3);
                let sz = (area.sqrt() * 0.28).clamp(2.2, 4.2);
                let q = [v0[0] + dc[0] / dl * (sz * 0.85), v0[1] + dc[1] / dl * (sz * 0.85)];
                let e = b.pts[(k0 + 1) % n];
                let ey = yaw_of([e[1] - v0[1], v0[0] - e[0]]);
                if crate::geom::point_in_polygon(q, &b.pts) && rng.f() < 0.7 {
                    let col = rng.pick(&[0, 1, 2, 3, 4]);
                    let th = rng.range(2.5, 2.9);
                    // Drawn by the client's kit (render/kit): size, height + 10 x colour, depth.
                    let depth = sz * rng.range(0.8, 1.1);
                    self.inst(K_TOWER, [q[0], h, q[1]], ey, [sz, th + col as f32 * 10.0, depth]);
                }
                if rng.f() < 0.5 {
                    let q2 = [c[0] + rng.range(-1.5, 1.5), c[1] + rng.range(-1.5, 1.5)];
                    if crate::geom::point_in_polygon(q2, &b.pts) {
                        // Stainless (twice as likely), blue, green, ivory FRP; on a steel stand.
                        let tank = rng.pick(&[0, 0, 1, 2, 3]);
                        let r = rng.range(0.6, 0.85);
                        let th = rng.range(1.4, 1.9);
                        self.inst(K_TANK, [q2[0], h, q2[1]], tank as f32, [r, th, 1.0]);
                    }
                }
            }
            // Outdoor AC units grouped on flat roofs.
            if flat && h >= 6.0 && area > 60.0 && rng.f() < 0.55 {
                let n = 1 + (rng.f() * 3.0) as usize;
                for k in 0..n {
                    let q = [c[0] + rng.range(-2.0, 2.0) + k as f32 * 0.95, c[1] + rng.range(-2.0, 2.0)];
                    if crate::geom::point_in_polygon(q, &b.pts) && !crate::massing::ROOF_PADS.iter().any(|r| (q[0] - r[0]).hypot(q[1] - r[1]) < r[2]) {
                        self.inst(M_AIRCON, [q[0], h, q[1]], rng.range(0.0, 6.28), [1.0, 1.0, 1.0]);
                    }
                }
            }
            // Balconies on villa-type buildings (빌라), longest street-facing edge.
            if villa && rng.f() < 0.5 {
                if let Some((len, e, _)) = best_edge {
                    if len > 4.0 {
                        let a = b.pts[e];
                        let cc = b.pts[(e + 1) % n];
                        let d = [(cc[0] - a[0]) / len, (cc[1] - a[1]) / len];
                        let nrm = [d[1], -d[0]];
                        let yaw = yaw_of(nrm);
                        let w = (len * 0.7).min(7.0);
                        let mid = [a[0] + d[0] * len * 0.5, a[1] + d[1] * len * 0.5];
                        // Balconies are the client's facade kit (on the window bays of the shader).
                        let _ = (rng.pick(&[0, 1, 2]), w, mid, yaw);
                    }
                }
            }

            // Rooftop: water tank, rooftop room (옥탑방), AC clusters.
            let clear = |p: P2| !crate::massing::ROOF_PADS.iter().any(|q| (p[0] - q[0]).hypot(p[1] - q[1]) < q[2]);
            let inside = |p: P2| point_in_polygon(p, &b.pts) && clear(p);
            if flat && lv <= 8 && rng.f() < 0.55 && b.kind != kind::APARTMENT {
                let p = [c[0] + rng.range(-2.0, 2.0), c[1] + rng.range(-2.0, 2.0)];
                if inside(p) {
                    // Round plastic tanks straight on the slab: yellow (most), blue, grey, sky blue.
                    let col = rng.pick(&[4, 4, 4, 5, 6, 6, 5]);
                    let r = rng.range(0.55, 0.8);
                    self.inst(K_TANK, [p[0], h, p[1]], col as f32, [r, 1.35, 0.0]);
                }
            }
            if flat && b.kind != kind::COMMERCIAL && b.kind != kind::APARTMENT && (3..=7).contains(&lv) && area > 90.0 && rng.f() < 0.4 {
                if let Some((len, e, _)) = best_edge {
                    let a = b.pts[e];
                    let cc = b.pts[(e + 1) % n];
                    let d = [(cc[0] - a[0]) / len.max(0.01), (cc[1] - a[1]) / len.max(0.01)];
                    let yaw = yaw_of(d);
                    let (sx, sz) = (3.4, 3.0);
                    let p = [c[0] + rng.range(-1.0, 1.0), c[1] + rng.range(-1.0, 1.0)];
                    let corners = [[-1.0, -1.0], [1.0, -1.0], [1.0, 1.0], [-1.0, 1.0]];
                    let ok = corners.iter().all(|k| {
                        let lx = k[0] * sx * 0.5;
                        let lz = k[1] * sz * 0.5;
                        let w = [p[0] + lx * yaw.cos() + lz * yaw.sin(), p[1] - lx * yaw.sin() + lz * yaw.cos()];
                        inside(w)
                    });
                    if ok {
                        // 옥탑방 (a room built on the slab): width, colour, depth.
                        let col = rng.pick(&[0, 1, 2, 3, 4]);
                        self.inst(K_ROOFROOM, [p[0], h, p[1]], yaw, [sx, col as f32, sz]);
                    }
                }
            }
            if (b.kind == kind::COMMERCIAL || b.kind == kind::OTHER || b.kind >= kind::OFFICE) && area > 220.0 {
                let k = 2 + (rng.f() * 4.0) as usize;
                for _ in 0..k {
                    let p = [c[0] + rng.range(-5.0, 5.0), c[1] + rng.range(-5.0, 5.0)];
                    if inside(p) {
                        self.bx([p[0], h, p[1]], rng.range(0.0, 1.0), [1.0, 0.9, 0.7], tx(0xc9c7bf, tl::LOUVRE));
                    }
                }
            }
            // What the aerial photographs show on the slabs besides tanks and stair heads.
            let span = (area.sqrt() * 0.32).clamp(1.5, 9.0);
            let ryaw = best_edge.map_or(0.0, |(len, e, _)| {
                let a = b.pts[e];
                let cc = b.pts[(e + 1) % n];
                yaw_of([(cc[0] - a[0]) / len.max(0.01), (cc[1] - a[1]) / len.max(0.01)])
            });
            let fits = |p: P2, r: f32| inside([p[0] + r, p[1]]) && inside([p[0] - r, p[1]]) && inside([p[0], p[1] + r]) && inside([p[0], p[1] - r]);
            if flat && h > 5.0 {
                // Plant boxes and tubs along one side: lettuce, peppers, a persimmon in a tub.
                if b.kind == kind::RESIDENTIAL && rng.f() < 0.4 {
                    let k = 2 + (rng.f() * 5.0) as usize;
                    let o = [c[0] + rng.range(-span, span) * 0.6, c[1] + rng.range(-span, span) * 0.6];
                    let (sn, cs) = ryaw.sin_cos();
                    for i in 0..k {
                        let t = i as f32 * 0.95;
                        let p = [o[0] + cs * t, o[1] - sn * t];
                        if !fits(p, 0.6) {
                            continue;
                        }
                        let tub = rng.pick(&[0x7a4a32, 0x8a5a3c, 0x9a3b2a, 0x5a5d60, 0x2d4f8a]);
                        self.bx([p[0], h + 0.17, p[1]], ryaw, [0.85, 0.34, 0.42], tx(tub, tl::PLASTIC));
                        let leaf = rng.pick(&[0x3f6f34, 0x4f8038, 0x2f5a2c, 0x6a8f3a]);
                        let s = rng.range(0.35, 0.75);
                        self.ico([p[0], h + 0.34 + s * 0.32, p[1]], rng.range(0.0, 3.0), [0.8, s, 0.45], rgb(leaf));
                    }
                }
                // A low platform to sit out on (평상), sometimes under a parasol.
                if b.kind == kind::RESIDENTIAL && rng.f() < 0.14 {
                    let p = [c[0] + rng.range(-span, span) * 0.5, c[1] + rng.range(-span, span) * 0.5];
                    if fits(p, 1.2) {
                        self.bx([p[0], h + 0.2, p[1]], ryaw, [1.9, 0.08, 1.4], tx(0x9a7b52, tl::WOOD));
                        self.bx([p[0], h + 0.08, p[1]], ryaw, [1.7, 0.16, 1.2], tx(0x5a4632, tl::WOOD));
                        if rng.f() < 0.4 {
                            self.cyl([p[0], h + 0.2, p[1]], 0.025, 2.0, 5, tx(0xd8d8d4, tl::STEEL));
                            self.cyl([p[0], h + 2.1, p[1]], 1.1, 0.12, 8, tx(rng.pick(&[0x2f5fb8, 0xb8452f, 0xe9e4d6, 0x3a7a4a]), tl::TARP));
                        }
                    }
                }
                // A washing line between two posts.
                if b.kind == kind::RESIDENTIAL && rng.f() < 0.22 {
                    let p = [c[0] + rng.range(-span, span) * 0.5, c[1] + rng.range(-span, span) * 0.5];
                    let (sn, cs) = ryaw.sin_cos();
                    let w = rng.range(2.2, 3.6);
                    let (a, e) = ([p[0] - cs * w * 0.5, p[1] + sn * w * 0.5], [p[0] + cs * w * 0.5, p[1] - sn * w * 0.5]);
                    if fits(a, 0.3) && fits(e, 0.3) {
                        self.cyl([a[0], h, a[1]], 0.025, 1.9, 5, tx(0x8a8d90, tl::STEEL));
                        self.cyl([e[0], h, e[1]], 0.025, 1.9, 5, tx(0x8a8d90, tl::STEEL));
                        self.bx([p[0], h + 1.85, p[1]], ryaw, [w, 0.02, 0.02], rgb(0xdcdcd8));
                        let cnt = 2 + (rng.f() * 4.0) as usize;
                        for i in 0..cnt {
                            let t = (i as f32 + 0.5) / cnt as f32 - 0.5;
                            let q = [p[0] + cs * w * t * 0.85, p[1] - sn * w * t * 0.85];
                            let col = rng.pick(&[0xf0efea, 0xe8e2d2, 0x7f9fc0, 0xc9a2a8, 0x4a4f58, 0xd8c890]);
                            let hh = rng.range(0.5, 1.1);
                            self.bx([q[0], h + 1.84 - hh * 0.5, q[1]], ryaw, [rng.range(0.35, 0.6), hh, 0.02], tx(col, tl::CLOTH));
                        }
                    }
                }
                // Something kept under a blue tarpaulin; stacked plastic chairs; a ladder left out.
                if rng.f() < 0.18 {
                    let p = [c[0] + rng.range(-span, span) * 0.7, c[1] + rng.range(-span, span) * 0.7];
                    if fits(p, 1.0) {
                        self.bx([p[0], h + 0.3, p[1]], rng.range(0.0, 3.0), [rng.range(1.2, 2.2), 0.6, rng.range(0.9, 1.4)], tx(rng.pick(&[0x2a56a8, 0x2a56a8, 0x3a6a3a, 0x8a8d90]), tl::TARP));
                    }
                }
                // Solar panels in rows on a frame, facing the same way.
                if area > 70.0 && rng.f() < if b.kind == kind::PUBLIC { 0.45 } else { 0.1 } {
                    let rows = 1 + (rng.f() * 3.0) as usize;
                    let o = [c[0] + rng.range(-span, span) * 0.4, c[1] + rng.range(-span, span) * 0.4];
                    let w = (span * 0.9).clamp(2.0, 6.0);
                    for r in 0..rows {
                        let p = [o[0], o[1] + r as f32 * 1.5];
                        if fits(p, w * 0.5) {
                            self.add(Prim { shape: SHAPE_BOX, segs: 0, color: tx(0x1c2a44, tl::SOLAR), pos: [p[0], h + 0.75, p[1]], yaw: 0.0, pitch: 0.45, size: [w, 0.05, 1.05], pad: NO_PAD });
                            self.bx([p[0], h + 0.35, p[1] + 0.3], 0.0, [w, 0.7, 0.04], tx(0x9a9da0, tl::STEEL));
                        }
                    }
                }
            }
            // Plant on the big slabs: cooling towers, air handlers with their duct runs.
            if flat && (b.kind == kind::COMMERCIAL || b.kind == kind::OTHER || b.kind == kind::PUBLIC || b.kind == kind::OFFICE) && area > 350.0 && h >= 18.0 {
                let k = 1 + (rng.f() * 3.0) as usize;
                let o = [c[0] + rng.range(-span, span) * 0.5, c[1] + rng.range(-span, span) * 0.5];
                let (sn, cs) = ryaw.sin_cos();
                for i in 0..k {
                    let t = i as f32 * 3.0;
                    let p = [o[0] + cs * t, o[1] - sn * t];
                    if !fits(p, 1.6) {
                        continue;
                    }
                    self.bx([p[0], h + 0.2, p[1]], ryaw, [2.6, 0.4, 2.6], tx(0x6b6e70, tl::PAINT));
                    self.cyl([p[0], h + 0.4, p[1]], 1.15, 2.1, 12, tx(rng.pick(&[0xcfd2d0, 0xbfc4c2, 0xd8d2bf]), tl::FRP));
                    self.cyl([p[0], h + 2.5, p[1]], 0.8, 0.35, 12, tx(0x55585a, tl::LOUVRE));
                }
                let q = [o[0] - sn * 4.5, o[1] - cs * 4.5];
                if fits(q, 2.6) {
                    self.bx([q[0], h + 0.9, q[1]], ryaw, [4.6, 1.8, 2.2], tx(0xb9bcba, tl::LOUVRE));
                    self.bx([q[0], h + 1.95, q[1]], ryaw, [4.8, 0.1, 2.4], tx(0x8a8d8c, tl::STEEL));
                    self.bx([q[0] + cs * 4.0, h + 0.55, q[1] - sn * 4.0], ryaw, [3.6, 0.5, 0.6], tx(0xa9acaa, tl::STEEL));
                }
            }
        }
        self.low = None;
    }

    /// Street props: junction signals and crossings (map-wide runs only; they put nothing in the
    /// cells), then each road's furniture (all roads, or the listed ones in index order).
    fn place_streets(&mut self, ctx: &mut Ctx, only: Option<&[u32]>) {
        if self.global() {
            self.place_junctions(ctx);
        }
        let m = ctx.m;
        for ri in pick(only, m.roads.len()) {
            self.place_road(ctx, ri as usize);
        }
    }

    /// Signalised junctions (sites, points, heads, stop lines, the poles' footprints) and the
    /// crossings.
    fn place_junctions(&mut self, ctx: &mut Ctx) {
        let m = ctx.m;
        let (verts, jlist) = junctions(m);
        // Signalised junctions: an OSM signal node within 30 m and a main road
        // through it. Points of one crossing (dual carriageways give several)
        // are grouped into a site that runs one signal cycle.
        let signal_nodes: Vec<P2> = m
            .nodes
            .iter()
            .filter(|n| n.kind == crate::data::node::SIGNALS || n.kind == crate::data::node::CROSSING_SIGNALS)
            .map(|n| [n.x, n.z])
            .collect();
        let main_arm = |roads: &[usize]| roads.iter().any(|&r| matches!(m.roads[r].kind & !ONEWAY, road::PRIMARY | road::SECONDARY | road::TERTIARY));
        // Arms of main roads at a vertex. Three make a junction; two are one street running past an
        // alley's mouth, however many ways the map cuts it into there.
        let main_arms = |list: &[(usize, usize)]| {
            let main = |&&(r, _): &&(usize, usize)| matches!(m.roads[r].kind & !ONEWAY, road::PRIMARY | road::SECONDARY | road::TERTIARY);
            list.iter().filter(main).map(|&(r, v)| if v == 0 || v + 1 == m.roads[r].pts.len() { 1 } else { 2 }).sum::<usize>()
        };
        let fork: Vec<bool> = jlist.iter().map(|j| main_arms(&j.1) >= 3).collect();
        let signal_grid = PtGrid::new(32.0, &signal_nodes);
        let signalised: Vec<bool> = jlist
            .iter()
            .zip(&fork)
            .map(|((jp, _, roads), &fork)| {
                // Signals stand where main roads meet, or right on a signal node: a lane that
                // merely joins an avenue near a signalled junction has none of its own.
                let near = |r: f32| signal_grid.any_within(*jp, r);
                main_arm(roads) && ((fork && near(24.0)) || near(8.0))
            })
            .collect();
        // Marked crossings from the map (signalled or zebra): where people actually cross.
        let crossing_nodes: Vec<P2> = m.nodes.iter().filter(|n| n.kind != 0).map(|n| [n.x, n.z]).collect();
        let crossing_grid = PtGrid::new(32.0, &crossing_nodes);
        let mut site_of: Vec<i32> = vec![-1; jlist.len()];
        let mut sites: Vec<(P2, usize, f32, f32)> = Vec::new(); // centre sum, count, axis, axis width
        for i in 0..jlist.len() {
            if !signalised[i] || site_of[i] >= 0 {
                continue;
            }
            let id = sites.len() as i32;
            let mut stack = vec![i];
            site_of[i] = id;
            let mut sum = [0.0f32; 2];
            let mut cnt = 0;
            while let Some(k) = stack.pop() {
                sum = [sum[0] + jlist[k].0[0], sum[1] + jlist[k].0[1]];
                cnt += 1;
                for j in 0..jlist.len() {
                    if signalised[j] && site_of[j] < 0 && crate::geom::dist2(jlist[j].0, jlist[k].0) < 38.0 * 38.0 {
                        site_of[j] = id;
                        stack.push(j);
                    }
                }
            }
            sites.push((sum, cnt, 0.0, -1.0));
        }
        // Site axis = direction of its widest road (group 0 runs along it).
        for (i, (jp, list, _)) in jlist.iter().enumerate() {
            if site_of[i] < 0 {
                continue;
            }
            for &(ri, vi) in list {
                let r = &m.roads[ri];
                let nb = if vi + 1 < r.pts.len() { vi + 1 } else { vi.wrapping_sub(1) };
                if nb >= r.pts.len() {
                    continue;
                }
                let st = &mut sites[site_of[i] as usize];
                if r.width > st.3 {
                    let d = [r.pts[nb][0] - jp[0], r.pts[nb][1] - jp[1]];
                    st.2 = d[0].atan2(d[1]);
                    st.3 = r.width;
                }
            }
        }
        for (k, st) in sites.iter().enumerate() {
            let c = [st.0[0] / st.1 as f32, st.0[1] / st.1 as f32];
            self.signal_sites.extend_from_slice(&[c[0], c[1], st.2, k as f32]);
        }
        let group_of = |site: usize, d: P2| -> f32 {
            let a = d[0].atan2(d[1]);
            let diff = (a - sites[site].2).rem_euclid(std::f32::consts::PI);
            if diff < std::f32::consts::FRAC_PI_4 || diff > 3.0 * std::f32::consts::FRAC_PI_4 { 0.0 } else { 1.0 }
        };
        let mut cw_cells: HashMap<(i32, i32), Vec<usize>> = HashMap::new();
        // road and outward direction of each crossing placed
        let mut cw_road: Vec<(usize, P2)> = Vec::new();
        let vkey = |p: P2| ((p[0] * 2.0).round() as i32, (p[1] * 2.0).round() as i32);
        let site_at: FastMap<(i32, i32), i32> = jlist.iter().zip(&site_of).map(|((p, ..), &s)| (vkey(*p), s)).collect();
        // the signalled junctions first: a signal on the street beside one is that junction's own;
        // then the signalled crossings between junctions, and the crossings without signals last
        let mut order: Vec<usize> = (0..jlist.len()).collect();
        order.sort_by_key(|&i| (site_of[i] < 0, !fork[i]));
        for i in order {
            let (jp, list, roads) = &jlist[i];
            let jp = *jp;
            let max_half = roads.iter().map(|&r| m.roads[r].width * 0.5).fold(0.0, f32::max);
            let site = site_of[i];
            // (crossings placed so far within `r` of p)
            let placed = |cw: &[f32], cells: &HashMap<(i32, i32), Vec<usize>>, p: P2, r: f32| -> Vec<usize> {
                let n = (r / 16.0).ceil() as i32;
                let c = ((p[0] / 16.0).floor() as i32, (p[1] / 16.0).floor() as i32);
                (-n..=n).flat_map(|dz| (-n..=n).map(move |dx| (c.0 + dx, c.1 + dz))).filter_map(|k| cells.get(&k)).flatten().copied().filter(|&at| crate::geom::dist2([cw[at], cw[at + 1]], p) < r * r).collect()
            };
            if !fork[i] && site >= 0 && !placed(&self.crosswalks, &cw_cells, jp, 32.0).is_empty() {
                continue;
            }
            if site >= 0 {
                self.signal_points.extend_from_slice(&[jp[0], jp[1], max_half, site as f32]);
            }
            // a signal or a crossing between junctions: one band, not one each side
            let mut one_done = false;
            for &(ri0, vi) in list {
                if !matches!(m.roads[ri0].kind & !ONEWAY, road::PRIMARY | road::SECONDARY | road::TERTIARY | road::LINK) {
                    continue;
                }
                for out in [false, true] {
                    // Along the arm to where the crossing fits: over the vertices where only
                    // alleys join and on to the next way of the street, but not past the next
                    // junction (then this is a stub inside one crossing, or too short for one).
                    let mut path: Vec<(P2, P2, usize, bool)> = Vec::new();
                    let (mut r, mut k, mut fwd, mut arc) = (ri0, vi, out, 0.0f32);
                    let mut inside = false;
                    let reach = max_half + 2.5 + 26.0;
                    while arc < reach.max(42.0) {
                        let pts = &m.roads[r].pts;
                        let n = if fwd { k + 1 } else { k.wrapping_sub(1) };
                        if n >= pts.len() {
                            break;
                        }
                        path.push((pts[k], pts[n], r, fwd));
                        arc += crate::geom::dist2(pts[k], pts[n]).sqrt();
                        k = n;
                        let here = verts.get(&vkey(pts[n])).map_or(&[][..], |l| l.as_slice());
                        if here.len() > 1 && main_arms(here) >= 3 {
                            inside = site >= 0 && site_at.get(&vkey(pts[n])) == Some(&site) && arc < 40.0;
                            break;
                        }
                        if (fwd && n + 1 == pts.len()) || (!fwd && n == 0) {
                            let d = crate::geom::dist2(path[path.len() - 1].0, pts[n]).sqrt().max(1e-3);
                            let (a, b) = (path[path.len() - 1].0, pts[n]);
                            let t = [(b[0] - a[0]) / d, (b[1] - a[1]) / d];
                            let next = here.iter().find_map(|&(o, v)| {
                                let (q, me) = (&m.roads[o], &m.roads[r]);
                                let of = v == 0;
                                if o == r || q.pts.len() < 2 || !(of || v + 1 == q.pts.len()) || !matches!(q.kind & !ONEWAY, road::PRIMARY | road::SECONDARY | road::TERTIARY | road::LINK) || (q.kind ^ me.kind) & ONEWAY != 0 || (q.kind & ONEWAY != 0 && of != fwd) {
                                    return None;
                                }
                                let e = q.pts[if of { 1 } else { v - 1 }];
                                let l = crate::geom::dist2(e, b).sqrt().max(1e-3);
                                (((e[0] - b[0]) * t[0] + (e[1] - b[1]) * t[1]) / l > 0.7).then_some((o, v, of))
                            });
                            let Some((o, v, of)) = next else { break };
                            (r, k, fwd) = (o, v, of);
                        }
                    }
                    if inside {
                        continue;
                    }
                    // the first place along it, behind the corner, whose band is clear of the lanes
                    // of every other street (a skewed corner lies further out)
                    let mut found = None;
                    let mut s = max_half + 4.5;
                    while s < (max_half + 4.5 + 16.0).min(arc - 2.0) {
                        let mut rest = s;
                        let Some(&(a, b, r, fwd)) = path.iter().find(|e| {
                            let l = crate::geom::dist2(e.0, e.1).sqrt();
                            if rest <= l {
                                return true;
                            }
                            rest -= l;
                            false
                        }) else {
                            break;
                        };
                        let l = crate::geom::dist2(a, b).sqrt().max(1e-3);
                        let dir = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
                        let p = [a[0] + dir[0] * rest, a[1] + dir[1] * rest];
                        if m.levels.is_some() && m.road_lift(r, p).abs() > 0.3 {
                            break; // (nobody crosses a ramp or a cutting)
                        }
                        let half = m.roads[r].width * 0.5;
                        let link = m.roads[r].kind & !ONEWAY == road::LINK;
                        let clear = (-4..=4).all(|k| {
                            let o = k as f32 * 0.25 * (half - 0.8);
                            [-1.8f32, 1.8].iter().all(|e| {
                                let q = [p[0] - dir[1] * o + dir[0] * e, p[1] + dir[0] * o + dir[1] * e];
                                !ctx.ix.road_grid.at(q).iter().any(|&id| {
                                    let g = &ctx.ix.road_segs[id as usize];
                                    if g.road as usize == r || !matches!(g.kind & !ONEWAY, road::PRIMARY | road::SECONDARY | road::TERTIARY | road::LINK) {
                                        return false;
                                    }
                                    let gl = crate::geom::dist2(g.a, g.b).sqrt().max(1e-3);
                                    let c = ((g.b[0] - g.a[0]) * dir[0] + (g.b[1] - g.a[1]) * dir[1]) / gl;
                                    let h = g.half - 0.5;
                                    (c.abs() < 0.87 || link || g.kind & !ONEWAY == road::LINK) && h > 0.0 && crate::geom::dist2(closest_on_segment(q, g.a, g.b).0, q) < h * h
                                })
                            })
                        });
                        if clear {
                            found = Some((p, dir, r, fwd));
                            break;
                        }
                        s += 1.0;
                    }
                    let Some((cpos, dir, ri, fwd)) = found else { continue };
                    let r = &m.roads[ri];
                    let base = r.kind & !ONEWAY;
                    let oneway = r.kind & ONEWAY != 0;
                    // A crossing over a main road only where there is one: at signals, at a
                    // crossing marked on the map, or where two main roads meet (local streets).
                    let marked = crossing_grid.any_within(cpos, 13.0);
                    if site < 0 && !marked && !(base == road::TERTIARY && fork[i]) {
                        continue;
                    }
                    // One painted crossing per arm: where two junction points of one crossing
                    // (a slip lane's node a few metres from the main one, the two ends of a short
                    // link) each reach the same arm, the second band would lie across the first
                    // at a slightly different angle. Side-by-side halves of a dual carriageway
                    // stay (they are a width apart sideways).
                    let yaw = yaw_of(dir);
                    let doubled = (!fork[i] && one_done)
                        || placed(&self.crosswalks, &cw_cells, cpos, 48.0).into_iter().any(|at| {
                            let c = &self.crosswalks[at..at + 5];
                            let (sn, cs) = c[2].sin_cos();
                            let (dx, dz) = (cpos[0] - c[0], cpos[1] - c[1]);
                            let along = dx * sn + dz * cs;
                            let side = dx * cs - dz * sn;
                            let turn = (yaw - c[2]).rem_euclid(std::f32::consts::PI);
                            let turn = turn.min(std::f32::consts::PI - turn);
                            let (cr, cd) = cw_road[at / 5];
                            // (one band on a slip; on a carriageway, whatever ways it is cut
                            // into, one for each way out of a junction)
                            let one_street = cr == ri || (turn < 0.35 && side.abs() < (c[3] + r.width) * 0.2);
                            let same = (cr == ri && base == road::LINK) || (one_street && if cd[0] * dir[0] + cd[1] * dir[1] > 0.0 { along.abs() < 28.0 } else { along.abs() < 16.0 });
                            let beside_signal = site < 0 && one_street && along.abs() < 32.0 && self.crosswalk_info[at / 5][0] >= 0;
                            same || beside_signal || (turn < 0.6 && along.abs() < 5.0 && side.abs() < (c[3] + r.width) * 0.3)
                        });
                    if doubled && (one_done || site < 0) && !fork[i] {
                        continue;
                    }
                    if !doubled {
                        one_done = true;
                        cw_cells.entry(((cpos[0] / 16.0).floor() as i32, (cpos[1] / 16.0).floor() as i32)).or_default().push(self.crosswalks.len());
                        cw_road.push((ri, dir));
                        self.crosswalks.extend_from_slice(&[cpos[0], cpos[1], yaw, r.width, 3.6]);
                        self.crosswalk_info.push([site, if site >= 0 { group_of(site as usize, dir) as i32 } else { 0 }, base as i32]);
                    }
                    if site < 0 {
                        continue;
                    }
                    let site = site as usize;
                    let g = group_of(site, dir);
                    // Right-hand side of traffic heading along dir (x right = (-dz, dx)).
                    let right = [-dir[1], dir[0]];
                    let half = r.width * 0.5;
                    // Traffic on this arm: leaving the junction along dir (with the point order
                    // of a one-way) or arriving (against it).
                    let leaving = !oneway || fwd;
                    let arriving = !oneway || !fwd;
                    if leaving && matches!(base, road::PRIMARY | road::SECONDARY | road::TERTIARY) {
                        // Korean practice: the vehicle signal stands beyond the
                        // junction (far side), on a cantilever over the lanes, facing
                        // the traffic that crosses towards it.
                        let mut pole = [cpos[0] + dir[0] * 3.4 + right[0] * (half + 0.9), cpos[1] + dir[1] * 3.4 + right[1] * (half + 0.9)];
                        // At a skewed junction that spot can lie in the lanes of the road met:
                        // the pole goes onto that road's pavement instead.
                        for _ in 0..2 {
                            if let Some((q, _)) = ctx.out_of_carriageway(pole, 0.5) {
                                pole = q;
                            }
                        }
                        // (between a street and a slip road both push it back and forth: past the slip)
                        if ctx.out_of_carriageway(pole, 0.5).is_some() {
                            let at = |k: i32| {
                                let o = half + 0.9 + k as f32;
                                [cpos[0] + dir[0] * 3.4 + right[0] * o, cpos[1] + dir[1] * 3.4 + right[1] * o]
                            };
                            if let Some(q) = (1..=10).map(at).find(|q| ctx.out_of_carriageway(*q, 0.5).is_none()) {
                                pole = q;
                            }
                        }
                        let reach = (if oneway { half } else { half * 0.5 + 1.5 }).clamp(3.0, 7.5);
                        self.signal_heads.extend_from_slice(&[0.0, pole[0], pole[1], yaw_of([-dir[0], -dir[1]]), g, site as f32, reach]);
                        self.obstacle(pole, 0.0, 0.16, 0.16, 6.0);
                    }
                    if !fork[i] && leaving && !doubled {
                        // The one band of a crossing between junctions: the traffic of the other
                        // direction stops on its near side.
                        let (w, lat) = if oneway { (r.width - 0.6, 0.0) } else { (half - 0.4, half * 0.5) };
                        self.stop_lines.extend_from_slice(&[cpos[0] - dir[0] * 3.3 + right[0] * lat, cpos[1] - dir[1] * 3.3 + right[1] * lat, yaw_of([-dir[0], -dir[1]]), w]);
                    }
                    if arriving && !doubled {
                        // Stop line 1.5 m before the crosswalk, across the arriving lanes.
                        let w = if oneway { r.width - 0.6 } else { half - 0.4 };
                        let lat = if oneway { 0.0 } else { -half * 0.5 };
                        let sp = [cpos[0] + dir[0] * 3.3 + right[0] * lat, cpos[1] + dir[1] * 3.3 + right[1] * lat];
                        self.stop_lines.extend_from_slice(&[sp[0], sp[1], yaw_of(dir), w]);
                    }
                    // Pedestrian signals at both ends of the crossing, each facing the far end
                    // (none for a band left out above: the one it would lie on has its own).
                    for sd in [-1.0f32, 1.0].into_iter().filter(|_| !doubled) {
                        let e = [cpos[0] + right[0] * sd * (half + 0.7) + dir[0] * 2.3, cpos[1] + right[1] * sd * (half + 0.7) + dir[1] * 2.3];
                        self.signal_heads.extend_from_slice(&[1.0, e[0], e[1], yaw_of([-right[0] * sd, -right[1] * sd]), g, site as f32, 0.0]);
                    }
                }
            }
        }
        // The crossings the map marks that no corner above came to (over a street cut into two
        // ways at a skewed junction, or between junctions): a band where the map has it.
        let big = |k: u8| matches!(k & !ONEWAY, road::PRIMARY | road::SECONDARY | road::TERTIARY);
        for n in m.nodes.iter().filter(|n| n.kind == crate::data::node::CROSSING_SIGNALS || n.kind == crate::data::node::CROSSING_MARKED) {
            let p = [n.x, n.z];
            let on = |id: &&u32| {
                let g = &ctx.ix.road_segs[**id as usize];
                big(g.kind) && crate::geom::dist2(closest_on_segment(p, g.a, g.b).0, p) < 1.0
            };
            let Some(g) = ctx.ix.road_grid.at(p).iter().find(on).map(|&id| &ctx.ix.road_segs[id as usize]) else { continue };
            let (ri, l) = (g.road as usize, crate::geom::dist2(g.a, g.b).sqrt().max(1e-3));
            let (dir, half) = ([(g.b[0] - g.a[0]) / l, (g.b[1] - g.a[1]) / l], m.roads[ri].width * 0.5);
            if m.levels.is_some() && m.road_lift(ri, p).abs() > 0.3 {
                continue;
            }
            let yaw = yaw_of(dir);
            // (one already on this carriageway near it, or lying across it)
            let taken = (0..self.crosswalks.len() / 5).any(|i| {
                let c = &self.crosswalks[i * 5..i * 5 + 5];
                let (dx, dz) = (p[0] - c[0], p[1] - c[1]);
                if dx * dx + dz * dz > 32.0 * 32.0 {
                    return false;
                }
                let (sn, cs) = c[2].sin_cos();
                let (along, side) = ((dx * sn + dz * cs).abs(), (dx * cs - dz * sn).abs());
                let turn = (yaw - c[2]).rem_euclid(std::f32::consts::PI);
                let turn = turn.min(std::f32::consts::PI - turn);
                let reach = (c[3] + m.roads[ri].width) * 0.5;
                (turn < 0.5 && side < reach * 0.6 && along < 14.0) || (turn >= 0.5 && dx * dx + dz * dz < (reach + 2.0) * (reach + 2.0))
            });
            // (nor in the lanes of another street)
            let crossed = (-4..=4).any(|k| {
                let o = k as f32 * 0.25 * (half - 0.8);
                [-1.8f32, 1.8].iter().any(|e| {
                    let q = [p[0] - dir[1] * o + dir[0] * e, p[1] + dir[0] * o + dir[1] * e];
                    ctx.ix.road_grid.at(q).iter().any(|&id| {
                        let g = &ctx.ix.road_segs[id as usize];
                        let gl = crate::geom::dist2(g.a, g.b).sqrt().max(1e-3);
                        let c = ((g.b[0] - g.a[0]) * dir[0] + (g.b[1] - g.a[1]) * dir[1]) / gl;
                        let h = g.half - 0.5;
                        g.road as usize != ri && (big(g.kind) || g.kind & !ONEWAY == road::LINK) && c.abs() < 0.87 && h > 0.0 && crate::geom::dist2(closest_on_segment(q, g.a, g.b).0, q) < h * h
                    })
                })
            });
            if taken || crossed {
                continue;
            }
            let site = if n.kind == crate::data::node::CROSSING_SIGNALS {
                (0..sites.len()).map(|k| (crate::geom::dist2([self.signal_sites[k * 4], self.signal_sites[k * 4 + 1]], p), k)).filter(|s| s.0 < 45.0 * 45.0).min_by(|a, b| a.0.total_cmp(&b.0)).map_or(-1, |s| s.1 as i32)
            } else {
                -1
            };
            // stop lines before it, each way traffic comes, where the street has the room for one
            let oneway = m.roads[ri].kind & ONEWAY != 0;
            for sd in [1.0f32, -1.0].into_iter().take(if oneway { 1 } else { 2 }) {
                let (d, lat) = ([dir[0] * sd, dir[1] * sd], if oneway { 0.0 } else { half * 0.5 });
                let at = |back: f32, o: f32| [p[0] - d[0] * back - d[1] * o, p[1] - d[1] * back + d[0] * o];
                let w = if oneway { half * 2.0 - 0.6 } else { half - 0.4 };
                let q = at(3.3, lat);
                let room = [3.3f32, 7.0].iter().all(|&b| {
                    [-0.45f32, 0.0, 0.45].iter().all(|f| {
                        let e = at(b, lat + f * w);
                        !ctx.ix.road_grid.at(e).iter().any(|&id| {
                            let g = &ctx.ix.road_segs[id as usize];
                            let gl = crate::geom::dist2(g.a, g.b).sqrt().max(1e-3);
                            let c = ((g.b[0] - g.a[0]) * dir[0] + (g.b[1] - g.a[1]) * dir[1]) / gl;
                            let h = g.half - 0.5;
                            g.road as usize != ri && (big(g.kind) || g.kind & !ONEWAY == road::LINK) && c.abs() < 0.87 && h > 0.0 && crate::geom::dist2(closest_on_segment(e, g.a, g.b).0, e) < h * h
                        })
                    })
                });
                let near = self.stop_lines.chunks(4).any(|s| crate::geom::dist2([s[0], s[1]], q) < 36.0);
                if room && !near {
                    self.stop_lines.extend_from_slice(&[q[0], q[1], yaw_of([-d[0], -d[1]]), w]);
                }
            }
            let g = if site >= 0 { group_of(site as usize, dir) } else { 0.0 };
            self.crosswalks.extend_from_slice(&[p[0], p[1], yaw, half * 2.0, 3.6]);
            self.crosswalk_info.push([site, g as i32, (m.roads[ri].kind & !ONEWAY) as i32]);
            if site >= 0 {
                let right = [-dir[1], dir[0]];
                for sd in [-1.0f32, 1.0] {
                    let e = [p[0] + right[0] * sd * (half + 0.7) + dir[0] * 2.3, p[1] + right[1] * sd * (half + 0.7) + dir[1] * 2.3];
                    // (none between the two halves of one carriageway)
                    if ctx.out_of_carriageway(e, 0.3).is_some() {
                        continue;
                    }
                    self.signal_heads.extend_from_slice(&[1.0, e[0], e[1], yaw_of([-right[0] * sd, -right[1] * sd]), g, site as f32, 0.0]);
                }
            }
        }
    }

    /// One road's furniture: lamps, cabinets, manholes, poles and wires. All of it
    /// comes from the road's own random stream and the map-wide index, so a cell build that runs
    /// the road again places the same.
    fn place_road(&mut self, ctx: &mut Ctx, ri: usize) {
        let m = ctx.m;
        let ix = ctx.ix;
        let near_junction = |p: P2, r: f32| ix.junctions.any_within(p, r);
        {
            let r = &m.roads[ri];
            let base = r.kind & !ONEWAY;
            let oneway = r.kind & ONEWAY != 0;
            let half = r.width * 0.5;
            let mut rng = Rng::new(road_key(r));
            let major = matches!(base, road::PRIMARY | road::SECONDARY | road::TERTIARY);
            let alley = matches!(base, road::RESIDENTIAL | road::SERVICE);
            // Walk the polyline emitting points every `step` meters.
            let walk = |step: f32, start: f32, f: &mut dyn FnMut(P2, P2)| {
                let mut carry = start;
                for s in r.pts.windows(2) {
                    let d = [s[1][0] - s[0][0], s[1][1] - s[0][1]];
                    let len = (d[0] * d[0] + d[1] * d[1]).sqrt();
                    if len < 1e-3 {
                        continue;
                    }
                    let dir = [d[0] / len, d[1] / len];
                    let mut t = carry;
                    while t < len {
                        f([s[0][0] + dir[0] * t, s[0][1] + dir[1] * t], dir);
                        t += step;
                    }
                    carry = t - len;
                }
            };

            if base == road::BUS && r.pts.len() >= 2 {
                // 종로's median (street photographs 2017-2020): a low black pipe fence down the
                // middle between the two bus lanes, broken at the junctions and the median stops.
                // Drawn once, by the eastbound lane, 0.2 m beyond its left (median) edge.
                let (a, b) = (r.pts[0], r.pts[r.pts.len() - 1]);
                let k = r.pts.len() / 2;
                let mid = [(r.pts[k - 1][0] + r.pts[k][0]) * 0.5, (r.pts[k - 1][1] + r.pts[k][1]) * 0.5];
                if b[0] > a[0] && ix.downtown.at(mid) && ix.streets.at(mid) == crate::streets::style::JONGNO {
                    let mut posts = Vec::new();
                    walk(2.0, 1.0, &mut |p, dir| posts.push((p, dir)));
                    let mut run: Vec<(P2, P2)> = Vec::new();
                    let flush = |me: &mut Props, run: &mut Vec<(P2, P2)>| {
                        if run.len() >= 3 {
                            for w in run.windows(2) {
                                let (p, q) = (w[0].0, w[1].0);
                                let c = [(p[0] + q[0]) * 0.5, (p[1] + q[1]) * 0.5];
                                let len = crate::geom::dist2(p, q).sqrt();
                                let yaw = (q[0] - p[0]).atan2(q[1] - p[1]);
                                for y in [0.42, 0.86] {
                                    me.bx([c[0], y, c[1]], yaw, [0.045, 0.045, len + 0.04], rgb(0x1d1f21));
                                }
                                me.obstacle(c, yaw, 0.05, len * 0.5, 0.9);
                            }
                            for &(p, _) in run.iter() {
                                me.bx([p[0], 0.0, p[1]], 0.0, [0.055, 0.9, 0.055], rgb(0x1d1f21));
                            }
                        }
                        run.clear();
                    };
                    for &(p, dir) in &posts {
                        let left = [dir[1], -dir[0]];
                        let q = [p[0] + left[0] * (half + 0.2), p[1] + left[1] * (half + 0.2)];
                        if near_junction(q, 14.0) || ix.stops.any_within(q, 22.0) {
                            flush(self, &mut run);
                            continue;
                        }
                        run.push((q, dir));
                    }
                    flush(self, &mut run);
                }
            }
            if major {
                let sides: &[f32] = if oneway { &[-1.0] } else { &[1.0, -1.0] };
                // Procedural ginkgo rows only when the map has no surveyed trees.
                let mut trees = Vec::new();
                if m.trees.is_empty() {
                    walk(9.0, 4.0, &mut |p, dir| trees.push((p, dir)));
                }
                for &(p, dir) in &trees {
                    for &sd in sides {
                        let nrm = [dir[1] * sd, -dir[0] * sd];
                        let q = [p[0] + nrm[0] * (half + 1.3), p[1] + nrm[1] * (half + 1.3)];
                        if near_junction(q, half + 6.0) || ctx.in_building(q, 1.2) || ctx.out_of_carriageway(q, 0.4).is_some() {
                            continue;
                        }
                        let mut tr = Rng::new((q[0] * 13.0) as i32 as u32 ^ (q[1] * 7.0) as i32 as u32);
                        // Ginkgo street tree (instanced model, yellow in late November).
                        let sc = tr.range(0.85, 1.15);
                        self.inst(M_TREE, [q[0], 0.1, q[1]], tr.range(0.0, 6.28), [sc, sc * tr.range(0.92, 1.12), sc]);
                        self.obstacle(q, 0.0, 0.14 * sc, 0.14 * sc, 3.0);
                        // Tree guard grate
                        self.bx([q[0], 0.0, q[1]], yaw_of(dir), [1.2, 0.1, 1.2], tx(0x3b3b3b, tl::CASTIRON));
                    }
                }
                // Downtown avenues (see `Downtown`): the survey has gaps where 종로 and 세종대로
                // stand in unbroken rows (photographs of 종로1가 2018, 2020), so the rows are
                // filled in at the survey's own spacing, with the species of the nearest
                // surveyed tree, wherever no surveyed tree stands within 7 m.
                if !m.trees.is_empty() && matches!(base, road::PRIMARY | road::SECONDARY) {
                    let mut spots = Vec::new();
                    walk(DT_TREE_STEP, 4.5, &mut |p, dir| spots.push((p, dir)));
                    for &(p, dir) in &spots {
                        for &sd in sides {
                            let nrm = [dir[1] * sd, -dir[0] * sd];
                            let q = [p[0] + nrm[0] * (half + 1.4), p[1] + nrm[1] * (half + 1.4)];
                            if !ix.downtown.at(q) || ix.trees.any_within(q, 7.0) || ix.stops.any_within(q, 10.0) || near_junction(q, half + 8.0) || ix.mouths.beside(q).is_some() {
                                continue;
                            }
                            if ctx.in_building(q, 1.6) || ctx.out_of_carriageway(q, 0.8).is_some() {
                                continue;
                            }
                            let species = ix.trees.nearest(q, 80.0).map_or(crate::data::species::ZELKOVA, |i| m.trees[i as usize].species);
                            let mut tr = Rng::new((q[0] * 13.0) as i32 as u32 ^ ((q[1] * 7.0) as i32 as u32).rotate_left(16));
                            let sc = tr.range(0.86, 1.14);
                            let (gh, gw) = DT_TREE_GROW;
                            let model = M_TREE + species.min(crate::data::species::COUNT - 1);
                            self.inst(model, [q[0], 0.0, q[1]], tr.range(0.0, 6.28), [sc * gw, sc * tr.range(0.92, 1.1) * gh, sc * gw]);
                            self.obstacle(q, 0.0, 0.14 * sc * gw, 0.14 * sc * gw, 3.0);
                            self.tree_base(ix, q, yaw_of(dir));
                        }
                    }
                }
                // Street lamps.
                let mut lamps = Vec::new();
                walk(30.0, 12.0, &mut |p, dir| lamps.push((p, dir)));
                for &(p, dir) in &lamps {
                    for &sd in sides {
                        let nrm = [dir[1] * sd, -dir[0] * sd];
                        let q = [p[0] + nrm[0] * (half + 0.55), p[1] + nrm[1] * (half + 0.55)];
                        // (nor out in the lanes of a slip road or a street alongside)
                        if ctx.in_building(q, 0.6) || ctx.out_of_carriageway(q, 0.3).is_some() {
                            continue;
                        }
                        let inward = [-nrm[0], -nrm[1]];
                        self.cyl([q[0], 0.0, q[1]], 0.09, 8.2, 6, tx(0x4a4f55, tl::LAMPPOST));
                        // (on a bridge over the river it goes up with the deck, nothing of it below)
                        let up = m.river_deck(q);
                        if up < 1.0 {
                            self.obstacle(q, yaw_of(inward), 0.1, 0.1, 8.0);
                        }
                        self.bx([q[0] + inward[0] * 0.9, 8.05, q[1] + inward[1] * 0.9], yaw_of(inward), [0.08, 0.1, 1.8], tx(0x4a4f55, tl::LAMPPOST));
                        let hp = [q[0] + inward[0] * 1.75, q[1] + inward[1] * 1.75];
                        self.bx([hp[0], 7.9, hp[1]], yaw_of(inward), [0.32, 0.12, 0.62], glow(0xfff1d0));
                        self.lamps.extend_from_slice(&[hp[0], hp[1], 7.9 + if up > 0.3 { up } else { 0.0 }]);
                    }
                }
                // Telecom / power cabinets on the pavement, facing the road.
                let mut cab = Vec::new();
                walk(85.0, 33.0, &mut |p, dir| cab.push((p, dir)));
                for &(p, dir) in &cab {
                    // One-way carriageways only have the right-hand pavement (the other side is the median).
                    let sd = if oneway || rng.f() < 0.5 { -1.0 } else { 1.0 };
                    let nrm = [dir[1] * sd, -dir[0] * sd];
                    let q = [p[0] + nrm[0] * (half + 1.05), p[1] + nrm[1] * (half + 1.05)];
                    if ctx.in_building(q, 0.7) || near_junction(q, half + 5.0) || ctx.out_of_carriageway(q, 0.7).is_some() {
                        continue;
                    }
                    let yaw = yaw_of([-nrm[0], -nrm[1]]);
                    self.inst(M_POWERBOX, [q[0], 0.1, q[1]], yaw, [1.0, 1.0, 1.0]);
                    self.obstacle(q, yaw, 0.48, 0.23, 1.1);
                }
                // Manhole covers along the carriageway.
                let mut mh = Vec::new();
                walk(52.0, 21.0, &mut |p, dir| mh.push((p, dir)));
                for &(p, dir) in &mh {
                    let lat = rng.range(-0.35, 0.35) * half;
                    let q = [p[0] + dir[1] * lat, p[1] - dir[0] * lat];
                    if near_junction(q, half + 3.0) {
                        continue;
                    }
                    self.inst(M_MANHOLE, [q[0], 0.1, q[1]], rng.range(0.0, 6.28), [1.0, 0.15, 1.0]);
                }
            } else if base == road::PEDESTRIAN {
                let mut lamps = Vec::new();
                walk(22.0, 6.0, &mut |p, dir| lamps.push((p, dir)));
                for &(p, dir) in &lamps {
                    let nrm = [dir[1], -dir[0]];
                    let q = [p[0] + nrm[0] * (half - 0.6), p[1] + nrm[1] * (half - 0.6)];
                    if ctx.in_building(q, 0.5) || ctx.out_of_carriageway(q, 0.3).is_some() {
                        continue;
                    }
                    if ix.streets.back_at(q).is_some() {
                        self.back_lamp(q, [-nrm[0], -nrm[1]], ix.streets.back_at(q));
                        continue;
                    }
                    self.cyl([q[0], 0.0, q[1]], 0.07, 4.2, 6, tx(0x2f3438, tl::LAMPPOST));
                    self.obstacle(q, 0.0, 0.08, 0.08, 4.0);
                    self.ico([q[0], 4.4, q[1]], 0.0, [0.5, 0.5, 0.5], glow(0xffe2b0));
                    self.lamps.extend_from_slice(&[q[0], q[1], 4.4]);
                }
            } else if crate::streets::back_street(m, ri).is_some() {
                // The lane of such a street: its lamp posts turn about on the walks either side,
                // manhole covers off its middle. (No draw from the road's random stream: what
                // stands along it stays where it was.)
                let mut at = Vec::new();
                walk(24.0, 12.0, &mut |p, dir| at.push((p, dir)));
                for (k, &(p, dir)) in at.iter().enumerate() {
                    let sd = if k % 2 == 0 { 1.0 } else { -1.0 };
                    for sd in [sd, -sd] {
                        let nrm = [dir[1] * sd, -dir[0] * sd];
                        let q = [p[0] + nrm[0] * (half + 0.75), p[1] + nrm[1] * (half + 0.75)];
                        if !ctx.in_building(q, 0.7) && ctx.out_of_carriageway(q, 0.4).is_none() {
                            self.back_lamp(q, [-nrm[0], -nrm[1]], ix.streets.back_at(q));
                            break;
                        }
                    }
                    if k % 2 == 1 {
                        let lat = half * if k % 4 == 1 { 0.22 } else { -0.3 };
                        let q = [p[0] + dir[1] * lat + dir[0] * 7.0, p[1] - dir[0] * lat + dir[1] * 7.0];
                        if ctx.road_near(q, 0.0).is_some() && !near_junction(q, half + 3.0) {
                            self.inst(M_MANHOLE, [q[0], 0.1, q[1]], k as f32, [1.0, 0.15, 1.0]);
                        }
                    }
                }
            }

            if alley || base == road::TERTIARY {
                // Utility poles on one side with sagging wires (전봇대와 전선).
                let side = if rng.f() < 0.5 { 1.0 } else { -1.0 };
                let mut poles: Vec<(P2, P2)> = Vec::new();
                walk(27.0, 5.0, &mut |p, dir| poles.push((p, dir)));
                let mut placed: Vec<(P2, P2, f32)> = Vec::new();
                let mut bare = 0u32;
                for &(p, dir) in &poles {
                    let mut ok = None;
                    for sd in [side, -side] {
                        let nrm = [dir[1] * sd, -dir[0] * sd];
                        // (beside a ramp or a cutting: behind its wall)
                        let out = half + if m.road_lift(ri, p).abs() > 0.2 { 1.35 } else { 0.35 };
                        let q = [p[0] + nrm[0] * out, p[1] + nrm[1] * out];
                        // Beside its own street, and not out in the lanes of the one it meets.
                        if !ctx.in_building(q, 0.3) && ctx.out_of_carriageway(q, 0.15).is_none() {
                            ok = Some(q);
                            break;
                        }
                    }
                    if let Some(q) = ok {
                        if ix.downtown.at(q) {
                            // Downtown the lines run underground (see `Downtown`): no pole, no
                            // wires. The road's own random stream keeps its place (the cabinet
                            // and equipment draws below), so its parked cars stay where they were.
                            rng.f();
                            rng.f();
                            continue;
                        }
                        if ix.grounds.holds(q) {
                            // Nor on the grounds of a public body, a campus, a palace, a park, or
                            // on a square: a lamp post stands where every other pole would.
                            rng.f();
                            rng.f();
                            bare += 1;
                            if bare % 2 == 1 {
                                self.cyl([q[0], 0.0, q[1]], 0.07, 4.2, 6, tx(0x2f3438, tl::LAMPPOST));
                                self.obstacle(q, 0.0, 0.08, 0.08, 4.0);
                                self.ico([q[0], 4.4, q[1]], 0.0, [0.5, 0.5, 0.5], glow(0xffe2b0));
                                self.lamps.extend_from_slice(&[q[0], q[1], 4.4]);
                            }
                            continue;
                        }
                        // A cabinet at the foot of some poles.
                        if rng.f() < 0.18 {
                            let inward = [p[0] - q[0], p[1] - q[1]];
                            let il = (inward[0] * inward[0] + inward[1] * inward[1]).sqrt().max(1e-3);
                            let inward = [inward[0] / il, inward[1] / il];
                            let cq = [q[0] + dir[0] * 0.9 - inward[0] * 0.1, q[1] + dir[1] * 0.9 - inward[1] * 0.1];
                            if !ctx.in_building(cq, 0.5) && ctx.out_of_carriageway(cq, 0.3).is_none() {
                                let yaw = yaw_of(inward);
                                self.inst(M_POWERBOX, [cq[0], 0.0, cq[1]], yaw, [0.8, 0.9, 0.8]);
                                self.obstacle(cq, yaw, 0.38, 0.19, 1.0);
                            }
                        }
                        // The pole itself (cross-arm, insulators, transformers, telecom boxes) is the
                        // client's alley kit; what it carries is decided here.
                        let across = [dir[1], -dir[0]];
                        let mut pr = Rng::new((q[0] * 7.0) as i32 as u32 ^ ((q[1] * 11.0) as i32 as u32).rotate_left(13));
                        let mut flags = 0u32;
                        // Equipment pole (기기주) with pole transformers (주상변압기): one, a pair
                        // or a bank of three. About one pole in five: an ESTIMATE (no published
                        // ratio; a 50 kVA transformer serves a few dozen households, spans are
                        // 30-40 m in dense housing). Same draw as before, so nothing else moves.
                        let equip = rng.f() < 0.2;
                        if equip {
                            let r = pr.f();
                            flags |= if r < 0.62 { 1 } else if r < 0.9 { 2 } else { 3 };
                        }
                        let top = if equip { POLE_EQUIP } else { POLE_LINE };
                        if pr.f() < 0.45 {
                            flags |= 4; // telecom terminal box (통신 단자함)
                        }
                        if pr.f() < 0.4 {
                            flags |= 8; // coiled slack cable
                        }
                        if placed.len() % 2 == 0 {
                            flags |= 16;
                        }
                        if (p[0] - q[0]) * across[0] + (p[1] - q[1]) * across[1] > 0.0 {
                            flags |= 32;
                        }
                        self.inst(K_POLE, [q[0], 0.0, q[1]], yaw_of(across), [flags as f32, pr.f(), top]);
                        self.obstacle(q, 0.0, 0.17, 0.17, top);
                        // Security light (보안등) on every other pole: the lamps of the back streets.
                        if placed.len() % 2 == 0 {
                            let iw = [p[0] - q[0], p[1] - q[1]];
                            let il = (iw[0] * iw[0] + iw[1] * iw[1]).sqrt().max(1e-3);
                            let iw = [iw[0] / il, iw[1] / il];
                            self.bx([q[0] + iw[0] * 0.55, 5.55, q[1] + iw[1] * 0.55], yaw_of(iw), [0.06, 0.06, 1.1], tx(0x5b5b58, tl::STEEL));
                            let hp = [q[0] + iw[0] * 1.05, q[1] + iw[1] * 1.05];
                            self.bx([hp[0], 5.45, hp[1]], yaw_of(iw), [0.26, 0.1, 0.46], glow(0xfff4dc));
                            self.lamps.extend_from_slice(&[hp[0], hp[1], 5.4]);
                        }
                        placed.push((q, across, top));
                    }
                }
                // (a span over such grounds, by its middle line and both arms)
                let over = |a: P2, b: P2, aa: P2| {
                    [0.25, 0.5, 0.75].iter().any(|t| [-0.75, 0.0, 0.2, -0.25, 0.75].iter().any(|l| ix.grounds.holds([a[0] + (b[0] - a[0]) * t + aa[0] * l, a[1] + (b[1] - a[1]) * t + aa[1] * l])))
                };
                for w in placed.windows(2) {
                    let (a, aa, ta) = w[0];
                    let (b, _, tb) = w[1];
                    let span = crate::geom::dist2(a, b).sqrt();
                    if span > 45.0 || over(a, b, aa) {
                        continue;
                    }
                    // 22.9 kV conductors on the insulators of each pole's arm (0.25 m under its
                    // top), the neutral and the telecom messengers level along the street.
                    let hv = |t: f32| t - 0.06;
                    for (lat, ha, hb, sag) in [
                        (0.75, hv(ta), hv(tb), 0.45),
                        (-0.75, hv(ta), hv(tb), 0.45),
                        (0.0, LV_LINE_Y, LV_LINE_Y, 0.6),
                        (0.2, TEL_LINE_Y[0], TEL_LINE_Y[0], 0.9),
                        (-0.25, TEL_LINE_Y[1], TEL_LINE_Y[1], 1.1),
                    ] {
                        let pa = [a[0] + aa[0] * lat, ha, a[1] + aa[1] * lat];
                        let pb = [b[0] + aa[0] * lat, hb, b[1] + aa[1] * lat];
                        self.wire(pa, pb, sag + span * 0.008, 8);
                    }
                }
                // Occasional kerbside stops on two-way main streets (taxis, delivery trucks).
                if major && !oneway && half < 9.0 {
                    let mut spots = Vec::new();
                    walk(23.0, 11.0, &mut |p, dir| spots.push((p, dir)));
                    for &(p, dir) in &spots {
                        if rng.f() > 0.16 {
                            continue;
                        }
                        let ty = pick_car(&mut rng, true);
                        let (hw, hl) = CAR_HALF[ty as usize];
                        // Right-hand traffic: park on the right kerb of the travel direction.
                        let sd = if rng.f() < 0.5 { 1.0 } else { -1.0 };
                        let nrm = [dir[1] * -sd, -dir[0] * -sd];
                        let off = half - hw - 0.25;
                        let q = [p[0] + nrm[0] * off, p[1] + nrm[1] * off];
                        // Only clear of the kerb lane the traffic drives (traffic.ts buildLanes:
                        // round(width / 6.6) lanes each way, filling the carriageway). The moving
                        // traffic does not see parked cars, so one standing in its lane was driven
                        // through by them and run into by the player following them; with lanes
                        // drawn over the whole width that leaves none on today's map.
                        let nl = (r.width / 6.6).round().max(1.0);
                        let lane = (nl - 0.5) / nl * half;
                        if m.road_lift(ri, q).abs() > 0.3 || off - hw < lane + 1.3 || near_junction(q, half + 10.0) || ctx.in_building(q, hw + 0.4) {
                            continue;
                        }
                        let fwd = if sd > 0.0 { dir } else { [-dir[0], -dir[1]] };
                        let yaw = yaw_of(fwd);
                        self.parked.extend_from_slice(&[q[0], q[1], yaw, ty as f32, rng.range(0.0, 1000.0).floor()]);
                        self.obstacle(q, yaw, hw, hl, 1.4);
                    }
                }
                // Service drops to nearby buildings.
                for &(q, _, _) in &placed {
                    if rng.f() < 0.55 {
                        if let Some((wp, wn)) = ctx.wall_near(q, 14.0).filter(|(wp, _)| ![1.0, 0.5].iter().any(|t| ix.grounds.holds([q[0] + (wp[0] - q[0]) * t, q[1] + (wp[1] - q[1]) * t]))) {
                            let pa = [q[0], LV_LINE_Y, q[1]];
                            let pb = [wp[0] + wn[0] * 0.05, 6.2, wp[1] + wn[1] * 0.05];
                            self.wire(pa, pb, 0.5, 6);
                        }
                    }
                }
            }
        }
    }

    /// Cars parked along the alleys (one or both kerbs), a few under covers. Whether a car stands
    /// at a spot, and which, is drawn from the spot's own place; the spots are then filled in the
    /// order of their lots, and one where the car would leave less than PASS_LANE to drive past
    /// it, with what stands there already, stays empty (or the car moves up to the wall).
    /// Runs once for the whole map, after everything else solid on the streets but the clutter.
    fn place_parking(&mut self, ctx: &mut Ctx) {
        let m = ctx.m;
        let ix = ctx.ix;
        // Solid footprints by 8 m cell.
        const G: f32 = 8.0;
        let cell = |v: f32| (v / G).floor() as i32;
        let mut solid: crate::geom::FastMap<(i32, i32), Vec<[P2; 4]>> = Default::default();
        let file = |g: &mut crate::geom::FastMap<(i32, i32), Vec<[P2; 4]>>, q: &[P2; 4]| {
            let (lo, hi) = bbox(q);
            for x in cell(lo[0])..=cell(hi[0]) {
                for z in cell(lo[1])..=cell(hi[1]) {
                    g.entry((x, z)).or_default().push(*q);
                }
            }
        };
        self.obstacles.iter().for_each(|(q, _)| file(&mut solid, q));
        // The spots with their lots: (lot, road, place on the line, along, side), and the walls and
        // solid things round each, as a stretch of `round` (looked up here, street by street: in the
        // order of the lots every look would miss the cache).
        let mut spots: Vec<(u32, u32, P2, P2, f32, (u32, u32))> = Vec::new();
        let mut round: Vec<(P2, P2)> = Vec::new();
        let ring = |v: &mut Vec<(P2, P2)>, (lo, hi): (P2, P2), pts: &[P2]| {
            for k in 0..pts.len() {
                let (a, b) = (pts[k], pts[(k + 1) % pts.len()]);
                if a[0].max(b[0]) > lo[0] && a[0].min(b[0]) < hi[0] && a[1].max(b[1]) > lo[1] && a[1].min(b[1]) < hi[1] {
                    v.push((a, b));
                }
            }
        };
        // A spot's car: type, half width and length, distance from the line, centre; what is looked
        // at round it.
        let car_at = |rng: &mut Rng, half: f32, p: P2, dir: P2, sd: f32| {
            let ty = pick_car(rng, false);
            let (hw, hl) = CAR_HALF[ty as usize];
            let off = half - hw - 0.2;
            let reach = hl + half + 4.0;
            (ty, hw, hl, off, [p[0] + dir[1] * sd * off, p[1] - dir[0] * sd * off], ([p[0] - reach, p[1] - reach], [p[0] + reach, p[1] + reach]))
        };
        for (ri, r) in m.roads.iter().enumerate() {
            let half = r.width * 0.5;
            if !matches!(r.kind & !ONEWAY, road::RESIDENTIAL | road::SERVICE) || half <= 2.2 {
                continue;
            }
            // (a paved back street with walkers on it: only where the kerb is straight)
            let bend = if crate::streets::back_street(m, ri).is_some() { 0.12 } else { 0.5 };
            // Both kerbs only on wide ones (one kerb is the rule in Seoul's back streets).
            let both = half > 3.7;
            let main_side = if road_key(r).wrapping_mul(0x9e37_79b1) >> 31 == 0 { 1.0 } else { -1.0 };
            let mut carry = 4.0;
            for s in r.pts.windows(2) {
                let len = crate::geom::dist2(s[0], s[1]).sqrt();
                if len < 1e-3 {
                    continue;
                }
                let dir = [(s[1][0] - s[0][0]) / len, (s[1][1] - s[0][1]) / len];
                let mut t = carry;
                while t < len {
                    let p = [s[0][0] + dir[0] * t, s[0][1] + dir[1] * t];
                    for sd in [main_side, -main_side] {
                        if sd != main_side && !both {
                            continue;
                        }
                        let lot = Rng::new(place_key(p) ^ if sd > 0.0 { 0 } else { 0x5bd1_e995 }).0.wrapping_mul(0x2545_f491);
                        if (lot as f32 / u32::MAX as f32) < if sd == main_side { PARK_MAIN } else { PARK_OTHER } {
                            let (_, _, hl, off0, q0, look) = car_at(&mut Rng::new(lot), half, p, dir, sd);
                            // (nor in the lanes of a main road alongside: the traffic there does not see parked cars)
                            // (nor on a ramp or in a cutting)
                            if m.road_lift(ri, q0).abs() > 0.2 || ix.junctions.any_within(q0, half + 6.5) || ctx.in_lane(q0, hl + 0.2, true) || crate::geom::point_in_polygon(q0, &FORECOURT) {
                                continue;
                            }
                            // Not at a bend of the street: there a car lined up with one leg stands across the
                            // other (its nose and tail must keep to the kerb).
                            let from_line = |t: P2| r.pts.windows(2).map(|s| crate::geom::dist2(t, closest_on_segment(t, s[0], s[1]).0)).fold(f32::MAX, f32::min).sqrt();
                            if [-hl, hl].iter().any(|&a| (from_line([q0[0] + dir[0] * a, q0[1] + dir[1] * a]) - off0).abs() > bend) {
                                continue;
                            }
                            let from = round.len() as u32;
                            ix.bld_grid.near(p, &mut ctx.tmp, &mut ctx.seen);
                            for &i in &ctx.tmp {
                                let b = ix.bld_box[i as usize];
                                if b[2] > look.0[0] && b[0] < look.1[0] && b[3] > look.0[1] && b[1] < look.1[1] {
                                    ring(&mut round, look, &m.buildings[i as usize].pts);
                                }
                            }
                            for x in cell(look.0[0])..=cell(look.1[0]) {
                                for z in cell(look.0[1])..=cell(look.1[1]) {
                                    solid.get(&(x, z)).into_iter().flatten().for_each(|q| ring(&mut round, look, q));
                                }
                            }
                            spots.push((lot, ri as u32, p, dir, sd, (from, round.len() as u32)));
                        }
                    }
                    t += 6.2;
                }
                carry = t - len;
            }
        }
        spots.sort_unstable_by(|a, b| a.0.cmp(&b.0).then(a.2[0].total_cmp(&b.2[0])).then(a.2[1].total_cmp(&b.2[1])));
        let (mut walls, mut edges, mut hit): (Vec<(P2, P2)>, Vec<[f32; 4]>, Vec<(f32, f32)>) = Default::default();
        let mut near: Vec<u32> = Vec::new();
        let mut cars: crate::geom::FastMap<(i32, i32), Vec<[P2; 4]>> = Default::default();
        for (lot, ri, p, dir, sd, (from, to)) in spots {
            let r = &m.roads[ri as usize];
            let half = r.width * 0.5;
            let mut rng = Rng::new(lot);
            let (ty, hw, hl, off0, q0, look) = car_at(&mut rng, half, p, dir, sd);
            let nrm = [dir[1] * sd, -dir[0] * sd];
            // what stands round it, with the cars parked by now
            walls.clear();
            walls.extend_from_slice(&round[from as usize..to as usize]);
            for x in cell(look.0[0])..=cell(look.1[0]) {
                for z in cell(look.0[1])..=cell(look.1[1]) {
                    cars.get(&(x, z)).into_iter().flatten().for_each(|q| ring(&mut walls, look, q));
                }
            }
            let across = [dir[1], -dir[0]];
            let local = |c: P2, u: P2, v: P2, t: P2| [(t[0] - c[0]) * v[0] + (t[1] - c[1]) * v[1], (t[0] - c[0]) * u[0] + (t[1] - c[1]) * u[1]];
            edges.clear();
            edges.extend(walls.iter().map(|w| { let (a, b) = (local(p, dir, across, w.0), local(p, dir, across, w.1)); [a[0], a[1], b[0], b[1]] }));
            // Other streets a car here may reach into, and other legs of this one at a bend.
            near.clear();
            near.extend(ctx.road_cands(q0, 1.0).iter().copied().filter(|&i| {
                let s = ix.road_segs[i as usize];
                let l = crate::geom::dist2(s.a, s.b).sqrt().max(1e-3);
                let turned = (((s.b[0] - s.a[0]) * dir[0] + (s.b[1] - s.a[1]) * dir[1]) / l).abs() < 0.95;
                (s.road != ri || turned) && !matches!(s.kind & !ONEWAY, road::FOOTWAY | road::PEDESTRIAN) && crate::geom::dist2(q0, closest_on_segment(q0, s.a, s.b).0).sqrt() < s.half + hl
            }));
            let walls_n = edges.len();
            for push in [0.0, 0.2, 0.4] {
                let off = off0 + push;
                let q = [p[0] + nrm[0] * off, p[1] + nrm[1] * off];
                if ctx.in_building(q, hw + if push > 0.0 { 0.2 } else { 0.4 }) {
                    break;
                }
                // its own place clear
                edges.truncate(walls_n);
                let (u0, u1) = (off * sd - hw, off * sd + hw);
                let inside = |e: &[f32; 4]| {
                    let (c, h) = ([(u0 + u1) * 0.5, 0.0], [hw + 0.1, hl + 0.25]);
                    crosses([e[0] - c[0], e[1]], [e[2] - c[0], e[3]], h)
                };
                if edges.iter().any(inside) {
                    continue;
                }
                edges.extend_from_slice(&[[u0, -hl, u0, hl], [u1, -hl, u1, hl], [u0, -hl, u1, -hl], [u0, hl, u1, hl]]);
                // one straight lane past it, or a lane a car's length at a time (round a pole here
                // and a wall there)
                let lim = half + 0.2;
                let ends = hl + 1.5;
                let mut lanes = [None; 4];
                if let Some(u) = lane_past(&edges, lim, -ends, ends, &mut hit) {
                    lanes = [Some(u); 4];
                } else {
                    let k = 2.0 * (ends - 1.6) / 3.0;
                    for (i, l) in lanes.iter_mut().enumerate() {
                        let a = -ends + 1.6 + k * i as f32;
                        *l = lane_past(&edges, lim, a - 1.6, a + 1.6, &mut hit);
                    }
                }
                let at = |i: usize, u: f32| { let a = (i as f32 / 1.5 - 1.0) * hl; [p[0] + dir[0] * a + across[0] * u, p[1] + dir[1] * a + across[1] * u] };
                if lanes.iter().enumerate().any(|(i, l)| l.map_or(true, |u| ctx.in_building(at(i, u), 0.0))) || lanes.windows(2).any(|w| (w[0].unwrap() - w[1].unwrap()).abs() > 1.0) {
                    continue;
                }
                let yaw = yaw_of(dir);
                let quad = |hw: f32, hl: f32| [[-1.0f32, -1.0f32], [1.0, -1.0], [1.0, 1.0], [-1.0, 1.0]].map(|[i, j]| [q[0] + across[0] * hw * i + dir[0] * hl * j, q[1] + across[1] * hw * i + dir[1] * hl * j]);
                let car = quad(hw, hl);
                // nor does it close another street it stands at
                let shuts = near.iter().any(|&i| {
                    let s = ix.road_segs[i as usize];
                    let len = crate::geom::dist2(s.a, s.b).sqrt();
                    if len < 0.01 {
                        return false;
                    }
                    let u = [(s.b[0] - s.a[0]) / len, (s.b[1] - s.a[1]) / len];
                    let v = [u[1], -u[0]];
                    let mut e: Vec<[f32; 4]> = Vec::with_capacity(walls.len() + 4);
                    let put = |e: &mut Vec<[f32; 4]>, a: P2, b: P2| { let (a, b) = (local(s.a, u, v, a), local(s.a, u, v, b)); e.push([a[0], a[1], b[0], b[1]]) };
                    walls.iter().for_each(|w| put(&mut e, w.0, w.1));
                    (0..4).for_each(|k| put(&mut e, car[k], car[(k + 1) % 4]));
                    // (where the car itself stands along it, from its first corner to its last)
                    let c = car.map(|p| local(s.a, u, v, p)[1]);
                    let (c0, c1) = (c.iter().copied().fold(f32::MAX, f32::min).max(0.0), c.iter().copied().fold(f32::MIN, f32::max).min(len));
                    let n = ((c1 - c0) / 1.5).ceil().max(1.0) as i32;
                    c1 > c0 && (0..=n).any(|k| { let a = c0 + (c1 - c0) * k as f32 / n as f32; lane_past(&e, s.half.max(1.6), a - 1.2, a + 1.2, &mut hit).is_none() })
                });
                if shuts {
                    continue;
                }
                lanes.iter().enumerate().for_each(|(i, u)| self.kept.push(at(i, u.unwrap())));
                let yaw = yaw + if rng.f() < 0.5 { std::f32::consts::PI } else { 0.0 };
                // (nobody leaves a car under a cover on a paved back street)
                if rng.f() < 0.12 && crate::streets::back_street(m, ri as usize).is_none() {
                    self.fixed_inst(M_COVEREDCAR, [q[0], 0.0, q[1]], yaw, [1.0, 1.0, 1.0]);
                    self.obstacle(q, yaw, 0.86, 2.1, 1.4);
                } else {
                    self.parked.extend_from_slice(&[q[0], q[1], yaw, ty as f32, rng.range(0.0, 1000.0).floor()]);
                    self.obstacle(q, yaw, hw, hl, 1.4);
                }
                file(&mut cars, &car);
                break;
            }
        }
    }

    /// The lamp of a back street with a paving of its own (crate::streets): a pink steel post, two
    /// arms, the longer over the street (photographs of 레드로드 2024-2026; sizes estimated).
    /// 명동's are dark grey with a pair of blue banners on the post (photographs of 2023-2025).
    fn back_lamp(&mut self, q: P2, inward: P2, style: Option<u8>) {
        let myeong = style == Some(crate::streets::style::BACK_MYEONG);
        let paint: u32 = if myeong { 0x3a3c3e } else { 0xc9587c };
        let yaw = yaw_of(inward);
        if myeong {
            // the banners hang along the street, either side of the post
            let along = [inward[1], -inward[0]];
            for s in [-1.0f32, 1.0] {
                let c = [q[0] + along[0] * s * 0.36, q[1] + along[1] * s * 0.36];
                self.bx([c[0], 3.0, c[1]], yaw, [0.5, 1.35, 0.012], rgb(if s > 0.0 { 0x23649c } else { 0x2f86ad }));
                self.bx([c[0], 4.36, c[1]], yaw, [0.62, 0.03, 0.03], tx(paint, tl::LAMPPOST));
                self.bx([c[0], 2.96, c[1]], yaw, [0.62, 0.03, 0.03], tx(paint, tl::LAMPPOST));
                self.bx([c[0], 3.95, c[1]], yaw, [0.3, 0.12, 0.018], rgb(0xe6e4dc));
                self.bx([c[0], 3.28, c[1]], yaw, [0.36, 0.07, 0.018], rgb(0xe6e4dc));
            }
        }
        self.cyl([q[0], 0.0, q[1]], 0.1, 0.9, 8, tx(paint, tl::LAMPPOST));
        self.cyl([q[0], 0.9, q[1]], 0.065, 4.9, 8, tx(paint, tl::LAMPPOST));
        self.obstacle(q, yaw, 0.1, 0.1, 5.5);
        for (dir, len, y) in [(1.0f32, 1.3f32, 5.7f32), (-1.0, 0.6, 4.6)] {
            let at = |d: f32| [q[0] + inward[0] * d * dir, q[1] + inward[1] * d * dir];
            let (a, h) = (at(len * 0.5), at(len + 0.2));
            self.bx([a[0], y, a[1]], yaw, [0.06, 0.07, len], tx(paint, tl::LAMPPOST));
            self.bx([h[0], y - 0.02, h[1]], yaw, [0.24, 0.07, 0.56], tx(paint, tl::LAMPPOST));
            self.bx([h[0], y - 0.05, h[1]], yaw, [0.19, 0.04, 0.48], glow(0xfff0d2));
        }
        let h = [q[0] + inward[0] * 1.5, q[1] + inward[1] * 1.5];
        self.lamps.extend_from_slice(&[h[0], h[1], 5.6]);
    }

    /// The tree pit of such a street at p (yaw along the street): a low granite kerb round bare
    /// soil and, where nobody drives near it, on every second one a slatted seat round that.
    fn back_tree(&mut self, p: P2, yaw: f32, seat: bool) {
        if seat {
            self.bx([p[0], 0.0, p[1]], yaw, [1.5, 0.37, 1.5], tx(0xa5a19a, tl::GRANITE));
            self.bx([p[0], 0.4, p[1]], yaw, [1.04, 0.035, 1.04], tx(0x3a2c20, tl::BAG));
            let (sn, cs) = yaw.sin_cos();
            for (ox, oz, w, l) in [(0.64f32, 0.0f32, 0.36f32, 1.64f32), (-0.64, 0.0, 0.36, 1.64), (0.0, 0.64, 0.92, 0.36), (0.0, -0.64, 0.92, 0.36)] {
                self.bx([p[0] + cs * ox + sn * oz, 0.37, p[1] - sn * ox + cs * oz], yaw, [w, 0.05, l], tx(0x7a5436, tl::WOOD));
            }
            self.obstacle(p, yaw, 0.82, 0.82, 0.42);
        } else {
            self.bx([p[0], 0.0, p[1]], yaw, [1.24, 0.07, 1.24], tx(0xa5a19a, tl::GRANITE));
            self.bx([p[0], 0.0, p[1]], yaw, [1.0, 0.08, 1.0], tx(0x3a2c20, tl::BAG));
        }
    }

    /// What a main-road street tree stands in, facing the road along yaw: on 세종대로 a continuous
    /// planting strip (a low brown timber edge round lilyturf and shrubs, about 1.4 m wide, the
    /// trees 8-10 m apart in it), elsewhere a square cast-iron grate flush with the pavement
    /// (가로수 보호판, about 1.3 m).
    fn tree_base(&mut self, ix: &PropIndex, p: P2, yaw: f32) {
        if ix.downtown.at(p) && ix.streets.at(p) == crate::streets::style::SEJONG {
            self.bx([p[0], 0.0, p[1]], yaw, [1.45, 0.16, 9.0], rgb(0x5a4632));
            self.bx([p[0], 0.0, p[1]], yaw, [1.25, 0.2, 8.8], rgb(0x3d5a2e));
        } else {
            self.bx([p[0], 0.0, p[1]], yaw, [1.3, 0.02, 1.3], tx(0x2e2f30, tl::CASTIRON));
        }
    }

    /// Surveyed street trees (서울시 가로수 위치정보): species model, size
    /// variation, and an iron guard grate where the tree stands in a main-road
    /// pavement. Survey points that land on a carriageway are nudged to its edge.
    fn place_trees(&mut self, ctx: &mut Ctx, only: Option<&[u32]>) {
        let m = ctx.m;
        for i in pick(only, m.trees.len()) {
            let t = &m.trees[i as usize];
            let mut p = [t.x, t.z];
            let mut main = false;
            for _ in 0..2 {
                if let Some((q, k)) = ctx.out_of_carriageway(p, 0.9) {
                    p = q;
                    main |= matches!(k & !ONEWAY, road::PRIMARY | road::SECONDARY | road::TERTIARY);
                }
            }
            // (pushed off one carriageway into another: no room for it)
            if ctx.in_building(p, 0.5) || ctx.out_of_carriageway(p, 0.3).is_some() {
                continue;
            }
            // In the way out of a subway exit: beside it, or nowhere.
            if let Some(two) = ctx.ix.mouths.beside(p) {
                match two.into_iter().find(|&q| ctx.ix.mouths.beside(q).is_none() && !ctx.in_building(q, 0.8) && ctx.out_of_carriageway(q, 0.6).is_none()) {
                    Some(q) => p = q,
                    None => continue,
                }
            }
            if let Some((d, k)) = ctx.road_near(p, 4.5) {
                main |= d > -0.2 && matches!(k & !ONEWAY, road::PRIMARY | road::SECONDARY | road::TERTIARY);
            }
            let mut tr = Rng::new((p[0] * 13.0) as i32 as u32 ^ ((p[1] * 7.0) as i32 as u32).rotate_left(16));
            let sc = 0.82 + t.size as f32 / 255.0 * 0.4;
            let model = M_TREE + t.species.min(crate::data::species::COUNT - 1);
            let yaw = tr.range(0.0, 6.28);
            let hk = tr.range(0.92, 1.1);
            // The old avenue trees of the city centre (see `Downtown`): taller and much wider
            // than the young trees of the back streets, their crowns meeting over the pavement.
            let (gh, gw) = if main && ctx.ix.downtown.at(p) { DT_TREE_GROW } else { (1.0, 1.0) };
            self.inst(model, [p[0], 0.0, p[1]], yaw, [sc * gw, sc * hk * gh, sc * gw]);
            // Trunk: about 25-35 cm across at chest height on these street trees.
            self.obstacle(p, 0.0, 0.14 * sc * gw, 0.14 * sc * gw, 3.0);
            if main {
                // 가로수 보호판: square cast-iron grate flush with the pavement.
                let yaw = ctx.road_dir(p).map_or(0.0, yaw_of);
                self.tree_base(ctx.ix, p, yaw);
            } else if ctx.ix.streets.back_at(p) == Some(crate::streets::style::BACK_MYEONG) {
                let yaw = ctx.road_dir(p).map_or(0.0, yaw_of);
                self.bx([p[0], 0.0, p[1]], yaw, [1.3, 0.02, 1.3], tx(0x2e2f30, tl::CASTIRON));
            } else if ctx.ix.streets.back_at(p).is_some() && !ctx.in_building(p, 0.95) {
                let yaw = ctx.road_dir(p).map_or(0.0, yaw_of);
                let seat = place_key(p) % 2 == 0 && !ctx.in_building(p, 2.2) && ctx.road_near(p, 1.0).is_none();
                self.back_tree(p, yaw, seat);
            }
        }
    }

    /// Bus stops: Seoul roadside shelters, pole signs and the median platforms
    /// of the Yanghwa-ro bus lane (홍대입구: 스마트쉘터 on a 3-berth platform).
    fn place_stops(&mut self, ctx: &mut Ctx, only: Option<&[u32]>) {
        use crate::data::stop;
        let m = ctx.m;
        for i in pick(only, m.stops.len()) {
            let s = &m.stops[i as usize];
            let face = [s.yaw.sin(), s.yaw.cos()];
            let along = [face[1], -face[0]];
            let mut c = [s.x, s.z];
            // A kerb stop surveyed out in the lanes (or a road's width drawn over its pavement)
            // stands on the pavement beside them.
            if !matches!(s.kind, stop::MEDIAN | stop::MEDIAN_SMART | stop::ISLAND | stop::DRAWN) {
                let margin = if matches!(s.kind, stop::SHELTER | stop::SMART) { 1.1 } else { 0.35 };
                for _ in 0..2 {
                    if ctx.in_traffic_lane(c, margin) {
                        if let Some((q, _)) = ctx.out_of_carriageway(c, margin) {
                            c = q;
                        }
                    }
                }
            }
            match s.kind {
                stop::MEDIAN | stop::MEDIAN_SMART => {
                    let smart = s.kind == stop::MEDIAN_SMART;
                    let (hl, mut hw, ph) = (if smart { 24.0 } else { 15.0 }, 1.45, 0.22);
                    // The platform stands beside its bus lane, not on it: the stop's surveyed
                    // point often puts its edge a metre or so into the lane. Push it out across
                    // the lane (and narrow it where that would put its back in the general
                    // lanes, keeping its bus-side edge on the lane's line).
                    off_bus_lanes(ctx, &mut c, &mut hw, face, along, hl);
                    let corner = |i: f32, j: f32| [c[0] + along[0] * hl * i + face[0] * hw * j, c[1] + along[1] * hl * i + face[1] * hw * j];
                    let quad = [corner(-1.0, -1.0), corner(1.0, -1.0), corner(1.0, 1.0), corner(-1.0, 1.0)];
                    self.platforms.push((quad, ph));
                    // Platform slab with a granite edge, safety fence on the traffic side.
                    self.bx([c[0], 0.0, c[1]], yaw_of(along), [hw * 2.0, ph, hl * 2.0], tx(0x9a9890, tl::PAVE));
                    let edge = [c[0] + face[0] * (hw - 0.15), c[1] + face[1] * (hw - 0.15)];
                    self.bx([edge[0], ph, edge[1]], yaw_of(along), [0.3, 0.005, hl * 2.0 - 0.4], tx(0xd8d4c6, tl::GRANITE));
                    let back = [c[0] - face[0] * (hw - 0.06), c[1] - face[1] * (hw - 0.06)];
                    // The fence is straight; where the street bends or a junction opens, its
                    // ends would stand in the general lanes: only the longest stretch clear of
                    // them is built.
                    let (mut run, mut best) = ((0.0f32, 0.0f32, false), (0.0f32, 0.0f32));
                    let n = ((hl - 0.5) * 2.0).ceil() as i32;
                    for k in 0..=n {
                        let u = -(hl - 0.5) + k as f32 * (hl - 0.5) * 2.0 / n as f32;
                        let q = [back[0] + along[0] * u, back[1] + along[1] * u];
                        if ctx.in_traffic_lane(q, 0.3) {
                            run.2 = false;
                        } else {
                            run = if run.2 { (run.0, u, true) } else { (u, u, true) };
                            if run.1 - run.0 > best.1 - best.0 {
                                best = (run.0, run.1);
                            }
                        }
                    }
                    let len = best.1 - best.0;
                    if len > 2.0 {
                        let mid = (best.0 + best.1) * 0.5;
                        let fb = [back[0] + along[0] * mid, back[1] + along[1] * mid];
                        self.bx([fb[0], ph, fb[1]], yaw_of(along), [0.05, 1.05, len], [180, 196, 200, 255]);
                        self.bx([fb[0], ph + 1.05, fb[1]], yaw_of(along), [0.08, 0.05, len], tx(0x4a4f55, tl::LAMPPOST));
                        self.obstacle(fb, s.yaw, len * 0.5, 0.08, 1.2);
                    }
                    // Tactile line along the platform edge, dots at each berth door.
                    self.tactile.extend_from_slice(&[edge[0] - face[0] * 0.45, 0.0, edge[1] - face[1] * 0.45, yaw_of(along), 0.3, hl * 2.0 - 1.0, TACTILE_LINES]);
                    if smart {
                        let sc = [c[0] - face[0] * 0.2, c[1] - face[1] * 0.2];
                        self.inst(M_SMART_SHELTER, [sc[0], ph, sc[1]], s.yaw, [1.0, 1.0, 1.0]);
                        // Walls, not a block: the waiting room is entered through its three
                        // open sliding doors on the bus side (streetkit SMART_DOORS).
                        let at = |lx: f32, lz: f32| [sc[0] + along[0] * lx + face[0] * lz, sc[1] + along[1] * lx + face[1] * lz];
                        self.obstacle(at(0.0, -1.2), s.yaw, 6.0, 0.06, 3.2);
                        for ex in [-6.0f32, 6.0] {
                            self.obstacle(at(ex, 0.0), s.yaw, 0.06, 1.2, 3.2);
                        }
                        for (a, b) in [(-6.0f32, -4.6f32), (-3.0, -0.8), (0.8, 3.0), (4.6, 6.0)] {
                            self.obstacle(at((a + b) * 0.5, 1.2), s.yaw, (b - a) * 0.5, 0.06, 3.2);
                        }
                    } else {
                        self.inst(M_SHELTER, [c[0] - face[0] * 0.35, ph, c[1] - face[1] * 0.35], s.yaw, [1.0, 1.0, 1.0]);
                        self.obstacle([c[0] - face[0] * 0.9, c[1] - face[1] * 0.9], s.yaw, 3.9, 0.12, 2.6);
                    }
                }
                stop::ISLAND => {
                    // A median platform without its stop (crate::streets::settle): a bare
                    // granite-edged refuge island, as long as the platform was.
                    let (hl, mut hw, ph) = (15.0, 1.45, 0.22);
                    off_bus_lanes(ctx, &mut c, &mut hw, face, along, hl);
                    let corner = |i: f32, j: f32| [c[0] + along[0] * hl * i + face[0] * hw * j, c[1] + along[1] * hl * i + face[1] * hw * j];
                    self.platforms.push(([corner(-1.0, -1.0), corner(1.0, -1.0), corner(1.0, 1.0), corner(-1.0, 1.0)], ph));
                    self.bx([c[0], 0.0, c[1]], yaw_of(along), [hw * 2.0, ph, hl * 2.0], rgb(0x9a9890));
                }
                stop::DRAWN => {}
                stop::SHELTER | stop::SMART => {
                    // (its 7.8 m back wall out in the lanes at a bend or a junction mouth: none)
                    let back = [c[0] - face[0] * 0.75, c[1] - face[1] * 0.75];
                    let ends = [-3.9f32, 3.9].map(|u| [back[0] + along[0] * u, back[1] + along[1] * u]);
                    if ctx.in_building(c, 0.3) || ends.iter().any(|&e| ctx.in_traffic_lane(e, 0.2)) {
                        continue;
                    }
                    self.inst(M_SHELTER, [c[0], 0.0, c[1]], s.yaw, [1.0, 1.0, 1.0]);
                    let back = [c[0] - face[0] * 0.75, c[1] - face[1] * 0.75];
                    self.obstacle(back, s.yaw, 3.9, 0.12, 2.6);
                    let pad = [c[0] + face[0] * 1.0 + along[0] * 2.8, c[1] + face[1] * 1.0 + along[1] * 2.8];
                    self.tactile.extend_from_slice(&[pad[0], 0.0, pad[1], s.yaw, 0.9, 0.6, TACTILE_DOTS]);
                }
                _ => {
                    if ctx.in_building(c, 0.2) {
                        continue;
                    }
                    self.inst(M_STOP_POLE, [c[0], 0.0, c[1]], s.yaw, [1.0, 1.0, 1.0]);
                    self.obstacle(c, s.yaw, 0.07, 0.07, 3.0);
                    let pad = [c[0] + along[0] * 0.8, c[1] + along[1] * 0.8];
                    self.tactile.extend_from_slice(&[pad[0], 0.0, pad[1], s.yaw, 0.6, 0.6, TACTILE_DOTS]);
                }
            }
        }
    }

    /// Second pass once the walking surface is known: crossing kit, then sit
    /// ground-level props on raised pavements, ramps and platforms.
    pub fn finish(&mut self, m: &MapData, g: &dyn Fn(P2) -> f32) {
        let ix = std::mem::take(&mut self.ix);
        {
            let mut ctx = Ctx { m, ix: &ix, tmp: Vec::new(), seen: Seen::default() };
            self.place_crossing_kit(&mut ctx, g);
        }
        self.ix = ix;
        self.shrink();
    }

    /// At every crosswalk end on a raised pavement: a band of dot blocks across
    /// the ramp 30 cm back from the kerb with a guide line into the pavement
    /// (교통약자 편의시설 기준), and on the main roads a folded shade parasol
    /// (접이식 그늘막, wrapped for the winter from November).
    ///
    /// One sweep in ground-cell order (the heights come from a cache of a few cells while booting,
    /// so each cell is built once): the tactile paving laid before (bus stops) is raised onto the
    /// walking surface as its cell comes up, and the crossing kit's own as it is laid; the ground
    /// under each signal head is noted on the way (`signal_y`).
    fn place_crossing_kit(&mut self, ctx: &mut Ctx, g: &dyn Fn(P2) -> f32) {
        let cw = self.crosswalks.clone();
        let mut order: Vec<&[f32]> = cw.chunks(5).collect();
        order.sort_by_key(|c| crate::stream::cell_of([c[0], c[1]]));
        // Points to raise as their cell comes up: (cell, point, tactile record or signal head).
        let mut laid: Vec<(crate::stream::Key, P2, usize, bool)> = Vec::new();
        for (i, t) in self.tactile.chunks(7).enumerate() {
            laid.push((crate::stream::cell_of([t[0], t[2]]), [t[0], t[2]], i, false));
        }
        for (i, h) in self.signal_heads.chunks(7).enumerate() {
            laid.push((crate::stream::cell_of([h[1], h[2]]), [h[1], h[2]], i, true));
        }
        laid.sort_by_key(|l| l.0);
        self.signal_y = vec![0.0; self.signal_heads.len() / 7];
        let mut next = 0;
        let lift_upto = |tactile: &mut Vec<f32>, signal_y: &mut Vec<f32>, next: &mut usize, k: Option<crate::stream::Key>| {
            while *next < laid.len() && k.map_or(true, |k| laid[*next].0 <= k) {
                let (_, p, i, head) = laid[*next];
                if head {
                    signal_y[i] = g(p);
                } else {
                    tactile[i * 7 + 1] = g(p);
                }
                *next += 1;
            }
        };
        for c in order {
            lift_upto(&mut self.tactile, &mut self.signal_y, &mut next, Some(crate::stream::cell_of([c[0], c[1]])));
            let (sn, cs) = c[2].sin_cos();
            let az = [sn, cs];
            let ax = [cs, -sn];
            let (half_w, half_l) = (c[3] * 0.5, c[4] * 0.5);
            let Some((_, kind)) = ctx.road_near([c[0], c[1]], 0.0) else { continue };
            let sw = crate::kerb::pavement_width(kind);
            if sw <= 0.0 {
                continue;
            }
            let mut rng = Rng::new((c[0] * 31.0) as i32 as u32 ^ ((c[1] * 17.0) as i32 as u32).rotate_left(11));
            for side in [-1.0f32, 1.0] {
                let out = [ax[0] * side, ax[1] * side];
                let band = [c[0] + out[0] * (half_w + 0.6), c[1] + out[1] * (half_w + 0.6)];
                // Only where this end of the crossing lands on a raised pavement
                // (not the median of a dual carriageway).
                let top = [c[0] + out[0] * (half_w + 2.0), c[1] + out[1] * (half_w + 2.0)];
                if ctx.in_building(band, 0.0) || g(top) < crate::kerb::KERB_H - 0.01 {
                    continue;
                }
                // Dot band across the crosswalk width (local x = along the kerb).
                self.tactile.extend_from_slice(&[band[0], g(band), band[1], yaw_of(out), half_l * 2.0, 0.6, TACTILE_DOTS]);
                let line_len = (sw - 1.2).max(0.6);
                let lc = [band[0] + out[0] * (0.3 + line_len * 0.5), band[1] + out[1] * (0.3 + line_len * 0.5)];
                if !ctx.in_building(lc, 0.0) {
                    self.tactile.extend_from_slice(&[lc[0], g(lc), lc[1], yaw_of(out), 0.3, line_len, TACTILE_LINES]);
                }
                let st = ctx.ix.streets.at(band);
                if ctx.ix.downtown.at(band) && st != crate::streets::style::SEJONG {
                    // Downtown: a row of black steel bollards (자동차 진입억제용 말뚝) across the
                    // lowered kerb, about 1.5 m apart and 0.3 m back from the kerb line, as at the
                    // crossings by 서울광장 (보도 설치 및 관리 지침: 0.3 m from the carriageway,
                    // 1.5 m spacing). By 대한문 and down 을지로 they are low round granite posts
                    // instead; 세종대로's pavements have almost none (street photographs).
                    let granite = matches!(st, crate::streets::style::EULJI | crate::streets::style::DEOKSU);
                    let n = ((half_l * 2.0 / 1.5).floor() as i32 + 1).clamp(2, 6);
                    let span = (n - 1) as f32 * 1.5;
                    for i in 0..n {
                        let t = -span * 0.5 + i as f32 * 1.5;
                        let q = [c[0] + out[0] * (half_w + 0.3) + az[0] * t, c[1] + out[1] * (half_w + 0.3) + az[1] * t];
                        if ctx.in_building(q, 0.3) || g(q) < 0.02 {
                            continue;
                        }
                        let yaw = yaw_of(out);
                        if granite {
                            self.fixed_inst(K_BOLLARD, [q[0], 0.0, q[1]], yaw, [1.0, 0.0, 0.0]);
                            self.kit_obstacle(q, yaw, 0.2, 0.2, 0.45, 0.0);
                        } else {
                            self.fixed_inst(K_BOLLARD, [q[0], 0.0, q[1]], yaw, [0.0, 0.0, 0.0]);
                            self.kit_obstacle(q, yaw, 0.08, 0.08, 0.9, 0.0);
                        }
                    }
                }
                let main = matches!(kind & !ONEWAY, road::PRIMARY | road::SECONDARY);
                if main && rng.f() < 0.7 {
                    let pp = [c[0] + out[0] * (half_w + 1.7) + az[0] * (half_l + 1.3), c[1] + out[1] * (half_w + 1.7) + az[1] * (half_l + 1.3)];
                    if !ctx.in_building(pp, 1.0) && g(pp) > crate::kerb::KERB_H - 0.01 && ctx.out_of_carriageway(pp, 0.4).is_none() {
                        self.fixed_inst(M_PARASOL, [pp[0], 0.0, pp[1]], rng.range(0.0, 6.28), [1.0, 1.0, 1.0]);
                        self.obstacle(pp, 0.0, 0.16, 0.16, 3.0);
                    }
                }
            }
        }
        lift_upto(&mut self.tactile, &mut self.signal_y, &mut next, None);
    }

    /// Footprint of a piece of alley clutter: solid where the quality tier draws it (rank below
    /// the tier's density, see `kit_density`).
    fn kit_obstacle(&mut self, c: P2, yaw: f32, hx: f32, hz: f32, height: f32, rank: f32) {
        let (sn, cs) = yaw.sin_cos();
        let ax = [cs, -sn];
        let az = [sn, cs];
        let corner = |i: f32, j: f32| [c[0] + ax[0] * hx * i + az[0] * hz * j, c[1] + ax[1] * hx * i + az[1] * hz * j];
        self.kit_obstacles.push(([corner(-1.0, -1.0), corner(1.0, -1.0), corner(1.0, 1.0), corner(-1.0, 1.0)], height, rank));
    }

    /// The solid footprints of the alley clutter a tier draws (rank < density).
    pub fn kit_density(&self, density: f32) -> Vec<([P2; 4], f32)> {
        self.kit_obstacles.iter().filter(|o| o.2 < density).map(|o| (o.0, o.1)).collect()
    }

    /// Alley furniture and clutter (drawn by the client's alley kit, render/kit/alley.ts):
    /// traffic mirrors and CCTV poles at the corners of alley junctions, fire hydrants on the
    /// pavements, and along the walls of the alleys what people leave there: pots and styrofoam
    /// vegetable boxes, bicycles, food-waste bins, crates, cones and tyres keeping a parking spot,
    /// a used-clothing bin. Off the carriageways and stair openings, clear of parked cars, poles
    /// and cabinets; housing alleys get the most. Runs after the streets (its own random streams,
    /// so nothing placed before it moves).
    fn place_clutter(&mut self, ctx: &mut Ctx) {
        let m = ctx.m;
        // What already stands on the ground: centre and radius, on a 4 m grid.
        let mut taken: FastMap<(i32, i32), Vec<(P2, f32)>> = FastMap::default();
        let key = |p: P2| ((p[0] / 4.0).floor() as i32, (p[1] / 4.0).floor() as i32);
        let mark = |t: &mut FastMap<(i32, i32), Vec<(P2, f32)>>, p: P2, r: f32| t.entry(key(p)).or_default().push((p, r));
        let free = |t: &FastMap<(i32, i32), Vec<(P2, f32)>>, p: P2, r: f32| {
            let k = key(p);
            for dx in -2..=2 {
                for dz in -2..=2 {
                    if let Some(v) = t.get(&(k.0 + dx, k.1 + dz)) {
                        if v.iter().any(|(q, rq)| crate::geom::dist2(*q, p) < (r + rq) * (r + rq)) {
                            return false;
                        }
                    }
                }
            }
            true
        };
        for (q, _) in &self.obstacles {
            let c = [(q[0][0] + q[2][0]) * 0.5, (q[0][1] + q[2][1]) * 0.5];
            let r = crate::geom::dist2(q[0], q[2]).sqrt() * 0.5;
            if r < 4.0 {
                mark(&mut taken, c, r);
            }
        }
        for q in std::mem::take(&mut self.kept) {
            mark(&mut taken, q, 1.2);
        }
        let alleyish = |k: u8| matches!(k & !ONEWAY, road::RESIDENTIAL | road::SERVICE | road::FOOTWAY | road::PEDESTRIAN);
        let major = |k: u8| matches!(k & !ONEWAY, road::PRIMARY | road::SECONDARY | road::TERTIARY | road::LINK | road::BUS);

        // Junction corners: a convex traffic mirror on most alley junctions, a CCTV pole on some.
        let mut verts: FastMap<(i32, i32), Vec<(usize, usize)>> = FastMap::default();
        for (ri, r) in m.roads.iter().enumerate() {
            for (vi, p) in r.pts.iter().enumerate() {
                verts.entry(((p[0] * 2.0).round() as i32, (p[1] * 2.0).round() as i32)).or_default().push((ri, vi));
            }
        }
        let mut keys: Vec<(i32, i32)> = verts.keys().copied().collect();
        keys.sort();
        for k in keys {
            let list = &verts[&k];
            let mut roads: Vec<usize> = list.iter().map(|x| x.0).collect();
            roads.sort();
            roads.dedup();
            // Only where a lane cars use comes in (a mirror is for the drivers): not where the
            // footways of a plaza or a park meet (광화문광장 had one in the middle of its paving).
            let drivable = |k: u8| matches!(k & !ONEWAY, road::RESIDENTIAL | road::SERVICE);
            if roads.len() < 2 || roads.iter().any(|&r| major(m.roads[r].kind)) || !roads.iter().any(|&r| drivable(m.roads[r].kind)) {
                continue;
            }
            let jp = [k.0 as f32 * 0.5, k.1 as f32 * 0.5];
            let mut rng = Rng::new((k.0 as u32).wrapping_mul(73856093) ^ (k.1 as u32).wrapping_mul(19349663));
            let half = roads.iter().map(|&r| m.roads[r].width * 0.5).fold(1.5f32, f32::max);
            // Along the first arm and across it.
            let (ri, vi) = list[0];
            let r = &m.roads[ri];
            let nb = if vi + 1 < r.pts.len() { r.pts[vi + 1] } else { r.pts[vi.saturating_sub(1)] };
            let d = [nb[0] - jp[0], nb[1] - jp[1]];
            let l = (d[0] * d[0] + d[1] * d[1]).sqrt();
            if l < 1e-3 {
                continue;
            }
            let a = [d[0] / l, d[1] / l];
            let b = [a[1], -a[0]];
            let want = [(K_MIRROR, rng.f() < 0.55), (K_CCTV, rng.f() < 0.2)];
            let mut corners = [(1.0f32, 1.0f32), (-1.0, 1.0), (-1.0, -1.0), (1.0, -1.0)];
            let rot = (rng.f() * 4.0) as usize % 4;
            corners.rotate_left(rot);
            let mut ci = 0;
            for (kind, on) in want {
                if !on {
                    continue;
                }
                while ci < 4 {
                    let (sa, sb) = corners[ci];
                    ci += 1;
                    let o = half + 0.5;
                    let q = [jp[0] + (a[0] * sa + b[0] * sb) * o, jp[1] + (a[1] * sa + b[1] * sb) * o];
                    if ctx.in_building(q, 0.25) || ctx.road_near(q, 0.05).is_some() || !free(&taken, q, 0.5) {
                        continue;
                    }
                    let to = [jp[0] - q[0], jp[1] - q[1]];
                    let yaw = yaw_of(to);
                    self.fixed_inst(kind, [q[0], 0.0, q[1]], yaw, [0.0, rng.f(), 0.0]);
                    self.kit_obstacle(q, yaw, 0.07, 0.07, 3.0, 0.0);
                    mark(&mut taken, q, 0.4);
                    break;
                }
            }
        }

        // Fire hydrants on the pavements of the through streets, one every 150 m or so.
        for r in &m.roads {
            let base = r.kind & !ONEWAY;
            if !matches!(base, road::SECONDARY | road::TERTIARY | road::RESIDENTIAL) {
                continue;
            }
            let half = r.width * 0.5;
            let mut rng = Rng::new(road_key(r) ^ 0x5bd1e995);
            let mut carry = 40.0 + rng.f() * 80.0;
            for s in r.pts.windows(2) {
                let d = [s[1][0] - s[0][0], s[1][1] - s[0][1]];
                let len = (d[0] * d[0] + d[1] * d[1]).sqrt();
                if len < 1e-3 {
                    continue;
                }
                let dir = [d[0] / len, d[1] / len];
                let mut t = carry;
                while t < len {
                    let p = [s[0][0] + dir[0] * t, s[0][1] + dir[1] * t];
                    let sd = if rng.f() < 0.5 { 1.0 } else { -1.0 };
                    let nrm = [dir[1] * sd, -dir[0] * sd];
                    let off = if base == road::RESIDENTIAL { half + 0.35 } else { half + 0.5 };
                    let q = [p[0] + nrm[0] * off, p[1] + nrm[1] * off];
                    if !ctx.in_building(q, 0.4) && free(&taken, q, 0.5) && !ctx.in_drive_band(q, 0.3) {
                        let yaw = yaw_of([-nrm[0], -nrm[1]]);
                        self.fixed_inst(K_HYDRANT, [q[0], 0.0, q[1]], yaw, [0.0, rng.f(), 0.0]);
                        self.kit_obstacle(q, yaw, 0.17, 0.17, 0.9, 0.0);
                        mark(&mut taken, q, 0.4);
                    }
                    t += 130.0 + rng.f() * 60.0;
                }
                carry = t - len;
            }
        }

        // Against the walls of the alleys.
        for b in &m.buildings {
            let n = b.pts.len();
            if n < 3 {
                continue;
            }
            let mut rng = Rng::new((b.seed as u32).wrapping_mul(92821) ^ place_key(b.pts[0]) ^ 0x2545f491);
            let housing = kind::housing(b.kind) || b.kind == kind::OTHER;
            let density = if housing && !b.shop { 1.0 } else if housing { 0.7 } else if b.shop { 0.55 } else { 0.35 };
            for e in 0..n {
                let a = b.pts[e];
                let c = b.pts[(e + 1) % n];
                let d = [c[0] - a[0], c[1] - a[1]];
                let len = (d[0] * d[0] + d[1] * d[1]).sqrt();
                if len < 2.5 {
                    continue;
                }
                let dir = [d[0] / len, d[1] / len];
                let nrm = [dir[1], -dir[0]];
                let mid = [a[0] + d[0] * 0.5, a[1] + d[1] * 0.5];
                let Some((_, rk)) = ctx.road_near([mid[0] + nrm[0] * 2.5, mid[1] + nrm[1] * 2.5], 3.5) else { continue };
                if !alleyish(rk) || (b.shop && b.street.get(e).copied().unwrap_or(false)) {
                    continue;
                }
                let yaw = yaw_of(nrm);
                let mut u = 1.0 + rng.f() * 1.2;
                while u < len - 0.9 {
                    let at = u;
                    u += 2.4 + rng.f() * 1.6;
                    // The first bay of the first wall is where the stair and the door usually are.
                    if e == 0 && at < 4.4 {
                        continue;
                    }
                    if rng.f() > 0.22 * density {
                        continue;
                    }
                    let w = rng.f() * 100.0;
                    // (kind, count / variant, half along the wall, half out from it, height)
                    // Weights after the alley photographs (research/alley_reference.md §7): pots,
                    // bins, bikes, cones and crates are common; styrofoam planters and tyres were
                    // not seen, so they stay rare.
                    let crates = |k: f32| (K_CRATES, k, (k * 0.5).ceil() * 0.25 + 0.05, 0.22, 1.2);
                    let pick: (u8, f32, f32, f32, f32) = if housing {
                        if w < 34.0 {
                            let k = 2.0 + (rng.f() * 5.0).floor();
                            (K_POTS, k, k * 0.21, 0.24, 0.8)
                        } else if w < 38.0 {
                            let k = 1.0 + (rng.f() * 3.0).floor();
                            (K_STYRO, k, k * 0.31, 0.22, 0.6)
                        } else if w < 52.0 {
                            (K_BIKE, (rng.f() * 4.0).floor(), 0.85, 0.3, 1.0)
                        } else if w < 70.0 {
                            (K_FOODBIN, (rng.f() * 2.0).floor(), 0.3, 0.33, 1.0)
                        } else if w < 72.0 {
                            (K_TYRES, 1.0 + (rng.f() * 4.0).floor(), 0.33, 0.33, 0.8)
                        } else if w < 82.0 {
                            (K_CONE, 1.0 + (rng.f() * 2.0).floor(), 0.2, 0.2, 0.75)
                        } else if w < 90.0 {
                            crates(2.0 + (rng.f() * 4.0).floor())
                        } else {
                            (K_CLOTHBIN, (rng.f() * 3.0).floor(), 0.55, 0.45, 1.8)
                        }
                    } else if w < 32.0 {
                        crates(2.0 + (rng.f() * 5.0).floor())
                    } else if w < 52.0 {
                        (K_FOODBIN, (rng.f() * 2.0).floor(), 0.3, 0.33, 1.0)
                    } else if w < 68.0 {
                        (K_BIKE, (rng.f() * 4.0).floor(), 0.85, 0.3, 1.0)
                    } else if w < 80.0 {
                        (K_CONE, 1.0 + (rng.f() * 2.0).floor(), 0.2, 0.2, 0.75)
                    } else if w < 95.0 {
                        let k = 2.0 + (rng.f() * 3.0).floor();
                        (K_POTS, k, k * 0.21, 0.24, 0.8)
                    } else if w < 96.0 {
                        (K_TYRES, 1.0 + (rng.f() * 3.0).floor(), 0.33, 0.33, 0.8)
                    } else {
                        (K_CLOTHBIN, (rng.f() * 3.0).floor(), 0.55, 0.45, 1.8)
                    };
                    let (kind, var, hx, hz, height) = pick;
                    let seed = rng.f();
                    let rank = rng.f();
                    if at - hx < 0.3 || at + hx > len - 0.3 {
                        continue;
                    }
                    let out = 0.04 + hz;
                    let q = [a[0] + dir[0] * at + nrm[0] * out, a[1] + dir[1] * at + nrm[1] * out];
                    let tip = [q[0] + nrm[0] * hz, q[1] + nrm[1] * hz];
                    if ctx.in_building(q, 0.0) || ctx.in_building(tip, 0.0) {
                        continue;
                    }
                    // Not out in a through street, and not far into an alley's lane.
                    if let Some((dd, k)) = ctx.road_near(tip, 0.0) {
                        if major(k) || dd < -0.9 {
                            continue;
                        }
                    }
                    // (nor in the band cars drive down any street near it)
                    if ctx.in_drive_band(tip, 0.1) {
                        continue;
                    }
                    let r = hx.max(hz) + 0.2;
                    if !free(&taken, q, r) {
                        continue;
                    }
                    self.fixed_inst(kind, [q[0], 0.0, q[1]], yaw, [var, seed, rank]);
                    self.kit_obstacle(q, yaw, hx, hz, height, rank);
                    mark(&mut taken, q, r);
                }
            }
        }
    }

    fn wire(&mut self, a: [f32; 3], b: [f32; 3], sag: f32, segs: usize) {
        // The same span for the client's cable tubes near the camera (render/kit/alley.ts).
        self.inst(K_SPAN, a, b[0], [b[1], b[2], sag]);
        if self.global() {
            self.wire_spans.extend_from_slice(&[a[0], a[1], a[2], b[0], b[1], b[2], sag, segs as f32]);
        }
    }

    /// Hand the wire spans over (the client keeps them; they are not needed here again).
    pub fn take_wire_spans(&mut self) -> Vec<f32> {
        std::mem::take(&mut self.wire_spans)
    }

    /// The straight pieces of the wire spans: two points (x, y, z) each, the catenary sagging by
    /// `sag` at mid-span (what the client draws from `take_wire_spans`).
    pub fn wire_segments(spans: &[f32]) -> Vec<f32> {
        let mut o = Vec::new();
        for s in spans.chunks_exact(8) {
            let (a, b, sag, segs) = ([s[0], s[1], s[2]], [s[3], s[4], s[5]], s[6], s[7] as usize);
            let mut prev = a;
            for i in 1..=segs {
                let t = i as f32 / segs as f32;
                let p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4.0 * t * (1.0 - t), a[2] + (b[2] - a[2]) * t];
                o.extend_from_slice(&prev);
                o.extend_from_slice(&p);
                prev = p;
            }
        }
        o
    }

    /// Cells that may hold props, sorted: flattened (cx, cz, 0) (the count is not known before a
    /// cell is built).
    pub fn cell_list(&self) -> Vec<i32> {
        let mut v: Vec<Key> = self.listed.iter().chain(self.cells.keys()).chain(self.insts.keys()).copied().collect();
        v.sort();
        v.dedup();
        v.into_iter().flat_map(|(x, z)| [x, z, 0]).collect()
    }

    /// Mesh a cell's primitives into the scratch buffer.
    pub fn build_mesh(&mut self, prims: &[Prim]) -> usize {
        self.scratch.clear();
        let padded = prims.iter().any(|p| p.pad != NO_PAD);
        for pr in prims {
            emit(&mut self.scratch, pr);
            if padded {
                let on = pr.pad != NO_PAD;
                let n = self.scratch.pos.len() / 3;
                while self.scratch.pad.len() < n * 2 {
                    self.scratch.pad.extend_from_slice(&if on { [pr.pad, PAD_ON] } else { [0.0; 2] });
                }
            }
        }
        self.scratch.idx.len()
    }
}

/// Soft contact shadow strips on the ground along building walls.
/// Night light spill from shop fronts onto the pavement: wide strips along
/// non-residential walls, drawn with multiply-add blending (albedo aware).
pub fn light_spill(m: &MapData) -> (Vec<f32>, Vec<u8>, Vec<u32>) {
    let mut pos = Vec::new();
    let mut alpha = Vec::new();
    let mut idx = Vec::new();
    for b in &m.buildings {
        if crate::data::kind::housing(b.kind) || b.kind == crate::data::kind::INDUSTRIAL {
            continue;
        }
        let n = b.pts.len();
        for e in 0..n {
            let a = b.pts[e];
            let c = b.pts[(e + 1) % n];
            let d = [c[0] - a[0], c[1] - a[1]];
            let len = (d[0] * d[0] + d[1] * d[1]).sqrt();
            if len < 2.0 {
                continue;
            }
            let nrm = [d[1] / len, -d[0] / len];
            let dir = [d[0] / len, d[1] / len];
            let w = 4.2;
            // Inset the ends so neighbouring strips do not double up at corners.
            let a2 = [a[0] + dir[0] * 0.4, a[1] + dir[1] * 0.4];
            let c2 = [c[0] - dir[0] * 0.4, c[1] - dir[1] * 0.4];
            let base = (pos.len() / 3) as u32;
            let y = 0.104;
            for (p, al) in [(a2, 255u8), (c2, 255u8), ([c2[0] + nrm[0] * w, c2[1] + nrm[1] * w], 0u8), ([a2[0] + nrm[0] * w, a2[1] + nrm[1] * w], 0u8)] {
                pos.extend_from_slice(&[p[0], y, p[1]]);
                alpha.push(al);
            }
            idx.extend_from_slice(&[base, base + 2, base + 3, base, base + 1, base + 2]);
        }
    }
    (pos, alpha, idx)
}

pub fn ao_skirts(m: &MapData) -> (Vec<f32>, Vec<u8>, Vec<u32>) {
    let mut pos = Vec::new();
    let mut alpha = Vec::new();
    let mut idx = Vec::new();
    for b in &m.buildings {
        let n = b.pts.len();
        for e in 0..n {
            let a = b.pts[e];
            let c = b.pts[(e + 1) % n];
            let d = [c[0] - a[0], c[1] - a[1]];
            let len = (d[0] * d[0] + d[1] * d[1]).sqrt();
            if len < 0.5 {
                continue;
            }
            let nrm = [d[1] / len, -d[0] / len];
            let w = 1.6;
            let base = (pos.len() / 3) as u32;
            let y = 0.098;
            for (p, al) in [(a, 150u8), (c, 150u8), ([c[0] + nrm[0] * w, c[1] + nrm[1] * w], 0u8), ([a[0] + nrm[0] * w, a[1] + nrm[1] * w], 0u8)] {
                pos.extend_from_slice(&[p[0], y, p[1]]);
                alpha.push(al);
            }
            // Winding chosen so the strip faces +y.
            idx.extend_from_slice(&[base, base + 2, base + 3, base, base + 1, base + 2]);
        }
    }
    (pos, alpha, idx)
}

/// Moves a median platform (centre `c`, half width `hw` across `face`, half length `hl` along
/// `along`) off the median bus lanes it overlaps, then narrows it (down to 0.9 m half width) where
/// its far side would reach into the general lanes, keeping the edge nearest the bus lane.
fn off_bus_lanes(ctx: &mut Ctx, c: &mut P2, hw: &mut f32, face: P2, along: P2, hl: f32) {
    let (c0, hw0) = (*c, *hw);
    let samples = |c: P2, hw: f32| -> Vec<P2> {
        let mut v = Vec::new();
        let n = (hl / 2.0).ceil() as i32;
        for k in -n..=n {
            let u = k as f32 * hl / n as f32;
            for j in [-1.0f32, -0.5, 0.0, 0.5, 1.0] {
                v.push([c[0] + along[0] * u + face[0] * hw * j, c[1] + along[1] * u + face[1] * hw * j]);
            }
        }
        v
    };
    // the shortest shift across (either way, up to 6 m) that clears every bus lane
    let clear = |ctx: &mut Ctx, c: P2| samples(c, *hw).into_iter().all(|q| ctx.in_bus_lane(q).map_or(true, |(d, _)| d < 0.03));
    'find: for step in 0..=60 {
        let s = step as f32 * 0.1;
        for dir in [1.0f32, -1.0] {
            let q = [c[0] + face[0] * s * dir, c[1] + face[1] * s * dir];
            if clear(ctx, q) {
                *c = q;
                break 'find;
            }
            if step == 0 {
                break;
            }
        }
    }
    // the side away from the bus lane: inside a general lane? narrow it from that side
    let bus_side = {
        let probe = |s: f32| [c[0] + face[0] * (*hw + 0.6) * s, c[1] + face[1] * (*hw + 0.6) * s];
        if ctx.in_bus_lane(probe(1.0)).is_some() { 1.0 } else if ctx.in_bus_lane(probe(-1.0)).is_some() { -1.0 } else { 0.0 }
    };
    if bus_side != 0.0 {
        for _ in 0..6 {
            let back = |u: f32| [c[0] - face[0] * *hw * bus_side + along[0] * u, c[1] - face[1] * *hw * bus_side + along[1] * u];
            let hit = [-0.5f32, 0.0, 0.5].iter().any(|&f| ctx.in_traffic_lane(back(f * hl), 0.0));
            if !hit || *hw <= 0.9 {
                break;
            }
            let d = (*hw - 0.9).min(0.15);
            *hw -= d;
            *c = [c[0] + face[0] * d * bus_side, c[1] + face[1] * d * bus_side];
        }
    }
    // No room between the bus lane and the general lanes (a junction mouth, a carriageway drawn
    // up to the bus lane): it stays where it was surveyed, over the bus lane's edge rather than
    // in the way of the general traffic.
    let corners = [(-1.0f32, -1.0f32), (1.0, -1.0), (1.0, 1.0), (-1.0, 1.0), (0.0, -1.0), (0.0, 1.0)];
    let in_general = |ctx: &mut Ctx, c: P2, hw: f32| corners.iter().any(|&(u, j)| ctx.in_traffic_lane([c[0] + along[0] * hl * 0.9 * u + face[0] * hw * j, c[1] + along[1] * hl * 0.9 * u + face[1] * hw * j], 0.0));
    if in_general(ctx, *c, *hw) && !in_general(ctx, c0, hw0) {
        *c = c0;
        *hw = hw0;
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::data::{node, stop, Building, Entrance, Node, Road, Stop, Tree};

    /// A small town: avenues, a busway, residential alleys and lanes, blocks of mixed buildings,
    /// street trees (some surveyed in the carriageway), every kind of bus stop, signals,
    /// crossings and subway entrances.
    fn town() -> MapData {
        let mut m = MapData { names: vec![String::new()], ..Default::default() };
        let ext = 700.0;
        // Crossing roads share their vertices at the junctions, as in the map data.
        let mut xs: Vec<(f32, u8, f32)> = Vec::new();
        let mut zs: Vec<(f32, u8, f32)> = Vec::new();
        for i in -2..=2 {
            let c = i as f32 * 300.0 + 11.0;
            let (k, w) = if i == 0 { (road::PRIMARY, 26.0) } else if i % 2 == 0 { (road::SECONDARY, 16.0) } else { (road::TERTIARY, 11.0) };
            zs.push((c, k, w));
            xs.push((c, k | if i == 1 { ONEWAY } else { 0 }, w));
        }
        // Alleys every 60 m inside the blocks.
        for j in 0..22 {
            let c = -650.0 + j as f32 * 60.0 + 29.0;
            let kind = match j % 4 {
                0 => road::RESIDENTIAL,
                1 => road::SERVICE,
                2 => road::RESIDENTIAL | ONEWAY,
                _ => road::FOOTWAY,
            };
            let w = if j % 3 == 0 { 8.0 } else { 5.0 };
            zs.push((c, kind, w));
            if j % 2 == 0 {
                xs.push((c + 7.0, road::RESIDENTIAL, 7.0));
            }
        }
        let mut xv: Vec<f32> = xs.iter().map(|r| r.0).chain([-ext, ext]).collect();
        let mut zv: Vec<f32> = zs.iter().map(|r| r.0).chain([-ext, ext]).collect();
        xv.sort_by(|a, b| a.partial_cmp(b).unwrap());
        zv.sort_by(|a, b| a.partial_cmp(b).unwrap());
        for &(z, kind, width) in &zs {
            m.roads.push(Road { pts: xv.iter().map(|&x| [x, z]).collect(), kind, width, name: 0 });
        }
        for &(x, kind, width) in &xs {
            m.roads.push(Road { pts: zv.iter().map(|&z| [x, z]).collect(), kind, width, name: 0 });
        }
        m.roads.push(Road { pts: vec![[-ext, 13.0], [ext, 13.0]], kind: road::BUS, width: 7.0, name: 0 });
        m.roads.push(Road { pts: vec![[-200.0, -420.0], [200.0, -380.0]], kind: road::PEDESTRIAN, width: 10.0, name: 0 });
        // Buildings: rows along the alleys, every kind, height and roof.
        let kinds = [kind::RESIDENTIAL, kind::COMMERCIAL, kind::OTHER, kind::PUBLIC, kind::OFFICE, kind::APARTMENT, kind::INDUSTRIAL];
        let mut seed = 1u32;
        for bz in 0..44 {
            for bx in 0..56 {
                seed = seed.wrapping_mul(1103515245).wrapping_add(12345);
                let x = -680.0 + bx as f32 * 24.5 + (seed >> 8) as f32 % 3.0;
                let z = -676.0 + bz as f32 * 30.0 + 6.0;
                let (w, d) = (9.0 + (seed >> 12) as f32 % 12.0, 8.0 + (seed >> 16) as f32 % 10.0);
                let levels = 1 + (seed >> 20) % 12;
                let pts = vec![[x, z], [x + w, z], [x + w, z + d], [x, z + d]];
                m.buildings.push(Building {
                    street: vec![true, seed % 3 == 0, true, false],
                    pts,
                    height: levels as f32 * 3.1,
                    levels: levels as u8,
                    kind: kinds[(seed >> 24) as usize % kinds.len()],
                    seed: (seed >> 4) as u16,
                    shop: seed % 5 < 2,
                    grounds: 0,
                    real: 0, row: 0,
                });
            }
        }
        // Street trees along the avenues; every seventh surveyed out in the carriageway.
        for i in 0..400 {
            let t = -690.0 + i as f32 * 3.45;
            let off = if i % 7 == 0 { 2.0 } else { 14.5 };
            m.trees.push(Tree { x: t, z: 11.0 + off, species: (i % 9) as u8, size: (i * 37 % 255) as u8 });
            m.trees.push(Tree { x: 311.0 + off, z: t, species: (i % 5) as u8, size: (i * 11 % 255) as u8 });
        }
        for (i, k) in [stop::POLE, stop::SHELTER, stop::SMART, stop::MEDIAN, stop::MEDIAN_SMART].into_iter().enumerate() {
            let x = -500.0 + i as f32 * 230.0;
            let z = if k >= stop::MEDIAN { 13.0 } else { 26.5 };
            m.stops.push(Stop { x, z, yaw: std::f32::consts::PI, kind: k, name: 0 });
        }
        for i in -2..=2 {
            for j in -2..=2 {
                let (x, z) = (i as f32 * 300.0 + 11.0, j as f32 * 300.0 + 11.0);
                if (i + j) % 2 == 0 {
                    m.nodes.push(Node { x: x + 5.0, z: z - 4.0, kind: node::SIGNALS });
                } else {
                    m.nodes.push(Node { x: x + 18.0, z, kind: node::CROSSING_MARKED });
                }
            }
        }
        m.nodes.push(Node { x: -341.0, z: 89.0, kind: node::CROSSING_SIGNALS });
        for (x, z, yaw) in [(30.0, 30.0, 0.0), (-280.0, 27.0, 1.57), (320.0, -301.0, 3.1), (-589.0, 333.0, 0.7)] {
            m.entrances.push(Entrance { x, z, yaw, exit_no: 1 });
        }
        m
    }

    /// A walking surface with raised and level patches (the kerb height in places).
    fn ground(p: P2) -> f32 {
        if ((p[0] / 37.0).floor() as i32 + (p[1] / 41.0).floor() as i32).rem_euclid(3) == 0 {
            crate::kerb::KERB_H
        } else {
            0.0
        }
    }

    #[test]
    fn cells_match_the_whole_map_build() {
        let m = town();
        let mut whole = Props::whole(&m);
        whole.finish(&m, &ground);
        let mut glob = Props::new(&m);
        glob.finish(&m, &ground);
        // The map-wide lists are the same as the whole-map run's.
        assert!(glob.obstacles == whole.obstacles);
        assert!(glob.kit_obstacles == whole.kit_obstacles);
        assert_eq!(glob.parked, whole.parked);
        assert_eq!(glob.crosswalks, whole.crosswalks);
        assert_eq!(glob.lamps, whole.lamps);
        assert_eq!(glob.tactile, whole.tactile);
        assert!(glob.platforms == whole.platforms);
        assert_eq!(glob.signal_sites, whole.signal_sites);
        assert_eq!(glob.signal_points, whole.signal_points);
        assert_eq!(glob.signal_heads, whole.signal_heads);
        assert_eq!(glob.stop_lines, whole.stop_lines);
        assert_eq!(glob.signal_y, whole.signal_y);
        for (h, y) in glob.signal_heads.chunks(7).zip(&glob.signal_y) {
            assert_eq!(*y, ground([h[1], h[2]]));
        }
        assert_eq!(glob.wire_spans, whole.wire_spans);
        assert!(glob.fixed == whole.fixed);
        // The town exercises the kit: signals, poles and wires, parked cars, clutter, parasols.
        assert!(!glob.signal_heads.is_empty() && !glob.wire_spans.is_empty() && !glob.parked.is_empty());
        assert!(glob.fixed.values().flatten().any(|i| i[0] as u8 == M_PARASOL));
        assert!(glob.fixed.values().flatten().any(|i| i[0] as u8 == K_FOODBIN || i[0] as u8 == K_POTS));
        // Every cell built alone is the whole-map run's cell.
        let mut keys: Vec<Key> = whole.cells.keys().chain(whole.insts.keys()).chain(whole.fixed.keys()).copied().collect();
        keys.sort();
        keys.dedup();
        let listed: HashSet<Key> = glob.cell_list().chunks(3).map(|c| (c[0], c[1])).collect();
        let (mut prims, mut insts) = (0, 0);
        for k in keys {
            let a = glob.cell(&m, k, &ground, &|_, _| None);
            let b = whole.whole_cell(k, &ground);
            assert_eq!(a.prims, b.prims, "primitives of cell {k:?}");
            assert_eq!(a.insts, b.insts, "instances of cell {k:?}");
            assert!(listed.contains(&k) || (a.prims.is_empty() && a.insts.is_empty()), "cell {k:?} not listed");
            prims += a.prims.len();
            insts += a.insts.len();
        }
        assert!(prims > 5000 && insts > 3000, "prims {prims} insts {insts}");
        // On sloping land what is on the roofs goes up with the building, the street's things not.
        let (mut up, mut all) = (0, 0);
        for k in glob.cell_list().chunks(3).map(|c| (c[0], c[1])) {
            let flat = glob.cell(&m, k, &ground, &|_, _| None);
            let c = glob.cell(&m, k, &ground, &|_, _| Some((7.0, 1.5)));
            assert_eq!(flat.prims.len(), c.prims.len());
            for (a, b) in flat.prims.iter().zip(&c.prims) {
                assert!(a.pos == b.pos && (b.pad == NO_PAD || (b.pad == 7.0 && b.pos[1] > 2.5)));
                up += (b.pad != NO_PAD) as usize;
            }
            for (a, b) in flat.insts.iter().zip(&c.insts) {
                let roofed = matches!(a[0] as u8, K_TOWER | K_TANK | K_ROOFROOM);
                assert_eq!(b[2], if roofed || b[2] != a[2] { a[2] + 1.5 } else { a[2] });
                all += roofed as usize;
            }
            glob.scratch.clear();
            let n = glob.build_mesh(&c.prims);
            assert!(n == 0 || glob.scratch.pad.is_empty() || glob.scratch.pad.len() / 2 == glob.scratch.pos.len() / 3);
        }
        assert!(up > 100 && all > 10, "lifted {up}, roof kit {all}");
        // Each wire span is drawn as its straight pieces.
        let segs = Props::wire_segments(&glob.wire_spans);
        let pieces: f32 = glob.wire_spans.chunks(8).map(|s| s[7]).sum();
        assert_eq!(segs.len(), pieces as usize * 6);
    }
}
