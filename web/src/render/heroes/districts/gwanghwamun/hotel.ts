// The hotel by 새문안로 (97): two slabs of glass behind close upright blades, a dark slot between them, a crown of open grid. The
// south slab stands over a box of pale glass that is set back under a splayed soffit; the north one comes down to the pavement.
// Panoramas of 2023-12 (docs/districts/gwanghwamun.md); the map holds seven scraps of old houses here instead.
import { guest } from '../../indoors';
import { type Face, rgb, rng, type Kit, type V2 } from '../../kit';
import type { NameId } from '../../letters';
import { coffee } from '../itaewon/rooms';
import { camera, condenser } from '../ydp/fittings';
import { back, bollards, DARK, DECK, facing, fins, front, L, notice, parlour, revolver, roofPlant, soffit, STEEL, stoneFloor } from './lib';

export function hotel(k: Kit) {
  const x0 = 4395.6, x1 = 4433.8, z0 = -1453.9, z1 = -1500, s0 = -1463.4, s1 = -1465.8, T = 101.5, y0 = 23.5, R = rng(97);
  const A: V2[] = [[x1, z0], [x0, z0], [x0, s0], [x1, s0]], B: V2[] = [[x1, s1], [x0, s1], [x0, z1], [x1, z1]];
  const blade = L(rgb(150, 148, 142)), glass = rgb(56, 66, 74), bronze = rgb(92, 81, 66), BR = L(bronze), foot = 5.6, fh = (T - 5 - y0) / 20;
  for (const [i, ring] of [A, B].entries()) {
    const top = T - i * 0.6, lowest = i ? foot + 0.2 : y0, rows = i ? 24 : 20, yb = top - 5 - rows * fh;
    for (const f of k.faces(ring)) {
      if ((i === 0 && f.n[1] < -0.9) || (i === 1 && f.n[1] > 0.9)) { f.rect('metal', 0, f.len, lowest, top - 5, 0, L(rgb(54, 58, 62), 1.5, 3.6)); continue; }
      const m = Math.round(f.len / 1.32);
      // (a storey: a strip of shadow glass over the floor, a tall pane)
      f.glass(0, f.len, yb, top - 5, 0, { nu: m, nv: rows, col: glass, line: 0.011, use: 1 });
      for (let j = 0; j < rows; j++) f.rect('metal', 0, f.len, yb + j * fh, yb + j * fh + 0.6, 0.03, L(rgb(58, 64, 68), 1.32, 0)), k.detail(() => f.box('metal', 0, f.len, yb + j * fh + 0.56, yb + j * fh + 0.64, 0, 0.1, L(rgb(126, 128, 126))));
      fins(f, 'metal', 0, m + 1, (f.len - 0.14) / m, 0.14, i ? lowest : y0 - 0.6, top - 5, 0, 0.42, blade);
      // the open grid of the crown
      fins(f, 'metal', 0, m + 1, (f.len - 0.14) / m, 0.14, top - 5, top, -0.4, 0.42, blade);
      for (let y = top - 4.2; y < top; y += 1.0) f.box('metal', 0, f.len, y, y + 0.14, -0.3, 0.2, blade, true);
      for (let u = 4; u < f.len; u += 9) f.wash(u - 2, u + 2, top - 5, top - 0.2, 0.45, rgb(44, 40, 30));
    }
    k.cap('conc', ring, top - 5, L(rgb(118, 118, 112), 1.5, 1.5));
  }
  const slot: V2[] = [[x1 - 3.4, s0], [x0 + 3.4, s0], [x0 + 3.4, s1], [x1 - 3.4, s1]];
  for (const f of k.faces(slot)) if (Math.abs(f.n[0]) > 0.9) f.glass(0, f.len, 0, T - 6, 0, { nu: 2, nv: 26, col: rgb(30, 36, 42), line: 0.05, use: 1 });
  k.cap('conc', slot, T - 6, DECK);
  const e = facing(k, B, 1, 0), sa = facing(k, A, 0, 1);
  e.letters('hotel', e.len * 0.46, T - 2.9, 1.25, { col: rgb(190, 192, 190), side: rgb(96, 98, 98), d: 0.45, t: 0.12, day: 0.05, night: 1.1 });
  // ---- the roofs: plant behind the grid, rails for the cradle that cleans the glass, the cradle's arm
  e.box('metal', 8, 28, T - 5.6, T - 1.4, -26, -8, L(rgb(120, 126, 128), 1.2, 0), true), roofPlant(k, e, 3, 31, -36, -27, T - 5.6, 97, 2.8);
  k.detail(() => {
    for (const d of [-2.2, -3.4]) sa.box('metal', 2, sa.len - 2, T - 5, T - 4.88, d - 0.06, d + 0.06, L(STEEL), true);
    sa.box('metal', 15, 18, T - 4.8, T - 2.6, -4, -1.8, L(rgb(170, 160, 120), 1, 0), true), sa.wire('metal', [[16.5, T - 2.6, -2.8], [16.5, T - 1.2, -2.8], [16.5, T - 0.9, -0.2]], 0.3, L(rgb(170, 160, 120)));
    for (let i = 0; i < 5; i++) sa.box('metal', 24 + i * 2.2, 25.7 + i * 2.2, T - 4.8, T - 3, -6.6, -4.6, L(rgb(180, 182, 178), 0.16, 0), true);
  });
  // ---- the splay under the south slab, and the box of pale glass set back below it
  const all: V2[] = [[x1, z0], [x0, z0], [x0, s1], [x1, s1]], low = back(all, 2.2), lo = [...k.faces(low)], hi = [...k.faces(all)];
  for (const a of lo) { if (a.n[1] < -0.9) continue; const b = hi.find((q) => q.n[0] * a.n[0] + q.n[1] * a.n[1] > 0.99)!; k.quad('metal', a.at(0, y0 - 3, 0), a.at(a.len, y0 - 3, 0), b.at(b.len, y0 - 0.6, 0.42), b.at(0, y0 - 0.6, 0.42), L(rgb(150, 144, 132), 1.3, 0)); }
  k.cap('metal', back(all, -0.42), y0 - 0.6, DECK);
  k.cap('metal', all, y0 - 2.9, L(rgb(120, 116, 106), 1.3, 1.3), true);
  const pale = rgb(130, 142, 136), clear = rgb(44, 56, 60), dark = L(rgb(66, 62, 58), 1.3, 1.7);
  for (const f of lo) {
    if (f.n[1] < -0.9) continue;
    const south = f.n[1] > 0.9, W = f.len, a = south ? 9.6 : 0, west = f.n[0] < -0.9;
    if (south) f.glass(0, a, foot, y0 - 3, -0.9, { nu: 7, nv: 4, col: rgb(38, 42, 46), line: 0.04, use: 1 }), fins(f, 'metal', 0.3, 7, 1.5, 0.12, foot, y0 - 3, -0.9, 0, L(rgb(84, 80, 74)));
    if (west) { f.glass(0, W, foot, y0 - 3, 0, { nu: 7, nv: 4, col: rgb(38, 42, 46), line: 0.04, use: 1 }); stoneFloor(f, 0, W, foot, dark, { step: 4, w: 2.6, sill: 1.1, head: 4.2, use: 2 }); continue; }
    // two storeys in one: tall panes between upright bars; over them two rows where a clear pane stands among the milky ones
    const n = Math.round((W - a) / 1.21), q = (W - a) / n;
    f.glass(a, W, foot, 13.4, 0, { nu: n, nv: 2, col: pale, line: 0.035, use: 4, dark: false });
    k.detail(() => { for (let i = 0; i <= n; i++) f.box('metal', a + i * q - 0.03, a + i * q + 0.03, foot, 13.4, 0, 0.2, L(rgb(150, 152, 146))); });
    for (const [y, h] of [[13.7, 3.4], [17.3, y0 - 3 - 17.3]]) for (let i = 0; i < n; ) {
      const see = R() > 0.55, m = Math.min(n - i, see ? 3 + Math.floor(R() * 4) : 2 + Math.floor(R() * 4));
      f.glass(a + i * q, a + (i + m) * q, y, y + h, 0, { nu: m, nv: 1, col: see ? clear : pale, line: 0.03, use: see ? 2 : 4, dark: false });
      i += m;
    }
    for (const y of [13.4, 17.1]) f.box('metal', a, W, y, y + 0.28, -0.1, 0.16, L(rgb(140, 142, 136)), true);
    f.box('metal', a, W, foot - 0.5, foot, -0.1, 0.24, BR, true);
    soffit(f, a + 1, W - 1, y0 - 2.95, 1.1, south ? 12 : 4, { wall: 0.05, fall: 3.2 });
  }
  // ---- the pavement: a deli by the west end, the hall with its two revolving doors, the lounge; shops down the east side
  const s = facing(k, low, 0, 1), W = s.len, c1 = 5.05, rg = (a: number, b: number): [number, number, number, number] => [a, b, 0.14, c1], tan = L(rgb(138, 126, 108), 1.3, 1.7);
  for (const [a, b] of [[9.3, 9.9], [24.2, 24.8], [W - 0.5, W]]) s.box('stone', a, b, 0, foot - 0.5, -0.4, 0.12, tan, true);
  coffee(k, s, rg(0.7, 9.1), -0.1, 971, { deep: 6.5, wall: rgb(160, 148, 128), people: 0.6 }), coffee(k, s, rg(24.9, W - 0.6), -0.1, 972, { deep: 6.5, wall: rgb(96, 82, 68), floor: rgb(92, 76, 62), wood: rgb(92, 66, 46), people: 0.7, shelves: true });
  parlour(k, s, rg(10, 24.1), -0.1, 7.6, 'lobby', 973);
  for (const [a, b] of [[0.7, 9.1], [10, 24.1], [24.9, W - 0.6]]) s.pane(a, b, 0.14, c1, -0.1, 0.1, 1.15);
  front(s, 0.7, 9.1, 0.14, c1, -0.1, { doors: [6.6], transom: 2.6, step: 1.4, col: bronze }), front(s, 10, 24.1, 0.14, c1, -0.1, { doors: [10.3, 21.9], transom: 2.9, step: 1.55, col: bronze }), front(s, 24.9, W - 0.6, 0.14, c1, -0.1, { transom: 2.9, step: 1.35, col: bronze, sill: 0.45 });
  s.rect('stone', 0, 9.6, c1, foot, 0.02, dark);
  for (const u of [14.9, 19.1]) revolver(s, u, 0.14, 2.6, 0.55, 1.25, bronze);
  k.detail(() => {
    // the hall: a great lamp of hanging rods, a table of flowers, trunks on a brass cart
    for (let i = 0; i < 32; i++) { const a = i * 2.4, r = 0.18 * Math.sqrt(i), p = s.at(17 + Math.cos(a) * r, c1 - 0.5 - (i % 5) * 0.14, -3.6 + Math.sin(a) * r); k.box('inn', p[0], p[1] - 0.5, p[2], 0.02, 0.62, 0.02, a, { col: rgb(255, 226, 180), aux: [1.8, 3.5, 1] }); }
    const t = s.xz(17, -3.6); k.tube('inn', t[0], t[1], 0.75, 0.84, 0.9, { col: rgb(190, 180, 164), aux: [0, 3.5, 1] }, 18), k.tube('inn', t[0], t[1], 0.12, 0.14, 0.84, { col: rgb(110, 88, 60), aux: [0, 3.5, 1] }, 8), k.tube('inn', t[0], t[1], 0.15, 0.9, 1.2, { col: rgb(190, 196, 196), aux: [0, 3.5, 1] }, 10);
    for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 0.08 + 0.055 * (i % 7), p = s.at(17 + Math.cos(a) * r, 1.3 + ((i * 5) % 9) * 0.055, -3.6 + Math.sin(a) * r); k.box('inn', p[0], p[1], p[2], 0.06, 0.1, 0.06, a, { col: [rgb(206, 196, 184), rgb(178, 110, 112), rgb(84, 112, 70)][i % 3], aux: [0.05, 3.5, 1] }); }
    const cart = (u: number, d: number) => { const g = s.part(u, u + 1.1, d); g.box('metal', 0, 1.1, 0.16, 0.24, -0.55, 0, BR, true); for (const a of [0.03, 1.07]) g.wire('metal', [[a, 0.2, -0.27], [a, 1.6, -0.27], [0.55, 1.85, -0.27]], 0.035, L(rgb(170, 142, 84))); g.box('conc', 0.1, 0.7, 0.24, 0.72, -0.48, -0.1, L(rgb(62, 50, 44)), true), g.box('conc', 0.2, 0.95, 0.72, 1.0, -0.46, -0.12, L(rgb(54, 70, 84)), true); for (const a of [0.15, 0.95]) for (const b of [-0.45, -0.1]) { const p = g.xz(a, b); k.tube('metal', p[0], p[1], 0.07, 0.02, 0.16, L(DARK), 8); } };
    cart(21.2, 2.6);
    for (const [u, d, a, c] of [[12.9, 1.5, 0.2, 1], [21, 1.5, -0.3, 1], [17.2, 2.5, 3.3, 0], [22.6, 2.9, 1.9, 0]]) { const p = s.at(u, 0.06, d); guest(k, p[0], p[1], p[2], Math.atan2(s.n[0], s.n[1]) + a, false, c ? rgb(40, 42, 50) : rgb(110, 96, 82), rgb(26, 23, 22), 0.4); }
    // tubs of clipped green at the doors, a dark mat with a pale edge
    for (const u of [12.4, 17, 21.6]) { const g = s.part(u - 0.45, u + 0.45, 1.3); g.box('stone', 0, 0.9, 0.06, 0.66, -0.45, 0.4, L(rgb(84, 80, 76), 0.45, 0), true); const p = s.xz(u, 1.28); k.shrub(p[0], 0.6, p[1], 0.62, 900 + Math.round(u)); }
    s.box('conc', 13.4, 20.6, 0.05, 0.075, 1.9, 4.4, L(rgb(70, 56, 46))), s.box('conc', 13.3, 20.7, 0.05, 0.07, 1.8, 4.5, L(rgb(150, 136, 110)));
  });
  // the porch: a bronze roof on four slim posts, lamps in it, the name standing on its edge
  s.box('metal', 9.6, 24.5, 4.6, 5.0, 0, 7.9, L(rgb(86, 76, 62), 1.24, 0), true), s.box('metal', 9.5, 24.6, 5.0, 5.08, 0, 8, L(rgb(70, 60, 46)), true);
  for (const u of [11, 24.4]) for (const d of [3.8, 7.4]) { const p = s.xz(u, d); k.tube('metal', p[0], p[1], 0.14, 0, 4.6, BR, 12), k.tube('stone', p[0], p[1], 0.24, 0, 0.2, L(rgb(110, 104, 96)), 12); }
  for (const d of [1.3, 3.6, 5.9]) soffit(s, 10.4, 23.7, 4.6, d, 7, { wall: d < 2 ? 0.0 : -60, fall: 4.2 });
  s.letters('hotel', 17.05, 5.16, 0.66, { col: rgb(190, 166, 112), side: rgb(120, 100, 66), d: 7.6, t: 0.1, day: 0.03, night: 1.1 });
  const sign = (f: Face, id: string, u: number, y = 4.72, h = 0.3) => f.letters(id as NameId, u, y, h, { col: rgb(190, 166, 112), side: rgb(96, 80, 54), d: 0.08, t: 0.05, day: 0.03, night: 1.05 });
  sign(s, 'gb_deli', 4.9, 5.16), sign(s, 'gb_lounge', 29, 5.2);
  notice(s, 1, 1.3, 0.34, 0.5, -0.08), camera(s, 9.6, 4.2, 0.12), camera(s, 24.5, 4.2, 0.12);
  for (let i = 0; i < 4; i++) k.detail(() => { const u = 25.6 + i * 1.95; s.box('stone', u, u + 1.6, 0, 0.5, 0.6, 1.1, L(rgb(96, 90, 82), 0.8, 0), true); for (let j = 0; j < 3; j++) { const p = s.xz(u + 0.3 + j * 0.5, 0.85); k.shrub(p[0], 0.44, p[1], 0.36, 930 + i * 5 + j); } });
  bollards(s, [0.6, 2.8, 5, 7.2, 27, 29.5, 32], 4.2, bronze);
  // the east side: the box's flank, then the north slab coming down on a stone foot with shops in it
  const ef = facing(k, low, 1, 0), E = e.len, g = L(rgb(122, 112, 98), 1.3, 1.7);
  ef.rect('stone', 0, ef.len, 0, foot, -0.02, g), ef.glass(1, ef.len - 1.5, 1, 4.4, 0.02, { nu: 4, nv: 1, col: rgb(60, 62, 60), line: 0.05, use: 2 });
  e.box('stone', 0, E, c1, foot + 0.2, -0.3, 0.12, g, true);
  const N = 4, w = E / N;
  for (let i = 0; i < N; i++) {
    const a = i * w + 0.5, b = (i + 1) * w - 0.1;
    e.box('stone', i * w - (i ? 0.1 : 0), a, 0, c1, -0.5, 0.12, g, true);
    if (i > 1) { stoneFloor(e, a, (i + 1) * w - 0.1, c1, g, { step: 3.6, w: 2.2, sill: 1, head: 4, use: 2 }); continue; }
    if (i === 1) parlour(k, e, [a, b, 0.14, c1], -0.15, 6, 'cakes', 981);
    else parlour(k, e, [a, b, 0.14, c1], -0.15, 6, 'soap', 980);
    e.pane(a, b, 0.14, c1, -0.15, 0.1, 1.15), front(e, a, b, 0.14, c1, -0.15, { doors: [a + 2.9], transom: 2.7, step: 1.4, col: bronze });
  }
  for (let i = 0; i <= N; i++) e.wash(Math.max(0, i * w - 0.7), Math.min(E, i * w + 0.9), 0.2, 4.8, 0.14, rgb(48, 40, 26));
  // the back and the west side of it: granite, a gate for the vans, units
  for (const f of k.faces(B)) if (f.n[1] < -0.9 || f.n[0] < -0.9) {
    const rear = f.n[1] < -0.9;
    stoneFloor(f, 0, f.len, foot + 0.2, g, { step: 4.4, w: 2.4, sill: 1.2, head: 4.2, not: (i) => rear && (i === 2 || i === 3) });
    if (rear) k.detail(() => { for (const u of [9.4, 13.9]) { f.box('metal', u, u + 3.8, 0, 4, 0, 0.1, L(rgb(120, 124, 124), 0, 0.13)), f.box('metal', u - 0.1, u + 3.9, 4, 4.3, 0, 0.3, L(rgb(96, 98, 98)), true); } f.box('metal', 20, 21, 0, 2.2, 0, 0.08, L(rgb(92, 98, 100))); });
    if (rear) for (let i = 0; i < 5; i++) condenser(f, 24 + i * 1.3, 0.1, 0.05, true);
    camera(f, 1, 4.6, 0), camera(f, f.len - 1, 4.6, 0);
  }
  k.cap('stone', back([[x1, z0], [x0, z0], [x0, z1], [x1, z1]], -0.3), 0.06, L(rgb(150, 144, 134), 0.9, 0.9));

}
