// Villas on pilotis (필로티) near the player as real car parks one walks and drives into
// (docs/implementation-plan.md 2026-12-19 (83)).
//
// The façade shader paints every piloti villa's ground storey as a car park seen through the
// open bays (world.ts FACADE, ray-cast per wall: each wall its own room, so at a corner the two
// walls showed two different rooms, and its cars were two boxes each). Here, for the villas
// within about 100 m of the player, the car park is built for real from the same numbers the
// shader and the façade kit use (kit/facade.ts look(), the integer hashes kHs / kHc with the
// shader's salts): the bay width (209), the entrance bay (219), which bays hold a car (211) and
// where in its bay (212). One room under the whole footprint: a floor (concrete blocks or
// green-grey epoxy) with white bay lines and rubber wheel stops, the painted soffit with an LED
// panel over each bay, square columns where the kit hangs its jackets (and at the corners), a
// beam along each open side, plain inner walls where a neighbour stands close, and the stair
// hall: a box with the glass door, keypad, mailboxes, meter cabinet and extinguisher at the
// back of the entrance bay. The cars are the game's own cars (render/cars.ts through the car
// layer's parked list, colour by paintFor): taken with F like any parked car.
//
// The façade shader leaves the open bays of these buildings undrawn (render/pilotimask.ts).
// In the core the open walls get doorways (WallGaps, `set_wall_gaps`: walking and driving pass,
// rays above the 2.45 m head do not) and the columns, the stair hall and the parked cars become
// solid boxes (`add_obstacles`, once per building per session). The camera is held under the
// soffit (cameraCeil).
//
// Built a step at a time inside a 1.5 ms budget per frame; the meshes are merged per material
// (seven draws for all of them) and rebuilt when the set changes. Everything bends with the land
// as the building does: the walls, columns and soffit on the building's pad (ktaPad), the floor
// with the ground (render/terrain.ts). Where the ground falls below the pad (DROP_MAX at most)
// the walls, the columns and the stair hall reach down to it, with steps up to the hall's door,
// and the foundation wall (render/plinths.ts) is left undrawn round the car park but under its
// shop fronts. Lots that fall further, or rise more than RISE_MAX over the pad, are left to the
// shader.
import * as THREE from 'three';
import type { Game } from '../wasm/kta_wasm.js';
import { look, walls, kHs, kHc, kH1, type Bld, type Wall } from './kit/facade';
import { padOf, terrainOn, terrainT, splitLong, PAD_ON } from './terrain';
import { setPilotiMask } from './pilotimask';
import { level } from '../play/level';
import { pilotiMaterials, setPilotiNight, PIL_TILE, PIL_ATLAS, PIL_LIT, atlasUV, type PilMatKey } from './pilotitex';
import { CAR_HALF, type CarInst } from './traffic';
import { CAR_TYPES, paintFor } from './cars';
import { markSurface } from './viewcull';
import { Q } from '../settings';
import { BLD_HEAD, storeysAt } from './storey';
import { groundPlanAt } from './groundfloor';

const f = Math.fround;
const mul = (s: number, k: number) => f(f(s) * f(k));

/** Storey under the first floor slab (m): the shader's PH. */
export const PIL_H = 2.45;
const BEAM = 0.25;
const COL = 0.45;
/** Built within this distance of the player (to the footprint), dropped past DROP: past it the
 * shader's painted car park is a few pixels and its corners do not show. */
const NEAR = Q.id === 'ultra' ? 125 : Q.id === 'high' ? 100 : 80;
const DROP = NEAR + 30;
const GRID = 32;
/** How far the ground under a car park may fall below the building's pad, and rise over it (m). */
const DROP_MAX = 0.5, RISE_MAX = 0.6;
/** The car types a villa's residents park, with weights (sedan, compact, SUV, large, small SUV,
 * van, boxy). */
const PARK_TYPES: [number, number][] = [[0, 30], [1, 16], [2, 18], [6, 8], [7, 16], [8, 5], [9, 7]];
/** Height of the car types over the ground (m), for the headroom under a beam near the ground. */
const CAR_H: Record<number, number> = { 0: 1.46, 1: 1.52, 2: 1.72, 6: 1.47, 7: 1.6, 8: 1.8, 9: 1.7 };

interface ParkedLayer {
  readonly parkedCars: readonly CarInst[];
  addParked(c: CarInst): void;
  takeParked(c: CarInst): void;
}

export interface PilotiDeps {
  game: Game;
  scene: THREE.Scene;
  cars: ParkedLayer;
  /** The doorways of this layer (play/gaps.ts). */
  gaps: (g: number[]) => void;
  /** Taken by another layer's room (a shop one walks into, a tower's lobby: play/walkin.ts,
   * play/towers.ts): no car park there. */
  taken?: (x: number, z: number, r: number) => boolean;
}

type V3 = [number, number, number];
type Buf = { p: number[]; n: number[]; uv: number[]; pad: number[] };
/** The meshes: material and whether the vertices ride on the building's pad (or bend with the land). */
const MESHES: [string, PilMatKey, boolean][] = [
  ['floorB', 'floorB', false],
  ['floorE', 'floorE', false],
  ['atlasF', 'atlas', false],
  ['soffit', 'soffit', true],
  ['wall', 'wall', true],
  ['col', 'col', true],
  ['atlas', 'atlas', true],
  ['lit', 'lit', true],
];

/** A building's car park: its geometry per mesh, cars, solids and doorways. */
interface Site {
  b: Bld;
  pad: number;
  bufs: Map<string, Buf>;
  cars: { c: CarInst; key: string; x: number; z: number }[];
  obs: number[];
  gaps: number[];
  /** Empty bays one can drive or walk into: outside point, inside point, heading in (debug). */
  bays: { out: [number, number]; in: [number, number]; yaw: number; w: number }[];
  door: [number, number] | null;
  tris: number;
}

function inPoly(x: number, z: number, p: ArrayLike<number>, n: number) {
  let c = false;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const xi = p[i * 2], zi = p[i * 2 + 1], xj = p[j * 2], zj = p[j * 2 + 1];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
  }
  return c;
}
function area(p: ArrayLike<number>, n: number) {
  let a = 0;
  for (let i = 0, j = n - 1; i < n; j = i++) a += p[j * 2] * p[i * 2 + 1] - p[i * 2] * p[j * 2 + 1];
  return Math.abs(a) / 2;
}
/** Distance from (x, z) along (dx, dz) to the footprint's outline (the first edge ahead). */
function rayOut(x: number, z: number, dx: number, dz: number, p: ArrayLike<number>, n: number) {
  let best = Infinity;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const ax = p[j * 2], az = p[j * 2 + 1], ex = p[i * 2] - ax, ez = p[i * 2 + 1] - az;
    const den = dx * ez - dz * ex;
    if (Math.abs(den) < 1e-9) continue;
    const wx = ax - x, wz = az - z;
    const t = (wx * ez - wz * ex) / den, u = (wx * dz - wz * dx) / den;
    if (t > 1e-3 && u >= 0 && u <= 1) best = Math.min(best, t);
  }
  return best;
}
/** Oriented rectangles (centre, unit axis a, half sizes) overlap? */
type Rect = { x: number; z: number; ax: number; az: number; hu: number; hv: number };
function overlap(A: Rect, B: Rect) {
  const axes = [[A.ax, A.az], [-A.az, A.ax], [B.ax, B.az], [-B.az, B.ax]];
  const dx = B.x - A.x, dz = B.z - A.z;
  for (const [ux, uz] of axes) {
    const ra = A.hu * Math.abs(A.ax * ux + A.az * uz) + A.hv * Math.abs(-A.az * ux + A.ax * uz);
    const rb = B.hu * Math.abs(B.ax * ux + B.az * uz) + B.hv * Math.abs(-B.az * ux + B.ax * uz);
    if (Math.abs(dx * ux + dz * uz) > ra + rb) return false;
  }
  return true;
}
function corners(r: Rect): [number, number][] {
  const out: [number, number][] = [];
  for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, -1], [0, 1], [-1, 0], [1, 0]])
    out.push([r.x + r.ax * r.hu * i - r.az * r.hv * j, r.z + r.az * r.hu * i + r.ax * r.hv * j]);
  return out;
}

/** Geometry of one site, per mesh. */
class GB {
  bufs = new Map<string, Buf>();
  constructor(private pad: number) {}
  private buf(k: string) {
    let b = this.bufs.get(k);
    if (!b) this.bufs.set(k, (b = { p: [], n: [], uv: [], pad: [] }));
    return b;
  }
  /** A quad seen from its front: bottom left, bottom right, top right, top left, uv u0 v0 u1 v1. */
  quad(k: string, bl: V3, br: V3, tr: V3, tl: V3, uv: [number, number, number, number], padded: boolean) {
    const b = this.buf(k);
    const ex = br[0] - bl[0], ey = br[1] - bl[1], ez = br[2] - bl[2];
    const fx = tl[0] - bl[0], fy = tl[1] - bl[1], fz = tl[2] - bl[2];
    let nx = ey * fz - ez * fy, ny = ez * fx - ex * fz, nz = ex * fy - ey * fx;
    const l = Math.hypot(nx, ny, nz) || 1;
    nx /= l;
    ny /= l;
    nz /= l;
    const [u0, v0, u1, v1] = uv;
    const vs: [V3, number, number][] = [[bl, u0, v0], [br, u1, v0], [tr, u1, v1], [bl, u0, v0], [tr, u1, v1], [tl, u0, v1]];
    for (const [p, u, v] of vs) {
      b.p.push(p[0], p[1], p[2]);
      b.n.push(nx, ny, nz);
      b.uv.push(u, v);
      b.pad.push(padded ? this.pad : 0, padded ? PAD_ON : 0);
    }
  }
  /** A flat polygon at height y (x, z pairs), facing up or down, uv from world xz over `tile`. */
  poly(k: string, pts: ArrayLike<number>, n: number, y: number, up: boolean, tile: number, padded: boolean) {
    const b = this.buf(k);
    const contour: THREE.Vector2[] = [];
    for (let i = 0; i < n; i++) contour.push(new THREE.Vector2(pts[i * 2], pts[i * 2 + 1]));
    const tris = THREE.ShapeUtils.triangulateShape(contour, []);
    for (const t of tris) {
      const [a, c, d] = t.map((i) => contour[i]);
      // xz cross: the triangle's facing in y
      const cy = (d.x - a.x) * (c.y - a.y) - (c.x - a.x) * (d.y - a.y);
      const order = (cy > 0) === up ? [a, c, d] : [a, d, c];
      for (const q of order) {
        b.p.push(q.x, y, q.y);
        b.n.push(0, up ? 1 : -1, 0);
        b.uv.push(q.x / tile, q.y / tile);
        b.pad.push(padded ? this.pad : 0, padded ? PAD_ON : 0);
      }
    }
  }
}

/** A box in a wall's frame: origin o on the wall, t along it, i inwards; a along, d in, y up. */
interface Frame {
  ox: number;
  oz: number;
  tx: number;
  tz: number;
  ix: number;
  iz: number;
}
const P = (F: Frame, a: number, d: number, y: number): V3 => [F.ox + F.tx * a + F.ix * d, y, F.oz + F.tz * a + F.iz * d];

export class Piloti {
  readonly group = markSurface(new THREE.Group(), 'surface:piloti');
  private cells = new Map<string, Bld[]>();
  private grid = new Map<string, Bld[]>();
  private sites = new Map<number, Site>();
  /** Buildings looked at and found not to qualify (or not yet near). */
  private skip = new Set<number>();
  /** Obstacles sent to the core (once a building per session). */
  private solidSent = new Set<number>();
  /** Car slots whose car was driven away (never put back this session). */
  private gone = new Set<string>();
  private meshes = new Map<string, THREE.Mesh>();
  private job: { b: Bld; it: Generator<void, Site | null, void> } | null = null;
  private dirty = false;
  private rebuildT = 0;
  private scanT = 0;
  private maskAt: [number, number] = [1e9, 1e9];
  private cellSize: number;
  private stat = { built: 0, considered: 0, buildMs: 0, maxStepMs: 0, mergeMs: 0 };
  private at: [number, number] = [0, 0];

  constructor(private d: PilotiDeps) {
    this.cellSize = d.game.ground_cell_size();
    d.scene.add(this.group);
    const mats = pilotiMaterials();
    for (const [name, mk] of MESHES) {
      const m = new THREE.Mesh(new THREE.BufferGeometry(), mats[mk]);
      m.name = `piloti:${name}`;
      m.matrixAutoUpdate = false;
      m.castShadow = false;
      m.receiveShadow = true;
      m.visible = false;
      this.group.add(m);
      this.meshes.set(name, m);
    }
  }

  // ------------------------------------------------------------------ buildings from the core
  private loadCell(cx: number, cz: number) {
    const key = `${cx},${cz}`;
    if (this.cells.has(key)) return;
    const d = this.d.game.facade_cell(cx, cz);
    const list: Bld[] = [];
    let o = 0;
    while (o < d.length) {
      const id = d[o], n = d[o + 1];
      const b: Bld = { id, n, h: d[o + 2], seed: d[o + 3], zone: Math.floor(d[o + 3] / 8192), kind: d[o + 4], style: d[o + 5], ...storeysAt(d, o), gf: groundPlanAt(d, o), pts: new Float32Array(n * 2), shop: new Uint8Array(n), cx: 0, cz: 0, r: 0 };
      o += BLD_HEAD;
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
  /** Inside some other building (the kit's test for a hidden wall)? */
  private blocked(x: number, z: number, self: Bld) {
    const v = this.grid.get(`${Math.floor(x / GRID)},${Math.floor(z / GRID)}`);
    if (!v) return false;
    for (const o of v) {
      if (o === self || Math.abs(o.cx - x) > o.r || Math.abs(o.cz - z) > o.r) continue;
      if (inPoly(x, z, o.pts, o.n)) return true;
    }
    return false;
  }

  /** A piloti villa the car park can be built under (and the shader would paint one)? */
  private qualifies(b: Bld) {
    const no = (why: string) => ((this.why[why] = (this.why[why] ?? 0) + 1), false);
    if (b.n < 3 || b.n > 40) return no('shape');
    const lk = look(b);
    if (!lk.piloti) return no('notPiloti');
    // (a shop front stays the shader's, with a plain wall behind it; a shop or a lobby one walks
    // into is the other layer's: the first to come keeps the building)
    if (this.d.taken?.(b.cx, b.cz, b.r)) return no('taken');
    let shops = 0;
    for (let i = 0; i < b.n; i++) if (b.shop[i] === 1) shops++;
    if (shops === b.n) return no('shop');
    const A = area(b.pts, b.n);
    if (A < 30 || A > 900) return no('area');
    if (terrainOn()) {
      const pad = padOf(b.pts);
      for (let i = 0; i < b.n; i++) {
        // (along the walls too: a long one may cross a hollow)
        const j = (i + 1) % b.n;
        const ax = b.pts[i * 2], az = b.pts[i * 2 + 1], dx = b.pts[j * 2] - ax, dz = b.pts[j * 2 + 1] - az;
        const m = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 3));
        for (let k = 0; k < m; k++) {
          const t = terrainT(ax + (dx * k) / m, az + (dz * k) / m);
          if (t - pad > RISE_MAX) return no('rise');
          if (t < pad - DROP_MAX) return no('drop');
        }
      }
    }
    return true;
  }
  /** Why buildings were passed over (debug). */
  private why: Record<string, number> = {};

  // ------------------------------------------------------------------ one car park
  private *plan(b: Bld): Generator<void, Site | null, void> {
    const lk = look(b);
    const s = b.seed;
    const n = b.n;
    const pad = terrainOn() ? padOf(b.pts) : 0;
    // walls with their outward normals checked against the outline
    const W: Wall[] = walls(b).map((w) => {
      const mx = (w.ax + w.bx) / 2, mz = (w.az + w.bz) / 2;
      if (inPoly(mx + w.nx * 0.3, mz + w.nz * 0.3, b.pts, n)) return { ...w, nx: -w.nx, nz: -w.nz };
      return w;
    });
    const isOpen = (w: Wall) => {
      const u = (w.u0 + w.u1) / 2, t = (u - w.u0) / Math.max(w.u1 - w.u0, 1e-4);
      const x = w.ax + (w.bx - w.ax) * t, z = w.az + (w.bz - w.az) * t;
      return w.len >= 1.2 && !this.blocked(x + w.nx * 0.6, z + w.nz * 0.6, b);
    };
    // (shop fronts: the shader's glass and its painted shop, a plain wall behind on this side)
    const open = W.map((w) => !w.shop && isOpen(w));
    if (!open.some((o, i) => o && W[i].len >= 3)) return null;
    const bw = f(3.6 + f(1.4 * kHs(s, 209)));
    const eBay = Math.floor(f(kHs(s, 219) * 3));
    const g = new GB(pad);
    const site: Site = { b, pad, bufs: g.bufs, cars: [], obs: [], gaps: [], bays: [], door: null, tris: 0 };
    const frame = (w: Wall): Frame => {
      const tx = (w.bx - w.ax) / w.len, tz = (w.bz - w.az) / w.len;
      return { ox: w.ax, oz: w.az, tx, tz, ix: -w.nx, iz: -w.nz };
    };
    /** How far a wall piece reaches below the pad to stand on the ground under it (m, 0 on level
     * ground), over a rectangle of a wall's frame. */
    const reach = (F: Frame, a0: number, a1: number, d0: number, d1: number) => {
      if (!terrainOn()) return 0;
      let low = Infinity;
      for (const a of a1 - a0 > 4 ? [a0, (a0 + a1) / 2, a1] : [a0, a1]) for (const d of [d0, d1]) {
        const p = P(F, a, d, 0);
        low = Math.min(low, terrainT(p[0], p[2]));
      }
      return pad - low > 0.005 ? pad - low + 0.05 : 0;
    };
    const yawIn = (F: Frame) => Math.atan2(F.ix, F.iz);
    const solid = (F: Frame, a0: number, a1: number, d0: number, d1: number, h: number) => {
      const c = P(F, (a0 + a1) / 2, (d0 + d1) / 2, 0);
      site.obs.push(c[0], c[2], yawIn(F), (a1 - a0) / 2, (d1 - d0) / 2, h);
    };
    const gran = kH1(mul(s, 75.1)) < 0.45; // the kit's column jackets: granite or white tile
    const colU = gran ? [0, 0.5] : [0.5, 1];
    const floorKey = kHs(s, 881) < f(0.45) ? 'floorE' : 'floorB';
    const tU = (m: number, k: keyof typeof PIL_TILE) => m / PIL_TILE[k][0];
    const tV = (m: number, k: keyof typeof PIL_TILE) => m / PIL_TILE[k][1];

    /** Box faces in a wall frame (no top, no bottom unless asked). */
    const box = (k: string, F: Frame, a0: number, a1: number, d0: number, d1: number, y0: number, y1: number, faces: string, tile: keyof typeof PIL_TILE | null, rect?: [number, number, number, number]) => {
      // (a wall reaching below the pad: its texture's storey stretched over the whole of it, so the
      // skirting is at its foot)
      const vk = tile === 'wall' && y0 < 0 ? y1 / (y1 - y0) : 1, v0 = tile === 'wall' && y0 < 0 ? y0 : 0;
      const uvH = (w: number, u0: number): [number, number, number, number] => (rect ? rect : tile ? [tU(u0, tile), tV((y0 - v0) * vk, tile), tU(u0 + w, tile), tV((y1 - v0) * vk, tile)] : [0, 0, 1, 1]);
      if (faces.includes('o')) g.quad(k, P(F, a1, d0, y0), P(F, a0, d0, y0), P(F, a0, d0, y1), P(F, a1, d0, y1), uvH(a1 - a0, -a1), true);
      if (faces.includes('i')) g.quad(k, P(F, a0, d1, y0), P(F, a1, d1, y0), P(F, a1, d1, y1), P(F, a0, d1, y1), uvH(a1 - a0, a0), true);
      if (faces.includes('r')) g.quad(k, P(F, a1, d1, y0), P(F, a1, d0, y0), P(F, a1, d0, y1), P(F, a1, d1, y1), uvH(d1 - d0, -d1), true);
      if (faces.includes('l')) g.quad(k, P(F, a0, d0, y0), P(F, a0, d1, y0), P(F, a0, d1, y1), P(F, a0, d0, y1), uvH(d1 - d0, d0), true);
      if (faces.includes('t')) g.quad(k, P(F, a1, d0, y1), P(F, a0, d0, y1), P(F, a0, d1, y1), P(F, a1, d1, y1), tile ? [tU(-a1, tile), tU(d0, tile), tU(-a0, tile), tU(d1, tile)] : [0, 0, 1, 1], true);
      if (faces.includes('b')) g.quad(k, P(F, a0, d0, y0), P(F, a1, d0, y0), P(F, a1, d1, y0), P(F, a0, d1, y0), rect ?? (tile ? [tU(a0, tile), tU(d0, tile), tU(a1, tile), tU(d1, tile)] : [0, 0, 1, 1]), true);
    };
    /** A flat patch on the floor (bends with the land), in a wall frame, atlas region. */
    const decal = (F: Frame, a0: number, a1: number, d0: number, d1: number, reg: readonly [number, number, number, number], y = 0.035) => {
      // (facing up: u runs along -t, v inwards, the region's long side along d)
      g.quad('atlasF', P(F, a1, d0, y), P(F, a0, d0, y), P(F, a0, d1, y), P(F, a1, d1, y), atlasUV(reg), false);
    };

    // ---- floor and soffit under the whole footprint
    g.poly(floorKey, b.pts, n, 0.03, true, PIL_TILE[floorKey as 'floorB'][0], false);
    yield;
    g.poly('soffit', b.pts, n, PIL_H, false, PIL_TILE.soffit[0], true);
    yield;

    // ---- the stair hall at the back of the entrance bay (where the shader paints its door)
    const ue = (eBay + 0.5) * bw + 0.25;
    let core: Rect | null = null, steps: Rect | null = null;
    let coreW = -1, coreF: Frame | null = null, coreA = 0, coreD0 = 0, coreD1 = 0;
    for (let i = 0; i < W.length && coreW < 0; i++) {
      const w = W[i];
      if (!open[i] || w.u0 > ue - 1.5 || w.u1 < ue + 1.5) continue;
      const F = frame(w);
      const a = ue - w.u0;
      const c = P(F, a, 0, 0);
      const D = rayOut(c[0] + F.ix * 0.05, c[2] + F.iz * 0.05, F.ix, F.iz, b.pts, n);
      if (!Number.isFinite(D) || D < 4.2) continue;
      coreW = i;
      coreF = F;
      coreA = a;
      coreD0 = D >= 8.2 ? 5.6 : Math.max(2.4, D - 2.6);
      coreD1 = Math.min(D - 0.03, coreD0 + 4.5);
    }
    if (coreF) {
      const F = coreF, a0 = coreA - 1.4, a1 = coreA + 1.4;
      // (the front faces the bay: viewer's left is +t)
      g.quad('atlas', P(F, a1, coreD0, 0), P(F, a0, coreD0, 0), P(F, a0, coreD0, PIL_H), P(F, a1, coreD0, PIL_H), atlasUV(PIL_ATLAS.CORE), true);
      // the door glass, lit from the hall behind: 0.42-1.54 m from the front's left, 2.1 m high
      const dl = coreA + 1.4 - 0.42, dr = coreA + 1.4 - 1.54;
      g.quad('lit', P(F, dl, coreD0 - 0.012, 0), P(F, dr, coreD0 - 0.012, 0), P(F, dr, coreD0 - 0.012, 2.1), P(F, dl, coreD0 - 0.012, 2.1), atlasUV(PIL_LIT.DOOR, 512, 256), true);
      box('wall', F, a0, a1, coreD0, coreD1, -reach(F, a0, a1, coreD0, coreD1), PIL_H, 'lri', 'wall');
      // the ground lower than the hall's floor: its foot under the front and concrete steps up to
      // the door (a landing 0.6 m deep)
      const fall = reach(F, a0, a1, coreD0 - 1.2, coreD0);
      if (fall > 0) box('soffit', F, a0, a1, coreD0, coreD0 + 0.1, -fall, 0, 'o', 'soffit');
      const mid = P(F, dl - 0.56, coreD0 - 0.6, 0);
      const up = terrainOn() ? pad - terrainT(mid[0], mid[2]) - 0.03 : 0;
      if (up > 0.05) {
        const risers = Math.ceil(up / 0.18), s0 = dr - 0.15, s1 = Math.min(a1, dl + 0.15);
        let deep = 0.6;
        for (let r = 0; r < risers; r++, deep += 0.28) {
          const y = (-up * r) / risers;
          box('soffit', F, s0, s1, coreD0 - deep, coreD0 - (r ? deep - 0.28 : 0), -fall, y, 'olrt', 'soffit');
        }
        deep -= 0.28;
        solid(F, s0, s1, coreD0 - deep, coreD0, up);
        steps = { ...rectOf(F, (s0 + s1) / 2, 0), hu: (s1 - s0) / 2 + 0.05, hv: deep / 2 + 0.05 };
        steps.x += F.ix * (coreD0 - deep / 2);
        steps.z += F.iz * (coreD0 - deep / 2);
      }
      // the residents' notice on the hall's side
      const sg = atlasUV(PIL_ATLAS.SIGN);
      g.quad('atlas', P(F, a1 + 0.006, coreD0 + 1.4, 1.35), P(F, a1 + 0.006, coreD0 + 0.6, 1.35), P(F, a1 + 0.006, coreD0 + 0.6, 1.68), P(F, a1 + 0.006, coreD0 + 1.4, 1.68), sg, true);
      solid(F, a0, a1, coreD0, coreD1, PIL_H);
      const c = P(F, coreA, (coreD0 + coreD1) / 2, 0);
      core = { x: c[0], z: c[2], ax: F.tx, az: F.tz, hu: 1.45, hv: (coreD1 - coreD0) / 2 + 0.05 };
      const dp = P(F, coreA, coreD0 - 0.6, 0);
      site.door = [dp[0], dp[2]];
      // a yellow walkway from the open side to the door (no parking in front of it)
      for (const da of [-0.62, 0.62]) decal(F, coreA + da - 0.05, coreA + da + 0.05, 0.5, coreD0 - 0.1, PIL_ATLAS.YLINE);
      // the lamp over the door
      g.quad('lit', P(F, coreA - 0.3, coreD0 - 1.3, PIL_H - 0.01), P(F, coreA + 0.3, coreD0 - 1.3, PIL_H - 0.01), P(F, coreA + 0.3, coreD0 - 0.7, PIL_H - 0.01), P(F, coreA - 0.3, coreD0 - 0.7, PIL_H - 0.01), atlasUV(PIL_LIT.LED, 512, 256), true);
    }
    yield;

    // ---- per wall: columns, beam and the bays along it (open), or a plain inner wall (closed)
    const taken: Rect[] = core ? [core] : [];
    if (steps) taken.push(steps);
    const corner = new Set<number>();
    type Bay = { i: number; F: Frame; q: number; e0: number; e1: number; am: number; k: number; D: number; clear: number; left: number; right: number };
    const cand: Bay[] = [];
    let pipeW = -1;
    for (let i = 0; i < W.length; i++) if (open[i] && W[i].len >= 6 && (pipeW < 0 || W[i].len > W[pipeW].len)) pipeW = i;
    for (let i = 0; i < W.length; i++) {
      const w = W[i];
      const F = frame(w);
      if (!open[i]) {
        // a neighbour stands close: an inner wall (both faces: the façade is left undrawn there too)
        box('wall', F, 0, w.len, 0.02, 0.14, -reach(F, 0, w.len, 0, 0.14), PIL_H, 'oi', 'wall');
        yield;
        continue;
      }
      corner.add(i);
      corner.add((i + 1) % W.length);
      // doorway in the core's wall (walk and drive through; rays above the head hit the wall)
      const g0 = P(F, 0.02, 0, 0), g1 = P(F, w.len - 0.02, 0, 0);
      // (heights there are over the ground: the head is higher where it lies below the pad)
      const gm = P(F, w.len / 2, 0, 0);
      site.gaps.push(g0[0], g0[2], g1[0], g1[2], PIL_H + (terrainOn() ? Math.max(0, pad - terrainT(gm[0], gm[2])) : 0));
      // the beam along the open side
      box('soffit', F, 0, w.len, 0, 0.3, PIL_H - BEAM, PIL_H, 'ib', 'soffit');
      // columns where the shader paints them and the kit hangs its jackets
      const cols: number[] = [];
      for (let k = Math.ceil(w.u0 / bw); k * bw + 0.5 <= w.u1; k++) {
        const a = k * bw + 0.25 - w.u0;
        if (a < COL + 0.2 || a > w.len - COL - 0.2) continue; // the corner column stands there
        cols.push(a);
        const a0 = a - COL / 2, a1 = a + COL / 2;
        const dn = reach(F, a0, a1, 0, COL);
        box('col', F, a0, a1, 0, COL, -dn, PIL_H - BEAM, 'irl', null, undefined);
        // (its foot below the façade, as wide as the kit's jacket on it: kit/facade.ts)
        if (dn) box('col', F, a - 0.29, a + 0.29, -0.07, 0.02, -dn, 0, 'orlt', null);
        // (uv: the cladding's half, 0.45 m of its 0.9 m repeat)
        this.colUV(g, colU, dn);
        solid(F, a0, a1, 0, COL, PIL_H + dn);
        taken.push({ ...rectOf(F, a, COL / 2), hu: COL / 2 + 0.05, hv: COL / 2 + 0.05 });
        // yellow-black foam guards on the corners the car doors swing at
        const gr = atlasUV(PIL_ATLAS.GUARD);
        const dd0 = COL - 0.16, dd1 = COL;
        g.quad('atlas', P(F, a0 - 0.004, dd0, 0.3), P(F, a0 - 0.004, dd1, 0.3), P(F, a0 - 0.004, dd1, 1.3), P(F, a0 - 0.004, dd0, 1.3), gr, true);
        g.quad('atlas', P(F, a1 + 0.004, dd1, 0.3), P(F, a1 + 0.004, dd0, 0.3), P(F, a1 + 0.004, dd0, 1.3), P(F, a1 + 0.004, dd1, 1.3), gr, true);
      }
      // the bays between the columns (and the corners)
      const edges = [0, ...cols, w.len];
      for (let q = 0; q + 1 < edges.length; q++) {
        const e0 = edges[q] + (q === 0 ? COL : COL / 2), e1 = edges[q + 1] - (q + 1 === edges.length - 1 ? COL : COL / 2);
        const clear = e1 - e0;
        if (clear < 2.4) continue;
        const am = (e0 + e1) / 2;
        const c0 = P(F, am, 0, 0);
        const D = rayOut(c0[0] + F.ix * 0.05, c0[2] + F.iz * 0.05, F.ix, F.iz, b.pts, n);
        if (!Number.isFinite(D) || D < 3) continue;
        cand.push({ i, F, q, e0, e1, am, k: Math.floor((am + w.u0) / bw), D, clear, left: q > 0 ? edges[q] : NaN, right: q + 2 < edges.length ? edges[q + 1] : NaN });
      }
      // a grey drain pipe across the soffit along the longest open side
      if (i === pipeW) box('atlas', F, 0.4, w.len - 0.4, 1.1, 1.2, PIL_H - 0.12, PIL_H - 0.02, 'oib', null, atlasUV(PIL_ATLAS.PIPE));
      yield;
    }
    // ---- the bays: the longest side's first; a bay running into one already laid out (from the
    // side round the corner) or into the stair hall is left out, so no two bays share the floor
    cand.sort((p, q) => W[q.i].len - W[p.i].len || p.i - q.i || p.q - q.q);
    const bayRects: Rect[] = [];
    const carRects: Rect[] = [];
    const lines = new Set<string>();
    for (const bay of cand) {
      const { i, F, q, am, k, D, clear } = bay;
      const depth = Math.min(D, 5.6);
      const mid = P(F, am, depth / 2, 0);
      const BR: Rect = { x: mid[0], z: mid[2], ax: F.tx, az: F.tz, hu: clear / 2 - 0.1, hv: depth / 2 - 0.1 };
      if (bayRects.some((o) => overlap(o, BR)) || (core && overlap(core, BR))) continue;
      bayRects.push(BR);
      // the white lines on the column lines either side
      for (const e of [bay.left, bay.right])
        if (Number.isFinite(e) && !lines.has(`${i}:${e.toFixed(2)}`)) {
          lines.add(`${i}:${e.toFixed(2)}`);
          decal(F, e - 0.05, e + 0.05, COL + 0.1, depth - 0.15, PIL_ATLAS.LINE);
        }
      // an LED panel over the bay
      const ld = Math.min(2.9, D / 2);
      g.quad('lit', P(F, am - 0.3, ld - 0.3, PIL_H - 0.012), P(F, am + 0.3, ld - 0.3, PIL_H - 0.012), P(F, am + 0.3, ld + 0.3, PIL_H - 0.012), P(F, am - 0.3, ld + 0.3, PIL_H - 0.012), atlasUV(PIL_LIT.LED, 512, 256), true);
      // a car in the bay, nose out, as the shader parks it (entrance bay none; 74 % of bays)
      const key = `${b.id}:${i}:${q}`;
      let parked = false;
      if (k !== eBay && k >= 0 && kHc(s, k, 0, 211) <= f(0.74) && !this.gone.has(key)) {
        const pick = kHc(s, k, 3, 215) * 100;
        let tt = PARK_TYPES[PARK_TYPES.length - 1][0];
        for (let z = 0, acc = 0; z < PARK_TYPES.length; z++)
          if (pick < (acc += PARK_TYPES[z][1])) {
            tt = PARK_TYPES[z][0];
            break;
          }
        for (const t of [tt, 1]) {
          const [hw, hl] = CAR_HALF[t];
          if (clear < hw * 2 + 0.5 || D < hl * 2 + 0.35) continue;
          const slack = Math.max(0, clear / 2 - hw - 0.3);
          const ac = am + (kHc(s, k, 1, 212) - 0.5) * 2 * Math.min(slack, 0.35);
          // rear 0.25 m off the back (or 5.4 m in), the nose no more than 0.2 m out
          const dc = Math.max(hl - 0.2, Math.min(D - 0.25 - hl, 5.4 - hl));
          const cp = P(F, ac, dc, 0);
          const R: Rect = { x: cp[0], z: cp[2], ax: F.tx, az: F.tz, hu: hw + 0.05, hv: hl + 0.05 };
          if (taken.some((o) => overlap(o, R)) || carRects.some((o) => overlap(o, R))) continue;
          if (corners({ ...R, hv: hl - 0.25 }).some(([x, z]) => !inPoly(x, z, b.pts, n))) continue;
          // (headroom where the ground rises over the pad: the beam at the opening, the soffit further in)
          if (terrainOn() && corners(R).some(([x, z]) => PIL_H - ((x - F.ox) * F.ix + (z - F.oz) * F.iz < 0.5 ? BEAM : 0) - (terrainT(x, z) - pad) < CAR_H[t] + 0.08)) continue;
          carRects.push(R);
          const c: CarInst = { t, x: cp[0], z: cp[2], yaw: Math.atan2(-F.ix, -F.iz), color: paintFor(CAR_TYPES[t], kHc(s, k, 2, 213) * 997 + k) };
          site.cars.push({ c, key, x: c.x, z: c.z });
          site.obs.push(c.x, c.z, c.yaw, hw, hl, 1.5);
          parked = true;
          break;
        }
      }
      // wheel stops at the back of the bay
      const sd = Math.min(D - 1.1, 4.5);
      if (k !== eBay && sd > 2.5) {
        const st = atlasUV(PIL_ATLAS.STOP);
        for (const da of [-0.6, 0.6]) {
          g.quad('atlasF', P(F, am + da + 0.27, sd, 0.12), P(F, am + da - 0.27, sd, 0.12), P(F, am + da - 0.27, sd + 0.15, 0.12), P(F, am + da + 0.27, sd + 0.15, 0.12), st, false);
          g.quad('atlasF', P(F, am + da + 0.27, sd, 0.0), P(F, am + da - 0.27, sd, 0.0), P(F, am + da - 0.27, sd, 0.12), P(F, am + da + 0.27, sd, 0.12), st, false);
        }
      }
      if (!parked) {
        const o = P(F, am, -4, 0), q2 = P(F, am, Math.min(D - 0.5, 4.0), 0);
        site.bays.push({ out: [o[0], o[2]], in: [q2[0], q2[2]], yaw: yawIn(F), w: clear });
      }
      yield;
    }
    yield;
    // ---- columns at the corners of the open sides
    for (const i of corner) {
      const w = W[i], wp = W[(i + W.length - 1) % W.length];
      // corner i is where wall i starts (wall i - 1 ends)
      const useNext = open[i];
      const ww = useNext ? w : wp;
      if (ww.len < COL * 1.5) continue;
      const F = frame(ww);
      const a0 = useNext ? 0 : ww.len - COL, a1 = a0 + COL;
      const dn = reach(F, a0, a1, 0, COL);
      box('col', F, a0, a1, 0, COL, -dn, PIL_H - BEAM, useNext ? 'ir' : 'il', null);
      // (below the façade its outer faces too)
      // (a hair proud of the floor's edge)
      if (dn) box('col', F, useNext ? a0 - 0.015 : a0, useNext ? a1 : a1 + 0.015, -0.015, COL, -dn, 0, useNext ? 'ol' : 'or', null);
      this.colUV(g, colU, dn);
      solid(F, a0, a1, 0, COL, PIL_H + dn);
    }
    // count
    for (const bf of site.bufs.values()) site.tris += bf.p.length / 9;
    return site;
  }
  /** Map the last column faces' uv into the cladding's half of the texture. */
  private colUV(g: GB, half: number[], foot = 0) {
    const b = g.bufs.get('col');
    if (!b) return;
    // (faces written since the last call carry [0, 1] in u: squeeze them into the half; v over
    // the storey already as 0..1 of 2.45 m is replaced by y / 2.45, from `foot` below the pad)
    for (let i = (this.colMark.get(b) ?? 0); i < b.uv.length / 2; i++) {
      const u = b.uv[i * 2];
      b.uv[i * 2] = half[0] + (half[1] - half[0]) * Math.min(1, Math.max(0, u));
      b.uv[i * 2 + 1] = (b.p[i * 3 + 1] + foot) / (PIL_H + foot);
    }
    this.colMark.set(b, b.uv.length / 2);
  }
  private colMark = new WeakMap<Buf, number>();

  // ------------------------------------------------------------------ the set near the player
  /** Every frame, before the core step: buildings in and out (inside `ms`), the meshes. */
  update(dt: number, px: number, pz: number, night: number, ms = 1.5) {
    this.at = [px, pz];
    setPilotiNight(night);
    this.mask(px, pz);
    const t0 = performance.now();
    this.scanT -= dt;
    if (this.scanT <= 0) {
      this.scanT = 0.5;
      this.scan(px, pz);
    }
    // build in steps
    while (this.job && performance.now() - t0 < ms) {
      const ts = performance.now();
      const r = this.job.it.next();
      this.stat.maxStepMs = Math.max(this.stat.maxStepMs, performance.now() - ts);
      if (!r.done) continue;
      const b = this.job.b;
      this.job = null;
      if (r.value) this.add(r.value);
      else {
        this.skip.add(b.id);
        this.why.enclosed = (this.why.enclosed ?? 0) + 1;
      }
      this.stat.considered++;
      this.next(px, pz);
    }
    this.stat.buildMs += performance.now() - t0;
    this.rebuildT -= dt;
    if (this.dirty && this.rebuildT <= 0) {
      this.rebuildT = 0.3;
      this.dirty = false;
      this.merge(px, pz);
    }
  }
  private want: Bld[] = [];
  private scan(px: number, pz: number) {
    const cs = this.cellSize, reach = DROP + 60;
    const c0x = Math.floor((px - reach) / cs), c1x = Math.floor((px + reach) / cs);
    const c0z = Math.floor((pz - reach) / cs), c1z = Math.floor((pz + reach) / cs);
    for (let cx = c0x; cx <= c1x; cx++) for (let cz = c0z; cz <= c1z; cz++) this.loadCell(cx, cz);
    for (const key of [...this.cells.keys()]) {
      const [cx, cz] = key.split(',').map(Number);
      const dx = Math.max(cx * cs - px, 0, px - (cx + 1) * cs), dz = Math.max(cz * cs - pz, 0, pz - (cz + 1) * cs);
      if (Math.hypot(dx, dz) > reach + cs * 0.5) this.dropCell(key);
    }
    // drop the far ones
    for (const [id, st] of this.sites) {
      const d = Math.hypot(st.b.cx - px, st.b.cz - pz) - st.b.r;
      if (d > DROP) this.remove(id);
    }
    // the near ones not yet built, nearest first
    const want: [number, Bld][] = [];
    const seen = new Set<number>();
    const g0x = Math.floor((px - NEAR) / GRID), g1x = Math.floor((px + NEAR) / GRID);
    const g0z = Math.floor((pz - NEAR) / GRID), g1z = Math.floor((pz + NEAR) / GRID);
    for (let gx = g0x; gx <= g1x; gx++)
      for (let gz = g0z; gz <= g1z; gz++) {
        const v = this.grid.get(`${gx},${gz}`);
        if (!v) continue;
        for (const b of v) {
          if (seen.has(b.id) || this.sites.has(b.id) || this.skip.has(b.id) || this.job?.b === b) continue;
          seen.add(b.id);
          const d = Math.hypot(b.cx - px, b.cz - pz) - b.r;
          if (d > NEAR) continue;
          if (!this.qualifies(b)) {
            this.skip.add(b.id);
            continue;
          }
          want.push([d, b]);
        }
      }
    want.sort((a, b) => a[0] - b[0]);
    this.want = want.map((w) => w[1]);
    if (!this.job) this.next(px, pz);
  }
  private next(px: number, pz: number) {
    while (this.want.length) {
      const b = this.want.shift()!;
      if (this.sites.has(b.id) || this.skip.has(b.id)) continue;
      if (Math.hypot(b.cx - px, b.cz - pz) - b.r > NEAR + 10) continue;
      this.job = { b, it: this.plan(b) };
      return;
    }
  }
  private add(st: Site) {
    this.sites.set(st.b.id, st);
    this.stat.built++;
    for (const c of st.cars) this.d.cars.addParked(c.c);
    if (!this.solidSent.has(st.b.id) && st.obs.length) {
      this.solidSent.add(st.b.id);
      this.pendingObs.push(...st.obs);
    }
    this.dirty = true;
  }
  private pendingObs: number[] = [];
  private remove(id: number) {
    const st = this.sites.get(id);
    if (!st) return;
    for (const c of st.cars) {
      // still where it was parked: put away; driven off (or moved): not ours any more
      if (!moved(c)) this.d.cars.takeParked(c.c);
      else this.gone.add(c.key);
    }
    this.sites.delete(id);
    this.dirty = true;
  }

  /** The merged meshes, the doorways, the obstacles and the façade mask, for the set now. */
  private merge(px: number, pz: number) {
    const t0 = performance.now();
    // cars driven off since: their slots stay empty from now on
    for (const st of this.sites.values()) for (const c of st.cars) if (moved(c)) this.gone.add(c.key);
    for (const [name, , padded] of MESHES) {
      const mesh = this.meshes.get(name)!;
      let nv = 0;
      for (const st of this.sites.values()) nv += (st.bufs.get(name)?.p.length ?? 0) / 3;
      mesh.geometry.dispose();
      if (!nv) {
        mesh.geometry = new THREE.BufferGeometry();
        mesh.visible = false;
        continue;
      }
      const pos = new Float32Array(nv * 3), nrm = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), pd = new Float32Array(nv * 2);
      let o = 0;
      for (const st of this.sites.values()) {
        const bf = st.bufs.get(name);
        if (!bf) continue;
        pos.set(bf.p, o * 3);
        nrm.set(bf.n, o * 3);
        uv.set(bf.uv, o * 2);
        pd.set(bf.pad, o * 2);
        o += bf.p.length / 3;
      }
      let geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      if (padded) geo.setAttribute('ktaPad', new THREE.BufferAttribute(pd, 2));
      // (the floor bends with the land: its long edges cut so it follows the ground)
      else if (terrainOn()) geo = splitLong(geo);
      geo.computeBoundingSphere();
      mesh.geometry = geo;
      mesh.visible = true;
      mesh.updateMatrixWorld();
    }
    const gaps: number[] = [];
    for (const st of this.sites.values()) gaps.push(...st.gaps);
    this.d.gaps(gaps);
    if (this.pendingObs.length) {
      this.d.game.add_obstacles(new Float32Array(this.pendingObs));
      this.pendingObs = [];
    }
    this.mask(px, pz, true);
    this.stat.mergeMs = performance.now() - t0;
  }
  private mask(px: number, pz: number, force = false) {
    if (!force && Math.hypot(px - this.maskAt[0], pz - this.maskAt[1]) < 40) return;
    this.maskAt = [px, pz];
    setPilotiMask(px, pz, [...this.sites.values()].map((s) => s.b));
  }

  /**
   * Keep the camera under the soffit of the car park it is in (camera position in the core's
   * flat frame; the ground under it may be above the pad by up to 0.6 m).
   */
  cameraCeil(cam: THREE.Vector3) {
    if (!level.with(0)) return; // (in the station under it, or on the roof)
    for (const st of this.sites.values()) {
      const b = st.b;
      if (Math.abs(cam.x - b.cx) > b.r || Math.abs(cam.z - b.cz) > b.r || !inPoly(cam.x, cam.z, b.pts, b.n)) continue;
      const lift = terrainOn() ? terrainT(cam.x, cam.z) - st.pad : 0;
      const top = PIL_H - BEAM - 0.08 - lift;
      if (cam.y > top) cam.y = top;
      return;
    }
  }

  /** A car park built within r of (x, z) (the other layers keep out of it)? */
  blocks(x: number, z: number, r: number) {
    for (const st of this.sites.values()) if (Math.abs(st.b.cx - x) < st.b.r + r && Math.abs(st.b.cz - z) < st.b.r + r && Math.hypot(st.b.cx - x, st.b.cz - z) < st.b.r + r) return true;
    return this.job ? Math.hypot(this.job.b.cx - x, this.job.b.cz - z) < this.job.b.r + r : false;
  }
  /** Inside some building's footprint (debug: camera spots for tests)? */
  inside(x: number, z: number) {
    const v = this.grid.get(`${Math.floor(x / GRID)},${Math.floor(z / GRID)}`);
    return !!v?.some((o) => Math.abs(o.cx - x) <= o.r && Math.abs(o.cz - z) <= o.r && inPoly(x, z, o.pts, o.n));
  }

  // ------------------------------------------------------------------ debug
  stats() {
    let tris = 0, cars = 0;
    for (const st of this.sites.values()) {
      tris += st.tris;
      cars += st.cars.length;
    }
    const draws = [...this.meshes.values()].filter((m) => m.visible).length;
    return { ...this.stat, why: this.why, sites: this.sites.size, skipped: this.skip.size, tris, cars, draws, gaps: [...this.sites.values()].reduce((n, s) => n + s.gaps.length / 5, 0), obstaclesSent: this.solidSent.size, gone: this.gone.size, buildMs: +this.stat.buildMs.toFixed(1), maxStepMs: +this.stat.maxStepMs.toFixed(2), mergeMs: +this.stat.mergeMs.toFixed(2) };
  }
  list(r = 150) {
    const [px, pz] = this.at;
    return [...this.sites.values()]
      .map((s) => ({ id: s.b.id, c: [+s.b.cx.toFixed(1), +s.b.cz.toFixed(1)], r: +s.b.r.toFixed(1), h: s.b.h, seed: s.b.seed, pad: +s.pad.toFixed(2), cars: s.cars.map((c) => ({ t: c.c.t, x: +c.x.toFixed(2), z: +c.z.toFixed(2), yaw: +c.c.yaw.toFixed(3) })), bays: s.bays, door: s.door, pts: Array.from(s.b.pts).map((v) => +v.toFixed(2)), tris: s.tris, dist: Math.round(Math.hypot(s.b.cx - px, s.b.cz - pz)) }))
      .filter((s) => s.dist < r)
      .sort((a, b) => a.dist - b.dist);
  }
  /**
   * Debug: push a sedan's three collision circles (as play.ts wallsAt) and a walker's circle
   * from 4 m outside an empty bay of the `i`-th site (with bays, nearest first) to its back, with
   * the doorways in the core and without them: the largest push the core gives and where along
   * the way (m from the start) the first push came.
   */
  probe(i = 0) {
    const [px, pz] = this.at;
    // bays with 6 m of open ground in front (no other building in the way)
    const clearBay = (q: Site['bays'][number]) => {
      const ddx = q.in[0] - q.out[0], ddz = q.in[1] - q.out[1], l = Math.hypot(ddx, ddz);
      for (let t = -2; t <= 3.6; t += 0.4) if (this.inside(q.out[0] + (ddx / l) * t, q.out[1] + (ddz / l) * t)) return false;
      return true;
    };
    const st = [...this.sites.values()].filter((s) => s.bays.some(clearBay)).sort((a, b) => Math.hypot(a.b.cx - px, a.b.cz - pz) - Math.hypot(b.b.cx - px, b.b.cz - pz))[i];
    if (!st) return null;
    const bay = st.bays.filter(clearBay).reduce((m, q) => (q.w > m.w ? q : m));
    const [ox, oz] = bay.out, [ix, iz] = bay.in;
    const L = Math.hypot(ix - ox, iz - oz), dx = (ix - ox) / L, dz = (iz - oz) / L;
    const [hw, hl] = CAR_HALF[0];
    const r0 = hw * 0.95;
    const run = (circles: number[], r: number, len: number) => {
      // pushes per 0.1 m along the way, with what the core says was hit (contact_at kind)
      let max = 0, first = -1;
      const hits: [number, number, number][] = [];
      for (let s = 0; s <= len; s += 0.1) {
        let m = 0, kind = -1;
        for (const k of circles) {
          const x = f(ox + dx * (s + k)), z = f(oz + dz * (s + k));
          const q = this.d.game.resolve_circle(x, z, r);
          const mm = Math.hypot(q[0] - x, q[1] - z);
          if (mm > m) {
            m = mm;
            if (mm > 1e-3) kind = this.d.game.contact_at(x, z, r)[0];
          }
        }
        if (m > 1e-3) {
          if (first < 0) first = +s.toFixed(1);
          if (!hits.length || hits[hits.length - 1][2] !== kind || s - hits[hits.length - 1][0] > 0.55) hits.push([+s.toFixed(1), +m.toFixed(2), kind]);
        }
        max = Math.max(max, m);
      }
      return { maxPush: +max.toFixed(3), firstPushAt: first, hits: hits.slice(0, 12) };
    };
    // the car: its centre from 2 m out of the wall line... until its nose is 0.4 m off the back
    const carLen = L - (hl - r0) - 0.4;
    const walkLen = L;
    const on = { car: run([-(hl - r0), 0, hl - r0], r0, carLen), walk: run([0], 0.3, walkLen) };
    this.d.game.set_wall_gaps(new Float32Array(0));
    const off = { car: run([-(hl - r0), 0, hl - r0], r0, carLen), walk: run([0], 0.3, walkLen) };
    this.dirty = true; // (the doorways go back to the core with the next merge)
    return { id: st.b.id, bay, wallAt: 4, gapsOn: on, gapsOff: off };
  }
  /** Build everything near now (tests: after a teleport). */
  buildNow(px: number, pz: number) {
    this.scanT = 0;
    this.update(1, px, pz, 0, 1e9);
    this.rebuildT = 0;
    this.dirty = true;
    this.update(0, px, pz, 0, 1e9);
  }
}

/** A car of ours moved off its place (driven away, pushed, burnt): the slot is not ours any more. */
const moved = (c: { c: CarInst; x: number; z: number }) => !!c.c.player || Math.hypot(c.c.x - c.x, c.c.z - c.z) > 0.3;

/** A square of half size h at a along a wall frame's line, depth h in. */
function rectOf(F: Frame, a: number, h: number): Rect {
  const c = P(F, a, h, 0);
  return { x: c[0], z: c[2], ax: F.tx, az: F.tz, hu: h, hv: h };
}
