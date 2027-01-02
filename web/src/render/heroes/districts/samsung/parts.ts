// 삼성역·테헤란로: what its towers share (docs/districts/samsung.md) — a plan's own frame, skins of glass in storeys,
// planes that lean, the beds and trees before them.
import { Face, rgb, rng, shade, type Kit, type Look, type Mat, type RGB, type V2, type V3 } from '../../kit';
import { bed, bench, bollards, camera, canopy, hall, paving, post, racks } from '../yeouido/street';
import { lattice4, pad } from '../yeouido/blocks';
import { coping, DARK, L, roofRow, slat, STEEL, topGear } from '../gongdeok/parts';
import { apron, strip, tree } from '../guro/parts';
import type names from './names.json';

export { apron, bed, bench, bollards, camera, canopy, coping, DARK, hall, L, lattice4, pad, paving, post, racks, roofRow, slat, STEEL, strip, topGear, tree };
export type Name = keyof typeof names;
export type At = (u: number, v: number) => V2;
/** A plan's own axes: o its corner, t along it; v runs to the left of t turned a quarter (south when t looks east). */
export const frame = (o: V2, t: V2): At => (a, b) => [o[0] + t[0] * a - t[1] * b, o[1] + t[1] * a + t[0] * b];
export const box4 = (q: At, a0: number, a1: number, b0: number, b1: number): V2[] => [q(a0, b0), q(a1, b0), q(a1, b1), q(a0, b1)];
/** The wall between two points that looks towards `to` (a point). */
export const wall = (k: Kit, a: V2, b: V2, to: V2) => { const f = new Face(k, a, b); return f.n[0] * (to[0] - a[0]) + f.n[1] * (to[1] - a[1]) > 0 ? f : new Face(k, b, a); };
/** A flat piece on four points in space, turned so that it looks towards `to`. */
export function slab(k: Kit, m: Mat, p: [V3, V3, V3, V3], l: Look, to: V3) {
  const e = [p[1][0] - p[0][0], p[1][1] - p[0][1], p[1][2] - p[0][2]], g = [p[3][0] - p[0][0], p[3][1] - p[0][1], p[3][2] - p[0][2]], n = [e[1] * g[2] - e[2] * g[1], e[2] * g[0] - e[0] * g[2], e[0] * g[1] - e[1] * g[0]];
  if (n[0] * (to[0] - p[0][0]) + n[1] * (to[1] - p[0][1]) + n[2] * (to[2] - p[0][2]) > 0) k.quad(m, p[0], p[1], p[2], p[3], l); else k.quad(m, p[3], p[2], p[1], p[0], l);
}
/** Glass in storeys `h` high with panes about `w` wide, `rows` lines a storey. */
export function storeys(f: Face, u0: number, u1: number, y0: number, y1: number, h: number, w: number, col: RGB, o: { d?: number; rows?: number; use?: number; line?: number; dark?: boolean } = {}) {
  if (u1 - u0 < 0.2 || y1 - y0 < 0.2) return;
  f.glass(u0, u1, y0, y1, o.d ?? 0, { nu: Math.max(1, Math.round((u1 - u0) / w)), nv: Math.max(1, Math.round(((y1 - y0) / h) * (o.rows ?? 2))), col, line: o.line ?? 0.03, use: o.use ?? 0, dark: o.dark });
}
/** Bands standing out of a wall at every storey (near by their undersides too). */
export function bands(f: Face, u0: number, u1: number, y0: number, y1: number, h: number, b: number, out: number, l: Look, m: Mat = 'metal', d = 0) {
  for (let y = y0; y < y1 - 0.1; y += h) { f.rect(m, u0, u1, y, y + b, d + out, l); f.k.detail(() => { const P = (u: number, v: number, e: number) => f.at(u, v, e); f.k.quad(m, P(u0, y + b, d + out), P(u1, y + b, d + out), P(u1, y + b, d), P(u0, y + b, d), l), f.k.quad(m, P(u0, y, d), P(u1, y, d), P(u1, y, d + out), P(u0, y, d + out), l); }); }
}
/** Fins up a wall, `step` apart. */
export function fins(f: Face, u0: number, u1: number, y0: number, y1: number, step: number, w: number, out: number, l: Look, d = 0) {
  const n = Math.max(1, Math.round((u1 - u0) / step));
  f.k.detail(() => { for (let i = 0; i <= n; i++) { const u = u0 + ((u1 - u0) * i) / n; f.box('metal', u - w / 2, u + w / 2, y0, y1, d, d + out, l); } });
}
/** A round bed of clipped shrubs with a pine or a tree in it. */
export function roundBed(k: Kit, c: V2, r: number, seed: number, o: { pine?: number; tree?: number; h?: number; col?: RGB } = {}) {
  const N = 14, ring = Array.from({ length: N }, (_, i): V2 => [c[0] + Math.cos((i / N) * 6.2832) * r, c[1] + Math.sin((i / N) * 6.2832) * r]), h = o.h ?? 0.4, R = rng(seed * 13 + 1);
  k.block('stone', ring, 0, h, L(o.col ?? rgb(138, 134, 126), 0.6, 0.4), false, L(rgb(70, 62, 50)));
  for (let i = 0; i < Math.round(r * r * 1.1); i++) { const a = R() * 6.2832, d = Math.sqrt(R()) * (r - 0.5); k.shrub(c[0] + Math.cos(a) * d, h - 0.05, c[1] + Math.sin(a) * d, 0.55 + 0.25 * R(), seed * 7 + i); }
  if (o.pine) k.pine(c[0], h, c[1], o.pine, seed);
  if (o.tree) tree(k, c[0], c[1], o.tree, seed, { y: h });
}
/** Lines of lamps set in a soffit at y under a face's overhang. */
export function downlights(f: Face, u0: number, u1: number, y: number, d0: number, d1: number, step = 2.4, col: RGB = rgb(255, 226, 180)) {
  f.k.detail(() => { for (let u = u0 + step / 2; u < u1; u += step) for (let d = d0 + step / 2; d < d1; d += step) f.k.quad('lamp', f.at(u + 0.12, y, d - 0.12), f.at(u - 0.12, y, d - 0.12), f.at(u - 0.12, y, d + 0.12), f.at(u + 0.12, y, d + 0.12), L(col, 1.6, 0, 0)); });
}
export const CREAM = rgb(196, 188, 170), GRAN = rgb(150, 146, 140), void_ = 0;
export { Face, rgb, rng, shade };
export type { Kit, Look, Mat, RGB, V2, V3 };
