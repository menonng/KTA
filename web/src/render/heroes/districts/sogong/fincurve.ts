// 남대문로: the glass house that runs to a round end at 한국은행's crossing (1965, done up in 2021, 13 storeys, 53 m): pale blue sheets in level bands over
// two tall storeys of black granite (docs/districts/sogong.md section 8).
import { Face, rgb, rng, type Kit, type V2 } from '../../kit';
import { pad, top } from '../yeouido/blocks';
import { DARK, L, STEEL } from '../yeouido/parts';
import { camera, hall, racks } from '../yeouido/street';
import { downlights, rows, seq, shopFront, slats } from '../jongno/downtown';
import { CURVE_ON } from './pavements';

const BLACK = L(rgb(40, 41, 44), 1.2, 0.8), ICE = rgb(84, 118, 136), PALE = rgb(132, 158, 170), DIM = rgb(48, 74, 92), LINE = L(rgb(176, 184, 186));
/** From the north end down 소공로's side, round the tip, up 남대문로's side; the last is the back along the lane. */
const R: V2[] = [[4878.5, -593], [4906, -555], [4907.8, -553.6], [4910.6, -552.7], [4913.2, -552.7], [4915.9, -553.6], [4918.1, -555], [4919.2, -556.1], [4927.6, -572.8], [4881.1, -598.5]];

export function financeCurve(k: Kit) {
  const Y0 = 10.2, N = 12, FH = (53.2 - Y0) / N, rnd = rng(6), E = (i: number) => new Face(k, R[i], R[(i + 1) % R.length]);
  R.forEach((_, i) => {
    const f = E(i), nu = Math.max(1, Math.round(f.len / 1.35)), back = i === 8, w = f.len / nu;
    if (back) { f.rect('metal', 0, f.len, Y0, 53.2, 0, L(rgb(120, 128, 132), 1.35, FH)); for (let j = 0; j < N; j++) f.glass(3, f.len - 3, Y0 + j * FH + 1, Y0 + j * FH + 2.8, 0.02, { nu: nu - 4, nv: 1, col: DIM, line: 0.05 }); k.detail(() => { for (let j = 0; j < N; j++) f.frame({ u0: 3, u1: f.len - 3, y0: Y0 + j * FH + 1, y1: Y0 + j * FH + 2.8 }, 0.02, 0.08, 0.08, LINE); }); return; }
    // each storey: a clear strip, over it a strip of printed glass, lines of pale metal between; some panes stand out paler, some darker
    for (let j = 0; j < N; j++) { const y = Y0 + j * FH; f.glass(0, f.len, y, y + 2.1, 0, { nu, nv: 1, col: ICE, line: 0.025 }), f.glass(0, f.len, y + 2.1, y + FH, 0, { nu, nv: 1, col: PALE, line: 0.02, use: -1 }); if (f.len > 9) for (let q = 0; q < nu; q++) { const r = rnd(); if (r < 0.34) f.glass(q * w + 0.03, (q + 1) * w - 0.03, y + 0.05, y + (r < 0.12 ? FH : 2.05), 0.02, { nu: 1, nv: 1, col: r < 0.17 ? rgb(150, 172, 176) : DIM, line: 0.01 }); } }
    rows(f, -0.05, f.len + 0.05, seq(Y0, N + 1, FH), 0.1, 0, 0.16, LINE), k.detail(() => { rows(f, 0, f.len, seq(Y0 + 2.06, N, FH), 0.06, 0, 0.1, LINE), slats(f, 0, nu, w, 0.04, Y0, 53.2, 0, 0.07, L(rgb(150, 164, 170))); });
  });
  top(k, R, 54, 1.9, rgb(150, 156, 158)); for (const f of k.faces(R)) f.rect('metal', 0, f.len, 53.2, 54, 0.05, L(rgb(150, 158, 160), 1.35, 0)); pad(k, [4911, -571.5], 5, 54.4, 0.5);
  k.box('metal', 4896, 52.1, -584, 6.5, 4.6, 3.4, -0.5, L(rgb(140, 146, 148), 1.3, 0.3)); k.detail(() => { for (let i = 0; i < 4; i++) k.box('metal', 4903 + i * 2.6, 52.3, -579.4 + i * 1.5, 1, 1.7, 1.2, -0.5, L(rgb(178, 180, 178), 0.16, 0)); });
  // ---- the foot: piers of polished black granite 5.9 m apart, one sheet of glass from the pavement to the cornice with a white rail across it
  const W = E(0), S = E(7), B = E(8), tip = [1, 2, 3, 4, 5, 6].map(E), sheet = (f: Face, a: number, b: number, kind: 'hall' | 'cafe' | 'shop', seed: number, doors: number[] = []) => {
    kind === 'hall' ? hall(f, a, b, 0.05, 5.5, { d: -0.45, deep: 7, seed, doors, wall: rgb(150, 142, 128), ceil: rgb(176, 170, 158), lights: 'discs', lifts: 2, people: 3, desk: a + 4.5, gates: 0 }) : shopFront(f, a, b, 0.05, 5.5, -0.45, kind === 'cafe' ? ['cafe', 'bakery'] : ['clothes', 'bank'], seed, { doors, col: rgb(40, 42, 46), step: 1.4, tint: rgb(150, 136, 116) });
    f.glass(a, b, 5.9, 9, -0.45, { nu: Math.max(1, Math.round((b - a) / 1.45)), nv: 1, col: rgb(72, 92, 100), line: 0.04, use: 2 }), f.box('metal', a, b, 5.5, 5.9, -0.5, -0.1, L(rgb(200, 202, 200)), true);
  };
  const piers = (f: Face, n: number, kinds: readonly ('hall' | 'cafe' | 'shop')[], doors: Record<number, number[]>) => { const w = f.len / n; for (let i = 0; i <= n; i++) f.box('stone', Math.max(0, i * w - 0.5), Math.min(f.len, i * w + 0.5), -1.5, 9, -0.6, 0.02, BLACK); for (let i = 0; i < n; i++) sheet(f, i * w + (i ? 0.5 : 0.5), (i + 1) * w - 0.5, kinds[i % kinds.length], 20 + i, (doors[i] ?? []).map((u) => i * w + u)); };
  piers(W, 8, ['shop', 'hall', 'cafe', 'cafe', 'cafe', 'cafe', 'cafe', 'cafe'], { 1: [2.4], 4: [1.9], 7: [1.9] }), piers(S, 3, ['cafe', 'cafe', 'shop'], { 1: [2], 2: [2] });
  tip.forEach((f, i) => { f.pane(0, f.len, 0.3, 5.5, -0.25, 0.14, 1.2), f.glass(0, f.len, 5.9, 9, -0.25, { nu: 1, nv: 1, col: rgb(72, 92, 100), line: 0.04, use: 2 }), f.box('metal', 0, f.len, 5.5, 5.9, -0.3, 0, L(rgb(200, 202, 200)), true), f.box('stone', 0, f.len, -1.5, 0.3, -0.5, 0, BLACK); f.rect('inn', -0.5, f.len + 0.5, 0.2, 9, -5, { col: rgb(120, 104, 84), aux: [0.1, 5, 1] }); k.detail(() => f.box('metal', -0.03, 0.03, 0.3, 9, -0.3, -0.18, L(DARK))); if (i === 2) downlights(f, 0, f.len, -3.5, -0.6, 9, 2, 2); });
  for (const [y, dn, c] of [[0.3, false, rgb(150, 142, 128)], [5.5, true, rgb(176, 170, 158)]] as const) k.cap('inn', R.slice(1, 8), y, { col: c, aux: [0.1, 2, 1] }, dn);
  for (const f of [W, S, ...tip]) f.rect('stone', 0, f.len, -1.6, 0.05, 0, BLACK), f.box('metal', -0.04, f.len + 0.04, 9, Y0, -0.5, 0.35, L(rgb(44, 46, 50), 1.5, 0), true), k.detail(() => f.box('metal', 0, f.len, 9.5, 9.58, 0.35, 0.4, LINE));
  B.rect('stone', 0, B.len, -2, Y0, 0, BLACK), E(9).rect('stone', 0, E(9).len, -2, Y0, 0, BLACK);
  k.detail(() => { for (const [u, w, h] of [[4, 2, 2.3], [12, 5.2, 3], [24, 1.1, 2.2], [34, 3.4, 2.6], [44, 2.2, 2.4]]) B.box('metal', u, u + w, 0, h, 0, 0.07, L(rgb(96, 100, 102), 0, w > 3 ? 0.12 : 0), true); for (const u of [9.5, 20, 31]) B.box('metal', u, u + 1.8, 4, 5, 0, 0.1, L(rgb(70, 74, 76), 0, 0.1), true); for (const f of [W, S]) for (let u = 3; u < f.len; u += 5.9) f.wash(u - 2, u + 2, 0.2, 5, 0.03, rgb(36, 32, 26)); camera(W, 6.4, 8.6, 0.02), camera(S, 1, 8.6, 0.02), camera(B, 10.8, 4.6, 0.02); racks(k, [4882, -586], [4884.1, -583.1], 4); });
  W.letters('sogong_fin', 8.8, 9.28, 0.62, { col: rgb(206, 208, 206), d: 0.36, t: 0.08, night: 1.3 }), S.letters('sogong_grill', 9.3, 5.52, 0.34, { col: rgb(60, 52, 44), side: rgb(40, 36, 30), d: -0.08, t: 0.03, night: 0.6 }), W.letters('sogong_grill', 41, 5.52, 0.34, { col: rgb(60, 52, 44), side: rgb(40, 36, 30), d: -0.08, t: 0.03, night: 0.6 }), void STEEL, void CURVE_ON;
}
