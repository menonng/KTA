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
use crate::geom::{closest_on_segment, dist2, FastMap, P2};
use crate::sim::SegGrid;
use crate::station_links::{self as links, Belt, BoxRow, Kind, LinkInfo, LinkRow, Port, SpaceTag, TransferSign};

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
/// A room the game adds below the street (the black markets' stairs and basements): walked like
/// the station, walled by the segments the game hands over with it (`Underground::set_rooms`).
pub const ROOM: u8 = 7;
/// Least floor-to-floor height of a station's stack: a landing hall's clear height
/// (H_CONCOURSE), the slab under the floor above, and the platform hall's height under the
/// lowest landing.
pub const MIN_STOREY: f32 = 4.8;
/// A flight up to this rise opens through the floor above along its whole length (a well with
/// a balustrade, as a one-storey stair does); a longer one is an inclined tunnel that opens into
/// the floor above only for its last WELL_HEAD of rise, where the headroom needs it.
pub const WELL_RISE: f32 = 9.0;
pub const WELL_HEAD: f32 = 3.3;

/// Foot of a street stair's first flight (m): the flight from the pavement opening keeps its
/// length whatever the station; deeper halls are reached by further flights past a landing.
/// Also the floor of the shutter landing at another station's exit.
pub const Y_FIRST_FLIGHT: f32 = -5.6;
/// Most rise of one street stair flight below the first (a landing between flights).
pub const EXIT_FLIGHT_RISE: f32 = 5.6;
/// Length of the landing between street stair flights and at the foot of the last one.
pub const EXIT_LANDING: f32 = 3.0;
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
pub const F_GATES: f32 = 1.0; // a = width of the gate line, b = +1 / -1: the paid area lies towards -b along the line's local z (2: transfer gates, paid either side)
pub const F_MACHINES: f32 = 2.0; // a = count
pub const F_EXIT_SIGN: f32 = 3.0; // a = exit number
pub const F_ESCALATOR: f32 = 4.0; // a = run length, b = rise (signed: + goes up along yaw)
pub const F_SHUTTER: f32 = 5.0; // closed shutter across a passage: a = width, b = exit number
pub const F_TRANSFER: f32 = 6.0; // transfer passage: from (x, y, z) to (a, b); the yaw slot holds the far end's floor

/// A pair of escalators one can ride, laid as F_ESCALATOR is (station_links.rs; their `Belt`s carry
/// whoever stands on them), and a pair of moving walkways: a = length, b = width over both,
/// each 1.5 m wide at its own edge of that (3 m: side by side).
pub const F_RIDE: f32 = 8.0;
pub const F_WALKWAY: f32 = 9.0;
/// Where a shaft from an elevated concourse goes down through the street: y = 0, a, b = half width
/// and half length of the opening; the shaft stands over it and on uphill from it.
pub const F_PORTAL: f32 = 10.0;
/// Speed of those belts (m/s): 30 m a minute along the slope, 40 along the flat.
pub const RIDE_V: f32 = 0.5;
pub const WALKWAY_V: f32 = 0.67;
/// Half width of a pair of escalators, and of a pair of walkways.
pub const RIDE_HW: f32 = 1.15;
pub const WALKWAY_HW: f32 = 1.5;

/// Fare gates (flap type, the Seoul standard): cabinet width along the gate line, its length across
/// it (the way through) and height; lane widths (an ordinary lane of 0.55-0.6 m and the wide one
/// of at least 900 mm by the rules, beside the last cabinet); the glass fence either side of the
/// bank; the flaps' top over the floor. (No official dimensions are published: read from photos.)
pub const GATE_CAB_W: f32 = 0.28;
pub const GATE_CAB_L: f32 = 1.4;
pub const GATE_CAB_H: f32 = 1.05;
pub const GATE_LANE_W: f32 = 0.6;
pub const GATE_WIDE_W: f32 = 0.95;
pub const GATE_FENCE_H: f32 = 1.1;
pub const GATE_FLAP_TOP: f32 = 0.95;
/// Gate line pieces (`gate_pieces`).
pub const GP_FENCE: u8 = 0;
pub const GP_CABINET: u8 = 1;
pub const GP_LANE: u8 = 2;
pub const GP_WIDE: u8 = 3;

/// The pieces of a gate line `a` metres wide, along it from -a/2 to a/2: (u0, u1, kind). A bank
/// of cabinets and lanes in the middle (about 0.42 lanes per metre of hall, 4 to 10, then the
/// wide lane), glass fence to the walls either side.
pub fn gate_pieces(a: f32) -> Vec<(f32, f32, u8)> {
    gate_bank(a, (a * 0.42).round().clamp(4.0, 10.0) as usize)
}

/// `gate_pieces` with n narrow lanes.
pub fn gate_bank(a: f32, n: usize) -> Vec<(f32, f32, u8)> {
    let bank = (n + 2) as f32 * GATE_CAB_W + n as f32 * GATE_LANE_W + GATE_WIDE_W;
    let half = a * 0.5;
    let mut u = (-bank * 0.5).max(-half + 0.3);
    let mut v = vec![(-half, u, GP_FENCE)];
    let mut put = |w: f32, k: u8, u: &mut f32| {
        v.push((*u, *u + w, k));
        *u += w;
    };
    for _ in 0..n {
        put(GATE_CAB_W, GP_CABINET, &mut u);
        put(GATE_LANE_W, GP_LANE, &mut u);
    }
    put(GATE_CAB_W, GP_CABINET, &mut u);
    put(GATE_WIDE_W, GP_WIDE, &mut u);
    put(GATE_CAB_W, GP_CABINET, &mut u);
    if u < half {
        v.push((u, half, GP_FENCE));
    }
    v
}

/// One lane of a gate line: its flap line across the lane (cabinet face to cabinet face, through
/// the cabinets' middle), the floor it stands on and whether its flaps are open (the game opens
/// them for a tapped card or a commuter walking through; closed, they stop the player below
/// GATE_FLAP_TOP).
#[derive(Clone, Debug)]
pub struct GateLane {
    pub a: P2,
    pub b: P2,
    pub y: f32,
    pub open: bool,
    /// Of a transfer gate (inside the paid area).
    pub transfer: bool,
}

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
    /// Its real shape, where a station has a plan (crate::station_shape): the rectangle is then
    /// only its bounds.
    pub outline: Option<std::sync::Arc<crate::station_shape::Outline>>,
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
        // (most asked are far off: no turning into its own axes for those)
        let (dx, dz, r) = (p[0] - self.c[0], p[1] - self.c[1], self.hx + self.hz + 2.0 * margin.max(0.0) + 0.1);
        if dx * dx + dz * dz > r * r {
            return false;
        }
        let l = self.local(p);
        l[0].abs() <= self.hx + margin && l[1].abs() <= self.hz + margin && self.outline.as_ref().map_or(true, |o| o.contains(p, margin))
    }
    pub fn floor(&self, p: P2) -> f32 {
        if let Some(g) = self.outline.as_ref().and_then(|o| o.grade.as_ref()) {
            return crate::station_shape::graded(g, p);
        }
        let l = self.local(p);
        let t = ((l[1] + self.hz) / (2.0 * self.hz)).clamp(0.0, 1.0);
        self.y0 + (self.y1 - self.y0) * t
    }
    /// Whether its floor is anywhere within `lo` below and `hi` above the height y.
    fn passes(&self, y: f32, lo: f32, hi: f32) -> bool {
        self.y0.max(self.y1) > y - lo - 0.01 && self.y0.min(self.y1) < y + hi + 0.01
    }
    pub fn corners(&self) -> [P2; 4] {
        [self.world([-self.hx, -self.hz]), self.world([self.hx, -self.hz]), self.world([self.hx, self.hz]), self.world([-self.hx, self.hz])]
    }
}

/// Which spaces come within a metre of each square of the map, in their order.
#[derive(Default)]
pub(crate) struct SpaceIndex {
    /// How many spaces there were when it was made (with others now it is not used).
    n: usize,
    from: (i32, i32),
    size: (i32, i32),
    /// Where each square's list starts in `ids` (one more at the end).
    start: Vec<u32>,
    ids: Vec<u32>,
}

const INDEX_CELL: f32 = 32.0;

impl SpaceIndex {
    pub(crate) fn new(spaces: &[Space]) -> Self {
        Self::of(spaces, spaces.iter().enumerate())
    }

    /// Of some of the spaces only: good for what is asked where no other one is.
    pub(crate) fn of<'a>(all: &[Space], some: impl Iterator<Item = (usize, &'a Space)>) -> Self {
        let count = all.len();
        let (ids_of, spaces): (Vec<usize>, Vec<&Space>) = some.unzip();
        let boxes: Vec<[i32; 4]> = spaces
            .iter()
            .map(|s| {
                let c = s.corners();
                let k = |a: usize, max: bool| {
                    let v = c.iter().map(|p| p[a]).fold(if max { f32::MIN } else { f32::MAX }, if max { f32::max } else { f32::min });
                    ((v + if max { 1.0 } else { -1.0 }) / INDEX_CELL).floor() as i32
                };
                [k(0, false), k(1, false), k(0, true), k(1, true)]
            })
            .collect();
        let Some(all) = boxes.iter().copied().reduce(|a, b| [a[0].min(b[0]), a[1].min(b[1]), a[2].max(b[2]), a[3].max(b[3])]) else { return Self::default() };
        let size = (all[2] - all[0] + 1, all[3] - all[1] + 1);
        if size.0 as i64 * size.1 as i64 > 4_000_000 {
            return Self::default();
        }
        let cells = |b: [i32; 4]| (b[1]..=b[3]).flat_map(move |z| (b[0]..=b[2]).map(move |x| ((z - all[1]) * size.0 + x - all[0]) as usize));
        let mut start = vec![0u32; (size.0 * size.1) as usize + 1];
        for b in &boxes {
            cells(*b).for_each(|c| start[c + 1] += 1);
        }
        for i in 1..start.len() {
            start[i] += start[i - 1];
        }
        let mut at = start.clone();
        let mut ids = vec![0u32; *start.last().unwrap() as usize];
        for (i, b) in boxes.iter().enumerate() {
            cells(*b).for_each(|c| {
                ids[at[c] as usize] = ids_of[i] as u32;
                at[c] += 1;
            });
        }
        SpaceIndex { n: count, from: (all[0], all[1]), size, start, ids }
    }
}

pub struct Underground {
    pub spaces: Vec<Space>,
    /// Wall pieces: x0, z0, x1, z1, floor y0, floor y1 (at each end), clear height, level.
    pub walls: Vec<f32>,
    pub features: Vec<f32>,
    /// Street stairs, one record per entrance: top of the open end (x, z), end of the landing at
    /// the foot of its last flight (x, z), that landing's floor, 1 where it ends at a shutter.
    pub exit_runs: Vec<[f32; 6]>,
    /// The walking line of each street stair (same order as `exit_runs`): from the open end
    /// through each turn to the end of the last landing.
    pub exit_paths: Vec<Vec<[f32; 2]>>,
    /// The exits that open on a road off the ground (planned stations' alone).
    pub road_doors: Vec<crate::station_shape::RoadDoor>,
    /// Collision by the walker's height (BIN_TOP downwards in BIN steps, `bin_grid` picks the
    /// grid of each bin): a street stair that runs over or down into a passage or hall, or a
    /// floor of a deep station's stack, only meets the walls at its height.
    grids: Vec<SegGrid>,
    bin_grid: Vec<usize>,
    /// Top of the first height bin (BIN_TOP, or higher over an elevated station's floors).
    bin_top: f32,
    empty: SegGrid,
    /// Openings in the pavement that are longer than the flight they start (planned exits).
    pub(crate) pits: Vec<Space>,
    /// The spaces about each place (`here`).
    pub(crate) index: SpaceIndex,
    /// Collision segments per level, their top heights and the height band each one blocks
    /// (bottom, top; kept to add furniture later).
    segs: [Vec<[P2; 2]>; 2],
    tops: [Vec<f32>; 2],
    bands: [Vec<[f32; 2]>; 2],
    /// Rooms added by the game (`set_rooms`): where they start in `spaces`, how many, and their
    /// walls (segment, height band), kept apart from the station's so they can be replaced.
    rooms_at: usize,
    rooms_n: usize,
    room_segs: Vec<[P2; 2]>,
    room_bands: Vec<[f32; 2]>,
    /// Every fare gate lane (the order of the GP_LANE / GP_WIDE pieces over the F_GATES
    /// features), closed until the game opens one.
    pub gates: Vec<GateLane>,
    /// What the climbing street exits of elevated stations put on the street: their flights and
    /// low landings as solid boxes (corners, top) for the street's collision (`World` adds them).
    pub street: Vec<([P2; 4], f32)>,
    /// Whose each space is (as long as `spaces` once the stations are built; what the game adds
    /// later has none), the transfer signs, the belts and the links (crate::station_links).
    pub tags: Vec<SpaceTag>,
    pub signs: Vec<TransferSign>,
    pub belts: Vec<Belt>,
    pub links: Vec<LinkInfo>,
    /// A rebuild of the wall grids going on a few grids at a time (`rebuild_step`); the grids
    /// before it stay in use until it is done.
    rebuild: Option<Rebuild>,
    /// Planned stations (crate::station_shape): what each is built of, the low walls beside their
    /// rides and round their columns (segment, height band), the lanes of their gate lines (by the
    /// feature's number), and the space each wall belongs to.
    pub shapes: Vec<crate::station_shape::Built>,
    pub(crate) walks: crate::station_shape::Walks,
    pub(crate) guards: Vec<([P2; 2], [f32; 2])>,
    pub(crate) gate_lanes: Vec<(usize, usize)>,
    /// Planned stations' floors between two storeys (their kind is a stair landing's).
    pub(crate) mids: Vec<usize>,
    pub wall_of: Vec<u32>,
    /// Planned stations' walls under a flight that leaves a floor over their heads: its space, the
    /// two ends and the flight's underside there.
    pub under_walls: Vec<(usize, P2, P2, f32, f32)>,
    /// Whose each feature and belt is, while the stations are laid.
    pub(crate) feature_tags: Vec<SpaceTag>,
    pub(crate) belt_tags: Vec<SpaceTag>,
}

/// The wall grids being rebuilt: the runs of height bins that share one set of segments, and
/// the grids made so far (`Underground::rebuild_step`).
struct Rebuild {
    /// Height bins (from `top` down), and the segment entries sorted into them so far.
    n: usize,
    top: f32,
    scanned: usize,
    /// Per run: its first and last bin (once every entry is sorted).
    runs: Option<Vec<(usize, usize)>>,
    /// Per bin: the segment entries (levels 0, 1, then the rooms, numbered in that order) whose
    /// run of bins starts there, and those whose run ended at the bin before.
    starts: Vec<Vec<u32>>,
    ends: Vec<Vec<u32>>,
    /// The entries in the bins up to `applied` (exclusive), in order.
    active: std::collections::BTreeSet<u32>,
    applied: usize,
    next: usize,
    /// The grid of run `next` while it is filled a part at a time.
    part: Option<GridPart>,
    grids: Vec<SegGrid>,
    bin_grid: Vec<usize>,
}

/// A big wall grid being made: its segments counted into their cells, then filled in.
struct GridPart {
    build: crate::cellgrid::CellGridBuild,
    mn: P2,
    cell: f32,
    w: usize,
    h: usize,
    sg: Vec<[P2; 2]>,
    tp: Vec<f32>,
    /// Segments gone over: counted up to sg.len(), then filled up to 2 sg.len().
    at: usize,
}
/// Segments of a wall grid gone over at once (a bigger grid is counted and filled in parts).
const REBUILD_CHUNK: usize = 8000;
/// Segment bands sorted into their bins at once.
const SCAN_CHUNK: usize = 25000;

/// The cells [x0, x1, z0, z1] of a grid from mn, `cell` apart, that segment s spans (as
/// SegGrid's index lists them).
fn seg_cells(s: &[P2; 2], mn: P2, cell: f32) -> [usize; 4] {
    let x0 = ((s[0][0].min(s[1][0]) - mn[0]) / cell).floor().max(0.0) as usize;
    let x1 = ((s[0][0].max(s[1][0]) - mn[0]) / cell).floor().max(0.0) as usize;
    let z0 = ((s[0][1].min(s[1][1]) - mn[1]) / cell).floor().max(0.0) as usize;
    let z1 = ((s[0][1].max(s[1][1]) - mn[1]) / cell).floor().max(0.0) as usize;
    [x0, x1, z0, z1]
}

/// The height bins (of `n`, from BIN_TOP down) whose walker a wall of band b can stop, inclusive
/// (first > last for none). Bin k holds b when b[0] < hi + BODY_HI and b[1] > lo + BODY_LO (hi,
/// lo the bin's top and bottom): true for k up to some last bin by the first test, from some
/// first bin by the second. So every band is in one run of bins, and the set of segments of a
/// bin only changes where a band's run starts or ends.
fn bin_span(b: &[f32; 2], n: usize, top: f32) -> (usize, usize) {
    if n == 0 {
        return (1, 0);
    }
    let hi_of = |k: usize| top - k as f32 * BIN;
    let in_hi = |k: usize| b[0] < hi_of(k) + BODY_HI;
    let in_lo = |k: usize| b[1] > hi_of(k) - BIN + BODY_LO;
    // last bin passing the first test (each test made exactly as a bin-by-bin scan makes it)
    let guess = ((top + BODY_HI - b[0]) / BIN).floor();
    let mut k1 = guess.clamp(-1.0, n as f32 - 1.0) as i64;
    while k1 >= 0 && !in_hi(k1 as usize) {
        k1 -= 1;
    }
    while k1 + 1 < n as i64 && in_hi((k1 + 1) as usize) {
        k1 += 1;
    }
    // first bin passing the second test
    let guess = ((top - BIN + BODY_LO - b[1]) / BIN).floor() + 1.0;
    let mut k0 = guess.clamp(0.0, n as f32) as i64;
    while k0 < n as i64 && !in_lo(k0 as usize) {
        k0 += 1;
    }
    while k0 > 0 && in_lo((k0 - 1) as usize) {
        k0 -= 1;
    }
    if k1 < k0 { (1, 0) } else { (k0 as usize, k1 as usize) }
}

/// Flat floors by 16 m cell, for `floor_below` over many points.
struct FloorIndex {
    cells: FastMap<(i32, i32), Vec<u32>>,
}
const FLOOR_CELL: f32 = 16.0;

/// Wall grids per walker height: from BIN_TOP (or over the highest floor of an elevated station,
/// `Underground::top_bin`) down past the deepest floor, BIN apart.
const BIN_TOP: f32 = 0.5;
const BIN: f32 = 0.5;
/// About how many cells a wall grid may have (its cells grow where its walls spread far).
const GRID_CELLS: f32 = 12000.0;
/// What of a walker a wall can stop: from knee height to above the head (m over the feet).
const BODY_LO: f32 = 0.5;
const BODY_HI: f32 = 1.75;
/// Rise of a street flight over the floor it stands on below which nobody walks beneath it (a
/// body's height and the 0.3 m slab, as `push_wall` bands the flight's sides).
const FLIGHT_HEAD: f32 = BODY_HI + 0.3;
const ANY: [f32; 2] = [f32::NEG_INFINITY, f32::INFINITY];

impl Default for Underground {
    fn default() -> Self {
        Underground {
            spaces: Vec::new(),
            walls: Vec::new(),
            features: Vec::new(),
            exit_runs: Vec::new(),
            exit_paths: Vec::new(),
            road_doors: Vec::new(),
            grids: Vec::new(),
            bin_grid: Vec::new(),
            bin_top: BIN_TOP,
            empty: SegGrid::from_segments(&[], &[], 12.0),
            pits: Vec::new(),
            index: SpaceIndex::default(),
            segs: [Vec::new(), Vec::new()],
            tops: [Vec::new(), Vec::new()],
            bands: [Vec::new(), Vec::new()],
            rooms_at: 0,
            rooms_n: 0,
            room_segs: Vec::new(),
            room_bands: Vec::new(),
            gates: Vec::new(),
            street: Vec::new(),
            tags: Vec::new(),
            signs: Vec::new(),
            belts: Vec::new(),
            links: Vec::new(),
            rebuild: None,
            shapes: Vec::new(),
            walks: Default::default(),
            guards: Vec::new(),
            gate_lanes: Vec::new(),
            mids: Vec::new(),
            wall_of: Vec::new(),
            under_walls: Vec::new(),
            feature_tags: Vec::new(),
            belt_tags: Vec::new(),
        }
    }
}

pub(crate) fn rect_between(a: P2, b: P2, half_w: f32, y: f32, kind: u8, level: u8, ext: f32) -> Space {
    let d = [b[0] - a[0], b[1] - a[1]];
    let l = (d[0] * d[0] + d[1] * d[1]).sqrt().max(1e-3);
    Space { c: [(a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5], yaw: d[0].atan2(d[1]), hx: half_w, hz: l * 0.5 + ext, y0: y, y1: y, clear: H_CONCOURSE, kind, level, open_start: false, outline: None }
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
        "구로디지털단지" => "구로디지털",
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

/// A platform recorded shallower than this (elevated: a negative depth, 당산 -11.27, 대림 -18.55;
/// at grade: 신답 0.3) has no underground route; until the game builds elevated and surface
/// stations it gets a placeholder box at its line's usual depth (route source "placeholder").
pub const ABOVE_GRADE_BELOW: f32 = 4.0;

fn line_form(name: &str, line: u8) -> (f32, bool, u8) {
    if let Some(b) = box_row(name, line).filter(|b| !b.levels.is_empty()) {
        let (_, side, floors) = station_record(name, line).unwrap_or((0.0, false, 0));
        return (-b.levels[b.levels.len() - 1].0, b.side.unwrap_or(side), floors);
    }
    match station_record(name, line) {
        Some((d, side, _)) if d < ABOVE_GRADE_BELOW => (platform_y(line), side, 0),
        Some((d, side, floors)) => (-d, side, floors),
        None => (platform_y(line), false, 0),
    }
}

/// How a box's platform is reached from its top level (where the street exits land).
#[derive(Clone, Copy, Debug, PartialEq)]
pub enum Climb {
    /// One flight (with an escalator beside it on an island) at each end, through a well.
    Direct,
    /// One long inclined flight and escalator at each end, in a tunnel from the top level to the
    /// platform's end, past the floors no passenger stands on (이대: one 20 m escalator).
    Incline,
    /// Passenger levels between the top and the platform (halls, the gate level, landings): one
    /// flight between each two, a well or an incline by its rise (충정로 Line 5: B1, B2, B4, B5).
    Levels(u8),
}

/// What a passenger level of a station is for (see station_route.rs).
#[derive(Clone, Copy, Debug, PartialEq)]
pub enum Role {
    /// Where the street exits land, outside the gates.
    Entry,
    /// A further hall outside the gates, below the entry level.
    Hall,
    /// The fare gates (when it is the top level, the exits land on it too).
    Gate,
    /// A hall or landing below the gates (in the paid area), or an inferred transit landing.
    Landing,
    Platform,
}

impl Role {
    pub fn name(self) -> &'static str {
        match self {
            Role::Entry => "entry",
            Role::Hall => "hall",
            Role::Gate => "gate",
            Role::Landing => "landing",
            Role::Platform => "platform",
        }
    }
}

/// One passenger level: floor height (m, negative below the street), basement floor (0 when not
/// known), role, and whether its depth or existence is inferred rather than taken from a source.
#[derive(Clone, Copy, Debug)]
pub struct Level {
    pub y: f32,
    pub floor: u8,
    pub role: Role,
    pub inferred: bool,
}

/// The passenger levels of one line's box, top (street exits) to bottom (platform).
///
/// The box is built from it: every level from the top down to the gate level (or the transfer
/// level, where that is deeper) is a full hall over the whole box, stacked one under another and
/// joined by flights at the box's ends (outside the gates) or in its middle (inside them); below
/// the deepest full hall the flights descend over the platform's ends, turning on a landing at
/// every further level (LANDING spaces). Each flight is a well up to WELL_RISE, else an incline.
#[derive(Clone, Debug)]
pub struct Route {
    pub levels: Vec<Level>,
    /// The level transfer passages to the station's other lines attach to.
    pub transfer: usize,
    pub source: &'static str,
    pub confidence: &'static str,
}

impl Route {
    pub fn top(&self) -> f32 {
        self.levels[0].y
    }
    pub fn platform(&self) -> f32 {
        self.levels[self.levels.len() - 1].y
    }
    /// Index of the gate level.
    pub fn gate(&self) -> usize {
        self.levels.iter().position(|l| l.role == Role::Gate).unwrap_or(0)
    }
    /// Index of the deepest full hall (see Route).
    pub fn deepest_hall(&self) -> usize {
        self.gate().max(self.transfer).min(self.levels.len() - 2)
    }
    pub fn climb(&self) -> Climb {
        match self.levels.len() {
            2 if self.top() - self.platform() <= WELL_RISE => Climb::Direct,
            2 => Climb::Incline,
            n => Climb::Levels((n - 2) as u8),
        }
    }
    /// The same route with its platform `d` m deeper (a transfer box moved a storey down).
    pub fn deeper(&self, d: f32) -> Route {
        let mut r = self.clone();
        let n = r.levels.len();
        r.levels[n - 1].y -= d;
        r
    }
}

/// Form of a flight between two consecutive levels: "well" (a stair and escalator opening
/// through the floor above all along) up to WELL_RISE of rise, else "incline" (one long escalator
/// and stair in a tunnel that passes the floors between without stopping).
pub fn flight_form(rise: f32) -> &'static str {
    if rise <= WELL_RISE {
        "well"
    } else {
        "incline"
    }
}

/// Horizontal run of a platform flight: a short one at the pitch of a stair, a longer one at an
/// escalator's 30 degrees (1.75; an incline's tunnel at exactly 30 degrees, 1.732).
pub fn flight_run(rise: f32) -> f32 {
    rise * if rise > WELL_RISE {
        1.732
    } else if rise > 6.6 {
        1.75
    } else {
        2.0
    }
}

/// Gate level of a box with no route in the table: one storey (the fallback rule's B2 rise,
/// station_route.py) above the platform, and no shallower than this.
const FALLBACK_RISE: f32 = 4.6;
const FALLBACK_TOP: f32 = -4.0;

/// The passenger route of a line's box whose platform floor is `yp`: the generated table's
/// (station_route.rs: the 구내도 research, the lift heights, or the fitted fallback rule) with its
/// platform at `yp`, else the fallback rule (the gate level FALLBACK_RISE above the platform).
pub fn route_for(name: &str, line: u8, yp: f32) -> Route {
    // (an elevated station: the concourse one storey under the platform, over the road)
    if let Some(a) = above_form(name, line) {
        return Route {
            levels: vec![Level { y: a.yc, floor: 0, role: Role::Gate, inferred: true }, Level { y: a.yp, floor: 0, role: Role::Platform, inferred: false }],
            transfer: 0,
            source: "elevated (concourse a storey under the platform, estimated)",
            confidence: "low",
        };
    }
    let role = |c: u8| match c {
        0 => Role::Entry,
        1 => Role::Hall,
        2 => Role::Gate,
        3 => Role::Landing,
        _ => Role::Platform,
    };
    if let Some(b) = box_row(name, line).filter(|b| !b.levels.is_empty()) {
        let mut levels: Vec<Level> = b.levels.iter().enumerate().map(|(i, l)| Level { y: -l.0, floor: i as u8 + 1, role: role(l.1), inferred: false }).collect();
        let n = levels.len();
        levels[n - 1].y = yp;
        return Route { levels, transfer: b.transfer, source: "interchange table (station_links.rs)", confidence: "medium" };
    }
    let k = depth_key(name);
    if let Some(r) = crate::station_route::STATION_ROUTE.iter().find(|r| r.0 == line && depth_key(r.1) == k) {
        let mut levels: Vec<Level> = r.2.iter().map(|l| Level { y: -l.1, floor: l.0, role: role(l.2), inferred: l.3 }).collect();
        let n = levels.len();
        levels[n - 1].y = yp;
        // (a platform recorded shallower than the table's levels above it: keep a storey clear)
        if levels.len() >= 2 && levels[n - 2].y - yp >= 2.0 {
            return Route { levels, transfer: r.3 as usize, source: r.4, confidence: r.5 };
        }
    }
    let top = (yp + FALLBACK_RISE).min(FALLBACK_TOP).max(yp + 2.0);
    // (an elevated or surface station's placeholder box: nothing of it is real)
    let (source, confidence, real) = match station_record(name, line) {
        Some((d, _, _)) if d < 0.0 => ("placeholder (elevated)", "placeholder", false),
        Some((d, _, _)) if d < ABOVE_GRADE_BELOW => ("placeholder (at grade)", "placeholder", false),
        Some(_) => ("fallback", "low", true),
        None => ("fallback", "low", false),
    };
    Route {
        levels: vec![Level { y: top, floor: 0, role: Role::Gate, inferred: true }, Level { y: yp, floor: 0, role: Role::Platform, inferred: !real }],
        transfer: 0,
        source,
        confidence,
    }
}

/// Route of a station box (its line and platform floor as box_form gives them).
fn box_route(m: &MapData, st: &crate::data::Station) -> Route {
    let name = m.names.get(st.name as usize).map_or("", |n| n.as_str());
    route_for(name, box_line(m, st), box_form(m, st).0)
}

/// Head room under a floor that a planned flight goes through on its way up: the floor is open
/// from where the treads are nearer to it than this.
pub(crate) const THROUGH_HEAD: f32 = 2.4;

/// How far below the floor at its top a platform flight opens into that floor (see WELL_RISE).
pub fn well_depth(s: &Space) -> f32 {
    if (s.y1 - s.y0).abs() <= WELL_RISE {
        f32::INFINITY
    } else {
        WELL_HEAD
    }
}

/// The same for a planned station's flights, whatever they rise: the slab over a flight ends where
/// there is no more headroom under it, as over a real one.
pub(crate) const PLAN_WELL: f32 = 3.0;

/// Nodes of one name within this many metres are one station (시청's Line 1 and 2 nodes
/// stand 316 m apart, joined by a long transfer passage); farther, two stations.
const SAME_STATION: f32 = 350.0;

/// Lines the game builds platforms for.
fn line_built(l: u8) -> bool {
    (1..=9).contains(&l) || (30..=33).contains(&l)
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
        // (신분당선 and 수인·분당선 run under the lines they cross here; no record of their depths: estimates)
        32 => -21.0,
        33 => -18.5,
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
    let fwd = -Y_FIRST_FLIGHT * 2.0 - ENT_OPEN_LEN * 0.5 + EXIT_LANDING + 0.3;
    let mid = (fwd - back) * 0.5;
    Space { c: [e.x + sn * mid, e.z + cs * mid], yaw: e.yaw, hx: 1.8 + ENT_WALL, hz: (fwd + back) * 0.5, y0: 0.0, y1: 0.0, clear: 0.0, kind: 255, level: 0, open_start: false, outline: None }
}

/// Two oriented rectangles overlap (separating axes).
pub fn rects_overlap(a: &Space, b: &Space) -> bool {
    // Far apart (beyond the circles round both, a hair wider): no overlap, without the corners.
    let reach = a.hx.hypot(a.hz) + b.hx.hypot(b.hz) + 0.01;
    let (dx, dz) = (a.c[0] - b.c[0], a.c[1] - b.c[1]);
    if dx * dx + dz * dz > reach * reach {
        return false;
    }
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

/// Where the sign of an exit's number hangs: on the canopy's front fascia, facing who comes along
/// the pavement (kta-datatool writes them so; web/src/render/entrance.ts has the fascia).
fn exit_sign_at(e: &Entrance) -> (P2, f32) {
    let o = ENT_OPEN_LEN * 0.5 + 0.9;
    ([e.x - e.yaw.sin() * o, e.z - e.yaw.cos() * o], e.yaw + std::f32::consts::PI)
}

/// Which sign belongs to which exit number, while the exits still stand where the tiles have them.
pub fn learn_exit_signs(m: &mut MapData) {
    let mut out: Vec<(u8, u16)> = Vec::new();
    for e in m.entrances.iter().filter(|e| e.exit_no > 0) {
        let (p, _) = exit_sign_at(e);
        for s in m.signs.iter().filter(|s| s.mount == 0 && !s.vertical && (s.y - 3.06).abs() < 0.05 && dist2([s.x, s.z], p) < 0.09) {
            if !out.contains(&(e.exit_no, s.label)) {
                out.push((e.exit_no, s.label));
            }
        }
    }
    m.exit_labels = out;
}

/// The exit signs hung anew over the exits as they stand now: turned from a neighbour, or moved to
/// where a station's plan has them (their signs stayed behind and showed their backs).
pub fn hang_exit_signs(m: &mut MapData) {
    if m.exit_labels.is_empty() {
        return;
    }
    // (an exit on to a road off the ground: on the front of its doorway)
    let doors: Vec<(usize, P2, P2, f32)> = m.plans.iter().flat_map(|p| p.exits.iter().map(move |&(i, q, k)| (i, &p.list[q].exits[k]))).filter_map(|(i, x)| x.door().map(|d| (i, d.0, d.1, d.3))).collect();
    let MapData { signs, exit_labels, entrances, .. } = m;
    signs.retain(|s| !exit_labels.iter().any(|q| q.1 == s.label));
    for (i, e) in entrances.iter().enumerate() {
        if let Some(&(_, label)) = exit_labels.iter().find(|q| q.0 == e.exit_no) {
            let (mut p, yaw) = exit_sign_at(e);
            let mut y = 3.06;
            if let Some(d) = doors.iter().find(|d| d.0 == i) {
                p = [d.1[0] + d.2[0] * 0.1, d.1[1] + d.2[1] * 0.1];
                y = d.3 + 3.15;
            }
            signs.push(crate::data::Sign { x: p[0], y, z: p[1], yaw, w: 1.9, h: 0.6, label, vertical: false, mount: 0 });
        }
    }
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

/// Where passages meet a box's top hall: the middle of each end, and each long side a little past
/// the gate lines (SIDE_MOUTH_Z for the generic box).
fn box_mouths(f: &Space, hx: f32, bp: &BoxPlan) -> Vec<P2> {
    let (a, b) = (bp.gz[0] + SIDE_MOUTH_Z - GATE_Z, bp.gz[1] + SIDE_MOUTH_Z - GATE_Z);
    vec![f.world([0.0, -bp.hz[0]]), f.world([0.0, bp.hz[1]]), f.world([-hx, -a]), f.world([hx, -a]), f.world([-hx, b]), f.world([hx, b])]
}

/// Station frame: a zero-size space used for its local/world transforms.
pub fn frame(c: P2, yaw: f32) -> Space {
    Space { c, yaw, hx: 0.0, hz: 0.0, y0: 0.0, y1: 0.0, clear: 0.0, kind: 255, level: 0, open_start: false, outline: None }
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
#[derive(Clone)]
pub(crate) struct Hall {
    pub(crate) f: Space,
    pub(crate) hx: f32,
    pub(crate) z0: f32,
    pub(crate) z1: f32,
    /// Line 2 box: fixed mouths at the ends and sides. Empty = passages meet the long side
    /// squarely wherever they arrive (the AREX hall).
    pub(crate) mouths: Vec<P2>,
    /// Floor of the top level (where the street passages arrive) and of the level transfer
    /// passages attach to.
    pub(crate) y: f32,
    pub(crate) ty: f32,
    /// Gate lines along the axis: at -gz[0] and +gz[1] (GATE_Z, or where the drawing's platform
    /// stairs put them).
    pub(crate) gz: [f32; 2],
    /// Its line and station (index into the map's names), and the platform under it: floor, half
    /// length, side platforms or an island.
    pub(crate) line: u8,
    pub(crate) name: u16,
    pub(crate) yp: f32,
    pub(crate) half: f32,
    pub(crate) side: bool,
    /// Floor of a hall inside the gates (the transfer level, or the gate level where transfers
    /// leave from above it), and where the hall is in two halves.
    pub(crate) py: f32,
    /// Floor of its gates.
    pub(crate) gy: f32,
    pub(crate) gap: Option<[f32; 2]>,
}

/// Floor of a route's paid hall the transfers leave from.
fn paid_floor(r: &Route) -> f32 {
    r.levels[r.transfer.max(r.gate()).min(r.deepest_hall())].y
}

/// How one box is laid out along its axis: the platform's half length, the gate lines, the top
/// hall's ends (both as distances from the frame's middle, towards -z and +z), and the platform
/// flights where the station's drawing gives them. `BoxPlan::generic` is the generator's own
/// layout (GATE_Z, a 124 m hall, flights 22 m out from the middle).
#[derive(Clone, Debug)]
struct BoxPlan {
    half_len: f32,
    gz: [f32; 2],
    hz: [f32; 2],
    /// Platform flights from the deepest hall down to the platform (a direct or inclined climb
    /// only): middle along the axis, lane side across it (-1 / +1, side platforms), +1 where up
    /// runs towards +z. Empty: the generator's flights.
    wells: Vec<(f32, f32, f32)>,
    /// Between these two places along the axis there is no hall (it is in two halves).
    gap: Option<[f32; 2]>,
    /// How much further out than the generator's the flights stand (towards -z, +z), where they
    /// come down by landings.
    out: [f32; 2],
}

impl BoxPlan {
    fn generic(half_len: f32) -> BoxPlan {
        BoxPlan { half_len, gz: [GATE_Z; 2], hz: [62.0; 2], wells: Vec::new(), gap: None, out: [0.0; 2] }
    }
    /// The concourse rectangle's middle along the axis and half length.
    fn hall_mid(&self) -> (f32, f32) {
        ((self.hz[1] - self.hz[0]) * 0.5, (self.hz[0] + self.hz[1]) * 0.5)
    }
}

/// Stations whose drawing the game follows only in part, because the whole of it left a street
/// stair or passage that cannot be walked (examples/stairwalk.rs: a stair stuck on a hall wall, a
/// landing cut off from every hall) where the game's simplified exits meet the real hall:
/// (line, station as depth_key spells it, 1 = the platform's place, axis and length only (the
/// generator's own flights, gates and hall), 0 = not at all).
const PLAN_LIMIT: &[(u8, &str, u8)] = &[
    (2, "신도림", 0),
    (2, "을지로입구", 1),
    (2, "합정", 0),
    (3, "불광", 1),
    (4, "명동", 0),
];

/// Cars of a line's trains (the platform holds at least that many 20 m cars).
pub(crate) fn line_cars(line: u8) -> f32 {
    match line {
        5 | 7 => 8.0,
        8 => 6.0,
        _ => 10.0,
    }
}

/// The station's drawing (station_plan.rs, from the 서울교통공사 역사 도면), if it has one:
/// the platform's middle and axis, and the box's layout along the axis for its route. Flights
/// are taken from the drawing only where one flight joins the deepest hall to the platform; the
/// gate lines then stand 2.5 m past the outermost flight (never closer than 12 m to the middle)
/// and the hall reaches 18 m past them (the ticket machines and side mouths fit), or as far as
/// the drawing's concourse runs over the platform (at most 10 m past its ends).
fn drawn_for(name: &str, line: u8, r: &Route, side: bool) -> Option<(P2, f32, bool, BoxPlan)> {
    let k = depth_key(name);
    let row = crate::station_plan::STATION_PLAN.iter().find(|p| p.0 == line && depth_key(p.1) == k)?;
    let limit = PLAN_LIMIT.iter().find(|p| p.0 == line && p.1 == k).map_or(2, |p| p.2);
    if limit == 0 {
        return None;
    }
    let cars = line_cars(line);
    let half_len = row.5.clamp(cars * 10.0 + 0.5, cars * 10.0 + 9.5);
    // (the drawing's platform form where its doors and stairs show it, else the depth table's)
    let island = match row.6 {
        0 => false,
        1 => true,
        _ => !side,
    };
    let mut bp = BoxPlan { half_len, ..BoxPlan::generic(half_len) };
    let lv = &r.levels;
    let h = r.deepest_hall();
    if limit >= 2 && lv.len() - 1 - h == 1 {
        let run = flight_run(lv[h].y - lv[h + 1].y);
        let reach = half_len - 2.0 - run * 0.5;
        let mut wells: Vec<(f32, f32, f32)> = Vec::new();
        for w in row.9 {
            let (z, x, len, up) = (w.0, w.1, w.2, w.3 as f32);
            // (an island's flights stand between the screen doors, a side platform's outside)
            let on = if island { x.abs() < row.7 * 0.5 + 1.0 } else { x.abs() > row.7 * 0.5 - 1.0 };
            if len < 4.0 || !on || reach < 0.0 {
                continue;
            }
            let zc = z.clamp(-reach, reach);
            let lane = if island { 0.0 } else { x.signum() };
            if wells.iter().any(|o| o.1 == lane && (o.0 - zc).abs() < run + 1.5) {
                continue;
            }
            wells.push((zc, lane, up));
        }
        if !wells.is_empty() {
            let lo = wells.iter().map(|w| w.0 - run * 0.5).fold(f32::MAX, f32::min);
            let hi = wells.iter().map(|w| w.0 + run * 0.5).fold(f32::MIN, f32::max);
            // (flights between the gate level and a deeper hall stand in the middle, inside)
            let mid = (0..h).filter(|&i| i >= r.gate()).map(|i| flight_run(lv[i].y - lv[i + 1].y) * 0.5 + 2.0).fold(0.0f32, f32::max);
            let gz = [(-lo + 2.5).max(12.0).max(mid), (hi + 2.5).max(12.0).max(mid)];
            let (dz0, dz1) = if row.8[1] > row.8[0] { (-row.8[0], row.8[1]) } else { (62.0, 62.0) };
            let cap = half_len + 10.0;
            bp.hz = [(gz[0] + 18.0).max(dz0.min(cap)), (gz[1] + 18.0).max(dz1.min(cap))];
            bp.gz = gz;
            bp.wells = wells;
        }
    }
    Some(([row.2, row.3], row.4, !island, bp))
}

/// The interchange table's own row for a line's box (station_links.rs).
fn box_row(name: &str, line: u8) -> Option<&'static BoxRow> {
    links::station_row(name)?.boxes.iter().find(|b| b.line == line)
}

/// A `Kind::Drop` flight: its middle across the elevated hall, its head along it, half width, and
/// run per metre of rise (30 degrees).
const DROP_X: f32 = 3.0;
const DROP_TOP: f32 = 11.0;
const DROP_HW: f32 = 1.7;
const DROP_PITCH: f32 = 1.75;

/// The landing at the foot of a `Kind::Drop` flight, as a hall the passage on to line b leaves
/// from by its sides.
pub(crate) fn drop_foot(a: &Hall, b: &Hall) -> Hall {
    let hz = 5.0;
    let c = a.f.world([DROP_X, DROP_TOP - (a.y - b.py) * DROP_PITCH - hz]);
    Hall { f: frame(c, a.f.yaw), hx: DROP_HW, z0: -hz, z1: hz, mouths: Vec::new(), y: b.py, ty: b.py, gz: [hz; 2], half: hz, side: false, py: b.py, gy: b.py + 1.0, gap: None, ..a.clone() }
}

/// The interchange table lays the links of this line's box (none of the plain passages then).
fn row_links(name: &str, line: u8) -> bool {
    links::station_row(name).is_some_and(|s| s.links.iter().enumerate().any(|(i, l)| (l.a == line || l.b == line) && (l.kind != Kind::Passage || links::link_path(s.name, i).is_some())))
}

/// The hall street exit e goes down to: `near`, or where the interchange table says which line's
/// concourse the exit of that number belongs to, that line's.
fn exit_hall(m: &MapData, halls: &[Hall], e: &Entrance, near: usize) -> usize {
    let Some(h) = halls.get(near) else { return near };
    let row = m.names.get(h.name as usize).and_then(|n| links::station_row(n));
    let line = row.and_then(|r| r.exits.iter().find(|x| x.1.contains(&e.exit_no))).map(|x| x.0);
    line.and_then(|l| halls.iter().position(|o| o.name == h.name && o.line == l && o.y <= 0.0 && dist2(o.f.c, h.f.c) < 600.0 * 600.0)).unwrap_or(near)
}

/// Lines of an interchange the map has no node for (its row's `nodes`), added to its stations
/// where the map has the station at all. Returns how many were added.
pub fn add_missing_lines(m: &mut MapData) -> usize {
    let mut add = Vec::new();
    for row in links::STATION_LINKS.iter().filter(|r| !r.nodes.is_empty()) {
        for &(line, x, z, yaw) in row.nodes {
            let same: Vec<&crate::data::Station> = m.stations.iter().filter(|s| m.names.get(s.name as usize).is_some_and(|n| depth_key(n) == row.name) && dist2([s.x, s.z], [x, z]) < 600.0 * 600.0).collect();
            if let Some(s) = same.first().filter(|_| !same.iter().any(|s| s.line == line)) {
                add.push(crate::data::Station { x, z, yaw, line, name: s.name });
            }
        }
    }
    let n = add.len();
    m.stations.extend(add);
    n
}

/// The box's place, axis, form and layout where its drawing (`drawn_for`) or the interchange table
/// gives any; `base`: the place, axis and platform half length it has otherwise.
fn plan_for(name: &str, line: u8, r: &Route, side: bool, base: (P2, f32, f32)) -> Option<(P2, f32, bool, BoxPlan)> {
    let drawn = drawn_for(name, line, r, side);
    let Some(row) = box_row(name, line) else { return drawn };
    let (mut c, mut yaw, mut side, mut bp) = drawn.unwrap_or((base.0, base.1, side, BoxPlan::generic(base.2)));
    if let Some(a) = row.at {
        (c, yaw) = ([a[0], a[1]], a[2]);
    }
    side = row.side.unwrap_or(side);
    if row.half > 0.0 {
        bp.half_len = row.half;
    }
    if row.gz != [0.0; 2] {
        bp.gz = row.gz;
        bp.hz = [bp.hz[0].max(row.gz[0] + 18.0), bp.hz[1].max(row.gz[1] + 18.0)];
    }
    if row.hz != [0.0; 2] {
        bp.hz = row.hz;
    }
    if !row.wells.is_empty() {
        bp.wells = row.wells.to_vec();
    }
    bp.out = row.out;
    if row.gap != [0.0; 2] {
        bp.gap = Some(row.gap);
    }
    Some((c, yaw, side, bp))
}


// ------------------------------------------------------------------ elevated stations
//
// Stations whose platform stands over the street (역사심도정보 gives a negative depth: 2호선
// 당산 -11.27 m, 대림 -18.55 m) are built where they really are, on the elevated line
// (docs/implementation-plan.md 2026-12-18 (64)): the platform at its recorded height over the
// viaduct's centreline, the concourse (맞이방) one storey under it over the road, flights up from
// the paid middle of the concourse to each platform, and every street exit a stair that climbs
// from the pavement to a landing at the concourse floor, with a covered bridge (a passage at
// that height) on to the concourse. They are spaces like the underground's: the walker goes up a
// street stair as down one (`stair_entry`), and the same walls, gates, trains and screen doors
// work there. The renderer draws them in the open (render/aboveground.ts).

/// Feature of an elevated station's box: x, platform floor, z, yaw, a = concourse floor,
/// b = 1 + 4 for side platforms.
pub const F_ABOVE: f32 = 7.0;
/// Concourse floor under an elevated platform (one storey, the platform flight's rise). ESTIMATED:
/// the stations' floor heights are not published; 3-storey stations (street, 맞이방, 승강장).
pub const ABOVE_STOREY: f32 = 5.6;
/// Concourse half width (across the viaduct) and the gate lines (from its middle). The concourse
/// runs under the platform's length less ABOVE_CC_SHORT at each end (OSM's footprint of 당산's
/// structure is the platform's length: the storey under it is the station's).
pub const ABOVE_CC_HX: f32 = 10.0;
pub const ABOVE_CC_SHORT: f32 = 4.0;
pub const ABOVE_GZ: f32 = 15.0;
/// Stations whose exits past a number serve another line underground (당산: 1-6 Line 2, 7-13
/// Line 9, itwiki): those keep their stairs down.
pub const ABOVE_EXITS: &[(&str, u8)] = &[("당산", 6)];
/// The railway's track level (its deck under the ballast: crate::railway, render/railway.ts,
/// whose rail heads stand 0.46 m over it) under an elevated platform's floor: the rail heads
/// then meet station.ts's, 0.905 m under the floor.
pub const RAIL_BELOW: f32 = 1.365;
/// Flat viaduct either side of an elevated station's middle before it eases to the line's level
/// (the trains brake in and pull out level: subwaytrain.ts RUN, 167 m, and half a train more).
pub const ABOVE_FLAT: f32 = 280.0;

/// An elevated station's form: platform floor, concourse floor (m over the street), side platforms.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Above {
    pub yp: f32,
    pub yc: f32,
    pub side: bool,
}

/// The station's elevated form, where its record puts the platform over the street.
pub fn above_form(name: &str, line: u8) -> Option<Above> {
    match station_record(name, line) {
        Some((d, side, _)) if d < 0.0 => Some(Above { yp: -d, yc: -d - ABOVE_STOREY, side }),
        _ => None,
    }
}

/// Middle and axis of an elevated station's platform: between the two elevated tracks nearest
/// its node (OSM maps each track of the double line as its own way), along them; the axis
/// folded as the boxes' are (sin >= 0). None where no elevated track passes within 25 m.
pub fn above_axis(m: &MapData, p: P2) -> Option<(P2, f32)> {
    let mut best: Vec<(f32, P2, P2)> = Vec::new();
    for t in &m.tracks {
        if t.kind != crate::data::track::SUBWAY {
            continue;
        }
        let mut tb: Option<(f32, P2, P2)> = None;
        for w in t.pts.windows(2) {
            let (c, _) = closest_on_segment(p, w[0], w[1]);
            let d = dist2(c, p).sqrt();
            let l = dist2(w[0], w[1]).sqrt();
            if d < 25.0 && l > 1.0 && tb.map_or(true, |b| d < b.0) {
                tb = Some((d, c, [(w[1][0] - w[0][0]) / l, (w[1][1] - w[0][1]) / l]));
            }
        }
        best.extend(tb);
    }
    best.sort_by(|a, b| a.0.partial_cmp(&b.0).unwrap());
    let first = *best.first()?;
    let mut c = first.1;
    if let Some(o) = best.iter().skip(1).find(|o| (o.2[0] * first.2[0] + o.2[1] * first.2[1]).abs() > 0.95 && dist2(o.1, first.1) < 14.0 * 14.0 && dist2(o.1, first.1) > 1.0) {
        c = [(c[0] + o.1[0]) * 0.5, (c[1] + o.1[1]) * 0.5];
    }
    let mut yaw = first.2[0].atan2(first.2[1]);
    if yaw.sin() < 0.0 {
        yaw += std::f32::consts::PI;
    }
    Some((c, yaw.rem_euclid(std::f32::consts::TAU)))
}

/// Every elevated station of the map: (middle, axis, form, line, name index).
pub fn above_stations(m: &MapData) -> Vec<(P2, f32, Above, u8, u16)> {
    let mut v: Vec<(P2, f32, Above, u8, u16)> = Vec::new();
    for s in &m.stations {
        let name = m.names.get(s.name as usize).map_or("", |n| n.as_str());
        let Some(a) = above_form(name, box_line(m, s)) else { continue };
        if v.iter().any(|o| o.4 == s.name && o.3 == s.line) {
            continue;
        }
        if let Some((c, yaw)) = above_axis(m, [s.x, s.z]) {
            v.push((c, yaw, a, s.line, s.name));
        }
    }
    v
}

/// The elevated stations' platforms: (middle, axis, half length).
pub fn above_platforms(m: &MapData) -> Vec<(P2, f32, f32)> {
    above_stations(m).iter().map(|(c, yaw, _, line, _)| (*c, *yaw, line_cars(*line) * 10.0 + 2.0)).collect()
}

/// Rail level over the street at p near an elevated station (its platform's less RAIL_BELOW, flat
/// ABOVE_FLAT either side of its middle along the axis, within 15 m of it), if any.
pub fn above_rail(st: &[(P2, f32, Above, u8, u16)], p: P2) -> Option<f32> {
    st.iter().find_map(|(c, yaw, a, _, _)| {
        let l = frame(*c, *yaw).local(p);
        (l[0].abs() < 15.0 && l[1].abs() <= ABOVE_FLAT).then_some(a.yp - RAIL_BELOW)
    })
}

/// The map's footprints of elevated stations' structures (OSM draws 당산's as one long building
/// in the road's median): taken off the map, as the station is built from its own spaces and
/// drawn on its viaduct (render/aboveground.ts). A footprint goes when it holds the platform's
/// middle, or its middle lies over the platform (12 m either side of the axis, the platform's
/// length and 10 m more) with most of its corners. Returns how many went.
pub fn strip_above_buildings(m: &mut MapData) -> usize {
    let st = above_stations(m);
    if st.is_empty() {
        return 0;
    }
    let before = m.buildings.len();
    m.buildings.retain(|b| {
        if b.pts.len() < 3 {
            return true;
        }
        let n = b.pts.len() as f32;
        let mid = [b.pts.iter().map(|p| p[0]).sum::<f32>() / n, b.pts.iter().map(|p| p[1]).sum::<f32>() / n];
        !st.iter().any(|(c, yaw, _, line, _)| {
            let f = frame(*c, *yaw);
            let hz = line_cars(*line) * 10.0 + 12.0;
            let over = |p: P2| {
                let l = f.local(p);
                l[0].abs() < 12.0 && l[1].abs() < hz
            };
            crate::geom::point_in_polygon(*c, &b.pts) || (over(mid) && b.pts.iter().filter(|p| over(**p)).count() as f32 >= n * 0.6)
        })
    });
    before - m.buildings.len()
}

/// Points every 8 m along the metro's tracks in the open (OSM gives a straight viaduct as one
/// segment hundreds of metres long), so the rail level can hold flat over an elevated station's
/// platform, ease off past it and run on its own grade over the land's bumps (crate::raillevel).
/// Returns how many points were added.
pub fn densify_above_tracks(m: &mut MapData) -> usize {
    let mut added = 0;
    for t in m.tracks.iter_mut() {
        if t.kind != crate::data::track::SUBWAY || t.pts.len() < 2 {
            continue;
        }
        let mut out: Vec<P2> = vec![t.pts[0]];
        for w in t.pts.windows(2) {
            let n = (dist2(w[0], w[1]).sqrt() / 8.0).ceil().max(1.0) as usize;
            for i in 1..n {
                let u = i as f32 / n as f32;
                out.push([w[0][0] + (w[1][0] - w[0][0]) * u, w[0][1] + (w[1][1] - w[0][1]) * u]);
                added += 1;
            }
            out.push(w[1]);
        }
        t.pts = out;
    }
    added
}

/// A viaduct pier under an elevated station's concourse (crate::railway's, on the axis): it
/// carries the concourse slab on a cap as wide as the concourse instead of the deck on its own.
/// Returns the level the pier's top is drawn to (its cap meets the slab's underside) and the
/// cap's half width.
pub fn above_pier(st: &[(P2, f32, Above, u8, u16)], p: P2) -> Option<(f32, f32)> {
    st.iter().find_map(|(c, yaw, a, line, _)| {
        let l = frame(*c, *yaw).local(p);
        let hz = line_cars(*line) * 10.0 + 2.0 - ABOVE_CC_SHORT;
        (l[0].abs() < 12.0 && l[1].abs() <= hz + 2.0).then_some((a.yc + 1.0, ABOVE_CC_HX))
    })
}

/// A street exit's climb to an elevated concourse at y: its flights' count, rise and run.
fn up_flights(y: f32) -> (usize, f32, f32) {
    let n = if y <= EXIT_FLIGHT_RISE + 0.6 { 1 } else { (y / EXIT_FLIGHT_RISE).ceil() as usize };
    let rise = y / n as f32;
    (n, rise, rise * 2.0)
}

/// Ground plan of an up exit laid along `yaw` from its entrance: the stair and its landings as
/// (middle, along, half sizes) rectangles at street level (a switchback past one flight).
pub fn up_footprint(e: &Entrance, yaw: f32, y: f32, turn: f32) -> Vec<Space> {
    let (n, _, run) = up_flights(y);
    let (sn, cs) = yaw.sin_cos();
    let (az, ax) = ([sn, cs], [cs, -sn]);
    let foot = [e.x - az[0] * ENT_OPEN_LEN * 0.5, e.z - az[1] * ENT_OPEN_LEN * 0.5];
    let lane = 2.0 * (ENT_HALF_W + ENT_WALL);
    let len = if n == 1 { run + EXIT_LANDING } else { run + EXIT_LANDING };
    let wide = if n == 1 { ENT_HALF_W + ENT_WALL } else { ENT_HALF_W + ENT_WALL + lane * 0.5 };
    let side = if n == 1 { 0.0 } else { turn * lane * 0.5 };
    let c = [foot[0] + az[0] * len * 0.5 + ax[0] * side, foot[1] + az[1] * len * 0.5 + ax[1] * side];
    vec![Space { c, yaw, hx: wide, hz: len * 0.5, y0: 0.0, y1: 0.0, clear: 0.0, kind: 255, level: 0, open_start: false, outline: None }]
}

/// The way an up exit's stair runs: along the street it stands by, towards its station's
/// concourse where that is clear, keeping off every carriageway, building and other exit's stair
/// (sampled every metre over its ground plan). Returns the yaw and the switchback's side.
fn up_yaw(m: &MapData, i: usize, hall: &Hall, taken: &[Space]) -> (f32, f32) {
    let e = &m.entrances[i];
    let p = [e.x, e.z];
    let pi = std::f32::consts::PI;
    // the nearest street (a carriageway or a footway) gives the way along the pavement
    let mut road_dir: Option<f32> = None;
    let mut rbest = 30.0f32;
    let carriage = |k: u8| matches!(k & 0x7f, crate::data::road::PRIMARY | crate::data::road::SECONDARY | crate::data::road::TERTIARY | crate::data::road::RESIDENTIAL | crate::data::road::SERVICE | crate::data::road::LINK | crate::data::road::BUS);
    for r in &m.roads {
        if !carriage(r.kind) {
            continue;
        }
        for w in r.pts.windows(2) {
            let (c, _) = closest_on_segment(p, w[0], w[1]);
            let d = dist2(c, p).sqrt() - r.width * 0.5;
            if d < rbest {
                rbest = d;
                road_dir = Some((w[1][0] - w[0][0]).atan2(w[1][1] - w[0][1]));
            }
        }
    }
    let mut cands: Vec<f32> = Vec::new();
    if let Some(a) = road_dir {
        cands.extend([a, a + pi]);
    }
    cands.extend([e.yaw, e.yaw + pi, e.yaw + pi * 0.5, e.yaw - pi * 0.5]);
    // carriageways and buildings near the exit
    let near = |q: P2, r: f32| (q[0] - p[0]).abs() < r && (q[1] - p[1]).abs() < r;
    let roads: Vec<(P2, P2, f32)> = m
        .roads
        .iter()
        .filter(|r| carriage(r.kind))
        .flat_map(|r| r.pts.windows(2).filter(|w| near(w[0], 120.0) || near(w[1], 120.0)).map(move |w| (w[0], w[1], r.width * 0.5 + 0.4)))
        .collect();
    let blds: Vec<&crate::data::Building> = m.buildings.iter().filter(|b| b.pts.iter().any(|q| near(*q, 80.0))).collect();
    let y = hall.y;
    let mut best = (f32::MAX, e.yaw, 1.0f32);
    for (ci, &yaw) in cands.iter().enumerate() {
        for turn in [1.0f32, -1.0] {
            let fp = up_footprint(e, yaw, y, turn);
            let mut cost = ci as f32 * 0.5;
            for s in &fp {
                let (nx, nz) = ((s.hx * 2.0).ceil() as i32, (s.hz * 2.0).ceil() as i32);
                for a in 0..=nx {
                    for b in 0..=nz {
                        let q = s.world([-s.hx + 2.0 * s.hx * a as f32 / nx.max(1) as f32, -s.hz + 2.0 * s.hz * b as f32 / nz.max(1) as f32]);
                        if roads.iter().any(|(a0, a1, h)| {
                            let (c, _) = closest_on_segment(q, *a0, *a1);
                            dist2(c, q) < h * h
                        }) {
                            cost += 100.0;
                        }
                        if blds.iter().any(|b| crate::geom::point_in_polygon(q, &b.pts)) {
                            cost += 30.0;
                        }
                        if taken.iter().any(|t| t.contains(q, 0.3)) {
                            cost += 60.0;
                        }
                    }
                }
            }
            // the landing's end towards the concourse: the passage from it goes on, not back over
            // the flights (no one could walk under its slab where they climb)
            let (sn, cs) = yaw.sin_cos();
            let end = s_end(e, sn, cs, y, turn);
            cost += hall.dist(end) * 0.2;
            let (knee, j) = hall.ways(end)[0];
            let first = if dist2(knee, end) > 0.25 { knee } else { j };
            if (first[0] - end[0]) * sn + (first[1] - end[1]) * cs < -0.5 {
                cost += 40.0;
            }
            if std::env::var_os("KTA_DEBUG_UP").is_some() {
                eprintln!("up exit {} ({:.0}, {:.0}) yaw {yaw:.2} turn {turn}: cost {cost:.1} end {end:?} first {first:?}", e.exit_no, e.x, e.z);
            }
            if cost < best.0 {
                best = (cost, yaw.rem_euclid(std::f32::consts::TAU), turn);
            }
            if up_flights(y).0 == 1 {
                break;
            }
        }
    }
    (best.1, best.2)
}

/// Where an up exit's landing ends (the passage to the hall starts there): past the last flight,
/// which runs up the way the first does when their count is odd, back beside it when even.
fn s_end(e: &Entrance, sn: f32, cs: f32, y: f32, turn: f32) -> P2 {
    let (n, _, run) = up_flights(y);
    let foot = [e.x - sn * ENT_OPEN_LEN * 0.5, e.z - cs * ENT_OPEN_LEN * 0.5];
    let lane = turn * 2.0 * (ENT_HALF_W + ENT_WALL);
    if n % 2 == 1 {
        [foot[0] + sn * (run + EXIT_LANDING), foot[1] + cs * (run + EXIT_LANDING)]
    } else {
        [foot[0] - sn * EXIT_LANDING + cs * lane, foot[1] - cs * EXIT_LANDING - sn * lane]
    }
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
        self.joint_at(p, None)
    }

    /// `joint`, arriving above the hall at `x` across its axis instead of where p is.
    fn joint_at(&self, p: P2, x: Option<f32>) -> (P2, P2) {
        if !self.mouths.is_empty() {
            let m = *self.mouths.iter().min_by(|a, b| dist2(**a, p).partial_cmp(&dist2(**b, p)).unwrap()).unwrap();
            let l = self.f.local(p);
            let ml = self.f.local(m);
            return (self.f.world([l[0], ml[1]]), m);
        }
        let l = self.f.local(p);
        let mut z = l[1].clamp(self.z0 + 3.0, self.z1 - 3.0);
        if z > -(self.gz[0] + 4.0) && z < self.gz[1] + 4.0 {
            z = if z < (self.gz[1] - self.gz[0]) * 0.5 { -(self.gz[0] + 4.5) } else { self.gz[1] + 4.5 };
        }
        let g = if z < 0.0 { self.gz[0] } else { self.gz[1] };
        let mach = g + MACH_Z - GATE_Z;
        if (z.abs() - mach).abs() < 3.2 && l[0] < 0.0 {
            z = z.signum() * (mach - 3.6);
        }
        let side = if l[0] < 0.0 { -self.hx } else { self.hx };
        if l[0].abs() <= self.hx {
            // Arrives above the hall: straight along the axis (at x: over to it first).
            let Some(x) = x else {
                let j = self.f.world([l[0], z]);
                return (j, j);
            };
            return (self.f.world([x, l[1]]), self.f.world([x, z]));
        }
        (self.f.world([l[0], z]), self.f.world([side, z]))
    }
}

impl Underground {
    /// Top of the first wall-grid height bin: BIN_TOP, or over the highest floor (an elevated
    /// station's platform) so a walker there meets its walls.
    fn top_bin(&self) -> f32 {
        let hi = self.spaces.iter().map(|s| s.y0.max(s.y1)).fold(f32::MIN, f32::max);
        if hi <= BIN_TOP - 0.5 {
            BIN_TOP
        } else {
            BIN_TOP + ((hi + 1.0 - BIN_TOP) / BIN).ceil() * BIN
        }
    }

    /// An elevated station's box (see F_ABOVE): the concourse over the road, the platform over it,
    /// the flights between in the paid middle (side platforms: one up to each, the two running
    /// up opposite ways; an island: one at each side of the middle, with an escalator), the gate
    /// lines and ticket machines.
    fn above_hall(&mut self, c: P2, yaw: f32, a: &Above, line: u8, name: u16) -> Hall {
        let f = frame(c, yaw);
        let pi = std::f32::consts::PI;
        let half_len = line_cars(line) * 10.0 + 2.0;
        self.features.extend_from_slice(&[F_STATION, c[0], a.yp, c[1], yaw, line as f32, name as f32]);
        self.features.extend_from_slice(&[F_ABOVE, c[0], a.yp, c[1], yaw, a.yc, 1.0 + if a.side { 4.0 } else { 0.0 }]);
        let cc_hz = half_len - ABOVE_CC_SHORT;
        self.spaces.push(Space { c, yaw, hx: ABOVE_CC_HX, hz: cc_hz, y0: a.yc, y1: a.yc, clear: H_CONCOURSE, kind: CONCOURSE, level: 0, open_start: false, outline: None });
        let hx = if a.side { SIDE_HALF_W } else { PLATFORM_HALF_W };
        self.spaces.push(Space { c, yaw, hx, hz: half_len, y0: a.yp, y1: a.yp, clear: H_PLATFORM, kind: PLATFORM, level: 1, open_start: false, outline: None });
        let run = flight_run(a.yp - a.yc);
        if a.side {
            for (sx, up) in [(-1.0f32, 1.0f32), (1.0, -1.0)] {
                let syaw = if up > 0.0 { yaw } else { yaw + pi };
                self.bank(&f, sx * (SIDE_HALF_W - 1.2), 0.0, syaw, run, a.yc, a.yp, true);
            }
        } else {
            for sgn in [-1.0f32, 1.0] {
                let syaw = if sgn > 0.0 { yaw } else { yaw + pi };
                self.bank(&f, 0.0, sgn * (run * 0.5 + 1.0), syaw, run, a.yc, a.yp, false);
            }
        }
        self.gates(&f, [ABOVE_GZ; 2], ABOVE_CC_HX, a.yc);
        // passages meet the ends and the long sides (past the gates, and every 30 m on)
        let sx = ABOVE_CC_HX;
        let mut mouths = vec![f.world([0.0, -cc_hz]), f.world([0.0, cc_hz])];
        let mut g = ABOVE_GZ + 5.0;
        while g < cc_hz - 4.0 {
            for (x, z) in [(-sx, -g), (sx, -g), (-sx, g), (sx, g)] {
                mouths.push(f.world([x, z]));
            }
            g += 30.0;
        }
        Hall { f, hx: ABOVE_CC_HX, z0: -cc_hz, z1: cc_hz, mouths, y: a.yc, ty: a.yc, gz: [ABOVE_GZ; 2], line, name, yp: a.yp, half: half_len, side: a.side, gy: a.yc, py: a.yc, gap: None }
    }

    /// Builds the map's stations: the Line 2 box nearest the map origin and, when the map has
    /// one close by, the AREX / Gyeongui-Jungang hall with the transfer passage between; then
    /// one box for every other station that street entrances can reach.
    pub fn new(m: &MapData) -> Underground {
        let (mut u, halls) = Underground::halls(m);
        if !halls.is_empty() {
            u.lay_plans(m);
            u.entrances(m, &halls);
            u.build_walls();
        } else {
            u.tag(SpaceTag::default());
        }
        u
    }

    /// Turns about the street stairs that would run down into a hall's paid area (past its gate
    /// lines) where the other way does not: the stair then lands outside the gates. The map
    /// gives where an exit stands; which way its stair runs is the game's estimate. Call before
    /// anything is built from the entrances. Returns how many were turned.
    pub fn settle_against_halls(m: &mut MapData) -> usize {
        add_missing_lines(m);
        let (_, halls) = Underground::halls(m);
        let paid = |e: &Entrance| {
            let r = entrance_rect(e);
            halls.iter().filter(|h| h.y <= 0.0).any(|h| {
                let c = h.f.world([0.0, (h.gz[1] - h.gz[0]) * 0.5]);
                rects_overlap(&r, &Space { c, yaw: h.f.yaw, hx: h.hx, hz: (h.gz[0] + h.gz[1]) * 0.5 + 0.3, ..frame(c, h.f.yaw) })
            })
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
        // Exits of elevated stations climb: which they are (nearest to an elevated hall) and
        // which way each one's stair runs.
        m.up_exits.clear();
        let mut taken: Vec<Space> = Vec::new();
        for i in 0..m.entrances.len() {
            let p = [m.entrances[i].x, m.entrances[i].z];
            let Some(h) = (0..halls.len()).min_by(|a, b| halls[*a].dist(p).partial_cmp(&halls[*b].dist(p)).unwrap()) else { continue };
            if halls[h].y <= 0.0 || halls[h].dist(p) > REACH {
                continue;
            }
            // (an exit of the station's underground line)
            let hc = halls[h].f.c;
            let sname = m.stations.iter().min_by(|a, b| dist2([a.x, a.z], hc).partial_cmp(&dist2([b.x, b.z], hc)).unwrap()).map_or("", |s| m.names.get(s.name as usize).map_or("", |n| n.as_str()));
            if ABOVE_EXITS.iter().any(|(n, last)| depth_key(sname) == *n && m.entrances[i].exit_no > *last) {
                continue;
            }
            let (yaw, turn) = up_yaw(m, i, &halls[h], &taken);
            taken.extend(up_footprint(&m.entrances[i], yaw, halls[h].y, turn));
            m.up_exits.push(crate::data::UpExit { i, yaw, y: halls[h].y, turn });
        }
        turned
    }

    /// The station boxes, halls, platforms and transfer passages (everything but the exits).
    pub(crate) fn halls(m: &MapData) -> (Underground, Vec<Hall>) {
        let mut u = Underground::default();
        let first = |ok: &dyn Fn(&crate::data::Station) -> bool| m.stations.iter().filter(|s| ok(s)).min_by(|a, b| (a.x * a.x + a.z * a.z).partial_cmp(&(b.x * b.x + b.z * b.z)).unwrap());
        // (a map with a ground-level station and none of Line 2: any other station's box first)
        let Some(st) = first(&|s| s.line == 2).or_else(|| if crate::station_surface::yards(m).is_empty() { None } else { first(&|_| true) }) else {
            return (u, Vec::new());
        };
        let mut c = [st.x, st.z];
        // Track axis, folded so "along" points roughly east (stable naming of the ends).
        let mut yaw = st.yaw;
        if yaw.sin() < 0.0 {
            yaw += std::f32::consts::PI;
        }
        let (yp, mut side, _) = box_form(m, st);
        let route = box_route(m, st);
        let mut bp = BoxPlan::generic(PLATFORM_HALF_LEN);
        if let Some((pc, py, ps, b)) = plan_for(m.names.get(st.name as usize).map_or("", |n| n.as_str()), box_line(m, st), &route, side, (c, yaw, PLATFORM_HALF_LEN)) {
            (c, yaw, side, bp) = (pc, py, ps, b);
        }
        // (an elevated station: its own box on the viaduct)
        let first_above = above_form(m.names.get(st.name as usize).map_or("", |n| n.as_str()), box_line(m, st)).and_then(|a| above_axis(m, [st.x, st.z]).map(|x| (a, x)));
        if let Some((_, (ac, ayaw))) = first_above {
            (c, yaw) = (ac, ayaw);
        }
        let station = frame(c, yaw);
        let at = |x: f32, z: f32| station.world([x, z]);

        // The top hall (where the street passages arrive), the halls under it, and the platform.
        let cc_half = [11.0, 62.0];
        let mut halls = if let Some((a, _)) = first_above {
            vec![u.above_hall(c, yaw, &a, box_line(m, st), st.name)]
        } else {
            u.features.extend_from_slice(&[F_STATION, c[0], yp, c[1], yaw, st.line as f32, st.name as f32]);
            let (hm, hh) = bp.hall_mid();
            let top = Space { c: at(0.0, hm), yaw, hx: cc_half[0], hz: hh, y0: route.top(), y1: route.top(), clear: H_CONCOURSE, kind: CONCOURSE, level: 0, open_start: false, outline: None };
            u.spaces.push(top.clone());
            u.platform_for(&station, &bp, cc_half[0], &top, &route, side);
            let mouths = box_mouths(&station, cc_half[0], &bp);
            vec![Hall { f: station.clone(), hx: cc_half[0], z0: -bp.hz[0], z1: bp.hz[1], mouths, y: route.top(), ty: route.levels[route.transfer].y, gz: bp.gz, line: box_line(m, st), name: st.name, yp, half: bp.half_len, side, gy: route.levels[route.gate()].y, py: paid_floor(&route), gap: bp.gap }]
        };
        u.tag(SpaceTag { line: box_line(m, st), name: st.name + 1, ..SpaceTag::default() });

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
            let aname = m.names.get(a.name as usize).map_or("", |n| n.as_str());
            let (ayp, mut aside, _) = line_form(aname, a.line);
            let ar_route = route_for(aname, a.line, ayp);
            let mut abp = BoxPlan::generic(AR_PLATFORM_HALF_LEN);
            let mut ac = ac;
            if let Some((c2, y2, s2, b2)) = plan_for(aname, a.line, &ar_route, aside, (ac, ayaw, AR_PLATFORM_HALF_LEN)) {
                (ac, ayaw, aside, abp) = (c2, y2, s2, b2);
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
            // its recorded (or estimated, RAIL_DEPTH) depth and route; the climb keeps within the
            // hall's middle whatever the depth
            let atop = Space { c: cc, yaw: ayaw, hx: AR_HALF_W, hz: (z1 - z0) * 0.5, y0: ar_route.top(), y1: ar_route.top(), clear: H_CONCOURSE, kind: CONCOURSE, level: 0, open_start: false, outline: None };
            u.spaces.push(atop.clone());
            u.features.extend_from_slice(&[F_STATION, ac[0], ayp, ac[1], ayaw, a.line as f32, a.name as f32]);
            u.platform_for(&af, &abp, AR_HALF_W, &atop, &ar_route, aside);
            u.tag(SpaceTag { line: a.line, name: a.name + 1, ..SpaceTag::default() });
            let hall = Hall { f: af.clone(), hx: AR_HALF_W, z0, z1, mouths: Vec::new(), y: ar_route.top(), ty: ar_route.levels[ar_route.transfer].y, gz: abp.gz, line: a.line, name: a.name, yp: ayp, half: abp.half_len, side: aside, gy: ar_route.levels[ar_route.gate()].y, py: paid_floor(&ar_route), gap: abp.gap };
            // Transfer passage (환승통로): from the Line 2 box end nearest the hall, out along
            // the Line 2 axis, then across to the hall's side.
            let ends = [at(0.0, -bp.hz[0]), at(0.0, bp.hz[1])];
            let m0 = *ends.iter().min_by(|p, q| hall.dist(**p).partial_cmp(&hall.dist(**q)).unwrap()).unwrap();
            let out = station.local(m0)[1].signum();
            let stub = at(0.0, out * (bp.hz[if out < 0.0 { 0 } else { 1 }] + 14.0));
            let (knee, j) = hall.joint(stub);
            if first_above.is_none() && !row_links(aname, a.line) {
                u.passage(&[m0, stub, knee, j], halls[0].ty, hall.ty, &[]);
                u.tag(SpaceTag { line: halls[0].line, to: a.line, usage: links::USE_TRANSFER, name: a.name + 1, ..SpaceTag::default() });
            }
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
            let pline = box_line(m, p);
            let pname = m.names.get(p.name as usize).map_or("", |n| n.as_str());
            let above = above_form(pname, pline).and_then(|a| above_axis(m, pc).map(|x| (a, x)));
            let f = if let Some((a, (ac, ayaw))) = above {
                // an elevated station: its own box on the viaduct
                pyaw = ayaw;
                let h = u.above_hall(ac, ayaw, &a, pline, p.name);
                let f = h.f.clone();
                halls.push(h);
                f
            } else {
                let (mut pyp, mut pside, _) = box_form(m, p);
                let mut proute = box_route(m, p);
                // (홍대입구's Line 30 has a platform and no hall of its own in the interchange table:
                // where a light map leaves out the lines it shares one with, its line's usual box)
                if proute.levels.len() < 2 {
                    pyp = platform_y(pline);
                    proute = route_for("", pline, pyp);
                }
                // (the station's drawing, where there is one, places and lays out the box)
                let mut pbp = BoxPlan::generic(PLATFORM_HALF_LEN);
                let mut pc = pc;
                if let Some((c2, y2, s2, b2)) = plan_for(pname, pline, &proute, pside, (pc, pyaw, PLATFORM_HALF_LEN)) {
                    (pc, pyaw, pside, pbp) = (c2, y2, s2, b2);
                }
                let f = frame(pc, pyaw);
                u.features.extend_from_slice(&[F_STATION, pc[0], pyp, pc[1], pyaw, pline as f32, p.name as f32]);
                let (hm, hh) = pbp.hall_mid();
                let ptop = Space { c: f.world([0.0, hm]), yaw: pyaw, hx: cc_half[0], hz: hh, y0: proute.top(), y1: proute.top(), clear: H_CONCOURSE, kind: CONCOURSE, level: 0, open_start: false, outline: None };
                u.spaces.push(ptop.clone());
                u.platform_for(&f, &pbp, cc_half[0], &ptop, &proute, pside);
                let mouths = box_mouths(&f, cc_half[0], &pbp);
                halls.push(Hall { f: f.clone(), hx: cc_half[0], z0: -pbp.hz[0], z1: pbp.hz[1], mouths, y: proute.top(), ty: proute.levels[proute.transfer].y, gz: pbp.gz, line: pline, name: p.name, yp: pyp, half: pbp.half_len, side: pside, gy: proute.levels[proute.gate()].y, py: paid_floor(&proute), gap: pbp.gap });
                f
            };
            let first = halls.len() - 1;
            u.tag(SpaceTag { line: pline, name: p.name + 1, ..SpaceTag::default() });

            // The station's other lines (환승역): each its own platform under its own node, at
            // its line's depth, with a transfer passage at concourse level to the first hall.
            // A node of the same name farther off than SAME_STATION is another station of that
            // name (신촌 on the Gyeongui-Jungang line): a hall of its own with its own exits.
            let name = m.names.get(p.name as usize).map_or("", |n| n.as_str());
            let mut lines: Vec<(u8, &crate::data::Station)> = Vec::new();
            for q in nodes.iter().copied() {
                if (line_built(q.line) || box_row(name, q.line).is_some()) && q.line != pline && !lines.iter().any(|l| l.0 == q.line) {
                    lines.push((q.line, q));
                }
            }
            lines.sort_by_key(|l| rank(l.0));
            for (ql, q) in lines {
                let qn = [q.x, q.z];
                let apart = dist2(qn, [p.x, p.z]).sqrt();
                if apart > SAME_STATION {
                    let nq = m.entrances.iter().filter(|e| dist2([e.x, e.z], qn) < 300.0 * 300.0).count();
                    if nq < 2 || halls.iter().any(|h| h.dist(qn) < 170.0) {
                        continue;
                    }
                }
                // One node for both lines: its axis, unless the line's own track crosses it (공덕
                // 5 and 6 meet at right angles under the junction); then its own, from its node.
                let fold = |a: f32| (a.rem_euclid(std::f32::consts::PI) - pyaw.rem_euclid(std::f32::consts::PI)).abs();
                let crossing = apart < 40.0 && q.yaw != 0.0 && {
                    let d = fold(q.yaw);
                    d.min(std::f32::consts::PI - d) > 0.5
                };
                let mut qyaw = if apart < 40.0 && !crossing { pyaw } else { q.yaw };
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
                let (qy0, mut qside, _) = line_form(name, ql);
                let qroute = route_for(name, ql, qy0);
                // Where its node is the first hall's own (one node for both lines), beside it;
                // where the station's drawing has the line, its platform's place first.
                let mut base = if apart < 40.0 && !crossing { f.world([cc_half[0] + AR_HALF_W + 14.0, 0.0]) } else { qn };
                if let Some((c2, y2, s2, _)) = plan_for(name, ql, &qroute, qside, (base, qyaw, PLATFORM_HALF_LEN)) {
                    (base, qyaw, qside) = (c2, y2, s2);
                }
                let qbp = |r: &Route| plan_for(name, ql, r, qside, (base, qyaw, PLATFORM_HALF_LEN)).map_or(BoxPlan::generic(PLATFORM_HALF_LEN), |x| x.3);
                let bf = frame(base, qyaw);
                // Try the node first, then along its line and to either side, until the
                // platform and its stairs keep clear of the platforms, stairs and landings
                // already dug; only where none of those does, a storey deeper than recorded.
                let hall_at = |qc: P2, r: &Route, bp: &BoxPlan| {
                    let (hm, hh) = bp.hall_mid();
                    Space { c: frame(qc, qyaw).world([0.0, hm]), yaw: qyaw, hx: cc_half[0], hz: hh, y0: r.top(), y1: r.top(), clear: H_CONCOURSE, kind: CONCOURSE, level: 0, open_start: false, outline: None }
                };
                // Try the node first, then along its line and to either side, until the box's
                // platform, stairs, landings and halls keep clear of those already dug (halls
                // only where they would cut through another's floors at a different height);
                // only where none of those does, the platform a storey deeper than recorded, and
                // at last without the halls' check.
                // (where the interchange table gives the platform's place, there and nowhere else)
                let mut placed = box_row(name, ql).and_then(|b| b.at).map(|_| (base, qroute.clone()));
                'tries: for (deeper, halls_too) in [(0.0f32, true), (6.5, true), (0.0, false), (6.5, false)] {
                    if placed.is_some() {
                        break;
                    }
                    // (farther spots last, before a deeper platform: 여의도's Line 9 box beside Line 5's)
                    for (ox, oz) in [(0.0, 0.0), (0.0, 40.0), (0.0, -40.0), (24.0, 0.0), (-24.0, 0.0), (0.0, 75.0), (0.0, -75.0), (24.0, 40.0), (-24.0, -40.0), (0.0, 110.0), (0.0, -110.0), (48.0, 0.0), (-48.0, 0.0), (48.0, 75.0), (-48.0, -75.0), (0.0, 150.0), (0.0, -150.0)] {
                        let r = qroute.deeper(deeper);
                        let qc = bf.world([ox, oz]);
                        let qf = frame(qc, qyaw);
                        let mut t = Underground::default();
                        let bp = qbp(&r);
                        let qtop = hall_at(qc, &r, &bp);
                        t.spaces.push(qtop.clone());
                        t.platform_for(&qf, &bp, cc_half[0], &qtop, &r, qside);
                        let clash = t.spaces.iter().any(|a| u.spaces.iter().any(|b| dug_clash(a, b, halls_too)));
                        if !clash {
                            if std::env::var_os("KTA_DEBUG_PLACE").is_some() {
                                eprintln!("place {name} line {ql}: deeper {deeper} halls {halls_too} offset ({ox}, {oz})");
                            }
                            placed = Some((qc, r));
                            break 'tries;
                        }
                    }
                }
                let Some((qc, r)) = placed else { continue };
                let qy = r.platform();
                let qf = frame(qc, qyaw);
                u.features.extend_from_slice(&[F_STATION, qc[0], qy, qc[1], qyaw, ql as f32, p.name as f32]);
                let bp = qbp(&r);
                let qtop = hall_at(qc, &r, &bp);
                u.spaces.push(qtop.clone());
                u.platform_for(&qf, &bp, cc_half[0], &qtop, &r, qside);
                u.tag(SpaceTag { line: ql, name: p.name + 1, ..SpaceTag::default() });
                let qh = Hall { f: qf, hx: cc_half[0], z0: -bp.hz[0], z1: bp.hz[1], mouths: Vec::new(), y: r.top(), ty: r.levels[r.transfer].y, gz: bp.gz, line: ql, name: p.name, yp: qy, half: bp.half_len, side: qside, gy: r.levels[r.gate()].y, py: paid_floor(&r), gap: bp.gap };
                // the station's hall nearest the new one (not under another line's hall to reach it)
                let src = (first..halls.len()).min_by(|a, b| halls[*a].dist(qc).partial_cmp(&halls[*b].dist(qc)).unwrap()).unwrap();
                // (no passage yet from an elevated hall down to an underground one: TODO, 당산 2-9)
                if !row_links(name, ql) && apart <= SAME_STATION && halls[src].y <= 0.0 && halls[src].dist(qc) > 0.0 && qh.dist(halls[src].f.c) > 0.0 {
                    // 환승통로: out of that hall towards the other, then into it squarely; from
                    // the one's transfer level to the other's, sloping where they differ
                    // (beside the middle where it would cut into a flight or landing there)
                    // (the exits' stairs come after; those of one flight have no other way to be laid)
                    let feet: Vec<Space> = if (halls[src].ty - qh.ty).abs() < 0.05 { Vec::new() } else {
                        m.entrances.iter().flat_map(|e| {
                            let p = exit_probe(e);
                            let near = halls.iter().chain([&qh]).filter(|h| h.y <= 0.0).min_by(|a, b| a.dist(p).total_cmp(&b.dist(p)));
                            near.filter(|h| h.dist(p) <= REACH && exit_flights(h.y) == 1 && dist2(p, qc) < 400.0 * 400.0).map_or(Vec::new(), |h| straight_stair(e, h.y))
                        }).collect()
                    };
                    let (ns, nf) = (u.spaces.len(), u.features.len());
                    for slanted in [false, true] {
                        let (mut k1, j1) = halls[src].joint(qc);
                        let (a, b, l) = (qh.f.local(j1), qh.f.local(k1), dist2(j1, k1).sqrt().max(0.01));
                        let d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
                        // (a knee inside the other hall: the passage stops where it meets that hall,
                        // and goes in from there, not on over its platform flights)
                        let hw = if slanted { TRANSFER_HALF_W * (d[0].abs() + d[1].abs()).max(1.0) } else { TRANSFER_HALF_W };
                        let inside = |p: P2| {
                            let l = qh.f.local(p);
                            l[0].abs() <= qh.hx + hw && l[1] >= qh.z0 - hw && l[1] <= qh.z1 + hw
                        };
                        if inside(k1) && !inside(j1) {
                            let (mut lo, mut hi) = (0.0f32, 1.0f32);
                            for _ in 0..20 {
                                let t = (lo + hi) * 0.5;
                                if inside([j1[0] + (k1[0] - j1[0]) * t, j1[1] + (k1[1] - j1[1]) * t]) {
                                    hi = t;
                                } else {
                                    lo = t;
                                }
                            }
                            k1 = [j1[0] + (k1[0] - j1[0]) * lo, j1[1] + (k1[1] - j1[1]) * lo];
                        }
                        let hit = |a: P2, b: P2| {
                            let r = rect_between(a, b, TRANSFER_HALF_W, qh.ty, CORRIDOR, 0, TRANSFER_HALF_W);
                            u.spaces.iter().any(|o| matches!(o.kind, PLAT_STAIR | LANDING | EXIT_STAIR) && crosses(&r, o))
                        };
                        let (k2, j2) = [None, Some(qh.hx - 4.0), Some(4.0 - qh.hx)]
                            .into_iter()
                            .map(|x| qh.joint_at(k1, x))
                            .find(|&(k2, j2)| !hit(k1, k2) && !hit(k2, j2))
                            .unwrap_or_else(|| qh.joint(k1));
                        u.passage(&[j1, k1, k2, j2], halls[src].ty, qh.ty, &feet);
                        // Where the leg comes in at a slant and still at its own floor, the corners
                        // of its square end cut into the other hall (신도림): the knee farther out.
                        let bad = (ns..u.spaces.len()).any(|i| u.spaces[..ns].iter().any(|o| o.kind == CONCOURSE && cut_of(&u.spaces[i], o).is_some()));
                        if slanted || !bad {
                            break;
                        }
                        u.spaces.truncate(ns);
                        u.features.truncate(nf);
                    }
                    u.tag(SpaceTag { line: halls[src].line, to: ql, usage: links::USE_TRANSFER, name: p.name + 1, ..SpaceTag::default() });
                }
                halls.push(qh);
            }
        }
        u.guests(m, &mut halls);
        u.lay_links(m, &halls);
        // A platform's vault stops under the floors dug over it (another line's hall over the
        // track beds: 신도림).
        for i in 0..u.spaces.len() {
            let p = &u.spaces[i];
            if p.kind != PLATFORM || p.y0 > 0.0 {
                continue;
            }
            let wide = Space { hx: p.hx.max(SIDE_HALF_W), ..p.clone() };
            let over = u.spaces.iter().filter(|o| matches!(o.kind, CONCOURSE | CORRIDOR) && o.y0 == o.y1 && o.y0 > p.y0 + 3.4 && o.y0 < p.y0 + p.clear && rects_overlap(&wide, o)).map(|o| o.y0).fold(f32::MAX, f32::min);
            if over < f32::MAX {
                u.spaces[i].clear = (over - 0.4 - u.spaces[i].y0).max(3.0);
            }
        }
        (u, halls)
    }

    /// Street entrances: stairs from the canopy's open end down to the top level of the hall they
    /// serve, landing, passage to that hall. Up to EXIT_FLIGHT_RISE + 0.6 of depth one flight at
    /// 1:2 (the pavement opening is the same whatever follows); deeper, as few flights of equal rise
    /// (at most EXIT_FLIGHT_RISE) as reach it, a landing of EXIT_LANDING between each two. The
    /// flights after the first run straight on, or where that would cut into a platform flight,
    /// a landing, a transfer passage or another exit's stair, turn back beside the first (a
    /// U-turn on a landing as wide as both).
    fn entrances(&mut self, m: &MapData, halls: &[Hall]) {
        let u = self;
        // (the transfer passages: an exit's passage may open on to one at its floor)
        let sealed: Vec<Space> = u.spaces.iter().zip(&u.tags).filter(|(_, t)| t.usage == links::USE_TRANSFER && t.paid).map(|(s, _)| Space { hx: s.hx + 0.3, hz: s.hz + 0.3, ..s.clone() }).collect();
        let transfers: Vec<Space> = u.spaces.iter().zip(&u.tags).filter(|(s, t)| s.kind == CORRIDOR && s.y0 == s.y1 && !t.paid).map(|(s, _)| s.clone()).collect();
        // (the transfer passages inside the gates: no exit may open into one, at whatever height)
        let seals = |a: &Space| sealed.iter().any(|b| shares(a, b));
        // Stairs and landings first, so the passages can keep out from under the low end of
        // every flight (where no one could walk beneath it).
        // (where its stair ends, its hall, and the range of its own stair's spaces)
        let mut ends: Vec<Option<(P2, usize, std::ops::Range<usize>)>> = Vec::new();
        let mut flights: Vec<Space> = Vec::new();
        // the escalators as spaces (for the stairs to keep clear of them)
        let escalators: Vec<Space> = u
            .features
            .chunks(7)
            .filter(|f| f[0] == F_ESCALATOR)
            .map(|f| Space { c: [f[1], f[3]], yaw: f[4], hx: 1.15, hz: f[5] * 0.5, y0: f[2], y1: f[2] + f[6], clear: 3.0, kind: PLAT_STAIR, level: 1, open_start: false, outline: None })
            .collect();
        let go = |p: P2, d: P2, l: f32| [p[0] + d[0] * l, p[1] + d[1] * l];
        // Each exit's axes, open end, hall, landing floor and flights.
        let plan = |e: &crate::data::Entrance| {
            let (sn, cs) = e.yaw.sin_cos();
            let (az, ax) = ([sn, cs], [cs, -sn]);
            let top = [e.x - az[0] * ENT_OPEN_LEN * 0.5, e.z - az[1] * ENT_OPEN_LEN * 0.5];
            // the hall it serves: nearest to where a one-flight stair would land
            let probe = exit_probe(e);
            // (down to an underground hall: the elevated ones' exits climb, below)
            let h = (0..halls.len()).filter(|&i| halls[i].y <= 0.0).min_by(|a, b| halls[*a].dist(probe).partial_cmp(&halls[*b].dist(probe)).unwrap()).unwrap_or(0);
            let h = exit_hall(m, halls, e, h);
            // (a planned station has its own exits and no other)
            let reach = halls[h].y <= 0.0 && halls[h].dist(probe) <= REACH && !Underground::plan_has(m, halls[h].line, halls[h].name);
            let yb = if reach { halls[h].y } else { Y_FIRST_FLIGHT };
            (az, ax, top, h, reach, yb, exit_flights(yb))
        };
        // Where two exits' stairs laid straight on would meet (exits facing each other down a
        // street), both turn back on themselves first.
        let straight: Vec<Space> = m
            .entrances
            .iter()
            .map(|e| {
                let (az, _, top, _, _, yb, n) = plan(e);
                let l = -yb * 2.0 + EXIT_LANDING * n as f32;
                rect_between(top, go(top, az, l), ENT_HALF_W + ENT_WALL, 0.0, EXIT_STAIR, 0, 0.0)
            })
            .collect();
        for (ei, e) in m.entrances.iter().enumerate() {
            if u.lay_plan_exit(m, ei) {
                ends.push(None);
                continue;
            }
            if let Some(ux) = m.up_exits.iter().find(|x| x.i == ei) {
                // An elevated station's exit: flights up from the pavement (a switchback past the
                // first), a landing at the concourse floor, then the passage (a covered bridge).
                let p0 = [e.x, e.z];
                let h = (0..halls.len()).filter(|&i| halls[i].y > 0.0).min_by(|a, b| halls[*a].dist(p0).partial_cmp(&halls[*b].dist(p0)).unwrap()).unwrap();
                let yb = halls[h].y;
                let (n, rise, run) = up_flights(yb);
                let (sn, cs) = ux.yaw.sin_cos();
                let (az, ax) = ([sn, cs], [cs, -sn]);
                let foot = [e.x - az[0] * ENT_OPEN_LEN * 0.5, e.z - az[1] * ENT_OPEN_LEN * 0.5];
                let off = [ax[0] * ux.turn * (2.0 * (ENT_HALF_W + ENT_WALL)), ax[1] * ux.turn * (2.0 * (ENT_HALF_W + ENT_WALL))];
                let (mut p, mut d) = (foot, az);
                let mut path = vec![foot];
                let mut sp: Vec<Space> = Vec::new();
                for k in 0..n {
                    let ya = rise * k as f32;
                    if k > 0 {
                        let s = if k % 2 == 1 { 1.0 } else { -1.0 };
                        let c = go([p[0] + off[0] * s * 0.5, p[1] + off[1] * s * 0.5], d, EXIT_LANDING * 0.5 - 0.15);
                        sp.push(Space { c, yaw: d[0].atan2(d[1]), hx: ENT_HALF_W + ENT_WALL + 1.8, hz: EXIT_LANDING * 0.5 + 0.15, y0: ya, y1: ya, clear: H_CONCOURSE, kind: CORRIDOR, level: 0, open_start: false, outline: None });
                        let mid = go(p, d, EXIT_LANDING * 0.5);
                        path.extend([p, mid, [mid[0] + off[0] * s, mid[1] + off[1] * s]]);
                        p = [p[0] + off[0] * s, p[1] + off[1] * s];
                        d = [-d[0], -d[1]];
                    }
                    sp.push(Space { c: go(p, d, run * 0.5), yaw: d[0].atan2(d[1]), hx: ENT_HALF_W, hz: run * 0.5, y0: ya, y1: ya + rise, clear: 3.0, kind: EXIT_STAIR, level: 0, open_start: k == 0, outline: None });
                    p = go(p, d, run);
                }
                let mut land_end = go(p, d, EXIT_LANDING);
                sp.push(rect_between(p, land_end, 1.8, yb, CORRIDOR, 0, 0.3));
                path.extend([p, land_end]);
                // (where the way to the hall turns back, a step aside first: the passage then
                // runs beside the flights, not over them)
                let (knee, j) = halls[h].ways(land_end)[0];
                let first = if dist2(knee, land_end) > 0.25 { knee } else { j };
                if (first[0] - land_end[0]) * d[0] + (first[1] - land_end[1]) * d[1] < -0.5 {
                    let dx = [d[1], -d[0]];
                    let sg = if (halls[h].f.c[0] - land_end[0]) * dx[0] + (halls[h].f.c[1] - land_end[1]) * dx[1] >= 0.0 { 1.0 } else { -1.0 };
                    let a = go(land_end, d, -1.8);
                    let b = [a[0] + dx[0] * sg * (2.0 * (ENT_HALF_W + ENT_WALL) + 1.6), a[1] + dx[1] * sg * (2.0 * (ENT_HALF_W + ENT_WALL) + 1.6)];
                    sp.push(rect_between(a, b, 1.8, yb, CORRIDOR, 0, 0.3));
                    path.extend([a, b]);
                    land_end = b;
                }
                // On the street: the flights and the landings lower than a head are solid (the
                // first metre of the first flight is where one steps on).
                for q in &sp {
                    if q.y0.min(q.y1) > 2.6 {
                        continue;
                    }
                    let (l0, l1) = if q.open_start { (-q.hz + 1.0, q.hz) } else { (-q.hz, q.hz) };
                    let w = q.hx + if q.kind == EXIT_STAIR { ENT_WALL } else { 0.0 };
                    let cs = [q.world([-w, l0]), q.world([w, l0]), q.world([w, l1]), q.world([-w, l1])];
                    u.street.push((cs, q.y0.max(q.y1) + 1.1));
                }
                u.exit_paths.push(path);
                let own = u.spaces.len()..u.spaces.len() + sp.len();
                u.spaces.extend(sp);
                u.tag(SpaceTag { line: halls[h].line, usage: links::USE_EXIT, name: halls[h].name + 1, ..SpaceTag::default() });
                u.exit_runs.push([foot[0], foot[1], land_end[0], land_end[1], yb, 0.0]);
                ends.push(Some((land_end, h, own)));
                if e.exit_no > 0 {
                    u.features.extend_from_slice(&[F_EXIT_SIGN, land_end[0], yb + 2.55, land_end[1], d[0].atan2(d[1]) + std::f32::consts::PI, e.exit_no as f32, 0.0]);
                }
                continue;
            }
            let (az, ax, top, h, reach, yb, n) = plan(e);
            let turn_first = n > 1 && straight.iter().enumerate().any(|(k, s)| k != ei && rects_overlap(s, &straight[ei]));
            let rise = -yb / n as f32;
            let run = rise * 2.0;
            // One way of laying the flights: `turn` 0 straight on, else the side (+-1) the
            // flights after the first step over to as they come back. Returns the spaces, the
            // low ends of the flights and where the last landing ends. `more`: metres added to each
            // landing between flights laid straight on.
            let lay = |turn: f32, more: f32| {
                let mut sp: Vec<Space> = Vec::new();
                let mut low: Vec<Space> = Vec::new();
                let (mut p, mut d) = (top, az);
                let mut path = vec![top];
                let off = [ax[0] * turn * (2.0 * (ENT_HALF_W + ENT_WALL)), ax[1] * turn * (2.0 * (ENT_HALF_W + ENT_WALL))];
                for k in 0..n {
                    let ya = -rise * k as f32;
                    if k > 0 {
                        if turn == 0.0 {
                            sp.push(rect_between(p, go(p, d, EXIT_LANDING + more), 1.8, ya, CORRIDOR, 0, 0.3));
                            p = go(p, d, EXIT_LANDING + more);
                        } else {
                            // a landing across both lanes; the next flight comes back in the other
                            let s = if k % 2 == 1 { 1.0 } else { -1.0 };
                            let c = go([p[0] + off[0] * s * 0.5, p[1] + off[1] * s * 0.5], d, EXIT_LANDING * 0.5 - 0.15);
                            sp.push(Space { c, yaw: d[0].atan2(d[1]), hx: ENT_HALF_W + ENT_WALL + 1.8, hz: EXIT_LANDING * 0.5 + 0.15, y0: ya, y1: ya, clear: H_CONCOURSE, kind: CORRIDOR, level: 0, open_start: false, outline: None });
                            let mid = go(p, d, EXIT_LANDING * 0.5);
                            path.extend([p, mid, [mid[0] + off[0] * s, mid[1] + off[1] * s]]);
                            p = [p[0] + off[0] * s, p[1] + off[1] * s];
                            d = [-d[0], -d[1]];
                        }
                    }
                    sp.push(Space { c: go(p, d, run * 0.5), yaw: d[0].atan2(d[1]), hx: ENT_HALF_W, hz: run * 0.5, y0: ya, y1: ya - rise, clear: 3.0, kind: EXIT_STAIR, level: 0, open_start: k == 0, outline: None });
                    p = go(p, d, run);
                    // the flight below 2.4 m over the floor at its foot, with its walls
                    let l = (2.4 * run / rise).min(run);
                    low.push(Space { c: go(p, d, -l * 0.5), yaw: d[0].atan2(d[1]), hx: ENT_HALF_W + ENT_WALL, hz: l * 0.5, ..frame(p, 0.0) });
                }
                let land_end = go(p, d, EXIT_LANDING);
                sp.push(rect_between(p, land_end, 1.8, yb, CORRIDOR, 0, 0.3));
                path.extend([p, land_end]);
                (sp, low, land_end, path)
            };
            // (two exits' stairs never run over one another, at whatever height)
            let cuts = |sp: &[Space]| {
                sp.iter()
                    .skip(1)
                    .filter(|a| {
                        seals(a) || u.spaces.iter().chain(escalators.iter()).any(|b| matches!(b.kind, PLAT_STAIR | LANDING | EXIT_STAIR | CORRIDOR | PLATFORM) && (crosses(a, b) || (a.kind == EXIT_STAIR && b.kind == EXIT_STAIR && rects_overlap(a, b))))
                    })
                    .count()
            };
            // turn towards the hall first; where every way cuts into something, the one that cuts
            // the fewest spaces
            let toward = if (halls[h].f.c[0] - top[0]) * ax[0] + (halls[h].f.c[1] - top[1]) * ax[1] >= 0.0 { 1.0 } else { -1.0 };
            let order = if turn_first { [toward, -toward, 0.0] } else { [0.0, toward, -toward] };
            let mut way = lay(order[0], 0.0);
            if n > 1 {
                let mut worst = cuts(&way.0);
                for t in [order[1], order[2]] {
                    if worst == 0 {
                        break;
                    }
                    let w = lay(t, 0.0);
                    let c = cuts(&w.0);
                    if c < worst {
                        (way, worst) = (w, c);
                    }
                }
            }
            // Where that still cuts through a hall, passage or stair (a flight going down out of a
            // hall through its wall, 삼각지), the first way that does not: turned back, or further on
            // past a longer landing; one that lands inside a hall's gates only for want of another.
            if n > 1 && reach {
                let about = spaces_about(&u.spaces, top, 160.0);
                let cut = |sp: &[Space]| sp.iter().any(|a| seals(a) || about.iter().any(|b| cut_of(a, b).is_some()));
                let paid = |p: P2| {
                    let l = halls[h].f.local(p);
                    l[0].abs() < halls[h].hx + 1.8 && l[1] > -halls[h].gz[0] - 1.8 && l[1] < halls[h].gz[1] + 1.8
                };
                if cut(&way.0) {
                    let tries = [(0.0, 0.0), (toward, 0.0), (-toward, 0.0), (0.0, 3.0), (0.0, 6.0), (0.0, 9.0), (0.0, 12.0), (0.0, 16.0), (0.0, 20.0), (0.0, 25.0), (0.0, 30.0)];
                    let ok: Vec<_> = tries.iter().map(|&(t, more)| lay(t, more)).filter(|w| !cut(&w.0)).collect();
                    let i = ok.iter().position(|w| !paid(w.2) && cuts(&w.0) == 0).or_else(|| ok.iter().position(|w| !paid(w.2))).unwrap_or(0);
                    if let Some(w) = ok.into_iter().nth(i) {
                        way = w;
                    }
                }
            }
            let (sp, low, land_end, path) = way;
            u.exit_paths.push(path);
            let own = u.spaces.len()..u.spaces.len() + sp.len();
            u.spaces.extend(sp);
            u.tag(SpaceTag { line: if reach { halls[h].line } else { 0 }, usage: links::USE_EXIT, name: if reach { halls[h].name + 1 } else { 0 }, ..SpaceTag::default() });
            flights.extend(low);
            u.exit_runs.push([top[0], top[1], land_end[0], land_end[1], yb, (!reach) as u8 as f32]);
            let e_yaw = {
                let l = u.spaces.len() - 1;
                u.spaces[l].yaw
            };
            if !reach {
                // Another station's exit: the stair ends at its closed shutter.
                u.features.extend_from_slice(&[F_SHUTTER, land_end[0], yb, land_end[1], e_yaw, 3.6, e.exit_no as f32]);
                ends.push(None);
                continue;
            }
            ends.push(Some((land_end, h, own)));
            // Exit number sign over the passage at the landing, facing back down the passage.
            if e.exit_no > 0 {
                u.features.extend_from_slice(&[F_EXIT_SIGN, land_end[0], yb + 2.55, land_end[1], e_yaw + std::f32::consts::PI, e.exit_no as f32, 0.0]);
            }
        }
        // Passages in two legs (along the station axis, then across) so they meet the hall
        // squarely: to the nearest mouth whose legs pass under no low flight, unless that is
        // more than 60 m longer than the way to the nearest mouth.
        for (land_end, h, own) in ends.into_iter().flatten() {
            let y = halls[h].y;
            let legs = |(knee, j): (P2, P2)| {
                let mut v = vec![rect_between(land_end, knee, 2.0, y, CORRIDOR, 0, 2.0)];
                if dist2(knee, j) > 0.01 {
                    v.push(rect_between(knee, j, 2.0, y, CORRIDOR, 0, 2.0));
                }
                v
            };
            let len = |(knee, j): (P2, P2)| dist2(land_end, knee).sqrt() + dist2(knee, j).sqrt();
            // (then each straight from the landing to its joint: a landing just past a mouth
            // would otherwise turn back under its own stair)
            let mut ways = halls[h].ways(land_end);
            let first = ways[0];
            let diag: Vec<(P2, P2)> = ways.iter().map(|w| (land_end, w.1)).collect();
            ways.extend(diag);
            // (nor through a transfer passage, landing, platform flight or another exit's stair at
            // another height: 삼각지's passage at -7.2 m over the top of a stair down to -11.3 m)
            // (where no way is clear of all of them, the first clear of the other stairs: a slab
            // over a stair stops whoever walks it, a corner through a passage does not)
            let off_stairs = |w: (P2, P2)| legs(w).iter().all(|l| !u.spaces.iter().enumerate().any(|(i, o)| o.kind == EXIT_STAIR && !own.contains(&i) && crosses(l, o)));
            let clear = |w: (P2, P2)| {
                off_stairs(w)
                    && legs(w).iter().all(|l| {
                        !seals(l)
                            && !flights.iter().any(|f| rects_overlap(l, f))
                            && !u.spaces.iter().any(|o| matches!(o.kind, CORRIDOR | LANDING | PLAT_STAIR) && crosses(l, o))
                            && !escalators.iter().any(|o| crosses(l, o))
                    })
            };
            let near: Vec<(P2, P2)> = ways.iter().copied().filter(|w| len(*w) < len(first) + 60.0).collect();
            let best = near.iter().copied().find(|w| clear(*w)).or_else(|| if off_stairs(first) { None } else { near.iter().copied().find(|w| off_stairs(*w)) }).unwrap_or(first);
            let mut way = legs(best);
            // Every direct way cuts through something (most often the stair's own flights, where
            // the hall lies behind them): round it.
            let about = spaces_about(&u.spaces, land_end, len(best) + 10.0);
            if way.iter().any(|l| seals(l) || about.iter().any(|o| cut_of(l, o).is_some())) {
                if let Some(p) = u.way_round(land_end, &halls[h], &transfers, &escalators, &sealed) {
                    way = p.windows(2).map(|w| rect_between(w[0], w[1], 2.0, y, CORRIDOR, 0, 2.0)).collect();
                }
            }
            u.spaces.extend(way);
            u.tag(SpaceTag { line: halls[h].line, usage: links::USE_EXIT, name: halls[h].name + 1, ..SpaceTag::default() });
        }
    }

    /// The shortest way for a 4 m wide exit passage from `from` on floor hall.y, in legs along and
    /// across the hall's axis, that keeps clear of everything dug at its height (with 0.3 m of
    /// slab): to one of the hall's mouths, or on to a transfer passage at that floor. A turn costs
    /// as much as WAY_TURN metres; it never crosses the hall's gate lines. None: no way within
    /// WAY_ROUND metres round the straight one.
    fn way_round(&self, from: P2, hall: &Hall, transfers: &[Space], escalators: &[Space], sealed: &[Space]) -> Option<Vec<P2>> {
        const HW: f32 = 2.0;
        let (f, y) = (&hall.f, hall.y);
        let s = f.local(from);
        let mouths: Vec<P2> = if hall.mouths.is_empty() {
            let (a, b) = (-hall.gz[0] - 4.5, hall.gz[1] + 4.5);
            vec![[0.0, hall.z0], [0.0, hall.z1], [-hall.hx, a], [hall.hx, a], [-hall.hx, b], [hall.hx, b]]
        } else {
            hall.mouths.iter().map(|m| f.local(*m)).collect()
        };
        let joins: Vec<&Space> = transfers.iter().filter(|t| (t.y0 - y).abs() < 0.05).collect();
        // grid lines a metre apart from the start, and one through every mouth
        let lines = |k: usize| {
            let lo = mouths.iter().map(|m| m[k]).fold(s[k], f32::min) - WAY_ROUND;
            let hi = mouths.iter().map(|m| m[k]).fold(s[k], f32::max) + WAY_ROUND;
            let (a, b) = ((lo - s[k]).ceil() as i32, (hi - s[k]).floor() as i32);
            let mut v: Vec<f32> = (a..=b).map(|i| s[k] + i as f32).chain(mouths.iter().map(|m| m[k])).collect();
            v.sort_by(f32::total_cmp);
            v.dedup_by(|a, b| (*a - *b).abs() < 1e-3);
            v
        };
        let (xs, zs) = (lines(0), lines(1));
        let (w, h) = (xs.len(), zs.len());
        let nearest = |v: &[f32], t: f32| (0..v.len()).min_by(|a, b| (v[*a] - t).abs().total_cmp(&(v[*b] - t).abs())).unwrap();
        let (sx, sz) = (nearest(&xs, s[0]), nearest(&zs, s[1]));
        let goals: Vec<(usize, usize)> = mouths.iter().map(|m| (nearest(&xs, m[0]), nearest(&zs, m[1]))).collect();
        // what lies at the passage's height within the grid
        let mid = [(xs[0] + xs[w - 1]) * 0.5, (zs[0] + zs[h - 1]) * 0.5];
        let field = Space { c: f.world(mid), yaw: f.yaw, hx: (xs[w - 1] - xs[0]) * 0.5 + HW, hz: (zs[h - 1] - zs[0]) * 0.5 + HW, y0: y, y1: y, clear: H_CONCOURSE, kind: CORRIDOR, level: 0, open_start: false, outline: None };
        // (each with the grid's origin and axes in its own frame)
        let dug: Vec<(Space, P2, P2, P2)> = self
            .spaces
            .iter()
            .chain(escalators)
            .filter(|o| !(o.y0 == o.y1 && (o.y0 - y).abs() < 0.05))
            .chain(sealed)
            .filter(|o| o.y0.min(o.y1) - 0.4 < y + H_CONCOURSE && o.y0.max(o.y1) + o.clear + 0.4 > y)
            .map(|o| Space { hx: if o.kind == PLATFORM { o.hx.max(SIDE_HALF_W) } else { o.hx }, ..o.clone() })
            .filter(|o| rects_overlap(o, &field))
            .map(|o| {
                let (s, c) = (f.yaw - o.yaw).sin_cos();
                let q = o.local(f.c);
                (o, q, [c, -s], [s, c])
            })
            .collect();
        let blocked = |ix: usize, iz: usize| {
            let l = [xs[ix], zs[iz]];
            if l[0].abs() < hall.hx + HW && ((l[1] + hall.gz[0]).abs() < 1.5 || (l[1] - hall.gz[1]).abs() < 1.5) {
                return true;
            }
            dug.iter().any(|(o, q, u, v)| {
                // (the square's middle and its half-metre steps, in o's frame)
                let q = [q[0] + u[0] * l[0] + v[0] * l[1], q[1] + u[1] * l[0] + v[1] * l[1]];
                let r = 2.0 * HW;
                q[0].abs() < o.hx + r && q[1].abs() < o.hz + r && (0..81).any(|k| {
                    let (a, b) = ((k % 9) as f32 * 0.5 - HW, (k / 9) as f32 * 0.5 - HW);
                    let (x, z) = (q[0] + u[0] * a + v[0] * b, q[1] + u[1] * a + v[1] * b);
                    x.abs() <= o.hx && z.abs() <= o.hz && {
                        let fo = o.y0 + (o.y1 - o.y0) * (z + o.hz) / (2.0 * o.hz);
                        (y + H_CONCOURSE).min(fo + o.clear) - y.max(fo) > -0.3
                    }
                })
            })
        };
        // the least there is still to go from a node, in centimetres
        let ahead = |ix: usize, iz: usize| {
            let l = [xs[ix], zs[iz]];
            let m = mouths.iter().map(|m| (m[0] - l[0]).abs() + (m[1] - l[1]).abs()).fold(f32::MAX, f32::min);
            let p = f.world(l);
            let j = joins.iter().map(|t| {
                let q = t.local(p);
                (q[0].abs() - t.hx).max(q[1].abs() - t.hz).max(0.0)
            });
            (j.fold(m, f32::min) * 100.0) as u32
        };
        // A* over (node, direction arrived in), costs in centimetres
        let id = |ix: usize, iz: usize, d: usize| (iz * w + ix) * 4 + d;
        let mut free: Vec<u8> = vec![0; w * h];
        let mut best = vec![u32::MAX; w * h * 4];
        let mut back = vec![usize::MAX; w * h * 4];
        let mut open = std::collections::BinaryHeap::new();
        for d in 0..4 {
            best[id(sx, sz, d)] = 0;
            open.push(std::cmp::Reverse((0u32, 0u32, id(sx, sz, d))));
        }
        while let Some(std::cmp::Reverse((_, c, i))) = open.pop() {
            if c > best[i] {
                continue;
            }
            let (ix, iz, d) = (i / 4 % w, i / 4 / w, i % 4);
            let here = f.world([xs[ix], zs[iz]]);
            if goals.contains(&(ix, iz)) || joins.iter().any(|t| t.contains(here, -1.0)) {
                // back to the start, a point at each turn
                let mut v = vec![here];
                let (mut i, mut dir) = (i, d);
                while back[i] != usize::MAX {
                    let p = back[i];
                    if p % 4 != dir && back[p] != usize::MAX {
                        v.push(f.world([xs[p / 4 % w], zs[p / 4 / w]]));
                    }
                    (i, dir) = (p, p % 4);
                }
                v.push(from);
                v.reverse();
                return Some(v);
            }
            for (nd, (dx, dz)) in [(1i32, 0i32), (0, 1), (-1, 0), (0, -1)].into_iter().enumerate() {
                let (jx, jz) = (ix as i32 + dx, iz as i32 + dz);
                if jx < 0 || jz < 0 || jx >= w as i32 || jz >= h as i32 || (nd + 2) % 4 == d && back[i] != usize::MAX {
                    continue;
                }
                let (jx, jz) = (jx as usize, jz as usize);
                let fr = &mut free[jz * w + jx];
                if *fr == 0 {
                    *fr = if blocked(jx, jz) { 2 } else { 1 };
                }
                if *fr == 2 {
                    continue;
                }
                let step = (xs[jx] - xs[ix]).abs() + (zs[jz] - zs[iz]).abs();
                let turn = if nd != d && back[i] != usize::MAX { WAY_TURN } else { 0.0 };
                let (n, k) = (c + ((step + turn) * 100.0) as u32, id(jx, jz, nd));
                if n < best[k] {
                    best[k] = n;
                    back[k] = i;
                    open.push(std::cmp::Reverse((n + ahead(jx, jz), n, k)));
                }
            }
        }
        None
    }

    /// A transfer passage (환승통로) through the points `pts`, from floor `ya` at the first to `yb` at
    /// the last. Where the two differ one leg holds a ramp of at most 1:8 (flat at `ya` before it,
    /// at `yb` after), placed as late as it is clear of every platform, flight, landing, hall and
    /// passage at another height: passages out of one hall share their first legs at its floor.
    /// Halls that touch leave no room between them; the ramp then rises inside the lower one,
    /// from its floor to the passage's level. Where no ramp fits (a platform under the way), a
    /// stair of 1:2 (TRANSFER_STAIR) in the same places. (A leg's rectangle runs on past each knee
    /// to fill the corner; a ramp stops a half width short of a knee.)
    /// The ramp lies, where it can, so that the passage also clears the spaces `avoid` (the street
    /// stairs to come: 신도림's passage is at the exits' floor by the time it passes under one).
    fn passage(&mut self, pts: &[P2], ya: f32, yb: f32, avoid: &[Space]) {
        let pts: Vec<P2> = pts.iter().enumerate().filter(|(i, p)| *i == 0 || dist2(**p, pts[i - 1]) > 0.01).map(|(_, p)| *p).collect();
        if pts.len() < 2 {
            return;
        }
        let (a, b) = (pts[0], pts[pts.len() - 1]);
        let flat = (ya - yb).abs() < 0.05;
        let mut plan = None;
        if !flat {
            for (slope, avoid) in [(TRANSFER_RAMP, avoid), (TRANSFER_RAMP, &[]), (TRANSFER_STAIR, &[])] {
                plan = self.ramp_plan(&pts, ya, yb, false, slope, avoid);
                if plan.is_none() && avoid.is_empty() {
                    // run the end in the lower hall on into it by the ramp's length
                    let want = (ya - yb).abs() * slope + TRANSFER_HALF_W;
                    let mut q = pts.clone();
                    let k = q.len() - 1;
                    let (i, j) = if ya < yb { (0, 1) } else { (k, k - 1) };
                    let l = dist2(q[i], q[j]).sqrt();
                    q[i] = [q[i][0] + (q[i][0] - q[j][0]) / l * want, q[i][1] + (q[i][1] - q[j][1]) / l * want];
                    plan = self.ramp_plan(&q, ya, yb, true, slope, &[]);
                }
                if plan.is_some() {
                    break;
                }
            }
        }
        let (pts, (ramp, t0, l)) = match plan {
            Some(p) => p,
            None => {
                let n = pts.len() - 1;
                let longest = (0..n).max_by(|a, b| dist2(pts[*a], pts[*a + 1]).partial_cmp(&dist2(pts[*b], pts[*b + 1])).unwrap()).unwrap();
                let l = dist2(pts[longest], pts[longest + 1]).sqrt();
                (pts, (longest, 0.0, l))
            }
        };
        self.spaces.extend(passage_spaces(&pts, if flat { None } else { Some((ramp, t0, l)) }, ya, yb));
        self.features.extend_from_slice(&[F_TRANSFER, a[0], ya, a[1], yb, b[0], b[1]]);
    }

    /// Where a transfer passage's ramp goes (`passage`): leg, start along it, length; None where
    /// no place is clear. `in_low`: the ramp may lie inside the lower end's hall, its foot within
    /// that hall's walls (공덕's 32 m ramp ran on out through the far wall of a 22 m hall).
    /// `avoid`: spaces no part of the passage may cut into, wherever its ramp lies.
    fn ramp_plan(&self, pts: &[P2], ya: f32, yb: f32, in_low: bool, slope: f32, avoid: &[Space]) -> Option<(Vec<P2>, (usize, f32, f32))> {
        let n = pts.len() - 1;
        let len = |i: usize| dist2(pts[i], pts[i + 1]).sqrt();
        let low = ya.min(yb);
        let clear = |v: &[Space]| {
            !v.iter().any(|r| {
                self.spaces.iter().any(|b| {
                    let flat_b = b.y0 == b.y1 && (b.kind == CONCOURSE || b.kind == CORRIDOR);
                    let joins = flat_b && r.y0 == r.y1 && (b.y0 - r.y0).abs() < 0.05;
                    let hall_low = in_low && b.kind == CONCOURSE && (b.y0 - low).abs() < 0.05;
                    !joins && !hall_low && matches!(b.kind, PLATFORM | PLAT_STAIR | LANDING | CONCOURSE | CORRIDOR | EXIT_STAIR) && crosses(r, b)
                })
            })
        };
        let clear = |v: &[Space], at: (usize, f32, f32)| {
            let foot_in = !in_low || v.iter().filter(|r| r.y0 != r.y1).all(|r| {
                let e = if r.y0 < r.y1 { -1.0 } else { 1.0 };
                let c = [r.world([-r.hx, e * r.hz]), r.world([r.hx, e * r.hz])];
                self.spaces.iter().any(|h| h.kind == CONCOURSE && (h.y0 - low).abs() < 0.05 && c.iter().all(|p| h.contains(*p, -0.5)))
            });
            foot_in && clear(v) && (avoid.is_empty() || !passage_spaces(pts, Some(at), ya, yb).iter().any(|r| avoid.iter().any(|o| cut_of(r, o).is_some())))
        };
        let want = (ya - yb).abs() * slope;
        // the room on leg i (a half width short of each knee)
        let room = |i: usize| {
            let lo = if i > 0 { TRANSFER_HALF_W } else { 0.0 };
            let hi = len(i) - if i < n - 1 { TRANSFER_HALF_W } else { 0.0 };
            (lo, hi)
        };
        for i in (0..n).rev() {
            let (lo, hi) = room(i);
            if hi - lo < want {
                continue;
            }
            let mut t0 = hi - want;
            loop {
                if clear(&ramp_pieces(pts, i, t0, want, ya, yb), (i, t0, want)) {
                    return Some((pts.to_vec(), (i, t0, want)));
                }
                if t0 <= lo {
                    break;
                }
                t0 = (t0 - 2.0).max(lo);
            }
        }
        // steeper, over a whole leg
        (0..n).rev().find(|&i| room(i).1 - room(i).0 > 1.0 && clear(&ramp_pieces(pts, i, room(i).0, room(i).1 - room(i).0, ya, yb), (i, room(i).0, room(i).1 - room(i).0))).map(|i| (pts.to_vec(), (i, room(i).0, room(i).1 - room(i).0)))
    }

    /// Gate lines across the hall and ticket machines, at both ends of a box, on floor y.
    fn gates(&mut self, f: &Space, gz: [f32; 2], cc_hx: f32, y: f32) {
        let yaw = f.yaw;
        for (sgn, g) in [(-1.0f32, gz[0]), (1.0, gz[1])] {
            let gp = f.world([0.0, g * sgn]);
            self.features.extend_from_slice(&[F_GATES, gp[0], y, gp[1], yaw, cc_hx * 2.0, sgn]);
            let mc = f.world([-cc_hx + 0.45, (g + MACH_Z - GATE_Z) * sgn]);
            self.features.extend_from_slice(&[F_MACHINES, mc[0], y, mc[1], yaw + std::f32::consts::FRAC_PI_2, 4.0, 0.0]);
        }
    }

    /// One bank of a flight in frame f: centred across the axis at x, along it at zc, running up
    /// along syaw from y0 to y1 over `run`. An island's bank is a stair with an escalator beside
    /// it; a side platform's, a stair against the wall.
    fn bank(&mut self, f: &Space, x: f32, zc: f32, syaw: f32, run: f32, y0: f32, y1: f32, side: bool) {
        if side {
            let sc = f.world([x, zc]);
            self.spaces.push(Space { c: sc, yaw: syaw, hx: 1.2, hz: run * 0.5, y0, y1, clear: 3.0, kind: PLAT_STAIR, level: 1, open_start: false, outline: None });
            return;
        }
        let sc = f.world([x - 0.9, zc]);
        self.spaces.push(Space { c: sc, yaw: syaw, hx: 1.5, hz: run * 0.5, y0, y1, clear: 3.0, kind: PLAT_STAIR, level: 1, open_start: false, outline: None });
        let ec = f.world([x + 1.6, zc]);
        self.features.extend_from_slice(&[F_ESCALATOR, ec[0], y0, ec[1], syaw, run, y1 - y0]);
    }

    /// Everything of a box below its top hall `top` (already pushed), from its route:
    ///
    /// * the further full halls (levels down to the gate level, or the transfer level where that
    ///   is deeper), each the top hall's rectangle at its own floor;
    /// * the flights between them: outside the gates (above the gate level) a bank at each end of
    ///   the box, down outwards from 47 m out (the walker turns at its foot and comes back to the
    ///   gate lines at GATE_Z); inside them, one bank in the box's middle;
    /// * below the deepest full hall, at each end over the platform, one flight per level: the
    ///   first down outwards from 22 m out, the next turning back inwards beside it from a landing
    ///   (LANDING) on that level, and so on, the lanes alternating so the last lands on the
    ///   platform in its own lane (an island's middle, each side platform's outer wall);
    /// * the platform, and the gate lines and ticket machines on the gate level.
    ///
    /// A flight up to WELL_RISE is a well; a longer one an incline (`flight_run`).
    fn platform_for(&mut self, f: &Space, bp: &BoxPlan, cc_hx: f32, top: &Space, r: &Route, side: bool) -> Climb {
        let yaw = f.yaw;
        let half_len = bp.half_len;
        let pi = std::f32::consts::PI;
        let lv = &r.levels;
        let g = r.gate();
        let h = r.deepest_hall();
        // (the top hall is there already, just before this)
        let at = self.spaces.len() - 1;
        for l in &lv[1..=h] {
            self.spaces.push(Space { y0: l.y, y1: l.y, ..top.clone() });
        }
        for i in 0..h {
            let (ya, yb) = (lv[i].y, lv[i + 1].y);
            let run = flight_run(ya - yb);
            if i < g {
                // outside the gates: at both ends, clear of the gate lines on the floor below
                for (sgn, e, gz) in [(-1.0f32, bp.hz[0], bp.gz[0]), (1.0, bp.hz[1], bp.gz[1])] {
                    let za = if ya - yb > WELL_RISE { (e - 2.0 - run).min(gz + 3.0) } else { (e - 2.0 - run).min(gz + 3.0).max(gz + 1.5) };
                    // up the flight is inwards
                    let syaw = if sgn > 0.0 { yaw + pi } else { yaw };
                    self.bank(f, 0.0, (za + run * 0.5) * sgn, syaw, run, yb, ya, false);
                }
            } else {
                self.bank(f, 0.0, 0.0, yaw + pi, run, yb, ya, false);
            }
        }
        // the stack from the deepest hall down to the platform
        let ys: Vec<f32> = lv[h..].iter().map(|l| l.y).collect();
        let yp = ys[ys.len() - 1];
        let n = ys.len() - 1;
        let hx = if side { SIDE_HALF_W } else { PLATFORM_HALF_W };
        let clear = H_PLATFORM.min(ys[n - 1] - 0.4 - yp).max(3.0);
        self.spaces.push(Space { c: f.c, yaw, hx, hz: half_len, y0: yp, y1: yp, clear, kind: PLATFORM, level: 1, open_start: false, outline: None });
        let runs: Vec<f32> = (0..n).map(|k| flight_run(ys[k] - ys[k + 1])).collect();
        // where each flight starts (distance from the middle): flight k runs outwards when k is even
        let mut cs = vec![22.0f32];
        for k in 0..n {
            let c = cs[k];
            cs.push(if k % 2 == 0 { c + runs[k] } else { c - runs[k] });
        }
        let far = cs.iter().cloned().fold(f32::MIN, f32::max);
        let near = cs.iter().cloned().fold(f32::MAX, f32::min);
        let shift = (far - (half_len - 4.0)).max(0.0).min(near - 4.0).max(0.0);
        for c in cs.iter_mut() {
            *c -= shift;
        }
        // Lanes across the axis, the platform's own first: an island's in its middle with the
        // next beside it; a side platform's against its outer wall with the next inside it.
        let groups: Vec<[f32; 2]> = if side { vec![[-(SIDE_HALF_W - 1.2), -4.6], [SIDE_HALF_W - 1.2, 4.6]] } else { vec![[0.0, -5.3]] };
        if n == 1 && !bp.wells.is_empty() {
            // the drawing's flights: each where it stands, up the way it goes up
            for &(zc, lane, up) in &bp.wells {
                let syaw = if up > 0.0 { yaw } else { yaw + pi };
                let x = if side { lane * (SIDE_HALF_W - 1.2) } else { 0.0 };
                self.bank(f, x, zc, syaw, runs[0], ys[1], ys[0], side);
            }
            self.gates(f, bp.gz, cc_hx, lv[g].y);
            self.split(at, f, bp.gap);
            return r.climb();
        }
        let inner = cs;
        for (sgn, more) in [(-1.0f32, bp.out[0]), (1.0, bp.out[1])] {
            let cs: Vec<f32> = inner.iter().map(|c| c + more.min((half_len - 4.0 - (far - shift)).max(0.0))).collect();
            for k in 0..n {
                let out = k % 2 == 0;
                let zc = (cs[k] + cs[k + 1]) * 0.5 * sgn;
                // up a flight that runs down outwards is inwards
                let syaw = if (sgn > 0.0) == out { yaw + pi } else { yaw };
                let lane = (n - 1 - k) % 2;
                for gr in &groups {
                    self.bank(f, gr[lane], zc, syaw, runs[k], ys[k + 1], ys[k], side);
                }
                if k == 0 {
                    continue;
                }
                // the landing on this level: round both lanes, from the turn (where the flight
                // above lands and this one starts) on past it to turn round in, and back over
                // both flights
                let m = runs[k - 1].max(runs[k]) + 1.0;
                let (z0, z1) = if out { (cs[k] - 4.0, cs[k] + m) } else { (cs[k] - m, cs[k] + 4.0) };
                for gr in &groups {
                    let ext = |x: f32| if side { [x - 1.5, x + 1.5] } else { [x - 2.7, x + 3.05] };
                    let (a, b) = (ext(gr[0]), ext(gr[1]));
                    let (x0, x1) = (a[0].min(b[0]), a[1].max(b[1]));
                    let c = f.world([(x0 + x1) * 0.5, (z0 + z1) * 0.5 * sgn]);
                    self.spaces.push(Space { c, yaw, hx: (x1 - x0) * 0.5, hz: (z1 - z0) * 0.5, y0: ys[k], y1: ys[k], clear: H_CONCOURSE, kind: LANDING, level: LEVEL_LANDING, open_start: false, outline: None });
                }
            }
        }
        self.gates(f, bp.gz, cc_hx, lv[g].y);
        self.split(at, f, bp.gap);
        r.climb()
    }

    /// Take the part `gap` along the axis of f out of the halls from space `from` on: a concourse
    /// in two halves, each with its own gate line and joined only by the platform.
    fn split(&mut self, from: usize, f: &Space, gap: Option<[f32; 2]>) {
        let Some([g0, g1]) = gap else { return };
        for i in from..self.spaces.len() {
            let s = self.spaces[i].clone();
            let m = f.local(s.c)[1];
            let (z0, z1) = (m - s.hz, m + s.hz);
            if s.kind != CONCOURSE || g0 < z0 + 4.0 || g1 > z1 - 4.0 {
                continue;
            }
            let part = |a: f32, b: f32| Space { c: f.world([0.0, (a + b) * 0.5]), hz: (b - a) * 0.5, ..s.clone() };
            self.spaces[i] = part(z0, g0);
            self.spaces.push(part(g1, z1));
        }
    }

    /// The links of the interchange table between the halls that stand (station_links.rs).
    fn lay_links(&mut self, m: &MapData, halls: &[Hall]) {
        for row in links::STATION_LINKS {
            let of = |line: u8| halls.iter().find(|h| h.line == line && m.names.get(h.name as usize).is_some_and(|n| depth_key(n) == row.name));
            for (i, l) in row.links.iter().enumerate() {
                let (Some(a), Some(b)) = (of(l.a), of(l.b)) else { continue };
                let walk = links::pair_walk(row.name, l.a, l.b);
                let laid = match l.kind {
                    Kind::Cross => self.cross(a, b, l, walk),
                    Kind::Over => self.over(a, b, l, walk),
                    Kind::Drop => {
                        let f = drop_foot(a, b);
                        self.shaft(a, b, l);
                        let head = a.f.world([DROP_X, DROP_TOP]);
                        let foot = f.f.c;
                        let mut way = vec![[head[0], head[1], a.y], [foot[0], foot[1], b.py]];
                        if let Some(p) = links::link_path(row.name, i) {
                            self.lay_way(&f, l, p, walk);
                            way.extend_from_slice(p);
                            self.links.pop();
                            self.features.truncate(self.features.len() - 7);
                        }
                        self.note_link(a, l, walk, way);
                        true
                    }
                    Kind::Passage => links::link_path(row.name, i).map(|p| self.lay_way(a, l, p, walk)).is_some(),
                    Kind::Via | Kind::Street => {
                        self.links.push(LinkInfo { name: a.name, a: l.a, b: l.b, paid: l.paid, len: 0.0, walk, real_len: l.len, real_walk: l.walk, kind: l.kind, path: Vec::new() });
                        true
                    }
                };
                if !laid && std::env::var_os("KTA_DEBUG_PLACE").is_some() {
                    eprintln!("{} {}-{}: {:?} not laid", row.name, l.a, l.b, l.kind);
                }
            }
            for h in halls.iter().filter(|h| m.names.get(h.name as usize).is_some_and(|n| depth_key(n) == row.name)) {
                if let Some(b) = row.boxes.iter().find(|b| b.line == h.line && b.moving[2] > 0.0) {
                    let [x, z, len] = b.moving;
                    self.walkway(h.f.world([x, z]), h.f.yaw, len, h.py, WALKWAY_HW);
                }
            }
        }
    }

    /// The platforms of lines that have no hall of their own (`BoxRow::guest`), over their host's.
    fn guests(&mut self, m: &MapData, halls: &mut Vec<Hall>) {
        for row in links::STATION_LINKS {
            for b in row.boxes.iter().filter(|b| b.guest > 0) {
                let is = |n: u16| m.names.get(n as usize).is_some_and(|n| depth_key(n) == row.name);
                let Some(st) = m.stations.iter().find(|s| s.line == b.line && is(s.name)) else { continue };
                let Some(h) = halls.iter().find(|h| h.line == b.guest && is(h.name)).cloned() else { continue };
                if halls.iter().any(|h| h.line == b.line && is(h.name)) {
                    continue;
                }
                let (yp, side, _) = line_form(row.name, b.line);
                let c = b.at.map_or(h.f.c, |a| [a[0], a[1]]);
                self.features.extend_from_slice(&[F_STATION, c[0], yp, c[1], h.f.yaw, b.line as f32, st.name as f32]);
                self.spaces.push(Space { hx: if side { SIDE_HALF_W } else { PLATFORM_HALF_W }, hz: if b.half > 0.0 { b.half } else { h.half }, y0: yp, y1: yp, clear: H_PLATFORM, kind: PLATFORM, level: 1, c, ..h.f.clone() });
                self.tag(SpaceTag { line: b.line, name: st.name + 1, ..SpaceTag::default() });
                halls.push(Hall { line: b.line, name: st.name, yp, side, ..h });
            }
        }
    }

    /// The flight of a `Kind::Drop` with its escalators, from the elevated hall of a (beside the
    /// viaduct's piers, between the gate lines) down to the floor of b's, and the landing at its
    /// foot; what stands on the street of it.
    fn shaft(&mut self, a: &Hall, b: &Hall, row: &LinkRow) {
        let link = self.links.len() as u16 + 1;
        let foot = drop_foot(a, b);
        let run = (a.y - b.py) * DROP_PITCH;
        let up = a.y * DROP_PITCH;
        // (local z of the flight runs up it)
        let at = |z: f32| a.f.world([DROP_X, z]);
        let piece = |z0: f32, z1: f32, y0: f32, y1: f32| Space { c: at((z0 + z1) * 0.5), yaw: a.f.yaw, hx: DROP_HW, hz: (z1 - z0) * 0.5, y0, y1, clear: 3.0, kind: CORRIDOR, level: 1, open_start: false, outline: None };
        let (top, street, bottom) = (DROP_TOP, DROP_TOP - up, DROP_TOP - run);
        self.spaces.push(piece(street, top, 0.0, a.y));
        self.spaces.push(piece(bottom, street, b.py, 0.0));
        self.spaces.push(Space { hx: DROP_HW, hz: foot.z1, y0: b.py, y1: b.py, clear: H_CONCOURSE, kind: CORRIDOR, ..foot.f.clone() });
        self.tag(SpaceTag { line: row.a, to: row.b, usage: links::USE_TRANSFER, form: links::FORM_CROSS, paid: true, link, name: a.name + 1 });
        // the escalators on the right of those going up, against the wall
        let u = -(DROP_HW - RIDE_HW - 0.1);
        let c = a.f.world([DROP_X + u, (top + bottom) * 0.5]);
        self.features.extend_from_slice(&[F_RIDE, c[0], b.py, c[1], a.f.yaw, run, a.y - b.py]);
        let v = RIDE_V * run / run.hypot(a.y - b.py);
        for (k, v) in [(-1.0f32, v), (1.0, -v)] {
            let c = a.f.world([DROP_X + u + k * RIDE_HW * 0.5, (top + bottom) * 0.5]);
            self.belts.push(Belt { c, yaw: a.f.yaw, hx: RIDE_HW * 0.5, hz: run * 0.5, y0: b.py, y1: a.y, v });
        }
        // the street: open where the shaft's roof (3 m over its floor) has not gone under it, and
        // solid from there up to where one can walk under the flight
        let hole = 3.0 * DROP_PITCH;
        let c = at(street - hole * 0.5);
        self.features.extend_from_slice(&[F_PORTAL, c[0], 0.0, c[1], a.f.yaw, DROP_HW, hole * 0.5]);
        let (z0, z1, w) = (street - hole - 0.2, street + 2.9 * DROP_PITCH, DROP_HW + 0.2);
        let q = |x: f32, z: f32| a.f.world([DROP_X + x, z]);
        self.street.push(([q(-w, z0), q(w, z0), q(w, z1), q(-w, z1)], a.y + 1.1));
        self.signs.push(TransferSign { p: at(top + 1.0), y: a.y, yaw: a.f.yaw + std::f32::consts::PI, to: row.b, link, place: 0 });
        self.signs.push(TransferSign { p: at(bottom - 1.0), y: b.py, yaw: a.f.yaw, to: row.a, link, place: 2 });
    }

    /// Flights up from line b's hall to the two side platforms of line a over it.
    fn over(&mut self, a: &Hall, b: &Hall, row: &LinkRow, walk: f32) -> bool {
        let rise = a.yp - b.py;
        if !a.side || rise < H_CONCOURSE || dist2(a.f.c, b.f.c) > 4.0 || (a.f.yaw - b.f.yaw).sin().abs() > 0.05 {
            return false;
        }
        let link = self.links.len() as u16 + 1;
        let run = flight_run(rise);
        let x = (SIDE_HALF_W - 1.2).min(b.hx - 1.5);
        let f = b.f.clone();
        for sg in [-1.0f32, 1.0] {
            let syaw = if sg > 0.0 { f.yaw } else { f.yaw + std::f32::consts::PI };
            for sx in [-x, x] {
                self.bank(&f, sx, sg * (2.0 + run * 0.5), syaw, run, b.py, a.yp, true);
                self.signs.push(TransferSign { p: f.world([sx, sg * (3.0 + run)]), y: a.yp, yaw: syaw + std::f32::consts::PI, to: row.b, link, place: 0 });
                self.signs.push(TransferSign { p: f.world([sx, sg * 1.0]), y: b.py, yaw: syaw, to: row.a, link, place: 0 });
            }
        }
        self.tag(SpaceTag { line: row.a, to: row.b, usage: links::USE_TRANSFER, form: links::FORM_CROSS, paid: true, link, name: a.name + 1 });
        let (h, t) = (f.world([x, 2.0 + run]), f.world([x, 2.0]));
        self.note_link(a, row, walk, vec![[h[0], h[1], a.yp], [t[0], t[1], b.py]]);
        true
    }

    /// A pair of moving walkways about the middle of a flat, their outer sides hw either way of it
    /// (WALKWAY_HW: side by side; more: a way to walk between them): the features and the belts.
    fn walkway(&mut self, c: P2, yaw: f32, len: f32, y: f32, hw: f32) {
        self.features.extend_from_slice(&[F_WALKWAY, c[0], y, c[1], yaw, len, hw * 2.0]);
        let ax = [yaw.cos(), -yaw.sin()];
        for (k, v) in [(-1.0f32, WALKWAY_V), (1.0, -WALKWAY_V)] {
            let u = k * (hw - WALKWAY_HW * 0.5);
            let c = [c[0] + ax[0] * u, c[1] + ax[1] * u];
            self.belts.push(Belt { c, yaw, hx: WALKWAY_HW * 0.5, hz: len * 0.5, y0: y, y1: y, v });
        }
    }

    /// The link's entry in `links` and on the map.
    fn note_link(&mut self, a: &Hall, row: &LinkRow, walk: f32, path: Vec<[f32; 3]>) {
        let len = path.windows(2).map(|w| (w[0][0] - w[1][0]).hypot(w[0][1] - w[1][1]).hypot(w[0][2] - w[1][2])).sum();
        let (p, q) = (path[0], path[path.len() - 1]);
        self.features.extend_from_slice(&[F_TRANSFER, p[0], p[2], p[1], q[2], q[0], q[1]]);
        self.links.push(LinkInfo { name: a.name, a: row.a, b: row.b, paid: row.paid, len, walk, real_len: row.len, real_walk: row.walk, kind: row.kind, path });
    }

    /// One transfer passage along its planned way (the floor at each point; between two points of
    /// different floors a ramp, or steeper than 1:6 a stair with its escalators).
    fn lay_way(&mut self, a: &Hall, row: &LinkRow, path: &[[f32; 3]], walk: f32) {
        let at = |i: usize| [path[i][0], path[i][1]];
        let n = path.len();
        let link = self.links.len() as u16 + 1;
        let tag = |form: u8| SpaceTag { line: row.a, to: row.b, usage: links::USE_TRANSFER, form, paid: row.paid, link, name: a.name + 1 };
        let hw = row.hw;
        let slope = |i: usize| (path[i][2] - path[i + 1][2]).abs() > 0.05;
        let long = (0..n - 1).filter(|&i| !slope(i)).max_by(|x, y| dist2(at(*x), at(*x + 1)).total_cmp(&dist2(at(*y), at(*y + 1))));
        // transfer gates: across the last flat before line b's hall that is a passage from wall to
        // wall there (inside a hall one would walk round them)
        let open = |c: P2, y: f32| self.spaces.iter().any(|s| s.contains(c, 0.3) && (s.floor(c) - y).abs() < 1.0);
        let gate = (0..n - 1).rev().filter(|&i| row.gates && !slope(i)).find_map(|i| {
            let (p, q) = (at(i), at(i + 1));
            let len = dist2(p, q).sqrt();
            let d = [(q[0] - p[0]) / len, (q[1] - p[1]) / len];
            let (t0, t1) = (if i == 0 || slope(i - 1) { 2.0 } else { hw + 1.0 }, len - if i + 2 == n || slope(i + 1) { 2.0 } else { hw + 1.0 });
            let belts = if long == Some(i) { row.moving.min(len - 2.0 * hw - 4.0) * 0.5 + 2.0 } else { 0.0 };
            (0..).map(|k| t1 - k as f32 * 0.5).take_while(|t| *t >= t0).filter(|t| (t - len * 0.5).abs() >= belts || row.moving == 0.0).find(|t| {
                [-1.0f32, 0.0, 1.0].iter().all(|u| [-1.0f32, 1.0].iter().all(|v| !open([p[0] + d[0] * (t + v) + d[1] * u * hw, p[1] + d[1] * (t + v) - d[0] * u * hw], path[i][2])))
            }).map(|t| (i, t))
        });
        for i in 0..n - 1 {
            let (p, q) = (at(i), at(i + 1));
            let len = dist2(p, q).sqrt();
            if len < 0.05 {
                continue;
            }
            let (yp, yq) = (path[i][2], path[i + 1][2]);
            let d = [(q[0] - p[0]) / len, (q[1] - p[1]) / len];
            let go = |t: f32| [p[0] + d[0] * t, p[1] + d[1] * t];
            let yaw = d[0].atan2(d[1]);
            if slope(i) {
                self.spaces.push(Space { y1: yq, ..rect_between(p, q, hw, yp, CORRIDOR, 0, 0.0) });
                let rise = yq - yp;
                let stair = len < rise.abs() * 6.0;
                self.tag(tag(if stair { links::FORM_STAIR } else { links::FORM_RAMP }));
                if stair && row.esc && rise.abs() > 2.5 && hw >= 2.4 {
                    // the pair against the wall on the right as one goes up
                    let (yaw, lo, f) = if rise > 0.0 { (yaw, yp, [d[0], d[1]]) } else { (yaw + std::f32::consts::PI, yq, [-d[0], -d[1]]) };
                    let ax = [f[1], -f[0]];
                    let u = -(hw - RIDE_HW - 0.15);
                    let c = go(len * 0.5);
                    let c = [c[0] + ax[0] * u, c[1] + ax[1] * u];
                    self.features.extend_from_slice(&[F_RIDE, c[0], lo, c[1], yaw, len, rise.abs()]);
                    // (one goes up on the right of those going up: people keep right)
                    let v = RIDE_V * len / len.hypot(rise);
                    for (k, v) in [(-1.0f32, v), (1.0, -v)] {
                        let c = [c[0] + ax[0] * k * RIDE_HW * 0.5, c[1] + ax[1] * k * RIDE_HW * 0.5];
                        self.belts.push(Belt { c, yaw, hx: RIDE_HW * 0.5, hz: len * 0.5, y0: lo, y1: lo + rise.abs(), v });
                    }
                }
                continue;
            }
            // (into the box as far as the doorway's reveal; round a knee by the half width; up to
            // a flight)
            let e0 = if i == 0 { 1.0 } else if slope(i - 1) { 0.0 } else { hw };
            let e1 = if i + 2 == n { 1.0 } else if slope(i + 1) { 0.0 } else { hw };
            self.spaces.push(rect_between(go(-e0), go(len + e1), hw, yp, CORRIDOR, 0, 0.0));
            let moving = if long == Some(i) && row.moving > 0.0 { row.moving.min(len - 2.0 * hw - 4.0) } else { 0.0 };
            if moving > 8.0 {
                // (one along each wall, the way for walking between them)
                self.walkway(go(len * 0.5), yaw, moving, yp, (hw - 0.15).max(WALKWAY_HW));
            }
            if let Some((_, t)) = gate.filter(|g| g.0 == i) {
                let c = go(t);
                self.features.extend_from_slice(&[F_GATES, c[0], yp, c[1], yaw, hw * 2.0, 2.0]);
            }
            self.tag(tag(if moving > 8.0 { links::FORM_WALKWAY } else { links::FORM_FLAT }));
            // signs: over the way in at either end, at each knee, and every 25 m between
            let sign = |t: f32, back: bool, place: u8| TransferSign { p: go(t), y: yp, yaw: if back { yaw + std::f32::consts::PI } else { yaw }, to: if back { row.a } else { row.b }, link, place };
            let (s0, s1) = (1.0f32.min(len * 0.5), (len - 1.0).max(len * 0.5));
            self.signs.push(sign(s0, false, if i == 0 { 0 } else { 2 }));
            self.signs.push(sign(s1, true, if i + 2 == n { 0 } else { 2 }));
            let k = (len / 25.0).round() as usize;
            for j in 1..k {
                for back in [false, true] {
                    self.signs.push(sign(len * j as f32 / k as f32, back, 1));
                }
            }
        }
        self.note_link(a, row, walk, path.to_vec());
    }

    /// Flights straight between two platforms that cross one over the other. The upper one has side
    /// platforms: a landing off the outer wall of each, on the lower line's axis, and from it a
    /// flight down along that axis, away from the crossing or, where the lower platform ends too
    /// soon, back under the upper line's tracks. To a lower island the flights go all the way; to
    /// lower side platforms by a hall under the upper tracks at floor `row.mid`. False where they
    /// do not cross or there is no room.
    fn cross(&mut self, a: &Hall, b: &Hall, row: &LinkRow, walk: f32) -> bool {
        let (up, lo) = if a.yp > b.yp { (a, b) } else { (b, a) };
        let (du, dl) = ([up.f.yaw.sin(), up.f.yaw.cos()], [lo.f.yaw.sin(), lo.f.yaw.cos()]);
        let den = du[0] * dl[1] - du[1] * dl[0];
        if den.abs() < 0.8 || !up.side || (lo.side && row.mid == 0.0) {
            return false;
        }
        let w = [lo.f.c[0] - up.f.c[0], lo.f.c[1] - up.f.c[1]];
        let zu = (w[0] * dl[1] - w[1] * dl[0]) / den;
        let zl = (w[0] * du[1] - w[1] * du[0]) / den;
        if zu.abs() > up.half - 6.0 || zl.abs() > lo.half + if row.spur { 40.0 } else { 0.0 } {
            return false;
        }
        let pi = std::f32::consts::PI;
        let link = self.links.len() as u16 + 1;
        let tag = SpaceTag { line: row.a, to: row.b, usage: links::USE_TRANSFER, form: links::FORM_CROSS, paid: true, link, name: a.name + 1 };
        let f = lo.f.clone();
        let level = |z0: f32, z1: f32, hx: f32, y: f32| Space { c: f.world([0.0, zl + (z0 + z1) * 0.5]), yaw: f.yaw, hx, hz: (z1 - z0).abs() * 0.5, y0: y, y1: y, clear: H_CONCOURSE, kind: CORRIDOR, level: 0, open_start: false, outline: None };
        const HX: f32 = 3.0;
        // (how much further out the corners of the upper platform's wall reach over the width)
        let skew = HX * (1.0 - den * den).max(0.0).sqrt() / den.abs();
        let off = SIDE_HALF_W / den.abs();
        let ym = if lo.side { row.mid } else { lo.yp };
        let run = flight_run(up.yp - ym);
        // under the upper line's track bed (1.4 m) with 3.2 m to walk
        let duck = (1.4 + 3.2) / (up.yp - ym) * run;
        let mut path = Vec::new();
        let mut spine = [0.0f32, 0.0];
        for (k, sg) in [-1.0f32, 1.0].into_iter().enumerate() {
            // (where the row names one of the upper line's platforms, only from that one)
            let out = up.f.local(f.world([0.0, zl + sg * (off + 3.0)]))[0];
            if matches!(if up.line == row.a { row.pa } else { row.pb }, Port::Side(k) if k as f32 * out < 0.0) {
                continue;
            }
            // the flight's head and foot, from the crossing outwards
            let away = (off + skew + 3.5, off + skew + 3.5 + run);
            let back = (off + skew + duck + 0.5, off + skew + duck + 0.5 - run);
            let fits = |foot: f32| lo.side || row.spur || (zl + sg * foot).abs() < lo.half - 3.0;
            let (head, foot) = if fits(away.1) {
                away
            } else if fits(back.1) && up.yp - ym > 5.0 {
                back
            } else {
                continue;
            };
            // the landing goes on over the flight that leaves it, or to its head
            let end = if foot > head { foot } else { head + 3.0 };
            // (with a way past the flight where it goes on over it)
            let pass = if foot > head { 0.0 } else { 0.9 };
            let land = level(sg * (off - 0.4 - skew), sg * end, HX + pass, up.yp);
            let c = land.world([pass, 0.0]);
            self.spaces.push(Space { c, ..land });
            let down = if foot > head { sg } else { -sg };
            let syaw = if down > 0.0 { f.yaw + pi } else { f.yaw };
            self.bank(&f, 0.0, zl + sg * (head + foot) * 0.5, syaw, run, ym, up.yp, false);
            spine[k] = foot + 2.5;
            let at = |z: f32| f.world([0.0, zl + sg * z]);
            self.signs.push(TransferSign { p: at(off + 1.0), y: up.yp, yaw: if sg > 0.0 { f.yaw } else { f.yaw + pi }, to: lo.line, link, place: 0 });
            self.signs.push(TransferSign { p: f.world([0.0, zl + sg * foot + down * 1.0]), y: ym, yaw: syaw, to: up.line, link, place: if lo.side { 2 } else { 0 } });
            if path.is_empty() {
                let (h, t) = (at(head), at(foot));
                path = vec![[h[0], h[1], up.yp], [t[0], t[1], ym]];
            }
        }
        if path.is_empty() {
            return false;
        }
        if row.spur {
            // from the platform's end to round the flight farthest from it
            let sg = if zl > 0.0 { 1.0 } else { -1.0 };
            let past = sg * zl + spine[(sg > 0.0) as usize] + 1.5;
            if past > lo.half {
                self.spaces.push(Space { hx: PLATFORM_HALF_W, ..level(sg * lo.half - zl, sg * past - zl, HX, ym) });
            }
        }
        if lo.side {
            // the hall between: along the axis from foot to foot, across it at the crossing, and
            // from there down to either platform
            self.spaces.push(level(-spine[0], spine[1], HX, ym));
            let run2 = flight_run(ym - lo.yp);
            let wide = run2 + 5.5;
            self.spaces.push(level(-wide, wide, SIDE_HALF_W, ym));
            for sg in [-1.0f32, 1.0] {
                let syaw = if sg > 0.0 { f.yaw } else { f.yaw + pi };
                for sx in [-(SIDE_HALF_W - 1.2), SIDE_HALF_W - 1.2] {
                    self.bank(&f, sx, zl + sg * (3.0 + run2 * 0.5), syaw, run2, lo.yp, ym, true);
                    self.signs.push(TransferSign { p: f.world([sx, zl + sg * (4.0 + run2)]), y: ym, yaw: syaw + pi, to: lo.line, link, place: 2 });
                    self.signs.push(TransferSign { p: f.world([sx, zl + sg * 2.0]), y: lo.yp, yaw: syaw, to: up.line, link, place: 0 });
                }
            }
            let t = f.world([SIDE_HALF_W - 1.2, zl - 3.0]);
            path.push([t[0], t[1], lo.yp]);
        }
        self.tag(tag);
        self.note_link(a, row, walk, path);
        true
    }

    /// Give every space laid since the last call this tag.
    pub(crate) fn tag(&mut self, t: SpaceTag) {
        self.feature_tags.truncate(self.features.len() / 7);
        self.feature_tags.resize(self.features.len() / 7, t);
        self.belt_tags.truncate(self.belts.len());
        self.belt_tags.resize(self.belts.len(), t);
        self.tags.truncate(self.spaces.len());
        self.tags.resize(self.spaces.len(), t);
    }

    /// Floors that meet at p within a step of each other count as one surface.
    /// For each space, the spaces whose bounds come within 1 m of its own (itself included):
    /// every probe of `build_walls` lies on or just outside a space's edge, so only these can
    /// hold it. (Checking all of them made the walls of the whole map take seconds.)
    fn neighbours(&self) -> Vec<Vec<usize>> {
        let bb: Vec<[f32; 4]> = self
            .spaces
            .iter()
            .map(|s| {
                let c = s.corners();
                let (mut x0, mut z0, mut x1, mut z1) = (f32::MAX, f32::MAX, f32::MIN, f32::MIN);
                for p in c {
                    x0 = x0.min(p[0]);
                    z0 = z0.min(p[1]);
                    x1 = x1.max(p[0]);
                    z1 = z1.max(p[1]);
                }
                [x0 - 1.0, z0 - 1.0, x1 + 1.0, z1 + 1.0]
            })
            .collect();
        // (sorted by x0, so each space meets only those whose spans can overlap its own)
        let mut order: Vec<usize> = (0..bb.len()).collect();
        order.sort_by(|a, b| bb[*a][0].partial_cmp(&bb[*b][0]).unwrap());
        let mut near = vec![Vec::new(); bb.len()];
        for (k, &i) in order.iter().enumerate() {
            for &j in &order[k..] {
                if bb[j][0] > bb[i][2] {
                    break;
                }
                if bb[j][1] <= bb[i][3] && bb[i][1] <= bb[j][3] {
                    near[i].push(j);
                    if j != i {
                        near[j].push(i);
                    }
                }
            }
        }
        for v in near.iter_mut() {
            v.sort_unstable();
        }
        near
    }

    /// Another floor continues at p (height y) past an edge of space i, where no flight's hole
    /// opens it. (Only the spaces near i are looked at.)
    fn joined_near(&self, near: &[usize], i: usize, p: P2, y: f32) -> bool {
        near.iter().any(|&j| {
            let s = &self.spaces[j];
            j != i && s.passes(y, 0.4, 0.4) && (s.level == self.spaces[i].level || s.kind == PLAT_STAIR || self.spaces[i].kind == PLAT_STAIR || self.is_link(j) || self.is_link(i)) && s.contains(p, 0.0) && (s.floor(p) - y).abs() < 0.4 && !self.in_hole_near(near, j, p)
        })
    }

    /// Space i is part of a transfer or a planned station (which joins floors of any level: a side platform's wall).
    fn is_link(&self, i: usize) -> bool {
        self.tags.get(i).is_some_and(|t| t.usage == links::USE_TRANSFER || t.form == crate::station_shape::FORM_PLAN)
    }

    /// How far below the floor at its top flight i (`s`) opens into it.
    pub(crate) fn flight_well(&self, i: usize, s: &Space) -> f32 {
        if self.planned(i) { PLAN_WELL } else { well_depth(s) }
    }

    /// Those of `near` that come within 0.5 m of the line from a to b (by their boxes): all that can
    /// hold a point looked at along that edge of a wall.
    fn along(&self, near: &[usize], a: P2, b: P2) -> Vec<usize> {
        let (c, h) = ([(a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5], [(b[0] - a[0]) * 0.5, (b[1] - a[1]) * 0.5]);
        near.iter()
            .copied()
            .filter(|&j| {
                let s = &self.spaces[j];
                let (dx, dz, far) = (s.c[0] - c[0], s.c[1] - c[1], s.hx + s.hz + h[0].abs() + h[1].abs() + 1.1);
                if dx * dx + dz * dz > far * far {
                    return false;
                }
                let l = s.local(c);
                let (sn, cs) = s.yaw.sin_cos();
                let r = [(h[0] * cs - h[1] * sn).abs(), (h[0] * sn + h[1] * cs).abs()];
                l[0].abs() <= s.hx + r[0] + 0.5 && l[1].abs() <= s.hz + r[1] + 0.5
            })
            .collect()
    }

    /// `in_hole`, looking only at the spaces `near` (`along`: all that come to where p is).
    fn in_hole_near(&self, near: &[usize], i: usize, p: P2) -> bool {
        let s = &self.spaces[i];
        if s.kind != CONCOURSE && s.kind != CORRIDOR && s.kind != PLATFORM && s.kind != LANDING {
            return false;
        }
        let y = s.floor(p);
        near.iter().map(|&j| (j, &self.spaces[j])).any(|(hi, h)| {
            // (a planned stair's landing, or its lower flight, less than a head under the floor its
            // upper flight ends on)
            if s.outline.is_some() && (h.kind == PLAT_STAIR || (h.kind == LANDING && !self.mids.contains(&hi))) && h.y0.max(h.y1) < y - 0.4 && h.y0.max(h.y1) > y - THROUGH_HEAD && h.contains(p, -0.01) {
                return h.floor(p) > y - THROUGH_HEAD;
            }
            if h.kind != PLAT_STAIR || !h.contains(p, -0.01) {
                return false;
            }
            let f = h.floor(p);
            let well = self.flight_well(hi, h);
            if (h.y1 - y).abs() < 0.4 {
                return f < y - 0.3 && f > y - well;
            }
            // (at a planned one as far as its sides are walls: past that people walk beneath it)
            // (a planned flight may go on through a floor between its two)
            if s.outline.is_some() && h.y0 < y - 0.4 && h.y1 > y + 0.4 {
                return f < y + s.clear && f > y - THROUGH_HEAD;
            }
            (h.y0 - y).abs() < 0.4 && if s.outline.is_some() { f < y + FLIGHT_HEAD.min(s.clear) } else { well.is_infinite() || f < y + s.clear }
        })
    }

    /// A street stair (or a transfer ramp rising out of a hall) passes through flat space i at
    /// p: its flight is there, above the floor but below the slab over it. The space's wall stays open across the flight (the stair comes
    /// down through it); the stair's own walls and the height bands keep both walkers apart.
    /// (Only the spaces `near` are looked at.)
    fn stair_through_near(&self, near: &[usize], i: usize, p: P2) -> bool {
        let s = &self.spaces[i];
        if self.planned(i) && s.kind != EXIT_STAIR && s.kind != PLAT_STAIR {
            // (a planned flight leaves a hall or platform through its wall, under its ceiling)
            let y = s.floor(p);
            return near.iter().filter(|&&j| self.planned(j)).map(|&j| &self.spaces[j]).any(|t| t.passes(y, 2.4, s.clear) && matches!(t.kind, EXIT_STAIR | PLAT_STAIR | LANDING) && t.contains(p, 0.0) && {
                let (f, top) = (t.floor(p), t.y0.max(t.y1));
                if t.y0 != t.y1 && (t.kind == EXIT_STAIR || t.kind == PLAT_STAIR) {
                    // (one that comes up to end on this floor crosses its edge a head's height
                    // before its top)
                    (f > y - 0.1 || (f > y - 2.4 && top > y - 0.3 && top < y + 0.3)) && f < y + s.clear && (f < y + s.clear - 0.3 || top > y + s.clear)
                } else {
                    // (a landing half way up)
                    t.kind == LANDING && f > y + 0.3 && f < y + s.clear
                }
            });
        }
        if s.level != 0 || s.y0 != s.y1 || s.kind == EXIT_STAIR || s.kind == PLAT_STAIR {
            return false;
        }
        near.iter().map(|&j| &self.spaces[j]).any(|t| (t.kind == EXIT_STAIR || (t.kind == CORRIDOR && t.y0 != t.y1)) && t.contains(p, 0.0) && {
            let f = t.floor(p);
            // (or it comes up through its floor to end on it: the exit of an elevated station)
            (f > s.y0 + 0.4 && f < s.y0 + s.clear + 0.6) || (s.kind == CONCOURSE && t.kind == EXIT_STAIR && (t.y0.max(t.y1) - s.y0).abs() < 0.1 && f < s.y0 + 0.4 && f > s.y0 - t.clear)
        })
    }

    /// A platform flight opens a hole in the floor at its top (all along a well, the last
    /// WELL_HEAD of rise of a tunnel), and where it stands in the hall at its foot there is no
    /// floor under it to walk.
    pub(crate) fn in_hole(&self, i: usize, p: P2) -> bool {
        let s = &self.spaces[i];
        if s.kind != CONCOURSE && s.kind != CORRIDOR && s.kind != PLATFORM && s.kind != LANDING {
            return false;
        }
        let y = s.floor(p);
        self.here(p).any(|(hi, h)| {
            // (a planned stair's landing, or its lower flight, less than a head under the floor its
            // upper flight ends on)
            if s.outline.is_some() && (h.kind == PLAT_STAIR || (h.kind == LANDING && !self.mids.contains(&hi))) && h.y0.max(h.y1) < y - 0.4 && h.y0.max(h.y1) > y - THROUGH_HEAD && h.contains(p, -0.01) {
                return h.floor(p) > y - THROUGH_HEAD;
            }
            if h.kind != PLAT_STAIR || !h.contains(p, -0.01) {
                return false;
            }
            let f = h.floor(p);
            let well = self.flight_well(hi, h);
            if (h.y1 - y).abs() < 0.4 {
                return f < y - 0.3 && f > y - well;
            }
            // (a well's whole flight stands in the hall at its foot, as a one-storey stair on
            // its platform; a tunnel only up to that hall's ceiling)
            // (at a planned one as far as its sides are walls: past that people walk beneath it)
            // (a planned flight may go on through a floor between its two)
            if s.outline.is_some() && h.y0 < y - 0.4 && h.y1 > y + 0.4 {
                return f < y + s.clear && f > y - THROUGH_HEAD;
            }
            (h.y0 - y).abs() < 0.4 && if s.outline.is_some() { f < y + FLIGHT_HEAD.min(s.clear) } else { well.is_infinite() || f < y + s.clear }
        })
    }

    fn build_walls(&mut self) {
        // (all the spaces are there: what is asked of them from here on goes by place)
        self.index = SpaceIndex::new(&self.spaces);
        let mut segs: [Vec<[P2; 2]>; 2] = [Vec::new(), Vec::new()];
        let mut bands: [Vec<[f32; 2]>; 2] = [Vec::new(), Vec::new()];
        let mut walls = Vec::new();
        let mut slots = 0;
        let step = 0.5f32;
        let near = self.neighbours();
        let mut wall_of: Vec<u32> = Vec::new();
        for (i, s) in self.spaces.iter().enumerate() {
            wall_of.resize(walls.len() / 8, i.wrapping_sub(1) as u32);
            // (a planned platform's walls are its floor's)
            if s.kind == PLATFORM && self.planned(i) {
                continue;
            }
            // (the game's rooms come with their own walls)
            if s.kind == ROOM || (i >= self.rooms_at && i < self.rooms_at + self.rooms_n) {
                continue;
            }
            let cs = s.corners();
            let shape = s.outline.as_deref();
            for e in 0..shape.map_or(4, |o| o.edges.len()) {
                if e == 0 && s.open_start {
                    continue;
                }
                let (a, b) = shape.map_or((cs[e % 4], cs[(e + 1) % 4]), |o| (o.edges[e].0, o.edges[e].1));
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
                if let Some(o) = shape {
                    nrm = o.edges[e].2;
                }
                let near = self.along(&near[i], a, b);
                let n = (len / step).ceil().max(1.0) as usize;
                let at = |t: f32| [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
                let open_at = |t: f32| {
                    let p = at(t);
                    let q = [p[0] + nrm[0] * 0.05, p[1] + nrm[1] * 0.05];
                    self.joined_near(&near, i, q, s.floor(p)) || self.stair_through_near(&near, i, q)
                        // (an edge of a room or hole where the floor is not: nothing to close)
                        || shape.is_some_and(|o| !o.inside([p[0] - nrm[0] * 0.05, p[1] - nrm[1] * 0.05]))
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
                // (2 cm to spare: two pieces laid end to end share this very line, but the ways are
                // stored to the centimetre, which turns one against the other by a few millimetres at
                // the corner and left 0.6 m of wall across the mouth of an escalator.)
                let inside = |t: f32| {
                    let p = at(t);
                    let y = s.floor(p);
                    near.iter().any(|&j| {
                        let o = &self.spaces[j];
                        j != i && (o.level == s.level || o.kind == PLAT_STAIR || s.kind == PLAT_STAIR || self.is_link(j) || self.is_link(i)) && o.contains(p, 0.02) && (o.floor(p) - y).abs() < 0.4
                    }) || self.stair_through_near(&near, i, p)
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
                // A slot narrower than the step between two floors that both meet this edge (a
                // passage beside a hall, their walls 0.4 m apart) lies between two open samples:
                // where no one floor holds both, look every few cm for it, and close it.
                let slot = |ta: f32, tb: f32| {
                    let q = |t: f32| {
                        let p = at(t);
                        ([p[0] + nrm[0] * 0.05, p[1] + nrm[1] * 0.05], s.floor(p))
                    };
                    let ((qa, _), (qb, yb)) = (q(ta), q(tb));
                    let one = near.iter().any(|&j| {
                        let o = &self.spaces[j];
                        j != i && o.contains(qa, 0.0) && o.contains(qb, 0.0) && (o.floor(qb) - yb).abs() < 0.6
                    });
                    if one { None } else { (1..10).map(|m| ta + (tb - ta) * m as f32 / 10.0).find(|&t| !open_at(t)) }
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
                            push_wall(&mut walls, &mut segs, &mut bands, s, at(t0), at(t1), self.flight_well(i, s));
                            run = None;
                        }
                        (true, None) if k > 0 => {
                            if let Some(m) = slot(last_t, t) {
                                let (t0, t1) = ((cross(m, last_t) - ov).max(0.0), (cross(m, t) + ov).min(1.0));
                                push_wall(&mut walls, &mut segs, &mut bands, s, at(t0), at(t1), self.flight_well(i, s));
                                slots += 1;
                            }
                        }
                        _ => {}
                    }
                    last_t = t;
                }
                if let Some(t0) = run {
                    push_wall(&mut walls, &mut segs, &mut bands, s, at(t0), b, self.flight_well(i, s));
                }
            }
        }
        wall_of.resize(walls.len() / 8, self.spaces.len().wrapping_sub(1) as u32);
        self.wall_of = wall_of;
        // where a planned flight goes out through a floor's wall well over that floor, the wall
        // goes on under it (it was open down to the floor, a way into the ground)
        let mut under = Vec::new();
        for i in (0..self.spaces.len()).filter(|&i| self.planned(i)) {
            let s = &self.spaces[i];
            let Some(o) = s.outline.as_deref().filter(|_| s.kind != PLATFORM && s.kind != PLAT_STAIR && s.kind != EXIT_STAIR) else { continue };
            for (a, b, out) in &o.edges {
                let near = self.along(&near[i], *a, *b);
                // (no flight by this edge that could be over its floor)
                let flights: Vec<usize> = near.iter().copied().filter(|&j| self.planned(j) && matches!(self.spaces[j].kind, PLAT_STAIR | EXIT_STAIR | LANDING)).collect();
                if flights.is_empty() {
                    continue;
                }
                let n = (dist2(*a, *b).sqrt() / 0.25).ceil().max(1.0) as usize;
                let at = |t: f32| [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
                for k in 0..n {
                    let (c, m, d) = (at(k as f32 / n as f32), at((k as f32 + 0.5) / n as f32), at((k + 1) as f32 / n as f32));
                    let y = s.floor(m);
                    if !o.inside([m[0] - out[0] * 0.05, m[1] - out[1] * 0.05]) {
                        continue;
                    }
                    // (the flight's underside at q: the lowest over the floor by a step or more)
                    let over = |q: P2| flights.iter().map(|&j| &self.spaces[j]).filter(|t| t.passes(y, 0.0, s.clear + 0.2) && t.contains(q, 0.05)).map(|t| t.floor(q) - 0.2).filter(|f| *f > y + 0.3 && *f < y + s.clear).fold(f32::MAX, f32::min);
                    let q = [m[0] + out[0] * 0.05, m[1] + out[1] * 0.05];
                    let f = over(q);
                    if f == f32::MAX || self.joined_near(&near, i, q, y) || !self.stair_through_near(&near, i, q) {
                        continue;
                    }
                    let end = |p: P2| Some(over([p[0] + out[0] * 0.05, p[1] + out[1] * 0.05])).filter(|v| *v < f32::MAX).unwrap_or(f);
                    let (fc, fd) = (end(c), end(d));
                    let lv = (s.level as usize).min(1);
                    segs[lv].push([c, d]);
                    bands[lv].push([y - 0.05, (fc.min(fd) - 0.25).max(y + 0.05)]);
                    under.push((i, c, d, fc, fd));
                }
            }
        }
        self.under_walls = under;
        if std::env::var_os("KTA_DEBUG_SLOTS").is_some() {
            eprintln!("slots closed {slots}, walls {}", walls.len() / 8);
        }
        // Hole railings: glass balustrades along the sides and low end of each platform stair's
        // opening in the floor at its top; the stair sides are solid walls down to its foot.
        bands[0].resize(segs[0].len(), ANY);
        for (i, s) in self.spaces.iter().enumerate().filter(|x| x.1.kind == PLAT_STAIR) {
            let cs = s.corners();
            for (a, b) in [(cs[1], cs[2]), (cs[3], cs[0])] {
                rail(&mut segs[1], &mut bands[1], s, a, b, self.flight_well(i, s));
            }
            // The low end of the opening is a railing upstairs (the way out downstairs).
            let t = (self.flight_well(i, s) / (s.y1 - s.y0).abs()).min(1.0);
            let lz = s.hz - 2.0 * s.hz * t;
            // (a planned flight up to a landing has no floor over its foot, and no opening in one)
            let beyond = s.world([0.0, lz - 0.2]);
            if self.planned(i) && !self.spaces.iter().enumerate().any(|(k, f)| k != i && self.planned(k) && f.contains(beyond, 0.0) && (-0.15..0.4).contains(&(f.floor(beyond) - s.y1)) && !self.in_hole(k, beyond)) {
                continue;
            }
            segs[1].push([s.world([-s.hx, lz]), s.world([s.hx, lz])]);
            // (a planned stair may pass just under the slab, on its way round a bend)
            bands[1].push([s.y1 - if self.planned(i) { 0.05 } else { 0.3 }, s.y1 + 1.2]);
        }
        // (gate lines and machines stand on their hall's floor, so a street stair coming down
        // over them, or a walker on the hall below or above, clears them)
        let feats = self.features.clone();
        // (segments lower than the walls: gate cabinets and fences, their index and top)
        let mut low: Vec<(usize, f32)> = Vec::new();
        self.gates.clear();
        for (fi, f) in feats.chunks(7).enumerate() {
            let (kind, x, z, yaw, a) = (f[0], f[1], f[3], f[4], f[5]);
            let conc = [f[2] - 0.3, f[2] + 2.2];
            let (sn, csn) = yaw.sin_cos();
            let ax = [csn, -sn];
            let az = [sn, csn];
            let pt = |u: f32, v: f32| [x + ax[0] * u + az[0] * v, z + ax[1] * u + az[1] * v];
            if kind == F_GATES {
                // The bank (gate_pieces): cabinets as boxes, the fence as one line, the lanes as
                // flaps the game opens and shuts (`gates`). Cabinets and fence are low enough to
                // vault (their tops below), the flaps are passed over in the air (resolve_gates).
                let y = f[2];
                let l = GATE_CAB_L * 0.5;
                for (u0, u1, k) in self.gate_line(fi, a) {
                    match k {
                        GP_FENCE => {
                            low.push((segs[0].len(), y + GATE_FENCE_H));
                            segs[0].push([pt(u0, 0.0), pt(u1, 0.0)]);
                            bands[0].push(conc);
                        }
                        GP_CABINET => {
                            let q = [pt(u0, -l), pt(u1, -l), pt(u1, l), pt(u0, l)];
                            for k in 0..4 {
                                low.push((segs[0].len(), y + GATE_CAB_H));
                                segs[0].push([q[k], q[(k + 1) % 4]]);
                                bands[0].push(conc);
                            }
                        }
                        _ => self.gates.push(GateLane { a: pt(u0, 0.0), b: pt(u1, 0.0), y, open: false, transfer: f[6].abs() > 1.5 }),
                    }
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
                let e = Space { c: [x, z], yaw, hx: 1.15, hz: run * 0.5, y0: f[2], y1: f[2] + rise, clear: 3.0, kind: PLAT_STAIR, level: 1, open_start: false, outline: None };
                for k in 0..4 {
                    rail(&mut segs[1], &mut bands[1], &e, q[k], q[(k + 1) % 4], well_depth(&e));
                }
            }
        }
        // Balustrades of the escalators and walkways one rides: either side and between the two.
        for f in feats.chunks(7).filter(|f| f[0] == F_RIDE || f[0] == F_WALKWAY) {
            let (x, z, yaw, run) = (f[1], f[3], f[4], f[5]);
            let (rise, hw) = if f[0] == F_RIDE { (f[6], RIDE_HW) } else { (0.0, f[6] * 0.5) };
            let e = Space { c: [x, z], yaw, hx: hw, hz: run * 0.5, y0: f[2], y1: f[2] + rise, clear: 1.0, kind: PLAT_STAIR, level: 1, open_start: false, outline: None };
            let inner = if f[0] == F_RIDE { 0.0 } else { hw - WALKWAY_HW };
            for u in [-hw, -inner, inner, hw] {
                let n = run.ceil().max(1.0) as usize;
                for k in 0..n {
                    let at = |t: f32| e.world([u, run * (t / n as f32 - 0.5)]);
                    let (p, q) = (at(k as f32), at(k as f32 + 1.0));
                    let (fp, fq) = (e.floor(p), e.floor(q));
                    segs[0].push([p, q]);
                    bands[0].push([fp.min(fq) - 0.1, fp.max(fq) + 1.1]);
                }
            }
        }
        // The rides' low walls and the columns of planned stations.
        for (g, b) in &self.guards {
            segs[0].push(*g);
            bands[0].push(*b);
        }
        // Screen doors along both platform edges (the platform space edge already walls them).
        // Side platforms: the screen doors stand inside the space, either side of the tracks.
        // (a planned station's are the edges of its floors)
        for sp in self.spaces.iter().filter(|s| s.kind == PLATFORM && s.hx > 7.0 && s.outline.is_none()) {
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
        for (i, t) in low {
            self.tops[0][i] = t;
        }
        self.segs = segs;
        self.bands = bands;
        self.rebuild_grids();
        self.index = SpaceIndex::new(&self.spaces);
    }

    fn rebuild_grids(&mut self) {
        self.begin_rebuild();
        while !self.rebuild_step(usize::MAX) {}
    }

    /// Start rebuilding the wall grids (finished by `rebuild_step`).
    fn begin_rebuild(&mut self) {
        // Per walker height, from BIN_TOP down past the deepest floor: the segments of every
        // level whose band meets the body of a walker standing anywhere in the bin. Stacked
        // floors (a landing over a platform, a concourse over a deep stair) so never meet each
        // other's walls. Neighbouring bins that hold the same segments share one grid; a grid
        // whose segments spread far (stations kilometres apart at one depth) gets coarser cells.
        let deepest = self.spaces.iter().map(|s| s.y0.min(s.y1)).fold(Y_PLATFORM, f32::min);
        let top = self.top_bin();
        let n = ((top - deepest + 1.0) / BIN).ceil() as usize;
        self.rebuild = Some(Rebuild { n, top, scanned: 0, runs: None, starts: vec![Vec::new(); n], ends: vec![Vec::new(); n], active: Default::default(), applied: 0, next: 0, part: None, grids: Vec::new(), bin_grid: Vec::new() });
    }

    /// Build wall grids of the rebuild going on until about `work` segments have been gone over
    /// (at least one grid); true once it is done and the new grids are in use (also when no
    /// rebuild was going on).
    pub fn rebuild_step(&mut self, work: usize) -> bool {
        let Some(mut r) = self.rebuild.take() else { return true };
        let mut done = 0usize;
        // every entry into the bins it is in, a part at a time
        let (n0, n1) = (self.bands[0].len(), self.bands[1].len());
        let total = n0 + n1 + self.room_bands.len();
        while r.runs.is_none() && (done == 0 || done < work) {
            let end = (r.scanned + SCAN_CHUNK).min(total);
            for e in r.scanned..end {
                let band = if e < n0 { &self.bands[0][e] } else if e < n0 + n1 { &self.bands[1][e - n0] } else { &self.room_bands[e - n0 - n1] };
                let (a, b) = bin_span(band, r.n, r.top);
                if a > b {
                    continue;
                }
                r.starts[a].push(e as u32);
                if b + 1 < r.n {
                    r.ends[b + 1].push(e as u32);
                }
            }
            done = done.saturating_add((end - r.scanned) / 4 + 1);
            r.scanned = end;
            if end == total {
                // a new run of bins wherever the set changes
                let n = r.n;
                let cuts: Vec<usize> = (0..n).filter(|&k| k == 0 || !r.starts[k].is_empty() || !r.ends[k].is_empty()).collect();
                r.runs = Some((0..cuts.len()).map(|i| (cuts[i], cuts.get(i + 1).map_or(n, |&c| c) - 1)).collect());
            }
        }
        let nruns = r.runs.as_ref().map_or(usize::MAX, |v| v.len());
        while r.next < nruns && (done == 0 || done < work) {
            let (k, last) = r.runs.as_ref().unwrap()[r.next];
            // a grid part made: REBUILD_CHUNK more of its segments
            if let Some(p) = r.part.as_mut() {
                let n = p.sg.len();
                let end = (p.at + REBUILD_CHUNK).min(if p.at < n { n } else { 2 * n });
                for i in p.at..end {
                    let s = p.sg[i % n];
                    let c = seg_cells(&s, p.mn, p.cell);
                    if i < n {
                        p.build.count(c);
                    } else {
                        p.build.fill(c, (i - n) as u32);
                    }
                }
                if end == n {
                    p.build.start_fill();
                }
                done = done.saturating_add(end - p.at + 1);
                p.at = end;
                if end == 2 * n {
                    let p = r.part.take().unwrap();
                    let walls = p.sg.len() as u32;
                    r.grids.push(SegGrid { min: p.mn, cell: p.cell, w: p.w, h: p.h, cells: p.build.finish(), segs: p.sg, heights: p.tp, walls, signs: 0, gaps: Vec::new() });
                    for _ in k..=last {
                        r.bin_grid.push(r.grids.len() - 1);
                    }
                    r.next += 1;
                }
                continue;
            }
            // the entries of bin k: those of the bin before, less the ended, with the started
            while r.applied <= k {
                for &e in &r.ends[r.applied] {
                    r.active.remove(&e);
                }
                for &e in &r.starts[r.applied] {
                    r.active.insert(e);
                }
                r.applied += 1;
            }
            let mut sg: Vec<[P2; 2]> = Vec::with_capacity(r.active.len());
            let mut tp: Vec<f32> = Vec::with_capacity(r.active.len());
            for &e in &r.active {
                let e = e as usize;
                {
                    if e < n0 {
                        sg.push(self.segs[0][e]);
                        tp.push(self.tops[0][e]);
                    } else if e < n0 + n1 {
                        sg.push(self.segs[1][e - n0]);
                        tp.push(self.tops[1][e - n0]);
                    } else {
                        // (the game's rooms as a third list)
                        sg.push(self.room_segs[e - n0 - n1]);
                        tp.push(50.0);
                    }
                }
            }
            let (mut mn, mut mx) = ([f32::MAX; 2], [f32::MIN; 2]);
            for q in sg.iter().flatten() {
                mn = [mn[0].min(q[0]), mn[1].min(q[1])];
                mx = [mx[0].max(q[0]), mx[1].max(q[1])];
            }
            let area = if sg.is_empty() { 0.0 } else { (mx[0] - mn[0]).max(1.0) * (mx[1] - mn[1]).max(1.0) };
            let cell = (area / GRID_CELLS).sqrt().max(12.0);
            done = done.saturating_add(sg.len() / 8 + 1);
            if sg.len() <= REBUILD_CHUNK {
                r.grids.push(SegGrid::from_segments(&sg, &tp, cell));
                for _ in k..=last {
                    r.bin_grid.push(r.grids.len() - 1);
                }
                done = done.saturating_add(sg.len());
                r.next += 1;
            } else {
                // a big grid: over the box of all its segments, filled a part at a time
                // (extent as SegGrid::from_segments gives it)
                let w = (((mx[0] - mn[0]) / cell).ceil() as usize).max(1) + 1;
                let h = (((mx[1] - mn[1]) / cell).ceil() as usize).max(1) + 1;
                r.part = Some(GridPart { build: crate::cellgrid::CellGrid::build_parts(w, h), mn, cell, w, h, sg, tp, at: 0 });
            }
        }
        if r.next < nruns {
            self.rebuild = Some(r);
            return false;
        }
        self.grids = r.grids;
        self.bin_grid = r.bin_grid;
        self.bin_top = r.top;
        true
    }

    /// Flat floors indexed by cell (`floor_below_in`).
    fn floor_index(&self) -> FloorIndex {
        let mut cells: FastMap<(i32, i32), Vec<u32>> = FastMap::default();
        for (i, s) in self.spaces.iter().enumerate() {
            if s.y0 != s.y1 {
                continue;
            }
            let (mut mn, mut mx) = ([f32::MAX; 2], [f32::MIN; 2]);
            for q in [[-1.0, -1.0], [1.0, -1.0], [1.0, 1.0], [-1.0, 1.0f32]] {
                let p = s.world([q[0] * (s.hx + 0.5), q[1] * (s.hz + 0.5)]);
                mn = [mn[0].min(p[0]), mn[1].min(p[1])];
                mx = [mx[0].max(p[0]), mx[1].max(p[1])];
            }
            for cz in (mn[1] / FLOOR_CELL).floor() as i32..=(mx[1] / FLOOR_CELL).floor() as i32 {
                for cx in (mn[0] / FLOOR_CELL).floor() as i32..=(mx[0] / FLOOR_CELL).floor() as i32 {
                    cells.entry((cx, cz)).or_default().push(i as u32);
                }
            }
        }
        FloorIndex { cells }
    }

    /// `floor_below` through an index of the flat floors.
    fn floor_below_in(&self, ix: &FloorIndex, p: P2, y: f32, level: usize) -> Option<f32> {
        let key = ((p[0] / FLOOR_CELL).floor() as i32, (p[1] / FLOOR_CELL).floor() as i32);
        ix.cells.get(&key)?.iter().map(|&i| &self.spaces[i as usize]).filter(|s| (s.level as usize).min(1) == level && s.y0 <= y + 0.05 && s.contains(p, 0.3)).map(|s| s.y0).fold(None, |m: Option<f32>, v| Some(m.map_or(v, |m| m.max(v))))
    }

    /// Shop bays off the hall walls: per bay 6 floats — centre x, z, yaw (local +z points into the
    /// bay, away from the hall), half width along the wall, half depth, floor (the hall's). Each
    /// becomes a space on that floor, so the walls open where a bay meets its hall and close round
    /// the bay. Call before `add_boxes` (the walls are derived again).
    pub fn add_bays(&mut self, b: &[f32]) {
        for q in b.chunks_exact(6) {
            self.spaces.push(Space { c: [q[0], q[1]], yaw: q[2], hx: q[3], hz: q[4], y0: q[5], y1: q[5], clear: H_SHOP, kind: SHOP, level: 0, open_start: false, outline: None });
        }
        self.tag(SpaceTag::default());
        self.build_walls();
    }

    /// The highest flat floor of `level` under p no higher than y (furniture stands on it).
    fn floor_below(&self, p: P2, y: f32, level: usize) -> Option<f32> {
        self.spaces
            .iter()
            .filter(|s| (s.level as usize).min(1) == level && s.y0 == s.y1 && s.y0 <= y + 0.05 && s.contains(p, 0.3))
            .map(|s| s.y0)
            .fold(None, |m: Option<f32>, v| Some(m.map_or(v, |m| m.max(v))))
    }

    /// Solid furniture (columns, benches, bins): per box 10 floats — level (0 concourse,
    /// 1 platform), top height, then four corners x, z in order.
    pub fn add_boxes(&mut self, b: &[f32]) {
        self.push_boxes(b);
        self.rebuild_grids();
    }

    /// `add_boxes` a part at a time: the boxes are in the lists at once, in the walls a walker
    /// meets once `begin_rebuild_boxes` and `rebuild_step` have rebuilt the grids.
    pub fn push_boxes(&mut self, b: &[f32]) {
        let ix = self.floor_index();
        for q in b.chunks_exact(10) {
            let lv = (q[0] as usize).min(1);
            for k in 0..4 {
                let a = [q[2 + k * 2], q[3 + k * 2]];
                let c = [q[2 + ((k + 1) % 4) * 2], q[3 + ((k + 1) % 4) * 2]];
                self.segs[lv].push([a, c]);
                self.tops[lv].push(q[1]);
                // furniture stands on the floor under it: a stair passing above, or a walker on a
                // hall stacked under it, clears it (on the platforms and landings: up to 5 m
                // tall, a column, from its floor)
                let base = if lv == 0 { self.floor_below_in(&ix, a, q[1], 0).map_or(q[1] - 3.2, |f| f - 0.3) } else { q[1] - 5.0 };
                self.bands[lv].push([base, q[1]]);
            }
        }
    }

    /// `push_boxes` for furniture whose foot is known (planned stations, where the floor under a
    /// box in a room off the hall may be another storey's): per box its foot, its top, four corners.
    pub fn push_boxes_on(&mut self, b: &[f32]) {
        for q in b.chunks_exact(10) {
            for k in 0..4 {
                let j = (k + 1) % 4;
                self.segs[0].push([[q[2 + k * 2], q[3 + k * 2]], [q[2 + j * 2], q[3 + j * 2]]]);
                self.tops[0].push(q[1]);
                self.bands[0].push([q[0], q[1]]);
            }
        }
    }

    /// `add_boxes` as it was before the staged rebuild: every floor scanned for every corner,
    /// every band for every bin. Kept for examples/boxtime.rs to check the grids against.
    #[doc(hidden)]
    pub fn add_boxes_reference(&mut self, b: &[f32]) {
        for q in b.chunks_exact(10) {
            let lv = (q[0] as usize).min(1);
            for k in 0..4 {
                let a = [q[2 + k * 2], q[3 + k * 2]];
                let c = [q[2 + ((k + 1) % 4) * 2], q[3 + ((k + 1) % 4) * 2]];
                self.segs[lv].push([a, c]);
                self.tops[lv].push(q[1]);
                let base = if lv == 0 { self.floor_below(a, q[1], 0).map_or(q[1] - 3.2, |f| f - 0.3) } else { q[1] - 5.0 };
                self.bands[lv].push([base, q[1]]);
            }
        }
        let deepest = self.spaces.iter().map(|s| s.y0.min(s.y1)).fold(Y_PLATFORM, f32::min);
        let top = self.top_bin();
        let n = ((top - deepest + 1.0) / BIN).ceil() as usize;
        self.grids.clear();
        self.bin_grid.clear();
        self.bin_top = top;
        let mut last: Option<Vec<(usize, usize)>> = None;
        for k in 0..n {
            let hi = top - k as f32 * BIN;
            let lo = hi - BIN;
            let mut ids = Vec::new();
            for lv in 0..2 {
                for (j, b) in self.bands[lv].iter().enumerate() {
                    if b[0] < hi + BODY_HI && b[1] > lo + BODY_LO {
                        ids.push((lv, j));
                    }
                }
            }
            for (j, b) in self.room_bands.iter().enumerate() {
                if b[0] < hi + BODY_HI && b[1] > lo + BODY_LO {
                    ids.push((2, j));
                }
            }
            if last.as_ref() != Some(&ids) {
                let sg: Vec<[P2; 2]> = ids.iter().map(|&(lv, j)| if lv == 2 { self.room_segs[j] } else { self.segs[lv][j] }).collect();
                let tp: Vec<f32> = ids.iter().map(|&(lv, j)| if lv == 2 { 50.0 } else { self.tops[lv][j] }).collect();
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
    /// Per height bin: its grid's number, segments, heights, cell, a hash of its cells' lists,
    /// box and wall count (examples/boxtime.rs compares two ways of building the grids).
    #[doc(hidden)]
    pub fn grid_dump(&self) -> Vec<(usize, Vec<[P2; 2]>, Vec<f32>, f32, u64, P2, usize, usize, u32)> {
        self.bin_grid
            .iter()
            .map(|&g| {
                let q = &self.grids[g];
                let mut h: u64 = 1469598103934665603;
                for z in 0..q.h as i64 {
                    for x in 0..q.w as i64 {
                        for &id in q.cells.get(x, z) {
                            h = (h ^ (id as u64 + 1)).wrapping_mul(1099511628211);
                        }
                        h = (h ^ 0xffff).wrapping_mul(1099511628211);
                    }
                }
                (g, q.segs.clone(), q.heights.clone(), q.cell, h, q.min, q.w, q.h, q.walls)
            })
            .collect()
    }

    /// Start rebuilding the wall grids with the boxes pushed (see `rebuild_step`). The grids
    /// before are let go at once (their room serves the new ones): no walls until the rebuild is
    /// done, so call it before the underground opens.
    pub fn begin_rebuild_boxes(&mut self) {
        self.grids = Vec::new();
        self.bin_grid = Vec::new();
        self.begin_rebuild();
    }

    /// Rooms below the street added by the game, replacing the ones it added before: per space
    /// 10 floats — centre x, z, yaw, half width, half depth, floor at local -z and +z, clear
    /// height, kind (EXIT_STAIR for the piece open to the street at its -z edge, ROOM otherwise),
    /// 1 if its -z edge is open. Per wall 6 floats — x0, z0, x1, z1 and the band of walker heights
    /// it stops (bottom, top). The station's own spaces and walls are left as they are.
    pub fn set_rooms(&mut self, spaces: &[f32], walls: &[f32]) {
        if self.rooms_n > 0 {
            self.spaces.drain(self.rooms_at..self.rooms_at + self.rooms_n);
            let (a, b) = (self.rooms_at.min(self.tags.len()), (self.rooms_at + self.rooms_n).min(self.tags.len()));
            self.tags.drain(a..b);
        }
        self.rooms_at = self.spaces.len();
        self.rooms_n = 0;
        for q in spaces.chunks_exact(10) {
            let kind = if q[8] as u8 == EXIT_STAIR { EXIT_STAIR } else { ROOM };
            self.spaces.push(Space { c: [q[0], q[1]], yaw: q[2], hx: q[3], hz: q[4], y0: q[5], y1: q[6], clear: q[7], kind, level: 0, open_start: q[9] > 0.5, outline: None });
            self.rooms_n += 1;
        }
        self.room_segs.clear();
        self.room_bands.clear();
        for w in walls.chunks_exact(6) {
            self.room_segs.push([[w[0], w[1]], [w[2], w[3]]]);
            self.room_bands.push([w[4], w[5]]);
        }
        self.index = SpaceIndex::new(&self.spaces);
        self.rebuild_grids();
    }

    /// The height bin a walker standing at y is in: its floor and top.
    pub(crate) fn bin_of(&self, y: f32) -> [f32; 2] {
        let hi = self.bin_top - ((self.bin_top - y) / BIN).floor() * BIN;
        [hi - BIN + BODY_LO, hi + BODY_HI]
    }

    /// Every wall a walker can meet and its height band.
    pub(crate) fn each_wall(&self, f: &mut dyn FnMut(&[P2; 2], [f32; 2])) {
        for k in 0..2 {
            for (s, b) in self.segs[k].iter().zip(&self.bands[k]) {
                f(s, *b);
            }
        }
        for (s, b) in self.room_segs.iter().zip(&self.room_bands) {
            f(s, *b);
        }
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
        let k = ((self.bin_top - y) / BIN).floor().clamp(0.0, (self.bin_grid.len() - 1) as f32) as usize;
        &self.grids[self.bin_grid[k]]
    }

    /// Flat floor s is not there to walk on at p, for a street stair or transfer ramp: one stands
    /// on it, too low over it to walk beneath, or comes up through it (an elevated station's exit
    /// into its concourse; the flight's own side walls close the opening off). The way there is
    /// the flight. (Left in, the flat floor is always the nearer one to a walker standing on it,
    /// who then walks on through the flight and never climbs, or never goes down, it.)
    pub(crate) fn under_flight(&self, s: &Space, p: P2) -> bool {
        s.y0 == s.y1
            && self.here(p).any(|(_, h)| {
                if !(h.kind == EXIT_STAIR || h.kind == CORRIDOR) || h.y0 == h.y1 || !h.contains(p, -0.01) {
                    return false;
                }
                let (lo, hi, f) = (h.y0.min(h.y1), h.y0.max(h.y1), h.floor(p));
                ((lo - s.y0).abs() < 0.1 && f < s.y0 + FLIGHT_HEAD) || ((hi - s.y0).abs() < 0.1 && f > s.y0 - h.clear)
            })
    }

    /// The spaces that may lie within a metre of p, in their order.
    pub(crate) fn here(&self, p: P2) -> impl Iterator<Item = (usize, &Space)> + '_ {
        let x = &self.index;
        let (some, all) = if x.n != self.spaces.len() {
            (&[][..], self.spaces.len())
        } else {
            let (i, j) = ((p[0] / INDEX_CELL).floor() as i32 - x.from.0, (p[1] / INDEX_CELL).floor() as i32 - x.from.1);
            if i < 0 || j < 0 || i >= x.size.0 || j >= x.size.1 {
                (&[][..], 0)
            } else {
                let c = (j * x.size.0 + i) as usize;
                (&x.ids[x.start[c] as usize..x.start[c + 1] as usize], 0)
            }
        };
        some.iter().map(|&i| i as usize).chain(0..all).map(|i| (i, &self.spaces[i]))
    }

    /// Floor under p nearest to the walker's current height (None = no space here).
    pub fn floor(&self, p: P2, y: f32) -> Option<f32> {
        let mut best: Option<f32> = None;
        for (i, s) in self.here(p) {
            if !s.contains(p, 0.0) || self.in_hole(i, p) || self.under_flight(s, p) {
                continue;
            }
            let f = s.floor(p);
            if (f - y).abs() < 0.7 && best.map_or(true, |b| (f - y).abs() < (b - y).abs()) {
                best = Some(f);
            }
        }
        if best.is_none() && !self.shapes.is_empty() {
            // (a plan's pieces meet to the centimetre they were drawn to: no crack between them)
            for (i, s) in self.here(p) {
                if self.planned(i) && s.contains(p, 0.04) && !self.in_hole(i, p) {
                    let f = s.floor(p);
                    if (f - y).abs() < 0.7 && best.map_or(true, |b| (f - y).abs() < (b - y).abs()) {
                        best = Some(f);
                    }
                }
            }
        }
        best
    }

    /// Ceiling above p at the walker's height (for the camera).
    pub fn ceiling(&self, p: P2, y: f32) -> f32 {
        let mut c = f32::MAX;
        for (i, s) in self.here(p) {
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

    /// The belt (escalator or walkway) under a walker at p with feet at y: how fast it carries him,
    /// over the plan.
    pub fn carry(&self, p: P2, y: f32) -> Option<P2> {
        self.belts.iter().find_map(|b| {
            let d = [p[0] - b.c[0], p[1] - b.c[1]];
            let (s, c) = b.yaw.sin_cos();
            let l = [d[0] * c - d[1] * s, d[0] * s + d[1] * c];
            if l[0].abs() > b.hx || l[1].abs() > b.hz {
                return None;
            }
            let f = b.y0 + (b.y1 - b.y0) * (l[1] + b.hz) / (2.0 * b.hz);
            ((f - y).abs() < 0.5).then_some([s * b.v, c * b.v])
        })
    }

    /// The pieces of the gate line that is feature fi, `a` metres wide.
    pub fn gate_line(&self, fi: usize, a: f32) -> Vec<(f32, f32, u8)> {
        match self.gate_lanes.iter().find(|g| g.0 == fi) {
            // (one of the counted lanes is the wide one; as many as fit)
            Some(&(_, n)) => {
                let fit = ((a - GATE_WIDE_W - 2.0 * GATE_CAB_W) / (GATE_CAB_W + GATE_LANE_W)).floor().max(0.0) as usize;
                gate_bank(a, (n - 1).min(fit))
            }
            None => gate_pieces(a),
        }
    }

    /// Open or shut fare gate lane i (out of range: nothing).
    pub fn set_gate_open(&mut self, i: usize, open: bool) {
        if let Some(g) = self.gates.get_mut(i) {
            g.open = open;
        }
    }

    /// Push a walker of radius r with feet at y out of the closed flaps near p; flaps whose top
    /// is at or below `clear` (a jump or vault over them) are passed over.
    pub fn resolve_gates(&self, p: &mut P2, r: f32, y: f32, clear: f32) {
        for g in &self.gates {
            if g.open || (g.y - y).abs() > 1.2 || g.y + GATE_FLAP_TOP <= clear {
                continue;
            }
            if (g.a[0] - p[0]).abs() > 2.0 || (g.a[1] - p[1]).abs() > 2.0 {
                continue;
            }
            let (c, _) = closest_on_segment(*p, g.a, g.b);
            let d = [p[0] - c[0], p[1] - c[1]];
            let l2 = d[0] * d[0] + d[1] * d[1];
            if l2 < r * r && l2 > 1e-10 {
                let l = l2.sqrt();
                p[0] += d[0] / l * (r - l);
                p[1] += d[1] / l * (r - l);
            }
        }
    }

    /// First closed flap along the 3D segment a -> b as a fraction of its length (1 = clear).
    pub fn raycast_gates(&self, a: [f32; 3], b: [f32; 3]) -> f32 {
        let d = [b[0] - a[0], b[2] - a[2]];
        let mut best = 1.0f32;
        for g in self.gates.iter().filter(|g| !g.open) {
            let e = [g.b[0] - g.a[0], g.b[1] - g.a[1]];
            let den = d[0] * e[1] - d[1] * e[0];
            if den.abs() < 1e-8 {
                continue;
            }
            let w = [g.a[0] - a[0], g.a[1] - a[2]];
            let t = (w[0] * e[1] - w[1] * e[0]) / den;
            let u = (w[0] * d[1] - w[1] * d[0]) / den;
            if t >= 0.0 && t < best && (0.0..=1.0).contains(&u) {
                let yy = a[1] + (b[1] - a[1]) * t;
                if yy < g.y + GATE_FLAP_TOP && yy > g.y - 0.3 {
                    best = t;
                }
            }
        }
        best
    }
}

/// Two spaces' footprints overlap and so do their heights (with 0.4 m of slab), whether or not they
/// are at one floor.
fn shares(a: &Space, b: &Space) -> bool {
    a.y0.min(a.y1) - 0.4 < b.y0.max(b.y1) + b.clear && b.y0.min(b.y1) - 0.4 < a.y0.max(a.y1) + a.clear && rects_overlap(a, b)
}

/// Two spaces of different boxes would cut into each other: platforms, flights and landings
/// wherever their footprints overlap (platforms stacked a storey apart may cross); with `halls`,
/// also a hall and any of those (or another hall) whose heights overlap, unless two halls are at
/// one floor (they merge into one).
/// Run per metre of rise of a transfer passage's ramp, and of the stair it gets where no ramp fits.
const TRANSFER_RAMP: f32 = 8.0;
const TRANSFER_STAIR: f32 = 2.0;

/// Leg i of a transfer passage as a flat piece at ya, a ramp from t0 along it over l, and a flat
/// piece at yb (the flat pieces run on past the knees by the passage's half width).
fn ramp_pieces(pts: &[P2], i: usize, t0: f32, l: f32, ya: f32, yb: f32) -> Vec<Space> {
    let (a, b) = (pts[i], pts[i + 1]);
    let len = dist2(a, b).sqrt();
    let d = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
    let at = |t: f32| [a[0] + d[0] * t, a[1] + d[1] * t];
    let mut v = Vec::new();
    if t0 > 0.05 {
        v.push(rect_between(at(-TRANSFER_HALF_W), at(t0), TRANSFER_HALF_W, ya, CORRIDOR, 0, 0.0));
    }
    let mut r = rect_between(at(t0), at(t0 + l), TRANSFER_HALF_W, ya, CORRIDOR, 0, 0.0);
    r.y1 = yb;
    v.push(r);
    if t0 + l < len - 0.05 {
        v.push(rect_between(at(t0 + l), at(len + TRANSFER_HALF_W), TRANSFER_HALF_W, yb, CORRIDOR, 0, 0.0));
    }
    v
}

/// The spaces of a transfer passage through pts: flat at ya up to its ramp (leg, start along it,
/// length), at yb after it; all at ya with none.
fn passage_spaces(pts: &[P2], ramp: Option<(usize, f32, f32)>, ya: f32, yb: f32) -> Vec<Space> {
    let mut v = Vec::new();
    for i in 0..pts.len() - 1 {
        match ramp {
            Some((r, t0, l)) if i == r => v.extend(ramp_pieces(pts, i, t0, l, ya, yb)),
            _ => {
                let y = if ramp.is_some_and(|r| i > r.0) { yb } else { ya };
                v.push(rect_between(pts[i], pts[i + 1], TRANSFER_HALF_W, y, CORRIDOR, 0, TRANSFER_HALF_W));
            }
        }
    }
    v
}

/// The flights and landings of a street exit laid straight on down to floor y.
fn straight_stair(e: &Entrance, y: f32) -> Vec<Space> {
    let n = exit_flights(y);
    let (rise, d) = (-y / n as f32, [e.yaw.sin(), e.yaw.cos()]);
    let at = |t: f32| [e.x + d[0] * (t - ENT_OPEN_LEN * 0.5), e.z + d[1] * (t - ENT_OPEN_LEN * 0.5)];
    let mut v = Vec::new();
    for k in 0..n {
        let t = (rise * 2.0 + EXIT_LANDING) * k as f32;
        let (y0, foot) = (-rise * k as f32, t + rise * 2.0);
        v.push(Space { y1: y0 - rise, ..rect_between(at(t), at(foot), ENT_HALF_W, y0, EXIT_STAIR, 0, 0.0) });
        v.push(rect_between(at(foot), at(foot + EXIT_LANDING), 1.8, y0 - rise, CORRIDOR, 0, 0.3));
    }
    v
}

/// Where a street exit's stair of one flight would land: it serves the hall nearest to there.
fn exit_probe(e: &Entrance) -> P2 {
    let l = -Y_FIRST_FLIGHT * 2.0 + EXIT_LANDING - ENT_OPEN_LEN * 0.5;
    [e.x + e.yaw.sin() * l, e.z + e.yaw.cos() * l]
}

/// The spaces that come within r of p.
fn spaces_about(all: &[Space], p: P2, r: f32) -> Vec<Space> {
    all.iter().filter(|s| dist2(s.c, p) < (r + s.hx + s.hz) * (r + s.hx + s.hz)).cloned().collect()
}

/// Flights of a street stair down to floor y (`Underground::entrances`).
fn exit_flights(y: f32) -> usize {
    if y >= -(EXIT_FLIGHT_RISE + 0.6) { 1 } else { (-y / EXIT_FLIGHT_RISE).ceil() as usize }
}

/// Two spaces would cut into each other: their footprints overlap and their heights (floor to
/// ceiling, with 0.4 m of slab) overlap, unless both are flat at one floor (they merge).
fn crosses(a: &Space, b: &Space) -> bool {
    if !rects_overlap(a, b) {
        return false;
    }
    if a.y0 == a.y1 && b.y0 == b.y1 && (a.y0 - b.y0).abs() < 0.4 {
        return false;
    }
    let span = |s: &Space| (s.y0.min(s.y1) - 0.4, s.y0.max(s.y1) + s.clear);
    let (p, q) = (span(a), span(b));
    p.0 < q.1 && q.0 < p.1
}

/// `Underground::way_round`: how far past the start and the hall it looks, and what a turn costs.
const WAY_ROUND: f32 = 30.0;
const WAY_TURN: f32 = 5.0;

/// What `Underground::cuts` lets pass: a corner touching, the thickness of a ceiling panel, and
/// how much of a passage's floor the foot of a stair may stand on (3 m^2: a stair coming in
/// through the side wall; more, and it fills the passage).
const CUT_CELLS: usize = 4;
const CUT_SHARED: f32 = 0.05;
const CUT_STANDS: usize = 12;

/// Where two spaces cut through each other (`Underground::cuts`): their indices, the half-metre
/// cells of floor plan where both are open at one height, the greatest height shared there and the
/// cell where that is.
#[derive(Clone, Debug)]
pub struct Cut {
    pub a: usize,
    pub b: usize,
    pub cells: usize,
    pub shared: f32,
    pub at: P2,
}

/// Which end of flight or ramp s stands on o's floor (some part of the end's edge within 0.4 m of
/// o, at o's height): (low end, high end).
fn stands_on(s: &Space, o: &Space) -> (bool, bool) {
    if s.y0 == s.y1 {
        return (false, false);
    }
    let on = |e: f32, y: f32| {
        [-1.0f32, 0.0, 1.0].iter().any(|k| {
            let p = s.world([k * s.hx, e * s.hz]);
            o.contains(p, 0.4) && (o.floor(p) - y).abs() < 0.1
        })
    };
    let (a, b) = (on(-1.0, s.y0), on(1.0, s.y1));
    if s.y0 < s.y1 { (a, b) } else { (b, a) }
}

/// Where spaces a and b are open to each other at different heights: the number of half-metre
/// cells, the greatest height shared and where; None where they are not, or only as they should be:
///
/// * a platform flight and the floors it joins (the floor above has its well, and it stands on the
///   floor below);
/// * a street stair or ramp whose foot stands in a hall, and one whose foot takes no more than
///   CUT_STANDS cells of a passage. (A passage running on under its own stair is a cut: the
///   flight fills it, and nobody walks round. So is one running on over the stair's head. A
///   hall's floor opens there: `under_flight`.)
///
/// An island platform counts with its two track beds (as wide as a side platform's hall).
fn cut_of(a: &Space, b: &Space) -> Option<(usize, f32, P2)> {
    // (far apart, the track beds counted: most pairs asked about)
    let reach = a.hx.max(SIDE_HALF_W) + a.hz + b.hx.max(SIDE_HALF_W) + b.hz;
    if (a.c[0] - b.c[0]).abs() > reach || (a.c[1] - b.c[1]).abs() > reach || (a.y0 == a.y1 && b.y0 == b.y1 && (a.y0 - b.y0).abs() <= 0.4) {
        return None;
    }
    if a.y0.min(a.y1) >= b.y0.max(b.y1) + b.clear || b.y0.min(b.y1) >= a.y0.max(a.y1) + a.clear {
        return None;
    }
    let dug = |s: &Space| Space { hx: if s.kind == PLATFORM { s.hx.max(SIDE_HALF_W) } else { s.hx }, ..s.clone() };
    let (a, b) = (dug(a), dug(b));
    if !rects_overlap(&a, &b) {
        return None;
    }
    let mut most = CUT_CELLS;
    for (s, o) in [(&a, &b), (&b, &a)] {
        let (low, high) = stands_on(s, o);
        if (high && (s.kind == PLAT_STAIR || o.kind == CONCOURSE)) || (low && (s.kind == PLAT_STAIR || o.kind != CORRIDOR)) {
            return None;
        }
        // (two flights whose feet meet run into each other's sides: no allowance)
        if low && o.y0 == o.y1 {
            most = CUT_STANDS;
        }
    }
    let (s, o) = if a.hx * a.hz < b.hx * b.hz { (&a, &b) } else { (&b, &a) };
    // (floors a step apart count as one, but two flights lying across each other never do: each
    // one's side wall stands in the other's way)
    let step = if a.y0 != a.y1 && b.y0 != b.y1 { 0.05 } else { 0.4 };
    let (nx, nz) = ((s.hx * 4.0).ceil().max(1.0) as usize, (s.hz * 4.0).ceil().max(1.0) as usize);
    let (mut cells, mut most_shared, mut at) = (0, 0.0f32, s.c);
    for ix in 0..nx {
        for iz in 0..nz {
            let p = s.world([s.hx * ((ix as f32 + 0.5) / nx as f32 * 2.0 - 1.0), s.hz * ((iz as f32 + 0.5) / nz as f32 * 2.0 - 1.0)]);
            // (a floor with an outline fills only part of its rectangle)
            if !o.contains(p, -0.05) || (s.outline.is_some() && !s.contains(p, -0.05)) {
                continue;
            }
            let (fs, fo) = (s.floor(p), o.floor(p));
            let shared = (fs + s.clear).min(fo + o.clear) - fs.max(fo);
            if shared > CUT_SHARED && (fs - fo).abs() > step {
                cells += 1;
                if shared > most_shared {
                    (most_shared, at) = (shared, p);
                }
            }
        }
    }
    (cells > most).then_some((cells, most_shared, at))
}

impl Underground {
    /// Pairs of spaces open to each other at different heights (`cut_of`): each is a hole through
    /// the floor or ceiling of one of them, or a stair filling a passage.
    ///
    /// Of a planned station: a stair stands in the floors it joins and goes through others by a
    /// well (`through`), and runs over or under another with a head's height; the box of a
    /// platform's trains is its floor over again.
    pub fn cuts(&self) -> Vec<Cut> {
        let mut out = Vec::new();
        let kin = self.cut_kin();
        let trains: std::collections::HashSet<usize> = self.shapes.iter().flat_map(|b| b.plats.iter().copied()).collect();
        let low = |s: &Space| Space { clear: s.clear.min(2.1), ..s.clone() };
        for (i, a) in self.spaces.iter().enumerate() {
            for (j, b) in self.spaces.iter().enumerate().skip(i + 1) {
                let same = match (&kin[i], &kin[j]) {
                    (Some(p), Some(q)) if p.0 == q.0 => Some((p, q)),
                    _ => None,
                };
                let got = if let Some((p, q)) = same {
                    if trains.contains(&i) || trains.contains(&j) || (p.1 > 0 && p.1 == q.1) || p.2.contains(&j) || q.2.contains(&i) {
                        continue;
                    }
                    let Some(c) = (if p.1 > 0 || q.1 > 0 { cut_of(&if p.1 > 0 { low(a) } else { a.clone() }, &if q.1 > 0 { low(b) } else { b.clone() }) } else { cut_of(a, b) }) else { continue };
                    // (its floor is cut away round a flight going through)
                    let well = |s: &Space, f: &Space| s.y0 != s.y1 && s.y0.min(s.y1) < f.floor(c.2) && s.y0.max(s.y1) > f.floor(c.2);
                    if (p.1 > 0 && q.1 == 0 && well(a, b)) || (q.1 > 0 && p.1 == 0 && well(b, a)) {
                        continue;
                    }
                    Some(c)
                } else {
                    cut_of(a, b)
                };
                if let Some((cells, shared, at)) = got {
                    out.push(Cut { a: i, b: j, cells, shared, at });
                }
            }
        }
        out
    }
}

fn dug_clash(a: &Space, b: &Space, halls: bool) -> bool {
    // (an elevated station's spaces stand over the street: nothing dug meets them)
    if (a.y0.min(a.y1) > 0.3) != (b.y0.min(b.y1) > 0.3) {
        return false;
    }
    let dug = |k: u8| k == PLATFORM || k == PLAT_STAIR || k == LANDING;
    let hall = |k: u8| halls && k == CONCOURSE;
    if !(dug(a.kind) || hall(a.kind)) || !(dug(b.kind) || hall(b.kind)) || !rects_overlap(a, b) {
        return false;
    }
    if dug(a.kind) && dug(b.kind) {
        return !(a.kind == PLATFORM && b.kind == PLATFORM && (a.y0 - b.y0).abs() >= H_PLATFORM + 1.5);
    }
    if a.kind == CONCOURSE && b.kind == CONCOURSE && (a.y0 - b.y0).abs() < 0.4 {
        return false;
    }
    let span = |s: &Space| (s.y0.min(s.y1) - 0.4, s.y0.max(s.y1) + s.clear + 0.4);
    let (p, q) = (span(a), span(b));
    p.0 < q.1 && q.0 < p.1
}

fn push_wall(walls: &mut Vec<f32>, segs: &mut [Vec<[P2; 2]>; 2], bands: &mut [Vec<[f32; 2]>; 2], s: &Space, a: P2, b: P2, well: f32) {
    if dist2(a, b) < 0.01 {
        return;
    }
    walls.extend_from_slice(&[a[0], a[1], b[0], b[1], s.floor(a), s.floor(b), s.clear, s.level as f32]);
    let lv = (s.level as usize).min(1);
    if s.kind == PLAT_STAIR {
        rail(&mut segs[1], &mut bands[1], s, a, b, well);
        return;
    }
    if s.kind == EXIT_STAIR || s.y0 != s.y1 {
        // A street stair's (or transfer ramp's) walls in pieces of at most a metre, each blocking
        // from under its flight (the stair's slab) to its ceiling: a passage may run beneath the
        // upper flight, or over the low end of a ramp.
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
    // (a planned hall's walls stop short of its ceiling: a flight leaving through one passes just
    // over it, and who climbs it is lower yet a body's width before)
    let top = if s.outline.is_some() { (s.clear - 0.4).max(1.2) } else { s.clear + 0.05 };
    bands[lv].push(if s.y0 != s.y1 { [s.y0.min(s.y1) - 0.05, s.y0.max(s.y1) + s.clear] } else { [s.y0 - 0.05, s.y0 + top] });
}

/// A wall along platform flight s from a to b: from under the flight up to the balustrade over
/// the opening at its top. A well's walls stand its whole height; a tunnel's, in pieces of at
/// most a metre, each from its own steps to its own ceiling (or the balustrade where it meets
/// the opening), so the floors it passes under keep their walls to themselves.
fn rail(segs: &mut Vec<[P2; 2]>, bands: &mut Vec<[f32; 2]>, s: &Space, a: P2, b: P2, well: f32) {
    let (lo, hi) = (s.y0.min(s.y1), s.y0.max(s.y1));
    if well.is_infinite() {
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
        // (along a planned flight's opening the balustrade starts where the opening does)
        let open = well == PLAN_WELL && fp.max(fq) > hi - well;
        bands.push([fp.min(fq) - 0.05, if open { hi + 1.2 } else { (fp.max(fq) + s.clear).min(hi + 1.2) }]);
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

    /// Top hall of the test map's box (a Line 2 station with no record: the fallback route).
    fn yt() -> f32 {
        route_for("", 2, Y_PLATFORM).top()
    }

    #[test]
    fn a_walker_can_go_down_to_the_platform_and_back() {
        let mut u = Underground::new(&map());
        // shop bays re-derive the walls; furniture boxes come after (as the renderer does)
        u.add_bays(&[]);
        for st in u.spaces.clone().iter().filter(|s| s.kind == PLAT_STAIR) {
            for dir in [-1.0f32, 1.0] {
                // down: from the floor beyond the high end; up: from the floor beyond the low end
                let mut p = st.world([0.0, -dir * (st.hz + 1.0)]);
                let mut y = if dir < 0.0 { st.y1 } else { st.y0 };
                let goal = if dir < 0.0 { st.y0 } else { st.y1 };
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

    /// Walks in a straight line from a to b (both on floors); returns where it ends.
    fn walk_to(u: &Underground, a: P2, y: f32, b: P2) -> (P2, f32) {
        let n = (dist2(a, b).sqrt() / 0.05).ceil().max(1.0) as usize;
        walk(u, a, y, [(b[0] - a[0]) / n as f32, (b[1] - a[1]) / n as f32], n)
    }

    #[test]
    fn an_exit_that_turns_its_back_on_the_hall_is_walked_both_ways() {
        // The first stair goes down away from the hall's end, in line with it: every straight way
        // back would run under the stair itself.
        let mut m = map();
        m.entrances = vec![Entrance { x: 85.0, z: 0.0, yaw: std::f32::consts::FRAC_PI_2, exit_no: 1 }, Entrance { x: -80.0, z: -30.0, yaw: 0.3, exit_no: 2 }];
        let u = Underground::new(&m);
        assert!(u.cuts().is_empty(), "{:?}", u.cuts());
        for (r, path) in u.exit_runs.iter().zip(&u.exit_paths) {
            let l = dist2(path[0], path[1]).sqrt();
            let on = |w: P2| [w[0] + (path[1][0] - path[0][0]) / l * 0.05, w[1] + (path[1][1] - path[0][1]) / l * 0.05];
            let (mut p, mut y) = (on(path[0]), 0.0);
            for w in &path[1..] {
                (p, y) = walk_to(&u, p, y, *w);
            }
            assert!((y - r[4]).abs() < 0.05, "down to {y}, not {}", r[4]);
            // back from the landing: up the flight, not on along the floor through it
            for w in path[..path.len() - 1].iter().rev() {
                (p, y) = walk_to(&u, p, y, on(*w));
            }
            assert!(y > -0.1, "back up only to {y} at {p:?}");
        }
        // and the first one's passage goes round its stair, into the hall
        let hall = u.spaces.iter().find(|s| s.kind == CONCOURSE).unwrap();
        let stair = u.spaces.iter().find(|s| s.open_start).unwrap();
        let legs: Vec<&Space> = u.spaces.iter().filter(|s| s.kind == CORRIDOR && s.hx == 2.0 && s.c[0] > 0.0).collect();
        assert!(legs.len() >= 3 && legs.iter().any(|l| rects_overlap(l, hall)));
        assert!(legs.iter().all(|l| cut_of(l, stair).is_none()));
    }

    #[test]
    fn a_game_room_is_walked_down_into_and_out_of() {
        // A black market's door in a wall along x (alley at z < 0): a landing reaching 0.45 m out,
        // a flight down 3.9 m, a 12 x 9 m room; walls handed over with them.
        let mut u = Underground::default();
        let (y, d) = (0.0, 3.9);
        let sp = [
            0.0, 0.425, 0.0, 0.6, 0.875, y, y, 2.4, EXIT_STAIR as f32, 1.0, // landing, z -0.45..1.3
            0.0, 4.1, 0.0, 0.6, 2.8, y, y - d, 2.5, ROOM as f32, 0.0, // flight, z 1.3..6.9
            0.0, 12.9, 0.0, 4.5, 6.0, y - d, y - d, 3.6, ROOM as f32, 0.0, // room, z 6.9..18.9
        ];
        let band_p = [y - d - 0.1, y + 2.5];
        let band_r = [y - d - 0.1, y - d + 3.6];
        let mut w: Vec<f32> = Vec::new();
        let mut wall = |a: P2, b: P2, band: [f32; 2]| w.extend_from_slice(&[a[0], a[1], b[0], b[1], band[0], band[1]]);
        wall([-0.6, -0.45], [-0.6, 6.9], band_p);
        wall([0.6, -0.45], [0.6, 6.9], band_p);
        wall([-4.5, 6.9], [-0.6, 6.9], band_r);
        wall([0.6, 6.9], [4.5, 6.9], band_r);
        wall([-4.5, 6.9], [-4.5, 18.9], band_r);
        wall([4.5, 6.9], [4.5, 18.9], band_r);
        wall([-4.5, 18.9], [4.5, 18.9], band_r);
        u.set_rooms(&sp, &w);
        assert!(u.stair_entry([0.0, -0.3], y).is_some(), "the landing's open end is a stair entry");
        let (p, f) = walk_to(&u, [0.0, -0.3], y, [0.0, 10.0]);
        assert!((p[1] - 10.0).abs() < 0.05 && (f - (y - d)).abs() < 0.01, "down in the room: {p:?} {f}");
        let (p, _) = walk_to(&u, [0.0, 10.0], f, [3.0, 15.0]);
        assert!((p[0] - 3.0).abs() < 0.05, "across the room: {p:?}");
        // Back up from an angle: the walls guide the walker into the flight and up to the street.
        let (p, f) = walk_to(&u, [3.0, 15.0], y - d, [0.2, 7.5]);
        let (p, f) = walk_to(&u, p, f, [0.0, -0.4]);
        assert!(p[1] < -0.3 && (f - y).abs() < 0.01, "out at the door: {p:?} {f}");
        // The room's walls do not stop a walker on the landing, the passage walls do.
        let mut q = [3.0, 0.5];
        u.grid(y).resolve(&mut q, crate::sim::BODY_R);
        assert_eq!(q, [3.0, 0.5]);
        let mut q = [0.5, 0.5];
        u.grid(y).resolve(&mut q, crate::sim::BODY_R);
        assert!(q[0] < 0.6 - crate::sim::BODY_R + 0.01, "{q:?}");
        // Replaced by an empty set: gone.
        u.set_rooms(&[], &[]);
        assert!(u.stair_entry([0.0, -0.3], y).is_none() && u.floor([0.0, 10.0], y - d).is_none());
    }

    #[test]
    fn a_street_stair_passes_over_a_passage() {
        // A passage along x at z = 0, and a street stair down along +z whose upper flight crosses
        // it (floor -0.5 .. -2.5 over the passage), landing beyond.
        let y = Y_FIRST_FLIGHT;
        let mut u = Underground::default();
        u.spaces.push(rect_between([-20.0, 0.0], [20.0, 0.0], 2.0, y, CORRIDOR, 0, 0.0));
        u.spaces.push(Space { c: [0.0, 2.6], yaw: 0.0, hx: ENT_HALF_W, hz: 5.6, y0: 0.0, y1: y, clear: 3.0, kind: EXIT_STAIR, level: 0, open_start: true, outline: None });
        u.spaces.push(rect_between([0.0, 8.2], [0.0, 11.2], 1.8, y, CORRIDOR, 0, 0.3));
        u.build_walls();
        // down the stair, over the passage, to the landing
        let (p, yy) = walk(&u, [0.0, -2.95], 0.0, [0.0, 0.05], 260);
        assert!((yy - y).abs() < 0.01 && p[1] > 10.0, "stair walker stopped at {p:?} y {yy}");
        // along the passage underneath it
        let (p, yy) = walk(&u, [-15.0, 0.0], y, [0.05, 0.0], 600);
        assert!((yy - y).abs() < 0.01 && p[0] > 14.0, "passage walker stopped at {p:?}");
        // and the passage is walled where no stair comes through
        let mut q = [-10.0, 1.9];
        u.grid(y).resolve(&mut q, crate::sim::BODY_R);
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
                    u.grid(yt()).resolve(&mut q, crate::sim::BODY_R);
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
        // and the route table finds the same names
        assert!((route_for("서울역", 1, -11.85).top() + 7.25).abs() < 1e-3);
        assert!((route_for("서울역", 4, -13.95).top() + 9.28).abs() < 1e-3);
        assert_eq!(route_for("시청", 1, -10.05).climb(), Climb::Direct);
        assert_eq!(route_for("이대", 2, -27.31).climb(), Climb::Incline);
        assert_eq!(route_for("충정로", 5, -30.94).climb(), Climb::Levels(2));
        // a station the table lacks: the gate level one storey over the platform
        let r = route_for("없는역", 2, -12.0);
        assert_eq!(r.levels.len(), 2);
        assert!((r.top() + 7.4).abs() < 1e-3 && r.levels[0].role == Role::Gate);
    }

    #[test]
    fn known_stations_get_their_researched_structure() {
        // 애오개 (Line 5): B1 concourse with the gates, one long escalator past B2 to a hall on B3,
        // then down to the B4 platforms
        let r = route_for("애오개", 5, -24.5);
        let roles: Vec<Role> = r.levels.iter().map(|l| l.role).collect();
        assert_eq!(roles, vec![Role::Gate, Role::Landing, Role::Platform]);
        assert_eq!(r.levels[1].floor, 3);
        assert_eq!(flight_form(r.levels[0].y - r.levels[1].y), "incline");
        assert_eq!(flight_form(r.levels[1].y - r.levels[2].y), "well");
        // 이대: no hall or landing between the concourse and the platform
        let r = route_for("이대", 2, -27.31);
        assert_eq!(r.levels.len(), 2);
        // 상수 (Line 6): an entrance hall on B1, the gates on B2, the platform on B3
        let r = route_for("상수", 6, -21.53);
        assert_eq!(r.gate(), 1);
        assert_eq!(r.levels[r.gate()].floor, 2);
        assert_eq!(r.levels[0].role, Role::Entry);
        assert!(r.levels[0].y > r.levels[1].y + 4.0);
        // 충정로: both lines' transfer level is B2, at one height
        let (a, b) = (route_for("충정로", 2, -15.31), route_for("충정로", 5, -30.94));
        assert_eq!((a.levels[a.transfer].floor, b.levels[b.transfer].floor), (2, 2));
        assert!((a.levels[a.transfer].y - b.levels[b.transfer].y).abs() < 0.01);
    }

    #[test]
    fn elevated_stations_stand_over_the_street() {
        // 당산 and 대림 (Line 2) stand above the street: the platform at the recorded height, the
        // concourse a storey under it; 신답 (0.3 m, at grade) keeps its placeholder box
        for (name, yp) in [("당산", 11.27f32), ("대림", 18.55)] {
            let a = above_form(name, 2).unwrap();
            assert!((a.yp - yp).abs() < 1e-3 && (a.yc - (yp - ABOVE_STOREY)).abs() < 1e-3 && a.side);
            let r = route_for(name, 2, a.yp);
            assert!((r.top() - a.yc).abs() < 1e-3 && (r.platform() - a.yp).abs() < 1e-3);
        }
        assert!(above_form("신답", 2).is_none());
        let (y, _, _) = line_form("신답", 2);
        assert_eq!(route_for("신답", 2, y).source, "placeholder (at grade)");
    }

    #[test]
    fn an_elevated_station_is_walked_from_the_pavement_to_its_platform() {
        // a viaduct (two tracks 4 m apart) along z over a road along z, the station node between
        // the tracks, two exits on the pavements beside it
        let mut m = map();
        m.stations.clear();
        m.entrances.clear();
        m.names = vec![String::new(), "당산".into()];
        m.stations.push(Station { x: 0.0, z: 0.0, line: 2, name: 1, yaw: 0.0 });
        for x in [-2.0f32, 2.0] {
            m.tracks.push(crate::data::Way { pts: vec![[x, -600.0], [x, 600.0]], kind: crate::data::track::SUBWAY, n: 1, width: 3.0, layer: 3, flags: crate::data::track::BRIDGE, name: 0 });
        }
        m.roads.push(crate::data::Road { pts: vec![[0.0, -600.0], [0.0, 600.0]], kind: crate::data::road::SECONDARY, width: 14.0, ..Default::default() });
        m.entrances.push(Entrance { x: -16.0, z: 40.0, yaw: 0.0, exit_no: 1 });
        m.entrances.push(Entrance { x: 16.0, z: -45.0, yaw: 0.0, exit_no: 2 });
        let n = Underground::settle_against_halls(&mut m);
        assert_eq!(n, 0);
        assert_eq!(m.up_exits.len(), 2);
        let u = Underground::new(&m);
        let plat = u.spaces.iter().find(|s| s.kind == PLATFORM).unwrap();
        assert!((plat.y0 - 11.27).abs() < 1e-3 && plat.c[0].abs() < 0.01);
        // each exit's stair keeps off the carriageway (7 m either side of the road's axis)
        for s in u.spaces.iter().filter(|s| s.kind == EXIT_STAIR) {
            assert!(s.corners().iter().all(|c| c[0].abs() > 7.0), "{s:?}");
        }
        // up every street stair to its landing at the concourse floor
        for (r, path) in u.exit_runs.iter().zip(&u.exit_paths) {
            let (mut p, mut y) = (path[0], 0.0f32);
            for w in path.windows(2) {
                let len = dist2(w[0], w[1]).sqrt();
                let d = [(w[1][0] - w[0][0]) / len, (w[1][1] - w[0][1]) / len];
                for _ in 0..((len - 0.4) / 0.05) as usize {
                    let prev = p;
                    p = [p[0] + d[0] * 0.05, p[1] + d[1] * 0.05];
                    u.grid(y).resolve(&mut p, 0.27);
                    match u.floor(p, y) {
                        Some(f) => y = f,
                        None => p = prev,
                    }
                }
            }
            assert!((y - r[4]).abs() < 0.05 && (r[4] - (11.27 - ABOVE_STOREY)).abs() < 1e-3, "{y} {r:?}");
        }
        // and up the platform flights from the concourse
        walk_down_every_flight(&u);
        // the street keeps out of the flights but for the first metre
        assert!(!u.street.is_empty());
    }

    /// Every flight of a box walks top to foot, and each landing turns into the next flight.
    fn walk_down_every_flight(u: &Underground) {
        let flights: Vec<Space> = u.spaces.iter().filter(|s| s.kind == PLAT_STAIR).cloned().collect();
        for s in &flights {
            let d = s.world([0.0, -1.0]);
            let o = s.world([0.0, 0.0]);
            let (_, y) = walk(u, s.world([0.0, s.hz + 1.0]), s.y1, [(d[0] - o[0]) * 0.05, (d[1] - o[1]) * 0.05], ((2.0 * s.hz + 2.5) / 0.05) as usize);
            assert!((y - s.y0).abs() < 0.05, "stuck on the flight at {:?} at y {y}, want {}", s.c, s.y0);
            if !u.spaces.iter().any(|l| l.kind == LANDING && (l.y0 - s.y0).abs() < 0.01 && l.contains(s.c, 0.0)) {
                continue;
            }
            let t = flights.iter().filter(|t| (t.y1 - s.y0).abs() < 0.01 && t.hx == s.hx).min_by(|a, b| dist2(a.c, s.c).partial_cmp(&dist2(b.c, s.c)).unwrap()).unwrap();
            let (from, to) = (s.world([0.0, -s.hz - 1.2]), t.world([0.0, t.hz + 1.2]));
            let (p, y) = walk_to(u, from, s.y0, to);
            assert!(dist2(p, to) < 0.1 && (y - s.y0).abs() < 0.01, "stuck on the landing at {p:?}");
        }
    }

    #[test]
    fn a_drawn_station_follows_its_drawing() {
        // 신촌 (Line 2): the map's node 60 m off and turned 0.35 rad; the drawing's platform wins.
        let row = crate::station_plan::STATION_PLAN.iter().find(|p| p.0 == 2 && p.1 == "신촌").expect("신촌 in the table");
        let m = MapData {
            names: vec!["신촌".into()],
            stations: vec![Station { x: row.2 - 50.0, z: row.3 + 30.0, yaw: row.4 + 0.35, line: 2, name: 0 }],
            entrances: vec![Entrance { x: row.2 - 70.0, z: row.3 + 25.0, yaw: 0.3, exit_no: 1 }, Entrance { x: row.2 + 60.0, z: row.3 - 30.0, yaw: 3.4, exit_no: 2 }],
            ..Default::default()
        };
        let u = Underground::new(&m);
        let plat = u.spaces.iter().find(|s| s.kind == PLATFORM).unwrap();
        assert!(dist2(plat.c, [row.2, row.3]).sqrt() < 0.01 && (plat.yaw - row.4).abs() < 1e-4, "platform at {:?} yaw {}", plat.c, plat.yaw);
        // ten cars of 20 m
        assert!((plat.hz * 2.0 / 20.0).floor() == 10.0, "platform half length {}", plat.hz);
        // the flights stand where the drawing's do (side platforms: one per stair, either side),
        // all between the gate lines
        let flights: Vec<&Space> = u.spaces.iter().filter(|s| s.kind == PLAT_STAIR).collect();
        assert!(flights.len() >= 6, "{} flights", flights.len());
        let f = frame(plat.c, plat.yaw);
        let gates: Vec<f32> = u.features.chunks(7).filter(|g| g[0] == F_GATES).map(|g| f.local([g[1], g[3]])[1]).collect();
        let (g0, g1) = (gates.iter().cloned().fold(f32::MAX, f32::min), gates.iter().cloned().fold(f32::MIN, f32::max));
        for s in &flights {
            let z = f.local(s.c)[1];
            assert!(row.9.iter().any(|w| (w.0 - z).abs() < 3.0), "flight at {z} not in the drawing");
            assert!(z - s.hz > g0 && z + s.hz < g1, "flight at {z} outside the gates {g0}..{g1}");
        }
        walk_down_every_flight(&u);
    }

    /// A second station of the given name and line 900 m east of the test map's box, with two exits.
    fn with_station(name: &str, line: u8) -> MapData {
        let mut m = map();
        m.names = vec!["".into(), name.into()];
        m.stations.push(Station { x: 900.0, z: 0.0, yaw: 1.5, line, name: 1 });
        m.entrances.push(Entrance { x: 860.0, z: 40.0, yaw: 0.0, exit_no: 1 });
        m.entrances.push(Entrance { x: 950.0, z: -40.0, yaw: 3.1, exit_no: 2 });
        m
    }

    fn far<'a>(u: &'a Underground, kind: u8) -> Vec<&'a Space> {
        u.spaces.iter().filter(|s| s.kind == kind && s.c[0] > 500.0).collect()
    }

    #[test]
    fn fare_gate_flaps_stop_a_walker_until_opened() {
        let mut u = Underground::new(&map());
        u.add_bays(&[]);
        let f = u.features.chunks(7).find(|f| f[0] == F_GATES).unwrap().to_vec();
        let (x, y, z, yaw, a, sgn) = (f[1], f[2], f[3], f[4], f[5], f[6]);
        assert!(sgn == 1.0 || sgn == -1.0);
        let pieces = gate_pieces(a);
        assert!((pieces[0].0 + a * 0.5).abs() < 1e-4 && (pieces[pieces.len() - 1].1 - a * 0.5).abs() < 1e-4);
        let lanes: Vec<_> = pieces.iter().filter(|p| p.2 == GP_LANE || p.2 == GP_WIDE).collect();
        assert_eq!(lanes.iter().filter(|p| p.2 == GP_WIDE).count(), 1);
        assert_eq!(u.gates.len(), 2 * lanes.len());
        // the middle of the first lane; walk across the line from the unpaid side
        let (sn, cs) = yaw.sin_cos();
        let lu = (lanes[0].0 + lanes[0].1) * 0.5;
        let at = |v: f32| [x + cs * lu + sn * v, z - sn * lu + cs * v];
        let cross = |u: &Underground, lift: f32| {
            let mut p = at(1.6 * sgn);
            for _ in 0..80 {
                p = [p[0] - sn * sgn * 0.04, p[1] - cs * sgn * 0.04];
                u.grid(y).resolve_above(&mut p, crate::sim::BODY_R, if lift > 0.0 { y + lift } else { f32::NEG_INFINITY });
                u.resolve_gates(&mut p, crate::sim::BODY_R, y, if lift > 0.0 { y + lift } else { f32::NEG_INFINITY });
            }
            // local z of where it ended
            (p[0] - x) * sn + (p[1] - z) * cs
        };
        // shut: stopped on the near side of the flaps
        assert!(cross(&u, 0.0) * sgn > 0.2);
        // a jump of 0.7 m does not clear the flaps; a vault (over 1.0 m) does
        assert!(cross(&u, 0.7) * sgn > 0.2);
        assert!(cross(&u, 1.1) * sgn < -1.0);
        // opened: through
        let i = u.gates.iter().position(|g| dist2(g.a, at(0.0)) < 0.5).unwrap();
        u.set_gate_open(i, true);
        assert!(cross(&u, 0.0) * sgn < -1.0);
        // the camera sees through an open lane, not through a shut one at waist height
        assert!(u.raycast_gates([at(1.0)[0], y + 0.5, at(1.0)[1]], [at(-1.0)[0], y + 0.5, at(-1.0)[1]]) > 0.99);
        u.set_gate_open(i, false);
        assert!(u.raycast_gates([at(1.0)[0], y + 0.5, at(1.0)[1]], [at(-1.0)[0], y + 0.5, at(-1.0)[1]]) < 0.6);
    }

    #[test]
    fn a_deep_station_follows_its_route() {
        // 충정로 Line 5: B1 concourse, B2 hall (the transfer level, so a full hall), one long run
        // past B3 to a landing on B4, the platform on B5 at 30.94 m
        let mut u = Underground::new(&with_station("충정로", 5));
        u.add_bays(&[]);
        let plat = far(&u, PLATFORM)[0];
        assert!((plat.y0 + 30.94).abs() < 1e-3);
        let mut halls: Vec<f32> = far(&u, CONCOURSE).iter().map(|s| s.y0).collect();
        halls.sort_by(|a, b| b.partial_cmp(a).unwrap());
        assert_eq!(halls.len(), 2);
        assert!((halls[0] + 6.82).abs() < 1e-3 && (halls[1] + 11.31).abs() < 1e-3);
        let mut ys: Vec<f32> = far(&u, LANDING).iter().map(|s| s.y0).collect();
        ys.dedup();
        assert_eq!(ys.len(), 1);
        assert!((ys[0] + 22.11).abs() < 1e-3);
        // the gates stand on B1
        let g = u.features.chunks(7).find(|f| f[0] == F_GATES && f[1] > 500.0).unwrap();
        assert!((g[2] + 6.82).abs() < 1e-3);
        // the B2 -> B4 flights are inclines, B4 -> B5 wells
        for s in far(&u, PLAT_STAIR) {
            if (s.y1 + 11.31).abs() < 0.01 && (s.y0 + 22.11).abs() < 0.01 {
                assert!(well_depth(s).is_finite());
            }
        }
        walk_down_every_flight(&u);
        // a walker on the landing does not meet the walls of the floor above or below
        let l = far(&u, LANDING)[0];
        assert!(u.floor(l.world([0.0, l.hz - 1.0]), l.y0).is_some());
    }

    #[test]
    fn an_entrance_hall_over_the_gate_level() {
        // 상수 Line 6: the exits land on the B1 hall; flights at the box ends down to the B2 hall
        // with the gates; one flight on to the platform. A walker gets from the street stair's
        // landing to the platform.
        let mut u = Underground::new(&with_station("상수", 6));
        u.add_bays(&[]);
        let mut halls: Vec<f32> = far(&u, CONCOURSE).iter().map(|s| s.y0).collect();
        halls.sort_by(|a, b| b.partial_cmp(a).unwrap());
        assert!((halls[0] + 10.53).abs() < 1e-3 && (halls[1] + 16.13).abs() < 1e-3);
        let g: Vec<&[f32]> = u.features.chunks(7).filter(|f| f[0] == F_GATES && f[1] > 500.0).collect();
        assert_eq!(g.len(), 2);
        assert!(g.iter().all(|f| (f[2] + 16.13).abs() < 1e-3));
        // the street stairs come down (past a landing) to the B1 hall
        for r in u.exit_runs.iter().filter(|r| r[0] > 500.0) {
            assert!((r[4] + 10.53).abs() < 1e-3);
            let st = u.spaces.iter().find(|s| s.kind == EXIT_STAIR && s.open_start && s.contains([r[0], r[1]], 0.1)).unwrap();
            let (d, o) = (st.world([0.0, 1.0]), st.world([0.0, 0.0]));
            let len = dist2([r[0], r[1]], [r[2], r[3]]).sqrt();
            let (_, y) = walk(&u, st.world([0.0, -st.hz + 0.05]), 0.0, [(d[0] - o[0]) * 0.05, (d[1] - o[1]) * 0.05], (len / 0.05) as usize);
            assert!((y - r[4]).abs() < 0.01, "street stair ends at {y}");
        }
        walk_down_every_flight(&u);
        assert_eq!(far(&u, LANDING).len(), 0);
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
        let y = -7.31;
        for s in &fl {
            assert!((s.y0 + 27.31).abs() < 1e-3 && (s.y1 - y).abs() < 1e-3);
            // the hall is open over the top of the flight only, solid over the tunnel below
            let top = s.world([0.0, s.hz - 1.0]);
            assert_ne!(u.floor(top, y), Some(y));
            let low = s.world([0.0, s.hz - 20.0]);
            if u.spaces.iter().any(|c| c.kind == CONCOURSE && c.contains(low, 0.0)) {
                assert_eq!(u.floor(low, y), Some(y));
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
        let y = yt();
        // Hall of the test map: yaw 90 deg, so its long axis runs along world x and the side
        // walls lie at z = -11 and z = +11. A bay 4 m wide, 3 m deep beyond the z = +11 wall.
        let p_in = [0.0f32, 12.5];
        assert!(u.floor(p_in, y).is_none());
        let before = u.walls.len();
        u.add_bays(&[0.0, 12.49, 0.0, 2.0, 1.51, y]);
        assert!((u.floor(p_in, y).unwrap() - y).abs() < 1e-3);
        assert!(u.walls.len() > before);
        // The way in is clear: no wall piece crosses the bay's mouth between hall and bay.
        let crosses = u.walls.chunks(8).any(|w| w[7] == 0.0 && (w[1] - 11.0).abs() < 0.05 && (w[3] - 11.0).abs() < 0.05 && w[0].min(w[2]) < -0.5 && w[0].max(w[2]) > 0.5);
        assert!(!crosses);
        assert!((u.ceiling(p_in, y) - (y + H_SHOP)).abs() < 1e-3);
    }

    #[test]
    fn stair_leads_down_to_the_concourse() {
        let u = Underground::new(&map());
        // Top of the street stair: just inside the open end.
        let top = [30.0, 40.0 - ENT_OPEN_LEN * 0.5 + 0.05];
        assert!(u.stair_entry(top, 0.1).unwrap() > -0.1);
        // Halfway down the first flight.
        let mid = [30.0, 40.0 - ENT_OPEN_LEN * 0.5 + 5.6];
        let f = u.floor(mid, -2.8).unwrap();
        assert!((f + 2.8).abs() < 0.2, "{f}");
        // The hall is deeper than the first flight: a landing, a second flight, its landing.
        let r = u.exit_runs[0];
        assert!((r[4] - yt()).abs() < 1e-3 && r[5] == 0.0);
        assert_eq!(u.spaces.iter().filter(|s| s.kind == EXIT_STAIR).count(), 2);
        assert_eq!(u.floor([r[2], r[3]], yt()), Some(yt()));
        // The concourse floor at the station centre.
        assert_eq!(u.floor([0.0, 0.0], yt()), Some(yt()));
        // Platform below it.
        assert_eq!(u.floor([0.0, 0.0], Y_PLATFORM), Some(Y_PLATFORM));
        assert!(!u.walls.is_empty());
    }

    #[test]
    fn concourse_has_a_hole_over_each_platform_stair() {
        let u = Underground::new(&map());
        let y = yt();
        // Station axis is +x (yaw pi/2); the flight runs down outwards from 22 m out:
        // centre at along 22 + run / 2, across -0.9.
        let over = [22.0 + flight_run(y - Y_PLATFORM) * 0.5, 0.9];
        assert_eq!(u.floor(over, y), None);
        // On the stair at mid height.
        let f = u.floor(over, (y + Y_PLATFORM) * 0.5).unwrap();
        assert!((f - (y + Y_PLATFORM) * 0.5).abs() < 0.3);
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
        // The AREX concourse and platform at its node, deeper than Line 2's.
        let ay = u.features.chunks(7).filter(|f| f[0] == F_STATION).nth(1).unwrap()[2];
        let at = route_for("", 31, ay).top();
        assert!(at < yt() - 1.0);
        assert_eq!(u.floor([270.0, -110.0], at), Some(at));
        assert!(ay < Y_PLATFORM - 1.0);
        assert_eq!(u.floor([270.0, -110.0], ay), Some(ay));
        // The transfer passage runs from Line 2's hall down to the AREX hall: walk it leg by leg.
        let t = u.features.chunks(7).find(|f| f[0] == F_TRANSFER).unwrap();
        assert!((t[2] - yt()).abs() < 1e-3 && (t[4] - at).abs() < 1e-3);
        let legs: Vec<&Space> = u.spaces.iter().filter(|s| s.kind == CORRIDOR && (s.hx - TRANSFER_HALF_W).abs() < 1e-3).collect();
        assert!(legs.len() >= 2);
        assert_eq!(legs.iter().filter(|s| s.y0 != s.y1).count(), 1);
        let (mut p, mut y) = ([t[1], t[3]], t[2]);
        for s in &legs {
            let (a, b) = (s.world([0.0, -s.hz + 0.5]), s.world([0.0, s.hz - 0.5]));
            let (q, yy) = walk_to(&u, p, y, a);
            assert!(dist2(q, a) < 0.05, "stuck before the leg at {q:?}");
            let (q, yy) = walk_to(&u, q, yy, b);
            assert!(dist2(q, b) < 0.05, "stuck on the leg at {q:?} y {yy}");
            p = q;
            y = yy;
        }
        let (q, yy) = walk_to(&u, p, y, [t[5], t[6]]);
        assert!(dist2(q, [t[5], t[6]]) < 0.05 && (yy - at).abs() < 0.01, "ends at {q:?} y {yy}");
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
        // one passage joins the Line 2 and Line 5 halls (the other 신촌 stands alone), each end at
        // its own hall's floor
        let t: Vec<&[f32]> = u.features.chunks(7).filter(|f| f[0] == F_TRANSFER).collect();
        assert_eq!(t.len(), 1);
        assert!(u.floor([t[0][1], t[0][3]], t[0][2]).is_some() && u.floor([t[0][5], t[0][6]], t[0][4]).is_some());
        // no stair of one line cuts through another line's platform
        let dug: Vec<&Space> = u.spaces.iter().filter(|s| s.kind == PLATFORM || s.kind == PLAT_STAIR).collect();
        for (i, a) in dug.iter().enumerate() {
            for b in &dug[i + 1..] {
                if rects_overlap(a, b) && (a.kind == PLAT_STAIR || b.kind == PLAT_STAIR) {
                    assert!((a.y0 - b.y0).abs() < 0.01 || (a.y1 - b.y1).abs() < 0.01, "stair through another platform");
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

    /// A belt carries who stands on it, up or along, at its speed, and nobody beside or over it.
    #[test]
    fn belts_carry() {
        let mut u = Underground::default();
        u.walkway([10.0, 20.0], 0.5, 40.0, -9.0, WALKWAY_HW);
        u.belts.push(Belt { c: [100.0, 0.0], yaw: 0.0, hx: 0.55, hz: 8.0, y0: -10.0, y1: 0.0, v: 0.5 });
        let on = |x: f32, z: f32| {
            let (s, c) = 0.5f32.sin_cos();
            [10.0 + x * c + z * s, 20.0 - x * s + z * c]
        };
        let v = u.carry(on(-0.7, 3.0), -9.0).unwrap();
        assert!((v[0] - 0.5f32.sin() * WALKWAY_V).abs() < 1e-4 && (v[1] - 0.5f32.cos() * WALKWAY_V).abs() < 1e-4);
        let w = u.carry(on(0.7, 3.0), -9.0).unwrap();
        assert!((v[0] + w[0]).abs() < 1e-4 && (v[1] + w[1]).abs() < 1e-4);
        assert!(u.carry(on(2.0, 3.0), -9.0).is_none() && u.carry(on(0.7, 21.0), -9.0).is_none() && u.carry(on(0.7, 3.0), -4.0).is_none());
        assert_eq!(u.carry([100.0, 0.0], -5.0), Some([0.0, 0.5]));
        assert!(u.carry([100.0, 0.0], -10.0).is_none());
    }

    /// A hall in two halves: nothing left between them, and the ends where they were.
    #[test]
    fn a_split_hall_has_two_halves() {
        let mut u = Underground::default();
        let f = frame([5.0, 6.0], 0.7);
        u.spaces.push(Space { hx: 11.0, hz: 60.0, y0: -8.0, y1: -8.0, clear: H_CONCOURSE, kind: CONCOURSE, ..f.clone() });
        u.split(0, &f, Some([-20.0, 10.0]));
        assert_eq!(u.spaces.len(), 2);
        for (z, there) in [(-59.0, true), (-21.0, true), (-10.0, false), (9.0, false), (11.0, true), (59.0, true)] {
            assert_eq!(u.spaces.iter().any(|s| s.contains(f.world([3.0, z]), 0.0)), there, "{z}");
        }
    }

    /// Every stored passage still starts and ends at the halls it joins (station_link_paths.rs is
    /// generated: a table or a layout changed without planning again leaves it behind).
    #[test]
    fn stored_passages_meet_their_halls() {
        let dir = concat!(env!("CARGO_MANIFEST_DIR"), "/../../web/public/data/tiles");
        let mut files: Vec<_> = std::fs::read_dir(dir).unwrap().map(|e| e.unwrap().path()).filter(|p| p.extension().is_some_and(|e| e == "bin")).collect();
        files.sort();
        let mut parts = files.iter().map(|p| crate::data::parse(&std::fs::read(p).unwrap()).unwrap());
        let mut m = parts.next().unwrap();
        parts.for_each(|p| m.merge(p));
        settle_entrances(&mut m.entrances);
        Underground::settle_against_halls(&mut m);
        let (_, halls) = Underground::halls(&m);
        let mut off = Vec::new();
        for row in links::STATION_LINKS {
            let of = |line: u8| halls.iter().find(|h| h.line == line && depth_key(&m.names[h.name as usize]) == row.name).unwrap();
            for (i, l) in row.links.iter().enumerate().filter(|(_, l)| matches!(l.kind, Kind::Passage | Kind::Drop)) {
                let (a, b) = (of(l.a), of(l.b));
                let foot = if l.kind == Kind::Drop { drop_foot(a, b) } else { a.clone() };
                let Some(p) = links::link_path(row.name, i) else {
                    off.push(format!("{} {}-{}: no way stored", row.name, l.a, l.b));
                    continue;
                };
                for (h, q, port) in [(&foot, p[0], l.pa), (b, p[p.len() - 1], l.pb)] {
                    let w = h.f.local([q[0], q[1]]);
                    // how far from the wall it starts at (its side, or its end), of the platform
                    // where the row names one of the two
                    let (hx, z0, z1, y) = if matches!(port, Port::Side(_)) { (SIDE_HALF_W, -h.half, h.half, h.yp) } else { (h.hx, h.z0, h.z1, h.py) };
                    let (dx, dz) = (w[0].abs() - hx, (z0 - w[1]).max(w[1] - z1));
                    let d = if dz <= 0.0 { dx } else { dz };
                    if d.abs() > 0.05 || (q[2] - y).abs() > 0.05 {
                        off.push(format!("{} {}-{}: {d:.2} m from line {}'s wall, {:.2} m off its floor", row.name, l.a, l.b, h.line, q[2] - y));
                    }
                }
            }
        }
        assert!(off.is_empty(), "plan these again (examples/linkplan):\n{}", off.join("\n"));
    }
}
