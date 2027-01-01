// The hotel beside 환구단 (소공로 106, 1970, twenty storeys): three wings meeting in a middle, their fronts three hollow curves of bronze-dark
// windows between pale pink bands, blind ends, the top storey all glass; a round house of brown granite before it towards the street, a low
// front of the same stone towards 환구단, a flat black roof over the drive with the name on it. Outline: the map's; the rest from street
// photographs of 2025 and pictures taken from the court (docs/districts/sogong.md).
import { Face, outward, rgb, rng, shade, type Kit, type V2 } from '../../kit';
import { room } from '../../indoors';
import { fitOut } from '../../trades';
import { bollard, door, pipe, planter, roofKit, tree } from '../itaewon/extras';
import { coffee } from '../itaewon/rooms';
import { landFrom } from './land';
import { HOTEL_ON } from './pavements';
import { L, drape, lathe } from './timber';

const T = landFrom(HOTEL_ON);
const BAND = L(rgb(184, 163, 149), 1.66, 0), FIN = L(rgb(178, 152, 137)), END = L(rgb(184, 158, 138), 3.4, 2.65), STONE = L(rgb(88, 68, 61), 0.9, 0.62), STONED = L(rgb(72, 56, 51), 0.9, 0.62), BLACK = L(rgb(34, 33, 34)), GLASS = rgb(62, 66, 76), STEEL = L(rgb(170, 172, 172));
/** Storeys: the lowest of guests at B, N of them FH high, the lounge all round over them. */
const B = 9.9, N = 16, FH = 2.64, LT = B + N * FH, TOP = 56.3;

/** The three curves, each from left to right as one stands before it, and the walls between them. */
const NORTH: V2[] = [[4825.6, -818.2], [4820.7, -811.5], [4818, -808.6], [4815, -806.3], [4811.2, -804.2], [4807.5, -802.7], [4803.1, -801.5], [4798.2, -800.6], [4793.4, -800.3], [4783.5, -801.3]];
const WEST: V2[] = [[4781.6, -783.4], [4792.1, -782.2], [4795.9, -780.9], [4800.4, -778.7], [4803.5, -776.8], [4806.3, -774.4], [4809, -771.8], [4811.5, -769.1], [4814.2, -765.6], [4817.9, -757.4]];
const EAST: V2[] = [[4836.5, -764.6], [4832.7, -773.2], [4831.7, -777.2], [4831.6, -780.8], [4831.9, -785], [4832.5, -788.9], [4833.4, -793.3], [4834.9, -797.6], [4836.6, -801.2], [4840.8, -807.6]];
/** n + 1 points at even steps along a line. */
function even(p: V2[], n: number): V2[] {
  const d = [0]; for (let i = 1; i < p.length; i++) d.push(d[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  return Array.from({ length: n + 1 }, (_, j) => { const t = (d[d.length - 1] * j) / n; let i = 1; while (i < p.length - 1 && d[i] < t) i++; const q = (t - d[i - 1]) / (d[i] - d[i - 1]); return [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * q, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * q] as V2; });
}

export function eastin(k: Kit) {
  const C = [even(NORTH, 13), even(WEST, 13), even(EAST, 12)], ring = outward([...C[0], ...C[1], ...C[2]]);
  // ---- the curves: a band at every floor, two panes between upright fins
  for (const [ci, c] of C.entries()) for (let b = 0; b + 1 < c.length; b++) {
    const f = new Face(k, c[b], c[b + 1]), w = f.len;
    for (let i = 0; i < N; i++) {
      const y = B + i * FH;
      f.rect('stone', 0, w, y, y + 0.86, 0, BAND, b * w), k.quad('stone', f.at(0, y + 0.86, 0), f.at(w, y + 0.86, 0), f.at(w, y + 0.86, -0.42), f.at(0, y + 0.86, -0.42), BAND), k.quad('stone', f.at(0, y, -0.42), f.at(w, y, -0.42), f.at(w, y, 0), f.at(0, y, 0), BAND);
      f.glass(-0.03, w + 0.03, y + 0.86, y + FH, -0.4, { nu: 2, nv: 1, col: shade(GLASS, 0.9 + 0.2 * (((i * 7 + b * 3 + ci) % 5) / 5)), line: 0.03, use: 1 });
    }
    f.box('stone', -0.13, 0.13, B, LT, -0.7, 0.05, FIN);
    // the deep band over them, the glass of the lounge, the roof's edge
    f.rect('stone', 0, w, LT, LT + 1.1, 0.03, BAND, b * w), k.quad('stone', f.at(0, LT + 1.1, 0.03), f.at(w, LT + 1.1, 0.03), f.at(w, LT + 1.1, -0.4), f.at(0, LT + 1.1, -0.4), BAND);
    f.glass(0, w, LT + 1.1, TOP - 0.5, -0.35, { nu: 2, nv: 1, col: rgb(104, 122, 128), line: 0.045, dark: false, use: 2 }), f.box('metal', 0, w, TOP - 0.5, TOP, -0.45, 0.06, L(rgb(176, 158, 144)));
  }
  // ---- blind ends: cast slabs five across, the bands' ends standing out at their edges, the lounge's glass over them
  for (const [i, [a, b]] of ([[NORTH[9], WEST[0]], [WEST[9], EAST[0]], [EAST[9], NORTH[0]]] as [V2, V2][]).entries()) {
    const f = new Face(k, a, b), w = f.len;
    f.rect('stone', 0, w, 0, LT + 1.1, 0, END), f.glass(0.3, w - 0.3, LT + 1.1, TOP - 0.5, -0.2, { nu: 8, nv: 1, col: rgb(104, 122, 128), line: 0.045, dark: false, use: 2 }), f.box('metal', 0, w, TOP - 0.5, TOP, -0.45, 0.06, L(rgb(176, 158, 144)));
    k.detail(() => {
      for (let j = 0; j <= N; j++) { const y = B + j * FH; f.box('stone', 0.25, w - 0.25, y - 0.09, y + 0.09, 0, 0.055, L(shade(END.col, 0.84))); for (const u of [-0.05, w - 0.35]) f.box('stone', u, u + 0.4, y, y + 0.86, -0.1, 0.14, BAND, true); }
      for (let j = 1; j < 5; j++) f.box('stone', (w * j) / 5 - 0.08, (w * j) / 5 + 0.08, B, LT, 0, 0.055, L(shade(END.col, 0.84)));
    });
    if (i < 2) f.letters('sogong_eastin', w / 2, LT - 2.3, 1.15, { col: rgb(74, 56, 48), d: 0.06, t: 0.16, day: 0.04, night: 1.5, fit: w * 0.62 }), f.letters('sogong_eastin_s', w / 2, LT - 4.1, 0.85, { col: rgb(74, 56, 48), d: 0.06, t: 0.16, day: 0.04, night: 1.5 });
  }
  roof(k, ring);
}
/** Its lower parts, a place of their own (the whole would be too much for one). */
export function eastinLow(k: Kit) { house(k), low(k), ballroom(k), drive(k), garden(k); }

/** The roof: a deck behind its edge, plant rooms, coolers in rows, the square for helicopters on the western wing. */
function roof(k: Kit, ring: V2[]) {
  k.cap('conc', ring, TOP - 0.7, L(rgb(146, 142, 134), 3, 3));
  for (const f of k.faces(ring)) f.rect('conc', 0, f.len, TOP - 0.7, TOP, -0.44, L(rgb(150, 138, 126)), 0), k.quad('conc', f.at(f.len, TOP - 0.7, -0.45), f.at(0, TOP - 0.7, -0.45), f.at(0, TOP, -0.45), f.at(f.len, TOP, -0.45), L(rgb(150, 138, 126)));
  const core: V2[] = [[4806, -797], [4820, -797.5], [4824, -786], [4812, -780.5], [4803.5, -787]];
  k.block('conc', core, TOP - 0.7, TOP + 3.6, L(rgb(168, 150, 136), 1.6, 1.3), false, L(rgb(120, 122, 118)));
  const H: V2 = [4792.3, -791.8]; k.box('metal', H[0], TOP + 0.5, H[1], 7.2, 0.35, 7.2, 0.1, L(rgb(132, 136, 134)), true);
  for (const [a, b] of [[-5.6, -5.6], [5.6, -5.6], [5.6, 5.6], [-5.6, 5.6]]) k.tube('metal', H[0] + a, H[1] + b, 0.14, TOP - 0.7, TOP + 0.5, STEEL, 6);
  k.detail(() => {
    const y = TOP + 0.87, c = { col: rgb(206, 202, 190), aux: [0.02, 0.1, 0] as [number, number, number] };
    for (let i = 0; i < 36; i++) { const a = (i / 36) * 6.2832, b = ((i + 1) / 36) * 6.2832, P = (t: number, r: number) => [H[0] + Math.cos(t) * r, y, H[1] + Math.sin(t) * r] as [number, number, number]; k.quad('face', P(b, 5.2), P(b, 5.6), P(a, 5.6), P(a, 5.2), c); }
    for (const [x, z, a, b] of [[-1.3, 0, 0.25, 1.9], [1.3, 0, 0.25, 1.9], [0, 0, 1.2, 0.24]]) k.cap('face', [[H[0] + x - a, H[1] + z - b], [H[0] + x + a, H[1] + z - b], [H[0] + x + a, H[1] + z + b], [H[0] + x - a, H[1] + z + b]], y, c);
    const R = rng(55); for (let i = 0; i < 9; i++) { const x = 4822 + (i % 3) * 2.6, z = -812 + Math.floor(i / 3) * 3.1; k.box('metal', x, TOP - 0.7, z, 1.05, 1.5 + R() * 0.3, 1.2, 0.5, L(rgb(180, 182, 178), 0.14, 0)), k.tube('metal', x, z, 0.6, TOP + 0.8, TOP + 1.15, L(rgb(70, 72, 74)), 10); }
    for (let i = 0; i < 5; i++) { const x = 4818 + i * 2.5, z = -768 + i * 0.9; k.box('metal', x, TOP - 0.7, z, 0.9, 1.4, 0.8, 0.35, L(rgb(186, 186, 180), 0.14, 0)); }
    k.tube('metal', 4814, -789, 0.1, TOP + 3.6, TOP + 9, L(rgb(190, 180, 176)), 6);
  });
}

/** The round house before the western curve: two storeys of wide glass between piers of brown granite, a rail on its roof. */
function house(k: Kit) {
  const O: V2[] = [[4785.4, -780.6], [4783.4, -779.7], [4780.5, -777.5], [4778.9, -775], [4778.1, -771.2], [4779.5, -766.7], [4781.8, -763.1], [4784.2, -760.2], [4789.9, -755], [4793.6, -752.4], [4797.8, -750.3], [4802.2, -749], [4807.2, -749], [4811.3, -751.2], [4813.2, -754], [4814, -758.5], [4813.7, -761], [4812.4, -764.3]];
  const p = even(O, 13), H = 10.2, lo = -1.2, ring = [...p, ...even(WEST, 13).slice(3, 12).reverse()];
  k.cap('conc', ring, H - 0.5, L(rgb(122, 118, 112), 1.2, 1.2));
  for (let i = 0; i + 1 < p.length; i++) {
    const f = new Face(k, p[i], p[i + 1]), w = f.len, g = Math.min(T(...p[i]), T(...p[i + 1])), a = 0.36, b = w - 0.36;
    f.box('stone', 0, w, Math.min(lo, g - 0.3), 0.55, -0.6, 0.06, STONED), f.box('stone', 0, w, 4.55, 5.75, -0.6, 0, STONE), f.box('stone', 0, w, 8.75, H, -0.6, 0.05, STONE), f.box('stone', -0.36, 0.36, 0, 8.8, -0.6, 0.12, STONE), f.box('stone', b, w + 0.36, 0, 8.8, -0.6, 0.12, STONE);
    // rooms: the restaurant below, a hall for feasts over it
    if (i > 9) room(k, f, a, b, 0.55, 4.55, -0.48, 6, { floor: rgb(110, 84, 64), wall: rgb(150, 118, 90), ceil: rgb(90, 78, 68), lamps: 'spots' }), f.pane(a, b, 0.55, 4.55, -0.42, 0.24, 1.4); else if (i % 3 === 1) coffee(k, f, [a, b, 0.55, 4.55], -0.42, 730 + i); else fitOut(k, f, a, b, 0.55, 4.55, -0.42, [i % 2 ? 'lobby' : 'cafe'], 700 + i);
    room(k, f, a, b, 5.75, 8.75, -0.48, 7, { floor: rgb(120, 92, 70), wall: rgb(196, 176, 150), ceil: rgb(220, 210, 194), lamps: 'discs' }), f.pane(a, b, 5.75, 8.75, -0.42, 0.2, 1.5);
    k.detail(() => {
      for (const [y0, y1, m] of [[0.55, 4.55, 3.1], [5.75, 8.75, 0]]) { f.frame({ u0: a, u1: b, y0, y1 }, -0.42, 0.06, 0.09, L(rgb(58, 46, 44)), { u: [a + (b - a) / 3, a + ((b - a) * 2) / 3], y: m ? [m] : [] }); }
      for (const u of [0, w / 2]) f.box('metal', u - 0.02, u + 0.02, H, H + 1.0, -0.3, -0.26, STEEL); for (const y of [0.98, 0.62, 0.3]) f.box('metal', 0, w, H + y - 0.02, H + y + 0.02, -0.3, -0.26, STEEL);
      for (const y of [4.55, 8.75]) f.box('stone', 0, w, y - 0.03, y + 0.05, 0, 0.09, L(shade(STONE.col, 1.2)));
      f.box('lamp', a + 0.1, b - 0.1, 4.5, 4.54, -0.3, -0.24, { col: rgb(255, 222, 170) }), f.wash(0, 0.4, 0.6, 4.2, 0.13, rgb(60, 40, 28));
    });
  }
  roofKit(k, new Face(k, p[9], p[5]), 4, 11, -7, -3.2, H - 0.5, 67, 5);
}

/** The low front towards 환구단: dark glass under flat black roofs, five wide windows over them, its western end rounded. */
function low(k: Kit) {
  const p: V2[] = [[4829.6, -826.2], [4822.5, -822.9], [4815.6, -819.7], [4808.7, -816.5], [4801.8, -813.3], [4794.9, -810.1], [4788.6, -807.2], [4784.5, -804.9], [4783.5, -801.3]], H = 9.9;
  k.cap('conc', [...p, ...even(NORTH, 13).reverse().slice(1)], H - 0.4, L(rgb(118, 112, 106), 1.2, 1.2));
  for (let i = 0; i + 1 < p.length; i++) {
    const f = new Face(k, p[i], p[i + 1]), w = f.len, big = i < 6, a = big ? 0.55 : 0.2, b = w - a;
    f.box('stone', 0, w, -0.8, 0.3, -0.7, 0, STONED), f.box('stone', 0, w, 3.7, 5.0, -0.7, 0, STONE), f.box('stone', 0, w, 8.0, H, -0.7, 0.04, STONE);
    for (const [u0, u1] of [[0, a], [b, w]]) f.box('stone', u0, u1, 0.3, 8, -0.7, 0.03, STONE);
    if (i === 0) f.rect('stone', a, b, 5, 8, -0.1, L(rgb(188, 186, 178), 1.6, 0)); // (one is blind, painted white)
    else room(k, f, a, b, 5, 8, -0.56, 8, { floor: rgb(132, 104, 80), wall: rgb(190, 178, 156), ceil: rgb(212, 204, 190), lamps: 'spots' }), f.pane(a, b, 5, 8, -0.5, 0.34, 1.8);
    if (i % 4 === 1) fitOut(k, f, a, b, 0.3, 3.7, -0.5, ['lobby'], 760 + i); else room(k, f, a, b, 0.3, 3.7, -0.56, 7, { floor: rgb(96, 82, 72), wall: rgb(112, 92, 78), ceil: rgb(150, 138, 124), lamps: 'spots' }), f.pane(a, b, 0.3, 3.7, -0.5, 0.42, 1.6);
    k.detail(() => {
      f.frame({ u0: a, u1: b, y0: 0.3, y1: 3.7 }, -0.5, 0.06, 0.09, BLACK, { u: big ? [w * 0.35, w * 0.65] : [] }), f.frame({ u0: a, u1: b, y0: 5, y1: 8 }, -0.5, 0.05, 0.08, L(rgb(66, 50, 48)), { u: big && i ? [w * 0.5] : [] });
      // curtains drawn to the sides
      if (big && i) for (const s of [a + 0.1, b - 1.3]) for (let j = 0; j < 6; j++) f.box('inn', s + j * 0.15, s + j * 0.15 + 0.11, 5.05, 7.95, -0.74 - (j % 2) * 0.05, -0.66 - (j % 2) * 0.05, { col: rgb(174, 184, 178), aux: [0, 0.3, 1] });
      if (big && i % 2 === 0) f.box('metal', 0.2, w - 0.2, 3.5, 3.72, 0, 1.7, BLACK, true);
      for (const u of [w * 0.25, w * 0.75]) f.box('metal', u - 0.015, u + 0.015, 8.1, 9.8, 0.04, 0.05, L(shade(STONE.col, 0.6)));
      f.box('metal', 0, w, H, H + 0.06, -0.72, 0.1, L(rgb(110, 84, 78)));
    });
  }
  // a frame of timber slats for the plants on its roof
  k.detail(() => { const f = new Face(k, [4812.5, -811.6], [4799.5, -806.4]); for (let i = 0; i < 6; i++) f.box('conc', 0, f.len, H + 0.5 + i * 0.28, H + 0.62 + i * 0.28, 0, 0.06, L(rgb(104, 62, 48)), true); for (let u = 0; u <= f.len; u += 1.9) f.box('conc', u, u + 0.1, H - 0.4, H + 2.3, -0.05, 0.1, L(rgb(84, 50, 40)), true); });
}

/** The great hall at the back: a round of pale panels, its roof with seams running out from the middle; the small wing by the lane. */
function ballroom(k: Kit) {
  const O: V2[] = [[4854.9, -803.7], [4853.1, -805], [4849.7, -806.3], [4846.8, -806.4], [4843, -805.3], [4839.8, -801.8], [4837.8, -798], [4836.5, -794.5], [4834.8, -787], [4834.3, -782.5], [4834.7, -777.9], [4835.7, -773.4], [4838.2, -769.1], [4842.1, -766.7], [4845.6, -766.5], [4849.9, -768], [4851.9, -769.5], [4854.1, -772.3], [4856.6, -776.5], [4858.4, -781.3], [4859.2, -786.4], [4859.3, -792.1], [4858.3, -796.7], [4856.1, -801.2]], H = 10.4, c: V2 = [4846.8, -786.4];
  for (const f of k.faces(O)) {
    f.rect('stone', 0, f.len, -1.5, 1.1, 0.05, STONED), f.rect('metal', 0, f.len, 1.1, H, 0, L(rgb(164, 156, 146), 1.2, 2.3));
    k.detail(() => f.box('metal', 0, f.len, H - 0.3, H + 0.15, -0.2, 0.12, L(rgb(112, 104, 98))));
  }
  const r = outward(O); r.forEach((a, i) => { const b = r[(i + 1) % r.length]; k.tri('metal', [a[0], H, a[1]], [b[0], H, b[1]], [c[0], H + 1.5, c[1]], L(rgb(92, 94, 96))); k.detail(() => k.bar('metal', [a[0], H + 0.04, a[1]], [c[0], H + 1.53, c[1]], 0.07, 0.09, L(rgb(116, 118, 120)))); });
  const w: V2[] = [[4819.7, -757], [4834.1, -757.5 + 0.2], [4837.5, -764.2], [4822, -760.9]]; k.block('stone', w, -1, 6.2, STONE, false, L(rgb(118, 112, 106)));
  for (const f of k.faces(w)) if (f.len > 8) { const a = 1, b = f.len - 1; f.rect('stone', 0, f.len, 2.9, 3.3, 0.06, STONED); k.detail(() => { for (let u = a; u < b; u += 0.22) f.box('conc', u, u + 0.06, 0.3, 5.6, 0.02, 0.1, L(rgb(108, 66, 50))); }); pipe(k, f, 0.5, -0.5, 6.1); }
}

/** The way in on the west: a flat black roof over the drive with the name along its edge, lamps in its ceiling, the lobby's glass, flags. */
function drive(k: Kit) {
  const A: V2 = [4773.2, -786.6], U: V2 = [-0.105, -0.9945], W: V2 = [0.9945, -0.105], Q = (u: number, v: number): V2 => [A[0] + U[0] * u + W[0] * v, A[1] + U[1] * u + W[1] * v], y0 = 4.1, y1 = 5.9, r = [Q(-1.5, -4.9), Q(19.5, -4.9), Q(19.5, 10.6), Q(-1.5, 8.6)];
  k.block('metal', r, y0, y1, BLACK, false, L(rgb(70, 70, 70), 1.2, 1.2)), k.cap('metal', r, y0, L(rgb(44, 42, 42), 0.6, 0.6), true);
  const street = k.faces(r).sort((a, b) => a.n[0] - b.n[0])[0], south = k.faces(r).sort((a, b) => b.n[1] - a.n[1])[0];
  for (const g of [street, south]) g.letters('sogong_eastin', g.len / 2, 4.72, 0.5, { col: rgb(226, 226, 222), d: 0.04, t: 0.07, day: 0.45, night: 1.5, fit: Math.min(6.4, g.len * 0.7), track: 0.06 });
  k.detail(() => { for (let u = 0; u < 19; u += 1.9) for (let v = -3.6; v < 8.6; v += 1.7) { const p = Q(u, v); k.box('lamp', p[0], y0 - 0.02, p[1], 0.08, 0.03, 0.08, 0.1, { col: rgb(255, 226, 180) }, true); } for (const g of k.faces(r)) g.box('metal', 0, g.len, y1 - 0.05, y1 + 0.05, -0.1, 0.06, L(rgb(70, 68, 68))); });
  for (const u of [0.6, 6.6, 12.6]) { const p = Q(u, -4.1); k.box('stone', p[0], T(...p) - 0.4, p[1], 0.42, y0 - T(...p) + 0.4, 0.42, 0.1, STONED); }
  // the lobby's front under it
  const e = new Face(k, [4783.7, -801.3], [4781.75, -783.4]), w = e.len;
  fitOut(k, e, 0.5, w - 0.5, 0.05, 3.9, 0.06, ['lobby'], 771), e.rect('stone', 0, w, 3.9, B, 0.08, STONE), e.rect('metal', 0, w, y0 - 0.3, y0, 0.1, BLACK);
  k.detail(() => { e.frame({ u0: 0.5, u1: w - 0.5, y0: 0.05, y1: 3.9 }, 0.06, 0.07, 0.09, L(rgb(52, 46, 44)), { u: [3, 5.6, 8, 10.4, 13, 15.4], y: [2.7] }), door(k, e, 5.75, 7.85, 0.05, 2.6, 0.08, { leaves: 2, col: rgb(150, 120, 84) }), door(k, e, 10.55, 12.85, 0.05, 2.6, 0.08, { leaves: 2, col: rgb(150, 120, 84) }); });
  planter(k, e, 1, 4.6, 0.7, 1.5, 0, 0.5, STONED, 880), planter(k, e, 13.6, 16.8, 0.7, 1.5, 0, 0.5, STONED, 890);
  for (const u of [0.5, 2.3, 4.1, 14, 15.8]) { const p = e.xz(u + 1, 3); bollard(k, p[0], 0, p[1], { r: 0.07 }); }
  // three staffs with the flags of nowhere in particular, by the round house
  for (const [i, c] of [rgb(160, 158, 152), rgb(74, 88, 116), rgb(138, 82, 66)].entries()) {
    const p: V2 = [4774.6 + i * 0.5, -782.2 + i * 2.2], g = T(...p); k.tube('metal', p[0], p[1], 0.06, g, 9.4, STEEL, 7);
    k.detail(() => { lathe(k, 'metal', p[0], 9.4, p[1], [[0.001, 0], [0.1, 0.08], [0.1, 0.14], [0.001, 0.22]], L(rgb(190, 166, 110)), 7); for (let j = 0; j < 5; j++) { const P = (q: number, h: number) => [p[0] - 0.06 - q * 0.26, h - q * q * 0.05, p[1] + Math.sin(q * 1.5) * 0.12] as [number, number, number], q = [P(j + 1, 7.95), P(j, 7.95), P(j, 9.2), P(j + 1, 9.2)] as const; k.quad('metal', q[0], q[1], q[2], q[3], L(c)), k.quad('metal', q[3], q[2], q[1], q[0], L(shade(c, 0.85))); } });
  }
}

/** The bank of green before the round house, the way for cars round it in small stones. */
function garden(k: Kit) {
  k.detail(() => {
    const R = rng(87), A: V2[] = [[4775.4, -767.5], [4778.6, -760.6], [4783.4, -755], [4789.4, -750.4], [4796.6, -747.4], [4804.4, -746.3], [4811.4, -747.6]];
    for (let i = 0; i + 1 < A.length; i++) for (let j = 0; j < 7; j++) { const t = (j + R() * 0.6) / 7, x = A[i][0] + (A[i + 1][0] - A[i][0]) * t, z = A[i][1] + (A[i + 1][1] - A[i][1]) * t; k.shrub(x + (R() - 0.5) * 0.7, T(x, z) - 0.1, z + (R() - 0.5) * 0.7, 0.5 + R() * 0.3, 1200 + i * 10 + j); }
  });
  for (const [x, z, h, s] of [[4780.6, -757.4, 8.4, 51], [4787, -751.6, 9.2, 53], [4794.6, -747.8, 8.8, 57], [4803.6, -746.2, 8.2, 59]]) tree(k, x, T(x, z), z, h, s, 2.6);
  drape(k, 'stone', [[4773.4, -803], [4783.3, -801.4], [4781.5, -783.6], [4776.8, -781.5], [4775.6, -771.5], [4770.2, -771.5], [4769, -786]], T, 0.04, L(rgb(112, 106, 100), 0.3, 0.2, 2), 6);
}
