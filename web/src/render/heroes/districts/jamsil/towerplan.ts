// The tower's shape as numbers (no drawing here: the walker's first script may read it too): the outlines of towershape.ts, which
// are the building parts of OpenStreetMap at eight heights, joined up the tower by a curve that overshoots nowhere.
import { AX, BX, MID, RS as RS0, YS as YS0 } from './towershape';

// Two things the mapped parts do not have, taken from photographs (docs/districts/jamsil.md). The storeys 1 to 42 are one part there,
// a prism 170 m tall; the tower swells from the pavement to about a fifth of its height and narrows from there on. And the two
// corners with the seam are drawn to a point; they are round like the other two, a little prouder only.
const PROW = 0.3, FOOT: [number, number][] = [[0, 0.93], [45, 0.985], [100, 1]];
const soft = (r: number[]) => r.map((v, i) => { const d = Math.min(i % 36, 36 - (i % 36)); if (d > 9) return v; const round = r[(i + 18) % 72]; return round + PROW * (v - round); });
const YS = [...FOOT.map(([y]) => y), ...YS0.slice(1)], RS = [...FOOT.map(([, k]) => soft(RS0[0]).map((v) => v * k)), ...RS0.slice(1).map(soft)];

export type P2 = [number, number];
/** a along the seam (towards the east-south-east corner), b across it: a point of the map. */
export const uv = (a: number, b: number): P2 => [MID[0] + AX[0] * a + BX[0] * b, MID[1] + AX[1] * a + BX[1] * b];
export const H = 554.5, TOP = 487, LAN = 520, FH = 4.06, LOBBY = 14;
/** Slopes at the knots for a curve through them that stays between neighbours (Fritsch and Carlson). */
function slopes(x: number[], y: number[]) {
  const n = x.length, d = Array.from({ length: n - 1 }, (_, i) => (y[i + 1] - y[i]) / (x[i + 1] - x[i])), m = new Array<number>(n);
  m[0] = d[0], m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]);
  return m;
}
const MS = RS[0].map((_, i) => slopes(YS, RS.map((r) => r[i])));
/** How far the outer line is from the middle at height y, in direction i (of 72, five degrees apart from the seam's axis). */
export function rad(y: number, i: number) {
  const q = Math.max(0, Math.min(TOP, y)); let k = 0;
  while (k < YS.length - 2 && q > YS[k + 1]) k++;
  const h = YS[k + 1] - YS[k], t = (q - YS[k]) / h, a = RS[k][i], b = RS[k + 1][i], m = MS[i];
  return (2 * t ** 3 - 3 * t * t + 1) * a + (t ** 3 - 2 * t * t + t) * h * m[k] + (-2 * t ** 3 + 3 * t * t) * b + (t ** 3 - t * t) * h * m[k + 1];
}
/** The seam's slot at a height: half its width, how deep it is cut in from the corner (as the parts have it at 0, 170, 202, 320, 344, 433 and 487 m). */
const SL: [number, number, number][] = [[0, 1.6, 2], [170, 2.4, 4.3], [202, 2.7, 3.9], [320, 3.6, 4.2], [344, 3.8, 4.1], [433, 4.6, 4.6], [487, 5, 4.8]];
export function slot(y: number): P2 {
  let k = 0; while (k < SL.length - 2 && y > SL[k + 1][0]) k++;
  const t = Math.max(0, Math.min(1, (y - SL[k][0]) / (SL[k + 1][0] - SL[k][0])));
  return [SL[k][1] + (SL[k + 1][1] - SL[k][1]) * t, SL[k][2] + (SL[k + 1][2] - SL[k][2]) * t];
}
/** Where the seam is closed by a bay of glass (the storeys one looks out from: the part of the 118th storey has it so). */
export const BAY: P2 = [462, 480];
export type Pt = { a: number; b: number; k: 0 | 1 | 2 };
/** The outline at a height, so that walls built along it look out (k: what the piece from this point on is: 0 the wall, 1 a seam's
 *  side, 2 its back). */
export function ring(y: number): Pt[] {
  const at = (i: number): P2 => { const r = rad(y, i), t = (i * Math.PI) / 36; return [r * Math.cos(t), r * Math.sin(t)]; };
  if (y > BAY[0] && y < BAY[1]) return Array.from({ length: 72 }, (_, j) => { const [a, b] = at((72 - j) % 72); return { a, b, k: 0 as const }; });
  const [hw, d] = slot(y), out: Pt[] = [];
  // (the half with b below 0 first, from the corner in the east to the one in the west, then back along the other)
  for (const sg of [-1, 1]) {
    const tipA = sg < 0 ? rad(y, 0) : -rad(y, 36), tipB = sg < 0 ? -rad(y, 36) : rad(y, 0);
    const pts: P2[] = [];
    for (let j = 1; j < 36; j++) { const p = at(sg < 0 ? 72 - j : 36 - j); if (Math.abs(p[1]) > hw + 0.25) pts.push(p); }
    const edge = (tip: number, p: P2): P2 => [tip - (tip - p[0]) * (hw / Math.abs(p[1])), Math.sign(p[1]) * hw];
    const e0 = edge(tipA, pts[0]), e1 = edge(tipB, pts[pts.length - 1]);
    out.push({ a: e0[0], b: e0[1], k: 0 }); for (const p of pts) out.push({ a: p[0], b: p[1], k: 0 });
    const back = tipB - Math.sign(tipB) * d, deep = Math.abs(back) < Math.abs(e1[0]);
    out.push({ a: e1[0], b: e1[1], k: deep ? 1 : 2 });
    if (deep) out.push({ a: back, b: e1[1], k: 2 }, { a: back, b: -e1[1], k: 1 });
  }
  return out;
}
