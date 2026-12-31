// The law court and the prosecutors' office beside it, north of 공덕 crossing, set back from 마포대로.
import { Face, inset, rgb, type Kit, type V2 } from '../../kit';
import { fitOut } from '../../trades';
import { back, DARK, fin, floors, grid, L, parapet, slat, spans, topGear, type Span } from './parts';

const BLUE = rgb(52, 70, 124);

/** 마포대로 174: a broad base of rosy granite with a row of slits, the pale block above it all dark glass between long stone fins. */
export function court(k: Kit) {
  const N: V2 = [2638.1, 870.75], S: V2 = [2620, 919.3], E1: V2 = [2659.15, 933.45], E0: V2 = [2677.35, 884.9], ring = [N, S, E1, E0];
  const F = new Face(k, N, S), w = F.len, P = 20.4, T = 52.7, rose = L(rgb(172, 158, 148), 1.15, 0.62), pale = L(rgb(188, 178, 166), 1.3, 0.65), pane = rgb(54, 62, 72);
  const SS = new Face(k, S, E1), NN = new Face(k, E0, N), EE = new Face(k, E1, E0);
  // the base: slits over a deep porch, two small windows one over the other at its left end
  const slits = spans(8.6, w - 3.6, 14, 1.15);
  F.wall('stone', 0, w, 0, P, [{ u0: 9, u1: w - 9, y0: 0, y1: 6.2 }, ...slits.map(([a, b]) => ({ u0: a, u1: b, y0: 8.6, y1: 15.4 })), ...[9.4, 13].map((y) => ({ u0: 3.6, u1: 5.4, y0: y, y1: y + 1.5 }))], rose);
  for (const [a, b] of slits) {
    F.reveal('stone', { u0: a, u1: b, y0: 8.6, y1: 15.4 }, 0.55, rose);
    F.glass(a, b, 8.6, 15.4, -0.55, { nu: 1, nv: 3, col: pane, line: 0.05 });
  }
  for (const y of [9.4, 13]) {
    F.reveal('stone', { u0: 3.6, u1: 5.4, y0: y, y1: y + 1.5 }, 0.3, rose);
    F.glass(3.6, 5.4, y, y + 1.5, -0.3, { nu: 2, nv: 1, col: pane, line: 0.05 });
  }
  F.reveal('stone', { u0: 9, u1: w - 9, y0: 0, y1: 6.2 }, 5, rose);
  fitOut(k, F, 9, w - 9, 0.5, 4.4, -5, ['office', 'lobby', 'lobby', 'office'], 2);
  F.box('stone', 9, w - 9, 4.4, 6.2, -5.4, -4.9, rose);
  for (const u of spans(9, w - 9, 6, 1.1)) F.box('stone', u[0], u[1], 0, 6.2, -1.3, -0.1, pale);
  // the canopy over the steps
  F.box('stone', 13, 38.4, 5, 6, -0.2, 5, pale);
  F.box('stone', 12.8, 38.6, 6, 6.25, -0.2, 5.2, rose);
  for (const u of [14, 21.8, 29.6, 37.4]) F.box('stone', u - 0.5, u + 0.5, 0, 5, 3.7, 4.7, pale);
  k.detail(() => {
    for (let u = 15; u < 38; u += 3.2) for (const d of [1.4, 3]) k.quad('lamp', F.at(u - 0.12, 4.98, d - 0.12), F.at(u + 0.12, 4.98, d - 0.12), F.at(u + 0.12, 4.98, d + 0.12), F.at(u - 0.12, 4.98, d + 0.12), L(rgb(255, 214, 160)));
  });
  for (let i = 0; i < 3; i++) F.box('stone', 12.5, w - 12.5, 0, 0.45 - i * 0.15, -5, -0.4 + i * 0.35, L(rgb(168, 164, 156), 1.2, 0));
  k.detail(() => {
    F.box('stone', 0, w, P - 1.2, P - 1.05, 0, 0.08, rose);
    F.box('stone', 0, w, 7.1, 7.25, 0, 0.08, rose);
    for (let u = 9; u < w - 9; u += 1.6) F.box('metal', u - 0.03, u + 0.03, 0.4, 4.4, -4.95, -4.85, L(DARK));
  });
  const sideRows: Span[] = [[4.6, 6.4], [9, 10.8], [13.2, 15]];
  for (const [f, n] of [[SS, 7], [NN, 7], [EE, 9]] as [Face, number][]) grid(k, f, 0, f.len, 0, P, spans(2.5, f.len - 2.5, n, 1.9), sideRows, { look: rose, r: 0.3, out: 0, glass: () => ({ nu: 2, nv: 1, col: pane, line: 0.05 }) });
  k.cap('conc', ring, P - 0.9, L(rgb(120, 118, 110)));
  k.ring('stone', inset(ring, 0.5), P - 0.9, P, rose);
  k.detail(() => {
    for (let u = 1.5; u < w; u += 1.5) {
      const p = F.xz(u, -1.5);
      k.shrub(p[0], P - 0.7, p[1], 0.7, 40 + Math.floor(u * 3));
    }
  });

  // the block above, held in from the base on three sides
  const q = [F.xz(1.2, -3), F.xz(44.6, -3), F.xz(44.6, -34), F.xz(1.2, -34)], A = new Face(k, q[0], q[1]), B = new Face(k, q[1], q[2]), C = new Face(k, q[2], q[3]), D = new Face(k, q[3], q[0]);
  const m = A.len, g0 = 6.6, g1 = m - 5.4, y0 = P + 0.6, y1 = 43, small = spans(3.4, m - 3.4, 15, 1.05), ends: Span[] = [[3.2, 4.7], [m - 4.2, m - 2.7]], rows = floors(P, 6, 3.75, 1, 2.5);
  A.wall('stone', 0, m, P - 0.9, T, [
    { u0: g0, u1: g1, y0, y1 },
    ...small.map(([a, b]) => ({ u0: a, u1: b, y0: 44.4, y1: 47.2 })),
    ...ends.flatMap(([a, b]) => rows.map(([c, d]) => ({ u0: a, u1: b, y0: c, y1: d }))),
  ], pale);
  for (const [a, b] of small) {
    A.reveal('stone', { u0: a, u1: b, y0: 44.4, y1: 47.2 }, 0.5, pale);
    A.glass(a, b, 44.4, 47.2, -0.5, { nu: 1, nv: 1, col: pane, line: 0.05 });
  }
  for (const [a, b] of ends) for (const [c, d] of rows) {
    A.reveal('stone', { u0: a, u1: b, y0: c, y1: d }, 0.25, pale);
    A.glass(a, b, c, d, -0.25, { nu: 1, nv: 1, col: pane, line: 0.05 });
  }
  A.reveal('stone', { u0: g0, u1: g1, y0, y1 }, 0.9, pale);
  A.glass(g0, g1, y0, y1, -0.9, { nu: 24, nv: 6, col: pane, line: 0.05 });
  for (let i = 1; i < 12; i++) fin(A, g0 + ((g1 - g0) * i) / 12, 0.62, y0, y1, -0.9, 0.12, pale, 'stone');
  k.detail(() => {
    for (let i = 1; i < 6; i++) slat(A, g0, g1, y0 + ((y1 - y0) * i) / 6 - 0.35, y0 + ((y1 - y0) * i) / 6 + 0.35, -0.88, -0.8, L(rgb(60, 62, 66)));
  });
  for (const f of [B, D]) grid(k, f, 0, f.len, P - 0.9, T, spans(3, f.len - 3, 6, 2), floors(P, 7, 3.75, 1, 2.6), { look: pale, r: 0.3, out: 0, glass: () => ({ nu: 2, nv: 1, col: pane, line: 0.05 }) });
  back(k, C, P - 0.9, T, 9, pale, pane);
  const roof = parapet(k, 'stone', q, T, 1.3, 0.5, pale);
  topGear(k, inset(roof, 5), T - 1.3, 8, { col: rgb(168, 160, 150), h: 3.2, mast: 5 });
  // a wedge of glazed roof stands up at its left end, a lower one at the right
  for (const [a, b, h] of [[1, 9, 3], [m - 9, m - 2, 2]]) {
    const hi = a < 5 ? a : b, lo = a < 5 ? b : a;
    k.quad('glass', A.at(lo, T - 0.3, -2), A.at(hi, T + h, -2), A.at(hi, T + h, -9), A.at(lo, T - 0.3, -9), L(rgb(96, 122, 116), 0.4, 0, -1));
    k.quad('glass', A.at(lo, T - 0.3, -9), A.at(hi, T + h, -9), A.at(hi, T + h, -2), A.at(lo, T - 0.3, -2), L(rgb(96, 122, 116), 0.4, 0, -1));
    k.tri('metal', A.at(a, T - 0.3, -2), A.at(b, T - 0.3, -2), A.at(hi, T + h, -2), L(rgb(110, 122, 116)));
    k.tri('metal', A.at(b, T - 0.3, -9), A.at(a, T - 0.3, -9), A.at(hi, T + h, -9), L(rgb(110, 122, 116)));
  }
  A.letters('gongdeok_court', m / 2 + 1.5, 48.6, 2, { col: BLUE, side: rgb(40, 52, 92), d: 0.05, t: 0.2, day: 0, night: 0.5 });
  // a round token in place of the crest
  A.plate('metal', Array.from({ length: 16 }, (_, i) => [6.4 + Math.cos(i * 0.3927) * 1.15, 49.6 + Math.sin(i * 0.3927) * 1.15] as V2), 0.05, 0.25, L(BLUE), L(rgb(40, 52, 92)), 'metal');
}

/** 마포대로 174: twelve floors of paired dark windows in grey-white stone, two storeys of shadow between piers at its foot. */
export function prosecutors(k: Kit) {
  const N: V2 = [2658.95, 814.25], S: V2 = [2640.15, 862.15], E1: V2 = [2666.4, 872.35], E0: V2 = [2685.25, 824.45], ring = [N, S, E1, E0];
  const F = new Face(k, N, S), SS = new Face(k, S, E1), EE = new Face(k, E1, E0), NN = new Face(k, E0, N), w = F.len;
  const st = L(rgb(186, 186, 180), 1.2, 0.66), pier = L(rgb(172, 172, 166), 1.2, 0.66), pane = rgb(46, 54, 64), G = 8.6, H = 3.62, n = 12, T = G + n * H + 1.8;
  const glass = () => ({ nu: 2, nv: 1, col: pane, line: 0.06 });
  for (const [f, c] of [[F, 11], [SS, 6], [NN, 6], [EE, 11]] as [Face, number][]) {
    const cols = spans(0.8, f.len - 0.8, c, 2.75);
    grid(k, f, 0, f.len, G, T, cols, floors(G, n, H, 1, 2.65), { look: st, r: 0.32, out: 0, glass });
    // slim piers run the height between the pairs, sills under them
    k.detail(() => {
      for (let i = 0; i + 1 < c; i++) f.box('stone', (cols[i][1] + cols[i + 1][0]) / 2 - 0.32, (cols[i][1] + cols[i + 1][0]) / 2 + 0.32, G, T - 1.4, 0, 0.14, pier);
      for (const [a, b] of cols) for (let j = 0; j < n; j++) f.box('stone', a - 0.08, b + 0.08, G + j * H + 0.86, G + j * H + 1, 0, 0.09, st);
    });
    f.box('stone', -0.05, f.len + 0.05, T - 1.3, T - 1.1, 0, 0.16, pier);
    if (f === EE) {
      f.rect('stone', 0, f.len, 0, G, 0, st);
      continue;
    }
    // the foot
    for (const [i, [a, b]] of cols.entries()) {
      const u = i ? (cols[i - 1][1] + a) / 2 : 0.5;
      f.box('stone', u - 0.55, u + 0.55, 0, G, -1, 0.06, st);
      void b;
    }
    f.box('stone', f.len - 1.05, f.len + 0.05, 0, G, -1, 0.06, st);
    f.box('stone', 0, f.len, G - 0.9, G, -2.6, 0.02, st);
    fitOut(k, f, 0.5, f.len - 0.5, 0.3, 4.2, -2.4, ['office', 'lobby', 'office'], f === F ? 3 : 4);
    f.glass(0.5, f.len - 0.5, 4.2, G - 0.9, -2.35, { nu: c * 2, nv: 1, col: pane, line: 0.06 });
  }
  k.cap('stone', ring, G - 0.02, st, true);
  topGear(k, inset(parapet(k, 'stone', ring, T, 1.2, 0.5, st), 5), T - 1.2, 19, { col: rgb(170, 170, 166), h: 4, mast: 6 });
  // a dark porch in the middle of the front
  F.box('metal', w / 2 - 7, w / 2 + 7, 4.3, 5.1, 0, 5.2, L(rgb(64, 66, 70)));
  for (const u of [w / 2 - 6, w / 2 + 6]) F.box('stone', u - 0.4, u + 0.4, 0, 4.3, 4, 4.8, st);
  F.letters('gongdeok_pros', w / 2, T - 0.05, 2, { col: rgb(84, 88, 92), side: rgb(60, 62, 66), d: -0.5, t: 0.2, day: 0, night: 0.5 });
  // the low wing behind it, as the map has it
  const low: V2[] = [E1, [2681.75, 877.4], [2697.4, 834.75], [2681.9, 828.5]];
  for (const [i, a] of low.entries()) if (i < 3) {
    const f = new Face(k, a, low[i + 1]);
    grid(k, f, 0, f.len, 0, 13.8, spans(1, f.len - 1, Math.max(2, Math.round(f.len / 4.6)), 2.6), [[1.2, 3], [4.8, 6.6], [8.4, 10.2]], { look: st, r: 0.25, out: 0, glass });
  }
  k.cap('conc', low, 13.8, L(rgb(124, 124, 120)));
}
