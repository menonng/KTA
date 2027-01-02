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
/** A rectangle of a plan with its corners rounded (r), as a ring. */
export function rounded(q: At, u0: number, u1: number, v0: number, v1: number, r: number, n = 4): V2[] {
  const o: V2[] = [];
  for (const [cu, cv, a0] of [[u1 - r, v0 + r, -1.5708], [u1 - r, v1 - r, 0], [u0 + r, v1 - r, 1.5708], [u0 + r, v0 + r, 3.1416]]) for (let i = 0; i <= n; i++) { const a = a0 + (i / n) * 1.5708; o.push(q(cu + Math.cos(a) * r, cv + Math.sin(a) * r)); }
  return o;
}
export interface Shaft { fl: number; w?: number; glass: RGB; rows?: number; band?: [number, number, RGB, Mat?]; fin?: [number, number, number, RGB]; use?: number; d?: number; min?: number; line?: number }
/** The walls of a tower from y0 to y1: glass in storeys, a band at every floor, fins up it. */
export function shaft(k: Kit, ring: V2[], y0: number, y1: number, o: Shaft) {
  for (const f of k.faces(ring)) {
    storeys(f, 0, f.len, y0, y1, o.fl, o.w ?? 1.5, o.glass, { rows: o.rows, use: o.use, d: o.d, line: o.line });
    if (o.band) bands(f, 0, f.len, y0, y1, o.fl, o.band[0], o.band[1], L(o.band[2], 1.6, 0), o.band[3] ?? 'metal', o.d ?? 0);
    if (o.fin && f.len > (o.min ?? 3)) fins(f, 0, f.len, y0, y1, o.fin[0], o.fin[1], o.fin[2], L(o.fin[3]), o.d ?? 0);
  }
}
/** The foot of a tower on one face: stone piers, clear glass between them, the hall in the middle under a canopy with the name, slabs and beds before it. */
export function foot(k: Kit, f: Face, y1: number, o: { plain?: boolean; name?: Name; stone: RGB; seed: number; bay?: number; hallW?: number; letter?: RGB; beds?: boolean; pave?: RGB; pines?: boolean; deep?: number }) {
  const e = f.len, bay = o.bay ?? 8, n = Math.max(1, Math.round(e / bay)), w = e / n, st = L(o.stone, 1.2, 0.6), hw = Math.min(o.hallW ?? 14, e - 2), c = e / 2;
  for (let i = 0; i <= n; i++) f.box('stone', Math.max(0, i * w - 0.6), Math.min(e, i * w + 0.6), 0, y1, -0.3, 0.3, st);
  f.rect('stone', 0, e, y1 - 0.9, y1, 0.2, st); f.rect('stone', 0, e, 0, 0.35, 0.05, L(shade(o.stone, 0.6), 1.2, 0));
  for (let i = 0; i < n; i++) { const a = i * w + 0.6, b = (i + 1) * w - 0.6; if (o.plain || b < c - hw / 2 || a > c + hw / 2) f.glass(a, b, 0.35, y1 - 0.9, -0.2, { nu: 3, nv: 2, col: rgb(40, 50, 56), use: 2 }); }
  if (o.plain) return;
  hall(f, c - hw / 2, c + hw / 2, 0.05, y1 - 1, { d: -0.2, deep: o.deep ?? 10, doors: [c - 2.2, c + 2.2], lifts: 4, gates: 3, desk: c + hw / 2 - 3, lights: 'lines', floor: rgb(166, 160, 150), wall: shade(o.stone, 0.95), ceil: rgb(192, 190, 184), col: rgb(80, 82, 86), seed: o.seed, people: 0 });
  canopy(f, c - hw / 2 + 1, c + hw / 2 - 1, Math.min(4.2, y1 - 1.4), 3, rgb(104, 106, 110));
  if (o.name) f.letters(o.name, c, y1 - 0.75, 0.55, { col: o.letter ?? rgb(58, 58, 62), d: 0.22, t: 0.08, day: 0.1, night: 1.6, fit: Math.min(hw, 9) });
  k.detail(() => { camera(f, c - hw / 2 - 0.4, 3.6, 0.32); f.wash(0.5, e - 0.5, y1, y1 + 8, 0.03, rgb(54, 52, 46)); f.pic('ss_board', c + hw / 2 + 0.9, c + hw / 2 + 1.7, 1, 2.2, 0.32, 0.2, 0, 'sign'); });
  if (o.beds === false) return;
  apron(k, f, 5.6, o.pave ?? rgb(146, 142, 134), 0.8);
  for (const [a, b] of [[1.5, c - hw / 2 - 1.5], [c + hw / 2 + 1.5, e - 1.5]]) if (b - a > 5) strip(k, f, a, b, 4, 5.4, o.seed * 3 + Math.round(a), { trees: o.pines ? 0 : Math.min(3, Math.floor((b - a) / 7)), th: 6.5, pines: o.pines ? [5.5, 6.2].slice(0, Math.max(1, Math.floor((b - a) / 9))) : undefined });
  bollards(k, f.xz(c - 3, 5.8), f.xz(c + 3, 5.8), 5);
}
/** A four-sided shaft from a to b that thins from ra to rb (half widths). */
export function taper(k: Kit, a: V3, b: V3, ra: number, rb: number, l: Look) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], n = Math.hypot(d[0], d[2]) || 1, s: V3 = [-d[2] / n, 0, d[0] / n], m = Math.hypot(d[0], d[1], d[2]), u: V3 = [(s[1] * d[2] - s[2] * d[1]) / m, (s[2] * d[0] - s[0] * d[2]) / m, (s[0] * d[1] - s[1] * d[0]) / m];
  const c = (p: V3, r: number, i: number): V3 => { const e = [[-1, -1], [1, -1], [1, 1], [-1, 1]][i % 4]; return [p[0] + (s[0] * e[0] + u[0] * e[1]) * r, p[1] + (s[1] * e[0] + u[1] * e[1]) * r, p[2] + (s[2] * e[0] + u[2] * e[1]) * r]; }, mid: V3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  for (let i = 0; i < 4; i++) { const p: [V3, V3, V3, V3] = [c(a, ra, i), c(a, ra, i + 1), c(b, rb, i + 1), c(b, rb, i)], o: V3 = [p[0][0] + p[1][0] - mid[0], p[0][1] + p[2][1] - mid[1], p[0][2] + p[1][2] - mid[2]]; slab(k, 'metal', p, l, [mid[0] + (o[0] - mid[0]) * 50, mid[1], mid[2] + (o[2] - mid[2]) * 50]); }
}
/** A rectangle of a plan with its four corners cut in by c. */
export const notch = (q: At, u0: number, u1: number, v0: number, v1: number, c: number): V2[] => ([[u0 + c, v0], [u1 - c, v0], [u1 - c, v0 + c], [u1, v0 + c], [u1, v1 - c], [u1 - c, v1 - c], [u1 - c, v1], [u0 + c, v1], [u0 + c, v1 - c], [u0, v1 - c], [u0, v0 + c], [u0 + c, v0 + c]] as V2[]).map(([u, v]) => q(u, v));
/** A tower's top: a parapet, the deck, coolers behind a screen, a landing ring. */
export function crown(k: Kit, ring: V2[], y: number, col: RGB, o: { m?: Mat; seed?: number; pad?: boolean; h?: number } = {}) {
  k.roof(o.m ?? 'metal', ring, y, 1.2, 0.45, L(col, 1.6, 0)); const c: V2 = [ring.reduce((s, p) => s + p[0], 0) / ring.length, ring.reduce((s, p) => s + p[1], 0) / ring.length], g = ring.map((p): V2 => [c[0] + (p[0] - c[0]) * 0.55, c[1] + (p[1] - c[1]) * 0.55]);
  k.block('metal', g, y - 1.2, y + (o.h ?? 3.4), L(shade(col, 0.82), 1.2, 0.5)); if (o.pad) pad(k, c, 4.6, y + (o.h ?? 3.4) + 0.5, 0.4);
  k.detail(() => topGear(k, ring.map((p): V2 => [c[0] + (p[0] - c[0]) * 0.86, c[1] + (p[1] - c[1]) * 0.86]), y - 1.2, o.seed ?? 5, { h: 2.6 }));
}
export const CREAM = rgb(196, 188, 170), GRAN = rgb(150, 146, 140), void_ = 0;
export { Face, rgb, rng, shade };
export type { Kit, Look, Mat, RGB, V2, V3 };
