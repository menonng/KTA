// The empty frame with a music library hung in it, the record shop beside it, and the dotted flagship across the road
// (docs/districts/itaewon.md 1-13..15). Plans from the map's outlines, heights off the photographs.
import { room } from '../../indoors';
import { Face, rgb, type Kit, type RGB, type V2, type V3 } from '../../kit';
import { DARK, fitOut, foot, glassRail, L, rail, roofGear, sheet, slab } from './parts';

const ZN = L(rgb(116, 128, 142), 0.62, 11), IN = L(rgb(118, 108, 82), 0.12, 0), FR = L(rgb(128, 128, 116)), PLAZA = L(rgb(158, 156, 150), 1.6, 1.6);

export function library(k: Kit) {
  const f = new Face(k, [6634.15, 2269.6], [6624.75, 2284.55]), W = f.len, D = -20.2, H = 11, F = (a: V2, b: V2) => new Face(k, f.xz(...a), f.xz(...b));
  // two walls and a roof: grey metal outside, ribbed and lit in lines inside
  for (const [a, b] of [[0, 0.5], [W - 0.5, W]]) f.box('metal', a, b, -9, H, D, 0, L(rgb(124, 134, 142), 0.62, 0), true);
  f.box('metal', 0, W, H - 0.55, H, D, 0, ZN, true);
  k.quad('metal', f.at(0.5, H - 0.57, D), f.at(W - 0.5, H - 0.57, D), f.at(W - 0.5, H - 0.57, 0), f.at(0.5, H - 0.57, 0), IN);
  const il = F([0.52, 0], [0.52, D]), ir = F([W - 0.52, D], [W - 0.52, 0]);
  for (const s of [il, ir]) s.rect('metal', 0, s.len, -2.4, H - 0.57, 0, IN);
  k.detail(() => {
    for (let d = -0.7; d > D; d -= 1.95) {
      f.box('metal', 0.5, W - 0.5, H - 0.85, H - 0.57, d - 0.09, d + 0.09, L(rgb(112, 100, 66)), true);
      k.quad('lamp', f.at(0.6, H - 0.62, d - 0.25), f.at(W - 0.6, H - 0.62, d - 0.25), f.at(W - 0.6, H - 0.62, d - 0.13), f.at(0.6, H - 0.62, d - 0.13), { col: rgb(196, 160, 84) });
      for (const q of [0.25, -0.35]) { const y = H - 0.6, a = d + q, e = q > 0 ? 0.75 : -0.75, b = k.buf('wash'); const v = (u: number, dd: number, s: number) => { const p = f.at(u, y, dd); b.vert([p[0] - k.cx, p[1], p[2] - k.cz], [0, -1, 0], [0, 0], [0.17 * s, 0.12 * s, 0.04 * s], [0, 0, 0]); }; const lo = Math.min(a, a + e), hi = Math.max(a, a + e), s0 = e > 0 ? 1 : 0; v(0.6, lo, s0), v(W - 0.6, lo, s0), v(W - 0.6, hi, 1 - s0), v(0.6, lo, s0), v(W - 0.6, hi, 1 - s0), v(0.6, hi, 1 - s0); }
      il.box('metal', -d - 0.08, -d + 0.08, -2, H - 0.6, 0, 0.16, L(rgb(134, 120, 78)), true);
    }
    il.wash(0.2, il.len - 0.2, H - 0.7, 2, 0.02, rgb(100, 74, 28)), ir.wash(0.2, ir.len - 0.2, H - 0.7, 4, 0.02, rgb(82, 62, 24));
    for (const s of [F([0, D], [0, 0]), F([W, 0], [W, D])]) for (let u = 1.2; u < s.len; u += 1.2) s.box('metal', u - 0.012, u + 0.012, -4, H, 0, 0.008, L(rgb(82, 92, 100)));
  });
  // the ground: level at the street, falling away towards the view; a wall under its far edge
  const P = (u: number, d: number): V3 => f.at(u, d > -3 ? 0 : (d + 3) * 0.13, d);
  for (const [a, b] of [[0, -3], [-3, D]]) k.quad('stone', P(0.5, a), P(W - 0.5, a), P(W - 0.5, b), P(0.5, b), PLAZA);
  F([W, D], [0, D]).rect('conc', 0, W, -10, -2.2, 0, L(rgb(148, 146, 140), 1.2, 2.4)), f.rect('conc', 0, W, -2, 0, 0, PLAZA);
  const bk = F([W - 0.5, D + 0.3], [0.5, D + 0.3]);
  rail(k, bk, [[0, -2.2, 0], [W - 1, -2.2, 0]], 1.1, FR, 2, 0.14);

  // the glass library on its deck
  const u0 = 9.6, u1 = W - 1.3, d0 = -3.4, d1 = -18.6, y0 = 0.9, y1 = 8.9, S = F([u0, d1], [u0, d0]), fr = F([u0, d0], [u1, d0]), rr = F([u1, d1], [u0, d1]);
  slab(k, f, 'metal', [[u0 - 1.3, d0 + 0.2], [u1, d0 + 0.2], [u1, d1 - 0.2], [u0 - 1.3, d1 - 0.2]], y0, 0.3, FR, PLAZA);
  slab(k, f, 'metal', [[u0, d0], [u1, d0], [u1, d1], [u0, d1]], y1 + 0.25, 0.25, L(rgb(112, 112, 104)), L(rgb(112, 112, 104)));
  f.box('metal', u1, u1 + 0.12, y0, y1, d1, d0, L(rgb(70, 66, 58)), true);
  const N = 5, w = S.len / N, wood: RGB = rgb(72, 58, 48);
  room(k, S, 0.05, S.len - 0.05, y0, 4.7, -0.05, 6.2, { floor: rgb(150, 140, 122), wall: wood, ceil: rgb(58, 54, 50), lamps: 'spots' });
  room(k, S, 0.05, S.len - 0.05, 4.95, y1, -0.05, 6.2, { floor: rgb(110, 96, 80), wall: wood, ceil: rgb(58, 54, 50), lamps: 'spots' });
  k.detail(() => {
    // records on the far wall, spines and covers
    const C: RGB[] = [rgb(148, 60, 50), rgb(190, 178, 150), rgb(74, 92, 112), rgb(176, 128, 66), rgb(56, 60, 58), rgb(120, 134, 118), rgb(202, 198, 188)];
    let n = 7;
    const rnd = () => ((n = (n * 1103515245 + 12345) % 2147483648) / 2147483648);
    for (const [a, rows] of [[y0 + 0.25, 7], [5.3, 6]]) for (let r = 0; r < rows; r++) {
      const y = a + r * 0.5;
      S.box('inn', 0.4, S.len - 0.4, y - 0.05, y, -6.2, -5.8, { col: rgb(44, 38, 34), aux: [0.05, 3, 1] }, true);
      for (let u = 0.6; u < S.len - 0.7; ) { const q = 0.3 + rnd() * 0.45; if (rnd() > 0.12) S.rect('inn', u, u + q * 0.92, y, y + 0.36 + rnd() * 0.04, -5.95, { col: C[Math.floor(rnd() * 7)], aux: [0.25, 2.5, 1] }); u += q; }
    }
    for (let i = 0; i < 4; i++) S.box('inn', 1.4 + i * 3.6, 3 + i * 3.6, y0 + 0.65, y0 + 0.75, -3.4, -2.5, { col: rgb(120, 96, 68), aux: [0, 2, 1] }, true), S.box('inn', 1.6 + i * 3.6, 2.8 + i * 3.6, y0, y0 + 0.65, -3.1, -2.8, { col: rgb(52, 46, 42), aux: [0, 2, 1] }, true);
  });
  S.pane(0, S.len, y0, y1, 0, 0.12, 1.2);
  const X = { nu: 3, nv: 2, col: rgb(98, 104, 96), line: 0.05, use: 3 };
  fr.glass(0, fr.len, y0, y1, 0, X), rr.glass(0, rr.len, y0, y1, 0, X);
  for (const [s, m, a] of [[S, N, w], [fr, 2, fr.len / 2], [rr, 2, rr.len / 2]] as const) {
    for (let i = 0; i <= m; i++) s.box('metal', i * a - 0.11, i * a + 0.11, y0 - 0.2, y1 + 0.15, -0.1, 0.16, FR, true);
    for (const y of [y0 + 0.1, 3.6, 5.6, y1]) s.box('metal', 0, s.len, y - 0.1, y + 0.1, -0.05, 0.12, FR, true);
  }
  k.detail(() => {
    S.letters('itaewon_music', S.len / 2 + 0.2, 6.9, 0.62, { col: rgb(204, 200, 190), d: 0.12, t: 0.05, day: 0.15, night: 1.2 });
    S.letters('itaewon_music2', S.len / 2 + 0.2, 6.1, 0.62, { col: rgb(204, 200, 190), d: 0.12, t: 0.05, day: 0.15, night: 1.2 });
  });
  rail(k, S, [[0, y0, 1.25], [S.len, y0, 1.25]], 1.05, FR, 2, 0.15);
  // the café under the deck, its glass curving out
  const cv: V2[] = [[u1, -6], [12, -6], [10.2, -6.6], [9.2, -8], [9, -10], [9.4, -13], [10.2, -16], [11.4, -18]];
  for (let i = 0; i + 1 < cv.length; i++) { const s = F(cv[i + 1], cv[i]); s.glass(0, s.len, Math.min(-0.3, (cv[i + 1][1] + 3) * 0.13), 0.6, 0, { nu: Math.max(1, Math.round(s.len / 1.6)), nv: 1, col: rgb(104, 96, 74), line: 0.03, use: 3 }); }
  // the rusted slab at the street with the names on it, the line of posters
  f.box('metal', 11.6, 14.9, 0, H - 0.6, -1.7, -1.35, L(rgb(84, 54, 42)), true);
  f.box('metal', 6.3, 11.4, 0.1, 1.35, -1.6, -1.5, L(rgb(150, 156, 158)), true);
  k.detail(() => {
    for (const u of [12.7, 13.8]) f.box('metal', u - 0.012, u + 0.012, 0, H - 0.6, -1.35, -1.34, L(rgb(56, 36, 30)));
    for (let i = 0; i < 6; i++) f.box('stone', 6.55 + i * 0.8, 7.2 + i * 0.8, 0.3, 1.2, -1.5, -1.48, L([rgb(66, 82, 92), rgb(150, 142, 128), rgb(52, 54, 58), rgb(130, 92, 70), rgb(96, 112, 104), rgb(178, 172, 162)][i]));
    f.letters('itaewon_music', 13.25, 4.4, 0.36, { col: rgb(206, 204, 200), d: -1.35, t: 0.03, day: 0.15, night: 1.2 }), f.letters('itaewon_music2', 13.25, 3.95, 0.36, { col: rgb(206, 204, 200), d: -1.35, t: 0.03, day: 0.15, night: 1.2 });
    f.wash(11.6, 14.9, 0, 6, -1.33, rgb(34, 24, 16));
    for (const [u, d] of [[4, -13], [5.4, -12.4], [3.2, -11.2], [5, -10.6], [6.4, -14], [3.8, -15.4]]) { const q = P(u, d), c = f.xz(u, d); k.tube('stone', c[0], c[1], 0.42, q[1], q[1] + 0.42, L(rgb(108, 106, 100), 3, 3), 14); }
  });
}

export function vinyl(k: Kit) {
  const f = new Face(k, [6652.1, 2248.45], [6638.25, 2266.7]), W = f.len, F = (a: V2, b: V2) => new Face(k, f.xz(...a), f.xz(...b)), ST = L(rgb(44, 58, 68)), H = 7.8;
  const CR = L(rgb(178, 168, 140), 1.6, 3), RED = L(rgb(136, 38, 50), 1.6, 3);
  foot(k, ([[0, 0], [W, 0], [W, -21.9], [0, -9.8]] as V2[]).map((p) => f.xz(...p)), 2.4);
  // the old house behind: a painted wall two metres back, cream above and red below along a stepped line
  const steps: V2[] = [[2.4, 2.6], [3.9, 2.6], [3.9, 4], [6.2, 4], [6.2, 5.5], [8.8, 5.5], [8.8, 5.1], [10.4, 5.1], [10.4, 5.5], [14.2, 5.5], [14.2, 6.6], [20.6, 6.6]], wins: V2[][] = [[7.2, 11.4], [11.8, 15.8], [16.2, 20.2]].map(([a, b]) => [[a, 2.95], [b, 2.95], [b, 4.5], [a, 4.5]]);
  f.wall('conc', 1.6, W - 1.2, 2.5, 7.4, wins.map((h) => ({ u0: h[0][0], u1: h[1][0], y0: 2.95, y1: 4.5 })), CR, -2.05);
  sheet(k, f, 'conc', [[3.9, 2.6], [20.6, 2.6], ...steps.slice(2).reverse()], wins, RED, { d: -2, deep: 0.35 });
  for (const h of wins) f.room(h[0][0], h[1][0], 2.95, 4.5, -2.2, 4.2, 1.55, 2, rgb(150, 126, 100)), k.detail(() => glassRail(k, f, [[h[0][0], 2.95, -2.1], [h[1][0], 2.95, -2.1]], 0.7, L(DARK)));
  k.detail(() => { for (let i = 1; i < steps.length; i++) f.wire('metal', [[...steps[i - 1], -1.94], [...steps[i], -1.94]], 0.09, L(DARK)); });
  // glass box in front of it on dark steel, thick fins
  f.pane(0, W, 2.7, H - 0.15, -0.05, 0.1, 1.3);
  for (const s of [F([0, -2.1], [0, 0]), F([W, 0], [W, -2.1])]) s.pane(0, 2.1, 0.1, H - 0.15, 0, 0.16, 1.2), s.box('metal', -0.05, 2.15, H - 0.2, H, -0.12, 0.05, ST, true), s.box('metal', 0, 2.1, 2.45, 2.7, -0.1, 0.1, ST, true);
  f.box('metal', -0.1, W + 0.1, H - 0.2, H, -0.15, 0.08, ST, true), f.box('metal', -0.1, W + 0.25, 2.42, 2.68, -0.5, 0.55, ST, true);
  for (let i = 0; i <= 20; i++) { const u = (i * W) / 20; f.box('metal', u - 0.035, u + 0.035, 2.6, H - 0.1, -0.02, 0.26, ST, true); }
  for (const u of [0.35, 1.3, 6, 11.4, 17, 22]) f.box('metal', u - 0.1, u + 0.1, 0, H - 0.1, -0.5, -0.3, ST, true);
  k.quad('pane', f.at(0, H - 0.1, 0), f.at(W, H - 0.1, 0), f.at(W, H - 0.1, -2.1), f.at(0, H - 0.1, -2.1), { col: [1, 1, 1], aux: [0.14, 1, 0] });
  k.detail(() => {
    for (let u = 1; u < W; u += 1.9) k.bar('metal', f.at(u, H - 0.25, -0.1), f.at(u + 0.4, H - 0.25, -2), 0.08, 0.14, L(rgb(120, 112, 90)));
    for (let i = 0; i + 1 < steps.length; i += 2) { const [q, y] = steps[i], r = steps[i + 1][0]; if (i) f.wash(q, r, 2.6, y + 2, -1.9, rgb(96, 14, 24)); f.wash(q, r, 7.4, y - 0.6, -1.88, rgb(66, 56, 44)); }
    f.letters('itaewon_wax', 19.4, 2.72, 0.52, { col: rgb(206, 208, 208), d: 0.5, t: 0.1, day: 0.15, night: 1.3 });
  });
  // at the pavement: the shop behind clear glass, then ribbed dark metal
  fitOut(k, f, 0.4, 13.8, 0.05, 2.42, -0.6, ['music'], 4);
  k.detail(() => f.frame({ u0: 0.4, u1: 13.8, y0: 0.05, y1: 2.42 }, -0.55, 0.06, 0.08, ST, { u: Array.from({ length: 11 }, (_, i) => 1.5 + i * 1.12) }));
  f.box('metal', 13.8, W, 0, 2.42, -1.2, -0.62, L(rgb(52, 72, 78), 0.16, 0), true);
  k.detail(() => { for (let u = 13.9; u < W; u += 0.18) f.box('metal', u, u + 0.07, 0.05, 2.4, -0.62, -0.57, L(rgb(64, 86, 92)), true); f.wash(17, W, 2.4, 0.1, -0.55, rgb(20, 44, 44)); f.frame({ u0: 14.6, u1: 16.4, y0: 0, y1: 2.2 }, -0.6, 0.07, 0.1, ST, { u: [15.5] }); });
  // the rest of the house, down the hill behind (its back is in no photograph)
  const HW = L(rgb(142, 138, 128), 1.6, 3), R: V2[] = [[0.3, -9.8], [W - 0.1, -9.8], [W, -21.9], [0, -21.9]];
  k.block('conc', R.map((p) => f.xz(...p)), -10, 7.4, HW, false);
  k.cap('conc', ([[0.3, -2.1], [W - 0.1, -2.1], [W, -21.9], [0, -21.9]] as V2[]).map((p) => f.xz(...p)), 7.4, L(rgb(140, 138, 130), 1.2, 1.2));
  F([0.3, -9.8], [0.3, -2.1]).rect('conc', 0, 7.7, -3, 7.4, 0, HW), F([W - 0.1, -2.1], [W - 0.1, -9.8]).rect('conc', 0, 7.7, -3, 7.4, 0, HW);
  f.rect('conc', 0.3, 1.6, 2.5, 7.4, -2.05, HW), f.rect('conc', W - 1.2, W - 0.1, 2.5, 7.4, -2.05, HW);
  const b = F([W, -21.9], [0, -21.9]);
  for (const y of [-7.6, -4.4, -1.2, 2, 4.8]) for (let u = 2.4; u < W - 1; u += 3.6) b.glass(u - 1.1, u + 1.1, y, y + 1.5, 0.03, { nu: 2, nv: 1, col: rgb(84, 96, 104), line: 0.05, use: 0 });
  roofGear(k, f, 8, -13, 7.4, 21);
}

export function dots(k: Kit) {
  const f = new Face(k, [6682.5, 2136.2], [6698.2, 2100.15]), W = f.len, H = 16.4, F = (a: V2, b: V2) => new Face(k, f.xz(...a), f.xz(...b)), SL = L(rgb(116, 118, 118), 1.5, 0.75), WT = rgb(206, 207, 204);
  const ring: V2[] = [[0, 0], [W, 0], [W, -11.2], [2.4, -12.4], [0, -9]];
  foot(k, ring.map((p) => f.xz(...p)), 1.8);
  const a = 3.6, b = W - 1.2, bay = (b - a) / 17, row = H / 9;
  f.box('stone', 0, a, 0, H + 0.6, -3, 0, SL, true), f.box('stone', b, W, 0, H + 0.6, -3, 0, SL, true);
  for (let i = 1; i < ring.length; i++) { const p = ring[i], q = ring[(i + 1) % ring.length], s = F(p, q); s.rect('stone', 0, s.len, 0, H + 0.6, 0, SL); if (i === 2) for (let y = 1.2; y < H - 2; y += 3.7) for (let u = 3; u < s.len - 2; u += 3.6) s.glass(u - 0.9, u + 0.9, y, y + 1.6, 0.03, { nu: 2, nv: 1, col: rgb(82, 92, 98), line: 0.05, use: 0 }); }
  k.cap('conc', ring.map((p) => f.xz(...p)), H + 0.5, L(rgb(140, 140, 134), 1.2, 1.2));
  f.box('metal', 0, W, H, H + 0.6, -0.5, 0.25, L(rgb(86, 88, 90)), true);
  const lv = F([13.5, -4], [W - 5, -4]);
  slab(k, f, 'metal', [[13.5, -4], [W - 5, -4], [W - 5, -9.5], [13.5, -9.5]], H + 3, 2.5, L(rgb(96, 100, 104)));
  k.detail(() => { for (let y = H + 0.8; y < H + 2.9; y += 0.3) lv.box('metal', 0, lv.len, y, y + 0.1, 0, 0.12, L(rgb(66, 70, 74)), true); });
  // the white wall behind the glass, dots in offset rows, paler near the top
  const inn = (c: RGB, g = 0.12): { col: RGB; aux: V3 } => ({ col: c, aux: [g, 1.4, 1.1] }), D = -2.9;
  f.rect('inn', a, b, 3.9, H, D, inn(WT));
  k.quad('inn', f.at(a, 3.9, D), f.at(b, 3.9, D), f.at(b, 3.9, D - 2), f.at(a, 3.9, D - 2), inn(WT));
  for (const [u, s] of [[a + 0.03, 1], [b - 0.03, -1]]) { const q: V3[] = [f.at(u, 0.05, s > 0 ? 0 : D), f.at(u, 0.05, s > 0 ? D : 0), f.at(u, H, s > 0 ? D : 0), f.at(u, H, s > 0 ? 0 : D)]; k.quad('inn', q[0], q[1], q[2], q[3], inn(rgb(150, 150, 146))); }
  k.quad('inn', f.at(a, H - 0.05, D), f.at(b, H - 0.05, D), f.at(b, H - 0.05, 0), f.at(a, H - 0.05, 0), inn(rgb(196, 198, 196)));
  for (let r = 0; r < 6; r++) for (let i = 0; i < 9; i++) {
    const u = a + bay * (1 + i * 1.95 + (r % 2) * 0.97), y = 4.9 + r * 1.55, n = 18, c = [rgb(34, 34, 36), rgb(36, 36, 38), rgb(38, 38, 40), rgb(60, 62, 64), rgb(104, 108, 110), rgb(142, 146, 148)][r];
    if (u > b - 0.9) continue;
    for (let j = 1; j + 1 < n; j++) { const p = (q: number): V3 => f.at(u + Math.cos((q / n) * 6.2832) * 0.84, y + Math.sin((q / n) * 6.2832) * 0.84, D + 0.02); k.tri('inn', p(0), p(j), p(j + 1), inn(c, 0.02)); }
  }
  // shops at the pavement under it
  fitOut(k, f, a + 0.2, 13, 0.05, 3.7, D, ['clothes'], 11), fitOut(k, f, 13.6, b - 9, 0.05, 3.7, D, ['clothes', 'shoes'], 12), fitOut(k, f, b - 8.4, b - 0.2, 0.05, 3.7, D, ['cafe'], 13);
  for (const u of [13.3, b - 8.7]) f.box('stone', u - 0.3, u + 0.3, 0, 3.9, D - 0.2, D + 0.1, L(rgb(196, 197, 194), 3, 3), true);
  k.quad('stone', f.at(a, 0.05, 0), f.at(b, 0.05, 0), f.at(b, 0.05, D), f.at(a, 0.05, D), L(rgb(156, 154, 150), 0.9, 0.9));
  // clear glass before all of it, held by rods on a light frame
  f.pane(a, b, 0.05, H, 0, 0.1, 1.2);
  k.detail(() => {
    const M = L(rgb(150, 156, 158));
    for (let i = 0; i <= 17; i++) f.box('metal', a + i * bay - 0.014, a + i * bay + 0.014, 0.05, H, -0.02, 0.012, M);
    for (let i = 1; i < 9; i++) f.box('metal', a, b, i * row - 0.014, i * row + 0.014, -0.02, 0.012, M);
    for (let i = 1; i < 17; i += 2) { const u = a + i * bay; f.box('metal', u - 0.05, u + 0.05, 0.05, H, -0.75, -0.63, M, true); for (let r = 1; r < 9; r += 2) f.wire('metal', [[u, r * row - row * 0.5, -0.68], [u - bay * 0.5, r * row, -0.06]], 0.03, M), f.wire('metal', [[u, r * row - row * 0.5, -0.68], [u + bay * 0.5, r * row, -0.06]], 0.03, M); }
    for (const u of [7.4, b - 4.5]) f.frame({ u0: u - 1.2, u1: u + 1.2, y0: 0.05, y1: 2.6 }, 0, 0.1, 0.16, L(rgb(168, 172, 172)), { u: [u] });
    f.letters('itaewon_punkt', 10.6, 2.9, 0.32, { col: rgb(44, 44, 46), d: 0.03, t: 0.03, day: 0, night: 0.4 });
  });
}
