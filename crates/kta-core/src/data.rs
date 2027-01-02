//! Compact binary map tile format ("KTA1", version 3).
//!
//! All coordinates are local meters around the tile origin, quantized to
//! 5 cm in i16 (range about ±1.6 km). x = east, z = south (north is -z).
//! A building costs 8 + ceil(n/8) + 4·n bytes, so a district fits in ~130 KB.
//!
//! Version 3 adds a string table (road and bus-stop names), a name index per
//! road, real street trees (one record per tree, species from the Seoul
//! street-tree register), bus stops and point features (signals, crossings).
//! Version 2 files still parse (the new lists come back empty).
//! Version 4 adds subway rail centrelines and stations (line, track axis).
//! Version 6 adds what `kta-datatool --patch-roads` reads from OSM: per road its structure
//! (bridge, layer, motorroad), tagged lanes and roadside (pavement or barrier per side), plus
//! road tunnels, surface railway tracks and level crossings. A tile with none of these is still
//! written as version 5, byte for byte as before.

pub const MAGIC: &[u8; 4] = b"KTA1";
pub const VERSION: u16 = 6;
/// The last version without the `--patch-roads` tables.
pub const VERSION_PLAIN: u16 = 5;
/// A region split into tiles: "KTAM", u32 count, u32 byte length per tile, then the tiles
/// (each a complete KTA1 file with its own offset and string table).
pub const MULTI: &[u8; 4] = b"KTAM";
pub const Q: f32 = 0.05;

/// The grid point of a stored vertex: the same for every road and tile it is in. (A coarser grid
/// put half the vertices on the edge between two of its cells, where the rounding of the sum with
/// each tile's own offset decided, and roads cut at a tile border came apart.)
pub fn vkey(p: [f32; 2]) -> (i32, i32) {
    ((p[0] / Q).round() as i32, (p[1] / Q).round() as i32)
}
/// Road kind flag: one-way carriageway (travel along point order).
pub const ONEWAY: u8 = 0x80;

#[derive(Clone, Debug, Default)]
pub struct Building {
    pub pts: Vec<[f32; 2]>,
    pub height: f32,
    pub levels: u8,
    pub kind: u8,
    pub seed: u16,
    /// Ground floor is a shop front (glass, signage) on street-facing walls.
    pub shop: bool,
    /// Per edge (pts[i] -> pts[i+1]): the wall faces a street.
    pub street: Vec<bool>,
    /// Inside the grounds of a school (`grounds::SCHOOL`) or a university campus
    /// (`grounds::CAMPUS`): drawn in their own facade styles.
    pub grounds: u8,
    /// Its real use where the map knows it (crate::realuse::class); not in the tiles.
    pub real: u8,
    /// Its row in the table of surveyed make-ups plus one (crate::massing::rows); not in the tiles.
    pub row: u16,
}

/// The storeys of a building over a street that runs through it at ground level (건물 통로): the
/// street stays open, the block stands over it from `clear` metres up (crate::passage). Stored
/// after the tile's buildings, among them, with bit 7 of the kind byte set and the clearance after
/// the street mask; kept apart from `MapData::buildings`, so nothing at street level (walls,
/// collision, shop fronts, props) takes it for a building.
#[derive(Clone, Debug, Default)]
pub struct Passage {
    /// The strip over the street. `street` marks its open edges (the mouths, and any side with no
    /// part of the building against it).
    pub b: Building,
    /// Height of the soffit over the street (m).
    pub clear: f32,
}

/// Grounds a building stands in (stored in bits 3-5 of the kind byte, free in older tiles).
pub mod grounds {
    pub const NONE: u8 = 0;
    pub const SCHOOL: u8 = 1;
    pub const CAMPUS: u8 = 2;
}

#[derive(Clone, Debug, Default)]
pub struct Road {
    pub pts: Vec<[f32; 2]>,
    pub kind: u8,
    pub width: f32,
    /// Index into `MapData::names` (0 = unnamed).
    pub name: u16,
}

/// What `--patch-roads` knows about a road beyond its class and width (one per road, same order).
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub struct RoadExt {
    /// `ext::*`
    pub flags: u8,
    /// OSM `layer` (bridges without one count as 1).
    pub layer: i8,
    /// OSM `lanes` (both directions), 0 when not tagged.
    pub lanes: u8,
    /// Roadside treatment where there is no pavement: left side in the low nibble, right side
    /// in the high one (`edge::*`; left and right of the point order).
    pub edge: u8,
}

impl RoadExt {
    pub fn known(&self) -> bool {
        self.flags & ext::KNOWN != 0
    }
    /// Edge treatment of one side (`side` > 0: left of the point order, else right).
    pub fn edge_of(&self, side: f32) -> u8 {
        if side > 0.0 {
            self.edge & 0x0f
        } else {
            self.edge >> 4
        }
    }
    /// Pavement on that side (`side` > 0: left).
    pub fn walk(&self, side: f32) -> bool {
        self.flags & if side > 0.0 { ext::WALK_L } else { ext::WALK_R } != 0
    }
}

pub mod ext {
    /// Matched to an OSM way: the other bits mean something (else the class defaults apply).
    pub const KNOWN: u8 = 1;
    /// A raised pavement on the left (of the point order).
    pub const WALK_L: u8 = 2;
    /// A raised pavement on the right.
    pub const WALK_R: u8 = 4;
    /// 자동차전용도로 (motorroad=yes, or the named urban expressways and their ramps).
    pub const MOTORROAD: u8 = 8;
    pub const BRIDGE: u8 = 16;
    /// Crosses or touches the Han (its bridges: crate::riverdeck).
    pub const RIVER: u8 = 32;
    /// A ramp (`*_link`) of a motorroad.
    pub const RAMP: u8 = 64;
}

/// Roadside treatments (`RoadExt::edge`).
pub mod edge {
    /// Nothing built (a pavement, or the plain edge of a lane).
    pub const NONE: u8 = 0;
    /// W-beam steel guardrail on posts (가드레일).
    pub const GUARDRAIL: u8 = 1;
    /// Concrete safety barrier (콘크리트 방호벽), the parapet of decks.
    pub const BARRIER: u8 = 2;
    /// Concrete barrier with a noise screen on it (방음벽), by housing.
    pub const NOISE: u8 = 3;
}

/// A road tunnel or a surface railway (`MapData::tunnels`, `MapData::tracks`).
#[derive(Clone, Debug, Default, PartialEq)]
pub struct Way {
    pub pts: Vec<[f32; 2]>,
    /// Tunnels: the road class (`road::*` with `ONEWAY`). Tracks: `track::*`.
    pub kind: u8,
    /// Tunnels: tagged lanes (0 unknown). Tracks: number of tracks side by side.
    pub n: u8,
    /// Width in metres (0.25 m steps).
    pub width: f32,
    pub layer: i8,
    /// Tracks: `track::BRIDGE` etc.
    pub flags: u8,
    pub name: u16,
}

pub mod track {
    /// Main line (경부선, 경의선, 경원선 ...).
    pub const MAIN: u8 = 0;
    /// Yard track (service=yard).
    pub const YARD: u8 = 1;
    /// Siding, spur, crossover.
    pub const SIDING: u8 = 2;
    /// Subway line above ground (railway=subway, not in a tunnel).
    pub const SUBWAY: u8 = 3;
    /// flags
    pub const BRIDGE: u8 = 1;
    pub const EMBANKMENT: u8 = 2;
    pub const CUTTING: u8 = 4;
    pub const ELECTRIFIED: u8 = 8;
}

/// A level crossing (railway=level_crossing / crossing).
#[derive(Clone, Debug, Default, PartialEq)]
pub struct Xing {
    pub x: f32,
    pub z: f32,
    /// `xing::*`
    pub kind: u8,
}

pub mod xing {
    /// Barriers across the whole road (전차단기).
    pub const FULL: u8 = 0;
    /// Half barriers (반차단기) with lights.
    pub const HALF: u8 = 1;
    /// Lights and bells only.
    pub const LIGHTS: u8 = 2;
    /// A footpath crossing (railway=crossing).
    pub const FOOT: u8 = 3;
}

/// One street tree at its surveyed position.
#[derive(Clone, Debug, Default)]
pub struct Tree {
    pub x: f32,
    pub z: f32,
    /// `species::*`
    pub species: u8,
    /// 0..255 size variation (crown and height scale).
    pub size: u8,
}

/// Street-tree species groups (서울시 가로수 위치정보 수종).
pub mod species {
    /// 은행나무
    pub const GINKGO: u8 = 0;
    /// 양버즘나무 (London plane)
    pub const PLANE: u8 = 1;
    /// 느티나무
    pub const ZELKOVA: u8 = 2;
    /// 이팝나무
    pub const FRINGE: u8 = 3;
    /// 벚나무류, 왕벚나무, 살구나무
    pub const CHERRY: u8 = 4;
    /// 회화나무
    pub const PAGODA: u8 = 5;
    /// 소나무, 향나무 (evergreen)
    pub const PINE: u8 = 6;
    /// 단풍나무, 공작단풍, 복자기, 중국단풍
    pub const MAPLE: u8 = 7;
    /// Everything else (라일락, 배롱나무, 무궁화, 대왕참나무 ...)
    pub const OTHER: u8 = 8;
    pub const COUNT: u8 = 9;
}

/// A bus stop.
#[derive(Clone, Debug, Default)]
pub struct Stop {
    pub x: f32,
    pub z: f32,
    /// Direction the waiting side faces (towards the kerb / bus).
    pub yaw: f32,
    /// `stop::*`
    pub kind: u8,
    /// Index into `MapData::names`.
    pub name: u16,
}

pub mod stop {
    /// Pole sign only.
    pub const POLE: u8 = 0;
    /// Roadside shelter (서울 가로변 표준 쉘터).
    pub const SHELTER: u8 = 1;
    /// Roadside 스마트쉘터.
    pub const SMART: u8 = 2;
    /// Median (중앙버스전용차로) platform with a shelter.
    pub const MEDIAN: u8 = 3;
    /// Median platform with a 스마트쉘터 (홍대입구, 2021-08-27).
    pub const MEDIAN_SMART: u8 = 4;
    /// A median platform left without its stop (kta_core::streets::settle): a bare refuge island.
    pub const ISLAND: u8 = 5;
    /// A platform of a hand-built station (the client draws it): only where the buses stop.
    pub const DRAWN: u8 = 6;
}

/// Line number of a rail way: its own kind, else by the Korail line names OSM gives
/// (경원선 too: 이촌, 서빙고, 한남 are Gyeongui-Jungang stations). 0: not known.
pub fn rail_line(kind: u8, name: &str) -> u8 {
    if kind != 0 {
        return kind;
    }
    match name {
        "경의선" | "용산선" | "경원선" | "경의중앙선" => 30,
        "인천국제공항선" | "공항철도" => 31,
        "경부선" => 1,
        "신분당선" => 32,
        "분당선" | "수인분당선" | "수인·분당선" => 33,
        _ => 0,
    }
}

/// A subway station on one line: position and track axis.
#[derive(Clone, Debug, Default)]
pub struct Station {
    pub x: f32,
    pub z: f32,
    /// Direction of the tracks through the station.
    pub yaw: f32,
    /// Line number (1 to 9; 30 경의·중앙선, 31 공항철도, 32 신분당선, 33 수인·분당선).
    pub line: u8,
    pub name: u16,
}

/// A point feature on the street network.
#[derive(Clone, Debug, Default)]
pub struct Node {
    pub x: f32,
    pub z: f32,
    /// `node::*`
    pub kind: u8,
}

pub mod node {
    /// highway=traffic_signals (junction signal stop position)
    pub const SIGNALS: u8 = 1;
    /// highway=crossing with crossing=traffic_signals
    pub const CROSSING_SIGNALS: u8 = 2;
    /// highway=crossing marked (zebra) without signals
    pub const CROSSING_MARKED: u8 = 3;
}

#[derive(Clone, Debug, Default)]
pub struct Entrance {
    pub x: f32,
    pub z: f32,
    pub yaw: f32,
    pub exit_no: u8,
}

#[derive(Clone, Debug, Default)]
pub struct Sign {
    pub x: f32,
    pub y: f32,
    pub z: f32,
    pub yaw: f32,
    pub w: f32,
    pub h: f32,
    pub label: u16,
    pub vertical: bool,
    /// Mounting: 0 wall sign, 1 window decal, 2 awning, 3 standing sign
    /// (light box on the pavement), 4 round projecting disc, 5 rooftop cross,
    /// 6 roller shutter of an empty unit (model, no artwork).
    /// Stored in the
    /// flags byte (bits 1-3) next to `vertical` (bit 0).
    pub mount: u8,
}

#[derive(Clone, Debug, Default)]
pub struct MapData {
    pub origin_lat: f64,
    pub origin_lon: f64,
    pub buildings: Vec<Building>,
    /// Blocks standing over a street (crate::passage).
    pub passages: Vec<Passage>,
    pub roads: Vec<Road>,
    pub entrances: Vec<Entrance>,
    pub signs: Vec<Sign>,
    /// String table; entry 0 is the empty string.
    pub names: Vec<String>,
    pub trees: Vec<Tree>,
    pub stops: Vec<Stop>,
    pub nodes: Vec<Node>,
    /// Subway centrelines (kind = line number, width unused, name = line name).
    pub rails: Vec<Road>,
    pub stations: Vec<Station>,
    /// Per road (same order as `roads`), or empty when the tiles have none (v5).
    pub road_ext: Vec<RoadExt>,
    /// Road tunnels and underpasses (kept apart from `roads`: nothing on the street uses them).
    pub tunnels: Vec<Way>,
    /// Surface and elevated railway tracks.
    pub tracks: Vec<Way>,
    pub xings: Vec<Xing>,
    /// Road heights over the ground (grade separation), solved once the map is whole
    /// (`World::new`); never stored in tiles. None: everything at grade.
    pub levels: Option<std::sync::Arc<crate::roadlevel::Levels>>,
    /// Street exits of elevated stations, whose stairs climb from the pavement to the concourse
    /// over the road (crate::subway, `Underground::settle_against_halls`); never stored in tiles.
    pub up_exits: Vec<UpExit>,
    /// Exit number -> label of the sign over an exit (`subway::learn_exit_signs`); never stored in tiles.
    pub exit_labels: Vec<(u8, u16)>,
    /// The land's heights, where the screen has them (crate::terrain): the decks are laid straight
    /// over its dips. None: a flat map. Never stored in tiles.
    pub land: Option<std::sync::Arc<crate::terrain::Terrain>>,
    /// The stations with a plan of their real shape, and their exits (crate::station_shape).
    pub plans: Option<std::sync::Arc<crate::station_shape::Plans>>,
    /// Outlines of the islands inside the roundabouts (crate::lanes::islands), found once the map
    /// is whole; never stored in tiles.
    pub islands: Vec<Vec<[f32; 2]>>,
    /// Grounds, squares and forecourts whose power lines run underground (crate::realuse).
    pub grounds: Vec<Vec<[f32; 2]>>,
    /// The streams' channels (crate::channel), given before the World is built; never stored in
    /// tiles.
    pub streams: Option<std::sync::Arc<crate::channel::Channels>>,
    /// A point in every building part of a station at ground level 
    /// (crate::station_surface): no shop signs on them. Never stored in tiles.
    pub bare: Vec<[f32; 2]>,
}

/// An exit whose stair climbs: entrance `i` of `MapData::entrances`, the way its flights run up
/// (`yaw`, local z as for an entrance), and the floor it climbs to.
#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub struct UpExit {
    pub i: usize,
    pub yaw: f32,
    pub y: f32,
    /// The side (+1 / -1 along local x) a switchback's later flights step over to.
    pub turn: f32,
}

impl MapData {
    /// Which of the points (x, z pairs) lie under a building.
    pub fn roofed(&self, xz: &[f32]) -> Vec<u8> {
        let cell = |v: f32| (v / 16.0).floor() as i32;
        let mut at: crate::geom::FastMap<(i32, i32), Vec<u32>> = crate::geom::FastMap::default();
        for (k, q) in xz.chunks_exact(2).enumerate() {
            at.entry((cell(q[0]), cell(q[1]))).or_default().push(k as u32);
        }
        let mut out = vec![0; xz.len() / 2];
        for b in &self.buildings {
            let (mut lo, mut hi) = ([f32::MAX; 2], [f32::MIN; 2]);
            for p in &b.pts {
                for j in 0..2 {
                    lo[j] = lo[j].min(p[j]);
                    hi[j] = hi[j].max(p[j]);
                }
            }
            for i in cell(lo[0])..=cell(hi[0]) {
                for j in cell(lo[1])..=cell(hi[1]) {
                    for &k in at.get(&(i, j)).into_iter().flatten() {
                        let k = k as usize;
                        if out[k] == 0 && crate::geom::point_in_polygon([xz[k * 2], xz[k * 2 + 1]], &b.pts) {
                            out[k] = 1;
                        }
                    }
                }
            }
        }
        out
    }

    /// Height of road `i` over the ground near `p` (0 at grade or before the solve).
    pub fn road_lift(&self, i: usize, p: [f32; 2]) -> f32 {
        self.levels.as_ref().map_or(0.0, |l| l.height_on(i, p))
    }

    /// Height of the bridge across the Han over `p` (0: none; crate::riverdeck).
    pub fn river_deck(&self, p: [f32; 2]) -> f32 {
        self.levels.as_ref().and_then(|l| l.deck_at(p)).unwrap_or(0.0)
    }

    /// The profile (points, heights) of road `i` when it leaves the ground.
    pub fn road_profile(&self, i: usize) -> Option<(&[[f32; 2]], &[f32])> {
        self.levels.as_ref().and_then(|l| l.profile(i))
    }

    pub fn name(&self, i: u16) -> &str {
        self.names.get(i as usize).map_or("", |s| s.as_str())
    }

    /// What `--patch-roads` stored for road `i` (all zero when nothing was).
    pub fn ext(&self, i: usize) -> RoadExt {
        self.road_ext.get(i).copied().unwrap_or_default()
    }

    /// Index of `s` in the string table, added if missing.
    pub fn intern(&mut self, s: &str) -> u16 {
        if s.is_empty() {
            return 0;
        }
        if let Some(i) = self.names.iter().position(|n| n == s) {
            return i as u16;
        }
        self.names.push(s.to_string());
        (self.names.len() - 1) as u16
    }

    /// Append another tile of the same region (same origin); its string indices are remapped.
    /// Stations shared by neighbouring tiles' subway data are kept once.
    pub fn merge(&mut self, o: MapData) {
        let map: Vec<u16> = o.names.iter().map(|n| self.intern(n)).collect();
        let re = |i: u16| map.get(i as usize).copied().unwrap_or(0);
        // Road attributes stay one per road when only some tiles carry them.
        if !self.road_ext.is_empty() || !o.road_ext.is_empty() {
            self.road_ext.resize(self.roads.len(), RoadExt::default());
            let mut oe = o.road_ext;
            oe.resize(o.roads.len(), RoadExt::default());
            self.road_ext.extend(oe);
        }
        self.tunnels.extend(o.tunnels.into_iter().map(|mut w| {
            w.name = re(w.name);
            w
        }));
        self.tracks.extend(o.tracks.into_iter().map(|mut w| {
            w.name = re(w.name);
            w
        }));
        self.xings.extend(o.xings);
        self.buildings.extend(o.buildings);
        self.passages.extend(o.passages);
        self.roads.extend(o.roads.into_iter().map(|mut r| {
            r.name = re(r.name);
            r
        }));
        self.entrances.extend(o.entrances);
        self.signs.extend(o.signs);
        self.trees.extend(o.trees);
        self.stops.extend(o.stops.into_iter().map(|mut s| {
            s.name = re(s.name);
            s
        }));
        self.nodes.extend(o.nodes);
        self.rails.extend(o.rails.into_iter().map(|mut r| {
            r.name = re(r.name);
            r
        }));
        for mut s in o.stations {
            s.name = re(s.name);
            if !self.stations.iter().any(|q| q.line == s.line && (q.x - s.x).abs() < 1.0 && (q.z - s.z).abs() < 1.0) {
                self.stations.push(s);
            }
        }
    }
}

/// Building kinds (also used by the facade shader).
pub mod kind {
    pub const OTHER: u8 = 0;
    pub const RESIDENTIAL: u8 = 1;
    pub const COMMERCIAL: u8 = 2;
    pub const PUBLIC: u8 = 3;
    pub const TRANSPORT: u8 = 4;
    /// Apartment block (아파트, or 공동주택 of seven floors and more).
    pub const APARTMENT: u8 = 5;
    /// Office building (업무시설).
    pub const OFFICE: u8 = 6;
    /// Factory, warehouse, garage, depot.
    pub const INDUSTRIAL: u8 = 7;
    /// Somewhere people live.
    pub fn housing(k: u8) -> bool {
        k == RESIDENTIAL || k == APARTMENT
    }
}

/// Road classes.
pub mod road {
    pub const PRIMARY: u8 = 1;
    pub const SECONDARY: u8 = 2;
    pub const TERTIARY: u8 = 3;
    pub const RESIDENTIAL: u8 = 4;
    pub const SERVICE: u8 = 5;
    pub const PEDESTRIAN: u8 = 6;
    pub const FOOTWAY: u8 = 7;
    pub const LINK: u8 = 8;
    /// Median bus-only carriageway (highway=busway, 중앙버스전용차로).
    pub const BUS: u8 = 10;
}

#[derive(Debug)]
pub struct ParseError(pub &'static str);

struct Reader<'a> {
    b: &'a [u8],
    p: usize,
    /// Tile origin added to every stored point (v5; points are i16 x 5 cm around it).
    off: [f32; 2],
}

impl<'a> Reader<'a> {
    fn take(&mut self, n: usize) -> Result<&'a [u8], ParseError> {
        if self.p + n > self.b.len() {
            return Err(ParseError("unexpected end of data"));
        }
        let s = &self.b[self.p..self.p + n];
        self.p += n;
        Ok(s)
    }
    fn u8(&mut self) -> Result<u8, ParseError> {
        Ok(self.take(1)?[0])
    }
    fn u16(&mut self) -> Result<u16, ParseError> {
        let s = self.take(2)?;
        Ok(u16::from_le_bytes([s[0], s[1]]))
    }
    fn i16(&mut self) -> Result<i16, ParseError> {
        let s = self.take(2)?;
        Ok(i16::from_le_bytes([s[0], s[1]]))
    }
    fn u32(&mut self) -> Result<u32, ParseError> {
        let s = self.take(4)?;
        Ok(u32::from_le_bytes([s[0], s[1], s[2], s[3]]))
    }
    fn f64(&mut self) -> Result<f64, ParseError> {
        let s = self.take(8)?;
        let mut a = [0u8; 8];
        a.copy_from_slice(s);
        Ok(f64::from_le_bytes(a))
    }
    fn pt(&mut self) -> Result<[f32; 2], ParseError> {
        let x = self.i16()? as f32 * Q + self.off[0];
        let z = self.i16()? as f32 * Q + self.off[1];
        Ok([x, z])
    }
}

fn yaw_from_u16(v: u16) -> f32 {
    v as f32 / 65535.0 * std::f32::consts::TAU
}

fn yaw_to_u16(y: f32) -> u16 {
    let t = y.rem_euclid(std::f32::consts::TAU) / std::f32::consts::TAU;
    (t * 65535.0).round() as u16
}

/// One map file, or a tiled region (KTAM container) merged into one map.
pub fn parse(bytes: &[u8]) -> Result<MapData, ParseError> {
    if bytes.len() >= 8 && &bytes[0..4] == MULTI {
        let n = u32::from_le_bytes(bytes[4..8].try_into().unwrap()) as usize;
        let mut p = 8 + 4 * n;
        let mut out: Option<MapData> = None;
        let mut room = [0usize; 14];
        {
            // (how many of each there are in all, from the tiles' own headers: the lists are made at
            // that size, where doubling them left a third of their room empty)
            let mut q = p;
            for i in 0..n {
                let at = |k: usize| bytes.get(k..k + 4).map_or(0, |b| u32::from_le_bytes(b.try_into().unwrap()) as usize);
                let ver = bytes.get(q + 4..q + 6).map_or(0, |b| u16::from_le_bytes([b[0], b[1]]));
                for (k, r) in room.iter_mut().enumerate().take(if ver >= 6 { 14 } else if ver == 5 { 10 } else { 0 }) {
                    *r += at(q + 32 + 4 * k);
                }
                q += at(8 + 4 * i);
            }
        }
        for i in 0..n {
            let a = 8 + 4 * i;
            let len = u32::from_le_bytes(bytes.get(a..a + 4).ok_or(ParseError("truncated tile table"))?.try_into().unwrap()) as usize;
            let t = parse_one(bytes.get(p..p + len).ok_or(ParseError("truncated tile"))?)?;
            p += len;
            match &mut out {
                None => {
                    let mut t = t;
                    let more = |k: usize, have: usize| room[k].saturating_sub(have);
                    t.buildings.reserve_exact(more(0, t.buildings.len()));
                    t.roads.reserve_exact(more(1, t.roads.len()));
                    t.signs.reserve_exact(more(3, t.signs.len()));
                    t.trees.reserve_exact(more(4, t.trees.len()));
                    t.road_ext.reserve_exact(more(1, t.road_ext.len()));
                    t.tunnels.reserve_exact(more(11, t.tunnels.len()));
                    out = Some(t);
                }
                Some(m) => m.merge(t),
            }
        }
        return out.ok_or(ParseError("empty region"));
    }
    parse_one(bytes)
}

fn parse_one(bytes: &[u8]) -> Result<MapData, ParseError> {
    let mut r = Reader { b: bytes, p: 0, off: [0.0, 0.0] };
    if r.take(4)? != MAGIC {
        return Err(ParseError("bad magic"));
    }
    let ver = r.u16()?;
    if !(2..=VERSION).contains(&ver) {
        return Err(ParseError("unsupported version"));
    }
    let _reserved = r.u16()?;
    let origin_lat = r.f64()?;
    let origin_lon = r.f64()?;
    if ver >= 5 {
        let ox = f32::from_le_bytes(r.take(4)?.try_into().unwrap());
        let oz = f32::from_le_bytes(r.take(4)?.try_into().unwrap());
        r.off = [ox, oz];
    }
    let nb = r.u32()? as usize;
    let nr = r.u32()? as usize;
    let ne = r.u32()? as usize;
    let ns = r.u32()? as usize;
    let (nt, nst, nn, nnames) = if ver >= 3 {
        (r.u32()? as usize, r.u32()? as usize, r.u32()? as usize, r.u32()? as usize)
    } else {
        (0, 0, 0, 0)
    };
    let (nrail, nstat) = if ver >= 4 { (r.u32()? as usize, r.u32()? as usize) } else { (0, 0) };
    let (next, ntun, ntrack, nxing) = if ver >= 6 { (r.u32()? as usize, r.u32()? as usize, r.u32()? as usize, r.u32()? as usize) } else { (0, 0, 0, 0) };

    let mut buildings = Vec::with_capacity(nb);
    let mut passages = Vec::new();
    for _ in 0..nb {
        let n = r.u16()? as usize;
        let height = r.u16()? as f32 * 0.1;
        let levels = r.u8()?;
        let kraw = r.u8()?;
        let seed = r.u16()?;
        let mask = r.take(n.div_ceil(8))?;
        let street = (0..n).map(|i| mask[i / 8] & (1 << (i % 8)) != 0).collect();
        let clear = if kraw & 0x80 != 0 { Some(r.u8()? as f32 * 0.1) } else { None };
        let mut pts = Vec::with_capacity(n);
        for _ in 0..n {
            pts.push(r.pt()?);
        }
        let b = Building { pts, height, levels, kind: kraw & 0x07, seed, shop: kraw & 0x40 != 0, street, grounds: (kraw >> 3) & 0x07, real: 0, row: 0 };
        match clear {
            Some(clear) => passages.push(Passage { b, clear }),
            None => buildings.push(b),
        }
    }
    let mut roads = Vec::with_capacity(nr);
    for _ in 0..nr {
        let n = r.u16()? as usize;
        let kind = r.u8()?;
        let width = r.u8()? as f32 * 0.25;
        let name = if ver >= 3 { r.u16()? } else { 0 };
        let mut pts = Vec::with_capacity(n);
        for _ in 0..n {
            pts.push(r.pt()?);
        }
        roads.push(Road { pts, kind, width, name });
    }
    let mut entrances = Vec::with_capacity(ne);
    for _ in 0..ne {
        let p = r.pt()?;
        let yaw = yaw_from_u16(r.u16()?);
        let exit_no = r.u8()?;
        let _pad = r.u8()?;
        entrances.push(Entrance { x: p[0], z: p[1], yaw, exit_no });
    }
    let mut signs = Vec::with_capacity(ns);
    for _ in 0..ns {
        let p = r.pt()?;
        let y = r.u16()? as f32 * 0.01;
        let yaw = yaw_from_u16(r.u16()?);
        let w = r.u16()? as f32 * 0.01;
        let h = r.u16()? as f32 * 0.01;
        let label = r.u16()?;
        let flags = r.u8()?;
        let _pad = r.u8()?;
        signs.push(Sign { x: p[0], y, z: p[1], yaw, w, h, label, vertical: flags & 1 != 0, mount: (flags >> 1) & 7 });
    }
    let mut trees = Vec::with_capacity(nt);
    for _ in 0..nt {
        let p = r.pt()?;
        let species = r.u8()?;
        let size = r.u8()?;
        trees.push(Tree { x: p[0], z: p[1], species, size });
    }
    let mut stops = Vec::with_capacity(nst);
    for _ in 0..nst {
        let p = r.pt()?;
        let yaw = yaw_from_u16(r.u16()?);
        let kind = r.u8()?;
        let _pad = r.u8()?;
        let name = r.u16()?;
        stops.push(Stop { x: p[0], z: p[1], yaw, kind, name });
    }
    let mut nodes = Vec::with_capacity(nn);
    for _ in 0..nn {
        let p = r.pt()?;
        let kind = r.u8()?;
        nodes.push(Node { x: p[0], z: p[1], kind });
    }
    let mut names = Vec::with_capacity(nnames.max(1));
    for _ in 0..nnames {
        let len = r.u8()? as usize;
        let b = r.take(len)?;
        names.push(String::from_utf8_lossy(b).into_owned());
    }
    if names.is_empty() {
        names.push(String::new());
    }
    let mut rails = Vec::with_capacity(nrail);
    for _ in 0..nrail {
        let n = r.u16()? as usize;
        let kind = r.u8()?;
        let _pad = r.u8()?;
        let name = r.u16()?;
        let mut pts = Vec::with_capacity(n);
        for _ in 0..n {
            pts.push(r.pt()?);
        }
        rails.push(Road { pts, kind, width: 0.0, name });
    }
    let mut stations = Vec::with_capacity(nstat);
    for _ in 0..nstat {
        let p = r.pt()?;
        let yaw = yaw_from_u16(r.u16()?);
        let line = r.u8()?;
        let _pad = r.u8()?;
        let name = r.u16()?;
        stations.push(Station { x: p[0], z: p[1], yaw, line, name });
    }
    let mut road_ext = Vec::with_capacity(next);
    for _ in 0..next {
        let s = r.take(4)?;
        road_ext.push(RoadExt { flags: s[0], layer: s[1] as i8, lanes: s[2], edge: s[3] });
    }
    let ways = |n: usize, r: &mut Reader| -> Result<Vec<Way>, ParseError> {
        let mut out = Vec::with_capacity(n);
        for _ in 0..n {
            let np = r.u16()? as usize;
            let s = r.take(6)?;
            let (kind, cnt, width, layer, flags) = (s[0], s[1], s[2] as f32 * 0.25, s[3] as i8, s[4]);
            let name = r.u16()?;
            let mut pts = Vec::with_capacity(np);
            for _ in 0..np {
                pts.push(r.pt()?);
            }
            out.push(Way { pts, kind, n: cnt, width, layer, flags, name });
        }
        Ok(out)
    };
    let tunnels = ways(ntun, &mut r)?;
    let tracks = ways(ntrack, &mut r)?;
    let mut xings = Vec::with_capacity(nxing);
    for _ in 0..nxing {
        let p = r.pt()?;
        let kind = r.u8()?;
        let _pad = r.u8()?;
        xings.push(Xing { x: p[0], z: p[1], kind });
    }
    if !road_ext.is_empty() {
        road_ext.resize(roads.len(), RoadExt::default());
    }
    Ok(MapData { origin_lat, origin_lon, buildings, passages, roads, entrances, signs, names, trees, stops, nodes, rails, stations, road_ext, tunnels, tracks, xings, levels: None, land: None, plans: None, exit_labels: Vec::new(), up_exits: Vec::new(), islands: Vec::new(), grounds: Vec::new(), streams: None, bare: Vec::new() })
}

fn q(v: f32) -> i16 {
    (v / Q).round().clamp(i16::MIN as f32, i16::MAX as f32) as i16
}

pub fn write(m: &MapData) -> Vec<u8> {
    write_tile(m, [0.0, 0.0])
}

/// A tiled region in one buffer (see MULTI).
pub fn write_multi(tiles: &[Vec<u8>]) -> Vec<u8> {
    let mut o = Vec::new();
    o.extend_from_slice(MULTI);
    o.extend_from_slice(&(tiles.len() as u32).to_le_bytes());
    for t in tiles {
        o.extend_from_slice(&(t.len() as u32).to_le_bytes());
    }
    for t in tiles {
        o.extend_from_slice(t);
    }
    o
}

/// One tile: points stored around `off` (world metres from the region origin).
pub fn write_tile(m: &MapData, off: [f32; 2]) -> Vec<u8> {
    let mut o = Vec::new();
    // Version 6 only when there is something of it to store (older tiles stay byte for byte).
    let v6 = !m.road_ext.is_empty() || !m.tunnels.is_empty() || !m.tracks.is_empty() || !m.xings.is_empty();
    let n_ext = if m.road_ext.is_empty() { 0 } else { m.roads.len() };
    o.extend_from_slice(MAGIC);
    o.extend_from_slice(&(if v6 { VERSION } else { VERSION_PLAIN }).to_le_bytes());
    o.extend_from_slice(&0u16.to_le_bytes());
    o.extend_from_slice(&m.origin_lat.to_le_bytes());
    o.extend_from_slice(&m.origin_lon.to_le_bytes());
    o.extend_from_slice(&off[0].to_le_bytes());
    o.extend_from_slice(&off[1].to_le_bytes());
    let names: Vec<&str> = if m.names.is_empty() { vec![""] } else { m.names.iter().map(|s| s.as_str()).collect() };
    for n in [m.buildings.len() + m.passages.len(), m.roads.len(), m.entrances.len(), m.signs.len(), m.trees.len(), m.stops.len(), m.nodes.len(), names.len(), m.rails.len(), m.stations.len()] {
        o.extend_from_slice(&(n as u32).to_le_bytes());
    }
    if v6 {
        for n in [n_ext, m.tunnels.len(), m.tracks.len(), m.xings.len()] {
            o.extend_from_slice(&(n as u32).to_le_bytes());
        }
    }
    let pt = |o: &mut Vec<u8>, p: &[f32; 2]| {
        o.extend_from_slice(&q(p[0] - off[0]).to_le_bytes());
        o.extend_from_slice(&q(p[1] - off[1]).to_le_bytes());
    };
    for (b, clear) in m.buildings.iter().map(|b| (b, None)).chain(m.passages.iter().map(|p| (&p.b, Some(p.clear)))) {
        o.extend_from_slice(&(b.pts.len() as u16).to_le_bytes());
        o.extend_from_slice(&((b.height * 10.0).round() as u16).to_le_bytes());
        o.push(b.levels);
        o.push((b.kind & 0x07) | ((b.grounds & 0x07) << 3) | if b.shop { 0x40 } else { 0 } | if clear.is_some() { 0x80 } else { 0 });
        o.extend_from_slice(&b.seed.to_le_bytes());
        let mut mask = vec![0u8; b.pts.len().div_ceil(8)];
        for (i, &f) in b.street.iter().enumerate().take(b.pts.len()) {
            if f {
                mask[i / 8] |= 1 << (i % 8);
            }
        }
        o.extend_from_slice(&mask);
        if let Some(c) = clear {
            o.push((c * 10.0).round().clamp(0.0, 255.0) as u8);
        }
        for p in &b.pts {
            pt(&mut o, p);
        }
    }
    for r in &m.roads {
        o.extend_from_slice(&(r.pts.len() as u16).to_le_bytes());
        o.push(r.kind);
        o.push((r.width / 0.25).round().clamp(1.0, 255.0) as u8);
        o.extend_from_slice(&r.name.to_le_bytes());
        for p in &r.pts {
            pt(&mut o, p);
        }
    }
    for e in &m.entrances {
        pt(&mut o, &[e.x, e.z]);
        o.extend_from_slice(&yaw_to_u16(e.yaw).to_le_bytes());
        o.push(e.exit_no);
        o.push(0);
    }
    for s in &m.signs {
        pt(&mut o, &[s.x, s.z]);
        o.extend_from_slice(&((s.y * 100.0).round() as u16).to_le_bytes());
        o.extend_from_slice(&yaw_to_u16(s.yaw).to_le_bytes());
        o.extend_from_slice(&((s.w * 100.0).round() as u16).to_le_bytes());
        o.extend_from_slice(&((s.h * 100.0).round() as u16).to_le_bytes());
        o.extend_from_slice(&s.label.to_le_bytes());
        o.push(s.vertical as u8 | (s.mount & 7) << 1);
        o.push(0);
    }
    for t in &m.trees {
        pt(&mut o, &[t.x, t.z]);
        o.push(t.species);
        o.push(t.size);
    }
    for s in &m.stops {
        pt(&mut o, &[s.x, s.z]);
        o.extend_from_slice(&yaw_to_u16(s.yaw).to_le_bytes());
        o.push(s.kind);
        o.push(0);
        o.extend_from_slice(&s.name.to_le_bytes());
    }
    for n in &m.nodes {
        pt(&mut o, &[n.x, n.z]);
        o.push(n.kind);
    }
    for s in &names {
        // Truncate on a char boundary to fit the u8 length.
        let mut end = s.len().min(255);
        while !s.is_char_boundary(end) {
            end -= 1;
        }
        o.push(end as u8);
        o.extend_from_slice(&s.as_bytes()[..end]);
    }
    for r in &m.rails {
        o.extend_from_slice(&(r.pts.len() as u16).to_le_bytes());
        o.push(r.kind);
        o.push(0);
        o.extend_from_slice(&r.name.to_le_bytes());
        for p in &r.pts {
            pt(&mut o, p);
        }
    }
    for s in &m.stations {
        pt(&mut o, &[s.x, s.z]);
        o.extend_from_slice(&yaw_to_u16(s.yaw).to_le_bytes());
        o.push(s.line);
        o.push(0);
        o.extend_from_slice(&s.name.to_le_bytes());
    }
    if v6 {
        for i in 0..n_ext {
            let e = m.ext(i);
            o.extend_from_slice(&[e.flags, e.layer as u8, e.lanes, e.edge]);
        }
        for w in m.tunnels.iter().chain(&m.tracks) {
            o.extend_from_slice(&(w.pts.len() as u16).to_le_bytes());
            o.extend_from_slice(&[w.kind, w.n, (w.width / 0.25).round().clamp(0.0, 255.0) as u8, w.layer as u8, w.flags, 0]);
            o.extend_from_slice(&w.name.to_le_bytes());
            for p in &w.pts {
                pt(&mut o, p);
            }
        }
        for x in &m.xings {
            pt(&mut o, &[x.x, x.z]);
            o.push(x.kind);
            o.push(0);
        }
    }
    o
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn roundtrip() {
        let m = MapData {
            origin_lat: 37.5,
            origin_lon: 126.9,
            buildings: vec![Building {
                pts: vec![[0.0, 0.0], [10.0, 0.0], [10.0, 10.0]],
                height: 12.3,
                levels: 4,
                kind: 2,
                seed: 77,
                shop: true,
                street: vec![true, false, true],
                grounds: grounds::CAMPUS,
                real: 0,
                row: 0,
            }],
            roads: vec![Road { pts: vec![[0.0, 0.0], [5.0, 5.0]], kind: 1, width: 20.0, name: 1 }],
            entrances: vec![Entrance { x: 1.0, z: 2.0, yaw: 1.0, exit_no: 9 }],
            signs: vec![Sign { x: 1.0, y: 3.5, z: 2.0, yaw: 0.5, w: 3.0, h: 0.9, label: 3, vertical: true, mount: 4 }],
            names: vec![String::new(), "양화로".into(), "홍대입구역".into()],
            trees: vec![Tree { x: 3.0, z: -4.0, species: species::PLANE, size: 200 }],
            stops: vec![Stop { x: 7.0, z: 1.0, yaw: 2.0, kind: stop::MEDIAN_SMART, name: 2 }],
            nodes: vec![Node { x: -2.0, z: 9.0, kind: node::SIGNALS }],
            rails: vec![Road { pts: vec![[-50.0, 0.0], [50.0, 1.0]], kind: 2, width: 0.0, name: 1 }],
            stations: vec![Station { x: 3.0, z: 0.5, yaw: 1.55, line: 2, name: 2 }],
            ..Default::default()
        };
        // No patch-roads tables: still version 5.
        assert_eq!(u16::from_le_bytes([write(&m)[4], write(&m)[5]]), VERSION_PLAIN);
        let mut m6 = m.clone();
        m6.road_ext = vec![RoadExt { flags: ext::KNOWN | ext::WALK_R | ext::BRIDGE, layer: -1, lanes: 6, edge: edge::BARRIER | edge::NOISE << 4 }];
        m6.tunnels = vec![Way { pts: vec![[0.0, 0.0], [9.0, 1.0]], kind: road::PRIMARY, n: 4, width: 14.5, layer: -2, flags: 0, name: 1 }];
        m6.tracks = vec![Way { pts: vec![[1.0, 1.0], [2.0, 30.0]], kind: track::MAIN, n: 2, width: 9.0, layer: 1, flags: track::BRIDGE, name: 0 }];
        m6.passages = vec![Passage { b: Building { pts: vec![[1.0, 0.0], [4.0, 0.0], [4.0, 9.0], [1.0, 9.0]], height: 12.0, levels: 3, seed: 9, street: vec![true, false, true, false], ..Default::default() }, clear: 3.8 }];
        m6.xings = vec![Xing { x: 4.0, z: 5.0, kind: xing::HALF }];
        let b6 = write(&m6);
        let p6 = parse(&b6).unwrap();
        assert_eq!(write(&p6), b6);
        assert_eq!(p6.road_ext, m6.road_ext);
        assert!(p6.buildings.len() == 1 && p6.passages.len() == 1 && (p6.passages[0].clear - 3.8).abs() < 1e-4 && p6.passages[0].b.street == [true, false, true, false]);
        assert_eq!(p6.ext(0).edge_of(1.0), edge::BARRIER);
        assert_eq!(p6.ext(0).edge_of(-1.0), edge::NOISE);
        assert!(p6.ext(0).walk(-1.0) && !p6.ext(0).walk(1.0));
        assert_eq!(p6.tunnels[0].layer, -2);
        assert!((p6.tunnels[0].width - 14.5).abs() < 0.01);
        assert_eq!(p6.tracks[0].n, 2);
        assert_eq!(p6.xings[0].kind, xing::HALF);
        // A merge with a tile without them keeps one attribute per road.
        let mut mm6 = p6.clone();
        mm6.merge(parse(&write(&m)).unwrap());
        assert_eq!(mm6.road_ext.len(), mm6.roads.len());
        let b = write(&m);
        let p = parse(&b).unwrap();
        // The same map as two tiles far apart from the origin (offsets keep the 5 cm grid).
        let mut far = m.clone();
        for b in &mut far.buildings {
            for q in &mut b.pts {
                q[0] += 3000.0;
            }
        }
        for r in &mut far.roads {
            for q in &mut r.pts {
                q[0] += 3000.0;
            }
        }
        far.entrances.clear();
        far.signs.clear();
        far.trees.clear();
        far.stops.clear();
        far.nodes.clear();
        far.rails.clear();
        far.stations.clear();
        let t2 = write_tile(&far, [3000.0, 0.0]);
        // the first tile twice: its station is kept once
        let mm = parse(&write_multi(&[b.clone(), t2, b.clone()])).unwrap();
        assert_eq!(mm.buildings.len(), 3);
        assert!((mm.buildings[1].pts[1][0] - 3010.0).abs() < 0.05);
        assert_eq!(mm.name(mm.roads[1].name), "양화로");
        assert_eq!(mm.stations.len(), 1);
        assert_eq!(p.buildings[0].pts.len(), 3);
        assert!((p.buildings[0].height - 12.3).abs() < 0.05);
        assert!(p.buildings[0].shop && p.buildings[0].kind == 2 && p.buildings[0].grounds == grounds::CAMPUS);
        assert_eq!(p.buildings[0].street, vec![true, false, true]);
        assert_eq!(p.entrances[0].exit_no, 9);
        assert!(p.signs[0].vertical);
        assert_eq!(p.signs[0].mount, 4);
        assert!((p.roads[0].width - 20.0).abs() < 0.01);
        assert_eq!(p.name(p.roads[0].name), "양화로");
        assert_eq!(p.trees[0].species, species::PLANE);
        assert_eq!(p.trees[0].size, 200);
        assert_eq!(p.stops[0].kind, stop::MEDIAN_SMART);
        assert_eq!(p.name(p.stops[0].name), "홍대입구역");
        assert_eq!(p.nodes[0].kind, node::SIGNALS);
        assert!((p.nodes[0].z - 9.0).abs() < 0.05);
        assert_eq!(p.rails[0].kind, 2);
        assert_eq!(p.rails[0].pts.len(), 2);
        assert_eq!(p.stations[0].line, 2);
        assert!((p.stations[0].yaw - 1.55).abs() < 1e-3);
    }
}
