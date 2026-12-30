// Housing-alley density (docs/implementation-plan.md 2026-12-18 (73)): what the back streets of
// the street audit (Mapillary, 갈월·후암·청파, 14 photographs and three contact sheets) have
// along their walls and that the map did not: yellow-black guard sheets on the building corners
// (about 10 of 14), cable bundles wound round the poles with drop cables and junction boxes
// (14 of 14 show poles with a tangle of lines), covered motorbikes, tied cartons and recycling
// sacks, black plastic pallets leaning on walls, styrofoam vegetable boxes and rubber basins,
// A-frame signs of the corner shops, cones and '주차금지' stands keeping a garage clear; and at
// night the villa front doors' wall lamps and the light they throw on the wall and the ground.
// (The concrete gutter, the grates and the covers are the road shader's: render/world.ts.)
//
// Drawn with the kitbash shader (render/kit/layer.ts) from its own array texture
// (render/alleytex.ts): no new program. The lamps' light is five additive instanced cards (wall
// and door face, canopy soffit, steps, threshold, ground pool) sharing one basic material (one
// program, compiled when the layer is made, after the first frames); the fixtures themselves are
// the façade kit's (kit/parts.ts entry), their diffusers lit by the kit shader (uv mode 3).
//
// Placed here, near the player, from the core's building outlines (facade_cell) and road lines
// (roads_near), deterministically from hashes of the places: against walls that face a housing
// alley or a service lane, off the doors' first bay, clear of the lanes the traffic and the core's
// lane check drive (`clearOf`), of walls, cars, furniture and the core's own clutter
// (contact_at). Cells of 48 m are worked out once (about 1.5 ms per frame) and kept; their solid
// props go to the core once (add_obstacles). The poles, front doors and garage shutters are read
// from the kit's own records (KitLayer.records), so the cable bundles, lamps and cones follow
// what the kit shows. 높음·최상 only (the kit ring); `?noalley` turns it off.

import * as THREE from 'three';
import type { Game } from '../wasm/kta_wasm';
import { Q } from '../settings';
import { KB } from './kit/mesh';
import { KitLayer, STRIDE, type PartType } from './kit/layer';
import { T as KT } from './kit/parts';
import { AL, startAlleyTexture, glowTexture, GLOW } from './alleytex';
import { lampStrength } from './lampgrid';
import { BLD_HEAD, storeysAt } from './storey';
import { groundPlanAt } from './groundfloor';
import type { KitProp } from './kit/alley';
import { THINGS } from './streetsites';
import { CAR_TYPES, paintFor } from './cars';
import type { CarInst } from './traffic';
import { AlleyDress, newDress, walls, look, type Bld, type Dress } from './alleydress';

type V3 = [number, number, number];

/** Part types of the props' own layer. */
const P = { GUARD: 0, TANGLE: 1, SCOOTER: 2, RECYCLE: 3, PALLET: 4, PLANTER: 5, ASIGN: 6, PARKBAN: 7, CONE: 8 } as const;

const CELL = 48;
const HUGE = 512; // the core's ground cells (facade_cell)
const frac = (x: number) => x - Math.floor(x);
/** Stable hash 0..1 of a position and a salt. */
const hash = (x: number, z: number, s: number) => frac(Math.sin(x * 12.9898 + z * 78.233 + s * 37.719) * 43758.5453);
/** Pole radius at height y (render/kit/parts.ts pole: 0.2 m at the foot, 0.095 m at 13.5 m). */
const poleR = (y: number) => 0.2 + (0.095 - 0.2) * (y / 13.5);

// ---------------------------------------------------------------------------------------------
// Parts. Local frame: +x along the wall, +y up, +z out of the wall (z = 0 on it); the origin on
// the ground at the wall. Pole parts: the pole's foot, +z towards the road (as the kit's pole).

/** Guard sheet on one face of a building corner: 0.32 m from the corner along +x, 1.45 m high. */
function guard() {
  const k = new KB().s({ layer: AL.STRIPE, mode: 0, part: 0, ao: 1 });
  k.box([0, 0.06, 0], [0.32, 1.5, 0.012], { skip: 'z', aoBottom: 0.75 });
  return k.build();
}

/** Cable bundle on a pole: tape-wound bulge with ties (part 0), three drop cables to a junction
 * box at 2.8 m (part 1), a hanging coil of slack beside the pole (part 2), a second, higher
 * bundle at the telecom messengers (part 3). */
function tangle(lod: number) {
  const k = new KB().s({ layer: AL.TAPE, mode: 1, part: 0, ao: 1 });
  const segs = lod === 0 ? 10 : 6;
  const up: V3 = [0, 1, 0];
  void up;
  // the bulge: wrapped tape over a bunch of lines, 6.3-7.0 m
  k.cyl([0, 6.3, 0], poleR(6.3) + 0.05, poleR(7.0) + 0.07, 0.7, segs, { caps: 0, uRep: 2 });
  k.cyl([0, 6.25, 0], poleR(6.25) + 0.02, poleR(6.3) + 0.05, 0.05, segs, { caps: 0, uRep: 2 });
  k.cyl([0, 7.0, 0], poleR(7.0) + 0.07, poleR(7.05) + 0.02, 0.05, segs, { caps: 0, uRep: 2 });
  if (lod === 0)
    for (const y of [6.45, 6.75])
      k.s({ layer: AL.JBOX }).cyl([0, y, 0], poleR(y) + 0.075, poleR(y) + 0.075, 0.025, segs, { caps: 0, uRep: 1 });
  // drop cables down the road side of the pole into the box
  k.s({ layer: AL.CABLE, mode: 1, part: 1 });
  const drops = lod === 0 ? 3 : 2;
  for (let i = 0; i < drops; i++) {
    const a = 1.1 + i * 0.45;
    const path: V3[] = [];
    for (let y = 6.3; y >= 3.12; y -= 0.53) {
      const r = poleR(y) + 0.025 + 0.006 * i;
      const aa = a + (6.3 - y) * 0.06;
      path.push([Math.cos(aa) * r, y, Math.sin(aa) * r]);
    }
    k.tube(path, 0.011 + 0.004 * i, lod === 0 ? 5 : 3);
  }
  const zb = poleR(3) + 0.04;
  k.s({ layer: AL.JBOX, mode: 0 }).box([-0.13, 2.72, zb - 0.02], [0.13, 3.12, zb + 0.13], { skip: 'z', decal: 'Z', decalLayer: AL.JBOX, aoBottom: 0.8 });
  // hanging coil: two loops of slack beside the pole at 5.4 m
  k.s({ layer: AL.CABLE, mode: 1, part: 2 });
  for (let l = 0; l < 2; l++) {
    const path: V3[] = [];
    const n = lod === 0 ? 14 : 8;
    for (let i = 0; i <= n; i++) {
      const t = (i / n) * Math.PI * 2;
      path.push([0.36 + Math.cos(t) * (0.26 + 0.03 * l), 5.35 + Math.sin(t) * (0.3 + 0.02 * l), 0.05 * l - 0.02]);
    }
    k.tube(path, 0.013, lod === 0 ? 5 : 3);
  }
  k.s({ layer: AL.TAPE, mode: 1 }).cyl([0.1, 5.6, -0.02], 0.035, 0.035, 0.1, 6, { uRep: 1 });
  // second bundle at the telecom messengers
  k.s({ layer: AL.TAPE, mode: 1, part: 3 });
  k.cyl([0, 7.25, 0], poleR(7.25) + 0.045, poleR(7.6) + 0.06, 0.35, segs, { caps: 0, uRep: 2 });
  return k.build();
}

/** A motorbike under its fitted cover, parked along the wall; part 1 a top box under the cover. */
function scooter(lod: number) {
  const k = new KB().s({ layer: AL.CABLE, mode: 1, part: 0, ao: 1 });
  const seg = lod === 0 ? 12 : 7;
  for (const x of [-0.6, 0.62]) k.at([x, 0.21, -0.05], 0, Math.PI / 2, 0).cyl([0, 0, 0], 0.21, 0.21, 0.1, seg, { uRep: 3 }).pop();
  k.s({ layer: AL.COVER, mode: 0 });
  // the cover's skirt hangs to 0.16 m; body, seat, handlebar bulge, a little looser at the hem
  k.box([-0.82, 0.16, -0.3], [0.82, 0.68, 0.3], { aoBottom: 0.6 });
  k.box([-0.86, 0.16, -0.33], [-0.4, 0.4, 0.33], { aoBottom: 0.55 });
  k.box([-0.62, 0.68, -0.24], [0.3, 0.9, 0.24]);
  k.box([0.3, 0.68, -0.2], [0.72, 0.84, 0.2]);
  k.box([0.5, 0.84, -0.38], [0.74, 1.08, 0.38]);
  if (lod === 0) k.box([0.62, 1.08, -0.12], [0.74, 1.2, 0.12]); // mirror stalks under the cloth
  k.s({ part: 1 }).box([-0.8, 0.9, -0.22], [-0.36, 1.28, 0.22]);
  return k.build();
}

/** Recycling put out by a door: part 1 a tied carton bundle, 2 a second on top, 3 a blue sack,
 * 4 a loose carton. Centre on the record; 1.9 m along the wall at most. */
function recycle(lod: number) {
  const k = new KB().s({ layer: AL.CARD, mode: 0, part: 1, ao: 1 });
  k.box([-0.9, 0, 0.02], [-0.28, 0.46, 0.38], { aoBottom: 0.65 });
  k.s({ part: 2 }).at([-0.6, 0.46, 0.2], 0.25, 0, 0).box([-0.28, 0, -0.17], [0.28, 0.24, 0.17], { aoBottom: 0.7 }).pop();
  k.s({ layer: AL.SACK, mode: 1, part: 3 });
  const prof: [number, number][] = lod === 0 ? [[0.22, 0], [0.3, 0.12], [0.31, 0.42], [0.25, 0.64], [0.1, 0.76], [0.05, 0.82], [0, 0.84]] : [[0.24, 0], [0.31, 0.3], [0.2, 0.7], [0, 0.82]];
  k.lathe([0.15, 0, 0.28], prof.map(([r, y]) => [r * 0.88, y] as [number, number]), lod === 0 ? 10 : 6, { uRep: 2 });
  k.s({ layer: AL.CARD, mode: 0, part: 4 }).at([0.72, 0, 0.22], -0.3, 0, 0).box([-0.18, 0, -0.17], [0.18, 0.34, 0.17], { aoBottom: 0.7 }).pop();
  return k.build();
}

/** Black plastic pallets standing on edge against the wall, parts 1-4 one each, outwards. */
function pallets() {
  const k = new KB().s({ layer: AL.PALLET, mode: 0, part: 1, ao: 1 });
  for (let i = 0; i < 4; i++) {
    k.s({ part: i + 1 });
    const z = 0.03 + i * 0.15;
    k.at([0, 0, z + 0.12 * (1 - i / 4)], 0, -0.11, 0).box([-0.55, 0, 0], [0.55, 1.1, 0.13], { aoBottom: 0.7 }).pop();
  }
  return k.build();
}

/** A row of styrofoam vegetable boxes along the wall: boxes 1-4 (0.66 m apart from x = 0 in
 * -x), their plants 5-8, a red rubber basin with plants at the end (part 9), its plants 10. */
function planter(lod: number) {
  const k = new KB();
  const cross = (x: number, y: number, z: number, w: number, h: number) => {
    k.plane([[x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z], [x - w / 2, y + h, z]], [0, 0, 1], [[0, 0], [1, 0], [1, 1], [0, 1]], true);
    if (lod === 0) k.plane([[x, y, z - w / 2 * 0.7], [x, y, z + w / 2 * 0.7], [x, y + h, z + w / 2 * 0.7], [x, y + h, z - w / 2 * 0.7]], [1, 0, 0], [[0, 0], [1, 0], [1, 1], [0, 1]], true);
  };
  for (let i = 0; i < 4; i++) {
    const x = -i * 0.66;
    k.s({ layer: AL.STYRO, mode: 0, part: i + 1, ao: 1 }).box([x - 0.31, 0, 0.03], [x + 0.31, 0.3, 0.43], { skip: 'Y', aoBottom: 0.7 });
    k.s({ layer: AL.SOIL }).plane([[x - 0.29, 0.27, 0.41], [x + 0.29, 0.27, 0.41], [x + 0.29, 0.27, 0.05], [x - 0.29, 0.27, 0.05]], [0, 1, 0], [[0, 0], [0.6, 0], [0.6, 0.4], [0, 0.4]]);
    k.s({ layer: AL.PLANT, mode: 1, part: i + 5 });
    cross(x, 0.26, 0.23, 0.56, 0.42);
  }
  const seg = lod === 0 ? 14 : 8;
  k.s({ layer: AL.TUB, mode: 0, part: 9 }).cyl([0.6, 0, 0.27], 0.2, 0.24, 0.28, seg, { caps: 1, uRep: 2 });
  k.s({ layer: AL.SOIL }).disc([0.6, 0.24, 0.27], 0.22, seg, 1);
  k.s({ layer: AL.PLANT, mode: 1, part: 10 });
  cross(0.6, 0.23, 0.27, 0.46, 0.48);
  return k.build();
}

/** A-frame sign: two boards 0.56 x 0.86 m facing along the street (+-x), hinged at the top; parts
 * 1-4 the faces (AL.ASIGN quadrants). */
function asign() {
  const k = new KB().s({ layer: AL.CABLE, mode: 0, part: 0, ao: 1 });
  const H = 0.9, a = 0.19;
  for (const s of [-1, 1]) {
    k.at([0, 0, 0.32], 0, 0, s * a).box([-0.02, 0, -0.29], [0.02, H, 0.29], { aoBottom: 0.8 }).pop();
  }
  for (let q = 0; q < 4; q++) {
    k.s({ layer: AL.ASIGN, mode: 1, part: q + 1 });
    const u0 = (q % 2) * 0.5, v0 = 1 - Math.floor(q / 2) * 0.5;
    for (const s of [-1, 1]) {
      k.at([0, 0, 0.32], 0, 0, s * a);
      const x = s * 0.022;
      const P: V3[] = s > 0 ? [[x, 0.04, 0.27], [x, 0.04, -0.27], [x, H - 0.04, -0.27], [x, H - 0.04, 0.27]] : [[x, 0.04, -0.27], [x, 0.04, 0.27], [x, H - 0.04, 0.27], [x, H - 0.04, -0.27]];
      k.plane(P, [s, 0, 0], [[u0 + 0.01, v0 - 0.49], [u0 + 0.49, v0 - 0.49], [u0 + 0.49, v0 - 0.01], [u0 + 0.01, v0 - 0.01]]);
      k.pop();
    }
  }
  return k.build();
}

/** Yellow plastic stand (주차금지): two panels 0.46 x 0.78 m facing along the wall's normal (+-z);
 * part 1 '주차금지', part 2 '차량출입'. Feet filled with water (no base). */
function parkban() {
  const k = new KB().s({ layer: AL.PARKBAN, mode: 0, part: 0, ao: 1 });
  const H = 0.8, a = 0.2;
  for (const s of [-1, 1]) k.at([0, 0, 0], 0, s * a, 0).box([-0.23, 0, -0.018], [0.23, H, 0.018], { aoBottom: 0.75 }).pop();
  for (let q = 0; q < 2; q++) {
    k.s({ mode: 1, part: q + 1 });
    for (const s of [-1, 1]) {
      k.at([0, 0, 0], 0, s * a, 0);
      const z = s * 0.02;
      const u0 = q * 0.5;
      const P: V3[] = s > 0 ? [[-0.22, 0.02, z], [0.22, 0.02, z], [0.22, H - 0.02, z], [-0.22, H - 0.02, z]] : [[0.22, 0.02, z], [-0.22, 0.02, z], [-0.22, H - 0.02, z], [0.22, H - 0.02, z]];
      k.plane(P, [0, 0, s], [[u0 + 0.01, 0], [u0 + 0.49, 0], [u0 + 0.49, 1], [u0 + 0.01, 1]]);
      k.pop();
    }
  }
  return k.build();
}

/** Traffic cone 0.7 m on its square black base. */
function cone(lod: number) {
  const k = new KB().s({ layer: AL.CABLE, mode: 0, part: 0, ao: 1 });
  k.box([-0.18, 0, -0.18], [0.18, 0.035, 0.18], { aoBottom: 0.7 });
  k.s({ layer: AL.CONE, mode: 2 }).cyl([0, 0.035, 0], 0.14, 0.025, 0.665, lod === 0 ? 12 : 6, { caps: 2, uRep: 1, v0: 0.035, v1: 0.7 });
  return k.build();
}

function partTypes(ring: number): PartType[] {
  const near = Math.min(30, ring * 0.4);
  return [
    { name: 'guard', lods: [{ geom: guard(), far: ring }], shadow: -1, fadeOut: 6 },
    { name: 'tangle', lods: [{ geom: tangle(0), far: near }, { geom: tangle(1), far: ring * 1.4 }], shadow: -1, fadeOut: 8 },
    { name: 'scooter', lods: [{ geom: scooter(0), far: near }, { geom: scooter(1), far: ring }], shadow: 0 },
    { name: 'recycle', lods: [{ geom: recycle(0), far: near }, { geom: recycle(1), far: ring }], shadow: 0 },
    { name: 'pallet', lods: [{ geom: pallets(), far: ring }], shadow: 0 },
    { name: 'planter', lods: [{ geom: planter(0), far: near }, { geom: planter(1), far: ring }], shadow: 0 },
    { name: 'asign', lods: [{ geom: asign(), far: ring }], shadow: 0 },
    { name: 'parkban', lods: [{ geom: parkban(), far: ring }], shadow: 0 },
    { name: 'cone', lods: [{ geom: cone(0), far: near }, { geom: cone(1), far: ring }], shadow: 0 },
  ];
}

// ---------------------------------------------------------------------------------------------
// The door lamps' light (docs (76)): cards in the door's frame (x along the wall, y up, z out of
// it), mapped into the regions of alleytex.ts glowTexture. Subdivided so the terrain's bend
// (render/terrain.ts, per vertex) lays them on the wall and the ground as it does those.

type GlowPart = 'wall' | 'canopy' | 'steps' | 'sill' | 'pool';

function glowGeoms(): [GlowPart, THREE.BufferGeometry][] {
  const wallUV = (x: number, y: number): [number, number] => [(0.5 * (x + GLOW.wallX)) / (2 * GLOW.wallX), (y - GLOW.wallY0) / (GLOW.wallY1 - GLOW.wallY0)];
  const poolUV = (x: number, z: number): [number, number] => [0.5 + (0.5 * (x + GLOW.poolX)) / (2 * GLOW.poolX), 0.5 + (0.5 * z) / GLOW.poolZ];
  const canUV = (x: number, z: number): [number, number] => [0.5 + (0.5 * (x + GLOW.canX)) / (2 * GLOW.canX), (0.5 * z) / GLOW.canZ];
  const make = () => ({ pos: [] as number[], uv: [] as number[], idx: [] as number[] });
  type G = ReturnType<typeof make>;
  // a grid over (a0..a1) x (b0..b1); at(a, b) gives the point, map(a, b) its uv
  const grid = (g: G, a0: number, a1: number, b0: number, b1: number, na: number, nb: number, at: (a: number, b: number) => V3, map: (a: number, b: number) => [number, number]) => {
    const base = g.pos.length / 3;
    for (let j = 0; j <= nb; j++)
      for (let i = 0; i <= na; i++) {
        const a = a0 + ((a1 - a0) * i) / na, b = b0 + ((b1 - b0) * j) / nb;
        g.pos.push(...at(a, b));
        g.uv.push(...map(a, b));
      }
    for (let j = 0; j < nb; j++)
      for (let i = 0; i < na; i++) {
        const k = base + j * (na + 1) + i;
        g.idx.push(k, k + 1, k + na + 2, k, k + na + 2, k + na + 1);
      }
  };
  const done = (g: G) => {
    const b = new THREE.BufferGeometry();
    b.setAttribute('position', new THREE.Float32BufferAttribute(g.pos, 3));
    b.setAttribute('uv', new THREE.Float32BufferAttribute(g.uv, 2));
    b.setIndex(g.idx);
    return b;
  };
  // the wall right on it (1.2 cm out: behind the lamp, the keypad and the mailboxes, which stay
  // unlit), and the door's face in front of its frame (11 cm)
  const wall = make();
  grid(wall, -GLOW.wallX, GLOW.wallX, GLOW.wallY0, GLOW.wallY1, 8, 8, (x, y) => [x, y, 0.012], wallUV);
  grid(wall, -0.67, 0.67, 0, 2.22, 2, 4, (x, y) => [x, y, 0.11], wallUV);
  // a granite canopy's underside (kit entry part 2: 2.62 m, 0.95 m deep)
  const canopy = make();
  grid(canopy, -GLOW.canX, GLOW.canX, 0, GLOW.canZ, 2, 2, (x, z) => [x, 2.612, z], canUV);
  // the two granite steps of a raised door (part 7), the threshold of a door at the pavement (8)
  const steps = make();
  grid(steps, -0.9, 0.9, 0, 0.44, 2, 1, (x, z) => [x, 0.006, z], poolUV);
  grid(steps, -1.0, 1.0, 0.44, 0.78, 2, 1, (x, z) => [x, -0.144, z], poolUV);
  const sill = make();
  grid(sill, -0.85, 0.85, 0, 0.38, 2, 1, (x, z) => [x, 0.136, z], poolUV);
  // the pool on the ground (its instance stands on the ground in front of the door)
  const pool = make();
  grid(pool, -GLOW.poolX, GLOW.poolX, 0, GLOW.poolZ, 12, 7, (x, z) => [x, 0.025, z], poolUV);
  return [['wall', done(wall)], ['canopy', done(canopy)], ['steps', done(steps)], ['sill', done(sill)], ['pool', done(pool)]];
}

// ---------------------------------------------------------------------------------------------
// Placement.

interface Seg {
  kind: number;
  oneway: boolean;
  w: number;
  ax: number;
  az: number;
  bx: number;
  bz: number;
  road: number;
}
interface CellOut {
  dress: Dress | null;
  /** per part type: records (STRIDE floats each) */
  recs: number[][];
  boxes: number[];
}

const ALLEY = (k: number) => k === 4 || k === 5;
const MAJOR = (k: number) => k === 1 || k === 2 || k === 3 || k === 8 || k === 10;

function rec(o: number[], x: number, y: number, z: number, yaw: number, sx: number, sy: number, sz: number, parts: number, r = 1, g = 1, b = 1, pitch = 0) {
  o.push(x, y, z, yaw, pitch, 0, sx, sy, sz, parts, r, g, b, 0);
}

/** Distance from p to segment s, and its direction. */
function segDist(px: number, pz: number, s: Seg) {
  const dx = s.bx - s.ax, dz = s.bz - s.az;
  const l2 = dx * dx + dz * dz;
  const t = l2 > 0 ? Math.max(0, Math.min(1, ((px - s.ax) * dx + (pz - s.az) * dz) / l2)) : 0;
  return Math.hypot(s.ax + dx * t - px, s.az + dz * t - pz);
}

export interface AlleyDeps {
  game: Game;
  scene: THREE.Scene;
  /** the kit's layer (poles, doors, shutters are read from its records) */
  kitLayer: KitLayer | null;
  /** 'winter' etc. (climate.season) */
  season: () => string;
  /** hands over the kit's own small props, to be drawn as models (kit/alley.ts setModels) */
  kitProps?: (fn: (list: KitProp[]) => void) => void;
  compile?: (o: THREE.Object3D) => Promise<unknown> | void;
  /** takes the cars that stand along the walls (render/traffic.ts CarLayer.addParked) */
  addCar?: (c: CarInst) => void;
  /** for the models and the wall and ground marks (render/alleydress.ts); without it the boxes alone */
  renderer?: THREE.WebGLRenderer;
}

export class AlleyProps {
  readonly group = new THREE.Group();
  private layer: KitLayer;
  private texBake: ReturnType<typeof startAlleyTexture>;
  private ring: number;
  private reach: number;
  private bigs = new Map<string, Map<string, Bld[]>>();
  private done = new Map<string, CellOut>();
  private shown = new Set<string>();
  private queue: string[] = [];
  private work: Generator<void, void, void> | null = null;
  private workKey = '';
  private at: [number, number] = [Infinity, Infinity];
  private dirty = false;
  private derivedSig = '';
  private derived: number[][] = [];
  private derivedSolid = new Set<string>();
  private glows = new Map<GlowPart, { mesh: THREE.InstancedMesh; n: number }>();
  private glowMat: THREE.MeshBasicMaterial;
  private frame = 0;
  private winter = false;
  /** the modelled props and the marks on walls and ground (null until they are in, or ?noalleydress) */
  dress: AlleyDress | null = null;
  stats = { cells: 0, built: 0, buildMs: 0, maxSliceMs: 0, guards: 0, tangles: 0, props: 0, lamps: 0, cones: 0, boxes: 0, cars: 0 };
  /** Why wall slots were left empty (debug): not an alley wall, not along it, too far, the draw, no room, traffic, taken, core contact, step. */
  rej = { notAlley: 0, angle: 0, gap: 0, walls: 0, draw: 0, room: 0, traffic: 0, clash: 0, contact: 0, step: 0 };

  private constructor(private d: AlleyDeps) {
    this.ring = Math.max(60, Q.kit) * 1.2;
    this.reach = this.ring + 30;
    this.texBake = startAlleyTexture();
    this.layer = new KitLayer(partTypes(this.ring), this.texBake.tex, Q.shadow > 0);
    this.group.name = 'surface:alley';
    this.group.add(this.layer.group);
    // the front-door lamps' light on the wall, the door, a canopy, the steps and the ground
    // (additive cards, no three.js lights: nothing recompiles when they come on)
    this.glowMat = new THREE.MeshBasicMaterial({ map: glowTexture(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide });
    // (no polygon offset: a slope-scaled one pulled the wall card over the edges of the mailboxes,
    // the jambs and the plates seen at a glancing angle; the cards stand clear of what they light)
    for (const [name, g] of glowGeoms()) {
      const m = new THREE.InstancedMesh(g, this.glowMat, 64);
      m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(64 * 3), 3);
      m.count = 0;
      m.frustumCulled = false;
      m.renderOrder = 2;
      m.name = `surface:alley-glow-${name}`;
      this.glows.set(name, { mesh: m, n: 0 });
      this.group.add(m);
    }
  }

  static async load(d: AlleyDeps): Promise<AlleyProps> {
    const a = new AlleyProps(d);
    d.scene.add(a.group);
    if (d.renderer && !new URLSearchParams(location.search).has('noalleydress')) a.dress = await AlleyDress.load(d.renderer, d.scene, Q.shadow > 0, d.compile).catch((e) => (console.warn('alley models:', e), null));
    if (a.dress) d.kitProps?.((l) => a.dress!.setKit(l));
    if (a.dress && THINGS.length) {
      const solid = a.dress.place(THINGS, (x, z) => d.game.ground_y(x, z));
      if (solid.length) d.game.add_obstacles(new Float32Array(solid));
    }
    // the glow's program (and the kit program, already there) for the light combinations
    const g = a.glows.get('pool')!.mesh;
    g.count = 1;
    await d.compile?.(g);
    g.count = 0;
    return a;
  }

  /** Follow the camera: cells in and out, a slice of placement work, the kit-derived props and
   * the lamps. */
  update(cam: THREE.Vector3) {
    this.frame++;
    if (!this.texBake.step(1.2)) return;
    const px = cam.x, pz = cam.z;
    if (Math.hypot(px - this.at[0], pz - this.at[1]) > 12) {
      this.at = [px, pz];
      this.plan(px, pz);
    }
    const t0 = performance.now();
    while (performance.now() - t0 < 1.5) {
      if (!this.work) {
        const key = this.queue.shift();
        if (key === undefined) break;
        if (this.done.has(key)) continue;
        this.workKey = key;
        const [cx, cz] = key.split(',').map(Number);
        this.work = this.build(cx, cz);
      }
      const s = performance.now();
      if (this.work.next().done) {
        this.work = null;
        this.stats.built++;
        if (this.shown.has(this.workKey)) this.dirty = true;
      }
      const ms = performance.now() - s;
      this.stats.buildMs += ms;
      this.stats.maxSliceMs = Math.max(this.stats.maxSliceMs, +ms.toFixed(2));
    }
    if (this.frame % 30 === 0) this.derive();
    if (this.dirty) this.commit();
    else if (this.lampsDirty) {
      this.lampsDirty = false;
      this.setLamps(this.lampList);
    }
    this.layer.update(cam, 2);
    this.dress?.update(px, pz);
    this.lamps();
  }

  /** Everything near the camera at once (teleport, debug). */
  flush(cam: THREE.Vector3) {
    this.texBake.step(Infinity);
    this.at = [cam.x, cam.z];
    this.plan(cam.x, cam.z);
    for (;;) {
      if (!this.work) {
        const key = this.queue.shift();
        if (key === undefined) break;
        if (this.done.has(key)) continue;
        const [cx, cz] = key.split(',').map(Number);
        this.work = this.build(cx, cz);
      }
      while (!this.work.next().done);
      this.work = null;
      this.stats.built++;
    }
    this.derive(true);
    this.commit();
    this.layer.flush(cam);
    this.dress?.update(cam.x, cam.z, true);
  }

  private plan(px: number, pz: number) {
    const R = this.reach;
    const want = new Set<string>();
    const c0x = Math.floor((px - R) / CELL), c1x = Math.floor((px + R) / CELL);
    const c0z = Math.floor((pz - R) / CELL), c1z = Math.floor((pz + R) / CELL);
    const list: [number, string][] = [];
    for (let cx = c0x; cx <= c1x; cx++)
      for (let cz = c0z; cz <= c1z; cz++) {
        const d = Math.hypot(Math.max(0, Math.abs((cx + 0.5) * CELL - px) - CELL / 2), Math.max(0, Math.abs((cz + 0.5) * CELL - pz) - CELL / 2));
        if (d > R) continue;
        const key = `${cx},${cz}`;
        want.add(key);
        if (!this.done.has(key)) list.push([d, key]);
      }
    list.sort((a, b) => a[0] - b[0]);
    this.queue = list.map((x) => x[1]);
    let changed = want.size !== this.shown.size;
    if (!changed) for (const k of want) if (!this.shown.has(k)) changed = true;
    if (changed) {
      this.shown = want;
      this.dirty = true;
    }
    // drop the core's building lists of ground cells far behind
    for (const k of this.bigs.keys()) {
      const [bx, bz] = k.split(',').map(Number);
      if (Math.hypot((bx + 0.5) * HUGE - px, (bz + 0.5) * HUGE - pz) > 1400) this.bigs.delete(k);
    }
    for (const k of this.segCache.keys()) {
      const [cx, cz] = k.split(',').map(Number);
      if (Math.hypot((cx + 0.5) * CELL - px, (cz + 0.5) * CELL - pz) > this.reach + 150) this.segCache.delete(k);
    }
    this.stats.cells = this.shown.size;
  }

  /** Buildings with a vertex or centre in the 48 m cell (from the core's 512 m ground cell). */
  private buildingsIn(cx: number, cz: number): Bld[] {
    const bx = Math.floor((cx * CELL) / HUGE), bz = Math.floor((cz * CELL) / HUGE);
    const bk = `${bx},${bz}`;
    let m = this.bigs.get(bk);
    if (!m) {
      m = new Map();
      const d = this.d.game.facade_cell(bx, bz);
      let o = 0;
      while (o < d.length) {
        const n = d[o + 1];
        const b: Bld = { id: d[o], n, h: d[o + 2], seed: d[o + 3], zone: Math.floor(d[o + 3] / 8192), kind: d[o + 4], style: d[o + 5], ...storeysAt(d, o), gf: groundPlanAt(d, o), pts: new Float32Array(n * 2), shop: new Uint8Array(n), cx: 0, cz: 0, r: 0 };
        o += BLD_HEAD;
        for (let i = 0; i < n; i++) {
          b.pts[i * 2] = d[o];
          b.pts[i * 2 + 1] = d[o + 1];
          b.shop[i] = d[o + 2] === 1 ? 1 : 0;
          b.cx += d[o] / n;
          b.cz += d[o + 1] / n;
          o += 3;
        }
        const key = `${Math.floor(b.cx / CELL)},${Math.floor(b.cz / CELL)}`;
        let v = m.get(key);
        if (!v) m.set(key, (v = []));
        v.push(b);
      }
      this.bigs.set(bk, m);
    }
    return m.get(`${cx},${cz}`) ?? [];
  }

  /** Road pieces around a cell (kept while the cell is near: the core's lookup scans every road;
   * a wide radius, as a long piece of a through street may have its points far off). */
  private segCache = new Map<string, Seg[]>();
  private segsOf(cx: number, cz: number): Seg[] {
    const key = `${cx},${cz}`;
    let s = this.segCache.get(key);
    if (!s) this.segCache.set(key, (s = this.roadsAround((cx + 0.5) * CELL, (cz + 0.5) * CELL, 170)));
    return s;
  }

  private roadsAround(x: number, z: number, r: number): Seg[] {
    const a = this.d.game.roads_near(x, z, r);
    const out: Seg[] = [];
    let road = 0;
    for (let i = 0; i < a.length; ) {
      const kf = a[i], w = a[i + 1], n = a[i + 2];
      const p = i + 3;
      i += 3 + n * 2;
      road++;
      for (let k = 0; k + 1 < n; k++) out.push({ kind: kf & 15, oneway: (kf & 16) !== 0, w, ax: a[p + k * 2], az: a[p + k * 2 + 1], bx: a[p + k * 2 + 2], bz: a[p + k * 2 + 3], road });
    }
    return out;
  }

  /**
   * Is a prop whose nearest point to the street is (x, z) out of the way of the traffic? Not in
   * a through street, not out in the band an alley's traffic drives, not in a junction's mouth.
   */
  private clearOf(segs: Seg[], x: number, z: number) {
    let near = 0;
    let lastRoad = -1;
    for (const s of segs) {
      const d = segDist(x, z, s);
      const half = s.w / 2;
      if (MAJOR(s.kind) || s.kind === 6) {
        if (d < half + 0.6) return false;
      } else if (ALLEY(s.kind)) {
        // (the core keeps its own clutter out of the band the traffic drives: the half width, at
        // most 1.8 m, either side of an alley's centre line; kta_core::props in_drive_band)
        if (d < Math.max(half - 1.0, Math.min(half, 1.8) + 0.2, 1.45)) return false;
      }
      if (d < half + 1.2 && s.road !== lastRoad) {
        near++;
        lastRoad = s.road;
      }
    }
    return near <= 1;
  }

  /** Nothing of the core's there: walls, cars, furniture, clutter, added boxes. */
  private free(x: number, z: number, r: number) {
    const c = this.d.game.contact_at(x, z, r);
    return c[0] === 0;
  }

  private *build(cx: number, cz: number): Generator<void, void, void> {
    const key = `${cx},${cz}`;
    const out: CellOut = { dress: this.dress && newDress(), recs: Object.keys(P).map(() => []), boxes: [] };
    const blds = this.buildingsIn(cx, cz);
    // (the hillside pilot lays its own yards and walls: render/hillside.ts)
    const mx = (cx + 0.5) * CELL, mz = (cz + 0.5) * CELL;
    if (blds.length === 0 || (mx > 2840 && mx < 3160 && mz > -610 && mz < -290)) {
      this.done.set(key, out);
      return;
    }
    const segs = this.segsOf(cx, cz);
    if (!segs.some((s) => ALLEY(s.kind))) {
      this.done.set(key, out);
      return;
    }
    const game = this.d.game;
    const cone = { left: (cx + cz) & 1 ? 0 : 1 };
    const cars: CarInst[] = [];
    const placed: [number, number, number][] = [];
    const clashes = (x: number, z: number, r: number) => placed.some(([px, pz, pr]) => Math.hypot(px - x, pz - z) < pr + r);
    const solid = (x: number, z: number, yaw: number, hw: number, hd: number, h: number) => {
      if (h > 0) out.boxes.push(x, z, yaw, hw, hd, h);
      placed.push([x, z, Math.max(hw, hd)]);
    };
    // nearest segment, its distance and whether a through street is close
    const nearest = (x: number, z: number) => {
      let best: Seg | null = null, bd = Infinity, major = Infinity;
      for (const s of segs) {
        const d = segDist(x, z, s) - s.w / 2;
        if (MAJOR(s.kind)) major = Math.min(major, d);
        if (d < bd) {
          bd = d;
          best = s;
        }
      }
      return { s: best, d: bd, major };
    };
    for (const b of blds) {
      const n = b.n, p = b.pts;
      let area = 0;
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        area += p[i * 2] * p[j * 2 + 1] - p[j * 2] * p[i * 2 + 1];
      }
      // outward normal of an edge a -> b with direction (dx, dz): (dz, -dx) * sgn
      const sgn = area > 0 ? 1 : -1;
      const housing = b.kind === 1 || b.kind === 0;
      // ---- corner guards: convex corners at an alley's edge
      for (let i = 0; i < n; i++) {
        const ax = p[i * 2], az = p[i * 2 + 1];
        if (hash(ax, az, 3) > 0.42) continue;
        const ip = (i + n - 1) % n, inx = (i + 1) % n;
        const ux = p[inx * 2] - ax, uz = p[inx * 2 + 1] - az; // to the next vertex
        const vx = p[ip * 2] - ax, vz = p[ip * 2 + 1] - az; // to the previous one
        const lu = Math.hypot(ux, uz), lv = Math.hypot(vx, vz);
        if (lu < 1.2 || lv < 1.2) continue;
        // convex: the turn agrees with the ring's winding
        if (((-vx) * uz - (-vz) * ux) * sgn <= 0) continue;
        const nr = nearest(ax, az);
        if (!nr.s || !ALLEY(nr.s.kind) || nr.d > 1.6 || nr.d < -0.2 || nr.major < 3) continue;
        const gy = game.ground_y(ax + (ux / lu + vx / lv) * -0.3, az + (uz / lu + vz / lv) * -0.3);
        // face along the next edge: outward (uz, -ux) * sgn; face along the previous edge
        // (prev -> a runs -v): outward (-vz, vx) * sgn
        for (const [tx, tz, ox, oz] of [
          [ux / lu, uz / lu, (uz / lu) * sgn, (-ux / lu) * sgn],
          [vx / lv, vz / lv, (-vz / lv) * sgn, (vx / lv) * sgn],
        ] as const) {
          // the part runs +x from the corner, +z out: x = (cos, -sin), z = (sin, cos) = (-x.z, x.x)
          const zx = -tz, zz = tx;
          if (zx * ox + zz * oz > 0) rec(out.recs[P.GUARD], ax + ox * 0.004, gy, az + oz * 0.004, Math.atan2(-tz, tx), 0, 0, 0, 0);
          else {
            // mirrored: run -x from the far end of the sheet back to the corner
            const ex = ax + tx * 0.32, ez = az + tz * 0.32;
            rec(out.recs[P.GUARD], ex + ox * 0.004, gy, ez + oz * 0.004, Math.atan2(tz, -tx), 0, 0, 0, 0);
          }
        }
      }
      // ---- along the walls that face an alley
      const facing = out.dress && this.dress ? walls(b) : null;
      const lk = facing && look(b);
      for (let e = 0; e < n; e++) {
        const j = (e + 1) % n;
        const ax = p[e * 2], az = p[e * 2 + 1], bx = p[j * 2], bz = p[j * 2 + 1];
        const len = Math.hypot(bx - ax, bz - az);
        if (len < 2.4) continue;
        const dx = (bx - ax) / len, dz = (bz - az) / len;
        const nx = dz * sgn, nz = -dx * sgn;
        const nr = nearest((ax + bx) / 2 + nx * 1.2, (az + bz) / 2 + nz * 1.2);
        if (!nr.s || !ALLEY(nr.s.kind) || nr.major < 4) { this.rej.notAlley++; continue; }
        const s = nr.s;
        const sl = Math.hypot(s.bx - s.ax, s.bz - s.az);
        if (sl < 1e-3 || Math.abs(((s.bx - s.ax) * dx + (s.bz - s.az) * dz) / sl) < 0.8) { this.rej.angle++; continue; }
        // the wall within 4 m of the alley's edge, not inside its carriageway
        const wallGap = segDist((ax + bx) / 2, (az + bz) / 2, s) - s.w / 2;
        if (wallGap < -0.15 || wallGap > (facing ? 7 : 4)) { this.rej.gap++; continue; }
        // the part frame: +z out of the wall; +x then runs along `sd` times the edge direction
        const sd = -dz * nx + dx * nz > 0 ? 1 : -1;
        const yaw = Math.atan2(-dz * sd, dx * sd);
        const shop = b.shop[e] === 1;
        this.rej.walls++;
        // the models first (one wall of them a slice); the boxes take a few of the places left over
        if (facing && lk) {
          const wall = facing.find((f) => f.i === e);
          if (wall) {
            yield* this.dress!.wall(out.dress!, b, wall, lk, {
              groundY: (x, z) => game.ground_y(x, z),
              room: (x, z, r) => !clashes(x, z, r - 0.06) && this.clearOf(segs, x, z) && this.clearOf(segs, x + nx * r, z + nz * r) && this.free(x, z, Math.max(0.08, r - 0.06)),
              solid,
              hash,
              gap: wallGap,
              half: s.w / 2,
              winter: this.winter,
              cone,
              car: (x, z, yaw, t) => cars.push({ x, z, yaw, t, color: paintFor(CAR_TYPES[t], Math.floor(hash(x, z, 1191) * 997)) }),
            });
            yield;
          }
        }
        const dens = (housing && !shop ? 0.5 : shop ? 0.34 : 0.2) * (facing ? 0.45 : 1);
        let u = 0.7 + hash(ax, az, 5) * 1.4;
        let k = 0;
        while (u < len - 0.6) {
          const at = u;
          const wx = ax + at * dx, wz = az + at * dz;
          const h1 = hash(wx, wz, 7 + k);
          const h2 = hash(wx, wz, 13 + k);
          const h3 = hash(wx, wz, 17 + k);
          k++;
          u += 1.9 + h2 * 1.6;
          // the first bay of the first wall is the stair and the door, as the core keeps it
          if ((e === 0 && at < 4.4) || h1 > dens) { this.rej.draw++; continue; }
          // what: type, half along, depth out (half), height, parts; the part's local span along x
          const w = h2 * 100;
          let t: number, hx: number, hz: number, hh: number, parts: number;
          let lo = 0, hi = 0;
          let tint: [number, number, number] = [1, 1, 1];
          const pal = (): [number, number, number, number, number] => [P.PALLET, 0.56, 0.26, 1.1, (1 << (1 + Math.floor(h3 * 3))) - 1];
          const rcy = (): [number, number, number, number, number] => [P.RECYCLE, 0.92, 0.28, 0.85, 1 | (h3 < 0.6 ? 2 : 0) | (frac(h3 * 7) < 0.7 ? 4 : 0) | (frac(h3 * 13) < 0.45 ? 8 : 0)];
          const sct = (): [number, number, number, number, number] => [P.SCOOTER, 0.88, 0.4, 1.25, h3 < 0.35 ? 1 : 0];
          if (shop) {
            if (w < 30) [t, hx, hz, hh, parts] = [P.ASIGN, 0.38, 0.32, 0.9, 1 << Math.floor(hash(b.cx, b.cz, 9) * 4)];
            else if (w < 55) [t, hx, hz, hh, parts] = pal();
            else if (w < 82) [t, hx, hz, hh, parts] = rcy();
            else [t, hx, hz, hh, parts] = sct();
          } else if (w < 36) {
            const nb = 1 + Math.floor(h3 * 4);
            t = P.PLANTER;
            hz = 0.24;
            hh = 0.5;
            parts = 0;
            for (let q = 0; q < nb; q++) parts |= 1 << q;
            const green = !this.winter || hash(ax, az, 41) < 0.15;
            if (green) for (let q = 0; q < nb; q++) if (hash(wx + q, wz, 43) < 0.85) parts |= 1 << (q + 4);
            const basin = hash(wx, wz, 47) < 0.45;
            if (basin) parts |= (1 << 8) | (green ? 1 << 9 : 0);
            lo = -0.66 * (nb - 1) - 0.31;
            hi = basin ? 0.85 : 0.31;
            hx = (hi - lo) / 2;
          } else if (w < 58) [t, hx, hz, hh, parts] = sct();
          else if (w < 80) [t, hx, hz, hh, parts] = rcy();
          else if (w < 90) [t, hx, hz, hh, parts] = pal();
          else [t, hx, hz, hh, parts] = [P.PARKBAN, 0.26, 0.26, 0.8, h3 < 0.7 ? 1 : 2];
          if (t !== P.PLANTER) {
            lo = -hx;
            hi = hx;
          }
          if (t === P.SCOOTER) tint = ([[0.62, 0.64, 0.68], [1, 1, 1], [0.8, 0.85, 0.95], [0.6, 0.62, 0.55]] as [number, number, number][])[Math.floor(h3 * 40) % 4];
          // (the models have crates, cartons and refuse of their own)
          if (facing && (t === P.PALLET || t === P.RECYCLE)) { this.rej.draw++; continue; }
          if (at - hx < 0.35 || at + hx > len - 0.35) { this.rej.room++; continue; }
          // the prop's centre, and the record's origin (local 0) on the wall
          const ccx = wx + nx * (0.02 + hz), ccz = wz + nz * (0.02 + hz);
          const o0 = at - sd * (lo + hi) / 2;
          const ox = ax + dx * o0 + nx * 0.02, oz = az + dz * o0 + nz * 0.02;
          // its edge towards the street, at both ends and the middle, out of the traffic
          let ok = true;
          for (const f of [-1, 0, 1]) if (!this.clearOf(segs, ccx + dx * f * hx * 0.9 + nx * hz, ccz + dz * f * hx * 0.9 + nz * hz)) ok = false;
          if (!ok) { this.rej.traffic++; continue; }
          if (clashes(ccx, ccz, Math.max(hx, hz))) { this.rej.clash++; continue; }
          // nothing of the core's there (circles along the prop)
          const rr = Math.min(hz, 0.3) - 0.03;
          const steps = Math.max(1, Math.ceil(hx / 0.35));
          for (let q = -steps; q <= steps && ok; q++) {
            const f = (q / steps) * Math.max(0, hx - rr);
            if (!this.free(ccx + dx * f, ccz + dz * f, rr)) ok = false;
          }
          if (!ok) { this.rej.contact++; continue; }
          const gy = game.ground_y(ccx, ccz);
          // (not across a step: the ground under its two ends within 0.12 m)
          if (Math.abs(game.ground_y(ccx + dx * hx, ccz + dz * hx) - gy) > 0.12 || Math.abs(game.ground_y(ccx - dx * hx, ccz - dz * hx) - gy) > 0.12) { this.rej.step++; continue; }
          if (t === P.SCOOTER || t === P.PARKBAN) rec(out.recs[t], ccx, gy, ccz, yaw, 0, 0, 0, parts, tint[0], tint[1], tint[2]);
          else rec(out.recs[t], ox, gy, oz, yaw, 0, 0, 0, parts, tint[0], tint[1], tint[2]);
          solid(ccx, ccz, yaw, hx, hz, hh);
          this.stats.props++;
        }
      }
      yield;
    }
    // the props are solid from now on (added once: the cell is kept)
    if (out.boxes.length) game.add_obstacles(new Float32Array(out.boxes));
    for (const c of cars) this.d.addCar?.(c);
    this.stats.cars += cars.length;
    this.stats.boxes += out.boxes.length / 6;
    this.stats.guards += out.recs[P.GUARD].length / STRIDE;
    if (out.dress) {
      yield;
      yield* this.dress!.finish(out.dress);
    }
    this.done.set(key, out);
  }

  private inside(b: Bld, x: number, z: number) {
    let c = false;
    const p = b.pts;
    for (let i = 0, j = b.n - 1; i < b.n; j = i++) {
      const xi = p[i * 2], zi = p[i * 2 + 1], xj = p[j * 2], zj = p[j * 2 + 1];
      if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
    }
    return c;
  }

  /**
   * Props that follow what the kit shows: cable bundles on some of its poles, cones or a stand in
   * front of some garage shutters, the front-door lamps. Re-read when the kit's records change.
   */
  private derive(force = false) {
    const kl = this.d.kitLayer;
    if (!kl) return;
    this.winter = this.d.season() === 'winter';
    const [pd, pn] = kl.records(KT.POLE);
    const [sd, sn] = kl.records(KT.SHUTTER);
    const [ed, en] = kl.records(KT.ENTRY);
    const sig = `${pn}:${pd?.[0]}:${sn}:${sd?.[0]}:${en}:${ed?.[0]}`;
    if (!force && sig === this.derivedSig) return;
    this.derivedSig = sig;
    const tang: number[] = [], cones: number[] = [], bans: number[] = [];
    for (let i = 0; i < pn; i++) {
      const o = i * STRIDE;
      const x = pd[o], z = pd[o + 2];
      const h = hash(x, z, 51);
      if (h > 0.55) continue;
      // parts: the bundle always, then drops and box, coil, the upper bundle
      const parts = (h < 0.4 ? 1 : 0) | (hash(x, z, 53) < 0.5 ? 2 : 0) | (hash(x, z, 55) < 0.45 ? 4 : 0);
      // (the pole's size y lets its upper fittings down on a 14 m pole: the bundles are on the
      // telecom messengers, which stay put)
      rec(tang, x, pd[o + 1], z, pd[o + 3], 0, 0, 0, parts, 1, 1, 1);
    }
    this.stats.tangles = tang.length / STRIDE;
    // garage shutters: a cone or two, or a stand, a little out from the shutter
    let nc = 0;
    for (let i = 0; i < sn; i++) {
      const o = i * STRIDE;
      const x = sd[o], y = sd[o + 1], z = sd[o + 2], yaw = sd[o + 3], w = sd[o + 6];
      const h = hash(x, z, 61);
      if (h > 0.5) continue;
      const tx = Math.cos(yaw), tz = -Math.sin(yaw), nx = Math.sin(yaw), nz = Math.cos(yaw);
      const segs = this.segsOf(Math.floor(x / CELL), Math.floor(z / CELL));
      const put = (along: number, out: number, kind: 'cone' | 'ban') => {
        const px = x + tx * along + nx * out, pz = z + tz * along + nz * out;
        const r = kind === 'cone' ? 0.2 : 0.26;
        if (!this.clearOf(segs, px + nx * r, pz + nz * r)) return;
        const key = `${Math.round(px * 10)},${Math.round(pz * 10)}`;
        if (!this.derivedSolid.has(key)) {
          if (!this.free(px, pz, r)) return;
          this.derivedSolid.add(key);
          this.d.game.add_obstacles(new Float32Array([px, pz, yaw, r, r, 0.75]));
        }
        if (kind === 'cone') rec(cones, px, y, pz, yaw + h * 9, 0, 0, 0, 0);
        else rec(bans, px, y, pz, yaw, 0, 0, 0, hash(x, z, 63) < 0.6 ? 1 : 2);
        nc++;
      };
      // (one cone at most, before one shutter in five: a street of cones is a works site)
      if (h < 0.1) put(-w * 0.28, 0.34, 'cone');
      else if (h < 0.36) put(0, 0.36, 'ban');
    }
    this.stats.cones = nc;
    this.derived = [tang, cones, bans];
    // front-door lamps: the sensor lamp over each villa door, or a portal's downlight (kit/parts.ts
    // entry parts 9, 10, 5, 6), lit after dark when the record's size z says so (kit/facade.ts)
    const lamps: number[] = [];
    for (let i = 0; i < en; i++) {
      const o = i * STRIDE;
      const parts = ed[o + 9], state = Math.round(ed[o + 8]);
      if (!(parts & (256 | 512 | 16 | 32)) || state < 1) continue;
      lamps.push(ed[o], ed[o + 1], ed[o + 2], ed[o + 3], parts, state);
    }
    this.setLamps(lamps);
    this.dirty = true;
  }

  private lampList: number[] = [];
  private lampsDirty = false;
  private setLamps(own: number[]) {
    this.lampList = own;
    const l = own.slice();
    for (const k of this.shown) for (const v of this.done.get(k)?.dress?.lamps ?? []) l.push(v);
    const n = Math.min(l.length / 6, 4096);
    const lists = new Map<GlowPart, number[]>();
    for (const k of this.glows.keys()) lists.set(k, []);
    // instance: x y z yaw sx sz r g b
    const add = (k: GlowPart, x: number, y: number, z: number, yaw: number, sx: number, sz: number, c: readonly number[]) => lists.get(k)!.push(x, y, z, yaw, sx, sz, c[0], c[1], c[2]);
    const game = this.d.game;
    for (let i = 0; i < n; i++) {
      const [x, y, z, yaw, parts, state] = l.slice(i * 6, i * 6 + 6);
      // warm (3000 K-look LED) or cool white, as the lens (kit/layer.ts uv mode 3)
      const col = state === 1 ? [1.0, 0.74, 0.46] : [0.78, 0.86, 1.0];
      const portal = (parts & (16 | 32)) !== 0;
      const nx = Math.sin(yaw), nz = Math.cos(yaw), tx = Math.cos(yaw), tz = -Math.sin(yaw);
      // the wall and the door face move with the door (its record's height: a door 0.3 m up
      // over a half-basement, a door lifted with its building's pad); a portal's cheeks close
      // the light in to its width
      add('wall', x, y, z, yaw, portal ? 0.62 : 1, 1, col);
      if (parts & 2) add('canopy', x, y, z, yaw, 1, 1, col);
      if (parts & 64) add('steps', x, y, z, yaw, 1, 1, col);
      else if (parts & 128) add('sill', x, y, z, yaw, 1, 1, col);
      // the pool lies on the ground in front, not at the door's height: the ground half a metre
      // out, and the pool made smaller where the ground steps (a kerb, a raised strip) within it
      const px = x + nx * 0.9, pz = z + nz * 0.9;
      const gy = game.ground_y(px, pz);
      if (!Number.isFinite(gy)) continue;
      let sc = 1;
      for (const s of [1, 0.75, 0.55, 0.4]) {
        sc = s;
        let ok = true;
        for (const [a, b] of [[0, 0.3], [0, 2.6], [-2.1, 0.6], [2.1, 0.6], [-1.5, 2.0], [1.5, 2.0], [0, 1.4]]) {
          const q = game.ground_y(x + tx * a * s + nx * b * s, z + tz * a * s + nz * b * s);
          if (!Number.isFinite(q) || Math.abs(q - gy) > 0.05) {
            ok = false;
            break;
          }
        }
        if (ok) break;
        sc = 0;
      }
      if (sc > 0) add('pool', x, gy, z, yaw, sc, sc, col);
    }
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), v = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    let total = 0;
    for (const [k, g] of this.glows) {
      const a = lists.get(k)!;
      const cnt = a.length / 9;
      if (cnt > g.mesh.instanceMatrix.count) {
        const cap = Math.max(cnt, g.mesh.instanceMatrix.count * 2);
        g.mesh.instanceMatrix = new THREE.InstancedBufferAttribute(new Float32Array(cap * 16), 16);
        g.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3);
      }
      const col = g.mesh.instanceColor!.array as Float32Array;
      for (let i = 0; i < cnt; i++) {
        const o = i * 9;
        q.setFromAxisAngle(up, a[o + 3]);
        m.compose(v.set(a[o], a[o + 1], a[o + 2]), q, s.set(a[o + 4], 1, a[o + 5]));
        m.toArray(g.mesh.instanceMatrix.array as Float32Array, i * 16);
        col.set([a[o + 6], a[o + 7], a[o + 8]], i * 3);
      }
      g.n = cnt;
      g.mesh.instanceMatrix.needsUpdate = true;
      g.mesh.instanceColor!.needsUpdate = true;
      if (k === 'wall') total = cnt;
    }
    this.stats.lamps = total;
  }

  private lamps() {
    const night = lampStrength();
    for (const g of this.glows.values()) {
      const on = night > 0.02 && g.n > 0;
      g.mesh.count = on ? g.n : 0;
      g.mesh.visible = on;
    }
    // (the night exposure is high: these amounts are what the surfaces give back)
    this.dress?.setNight(Math.min(1, night));
    if (night > 0.02) this.glowMat.color.setScalar(1.1 * night);
  }

  private commit() {
    this.dirty = false;
    const parts: number[][] = Object.keys(P).map(() => []);
    for (const key of this.shown) {
      const c = this.done.get(key);
      if (!c) continue;
      c.recs.forEach((r, t) => {
        if (r.length) for (const v of r) parts[t].push(v);
      });
    }
    this.dress?.show([...this.shown].map((k) => this.done.get(k)?.dress).filter((d): d is Dress => !!d));
    this.lampsDirty = true;
    const [tang, cones, bans] = this.derived;
    if (tang) for (const v of tang) parts[P.TANGLE].push(v);
    if (cones) for (const v of cones) parts[P.CONE].push(v);
    if (bans) for (const v of bans) parts[P.PARKBAN].push(v);
    parts.forEach((a, t) => this.layer.set(t, new Float32Array(a), a.length / STRIDE));
  }

  /** The solid boxes placed so far (x z yaw hw hd h per line), for the core's lane checks. */
  boxes(): string {
    const lines: string[] = [];
    for (const c of this.done.values()) for (let i = 0; i < c.boxes.length; i += 6) lines.push(c.boxes.slice(i, i + 6).map((v) => v.toFixed(3)).join(' '));
    return lines.join('\n');
  }

  /** Debug: counts, the layer's instances and draw calls. */
  info() {
    return { ...this.stats, rej: this.rej, layer: this.layer.stats(), dress: this.dress?.info(), glow: Object.fromEntries([...this.glows].map(([k, g]) => [k, g.mesh.count])), done: this.done.size, queue: this.queue.length };
  }

  /** Work out every cell within `r` m of (x, z) now (debug, lane checks). */
  buildAround(x: number, z: number, r: number) {
    const keep = this.reach;
    this.reach = r;
    this.plan(x, z);
    this.reach = keep;
    for (;;) {
      if (!this.work) {
        const key = this.queue.shift();
        if (key === undefined) break;
        if (this.done.has(key)) continue;
        const [cx, cz] = key.split(',').map(Number);
        this.work = this.build(cx, cz);
      }
      while (!this.work.next().done);
      this.work = null;
    }
    this.at = [Infinity, Infinity];
    return this.done.size;
  }
}
