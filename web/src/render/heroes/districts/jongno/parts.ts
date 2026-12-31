// What several buildings of this district share: steps, curtain walls in one go, rooms seen from two
// sides, and the tiled roofs of the old gates and halls (docs/districts/jongno.md).
import * as THREE from 'three';
import { I } from '../../indoors';
import { inset, outward, rgb, shade, type Face, type Hole, type Kit, type Look, type Mat, type RGB, type V2, type V3 } from '../../kit';

export const L = (col: RGB, x = 0, y = 0, z = 0): Look => ({ col, aux: [x, y, z] });
export const G = (col: RGB, day = 0.25, night = 1): Look => ({ col, aux: [day, night, 0] });

/** An upright piece square to the wall at u, from depth d0 to d1; `right`: it looks along the wall's way. */
export function cheek(f: Face, m: Mat, u: number, y0: number, y1: number, d0: number, d1: number, right: boolean, l: Look) {
  const a = Math.max(d0, d1), b = Math.min(d0, d1);
  const [p, q] = right ? [a, b] : [b, a];
  f.k.quad(m, f.at(u, y0, p), f.at(u, y0, q), f.at(u, y1, q), f.at(u, y1, p), l);
}
/** A level piece from u0 to u1 between depths d0 and d1, looking up or down. */
export function shelf(f: Face, m: Mat, u0: number, u1: number, y: number, d0: number, d1: number, l: Look, down = false) {
  const a = Math.max(d0, d1), b = Math.min(d0, d1);
  const P = [f.at(u0, y, a), f.at(u1, y, a), f.at(u1, y, b), f.at(u0, y, b)] as [V3, V3, V3, V3];
  if (down) P.reverse();
  f.k.quad(m, ...P, l);
}
/** Steps going up into the wall: the lowest one stands out to d1, the top one ends at d0. */
export function steps(f: Face, u0: number, u1: number, d0: number, d1: number, y0: number, y1: number, l: Look, m: Mat = 'stone') {
  const n = Math.max(1, Math.round((y1 - y0) / 0.165)), h = (y1 - y0) / n, t = (d1 - d0) / n;
  for (let i = 0; i < n; i++) f.box(m, u0, u1, y0, y0 + (i + 1) * h, d0, d1 - i * t, l);
}
/** A rail of upright bars between a rail above and one below. */
export function railing(f: Face, u0: number, u1: number, y: number, h: number, d: number, l: Look, gap = 0.12, t = 0.02) {
  f.box('metal', u0, u1, y + h - 0.05, y + h, d - 0.03, d + 0.03, l, true);
  f.box('metal', u0, u1, y + 0.06, y + 0.1, d - 0.02, d + 0.02, l);
  const n = Math.max(1, Math.round((u1 - u0) / gap));
  for (let i = 0; i <= n; i++) {
    const u = u0 + ((u1 - u0) * i) / n;
    f.k.bar('metal', f.at(u, y + 0.08, d), f.at(u, y + h - 0.04, d), t, t, l, [f.n[0], 0, f.n[1]]);
  }
}
/** The glass of one storey after another between u0 and u1. */
export function storeys(f: Face, u0: number, u1: number, ys: number[], d: number, nu: number, col: RGB, o: { line?: number; use?: number; nv?: number } = {}) {
  for (let i = 0; i + 1 < ys.length; i += 2) f.glass(u0, u1, ys[i], ys[i + 1], d, { nu, nv: o.nv ?? 1, col, line: o.line ?? 0.02, use: o.use ?? 0 });
}
/** The floor and the ceiling of a lit storey as one sees them through the glass on every side. */
export function hall(k: Kit, ring: V2[], y0: number, y1: number, floor: RGB, ceil: RGB, glow = 0) {
  const i = inset(ring, 2.2), r = outward(ring);
  for (const [y, c, down, g] of [[y0, floor, false, 0], [y1, ceil, true, glow]] as const) {
    k.cap('inn', r, y, I(c, 1.2, g), down, [i]);
    k.cap('inn', i, y, I(c, 4, g), down);
  }
}

// ---------------------------------------------------------------- old roofs

export interface Tiled {
  /** Half length and half depth of the eaves, their height at the middle of each side. */
  hx: number;
  hz: number;
  eave: number;
  ridge: number;
  /** Half length of the ridge; how much the corners rise and stand out. */
  rx: number;
  lift: number;
  out?: number;
  /** Gable: its foot is this share of the way up (0 none: all hipped). */
  gable?: number;
  tile?: RGB;
  paint?: RGB;
}

/**
 * A tiled roof with bent slopes and corners that rise (팔작·우진각지붕) round (x, z), its length along `yaw`: the slopes, the rows of
 * round tiles, the ridges, the painted rafters under the eaves.
 */
export function tiled(k: Kit, x: number, z: number, yaw: number, o: Tiled) {
  const c = Math.cos(yaw), s = Math.sin(yaw), W = (a: number, y: number, b: number): V3 => [x + a * c + b * s, y, z - a * s + b * c];
  const tile = o.tile ?? rgb(78, 82, 84), T = L(tile), RT = L(shade(tile, 1.25)), P = L(o.paint ?? rgb(62, 104, 92)), out = o.out ?? 0.5, H = o.ridge - o.eave, g = o.gable ?? 0;
  // height at a share t of the way from eave to ridge: bent, steeper near the top
  const up = (t: number) => o.eave + H * (0.62 * t + 0.38 * t * t);
  // how far a point e (-1..1) of the eave is raised and pushed out towards the corners
  const bend = (e: number) => Math.abs(e) ** 3;
  const N = 14, M = 7;
  /** A point of the long slope: e along it, t up it; `e` is taken on the eave's own length. */
  const long = (side: number, e: number, t: number): V3 => {
    const w = g > 0 ? (t < g ? o.hx + (o.rx - o.hx) * (t / g) : o.rx) : o.hx + (o.rx - o.hx) * t, q = bend(e) * (1 - t) ** 2;
    return W(e * (w + out * q), up(t) + o.lift * q, side * (o.hz * (1 - t) + out * q));
  };
  const short = (side: number, e: number, t: number): V3 => {
    // (t up to the gable's foot, or the ridge's end)
    const m = g > 0 ? g : 1, v = t * m, q = bend(e) * (1 - v) ** 2, w = o.hx + (o.rx - o.hx) * t;
    return W(side * (w + out * q), up(v) + o.lift * q, e * (o.hz * (1 - v) + out * q));
  };
  const slope = (f: (e: number, t: number) => V3, flip: boolean, rows: number) => {
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) {
      const e0 = -1 + (2 * i) / N, e1 = -1 + (2 * (i + 1)) / N, t0 = j / M, t1 = (j + 1) / M;
      const q = [f(e0, t0), f(e1, t0), f(e1, t1), f(e0, t1)] as [V3, V3, V3, V3];
      if (flip) q.reverse();
      k.quad('stone', ...q, T);
      // the painted boards under the eaves, a little lower
      {
        const d = q.map((p) => [p[0], p[1] - 0.24, p[2]] as V3).reverse() as [V3, V3, V3, V3];
        k.quad('stone', ...d, L(shade(P.col, 0.55), 0.32, 0));
      }
    }
    // the thick edge
    for (let i = 0; i < N; i++) {
      const a = f(-1 + (2 * i) / N, 0), b = f(-1 + (2 * (i + 1)) / N, 0), lo = (p: V3): V3 => [p[0], p[1] - 0.24, p[2]];
      const q = [lo(a), lo(b), b, a] as [V3, V3, V3, V3];
      if (flip) q.reverse();
      k.quad('stone', ...q, L(shade(tile, 0.8)));
    }
    k.detail(() => {
      // rafters under the eaves, their ends lighter
      for (let i = 0; i <= rows * 0.7; i++) {
        const e = -0.985 + (1.97 * i) / Math.floor(rows * 0.7), a = f(e, 0.015), b = f(e * 0.97, 0.36), l = (p: V3, d: number): V3 => [p[0], p[1] - d, p[2]];
        k.bar('conc', l(a, 0.32), l(b, 0.32), 0.12, 0.14, L(rgb(112, 84, 62)));
      }
      for (let i = 0; i <= rows; i++) {
        const e = -1 + (2 * i) / rows;
        for (let j = 0; j < 4; j++) {
          const a = f(e, j / 4), b = f(e, (j + 1) / 4);
          k.bar('stone', [a[0], a[1] + 0.05, a[2]], [b[0], b[1] + 0.05, b[2]], 0.13, 0.12, L(shade(tile, 0.92 + 0.12 * ((i * 7) % 3))));
        }
        const p = f(e, 0);
        k.bar('stone', [p[0], p[1] - 0.12, p[2]], [p[0] + (x - p[0]) * 0.012, p[1] - 0.1, p[2] + (z - p[2]) * 0.012], 0.14, 0.14, RT);
      }
    });
  };
  const rows = Math.round((o.hx * 2) / 0.34), srows = Math.round((o.hz * 2) / 0.34);
  slope((e, t) => long(1, e, t), false, rows);
  slope((e, t) => long(-1, e, t), true, rows);
  slope((e, t) => short(1, e, t), true, srows);
  slope((e, t) => short(-1, e, t), false, srows);
  // ridges: the main one, those down the gable, those out to the corners
  const RID = L(rgb(150, 150, 146)), DK = L(shade(tile, 0.8));
  const ridge = (a: V3, b: V3, w: number, h: number) => {
    k.bar('stone', [a[0], a[1] + h / 2, a[2]], [b[0], b[1] + h / 2, b[2]], w, h, DK);
    k.bar('stone', [a[0], a[1] + h * 0.55, a[2]], [b[0], b[1] + h * 0.55, b[2]], w + 0.02, h * 0.3, RID);
  };
  const rh = Math.max(0.3, H * 0.13);
  for (let i = 0; i < 8; i++) {
    const e = (v: number): V3 => W(o.rx * v, o.ridge + rh * 0.9 * v * v, 0);
    ridge(e(-1 + i / 4), e(-1 + (i + 1) / 4), 0.34, rh * 1.5);
    const v = -1 + (i + 0.5) / 4, h = rh * 0.9 * v * v + 0.25;
    k.box('stone', ...W(o.rx * v, o.ridge + h / 2 - 0.25, 0), o.rx / 8, h / 2, 0.15, yaw, DK);
  }
  for (const a of [-1, 1]) {
    k.box('stone', ...W(a * o.rx, o.ridge + rh * 0.9, 0), 0.24, rh * 2.4, 0.2, yaw, DK);
    for (const b of [-1, 1]) {
      const pts: V3[] = [];
      for (let j = 0; j <= 6; j++) pts.push(g > 0 ? long(b, a, (j / 6) * g) : long(b, a, j / 6));
      for (let j = 0; j < 6; j++) ridge(pts[j], pts[j + 1], 0.26, 0.3);
      if (g > 0) {
        ridge(long(b, a, g), W(a * o.rx, o.ridge, 0), 0.26, 0.3);
        // the gable's boards
        const p = [long(b, a, g), W(a * o.rx, o.ridge, 0), W(a * o.rx, up(g), 0)] as [V3, V3, V3];
        if (a * b > 0) p.reverse();
        k.tri('stone', p[0], p[1], p[2], L(rgb(120, 62, 50), 0.3, 0));
      }
    }
  }
}
/** The same for a ring of n sides (팔각정): slopes to one point. */
export function tent(k: Kit, x: number, z: number, n: number, turn: number, r: number, eave: number, top: number, lift: number, tile: RGB, paint: RGB) {
  const H = top - eave, N = 6, M = 7;
  for (let s = 0; s < n; s++) {
    const a0 = turn + (s / n) * Math.PI * 2, a1 = turn + ((s + 1) / n) * Math.PI * 2;
    const f = (e: number, t: number): V3 => {
      const q = Math.abs(e * 2 - 1) ** 3 * (1 - t) ** 2, R = r * (1 - t) + 0.35 * q;
      const px = Math.cos(a0) * (1 - e) + Math.cos(a1) * e, pz = Math.sin(a0) * (1 - e) + Math.sin(a1) * e;
      return [x + px * R, eave + H * (0.6 * t + 0.4 * t * t) + lift * q, z + pz * R];
    };
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) {
      const q = [f((i + 1) / N, j / M), f(i / N, j / M), f(i / N, (j + 1) / M), f((i + 1) / N, (j + 1) / M)] as [V3, V3, V3, V3];
      k.quad('stone', ...q, L(tile));
      k.quad('stone', ...(q.map((p) => [p[0], p[1] - 0.2, p[2]] as V3).reverse() as [V3, V3, V3, V3]), L(shade(paint, 0.75), 0.3, 0));
      if (!j) k.quad('stone', [q[0][0], q[0][1] - 0.2, q[0][2]], [q[1][0], q[1][1] - 0.2, q[1][2]], q[1], q[0], L(shade(tile, 0.8)));
    }
    for (let j = 0; j < 6; j++) {
      const p = f(0, j / 6), q = f(0, (j + 1) / 6);
      k.bar('stone', [p[0], p[1] + 0.13, p[2]], [q[0], q[1] + 0.13, q[2]], 0.24, 0.26, L(shade(tile, 0.8)));
      k.bar('stone', [p[0], p[1] + 0.15, p[2]], [q[0], q[1] + 0.15, q[2]], 0.26, 0.08, L(rgb(150, 150, 146)));
    }
    k.detail(() => {
      const m = Math.round((2 * r * Math.sin(Math.PI / n)) / 0.32);
      for (let i = 1; i < m; i++) {
        // (a row ends where it meets the ridge)
        const e = i / m, end = 1 - Math.abs(e * 2 - 1);
        let p = f(e, 0);
        for (let j = 1; j <= 3; j++) {
          const t = (end * j) / 3, R = 1 - t, w = R > 0.02 ? 0.5 + (e - 0.5) / R : 0.5, q = f(Math.min(1, Math.max(0, w)), t);
          k.bar('stone', [p[0], p[1] + 0.05, p[2]], [q[0], q[1] + 0.05, q[2]], 0.13, 0.11, L(shade(tile, 0.92 + 0.12 * ((i * 7) % 3))));
          p = q;
        }
      }
    });
  }
}

/** A gable roof (맞배지붕): two bent slopes, boards on the gables. */
export function gabled(k: Kit, x: number, z: number, yaw: number, hx: number, hz: number, eave: number, ridge: number, tile: RGB, paint: RGB, board: RGB = rgb(134, 54, 44)) {
  const c = Math.cos(yaw), s = Math.sin(yaw), W = (a: number, y: number, b: number): V3 => [x + a * c + b * s, y, z - a * s + b * c];
  const H = ridge - eave, up = (t: number) => eave + H * (0.68 * t + 0.32 * t * t), sag = (a: number) => 0.28 * (a / hx) ** 2;
  const p = (side: number, a: number, t: number, d = 0): V3 => W(a, up(t) + sag(a) + d, side * hz * (1 - t));
  for (const side of [1, -1]) {
    for (let i = 0; i < 8; i++) for (let j = 0; j < 5; j++) {
      const a0 = -hx + (i * hx) / 4, a1 = a0 + hx / 4, q = [p(side, a0, j / 5), p(side, a1, j / 5), p(side, a1, (j + 1) / 5), p(side, a0, (j + 1) / 5)] as [V3, V3, V3, V3], o = [p(side, a0, j / 5, -0.24), p(side, a1, j / 5, -0.24), p(side, a1, (j + 1) / 5, -0.24), p(side, a0, (j + 1) / 5, -0.24)].reverse() as [V3, V3, V3, V3];
      if (side < 0) q.reverse(), o.reverse();
      k.quad('stone', ...q, L(tile));
      k.quad('stone', ...o, L(shade(paint, 0.7), 0.32, 0));
      if (!j) {
        const e = [p(side, a0, 0, -0.24), p(side, a1, 0, -0.24), q[side > 0 ? 1 : 2], q[side > 0 ? 0 : 3]] as [V3, V3, V3, V3];
        if (side < 0) e.reverse();
        k.quad('stone', ...e, L(shade(tile, 0.8)));
      }
    }
    for (const a of [-hx, hx]) for (let j = 0; j < 5; j++) k.bar('conc', p(side, a, j / 5, -0.18), p(side, a, (j + 1) / 5, -0.18), 0.12, 0.42, L(board));
    k.detail(() => {
      const n = Math.round((hx * 2) / 0.34);
      for (let i = 0; i <= n; i++) {
        const a = -hx + (2 * hx * i) / n;
        for (let j = 0; j < 4; j++) k.bar('stone', p(side, a, j / 4, 0.05), p(side, a, (j + 1) / 4, 0.05), 0.13, 0.12, L(shade(tile, 0.92 + 0.12 * ((i * 7) % 3))));
        k.bar('stone', p(side, a, 0, -0.12), p(side, a, 0.012, -0.1), 0.15, 0.15, L(shade(tile, 1.25)));
      }
    });
  }
  for (let i = 0; i < 8; i++) {
    const a = -hx + (i * hx) / 4, b = a + hx / 4;
    k.bar('stone', W(a, ridge + sag(a) + 0.2, 0), W(b, ridge + sag(b) + 0.2, 0), 0.32, 0.46, L(shade(tile, 0.8)));
    k.bar('stone', W(a, ridge + sag(a) + 0.22, 0), W(b, ridge + sag(b) + 0.22, 0), 0.34, 0.14, L(rgb(150, 150, 146)));
  }
}
/** The corners of a turned rectangle, and that of its walls which looks most the way (nx, nz). */
export function turned(x: number, z: number, hx: number, hz: number, yaw: number): V2[] {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [x + a * hx * c + b * hz * s, z - a * hx * s + b * hz * c] as V2);
}
export const facing = (fs: Face[], nx: number, nz: number) => [...fs].sort((a, b) => b.n[0] * nx + b.n[1] * nz - a.n[0] * nx - a.n[1] * nz)[0];

/** A hole with a round or flattened head: straight up to `spring`, `rise` more in its middle. */
export interface Arch extends Hole {
  spring: number;
}
const rim = (a: Arch, n = 12): V2[] => {
  const c = (a.u0 + a.u1) / 2, r = (a.u1 - a.u0) / 2, q = a.y1 - a.spring;
  return [[a.u0, a.y0], [a.u1, a.y0], ...Array.from({ length: n + 1 }, (_, i) => [c + Math.cos((Math.PI * i) / n) * r, a.spring + Math.sin((Math.PI * i) / n) * q] as V2)];
};
/** A strip of wall cut for arches, their reveals with it. */
export function archWall(k: Kit, f: Face, m: 'stone' | 'brick' | 'conc', u0: number, u1: number, y0: number, y1: number, arches: Arch[], l: Look, deep: number, inner: Look = l, d = 0) {
  const s = new THREE.Shape([[u0, y0], [u1, y0], [u1, y1], [u0, y1]].map(([x, y]) => new THREE.Vector2(x, y)));
  for (const a of arches) s.holes.push(new THREE.Path(rim(a).map(([x, y]) => new THREE.Vector2(x, y)).reverse()));
  const { shape, holes } = s.extractPoints(1), all = [...shape, ...holes.flat()];
  for (const t of THREE.ShapeUtils.triangulateShape(shape, holes)) {
    const p = t.map((i) => all[i]), up = (p[1].x - p[0].x) * (p[2].y - p[0].y) - (p[1].y - p[0].y) * (p[2].x - p[0].x) > 0, q = up ? p : [p[0], p[2], p[1]];
    k.tri(m, f.at(q[0].x, q[0].y, d), f.at(q[1].x, q[1].y, d), f.at(q[2].x, q[2].y, d), l, q.map((v) => [v.x, v.y]) as [V2, V2, V2]);
  }
  for (const a of arches) {
    const r = rim(a);
    r.forEach((p, i) => {
      const q = r[(i + 1) % r.length];
      k.quad(m, f.at(...p, d), f.at(...q, d), f.at(...q, d - deep), f.at(...p, d - deep), inner);
    });
  }
}
/** The head of an arch filled in: glass above its spring. */
export function archHead(k: Kit, f: Face, a: Arch, d: number, col: RGB, use = 0) {
  const r = rim(a).slice(2), c: V2 = [(a.u0 + a.u1) / 2, a.spring], o = Math.floor(Math.abs(f.a[0] * 7 + a.u0 * 3)) % 900;
  for (let i = 0; i + 1 < r.length; i++) k.tri('glass', f.at(...c, d), f.at(...r[i], d), f.at(...r[i + 1], d), { col, aux: [-0.002, 0.002, use] }, [[o + 0.5, 3.4], [o + 0.6, 3.5], [o + 0.6, 3.6]]);
}
/** A raised band round an arch's head. */
export function archBand(f: Face, a: Arch, w: number, t: number, m: 'stone' | 'metal' | 'conc', l: Look, legs = 0) {
  const n = 12, c = (a.u0 + a.u1) / 2, r = (a.u1 - a.u0) / 2, q = a.y1 - a.spring, P = (i: number, e: number): V2 => [c + Math.cos((Math.PI * i) / n) * (r + e), a.spring + Math.sin((Math.PI * i) / n) * (q + e)];
  for (let i = 0; i < n; i++) f.plate(m, [P(i, 0), P(i, w), P(i + 1, w), P(i + 1, 0)], 0, t, l, l, m);
  if (legs) for (const [a0, a1] of [[a.u0 - w, a.u0], [a.u1, a.u1 + w]]) f.box(m, a0, a1, a.spring - legs, a.spring, 0, t, l);
}
