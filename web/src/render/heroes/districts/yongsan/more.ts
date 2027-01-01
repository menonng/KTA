// What the later buildings of 용산 and 한남동 share: walls and glass of any outline, tilted planes, steps, moving stairs, banks of
// windows, name walls, hoardings; and the ground round them read into small tables.
import * as THREE from 'three';
import { guest } from '../../indoors';
import { Face, rgb, rng, shade, type Hole, type Kit, type Look, type Mat, type RGB, type V2, type V3 } from '../../kit';
import { liner, sheet, slab } from '../itaewon/parts';
import { camera, cable, notice, pipe, tree, unit } from '../itaewon/extras';
import { drape, terraceWall } from '../sookdae/parts';
import { glassRail } from '../yeouido/storeparts';
import { bench, bed, bollards, canopy, hall, post, turning } from '../yeouido/street';
import { door } from '../yeouido/parts';
import { fitOut, type Trade } from '../../trades';

export { bed, bench, bollards, cable, camera, canopy, door, drape, glassRail, hall, liner, notice, pipe, post, sheet, slab, terraceWall, tree, turning, unit };
export const C = (col: RGB, x = 0, y = 0, z = 0): Look => ({ col, aux: [x, y, z] });
export const INK = rgb(40, 42, 46), ZINC = rgb(150, 155, 158), LEAD = rgb(104, 110, 114), ROOF = rgb(118, 119, 114), WARM = rgb(255, 236, 204);
export type T2 = (x: number, z: number) => number;

/** The ground from a table of heights `s` metres apart (rows along z), over its height at `on`. */
export function ground(x0: number, z0: number, n: number, H: number[], on: V2, s = 20): T2 {
  const g: T2 = (x, z) => {
    const u = Math.max(0, Math.min(n - 1.001, (x - x0) / s)), v = Math.max(0, Math.min(H.length / n - 1.001, (z - z0) / s)), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, q = j * n + i;
    return (H[q] * (1 - a) + H[q + 1] * a) * (1 - b) + (H[q + n] * (1 - a) + H[q + n + 1] * a) * b;
  }, o = g(on[0], on[1]);
  return (x, z) => g(x, z) - o;
}
/** Glass of any outline on a wall (u, y each corner), in panes of w by h; its bars stand out of it near by. */
export function gpoly(k: Kit, f: Face, pts: V2[], d: number, w: number, h: number, col: RGB, o: { line?: number; use?: number; dark?: boolean; bar?: RGB; out?: number } = {}) {
  const line = o.line ?? 0.04, s = o.dark === false ? 1 : -1, r = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))).extractPoints(1).shape, base = Math.floor(Math.abs(f.a[0] * 7.3 + f.a[1] * 3.1)) % 997, y0 = Math.min(...pts.map((p) => p[1]));
  for (const t of THREE.ShapeUtils.triangulateShape(r, [])) {
    const p = t.map((i) => r[i]), up = (p[1].x - p[0].x) * (p[2].y - p[0].y) - (p[1].y - p[0].y) * (p[2].x - p[0].x) > 0, q = up ? p : [p[0], p[2], p[1]];
    k.tri('glass', f.at(q[0].x, q[0].y, d), f.at(q[1].x, q[1].y, d), f.at(q[2].x, q[2].y, d), { col, aux: [(s * line) / w, line / h, o.use ?? 0] }, q.map((c) => [base + c.x / w, (c.y - y0) / h]) as [V2, V2, V2]);
  }
  const L = C(o.bar ?? (s < 0 ? rgb(54, 60, 62) : rgb(176, 182, 184))), cut = (v: number, ax: 0 | 1) => { const x: number[] = []; pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length]; if (a[ax] > v !== b[ax] > v) x.push(a[1 - ax] + ((b[1 - ax] - a[1 - ax]) * (v - a[ax])) / (b[ax] - a[ax])); }); return x.sort((a, b) => a - b); };
  const U = pts.map((p) => p[0]), Y = pts.map((p) => p[1]), e = o.out ?? 0.07;
  k.detail(() => {
    for (let u = Math.ceil(Math.min(...U) / w) * w; u < Math.max(...U); u += w) { const c = cut(u, 0); for (let i = 0; i + 1 < c.length; i += 2) f.box('metal', u - line, u + line, c[i], c[i + 1], d, d + e, L); }
    for (let y = y0 + h; y < Math.max(...Y); y += h) { const c = cut(y, 1); for (let i = 0; i + 1 < c.length; i += 2) f.box('metal', c[i], c[i + 1], y - line, y + line, d, d + e * 0.7, L); }
  });
}
/** A plane triangle seen from below (or from above), jointed in metres of the plan. */
export function under(k: Kit, m: Mat, a: V3, b: V3, c: V3, l: Look, down = true) {
  const up = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]) > 0, [p, q, r] = up !== down ? [a, b, c] : [a, c, b];
  k.tri(m, p, q, r, l, [p, q, r].map((v) => [v[0], v[2]]) as [V2, V2, V2]);
}
/** Steps up into a wall's depth: the face stands at their foot; n of them climb from y0 to y1 while going back `run`. */
export function stepsIn(k: Kit, f: Face, u0: number, u1: number, y0: number, y1: number, d: number, run: number, n: number, l: Look, nose?: Look) {
  const h = (y1 - y0) / n, t = run / n, r: Look = { col: shade(l.col, 0.8), aux: l.aux };
  for (let i = 0; i < n; i++) {
    f.rect('stone', u0, u1, y0 + i * h, y0 + (i + 1) * h, d - i * t, r);
    k.quad('stone', f.at(u0, y0 + (i + 1) * h, d - i * t), f.at(u1, y0 + (i + 1) * h, d - i * t), f.at(u1, y0 + (i + 1) * h, d - (i + 1) * t), f.at(u0, y0 + (i + 1) * h, d - (i + 1) * t), l);
  }
  if (nose) k.detail(() => { for (let i = 0; i < n; i++) f.rect('metal', u0 + 0.05, u1 - 0.05, y0 + (i + 1) * h - 0.04, y0 + (i + 1) * h - 0.012, d - i * t + 0.004, nose); });
}
/** A sloping hand rail of two bars on posts beside such steps. */
export function slopeRail(k: Kit, a: V3, b: V3, l: Look, h = 0.95, n = 6) {
  k.detail(() => {
    for (const e of [h, h * 0.55]) k.bar('metal', [a[0], a[1] + e, a[2]], [b[0], b[1] + e, b[2]], 0.05, 0.05, l);
    for (let i = 0; i <= n; i++) { const t = i / n, p = [0, 1, 2].map((j) => a[j] + (b[j] - a[j]) * t) as V3; k.bar('metal', p, [p[0], p[1] + h, p[2]], 0.045, 0.045, l); }
  });
}
/** A moving stair from a (its foot) to b (its head), w wide, people on it. */
export function escalator(k: Kit, a: V3, b: V3, w: number, seed: number, riders = 2) {
  const l = Math.hypot(b[0] - a[0], b[2] - a[2]), t: V2 = [(b[0] - a[0]) / l, (b[2] - a[2]) / l], s: V2 = [-t[1], t[0]], P = (e: number, q: number, y: number): V3 => [a[0] + t[0] * e + s[0] * q, y, a[2] + t[1] * e + s[1] * q], Y = (e: number) => a[1] + (b[1] - a[1]) * Math.max(0, Math.min(1, (e - 1.6) / (l - 3.2))), R = rng(seed);
  const E = [0, 1.6, l - 1.6, l];
  for (let i = 0; i < 3; i++) {
    const p = E[i], q = E[i + 1];
    k.quad('metal', P(p, -w / 2, Y(p) + 0.02), P(p, w / 2, Y(p) + 0.02), P(q, w / 2, Y(q) + 0.02), P(q, -w / 2, Y(q) + 0.02), C(rgb(70, 73, 76), 0, 0.4));
    k.quad('metal', P(q, -w / 2, Y(q) + 0.02), P(q, w / 2, Y(q) + 0.02), P(p, w / 2, Y(p) + 0.02), P(p, -w / 2, Y(p) + 0.02), C(rgb(70, 73, 76), 0, 0.4));
    for (const e of [-1, 1]) {
      const o = e * (w / 2 + 0.12), A = [P(p, o, Y(p) - 0.55), P(q, o, Y(q) - 0.55), P(q, o, Y(q) + 0.1), P(p, o, Y(p) + 0.1)], G = [P(p, o, Y(p) + 0.1), P(q, o, Y(q) + 0.1), P(q, o, Y(q) + 0.9), P(p, o, Y(p) + 0.9)];
      for (const r of [A, [...A].reverse()]) k.quad('metal', r[0], r[1], r[2], r[3], C(ZINC));
      for (const r of [G, [...G].reverse()]) k.quad('pane', r[0], r[1], r[2], r[3], { col: [1, 1, 1], aux: [0.12, 1, 0] });
      k.bar('metal', P(p, o, Y(p) + 0.94), P(q, o, Y(q) + 0.94), 0.12, 0.08, C(rgb(28, 28, 30)));
    }
  }
  k.detail(() => {
    for (let e = 1.6; e < l - 1.6; e += 0.4) { const p = P(e, 0, 0); k.box('metal', p[0], Y(e) + 0.02, p[2], 0.02, 0.06, w / 2, Math.atan2(-t[1], t[0]), C(rgb(186, 176, 92))); }
    for (let i = 0; i < riders; i++) { const e = 2.5 + R() * (l - 5), p = P(e, (i % 2 ? 1 : -1) * w * 0.2, 0); guest(k, p[0], Y(e) + 0.1, p[2], Math.atan2(t[0], t[1]), false, rgb(60 + R() * 110, 62 + R() * 90, 70 + R() * 80), rgb(26, 22, 20), 0.5); }
  });
}
export interface Wins { w: number; h: number; sill: number; nu?: number; nv?: number; deep?: number; use?: number; glass?: RGB; line?: number; dark?: boolean; side?: Look; sillL?: Look | null; skip?: (i: number, j: number) => boolean; m?: Mat }
/** A wall with windows in rows cut into it: bays from u0 to u1, storeys at ys (their feet, the last its top). */
export function punched(k: Kit, f: Face, u0: number, u1: number, ys: number[], bays: number, l: Look, o: Wins, extra: Hole[] = [], m: Mat = 'stone', d = 0) {
  const b = (u1 - u0) / bays, H: Hole[] = [];
  for (let j = 0; j + 1 < ys.length; j++) for (let i = 0; i < bays; i++) if (!o.skip?.(i, j)) { const c = u0 + (i + 0.5) * b; H.push({ u0: c - o.w / 2, u1: c + o.w / 2, y0: ys[j] + o.sill, y1: ys[j] + o.sill + o.h }); }
  f.wall(m, u0, u1, ys[0], ys[ys.length - 1], [...H, ...extra], l, d);
  const q = o.deep ?? 0.22, side = o.side ?? C(shade(l.col, 0.82));
  for (const h of H) f.glass(h.u0, h.u1, h.y0, h.y1, d - q, { nu: o.nu ?? 2, nv: o.nv ?? 1, col: o.glass ?? rgb(74, 88, 96), line: o.line ?? 0.04, dark: o.dark, use: o.use ?? 0 });
  k.detail(() => { for (const h of H) { f.reveal(m, h, q, side, d); if (o.sillL !== null) f.box(m, h.u0 - 0.08, h.u1 + 0.08, h.y0 - 0.1, h.y0, d, d + 0.08, o.sillL ?? C(shade(l.col, 1.06))); } });
  return H;
}
/** A person standing or sitting on the ground T. */
export const folk = (k: Kit, T: T2, at: [number, number, number, boolean?][], seed = 1, up = 0.02) => k.detail(() => { const R = rng(seed); for (const [x, z, a, sits] of at) guest(k, x, T(x, z) + (sits ? 0.45 : up), z, a, !!sits, rgb(54 + R() * 120, 56 + R() * 96, 62 + R() * 90), rgb(26, 22, 20), 0.4); });
/** A bowl of stone with a shrub in it. */
export function bowl(k: Kit, x: number, y: number, z: number, r: number, seed: number, col: RGB = rgb(160, 158, 152)) {
  const n = 14, at = (i: number, q: number, h: number): V3 => [x + Math.cos((i / n) * 6.2832) * q, y + h, z + Math.sin((i / n) * 6.2832) * q];
  for (let i = 0; i < n; i++) for (const [r0, h0, r1, h1] of [[r * 0.45, 0, r * 0.85, r * 0.28], [r * 0.85, r * 0.28, r, r * 0.6]]) k.quad('conc', at(i + 1, r0, h0), at(i, r0, h0), at(i, r1, h1), at(i + 1, r1, h1), C(col));
  k.cap('conc', Array.from({ length: n }, (_, i) => { const p = at(i, r * 0.97, 0); return [p[0], p[2]] as V2; }), y + r * 0.52, C(rgb(74, 64, 48)));
  k.detail(() => { for (let i = 0; i < 3; i++) k.shrub(x + Math.cos(i * 2.1) * r * 0.3, y + r * 0.45, z + Math.sin(i * 2.1) * r * 0.3, r * 0.62, seed + i); });
}
/** Trees of the ground T: x, z, height. */
export const wood = (k: Kit, T: T2, p: [number, number, number][], seed: number, r = 0.28) => p.forEach(([x, z, h], i) => tree(k, x, T(x, z) - 0.05, z, h, seed + i, h * r));
/** Pines of the ground T. */
export const pines = (k: Kit, T: T2, p: [number, number, number][], seed: number, near = 2) => p.forEach(([x, z, h], i) => { const g = () => k.pine(x, T(x, z) - 0.1, z, h, seed + i); if (i % near) k.detail(g); else g(); });
/** A hedge along a line over the ground T. */
export function hedgeT(k: Kit, T: T2, a: V2, b: V2, r: number, seed: number) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / (r * 1.5)));
  k.detail(() => { for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; k.shrub(x, T(x, z) - 0.05, z, r * (0.9 + 0.25 * ((i * 7) % 5) * 0.25), seed + i); } });
}
/** A flat roof: parapet, deck, and gear on it. `gear`: x, z, half sizes, height. */
export function deckRoof(k: Kit, ring: V2[], y: number, wall: Look, o: { drop?: number; w?: number; deck?: RGB; m?: Mat; gear?: [number, number, number, number, number][]; yaw?: number } = {}) {
  k.roof(o.m ?? 'stone', ring, y, o.drop ?? 0.9, o.w ?? 0.3, wall, C(o.deck ?? ROOF, 2, 2));
  const b = y - (o.drop ?? 0.9);
  for (const [x, z, hx, hz, h] of o.gear ?? []) {
    k.box('metal', x, b + 0.2, z, hx, h, hz, o.yaw ?? 0, C(rgb(166, 169, 167), 1, 0));
    k.detail(() => { k.box('metal', x, b, z, hx * 0.9, 0.2, hz * 0.9, o.yaw ?? 0, C(INK)); const r = Math.min(hx, hz) * 0.6; for (const e of hx > hz * 1.7 ? [-0.5, 0.5] : [0]) { const c = Math.cos(o.yaw ?? 0), s = Math.sin(o.yaw ?? 0); k.tube('metal', x + e * hx * c, z - e * hx * s, r, b + 0.2 + h, b + 0.5 + h, C(LEAD), 14), k.tube('metal', x + e * hx * c, z - e * hx * s, r * 0.85, b + 0.5 + h, b + 0.52 + h, C(INK), 14); } });
  }
}
/** A picture from the page of signs on a wall, lit at night. */
export function print(f: Face, id: string, u0: number, u1: number, y0: number, y1: number, d: number, night = 0.5) {
  const s = f.k.page.at(id);
  f.k.quad('sign', f.at(u0, y0, d), f.at(u1, y0, d), f.at(u1, y1, d), f.at(u0, y1, d), { col: [0.85, 0.85, 0.85], aux: [night, 0, 0] }, [[s.u0, s.v0], [s.u1, s.v0], [s.u1, s.v1], [s.u0, s.v1]]);
}
/** A standing board: a case with a picture or letters on its front. */
export function stand(k: Kit, x: number, y: number, z: number, yaw: number, w: number, h: number, c: RGB, put?: (f: Face) => void) {
  const cs = Math.cos(yaw), sn = Math.sin(yaw), a: V2 = [x - (cs * w) / 2, z + (sn * w) / 2], b: V2 = [x + (cs * w) / 2, z - (sn * w) / 2], f = new Face(k, a, b);
  f.box('metal', 0, w, y, y + h, -0.14, 0, C(c), true);
  if (put) k.detail(() => put(f));
}
/** Shops behind one stretch of glass (trades.ts). */
export const fitHall = (k: Kit, f: Face, u0: number, u1: number, y0: number, y1: number, d: number, t: Trade[], seed: number) => { fitOut(k, f, u0, u1, y0, y1, d, t, seed); k.detail(() => { const n = Math.max(1, Math.round((u1 - u0) / 1.7)); for (let i = 0; i <= n; i++) { const u = u0 + ((u1 - u0) * i) / n; f.box('metal', u - 0.035, u + 0.035, y0, y1, d - 0.06, d + 0.07, C(INK)); } for (const y of [y0, y1 - 0.08]) f.box('metal', u0, u1, y, y + 0.08, d - 0.06, d + 0.07, C(INK)); }); };
