// 마포대로's east side by 마포역: the black block of scattered tall windows, the tower full of clinics, the old garden hotel.
import { Face, inset, rgb, rng, type Kit, type RGB, type V2 } from '../../kit';
import { fitOut, type Trade } from '../../trades';
import { camera, doors } from '../ydp/fittings';
import { awning, back, coping, DARK, fin, floors, front, grid, hedge, L, parapet, roofRow, service, skin, slat, spans, STEEL, topGear, WHITE, type Span } from './parts';

/** 마포대로 92: polished black stone, tall windows in white frames strewn over it, steel columns at its foot, a bridge over the stair beside it. */
export function blackBlock(k: Kit) {
  const n0: V2 = [2149.55, 1683.55], W: V2 = [2114.8, 1716.3], S: V2 = [2128.8, 1731.25], e0: V2 = [2159.95, 1704], e1: V2 = [2159.25, 1703.2], E: V2 = [2175.05, 1688.7], n2: V2 = [2165.7, 1678.6], n1: V2 = [2154.3, 1688.8];
  const NW = new Face(k, n0, W), SW = new Face(k, W, S), SE = new Face(k, S, e0), NE = new Face(k, n1, n0), w = NW.len;
  const st = L(rgb(58, 61, 68), 1.25, 0.95), G = 7.6, F = 4.7, n = 18, T = G + n * F, white = L(rgb(206, 208, 208)), sky = rgb(66, 100, 140), main = [n0, W, S, e0, n1];
  const r = rng(404);
  /** Tall lights, a storey high each, standing in rows but never over one another: slits, singles of five panes, a few doubles; a thin white frame (849064786212557). */
  const strew = (f: Face, u0: number, u1: number, y0: number, m: number) => {
    const c = Math.max(1, Math.round((u1 - u0) / 2.75));
    for (let j = 0; j < m; j++)
      for (let i = 0; i < c; i++) {
        const q = r();
        if (q < 0.09) continue;
        const ww = q < 0.42 ? 0.22 : q < 0.9 ? 0.76 : 1.5, u = u0 + (i + 0.5) * ((u1 - u0) / c) - ww / 2 + (r() - 0.5) * 1.05, y = y0 + j * F + (j ? 0.1 : 0.7), h = j ? 4.5 : 3.7, fr = 0.05;
        f.glass(u, u + ww, y, y + h, 0.02, { nu: 1, nv: ww > 0.5 ? 5 : 1, col: sky, line: 0.011 });
        k.detail(() => { if (ww > 0.5) for (let p = 1; p < 5; p++) f.rect('metal', u, u + ww, y + (p * h) / 5 - 0.015, y + (p * h) / 5 + 0.015, 0.03, L(rgb(44, 54, 70))); });
        k.detail(() => {
          for (const [a, b, p, s] of [[u - fr, u, y - fr, y + h + fr], [u + ww, u + ww + fr, y - fr, y + h + fr], [u, u + ww, y - fr, y], [u, u + ww, y + h, y + h + fr]]) f.rect('metal', a, b, p, s, 0.05, white);
        });
      }
  };
  for (const f of [NW, SW]) f.rect('stone', 0, f.len, G, T, 0, st);
  strew(NW, 0.8, w - 0.8, G + 0.6, n - 1);
  strew(SW, 0.8, SW.len - 0.8, G + 0.4, n - 1);
  back(k, SE, 0, T, 22, st, sky);
  NE.rect('stone', 0, NE.len, 0, T, 0, st);
  const X = new Face(k, e0, n1);
  X.rect('stone', 0, X.len, 0, T, 0, st);
  strew(X, 1, X.len - 1, G + F * 5, n - 6);
  topGear(k, inset(parapet(k, 'stone', main, T, 1.5, 0.5, st), 2), T - 1.5, 27, { col: rgb(74, 76, 82), h: 3.6, mast: 3 });

  // the hall behind round steel columns, two storeys of glass
  k.quad('metal', NW.at(0, G, -3.4), NW.at(w, G, -3.4), NW.at(w, G, 0), NW.at(0, G, 0), L(rgb(48, 50, 56)));
  NW.rect('stone', w - 5.6, w, 0, G, 0, st);
  new Face(k, NW.xz(w - 5.6, 0), NW.xz(w - 5.6, -3.4)).rect('stone', 0, 3.4, 0, G, 0, st);
  new Face(k, NW.xz(0.02, -3.4), NW.xz(0.02, 0)).rect('stone', 0, 3.4, 0, G, 0, st);
  // (from the left: a café, the house's door, dark boards, the sales office, a shop)
  const bx = [0, 0.9, 7.75, 14.6, 21.45, 28.3, 35.15, w - 5.6].filter((v) => v <= w - 5.6), Z = -3.3;
  for (const [i, t] of (['cafe', 'cafe', 'lobby', 'office', 'bank', 'cafe'] as const).entries()) if (bx[i + 1] - bx[i] > 1.5) fitOut(k, NW, bx[i], bx[i + 1], 0.45, 4.2, Z, [t], i);
  NW.rect('stone', 0, w - 5.6, 0, 0.45, Z + 0.02, L(rgb(96, 98, 100), 1.2, 0)), k.quad('stone', NW.at(0, 0.45, -0.1), NW.at(w - 5.6, 0.45, -0.1), NW.at(w - 5.6, 0.45, Z), NW.at(0, 0.45, Z), L(rgb(108, 110, 110), 0.9, 0.9));
  for (let i = 0; i < 3; i++) NW.box('stone', 0, w - 5.6, 0, 0.45 - i * 0.15, -0.1, 0.25 + i * 0.35, L(rgb(132, 132, 128), 1.5, 0));
  { const a = bx[2] + 0.5, b = bx[3] - 0.5, br = L(rgb(112, 88, 66)); // the door: a dark hood, leaves between bronze slats, two braces seen through the glass over it
    NW.box('metal', a, b, 3.75, 4.1, Z, -1.1, L(rgb(44, 46, 50)), true), k.detail(() => { for (let u = a; u < b; u += 0.3) if (u < a + 2 || u > b - 2.1) NW.box('metal', u, u + 0.09, 0.45, 3.75, Z + 0.02, Z + 0.3, br); for (const u of [a + 1.4, b - 1.4]) k.quad('lamp', NW.at(u - 0.12, 3.74, -1.9), NW.at(u + 0.12, 3.74, -1.9), NW.at(u + 0.12, 3.74, -1.66), NW.at(u - 0.12, 3.74, -1.66), L(rgb(255, 214, 160))); k.bar('metal', NW.at(a, 7.2, Z - 0.4), NW.at(a + 1.9, 5.2, Z - 0.4), 0.2, 0.2, L(rgb(168, 170, 170))), k.bar('metal', NW.at(b, 7.2, Z - 0.4), NW.at(b - 1.9, 5.2, Z - 0.4), 0.2, 0.2, L(rgb(168, 170, 170))); });
    doors(NW, a + 2.1, b - 2.1, 0.46, 2.9, Z + 0.06, br), NW.box('conc', a + 1.6, b - 1.6, 0.45, 0.465, -2.6, -1.2, L(rgb(48, 50, 52))), NW.wash(a, b, 3.7, 0.5, Z + 0.34, rgb(46, 38, 26)); }
  { const a = bx[4] + 0.6, b = bx[5] - 0.5; // the sales office: a blue picture of towers across its glass, a flag banner
    NW.box('metal', a, b, 4.3, 4.95, Z + 0.1, Z + 0.3, L(rgb(44, 48, 62))), NW.letters('gongdeok_opening', a + 1.4, 4.42, 0.36, { col: WHITE, d: Z + 0.3, t: 0.03, day: 0.12, night: 1 }), NW.letters('gongdeok_lease', b - 1.3, 4.45, 0.3, { col: rgb(206, 170, 110), d: Z + 0.3, t: 0.03, day: 0.1, night: 1 });
    k.detail(() => { NW.pic('g_film', a + 1.9, b, 0.9, 3.5, Z + 0.02, 0.15, 0, 'sign'), NW.plate('metal', [[a + 0.5, 0.6], [a + 1.1, 0.6], [a + 1.1, 2.9], [a + 0.8, 3.2], [a + 0.5, 3]], Z + 1.2, Z + 1.22, L(rgb(60, 66, 104))); });
    for (const [p, c] of [[bx[3] + 1.2, rgb(40, 42, 48)], [bx[3] + 2.9, rgb(66, 74, 92)], [bx[3] + 4.6, rgb(40, 42, 48)]] as [number, RGB][]) k.detail(() => { NW.box('metal', p, p + 1.3, 0.5, 3.1, Z + 0.02, Z + 0.06, L(c)); for (let q = 0; q < 5; q++) NW.rect('metal', p + 0.2, p + 0.95 - (q % 3) * 0.15, 1.2 + q * 0.2, 1.26 + q * 0.2, Z + 0.065, L(rgb(160, 158, 150))); });
    k.detail(() => { NW.box('metal', bx[3] + 0.6, bx[5], 1.35, 1.4, -0.45, -0.4, L(STEEL)); for (let u = bx[3] + 0.6; u < bx[5]; u += 1.3) NW.box('metal', u, u + 0.04, 0.45, 1.35, -0.45, -0.41, L(STEEL)); }); }
  NW.box('metal', 0, w - 5.6, 4.2, 4.7, -3.4, -2.9, L(DARK));
  NW.glass(0, w - 5.6, 4.7, G, -3.25, { nu: 26, nv: 1, col: rgb(64, 80, 92), use: 3, line: 0.04 });
  for (let i = 0; i < 7; i++) {
    const p = NW.xz(0.9 + i * 6.85, -0.75);
    if (0.9 + i * 6.85 < w - 6) k.tube('metal', p[0], p[1], 0.46, 0, G, L(rgb(142, 146, 150)), 20);
  }
  k.detail(() => {
    for (let u = 1.7; u < w - 6; u += 1.7) NW.box('metal', u - 0.03, u + 0.03, 0, G, -3.3, -3.2, L(DARK));
    // tenants' names on the stone, opening boards on the blind bay
    for (const [a, b, c, d] of [[w - 4.9, w - 4.85, 0.6, 4.7], [w - 3.35, w - 3.3, 0.6, 4.7], [w - 4.9, w - 3.3, 4.65, 4.7], [w - 4.9, w - 3.3, 0.6, 0.65]]) NW.box('metal', a, b, c, d, 0, 0.09, white);
    NW.box('metal', w - 4.8, w - 3.4, 2.0, 4.0, 0.02, 0.07, L(rgb(168, 160, 152))), NW.pic('g_film', w - 4.75, w - 3.45, 2.3, 3.0, 0.075, 0.1, 0, 'sign'), NW.rect('metal', w - 4.8, w - 3.4, 1.0, 1.95, 0.03, L(rgb(34, 36, 40)));
    for (const [u, y] of [[w - 2.2, 4.4]]) NW.glass(u, u + 0.7, y, y + 2.7, 0.02, { nu: 1, nv: 3, col: sky, line: 0.03, dark: false });
  });
  const s = { col: WHITE, side: rgb(120, 122, 126), day: 0.15, night: 1.2, d: 0.03, t: 0.1 };
  NW.letters('gongdeok_haeoreum', 12, G + 0.18, 0.62, s);
  NW.letters('gongdeok_mutual', 26.5, G + 0.18, 0.62, s);
  NW.letters('gongdeok_opening', w - 4.1, 3.55, 0.28, { ...s, col: rgb(60, 58, 56), d: 0.075, t: 0, day: 0, night: 0.1 });
  NW.box('stone', w - 8.6, w - 6.3, 0, 1.15, 0.9, 1.2, L(rgb(168, 166, 158), 2.3, 0), true), NW.letters('gongdeok_mutual', w - 7.4, 0.55, 0.28, { col: rgb(56, 76, 110), d: 1.205, t: 0.02, day: 0, night: 0.2 });
  front(k, SW, 0, SW.len, 0, G - 2.6, 4, 1, ['office', 'cafe'], 4, { look: st, deep: 0.5 });
  SW.rect('stone', 0, SW.len, G - 2.6, G, 0.01, st);

  // the wing: a black gate as deep as the block, a great stair rising through it, a bridge of blue glass across its head
  const B = new Face(k, n2, n1), D = 13, Y = 29, y0 = 21, y1 = 26.5;
  for (const [a, b] of [[E, n2], [e1, E]] as [V2, V2][]) {
    const f = new Face(k, a, b);
    f.rect('stone', 0, f.len, 0, Y, 0, st);
    if (f.len > 15) strew(f, 1, f.len - 1, 5, 5);
  }
  B.box('stone', 0, 1.6, 0, Y, -D, 0, st);
  B.box('metal', 1.6, B.len, y0 - 1, y0, -D, 0.25, L(rgb(52, 54, 60)));
  B.glass(1.6, B.len, y0, y1, 0.1, { nu: 9, nv: 3, col: rgb(82, 128, 164), line: 0.03, use: 3 });
  B.box('metal', 1.6, B.len, y1, y1 + 0.8, -D, 0.25, L(rgb(52, 54, 60)));
  for (let i = 0; i < 11; i++) B.box('metal', 1.6 + i * 1.25, 1.85 + i * 1.25, y1 + 0.8, Y + 1.4, -D, 0.2, L(rgb(46, 48, 54)));
  const g = L(rgb(150, 148, 144), 1.2, 0), m = 34;
  for (let i = 0; i < m; i++) B.box('stone', 2.4, B.len - 1.2, 0, 0.17 * (i + 1), -0.6 - (i + 1) * 0.34, -0.6 - i * 0.34, g);
  B.rect('stone', 1.6, B.len, 0, y0 - 1, -D + 0.02, st);
  B.glass(3, B.len - 2, 6, 16, -D + 0.06, { nu: 6, nv: 4, col: rgb(70, 92, 110), use: 3, line: 0.05 });
  k.detail(() => {
    for (const u of [2.5, B.len / 2, B.len - 1.3]) k.bar('metal', B.at(u, 1.05, -0.7), B.at(u, 6.75, -12.1), 0.06, 0.06, L(STEEL));
  });
  k.cap('conc', [E, n2, n1, e1], Y - 0.02, L(rgb(96, 98, 100), 1.5, 1.5));
  // ---- hedges with small pines along the pavement, the back, the roof
  hedge(k, NW, 1.2, 12.5, 2.2, 3.3, L(rgb(120, 120, 116), 1.2, 0), 591, 0.3, 0.42), hedge(k, NW, 17.5, 26, 2.2, 3.3, L(rgb(120, 120, 116), 1.2, 0), 593, 0.3, 0.42), hedge(k, NW, w - 9.4, w - 0.4, 2.2, 3.3, L(rgb(120, 120, 116), 1.2, 0), 595, 0.3, 0.42);
  for (const [i, u] of [7.6, 17.9, w - 1.6].entries()) k.pine(...NW.at(u, 0.25, 2.75), 3.9, 61 + i);
  service(k, SE, 20, { col: rgb(66, 68, 74) }), roofRow(k, NW, 5, 26, T - 1.5, -2.4, 597), camera(NW, w - 5.9, 6.8), camera(NW, 0.6, 6.8);
  for (const f of [NW, SW, SE]) coping(f, T, L(rgb(72, 76, 84)), 0.5); for (const f of [SW, SE]) k.detail(() => f.box('stone', 0, f.len, 0, 0.5, 0, 0.05, L(rgb(44, 46, 52), 1.25, 0)));
}

/** 마포대로 78: eight floors of clinics between stone piers, a bay of green glass in the middle, the offices set back above. */
export function clinics(k: Kit) {
  const A: V2 = [2096.3, 1731.2], B: V2 = [2039.6, 1781.65], C: V2 = [2056.2, 1797.4], D: V2 = [2108.9, 1749.2];
  const NW = new Face(k, A, B), SW = new Face(k, B, C), SE = new Face(k, C, D), NE = new Face(k, D, A), ring = [A, B, C, D], w = NW.len;
  const P = 32.4, F = 4, st = L(rgb(142, 138, 134), 1.1, 0.8), dim = L(rgb(112, 108, 107), 1.1, 0.8), pane = rgb(104, 130, 130), g0 = 27.4, g1 = 45.6;
  const glass = () => ({ nu: 5, nv: 2, col: pane, line: 0.045, dark: false });
  const rows: Span[] = [[4.9, 7.1], ...floors(8.4, 6, F, 1, 3.3)];
  const bays = (f: Face, u0: number, u1: number, n: number, trades: readonly Trade[], seed: number) => {
    front(k, f, u0, u1, 0, 4.1, n, 1, trades, seed, { look: dim, deep: 0.45, door: 2 });
    grid(k, f, u0, u1, 4.1, P, spans(u0, u1, n, (u1 - u0) / n - 1), rows, { look: st, band: dim, r: 0.3, out: 0.03, up: true, glass });
  };
  bays(NW, 0, g0, 4, ['market', 'beauty', 'office', 'cafe'], 0);
  bays(NW, g1, w, 4, ['office', 'bank', 'office', 'market'], 1);
  bays(SW, 0, SW.len, 3, ['office', 'lobby', 'office'], 2);
  bays(NE, 0, NE.len, 3, ['office', 'office', 'lobby'], 3);
  back(k, SE, 0, P, 8, st, pane);
  // the bay of green glass, a little proud in its middle, over a porch
  const c = (g0 + g1) / 2, fold = [NW.xz(g0, 0.1), NW.xz(g0 + 4, 1.1), NW.xz(g1 - 4, 1.1), NW.xz(g1, 0.1)];
  for (let i = 0; i < 3; i++) {
    const f = new Face(k, fold[i], fold[i + 1]);
    skin(f, 0, f.len, 8.2, P + 1.2, 1.35, F / 3, rgb(112, 142, 138), { line: 0.035, dark: false });
    for (let y = 8.4 + F; y < P; y += F) slat(f, 0, f.len, y - 0.08, y + 0.08, 0, 0.12, L(rgb(176, 184, 182)));
  }
  const lid = [...fold, NW.xz(g1, -5), NW.xz(g0, -5)];
  k.block('metal', lid, 7.4, 8.2, L(rgb(108, 112, 112)), true);
  k.cap('metal', lid, P + 1.2, L(rgb(120, 124, 124)));
  for (const [u, v] of [[g0, -1], [g1, 1]]) new Face(k, NW.xz(u, v < 0 ? 0 : -5), NW.xz(u, v < 0 ? -5 : 0)).rect('stone', 0, 5, 0, 7.4, 0, dim);
  NW.wall('stone', g0, g1, 0, 7.4, [{ u0: g0 + 1.2, u1: g1 - 1.2, y0: 0, y1: 6.6 }], dim, -4.8);
  fitOut(k, NW, g0 + 1.2, g1 - 1.2, 0.1, 6.6, -4.9, ['lobby', 'lobby'], 1);
  for (const u of [g0 + 0.7, c - 3.4, c + 3.4, g1 - 0.7]) NW.box('stone', u - 0.5, u + 0.5, 0, 7.4, -0.9, 0.1, dim);
  new Face(k, fold[1], fold[2]).letters('gongdeok_aram', (g1 - g0 - 8) / 2, 8.75, 1.05, { col: rgb(226, 222, 206), side: rgb(120, 118, 110), d: 0.03, t: 0.16, day: 0.14, night: 1.2, track: 0.05 });

  // boards and window letters of the clinics
  const board = (f: Face, u0: number, u1: number, y: number, id: string, col: RGB = WHITE) => {
    f.box('metal', u0, u1, y, y + 0.72, 0.04, 0.2, L(rgb(52, 52, 56)));
    f.letters(id as 'gongdeok_ortho', (u0 + u1) / 2, y + 0.15, 0.42, { col, d: 0.2, t: 0.05, day: 0.14, night: 1.2 });
  };
  board(NW, 1, 11.5, 11.8, 'gongdeok_ortho', rgb(238, 150, 92));
  board(NW, 14.4, 23, 11.8, 'gongdeok_ent');
  board(NW, 0.6, 9, 7.55, 'gongdeok_clinic', rgb(236, 196, 110));
  board(NW, 15, 21, 7.55, 'gongdeok_dental2');
  board(NW, g1 + 0.6, g1 + 13, 7.55, 'gongdeok_duna', rgb(188, 206, 230));
  board(NW, g1 + 16, w - 0.6, 7.55, 'gongdeok_gym');
  board(NW, g1 + 1, g1 + 9.5, 11.8, 'gongdeok_oriental');
  board(NW, w - 9.5, w - 0.8, 11.8, 'gongdeok_skin');
  k.detail(() => {
    const s = (g0 - 0) / 4, t = (w - g1) / 4, on = ['gongdeok_w1', 'gongdeok_w2', 'gongdeok_w3', 'gongdeok_w4', 'gongdeok_w5'], cs = [rgb(232, 236, 236), rgb(178, 212, 228), rgb(60, 92, 140)];
    for (let j = 2; j < 6; j++)
      for (let i = 0; i < 8; i++) {
        if ((i * 7 + j * 5) % 5 > 2) continue;
        const u = i < 4 ? (i + 0.5) * s : g1 + (i - 3.5) * t, y = 8.4 + (j - 1) * F + 1.75;
        NW.letters(on[(i + j * 2) % 5] as 'gongdeok_w1', u, y, 0.85, { col: cs[(i + j) % 3], d: -0.29, t: 0, day: 0, night: 0.4 });
      }
    NW.box('metal', g0 - 6.4, g0 - 0.6, 3.9, 4.6, 0, 0.18, L(DARK));
    NW.letters('gongdeok_star', g0 - 3.5, 4.03, 0.42, { col: WHITE, d: 0.18, t: 0.05, day: 0.14, night: 1.2, track: 0.05 });
    // small awnings over the shops, each its own cloth
    [rgb(140, 48, 44), rgb(58, 76, 66), rgb(196, 182, 156), rgb(52, 60, 84), rgb(160, 104, 60)].forEach((q, i) => {
      const u = [7.6, 0.8, g1 + 1, g1 + 8.6, g1 + 16.4][i], a = NW.at(u, 3.9, 0.02), b = NW.at(u + 5.4, 3.9, 0.02), e = NW.at(u + 5.4, 3.2, 1.3), d = NW.at(u, 3.2, 1.3);
      k.quad('conc', d, e, b, a, L(q));
      k.quad('conc', a, b, e, d, L(q));
      NW.rect('conc', u, u + 5.4, 2.95, 3.2, 1.3, L(q));
    });
  });

  // the tower above: pale piers, paired lights, a garden on the step
  const top = inset(ring, (i) => (Math.abs(i) === 0 ? 3.2 : 1.6)), T = 78, n = 11, h = (T - P - 1.4) / n, pale = L(rgb(178, 168, 160), 1.2, 0.8);
  for (const f of k.faces(top)) {
    const q = Math.max(3, Math.round(f.len / 6.2));
    grid(k, f, 0, f.len, P, T, spans(0.2, f.len - 0.2, q, 5), floors(P + 0.6, n, h, 0.7, 3.2), { look: pale, r: 0.3, out: 0, up: true, glass: () => ({ nu: 2, nv: 1, col: rgb(72, 100, 116), line: f.n[1] > 0 ? 0.011 : 0.05 }) });
    for (let i = 0; i < q; i++) fin(f, 0.2 + ((i + 0.72) * (f.len - 0.4)) / q, 0.24, P, T, -0.3, 0.05, pale, 'stone');
    f.box('stone', -0.2, f.len + 0.2, T, T + 0.9, -0.3, 0.35, pale);
  }
  k.cap('conc', ring, P, L(rgb(120, 118, 110)));
  k.detail(() => {
    const q = rng(9);
    for (let u = 1; u < w; u += 1.5) {
      if (u > g0 - 1 && u < g1 + 1) continue;
      const p = NW.xz(u, -1.6 + q() * 0.6);
      k.shrub(p[0], P, p[1], 0.6 + q() * 0.4, 700 + Math.floor(u));
    }
    for (const f of k.faces(ring)) f.pane(0, f.len, P, P + 1, -0.1, 0.08, 1);
  });
  topGear(k, inset(parapet(k, 'stone', top, T + 0.9, 1.5, 0.4, pale), 3), T - 0.6, 33, { col: rgb(168, 160, 152), h: 3, mast: 3 });
  // the green bay's doors and porch, tubs, pier lamps, a stone step along the shops; the back, pipes, roofs
  { const e = -4.84; for (const q of [-3.1, -1.05, 1]) doors(NW, c + q, c + q + 1.95, 0.12, 2.7, e, L(STEEL)); NW.box('stone', g0 + 0.2, g1 - 0.2, 0, 0.12, -5, 0.6, L(rgb(122, 118, 112), 0.9, 0.9));
    k.detail(() => { NW.box('conc', c - 2.9, c + 2.9, 0.12, 0.135, -4.2, -2, L(rgb(50, 52, 54))); for (let u = g0 + 1.4; u < g1 - 1; u += 2.1) for (const d of [-3.4, -1]) k.quad('lamp', NW.at(u - 0.12, 7.38, d - 0.12), NW.at(u + 0.12, 7.38, d - 0.12), NW.at(u + 0.12, 7.38, d + 0.12), NW.at(u - 0.12, 7.38, d + 0.12), L(rgb(255, 220, 170)));
      for (let y = 0.9; y < 6.6; y += 1.9) NW.box('metal', g0 + 1.2, g1 - 1.2, y - 0.03 + 1.8, y + 0.03 + 1.8, e, e + 0.08, L(DARK)); for (let u = g0 + 1.2; u < g1; u += 1.94) NW.box('metal', u - 0.03, u + 0.03, 0.1, 6.6, e, e + 0.08, L(DARK));
      for (const u of [g0 + 2.6, g1 - 2.6]) { const p = NW.xz(u, -0.4); k.tube('conc', p[0], p[1], 0.3, 0.12, 0.7, L(rgb(96, 92, 88)), 12), k.shrub(p[0], 0.66, p[1], 0.55, Math.floor(u * 7)); } NW.box('stone', 0, g0, 0, 0.1, 0, 0.35, dim), NW.box('stone', g1, w, 0, 0.1, 0, 0.35, dim); });
    NW.wash(g0 + 1.3, g1 - 1.3, 6.5, 0.6, e + 0.1, rgb(48, 44, 34)); for (let i = 1; i < 4; i++) for (const u of [(i * g0) / 4, g1 + (i * (w - g1)) / 4]) NW.wash(u - 0.5, u + 0.5, 4, 0.8, 0.03, rgb(44, 38, 28));
    service(k, SE, P, { col: rgb(118, 114, 110) }), camera(NW, 6.8, 4.6), camera(NW, g1 + 7, 4.6); for (const f of [NW, SW, SE, NE]) coping(f, P, L(rgb(122, 120, 116)), 0.3);
    const B2 = k.faces(top).sort((p, q) => q.n[1] - p.n[1])[0]; roofRow(k, B2, 4, 26, T - 0.6, -2.5, 701); }
  const TF = k.faces(top).sort((a, b) => a.n[1] - b.n[1])[0];
  TF.letters('gongdeok_aram', TF.len - 8, T - 2.2, 1.5, { col: rgb(222, 196, 110), d: 0.36, t: 0.16, day: 0.14, night: 1.2, track: 0.05 });
}

/** 마포대로 58: the old hotel: pale posts, burnt-orange ribs under dark windows, a long black porch and pines on a rough stone wall. */
export function gardenHotel(k: Kit) {
  const N: V2 = [2027.85, 1796.75], W: V2 = [1977.25, 1842.65], S0: V2 = [1998.95, 1867.1], S1: V2 = [2010.15, 1867.45], m0: V2 = [2026.9, 1852.3], m1: V2 = [2031.55, 1857.4], m2: V2 = [2043.4, 1846.7], m3: V2 = [2047.4, 1851.8], E: V2 = [2063.95, 1837.6];
  const ring = [N, W, S0, S1, m0, m1, m2, m3, E], NW = new Face(k, N, W), w = NW.len;
  const post = L(rgb(176, 156, 134), 0, 1.5), rust = L(rgb(132, 96, 76), 1.66, 0), taupe = L(rgb(138, 122, 110), 1.7, 1.45), dark = rgb(48, 56, 64), P = 15.6, F = 3, n = 13, T = P + n * F + 3.4;
  // the podium: smooth panels under a carved band, over the glass of the ground floor
  for (const f of k.faces(ring)) {
    f.rect('stone', 0, f.len, f.len > 60 ? 7.4 : 0, P, 0, taupe);
    f.box('stone', -0.1, f.len + 0.1, P - 0.35, P, 0, 0.22, taupe);
    f.box('stone', 0, f.len, P - 1.75, P - 1.6, 0, 0.12, taupe);
  }
  k.detail(() => {
    const c = L(rgb(158, 138, 122)), d = L(rgb(112, 96, 84));
    for (let u = 0.3; u < w - 0.4; u += 0.75) {
      NW.plate('stone', [[u + 0.3, P - 1.5], [u + 0.55, P - 1], [u + 0.3, P - 0.5], [u + 0.05, P - 1]], 0, 0.1, c, d, 'stone');
      NW.box('stone', u + 0.62, u + 0.7, P - 1.55, P - 0.4, 0, 0.07, c);
    }
    for (let u = 6.8; u < w; u += 6.8) NW.box('stone', u - 0.05, u + 0.05, 8.6, P - 1.75, 0, 0.05, d);
  });
  k.cap('conc', ring, P, L(rgb(124, 120, 112)));
  // seventeen bays of rooms
  const a = 6, b = 62.6, d = -4.6, tower = [NW.xz(a, d), NW.xz(b, d), NW.xz(b, d - 17), NW.xz(a, d - 17)], TF = new Face(k, tower[0], tower[1]), TB = new Face(k, tower[2], tower[3]);
  const cols = spans(0.5, TF.len - 0.5, 17, 2.35), rows = floors(P + 0.4, n, F, 1.3, 2.9);
  for (const f of [TF, TB]) {
    grid(k, f, 0, f.len, P, P + 0.4 + n * F, cols, rows, { look: post, band: rust, r: 0.35, out: 0.34, up: true, glass: () => ({ nu: 2, nv: 1, col: dark, line: 0.05, use: 1 }) });
    // the ribs of each breast
    for (const [p, q] of cols) for (let j = 0; j < n; j++) for (let i = 0; i < 3; i++) if (f === TF) slat(f, p, q, P + 0.5 + j * F + i * 0.4, P + 0.7 + j * F + i * 0.4, 0, 0.1, rust);
    // the open gallery at its head, lit from behind after dark
    const y = P + 0.4 + n * F;
    f.wall('stone', 0, f.len, y, T, cols.map(([p, q]) => ({ u0: p, u1: q, y0: y + 0.7, y1: y + 1.9 })), post, 0.34);
    for (const [p, q] of cols) {
      f.reveal('stone', { u0: p, u1: q, y0: y + 0.7, y1: y + 1.9 }, 0.6, post, 0.34);
      f.rect('face', p, q, y + 0.7, y + 1.9, -0.26, { col: rgb(190, 146, 92), aux: [0.02, 1.1, 0] });
    }
  }
  for (const [p, q] of [[1, 2], [3, 0]]) {
    const f = new Face(k, tower[p], tower[q]);
    f.rect('stone', 0, f.len, P, T, 0, post);
    grid(k, f, f.len / 2 - 1.4, f.len / 2 + 1.4, P, T - 3, [[f.len / 2 - 0.8, f.len / 2 + 0.8]], rows, { look: rust, r: 0.25, out: 0.02, d: 0.06, glass: () => ({ nu: 1, nv: 1, col: dark, use: 1 }) });
  }
  const roof = [TF.xz(0, 0.34), TF.xz(TF.len, 0.34), TB.xz(0, 0.34), TB.xz(TB.len, 0.34)];
  topGear(k, inset(parapet(k, 'stone', roof, T, 1.2, 0.5, post), 1.5), T - 1.2, 41, { col: rgb(178, 158, 136), h: 4, mast: 4 });

  // the way in: glass and brass behind the porch
  const bz = rgb(150, 122, 82);
  front(k, NW, 0, w, 0, 6.4, 10, 1, ['lobby', 'lobby', 'cafe', 'lobby', 'lobby', 'lobby', 'cafe', 'bakery', 'cafe', 'lobby'], 0, { look: L(rgb(172, 148, 124), 1.2, 0.8), deep: 0.8, frame: bz, door: 4 });
  NW.rect('stone', 0, w, 6.4, 7.4, 0, taupe);
  const bk = L(rgb(38, 36, 36)), ou = 7.2;
  NW.box('metal', -1.2, w + 0.4, 7, 8.5, 0, ou, bk);
  NW.box('metal', -1.6, w + 0.8, 8.5, 8.75, -0.2, ou + 0.4, bk);
  NW.rect('face', -1.1, w + 0.3, 7.02, 7.2, ou + 0.012, { col: rgb(196, 180, 150), aux: [0.05, 1.2, 0] });
  k.detail(() => {
    // the ceiling of the porch: ribs and rows of small lamps
    for (let u = 0; u < w; u += 1.1) NW.box('metal', u, u + 0.12, 6.86, 7, 0.2, ou - 0.3, L(rgb(120, 100, 76)));
    for (let u = 1.6; u < w; u += 3.3) for (const e of [1.8, 3.8, 5.8]) k.quad('lamp', NW.at(u - 0.12, 6.98, e - 0.12), NW.at(u + 0.12, 6.98, e - 0.12), NW.at(u + 0.12, 6.98, e + 0.12), NW.at(u - 0.12, 6.98, e + 0.12), L(rgb(255, 206, 140)));
  });
  for (const u of [6.8, 20.4, 34, 47.6, 61.2]) NW.box('stone', u - 0.55, u + 0.55, 0, 7, 5.3, 6.4, L(rgb(172, 148, 124), 1.2, 0.8));
  // banners on the panels, the name in brass
  NW.pic('g_banner', 7.6, 18.6, 9.1, 13.2, 0.06, 0.12, 0, 'sign');
  NW.pic('g_banner2', w - 14, w - 4.4, 9.1, 12.9, 0.06, 0.12, 0, 'sign');
  NW.letters('gongdeok_garden', w / 2, 10.4, 1.7, { col: rgb(214, 186, 132), side: rgb(122, 100, 66), d: 0.03, t: 0.2, day: 0.12, night: 1.3 });
  // the rough wall by the pavement, pines clipped in cushions on it
  const rock = L(rgb(172, 160, 140), 0.9, 0.42, 2), q0 = 9.4, q1 = 10.9;
  for (const [u0, u1] of [[1, 28.5], [36, 63]]) {
    NW.box('stone', u0, u1, 0, 1.35, q0, q1, rock);
    k.detail(() => {
      const r = rng(Math.floor(u0) + 5);
      k.quad('conc', NW.at(u0 + 0.3, 1.36, q1 - 0.3), NW.at(u1 - 0.3, 1.36, q1 - 0.3), NW.at(u1 - 0.3, 1.36, q0 + 0.3), NW.at(u0 + 0.3, 1.36, q0 + 0.3), L(rgb(72, 64, 46)));
      for (let u = u0 + 1.6; u < u1 - 0.8; u += 3.7) {
        const p = NW.xz(u, (q0 + q1) / 2), h = 1.7 + r() * 0.8;
        k.pine(p[0], 1.25, p[1], h * 1.55, Math.floor(u * 7)), k.shrub(p[0] + 0.9, 1.3, p[1] + 0.2, 0.42, Math.floor(u * 11)), k.shrub(p[0] - 1.1, 1.3, p[1], 0.36, Math.floor(u * 17));
      }
    });
  }
  awning(k, NW, 29.5, 35, 4.6, 0.3, 1.6, L(bz), 1, -0.1);
  // under the porch: a paved floor a step up, brick-faced low walls with brass rails, tubs, a cart for the luggage, the porter's desk
  k.quad('stone', NW.at(0, 0.13, ou - 0.4), NW.at(w, 0.13, ou - 0.4), NW.at(w, 0.13, 0), NW.at(0, 0.13, 0), L(rgb(126, 112, 100), 0.6, 0.6)), NW.box('stone', -0.2, w + 0.2, 0, 0.12, ou - 0.5, ou - 0.3, L(rgb(140, 128, 114), 1.2, 0));
  const tile = L(rgb(150, 116, 92), 0.3, 0.1, 0.5), br = L(rgb(156, 128, 82));
  for (const [p, q] of [[2, 5.4], [50, 59.5]]) { NW.box('brick', p, q, 0, 0.85, 3.4, 3.65, tile, true), NW.box('stone', p - 0.05, q + 0.05, 0.85, 0.93, 3.35, 3.7, L(rgb(150, 134, 118), 1.2, 0), true), k.detail(() => { NW.box('metal', p, q, 1.28, 1.33, 3.5, 3.55, br, true); for (let u = p + 0.1; u < q; u += 1.15) NW.box('metal', u, u + 0.04, 0.93, 1.28, 3.5, 3.54, br, true); }); }
  k.detail(() => {
    for (const u of [27.8, 36.6, 12.5, 46]) { const p = NW.xz(u, 0.9); k.tube('conc', p[0], p[1], 0.32, 0.13, 0.75, L(rgb(70, 62, 56)), 14), k.shrub(p[0], 0.72, p[1], 0.62, Math.floor(u * 13)); }
    const c = (u: number, y: number, e: number) => NW.at(25.2 + u, y, 1.5 + e); // (the cart: a red deck, hoops of brass)
    k.bar('metal', c(0, 0.42, 0.3), c(1.1, 0.42, 0.3), 0.6, 0.06, L(rgb(112, 44, 40))); for (const e of [0.03, 0.57]) { const h = [c(0.03, 0.42, e), c(0.03, 1.5, e), c(0.25, 1.78, e), c(0.85, 1.78, e), c(1.07, 1.5, e), c(1.07, 0.42, e)]; for (let i = 0; i < 5; i++) k.bar('metal', h[i], h[i + 1], 0.045, 0.045, br); } for (const u of [0.15, 0.95]) for (const e of [0.1, 0.5]) k.bar('metal', c(u, 0.13, e), c(u, 0.4, e), 0.08, 0.16, L(DARK));
    NW.box('conc', 25.35, 25.95, 0.46, 0.96, 1.65, 1.95, L(rgb(58, 66, 78)), true), NW.box('conc', 25.5, 25.85, 0.96, 1.25, 1.68, 1.9, L(rgb(104, 82, 62)), true);
    NW.box('metal', 37.8, 38.7, 0.13, 1.15, 1.2, 1.7, L(rgb(96, 70, 50)), true), NW.box('metal', 37.75, 38.75, 1.15, 1.2, 1.15, 1.75, br, true);
    for (const u of [30.4, 31.6, 32.8, 34]) { const p = NW.xz(u, 2.3); k.tube('metal', p[0], p[1], 0.16, 0.13, 0.17, br, 12), k.tube('metal', p[0], p[1], 0.025, 0.17, 1.05, br, 8); }
    for (let u = 9; u < w - 4; u += 6.8) NW.box('metal', u - 0.1, u + 0.1, 3.4, 3.8, 0.02, 0.16, L(rgb(66, 54, 40))), NW.rect('lamp', u - 0.07, u + 0.07, 3.45, 3.75, 0.165, L(rgb(240, 206, 150)));
  });
  doors(NW, 29.9, 32.2, 0.15, 2.9, -0.7, br), doors(NW, 32.3, 34.6, 0.15, 2.9, -0.7, br), NW.wash(29.6, 35, 4.5, 0.4, -0.05, rgb(70, 54, 32));
  for (let u = 3.4; u < w; u += 6.8) NW.wash(u - 1.6, u + 1.6, 8.9, P - 1.8, 0.03, rgb(58, 46, 30));
  // ---- the other sides: windows of the kitchens and halls in the podium, gear of the back
  const fs = k.faces(ring), low = [fs.find((f) => f.len > 32 && f.len < 34)!, ...fs.filter((f) => f.len > 14 && f.len < 32)].filter(Boolean);
  for (const f of low) { for (let u = 2.4; u + 2 < f.len - 1; u += 5.1) for (const y of [9.2, 5.2]) { const h = { u0: u, u1: u + 2, y0: y, y1: y + 1.5 }; f.glass(u, u + 2, y, y + 1.5, 0.02, { nu: 2, nv: 1, col: dark, line: 0.05, use: 0 }), k.detail(() => f.frame(h, 0, 0.09, 0.14, post)); } }
  service(k, fs.filter((f) => f.n[1] > 0 && f.len > 9).sort((p, q) => q.len - p.len)[0], P - 2, { col: rgb(122, 106, 94) });
  for (const f of fs) k.detail(() => f.box('stone', 0, f.len, 0, 0.5, 0, 0.06, L(rgb(112, 98, 86), 1.7, 0))), coping(f, P, L(rgb(120, 110, 100)), 0.4);
  for (let i = 0; i < 4; i++) coping(new Face(k, roof[i], roof[(i + 1) % 4]), T, L(rgb(140, 126, 110)), 0.5);
  roofRow(k, TF, 4, 30, T - 1.2, -2.2, 581), roofRow(k, NW, 64.2, w - 0.2, P, -2, 582, { units: 2, tank: 0, vents: 1 }), camera(NW, 20, 6.3), camera(NW, 52, 6.3);
}
