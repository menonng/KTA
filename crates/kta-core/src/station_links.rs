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
}

/// Where a passage meets a line's box.
#[derive(Clone, Copy, Debug, PartialEq)]
pub enum Port {
    /// The long wall of the hall on the gate level (or the deeper transfer level), between the
    /// gate lines for a paid link, outside them for an unpaid one.
    Hall,
    /// The outer wall of a side platform.
    Side,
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
    pub source: &'static str,
}

/// What a line's box has different from the generator's or the drawing's.
#[derive(Clone, Copy, Debug)]
pub struct BoxRow {
    pub line: u8,
    /// Middle and axis of the platform (local m, yaw as Space::yaw), where they are known better
    /// than the map's node gives them.
    pub at: Option<[f32; 3]>,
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
}

pub const BOX: BoxRow = BoxRow { line: 0, at: None, side: None, gz: [0.0; 2], hz: [0.0; 2], wells: &[], gap: [0.0; 2] };
pub const LINK: LinkRow = LinkRow { a: 0, b: 0, kind: Kind::Passage, paid: true, pa: Port::Hall, pb: Port::Hall, len: 0.0, walk: 0.0, hw: 3.5, esc: false, moving: 0.0, source: "" };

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

/// The planned way of link `i` between lines a and b of a station, and the walk from platform to
/// platform measured along it.
pub fn link_path(name: &str, i: usize) -> Option<(&'static [[f32; 3]], f32)> {
    crate::station_link_paths::LINK_PATHS.iter().find(|p| p.0 == name && p.1 as usize == i).map(|p| (p.2, p.3))
}

pub const STATION_LINKS: &[StationRow] = &[];
