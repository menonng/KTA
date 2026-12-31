// Façade kit planner: real window surrounds and sills, security bars, air-conditioner units,
// villa balconies, apartment railings, gas risers with their meters, electric meter boxes, drain
// pipes, parapet railings, shop awnings and the columns of villas on pilotis, for the buildings
// around the camera.
//
// Everything is placed from the same numbers the façade shader paints with (world.ts FACADE):
// the building seed with its zone in the top three bits and its facade type (kta_core::facade)
// in bits 8-12, or its surveyed row (render/facadetable.ts), the kind, the height rounded to 0.5 m,
// the bay width colW and storey height floorH, the window size, the shader's own integer hashes
// (kHs, kHc, exact here as on any GPU), and the facade coordinate u that runs on round each building's
// walls. So a surround frames a painted window exactly, and the shader fades out its painted
// sills, bars and air conditioners where these parts stand (KIT_RING in world.ts).
//
// Buildings come per streaming cell (kta_core::stream::CELL) from the core; the plans are made a
// few buildings per frame inside a time budget and dropped as the camera moves on.

import { SURVEYED } from '../fronts/data';
import type { Game } from '../../wasm/kta_wasm.js';
import { L } from './tex';
import { T } from './parts';
import { FRONT_BIT, STRIDE, type KitLayer } from './layer';
import { FACADE_ROWS } from '../facadetable';
import { padKeyOf, padOf, padOverride, terrainOn, terrainT } from '../terrain';
import { boxSurface, type Climb, type Surface } from '../../play/climb';
import { backAt, massesOf, PART, plainRun, tiersOf, topAt, zoneAt, type Mass } from '../massing';
import { BLD_HEAD, storeyOf, storeysAt, storeyY } from '../storey';
import { garageHeight, garageStep, garageWidth, glazedDoor, groundClass, groundPlanAt, groundWin, bigLobby, isLobby, KIT_MAX, lobbyEdge, lobbyTop, plinth, type GroundPlan, type GroundWin } from '../groundfloor';

// ---- the shader's hashes in float32 ---------------------------------------------------------
const f = Math.fround;
const fract = (x: number) => x - Math.floor(x);
const C1031 = f(0.1031), C3333 = f(33.33);
export function kH1(n: number) {
  let a = fract(f(f(n) * C1031));
  a = f(a * f(a + C3333));
  a = f(a * f(a + a));
  return fract(a);
}
export function kH2(px: number, py: number) {
  const qx = fract(f(f(px) * C1031)), qy = fract(f(f(py) * C1031)), qz = qx;
  const d = f(f(f(qx * f(qy + C3333)) + f(qy * f(qz + C3333))) + f(qz * f(qx + C3333)));
  const rx = f(qx + d), ry = f(qy + d), rz = f(qz + d);
  return fract(f(f(rx + ry) * rz));
}
const mul = (s: number, k: number) => f(f(s) * f(k));

// ---- the shader's integer hashes (world.ts HASH kHs, kHc) ------------------------------------
// Everything the shader decides that a part has to line up with (bay width, storey height,
// window size, pilotis and their column spacing, the stair bay, bars, podium, crown, shop bays,
// the outdoor units) comes from these: unsigned 32-bit arithmetic, the same on every GPU and here.
// (The float kH1(seed * x) they replace came out differently in the compiled façade shader than
// here: under SwiftShader the column jackets of a villa on pilotis stood beside the columns the
// wall painted. Integer arithmetic is defined modulo 2^32 in GLSL ES 3.0: no rounding to differ.)
export function kHs(seed: number, salt: number) {
  let h = (Math.imul(seed >>> 0, 0x9e3779b1) ^ Math.imul(salt >>> 0, 0x85ebca77)) >>> 0;
  h ^= h >>> 15;
  h = Math.imul(h, 0x2c1b3c6d) >>> 0;
  h ^= h >>> 12;
  h = Math.imul(h, 0x297a2d39) >>> 0;
  h ^= h >>> 15;
  return (h >>> 8) / 16777216;
}
/** kHs of a bay and storey (cx, cy whole numbers over -1024). */
export function kHc(seed: number, cx: number, cy: number, salt: number) {
  return kHs(seed, (salt ^ Math.imul((cx + 1024) >>> 0, 0x27d4eb2d) ^ Math.imul((cy + 1024) >>> 0, 0x165667b1)) >>> 0);
}

export interface Bld {
  id: number;
  n: number;
  h: number;
  seed: number;
  zone: number;
  kind: number;
  style: number;
  /** Height of the ground floor and of each storey over it (render/storey.ts). */
  ground: number;
  storey: number;
  /** The ground floor of its walls with no shop (render/groundfloor.ts). */
  gf: GroundPlan;
  pts: Float32Array;
  shop: Uint8Array;
  /** Per wall: the street it faces (World::wall_roads: 3 main road, 4 back street, 5 a pedestrian
   * shopping street); not read by every maker of these. */
  road?: Uint8Array;
  /** Stretches of other kinds of wall, storeys set back (render/massing.ts). */
  mass?: Mass;
  cx: number;
  cz: number;
  r: number;
}

/** What the façade shader does with one building (the parts of world.ts FACADE that place things). */
export interface Look {
  /** Height of each storey over the ground floor, and of the ground floor. */
  floorH: number;
  groundH: number;
  colW: number;
  fH: number;
  winW: number;
  winH: number;
  brick: boolean;
  curtain: boolean;
  piloti: boolean;
  stairOK: boolean; // the first bay may be a stair (zone, height, kind, hash)
  bars: boolean;
  mw: number;
  nB: number;
  /** Storeys of the lobby podium (no windows of the floors above on them). */
  podStoreys: number;
  /** Crown kind (3: a solid band in place of the top storey's windows). */
  crown: number;
  /** A house or villa: its upper windows are homeWin's (kta_core::storey::home); winW and winH are
   * then a bedroom window's, the lowest sill and the head line all of them share. */
  home: boolean;
  /** The windows of a public building (world.ts fForm, kta_core::realuse::form), -1: not one. */
  form: number;
}

/** Is bay k of the upper floors blank wall (the slabs of a museum)? */
export const blankBay = (s: number, lk: Look, k: number) => lk.form === 3 && kHc(s, k, 0, 839) < f(0.6);

export function look(b: Bld): Look {
  const s = b.seed, z = b.zone, k = b.kind;
  const fH = Math.min(Math.round(b.h * 2), 2047) * 0.5;
  // facade type (kta_core::facade, bits 8-12 of the seed) or the surveyed row (facadetable.ts)
  const row = FACADE_ROWS.get(b.id);
  const type = Math.floor(s / 256) % 32;
  const mat = row ? row.mat : type % 8;
  const fen = row ? row.fen : type >> 3;
  // the shader's dequantised table values (RGBA8 / 255 times its scale)
  const deq = (v: number, q: number, scale: number) => f(f(Math.max(1, Math.min(255, Math.round(v * q))) / 255) * f(scale));
  // (the storeys: from the core, as the shader has them)
  let floorH = b.storey, groundH = b.ground;
  let colW = f(2.2 + f(kHs(s, 21) * f(1.8)));
  if (fen === 2) colW = f(1.25 + f(kHs(s, 21) * f(0.75)));
  else if (fen === 1) colW = f(1.3 + f(kHs(s, 21) * f(0.6)));
  if (z > 6.5) {
    colW = f(2.8 + kHs(s, 21) * 1.4);
  } else if (z > 5.5) {
    colW = f(3.0 + kHs(s, 21) * 0.5);
  }
  const form = !row && z === 5 && fen === 0 && k !== 5 ? Math.floor(f(kHs(s, 837) * 4)) : -1;
  if (form >= 0) colW = f(2.8 + f(kHs(s, 21) * f(0.9)));
  // apartment blocks: bays by era (kta_core::complex; the shader's fEra)
  const era = Math.floor((s % 256) / 64);
  if (k === 5) {
    const r = kHs(s, 21);
    colW = era === 0 ? f(3.3 + f(0.5 * r)) : era === 1 ? f(2.9 + f(0.5 * r)) : era === 2 ? f(2.6 + f(0.4 * r)) : 3.0;
  }
  const home = !row && fen === 0 && fH <= 20 && ((k === 1 && z <= 4) || (k === 0 && z <= 1));
  if (home) colW = f(2.7 + f(kHs(s, 21) * f(0.7)));
  if (row?.bay) colW = deq(row.bay, 10, 25.5);
  if (row?.storey) floorH = groundH = deq(row.storey, 20, 12.75);
  const brick = fen !== 3 && (mat === 1 || mat === 2);
  // Only punched windows get surrounds and sills (ribbon, fins and curtain walls have none).
  const curtain = fen !== 0;
  const pA = z < 1.5 && k === 1 && fH > 9 && fH < 21;
  const h193 = kHs(s, 193);
  const piloti = pA && h193 < f(0.42);
  let winW = 0.4 + kHs(s, 43) * 0.32;
  let winH = 0.42 + kHs(s, 59) * 0.2;
  if (z < 1.5 && k !== 6) {
    winW = 0.36 + kHs(s, 43) * 0.26;
    winH = 0.4 + kHs(s, 59) * 0.16;
  } else if (z < 3.5) {
    winW = Math.min(0.92, winW + 0.26);
    winH += 0.08;
  } else if (z > 3.5 && z < 4.5) {
    winW *= 0.8;
    winH *= 0.85;
  } else if (z > 5.5 && z < 6.5) {
    winW = 0.86;
    winH = 0.5;
  } else if (z > 6.5) {
    winW = brick ? 0.6 + kHs(s, 43) * 0.2 : 0.97;
    winH = 0.44 + kHs(s, 59) * 0.1;
  }
  if (k === 5) {
    winW = era === 0 ? 0.8 : era === 1 ? 0.88 : era === 2 ? 0.94 : 0.62;
    winH = era === 0 ? 0.52 : era === 1 ? 0.58 : era === 2 ? 0.66 : 0.46;
  } else if (k === 7) {
    winW = 0.34;
    winH = 0.3;
  }
  if (fen === 1) {
    winW = 0.975;
    winH = 0.5 + 0.14 * kHs(s, 59);
  } else if (fen === 2) {
    winW = 0.56 + 0.16 * kHs(s, 43);
    winH = 0.66;
  } else if (mat === 7 && z > 1.5 && k !== 5) {
    winW = 0.42 + 0.22 * kHs(s, 43) + (fH > 30 ? 0.12 : 0);
    winH = 0.48 + 0.14 * kHs(s, 59) + (fH > 30 ? 0.06 : 0);
  }
  if (form >= 0) {
    const a = kHs(s, 43), c = kHs(s, 59);
    [winW, winH] = form === 0 ? [0.62 + 0.16 * a, 0.5 + 0.08 * c] : form === 1 ? [0.93, 0.46 + 0.08 * c] : form === 2 ? [0.5 + 0.12 * a, 0.64] : [0.34 + 0.1 * a, 0.6];
  }
  if (home) {
    winW = (1.5 + 0.3 * kHs(s, 829)) / colW;
    winH = Math.min(2.3, floorH - 0.35) / floorH - 0.3;
  }
  if (row?.winW) winW = deq(row.winW, 255, 1);
  if (row?.winH) winH = deq(row.winH, 255, 1);
  const sA = z <= 2.5 && fH <= 24 && k <= 4.5 && fen === 0 && !row;
  const h217 = kHs(s, 217);
  const stairOK = sA && h217 <= f(0.7);
  // podium storeys (no windows of the storeys above on them) and the crown band
  const podAuto = (z === 3 || k === 6 || fen >= (z === 5 ? 3 : 2)) && (fH > 20 || fen === 3) && k !== 5 && z < 5.5;
  const podK = row ? row.podium : podAuto ? 1 : 0;
  const podStoreys = podK > 0 ? (row?.podiumStoreys ? Math.min(4, row.podiumStoreys) : fH > 60 && kHs(s, 353) < 0.5 ? 2 : 1) : 0;
  const crA = !row && fH > 14 && k !== 5 && z > 0.5 && z < 5.5;
  const h331 = kHs(s, 331);
  let crown = row ? row.crown : crA ? Math.floor(f(h331 * (fen === 3 ? 4 : f(3.4)))) : 0;
  if (home && crown === 3) crown = 0;
  const bars = (k === 1 || k === 0) && z < 1.5 && kHs(s, 33) < f(0.6);
  const mw = 1.6 + kHs(s, 77) * 1.4;
  const nB = 3 + Math.floor(f(kHs(s, 179) * 3));
  return { floorH, groundH, colW, fH, winW, winH, brick, curtain, piloti, stairOK, bars, mw, nB, podStoreys, crown, home, form };
}

/** An upper-floor window of a home: width as a share of the bay, sill and height in metres. */
export interface HomeWin { w: number; sill: number; h: number; frost: boolean }

/**
 * The window in bay k of the upper floors of a home (look().home), or null: a flat after a flat of a
 * wide living-room window, bedroom windows and the small frosted one of the bathroom, the same on
 * every storey, with plain wall between; few on the side walls (`side`: groundClass 1). After
 * alley photographs of 연남·망원·후암·보광·염리. The shader does the same (world.ts fHome).
 */
export function homeWin(s: number, lk: Look, side: boolean, k: number): HomeWin | null {
  const m = (k + Math.floor(f(kHs(s, 825) * 5))) % 5, r = kHc(s, k, 0, 827);
  const head = Math.min(2.3, lk.floorH - 0.35), low = 0.3 * lk.floorH;
  const t = side ? (m === 0 || (m === 3 && r < f(0.4)) ? 1 : m === 2 ? 2 : -1) : m === 0 ? 0 : m === 2 ? (r < f(0.75) ? 2 : -1) : m === 4 && r > 0.5 ? -1 : 1;
  if (t < 0) return null;
  const wm = t === 0 ? 2.1 + 0.3 * kHs(s, 831) : t === 1 ? 1.5 + 0.3 * kHs(s, 829) : 0.65;
  const sill = t === 0 ? low : t === 1 ? low + 0.12 * kHs(s, 833) : head - 0.6;
  return { w: wm / lk.colW, sill, h: head - sill, frost: t === 2 };
}

/** A wall of a building: corners, facade u at its ends, outward normal. */
export interface Wall {
  i: number;
  ax: number;
  az: number;
  bx: number;
  bz: number;
  u0: number;
  u1: number;
  nx: number;
  nz: number;
  len: number;
  shop: boolean;
  /** An apartment block's gable end (no windows: kta_core::complex::gable_walls). */
  gable: boolean;
}
export function walls(b: Bld): Wall[] {
  const out: Wall[] = [];
  let u = 0;
  for (let i = 0; i < b.n; i++) {
    const j = (i + 1) % b.n;
    const ax = b.pts[i * 2], az = b.pts[i * 2 + 1], bx = b.pts[j * 2], bz = b.pts[j * 2 + 1];
    const dx = bx - ax, dz = bz - az;
    const len = Math.hypot(dx, dz);
    if (len < 1e-3) continue;
    // u as the mesh stores it: whole centimetres
    out.push({ i, ax, az, bx, bz, u0: Math.round(u * 100) / 100, u1: Math.round((u + len) * 100) / 100, nx: dz / len, nz: -dx / len, len, shop: b.shop[i] === 1, gable: b.shop[i] === 2 });
    u += len;
  }
  return out;
}
/** World point on wall w at facade coordinate u. */
function at(w: Wall, u: number): [number, number] {
  const t = (u - w.u0) / Math.max(w.u1 - w.u0, 1e-4);
  return [w.ax + (w.bx - w.ax) * t, w.az + (w.bz - w.az) * t];
}

function inPoly(x: number, z: number, p: Float32Array, n: number) {
  let c = false;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const xi = p[i * 2], zi = p[i * 2 + 1], xj = p[j * 2], zj = p[j * 2 + 1];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
  }
  return c;
}

/** Instance records of one building, per part type (typed once planned: copied fast). */
type Plan = Map<number, number[] | Float32Array>;
/** The part types the façade planner fills (handed to the layer in this order). */
const ASSEMBLED = [T.FRAME, T.BARS, T.AC, T.BALCONY, T.RAIL, T.PIPE, T.FIT, T.EMETER, T.PRAIL, T.AWNING, T.SLAB, T.ENTRY, T.VNAME, T.BANNER, T.SHUTTER, T.BAY, T.EDGE, T.FRONT, T.TUBE];
/** Those that stand well out from the wall (0.3 m and more): level across their depth too. */
const DEEP = new Set<number>([T.AC, T.BALCONY, T.RAIL, T.AWNING, T.ENTRY, T.BAY, T.PRAIL]);

function put(p: Plan, t: number, x: number, y: number, z: number, yaw: number, pitch: number, roll: number, sx: number, sy: number, sz: number, parts: number, r: number, g: number, b: number, lo: number) {
  let a = p.get(t) as number[] | undefined;
  if (!a) p.set(t, (a = []));
  a.push(x, y, z, yaw, pitch, roll, sx, sy, sz, parts, r, g, b, lo);
}

/** Height of a step before a shop door (m), about. */
const STEP_RISE = 0.165;
/** The makes of shop-front joinery: share (running total), layer, tint, how many have small panes
 * and plants on the sill. After the photographs of 어울마당로 and its side streets: dark steel first. */
const FRONTS: { to: number; layer: number; c: [number, number, number]; panes: number; plants: number }[] = [
  { to: 0.42, layer: L.SASH, c: [0.13, 0.135, 0.145], panes: 0.25, plants: 0.2 },
  { to: 0.64, layer: L.SASH, c: [0.44, 0.27, 0.165], panes: 0.55, plants: 0.45 },
  { to: 0.8, layer: L.SASH, c: [1.0, 1.0, 1.0], panes: 0, plants: 0.05 },
  { to: 0.9, layer: L.SASH, c: [1.4, 1.38, 1.3], panes: 0.35, plants: 0.4 },
  { to: 0.96, layer: L.SASH, c: [0.15, 0.25, 0.2], panes: 0.5, plants: 0.4 },
  { to: 2, layer: L.SASH, c: [0.36, 0.1, 0.085], panes: 0.4, plants: 0.15 },
];

const GRID = 32;
/** The relief parts (bay windows, portals and steps, base bands, sign bands, copings, cornices,
 * hoods, architraves, balcony infill panels); `?norelief` leaves them out (to compare). */
const RELIEF = typeof location === 'undefined' || !new URLSearchParams(location.search).has('norelief');
interface Entry {
  b: Bld;
  /** 0 none, 1 big parts (balconies, awnings, columns, parapet rails), 2 everything. */
  level: number;
  plan: Plan | null;
  /** What the player walks on or against (entrance steps, portal cheeks), see `solids`. */
  solids: Solid[];
  /** The building's pad (render/terrain.ts) the parts are drawn lifted by. */
  pad: number;
}

/** A box the player stands on or is kept out of: centre x, z, yaw (as the parts'), half width
 * along the wall, half length out of it, top over the pavement, solid height (0: stood on). */
export type Solid = [number, number, number, number, number, number, number];

/** Fronts built from photographs over a shop building's wall (x, z, reach): the police box of 명동. */
const NO_AWNING: [number, number, number][] = [[5169.5, -703, 3.6]];

export class FacadeKit {
  private cells = new Map<string, Bld[]>();
  private grid = new Map<string, Bld[]>();
  private entries = new Map<number, Entry>();
  private dirty = false;
  private assembleT = 0;
  private cellSize: number;
  /** Awning signs drawn as artwork already (x, z, half width): no kit awning in front of them. */
  awningSigns: [number, number, number][] = [];
  planned = 0;
  /** The building being planned, a step at a time over frames. */
  private job: { b: Bld; lv: number; p: Plan; solids: Solid[]; it: Generator<void, void, void> } | null = null;

  constructor(private game: Game, private layer: KitLayer, private ring: number, private far: number) {
    this.cellSize = game.ground_cell_size();
    // (all of these hang on walls or stand on roofs, which are level)
    for (const t of ASSEMBLED) layer.level.set(t, DEEP.has(t));
  }

  private loadCell(cx: number, cz: number) {
    const key = `${cx},${cz}`;
    if (this.cells.has(key)) return;
    // (with the buildings render/heroes will stand in for, until it does)
    this.game.facade_whole(true);
    const d = this.game.facade_cell(cx, cz);
    const list: Bld[] = [];
    const rd = this.game.wall_roads(cx, cz); // (the same walls in the same order, a byte each)
    this.game.facade_whole(false);
    const masses = massesOf(this.game, cx, cz);
    let o = 0, wi = 0;
    while (o < d.length) {
      const id = d[o], n = d[o + 1];
      const b: Bld = { id, n, road: new Uint8Array(n), h: d[o + 2], seed: d[o + 3], zone: Math.floor(d[o + 3] / 8192), kind: d[o + 4], style: d[o + 5], ...storeysAt(d, o), gf: groundPlanAt(d, o), pts: new Float32Array(n * 2), shop: new Uint8Array(n), mass: masses.get(id), cx: 0, cz: 0, r: 0 };
      o += BLD_HEAD;
      let sx = 0, sz = 0;
      for (let i = 0; i < n; i++) {
        b.pts[i * 2] = d[o];
        b.pts[i * 2 + 1] = d[o + 1];
        b.shop[i] = d[o + 2];
        b.road![i] = rd[wi++] & 7;
        sx += d[o];
        sz += d[o + 1];
        o += 3;
      }
      b.cx = sx / n;
      b.cz = sz / n;
      for (let i = 0; i < n; i++) b.r = Math.max(b.r, Math.hypot(b.pts[i * 2] - b.cx, b.pts[i * 2 + 1] - b.cz));
      list.push(b);
      // grid by bounds (open-wall tests look at the neighbours)
      const g0x = Math.floor((b.cx - b.r) / GRID), g1x = Math.floor((b.cx + b.r) / GRID);
      const g0z = Math.floor((b.cz - b.r) / GRID), g1z = Math.floor((b.cz + b.r) / GRID);
      for (let gx = g0x; gx <= g1x; gx++)
        for (let gz = g0z; gz <= g1z; gz++) {
          const k = `${gx},${gz}`;
          let v = this.grid.get(k);
          if (!v) this.grid.set(k, (v = []));
          v.push(b);
        }
    }
    this.cells.set(key, list);
  }
  private dropCell(key: string) {
    const list = this.cells.get(key);
    if (!list) return;
    for (const b of list) {
      const e = this.entries.get(b.id);
      if (e) {
        this.entries.delete(b.id);
        this.dirty = true;
      }
      const g0x = Math.floor((b.cx - b.r) / GRID), g1x = Math.floor((b.cx + b.r) / GRID);
      const g0z = Math.floor((b.cz - b.r) / GRID), g1z = Math.floor((b.cz + b.r) / GRID);
      for (let gx = g0x; gx <= g1x; gx++)
        for (let gz = g0z; gz <= g1z; gz++) {
          const k = `${gx},${gz}`;
          const v = this.grid.get(k);
          if (!v) continue;
          const i = v.indexOf(b);
          if (i >= 0) v.splice(i, 1);
          if (!v.length) this.grid.delete(k);
        }
    }
    this.cells.delete(key);
  }

  /** Is the point inside some other building (the wall there is hidden)? */
  private blocked(x: number, z: number, self: Bld) {
    const v = this.grid.get(`${Math.floor(x / GRID)},${Math.floor(z / GRID)}`);
    if (!v) return false;
    for (const o of v) {
      if (o === self || Math.abs(o.cx - x) > o.r || Math.abs(o.cz - z) > o.r) continue;
      if (inPoly(x, z, o.pts, o.n)) return true;
    }
    return false;
  }

  /**
   * Follow the camera: cells in, plans made or dropped (inside `ms` milliseconds), and the
   * instance lists handed to the layer when they changed.
   */
  update(x: number, z: number, dt: number, ms = 1.5) {
    const cs = this.cellSize;
    const reach = this.far + 60;
    // cells
    const c0x = Math.floor((x - reach) / cs), c1x = Math.floor((x + reach) / cs);
    const c0z = Math.floor((z - reach) / cs), c1z = Math.floor((z + reach) / cs);
    for (let cx = c0x; cx <= c1x; cx++) for (let cz = c0z; cz <= c1z; cz++) this.loadCell(cx, cz);
    for (const key of [...this.cells.keys()]) {
      const [cx, cz] = key.split(',').map(Number);
      const dx = Math.max(cx * cs - x, 0, x - (cx + 1) * cs), dz = Math.max(cz * cs - z, 0, z - (cz + 1) * cs);
      if (Math.hypot(dx, dz) > reach + cs * 0.5) this.dropCell(key);
    }
    // what each building near the camera should have
    const t0 = performance.now();
    const want: [number, Bld, number][] = [];
    const g0x = Math.floor((x - this.far) / GRID), g1x = Math.floor((x + this.far) / GRID);
    const g0z = Math.floor((z - this.far) / GRID), g1z = Math.floor((z + this.far) / GRID);
    const seen = new Set<number>();
    for (let gx = g0x; gx <= g1x; gx++)
      for (let gz = g0z; gz <= g1z; gz++) {
        const v = this.grid.get(`${gx},${gz}`);
        if (!v) continue;
        for (const b of v) {
          if (seen.has(b.id)) continue;
          seen.add(b.id);
          const d = Math.max(0, Math.hypot(b.cx - x, b.cz - z) - b.r);
          const e = this.entries.get(b.id);
          const cur = e?.level ?? 0;
          // hysteresis: keep a level 15 m past where it came in
          let lv = d < this.ring + 8 ? 2 : d < this.far ? 1 : 0;
          if (cur === 2 && lv < 2 && d < this.ring + 23) lv = 2;
          if (cur >= 1 && lv < 1 && d < this.far + 20) lv = cur === 2 ? 1 : cur;
          if (lv !== cur) want.push([d, b, lv]);
        }
      }
    for (const [id, e] of this.entries) {
      if (!seen.has(id)) {
        this.entries.delete(id);
        this.dirty = true;
      }
    }
    want.sort((a, b) => a[0] - b[0]);
    // Plans are made a wall or a section at a time: a building that runs past the budget is
    // finished next frame (the one in hand first).
    const run = () => {
      const j = this.job!;
      for (;;) {
        const ts = performance.now();
        const r = j.it.next();
        this.planMax = Math.max(this.planMax, performance.now() - ts);
        if (r.done) break;
        if (performance.now() - t0 > ms) return false;
      }
      this.entries.set(j.b.id, { b: j.b, level: j.lv, plan: this.finish(j.b, j.p), solids: j.solids, pad: terrainOn() ? padOf(j.b.pts) : 0 });
      this.planned++;
      this.dirty = true;
      this.job = null;
      return true;
    };
    let more = !this.job || run();
    for (const [, b, lv] of want) {
      if (!more) break;
      if (lv === 0) {
        this.entries.delete(b.id);
        this.dirty = true;
        continue;
      }
      if (this.entries.get(b.id)?.level === lv) continue; // (the one just finished)
      if (performance.now() - t0 > ms) break;
      const p: Plan = new Map(), solids: Solid[] = [];
      this.job = { b, lv, p, solids, it: this.planAll(b, lv, p, solids) };
      more = run();
    }
    if (ms < 1e8) this.frameMax = Math.max(this.frameMax, performance.now() - t0);
    // the instance lists handed to the layer a few types a frame (0.6 ms), five times a second
    this.assembleT -= dt;
    if (this.dirty && this.assembleT <= 0 && !this.queue.length) {
      this.queue = [...ASSEMBLED];
      this.dirty = false;
      this.assembleT = 0.2;
    }
    const ta = performance.now();
    while (this.queue.length) {
      this.assembleType(this.queue.shift()!);
      if (performance.now() - ta > 0.6) break;
    }
    this.assembleMax = Math.max(this.assembleMax, performance.now() - ta);
  }
  /** Plan every building again (the surveyed facades came in). */
  replan() {
    this.job = null;
    this.entries.clear();
    this.dirty = true;
  }
  /** Read every building from the core again (the apartment complexes changed their seeds). */
  reload() {
    this.cells.clear();
    this.grid.clear();
    this.replan();
  }
  /** Bring everything near (x, z) in at once (start, teleport). */
  flush(x: number, z: number) {
    this.update(x, z, 1, 1e9);
    this.queue = [];
    for (const t of ASSEMBLED) this.assembleType(t);
    this.dirty = false;
  }

  /** Longest step of a building's plan (a section or a wall) and of the instance-list assembly
   * in a frame so far (ms; stats). */
  private planMax = 0;
  private assembleMax = 0;
  /** Longest planning pass of a frame (ms). */
  private frameMax = 0;

  /** Types still to hand to the layer this round. */
  private queue: number[] = [];
  private assembleType(t: number) {
    let n = 0;
    for (const e of this.entries.values()) n += e.plan!.get(t)?.length ?? 0;
    const out = new Float32Array(n);
    let o = 0;
    for (const e of this.entries.values()) {
      const a = e.plan!.get(t);
      if (!a) continue;
      out.set(a, o);
      o += a.length;
    }
    this.layer.set(t, out, n / STRIDE);
  }

  /** The parts of one building: big ones (level 1), or all of them (level 2). */
  private plan(b: Bld, level: number, solids: Solid[] = []): Plan {
    const p: Plan = new Map();
    for (const _ of this.planAll(b, level, p, solids));
    return this.finish(b, p);
  }

  /** Lift the parts by the building's pad and make the lists typed (see plan). */
  private finish(b: Bld, p: Plan): Plan {
    // The building is drawn lifted by its pad (render/terrain.ts padOf: the hillside's platforms,
    // a steep footprint's raised pad), not by the land under each part: the parts go up by the
    // difference.
    // (A door, its name plate and a garage shutter are on the land at their own place, not in the
    // ground on the uphill side nor up on the plinth on the downhill side.)
    if (terrainOn()) {
      const pad = padOf(b.pts);
      const yard = padOverride.has(padKeyOf(b.pts)); // (render/hillside.ts: its doors open on its own platform)
      // (a piloti villa's address and name plates are on its columns: only a door's stay down)
      const door = ((p.get(T.ENTRY)?.[9] ?? 0) & 1) === 1;
      for (const [t, src] of p) {
        const a = src as number[];
        if (!yard && (t === T.SHUTTER || (door && (t === T.ENTRY || t === T.VNAME)))) continue;
        for (let k = 0; k + 2 < a.length; k += STRIDE) {
          const d = pad - terrainT(a[k], a[k + 2]);
          // the foot of a riser or a drain pipe is on the ground, and the pipe reaches down to it
          if (!yard && t === T.FIT && (a[k + 9] === 2 || a[k + 9] === 8)) {
            if (d > 0) continue;
          } else if (!yard && t === T.PIPE && a[k + 1] <= 0.5 && a[k + 5] === 0 && d > 0) {
            a[k + 7] += d;
            continue;
          }
          a[k + 1] += d;
        }
      }
    }
    for (const [t, a] of p) if (Array.isArray(a)) p.set(t, new Float32Array(a));
    return p;
  }

  private *planAll(b: Bld, level: number, p: Plan, solids: Solid[]): Generator<void, void, void> {
    yield* this.planRaw(b, level, p, solids);
    if (!b.mass) return;
    yield;
    this.unplan(b, p);
    yield;
    yield* this.planMass(b, b.mass, level, p);
  }

  /** Take off what was planned on a stretch of wall of another kind, or over a terrace. */
  private unplan(b: Bld, p: Plan) {
    const W = walls(b), lk = look(b);
    for (const [t, src] of p) {
      if (t === T.EDGE || t === T.PRAIL || t === T.FRONT || t === T.AWNING || t === T.TUBE) continue;
      const a = src as number[], out: number[] = [];
      for (let k = 0; k < a.length; k += STRIDE) {
        const x = a[k], y = a[k + 1], z = a[k + 2];
        const tall = t === T.PIPE && y <= 0.5 && a[k + 5] === 0;
        let sy = a[k + 7];
        if (tall || y > lk.groundH - 0.15) {
          // the wall it is on: the nearest
          let w: Wall | null = null, u = 0, d = 1e9;
          for (const q of W) {
            const ex = (q.bx - q.ax) / q.len, ez = (q.bz - q.az) / q.len;
            const v = Math.max(0, Math.min(q.len, (x - q.ax) * ex + (z - q.az) * ez));
            const e = Math.hypot(x - q.ax - ex * v, z - q.az - ez * v);
            if (e < d) (d = e), (w = q), (u = v);
          }
          if (w) {
            const half = t === T.FRAME || t === T.BARS || t === T.RAIL || t === T.BAY || t === T.BALCONY || t === T.SLAB ? a[k + 6] / 2 : 0.25;
            const kind = zoneAt(b.mass, w.i, u, y, b.h)?.kind;
            const pipe = t === T.PIPE || t === T.FIT;
            if (pipe ? kind !== undefined && kind !== PART.SLAB && kind !== PART.SMALL : !plainRun(b.mass, w.i, u - half, u + half)) continue;
            const top = topAt(b.mass, b.pts, b.h, x - w.nx * (d + 0.4), z - w.nz * (d + 0.4));
            if (tall) sy = Math.min(sy, top - y + 0.4);
            else if (y + (t === T.FRAME ? a[k + 7] : 0) > top - 0.5 && top < b.h - 0.1) continue;
          }
        }
        for (let q = 0; q < STRIDE; q++) out.push(q === 7 ? sy : a[k + q]);
      }
      p.set(t, out);
    }
  }

  /** The parts of the other stretches (blades, the stair's fins, the signs' steel frame), the
   * copings and railings along roofs and terraces. */
  private *planMass(b: Bld, m: Mass, level: number, p: Plan): Generator<void, void, void> {
    const W = walls(b), lk = look(b), s = b.seed;
    const yawOf = (w: Wall) => Math.atan2(w.nx, w.nz);
    const inside = (w: Wall, u: number, d: number): [number, number] => {
      const [x, z] = at(w, w.u0 + u);
      return [x - w.nx * d, z - w.nz * d];
    };
    const topOf = (w: Wall, u: number) => topAt(m, b.pts, b.h, ...inside(w, u, 0.25));
    const metal = lk.crown === 2 || lk.curtain || kHs(s, 757) < 0.5;
    const lo = metal ? L.ACM - L.RENDER : L.BASE - L.RENDER;
    const rail = kHs(s, 951) < 0.6;
    // a coping on every edge, a railing on the terraces
    let q = 0;
    const edge = (x: number, z: number, yaw: number, len: number, y: number, terrace: boolean, dx: number, dz: number) => {
      if (level >= 2) put(p, T.EDGE, x, y + 0.9 + (q++ % 2) * 0.004, z, yaw, 0, 0, len + 0.12, 1, 1, 1, 1, 1, 1, lo);
      if (!terrace || !rail) return;
      const nseg = Math.max(1, Math.round(len / 2.8)), sl = len / nseg;
      for (let i = 0; i < nseg; i++) put(p, T.PRAIL, x + dx * ((i / nseg - 0.5) * len), y + 0.9 + 0.45, z + dz * ((i / nseg - 0.5) * len), Math.atan2(-dz, dx), 0, 0, sl, 0.45, 0, i === nseg - 1 ? 1 : 0, 1, 1, 1, 0);
    };
    for (const w of W) {
      const cuts = [0, w.len];
      for (const z of m.zones) if (z.wall === w.i && z.rise > 0.5) cuts.push(z.u0, z.u1);
      // (where a set-back's line meets the wall: by halves)
      const N = Math.ceil(w.len / 0.8);
      for (let i = 0; i < N && m.steps.length; i++) {
        let a = (i / N) * w.len, c = ((i + 1) / N) * w.len;
        const ta = topOf(w, a);
        if (ta === topOf(w, c)) continue;
        for (let k = 0; k < 8; k++) topOf(w, (a + c) / 2) === ta ? (a = (a + c) / 2) : (c = (a + c) / 2);
        cuts.push((a + c) / 2);
      }
      cuts.sort((a, c) => a - c);
      for (let i = 0; i + 1 < cuts.length; i++) {
        const len = cuts[i + 1] - cuts[i], mid = (cuts[i] + cuts[i + 1]) / 2;
        if (len < 0.3) continue;
        const zn = zoneAt(m, w.i, mid, b.h, b.h);
        if (zn && zn.rise > 0.5) continue;
        const [x, z] = at(w, w.u0 + mid), top = topOf(w, mid);
        edge(x, z, yawOf(w), len, top, top < b.h - 0.1, (w.bx - w.ax) / w.len, (w.bz - w.az) / w.len);
      }
    }
    if (level < 2) return;
    yield;
    const box = (x: number, y: number, z: number, yaw: number, sx: number, sy: number, sz: number, c: number, layer: number) => put(p, T.SLAB, x, y, z, yaw, 0, 0, sx, sy, sz, 0, c, c, c, layer - L.RENDER);
    const tiers = tiersOf(m, b.h);
    for (const zn of m.zones) {
      const w = W.find((o) => o.i === zn.wall);
      if (!w) continue;
      const tier = zn.tier > 0 ? tiers[zn.tier - 1] : undefined;
      if (zn.tier > 0) {
        if (tier) yield* this.planTier(b, m, w, zn, tier, box, p);
        continue;
      }
      const yaw = yawOf(w), len = zn.u1 - zn.u0, mid = (zn.u0 + zn.u1) / 2;
      const [x, z] = at(w, w.u0 + mid);
      if (this.blocked(x + w.nx * 0.6, z + w.nz * 0.6, b)) continue;
      const foot = Math.max(lk.groundH, storeyY(lk, Math.max(1, lk.podStoreys))), top = topOf(w, mid) + (zn.rise > 0.5 ? zn.rise : 0);
      if (zn.kind === PART.BLADES) {
        // (as the shader paints them)
        const few = zn.tint > 7.5, S = few ? 1.1 : 0.42, hi = few ? 0.12 * S : 0.3 * S;
        if (few) {
          const n = Math.ceil(len / 4.4);
          for (let r = Math.ceil(foot / S); r * S + hi < top; r++)
            for (let i = 0; i < n; i++) {
              if (kHc(s, i, Math.floor(r / 3), 943) < f(0.35)) continue;
              const a = i * 4.4, c = Math.min(len, a + 4.4);
              if (c - a < 0.3) continue;
              const [bx, bz] = at(w, w.u0 + zn.u0 + (a + c) / 2);
              box(bx, r * S, bz, yaw, c - a - 0.06, hi, 0.24, 0.5, L.ACM2);
            }
        } else for (let r = Math.ceil(foot / S); r * S + hi < top; r++) box(x, r * S, z, yaw, len, hi, 0.16, 1.0, L.ACM);
      } else if (zn.kind === PART.STAIR || zn.kind === PART.GLASS) {
        // the cheeks of the strip, or the frame round the bay
        for (const u of [zn.u0, zn.u1]) {
          const [bx, bz] = at(w, w.u0 + u);
          box(bx, foot, bz, yaw, 0.16, top - foot, 0.12, 0.95, L.ACM);
        }
      } else if (zn.kind === PART.LATTICE) {
        for (const u of [zn.u0 + 0.08, zn.u1 - 0.08]) {
          const [bx, bz] = at(w, w.u0 + u);
          for (const d of [0.12, 0.62]) box(bx + w.nx * d, foot, bz + w.nz * d, yaw, 0.09, top - foot - 0.4, 0.09, 1.0, L.PAINT);
        }
        for (let y = foot; y < top - 0.6; y += 1.1) for (const d of [0.12, 0.62]) box(x + w.nx * d, y, z + w.nz * d, yaw, len, 0.07, 0.07, 1.0, L.PAINT);
      } else if (zn.kind === PART.SLAB && len > 2.5 && kHs(s, 953) < 0.6) {
        // a square downpipe in the corner of the panels
        const [bx, bz] = at(w, w.u0 + zn.u0 + 0.3);
        box(bx, 0.3, bz, yaw, 0.12, top - 0.3, 0.1, 0.8, L.ACM);
      }
      yield;
    }
  }

  /**
   * What stands out of a tower's wall in one of its blocks (core massing `tower`): the boxes round
   * the rooms' windows, the swelling piers, the fins, the louvres, the slab edges and the frame of
   * the shop floors. As the shader paints them (world.ts "towers"), where the wall stands there.
   */
  private *planTier(b: Bld, m: Mass, w: Wall, zn: Mass['zones'][number], tier: [number, number], box: (x: number, y: number, z: number, yaw: number, sx: number, sy: number, sz: number, c: number, layer: number) => void, p: Plan): Generator<void, void, void> {
    const lk = look(b), s = b.seed, yaw = Math.atan2(w.nx, w.nz);
    const back = backAt(m, w.i, tier[0]), ym = (tier[0] + tier[1]) / 2;
    const y0 = Math.max(tier[0], lk.groundH), y1 = tier[1];
    if (y1 - y0 < 1) return;
    // the part of the stretch the block still has (its other walls may stand back too)
    const there = (u: number) => {
      const [x, z] = at(w, w.u0 + u);
      return topAt(m, b.pts, b.h, x - w.nx * (back + 0.3), z - w.nz * (back + 0.3)) > ym;
    };
    let u0 = zn.u0, u1 = zn.u1;
    while (u0 < u1 - 0.5 && !there(u0 + 0.05)) u0 += 0.25;
    while (u1 > u0 + 0.5 && !there(u1 - 0.05)) u1 -= 0.25;
    const len = zn.u1 - zn.u0;
    if (u1 - u0 < 0.8) return;
    const pos = (u: number): [number, number] => {
      const [x, z] = at(w, w.u0 + u);
      return [x - w.nx * back, z - w.nz * back];
    };
    const has = (u: number) => u > u0 - 0.05 && u < u1 + 0.05;
    const [mx, mz] = pos((u0 + u1) / 2);
    if (this.blocked(mx + w.nx * (back + 0.6), mz + w.nz * (back + 0.6), b) && back < 0.5) return;
    const fl = lk.floorH, g = lk.groundH, k0 = Math.ceil((y0 - g) / fl - 0.05), k1 = Math.floor((y1 - g) / fl + 0.02);
    const bar = (y: number, h: number, d: number, c: number, layer: number) => box(mx, y, mz, yaw, u1 - u0 + 0.1, h, d, c, layer);
    if (zn.kind === PART.FOLD) {
      const wave = zn.tint > 7.5, n = Math.max(1, Math.round(len / (wave ? 3.0 : 3.3))), bw = len / n;
      if (!wave) for (let k = k0; k <= k1; k++) bar(g + k * fl - 0.1, 0.26, 0.42, 1.05, L.ACM);
      for (let i = 0; i <= n; i++) {
        const u = zn.u0 + i * bw;
        if (!has(u)) continue;
        const [x, z] = pos(u);
        if (wave) {
          // the pier floor by floor, wide where its neighbours are thin
          for (let k = k0; k < k1; k++)
            for (let q = 0; q < 4; q++) {
              const t = Math.abs((((k + (q + 0.5) / 4) * 0.5 + i * 0.5) % 1) * 2 - 1);
              box(x, g + (k + q / 4) * fl, z, yaw, bw * (0.24 + 0.36 * t), fl / 4 + 0.01, 0.2 + 0.16 * t, 1.12, L.ACM);
            }
        } else box(x, y0, z, yaw, 0.14, y1 - y0, 0.4, 0.9, L.ACM);
        if (i % 6 === 5) yield;
      }
    } else if (zn.kind === PART.FINS) {
      const n = Math.max(1, Math.round(len / 1.5)), pw = len / n, every = kHs(s, 961) < 0.5 ? 1 : 2, dark = kHs(s, 963) < 0.45;
      for (let i = 0; i <= n; i += every) {
        const u = zn.u0 + i * pw;
        if (!has(u)) continue;
        const [x, z] = pos(u);
        box(x, y0, z, yaw, 0.09, y1 - y0 + (y1 > b.h - 0.1 ? 0.9 : 0), 0.3 + 0.12 * (every - 1), dark ? 0.5 : 1, dark ? L.ACM2 : L.ACM);
        if (i % 12 === 11) yield;
      }
    } else if (zn.kind === PART.LOUVER) {
      for (let y = y0 + 0.2; y < y1 - 0.1; y += 0.5) bar(y, 0.09, 0.16, 0.7, L.ACM);
    } else if (zn.kind === PART.SHOW) {
      for (let k = Math.max(1, k0); k <= k1; k++) bar(g + k * fl - 0.16, 0.34, 0.14, 1.05, L.ACM);
      bar(y1 - 0.5, 0.62, 0.34, 1.08, L.ACM);
      const n = Math.max(1, Math.round(len / 7.5));
      for (let i = 0; i <= n; i++) {
        const u = zn.u0 + (len * i) / n;
        if (!has(u)) continue;
        const [x, z] = pos(u);
        box(x, y0, z, yaw, 0.2, y1 - y0, 0.16, 1.0, L.ACM);
      }
    } else if (zn.kind === PART.LATTICE) {
      // an open steel frame in front of the top storeys, going on over the roof
      const hi = y1 + (y1 > b.h - 0.1 ? 2.2 : 0), n = Math.max(1, Math.round(len / 3.4));
      for (let i = 0; i <= n; i++) {
        const [x, z] = pos(Math.min(u1, Math.max(u0, zn.u0 + (len * i) / n)));
        box(x + w.nx * 0.5, y0, z + w.nz * 0.5, yaw, 0.16, hi - y0, 0.16, 0.45, L.ACM2);
      }
      for (let y = y0; y <= hi + 0.05; y += 2.1) box(mx + w.nx * 0.5, y, mz + w.nz * 0.5, yaw, u1 - u0, 0.14, 0.14, 0.45, L.ACM2);
    } else if (zn.kind === PART.GLASS || zn.kind === PART.BLADES) {
      for (const u of [u0, u1]) {
        const [x, z] = pos(u);
        box(x, y0, z, yaw, 0.18, y1 - y0, 0.14, 0.95, L.ACM);
      }
      for (let k = k0; k <= k1; k++) bar(g + k * fl - 0.03, 0.07, 0.09, 0.85, L.ACM);
    }
    void p;
    yield;
  }

  /**
   * The parts of one building into `p` (and what the player walks on into `solids`), yielding
   * after each section and after each wall of the long loops so a frame can stop there and go on
   * with the next (update: a budget of 1.5 ms a frame whatever the size of the building).
   */
  private *planRaw(b: Bld, level: number, p: Plan, solids: Solid[]): Generator<void, void, void> {
    if (SURVEYED.ids.has(b.id)) return; // (render/fronts/ draws all of it)
    const lk = look(b);
    const W = walls(b);
    const s = b.seed;
    const housing = b.kind === 0 || b.kind === 1;
    // (balconies on the villas of the housing alleys and on the flats over the shops of the
    // shopping streets, 상가주택)
    const villa = housing && lk.fH >= 6.5 && !lk.curtain && ((b.zone <= 1 && lk.fH <= 19 && kH1(mul(s, 41.3)) < 0.55) || (RELIEF && b.zone === 2 && lk.fH <= 24 && kH1(mul(s, 41.3)) < 0.4));
    // low-rise housing and flats over shops: bay windows, window hoods, base bands
    const lowrise = housing && b.zone <= 2 && lk.fH >= 6.5 && lk.fH <= 24 && !lk.curtain;
    /** Does the wall look onto open ground at u (an alley, a yard: not a neighbour 3 m off)? */
    const faces = (w: Wall, u: number) => {
      const [x, z] = at(w, u);
      return !this.blocked(x + w.nx * 0.6, z + w.nz * 0.6, b) && !this.blocked(x + w.nx * 3, z + w.nz * 3, b);
    };
    const yawOf = (w: Wall) => Math.atan2(w.nx, w.nz);
    const along = (w: Wall) => Math.atan2(-(w.bz - w.az) / w.len, (w.bx - w.ax) / w.len);
    // floors with whole windows: window top under fH - 0.9
    const topFloor = (wh: number) => {
      let j = 0;
      while (storeyY(lk, j + 1 + 0.3 + wh) <= lk.fH - 0.9) j++;
      return j;
    };
    let jTop = topFloor(lk.winH);
    // a solid crown band takes the top storey's windows
    while (lk.crown === 3 && jTop > 0 && storeyY(lk, jTop + 0.3 + lk.winH) > lk.fH - lk.floorH * 0.8) jTop--;
    // storeys fully under the roof (balconies, meters)
    const jStorey = Math.max(0, Math.floor(storeyOf(lk, lk.fH) + 1e-3) - 1);
    const open = (w: Wall, u: number) => {
      const [x, z] = at(w, u);
      return !this.blocked(x + w.nx * 0.6, z + w.nz * 0.6, b);
    };
    // bays wholly inside a wall: k with [(k + 0.5 - hw) colW, (k + 0.5 + hw) colW] inside
    const bays = (w: Wall, hw: number) => {
      const out: number[] = [];
      const k0 = Math.ceil(w.u0 / lk.colW - 0.5 + hw - 1e-6), k1 = Math.floor(w.u1 / lk.colW - 0.5 - hw + 1e-6);
      for (let k = Math.max(0, k0); k <= k1; k++) out.push(k);
      return out;
    };

    const sideWall = (w: Wall) => groundClass(b.gf, w.i, w.shop) === 1;

    // ---- balconies (villas): a run of 1-3 bays on the longest open wall
    const covered = new Set<string>();
    let balc: { w: Wall; uc: number; width: number; depth: number; y: number } | null = null;
    if (villa) {
      let best: Wall | null = null, bestN = 0;
      for (const w of W) {
        if (w.shop) continue;
        const bs = bays(w, 0.5).filter((k) => !(k === 0 && lk.stairOK));
        if (bs.length > bestN && open(w, (w.u0 + w.u1) / 2)) {
          best = w;
          bestN = bs.length;
        }
      }
      if (best && bestN >= 1) {
        const bs = bays(best, 0.5).filter((k) => !(k === 0 && lk.stairOK));
        const nb = Math.min(bs.length, 1 + (kH1(mul(s, 42.7)) < 0.6 ? 1 : 0) + (bs.length >= 5 ? 1 : 0));
        const k0 = bs[Math.floor((bs.length - nb) / 2)];
        const closed = kH1(mul(s, 43.1)) < 0.62;
        const depth = 0.95 + 0.3 * kH1(mul(s, 44.9));
        const uc = (k0 + nb / 2) * lk.colW;
        const [x, z] = at(best, uc);
        const j0 = lk.piloti ? 1 : 1;
        const tint = 0.88 + 0.14 * kH1(mul(s, 45.3));
        // the open railing's infill: plain bars on the older villas, stamped steel panels, or
        // frosted glass on the newer ones (parts 6, 4, 5)
        const inf = kHs(s, 711);
        const open2 = 2 | (inf < 0.4 || !RELIEF ? 32 : inf < 0.75 ? 8 : 16);
        for (let j = j0; j <= jStorey; j++) {
          const top = j === jStorey;
          put(p, T.BALCONY, x, storeyY(lk, j), z, yawOf(best), 0, 0, nb * lk.colW - 0.12, lk.floorH, depth, (closed ? 1 : open2) | (top ? 4 : 0), tint, tint * 0.98, tint * 0.95, 0);
          for (let k = k0; k < k0 + nb; k++) covered.add(`${best.i}:${k}:${j}`);
        }
        if (jStorey >= j0) balc = { w: best, uc, width: nb * lk.colW - 0.12, depth, y: storeyY(lk, jStorey) };
      }
    }

    // ---- bay windows (돌출창): one or two bays of a wall that looks onto the alley, from the first
    // floor up (two or three storeys, or all of them), square, canted or with rounded corners,
    // in render, metal panels or granite. The box hides the painted window of its bay; the kit's
    // frames, bars and outdoor units leave those cells alone.
    if (RELIEF && lowrise && kHs(s, 721) < f(0.38) && lk.colW >= 1.9 && jTop >= 1) {
      const ok = (w: Wall) => !w.gable && w !== balc?.w && w.len >= lk.colW * 1.2 && faces(w, (w.u0 + w.u1) / 2);
      const cand = W.filter(ok);
      const w = cand.length ? cand.reduce((a, c) => (c.len > a.len ? c : a)) : null;
      if (w) {
        let bs = bays(w, 0.5).filter((k) => !(k === 0 && lk.stairOK) && !covered.has(`${w.i}:${k}:1`) && faces(w, (k + 0.5) * lk.colW));
        // (at home a living room's, or else a bedroom's: not over the bathroom window)
        if (lk.home) {
          const hw = (k: number) => homeWin(s, lk, sideWall(w), k);
          const wide = bs.filter((k) => (hw(k)?.w ?? 0) * lk.colW > 2);
          bs = wide.length ? wide : bs.filter((k) => hw(k) && !hw(k)!.frost);
        }
        if (bs.length) {
          const kk = [bs[Math.floor(kHs(s, 729) * bs.length)]];
          if (bs.length >= 5 && kHs(s, 727) < f(0.4)) {
            const k2 = bs.find((k) => Math.abs(k - kk[0]) === 2);
            if (k2 !== undefined) kk.push(k2);
          }
          const kr = kHs(s, 723);
          const width = lk.home ? Math.min(lk.colW - 0.15, 2.6) : Math.min(lk.colW - 0.3, Math.max(1.5, lk.winW * lk.colW + 0.8));
          const kind = kr < f(0.45) ? 1 : kr < f(0.75) && width >= 1.4 ? 2 : 3;
          const j0 = 1;
          let j1 = jTop;
          if (j1 - j0 + 1 > 3 && kHs(s, 731) < f(0.5)) j1 = j0 + 2;
          // cladding: render, small facade tile, silver or charcoal metal panels, granite
          const cr = kHs(s, 733);
          const lo = cr < f(0.22) ? 0 : cr < f(0.47) ? L.TILE - L.RENDER : cr < f(0.67) ? L.ACM - L.RENDER : cr < f(0.85) ? L.ACM2 - L.RENDER : L.BASE - L.RENDER;
          const tt = cr < f(0.22) ? 1.04 + 0.06 * kHs(s, 735) : 0.95 + 0.1 * kHs(s, 735);
          for (const k of kk) {
            const [x, z] = at(w, (k + 0.5) * lk.colW);
            for (let j = j0; j <= j1; j++) {
              const parts = (1 << (kind - 1)) | (j === j0 ? 1 << (2 * kind + 1) : 0) | (j === j1 ? 1 << (2 * kind + 2) : 0);
              put(p, T.BAY, x, storeyY(lk, j), z, yawOf(w), 0, 0, width, lk.floorH, 1, parts, tt, tt, tt * 0.98, lo);
              covered.add(`${w.i}:${k}:${j}`);
            }
          }
        }
      }
    }

    yield;
    // ---- shop awnings. On a pedestrian shopping street nearly every front has one, reaching far
    // out over the goods, lamp tubes under it (어울마당로, photographs of 2022-2024: docs (122)).
    for (const w of W) {
      if (!w.shop) continue;
      // (on such a street the wall is cut into fronts of about five metres, whole to its ends)
      const walk = b.road?.[w.i] === 5, cut = Math.max(1, Math.round(w.len / 5.2));
      const uw = walk ? w.len / cut : lk.mw * lk.nB;
      const i0 = walk ? 0 : Math.ceil((w.u0 + 0.1) / uw), i1 = walk ? (w.len > 2 ? cut - 1 : -1) : Math.floor((w.u1 - 0.1) / uw) - 1;
      for (let si = i0; si <= i1; si++) {
        if (kH1(f(si * 1.7 + mul(s, 0.37) + (walk ? w.i * 0.71 : 0))) > (walk ? 0.88 : 0.45)) continue;
        const uc = (si + 0.5) * uw + (walk ? w.u0 : 0);
        const [x, z] = at(w, uc);
        if (NO_AWNING.some(([ax, az, r]) => Math.hypot(ax - x, az - z) < r) || this.awningSigns.some(([ax, az, hw]) => Math.hypot(ax - x, az - z) < hw + uw * 0.5)) continue;
        const v = Math.floor(kH1(f(si * 3.1 + mul(s, 0.53))) * 4);
        const reach = kH1(f(si * 2.3 + s));
        const proj = walk ? 1.6 + 0.8 * reach : 1.05 + 0.4 * reach;
        put(p, T.AWNING, x, 2.98, z, yawOf(w), 0, 0, uw - (walk ? 0.12 : 0.35), 0, proj, 0, 1, 1, 1, v);
        if (walk && level >= 2 && RELIEF)
          for (const q of [0.38, 0.8]) put(p, T.TUBE, x + w.nx * proj * q, 2.98 - 0.36 * q - 0.22, z + w.nz * proj * q, yawOf(w), 0, 0, uw - 0.12, 0, 1.75, 0, 1, 1, 1, 0);
      }
    }

    yield;
    // ---- shop fronts: joinery over the painted glazing, a make for each shop (the shader's shop is
    // nB bays wide): slim black steel, varnished wood with small panes, silver or white aluminium,
    // deep green or dark red paint; one bay of each has the door, some a mat, plants, a light strip.
    if (RELIEF && level >= 2) {
      const pave = (x: number, z: number) => this.game.contact_at(x, z, 0.12)[0] === 0;
      for (const w of W) {
        if (!w.shop || w.len < 1.2) continue;
        const k0 = Math.ceil(w.u0 / lk.mw - 0.03), k1 = Math.floor(w.u1 / lk.mw - 0.03) - 1;
        for (let k = k0; k <= k1 + 1; k++) {
          const shop = Math.floor(k / lk.nB), h = (q: number) => kHc(s, shop, 0, 841 + q);
          const M = FRONTS.find((m) => (h(0) < m.to))!;
          const u = (k + 0.035) * lk.mw;
          if (u - 0.05 < w.u0 || u + 0.05 > w.u1) continue;
          const [x, z] = at(w, u);
          const t = 0.9 + 0.2 * h(1);
          let mask = 1 | FRONT_BIT, own = 0, glow = 0;
          if (k <= k1) {
            const n = k - shop * lk.nB, door = n === (h(2) < 0.5 ? Math.floor(lk.nB / 2) : h(3) < 0.5 ? 0 : lk.nB - 1);
            mask |= 2 | 8 | (door ? 32 : 4);
            if (!door && h(4) < M.panes) mask |= 16;
            if (door) own |= 512 | (h(5) < 0.55 ? 64 : 0);
            if (h(6) < 0.5) {
              mask |= 128;
              glow = h(7) < 0.62 ? 1 : 2;
            }
            if (!door && h(8) < M.plants && pave(...at(w, u + lk.mw / 2).map((v, i) => v + (i ? w.nz : w.nx) * 0.3) as [number, number])) own |= 256;
          }
          put(p, T.FRONT, x, 0, z, yawOf(w), 0, 0, k <= k1 ? lk.mw : 0.1, 0, glow, mask, M.c[0] * t, M.c[1] * t, M.c[2] * t, M.layer - L.PAINT);
          if (own) put(p, T.FRONT, x, 0, z, yawOf(w), 0, 0, lk.mw, 0, 0, own | FRONT_BIT, 0.74, 0.76, 0.7, 0);
          if (own & 512 && terrainOn()) {
            // where the building's level leaves the door over the pavement: granite steps down to it
            const [dx, dz] = at(w, u + lk.mw / 2);
            const drop = padOf(b.pts) - terrainT(dx + w.nx * 0.6, dz + w.nz * 0.6);
            const n = Math.round(drop / STEP_RISE), out = (i: number) => 0.32 + 0.28 * i;
            if (n >= 1 && n <= 5 && pave(dx + w.nx * (out(n - 1) + 0.1), dz + w.nz * (out(n - 1) + 0.1)))
              for (let i = 0; i < n; i++) put(p, T.SLAB, dx, -drop - 0.03, dz, yawOf(w), 0, 0, lk.mw + 0.1 + 0.2 * i, drop + 0.03 - (i * drop) / n - 0.012, out(i), 0, 1.25, 1.24, 1.2, L.GRANITE - L.RENDER);
          }
        }
        yield;
      }
    }

    yield;
    // ---- pilotis: column jackets and the beam over the open bays, clad as the street photographs
    // show them (granite slabs or small white tile)
    const pilBw = 3.6 + 1.4 * kHs(s, 209);
    if (lk.piloti) {
      const jr = kH1(mul(s, 75.1));
      const gran = jr < 0.45;
      const jlo = gran ? L.GRANITE - L.RENDER : L.TILE - L.RENDER;
      // (light grey granite: the layer is a darker, warmer stone)
      const jt = gran ? 1.3 + 0.2 * kH1(mul(s, 75.7)) : 1.05;
      const jc: [number, number, number] = gran ? [jt * 0.86, jt * 0.93, jt * 1.06] : [jt, jt, jt * 0.97];
      for (const w of W) {
        if (w.shop || !open(w, (w.u0 + w.u1) / 2)) continue;
        for (let k = Math.ceil(w.u0 / pilBw); k * pilBw + 0.5 <= w.u1; k++) {
          const [x, z] = at(w, k * pilBw + 0.25);
          put(p, T.SLAB, x, 0, z, yawOf(w), 0, 0, 0.58, 2.45, 0.07, 0, jc[0], jc[1], jc[2], jlo);
        }
        const [x, z] = at(w, (w.u0 + w.u1) / 2);
        put(p, T.SLAB, x, 2.43, z, yawOf(w), 0, 0, w.len, 0.27, 0.05, 0, jc[0], jc[1], jc[2], jlo);
      }
    }

    yield;
    // ---- villa fronts (다세대·빌라, after the alley photographs of 서교·연남·망원·북아현): the
    // shared front door (공동현관) with its keypad, sensor lamp, canopy and mailbox bank on the
    // blank ground storey, or on a piloti villa the address plate on the column by the entrance
    // bay (the door itself is painted at the back of that bay, world.ts); the name plate; a
    // garage roller shutter on some; a rental banner on a balcony front now and then. Everything
    // hangs on the wall (at most 0.4 m out, the step and the canopy 0.95 m): nothing stands
    // in the street.
    const dase = b.zone <= 1 && housing && lk.fH >= 6.5 && lk.fH <= 19.5 && !lk.curtain;
    let doorW: Wall | null = null, doorU = 0;
    /** The ground-floor windows of wall w (none on a surveyed building, or one the shader keeps painted). */
    const ground = !FACADE_ROWS.has(b.id) && b.gf.on > 0 && (lk.fH <= KIT_MAX || b.zone === 5);
    const groundWins = (w: Wall): [number, GroundWin][] => {
      const c = ground ? groundClass(b.gf, w.i, w.shop) : 0;
      if (!c) return [];
      const out: [number, GroundWin][] = [];
      const k1 = Math.floor(w.u1 / lk.colW);
      for (let k = Math.max(0, Math.floor(w.u0 / lk.colW)); k <= k1; k++) {
        const g = groundWin(b, lk, c, k);
        if (g && (k + 0.5 - g.w / 2) * lk.colW >= w.u0 - 1e-6 && (k + 0.5 + g.w / 2) * lk.colW <= w.u1 + 1e-6) out.push([k, g]);
      }
      return out;
    };
    const door = ground ? W.find((w) => w.i === b.gf.wall && !w.shop) ?? null : null;
    const doorAt = (b.gf.bay + 0.5) * lk.colW;
    const keepOut: [Wall, number, number][] = []; // wall runs the riser keeps clear of
    if (dase) {
      if (lk.piloti) {
        const eBay = Math.floor(f(kHs(s, 219) * 3));
        const uc = (eBay + 0.5) * pilBw + 0.25;
        doorW = W.find((w) => !w.shop && w.u0 <= uc - 1.2 && w.u1 >= uc + 1.2 && open(w, uc)) ?? null;
        doorU = uc;
      } else {
        // where the core put it (kta_core::groundfloor), as the shader paints it
        const w = door && glazedDoor(b, lk) ? door : null;
        if (w && open(w, doorAt)) (doorW = w), (doorU = doorAt);
      }
    }
    if (doorW) {
      const w = doorW, yaw = yawOf(w);
      const name = Math.floor(kH1(mul(s, 73.3)) * 8);
      if (lk.piloti) {
        // address plate on the column next to the entrance bay, name plate on the beam over it
        const uc = Math.floor((doorU - 0.25) / pilBw) * pilBw + 0.25;
        if (uc - 0.3 > w.u0 && uc + 0.3 < w.u1 && level >= 2) {
          // (the part's local +x runs towards lower u: the plate sits 1.02 m along it)
          const [x, z] = at(w, uc + 1.02);
          put(p, T.ENTRY, x + w.nx * 0.07, -0.6, z + w.nz * 0.07, yaw, 0, 0, 0, 0, 0, 8, 1, 1, 1, 0);
        }
        const [x, z] = at(w, doorU);
        if (level >= 2) put(p, T.VNAME, x + w.nx * 0.05, 2.45, z + w.nz * 0.05, yaw, 0, 0, 1.9, 0.237, 0, 1 << name, 1, 1, 1, 0);
        keepOut.push([w, doorU - 1.4, doorU + 1.4]);
      } else {
        const [x, z] = at(w, doorU);
        const wins = groundWins(w);
        const taken = (_: Wall, a: number, c: number) => wins.some(([k, g]) => (k + 0.5 + g.w / 2) * lk.colW > a && (k + 0.5 - g.w / 2) * lk.colW < c) || (garageStep(b.gf) !== 0 && doorU + garageStep(b.gf) * lk.colW + 1.6 > a && doorU + garageStep(b.gf) * lk.colW - 1.6 < c);
        // A portal standing out round the door (charcoal metal panels or granite: the door reads
        // set back into the building) on some, two steps up to a door over a half-basement on
        // others, when the wall looks onto the alley.
        const front = RELIEF && faces(w, doorU);
        const pr = kHs(s, 737);
        const portal = front && doorU - 1.25 > w.u0 && doorU + 1.25 < w.u1 && !taken(w, doorU - 1.22, doorU + 1.22) ? (pr < f(0.24) ? 5 : pr < f(0.4) ? 6 : 0) : 0;
        const stepped = front && kHs(s, 739) < f(0.45);
        const lift = stepped ? 0.3 : 0;
        // (local +x runs towards lower u: the mailboxes are on the higher-u side)
        const mail = !portal && doorU + 1.9 < w.u1 && open(w, doorU + 1.4) && !taken(w, doorU + 0.9, doorU + 1.85);
        const plate = !portal && doorU - 1.3 > w.u0;
        const canopy = !portal && kH1(mul(s, 73.9)) < 0.8;
        if (level >= 2) {
          // the lamp over the door (a portal has its downlight instead): round or square, and
          // after dark off (a sensor lamp waiting, or dead), warm or cool white (size z)
          const lamp = portal ? 0 : kH1(mul(s, 78.3)) < 0.62 ? 256 : 512;
          const ls = kH1(mul(s, 78.7));
          const state = ls < 0.2 ? 0 : kH1(mul(s, 79.1)) < 0.6 ? 1 : 2;
          const parts = 1 | (canopy ? 2 : 0) | (mail ? 4 : 0) | (plate ? 8 : 0) | (portal ? 1 << (portal - 1) : 0) | (stepped ? 64 : 128) | lamp;
          put(p, T.ENTRY, x, lift, z, yaw, 0, 0, 0, 0, state, parts, 1, 1, 1, 0);
          // (on the face of a portal's head, else on the wall over the door)
          if (portal) {
            const out = portal === 5 ? 0.625 : 0.725, ph = portal === 5 ? 0.2 : 0.27;
            put(p, T.VNAME, x + w.nx * out, lift + 2.5 + (portal === 5 ? 0.02 : 0.035), z + w.nz * out, yaw, 0, 0, ph * 8, ph, 0, 1 << name, 1, 1, 1, 0);
          } else put(p, T.VNAME, x, lift + (canopy ? 2.86 : 2.62), z, yaw, 0, 0, 2.4, 0.3, 0, 1 << name, 1, 1, 1, 0);
          // what the player walks on and against: the steps, the portal's cheeks
          const sx = w.nx, sz = w.nz, tx = -sz, tz = sx;
          if (stepped) {
            solids.push([x + sx * 0.39, z + sz * 0.39, yaw, 1.0, 0.39, 0.15, 0], [x + sx * 0.22, z + sz * 0.22, yaw, 0.9, 0.22, 0.3, 0]);
          }
          if (portal) for (const d of [-1.08, 1.08]) solids.push([x + tx * d + sx * 0.31, z + tz * d + sz * 0.31, yaw, 0.1, 0.31, lift + 2.5, lift + 2.5]);
        }
        keepOut.push([w, doorU - (portal ? 1.3 : plate ? 1.35 : 1.0), doorU + (portal ? 1.3 : mail ? 2.0 : 1.0)]);
      }
    } else if (door && open(door, doorAt)) {
      // The other entrances. A lobby front: a deep dark canopy over the glazing (a use site has
      // its own). A house, a shop block's back door, a workshop: a stone or plaster frame round the
      // painted steel leaf, a concrete canopy, the address plate, a wall lamp, a gas meter.
      const w = door, yaw = yawOf(w), [x, z] = at(w, doorAt);
      if (isLobby(b.gf)) {
        const big = bigLobby(b, lk), e = lobbyEdge(b, lk) + 0.2;
        const a = Math.max(w.u0 + 0.1, doorAt - e), c = Math.min(w.u1 - 0.1, doorAt + e), top = lobbyTop(b, lk);
        const [cx, cz] = at(w, (a + c) / 2);
        if (b.gf.on === 1 && c - a > 1.8 && faces(w, doorAt)) put(p, T.SLAB, cx, top + 0.02, cz, yaw, 0, 0, c - a, big ? 0.38 : 0.25, big ? (lk.fH > 20 ? 2.8 : 1.9) : 1.15, 0, 0.9, 0.9, 0.9, L.ACM2 - L.RENDER);
        keepOut.push([w, doorAt - e - 0.2, doorAt + e + 0.2]);
      } else if (level >= 2) {
        const stone = kHs(s, 807) >= 0.5;
        const c = stone ? 0.86 : 1.12, lo = stone ? L.BASE - L.RENDER : 0;
        for (const [du, wd, y, h] of [[-0.58, 0.16, 0, 2.24], [0.58, 0.16, 0, 2.24], [0, 1.0, 2.08, 0.16]] as const) {
          const [jx, jz] = at(w, doorAt + du);
          put(p, T.SLAB, jx, y, jz, yaw, 0, 0, wd, h, 0.07, 0, c, c, c * 0.97, lo);
        }
        const free = (a: number, e: number) => a > w.u0 && e < w.u1 && !groundWins(w).some(([k, g]) => (k + 0.5 + g.w / 2) * lk.colW > a && (k + 0.5 - g.w / 2) * lk.colW < e);
        // (local +x runs towards lower u: the plate is on that side)
        const plate = doorAt - 1.3 > w.u0;
        const ls = kHs(s, 821), state = ls < f(0.25) ? 0 : ls < f(0.7) ? 1 : 2;
        const low = lk.fH < 3.4; // (no room for the canopy under the eaves)
        put(p, T.ENTRY, x, low ? -0.12 : 0, z, yaw, 0, 0, 0, 0, state, (low ? 0 : 2) | (plate ? 8 : 0) | (kHs(s, 823) < f(0.7) ? 256 : 512), 1, 1, 1, 0);
        const g = garageStep(b.gf) > 0 ? -1 : 1;
        if (housing && lk.fH < 6.5 && free(doorAt + g * 0.75, doorAt + g * 0.75 + 0.4)) {
          const [mx, mz] = at(w, doorAt + g * 0.95);
          put(p, T.FIT, mx + w.nx * 0.075, 1.35, mz + w.nz * 0.075, yaw, 0, 0, 0, 0, 0, 1, 1, 1, 1, 0);
        }
        keepOut.push([w, doorAt - 1.3, doorAt + 1.3]);
      }
    }
    // the garage shutter beside the entrance
    if (door && garageStep(b.gf)) {
      const u = doorAt + garageStep(b.gf) * lk.colW, sw = garageWidth(s);
      if (open(door, u)) {
        const [sx, sz] = at(door, u);
        const c = kHs(s, 813);
        const tint: [number, number, number] = c < 0.4 ? [0.62, 0.48, 0.38] : c < 0.75 ? [0.86, 0.87, 0.88] : c < 0.9 ? [1.02, 1.02, 1.0] : [0.45, 0.55, 0.5];
        put(p, T.SHUTTER, sx, 0, sz, yawOf(door), 0, 0, sw, garageHeight(s), 0, 0, tint[0], tint[1], tint[2], 0);
        keepOut.push([door, u - sw / 2 - 0.3, u + sw / 2 + 0.3]);
      }
    }
    // rental banner on the top balcony
    if (dase && balc && balc.width > 2.6 && kH1(mul(s, 77.3)) < 0.3) {
      const bwid = Math.min(3.4, balc.width - 0.3);
      const [x, z] = at(balc.w, balc.uc);
      const row = Math.floor(kH1(mul(s, 77.9)) * 4);
      put(p, T.BANNER, x + balc.w.nx * (balc.depth + 0.01), balc.y + 0.1, z + balc.w.nz * (balc.depth + 0.01), yawOf(balc.w), 0, 0, bwid, bwid / 4.2, 0, 1 << row, 1, 1, 1, 0);
    }

    yield;
    // ---- granite base band (화강석 띠) along the foot of the walls that are not shop fronts: the
    // villas' half-basement storey, the shop blocks' side walls, the office blocks; cut round the
    // door, the shutter and the stretches a neighbour hides.
    {
      const office = b.zone === 3 || b.kind === 6;
      const pBase = lowrise || (housing && b.zone <= 1) ? 0.55 : office || b.zone === 2 ? 0.45 : b.zone <= 5 ? 0.3 : 0;
      const pl = plinth(b, lk);
      // (inside the inner ring only: thousands of short runs further out would cost the layer
      // more than they show)
      if (RELIEF && level >= 2 && !lk.piloti && b.kind !== 5 && kHs(s, 741) < f(pBase)) {
        // (where the ground floor has windows, as high as the shader paints it: under their sills)
        const bandH = pl.stone ? pl.h : office ? 1.1 + 0.5 * kHs(s, 743) : 0.8 + 0.6 * kHs(s, 743);
        for (const w of W) for (const [k, g] of groundWins(w)) if (g.sill < bandH + 0.05) keepOut.push([w, (k + 0.5 - g.w / 2) * lk.colW - 0.05, (k + 0.5 + g.w / 2) * lk.colW + 0.05]);
        const tr = kHs(s, 745);
        // light grey, warm grey, a darker grey, near-black polished
        const bt: [number, number, number] = tr < 0.45 ? [1.04, 1.04, 1.03] : tr < 0.7 ? [1.06, 1.0, 0.92] : tr < 0.9 ? [0.78, 0.78, 0.78] : [0.42, 0.42, 0.43];
        for (const w of W) {
          if (w.shop || w.gable || w.len < 1.2) continue;
          // open runs of the wall in steps of about a metre, less the kept-out stretches
          const n = Math.max(1, Math.ceil(w.len / 1.0));
          let r0 = -1;
          const flush = (a: number, c: number) => {
            const ua = w.u0 + ((w.u1 - w.u0) * a) / n, ub = w.u0 + ((w.u1 - w.u0) * c) / n;
            // (to the corner and past it by the band's depth, so two runs close the corner)
            const ea = a === 0 ? 0.035 : 0, eb = c === n ? 0.035 : 0;
            if (ub - ua < 0.4) return;
            const [x, z] = at(w, (ua - ea + ub + eb) / 2);
            put(p, T.SLAB, x, 0, z, yawOf(w), 0, 0, ub - ua + ea + eb, bandH, 0.035, 0, bt[0], bt[1], bt[2], L.BASE - L.RENDER);
          };
          for (let q = 0; q <= n; q++) {
            const u = w.u0 + ((w.u1 - w.u0) * (q + 0.5)) / n;
            const half = ((w.u1 - w.u0) / n) * 0.5;
            const good = q < n && open(w, u) && !keepOut.some(([kw, a, c]) => kw === w && u + half > a && u - half < c);
            if (good && r0 < 0) r0 = q;
            if (!good && r0 >= 0) {
              flush(r0, q);
              r0 = -1;
            }
          }
          yield;
        }
      }
    }

    yield;
    // ---- sign band (간판대) over the shop fronts of the shop blocks: aluminium composite panels
    // from the top of the awnings to under the first floor's sills, where the signs hang; on the
    // tall shop blocks a second band in the spandrel over the first floor's windows.
    if (RELIEF && b.zone >= 1 && b.zone <= 2 && lk.fH >= 5.5 && kHs(s, 751) < f(b.zone === 2 ? 0.62 : 0.4)) {
      const fr = kHs(s, 753);
      const lo = fr < f(0.55) ? L.ACM - L.RENDER : L.ACM2 - L.RENDER;
      const ft = fr < f(0.3) ? 1.12 : fr < f(0.55) ? 0.94 : 1.0;
      const y0 = 3.02, y1 = Math.min(storeyY(lk, 1.26), 4.15);
      // the second band: from the head of the first floor's windows to under the second's sills
      const s0 = storeyY(lk, 1.3 + lk.winH) + 0.12, s1 = storeyY(lk, 2.3) - 0.12;
      const second = b.kind === 2 && lk.fH > storeyY(lk, 2.6) && !lk.curtain && s1 - s0 > 0.5 && kHs(s, 755) < f(0.45);
      for (const w of W) {
        if (!w.shop || w.len < 2) continue;
        const [x, z] = at(w, (w.u0 + w.u1) / 2);
        if (y1 - y0 > 0.5) put(p, T.SLAB, x, y0, z, yawOf(w), 0, 0, w.len, y1 - y0, 0.11, 0, ft, ft, ft, lo);
        if (second) put(p, T.SLAB, x, s0, z, yawOf(w), 0, 0, w.len, s1 - s0, 0.09, 0, ft, ft, ft, lo);
      }
    }

    yield;
    // ---- the roof edge: a coping on the parapet head (flat roofs with a parapet), and on the
    // buildings whose shader paints a cornice band (crown 1) a real stepped cornice over it.
    if (RELIEF && b.h > 5 && b.style === 0 && !b.mass) {
      const cr = kHs(s, 757);
      const metal = lk.crown === 2 || lk.curtain;
      const lo = metal ? L.ACM - L.RENDER : cr < f(0.5) ? 0 : cr < f(0.8) ? L.BASE - L.RENDER : L.ACM - L.RENDER;
      const ct = lo === 0 ? 1.04 : 1.0;
      W.forEach((w, q) => {
        const [x, z] = at(w, (w.u0 + w.u1) / 2);
        // (alternate walls 4 mm apart: the overlapping corners do not fight; the copings inside
        // the inner ring, the cornices out to the far one)
        if (level >= 2) put(p, T.EDGE, x, b.h + 0.9 + (q % 2) * 0.004, z, yawOf(w), 0, 0, w.len + 0.12, 1, 1, 1, ct, ct, ct, lo);
        if (lk.crown === 1) put(p, T.EDGE, x, lk.fH - 0.34 + (q % 2) * 0.004, z, yawOf(w), 0, 0, w.len + 0.42, 1, 1, 2, ct, ct, ct, lo);
      });
    }

    // ---- railing on the parapet
    if (b.h > 5 && b.style !== 2 && lk.fH < 30 && !lk.curtain && !b.mass && kH1(mul(s, 71.3)) < (b.zone <= 1 ? 0.3 : 0.14)) {
      for (const w of W) {
        const nseg = Math.max(1, Math.round(w.len / 2.8));
        const sl = w.len / nseg;
        for (let q = 0; q < nseg; q++) {
          const [x, z] = at(w, w.u0 + ((w.u1 - w.u0) * q) / nseg);
          put(p, T.PRAIL, x, b.h + 0.9 + 0.45, z, along(w), 0, 0, sl, 0.45, 0, q === nseg - 1 ? 1 : 0, 1, 1, 1, 0);
        }
      }
    }
    if (level < 2) return;
    yield;

    // ---- windows: surrounds and sills, security bars, railings, air conditioners
    const surround = lk.brick || kH1(mul(s, 51.7)) < 0.3 ? 2 : 1;
    const sill = surround === 2 || kH1(mul(s, 52.3)) < 0.45 ? 3 : 4;
    // a little rendered hood over every window (창 차양) on some low-rise housing; a deep moulded
    // architrave round the openings on some rendered and tiled fronts (brick has its painted
    // stone lintel and sill instead)
    const hood = lowrise && kHs(s, 761) < f(0.3) ? 32 : 0;
    const arch = !lk.brick && b.kind !== 5 && kHs(s, 763) < f(0.22) ? 16 : 0;
    const fParts = surround | (sill === 3 ? 4 : 8) | (RELIEF ? hood | arch : 0);
    const fTint = surround === 2 ? 0.95 : 0.85 + 0.25 * kH1(mul(s, 53.9));
    const barTint = kH1(mul(s, 54.1));
    const bt: [number, number, number] = barTint < 0.45 ? [1, 1, 0.98] : barTint < 0.75 ? [0.8, 0.82, 0.84] : [0.42, 0.33, 0.26];
    if (!lk.curtain) {
      for (const w of W) {
        yield;
        if (!open(w, (w.u0 + w.u1) / 2) && !open(w, w.u0 + 0.5) && !open(w, w.u1 - 0.5)) continue;
        // apartment gable ends are blank; the corridor face of a corridor block is an open gallery
        if (w.gable || (b.kind === 5 && Math.floor((s % 256) / 64) === 3 && w.nz < -0.3)) continue;
        const yaw = yawOf(w);
        for (const [k, g] of groundWins(w)) {
          if (g.lobby || !open(w, (k + 0.5) * lk.colW)) continue;
          const [x, z] = at(w, (k + 0.5) * lk.colW), gw = g.w * lk.colW;
          put(p, T.FRAME, x, g.sill, z, yaw, 0, 0, gw, g.h, 0, g.sill < 0.5 ? 1 : fParts & ~32, fTint, fTint, fTint, 0);
          if (b.zone <= 2 && b.kind <= 2) put(p, T.BARS, x, g.sill, z, yaw, 0, 0, gw, g.h, 0, 0, bt[0], bt[1], bt[2], 0);
        }
        for (const k of bays(w, lk.home ? 0.1 : lk.winW * 0.5)) {
          const stair = k === 0 && lk.stairOK;
          if (blankBay(s, lk, k)) continue;
          const hw = lk.home && !stair ? homeWin(s, lk, sideWall(w), k) : null;
          if (lk.home && !stair && (!hw || (k + 0.5 - hw.w / 2) * lk.colW < w.u0 - 1e-6 || (k + 0.5 + hw.w / 2) * lk.colW > w.u1 + 1e-6)) continue;
          const uc = (k + 0.5) * lk.colW;
          const [x, z] = at(w, uc);
          if (!open(w, uc)) continue;
          if (stair) {
            // tall narrow window at every half landing
            const sw = 0.26 * lk.colW, sh = 0.62 * lk.floorH;
            for (let j = 2; storeyY(lk, j - 0.2 + 0.62) <= lk.fH - 0.9; j++) {
              const y = storeyY(lk, j - 0.2);
              put(p, T.FRAME, x, y, z, yaw, 0, 0, sw, sh, 0, fParts, fTint, fTint, fTint, 0);
              if (lk.bars && j <= 2) put(p, T.BARS, x, y, z, yaw, 0, 0, sw, sh, 0, 0, bt[0], bt[1], bt[2], 0);
            }
            continue;
          }
          for (let j = b.kind === 5 ? 0 : Math.max(1, lk.podStoreys); j <= jTop; j++) {
            if (covered.has(`${w.i}:${k}:${j}`)) continue;
            const y = hw ? storeyY(lk, j) + hw.sill : storeyY(lk, j + 0.3), wh = hw ? hw.h : lk.winH * lk.floorH, ww = hw ? hw.w * lk.colW : lk.winW * lk.colW;
            // (the strips of a public building run past the storeys: no surround)
            if (lk.form < 2) put(p, T.FRAME, x, y, z, yaw, 0, 0, ww, wh, 0, fParts, fTint, fTint, fTint, 0);
            if (lk.bars && j <= 2) put(p, T.BARS, x, y, z, yaw, 0, 0, ww, wh, 0, 0, bt[0], bt[1], bt[2], 0);
            if (b.kind === 5) put(p, T.RAIL, x, y, z, yaw, 0, 0, ww, 0.42, 0, 0, 1, 1, 1, 0);
          }
        }
        // air conditioners where the shader paints them
        // (homes, and the upper floors of shopping streets)
        const acP = b.zone < 1.5 ? 0.14 : b.zone < 2.5 && lk.fH <= 24 ? 0.2 : 0;
        if (acP > 0) {
          const k0 = Math.ceil(w.u0 / lk.colW), k1 = Math.floor(w.u1 / lk.colW);
          for (let k = Math.max(0, k0 - 1); k <= k1; k++) {
            if (k === 0 && lk.stairOK) continue;
            // (over a shop front the first row would hang on its sign)
            for (let j = w.shop ? 2 : 1; (storeyY(lk, j) + 0.84) <= lk.fH - 0.9; j++) {
              const acS = kHc(s, k, j, 71);
              if (acS >= acP || covered.has(`${w.i}:${k}:${j}`)) continue;
              const uc = (k + 0.5) * lk.colW - (acS - 0.1) * 3.0;
              if (uc - 0.45 < w.u0 || uc + 0.6 > w.u1 || !open(w, uc)) continue;
              const [x, z] = at(w, uc);
              const g = 0.92 + 0.1 * kH1(f(k * 3.7 + j + s));
              put(p, T.AC, x, storeyY(lk, j) + 0.28, z, yaw, 0, 0, 0, 0, 0, 0, g, g, g * 0.98, 0);
            }
          }
        }
      }
    }

    yield;
    // ---- gas riser with a meter on every floor, the electric meter box by its foot
    if (b.zone <= 2 && (housing || (b.kind === 5 && kH1(mul(s, 61.1)) < 0.3)) && lk.fH >= 5.5 && kH1(mul(s, 61.7)) < 0.75) {
      let best: Wall | null = null, bestL = 0;
      for (const w of W) if (!w.shop && w.len > bestL && w.len > 3 && open(w, (w.u0 + w.u1) / 2)) {
        best = w;
        bestL = w.len;
      }
      if (best) {
        const w = best;
        const ks: number[] = [];
        for (let k = Math.ceil((w.u0 + 0.5) / lk.colW); k * lk.colW <= w.u1 - 0.5; k++) if (k > 0 && !covered.has(`${w.i}:${k}:1`) && !covered.has(`${w.i}:${k - 1}:1`) && !keepOut.some(([kw, a, b]) => kw === w && k * lk.colW > a - 0.3 && k * lk.colW < b + 0.3)) ks.push(k);
        const ur = ks.length ? ks[Math.floor(kH1(mul(s, 62.9)) * ks.length)] * lk.colW : w.u0 + 0.35;
        const [px, pz] = at(w, ur);
        const yaw = yawOf(w);
        const ox = px + w.nx * 0.075, oz = pz + w.nz * 0.075;
        const topY = storeyY(lk, jStorey) + 1.6;
        // the alleys' gas risers are mostly painted rust brown, some city-gas yellow
        const brown = kH1(mul(s, 65.3)) < 0.6;
        const gt: [number, number, number, number] = brown ? [0.37, 0.07, 0.045, L.PAINT] : [1, 1, 1, L.GAS];
        put(p, T.PIPE, ox, 0.5, oz, 0, 0, 0, 0.026, topY - 0.5, 0.026, 0, gt[0], gt[1], gt[2], gt[3]);
        put(p, T.FIT, ox, 0, oz, yaw, 0, 0, 0, 0, 0, 2, 1, 1, 1, 0);
        // the branch to each flat: a thinner pipe along the wall under the sills, the same side on
        // every floor, into the wall at its end (the villa fronts of the photographs)
        const bSide = kH1(mul(s, 66.1)) < 0.5 ? 1 : -1;
        const bLen = 0.55 + 0.5 * kH1(mul(s, 66.7));
        const bOk = ur + bSide * (bLen + 0.1) > w.u0 && ur + bSide * (bLen + 0.1) < w.u1 && dase;
        for (let j = lk.piloti ? 1 : 0; j <= jStorey; j++) {
          put(p, T.FIT, ox, storeyY(lk, j) + 1.15, oz, yaw, 0, 0, 0, 0, 0, 1, 1, 1, 1, 0);
          put(p, T.FIT, ox, storeyY(lk, j) + 2.4, oz, yaw, 0, 0, 0, 0, 0, 16, 1, 1, 1, 0);
          if (bOk && j >= 1) put(p, T.PIPE, ox, storeyY(lk, j) + 0.82, oz, along(w) + (bSide < 0 ? Math.PI : 0), 0, -Math.PI / 2, 0.016, bLen, 0.016, 0, gt[0], gt[1], gt[2], gt[3]);
        }
        // electric meter box on the wall beside it
        if (housing && kH1(mul(s, 63.7)) < 0.7) {
          const side = ur + 1.0 + 0.4 <= w.u1 ? 1 : -1;
          const ue = ur + side * 1.0;
          if (ue - 0.4 > w.u0 && ue + 0.4 < w.u1 && !groundWins(w).some(([k, g]) => Math.abs((k + 0.5) * lk.colW - ue) < 0.4 + (g.w * lk.colW) / 2) && !keepOut.some(([kw, a, c]) => kw === w && ue + 0.4 > a && ue - 0.4 < c)) {
            const [ex, ez] = at(w, ue);
            const units = 2 + Math.floor(kH1(mul(s, 64.1)) * 4);
            const gg = 0.85 + 0.15 * kH1(mul(s, 64.9));
            put(p, T.EMETER, ex, 1.25, ez, yaw, 0, 0, 0.32 + units * 0.11, 0.62, 0.2, 0, gg, gg, gg, 0);
          }
        }
      }
    }

    yield;
    // ---- drain pipes at one or two corners
    if (b.style !== 2 && b.h > 4) {
      const nd = 1 + (kH1(mul(s, 81.3)) < 0.45 ? 1 : 0);
      const pvc = kH1(mul(s, 82.1));
      // grey or white PVC, now and then a painted iron or copper-coloured one
      const tint: [number, number, number] = pvc < 0.45 ? [0.95, 0.95, 0.93] : pvc < 0.75 ? [0.72, 0.73, 0.72] : pvc < 0.88 ? [0.55, 0.52, 0.48] : [0.75, 0.3, 0.14];
      for (let q = 0; q < nd; q++) {
        const ci = Math.floor(kH1(f(q * 9.1 + mul(s, 83.7))) * W.length) % W.length;
        const w = W[ci];
        if (!w || w.len < 1.5 || w.shop) continue;
        const atEnd = kH1(f(q * 5.3 + s)) < 0.5;
        const u = atEnd ? w.u1 - 0.16 : w.u0 + 0.16;
        if (!open(w, u)) continue;
        const [x0, z0] = at(w, u);
        const x = x0 + w.nx * 0.1, z = z0 + w.nz * 0.1;
        const yaw = yawOf(w);
        const top = b.h + 0.55;
        put(p, T.PIPE, x, 0.3, z, 0, 0, 0, 0.052, top - 0.5, 0.052, 0, tint[0], tint[1], tint[2], L.PVC);
        put(p, T.FIT, x, 0, z, yaw, 0, 0, 0, 0, 0, 8, tint[0], tint[1], tint[2], 0);
        put(p, T.FIT, x, top - 0.22, z, yaw, 0, 0, 0, 0, 0, 4, tint[0], tint[1], tint[2], 0);
        for (let y = 1.6; y < top - 0.6; y += 2.2) put(p, T.FIT, x, y, z, yaw, 0, 0, 0, 0, 0, 16, 1, 1, 1, 0);
      }
    }
  }

  /** Debug: loaded buildings matching a zone and kind, nearest to (x, z) first. */
  find(x: number, z: number, zone: number, kind: number, n = 10) {
    const out: { id: number; x: number; z: number; h: number; d: number; villa: boolean; piloti: boolean }[] = [];
    for (const list of this.cells.values())
      for (const b of list) {
        if (b.zone !== zone || b.kind !== kind) continue;
        const lk = look(b);
        out.push({ id: b.id, x: +b.cx.toFixed(1), z: +b.cz.toFixed(1), h: b.h, d: Math.round(Math.hypot(b.cx - x, b.cz - z)), villa: lk.fH >= 6.5 && lk.fH <= 19 && kH1(mul(b.seed, 41.3)) < 0.55, piloti: lk.piloti });
      }
    return out.sort((a, b) => a.d - b.d).slice(0, n);
  }

  /** Debug: loaded buildings around (x, z) with what the planner makes of them. */
  near(x: number, z: number, r: number) {
    const out: object[] = [];
    for (const list of this.cells.values())
      for (const b of list) {
        if (Math.hypot(b.cx - x, b.cz - z) > r + b.r) continue;
        const lk = look(b);
        const pl = this.plan(b, 2);
        const counts: Record<number, number> = {};
        for (const [t, a] of pl) counts[t] = a.length / STRIDE;
        // first instance of the relief parts: x, y, z, yaw, parts (to aim a camera at)
        const first = (t: number) => {
          const a = pl.get(t);
          return a ? [a[0], a[1], a[2], a[3], a[9]].map((v) => +v.toFixed(2)) : null;
        };
        // the first sign band (a slab in aluminium composite)
        let fascia: number[] | null = null;
        const sl = pl.get(T.SLAB) ?? [];
        for (let k = 0; k < sl.length && !fascia; k += STRIDE) if (sl[k + 13] === L.ACM - L.RENDER || sl[k + 13] === L.ACM2 - L.RENDER) fascia = [sl[k], sl[k + 1], sl[k + 2], sl[k + 3], sl[k + 6]].map((v) => +v.toFixed(2));
        out.push({ bay: first(T.BAY), entry: first(T.ENTRY), balcony: first(T.BALCONY), fascia, counts, bars: lk.bars, curtain: lk.curtain, piloti: lk.piloti, villa: lk.fH >= 6.5 && lk.fH <= 19 && b.zone <= 1 && b.kind <= 1 && !lk.curtain, id: b.id, c: [+b.cx.toFixed(1), +b.cz.toFixed(1)], r: +b.r.toFixed(1), h: b.h, zone: b.zone, kind: b.kind, seed: b.seed, colW: +lk.colW.toFixed(3), winW: +lk.winW.toFixed(3), winH: +lk.winH.toFixed(3), pts: Array.from(b.pts).map((v) => +v.toFixed(2)) });
      }
    return out;
  }

  /**
   * The entrance steps and portal cheeks within `r` of (x, z) of the buildings planned in full,
   * with each one's pad (play/climb.ts surfaces: a step is stood on, a cheek keeps the player out).
   */
  solids(x: number, z: number, r: number): { s: Solid; pad: number; yard: boolean }[] {
    const out: { s: Solid; pad: number; yard: boolean }[] = [];
    for (const e of this.entries.values()) {
      if (e.level < 2 || !e.solids.length || Math.hypot(e.b.cx - x, e.b.cz - z) > r + e.b.r + 3) continue;
      const yard = padOverride.has(padKeyOf(e.b.pts));
      for (const s of e.solids) out.push({ s, pad: e.pad, yard });
    }
    return out;
  }

  /**
   * Let the player walk on the entrance steps and keep him out of the portals (play/climb.ts
   * providers are asked every frame: the surfaces are made again only when the plans changed or
   * he moved 4 m).
   */
  attach(climb: Climb) {
    let at = [Infinity, Infinity], seen = -1;
    let surfs: Surface[] = [];
    climb.providers.push((x, z) => {
      if (seen !== this.planned || Math.hypot(x - at[0], z - at[1]) > 4) {
        seen = this.planned;
        at = [x, z];
        surfs = this.solids(x, z, 24).map(({ s, pad, yard }) => {
          // (on the land as the door is: see plan)
          const pd = terrainOn() ? (yard ? pad : terrainT(s[0], s[1])) : 0;
          return boxSurface('prop', s[0], s[1], s[2], s[3], s[4], s[5], s[6] > 0 ? { solid: s[6], pad: pd, tag: -7 } : { pad: pd, tag: -7 });
        });
      }
      return surfs;
    });
  }

  /** Buildings with a plan, and how many have all their parts. */
  stats() {
    let near = 0;
    for (const e of this.entries.values()) if (e.level === 2) near++;
    return { buildings: this.entries.size, near, cells: this.cells.size, planned: this.planned, planMaxMs: +this.planMax.toFixed(2), assembleMaxMs: +this.assembleMax.toFixed(2), frameMaxMs: +this.frameMax.toFixed(2) };
  }
}
