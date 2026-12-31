// 경복궁's halls, gates and corridors as they are seen from their courts: the near form of what
// render/palace.ts draws from afar by the same outlines, heights and roof curve.
//
//   - tiles in real rolls with round ends and drip tiles, lime ridges with their figures; 강녕전 and
//     교태전 without a top ridge (무량갓), the tiles bent over the top
//   - rafters round and square with painted ends, boards between them, fanned at the corners
//   - brackets: wings at the columns, or stepped sets (다포) where the hall has them
//   - each bay by its kind: white papered doors folded back from an open room, lattice doors, bays
//     open right through under hung-up leaves, coral walls with windows
//   - terraces, flights with rounded cheeks, the lower terrace before 강녕전, low red rails
//
// What the named halls have comes from photographs of each (`SPECS`: bays from left to right as seen
// from the front, relative widths); metres are fitted to OpenStreetMap's outlines and are estimates.
// All of it is a generator that stops often: nothing here may hold a frame.
import * as THREE from 'three';
import { PAD_ON } from './terrain';
import { uvJ, uvP, type JoinCell, type PaintCell } from './palacetex';

type V3 = [number, number, number];
type UV = readonly [number, number];
export type FM = 'paint' | 'join' | 'tile' | 'lime' | 'stone' | 'block' | 'slab' | 'floor' | 'outer' | 'red' | 'net';

/** Growing vertex data of one material: small types, indexed quads, nothing copied at the end. */
export class FBuf {
  n = 0;
  ni = 0;
  p = new Float32Array(3 * 2048);
  t = new Float32Array(2 * 2048);
  pad = new Float32Array(2 * 2048);
  nm = new Int8Array(4 * 2048);
  c = new Uint8Array(3 * 2048);
  i = new Uint32Array(6 * 1024);
  room(v: number, i: number) {
    if (this.n + v > this.c.length / 3) {
      const k = this.c.length / 3 * 2;
      const g = <T extends Float32Array | Int8Array | Uint8Array>(a: T, s: number): T => {
        const b = new (a.constructor as new (n: number) => T)(k * s);
        b.set(a as never);
        return b;
      };
      this.p = g(this.p, 3);
      this.t = g(this.t, 2);
      this.pad = g(this.pad, 2);
      this.nm = g(this.nm, 4);
      this.c = g(this.c, 3);
    }
    if (this.ni + i > this.i.length) {
      const b = new Uint32Array(this.i.length * 2);
      b.set(this.i);
      this.i = b;
    }
  }
  geometry() {
    const g = new THREE.BufferGeometry(), n = this.n;
    g.setAttribute('position', new THREE.BufferAttribute(this.p.slice(0, n * 3), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(this.nm.slice(0, n * 4), 4, true));
    g.setAttribute('uv', new THREE.BufferAttribute(this.t.slice(0, n * 2), 2));
    g.setAttribute('color', new THREE.BufferAttribute(this.c.slice(0, n * 3), 3, true));
    g.setAttribute('ktaPad', new THREE.BufferAttribute(this.pad.slice(0, n * 2), 2));
    g.setIndex(new THREE.BufferAttribute(n < 65536 ? new Uint16Array(this.i.subarray(0, this.ni)) : this.i.slice(0, this.ni), 1));
    return g;
  }
}

/** One of a building's four walls: a point is (s along it, y, o outward), s to the right as seen from outside. */
interface Side { cx: number; cz: number; tx: number; tz: number; nx: number; nz: number }
const side = (d: number, ba: number, bb: number): Side =>
  d === 0 ? { cx: 0, cz: bb, tx: 1, tz: 0, nx: 0, nz: 1 } : d === 1 ? { cx: ba, cz: 0, tx: 0, tz: -1, nx: 1, nz: 0 } : d === 2 ? { cx: 0, cz: -bb, tx: -1, tz: 0, nx: 0, nz: -1 } : { cx: -ba, cz: 0, tx: 0, tz: 1, nx: -1, nz: 0 };
const at = (S: Side, s: number, y: number, o: number): V3 => [S.cx + S.tx * s + S.nx * o, y, S.cz + S.tz * s + S.nz * o];

const FULL: readonly [UV, UV, UV, UV] = [[0, 0], [1, 0], [1, 1], [0, 1]];

export class Fine {
  readonly b = new Map<FM, FBuf>();
  private o = [0, 0, 1, 0, 0, 0];
  frame(x: number, z: number, ux: number, uz: number, pad: number | null) {
    this.o = [x, z, ux, uz, pad ?? 0, pad === null ? 0 : PAD_ON];
  }
  get bends() {
    return !this.o[5];
  }
  private buf(m: FM) {
    let b = this.b.get(m);
    if (!b) this.b.set(m, (b = new FBuf()));
    return b;
  }
  private vert(b: FBuf, q: V3, n: V3, t: UV, k: number) {
    const i = b.n++, [ox, oz, ux, uz, pad, on] = this.o;
    b.p[i * 3] = ox + ux * q[0] - uz * q[2];
    b.p[i * 3 + 1] = q[1];
    b.p[i * 3 + 2] = oz + uz * q[0] + ux * q[2];
    b.nm[i * 4] = Math.round(127 * (ux * n[0] - uz * n[2]));
    b.nm[i * 4 + 1] = Math.round(127 * n[1]);
    b.nm[i * 4 + 2] = Math.round(127 * (uz * n[0] + ux * n[2]));
    b.t[i * 2] = t[0];
    b.t[i * 2 + 1] = t[1];
    b.c[i * 3] = b.c[i * 3 + 1] = b.c[i * 3 + 2] = Math.max(0, Math.min(255, k * this.shade * 255));
    b.pad[i * 2] = pad;
    b.pad[i * 2 + 1] = on;
    return i;
  }
  /** Corners anticlockwise as seen; `k` how light (one for all, or one a corner); N: normals of its own. */
/** Shade on everything drawn (the inside of a gate gets no sky). */
  shade = 1;
  quad(m: FM, A: V3, B: V3, C: V3, D: V3, t: readonly UV[], k: number | readonly number[] = 1, N?: readonly V3[]) {
    // (the diagonals, so that a corner pulled to a point still has a face)
    const ax = C[0] - A[0], ay = C[1] - A[1], az = C[2] - A[2], bx = D[0] - B[0], by = D[1] - B[1], bz = D[2] - B[2];
    const x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, l = Math.hypot(x, y, z);
    if (l < 1e-8) return;
    const n: V3 = [x / l, y / l, z / l], b = this.buf(m);
    b.room(4, 6);
    const kk = typeof k === 'number' ? [k, k, k, k] : k;
    const i = this.vert(b, A, N?.[0] ?? n, t[0], kk[0]);
    this.vert(b, B, N?.[1] ?? n, t[1], kk[1]);
    this.vert(b, C, N?.[2] ?? n, t[2], kk[2]);
    this.vert(b, D, N?.[3] ?? n, t[3], kk[3]);
    const q = b.i;
    q[b.ni++] = i;
    q[b.ni++] = i + 1;
    q[b.ni++] = i + 2;
    q[b.ni++] = i;
    q[b.ni++] = i + 2;
    q[b.ni++] = i + 3;
  }
  /** A flat convex shape as a fan, one normal. */
  fan(m: FM, p: readonly V3[], n: V3, t: readonly UV[], k = 1) {
    const b = this.buf(m);
    b.room(p.length, (p.length - 2) * 3);
    let i0 = 0;
    p.forEach((q, j) => {
      const i = this.vert(b, q, n, t[j], k);
      if (!j) i0 = i;
      if (j > 1) (b.i[b.ni++] = i0), (b.i[b.ni++] = i - 1), (b.i[b.ni++] = i);
    });
  }
  /** Triangles over shared corners, one normal. */
  tris(m: FM, p: readonly V3[], f: readonly number[][], n: V3, t: readonly UV[], k: number, flip: boolean) {
    const b = this.buf(m);
    b.room(p.length, f.length * 3);
    const i0 = b.n;
    p.forEach((q, j) => this.vert(b, q, n, t[j], k));
    for (const [x, y, z] of f) (b.i[b.ni++] = i0 + x), (b.i[b.ni++] = i0 + (flip ? z : y)), (b.i[b.ni++] = i0 + (flip ? y : z));
  }
  /** An upright panel on a wall, showing one picture (`c`), or part of it (u0..u1, v0..v1). */
  panel(m: 'paint' | 'join', c: PaintCell | JoinCell, S: Side, s0: number, s1: number, y0: number, y1: number, o: number, k: number | readonly number[] = 1, u0 = 0, u1 = 1, v0 = 0, v1 = 1) {
    const f = (m === 'paint' ? uvP : uvJ) as (c: string, u: number, v: number) => UV;
    this.quad(m, at(S, s0, y0, o), at(S, s1, y0, o), at(S, s1, y1, o), at(S, s0, y1, o), [f(c, u0, v0), f(c, u1, v0), f(c, u1, v1), f(c, u0, v1)], k);
  }
  /** A bar or board on a wall from o0 (inside) out to o1: its front, top, bottom and ends. */
  bar(m: 'paint' | 'join', c: PaintCell | JoinCell, S: Side, s0: number, s1: number, y0: number, y1: number, o0: number, o1: number, k = 1, ends = true, front: PaintCell | JoinCell = c) {
    const f = (m === 'paint' ? uvP : uvJ) as (c: string, u: number, v: number) => UV, T = FULL.map(([u, v]) => f(c, u, v));
    this.panel(m, front, S, s0, s1, y0, y1, o1, k);
    this.quad(m, at(S, s0, y0, o0), at(S, s1, y0, o0), at(S, s1, y0, o1), at(S, s0, y0, o1), T, k * 0.8);
    this.quad(m, at(S, s0, y1, o1), at(S, s1, y1, o1), at(S, s1, y1, o0), at(S, s0, y1, o0), T, k);
    if (!ends) return;
    this.quad(m, at(S, s0, y0, o0), at(S, s0, y0, o1), at(S, s0, y1, o1), at(S, s0, y1, o0), T, k * 0.9);
    this.quad(m, at(S, s1, y0, o1), at(S, s1, y0, o0), at(S, s1, y1, o0), at(S, s1, y1, o1), T, k * 0.9);
  }
  /** Stone in metres: a box's sides and top; long runs are cut where the ground bends. */
  slabBox(m: FM, x0: number, x1: number, z0: number, z1: number, y0: number, y1: number, k = 1, top: FM = 'slab') {
    const n = this.bends ? Math.max(1, Math.ceil((x1 - x0) / 5)) : 1, q = this.bends ? Math.max(1, Math.ceil((z1 - z0) / 5)) : 1;
    const U = m === 'block' ? 4.8 : 2.4, V = m === 'block' ? 1.2 : 2.4;
    for (let i = 0; i < n; i++) {
      const a = x0 + ((x1 - x0) * i) / n, b = x0 + ((x1 - x0) * (i + 1)) / n;
      this.quad(m, [a, y0, z1], [b, y0, z1], [b, y1, z1], [a, y1, z1], [[a / U, (y0 - y1) / V], [b / U, (y0 - y1) / V], [b / U, 0], [a / U, 0]], k);
      this.quad(m, [b, y0, z0], [a, y0, z0], [a, y1, z0], [b, y1, z0], [[-b / U, (y0 - y1) / V], [-a / U, (y0 - y1) / V], [-a / U, 0], [-b / U, 0]], k);
      for (let j = 0; j < q; j++) {
        const c = z0 + ((z1 - z0) * j) / q, d = z0 + ((z1 - z0) * (j + 1)) / q;
        this.quad(top, [a, y1, d], [b, y1, d], [b, y1, c], [a, y1, c], [[a / 2.4, -d / 2.4], [b / 2.4, -d / 2.4], [b / 2.4, -c / 2.4], [a / 2.4, -c / 2.4]], k);
      }
    }
    for (let j = 0; j < q; j++) {
      const c = z0 + ((z1 - z0) * j) / q, d = z0 + ((z1 - z0) * (j + 1)) / q;
      this.quad(m, [x1, y0, d], [x1, y0, c], [x1, y1, c], [x1, y1, d], [[-d / U, (y0 - y1) / V], [-c / U, (y0 - y1) / V], [-c / U, 0], [-d / U, 0]], k);
      this.quad(m, [x0, y0, c], [x0, y0, d], [x0, y1, d], [x0, y1, c], [[c / U, (y0 - y1) / V], [d / U, (y0 - y1) / V], [d / U, 0], [c / U, 0]], k);
    }
  }
  /** A round or square upright: n sides. */
  post(x: number, z: number, y0: number, y1: number, r: number, n: number) {
    const sq = n === 4;
    for (let i = 0; i < n; i++) {
      const a = (-(i + (sq ? 0.5 : 0)) / n) * Math.PI * 2, b = (-(i + 1 + (sq ? 0.5 : 0)) / n) * Math.PI * 2, R = sq ? r * 1.414 : r;
      const na: V3 = [Math.cos(a), 0, Math.sin(a)], nb: V3 = [Math.cos(b), 0, Math.sin(b)], u0 = (i % 4) / 4, u1 = u0 + 0.25;
      this.quad('join', [x + na[0] * R, y0, z + na[2] * R], [x + nb[0] * R, y0, z + nb[2] * R], [x + nb[0] * R, y1, z + nb[2] * R], [x + na[0] * R, y1, z + na[2] * R], [uvJ('post', u0, 0), uvJ('post', u1, 0), uvJ('post', u1, 1), uvJ('post', u0, 1)], 1, sq ? undefined : [na, nb, nb, na]);
    }
  }
  /** The stone under a post: a square block, tapering. */
  foot(x: number, z: number, y0: number, y1: number, r0: number, r1: number) {
    const c = [[-1, 1], [1, 1], [1, -1], [-1, -1]];
    for (let i = 0; i < 4; i++) {
      const [a, b] = [c[i], c[(i + 1) % 4]];
      this.quad('stone', [x + a[0] * r0, y0, z + a[1] * r0], [x + b[0] * r0, y0, z + b[1] * r0], [x + b[0] * r1, y1, z + b[1] * r1], [x + a[0] * r1, y1, z + a[1] * r1], [[0, 0], [r0, 0], [r0, y1 - y0], [0, y1 - y0]], 1);
    }
    this.quad('stone', [x - r1, y1, z + r1], [x + r1, y1, z + r1], [x + r1, y1, z - r1], [x - r1, y1, z - r1], [[0, 0], [r1, 0], [r1, r1], [0, r1]], 1);
  }
  /** A board cut to a shape (o outward, y up), `th` thick, standing square to the wall at s. */
  cut(S: Side, s: number, shape: Shape, y: number, th: number, cell: PaintCell, edge: PaintCell, k = 1, scale = 1, mat: 'paint' | 'lime' = 'paint') {
    const P = shape.p, n = P.length;
    for (const q of [1, -1]) {
      const pts = P.map(([o, h]) => at(S, s + (q * th) / 2, y + h * scale, o * scale)), t = P.map(([o, h]) => (mat === 'paint' ? uvP(cell, (o - shape.x0) / (shape.x1 - shape.x0), (h - shape.y0) / (shape.y1 - shape.y0)) : ([o, h] as UV)));
      this.tris(mat, pts, shape.f, [S.tx * q, 0, S.tz * q], t, k, q < 0);
    }
    const E = FULL.map(([u, v]) => (mat === 'paint' ? uvP(edge, v, u) : ([u * th, v] as UV)));
    for (let i = 0; i < n; i++) {
      const a = P[i], b = P[(i + 1) % n];
      this.quad(mat, at(S, s - th / 2, y + a[1] * scale, a[0] * scale), at(S, s + th / 2, y + a[1] * scale, a[0] * scale), at(S, s + th / 2, y + b[1] * scale, b[0] * scale), at(S, s - th / 2, y + b[1] * scale, b[0] * scale), E, k);
    }
  }
}

interface Shape { p: [number, number][]; f: number[][]; x0: number; x1: number; y0: number; y1: number }
/** A closed outline (anticlockwise in o to the right, y up). */
function shape(p: [number, number][]): Shape {
  const v = p.map(([x, y]) => new THREE.Vector2(x, y));
  if (THREE.ShapeUtils.isClockWise(v)) (p.reverse(), v.reverse());
  const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]);
  // (o to the right and s towards the eye: faces as they come are seen from +s when turned)
  return { p, f: THREE.ShapeUtils.triangulateShape(v, []).map(([a, b, c]) => [a, c, b]), x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
}

/** Bracket boards: the wing of an 익공, the tongue of a stepped set turned up (앙서) and the last one cut plain. */
const WING = shape([[-0.12, 0], [0.42, -0.02], [0.62, 0.06], [0.8, 0.2], [1.06, 0.3], [0.92, 0.36], [0.76, 0.35], [0.66, 0.4], [0.7, 0.5], [0.56, 0.5], [0.5, 0.42], [0.4, 0.44], [-0.12, 0.44]]);
const TONGUE = shape([[-0.12, 0], [0.1, 0], [0.2, -0.07], [0.36, -0.1], [0.5, -0.02], [0.58, 0.16], [0.66, 0.24], [0.52, 0.22], [0.42, 0.1], [0.3, 0.06], [0.24, 0.2], [-0.12, 0.2]]);
/** Roof figures in outline: the little watchers on the hips, the dragon head behind them, the great finial of a ridge. */
const FIGURE = shape([[-0.11, 0], [0.13, 0], [0.1, 0.1], [0.12, 0.2], [0.07, 0.29], [0.1, 0.36], [0.05, 0.45], [-0.03, 0.45], [-0.05, 0.35], [-0.12, 0.25], [-0.07, 0.12]]);
const DRAGON = shape([[-0.3, 0], [0.3, 0], [0.44, 0.13], [0.3, 0.2], [0.42, 0.34], [0.2, 0.36], [0.1, 0.52], [-0.05, 0.42], [-0.26, 0.5], [-0.2, 0.28], [-0.34, 0.2]]);
const FINIAL = shape([[-0.4, 0], [0.36, 0], [0.46, 0.3], [0.3, 0.5], [0.42, 0.76], [0.2, 1.02], [0.06, 1.32], [-0.2, 1.26], [-0.1, 1.04], [-0.3, 0.96], [-0.42, 0.55]]);

// ---------------------------------------------------------------- what each hall is

/** Bays: W white doors folded back, L lattice doors, F fretted doors, O open through, P coral wall and window, Q coral wall, D lattice pair, B boards. */
export interface Spec {
  bays?: string;
  widths?: number[];
  back?: string;
  ends?: string;
  /** No top ridge: the tiles run over (무량갓). */
  bent?: boolean;
  /** Stepped bracket sets between the columns too, this many a side of each bay. */
  sets?: number;
  /** Terrace: height, and how far it reaches beyond the walls in front, at the sides, behind. */
  base: number;
  terrace: [number, number, number];
  /** Floor over the terrace, columns over the terrace. */
  floor: number;
  body: number;
  ov: number;
  /** Eaves over the head beams. */
  eave: number;
  /** Flights at the front terrace edge: from, to (m from the middle), how: s stone, w wood, c stone with rounded cheeks. */
  steps?: [number, number, string][];
  /** A lower terrace before the hall: half width, depth, height. */
  low?: [number, number, number];
  /** Paved way south from the steps: half width, length. */
  way?: [number, number];
  plaque?: [string, string, string];
  gable?: 'brick';
  /** Small arched doors in the terrace's ends. */
  jade?: boolean;
}

export const SPECS: Record<string, Spec> = {
  사정전: { bays: 'WLWLW', widths: [1, 1, 1.75, 1, 1], back: 'LLWLL', ends: 'LLL', sets: 3, base: 1.25, terrace: [2.6, 2.2, 1.8], floor: 0.34, body: 3.75, ov: 2.5, eave: 0.85, steps: [[-2.3, 2.3, 'c'], [-4.4, -2.75, 'w'], [2.75, 4.4, 'w'], [-6.6, -4.4, 's'], [4.4, 6.6, 's']], way: [2.15, 9.2], plaque: ['思政殿', '사정전', 'gold'] },
  강녕전: { bays: 'FWWWOOOWWWF', widths: [0.8, 1, 1, 1, 1.32, 1.3, 1.32, 1, 1, 1, 0.8], back: 'LPPPOOOPPPL', ends: 'LPPL', bent: true, base: 1.3, terrace: [1.7, 1.6, 1.4], floor: 0.5, body: 3.75, ov: 2.5, eave: 0.3, low: [8.7, 6.4, 1.05], steps: [[-3.1, 3.1, 'c']], way: [2.0, 15.2], plaque: ['康寧殿', '강녕전', 'gold'] },
  교태전: { bays: 'FWWOOOWWF', widths: [0.85, 1, 1, 1.14, 1.1, 1.14, 1, 1, 0.85], back: 'LPPOOOPPL', ends: 'LPL', bent: true, base: 1.2, terrace: [3.0, 0.9, 1.2], floor: 0.5, body: 3.65, ov: 2.3, eave: 0.3, steps: [[-1.6, 1.6, 's'], [-2.4, -1.6, 'w'], [1.6, 2.4, 'w'], [-5.0, -2.4, 's'], [2.4, 5.0, 's']], way: [1.7, 9.4], plaque: ['交泰殿', '교태전', 'gold'], jade: true },
  천추전: { bays: 'LWOOWL', back: 'LPPPPL', ends: 'LPP', base: 0.95, terrace: [1.5, 1.3, 1.1], floor: 0.35, body: 3.2, ov: 1.65, eave: 0.25, gable: 'brick', steps: [[-1.5, 1.5, 's']], plaque: ['千秋殿', '천추전', 'white'] },
  만춘전: { bays: 'LWOOWL', back: 'LPPPPL', ends: 'LPP', base: 0.95, terrace: [1.5, 1.3, 1.1], floor: 0.35, body: 3.2, ov: 1.65, eave: 0.25, gable: 'brick', steps: [[-1.5, 1.5, 's']], plaque: ['萬春殿', '만춘전', 'white'] },
  연생전: { bays: 'PWOWP', back: 'LPPPL', ends: 'PP', base: 0.9, terrace: [1.4, 1.2, 1.1], floor: 0.4, body: 3.2, ov: 1.7, eave: 0.25, steps: [[-1.5, 1.5, 's']], plaque: ['延生殿', '연생전', 'white'] },
  경성전: { bays: 'PWOWP', back: 'LPPPL', ends: 'PP', base: 0.9, terrace: [1.4, 1.2, 1.1], floor: 0.4, body: 3.2, ov: 1.7, eave: 0.25, steps: [[-1.5, 1.5, 's']], plaque: ['慶成殿', '경성전', 'white'] },
};

/** The roof both forms share: half length a and depth b at the eaves (height y), ridge half length r, its foot at tg up the slope, H high. */
export interface RoofForm { a: number; b: number; r: number; tg: number; H: number; y: number; lift: number; white: boolean; bent?: boolean; sag?: number }
export const rise = (R: RoofForm, t: number) => {
  const f = (q: number) => R.H * (0.72 * q + 0.28 * q ** 2.3);
  if (!R.bent || t < 0.8) return f(t);
  // (the slope eases off to level at the top)
  const g = R.H * (0.72 + 0.28 * 2.3 * 0.8 ** 1.3), d = t - 0.8;
  return f(0.8) + g * (d - (d * d) / 0.4);
};
export const halfLen = (R: RoofForm, t: number) => (R.tg <= 0 ? R.a : t < R.tg ? R.a - ((R.a - R.r) * t) / R.tg : R.r + 0.35);
export const turnUp = (R: RoofForm, t: number, s: number) => R.lift * Math.abs(s) ** 4 * (R.tg <= 0 ? 1 : Math.max(0, 1 - t / R.tg) ** 1.5) + (R.sag ?? 0) * s * s * Math.min(1, t * 1.4);

const PITCH = 0.3;

/** Tiles, ridges, ends, gables. */
function* roofFine(B: Fine, R: RoofForm, gable: 'brick' | undefined, bodyA: number, bodyB: number): Generator<void> {
  const { a, b, y, tg } = R, hip = tg > 0;
  const top = hip ? tg : 0;
  const ts = hip ? [0, tg * 0.25, tg * 0.5, tg * 0.75, tg - 1e-5, tg, tg + (1 - tg) * 0.3, tg + (1 - tg) * 0.55, tg + (1 - tg) * 0.8, tg + (1 - tg) * 0.91, 1] : [0, 0.25, 0.5, 0.75, 1];
  const ns = Math.max(6, Math.min(40, Math.round((2 * a) / 1.8)));
  const pt = (t: number, s: number): V3 => [s * halfLen(R, t), y + rise(R, t) + turnUp(R, t, s), b * (1 - t)];
  const nz = (t: number): [number, number] => {
    const e = 0.015, t0 = Math.max(0, t - e), t1 = Math.min(1, t + e), g = (rise(R, t1) - rise(R, t0)) / (t1 - t0) / b, l = Math.hypot(g, 1);
    return [1 / l, g / l];
  };
  for (const sg of [1, -1]) {
    const T = (p: V3): V3 => [p[0] * sg, p[1], p[2] * sg];
    let v = 0;
    for (let i = 0; i + 1 < ts.length; i++) {
      const t0 = ts[i], t1 = ts[i + 1];
      if (t1 - t0 < 1e-3) continue;
      const dv = Math.hypot(b * (t1 - t0), rise(R, t1) - rise(R, t0)) / 1.2, [y0, z0] = nz(t0), [y1, z1] = nz(t1);
      const n0: V3 = [0, y0, z0 * sg], n1: V3 = [0, y1, z1 * sg];
      for (let j = 0; j < ns; j++) {
        const s0 = (j / ns) * 2 - 1, s1 = ((j + 1) / ns) * 2 - 1, A = pt(t0, s0), Q = pt(t0, s1), C = pt(t1, s1), D = pt(t1, s0);
        B.quad('tile', T(A), T(Q), T(C), T(D), [[A[0] / 1.2, v], [Q[0] / 1.2, v], [C[0] / 1.2, v + dv], [D[0] / 1.2, v + dv]], 0.72, [n0, n0, n1, n1]);
      }
      v += dv;
      yield;
    }
    // the rolls (수키와) down the joints, their round ends, a drip tile between each two
    const N = Math.floor((a - 0.12) / PITCH);
    for (let k = -N; k < N; k++) {
      const x = (k + 0.5) * PITCH, ax = Math.abs(x), tm = !hip || ax <= R.r + 0.1 ? 1 : ((a - ax) / (a - R.r)) * tg;
      if (tm < 0.02) continue;
      const m = Math.max(2, Math.ceil(tm * (R.bent ? 9 : 6))), u0 = (((k % 4) + 4) % 4) * 0.25;
      const line: V3[] = [], nn: [number, number][] = [];
      let len = 0;
      const lv: number[] = [];
      for (let j = 0; j <= m; j++) {
        const t = (tm * j) / m, p: V3 = [x, y + rise(R, t) + turnUp(R, t, x / halfLen(R, t)), b * (1 - t) + (j ? 0 : 0.05)];
        if (j) len += Math.hypot(p[1] - line[j - 1][1], p[2] - line[j - 1][2]);
        lv.push(len / 1.2);
        line.push(p);
        nn.push(nz(t));
      }
      const pr = [[-0.078, -0.01, -0.9, 0.4], [-0.045, 0.062, -0.55, 0.83], [0.045, 0.062, 0.55, 0.83], [0.078, -0.01, 0.9, 0.4]];
      const V = (j: number, q: number): V3 => T([line[j][0] + pr[q][0], line[j][1] + pr[q][1], line[j][2]]);
      const W = (j: number, q: number): V3 => [pr[q][2] * sg, pr[q][3] * nn[j][0], pr[q][3] * nn[j][1] * sg];
      const light = 0.92 + 0.2 * (((k * 7919) & 15) / 15);
      for (let j = 0; j < m; j++) for (let q = 0; q < 3; q++) {
        const ua = u0 + 0.08 + q * 0.03, ub = ua + 0.03;
        B.quad('tile', V(j, q), V(j, q + 1), V(j + 1, q + 1), V(j + 1, q), [[ua, lv[j]], [ub, lv[j]], [ub, lv[j + 1]], [ua, lv[j + 1]]], light, [W(j, q), W(j, q + 1), W(j + 1, q + 1), W(j + 1, q)]);
      }
      tileEnds(B, (dx, dy, o) => T([x + dx, line[0][1] + dy, b + 0.055 + o]), [0, 0, sg]);
      if (!(k & 3)) yield;
    }
    yield;
    if (!hip) continue;
    // the end slopes
    const x1 = R.r - 0.1, ne = Math.max(4, Math.round((2 * b) / 1.8)), mt = [0, tg * 0.25, tg * 0.5, tg * 0.75, tg];
    const ae = (t: number, s: number): V3 => [a - ((a - x1) * t) / tg, y + rise(R, t) + turnUp(R, t, s) + (R.sag ?? 0) * (1 - s * s) * Math.min(1, t * 1.4), -s * b * (1 - t)];
    const en = (t: number): V3 => {
      const e = 0.01, g = ((rise(R, Math.min(tg, t + e)) - rise(R, Math.max(0, t - e))) / (Math.min(tg, t + e) - Math.max(0, t - e))) * (tg / (a - x1)), l = Math.hypot(g, 1);
      return [(g / l) * sg, 1 / l, 0];
    };
    let w = 0;
    for (let i = 0; i < 4; i++) {
      const A0 = ae(mt[i], 0), A1 = ae(mt[i + 1], 0), dv = Math.hypot(A1[0] - A0[0], A1[1] - A0[1]) / 1.2, n0 = en(mt[i]), n1 = en(mt[i + 1]);
      for (let j = 0; j < ne; j++) {
        const s0 = (j / ne) * 2 - 1, s1 = ((j + 1) / ne) * 2 - 1, A = ae(mt[i], s0), Q = ae(mt[i], s1), C = ae(mt[i + 1], s1), D = ae(mt[i + 1], s0);
        B.quad('tile', T(A), T(Q), T(C), T(D), [[-A[2] / 1.2, w], [-Q[2] / 1.2, w], [-C[2] / 1.2, w + dv], [-D[2] / 1.2, w + dv]], 0.72, [n0, n0, n1, n1]);
      }
      w += dv;
    }
    yield;
    const Ne = Math.floor((b - 0.12) / PITCH);
    for (let k = -Ne; k < Ne; k++) {
      const z = (k + 0.5) * PITCH, tm = Math.min(tg, 1 - Math.abs(z) / b), m = Math.max(1, Math.ceil((tm / tg) * 4)), u0 = (((k % 4) + 4) % 4) * 0.25;
      if (tm < 0.02) continue;
      const P = (j: number): V3 => {
        const t = (tm * j) / m, p = ae(t, -z / (b * (1 - t)));
        return [p[0] + (j ? 0 : 0.05), p[1], z];
      };
      const pr = [[0.078, -0.01, 0.9, 0.4], [0.045, 0.062, 0.55, 0.83], [-0.045, 0.062, -0.55, 0.83], [-0.078, -0.01, -0.9, 0.4]];
      for (let j = 0; j < m; j++) {
        const A = P(j), C = P(j + 1), n0 = en((tm * j) / m), n1 = en((tm * (j + 1)) / m);
        const V = (p: V3, q: number): V3 => T([p[0], p[1] + pr[q][1], p[2] + pr[q][0]]), W = (n: V3, q: number): V3 => [n[0] * pr[q][3], n[1] * pr[q][3], pr[q][2] * sg];
        for (let q = 0; q < 3; q++) {
          const ua = u0 + 0.08 + q * 0.03;
          B.quad('tile', V(A, q), V(A, q + 1), V(C, q + 1), V(C, q), [[ua, j * 0.6], [ua + 0.03, j * 0.6], [ua + 0.03, j * 0.6 + 0.6], [ua, j * 0.6 + 0.6]], 1, [W(n0, q), W(n0, q + 1), W(n1, q + 1), W(n1, q)]);
        }
      }
      const E = P(0);
      tileEnds(B, (dx, dy, o) => T([a + 0.055 + o, E[1] + dy, z - dx]), [sg, 0, 0]);
      if (!(k & 7)) yield;
    }
    yield;
  }
  // gables: boards or brick set back, the barge boards, tile ends along the verge
  for (const sg of [1, -1]) {
    const S: Side = { cx: 0, cz: 0, tx: 0, tz: -sg, nx: sg, nz: 0 };
    const gx = hip ? R.r - 0.55 : bodyA + 0.1, ve = hip ? R.r + 0.33 : a, up = (t: number) => y + rise(R, t) + (hip ? (R.sag ?? 0) * Math.min(1, t * 1.4) : turnUp(R, 0, 1));
    const n = 8, foot = hip ? up(tg) : y - 0.2;
    for (let i = 0; i < n; i++) {
      const t0 = top + ((1 - top) * i) / n, t1 = top + ((1 - top) * (i + 1)) / n;
      for (const q of [1, -1]) {
        const s0 = q * b * (1 - t0), s1 = q * b * (1 - t1), y0 = up(t0) - 0.1, y1 = up(t1) - 0.1;
        const L = b * (1 - top), [sa, sb, ya, yb] = q < 0 ? [s0, s1, y0, y1] : [s1, s0, y1, y0];
        const cell = gable ? 'gablebrick' : 'post', uf = (s: number, yy: number) => uvJ(cell, Math.max(0, Math.min(1, gable ? 0.5 + s / (2 * L) : 0.5 + (yy - foot) / 6)), Math.max(0, Math.min(1, gable ? (yy - foot) / (2 * L * 0.66) : 0.5 + s / (2 * L))));
        // (맞배: no boards out under the eaves)
        if (hip || t0 > 1 - bodyB / b - 0.06) B.quad('join', at(S, sa, foot - 0.05, gx), at(S, sb, foot - 0.05, gx), at(S, sb, yb, gx), at(S, sa, ya, gx), [uf(sa, foot), uf(sb, foot), uf(sb, yb), uf(sa, ya)], gable ? 0.9 : 0.8);
        // the underside of the verge and the board along it
        B.quad('join', at(S, sa, ya - 0.02, gx), at(S, sb, yb - 0.02, gx), at(S, sb, yb - 0.02, ve - 0.02), at(S, sa, ya - 0.02, ve - 0.02), FULL.map(([u, v]) => uvJ('plain', u, v)), 0.55);
        B.quad('join', at(S, sa, ya - 0.34, ve - 0.05), at(S, sb, yb - 0.34, ve - 0.05), at(S, sb, yb + 0.04, ve - 0.05), at(S, sa, ya + 0.04, ve - 0.05), FULL.map(([u, v]) => uvJ('post', v, u)), 1);
        B.quad('join', at(S, sb, yb - 0.34, ve - 0.1), at(S, sa, ya - 0.34, ve - 0.1), at(S, sa, ya, ve - 0.1), at(S, sb, yb, ve - 0.1), FULL.map(([u, v]) => uvJ('post', v, u)), 0.7);
      }
    }
    yield;
    // (short tiles laid across the edge: their round ends hang all along it)
    const run = Math.hypot(b * (1 - top), up(1) - up(top)), m = Math.floor(run / 0.27);
    for (let i = 0; i < m; i++) for (const q of [1, -1]) {
      const t = top + ((1 - top) * (i + 0.5)) / m, yy = up(t) + 0.03, s = q * b * (1 - t);
      disc(B, (dx, dy) => at(S, s + dx, yy + dy, ve + 0.02), 0.085, [sg, 0, 0]);
      const p = at(S, s, yy, ve + 0.02), k = at(S, s, yy, ve - 0.4);
      B.quad('tile', [p[0], p[1] + 0.085, p[2] - 0.08], [p[0], p[1] + 0.085, p[2] + 0.08], [k[0], k[1] + 0.085, k[2] + 0.08], [k[0], k[1] + 0.085, k[2] - 0.08], sg > 0 ? [[0.13, 0], [0.1, 0], [0.1, 0.3], [0.13, 0.3]] : [[0.1, 0], [0.13, 0], [0.13, 0.3], [0.1, 0.3]], 0.9, [[0, 1, 0], [0, 1, 0], [0, 1, 0], [0, 1, 0]]);
    }
    yield;
  }
  yield* ridges(B, R, bodyA);
}

/** A tile end: eight sides, the flower on it. `f`: across, up → a point. */
function disc(B: Fine, f: (dx: number, dy: number) => V3, r: number, n: V3, cell: PaintCell = 'tileEnd', k = 1) {
  const p: V3[] = [], t: UV[] = [];
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) / 8) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    p.push(f(c * r, s * r));
    t.push(uvP(cell, 0.5 + c * 0.5, 0.5 + s * 0.5));
  }
  B.fan('paint', p, n, t, k);
}
function tileEnds(B: Fine, f: (dx: number, dy: number, o: number) => V3, n: V3) {
  disc(B, (x, y) => f(x, y + 0.005, 0.01), 0.088, n);
  // the drip tile beside it: a shallow bow
  const p: V3[] = [], t: UV[] = [];
  for (let i = 0; i <= 4; i++) {
    const a = Math.PI + (i / 4) * Math.PI;
    p.push(f(PITCH / 2 + Math.cos(a) * 0.105, 0.0 + Math.sin(a) * 0.1, 0));
    t.push(uvP('drip', 0.5 + Math.cos(a) * 0.5, 1 + Math.sin(a)));
  }
  B.fan('paint', p, n, t, 0.95);
}

/** A ridge along a line of points: plastered (or courses of tile), a roll along the top. */
function ridgeLine(B: Fine, P: V3[], w: number, h: number | ((i: number) => number), lime: boolean) {
  const H = (i: number) => (typeof h === 'number' ? h : h(i));
  let u = 0;
  for (let i = 0; i + 1 < P.length; i++) {
    const p = P[i], q = P[i + 1], dx = q[0] - p[0], dz = q[2] - p[2], l = Math.hypot(dx, dz) || 1, sx = -dz / l, sz = dx / l, L = Math.hypot(l, q[1] - p[1]);
    const c = (o: V3, s: number, yy: number): V3 => [o[0] + sx * s, o[1] + yy, o[2] + sz * s];
    const m: FM = lime ? 'lime' : 'tile', T = (a: number, b: number): UV => (lime ? [a / 2, b / 2] : [b / 1.2 + 0.4, a / 1.2]), k = lime ? 0.93 : 0.62;
    const h0 = H(i), h1 = H(i + 1);
    B.quad(m, c(p, w / 2, -0.34), c(q, w / 2, -0.34), c(q, w / 2, h1), c(p, w / 2, h0), [T(u, 0), T(u + L, 0), T(u + L, h1), T(u, h0)], k);
    B.quad(m, c(q, -w / 2, -0.34), c(p, -w / 2, -0.34), c(p, -w / 2, h0), c(q, -w / 2, h1), [T(u + L, 0), T(u, 0), T(u, h0), T(u + L, h1)], k);
    // the roll on top, three faces
    const pr = [[w / 2 + 0.03, 0], [w * 0.3, 0.09], [-w * 0.3, 0.09], [-w / 2 - 0.03, 0]];
    for (let j = 0; j < 3; j++) B.quad('tile', c(p, pr[j][0], h0 + pr[j][1]), c(q, pr[j][0], h1 + pr[j][1]), c(q, pr[j + 1][0], h1 + pr[j + 1][1]), c(p, pr[j + 1][0], h0 + pr[j + 1][1]), [[0.1, u / 1.2], [0.1, (u + L) / 1.2], [0.14, (u + L) / 1.2], [0.14, u / 1.2]], 0.62);
    u += L;
    for (const [o, hh, s, e] of [[p, h0, -1, i === 0], [q, h1, 1, i + 2 === P.length]] as const)
      if (e) {
        const E = pr.map(([x, y]) => c(o, s * x, hh + y));
        B.fan('tile', E, [(s * (q[0] - p[0])) / L, 0, (s * (q[2] - p[2])) / L], E.map((_, j) => [0.1, j * 0.03] as UV), 0.6);
        B.quad(m, c(o, (s * w) / 2, -0.34), c(o, (-s * w) / 2, -0.34), c(o, (-s * w) / 2, hh), c(o, (s * w) / 2, hh), [T(0, 0), T(w, 0), T(w, hh), T(0, hh)], k);
      }
  }
}

function* ridges(B: Fine, R: RoofForm, bodyA: number): Generator<void> {
  void bodyA;
  const { a, b, y, tg } = R, hip = tg > 0, lime = R.white, w = lime ? 0.4 : 0.26, h = lime ? 0.46 : 0.2;
  const up = (t: number) => y + rise(R, t) + (hip ? (R.sag ?? 0) * Math.min(1, t * 1.4) : turnUp(R, 0, 1));
  for (const sx of [1, -1]) {
    const ex = hip ? R.r + 0.02 : a - 0.22;
    for (const q of [1, -1]) {
      // down the edge of the gable; without a top ridge it sweeps up to a horn at the crown
      const m = 7, P: V3[] = [];
      for (let i = 0; i <= m; i++) {
        const t = (hip ? tg - 0.02 : 0.03) + (1 - (hip ? tg - 0.02 : 0.03)) * (i / m);
        P.push([sx * ex, up(t) + 0.03, q * b * (1 - t)]);
      }
      ridgeLine(B, P, w, (i) => h * 1.1 + (R.bent ? 0.24 * (i / m) ** 2.2 : 0), lime);
      yield;
      if (!hip) continue;
      const F: V3 = P[0], S: Side = { cx: F[0], cz: F[2], tx: q, tz: 0, nx: 0, nz: q };
      if (lime) B.cut(S, 0, DRAGON, F[1] + 0.46, 0.2, 'dark', 'dark', 1, 1);
      const C: V3[] = [];
      for (let i = 0; i <= 6; i++) {
        const t = tg * (0.015 + 0.985 * (i / 6));
        C.push([sx * (halfLen(R, Math.min(t, tg - 1e-6)) - 0.06), y + rise(R, t) + turnUp(R, t, 1) + 0.03, q * (b * (1 - t) - 0.06)]);
      }
      ridgeLine(B, C, w, h, lime);
      yield;
      if (!lime) continue;
      // the figures on the lower half, one behind another, looking out over the corner
      const d = [C[0][0] - C[6][0], C[0][2] - C[6][2]], l = Math.hypot(d[0], d[1]), nx = d[0] / l, nz = d[1] / l;
      const on = (t: number): V3 => [sx * (halfLen(R, t) - 0.06), y + rise(R, t) + turnUp(R, t, 1) + 0.03 + h + 0.07, q * (b * (1 - t) - 0.06)];
      const cnt = a > 12 ? 7 : a > 9 ? 5 : 3, step = Math.min(0.055, 0.42 / l) * tg * 1.6;
      for (let i = 0; i < cnt; i++) {
        const p = on(tg * 0.03 + i * step), Z: Side = { cx: p[0], cz: p[2], tx: nz, tz: -nx, nx, nz };
        B.cut(Z, 0, FIGURE, p[1], 0.12, 'dark', 'dark', 1, i ? 0.86 : 1.05);
      }
      const p = on(tg * 0.03 + cnt * step + 0.02), Z: Side = { cx: p[0], cz: p[2], tx: nz, tz: -nx, nx, nz };
      B.cut(Z, 0, DRAGON, p[1], 0.16, 'dark', 'dark', 1, 0.95);
      yield;
    }
  }
  if (R.bent) return;
  const rx = hip ? R.r + 0.25 : a - 0.12, n = Math.max(6, Math.ceil(a / 2)), P: V3[] = [];
  for (let i = 0; i <= n; i++) {
    const s = (i / n) * 2 - 1;
    P.push([s * rx, y + rise(R, 1) + turnUp(R, hip ? 1 : 0, s) + 0.02 + (lime ? 0.2 : 0.08) * s * s, 0]);
  }
  ridgeLine(B, P, lime ? 0.46 : 0.3, lime ? 0.72 : 0.3, lime);
  if (lime) for (const s of [1, -1]) {
    const p = P[s > 0 ? n : 0], S: Side = { cx: p[0] - s * 0.1, cz: 0, tx: 0, tz: -s, nx: s, nz: 0 };
    B.cut(S, 0, FINIAL, p[1] + 0.55, 0.34, 'dark', 'dark', 1, a > 9 ? 1 : 0.7);
  }
  yield;
}

/** Rafters and the boards over them under one roof; `ba`, `bb` the walls, `iy` the height of the rafters there. */
function* eavesFine(B: Fine, R: RoofForm, ba: number, bb: number, iy: number, dbl: boolean): Generator<void> {
  const { a, b, y, tg } = R, hip = tg > 0, drop = dbl ? 0.3 : 0.2, gap = dbl ? 0.33 : 0.31;
  for (const d of hip ? [0, 2, 1, 3] : [0, 2]) {
    const S = side(d, ba, bb), L = d % 2 ? b : a, w = d % 2 ? bb : ba, ov = d % 2 ? a - ba : b - bb;
    const n = Math.max(2, Math.round((2 * L) / gap));
    let P0: { I: V3; M: V3; M2: V3; E: V3; X: V3 } | null = null;
    for (let i = 0; i <= n; i++) {
      const xi = (i / n) * 2 - 1, s = xi * L, si = hip ? Math.max(-w, Math.min(w, s)) : s;
      // (seen from outside s runs to the right, on the back and the right side against the roof's own x)
      const ye = y + turnUp(R, 0, xi), I = at(S, si, iy, 0), E = at(S, s, ye - drop, ov);
      const len = Math.hypot(E[0] - I[0], E[2] - I[2]), f1 = dbl ? 1 - Math.min(0.42, 0.78 / len) : 1 - 0.1 / len;
      const mix = (f: number, dy = 0): V3 => [I[0] + (E[0] - I[0]) * f, I[1] + (E[1] - I[1]) * f + dy, I[2] + (E[2] - I[2]) * f];
      const cur = { I, M: mix(f1), M2: mix(f1, 0.1), E: mix(1, 0.1), X: at(S, s, ye + 0.015, ov + 0.03) };
      if (!dbl) cur.M2 = cur.M;
      if (!dbl) cur.E = mix(1);
      if (P0) {
        const u = (q: number, v: number) => uvP('boards', ((i & 3) + q) / 4, v), Z = P0;
        B.quad('paint', Z.I, cur.I, cur.M, Z.M, [u(0, 0), u(1, 0), u(1, 1), u(0, 1)], [0.42, 0.42, 0.9, 0.9]);
        if (dbl) {
          B.quad('paint', Z.M2, cur.M2, cur.E, Z.E, [u(0, 0), u(1, 0), u(1, 0.5), u(0, 0.5)], 0.85);
          B.quad('paint', Z.M, cur.M, cur.M2, Z.M2, [uvP('edge', 0, 0), uvP('edge', 0.2, 0), uvP('edge', 0.2, 1), uvP('edge', 0, 1)], 0.8);
        }
        // wire net against birds, stretched under the rafters of the greater halls
        if (dbl) {
          const w = (p: V3, d: number): V3 => [p[0], p[1] - d, p[2]], q = (p: V3): UV => [(d % 2 ? p[2] : p[0]) / 0.6, Math.hypot(p[0] - I[0], p[1] - I[1], p[2] - I[2]) / 0.6];
          B.quad('net', w(Z.I, 0.14), w(cur.I, 0.14), w(cur.M, 0.13), w(Z.M, 0.13), [q(Z.I), q(cur.I), q(cur.M), q(Z.M)], 1);
        }
        // the board the tiles lie on
        B.quad('paint', Z.E, cur.E, cur.X, Z.X, [uvP('edge', 0, 0), uvP('edge', 0.2, 0), uvP('edge', 0.2, 1), uvP('edge', 0, 1)], 1);
        // the rafter in the middle of this board
        const mid = (p: V3, q: V3): V3 => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2];
        const i0 = mid(Z.I, cur.I), i1 = mid(Z.M, cur.M), ex = E[0] - I[0], ez = E[2] - I[2], el = Math.hypot(ex, ez), nx = ex / el, nz = ez / el;
        const r = dbl ? 0.082 : 0.075, tx = nz, tz = -nx; // (t: to the right as seen from outside)
        const tail = Math.min(0.75, 1.05 / Math.max(0.6, len * f1));
        const cut3 = [0, 1 - tail, 1], arc = [[-1, 0], [-0.75, -0.66], [0, -1], [0.75, -0.66], [1, 0]];
        for (let j = 0; j < 2; j++) {
          const A = cut3[j], C = cut3[j + 1], q = (f: number, k: number): V3 => [i0[0] + (i1[0] - i0[0]) * f + tx * arc[k][0] * r, i0[1] + (i1[1] - i0[1]) * f + (arc[k][1] * 1.15 - 0.02) * r, i0[2] + (i1[2] - i0[2]) * f + tz * arc[k][0] * r];
          const uu = (f: number) => (j ? 0.45 + 0.55 * ((f - A) / (C - A)) : 0.45 * f / (1 - tail));
          for (let k = 0; k < 4; k++) {
            const N = (g: number): V3 => [tx * arc[g][0], arc[g][1] || -0.05, tz * arc[g][0]];
            B.quad('paint', q(A, k), q(A, k + 1), q(C, k + 1), q(C, k), [uvP('rafter', uu(A), k / 4), uvP('rafter', uu(A), (k + 1) / 4), uvP('rafter', uu(C), (k + 1) / 4), uvP('rafter', uu(C), k / 4)], j ? 0.98 : [0.45, 0.45, 0.9, 0.9], [N(k), N(k + 1), N(k + 1), N(k)]);
          }
        }
        disc(B, (dx, dy) => [i1[0] + nx * 0.012 + tx * dx, i1[1] - 0.045 + dy, i1[2] + nz * 0.012 + tz * dx], r * 1.06, [nx, 0, nz], 'rafterEnd');
        if (dbl) {
          const q0 = mid(Z.M2, cur.M2), q1 = mid(Z.E, cur.E), hw = 0.052, dh = 0.1;
          const c = (f: number, k: number, h: number): V3 => [q0[0] + (q1[0] - q0[0]) * f + tx * hw * k, q0[1] + (q1[1] - q0[1]) * f - h, q0[2] + (q1[2] - q0[2]) * f + tz * hw * k];
          const F = 0.955;
          B.quad('paint', c(0, 1, dh), c(F, 1, dh), c(F, -1, dh), c(0, -1, dh), [uvP('flying', 0.42, 0), uvP('flying', 1, 0), uvP('flying', 1, 1), uvP('flying', 0.42, 1)], 1);
          B.quad('paint', c(0, 1, 0), c(F, 1, 0), c(F, 1, dh), c(0, 1, dh), [uvP('flying', 0.42, 0), uvP('flying', 0.86, 0), uvP('flying', 0.86, 0.3), uvP('flying', 0.42, 0.3)], 0.85);
          B.quad('paint', c(F, -1, 0), c(0, -1, 0), c(0, -1, dh), c(F, -1, dh), [uvP('flying', 0.86, 0), uvP('flying', 0.42, 0), uvP('flying', 0.42, 0.3), uvP('flying', 0.86, 0.3)], 0.85);
          B.quad('paint', c(F, -1, dh), c(F, 1, dh), c(F, 1, 0), c(F, -1, 0), FULL.map(([u, v]) => uvP('flyEnd', u, v)), 1);
        }
      }
      P0 = cur;
      if (!(i % 6)) yield;
    }
    if (!hip) continue;
    // the hip rafter under this side's right-hand corner, a beast's head on its tip
    const C = at(S, w, iy - 0.12, 0), T = at(S, L, y + R.lift - drop - 0.12, ov), l = Math.hypot(T[0] - C[0], T[2] - C[2]), nx = (T[0] - C[0]) / l, nz = (T[2] - C[2]) / l;
    const p = (f: number, k: number, h: number): V3 => [C[0] + (T[0] - C[0]) * f - nz * k * 0.13, C[1] + (T[1] - C[1]) * f + h, C[2] + (T[2] - C[2]) * f + nx * k * 0.13];
    const H = 0.3, F0 = -0.1, F1 = 0.95;
    for (const k of [1, -1]) {
      const q = [p(F0, k, -H), p(F1, k, -H), p(F1, k, 0.05), p(F0, k, 0.05)], t = [uvP('hip', 0, 0), uvP('hip', 1, 0), uvP('hip', 1, 1), uvP('hip', 0, 1)];
      if (k < 0) B.quad('paint', q[1], q[0], q[3], q[2], [t[1], t[0], t[3], t[2]], 0.95);
      else B.quad('paint', q[0], q[1], q[2], q[3], t, 0.95);
    }
    B.quad('paint', p(F0, -1, -H), p(F1, -1, -H), p(F1, 1, -H), p(F0, 1, -H), [uvP('salmon', 0, 0), uvP('salmon', 0, 1), uvP('salmon', 1, 1), uvP('salmon', 1, 0)], 0.95);
    if (R.white) B.cut({ cx: T[0], cz: T[2], tx: nz, tz: -nx, nx, nz }, 0, DRAGON, T[1] - 0.18, 0.24, 'tileEnd', 'dark', 0.8, 0.85);
    yield;
  }
}

/** Head beams, bearing boards and brackets round the top of the walls, up to the rafters. */
function* brackets(B: Fine, sides: { S: Side; xs: number[] }[], top: number, iy: number, sets: number, ov: number): Generator<void> {
  for (const { S, xs } of sides) {
    for (let i = 0; i + 1 < xs.length; i++) {
      const a = xs[i], b = xs[i + 1];
      B.bar('paint', 'green', S, a, b, top - 0.4, top, -0.12, 0.1, 1, false, 'beam');
      B.panel('paint', 'beam', { ...S, tx: -S.tx, tz: -S.tz, nx: -S.nx, nz: -S.nz }, -b, -a, top - 0.4, top + 0.12, 0.12, 0.7);
      if (sets) B.bar('paint', 'red', S, a - 0.1, b + 0.1, top, top + 0.13, -0.2, 0.24, 1, false);
      else B.bar('paint', 'green', S, a, b, top, top + 0.34, -0.1, 0.07, 1, false, 'beam2');
      const n = sets ? Math.max(1, Math.round((b - a) / 0.95)) : Math.max(1, Math.round((b - a) / 2.6));
      if (sets) for (let k = 0; k < n; k++) B.panel('paint', 'frieze', S, a + ((b - a) * k) / n, a + ((b - a) * (k + 1)) / n, top + 0.13, iy, 0, [0.95, 0.95, 0.6, 0.6], 0, 0.3333);
      else for (let k = 0; k < n; k++) B.panel('paint', 'frieze', S, a + ((b - a) * k) / n, a + ((b - a) * (k + 1)) / n, top + 0.34, iy, 0.02, [0.95, 0.95, 0.65, 0.65]);
      // the purlin the rafters rest on
      B.bar('paint', 'green', S, a, b, iy - 0.24, iy - 0.03, 0, 0.14, 0.9, false, 'purlin');
      if (i & 1) yield;
    }
    yield;
    const at_ = new Set<number>(xs);
    if (sets) for (let i = 0; i + 1 < xs.length; i++) {
      const n = Math.max(1, Math.round((xs[i + 1] - xs[i]) / 0.95));
      for (let k = 1; k < n; k++) at_.add(xs[i] + ((xs[i + 1] - xs[i]) * k) / n);
    }
    let c = 0;
    for (const s of at_) {
      if (!sets) {
        const k = Math.min(1, ov / 1.9);
        B.cut(S, s, WING, top - 0.2, 0.14, 'wing', 'salmon', 1, 0.86 * k);
        if (ov > 1.3) B.cut(S, s, WING, top + 0.2, 0.13, 'wing', 'salmon', 0.95, 0.95 * k);
        B.bar('paint', 'block', S, s - 0.15, s + 0.15, top - 0.02, top + 0.12, 0.02, 0.24, 1);
      } else {
        const z0 = top + 0.13, dz = (iy - 0.2 - z0) / 3.6, st = 0.27;
        B.bar('paint', 'block', S, s - 0.15, s + 0.15, z0, z0 + 0.14, -0.1, 0.18, 1);
        for (let k = 0; k < 3; k++) {
          B.cut({ ...S, cx: S.cx + S.nx * st * k, cz: S.cz + S.nz * st * k }, s, TONGUE, z0 + 0.14 + dz * k, 0.11, 'tongue', 'salmon', 1, 1.02);
          for (let j = Math.max(0, k - 1); j <= k; j++) {
            const o = st * (j + 1) - (j === k ? 0.02 : 0), ln = j === k ? 0.3 : 0.4, yy = z0 + 0.14 + dz * k;
            if (k === 2 && j === k) continue;
            B.bar('paint', 'arm', S, s - ln, s + ln, yy + 0.02, yy + 0.17, o - 0.05, o + 0.05, 0.95);
            for (const e of [-1, 0, 1]) B.bar('paint', 'block', S, s + e * (ln - 0.07) - 0.065, s + e * (ln - 0.07) + 0.065, yy + 0.17, yy + 0.27, o - 0.07, o + 0.07, 0.95, false);
          }
        }
      }
      if (!(++c & 1) || sets) yield;
    }
    yield;
  }
}

/** One bay of a wall between two posts, by its kind. */
function bay(B: Fine, S: Side, a: number, b: number, kind: string, base: number, floor: number, top: number, rr: number, fancyTop: boolean, deep: number) {
  const s0 = a + rr * 0.8, s1 = b - rr * 0.8, W = s1 - s0, y0 = base + floor, y1 = top - 0.4;
  const J = (c: JoinCell, p: number, q: number, h0: number, h1: number, o: number, k = 1) => B.panel('join', c, S, p, q, h0, h1, o, k);
  const rail = (h0: number, h1: number, o = 0.07) => B.bar('join', 'plain', S, s0, s1, h0, h1, -0.08, o, 1, false);
  // the stones between the posts' feet, and the sill
  B.quad('block', at(S, s0, base, 0.02), at(S, s1, base, 0.02), at(S, s1, y0 - 0.12, 0.02), at(S, s0, y0 - 0.12, 0.02), [[s0 / 4.8, 0.02], [s1 / 4.8, 0.02], [s1 / 4.8, 0.24], [s0 / 4.8, 0.24]], 0.95);
  rail(y0 - 0.12, y0 + 0.06, 0.12);
  if (kind === 'O') {
    // open: the leaves hang level under the ceiling, a lattice over them
    B.panel('join', fancyTop ? 'transom2' : 'transom', S, s0, s1, y1 - 0.42, y1, -0.04, 0.6);
    rail(y1 - 0.5, y1 - 0.42);
    B.panel('join', fancyTop ? 'transom2' : 'transom', { ...S, tx: -S.tx, tz: -S.tz, nx: -S.nx, nz: -S.nz }, -s1, -s0, y1 - 0.5, y1, 0.09, 0.5);
    for (const q of [0, 1]) {
      const p0 = s0 + 0.12 + (q * W) / 2, p1 = p0 + W / 2 - 0.24, h = y1 - 0.62, o0 = -0.75, o1 = 0.55;
      const T = FULL.map(([u, v]) => uvP('hang', u, v));
      B.quad('paint', at(S, p0, h, o0), at(S, p1, h, o0), at(S, p1, h, o1), at(S, p0, h, o1), T, 0.85);
      B.quad('paint', at(S, p0, h + 0.07, o1), at(S, p1, h + 0.07, o1), at(S, p1, h + 0.07, o0), at(S, p0, h + 0.07, o0), T, 0.9);
      B.panel('paint', 'cream', S, p0, p1, h, h + 0.07, o1, 0.9);
      B.quad('paint', at(S, p1, h, o1), at(S, p1, h, o0), at(S, p1, h + 0.07, o0), at(S, p1, h + 0.07, o1), FULL.map(([u, v]) => uvP('cream', u, v)), 0.8);
      B.quad('paint', at(S, p0, h, o0), at(S, p0, h, o1), at(S, p0, h + 0.07, o1), at(S, p0, h + 0.07, o0), FULL.map(([u, v]) => uvP('cream', u, v)), 0.8);
    }
    return;
  }
  const tr = kind === 'P' || kind === 'Q' || kind === 'D' ? 0 : 0.42;
  if (tr) {
    J(fancyTop ? 'transom2' : 'transom', s0, s1, y1 - tr, y1, -0.02, 0.96);
    rail(y1 - tr - 0.14, y1 - tr);
  }
  const d1 = y1 - (tr ? tr + 0.14 : 0), sill = kind === 'L' || kind === 'D' ? 0.06 : 0.42, d0 = y0 + (sill > 0.1 ? sill + 0.06 : 0.05);
  if (sill > 0.1) {
    J('sill', s0, s1, y0 + 0.06, y0 + sill - 0.04, 0.0);
    rail(y0 + sill - 0.04, d0, 0.09);
  }
  if (kind === 'W') {
    const q = W / 4, k = 0.13;
    // the opening: dark, papered sliding doors far in; its own leaves folded back against the wall on both sides
    J('lattice', s0, s0 + q, d0, d1, -0.03, 0.8);
    J('lattice', s1 - q, s1, d0, d1, -0.03, 0.8);
    J('room', s0 + q, s1 - q, d0, d1, -deep, 0.75);
    for (const [e, g] of [[s0 + q, 1], [s1 - q, -1]]) {
      B.bar('join', 'plain', S, e - 0.05, e + 0.05, d0, d1, -0.1, 0.06, 0.9);
      // (the cheeks, floor and top of the room behind)
      const A = at(S, e, d0, -deep), C = at(S, e, d0, -0.1), A1 = at(S, e, d1, -deep), C1 = at(S, e, d1, -0.1), t = FULL.map(([u, v]) => uvJ('inner', u, v));
      if (g > 0) B.quad('join', C, A, A1, C1, t, [0.5, 0.16, 0.14, 0.4]);
      else B.quad('join', A, C, C1, A1, t, [0.16, 0.5, 0.4, 0.14]);
      const p0 = e + (g > 0 ? -0.02 : 0.02), p1 = e - g * (q - 0.04), l = at(S, p0, d0 + 0.02, k), r = at(S, p1, d0 + 0.02, k + 0.2), dh = d1 - d0 - 0.04;
      const [L, Rr] = g > 0 ? [r, l] : [l, r], up = (v: V3): V3 => [v[0], v[1] + dh, v[2]], u0 = g > 0 ? 0 : 1;
      B.quad('join', L, Rr, up(Rr), up(L), [uvJ('white', u0, 0), uvJ('white', 1 - u0, 0), uvJ('white', 1 - u0, 1), uvJ('white', u0, 1)], 1);
      // its edges and its lattice side
      const bk = (v: V3): V3 => [v[0] - S.nx * 0.05, v[1], v[2] - S.nz * 0.05];
      B.quad('join', bk(Rr), bk(L), up(bk(L)), up(bk(Rr)), [uvJ('lattice', 0, 0), uvJ('lattice', 0.25, 0), uvJ('lattice', 0.25, 1), uvJ('lattice', 0, 1)], 0.7);
      for (const [x, y] of [[bk(L), L], [Rr, bk(Rr)]] as const) B.quad('join', x, y, up(y), up(x), FULL.map(([u, v]) => uvJ('plain', u * 0.1, v)), 0.9);
      B.quad('join', up(L), up(Rr), up(bk(Rr)), up(bk(L)), FULL.map(([u, v]) => uvJ('plain', u, v)), 1);
    }
    const f0 = at(S, s0 + q, d0, 0), f1 = at(S, s1 - q, d0, 0), f2 = at(S, s1 - q, d0, -deep), f3 = at(S, s0 + q, d0, -deep);
    B.quad('join', f0, f1, f2, f3, FULL.map(([u, v]) => uvJ('floor', u, v)), [0.8, 0.8, 0.25, 0.25]);
    B.quad('join', [f3[0], d1, f3[2]], [f2[0], d1, f2[2]], [f1[0], d1, f1[2]], [f0[0], d1, f0[2]], FULL.map(([u, v]) => uvJ('floor', u, v)), 0.2);
    return;
  }
  if (kind === 'L') J('lattice', s0, s1, d0, d1, -0.03);
  else if (kind === 'F') J('fancy', s0, s1, d0, d1, -0.03);
  else if (kind === 'D') J('pair', s0, s1, d0, d1, -0.02);
  else if (kind === 'P') J('window', s0, s1, d0, d1, -0.02);
  else J(kind === 'Q' ? 'pink' : 'inner', s0, s1, d0, d1, -0.02);
}

/** A flight down from `y1` to the ground: n risers from `o` outward (hall axes: x across, +z out). */
function flight(B: Fine, x0: number, x1: number, z: number, y0: number, y1: number, how: string) {
  const n = risers(y0, y1), h = (y1 - y0) / n, tr = TREAD, c = how === 'c' ? 0.42 : 0;
  for (let i = 1; i < n; i++) {
    const t = y1 - h * i, z1 = z + tr * i;
    if (how === 'w') {
      const f = FULL.map(([u, v]) => uvJ('wood', u, v));
      B.quad('join', [x0, t - h, z1], [x1, t - h, z1], [x1, t, z1], [x0, t, z1], f, 0.72);
      B.quad('join', [x0, t, z1], [x1, t, z1], [x1, t, z1 - tr], [x0, t, z1 - tr], f, 1);
      for (const [x, g] of [[x0, 1], [x1, -1]]) {
        const q: V3[] = [[x, y0 - 0.3, z1], [x, y0 - 0.3, z1 - tr], [x, t, z1 - tr], [x, t, z1]];
        if (g < 0) B.quad('join', q[0], q[1], q[2], q[3], f, 0.7);
        else B.quad('join', q[1], q[0], q[3], q[2], f, 0.7);
      }
    } else B.slabBox('stone', x0 + c, x1 - c, z - 0.1, z1, t - h - (i === n - 1 ? 0.3 : 0.02), t, 1 - 0.03 * (i & 1), 'stone');
  }
  if (!c) return;
  // the cheeks: a stone curving over from the terrace to the foot, a scroll at its end
  const D = tr * (n - 1) + 0.35, H = y1 - y0, P: [number, number][] = [];
  for (let i = 0; i <= 9; i++) {
    const q = (i / 9) * Math.PI * 0.5;
    P.push([0.12 + D * Math.sin(q) ** 1.15, 0.12 + H * Math.cos(q) ** 0.8]);
  }
  const prof: [number, number][] = [[-0.05, -0.4], [-0.05, H + 0.12], ...P, [D + 0.14, -0.4]], sh = shape(prof);
  for (const x of [x0 + c / 2, x1 - c / 2]) {
    const S: Side = { cx: 0, cz: z, tx: 1, tz: 0, nx: 0, nz: 1 };
    const pts = (q: number) => sh.p.map(([o, y]) => at(S, x + (q * c) / 2, y0 + y, o));
    for (const q of [1, -1]) B.tris('stone', pts(q), sh.f, [q, 0, 0], sh.p.map(([o, y]) => [o / 1.4, y / 1.4] as UV), 0.9, q < 0);
    for (let i = 0; i < sh.p.length; i++) {
      const A = sh.p[i], C = sh.p[(i + 1) % sh.p.length];
      B.quad('stone', at(S, x - c / 2, y0 + A[1], A[0]), at(S, x + c / 2, y0 + A[1], A[0]), at(S, x + c / 2, y0 + C[1], C[0]), at(S, x - c / 2, y0 + C[1], C[0]), [[0, i * 0.12], [c / 1.4, i * 0.12], [c / 1.4, i * 0.12 + 0.12], [0, i * 0.12 + 0.12]], 1);
    }
  }
}

/** A low red rail on splayed feet, from x0 to x1 at z. */
function lowRail(B: Fine, x0: number, x1: number, z: number, y: number) {
  const S: Side = { cx: 0, cz: z, tx: 1, tz: 0, nx: 0, nz: 1 }, n = Math.max(2, Math.round((x1 - x0) / 1.3));
  B.bar('join', 'plain', S, x0, x1, y + 0.42, y + 0.5, -0.04, 0.04);
  B.bar('join', 'plain', S, x0, x1, y + 0.2, y + 0.26, -0.03, 0.03);
  for (let i = 0; i <= n; i++) {
    const s = x0 + ((x1 - x0) * i) / n;
    B.bar('join', 'plain', S, s - 0.04, s + 0.04, y, y + 0.54, -0.05, 0.05);
    B.bar('join', 'plain', S, s - 0.05, s + 0.05, y, y + 0.09, -0.26, 0.26);
  }
}

export interface FineHall { a: number; b: number; ba: number; bb: number; base: number; body: number; eave: number; kind: 'hall' | 'gate' | 'wing'; open: number; front: 1 | -1; seed: number; roof: RoofForm; spec?: Spec; pad: number | null; x: number; z: number; ux: number; uz: number }

/** Where the bays part along a wall of half length w. */
export function parts(w: number, widths: number[] | undefined, n: number) {
  const q = widths ?? Array.from({ length: n }, () => 1), sum = q.reduce((a, b) => a + b, 0), out = [-w];
  for (const v of q) out.push(out[out.length - 1] + (2 * w * v) / sum);
  return out;
}

const terraceOf = (h: FineHall): [number, number, number] => h.spec?.terrace ?? (h.kind === 'hall' ? [1, 1, 1] : [0.6, 0.45, 0.6]);
export const TREAD = 0.36;
const risers = (y0: number, y1: number) => Math.max(2, Math.round((y1 - y0) / 0.24));

/** What one can stand on at a building: [x0, x1, z0, z1, top] in its own axes, terraces first, then every tread. */
export function floors(h: FineHall): number[][] {
  const { ba, bb, base, spec, front } = h, [tf, ts, tb] = terraceOf(h), out: number[][] = [];
  const add = (x0: number, x1: number, z0: number, z1: number, top: number) => out.push(front > 0 ? [x0, x1, z0, z1, top] : [x0, x1, -z1, -z0, top]);
  const steps = (x0: number, x1: number, z: number, y0: number, y1: number) => {
    const n = risers(y0, y1);
    for (let i = 1; i < n; i++) add(x0, x1, z + TREAD * (i - 1), z + TREAD * i, y1 - ((y1 - y0) * i) / n);
  };
  add(-ba - ts, ba + ts, -bb - tb, bb + tf, base);
  let z = bb + tf, y = base;
  if (spec?.low) {
    const [w, d, hh] = spec.low;
    add(-w, w, z, z + d, hh);
    for (const s of [1, -1]) steps(Math.min(s * (w + 0.6), s * (w + 3.2)), Math.max(s * (w + 0.6), s * (w + 3.2)), z, 0, base);
    z += d;
    y = hh;
  }
  for (const [x0, x1] of spec?.steps ?? (h.kind === 'hall' && base > 0.5 ? [[-1.5, 1.5]] : [])) steps(x0, x1, z, 0, y);
  return out;
}

/** The whole of one building into `B`. */
export function* fineHall(B: Fine, h: FineHall): Generator<void> {
  const { ba, bb, base, body, roof: R, spec, open } = h, top = base + body;
  B.frame(h.x, h.z, h.ux, h.uz, h.pad);
  const hall = h.kind === 'hall', gate = h.kind === 'gate';
  const iy = R.y + rise(R, Math.max(0, 1 - bb / R.b)) - 0.3;
  const rr = hall ? Math.min(0.24, 0.15 + R.b * 0.01) : 0.15;
  yield* roofFine(B, R, spec?.gable, ba, bb);
  yield* eavesFine(B, R, ba, bb, iy, hall || gate);
  // ---- where the posts stand
  const nA = spec?.bays?.length ?? Math.max(1, Math.round((2 * ba) / (hall ? 3.0 : gate ? 3.6 : 2.7))), nB = spec?.ends?.length ?? Math.max(1, Math.round((2 * bb) / 2.8));
  const nx = gate ? (nA < 3 ? 3 : nA % 2 ? nA : nA + 1) : nA;
  const front = parts(ba, spec?.widths ?? (gate && nx === 3 ? [1, 1.18, 1] : undefined), nx), ends = parts(bb, undefined, nB);
  const F = side(0, ba, bb), K = side(2, ba, bb), sideR = side(1, ba, bb), sideL = side(3, ba, bb), rev = front.map((v) => -v).reverse();
  const f = h.front > 0 ? { S: F, xs: front } : { S: K, xs: rev }, k = h.front > 0 ? { S: K, xs: rev } : { S: F, xs: front };
  yield* brackets(B, [f, k, { S: sideR, xs: ends }, { S: sideL, xs: ends }], top, iy, spec?.sets ?? 0, R.b - bb);
  // ---- the terrace
  const [tf, ts, tb] = terraceOf(h);
  const zf = h.front > 0 ? bb + tf : bb + tb, zb = h.front > 0 ? bb + tb : bb + tf;
  B.slabBox('block', -ba - ts, ba + ts, -zb, zf, -0.7, base, gate ? 0.72 : 1, gate ? 'floor' : 'slab');
  // the coping along its edge stands out a little
  for (const S of [side(0, 0, zf), side(2, 0, zb)]) {
    const n = B.bends ? Math.ceil((ba + ts) / 2.5) : 1;
    for (let i = 0; i < n; i++) {
      const s0 = -(ba + ts + 0.05) + (2 * (ba + ts + 0.05) * i) / n, s1 = s0 + (2 * (ba + ts + 0.05)) / n;
      B.quad('stone', at(S, s0, base - 0.17, 0.05), at(S, s1, base - 0.17, 0.05), at(S, s1, base + 0.005, 0.05), at(S, s0, base + 0.005, 0.05), [[s0 / 2.4, 0], [s1 / 2.4, 0], [s1 / 2.4, 0.07], [s0 / 2.4, 0.07]], 1);
      B.quad('stone', at(S, s0, base + 0.005, 0.05), at(S, s1, base + 0.005, 0.05), at(S, s1, base + 0.005, -0.4), at(S, s0, base + 0.005, -0.4), [[s0 / 2.4, 0], [s1 / 2.4, 0], [s1 / 2.4, 0.19], [s0 / 2.4, 0.19]], 1);
    }
  }
  yield;
  const floor = spec?.floor ?? (hall ? 0.3 : 0.2), post = (x: number, z: number) => {
    B.foot(x, z, base - 0.02, base + (hall ? 0.16 : 0.34), hall ? rr * 1.9 : rr * 2.3, hall ? rr * 1.7 : rr * 1.7);
    B.post(x, z, base + (hall ? 0.15 : 0.33), top + 0.02, rr, hall ? 12 : 4);
  };
  for (const s of front) {
    post(s, bb);
    post(s, -bb);
    yield;
  }
  for (const s of ends.slice(1, -1)) (post(ba, s), post(-ba, s));
  yield;
  if (gate) {
    B.shade = 0.46;
    yield* gateInner(B, h, front, top, rr, post);
    B.shade = 1;
    return;
  }
  // ---- the walls
  const hash = (i: number) => (((h.seed * 73856093) ^ (i * 19349663)) >>> 0) % 97;
  const wing = (i: number, back: boolean) => (open ? '' : 'PPDPQP'[hash(i + (back ? 40 : 0)) % 6]);
  const deep = Math.min(2.6, bb * 0.9), fancy = !!spec?.bent;
  const row = function* (w: { S: Side; xs: number[] }, kinds: (i: number) => string): Generator<void> {
    for (let i = 0; i + 1 < w.xs.length; i++) {
      bay(B, w.S, w.xs[i], w.xs[i + 1], kinds(i), base, floor, top, rr, fancy, deep);
      if (i & 1) yield;
    }
  };
  const plain = (n: number) => (i: number) => (i === (n - 1) / 2 || (n % 2 === 0 && (i === n / 2 || i === n / 2 - 1)) ? 'W' : 'L');
  if (open) {
    // a colonnade: posts to the court, a wall behind with stones, coral panel and window
    const S = open > 0 ? K : F, xs = open > 0 ? rev : front, In: Side = { ...S, tx: -S.tx, tz: -S.tz, nx: -S.nx, nz: -S.nz };
    for (let i = 0; i + 1 < xs.length; i++) {
      const [a, b] = [xs[i], xs[i + 1]];
      B.quad('outer', at(S, a, base - 0.3, 0), at(S, b, base - 0.3, 0), at(S, b, top - 0.4, 0), at(S, a, top - 0.4, 0), [[i, 0], [i + 1, 0], [i + 1, 1], [i, 1]], 1);
      B.panel('join', 'inner', In, -b, -a, base, top - 0.4, 0.14, [0.85, 0.85, 0.5, 0.5]);
      if ((i & 3) === 3) yield;
    }
    for (const s of [1, -1]) {
      const E = side(s > 0 ? 1 : 3, ba, bb);
      for (let i = 0; i + 1 < ends.length; i++) bay(B, E, ends[i], ends[i + 1], 'Q', base, floor, top, rr, false, 1);
      B.panel('join', 'inner', { ...E, tz: -E.tz, nx: -E.nx }, -bb, bb, base, top - 0.4, 0.1, 0.7);
    }
  } else {
    yield* row(f, hall ? (spec?.bays ? (i) => spec.bays![i] : plain(nx)) : (i) => wing(i, false));
    yield;
    yield* row(k, hall ? (spec?.back ? (i) => spec.back![i] : () => 'L') : (i) => wing(i, true));
    yield;
    const E = (i: number) => (spec?.ends ? spec.ends[i] : hall ? 'L' : 'Q');
    yield* row({ S: sideR, xs: ends }, E);
    yield* row({ S: sideL, xs: ends }, (i) => E(nB - 1 - i));
  }
  yield;
  const inside = spec?.bays?.includes('O'), T = (c: JoinCell) => FULL.map(([u, v]) => uvJ(c, u, v));
  if (inside) {
    // the floor and ceiling one sees through the open bays, the walls either side of them, posts in the hall
    const o = [...spec!.bays!].map((c, i) => (c === 'O' ? i : -1)).filter((i) => i >= 0), x0 = front[o[0]], x1 = front[o[o.length - 1] + 1], y = base + floor, n = Math.ceil((x1 - x0) / 3);
    for (let i = 0; i < n; i++) {
      const a = x0 + ((x1 - x0) * i) / n, b = x0 + ((x1 - x0) * (i + 1)) / n;
      for (const [za, zc, ka, kc] of [[bb, 0, 0.8, 0.4], [0, -bb, 0.4, 0.8]]) {
        B.quad('join', [a, y, za], [b, y, za], [b, y, zc], [a, y, zc], T('floor'), [ka, ka, kc, kc]);
        B.quad('paint', [a, top - 0.42, zc], [b, top - 0.42, zc], [b, top - 0.42, za], [a, top - 0.42, za], FULL.map(([u, v]) => uvP('boards', u, v)), 0.32);
      }
    }
    for (const [x, g] of [[x0, 1], [x1, -1]]) {
      const S: Side = { cx: x, cz: 0, tx: 0, tz: -g, nx: g, nz: 0 }, q = Math.max(2, Math.round((2 * bb) / 3));
      for (let i = 0; i < q; i++) B.panel('join', 'room', S, -bb + (2 * bb * i) / q, -bb + (2 * bb * (i + 1)) / q, y, top - 0.4, 0.03, 0.72);
    }
    for (const i of o.slice(1)) for (const z of [bb * 0.42, -bb * 0.42]) B.post(front[i], z, y, top - 0.35, rr, 10);
  } else B.quad('paint', [-ba, top - 0.05, -bb], [ba, top - 0.05, -bb], [ba, top - 0.05, bb], [-ba, top - 0.05, bb], FULL.map(([u, v]) => uvP('boards', u, v)), 0.3);
  yield;
  if (open) {
    const n = Math.ceil(ba / 1.6), z = (bb + 0.2) * open;
    for (let i = 0; i < n; i++) {
      const a = -ba + (2 * ba * i) / n, b = -ba + (2 * ba * (i + 1)) / n;
      B.quad('paint', [a, top - 0.06, -Math.abs(z)], [b, top - 0.06, -Math.abs(z)], [b, top - 0.06, Math.abs(z)], [a, top - 0.06, Math.abs(z)], FULL.map(([u, v]) => uvP('soffit', u * 0.9, v)), 0.6);
      if (!(i & 15)) yield;
    }
  }
  if (!spec) {
    if (hall && base > 0.5) for (const [x0, x1] of [[-1.5, 1.5]]) flightAt(B, h, x0, x1, bb + tf, 0, base, 's');
    return;
  }
  // ---- before the hall
  let z = bb + tf, y = base;
  if (spec.low) {
    const [w, d, hh] = spec.low;
    boxAt(B, h, -w, w, z - 0.2, z + d, -0.7, hh);
    // two broad steps from the lower terrace up to the hall's
    flightAt(B, h, -w, w, z, hh - 0.3, base, 's');
    for (const s of [1, -1]) for (const [a, b] of [[3.7, 5.9], [6.2, w - 0.2]]) railAt(B, h, s > 0 ? a : -b, s > 0 ? b : -a, z + d - 0.35, hh);
    for (const s of [1, -1]) flightAt(B, h, s > 0 ? w + 0.6 : -w - 3.2, s > 0 ? w + 3.2 : -w - 0.6, z, 0, base, 's');
    z += d;
    y = hh;
  }
  for (const [x0, x1, how] of spec.steps ?? []) {
    flightAt(B, h, x0, x1, z, 0, y, how);
    yield;
  }
  yield;
  if (spec.jade) for (const s of [1, -1]) {
    // the green arched doors: a stone block at each end of the terrace
    const x = s * (ba + 0.3), S: Side = { cx: x, cz: h.front * (bb + tf), tx: h.front, tz: 0, nx: 0, nz: h.front };
    B.slabBox('stone', x - 0.75, x + 0.75, Math.min(S.cz - h.front * 0.5, S.cz + h.front * 0.12), Math.max(S.cz - h.front * 0.5, S.cz + h.front * 0.12), -0.3, base + 0.42, 1, 'stone');
    B.panel('join', 'jade', S, -0.46, 0.46, -0.05, base + 0.3, 0.13);
  }
}

/** The same with z counted out from the front, whichever side that is. */
function flightAt(B: Fine, h: FineHall, x0: number, x1: number, z: number, y0: number, y1: number, how: string) {
  if (h.front > 0) return flight(B, x0, x1, z, y0, y1, how);
  B.frame(h.x, h.z, -h.ux, -h.uz, h.pad);
  flight(B, -x1, -x0, z, y0, y1, how);
  B.frame(h.x, h.z, h.ux, h.uz, h.pad);
}
function boxAt(B: Fine, h: FineHall, x0: number, x1: number, z0: number, z1: number, y0: number, y1: number) {
  B.slabBox('block', x0, x1, h.front > 0 ? z0 : -z1, h.front > 0 ? z1 : -z0, y0, y1, 1, 'slab');
}
const railAt = (B: Fine, h: FineHall, x0: number, x1: number, z: number, y: number) => lowRail(B, x0, x1, h.front * z, y);

/** Inside a gate: doors on the middle posts, pierced panels and red rails over the lintel, boards at both ends, ramps. */
function* gateInner(B: Fine, h: FineHall, xs: number[], top: number, rr: number, post: (x: number, z: number) => void): Generator<void> {
  const { ba, bb, base } = h, n = xs.length - 1, back = -h.front as 1 | -1, zd = back * bb * 0.34;
  const S: Side = { cx: 0, cz: zd, tx: h.front, tz: 0, nx: 0, nz: h.front }, Z: Side = { ...S, tx: -S.tx, nz: -S.nz };
  for (const x of xs) post(x, zd);
  const lin = base + 2.75, sill = base + 0.16;
  for (let i = 0; i < n; i++) {
    const a = xs[i] + rr, b = xs[i + 1] - rr;
    for (const q of [S, Z]) {
      const [p0, p1] = q.tx > 0 ? [a, b] : [-b, -a];
      B.bar('join', 'plain', q, p0, p1, base, sill, 0, 0.1, 1, false);
      B.bar('join', 'plain', q, p0, p1, lin, lin + 0.22, 0, 0.1, 1, false);
      B.panel('paint', 'pierce', q, p0, p1, lin + 0.22, lin + 0.66, 0.03);
      B.panel('paint', 'salpan', q, p0, p1, lin + 0.66, top - 0.36, 0.02);
      // the jambs
      for (const [u, v] of [[p0, p0 + (b - a) * 0.13], [p1 - (b - a) * 0.13, p1]]) B.panel('join', 'inner', q, u, v, sill, lin, 0.03, 0.9);
    }
    // two leaves folded back against the jambs, standing square to the way through
    const w = (b - a) * 0.74, lw = w / 2;
    for (const [x, g] of [[(a + b) / 2 - lw, 1], [(a + b) / 2 + lw, -1]]) {
      const L: Side = { cx: x, cz: zd + back * (lw / 2 + 0.1), tx: 0, tz: -g, nx: g, nz: 0 }, M: Side = { ...L, tz: g, nx: -g };
      B.panel('join', 'plank', L, -lw / 2, lw / 2, base + 0.1, lin, 0.03, 0.95);
      B.panel('join', 'plank', M, -lw / 2, lw / 2, base + 0.1, lin, 0.03, 0.85);
      for (const q of [L, M]) B.quad('join', at(q, lw / 2, base + 0.1, 0.03), at(q, lw / 2, base + 0.1, -0.03), at(q, lw / 2, lin, -0.03), at(q, lw / 2, lin, 0.03), FULL.map(([u, v]) => uvJ('plain', u * 0.1, v)), 0.8);
    }
    yield;
  }
  for (const s of [1, -1]) {
    const E = side(s > 0 ? 1 : 3, ba, bb), I: Side = { ...E, tz: -E.tz, nx: -E.nx };
    for (const [q, o] of [[E, 0], [I, 0.05]] as const) for (let i = 0; i < 2; i++) {
      B.panel('join', 'inner', q, -bb + rr + i * (bb - rr), -bb + rr + (i + 1) * (bb - rr), base + 0.2, top - 0.4, o, 0.95);
      B.quad('block', at(q, -bb + rr + i * (bb - rr), base - 0.1, o + 0.02), at(q, -bb + rr + (i + 1) * (bb - rr), base - 0.1, o + 0.02), at(q, -bb + rr + (i + 1) * (bb - rr), base + 0.32, o + 0.02), at(q, -bb + rr + i * (bb - rr), base + 0.32, o + 0.02), [[0, 0.02], [0.4, 0.02], [0.4, 0.24], [0, 0.24]], 0.95);
    }
  }
  yield;
  // the ceiling between the beams, and the beams across
  for (let i = 0; i < n; i++) {
    B.quad('paint', [xs[i], top - 0.02, -bb], [xs[i + 1], top - 0.02, -bb], [xs[i + 1], top - 0.02, bb], [xs[i], top - 0.02, bb], FULL.map(([u, v]) => uvP('soffit', u, v)), 0.62);
  }
  for (const x of xs) for (const g of [1, -1]) {
    const C: Side = { cx: x, cz: 0, tx: 0, tz: -g, nx: g, nz: 0 };
    B.panel('paint', 'beam', C, -bb, bb, top - 0.42, top, 0.1, 0.85);
    B.quad('paint', [x - 0.1, top - 0.42, bb], [x - 0.1, top - 0.42, -bb], [x + 0.1, top - 0.42, -bb], [x + 0.1, top - 0.42, bb], [uvP('salmon', 0, 0), uvP('salmon', 0, 1), uvP('salmon', 1, 1), uvP('salmon', 1, 0)], 0.7);
  }
  yield;
  B.shade = 0.8;
  // board ramps through the side bays: up from one court, level over the sill, down into the other
  for (const i of [0, n - 1]) {
    const c = (xs[i] + xs[i + 1]) / 2, w = Math.min(1.0, (xs[i + 1] - xs[i]) * 0.38), run = bb + 2.6, y = sill + 0.05, pr: [number, number][] = [[-run, 0.02], [-bb * 0.2 - 0.9, y], [bb * 0.2 + 0.9, y], [run, 0.02]];
    const o = zd * 0.5;
    for (let j = 0; j < 3; j++) {
      yield;
      const [z0, y0] = pr[j], [z1, y1] = pr[j + 1], m = Math.max(1, Math.round((z1 - z0) / 0.9));
      for (let q = 0; q < m; q++) {
        const p = (f: number): [number, number] => [o + z0 + ((z1 - z0) * f) / m, y0 + ((y1 - y0) * f) / m], [za, ya] = p(q), [zb, yb] = p(q + 1);
        B.quad('join', [c - w, yb, zb], [c + w, yb, zb], [c + w, ya, za], [c - w, ya, za], [uvJ('wood', 0, 0), uvJ('wood', 1, 0), uvJ('wood', 1, 1), uvJ('wood', 0, 1)], 1);
        for (const g of [1, -1]) {
          const x = c + g * w, k = 0.06, h_ = 0.12, t = FULL.map(([u, v]) => uvJ('wood', u, v * 0.24));
          const A: V3 = [x + k, ya - 0.3, za], C: V3 = [x + k, yb - 0.3, zb];
          B.quad('join', C, A, [x + k, ya + h_, za], [x + k, yb + h_, zb], t, 0.85);
          B.quad('join', [x - k, ya - 0.3, za], [x - k, yb - 0.3, zb], [x - k, yb + h_, zb], [x - k, ya + h_, za], t, 0.85);
          B.quad('join', [x - k, yb + h_, zb], [x + k, yb + h_, zb], [x + k, ya + h_, za], [x - k, ya + h_, za], t, 1.0);
        }
      }
    }
  }
  yield;
}
