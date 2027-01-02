/* tslint:disable */
/* eslint-disable */

export class Game {
    free(): void;
    [Symbol.dispose](): void;
    /**
     * Level floors people walk over (kta_core::World::add_decks): x0, z0 ... x3, z3, height each.
     */
    add_decks(flat: Float32Array | number[]): void;
    /**
     * Static boxes added by the game (facility fronts, gates, fences): x, z, yaw, half
     * width, half depth, height each.
     */
    add_obstacles(b: Float32Array | number[]): void;
    /**
     * Shop bays off the concourse walls (see Underground::add_bays); before add_under_boxes.
     */
    add_under_bays(b: Float32Array | number[]): void;
    /**
     * Station furniture made solid (see Underground::add_boxes).
     */
    add_under_boxes(b: Float32Array | number[]): void;
    begin_under_rebuild(): void;
    /**
     * Build one prop cell (placed on demand, see World::prop_cell) into the reused scratch mesh.
     * Returns [pos_ptr, pos_len, nrm_ptr, nrm_len, col_ptr, col_len, idx_ptr, idx_len, pad_ptr,
     * pad_len] (pad: two floats a vertex, none where nothing stands on a building's pad).
     */
    build_prop_cell(cx: number, cz: number): Uint32Array;
    building_count(): number;
    /**
     * Building heights (m), in the order of `minimap_buildings`.
     */
    building_heights(): Float32Array;
    /**
     * Building `i`'s pad (0 while flat).
     */
    building_pad(i: number): number;
    /**
     * Camera collision: free fraction of target -> camera (1 = clear).
     */
    camera_clear(tx: number, ty: number, tz: number, cx: number, cy: number, cz: number): number;
    /**
     * The player carried by what he drives, at its height (instead of place_player).
     */
    carry_player(x: number, z: number, y: number, yaw: number, speed: number): void;
    /**
     * Bounding sphere of chunk `i` (cx, cy, cz, r): known without meshing it.
     */
    chunk_bounds(i: number): Float32Array;
    /**
     * Mesh chunk `i` (far = the distant form) and describe the result, valid until the next call:
     * [pos_ptr, pos_len, nrm_ptr, nrm_len, attr_ptr, attr_len, idx_ptr, idx_len, buildings,
     * pad_ptr, pad_len] (pad: each vertex's building pad, kta_core::terrain; empty when flat)
     */
    chunk_build(i: number, far: boolean): Uint32Array;
    chunk_count(): number;
    /**
     * Buildings the client builds by hand (x, z of a point in each): no signs or roof things of the
     * map's (World::clear_buildings; once, after settle_signs).
     */
    clear_buildings(pts: Float32Array | number[]): void;
    /**
     * Remove a parked car's collision footprint (it is being driven away). Returns edges dropped.
     */
    clear_footprint(x: number, z: number, r: number): number;
    /**
     * Its classes, w x h bytes row by row (crate::complex::ground).
     */
    complex_ground(): Uint8Array;
    /**
     * The ground raster of the complex laid out last: [x0, z0, cell, w, h].
     */
    complex_ground_frame(): Float32Array;
    /**
     * Lay out complex i (World::complex_layout): items, 8 floats each; the ground classes
     * follow from complex_ground.
     */
    complex_layout(i: number): Float32Array;
    /**
     * What a circle at (x, z) cuts deepest into: [kind, depth, normal x, normal z]; kind 0 none,
     * 1 wall, 2 light box, 3 parked car, 4 street furniture, 5 alley clutter, 6 added box.
     */
    contact_at(x: number, z: number, r: number): Float32Array;
    /**
     * Debug: crossings begun on green, in the flashing seconds, on red, of those on purpose, at
     * zebras without signals; still on the road at red; trips, turned back; waits, their seconds.
     */
    crossing_tally(): Float32Array;
    crossing_users(): number;
    /**
     * People on the crossings after the last step, 5 numbers each: crossing, x, z, velocity x, z.
     */
    crossing_users_ptr(): number;
    /**
     * Debug: who waits at which crossing end: crossing * 2 + side, x, z each.
     */
    crossing_waiting(): Float32Array;
    /**
     * The painted crossings from kerb to kerb, 9 numbers each: both ends (x, z), half the painted
     * length, signal site (-1: a zebra without signals), group of the road crossed, road kind,
     * width of roadway.
     */
    crossings(): Float32Array;
    /**
     * Crosswalks: x, z, yaw, width, length.
     */
    crosswalks(): Float32Array;
    /**
     * Take a pedestrian out of sight off the street for the station's walkers (-1: none).
     */
    crowd_borrow(): number;
    /**
     * Where the moving vehicles go for the crowd to look at before crossing (7 numbers each:
     * x, z, sin and cos of the heading, speed, half width, half length), then how many there are.
     */
    crowd_cars_ptr(): number;
    crowd_count(): number;
    /**
     * A pedestrian off the street (borrowed, or gone down a stair) comes up at (x, z).
     */
    crowd_emerge(i: number, x: number, z: number): void;
    /**
     * What the crowd did since the last call: [agent, kind, x, z] per event (kind 1: went down a
     * subway stair at x, z).
     */
    crowd_events(): Float32Array;
    /**
     * Who stands at one: agent, kind, place, company each.
     */
    crowd_gathered(): Float32Array;
    /**
     * What each pedestrian is doing (one byte each, kta_core::sim::STAND_* | IN_GROUP | JOGGING
     * | GROUP_LEAD), same order as the crowd.
     */
    crowd_info_ptr(): number;
    /**
     * Pointer to 4 floats per pedestrian: x, z, yaw, phase.
     */
    crowd_ptr(): number;
    /**
     * A pedestrian off the street will come back out of sight later instead.
     */
    crowd_release(i: number): void;
    crowd_sat(): number;
    /**
     * Debug: who sits: agent, x, z, heading, seconds left each; how many sat down since the start.
     */
    crowd_seated(): Float32Array;
    /**
     * Doors pedestrians go in at: [x, z, kind] triples (0 shop, 1 subway stair top).
     */
    crowd_set_doors(d: Float32Array | number[]): void;
    direction_boards(): Float32Array;
    /**
     * The steps up to entrance halls over falling ground (kta_core::World::door_steps): x, z, nx,
     * nz, half, pad, steps, foot each.
     */
    door_steps(): Float32Array;
    /**
     * Downtown office share per 100 m cell (kta_core::props::Downtown::raster): x0, z0, cell,
     * width, height, then the shares row by row. 0.3 and up is downtown.
     */
    downtown_grid(): Float32Array;
    /**
     * Half the width of each entrance's opening in the pavement, in the order of `entrances`.
     */
    entrance_halves(): Float32Array;
    /**
     * Flattened entrances: x, z, yaw, exit_no.
     */
    entrances(): Float32Array;
    /**
     * Buildings of one streaming cell for the facade kit (see World::facade_cell).
     */
    facade_cell(cx: number, cz: number): Float32Array;
    /**
     * Whether `facade_cell` and `wall_roads` give the cleared buildings too (World::whole): for the
     * layers that draw the walls, until `hide_buildings`.
     */
    facade_whole(on: boolean): void;
    /**
     * The floor something at height y over (x, z) stands on or lands on.
     */
    floor_under(x: number, z: number, y: number): number;
    /**
     * The walls the collision grid can tell again go out of the state a build keeps, and come back at the start
     * (kta_core::sim::SegGrid::fold). True: `unfold` must follow.
     */
    fold(): boolean;
    /**
     * Footways that go straight over an open cutting: from x, z, to x, z, half width.
     */
    foot_slabs(): Float32Array;
    free_meshes(): void;
    ground_cell_size(): number;
    /**
     * Streaming cells with something on the ground (roads, buildings): cx, cz pairs. A cell is
     * kta_core::stream::CELL metres square, cell (cx, cz) starting at (cx, cz) * CELL.
     */
    ground_cells(): Int32Array;
    /**
     * The order to visit points (x, z pairs) in so that each walking-surface cell is built once
     * while setting up (point indices).
     */
    ground_order(xz: Float32Array | number[]): Uint32Array;
    /**
     * Walking-surface height (raised pavements, kerb ramps, bus platforms).
     */
    ground_y(x: number, z: number): number;
    /**
     * Walking-surface heights at many points (x, z pairs), asked in ground-cell order (use it for
     * heights all over the map while setting up: each cell is built once).
     */
    ground_ys(xz: Float32Array | number[]): Float32Array;
    /**
     * The same, once they stand: the map's own are no longer drawn. Returns the building chunks to
     * mesh again (World::hide_buildings).
     */
    hide_buildings(pts: Float32Array | number[]): Uint32Array;
    /**
     * The hillside zone's platforms, treads, paved lanes and humps (kta_core::hill::Hill::layout).
     */
    hill_layout(): Float32Array;
    /**
     * Height of the hillside's platform or tread over the street at (x, z) (0 elsewhere).
     */
    hill_top(x: number, z: number): number;
    /**
     * Keep the first `n` people only (kta_core::sim::Crowd::keep), before the first step.
     */
    keep_crowd(n: number): void;
    /**
     * Street lamp light pools: x, z.
     */
    lamps(): Float32Array;
    /**
     * Streaming cell size of `lane_marks_cell` (m).
     */
    lane_cell_size(): number;
    /**
     * Lane marking decals of streaming cell (cx, cz): x, y, z, yaw, width, length, tile, seed
     * (kta_core::lanes).
     */
    lane_marks_cell(cx: number, cz: number): Float32Array;
    /**
     * Lane plan per road (the order of `minimap_roads`): lanes forward, lanes backward, lane
     * width, centre gap, edge margin (5 each; zeros on roads without painted lanes).
     */
    lane_plan(): Float32Array;
    /**
     * Piers under the open decks: x, z, direction x, z, deck half width, deck height (6 each).
     * Not those of the bridges over the river (`river_piers`).
     */
    level_piers(): Float32Array;
    /**
     * Edge walls of the roads off the ground: per run way, side, n, then n (x, y, z) with y the
     * road surface there (parapet on a deck, retaining wall of a ramp or cutting).
     */
    level_walls(): Float32Array;
    /**
     * Surface of the road off the ground under (x, z) nearest height y (within tol), else NaN.
     */
    level_y(x: number, z: number, y: number, tol: number): number;
    /**
     * Buildings lifted over a road (kta_core::overroad): per building [points, piers, height,
     * underside, x, z ..., pier x, z ...].
     */
    lifted(): Float32Array;
    /**
     * Moves when buildings' looks change after loading (uses, complexes, campuses): layers that
     * read `facade_cell` before read it again.
     */
    looks_rev(): number;
    /**
     * Name of a station feature (F_STATION's name index).
     */
    map_name(i: number): string;
    /**
     * Road surface marks of one streaming cell (kta_core::marks): x, y, z, yaw, width, length,
     * tile, seed per mark.
     */
    marks_cell(cx: number, cz: number): Float32Array;
    /**
     * The buildings of the cell put together of more than one block or kind of wall
     * (kta_core::World::masses).
     */
    masses(cx: number, cz: number): Float32Array;
    /**
     * Footprints for the minimap: n, x0, z0, x1, z1, ... per building.
     */
    minimap_buildings(): Float32Array;
    /**
     * Roads for the minimap: n, kind, width, x0, z0, ... per road.
     */
    minimap_roads(): Float32Array;
    constructor(data: Uint8Array | number[], seed: number, crowd: number);
    /**
     * Point features (signals, crossings): x, z, kind.
     */
    nodes(): Float32Array;
    /**
     * Office blocks (of `h` m and more) with a corner within `r` m of a point.
     */
    offices_near(x: number, z: number, r: number, h: number): number;
    /**
     * The player walks a ramp, deck or cutting.
     */
    on_level(): boolean;
    /**
     * The player and the camera pass through the walls of the building round (x, z) (World::open_building).
     */
    open_building(x: number, z: number): boolean;
    /**
     * The pad of the building over (x, z); NaN where none stands.
     */
    pad_at(x: number, z: number): number;
    /**
     * The pad of the building whose corners' mean is (x, z); NaN when there is none.
     */
    pad_of(x: number, z: number): number;
    /**
     * The child `i` is out with the grown-up `l` from now on (false: one of them has company).
     */
    pair_child(i: number, l: number): boolean;
    park_pedestrian(i: number, secs: number): void;
    /**
     * Parked vehicles: x, z, yaw, type, paint seed per car.
     */
    parked_cars(): Float32Array;
    /**
     * Passages under buildings (kta_core::passage), for render/passages.ts: per passage [corners
     * n, posts, height, soffit over the pad, pad, facade seed low bits], n x (x, z, edge kind), posts x (x, z).
     */
    passages(): Float32Array;
    /**
     * Pointer to one float per pedestrian: eased ground height under the feet.
     */
    ped_y_ptr(): number;
    place_player(x: number, z: number, yaw: number, speed: number): void;
    /**
     * Put the player on a station floor (debug teleport): false if no floor is there.
     */
    place_under(x: number, z: number, y: number): boolean;
    /**
     * Sprint build-up 0..1.
     */
    player_boost(): number;
    /**
     * The level the player is on (see spawn_at).
     */
    player_level(): number;
    /**
     * Pointer to 6 floats: x, y, z, yaw, speed, phase.
     */
    player_ptr(): number;
    /**
     * The plinths under buildings lifted on their downhill side (kta_core::World::plinths):
     * ax, az, bx, bz, pad, foot, plain per wall. Call after `set_hill` (its houses are left out).
     */
    plinths(): Float32Array;
    /**
     * Model instances of one prop cell: model, x, y, z, yaw, sx, sy, sz per instance.
     */
    prop_cell_instances(cx: number, cz: number): Float32Array;
    /**
     * Prop cells that may hold something: flattened (cx, cz, 0). Cell size is 128 m.
     */
    prop_cells(): Int32Array;
    /**
     * Primitives in the prop cells built so far.
     */
    prop_count(): number;
    /**
     * `add_under_boxes` a slice at a time: push the boxes in parts, then begin the rebuild of
     * the wall grids and step it (about `work` segments a call) until it returns true; the
     * walls before stay in use until then.
     */
    push_under_boxes(b: Float32Array | number[]): void;
    /**
     * The same with each box's foot in place of its level (see Underground::push_boxes_on).
     */
    push_under_boxes_on(b: Float32Array | number[]): void;
    /**
     * Level crossings: x, z, kind, track direction x, z, road direction x, z, road half width,
     * reach of its tracks from the centre (9 each; kta_core::data::xing).
     */
    rail_crossings(): Float32Array;
    /**
     * Railway fences and walls: per fence kind (0 mesh, 1 noise wall, 2 retaining wall), side,
     * point count, then x, y, z per point.
     */
    rail_fences(): Float32Array;
    /**
     * Viaduct piers: x, z, direction x, z, deck half width, rail level (6 each).
     */
    rail_piers(): Float32Array;
    /**
     * Surface and elevated railway tracks (kta_core::railway): per track kind, n, width, flags,
     * point count, then x, rail level, z, deck (1: a road passes under) per point.
     */
    rail_tracks(): Float32Array;
    /**
     * Subway track centrelines of the loaded tiles (OSM railway=subway ways, cut at the tile
     * edges with the cut point in both pieces): line (kta_core::data::rail_line, 0 unknown),
     * n, then n (x, z) pairs per way. Called once, when the player first rides a train.
     */
    rails(): Float32Array;
    /**
     * The game has set itself up: walking-surface cells far from the player may be dropped.
     */
    release_boot(): void;
    /**
     * Circle pushed out of building walls: [x, z].
     */
    resolve_circle(x: number, z: number, r: number): Float32Array;
    /**
     * The roads that are bridges across the Han off the ground (kta_core::riverdeck), by index:
     * render/hanriver.ts builds them.
     */
    river_decks(): Uint32Array;
    /**
     * As `level_piers`, under the bridges across the Han (also where they would stand in the water).
     */
    river_piers(): Float32Array;
    /**
     * Mesh the carriageways and pavements of one streaming cell; describe it like roads_desc
     * (valid until the next call).
     */
    road_cell(cx: number, cz: number): Uint32Array;
    /**
     * Number of roads (way indices from here on in `road_levels` are tunnels).
     */
    road_count(): number;
    /**
     * Per road (the order of `minimap_roads`): flags (kta_core::data::ext), layer, tagged lanes,
     * edge byte, four bytes each.
     */
    road_ext(): Uint8Array;
    /**
     * Roads off the ground (kta_core::roadlevel): per way (road index, or road count + tunnel
     * index) half width, n, then n (x, y, z): the solved height profile.
     */
    road_levels(): Float32Array;
    /**
     * [pos_ptr, pos_len, attr_ptr, attr_len, idx_ptr, idx_len, nrm_ptr, nrm_len] of the road
     * cell built last.
     */
    roads_desc(): Uint32Array;
    /**
     * Roads with a point within `r` of (x, z): kind, width, n, then n (x, z) pairs each. The layers that
     * stand things on the ground ask this, so the walks in the sky (Levels::sky) are left out.
     */
    roads_near(x: number, z: number, r: number): Float32Array;
    /**
     * Roadside barriers (kta_core::roadside): per line kind (1 guardrail, 2 concrete barrier,
     * 3 noise wall), side, n, then n (x, z) pairs.
     */
    roadside(): Float32Array;
    /**
     * Which of the points (x, z pairs) lie under a building (1) and which do not.
     */
    roofed(xz: Float32Array | number[]): Uint8Array;
    scare_pedestrians(x: number, z: number, r: number, secs: number): number;
    /**
     * Hand over the university campuses (the `flat` of <region>.campus.json): returns the
     * building chunks to mesh again (World::set_campus).
     */
    set_campus(flat: Float32Array | number[]): Uint32Array;
    /**
     * Hand over the apartment complexes (the `flat` of <region>.complexes.json): returns the
     * building chunks to mesh again (World::set_complexes).
     */
    set_complexes(flat: Float32Array | number[]): Uint32Array;
    /**
     * Number of pedestrians out on the street (the first `n` of the crowd).
     */
    set_crowd_active(n: number): void;
    set_crowd_cars(n: number): void;
    /**
     * Hour of the day for the crowd (runners come out mornings and evenings).
     */
    set_crowd_hour(h: number): void;
    /**
     * How crowded this street gets against an ordinary one (Crowd::set_press).
     */
    set_crowd_press(k: number): void;
    set_crowd_rest(k: number): void;
    set_crowd_sitters(s: Uint8Array | number[]): void;
    /**
     * Pace factors per pedestrian (same order as the crowd).
     */
    set_crowd_speeds(f: Float32Array | number[]): void;
    /**
     * Driving: the core stops moving the player itself (see place_player).
     */
    set_driving(on: boolean): void;
    /**
     * Open or shut fare gate lane i (see under_gate_pieces).
     */
    set_gate_open(i: number, open: boolean): void;
    /**
     * Places to stand with others (sim/gather.ts): x, z, yaw, way in x, z, company, kind, seconds
     * each; the circles passers-by walk round (x, z, radius each).
     */
    set_gather(s: Float32Array | number[], circles: Float32Array | number[]): void;
    /**
     * Lay out a hillside zone's small steps (kta_core::hill; the `flat` of <region>.hillside.json)
     * after `set_terrain`: returns the building chunks to mesh again.
     */
    set_hill(flat: Float32Array | number[]): Uint32Array;
    /**
     * Make the alley clutter of a quality tier solid (call once, at start).
     */
    set_kit_density(density: number): void;
    /**
     * Moving vehicles for player collision: x, z, yaw, half width, half length per car.
     */
    set_movers(a: Float32Array | number[]): void;
    /**
     * Jump / vault state from JS: feet height above the ground, and whether airborne.
     * `vx, vz`: velocity forced during a vault or roll (0, 0 = none).
     */
    set_player_air(lift: number, air: boolean, vx: number, vz: number): void;
    /**
     * The player's standing height above the pavement (a roof, a car's roof: web/src/play/climb.ts).
     */
    set_player_floor(h: number): void;
    /**
     * Places to sit on the street (sim/seats.ts): x, z, yaw each; how likely people are to sit
     * down (0..1, the weather); who can be drawn seated (0/1 each).
     */
    set_seats(s: Float32Array | number[]): void;
    /**
     * The junction signals' clock in seconds (render/signals.ts), every frame before `step`:
     * people cross by the lamps as they are drawn.
     */
    set_signal_clock(t: number): void;
    /**
     * The height field the screen lifts the world by (web/src/render/terrain.ts): head is
     * [x0, z0, step, nx, nz], `t` the heights per point, row z. Call before meshing chunks.
     */
    set_terrain(head: Float32Array | number[], t: Float32Array | number[]): boolean;
    set_under_enabled(on: boolean): void;
    /**
     * Rooms below the street added by the game (black markets), replacing the last set: see
     * Underground::set_rooms for the layout of `spaces` (10 floats each) and `walls` (6 each).
     */
    set_under_rooms(spaces: Float32Array | number[], walls: Float32Array | number[]): void;
    /**
     * Hand over the use sites' facade types (the `restyle` of <region>.uses.json): returns the
     * building chunks to mesh again (World::set_uses).
     */
    set_uses(flat: Float32Array | number[]): Uint32Array;
    /**
     * Doorways in building walls the player walks through (x0, z0, x1, z1, head height each, on
     * the wall line): the street shops' doors (web/src/play/stores.ts). Replaces the last set.
     */
    set_wall_gaps(g: Float32Array | number[]): void;
    /**
     * The lists set_complexes, set_uses and set_campus get later, before the signs are read
     * (World::settle_signs).
     */
    settle_signs(complexes: Float32Array | number[], uses: Float32Array | number[], campus: Float32Array | number[]): void;
    /**
     * The map's own are drawn again (World::show_buildings).
     */
    show_buildings(pts: Float32Array | number[]): Uint32Array;
    /**
     * Walking-surface height under each signal head (found while the core set up).
     */
    signal_head_ys(): Float32Array;
    /**
     * Signal heads: kind (0 vehicle, 1 pedestrian), x, z, yaw, group, site, reach.
     */
    signal_heads(): Float32Array;
    /**
     * Junction points of signal sites: x, z, widest half width, site.
     */
    signal_points(): Float32Array;
    /**
     * Signalised junction sites: x, z, axis yaw, id.
     */
    signal_sites(): Float32Array;
    /**
     * Flattened signs: x, y, z, yaw, w, h, label, flags (bit 0 vertical, bits 1-3 mount).
     */
    signs(): Float32Array;
    /**
     * [pos_ptr, pos_len, alpha_ptr, alpha_len, idx_ptr, idx_len] for ground contact shadows.
     */
    skirt_desc(): Uint32Array;
    /**
     * Roads that are walks on a deck of their own (kta_core::skywalk).
     */
    sky_ways(): Uint32Array;
    spawn(x: number, z: number): void;
    /**
     * Put the player on the floor under height `y` at (x, z), on its level (kta_core::level): 0 the
     * street, 1 a station, 2 a road off the ground. Returns the level.
     */
    spawn_at(x: number, z: number, y: number): number;
    /**
     * [pos_ptr, pos_len, alpha_ptr, alpha_len, idx_ptr, idx_len] for night light spill.
     */
    spill_desc(): Uint32Array;
    /**
     * A body of radius r with its feet at y: [x, z, floor, level], out of its own level's walls.
     */
    stand(x: number, z: number, y: number, r: number): Float32Array;
    step(dt: number, bits: number, fx: number, fz: number): void;
    /**
     * Stop lines: x, z, yaw, width.
     */
    stop_lines(): Float32Array;
    stop_name(i: number): string;
    /**
     * Bus stops: x, z, yaw, kind per stop (kta_core::data::stop).
     */
    stops(): Float32Array;
    /**
     * Columns in the channels: x, z, yaw, half x, half z, top y, kind (0 under an overhanging
     * street, 1 a road deck, 2 a footbridge, 3 a railway, 4 the foot of a viaduct pier or a wall of a
     * station's shaft, 5 that shaft's lid).
     */
    stream_columns(): Float32Array;
    /**
     * Heights of the streams' beds, terraces and slopes at points x, z .. (NaN outside every
     * channel); the stairs along the walls count when `stairs`.
     */
    stream_heights(xz: Float32Array | number[], stairs: boolean): Float32Array;
    /**
     * The openings of the segments in `on` as a cut mask (kta_core::channel `mask`).
     */
    stream_mask(x0: number, z0: number, n: number, cell: number, range: number, on: Uint32Array | number[]): Uint8Array;
    /**
     * For points x, z ..: 1 over a stream's opening or an underpass's open cutting, or within `pad` m
     * of its edge (bridges over it count).
     */
    stream_over(xz: Float32Array | number[], pad: number): Uint8Array;
    /**
     * The streams' parapets: style (0 along an opening, 1 along a deck), points, then x, z each.
     */
    stream_parapets(): Float32Array;
    /**
     * Sections a..=b of stream `k`, 45 numbers each (kta_core::channel `sections`).
     */
    stream_sections(k: number, a: number, b: number): Float32Array;
    /**
     * Streaming statistics: walking-surface cells held, their bytes, cells built so far, WASM
     * heap bytes in use by the map's resident data (approximate).
     */
    stream_stats(): Float64Array;
    /**
     * The trees on the floor of the wide valleys: x, z, height, kind (0 willow, 1 poplar), 0..1 each.
     */
    stream_trees(): Float32Array;
    /**
     * No ground at street level here: over an open channel, off its decks.
     */
    stream_void(x: number, z: number): boolean;
    /**
     * Depth of the stream's water at (x, z) (0: dry, or no stream).
     */
    stream_wade(x: number, z: number): number;
    /**
     * The street-name plates and speed limits on the signal masts (kta_core::streetsigns::PLATE
     * floats each), and the direction boards (BOARD floats each).
     */
    street_plates(): Float32Array;
    /**
     * Avenue styles (kta_core::streets): x0, z0, cell, width, height of the raster.
     */
    street_style_box(): Float32Array;
    /**
     * Avenue styles (kta_core::streets::style), one byte per cell, row by row (z rows).
     */
    street_styles(): Uint8Array;
    /**
     * Contact shadows (spill false) or night light spill (spill true) of one streaming cell:
     * [pos_ptr, pos_len, alpha_ptr, alpha_len, idx_ptr, idx_len] (valid until the next call).
     */
    strip_cell(cx: number, cz: number, spill: boolean): Uint32Array;
    /**
     * Footprints near (x, z) that can be stood on (kta_core::climb): per surface [kind, tag,
     * top, n, x0, z0, ..].
     */
    surfaces_near(x: number, z: number, r: number, max_top: number): Float32Array;
    /**
     * Tactile paving: x, y, z, yaw, size x, size z, kind (0 dots, 1 lines).
     */
    tactile(): Float32Array;
    /**
     * How far the player fell into a channel since the last call (m, 0: no landing).
     */
    take_fall(): number;
    /**
     * Overhead wire spans, handed over once (the core keeps none afterwards): ax, ay, az, bx,
     * by, bz, sag, segments per span; the client draws each as `segments` straight pieces
     * sagging by `sag` at mid-span.
     */
    take_wire_spans(): Float32Array;
    /**
     * The tunnels' names, a line each (empty: none).
     */
    tunnel_names(): string;
    /**
     * Where the tunnels are too shallow for a roof and lie open: way, from, to (m along) each.
     */
    tunnel_open(): Float32Array;
    /**
     * For points x, z ..: 1 over an underpass's open cutting or within `pad` m of its edge.
     */
    tunnel_over(xz: Float32Array | number[], pad: number): Uint8Array;
    /**
     * Tunnels: per tunnel kind, width, layer, n, then n (x, z).
     */
    tunnels(): Float32Array;
    /**
     * The player carried into a frame turned by `a` (rad): turn the velocity with it
     * (walking on and off a subway car, whose inside is simulated in its own room).
     */
    turn_player(a: number): void;
    /**
     * The belts that carry a walker (escalators and walkways of the transfers), 8 floats each:
     * x, z, yaw, half width, half length, floor at -local z, floor at +local z, speed along
     * local z (over the plan, m/s).
     */
    under_belts(): Float32Array;
    /**
     * Ceiling height above the player while underground (camera clamp).
     */
    under_ceiling(x: number, z: number, y: number): number;
    /**
     * Station features: kind, x, y, z, yaw, a, b (see kta_core::subway::F_*).
     */
    under_features(): Float32Array;
    /**
     * Fare gate lines in pieces (kta_core::subway::gate_pieces), 10 floats each: kind (0 fence,
     * 1 cabinet, 2 lane, 3 wide lane), centre x, floor y, centre z, the line's yaw, width along
     * the line, length across it, the paid side (+1 / -1 along the line's local z), the lane
     * index for `set_gate_open` (-1 for fences and cabinets), and the gate line's index.
     */
    under_gate_pieces(): Float32Array;
    /**
     * The ways of the links one after the other: x, floor y, z per point.
     */
    under_link_paths(): Float32Array;
    /**
     * The links between lines, 8 floats each: station name index, line, line, 1 inside the
     * gates, length of the passage, walk from platform to platform (0: not measured), the real
     * walk (0: not known), number of points of its way (under_link_paths).
     */
    under_links(): Float32Array;
    /**
     * Inside the fare gates of a planned station there: its floor's line; -1: not.
     */
    under_paid_at(x: number, y: number, z: number): number;
    /**
     * The planned station the point stands in (-1: none).
     */
    under_plan_at(x: number, y: number, z: number): number;
    /**
     * A body part underground (ragdolls): [x, z] pushed out of the station walls at height y,
     * and the floor there nearest y (NaN: no station space).
     */
    under_point(x: number, z: number, y: number, r: number): Float32Array;
    under_rebuild_step(work: number): boolean;
    /**
     * The station rooms at (x, z), 3 floats each: the space (as in under_spaces), its floor there
     * and how high it is.
     */
    under_rooms_at(x: number, z: number): Float32Array;
    /**
     * The way on foot between two points of a planned station, x, y, z each: through the fare
     * gates' lanes, round everything solid, along the belts. Empty where there is none.
     */
    under_route(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): Float32Array;
    /**
     * Planned station k as chunks [type, n, ...n floats] (kta_core::station_shape::shape).
     */
    under_shape(k: number): Float32Array;
    /**
     * How many stations are laid from a plan of their real shape.
     */
    under_shapes(): number;
    /**
     * Whose each space is (same order as under_spaces), 7 floats each: line, the other line of a
     * transfer (0: none), use (0 the line's own box, 1 street exit, 2 transfer), form of a
     * transfer piece (0 flat, 1 ramp, 2 stair, 3 flat with a moving walkway, 4 platforms that
     * cross), 1 inside the fare gates, link number + 1 (0: none), station name index + 1.
     */
    under_space_tags(): Float32Array;
    /**
     * Station spaces: kind, cx, cz, yaw, hx, hz, y0, y1, clear, level, open_start (11 floats each).
     */
    under_spaces(): Float32Array;
    /**
     * Where the transfer signs hang, 8 floats each: x, floor y, z, yaw (the walker who reads it
     * goes along it), the line it points to, the line he comes from, place (0 way in, 1 along
     * the passage, 2 at a bend or flight), link number + 1.
     */
    under_transfer_signs(): Float32Array;
    /**
     * Look for the ways from (x, y, z) to each of `goals` (x, y, z, reach) in planned station k, or
     * (`back`) from each of them to it (one search at a time; needs the grid); `seed` picks among a
     * bank's lanes.
     */
    under_walk_ask(k: number, x: number, y: number, z: number, goals: Float32Array | number[], back: boolean, seed: number): boolean;
    under_walk_drop(k: number): void;
    /**
     * Planned station k's walking grid, made a little at a time (`work` cells looked at): true
     * once it is there.
     */
    under_walk_grid(k: number, work: number): boolean;
    /**
     * On with it for `work` places: nothing while they are looked for, then per goal the number of
     * its way's points (0: there is none) and the points.
     */
    under_walk_step(work: number): Float32Array | undefined;
    /**
     * The space each piece of `under_walls` belongs to.
     */
    under_wall_of(): Uint32Array;
    /**
     * Station wall pieces: x0, z0, x1, z1, floor y0, floor y1, clear height, level.
     */
    under_walls(): Float32Array;
    underground(): boolean;
    unfold(): void;
    /**
     * Exits of elevated stations, whose stairs climb (kta_core::subway, the station's own spaces
     * and render/aboveground.ts draw them; entrance.ts leaves them out): entrance index, the
     * way the flights run up, the concourse floor they reach, the switchback's side.
     */
    up_exits(): Float32Array;
    /**
     * A vehicle moving on (or onto) a road off the ground: [x, z, y, on] (World::vehicle_deck).
     */
    vehicle_deck(x0: number, z0: number, x1: number, z1: number, y: number, r: number): Float32Array;
    /**
     * Street stairs lead down once the station is drawn.
     * Player vehicle against the station: [x, z, y, underground] (see World::vehicle_under).
     */
    vehicle_under(px: number, pz: number, x: number, z: number, y: number, r: number): Float32Array;
    /**
     * Debug: seconds of walk time left by the core's own clock (as `Signals.walkLeft`).
     */
    walk_left(site: number, group: number): number;
    /**
     * The street each wall of `facade_cell` faces (3 main road, 4 back street, 0 none), and in
     * bits 3-4 what may hang on its building (0 free, 1 nothing, 2 the map's ground-floor signs;
     * see World::wall_roads).
     */
    wall_roads(cx: number, cz: number): Uint8Array;
}

/**
 * The world built a stage at a time (kta_core::WorldBoot): JS yields between `step` calls so
 * the page keeps answering while the whole map is set up (seconds in one call otherwise, which
 * browsers report as an unresponsive page).
 */
export class GameBoot {
    free(): void;
    [Symbol.dispose](): void;
    /**
     * Stages done, of `stages()`.
     */
    done(): number;
    /**
     * The game, once every stage has run (this object is used up).
     */
    finish(): Game;
    constructor(data: Uint8Array | number[], seed: number, crowd: number);
    /**
     * The grounds with no utility poles (`grounds` of the same file), before the first stage.
     */
    set_grounds(flat: Float32Array | number[]): void;
    /**
     * The land's heights (as `Game::set_terrain`), before the first stage: the road decks are
     * laid straight over its dips.
     */
    set_land(head: Float32Array | number[], t: Float32Array | number[]): void;
    /**
     * The buildings' real uses (`flat` of data/<region>.realuse.json: x, z, class), before the
     * first stage (kta_core::realuse). Returns how many buildings got one.
     */
    set_real_uses(flat: Float32Array | number[]): number;
    /**
     * The stations with a plan of their real shape (web/public/data/stations), as one JSON array,
     * before the first stage. Returns what was wrong with those left out (empty: nothing).
     */
    set_stations(text: string): string;
    /**
     * The streams' channels (`flat` of data/<region>.streams.json), after `set_land` and before
     * the first stage (kta_core::channel). Returns footways cut, trees and buildings taken out.
     */
    set_streams(flat: Float32Array | number[]): Uint32Array;
    stages(): number;
    /**
     * Runs the next stage; true once all are done.
     */
    step(): boolean;
}

/**
 * The free standing place nearest (x, z) (index into car_slots) at least `gap` m from every
 * (x, z) in `taken`, or -1.
 */
export function car_nearest_slot(taken: Float32Array | number[], gap: number, x: number, z: number): number;

/**
 * A free standing place (index into car_slots) at least `gap` m from every (x, z) in `taken`, or -1.
 */
export function car_pick_slot(taken: Float32Array | number[], gap: number, u: number): number;

/**
 * Standing places in a subway car: x, z, facing per slot, in the order people take them.
 */
export function car_slots(): Float32Array;

/**
 * What a bystander does when someone attacks people: 0 flee, 1 freeze, 2 film, 3 call 112,
 * 4 step in to fight, 5 tackle a gunman from behind. `decade` 0 child .. 7 seventies; `build` 0
 * adult, 1 young, 2 heavy, 3 old, 4 child; `weapon` 0 fists, 1 stun gun, 2 gas gun, 3 gun, 4 blast.
 */
export function resist_role(male: boolean, decade: number, build: number, dist: number, behind: boolean, allies: number, fighters: number, weapon: number, reloading: boolean, down: boolean, confined: boolean, u: number, v: number): number;

export type InitInput = RequestInfo | URL | Response | BufferSource | WebAssembly.Module;

export interface InitOutput {
    readonly memory: WebAssembly.Memory;
    readonly __wbg_game_free: (a: number, b: number) => void;
    readonly __wbg_gameboot_free: (a: number, b: number) => void;
    readonly car_nearest_slot: (a: number, b: number, c: number, d: number, e: number) => number;
    readonly car_pick_slot: (a: number, b: number, c: number, d: number) => number;
    readonly car_slots: () => [number, number];
    readonly game_add_decks: (a: number, b: number, c: number) => void;
    readonly game_add_obstacles: (a: number, b: number, c: number) => void;
    readonly game_add_under_bays: (a: number, b: number, c: number) => void;
    readonly game_add_under_boxes: (a: number, b: number, c: number) => void;
    readonly game_begin_under_rebuild: (a: number) => void;
    readonly game_build_prop_cell: (a: number, b: number, c: number) => [number, number];
    readonly game_building_count: (a: number) => number;
    readonly game_building_heights: (a: number) => [number, number];
    readonly game_building_pad: (a: number, b: number) => number;
    readonly game_camera_clear: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => number;
    readonly game_carry_player: (a: number, b: number, c: number, d: number, e: number, f: number) => void;
    readonly game_chunk_bounds: (a: number, b: number) => [number, number];
    readonly game_chunk_build: (a: number, b: number, c: number) => [number, number];
    readonly game_chunk_count: (a: number) => number;
    readonly game_clear_buildings: (a: number, b: number, c: number) => void;
    readonly game_clear_footprint: (a: number, b: number, c: number, d: number) => number;
    readonly game_complex_ground: (a: number) => [number, number];
    readonly game_complex_ground_frame: (a: number) => [number, number];
    readonly game_complex_layout: (a: number, b: number) => [number, number];
    readonly game_contact_at: (a: number, b: number, c: number, d: number) => [number, number];
    readonly game_crossing_tally: (a: number) => [number, number];
    readonly game_crossing_users: (a: number) => number;
    readonly game_crossing_users_ptr: (a: number) => number;
    readonly game_crossing_waiting: (a: number) => [number, number];
    readonly game_crossings: (a: number) => [number, number];
    readonly game_crosswalks: (a: number) => [number, number];
    readonly game_crowd_borrow: (a: number) => number;
    readonly game_crowd_cars_ptr: (a: number) => number;
    readonly game_crowd_count: (a: number) => number;
    readonly game_crowd_emerge: (a: number, b: number, c: number, d: number) => void;
    readonly game_crowd_events: (a: number) => [number, number];
    readonly game_crowd_gathered: (a: number) => [number, number];
    readonly game_crowd_info_ptr: (a: number) => number;
    readonly game_crowd_ptr: (a: number) => number;
    readonly game_crowd_release: (a: number, b: number) => void;
    readonly game_crowd_sat: (a: number) => number;
    readonly game_crowd_seated: (a: number) => [number, number];
    readonly game_crowd_set_doors: (a: number, b: number, c: number) => void;
    readonly game_direction_boards: (a: number) => [number, number];
    readonly game_door_steps: (a: number) => [number, number];
    readonly game_downtown_grid: (a: number) => [number, number];
    readonly game_entrance_halves: (a: number) => [number, number];
    readonly game_entrances: (a: number) => [number, number];
    readonly game_facade_cell: (a: number, b: number, c: number) => [number, number];
    readonly game_facade_whole: (a: number, b: number) => void;
    readonly game_floor_under: (a: number, b: number, c: number, d: number) => number;
    readonly game_fold: (a: number) => number;
    readonly game_foot_slabs: (a: number) => [number, number];
    readonly game_free_meshes: (a: number) => void;
    readonly game_ground_cell_size: (a: number) => number;
    readonly game_ground_cells: (a: number) => [number, number];
    readonly game_ground_order: (a: number, b: number, c: number) => [number, number];
    readonly game_ground_y: (a: number, b: number, c: number) => number;
    readonly game_ground_ys: (a: number, b: number, c: number) => [number, number];
    readonly game_hide_buildings: (a: number, b: number, c: number) => [number, number];
    readonly game_hill_layout: (a: number) => [number, number];
    readonly game_hill_top: (a: number, b: number, c: number) => number;
    readonly game_keep_crowd: (a: number, b: number) => void;
    readonly game_lamps: (a: number) => [number, number];
    readonly game_lane_cell_size: (a: number) => number;
    readonly game_lane_marks_cell: (a: number, b: number, c: number) => [number, number];
    readonly game_lane_plan: (a: number) => [number, number];
    readonly game_level_piers: (a: number) => [number, number];
    readonly game_level_walls: (a: number) => [number, number];
    readonly game_level_y: (a: number, b: number, c: number, d: number, e: number) => number;
    readonly game_lifted: (a: number) => [number, number];
    readonly game_looks_rev: (a: number) => number;
    readonly game_map_name: (a: number, b: number) => [number, number];
    readonly game_marks_cell: (a: number, b: number, c: number) => [number, number];
    readonly game_masses: (a: number, b: number, c: number) => [number, number];
    readonly game_minimap_buildings: (a: number) => [number, number];
    readonly game_minimap_roads: (a: number) => [number, number];
    readonly game_new: (a: number, b: number, c: number, d: number) => [number, number, number];
    readonly game_nodes: (a: number) => [number, number];
    readonly game_offices_near: (a: number, b: number, c: number, d: number, e: number) => number;
    readonly game_on_level: (a: number) => number;
    readonly game_open_building: (a: number, b: number, c: number) => number;
    readonly game_pad_at: (a: number, b: number, c: number) => number;
    readonly game_pad_of: (a: number, b: number, c: number) => number;
    readonly game_pair_child: (a: number, b: number, c: number) => number;
    readonly game_park_pedestrian: (a: number, b: number, c: number) => void;
    readonly game_parked_cars: (a: number) => [number, number];
    readonly game_passages: (a: number) => [number, number];
    readonly game_ped_y_ptr: (a: number) => number;
    readonly game_place_player: (a: number, b: number, c: number, d: number, e: number) => void;
    readonly game_place_under: (a: number, b: number, c: number, d: number) => number;
    readonly game_player_boost: (a: number) => number;
    readonly game_player_level: (a: number) => number;
    readonly game_player_ptr: (a: number) => number;
    readonly game_plinths: (a: number) => [number, number];
    readonly game_prop_cell_instances: (a: number, b: number, c: number) => [number, number];
    readonly game_prop_cells: (a: number) => [number, number];
    readonly game_prop_count: (a: number) => number;
    readonly game_push_under_boxes: (a: number, b: number, c: number) => void;
    readonly game_push_under_boxes_on: (a: number, b: number, c: number) => void;
    readonly game_rail_crossings: (a: number) => [number, number];
    readonly game_rail_fences: (a: number) => [number, number];
    readonly game_rail_piers: (a: number) => [number, number];
    readonly game_rail_tracks: (a: number) => [number, number];
    readonly game_rails: (a: number) => [number, number];
    readonly game_release_boot: (a: number) => void;
    readonly game_resolve_circle: (a: number, b: number, c: number, d: number) => [number, number];
    readonly game_river_decks: (a: number) => [number, number];
    readonly game_river_piers: (a: number) => [number, number];
    readonly game_road_cell: (a: number, b: number, c: number) => [number, number];
    readonly game_road_count: (a: number) => number;
    readonly game_road_ext: (a: number) => [number, number];
    readonly game_road_levels: (a: number) => [number, number];
    readonly game_roads_desc: (a: number) => [number, number];
    readonly game_roads_near: (a: number, b: number, c: number, d: number) => [number, number];
    readonly game_roadside: (a: number) => [number, number];
    readonly game_roofed: (a: number, b: number, c: number) => [number, number];
    readonly game_scare_pedestrians: (a: number, b: number, c: number, d: number, e: number) => number;
    readonly game_set_campus: (a: number, b: number, c: number) => [number, number];
    readonly game_set_complexes: (a: number, b: number, c: number) => [number, number];
    readonly game_set_crowd_active: (a: number, b: number) => void;
    readonly game_set_crowd_cars: (a: number, b: number) => void;
    readonly game_set_crowd_hour: (a: number, b: number) => void;
    readonly game_set_crowd_press: (a: number, b: number) => void;
    readonly game_set_crowd_rest: (a: number, b: number) => void;
    readonly game_set_crowd_sitters: (a: number, b: number, c: number) => void;
    readonly game_set_crowd_speeds: (a: number, b: number, c: number) => void;
    readonly game_set_driving: (a: number, b: number) => void;
    readonly game_set_gate_open: (a: number, b: number, c: number) => void;
    readonly game_set_gather: (a: number, b: number, c: number, d: number, e: number) => void;
    readonly game_set_hill: (a: number, b: number, c: number) => [number, number];
    readonly game_set_kit_density: (a: number, b: number) => void;
    readonly game_set_movers: (a: number, b: number, c: number) => void;
    readonly game_set_player_air: (a: number, b: number, c: number, d: number, e: number) => void;
    readonly game_set_player_floor: (a: number, b: number) => void;
    readonly game_set_seats: (a: number, b: number, c: number) => void;
    readonly game_set_signal_clock: (a: number, b: number) => void;
    readonly game_set_terrain: (a: number, b: number, c: number, d: number, e: number) => number;
    readonly game_set_under_enabled: (a: number, b: number) => void;
    readonly game_set_under_rooms: (a: number, b: number, c: number, d: number, e: number) => void;
    readonly game_set_uses: (a: number, b: number, c: number) => [number, number];
    readonly game_set_wall_gaps: (a: number, b: number, c: number) => void;
    readonly game_settle_signs: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => void;
    readonly game_show_buildings: (a: number, b: number, c: number) => [number, number];
    readonly game_signal_head_ys: (a: number) => [number, number];
    readonly game_signal_heads: (a: number) => [number, number];
    readonly game_signal_points: (a: number) => [number, number];
    readonly game_signal_sites: (a: number) => [number, number];
    readonly game_signs: (a: number) => [number, number];
    readonly game_skirt_desc: (a: number) => [number, number];
    readonly game_sky_ways: (a: number) => [number, number];
    readonly game_spawn: (a: number, b: number, c: number) => void;
    readonly game_spawn_at: (a: number, b: number, c: number, d: number) => number;
    readonly game_spill_desc: (a: number) => [number, number];
    readonly game_stand: (a: number, b: number, c: number, d: number, e: number) => [number, number];
    readonly game_step: (a: number, b: number, c: number, d: number, e: number) => void;
    readonly game_stop_lines: (a: number) => [number, number];
    readonly game_stop_name: (a: number, b: number) => [number, number];
    readonly game_stops: (a: number) => [number, number];
    readonly game_stream_columns: (a: number) => [number, number];
    readonly game_stream_heights: (a: number, b: number, c: number, d: number) => [number, number];
    readonly game_stream_mask: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number) => [number, number];
    readonly game_stream_over: (a: number, b: number, c: number, d: number) => [number, number];
    readonly game_stream_parapets: (a: number) => [number, number];
    readonly game_stream_sections: (a: number, b: number, c: number, d: number) => [number, number];
    readonly game_stream_stats: (a: number) => [number, number];
    readonly game_stream_trees: (a: number) => [number, number];
    readonly game_stream_void: (a: number, b: number, c: number) => number;
    readonly game_stream_wade: (a: number, b: number, c: number) => number;
    readonly game_street_plates: (a: number) => [number, number];
    readonly game_street_style_box: (a: number) => [number, number];
    readonly game_street_styles: (a: number) => [number, number];
    readonly game_strip_cell: (a: number, b: number, c: number, d: number) => [number, number];
    readonly game_surfaces_near: (a: number, b: number, c: number, d: number, e: number) => [number, number];
    readonly game_tactile: (a: number) => [number, number];
    readonly game_take_fall: (a: number) => number;
    readonly game_take_wire_spans: (a: number) => [number, number];
    readonly game_tunnel_names: (a: number) => [number, number];
    readonly game_tunnel_open: (a: number) => [number, number];
    readonly game_tunnel_over: (a: number, b: number, c: number, d: number) => [number, number];
    readonly game_tunnels: (a: number) => [number, number];
    readonly game_turn_player: (a: number, b: number) => void;
    readonly game_under_belts: (a: number) => [number, number];
    readonly game_under_ceiling: (a: number, b: number, c: number, d: number) => number;
    readonly game_under_features: (a: number) => [number, number];
    readonly game_under_gate_pieces: (a: number) => [number, number];
    readonly game_under_link_paths: (a: number) => [number, number];
    readonly game_under_links: (a: number) => [number, number];
    readonly game_under_paid_at: (a: number, b: number, c: number, d: number) => number;
    readonly game_under_plan_at: (a: number, b: number, c: number, d: number) => number;
    readonly game_under_point: (a: number, b: number, c: number, d: number, e: number) => [number, number];
    readonly game_under_rebuild_step: (a: number, b: number) => number;
    readonly game_under_rooms_at: (a: number, b: number, c: number) => [number, number];
    readonly game_under_route: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => [number, number];
    readonly game_under_shape: (a: number, b: number) => [number, number];
    readonly game_under_shapes: (a: number) => number;
    readonly game_under_space_tags: (a: number) => [number, number];
    readonly game_under_spaces: (a: number) => [number, number];
    readonly game_under_transfer_signs: (a: number) => [number, number];
    readonly game_under_walk_ask: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number) => number;
    readonly game_under_walk_drop: (a: number, b: number) => void;
    readonly game_under_walk_grid: (a: number, b: number, c: number) => number;
    readonly game_under_walk_step: (a: number, b: number) => [number, number];
    readonly game_under_wall_of: (a: number) => [number, number];
    readonly game_under_walls: (a: number) => [number, number];
    readonly game_underground: (a: number) => number;
    readonly game_unfold: (a: number) => void;
    readonly game_up_exits: (a: number) => [number, number];
    readonly game_vehicle_deck: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => [number, number];
    readonly game_vehicle_under: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => [number, number];
    readonly game_walk_left: (a: number, b: number, c: number) => number;
    readonly game_wall_roads: (a: number, b: number, c: number) => [number, number];
    readonly gameboot_done: (a: number) => number;
    readonly gameboot_finish: (a: number) => number;
    readonly gameboot_new: (a: number, b: number, c: number, d: number) => [number, number, number];
    readonly gameboot_set_grounds: (a: number, b: number, c: number) => void;
    readonly gameboot_set_land: (a: number, b: number, c: number, d: number, e: number) => void;
    readonly gameboot_set_real_uses: (a: number, b: number, c: number) => number;
    readonly gameboot_set_stations: (a: number, b: number, c: number) => [number, number];
    readonly gameboot_set_streams: (a: number, b: number, c: number) => [number, number];
    readonly gameboot_stages: (a: number) => number;
    readonly gameboot_step: (a: number) => number;
    readonly resist_role: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number, k: number, l: number, m: number) => number;
    readonly __wbindgen_externrefs: WebAssembly.Table;
    readonly __wbindgen_malloc: (a: number, b: number) => number;
    readonly __wbindgen_free: (a: number, b: number, c: number) => void;
    readonly __externref_table_dealloc: (a: number) => void;
    readonly __wbindgen_realloc: (a: number, b: number, c: number, d: number) => number;
    readonly __wbindgen_start: () => void;
}

export type SyncInitInput = BufferSource | WebAssembly.Module;

/**
 * Instantiates the given `module`, which can either be bytes or
 * a precompiled `WebAssembly.Module`.
 *
 * @param {{ module: SyncInitInput }} module - Passing `SyncInitInput` directly is deprecated.
 *
 * @returns {InitOutput}
 */
export function initSync(module: { module: SyncInitInput } | SyncInitInput): InitOutput;

/**
 * If `module_or_path` is {RequestInfo} or {URL}, makes a request and
 * for everything else, calls `WebAssembly.instantiate` directly.
 *
 * @param {{ module_or_path: InitInput | Promise<InitInput> }} module_or_path - Passing `InitInput` directly is deprecated.
 *
 * @returns {Promise<InitOutput>}
 */
export default function __wbg_init (module_or_path?: { module_or_path: InitInput | Promise<InitInput> } | InitInput | Promise<InitInput>): Promise<InitOutput>;
