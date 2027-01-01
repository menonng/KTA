// What the hand-built city buildings (render/heroes/*.ts) are put together from: vertex buffers for
// a handful of shared materials (stone, concrete, brick, panels, mirror glass, lit rooms, cut-out
// signs, lamps), and `Face`, a wall one works on in metres along it, up it and out of it.
//
// Every vertex carries its colour, so a building in five kinds of stone is still one draw of the
// stone, and three numbers more (`aux`) the material's shader reads:
//   opaque   joint spacing along and up the wall (m, 0 none), 1 = open mesh (the holes let through),
//            2 = laid in bond, every other course half a piece on
//   glass    half width of the painted frame lines in panes (along, up; below 0 dark ones), and who
//            is behind it after dark: 0 offices, 1 homes and hotel rooms, 2 shops, 3 always lit,
//            4 fritted glass, -1 never (rails, painted panes). `Kit.tri` packs the size of a pane over it (`sized`)
//   sign     its glow; up -1 leaves (no mirror on them), -2 leaves of a tree (they throw a shadow)
//   room     width of a room and height of a storey (m), kind of shop
//   face     what it gives off by day and by night, in shares of its colour (letters, light boxes)
//   inn      a thing indoors: its own glow, how far in from the glass it stands (m), its share of light
//   pic      the same with a picture from the page of signs
//   pane     clear glass before a real room: how dark (0..1), how strong its mirror (1 plain, 2 coated)
//   pit      a stair well going down behind a flat lid: its width and length (m); normals are the wall's
//   wash     light thrown on a wall, added to it
// UVs are metres for the opaque ones and the rooms, panes for the glass (`inn`: 1000 / 2000 / 3000 added for a room's floor / wall / ceiling).
import * as THREE from 'three';
import { cut, setText, type NameId } from './letters';
import NAMES from './names.json';

export type V2 = [number, number];
export type V3 = [number, number, number];
export type RGB = [number, number, number];
export type SignRect = { u0: number; v0: number; u1: number; v1: number; w: number };
/** Where each sign stands on the page of signs (mats.ts), and its width over its height. */
export interface Signs {
  at(id: string): SignRect;
}
export type Mat = 'stone' | 'conc' | 'brick' | 'metal' | 'glass' | 'room' | 'sign' | 'lamp' | 'face' | 'inn' | 'pic' | 'pane' | 'wash' | 'pit';

/** 0..255 sRGB to a linear vertex colour. */
export const rgb = (r: number, g: number, b: number): RGB => {
  const f = (v: number) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4);
  return [f(r), f(g), f(b)];
};
export const shade = (c: RGB, k: number): RGB => [c[0] * k, c[1] * k, c[2] * k];

/** Seeded random numbers (mulberry32). */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** One material's triangles, packed. */
export interface Arrays {
  p: Float32Array;
  n: Int8Array;
  t: Float32Array;
  c: Uint16Array;
  x: Float32Array;
  /** Lowest and highest corner. */
  box: number[];
}

/** Triangles of one material. */
class Buf {
  p: number[] = [];
  n: number[] = [];
  t: number[] = [];
  c: number[] = [];
  x: number[] = [];
  vert(p: V3, n: V3, t: V2, c: RGB, x: V3) {
    this.p.push(p[0], p[1], p[2]);
    this.n.push(n[0], n[1], n[2]);
    this.t.push(t[0], t[1]);
    this.c.push(c[0], c[1], c[2]);
    this.x.push(x[0], x[1], x[2]);
  }
  /** As the GPU takes them (see `geometryOf`). */
  arrays(): Arrays {
    const n = new Int8Array(this.n.length), c = new Uint16Array(this.c.length);
    for (let i = 0; i < n.length; i++) n[i] = Math.round(this.n[i] * 127);
    for (let i = 0; i < c.length; i++) c[i] = Math.round(Math.min(1, Math.max(0, this.c[i])) * 65535);
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < this.p.length; i++) (lo[i % 3] = Math.min(lo[i % 3], this.p[i])), (hi[i % 3] = Math.max(hi[i % 3], this.p[i]));
    return { p: new Float32Array(this.p), n, t: new Float32Array(this.t), c, x: new Float32Array(this.x), box: [...lo, ...hi] };
  }
}

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: V3): V3 => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

export interface Look {
  col: RGB;
  /** `aux` of the material (see the top of the file). */
  aux?: V3;
}

/** One building being put together: its frame is the map's, less its middle (cx, cz). */
export class Kit {
  /** Always drawn; `fine`: small parts, drawn near by only. */
  base = new Map<Mat, Buf>();
  fine = new Map<Mat, Buf>();
  /** Small parts are being added. */
  small = false;
  constructor(
    readonly cx: number,
    readonly cz: number,
    readonly page: Signs,
  ) {}

  buf(m: Mat): Buf {
    const set = this.small ? this.fine : this.base;
    let b = set.get(m);
    if (!b) set.set(m, (b = new Buf()));
    return b;
  }

  /** The rest of `f` goes into the small parts. */
  detail(f: () => void) {
    const was = this.small;
    this.small = true;
    f();
    this.small = was;
  }

  /** Triangle, counter-clockwise from the front, UVs given or in metres on its own plane. */
  tri(m: Mat, a: V3, b: V3, c: V3, l: Look, uv?: [V2, V2, V2], nrm?: [V3, V3, V3]) {
    const n = unit(cross(sub(b, a), sub(c, a)));
    const t = uv ?? ([a, b, c].map((p) => planar(p, n)) as [V2, V2, V2]);
    const x = m === 'glass' && Math.abs(n[1]) < 0.7 ? sized(a, b, c, t, l.aux ?? [0, 0, 0]) : (l.aux ?? [0, 0, 0]), q = this.buf(m);
    q.vert([a[0] - this.cx, a[1], a[2] - this.cz], nrm?.[0] ?? n, t[0], l.col, x);
    q.vert([b[0] - this.cx, b[1], b[2] - this.cz], nrm?.[1] ?? n, t[1], l.col, x);
    q.vert([c[0] - this.cx, c[1], c[2] - this.cz], nrm?.[2] ?? n, t[2], l.col, x);
  }
  quad(m: Mat, a: V3, b: V3, c: V3, d: V3, l: Look, uv?: [V2, V2, V2, V2]) {
    // (one plane for the UVs of both halves)
    const n = unit(cross(sub(c, a), sub(d, b)));
    const t = uv ?? ([a, b, c, d].map((p) => planar(p, n)) as [V2, V2, V2, V2]);
    this.tri(m, a, b, c, l, [t[0], t[1], t[2]]);
    this.tri(m, a, c, d, l, [t[0], t[2], t[3]]);
  }

  /** A flat polygon at height y facing up (or down), with holes. */
  cap(m: Mat, pts: V2[], y: number, l: Look, down = false, holes: V2[][] = []) {
    const c = pts.map(([x, z]) => new THREE.Vector2(x, z)), h = holes.map((r) => r.map(([x, z]) => new THREE.Vector2(x, z)));
    if (THREE.ShapeUtils.isClockWise(c)) c.reverse();
    for (const r of h) if (!THREE.ShapeUtils.isClockWise(r)) r.reverse();
    const all = [...c, ...h.flat()];
    for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(c, h)) {
      const P = [i, j, k].map((q) => [all[q].x, y, all[q].y] as V3);
      const up = cross(sub(P[1], P[0]), sub(P[2], P[0]))[1] > 0;
      if (up !== down) this.tri(m, P[0], P[1], P[2], l);
      else this.tri(m, P[0], P[2], P[1], l);
    }
  }

  /** The walls of a ring, one Face each, facing out. */
  faces(pts: V2[]): Face[] {
    const r = outward(pts);
    return r.map((p, i) => new Face(this, p, r[(i + 1) % r.length]));
  }
  /** Plain walls round a ring. */
  ring(m: Mat, pts: V2[], y0: number, y1: number, l: Look) {
    let s = 0;
    for (const f of this.faces(pts)) {
      f.rect(m, 0, f.len, y0, y1, 0, l, s);
      s += f.len;
    }
  }
  /** A block on a ring: walls and a flat top (and an underside). */
  block(m: Mat, pts: V2[], y0: number, y1: number, l: Look, bottom = false, top: Look = l) {
    this.ring(m, pts, y0, y1, l);
    this.cap(m, pts, y1, top);
    if (bottom) this.cap(m, pts, y0, l, true);
  }
  /** The flat roof behind a parapet: deck `drop` below the wall's top, `w` the parapet's thickness. */
  roof(m: Mat, pts: V2[], top: number, drop: number, w: number, l: Look, deck: Look = { col: rgb(112, 112, 108) }) {
    const r = outward(pts), i = inset(r, w);
    this.cap(m, r, top, l, false, [i]);
    for (let k = 0; k < i.length; k++) {
      const a = i[k], b = i[(k + 1) % i.length];
      this.quad(m, [b[0], top - drop, b[1]], [a[0], top - drop, a[1]], [a[0], top, a[1]], [b[0], top, b[1]], l);
    }
    this.cap('conc', i, top - drop, deck);
  }
  /** An axis-free box from its middle, half sizes and turn. */
  box(m: Mat, x: number, y: number, z: number, hx: number, h: number, hz: number, yaw: number, l: Look, bottom = false) {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const at = (i: number, j: number): V2 => [x + i * hx * c + j * hz * s, z - i * hx * s + j * hz * c];
    this.block(m, [at(-1, -1), at(1, -1), at(1, 1), at(-1, 1)], y, y + h, l, bottom);
  }
  /** A straight bar between two points, w across and t deep (square to it, `up` its upper side). */
  bar(m: Mat, a: V3, b: V3, w: number, t: number, l: Look, out?: V3) {
    const d = unit(sub(b, a));
    const o = out ? unit(out) : Math.abs(d[1]) > 0.95 ? ([1, 0, 0] as V3) : ([0, 1, 0] as V3);
    const s = unit(cross(d, o)), f = unit(cross(s, d));
    const q = (p: V3, i: number, j: number): V3 => [p[0] + (s[0] * i * w + f[0] * j * t) / 2, p[1] + (s[1] * i * w + f[1] * j * t) / 2, p[2] + (s[2] * i * w + f[2] * j * t) / 2];
    const A = [q(a, -1, -1), q(a, 1, -1), q(a, 1, 1), q(a, -1, 1)], B = [q(b, -1, -1), q(b, 1, -1), q(b, 1, 1), q(b, -1, 1)];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      this.quad(m, A[j], A[i], B[i], B[j], l);
    }
    this.quad(m, A[0], A[1], A[2], A[3], l);
    this.quad(m, B[1], B[0], B[3], B[2], l);
  }
  /** An upright round column or pipe. */
  tube(m: Mat, x: number, z: number, r: number, y0: number, y1: number, l: Look, seg = 12) {
    for (let i = 0; i < seg; i++) {
      const p = (k: number): V3 => [Math.cos((k / seg) * Math.PI * 2), 0, Math.sin((k / seg) * Math.PI * 2)];
      const a = p(i), b = p(i + 1);
      const A = (q: V3, y: number): V3 => [x + q[0] * r, y, z + q[2] * r];
      this.tri(m, A(b, y0), A(a, y0), A(a, y1), l, undefined, [b, a, a]);
      this.tri(m, A(b, y0), A(a, y1), A(b, y1), l, undefined, [b, a, b]);
    }
    this.cap(m, Array.from({ length: seg }, (_, i) => [x + Math.cos((i / seg) * Math.PI * 2) * r, z + Math.sin((i / seg) * Math.PI * 2) * r] as V2), y1, l);
  }
  /** A shrub about r across from its middle, its foot at y: crossed cards of leaves (signs.ts, `shrub`). */
  shrub(x: number, y: number, z: number, r: number, seed: number) {
    const R = rng(seed), C: V3 = [x, y + r * 0.5, z];
    // (three cards through the middle, and smaller clumps standing out of them so that no card shows its edge)
    for (let i = 0; i < 3; i++) this.leaf('shrub', [x, y - r * 0.06, z], (i * Math.PI) / 3 + R() * 0.5, r * (0.95 + R() * 0.2), r * (1.5 + R() * 0.35), (R() - 0.5) * 0.3, 0.62 + 0.14 * R(), C);
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4 + R(), d = r * (0.3 + 0.45 * R()), q = r * (0.42 + 0.22 * R());
      this.leaf('shrub', [x + Math.cos(a) * d, y + (i % 3) * r * 0.36 * R() - r * 0.05, z + Math.sin(a) * d], a + 1.57 + (R() - 0.5) * 1.2, q, q * 1.75, 0.35 * (R() - 0.3), 0.72 + 0.3 * R(), C);
    }
  }
  /** A cut-out card of leaves standing on p, turned by a, leaning; lit as part of a round crown about c, from both sides alike. */
  private leaf(pic: 'shrub' | 'pine', p: V3, a: number, w: number, h: number, lean: number, sh: number, c: V3) {
    const s = this.page.at(pic), C = Math.cos(a), S = Math.sin(a), at = (e: number, q: number): V3 => [p[0] + C * w * e - S * q * h * lean, p[1] + q * h, p[2] + S * w * e + C * q * h * lean], l: Look = { col: [sh, sh, sh], aux: [0, pic === 'pine' ? -2 : -1, 0] };
    const N = (v: V3): V3 => { const n = unit(sub(v, c)); return unit([n[0] * 0.8, n[1] * 0.6 + 0.75, n[2] * 0.8]); };
    for (const e of [1, -1]) {
      const A = at(-e, 0), B = at(e, 0), D = at(e, 1), E = at(-e, 1);
      this.tri('sign', A, B, D, l, [[s.u0, s.v0], [s.u1, s.v0], [s.u1, s.v1]], [N(A), N(B), N(D)]), this.tri('sign', A, D, E, l, [[s.u0, s.v0], [s.u1, s.v1], [s.u0, s.v1]], [N(A), N(D), N(E)]);
    }
  }
  /** A red pine as they stand before offices here: a bent bare trunk, red towards the top, and flat pads of needles on its boughs. */
  pine(x: number, y: number, z: number, h: number, seed: number) {
    const R = rng(seed * 17 + 3), lean = R() * 6.283, bend = h * (0.05 + 0.1 * R()), wob = R() * 6;
    const at = (t: number): V3 => [x + Math.cos(lean) * bend * (Math.sin(t * 2.6 + wob) - Math.sin(wob)), y + h * 0.93 * t, z + Math.sin(lean) * bend * (Math.cos(t * 3.1 + wob) - Math.cos(wob))];
    const bark = (t: number): Look => { const q = Math.max(0, Math.min(1, (t - 0.1) / 0.5)), m = (u: number, v: number) => u + (v - u) * q; return { col: rgb(m(74, 112), m(62, 76), m(54, 58)), aux: [0, 0, 0] }; }, N = 9, G = 7;
    const ring = (i: number) => { const t = Math.max(-0.02, i / N), c = at(t), w = h * 0.019 * (1.25 - t * 0.85) * (i ? 1 : 1.25) * (0.94 + 0.12 * R()); return Array.from({ length: G }, (_, j): [V3, V3] => { const a = (j / G) * 6.2832, n: V3 = [Math.cos(a), 0, Math.sin(a)]; return [[c[0] + n[0] * w, c[1], c[2] + n[2] * w], n]; }); };
    for (let i = 0, o = ring(0); i < N; i++) {
      const u = ring(i + 1);
      for (let j = 0; j < G; j++) { const a = o[j], b = o[(j + 1) % G], c = u[(j + 1) % G], d = u[j]; this.tri('conc', b[0], a[0], d[0], bark(i / N), undefined, [b[1], a[1], d[1]]), this.tri('conc', b[0], d[0], c[0], bark(i / N), undefined, [b[1], d[1], c[1]]); }
      o = u;
    }
    const top = at(0.72), pad = (c: V3, r: number) => {
      const th = r * (0.62 + 0.2 * R()), a0 = R() * 3.14;
      for (let i = 0; i < 4; i++) this.leaf('pine', [c[0], c[1] - 0.25 * th, c[2]], a0 + (i * Math.PI) / 4 + R() * 0.3, r * (0.9 + 0.25 * R()), th, (R() - 0.5) * 0.7, 0.42 + 0.3 * R(), [(c[0] + top[0]) / 2, c[1] - r, (c[2] + top[2]) / 2]);
    };
    const m = 8 + Math.floor(R() * 4);
    for (let i = 0; i < m; i++) {
      const t = 0.5 + (0.44 * (i + R() * 0.6)) / m, a = i * 2.4 + R(), o = at(t), l = h * (0.3 * (1.12 - t) + 0.05 + 0.06 * R()), e: V3 = [o[0] + Math.cos(a) * l, o[1] + h * (0.02 + 0.05 * R()), o[2] + Math.sin(a) * l];
      this.bar('conc', o, e, h * 0.011, h * 0.011, bark(1));
      pad(e, h * (0.13 + 0.05 * R()));
      if (l > h * 0.16) pad([(o[0] + e[0]) / 2, (o[1] + e[1]) / 2 + h * 0.025, (o[2] + e[2]) / 2], h * 0.11);
    }
    pad(at(1), h * 0.16), pad([at(0.95)[0] + h * 0.06, at(0.93)[1], at(0.95)[2] - h * 0.05], h * 0.14);
  }
}

/** The glass's `aux` with the size of a pane (what one step of its UVs is in metres) packed over its use,
 * in steps of 4 cm: the rooms behind it are as wide and high as it says (mats.ts hkPane). */
function sized(a: V3, b: V3, c: V3, t: [V2, V2, V2], x: V3): V3 {
  const e = sub(b, a), f = sub(c, a), e0 = t[1][0] - t[0][0], e1 = t[1][1] - t[0][1], f0 = t[2][0] - t[0][0], f1 = t[2][1] - t[0][1], D = e0 * f1 - f0 * e1;
  if (x[2] < 0 || Math.abs(D) < 1e-6) return x;
  const len = (p: number, q: number) => Math.hypot(e[0] * p - f[0] * q, e[1] * p - f[1] * q, e[2] * p - f[2] * q) / Math.abs(D);
  const w = len(f1, e1), h = len(f0, e0);
  if (w < 0.25 || h < 0.25) return x;
  const q = (v: number) => Math.min(255, Math.round(v / 0.04));
  return [x[0], x[1], x[2] + 1 + 16 * (q(w) + 256 * q(h))];
}

/** UVs in metres on a triangle's own plane: along the level and up it. */
function planar(p: V3, n: V3): V2 {
  if (Math.abs(n[1]) > 0.94) return [p[0], p[2]];
  const t = unit([n[2], 0, -n[0]]), u = cross(n, t);
  return [p[0] * t[0] + p[2] * t[2], p[0] * u[0] + p[1] * u[1] + p[2] * u[2]];
}

/** The ring ordered so that the faces built along it look out. */
export function outward(pts: V2[]): V2[] {
  let a = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], q = pts[(i + 1) % pts.length];
    a += p[0] * q[1] - q[0] * p[1];
  }
  return a > 0 ? [...pts].reverse() : pts;
}

/** The ring moved in by d (out when below 0), corners mitred. */
export function inset(pts: V2[], d: number | ((i: number) => number)): V2[] {
  const r = outward(pts), n = r.length, D = typeof d === 'number' ? () => d : d;
  const line = (i: number) => {
    const a = r[i], b = r[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const u = (b[0] - a[0]) / l, v = (b[1] - a[1]) / l;
    return { x: a[0] + v * D(i), z: a[1] - u * D(i), u, v };
  };
  return r.map((_, i) => {
    const p = line((i + n - 1) % n), q = line(i), k = p.u * q.v - p.v * q.u;
    if (Math.abs(k) < 1e-3) return [q.x, q.z] as V2;
    const t = ((q.x - p.x) * q.v - (q.z - p.z) * q.u) / k;
    return [p.x + p.u * t, p.z + p.v * t] as V2;
  });
}

export interface Hole {
  u0: number;
  u1: number;
  y0: number;
  y1: number;
}

export interface Pane {
  /** Panes across and up. */
  nu: number;
  nv: number;
  col: RGB;
  /** Frame lines in the glass: half width in metres, dark or pale. */
  line?: number;
  dark?: boolean;
  use?: number;
}

/** A wall from a to b, seen from outside with a on the left: u along it, y up, d out of it. */
export class Face {
  readonly len: number;
  readonly t: V2;
  readonly n: V2;
  constructor(
    readonly k: Kit,
    readonly a: V2,
    readonly b: V2,
  ) {
    this.len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    this.t = [(b[0] - a[0]) / this.len, (b[1] - a[1]) / this.len];
    this.n = [-this.t[1], this.t[0]];
  }
  at(u: number, y: number, d = 0): V3 {
    return [this.a[0] + this.t[0] * u + this.n[0] * d, y, this.a[1] + this.t[1] * u + this.n[1] * d];
  }
  xz(u: number, d = 0): V2 {
    return [this.a[0] + this.t[0] * u + this.n[0] * d, this.a[1] + this.t[1] * u + this.n[1] * d];
  }
  /** The part u0..u1 of it, d further out. */
  part(u0: number, u1: number, d = 0) {
    return new Face(this.k, this.xz(u0, d), this.xz(u1, d));
  }
  rect(m: Mat, u0: number, u1: number, y0: number, y1: number, d: number, l: Look, s = 0) {
    if (u1 - u0 < 1e-3 || y1 - y0 < 1e-3) return;
    this.k.quad(m, this.at(u0, y0, d), this.at(u1, y0, d), this.at(u1, y1, d), this.at(u0, y1, d), l, [[s + u0, y0], [s + u1, y0], [s + u1, y1], [s + u0, y1]]);
  }
  /** Glass in nu x nv panes. */
  glass(u0: number, u1: number, y0: number, y1: number, d: number, p: Pane) {
    const w = (u1 - u0) / p.nu, h = (y1 - y0) / p.nv, s = p.dark === false ? 1 : -1;
    const lw = p.line ?? 0.03, use = p.use ?? 0;
    // (whole numbers a building has to itself, so no two walls share their lit rooms; a room's worth of
    // panes at a time, so that rooms end where the wall does: mats.ts hkRoomAt)
    const N = Math.max(1, Math.floor((use < 0.5 ? 6.4 : use < 1.5 ? 3.6 : 5.5) / w + 0.5)), M = h > 2.4 ? 1 : Math.max(1, Math.floor(3.7 / h + 0.5));
    const o = (Math.floor(Math.abs(this.a[0] * 7.3 + this.a[1] * 3.1 + u0 * 1.7)) % 997) * N, v = Math.round(y0 / Math.max(h * M, 2.4)) * M;
    this.k.quad('glass', this.at(u0, y0, d), this.at(u1, y0, d), this.at(u1, y1, d), this.at(u0, y1, d), { col: p.col, aux: [(s * lw) / w, lw / h, use] }, [[o, v], [o + p.nu, v], [o + p.nu, v + p.nv], [o, v + p.nv]]);
    // what holds the panes stands out of the glass (near by; far off its lines are painted on)
    const area = (u1 - u0) * (y1 - y0);
    if (lw < 0.012 || lw > 0.16 || use < -0.5 || area < 3) return;
    const L: Look = { col: s < 0 ? rgb(38, 40, 43) : rgb(184, 187, 189), aux: [0, 0, 0] }, out = Math.min(0.06, 0.02 + lw * 0.8);
    this.k.detail(() => {
      const bar = (a: number, b: number, c: number, e: number, t: number) => {
        const P = (u: number, y: number, z: number) => this.at(u, y, z);
        this.rect('metal', a, b, c, e, d + t, L);
        if (b - a < e - c) this.k.quad('metal', P(a, c, d), P(a, c, d + t), P(a, e, d + t), P(a, e, d), L), this.k.quad('metal', P(b, c, d + t), P(b, c, d), P(b, e, d), P(b, e, d + t), L);
        else this.k.quad('metal', P(a, e, d + t), P(b, e, d + t), P(b, e, d), P(a, e, d), L), this.k.quad('metal', P(a, c, d), P(b, c, d), P(b, c, d + t), P(a, c, d + t), L);
      };
      for (let i = 0; i <= p.nu; i++) bar(Math.max(u0, u0 + i * w - lw), Math.min(u1, u0 + i * w + lw), y0, y1, out);
      for (let i = 0; i <= p.nv; i++) bar(u0, u1, Math.max(y0, y0 + i * h - lw), Math.min(y1, y0 + i * h + lw), out * 0.7);
    });
  }
  /** Clear glass with the rooms behind it. */
  room(u0: number, u1: number, y0: number, y1: number, d: number, w = 6, h = y1 - y0, kind = 0, col: RGB = rgb(236, 228, 214)) {
    this.k.quad('room', this.at(u0, y0, d), this.at(u1, y0, d), this.at(u1, y1, d), this.at(u0, y1, d), { col, aux: [w, h, kind] }, [[u0, 0], [u1, 0], [u1, y1 - y0], [u0, y1 - y0]]);
  }
  /** A box standing out of the wall from d0 to d1: front, sides, top and underside. */
  box(m: Mat, u0: number, u1: number, y0: number, y1: number, d0: number, d1: number, l: Look, back = false) {
    this.rect(m, u0, u1, y0, y1, d1, l);
    const k = this.k, P = (u: number, y: number, d: number) => this.at(u, y, d);
    k.quad(m, P(u0, y0, d0), P(u0, y0, d1), P(u0, y1, d1), P(u0, y1, d0), l);
    k.quad(m, P(u1, y0, d1), P(u1, y0, d0), P(u1, y1, d0), P(u1, y1, d1), l);
    k.quad(m, P(u0, y1, d1), P(u1, y1, d1), P(u1, y1, d0), P(u0, y1, d0), l);
    k.quad(m, P(u0, y0, d0), P(u1, y0, d0), P(u1, y0, d1), P(u0, y0, d1), l);
    if (back) k.quad(m, P(u1, y0, d0), P(u0, y0, d0), P(u0, y1, d0), P(u1, y1, d0), l);
  }
  /** A wall with rectangular holes, at d. */
  wall(m: Mat, u0: number, u1: number, y0: number, y1: number, holes: Hole[], l: Look, d = 0) {
    const cut = (v: number[]) => [...new Set(v.map((x) => Math.round(x * 1000) / 1000))].sort((a, b) => a - b);
    const ys = cut([y0, y1, ...holes.flatMap((h) => [h.y0, h.y1])]).filter((y) => y > y0 - 6e-4 && y < y1 + 6e-4);
    for (let i = 0; i + 1 < ys.length; i++) {
      const m0 = (ys[i] + ys[i + 1]) / 2, row = holes.filter((h) => h.y0 < m0 && h.y1 > m0).sort((a, b) => a.u0 - b.u0);
      let u = u0;
      for (const h of row) {
        this.rect(m, u, Math.min(h.u0, u1), ys[i], ys[i + 1], d, l);
        u = Math.max(u, h.u1);
      }
      this.rect(m, u, u1, ys[i], ys[i + 1], d, l);
    }
  }
  /** The four reveals of a hole, r deep behind d. */
  reveal(m: Mat, h: Hole, r: number, l: Look, d = 0) {
    const k = this.k, P = (u: number, y: number, e: number) => this.at(u, y, e);
    k.quad(m, P(h.u0, h.y0, d), P(h.u0, h.y0, d - r), P(h.u0, h.y1, d - r), P(h.u0, h.y1, d), l);
    k.quad(m, P(h.u1, h.y0, d - r), P(h.u1, h.y0, d), P(h.u1, h.y1, d), P(h.u1, h.y1, d - r), l);
    k.quad(m, P(h.u0, h.y0, d), P(h.u1, h.y0, d), P(h.u1, h.y0, d - r), P(h.u0, h.y0, d - r), l);
    k.quad(m, P(h.u0, h.y1, d - r), P(h.u1, h.y1, d - r), P(h.u1, h.y1, d), P(h.u0, h.y1, d), l);
  }
  /** A frame round a hole's glass, w wide, standing t out from depth d. */
  frame(h: Hole, d: number, w: number, t: number, l: Look, bars: { u?: number[]; y?: number[] } = {}, m: Mat = 'metal') {
    const b = (u0: number, u1: number, y0: number, y1: number) => this.box(m, u0, u1, y0, y1, d, d + t, l);
    b(h.u0, h.u0 + w, h.y0, h.y1);
    b(h.u1 - w, h.u1, h.y0, h.y1);
    b(h.u0 + w, h.u1 - w, h.y0, h.y0 + w);
    b(h.u0 + w, h.u1 - w, h.y1 - w, h.y1);
    for (const u of bars.u ?? []) b(u - w / 2, u + w / 2, h.y0 + w, h.y1 - w);
    for (const y of bars.y ?? []) b(h.u0 + w, h.u1 - w, y - w / 2, y + w / 2);
  }
  /** A cut-out sign from the page (id), h metres tall, its middle at u, y. */
  sign(id: string, u: number, y: number, h: number, d = 0.12, col: RGB = [1, 1, 1], glow = 1) {
    const c = CUT[id];
    if (c) {
      // (the drawn lettering had a margin all round: 0.72 em of capitals, 0.86 em of 한글 in 1.52)
      const k = c.id in NAMES_KO ? 0.86 : 0.72;
      return this.letters(c.id, u, y - (h * k) / 3.04, (h * k) / 1.52, { col: [c.col[0] * col[0], c.col[1] * col[1], c.col[2] * col[2]], side: c.side, d: Math.max(0.03, d - 0.02), t: c.t ?? Math.min(0.14, 0.05 + h * 0.05), day: 0.1 * glow, night: 1.2 * glow, track: c.track }).w;
    }
    const s = this.k.page.at(id), w = h * s.w;
    if (BOXED.has(id)) {
      // a lit box: its case stands off the wall on arms
      const e = Math.max(d, 0.24), dk = { col: rgb(58, 58, 62), aux: [0, 0, 0] as V3 };
      this.box('metal', u - w / 2 - 0.03, u + w / 2 + 0.03, y - h / 2 - 0.03, y + h / 2 + 0.03, e - 0.16, e, dk, true);
      for (const x of [u - w * 0.36, u + w * 0.36]) this.box('metal', x - 0.03, x + 0.03, y - 0.05, y + 0.05, 0, e - 0.15, dk, true);
      d = e + 0.012;
    }
    this.k.quad('sign', this.at(u - w / 2, y - h / 2, d), this.at(u + w / 2, y - h / 2, d), this.at(u + w / 2, y + h / 2, d), this.at(u - w / 2, y + h / 2, d), { col, aux: [glow, 0, 0] }, [[s.u0, s.v0], [s.u1, s.v0], [s.u1, s.v1], [s.u0, s.v1]]);
    return w;
  }
  /** A picture from the page on a flat piece of an indoor wall. */
  pic(id: string, u0: number, u1: number, y0: number, y1: number, d: number, glow = 0, deep = -d, m: Mat = 'pic') {
    const s = this.k.page.at(id);
    this.k.quad(m, this.at(u0, y0, d), this.at(u1, y0, d), this.at(u1, y1, d), this.at(u0, y1, d), { col: [1, 1, 1], aux: [glow, deep, 1] }, [[s.u0, s.v0], [s.u1, s.v0], [s.u1, s.v1], [s.u0, s.v1]]);
  }
  /** A flat piece of any outline (u, y each corner) with thickness, from d0 out to d1. */
  plate(m: Mat, pts: V2[], d0: number, d1: number, l: Look, side: Look = l, ms: Mat = 'metal') {
    let a = 0;
    for (let i = 0; i < pts.length; i++) a += pts[i][0] * pts[(i + 1) % pts.length][1] - pts[(i + 1) % pts.length][0] * pts[i][1];
    const r = a > 0 ? pts : [...pts].reverse(), k = this.k;
    for (const [i, j, q] of THREE.ShapeUtils.triangulateShape(r.map(([x, y]) => new THREE.Vector2(x, y)), [])) k.tri(m, this.at(...r[i], d1), this.at(...r[j], d1), this.at(...r[q], d1), l);
    if (d1 - d0 > 1e-3)
      r.forEach((p, i) => {
        const q = r[(i + 1) % r.length];
        k.quad(ms, this.at(...p, d1), this.at(...p, d0), this.at(...q, d0), this.at(...q, d1), side);
      });
  }
  /** A bar bent along points of the wall (u, y, d each): neon, cables, rails. */
  wire(m: Mat, pts: V3[], w: number, l: Look, closed = false) {
    for (let i = 0; i + (closed ? 0 : 1) < pts.length; i++) this.k.bar(m, this.at(...pts[i]), this.at(...pts[(i + 1) % pts.length]), w, w, l, [this.n[0], 0, this.n[1]]);
  }
  /** Clear glass before a room that is really there. */
  pane(u0: number, u1: number, y0: number, y1: number, d: number, dark = 0.12, mirror = 1) {
    this.rect('pane', u0, u1, y0, y1, d, { col: [1, 1, 1], aux: [dark, mirror, 0] });
  }
  /** Light on the wall that is strongest at y0 and gone at y1 (or the other way up). */
  wash(u0: number, u1: number, y0: number, y1: number, d: number, col: RGB) {
    const k = this.k, b = k.buf('wash'), A = this.at(u0, y0, d), B = this.at(u1, y0, d), C = this.at(u1, y1, d), D = this.at(u0, y1, d), n: V3 = [this.n[0], 0, this.n[1]];
    const v = (p: V3, c: RGB) => b.vert([p[0] - k.cx, p[1], p[2] - k.cz], n, [0, 0], c, [0, 0, 0]);
    // (falls off as a curve: three strips)
    const mix = (p: V3, q: V3, t: number): V3 => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
    const T = [0, 0.18, 0.45, 1], S = [1, 0.5, 0.17, 0], up = y1 > y0;
    // (and to both sides, so that no pool of light ends in a straight edge)
    const s = Math.min(0.38, 0.7 / Math.max(0.1, u1 - u0)), X = [0, s, 1 - s, 1], W = [0, 1, 1, 0];
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 3; j++) {
        const P = (x: number, t: number) => mix(mix(A, D, T[t]), mix(B, C, T[t]), X[x]), c = (x: number, t: number) => shade(col, S[t] * W[x]);
        const a = P(j, i), e = P(j + 1, i), f = P(j + 1, i + 1), g = P(j, i + 1), ca = c(j, i), ce = c(j + 1, i), cf = c(j + 1, i + 1), cg = c(j, i + 1);
        if (up) v(a, ca), v(e, ce), v(f, cf), v(a, ca), v(f, cf), v(g, cg);
        else v(a, ca), v(f, cf), v(e, ce), v(a, ca), v(g, cg), v(f, cf);
      }
  }
  /** Solid letters: `h` the height of the tallest of them, `u`, `y` their middle (or left end) and foot. */
  letters(id: NameId | { t: string; f: string }, u: number, y: number, h: number, o: LetterLook) {
    const s = setText(id, o.track ?? 0), k = h / (s.hi - s.lo), sq = o.fit ? o.fit / (s.w * k) : (o.wide ?? 1), w = s.w * k * sq, down = o.down ?? 0;
    const left = o.align === 'left' ? u : o.align === 'right' ? u - w : u - w / 2;
    const d0 = o.d ?? 0.05, d1 = d0 + (o.t ?? 0.08), n: V3 = [this.n[0], 0, this.n[1]], K = this.k;
    const face: V3 = [o.day ?? 0.12, o.night ?? 1.1, 0], side: Look = { col: o.side ?? shade(o.col, 0.35), aux: [0, 0, 0] };
    let count = 0;
    for (const { ch, x } of s.at) {
      // (down: one under the other, each in the middle of the row)
      const gx = down ? u - ((cutWidth(s.font, ch) * k * sq) / 2) - minX(s.font, ch) * k * sq : left + x * k * sq;
      const gy = down ? y - count * down * h : y;
      count++;
      const P = (px: number, py: number, d: number): V3 => {
        const q = this.at(gx + px * k * sq + (o.lean ?? 0) * (py - s.lo) * k, gy + (py - s.lo) * k, d);
        return [q[0] - K.cx, q[1], q[2] - K.cz];
      };
      for (const c of cut(s.font, ch)) {
        const f = K.buf(o.m ?? 'face'), e = K.buf(o.ms ?? 'metal');
        for (let i = 0; i < c.tris.length; i++) {
          const j = c.tris[i] * 2, p = P(c.pts[j], c.pts[j + 1], d1);
          f.vert(p, n, [c.pts[j] * k, c.pts[j + 1] * k], o.col, face);
        }
        if (o.t === 0) continue;
        for (const r of c.rings) {
          const m = r.p.length / 2;
          const nrm = (i: number): V3 => {
            const a = i * 2, b = ((i + 1) % m) * 2, dx = r.p[b] - r.p[a], dy = r.p[b + 1] - r.p[a + 1], l = Math.hypot(dx, dy) || 1;
            return [(this.t[0] * dy) / l, -dx / l, (this.t[1] * dy) / l];
          };
          const mean = (a: V3, b: V3): V3 => unit([a[0] + b[0], a[1] + b[1], a[2] + b[2]]);
          for (let i = 0; i < m; i++) {
            const j = (i + 1) % m, N = nrm(i), na = r.smooth[i] ? mean(N, nrm((i + m - 1) % m)) : N, nb = r.smooth[j] ? mean(N, nrm(j)) : N;
            const A = P(r.p[i * 2], r.p[i * 2 + 1], d1), B = P(r.p[j * 2], r.p[j * 2 + 1], d1), C = P(r.p[j * 2], r.p[j * 2 + 1], d0), D = P(r.p[i * 2], r.p[i * 2 + 1], d0);
            const q = (p: V3, nn: V3) => e.vert(p, nn, [0, 0], side.col, side.aux!);
            q(A, na), q(C, nb), q(B, nb), q(A, na), q(D, na), q(C, nb);
          }
        }
      }
    }
    return { left, w };
  }
}

/** Signs of nothing but lettering are cut out of metal and stood off the wall, never drawn flat. */
const CUT: Record<string, { id: NameId; col: RGB; side?: RGB; t?: number; track?: number }> = {
  star: { id: 'star', col: rgb(250, 250, 248) },
  shoes: { id: 'shoes', col: rgb(47, 122, 76) },
  sport: { id: 'sport', col: rgb(252, 252, 250), side: rgb(24, 25, 28) },
  dental: { id: 'dental', col: rgb(250, 250, 248) },
  skin: { id: 'skin', col: rgb(250, 250, 248) },
  eye: { id: 'eye', col: rgb(250, 250, 248) },
  oriental: { id: 'oriental', col: rgb(250, 250, 248) },
  elec: { id: 'elec', col: rgb(250, 250, 248) },
  latte: { id: 'latte', col: rgb(179, 51, 48) },
  lz: { id: 'lz', col: rgb(107, 93, 82) },
  cure: { id: 'cure', col: rgb(207, 210, 212) },
  tien: { id: 'tien', col: rgb(250, 250, 248) },
  mwo: { id: 'mwo', col: rgb(250, 250, 248) },
  amanti: { id: 'amanti', col: rgb(250, 250, 248), track: 0.08 },
  ninebrick: { id: 'ninebrick', col: rgb(200, 165, 106), track: 0.06 },
  steak: { id: 'steak', col: rgb(250, 250, 248) },
  sound: { id: 'sound', col: rgb(217, 138, 58) },
  black: { id: 'black', col: rgb(250, 250, 248) },
};
const NAMES_KO: Record<string, 1> = Object.fromEntries(Object.entries(NAMES as Record<string, { t: string }>).filter(([, v]) => /[가-힣]/.test(v.t)).map(([k]) => [k, 1]));
const BOXED = new Set(['bank', 'mc', 'pc', 'song', 'hof', 'ad_drink', 'ad_phone', 'ad_tour']);

const minX = (font: string, ch: string) => Math.min(...cut(font, ch).flatMap((c) => c.pts.filter((_, i) => i % 2 === 0)));
const cutWidth = (font: string, ch: string) => Math.max(...cut(font, ch).flatMap((c) => c.pts.filter((_, i) => i % 2 === 0))) - minX(font, ch);

export interface LetterLook {
  col: RGB;
  side?: RGB;
  /** Where their backs are, out of the wall, and how thick they are. */
  d?: number;
  t?: number;
  /** What the faces give off by day and by night. */
  day?: number;
  night?: number;
  track?: number;
  align?: 'left' | 'mid' | 'right';
  /** Letters one under the other, this many heights apart. */
  down?: number;
  wide?: number;
  /** Drawn out or in to this width. */
  fit?: number;
  lean?: number;
  m?: Mat;
  ms?: Mat;
}
