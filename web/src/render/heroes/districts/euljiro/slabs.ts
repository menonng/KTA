// The white-framed headquarters by 청계천, from its architects' own photographs (docs/districts/euljiro.md).
import { disc, I, room } from '../../indoors';
import { Face, rgb, rng, type Kit, type RGB, type V2, type V3 } from '../../kit';
import { camera, doors, inside } from '../ydp/fittings';
import { along, band, column, cone, DARK, glassPlate, G, hedge, L, nameOf, put, roofGear } from './parts';

/**
 * 청계천로 86: a headquarters under a net of white frames. Upright posts at every pane, a beam at every floor; within each frame the
 * glass is split high or low by turns, and on the sunny walls many frames fold out into a hood with a solar panel on its back. The
 * lowest five storeys step out; the way in is a glazed hall and a box of timber slats under a slanting grey band.
 */
export function netHouse(k: Kit) {
  const c: V2[] = [[5350.8, -1116], [5405.8, -1116.2], [5422.6, -1133.2], [5423.6, -1150.1], [5368.6, -1149.2], [5353, -1133.4]], F = along(k, [...c, c[0]]);
  const FH = 3.95, Y0 = -0.85, ROWS = 29, TOP = Y0 + ROWS * FH, SLAT = 11, R = rng(86);
  const white = L(rgb(101, 103, 105)), shade = L(rgb(86, 88, 90)), panel = L(rgb(15, 15, 26), 0.16, 0.16), glass = rgb(30, 47, 66);
  const out = (y: number) => (y < 19 ? 0 : y < 22.9 ? -0.45 : -0.9);
  for (const [fi, f] of F.entries()) {
    const n = Math.round(f.len / 1.83), w = f.len / n, sun = fi === 0 ? 1 : fi === 1 || fi === 5 ? 0.6 : 0.22;
    // the south front above the way in: where its net begins at u
    const foot = (u: number) => (fi ? 0 : u < 40 ? SLAT : Math.max(0, SLAT - (u - 40)));
    for (const [y0, y1] of [[0, 19], [19, 22.9], [22.9, TOP]]) {
      const d = out(y0 + 0.1), lo = fi === 0 && y0 === 0 ? SLAT : y0, rows = Math.round((y1 - lo) / FH) || 1;
      f.glass(-d * 0.4, f.len + d * 0.4, lo, y1, d - 0.42, { nu: n, nv: rows, col: glass, line: 0.02 });
      if (fi === 0 && y0 === 0) glassPlate(k, f, [[51, 0], [f.len, 0], [f.len, SLAT], [40, SLAT]], d - 0.42, w, FH, glass, { line: 0.02 });
      for (let i = 0; i <= n; i++) {
        const u = i * w, a = Math.max(y0, foot(u)), h = 0.17;
        if (y1 - a < 0.3) continue;
        f.rect('metal', u - h, u + h, a, y1, d, white);
        k.quad('metal', f.at(u - h, a, d - 0.42), f.at(u - h, a, d), f.at(u - h, y1, d), f.at(u - h, y1, d - 0.42), shade);
        k.quad('metal', f.at(u + h, a, d), f.at(u + h, a, d - 0.42), f.at(u + h, y1, d - 0.42), f.at(u + h, y1, d), shade);
      }
      if (y0) f.box('metal', 0, f.len, y0 - 0.2, y0 + 0.16, d - 0.42, d + 0.46, white);
    }
    for (let j = 0; j <= ROWS; j++) {
      const y = Y0 + j * FH, d = out(y - 0.05), a = fi === 0 && y < SLAT - 0.1 ? 40 + SLAT - y : 0;
      if (y > 0) f.box('metal', a, f.len, y - 0.2, y + 0.2, d - 0.42, d, white);
    }
    for (let j = 0; j < ROWS; j++)
      for (let i = 0; i < n; i++) {
        const u = i * w + 0.17, v = (i + 1) * w - 0.17, y = Y0 + j * FH, a = Math.max(y + 0.2, 0), b = y + FH - 0.2, d = out(y + 1), q = R();
        if (foot(u) > y + 0.4) continue;
        const up = (i + j) % 2 === 0, m = up ? y + 2.55 : y + 1.35;
        const zone = sun * Math.min(1, Math.max(0, (y - 26) / 24)) * (y > 100 ? 0.6 : 1);
        if (q < zone * 0.72) {
          // a hood: the panel sloping out and down, the white sheet turning back in under it
          const e = 0.58, t = b - 0.05, h = t - (up ? 0.75 : 1.5);
          const pv = R() < 0.75, a0 = u - 0.15, a1 = v + 0.15, lo = Math.max(a + 0.1, h - (up ? 2.5 : 1.7));
          k.quad(pv ? 'conc' : 'metal', f.at(a0, h, d + e), f.at(a1, h, d + e), f.at(a1, t + 0.2, d + 0.01), f.at(a0, t + 0.2, d + 0.01), pv ? panel : white);
          k.detail(() => {
            k.quad('metal', f.at(u, h, d - 0.42), f.at(v, h, d - 0.42), f.at(v, h, d + e), f.at(u, h, d + e), shade);
            // the posts at both sides lean out to it, a thin lip closes its edge, two screws of the panel's clamps
            for (const [p, q, r] of [[a0, u, 1], [v, a1, -1]] as const) {
              k.quad('metal', f.at(p, lo, d + 0.012), f.at(q, lo, d + 0.012), f.at(q, h, d + e), f.at(p, h, d + e), white);
              const o = r > 0 ? p : q, i = r > 0 ? q : p, tri = (x: number, out: boolean) => { const A = f.at(x, lo, d), B = f.at(x, h, d + e), C = f.at(x, h, d), T = f.at(x, t + 0.2, d); out ? (k.tri('metal', C, A, B, shade), k.tri('metal', T, C, B, shade)) : (k.tri('metal', A, C, B, shade), k.tri('metal', C, T, B, shade)); };
              tri(o, r > 0), tri(i, r < 0);
            }
            f.box('metal', a0, a1, h - 0.05, h + 0.01, d + e - 0.06, d + e + 0.015, white);
            f.rect('metal', u, v, y + 1.25, y + 1.3, d - 0.39, L(DARK));
          });
        } else if (q < 0.86 && m > a + 0.5) {
          f.rect('metal', u, v, m - 0.17, m + 0.17, d, white);
          k.detail(() => {
            // (a light sash in the taller half)
            const z = up ? y + 1.1 : y + 2.5; f.rect('metal', u, v, z, z + 0.05, d - 0.39, L(DARK));
            k.quad('metal', f.at(u, m + 0.17, d), f.at(v, m + 0.17, d), f.at(v, m + 0.17, d - 0.42), f.at(u, m + 0.17, d - 0.42), shade);
            k.quad('metal', f.at(u, m - 0.17, d - 0.42), f.at(v, m - 0.17, d - 0.42), f.at(v, m - 0.17, d), f.at(u, m - 0.17, d), shade);
          });
        } else if (q > 0.94) f.rect('metal', u, v, a, a + 0.8, d, white);
      }
  }
  // dark red crown of fins, set back
  const set = (q: number) => along(k, [...c, c[0]].map(([x, z]) => [5387 + (x - 5387) * (1 - q / 36), -1133 + (z + 1133) * (1 - q / 17)] as V2));
  for (const f of set(1.4)) {
    f.rect('metal', 0, f.len, TOP - 0.2, 118.4, 0, L(rgb(44, 24, 21), 0.6, 0));
    f.box('metal', 0, f.len, 118.1, 118.5, -0.4, 0.3, L(rgb(74, 42, 36)));
  }
  k.cap('metal', c, TOP - 0.02, L(rgb(128, 128, 124)));
  k.cap('conc', set(1.6).map((f) => f.a), 117.4, L(rgb(100, 100, 98)));
  put(F[0], 'hh', 4.6, 109.4, 2.6, { d: -0.3, t: 0.2, align: 'left' });
  // the roof behind its crown: a louvred plant house, towers of the cooling, the rail of the cleaners' cradle, solar panels
  const RF = new Face(k, [5362, -1121], [5404, -1121]), DK = 117.4;
  RF.box('metal', 9, 33, DK, DK + 2.8, -18, -9, L(rgb(112, 115, 116), 0, 0.2)), RF.box('metal', 8.8, 33.2, DK + 2.8, DK + 2.95, -18.2, -8.8, L(rgb(134, 138, 138), 2, 2), true);
  k.detail(() => {
    for (let q = 0; q < 4; q++) { const p = RF.xz(12 + q * 6, -13.5); k.tube('metal', p[0], p[1], 1.2, DK + 2.95, DK + 3.6, L(rgb(150, 154, 156)), 16), k.tube('metal', p[0], p[1], 1, DK + 3.56, DK + 3.62, L(DARK), 16); }
    for (let q = 0; q < 9; q++) k.quad('conc', RF.at(2 + q * 4, DK + 0.4, -4.4), RF.at(5.6 + q * 4, DK + 0.4, -4.4), RF.at(5.6 + q * 4, DK + 1.3, -6.4), RF.at(2 + q * 4, DK + 1.3, -6.4), panel), k.quad('metal', RF.at(5.6 + q * 4, DK + 0.38, -4.4), RF.at(2 + q * 4, DK + 0.38, -4.4), RF.at(2 + q * 4, DK + 1.28, -6.4), RF.at(5.6 + q * 4, DK + 1.28, -6.4), shade), RF.box('metal', 3.7 + q * 4, 3.8 + q * 4, DK, DK + 1.2, -6.3, -6.2, L(DARK));
  });
  roofGear(k, RF, DK, { house: [36, 40, -16, -11], tank: [44, -12], vents: [[3, -14], [5, -16], [43, -17]] });

  // ---- the way in: one tall hall behind clear glass from the box of slats to the slant, a low one under the slats
  const s = F[0], wood = L(rgb(84, 62, 42), 0, 0), dark = L(rgb(66, 64, 63), 1.6, 0), D = -0.9, pale = rgb(188, 190, 190), U = 21.4, Z = 50.6;
  s.rect('metal', 0, U, 5.4, SLAT - 0.35, -0.16, L(rgb(40, 31, 25)));
  for (let y = 5.5, q = 0; y < SLAT - 0.4; y += 0.3, q++) s.box('metal', 0, U + 0.05, y, y + 0.17, -0.16, 0, { ...wood, col: q % 3 ? wood.col : rgb(96, 72, 48) });
  k.detail(() => { for (let u = 0; u <= U; u += 3.05) s.box('metal', u - 0.03, u + 0.03, 5.4, SLAT - 0.35, -0.16, -0.06, L(rgb(44, 34, 27))); });
  k.cap('metal', [s.xz(0, 0), s.xz(U, 0), s.xz(U, D - 0.1), s.xz(0, D - 0.1)], 5.42, L(rgb(70, 60, 50), 0.3, 0), true);
  const look = { floor: rgb(176, 176, 172), wall: rgb(138, 130, 116), ceil: rgb(216, 208, 192), lamps: 'none' as const };
  room(k, s, 0.4, U, 0.06, 5.4, D - 0.05, 12, look), room(k, s, U, Z, 0.06, 10.6, D - 0.05, 12, look);
  const A = inside(k, s, 0.06, D, 860);
  k.detail(() => {
    // white columns as broad as a small room, a wall of upright grey flutes, a coved ceiling whose edge glows in one long bend
    for (const u of [5.5, 14, 24.6, 33.4, 42.2]) { const p = s.xz(u, D - 3.4); k.tube('inn', p[0], p[1], 0.85, 0.06, u < U ? 5.4 : 10.6, I(rgb(202, 203, 200), 3), 22); }
    for (let u = 0.6; u < Z - 0.3; u += 0.42) A.box(u, u + 0.3, 0, u < U ? 5.3 : 6.2, 11.75, 11.95, Math.floor(u / 0.42) % 3 ? rgb(108, 108, 106) : rgb(126, 124, 119), 0.04);
    const cove = (u: number) => 5.6 + 1.5 * Math.sin(u * 0.16), lit = I(rgb(255, 232, 190), 4, 2.4);
    for (let u = 0.5; u < Z - 0.6; u += 1) { const y = u < U - 1 ? 5.36 : 10.56; if (Math.abs(u - U) < 1) continue; k.quad('inn', s.at(u, y, D - cove(u)), s.at(u + 1, y, D - cove(u + 1)), s.at(u + 1, y, D - cove(u + 1) + 0.3), s.at(u, y, D - cove(u) + 0.3), lit); }
    for (let u = 1.5; u < Z; u += 2.4) for (const v of [2, 9]) disc(k, s.at(u, u < U ? 5.37 : 10.57, D - v), 0.12, I(rgb(255, 244, 226), 9, 2.6), 8);
    // a gallery across the tall hall, its rail of glass, people on it
    A.box(U + 0.1, Z - 0.2, 5.5, 5.95, 8.2, 11.7, rgb(206, 206, 202)), A.box(U + 0.1, Z - 0.2, 5.46, 5.5, 8.15, 8.3, rgb(255, 240, 214), 1.8), A.box(U + 0.1, Z - 0.2, 7, 7.05, 8.24, 8.3, rgb(170, 172, 172));
    k.quad('pane', A.at(U + 0.1, 5.95, 8.25), A.at(Z - 0.2, 5.95, 8.25), A.at(Z - 0.2, 7, 8.25), A.at(U + 0.1, 7, 8.25), { col: [1, 1, 1], aux: [0.08, 0.6, 0] });
    const g = inside(k, s, 6.01, D, 861); for (const [u, t] of [[25, 0.2], [30.6, -0.5], [38.6, 0]]) g.who(u, 9, false, t);
    // the emblem, the desk of dark wood, gates with green lights, seats in a bend, a screen by the lifts
    A.dial(28.8, 3.9, 11.7, 1.05, rgb(176, 74, 40), 0.5, 0.06), A.dial(28.8, 3.9, 11.6, 0.72, rgb(200, 192, 180), 0.2, 0.07), A.dial(28.8, 3.9, 11.5, 0.46, rgb(176, 74, 40), 0.5, 0.08);
    s.letters(nameOf('hh'), 31.3, 3.7, 0.7, { col: rgb(210, 208, 204), d: D - 11.7, t: 0.05, day: 0.5, night: 11, m: 'inn', ms: 'inn' });
    A.box(23.6, 28, 0, 1.06, 8.6, 9.4, rgb(70, 44, 36)), A.box(23.5, 28.1, 1.06, 1.11, 8.5, 9.5, rgb(206, 204, 198), 0.1), A.who(24.8, 10), A.who(26.6, 10), A.who(25.9, 7.7, false, 3.14);
    for (let q = 0; q < 9; q++) { const u = 31.6 + q * 1.02; A.box(u, u + 0.26, 0, 1.02, 8.4, 10, rgb(66, 74, 72)), A.box(u + 0.03, u + 0.23, 1.02, 1.05, 8.5, 9.9, rgb(70, 160, 118), 0.9), A.box(u + 0.26, u + 0.6, 0.35, 1, 9.1, 9.13, rgb(140, 176, 170), 0.2); }
    for (const [u, v, t] of [[33, 7.4, 3.1], [37.4, 5, 0.4], [41.2, 6.3, 4.4], [29.8, 2.4, 0.3], [9.6, 4.4, 1.5]]) A.who(u, v, false, t);
    for (let q = 0; q < 3; q++) { const u = 43.6 + q * 2.1, v = 9.6 - q * 0.5; A.box(u, u + 1.8, 0.12, 0.44, v, v + 0.8, rgb(118, 62, 44)), A.box(u, u + 1.8, 0.44, 0.84, v + 0.66, v + 0.8, rgb(118, 62, 44)), q !== 1 && A.who(u + 0.9, v + 0.3, true, 0); }
    for (const u of [2.6, 7.6, 11, 16.4]) { A.box(u, u + 1.9, 0.14, 0.44, 5.6, 6.3, rgb(96, 100, 102)), A.box(u + 0.5, u + 1.4, 0.3, 0.36, 4.4, 5, rgb(150, 112, 76)), A.R() < 0.5 && A.who(u + 0.5, 5.95, true, 0); }
    A.box(12.2, 15.6, 1.3, 3.3, 11.6, 11.7, rgb(26, 28, 30)), A.box(12.3, 15.5, 1.4, 3.2, 11.56, 11.6, rgb(120, 142, 156), 0.8);
  });
  // its glass: tall panes on slim posts, the slanting end cut by the band
  s.pane(0.4, U, 0.06, 5.4, D, 0.08, 1.2), s.pane(U, 40.4, 0.06, 10.6, D, 0.08, 1.6);
  for (let q = 0; q < 10; q++) { const u0 = 40.4 + q, u1 = u0 + 1, top = (u: number) => Math.max(0.1, Math.min(10.6, 51.4 - u)); k.quad('pane', s.at(u0, 0.06, D), s.at(u1, 0.06, D), s.at(u1, top(u1), D), s.at(u0, top(u0), D), { col: [1, 1, 1], aux: [0.08, 1.6, 0] }); }
  k.detail(() => {
    const l = L(rgb(70, 76, 78)), top = (u: number) => (u < U ? 5.4 : u < 40.6 ? 10.6 : 51.2 - u);
    for (let u = 0.4; u < Z; u += 1.68) s.box('metal', u - 0.03, u + 0.03, 0.06, top(u), D - 0.16, D + 0.05, l);
    for (const y of [2.7, 5.4, 8]) s.box('metal', y > 5.4 ? U : 0.4, 51.2 - y, y - 0.03, y + 0.03, D - 0.1, D + 0.05, l);
    s.box('metal', 0.4, Z, 0.04, 0.14, D - 0.06, D + 0.06, l);
    for (const u of [23, 40]) k.quad('pane', s.at(u, 0.1, D - 0.02), s.at(u, 0.1, D - 0.8), s.at(u, 10.5, D - 0.8), s.at(u, 10.5, D - 0.02), { col: [1, 1, 1], aux: [0.1, 0.5, 0] });
  });
  for (const u of [28.1, 33.1, 38.2]) doors(s, u - 1, u + 1, 0.08, 2.65, D + 0.02, L(rgb(168, 172, 174)));
  for (const u of [24, 44]) camera(s, u, 4.9, D);
  // the grey band: level, a knee, down the slant, and away along the ground as a low curb
  const way: V2[] = [[-0.3, SLAT], [12, SLAT], [26, SLAT], [37, SLAT], [38.6, 10.94], [40, 10.68], [41.3, 10.1], [42.6, 9.05], [46.6, 4.9], [49.6, 1.9], [50.8, 0.95], [52.2, 0.42], [54, 0.3], [s.len, 0.3]];
  band(k, s, way, 0.42, 0.44, 1.3, dark, L(rgb(52, 50, 50), 1.6, 0)), band(k, s, way.map(([u, y]) => [u, y - 0.44] as V2).slice(0, 11), 0.03, 0.46, 0.05, L(rgb(112, 112, 112)));
  // the long canopy with round ends: lights under it, hung on rods
  const cn: V2[] = [];
  for (let q = 0; q <= 8; q++) cn.push(s.xz(20.6 - Math.sin((q / 8) * Math.PI) * 1.2, -0.7 + 1.6 - 1.6 * Math.cos((q / 8) * Math.PI)));
  for (let q = 0; q <= 8; q++) cn.push(s.xz(44 + Math.sin((q / 8) * Math.PI) * 1.2, -0.7 + 1.6 + 1.6 * Math.cos((q / 8) * Math.PI)));
  k.cap('metal', cn, 3.46, L(rgb(140, 141, 140), 2.1, 0)), k.cap('metal', cn, 3.14, L(rgb(122, 121, 117), 1.2, 1.2), true);
  for (const f of along(k, cn)) f.rect('metal', 0, f.len, 3.14, 3.46, 0, L(rgb(146, 148, 148)));
  for (const u of [22.4, 27.8, 33.2, 38.6, 43]) { const p = s.xz(u, 1.5); k.tube('metal', p[0], p[1], 0.07, 0, 3.14, L(rgb(128, 132, 134)), 8); }
  k.detail(() => { for (let u = 21.6; u < 44; u += 1.6) for (const d of [0.2, 1.7]) { const p = s.xz(u, d); k.tube('lamp', p[0], p[1], 0.08, 3.1, 3.15, L(rgb(255, 240, 214)), 8), disc(k, [p[0], 3.13, p[1]], 0.08, I(rgb(255, 240, 214), 0, 2.5), 8); } });
  k.cap('stone', [s.xz(0, D - 0.1), s.xz(52, D - 0.1), s.xz(52, 4.2), s.xz(0, 4.2)], 0.05, L(rgb(128, 127, 124), 0.9, 0.45, 2));
  for (const u of [3, 9, 15]) s.wash(u - 2.4, u + 2.4, 5.5, 8.6, 0.03, rgb(74, 52, 30));
  for (let u = 53; u < s.len; u += 3.66) s.wash(u - 1, u + 1, 0.7, 4, 0.02, rgb(44, 42, 38));
  put(s, 'hh', 9, 7.7, 1.1, { d: 0.06, t: 0.1 });

  // ---- the square before it: a wedge of white panels over the ramp to the cellars, islands of green in rounded curbs, clipped cones, pines, seats
  const sh = L(rgb(142, 144, 145), 1.5, 1.05), un = L(rgb(112, 114, 116), 1.5, 1.5);
  { const [r0, r1, d0, d1] = RAMP, lo = 1.05, hi = 4.7, q = (u: number, d: number, y: number) => s.at(u, y, d), at = (u: number) => lo + (hi - lo) * Math.max(0, Math.min(1, (13 - u) / 15));
    // low walls round the cut, the lid rising off them to the west, its side to the square a slanting blade with an opening under it
    s.box('conc', r0, r1, 0, lo, d1 - 0.35, d1, sh, true), s.box('conc', r1 - 0.35, r1, 0, lo, d0, d1, sh, true), s.box('conc', r0, r1, 0, lo, d0, d0 + 0.35, sh, true);
    k.cap('conc', [s.xz(r0, d0 + 0.35), s.xz(r1 - 0.35, d0 + 0.35), s.xz(r1 - 0.35, d1 - 0.35), s.xz(r0, d1 - 0.35)], 0.04, L(rgb(52, 53, 54), 0.5, 0));
    k.quad('conc', q(r0, d1 + 0.2, at(r0)), q(13, d1 + 0.2, lo), q(13, d0 - 0.2, lo), q(r0, d0 - 0.2, at(r0)), sh, [[0, 0], [15.4, 0], [15.4, 6.4], [0, 6.4]]);
    k.quad('conc', q(13, d1 + 0.2, lo - 0.05), q(r0, d1 + 0.2, at(r0) - 0.5), q(r0, d0 - 0.2, at(r0) - 0.5), q(13, d0 - 0.2, lo - 0.05), un, [[0, 0], [15.4, 0], [15.4, 6.4], [0, 6.4]]);
    for (const [e, t] of [[d1 + 0.2, 1], [d0 - 0.2, -1]] as const) { const X = (u0: number, y0: number, u1: number, y1: number, u2: number, y2: number, u3: number, y3: number) => (t > 0 ? k.quad('conc', q(u0, e, y0), q(u1, e, y1), q(u2, e, y2), q(u3, e, y3), sh) : k.quad('conc', q(u1, e, y1), q(u0, e, y0), q(u3, e, y3), q(u2, e, y2), sh)); X(r0, at(r0) - 0.5, 13, lo - 0.05, 13, lo, r0, at(r0)), X(5.5, lo, 13, lo - 0.02, 13, lo, 5.5, at(5.5) - 0.3), X(r0, lo, r0 + 0.9, lo, r0 + 0.4, at(r0) - 0.5, r0, at(r0) - 0.5); }
    k.quad('conc', q(r0, d0 - 0.2, at(r0) - 0.5), q(r0, d1 + 0.2, at(r0) - 0.5), q(r0, d1 + 0.2, at(r0)), q(r0, d0 - 0.2, at(r0)), sh);
    k.detail(() => { for (let u = r0 + 1; u < 12; u += 2.2) k.box('lamp', ...q(u, (d0 + d1) / 2, at(u) - 0.56), 0.5, 0.03, 0.06, 0, L(rgb(255, 244, 220)), true); for (const u of [14.5, 17.5, 20.5]) s.wire('metal', [[u, lo, d1 - 0.18], [u, lo + 0.25, d1 - 0.18]], 0.04, L(rgb(170, 172, 172))); s.wire('metal', [[13.4, lo + 0.25, d1 - 0.18], [r1 - 0.2, lo + 0.25, d1 - 0.18], [r1 - 0.2, lo + 0.25, d0 + 0.2]], 0.05, L(rgb(170, 172, 172))); });
  }
  for (const [qi, [u, d, a, b]] of BEDS.entries()) {
    const o = Array.from({ length: 20 }, (_, i) => { const t = (i / 20) * 6.2832, X = Math.cos(t), Y = Math.sin(t); return s.xz(u + Math.sign(X) * Math.abs(X) ** 0.6 * a, d + Math.sign(Y) * Math.abs(Y) ** 0.6 * b); }), i2 = o.map(([x, z]) => { const m = s.xz(u, d); return [m[0] + (x - m[0]) * (1 - 0.35 / a), m[1] + (z - m[1]) * (1 - 0.35 / b)] as V2; });
    k.ring('conc', o, 0, 0.42, L(rgb(146, 146, 142), 1.3, 0)), k.cap('conc', o, 0.42, L(rgb(150, 150, 146)), false, [i2]), k.cap('conc', i2, 0.38, L(rgb(62, 58, 38)));
    k.detail(() => {
      for (let i = 0; i < a * b * 2.6; i++) { const t = i * 2.4, r = Math.sqrt((i + 0.5) / (a * b * 2.6)) * 0.86, p = s.xz(u + Math.cos(t) * r * a, d + Math.sin(t) * r * b); k.shrub(p[0], 0.34, p[1], 0.5, 860 + qi * 40 + i); }
      for (const f of along(k, [...o, o[0]].reverse())) f.box('lamp', 0, f.len, 0.06, 0.09, 0, 0.01, L(rgb(236, 196, 130)));
    });
    if (qi < 3) { const p = s.xz(u, d); cone(k, p[0], 0.3, p[1], 5 - qi * 0.5, 920 + qi * 20); } else for (const e of [-1.5, 1.6]) { const p = s.xz(u + e, d + e * 0.3); k.pine(p[0], 0.3, p[1], 6.4 + e * 0.5, 61 + Math.round(e * 3)); }
  }
  k.detail(() => {
    // seats of stone along the walk, lamps on posts, a rack of bicycles' hoops by the slant, studs to keep cars off the steps
    for (const [u, d] of [[30, 13.5], [36, 13.5]]) s.box('stone', u, u + 2.6, 0.12, 0.45, d, d + 0.6, L(rgb(140, 139, 134), 1.3, 0), true), s.box('stone', u + 0.3, u + 2.3, 0, 0.12, d + 0.1, d + 0.5, L(rgb(70, 70, 70)), true);
    for (const u of [27, 51]) { const p = s.xz(u, 9.5); k.tube('metal', p[0], p[1], 0.11, 0, 5.2, L(rgb(50, 52, 54)), 10), k.tube('lamp', p[0], p[1], 0.14, 4.2, 5, L(rgb(255, 232, 192)), 10), k.tube('metal', p[0], p[1], 0.18, 5, 5.12, L(rgb(50, 52, 54)), 10); }
    for (let q = 0; q < 6; q++) { const u = 46.2 + q * 0.9; s.wire('metal', [[u, 0, 1.3], [u, 0.75, 1.3], [u, 0.85, 1.5], [u, 0.85, 1.9], [u, 0.75, 2.1], [u, 0, 2.1]], 0.045, L(rgb(150, 154, 156))); }
  });
  hedge(k, F[4], 4, 40, 0.5, 1.5, 0.5, 980);
}

/** The ramp's walls (from and to along the front, near and far before it), and the islands of green: middle, half sizes. */
export const RAMP = [-2, 20, 12.6, 18.6] as const;
export const BEDS: [number, number, number, number][] = [[24.5, 8.6, 2, 1.5], [56.5, 7, 1.5, 1.2], [53.5, 15.5, 3, 1.7], [42.5, 17, 3.8, 1.9]];
