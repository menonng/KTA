// East end of 명동길: a hotel of brick and its neighbour of white bands. Two 360° photographs of a June evening (docs/districts/euljiro.md).
import { Face, rgb, type Hole, type Kit, type RGB, type V2 } from '../../kit';
import { along, column, G, hall, L, put, sunk } from './parts';

/**
 * The hotel: a narrow tower with a blind front of dull brick, small square windows down its long sides, set back over a wide brick
 * front with a field of missing bricks and a woven band; under it a deep copper-coloured canopy and the glazed lobby.
 */
export function brickHotel(k: Kit) {
  const a: V2 = [5299.4, -751.8], b: V2 = [5325.4, -760], bw: V2 = [5291.9, -799.6], be: V2 = [5319.9, -786], LOW = 5.7, POD = 16.2, TOP = 89.8;
  const brick = L(rgb(92, 64, 51)), dull = L(rgb(82, 75, 68)), dark = L(rgb(22, 16, 13)), f = new Face(k, a, b), n = f.len;
  // the brick front: the field of holes, the woven band
  const field: [number, number, number, number] = [0.2, n * 0.6, 9.9, 13];
  f.rect('brick', 0, n, LOW + 0.6, POD, 0, brick);
  k.detail(() => {
    for (let j = 0; j < 12; j++) for (let i = 0; i < 40; i++) {
      const u = field[0] + 0.2 + i * 0.38 + (j % 2) * 0.19, y = field[2] + j * 0.26;
      f.plate('conc', [[u, y - 0.12], [u + 0.12, y], [u, y + 0.12], [u - 0.12, y]], 0.006, 0.006, dark);
    }
    for (let j = 0; j < 7; j++) for (let i = 0; i < 68; i++) if ((i + j) % 2) f.box('brick', 0.1 + i * 0.4, 0.4 + i * 0.4, LOW + 1 + j * 0.2, LOW + 1.12 + j * 0.2, 0, 0.05, L(rgb(108, 74, 56)));
  });
  f.box('metal', -0.1, n + 0.1, POD - 0.1, POD + 0.2, -0.4, 0.1, L(rgb(58, 48, 42)));
  const out = 3.6;
  put(f, 'noeul', n * 0.4, LOW + 0.72, 0.74, { d: out - 0.3, t: 0.1, day: 0.12 });
  f.wash(0, n, LOW + 0.6, 10, 0.02, rgb(110, 66, 30));
  for (const g of along(k, [b, be, bw, a])) g.rect('brick', 0, g.len, 0, POD, 0, L(rgb(86, 62, 50))), g.box('metal', 0, g.len, POD - 0.1, POD + 0.2, -0.3, 0.06, L(rgb(58, 48, 42)));
  k.cap('conc', [a, b, be, bw], POD - 0.05, L(rgb(110, 106, 100)));
  // canopy: lit from its edge, small lamps in a coppery ceiling
  const C = [f.xz(-0.4, out), f.xz(n + 0.2, out), f.xz(n + 0.2, -5), f.xz(-0.4, -5)] as V2[];
  k.cap('metal', C, LOW, L(rgb(112, 76, 42), 0.3, 0), true), k.cap('metal', C, LOW + 0.62, L(rgb(70, 60, 52)));
  f.box('metal', -0.4, n + 0.2, LOW, LOW + 0.62, out - 0.3, out, L(rgb(66, 54, 44)));
  f.box('face', -0.4, n + 0.2, LOW - 0.02, LOW + 0.05, out - 0.02, out + 0.03, G(rgb(214, 160, 88), 0.05, 1));
  for (const u of [-0.4, n + 0.2]) {
    const g = u < 0 ? new Face(k, f.xz(u, 0), f.xz(u, out)) : new Face(k, f.xz(u, out), f.xz(u, 0));
    g.rect('metal', 0, g.len, LOW, LOW + 0.62, 0, L(rgb(66, 54, 44)));
  }
  k.detail(() => {
    for (const d of [-1.4, 0.9, 2.6]) for (let u = 1; u < n; u += 2.6) {
      const p = f.xz(u, d);
      k.box('lamp', p[0], LOW - 0.03, p[1], 0.14, 0.05, 0.14, 0, L(rgb(255, 214, 150)), true);
    }
  });
  f.wash(0, n, LOW - 0.1, 2.6, -3.1, rgb(120, 78, 30));
  hall(k, f, 0.4, n - 0.4, 0.06, LOW - 0.4, -3.4, ['lobby', 'cafe', 'lobby'], 301, rgb(136, 96, 54), { fill: 21, bay: 1.7, bar: 2.9, door: n * 0.45, col: rgb(48, 38, 30) });
  for (let i = 0; i < 6; i++) column(k, f.xz(1.6 + i * ((n - 3.2) / 5), -0.5), 0.36, 0, LOW, L(rgb(74, 64, 54)), 'stone');
  k.cap('stone', [f.xz(0, 0), f.xz(n, 0), f.xz(n, -4.6), f.xz(0, -4.6)], 0.05, L(rgb(98, 88, 78), 0.6, 0.6));
  // the tower
  const w0: V2 = [5300.9, -763.6], e0: V2 = [5315.4, -764.2], S = new Face(k, w0, e0), E = new Face(k, e0, [5305.7, -803.3]), N = new Face(k, [5305.7, -803.3], [5291.75, -799.7]), W = new Face(k, [5291.75, -799.7], w0);
  S.rect('brick', 0, S.len, POD - 0.2, TOP - 3.6, 0, dull);
  for (const u of [2.4, 6.4, 10.4]) S.wash(u - 0.6, u + 3, POD, 24, 0.03, rgb(96, 62, 20)), S.wash(u, u + 1.6, POD, 21, 0.03, rgb(110, 72, 24));
  for (const g of [E, W]) {
    const h: Hole[] = [];
    for (let j = 0; j < 19; j++) for (let i = 0; i < 9; i++) h.push({ u0: 2.2 + i * 4.1, u1: 3.9 + i * 4.1, y0: 18.6 + j * 3.52, y1: 20.1 + j * 3.52 });
    sunk(k, g, 'brick', POD - 0.2, TOP - 3.6, h, L(rgb(90, 86, 81)), { col: rgb(44, 54, 62), pw: 0.86, deep: 0.16, use: 1, frame: rgb(70, 70, 70) });
  }
  N.rect('brick', 0, N.len, 0, TOP - 3.6, 0, dull);
  for (const g of [S, E, N, W]) {
    g.glass(0.3, g.len - 0.3, TOP - 3.4, TOP - 0.6, -0.12, { nu: Math.round(g.len / 1.8), nv: 1, col: rgb(56, 70, 80), use: 3 });
    g.box('metal', 0, g.len, TOP - 0.65, TOP, -0.4, 0.12, L(rgb(96, 92, 88))), g.box('metal', 0, g.len, TOP - 3.7, TOP - 3.35, -0.4, 0.06, L(rgb(96, 92, 88)));
  }
  put(E, 'noeulEn', 9, TOP - 8.4, 1.7, { d: 0.05, t: 0.15 });
  k.cap('conc', [S.a, S.b, N.a, N.b], TOP - 0.7, L(rgb(108, 106, 102)));
  k.box('metal', 5304, TOP - 0.7, -782, 4, 3.2, 8, 0.24, L(rgb(120, 118, 114), 1.2, 0));
  // the boulder with lamps before the drive is left to the street furniture
}

/** Offices in bands: white sheet-metal sills and strips of dark glass to the street, a grey side wall with slits by turns. */
export function bandOffice(k: Kit) {
  const c: V2[] = [[5329.2, -748.9], [5343.55, -755.3], [5335.05, -777.75], [5322.75, -772.25]], [s, e, n, w] = along(k, [...c, c[0]]), TOP = 46, B = 6.7, FH = 3.26, white = L(rgb(100, 103, 105), 2.2, 0), glass: RGB = rgb(28, 42, 54), rows = 11;
  for (const f of [s, e]) {
    for (let j = 0; j < rows; j++) {
      const y = B + j * FH;
      f.box('metal', 0, f.len, y, y + 1.5, -0.3, 0, white);
      f.glass(0, f.len, y + 1.5, y + FH, -0.2, { nu: Math.round(f.len / 1.25), nv: 1, col: glass, line: 0.05 });
      k.detail(() => {
        for (let u = 0; u < f.len; u += 1.25) f.box('metal', u - 0.025, u + 0.025, y + 1.5, y + FH, -0.2, -0.12, L(rgb(40, 46, 52)));
        f.box('metal', 0, f.len, y + 1.98, y + 2.03, -0.2, -0.13, L(rgb(40, 46, 52)));
      });
    }
    f.box('metal', 0, f.len, B + rows * FH, TOP, -0.3, 0, white);
  }
  const grey = L(rgb(104, 98, 92), 1.6, 0.8), slits: Hole[] = [];
  for (let j = 0; j < 11; j++) slits.push({ u0: j % 2 ? 7 : 14.6, u1: j % 2 ? 12.4 : 22, y0: B + 1.5 + j * FH, y1: B + 2.75 + j * FH }), slits.push({ u0: j % 2 ? 2 : 3.4, u1: j % 2 ? 2.8 : 4.2, y0: B + 1.3 + j * FH, y1: B + 2.3 + j * FH });
  sunk(k, w, 'stone', 0, TOP, slits, grey, { col: glass, pw: 1.2, deep: 0.16, frame: rgb(44, 48, 52) });
  n.rect('stone', 0, n.len, 0, TOP, 0, grey);
  k.roof('metal', c, TOP, 0.9, 0.25, L(rgb(118, 120, 120)));
  k.box('metal', 5332.5, TOP - 0.9, -764, 4, 3.6, 4.4, 0.35, L(rgb(120, 120, 118), 1.2, 0));
  // street floor: steps up on the left, the lit front of a restaurant and its sign
  s.box('metal', 0, s.len, 5.1, B, -0.3, 0.05, L(rgb(108, 110, 110), 2.2, 0));
  hall(k, s, 0.5, 5.4, 0.7, 5.1, -2.4, ['lobby'], 311, rgb(118, 110, 100), { fill: 4.9, bay: 1.6, bar: 2.8 });
  for (let i = 0; i < 4; i++) s.box('stone', 0.5, 5.4, 0, 0.7 - i * 0.17, -2.2, -1.2 + i * 0.32, L(rgb(108, 104, 100)));
  s.box('stone', 0, 0.55, 0, 5.1, -2.4, 0.02, grey), s.box('stone', 5.4, 6, 0, 5.1, -2.4, 0.02, L(rgb(96, 62, 46)));
  hall(k, s, 6, s.len, 0.06, 4.1, -0.5, ['cafe', 'bakery'], 315, rgb(196, 160, 108), { fill: s.len - 6, bay: 1.9, bar: 2.7, col: rgb(92, 60, 42), door: 11 });
  hall(k, e, 0, e.len, 0.06, 4.1, -0.5, ['cafe', 'office'], 319, rgb(196, 160, 108), { fill: 12, bay: 1.9, bar: 2.7, col: rgb(92, 60, 42) });
  s.box('face', 6, s.len, 4.1, 4.75, -0.4, 0.5, G(rgb(212, 200, 176), 0.05, 0.9)), e.box('face', 0, 12, 4.1, 4.75, -0.4, 0.4, G(rgb(212, 200, 176), 0.05, 0.9)), e.rect('stone', 0, e.len, 4.1, 5.2, -0.3, grey);
  e.box('metal', 0, e.len, 5.1, B, -0.3, 0.05, L(rgb(108, 110, 110), 2.2, 0));
  s.box('metal', 10.6, 15.2, 5, 6.3, 0.3, 0.45, L(rgb(46, 36, 30)), true), [5, 6.22].forEach((y) => s.box('face', 10.6, 15.2, y, y + 0.08, 0.45, 0.49, G(rgb(214, 170, 92), 0.05, 1))), put(s, 'table', 12.9, 5.3, 0.68, { d: 0.46, t: 0.05 });
  // the tall case of tenants' signs at the corner
  const cards: [string, RGB][] = [['t1', rgb(206, 208, 208)], ['t2', rgb(38, 44, 60)], ['t3', rgb(44, 96, 138)], ['t4', rgb(150, 56, 62)], ['t5', rgb(208, 206, 200)], ['t6', rgb(204, 206, 206)]];
  s.box('metal', 0.1, 1.25, 7, 26, 0.02, 0.4, L(rgb(120, 122, 124)));
  cards.forEach(([id, c1], i) => {
    const y = 22.9 - i * 3.1, dark = c1[0] + c1[1] + c1[2] < 0.9;
    s.box('face', 0.17, 1.18, y, y + 2.8, 0.4, 0.44, G(c1, 0.05, 0.85));
    put(s, id, 0.67, y + 2.1, 0.44, { down: 1.25, d: 0.44, t: 0.03, col: dark ? rgb(226, 226, 222) : rgb(44, 50, 60) });
  });
}
