// Round 광화문 사거리, south of the square: the old newspaper hall and the tower and post office behind it, the duty-free
// house, the insurer's tower of staggered fins, the tiled corner block with the board on its roof, the hotel, the stacked
// tower at the head of 종로3길. Panoramas of 2023-12-01…03, phone pictures of 2023-12-02 (docs/districts/gwanghwamun.md).
import { Face, rgb, rng, shade, type Hole, type Kit, type V2 } from '../../kit';
import { fitOut } from '../../trades';
import { back, BLACK, bed, DARK, DECK, doors, facing, fins, flat, L, roofPlant, STEEL, storeys } from './lib';

/**
 * The newspaper's tower (청계천로 1): a slab of glass with a rounded west end, a ledge at every storey (balconies with rails round
 * the end), twenty storeys of 4.05 m over a stone foot 16.6 m tall, a wide cut near the top of the south wall, a round lid that
 * reaches out over the end. 101 m. The great curved screen that hangs on it from 13 to 61 m is placescreen.ts's: behind it the wall
 * is kept flat.
 */
export function media(k: Kit) {
  const arc: V2[] = [[4613.8, -1349.05], [4612.7, -1348.75], [4611.25, -1348.65], [4610.3, -1348.65], [4609.0, -1348.75], [4607.7, -1349.35], [4606.3, -1350.15], [4605.0, -1351.05], [4603.9, -1352.55], [4603.3, -1354.25], [4603.15, -1356.3], [4603.2, -1357.8], [4603.65, -1359.2], [4604.4, -1360.8], [4605.55, -1362.3], [4607.0, -1363.2], [4608.6, -1364.05], [4610.6, -1364.4]];
  const ring: V2[] = [[4658.2, -1344.6], ...arc, [4648.4, -1364.4], [4655.25, -1362.45], [4659.35, -1355.6]];
  const T = 98.4, y0 = 16.6, fh = 4.05, n = 20, glass = rgb(112, 130, 140), pale = L(rgb(186, 190, 190)), SC = 62;
  const slot = { u0: 19.5, u1: 33.5, j: 16 };
  for (const f of k.faces(ring)) {
    const south = f.len > 40 && f.n[1] > 0.9, end = f.len < 3.4;
    for (let j = 0; j < n; j++) {
      const y = y0 + j * fh, S: [number, number][] = south && (j === slot.j || j === slot.j + 1) ? [[0, slot.u0], [slot.u1, f.len]] : [[0, f.len]];
      for (const [a, b] of S) {
        const c = Math.max(1, Math.round((b - a) / 1.5));
        f.glass(a, b, y, y + 1.25, 0, { nu: c, nv: 1, col: rgb(150, 168, 172), line: 0.03, dark: false, use: 4 });
        f.glass(a, b, y + 1.25, y + fh, 0, { nu: c, nv: 1, col: glass, line: 0.03, use: 0 });
      }
      if (south) {
        // (the ledge stops where the screen hangs)
        f.box('metal', y < SC ? 31 : 0, f.len, y - 0.2, y + 0.02, 0, 0.8, pale, true);
        k.detail(() => f.wire('metal', [[y < SC ? 31 : 0, y + 0.5, 0.75], [f.len, y + 0.5, 0.75]], 0.05, L(STEEL)));
      } else if (!end) f.box('metal', 0, f.len, y - 0.2, y + 0.02, 0, 0.5, pale, true);
    }
    f.rect('metal', 0, f.len, y0 + n * fh, T, 0.05, L(rgb(206, 207, 203), 1.5, 0));
    if (south) {
      const h = { u0: slot.u0, u1: slot.u1, y0: y0 + slot.j * fh, y1: y0 + (slot.j + 2) * fh };
      f.reveal('metal', h, 2.6, L(rgb(196, 198, 196), 1.5, 1.5));
      f.glass(h.u0, h.u1, h.y0, h.y1, -2.6, { nu: 9, nv: 2, col: glass, line: 0.04, use: 0 });
      f.letters('daily', 11.5, y0 + n * fh + 0.15, 1.35, { col: rgb(72, 96, 122), side: rgb(50, 66, 84), d: 0.12, t: 0.15, day: 0, night: 1 });
    }
    // the foot: grey stone and tall glass, a colonnade on the south
    const g = L(rgb(150, 152, 150), 1.35, 1.1);
    if (south) {
      f.glass(0, f.len, 7.6, y0, 0, { nu: 28, nv: 3, col: rgb(92, 106, 112), line: 0.04, use: 0 });
      f.box('stone', 0, f.len, 6.4, 7.6, -3.2, 0.1, g, true);
      const i = f.part(0, f.len, -3.2);
      fitOut(k, i, 0, f.len, 0.12, 5.6, 0, ['lobby', 'bank', 'cafe', 'lobby'], 1);
      i.box('metal', 0, f.len, 5.6, 6.4, -0.1, 0.05, L(DARK));
      doors(k, i, 20, 3, 0.12, 0.03);
      for (let u = 2.5; u < f.len; u += 6.6) { const p = f.xz(u, -0.75); k.tube('stone', p[0], p[1], 0.55, 0, 6.4, g, 18); }
      i.letters('bank', 14.5, 5.72, 0.5, { col: rgb(210, 208, 200), d: 0.06, t: 0.06, day: 0.02, night: 1 });
    } else {
      f.glass(0, f.len, 5.4, y0, 0, { nu: Math.max(1, Math.round(f.len / 1.4)), nv: 4, col: rgb(92, 106, 112), line: 0.04, use: 0 });
      f.rect('stone', 0, f.len, 0, 5.4, 0, g);
      if (!end && f.n[1] < -0.9) fitOut(k, f, 6, f.len - 6, 0.12, 4.6, 0.02, ['lobby', 'office'], 3);
    }
    f.box('stone', 0, f.len, y0 - 0.55, y0 - 0.2, 0, south ? 0.05 : 0.35, g, true);
  }
  // balconies round the end: a slab, its rail of steel mesh, a hand rail
  const A = arc.slice(1);
  const out = (d: number): V2[] => A.map((p, i) => {
    const a = A[Math.max(0, i - 1)], b = A[Math.min(A.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [p[0] - ((b[1] - a[1]) / l) * -d * -1, p[1] + ((b[0] - a[0]) / l) * -d * -1] as V2;
  });
  const sgn = Math.hypot(out(1)[9][0] - 4625, out(1)[9][1] + 1357) > Math.hypot(A[9][0] - 4625, A[9][1] + 1357) ? 1 : -1, O = out(1.15 * sgn);
  for (let j = 0; j < n; j++) {
    const y = y0 + j * fh, low = y < SC;
    const from = low ? 11 : 0; // north of the screen only
    for (let i = from; i + 1 < A.length; i++) {
      k.quad('metal', [A[i][0], y, A[i][1]], [A[i + 1][0], y, A[i + 1][1]], [O[i + 1][0], y, O[i + 1][1]], [O[i][0], y, O[i][1]], pale);
      k.quad('metal', [O[i][0], y, O[i][1]], [O[i + 1][0], y, O[i + 1][1]], [A[i + 1][0], y, A[i + 1][1]], [A[i][0], y, A[i][1]], pale);
      k.quad('metal', [O[i][0], y - 0.3, O[i][1]], [O[i + 1][0], y - 0.3, O[i + 1][1]], [O[i + 1][0], y + 1.05, O[i + 1][1]], [O[i][0], y + 1.05, O[i][1]], L(rgb(188, 194, 194), 0.6, 0.3, 1));
      k.quad('metal', [O[i + 1][0], y - 0.3, O[i + 1][1]], [O[i][0], y - 0.3, O[i][1]], [O[i][0], y + 1.05, O[i][1]], [O[i + 1][0], y + 1.05, O[i + 1][1]], L(rgb(160, 166, 166), 0.6, 0.3, 1));
      k.detail(() => k.bar('metal', [O[i][0], y + 1.08, O[i][1]], [O[i + 1][0], y + 1.08, O[i + 1][1]], 0.08, 0.06, L(STEEL)));
    }
  }
  k.cap('conc', ring, T - 0.8, DECK);
  // the drum and the lid
  const c: V2 = [4611.2, -1356.6];
  k.tube('metal', c[0], c[1], 6.8, T - 1, T + 1.4, L(rgb(176, 180, 180), 1.2, 0), 32);
  k.tube('metal', c[0], c[1], 9.7, T + 1.4, T + 2.2, L(rgb(168, 160, 146)), 40);
  const f = facing(k, ring, 0, 1);
  roofPlant(k, f, 16, 42, -16, -3, T - 0.8, 452, 2.6);
}

/**
 * The insurer's tower (세종대로 163): sixteen bays of blue-grey glass between deep stone fins that step sideways from storey to
 * storey, a ledge at each floor, close louvres over the plant floors, tall open fins for a crown. 56.6 m (the map says 57.9).
 */
export function insurer(k: Kit) {
  const ring: V2[] = [[4491.55, -1494.45], [4462.55, -1493.55], [4451.75, -1512.0], [4450.95, -1528.9], [4490.1, -1530.25]];
  const st = rgb(122, 126, 122), F = L(st, 0, 3.3), glass = rgb(98, 118, 132), T = 56.6, y0 = 7.4, fh = 3.3, n = 11, D = 0.62;
  const core = back(ring, D);
  for (const f of k.faces(core)) {
    const W = f.len, m = Math.max(4, Math.round(W / 2.24)), p = W / m;
    for (let j = 0; j < n; j++) {
      const y = y0 + j * fh, s = j % 2 ? 0.42 : -0.02;
      f.glass(0, W, y + 0.12, y + 0.85, 0, { nu: m, nv: 1, col: rgb(70, 88, 100), line: 0.04, use: 4 });
      f.glass(0, W, y + 0.85, y + fh, 0, { nu: m * 2, nv: 1, col: glass, line: 0.03, use: 0 });
      fins(f, 'stone', 0.05 + s, m, p * ((W - 0.52) / W), 0.42, y, y + fh, 0, D, F);
      f.box('stone', 0, W, y - 0.1, y + 0.12, 0, D + 0.1, L(shade(st, 0.94)), true);
    }
    // the plant floors: ledges close together
    const a = y0 + n * fh, b = T - 4.4;
    f.rect('metal', 0, W, a, b, 0, L(rgb(70, 78, 84), 1.2, 0.3));
    for (let y = a, i = 0; y < b - 0.2; y += 1.18, i++) {
      f.box('stone', 0, W, y - 0.1, y + 0.12, 0, D + 0.1, L(shade(st, 0.94)), true);
      fins(f, 'stone', 0.05 + (i % 2 ? 0.42 : 0), m, p * ((W - 0.52) / W), 0.42, y, y + 1.18, 0, D, F);
    }
    // the crown
    f.box('stone', 0, W, b - 0.1, b + 0.9, -0.2, D + 0.1, L(rgb(142, 145, 140)), true);
    fins(f, 'stone', 0.05, m + 1, (W - 0.2) / m, 0.14, b + 0.9, T - 0.25, -1.2, D, F);
    f.box('stone', 0, W, T - 0.25, T, -1.4, D + 0.16, L(shade(st, 1.05)), true);
    const g = new Face(k, f.xz(W, -1.3), f.xz(0, -1.3));
    f.rect('metal', 0, W, b + 0.9, T - 0.25, -1.4, L(rgb(120, 124, 122), 0.5, 0));
    g.rect('metal', 0, W, b, T - 0.25, 0.12, L(rgb(120, 124, 122), 0.5, 0));
  }
  k.cap('conc', back(core, 1.4), b0(T), DECK);
  k.cap('stone', ring, y0 - 0.1, L(rgb(120, 118, 112), 1.4, 1.4), true);
  // the hall stands back behind dark granite piers, under a thin roof
  const hall = back(ring, 3.4), dark = L(rgb(82, 80, 76), 1.1, 1.4);
  for (const f of k.faces(hall)) {
    f.glass(0, f.len, 4.7, y0, 0, { nu: Math.round(f.len / 1.6), nv: 1, col: rgb(62, 78, 84), line: 0.05, use: 2 });
    f.box('metal', 0, f.len, 4.4, 4.7, -0.1, 0.06, L(BLACK));
    if (f.n[0] > 0.9 || f.n[1] < -0.9) { fitOut(k, f, 0, f.len, 0.12, 4.4, 0, ['lobby', 'cafe', 'lobby'], 163); doors(k, f, f.len * 0.5 - 2, 3, 0.12, 0.03); }
    else storeys(f, 0, f.len, 0, 1, 4.4, 1, rgb(60, 72, 78), dark, { m: 'stone', pane: 2 });
  }
  for (const f of k.faces(ring)) for (let u = 1; u < f.len; u += 6.72) f.box('stone', Math.min(u, f.len - 1.1), Math.min(u + 1.1, f.len), 0, y0, -1.2, -0.1, dark);
  const n2 = facing(k, ring, 0, -1);
  n2.box('metal', 5, 16, 4.3, 4.62, 0, 3.4, L(rgb(140, 138, 130), 1.3, 0), true);
  k.cap('stone', ring, 0.1, L(rgb(150, 148, 142), 0.9, 0.9));
  const f = facing(k, ring, 1, 0);
  roofPlant(k, f, 6, 30, -30, -6, b0(T), 163, 2.8);
  f.letters('sea', f.len - 6.2, T - 6.1, 1.15, { col: rgb(206, 208, 204), side: rgb(120, 122, 122), d: 0.1, t: 0.16, day: 0.03, night: 1.1 });
}
const b0 = (T: number) => T - 3.2;

/**
 * The stacked tower (종로3길 17): boxes set a little out of line, dark lattice over a glass foot of five storeys, a tan one whose lower
 * half is pierced with square holes, blue glass on top; a second stack behind it to the north, pierced gold from the foot up. 107 m
 * (the map has the north stack and a block of 16 m). The south stack is measured on its west and south walls; the north stack's height is the map's,
 * what it wears over 74 m an estimate.
 */
export function stacks(k: Kit) {
  const X0 = 4698.4, X1 = 4735.7, Z0 = -1462.2, Z1 = -1568.2, M0 = -1507, M1 = -1519;
  const box = (x0: number, x1: number, za: number, zb: number): V2[] => [[x1, za], [x0, za], [x0, zb], [x1, zb]];
  const tan = L(rgb(130, 117, 104), 3, 1.33), gold = rgb(134, 112, 78), blue = rgb(92, 116, 140), brown = rgb(58, 52, 52);
  const Y = [24, 52.6, 66, 81.5, 104.5];
  const south: [V2[], number, number][] = [[box(X0 + 0.1, X1 - 0.1, Z0 - 1.2, M0), Y[0], Y[1]], [box(X0 - 0.2, X1 + 0.2, Z0 - 0.1, M0 - 1), Y[1], Y[3]], [box(X0 + 1.2, X1 - 1.2, Z0 - 1.6, M0 + 1), Y[3], Y[4]]];
  /** A wall of pierced sheet: panels of 12 by 8 holes, drawn. */
  const pierced = (f: Face, a: number, b: number, y0: number, y1: number, d = 0) => {
    const nu = Math.max(1, Math.round((b - a) / 11)), nv = Math.max(1, Math.round((y1 - y0) / 7.4));
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) f.pic('holes', a + ((b - a) * i) / nu, a + ((b - a) * (i + 1)) / nu, y0 + ((y1 - y0) * j) / nv, y0 + ((y1 - y0) * (j + 1)) / nv, d, 0, 0.1, 'sign');
  };
  const lines = (f: Face, y0: number, y1: number, fh: number, l: ReturnType<typeof L>) => k.detail(() => { for (let y = y0; y < y1; y += fh) f.box('metal', 0, f.len, y, y + 0.09, 0, 0.14, l); });
  // the dark lattice, storeys showing through as thin lines
  for (const f of k.faces(south[0][0])) {
    f.rect('metal', 0, f.len, Y[0], Y[1], 0, L(brown, 1.24, 0.95));
    f.glass(0, f.len, Y[0] + 0.3, Y[1] - 0.4, 0.03, { nu: Math.round(f.len / 1.24), nv: 21, col: rgb(56, 54, 56), line: 0.12, use: 0 });
    lines(f, Y[0] + 1.33, Y[1], 1.33, L(rgb(98, 86, 78)));
  }
  for (const f of k.faces(south[1][0])) {
    if (Math.abs(f.n[0]) > 0.9) {
      pierced(f, 0, f.len, Y[1], Y[2]);
      f.rect('metal', 0, f.len, Y[2], Y[3], 0, tan);
    } else { f.rect('metal', 0, f.len, Y[1], Y[3], 0, L(rgb(148, 136, 118), 0, 1.33)); }
    lines(f, Y[2] + 1.33, Y[3], 1.33, L(rgb(124, 108, 92)));
    if (Math.abs(f.n[0]) < 0.9) lines(f, Y[1] + 1.33, Y[2], 1.33, L(rgb(136, 120, 102)));
    f.box('metal', 0, f.len, Y[1] - 0.05, Y[1] + 0.35, 0, 0.2, L(rgb(92, 72, 56)), true);
    f.box('metal', 0, f.len, Y[3] - 0.3, Y[3], 0, 0.2, L(rgb(120, 104, 88)), true);
  }
  k.cap('metal', south[1][0], Y[1], L(rgb(70, 58, 50), 1.5, 1.5), true);
  k.cap('metal', south[1][0], Y[3], DECK);
  for (const f of k.faces(south[2][0])) {
    storeys(f, 0, f.len, Y[3], 5, 4.2, 0.9, blue, L(rgb(88, 106, 124), 1.4, 0), { pane: 1.4, nv: 1 });
    f.glass(0, f.len, Y[3] + 21, Y[4] + 2.4, 0, { nu: Math.round(f.len / 1.4), nv: 1, col: rgb(104, 140, 172), line: 0.03, use: -1 });
  }
  k.cap('conc', south[2][0], Y[4], DECK);
  const w = new Face(k, [X0, Z1], [X0, Z0]), WL = w.len;
  roofPlant(k, w, WL - 40, WL - 5, -34, -5, Y[4], 17, 3.2);
  // ---- the north stack
  const N: [V2[], number, number][] = [[box(X0 - 0.4, X1 - 1, M1, Z1 + 0.2), Y[0] + 0.1, 74], [box(X0 + 1, X1, M1 - 1.4, Z1 + 1.6), 74, 105.5]];
  for (const f of k.faces(N[0][0])) {
    pierced(f, 0, f.len, N[0][1] + 0.9, N[0][2]);
    f.box('metal', 0, f.len, N[0][1], N[0][1] + 0.9, -0.2, 0.15, L(rgb(84, 62, 46)), true);
    f.box('metal', 0, f.len, N[0][2] - 0.3, N[0][2], -0.2, 0.15, L(gold), true);
  }
  k.cap('metal', N[0][0], N[0][1], L(rgb(84, 62, 46), 1.5, 1.5), true);
  k.cap('conc', N[0][0], 73.9, DECK);
  for (const f of k.faces(N[1][0])) storeys(f, 0, f.len, 74, 7, 4.5, 0.9, rgb(120, 146, 160), L(rgb(128, 144, 152), 1.4, 0), { pane: 1.4 });
  k.cap('conc', N[1][0], 105.5, DECK);
  roofPlant(k, w, 6, 42, -30, -6, 105.5, 18, 3);
  // ---- the foot: five storeys of clear glass in brown frames, along the whole block, terraces cut into its corners
  const foot = box(X0 + 0.7, X1 - 0.7, Z0 - 1.6, Z1 + 0.7), iron = L(rgb(92, 74, 60));
  for (const f of k.faces(foot)) {
    const W = f.len, a0 = 5.4;
    f.glass(0, W, a0, Y[0], 0, { nu: Math.round(W / 1.5), nv: 9, col: rgb(84, 98, 104), line: 0.04, use: 2 });
    for (let j = 0; j < 5; j++) f.box('metal', 0, W, a0 + j * 4.2, a0 + j * 4.2 + 0.24, 0, 0.16, iron, true);
    const m = Math.max(2, Math.round(W / 9.3));
    for (let i = 0; i <= m; i++) { const u = Math.min(Math.max((i * W) / m, 0.2), W - 0.2); f.box('metal', u - 0.2, u + 0.2, 0, Y[0], -0.2, 0.2, iron); }
    const shop = f.n[0] < -0.9 ? 46 : f.n[1] > 0.9 ? W - 0.4 : 0.4, a1 = f.n[0] < -0.9 ? W - shop : 0.4, b1 = f.n[0] < -0.9 ? W - 0.4 : shop;
    if (b1 > a1) fitOut(k, f, a1, b1, 0.12, 4.9, 0, ['cafe', 'bakery', 'lobby', 'cafe'], 17 + Math.round(W));
    f.glass(b1 > a1 && a1 < 1 ? b1 : 0.4, b1 > a1 && a1 > 1 ? a1 : W - 0.4, 0.12, 4.9, 0, { nu: Math.round(W / 3), nv: 2, col: rgb(84, 98, 104), line: 0.05, use: 2 });
    f.box('metal', 0, W, 4.9, a0, -0.1, 0.1, L(DARK), true);
    doors(k, f, W * 0.48, 3, 0.12, 0.03, rgb(92, 74, 60));
    k.detail(() => { for (let i = 0; i < m; i++) f.box('conc', (i * W) / m + 1, ((i + 1) * W) / m - 1, 3.5, 3.62, 0.1, 1.1, L([rgb(96, 60, 46), rgb(60, 72, 66), rgb(142, 132, 112)][i % 3]), true); });
  }
  k.cap('conc', foot, Y[0], DECK);
  const s = facing(k, foot, 0, 1);
  s.box('metal', s.len / 2 - 5, s.len / 2 + 5, 5.0, 5.3, 0, 1.4, iron, true);
  s.letters('tower', 3.4, 18.6, 2.4, { col: rgb(200, 196, 184), side: rgb(110, 96, 82), d: 0.18, t: 0.14, day: 0.03, night: 1.1 });
  k.cap('stone', box(X0, X1, Z0, Z1), 0.1, L(rgb(156, 154, 150), 0.9, 0.9));
}
