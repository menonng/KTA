// East end of 명동길: a hotel of brick and its neighbour of white bands. Two 360° photographs of a June evening (docs/districts/euljiro.md).
import { ball, disc, I, room } from '../../indoors';
import { Face, rgb, rng, type Hole, type Kit, type RGB, type V2 } from '../../kit';
import { camera, condenser, doors, drain, inside, meters } from '../ydp/fittings';
import { along, column, DARK, G, hall, L, nameOf, put, roofGear, STEEL, sunk, turning } from './parts';

/**
 * The hotel: a narrow tower with a blind front of dull brick, small square windows down its long sides, set back over a wide brick
 * front with a field of missing bricks and a woven band; under it a deep copper-coloured canopy and the glazed lobby.
 */
export function brickHotel(k: Kit) {
  const a: V2 = [5299.4, -751.8], b: V2 = [5325.4, -760], bw: V2 = [5291.9, -799.6], be: V2 = [5319.9, -786], LOW = 5.7, POD = 16.2, TOP = 89.8;
  const brick = L(rgb(104, 76, 61), 0.2, 0.067, 0.5), dull = L(rgb(86, 80, 73), 0.2, 0.067, 0.5), dark = L(rgb(22, 16, 13)), f = new Face(k, a, b), n = f.len;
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
  put(f, 'noeul', n * 0.4, LOW + 0.74, 0.62, { d: out - 0.3, t: 0.1, day: 0.12 });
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
  // ---- the lobby: one wide room of walnut and pale stone, its desk before a lit wall of shelves; the turning door with a plain one at its sides
  const D = -3.4, a0 = 0.5, a1 = n - 0.5, H = LOW - 0.45, q = inside(k, f, 0.06, D, 301), R = rng(31), wal = rgb(92, 68, 50), br = rgb(176, 138, 80);
  room(k, f, a0, a1, 0.06, H, D - 0.05, 10, { floor: rgb(150, 138, 122), wall: wal, ceil: rgb(188, 176, 158), lamps: 'none' });
  k.detail(() => {
    for (let u = a0 + 0.2; u < a1; u += 0.5) q.box(u, u + 0.06, 0, H - 0.2, 9.85, 9.95, rgb(64, 46, 34));
    for (let u = a0 + 1.2; u < a1; u += 2.1) for (const v of [1.3, 4, 7]) disc(k, f.at(u, H - 0.02, D - v), 0.12, I(rgb(255, 232, 190), 9, 2.8), 8);
    // the desk and the wall behind it, two clerks; a lit niche with the hotel's name
    q.box(13, 19.4, 0, 1.06, 7.4, 8.2, rgb(70, 52, 40)), q.box(12.9, 19.5, 1.06, 1.12, 7.3, 8.3, rgb(206, 198, 184)), q.box(13, 19.4, 0.1, 0.14, 7.37, 7.4, rgb(255, 214, 150), 1.8), q.box(12.6, 19.8, 0.9, 3.9, 9.7, 9.9, rgb(188, 168, 136), 0.35);
    for (let j = 0; j < 4; j++) { q.box(12.6, 19.8, 1.5 + j * 0.6, 1.54 + j * 0.6, 9.4, 9.72, wal); for (let i = 0; i < 9; i++) if (R() < 0.75) q.box(12.9 + i * 0.76, 13.05 + i * 0.76 + R() * 0.2, 1.54 + j * 0.6, 1.7 + j * 0.6 + R() * 0.26, 9.45, 9.65, [rgb(150, 132, 104), rgb(96, 110, 112), br, rgb(198, 190, 176)][Math.floor(R() * 4)], 0.1); }
    f.letters(nameOf('noeulEn'), 16.2, 4.05, 0.34, { col: rgb(220, 190, 130), d: D - 9.68, t: 0.03, day: 0.5, night: 9.6, m: 'inn', ms: 'inn' });
    for (const u of [14.4, 17.8]) q.who(u, 8.75), q.box(u - 0.35, u + 0.15, 1.12, 1.42, 7.9, 7.93, DARK);
    q.who(15.9, 6.7, false, 3.14), q.who(18.3, 6.4, false, 2.7);
    // rings of glass balls hung over the middle, sofas on a carpet to the left, lifts to the right
    for (const [u, v] of [[9.3, 4.4], [16.2, 4.4], [22, 4.4]]) { for (let i = 0; i < 14; i++) { const t = i * 0.449, r = 0.75, h = H - 1 - 0.25 * (i % 3); ball(k, 'inn', q.at(u + Math.cos(t) * r, h, v + Math.sin(t) * r), 0.085, I(rgb(255, 226, 176), v, 3), 6), q.bar([u + Math.cos(t) * r, h, v + Math.sin(t) * r], [u + Math.cos(t) * r, H - 0.06, v + Math.sin(t) * r], 0.01, DARK); } }
    q.box(2.2, 9.2, 0, 0.015, 2, 7, rgb(112, 74, 62));
    for (const [u, v, t] of [[3.9, 5.9, 0], [7.2, 5.9, 0], [3.9, 2.7, 1], [7.2, 2.7, 1]] as const) { q.box(u - 1, u + 1, 0.1, 0.44, v - 0.4, v + 0.4, rgb(140, 124, 102)), q.box(u - 1, u + 1, 0.44, 0.84, t ? v - 0.42 : v + 0.26, t ? v - 0.26 : v + 0.42, rgb(128, 112, 92)); for (const e of [-1.08, 0.94]) q.box(u + e, u + e + 0.14, 0.1, 0.62, v - 0.4, v + 0.4, rgb(118, 102, 84)); if (R() < 0.75) q.who(u - 0.3, v, true, t ? 3.14 : 0); if (R() < 0.4) q.who(u + 0.45, v, true, t ? 3.14 : 0); }
    for (const u of [3.9, 7.2]) q.box(u - 0.6, u + 0.6, 0.36, 0.41, 3.95, 4.65, rgb(70, 52, 40)), q.box(u - 0.5, u + 0.5, 0, 0.36, 4.05, 4.55, DARK);
    for (const u of [21.4, 23.6]) q.box(u - 0.75, u + 0.75, 0, 2.5, 9.7, 9.93, br, 0.25), q.box(u - 0.01, u + 0.01, 0, 2.5, 9.68, 9.7, DARK), q.box(u - 0.15, u + 0.15, 2.6, 2.7, 9.75, 9.93, rgb(206, 120, 66), 1.6);
    q.who(21.6, 8.6, false, 3.14), q.who(11.2, 2.6, false, 0.3);
    // a trolley of brass with two cases
    { const u = 20.4, v = 2.4; q.box(u - 0.5, u + 0.5, 0.14, 0.2, v, v + 0.6, rgb(112, 52, 46)); for (const e of [-0.48, 0.48]) q.rod([u + e, 0.2, v + 0.3], [u + e, 1.6, v + 0.3], 0.02, br), q.rod([u + e, 0.07, v + 0.1], [u + e, 0.07, v + 0.16], 0.07, DARK), q.rod([u + e, 0.07, v + 0.44], [u + e, 0.07, v + 0.5], 0.07, DARK); q.rod([u - 0.48, 1.6, v + 0.3], [u + 0.48, 1.6, v + 0.3], 0.02, br), q.box(u - 0.4, u - 0.02, 0.2, 0.8, v + 0.1, v + 0.4, rgb(60, 74, 92)), q.box(u + 0.04, u + 0.42, 0.2, 0.66, v + 0.14, v + 0.42, rgb(150, 132, 108)); }
    for (const u of [1.2, 10.4, 25.4]) { const p = q.at(u, 0, 1.1); k.tube('inn', p[0], p[2], 0.28, 0.06, 0.62, I(rgb(64, 56, 50), 1), 12), k.shrub(p[0], 0.58, p[2], 0.55, 310 + u); }
  });
  f.pane(a0, a1, 0.06, H, D, 0.14, 1.1), f.box('metal', 0, n, H, LOW, D - 0.3, D + 0.1, L(rgb(56, 46, 38)));
  for (const [u, v] of [[0, a0], [a1, n]]) f.box('stone', u, v, 0, LOW, D - 1, D + 0.35, L(rgb(112, 96, 78), 0.9, 0.6), true);
  const fr = L(rgb(64, 50, 38));
  turning(k, f, 13.2, D + 0.4, L(rgb(150, 120, 76)), L(rgb(96, 76, 52), 0.6, 0)), doors(f, 9.1, 10.9, 0.08, 2.5, D + 0.02, L(rgb(150, 120, 76))), doors(f, 15.5, 17.3, 0.08, 2.5, D + 0.02, L(rgb(150, 120, 76)));
  k.detail(() => {
    for (let u = a0; u <= a1 + 0.01; u += (a1 - a0) / 15) if (Math.abs(u - 13.2) > 1.5) f.box('metal', u - 0.035, u + 0.035, 0.06, H, D - 0.06, D + 0.08, fr);
    for (const y of [0.1, 2.62, H - 0.05]) f.box('metal', a0, a1, y - 0.04, y + 0.04, D - 0.05, D + 0.07, fr);
    f.box('conc', 11.4, 15, 0.055, 0.075, D + 2.1, D + 3.4, L(rgb(92, 48, 42)));
    // the porter's stand of dark wood with its lamp, and a board with the hotel's rooms; posts of brass with a rope
    f.box('metal', 8.2, 9.2, 0.05, 1.12, -2.4, -1.85, L(rgb(70, 54, 42)), true), f.box('metal', 8.15, 9.25, 1.12, 1.17, -2.45, -1.8, L(rgb(150, 120, 76)), true), f.box('lamp', 8.3, 8.36, 1.17, 1.4, -2.2, -2.1, L(rgb(255, 226, 176)));
    for (const u of [18.2, 19.5, 20.8]) { const p = f.xz(u, -1.9); k.tube('metal', p[0], p[1], 0.15, 0.05, 0.08, L(rgb(150, 120, 76)), 12), k.tube('metal', p[0], p[1], 0.025, 0.08, 0.95, L(rgb(150, 120, 76)), 8); if (u < 20) f.wire('metal', [[u, 0.9, -1.9], [u + 0.4, 0.68, -1.9], [u + 0.9, 0.68, -1.9], [u + 1.3, 0.9, -1.9]], 0.035, L(rgb(96, 40, 42))); }
    for (let i = 0; i < 7; i++) { const p = f.xz(2 + i * 4, 3.1); k.tube('metal', p[0], p[1], 0.07, 0, 0.8, L(rgb(60, 52, 46)), 10), k.tube('metal', p[0], p[1], 0.075, 0.62, 0.7, L(rgb(176, 148, 90)), 10); }
    // ribs of the coppery ceiling
    for (let u = 0.4; u < n; u += 1.3) k.bar('metal', f.at(u, LOW - 0.02, D + 0.1), f.at(u, LOW - 0.02, out - 0.1), 0.05, 0.05, L(rgb(84, 58, 36)));
  });
  for (let i = 0; i < 6; i++) column(k, f.xz(1.6 + i * ((n - 3.2) / 5), -0.5), 0.36, 0, LOW, L(rgb(84, 74, 64), 0, 0.9), 'stone');
  k.cap('stone', [f.xz(0, 2.6), f.xz(n, 2.6), f.xz(n, D - 0.1), f.xz(0, D - 0.1)], 0.05, L(rgb(108, 100, 90), 0.6, 0.6));
  for (const u of [2.5, 21]) camera(f, u, LOW - 0.4, D + 0.1);
  // thickets of bamboo at both ends of the drive in long pots
  for (const [u0, u1] of [[-0.3, 1], [n - 1.2, n + 0.1]]) { f.box('stone', u0, u1, 0, 0.55, 0.6, 3.2, L(rgb(90, 82, 74), 0.9, 0), true); k.detail(() => { for (let i = 0; i < 15; i++) { const p = f.xz(u0 + 0.25 + ((i * 7) % 10) * 0.1, 0.8 + (i % 5) * 0.5), h = 2.6 + ((i * 5) % 7) * 0.26; k.tube('conc', p[0], p[1], 0.022, 0.5, h, L(rgb(92, 104, 58)), 5), k.shrub(p[0], h * 0.42, p[1], 0.42, 330 + i), k.shrub(p[0], h * 0.72, p[1], 0.36, 350 + i); } }); }
  // the tower
  const w0: V2 = [5300.9, -763.6], e0: V2 = [5315.4, -764.2], S = new Face(k, w0, e0), E = new Face(k, e0, [5305.7, -803.3]), N = new Face(k, [5305.7, -803.3], [5291.75, -799.7]), W = new Face(k, [5291.75, -799.7], w0);
  S.rect('brick', 0, S.len, POD - 0.2, TOP - 3.6, 0, dull);
  for (const u of [2.4, 6.4, 10.4]) S.wash(u - 0.6, u + 3, POD, 24, 0.03, rgb(96, 62, 20)), S.wash(u, u + 1.6, POD, 21, 0.03, rgb(110, 72, 24));
  for (const g of [E, W]) {
    const h: Hole[] = [];
    for (let j = 0; j < 19; j++) for (let i = 0; i < 9; i++) h.push({ u0: 2.2 + i * 4.1, u1: 3.8 + i * 4.1, y0: 18.6 + j * 3.52, y1: 20.1 + j * 3.52 });
    sunk(k, g, 'brick', POD - 0.2, TOP - 3.6, h, L(rgb(90, 86, 81)), { col: rgb(44, 54, 62), pw: 0.86, deep: 0.16, use: 1, frame: rgb(70, 70, 70) });
  }
  N.rect('brick', 0, N.len, 0, TOP - 3.6, 0, dull);
  for (const g of [S, E, N, W]) {
    g.glass(0.3, g.len - 0.3, TOP - 3.4, TOP - 0.6, -0.12, { nu: Math.round(g.len / 1.8), nv: 1, col: rgb(56, 70, 80), use: 3 });
    g.box('metal', 0, g.len, TOP - 0.65, TOP, -0.4, 0.12, L(rgb(96, 92, 88))), g.box('metal', 0, g.len, TOP - 3.7, TOP - 3.35, -0.4, 0.06, L(rgb(96, 92, 88)));
  }
  put(E, 'noeulEn', 9, TOP - 8.4, 1.7, { d: 0.05, t: 0.15 });
  k.cap('conc', [S.a, S.b, N.a, N.b], TOP - 0.7, L(rgb(108, 106, 102)));
  for (const g of [S, E, N, W]) g.wash(0, g.len, TOP - 0.7, TOP - 3.2, 0.02, rgb(96, 84, 60));
  // ---- the roof and the flat one over the front; the walls nobody looks at
  const RT = TOP - 0.7;
  S.box('metal', 3.5, 11.5, RT, RT + 3.2, -24, -10, L(rgb(120, 118, 114), 0, 0.2), true), roofGear(k, S, RT, { house: [3.5, 7, -31, -26.5], tank: [10.5, -29], vents: [[3, -5], [12, -6]], units: [3.2, -8.4, 6] });
  roofGear(k, f, POD - 0.05, { units: [20.5, -7.5, 4], vents: [[22, -11], [24, -12]], duct: [19, 25.4, -9.6] });
  const pe = new Face(k, b, be), pw = new Face(k, bw, a);
  drain(pe, 1, 0, POD, 0, rgb(96, 82, 72)), drain(pw, pw.len - 1.2, 0, POD, 0, rgb(96, 82, 72)), meters(pw, 20, 1.2, 5), condenser(pw, 26, 3.4), condenser(pw, 28, 3.4), condenser(pe, 16, 6.4), camera(pe, 3, 4.6), camera(pw, pw.len - 3, 4.6);
  k.detail(() => {
    for (const [g, u] of [[pe, 9], [pw, 12]] as [Face, number][]) g.box('metal', u, u + 1.9, 0.04, 2.3, 0, 0.06, L(rgb(70, 62, 56))), g.box('metal', u + 0.93, u + 0.97, 0.1, 2.25, 0.06, 0.07, L(DARK)), g.box('lamp', u + 0.7, u + 1.2, 2.6, 2.7, 0.02, 0.12, L(rgb(255, 226, 176))), g.box('metal', u + 3, u + 4.6, 2.6, 4, 0, 0.1, L(rgb(64, 58, 54), 0, 0.1));
  });
  for (const g of [pe, pw]) for (let u = 4; u + 2 < g.len; u += 6.2) { const h: Hole = { u0: u, u1: u + 1.8, y0: 8.4, y1: 10 }; g.glass(h.u0, h.u1, h.y0, h.y1, 0.02, { nu: 2, nv: 1, col: rgb(44, 54, 62), line: 0.035, use: 0 }), k.detail(() => g.frame(h, 0, 0.08, 0.1, L(rgb(70, 60, 52)))); }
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
  roofGear(k, s, TOP - 0.9, { house: [3, 7.6, -12, -6.5], tank: [11.5, -9], units: [8.6, -5.2, 4], vents: [[2, -4], [13, -15]], duct: [3, 9, -15] });
  // panes that tip, blinds, a thin rail of steel along each strip; on the sheet the heads of its screws
  k.detail(() => {
    const R = rng(63);
    for (const f of [s, e]) for (let i = 0; i < 9; i++) { const u = 1.25 * Math.floor(1 + R() * (f.len / 1.25 - 2)), y = B + 1.5 + FH * Math.floor(R() * rows); f.box('metal', u + 0.06, u + 1.19, y + 0.04, y + 0.46, -0.14, -0.02, L(rgb(44, 52, 60)), true); }
    for (const f of [s, e]) for (let j = 0; j <= rows; j++) f.box('metal', 0, f.len, B + j * FH - 0.03, B + j * FH + 0.03, -0.02, 0.03, L(rgb(140, 144, 146)));
  });
  drain(w, 24, 0, TOP, 0, rgb(120, 116, 110)), drain(n, 1, 0, TOP, 0, rgb(120, 116, 110));
  for (let j = 0; j < 10; j++) { const h: Hole = { u0: 3, u1: 5, y0: 8 + j * FH, y1: 9.4 + j * FH }, h2 = { ...h, u0: 8, u1: 10 }; for (const q of [h, h2]) if (q.u1 < n.len) n.glass(q.u0, q.u1, q.y0, q.y1, 0.02, { nu: 2, nv: 1, col: glass, line: 0.035 }), k.detail(() => n.frame(q, 0, 0.06, 0.08, L(rgb(120, 122, 122)))); if (j % 2) condenser(n, 6.5, 8 + j * FH); }
  meters(n, 2, 1.2, 6), k.detail(() => { n.box('metal', 9, 10, 0.04, 2.15, 0, 0.06, L(rgb(92, 98, 100))), n.box('metal', 9.82, 9.87, 1, 1.14, 0.06, 0.12, L(STEEL)), w.box('metal', 4, 5.4, 2.4, 3.6, 0, 0.1, L(rgb(84, 82, 78), 0, 0.1)); }), camera(w, 27, 4.4);
  // street floor: steps up on the left, the lit front of a restaurant and its sign
  s.box('metal', 0, s.len, 5.1, B, -0.3, 0.05, L(rgb(108, 110, 110), 2.2, 0));
  // ---- to the left broad steps between walls of red granite up to the offices' doors, lamps in a dark ceiling
  const red = L(rgb(92, 60, 50), 1.1, 0.75), UP = 1.2, DD = -4.4, tread = L(rgb(112, 108, 102), 1.2, 0);
  for (let i = 0; i < 8; i++) s.box('stone', 0.62, 5.9, 0, UP - i * 0.15, DD, DD + 2 + i * 0.32, tread);
  s.box('stone', 0, 0.62, 0, 5.1, DD, 0.02, grey, true), s.box('stone', 5.9, 6.5, 0, 5.1, DD, 0.02, red, true);
  new Face(k, s.xz(0.64, 0), s.xz(0.64, DD)).rect('stone', 0, 4.4, 0, 5.1, 0, red);
  k.cap('metal', [s.xz(0.6, 0), s.xz(5.9, 0), s.xz(5.9, DD), s.xz(0.6, DD)], 4.7, L(rgb(56, 54, 52), 1.3, 1.3), true), s.box('metal', 0.6, 5.9, 4.7, 5.12, -0.2, 0, L(rgb(70, 72, 72)));
  const q = inside(k, s, UP, DD, 311);
  room(k, s, 0.64, 5.88, UP, 4.7, DD - 0.05, 5, { floor: rgb(140, 136, 128), wall: rgb(150, 146, 136), ceil: rgb(190, 188, 182), lamps: 'grid' });
  s.pane(0.64, 5.88, UP, 4.7, DD, 0.14, 1), doors(s, 2.2, 4.2, UP + 0.02, UP + 2.45, DD + 0.02);
  k.detail(() => {
    for (const u of [0.68, 2.16, 4.24, 5.84]) s.box('metal', u - 0.04, u + 0.04, UP, 4.7, DD, DD + 0.1, L(rgb(112, 116, 116))); s.box('metal', 0.64, 5.88, UP + 2.5, UP + 2.58, DD, DD + 0.1, L(rgb(112, 116, 116)));
    for (const u of [1.6, 3.2, 4.8]) for (const d of [-1, -3]) { const p = s.xz(u, d); k.box('lamp', p[0], 4.66, p[1], 0.14, 0.05, 0.14, 0, L(rgb(244, 244, 232)), true); }
    for (const u of [0.8, 5.72]) s.wire('metal', [[u, 0.85, 0.2], [u, UP + 0.85, DD + 2.1], [u, UP + 0.85, DD + 0.4]], 0.045, L(STEEL)), s.wire('metal', [[u, 0, 0.2], [u, 0.85, 0.2]], 0.045, L(STEEL)), s.wire('metal', [[u, UP, DD + 2.1], [u, UP + 0.85, DD + 2.1]], 0.045, L(STEEL));
    for (const u of [1.7, 3.4]) q.box(u - 0.55, u + 0.55, 0, 2.1, 4.8, 4.95, rgb(160, 164, 166), 0.1), q.box(u - 0.01, u + 0.01, 0, 2.1, 4.78, 4.8, DARK); q.box(4.4, 5.6, 0.8, 2.2, 4.85, 4.95, rgb(30, 32, 36)); for (let i = 0; i < 8; i++) q.box(4.5, 5.2 + (i % 3) * 0.1, 0.95 + i * 0.15, 1.02 + i * 0.15, 4.83, 4.85, rgb(196, 198, 196), 0.3);
    q.who(3, 3.6, false, 3.14), q.who(4.6, 2, false, 0.4);
  });
  camera(s, 1, 4.5, -0.3);
  // ---- to the right the restaurant over a plinth of the same red stone: a wide window, its door up four steps
  const FL = 0.7, RD = -0.5, a0 = 6.5, a1 = s.len - 0.3, t = inside(k, s, FL, RD, 315), wood = rgb(138, 100, 66), R2 = rng(77);
  room(k, s, a0, a1, FL, 4.1, RD - 0.05, 8, { floor: rgb(112, 88, 66), wall: rgb(168, 140, 100), ceil: rgb(120, 96, 72), lamps: 'spots' });
  s.wall('stone', a0, 12.2, 0, 4.1, [{ u0: a0 + 0.5, u1: 11.8, y0: 1.45, y1: 3.95 }], red, -0.1), k.detail(() => s.reveal('stone', { u0: a0 + 0.5, u1: 11.8, y0: 1.45, y1: 3.95 }, 0.4, red, -0.1)), s.box('stone', a0, 12.2, 1.36, 1.46, -0.3, 0.06, L(rgb(112, 76, 64)));
  s.pane(a0 + 0.5, 11.8, 1.45, 3.95, RD + 0.06, 0.06, 1), s.pane(12.2, a1, FL, 4.1, RD, 0.06, 1), doors(s, 12.9, 14.7, FL + 0.02, FL + 2.3, RD + 0.02, L(rgb(112, 76, 52)));
  for (let i = 0; i < 4; i++) s.box('stone', 12.2, a1 - 0.2, 0, FL - i * 0.175, RD, 0.5 + i * 0.3, tread); s.box('stone', a1 - 0.25, s.len, 0, 1.1, RD, 1.5, red, true), s.box('stone', a1, s.len, 0, 4.1, RD - 0.2, 0.02, red, true);
  k.detail(() => {
    const fr = L(rgb(84, 56, 40));
    for (const u of [a0 + 0.53, 8.6, 10.2, 11.77]) s.box('metal', u - 0.035, u + 0.035, 1.45, 3.95, RD, RD + 0.12, fr); for (const u of [12.24, 12.86, 14.74, a1 - 0.04]) s.box('metal', u - 0.035, u + 0.035, FL, 4.1, RD, RD + 0.1, fr); s.box('metal', 12.2, a1, FL + 2.34, FL + 2.42, RD, RD + 0.1, fr), s.box('metal', a0 + 0.5, 11.8, 3.1, 3.16, RD, RD + 0.12, fr);
    // a cold case of dishes at the window, slats of wood on the back wall, tables with their lamps, the open kitchen and its cook
    t.box(7.2, 8.9, 0, 2.3, 0.6, 1.2, rgb(206, 206, 200)), t.box(7.26, 8.84, 0.3, 2.2, 0.57, 0.6, rgb(210, 226, 228), 0.7); for (let j = 0; j < 4; j++) { t.box(7.28, 8.82, 0.7 + j * 0.4, 0.72 + j * 0.4, 0.52, 0.58, rgb(150, 152, 150)); for (let i = 0; i < 6; i++) t.box(7.36 + i * 0.25, 7.52 + i * 0.25, 0.72 + j * 0.4, 0.82 + j * 0.4 + R2() * 0.14, 0.5, 0.57, [rgb(176, 96, 60), rgb(206, 190, 150), rgb(104, 132, 76), rgb(150, 70, 56)][Math.floor(R2() * 4)], 0.25); }
    for (let u = a0 + 0.2; u < a1; u += 0.42) t.box(u, u + 0.2, 0, 3.3, 7.85, 7.95, wood);
    t.box(7, 11.6, 0, 1.1, 5.6, 6.2, rgb(104, 74, 50)), t.box(6.9, 11.7, 1.1, 1.16, 5.5, 6.3, rgb(190, 160, 120)), t.box(7, 11.6, 2.5, 2.9, 5.5, 5.6, rgb(64, 44, 34)), t.who(8.6, 6.9), t.who(10.6, 6.9);
    for (let i = 0; i < 4; i++) { const u = 7.8 + i * 1.95, v = i > 2 ? 4 : 2.7; if (u > a1 - 0.8) continue; t.box(u - 0.42, u + 0.42, 0.7, 0.74, v, v + 0.8, rgb(176, 138, 96)), t.box(u - 0.04, u + 0.04, 0, 0.7, v + 0.36, v + 0.44, DARK), ball(k, 'inn', t.at(u, 2.2, v + 0.4), 0.14, I(rgb(255, 214, 140), v, 3), 8), t.bar([u, 2.3, v + 0.4], [u, 3.4, v + 0.4], 0.014, DARK); for (const [o, a] of [[-0.68, 1.57], [0.68, -1.57]]) { t.box(u + o - 0.2, u + o + 0.2, 0.4, 0.45, v + 0.2, v + 0.6, rgb(70, 48, 36)), t.box(u + o + Math.sign(o) * 0.2 - 0.02, u + o + Math.sign(o) * 0.2 + 0.02, 0.45, 0.9, v + 0.2, v + 0.6, rgb(70, 48, 36)); if (R2() < 0.6) t.who(u + o, v + 0.4, true, a); } for (let j = 0; j < 3; j++) t.box(u - 0.25 + j * 0.2, u - 0.13 + j * 0.2, 0.74, 0.79, v + 0.3, v + 0.42, rgb(206, 196, 176)); }
    // a menu on its stand, a clipped tree in a tub with small lamps, low seats, a cone
    { const g = s.part(11.2, 11.9, 1.2); g.box('metal', 0, 0.62, 0.05, 1.25, -0.05, 0, L(rgb(58, 42, 34)), true), g.rect('face', 0.06, 0.56, 0.35, 1.18, 0.005, G(rgb(196, 184, 156), 0.03, 0.5)); for (let i = 0; i < 6; i++) g.rect('conc', 0.12, 0.3 + (i % 3) * 0.07, 0.45 + i * 0.11, 0.49 + i * 0.11, 0.01, L(rgb(70, 56, 46))); }
    { const p = s.xz(s.len - 0.9, 1.7); k.tube('stone', p[0], p[1], 0.34, 0, 0.5, L(rgb(96, 70, 56)), 12); for (let i = 0; i < 5; i++) k.shrub(p[0], 0.45 + i * 0.33, p[1], 0.5 - i * 0.08, 380 + i); for (let i = 0; i < 14; i++) { const a = i * 2.4, y = 0.7 + i * 0.11, r = 0.52 - i * 0.03; ball(k, 'face', [p[0] + Math.cos(a) * r, y, p[1] + Math.sin(a) * r], 0.025, G(rgb(214, 178, 110), 0.2, 2), 4); } }
    for (const u of [7.4, 9.6]) s.box('metal', u, u + 1.2, 0.4, 0.46, 0.5, 0.85, L(rgb(112, 84, 58)), true), [0.1, 1.05].forEach((o) => s.box('metal', u + o, u + o + 0.06, 0, 0.4, 0.52, 0.83, L(DARK), true));
  });
  s.box('metal', a0, s.len, 4.1, 4.16, -0.5, 0.56, L(rgb(120, 116, 108)), true), camera(s, 12.1, 3.9, 0);
  e.rect('stone', 0, e.len, 0, 0.5, -0.1, red), hall(k, e, 0.3, e.len - 0.3, 0.5, 4.1, -0.5, ['cafe', 'cafe', 'office'], 319, rgb(168, 140, 100), { fill: e.len - 0.6, bay: 1.9, bar: 2.2, col: rgb(84, 56, 40) });
  for (let u = 0; u <= e.len; u += e.len / 4) e.box('stone', Math.max(0, u - 0.3), Math.min(e.len, u + 0.3), 0, 4.1, -0.6, 0.02, red, true);
  s.box('face', a0, s.len, 4.16, 4.75, -0.4, 0.5, G(rgb(206, 196, 174), 0.04, 0.95)), e.box('face', 0, 12, 4.16, 4.75, -0.4, 0.4, G(rgb(206, 196, 174), 0.04, 0.95)), e.rect('stone', 0, e.len, 4.1, 5.2, -0.3, grey);
  e.box('metal', 0, e.len, 5.1, B, -0.3, 0.05, L(rgb(108, 110, 110), 2.2, 0));
  // the house's own board of lit panes by the steps
  { const g = s.part(-0.9, 0, 0.9); g.box('metal', 0, 0.8, 0, 2.5, -0.3, 0, L(rgb(62, 64, 66)), true); [[1.7, rgb(190, 176, 168)], [1.05, rgb(196, 186, 176)], [0.4, rgb(160, 84, 78)]].forEach(([y, c1], i) => { g.box('face', 0.22, 0.58, y as number, (y as number) + 0.55, 0, 0.05, G(c1 as RGB, 0.05, 1)), put(g, ['t1', 't2', 't5'][i], 0.4, (y as number) + 0.22, 0.09, { d: 0.05, t: 0.01, col: rgb(50, 46, 46) }); }); }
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
