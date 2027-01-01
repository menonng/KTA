// The garden on the mall's roof, between the hotel and the long hall over the lane: walks of brown brick, beds in curved kerbs, a round
// one in rings at its western end, frames of timber slats at the eastern (laid out from the satellite picture; docs/districts/ydp.md).
import { Face, rgb, shade, type Kit, type V2 } from '../../kit';
import { tree } from '../yeouido/blocks';
import { Plan } from '../yeouido/parts';
import { L, STEEL } from './parts';

const Y = 18, BRICK = rgb(132, 102, 84), KERB = rgb(168, 160, 148);

export function mallGarden(k: Kit) {
  const p = new Plan(k, [-1917.1, 4446.4], [-1839.1, 4415.2]), U = 84, V = 15.5;
  k.cap('brick', p.rect(0, U, 0, V), Y + 0.05, L(BRICK, 0.2, 0.1, 2)), k.ring('stone', p.rect(0, U, 0, V), Y, Y + 0.05, L(KERB));
  // the white walk along the northern edge, its rail of glass
  k.cap('stone', p.rect(0, U, 0, 1.6), Y + 0.07, L(KERB, 0.9, 0.9));
  k.detail(() => { const f = new Face(k, p.xz(U, 0), p.xz(0, 0)); for (const s of [f, new Face(k, p.xz(0, 0), p.xz(U, 0))]) s.pane(0, s.len, Y + 0.1, Y + 1.2, 0.02, 0.05, 1); f.box('metal', 0, f.len, Y + 1.2, Y + 1.26, -0.04, 0.04, L(STEEL), true); for (let u = 0; u <= f.len; u += 2.1) f.box('metal', u - 0.03, u + 0.03, Y, Y + 1.2, -0.03, 0.03, L(STEEL), true); });
  /** A raised bed of any outline: kerb, soil, shrubs inside it. */
  const bed = (pts: V2[], h: number, seed: number, n: number, c: V2, a: number, b: number) => {
    k.ring('stone', pts, Y, Y + h, L(KERB, 0.9, 0)), k.cap('conc', pts, Y + h - 0.04, L(rgb(84, 76, 52)));
    const ring = [...pts, pts[0]]; for (let i = 0; i + 1 < ring.length; i++) k.bar('stone', [ring[i][0], Y + h, ring[i][1]], [ring[i + 1][0], Y + h, ring[i + 1][1]], 0.34, 0.1, L(shade(KERB, 1.06)));
    k.detail(() => { for (let i = 0; i < n; i++) { const t = i * 2.4 + seed, q = Math.sqrt((i + 0.5) / n) * 0.78, s = p.xz(c[0] + Math.cos(t) * a * q, c[1] + Math.sin(t) * b * q); k.shrub(s[0], Y + h - 0.1, s[1], 0.5 + 0.22 * ((i * 7) % 3), seed * 41 + i); } });
  };
  const oval = (u: number, v: number, a: number, b: number, n = 22, w = 0): V2[] => Array.from({ length: n }, (_, i) => { const t = (i / n) * 6.2832, r = 1 + w * Math.sin(t * 3 + u); return p.xz(u + Math.cos(t) * a * r, v + Math.sin(t) * b * r); });
  // the rings: a walk, a low wall round it, the bed in the middle
  const C: V2 = [22.5, 8.4], ringOf = (r0: number, r1: number, y: number, c: L0) => { const a = oval(C[0], C[1], r1, r1 * 0.86, 32), b = oval(C[0], C[1], r0, r0 * 0.86, 32); k.cap('stone', a, y, c, false, [b]), k.ring('stone', a, Y, y, c), k.ring('stone', [...b].reverse(), Y, y, c); };
  ringOf(7.2, 7.9, Y + 0.45, L(KERB, 0.9, 0)), ringOf(5.4, 6.1, Y + 0.45, L(KERB, 0.9, 0)), bed(oval(C[0], C[1], 4, 3.5, 26), 0.55, 3, 16, C, 4, 3.5);
  for (const [u, v, a, b, s, n] of [[7, 9.5, 4.2, 4.3, 5, 14], [37, 5.6, 5.4, 2.6, 7, 14], [40, 12.4, 6.2, 2, 9, 13], [52, 6, 6.2, 2.8, 11, 16], [56, 12.4, 5.6, 2, 13, 12], [65.6, 6.6, 3.6, 2.9, 15, 9]] as const) bed(oval(u, v, a, b, 20, 0.08), 0.5, s, n, [u, v], a, b);
  for (const [u, v, h, s] of [[6, 8, 4.6, 1], [22.5, 8.4, 5.2, 2], [35, 5.4, 4.4, 3], [41.6, 12.2, 4.2, 4], [50.4, 6, 4.8, 5], [54.6, 5.4, 4.2, 6], [57, 12.4, 4.4, 7], [65.6, 6.6, 4.6, 8]] as const) { const q = p.xz(u, v); tree(k, q[0], q[1], h, 20 + s, { y: Y + 0.4 }); }
  // the timber frames
  const T = L(rgb(128, 96, 70)); for (let i = 0; i < 3; i++) { const u = 71.4 + i * 4.2; for (const v of [3, 13]) for (const e of [0, 2.6]) { const q = p.xz(u + e, v); k.box('metal', q[0], Y, q[1], 0.08, 2.7, 0.08, p.yaw, T); } for (const e of [0, 2.6]) k.bar('metal', p.p(u + e, Y + 2.75, 2.7), p.p(u + e, Y + 2.75, 13.3), 0.12, 0.2, T); k.detail(() => { for (let v = 3; v < 13.3; v += 0.62) k.bar('metal', p.p(u - 0.3, Y + 2.9, v), p.p(u + 2.9, Y + 2.9, v), 0.07, 0.14, T); }); }
  k.detail(() => { for (const [u, v] of [[72.7, 5], [72.7, 10], [76.9, 7], [30.6, 9], [46, 9.2]]) { const q = p.xz(u, v); k.box('metal', q[0], Y + 0.4, q[1], 0.25, 0.07, 0.95, p.yaw, T), k.box('metal', q[0], Y, q[1], 0.2, 0.4, 0.7, p.yaw, L(rgb(60, 60, 62))); } for (const [u, v] of [[14, 2.4], [31, 2.4], [46, 9.6], [61, 2.6]]) { const q = p.xz(u, v); k.tube('metal', q[0], q[1], 0.06, Y, Y + 3.2, L(rgb(84, 88, 90)), 8), k.box('lamp', q[0], Y + 3.2, q[1], 0.16, 0.22, 0.16, p.yaw, L(rgb(255, 236, 206))); } });
}
type L0 = ReturnType<typeof L>;
