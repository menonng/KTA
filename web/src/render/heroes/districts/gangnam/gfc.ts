// 강남금융타워 (docs/districts/gangnam.md 6), on 테헤란로 by 역삼역: a shaft of blue glass between pale stone piers, its corners cut,
// a roof of glass that leans in to a ridge with a spike at each end; a low house of granite round its foot with a glass drum at
// every corner, a glass pyramid over the way down to the arcade.
import { rgb, shade, type Kit, type V2, type V3 } from '../../kit';
import { apron, bench, bollards, frame, L, lobby, rect, side, skin, strip, topGear, tree, type Wall } from './parts';

const AX: V2 = [0.3545, 0.935], P = frame([9755.6, 6321.6], AX), S1 = 52, T1 = 73, GY = 14, H = 178, TOP = 204;
const GLASS = rgb(60, 86, 118), PIER = rgb(170, 172, 170), GRAN = rgb(150, 146, 138), W: Wall = { kind: 'h', glass: GLASS, metal: rgb(122, 140, 156), fl: 4.1 };
/** Where the pyramid stands, in the site's axes (places.ts keeps walkers off it). */
export const PYRAMID: [number, number, number] = [-10, 60, 4];
export function financeTower(k: Kit) {
  const c = 5, a0 = 5, a1 = S1 - 5, b0 = 6, b1 = T1 - 6, oct: V2[] = [P(a0, b0 + c), P(a0, b1 - c), P(a0 + c, b1), P(a1 - c, b1), P(a1, b1 - c), P(a1, b0 + c), P(a1 - c, b0), P(a0 + c, b0)];
  for (const f of k.faces(oct)) {
    const l = f.len;
    if (l < 9) { skin(f, 0, l, GY, H, { ...W, glass: shade(GLASS, 0.85) }); continue; }
    const n = Math.round(l / 6.4), w = l / n;
    for (let i = 0; i <= n; i++) { const u = Math.min(l - 0.55, Math.max(0.55, i * w)); f.box('stone', u - 0.55, u + 0.55, GY, H + 1.5, -0.2, 0.45, L(PIER, 1.1, 1.37)); }
    for (let i = 0; i < n; i++) skin(f, i * w + 0.55, (i + 1) * w - 0.55, GY, H, W);
    f.box('stone', 0, l, H, H + 1.5, -0.5, 0.3, L(PIER, 1.1, 0), true);
  }
  k.cap('conc', oct, H, L(rgb(112, 112, 108)));
  // the roof: glass leaning to a ridge, pale blades across it that shine after dark, a spike at each end
  const r0 = a0 + 2, r1 = a1 - 2, q0 = b0 + 2, q1 = b1 - 2, m = (r0 + r1) / 2, e0 = q0 + 13, e1 = q1 - 13, Y0 = H + 1.5, at = (s: number, t: number, y: number): V3 => { const p = P(s, t); return [p[0], y, p[1]]; };
  const planes: V3[][] = [[at(r0, q1, Y0), at(r0, q0, Y0), at(m, e0, TOP), at(m, e1, TOP)], [at(r1, q0, Y0), at(r1, q1, Y0), at(m, e1, TOP), at(m, e0, TOP)], [at(r0, q0, Y0), at(r1, q0, Y0), at(m, e0, TOP), at(m, e0, TOP)], [at(r1, q1, Y0), at(r0, q1, Y0), at(m, e1, TOP), at(m, e1, TOP)]];
  for (const [A, B, C, D] of planes) {
    const g = { col: shade(GLASS, 0.9), aux: [0.02, 0.02, -1] as V3 }; k.tri('glass', A, B, C, g, [[0, 0], [12, 0], [9, 6]]); if (D !== C && (D[0] !== C[0] || D[2] !== C[2])) k.tri('glass', A, C, D, g, [[0, 0], [9, 6], [3, 6]]);
    const mix = (p: V3, q: V3, t: number): V3 => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t + 0.12, p[2] + (q[2] - p[2]) * t];
    for (let i = 1; i < 8; i++) { const t = i / 8; k.bar('face', mix(A, D, t), mix(B, C, t), 0.5, 0.22, L(rgb(196, 204, 212), 0.1, 1.3)); }
  }
  for (const e of [e0, e1]) { const p = P(m, e); k.tube('metal', p[0], p[1], 0.9, TOP - 0.5, TOP + 2.5, L(rgb(170, 176, 182)), 10), k.tube('metal', p[0], p[1], 0.22, TOP + 2.5, TOP + 11, L(rgb(186, 190, 194)), 8); k.detail(() => k.quad('lamp', [p[0] - 0.2, TOP + 11, p[1]], [p[0] + 0.2, TOP + 11, p[1]], [p[0] + 0.2, TOP + 11.4, p[1]], [p[0] - 0.2, TOP + 11.4, p[1]], L(rgb(220, 70, 56)))); }
  k.bar('metal', at(m, e0, TOP), at(m, e1, TOP), 1.2, 0.5, L(rgb(170, 176, 182)));
  // the low house: granite in courses, halls behind tall glass, a drum of glass at every corner
  const low = rect(P, 0, S1, 0, T1);
  for (const f of k.faces(low)) {
    const w = side(P, f), l = f.len;
    for (const [u0, u1] of [[0, 7], [l - 7, l]]) f.rect('stone', u0, u1, 0, GY, 0, L(GRAN, 1.2, 0.6));
    f.box('stone', 0, l, GY - 2.4, GY, -0.6, 0.15, L(GRAN, 1.2, 0.6)); f.box('stone', 0, l, GY, GY + 0.9, -0.6, 0.15, L(shade(GRAN, 0.9), 1.2, 0), true);
    lobby(k, f.part(7, l - 7), { seed: 251 + Math.round(l), door: w === 'n', top: GY - 2.4, name: w === 'n' ? 'gn_gft' : undefined, sub: w === 'n' ? 'gn_gft2' : undefined, board: w === 'n', stone: GRAN });
    apron(k, f, 7, rgb(146, 142, 134), 0.6);
    if (w === 'n') { strip(k, f, 8, l * 0.36, 5, 6.6, 253, { trees: 3, th: 9 }), strip(k, f, l * 0.64, l - 14, 5, 6.6, 254, { trees: 2, th: 9 }); k.detail(() => { bench(k, f.xz(l * 0.4, 8), f.xz(l * 0.4 + 2.4, 8)); bollards(k, f.xz(l * 0.38, 9.4), f.xz(l * 0.62, 9.4), 8); }); }
    else if (w !== 's') strip(k, f, 8, l - 8, 5, 6.4, 255 + Math.round(l), { trees: 4, th: 8 });
  }
  k.cap('stone', low, GY + 0.9, L(rgb(124, 122, 116), 1.2, 1.2), false, [oct]);
  for (const [s, t] of [[0, 0], [0, T1], [S1, T1], [S1, 0]]) { const p = P(s, t); k.tube('glass', p[0], p[1], 5.6, 1, GY - 1, { col: rgb(70, 92, 104), aux: [0.03, 0.03, 2] }, 20); k.tube('stone', p[0], p[1], 5.8, 0, 1, L(GRAN, 1.2, 0), 20); k.tube('stone', p[0], p[1], 5.9, GY - 1, GY + 0.9, L(GRAN, 1.2, 0), 20); k.detail(() => { for (let i = 0; i < 20; i++) { const a = (i / 20) * 6.2832; k.box('metal', p[0] + Math.cos(a) * 5.62, 1, p[1] + Math.sin(a) * 5.62, 0.05, GY - 2, 0.05, -a, L(rgb(60, 64, 68))); } }); }
  // the steps of its south side, over the way in for cars
  for (const [s0, s1, t0, t1] of [[S1, S1 + 9, 22, 34], [S1, S1 + 14, 34, 46], [S1, S1 + 7, 46, 58]]) { const r = rect(P, s0, s1, t0, t1); for (const f of k.faces(r)) if (side(P, f) !== 'n') f.rect('stone', 0, f.len, 0, GY, 0, L(GRAN, 1.2, 0.6)), f.glass(1, f.len - 1, 5, GY - 2, 0.02, { nu: Math.max(1, Math.round(f.len / 2)), nv: 2, col: rgb(54, 66, 76) }); k.cap('conc', r, GY, L(rgb(120, 118, 112))); }
  // the pyramid of glass on the square
  { const [s, t, r] = PYRAMID, ap = at(s, t, 5.4), cs = [at(s - r, t - r, 0.5), at(s - r, t + r, 0.5), at(s + r, t + r, 0.5), at(s + r, t - r, 0.5)], pb = rect(P, s - r, s + r, t - r, t + r); k.block('stone', pb, 0, 0.5, L(GRAN, 1.2, 0)); for (let i = 0; i < 4; i++) { const A = cs[i], B = cs[(i + 1) % 4]; k.tri('glass', B, A, ap, { col: rgb(96, 128, 136), aux: [0.03, 0.03, 3] }, [[0, 0], [4, 0], [2, 3]]); k.detail(() => k.bar('metal', A, ap, 0.1, 0.1, L(rgb(196, 198, 198)))); } }
  topGear(k, rect(P, m - 6, m + 6, e0 + 2, e1 - 2), H, 259, { h: 6 });
  void tree;
}
