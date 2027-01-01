// The stacked tower at the head of 종로3길 (17): photographs of 2023-12-02 from the lane, panoramas of the day before (docs/districts/gwanghwamun.md).
import { Face, rgb, rng, type Kit, type V2 } from '../../kit';
import type { NameId } from '../../letters';
import { coffee } from '../itaewon/rooms';
import { camera, roofUnit } from '../ydp/fittings';
import { bench, bollards, DARK, DECK, facing, front, L, notice, parlour, roofPlant, soffit, stoneFloor, storeys } from './lib';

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
  /** A wall of pierced sheet: panels of 12 by 8 holes, drawn; on the sides one walks by, up to `high`, each hole is a pane of its own. */
  const pierced = (f: Face, a: number, b: number, y0: number, y1: number, high = 0) => {
    const d = 0;
    const nu = Math.max(1, Math.round((b - a) / 11)), nv = Math.max(1, Math.round((y1 - y0) / 7.4));
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) f.pic('holes', a + ((b - a) * i) / nu, a + ((b - a) * (i + 1)) / nu, y0 + ((y1 - y0) * j) / nv, y0 + ((y1 - y0) * (j + 1)) / nv, d, 0, 0.1, 'sign');
    const pu = (b - a) / nu / 12, pv = (y1 - y0) / nv / 8, q = rng(5 + Math.round(a + f.len));
    k.detail(() => { for (let y = y0 + pv / 2; y < Math.min(high, y1); y += pv) for (let u = a + pu / 2; u < b; u += pu) { const c = q(); f.rect('glass', u - pu * 0.25, u + pu * 0.25, y - pv * 0.25, y + pv * 0.26, 0.012, { col: c > 0.8 ? rgb(150, 146, 128) : c > 0.5 ? rgb(70, 88, 106) : rgb(44, 54, 66), aux: [0.02, 0.02, -1] }); } });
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
      pierced(f, 0, f.len, Y[1], Y[2], f.n[0] < 0 ? Y[2] : 0);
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
    storeys(f, 0, f.len, Y[3], 5, 4.2, 0.9, blue, L(rgb(88, 106, 124), 1.4, 0), { pane: 1.4, nv: 1, line: 0.011 });
    f.glass(0, f.len, Y[3] + 21, Y[4] + 2.4, 0, { nu: Math.round(f.len / 1.4), nv: 1, col: rgb(104, 140, 172), line: 0.03, use: -1 });
  }
  k.cap('conc', south[2][0], Y[4], DECK);
  const w = new Face(k, [X0, Z1], [X0, Z0]), WL = w.len;
  roofPlant(k, w, WL - 40, WL - 5, -34, -5, Y[4], 17, 3.2);
  // ---- the north stack
  const N: [V2[], number, number][] = [[box(X0 - 0.4, X1 - 1, M1, Z1 + 0.2), Y[0] + 0.1, 74], [box(X0 + 1, X1, M1 - 1.4, Z1 + 1.6), 74, 105.5]];
  for (const f of k.faces(N[0][0])) {
    pierced(f, 0, f.len, N[0][1] + 0.9, N[0][2], f.n[0] < -0.9 || f.n[1] < -0.9 ? 48 : 0);
    f.box('metal', 0, f.len, N[0][1], N[0][1] + 0.9, -0.2, 0.15, L(rgb(84, 62, 46)), true);
    f.box('metal', 0, f.len, N[0][2] - 0.3, N[0][2], -0.2, 0.15, L(gold), true);
  }
  k.cap('metal', N[0][0], N[0][1], L(rgb(84, 62, 46), 1.5, 1.5), true);
  k.cap('conc', N[0][0], 73.9, DECK);
  for (const f of k.faces(N[1][0])) storeys(f, 0, f.len, 74, 7, 4.5, 0.9, rgb(120, 146, 160), L(rgb(128, 144, 152), 1.4, 0), { pane: 1.4, line: 0.011 });
  k.cap('conc', N[1][0], 105.5, DECK);
  roofPlant(k, w, 6, 42, -30, -6, 105.5, 18, 3);
  // ---- the foot: five storeys of clear glass in brown frames, along the whole block, terraces cut into its corners
  const foot = box(X0 + 0.7, X1 - 0.7, Z0 - 1.6, Z1 + 0.7), iron = L(rgb(92, 74, 60)), R = rng(173), c1 = 4.9, F = 0.12, stone = L(rgb(150, 147, 140), 1.1, 0);
  for (const f of k.faces(foot)) {
    const W = f.len, a0 = 5.4, west = f.n[0] < -0.9, south = f.n[1] > 0.9, seen = f.n[0] < 0.9, n = Math.round(W / 1.5), q = W / n, fh = (Y[0] - a0) / 5;
    for (let j = 0; j < 5; j++) {
      const y = a0 + j * fh;
      // (a storey: pale lilac glass over the edge of its floor, a tall pane; here and there a field of louvres or a brown blind)
      f.glass(0, W, y, y + 0.95, 0, { nu: n, nv: 1, col: rgb(92, 104, 126), line: 0.011, dark: false, use: 4 });
      for (let i = 0; i < n; ) {
        const m = Math.min(n - i, 3 + Math.floor(R() * 7)), c = R();
        f.glass(i * q, (i + m) * q, y + 0.95, y + fh, 0, { nu: m, nv: 1, col: c > 0.82 ? rgb(72, 63, 56) : c > 0.5 ? rgb(54, 72, 88) : rgb(40, 52, 60), line: seen ? 0.03 : 0.011, dark: false, use: 0 });
        if (c < 0.09 && seen) f.box('metal', i * q, (i + Math.min(2, m)) * q, y + fh - 1.5, y + fh - 0.1, 0, 0.06, L(rgb(44, 46, 48), 0, 0.11));
        i += m;
      }
      f.box('metal', 0, W, y - 0.06, y + 0.06, 0, 0.12, L(rgb(140, 142, 140)), true);
    }
    const m = Math.max(2, Math.round(W / 9.3)), s = W / m;
    f.box('metal', 0, W, c1, a0, -0.3, 0.14, L(DARK, 1.5, 0), true);
    for (let i = 0; i <= m; i++) { const u = Math.min(Math.max(i * s, 0.25), W - 0.25); f.box('stone', u - 0.25, u + 0.25, 0, c1, -0.35, 0.16, L(rgb(96, 90, 84), 0, 1.2), true); }
    if (!seen) { stoneFloor(f, 0.3, W - 0.3, c1, L(rgb(126, 120, 112), 1.2, 0.9), { step: 4.6, w: 2.8, sill: 1, head: 4, not: (i) => i % 6 === 3 }); for (let i = 0; i < 5; i++) roofUnit(f, 15 + i * 1.3, 0, 0.05); continue; }
    // ---- shops along the lane, a room to every bay or two; the way up to the offices in the middle
    const K: [number, number, Parameters<typeof parlour>[5] | 'coffee', string?][] = west ? [[1, 2, 'soap', 'pharm'], [4, 6, 'lobby'], [8, 9, 'coffee', 'books']] : south ? [[0, 1, 'cakes', 'gb_cacao'], [1, 3, 'lobby']] : [[1, 3, 'lobby']];
    const done = new Set<number>();
    for (const [i0, i1, kind, sign] of K) {
      if (i0 >= m) continue;
      const a = i0 * s + 0.3, b = Math.min(i1, m) * s - 0.3, mid = (a + b) / 2, wide = i1 - i0 > 1;
      for (let i = i0; i < i1; i++) done.add(i);
      if (kind === 'coffee') coffee(k, f, [a, b, F, c1], -0.1, 17, { deep: 6, people: 0.25 });
      else parlour(k, f, [a, b, F, c1], -0.1, 6.5, kind, 17 + i0 * 3 + Math.round(W));
      f.pane(a, b, F, c1, -0.1, 0.1, 1.15), front(f, a, b, F, c1, -0.1, { doors: wide ? [mid - 2.95, mid - 0.95, mid + 1.05] : [mid - 0.95], transom: 2.7, step: 1.5, col: rgb(84, 76, 68) });
      if (wide) f.box('metal', mid - 5, mid + 5, 3.9, 4.15, 0, 2, iron, true), soffit(f, mid - 4.5, mid + 4.5, 3.9, 1.1, 5, { wall: -0.06, fall: 3.2 }), k.detail(() => f.box('conc', mid - 3, mid + 3, 0.1, 0.13, 0.1, 1.8, L(rgb(58, 56, 54))));
      else if (sign) f.letters(sign as NameId, mid, c1 + 0.08, 0.34, { col: rgb(200, 196, 186), side: rgb(70, 66, 62), d: 0.16, t: 0.05, day: 0.05, night: 1.05 });
      if (!wide && kind !== 'desk') k.detail(() => { const A = f.at(a, 3.3, 0), B = f.at(b, 3.3, 0), c = L([rgb(96, 60, 46), rgb(60, 72, 66), rgb(112, 104, 90)][i0 % 3]); k.quad('conc', f.at(a, 2.85, 1.15), f.at(b, 2.85, 1.15), B, A, c), k.quad('conc', A, B, f.at(b, 2.84, 1.15), f.at(a, 2.84, 1.15), c), f.box('conc', a, b, 2.68, 2.86, 1.13, 1.16, c, true); for (const u of [a + 0.1, b - 0.1]) f.wire('metal', [[u, 3.3, 0.02], [u, 2.86, 1.14]], 0.035, L(DARK)); });
      notice(f, a + 0.2, 1.3, 0.34, 0.5, -0.08);
    }
    // (the bays between: glass one does not see through, goods' backs against it)
    for (let i = 0; i < m; i++) if (!done.has(i)) f.glass(i * s + 0.25, (i + 1) * s - 0.25, F, c1, -0.1, { nu: Math.round(s / 1.5), nv: 2, col: rgb(52, 60, 64), line: 0.04, use: 2 });
    for (let i = 1; i < m; i++) f.wash(i * s - 0.6, i * s + 0.6, c1, 0.6, 0.18, rgb(44, 40, 30));
    camera(f, s + 0.6, 4.6, 0.1), camera(f, W - 1.2, 4.6, 0.1);
    if (!west) continue;
    // ---- along the lane: long walls of pale granite to sit on, clipped green behind them, pines
    for (const [u, v] of [[3, 14], [17, 30], [58, 69], [73, 88]]) {
      f.box('stone', u, v, 0, 0.42, 3.6, 4.1, stone, true), f.box('stone', u, v, 0, 0.3, 2.3, 3.6, L(rgb(92, 84, 70), 0, 0), true);
      k.detail(() => { for (let a = u + 0.4; a < v; a += 0.95) for (const d of [2.7, 3.2]) { const p = f.xz(a + (d > 3 ? 0.3 : 0), d); k.shrub(p[0], 0.22, p[1], 0.5 + (Math.round(a * 7) % 3) * 0.05, Math.round(a * 13 + d)); } });
      for (let a = u + 2; a < v; a += 5.2) { const p = f.xz(a, 2.9); k.detail(() => k.pine(p[0], 0.2, p[1], 7 + (Math.round(a) % 4) * 0.8, 170 + Math.round(a))); }
    }
    bench(f, 33, 35, 3.4), bench(f, 70.2, 72.2, 3.4), bollards(f, [47.4, 50, 52.6, 55.2], 4.4);
  }
  k.cap('conc', foot, Y[0], DECK);
  const s = facing(k, foot, 0, 1);
  s.letters('tower', 3.4, 18.6, 2.4, { col: rgb(200, 196, 184), side: rgb(110, 96, 82), d: 0.18, t: 0.14, day: 0.03, night: 1.1 });
  k.cap('stone', box(X0, X1, Z0, Z1), 0.1, L(rgb(156, 154, 150), 0.9, 0.9));
}
