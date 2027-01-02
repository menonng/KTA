// 문래동's work towers: 벽강 (a shaft of pale green glass between white strips, three masts on its brow, a foot of dark granite with
// roofed terraces), 퀸NS (a green glass box set on five storeys of sand-coloured bands, white blades of a car park behind), and SQ V1
// (an L of black glass crossed by white panels that never line up, a garden in its arm).
import { Face, inset, rgb, rng, shade, type Kit, type RGB, type V2 } from '../../kit';
import { apron, awning, bench, bollards, camera, coping, DARK, down, drain, hall, hut, L, meters, on, pad, post, racks, rail, roofRow, service, shops, skin, slat, STEEL, strip, topGear, tree, bed, paving } from './parts';

const MINT = rgb(84, 101, 101), WHITE = rgb(190, 194, 196), GRANITE = rgb(88, 86, 86), WOOD = rgb(112, 92, 62);
/** A roofed terrace along a wall top: posts of wood colour leaning out, a flat eave. */
function terrace(k: Kit, f: Face, u0: number, u1: number, y: number, deep = 3.2) {
  f.box('metal', u0 - 0.4, u1 + 0.4, y + 2.7, y + 3.05, -deep, 1, L(WOOD, 2.4, 0), true); f.box('metal', u0 - 0.5, u1 + 0.5, y + 3.05, y + 3.2, -deep - 0.1, 1.1, L(shade(WOOD, 0.7)), true);
  const n = Math.max(1, Math.round((u1 - u0) / 3.6)); for (let i = 0; i <= n; i++) { const u = u0 + 0.3 + (i * (u1 - u0 - 0.6)) / n; f.box('metal', u - 0.16, u + 0.16, y, y + 2.7, -0.5, -0.1, L(WOOD)); k.detail(() => k.bar('metal', f.at(u, y + 1.9, -0.1), f.at(u, y + 2.7, 0.8), 0.16, 0.2, L(WOOD))); }
  k.detail(() => { f.box('metal', u0, u1, y + 1.05, y + 1.1, -0.12, -0.06, L(STEEL)); f.rect('glass', u0, u1, y, y + 1.05, -0.09, { col: rgb(120, 150, 146), aux: [0.02, 0.02, 1] }); for (let i = 0; i < (u1 - u0) / 2; i++) { const p = f.xz(u0 + 1 + i * 2, -1.2); if (i % 3 !== 1) k.shrub(p[0], y, p[1], 0.55, 40 + i); } });
}
/** One side of 벽강: green glass with white lines at both ends, a white strip with black louvres inside each, the middle in lower bands or sunk in a slot. */
function shaft(k: Kit, f: Face, y0: number, y1: number, n: number, slot: boolean, seed: number) {
  const l = f.len, a = l * 0.27, b = l * 0.37, h = (y1 - y0) / n;
  for (const [p, q] of [[0, a], [l - a, l]]) { skin(f, p, q, y0, y1, { n, glass: MINT, w: 1.5, band: 0.55, out: 0.14, col: WHITE, rows: 3, seed, open: 0.05, vent: 0 }); for (let j = 0; j < n; j++) slat(f, p, q, y0 + j * h + h * 0.56, y0 + j * h + h * 0.56 + 0.1, 0, 0.32, L(rgb(196, 206, 204))); k.detail(() => { for (let j = 0; j < n; j++) for (let u = p + 0.7; u < q; u += 1.5) f.box('metal', u - 0.03, u + 0.03, y0 + j * h + 0.2, y0 + j * h + h * 0.56, 0.14, 0.3, L(WHITE)); }); }
  for (const s of [0, 1]) {
    const p = s ? l - b : a, q = s ? l - a : b; f.box('stone', p, q, y0, y1 + (slot ? 2.2 : 1.2), -0.3, 0.55, L(WHITE, 1.3, 1.05)); const g = s ? p : q; // the louvres on the inner edge
    for (let j = 0; j < n; j++) for (const e of [0.9, 2.1]) f.rect('metal', g - 0.55, g + 0.55, y0 + j * h + e, y0 + j * h + e + 0.95, 0.57, L(rgb(64, 62, 58), 0, 0.12));
  }
  const g = f.part(b, l - b, slot ? -3.4 : 0); skin(g, 0, g.len, y0, y1, { n, glass: shade(MINT, 0.85), w: 1.4, band: slot ? 0.35 : 0.8, out: 0.16, col: slot ? WHITE : rgb(122, 128, 126), rows: 2, seed: seed + 3, open: 0.06 });
  if (slot) { for (const [u, t] of [[b, 1], [l - b, -1]] as const) { const w = t > 0 ? new Face(k, f.xz(u, 0), f.xz(u, -3.4)) : new Face(k, f.xz(u, -3.4), f.xz(u, 0)); w.rect('stone', 0, w.len, y0, y1, 0, L(WHITE, 1.3, 1.05)); } k.cap('conc', [f.xz(b, -3.4), f.xz(l - b, -3.4), f.xz(l - b, 0), f.xz(b, 0)], y0 + 0.02, L(rgb(116, 116, 112))); k.detail(() => { for (let j = 1; j < n; j += 2) g.box('metal', 0, g.len, y0 + j * h + 0.95, y0 + j * h + 1.05, 0.5, 0.6, L(STEEL)); }); }
  else for (let j = 0; j < n; j++) slat(f, b, l - b, y0 + j * h + 1.0, y0 + j * h + 1.12, 0, 0.45, L(rgb(70, 72, 70)));
  for (const [p, q] of [[-0.8, b + 0.3], [l - b - 0.3, l + 0.8]]) f.box('metal', p, q, y1 + 0.9, y1 + 1.25, -2.4, 1.3, L(WOOD, 2.4, 0), true);
}
export function byukTower(k: Kit) {
  const A: V2 = [-3479.1, 4643], B: V2 = [-3446.35, 4660.9], C: V2 = [-3462.7, 4690.45], D: V2 = [-3495.45, 4672.6], H = 76, Y = 13.4, N = 15;
  const P: V2[] = [[-3475.75, 4646.85], [-3450.9, 4660.9], [-3467.15, 4690.55], [-3475.15, 4686.2], [-3481.85, 4683.05], [-3482.75, 4684.65], [-3486.65, 4682.5], [-3499.85, 4672.7], [-3480.5, 4641.6]];
  const T: V2[] = [A, B, C, D], G: V2[] = [on(T, -0.06, -0.06), on(T, 1.06, -0.06), on(T, 1.06, 1.05), on(T, -0.06, 1.05)]; void P;
  const fr = k.faces(T), ft = k.faces(G), sw = (f: Face) => f.n[0] < -0.2 && f.n[1] > 0.2;
  for (const f of fr) shaft(k, f, Y, H, N, !(sw(f) || (f.n[0] > 0 && f.n[1] < 0)), 71 + Math.round(f.n[0] * 9));
  // the three masts on the brow over the way in
  const S = fr.find(sw)!; for (const e of [-1.5, 0, 1.5]) { const p = S.xz(S.len / 2 + e, 0.9); k.tube('metal', p[0], p[1], 0.22, H - 7.5, H + 5.5, L(rgb(206, 208, 208)), 10); k.detail(() => { for (const y of [H - 6, H - 1]) k.bar('metal', S.at(S.len / 2 + e, y, 0.1), S.at(S.len / 2 + e, y, 0.9), 0.1, 0.1, L(STEEL)); }); }
  k.cap('conc', T, H - 0.2, L(rgb(122, 104, 84))), k.cap('conc', G, Y, L(rgb(112, 108, 102)), false, [T]);
  for (const f of fr) f.box('stone', 0, f.len, H - 0.2, H + 1, -0.35, 0, L(WHITE, 1.3, 1.05), true);
  topGear(k, inset(T, 7), H - 0.2, 9, { h: 5.4, mast: 6 }); pad(k, [(A[0] + C[0]) / 2 + 4, (A[1] + C[1]) / 2 + 6], 4.6, H + 5.2, 0.5); roofRow(k, S, 3, 14, H - 0.2, -3, 72);
  // the foot: granite in courses, a tall window between piers on the first two floors, the terraces over it
  for (const f of ft) {
    const l = f.len, main = sw(f), se = f.n[0] > 0.2 && f.n[1] > 0.2, GL = L(GRANITE, 1.2, 0.6);
    f.box('stone', 0, l, Y - 1.5, Y, -0.4, 0.12, GL), f.box('stone', -0.1, l + 0.1, 8.4, 9.1, -0.4, 0.2, GL); coping(f, Y, L(shade(GRANITE, 0.7)), 0.5);
    const mid = l / 2, wide = main ? 6.2 : 0, spans: [number, number][] = main ? [[0, mid - wide], [mid + wide, l]] : [[0, l]];
    for (const [a, b] of spans) {
      const n = Math.max(1, Math.round((b - a) / 6.4)), w = (b - a) / n; for (let i = 0; i <= n; i++) f.box('stone', Math.max(a, a + i * w - 0.5), Math.min(b, a + i * w + 0.5), -1, Y - 1.5, -0.5, 0.06, GL);
      for (let i = 0; i < n; i++) f.glass(a + i * w + 0.5, a + (i + 1) * w - 0.5, 9.1, Y - 1.5, -0.35, { nu: 4, nv: 2, col: MINT }), f.glass(a + i * w + 0.5, a + (i + 1) * w - 0.5, 4.6, 8.4, -0.35, { nu: 4, nv: 2, col: shade(MINT, 0.9) });
      f.box('stone', a, b, 4, 4.6, -0.5, 0.1, GL);
      if (main || se) shops(k, f, a, b, 4, n, ['office', 'cafe', 'market'], main ? ['gu_realty', 'gu_cafe'] : ['gu_gg24', 'gu_lunch', 'gu_print'], 74 + Math.round(a), { look: GL, top: 3.05, out: 0.06, pier: 1 }); else f.rect('stone', a, b, -1, 4, -0.02, GL);
      terrace(k, f, a + 0.6, b - 0.6, Y);
    }
    if (main) {
      // the way in: two storeys of glass, a long stone slab with the name, a square of glass doors under it
      for (const e of [-wide, wide]) f.box('stone', mid + e - 0.9, mid + e + 0.9, -1, Y - 1.5, -0.6, 0.9, GL); f.glass(mid - wide + 0.9, mid + wide - 0.9, 4.7, Y - 1.5, -0.5, { nu: 9, nv: 4, col: rgb(74, 86, 84) });
      hall(f, mid - wide + 0.9, mid + wide - 0.9, 0.05, 3.3, { d: -0.8, deep: 8, doors: [mid - 1.6, mid + 1.6], lifts: 3, gates: 0, desk: mid + 3.4, lights: 'discs', floor: rgb(120, 116, 110), wall: rgb(104, 100, 98), ceil: rgb(196, 192, 184), col: rgb(70, 72, 72), seed: 77, people: 0 });
      f.box('stone', mid - wide + 0.5, mid + wide - 0.5, 3.35, 4.75, -0.8, 1.9, L(rgb(168, 168, 166), 2, 1.4), true); f.letters('gu_byuk', mid, 3.68, 0.78, { col: rgb(46, 48, 52), d: 1.92, t: 0.09, day: 0.1, night: 1.3 });
      k.detail(() => { f.wash(mid - 5, mid + 5, 4.8, 7.4, 0.02, rgb(96, 92, 80)); for (const e of [-3.4, -1.1, 1.1, 3.4]) k.quad('lamp', f.at(mid + e - 0.12, 3.34, 0.9), f.at(mid + e + 0.12, 3.34, 0.9), f.at(mid + e + 0.12, 3.34, 1.15), f.at(mid + e - 0.12, 3.34, 1.15), L(rgb(255, 216, 168))); camera(f, mid + 4.6, 5, 0.9); });
      apron(k, f, 5.2, rgb(126, 122, 116), 0.5); strip(k, f, 1, mid - wide - 1.4, 3, 5, 81, { trees: 2, th: 5.6, col: GRANITE }), strip(k, f, mid + wide + 1.4, l - 1, 3, 5, 82, { trees: 2, th: 6, col: GRANITE }); bollards(k, f.xz(mid - 4, 4.6), f.xz(mid + 4, 4.6), 6);
    } else if (se) { apron(k, f, 3, rgb(126, 122, 116), 0.5); racks(k, f.xz(4, 2.2), f.xz(9, 2.2), 7); }
    else service(k, f, 8, { at: 4, col: GRANITE });
  }
}

const SAND = rgb(158, 142, 122), SEA = rgb(70, 86, 85), BLUE = rgb(44, 72, 128);
export function nsTower(k: Kit) {
  const Q: V2[] = [[-3468.9, 3959.4], [-3530.4, 3948.6], [-3537.5, 3990], [-3476.5, 4002.2]], Y = 23.4, H = 62, F5 = 4.55, G = 5.2;
  const q = (s: number, t: number) => on(Q, s, t), T: V2[] = [q(0.26, 0.02), q(0.985, 0.02), q(0.985, 0.975), q(0.26, 0.975)];
  for (const f of k.faces(Q)) {
    const l = f.len, north = f.n[1] < -0.8, west = f.n[0] < -0.8, south = f.n[1] > 0.8, SL = L(SAND, 2.2, 1.2);
    if (north || west) {
      const a = west ? 0 : 0, b = l;
      // five storeys: broad sand bands, green glass deep behind them, white posts
      f.glass(a, b, G, Y, -0.5, { nu: Math.round((b - a) / 1.5), nv: 12, col: SEA, line: 0.035 });
      for (let j = 0; j < 5; j++) { const y = G + j * F5 - 0.55; f.box('stone', a, b, y, y + (j === 4 ? 1.1 : 1.35), -0.55, 0.3, SL); k.detail(() => { for (let u = a + 1.5; u < b; u += 1.5) f.box('metal', u - 0.045, u + 0.045, y + 1.35, y + F5, -0.5, -0.34, L(rgb(196, 202, 200))); f.box('metal', a, b, y + 2.6, y + 2.68, -0.5, -0.36, L(rgb(196, 202, 200))); }); }
      for (let i = 0; i <= 5; i++) { const u = a + 0.45 + (i * (b - a - 0.9)) / 5; f.box('stone', u - 0.45, u + 0.45, -1, Y, -0.6, 0.05, SL); }
      if (west) shops(k, f, 1, l - 1, G - 0.6, 5, ['market', 'market', 'office', 'cafe', 'office'], ['gu_gg', 'gu_gg', 'gu_realty', 'gu_cafe', 'gu_med'], 91, { look: SL, board: [rgb(44, 92, 78), rgb(44, 92, 78), rgb(150, 142, 128), rgb(70, 62, 54)], out: 0.05, letter: rgb(226, 222, 212) });
      else { shops(k, f, 1, l * 0.42, G - 0.6, 4, ['bank', 'office', 'cafe', 'bakery'], ['gu_bank', 'gu_med', 'gu_pharm', 'gu_soup'], 95, { look: SL, board: [rgb(66, 78, 96), rgb(140, 124, 104)], out: 0.05 }), shops(k, f, l * 0.58, l - 1, G - 0.6, 4, ['cafe', 'bakery', 'office', 'beauty'], ['gu_cafe', null, 'gu_dent', 'gu_hair'], 99, { look: SL, board: [rgb(104, 86, 66), rgb(140, 124, 104)], out: 0.05 });
        hall(f, l * 0.42, l * 0.58, 0.05, 4.4, { d: -0.7, deep: 8, doors: [l * 0.47, l * 0.53], lifts: 4, gates: 0, desk: l * 0.555, lights: 'lines', floor: rgb(146, 140, 130), wall: rgb(160, 146, 126), ceil: rgb(206, 202, 194), col: rgb(74, 74, 72), seed: 103, people: 0 }); awning(k, f, l * 0.42, l * 0.58, 4.2, 0.35, 2.4, L(DARK, 2, 0), 1.2); f.letters('gu_ns', l * 0.5, 4.75, 1, { col: rgb(226, 224, 216), d: 0.32, t: 0.1, day: 0.15, night: 1.6 }); }
      k.detail(() => { f.letters(west ? 'gu_gym' : 'gu_dent', l * 0.3, G + F5 * 2 - 0.25, 0.75, { col: rgb(72, 60, 50), d: 0.31, t: 0.07, night: 1.3 }), f.letters('gu_med', l * 0.74, G + F5 - 0.25, 0.75, { col: rgb(72, 60, 50), d: 0.31, t: 0.07, night: 1.3 }); f.wash(1, l - 1, G - 0.6, 3.6, 0.02, rgb(90, 84, 70)); });
      apron(k, f, 4.6, rgb(138, 134, 126), 0.5), strip(k, f, 2, l * 0.4, 3.3, 4.5, 104, { trees: west ? 2 : 3, th: 7 }), strip(k, f, l * 0.62, l - 2, 3.3, 4.5, 105, { trees: west ? 2 : 3, th: 7.4 }); racks(k, f.xz(l * 0.43, 3.6), f.xz(l * 0.49, 3.6), 5);
    } else {
      // the car park: white parapets that lean out one over the other, thin blades down all of them, dark gaps between
      f.rect('conc', 0, l, 0, Y, -2.2, L(rgb(50, 52, 54), 3, 3)); const w0 = south ? 0 : 0;
      for (let j = 0; j < 6; j++) { const y = 3.9 + j * 3.25, P = (u: number, v: number, d: number) => f.at(u, v, d), W = { col: rgb(184, 186, 188), aux: [3, 0, 0] as [number, number, number] }; k.quad('metal', P(w0, y, 0.05), P(l, y, 0.05), P(l, y + 1.55, 0.75), P(w0, y + 1.55, 0.75), W), k.quad('metal', P(w0, y + 1.55, 0.75), P(l, y + 1.55, 0.75), P(l, y + 1.55, -0.2), P(w0, y + 1.55, -0.2), W), k.quad('metal', P(l, y, 0.05), P(w0, y, 0.05), P(w0, y, -2.2), P(l, y, -2.2), L(rgb(120, 122, 122))); k.detail(() => { for (let u = 3; u < l; u += 5.4) k.quad('lamp', P(u, y - 0.02, -1.4), P(u + 1.2, y - 0.02, -1.4), P(u + 1.2, y - 0.02, -1.25), P(u, y - 0.02, -1.25), L(rgb(206, 214, 210))); }); }
      k.detail(() => { for (let u = 0.6; u < l; u += 1.9) k.bar('metal', f.at(u, 3.6, 0.3), f.at(u, Y + 0.6, 0.95), 0.07, 0.16, L(rgb(206, 208, 208))); });
      for (let u = 0.5; u < l + 0.1; u += (l - 1) / 7) f.box('conc', u - 0.4, u + 0.4, 0, Y, -1.4, -0.6, L(rgb(140, 140, 138), 3, 3)); f.box('metal', 0, l, Y - 0.3, Y + 0.2, -2.2, 0.9, L(rgb(190, 192, 192), 3, 0), true);
      f.rect('stone', 0, l * 0.3, -1, 3.9, 0, SL), f.rect('stone', l * 0.62, l, -1, 3.9, 0, SL); service(k, f, 3.6, { at: l * 0.66, col: SAND }); f.box('stone', l * 0.3, l * 0.3 + 0.5, 0, 3.9, -2, 0.3, SL), f.box('stone', l * 0.62 - 0.5, l * 0.62, 0, 3.9, -2, 0.3, SL);
      k.detail(() => { f.letters('gu_parcel', l * 0.46, 3.95, 0.5, { col: rgb(70, 72, 74), d: 0.3, t: 0.05 }); f.box('metal', l * 0.31, l * 0.61, 3.3, 3.5, -0.3, -0.1, L(rgb(170, 138, 52), 0.5, 0)); meters(f, 2, 1.2, 4); const p = f.xz(l * 0.45, 0.8); post(k, p[0], p[1], 3.4, 0.4); camera(f, l * 0.3 + 0.6, 3.5, 0.3); });
    }
  }
  k.cap('conc', Q, Y, L(rgb(116, 116, 112)), false, [T]);
  for (const f of k.faces(Q)) f.box('stone', 0, f.len, Y, Y + 0.9, -0.4, 0.3, L(SAND, 2.2, 1.2), true), coping(f, Y + 0.9, L(shade(SAND, 0.7)), 0.45);
  // the box of glass: a dark joint under it, white rails close together, a fall of blue down two of its sides
  for (const f of k.faces(T)) {
    const l = f.len, n = 9, y0 = Y + 1.4; f.rect('metal', 0, l, Y, y0, -0.8, L(rgb(58, 52, 46))); slat(f, -0.3, l + 0.3, y0 - 0.15, y0 + 0.35, -0.8, 0.5, L(rgb(66, 58, 50)));
    skin(f, 0, l, y0, H, { n, glass: SEA, w: 1.25, band: 0.3, out: 0.16, col: rgb(150, 170, 168), rows: 4, seed: 111, open: 0.05, vent: 0, post: [0.07, 0.14], postCol: rgb(150, 170, 168), d: 0.3 });
    for (let j = 0; j < n * 3; j++) slat(f, 0, l, y0 + ((j + 0.66) * (H - y0)) / (n * 3), y0 + ((j + 0.66) * (H - y0)) / (n * 3) + 0.1, 0.3, 0.5, L(rgb(142, 164, 162)));
    const R = rng(112); if (f.n[1] < -0.8 || f.n[0] < -0.8) for (const [s, w] of f.n[1] < -0.8 ? [[0.14, 0.1], [0.62, 0.05]] : [[0.66, 0.16]]) for (let j = 0; j < n; j++) { const y = y0 + (j * (H - y0)) / n, e = (H - y0) / n; f.glass(l * s + (R() - 0.5) * 2.5, l * (s + w) + (R() - 0.5) * 2.5, y + 0.3, y + e, 0.36, { nu: 3, nv: 2, col: BLUE, line: 0.04 }); }
    f.box('metal', -0.05, l + 0.05, H, H + 1.3, 0, 0.35, L(rgb(154, 168, 166), 1.25, 1.3), true); if (f.n[1] < -0.8 || f.n[0] < -0.8) f.letters('gu_ns', f.n[1] < -0.8 ? l * 0.82 : l * 0.2, H - 2.3, 1.7, { col: rgb(206, 212, 210), d: 0.55, t: 0.2, day: 0.12, night: 1.7 });
  }
  k.cap('conc', T, H, L(rgb(140, 96, 62))); topGear(k, inset(T, 9), H, 13, { h: 5, mast: 5 }); const s = k.faces(T).find((f) => f.n[1] > 0.8)!; roofRow(k, s, 2, 18, H, -3, 113, { units: 9 }); hut(k, s, s.len - 8, -8, 5, 4, H, 4.4, L(rgb(176, 178, 176), 2, 1));
  k.detail(() => { const d = k.faces(Q)[3]; for (let i = 0; i < 5; i++) { const p = d.xz(4 + i * 6, -6); tree(k, p[0], p[1], 3.4, 120 + i, { y: Y }); } });
}

const PALE = rgb(186, 190, 194), INK = rgb(40, 48, 58);
/** White panels across black glass, a row a storey, broken into lengths that step up and down by a third. */
function strata(k: Kit, f: Face, u0: number, u1: number, y0: number, y1: number, n: number, seed: number, dense = 1) {
  const R = rng(seed), h = (y1 - y0) / n; f.glass(u0, u1, y0, y1, 0, { nu: Math.round((u1 - u0) / 1.4), nv: n * 3, col: INK, line: 0.03 });
  for (let j = 0; j < n; j++) { let u = u0; while (u < u1 - 0.05) { const w = Math.min(u1 - u, 4 + Math.floor(R() * 6) * 2.1), up = R() < 0.35 ? 0.42 : 0, t = R() < 0.3 ? 0.85 : 1.3 * dense; f.rect('metal', u, u + w, y0 + j * h + up, y0 + j * h + up + t, 0.14, L(shade(PALE, 0.94 + 0.1 * R()), 2.1, 0)); u += w; } }
  k.detail(() => { for (let u = u0 + 1.4; u < u1; u += 1.4) f.rect('metal', u - 0.03, u + 0.03, y0, y1, 0.06, L(rgb(70, 78, 88))); for (let i = 0; i < (u1 - u0) * n * 0.03; i++) { const a = u0 + Math.floor(R() * ((u1 - u0) / 1.4 - 1)) * 1.4, y = y0 + Math.floor(R() * n) * h + 1.9; k.quad('conc', f.at(a + 0.05, y, 0.45), f.at(a + 1.35, y, 0.45), f.at(a + 1.35, y + 0.9, 0.08), f.at(a + 0.05, y + 0.9, 0.08), L(rgb(30, 36, 42))); } });
}
/** Black glass with white blades upright, close together. */
function blades(k: Kit, f: Face, u0: number, u1: number, y0: number, y1: number, n: number, seed: number) {
  f.glass(u0, u1, y0, y1, 0, { nu: Math.round((u1 - u0) / 1.2), nv: n * 2, col: INK, line: 0.03 }); const R = rng(seed);
  for (let u = u0 + 1.2; u < u1 - 0.5; u += 2.4) f.rect('metal', u - 0.08, u + 0.08, y0, y1, 0.3, L(PALE)), k.quad('metal', f.at(u - 0.08, y0, 0), f.at(u - 0.08, y0, 0.3), f.at(u - 0.08, y1, 0.3), f.at(u - 0.08, y1, 0), L(PALE)), k.quad('metal', f.at(u + 0.08, y0, 0.3), f.at(u + 0.08, y0, 0), f.at(u + 0.08, y1, 0), f.at(u + 0.08, y1, 0.3), L(PALE));
  k.detail(() => { const h = (y1 - y0) / n; for (let j = 1; j < n; j++) f.box('metal', u0, u1, y0 + j * h - 0.05, y0 + j * h + 0.05, 0, 0.1, L(rgb(80, 88, 98))); for (let i = 0; i < n; i++) { const a = u0 + Math.floor(R() * ((u1 - u0) / 1.2 - 1)) * 1.2; f.rect('metal', a + 0.05, a + 1.15, y0 + i * h + 0.3, y0 + i * h + 1.2, 0.05, L(rgb(28, 32, 38))); } });
}
export function sqTower(k: Kit) {
  const P: V2[] = [[-3381.9, 4324.1], [-3387.9, 4354.3], [-3346.7, 4362.3], [-3351.8, 4387.6], [-3414, 4375.4], [-3403, 4319.9]], Y = 10.4, H = 73, N = 16, FR = L(rgb(178, 182, 186), 1.5, 1.5);
  const foot: V2[] = [[-3380.5, 4323.2], [-3386, 4352.2], [-3343.25, 4360.6], [-3340.15, 4365.25], [-3344.1, 4393.05], [-3414.4, 4381.6], [-3415.4, 4376], [-3404.6, 4318.6]], names = ['gu_gg24', 'gu_soup', 'gu_cafe', 'gu_sq', 'gu_hair', 'gu_pharm', 'gu_realty'] as const;
  for (const f of k.faces(P)) {
    const l = f.len, n = f.n, west = n[0] < -0.8, south = n[1] > 0.8, top = H;
    if (west) { strata(k, f, 0, l, Y, Y + 3 * 3.9, 3, 131); const h = (top - Y) / N, c = l * 0.44; strata(k, f, c, l, Y + 3 * 3.9, top, N - 3, 132); blades(k, f, 0, c, Y + 3 * 3.9, top, N - 3, 133); void h; down(k, f, 'gu_sq', c + 3, top - 1.4, 1.5, rgb(226, 228, 230), 0.18); }
    else if (south) { strata(k, f, 0, l, Y, top, N, 134); }
    else if (n[0] > 0.8 && l < 28) blades(k, f, 0, l, Y, top, N, 135);
    else if (n[1] < -0.8 && l < 24) { blades(k, f, 0, l * 0.44, Y, top, N, 136), blades(k, f, l * 0.56, l, Y, top, N, 137), f.glass(l * 0.44, l * 0.56, Y, top, -0.9, { nu: 2, nv: N * 2, col: shade(INK, 0.6) }); for (const u of [0.44, 0.56]) { const w = u < 0.5 ? new Face(k, f.xz(l * u, 0), f.xz(l * u, -0.9)) : new Face(k, f.xz(l * u, -0.9), f.xz(l * u, 0)); w.rect('metal', 0, 0.9, Y, top, 0, L(INK)); } }
    else strata(k, f, 0, l, Y, top, N, 138 + Math.round(l), n[1] < -0.8 ? 0.85 : 1.35);
    f.box('metal', -0.06, l + 0.06, top, top + 1.5, -0.5, 0.2, L(rgb(150, 156, 162), 2.1, 1.5)); coping(f, top + 1.5, L(rgb(110, 116, 122)), 0.55); if (south) f.letters('gu_sq', l - 8, top - 2.6, 1.5, { col: rgb(206, 96, 62), d: 0.2, t: 0.15, day: 0.15, night: 1.8, fit: 13 });
  }
  k.cap('conc', P, H, L(rgb(122, 116, 108))), k.cap('stone', foot, Y, L(rgb(132, 132, 128), 0.9, 0.9), false, [P]);
  // the foot: leaning white frames two storeys high, each with a shop; a grey board over the door
  for (const [i, f] of k.faces(foot).entries()) {
    const l = f.len; if (l < 8) { f.rect('stone', 0, l, -1, Y, 0, FR); continue; }
    const m = Math.max(1, Math.round(l / 8.6)), w = l / m, gard = f.n[0] > 0.8 && l > 25 || (f.n[1] < -0.8 && l > 30), nm = (q: number) => names[(i * 2 + q) % names.length], door = f.n[1] > 0.8 || f.n[0] < -0.8 ? Math.floor(m / 2) : -1;
    f.box('stone', 0, l, Y - 2, Y + 0.7, -0.6, 0.35, FR); coping(f, Y + 0.7, L(rgb(120, 124, 128)), 0.9);
    for (let q = 0; q <= m; q++) { const c = Math.min(l - 0.7, Math.max(0.7, q * w)), a = (x: number, y: number, d: number) => f.at(x, y, d), s = q % 2 ? 0.5 : -0.5; for (const [x0, x1, t] of [[c - 0.7, c + 0.7, 0.35]] as const) k.quad('stone', a(x0 + s, -0.5, t), a(x1 + s, -0.5, t), a(x1, Y - 2, t), a(x0, Y - 2, t), FR), k.quad('stone', a(x0 + s, -0.5, -0.6), a(x0 + s, -0.5, t), a(x0, Y - 2, t), a(x0, Y - 2, -0.6), FR), k.quad('stone', a(x1 + s, -0.5, t), a(x1 + s, -0.5, -0.6), a(x1, Y - 2, -0.6), a(x1, Y - 2, t), FR); }
    for (let q = 0; q < m; q++) {
      const a = q * w + 1.2, b = (q + 1) * w - 1.2; f.box('metal', a - 0.6, b + 0.6, 4.1, 5, -0.6, 0.02, L(rgb(112, 116, 122), 1.3, 0)); f.glass(a - 0.7, b + 0.7, 5, Y - 2, -0.5, { nu: 5, nv: 2, col: rgb(56, 62, 68), use: 2 });
      if (q === door) { hall(f, a - 0.6, b + 0.6, 0.05, 4.1, { d: -0.6, deep: 9, doors: [(a + b) / 2 - 1, (a + b) / 2 + 1], lifts: 4, gates: 0, desk: NaN, lights: 'zigzag', floor: rgb(136, 134, 130), wall: rgb(96, 94, 92), ceil: rgb(120, 116, 110), col: rgb(66, 70, 74), seed: 140 + i, people: 0 }); f.letters('gu_sq', (a + b) / 2, 4.3, 0.5, { col: rgb(204, 98, 62), d: 0.04, t: 0.07, day: 0.15, night: 1.6, fit: 4.6 }); k.detail(() => { const p = f.xz(a - 0.3, 1.6); k.box('metal', p[0], 0, p[1], 0.35, 1.7, 0.1, Math.atan2(-f.t[1], f.t[0]), L(DARK)); }); }
      else if (gard || q % 3 === 2) { f.glass(a - 0.7, b + 0.7, 0.1, 4.1, -0.4, { nu: 5, nv: 2, col: rgb(56, 62, 68), use: 2 }); k.detail(() => { for (let s = 0; s <= 5; s++) { const u = a - 0.7 + ((b - a + 1.4) * s) / 5; f.box('metal', u - 0.03, u + 0.03, 0, 4.1, -0.4, -0.32, L(DARK)); } f.letters(nm(q) as never, (a + b) / 2, 4.3, 0.46, { col: rgb(226, 224, 216), d: 0.04, t: 0.06, night: 1.5 }); }); }
      else { shops(k, f, a - 0.6, b + 0.6, 4.1, 1, [(['market', 'cafe', 'office', 'beauty', 'bakery', 'bank'] as const)[(i + q) % 6]], [nm(q)], 150 + i * 9 + q, { look: FR, top: 3.15, pier: 0.3, d: 0.05, board: [rgb(50, 54, 58), rgb(150, 72, 48), rgb(178, 172, 158)] }); }
      k.detail(() => { f.wash(a, b, 5, 7.6, -0.02, rgb(86, 84, 78)); if (q % 2) f.box('metal', a, a + 1.9, 5.5, 7.9, -0.45, -0.4, L(rgb(70, 74, 78), 0, 0.11)); });
    }
    apron(k, f, 4.8, rgb(144, 142, 136), 0.6); if (!gard) { strip(k, f, 2, l * 0.42, 3.6, 4.6, 160 + i, { trees: l > 25 ? 2 : 0, th: 6.4 }), strip(k, f, l * 0.6, l - 2, 3.6, 4.6, 161 + i, { trees: l > 25 ? 1 : 0, th: 6 }); if (l > 25) { racks(k, f.xz(l * 0.46, 4), f.xz(l * 0.55, 4), 5), rail(k, f.xz(0, 5.1), f.xz(l, 5.1)); } }
  }
  // the garden in the arm: clipped pines, a path with benches, a wood frame
  const g = (s: number, t: number): V2 => [-3377 + s * 32 - t * -1 * 0, 4324 + t * 32 + s * 5.5], r = (a: number, b: number, c: number, d: number): V2[] => [g(a, b), g(c, b), g(c, d), g(a, d)];
  paving(k, r(0, 0.02, 1, 1), rgb(138, 134, 126), 0.5); bed(k, r(0.3, 0.05, 0.95, 0.34), { seed: 171, h: 0.4, pines: [5, 6, 4.6], dense: 1 }), bed(k, r(0.42, 0.5, 0.97, 0.86), { seed: 172, h: 0.4, pines: [5.4], dense: 1.1 }); for (const [s, t, h] of [[0.5, 0.2, 7], [0.85, 0.24, 7.6], [0.55, 0.66, 6.6], [0.9, 0.7, 7.2], [0.72, 0.58, 6]]) { const p = g(s, t); tree(k, p[0], p[1], h, 173 + Math.round(s * 20)); }
  k.detail(() => { bench(k, g(0.5, 0.41), g(0.57, 0.41), { wood: true }), bench(k, g(0.66, 0.43), g(0.73, 0.43), { wood: true }), bench(k, g(0.2, 0.3), g(0.2, 0.37), { wood: true }); const a = g(0.16, 0.56), yaw = 0; for (const [x, z] of [[0, 0], [5, 0], [0, 4], [5, 4]]) k.box('metal', a[0] + x, 0, a[1] + z, 0.09, 2.7, 0.09, yaw, L(WOOD)); for (let i = 0; i < 9; i++) k.bar('metal', [a[0] - 0.4, 2.75, a[1] + i * 0.5], [a[0] + 5.4, 2.75, a[1] + i * 0.5], 0.07, 0.14, L(WOOD)); const p = g(0.34, 0.45); post(k, p[0], p[1], 4.4, 0.3); });
  // the roof of the west arm and the east
  const wf = k.faces(P).find((f) => f.n[0] < -0.8)!, sf = k.faces(P).find((f) => f.n[1] > 0.8)!; hut(k, wf, 20, -10, 8, 6, H, 5.6, L(rgb(156, 160, 164), 2.1, 1.4)), hut(k, sf, 18, -13, 9, 5, H, 4.2, L(rgb(156, 160, 164), 2.1, 1.4)); { const c = wf.xz(20, -10); pad(k, c, 5, H + 6.1, 0.2); } roofRow(k, sf, 30, 56, H, -4, 181, { units: 12 }); topGear(k, [sf.xz(30, -6), sf.xz(56, -6), sf.xz(56, -20), sf.xz(30, -20)], H, 182, { h: 3.6 }); drain(wf, 0.4, Y, H, 0, INK);
}
