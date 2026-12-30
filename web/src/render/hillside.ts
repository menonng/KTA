// The hillside pilot (북아현동 113 일대, data/<region>.hillside.json; the core lays it out:
// kta_core::hill). The land's big slope is the terrain warp (render/terrain.ts); this adds the small
// steps a 20 m height field cannot hold, in the physics and on the screen alike:
//   - every small house on its own level platform (yard), lifted by the platform's height (its pad,
//     terrain.ts `padOverride`, also used by the climb roofs and the façade kit), on retaining
//     walls (축대) where the ground falls away: brick up to about 1.5 m, field stone (막돌) to 3 m,
//     cast grid blocks (격자블록) above, some whitewashed with a mural near the house's front, black
//     iron railings on top of the taller ones
//   - stair walks of level wooden treads (brown, slightly red) beside the steep lanes, the lanes paved in grey stone
//     blocks and crossed by yellow-and-black humps
// The player stands on the platforms and treads through play/climb.ts (a provider of surfaces: a
// step up to 0.45 m is walked, a wall is climbed with Space up to 2.6 m, a railing holds him in
// unless he jumps, an edge is walked off and fallen from); the walls higher than a step are solid
// in the core, for cars too. Built in a few steps when the player comes within BUILD m of the
// zone, dropped beyond DROP.
import * as THREE from 'three';
import type { Game } from '../wasm/kta_wasm.js';
import { PAD_ON, padKey, padOverride, terrainOn, terrainT } from './terrain';
import { HILL_TEX_M, hillTextures } from './hilltex';
import { polySurface, type Climb, type Surface } from '../play/climb';
import { CAR_HALF, type CarInst } from './traffic';

const BUILD = 450, DROP = 700;
/** Walls drawn this far under the ground at their foot (no gap on a slope between samples). */
const FOOT = 0.4;
/** Railings: on walls taller than this (m), their height. */
const RAIL_FROM = 1.2, RAIL_H = 1.0;

interface Terrace {
  pts: Float32Array;
  h: number;
  bld: number;
  fx: number;
  fz: number;
  /** Railed edges (pts[i] -> pts[i+1]). */
  rails: boolean[];
  surf: Surface | null;
}
interface Tread {
  q: Float32Array;
  h: number;
  surf: Surface | null;
}

export interface HillDeps {
  game: Game;
  scene: THREE.Scene;
  climb: Climb;
  /** Mesh these building chunks again (their pads changed). */
  refresh(ids: Uint32Array): void;
  /** The façade kit and the glass plan again. */
  reload(): void;
  /** What hangs on the buildings of [x0, z0, x1, z1] again: signs, roof props, shutters. */
  rehang(box: readonly number[]): void;
  /** The parked cars and two-wheelers (the ones on a stair walk or a platform are taken away). */
  cars?: { readonly parkedCars: readonly CarInst[]; takeParked(c: CarInst): void };
}

function inQuad(q: Float32Array, x: number, z: number) {
  let inside = false;
  for (let i = 0, j = 3; i < 4; j = i++) {
    const xi = q[i * 2], zi = q[i * 2 + 1], xj = q[j * 2], zj = q[j * 2 + 1];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

function hash(n: number) {
  let x = n | 0;
  x ^= x >>> 16;
  x = Math.imul(x, 0x7feb352d);
  x ^= x >>> 15;
  x = Math.imul(x, 0x846ca68b);
  x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
}

/** Vertex buffers of one material. */
class Acc {
  p: number[] = [];
  n: number[] = [];
  uv: number[] = [];
  pad: number[] = [];
  idx: number[] = [];
  v(x: number, y: number, z: number, nx: number, ny: number, nz: number, u: number, w: number, pad = 0, on = false) {
    this.p.push(x, y, z);
    this.n.push(nx, ny, nz);
    this.uv.push(u, w);
    this.pad.push(on ? pad : 0, on ? PAD_ON : 0);
    return this.p.length / 3 - 1;
  }
  /** Quad a b c d (in order round it), facing (nx, ny, nz): flipped to face it. */
  quad(a: number, b: number, c: number, d: number, nx: number, ny: number, nz: number) {
    const P = this.p;
    const ax = P[b * 3] - P[a * 3], ay = P[b * 3 + 1] - P[a * 3 + 1], az = P[b * 3 + 2] - P[a * 3 + 2];
    const bx = P[c * 3] - P[a * 3], by = P[c * 3 + 1] - P[a * 3 + 1], bz = P[c * 3 + 2] - P[a * 3 + 2];
    const cx = ay * bz - az * by, cy = az * bx - ax * bz, cz = ax * by - ay * bx;
    if (cx * nx + cy * ny + cz * nz >= 0) this.idx.push(a, b, c, a, c, d);
    else this.idx.push(a, c, b, a, d, c);
  }
  tri(a: number, b: number, c: number) {
    this.idx.push(a, b, c);
  }
  get empty() {
    return this.idx.length === 0;
  }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('ktaPad', new THREE.Float32BufferAttribute(this.pad, 2));
    g.setIndex(this.idx);
    g.computeBoundingSphere();
    return g;
  }
}

/** An upright box (centre x, z; along unit (dx, dz); length, depth, from y0 to y1), lifted by `pad`. */
function box(a: Acc, x: number, z: number, dx: number, dz: number, len: number, dep: number, y0: number, y1: number, pad: number, on: boolean, tm = 1) {
  const ax = (dx * len) / 2, az = (dz * len) / 2, bx = (-dz * dep) / 2, bz = (dx * dep) / 2;
  const c = [
    [x - ax - bx, z - az - bz],
    [x + ax - bx, z + az - bz],
    [x + ax + bx, z + az + bz],
    [x - ax + bx, z - az + bz],
  ];
  for (let i = 0; i < 4; i++) {
    const [p0x, p0z] = c[i], [p1x, p1z] = c[(i + 1) % 4];
    let nx = p1z - p0z, nz = -(p1x - p0x);
    const l = Math.hypot(nx, nz) || 1;
    nx /= l;
    nz /= l;
    // outward: away from the centre
    if (nx * ((p0x + p1x) / 2 - x) + nz * ((p0z + p1z) / 2 - z) < 0) (nx = -nx), (nz = -nz);
    const e = Math.hypot(p1x - p0x, p1z - p0z) / tm;
    const v0 = a.v(p0x, y0, p0z, nx, 0, nz, 0, y0 / tm, pad, on), v1 = a.v(p1x, y0, p1z, nx, 0, nz, e, y0 / tm, pad, on);
    const v2 = a.v(p1x, y1, p1z, nx, 0, nz, e, y1 / tm, pad, on), v3 = a.v(p0x, y1, p0z, nx, 0, nz, 0, y1 / tm, pad, on);
    a.quad(v0, v1, v2, v3, nx, 0, nz);
  }
  const t = c.map(([px, pz]) => a.v(px, y1, pz, 0, 1, 0, ((px - x) * dx + (pz - z) * dz) / tm, ((pz - z) * dx - (px - x) * dz) / tm, pad, on));
  a.quad(t[0], t[1], t[2], t[3], 0, 1, 0);
}

export class Hillside {
  terraces: Terrace[] = [];
  treads: Tread[] = [];
  ramps: { pts: Float32Array; w: number }[] = [];
  bumps: number[][] = [];
  group: THREE.Group | null = null;
  /** Zone box with its walls' reach (x0, z0, x1, z1). */
  box = [Infinity, Infinity, -Infinity, -Infinity];
  setMs = 0;
  /** Parked cars taken off the stair walks and platforms. */
  unparked = 0;
  buildMs = 0;
  tris = 0;
  private grid = new Map<number, number[]>();
  private nearKey = NaN;
  private near: Surface[] = [];
  private building: Generator<void> | null = null;

  constructor(private d: HillDeps) {}

  static async load(region: string, d: HillDeps): Promise<Hillside | null> {
    if (!terrainOn()) return null;
    const r = await fetch(`data/${region}.hillside.json`).catch(() => null);
    if (!r || !r.ok) return null;
    const doc = (await r.json()) as { v: number; flat: number[] };
    const h = new Hillside(d);
    const t0 = performance.now();
    const dirty = d.game.set_hill(new Float32Array(doc.flat));
    h.parse(d.game.hill_layout());
    h.setMs = performance.now() - t0;
    if (!h.terraces.length && !h.treads.length) return h;
    d.refresh(dirty);
    d.reload();
    d.rehang(h.box);
    d.climb.providers.push((x, z) => h.surfaces(x, z));
    h.unpark();
    return h;
  }

  /** Cars parked by the street rules on a stair walk or up on a platform: taken away. */
  private unpark() {
    const cars = this.d.cars;
    if (!cars) return;
    const [x0, z0, x1, z1] = this.box;
    const gone: CarInst[] = [];
    for (const c of cars.parkedCars) {
      if (c.x < x0 - 3 || c.x > x1 + 3 || c.z < z0 - 3 || c.z > z1 + 3) continue;
      const [hw, hl] = CAR_HALF[c.t] ?? [1, 2.5];
      // (the footprint's corners, centre and side midpoints; heading 0 is +z)
      const s = Math.sin(c.yaw), co = Math.cos(c.yaw);
      let hit = false;
      for (const [a, b] of [[0, 0], [1, 1], [1, -1], [-1, 1], [-1, -1], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const ax = a * hw, al = b * hl;
        const px = c.x + ax * co + al * s, pz = c.z - ax * s + al * co;
        if (this.d.game.hill_top(px, pz) > 0.08 || this.onTread(px, pz)) {
          hit = true;
          break;
        }
      }
      if (hit) gone.push(c);
    }
    for (const c of gone) {
      cars.takeParked(c);
      if (c.t < 10) this.d.game.clear_footprint(c.x, c.z, CAR_HALF[c.t][1] + 0.35);
    }
    this.unparked = gone.length;
  }

  private onTread(x: number, z: number) {
    const l = this.grid.get(Math.floor(x / 32) * 100003 + Math.floor(z / 32));
    if (!l) return false;
    for (const id of l) if (id & (1 << 30) && inQuad(this.treads[id & ~(1 << 30)].q, x, z)) return true;
    return false;
  }

  private parse(f: Float32Array) {
    let i = 0;
    const grow = (x: number, z: number) => {
      this.box[0] = Math.min(this.box[0], x);
      this.box[1] = Math.min(this.box[1], z);
      this.box[2] = Math.max(this.box[2], x);
      this.box[3] = Math.max(this.box[3], z);
    };
    while (i < f.length) {
      const k = f[i];
      if (k === 0) {
        const n = f[i + 1], h = f[i + 2], bld = f[i + 3], fx = f[i + 4], fz = f[i + 5], cx = f[i + 6], cz = f[i + 7];
        const pts = f.slice(i + 8, i + 8 + n * 2);
        i += 8 + n * 2;
        padOverride.set(padKey(cx, cz), h);
        for (let j = 0; j < n; j++) grow(pts[j * 2], pts[j * 2 + 1]);
        this.terraces.push({ pts, h, bld, fx, fz, rails: this.railsOf(pts, h, bld), surf: null });
      } else if (k === 1) {
        this.treads.push({ h: f[i + 1], q: f.slice(i + 2, i + 10), surf: null });
        i += 10;
      } else if (k === 2) {
        const n = f[i + 1];
        this.ramps.push({ w: f[i + 2], pts: f.slice(i + 3, i + 3 + n * 2) });
        i += 3 + n * 2;
      } else if (k === 3) {
        this.bumps.push(Array.from(f.slice(i + 1, i + 6)));
        i += 6;
      } else break;
    }
    // surfaces by 32 m cell
    const put = (x0: number, z0: number, x1: number, z1: number, id: number) => {
      for (let cz = Math.floor(z0 / 32); cz <= Math.floor(z1 / 32); cz++)
        for (let cx = Math.floor(x0 / 32); cx <= Math.floor(x1 / 32); cx++) {
          const key = cx * 100003 + cz;
          let l = this.grid.get(key);
          if (!l) this.grid.set(key, (l = []));
          l.push(id);
        }
    };
    const bb = (p: Float32Array) => {
      let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
      for (let j = 0; j < p.length; j += 2) (x0 = Math.min(x0, p[j])), (x1 = Math.max(x1, p[j])), (z0 = Math.min(z0, p[j + 1])), (z1 = Math.max(z1, p[j + 1]));
      return [x0, z0, x1, z1] as const;
    };
    this.terraces.forEach((t, id) => put(...bb(t.pts), id));
    this.treads.forEach((t, id) => put(...bb(t.q), id | (1 << 30)));
  }

  /** The edges with a railing: taller than RAIL_FROM over most of them, two in three by the seed. */
  private railsOf(pts: Float32Array, h: number, bld: number) {
    const n = pts.length / 2;
    const out: boolean[] = [];
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const mx = (pts[i * 2] + pts[j * 2]) / 2, mz = (pts[i * 2 + 1] + pts[j * 2 + 1]) / 2;
      const w = h - Math.max(terrainT(pts[i * 2], pts[i * 2 + 1]), terrainT(pts[j * 2], pts[j * 2 + 1]), terrainT(mx, mz));
      const len = Math.hypot(pts[j * 2] - pts[i * 2], pts[j * 2 + 1] - pts[i * 2 + 1]);
      out.push(w > RAIL_FROM && len > 1.2 && hash(bld * 31 + i) < 0.66);
    }
    return out;
  }

  /** Climb surfaces near (x, z): the platforms (solid, stood on) and the treads. */
  surfaces(x: number, z: number): readonly Surface[] {
    const cx = Math.floor(x / 32), cz = Math.floor(z / 32);
    const key = cx * 100003 + cz;
    if (key === this.nearKey) return this.near;
    this.nearKey = key;
    const seen = new Set<number>();
    const out: Surface[] = [];
    for (let dz = -1; dz <= 1; dz++)
      for (let dx = -1; dx <= 1; dx++)
        for (const id of this.grid.get((cx + dx) * 100003 + cz + dz) ?? []) {
          if (seen.has(id)) continue;
          seen.add(id);
          if (id & (1 << 30)) {
            const t = this.treads[id & ~(1 << 30)];
            t.surf ??= polySurface('box', t.q, 0, { pad: t.h, tag: -31 });
            out.push(t.surf);
          } else {
            const t = this.terraces[id];
            t.surf ??= polySurface('box', t.pts, 0, { pad: t.h, solid: 50, stand: true, rails: t.rails, gate: 0.35, tag: -30 });
            out.push(t.surf);
          }
        }
    this.near = out;
    return out;
  }

  update(_dt: number, px: number, pz: number) {
    if (this.building) {
      const t0 = performance.now();
      if (this.building.next().done) this.building = null;
      this.buildMs += performance.now() - t0;
      return;
    }
    const b = this.box;
    const dx = Math.max(b[0] - px, 0, px - b[2]), dz = Math.max(b[1] - pz, 0, pz - b[3]);
    const d = Math.hypot(dx, dz);
    if (!this.group && d < BUILD && this.terraces.length + this.treads.length) this.building = this.build();
    else if (this.group && d > DROP) this.drop();
  }

  /** Build now (debug, tests). */
  buildNow() {
    if (this.group) return;
    const it = this.building ?? this.build();
    while (!it.next().done);
    this.building = null;
  }

  private drop() {
    if (!this.group) return;
    this.d.scene.remove(this.group);
    this.group.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
    this.group = null;
  }

  private *build(): Generator<void> {
    const tx = hillTextures();
    const mat = (k: string, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ map: tx[k], roughness: 0.92, metalness: 0, ...extra });
    const accs: Record<string, Acc> = { yard: new Acc(), brick: new Acc(), rubble: new Acc(), block: new Acc(), plaster: new Acc(), iron: new Acc(), tread: new Acc(), setts: new Acc(), hump: new Acc(), ivy: new Acc() };
    // 1. platforms: the yard on top, the walls round it
    for (const t of this.terraces) this.terrace(t, accs);
    yield;
    // 2. stair walks
    for (const t of this.treads) this.tread(t, accs.tread);
    // 3. stone paving and humps on the steep lanes
    for (const r of this.ramps) this.ramp(r.pts, r.w, accs.setts);
    for (const b of this.bumps) {
      const [x, z, ax, az, len] = b;
      box(accs.hump, x, z, ax, az, len, 0.45, 0.02, 0.07, 0, false, HILL_TEX_M.hump[0]);
    }
    yield;
    const g = new THREE.Group();
    g.name = 'hillside';
    let tris = 0;
    for (const [k, a] of Object.entries(accs)) {
      if (a.empty) continue;
      const m = new THREE.Mesh(
        a.geo(),
        k === 'setts' || k === 'hump'
          ? mat(k, { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 })
          : k === 'iron'
            ? mat(k, { roughness: 0.6, metalness: 0.3 })
            : mat(k, k === 'ivy' ? { alphaTest: 0.45, side: THREE.DoubleSide } : k === 'yard' ? { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 } : {}),
      );
      m.name = `hill-${k}`;
      m.castShadow = k !== 'setts' && k !== 'hump' && k !== 'yard';
      m.receiveShadow = true;
      // (the lanes' paving bends with the land: let the terrain module cut its long edges)
      if (k !== 'setts' && k !== 'hump') m.geometry.userData.noSplit = true;
      tris += a.idx.length / 3;
      g.add(m);
    }
    this.tris = tris;
    this.group = g;
    this.d.scene.add(g);
  }

  /** A platform: its yard (level at h, or on the ground where that is higher) and its walls. */
  private terrace(t: Terrace, a: Record<string, Acc>) {
    const p = t.pts, n = p.length / 2, h = t.h;
    const [mu] = HILL_TEX_M.yard;
    // yard
    const contour: THREE.Vector2[] = [];
    for (let i = 0; i < n; i++) contour.push(new THREE.Vector2(p[i * 2], p[i * 2 + 1]));
    const faces = THREE.ShapeUtils.triangulateShape(contour, []);
    const y = a.yard;
    const base = y.p.length / 3;
    for (let i = 0; i < n; i++) {
      const x = p[i * 2], z = p[i * 2 + 1];
      const on = h - terrainT(x, z) >= 0.03;
      y.v(x, on ? 0.012 : 0.03, z, 0, 1, 0, x / mu, z / mu, h, on);
    }
    for (const [i0, i1, i2] of faces) {
      const ax = p[i1 * 2] - p[i0 * 2], az = p[i1 * 2 + 1] - p[i0 * 2 + 1];
      const bx = p[i2 * 2] - p[i0 * 2], bz = p[i2 * 2 + 1] - p[i0 * 2 + 1];
      // (up: the cross product's y is az bx - ax bz)
      if (az * bx - ax * bz >= 0) y.tri(base + i0, base + i1, base + i2);
      else y.tri(base + i0, base + i2, base + i1);
    }
    // walls, edge by edge, sampled every metre
    const area = (() => {
      let s = 0;
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        s += p[i * 2] * p[j * 2 + 1] - p[j * 2] * p[i * 2 + 1];
      }
      return s;
    })();
    let u = 0;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const x0 = p[i * 2], z0 = p[i * 2 + 1], x1 = p[j * 2], z1 = p[j * 2 + 1];
      const len = Math.hypot(x1 - x0, z1 - z0);
      if (len < 0.05) continue;
      const ex = (x1 - x0) / len, ez = (z1 - z0) / len;
      // outward normal (the polygon's winding by its signed area)
      const s = area >= 0 ? 1 : -1;
      const ox = s * ez, oz = -s * ex;
      const k = Math.max(1, Math.ceil(len));
      const ws: number[] = [];
      for (let q = 0; q <= k; q++) ws.push(h - terrainT(x0 + ((x1 - x0) * q) / k, z0 + ((z1 - z0) * q) / k));
      const hmax = Math.max(...ws);
      if (hmax <= 0.05) {
        u += len;
        continue;
      }
      // the wall's make by its height, the seed, and a whitewash near the house's front
      const r = hash(t.bld * 7 + i);
      const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
      const front = Math.hypot(mx - t.fx, mz - t.fz) < 9;
      const kind =
        front && hmax > 0.6 && hmax < 3.2 && r < 0.5 ? 'plaster' : hmax > 3 ? (r < 0.7 ? 'block' : 'rubble') : hmax > 1.5 ? (r < 0.6 ? 'rubble' : 'brick') : r < 0.75 ? 'brick' : 'plaster';
      const acc = a[kind];
      const [tu, tv] = HILL_TEX_M[kind];
      const u0 = kind === 'plaster' ? hash(t.bld * 13 + i) * 8 : u;
      let prev: [number, number] | null = null;
      for (let q = 0; q <= k; q++) {
        const x = x0 + ((x1 - x0) * q) / k, z = z0 + ((z1 - z0) * q) / k;
        const wy = ws[q];
        const uu = (u0 + (len * q) / k) / tu;
        // top at the platform (local 0 lifted by h), foot under the ground (local -(wall + FOOT))
        const top = acc.v(x, 0, z, ox, 0, oz, uu, 1, h, true);
        const foot = acc.v(x, -Math.max(wy, 0) - FOOT, z, ox, 0, oz, uu, 1 - (Math.max(wy, 0) + FOOT) / tv, h, true);
        if (prev && (ws[q] > 0.05 || ws[q - 1] > 0.05)) acc.quad(prev[0], top, foot, prev[1], ox, 0, oz);
        prev = [top, foot];
      }
      // ivy over the coping of the taller ones, now and then
      if (hmax > 1.1 && len > 2.5 && hash(t.bld * 19 + i) < 0.34) {
        const v0 = u / HILL_TEX_M.ivy[0], q0 = 0.1 + 0.25 * hash(t.bld * 23 + i), q1 = 0.65 + 0.35 * hash(t.bld * 29 + i);
        for (const [off, sh] of [[0.05, 0], [0.13, 0.37]]) {
          const e: number[] = [];
          for (const f of [q0, q1]) {
            const x = x0 + (x1 - x0) * f + ox * off, z = z0 + (z1 - z0) * f + oz * off, w = hmax + 0.1;
            e.push(a.ivy.v(x, 0.06, z, ox, 0, oz, v0 + sh + (len * f) / HILL_TEX_M.ivy[0], 1, h, true), a.ivy.v(x, -w, z, ox, 0, oz, v0 + sh + (len * f) / HILL_TEX_M.ivy[0], 1 - (w + 0.06) / HILL_TEX_M.ivy[1], h, true));
          }
          a.ivy.quad(e[0], e[1], e[3], e[2], ox, 0, oz);
        }
      }
      // a railing along it
      if (t.rails[i]) {
        const posts = Math.max(1, Math.round(len / 1.5));
        for (let q = 0; q <= posts; q++) {
          const x = x0 + ((x1 - x0) * q) / posts - ox * 0.08, z = z0 + ((z1 - z0) * q) / posts - oz * 0.08;
          box(a.iron, x, z, ex, ez, 0.045, 0.045, 0, RAIL_H, h, true);
        }
        const cx = (x0 + x1) / 2 - ox * 0.08, cz = (z0 + z1) / 2 - oz * 0.08;
        box(a.iron, cx, cz, ex, ez, len, 0.05, RAIL_H - 0.05, RAIL_H, h, true);
        box(a.iron, cx, cz, ex, ez, len, 0.03, RAIL_H * 0.5 - 0.02, RAIL_H * 0.5 + 0.02, h, true);
      }
      u += len;
    }
  }

  /** A tread: its level top (lifted by h) and its sides down into the ground. */
  private tread(t: Tread, a: Acc) {
    const q = t.q, h = t.h;
    // along the lane: q0 -> q1; across: q1 -> q2
    const lx = q[2] - q[0], lz = q[3] - q[1], ll = Math.hypot(lx, lz) || 1;
    const cxv = q[4] - q[2], czv = q[5] - q[3], cl = Math.hypot(cxv, czv) || 1;
    const uv = (x: number, z: number) => [((x - q[0]) * cxv + (z - q[1]) * czv) / cl, ((x - q[0]) * lx + (z - q[1]) * lz) / ll];
    const top: number[] = [];
    for (let i = 0; i < 4; i++) {
      const [u, v] = uv(q[i * 2], q[i * 2 + 1]);
      top.push(a.v(q[i * 2], 0, q[i * 2 + 1], 0, 1, 0, u, v, h, true));
    }
    a.quad(top[0], top[1], top[2], top[3], 0, 1, 0);
    const mx = (q[0] + q[4]) / 2, mz = (q[1] + q[5]) / 2;
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      const ax = q[i * 2], az = q[i * 2 + 1], bx = q[j * 2], bz = q[j * 2 + 1];
      let nx = bz - az, nz = -(bx - ax);
      const l = Math.hypot(nx, nz) || 1;
      nx /= l;
      nz /= l;
      if (nx * ((ax + bx) / 2 - mx) + nz * ((az + bz) / 2 - mz) < 0) (nx = -nx), (nz = -nz);
      const fa = terrainT(ax, az) - h - 0.3, fb = terrainT(bx, bz) - h - 0.3;
      const e = Math.hypot(bx - ax, bz - az);
      const v0 = a.v(ax, 0, az, nx, 0, nz, 0, 0, h, true), v1 = a.v(bx, 0, bz, nx, 0, nz, e, 0, h, true);
      const v2 = a.v(bx, fb, bz, nx, 0, nz, e, fb, h, true), v3 = a.v(ax, fa, az, nx, 0, nz, 0, fa, h, true);
      a.quad(v0, v1, v2, v3, nx, 0, nz);
    }
  }

  /** Stone paving along a lane (bends with the land, a hair over the asphalt). */
  private ramp(pts: Float32Array, w: number, a: Acc) {
    const n = pts.length / 2;
    if (n < 2) return;
    const [tu] = HILL_TEX_M.setts;
    let s = 0, prev: [number, number] | null = null;
    for (let i = 0; i < n; i++) {
      const i0 = Math.max(0, i - 1), i1 = Math.min(n - 1, i + 1);
      let dx = pts[i1 * 2] - pts[i0 * 2], dz = pts[i1 * 2 + 1] - pts[i0 * 2 + 1];
      const l = Math.hypot(dx, dz) || 1;
      dx /= l;
      dz /= l;
      if (i > 0) s += Math.hypot(pts[i * 2] - pts[i * 2 - 2], pts[i * 2 + 1] - pts[i * 2 - 1]);
      const x = pts[i * 2], z = pts[i * 2 + 1], hx = -dz * (w / 2), hz = dx * (w / 2);
      const l0 = a.v(x + hx, 0.05, z + hz, 0, 1, 0, -w / 2 / tu, s / tu), r0 = a.v(x - hx, 0.05, z - hz, 0, 1, 0, w / 2 / tu, s / tu);
      if (prev) a.quad(prev[0], l0, r0, prev[1], 0, 1, 0);
      prev = [l0, r0];
    }
  }

  /** Debug (`__kta.hill`). */
  stats() {
    return {
      terraces: this.terraces.length,
      treads: this.treads.length,
      ramps: this.ramps.length,
      bumps: this.bumps.length,
      built: !!this.group,
      tris: this.tris,
      setMs: Math.round(this.setMs),
      unparked: this.unparked,
      buildMs: Math.round(this.buildMs),
      box: this.box.map((v) => Math.round(v)),
      rails: this.terraces.reduce((s, t) => s + t.rails.filter(Boolean).length, 0),
    };
  }

  /** Debug: the platform or tread top (local, over the street) the core has at (x, z). */
  top(x: number, z: number) {
    return this.d.game.hill_top(x, z);
  }

  /** Debug: terraces and treads near (x, z) with their wall heights. */
  list(x: number, z: number, r = 20) {
    const out: { kind: string; i: number; h: number; local: number; wall: number; c: [number, number] }[] = [];
    this.terraces.forEach((t, i) => {
      let cx = 0, cz = 0, wall = 0;
      const n = t.pts.length / 2;
      for (let k = 0; k < n; k++) (cx += t.pts[k * 2] / n), (cz += t.pts[k * 2 + 1] / n), (wall = Math.max(wall, t.h - terrainT(t.pts[k * 2], t.pts[k * 2 + 1])));
      if (Math.hypot(cx - x, cz - z) < r) out.push({ kind: 'terrace', i, h: +t.h.toFixed(2), local: +(t.h - terrainT(cx, cz)).toFixed(2), wall: +wall.toFixed(2), c: [+cx.toFixed(1), +cz.toFixed(1)] });
    });
    this.treads.forEach((t, i) => {
      const cx = (t.q[0] + t.q[4]) / 2, cz = (t.q[1] + t.q[5]) / 2;
      if (Math.hypot(cx - x, cz - z) < r) out.push({ kind: 'tread', i, h: +t.h.toFixed(2), local: +(t.h - terrainT(cx, cz)).toFixed(2), wall: 0, c: [+cx.toFixed(1), +cz.toFixed(1)] });
    });
    return out;
  }
}
