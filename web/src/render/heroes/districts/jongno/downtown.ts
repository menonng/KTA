// What the office towers of 종각, 신문로, 을지로입구 and 서소문 share (docs/districts/jongno.md section 7): forecourts laid on
// the map's slope, trees in timber boxes, shop fronts one looks into, thin slats that cost little far off.
import { disc, I } from '../../indoors';
import { Face, rgb, rng, shade, type Kit, type Look, type Mat, type RGB, type V2, type V3 } from '../../kit';
import { fitOut, type Trade } from '../../trades';
import { front } from '../gwanghwamun/lib';
import { tree } from '../yeouido/blocks';
import { L, type Plan } from '../yeouido/parts';

export type Land = (x: number, z: number) => number;
/** What `f` adds is moved up by the land under each corner: put together as if on flat ground, it lies on the slope. */
export function drape(k: Kit, land: Land | number, f: () => void) {
  const was = new Map<unknown, number>();
  for (const s of [k.base, k.fine]) for (const b of s.values()) was.set(b, b.p.length);
  f();
  for (const s of [k.base, k.fine]) for (const b of s.values()) for (let i = was.get(b) ?? 0; i < b.p.length; i += 3) b.p[i + 1] += typeof land === 'number' ? land : land(b.p[i] + k.cx, b.p[i + 2] + k.cz);
}
/** Paving over u0..u1, v0..v1 of a plan in squares small enough to lie on a slope, darker bands every `band` metres along u. */
export function yard(p: Plan, u0: number, u1: number, v0: number, v1: number, land: Land, col: RGB, o: { slab?: number; y?: number; band?: number; bandCol?: RGB; w?: number; m?: Mat; step?: number } = {}) {
  const s = o.slab ?? 0.6, y = o.y ?? 0.04, q = o.step ?? 5, nu = Math.max(1, Math.ceil((u1 - u0) / q)), nv = Math.max(1, Math.ceil((v1 - v0) / q)), m = o.m ?? 'stone';
  const P = (u: number, v: number, e = 0): V3 => { const a = p.xz(u, v); return [a[0], land(a[0], a[1]) + y + e, a[1]]; };
  const lay = (a: number, b: number, c: number, d: number, l: Look, e = 0) => p.k.quad(m, P(a, d, e), P(b, d, e), P(b, c, e), P(a, c, e), l, [[a, d], [b, d], [b, c], [a, c]]);
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) lay(u0 + ((u1 - u0) * i) / nu, u0 + ((u1 - u0) * (i + 1)) / nu, v0 + ((v1 - v0) * j) / nv, v0 + ((v1 - v0) * (j + 1)) / nv, L(shade(col, 0.62 + 0.05 * ((i * 7 + j * 3) % 2)), s, s));
  if (o.band) p.k.detail(() => { for (let u = u0 + o.band! / 2; u < u1; u += o.band!) for (let j = 0; j < nv; j++) lay(u, u + (o.w ?? 0.6), v0 + ((v1 - v0) * j) / nv, v0 + ((v1 - v0) * (j + 1)) / nv, L(o.bandCol ? shade(o.bandCol, 0.7) : shade(col, 0.36), s, s), 0.008); });
}
/** A street tree in a low box of sleepers with a hedge in it, as they stand along 새문안로 and 종로. */
export function boxTree(k: Kit, x: number, z: number, h: number, seed: number, o: { w?: number; d?: number; yaw?: number; tree?: boolean } = {}) {
  const w = o.w ?? 1.7, d = o.d ?? 1.7, yaw = o.yaw ?? 0;
  for (let i = 0; i < 3; i++) k.box('metal', x, i * 0.14, z, w / 2 + (i % 2 ? 0.012 : 0), 0.132, d / 2 + (i % 2 ? 0.012 : 0), yaw, L(shade(rgb(150, 122, 84), 0.92 + 0.08 * i), 1.2, 0));
  k.detail(() => { const C = Math.cos(yaw), S = Math.sin(yaw); for (let a = -w / 2 + 0.3; a < w / 2; a += 0.5) for (const b of d > 1 ? [-d / 4, d / 4] : [0]) k.shrub(x + C * a + S * b, 0.38, z - S * a + C * b, 0.36, seed * 7 + Math.round(a * 10 + b * 3)); });
  if (o.tree !== false) tree(k, x, z, h, seed);
}
/** Shops or halls behind real glass with the bars and doors before them. */
export function shopFront(f: Face, u0: number, u1: number, y0: number, y1: number, d: number, trades: readonly Trade[], seed: number, o: { doors?: number[]; col?: RGB; step?: number; transom?: number; tint?: RGB } = {}) {
  fitOut(f.k, f, u0, u1, y0, y1, d, trades, seed, o.tint);
  front(f, u0, u1, y0, y1, d, { doors: o.doors, col: o.col, step: o.step ?? 1.6, transom: o.transom });
}
/** Upright slats, n of them from u0 `gap` apart: front and both flanks. */
export function slats(f: Face, u0: number, n: number, gap: number, w: number, y0: number, y1: number, d0: number, d1: number, l: Look, m: Mat = 'metal') {
  for (let i = 0; i < n; i++) {
    const a = u0 + i * gap, b = a + w, P = (u: number, y: number, d: number) => f.at(u, y, d);
    f.rect(m, a, b, y0, y1, d1, l);
    f.k.quad(m, P(a, y0, d0), P(a, y0, d1), P(a, y1, d1), P(a, y1, d0), l), f.k.quad(m, P(b, y0, d1), P(b, y0, d0), P(b, y1, d0), P(b, y1, d1), l);
  }
}
/** Level strips, one each storey: front, top and underside. */
export function rows(f: Face, u0: number, u1: number, Y: readonly number[], h: number, d0: number, d1: number, l: Look, m: Mat = 'metal') {
  const P = (u: number, y: number, d: number) => f.at(u, y, d);
  for (const y of Y) f.rect(m, u0, u1, y, y + h, d1, l), f.k.quad(m, P(u0, y + h, d1), P(u1, y + h, d1), P(u1, y + h, d0), P(u0, y + h, d0), l), f.k.quad(m, P(u0, y, d0), P(u1, y, d0), P(u1, y, d1), P(u0, y, d1), l);
}
export const seq = (a: number, n: number, s: number) => Array.from({ length: n }, (_, i) => a + i * s);
/** Round lamps in a soffit, `n` along and `m` deep. */
export function downlights(f: Face, u0: number, u1: number, d0: number, d1: number, y: number, n: number, m: number, r = 0.09) {
  f.k.detail(() => { for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) disc(f.k, f.at(u0 + ((i + 0.5) * (u1 - u0)) / n, y - 0.012, d0 + ((j + 0.5) * (d1 - d0)) / m), r, I(rgb(255, 238, 208), 0.3, 3), 8); });
}
/** A lawn or a planted slope draped on the land: rough green ground, tufts of shrub over it. */
export function green(p: Plan, u0: number, u1: number, v0: number, v1: number, land: Land, seed: number, o: { shrubs?: number; r?: number; y?: number; col?: RGB } = {}) {
  yard(p, u0, u1, v0, v1, land, o.col ?? rgb(72, 84, 48), { m: 'conc', slab: 0, y: o.y ?? 0.1 });
  const R = rng(seed);
  p.k.detail(() => { for (let i = 0; i < (o.shrubs ?? 0); i++) { const q = p.xz(u0 + 0.4 + R() * (u1 - u0 - 0.8), v0 + 0.4 + R() * (v1 - v0 - 0.8)); p.k.shrub(q[0], land(q[0], q[1]) + (o.y ?? 0.1) - 0.05, q[1], (o.r ?? 0.5) * (0.8 + 0.5 * R()), seed + i); } });
}
/** The name of a house on a low stone, both faces smooth. */
export function nameStone(k: Kit, a: V2, b: V2, h: number, t: number, col: RGB, write: (f: Face) => void) {
  const f = new Face(k, a, b);
  f.box('stone', 0, f.len, -0.4, h, -t, 0, L(col, 2, 0), true), write(f);
}
