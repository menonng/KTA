/* @ts-self-types="./kta_wasm.d.ts" */

export class Game {
    static __wrap(ptr) {
        const obj = Object.create(Game.prototype);
        obj.__wbg_ptr = ptr;
        GameFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        GameFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_game_free(ptr, 0);
    }
    /**
     * Level floors people walk over (kta_core::World::add_decks): x0, z0 ... x3, z3, height each.
     * @param {Float32Array | number[]} flat
     */
    add_decks(flat) {
        const ptr0 = passArrayF32ToWasm0(flat, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        wasm.game_add_decks(this.__wbg_ptr, ptr0, len0);
    }
    /**
     * Static boxes added by the game (facility fronts, gates, fences): x, z, yaw, half
     * width, half depth, height each.
     * @param {Float32Array | number[]} b
     */
    add_obstacles(b) {
        const ptr0 = passArrayF32ToWasm0(b, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        wasm.game_add_obstacles(this.__wbg_ptr, ptr0, len0);
    }
    /**
     * Shop bays off the concourse walls (see Underground::add_bays); before add_under_boxes.
     * @param {Float32Array | number[]} b
     */
    add_under_bays(b) {
        const ptr0 = passArrayF32ToWasm0(b, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        wasm.game_add_under_bays(this.__wbg_ptr, ptr0, len0);
    }
    /**
     * Station furniture made solid (see Underground::add_boxes).
     * @param {Float32Array | number[]} b
     */
    add_under_boxes(b) {
        const ptr0 = passArrayF32ToWasm0(b, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        wasm.game_add_under_boxes(this.__wbg_ptr, ptr0, len0);
    }
    begin_under_rebuild() {
        wasm.game_begin_under_rebuild(this.__wbg_ptr);
    }
    /**
     * Build one prop cell (placed on demand, see World::prop_cell) into the reused scratch mesh.
     * Returns [pos_ptr, pos_len, nrm_ptr, nrm_len, col_ptr, col_len, idx_ptr, idx_len, pad_ptr,
     * pad_len] (pad: two floats a vertex, none where nothing stands on a building's pad).
     * @param {number} cx
     * @param {number} cz
     * @returns {Uint32Array}
     */
    build_prop_cell(cx, cz) {
        const ret = wasm.game_build_prop_cell(this.__wbg_ptr, cx, cz);
        var v1 = getArrayU32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * @returns {number}
     */
    building_count() {
        const ret = wasm.game_building_count(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * Building heights (m), in the order of `minimap_buildings`.
     * @returns {Float32Array}
     */
    building_heights() {
        const ret = wasm.game_building_heights(this.__wbg_ptr);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * Building `i`'s pad (0 while flat).
     * @param {number} i
     * @returns {number}
     */
    building_pad(i) {
        const ret = wasm.game_building_pad(this.__wbg_ptr, i);
        return ret;
    }
    /**
     * Camera collision: free fraction of target -> camera (1 = clear).
     * @param {number} tx
     * @param {number} ty
     * @param {number} tz
     * @param {number} cx
     * @param {number} cy
     * @param {number} cz
     * @returns {number}
     */
    camera_clear(tx, ty, tz, cx, cy, cz) {
        const ret = wasm.game_camera_clear(this.__wbg_ptr, tx, ty, tz, cx, cy, cz);
        return ret;
    }
    /**
     * The player carried by what he drives, at its height (instead of place_player).
     * @param {number} x
     * @param {number} z
     * @param {number} y
     * @param {number} yaw
     * @param {number} speed
     */
    carry_player(x, z, y, yaw, speed) {
        wasm.game_carry_player(this.__wbg_ptr, x, z, y, yaw, speed);
    }
    /**
     * Bounding sphere of chunk `i` (cx, cy, cz, r): known without meshing it.
     * @param {number} i
     * @returns {Float32Array}
     */
    chunk_bounds(i) {
        const ret = wasm.game_chunk_bounds(this.__wbg_ptr, i);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * Mesh chunk `i` (far = the distant form) and describe the result, valid until the next call:
     * [pos_ptr, pos_len, nrm_ptr, nrm_len, attr_ptr, attr_len, idx_ptr, idx_len, buildings,
     * pad_ptr, pad_len] (pad: each vertex's building pad, kta_core::terrain; empty when flat)
     * @param {number} i
     * @param {boolean} far
     * @returns {Uint32Array}
     */
    chunk_build(i, far) {
        const ret = wasm.game_chunk_build(this.__wbg_ptr, i, far);
        var v1 = getArrayU32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * @returns {number}
     */
    chunk_count() {
        const ret = wasm.game_chunk_count(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * Buildings the client builds by hand (x, z of a point in each): no signs or roof things of the
     * map's (World::clear_buildings; once, after settle_signs).
     * @param {Float32Array | number[]} pts
     */
    clear_buildings(pts) {
        const ptr0 = passArrayF32ToWasm0(pts, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        wasm.game_clear_buildings(this.__wbg_ptr, ptr0, len0);
    }
    /**
     * Remove a parked car's collision footprint (it is being driven away). Returns edges dropped.
     * @param {number} x
     * @param {number} z
     * @param {number} r
     * @returns {number}
     */
    clear_footprint(x, z, r) {
        const ret = wasm.game_clear_footprint(this.__wbg_ptr, x, z, r);
        return ret >>> 0;
    }
    /**
     * Its classes, w x h bytes row by row (crate::complex::ground).
     * @returns {Uint8Array}
     */
    complex_ground() {
        const ret = wasm.game_complex_ground(this.__wbg_ptr);
        var v1 = getArrayU8FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 1, 1);
        return v1;
    }
    /**
     * The ground raster of the complex laid out last: [x0, z0, cell, w, h].
     * @returns {Float32Array}
     */
    complex_ground_frame() {
        const ret = wasm.game_complex_ground_frame(this.__wbg_ptr);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * Lay out complex i (World::complex_layout): items, 8 floats each; the ground classes
     * follow from complex_ground.
     * @param {number} i
     * @returns {Float32Array}
     */
    complex_layout(i) {
        const ret = wasm.game_complex_layout(this.__wbg_ptr, i);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * What a circle at (x, z) cuts deepest into: [kind, depth, normal x, normal z]; kind 0 none,
     * 1 wall, 2 light box, 3 parked car, 4 street furniture, 5 alley clutter, 6 added box.
     * @param {number} x
     * @param {number} z
     * @param {number} r
     * @returns {Float32Array}
     */
    contact_at(x, z, r) {
        const ret = wasm.game_contact_at(this.__wbg_ptr, x, z, r);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * Debug: crossings begun on green, in the flashing seconds, on red, of those on purpose, at
     * zebras without signals; still on the road at red; trips, turned back; waits, their seconds.
     * @returns {Float32Array}
     */
    crossing_tally() {
        const ret = wasm.game_crossing_tally(this.__wbg_ptr);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * @returns {number}
     */
    crossing_users() {
        const ret = wasm.game_crossing_users(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * People on the crossings after the last step, 5 numbers each: crossing, x, z, velocity x, z.
     * @returns {number}
     */
    crossing_users_ptr() {
        const ret = wasm.game_crossing_users_ptr(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * Debug: who waits at which crossing end: crossing * 2 + side, x, z each.
     * @returns {Float32Array}
     */
    crossing_waiting() {
        const ret = wasm.game_crossing_waiting(this.__wbg_ptr);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * The painted crossings from kerb to kerb, 9 numbers each: both ends (x, z), half the painted
     * length, signal site (-1: a zebra without signals), group of the road crossed, road kind,
     * width of roadway.
     * @returns {Float32Array}
     */
    crossings() {
        const ret = wasm.game_crossings(this.__wbg_ptr);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * Crosswalks: x, z, yaw, width, length.
     * @returns {Float32Array}
     */
    crosswalks() {
        const ret = wasm.game_crosswalks(this.__wbg_ptr);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * Take a pedestrian out of sight off the street for the station's walkers (-1: none).
     * @returns {number}
     */
    crowd_borrow() {
        const ret = wasm.game_crowd_borrow(this.__wbg_ptr);
        return ret;
    }
    /**
     * Where the moving vehicles go for the crowd to look at before crossing (7 numbers each:
     * x, z, sin and cos of the heading, speed, half width, half length), then how many there are.
     * @returns {number}
     */
    crowd_cars_ptr() {
        const ret = wasm.game_crowd_cars_ptr(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {number}
     */
    crowd_count() {
        const ret = wasm.game_crowd_count(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * A pedestrian off the street (borrowed, or gone down a stair) comes up at (x, z).
     * @param {number} i
     * @param {number} x
     * @param {number} z
     */
    crowd_emerge(i, x, z) {
        wasm.game_crowd_emerge(this.__wbg_ptr, i, x, z);
    }
    /**
     * What the crowd did since the last call: [agent, kind, x, z] per event (kind 1: went down a
     * subway stair at x, z).
     * @returns {Float32Array}
     */
    crowd_events() {
        const ret = wasm.game_crowd_events(this.__wbg_ptr);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * Who stands at one: agent, kind, place, company each.
     * @returns {Float32Array}
     */
    crowd_gathered() {
        const ret = wasm.game_crowd_gathered(this.__wbg_ptr);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * What each pedestrian is doing (one byte each, kta_core::sim::STAND_* | IN_GROUP | JOGGING
     * | GROUP_LEAD), same order as the crowd.
     * @returns {number}
     */
    crowd_info_ptr() {
        const ret = wasm.game_crowd_info_ptr(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * Pointer to 4 floats per pedestrian: x, z, yaw, phase.
     * @returns {number}
     */
    crowd_ptr() {
        const ret = wasm.game_crowd_ptr(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * A pedestrian off the street will come back out of sight later instead.
     * @param {number} i
     */
    crowd_release(i) {
        wasm.game_crowd_release(this.__wbg_ptr, i);
    }
    /**
     * @returns {number}
     */
    crowd_sat() {
        const ret = wasm.game_crowd_sat(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * Debug: who sits: agent, x, z, heading, seconds left each; how many sat down since the start.
     * @returns {Float32Array}
     */
    crowd_seated() {
        const ret = wasm.game_crowd_seated(this.__wbg_ptr);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * Doors pedestrians go in at: [x, z, kind] triples (0 shop, 1 subway stair top).
     * @param {Float32Array | number[]} d
     */
    crowd_set_doors(d) {
        const ptr0 = passArrayF32ToWasm0(d, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        wasm.game_crowd_set_doors(this.__wbg_ptr, ptr0, len0);
    }
    /**
     * @returns {Float32Array}
     */
    direction_boards() {
        const ret = wasm.game_direction_boards(this.__wbg_ptr);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * The steps up to entrance halls over falling ground (kta_core::World::door_steps): x, z, nx,
     * nz, half, pad, steps, foot each.
     * @returns {Float32Array}
     */
    door_steps() {
        const ret = wasm.game_door_steps(this.__wbg_ptr);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * Downtown office share per 100 m cell (kta_core::props::Downtown::raster): x0, z0, cell,
     * width, height, then the shares row by row. 0.3 and up is downtown.
     * @returns {Float32Array}
     */
    downtown_grid() {
        const ret = wasm.game_downtown_grid(this.__wbg_ptr);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * Half the width of each entrance's opening in the pavement, in the order of `entrances`.
     * @returns {Float32Array}
     */
    entrance_halves() {
        const ret = wasm.game_entrance_halves(this.__wbg_ptr);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * Flattened entrances: x, z, yaw, exit_no.
     * @returns {Float32Array}
     */
    entrances() {
        const ret = wasm.game_entrances(this.__wbg_ptr);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * Buildings of one streaming cell for the facade kit (see World::facade_cell).
     * @param {number} cx
     * @param {number} cz
     * @returns {Float32Array}
     */
    facade_cell(cx, cz) {
        const ret = wasm.game_facade_cell(this.__wbg_ptr, cx, cz);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * Whether `facade_cell` and `wall_roads` give the cleared buildings too (World::whole): for the
     * layers that draw the walls, until `hide_buildings`.
     * @param {boolean} on
     */
    facade_whole(on) {
        wasm.game_facade_whole(this.__wbg_ptr, on);
    }
    /**
     * The floor something at height y over (x, z) stands on or lands on.
     * @param {number} x
     * @param {number} z
     * @param {number} y
     * @returns {number}
     */
    floor_under(x, z, y) {
        const ret = wasm.game_floor_under(this.__wbg_ptr, x, z, y);
        return ret;
    }
    /**
     * The walls the collision grid can tell again go out of the state a build keeps, and come back at the start
     * (kta_core::sim::SegGrid::fold). True: `unfold` must follow.
     * @returns {boolean}
     */
    fold() {
        const ret = wasm.game_fold(this.__wbg_ptr);
        return ret !== 0;
    }
    /**
     * Footways that go straight over an open cutting: from x, z, to x, z, half width.
     * @returns {Float32Array}
     */
    foot_slabs() {
        const ret = wasm.game_foot_slabs(this.__wbg_ptr);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    free_meshes() {
        wasm.game_free_meshes(this.__wbg_ptr);
    }
    /**
     * @returns {number}
     */
    ground_cell_size() {
        const ret = wasm.game_ground_cell_size(this.__wbg_ptr);
        return ret;
    }
    /**
     * Streaming cells with something on the ground (roads, buildings): cx, cz pairs. A cell is
     * kta_core::stream::CELL metres square, cell (cx, cz) starting at (cx, cz) * CELL.
     * @returns {Int32Array}
     */
    ground_cells() {
        const ret = wasm.game_ground_cells(this.__wbg_ptr);
        var v1 = getArrayI32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * The order to visit points (x, z pairs) in so that each walking-surface cell is built once
     * while setting up (point indices).
     * @param {Float32Array | number[]} xz
     * @returns {Uint32Array}
     */
    ground_order(xz) {
        const ptr0 = passArrayF32ToWasm0(xz, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.game_ground_order(this.__wbg_ptr, ptr0, len0);
        var v2 = getArrayU32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v2;
    }
    /**
     * Walking-surface height (raised pavements, kerb ramps, bus platforms).
     * @param {number} x
     * @param {number} z
     * @returns {number}
     */
    ground_y(x, z) {
        const ret = wasm.game_ground_y(this.__wbg_ptr, x, z);
        return ret;
    }
    /**
     * Walking-surface heights at many points (x, z pairs), asked in ground-cell order (use it for
     * heights all over the map while setting up: each cell is built once).
     * @param {Float32Array | number[]} xz
     * @returns {Float32Array}
     */
    ground_ys(xz) {
        const ptr0 = passArrayF32ToWasm0(xz, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.game_ground_ys(this.__wbg_ptr, ptr0, len0);
        var v2 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v2;
    }
    /**
     * The same, once they stand: the map's own are no longer drawn. Returns the building chunks to
     * mesh again (World::hide_buildings).
     * @param {Float32Array | number[]} pts
     * @returns {Uint32Array}
     */
    hide_buildings(pts) {
        const ptr0 = passArrayF32ToWasm0(pts, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.game_hide_buildings(this.__wbg_ptr, ptr0, len0);
        var v2 = getArrayU32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v2;
    }
    /**
     * The hillside zone's platforms, treads, paved lanes and humps (kta_core::hill::Hill::layout).
     * @returns {Float32Array}
     */
    hill_layout() {
        const ret = wasm.game_hill_layout(this.__wbg_ptr);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * Height of the hillside's platform or tread over the street at (x, z) (0 elsewhere).
     * @param {number} x
     * @param {number} z
     * @returns {number}
     */
    hill_top(x, z) {
        const ret = wasm.game_hill_top(this.__wbg_ptr, x, z);
        return ret;
    }
    /**
     * Keep the first `n` people only (kta_core::sim::Crowd::keep), before the first step.
     * @param {number} n
     */
    keep_crowd(n) {
        wasm.game_keep_crowd(this.__wbg_ptr, n);
    }
    /**
     * Street lamp light pools: x, z.
     * @returns {Float32Array}
     */
    lamps() {
        const ret = wasm.game_lamps(this.__wbg_ptr);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * Streaming cell size of `lane_marks_cell` (m).
     * @returns {number}
     */
    lane_cell_size() {
        const ret = wasm.game_lane_cell_size(this.__wbg_ptr);
        return ret;
    }
    /**
     * Lane marking decals of streaming cell (cx, cz): x, y, z, yaw, width, length, tile, seed
     * (kta_core::lanes).
     * @param {number} cx
     * @param {number} cz
     * @returns {Float32Array}
     */
    lane_marks_cell(cx, cz) {
        const ret = wasm.game_lane_marks_cell(this.__wbg_ptr, cx, cz);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * Lane plan per road (the order of `minimap_roads`): lanes forward, lanes backward, lane
     * width, centre gap, edge margin (5 each; zeros on roads without painted lanes).
     * @returns {Float32Array}
     */
    lane_plan() {
        const ret = wasm.game_lane_plan(this.__wbg_ptr);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * Piers under the open decks: x, z, direction x, z, deck half width, deck height (6 each).
     * Not those of the bridges over the river (`river_piers`).
     * @returns {Float32Array}
     */
    level_piers() {
        const ret = wasm.game_level_piers(this.__wbg_ptr);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * Edge walls of the roads off the ground: per run way, side, n, then n (x, y, z) with y the
     * road surface there (parapet on a deck, retaining wall of a ramp or cutting).
     * @returns {Float32Array}
     */
    level_walls() {
        const ret = wasm.game_level_walls(this.__wbg_ptr);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * Surface of the road off the ground under (x, z) nearest height y (within tol), else NaN.
     * @param {number} x
     * @param {number} z
     * @param {number} y
     * @param {number} tol
     * @returns {number}
     */
    level_y(x, z, y, tol) {
        const ret = wasm.game_level_y(this.__wbg_ptr, x, z, y, tol);
        return ret;
    }
    /**
     * Buildings lifted over a road (kta_core::overroad): per building [points, piers, height,
     * underside, x, z ..., pier x, z ...].
     * @returns {Float32Array}
     */
    lifted() {
        const ret = wasm.game_lifted(this.__wbg_ptr);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * Moves when buildings' looks change after loading (uses, complexes, campuses): layers that
     * read `facade_cell` before read it again.
     * @returns {number}
     */
    looks_rev() {
        const ret = wasm.game_looks_rev(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * Name of a station feature (F_STATION's name index).
     * @param {number} i
     * @returns {string}
     */
    map_name(i) {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm.game_map_name(this.__wbg_ptr, i);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * Road surface marks of one streaming cell (kta_core::marks): x, y, z, yaw, width, length,
     * tile, seed per mark.
     * @param {number} cx
     * @param {number} cz
     * @returns {Float32Array}
     */
    marks_cell(cx, cz) {
        const ret = wasm.game_marks_cell(this.__wbg_ptr, cx, cz);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * The buildings of the cell put together of more than one block or kind of wall
     * (kta_core::World::masses).
     * @param {number} cx
     * @param {number} cz
     * @returns {Float32Array}
     */
    masses(cx, cz) {
        const ret = wasm.game_masses(this.__wbg_ptr, cx, cz);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * Footprints for the minimap: n, x0, z0, x1, z1, ... per building.
     * @returns {Float32Array}
     */
    minimap_buildings() {
        const ret = wasm.game_minimap_buildings(this.__wbg_ptr);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * Roads for the minimap: n, kind, width, x0, z0, ... per road.
     * @returns {Float32Array}
     */
    minimap_roads() {
        const ret = wasm.game_minimap_roads(this.__wbg_ptr);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * @param {Uint8Array | number[]} data
     * @param {number} seed
     * @param {number} crowd
     */
    constructor(data, seed, crowd) {
        const val2 = +seed;
        const val3 = +crowd;
        const ptr0 = passArray8ToWasm0(data, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.game_new(ptr0, len0, val2, val3);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        this.__wbg_ptr = ret[0];
        GameFinalization.register(this, this.__wbg_ptr, this);
        return this;
    }
    /**
     * Point features (signals, crossings): x, z, kind.
     * @returns {Float32Array}
     */
    nodes() {
        const ret = wasm.game_nodes(this.__wbg_ptr);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * Office blocks (of `h` m and more) with a corner within `r` m of a point.
     * @param {number} x
     * @param {number} z
     * @param {number} r
     * @param {number} h
     * @returns {number}
     */
    offices_near(x, z, r, h) {
        const ret = wasm.game_offices_near(this.__wbg_ptr, x, z, r, h);
        return ret >>> 0;
    }
    /**
     * The player walks a ramp, deck or cutting.
     * @returns {boolean}
     */
    on_level() {
        const ret = wasm.game_on_level(this.__wbg_ptr);
        return ret !== 0;
    }
    /**
     * The player and the camera pass through the walls of the building round (x, z) (World::open_building).
     * @param {number} x
     * @param {number} z
     * @returns {boolean}
     */
    open_building(x, z) {
        const ret = wasm.game_open_building(this.__wbg_ptr, x, z);
        return ret !== 0;
    }
    /**
     * The pad of the building over (x, z); NaN where none stands.
     * @param {number} x
     * @param {number} z
     * @returns {number}
     */
    pad_at(x, z) {
        const ret = wasm.game_pad_at(this.__wbg_ptr, x, z);
        return ret;
    }
    /**
     * The pad of the building whose corners' mean is (x, z); NaN when there is none.
     * @param {number} x
     * @param {number} z
     * @returns {number}
     */
    pad_of(x, z) {
        const ret = wasm.game_pad_of(this.__wbg_ptr, x, z);
        return ret;
    }
    /**
     * The child `i` is out with the grown-up `l` from now on (false: one of them has company).
     * @param {number} i
     * @param {number} l
     * @returns {boolean}
     */
    pair_child(i, l) {
        const ret = wasm.game_pair_child(this.__wbg_ptr, i, l);
        return ret !== 0;
    }
    /**
     * @param {number} i
     * @param {number} secs
     */
    park_pedestrian(i, secs) {
        wasm.game_park_pedestrian(this.__wbg_ptr, i, secs);
    }
    /**
     * Parked vehicles: x, z, yaw, type, paint seed per car.
     * @returns {Float32Array}
     */
    parked_cars() {
        const ret = wasm.game_parked_cars(this.__wbg_ptr);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * Passages under buildings (kta_core::passage), for render/passages.ts: per passage [corners
     * n, posts, height, soffit over the pad, pad, facade seed low bits], n x (x, z, edge kind), posts x (x, z).
     * @returns {Float32Array}
     */
    passages() {
        const ret = wasm.game_passages(this.__wbg_ptr);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * Pointer to one float per pedestrian: eased ground height under the feet.
     * @returns {number}
     */
    ped_y_ptr() {
        const ret = wasm.game_ped_y_ptr(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @param {number} x
     * @param {number} z
     * @param {number} yaw
     * @param {number} speed
     */
    place_player(x, z, yaw, speed) {
        wasm.game_place_player(this.__wbg_ptr, x, z, yaw, speed);
    }
    /**
     * Put the player on a station floor (debug teleport): false if no floor is there.
     * @param {number} x
     * @param {number} z
     * @param {number} y
     * @returns {boolean}
     */
    place_under(x, z, y) {
        const ret = wasm.game_place_under(this.__wbg_ptr, x, z, y);
        return ret !== 0;
    }
    /**
     * Sprint build-up 0..1.
     * @returns {number}
     */
    player_boost() {
        const ret = wasm.game_player_boost(this.__wbg_ptr);
        return ret;
    }
    /**
     * The level the player is on (see spawn_at).
     * @returns {number}
     */
    player_level() {
        const ret = wasm.game_player_level(this.__wbg_ptr);
        return ret;
    }
    /**
     * Pointer to 6 floats: x, y, z, yaw, speed, phase.
     * @returns {number}
     */
    player_ptr() {
        const ret = wasm.game_player_ptr(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * The plinths under buildings lifted on their downhill side (kta_core::World::plinths):
     * ax, az, bx, bz, pad, foot, plain per wall. Call after `set_hill` (its houses are left out).
     * @returns {Float32Array}
     */
    plinths() {
        const ret = wasm.game_plinths(this.__wbg_ptr);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * Model instances of one prop cell: model, x, y, z, yaw, sx, sy, sz per instance.
     * @param {number} cx
     * @param {number} cz
     * @returns {Float32Array}
     */
    prop_cell_instances(cx, cz) {
        const ret = wasm.game_prop_cell_instances(this.__wbg_ptr, cx, cz);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * Prop cells that may hold something: flattened (cx, cz, 0). Cell size is 128 m.
     * @returns {Int32Array}
     */
    prop_cells() {
        const ret = wasm.game_prop_cells(this.__wbg_ptr);
        var v1 = getArrayI32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * Primitives in the prop cells built so far.
     * @returns {number}
     */
    prop_count() {
        const ret = wasm.game_prop_count(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * `add_under_boxes` a slice at a time: push the boxes in parts, then begin the rebuild of
     * the wall grids and step it (about `work` segments a call) until it returns true; the
     * walls before stay in use until then.
     * @param {Float32Array | number[]} b
     */
    push_under_boxes(b) {
        const ptr0 = passArrayF32ToWasm0(b, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        wasm.game_push_under_boxes(this.__wbg_ptr, ptr0, len0);
    }
    /**
     * The same with each box's foot in place of its level (see Underground::push_boxes_on).
     * @param {Float32Array | number[]} b
     */
    push_under_boxes_on(b) {
        const ptr0 = passArrayF32ToWasm0(b, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        wasm.game_push_under_boxes_on(this.__wbg_ptr, ptr0, len0);
    }
    /**
     * Level crossings: x, z, kind, track direction x, z, road direction x, z, road half width,
     * reach of its tracks from the centre (9 each; kta_core::data::xing).
     * @returns {Float32Array}
     */
    rail_crossings() {
        const ret = wasm.game_rail_crossings(this.__wbg_ptr);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * Railway fences and walls: per fence kind (0 mesh, 1 noise wall, 2 retaining wall), side,
     * point count, then x, y, z per point.
     * @returns {Float32Array}
     */
    rail_fences() {
        const ret = wasm.game_rail_fences(this.__wbg_ptr);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * Viaduct piers: x, z, direction x, z, deck half width, rail level (6 each).
     * @returns {Float32Array}
     */
    rail_piers() {
        const ret = wasm.game_rail_piers(this.__wbg_ptr);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * Surface and elevated railway tracks (kta_core::railway): per track kind, n, width, flags,
     * point count, then x, rail level, z, deck (1: a road passes under) per point.
     * @returns {Float32Array}
     */
    rail_tracks() {
        const ret = wasm.game_rail_tracks(this.__wbg_ptr);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * Subway track centrelines of the loaded tiles (OSM railway=subway ways, cut at the tile
     * edges with the cut point in both pieces): line (kta_core::data::rail_line, 0 unknown),
     * n, then n (x, z) pairs per way. Called once, when the player first rides a train.
     * @returns {Float32Array}
     */
    rails() {
        const ret = wasm.game_rails(this.__wbg_ptr);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * The game has set itself up: walking-surface cells far from the player may be dropped.
     */
    release_boot() {
        wasm.game_release_boot(this.__wbg_ptr);
    }
    /**
     * Circle pushed out of building walls: [x, z].
     * @param {number} x
     * @param {number} z
     * @param {number} r
     * @returns {Float32Array}
     */
    resolve_circle(x, z, r) {
        const ret = wasm.game_resolve_circle(this.__wbg_ptr, x, z, r);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * The roads that are bridges across the Han off the ground (kta_core::riverdeck), by index:
     * render/hanriver.ts builds them.
     * @returns {Uint32Array}
     */
    river_decks() {
        const ret = wasm.game_river_decks(this.__wbg_ptr);
        var v1 = getArrayU32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * As `level_piers`, under the bridges across the Han (also where they would stand in the water).
     * @returns {Float32Array}
     */
    river_piers() {
        const ret = wasm.game_river_piers(this.__wbg_ptr);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * Mesh the carriageways and pavements of one streaming cell; describe it like roads_desc
     * (valid until the next call).
     * @param {number} cx
     * @param {number} cz
     * @returns {Uint32Array}
     */
    road_cell(cx, cz) {
        const ret = wasm.game_road_cell(this.__wbg_ptr, cx, cz);
        var v1 = getArrayU32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * Number of roads (way indices from here on in `road_levels` are tunnels).
     * @returns {number}
     */
    road_count() {
        const ret = wasm.game_road_count(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * Per road (the order of `minimap_roads`): flags (kta_core::data::ext), layer, tagged lanes,
     * edge byte, four bytes each.
     * @returns {Uint8Array}
     */
    road_ext() {
        const ret = wasm.game_road_ext(this.__wbg_ptr);
        var v1 = getArrayU8FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 1, 1);
        return v1;
    }
    /**
     * Roads off the ground (kta_core::roadlevel): per way (road index, or road count + tunnel
     * index) half width, n, then n (x, y, z): the solved height profile.
     * @returns {Float32Array}
     */
    road_levels() {
        const ret = wasm.game_road_levels(this.__wbg_ptr);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * [pos_ptr, pos_len, attr_ptr, attr_len, idx_ptr, idx_len, nrm_ptr, nrm_len] of the road
     * cell built last.
     * @returns {Uint32Array}
     */
    roads_desc() {
        const ret = wasm.game_roads_desc(this.__wbg_ptr);
        var v1 = getArrayU32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * Roads with a point within `r` of (x, z): kind, width, n, then n (x, z) pairs each. The layers that
     * stand things on the ground ask this, so the walks in the sky (Levels::sky) are left out.
     * @param {number} x
     * @param {number} z
     * @param {number} r
     * @returns {Float32Array}
     */
    roads_near(x, z, r) {
        const ret = wasm.game_roads_near(this.__wbg_ptr, x, z, r);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * Roadside barriers (kta_core::roadside): per line kind (1 guardrail, 2 concrete barrier,
     * 3 noise wall), side, n, then n (x, z) pairs.
     * @returns {Float32Array}
     */
    roadside() {
        const ret = wasm.game_roadside(this.__wbg_ptr);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * Which of the points (x, z pairs) lie under a building (1) and which do not.
     * @param {Float32Array | number[]} xz
     * @returns {Uint8Array}
     */
    roofed(xz) {
        const ptr0 = passArrayF32ToWasm0(xz, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.game_roofed(this.__wbg_ptr, ptr0, len0);
        var v2 = getArrayU8FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 1, 1);
        return v2;
    }
    /**
     * @param {number} x
     * @param {number} z
     * @param {number} r
     * @param {number} secs
     * @returns {number}
     */
    scare_pedestrians(x, z, r, secs) {
        const ret = wasm.game_scare_pedestrians(this.__wbg_ptr, x, z, r, secs);
        return ret >>> 0;
    }
    /**
     * Hand over the university campuses (the `flat` of <region>.campus.json): returns the
     * building chunks to mesh again (World::set_campus).
     * @param {Float32Array | number[]} flat
     * @returns {Uint32Array}
     */
    set_campus(flat) {
        const ptr0 = passArrayF32ToWasm0(flat, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.game_set_campus(this.__wbg_ptr, ptr0, len0);
        var v2 = getArrayU32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v2;
    }
    /**
     * Hand over the apartment complexes (the `flat` of <region>.complexes.json): returns the
     * building chunks to mesh again (World::set_complexes).
     * @param {Float32Array | number[]} flat
     * @returns {Uint32Array}
     */
    set_complexes(flat) {
        const ptr0 = passArrayF32ToWasm0(flat, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.game_set_complexes(this.__wbg_ptr, ptr0, len0);
        var v2 = getArrayU32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v2;
    }
    /**
     * Number of pedestrians out on the street (the first `n` of the crowd).
     * @param {number} n
     */
    set_crowd_active(n) {
        wasm.game_set_crowd_active(this.__wbg_ptr, n);
    }
    /**
     * @param {number} n
     */
    set_crowd_cars(n) {
        wasm.game_set_crowd_cars(this.__wbg_ptr, n);
    }
    /**
     * Hour of the day for the crowd (runners come out mornings and evenings).
     * @param {number} h
     */
    set_crowd_hour(h) {
        wasm.game_set_crowd_hour(this.__wbg_ptr, h);
    }
    /**
     * How crowded this street gets against an ordinary one (Crowd::set_press).
     * @param {number} k
     */
    set_crowd_press(k) {
        wasm.game_set_crowd_press(this.__wbg_ptr, k);
    }
    /**
     * @param {number} k
     */
    set_crowd_rest(k) {
        wasm.game_set_crowd_rest(this.__wbg_ptr, k);
    }
    /**
     * @param {Uint8Array | number[]} s
     */
    set_crowd_sitters(s) {
        const ptr0 = passArray8ToWasm0(s, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        wasm.game_set_crowd_sitters(this.__wbg_ptr, ptr0, len0);
    }
    /**
     * Pace factors per pedestrian (same order as the crowd).
     * @param {Float32Array | number[]} f
     */
    set_crowd_speeds(f) {
        const ptr0 = passArrayF32ToWasm0(f, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        wasm.game_set_crowd_speeds(this.__wbg_ptr, ptr0, len0);
    }
    /**
     * Driving: the core stops moving the player itself (see place_player).
     * @param {boolean} on
     */
    set_driving(on) {
        wasm.game_set_driving(this.__wbg_ptr, on);
    }
    /**
     * Open or shut fare gate lane i (see under_gate_pieces).
     * @param {number} i
     * @param {boolean} open
     */
    set_gate_open(i, open) {
        wasm.game_set_gate_open(this.__wbg_ptr, i, open);
    }
    /**
     * Places to stand with others (sim/gather.ts): x, z, yaw, way in x, z, company, kind, seconds
     * each; the circles passers-by walk round (x, z, radius each).
     * @param {Float32Array | number[]} s
     * @param {Float32Array | number[]} circles
     */
    set_gather(s, circles) {
        let ptr0, len0, ptr1, len1;
        try {
            ptr0 = passArrayF32ToWasm0(s, wasm.__wbindgen_malloc);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passArrayF32ToWasm0(circles, wasm.__wbindgen_malloc);
            len1 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 4, 4); }
            if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 4, 4); }
            throw e;
        }
        wasm.game_set_gather(this.__wbg_ptr, ptr0, len0, ptr1, len1);
    }
    /**
     * Lay out a hillside zone's small steps (kta_core::hill; the `flat` of <region>.hillside.json)
     * after `set_terrain`: returns the building chunks to mesh again.
     * @param {Float32Array | number[]} flat
     * @returns {Uint32Array}
     */
    set_hill(flat) {
        const ptr0 = passArrayF32ToWasm0(flat, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.game_set_hill(this.__wbg_ptr, ptr0, len0);
        var v2 = getArrayU32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v2;
    }
    /**
     * Make the alley clutter of a quality tier solid (call once, at start).
     * @param {number} density
     */
    set_kit_density(density) {
        wasm.game_set_kit_density(this.__wbg_ptr, density);
    }
    /**
     * Moving vehicles for player collision: x, z, yaw, half width, half length per car.
     * @param {Float32Array | number[]} a
     */
    set_movers(a) {
        const ptr0 = passArrayF32ToWasm0(a, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        wasm.game_set_movers(this.__wbg_ptr, ptr0, len0);
    }
    /**
     * Jump / vault state from JS: feet height above the ground, and whether airborne.
     * `vx, vz`: velocity forced during a vault or roll (0, 0 = none).
     * @param {number} lift
     * @param {boolean} air
     * @param {number} vx
     * @param {number} vz
     */
    set_player_air(lift, air, vx, vz) {
        wasm.game_set_player_air(this.__wbg_ptr, lift, air, vx, vz);
    }
    /**
     * The player's standing height above the pavement (a roof, a car's roof: web/src/play/climb.ts).
     * @param {number} h
     */
    set_player_floor(h) {
        wasm.game_set_player_floor(this.__wbg_ptr, h);
    }
    /**
     * Places to sit on the street (sim/seats.ts): x, z, yaw each; how likely people are to sit
     * down (0..1, the weather); who can be drawn seated (0/1 each).
     * @param {Float32Array | number[]} s
     */
    set_seats(s) {
        const ptr0 = passArrayF32ToWasm0(s, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        wasm.game_set_seats(this.__wbg_ptr, ptr0, len0);
    }
    /**
     * The junction signals' clock in seconds (render/signals.ts), every frame before `step`:
     * people cross by the lamps as they are drawn.
     * @param {number} t
     */
    set_signal_clock(t) {
        wasm.game_set_signal_clock(this.__wbg_ptr, t);
    }
    /**
     * The height field the screen lifts the world by (web/src/render/terrain.ts): head is
     * [x0, z0, step, nx, nz], `t` the heights per point, row z. Call before meshing chunks.
     * @param {Float32Array | number[]} head
     * @param {Float32Array | number[]} t
     * @returns {boolean}
     */
    set_terrain(head, t) {
        let ptr0, len0, ptr1, len1;
        try {
            ptr0 = passArrayF32ToWasm0(head, wasm.__wbindgen_malloc);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passArrayF32ToWasm0(t, wasm.__wbindgen_malloc);
            len1 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 4, 4); }
            if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 4, 4); }
            throw e;
        }
        const ret = wasm.game_set_terrain(this.__wbg_ptr, ptr0, len0, ptr1, len1);
        return ret !== 0;
    }
    /**
     * @param {boolean} on
     */
    set_under_enabled(on) {
        wasm.game_set_under_enabled(this.__wbg_ptr, on);
    }
    /**
     * Rooms below the street added by the game (black markets), replacing the last set: see
     * Underground::set_rooms for the layout of `spaces` (10 floats each) and `walls` (6 each).
     * @param {Float32Array | number[]} spaces
     * @param {Float32Array | number[]} walls
     */
    set_under_rooms(spaces, walls) {
        let ptr0, len0, ptr1, len1;
        try {
            ptr0 = passArrayF32ToWasm0(spaces, wasm.__wbindgen_malloc);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passArrayF32ToWasm0(walls, wasm.__wbindgen_malloc);
            len1 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 4, 4); }
            if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 4, 4); }
            throw e;
        }
        wasm.game_set_under_rooms(this.__wbg_ptr, ptr0, len0, ptr1, len1);
    }
    /**
     * Hand over the use sites' facade types (the `restyle` of <region>.uses.json): returns the
     * building chunks to mesh again (World::set_uses).
     * @param {Float32Array | number[]} flat
     * @returns {Uint32Array}
     */
    set_uses(flat) {
        const ptr0 = passArrayF32ToWasm0(flat, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.game_set_uses(this.__wbg_ptr, ptr0, len0);
        var v2 = getArrayU32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v2;
    }
    /**
     * Doorways in building walls the player walks through (x0, z0, x1, z1, head height each, on
     * the wall line): the street shops' doors (web/src/play/stores.ts). Replaces the last set.
     * @param {Float32Array | number[]} g
     */
    set_wall_gaps(g) {
        const ptr0 = passArrayF32ToWasm0(g, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        wasm.game_set_wall_gaps(this.__wbg_ptr, ptr0, len0);
    }
    /**
     * The lists set_complexes, set_uses and set_campus get later, before the signs are read
     * (World::settle_signs).
     * @param {Float32Array | number[]} complexes
     * @param {Float32Array | number[]} uses
     * @param {Float32Array | number[]} campus
     */
    settle_signs(complexes, uses, campus) {
        let ptr0, len0, ptr1, len1, ptr2, len2;
        try {
            ptr0 = passArrayF32ToWasm0(complexes, wasm.__wbindgen_malloc);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passArrayF32ToWasm0(uses, wasm.__wbindgen_malloc);
            len1 = WASM_VECTOR_LEN;
            ptr2 = passArrayF32ToWasm0(campus, wasm.__wbindgen_malloc);
            len2 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr2) { wasm.__wbindgen_free(ptr2, len2 * 4, 4); }
            if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 4, 4); }
            if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 4, 4); }
            throw e;
        }
        wasm.game_settle_signs(this.__wbg_ptr, ptr0, len0, ptr1, len1, ptr2, len2);
    }
    /**
     * The map's own are drawn again (World::show_buildings).
     * @param {Float32Array | number[]} pts
     * @returns {Uint32Array}
     */
    show_buildings(pts) {
        const ptr0 = passArrayF32ToWasm0(pts, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.game_show_buildings(this.__wbg_ptr, ptr0, len0);
        var v2 = getArrayU32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v2;
    }
    /**
     * Walking-surface height under each signal head (found while the core set up).
     * @returns {Float32Array}
     */
    signal_head_ys() {
        const ret = wasm.game_signal_head_ys(this.__wbg_ptr);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * Signal heads: kind (0 vehicle, 1 pedestrian), x, z, yaw, group, site, reach.
     * @returns {Float32Array}
     */
    signal_heads() {
        const ret = wasm.game_signal_heads(this.__wbg_ptr);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * Junction points of signal sites: x, z, widest half width, site.
     * @returns {Float32Array}
     */
    signal_points() {
        const ret = wasm.game_signal_points(this.__wbg_ptr);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * Signalised junction sites: x, z, axis yaw, id.
     * @returns {Float32Array}
     */
    signal_sites() {
        const ret = wasm.game_signal_sites(this.__wbg_ptr);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * Flattened signs: x, y, z, yaw, w, h, label, flags (bit 0 vertical, bits 1-3 mount).
     * @returns {Float32Array}
     */
    signs() {
        const ret = wasm.game_signs(this.__wbg_ptr);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * [pos_ptr, pos_len, alpha_ptr, alpha_len, idx_ptr, idx_len] for ground contact shadows.
     * @returns {Uint32Array}
     */
    skirt_desc() {
        const ret = wasm.game_skirt_desc(this.__wbg_ptr);
        var v1 = getArrayU32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * Roads that are walks on a deck of their own (kta_core::skywalk).
     * @returns {Uint32Array}
     */
    sky_ways() {
        const ret = wasm.game_sky_ways(this.__wbg_ptr);
        var v1 = getArrayU32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * @param {number} x
     * @param {number} z
     */
    spawn(x, z) {
        wasm.game_spawn(this.__wbg_ptr, x, z);
    }
    /**
     * Put the player on the floor under height `y` at (x, z), on its level (kta_core::level): 0 the
     * street, 1 a station, 2 a road off the ground. Returns the level.
     * @param {number} x
     * @param {number} z
     * @param {number} y
     * @returns {number}
     */
    spawn_at(x, z, y) {
        const ret = wasm.game_spawn_at(this.__wbg_ptr, x, z, y);
        return ret;
    }
    /**
     * [pos_ptr, pos_len, alpha_ptr, alpha_len, idx_ptr, idx_len] for night light spill.
     * @returns {Uint32Array}
     */
    spill_desc() {
        const ret = wasm.game_spill_desc(this.__wbg_ptr);
        var v1 = getArrayU32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * A body of radius r with its feet at y: [x, z, floor, level], out of its own level's walls.
     * @param {number} x
     * @param {number} z
     * @param {number} y
     * @param {number} r
     * @returns {Float32Array}
     */
    stand(x, z, y, r) {
        const ret = wasm.game_stand(this.__wbg_ptr, x, z, y, r);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * @param {number} dt
     * @param {number} bits
     * @param {number} fx
     * @param {number} fz
     */
    step(dt, bits, fx, fz) {
        wasm.game_step(this.__wbg_ptr, dt, bits, fx, fz);
    }
    /**
     * Stop lines: x, z, yaw, width.
     * @returns {Float32Array}
     */
    stop_lines() {
        const ret = wasm.game_stop_lines(this.__wbg_ptr);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * @param {number} i
     * @returns {string}
     */
    stop_name(i) {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm.game_stop_name(this.__wbg_ptr, i);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * Bus stops: x, z, yaw, kind per stop (kta_core::data::stop).
     * @returns {Float32Array}
     */
    stops() {
        const ret = wasm.game_stops(this.__wbg_ptr);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * Columns in the channels: x, z, yaw, half x, half z, top y, kind (0 under an overhanging
     * street, 1 a road deck, 2 a footbridge, 3 a railway, 4 the foot of a viaduct pier or a wall of a
     * station's shaft, 5 that shaft's lid).
     * @returns {Float32Array}
     */
    stream_columns() {
        const ret = wasm.game_stream_columns(this.__wbg_ptr);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * Heights of the streams' beds, terraces and slopes at points x, z .. (NaN outside every
     * channel); the stairs along the walls count when `stairs`.
     * @param {Float32Array | number[]} xz
     * @param {boolean} stairs
     * @returns {Float32Array}
     */
    stream_heights(xz, stairs) {
        const val2 = +stairs;
        const ptr0 = passArrayF32ToWasm0(xz, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.game_stream_heights(this.__wbg_ptr, ptr0, len0, val2);
        var v3 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v3;
    }
    /**
     * The openings of the segments in `on` as a cut mask (kta_core::channel `mask`).
     * @param {number} x0
     * @param {number} z0
     * @param {number} n
     * @param {number} cell
     * @param {number} range
     * @param {Uint32Array | number[]} on
     * @returns {Uint8Array}
     */
    stream_mask(x0, z0, n, cell, range, on) {
        const val2 = +x0;
        const val3 = +z0;
        const val4 = +n;
        const val5 = +cell;
        const val6 = +range;
        const ptr0 = passArray32ToWasm0(on, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.game_stream_mask(this.__wbg_ptr, val2, val3, val4, val5, val6, ptr0, len0);
        var v7 = getArrayU8FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 1, 1);
        return v7;
    }
    /**
     * For points x, z ..: 1 over a stream's opening or an underpass's open cutting, or within `pad` m
     * of its edge (bridges over it count).
     * @param {Float32Array | number[]} xz
     * @param {number} pad
     * @returns {Uint8Array}
     */
    stream_over(xz, pad) {
        const val2 = +pad;
        const ptr0 = passArrayF32ToWasm0(xz, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.game_stream_over(this.__wbg_ptr, ptr0, len0, val2);
        var v3 = getArrayU8FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 1, 1);
        return v3;
    }
    /**
     * The streams' parapets: style (0 along an opening, 1 along a deck), points, then x, z each.
     * @returns {Float32Array}
     */
    stream_parapets() {
        const ret = wasm.game_stream_parapets(this.__wbg_ptr);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * Sections a..=b of stream `k`, 45 numbers each (kta_core::channel `sections`).
     * @param {number} k
     * @param {number} a
     * @param {number} b
     * @returns {Float32Array}
     */
    stream_sections(k, a, b) {
        const ret = wasm.game_stream_sections(this.__wbg_ptr, k, a, b);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * Streaming statistics: walking-surface cells held, their bytes, cells built so far, WASM
     * heap bytes in use by the map's resident data (approximate).
     * @returns {Float64Array}
     */
    stream_stats() {
        const ret = wasm.game_stream_stats(this.__wbg_ptr);
        var v1 = getArrayF64FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 8, 8);
        return v1;
    }
    /**
     * The trees on the floor of the wide valleys: x, z, height, kind (0 willow, 1 poplar), 0..1 each.
     * @returns {Float32Array}
     */
    stream_trees() {
        const ret = wasm.game_stream_trees(this.__wbg_ptr);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * No ground at street level here: over an open channel, off its decks.
     * @param {number} x
     * @param {number} z
     * @returns {boolean}
     */
    stream_void(x, z) {
        const ret = wasm.game_stream_void(this.__wbg_ptr, x, z);
        return ret !== 0;
    }
    /**
     * Depth of the stream's water at (x, z) (0: dry, or no stream).
     * @param {number} x
     * @param {number} z
     * @returns {number}
     */
    stream_wade(x, z) {
        const ret = wasm.game_stream_wade(this.__wbg_ptr, x, z);
        return ret;
    }
    /**
     * The street-name plates and speed limits on the signal masts (kta_core::streetsigns::PLATE
     * floats each), and the direction boards (BOARD floats each).
     * @returns {Float32Array}
     */
    street_plates() {
        const ret = wasm.game_street_plates(this.__wbg_ptr);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * Avenue styles (kta_core::streets): x0, z0, cell, width, height of the raster.
     * @returns {Float32Array}
     */
    street_style_box() {
        const ret = wasm.game_street_style_box(this.__wbg_ptr);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * Avenue styles (kta_core::streets::style), one byte per cell, row by row (z rows).
     * @returns {Uint8Array}
     */
    street_styles() {
        const ret = wasm.game_street_styles(this.__wbg_ptr);
        var v1 = getArrayU8FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 1, 1);
        return v1;
    }
    /**
     * Contact shadows (spill false) or night light spill (spill true) of one streaming cell:
     * [pos_ptr, pos_len, alpha_ptr, alpha_len, idx_ptr, idx_len] (valid until the next call).
     * @param {number} cx
     * @param {number} cz
     * @param {boolean} spill
     * @returns {Uint32Array}
     */
    strip_cell(cx, cz, spill) {
        const ret = wasm.game_strip_cell(this.__wbg_ptr, cx, cz, spill);
        var v1 = getArrayU32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * Footprints near (x, z) that can be stood on (kta_core::climb): per surface [kind, tag,
     * top, n, x0, z0, ..].
     * @param {number} x
     * @param {number} z
     * @param {number} r
     * @param {number} max_top
     * @returns {Float32Array}
     */
    surfaces_near(x, z, r, max_top) {
        const ret = wasm.game_surfaces_near(this.__wbg_ptr, x, z, r, max_top);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * Tactile paving: x, y, z, yaw, size x, size z, kind (0 dots, 1 lines).
     * @returns {Float32Array}
     */
    tactile() {
        const ret = wasm.game_tactile(this.__wbg_ptr);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * How far the player fell into a channel since the last call (m, 0: no landing).
     * @returns {number}
     */
    take_fall() {
        const ret = wasm.game_take_fall(this.__wbg_ptr);
        return ret;
    }
    /**
     * Overhead wire spans, handed over once (the core keeps none afterwards): ax, ay, az, bx,
     * by, bz, sag, segments per span; the client draws each as `segments` straight pieces
     * sagging by `sag` at mid-span.
     * @returns {Float32Array}
     */
    take_wire_spans() {
        const ret = wasm.game_take_wire_spans(this.__wbg_ptr);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * The tunnels' names, a line each (empty: none).
     * @returns {string}
     */
    tunnel_names() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm.game_tunnel_names(this.__wbg_ptr);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * Where the tunnels are too shallow for a roof and lie open: way, from, to (m along) each.
     * @returns {Float32Array}
     */
    tunnel_open() {
        const ret = wasm.game_tunnel_open(this.__wbg_ptr);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * For points x, z ..: 1 over an underpass's open cutting or within `pad` m of its edge.
     * @param {Float32Array | number[]} xz
     * @param {number} pad
     * @returns {Uint8Array}
     */
    tunnel_over(xz, pad) {
        const val2 = +pad;
        const ptr0 = passArrayF32ToWasm0(xz, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.game_tunnel_over(this.__wbg_ptr, ptr0, len0, val2);
        var v3 = getArrayU8FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 1, 1);
        return v3;
    }
    /**
     * Tunnels: per tunnel kind, width, layer, n, then n (x, z).
     * @returns {Float32Array}
     */
    tunnels() {
        const ret = wasm.game_tunnels(this.__wbg_ptr);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * The player carried into a frame turned by `a` (rad): turn the velocity with it
     * (walking on and off a subway car, whose inside is simulated in its own room).
     * @param {number} a
     */
    turn_player(a) {
        wasm.game_turn_player(this.__wbg_ptr, a);
    }
    /**
     * The belts that carry a walker (escalators and walkways of the transfers), 8 floats each:
     * x, z, yaw, half width, half length, floor at -local z, floor at +local z, speed along
     * local z (over the plan, m/s).
     * @returns {Float32Array}
     */
    under_belts() {
        const ret = wasm.game_under_belts(this.__wbg_ptr);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * Ceiling height above the player while underground (camera clamp).
     * @param {number} x
     * @param {number} z
     * @param {number} y
     * @returns {number}
     */
    under_ceiling(x, z, y) {
        const ret = wasm.game_under_ceiling(this.__wbg_ptr, x, z, y);
        return ret;
    }
    /**
     * Station features: kind, x, y, z, yaw, a, b (see kta_core::subway::F_*).
     * @returns {Float32Array}
     */
    under_features() {
        const ret = wasm.game_under_features(this.__wbg_ptr);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * Fare gate lines in pieces (kta_core::subway::gate_pieces), 10 floats each: kind (0 fence,
     * 1 cabinet, 2 lane, 3 wide lane), centre x, floor y, centre z, the line's yaw, width along
     * the line, length across it, the paid side (+1 / -1 along the line's local z), the lane
     * index for `set_gate_open` (-1 for fences and cabinets), and the gate line's index.
     * @returns {Float32Array}
     */
    under_gate_pieces() {
        const ret = wasm.game_under_gate_pieces(this.__wbg_ptr);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * The ways of the links one after the other: x, floor y, z per point.
     * @returns {Float32Array}
     */
    under_link_paths() {
        const ret = wasm.game_under_link_paths(this.__wbg_ptr);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * The links between lines, 8 floats each: station name index, line, line, 1 inside the
     * gates, length of the passage, walk from platform to platform (0: not measured), the real
     * walk (0: not known), number of points of its way (under_link_paths).
     * @returns {Float32Array}
     */
    under_links() {
        const ret = wasm.game_under_links(this.__wbg_ptr);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * Inside the fare gates of a planned station there: its floor's line; -1: not.
     * @param {number} x
     * @param {number} y
     * @param {number} z
     * @returns {number}
     */
    under_paid_at(x, y, z) {
        const ret = wasm.game_under_paid_at(this.__wbg_ptr, x, y, z);
        return ret;
    }
    /**
     * The planned station the point stands in (-1: none).
     * @param {number} x
     * @param {number} y
     * @param {number} z
     * @returns {number}
     */
    under_plan_at(x, y, z) {
        const ret = wasm.game_under_plan_at(this.__wbg_ptr, x, y, z);
        return ret;
    }
    /**
     * A body part underground (ragdolls): [x, z] pushed out of the station walls at height y,
     * and the floor there nearest y (NaN: no station space).
     * @param {number} x
     * @param {number} z
     * @param {number} y
     * @param {number} r
     * @returns {Float32Array}
     */
    under_point(x, z, y, r) {
        const ret = wasm.game_under_point(this.__wbg_ptr, x, z, y, r);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * @param {number} work
     * @returns {boolean}
     */
    under_rebuild_step(work) {
        const ret = wasm.game_under_rebuild_step(this.__wbg_ptr, work);
        return ret !== 0;
    }
    /**
     * The station rooms at (x, z), 3 floats each: the space (as in under_spaces), its floor there
     * and how high it is.
     * @param {number} x
     * @param {number} z
     * @returns {Float32Array}
     */
    under_rooms_at(x, z) {
        const ret = wasm.game_under_rooms_at(this.__wbg_ptr, x, z);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * The way on foot between two points of a planned station, x, y, z each: through the fare
     * gates' lanes, round everything solid, along the belts. Empty where there is none.
     * @param {number} x0
     * @param {number} y0
     * @param {number} z0
     * @param {number} x1
     * @param {number} y1
     * @param {number} z1
     * @returns {Float32Array}
     */
    under_route(x0, y0, z0, x1, y1, z1) {
        const ret = wasm.game_under_route(this.__wbg_ptr, x0, y0, z0, x1, y1, z1);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * Planned station k as chunks [type, n, ...n floats] (kta_core::station_shape::shape).
     * @param {number} k
     * @returns {Float32Array}
     */
    under_shape(k) {
        const ret = wasm.game_under_shape(this.__wbg_ptr, k);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * How many stations are laid from a plan of their real shape.
     * @returns {number}
     */
    under_shapes() {
        const ret = wasm.game_under_shapes(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * Whose each space is (same order as under_spaces), 7 floats each: line, the other line of a
     * transfer (0: none), use (0 the line's own box, 1 street exit, 2 transfer), form of a
     * transfer piece (0 flat, 1 ramp, 2 stair, 3 flat with a moving walkway, 4 platforms that
     * cross), 1 inside the fare gates, link number + 1 (0: none), station name index + 1.
     * @returns {Float32Array}
     */
    under_space_tags() {
        const ret = wasm.game_under_space_tags(this.__wbg_ptr);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * Station spaces: kind, cx, cz, yaw, hx, hz, y0, y1, clear, level, open_start (11 floats each).
     * @returns {Float32Array}
     */
    under_spaces() {
        const ret = wasm.game_under_spaces(this.__wbg_ptr);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * Where the transfer signs hang, 8 floats each: x, floor y, z, yaw (the walker who reads it
     * goes along it), the line it points to, the line he comes from, place (0 way in, 1 along
     * the passage, 2 at a bend or flight), link number + 1.
     * @returns {Float32Array}
     */
    under_transfer_signs() {
        const ret = wasm.game_under_transfer_signs(this.__wbg_ptr);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * Look for the ways from (x, y, z) to each of `goals` (x, y, z, reach) in planned station k, or
     * (`back`) from each of them to it (one search at a time; needs the grid); `seed` picks among a
     * bank's lanes.
     * @param {number} k
     * @param {number} x
     * @param {number} y
     * @param {number} z
     * @param {Float32Array | number[]} goals
     * @param {boolean} back
     * @param {number} seed
     * @returns {boolean}
     */
    under_walk_ask(k, x, y, z, goals, back, seed) {
        const val2 = +k;
        const val3 = +x;
        const val4 = +y;
        const val5 = +z;
        const val6 = +back;
        const val7 = +seed;
        const ptr0 = passArrayF32ToWasm0(goals, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.game_under_walk_ask(this.__wbg_ptr, val2, val3, val4, val5, ptr0, len0, val6, val7);
        return ret !== 0;
    }
    /**
     * @param {number} k
     */
    under_walk_drop(k) {
        wasm.game_under_walk_drop(this.__wbg_ptr, k);
    }
    /**
     * Planned station k's walking grid, made a little at a time (`work` cells looked at): true
     * once it is there.
     * @param {number} k
     * @param {number} work
     * @returns {boolean}
     */
    under_walk_grid(k, work) {
        const ret = wasm.game_under_walk_grid(this.__wbg_ptr, k, work);
        return ret !== 0;
    }
    /**
     * On with it for `work` places: nothing while they are looked for, then per goal the number of
     * its way's points (0: there is none) and the points.
     * @param {number} work
     * @returns {Float32Array | undefined}
     */
    under_walk_step(work) {
        const ret = wasm.game_under_walk_step(this.__wbg_ptr, work);
        let v1;
        if (ret[0] !== 0) {
            v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
            wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        }
        return v1;
    }
    /**
     * The space each piece of `under_walls` belongs to.
     * @returns {Uint32Array}
     */
    under_wall_of() {
        const ret = wasm.game_under_wall_of(this.__wbg_ptr);
        var v1 = getArrayU32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * Station wall pieces: x0, z0, x1, z1, floor y0, floor y1, clear height, level.
     * @returns {Float32Array}
     */
    under_walls() {
        const ret = wasm.game_under_walls(this.__wbg_ptr);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * @returns {boolean}
     */
    underground() {
        const ret = wasm.game_underground(this.__wbg_ptr);
        return ret !== 0;
    }
    unfold() {
        wasm.game_unfold(this.__wbg_ptr);
    }
    /**
     * Exits of elevated stations, whose stairs climb (kta_core::subway, the station's own spaces
     * and render/aboveground.ts draw them; entrance.ts leaves them out): entrance index, the
     * way the flights run up, the concourse floor they reach, the switchback's side.
     * @returns {Float32Array}
     */
    up_exits() {
        const ret = wasm.game_up_exits(this.__wbg_ptr);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * A vehicle moving on (or onto) a road off the ground: [x, z, y, on] (World::vehicle_deck).
     * @param {number} x0
     * @param {number} z0
     * @param {number} x1
     * @param {number} z1
     * @param {number} y
     * @param {number} r
     * @returns {Float32Array}
     */
    vehicle_deck(x0, z0, x1, z1, y, r) {
        const ret = wasm.game_vehicle_deck(this.__wbg_ptr, x0, z0, x1, z1, y, r);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * Street stairs lead down once the station is drawn.
     * Player vehicle against the station: [x, z, y, underground] (see World::vehicle_under).
     * @param {number} px
     * @param {number} pz
     * @param {number} x
     * @param {number} z
     * @param {number} y
     * @param {number} r
     * @returns {Float32Array}
     */
    vehicle_under(px, pz, x, z, y, r) {
        const ret = wasm.game_vehicle_under(this.__wbg_ptr, px, pz, x, z, y, r);
        var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * Debug: seconds of walk time left by the core's own clock (as `Signals.walkLeft`).
     * @param {number} site
     * @param {number} group
     * @returns {number}
     */
    walk_left(site, group) {
        const ret = wasm.game_walk_left(this.__wbg_ptr, site, group);
        return ret;
    }
    /**
     * The street each wall of `facade_cell` faces (3 main road, 4 back street, 0 none), and in
     * bits 3-4 what may hang on its building (0 free, 1 nothing, 2 the map's ground-floor signs;
     * see World::wall_roads).
     * @param {number} cx
     * @param {number} cz
     * @returns {Uint8Array}
     */
    wall_roads(cx, cz) {
        const ret = wasm.game_wall_roads(this.__wbg_ptr, cx, cz);
        var v1 = getArrayU8FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 1, 1);
        return v1;
    }
}
if (Symbol.dispose) Game.prototype[Symbol.dispose] = Game.prototype.free;

/**
 * The world built a stage at a time (kta_core::WorldBoot): JS yields between `step` calls so
 * the page keeps answering while the whole map is set up (seconds in one call otherwise, which
 * browsers report as an unresponsive page).
 */
export class GameBoot {
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        GameBootFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_gameboot_free(ptr, 0);
    }
    /**
     * Stages done, of `stages()`.
     * @returns {number}
     */
    done() {
        const ret = wasm.gameboot_done(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * The game, once every stage has run (this object is used up).
     * @returns {Game}
     */
    finish() {
        const ptr = this.__destroy_into_raw();
        const ret = wasm.gameboot_finish(ptr);
        return Game.__wrap(ret);
    }
    /**
     * @param {Uint8Array | number[]} data
     * @param {number} seed
     * @param {number} crowd
     */
    constructor(data, seed, crowd) {
        const val2 = +seed;
        const val3 = +crowd;
        const ptr0 = passArray8ToWasm0(data, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.gameboot_new(ptr0, len0, val2, val3);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        this.__wbg_ptr = ret[0];
        GameBootFinalization.register(this, this.__wbg_ptr, this);
        return this;
    }
    /**
     * The grounds with no utility poles (`grounds` of the same file), before the first stage.
     * @param {Float32Array | number[]} flat
     */
    set_grounds(flat) {
        const ptr0 = passArrayF32ToWasm0(flat, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        wasm.gameboot_set_grounds(this.__wbg_ptr, ptr0, len0);
    }
    /**
     * The land's heights (as `Game::set_terrain`), before the first stage: the road decks are
     * laid straight over its dips.
     * @param {Float32Array | number[]} head
     * @param {Float32Array | number[]} t
     */
    set_land(head, t) {
        let ptr0, len0, ptr1, len1;
        try {
            ptr0 = passArrayF32ToWasm0(head, wasm.__wbindgen_malloc);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passArrayF32ToWasm0(t, wasm.__wbindgen_malloc);
            len1 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 4, 4); }
            if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 4, 4); }
            throw e;
        }
        wasm.gameboot_set_land(this.__wbg_ptr, ptr0, len0, ptr1, len1);
    }
    /**
     * The buildings' real uses (`flat` of data/<region>.realuse.json: x, z, class), before the
     * first stage (kta_core::realuse). Returns how many buildings got one.
     * @param {Float32Array | number[]} flat
     * @returns {number}
     */
    set_real_uses(flat) {
        const ptr0 = passArrayF32ToWasm0(flat, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.gameboot_set_real_uses(this.__wbg_ptr, ptr0, len0);
        return ret >>> 0;
    }
    /**
     * The stations with a plan of their real shape (web/public/data/stations), as one JSON array,
     * before the first stage. Returns what was wrong with those left out (empty: nothing).
     * @param {string} text
     * @returns {string}
     */
    set_stations(text) {
        let deferred2_0;
        let deferred2_1;
        try {
            const ptr0 = passStringToWasm0(text, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            const len0 = WASM_VECTOR_LEN;
            const ret = wasm.gameboot_set_stations(this.__wbg_ptr, ptr0, len0);
            deferred2_0 = ret[0];
            deferred2_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm.__wbindgen_free(deferred2_0, deferred2_1, 1);
        }
    }
    /**
     * The streams' channels (`flat` of data/<region>.streams.json), after `set_land` and before
     * the first stage (kta_core::channel). Returns footways cut, trees and buildings taken out.
     * @param {Float32Array | number[]} flat
     * @returns {Uint32Array}
     */
    set_streams(flat) {
        const ptr0 = passArrayF32ToWasm0(flat, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.gameboot_set_streams(this.__wbg_ptr, ptr0, len0);
        var v2 = getArrayU32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v2;
    }
    /**
     * @returns {number}
     */
    stages() {
        const ret = wasm.gameboot_stages(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * Runs the next stage; true once all are done.
     * @returns {boolean}
     */
    step() {
        const ret = wasm.gameboot_step(this.__wbg_ptr);
        return ret !== 0;
    }
}
if (Symbol.dispose) GameBoot.prototype[Symbol.dispose] = GameBoot.prototype.free;

/**
 * The free standing place nearest (x, z) (index into car_slots) at least `gap` m from every
 * (x, z) in `taken`, or -1.
 * @param {Float32Array | number[]} taken
 * @param {number} gap
 * @param {number} x
 * @param {number} z
 * @returns {number}
 */
export function car_nearest_slot(taken, gap, x, z) {
    const val2 = +gap;
    const val3 = +x;
    const val4 = +z;
    const ptr0 = passArrayF32ToWasm0(taken, wasm.__wbindgen_malloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.car_nearest_slot(ptr0, len0, val2, val3, val4);
    return ret;
}

/**
 * A free standing place (index into car_slots) at least `gap` m from every (x, z) in `taken`, or -1.
 * @param {Float32Array | number[]} taken
 * @param {number} gap
 * @param {number} u
 * @returns {number}
 */
export function car_pick_slot(taken, gap, u) {
    const val2 = +gap;
    const val3 = +u;
    const ptr0 = passArrayF32ToWasm0(taken, wasm.__wbindgen_malloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.car_pick_slot(ptr0, len0, val2, val3);
    return ret;
}

/**
 * Standing places in a subway car: x, z, facing per slot, in the order people take them.
 * @returns {Float32Array}
 */
export function car_slots() {
    const ret = wasm.car_slots();
    var v1 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
    wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
    return v1;
}

/**
 * What a bystander does when someone attacks people: 0 flee, 1 freeze, 2 film, 3 call 112,
 * 4 step in to fight, 5 tackle a gunman from behind. `decade` 0 child .. 7 seventies; `build` 0
 * adult, 1 young, 2 heavy, 3 old, 4 child; `weapon` 0 fists, 1 stun gun, 2 gas gun, 3 gun, 4 blast.
 * @param {boolean} male
 * @param {number} decade
 * @param {number} build
 * @param {number} dist
 * @param {boolean} behind
 * @param {number} allies
 * @param {number} fighters
 * @param {number} weapon
 * @param {boolean} reloading
 * @param {boolean} down
 * @param {boolean} confined
 * @param {number} u
 * @param {number} v
 * @returns {number}
 */
export function resist_role(male, decade, build, dist, behind, allies, fighters, weapon, reloading, down, confined, u, v) {
    const ret = wasm.resist_role(male, decade, build, dist, behind, allies, fighters, weapon, reloading, down, confined, u, v);
    return ret;
}
function __wbg_get_imports() {
    const import0 = {
        __proto__: null,
        __wbg_Error_208446807d0d1e30: function(arg0, arg1) {
            const ret = Error(getStringFromWasm0(arg0, arg1));
            return ret;
        },
        __wbg___wbindgen_throw_4c88d8bf264fd984: function(arg0, arg1) {
            throw new Error(getStringFromWasm0(arg0, arg1));
        },
        __wbindgen_init_externref_table: function() {
            const table = wasm.__wbindgen_externrefs;
            table.set(0, undefined);
            table.set(1024, undefined);
            table.set(1025, null);
            table.set(1026, true);
            table.set(1027, false);
        },
    };
    return {
        __proto__: null,
        "./kta_wasm_bg.js": import0,
    };
}

const GameFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_game_free(ptr, 1));
const GameBootFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_gameboot_free(ptr, 1));

function getArrayF32FromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return getFloat32ArrayMemory0().subarray(ptr / 4, ptr / 4 + len);
}

function getArrayF64FromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return getFloat64ArrayMemory0().subarray(ptr / 8, ptr / 8 + len);
}

function getArrayI32FromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return getInt32ArrayMemory0().subarray(ptr / 4, ptr / 4 + len);
}

function getArrayU32FromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return getUint32ArrayMemory0().subarray(ptr / 4, ptr / 4 + len);
}

function getArrayU8FromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return getUint8ArrayMemory0().subarray(ptr / 1, ptr / 1 + len);
}

let cachedFloat32ArrayMemory0 = null;
function getFloat32ArrayMemory0() {
    if (cachedFloat32ArrayMemory0 === null || cachedFloat32ArrayMemory0.byteLength === 0) {
        cachedFloat32ArrayMemory0 = new Float32Array(wasm.memory.buffer);
    }
    return cachedFloat32ArrayMemory0;
}

let cachedFloat64ArrayMemory0 = null;
function getFloat64ArrayMemory0() {
    if (cachedFloat64ArrayMemory0 === null || cachedFloat64ArrayMemory0.byteLength === 0) {
        cachedFloat64ArrayMemory0 = new Float64Array(wasm.memory.buffer);
    }
    return cachedFloat64ArrayMemory0;
}

let cachedInt32ArrayMemory0 = null;
function getInt32ArrayMemory0() {
    if (cachedInt32ArrayMemory0 === null || cachedInt32ArrayMemory0.byteLength === 0) {
        cachedInt32ArrayMemory0 = new Int32Array(wasm.memory.buffer);
    }
    return cachedInt32ArrayMemory0;
}

function getStringFromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return decodeText(getUint8ArrayMemory0().subarray(ptr, ptr + len));
}

let cachedUint32ArrayMemory0 = null;
function getUint32ArrayMemory0() {
    if (cachedUint32ArrayMemory0 === null || cachedUint32ArrayMemory0.byteLength === 0) {
        cachedUint32ArrayMemory0 = new Uint32Array(wasm.memory.buffer);
    }
    return cachedUint32ArrayMemory0;
}

let cachedUint8ArrayMemory0 = null;
function getUint8ArrayMemory0() {
    if (cachedUint8ArrayMemory0 === null || cachedUint8ArrayMemory0.byteLength === 0) {
        cachedUint8ArrayMemory0 = new Uint8Array(wasm.memory.buffer);
    }
    return cachedUint8ArrayMemory0;
}

function passArray32ToWasm0(arg, malloc) {
    const ptr = malloc(arg.length * 4, 4) >>> 0;
    getUint32ArrayMemory0().set(arg, ptr / 4);
    WASM_VECTOR_LEN = arg.length;
    return ptr;
}

function passArray8ToWasm0(arg, malloc) {
    const ptr = malloc(arg.length * 1, 1) >>> 0;
    getUint8ArrayMemory0().set(arg, ptr / 1);
    WASM_VECTOR_LEN = arg.length;
    return ptr;
}

function passArrayF32ToWasm0(arg, malloc) {
    const ptr = malloc(arg.length * 4, 4) >>> 0;
    getFloat32ArrayMemory0().set(arg, ptr / 4);
    WASM_VECTOR_LEN = arg.length;
    return ptr;
}

function passStringToWasm0(arg, malloc, realloc) {
    if (realloc === undefined) {
        const buf = cachedTextEncoder.encode(arg);
        const ptr = malloc(buf.length, 1) >>> 0;
        getUint8ArrayMemory0().subarray(ptr, ptr + buf.length).set(buf);
        WASM_VECTOR_LEN = buf.length;
        return ptr;
    }

    let len = arg.length;
    let ptr = malloc(len, 1) >>> 0;

    const mem = getUint8ArrayMemory0();

    let offset = 0;

    for (; offset < len; offset++) {
        const code = arg.charCodeAt(offset);
        if (code > 0x7F) break;
        mem[ptr + offset] = code;
    }
    if (offset !== len) {
        if (offset !== 0) {
            arg = arg.slice(offset);
        }
        ptr = realloc(ptr, len, len = offset + arg.length * 3, 1) >>> 0;
        const view = getUint8ArrayMemory0().subarray(ptr + offset, ptr + len);
        const ret = cachedTextEncoder.encodeInto(arg, view);

        offset += ret.written;
        ptr = realloc(ptr, len, offset, 1) >>> 0;
    }

    WASM_VECTOR_LEN = offset;
    return ptr;
}

function takeFromExternrefTable0(idx) {
    const value = wasm.__wbindgen_externrefs.get(idx);
    wasm.__externref_table_dealloc(idx);
    return value;
}

let cachedTextDecoder = new TextDecoder('utf-8', { ignoreBOM: true });
cachedTextDecoder.decode();
const MAX_SAFARI_DECODE_BYTES = 2146435072;
let numBytesDecoded = 0;
function decodeText(bytes) {
    numBytesDecoded += bytes.length;
    if (numBytesDecoded >= MAX_SAFARI_DECODE_BYTES) {
        cachedTextDecoder = new TextDecoder('utf-8', { ignoreBOM: true });
        cachedTextDecoder.decode();
        numBytesDecoded = bytes.length;
    }
    return cachedTextDecoder.decode(bytes);
}

const cachedTextEncoder = new TextEncoder();

if (!('encodeInto' in cachedTextEncoder)) {
    cachedTextEncoder.encodeInto = function (arg, view) {
        const buf = cachedTextEncoder.encode(arg);
        view.set(buf);
        return {
            read: arg.length,
            written: buf.length
        };
    };
}

let WASM_VECTOR_LEN = 0;

let wasmModule, wasmInstance, wasm;
function __wbg_finalize_init(instance, module) {
    wasmInstance = instance;
    wasm = instance.exports;
    wasmModule = module;
    cachedFloat32ArrayMemory0 = null;
    cachedFloat64ArrayMemory0 = null;
    cachedInt32ArrayMemory0 = null;
    cachedUint32ArrayMemory0 = null;
    cachedUint8ArrayMemory0 = null;
    wasm.__wbindgen_start();
    return wasm;
}

async function __wbg_load(module, imports) {
    if (typeof Response === 'function' && module instanceof Response) {
        if (!module.ok) {
            throw new Error(`failed to fetch Wasm: ${module.status} ${module.statusText} fetching '${module.url}'`);
        }

        if (typeof WebAssembly.instantiateStreaming === 'function') {
            try {
                return await WebAssembly.instantiateStreaming(module, imports);
            } catch (e) {
                const validResponse = expectedResponseType(module.type);

                if (validResponse && module.headers.get('Content-Type') !== 'application/wasm') {
                    console.warn("`WebAssembly.instantiateStreaming` failed because your server does not serve Wasm with `application/wasm` MIME type. Falling back to `WebAssembly.instantiate` which is slower. Original error:\n", e);

                } else { throw e; }
            }
        }

        const bytes = await module.arrayBuffer();
        return await WebAssembly.instantiate(bytes, imports);
    } else {
        const instance = await WebAssembly.instantiate(module, imports);

        if (instance instanceof WebAssembly.Instance) {
            return { instance, module };
        } else {
            return instance;
        }
    }

    function expectedResponseType(type) {
        switch (type) {
            case 'basic': case 'cors': case 'default': return true;
        }
        return false;
    }
}

function initSync(module) {
    if (wasm !== undefined) return wasm;


    if (module !== undefined) {
        if (Object.getPrototypeOf(module) === Object.prototype) {
            ({module} = module)
        } else {
            console.warn('using deprecated parameters for `initSync()`; pass a single object instead')
        }
    }

    const imports = __wbg_get_imports();
    if (!(module instanceof WebAssembly.Module)) {
        module = new WebAssembly.Module(module);
    }
    const instance = new WebAssembly.Instance(module, imports);
    return __wbg_finalize_init(instance, module);
}

let __wbg_init_promise;
async function __wbg_init(module_or_path) {
    if (wasm !== undefined) return wasm;
    if (__wbg_init_promise === undefined) {
        __wbg_init_promise = __wbg_init_once(module_or_path);
        __wbg_init_promise.catch(() => { __wbg_init_promise = undefined; });
    }
    return __wbg_init_promise;
}

async function __wbg_init_once(module_or_path) {

    if (module_or_path !== undefined) {
        if (Object.getPrototypeOf(module_or_path) === Object.prototype) {
            ({module_or_path} = module_or_path)
        } else {
            console.warn('using deprecated parameters for the initialization function; pass a single object instead')
        }
    }

    if (module_or_path === undefined) {
        module_or_path = new URL('kta_wasm_bg.wasm', import.meta.url);
    }
    const imports = __wbg_get_imports();

    if (typeof module_or_path === 'string' || (typeof Request === 'function' && module_or_path instanceof Request) || (typeof URL === 'function' && module_or_path instanceof URL)) {
        module_or_path = fetch(module_or_path);
    }

    const { instance, module } = await __wbg_load(await module_or_path, imports);

    return __wbg_finalize_init(instance, module);
}

export { initSync, __wbg_init as default };
