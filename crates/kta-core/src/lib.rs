//! KTA game core: platform-independent world state, procedural meshes and
//! simulation. Compiled to WASM for the web client and tested natively.

pub mod campus;
pub mod channel;
pub mod cellgrid;
pub mod climb;
pub mod complex;
pub mod crossing;
pub mod data;
pub mod facade;
pub mod folk;
pub mod geom;
pub mod guide;
pub mod kerb;
pub mod marks;
pub mod massing;
pub mod mesh;
pub mod overroad;
pub mod passage;
pub mod realuse;
pub mod roadclear;
pub mod riverdeck;
pub mod roadlevel;
pub mod skywalk;
pub mod lanes;
pub mod level;
pub mod raillevel;
pub mod railway;
pub mod roadside;
pub mod setback;
pub mod props;
pub mod prof;
pub mod shopsense;
pub mod sim;
pub mod station_depth;
pub mod station_link_paths;
pub mod station_linkplan;
pub mod station_links;
pub mod station_plan;
pub mod station_route;
pub mod station_shape;
pub mod station_surface;
pub mod storey;
pub mod stream;
pub mod streets;
pub mod streetsigns;
pub mod streetwall;
pub mod subway;
pub mod terrain;
pub mod groundfloor;
pub mod hill;

use data::MapData;
use mesh::{MeshBuf, RoadBuf};
use props::Props;
use sim::{Crowd, Player, SegGrid};

/// Walking-surface cells farther than this from the player are dropped (they are rebuilt when
/// asked for again). Wider than the crowd and the traffic around the player.
pub const GROUND_KEEP: f32 = 900.0;
/// Pedestrians farther than this from the player do not make their ground cell be built (the
/// crowd is drawn and recycled well inside it).
pub const PED_BUILD_R: f32 = 400.0;

/// A player's floor lower than this (m over the pavement) is a storey under the street.
const BELOW: f32 = -1.5;

pub struct World {
    pub map: MapData,
    /// Buildings standing over a through road, taken off the ground (`overroad::lift`).
    pub lifted: Vec<overroad::Lifted>,
    /// The parts of its building beside each of `map.passages` (crate::passage), and the pad they
    /// all stand on once the land has its heights.
    pub passage_parts: Vec<Vec<u32>>,
    pub passage_pads: Vec<f32>,
    /// How far each stands over the pad its own street would give it (0 but on a hill).
    passage_drops: Vec<f32>,
    /// Building chunks (meshed on demand by `build_chunk`) and the zone of every building.
    pub chunk_plan: Vec<mesh::ChunkPlan>,
    pub zones: Vec<u8>,
    /// Facade type of every building (`facade::styles`).
    pub styles: Vec<u8>,
    /// The chunk mesh built last (the renderer copies it out straight away).
    pub chunk_buf: MeshBuf,
    /// The road cell built last (see road_cell): carriageways and pavements of one streaming cell.
    pub roads: RoadBuf,
    /// Which roads and buildings each streaming cell is built from.
    pub cells: stream::CellIndex,
    /// Walking-surface heights (raised pavements, kerb ramps), a streaming cell at a time.
    pub ground: stream::GroundCache,
    /// Ground height under each pedestrian (same order as the crowd).
    pub ped_y: Vec<f32>,
    pub grid: SegGrid,
    pub player: Player,
    pub crowd: Crowd,
    pub props: Props,
    /// The prop cell built last (the renderer asks for its instances, then for its mesh).
    pub prop_cell: Option<props::PropCell>,
    /// Ground contact-shadow strips of the cell built last (strip_cell): positions, alpha, indices.
    pub skirt: (Vec<f32>, Vec<u8>, Vec<u32>),
    /// Night light-spill strips in front of shop walls (cell built last).
    pub spill: (Vec<f32>, Vec<u8>, Vec<u32>),
    /// Subway station spaces under the street.
    pub under: subway::Underground,
    /// The player is below street level (walks the station's spaces and walls).
    pub underground: bool,
    /// Street stairs lead down only once the station is drawn (renderer opts in).
    pub under_enabled: bool,
    /// Moving vehicles this frame (set by the renderer's traffic): x, z, yaw, half width, half length.
    pub movers: Vec<f32>,
    /// The player is at the wheel: JS drives the position (place_player), the core only keeps
    /// the crowd, ground height and camera in step with it.
    pub driving: bool,
    /// What each of `props.obstacles` is (`contact::PARKED` ..), for `contact_at`.
    pub obs_tag: Vec<u8>,
    /// The player stands this high above the pavement (a roof, a car's roof, a kiosk: set by the
    /// client, see `climb`); his height follows it at once, the ground's kerbs eased as before.
    pub floor: f32,
    floor_was: f32,
    /// No walls: what the street's are to somebody on a floor below it (a hand-built basement brings its own, web play/climb.ts).
    nothing: SegGrid,
    /// Guardrails, concrete barriers and noise walls along expressways and raised roads.
    pub barriers: Vec<roadside::Barrier>,
    /// Walls, piers and deck collision of the roads off the ground (crate::roadlevel).
    pub levels: Levelled,
    /// Where the road tunnels lie open (render/overpass.ts draws them so).
    pub open_cuts: roadlevel::OpenCuts,
    /// The player walks a road off the ground (a ramp, a deck, a cutting).
    pub on_level: bool,
    /// Falling into a stream's channel: from what height, how fast; how far the last landing was.
    fall: (f32, f32),
    fell: f32,
    /// What the player drives set his height this frame (`carry_player`): the step leaves it.
    carried: bool,
    /// Low byte of every building's facade seed (crate::complex: an apartment block's carries its
    /// complex's era and paint).
    pub lows: Vec<u8>,
    /// Apartment complexes, once the client has handed them over (`set_complexes`).
    pub complexes: Vec<complex::Complex>,
    /// Buildings and roads round the complexes (for `complex_layout`).
    cx_index: Option<complex::Index>,
    /// Complexes whose layout's solid things are in the wall grid already.
    cx_solid: Vec<bool>,
    /// Ground classes of the site laid out last (`complex_layout`): x0, z0, cell, w, h, bytes.
    pub cx_grid: Option<complex::Grid>,
    /// The height field the screen lifts the world by (`set_terrain`; None: flat).
    pub terrain: Option<std::sync::Arc<terrain::Terrain>>,
    /// Every building's pad: how far the screen lifts it, one height for all of it (`terrain`).
    pub pads: Vec<f32>,
    /// The buildings by the mean of their corners (`pad_of`), 1 m cells.
    pad_ix: geom::FastMap<(i32, i32), Vec<u32>>,
    /// Buildings by the 32 m squares their outlines' boxes touch (`pad_at`).
    foot_ix: geom::FastMap<(i32, i32), Vec<u32>>,
    /// The small steps of a hillside pilot zone (crate::hill, `set_hill`).
    pub hill: Option<hill::Hill>,
    /// Terraces and steps of the landmarks (`add_decks`): corners, bounds, height (the land's scale).
    decks: Vec<([geom::P2; 4], [f32; 4], f32)>,
    /// Buildings a hand-built landmark stands in for (crate::campus, `set_campus`): not meshed,
    /// no facade kit or props; their walls still collide. Empty until then.
    pub hidden: Vec<bool>,
    /// Buildings something built by hand will stand in for (`clear_buildings`): the layers that hang
    /// things on facades do not see them; those that draw the walls themselves do (`whole`).
    cleared: std::collections::HashSet<u32>,
    pub whole: bool,
    /// The campuses are in (`set_campus` is called once).
    campus_set: bool,
    /// The use sites have restyled their buildings (`set_uses` is called once).
    uses_set: bool,
    /// Buildings a use site restyled (a church, a hall, a clinic: `set_uses`). Empty until then.
    pub used: Vec<bool>,
    /// Counts the calls that changed buildings' looks after loading (`set_uses`, `set_complexes`,
    /// `set_campus`): a layer that read `facade_cell` before reads it again when this moves.
    pub looks_rev: u32,
    /// What the sign layer may do on each building an overlay changes later (shopsense::site,
    /// `settle_signs`). Empty until then.
    pub sign_site: Vec<u8>,
    /// Colour guide-line decals by site (crate::guide::SITES), laid on the first request.
    guide: Vec<std::cell::OnceCell<Vec<f32>>>,
}

/// What a vehicle ran into (`World::contact_at`).
pub mod contact {
    pub const NONE: u8 = 0;
    pub const WALL: u8 = 1;
    /// A standing light box on the pavement.
    pub const SIGN: u8 = 2;
    pub const PARKED: u8 = 3;
    /// Street furniture from the prop generator (cabinets, bollards, stair parapets ..).
    pub const PROP: u8 = 4;
    /// Alley clutter of the quality tier (`set_kit_density`).
    pub const KIT: u8 = 5;
    /// Boxes the renderer added after loading (`add_obstacles`: river rails, piers, plazas ..).
    pub const ADDED: u8 = 6;
    /// A roadside guardrail, concrete barrier or noise wall (`roadside`).
    pub const BARRIER: u8 = 7;
}

/// Tags for the prop generator's obstacles: parked cars (and covered ones) or furniture; those
/// from `barrier_from` on are roadside barriers.
fn tag_obstacles(p: &Props, barrier_from: usize) -> Vec<u8> {
    let key = |x: f32, z: f32| ((x * 4.0).round() as i32, (z * 4.0).round() as i32);
    let parked: std::collections::HashSet<(i32, i32)> = p.parked.chunks(5).map(|c| key(c[0], c[1])).collect();
    p.obstacles
        .iter()
        .enumerate()
        .map(|(i, (q, h))| {
            if i >= barrier_from {
                return contact::BARRIER;
            }
            let c = [(q[0][0] + q[2][0]) * 0.5, (q[0][1] + q[2][1]) * 0.5];
            let (w, l) = (geom::dist2(q[0], q[1]).sqrt(), geom::dist2(q[1], q[2]).sqrt());
            let covered = (*h - 1.4).abs() < 0.01 && (w - 1.72).abs() < 0.05 && (l - 4.2).abs() < 0.05;
            if covered || parked.contains(&key(c[0], c[1])) {
                contact::PARKED
            } else {
                contact::PROP
            }
        })
        .collect()
}

/// A World built a stage at a time, so a page can draw (and answer input) between the stages:
/// the whole map takes seconds, too long for one task on a browser's main thread. `step` until it
/// returns true, then `finish`. Each stage does exactly what `World::new` did in that order.
pub struct WorldBoot {
    stage: u8,
    seed: u32,
    crowd_n: usize,
    map: MapData,
    lifted: Vec<overroad::Lifted>,
    chunk_plan: Vec<mesh::ChunkPlan>,
    zones: Vec<u8>,
    styles: Vec<u8>,
    lows: Vec<u8>,
    crowd: Option<Crowd>,
    props: Option<Props>,
    cells: Option<stream::CellIndex>,
    ground: stream::GroundCache,
    grid: Option<SegGrid>,
    under: Option<subway::Underground>,
    barriers: Vec<roadside::Barrier>,
    barrier_from: usize,
    levels: Levelled,
    open_cuts: roadlevel::OpenCuts,
}

/// The roads off the ground (crate::roadlevel) and what stands along and under them.
#[derive(Default)]
pub struct Levelled {
    pub walls: Vec<roadlevel::Wall>,
    pub piers: Vec<roadlevel::Pier>,
    /// Collision walls for whoever is up on a deck or down in a cutting, by height band.
    pub grids: geom::FastMap<i32, SegGrid>,
    /// A grid with no walls (bands without any); set once booted.
    pub empty: Option<SegGrid>,
    /// Junction degrees for the lane markings (crate::lanes).
    pub joints: lanes::Joints,
    /// Surface and elevated railways: rail levels, fences, piers (crate::railway).
    pub rail: Option<railway::Railway>,
}

impl Levelled {
    fn grid(&self, y: f32) -> &SegGrid {
        self.grids.get(&roadlevel::band(y + 0.5)).unwrap_or_else(|| self.empty.as_ref().expect("booted"))
    }
}

impl WorldBoot {
    /// How many stages `step` runs.
    pub const STAGES: u8 = 5;

    pub fn new(bytes: &[u8], seed: u32, crowd: usize) -> Result<WorldBoot, data::ParseError> {
        WorldBoot::new_with(bytes, seed, crowd, stream::BOOT_BYTES)
    }

    pub fn new_with(bytes: &[u8], seed: u32, crowd: usize, boot_bytes: usize) -> Result<WorldBoot, data::ParseError> {
        let s = prof::span("0 parse");
        let mut map = data::parse(bytes)?;
        subway::learn_exit_signs(&mut map);
        drop(s);
        let s = prof::span("0 lift+settle");
        subway::strip_above_buildings(&mut map);
        subway::densify_above_tracks(&mut map);
        for (i, e) in riverdeck::untagged(&map) {
            if let Some(x) = map.road_ext.get_mut(i) {
                *x = e;
            }
        }
        let lifted = overroad::lift(&mut map);
        streets::settle(&mut map);
        subway::settle_entrances(&mut map.entrances);
        subway::Underground::settle_against_halls(&mut map);
        complex::strip_shops(&mut map);
        drop(s);
        let ground = stream::GroundCache::default();
        ground.boot_bytes.set(boot_bytes);
        Ok(WorldBoot { stage: 0, seed, crowd_n: crowd, map, lifted, chunk_plan: Vec::new(), zones: Vec::new(), styles: Vec::new(), lows: Vec::new(), crowd: None, props: None, cells: None, ground, grid: None, under: None, barriers: Vec::new(), barrier_from: usize::MAX, levels: Levelled::default(), open_cuts: Default::default() })
    }

    /// The land's heights, before the stages run: the road decks are laid over them.
    pub fn set_land(&mut self, t: terrain::Terrain) {
        self.map.land = Some(std::sync::Arc::new(t));
    }

    /// The stations with a plan of their real shape (crate::station_shape), before the stages run.
    /// Returns what was wrong with those that could not be read.
    pub fn set_stations(&mut self, text: &str) -> Vec<String> {
        let (list, bad) = station_shape::read_good(text);
        self.lifted.extend(station_surface::settle(&mut self.map, &list));
        station_shape::set_plans(&mut self.map, list);
        bad
    }

    /// `set_stations` for the check programs (`station_shape::plans_for_check`).
    pub fn plans_for_check(&mut self, tiles_dir: &str) {
        station_shape::lay_for_check(&mut self.map, tiles_dir);
    }

    /// The buildings' real uses (crate::realuse, rows of x, z, class), before the stages run.
    /// Returns how many buildings got one.
    pub fn set_real_uses(&mut self, flat: &[f32]) -> usize {
        realuse::apply(&mut self.map, flat)
    }

    /// The grounds, squares and forecourts with no utility poles (a corner count, then x, z of
    /// each corner, one outline after the other), before the stages run.
    pub fn set_grounds(&mut self, flat: &[f32]) {
        self.map.grounds = realuse::outlines(flat);
    }

    /// The streams' channels (crate::channel), before the stages run and after `set_land`: what
    /// stands in them at street level leaves the map first. Returns footways cut, trees and
    /// buildings taken out.
    pub fn set_streams(&mut self, flat: &[f32]) -> [usize; 3] {
        let Some(c) = channel::Channels::new(flat, self.map.land.as_deref()) else { return [0; 3] };
        let n = c.clear_map(&mut self.map);
        self.map.streams = Some(std::sync::Arc::new(c));
        n
    }

    /// Stages done so far (0..=STAGES).
    pub fn stage(&self) -> u8 {
        self.stage
    }

    /// Runs the next stage; true once all are done.
    pub fn step(&mut self) -> bool {
        match self.stage {
            0 => {
                let s = prof::span("0 chunks+zones+styles");
                subway::hang_exit_signs(&mut self.map);
                massing::attach(&mut self.map);
                self.chunk_plan = mesh::plan_chunks(&self.map, 96.0);
                self.zones = mesh::zones(&self.map);
                self.styles = facade::styles(&self.map, &self.zones);
                drop(s);
                // (after the zones and styles, which go by the shops as they were counted)
                let s = prof::span("0 made-up shops");
                shopsense::tame(&mut self.map, &self.zones);
                drop(s);
                let _s = prof::span("0 lows");
                // Apartment blocks: era and paint from their shape and the square they stand in,
                // until the complexes come (`World::set_complexes`).
                self.lows = self
                    .map
                    .buildings
                    .iter()
                    .enumerate()
                    .map(|(bi, b)| {
                        if b.kind == data::kind::APARTMENT && b.pts.len() >= 3 {
                            let low = complex::boot_low(b);
                            self.styles[bi] = complex::apt_style(low >> 6);
                            low
                        } else {
                            realuse::low_for(b, self.zones[bi], self.styles[bi], (b.seed & 0xff) as u8, false)
                        }
                    })
                    .collect();
            }
            1 => {
                // Grade separation first: the carriageways, kerbs and barriers below follow it.
                let s = prof::span("1 levels");
                let lv = roadlevel::Levels::new(&self.map);
                drop(s);
                let s = prof::span("1 walls+piers+boxes");
                let walls = lv.walls(&self.map);
                let piers = lv.piers(&self.map);
                let cuts = lv.open_cuts(&self.map);
                let mut wall_boxes = lv.wall_boxes(&self.map, &walls, &cuts);
                wall_boxes.extend(lv.mouth_boxes(&self.map, &cuts));
                self.open_cuts = cuts;
                drop(s);
                // (the exits that open on a deck or in a cutting go through its wall; what the
                // street has over a cutting's wall stays)
                let walls = roadlevel::Levels::doors(walls, &self.map.road_doors());
                self.map.levels = Some(std::sync::Arc::new(lv));
                // (after them: nobody walks over a cutting)
                self.crowd = Some(Crowd::new(&self.map, self.crowd_n, self.seed));
                self.map.islands = lanes::islands(&self.map);
                let s = prof::span("1 props");
                let mut props = Props::new(&self.map);
                if let Some(c) = &self.map.streams {
                    props.obstacles.retain(|(q, _)| !c.at_landing(q[0], 1.6) && (!c.in_opening([(q[0][0] + q[2][0]) * 0.5, (q[0][1] + q[2][1]) * 0.5], -0.3) || c.deck_at(q[0], 0.0).is_some()));
                    let cars = std::mem::take(&mut props.parked);
                    props.parked = cars.chunks_exact(5).filter(|q| !c.in_opening([q[0], q[1]], -1.0) && !c.at_landing([q[0], q[1]], 3.0)).flatten().copied().collect();
                    props.kit_obstacles.retain(|(q, ..)| !c.at_landing(q[0], 1.6) && (!c.in_opening([(q[0][0] + q[2][0]) * 0.5, (q[0][1] + q[2][1]) * 0.5], -0.3) || c.deck_at(q[0], 0.0).is_some()));
                }
                drop(s);
                // Roadside barriers are solid like street furniture (tagged apart), and so are the
                // retaining walls of low ramps and cuttings and the piers under the decks.
                let s = prof::span("1 barriers");
                self.barriers = roadside::barriers(&self.map);
                self.barrier_from = props.obstacles.len();
                props.obstacles.extend(roadside::obstacle_quads(&self.barriers));
                props.obstacles.extend(wall_boxes);
                props.obstacles.extend(roadlevel::Levels::pier_boxes(&piers));
                drop(s);
                // The railway's fences, walls and viaduct piers keep everyone off the track bed.
                let s = prof::span("1 railway");
                let rail = railway::Railway::new(&self.map);
                props.obstacles.extend(rail.obstacles());
                drop(s);
                // The streams' walls, columns and parapets; the viaducts' piers go down to the bed.
                if let Some(mut c) = self.map.streams.take().and_then(|c| std::sync::Arc::try_unwrap(c).ok()) {
                    let mut p: Vec<(geom::P2, geom::P2, f32, f32)> = rail.pier_columns().into_iter().map(|(p, d)| (p, d, 0.9, 1.2)).collect();
                    for q in &piers {
                        let cols: &[f32] = if q.half > 7.0 { &[-0.5, 0.5] } else { &[0.0] };
                        p.extend(cols.iter().map(|k| ([q.p[0] + q.dir[1] * q.half * k, q.p[1] - q.dir[0] * q.half * k], q.dir, 0.9, 0.9)));
                    }
                    props.obstacles.extend(c.build_solids(&p, &self.map));
                    self.map.streams = Some(std::sync::Arc::new(c));
                }
                let s = prof::span("1 band grids+joints");
                self.levels = Levelled { grids: roadlevel::Levels::band_grids(&walls), walls, piers, empty: Some(SegGrid::from_segments(&[], &[], 8.0)), joints: lanes::joints(&self.map), rail: Some(rail) };
                drop(s);
                self.props = Some(props);
            }
            2 => {
                // The walking surface is built a streaming cell at a time when first asked for.
                // While the game sets up (props here, then the renderer's stations, signals,
                // facilities) the cells stay; release_boot() lets the cache follow the player.
                let s = prof::span("2 cell index");
                let cells = stream::CellIndex::new(&self.map);
                drop(s);
                let _s = prof::span("2 props finish");
                let props = self.props.as_mut().unwrap();
                let (map, ground) = (&self.map, &self.ground);
                let (cw, pl) = (props.crosswalks.clone(), props.platforms.clone());
                let h = |p: geom::P2| ground.height(p, |k| stream::road_cell(map, &cells, &cw, &pl, k, false).1);
                props.finish(map, &h);
                self.cells = Some(cells);
            }
            3 => {
                // (the stations first: an elevated station's exit stairs stand on the street)
                let under = subway::Underground::new(&self.map);
                if let Some(mut c) = self.map.streams.take().and_then(std::sync::Arc::into_inner) {
                    c.add_shafts(&under.spaces);
                    self.map.streams = Some(std::sync::Arc::new(c));
                }
                let props = self.props.as_mut().unwrap();
                props.obstacles.reserve_exact(under.street.len());
                props.obstacles.extend(under.street.iter().cloned());
                self.grid = Some(SegGrid::with_obstacles(&self.map, 12.0, &props.obstacles));
                self.under = Some(under);
            }
            4 => {}
            _ => {}
        }
        self.stage = (self.stage + 1).min(Self::STAGES);
        self.stage >= Self::STAGES
    }

    /// The World, once every stage has run.
    pub fn finish(self) -> World {
        assert!(self.stage >= Self::STAGES, "WorldBoot::finish before the last stage");
        let mut crowd = self.crowd.unwrap();
        {
            let _s = prof::span("5 crossings");
            let p = self.props.as_ref().unwrap();
            crowd.set_streets(crossing::Streets::new(&self.map, &p.crosswalks, &p.crosswalk_info));
            crowd.find_room(&self.map, self.grid.as_ref().unwrap());
        }
        let ped_y = vec![0.0; crowd.len()];
        let passage_parts = passage::parts(&self.map);
        let obs_tag = tag_obstacles(self.props.as_ref().unwrap(), self.barrier_from);
        World {
            obs_tag,
            barriers: self.barriers,
            levels: self.levels,
            open_cuts: self.open_cuts,
            on_level: false,
            carried: false,
            map: self.map,
            lifted: self.lifted,
            passage_parts,
            passage_pads: Vec::new(),
            passage_drops: Vec::new(),
            chunk_plan: self.chunk_plan,
            zones: self.zones,
            styles: self.styles,
            chunk_buf: MeshBuf::default(),
            roads: RoadBuf::default(),
            cells: self.cells.unwrap(),
            ground: self.ground,
            ped_y,
            grid: self.grid.unwrap(),
            player: Player::default(),
            crowd,
            props: self.props.unwrap(),
            prop_cell: None,
            skirt: Default::default(),
            spill: Default::default(),
            under: self.under.unwrap(),
            underground: false,
            under_enabled: false,
            movers: Vec::new(),
            driving: false,
            floor: 0.0,
            floor_was: 0.0,
            nothing: SegGrid::from_segments(&[], &[], 50.0),
            lows: self.lows,
            complexes: Vec::new(),
            cx_index: None,
            cx_solid: Vec::new(),
            cx_grid: None,
            terrain: None,
            pads: Vec::new(),
            pad_ix: Default::default(),
            foot_ix: Default::default(),
            hill: None,
            decks: Vec::new(),
            hidden: Vec::new(),
            cleared: Default::default(),
            whole: false,
            campus_set: false,
            uses_set: false,
            used: Vec::new(),
            looks_rev: 0,
            fall: (0.0, 0.0),
            fell: 0.0,
            sign_site: Vec::new(),
            guide: guide::SITES.iter().map(|_| std::cell::OnceCell::new()).collect(),
        }
    }
}

/// The mean of an outline's corners.
fn mean(pts: &[geom::P2]) -> geom::P2 {
    let n = pts.len().max(1) as f64;
    let s = pts.iter().fold([0.0f64; 2], |a, p| [a[0] + p[0] as f64, a[1] + p[1] as f64]);
    [(s[0] / n) as f32, (s[1] / n) as f32]
}

impl World {
    pub fn new(bytes: &[u8], seed: u32, crowd: usize) -> Result<World, data::ParseError> {
        World::new_with(bytes, seed, crowd, stream::BOOT_BYTES)
    }

    /// The World for the check programs in examples/, as the game builds it: on the land's heights
    /// with the stations' plans (`station_shape::plans_for_check`) and with the streams' channels
    /// (<region>.streams.json beside the tiles directory; `STREAMS=off` leaves them out, `REAL=off`
    /// the buildings' real uses, `LAND` as `Terrain::for_check`).
    pub fn for_check(bytes: &[u8], seed: u32, crowd: usize, tiles_dir: &str, region: &str) -> Result<World, data::ParseError> {
        let mut b = WorldBoot::new(bytes, seed, crowd)?;
        if let Some(t) = terrain::Terrain::for_check(tiles_dir, region) {
            b.set_land(t);
        }
        let lifted = station_shape::lay_for_check(&mut b.map, tiles_dir);
        b.lifted.extend(lifted);
        let f = std::path::Path::new(tiles_dir.trim_end_matches('/')).parent().unwrap_or(std::path::Path::new("")).join(format!("{region}.streams.json"));
        if std::env::var("REAL").as_deref() != Ok("off") {
            b.set_real_uses(&realuse::for_check(tiles_dir, region));
            b.set_grounds(&realuse::grounds_for_check(tiles_dir, region));
        }
        if std::env::var("STREAMS").as_deref() != Ok("off") {
            if let Ok(s) = std::fs::read_to_string(&f) {
                eprintln!("streams: {:?} taken out", b.set_streams(&channel::Channels::flat_from_json(&s)));
            }
        }
        while !b.step() {}
        Ok(b.finish())
    }

    /// `new` with the walking-surface cache held to `boot_bytes` while setting up.
    pub fn new_with(bytes: &[u8], seed: u32, crowd: usize, boot_bytes: usize) -> Result<World, data::ParseError> {
        let mut b = WorldBoot::new_with(bytes, seed, crowd, boot_bytes)?;
        while !b.step() {}
        Ok(b.finish())
    }

    /// `new` with the road decks laid over the land, as the game boots.
    pub fn new_on(bytes: &[u8], seed: u32, crowd: usize, land: Option<terrain::Terrain>) -> Result<World, data::ParseError> {
        let mut b = WorldBoot::new(bytes, seed, crowd)?;
        if let Some(t) = land {
            b.set_land(t);
        }
        while !b.step() {}
        Ok(b.finish())
    }

    /// Lane marking decals of streaming cell (cx, cz) (crate::lanes::cell), colour guide lines
    /// (crate::guide) after them.
    pub fn lane_marks_cell(&self, cx: i32, cz: i32) -> Vec<f32> {
        let mut v = lanes::cell(&self.map, &self.cells, &self.levels.joints, (&self.props.crosswalks, &self.props.stop_lines, &self.props.signal_points), (cx, cz));
        v.extend(guide::cell(&self.map, &self.cells, &self.levels.joints, &self.props.crosswalks, (cx, cz), &self.guide));
        v
    }

    /// What the signs at the signals say and where the direction boards stand (crate::streetsigns).
    pub fn street_signs(&self) -> streetsigns::Signs {
        let blocked = |p: geom::P2, r: f32| {
            let q = self.resolve_circle(p[0], p[1], r);
            if (q[0] - p[0]).hypot(q[1] - p[1]) > 0.02 {
                return true;
            }
            let k = ((p[0] / stream::CELL).floor() as i32, (p[1] / stream::CELL).floor() as i32);
            self.cells.roads.get(&k).is_some_and(|ids| {
                ids.iter().any(|&i| {
                    let w = &self.map.roads[i as usize];
                    lanes::marked(w.kind) && w.pts.windows(2).any(|s| geom::dist2(p, geom::closest_on_segment(p, s[0], s[1]).0) < (w.width * 0.5 + r).powi(2))
                })
            })
        };
        streetsigns::build(&self.map, &self.props.signal_heads, &self.props.signal_points, &blocked)
    }

    /// Surface of the road off the ground under `p` nearest height `y` (within `tol`), if any:
    /// a ramp, deck, cutting or tunnel (crate::roadlevel).
    /// The bed, a terrace or a stair of a stream counts too (crate::channel).
    pub fn level_y(&self, p: geom::P2, y: f32, tol: f32) -> Option<f32> {
        let a = self.map.levels.as_ref().and_then(|l| l.surface(p, y - 0.07, tol)).map(|s| s.0 + 0.07);
        let b = self.map.streams.as_ref().filter(|c| y < -0.5 || c.deck_at(p, 0.0).is_none()).and_then(|c| c.surface(p, y, tol, self.map.land.as_deref()));
        match (a, b) {
            // (a road going down through the level of a bed beside it stays the road)
            (Some(a), Some(b)) => Some(if (a - y).abs() <= (b - y).abs().max(0.35) { a } else { b }),
            (a, b) => a.or(b),
        }
    }

    /// The channel under `p` when `y` is down in it, or nothing is between them: its height.
    fn stream_bed(&self, p: geom::P2, y: f32) -> Option<f32> {
        let c = self.map.streams.as_ref()?;
        let b = c.bed(p, self.map.land.as_deref())?;
        (y < -0.8 || c.void(p)).then_some(b)
    }

    /// The walls for whoever is off the ground at `p`, height `y`.
    pub(crate) fn off_grid(&self, p: geom::P2, y: f32) -> &SegGrid {
        if let Some(c) = &self.map.streams {
            if y < 0.3 && c.at(p).is_some() {
                // (unless on a road in a cutting there)
                let road = self.map.levels.as_ref().is_some_and(|l| l.surface(p, y - 0.07, 0.5).is_some());
                if let (Some(g), false) = (&c.low, road) {
                    return g;
                }
            }
        }
        self.levels.grid(y)
    }

    /// Heights of the streams' channels at x, z pairs (NaN outside; `stairs`: along the walls too).
    pub fn stream_heights(&self, xz: &[f32], stairs: bool) -> Vec<f32> {
        let land = self.map.land.as_deref();
        xz.chunks_exact(2)
            .map(|p| self.map.streams.as_ref().and_then(|c| if stairs { c.bed([p[0], p[1]], land) } else { c.ground([p[0], p[1]], land) }).unwrap_or(f32::NAN))
            .collect()
    }

    /// How far the player fell into a channel since the last call (m, 0: no landing).
    pub fn take_fall(&mut self) -> f32 {
        std::mem::take(&mut self.fell)
    }

    /// A vehicle moving prev -> p at height `y` on a road off the ground (or driving onto one):
    /// [x, z, surface y, 1], held by the deck's parapets and the cutting's walls; [.., 0] when it is
    /// (or comes back) on the street, for the street collision to handle.
    pub fn vehicle_deck(&self, prev: geom::P2, p: geom::P2, y: f32, r: f32) -> [f32; 4] {
        let on = self.level_y(prev, y, 1.0).is_some_and(|s| s.abs() > 0.3 || y.abs() > 0.3);
        let entering = !on && y.abs() < 0.4 && self.level_y(p, y, 0.45).is_some_and(|s| s.abs() > 0.25);
        if !on && !entering {
            return [p[0], p[1], 0.0, 0.0];
        }
        let g = self.off_grid(prev, y);
        let d = [p[0] - prev[0], p[1] - prev[1]];
        let len = (d[0] * d[0] + d[1] * d[1]).sqrt();
        let n = if len < 12.0 { ((len / (r * 0.45)).ceil() as usize).clamp(1, 64) } else { 1 };
        let mut q = prev;
        for i in 1..=n {
            let t = [prev[0] + d[0] * i as f32 / n as f32, prev[1] + d[1] * i as f32 / n as f32];
            q = t;
            g.resolve(&mut q, r);
            if (q[0] - t[0]).abs() + (q[1] - t[1]).abs() > 1e-4 {
                break;
            }
        }
        match self.level_y(q, y, 1.0 + len * 0.1) {
            Some(s) => [q[0], q[1], s, 1.0],
            None if y.abs() < 0.8 => [q[0], q[1], 0.0, 0.0],
            None => [prev[0], prev[1], y, 1.0],
        }
    }

    /// Walking-surface height at p (0 on carriageways): the cell around p is built if needed.
    pub fn ground_height(&self, p: geom::P2) -> f32 {
        self.ground.height(p, |k| stream::road_cell(&self.map, &self.cells, &self.props.crosswalks, &self.props.platforms, k, false).1)
    }

    /// Prop cell (cx, cz) (placed now unless it was the last one asked for).
    fn prop_cell(&mut self, cx: i32, cz: i32) -> &props::PropCell {
        let k = (cx, cz);
        if self.prop_cell.as_ref().map_or(true, |c| c.key != k) {
            let pad = |b: u32, p: geom::P2| {
                let t = self.terrain.as_ref()?;
                let h = *self.pads.get(b as usize)?;
                Some((h, h - t.at(p[0], p[1])))
            };
            let mut c = self.props.cell(&self.map, k, &|p| self.map.levels.as_ref().and_then(|l| l.deck_at(p)).filter(|&h| h > 0.3).unwrap_or_else(|| self.ground_height(p)) + self.hill_top(p), &pad);
            if let Some(ch) = &self.map.streams {
                let out = |x: f32, z: f32| ch.at_landing([x, z], 1.6) || ch.in_opening([x, z], -0.3) && ch.deck_at([x, z], 0.0).is_none();
                c.insts.retain(|q| !out(q[1], q[3]));
                c.prims.retain(|q| !out(q.pos[0], q.pos[2]));
            }
            // (nothing stands over an underpass's open cutting)
            c.insts.retain(|q| !self.open_cuts.over([q[1], q[3]], -0.2));
            c.prims.retain(|q| !self.open_cuts.over([q.pos[0], q.pos[2]], -0.2));
            self.props.prim_count += c.prims.len();
            self.prop_cell = Some(c);
        }
        self.prop_cell.as_ref().unwrap()
    }

    /// Model and kit instances of prop cell (cx, cz), flattened (8 floats each).
    pub fn prop_cell_instances(&mut self, cx: i32, cz: i32) -> Vec<f32> {
        self.prop_cell(cx, cz).insts.iter().flatten().copied().collect()
    }

    /// Mesh the primitives of prop cell (cx, cz) into `props.scratch`; returns the index count.
    pub fn build_prop_cell(&mut self, cx: i32, cz: i32) -> usize {
        self.prop_cell(cx, cz);
        let c = self.prop_cell.take().unwrap();
        let n = self.props.build_mesh(&c.prims);
        self.prop_cell = Some(c);
        n
    }

    /// Walking-surface heights at many points (x, z pairs), asked in ground-cell order: while
    /// setting up, the cache holds a few cells, so heights asked all over the map in the caller's
    /// order would build cells again and again (plan 3.4.4 ③).
    pub fn ground_heights(&self, xz: &[f32]) -> Vec<f32> {
        let mut out = vec![0.0; xz.len() / 2];
        for i in self.ground_order(xz) {
            let i = i as usize;
            out[i] = self.ground_height([xz[i * 2], xz[i * 2 + 1]]);
        }
        out
    }

    /// The order to visit points (x, z pairs) in so that each walking-surface cell is built once:
    /// by ground cell, from whichever end the cache already holds (the sweep before ended there).
    pub fn ground_order(&self, xz: &[f32]) -> Vec<u32> {
        let key = |i: u32| stream::cell_of([xz[i as usize * 2], xz[i as usize * 2 + 1]]);
        let mut order: Vec<u32> = (0..(xz.len() / 2) as u32).collect();
        order.sort_by_key(|&i| key(i));
        if let (Some(&a), Some(&b)) = (order.first(), order.last()) {
            if self.ground.contains(key(b)) && !self.ground.contains(key(a)) {
                order.reverse();
            }
        }
        order
    }

    /// See `sim::SegGrid::fold`; `unfold` undoes it.
    pub fn fold(&mut self) -> bool {
        self.grid.fold(&self.map, &self.props.obstacles)
    }
    pub fn unfold(&mut self) {
        self.grid.unfold(&self.map, &self.props.obstacles);
    }

    /// See `sim::Crowd::keep`.
    pub fn keep_crowd(&mut self, n: usize) {
        self.crowd.keep(n);
        self.ped_y.truncate(n);
    }

    /// Setting up is over: walking-surface cells far from the player may be dropped now.
    pub fn release_boot(&mut self) {
        self.ground.boot.set(false);
        let p = [self.player.state[0], self.player.state[2]];
        self.ground.trim(p, GROUND_KEEP);
    }

    /// Mesh the carriageways and pavements of streaming cell (cx, cz) into `roads`; its walking
    /// surface goes into the height cache on the way.
    pub fn build_road_cell(&mut self, cx: i32, cz: i32) {
        let k = (cx, cz);
        let (rb, g) = stream::road_cell(&self.map, &self.cells, &self.props.crosswalks, &self.props.platforms, k, true);
        if !self.ground.contains(k) {
            self.ground.offer(k, g);
        }
        self.roads = rb;
    }

    /// Road surface marks of streaming cell (cx, cz) (see marks.rs).
    pub fn marks_cell(&self, cx: i32, cz: i32) -> Vec<f32> {
        marks::cell(&self.map, &self.cells, &self.props.crosswalks, (cx, cz))
    }

    /// Contact shadows (spill false) or night light spill (spill true) of cell (cx, cz) into
    /// `skirt` / `spill`.
    pub fn build_strip_cell(&mut self, cx: i32, cz: i32, spill: bool) {
        let s = stream::strip_cell(&self.map, &self.cells, (cx, cz), spill);
        if spill {
            self.spill = s;
        } else {
            self.skirt = s;
        }
    }

    /// The facade kit's view of the buildings of streaming cell (cx, cz) (render/kit/facade.ts):
    /// per building [index, corners, height, seed (zone in the top three bits, as the facade
    /// shader gets it), kind, roof style, levels, ground floor and storeys over it in mm
    /// (crate::storey), then the ground floor's plan (crate::groundfloor): 1 when it has one
    /// (2: under a use site's own canopy), the street walls (bits), the entrance's wall (-1 none)
    /// and bay, the garage or lobby], then per corner x, z and 1 where the wall from it is a shop
    /// front, 2 an apartment block's gable end, 3 a street wall with no shop front on
    /// a main road and 4 one on a back street (crate::streetwall; not for apartment blocks and
    /// buildings a use site restyled), 0 otherwise. Gabled houses list their corners from the
    /// first eave, the order their walls are meshed in (`mesh::build_chunk`), so the walls run
    /// along the facade's u the same.
    pub fn facade_cell(&self, cx: i32, cz: i32) -> Vec<f32> {
        self.facade_walls(cx, cz, None)
    }

    /// Before the first frame: the lists `set_complexes`, `set_uses` and `set_campus` get later.
    /// The signs of the buildings they change come off the map now, and `wall_roads` says what the
    /// sign layer may add there (crate::shopsense), so no wall changes its signs in view.
    pub fn settle_signs(&mut self, complexes: &[f32], uses: &[f32], campus: &[f32]) {
        self.sign_site = shopsense::sites(&mut self.map, complexes, uses, campus);
    }

    /// Every building over one of the points (x, z each).
    fn over_points(&self, pts: &[f32]) -> Vec<u32> {
        // (points by 500 m squares: a district's worth of them against every building of the map; the longest
        // outline, the national museum's, is 400 m from end to end)
        const REACH: f32 = 500.0;
        let sq = |p: geom::P2| ((p[0] / REACH).floor() as i32, (p[1] / REACH).floor() as i32);
        let mut near: std::collections::HashMap<(i32, i32), Vec<geom::P2>> = Default::default();
        for p in pts.chunks_exact(2) {
            let (a, b) = sq([p[0], p[1]]);
            for i in -1..=1 {
                for j in -1..=1 {
                    near.entry((a + i, b + j)).or_default().push([p[0], p[1]]);
                }
            }
        }
        let over = |b: &data::Building| b.pts.len() >= 3 && near.get(&sq(b.pts[0])).is_some_and(|l| l.iter().any(|&p| geom::dist2(p, b.pts[0]) < REACH * REACH && geom::point_in_polygon(p, &b.pts)));
        self.map.buildings.iter().enumerate().filter(|(_, b)| over(b)).map(|(i, _)| i as u32).collect()
    }

    /// The buildings at these points (x, z each) are built by hand by the client (render/heroes):
    /// the map hangs no signs on them and puts nothing on their roofs or round them. Called after
    /// `settle_signs`, before the signs are read.
    pub fn clear_buildings(&mut self, pts: &[f32]) {
        let ids = self.over_points(pts);
        self.sign_site.resize(self.map.buildings.len(), 0);
        for &bi in &ids {
            self.sign_site[bi as usize] = shopsense::site::BARE;
            self.props.bare.insert(bi);
        }
        self.cleared.extend(&ids);
        shopsense::clear(&mut self.map, &ids);
    }

    /// The buildings at these points are no longer drawn (their walls stay solid): what is built by
    /// hand stands there now. Returns the building chunks to mesh again.
    pub fn hide_buildings(&mut self, pts: &[f32]) -> Vec<u32> {
        self.set_hidden(pts, true)
    }

    /// What was built by hand at these points has been let go again (the player is far off): the
    /// map's own are drawn as before. Returns the building chunks to mesh again.
    pub fn show_buildings(&mut self, pts: &[f32]) -> Vec<u32> {
        self.set_hidden(pts, false)
    }

    fn set_hidden(&mut self, pts: &[f32], to: bool) -> Vec<u32> {
        let ids = self.over_points(pts);
        if ids.is_empty() {
            return Vec::new();
        }
        self.looks_rev += 1;
        self.hidden.resize(self.map.buildings.len(), false);
        for &bi in &ids {
            self.hidden[bi as usize] = to;
        }
        self.chunk_plan.iter().enumerate().filter(|(_, c)| c.ids.iter().any(|bi| ids.contains(bi))).map(|(i, _)| i as u32).collect()
    }

    /// The street each wall `facade_cell` lists faces, in the same order, one byte a wall:
    /// crate::streetwall::MAIN, MINOR, WALK, or 0 (not a street wall). Unlike facade_cell's flags this
    /// covers the shop fronts too (the sign fill sets a main road's shops thicker, docs (75)).
    /// Bits 3-4: the building's shopsense::site (`settle_signs`).
    pub fn wall_roads(&self, cx: i32, cz: i32) -> Vec<u8> {
        let mut r = Vec::new();
        self.facade_walls(cx, cz, Some(&mut r));
        r
    }

    fn facade_walls(&self, cx: i32, cz: i32, mut faces: Option<&mut Vec<u8>>) -> Vec<f32> {
        let mut o = Vec::new();
        let Some(ids) = self.cells.buildings.get(&(cx, cz)) else { return o };
        let no_roads = Vec::new();
        // (binned the first time a wall needs it: most cells' plain walls are few)
        let roads = std::cell::OnceCell::new();
        let roads = || roads.get_or_init(|| streetwall::Roads::new(&self.map, self.cells.roads.get(&(cx, cz)).unwrap_or(&no_roads)));
        for &bi in ids {
            let b = &self.map.buildings[bi as usize];
            let n = b.pts.len();
            if n < 3 || self.hidden.get(bi as usize).copied().unwrap_or(false) || (!self.whole && self.cleared.contains(&bi)) {
                continue;
            }
            let style = mesh::roof_style(b);
            let seed = facade::pack_low(self.lows[bi as usize], self.zones[bi as usize], self.styles[bi as usize]);
            let st = storey::storeys(b, self.zones[bi as usize], seed);
            let k = if style == mesh::roof::GABLE { mesh::eave(&b.pts) } else { 0 };
            let gf = groundfloor::plan(b, self.zones[bi as usize], seed, k, self.used.get(bi as usize).copied().unwrap_or(false));
            o.extend_from_slice(&[bi as f32, n as f32, b.height.max(3.0), seed as f32, b.kind as f32, style as f32, b.levels as f32, st[0] as f32, st[1] as f32]);
            o.extend_from_slice(&[if !gf.on { 0.0 } else if self.used.get(bi as usize).copied().unwrap_or(false) { 2.0 } else { 1.0 }, gf.street as f32, gf.wall as f32, gf.bay as f32, gf.garage as f32]);
            // an apartment block's gable ends: 2 (no windows, no balconies; the number goes there)
            let gab = if b.kind == data::kind::APARTMENT && !b.shop { complex::gable_walls(b) } else { Vec::new() };
            let plain = !b.shop && b.kind != data::kind::APARTMENT && !self.used.get(bi as usize).copied().unwrap_or(false);
            for i in 0..n {
                let j = (i + k) % n;
                let p = b.pts[j];
                let street = b.street.get(j).copied().unwrap_or(false);
                let gable = gab.get(j).copied().unwrap_or(false);
                let road = if street && (faces.is_some() || (plain && !gable)) { roads().faces(p, b.pts[(j + 1) % n]) } else { 0 };
                if let Some(f) = faces.as_deref_mut() {
                    f.push(road | self.sign_site.get(bi as usize).copied().unwrap_or(0) << 3);
                    continue;
                }
                let flag = if gable {
                    2
                } else if b.shop && street {
                    1
                } else if plain && street {
                    if road == streetwall::WALK { streetwall::MINOR } else { road }
                } else {
                    0
                };
                o.extend_from_slice(&[p[0], p[1], flag as f32]);
            }
        }
        o
    }

    /// What the buildings of cell (cx, cz) are made of (crate::massing), for those that are more
    /// than their outline: [building, crate::massing::Mass::flatten ...] each.
    pub fn masses(&self, cx: i32, cz: i32) -> Vec<f32> {
        let mut o = Vec::new();
        for &bi in self.cells.buildings.get(&(cx, cz)).map_or(&[][..], |v| &v[..]) {
            let i = bi as usize;
            let b = &self.map.buildings[i];
            if b.pts.len() < 3 || self.hidden.get(i).copied().unwrap_or(false) {
                continue;
            }
            let seed = facade::pack_low(self.lows[i], self.zones[i], self.styles[i]);
            let m = massing::plan(b, self.zones[i], seed, storey::storeys(b, self.zones[i], seed));
            if !m.is_empty() {
                o.push(bi as f32);
                m.flatten(&mut o);
            }
        }
        o
    }

    /// The alley clutter a quality tier draws (density rank below `density`, 0 for none) is
    /// solid: its footprints join the obstacles and the wall grid is rebuilt once.
    pub fn set_kit_density(&mut self, density: f32) {
        // (a second call replaces the clutter the first one added instead of doubling it)
        self.obs_tag.resize(self.props.obstacles.len(), contact::PROP);
        let mut obs = Vec::with_capacity(self.props.obstacles.len());
        let mut tag = Vec::with_capacity(self.props.obstacles.len());
        for (o, &t) in self.props.obstacles.iter().zip(&self.obs_tag) {
            if t != contact::KIT {
                obs.push(*o);
                tag.push(t);
            }
        }
        let kit = self.props.kit_density(density);
        if obs.len() == self.props.obstacles.len() {
            // No clutter in yet (the usual single call): the new boxes go in after the rest.
            // (Building the whole grid again took 0.15 s on the full map and, with the old grid
            // still held, grew the wasm memory by 43 MB for good.)
            self.grid.append_obstacles(&kit);
        } else {
            // (the old grid goes first, so the new one is built into the room it leaves)
            self.grid = SegGrid::from_segments(&[], &[], 12.0);
            let all: Vec<_> = obs.iter().chain(kit.iter()).copied().collect();
            self.grid = SegGrid::with_obstacles(&self.map, 12.0, &all);
        }
        tag.resize(obs.len() + kit.len(), contact::KIT);
        obs.extend(kit);
        self.props.obstacles = obs;
        self.obs_tag = tag;
    }

    /// What a circle at (x, z), radius r, cuts deepest into: [kind (`contact::*`), depth (m),
    /// normal x, normal z (from the thing towards the circle)]. Zeros when clear.
    pub fn contact_at(&self, x: f32, z: f32, r: f32) -> [f32; 4] {
        let Some((si, depth, n)) = self.grid.deepest([x, z], r) else { return [0.0; 4] };
        let g = &self.grid;
        let kind = if si < g.walls {
            contact::WALL
        } else if si < g.walls + g.signs {
            contact::SIGN
        } else {
            let oi = ((si - g.walls - g.signs) / 4) as usize;
            self.obs_tag.get(oi).copied().unwrap_or(contact::PROP)
        };
        [kind as f32, depth, n[0], n[1]]
    }

    /// Solid things the game adds after loading (facility fronts, gates, fences):
    /// x, z, yaw, half width, half depth, height per box. The wall grid is rebuilt once.
    pub fn add_obstacles(&mut self, b: &[f32]) {
        self.obs_tag.resize(self.props.obstacles.len(), contact::PROP);
        let first = self.props.obstacles.len();
        for c in b.chunks_exact(6) {
            let (sn, cs) = c[2].sin_cos();
            let (ax, az) = ([cs, -sn], [sn, cs]);
            let corner = |i: f32, j: f32| [c[0] + ax[0] * c[3] * i + az[0] * c[4] * j, c[1] + ax[1] * c[3] * i + az[1] * c[4] * j];
            self.props.obstacles.push(([corner(-1.0, -1.0), corner(1.0, -1.0), corner(1.0, 1.0), corner(-1.0, 1.0)], c[5]));
        }
        self.obs_tag.resize(self.props.obstacles.len(), contact::ADDED);
        // (added to the grid, not the grid built again: four calls a session, each 0.15 s on the
        // full map in the middle of play)
        self.grid.append_obstacles(&self.props.obstacles[first..]);
        self.crowd.keep_clear(&self.props.obstacles[first..]);
    }

    /// Mesh chunk `i` into `chunk_buf` (full detail, or the distant form).
    pub fn build_chunk(&mut self, i: usize, far: bool) {
        // (the buildings a landmark replaces left out)
        let own;
        let plan = match &self.chunk_plan[i] {
            p if !self.hidden.is_empty() && p.ids.iter().any(|&b| self.hidden[b as usize]) => {
                own = mesh::ChunkPlan { over: p.over.clone(), ids: p.ids.iter().copied().filter(|&b| !self.hidden[b as usize]).collect(), bounds: p.bounds };
                &own
            }
            p => p,
        };
        self.chunk_buf = mesh::build_chunk(&self.map, &self.zones, &self.styles, &self.lows, &self.used, plan, far);
        // The storeys over a street, in the look of the building they belong to.
        let own = self.chunk_buf.pos.len() / 3;
        let mut over = Vec::with_capacity(plan.over.len());
        for &pi in &plan.over {
            let part = self.passage_parts[pi as usize].first().map(|&b| b as usize);
            if part.is_some_and(|b| self.hidden.get(b).copied().unwrap_or(false)) {
                continue;
            }
            let seed = part.map_or(0, |b| facade::pack_low(self.lows[b], self.zones[b], self.styles[b]));
            over.push((self.chunk_buf.pos.len() / 3, pi));
            let st = part.map_or([3300, 3300], |b| storey::storeys(&self.map.buildings[b], self.zones[b], seed));
            self.chunk_buf.st = groundfloor::OFF.pack(st, groundfloor::NONE);
            let soffit = self.passage_soffit(pi as usize);
            passage::mesh(&mut self.chunk_buf, &self.map.passages[pi as usize], soffit, seed, far);
        }
        // Each building's vertices carry its pad (crate::terrain) when the land is not flat.
        if !self.pads.is_empty() {
            let c = &mut self.chunk_buf;
            let n = c.pos.len() / 3;
            c.pad = vec![0.0; n];
            let ids = &plan.ids;
            for (k, &bi) in ids.iter().enumerate() {
                let a = c.starts.get(k).copied().unwrap_or(n as u32) as usize;
                let b = c.starts.get(k + 1).copied().unwrap_or(own as u32) as usize;
                let pad = self.pads.get(bi as usize).copied().unwrap_or(0.0);
                c.pad[a.min(n)..b.min(n)].fill(pad);
            }
            for (k, &(a, pi)) in over.iter().enumerate() {
                let b = over.get(k + 1).map_or(n, |o| o.0);
                c.pad[a..b].fill(self.passage_pads.get(pi as usize).copied().unwrap_or(0.0));
            }
        }
    }

    /// The height of passage `i`'s soffit over its pad: `clear` over the street, however high over
    /// it the building stands (on a hill the storeys go on down, crate::passage::mesh).
    pub fn passage_soffit(&self, i: usize) -> f32 {
        self.map.passages[i].clear - self.passage_drops.get(i).copied().unwrap_or(0.0)
    }

    /// Take the height field (crate::terrain): every building's pad is worked out now, and the
    /// chunks meshed from here on carry it. The client meshes the chunks after this.
    pub fn set_terrain(&mut self, t: terrain::Terrain) {
        let streets = terrain::Streets::new(&self.map);
        self.pads = self.map.buildings.iter().map(|b| t.pad_on(&b.pts, &streets)).collect();
        // A building a street runs through is one building: its parts and the storeys over the
        // street stand on one pad, high enough that the soffit keeps its height over the street.
        // (Parts shared by two passages are settled by going round until nothing moves.)
        self.passage_pads = self.map.passages.iter().map(|p| t.highest(&p.b.pts) - passage::SINK).collect();
        let own = self.passage_pads.clone();
        for _ in 0..4 {
            for (i, parts) in self.passage_parts.iter().enumerate() {
                let top = parts.iter().map(|&b| self.pads[b as usize]).fold(self.passage_pads[i], f32::max);
                self.passage_pads[i] = top;
                for &b in parts {
                    self.pads[b as usize] = top;
                }
            }
        }
        self.passage_drops = self.passage_pads.iter().zip(own).map(|(p, o)| if p - o > 0.6 { p - o } else { 0.0 }).collect();
        if let Some(h) = &self.hill {
            for tr in &h.terraces {
                self.pads[tr.bld as usize] = tr.h;
            }
        }
        self.pad_ix.clear();
        for (i, b) in self.map.buildings.iter().enumerate() {
            let c = mean(&b.pts);
            self.pad_ix.entry((c[0].floor() as i32, c[1].floor() as i32)).or_default().push(i as u32);
        }
        self.foot_ix.clear();
        for (i, b) in self.map.buildings.iter().enumerate() {
            let (mut lo, mut hi) = ([f32::MAX; 2], [f32::MIN; 2]);
            for p in &b.pts {
                for k in 0..2 {
                    lo[k] = lo[k].min(p[k]);
                    hi[k] = hi[k].max(p[k]);
                }
            }
            if b.pts.len() < 3 {
                continue;
            }
            let c = |v: f32| (v / 32.0).floor() as i32;
            for z in c(lo[1])..=c(hi[1]) {
                for x in c(lo[0])..=c(hi[0]) {
                    self.foot_ix.entry((x, z)).or_default().push(i as u32);
                }
            }
        }
        // (the decks were laid over the same field: one copy)
        self.terrain = Some(self.map.land.clone().filter(|l| **l == t).unwrap_or_else(|| std::sync::Arc::new(t)));
        self.prop_cell = None;
    }

    /// The pad of the building whose corners' mean is (x, z), NaN when there is none there (the
    /// client's layers know their buildings by their outlines: render/terrain.ts padOf).
    pub fn pad_of(&self, x: f32, z: f32) -> f32 {
        let (cx, cz) = (x.floor() as i32, z.floor() as i32);
        let mut best = (0.3f32, f32::NAN);
        for j in -1..=1 {
            for i in -1..=1 {
                for &b in self.pad_ix.get(&(cx + i, cz + j)).map(|v| v.as_slice()).unwrap_or(&[]) {
                    let c = mean(&self.map.buildings[b as usize].pts);
                    let d = (c[0] - x).hypot(c[1] - z);
                    if d < best.0 {
                        best = (d, self.pads[b as usize]);
                    }
                }
            }
        }
        best.1
    }

    /// The pad of the building over (x, z), NaN where none stands. On its storeys over a street
    /// (crate::passage) the street's own: what hangs there keeps its height over the soffit.
    pub fn pad_at(&self, x: f32, z: f32) -> f32 {
        let l = self.foot_ix.get(&((x / 32.0).floor() as i32, (z / 32.0).floor() as i32));
        if let Some(&b) = l.and_then(|l| l.iter().find(|&&b| geom::point_in_polygon([x, z], &self.map.buildings[b as usize].pts))) {
            return self.pads[b as usize];
        }
        let over = self.map.passages.iter().position(|p| geom::point_in_polygon([x, z], &p.b.pts));
        over.and_then(|i| Some(self.passage_pads.get(i)? - self.passage_drops.get(i)?)).unwrap_or(f32::NAN)
    }

    /// The plinths under buildings lifted clear of the land on their downhill side
    /// (`terrain::Terrain::pad`): per wall a -> b whose ground falls more than 0.15 m below the
    /// pad, [ax, az, bx, bz, pad, y, plain] with y the plinth's foot in the building's own frame
    /// (local y, lifted by the pad: the lowest ground along the wall minus 0.4 m) and `plain` 1 for
    /// a building with no shop to look out of it (shopsense::own_use). The hillside pilot's
    /// houses (crate::hill) stand on their own platforms and are left out.
    pub fn plinths(&self) -> Vec<f32> {
        let Some(t) = self.terrain.as_ref() else { return Vec::new() };
        let mut skip = vec![false; self.map.buildings.len()];
        if let Some(h) = &self.hill {
            for tr in &h.terraces {
                skip[tr.bld as usize] = true;
            }
        }
        let mut out = Vec::new();
        for (bi, b) in self.map.buildings.iter().enumerate() {
            let pad = self.pads.get(bi).copied().unwrap_or(0.0);
            if skip[bi] || pad <= 0.15 {
                continue;
            }
            let n = b.pts.len();
            let plain = if shopsense::own_use(b) || self.zones[bi] >= mesh::zone::PUBLIC { 1.0 } else { 0.0 };
            for i in 0..n {
                let (a, c) = (b.pts[i], b.pts[(i + 1) % n]);
                if (c[0] - a[0]).hypot(c[1] - a[1]) < 1e-3 {
                    continue;
                }
                let low = t.edge_low(a, c);
                if pad - low > 0.15 {
                    out.extend_from_slice(&[a[0], a[1], c[0], c[1], pad, low - pad - 0.4, plain]);
                }
            }
        }
        out
    }

    /// The flights up to the glazed halls (groundfloor::LOBBY) whose ground falls below the pad:
    /// [x, z, nx, nz, half, pad, steps, foot] each, with (x, z) the middle of the entrance on the
    /// wall, n the way out, half the width to either side, steps `STEP_RISE` high and `STEP_RUN`
    /// deep below a landing `STEP_LANDING` deep, and foot the lowest ground under them (local y).
    /// None is laid into a carriageway or another building.
    pub fn door_steps(&self) -> Vec<f32> {
        const C: f32 = 32.0;
        let Some(t) = self.terrain.as_ref() else { return Vec::new() };
        let key = |v: f32| (v / C).floor() as i32;
        let mut roads: geom::FastMap<(i32, i32), Vec<(geom::P2, geom::P2, f32)>> = Default::default();
        for r in &self.map.roads {
            for s in r.pts.windows(2) {
                let w = r.width * 0.5 + 0.3;
                for x in key(s[0][0].min(s[1][0]) - w)..=key(s[0][0].max(s[1][0]) + w) {
                    for z in key(s[0][1].min(s[1][1]) - w)..=key(s[0][1].max(s[1][1]) + w) {
                        roads.entry((x, z)).or_default().push((s[0], s[1], w));
                    }
                }
            }
        }
        let free = |p: geom::P2| {
            self.pad_at(p[0], p[1]).is_nan() && !roads.get(&(key(p[0]), key(p[1]))).is_some_and(|l| l.iter().any(|&(a, b, w)| geom::dist2(p, geom::closest_on_segment(p, a, b).0) < w * w))
        };
        let mut out = Vec::new();
        for (bi, b) in self.map.buildings.iter().enumerate() {
            let pad = self.pads.get(bi).copied().unwrap_or(0.0);
            let n = b.pts.len();
            if n < 3 || pad <= 0.15 || self.hidden.get(bi).copied().unwrap_or(false) || (self.zones[bi] < mesh::zone::OFFICE && b.kind != data::kind::PUBLIC) {
                continue;
            }
            let (z, seed) = (self.zones[bi], facade::pack_low(self.lows[bi], self.zones[bi], self.styles[bi]));
            let first = if mesh::roof_style(b) == mesh::roof::GABLE { mesh::eave(&b.pts) } else { 0 };
            let g = groundfloor::plan(b, z, seed, first, self.used.get(bi).copied().unwrap_or(false));
            if g.wall < 0 || g.garage != groundfloor::LOBBY {
                continue;
            }
            let w = groundfloor::bay_width(storey::home(b, z, seed), z, seed);
            let u0: f32 = (0..g.wall as usize).map(|i| geom::dist2(b.pts[(i + first) % n], b.pts[(i + first + 1) % n]).sqrt()).sum();
            let j = (g.wall as usize + first) % n;
            let (p, q) = (b.pts[j], b.pts[(j + 1) % n]);
            let len = geom::dist2(p, q).sqrt();
            let d = [(q[0] - p[0]) / len, (q[1] - p[1]) / len];
            // (outwards as the mesher's walls face)
            let nn = if geom::signed_area(&b.pts) > 0.0 { [d[1], -d[0]] } else { [-d[1], d[0]] };
            let at = (g.bay as f32 + 0.5) * w - u0;
            let half = groundfloor::lobby_edge(z, b.height, w).min(at - 0.1).min(len - at - 0.1);
            if half < 0.9 {
                continue;
            }
            let on = |along: f32, off: f32| [p[0] + d[0] * (at + along) + nn[0] * off, p[1] + d[1] * (at + along) + nn[1] * off];
            let low = |off: f32| [-half, 0.0, half].iter().map(|&a| on(a, off)).map(|c| t.at(c[0], c[1]) - pad).fold(f32::MAX, f32::min);
            if low(0.3) > -0.15 {
                continue;
            }
            use groundfloor::{STEP_LANDING, STEP_RISE, STEP_RUN};
            let Some(k) = (1..=40).find(|&k| low(STEP_LANDING + k as f32 * STEP_RUN) >= -(k as f32 + 0.5) * STEP_RISE) else { continue };
            let deep = STEP_LANDING + k as f32 * STEP_RUN;
            if !(1..=(deep / 0.75).ceil() as i32).all(|i| [-1.0, -0.5, 0.0, 0.5, 1.0].iter().all(|a| free(on(a * half, (i as f32 * 0.75).min(deep))))) {
                continue;
            }
            let foot = (0..=8).map(|i| low(deep * i as f32 / 8.0)).fold(f32::MAX, f32::min);
            let c = on(0.0, 0.0);
            out.extend_from_slice(&[c[0], c[1], nn[0], nn[1], half, pad, k as f32, foot - 0.3]);
        }
        out
    }

    /// Lay out the small steps of a hillside zone (crate::hill; `flat`: its spec), once the land
    /// is in (`set_terrain`): the houses there go up onto their platforms (their pads), the
    /// retaining walls join the wall grid. Returns the building chunks to mesh again (none when
    /// the land is flat or a zone is in already).
    pub fn set_hill(&mut self, flat: &[f32]) -> Vec<u32> {
        let (Some(t), Some(spec), None) = (self.terrain.as_ref(), hill::Hill::parse_spec(flat), self.hill.as_ref()) else { return Vec::new() };
        let h = hill::Hill::build(&self.map, t, spec);
        let mut changed = vec![false; self.map.buildings.len()];
        for tr in &h.terraces {
            let bi = tr.bld as usize;
            self.pads[bi] = tr.h;
            changed[bi] = true;
            // The hill's houses, as the lanes of 북아현동 show them: red brick villas (다세대) with
            // white floor bands mostly, some in dark brick, the rest in grey cement render.
            let b = &self.map.buildings[bi];
            if b.kind != data::kind::APARTMENT && b.grounds == data::grounds::NONE {
                let r = (b.seed as u32).wrapping_mul(2246822519) >> 20 & 0xff;
                self.styles[bi] = if r < 170 {
                    facade::ty(facade::mat::RED_BRICK, facade::fen::PUNCH)
                } else if r < 200 {
                    facade::ty(facade::mat::DARK_BRICK, facade::fen::PUNCH)
                } else {
                    facade::ty(facade::mat::RENDER, facade::fen::PUNCH)
                };
                // Most of their flat roofs wear a skirt of tiles (기와 돌림): the seed's high byte
                // is drawn again until the roof rule gives one (the low byte, the façade's, kept;
                // the roof stays flat for the roof props laid at boot).
                if mesh::roof_style(b) == mesh::roof::FLAT && b.height > 5.0 && b.height <= 17.0 && r % 10 < 8 {
                    let mut c = b.clone();
                    for k in 1..=255u16 {
                        c.seed = (b.seed & 0xff) | (((b.seed >> 8) ^ k) << 8);
                        if mesh::roof_style(&c) == mesh::roof::SKIRT {
                            self.map.buildings[bi].seed = c.seed;
                            break;
                        }
                    }
                }
            }
        }
        if !h.pieces.is_empty() {
            let first = self.props.obstacles.len();
            self.obs_tag.resize(first, contact::PROP);
            self.props.obstacles.extend_from_slice(&h.pieces);
            self.obs_tag.resize(self.props.obstacles.len(), contact::WALL);
            self.grid.append_obstacles(&self.props.obstacles[first..]);
        }
        self.hill = Some(h);
        self.prop_cell = None;
        self.chunk_plan.iter().enumerate().filter(|(_, c)| c.ids.iter().any(|&bi| changed[bi as usize])).map(|(i, _)| i as u32).collect()
    }

    /// Level floors people walk over (the terrace before a palace gate and its steps): flat, four
    /// corners x z each, then the height of the top on the land's scale (`set_terrain`).
    pub fn add_decks(&mut self, flat: &[f32]) {
        for d in flat.chunks_exact(9) {
            let q = [[d[0], d[1]], [d[2], d[3]], [d[4], d[5]], [d[6], d[7]]];
            let b = q.iter().fold([f32::MAX, f32::MAX, f32::MIN, f32::MIN], |b, p| [b[0].min(p[0]), b[1].min(p[1]), b[2].max(p[0]), b[3].max(p[1])]);
            self.decks.push((q, b, d[8]));
        }
    }

    /// Height of the hillside's platforms and treads, and of the landmarks' terraces, over the
    /// street at p (0 elsewhere).
    pub fn hill_top(&self, p: geom::P2) -> f32 {
        let hill = match (&self.hill, &self.terrain) {
            (Some(h), Some(t)) if h.inside(p) => h.top(t, p),
            _ => 0.0,
        };
        let on = |(q, b, y): &([geom::P2; 4], [f32; 4], f32)| (p[0] >= b[0] && p[0] <= b[2] && p[1] >= b[1] && p[1] <= b[3] && geom::point_in_polygon(p, q)).then_some(*y);
        let Some(top) = self.decks.iter().filter_map(on).reduce(f32::max) else { return hill };
        hill.max(top - self.terrain.as_ref().map_or(0.0, |t| t.at(p[0], p[1])))
    }

    /// Hand over the university campuses (flat, `campus::parse_flat`; the client loads them after
    /// its first frames): the buildings inside an outline take its facade look, and the ones a
    /// hand-built landmark replaces are hidden. Returns the building chunks to mesh again. A second
    /// call does nothing.
    pub fn set_campus(&mut self, flat: &[f32]) -> Vec<u32> {
        let Some(spec) = (!self.campus_set).then(|| campus::parse_flat(flat)).flatten() else { return Vec::new() };
        self.campus_set = true;
        self.looks_rev += 1;
        let a = campus::apply(&self.map, &spec);
        let n = self.map.buildings.len();
        let mut changed = vec![false; n];
        for &(bi, st) in &a.restyled {
            let i = bi as usize;
            let b = &self.map.buildings[i];
            self.zones[i] = mesh::zone::CAMPUS;
            self.styles[i] = st.unwrap_or_else(|| facade::style_of(b, mesh::zone::CAMPUS, false, geom::signed_area(&b.pts).abs()));
            changed[i] = true;
        }
        if !a.hidden.is_empty() {
            self.hidden.resize(n, false);
            for &bi in &a.hidden {
                self.hidden[bi as usize] = true;
                changed[bi as usize] = true;
                self.props.bare.insert(bi);
            }
        }
        self.chunk_plan.iter().enumerate().filter(|(_, c)| c.ids.iter().any(|&bi| changed[bi as usize])).map(|(i, _)| i as u32).collect()
    }

    /// Hand over the apartment complexes (flat, `complex::parse_flat`; the client loads them after
    /// its first frames): their blocks take the complex's era and paint, its small buildings their
    /// looks, and the fences become solid (open at every road and path through them, and at the
    /// gates). Returns the building chunks to mesh again. A second call does nothing.
    pub fn set_complexes(&mut self, flat: &[f32]) -> Vec<u32> {
        if !self.complexes.is_empty() {
            return Vec::new();
        }
        let list = complex::parse_flat(flat);
        self.looks_rev += 1;
        let ix = complex::index_for(&self.map, &list);
        let a = complex::apply(&self.map, &ix, &list);
        let mut changed = vec![false; self.map.buildings.len()];
        for &bi in &a.to_apt {
            let b = &mut self.map.buildings[bi as usize];
            b.kind = data::kind::APARTMENT;
            b.shop = false;
        }
        for &(bi, low, style, zone) in &a.looks {
            let i = bi as usize;
            self.lows[i] = low;
            self.styles[i] = style;
            self.zones[i] = zone;
            changed[i] = true;
        }
        if !a.fences.is_empty() {
            let first = self.props.obstacles.len();
            self.obs_tag.resize(first, contact::PROP);
            self.props.obstacles.extend_from_slice(&a.fences);
            self.obs_tag.resize(self.props.obstacles.len(), contact::ADDED);
            self.grid.append_obstacles(&self.props.obstacles[first..]);
        }
        self.cx_solid = vec![false; list.len()];
        self.complexes = list;
        self.cx_index = Some(ix);
        self.chunk_plan.iter().enumerate().filter(|(_, c)| c.ids.iter().any(|&bi| changed[bi as usize])).map(|(i, _)| i as u32).collect()
    }

    /// Hand over the use sites' looks (<region>.uses.json `restyle`, 4 floats a row: x, z, facade
    /// type (crate::facade::ty), flags; the client loads them after its first frames): the building
    /// holding each point (not an apartment block: the complexes own those) takes the type; with
    /// flag bit 0 it loses its shop fronts (a church or hall standing on its own), and bits 1-8,
    /// when not 0, give its low seed byte + 1 (the facade shader's paint pick). Returns the
    /// building chunks to mesh again. A second call does nothing.
    pub fn set_uses(&mut self, flat: &[f32]) -> Vec<u32> {
        if self.uses_set {
            return Vec::new();
        }
        self.uses_set = true;
        self.looks_rev += 1;
        self.used = vec![false; self.map.buildings.len()];
        let rows: Vec<&[f32]> = flat.chunks_exact(4).collect();
        let boxes: Vec<(geom::P2, geom::P2)> = rows.iter().map(|r| ([r[0] - 1.0, r[1] - 1.0], [r[0] + 1.0, r[1] + 1.0])).collect();
        let ix = complex::Index::within(&self.map, Some(&boxes));
        let mut changed = vec![false; self.map.buildings.len()];
        for r in rows {
            let p = [r[0], r[1]];
            for bi in ix.buildings([p[0] - 0.5, p[1] - 0.5], [p[0] + 0.5, p[1] + 0.5]) {
                let i = bi as usize;
                let b = &mut self.map.buildings[i];
                if changed[i] || b.kind == data::kind::APARTMENT || !geom::point_in_polygon(p, &b.pts) {
                    continue;
                }
                self.styles[i] = r[2] as u8 & 31;
                let fl = r[3] as u32;
                if fl & 1 != 0 {
                    b.shop = false;
                }
                if (fl >> 1) & 511 != 0 {
                    self.lows[i] = (((fl >> 1) & 511) - 1) as u8;
                }
                self.lows[i] = realuse::low_for(b, self.zones[i], self.styles[i], self.lows[i], true);
                changed[i] = true;
                self.used[i] = true;
                break;
            }
        }
        self.chunk_plan.iter().enumerate().filter(|(_, c)| c.ids.iter().any(|&bi| changed[bi as usize])).map(|(i, _)| i as u32).collect()
    }

    /// Lay out complex `i` (complex::layout): the items (8 floats each, complex::item), with the
    /// ground classes in `cx_grid`. The first time, its solid things join the wall grid.
    pub fn complex_layout(&mut self, i: usize) -> Vec<f32> {
        let (Some(c), Some(ix)) = (self.complexes.get(i), self.cx_index.as_ref()) else { return Vec::new() };
        let l = complex::layout(&self.map, ix, c);
        if !self.cx_solid[i] {
            self.cx_solid[i] = true;
            let first = self.props.obstacles.len();
            self.obs_tag.resize(first, contact::PROP);
            self.props.obstacles.extend_from_slice(&l.solid);
            self.obs_tag.resize(self.props.obstacles.len(), contact::ADDED);
            self.props.obstacles.extend_from_slice(&l.cars);
            self.obs_tag.resize(self.props.obstacles.len(), contact::PARKED);
            if self.props.obstacles.len() > first {
                self.grid.append_obstacles(&self.props.obstacles[first..]);
            }
        }
        self.cx_grid = Some(l.grid);
        l.items
    }

    /// Release generated mesh buffers once the renderer has uploaded them.
    pub fn free_meshes(&mut self) {
        self.chunk_buf = MeshBuf::default();
        self.roads = RoadBuf::default();
        self.skirt = (Vec::new(), Vec::new(), Vec::new());
        self.spill = (Vec::new(), Vec::new(), Vec::new());
        self.prop_cell = None;
    }

    /// Solid moving things: vehicles (oriented boxes) and pedestrians (circles).
    fn push_out_of_movers(&mut self) {
        // Body radius: half the shoulder width of the player model plus clothing (0.27 m);
        // pedestrians 0.24 m.
        const R: f32 = crate::sim::BODY_R;
        let mut p = [self.player.state[0], self.player.state[2]];
        // (the street's cars and walls are over the head of whoever is on a floor below it)
        let below = self.floor < BELOW;
        for b in self.movers.chunks(5).filter(|_| !below) {
            let (sn, cs) = b[2].sin_cos();
            let d = [p[0] - b[0], p[1] - b[1]];
            // Local frame: x across, z along the car.
            let lx = d[0] * cs - d[1] * sn;
            let lz = d[0] * sn + d[1] * cs;
            let (hx, hz) = (b[3] + R, b[4] + R);
            if lx.abs() < hx && lz.abs() < hz {
                let (px, pz) = (hx - lx.abs(), hz - lz.abs());
                let (nx, nz) = if px < pz { (lx.signum() * hx, lz) } else { (lx, lz.signum() * hz) };
                p = [b[0] + nx * cs + nz * sn, b[1] - nx * sn + nz * cs];
            }
        }
        let c = &self.crowd.out;
        let y = self.player.state[1];
        for i in 0..c.len() / 4 {
            // (people on another level, under the roof or the deck he is on, are not in his way)
            if (self.ped_y[i] - y).abs() > 1.6 {
                continue;
            }
            let d = [p[0] - c[i * 4], p[1] - c[i * 4 + 1]];
            let l2 = d[0] * d[0] + d[1] * d[1];
            let r = R + 0.24;
            if l2 < r * r && l2 > 1e-6 {
                let l = l2.sqrt();
                p = [c[i * 4] + d[0] / l * r, c[i * 4 + 1] + d[1] / l * r];
            }
        }
        // (walls under the feet of a player up on a roof or over a jump do not push him)
        if self.on_level {
            self.off_grid(p, y).resolve(&mut p, R);
        } else if !below {
            self.grid.resolve_above(&mut p, R, if self.player.lift > 0.05 { self.player.lift } else { f32::NEG_INFINITY });
        }
        self.player.state[0] = p[0];
        self.player.state[2] = p[1];
    }

    /// Put the player on the street at (x, z) (`spawn_at`: on the level at a height).
    pub fn spawn(&mut self, x: f32, z: f32) {
        self.underground = false;
        self.on_level = false;
        self.player.state[1] = self.ground_height([x, z]);
        self.player.state[0] = x;
        self.player.state[2] = z;
        let mut p = [x, z];
        self.grid.resolve(&mut p, crate::sim::BODY_R);
        self.player.state[0] = p[0];
        self.player.state[2] = p[1];
    }

    /// Fraction of the way from the camera target to the desired camera
    /// position that is free of walls (1 = unobstructed).
    pub fn camera_clear(&self, target: [f32; 3], cam: [f32; 3]) -> f32 {
        if self.underground {
            self.under.grid(self.player.state[1]).raycast(target, cam).min(self.under.raycast_gates(target, cam))
        } else if self.on_level && self.player.state[1] < -1.0 {
            // (down in a cutting or a tunnel: not the things on the street over it)
            self.off_grid([self.player.state[0], self.player.state[2]], self.player.state[1]).raycast(target, cam)
        } else if self.floor < BELOW {
            1.0
        } else {
            self.grid.raycast(target, cam)
        }
    }

    /// Put the player (or the car they drive) at a position without collision.
    pub fn place_player(&mut self, x: f32, z: f32, yaw: f32, speed: f32) {
        if !self.driving && !self.underground {
            // put down in a stream's channel: on its bed or terrace
            if let Some(b) = self.map.streams.as_ref().filter(|c| c.void([x, z])).and_then(|c| c.bed([x, z], self.map.land.as_deref())) {
                self.player.state[1] = b;
                self.on_level = true;
                self.fall = (0.0, 0.0);
            }
        }
        self.player.state[0] = x;
        self.player.state[2] = z;
        self.player.state[3] = yaw;
        self.player.state[4] = speed;
    }

    /// A vehicle the player drives, moved by JS from `prev` to `p` at height `y`: goes down a
    /// street stair (when the station is drawn), keeps to the station's floors and walls while
    /// underground, and comes back up at the stair's open end. Returns [x, z, y, underground].
    pub fn vehicle_under(&mut self, prev: [f32; 2], p: [f32; 2], y: f32, r: f32) -> [f32; 4] {
        if !self.underground {
            // Swept: a motorbike's radius is smaller than what it covers in one frame at speed.
            let d = [p[0] - prev[0], p[1] - prev[1]];
            let len = (d[0] * d[0] + d[1] * d[1]).sqrt();
            let n = if len < 12.0 { ((len / (r * 0.45)).ceil() as usize).clamp(1, 64) } else { 1 };
            let mut q = prev;
            for i in 1..=n {
                let t = [prev[0] + d[0] * i as f32 / n as f32, prev[1] + d[1] * i as f32 / n as f32];
                q = t;
                self.grid.resolve(&mut q, r);
                if (q[0] - t[0]).abs() + (q[1] - t[1]).abs() > 1e-4 {
                    break;
                }
            }
            if self.under_enabled {
                if let Some(f) = self.under.stair_entry(q, y) {
                    self.underground = true;
                    self.on_level = false;
                    return [q[0], q[1], f, 1.0];
                }
            }
            return [q[0], q[1], self.ground_height(q), 0.0];
        }
        let mut q = p;
        self.under.grid(y).resolve(&mut q, r.min(0.95));
        match self.under.floor(q, y) {
            Some(f) => [q[0], q[1], f, 1.0],
            None if y.abs() < 0.6 => {
                self.underground = false;
                self.grid.resolve(&mut q, r);
                [q[0], q[1], self.ground_height(q), 0.0]
            }
            None => [prev[0], prev[1], y, 1.0],
        }
    }

    /// A body part underground (a ragdoll's limb, web/src/play/ragdoll.ts): the circle of radius
    /// r at (x, z) pushed out of the station walls at height y, and the floor under it nearest y
    /// (NaN where no station space is there).
    pub fn under_point(&self, x: f32, z: f32, y: f32, r: f32) -> [f32; 3] {
        let mut q = [x, z];
        self.under.grid(y).resolve(&mut q, r.min(0.95));
        let f = self.under.floor(q, y).unwrap_or(f32::NAN);
        [q[0], q[1], f]
    }

    /// Push a circle out of building walls (vehicle collision from JS).
    pub fn resolve_circle(&self, x: f32, z: f32, r: f32) -> [f32; 2] {
        let mut p = [x, z];
        self.grid.resolve(&mut p, r);
        p
    }

    /// As `resolve_circle` for a body at height `y` over the street: off the ground (a deck, a
    /// cutting) only that level's walls count (crate::roadlevel).
    pub fn resolve_circle_at(&self, x: f32, z: f32, y: f32, r: f32) -> [f32; 2] {
        if y.abs() <= roadlevel::EDGE || self.levels.empty.is_none() {
            return self.resolve_circle(x, z, r);
        }
        let mut p = [x, z];
        self.off_grid([x, z], y).resolve(&mut p, r);
        p
    }

    /// A parked car driven away: drop the short collision edges that lie wholly within `r` of
    /// its centre (its footprint quad), so it neither blocks itself nor leaves a ghost behind.
    pub fn clear_footprint(&mut self, x: f32, z: f32, r: f32) -> u32 {
        let mut n = 0;
        let r2 = r * r;
        for s in self.grid.segs.iter_mut() {
            let inside = |p: &[f32; 2]| (p[0] - x).powi(2) + (p[1] - z).powi(2) < r2;
            let len2 = (s[0][0] - s[1][0]).powi(2) + (s[0][1] - s[1][1]).powi(2);
            if inside(&s[0]) && inside(&s[1]) && len2 < 36.0 {
                *s = [[1.0e7, 1.0e7], [1.0e7 + 0.01, 1.0e7]];
                n += 1;
            }
        }
        n
    }

    /// Take pedestrian `i` off the street for `secs` seconds: game code draws the person (hit,
    /// running away, lying down) and the agent walks back in elsewhere afterwards.
    pub fn park_pedestrian(&mut self, i: usize, secs: f32) {
        self.crowd.park(i, secs);
    }

    /// Gunfire or a blast at (x, z): pedestrians within `r` metres run. Returns how many.
    pub fn scare_pedestrians(&mut self, x: f32, z: f32, r: f32, secs: f32) -> usize {
        self.crowd.scare([x, z], r, secs)
    }

    pub fn step(&mut self, dt: f32, bits: u32, fwd: [f32; 2]) {
        // Fixed sub-steps keep collision stable at low frame rates.
        let mut left = if self.driving { 0.0 } else { dt.min(0.25) };
        while left > 1e-5 {
            // 1/60 s: a sprint or a vault moves well under the body radius per step (no tunnelling).
            let h = left.min(1.0 / 60.0);
            if self.underground {
                let prev = [self.player.state[0], self.player.state[2]];
                let y = self.player.state[1];
                // (carried along by the escalator or walkway he stands on, not in the air over it)
                if let Some(v) = self.under.carry(prev, y).filter(|_| self.player.lift < 0.05) {
                    self.player.state[0] += v[0] * h;
                    self.player.state[2] += v[1] * h;
                }
                self.player.step(self.under.grid(y), y, h, bits, fwd);
                // closed fare-gate flaps (passed over in a jump or vault)
                let mut p = [self.player.state[0], self.player.state[2]];
                let clear = if self.player.lift > 0.05 { y + self.player.lift } else { f32::NEG_INFINITY };
                self.under.resolve_gates(&mut p, crate::sim::BODY_R, y, clear);
                self.player.state[0] = p[0];
                self.player.state[2] = p[1];
                match self.under.floor(p, y) {
                    Some(f) => self.player.state[1] = f,
                    None if self.under.at_road_door(p, y) && self.level_y(p, y, 0.6).is_some() => {
                        // Out of an exit on to the deck or the underpass it opens on.
                        self.underground = false;
                        self.on_level = true;
                    }
                    None if y.abs() < 0.6 => {
                        // Out of the open end of a street stair: back on the street.
                        self.underground = false;
                        let mut q = p;
                        self.grid.resolve(&mut q, crate::sim::BODY_R);
                        self.player.state[0] = q[0];
                        self.player.state[2] = q[1];
                    }
                    None => {
                        // No floor there (the low corner under a flight, an edge no wall stands at): along
                        // the edge instead, or not at all.
                        let d = [p[0] - prev[0], p[1] - prev[1]];
                        let to = [0.5f32, -0.5, 1.0, -1.0, 1.4, -1.4].iter().find_map(|a| {
                            let (sn, cs) = a.sin_cos();
                            let mut q = [prev[0] + (d[0] * cs - d[1] * sn) * cs, prev[1] + (d[0] * sn + d[1] * cs) * cs];
                            self.under.grid(y).resolve(&mut q, crate::sim::BODY_R);
                            self.under.resolve_gates(&mut q, crate::sim::BODY_R, y, clear);
                            // (never back to where the step came from)
                            let on = (q[0] - prev[0]) * d[0] + (q[1] - prev[1]) * d[1] > 0.0;
                            self.under.floor(q, y).filter(|_| on).map(|f| (q, f))
                        });
                        let (q, f) = to.unwrap_or((prev, y));
                        self.player.state[0] = q[0];
                        self.player.state[1] = f;
                        self.player.state[2] = q[1];
                    }
                }
            } else if self.on_level {
                // Up on a ramp or deck, or down in a cutting: its walls, nothing at street level.
                let prev = [self.player.state[0], self.player.state[2]];
                let y = self.player.state[1];
                let g: *const SegGrid = self.off_grid(prev, y);
                // (the grids are not touched by the player's step)
                // (wading: slower the deeper the stream)
                let wet = self.map.streams.as_ref().map_or(0.0, |c| c.wade(prev, self.map.land.as_deref()));
                let slow = if wet > 0.08 && self.level_y(prev, y, 0.4).is_some() { 0.62 } else { 1.0 };
                self.player.step(unsafe { &*g }, y, h * slow, bits, fwd);
                let p = [self.player.state[0], self.player.state[2]];
                if self.level_y(p, y, 1.0).is_none() && self.stream_bed(p, y).is_none() {
                    if y.abs() < 0.8 {
                        // Off the foot of the ramp: back on the street.
                        self.on_level = false;
                        let mut q = p;
                        self.grid.resolve(&mut q, crate::sim::BODY_R);
                        self.player.state[0] = q[0];
                        self.player.state[2] = q[1];
                    } else {
                        self.player.state[0] = prev[0];
                        self.player.state[2] = prev[1];
                    }
                }
            } else {
                let walls = if self.floor < BELOW { &self.nothing } else { &self.grid };
                self.player.step(walls, 0.0, h, bits, fwd);
                let p = [self.player.state[0], self.player.state[2]];
                if self.floor.abs() < 0.5 && self.level_y(p, self.player.state[1], 0.45).is_some_and(|s| s.abs() > 0.14) {
                    self.on_level = true;
                } else if self.floor.abs() < 0.5 && !self.on_level && self.map.streams.as_ref().is_some_and(|c| c.void(p)) {
                    // Over a parapet: down into the channel.
                    self.on_level = true;
                }
            }
            // On to a street stair (or over an open one, where there is no street): in the station.
            if !self.underground && self.under_enabled && self.floor.abs() < 0.5 && self.player.state[1].abs() < 1.2 {
                if let Some(f) = self.under.stair_entry([self.player.state[0], self.player.state[2]], self.player.state[1]) {
                    self.underground = true;
                    self.on_level = false;
                    self.player.state[1] = f;
                }
            }
            // (or in at an exit that opens on the deck or underpass he walks on)
            if self.on_level && self.under_enabled && self.floor.abs() < 0.5 {
                if let Some(f) = self.under.road_entry([self.player.state[0], self.player.state[2]], self.player.state[1]) {
                    self.underground = true;
                    self.on_level = false;
                    self.player.state[1] = f;
                }
            }
            left -= h;
        }
        if !self.underground && !self.driving {
            self.push_out_of_movers();
        }
        // The camera stands a few metres behind the player, looking the way they go.
        let pp = [self.player.state[0], self.player.state[2]];
        self.crowd.set_view([pp[0] - fwd[0] * 4.0, pp[1] - fwd[1] * 4.0], fwd);
        // (nobody in the street makes way for him, or jumps aside, when he is over or under them)
        self.crowd.player_off = !self.among_street();
        self.crowd.player_y = if self.underground { f32::MAX } else { self.player.state[1] };
        if self.crowd.player_off {
            self.crowd.forget_player();
        }
        self.crowd.step(dt.min(0.25), Some(pp));
        self.crowd.keep_apart(dt.min(0.25), pp, &self.grid);
        self.crowd.seat_people(&self.grid);
        self.crowd.gather_people(&self.grid);
        // Feet follow kerbs and ramps; ease so a kerb step reads as a step, not a pop.
        let k = 1.0 - (-dt.min(0.25) * 18.0).exp();
        if !self.underground && !self.carried {
            self.player.state[1] += self.floor - self.floor_was;
            let p = [self.player.state[0], self.player.state[2]];
            let lv = if self.on_level { self.level_y(p, self.player.state[1] - self.floor, 1.0) } else { None };
            let bed = if self.on_level && lv.is_none() { self.stream_bed(p, self.player.state[1]) } else { None };
            if let Some(b) = bed {
                // Falling into a channel.
                let dt = dt.min(0.1);
                if self.fall.1 <= 0.0 {
                    self.fall = (self.player.state[1], 0.0);
                }
                self.fall.1 += 9.8 * dt;
                self.player.state[1] = (self.player.state[1] - self.fall.1 * dt).max(b);
                if self.player.state[1] - b < 0.02 {
                    self.fell = self.fell.max(self.fall.0 - b);
                    self.fall = (0.0, 0.0);
                }
            } else {
                if self.fall.1 > 0.0 {
                    // (within a step of the bed: down)
                    self.fell = self.fell.max(self.fall.0 - lv.unwrap_or(self.player.state[1]));
                    self.fall = (0.0, 0.0);
                }
                let gy = lv.unwrap_or_else(|| self.ground_height(p)) + self.floor;
                self.player.state[1] += (gy - self.player.state[1]) * k;
            }
        }
        self.carried = false;
        self.floor_was = self.floor;
        self.ground.trim(pp, GROUND_KEEP);
        let mut ped_y = std::mem::take(&mut self.ped_y);
        let st = &self.crowd.out;
        ped_y.resize(st.len() / 4, 0.0);
        // Pedestrians read the cells already held. A missing cell is built only near the player,
        // and one a step: right after loading (or a jump across the map) the crowd is still spread
        // over the whole map, and building every cell it stood in took seconds in one frame.
        let mut builds = 1;
        for (i, y) in ped_y.iter_mut().enumerate() {
            if st[i * 4] >= sim::PARKED {
                continue;
            }
            let p = [st[i * 4], st[i * 4 + 1]];
            // (on a stream's terrace: its walk is one of the crowd's own paths)
            if let Some(h) = self.crowd.aloft(i) {
                *y = if (*y - h).abs() > 1.0 { h } else { *y + (h - *y) * k };
                continue;
            }
            if self.crowd.low(i) {
                if let Some(b) = self.map.streams.as_ref().and_then(|c| c.bed(p, self.map.land.as_deref())) {
                    *y = if (*y - b).abs() > 1.0 { b } else { *y + (b - *y) * k };
                    continue;
                }
            }
            let gy = match self.ground.peek(p) {
                Some(h) => h,
                None => {
                    let (dx, dz) = (p[0] - pp[0], p[1] - pp[1]);
                    if builds == 0 || dx * dx + dz * dz > PED_BUILD_R * PED_BUILD_R {
                        continue;
                    }
                    builds -= 1;
                    self.ground_height(p)
                }
            };
            // (up or down a path that leaves the street, from where it does)
            // (nobody walks up onto a bridge over the river or 서울로 7017 from the middle: put there, up there)
            let gy = match self.level_y(p, *y, 0.5) {
                Some(h) => h,
                None => match self.crowd.road_of(i).filter(|&r| self.map.levels.as_ref().is_some_and(|l| l.deck[r] || l.sky[r])) {
                    Some(r) => self.map.road_lift(r, p),
                    // (along a lane with no pavement that goes down into an underpass: down with it)
                    None => self
                        .crowd
                        .road_of(i)
                        .filter(|&r| self.map.levels.as_ref().is_some_and(|l| l.prof[r].is_some()) && !matches!(self.map.roads[r].kind & !data::ONEWAY, data::road::PRIMARY | data::road::SECONDARY | data::road::TERTIARY))
                        .map(|r| self.map.road_lift(r, p))
                        .filter(|&h| h < -0.5 && self.level_y(p, h, 0.2).is_some())
                        .unwrap_or_else(|| gy + self.hill_top(p)),
                },
            };
            *y += (gy - *y) * k;
        }
        self.ped_y = ped_y;
    }
}
