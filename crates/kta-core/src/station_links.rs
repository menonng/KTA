//! How the lines of an interchange station join (환승): which passages, stairs and escalators lead
//! from one line's box to another's, where they start and end, how long they really are, whether
//! they lie inside the fare gates, which street exits belong to which line's concourse, and where
//! a concourse is in two halves.
//!
//! `STATION_LINKS` is the table of facts, one entry per interchange, each row with its source. The
//! way a passage runs between the two boxes is worked out once by `examples/linkplan.rs`
//! (`station_linkplan.rs`: a search for a way of the real length clear of everything dug) and kept
//! in `station_link_paths.rs`; `Underground::halls` only lays it. A pair of lines with no row keeps
//! the plain passage between the two halls.
//!
//! For the game: every space's line, use and link (`SpaceTag`), the points where a transfer sign
//! hangs and which line it points to (`TransferSign`), the belts that carry whoever stands on them
//! (`Belt`: the transfers' escalators and moving walkways) and the links with their walking
//! lengths (`LinkInfo`), all on `Underground`.

use crate::geom::P2;

/// What a space is for (`SpaceTag::usage`).
pub const USE_BOX: u8 = 0;
pub const USE_EXIT: u8 = 1;
pub const USE_TRANSFER: u8 = 2;

/// The shape of a transfer space (`SpaceTag::form`).
pub const FORM_FLAT: u8 = 0;
pub const FORM_RAMP: u8 = 1;
/// A stair, with a pair of escalators beside it where the row says so.
pub const FORM_STAIR: u8 = 2;
/// A flat piece with a moving walkway.
pub const FORM_WALKWAY: u8 = 3;
/// The landing between two platforms that cross (`Kind::Cross`), and its flights.
pub const FORM_CROSS: u8 = 4;

/// Whose a space is and what for (same order as `Underground::spaces`).
#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub struct SpaceTag {
    /// The line of its box, of the hall an exit serves, or the first line of a transfer.
    pub line: u8,
    /// The other line of a transfer (0: none).
    pub to: u8,
    pub usage: u8,
    pub form: u8,
    /// Inside the fare gates all over (a transfer inside the paid area; false for a hall, which
    /// is part paid and part not).
    pub paid: bool,
    /// Index into `Underground::links` + 1 (0: no transfer).
    pub link: u16,
    /// The station's name (index into the map's names) + 1; 0 where not known.
    pub name: u16,
}

/// Where a transfer sign hangs: over the way at (x, z), its floor y, facing someone who walks
/// along `yaw` (local z), pointing to `to`.
#[derive(Clone, Copy, Debug)]
pub struct TransferSign {
    pub p: P2,
    pub y: f32,
    pub yaw: f32,
    pub to: u8,
    pub link: u16,
    /// 0: at the way in (on the hall's or platform's wall), 1: along it, 2: at a bend or the
    /// head / foot of a flight.
    pub place: u8,
}

/// A moving floor: whoever stands on it is carried along its local z at `v` m/s (measured over the
/// plan; negative: towards -z). Escalator lanes slope from y0 (at -hz) to y1.
#[derive(Clone, Copy, Debug)]
pub struct Belt {
    pub c: P2,
    pub yaw: f32,
    pub hx: f32,
    pub hz: f32,
    pub y0: f32,
    pub y1: f32,
    pub v: f32,
}

/// One built link between two lines.
#[derive(Clone, Debug)]
pub struct LinkInfo {
    pub name: u16,
    pub a: u8,
    pub b: u8,
    pub paid: bool,
    /// The way through it from one box's wall to the other's (m, along the floor), and the walk
    /// from platform to platform (0: not measured).
    pub len: f32,
    pub walk: f32,
    /// The real figures of the row (0: not known).
    pub real_len: f32,
    pub real_walk: f32,
    pub kind: Kind,
    /// The walking line: x, z, floor.
    pub path: Vec<[f32; 3]>,
}

#[derive(Clone, Copy, Debug, PartialEq)]
pub enum Kind {
    /// A passage from the wall of one line's hall (or side platform) to the other's, with the
    /// ramps, stairs and escalators its floors need.
    Passage,
    /// The two platforms cross one over the other: flights straight from one to the other.
    Cross,
    /// Line a's side platforms lie over line b's hall: flights up from it.
    Over,
    /// Line a is up over the street: from inside its gates a flight with escalators straight down
    /// through the street in a shaft of its own, then a passage to line b's hall.
    Drop,
    /// By way of the station's other links (nothing of its own).
    Via,
    /// Out through the gates and over the street (nothing of its own).
    Street,
}

/// Where a passage meets a line's box.
#[derive(Clone, Copy, Debug, PartialEq)]
pub enum Port {
    /// The long wall of the hall on the gate level (or the deeper transfer level), between the
    /// gate lines for a paid link, outside them for an unpaid one.
    Hall,
    /// The outer wall of the side platform at local x < 0 or > 0.
    Side(i8),
}

#[derive(Clone, Copy, Debug)]
pub struct LinkRow {
    pub a: u8,
    pub b: u8,
    pub kind: Kind,
    pub paid: bool,
    pub pa: Port,
    pub pb: Port,
    /// Real length of the passage, and of the whole walk from platform to platform (서울교통공사
    /// 환승역 거리·소요시간), in m; 0 where not known.
    pub len: f32,
    pub walk: f32,
    /// Half width.
    pub hw: f32,
    /// Escalators beside its stairs.
    pub esc: bool,
    /// Length of moving walkway in it (0: none).
    pub moving: f32,
    /// Transfer gates in the passage, before line b's hall (two operators: a tap, no fare).
    pub gates: bool,
    /// Cross: the lower island goes on past its end as a corridor to flights that stand there.
    pub spur: bool,
    /// Floor the long part runs at, or of the landing between two crossing platforms (0: found).
    pub mid: f32,
    /// The street exits' passages go round it, not it round theirs.
    pub first: bool,
    pub source: &'static str,
}

/// What a line's box has different from the generator's or the drawing's.
#[derive(Clone, Copy, Debug)]
pub struct BoxRow {
    pub line: u8,
    /// Middle and axis of the platform (local m, yaw as Space::yaw), where they are known better
    /// than the map's node gives them.
    pub at: Option<[f32; 3]>,
    /// Half length of the platform (0: the generator's).
    pub half: f32,
    /// Side platforms (true) or an island (false), where known.
    pub side: Option<bool>,
    /// Gate lines and the hall's ends along the axis, towards -z and +z (0, 0: the generator's).
    pub gz: [f32; 2],
    pub hz: [f32; 2],
    /// Platform flights: middle along the axis, lane side, +1 where up runs towards +z (as
    /// `BoxPlan::wells`); empty: the generator's.
    pub wells: &'static [(f32, f32, f32)],
    /// The hall is in two halves: nothing between these two places along the axis (0, 0: whole).
    pub gap: [f32; 2],
    /// Flights by landings: how much further out than usual, towards -z and +z.
    pub out: [f32; 2],
    /// Its floors, top to platform: depth and use (as station_route.rs: 0 outside the gates, 1 a
    /// hall inside them, 2 the gates, 3 a landing, 4 the platform), and the floor transfers leave
    /// from; empty: station_route.rs's.
    pub levels: &'static [(f32, u8)],
    pub transfer: usize,
    /// It has no hall of its own: its platforms lie over the hall of this line (0: it has).
    pub guest: u8,
    /// Moving walkways in its deepest hall: middle across and along, and length (0: none).
    pub moving: [f32; 3],
}

pub const BOX: BoxRow = BoxRow { line: 0, at: None, half: 0.0, side: None, gz: [0.0; 2], hz: [0.0; 2], wells: &[], gap: [0.0; 2], out: [0.0; 2], levels: &[], transfer: 0, guest: 0, moving: [0.0; 3] };
pub const LINK: LinkRow = LinkRow { a: 0, b: 0, kind: Kind::Passage, paid: true, pa: Port::Hall, pb: Port::Hall, len: 0.0, walk: 0.0, hw: 3.5, esc: false, moving: 0.0, gates: false, spur: false, mid: 0.0, first: false, source: "" };

pub struct StationRow {
    /// As `subway::depth_key` spells it.
    pub name: &'static str,
    pub boxes: &'static [BoxRow],
    /// Lines the map has no node for: (line, x, z, yaw of the tracks).
    pub nodes: &'static [(u8, f32, f32, f32)],
    pub links: &'static [LinkRow],
    /// Which line's concourse each street exit (by number) goes down to, where not the nearest.
    pub exits: &'static [(u8, &'static [u8])],
}

pub const STATION: StationRow = StationRow { name: "", boxes: &[], nodes: &[], links: &[], exits: &[] };

/// The station's row, by its name on the map.
pub fn station_row(name: &str) -> Option<&'static StationRow> {
    let k = crate::subway::depth_key(name);
    STATION_LINKS.iter().find(|s| s.name == k)
}

/// The planned way of link `i` of a station.
pub fn link_path(name: &str, i: usize) -> Option<&'static [[f32; 3]]> {
    crate::station_link_paths::LINK_PATHS.iter().find(|p| p.0 == name && p.1 as usize == i).map(|p| p.2)
}

/// The walk from platform to platform between two lines of a station, measured by
/// examples/linkwalk.rs (0: not measured).
pub fn pair_walk(name: &str, a: u8, b: u8) -> f32 {
    crate::station_link_paths::PAIR_WALKS.iter().find(|p| p.0 == name && ((p.1, p.2) == (a, b) || (p.2, p.1) == (a, b))).map_or(0.0, |p| p.3)
}

/// The walks (`walk`) are 서울교통공사's 환승역 거리·소요시간 (OA-13290, 2025-12-31) from platform to
/// platform; floors its 역사심도정보, 승강기 높이 (OA-12514) and in-station maps (안내도). Widths and
/// what is marked so are estimates.
const OD: &str = "OA-13290; 역 안내도";

pub const STATION_LINKS: &[StationRow] = &[
    // One passage from inside line 2's gates at the 신촌 end to the hall the other two share, with
    // a pair of moving walkways; 경의중앙's platforms lie over that hall, 공항철도's under it.
    StationRow {
        name: "홍대입구",
        boxes: &[BoxRow { line: 31, gz: [44.0, 80.0], ..BOX }, BoxRow { line: 30, at: Some([98.7, -24.5, 0.8549]), half: 68.0, side: Some(true), levels: &[(7.5, 4)], guest: 31, ..BOX }],
        links: &[
            LinkRow { a: 2, b: 31, walk: 355.0, hw: 4.0, esc: true, moving: 65.0, gates: true, source: OD, ..LINK },
            LinkRow { a: 30, b: 31, kind: Kind::Over, walk: 40.0, source: "역 안내도 0239 (거리 추정)", ..LINK },
            LinkRow { a: 2, b: 30, kind: Kind::Via, walk: 305.0, source: OD, ..LINK },
        ],
        exits: &[(2, &[1, 2, 8, 9]), (31, &[3, 4, 5, 6, 7])],
        ..STATION
    },
    // Line 6 crosses over just past line 5's 마포 end, where 5's island goes on as a corridor
    // between the tracks: a flight up to 6's near platform, and past it one to the far platform.
    // 경의중앙 over 공항철도 in one stack, south of line 6.
    StationRow {
        name: "공덕",
        boxes: &[
            BoxRow { line: 5, at: Some([2305.4, 1391.4, 2.6073]), half: 80.0, gz: [20.0, 60.0], hz: [40.0, 78.0], wells: &[(0.0, 0.0, 1.0), (24.0, 0.0, -1.0), (46.0, 0.0, -1.0)], ..BOX },
            BoxRow { line: 6, at: Some([2322.5, 1519.5, 1.0676]), ..BOX },
            BoxRow { line: 30, at: Some([2364.8, 1640.2, 1.0454]), side: Some(true), levels: &[(7.8, 2), (13.5, 4)], ..BOX },
            BoxRow { line: 31, at: Some([2364.8, 1640.2, 1.0454]), side: Some(true), levels: &[(19.0, 2), (25.5, 4)], ..BOX },
        ],
        links: &[
            LinkRow { a: 5, b: 6, kind: Kind::Cross, spur: true, walk: 73.0, source: OD, ..LINK },
            LinkRow { a: 6, b: 31, pa: Port::Side(-1), len: 130.0, walk: 265.0, hw: 4.0, esc: true, gates: true, source: OD, ..LINK },
            LinkRow { a: 30, b: 31, kind: Kind::Over, walk: 40.0, source: "역 안내도 2530 (거리 추정)", ..LINK },
            LinkRow { a: 6, b: 30, kind: Kind::Via, walk: 152.0, source: OD, ..LINK },
            LinkRow { a: 5, b: 30, kind: Kind::Via, walk: 214.0, source: OD, ..LINK },
            LinkRow { a: 5, b: 31, kind: Kind::Via, walk: 275.0, source: OD, ..LINK },
        ],
        exits: &[(5, &[1, 2, 3, 4, 5, 8]), (6, &[6, 7]), (30, &[9, 10])],
        ..STATION
    },
    // From the 당산 end of each line 2 platform down to one square over line 6 (B3), and on down.
    StationRow {
        name: "합정",
        boxes: &[
            BoxRow { line: 2, at: Some([-941.8, 788.8, 2.3197]), side: Some(true), ..BOX },
            BoxRow { line: 6, at: Some([-1059.5, 887.8, 0.589]), side: Some(true), levels: &[(4.99, 2), (19.49, 1), (24.29, 4)], transfer: 1, ..BOX },
        ],
        links: &[
            LinkRow { a: 2, b: 6, pa: Port::Side(-1), walk: 82.0, hw: 3.0, esc: true, source: OD, ..LINK },
            LinkRow { a: 2, b: 6, pa: Port::Side(1), walk: 82.0, hw: 3.0, esc: true, source: OD, ..LINK },
        ],
        exits: &[(2, &[1, 2, 3, 4]), (6, &[8])],
        ..STATION
    },
    // 경의중앙 is a surface station of its own beside exit 2: out through the gates.
    StationRow {
        name: "서울",
        // (the gates at the ends that face each other nearer the ends: the passage starts there)
        boxes: &[BoxRow { line: 1, gz: [98.0, 42.8], hz: [117.0, 110.0], ..BOX }, BoxRow { line: 4, gz: [75.8, 97.0], hz: [110.0, 116.0], ..BOX }],
        links: &[
            LinkRow { a: 1, b: 4, walk: 159.0, hw: 3.0, esc: true, first: true, mid: -9.28, source: OD, ..LINK },
            LinkRow { a: 1, b: 31, walk: 309.0, hw: 3.0, esc: true, moving: 60.0, source: OD, ..LINK },
            LinkRow { a: 4, b: 31, walk: 224.0, hw: 3.0, esc: true, moving: 60.0, source: OD, ..LINK },
            LinkRow { a: 1, b: 30, kind: Kind::Street, paid: false, walk: 164.0, source: OD, ..LINK },
            LinkRow { a: 4, b: 30, kind: Kind::Street, paid: false, walk: 323.0, source: OD, ..LINK },
            LinkRow { a: 30, b: 31, kind: Kind::Street, paid: false, source: "역 안내도 0150", ..LINK },
        ],
        exits: &[(1, &[1, 2, 3, 4, 5, 6, 7, 8, 9]), (4, &[10, 11, 12, 13, 14]), (31, &[15])],
        ..STATION
    },
    // Line 1's west platform straight and nearly level to line 2's gate hall (B2); the east one up
    // and over the tracks.
    StationRow {
        name: "시청",
        boxes: &[
            BoxRow { line: 1, gz: [37.15, 70.75], hz: [56.0, 101.0], ..BOX },
            BoxRow { line: 2, gz: [82.0, 134.0], hz: [100.0, 152.0], wells: &[(-69.6, 0.0, 1.0), (-47.5, 0.0, -1.0), (-12.9, 0.0, 1.0), (43.9, 0.0, 1.0), (65.8, 0.0, -1.0)], levels: &[(5.29, 0), (11.39, 2), (19.89, 4)], transfer: 1, ..BOX },
        ],
        links: &[
            LinkRow { a: 1, b: 2, pa: Port::Side(1), walk: 101.0, hw: 2.5, esc: true, source: OD, ..LINK },
            LinkRow { a: 1, b: 2, pa: Port::Side(-1), walk: 101.0, hw: 3.0, esc: true, mid: -5.0, source: OD, ..LINK },
        ],
        exits: &[(1, &[1, 2, 3, 4, 5, 6, 7]), (2, &[8, 9, 10, 11, 12])],
        ..STATION
    },
    // Line 3's south end lies under line 1: an escalator straight down to it from 1's south
    // platform; from the north one to the long hall over 3's platform (B3), whose other end joins
    // line 5. (Line 3 stands 87 m south of the drawing's place, as the in-station map shows it.)
    StationRow {
        name: "종로3가",
        boxes: &[
            BoxRow { line: 3, at: Some([5865.8, -1540.5, 0.2527]), gz: [68.9, 37.0], hz: [106.0, 55.0], wells: &[(-59.3, 0.0, 1.0), (-35.4, 0.0, -1.0), (24.0, 0.0, 1.0)], levels: &[(12.05, 2), (16.0, 1), (20.25, 4)], transfer: 1, moving: [7.4, -20.0, 40.0], ..BOX },
            BoxRow { line: 5, side: Some(false), half: 82.0, gz: [44.0, 64.0], hz: [62.0, 82.0], out: [0.0, 45.0], levels: &[(9.7, 2), (20.7, 1), (25.67, 3), (30.2, 4)], transfer: 1, ..BOX },
        ],
        nodes: &[(5, 5717.0, -1680.0, 1.5708)],
        links: &[
            LinkRow { a: 1, b: 3, kind: Kind::Cross, pa: Port::Side(-1), walk: 118.0, source: OD, ..LINK },
            LinkRow { a: 1, b: 3, pa: Port::Side(1), walk: 118.0, hw: 3.0, esc: true, source: OD, ..LINK },
            LinkRow { a: 3, b: 5, walk: 117.0, hw: 4.0, esc: true, source: OD, ..LINK },
            LinkRow { a: 1, b: 5, kind: Kind::Via, walk: 312.0, source: OD, ..LINK },
        ],
        exits: &[(1, &[1, 2, 9, 10, 11, 12, 13, 14, 15]), (3, &[7, 8]), (5, &[3, 4, 5, 6])],
        ..STATION
    },
    // Line 9 crosses over the middle of line 5; a floor between the two (B3).
    StationRow {
        name: "여의도",
        boxes: &[BoxRow { line: 9, at: Some([-106.0, 3940.1, 0.662]), side: Some(true), levels: &[(11.88, 2), (17.78, 4)], ..BOX }],
        links: &[LinkRow { a: 9, b: 5, kind: Kind::Cross, walk: 68.0, mid: -22.8, source: OD, ..LINK }],
        ..STATION
    },
    StationRow {
        name: "을지3가",
        boxes: &[BoxRow { line: 2, gz: [68.6, 122.0], hz: [110.0, 141.0], ..BOX }],
        links: &[LinkRow { a: 2, b: 3, walk: 149.0, hw: 3.0, esc: true, source: OD, ..LINK }],
        exits: &[(2, &[1, 2, 11, 12]), (3, &[3, 4, 5, 6, 7, 8, 9, 10])],
        ..STATION
    },
    // A passage from the north end of each line 4 platform, with moving walkways.
    StationRow {
        name: "삼각지",
        links: &[
            LinkRow { a: 4, b: 6, pa: Port::Side(1), walk: 155.0, hw: 3.0, esc: true, moving: 30.0, source: OD, ..LINK },
            LinkRow { a: 4, b: 6, pa: Port::Side(-1), walk: 155.0, hw: 3.0, esc: true, moving: 30.0, source: OD, ..LINK },
        ],
        exits: &[(4, &[1, 2, 3, 4, 5, 6]), (6, &[7, 8, 9, 10, 11, 12, 13, 14])],
        ..STATION
    },
    // From the 연신내 end of each line 3 platform down to the hall 6 m under it.
    StationRow {
        name: "불광",
        boxes: &[BoxRow { line: 6, levels: &[(13.75, 2), (19.2, 1), (29.15, 4)], transfer: 1, ..BOX }],
        links: &[
            LinkRow { a: 3, b: 6, pa: Port::Side(1), walk: 100.0, hw: 3.0, esc: true, source: OD, ..LINK },
            LinkRow { a: 3, b: 6, pa: Port::Side(-1), walk: 100.0, hw: 3.0, esc: true, source: OD, ..LINK },
        ],
        exits: &[(3, &[1, 2, 3, 4, 5]), (6, &[6, 7, 8, 9])],
        ..STATION
    },
    StationRow { name: "연신내", links: &[LinkRow { a: 3, b: 6, walk: 181.0, hw: 4.0, esc: true, source: OD, ..LINK }], exits: &[(3, &[1, 2, 3, 4, 5, 6, 7])], ..STATION },
    StationRow { name: "신길", links: &[LinkRow { a: 5, b: 1, walk: 242.0, hw: 3.0, esc: true, source: OD, ..LINK }], exits: &[(1, &[1, 2]), (5, &[3])], ..STATION },
    StationRow { name: "영등포구청", boxes: &[BoxRow { line: 2, gz: [97.0, 69.6], hz: [116.0, 111.0], ..BOX }], links: &[LinkRow { a: 2, b: 5, walk: 110.0, hw: 4.0, esc: true, source: OD, ..LINK }], exits: &[(2, &[1, 2, 3, 4, 5]), (5, &[6, 7])], ..STATION },
    StationRow { name: "충정로", links: &[LinkRow { a: 2, b: 5, walk: 212.0, hw: 3.0, esc: true, source: OD, ..LINK }], exits: &[(2, &[1, 2, 3, 4, 5, 6]), (5, &[7, 8, 9, 10])], ..STATION },
    StationRow { name: "효창공원앞", links: &[LinkRow { a: 6, b: 30, walk: 110.0, hw: 3.0, esc: true, source: OD, ..LINK }], exits: &[(6, &[1, 2, 3, 6]), (30, &[4, 5])], ..STATION },
    StationRow {
        name: "디지털미디어시티",
        links: &[
            LinkRow { a: 6, b: 30, walk: 55.0, hw: 3.0, esc: true, source: OD, ..LINK },
            LinkRow { a: 6, b: 31, walk: 186.0, hw: 4.0, esc: true, moving: 40.0, gates: true, source: OD, ..LINK },
            LinkRow { a: 30, b: 31, kind: Kind::Via, walk: 330.0, source: "역 안내도 (추정)", ..LINK },
        ],
        exits: &[(6, &[1, 2, 3, 4, 5]), (30, &[6]), (31, &[7, 8, 9])],
        ..STATION
    },
    // 신림선 (three cars) ends beside line 9 and has no exits of its own: from line 9's paid hall
    // through a passage. Depths and the passage's length are estimates (none published).
    StationRow {
        name: "샛강",
        boxes: &[
            BoxRow { line: 9, side: Some(true), levels: &[(12.0, 2), (18.0, 4)], ..BOX },
            BoxRow { line: 0, at: Some([345.0, 4422.0, 2.5395]), half: 24.0, side: Some(true), gz: [20.0, 20.0], hz: [27.0, 27.0], wells: &[(0.0, -1.0, 1.0), (0.0, 1.0, -1.0)], levels: &[(14.0, 2), (20.0, 4)], ..BOX },
        ],
        nodes: &[(0, 345.0, 4422.0, 2.5395)],
        links: &[LinkRow { a: 9, b: 0, walk: 110.0, hw: 3.0, gates: true, source: "추정", ..LINK }],
        exits: &[(9, &[1, 2, 3, 4])],
        ..STATION
    },
    // One line each, but two halls at the platform's ends that only the platform joins (역 안내도
    // 2534, 0424). The gap is the least that keeps them apart, not its real length.
    StationRow { name: "광화문", boxes: &[BoxRow { line: 5, gap: [-14.0, 14.0], ..BOX }], ..STATION },
    StationRow { name: "명동", boxes: &[BoxRow { line: 4, gap: [-14.0, 14.0], ..BOX }], ..STATION },
    // Elevated line 2: down from inside its gates to the other line's gate floor. (The real shafts
    // stand beside the viaduct; here they stand under it, where the map has room.)
    StationRow {
        name: "당산",
        boxes: &[BoxRow { line: 9, levels: &[(7.0, 0), (13.0, 2), (19.0, 4)], transfer: 1, ..BOX }],
        links: &[LinkRow { a: 2, b: 9, kind: Kind::Drop, walk: 105.0, hw: 3.0, esc: true, gates: true, source: OD, ..LINK }],
        ..STATION
    },
    StationRow {
        name: "대림",
        links: &[LinkRow { a: 2, b: 7, kind: Kind::Drop, walk: 276.0, hw: 3.5, esc: true, source: OD, ..LINK }],
        ..STATION
    },
    // (line 1 / 경의중앙 are surface stations in reality; their boxes here stand in for them)
    StationRow { name: "신도림", links: &[LinkRow { a: 1, b: 2, walk: 81.0, hw: 3.0, source: OD, ..LINK }], ..STATION },
    StationRow { name: "이촌", links: &[LinkRow { a: 4, b: 30, walk: 78.0, hw: 2.5, source: OD, ..LINK }], ..STATION },
    // The south-east (docs/notes/southeast.md). Which lines meet where is real; the passages' places and lengths, and
    // the floors of lines 9, 32 and 33, are estimates until someone has the stations' plans.
    StationRow { name: "교대", links: &[LinkRow { a: 2, b: 3, hw: 4.0, esc: true, source: "추정", ..LINK }], ..STATION },
    StationRow { name: "강남", links: &[LinkRow { a: 2, b: 32, hw: 4.0, mid: -16.4, esc: true, gates: true, source: "추정", ..LINK }], ..STATION },
    StationRow { name: "신사", links: &[LinkRow { a: 3, b: 32, hw: 4.0, esc: true, gates: true, source: "추정", ..LINK }], ..STATION },
    StationRow { name: "논현", links: &[LinkRow { a: 7, b: 32, hw: 4.0, esc: true, gates: true, source: "추정", ..LINK }], ..STATION },
    StationRow { name: "신논현", links: &[LinkRow { a: 9, b: 32, hw: 4.0, esc: true, gates: true, source: "추정", ..LINK }], ..STATION },
    StationRow {
        name: "고속터미널",
        links: &[LinkRow { a: 3, b: 7, hw: 4.0, esc: true, source: "추정", ..LINK }, LinkRow { a: 7, b: 9, hw: 4.0, esc: true, gates: true, source: "추정", ..LINK }, LinkRow { a: 3, b: 9, kind: Kind::Via, source: "추정", ..LINK }],
        ..STATION
    },
    StationRow { name: "선릉", links: &[LinkRow { a: 2, b: 33, hw: 4.0, esc: true, source: "추정", ..LINK }], ..STATION },
    StationRow { name: "선정릉", links: &[LinkRow { a: 9, b: 33, kind: Kind::Street, source: "추정", ..LINK }], ..STATION },
    StationRow { name: "강남구청", links: &[LinkRow { a: 7, b: 33, hw: 4.0, esc: true, source: "추정", ..LINK }], ..STATION },
    StationRow { name: "종합운동장", links: &[LinkRow { a: 2, b: 9, hw: 4.0, esc: true, source: "추정", ..LINK }], ..STATION },
    StationRow { name: "잠실", links: &[LinkRow { a: 2, b: 8, hw: 4.0, esc: true, source: "추정", ..LINK }], ..STATION },
    StationRow { name: "석촌", links: &[LinkRow { a: 8, b: 9, hw: 4.0, esc: true, source: "추정", ..LINK }], ..STATION },
    // (both at ground level under one concourse, its plan: no passage of its own)
    StationRow { name: "용산", links: &[LinkRow { a: 1, b: 30, kind: Kind::Via, walk: 9.0, source: OD, ..LINK }], ..STATION },
];

#[cfg(test)]
mod tests {
    use super::*;
    use crate::station_link_paths::{LINK_PATHS, PAIR_WALKS};

    /// Every passage of the table has its way, whose slopes a walker can take; no way or measured
    /// walk is left over from a row that is gone.
    #[test]
    fn every_passage_has_its_way() {
        for s in STATION_LINKS {
            assert_eq!(STATION_LINKS.iter().filter(|o| o.name == s.name).count(), 1, "{} twice", s.name);
            for (i, l) in s.links.iter().enumerate() {
                let path = link_path(s.name, i);
                assert_eq!(path.is_some(), matches!(l.kind, Kind::Passage | Kind::Drop), "{} {}-{}", s.name, l.a, l.b);
                for w in path.unwrap_or(&[]).windows(2) {
                    let run = (w[0][0] - w[1][0]).hypot(w[0][1] - w[1][1]);
                    assert!(run > (w[0][2] - w[1][2]).abs() * 1.6, "{} {}-{}: too steep", s.name, l.a, l.b);
                }
            }
        }
        for p in LINK_PATHS {
            assert!(station_row(p.0).is_some_and(|s| (p.1 as usize) < s.links.len()), "{} {}", p.0, p.1);
        }
        for p in PAIR_WALKS {
            assert!(p.3 > 0.0 && p.3 < 1000.0, "{} {}-{}", p.0, p.1, p.2);
        }
    }
}
