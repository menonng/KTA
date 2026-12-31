// What the places built after street-level photographs share (render/photoplaces.ts): a collector of
// geometry by material, walls with real openings, and the materials.
//
// All pictures are drawn on canvases here when they are first shown; no photograph is used. Each
// material is one of three kinds of the same three.js program (plain picture, cut-out picture,
// picture that glows at night), so a new place adds hardly any shader program.
import * as THREE from 'three';
import { bmMaterial, lazyCanvasTexture } from './bmtex';
import { FBuf } from './palacefine';
import { PAD_ON } from './terrain';
import { snowTop } from './topsnow';

export type V3 = [number, number, number];
export type UV = readonly [number, number];
export type Hole = [x0: number, x1: number, y0: number, y1: number];
const FULL: readonly UV[] = [[0, 0], [1, 0], [1, 1], [0, 1]];

/** Geometry by material key in a frame: x right, y up, z towards the viewer. */
export class Kit {
  readonly b = new Map<string, FBuf>();
  private o = [0, 0, 1, 0, 0, 0];
  /** Origin and the direction of x; `pad`: the height of a rigid building's ground, null: bends with the land. */
  frame(x: number, z: number, ux = 1, uz = 0, pad: number | null = null) {
    this.o = [x, z, ux, uz, pad ?? 0, pad === null ? 0 : PAD_ON];
    return this;
  }
  private buf(m: string) {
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
    b.c[i * 3] = b.c[i * 3 + 1] = b.c[i * 3 + 2] = Math.max(0, Math.min(255, k * 255));
    b.pad[i * 2] = pad;
    b.pad[i * 2 + 1] = on;
    return i;
  }
  /** Corners anticlockwise as seen. */
  quad(m: string, A: V3, B: V3, C: V3, D: V3, t: readonly UV[] = FULL, k: number | readonly number[] = 1, N?: readonly V3[]) {
    const ax = C[0] - A[0], ay = C[1] - A[1], az = C[2] - A[2], bx = D[0] - B[0], by = D[1] - B[1], bz = D[2] - B[2];
    const x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, l = Math.hypot(x, y, z);
    if (l < 1e-9) return;
    const n: V3 = [x / l, y / l, z / l], b = this.buf(m);
    b.room(4, 6);
    const kk = typeof k === 'number' ? [k, k, k, k] : k, P = [A, B, C, D];
    const i = b.n;
    for (let j = 0; j < 4; j++) this.vert(b, P[j], N?.[j] ?? n, t[j], kk[j]);
    for (const j of [0, 1, 2, 0, 2, 3]) b.i[b.ni++] = i + j;
  }
  /** An upright face at depth z, its picture in metres over `U` x `V` a repeat (u from `u0`). */
  face(m: string, x0: number, x1: number, y0: number, y1: number, z: number, U = 1, V = U, k: number | readonly number[] = 1) {
    if (x1 - x0 < 1e-4 || y1 - y0 < 1e-4) return;
    this.quad(m, [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], [[x0 / U, y0 / V], [x1 / U, y0 / V], [x1 / U, y1 / V], [x0 / U, y1 / V]], k);
  }
  /** The same showing its picture once. */
  card(m: string, x0: number, x1: number, y0: number, y1: number, z: number, t: readonly UV[] = FULL, k = 1) {
    this.quad(m, [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], t, k);
  }
  /** A level face, looking up. */
  flat(m: string, x0: number, x1: number, z0: number, z1: number, y: number, U = 1, V = U, k = 1, step = 6) {
    // (long ones are cut, so they follow the land)
    const n = this.o[5] ? 1 : Math.max(1, Math.ceil((x1 - x0) / step)), q = this.o[5] ? 1 : Math.max(1, Math.ceil((z1 - z0) / step));
    for (let i = 0; i < n; i++) for (let j = 0; j < q; j++) {
      const a = x0 + ((x1 - x0) * i) / n, b = x0 + ((x1 - x0) * (i + 1)) / n, c = z0 + ((z1 - z0) * j) / q, d = z0 + ((z1 - z0) * (j + 1)) / q;
      this.quad(m, [a, y, d], [b, y, d], [b, y, c], [a, y, c], [[a / U, -d / V], [b / U, -d / V], [b / U, -c / V], [a / U, -c / V]], k);
    }
  }
  /** A box; `U`: metres a repeat; `skip`: faces left out (f b l r t u). */
  box(m: string, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, U = 1, k = 1, skip = y0 > 1.2 ? '' : 'u') {
    const s = (c: string) => !skip.includes(c);
    if (s('f')) this.face(m, x0, x1, y0, y1, z1, U, U, k);
    if (s('b')) this.quad(m, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [[x1 / U, y0 / U], [x0 / U, y0 / U], [x0 / U, y1 / U], [x1 / U, y1 / U]], k * 0.94);
    if (s('r')) this.quad(m, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [[-z1 / U, y0 / U], [-z0 / U, y0 / U], [-z0 / U, y1 / U], [-z1 / U, y1 / U]], k * 0.94);
    if (s('l')) this.quad(m, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [[z0 / U, y0 / U], [z1 / U, y0 / U], [z1 / U, y1 / U], [z0 / U, y1 / U]], k * 0.94);
    if (s('t')) this.quad(m, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [[x0 / U, -z1 / U], [x1 / U, -z1 / U], [x1 / U, -z0 / U], [x0 / U, -z0 / U]], k);
    if (s('u')) this.quad(m, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [[x0 / U, z0 / U], [x1 / U, z0 / U], [x1 / U, z1 / U], [x0 / U, z1 / U]], k * 0.6);
  }
  /** A tube through points; `r` one radius, or one a point. */
  tube(m: string, P: readonly V3[], r: number | readonly number[], n = 6, U = 1, k = 1, caps = false) {
    const R = (i: number) => (typeof r === 'number' ? r : r[i]);
    let prev: { c: V3[]; N: V3[]; v: number } | null = null, v = 0;
    for (let i = 0; i < P.length; i++) {
      const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], d = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
      const s = norm(Math.abs(d[1]) > 0.95 ? cross(d, [0, 0, 1]) : cross(d, [0, 1, 0])), t = cross(s, d);
      if (i) v += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1], P[i][2] - P[i - 1][2]) / U;
      const c: V3[] = [], N: V3[] = [];
      for (let j = 0; j <= n; j++) {
        const q = (j / n) * Math.PI * 2, x = Math.cos(q), y = Math.sin(q), w: V3 = [s[0] * x + t[0] * y, s[1] * x + t[1] * y, s[2] * x + t[2] * y];
        N.push(w);
        c.push([P[i][0] + w[0] * R(i), P[i][1] + w[1] * R(i), P[i][2] + w[2] * R(i)]);
      }
      if (prev) for (let j = 0; j < n; j++) this.quad(m, prev.c[j], prev.c[j + 1], c[j + 1], c[j], [[j / n, prev.v], [(j + 1) / n, prev.v], [(j + 1) / n, v], [j / n, v]], k, [prev.N[j], prev.N[j + 1], N[j + 1], N[j]]);
      if (caps && (i === 0 || i === P.length - 1)) for (let j = 1; j + 1 < n; j++) {
        const q = i ? [c[0], c[j], c[j + 1]] : [c[0], c[j + 1], c[j]];
        this.quad(m, q[0], q[1], q[2], q[2], [[0, 0], [1, 0], [1, 1], [1, 1]], k);
      }
      prev = { c, N, v };
    }
  }
  /** An upright round body from (radius, height) points. */
  lathe(m: string, x: number, z: number, pr: readonly (readonly [number, number])[], n = 16, U = 1, k = 1) {
    let v = 0;
    for (let i = 0; i + 1 < pr.length; i++) {
      const [r0, y0] = pr[i], [r1, y1] = pr[i + 1], l = Math.hypot(r1 - r0, y1 - y0) || 1, ny = (r0 - r1) / l, nr = (y1 - y0) / l;
      for (let j = 0; j < n; j++) {
        const a = -(j / n) * Math.PI * 2, b = -((j + 1) / n) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
        const w = (Math.PI * 2 * Math.max(r0, r1)) / U;
        this.quad(m, [x + ca * r0, y0, z + sa * r0], [x + cb * r0, y0, z + sb * r0], [x + cb * r1, y1, z + sb * r1], [x + ca * r1, y1, z + sa * r1], [[(j / n) * w, v], [((j + 1) / n) * w, v], [((j + 1) / n) * w, v + l / U], [(j / n) * w, v + l / U]], k, [[ca * nr, ny, sa * nr], [cb * nr, ny, sb * nr], [cb * nr, ny, sb * nr], [ca * nr, ny, sa * nr]]);
      }
      v += l / U;
    }
  }
  /** A level disc showing its picture once. */
  disc(m: string, x: number, y: number, z: number, r: number, n = 12, k = 1) {
    const b = this.buf(m);
    b.room(n + 1, n * 3);
    const c = this.vert(b, [x, y, z], [0, 1, 0], [0.5, 0.5], k);
    for (let j = 0; j < n; j++) {
      const a = (j / n) * Math.PI * 2;
      this.vert(b, [x + Math.cos(a) * r, y, z + Math.sin(a) * r], [0, 1, 0], [0.5 + Math.cos(a) / 2, 0.5 - Math.sin(a) / 2], k);
      b.i[b.ni++] = c;
      b.i[b.ni++] = c + 1 + ((j + 1) % n);
      b.i[b.ni++] = c + 1 + j;
    }
  }
  /** A flat ring, its picture `U` metres a repeat along and across. */
  ring(m: string, x: number, y: number, z: number, r0: number, r1: number, U = 1, n = 48, k = 1) {
    for (let j = 0; j < n; j++) {
      const a = (j / n) * Math.PI * 2, b = ((j + 1) / n) * Math.PI * 2, p = (q: number, r: number): V3 => [x + Math.cos(q) * r, y, z + Math.sin(q) * r];
      const u = (q: number) => (q * r1) / U;
      this.quad(m, p(b, r0), p(b, r1), p(a, r1), p(a, r0), [[u(b), 0], [u(b), (r1 - r0) / U], [u(a), (r1 - r0) / U], [u(a), 0]], k);
    }
  }
  /** A wet stain on the ground, `s` m across. */
  card2(x: number, z: number, s: number, y: number) {
    this.quad('puddle', [x - s, y, z + s * 0.7], [x + s, y, z + s * 0.7], [x + s, y, z - s * 0.7], [x - s, y, z - s * 0.7]);
  }
  /** A wall with openings left in it, cut where they stand. */
  holed(m: string, X0: number, X1: number, Y0: number, Y1: number, z: number, holes: readonly Hole[], U = 1, V = U, k = 1) {
    const ys = [...new Set([Y0, Y1, ...holes.flatMap((h) => [h[2], h[3]])])].filter((y) => y >= Y0 && y <= Y1).sort((a, b) => a - b);
    for (let j = 0; j + 1 < ys.length; j++) {
      const y0 = ys[j], y1 = ys[j + 1], ym = (y0 + y1) / 2;
      let x = X0;
      for (const h of holes.filter((q) => q[2] < ym && q[3] > ym).sort((a, b) => a[0] - b[0])) {
        this.face(m, x, h[0], y0, y1, z, U, V, k);
        x = Math.max(x, h[1]);
      }
      this.face(m, x, X1, y0, y1, z, U, V, k);
    }
  }
  /** The four sides of an opening, from z back to z - d. */
  reveal(m: string, h: Hole, z: number, d: number, U = 1, k = 0.8) {
    const [x0, x1, y0, y1] = h, b = z - d;
    this.quad(m, [x0, y0, z], [x1, y0, z], [x1, y0, b], [x0, y0, b], [[x0 / U, 0], [x1 / U, 0], [x1 / U, d / U], [x0 / U, d / U]], k);
    this.quad(m, [x0, y1, b], [x1, y1, b], [x1, y1, z], [x0, y1, z], [[x0 / U, 0], [x1 / U, 0], [x1 / U, d / U], [x0 / U, d / U]], k * 0.55);
    this.quad(m, [x0, y0, z], [x0, y0, b], [x0, y1, b], [x0, y1, z], [[0, y0 / U], [d / U, y0 / U], [d / U, y1 / U], [0, y1 / U]], k * 0.8);
    this.quad(m, [x1, y0, b], [x1, y0, z], [x1, y1, z], [x1, y1, b], [[0, y0 / U], [d / U, y0 / U], [d / U, y1 / U], [0, y1 / U]], k * 0.8);
  }
  /** A ready-made solid with smooth normals: corners in metres (`s` m a unit), its picture wrapped round over `U` m; darker towards its foot. */
  mesh(m: string, P: ArrayLike<number>, I: ArrayLike<number>, s: number, x: number, y: number, z: number, U = 1, foot = 1) {
    const n = P.length / 3, N = new Float32Array(P.length), b = this.buf(m), at = b.n;
    for (let i = 0; i < I.length; i += 3) {
      const [a, c, d] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3];
      const ux = P[c] - P[a], uy = P[c + 1] - P[a + 1], uz = P[c + 2] - P[a + 2], vx = P[d] - P[a], vy = P[d + 1] - P[a + 1], vz = P[d + 2] - P[a + 2];
      const q = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
      for (const j of [a, c, d]) for (let k = 0; k < 3; k++) N[j + k] += q[k];
    }
    while (b.c.length / 3 < b.n + n || b.i.length < b.ni + I.length) b.room(b.c.length / 3 < b.n + n ? b.c.length / 3 - b.n + 1 : 0, b.i.length < b.ni + I.length ? b.i.length - b.ni + 1 : 0);
    for (let i = 0; i < n; i++) {
      const j = i * 3, X = P[j] * s, Y = P[j + 1] * s, Z = P[j + 2] * s, l = Math.hypot(N[j], N[j + 1], N[j + 2]) || 1, v: V3 = [N[j] / l, N[j + 1] / l, N[j + 2] / l];
      this.vert(b, [x + X, y + Y, z + Z], v, [(X + Z) / U, Y / U], (foot + (1 - foot) * Math.min(1, Y / 2.5)) * (0.82 + 0.18 * v[1]));
    }
    for (let i = 0; i < I.length; i++) b.i[b.ni++] = at + I[i];
  }
  /** A pane of the glass picture (16 rooms), picked by a number. */
  pane(m: string, x0: number, x1: number, y0: number, y1: number, z: number, seed: number, k = 1) {
    const h = hash(seed) * 16 | 0, u = (h & 3) / 4, v = (h >> 2) / 4;
    this.card(m, x0, x1, y0, y1, z, [[u + 0.006, v + 0.006], [u + 0.244, v + 0.006], [u + 0.244, v + 0.244], [u + 0.006, v + 0.244]], k);
  }
  /** A window: frame bars round the opening and at `mx`, `my` (shares), glass behind. */
  window(h: Hole, z: number, glass: string, frame: string, seed: number, mx: readonly number[] = [], my: readonly number[] = [], w = 0.05) {
    const [x0, x1, y0, y1] = h, zf = z + 0.05;
    this.pane(glass, x0, x1, y0, y1, z, seed);
    for (const [a, b, c, d] of [[x0, x1, y0, y0 + w], [x0, x1, y1 - w, y1], [x0, x0 + w, y0, y1], [x1 - w, x1, y0, y1], ...mx.map((q) => [x0 + (x1 - x0) * q - w / 2, x0 + (x1 - x0) * q + w / 2, y0, y1]), ...my.map((q) => [x0, x1, y0 + (y1 - y0) * q - w / 2, y0 + (y1 - y0) * q + w / 2])]) this.box(frame, a, b, c, d, z, zf, 1, 1, 'bu');
  }
}

export const hash = (n: number) => {
  let h = Math.imul(Math.round(n * 1000) ^ 0x9e3779b9, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const norm = (a: V3): V3 => {
  const l = Math.hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

export interface Wall { x: number; z: number; ux: number; uz: number; L: number }
/** The walls of an outline, each from its left end as seen from outside, in the outline's order. */
export function wallsOf(p: readonly (readonly [number, number])[]): Wall[] {
  let a = 0;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) a += p[j][0] * p[i][1] - p[i][0] * p[j][1];
  return p.map((q, i) => {
    const r = p[(i + 1) % p.length], [s, e] = a > 0 ? [r, q] : [q, r], L = Math.hypot(e[0] - s[0], e[1] - s[1]);
    return { x: s[0], z: s[1], ux: (e[0] - s[0]) / L, uz: (e[1] - s[1]) / L, L };
  });
}
/** The outline as a level face (a roof) in the kit's present frame turned to the world's axes. */
export function roofOf(K: Kit, m: string, p: readonly (readonly [number, number])[], y: number, pad: number | null, U = 3) {
  const o = p[0];
  K.frame(o[0], o[1], 1, 0, pad);
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(p.map((q) => new THREE.Vector2(q[0], q[1])), [])) {
    const t = [p[a], p[b], p[c]], s = (t[1][0] - t[0][0]) * (t[2][1] - t[0][1]) - (t[2][0] - t[0][0]) * (t[1][1] - t[0][1]);
    const q = (s < 0 ? t : [t[0], t[2], t[1]]).map((r) => [r[0] - o[0], y, r[1] - o[1]] as V3), uv = q.map((r) => [r[0] / U, -r[2] / U] as UV);
    K.quad(m, q[0], q[1], q[2], q[2], [...uv, uv[2]]);
  }
}

// ---------------------------------------------------------------- pictures

type G = CanvasRenderingContext2D;
export const tint = (c: string, k: number) => {
  const v = parseInt(c.slice(1), 16), f = (s: number) => Math.max(0, Math.min(255, Math.round(((v >> s) & 255) * k)));
  return `rgb(${f(16)},${f(8)},${f(0)})`;
};
export const rand = (seed: number) => {
  let s = seed >>> 0 || 1;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
};
/** Fine grain and a few soft stains over the whole picture. */
export function grain(g: G, w: number, h: number, n: number, dark: number, r: () => number, stains = 10) {
  dark = Math.min(dark, 0.24);
  for (let i = 0; i < n; i++) {
    g.fillStyle = r() < 0.55 ? `rgba(0,0,0,${dark * r()})` : `rgba(255,255,255,${dark * r()})`;
    g.fillRect(r() * w, r() * h, 1 + r() * 1.4, 1 + r() * 1.4);
  }
  for (let i = 0; i < stains; i++) {
    const x = r() * w, y = r() * h, q = (0.05 + r() * 0.16) * w;
    // (wrapped, so the tiles do not show)
    for (const [ox, oy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) {
      const f = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, q);
      f.addColorStop(0, `rgba(0,0,0,${dark * 0.16})`);
      f.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = f;
      g.fillRect(x + ox - q, y + oy - q, q * 2, q * 2);
    }
  }
}
/** Slabs in rows: `rows` of `cols`, every other row shifted; each its own shade. */
export function slabs(g: G, w: number, h: number, rows: number, cols: number, base: string, joint: string, spread: number, seed: number, shift = 0.5, gap = 3, speck = 9000) {
  const r = rand(seed), ch = h / rows, cw = w / cols;
  g.fillStyle = joint;
  g.fillRect(0, 0, w, h);
  for (let j = 0; j < rows; j++) for (let i = -1; i < cols; i++) {
    const k = 1 - spread / 2 + spread * hash(((i + cols) % cols) * 7 + j * 131 + seed), x = (i + (j % 2 ? shift : 0)) * cw;
    g.fillStyle = tint(base, k);
    g.fillRect(x + gap / 2, j * ch + gap / 2, cw - gap, ch - gap);
  }
  grain(g, w, h, speck, 0.16, r);
}

/** Leaves as cards: `kind` leaves only, or with blooms. */
function leaves(g: G, w: number, h: number, bloom: string[] | null, seed: number) {
  const r = rand(seed);
  g.clearRect(0, 0, w, h);
  for (let i = 0; i < 420; i++) {
    const a = r() * 6.28, q = Math.sqrt(r()) * w * 0.44, x = w / 2 + Math.cos(a) * q, y = h * 0.52 + Math.sin(a) * q * 0.95, s = w * (0.02 + r() * 0.028);
    g.fillStyle = `hsl(${84 + r() * 34},${34 + r() * 22}%,${15 + (1 - y / h) * 24 + r() * 10}%)`;
    g.save();
    g.translate(x, y);
    g.rotate(r() * 6.28);
    g.beginPath();
    g.moveTo(-s * 1.7, 0);
    g.quadraticCurveTo(0, -s, s * 1.7, 0);
    g.quadraticCurveTo(0, s, -s * 1.7, 0);
    g.fill();
    g.restore();
  }
  if (bloom) for (let i = 0; i < 46; i++) {
    const a = r() * 6.28, q = Math.sqrt(r()) * w * 0.4, x = w / 2 + Math.cos(a) * q, y = h * 0.42 + Math.sin(a) * q * 0.8, s = w * (0.02 + r() * 0.018), c = bloom[(r() * bloom.length) | 0];
    for (let p = 0; p < 5; p++) {
      g.fillStyle = tint(c, 0.82 + r() * 0.25);
      g.beginPath();
      g.arc(x + Math.cos(p * 1.257) * s * 0.7, y + Math.sin(p * 1.257) * s * 0.7, s * 0.62, 0, 7);
      g.fill();
    }
    g.fillStyle = '#c9a24a';
    g.fillRect(x - s * 0.2, y - s * 0.2, s * 0.4, s * 0.4);
  }
}

export const PICT: Record<string, [number, number, (g: G, w: number, h: number) => void]> = {
  // light granite paving, 2.4 m
  slab: [1024, 1024, (g, w, h) => slabs(g, w, h, 4, 2, '#a9aaa8', '#6b6c69', 0.12, 11, 0.5, 4, 60000)],
  // small dark blocks, 1.6 m
  dark: [512, 512, (g, w, h) => slabs(g, w, h, 4, 4, '#55585a', '#3b3d3e', 0.36, 23, 0.5, 4, 26000)],
  // large grey slabs that stand wet, 2.7 m
  pathway: [1024, 1024, (g, w, h) => slabs(g, w, h, 4, 3, '#85878a', '#66686a', 0.2, 37, 0, 3, 60000)],
  // drain slots, 0.6 m
  slots: [128, 128, (g, w, h) => {
    g.fillStyle = '#6f6a60';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 12; i++) ((g.fillStyle = '#1b1a18'), g.fillRect(8, i * (h / 12) + 3, w - 16, 5));
  }],
  granite: [512, 512, (g, w, h) => {
    g.fillStyle = '#aeada8';
    g.fillRect(0, 0, w, h);
    grain(g, w, h, 34000, 0.2, rand(5), 14);
  }],
  concrete: [512, 512, (g, w, h) => {
    g.fillStyle = '#a7a6a1';
    g.fillRect(0, 0, w, h);
    grain(g, w, h, 22000, 0.1, rand(8), 40);
  }],
  // a steel plate over a jet: a rim, a ring of slots, a centre
  plate: [128, 128, (g, w) => {
    const c = w / 2;
    for (const [r, k] of [[64, '#8f9496'], [58, '#c9cdce'], [40, '#aab0b2'], [37, '#c3c7c8']] as const) ((g.fillStyle = k), g.beginPath(), g.arc(c, c, r, 0, 7), g.fill());
    g.fillStyle = '#54595b';
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * 6.283;
      g.beginPath();
      g.arc(c + Math.cos(a) * 49, c + Math.sin(a) * 49, 3.2, 0, 7);
      g.fill();
    }
    g.beginPath();
    g.arc(c, c, 8, 0, 7);
    g.fill();
  }],
  leaf: [256, 256, (g, w, h) => leaves(g, w, h, null, 3)],
  bloom: [256, 256, (g, w, h) => leaves(g, w, h, ['#c9547f', '#d98aa6', '#efe6e6', '#b83e63'], 9)],
  // broken water: beads that part as they go, 2 m
  beads: [64, 1024, (g, w, h) => {
    const r = rand(77);
    g.clearRect(0, 0, w, h);
    for (let y = 0; y < h; y += 13 + r() * 24) {
      const x = w / 2 + (r() - 0.5) * 26, a = 3.5 + r() * 7, b = a * (0.9 + r() * 0.9);
      for (const oy of [0, -h]) {
        const f = g.createRadialGradient(x - a * 0.3, y + oy - b * 0.35, 1, x, y + oy, b);
        f.addColorStop(0, '#ffffff');
        f.addColorStop(0.3, '#c6d0d6');
        f.addColorStop(0.75, '#8b9aa4');
        f.addColorStop(1, '#d3dce1');
        g.fillStyle = f;
        g.beginPath();
        g.ellipse(x, y + oy, a, b, (r() - 0.5) * 0.6, 0, 7);
        g.fill();
      }
      if (r() < 0.5) ((g.fillStyle = '#dfe6ea'), g.beginPath(), g.arc(w * r(), y + 9, 2 + r() * 2.4, 0, 7), g.fill());
    }
  }],
  // a jet thrown straight up: a rope below, broken above
  spout: [64, 512, (g, w, h) => {
    const r = rand(41);
    g.clearRect(0, 0, w, h);
    for (let y = 0; y < h; y += 3) {
      const t = y / h, wd = 5 + 13 * (1 - t) ** 2;
      if (r() < 0.25 + t * 0.75) {
        g.fillStyle = r() < 0.5 ? '#f4f8fa' : '#b9c6ce';
        g.beginPath();
        g.ellipse(w / 2 + (r() - 0.5) * wd * 1.5, y, wd * (0.3 + r() * 0.4), 3 + r() * 4, 0, 0, 7);
        g.fill();
      }
    }
  }],
  // where the water has run: the edge breaks up
  puddle: [512, 512, (g, w, h) => {
    const r = rand(15);
    g.clearRect(0, 0, w, h);
    g.fillStyle = '#4c4a45';
    for (let i = 0; i < 260; i++) {
      const a = r() * 6.28, q = Math.sqrt(r()) * w * 0.36, s = w * (0.03 + r() * 0.08);
      g.beginPath();
      g.ellipse(w / 2 + Math.cos(a) * q, h / 2 + Math.sin(a) * q * 0.86, s, s * (0.5 + r() * 0.5), r() * 3, 0, 7);
      g.fill();
    }
  }],
  wood: [256, 256, (g, w, h) => {
    const r = rand(61);
    for (let i = 0; i < 4; i++) {
      g.fillStyle = tint('#7a5638', 0.86 + r() * 0.26);
      g.fillRect(0, (i * h) / 4, w, h / 4);
      for (let k = 0; k < 40; k++) ((g.fillStyle = `rgba(35,18,6,${0.05 + r() * 0.14})`), g.fillRect(0, ((i + r()) * h) / 4, w, 1 + r()));
      g.fillStyle = 'rgba(15,8,3,0.75)';
      g.fillRect(0, (i * h) / 4, w, 3);
    }
  }],
  metal: [128, 128, (g, w, h) => {
    const r = rand(71);
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) ((g.fillStyle = `rgba(0,0,0,${r() * 0.09})`), g.fillRect(0, r() * h, w, 1));
    grain(g, w, h, 500, 0.12, r, 5);
  }],
  // sixteen rooms behind glass
  panes: [512, 512, (g, w) => {
    const c = w / 4, r = rand(29);
    for (let i = 0; i < 16; i++) {
      const x = (i & 3) * c, y = (i >> 2) * c, f = g.createLinearGradient(0, y, 0, y + c), k = 0.75 + r() * 0.5;
      f.addColorStop(0, tint('#5e737c', k));
      f.addColorStop(0.5, tint('#33434b', k));
      f.addColorStop(1, tint('#1c262b', k));
      g.fillStyle = f;
      g.fillRect(x, y, c, c);
      const q = r();
      if (q < 0.4) ((g.fillStyle = `rgba(196,194,184,${0.3 + r() * 0.35})`), g.fillRect(x, y, c, c * (0.2 + r() * 0.6)));
      else if (q < 0.6) for (let j = 0; j < 14; j++) ((g.fillStyle = 'rgba(190,190,182,0.4)'), g.fillRect(x, y + j * c * 0.045, c, c * 0.02));
      g.fillStyle = 'rgba(12,16,18,0.7)';
      for (let j = 0; j < 3; j++) g.fillRect(x + r() * c * 0.8, y + c * (0.62 + r() * 0.2), c * (0.1 + r() * 0.18), c * 0.4);
      ((g.fillStyle = 'rgba(230,226,205,0.5)'), g.fillRect(x + c * 0.2, y + c * 0.07, c * 0.5, 2));
    }
  }],
};

const PALE = 0xffffff;
interface MatOf { pict: string; color?: number; rough?: number; metal?: number; cut?: boolean; env?: number; lit?: number; snow?: boolean; bias?: number; both?: boolean; /** Seen through: how solid it is. */ clear?: number; /** The colour of its own light. */ glow?: number; /** Only adds light. */ sum?: boolean }
export const MATS: Record<string, MatOf> = {
  slab: { pict: 'slab', rough: 0.9, bias: -2, snow: true },
  dark: { pict: 'dark', rough: 0.85, bias: -3, snow: true },
  darkwet: { pict: 'dark', color: 0x4e4e4d, rough: 0.2, env: 0.62, bias: -3 },
  wet: { pict: 'pathway', color: 0x7d7d7b, rough: 0.2, env: 0.62, bias: -3 },
  puddle: { pict: 'puddle', color: 0x55524c, rough: 0.3, env: 0.35, cut: true, bias: -5 },
  slots: { pict: 'slots', rough: 0.7, bias: -4 },
  plate: { pict: 'plate', rough: 0.3, metal: 0.75, cut: false, bias: -5 },
  granite: { pict: 'granite', rough: 0.88, snow: true },
  graniteD: { pict: 'granite', color: 0x6d6e6e, rough: 0.8, snow: true },
  concrete: { pict: 'concrete', rough: 0.92, snow: true },
  wood: { pict: 'wood', rough: 0.8, snow: true },
  leaf: { pict: 'leaf', rough: 0.9, env: 0.4, cut: true, both: true },
  bloom: { pict: 'bloom', rough: 0.9, env: 0.4, cut: true, both: true },
  beads: { pict: 'beads', color: 0xdfe6ea, rough: 0.2, cut: true, both: true, env: 0.8 },
  spout: { pict: 'spout', rough: 0.25, cut: true, both: true, env: 1.4 },
  black: { pict: 'metal', color: 0x2a2b2c, rough: 0.6, metal: 0.35, snow: true },
  bronze: { pict: 'metal', color: 0x3c332d, rough: 0.55, metal: 0.35, snow: true },
  steel: { pict: 'metal', color: 0xb9bdbf, rough: 0.4, metal: 0.7, snow: true },
  glass: { pict: 'panes', color: PALE, rough: 0.08, metal: 0.25, env: 1.25, lit: 0.9 },
};

/** The materials of the places, one each for all of them. */
export class PlaceMats {
  private m = new Map<string, THREE.MeshStandardMaterial>();
  private tex = new Map<string, THREE.Texture>();
  private lit: { m: THREE.MeshStandardMaterial; k: number; day: number }[] = [];
  private night = -1;
  readonly missing = new Set<string>();
  /** Pictures and materials a place brings along. */
  add(p: typeof PICT, m: Record<string, MatOf>) {
    Object.assign(PICT, p);
    Object.assign(MATS, m);
  }
  pict(k: string) {
    let t = this.tex.get(k);
    if (!t) {
      const [w, h, f] = PICT[k];
      t = lazyCanvasTexture(w, h, (g) => f(g, w, h));
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = 8;
      this.tex.set(k, t);
    }
    return t;
  }
  get(k: string): THREE.MeshStandardMaterial {
    let m = this.m.get(k);
    if (m) return m;
    if (k.startsWith('bm:')) {
      const [, id, c] = k.split(':');
      m = bmMaterial(id as never, 1, 1, parseInt(c ?? 'ffffff', 16), { vertexColors: true });
      snowTop(m);
      this.m.set(k, m);
      return m;
    }
    if (!MATS[k]) {
      // (a name no table has must not stop the game's frame: plain concrete, and it is reported)
      if (!this.missing.has(k)) console.warn('places: no material', k);
      this.missing.add(k);
      return this.get('concrete');
    }
    const q = MATS[k], map = this.pict(q.pict);
    m = new THREE.MeshStandardMaterial({ map, color: q.color ?? PALE, roughness: q.rough ?? 0.85, metalness: q.metal ?? 0, envMapIntensity: q.env ?? 0.8, vertexColors: true });
    if (q.cut) m.alphaTest = 0.45;
    if (q.both) m.side = THREE.DoubleSide;
    if (q.bias) ((m.polygonOffset = true), (m.polygonOffsetFactor = m.polygonOffsetUnits = q.bias));
    if (q.clear) ((m.transparent = true), (m.opacity = q.clear), (m.depthWrite = false));
    if (q.sum) ((m.transparent = true), (m.blending = THREE.AdditiveBlending), (m.depthWrite = false));
    if (q.lit) {
      m.emissiveMap = map;
      m.emissive.setHex(q.glow ?? 0xffdfb4);
      m.emissiveIntensity = 0;
      this.lit.push({ m, k: q.lit, day: q.lit > 1.5 ? q.lit * 0.55 : 0 });
      this.night = -1;
    }
    if (q.snow) snowTop(m);
    m.name = `place:${k}`;
    this.m.set(k, m);
    return m;
  }
  update(night: number) {
    if (Math.abs(night - this.night) < 0.01) return;
    this.night = night;
    for (const l of this.lit) l.m.emissiveIntensity = l.day + (l.k - l.day) * night;
  }
}
