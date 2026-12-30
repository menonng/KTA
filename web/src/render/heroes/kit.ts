// What the hand-built city buildings (render/heroes/*.ts) are put together from: vertex buffers for
// a handful of shared materials (stone, concrete, brick, panels, mirror glass, lit rooms, cut-out
// signs, lamps), and `Face`, a wall one works on in metres along it, up it and out of it.
//
// Every vertex carries its colour, so a building in five kinds of stone is still one draw of the
// stone, and three numbers more (`aux`) the material's shader reads:
//   opaque   joint spacing along and up the wall (m, 0 none), 1 = open mesh (the holes let through)
//   glass    half width of the painted frame lines in panes (along, up; below 0 dark ones), and who
//            is behind it after dark: 0 offices, 1 homes and hotel rooms, 2 shops, 3 always lit,
//            4 fritted glass, -1 never (rails, painted panes)
//   room     width of a room and height of a storey (m), kind of shop
// UVs are metres for the opaque ones and the rooms, panes for the glass.
import * as THREE from 'three';

export type V2 = [number, number];
export type V3 = [number, number, number];
export type RGB = [number, number, number];
export type SignRect = { u0: number; v0: number; u1: number; v1: number; w: number };
/** Where each sign stands on the page of signs (mats.ts), and its width over its height. */
export interface Signs {
  at(id: string): SignRect;
}
export type Mat = 'stone' | 'conc' | 'brick' | 'metal' | 'glass' | 'room' | 'sign' | 'lamp';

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
    const x = l.aux ?? [0, 0, 0], q = this.buf(m);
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
  /** A tree or shrub in a planter on a terrace: a rough ball of leaves. */
  shrub(x: number, y: number, z: number, r: number, seed: number) {
    const R = rng(seed), g = new THREE.IcosahedronGeometry(r, 1), p = g.getAttribute('position');
    const key = new Map<string, number>();
    const P = (i: number): V3 => {
      const k = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
      let s = key.get(k);
      if (s === undefined) key.set(k, (s = 0.72 + R() * 0.5));
      return [x + p.getX(i) * s, y + r * 0.8 + p.getY(i) * s * 0.85, z + p.getZ(i) * s];
    };
    for (let i = 0; i < p.count; i += 3) this.tri('conc', P(i), P(i + 1), P(i + 2), { col: shade(rgb(74, 92, 48), 0.7 + R() * 0.6) });
    g.dispose();
  }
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
    const lw = p.line ?? 0.03;
    // (whole numbers a building has to itself, so no two walls share their lit rooms)
    const o = Math.floor(Math.abs(this.a[0] * 7.3 + this.a[1] * 3.1 + u0 * 1.7)) % 997, v = Math.round(y0 / Math.max(h, 2.4));
    this.k.quad('glass', this.at(u0, y0, d), this.at(u1, y0, d), this.at(u1, y1, d), this.at(u0, y1, d), { col: p.col, aux: [(s * lw) / w, lw / h, p.use ?? 0] }, [[o, v], [o + p.nu, v], [o + p.nu, v + p.nv], [o, v + p.nv]]);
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
    const ys = cut([y0, y1, ...holes.flatMap((h) => [h.y0, h.y1])]).filter((y) => y >= y0 && y <= y1);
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
    const s = this.k.page.at(id), w = h * s.w;
    this.k.quad('sign', this.at(u - w / 2, y - h / 2, d), this.at(u + w / 2, y - h / 2, d), this.at(u + w / 2, y + h / 2, d), this.at(u - w / 2, y + h / 2, d), { col, aux: [glow, 0, 0] }, [[s.u0, s.v0], [s.u1, s.v0], [s.u1, s.v1], [s.u0, s.v1]]);
    return w;
  }
}

