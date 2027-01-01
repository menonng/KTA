// The university hospital in 신촌동: its plan, and the walls all its buildings share (docs/districts/sinchon.md section 7).
import { Face, rgb, shade, type Hole, type Kit, type Look, type RGB, type V2, type V3 } from '../../kit';
import { T } from './hospland';

export const L = (col: RGB, x = 0, y = 0, z = 0): Look => ({ col, aux: [x, y, z] });
/** Cream metal panels, their shaded sides, tinted glass, the dark louvres of its plant rooms, brushed steel columns. */
export const CREAM = rgb(182, 182, 177), SHADE = rgb(150, 151, 146), PANE = rgb(86, 110, 122), LOUVRE = rgb(44, 48, 52), STEEL = rgb(146, 150, 152), DARK = rgb(40, 43, 46);
export const PANEL = L(CREAM, 1.5, 0.75);
/** The main building's own axes: u from the map's western corner north-east along the back, v south-east to 성산로. */
export const P = (u: number, v: number): V2 => [1283.6 + 0.7375 * u + 0.675 * v, -559.6 - 0.675 * u + 0.7375 * v];
/** The head of the podium's wall, the underside of the wards, their storeys, the head of the tower (m over 성산로). */
export const POD = 21.4, WARD = 28, FL = 4, WARDS = 13, TOP = 90.5;

/** Points along a bend: from `a`, its course turning from h0 to h1 (degrees, 0 east, 90 south) over `len` m. */
export function bend(a: V2, h0: number, h1: number, len: number, n: number): V2[] {
  const r: V2[] = [a];
  for (let i = 0; i < n; i++) { const w = ((h0 + ((h1 - h0) * (i + 0.5)) / n) * Math.PI) / 180, p = r[i]; r.push([p[0] + (Math.cos(w) * len) / n, p[1] + (Math.sin(w) * len) / n]); }
  return r;
}
/** Walls along points, each with how far along the whole it starts. `a` must be on the left seen from outside. */
export function run(k: Kit, p: V2[]): [Face, number][] {
  let s = 0;
  return p.slice(1).map((q, i) => { const f = new Face(k, p[i], q), o: [Face, number] = [f, s]; s += f.len; return o; });
}
/** A band of windows let into a wall all along it, with its sill and head; the glass `deep` back. */
export function ribbon(k: Kit, f: Face, u0: number, u1: number, y0: number, y1: number, o: { deep?: number; pane?: number; col?: RGB; use?: number; d?: number; s?: Look } = {}) {
  const r = o.deep ?? 0.18, d = o.d ?? 0, n = Math.max(1, Math.round((u1 - u0) / (o.pane ?? 1.2))), l = o.s ?? L(SHADE);
  f.glass(u0, u1, y0, y1, d - r, { nu: n, nv: 1, col: o.col ?? PANE, line: 0.035, use: o.use ?? 1 });
  k.quad('metal', f.at(u0, y0, d), f.at(u1, y0, d), f.at(u1, y0, d - r), f.at(u0, y0, d - r), l), k.quad('metal', f.at(u0, y1, d - r), f.at(u1, y1, d - r), f.at(u1, y1, d), f.at(u0, y1, d), l);
  // each pane's small lower casement, as they open
  k.detail(() => { const w = (u1 - u0) / n; for (let i = 0; i < n; i++) if (i % 3 !== 1) { const a = u0 + i * w; f.box('metal', a + 0.05, a + w - 0.05, y0 + (y1 - y0) * 0.3, y0 + (y1 - y0) * 0.3 + 0.05, d - r, d - r + 0.05, L(rgb(168, 171, 170))); } });
}
/** Dark louvres, upright mullions before them. */
export function louvres(k: Kit, f: Face, u0: number, u1: number, y0: number, y1: number, d = -0.2, step = 1.5) {
  f.rect('metal', u0, u1, y0, y1, d, L(LOUVRE, 0, 0.16));
  k.detail(() => { const n = Math.max(1, Math.round((u1 - u0) / step)); for (let i = 0; i <= n; i++) { const u = u0 + ((u1 - u0) * i) / n; f.box('metal', u - 0.04, u + 0.04, y0, y1, d, d + 0.12, L(rgb(62, 66, 70))); } });
}
/** The lowest ground along a wall. */
export const foot = (f: Face, G = T) => { let m = Infinity; for (let i = 0; i <= 8; i++) { const p = f.xz((i * f.len) / 8, 0.3); m = Math.min(m, G(p[0], p[1])); } return m; };
export const gr = (f: Face, u: number, d = 0.3, G = T) => { const p = f.xz(u, d); return G(p[0], p[1]); };
/** Holes cut in a wall, glazed, with sills. */
export function holes(k: Kit, f: Face, m: 'metal' | 'stone' | 'conc' | 'brick', h: Hole[], o: { deep?: number; nu?: number; nv?: number; col?: RGB; use?: number; s?: Look; line?: number }) {
  for (const q of h) { f.glass(q.u0, q.u1, q.y0, q.y1, -(o.deep ?? 0.24), { nu: o.nu ?? 1, nv: o.nv ?? 1, col: o.col ?? PANE, line: o.line ?? 0.04, use: o.use ?? 0 }); k.detail(() => { f.reveal(m, q, o.deep ?? 0.24, o.s ?? L(SHADE)), f.box('metal', q.u0 - 0.05, q.u1 + 0.05, q.y0 - 0.06, q.y0, -0.1, 0.07, L(rgb(140, 142, 140))); }); }
}
/** A round steel-clad column with the rings of its joints, lit at its foot. */
export function column(k: Kit, x: number, z: number, r: number, y0: number, y1: number, col: RGB = STEEL) {
  k.tube('metal', x, z, r, y0, y1, L(col, 0, 1.8), 16);
  k.detail(() => { k.tube('metal', x, z, r + 0.05, y0, y0 + 0.25, L(shade(col, 0.6)), 16); for (let y = y0 + 1.8; y < y1; y += 1.8) k.tube('metal', x, z, r + 0.012, y - 0.02, y + 0.02, L(shade(col, 0.55)), 16); });
}
export const at3 = (p: V2, y: number): V3 => [p[0], y, p[1]];
