// The rooms inside 서울역 (inplan.ts ROOMS) drawn: walls, ceiling and lamps, a front of glass or none, the name over it, and what stands
// in them by trade: the same pieces that walk.ts makes one walk round.
import { disc, guest, I, shelves } from '../../indoors';
import { cut, setText } from '../../letters';
import { Face, rgb, rng, shade, type Kit, type Look, type RGB, type V2, type V3 } from '../../kit';
import { DOOR, fit, inRoom, type Room } from './inplan';

export type Rnd = () => number;
/** A colour less strong and darker (the picture's own curve puts both back). */
const calm = (c: RGB, s: number, k: number): RGB => { const m = c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11; return [(m + (c[0] - m) * s) * k, (m + (c[1] - m) * s) * k, (m + (c[2] - m) * s) * k]; };
/** Something indoors with its own share of the lamps' light. */
export const g = (c: RGB, glow = 0.2, deep = 4): Look => I(calm(c, 0.78, 0.66), deep, glow * 0.42);
export const sh = (c: RGB, day = 0.45, night = 0.95): Look => ({ col: calm(c, 0.66, 0.84), aux: [day * 0.56, night * 0.85, 0] });
export const WHITE = rgb(184, 184, 180), INK = rgb(34, 38, 48), WOOD = rgb(168, 130, 88), STEEL = rgb(164, 168, 170), DARK = rgb(44, 46, 50), BLUE = rgb(40, 64, 118), YELLOW = rgb(190, 150, 58);
const COATS: RGB[] = [rgb(38, 42, 52), rgb(120, 104, 88), rgb(70, 86, 74), rgb(190, 184, 174), rgb(96, 44, 48), rgb(54, 72, 110)], HAIR: RGB[] = [rgb(24, 21, 20), rgb(44, 33, 28), rgb(74, 54, 40)];
export const pick = <T,>(r: Rnd, l: readonly T[]) => l[Math.floor(r() * l.length) % l.length];
/** Somebody there; of the seats only a part is taken (a figure is some 700 triangles). */
export const person = (k: Kit, p: V3, yaw: number, r: Rnd, sits = false) => void ((!sits || r() < 0.55) && guest(k, p[0], p[1], p[2], yaw, sits, pick(r, COATS), pick(r, HAIR), 3));
export const facing = (f: Face) => Math.atan2(f.n[0], f.n[1]);

/** Floor, ceiling or wall pieces with the indoor material's tiles (1000), panels (2000), laid ceiling (3000). */
export const sheet = (k: Kit, a: V3, b: V3, c: V3, d: V3, l: Look, o: 0 | 1000 | 2000 | 3000 = 0) => {
  const w = Math.hypot(b[0] - a[0], b[2] - a[2]), h = Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]), fl = o === 1000 || o === 3000, x = (q: V3): V2 => [o + (fl ? q[0] - 3900 : 0), fl ? q[2] - 250 : 0];
  k.quad('inn', a, b, c, d, l, fl ? [x(a), x(b), x(c), x(d)] : o ? [[o, 0], [o + w, 0], [o + w, h], [o, h]] : undefined);
};
/** A flat polygon as floor or ceiling (convex along a strip: pairs from both long sides). */
export function strip(k: Kit, q: V2[], y: number, l: Look, down = false, m = 1000 as 1000 | 3000) {
  const n = q.length / 2; for (let i = 0; i + 1 < n; i++) { const a = q[i], b = q[i + 1], c = q[q.length - 2 - i], d = q[q.length - 1 - i], V = (p: V2): V3 => [p[0], y, p[1]]; if (down) sheet(k, V(a), V(b), V(c), V(d), l, m); else sheet(k, V(d), V(c), V(b), V(a), l, m); }
}
/** The light a lamp throws on the floor under it: strongest in the middle, gone at r (mats.ts `wash`: after dark). */
export function pool(k: Kit, x: number, y: number, z: number, r: number, c: RGB) {
  const b = k.buf('wash'), up: V3 = [0, 1, 0], v = (a: number, q: number, s: number) => b.vert([x + Math.cos(a) * r * q - k.cx, y, z + Math.sin(a) * r * q - k.cz], up, [0, 0], shade(c, s * 0.3), [0, 0, 0]), n = 10;
  for (let i = 0; i < n; i++) { const p = (i / n) * 6.2832, e = ((i + 1) / n) * 6.2832; v(p, 0, 1), v(e, 0.5, 0.5), v(p, 0.5, 0.5), v(p, 0.5, 0.5), v(e, 0.5, 0.5), v(e, 1, 0), v(p, 0.5, 0.5), v(e, 1, 0), v(p, 1, 0); }
}

// ---- small shapes that come again and again
/** A round bar between two points, its ends open. */
export function rod(k: Kit, m: 'inn' | 'metal' | 'lamp', a: V3, b: V3, r: number, l: Look, n = 5, r1 = r) {
  const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], q = Math.hypot(...d) || 1, t: V3 = [d[0] / q, d[1] / q, d[2] / q], o: V3 = Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], x: V3 = [t[1] * o[2] - t[2] * o[1], t[2] * o[0] - t[0] * o[2], t[0] * o[1] - t[1] * o[0]], h = Math.hypot(...x), s: V3 = [x[0] / h, x[1] / h, x[2] / h], f: V3 = [s[1] * t[2] - s[2] * t[1], s[2] * t[0] - s[0] * t[2], s[0] * t[1] - s[1] * t[0]];
  const N = Array.from({ length: n + 1 }, (_, i): V3 => { const c = Math.cos((i / n) * 6.2832), e = Math.sin((i / n) * 6.2832); return [s[0] * c + f[0] * e, s[1] * c + f[1] * e, s[2] * c + f[2] * e]; }), P = (p: V3, v: V3, w: number): V3 => [p[0] + v[0] * w, p[1] + v[1] * w, p[2] + v[2] * w];
  for (let i = 0; i < n; i++) { const u = N[i], v = N[i + 1]; k.tri(m, P(a, v, r), P(a, u, r), P(b, u, r1), l, undefined, [v, u, u]), k.tri(m, P(a, v, r), P(b, u, r1), P(b, v, r1), l, undefined, [v, u, v]); }
}
/** A turned shape on the point p: radius and height ring by ring, each ring of its own colour (or all of one). */
export function turned(k: Kit, p: V3, prof: [number, number][], l: Look | Look[], n = 6, sx = 1, yaw = 0) {
  const C = Math.cos(yaw), S = Math.sin(yaw), V = (i: number, j: number): V3 => { const a = (i / n) * 6.2832, x = Math.cos(a) * prof[j][0] * sx, z = Math.sin(a) * prof[j][0]; return [p[0] + x * C + z * S, p[1] + prof[j][1], p[2] - x * S + z * C]; };
  for (let j = 0; j + 1 < prof.length; j++) for (let i = 0; i < n; i++) { const c = Array.isArray(l) ? l[Math.min(j, l.length - 1)] : l; if (prof[j][0] < 1e-3) k.tri('inn', V(i, j), V(i, j + 1), V(i + 1, j + 1), c); else if (prof[j + 1][0] < 1e-3) k.tri('inn', V(i + 1, j), V(i, j), V(i, j + 1), c); else k.quad('inn', V(i + 1, j), V(i, j), V(i, j + 1), V(i + 1, j + 1), c); }
}
/** A flat round or long piece on a wall (a part of one: from, to in turns). */
export function oval(f: Face, u: number, y: number, a: number, b: number, d: number, l: Look, n = 14, m: 'face' | 'inn' = 'face', from = 0, to = 1) {
  const P = (i: number): V3 => { const t = (from + ((to - from) * i) / n) * 6.2832; return f.at(u + Math.cos(t) * a, y + Math.sin(t) * b, d); }, c = f.at(u, y, d);
  for (let i = 0; i < n; i++) f.k.tri(m, c, P(i), P(i + 1), l);
}
/** Flat letters on the floor, read from the front of `f` (their feet towards it), the middle of the line at u, d. */
export function onFloor(f: Face, t: string, font: string, u: number, y: number, d: number, h: number, l: Look) {
  const s = setText({ t, f: font }), q = h / (s.hi - s.lo), x0 = u - (s.w * q) / 2;
  for (const { ch, x } of s.at) for (const c of cut(s.font, ch)) for (let i = 0; i < c.tris.length; i += 3) { const P = (j: number) => f.at(x0 + (x + c.pts[c.tris[j] * 2]) * q, y, d + h / 2 - (c.pts[c.tris[j] * 2 + 1] - s.lo) * q); f.k.tri('inn', P(i), P(i + 1), P(i + 2), l); }
}
/** A strip of yellow tiles with raised ribs for the blind (pairs of points from both long sides). */
export function ribs(k: Kit, q: V2[], y: number) {
  const n = q.length / 2, l = g(rgb(186, 138, 66), 0.12), dk = g(rgb(140, 100, 46), 0.1), V = (p: V2, h = 0): V3 => [p[0], y + h, p[1]], m = (a: V2, b: V2, t: number): V2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  for (let i = 0; i + 1 < n; i++) { const a = q[i], b = q[i + 1], c = q[q.length - 2 - i], d = q[q.length - 1 - i]; k.quad('inn', V(d), V(c), V(b), V(a), l); for (const t of [0.2, 0.42, 0.64, 0.86]) k.quad('inn', V(m(a, d, t), 0.004), V(m(b, c, t), 0.004), V(m(b, c, t - 0.07), 0.004), V(m(a, d, t - 0.07), 0.004), dk); }
}
const BAGS: RGB[] = [rgb(36, 40, 50), rgb(150, 154, 158), rgb(44, 92, 96), rgb(186, 180, 168), rgb(150, 60, 62), rgb(60, 76, 116), rgb(176, 148, 84)];
/** A case on wheels: a ribbed shell, its bar drawn out or not. */
export function trolleyCase(k: Kit, p: V3, yaw: number, r: Rnd, big = r() < 0.5) {
  const C = Math.cos(yaw), S = Math.sin(yaw), w = big ? 0.24 : 0.19, h = big ? 0.66 : 0.5, t = big ? 0.15 : 0.12, at = (a: number, y: number, b: number): V3 => [p[0] + a * C + b * S, p[1] + y, p[2] - a * S + b * C], c = pick(r, BAGS), l = g(c, 0.16), dk = g(shade(c, 0.6), 0.1), bl = g(DARK, 0.08);
  const e = 0.045, ring: [number, number][] = [[-w + e, -t], [w - e, -t], [w, -t + e], [w, t - e], [w - e, t], [-w + e, t], [-w, t - e], [-w, -t + e]], y0 = 0.07;
  ring.forEach((a, i) => { const b = ring[(i + 1) % 8]; k.quad('inn', at(b[0], y0, b[1]), at(a[0], y0, a[1]), at(a[0], y0 + h, a[1]), at(b[0], y0 + h, b[1]), l); });
  for (const s of [1, 2, 3]) k.quad('inn', at(ring[0][0] * 0.96, y0 + h * 0.999, ring[s][1]), at(ring[1][0], y0 + h, ring[s][1]), at(ring[1][0], y0 + h, ring[s + 1]?.[1] ?? t), at(ring[0][0], y0 + h, ring[s + 1]?.[1] ?? t), l);
  for (const z of [-1, 1]) for (let i = 0; i < 5; i++) { const a = -w * 0.72 + i * w * 0.36; k.quad('inn', at(a, y0 + 0.05, z * (t + 0.004)), at(a + 0.02, y0 + 0.05, z * (t + 0.004)), at(a + 0.02, y0 + h - 0.05, z * (t + 0.004)), at(a, y0 + h - 0.05, z * (t + 0.004)), dk); }
  for (const a of [-w + 0.05, w - 0.05]) for (const b of [-t + 0.03, t - 0.03]) { const q = at(a, 0, b); k.box('inn', q[0], q[1], q[2], 0.025, 0.07, 0.025, yaw, bl); }
  const up = big ? 0.3 : 0.42; for (const a of [-0.08, 0.08]) rod(k, 'inn', at(a, y0 + h, -t + 0.03), at(a, y0 + h + up, -t + 0.03), 0.009, g(STEEL, 0.2), 3); rod(k, 'inn', at(-0.1, y0 + h + up, -t + 0.03), at(0.1, y0 + h + up, -t + 0.03), 0.017, bl, 4);
}
export const LOAF: RGB[] = [rgb(176, 118, 62), rgb(150, 92, 44), rgb(196, 148, 88), rgb(120, 72, 38)];
export type Good = 'loaf' | 'bun' | 'stick' | 'bottle' | 'cup' | 'book' | 'stack' | 'packet' | 'folded' | 'plush' | 'bag' | 'bowl' | 'tin' | 'shoes';
/** One thing for sale, about 0.2 m wide, on the point p. */
export function good(k: Kit, what: Good, p: V3, yaw: number, r: Rnd, c: RGB) {
  const C = Math.cos(yaw), S = Math.sin(yaw), at = (a: number, y: number, b: number): V3 => [p[0] + a * C + b * S, p[1] + y, p[2] - a * S + b * C], l = g(shade(c, 0.9 + r() * 0.3), what === 'plush' ? 0.75 : 0.42, 2), q = (a: V3, b: V3, e: V3, d: V3, m = l) => k.quad('inn', a, b, e, d, m);
  const block = (w: number, y0: number, y1: number, t: number, m = l, dx = 0) => { for (const [a, b] of [[[-w, t], [w, t]], [[w, t], [w, -t]], [[w, -t], [-w, -t]], [[-w, -t], [-w, t]]]) q(at(a[0] + dx, y0, a[1]), at(b[0] + dx, y0, b[1]), at(b[0] + dx, y1, b[1]), at(a[0] + dx, y1, a[1]), m); q(at(-w + dx, y1, t), at(w + dx, y1, t), at(w + dx, y1, -t), at(-w + dx, y1, -t), m); };
  if (what === 'loaf') { const h = 0.1 + r() * 0.03, R = [[0.07, 0], [0.085, h * 0.6], [0.05, h], [-0.05, h], [-0.085, h * 0.6], [-0.07, 0]], top = g(shade(c, 0.78), 0.2); for (let i = 0; i < 5; i++) q(at(-0.12, R[i][1], R[i][0]), at(0.12, R[i][1], R[i][0]), at(0.12, R[i + 1][1], R[i + 1][0]), at(-0.12, R[i + 1][1], R[i + 1][0]), i > 0 && i < 4 ? top : l); for (const e of [-0.12, 0.12]) q(at(e, 0, 0.07), at(e, h, 0.05), at(e, h, -0.05), at(e, 0, -0.07), g(rgb(206, 176, 124), 0.24)); }
  else if (what === 'bun') turned(k, p, [[0.07, 0], [0.085, 0.035], [0.055, 0.075], [0, 0.088]], [l, l, g(shade(c, 0.8), 0.24)], 6, 1 + r() * 0.4, yaw);
  else if (what === 'stick') rod(k, 'inn', at(-0.19, 0.035, 0), at(0.19, 0.035, 0), 0.035, l, 5);
  else if (what === 'bottle') turned(k, p, [[0.036, 0], [0.036, 0.15], [0.014, 0.19], [0.014, 0.23], [0, 0.23]], [l, g(shade(c, 1.15), 0.2), l, g(rgb(190, 186, 176), 0.25)], 6);
  else if (what === 'cup') turned(k, p, [[0.03, 0], [0.042, 0.11], [0.045, 0.115], [0, 0.125]], [g(rgb(196, 190, 178), 0.26), g(c, 0.2), g(DARK, 0.1)], 6);
  else if (what === 'bowl') turned(k, p, [[0.04, 0], [0.085, 0.05], [0.09, 0.06], [0, 0.045]], [l, l, g(shade(c, 1.3), 0.3)], 7);
  else if (what === 'tin') turned(k, p, [[0.05, 0], [0.05, 0.1], [0.045, 0.105], [0, 0.105]], [l, l, g(shade(c, 1.3), 0.26)], 7);
  else if (what === 'packet') { const w = 0.07 + r() * 0.03, h = 0.14 + r() * 0.07; block(w, 0, h, 0.035); q(at(-w * 0.8, h * 0.3, 0.0365), at(w * 0.8, h * 0.3, 0.0365), at(w * 0.8, h * 0.74, 0.0365), at(-w * 0.8, h * 0.74, 0.0365), g(rgb(206, 200, 186), 0.3)), q(at(-w * 0.5, h * 0.4, 0.038), at(w * 0.3, h * 0.4, 0.038), at(w * 0.3, h * 0.6, 0.038), at(-w * 0.5, h * 0.6, 0.038), g(shade(c, 0.6), 0.2)); }
  else if (what === 'book') { block(0.075, 0, 0.21, 0.011); q(at(-0.05, 0.12, 0.012), at(0.05, 0.12, 0.012), at(0.05, 0.16, 0.012), at(-0.05, 0.16, 0.012), g(rgb(206, 200, 186), 0.3)); }
  else if (what === 'stack') { const n = 3 + Math.floor(r() * 4); for (let i = 0; i < n; i++) block(0.075, i * 0.026, i * 0.026 + 0.023, 0.105, i % 2 ? l : g(shade(c, 0.9 + r() * 0.3), 0.24)); q(at(-0.05, n * 0.026 - 0.001, 0), at(0.05, n * 0.026 - 0.001, 0), at(0.05, n * 0.026 - 0.001, -0.06), at(-0.05, n * 0.026 - 0.001, -0.06), g(rgb(210, 204, 190), 0.3)); }
  else if (what === 'folded') { const n = 2 + Math.floor(r() * 3); for (let i = 0; i < n; i++) { const m = g(shade(c, 0.8 + r() * 0.35), 0.24), y = i * 0.038; q(at(-0.14, y + 0.002, 0.16), at(0.14, y + 0.002, 0.16), at(0.135, y + 0.036, 0.15), at(-0.135, y + 0.036, 0.15), m), q(at(0.14, y, 0.16), at(0.14, y, -0.15), at(0.135, y + 0.036, -0.15), at(0.135, y + 0.036, 0.15), m), q(at(-0.14, y, -0.15), at(-0.14, y, 0.16), at(-0.135, y + 0.036, 0.15), at(-0.135, y + 0.036, -0.15), m); if (i === n - 1) q(at(-0.135, y + 0.036, 0.15), at(0.135, y + 0.036, 0.15), at(0.135, y + 0.036, -0.15), at(-0.135, y + 0.036, -0.15), m), q(at(-0.05, y + 0.038, -0.08), at(0.05, y + 0.038, -0.08), at(0.03, y + 0.038, -0.14), at(-0.03, y + 0.038, -0.14), g(shade(c, 0.5), 0.1)); } }
  else if (what === 'plush') { const e = g(shade(c, 0.35), 0.1), pale = g(shade(c, 1.25), 0.3); turned(k, p, [[0.075, 0], [0.1, 0.07], [0.055, 0.16]], [l, l], 6), turned(k, at(0, 0.14, 0), [[0.05, 0], [0.1, 0.07], [0.075, 0.15], [0, 0.18]], l, 6); for (const a of [-0.065, 0.065]) q(at(a - 0.035, 0.28, 0), at(a + 0.035, 0.28, 0), at(a + 0.02, 0.36, 0), at(a - 0.02, 0.36, 0)), q(at(a * 0.5 - 0.01, 0.225, 0.1), at(a * 0.5 + 0.01, 0.225, 0.1), at(a * 0.5 + 0.01, 0.245, 0.099), at(a * 0.5 - 0.01, 0.245, 0.099), e); q(at(-0.03, 0.185, 0.1), at(0.03, 0.185, 0.1), at(0.03, 0.215, 0.102), at(-0.03, 0.215, 0.102), pale); }
  else if (what === 'bag') { const w = 0.14 + r() * 0.05, h = 0.2 + r() * 0.07; for (const z of [1, -1]) q(at(-w, 0, z * 0.07), at(w, 0, z * 0.07), at(w * 0.82, h, z * 0.03), at(-w * 0.82, h, z * 0.03)), q(at(-w * 0.45, h, z * 0.03), at(-w * 0.35, h, z * 0.03), at(0.012, h + 0.13, z * 0.03), at(-0.012, h + 0.13, z * 0.03)), q(at(w * 0.35, h, z * 0.03), at(w * 0.45, h, z * 0.03), at(0.012, h + 0.13, z * 0.03), at(-0.012, h + 0.13, z * 0.03)); for (const e of [-1, 1]) q(at(e * w, 0, 0.07), at(e * w, 0, -0.07), at(e * w * 0.82, h, -0.03), at(e * w * 0.82, h, 0.03)); q(at(-0.03, h * 0.5, 0.056), at(0.03, h * 0.5, 0.056), at(0.03, h * 0.62, 0.051), at(-0.03, h * 0.62, 0.051), g(rgb(190, 164, 100), 0.3)); }
  else for (const a of [-0.055, 0.055]) { const P = (z: number, y: number, e: number) => at(a + e * 0.042, y, z), so = g(rgb(196, 190, 180), 0.2); for (const e of [-1, 1]) q(P(-0.13, 0, e), P(0.13, 0, e), P(0.13, 0.03, e), P(-0.13, 0.09, e), l); q(P(0.13, 0.03, -1), P(0.13, 0.03, 1), P(0, 0.085, 1), P(0, 0.085, -1)), q(P(0.13, 0, -1), P(0.13, 0, 1), P(0.13, 0.03, 1), P(0.13, 0.03, -1), so), q(P(-0.13, 0, -1), P(-0.13, 0, 1), P(-0.13, 0.09, 1), P(-0.13, 0.09, -1)); }
}
/** A poster stand: a black frame on two feet, a white sheet with a dark head, lines of print (or a round ban, four of them). */
export function stand(k: Kit, p: V3, yaw: number, h: number, head: RGB, title: string, r: Rnd, ban = false, w = 0.42) {
  const f = new Face(k, [p[0] - Math.cos(yaw) * w, p[2] + Math.sin(yaw) * w], [p[0] + Math.cos(yaw) * w, p[2] - Math.sin(yaw) * w]), b = new Face(k, f.b, f.a), W = w * 2, y = p[1], dk = g(DARK, 0.08);
  for (const u of [0, W]) f.box('inn', u - 0.02, u + 0.02, y, y + h, -0.02, 0.02, dk), f.box('inn', u - 0.02, u + 0.02, y, y + 0.04, -0.22, 0.22, dk, true); f.box('inn', 0, W, y + h - 0.03, y + h, -0.02, 0.02, dk), f.box('inn', 0, W, y + 0.18, y + 0.21, -0.02, 0.02, dk);
  for (const e of [f, b]) {
    e.rect('face', 0.02, W - 0.02, y + 0.21, y + h - 0.03, 0.022, sh(rgb(196, 198, 198), 0.22, 0.42)); if (!ban) e.rect('face', 0.02, W - 0.02, y + h - 0.45, y + h - 0.03, 0.026, sh(head, 0.3, 0.55));
    e.letters({ t: title, f: 'extra' }, W / 2, y + h - (ban ? 0.36 : 0.32), 0.12, { col: ban ? rgb(160, 48, 42) : rgb(214, 216, 220), d: 0.03, t: 0, day: 0.3, night: 0.7, ...(title.length > 5 ? { fit: W - 0.14 } : {}) });
    if (ban) for (const [a, c] of [[-0.19, 0.2], [0.19, 0.2], [-0.19, -0.2], [0.19, -0.2]]) { const red = sh(rgb(164, 46, 40), 0.3, 0.6), u = W / 2 + a, v = y + h * 0.52 + c; oval(e, u, v, 0.15, 0.15, 0.028, red, 14), oval(e, u, v, 0.115, 0.115, 0.032, sh(rgb(196, 198, 198), 0.22, 0.42), 12), e.plate('face', [[u - 0.06, v - 0.03], [u + 0.07, v - 0.03], [u + 0.04, v + 0.05], [u - 0.03, v + 0.03]], 0.034, 0.034, sh(INK, 0.1, 0.3)), e.plate('face', [[u - 0.1, v + 0.07], [u - 0.07, v + 0.1], [u + 0.1, v - 0.07], [u + 0.07, v - 0.1]], 0.036, 0.036, red); }
    else for (let j = 0, v = y + h - 0.56; v > y + 0.42; j++, v -= 0.075) { if (j % 6 === 5) { v -= 0.04; continue; } e.rect('face', 0.07, W - 0.08 - r() * W * 0.35, v, v + 0.024, 0.027, sh(j % 6 === 0 ? head : rgb(96, 100, 108), 0.15, 0.3)); }
    e.rect('face', W / 2 - 0.13, W / 2 + 0.13, y + 0.27, y + 0.32, 0.027, sh(head, 0.2, 0.4));
  }
}
/** What a ceiling has beside its lamps: louvres of the air, round diffusers, sprinklers, a dome with a camera in it. */
export function ceilingGear(k: Kit, f: Face, w: number, d: number, y: number, dark: boolean) {
  const at = (u: number, v: number, h = 0): V3 => f.at(u, y - h, -v), c = g(dark ? rgb(120, 120, 118) : rgb(176, 176, 172), 0.2), dk = g(rgb(70, 72, 74), 0.08);
  const u = w * 0.5, v = Math.min(d * 0.45, 3.4); f.box('inn', u - 0.45, u + 0.45, y - 0.05, y, -v - 0.45, -v + 0.45, c, true); for (const s of [-0.34, 0.34]) k.quad('inn', at(u + s - 0.05, v - 0.3, 0.055), at(u + s - 0.05, v + 0.3, 0.055), at(u + s + 0.05, v + 0.3, 0.055), at(u + s + 0.05, v - 0.3, 0.055), dk), k.quad('inn', at(u - 0.3, v + s - 0.05, 0.055), at(u - 0.3, v + s + 0.05, 0.055), at(u + 0.3, v + s + 0.05, 0.055), at(u + 0.3, v + s - 0.05, 0.055), dk);
  for (const e of [0.22, 0.78]) disc(k, at(w * e, d * 0.62, 0.02), 0.2, c, 10), disc(k, at(w * e, d * 0.62, 0.026), 0.12, dk, 8), disc(k, at(w * e + 0.9, 1.5, 0.02), 0.05, g(WHITE, 0.2), 5);
  const q = at(w * 0.12, 1.1); turned(k, [q[0], q[1] - 0.16, q[2]], [[0, 0], [0.07, 0.05], [0.09, 0.12], [0.09, 0.16]], [dk, dk, c], 7);
}
/** A chair (or stool) turned by yaw. */
export function chair(k: Kit, x: number, y: number, z: number, yaw: number, c: RGB, back = true) {
  const C = Math.cos(yaw), s = Math.sin(yaw), at = (a: number, b: number): V2 => [x + a * C + b * s, z - a * s + b * C];
  k.box('inn', x, y + 0.42, z, 0.2, 0.05, 0.2, yaw, g(c)); if (back) { const p = at(0, -0.19); k.box('inn', p[0], y + 0.47, p[1], 0.19, 0.38, 0.02, yaw, g(c)); }
  for (const [a, b] of [[-0.16, -0.16], [0.16, 0.16], [-0.16, 0.16], [0.16, -0.16]]) { const p = at(a - 0.014, b - 0.014), q = at(a + 0.014, b + 0.014); k.quad('inn', [p[0], y, p[1]], [q[0], y, q[1]], [q[0], y + 0.42, q[1]], [p[0], y + 0.42, p[1]], g(DARK, 0.1)); } // (legs as slips: the material is seen from both sides)
}
/** Hung lamps of a ceiling, every so often. */
export function spots(k: Kit, f: Face, u0: number, u1: number, y: number, d0: number, d1: number, s: number, r = 0.11) { for (let d = d0; d < d1; d += s) for (let u = u0 + s / 2; u < u1; u += s) disc(k, f.at(u, y, -d), r, I(rgb(255, 244, 222), 9, 3), 6); }
/** A lit name on a board: its board and the letters. */
export function named(f: Face, id: string, u: number, y: number, h: number, c: RGB, o: { board?: RGB; w?: number; bh?: number; d?: number; glow?: number } = {}) {
  const d = o.d ?? 0.1; if (o.board) f.box('face', u - (o.w ?? 3) / 2, u + (o.w ?? 3) / 2, y - 0.14, y - 0.14 + (o.bh ?? h + 0.28), d - 0.08, d, sh(o.board, 0.3, 0.55));
  f.letters(id, u, y, h, { col: c, d, t: o.board ? 0.01 : 0.05, day: o.glow ?? 0.45, night: 1.1, fit: undefined });
}

type Dress = { wall: RGB; floor: RGB; ceil: RGB; band: RGB; ink: RGB; top: RGB; seat: RGB; wood?: boolean };
const D = (wall: RGB, floor: RGB, ceil: RGB, band: RGB, ink: RGB, top: RGB = WOOD, seat: RGB = DARK): Dress => ({ wall, floor, ceil, band, ink, top, seat });
const GRANITE = rgb(150, 146, 138), OAKF = rgb(150, 116, 78), PALE = rgb(200, 198, 192);
const LOOK: Record<string, Dress> = {
  seoulstn_st_cvs: D(WHITE, PALE, WHITE, rgb(104, 58, 130), rgb(222, 224, 216)), seoulstn_in_gift: D(rgb(196, 184, 164), OAKF, rgb(90, 80, 70), rgb(52, 60, 74), rgb(220, 206, 170)), seoulstn_st_cafe: D(rgb(104, 82, 66), rgb(118, 92, 68), rgb(56, 52, 50), rgb(36, 34, 34), rgb(216, 204, 182), rgb(120, 86, 58), rgb(70, 50, 38)),
  seoulstn_st_pastry: D(rgb(190, 166, 130), OAKF, rgb(86, 72, 60), rgb(30, 38, 52), rgb(216, 210, 196)), seoulstn_in_toys: D(rgb(190, 168, 138), rgb(150, 118, 84), WHITE, rgb(120, 92, 66), rgb(222, 218, 210)), seoulstn_st_food: D(rgb(112, 70, 58), rgb(120, 112, 106), rgb(60, 58, 58), rgb(32, 32, 34), rgb(200, 62, 54), rgb(196, 180, 156), rgb(156, 52, 44)),
  seoulstn_st_burger: D(rgb(126, 112, 84), rgb(140, 136, 130), rgb(66, 64, 62), rgb(34, 34, 36), rgb(214, 180, 66), rgb(176, 148, 104), rgb(60, 58, 56)), seoulstn_in_pharm: D(WHITE, PALE, WHITE, rgb(52, 110, 88), rgb(220, 224, 218)), seoulstn_in_books: D(rgb(130, 98, 68), OAKF, rgb(196, 190, 178), rgb(60, 72, 62), rgb(214, 206, 186)),
  seoulstn_st_noodle: D(rgb(186, 164, 130), rgb(126, 104, 80), rgb(80, 66, 54), rgb(70, 46, 34), rgb(222, 206, 170)), seoulstn_in_forces: D(rgb(200, 186, 166), rgb(150, 120, 90), WHITE, WHITE, rgb(70, 84, 112)), seoulstn_in_goods: D(WHITE, PALE, WHITE, WHITE, rgb(168, 64, 84)), seoulstn_in_travel: D(rgb(196, 204, 204), PALE, WHITE, WHITE, rgb(52, 130, 138)),
  seoulstn_in_bread: D(rgb(170, 140, 104), OAKF, rgb(76, 66, 58), rgb(56, 74, 64), rgb(222, 210, 180)), seoulstn_in_hollos: D(rgb(120, 110, 100), rgb(112, 92, 72), rgb(52, 50, 50), rgb(40, 38, 38), rgb(214, 196, 164), rgb(134, 96, 62)), seoulstn_in_queen: D(rgb(128, 60, 42), rgb(112, 104, 98), rgb(56, 52, 50), rgb(96, 52, 34), rgb(222, 196, 150), rgb(150, 104, 66), rgb(150, 66, 44)),
  seoulstn_in_mill: D(rgb(196, 182, 158), rgb(138, 110, 80), rgb(90, 76, 62), rgb(176, 158, 128), rgb(74, 52, 36)), seoulstn_in_naeng: D(rgb(186, 190, 186), rgb(140, 134, 124), rgb(70, 72, 74), rgb(40, 62, 84), rgb(222, 222, 214)), seoulstn_in_sushi: D(rgb(170, 140, 104), rgb(120, 92, 66), rgb(50, 46, 42), rgb(36, 34, 34), rgb(216, 190, 140), rgb(186, 148, 104)),
  seoulstn_in_beef: D(rgb(70, 66, 64), rgb(96, 90, 84), rgb(38, 38, 40), rgb(30, 30, 32), rgb(206, 176, 120), rgb(80, 60, 46)), seoulstn_in_peach: D(rgb(130, 52, 44), rgb(110, 88, 70), rgb(60, 44, 40), rgb(106, 34, 32), rgb(224, 196, 130), rgb(100, 60, 44)), seoulstn_in_middle: D(rgb(186, 178, 164), rgb(170, 166, 158), rgb(150, 146, 138), rgb(196, 190, 176), rgb(60, 52, 46), rgb(196, 176, 146), rgb(130, 96, 66)),
  seoulstn_in_court: D(rgb(196, 184, 164), GRANITE, rgb(186, 182, 172), rgb(66, 56, 48), rgb(222, 206, 170), rgb(186, 156, 116), rgb(150, 110, 72)), seoulstn_in_wait: D(rgb(190, 180, 164), rgb(162, 160, 154), rgb(190, 186, 178), rgb(120, 92, 66), rgb(222, 214, 196)),
};
const PLAIN = D(WHITE, GRANITE, WHITE, INK, rgb(222, 224, 226));
const WARES: RGB[] = [rgb(176, 70, 56), rgb(60, 88, 124), rgb(206, 196, 172), rgb(76, 108, 82), rgb(196, 158, 84), rgb(128, 90, 120), rgb(160, 150, 138)];

/** A figure of plaster in clothes. */
export function figure(k: Kit, p: V3, yaw: number, top: RGB, low: RGB, skirt = false) {
  const C = Math.cos(yaw), S = Math.sin(yaw), at = (a: number, y: number, b: number): V3 => [p[0] + a * C + b * S, p[1] + y, p[2] - a * S + b * C], pale = g(rgb(206, 200, 190), 0.24), T = g(top, 0.2), B = g(low, 0.18);
  turned(k, p, [[0.2, 0], [0.2, 0.025], [0, 0.03]], g(STEEL, 0.15), 8); for (const e of [-0.08, 0.08]) rod(k, 'inn', at(e, 0.04, e * 0.5), at(e, 0.9, 0), skirt ? 0.04 : 0.062, skirt ? pale : B, 5, 0.075);
  turned(k, p, skirt ? [[0.2, 0.45], [0.15, 0.95], [0.125, 1.04]] : [[0.14, 0.82], [0.15, 0.92], [0.125, 1.04]], B, 7, 1.25, yaw), turned(k, p, [[0.145, 0.94], [0.12, 1.06], [0.135, 1.26], [0.125, 1.4], [0.045, 1.48]], T, 7, 1.35, yaw), turned(k, p, [[0.045, 1.46], [0.045, 1.54], [0.078, 1.6], [0.085, 1.69], [0.055, 1.77], [0, 1.79]], pale, 7, 0.9, yaw);
  for (const e of [-1, 1]) rod(k, 'inn', at(e * 0.17, 1.41, 0), at(e * 0.235, 1.14, 0.03), 0.05, T, 5, 0.042), rod(k, 'inn', at(e * 0.235, 1.14, 0.03), at(e * 0.2, 0.9, 0.12), 0.042, T, 5, 0.03), rod(k, 'inn', at(e * 0.2, 0.9, 0.12), at(e * 0.19, 0.82, 0.15), 0.025, pale, 4);
}
/** A burger on a window, as wide as a door: bread, leaves, meat, cheese in flat pieces; or a cup of iced milk. */
function onGlass(f: Face, u: number, y: number, s: number, d: number, cup = false) {
  const c = (q: RGB) => sh(q, 0.34, 0.62), o = (x: number, v: number, a: number, b: number, e: number, q: RGB, n = 16, t0 = 0, t1 = 1) => oval(f, u + x * s, y + v * s, a * s, b * s, d + e * 0.004, c(q), n, 'face', t0, t1);
  if (cup) { f.plate('face', [[u - 0.17 * s, y - 0.5 * s], [u + 0.17 * s, y - 0.5 * s], [u + 0.27 * s, y + 0.05 * s], [u - 0.27 * s, y + 0.05 * s]], d, d, c(rgb(120, 144, 168))); o(0, 0.08, 0.3, 0.13, 1, rgb(206, 200, 190)); for (const [x, v, r] of [[-0.14, 0.17, 0.13], [0.13, 0.17, 0.14], [0, 0.26, 0.15]]) o(x, v, r, r * 0.9, 2, rgb(90, 44, 36), 10); for (const [x, v] of [[-0.1, 0.22], [0.08, 0.3], [0.16, 0.18], [-0.02, 0.17]]) o(x, v, 0.04, 0.04, 3, rgb(140, 74, 60), 6); o(0.02, 0.4, 0.06, 0.05, 3, rgb(206, 176, 110), 7); return; }
  o(0, -0.34, 0.5, 0.16, 0, rgb(176, 116, 58)), o(0, -0.28, 0.5, 0.1, 1, rgb(206, 168, 108)), o(0, -0.17, 0.53, 0.12, 2, rgb(84, 46, 30)), o(0, -0.11, 0.5, 0.07, 3, rgb(110, 62, 40)); f.plate('face', [[u - 0.5 * s, y - 0.06 * s], [u - 0.2 * s, y - 0.2 * s], [u + 0.1 * s, y - 0.07 * s], [u + 0.34 * s, y - 0.18 * s], [u + 0.5 * s, y - 0.05 * s]], d + 0.016, d + 0.016, c(rgb(206, 160, 62)));
  for (const x of [-0.28, 0.02, 0.3]) o(x, -0.02, 0.2, 0.05, 5, rgb(164, 54, 42), 9); for (let i = 0; i < 9; i++) o(-0.48 + i * 0.12, 0.05 + (i % 2) * 0.03, 0.09, 0.06, 6, i % 2 ? rgb(96, 138, 58) : rgb(120, 158, 74), 7);
  o(0, 0.1, 0.5, 0.36, 7, rgb(186, 120, 54), 18, 0, 0.5), o(-0.08, 0.2, 0.3, 0.16, 8, rgb(206, 146, 78), 12); for (const [x, v] of [[-0.25, 0.24], [-0.08, 0.34], [0.1, 0.28], [0.26, 0.24], [0.02, 0.2], [-0.16, 0.16], [0.2, 0.36]]) o(x, v, 0.022, 0.014, 9, rgb(214, 196, 150), 5);
}
/** The front of a shop as its photographs have it: what is on, before and right behind the glass. */
function dress(k: Kit, f: Face, r: Room, d: Dress, B: number, R: Rnd) {
  const FLOOR_ = 6, w = r.w, y = r.y, n = r.name, a0: [number, number] = [0.14, w / 2 - DOOR - 0.04], a1: [number, number] = [w / 2 + DOOR + 0.04, w - 0.14], both = [a0, a1], burger = n === 'seoulstn_st_burger' || n === 'seoulstn_in_queen', red = n === 'seoulstn_st_food';
  if (burger || red) {
    onGlass(f, (a0[0] + a0[1]) / 2 - 0.3, y + 1.05, 1.75, 0.045); if (red) onGlass(f, a0[1] - 0.55, y + 1.25, 1.35, 0.07, true); else { const u = a1[0] + 1.5, c = (q: RGB) => sh(q, 0.34, 0.62); for (let i = 0; i < 9; i++) { const x = u - 0.34 + i * 0.085, t = y + 1.5 + ((i * 5) % 4) * 0.09; f.plate('face', [[x - 0.035 + (i - 4) * 0.006, y + 0.95], [x + 0.035 + (i - 4) * 0.006, y + 0.95], [x + 0.035 + (i - 4) * 0.02, t], [x - 0.035 + (i - 4) * 0.02, t]], 0.05 + (i % 3) * 0.003, 0.05 + (i % 3) * 0.003, c(i % 2 ? rgb(206, 168, 84) : rgb(188, 146, 66))); } f.plate('face', [[u - 0.3, y + 0.5], [u + 0.3, y + 0.5], [u + 0.42, y + 1.2], [u + 0.2, y + 1.1], [u, y + 1.07], [u - 0.2, y + 1.1], [u - 0.42, y + 1.2]], 0.064, 0.064, c(rgb(64, 60, 56))), oval(f, u, y + 0.82, 0.16, 0.16, 0.068, c(rgb(196, 184, 156)), 12); } // (chips in a paper bag)
    const l: Look = red ? { col: rgb(206, 52, 44) } : { col: rgb(222, 180, 60) }, e = DOOR + 0.02; for (const s of [-1, 1]) f.box('lamp', w / 2 + s * e - 0.035, w / 2 + s * e + 0.035, y, y + B - 0.05, 0.06, 0.13, l); f.box('lamp', w / 2 - e, w / 2 + e, y + B - 0.1, y + B - 0.03, 0.06, 0.13, l, true);
    for (const [u, c] of [[a1[1] - 0.45, rgb(150, 60, 44)], [a0[0] + 0.35, rgb(44, 42, 42)]] as const) f.box('face', u - 0.3, u + 0.3, y + 0.5, y + 1.9, 0.04, 0.09, sh(c, 0.3, 0.7)), onGlass(f, u, y + 1.35, 0.46, 0.095), f.rect('face', u - 0.2, u + 0.2, y + 0.72, y + 0.8, 0.095, sh(rgb(210, 200, 180), 0.4, 0.7)), f.rect('face', u - 0.2, u + 0.08, y + 0.6, y + 0.66, 0.095, sh(rgb(210, 200, 180), 0.4, 0.7));
  } else if (n === 'seoulstn_st_pastry' || n === 'seoulstn_in_bread') {
    const c = g(shade(d.band, 1.15), 0.14), q = g(shade(d.band, 0.75), 0.1), au = sh(rgb(176, 146, 88), 0.35, 0.7); // (pilasters with sunk panels, an oval of gold on each)
    for (const u of [0.5, a0[1] - 0.05, a1[0] + 0.05, w - 0.5]) { f.box('inn', u - 0.32, u + 0.32, y, y + B, 0.02, 0.14, c), f.box('inn', u - 0.36, u + 0.36, y, y + 0.28, 0.02, 0.18, c, true); for (const [p0, p1] of [[0.4, 1.15], [1.3, B - 0.25]]) f.rect('inn', u - 0.22, u + 0.22, y + p0, y + p1, 0.144, q), f.wire('inn', [[u - 0.22, y + p0, 0.15], [u + 0.22, y + p0, 0.15], [u + 0.22, y + p1, 0.15], [u - 0.22, y + p1, 0.15]], 0.018, c, true); oval(f, u, y + 2, 0.1, 0.15, 0.15, au, 12), f.rect('face', u - 0.09, u + 0.09, y + 1.55, y + 1.58, 0.15, au), f.rect('face', u - 0.09, u + 0.09, y + 1.48, y + 1.51, 0.15, au); }
    for (const [p, q1] of both) for (const h of [0.55, 1.1]) { f.box('inn', p + 0.45, q1 - 0.45, y + h - 0.03, y + h, -0.5, -0.12, g(rgb(150, 112, 74), 0.2), true); for (let u = p + 0.65; u < q1 - 0.5; u += 0.36) good(k, pick(R, ['loaf', 'bun', 'stick', 'loaf'] as const), f.at(u, y + h, -0.3), facing(f) + R() * 0.5, R, pick(R, LOAF)); }
  } else if (n === 'seoulstn_st_noodle' || n === 'seoulstn_in_mill') {
    const au = g(rgb(176, 140, 78), 0.3, 1.5), d2 = g(rgb(130, 98, 54), 0.2, 1.5); // (a lattice of flat bars woven before the glass, paper prints on it)
    for (const [p, q] of both) { const nu = Math.round((q - p) / 0.17), nv = 14; for (let i = 0; i <= nu; i++) { const u = p + ((q - p) * i) / nu; f.rect('inn', u - 0.035, u + 0.035, y + 0.14, y + B - 0.05, 0.05 + (i % 2) * 0.012, au); } for (let j = 0; j <= nv; j++) { const v = y + 0.2 + ((B - 0.35) * j) / nv; f.rect('inn', p, q, v - 0.03, v + 0.03, 0.056, d2); } const m = (p + q) / 2; f.box('face', m - 0.75, m + 0.75, y + 1.25, y + 1.95, 0.08, 0.1, sh(rgb(200, 196, 184), 0.34, 0.6)), oval(f, m + 0.4, y + 1.55, 0.24, 0.16, 0.105, sh(rgb(50, 46, 44), 0.3, 0.5), 14), oval(f, m + 0.4, y + 1.57, 0.19, 0.11, 0.11, sh(rgb(166, 140, 96), 0.3, 0.5), 12), f.letters({ t: '냉면', f: 'extra' }, m - 0.3, y + 1.5, 0.24, { col: rgb(48, 84, 128), d: 0.11, t: 0, day: 0.25, night: 0.5 }); }
  } else if (n === 'seoulstn_in_toys') {
    for (const [p, q] of both) { // (the windows are racks full of soft animals)
      f.rect('inn', p, q, y + 0.5, y + B, -0.5, g(rgb(190, 168, 134), 0.5, 2));
      f.rect('inn', p, q, y, y + 0.55, 0.03, g(rgb(186, 184, 178), 0.2)); for (let j = 0; j < 4; j++) { const h = 0.56 + j * 0.56, c = pick(R, [rgb(196, 160, 96), rgb(190, 178, 160), rgb(150, 160, 176)]); f.box('inn', p, q, y + h - 0.025, y + h, -0.45, -0.1, g(rgb(190, 180, 164), 0.3), true); for (let u = p + 0.2; u < q - 0.1; u += 0.44) good(k, 'plush', f.at(u, y + h, -0.26), facing(f) + (R() - 0.5) * 0.6, R, j % 2 ? c : pick(R, [rgb(196, 160, 96), rgb(176, 120, 84), rgb(196, 188, 176), rgb(206, 170, 160), rgb(110, 134, 160)])); } for (let u = p; u <= q + 0.01; u += (q - p) / 3) f.rect('inn', u - 0.012, u + 0.012, y + 0.5, y + B, 0.03, g(rgb(150, 146, 138), 0.2)); }
    for (const s of [-1, 1]) f.box('inn', w / 2 + s * (DOOR + 0.3) - 0.28, w / 2 + s * (DOOR + 0.3) + 0.28, y, y + B, -0.1, 0.1, g(rgb(186, 186, 180), 0.18));
  } else if (r.kind === 'cafe' || r.kind === 'dine') {
    for (const [p, q] of both) { f.box('inn', p, q, y + 0.96, y + 1, -0.5, -0.06, g(d.top, 0.2), true); for (let u = p + 0.5; u < q - 0.2; u += 0.9) { const s = f.at(u, y, -0.72); turned(k, s, [[0.17, 0], [0.17, 0.02], [0.02, 0.04], [0.02, 0.66], [0.16, 0.68], [0.16, 0.73], [0, 0.74]], g(d.seat, 0.14), 7); if (R() < 0.6) good(k, 'cup', f.at(u + 0.2, y + 1, -0.28), 0, R, pick(R, [rgb(176, 168, 152), rgb(60, 54, 50)])); const v = y + 2.2 + (R() - 0.5) * 0.2, l = f.at(u, v, -0.4); rod(k, 'inn', l, [l[0], y + B + 0.6, l[2]], 0.008, g(DARK, 0.05), 3), turned(k, [l[0], v - 0.16, l[2]], [[0.15, 0], [0.11, 0.08], [0.03, 0.16]], g(shade(d.band, 1.4), 0.25), 8), turned(k, [l[0], v - 0.17, l[2]], [[0, 0], [0.09, 0.02], [0.1, 0.05]], I(rgb(255, 226, 172), 9, 1.8), 6); } f.letters({ t: 'COFFEE', f: 'jost' }, (p + q) / 2, y + 1.55, 0.17, { col: rgb(206, 200, 186), d: 0.03, t: 0, day: 0.4, night: 0.8 }); }
  } else {
    const G: Good[] = r.kind === 'books' ? ['book', 'book', 'stack', 'book'] : r.kind === 'pharm' ? ['packet', 'bottle', 'packet', 'tin'] : ['packet', 'tin', 'bag', 'bowl', 'bottle'];
    for (const [p, q] of both) for (const [h, v] of r.y > FLOOR_ ? [[0.9, 0.34]] : [[0.5, 0.42], [1.05, 0.32]]) { f.box('inn', p + 0.1, q - 0.1, y + h - 0.03, y + h, -v - 0.14, -0.12, g(shade(d.wall, 0.9), 0.24), true); for (let u = p + 0.28; u < q - 0.2; u += 0.36 + R() * 0.14) good(k, pick(R, G), f.at(u, y + h, -v + 0.08), facing(f) + (R() - 0.5) * 0.4, R, pick(R, WARES)); }
  }
  // a stand with this week's offer before every other one, a sign on an arm from the pilaster
  if (Math.round(r.i0 * 10) % 4 !== 2) { const p = f.at(a1[0] + 0.5, y, 0.65); stand(k, p, facing(f), 1.6, shade(d.band, 1.2), { pharm: '전자담배 금지', books: '책', gift: '서울기념품', toys: '둥실친구들', goods: '솜씨마루' }[r.kind as string] === '전자담배 금지' ? '약국' : r.kind === 'books' ? '종착역책방' : r.kind === 'gift' ? '서울기념품' : r.kind === 'toys' ? '둥실친구들' : '시즌 한정', R, false, 0.34); }
  { const u = w - 0.16, e = new Face(k, f.xz(u, 0.16), f.xz(u, 0.72)); for (const [q, t] of [[e, 1], [new Face(k, e.b, e.a), -1]] as const) oval(q, 0.28, y + 2.35, 0.27, 0.27, 0.03 * (t > 0 ? 1 : 1), sh(shade(d.band, 1.1), 0.35, 0.8), 16), oval(q, 0.28, y + 2.35, 0.2, 0.2, 0.035, sh(d.ink, 0.45, 0.9), 14), oval(q, 0.28, y + 2.35, 0.12, 0.12, 0.04, sh(shade(d.band, 1.1), 0.35, 0.8), 10); f.box('inn', u - 0.015, u + 0.015, y + 2.6, y + 2.63, 0, 0.7, g(DARK, 0.08), true); }
}

/** One room (not those of windows and machines, which hallin.ts draws whole): `H` its clear height. */
export function roomOf(k: Kit, r: Room, H: number, seed: number, o: { sign?: number; fascia?: number } = {}) {
  const R = rng(seed * 97 + 5), d = LOOK[r.name] ?? PLAIN, f = new Face(k, r.a, r.b), y = r.y, w = r.w, V = (u: number, v: number, h: number): V3 => { const p = inRoom(r, u, v); return [p[0], y + h, p[1]]; }, yaw = facing(f);
  const X = (u: number, v: number) => w / 2 + (u - w / 2) * (1 - v * r.q), bx = (u0: number, u1: number, v0: number, v1: number, h0: number, h1: number, c: RGB, glow = 0.2) => { const m = (v0 + v1) / 2; f.box('inn', X(u0, m), X(u1, m), y + h0, y + h1, -v1, -v0, g(c, glow, 2 + v0), true); };
  const who = (u: number, v: number, turn: number, sits = false, seat = 0.47) => { const p = V(u, v, sits ? seat : 0); person(k, p, yaw + turn, R, sits); };
  // ---- the shell: floor, three walls, ceiling, lamps
  sheet(k, V(0, r.d, 0.012), V(0, 0, 0.012), V(w, 0, 0.012), V(w, r.d, 0.012), g(d.floor, 0.12), 1000), sheet(k, V(0, 0, H), V(0, r.d, H), V(w, r.d, H), V(w, 0, H), g(d.ceil, 0.16), 3000);
  sheet(k, V(0, r.d, 0), V(w, r.d, 0), V(w, r.d, H), V(0, r.d, H), g(d.wall, 0.2), 2000), sheet(k, V(0, 0, 0), V(0, r.d, 0), V(0, r.d, H), V(0, 0, H), g(shade(d.wall, 0.92), 0.18), 2000), sheet(k, V(w, r.d, 0), V(w, 0, 0), V(w, 0, H), V(w, r.d, H), g(shade(d.wall, 0.92), 0.18), 2000);
  for (const u of [0, w]) f.box('inn', Math.max(0, u - 0.12), Math.min(w, u + 0.12), y, y + H, -0.3, 0.06, g(shade(d.band, 0.9), 0.16));
  k.detail(() => spots(k, f, 0.6, w - 0.6, y + H - 0.03, 0.9, r.d - 0.4, r.kind === 'conv' || r.kind === 'pharm' ? 1.7 : 2.1, r.kind === 'conv' ? 0.3 : 0.12));
  // ---- its front: the band with the name, glass to both sides of a wide doorway
  const top = o.fascia ?? 0.75, B = H - top;
  f.box('inn', 0, w, y + B, y + H, -0.25, 0.09, g(d.band, 0.18), true), f.letters(r.name, w / 2, y + B + top * 0.27, o.sign ?? Math.min(0.46, top * 0.55), { col: d.ink, d: 0.1, t: 0.03, day: 0.5, night: 1.15 }), f.box('lamp', 0.3, w - 0.3, y + B - 0.03, y + B, -0.12, -0.04, { col: rgb(255, 236, 200) }, true);
  if (!r.open) k.detail(() => {
    const fr = g(shade(d.band, 1.1), 0.14);
    for (const [a, b] of [[0.1, w / 2 - DOOR], [w / 2 + DOOR, w - 0.1]]) { f.pane(a, b, y + 0.1, y + B, 0, 0.03, 0.4), f.box('inn', a, b, y, y + 0.12, -0.06, 0.06, fr, true); const n = Math.max(1, Math.round((b - a) / 1.6)); for (let i = 0; i <= n; i++) { const u = a + ((b - a) * i) / n; f.box('inn', u - 0.035, u + 0.035, y, y + B, -0.06, 0.06, fr); } f.box('inn', a, b, y + 2.4, y + 2.46, -0.05, 0.05, fr, true); }
dress(k, f, r, d, B, R);
  });
  // ---- its ceiling's gear, prints on the side walls
  k.detail(() => {
    ceilingGear(k, f, w, r.d, y + H, d.ceil[0] < 0.25); const kitchen = ['cafe', 'bakery', 'burger', 'noodle', 'dine', 'court'].includes(r.kind);
    if (kitchen || r.kind === 'forces' || r.kind === 'wait') for (const s of [0, 1]) { const e = s ? new Face(k, inRoom(r, w, r.d), inRoom(r, w, 0)) : new Face(k, inRoom(r, 0, 0), inRoom(r, 0, r.d)); for (let u = s ? r.d - 2.2 : 1, n = 0; n < 3; u += s ? -1.5 : 1.5, n++) { const c = pick(R, WARES), q = 0.42 + (n % 2) * 0.12; if (r.kind === 'bakery' && !s) break; e.box('inn', u - q - 0.03, u + q + 0.03, y + 1.3, y + 2.2, 0.01, 0.04, g(DARK, 0.1)), e.rect('face', u - q, u + q, y + 1.33, y + 2.17, 0.045, sh(shade(c, 0.7), 0.22, 0.45)), oval(e, u, y + 1.7, q * 0.6, 0.24, 0.05, sh(shade(c, 1.2), 0.25, 0.5), 10), oval(e, u + q * 0.15, y + 1.74, q * 0.34, 0.13, 0.054, sh(rgb(196, 184, 156), 0.25, 0.5), 8), e.rect('face', u - q * 0.6, u + q * 0.4, y + 1.4, y + 1.43, 0.05, sh(rgb(200, 196, 184), 0.3, 0.5)); } }
  });
  // ---- what stands in it
  const ware = r.kind === 'pharm' || r.kind === 'beauty' ? 'g_beauty' : r.kind === 'bakery' ? 'g_bakery' : 'g_game';
  k.detail(() => {
    for (const [what, u0, u1, v0, v1, h] of fit(r)) {
      const m = (u0 + u1) / 2, n = (v0 + v1) / 2;
      if (what === 'gond') {
        bx(m - 0.14, m + 0.14, v0, v1, 0, h, rgb(190, 190, 186)), bx(u0, u1, v0, v1, 0, 0.12, rgb(120, 122, 124));
        for (const s of [-1, 1]) { const a = inRoom(r, m + s * 0.14, s < 0 ? v1 : v0), b = inRoom(r, m + s * 0.14, s < 0 ? v0 : v1), q = new Face(k, a, b); shelves(k, q, 0.02, q.len - 0.02, y + 0.12, y + h, 0.01, 4, ware, seed + Math.floor(u0 * 3) + s, rgb(220, 218, 212), 0.3, 2); }
      } else if (what === 'wall' && r.kind === 'conv') { // the cold shelves: lit within, glass doors
        bx(u0, u1, v0, v1, h, h + 0.35, rgb(104, 58, 130), 0.5), shelves(k, f, X(u0, n), X(u1, n), y + 0.15, y + h, -v1 + 0.02, 5, 'g_game', seed + 3, rgb(226, 230, 228), 0.75, 2), bx(u0, u1, v0, v1, 0, 0.15, DARK), f.pane(X(u0, n), X(u1, n), y + 0.15, y + h, -v0, 0.05, 0.9);
        for (let u = u0; u <= u1 + 0.01; u += (u1 - u0) / Math.round((u1 - u0) / 0.8)) bx(u - 0.02, u + 0.02, v0 - 0.02, v0 + 0.02, 0.1, h, STEEL);
      } else if (what === 'wall' && r.kind === 'wait') { // shelves of books and plants, a screen in the middle
        bx(u0, u1, v0, v1, 0, 0.5, WOOD); for (let j = 1; j < 5; j++) bx(u0, u1, v0, v1, j * 0.5 - 0.02, j * 0.5 + 0.02, WOOD);
        for (let u = u0 + 0.3; u < u1 - 0.4; u += 0.5 + R() * 0.5) for (let j = 1; j < 4; j++) if (R() < 0.7) bx(u, u + 0.12 + R() * 0.3, v0 + 0.05, v1, j * 0.5 + 0.02, j * 0.5 + 0.2 + R() * 0.2, pick(R, WARES));
      } else if (what === 'wall' || what === 'side') {
        const q = what === 'wall' ? f.part(X(u0, n), X(u1, n), -v1 + 0.02) : u0 < w / 2 ? new Face(k, inRoom(r, u0, v0), inRoom(r, u0, v1)) : new Face(k, inRoom(r, u1, v1), inRoom(r, u1, v0));
        for (let a = 0, s = Math.max(1, Math.round(q.len / 2.4)); a < s; a++) shelves(k, q, (q.len * a) / s + 0.02, (q.len * (a + 1)) / s - 0.02, y + 0.1, y + h, 0, what === 'wall' ? 5 : 4, ware, seed * 3 + a + Math.floor(u0), r.kind === 'goods' || r.kind === 'pharm' ? rgb(222, 220, 214) : rgb(170, 134, 92), 0.42, 2);
        if (r.kind === 'toys') for (let a = 0.4; a < q.len - 0.3; a += 0.62) { const c = pick(R, [rgb(206, 170, 96), rgb(196, 130, 110), rgb(150, 168, 190), rgb(206, 198, 186)]); q.box('inn', a - 0.17, a + 0.17, y + h, y + h + 0.3, 0.05, 0.3, g(c, 0.3)), q.box('inn', a - 0.13, a + 0.13, y + h + 0.3, y + h + 0.54, 0.08, 0.28, g(c, 0.3)); } // (soft toys on top)
      } else if (what === 'tab') {
        bx(u0, u1, v0, v1, h - 0.06, h, d.top), bx(u0 + 0.1, u1 - 0.1, v0 + 0.1, v1 - 0.1, 0, h - 0.06, shade(d.top, 0.7));
        const G: Good[] = r.kind === 'bakery' ? ['loaf', 'bun', 'stick', 'bun'] : r.kind === 'books' ? ['stack', 'stack', 'book'] : r.kind === 'toys' ? ['plush', 'packet', 'tin', 'plush'] : r.kind === 'pharm' ? ['packet', 'bottle', 'tin'] : ['packet', 'bowl', 'bag', 'tin', 'folded', 'bottle'];
        for (let a = u0 + 0.16; a < u1 - 0.1; ) { const what = pick(R, G), c = r.kind === 'bakery' ? pick(R, LOAF) : pick(R, WARES); for (let b = v0 + 0.22; b < v1 - 0.1; b += 0.46) { const p = V(a, b, h + (b > (v0 + v1) / 2 ? 0.16 : 0)); good(k, what, p, yaw + (R() - 0.5) * 0.3, R, c); } a += what === 'folded' || what === 'bag' || what === 'stick' ? 0.42 : 0.31; }
        bx(u0 + 0.03, u1 - 0.03, n, v1 - 0.03, h, h + 0.16, shade(d.top, 0.85), 0.22); for (let a = u0 + 0.3; a < u1; a += 0.5) f.rect('face', X(a - 0.06, v0), X(a + 0.06, v0), y + h - 0.05, y + h + 0.03, -v0 + 0.01, sh(rgb(206, 200, 180), 0.3, 0.5)); { const p = V(m, n, h + 0.16); k.box('inn', p[0], p[1], p[2], 0.012, 0.42, 0.012, yaw, g(STEEL, 0.1)); const e = new Face(k, V(m - 0.2, n - 0.02, 0).filter((_, i) => i !== 1) as V2, V(m + 0.2, n - 0.02, 0).filter((_, i) => i !== 1) as V2); e.box('face', 0, e.len, y + h + 0.5, y + h + 0.74, -0.01, 0.01, sh(pick(R, [rgb(150, 50, 44), rgb(196, 180, 120), rgb(56, 84, 120)]), 0.3, 0.6), true), e.rect('face', 0.06, e.len - 0.06, y + h + 0.58, y + h + 0.62, 0.012, sh(rgb(210, 206, 196), 0.3, 0.6)); }
        if (r.kind === 'bakery') f.pane(X(u0, n), X(u1, n), y + h, y + h + 0.42, -v0, 0.04, 0.8);
      } else if (what === 'till' || what === 'bar') {
        bx(u0, u1, v0, v1, 0, h - 0.06, what === 'bar' ? shade(d.band, 1.25) : shade(d.top, 1.05)), bx(u0 - 0.05, u1 + 0.05, v0 - 0.06, v1 + 0.06, h - 0.06, h, rgb(196, 190, 180), 0.24);
        for (let u = u0 + 0.7, q = 0; u < u1 - 0.3; u += 2.4, q++) { bx(u - 0.19, u + 0.19, n - 0.03, n + 0.03, h + 0.06, h + 0.36, INK), f.rect('face', X(u - 0.16, v0), X(u + 0.16, v0), y + h + 0.09, y + h + 0.33, -n + 0.045, sh(rgb(110, 150, 168))); (q + seed) % 3 === 1 && who(u + 0.3, v1 + 0.45, 0); }
        if (what === 'bar') { // the kitchen behind it under the lit bill of fare
          const B2 = -r.d + 0.03, a = X(u0, r.d), b = X(u1, r.d);
          if (r.kind === 'court') { const j = Math.round((m - 0.8) / ((w - 1.6) / 5) - 0.5); f.box('inn', a - 0.1, b + 0.1, y + 2.45, y + 3.05, -v1 - 0.1, -v0 + 0.1, g([rgb(146, 66, 50), rgb(190, 130, 60), rgb(120, 40, 40), rgb(74, 92, 70), rgb(60, 70, 92)][j] ?? d.band, 0.3), true), f.letters(`seoulstn_in_c${j + 1}`, X(m, v0), y + 2.6, 0.32, { col: rgb(224, 216, 200), d: -v0 + 0.11, t: 0.01, day: 0.5, night: 1.1 }); }
          for (let u = a + 0.15, s = (b - a - 0.3) / Math.max(1, Math.round((b - a) / 2.6)); u < b - 0.3; u += s) f.pic('menu', u + 0.05, u + s - 0.05, y + 1.75, y + 2.35, B2, 0.8, 2);
          bx(u0, u1, r.d - 0.65, r.d - 0.05, 0, 0.92, STEEL); for (let u = u0 + 0.5; u < u1 - 0.5; u += 1.3) bx(u, u + 0.55, r.d - 0.6, r.d - 0.15, 0.92, 1.25 + R() * 0.3, pick(R, [STEEL, DARK, rgb(120, 124, 126)]));
          for (let u = u0 + 0.25, q = 0; u < u1 - 0.2; u += 0.62, q++) { const p = V(u, r.d - 0.35, 1.5); if (q % 7 < 5) good(k, q % 3 === 1 ? 'bottle' : q % 3 ? 'cup' : 'tin', p, 0, R, pick(R, [rgb(150, 144, 132), rgb(110, 76, 50), rgb(70, 84, 72)])); } bx(u0, u1, r.d - 0.5, r.d - 0.08, 1.47, 1.5, WOOD);
          { const u = u0 + 1.1; bx(u - 0.4, u + 0.4, n - 0.2, n + 0.22, h, h + 0.42, STEEL, 0.14), bx(u - 0.42, u + 0.42, n - 0.22, n + 0.24, h + 0.42, h + 0.46, DARK, 0.1); for (const e of [-0.2, 0.2]) good(k, 'cup', V(u + e, n - 0.1, h + 0.46), 0, R, rgb(190, 184, 170)), good(k, 'cup', V(u + e, n + 0.08, h + 0.46), 0, R, rgb(190, 184, 170)); }
          if (r.kind !== 'court') for (let u = u0 + 0.5; u < u1; u += 1.1) { const p = V(u, n, 2.3); rod(k, 'inn', p, [p[0], y + H, p[2]], 0.008, g(DARK, 0.05), 3), turned(k, [p[0], p[1] - 0.15, p[2]], [[0.17, 0], [0.13, 0.08], [0.03, 0.16]], g(shade(d.band, 1.2), 0.2), 8), turned(k, [p[0], p[1] - 0.16, p[2]], [[0, 0], [0.1, 0.015], [0.11, 0.05]], I(rgb(255, 228, 178), 9, 1.8), 6); }
          if (r.kind !== 'bakery') f.box('pane', X(u0, n) + 0.1, X(m, n), y + h, y + h + 0.36, -v1 + 0.05, -v0 - 0.05, { col: [1, 1, 1], aux: [0.05, 0.8, 0] }); for (let u = u0 + 0.2; u < m - 0.2; u += 0.28) bx(u, u + 0.2, n - 0.15, n + 0.15, h, h + 0.08, pick(R, [rgb(196, 150, 90), rgb(206, 196, 170), rgb(150, 70, 54)]), 0.35);
        }
      } else if (what === 'table') {
        const q = V(m, n, 0), four = r.kind === 'court'; bx(u0, u1, v0, v1, h - 0.04, h, d.top, 0.24), bx(m - 0.04, m + 0.04, n - 0.04, n + 0.04, 0, h - 0.04, DARK, 0.1), bx(m - 0.22, m + 0.22, n - 0.2, n + 0.2, 0, 0.03, DARK, 0.1);
        for (const s of [-1, 1]) for (const e of four ? [-0.27, 0.27] : [0]) { const p = four ? V(m + e, n + s * 0.68, 0) : V(m + s * 0.68, n, 0), t = Math.atan2(q[0] - p[0], q[2] - p[2]), a = four ? yaw + (s > 0 ? 0 : Math.PI) : t; chair(k, p[0], y, p[2], a, d.seat); if (R() < 0.085) person(k, [p[0], y + 0.47, p[2]], a, R, true); }
        if (R() < 0.6) bx(m - 0.14, m + 0.1, n - 0.1, n + 0.1, h, h + 0.04, rgb(206, 200, 188), 0.3);
        if (r.kind === 'dine' || r.kind === 'cafe') { const p = V(m, n, 2.15); k.bar('inn', p, [p[0], y + H, p[2]], 0.012, 0.012, g(DARK)), k.box('inn', p[0], p[1] - 0.1, p[2], 0.14, 0.14, 0.14, 0.6, I(rgb(255, 222, 166), 9, 2)); }
      } else if (what === 'sofa') { // oak frames with dark cushions, two and two
        bx(u0, u1, v0, v1, 0.06, 0.16, WOOD); for (const u of [u0, m, u1]) bx(u - 0.03, u + 0.03, v0, v1, 0, 0.6, WOOD, 0.24); for (const q of [0.3, 0.44, 0.58]) bx(u0, u1, v1 - 0.05, v1, q, q + 0.05, WOOD, 0.24);
        for (const [a, b, c] of [[u0, m, rgb(70, 72, 78)], [m, u1, rgb(46, 66, 112)]] as [number, number, RGB][]) bx(a + 0.05, b - 0.05, v0 + 0.02, v1 - 0.08, 0.16, 0.42, c), bx(a + 0.05, b - 0.05, v1 - 0.24, v1 - 0.06, 0.42, 0.74, c); if (R() < 0.22) who(u0 + 0.45, n - 0.05, 0, true, 0.42);
      } else if (what === 'desk') {
        bx(u0, u1, v0, v1, h - 0.07, h, rgb(206, 206, 200), 0.3), bx(u0, u0 + 0.12, v0, v1, 0, h, rgb(206, 206, 200), 0.3); for (let u = u0 + 0.7; u < u1 - 0.3; u += 0.95) { const p = V(u, v1 + 0.35, 0); chair(k, p[0], y, p[2], yaw, rgb(150, 116, 78)); if (R() < 0.5) person(k, [p[0], y + 0.47, p[2]], yaw, R, true); }
      }
    }
    if (r.kind === 'forces' || r.kind === 'travel') for (let i = 0; i < 3; i++) { const u = X(w * (0.2 + i * 0.3), r.d); f.box('inn', u - 0.95, u + 0.95, y + 1.9, y + 2.95, -r.d, -r.d + 0.06, g(INK)), f.rect('face', u - 0.9, u + 0.9, y + 1.95, y + 2.9, -r.d + 0.07, sh([rgb(54, 110, 74), rgb(48, 78, 140), rgb(40, 46, 62)][i], 0.5, 0.8)); for (let j = 0; j < 4; j++) f.rect('face', u - 0.7, u + 0.3 - j * 0.15, y + 2.05 + j * 0.2, y + 2.13 + j * 0.2, -r.d + 0.075, sh(rgb(206, 208, 200), 0.5, 0.8)); }
    if (['gift', 'toys', 'goods', 'books', 'pharm', 'conv'].includes(r.kind)) for (let i = 0; i < 1; i++) who(w / 2 + (seed % 2 ? 0.9 : -1) * (0.3 + R() * 0.3), 1.2 + R() * (r.d - 4.4), R() * 6.28);
  });
  return f;
}
