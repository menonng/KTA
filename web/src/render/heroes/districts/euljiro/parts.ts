// 을지로·명동·시청: what several of its buildings have in common.
import * as THREE from 'three';
import { Face, rgb, type Hole, type Kit, type LetterLook, type Look, type Mat, type RGB, type V2, type V3 } from '../../kit';
import { fitOut, type Trade } from '../../trades';
import names from './names.json';

const NAMES = names as Record<string, { t: string; f: string }>;

export const L = (col: RGB, x = 0, y = 0, z = 0): Look => ({ col, aux: [x, y, z] });
export const G = (col: RGB, day = 0.14, night = 0.9): Look => ({ col, aux: [day, night, 0] });
export const DARK = rgb(36, 38, 41), STEEL = rgb(158, 161, 163), PALE = rgb(206, 207, 204);

/** A cut-out name of names.json on a wall. */
export const put = (f: Face, id: string, u: number, y: number, h: number, o: Partial<LetterLook> = {}) => f.letters(NAMES[`euljiro_${id}`], u, y, h, { col: rgb(244, 245, 244), day: 0.14, night: 1.1, ...o });

/** Mirror glass of any outline on a wall, its panes pw x ph metres counted from (u, y) = (0, y0). */
export function glassPlate(k: Kit, f: Face, pts: V2[], d: number | ((u: number, y: number) => number), pw: number, ph: number, col: RGB, o: { line?: number; dark?: boolean; use?: number; y0?: number } = {}) {
  const s = o.dark === false ? 1 : -1, lw = o.line ?? 0.03, D = typeof d === 'number' ? () => d : d;
  const e = Math.floor(Math.abs(f.a[0] * 7.3 + f.a[1] * 3.1)) % 997;
  let a = 0;
  pts.forEach((p, i) => (a += p[0] * pts[(i + 1) % pts.length][1] - pts[(i + 1) % pts.length][0] * p[1]));
  const r = a > 0 ? pts : [...pts].reverse();
  for (const t of THREE.ShapeUtils.triangulateShape(r.map(([x, y]) => new THREE.Vector2(x, y)), [])) {
    const q = t.map((i) => r[i]);
    k.tri('glass', f.at(...q[0], D(...q[0])), f.at(...q[1], D(...q[1])), f.at(...q[2], D(...q[2])), { col, aux: [(s * lw) / pw, lw / ph, o.use ?? 0] }, q.map(([u, y]) => [e + u / pw, (y - (o.y0 ?? 0)) / ph]) as [V2, V2, V2]);
  }
}

/** A flat many-sided piece of sheet standing in the world, both of its sides seen. */
export function sheet(k: Kit, m: Mat, p: V3[], l: Look) {
  for (let i = 1; i + 1 < p.length; i++) k.tri(m, p[0], p[i], p[i + 1], l), k.tri(m, p[0], p[i + 1], p[i], l);
}

/** A round column of brushed metal, or of stone. */
export const column = (k: Kit, p: V2, r: number, y0: number, y1: number, l: Look = L(rgb(172, 174, 172)), m: Mat = 'metal') => k.tube(m, p[0], p[1], r, y0, y1, l, 16);

/** Doors of glass in a dark frame: `n` leaves from u0 to u1. */
export function doors(k: Kit, f: Face, u0: number, u1: number, y0: number, y1: number, d: number, n: number) {
  k.detail(() => {
    const w = (u1 - u0) / n;
    f.box('metal', u0 - 0.08, u1 + 0.08, y1, y1 + 0.12, d, d + 0.1, L(STEEL));
    for (let i = 0; i <= n; i++) f.box('metal', u0 + i * w - 0.03, u0 + i * w + 0.03, y0, y1, d, d + 0.08, L(STEEL));
    for (let i = 0; i < n; i++) {
      const h = u0 + (i + (i % 2 ? 0.14 : 0.86)) * w;
      f.box('metal', h - 0.018, h + 0.018, y0 + 0.7, y0 + 1.6, d + 0.05, d + 0.1, L(rgb(196, 198, 196)));
    }
  });
}

/** A trough of low shrubs along a wall. */
export function hedge(k: Kit, f: Face, u0: number, u1: number, d0: number, d1: number, h: number, seed: number, l: Look = L(rgb(168, 164, 158), 1.2, 0), m: Mat = 'stone') {
  f.box(m, u0, u1, 0, h, d0, d1, l);
  k.detail(() => {
    const n = Math.max(1, Math.round((u1 - u0) / 0.75)), r = (d1 - d0) * 0.62;
    for (let i = 0; i < n; i++) {
      const p = f.xz(u0 + ((i + 0.5) * (u1 - u0)) / n, (d0 + d1) / 2);
      k.shrub(p[0], h, p[1], Math.max(0.42, r), seed + i);
    }
  });
}

/** A wall from y0 to y1 with sunk windows in panes about pw wide; their reveals and frames near by only. */
export function sunk(k: Kit, f: Face, m: 'stone' | 'conc' | 'metal' | 'brick', y0: number, y1: number, holes: Hole[], l: Look, o: { col: RGB; pw?: number; ph?: number; deep?: number; use?: number; frame?: RGB | null; u0?: number; u1?: number; line?: number; d?: number }) {
  const deep = o.deep ?? 0.18, d = o.d ?? 0;
  f.wall(m, o.u0 ?? 0, o.u1 ?? f.len, y0, y1, holes, l, d);
  for (const h of holes) {
    const nu = Math.max(1, Math.round((h.u1 - h.u0) / (o.pw ?? 1.3))), nv = Math.max(1, Math.round((h.y1 - h.y0) / (o.ph ?? 9)));
    f.glass(h.u0, h.u1, h.y0, h.y1, d - deep, { nu, nv, col: o.col, line: o.line ?? 0.04, use: o.use ?? 0 });
    k.detail(() => {
      f.reveal(m, h, deep, l, d);
      if (o.frame) f.frame(h, d - deep, 0.06, 0.06, L(o.frame));
    });
  }
}

/** The arc of a round wall: points from a0 to a1 (radians, x = cos, z = sin) about c, set so that Faces along them look out. */
export function arc(c: V2, r: number, a0: number, a1: number, n: number): V2[] {
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / n;
    return [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r] as V2;
  });
}
/** Faces along an open line of points, left to right as seen from outside. */
export const along = (k: Kit, p: V2[]): Face[] => p.slice(1).map((q, i) => new Face(k, p[i], q));

/** A plain oblong of the map, west, east, south and north edge: its walls S, E, N, W, each left to right from outside. */
export function oblong(k: Kit, w: number, e: number, s: number, n: number): [Face, Face, Face, Face] {
  const p: V2[] = [[w, s], [e, s], [e, n], [w, n]];
  return [new Face(k, p[0], p[1]), new Face(k, p[1], p[2]), new Face(k, p[2], p[3]), new Face(k, p[3], p[0])];
}
export const ringOf = (w: number, e: number, s: number, n: number): V2[] => [[w, s], [e, s], [e, n], [w, n]];

/** A glazed ground floor with rooms behind it: posts and a transom before the glass, doors in the middle of some bay. */
export function hall(k: Kit, f: Face, u0: number, u1: number, y0: number, y1: number, d: number, trades: Trade[], seed: number, tint: RGB, o: { bay?: number; bar?: number; col?: RGB; door?: number; fill?: number } = {}) {
  // real rooms for `fill` metres round the doors, the drawn ones (kit.ts `room`) either side of them
  const w0 = Math.min(o.fill ?? 21, u1 - u0), m = Math.max(u0 + w0 / 2, Math.min(u1 - w0 / 2, u0 + (o.door ?? (u1 - u0) / 2)));
  const h = Math.min(y1 - y0, 5);
  if (w0 > 1) fitOut(k, f, m - w0 / 2, m + w0 / 2, y0, y1, d, trades, seed, tint);
  for (const [a, b] of [[u0, w0 > 1 ? m - w0 / 2 : u1], [w0 > 1 ? m + w0 / 2 : u1, u1]]) if (b - a > 0.2) f.room(a, b, y0, y1, d, 7, h, 0, tint);
  const n = Math.max(1, Math.round((u1 - u0) / (o.bay ?? 2))), w = (u1 - u0) / n, l = L(o.col ?? rgb(58, 61, 64));
  k.detail(() => {
    for (let i = 0; i <= n; i++) f.box('metal', u0 + i * w - 0.035, u0 + i * w + 0.035, y0, y1, d, d + 0.12, l);
    f.box('metal', u0, u1, y0 + (o.bar ?? 2.6), y0 + (o.bar ?? 2.6) + 0.08, d, d + 0.14, l);
  });
  if (o.door !== undefined) doors(k, f, u0 + o.door, u0 + o.door + 3.6, y0, y0 + 2.4, d + 0.02, 4);
}

/** Letters of an advertisement or a tenant's name one after another in a row; back plates left out. */
export const rowOf = (f: Face, ids: string[], u: number, y: number, h: number, gap: number, o: Partial<LetterLook> = {}) => {
  for (const id of ids) u += put(f, id, u, y, h, { align: 'left', ...o }).w + gap;
  return u;
};
