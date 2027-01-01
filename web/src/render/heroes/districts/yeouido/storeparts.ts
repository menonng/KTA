// What the department store's parts share: colours, its plan, its four kinds of wall coordinate.
import { rgb, type Face, type Kit, type Look, type RGB, type V2, type V3 } from '../../kit';
import { L, Plan } from './parts';
import { E, O, V0, V1, W0, W1, X0, X1 } from './storeplan';

export const RED = rgb(172, 44, 34), WHITE = rgb(190, 193, 194), PALE = rgb(178, 181, 183), GREY = rgb(150, 154, 158), SLAT = rgb(206, 209, 210), DARK = rgb(52, 56, 60), FRAME = rgb(120, 126, 130), CREAM = rgb(214, 196, 152), BALC = rgb(214, 212, 206);
export const plan = (k: Kit) => new Plan(k, O, E);
/** A stretch of wall: its face and where v (or u on the ends) falls on it. */
export interface Side { f: Face; s: (q: number) => number; /** +1 when s grows with v. */ d: 1 | -1 }
export const front = (p: Plan): Side => ({ f: p.face(W0, V0, W0, V1), s: (v) => v - V0, d: 1 });
export const rear = (p: Plan): Side => ({ f: p.face(X1, V1, X1, V0), s: (v) => V1 - v, d: -1 });
export const ends = (p: Plan): [Face, Face, Face, Face] => [p.face(W0, V1, W1, V1), p.face(X0, V1, X1, V1), p.face(W1, V0, W0, V0), p.face(X1, V0, X0, V0)];
/** Plain: no pattern of floor, wall or ceiling on it (mats.ts tells them by the UVs, and metres of the map would count as one). */
export const NONE: [V2, V2, V2, V2] = [[0, 0], [0, 0], [0, 0], [0, 0]];
export const qd = (k: Kit, a: V3, b: V3, c: V3, d: V3, l: Look) => k.quad('inn', a, b, c, d, l, NONE);
/** A box on a wall's face, indoors and plain on all its sides (Face.box gives its flanks metres of the map, which mats.ts can take for boards). */
export function fbox(f: Face, u0: number, u1: number, y0: number, y1: number, d0: number, d1: number, l: Look, back = false) {
  const k = f.k, P = (u: number, y: number, d: number) => f.at(u, y, d);
  qd(k, P(u0, y0, d1), P(u1, y0, d1), P(u1, y1, d1), P(u0, y1, d1), l), qd(k, P(u0, y0, d0), P(u0, y0, d1), P(u0, y1, d1), P(u0, y1, d0), l), qd(k, P(u1, y0, d1), P(u1, y0, d0), P(u1, y1, d0), P(u1, y1, d1), l), qd(k, P(u0, y1, d1), P(u1, y1, d1), P(u1, y1, d0), P(u0, y1, d0), l), qd(k, P(u0, y0, d0), P(u1, y0, d0), P(u1, y0, d1), P(u0, y0, d1), l);
  if (back) qd(k, P(u1, y0, d0), P(u0, y0, d0), P(u0, y1, d0), P(u1, y1, d0), l);
}
/** An upright round thing indoors. */
export const drum = (k: Kit, x: number, z: number, r: number, y0: number, y1: number, l: Look, n = 12) => { const q = Array.from({ length: n }, (_, i): V2 => [x + Math.cos((i / n) * 6.28319) * r, z + Math.sin((i / n) * 6.28319) * r]); k.ring('inn', q, y0, y1, l), k.cap('inn', q, y1, l); };
/** A quad that faces n, whichever way its corners were given. */
export function q3(k: Kit, m: Parameters<Kit['quad']>[0], a: V3, b: V3, c: V3, d: V3, n: V3, l: Look, uv: [V2, V2, V2, V2] | undefined = m === 'inn' ? NONE : undefined) {
  const e = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], f = [d[0] - b[0], d[1] - b[1], d[2] - b[2]];
  const s = (e[1] * f[2] - e[2] * f[1]) * n[0] + (e[2] * f[0] - e[0] * f[2]) * n[1] + (e[0] * f[1] - e[1] * f[0]) * n[2];
  if (s > 0) k.quad(m, a, b, c, d, l, uv);
  else k.quad(m, d, c, b, a, l, uv && [uv[3], uv[2], uv[1], uv[0]]);
}
/** The same seen from both sides. */
export const both = (k: Kit, m: Parameters<Kit['quad']>[0], a: V3, b: V3, c: V3, d: V3, l: Look) => { k.quad(m, a, b, c, d, l), k.quad(m, d, c, b, a, l); };
/** A round bar of six sides between any two points. */
export function rod(k: Kit, a: V3, b: V3, r: number, l: Look, n = 6) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], q = Math.hypot(d[0], d[1], d[2]), t = d.map((v) => v / q), o = Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
  const c = (x: number[], y: number[]) => [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]], s0 = c(t, o), m = Math.hypot(...(s0 as V3)), s = s0.map((v) => v / m), u = c(s, t);
  const N = (i: number): V3 => { const w = (i / n) * 6.28319; return [s[0] * Math.cos(w) + u[0] * Math.sin(w), s[1] * Math.cos(w) + u[1] * Math.sin(w), s[2] * Math.cos(w) + u[2] * Math.sin(w)]; };
  const P = (p: V3, v: V3): V3 => [p[0] + v[0] * r, p[1] + v[1] * r, p[2] + v[2] * r];
  for (let i = 0; i < n; i++) { const g = N(i), h = N(i + 1); k.tri('metal', P(a, h), P(a, g), P(b, g), l, undefined, [h, g, g]), k.tri('metal', P(a, h), P(b, g), P(b, h), l, undefined, [h, g, h]); }
}
/** A rail of glass on posts along points at height y. */
export function glassRail(k: Kit, pts: V3[], h = 1.1, col: RGB = rgb(150, 156, 158), gap = 1.5) {
  k.detail(() => {
    for (let i = 0; i + 1 < pts.length; i++) {
      const a = pts[i], b = pts[i + 1], up = (p: V3, y: number): V3 => [p[0], p[1] + y, p[2]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / gap));
      both(k, 'pane', up(a, 0.06), up(b, 0.06), up(b, h - 0.04), up(a, h - 0.04), { col: [1, 1, 1], aux: [0.12, 1, 0] });
      k.bar('metal', up(a, h), up(b, h), 0.06, 0.05, L(col));
      for (let j = 0; j <= n; j++) { const t = j / n, x = a[0] + (b[0] - a[0]) * t, z = a[2] + (b[2] - a[2]) * t, y = a[1] + (b[1] - a[1]) * t; k.bar('metal', [x, y, z], [x, y + h, z], 0.045, 0.045, L(col)); }
    }
  });
}
