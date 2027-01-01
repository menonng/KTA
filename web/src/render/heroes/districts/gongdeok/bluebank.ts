// 마포대로 38: sheer blue glass ruled with one pale line a storey, on two floors of red-brown granite with a bank in them.
import { Face, inset, rgb, rng, shade, type Kit, type Look, type V2 } from '../../kit';
import type { NameId } from '../../letters';
import { fitOut } from '../../trades';
import { bankHall, camera, condenser, doors, drain, meters } from '../ydp/fittings';
import { coping, DECK, fin, hedge, L, roofRow, slat, spans, topGear, WARM, WHITE } from './parts';

/** Plan from the map (both front corners step back 1.3 m, as photographed); heights from two photographs of 2022-11: 3.2 m a storey, the granite 8.2 m. */
export function blueBank(k: Kit) {
  const ring: V2[] = [[1873.4, 1954.6], [1851, 1976.55], [1852, 1977.55], [1850.15, 1979.35], [1855.7, 1985], [1854.6, 1986.1], [1865.45, 1997.2], [1879.75, 1982.05], [1880.7, 1959.55], [1876.15, 1953.65], [1874.3, 1955.5]];
  const fs = ring.map((p, i) => new Face(k, p, ring[(i + 1) % ring.length])), F = fs[0], G = 8.15, C = 9, H = 3.2, n = 15, L0 = C + 1.4, T = 58.3;
  const red = L(rgb(106, 74, 62), 1.05, 0.7), foot = L(rgb(76, 56, 49), 1.05, 0), trim = L(rgb(158, 148, 134), 1.6, 0), brass = L(rgb(178, 160, 118)), dark = L(rgb(40, 44, 50)), blue = rgb(26, 52, 118), pale = L(rgb(206, 206, 198)), dim = rgb(40, 54, 66);

  // ---- the tower: glued glass, a strip of vents half way up each storey, the pale line between two storeys
  for (const [i, f] of fs.entries()) {
    const nu = Math.max(1, Math.round(f.len / 1.31));
    const pane = (y0: number, y1: number) => f.glass(0, f.len, y0, y1, 0, { nu, nv: 1, col: blue, line: 0.011 });
    pane(C, L0);
    for (let j = 0; j < n; j++) {
      const y = L0 + j * H, e = Math.min(T, y + H);
      if (e - y < 0.5) break;
      pane(y, e);
      f.glass(0, f.len, y + 1.35, Math.min(e, y + 1.9), 0.012, { nu, nv: 1, col: shade(blue, 1.5), line: 0.011, use: -1 });
      slat(f, -0.02, f.len + 0.02, y - 0.06, y + 0.06, 0, 0.12, pale);
    }
    k.detail(() => { for (let q = 1; q < nu; q++) fin(f, (q * f.len) / nu, 0.022, C, T, 0, 0.022, L(rgb(30, 44, 78))); });
    // the granite foot: a cornice in two steps, a darker plinth
    f.box('stone', -0.28, f.len + 0.28, G, G + 0.34, -0.1, 0.34, trim), f.box('stone', -0.58, f.len + 0.58, G + 0.34, C, -0.3, 0.68, trim);
    k.detail(() => f.box('metal', -0.62, f.len + 0.62, C, C + 0.05, -0.1, 0.72, L(rgb(120, 116, 110))));
    if (i) f.box('stone', 0, f.len, 0, 0.5, 0, 0.05, foot);
    coping(f, T, L(rgb(96, 108, 128)));
  }
  k.detail(() => { // vents standing open
    const r = rng(6), nu = Math.round(F.len / 1.31), w = F.len / nu;
    for (let i = 0; i < 9; i++) { const u = (2 + Math.floor(r() * (nu - 4))) * w, y = L0 + Math.floor(r() * n) * H + 1.37; for (const [a, b] of [[0, 1], [1, 0]]) { const q = [F.at(u + 0.03, y, 0.3), F.at(u + w - 0.03, y, 0.3), F.at(u + w - 0.03, y + 0.52, 0.03), F.at(u + 0.03, y + 0.52, 0.03)]; if (a < b) k.quad('metal', q[0], q[1], q[2], q[3], L(rgb(34, 44, 66))); else k.quad('metal', q[1], q[0], q[3], q[2], L(rgb(22, 24, 28))); } }
  });

  // ---- the front: five tall bays. Bank hall, its windows papered up as they are, the house's own door at the right
  const cols = Array.from({ length: 5 }, (_, i) => [0.87 + i * 6.07, 6.22 + i * 6.07] as V2), S = 0.9, M = 3.3, Y2 = 4.05, TOP = 7.2, R = 0.38, [d0, d1] = cols[4];
  F.wall('stone', 0, F.len, 0, G, [...cols.slice(0, 4).map(([a, b]) => ({ u0: a, u1: b, y0: S, y1: TOP })), { u0: d0, u1: d1, y0: 0, y1: M }, { u0: d0, u1: d1, y0: 4.25, y1: TOP }], red);
  const bars = (f: Face, a: number, b: number, y0: number, y1: number, ys: number[], c = 3, d = -R) => {
    for (let i = 0; i <= c; i++) { const u = a + ((b - a) * i) / c; f.box('metal', Math.max(a, u - 0.035), Math.min(b, u + 0.035), y0, y1, d, d + 0.09, i % c ? dark : brass); }
    for (const y of [y0 + 0.035, ...ys, y1 - 0.035]) f.box('metal', a, b, y - 0.035, y + 0.035, d, d + 0.08, y > y0 + 0.1 && y < y1 - 0.1 ? dark : brass);
  };
  for (const [i, [a, b]] of cols.entries()) {
    const y = i === 4 ? 4.25 : S;
    F.reveal('stone', { u0: a, u1: b, y0: y, y1: TOP }, R, red);
    fitOut(k, F, a, b, Math.max(Y2, y), TOP, -R, ['office'], i), F.pane(a, b, Math.max(Y2, y), TOP, -R + 0.012, 0.42, 2); // (coated: by day it mostly mirrors)
    if (i < 4) F.rect('metal', a, b, M, Y2, -R, L(rgb(34, 38, 44))), bars(F, a, b, y, TOP, [M, 5.2]);
    else bars(F, a, b, y, TOP, [5.72]);
    F.box('stone', a - 0.08, b + 0.08, y - 0.12, y, -R, 0.07, foot);
    if (i > 0 && i < 4) { // films on the glass, a clear gap along their top
      F.rect('inn', a, b, S, M, -R - 0.05, { col: rgb(150, 148, 142), aux: [0.1, 1, 1] });
      F.pic(i === 2 ? 'g_film_gold' : 'g_film', a, b, S, M, -R + 0.005, i === 2 ? 0.25 : 0.1, 0, 'sign');
    }
  }
  bankHall(k, F, cols[0][0], cols[0][1], 0.1, M, -R, { deep: 7, col: rgb(150, 112, 36), name: 'gongdeok_neohui', atm: 1.6, seed: 38 }), F.pane(...cols[0], S, M, -R, 0.16, 1.2);
  F.letters('gongdeok_365' as NameId, cols[0][0] + 0.9, 2.9, 0.15, { col: WHITE, d: -R + 0.01, t: 0, day: 0.1, night: 0.7 });
  // the bank's board, reaching a third into both neighbours
  { const a = cols[1][1] - 1.9, b = cols[3][0] + 1.5, m = (cols[2][0] + cols[2][1]) / 2, gold = L(rgb(178, 128, 36));
    F.box('metal', a, b, 3.36, 3.94, 0, 0.16, L(rgb(44, 42, 42))), F.box('metal', a, a + 2.1, 3.4, 3.5, 0.16, 0.19, gold), F.box('metal', b - 2.1, b, 3.4, 3.5, 0.16, 0.19, gold);
    F.letters('gongdeok_neohui', m + 0.3, 3.47, 0.37, { col: rgb(228, 226, 218), d: 0.17, t: 0.05, day: 0.12, night: 1.2 });
    F.plate('face', Array.from({ length: 6 }, (_, i) => [m - 1.15 + Math.cos(i * 1.047) * 0.19, 3.65 + Math.sin(i * 1.047) * 0.19] as V2), 0.17, 0.22, { col: rgb(214, 158, 52), aux: [0.12, 1.1, 0] }, gold);
    k.detail(() => { F.letters('gongdeok_365' as NameId, a + 1.05, 3.6, 0.17, { col: rgb(206, 196, 168), d: 0.165, t: 0.01, day: 0.08, night: 0.8 }); for (const u of [a + 0.4, m - 2, m + 2, b - 0.4]) F.box('metal', u - 0.03, u + 0.03, 3.94, 4.02, 0, 0.12, dark); });
    F.wash(cols[2][0] - 0.6, cols[2][1] + 0.6, 3.34, 0.6, 0.03, rgb(66, 50, 22)); }
  // the door: a porch a step deep under a pale slab, sliding leaves, the letting banner over them
  { const P = -1.5, m = (d0 + d1) / 2, N = 2.45;
    for (const [u, a, b] of [[d0, 0, P], [d1, P, 0]]) new Face(k, F.xz(u, a), F.xz(u, b)).rect('stone', 0, -P, 0, M, 0, red);
    k.quad('metal', F.at(d0, M, P), F.at(d1, M, P), F.at(d1, M, 0), F.at(d0, M, 0), L(rgb(168, 166, 160), 0.9, 0.9)), k.quad('stone', F.at(d0, 0.1, 0.1), F.at(d1, 0.1, 0.1), F.at(d1, 0.1, P), F.at(d0, 0.1, P), L(rgb(120, 114, 108), 0.6, 0.6));
    F.box('stone', d0 - 0.3, d1 + 0.3, 0, 0.1, 0, 0.75, L(rgb(128, 120, 112), 0.9, 0)), F.box('stone', d0 - 0.25, d1 + 0.25, M, M + 0.17, 0, 0.55, trim), F.box('stone', d0 - 0.1, d1 + 0.1, M + 0.17, 4.13, 0, 0.1, red);
    fitOut(k, F, d0, d1, 0.1, M, P, ['lobby'], 2), bars(F, d0, d1, 0.1, M, [N], 4, P), doors(F, m - 1.34, m, 0.14, N, P + 0.06, brass), doors(F, m, m + 1.34, 0.14, N, P + 0.06, brass);
    F.letters('gongdeok_ilsaem', m, 3.62, 0.33, { col: rgb(196, 158, 92), side: rgb(120, 92, 50), d: 0.11, t: 0.05, day: 0.02, night: 0.55, track: 0.35 });
    k.detail(() => {
      F.box('metal', m - 1.7, m + 1.7, 2.5, 3.16, -0.62, -0.6, L(rgb(36, 38, 70)), true), F.letters('gongdeok_lease' as NameId, m, 2.67, 0.34, { col: rgb(214, 214, 206), d: -0.6, t: 0.006, day: 0.03, night: 0.35 });
      for (const u of [m - 1.66, m + 1.66]) F.wire('metal', [[u, 3.16, -0.61], [u, M, -0.61]], 0.012, dark);
      for (const u of [d0 + 0.9, m, d1 - 0.9]) k.quad('lamp', F.at(u - 0.1, M - 0.01, -0.5), F.at(u + 0.1, M - 0.01, -0.5), F.at(u + 0.1, M - 0.01, -0.3), F.at(u - 0.1, M - 0.01, -0.3), L(WARM));
      // by the door: the number plate, a red call box, the list of who is in, an ash stand, an umbrella stand, a mat
      F.box('metal', d1 + 0.25, d1 + 0.62, 1.55, 1.8, 0, 0.03, L(rgb(42, 74, 116))), F.letters('gongdeok_no38' as NameId, d1 + 0.435, 1.61, 0.13, { col: WHITE, d: 0.032, t: 0.004, day: 0.03, night: 0.15 });
      F.box('metal', d0 - 0.52, d0 - 0.26, 1.35, 1.68, 0, 0.12, L(rgb(142, 44, 38))), F.box('metal', d0 - 0.56, d0 - 0.18, 1.85, 2.45, 0, 0.03, L(rgb(188, 186, 178)));
      for (let i = 0; i < 7; i++) F.box('metal', d0 - 0.52, d0 - 0.3 + (i % 3) * 0.03, 1.9 + i * 0.075, 1.93 + i * 0.075, 0.03, 0.033, L(rgb(88, 90, 92)));
      const p = F.xz(d1 - 0.35, 0.35), q = F.xz(d0 + 0.3, -0.5); k.tube('metal', p[0], p[1], 0.13, 0.1, 0.85, L(rgb(150, 152, 152)), 12), k.tube('metal', p[0], p[1], 0.135, 0.85, 0.87, dark, 12), k.box('metal', q[0], 0.1, q[1], 0.22, 0.6, 0.16, 0.78, L(rgb(150, 152, 152)));
      F.box('conc', m - 1.5, m + 1.5, 0.1, 0.112, -1.3, -0.3, L(rgb(52, 54, 56)));
    });
    for (const u of [d0 - 0.36, d1 + 0.44]) F.wash(u - 0.5, u + 0.5, 0.2, 3.2, 0.03, rgb(58, 46, 30)); }
  camera(F, cols[3][1] + 0.36, 4.4), camera(F, 0.45, 5), camera(F, d1 + 0.5, 4.4);
  // the flat part of the front: plinth, bed of clipped shrubs under the hall's window, cases in it, a tall blade by the corner
  F.box('stone', 0, d0 - 0.02, 0, 0.5, 0, 0.05, foot), F.box('stone', d1 + 0.02, F.len, 0, 0.5, 0, 0.05, foot);
  hedge(k, F, 0.2, 7.6, 0.15, 1.35, L(rgb(132, 104, 92), 0.9, 0), 381);
  k.detail(() => {
    for (const [u, w] of [[4.4, 0.55], [6.1, 0.8]]) F.box('metal', u, u + w, 0.35, 1.25, 1.38, 1.7, L(rgb(168, 170, 164)), true), F.box('metal', u + 0.1, u + w - 0.1, 0.8, 1.1, 1.7, 1.71, L(rgb(132, 84, 66)));
    for (const u of [9.6, 13.2, 16.8, 20.4]) F.box('conc', u, u + 1.7, 0.02, 0.14, 1, 1.16, L(rgb(140, 138, 130)), true), F.box('conc', u + 0.25, u + 0.5, 0.05, 0.145, 0.99, 1.17, L(rgb(150, 126, 58))), F.box('conc', u + 1.2, u + 1.45, 0.05, 0.145, 0.99, 1.17, L(rgb(150, 126, 58)));
    for (const u of [25, 31.2]) { const p = F.xz(u, 1.9); k.tube('stone', p[0], p[1], 0.14, 0, 0.72, L(rgb(150, 146, 138)), 12), k.tube('metal', p[0], p[1], 0.145, 0.55, 0.62, L(rgb(188, 176, 128)), 12); }
  });
  { const p = F.part(0.02, 0.4, 0.02); p.box('metal', 0, 0.36, 1.5, 4.7, 0.05, 0.3, L(rgb(188, 190, 186)), true), p.letters('gongdeok_neohui', 0.18, 3.9, 0.24, { col: rgb(150, 108, 34), d: 0.3, t: 0.02, down: 1.35, day: 0.05, night: 0.7 }); }

  // ---- the steps of both corners and the short ends: granite, then a tall slot of glass that runs down from the tower
  const slots = (f: Face, holes: V2[], y0 = 0.9) => {
    f.wall('stone', 0, f.len, 0, G, holes.map(([a, b]) => ({ u0: a, u1: b, y0, y1: TOP })), red);
    for (const [a, b] of holes) f.reveal('stone', { u0: a, u1: b, y0, y1: TOP }, 0.3, red), f.glass(a, b, y0, M, -0.3, { nu: Math.max(1, Math.round((b - a) / 1.6)), nv: 1, col: dim, line: 0.04, use: 0 }), f.glass(a, b, M, TOP, -0.3, { nu: Math.max(1, Math.round((b - a) / 1.6)), nv: 2, col: dim, line: 0.04, use: 0 });
  };
  for (const i of [1, 2, 9, 10]) slots(fs[i], []);
  slots(fs[3], [[0.5, 3.6], [4.3, 7.4]]), slots(fs[4], []), slots(fs[5], [[1, 4.6], [5.6, 9.2], [10.2, 13.8]]), slots(fs[8], [[0.7, 3.5], [4.2, 6.9]]);
  // the back (no photograph): windows in pairs, a ramp down behind a shutter, the staff door, units and pipes
  const B = fs[6], E = fs[7];
  slots(B, spans(1, B.len - 1, 5, 2.6)), slots(E, spans(6.4, E.len - 0.6, 4, 2.8));
  E.box('metal', 1, 5.4, 0.05, 3, 0.02, 0.06, L(rgb(122, 126, 126), 0, 0.12)), E.box('stone', 0.8, 5.6, 3, 3.3, 0, 0.3, trim);
  for (const u of [0.9, 5.5]) E.box('metal', u - 0.08, u + 0.08, 0, 3, 0, 0.14, dark);
  k.detail(() => {
    B.box('metal', B.len - 0.95, B.len - 0.1, 0.08, 2.15, 0, 0.06, L(rgb(96, 104, 108), 0.42, 0)), B.box('metal', B.len - 0.3, B.len - 0.24, 1, 1.14, 0.06, 0.13, pale);
    B.box('metal', B.len - 1.1, B.len, 2.4, 2.48, 0, 0.7, L(rgb(120, 124, 124)));
    for (const u of [1.4, 9]) E.box('metal', u + 5, u + 6.2, 7.45, 7.9, 0, 0.06, L(rgb(84, 82, 80), 0, 0.09));
  });
  for (let i = 0; i < 4; i++) condenser(E, 7.2 + i * 1.25, 0.1, 0.1, true);
  meters(B, 0.2, 1.2, 2), camera(B, B.len - 0.5, 3), camera(E, 0.5, 3.6), drain(B, 0.12, 0, G, 0, rgb(104, 72, 62)), drain(E, E.len - 0.15, 0, G, 0, rgb(104, 72, 62)), drain(fs[3], 7.75, 0, G, 0, rgb(104, 72, 62));

  // ---- the roof
  const wall: Look = L(rgb(108, 120, 136), 1.5, 0);
  k.roof('metal', ring, T, 1.3, 0.35, wall, L(DECK, 1, 1));
  topGear(k, inset(ring, 3), T - 1.3, 72, { col: rgb(132, 140, 150), h: 3.4, mast: 4 });
  roofRow(k, F, 3, 27, T - 1.3, -2.6, 381), roofRow(k, E, 3, 15, T - 1.3, -2.4, 382, { tank: 0, vents: 3 });
}
