// Façade kit planner: real window surrounds and sills, security bars, air-conditioner units,
// villa balconies, apartment railings, gas risers with their meters, electric meter boxes, drain
// pipes, parapet railings, shop awnings and the columns of villas on pilotis, for the buildings
// around the camera.
//
// Everything is placed from the same numbers the façade shader paints with (world.ts FACADE):
// the building seed with its zone in the top three bits and its facade type (kta_core::facade)
// in bits 8-12, or its surveyed row (render/facadetable.ts), the kind, the height rounded to 0.5 m,
// the bay width colW and storey height floorH, the window size, the shader's own hashes (kH1,
// kH2, mirrored here in float32), and the facade coordinate u that runs on round each building's
// walls. So a surround frames a painted window exactly, and the shader fades out its painted
// sills, bars and air conditioners where these parts stand (KIT_RING in world.ts).
//
// Buildings come per streaming cell (kta_core::stream::CELL) from the core; the plans are made a
// few buildings per frame inside a time budget and dropped as the camera moves on.

import type { Game } from '../../wasm/kta_wasm.js';
import { L } from './tex';
import { T } from './parts';
import { STRIDE, type KitLayer } from './layer';
import { FACADE_ROWS } from '../facadetable';
import { padKeyOf, padOverride, terrainT } from '../terrain';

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

export interface Bld {
  id: number;
  n: number;
  h: number;
  seed: number;
  zone: number;
  kind: number;
  style: number;
  pts: Float32Array;
  shop: Uint8Array;
  cx: number;
  cz: number;
  r: number;
}

/** What the façade shader does with one building (the parts of world.ts FACADE that place things). */
export interface Look {
  floorH: number;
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
  /**
   * A yes/no of the shader (glass curtain wall, pilotis, stair bay) sits so close to its
   * threshold that a GPU rounding the hash differently could decide the other way: such a
   * building gets no window parts (they could frame windows the wall does not show).
   */
  unsure: boolean;
  /** Storeys of the lobby podium (no windows of the floors above on them). */
  podStoreys: number;
  /** Crown kind (3: a solid band in place of the top storey's windows). */
  crown: number;
}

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
  let floorH = 3.3;
  let colW = f(2.2 + f(kH1(mul(s, 2.1)) * f(1.8)));
  if (fen === 2) colW = f(1.25 + f(kH1(mul(s, 2.1)) * f(0.75)));
  else if (fen === 1) colW = f(1.3 + f(kH1(mul(s, 2.1)) * f(0.6)));
  if (z > 6.5) {
    floorH = 4.0;
    colW = f(2.8 + kH1(mul(s, 2.1)) * 1.4);
  } else if (z > 5.5) {
    floorH = 3.6;
    colW = f(3.0 + kH1(mul(s, 2.1)) * 0.5);
  } else if ((z === 3 || k === 6) && fH > 24) {
    floorH = f(3.6 + f(0.6 * kH1(mul(s, 2.9))));
  }
  // apartment blocks: 2.8 m storeys, bays by era (kta_core::complex; the shader's fEra)
  const era = Math.floor((s % 256) / 64);
  if (k === 5) {
    floorH = 2.8;
    const r = kH1(mul(s, 2.1));
    colW = era === 0 ? f(3.3 + f(0.5 * r)) : era === 1 ? f(2.9 + f(0.5 * r)) : era === 2 ? f(2.6 + f(0.4 * r)) : 3.0;
  }
  if (row?.bay) colW = deq(row.bay, 10, 25.5);
  if (row?.storey) floorH = deq(row.storey, 20, 12.75);
  const brick = fen !== 3 && (mat === 1 || mat === 2);
  // Only punched windows get surrounds and sills (ribbon, fins and curtain walls have none).
  const curtain = fen !== 0;
  const near = (h: number, t: number) => Math.abs(h - t) < 0.012;
  const pA = z < 1.5 && k === 1 && fH > 9 && fH < 21;
  const h193 = kH1(mul(s, 19.3));
  const piloti = pA && h193 < 0.42;
  let winW = 0.4 + kH1(mul(s, 4.3)) * 0.32;
  let winH = 0.42 + kH1(mul(s, 5.9)) * 0.2;
  if (z < 1.5) {
    winW = 0.36 + kH1(mul(s, 4.3)) * 0.26;
    winH = 0.4 + kH1(mul(s, 5.9)) * 0.16;
  } else if (z > 1.5 && z < 3.5) {
    winW = Math.min(0.92, winW + 0.26);
    winH += 0.08;
  } else if (z > 3.5 && z < 4.5) {
    winW *= 0.8;
    winH *= 0.85;
  } else if (z > 5.5 && z < 6.5) {
    winW = 0.86;
    winH = 0.5;
  } else if (z > 6.5) {
    winW = brick ? 0.6 + kH1(mul(s, 4.3)) * 0.2 : 0.97;
    winH = 0.44 + kH1(mul(s, 5.9)) * 0.1;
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
    winH = 0.5 + 0.14 * kH1(mul(s, 5.9));
  } else if (fen === 2) {
    winW = 0.56 + 0.16 * kH1(mul(s, 4.3));
    winH = 0.66;
  } else if (mat === 7 && z > 1.5 && k !== 5) {
    winW = 0.42 + 0.22 * kH1(mul(s, 4.3)) + (fH > 30 ? 0.12 : 0);
    winH = 0.48 + 0.14 * kH1(mul(s, 5.9)) + (fH > 30 ? 0.06 : 0);
  }
  if (row?.winW) winW = deq(row.winW, 255, 1);
  if (row?.winH) winH = deq(row.winH, 255, 1);
  const sA = z <= 2.5 && fH <= 24 && k <= 4.5 && fen === 0 && !row;
  const h217 = kH1(mul(s, 21.7));
  const stairOK = sA && h217 <= 0.7;
  // podium storeys (no windows of the storeys above on them) and the crown band
  const podAuto = (z === 3 || k === 6 || fen >= 2) && (fH > 20 || fen === 3) && k !== 5 && z < 5.5;
  const podK = row ? row.podium : podAuto ? 1 : 0;
  const podStoreys = podK > 0 ? (row?.podiumStoreys ? Math.min(4, row.podiumStoreys) : fH > 60 && kH1(mul(s, 35.3)) < 0.5 ? 2 : 1) : 0;
  const crA = !row && fH > 14 && k !== 5 && z > 0.5 && z < 5.5;
  const h331 = kH1(mul(s, 33.1));
  const crown = row ? row.crown : crA ? Math.floor(h331 * (fen === 3 ? 4 : 3.4)) : 0;
  const unsure = (pA && near(h193, 0.42)) || (sA && near(h217, 0.7)) || (crA && fen !== 3 && near(h331, 3 / 3.4)) || (podAuto && fH > 60 && near(kH1(mul(s, 35.3)), 0.5));
  const bars = (k === 1 || k === 0) && z < 1.5 && kH1(mul(s, 3.3)) < 0.6;
  const mw = 1.6 + kH1(mul(s, 7.7)) * 1.4;
  const nB = 3 + Math.floor(kH1(mul(s, 17.9)) * 3);
  return { floorH, colW, fH, winW, winH, brick, curtain, piloti, stairOK, bars, mw, nB, unsure, podStoreys, crown };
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

/** Instance records of one building, per part type. */
type Plan = Map<number, number[]>;

function put(p: Plan, t: number, x: number, y: number, z: number, yaw: number, pitch: number, roll: number, sx: number, sy: number, sz: number, parts: number, r: number, g: number, b: number, lo: number) {
  let a = p.get(t);
  if (!a) p.set(t, (a = []));
  a.push(x, y, z, yaw, pitch, roll, sx, sy, sz, parts, r, g, b, lo);
}

const GRID = 32;
interface Entry {
  b: Bld;
  /** 0 none, 1 big parts (balconies, awnings, columns, parapet rails), 2 everything. */
  level: number;
  plan: Plan | null;
}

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

  constructor(private game: Game, private layer: KitLayer, private ring: number, private far: number) {
    this.cellSize = game.ground_cell_size();
  }

  private loadCell(cx: number, cz: number) {
    const key = `${cx},${cz}`;
    if (this.cells.has(key)) return;
    const d = this.game.facade_cell(cx, cz);
    const list: Bld[] = [];
    let o = 0;
    while (o < d.length) {
      const id = d[o], n = d[o + 1];
      const b: Bld = { id, n, h: d[o + 2], seed: d[o + 3], zone: Math.floor(d[o + 3] / 8192), kind: d[o + 4], style: d[o + 5], pts: new Float32Array(n * 2), shop: new Uint8Array(n), cx: 0, cz: 0, r: 0 };
      o += 7;
      let sx = 0, sz = 0;
      for (let i = 0; i < n; i++) {
        b.pts[i * 2] = d[o];
        b.pts[i * 2 + 1] = d[o + 1];
        b.shop[i] = d[o + 2];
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
    for (const [, b, lv] of want) {
      if (lv === 0) {
        this.entries.delete(b.id);
        this.dirty = true;
        continue;
      }
      if (performance.now() - t0 > ms) break;
      this.entries.set(b.id, { b, level: lv, plan: this.plan(b, lv) });
      this.planned++;
      this.dirty = true;
    }
    this.assembleT -= dt;
    if (this.dirty && this.assembleT <= 0) {
      this.assemble();
      this.assembleT = 0.2;
    }
  }
  /** Plan every building again (the surveyed facades came in). */
  replan() {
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
    this.assemble();
  }

  private assemble() {
    const per = new Map<number, number>();
    for (const e of this.entries.values()) for (const [t, a] of e.plan!) per.set(t, (per.get(t) ?? 0) + a.length);
    for (const t of [T.FRAME, T.BARS, T.AC, T.BALCONY, T.RAIL, T.PIPE, T.FIT, T.EMETER, T.PRAIL, T.AWNING, T.SLAB]) {
      const n = per.get(t) ?? 0;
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
    this.dirty = false;
  }

  /** The parts of one building: big ones (level 1), or all of them (level 2). */
  private plan(b: Bld, level: number): Plan {
    const p = this.planRaw(b, level);
    // A house up on a hillside platform (render/hillside.ts) is drawn lifted by its pad, not by
    // the land under each part: the parts go up by the difference.
    if (padOverride.size) {
      const pad = padOverride.get(padKeyOf(b.pts));
      if (pad !== undefined)
        for (const a of p.values()) for (let k = 0; k + 2 < a.length; k += STRIDE) a[k + 1] += pad - terrainT(a[k], a[k + 2]);
    }
    return p;
  }

  private planRaw(b: Bld, level: number): Plan {
    const p: Plan = new Map();
    const lk = look(b);
    const W = walls(b);
    const s = b.seed;
    const housing = b.kind === 0 || b.kind === 1;
    const villa = b.zone <= 1 && housing && lk.fH >= 6.5 && lk.fH <= 19 && !lk.curtain && kH1(mul(s, 41.3)) < 0.55;
    const yawOf = (w: Wall) => Math.atan2(w.nx, w.nz);
    const along = (w: Wall) => Math.atan2(-(w.bz - w.az) / w.len, (w.bx - w.ax) / w.len);
    // floors with whole windows: window top under fH - 0.9
    const topFloor = (wh: number) => {
      let j = 0;
      while ((j + 1 + 0.3 + wh) * lk.floorH <= lk.fH - 0.9) j++;
      return j;
    };
    let jTop = topFloor(lk.winH);
    // a solid crown band takes the top storey's windows
    while (lk.crown === 3 && jTop > 0 && (jTop + 0.3 + lk.winH) * lk.floorH > lk.fH - lk.floorH * 0.8) jTop--;
    // storeys fully under the roof (balconies, meters)
    const jStorey = Math.max(0, Math.floor(lk.fH / lk.floorH + 1e-3) - 1);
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
    const tone = 0.9 + 0.15 * kH1(mul(s, 13.9));

    // ---- balconies (villas): a run of 1-3 bays on the longest open wall
    const covered = new Set<string>();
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
        for (let j = j0; j <= jStorey; j++) {
          const top = j === jStorey;
          put(p, T.BALCONY, x, j * lk.floorH, z, yawOf(best), 0, 0, nb * lk.colW - 0.12, lk.floorH, depth, (closed ? 1 : 2) | (top ? 4 : 0), tint, tint * 0.98, tint * 0.95, 0);
          for (let k = k0; k < k0 + nb; k++) covered.add(`${best.i}:${k}:${j}`);
        }
      }
    }

    // ---- shop awnings
    for (const w of W) {
      if (!w.shop) continue;
      const uw = lk.mw * lk.nB;
      const i0 = Math.ceil((w.u0 + 0.1) / uw), i1 = Math.floor((w.u1 - 0.1) / uw) - 1;
      for (let si = i0; si <= i1; si++) {
        if (kH1(f(si * 1.7 + mul(s, 0.37))) > 0.45) continue;
        const uc = (si + 0.5) * uw;
        const [x, z] = at(w, uc);
        if (this.awningSigns.some(([ax, az, hw]) => Math.hypot(ax - x, az - z) < hw + uw * 0.5)) continue;
        const v = Math.floor(kH1(f(si * 3.1 + mul(s, 0.53))) * 4);
        const proj = 1.05 + 0.4 * kH1(f(si * 2.3 + s));
        put(p, T.AWNING, x, 2.98, z, yawOf(w), 0, 0, uw - 0.35, 0, proj, 0, 1, 1, 1, v);
      }
    }

    // ---- pilotis: column jackets and the beam over the open bays
    if (lk.piloti) {
      const bw = 3.6 + 1.4 * kH1(mul(s, 20.9));
      for (const w of W) {
        if (w.shop || !open(w, (w.u0 + w.u1) / 2)) continue;
        for (let k = Math.ceil(w.u0 / bw); k * bw + 0.5 <= w.u1; k++) {
          const [x, z] = at(w, k * bw + 0.25);
          put(p, T.SLAB, x, 0, z, yawOf(w), 0, 0, 0.58, 2.45, 0.07, 0, tone, tone, tone * 0.97, 0);
        }
        const [x, z] = at(w, (w.u0 + w.u1) / 2);
        put(p, T.SLAB, x, 2.43, z, yawOf(w), 0, 0, w.len, 0.27, 0.05, 0, tone, tone, tone * 0.97, 0);
      }
    }

    // ---- railing on the parapet
    if (b.h > 5 && b.style !== 2 && lk.fH < 30 && !lk.curtain && kH1(mul(s, 71.3)) < (b.zone <= 1 ? 0.3 : 0.14)) {
      for (const w of W) {
        const nseg = Math.max(1, Math.round(w.len / 2.8));
        const sl = w.len / nseg;
        for (let q = 0; q < nseg; q++) {
          const [x, z] = at(w, w.u0 + ((w.u1 - w.u0) * q) / nseg);
          put(p, T.PRAIL, x, b.h + 0.9 + 0.45, z, along(w), 0, 0, sl, 0.45, 0, q === nseg - 1 ? 1 : 0, 1, 1, 1, 0);
        }
      }
    }
    if (level < 2) return p;

    // ---- windows: surrounds and sills, security bars, railings, air conditioners
    const surround = lk.brick || kH1(mul(s, 51.7)) < 0.3 ? 2 : 1;
    const sill = surround === 2 || kH1(mul(s, 52.3)) < 0.45 ? 3 : 4;
    const fTint = surround === 2 ? 0.95 : 0.85 + 0.25 * kH1(mul(s, 53.9));
    const barTint = kH1(mul(s, 54.1));
    const bt: [number, number, number] = barTint < 0.45 ? [1, 1, 0.98] : barTint < 0.75 ? [0.8, 0.82, 0.84] : [0.42, 0.33, 0.26];
    if (!lk.curtain && !lk.unsure) {
      for (const w of W) {
        if (!open(w, (w.u0 + w.u1) / 2) && !open(w, w.u0 + 0.5) && !open(w, w.u1 - 0.5)) continue;
        // apartment gable ends are blank; the corridor face of a corridor block is an open gallery
        if (w.gable || (b.kind === 5 && Math.floor((s % 256) / 64) === 3 && w.nz < -0.3)) continue;
        const yaw = yawOf(w);
        const ww = lk.winW * lk.colW;
        for (const k of bays(w, lk.winW * 0.5)) {
          const stair = k === 0 && lk.stairOK;
          const uc = (k + 0.5) * lk.colW;
          const [x, z] = at(w, uc);
          if (!open(w, uc)) continue;
          if (stair) {
            // tall narrow window at every half landing
            const sw = 0.26 * lk.colW, sh = 0.62 * lk.floorH;
            for (let j = 2; (j - 0.2 + 0.62) * lk.floorH <= lk.fH - 0.9; j++) {
              const y = (j - 0.2) * lk.floorH;
              put(p, T.FRAME, x, y, z, yaw, 0, 0, sw, sh, 0, surround | (sill === 3 ? 4 : 8), fTint, fTint, fTint, 0);
              if (lk.bars && j <= 2) put(p, T.BARS, x, y, z, yaw, 0, 0, sw, sh, 0, 0, bt[0], bt[1], bt[2], 0);
            }
            continue;
          }
          for (let j = b.kind === 5 ? 0 : Math.max(1, lk.podStoreys); j <= jTop; j++) {
            if (covered.has(`${w.i}:${k}:${j}`)) continue;
            const y = (j + 0.3) * lk.floorH, wh = lk.winH * lk.floorH;
            put(p, T.FRAME, x, y, z, yaw, 0, 0, ww, wh, 0, surround | (sill === 3 ? 4 : 8), fTint, fTint, fTint, 0);
            if (lk.bars && j <= 2) put(p, T.BARS, x, y, z, yaw, 0, 0, ww, wh, 0, 0, bt[0], bt[1], bt[2], 0);
            if (b.kind === 5) put(p, T.RAIL, x, y, z, yaw, 0, 0, ww, 0.42, 0, 0, 1, 1, 1, 0);
          }
        }
        // air conditioners where the shader paints them
        if (b.zone < 1.5) {
          const k0 = Math.ceil(w.u0 / lk.colW), k1 = Math.floor(w.u1 / lk.colW);
          for (let k = Math.max(0, k0 - 1); k <= k1; k++) {
            if (k === 0 && lk.stairOK) continue;
            for (let j = 1; (j * lk.floorH + 0.84) <= lk.fH - 0.9; j++) {
              const acS = kH2(f(k + mul(s, 0.71)), f(j + mul(s, 0.71)));
              if (acS >= 0.14 || covered.has(`${w.i}:${k}:${j}`)) continue;
              const uc = (k + 0.5) * lk.colW - (acS - 0.1) * 3.0;
              if (uc - 0.45 < w.u0 || uc + 0.6 > w.u1 || !open(w, uc)) continue;
              const [x, z] = at(w, uc);
              const g = 0.92 + 0.1 * kH1(f(k * 3.7 + j + s));
              put(p, T.AC, x, j * lk.floorH + 0.28, z, yaw, 0, 0, 0, 0, 0, 0, g, g, g * 0.98, 0);
            }
          }
        }
      }
    }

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
        for (let k = Math.ceil((w.u0 + 0.5) / lk.colW); k * lk.colW <= w.u1 - 0.5; k++) if (k > 0 && !covered.has(`${w.i}:${k}:1`) && !covered.has(`${w.i}:${k - 1}:1`)) ks.push(k);
        const ur = ks.length ? ks[Math.floor(kH1(mul(s, 62.9)) * ks.length)] * lk.colW : w.u0 + 0.35;
        const [px, pz] = at(w, ur);
        const yaw = yawOf(w);
        const ox = px + w.nx * 0.075, oz = pz + w.nz * 0.075;
        const topY = jStorey * lk.floorH + 1.6;
        // the alleys' gas risers are mostly painted rust brown, some city-gas yellow
        if (kH1(mul(s, 65.3)) < 0.6) put(p, T.PIPE, ox, 0.5, oz, 0, 0, 0, 0.026, topY - 0.5, 0.026, 0, 0.37, 0.07, 0.045, L.PAINT);
        else put(p, T.PIPE, ox, 0.5, oz, 0, 0, 0, 0.026, topY - 0.5, 0.026, 0, 1, 1, 1, L.GAS);
        put(p, T.FIT, ox, 0, oz, yaw, 0, 0, 0, 0, 0, 2, 1, 1, 1, 0);
        for (let j = lk.piloti ? 1 : 0; j <= jStorey; j++) {
          put(p, T.FIT, ox, j * lk.floorH + 1.15, oz, yaw, 0, 0, 0, 0, 0, 1, 1, 1, 1, 0);
          put(p, T.FIT, ox, j * lk.floorH + 2.4, oz, yaw, 0, 0, 0, 0, 0, 16, 1, 1, 1, 0);
        }
        // electric meter box on the wall beside it
        if (housing && kH1(mul(s, 63.7)) < 0.7) {
          const side = ur + 1.0 + 0.4 <= w.u1 ? 1 : -1;
          const ue = ur + side * 1.0;
          if (ue - 0.4 > w.u0 && ue + 0.4 < w.u1) {
            const [ex, ez] = at(w, ue);
            const units = 2 + Math.floor(kH1(mul(s, 64.1)) * 4);
            const gg = 0.85 + 0.15 * kH1(mul(s, 64.9));
            put(p, T.EMETER, ex, 1.25, ez, yaw, 0, 0, 0.32 + units * 0.11, 0.62, 0.2, 0, gg, gg, gg, 0);
          }
        }
      }
    }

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
    return p;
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
        out.push({ counts, bars: lk.bars, curtain: lk.curtain, id: b.id, c: [+b.cx.toFixed(1), +b.cz.toFixed(1)], r: +b.r.toFixed(1), h: b.h, zone: b.zone, kind: b.kind, seed: b.seed, colW: +lk.colW.toFixed(3), winW: +lk.winW.toFixed(3), winH: +lk.winH.toFixed(3), pts: Array.from(b.pts).map((v) => +v.toFixed(2)) });
      }
    return out;
  }

  /** Buildings with a plan, and how many have all their parts. */
  stats() {
    let near = 0;
    for (const e of this.entries.values()) if (e.level === 2) near++;
    return { buildings: this.entries.size, near, cells: this.cells.size, planned: this.planned };
  }
}
