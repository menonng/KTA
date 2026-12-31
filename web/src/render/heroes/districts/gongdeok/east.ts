// 마포대로's east side by 마포역: the black block of scattered tall windows, the tower full of clinics, the old garden hotel.
import { Face, inset, rgb, rng, type Kit, type RGB, type V2 } from '../../kit';
import { fitOut, type Trade } from '../../trades';
import { awning, back, DARK, fin, floors, front, grid, L, parapet, skin, slat, spans, STEEL, topGear, WHITE, type Span } from './parts';

/** 마포대로 92: polished black stone, tall windows in white frames strewn over it, steel columns at its foot, a bridge over the stair beside it. */
export function blackBlock(k: Kit) {
  const n0: V2 = [2149.55, 1683.55], W: V2 = [2114.8, 1716.3], S: V2 = [2128.8, 1731.25], e0: V2 = [2159.95, 1704], e1: V2 = [2159.25, 1703.2], E: V2 = [2175.05, 1688.7], n2: V2 = [2165.7, 1678.6], n1: V2 = [2154.3, 1688.8];
  const NW = new Face(k, n0, W), SW = new Face(k, W, S), SE = new Face(k, S, e0), NE = new Face(k, n1, n0), w = NW.len;
  const st = L(rgb(58, 61, 68), 1.25, 0.95), G = 7.6, F = 4.15, n = 20, T = G + n * F, white = L(rgb(206, 208, 208)), sky = rgb(84, 116, 146), main = [n0, W, S, e0, n1];
  const r = rng(404);
  /** Tall lights stood over one another out of step: slits, singles and doubles, a storey each. */
  const strew = (f: Face, u0: number, u1: number, y0: number, m: number) => {
    const c = Math.floor((u1 - u0) / 2.3), last: number[] = [];
    for (let j = 0; j < m; j++)
      for (let i = 0; i < c; i++) {
        const q = r();
        if (q < 0.4 || (last[i] ?? -9) >= j) continue;
        const tall = j < m - 1 && r() < 0.55;
        last[i] = j + (tall ? 1 : 0);
        const ww = q < 0.66 ? 0.34 : q < 0.93 ? 0.95 : 1.75, u = u0 + (i + 0.5) * ((u1 - u0) / c) - ww / 2 + (r() - 0.5) * 0.3, y = y0 + j * F + 0.35 + (i % 2) * 0.55, h = tall ? 7.1 : 3.5, fr = 0.055;
        f.glass(u, u + ww, y, y + h, 0.02, { nu: 1, nv: ww > 0.5 ? (tall ? 4 : 2) : 1, col: sky, line: 0.03, dark: false });
        k.detail(() => {
          for (const [a, b, p, s] of [[u - fr, u, y - fr, y + h + fr], [u + ww, u + ww + fr, y - fr, y + h + fr], [u, u + ww, y - fr, y], [u, u + ww, y + h, y + h + fr]]) f.box('metal', a, b, p, s, 0, 0.09, white);
        });
      }
  };
  for (const f of [NW, SW]) f.rect('stone', 0, f.len, G, T, 0, st);
  strew(NW, 0.8, w - 0.8, G + 1.2, n - 1);
  strew(SW, 0.8, SW.len - 0.8, G + 0.4, n - 1);
  back(k, SE, 0, T, 22, st, sky);
  NE.rect('stone', 0, NE.len, 0, T, 0, st);
  const X = new Face(k, e0, n1);
  X.rect('stone', 0, X.len, 0, T, 0, st);
  strew(X, 1, X.len - 1, G + F * 6, n - 7);
  topGear(k, inset(parapet(k, 'stone', main, T, 1.5, 0.5, st), 2), T - 1.5, 27, { col: rgb(74, 76, 82), h: 3.6, mast: 3 });

  // the hall behind round steel columns, two storeys of glass
  k.quad('metal', NW.at(0, G, -3.4), NW.at(w, G, -3.4), NW.at(w, G, 0), NW.at(0, G, 0), L(rgb(48, 50, 56)));
  NW.rect('stone', w - 5.6, w, 0, G, 0, st);
  new Face(k, NW.xz(w - 5.6, 0), NW.xz(w - 5.6, -3.4)).rect('stone', 0, 3.4, 0, G, 0, st);
  new Face(k, NW.xz(0.02, -3.4), NW.xz(0.02, 0)).rect('stone', 0, 3.4, 0, G, 0, st);
  fitOut(k, NW, 0, w - 5.6, 0.1, 4.2, -3.3, ['lobby', 'cafe', 'lobby', 'bank', 'office', 'cafe'], 2);
  NW.box('metal', 0, w - 5.6, 4.2, 4.7, -3.4, -2.9, L(DARK));
  NW.glass(0, w - 5.6, 4.7, G, -3.25, { nu: 26, nv: 1, col: rgb(64, 80, 92), use: 3, line: 0.04 });
  for (let i = 0; i < 7; i++) {
    const p = NW.xz(0.9 + i * 6.85, -0.75);
    if (0.9 + i * 6.85 < w - 6) k.tube('metal', p[0], p[1], 0.46, 0, G, L(rgb(142, 146, 150)), 20);
  }
  k.detail(() => {
    for (let u = 1.7; u < w - 6; u += 1.7) NW.box('metal', u - 0.03, u + 0.03, 0, G, -3.3, -3.2, L(DARK));
    // tenants' names on the stone, opening boards on the blind bay
    NW.box('face', w - 4.6, w - 1.2, 1.2, 4.4, 0.03, 0.12, { col: rgb(168, 160, 150), aux: [0.08, 0.5, 0] });
  });
  const s = { col: WHITE, side: rgb(120, 122, 126), day: 0.15, night: 1.2, d: 0.03, t: 0.1 };
  NW.letters('gongdeok_haeoreum', 12, G + 0.18, 0.62, s);
  NW.letters('gongdeok_mutual', 26.5, G + 0.18, 0.62, s);
  NW.letters('gongdeok_opening', w - 2.9, 3.4, 0.42, { ...s, col: rgb(60, 58, 56), d: 0.12, t: 0.02, day: 0, night: 0 });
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
  k.cap('conc', [E, n2, n1, e1], Y - 0.02, L(rgb(96, 98, 100)));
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
  bays(NW, 0, g0, 4, ['market', 'cafe', 'beauty', 'cafe'], 0);
  bays(NW, g1, w, 4, ['clothes', 'bank', 'office', 'shoes'], 1);
  bays(SW, 0, SW.len, 3, ['cafe', 'market', 'office'], 2);
  bays(NE, 0, NE.len, 3, ['cafe', 'office', 'beauty'], 3);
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
        if ((i * 7 + j * 5) % 4 === 0) continue;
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
    grid(k, f, 0, f.len, P, T, spans(0.2, f.len - 0.2, q, 5), floors(P + 0.6, n, h, 0.7, 3.2), { look: pale, r: 0.3, out: 0, up: true, glass: () => ({ nu: 4, nv: 1, col: rgb(72, 100, 116), line: 0.05 }) });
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
  const TF = k.faces(top).sort((a, b) => a.n[1] - b.n[1])[0];
  TF.letters('gongdeok_aram', TF.len - 8, T - 2.2, 1.5, { col: rgb(222, 196, 110), d: 0.36, t: 0.16, day: 0.14, night: 1.2, track: 0.05 });
}

/** 마포대로 58: the old hotel: pale posts, burnt-orange ribs under dark windows, a long black porch and pines on a rough stone wall. */
export function gardenHotel(k: Kit) {
  const N: V2 = [2027.85, 1796.75], W: V2 = [1977.25, 1842.65], S0: V2 = [1998.95, 1867.1], S1: V2 = [2010.15, 1867.45], m0: V2 = [2026.9, 1852.3], m1: V2 = [2031.55, 1857.4], m2: V2 = [2043.4, 1846.7], m3: V2 = [2047.4, 1851.8], E: V2 = [2063.95, 1837.6];
  const ring = [N, W, S0, S1, m0, m1, m2, m3, E], NW = new Face(k, N, W), w = NW.len;
  const post = L(rgb(194, 170, 144), 1.4, 0), rust = L(rgb(146, 104, 80), 0, 0), taupe = L(rgb(144, 124, 110), 3.4, 0), dark = rgb(48, 56, 64), P = 15.6, F = 3, n = 13, T = P + n * F + 3.4;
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
      for (let u = u0 + 1.4; u < u1 - 0.8; u += 2.7) {
        const p = NW.xz(u, (q0 + q1) / 2), h = 1.7 + r() * 0.8;
        k.bar('conc', [p[0], 1.3, p[1]], [p[0] + (r() - 0.5) * 0.6, 1.3 + h, p[1] + (r() - 0.5) * 0.4], 0.16, 0.16, L(rgb(96, 70, 54)));
        k.shrub(p[0], 1.2 + h * 0.75, p[1], 0.95, Math.floor(u * 7));
        k.shrub(p[0] + 0.7, 1.2 + h * 0.4, p[1] + 0.2, 0.6, Math.floor(u * 11));
      }
    });
  }
  awning(k, NW, 29.5, 35, 4.6, 0.3, 1.6, L(bz), 1, -0.1);
}
