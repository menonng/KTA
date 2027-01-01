// 연희동: the house under the folded zinc roof. Measured on the 360° walk of 2025-06-13 (docs/districts/yeonnam.md): strip by strip on
// 4110506522609498, the storeys on 2573249566354734, the lane side and the roof's fold on v-k5's picture 30 m up the street.
import { Face, rgb, rng, shade, type Hole, type Kit, type RGB, type V2, type V3 } from '../../kit';
import { fitOut } from '../../trades';
import { bike, camera, coping, door, grille, meters, notice, number, pipe, pot, roofKit, unit, win } from '../itaewon/extras';
import { salon } from '../itaewon/rooms';
import { L, rail } from './parts';

/**
 * Cars stand under it; over them a screen of dark stone two storeys high, eight upright strips of green glass let into it and going on round
 * the lane side; above that on the right a stone box with two long slots, on the left a wooden balcony; and over all a grey standing-seam
 * roof folded from the screen's head up to a flat brow that hangs over the street. Behind, two storeys more in grey tile with a glass room on top.
 */
export function zincFold(k: Kit) {
  const N0: V2 = [-802.5, -470.15], S0: V2 = [-800.5, -457.55], SB: V2 = [-779.7, -460.9], NB: V2 = [-781.75, -473.55];
  const f = new Face(k, N0, S0), south = new Face(k, S0, SB), back = new Face(k, SB, NB), lane = new Face(k, NB, N0), W = f.len;
  const st = rgb(39, 41, 46), S = L(st, 0, 0.62), SJ = L(st, 1.5, 0.62), blk = L(rgb(30, 32, 35)), zinc = rgb(84, 88, 93), grey = L(rgb(96, 98, 100), 1.2, 0.6), pale = rgb(58, 104, 98), teal = rgb(26, 60, 57);
  const Y1 = 3.4, Y2 = 10.1, D = 0.35, F4 = 10.05, F5 = 13.3, TOP = 16.3, FOLD = 7.2; // (the fold: how deep the sheet and the screen's return go)

  // ---- the screen: stone between strips that stand upright, each pane by pane: a pale one below, curtained windows, two pale ones at the head
  const T = [0, 0.17, 0.45, 0.56, 0.7, 0.85, 1];
  const strip = (g: Face, a: number, b: number, d: number, seed: number) => {
    const R = rng(seed), Y = (t: number) => Y1 + 0.12 + (Y2 - 0.1 - Y1 - 0.12) * t, h: Hole = { u0: a, u1: b, y0: Y(0), y1: Y(1) };
    g.reveal('metal', h, 0.14, L(rgb(24, 26, 28)), d);
    for (let i = 0; i < 6; i++) {
      const open = i > 0 && i < 4;
      g.glass(a, b, Y(T[i]), Y(T[i + 1]), d - 0.12, { nu: 1, nv: 1, col: shade(open ? teal : pale, 0.88 + R() * 0.26), line: 0.03, dark: true, use: open ? 1 : 4 });
    }
    k.detail(() => {
      g.frame(h, d - 0.13, 0.045, 0.07, blk, { y: T.slice(1, 6).map(Y) });
      // (curtains drawn behind most of them)
      for (const [i, j] of [[1, 2], [3, 4]]) if (R() < 0.75) for (let R0 = R(), o = 1; o; o = 0) for (let u = a + 0.07, n = 0; u < b - 0.08; u += 0.075, n++) g.rect('inn', u, u + 0.06, Y(T[i]) + 0.05, Y(T[j]) - 0.05, d - 0.117 - (n % 2) * 0.0005, { col: shade(rgb(74, 112, 106), n % 2 ? 0.62 : 0.8), aux: [0.03, 1.2, R0 < 0.4 ? 0.9 : 0.15] });
    });
  };
  const US: V2[] = [[0.4, 1.02], [2.36, 2.96], [4.22, 4.82], [5.2, 6.15], [6.58, 7.14], [7.55, 8.47], [9.2, 10.15], [10.92, 11.8]];
  const holes = US.map(([a, b]) => ({ u0: a, u1: b, y0: Y1 + 0.12, y1: Y2 - 0.1 }));
  f.wall('stone', -0.02, W, Y1, Y2, holes, S, D);
  US.forEach(([a, b], i) => strip(f, a, b, D, 40 + i));
  f.box('metal', -0.06, W + 0.04, Y2, Y2 + 0.07, -0.3, D + 0.05, blk, true);
  k.quad('metal', f.at(0, Y1, -5.9), f.at(W, Y1, -5.9), f.at(W, Y1, D), f.at(0, Y1, D), L(rgb(104, 106, 108), 1.2, 1.2));
  f.box('metal', -0.04, W + 0.02, Y1 - 0.02, Y1 + 0.05, D - 0.1, D + 0.03, blk, true);
  // (its return on the lane side: the same strips, closer together)
  const LU = lane.len, ls: V2[] = [[0.5, 1.1], [1.75, 2.35], [3.0, 3.6], [4.3, 4.85], [5.5, 6.1]].map(([a, b]) => [LU - b, LU - a]);
  lane.wall('stone', LU - FOLD, LU + D, Y1, Y2, ls.map(([a, b]) => ({ u0: a, u1: b, y0: Y1 + 0.12, y1: Y2 - 0.1 })), S, 0.06);
  ls.forEach(([a, b], i) => strip(lane, a, b, 0.06, 60 + i));
  south.rect('stone', -D, 0, Y1, Y2, 0, S);

  // ---- grey tile behind: windows, brackets with units, a little rail before the long ones
  const wide: Hole[] = [{ u0: 0.55, u1: 2.3, y0: 4.55, y1: 6.5 }, { u0: 3.0, u1: 6.2, y0: 4.55, y1: 6.5 }], sq = (u: number, y: number, w = 1.55, h = 1.4): Hole => ({ u0: u, u1: u + w, y0: y, y1: y + h });
  const SH = [sq(0.7, 7.6), sq(3.7, 7.9, 0.7, 0.6), sq(0.7, 10.7), sq(4.6, 10.4, 1.3, 1.9), sq(0.7, 13.75, 1.4, 1.35), sq(4.6, 13.4, 1.3, 1.9), sq(6.8, 13.9, 0.9, 1.2), ...[9.4, 13.4, 17.2].flatMap((u) => [4.7, 7.7, 10.7, 13.7].map((y) => sq(u, y, 1.5, 1.3)))];
  south.wall('stone', 2.5, south.len, Y1, TOP, [...wide, ...SH].filter((h) => h.u1 > 2.5), grey);
  south.wall('stone', 0, 2.5, Y1, F5, [...wide, ...SH].filter((h) => h.u0 < 2.5 && h.y1 < F5), SJ, 0.004);
  south.wall('stone', 0, 2.5, F5, TOP, SH.filter((h) => h.u0 < 2.5 && h.y0 > F5), grey, 0.004);
  for (const h of [...wide, ...SH]) win(k, south, h, { wall: L(rgb(70, 72, 75)), col: teal, deep: 0.14, nu: h.u1 - h.u0 > 2.5 ? 3 : h.u1 - h.u0 < 0.8 ? 1 : 2, frame: rgb(40, 42, 45), use: 1, d: 0.004 });
  for (const [u, y] of [[3.1, 8.5], [3.3, 11.4], [8.4, 7.6], [12.2, 10.6], [16.2, 7.6]]) unit(k, south, u, y, 0.01, 1.2);
  for (const h of SH.filter((q) => q.y1 - q.y0 > 1.8)) rail(k, south, [[h.u0 - 0.1, h.y0, 0.3], [h.u1 + 0.1, h.y0, 0.3]], 0.95, L(rgb(168, 170, 172)), 5, 0.7);
  pipe(k, south, 2.62, Y1, TOP - 0.1, { col: rgb(196, 196, 192), r: 0.055 }), pipe(k, south, 12.9, 0.1, TOP - 0.1, { col: rgb(150, 150, 148) });
  grille(k, south, 7.4, 8.0, 5.4, 5.75, 0.01), grille(k, south, 11.6, 12, 8.6, 8.9, 0.01), meters(k, south, 9.6, 1.1, 5);
  const LH = [3.2, 7.4, 10.8].flatMap((u) => [4.7, 7.7, 10.7].map((y) => sq(u, y, 1.4, 1.35)));
  lane.wall('stone', 0, LU - FOLD, 0, 13.1, LH, grey), lane.rect('stone', LU - FOLD, LU - 5.9, 0, Y1, 0, L(rgb(96, 98, 99), 1.2, 0.6));
  for (const h of LH) win(k, lane, h, { wall: L(rgb(90, 92, 94)), col: teal, deep: 0.14, nu: 2, use: 1 });
  for (const [u, y] of [[5.4, 7.5], [9.6, 4.5], [9.6, 10.4]]) unit(k, lane, u, y);
  pipe(k, lane, 6.4, 0.1, 13);
  const BH = [2.2, 6.2, 9.9].flatMap((u) => [1.4, 4.7, 7.7, 10.7].map((y) => sq(u, y, 1.4, 1.3)));
  back.wall('stone', 0, back.len, 0, 13.1, BH, grey);
  for (const h of BH) win(k, back, h, { wall: L(rgb(90, 92, 94)), col: teal, deep: 0.14, nu: 2, use: 1 });
  for (const y of [4.2, 7.2, 10.2]) unit(k, back, 4.9, y);
  for (const u of [5.2, 9.2]) pipe(k, back, u, 0.1, 13, { col: rgb(160, 160, 156) });
  south.wall('stone', 5.9, south.len, 0, Y1, [sq(8, 1.3, 1.3, 1.3), sq(14, 1.3, 1.3, 1.3)], L(rgb(112, 114, 115), 1.2, 0.6));
  for (const u of [8, 14]) win(k, south, sq(u, 1.3, 1.3, 1.3), { wall: L(rgb(90, 92, 94)), col: teal, nu: 2, use: 0 });

  // ---- the two storeys over the screen, the right half: a box of stone with a slot of glass under it and one across it
  const b0 = 5.5, B: V2 = [b0, W + 0.04];
  f.glass(...B, Y2 + 0.07, 10.85, 0.02, { nu: 7, nv: 1, col: pale, line: 0.04, dark: true, use: 1 });
  const slot: Hole = { u0: b0 + 0.45, u1: W - 0.35, y0: 12.35, y1: 12.85 };
  f.wall('stone', ...B, 10.85, 14.2, [slot], SJ, 0.5);
  f.reveal('metal', slot, 0.3, blk, 0.5), f.glass(slot.u0, slot.u1, slot.y0, slot.y1, 0.22, { nu: 6, nv: 1, col: pale, line: 0.035, dark: true, use: 1 });
  f.box('metal', slot.u0 - 0.1, slot.u1 + 0.16, slot.y1, slot.y1 + 0.1, 0.4, 0.78, blk, true), f.box('metal', slot.u1 + 0.02, slot.u1 + 0.16, slot.y0 - 0.06, slot.y1, 0.4, 0.78, blk, true), f.box('metal', slot.u0 - 0.1, slot.u1 + 0.02, slot.y0 - 0.09, slot.y0, 0.4, 0.62, blk, true);
  f.box('metal', b0 - 0.1, W + 0.1, 10.76, 10.9, 0.02, 0.62, blk, true);
  { const s = new Face(k, f.xz(b0, -3.4), f.xz(b0, 0.5)), e = new Face(k, f.xz(W + 0.04, 0.5), f.xz(W + 0.04, 0)); s.rect('stone', 0, s.len, 10.85, 14.2, 0, SJ), e.rect('stone', 0, e.len, 10.85, 14.2, 0, SJ); }
  f.box('metal', ...B, 14.2, 14.28, 0.2, 0.55, blk, true);
  k.quad('stone', f.at(b0, 14.0, 0.3), f.at(W, 14.0, 0.3), f.at(W, 14.0, -2.6), f.at(b0, 14.0, -2.6), L(rgb(120, 116, 108), 0.6, 0.6));
  // (the top room stands back behind that parapet; over it a thin dark roof, and the brow)
  f.glass(b0, W, 14.0, 15.95, -2.3, { nu: 5, nv: 1, col: teal, line: 0.05, dark: true, use: 1 });
  f.box('metal', 5.85, W + 0.35, 15.95, 16.2, -2.6, 0.9, L(rgb(46, 49, 53), 1.1, 0), true);
  // the left half: sliding doors, over them a wooden balcony under the slope
  f.plate('metal', [[-0.1, Y2 + 0.07], [1.9, Y2 + 0.07], [1.9, 12.1]], -0.45, -0.4, L(rgb(36, 38, 41))), f.glass(1.9, b0, Y2 + 0.07, 12.25, -0.45, { nu: 4, nv: 1, col: pale, line: 0.05, dark: true, use: 1 });
  for (const [a, b] of [[1.9, 2.6], [4.35, b0]]) f.box('metal', a, b, Y2 + 0.07, 12.25, -0.45, -0.36, L(rgb(36, 38, 41)));
  f.box('stone', 2.45, b0, 12.25, 12.65, -3.3, 0.1, L(rgb(118, 119, 118), 1.2, 0.4), true);
  f.plate('inn', [[2.45, 12.65], [b0, 12.65], [b0, 15.8], [2.45, 12.85]], -3.3, -3.3, { col: rgb(96, 82, 68), aux: [0.05, 2.5, 0.6] });
  k.detail(() => {
    for (let y = 12.78; y < 13.5; y += 0.145) f.box('conc', y - 10.1, b0, y, y + 0.12, -0.02, 0.02, L(shade(rgb(138, 92, 56), 0.85 + ((y * 7) % 1) * 0.3)), true);
    for (let u = 3.6; u <= b0; u += 0.94) f.box('metal', u - 0.02, u + 0.02, 12.65, 13.72, 0.02, 0.06, L(rgb(176, 178, 180)), true);
    f.wire('metal', [[3.55, 13.72, 0.04], [b0, 13.72, 0.04]], 0.05, L(rgb(176, 178, 180)));
    for (const [u, c] of [[3.5, rgb(168, 138, 72)], [4.3, rgb(188, 182, 166)]] as [number, RGB][]) f.box('conc', u, u + 0.6, 13.55, 13.78, -0.5, -0.1, L(c), true); // things kept on it
    for (const u of [4.0, 4.9]) { const p = f.at(u, 15.0, -1.2); k.box('lamp', p[0], p[1], p[2], 0.05, 0.05, 0.05, 0, { col: rgb(255, 222, 172) }, true); }
  });

  // ---- the roof: one sheet of standing seams from the screen's head up the slope and over to the brow
  const A: V2 = [-0.3, 10.2], C: V2 = [7.1, 17.5], E: V2 = [W + 0.25, 17.75], th = 0.3, out = 0.95, Z = L(zinc), under = L(rgb(40, 42, 46), 0.9, 0);
  for (const [a, b, bk] of [[A, C, -FOLD], [C, E, -3.4]] as [V2, V2, number][]) {
    k.quad('metal', f.at(a[0], a[1] + th, out), f.at(b[0], b[1] + th, out), f.at(b[0], b[1] + th, bk), f.at(a[0], a[1] + th, bk), Z);
    k.quad('metal', f.at(b[0], b[1], out), f.at(a[0], a[1], out), f.at(a[0], a[1], bk), f.at(b[0], b[1], bk), under);
    k.quad('metal', f.at(a[0], a[1], out), f.at(b[0], b[1], out), f.at(b[0], b[1] + th, out), f.at(a[0], a[1] + th, out), L(rgb(62, 65, 70)));
    k.quad('metal', f.at(b[0], b[1], bk), f.at(a[0], a[1], bk), f.at(a[0], a[1] + th, bk), f.at(b[0], b[1] + th, bk), L(rgb(62, 65, 70)));
    k.detail(() => {
      const n = Math.round((a === A ? FOLD + out : b[0] - a[0]) / 0.42);
      for (let j = 0; j <= n; j++) {
        const t = j / n;
        if (a === A) { const d = out - (FOLD + out) * t; k.bar('metal', f.at(a[0], a[1] + th + 0.02, d), f.at(b[0], b[1] + th + 0.02, d), 0.028, 0.05, L(shade(zinc, 0.82))); }
        else k.bar('metal', f.at(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + th + 0.02, out), f.at(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + th + 0.02, bk), 0.028, 0.05, L(shade(zinc, 0.82)));
      }
    });
  }
  k.quad('metal', f.at(E[0], E[1], out), f.at(E[0], E[1], -3.4), f.at(E[0], E[1] + th, -3.4), f.at(E[0], E[1] + th, out), L(rgb(62, 65, 70)));
  f.rect('metal', 5.9, W, 16.2, 17.5, -2.5, L(rgb(50, 53, 57), 1.2, 0));
  { // its back edge closed down to the storey behind, and the dormer in the slope
    const y = (u: number) => A[1] + ((C[1] - A[1]) * (u - A[0])) / (C[0] - A[0]), g = new Face(k, f.xz(C[0], -FOLD), f.xz(0, -FOLD));
    g.plate('stone', [[0, 13], [C[0], 10.3], [C[0], 10.5], [0, 17.4]].map(([a, b], i) => [a, i === 1 ? 10.3 : b] as V2), -0.3, 0, grey, grey, 'stone');
    const at = (u: number, h: number, d: number): V3 => f.at(u, y(u) + th + h, d), u0 = 2.5, u1 = 3.7;
    const C2 = L(rgb(72, 75, 80)), hi = y(u1) + th + 0.12;
    k.tri('metal', at(u1, 0.1, -3.4), f.at(u0, hi, -3.4), at(u0, 0, -3.4), C2), k.tri('metal', at(u0, 0, -4.9), f.at(u0, hi, -4.9), at(u1, 0.1, -4.9), C2);
    k.quad('metal', f.at(u0, hi, -3.4), f.at(u1, hi, -3.4), f.at(u1, hi, -4.9), f.at(u0, hi, -4.9), Z);
    const w = new Face(k, f.xz(u0 - 0.01, -4.85), f.xz(u0 - 0.01, -3.45)); w.glass(0, w.len, y(u0) + th + 0.12, y(u1) + th, 0, { nu: 2, nv: 1, col: pale, line: 0.05, dark: true, use: 1 });
  }
  // ---- behind the fold: the flat roof of the fourth storey with its glass room under a dark slab, gear beyond it
  const deckY = 13.1, R0 = L(rgb(122, 122, 116), 1, 1);
  k.cap('conc', [f.xz(0.05, -FOLD), f.xz(W - 0.05, -3.4), south.xz(south.len - 0.05, -0.05), back.xz(back.len - 0.05, -0.05)], deckY, R0);
  { const p = [f.xz(1.4, -FOLD - 0.3), f.xz(7.4, -FOLD - 0.3), f.xz(7.4, -14.5), f.xz(1.4, -14.5)];
    for (const g of k.faces(p)) g.rect('stone', 0, g.len, deckY, deckY + 0.5, 0, grey), g.glass(0, g.len, deckY + 0.5, deckY + 2.7, 0, { nu: Math.round(g.len / 1.1), nv: 1, col: teal, line: 0.05, dark: true, use: 1 });
    const o = [f.xz(0.7, -FOLD - 0.1), f.xz(8, -FOLD - 0.1), f.xz(8, -15.1), f.xz(0.7, -15.1)]; k.block('metal', o, deckY + 2.7, deckY + 2.98, L(rgb(52, 55, 59), 1.2, 0), true, L(rgb(112, 114, 114))); }
  k.cap('conc', [f.xz(8.2, -3.4), f.xz(W - 0.05, -3.4), south.xz(south.len - 0.05, -0.05), f.xz(8.2, -20)], TOP - 0.3, R0);
  new Face(k, f.xz(8.2, -20.8), f.xz(8.2, -3.4)).rect('stone', 0, 17.4, deckY, TOP, 0, grey), new Face(k, SB, back.xz(4.6)).rect('stone', 0, 4.6, deckY, TOP, 0, grey);
  for (const [g, y] of [[lane.part(0, LU - FOLD), deckY], [back, deckY], [south, TOP]] as [Face, number][]) coping(k, g, y, { col: rgb(80, 83, 86) });
  roofKit(k, back.part(0, back.len, -0.6), 4.9, 11.6, 0, -4, deckY, 2463, 4), roofKit(k, south.part(4, 19, -0.5), 1, 11, 0, -3, TOP - 0.3, 99, 3);
  { const p = f.xz(3, -17.5); k.tube('metal', p[0], p[1], 0.75, deckY + 0.3, deckY + 2.1, L(rgb(186, 178, 150)), 14); }

  // ---- at the ground: big slabs of stone to stand cars on, the glass front 5.6 m back, a wall with upright openings on the left
  k.quad('stone', f.at(0, 0.03, 0.2), f.at(W, 0.03, 0.2), f.at(W, 0.03, -5.9), f.at(0, 0.03, -5.9), L(rgb(112, 112, 110), 1.2, 0.6));
  const g = f.part(0, W, -5.6), s0 = 5.2;
  g.wall('stone', 0, s0, 0, Y1, [{ u0: 3.35, u1: 4.95, y0: 0.05, y1: 2.5 }], L(rgb(108, 110, 111), 1.2, 0.6));
  // (the house door: brushed steel with a strip of glass, bells and letter boxes beside it)
  fitOut(k, g, 3.35, 4.95, 0.05, 2.5, -0.12, ['lobby'], 3), g.reveal('stone', { u0: 3.35, u1: 4.95, y0: 0.05, y1: 2.5 }, 0.14, L(rgb(80, 82, 84)));
  door(k, g, 3.42, 4.9, 0.06, 2.42, -0.1, { leaves: 2, col: rgb(150, 152, 154), kick: 0.3 });
  g.wall('metal', s0, W, 0, Y1, [{ u0: s0 + 0.15, u1: W - 0.2, y0: 0.12, y1: 3.05 }], L(rgb(52, 55, 58), 0, 0));
  salon(k, g, [s0 + 0.15, W - 0.2, 0.12, 3.05], -0.14, 2463), g.pane(s0 + 0.15, W - 0.2, 0.12, 3.05, -0.14, 0.2, 1.2);
  for (const [a, b] of [[0.1, 0.34], [0.95, 1.19], [1.8, 2.04], [2.65, 2.89]]) g.box('metal', a, b, 0.5, 3.0, 0, 0.02, L(rgb(18, 20, 22)));
  { const n = 5, w = (W - 0.35 - s0) / n; k.detail(() => {
    g.frame({ u0: s0 + 0.15, u1: W - 0.2, y0: 0.12, y1: 3.05 }, -0.13, 0.05, 0.09, blk, { u: Array.from({ length: n - 1 }, (_, i) => s0 + 0.15 + w * (i + 1)), y: [2.5] });
    g.box('stone', s0, W - 0.1, 0.03, 0.13, 0, 0.35, L(rgb(96, 97, 96)), true);
    for (let i = 0; i < 9; i++) g.rect('face', s0 + 1.6 + i * 0.62, s0 + 1.95 + i * 0.62, 1.12, 1.15, -0.06, { col: rgb(190, 190, 184), aux: [0.1, 0.3, 0] }); // dots on the glass so nobody walks into it
    for (let i = 0; i < 6; i++) g.box('metal', 2.1 + (i % 3) * 0.34 - 0.0 - 1.95, 2.1 + (i % 3) * 0.34 - 1.63, 1.0 + Math.floor(i / 3) * 0.26, 1.23 + Math.floor(i / 3) * 0.26, 0.02, 0.2, L(rgb(104, 106, 108)), true);
    g.box('metal', 3.08, 3.2, 1.25, 1.5, 0, 0.03, L(rgb(40, 42, 45)));
  }); door(k, g, s0 + 0.24, s0 + 0.15 + w - 0.06, 0.13, 2.46, -0.1, { col: rgb(44, 46, 49) }); notice(k, g, s0 + 0.35, 1.3, 0.2, 0.28, -0.05), notice(k, g, s0 + 3.1, 1.35, 0.42, 0.55, -0.05, rgb(196, 178, 150)); }
  for (const [u, d] of [[0.3, -0.5], [6.4, -0.5], [W - 0.3, -0.5], [W - 0.3, -5.3]]) { const p = f.xz(u, d); k.box('conc', p[0], 0, p[1], 0.2, Y1, 0.24, 0.16, L(rgb(132, 133, 132), 0, 1.2)); }
  // (the lit orange word by the door, the house's own name in gold down the left corner)
  g.letters('y_salon', 1.5, 2.72, 0.2, { col: rgb(216, 98, 52), d: 0.12, t: 0.03, day: 0.7, night: 1.6 });
  f.letters('y_seil', -0.02, 9.25, 0.62, { col: rgb(206, 172, 84), side: rgb(116, 90, 34), d: D + 0.16, t: 0.06, day: 0.12, night: 0.9, down: 1.22 });
  k.detail(() => { for (let y = 7.0; y < 9.9; y += 0.95) f.box('metal', -0.05, 0, y, y + 0.04, D, D + 0.17, blk, true);
    for (const u of [1.6, 4.6, 7.9, 10.9]) for (const d of [-1.3, -4.1]) f.box('metal', u - 0.62, u + 0.62, Y1 - 0.05, Y1, d - 0.07, d + 0.07, blk, true), f.box('lamp', u - 0.58, u + 0.58, Y1 - 0.06, Y1 - 0.05, d - 0.04, d + 0.04, { col: rgb(238, 240, 236) }, true);
    f.box('lamp', 0.1, W - 0.1, Y1 - 0.035, Y1 - 0.02, D - 0.16, D - 0.12, { col: rgb(214, 206, 186) }, true);
    f.wire('metal', [[0.6, Y1 - 0.1, -3], [W - 0.6, Y1 - 0.1, -3]], 0.09, L(rgb(104, 50, 44)));
    for (const u of [2.5, 5.5, 8.5, 11.5]) f.box('metal', u - 0.03, u + 0.03, Y1 - 0.2, Y1 - 0.08, -3.03, -2.97, L(rgb(178, 150, 90))); // sprinklers
  });
  number(k, f, W - 0.45, Y1 + 0.42, D), camera(k, f, 1.6, Y1 - 0.12, -0.2, 0.9), camera(k, g, 3.0, 2.9, 0, -0.5);
  g.wash(s0, W - 0.2, Y1, 2.0, 0.02, shade(rgb(200, 190, 160), 0.25));
  // orange stands that keep a place free, pots by the door, the scooter nobody moves
  for (const u of [0.55, 1.75, W - 0.35]) k.detail(() => { const c = L(rgb(190, 78, 44)), p = f.xz(u, 0.05); k.box('metal', p[0], 0, p[1], 0.2, 0.05, 0.16, 0.16, c), k.tube('metal', p[0], p[1], 0.1, 0.05, 0.72, c, 10), f.plate('metal', Array.from({ length: 14 }, (_, i) => [u + Math.cos(i * 0.4488) * 0.2, 0.9 + Math.sin(i * 0.4488) * 0.2] as V2), 0.02, 0.08, c, c), f.plate('metal', Array.from({ length: 14 }, (_, i) => [u + Math.cos(i * 0.4488) * 0.14, 0.9 + Math.sin(i * 0.4488) * 0.14] as V2), 0.08, 0.084, L(rgb(196, 196, 192)), c); });
  k.detail(() => f.box('metal', 0.72, 1.58, 0.18, 0.62, 0.0, 0.05, L(rgb(186, 186, 182)), true));
  for (const [u, s] of [[3.0, 1], [5.05, 2]]) { const p = g.xz(u, 0.45); pot(k, p[0], 0.03, p[1], 0.2, 0.42, 800 + s, { col: rgb(70, 72, 74), tall: s === 1 ? 0.9 : 0, green: 0.36 }); }
  { const p = g.xz(0.9, 0.5); bike(k, p[0], 0.03, p[1], Math.atan2(f.t[1], f.t[0]), rgb(70, 96, 112)); }
}
