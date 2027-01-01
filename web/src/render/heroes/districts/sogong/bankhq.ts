// The central bank's tall houses behind its museum: the white one of 1987 (16 storeys: eleven rows of square windows cut deep into a frame of white
// stone, a hall of columns under them and another over them), its low wing, and the dark one of 2023 beside it, all thin upright blades before grey glass.
// From an aerial press picture of 2023-03 and street pictures (docs/districts/sogong.md); the height solved from a picture taken before the museum's door.
import { Face, inset, rgb, rng, shade, type Hole, type Kit, type V2 } from '../../kit';
import { fitOut } from '../../trades';
import { groundFrom } from './ground';
import { HQ_ON, ANNEX_ON } from './pavements';
import { backs, camera, door, glass, planter, roofPlant, roofTop, tree } from './street';
import { L, lathe } from './timber';

const W = rgb(190, 187, 178), ST = L(W, 1.45, 0.9), PL = L(shade(W, 0.97)), DIM = L(shade(W, 0.78)), BLUE = rgb(54, 72, 84), DARK = rgb(44, 48, 52);
const TOP = 66.2, ROW = 3.536, LOW = 14.1, HIGH = LOW + 11 * ROW;

export function bankhq(k: Kit) {
  const T = groundFrom(HQ_ON), R: V2[] = [[4786.1, -555.1], [4822.7, -582], [4804.5, -610.4], [4768.4, -585.4]], rnd = rng(1987);
  for (const f of k.faces(R)) {
    const w = f.len, front = w > 40, main = front && f.n[1] > 0, e = front ? 3.6 : 2.4, n = front ? 11 : 13, slot = front ? 2.65 : 0.6, s = (w - 2 * e - 2 * slot) / n, ww = front ? 2.02 : 1.25, a0 = e + slot, lo = Math.min(T(...f.a), T(...f.b)) - 0.8, O = 0.7;
    const c = (i: number) => a0 + (i + 0.5) * s;
    // the closed corners, from the ground to the top
    for (const [a, b] of [[0, e], [w - e, w]]) f.rect('stone', a, b, lo, TOP - 0.6, 0, ST, a);
    // eleven rows of windows in a plate that stands before them
    const H: Hole[] = [];
    for (let j = 0; j < 11; j++) for (let i = 0; i < n; i++) H.push({ u0: c(i) - ww / 2, u1: c(i) + ww / 2, y0: LOW + j * ROW + 0.95, y1: LOW + j * ROW + 2.95 });
    f.wall('stone', a0 - 0.5, w - a0 + 0.5, LOW - 1.2, HIGH, H, L(W, s, ROW), O);
    (front ? (g: () => void) => g() : (g: () => void) => k.detail(g))(() => { for (const h of H) { const q = (u: number, y: number, d: number) => f.at(u, y, O - d); k.quad('stone', q(h.u0, h.y0, 0), q(h.u0, h.y0, 0.75), q(h.u0, h.y1, 0.75), q(h.u0, h.y1, 0), DIM), k.quad('stone', q(h.u1, h.y0, 0.75), q(h.u1, h.y0, 0), q(h.u1, h.y1, 0), q(h.u1, h.y1, 0.75), DIM); } });
    for (let j = 0; j < 11; j++) { const y = LOW + j * ROW, a = a0 - 0.4, b = w - a0 + 0.4; glass(f, a0, w - a0, y + 0.95, y + 2.95, O - 0.72, { nu: n, nv: 1, col: shade(BLUE, 0.8 + 0.45 * rnd()), line: 0.05, use: 0 }), k.quad('stone', f.at(a, y + 0.95, O), f.at(b, y + 0.95, O), f.at(b, y + 0.95, O - 0.75), f.at(a, y + 0.95, O - 0.75), PL), k.quad('stone', f.at(a, y + 2.95, O - 0.75), f.at(b, y + 2.95, O - 0.75), f.at(b, y + 2.95, O), f.at(a, y + 2.95, O), DIM); }
    // the slots beside it: dark glass, and a small balcony at every floor
    for (const [a, b] of [[e, a0 - 0.5], [w - a0 + 0.5, w - e]]) {
      glass(f, a, b, LOW - 1.2, HIGH, -0.9, { nu: 1, nv: 11, col: DARK, line: 0.05, use: 0 });
      if (front) for (let j = 0; j <= 11; j++) f.box('stone', a - 0.35, b + 0.2, LOW + j * ROW - 0.5, LOW + j * ROW + 0.55, -0.9, O + 0.25, PL);
    }
    for (const u of [a0 - 0.5, w - a0 + 0.5]) k.quad('stone', f.at(u, LOW - 1.2, O), f.at(u, LOW - 1.2, -0.9), f.at(u, HIGH, -0.9), f.at(u, HIGH, O), PL), k.quad('stone', f.at(u, LOW - 1.2, -0.9), f.at(u, LOW - 1.2, O), f.at(u, HIGH, O), f.at(u, HIGH, -0.9), PL);
    // the upper hall of columns: two storeys of brown-grey glass behind them, feet like corbels, the plain band over it
    glass(f, e, w - e, HIGH, 62.4, -0.6, { nu: n + 2, nv: 4, col: rgb(74, 70, 68), line: 0.05, use: 0 }), f.box('stone', e - 0.2, w - e + 0.2, HIGH - 0.1, HIGH + 0.3, -0.6, O + 0.1, PL);
    for (let i = 0; i <= n; i++) { const u = a0 + i * s, q = front ? 0.42 : 0.3, p = f.xz(u, O - 0.25); if (front) lathe(k, 'stone', p[0], HIGH + 0.3, p[1], [[q * 1.3, 0], [q * 1.3, 0.3], [q, 0.5], [q, 8.3], [q * 1.25, 8.6], [q * 1.25, 9]], PL, 7); else f.box('stone', u - q, u + q, HIGH + 0.3, 62.4, -0.5, O, PL); k.detail(() => f.plate('stone', [[u - 0.5, HIGH - 0.1], [u, HIGH - 0.75], [u + 0.5, HIGH - 0.1]], O, O + 0.3, DIM, DIM, 'stone')); }
    f.box('stone', e - 0.5, w - e + 0.5, 62.4, TOP, -0.6, O + 0.5, L(W, 1.45, 0.95)), f.rect('stone', 0, w, TOP - 0.6, TOP, 0.02, ST);
    // the hall at its foot: columns two storeys high, clear glass behind them
    f.box('stone', e, w - e, LOW - 1.9, LOW - 1.2, -0.6, O, PL);
    for (let i = 0; i <= n; i++) { if (main && (i === 5 || i === 6)) continue; const u = a0 + i * s, q = front ? 0.45 : 0.34; f.box('stone', u - q, u + q, lo, LOW - 1.9, -0.4, O - 0.05, L(W, 0, 1.2)); }
    if (main) {
      for (let i = 0; i < n; i += 2) { const a = a0 + i * s, b = Math.min(a + 2 * s, w - a0); fitOut(k, f, a + 0.04, b - 0.04, 0.05, 4.6, -1.6, ['lobby'], 1987 + i); glass(f, a, b, 4.7, LOW - 1.9, -1.55, { nu: 2, nv: 2, col: rgb(52, 76, 78), line: 0.06, use: 2 }), f.box('stone', a, b, 4.6, 4.9, -1.7, -1.4, PL); k.detail(() => f.frame({ u0: a, u1: b, y0: 0.05, y1: 4.6 }, -1.6, 0.08, 0.1, L(rgb(70, 72, 72)), { u: [(a + b) / 2], y: [3] })); }
      for (const u of [e, w - e]) k.quad('stone', f.at(u, lo, -1.7), f.at(u, lo, 0), f.at(u, LOW - 1.9, 0), f.at(u, LOW - 1.9, -1.7), PL), k.quad('stone', f.at(u, lo, 0), f.at(u, lo, -1.7), f.at(u, LOW - 1.9, -1.7), f.at(u, LOW - 1.9, 0), PL);
      glass(f, e, a0, 0.05, LOW - 1.9, -1.55, { nu: 2, nv: 3, col: rgb(52, 70, 74), line: 0.06, use: 2 }), glass(f, w - a0, w - e, 0.05, LOW - 1.9, -1.55, { nu: 2, nv: 3, col: rgb(52, 70, 74), line: 0.06, use: 2 });
      k.quad('conc', f.at(e, 0.03, O + 1.6), f.at(w - e, 0.03, O + 1.6), f.at(w - e, 0.03, -1.6), f.at(e, 0.03, -1.6), L(rgb(140, 138, 130), 0.9, 0.9));
      const m = w / 2; door(k, f, m - 2, m, 0.05, 2.7, -1.5, { leaves: 2 }), door(k, f, m + 0.1, m + 2.1, 0.05, 2.7, -1.5, { leaves: 2 });
      f.box('metal', m - 5.2, m + 5.2, 4.7, 5, -1.4, 4.6, L(rgb(120, 124, 124), 1.3, 1.3), true); for (const u of [m - 4.8, m + 4.8]) { const p = f.xz(u, 4.2); k.tube('metal', p[0], p[1], 0.16, lo, 4.7, L(rgb(150, 154, 154)), 12); }
      k.detail(() => { for (let i = 0; i < 6; i++) for (const d of [0.8, 2.8]) f.box('lamp', m - 4.3 + i * 1.7, m - 4.1 + i * 1.7, 4.66, 4.7, d, d + 0.2, { col: rgb(255, 234, 198) }, true); for (let i = 0; i <= n; i++) f.wash(a0 + i * s - 0.8, a0 + i * s + 0.8, LOW - 2, 2, O, rgb(92, 84, 70)); });
      // a disc of rose bronze and the name, on the band
      const disc = (r: number, u = 8.1, y = 64.2): V2[] => Array.from({ length: 24 }, (_, i) => [u + Math.cos((i / 24) * 6.28319) * r, y + Math.sin((i / 24) * 6.28319) * r]);
      f.plate('metal', disc(1.6), O + 0.5, O + 0.72, L(rgb(168, 112, 88))), k.detail(() => f.plate('metal', disc(0.7, 8.4, 63.9), O + 0.72, O + 0.8, L(rgb(196, 168, 148))));
      f.letters('sogong_bok', 10.7, 64, 1.45, { col: rgb(150, 104, 54), d: O + 0.52, t: 0.2, day: 0.06, night: 1.1, align: 'left' }), f.letters('sogong_boken', 10.7, 62.95, 0.5, { col: rgb(150, 104, 54), d: O + 0.52, t: 0.1, day: 0.06, night: 1, align: 'left' });
    } else glass(f, e, w - e, 3.2, LOW - 1.9, -0.55, { nu: n, nv: 3, col: rgb(52, 70, 74), line: 0.06, use: 0 }), backs(f, e, w - e, 0.02, 3.2, n - 3, 0.9, L(shade(W, 0.9), 1, 0.8));
  }
  k.roof('conc', R, TOP, 1.2, 0.5, PL), roofTop(k, R, TOP, TOP - 1.2, 87, { rail: true });
  // on the roof: the flat screen of slats, the landing square, the houses of its lifts
  k.box('metal', 4801, TOP + 0.9, -572, 12, 0.25, 3.4, 0.633, L(rgb(168, 170, 168), 0.5, 0), true), k.detail(() => { for (const u of [-11, -4, 4, 11]) k.box('metal', 4801 + u * 0.806, TOP - 1.2, -572 - u * 0.592, 0.1, 2.1, 0.1, 0.63, L(rgb(140, 144, 144))); });
  k.box('conc', 4793, TOP - 1.2, -585, 7.4, 2, 7.4, 0.633, L(rgb(150, 152, 150), 2, 0)); k.detail(() => { const y = TOP + 0.83; k.cap('conc', Array.from({ length: 20 }, (_, i) => [4793 + Math.cos(i * 0.314) * 5, -585 + Math.sin(i * 0.314) * 5] as V2), y, L(rgb(176, 178, 174)), false, [Array.from({ length: 20 }, (_, i) => [4793 + Math.cos(i * 0.314) * 4.6, -585 + Math.sin(i * 0.314) * 4.6] as V2)]); for (const [x, z, a, b] of [[-1.3, 0, 0.3, 2.2], [1.3, 0, 0.3, 2.2], [0, 0, 1.3, 0.3]]) k.box('conc', 4793 + x, y - 0.02, -585 + z, a, 0.03, b, 0, L(rgb(176, 178, 174))); });
  roofPlant(k, 4808, -592, TOP - 1.2, 13, 9, 5, 0.633, 23);
  // the low wing to the south-west, columns all round it, a garden on its roof
  const V: V2[] = [[4761.4, -543.5], [4783.6, -560], [4769.4, -579.6], [4747.4, -562]], h = 12.2;
  for (const f of k.faces(V)) { const w = f.len, n = Math.round(w / 2.9), lo = Math.min(T(...f.a), T(...f.b)) - 0.6; f.box('stone', 0, w, h - 1.9, h, -0.5, 0.1, ST), glass(f, 0, w, 0.5, h - 1.9, -0.9, { nu: n, nv: 3, col: rgb(50, 64, 70), line: 0.06, use: 0 }), f.rect('stone', 0, w, lo, 0.5, -0.1, ST), k.quad('stone', f.at(0, 0.5, -0.1), f.at(w, 0.5, -0.1), f.at(w, 0.5, -0.9), f.at(0, 0.5, -0.9), PL); for (let i = 0; i <= n; i++) f.box('stone', Math.max(0, (i * w) / n - 0.4), Math.min(w, (i * w) / n + 0.4), 0.4, h - 1.9, -0.9, 0.06, L(W, 0, 1.2)); }
  k.roof('conc', V, h, 0.7, 0.4, PL, L(rgb(122, 116, 98), 1, 1)); for (let i = 0; i < 7; i++) { const x = 4756 + i * 3.4, z = -556.5 - (i % 3) * 4.6 + i * -0.6; tree(k, x, h - 0.7, z, 4.6 + (i % 3), 70 + i); }
  const g = k.faces(R).find((f) => f.len > 40 && f.n[1] > 0)!; for (const [a, b] of [[2, 11], [33.5, 42.5]]) { const y = T(...g.xz((a + b) / 2, 4)); planter(k, g, a, b, 3.4, 5, y - 0.1, 0.6, L(shade(W, 0.85), 1.2, 0), 2900 + a, { r: 0.55 }); }
  camera(k, g, 4.4, 4.4); for (const [u, i] of [[5, 3], [9, 8], [36, 12], [40, 17]]) { const p = g.xz(u, 8.5); k.pine(p[0], T(...p), p[1], 8 + (i % 3), i); }
}

/** The dark one (2023, 16 storeys; four metres narrower than it is, as the map's lane west of it asks): blades of pale stone two floors long, each pair of floors set half a step from the last, before dark glass. */
export function bankannex(k: Kit) {
  const T = groundFrom(ANNEX_ON), R: V2[] = [[4732, -580], [4747.4, -580], [4747.4, -526], [4732, -526]], FH = 4, Y = 12, H = Y + 13 * FH + 1.6, GL = rgb(44, 51, 58), BL = L(rgb(174, 174, 170)), rnd = rng(2023);
  const tiers = [[0, 2], [2, 4], [4, 6], [6, 8], [8, 10], [10, 13]];
  for (const [i, f] of k.faces(R).entries()) {
    const w = f.len, lo = Math.min(T(...f.a), T(...f.b)) - 0.8, n = Math.round(w / 1.5), east = f.n[0] > 0.5;
    for (let j = 0; j < 13; j++) { const y = Y + j * FH; glass(f, 0, w, y + 0.9, y + FH, -0.3, { nu: n, nv: 1, col: shade(GL, 0.85 + 0.4 * rnd()), line: 0.03, use: 0 }), glass(f, 0, w, y, y + 0.9, -0.3, { nu: n, nv: 1, col: shade(GL, 0.5), line: 0.03, use: -1 }); }
    tiers.forEach(([a, b], t) => {
      const y0 = Y + a * FH, y1 = Y + b * FH;
      f.box('metal', 0, w, y0 - 0.16, y0 + 0.1, -0.3, 0.1, L(rgb(64, 68, 72)));
      for (let q = t % 2; q <= n; q += 2) { const u = Math.max(0.14, Math.min(w - 0.14, (q * w) / n)), c = u - 0.14, d = u + 0.14; f.rect('stone', c, d, y0 + 0.1, y1 - 0.16, 0.6, BL), k.quad('stone', f.at(c, y0, -0.3), f.at(c, y0, 0.6), f.at(c, y1, 0.6), f.at(c, y1, -0.3), BL), k.quad('stone', f.at(d, y0, 0.6), f.at(d, y0, -0.3), f.at(d, y1, -0.3), f.at(d, y1, 0.6), BL); }
    });
    f.box('stone', -0.1, w + 0.1, H - 1.6, H, -0.5, 0.64, BL), f.box('stone', -0.1, w + 0.1, Y - 1.2, Y - 0.16, -0.6, 0.66, L(rgb(58, 60, 62), 1.5, 0)), f.rect('stone', 0, w, lo, 0.06, 0.04, L(rgb(120, 120, 116), 1.2, 0.6));
    // the two lower floors: dark stone, high glass, rooms at the foot of it
    const m = Math.round(w / 5.6), DK = L(rgb(74, 75, 76), 1.2, 1.5);
    for (let q = 0; q < m; q++) {
      const a = (q * w) / m, b = a + w / m;
      f.box('stone', a, a + 0.35, 0, Y - 1.2, -1, 0.1, DK), f.box('stone', b - 0.35, b, 0, Y - 1.2, -1, 0.1, DK), glass(f, a + 0.35, b - 0.35, 5, Y - 1.2, -0.85, { nu: 3, nv: 2, col: rgb(56, 66, 72), line: 0.05, use: 0 }), f.box('metal', a, b, 4.5, 5, -1, 0, L(rgb(58, 60, 62)));
      if (!east) continue;
      q % 2 ? glass(f, a + 0.35, b - 0.35, 0.06, 4.5, -0.9, { nu: 3, nv: 2, col: rgb(64, 74, 78), line: 0.05, use: 2 }) : fitOut(k, f, a + 0.35, b - 0.35, 0.06, 4.5, -0.9, ['lobby', 'office', 'cafe'], 23 + q);
      k.detail(() => { f.frame({ u0: a + 0.35, u1: b - 0.35, y0: 0.06, y1: 4.5 }, -0.9, 0.07, 0.1, L(rgb(60, 62, 64)), { u: [(a + b) / 2], y: [3] }); for (const u of [a + 1.6, b - 1.6]) f.box('lamp', u - 0.1, u + 0.1, 4.45, 4.49, -0.5, -0.3, { col: rgb(255, 232, 194) }, true); });
      if (q === Math.floor(m / 2)) door(k, f, (a + b) / 2 - 1, (a + b) / 2 + 1, 0.06, 2.6, -0.88, { leaves: 2 });
    }
    if (!east) backs(f, 0, w, 0.06, 4.5, m, 0.8, DK);
    if (east) f.letters('sogong_bok2', w * 0.3, H - 7.4, 1.7, { col: rgb(198, 200, 200), d: 0.62, t: 0.2, day: 0.1, night: 1.3 });
    void i;
  }
  k.cap('conc', inset(R, 1), 4.48, L(rgb(96, 96, 92)), true), k.roof('conc', R, H, 1.4, 0.4, BL), roofTop(k, R, H, H - 1.4, 23, { rail: true }), roofPlant(k, 4740, -541, H - 1.4, 9, 15, 4.2, 0, 31), k.box('conc', 4739, H - 1.4, -562, 5, 2.4, 6.5, 0, L(rgb(150, 152, 150), 2, 0));
  const g = k.faces(R).find((f) => f.n[0] > 0.5)!; for (const [u, i] of [[3, 1], [10, 2], [17, 4], [40, 6], [47, 5]]) { const p = g.xz(u, 4); k.pine(p[0], T(...p), p[1], 7.4 + (i % 3), i); }
}
