//! Thin wasm-bindgen layer. Bulk data is exposed as (pointer, length) pairs
//! into WASM memory so JS can read it without per-object calls.

use kta_core::World;
use wasm_bindgen::prelude::*;

#[wasm_bindgen]
pub struct Game {
    w: World,
}

fn ptr<T>(v: &[T]) -> u32 {
    v.as_ptr() as usize as u32
}

/// Bytes reserved at start for the streamed layers (plan 3.4.4: the ground cells within
/// GROUND_KEEP, about 0.3 MB each since they are packed, the road and strip meshes being handed
/// over and the prop cell being built). The boot cache of ground cells (stream::BOOT_BYTES) is
/// freed into the same space at release_boot.
const STREAM_HEADROOM: usize = 32 << 20;

/// The world built a stage at a time (kta_core::WorldBoot): JS yields between `step` calls so
/// the page keeps answering while the whole map is set up (seconds in one call otherwise, which
/// browsers report as an unresponsive page).
#[wasm_bindgen]
pub struct GameBoot {
    b: kta_core::WorldBoot,
}

#[wasm_bindgen]
impl GameBoot {
    #[wasm_bindgen(constructor)]
    pub fn new(data: &[u8], seed: u32, crowd: u32) -> Result<GameBoot, JsError> {
        kta_core::WorldBoot::new(data, seed, crowd as usize).map(|b| GameBoot { b }).map_err(|e| JsError::new(e.0))
    }

    /// The land's heights (as `Game::set_terrain`), before the first stage: the road decks are
    /// laid straight over its dips.
    pub fn set_land(&mut self, head: &[f32], t: &[f32]) {
        if head.len() < 5 {
            return;
        }
        if let Some(t) = kta_core::terrain::Terrain::new(head[0], head[1], head[2], head[3] as usize, head[4] as usize, t.to_vec()) {
            self.b.set_land(t);
        }
    }

    /// The stations with a plan of their real shape (web/public/data/stations), as one JSON array,
    /// before the first stage. Returns what was wrong with those left out (empty: nothing).
    pub fn set_stations(&mut self, text: &str) -> String {
        self.b.set_stations(text).join("; ")
    }

    /// The buildings' real uses (`flat` of data/<region>.realuse.json: x, z, class), before the
    /// first stage (kta_core::realuse). Returns how many buildings got one.
    pub fn set_real_uses(&mut self, flat: &[f32]) -> u32 {
        self.b.set_real_uses(flat) as u32
    }

    /// The grounds with no utility poles (`grounds` of the same file), before the first stage.
    pub fn set_grounds(&mut self, flat: &[f32]) {
        self.b.set_grounds(flat)
    }

    /// The streams' channels (`flat` of data/<region>.streams.json), after `set_land` and before
    /// the first stage (kta_core::channel). Returns footways cut, trees and buildings taken out.
    pub fn set_streams(&mut self, flat: &[f32]) -> Vec<u32> {
        self.b.set_streams(flat).iter().map(|&n| n as u32).collect()
    }

    /// Runs the next stage; true once all are done.
    pub fn step(&mut self) -> bool {
        self.b.step()
    }

    /// Stages done, of `stages()`.
    pub fn done(&self) -> u32 {
        self.b.stage() as u32
    }

    pub fn stages(&self) -> u32 {
        kta_core::WorldBoot::STAGES as u32
    }

    /// The game, once every stage has run (this object is used up).
    pub fn finish(self) -> Game {
        Game::with_headroom(self.b.finish())
    }
}

impl Game {
    fn with_headroom(w: World) -> Game {
        // Head room for what streams in later (ground cells, road meshes): the memory grows now,
        // before JS takes views into it, and the freed block is reused, so the memory does not
        // grow (and detach those views) in the middle of a frame.
        drop(std::hint::black_box(Vec::<u8>::with_capacity(STREAM_HEADROOM)));
        Game { w }
    }
}

#[wasm_bindgen]
impl Game {
    #[wasm_bindgen(constructor)]
    pub fn new(data: &[u8], seed: u32, crowd: u32) -> Result<Game, JsError> {
        World::new(data, seed, crowd as usize).map(Game::with_headroom).map_err(|e| JsError::new(e.0))
    }

    pub fn chunk_count(&self) -> u32 {
        self.w.chunk_plan.len() as u32
    }

    /// Mesh chunk `i` (far = the distant form) and describe the result, valid until the next call:
    /// [pos_ptr, pos_len, nrm_ptr, nrm_len, attr_ptr, attr_len, idx_ptr, idx_len, buildings,
    /// pad_ptr, pad_len] (pad: each vertex's building pad, kta_core::terrain; empty when flat)
    pub fn chunk_build(&mut self, i: u32, far: bool) -> Vec<u32> {
        self.w.build_chunk(i as usize, far);
        let c = &self.w.chunk_buf;
        vec![
            ptr(&c.pos), c.pos.len() as u32,
            ptr(&c.nrm), c.nrm.len() as u32,
            ptr(&c.attr), c.attr.len() as u32,
            ptr(&c.idx), c.idx.len() as u32,
            c.buildings,
            ptr(&c.pad), c.pad.len() as u32,
            ptr(&c.storey), c.storey.len() as u32,
            ptr(&c.part), c.part.len() as u32,
        ]
    }

    /// The height field the screen lifts the world by (web/src/render/terrain.ts): head is
    /// [x0, z0, step, nx, nz], `t` the heights per point, row z. Call before meshing chunks.
    pub fn set_terrain(&mut self, head: &[f32], t: &[f32]) -> bool {
        if head.len() < 5 {
            return false;
        }
        match kta_core::terrain::Terrain::new(head[0], head[1], head[2], head[3] as usize, head[4] as usize, t.to_vec()) {
            Some(tr) => {
                self.w.set_terrain(tr);
                true
            }
            None => false,
        }
    }

    /// Building `i`'s pad (0 while flat).
    pub fn building_pad(&self, i: u32) -> f32 {
        self.w.pads.get(i as usize).copied().unwrap_or(0.0)
    }

    /// The pad of the building whose corners' mean is (x, z); NaN when there is none.
    pub fn pad_of(&self, x: f32, z: f32) -> f32 {
        self.w.pad_of(x, z)
    }

    /// The pad of the building over (x, z); NaN where none stands.
    pub fn pad_at(&self, x: f32, z: f32) -> f32 {
        self.w.pad_at(x, z)
    }

    /// The plinths under buildings lifted on their downhill side (kta_core::World::plinths):
    /// ax, az, bx, bz, pad, foot, plain per wall. Call after `set_hill` (its houses are left out).
    pub fn plinths(&self) -> Vec<f32> {
        self.w.plinths()
    }

    /// The steps up to entrance halls over falling ground (kta_core::World::door_steps): x, z, nx,
    /// nz, half, pad, steps, foot each.
    pub fn door_steps(&self) -> Vec<f32> {
        self.w.door_steps()
    }

    /// Lay out a hillside zone's small steps (kta_core::hill; the `flat` of <region>.hillside.json)
    /// after `set_terrain`: returns the building chunks to mesh again.
    pub fn set_hill(&mut self, flat: &[f32]) -> Vec<u32> {
        self.w.set_hill(flat)
    }

    /// The hillside zone's platforms, treads, paved lanes and humps (kta_core::hill::Hill::layout).
    pub fn hill_layout(&self) -> Vec<f32> {
        self.w.hill.as_ref().map(|h| h.layout()).unwrap_or_default()
    }

    /// Level floors people walk over (kta_core::World::add_decks): x0, z0 ... x3, z3, height each.
    pub fn add_decks(&mut self, flat: &[f32]) {
        self.w.add_decks(flat)
    }

    /// Height of the hillside's platform or tread over the street at (x, z) (0 elsewhere).
    pub fn hill_top(&self, x: f32, z: f32) -> f32 {
        self.w.hill_top([x, z])
    }

    /// Bounding sphere of chunk `i` (cx, cy, cz, r): known without meshing it.
    pub fn chunk_bounds(&self, i: u32) -> Vec<f32> {
        self.w.chunk_plan[i as usize].bounds.to_vec()
    }

    /// Streaming cells with something on the ground (roads, buildings): cx, cz pairs. A cell is
    /// kta_core::stream::CELL metres square, cell (cx, cz) starting at (cx, cz) * CELL.
    pub fn ground_cells(&self) -> Vec<i32> {
        self.w.cells.list().into_iter().flat_map(|k| [k.0, k.1]).collect()
    }

    pub fn ground_cell_size(&self) -> f32 {
        kta_core::stream::CELL
    }

    /// Mesh the carriageways and pavements of one streaming cell; describe it like roads_desc
    /// (valid until the next call).
    pub fn road_cell(&mut self, cx: i32, cz: i32) -> Vec<u32> {
        self.w.build_road_cell(cx, cz);
        self.roads_desc()
    }

    /// Contact shadows (spill false) or night light spill (spill true) of one streaming cell:
    /// [pos_ptr, pos_len, alpha_ptr, alpha_len, idx_ptr, idx_len] (valid until the next call).
    pub fn strip_cell(&mut self, cx: i32, cz: i32, spill: bool) -> Vec<u32> {
        self.w.build_strip_cell(cx, cz, spill);
        if spill {
            self.spill_desc()
        } else {
            self.skirt_desc()
        }
    }

    /// Road surface marks of one streaming cell (kta_core::marks): x, y, z, yaw, width, length,
    /// tile, seed per mark.
    pub fn marks_cell(&self, cx: i32, cz: i32) -> Vec<f32> {
        self.w.marks_cell(cx, cz)
    }

    /// The game has set itself up: walking-surface cells far from the player may be dropped.
    pub fn release_boot(&mut self) {
        self.w.release_boot();
    }

    /// Streaming statistics: walking-surface cells held, their bytes, cells built so far, WASM
    /// heap bytes in use by the map's resident data (approximate).
    pub fn stream_stats(&self) -> Vec<f64> {
        vec![self.w.ground.len() as f64, self.w.ground.bytes() as f64, self.w.ground.builds.get() as f64]
    }

    /// [pos_ptr, pos_len, attr_ptr, attr_len, idx_ptr, idx_len, nrm_ptr, nrm_len] of the road
    /// cell built last.
    pub fn roads_desc(&self) -> Vec<u32> {
        let r = &self.w.roads;
        vec![ptr(&r.pos), r.pos.len() as u32, ptr(&r.attr), r.attr.len() as u32, ptr(&r.idx), r.idx.len() as u32, ptr(&r.nrm), r.nrm.len() as u32]
    }

    /// Walking-surface height (raised pavements, kerb ramps, bus platforms).
    pub fn ground_y(&self, x: f32, z: f32) -> f32 {
        self.w.ground_height([x, z])
    }

    /// Walking-surface heights at many points (x, z pairs), asked in ground-cell order (use it for
    /// heights all over the map while setting up: each cell is built once).
    pub fn ground_ys(&self, xz: &[f32]) -> Vec<f32> {
        self.w.ground_heights(xz)
    }

    /// The order to visit points (x, z pairs) in so that each walking-surface cell is built once
    /// while setting up (point indices).
    pub fn ground_order(&self, xz: &[f32]) -> Vec<u32> {
        self.w.ground_order(xz)
    }

    /// Pointer to one float per pedestrian: eased ground height under the feet.
    pub fn ped_y_ptr(&self) -> u32 {
        ptr(&self.w.ped_y)
    }

    /// Tactile paving: x, y, z, yaw, size x, size z, kind (0 dots, 1 lines).
    pub fn tactile(&self) -> Vec<f32> {
        self.w.props.tactile.clone()
    }

    /// Downtown office share per 100 m cell (kta_core::props::Downtown::raster): x0, z0, cell,
    /// width, height, then the shares row by row. 0.3 and up is downtown.
    pub fn downtown_grid(&self) -> Vec<f32> {
        self.w.props.downtown().raster()
    }

    /// Avenue styles (kta_core::streets): x0, z0, cell, width, height of the raster.
    pub fn street_style_box(&self) -> Vec<f32> {
        self.w.props.streets().header().to_vec()
    }

    /// Avenue styles (kta_core::streets::style), one byte per cell, row by row (z rows).
    pub fn street_styles(&self) -> Vec<u8> {
        self.w.props.streets().cells().to_vec()
    }

    /// Roads with a point within `r` of (x, z): kind, width, n, then n (x, z) pairs each. The layers that
    /// stand things on the ground ask this, so the walks in the sky (Levels::sky) are left out.
    pub fn roads_near(&self, x: f32, z: f32, r: f32) -> Vec<f32> {
        let mut o = Vec::new();
        let sky = self.w.map.levels.as_ref().map(|l| &l.sky);
        for (i, rd) in self.w.map.roads.iter().enumerate() {
            if sky.is_some_and(|s| s.get(i) == Some(&true)) {
                continue;
            }
            if rd.pts.iter().any(|p| (p[0] - x).powi(2) + (p[1] - z).powi(2) < r * r) {
                o.extend_from_slice(&[rd.kind as f32, rd.width, rd.pts.len() as f32]);
                for p in &rd.pts {
                    o.extend_from_slice(p);
                }
            }
        }
        o
    }

    /// Subway track centrelines of the loaded tiles (OSM railway=subway ways, cut at the tile
    /// edges with the cut point in both pieces): line (kta_core::data::rail_line, 0 unknown),
    /// n, then n (x, z) pairs per way. Called once, when the player first rides a train.
    pub fn rails(&self) -> Vec<f32> {
        let m = &self.w.map;
        let mut o = Vec::new();
        for r in &m.rails {
            o.extend_from_slice(&[kta_core::data::rail_line(r.kind, m.name(r.name)) as f32, r.pts.len() as f32]);
            for p in &r.pts {
                o.extend_from_slice(p);
            }
        }
        o
    }

    /// Bus stops: x, z, yaw, kind per stop (kta_core::data::stop).
    pub fn stops(&self) -> Vec<f32> {
        self.w.map.stops.iter().flat_map(|s| [s.x, s.z, s.yaw, s.kind as f32]).collect()
    }

    pub fn stop_name(&self, i: u32) -> String {
        self.w.map.stops.get(i as usize).map(|s| self.w.map.name(s.name).to_string()).unwrap_or_default()
    }

    /// Signalised junction sites: x, z, axis yaw, id.
    pub fn signal_sites(&self) -> Vec<f32> {
        self.w.props.signal_sites.clone()
    }

    /// Junction points of signal sites: x, z, widest half width, site.
    pub fn signal_points(&self) -> Vec<f32> {
        self.w.props.signal_points.clone()
    }

    /// Signal heads: kind (0 vehicle, 1 pedestrian), x, z, yaw, group, site, reach.
    pub fn signal_heads(&self) -> Vec<f32> {
        self.w.props.signal_heads.clone()
    }

    /// Walking-surface height under each signal head (found while the core set up).
    pub fn signal_head_ys(&self) -> Vec<f32> {
        self.w.props.signal_y.clone()
    }

    /// Stop lines: x, z, yaw, width.
    pub fn stop_lines(&self) -> Vec<f32> {
        self.w.props.stop_lines.clone()
    }

    /// Station spaces: kind, cx, cz, yaw, hx, hz, y0, y1, clear, level, open_start (11 floats each).
    pub fn under_spaces(&self) -> Vec<f32> {
        self.w
            .under
            .spaces
            .iter()
            .flat_map(|s| [s.kind as f32, s.c[0], s.c[1], s.yaw, s.hx, s.hz, s.y0, s.y1, s.clear, s.level as f32, s.open_start as u8 as f32])
            .collect()
    }

    /// Whose each space is (same order as under_spaces), 7 floats each: line, the other line of a
    /// transfer (0: none), use (0 the line's own box, 1 street exit, 2 transfer), form of a
    /// transfer piece (0 flat, 1 ramp, 2 stair, 3 flat with a moving walkway, 4 platforms that
    /// cross), 1 inside the fare gates, link number + 1 (0: none), station name index + 1.
    pub fn under_space_tags(&self) -> Vec<f32> {
        let u = &self.w.under;
        (0..u.spaces.len())
            .map(|i| u.tags.get(i).copied().unwrap_or_default())
            .flat_map(|t| [t.line as f32, t.to as f32, t.usage as f32, t.form as f32, t.paid as u8 as f32, t.link as f32, t.name as f32])
            .collect()
    }

    /// Where the transfer signs hang, 8 floats each: x, floor y, z, yaw (the walker who reads it
    /// goes along it), the line it points to, the line he comes from, place (0 way in, 1 along
    /// the passage, 2 at a bend or flight), link number + 1.
    pub fn under_transfer_signs(&self) -> Vec<f32> {
        let u = &self.w.under;
        u.signs
            .iter()
            .flat_map(|s| {
                let from = u.links.get(s.link as usize - 1).map_or(0, |l| if l.a == s.to { l.b } else { l.a });
                [s.p[0], s.y, s.p[1], s.yaw, s.to as f32, from as f32, s.place as f32, s.link as f32]
            })
            .collect()
    }

    /// The belts that carry a walker (escalators and walkways of the transfers), 8 floats each:
    /// x, z, yaw, half width, half length, floor at -local z, floor at +local z, speed along
    /// local z (over the plan, m/s).
    pub fn under_belts(&self) -> Vec<f32> {
        self.w.under.belts.iter().flat_map(|b| [b.c[0], b.c[1], b.yaw, b.hx, b.hz, b.y0, b.y1, b.v]).collect()
    }

    /// The links between lines, 8 floats each: station name index, line, line, 1 inside the
    /// gates, length of the passage, walk from platform to platform (0: not measured), the real
    /// walk (0: not known), number of points of its way (under_link_paths).
    pub fn under_links(&self) -> Vec<f32> {
        self.w.under.links.iter().flat_map(|l| [l.name as f32, l.a as f32, l.b as f32, l.paid as u8 as f32, l.len, l.walk, l.real_walk, l.path.len() as f32]).collect()
    }

    /// The ways of the links one after the other: x, floor y, z per point.
    pub fn under_link_paths(&self) -> Vec<f32> {
        self.w.under.links.iter().flat_map(|l| l.path.iter().flat_map(|p| [p[0], p[2], p[1]])).collect()
    }

    /// Station wall pieces: x0, z0, x1, z1, floor y0, floor y1, clear height, level.
    pub fn under_walls(&self) -> Vec<f32> {
        self.w.under.walls.clone()
    }

    /// The space each piece of `under_walls` belongs to.
    pub fn under_wall_of(&self) -> Vec<u32> {
        self.w.under.wall_of.clone()
    }

    /// The station rooms at (x, z), 3 floats each: the space (as in under_spaces), its floor there
    /// and how high it is.
    pub fn under_rooms_at(&self, x: f32, z: f32) -> Vec<f32> {
        self.w.under.spaces.iter().enumerate().filter(|(_, s)| s.contains([x, z], 0.0)).flat_map(|(i, s)| [i as f32, s.floor([x, z]), s.clear]).collect()
    }

    /// How many stations are laid from a plan of their real shape.
    pub fn under_shapes(&self) -> u32 {
        self.w.under.shapes.len() as u32
    }

    /// Planned station k as chunks [type, n, ...n floats] (kta_core::station_shape::shape).
    pub fn under_shape(&self, k: u32) -> Vec<f32> {
        self.w.under.shape(&self.w.map, k as usize)
    }

    /// The way on foot between two points of a planned station, x, y, z each: through the fare
    /// gates' lanes, round everything solid, along the belts. Empty where there is none.
    pub fn under_route(&mut self, x0: f32, y0: f32, z0: f32, x1: f32, y1: f32, z1: f32) -> Vec<f32> {
        self.w.under.route([x0, y0, z0], [x1, y1, z1]).into_iter().flatten().collect()
    }

    /// The planned station the point stands in (-1: none).
    pub fn under_plan_at(&self, x: f32, y: f32, z: f32) -> i32 {
        self.w.under.plan_at([x, y, z]).map_or(-1, |k| k as i32)
    }

    /// Inside the fare gates of a planned station there: its floor's line; -1: not.
    pub fn under_paid_at(&self, x: f32, y: f32, z: f32) -> i32 {
        self.w.under.paid_at(&self.w.map, [x, y, z]).map_or(-1, |l| l as i32)
    }

    /// Planned station k's walking grid, made a little at a time (`work` cells looked at): true
    /// once it is there.
    pub fn under_walk_grid(&mut self, k: u32, work: u32) -> bool {
        self.w.under.walk_grid(k as usize, work as usize)
    }

    pub fn under_walk_drop(&mut self, k: u32) {
        self.w.under.walk_drop(k as usize)
    }

    /// Look for the ways from (x, y, z) to each of `goals` (x, y, z, reach) in planned station k, or
    /// (`back`) from each of them to it (one search at a time; needs the grid); `seed` picks among a
    /// bank's lanes.
    pub fn under_walk_ask(&mut self, k: u32, x: f32, y: f32, z: f32, goals: &[f32], back: bool, seed: u32) -> bool {
        self.w.under.walk_ask(k as usize, ([x, y, z], 0.0), goals.chunks_exact(4).map(|g| ([g[0], g[1], g[2]], g[3])).collect(), back, seed)
    }

    /// On with it for `work` places: nothing while they are looked for, then per goal the number of
    /// its way's points (0: there is none) and the points.
    pub fn under_walk_step(&mut self, work: u32) -> Option<Vec<f32>> {
        self.w.under.walk_step(work as usize).map(|v| v.iter().flat_map(|w| std::iter::once(w.len() as f32).chain(w.iter().flatten().copied())).collect())
    }

    /// Station features: kind, x, y, z, yaw, a, b (see kta_core::subway::F_*).
    pub fn under_features(&self) -> Vec<f32> {
        self.w.under.features.clone()
    }

    /// Fare gate lines in pieces (kta_core::subway::gate_pieces), 10 floats each: kind (0 fence,
    /// 1 cabinet, 2 lane, 3 wide lane), centre x, floor y, centre z, the line's yaw, width along
    /// the line, length across it, the paid side (+1 / -1 along the line's local z), the lane
    /// index for `set_gate_open` (-1 for fences and cabinets), and the gate line's index.
    pub fn under_gate_pieces(&self) -> Vec<f32> {
        use kta_core::subway::{F_GATES, GATE_CAB_L, GP_CABINET, GP_FENCE};
        let mut v = Vec::new();
        let mut lane = 0.0f32;
        let lines = self.w.under.features.chunks(7).enumerate().filter(|(_, f)| f[0] == F_GATES);
        for (li, (fi, f)) in lines.enumerate() {
            let (x, y, z, yaw, a, sgn) = (f[1], f[2], f[3], f[4], f[5], f[6]);
            let (sn, cs) = yaw.sin_cos();
            for (u0, u1, k) in self.w.under.gate_line(fi, a) {
                let u = (u0 + u1) * 0.5;
                let l = if k == GP_FENCE { 0.05 } else { GATE_CAB_L };
                let id = if k == GP_FENCE || k == GP_CABINET {
                    -1.0
                } else {
                    lane += 1.0;
                    lane - 1.0
                };
                v.extend_from_slice(&[k as f32, x + cs * u, y, z - sn * u, yaw, u1 - u0, l, -sgn, id, li as f32]);
            }
        }
        v
    }

    /// Open or shut fare gate lane i (see under_gate_pieces).
    pub fn set_gate_open(&mut self, i: u32, open: bool) {
        self.w.under.set_gate_open(i as usize, open);
    }

    /// Name of a station feature (F_STATION's name index).
    pub fn map_name(&self, i: u32) -> String {
        self.w.map.name(i as u16).to_string()
    }

    /// Shop bays off the concourse walls (see Underground::add_bays); before add_under_boxes.
    pub fn add_under_bays(&mut self, b: &[f32]) {
        self.w.under.add_bays(b);
    }

    /// Rooms below the street added by the game (black markets), replacing the last set: see
    /// Underground::set_rooms for the layout of `spaces` (10 floats each) and `walls` (6 each).
    pub fn set_under_rooms(&mut self, spaces: &[f32], walls: &[f32]) {
        self.w.under.set_rooms(spaces, walls);
    }

    /// Station furniture made solid (see Underground::add_boxes).
    pub fn add_under_boxes(&mut self, b: &[f32]) {
        self.w.under.add_boxes(b);
    }

    /// `add_under_boxes` a slice at a time: push the boxes in parts, then begin the rebuild of
    /// the wall grids and step it (about `work` segments a call) until it returns true; the
    /// walls before stay in use until then.
    pub fn push_under_boxes(&mut self, b: &[f32]) {
        self.w.under.push_boxes(b);
    }
    /// The same with each box's foot in place of its level (see Underground::push_boxes_on).
    pub fn push_under_boxes_on(&mut self, b: &[f32]) {
        self.w.under.push_boxes_on(b);
    }
    pub fn begin_under_rebuild(&mut self) {
        self.w.under.begin_rebuild_boxes();
    }
    pub fn under_rebuild_step(&mut self, work: u32) -> bool {
        self.w.under.rebuild_step(work as usize)
    }

    /// Static boxes added by the game (facility fronts, gates, fences): x, z, yaw, half
    /// width, half depth, height each.
    pub fn add_obstacles(&mut self, b: &[f32]) {
        self.w.add_obstacles(b);
    }

    /// The player and the camera pass through the walls of the building round (x, z) (World::open_building).
    pub fn open_building(&mut self, x: f32, z: f32) -> bool {
        self.w.open_building([x, z])
    }

    /// Hand over the university campuses (the `flat` of <region>.campus.json): returns the
    /// building chunks to mesh again (World::set_campus).
    pub fn set_campus(&mut self, flat: &[f32]) -> Vec<u32> {
        self.w.set_campus(flat)
    }

    /// Buildings the client builds by hand (x, z of a point in each): no signs or roof things of the
    /// map's (World::clear_buildings; once, after settle_signs).
    pub fn clear_buildings(&mut self, pts: &[f32]) {
        self.w.clear_buildings(pts);
    }

    /// Whether `facade_cell` and `wall_roads` give the cleared buildings too (World::whole): for the
    /// layers that draw the walls, until `hide_buildings`.
    pub fn facade_whole(&mut self, on: bool) {
        self.w.whole = on;
    }

    /// The same, once they stand: the map's own are no longer drawn. Returns the building chunks to
    /// mesh again (World::hide_buildings).
    pub fn hide_buildings(&mut self, pts: &[f32]) -> Vec<u32> {
        self.w.hide_buildings(pts)
    }

    /// The map's own are drawn again (World::show_buildings).
    pub fn show_buildings(&mut self, pts: &[f32]) -> Vec<u32> {
        self.w.show_buildings(pts)
    }

    /// Hand over the apartment complexes (the `flat` of <region>.complexes.json): returns the
    /// building chunks to mesh again (World::set_complexes).
    pub fn set_complexes(&mut self, flat: &[f32]) -> Vec<u32> {
        self.w.set_complexes(flat)
    }

    /// Hand over the use sites' facade types (the `restyle` of <region>.uses.json): returns the
    /// building chunks to mesh again (World::set_uses).
    pub fn set_uses(&mut self, flat: &[f32]) -> Vec<u32> {
        self.w.set_uses(flat)
    }

    /// Lay out complex i (World::complex_layout): items, 8 floats each; the ground classes
    /// follow from complex_ground.
    pub fn complex_layout(&mut self, i: u32) -> Vec<f32> {
        self.w.complex_layout(i as usize)
    }

    /// The ground raster of the complex laid out last: [x0, z0, cell, w, h].
    pub fn complex_ground_frame(&self) -> Vec<f32> {
        self.w.cx_grid.as_ref().map_or(Vec::new(), |g| vec![g.x0, g.z0, g.cell, g.w as f32, g.h as f32])
    }

    /// Its classes, w x h bytes row by row (crate::complex::ground).
    pub fn complex_ground(&self) -> Vec<u8> {
        self.w.cx_grid.as_ref().map_or(Vec::new(), |g| g.v.clone())
    }

    /// Moving vehicles for player collision: x, z, yaw, half width, half length per car.
    pub fn set_movers(&mut self, a: &[f32]) {
        self.w.movers.clear();
        self.w.movers.extend_from_slice(a);
    }

    pub fn underground(&self) -> bool {
        self.w.underground
    }

    /// Street stairs lead down once the station is drawn.
    /// Player vehicle against the station: [x, z, y, underground] (see World::vehicle_under).
    pub fn vehicle_under(&mut self, px: f32, pz: f32, x: f32, z: f32, y: f32, r: f32) -> Vec<f32> {
        let o = self.w.vehicle_under([px, pz], [x, z], y, r);
        self.w.player.state[1] = o[2];
        o.to_vec()
    }

    /// Jump / vault state from JS: feet height above the ground, and whether airborne.
    /// `vx, vz`: velocity forced during a vault or roll (0, 0 = none).
    pub fn set_player_air(&mut self, lift: f32, air: bool, vx: f32, vz: f32) {
        self.w.player.lift = lift;
        self.w.player.air = air;
        self.w.player.push = [vx, vz];
    }

    /// The player's standing height above the pavement (a roof, a car's roof: web/src/play/climb.ts).
    pub fn set_player_floor(&mut self, h: f32) {
        self.w.floor = h;
    }

    /// Footprints near (x, z) that can be stood on (kta_core::climb): per surface [kind, tag,
    /// top, n, x0, z0, ..].
    pub fn surfaces_near(&self, x: f32, z: f32, r: f32, max_top: f32) -> Vec<f32> {
        self.w.surfaces_near([x, z], r, max_top)
    }

    /// Doorways in building walls the player walks through (x0, z0, x1, z1, head height each, on
    /// the wall line): the street shops' doors (web/src/play/stores.ts). Replaces the last set.
    pub fn set_wall_gaps(&mut self, g: &[f32]) {
        self.w.grid.gaps = g.chunks_exact(5).map(|c| ([[c[0], c[1]], [c[2], c[3]]], c[4])).collect();
    }

    /// Sprint build-up 0..1.
    pub fn player_boost(&self) -> f32 {
        self.w.player.boost
    }

    pub fn set_under_enabled(&mut self, on: bool) {
        self.w.under_enabled = on;
    }

    /// Put the player on a station floor (debug teleport): false if no floor is there.
    pub fn place_under(&mut self, x: f32, z: f32, y: f32) -> bool {
        match self.w.under.floor([x, z], y) {
            Some(f) => {
                self.w.underground = true;
                self.w.on_level = false;
                self.w.player.state[0] = x;
                self.w.player.state[1] = f;
                self.w.player.state[2] = z;
                true
            }
            None => false,
        }
    }

    /// Ceiling height above the player while underground (camera clamp).
    pub fn under_ceiling(&self, x: f32, z: f32, y: f32) -> f32 {
        self.w.under.ceiling([x, z], y)
    }

    /// Point features (signals, crossings): x, z, kind.
    pub fn nodes(&self) -> Vec<f32> {
        self.w.map.nodes.iter().flat_map(|n| [n.x, n.z, n.kind as f32]).collect()
    }

    pub fn free_meshes(&mut self) {
        self.w.free_meshes();
    }

    /// Moves when buildings' looks change after loading (uses, complexes, campuses): layers that
    /// read `facade_cell` before read it again.
    pub fn looks_rev(&self) -> u32 {
        self.w.looks_rev
    }

    /// The lists set_complexes, set_uses and set_campus get later, before the signs are read
    /// (World::settle_signs).
    pub fn settle_signs(&mut self, complexes: &[f32], uses: &[f32], campus: &[f32]) {
        self.w.settle_signs(complexes, uses, campus);
    }

    /// The street each wall of `facade_cell` faces (3 main road, 4 back street, 0 none), and in
    /// bits 3-4 what may hang on its building (0 free, 1 nothing, 2 the map's ground-floor signs;
    /// see World::wall_roads).
    pub fn wall_roads(&self, cx: i32, cz: i32) -> Vec<u8> {
        self.w.wall_roads(cx, cz)
    }

    /// Buildings of one streaming cell for the facade kit (see World::facade_cell).
    pub fn facade_cell(&self, cx: i32, cz: i32) -> Vec<f32> {
        self.w.facade_cell(cx, cz)
    }

    /// The buildings of the cell put together of more than one block or kind of wall
    /// (kta_core::World::masses).
    pub fn masses(&self, cx: i32, cz: i32) -> Vec<f32> {
        self.w.masses(cx, cz)
    }

    /// Make the alley clutter of a quality tier solid (call once, at start).
    pub fn set_kit_density(&mut self, density: f32) {
        self.w.set_kit_density(density);
    }

    pub fn building_count(&self) -> u32 {
        self.w.map.buildings.len() as u32
    }

    /// Buildings lifted over a road (kta_core::overroad): per building [points, piers, height,
    /// underside, x, z ..., pier x, z ...].
    pub fn lifted(&self) -> Vec<f32> {
        let mut o = Vec::new();
        for l in &self.w.lifted {
            o.extend([l.pts.len() as f32, l.piers.len() as f32, l.height, l.base]);
            o.extend(l.pts.iter().flatten());
            o.extend(l.piers.iter().flatten());
        }
        o
    }

    /// Passages under buildings (kta_core::passage), for render/passages.ts: per passage [corners
    /// n, posts, height, soffit over the pad, pad, facade seed low bits], n x (x, z, edge kind), posts x (x, z).
    pub fn passages(&self) -> Vec<f32> {
        let mut o = Vec::new();
        for (i, p) in self.w.map.passages.iter().enumerate() {
            let (kinds, posts) = kta_core::passage::edges(&self.w.map, i);
            let pad = self.w.passage_pads.get(i).copied().unwrap_or(0.0);
            o.extend([p.b.pts.len() as f32, posts.len() as f32, p.b.height.max(3.0), self.w.passage_soffit(i), pad, (p.b.seed & 0xff) as f32]);
            for (q, k) in p.b.pts.iter().zip(kinds) {
                o.extend([q[0], q[1], k as f32]);
            }
            o.extend(posts.iter().flatten());
        }
        o
    }

    /// Exits of elevated stations, whose stairs climb (kta_core::subway, the station's own spaces
    /// and render/aboveground.ts draw them; entrance.ts leaves them out): entrance index, the
    /// way the flights run up, the concourse floor they reach, the switchback's side.
    pub fn up_exits(&self) -> Vec<f32> {
        self.w.map.up_exits.iter().flat_map(|u| [u.i as f32, u.yaw, u.y, u.turn]).collect()
    }

    /// Half the width of each entrance's opening in the pavement, in the order of `entrances`.
    pub fn entrance_halves(&self) -> Vec<f32> {
        (0..self.w.map.entrances.len()).map(|i| self.w.map.exit_half(i)).collect()
    }

    /// Flattened entrances: x, z, yaw, exit_no.
    pub fn entrances(&self) -> Vec<f32> {
        self.w.map.entrances.iter().flat_map(|e| [e.x, e.z, e.yaw, e.exit_no as f32]).collect()
    }

    /// Flattened signs: x, y, z, yaw, w, h, label, flags (bit 0 vertical, bits 1-3 mount).
    pub fn signs(&self) -> Vec<f32> {
        self.w
            .map
            .signs
            .iter()
            .flat_map(|s| [s.x, s.y, s.z, s.yaw, s.w, s.h, s.label as f32, (s.vertical as u8 | s.mount << 1) as f32])
            .collect()
    }

    /// Footprints for the minimap: n, x0, z0, x1, z1, ... per building.
    pub fn minimap_buildings(&self) -> Vec<f32> {
        let mut o = Vec::new();
        for b in &self.w.map.buildings {
            o.push(b.pts.len() as f32);
            for p in &b.pts {
                o.push(p[0]);
                o.push(p[1]);
            }
        }
        o
    }

    /// Building heights (m), in the order of `minimap_buildings`.
    pub fn building_heights(&self) -> Vec<f32> {
        self.w.map.buildings.iter().map(|b| b.height).collect()
    }

    /// Roadside barriers (kta_core::roadside): per line kind (1 guardrail, 2 concrete barrier,
    /// 3 noise wall), side, n, then n (x, z) pairs.
    pub fn roadside(&self) -> Vec<f32> {
        kta_core::roadside::flatten(&self.w.barriers)
    }

    /// Roads off the ground (kta_core::roadlevel): per way (road index, or road count + tunnel
    /// index) half width, n, then n (x, y, z): the solved height profile.
    pub fn road_levels(&self) -> Vec<f32> {
        self.w.map.levels.as_ref().map_or_else(Vec::new, |l| l.flatten())
    }

    /// Lane marking decals of streaming cell (cx, cz): x, y, z, yaw, width, length, tile, seed
    /// (kta_core::lanes).
    pub fn lane_marks_cell(&self, cx: i32, cz: i32) -> Vec<f32> {
        self.w.lane_marks_cell(cx, cz)
    }

    /// The street-name plates and speed limits on the signal masts (kta_core::streetsigns::PLATE
    /// floats each), and the direction boards (BOARD floats each).
    pub fn street_plates(&self) -> Vec<f32> {
        self.w.street_signs().plates
    }

    pub fn direction_boards(&self) -> Vec<f32> {
        self.w.street_signs().boards
    }

    /// Streaming cell size of `lane_marks_cell` (m).
    pub fn lane_cell_size(&self) -> f32 {
        kta_core::stream::CELL
    }

    /// Lane plan per road (the order of `minimap_roads`): lanes forward, lanes backward, lane
    /// width, centre gap, edge margin (5 each; zeros on roads without painted lanes).
    pub fn lane_plan(&self) -> Vec<f32> {
        (0..self.w.map.roads.len())
            .flat_map(|i| {
                if kta_core::lanes::marked(self.w.map.roads[i].kind) {
                    let p = kta_core::lanes::plan(&self.w.map, i);
                    [p.fwd as f32, p.back as f32, p.lane_w, p.gap, p.margin]
                } else {
                    [0.0; 5]
                }
            })
            .collect()
    }

    /// Number of roads (way indices from here on in `road_levels` are tunnels).
    pub fn road_count(&self) -> u32 {
        self.w.map.roads.len() as u32
    }

    /// Tunnels: per tunnel kind, width, layer, n, then n (x, z).
    pub fn tunnels(&self) -> Vec<f32> {
        let mut o = Vec::new();
        for t in &self.w.map.tunnels {
            o.extend_from_slice(&[t.kind as f32, t.width, t.layer as f32, t.pts.len() as f32]);
            for p in &t.pts {
                o.extend_from_slice(p);
            }
        }
        o
    }

    /// Edge walls of the roads off the ground: per run way, side, n, then n (x, y, z) with y the
    /// road surface there (parapet on a deck, retaining wall of a ramp or cutting).
    pub fn level_walls(&self) -> Vec<f32> {
        kta_core::roadlevel::Levels::flatten_walls(&self.w.levels.walls)
    }

    /// The tunnels' names, a line each (empty: none).
    pub fn tunnel_names(&self) -> String {
        self.w.map.tunnels.iter().map(|t| self.w.map.name(t.name)).collect::<Vec<_>>().join("\n")
    }

    /// Footways that go straight over an open cutting: from x, z, to x, z, half width.
    pub fn foot_slabs(&self) -> Vec<f32> {
        self.w.map.levels.as_ref().map_or_else(Vec::new, |l| l.slabs.iter().flat_map(|s| [s.0[0], s.0[1], s.1[0], s.1[1], s.2]).collect())
    }

    /// Where the tunnels are too shallow for a roof and lie open: way, from, to (m along) each.
    pub fn tunnel_open(&self) -> Vec<f32> {
        self.w.open_cuts.runs.iter().flat_map(|r| [r.0 as f32, r.1, r.2]).collect()
    }

    /// Piers under the open decks: x, z, direction x, z, deck half width, deck height (6 each).
    /// Not those of the bridges over the river (`river_piers`).
    pub fn level_piers(&self) -> Vec<f32> {
        self.w.levels.piers.iter().filter(|p| !p.river).flat_map(|p| [p.p[0], p.p[1], p.dir[0], p.dir[1], p.half, p.h]).collect()
    }

    /// As `level_piers`, under the bridges across the Han (also where they would stand in the water).
    pub fn river_piers(&self) -> Vec<f32> {
        self.w.levels.piers.iter().filter(|p| p.river).flat_map(|p| [p.p[0], p.p[1], p.dir[0], p.dir[1], p.half, p.h]).collect()
    }

    /// Roads that are walks on a deck of their own (kta_core::skywalk).
    pub fn sky_ways(&self) -> Vec<u32> {
        self.w.map.levels.as_ref().map_or_else(Vec::new, |l| (0..l.nr as u32).filter(|&i| l.sky[i as usize]).collect())
    }

    /// The roads that are bridges across the Han off the ground (kta_core::riverdeck), by index:
    /// render/hanriver.ts builds them.
    pub fn river_decks(&self) -> Vec<u32> {
        self.w.map.levels.as_ref().map_or_else(Vec::new, |l| (0..l.nr as u32).filter(|&i| l.deck[i as usize]).collect())
    }

    /// Surface and elevated railway tracks (kta_core::railway): per track kind, n, width, flags,
    /// point count, then x, rail level, z, deck (1: a road passes under) per point.
    pub fn rail_tracks(&self) -> Vec<f32> {
        self.w.levels.rail.as_ref().map_or(Vec::new(), |r| r.flatten_tracks(&self.w.map))
    }

    /// Railway fences and walls: per fence kind (0 mesh, 1 noise wall, 2 retaining wall), side,
    /// point count, then x, y, z per point.
    pub fn rail_fences(&self) -> Vec<f32> {
        self.w.levels.rail.as_ref().map_or(Vec::new(), |r| r.flatten_fences())
    }

    /// Viaduct piers: x, z, direction x, z, deck half width, rail level (6 each).
    pub fn rail_piers(&self) -> Vec<f32> {
        self.w.levels.rail.as_ref().map_or(Vec::new(), |r| r.flatten_piers())
    }

    /// Level crossings: x, z, kind, track direction x, z, road direction x, z, road half width,
    /// reach of its tracks from the centre (9 each; kta_core::data::xing).
    pub fn rail_crossings(&self) -> Vec<f32> {
        kta_core::railway::crossings(&self.w.map)
    }

    /// Surface of the road off the ground under (x, z) nearest height y (within tol), else NaN.
    pub fn level_y(&self, x: f32, z: f32, y: f32, tol: f32) -> f32 {
        self.w.level_y([x, z], y, tol).unwrap_or(f32::NAN)
    }

    /// A vehicle moving on (or onto) a road off the ground: [x, z, y, on] (World::vehicle_deck).
    pub fn vehicle_deck(&self, x0: f32, z0: f32, x1: f32, z1: f32, y: f32, r: f32) -> Vec<f32> {
        self.w.vehicle_deck([x0, z0], [x1, z1], y, r).to_vec()
    }

    /// The player walks a ramp, deck or cutting.
    pub fn on_level(&self) -> bool {
        self.w.on_level
    }

    /// Per road (the order of `minimap_roads`): flags (kta_core::data::ext), layer, tagged lanes,
    /// edge byte, four bytes each.
    pub fn road_ext(&self) -> Vec<u8> {
        (0..self.w.map.roads.len()).flat_map(|i| {
            let e = self.w.map.ext(i);
            [e.flags, e.layer as u8, e.lanes, e.edge]
        }).collect()
    }

    /// Roads for the minimap: n, kind, width, x0, z0, ... per road.
    pub fn minimap_roads(&self) -> Vec<f32> {
        let mut o = Vec::new();
        for r in &self.w.map.roads {
            o.push(r.pts.len() as f32);
            o.push(r.kind as f32);
            o.push(r.width);
            for p in &r.pts {
                o.push(p[0]);
                o.push(p[1]);
            }
        }
        o
    }

    pub fn spawn(&mut self, x: f32, z: f32) {
        self.w.spawn(x, z);
    }

    /// Put the player on the floor under height `y` at (x, z), on its level (kta_core::level): 0 the
    /// street, 1 a station, 2 a road off the ground. Returns the level.
    pub fn spawn_at(&mut self, x: f32, z: f32, y: f32) -> u8 {
        self.w.spawn_at(x, z, y)
    }

    /// The level the player is on (see spawn_at).
    pub fn player_level(&self) -> u8 {
        self.w.player_level()
    }

    /// The player carried by what he drives, at its height (instead of place_player).
    pub fn carry_player(&mut self, x: f32, z: f32, y: f32, yaw: f32, speed: f32) {
        self.w.carry_player(x, z, y, yaw, speed);
    }

    /// A body of radius r with its feet at y: [x, z, floor, level], out of its own level's walls.
    pub fn stand(&self, x: f32, z: f32, y: f32, r: f32) -> Vec<f32> {
        let (p, f, k) = self.w.stand([x, z], y, r);
        vec![p[0], p[1], f, k as f32]
    }

    /// The floor something at height y over (x, z) stands on or lands on.
    pub fn floor_under(&self, x: f32, z: f32, y: f32) -> f32 {
        self.w.floor_under([x, z], y).0
    }

    /// Driving: the core stops moving the player itself (see place_player).
    pub fn set_driving(&mut self, on: bool) {
        self.w.driving = on;
    }

    pub fn place_player(&mut self, x: f32, z: f32, yaw: f32, speed: f32) {
        self.w.place_player(x, z, yaw, speed);
    }

    /// The player carried into a frame turned by `a` (rad): turn the velocity with it
    /// (walking on and off a subway car, whose inside is simulated in its own room).
    pub fn turn_player(&mut self, a: f32) {
        self.w.player.turn_frame(a);
    }

    /// A body part underground (ragdolls): [x, z] pushed out of the station walls at height y,
    /// and the floor there nearest y (NaN: no station space).
    pub fn under_point(&self, x: f32, z: f32, y: f32, r: f32) -> Vec<f32> {
        self.w.under_point(x, z, y, r).to_vec()
    }

    /// Circle pushed out of building walls: [x, z].
    pub fn resolve_circle(&self, x: f32, z: f32, r: f32) -> Vec<f32> {
        self.w.resolve_circle(x, z, r).to_vec()
    }

    /// What a circle at (x, z) cuts deepest into: [kind, depth, normal x, normal z]; kind 0 none,
    /// 1 wall, 2 light box, 3 parked car, 4 street furniture, 5 alley clutter, 6 added box.
    pub fn contact_at(&self, x: f32, z: f32, r: f32) -> Vec<f32> {
        self.w.contact_at(x, z, r).to_vec()
    }

    /// Which of the points (x, z pairs) lie under a building (1) and which do not.
    pub fn roofed(&self, xz: &[f32]) -> Vec<u8> {
        self.w.map.roofed(xz)
    }

    /// Remove a parked car's collision footprint (it is being driven away). Returns edges dropped.
    pub fn clear_footprint(&mut self, x: f32, z: f32, r: f32) -> u32 {
        self.w.clear_footprint(x, z, r)
    }

    pub fn park_pedestrian(&mut self, i: u32, secs: f32) {
        self.w.park_pedestrian(i as usize, secs);
    }

    pub fn scare_pedestrians(&mut self, x: f32, z: f32, r: f32, secs: f32) -> u32 {
        self.w.scare_pedestrians(x, z, r, secs) as u32
    }

    pub fn step(&mut self, dt: f32, bits: u32, fx: f32, fz: f32) {
        self.w.step(dt, bits, [fx, fz]);
    }

    /// Camera collision: free fraction of target -> camera (1 = clear).
    pub fn camera_clear(&self, tx: f32, ty: f32, tz: f32, cx: f32, cy: f32, cz: f32) -> f32 {
        self.w.camera_clear([tx, ty, tz], [cx, cy, cz])
    }

    /// Heights of the streams' beds, terraces and slopes at points x, z .. (NaN outside every
    /// channel); the stairs along the walls count when `stairs`.
    pub fn stream_heights(&self, xz: &[f32], stairs: bool) -> Vec<f32> {
        self.w.stream_heights(xz, stairs)
    }

    /// Sections a..=b of stream `k`, 45 numbers each (kta_core::channel `sections`).
    pub fn stream_sections(&self, k: u32, a: u32, b: u32) -> Vec<f32> {
        self.w.map.streams.as_ref().map_or(Vec::new(), |c| c.sections(k as usize, a as usize, b as usize, self.w.map.land.as_deref()))
    }

    /// The openings of the segments in `on` as a cut mask (kta_core::channel `mask`).
    pub fn stream_mask(&self, x0: f32, z0: f32, n: u32, cell: f32, range: f32, on: &[u32]) -> Vec<u8> {
        self.w.map.streams.as_ref().map_or(Vec::new(), |c| c.mask(x0, z0, n as usize, cell, range, on))
    }

    /// The streams' parapets: style (0 along an opening, 1 along a deck), points, then x, z each.
    pub fn stream_parapets(&self) -> Vec<f32> {
        let mut o = Vec::new();
        for (k, p) in self.w.map.streams.iter().flat_map(|c| &c.parapets) {
            o.extend([*k as f32, p.len() as f32]);
            o.extend(p.iter().flatten());
        }
        o
    }

    /// Columns in the channels: x, z, yaw, half x, half z, top y, kind (0 under an overhanging
    /// street, 1 a road deck, 2 a footbridge, 3 a railway, 4 the foot of a viaduct pier or a wall of a
    /// station's shaft, 5 that shaft's lid).
    pub fn stream_columns(&self) -> Vec<f32> {
        let mut o = Vec::new();
        if let Some(c) = &self.w.map.streams {
            o.extend(c.columns.iter().flatten());
            for f in &c.feet {
                o.extend(f);
                o.extend([0.3, 4.0]);
            }
        }
        o
    }

    /// No ground at street level here: over an open channel, off its decks.
    pub fn stream_void(&self, x: f32, z: f32) -> bool {
        self.w.map.streams.as_ref().is_some_and(|c| c.void([x, z]))
    }

    /// The trees on the floor of the wide valleys: x, z, height, kind (0 willow, 1 poplar), 0..1 each.
    pub fn stream_trees(&self) -> Vec<f32> {
        self.w.map.streams.iter().flat_map(|c| c.trees.iter().flatten().copied()).collect()
    }

    /// For points x, z ..: 1 over a stream's opening or an underpass's open cutting, or within `pad` m
    /// of its edge (bridges over it count).
    pub fn stream_over(&self, xz: &[f32], pad: f32) -> Vec<u8> {
        let c = self.w.map.streams.as_ref();
        xz.chunks_exact(2).map(|p| (c.is_some_and(|c| c.in_opening([p[0], p[1]], -pad)) || self.w.open_cuts.over([p[0], p[1]], pad)) as u8).collect()
    }

    /// For points x, z ..: 1 over an underpass's open cutting or within `pad` m of its edge.
    pub fn tunnel_over(&self, xz: &[f32], pad: f32) -> Vec<u8> {
        xz.chunks_exact(2).map(|p| self.w.open_cuts.over([p[0], p[1]], pad) as u8).collect()
    }

    /// Depth of the stream's water at (x, z) (0: dry, or no stream).
    pub fn stream_wade(&self, x: f32, z: f32) -> f32 {
        self.w.map.streams.as_ref().map_or(0.0, |c| c.wade([x, z], self.w.map.land.as_deref()))
    }

    /// How far the player fell into a channel since the last call (m, 0: no landing).
    pub fn take_fall(&mut self) -> f32 {
        self.w.take_fall()
    }

    /// Pointer to 6 floats: x, y, z, yaw, speed, phase.
    pub fn player_ptr(&self) -> u32 {
        ptr(&self.w.player.state)
    }

    /// Pointer to 4 floats per pedestrian: x, z, yaw, phase.
    pub fn crowd_ptr(&self) -> u32 {
        ptr(&self.w.crowd.out)
    }

    /// Number of pedestrians out on the street (the first `n` of the crowd).
    pub fn set_crowd_active(&mut self, n: u32) {
        self.w.crowd.set_active(n as usize);
    }

    /// How crowded this street gets against an ordinary one (Crowd::set_press).
    pub fn set_crowd_press(&mut self, k: f32) {
        self.w.crowd.set_press(k);
    }

    /// Office blocks (of `h` m and more) with a corner within `r` m of a point.
    pub fn offices_near(&self, x: f32, z: f32, r: f32, h: f32) -> u32 {
        let near = |p: &[f32; 2]| (p[0] - x).abs() < r && (p[1] - z).abs() < r;
        self.w.map.buildings.iter().filter(|b| b.kind == kta_core::data::kind::OFFICE && b.height >= h && b.pts.iter().any(near)).count() as u32
    }

    /// Doors pedestrians go in at: [x, z, kind] triples (0 shop, 1 subway stair top).
    pub fn crowd_set_doors(&mut self, d: &[f32]) {
        let doors = d.chunks_exact(3).map(|c| kta_core::sim::Door { p: [c[0], c[1]], kind: c[2] as u8 }).collect();
        self.w.crowd.set_doors(doors);
    }

    /// What the crowd did since the last call: [agent, kind, x, z] per event (kind 1: went down a
    /// subway stair at x, z).
    pub fn crowd_events(&mut self) -> Vec<f32> {
        std::mem::take(&mut self.w.crowd.events)
    }

    /// Take a pedestrian out of sight off the street for the station's walkers (-1: none).
    pub fn crowd_borrow(&mut self) -> i32 {
        self.w.crowd.borrow()
    }

    /// A pedestrian off the street (borrowed, or gone down a stair) comes up at (x, z).
    pub fn crowd_emerge(&mut self, i: u32, x: f32, z: f32) {
        self.w.crowd.emerge(i as usize, [x, z]);
    }

    /// A pedestrian off the street will come back out of sight later instead.
    pub fn crowd_release(&mut self, i: u32) {
        self.w.crowd.release(i as usize);
    }

    /// Pace factors per pedestrian (same order as the crowd).
    pub fn set_crowd_speeds(&mut self, f: &[f32]) {
        for (i, v) in f.iter().enumerate() {
            self.w.crowd.scale_speed(i, *v);
        }
    }

    /// Places to sit on the street (sim/seats.ts): x, z, yaw each; how likely people are to sit
    /// down (0..1, the weather); who can be drawn seated (0/1 each).
    pub fn set_seats(&mut self, s: &[f32]) {
        self.w.crowd.set_seats(s);
    }

    /// Places to stand with others (sim/gather.ts): x, z, yaw, way in x, z, company, kind, seconds
    /// each; the circles passers-by walk round (x, z, radius each).
    pub fn set_gather(&mut self, s: &[f32], circles: &[f32]) {
        self.w.crowd.set_gather(s, circles);
    }

    /// Who stands at one: agent, kind, place, company each.
    pub fn crowd_gathered(&self) -> Vec<f32> {
        self.w.crowd.gathered()
    }

    pub fn set_crowd_rest(&mut self, k: f32) {
        self.w.crowd.rest = k;
    }

    pub fn set_crowd_sitters(&mut self, s: &[u8]) {
        self.w.crowd.sitters.clear();
        self.w.crowd.sitters.extend(s.iter().map(|&b| b != 0));
    }

    /// Debug: who sits: agent, x, z, heading, seconds left each; how many sat down since the start.
    pub fn crowd_seated(&self) -> Vec<f32> {
        self.w.crowd.seated()
    }

    pub fn crowd_sat(&self) -> u32 {
        self.w.crowd.sat
    }

    /// The child `i` is out with the grown-up `l` from now on (false: one of them has company).
    pub fn pair_child(&mut self, i: u32, l: u32) -> bool {
        self.w.crowd.pair_child(i as usize, l as usize)
    }

    /// The walls the collision grid can tell again go out of the state a build keeps, and come back at the start
    /// (kta_core::sim::SegGrid::fold). True: `unfold` must follow.
    pub fn fold(&mut self) -> bool {
        self.w.fold()
    }
    pub fn unfold(&mut self) {
        self.w.unfold();
    }

    /// Keep the first `n` people only (kta_core::sim::Crowd::keep), before the first step.
    pub fn keep_crowd(&mut self, n: u32) {
        self.w.keep_crowd(n as usize);
    }

    pub fn crowd_count(&self) -> u32 {
        self.w.crowd.len() as u32
    }

    /// What each pedestrian is doing (one byte each, kta_core::sim::STAND_* | IN_GROUP | JOGGING
    /// | GROUP_LEAD), same order as the crowd.
    pub fn crowd_info_ptr(&self) -> u32 {
        ptr(&self.w.crowd.info)
    }

    /// The junction signals' clock in seconds (render/signals.ts), every frame before `step`:
    /// people cross by the lamps as they are drawn.
    pub fn set_signal_clock(&mut self, t: f32) {
        self.w.crowd.clock = t;
    }

    /// Where the moving vehicles go for the crowd to look at before crossing (7 numbers each:
    /// x, z, sin and cos of the heading, speed, half width, half length), then how many there are.
    pub fn crowd_cars_ptr(&self) -> u32 {
        ptr(&self.w.crowd.cars)
    }

    pub fn set_crowd_cars(&mut self, n: u32) {
        self.w.crowd.ncars = (n as usize).min(kta_core::sim::cross::MAX_CARS);
    }

    /// The painted crossings from kerb to kerb, 9 numbers each: both ends (x, z), half the painted
    /// length, signal site (-1: a zebra without signals), group of the road crossed, road kind,
    /// width of roadway.
    pub fn crossings(&self) -> Vec<f32> {
        let Some(s) = self.w.crowd.streets() else { return Vec::new() };
        s.list.iter().flat_map(|c| [c.e[0][0], c.e[0][1], c.e[1][0], c.e[1][1], c.hl, c.site as f32, c.group as f32, c.kind as f32, c.width]).collect()
    }

    /// People on the crossings after the last step, 5 numbers each: crossing, x, z, velocity x, z.
    pub fn crossing_users_ptr(&self) -> u32 {
        ptr(&self.w.crowd.users)
    }

    pub fn crossing_users(&self) -> u32 {
        self.w.crowd.nusers as u32
    }

    /// Debug: crossings begun on green, in the flashing seconds, on red, of those on purpose, at
    /// zebras without signals; still on the road at red; trips, turned back; waits, their seconds.
    pub fn crossing_tally(&self) -> Vec<f32> {
        let t = &self.w.crowd.tally;
        vec![t.green as f32, t.flash as f32, t.red as f32, t.jay as f32, t.zebra as f32, t.late as f32, t.trips as f32, t.back as f32, t.waits as f32, t.wait_s]
    }

    /// Debug: who waits at which crossing end: crossing * 2 + side, x, z each.
    pub fn crossing_waiting(&self) -> Vec<f32> {
        self.w.crowd.waiting()
    }

    /// Debug: seconds of walk time left by the core's own clock (as `Signals.walkLeft`).
    pub fn walk_left(&self, site: i32, group: i32) -> f32 {
        kta_core::crossing::signal::walk_left(self.w.crowd.clock, site, group)
    }

    /// Hour of the day for the crowd (runners come out mornings and evenings).
    pub fn set_crowd_hour(&mut self, h: f32) {
        self.w.crowd.set_hour(h);
    }

    /// Prop cells that may hold something: flattened (cx, cz, 0). Cell size is 128 m.
    pub fn prop_cells(&self) -> Vec<i32> {
        self.w.props.cell_list()
    }

    /// Primitives in the prop cells built so far.
    pub fn prop_count(&self) -> u32 {
        self.w.props.prim_count as u32
    }

    /// Build one prop cell (placed on demand, see World::prop_cell) into the reused scratch mesh.
    /// Returns [pos_ptr, pos_len, nrm_ptr, nrm_len, col_ptr, col_len, idx_ptr, idx_len, pad_ptr,
    /// pad_len] (pad: two floats a vertex, none where nothing stands on a building's pad).
    pub fn build_prop_cell(&mut self, cx: i32, cz: i32) -> Vec<u32> {
        self.w.build_prop_cell(cx, cz);
        let m = &self.w.props.scratch;
        vec![ptr(&m.pos), m.pos.len() as u32, ptr(&m.nrm), m.nrm.len() as u32, ptr(&m.col), m.col.len() as u32, ptr(&m.idx), m.idx.len() as u32, ptr(&m.pad), m.pad.len() as u32]
    }

    /// Model instances of one prop cell: model, x, y, z, yaw, sx, sy, sz per instance.
    pub fn prop_cell_instances(&mut self, cx: i32, cz: i32) -> Vec<f32> {
        self.w.prop_cell_instances(cx, cz)
    }

    /// Parked vehicles: x, z, yaw, type, paint seed per car.
    pub fn parked_cars(&self) -> Vec<f32> {
        self.w.props.parked.clone()
    }

    /// Overhead wire spans, handed over once (the core keeps none afterwards): ax, ay, az, bx,
    /// by, bz, sag, segments per span; the client draws each as `segments` straight pieces
    /// sagging by `sag` at mid-span.
    pub fn take_wire_spans(&mut self) -> Vec<f32> {
        self.w.props.take_wire_spans()
    }

    /// Crosswalks: x, z, yaw, width, length.
    pub fn crosswalks(&self) -> Vec<f32> {
        self.w.props.crosswalks.clone()
    }

    /// Street lamp light pools: x, z.
    pub fn lamps(&self) -> Vec<f32> {
        self.w.props.lamps.clone()
    }

    /// [pos_ptr, pos_len, alpha_ptr, alpha_len, idx_ptr, idx_len] for ground contact shadows.
    pub fn skirt_desc(&self) -> Vec<u32> {
        let s = &self.w.skirt;
        vec![ptr(&s.0), s.0.len() as u32, ptr(&s.1), s.1.len() as u32, ptr(&s.2), s.2.len() as u32]
    }

    /// [pos_ptr, pos_len, alpha_ptr, alpha_len, idx_ptr, idx_len] for night light spill.
    pub fn spill_desc(&self) -> Vec<u32> {
        let s = &self.w.spill;
        vec![ptr(&s.0), s.0.len() as u32, ptr(&s.1), s.1.len() as u32, ptr(&s.2), s.2.len() as u32]
    }
}

// ------------------------------------------------------------------ bystanders and passengers (kta_core::folk)

/// What a bystander does when someone attacks people: 0 flee, 1 freeze, 2 film, 3 call 112,
/// 4 step in to fight, 5 tackle a gunman from behind. `decade` 0 child .. 7 seventies; `build` 0
/// adult, 1 young, 2 heavy, 3 old, 4 child; `weapon` 0 fists, 1 stun gun, 2 gas gun, 3 gun, 4 blast.
#[wasm_bindgen]
#[allow(clippy::too_many_arguments)]
pub fn resist_role(male: bool, decade: u8, build: u8, dist: f32, behind: bool, allies: u32, fighters: u32, weapon: u8, reloading: bool, down: bool, confined: bool, u: f32, v: f32) -> u8 {
    use kta_core::folk::{resist_role, Bystander, Scene};
    resist_role(&Bystander { male, decade, build, dist, behind }, &Scene { allies, fighters, weapon, reloading, down, confined }, u, v)
}

/// Standing places in a subway car: x, z, facing per slot, in the order people take them.
#[wasm_bindgen]
pub fn car_slots() -> Vec<f32> {
    kta_core::folk::car_slots().into_iter().flatten().collect()
}

/// A free standing place (index into car_slots) at least `gap` m from every (x, z) in `taken`, or -1.
#[wasm_bindgen]
pub fn car_pick_slot(taken: &[f32], gap: f32, u: f32) -> i32 {
    let slots = kta_core::folk::car_slots();
    let t: Vec<[f32; 2]> = taken.chunks_exact(2).map(|c| [c[0], c[1]]).collect();
    kta_core::folk::pick_slot(&slots, &t, gap, u).map(|i| i as i32).unwrap_or(-1)
}

/// The free standing place nearest (x, z) (index into car_slots) at least `gap` m from every
/// (x, z) in `taken`, or -1.
#[wasm_bindgen]
pub fn car_nearest_slot(taken: &[f32], gap: f32, x: f32, z: f32) -> i32 {
    let slots = kta_core::folk::car_slots();
    let t: Vec<[f32; 2]> = taken.chunks_exact(2).map(|c| [c[0], c[1]]).collect();
    kta_core::folk::nearest_slot(&slots, &t, gap, x, z).map(|i| i as i32).unwrap_or(-1)
}
