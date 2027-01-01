// 삼일대로 362: the hotel. Its tower was measured with cross.ts; the belt of glass, the terrace, the ground floor and the back were read
// on street photographs of 2023 and 2025 (docs/districts/euljiro.md).
import { Face, rgb, shade, type Hole, type Kit, type RGB, type V2, type V3 } from '../../kit';
import { fitOut } from '../../trades';
import { camera, drain, inside, meters, roofUnit } from '../ydp/fittings';
import { landOf } from './land';
import { along, curtain, DARK, foyer, G, L, oblong, paintedPanes, put, quiet, ringOf, roofGear, STEEL, turning } from './parts';

/** To whole millimetres (Face.wall drops a strip whose edge rounds past its own). */
const mm = (y: number) => Math.round(y * 1000) / 1000;

/**
 * 삼일대로 362: a hotel. Rows of windows of three widths between piers that shift from storey to storey, a grey sill board under each
 * reaching past it to one side, the corner to the avenue rounded; an open crown; below, a belt of glass behind level fins that
 * juts out past the tower at both sides on slim round columns, a terrace and the hotel's name under it.
 */
export function hotel(k: Kit) {
  const H = landOf('hotel');
  const W = 5512.6, E = 5538.2, S = -1052.2, N = -1079.4, BELT = 22, LOW = 10.4, TOP = 95, CROWN = 88.6, FH = 3.16, glass = rgb(36, 56, 76), pier = L(rgb(108, 107, 105), 0, 1.58), sill = L(rgb(60, 57, 56)), rows = 21;
  const R = 2.2, base = CROWN - rows * FH;
  const s = new Face(k, [W, S], [E, S]), e = new Face(k, [E, S], [E, N]), n = new Face(k, [E, N], [W + R, N]), w = new Face(k, [W, N + R], [W, S]);
  // windows of a row by turns: [from, to] in shares of the wall; the three patterns are what the rows of the avenue's front repeat
  const cuts = [[0.012, 0.118, 0.158, 0.272, 0.298, 0.392, 0.442, 0.556, 0.582, 0.672, 0.712, 0.82, 0.852, 0.95], [0.012, 0.118, 0.142, 0.246, 0.292, 0.41, 0.434, 0.53, 0.576, 0.692, 0.716, 0.806, 0.846, 0.965], [0.03, 0.134, 0.158, 0.272, 0.314, 0.41, 0.434, 0.54, 0.598, 0.692, 0.716, 0.82, 0.862, 0.965]];
  for (const [i, f] of [w, n, e, s].entries()) {
    const wide = i === 0 || i === 2, u0 = i === 3 ? 9.5 : 0;
    f.rect('metal', 0, f.len, BELT - 2, base, 0, pier);
    for (let j = 0; j < rows; j++) {
      const y = mm(base + j * FH), c = cuts[(j * 2 + (j >> 2) + i) % 3], h: Hole[] = [];
      for (let q = 0; q < c.length; q += 2) {
        const a = c[q] * f.len, b = c[q + 1] * f.len;
        if (a < u0 || (!wide && i === 1 && q % 6 === 4)) continue;
        h.push({ u0: a, u1: b, y0: y + 0.52, y1: y + FH - 0.2 });
        const side = (q / 2 + j) % 2 ? -0.42 : 0.42;
        const s0 = a + Math.min(0, side), s1 = b + Math.max(0, side);
        f.rect('metal', s0, s1, y + 0.1, y + 0.5, 0.09, sill);
        // (its edges, where anybody is near enough to see them from below)
        if (y < 62) k.detail(() => { k.quad('metal', f.at(s0, y + 0.1, 0), f.at(s1, y + 0.1, 0), f.at(s1, y + 0.1, 0.09), f.at(s0, y + 0.1, 0.09), sill), k.quad('metal', f.at(s0, y + 0.1, 0), f.at(s0, y + 0.1, 0.09), f.at(s0, y + 0.5, 0.09), f.at(s0, y + 0.5, 0), sill), k.quad('metal', f.at(s1, y + 0.1, 0.09), f.at(s1, y + 0.1, 0), f.at(s1, y + 0.5, 0), f.at(s1, y + 0.5, 0.09), sill); });
      }
      f.wall('metal', 0, f.len, y, mm(base + (j + 1) * FH), h, pier);
      for (const q of h) {
        q.y0 > 50 ? paintedPanes(f, q, -0.16, q.u1 - q.u0 > 2.6 ? 2 : 1, 1, glass, 0.022, 1) : f.glass(q.u0, q.u1, q.y0, q.y1, -0.16, { nu: q.u1 - q.u0 > 2.6 ? 2 : 1, nv: 1, col: glass, line: 0.022, use: 1, dark: false });
        k.detail(() => {
          f.reveal('metal', q, 0.16, pier);
          f.rect('metal', q.u0 + 0.5, q.u0 + 0.55, q.y0, q.y1, -0.11, L(DARK));
        });
      }
    }
  }
  // tall blank panels up the south side, folded a little out
  for (let j = 0; j < 7; j++) s.box('metal', 1.2 + (j % 3) * 2.6, 3.4 + (j % 3) * 2.6, base + 4 + j * 8.6, base + 11.4 + j * 8.6, 0, 0.16, L(rgb(122, 121, 118), 0, 1.9));
  // the rounded corner: glass bent round it in every row
  const q = Array.from({ length: 7 }, (_, i) => [W + R - Math.sin((i / 6) * Math.PI * 0.5) * R, N + R - Math.cos((i / 6) * Math.PI * 0.5) * R] as V2);
  for (const f of along(k, q))
    for (let j = -1; j <= rows; j++) {
      const y = base + j * FH;
      if (j < 0) f.rect('metal', 0, f.len, BELT - 2, base, 0, pier);
      else if (j < rows) {
        f.rect('metal', 0, f.len, y, y + 0.1, 0, pier), f.rect('metal', 0, f.len, y + 0.1, y + 0.52, 0.05, sill), f.rect('metal', 0, f.len, y + FH - 0.2, y + FH, 0, pier);
        f.glass(0, f.len, y + 0.52, y + FH - 0.2, -0.04, { nu: 1, nv: 1, col: glass, line: 0.02, use: 1 });
      } else f.rect('metal', 0, f.len, CROWN, CROWN + 1.6, 0, pier), f.rect('metal', 0, f.len, TOP - 0.9, TOP, 0, pier);
    }
  // the crown: posts and a beam, the sky through them
  for (const f of [w, n, e, s]) {
    f.box('metal', 0, f.len, CROWN, CROWN + 1.6, -0.5, 0, pier, true);
    f.box('metal', 0, f.len, TOP - 0.9, TOP, -0.6, 0, pier, true);
    const m = Math.round(f.len / 2.5);
    for (let i = 0; i <= m; i++) f.box('metal', (f.len * i) / m - 0.38 * (i ? 1 : 0), (f.len * i) / m + 0.38 * (i < m ? 1 : 0), CROWN + 1.6, TOP - 0.9, -0.55, 0, pier, true);
  }
  k.cap('conc', ringOf(W, E, S, N), CROWN + 1, L(rgb(120, 120, 116)));
  k.box('metal', 5526, CROWN + 1, -1066, 7, 3.4, 8, 0, L(rgb(158, 160, 160), 1.3, 0));
  put(w, 'hotel', w.len * 0.55, TOP - 3.4, 1.7, { d: -0.3, t: 0.2, col: rgb(92, 84, 82), night: 1, day: 0.02 });
  roofGear(k, s, CROWN + 1, { units: [3, -4, 6], tank: [20, -4.4], vents: [[13, -3], [14.6, -3.4], [22.6, -6]], duct: [4, 12, -5.6] });
  for (const [x, z] of [[5516.4, -1075], [5535, -1075], [5535, -1069.6]]) { k.box('metal', x, CROWN + 1.3, z, 1.7, 2.3, 1.7, 0, L(rgb(146, 150, 148), 0, 0.3)); k.detail(() => { k.tube('metal', x, z, 1.2, CROWN + 3.6, CROWN + 4, L(rgb(120, 126, 126)), 14), k.tube('metal', x, z, 1.06, CROWN + 3.8, CROWN + 4.02, L(DARK), 14), k.box('metal', x, CROWN + 1, z, 1.5, 0.3, 1.5, 0, L(rgb(70, 74, 76)), true); }); }
  k.detail(() => { for (const [f, u] of [[w, 1], [w, 25.4], [e, 1], [e, 25.6]] as const) f.box('face', u - 0.1, u + 0.1, TOP, TOP + 0.24, -0.4, -0.2, G(rgb(190, 44, 38), 0.2, 1.4)); for (const f of [w, s]) for (let u = 1.3; u < f.len; u += 2.5) f.box('lamp', u, u + 0.3, CROWN + 1.6, CROWN + 1.66, -0.4, -0.1, L(rgb(255, 232, 190))); });

  // ---- the belt of glass, wider than the tower, behind level fins that crowd at its head and foot; its south end an open frame
  const bw = W - 3.2, be = E - 2, bs = S + 6.6, bn = N - 3.4, b = oblong(k, bw, be, bs, bn), blue = rgb(30, 52, 64), conc = L(rgb(112, 110, 105)), fin = L(rgb(104, 116, 122));
  for (const [i, f] of b.entries()) {
    const a = i === 1 ? 5.4 : 0, o = i === 3 ? f.len - 5.4 : i === 0 ? 0 : f.len;
    if (o > a) f.glass(a, o, LOW, BELT, 0, { nu: Math.round((o - a) / 1.45), nv: 3, col: blue, line: 0.035, use: 0 });
    for (const y of [0.3, 0.72, 1.14, 1.56, 1.98, 2.4, 8.4, 8.85, 9.3, 9.75, 10.2, 10.65, 11.1]) { const p = (d: number, q: number, u: number) => f.at(u, LOW + y + q, d); k.quad('metal', p(0.4, -0.05, 0), p(0.4, -0.05, f.len), p(0.34, 0.06, f.len), p(0.34, 0.06, 0), fin), k.quad('metal', p(0.34, 0.06, 0), p(0.34, 0.06, f.len), p(0.06, 0.06, f.len), p(0.06, 0.06, 0), fin), k.quad('metal', p(0.06, -0.03, 0), p(0.06, -0.03, f.len), p(0.4, -0.05, f.len), p(0.4, -0.05, 0), L(rgb(66, 74, 78))); }
    const n = Math.round(f.len / 2.9);
    k.detail(() => { for (let j = 0; j <= n; j++) f.box('metal', (f.len * j) / n - 0.04, (f.len * j) / n + 0.04, LOW, BELT, 0, 0.3, L(rgb(78, 88, 94))); });
    f.box('metal', 0, f.len, LOW - 0.35, LOW + 0.1, -0.4, 0.2, L(rgb(128, 130, 128))), f.box('metal', 0, f.len, BELT - 0.12, BELT + 0.1, -0.25, 0.1, fin);
  }
  const bi = new Face(k, [bw, bs - 5.4], [be, bs - 5.4]), soffit = L(rgb(138, 136, 130), 2.2, 1.1);
  bi.glass(0, bi.len, LOW, BELT, 0, { nu: 18, nv: 3, col: blue, line: 0.035, use: 0 });
  k.cap('metal', ringOf(bw, be, bs - 5.4, bn), BELT, L(rgb(120, 124, 124), 2, 2)), k.cap('metal', ringOf(bw, be, bs, bn), LOW - 0.33, soffit, true);
  // (the steps of coloured light one sees through it: a stair of the lounge, lamps in its ceiling; beams of the open frame)
  k.detail(() => {
    const q = b[3];
    for (const [u0, y0, u1, y1] of [[23, 14.4, 26.6, 15.9], [24, 13.2, 27.4, 14.6], [22.4, 12.9, 25.8, 13.5]]) k.bar('face', q.at(u0, y0, 0.02), q.at(u1, y1, 0.02), 0.16, 0.03, G(rgb(190, 152, 92), 0.4, 1.2), [q.n[0], 0, q.n[1]]);
    for (let u = 1; u < 31; u += 1.9) for (const y of [13.9, 17.8]) q.box('face', u, u + 0.5, y, y + 0.05, 0.012, 0.016, G(rgb(232, 220, 190), 0.12, 0.9));
    for (const z of [bs - 2.7]) for (const y of [LOW + 3, BELT - 3]) k.bar('metal', [bw, y, z], [be, y, z], 0.2, 0.3, fin);
    for (let x = bw + 1.6; x < be; x += 3) for (let z = bn + 1.4; z < bs; z += 3) if (x < W + 0.4 || z > S + 0.4) k.box('lamp', x, LOW - 0.37, z, 0.11, 0.03, 0.11, 0, L(rgb(255, 236, 200)), true);
  });
  for (const f of b) k.detail(() => { f.box('metal', 0, f.len, BELT + 1, BELT + 1.06, -0.3, -0.24, L(STEEL)); for (let u = 0.1; u < f.len; u += 2.4) f.box('metal', u - 0.02, u + 0.02, BELT, BELT + 1, -0.29, -0.25, L(STEEL)); });

  // ---- under it on the avenue. The northern half: a skin of sea-green glass over the cafe, in it the restaurant's wide window under its name
  const T0 = 4.3, MID = 17, teal = rgb(48, 66, 69), F2 = 5.4, sk = b[3].part(0, MID, -0.25), nk = b[2].part(0, b[2].len, -0.25), WN: V2 = [9.4, 16.2], brass = L(rgb(112, 92, 62));
  const skin = (f: Face, holes: V2[]) => { let u = 0; for (const [a, c] of [...holes, [f.len, f.len]]) { if (a - u > 0.3) f.glass(u, a, F2, LOW - 0.33, 0, { nu: Math.max(1, Math.round((a - u) / 1.5)), nv: 3, col: teal, line: 0.03, use: 0 }); u = c; } f.box('metal', 0, f.len, F2 - 0.3, F2, -0.3, 0.06, L(rgb(92, 98, 98))); };
  skin(sk, [WN]), skin(nk, []);
  k.detail(() => { for (const [f, u, y] of [[nk, 14.3, 7.2], [nk, 20.4, 8.3], [sk, 3.1, 7.1]] as const) k.quad('metal', f.at(u, y, 0.02), f.at(u, y + 0.02, 0.5), f.at(u + 1.2, y + 0.02, 0.5), f.at(u + 1.2, y, 0.02), L(rgb(84, 92, 96))), k.quad('metal', f.at(u, y, 0.5), f.at(u + 1.2, y, 0.5), f.at(u + 1.2, y + 0.9, 0.03), f.at(u, y + 0.9, 0.03), L(rgb(62, 78, 84))); });
  { const f = sk; quiet(k, f.part(0, f.len), WN[0], WN[1], LOW - 1.5, ['eat'], 501, F2 + 0.1); f.box('metal', WN[0], WN[1], LOW - 1.5, LOW - 0.33, -0.06, 0.02, L(rgb(74, 62, 50))); k.detail(() => { for (const u of [WN[0], WN[0] + 2.27, WN[0] + 4.54, WN[1]]) f.box('metal', u - 0.05, u + 0.05, F2, LOW - 1.5, -0.05, 0.06, brass); }); }
  k.cap('metal', [[bw + 0.25, bn + 0.25], [W + 1, bn + 0.25], [W + 1, bn + MID], [bw + 0.25, bn + MID]], F2 - 0.28, soffit, true), k.cap('metal', [[W + 1, bn + 0.25], [be, bn + 0.25], [be, N + 0.4], [W + 1, N + 0.4]], F2 - 0.28, soffit, true);
  new Face(k, [bw + 0.25, bn + MID], [W + 0.1, bn + MID]).glass(0, 2.95, F2 - 0.3, LOW - 0.33, 0, { nu: 2, nv: 3, col: teal, line: 0.03, use: 0 });
  // ---- the southern half: a terrace whose pale board bends round the corner with the hotel's name, glass on its edge, the restaurant behind
  const g2 = new Face(k, [W + 0.1, bn + MID], [W + 0.1, S - 0.4]), s2 = new Face(k, [W + 0.1, S - 0.4], [E, S - 0.4]), DK = T0 + 0.95;
  quiet(k, g2, 0, g2.len, LOW - 0.35, ['eat'], 511, DK), quiet(k, s2, 7, s2.len, LOW - 0.35, ['eat', 'desk', 'eat'], 521, DK), s2.pane(0, 7, DK, LOW - 0.35, 0, 0.1, 1.1);
  k.detail(() => { for (const f of [g2, s2]) { const n = Math.round(f.len / 1.9); for (let i = 0; i <= n; i++) f.box('metal', (f.len * i) / n - 0.035, (f.len * i) / n + 0.035, DK, LOW - 0.35, -0.03, 0.08, L(rgb(66, 62, 56))); for (const y of [DK + 2.4, DK + 0.05]) f.box('metal', 0, f.len, y - 0.04, y + 0.04, -0.03, 0.08, L(rgb(66, 62, 56))); } });
  const RC = 3, cx = bw + 1 + RC, cz = S + 3.2 - RC, way: V2[] = [[bw + 1, bn + MID], ...Array.from({ length: 8 }, (_, i) => [cx - Math.cos((i / 7) * Math.PI * 0.5) * RC, cz + Math.sin((i / 7) * Math.PI * 0.5) * RC] as V2), [E - 1.2, S + 3.2], [E - 1.2, S - 0.4]], board = L(rgb(150, 149, 144), 0, 0);
  for (const f of along(k, way)) { f.rect('metal', 0, f.len, T0 - 0.25, DK, 0, f.len > 3 ? L(rgb(150, 149, 144), 2.1, 0) : board), f.rect('metal', 0, f.len, T0 - 0.25, DK, -0.25, board), k.cap('metal', [f.xz(0), f.xz(f.len), f.xz(f.len, -0.25), f.xz(0, -0.25)], DK, board); f.glass(0, f.len, DK, DK + 1.05, -0.1, { nu: Math.max(1, Math.round(f.len / 1.5)), nv: 1, col: rgb(120, 136, 138), line: 0.011, use: -1 }); k.detail(() => { f.box('metal', 0, f.len, DK + 1.05, DK + 1.1, -0.13, -0.07, L(STEEL)); for (let u = 0.1; u < f.len; u += 1.5) f.box('metal', u - 0.02, u + 0.02, DK, DK + 1.05, -0.12, -0.08, L(rgb(84, 88, 90))); }); }
  const dk: V2[] = [...way, [W + 0.1, S - 0.4], [W + 0.1, bn + MID]];
  k.cap('metal', dk, T0 - 0.24, soffit, true), k.cap('stone', dk, DK - 0.06, L(rgb(112, 104, 94), 0.3, 1.8));
  const bd = new Face(k, [bw + 1, bn + MID], [bw + 1, cz]), bd2 = new Face(k, [cx, S + 3.2], [E - 1.2, S + 3.2]);
  put(bd, 'hotel', bd.len - 0.4, T0 + 0.12, 0.66, { align: 'right', d: 0.02, t: 0.06, col: rgb(86, 72, 64), day: 0.02, night: 0.8 }), k.detail(() => put(bd2, 'hotel', 4, T0 + 0.12, 0.66, { d: 0.02, t: 0.06, col: rgb(86, 72, 64), day: 0.02, night: 0.8 }));
  k.detail(() => {
    for (let i = 0; i < 6; i++) { const p: V2 = [bw + 2.3, bn + MID + 1.6 + i * 2.1]; k.tube('metal', p[0], p[1], 0.36, DK + 0.66, DK + 0.7, L(rgb(120, 104, 84)), 10), k.tube('metal', p[0], p[1], 0.03, DK, DK + 0.66, L(DARK), 6); for (const q of [-0.6, 0.6]) k.box('metal', p[0], DK + 0.4, p[1] + q, 0.2, 0.05, 0.2, 0, L(rgb(60, 62, 62)), true), k.box('metal', p[0], DK + 0.45, p[1] + q * 1.32, 0.2, 0.4, 0.02, 0, L(rgb(60, 62, 62)), true), k.box('metal', p[0], DK, p[1] + q, 0.16, 0.4, 0.16, 0, L(rgb(44, 45, 46))); }
    for (let i = 0; i < 8; i++) k.shrub(cx + 1.2 + i * 2.5, DK - 0.02, S + 2.6, 0.5, 2600 + i);
    for (const f of along(k, way)) for (let u = 0.6; u < f.len; u += 2.4) { const p = f.xz(u, -1.1); k.box('lamp', p[0], T0 - 0.28, p[1], 0.1, 0.03, 0.1, 0, L(rgb(255, 232, 192)), true); }
  });
  // ---- the ground floor: the cafe under the green glass, the hotel's hall from there round the corner
  const g1 = new Face(k, [W + 0.9, N + 0.4], [W + 0.9, S - 0.6]), s1 = new Face(k, [W + 0.9, S - 0.6], [E - 0.2, S - 0.6]), CF = 12.6, wood = rgb(104, 72, 46), bronze = { bay: 1.72, col: rgb(74, 62, 50), dark: 0.04, mirror: 0.9 };
  fitOut(k, g1, 0, CF - 0.1, 0.06, 4.9, 0, ['cafe', 'bakery'], 0), curtain(k, g1, 0, CF - 0.1, 4.9, 0, { ...bronze, bars: [3.3], gates: [8.4] });
  k.detail(() => { for (let u = 0.1; u < CF; u += 0.34) g1.box('metal', u, u + 0.12, 3.34, 4.86, 0.06, 0.22, L(rgb(84, 60, 42))); g1.box('metal', 3.2, 9.6, 3.7, 4.36, 0.22, 0.3, L(rgb(42, 32, 26))), put(g1, 'angel', 6.4, 3.82, 0.42, { d: 0.3, t: 0.05 }); });
  g1.box('metal', 0.2, 2.9, 3.72, 4.3, 0.22, 0.42, L(rgb(50, 54, 56))), g1.rect('face', 0.26, 2.84, 3.78, 4.24, 0.425, G(rgb(66, 140, 134), 0.25, 1)); // (a lit board: what is on it cannot be read in the photographs)
  const HH = T0 - 0.35;
  foyer(k, g1, CF, g1.len - 0.05, HH, 0, 9, { floor: rgb(128, 112, 94), wall: rgb(132, 104, 76), ceil: rgb(160, 146, 124), panel: wood, ribs: true, slats: rgb(92, 66, 44), desk: rgb(70, 52, 38), seat: rgb(108, 82, 62), name: 'hotel', crowd: 0.8 }, 531);
  { const q = inside(k, g1, 0.06, 0, 541); k.detail(() => { // luggage by the door, a cart of brass, lamps hung in a cloud
      for (const [u, v, h, c] of [[CF + 2.4, 1.3, 0.66, rgb(60, 72, 92)], [CF + 2.9, 1.4, 0.5, rgb(120, 52, 44)], [CF + 9.4, 1.5, 0.7, rgb(40, 42, 46)]] as [number, number, number, RGB][]) q.box(u - 0.2, u + 0.2, 0.06, h, v - 0.13, v + 0.13, c), q.box(u - 0.1, u + 0.1, h, h + 0.3, v - 0.02, v, rgb(150, 152, 154));
      for (const s of [-0.5, 0.5]) q.rod([CF + 11.4 + s, 0.3, 1.9], [CF + 11.4 + s, 1.9, 1.9], 0.02, rgb(176, 142, 78)); q.rod([CF + 10.9, 1.9, 1.9], [CF + 11.9, 1.9, 1.9], 0.02, rgb(176, 142, 78)), q.box(CF + 10.85, CF + 11.95, 0.22, 0.3, 1.6, 2.2, rgb(150, 120, 66)), q.box(CF + 11, CF + 11.6, 0.3, 0.75, 1.7, 2.1, rgb(70, 78, 88));
      for (let i = 0; i < 14; i++) { const u = CF + 4.6 + (i % 5) * 0.7, v = 3.4 + Math.floor(i / 5) * 0.8; q.rod([u, HH, v], [u, HH - 0.5 - ((i * 5) % 4) * 0.16, v], 0.008, rgb(40, 36, 32), 4), q.dial(u, HH - 0.62 - ((i * 5) % 4) * 0.16, v, 0.11, rgb(255, 222, 160), 3, 0.05); }
    }); }
  curtain(k, g1, CF, g1.len, HH, 0, { ...bronze, bars: [], gates: [CF + 10.2] }), turning(k, g1, CF + 5.4, 0.3, L(rgb(132, 108, 68)), L(rgb(64, 52, 42), 0.6, 0));
  g1.box('metal', CF - 0.1, CF, 0, 4.9, -0.1, 0.1, brass), g1.box('metal', 0, CF, 4.9, F2 - 0.28, -0.1, 0.06, L(rgb(66, 54, 44)));
  const SE = s1.len - 3.6;
  quiet(k, s1, 9.1, SE, HH, ['desk', 'eat'], 551), s1.pane(0, 9.1, 0.06, HH, 0, 0.1, 1.1), curtain(k, s1, 0, SE, HH, 0, { ...bronze, dark: 0.02, mirror: 0.3, gates: [4.4, 17] }), s1.rect('stone', SE, s1.len, 0, HH, 0.02, L(rgb(96, 92, 86), 1.2, 0.6));
  g1.part(CF, g1.len).box('metal', 0, g1.len - CF, HH, T0 - 0.24, -0.1, 0.1, L(rgb(66, 54, 44))), s1.box('metal', 0, s1.len, HH, T0 - 0.24, -0.1, 0.1, L(rgb(66, 54, 44)));
  k.cap('stone', ringOf(W, E, S, N), 0.05, L(rgb(114, 110, 104), 0.6, 0.6));
  for (const f of [g1, s1]) f.rect('stone', 0, f.len, -0.9, 0.08, 0.03, L(rgb(96, 92, 86), 1.2, 0));
  // round columns of bare concrete up to the belt, beams from the southern ones back to the wall at two heights
  for (const [i, p] of COLUMNS.entries()) { const y = H(...p); k.tube('conc', p[0], p[1], 0.54, y - 0.3, p[1] < bn + MID ? F2 - 0.3 : LOW - 0.3, conc, 18); if (p[1] > -1048) for (const q of [DK + 1.9, LOW - 1.1]) k.box('conc', p[0], q, (p[1] + S - 0.4) / 2, 0.28, 0.62, (p[1] - S + 0.4) / 2, 0, conc, true); k.detail(() => k.tube('metal', p[0], p[1], 0.57, y, y + 0.12, L(rgb(84, 82, 78)), 18)); const a = new Face(k, [p[0] - 0.56, p[1] - 0.4], [p[0] - 0.56, p[1] + 0.4]); if (i < 3 || i > 3) a.wash(0, 0.8, y + 0.15, 5, 0.03, rgb(66, 54, 38)); }

  // ---- the back: panels of grey sheet down to the lane, the way into the car park under a board with its rail, louvres, a goods door, units
  const grey = L(rgb(112, 115, 116), 1.5, 0.95), ew = new Face(k, [E, S - 0.4], [E, N]), nw = new Face(k, [E, N], [W + 0.9, N]), gate: V2 = [2.2, 9.2];
  ew.wall('metal', 0, ew.len, -1, BELT - 1.9, [{ u0: gate[0], u1: gate[1], y0: -1, y1: 3.3 }, { u0: 16, u1: 19.2, y0: -1, y1: 2.9 }, { u0: 4, u1: 11.5, y0: 11.6, y1: 13.4 }, { u0: 4, u1: 11.5, y0: 15.6, y1: 17.4 }], grey);
  for (const y of [11.6, 15.6]) ew.glass(4, 11.5, y, y + 1.8, -0.2, { nu: 5, nv: 1, col: glass, line: 0.03 }), ew.reveal('metal', { u0: 4, u1: 11.5, y0: y, y1: y + 1.8 }, 0.2, grey);
  ew.rect('conc', gate[0], gate[1], -1, 3.3, -3, L(rgb(20, 20, 21))), ew.rect('metal', 16, 19.2, -1, 2.9, -0.2, L(rgb(118, 120, 116), 0, 0.1));
  for (const [u, s] of [[gate[0], 1], [gate[1], -1]]) { const a = ew.xz(u, 0), c = ew.xz(u, -3); (s > 0 ? new Face(k, a, c) : new Face(k, c, a)).rect('conc', 0, 3, -1, 3.3, 0, L(rgb(66, 66, 66), 1.2, 1.2)); }
  nw.rect('metal', 0, nw.len, -1, F2 - 0.28, 0, grey);
  { const t = ew.part(0.4, 14, 2.9), gy = H(...ew.xz(6, 2)), pl = L(rgb(150, 151, 148), 2, 0), lt = rgb(206, 208, 206);
    t.box('metal', 0, t.len, 4.1, 5.7, -2.9, 0, pl), t.glass(0, t.len, 5.7, 6.75, -0.12, { nu: 7, nv: 1, col: rgb(120, 136, 138), line: 0.011, use: -1 });
    t.box('metal', 0.2, 9.6, 3.3, 4.1, -0.5, -0.06, L(rgb(36, 36, 38)));
    k.tube('conc', ...ew.xz(gate[1] + 0.9, 2.1), 0.5, gy - 0.4, 4.1, conc, 16), ew.box('stone', 0.5, 1.7, -1, 4.1, 0, 2.9, L(rgb(70, 68, 66), 1.2, 0.5), true);
    k.detail(() => {
      for (let u = 0; u < t.len; u += 1.94) t.box('metal', u - 0.03, u + 0.03, 5.5, 6.8, -0.14, -0.06, L(rgb(70, 74, 76))); t.box('metal', 0, t.len, 6.75, 6.8, -0.15, -0.07, L(STEEL));
      put(t, 'carpark', 3.4, 3.5, 0.38, { d: -0.05, t: 0.02, col: lt, day: 0.3 }), t.plate('face', Array.from({ length: 16 }, (_, i) => [6.1 + Math.cos(i * 0.3927) * 0.27, 3.69 + Math.sin(i * 0.3927) * 0.27] as V2), -0.05, -0.03, G(rgb(112, 44, 38), 0.2, 0.8)), put(t, 'limit', 6.1, 3.6, 0.17, { d: -0.018, t: 0, col: lt, day: 0.4 });
      for (let i = 0; i < 3; i++) t.box('lamp', 1.5 + i * 3.4, 2.1 + i * 3.4, 4.06, 4.09, -1.8, -1.6, L(rgb(250, 240, 220)));
      ew.box('metal', 10.6, 15.2, 0.5, 3.1, 0, 0.08, L(rgb(70, 74, 76), 0, 0.14)), ew.box('metal', 20.2, 21.3, 0, 2.1, 0, 0.05, L(rgb(86, 92, 94))), ew.box('metal', 21.1, 21.16, 1, 1.12, 0.05, 0.1, L(STEEL)), ew.box('metal', 15.9, 19.3, 2.9, 3.1, 0, 0.7, L(rgb(70, 74, 76)));
      for (const [a, c] of [[14, 19], [20, 25]]) ew.box('metal', a, c, 7.4, 9.2, 0, 0.07, L(rgb(72, 76, 78), 0, 0.14));
      for (let i = 0; i < 9; i++) ew.box('conc', gate[0] + 0.1 + i * 0.76, gate[0] + 0.1 + (i + 1) * 0.76, gy + 2.95, gy + 3.15, 0.3, 0.36, L(i % 2 ? rgb(146, 118, 48) : rgb(34, 34, 34)));
      // the board of charges, a display of free places, a cone; shrubs by it
      const P = (u: number, d: number) => { const p = ew.xz(u, d); return { p, y: H(...p), f: new Face(k, [p[0], p[1] + 0.45], [p[0], p[1] - 0.45]) }; }, a = P(1, 4.4), c = P(10.9, 3.8);
      for (const q of [a.f, new Face(k, a.f.b, a.f.a)]) q.box('metal', 0, 0.9, a.y, a.y + 2.3, -0.08, 0.1, L(rgb(44, 42, 40))), q.box('metal', 0, 0.07, a.y, a.y + 2.3, -0.08, 0.11, L(rgb(156, 86, 42))), put(q, 'carpark', 0.48, a.y + 1.85, 0.13, { d: 0.1, t: 0, col: lt, day: 0.3 }), q.rect('face', 0.2, 0.76, a.y + 0.9, a.y + 1.5, 0.105, G(rgb(110, 108, 102), 0.1, 0.5));
      c.f.box('metal', 0.1, 0.75, c.y, c.y + 1.3, -0.15, 0.15, L(rgb(170, 174, 172)), true); for (let i = 0; i < 3; i++) c.f.rect('metal', 0.18, 0.67, c.y + 0.5 + i * 0.24, c.y + 0.68 + i * 0.24, 0.155, L(DARK)), c.f.rect('face', 0.4, 0.62, c.y + 0.54 + i * 0.24, c.y + 0.64 + i * 0.24, 0.16, G(rgb(190, 66, 48), 0.5, 1.2));
      for (let i = 0; i < 5; i++) { const p = ew.xz(11.8 + i * 0.95, 1.7); k.shrub(p[0], H(...p) - 0.05, p[1], 0.55, 2700 + i); }
      for (let i = 0; i < 4; i++) roofUnit(ew, 22 + i * 1.2, H(...ew.xz(23, 0.5)), 0.1);
    });
    meters(nw, 2, 1.1, 4), camera(ew, 9.8, 3.7), camera(nw, 12, 4.4), camera(b[3], MID + 3, LOW - 0.6, -0.5), drain(ew, 26.6, -0.3, 19, 0, rgb(128, 130, 128)), drain(nw, 0.6, -0.4, 5, 0, rgb(128, 130, 128));
    k.detail(() => { nw.box('metal', 6.4, 7.5, -0.3, 2, 0, 0.05, L(rgb(86, 92, 94))), nw.box('metal', 9, 13, 2.6, 4.2, 0, 0.07, L(rgb(72, 76, 78), 0, 0.14)); for (let i = 0; i < 3; i++) roofUnit(nw, 15 + i * 1.2, H(...nw.xz(16, 0.5)), 0.1); }); }
  for (const [f, id, u, y, h, c] of [[b[3], 'saffron', 11, LOW + 0.5, 0.95, rgb(160, 54, 40)]] as [Face, string, number, number, number, RGB][]) k.detail(() => put(f, id, u, y, h, { d: 0.42, t: 0.1, col: c }));

  // ---- outside, on the land: low hedges along the avenue, posts, a stack of turned slabs (made up for here), a cabinet, a lamp, a tub of red flowers
  for (const [x0, x1, z0, z1] of VERGES) {
    const n = Math.round((z1 - z0) / 2);
    for (let i = 0; i < n; i++) { const a = z0 + ((z1 - z0) * i) / n, c = z0 + ((z1 - z0) * (i + 1)) / n, y = H((x0 + x1) / 2, (a + c) / 2); k.box('stone', (x0 + x1) / 2, y - 0.4, (a + c) / 2, (x1 - x0) / 2, 0.58, (c - a) / 2, 0, L(rgb(112, 110, 105), 2, 0)), k.detail(() => { k.cap('conc', [[x0 + 0.14, a], [x1 - 0.14, a], [x1 - 0.14, c], [x0 + 0.14, c]], y + 0.19, L(rgb(44, 54, 26))); for (const e of [0.5, 1.4]) k.shrub(x0 + e + 0.05, y + 0.12, (a + c) / 2 + (e - 1) * 0.6, 0.6, 2800 + Math.round(a * 3 + e)); }); }
  }
  { const [x, z] = STACK, y = H(x, z); k.box('stone', x, y - 0.3, z, 0.75, 0.75, 0.75, 0.3, L(rgb(44, 44, 45), 0, 0)); for (let i = 0; i < 11; i++) { const r = 0.62 - 0.16 * Math.sin(i * 0.62); k.box('metal', x + Math.sin(i * 0.5) * 0.1, y + 0.46 + i * 0.27, z + Math.cos(i * 0.5) * 0.1, r, 0.24, r * 0.72, i * 0.24, L(shade(rgb(92, 98, 96), 0.8 + (i % 3) * 0.14)), true); } }
  k.detail(() => {
    for (let i = 0; i < 6; i++) { const x = 5506.4, z = -1078 + i * 1.7, y = H(x, z); k.tube('metal', x, z, 0.06, y - 0.1, y + 0.85, L(rgb(120, 122, 122)), 8), k.tube('metal', x, z, 0.065, y + 0.64, y + 0.72, L(DARK), 8); }
    const [x, z] = CABINET, y = H(x, z); k.box('conc', x, y - 0.3, z, 1, 0.5, 0.5, 0, L(rgb(110, 108, 102))), k.box('metal', x, y + 0.2, z, 0.9, 1.15, 0.42, 0, L(rgb(104, 108, 104), 0.9, 0)); { const f = new Face(k, [x - 0.9, z + 0.43], [x + 0.9, z + 0.43]); f.box('metal', 0.1, 0.8, y + 0.9, y + 1.2, 0, 0.02, L(rgb(70, 74, 74), 0, 0.07)), f.box('metal', 1, 1.1, y + 0.7, y + 0.9, 0, 0.05, L(DARK)), f.rect('metal', 1.25, 1.6, y + 0.85, y + 1.15, 0.01, L(rgb(150, 128, 54))); }
    { const q = x - 2, v = H(q, z); k.tube('metal', q, z, 0.16, v - 0.2, v + 0.5, L(rgb(44, 46, 52)), 10), k.tube('metal', q, z, 0.075, v + 0.4, v + 3.7, L(rgb(44, 46, 52)), 10); const ring = (r: number, h: number): V3[] => Array.from({ length: 8 }, (_, i) => [q + Math.cos(i * 0.7854) * r, v + h, z + Math.sin(i * 0.7854) * r]), a = ring(0.13, 3.7), c = ring(0.34, 4.25); for (let i = 0; i < 8; i++) { const n = (i + 1) % 8; k.quad('face', a[n], a[i], c[i], c[n], G(rgb(206, 200, 184), 0.1, 1.1)), k.bar('metal', a[i], c[i], 0.025, 0.025, L(rgb(44, 46, 52))); } k.tube('metal', q, z, 0.4, v + 4.25, v + 4.33, L(rgb(44, 46, 52)), 12); }
    { const q = x - 3.6, v = H(q, z); k.tube('conc', q, z, 0.42, v - 0.1, v + 0.42, L(rgb(120, 118, 112)), 12), k.shrub(q, v + 0.34, z, 0.5, 2901); for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 0.1 + 0.35 * ((i * 7) % 10) / 10; k.box('conc', q + Math.cos(a) * r, v + 0.62 + 0.26 * (1 - r), z + Math.sin(a) * r, 0.045, 0.05, 0.045, a, L(rgb(132, 38, 36)), true); } }
  });
}
/** The hotel's columns under its belt, before the map's outline. */
export const COLUMNS: V2[] = [[5510.6, -1046.6], [5510.6, -1055], [5522, -1046.6], [5533.6, -1046.6], [5510.6, -1064], [5510.6, -1073]];
/** Its strips of hedge along the avenue (west, east, north, south edge); the stack of slabs; the cabinet of the power company. */
export const VERGES = [[5499.2, 5501.2, -1082, -1072], [5499.2, 5501.2, -1068.6, -1057.4]] as const;
export const STACK: V2 = [5505.2, -1050.6], CABINET: V2 = [5529.4, -1047.4];
