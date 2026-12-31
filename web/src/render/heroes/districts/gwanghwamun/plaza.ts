// Both sides of 광화문광장: the government's old slab and its tower, the museum with the long screen, the
// embassy, the telephone company's two buildings. Every front was laid flat from a panorama taken on the
// square on 2023-12-03 (docs/districts/gwanghwamun.md): lengths are the map's, all else was read off in metres.
import { Face, rgb, rng, shade, type Hole, type Kit, type RGB, type V2 } from '../../kit';
import { ball } from '../../indoors';
import { fitOut } from '../../trades';
import { back, BLACK, bed, cheek, DARK, DECK, doors, facing, fins, flat, G, L, PALE, punched, roofPlant, STEEL, storeys, strip } from './lib';

/** A flagpole with the national flag on it (blown to the right). */
function flagpole(k: Kit, f: Face, u: number, d: number, h: number, flag = 'taegeuk') {
  const p = f.xz(u, d);
  k.tube('metal', p[0], p[1], 0.09, 0, h, L(rgb(196, 198, 198)), 8);
  k.detail(() => {
    ball(k, 'metal', [p[0], h + 0.12, p[1]], 0.16, L(rgb(190, 160, 90)), 8);
    f.pic(flag, u + 0.1, u + 2.8, h - 2.1, h - 0.3, d, 0, 0, 'sign');
    const b = new Face(k, f.xz(u + 2.8, d), f.xz(u + 0.1, d));
    b.pic(flag, 0, 2.7, h - 2.1, h - 0.3, 0.01, 0, 0, 'sign');
  });
}

/**
 * The government complex (사직로 8길 31's elder neighbour, 세종대로 209): a slab 101 by 30 m and 84.5 m tall, its glass
 * a metre and a half behind pairs of concrete ribs that run from the ground to stumps over the roof. Thirteen pairs along
 * the square (7.75 m apart, each 2.6 m wide), five along the ends; twenty rows of windows 3.41 m apart, an open top storey,
 * a slit one sees the sky through, a blank frieze.
 */
export function govSlab(k: Kit) {
  const ring: V2[] = [[4399.25, -1900.2], [4368.95, -1899.75], [4366.3, -2000.3], [4396.6, -2001.0]];
  const st = rgb(166, 161, 150), S = L(st, 0, 2.6), IN = L(shade(st, 0.78), 0, 2.6), band = L(rgb(50, 55, 61), 1.3, 0), glass = rgb(46, 60, 74), T = 84.5, D = -1.5;
  const y0 = 6.3, fh = 3.41, n = 20;
  for (const f of k.faces(ring)) {
    const long = f.len > 50, m = long ? 13 : 5, w = 1.35, p = (f.len - 2 * w) / (m - 1);
    for (let i = 0; i < m; i++) {
      const c = w + i * p, e = [c - 1.3, c - 0.3, c + 0.3, c + 1.3];
      // two ribs and the groove between them
      for (const q of [0, 2]) {
        f.rect('stone', e[q], e[q + 1], 0, T + 0.9, 0, S);
        cheek(f, 'stone', e[q], 0, T + 0.9, q ? -0.45 : D, 0, 1, IN);
        cheek(f, 'stone', e[q + 1], 0, T + 0.9, q ? D : -0.45, 0, -1, IN);
        k.quad('stone', f.at(e[q], T + 0.9, 0), f.at(e[q + 1], T + 0.9, 0), f.at(e[q + 1], T + 0.9, -1), f.at(e[q], T + 0.9, -1), S);
        k.quad('stone', f.at(e[q + 1], T, -1), f.at(e[q], T, -1), f.at(e[q], T + 0.9, -1), f.at(e[q + 1], T + 0.9, -1), S);
      }
      f.rect('stone', e[1], e[2], 0, T, -0.45, L(shade(st, 0.62)));
      if (i === m - 1) continue;
      const a = c + 1.3, b = c + p - 1.3;
      f.glass(a, b, y0, y0 + n * fh, D, { nu: 4, nv: n, col: glass, line: 0.05, use: 0 });
      for (let j = 0; j < n; j++) f.box('metal', a, b, y0 + j * fh, y0 + j * fh + 1.45, D, D + 0.12, band);
      // the open storey under the roof, the beam, the slit, the frieze
      f.rect('metal', a, b, 74.5, 75.6, D + 0.02, L(rgb(120, 118, 112)));
      f.rect('stone', a, b, 78, 79, -0.7, S);
      k.quad('stone', f.at(a, 79, -0.7), f.at(b, 79, -0.7), f.at(b, 79, -1.6), f.at(a, 79, -1.6), S);
      f.rect('stone', a, b, 80.5, T, -0.5, L(st, 3.9, 0));
      k.quad('stone', f.at(b, 80.5, -0.5), f.at(a, 80.5, -0.5), f.at(a, 80.5, -1.8), f.at(b, 80.5, -1.8), IN);
    }
    // behind the frieze, seen from the roof and through the slit
    f.rect('stone', 1, f.len - 1, 80.5, T, -1.8, L(shade(st, 0.7)));
    f.part(f.len - 1, f.len - 1.001);
  }
  const roof = back(ring, 1.8);
  k.cap('conc', roof, 74.55, DECK);
  k.cap('stone', ring, T, S, false, [back(ring, 1.8)]);
  const front = facing(k, ring, 1, 0), L0 = front.len;
  // the lift houses in the middle of the roof, and what stands beside them
  front.box('stone', L0 * 0.3, L0 * 0.7, 74.5, 80.2, -21, -9, L(shade(st, 0.8), 2, 2), true);
  roofPlant(k, front, L0 * 0.04, L0 * 0.28, -22, -8, 74.5, 9);
  roofPlant(k, front, L0 * 0.72, L0 * 0.96, -22, -8, 74.5, 10);
  // the ground floor stands back behind the ribs: stone, doors in the middle bays
  const core = back(ring, 4.2), hall = facing(k, core, 1, 0);
  for (const f of k.faces(core)) {
    if (f.n[0] > 0.9) continue;
    storeys(f, 0, f.len, 0, 1, y0, 0.9, rgb(58, 70, 80), L(rgb(120, 114, 106), 1.2, 0.9), { m: 'stone', pane: 2 });
  }
  const H = hall.len;
  for (const [a, b] of [[0, H * 0.36], [H * 0.64, H]]) storeys(hall, a, b, 0, 1, y0, 1.1, rgb(58, 70, 80), L(rgb(128, 122, 112), 1.2, 1.1), { m: 'stone', pane: 2.2 });
  fitOut(k, hall, H * 0.36, H * 0.64, 0.15, 5.4, 0, ['lobby'], 209);
  hall.box('stone', H * 0.36, H * 0.64, 5.4, y0, -0.2, 0.05, L(rgb(128, 122, 112), 1.2, 0));
  doors(k, hall, H * 0.46, 4, 0.15, 0.02);
  k.cap('stone', ring, y0, L(rgb(142, 136, 126), 2.6, 2.6), true);
  k.cap('stone', ring, 0.13, L(rgb(150, 146, 138), 0.9, 0.9));
  // the porch over the doors
  front.box('stone', L0 * 0.41, L0 * 0.59, 4.3, 5.1, -3, 0.04, L(st, 2.4, 0), true);
  front.letters('gov', L0 * 0.5, 4.43, 0.5, { col: rgb(74, 62, 44), side: rgb(60, 50, 36), d: 0.05, t: 0.06, day: 0, night: 0.3 });
}

/**
 * The ministry's tower (사직로8길 60), 90.5 m: pale stone with square windows, eleven to a side 3.22 m apart, storeys of 4.07 m;
 * strips of blue glass where the corners would be; over the sixteenth a crown set in, its middle three bays open, under a thin lid.
 */
export function govTower(k: Kit) {
  const ring: V2[] = [[4391.0, -1775.15], [4348.15, -1774.05], [4347.15, -1816.6], [4389.5, -1816.95]];
  const st = rgb(174, 169, 156), S = L(st, 1.61, 1.36), blue = rgb(82, 112, 130), win = rgb(82, 98, 106), fh = 4.07, T = 90.5;
  const C = 2.55, y0 = 23.4 - 4 * fh;
  for (const f of k.faces(ring)) {
    const W = f.len, p = (W - 2 * C - 2.2) / 10, u = C + 1.1 - 1.03, east = f.n[0] > 0.9;
    // the strips of glass at both ends, a hand behind the stone
    for (const [a, b] of [[0, C], [W - C, W]]) {
      f.glass(a, b, 8, 74.3, -0.35, { nu: 2, nv: 33, col: blue, line: 0.03, use: 0 });
      f.rect('stone', a, b, 0, 8, -0.35, S);
      f.rect('stone', a, b, 74.3, 76.2, 0, S);
    }
    cheek(f, 'stone', C, 0, 74.3, -0.35, 0, 1, S);
    cheek(f, 'stone', W - C, 0, 74.3, -0.35, 0, -1, S);
    // seventeen rows of windows; the lowest five storeys of the middle are one tall sheet of glass
    const a = u + 4 * p - 0.5, b = u + 6 * p + 2.55, low = y0 + 5 * fh - 0.7;
    punched(k, f, C, W - C, 5.6, y0, { n: 0, u: 0, pitch: 1, w: 0, rows: 0, y: 0, fh: 1, h: 0, depth: 0, wall: S, glass: win });
    for (const [q0, q1, i0, i1] of [[C, a, 0, 4], [b, W - C, 7, 11]]) {
      punched(k, f, q0, q1, y0, low, { n: i1 - i0, u: u + i0 * p, pitch: p, w: 2.06, rows: 5, y: y0 + 0.1, fh, h: 2.32, depth: 0.42, wall: S, glass: win });
    }
    f.glass(a, b, y0, low, -0.5, { nu: 6, nv: 15, col: rgb(82, 112, 124), line: 0.035, use: 0 });
    for (const [q, s] of [[a, 1], [b, -1]] as const) cheek(f, 'stone', q, y0, low, -0.5, 0, s === 1 ? -1 : 1, S);
    punched(k, f, C, W - C, low, 76.2, { n: 11, u, pitch: p, w: 2.06, rows: 12, y: y0 + 5 * fh + 0.1, fh, h: 2.32, depth: 0.42, wall: S, glass: win });
    // the pale sash in each window that opens, and a rail
    k.detail(() => {
      for (let j = 0; j < 12; j++) for (let i = 0; i < 11; i++) {
        const c = u + i * p + 0.62, y = y0 + (5 + j) * fh + 0.35;
        f.frame({ u0: c, u1: c + 0.85, y0: y, y1: y + 1.5 }, -0.42, 0.06, 0.05, L(rgb(196, 198, 196)));
      }
    });
    // the foot: granite, a glazed hall in the middle under a flat roof
    const g = L(rgb(146, 140, 130), 1.5, 0.9);
    f.wall('stone', C, W - C, 0, 5.6, [{ u0: a - 3, u1: b + 3, y0: 0.15, y1: 4.8 }], g, 0.06);
    if (east || f.n[1] < -0.9) {
      fitOut(k, f, a - 3, b + 3, 0.15, 4.8, -0.6, ['lobby'], 60);
      doors(k, f, (a + b) / 2 - 4.2, 4, 0.15, -0.56);
      f.box('metal', a - 4, b + 4, 4.9, 5.4, 0, 4.2, L(rgb(170, 172, 170), 1.4, 0), true);
      for (const c of [a - 3.4, b + 3.4]) { const q = f.xz(c, 3.8); k.tube('stone', q[0], q[1], 0.28, 0, 4.9, g, 14); }
    } else storeys(f, a - 3, b + 3, 0.15, 1, 4.65, 0.4, win, g, { d: -0.4, m: 'stone' });
  }
  // the crown: 1 m in, its windows tall, its middle a dark porch three bays wide
  const cr = back(ring, 0.75);
  for (const f of k.faces(cr)) {
    const W = f.len, p = (W - 7.3) / 10 * 1.0, u = 3.65 - 1.03, a = u + 4 * p - 0.55, b = u + 6 * p + 2.6;
    const holes: Hole[] = [];
    for (let i = 0; i < 11; i++) if (i < 4 || i > 6) holes.push({ u0: u + i * p, u1: u + i * p + 2.06, y0: 77.1, y1: 80 }, { u0: u + i * p, u1: u + i * p + 2.06, y0: 82.4, y1: 87.5 });
    holes.push({ u0: a, u1: b, y0: 77, y1: T - 0.6 }, { u0: 0, u1: 2.0, y0: 81, y1: T - 0.6 }, { u0: W - 2.0, u1: W, y0: 81, y1: T - 0.6 });
    f.wall('stone', 0, W, 76.2, T - 0.6, holes, S);
    for (const h of holes) {
      f.reveal('stone', h, 0.6, L(shade(st, 0.75)));
      const top = h.y0 > 82 || h.u1 - h.u0 > 3 || h.u1 - h.u0 < 2.05;
      f.rect('metal', h.u0, h.u1, h.y0, h.y1, -0.6, L(top ? rgb(62, 82, 88) : win, 0.7, top ? 2 : 0));
    }
    // struts up to the lid at the corners
    k.detail(() => { for (const [s, e] of [[1.9, -1.2], [W - 1.9, W + 1.2]]) k.bar('metal', f.at(s, 82, -0.2), f.at(e, T - 0.5, 0.9), 0.16, 0.16, L(rgb(190, 190, 184))); });
  }
  k.cap('stone', ring, 76.2, S, false, [cr]);
  const lid = back(ring, -0.6);
  k.block('metal', lid, T - 0.6, T, L(rgb(176, 178, 176)), true);
  k.cap('conc', back(ring, 1), T + 0.02, DECK);
  const f = facing(k, ring, 1, 0);
  k.detail(() => { const p = f.xz(33.8, -3); k.tube('metal', p[0], p[1], 0.12, T, T + 4, L(rgb(196, 196, 192)), 6); });
  roofPlant(k, f, 5, 36, -30, -14, T, 60, 2.6);
  f.letters('gov2', 32.7, 88.3, 0.95, { col: rgb(92, 96, 100), side: rgb(70, 72, 76), d: -0.7, t: 0.1, day: 0, night: 0.8 });
  flagpole(k, f, 12, 7, 14);
}

/**
 * The museum (세종대로 198): storeys of pale channel glass between steel ledges, a screen 54 m long and 9.5 m tall across the
 * front from 12.3 m up, a gate under its left end with stairs running through; the top floor set back from the left. 28.2 m tall
 * (the map says 32.7).
 */
export function museum(k: Kit) {
  const ring: V2[] = [[4604.65, -1870.35], [4628.15, -1870.85], [4629.9, -1810.85], [4606.05, -1810.35]];
  const f = facing(k, ring, -1, 0), W = f.len, w = L(rgb(172, 176, 168), 0.62, 0), ledge = L(rgb(150, 158, 160)), hall = L(rgb(150, 142, 128), 1.4, 1.4), gl = rgb(92, 128, 140);
  const D = -1.0, Y = [5.75, 9.0, 12.2, 15.3, 18.65, 21.95, 25.1];
  const body = f.part(0, W, D), south = facing(k, ring, 0, 1), north = facing(k, ring, 0, -1), east = facing(k, ring, 1, 0);
  const G0 = 0.9, G1 = 13.2;
  // the walls over the ground floor
  body.wall('metal', G0, W, 5.75, 25.1, [{ u0: G0, u1: G1, y0: 5.7, y1: 11.2 }, { u0: 13.1, u1: 47.8, y0: 22.4, y1: 24.7 }], w);
  body.glass(13.1, 47.8, 22.4, 24.7, -0.7, { nu: 36, nv: 2, col: rgb(62, 92, 106), line: 0.03, use: 0 });
  fins(body, 'metal', 13.1, 37, 0.94, 0.09, 22.4, 24.7, -0.7, 0.12, L(rgb(206, 208, 204)));
  for (const y of Y) body.box('metal', y < 12 ? G1 - 0.4 : 0.6, W + 0.5, y - 0.14, y + 0.1, 0, 0.75, ledge, true);
  body.box('metal', 0.7, W + 0.5, 25.1, 26.1, -2.5, 0.75, L(rgb(178, 184, 184), 3, 0), true);
  // the ends and the back: the same storeys, round the corner
  for (const g of [south, north, east]) {
    const s = g === south, n = g.len;
    g.rect('metal', 0, n, 5.75, 25.1, -0.5, w);
    storeys(g, 0, n, 0, 1, 5.75, s ? 1.2 : 0.8, rgb(66, 84, 92), L(rgb(168, 164, 154), 1.2, 0.6), { m: 'stone', d: -0.6, pane: 1.8 });
    for (const y of Y) g.box('metal', 0, n, y - 0.14, y + 0.1, -0.5, 0.25, ledge, true);
  }
  // a shaft of glass on the south end, as high as the top floor, and a glass box beside it
  south.box('metal', 9.2, 15.6, 0, 28.1, -0.6, 0.2, L(rgb(168, 178, 178)), true);
  south.glass(9.2, 15.6, 0.3, 27.8, 0.22, { nu: 6, nv: 10, col: rgb(126, 158, 162), line: 0.04, use: 0 });
  south.glass(15.7, 22.8, 9.2, 15.2, -0.44, { nu: 6, nv: 2, col: rgb(84, 120, 132), line: 0.03, use: 0 });
  k.cap('conc', back(ring, 0.5), 25.6, DECK);
  // the top floor
  const top = strip(f, 23.6, W - 0.2, -21, -2.4);
  for (const g of k.faces(top)) {
    if (g.n[0] < -0.9) {
      g.rect('metal', 0, g.len, 25.6, 28, 0, L(rgb(150, 156, 154), 1.2, 0));
      g.glass(1.2, 25.4, 26.5, 27.7, 0.03, { nu: 22, nv: 1, col: rgb(78, 98, 104), line: 0.05, use: 0 });
    } else g.rect('metal', 0, g.len, 25.6, 28, 0, w);
    g.box('metal', -0.5, g.len + 0.5, 27.9, 28.2, -0.4, 0.8, ledge, true);
  }
  k.cap('conc', top, 28.05, DECK);
  k.detail(() => {
    // the panels on the roof, tipped to the south
    for (const [a, b] of [[25, 27], [28.6, 30.6], [48.4, 50.4], [52, 54], [55.6, 57.6]]) for (const d of [-6, -10, -14]) {
      k.quad('metal', f.at(a, 28.9, d), f.at(b, 28.35, d), f.at(b, 28.35, d - 3), f.at(a, 28.9, d - 3), L(rgb(38, 46, 66), 0.5, 0.5));
      k.quad('metal', f.at(b, 28.35, d), f.at(a, 28.9, d), f.at(a, 28.06, d), f.at(b, 28.06, d), L(STEEL));
    }
    f.wire('metal', [[1.4, 27.1, D - 0.4], [23.4, 27.1, D - 0.4]], 0.05, L(STEEL));
    for (let u = 1.4; u < 23.5; u += 1.6) f.box('metal', u - 0.02, u + 0.02, 26.1, 27.1, D - 0.42, D - 0.38, L(STEEL));
  });
  roofPlant(k, f, 4, 22, -20, -8, 25.6, 198, 2.2);
  // ---- the screen
  f.box('metal', 0, 53.9, 12.35, 21.85, D + 0.05, 0, L(rgb(46, 44, 50)), true);
  f.frame({ u0: 0, u1: 53.9, y0: 12.35, y1: 21.85 }, 0, 0.12, 0.05, L(rgb(120, 118, 128)));
  f.pic('scr_moon', 0.12, 53.78, 12.47, 21.73, 0.02, 0.2, 0, 'sign');
  // ---- the gate: a passage 11 m high, piers, broad stairs up to a court
  f.box('stone', 1.0, 3.3, 0, 6.7, -0.8, 0.2, L(rgb(176, 174, 164), 1.15, 1.1), true);
  const dk = rgb(112, 106, 96);
  k.quad('metal', f.at(G1, 11.2, D), f.at(G0, 11.2, D), f.at(G0, 11.2, -22), f.at(G1, 11.2, -22), L(shade(dk, 0.7), 1.2, 1.2));
  cheek(body, 'stone', G0, 0, 11.2, -21, 0, -1, hall);
  cheek(body, 'stone', G1, 0, 11.2, -21, 0, 1, hall);
  f.rect('metal', G0, G1, 0, 11.2, -22, L(rgb(52, 56, 58), 1.2, 3));
  for (let i = 0; i < 12; i++) f.box('stone', 3.4, G1, i * 0.17, (i + 1) * 0.17, -21, -7 - i * 0.34, L(rgb(160, 150, 132), 1.2, 0));
  for (const [u, d] of [[2.6, -5], [7.8, -1.6], [7.8, -9], [10.6, -14]]) f.box('conc', u - 0.45, u + 0.45, 0, 11.2, d - 0.9, d, L(rgb(196, 195, 188)));
  k.detail(() => {
    // the banners hung in it, and the lamps in its ceiling
    f.box('metal', 9.7, 10.6, 3, 11, -3.1, -3.06, L(rgb(196, 192, 180)), true);
    f.box('metal', 11.7, 12.4, 4.2, 11, -4.1, -4.06, L(rgb(150, 164, 160)), true);
    for (let d = -3; d > -20; d -= 3) for (const u of [4.8, 9.6]) f.box('lamp', u, u + 0.9, 11.12, 11.18, d - 0.2, d, L(rgb(240, 228, 200)), true);
  });
  // ---- the ground floor beside it: a blank wall with posters and a sheet of glass, then the doors under a flat roof
  const wall = L(rgb(186, 184, 174), 1.2, 1.1);
  body.wall('stone', G1, 31.2, 0, 5.75, [{ u0: 19.7, u1: 23.6, y0: 0.3, y1: 4.9 }], wall);
  fitOut(k, body, 19.7, 23.6, 0.3, 4.9, -0.2, ['books'], 5);
  body.reveal('stone', { u0: 19.7, u1: 23.6, y0: 0.3, y1: 4.9 }, 0.2, wall);
  k.detail(() => {
    body.box('metal', 14.6, 16.8, 0.4, 4.6, 0.02, 0.08, L(rgb(70, 74, 82)));
    body.pic('ban_a', 14.65, 16.75, 0.45, 4.55, 0.09, 0, 0, 'sign');
    body.box('metal', 17.2, 19.1, 0.2, 5.4, 0.02, 0.08, L(rgb(170, 170, 164)));
    body.pic('ban_b', 17.25, 19.05, 0.25, 5.35, 0.09, 0, 0, 'sign');
  });
  const inn = f.part(31.2, W, -4.2);
  cheek(f, 'stone', 31.2, 0, 5.75, -4.2, D, -1, wall);
  k.quad('metal', f.at(W, 5.62, D), f.at(31.2, 5.62, D), f.at(31.2, 5.62, -4.3), f.at(W, 5.62, -4.3), L(rgb(150, 150, 146), 1.2, 1.2));
  fitOut(k, inn, 0, 22.4, 0.15, 3.1, 0, ['lobby', 'books'], 198);
  inn.glass(0, 22.4, 3.4, 5.62, 0, { nu: 14, nv: 1, col: rgb(48, 60, 66), line: 0.05, use: 2 });
  inn.box('metal', 0, 22.4, 3.1, 3.4, 0, 0.08, L(DARK));
  inn.rect('stone', 22.4, inn.len, 0, 5.75, 0, wall);
  doors(k, inn, 6.5, 3, 0.15, 0.02);
  f.box('metal', 32, 50.5, 3.1, 3.42, -4.2, 0.9, L(rgb(200, 202, 198), 1.6, 0), true);
  for (const u of [41.6, 47.6, 53.4]) f.box('conc', u - 0.42, u + 0.42, 0, 5.62, -1.9, -1.1, L(rgb(200, 199, 192)));
  k.detail(() => { for (let u = 26; u < 38; u += 1.95) f.box('conc', u, u + 0.24, 0, 1.45, 1.7, 1.94, L(rgb(196, 194, 188))); });
  k.cap('stone', ring, 0.12, L(rgb(170, 166, 156), 0.9, 0.9));
  bed(k, f, 13.8, 24.5, 0.2, 1.2, 21);
  // the name, small letters on a rail before the top band
  k.detail(() => {
    f.box('metal', 44, 56.8, 25.32, 25.4, -0.4, -0.32, L(rgb(90, 96, 100)));
    f.letters('museum', 54.2, 25.6, 0.72, { col: rgb(78, 86, 98), side: rgb(50, 56, 64), d: -0.32, t: 0.1, day: 0, night: 0.9 });
    f.letters('museum_en', 46.9, 25.45, 0.36, { col: rgb(78, 86, 98), side: rgb(50, 56, 64), d: -0.32, t: 0.06, day: 0, night: 0.9 });
  });
  flagpole(k, f, 29.9, 5.5, 18.9);
}

/**
 * The foreign mission beside it: eight storeys of 1961, ten bays of 5.96 m between slim columns, deep ledges with a pale parapet
 * and a band of steel windows over it, a screen of pierced blocks up the fourth bay. 27.4 m, storeys 3.39 m.
 */
export function mission(k: Kit) {
  const ring: V2[] = [[4606.65, -1788.4], [4629.75, -1788.75], [4630.95, -1729.25], [4608.05, -1728.8]];
  const pale = rgb(168, 170, 164), P = L(pale), C = L(rgb(150, 150, 142)), glass = rgb(66, 98, 110), fh = 3.39, T = 27.4, y0 = T - 7 * fh - 0.45;
  const R = rng(61);
  for (const f of k.faces(ring)) {
    const long = f.len > 40, front = f.n[0] < -0.9, n = long ? 10 : 4, p = f.len / n;
    storeys(f, 0, f.len, 0, 1, y0, 1.2, rgb(70, 88, 94), C, { d: -1.2, pane: 1.5, m: 'conc' });
    for (let j = 0; j < 7; j++) {
      const y = y0 + j * fh;
      // slab edge, parapet behind it, windows further in
      f.box('conc', -0.3, f.len + 0.3, y - 0.24, y + 0.06, -1.25, 0.32, L(rgb(178, 179, 172)), true);
      f.rect('conc', 0, f.len, y + 0.06, y + 1.36, -0.62, P);
      k.quad('conc', f.at(0, y + 1.36, -0.62), f.at(f.len, y + 1.36, -0.62), f.at(f.len, y + 1.36, -0.95), f.at(0, y + 1.36, -0.95), P);
      for (let i = 0; i < n; i++) {
        if (front && i === 3) continue;
        const blind = R();
        f.glass(i * p + 0.2, (i + 1) * p - 0.2, y + 1.36, y + fh - 0.24, -0.94, { nu: 6, nv: 3, col: blind > 0.6 ? rgb(108, 142, 150) : blind > 0.28 ? glass : rgb(42, 54, 60), line: 0.03, dark: false, use: 0 });
      }
    }
    for (let i = 0; i <= n; i++) {
      const u = Math.min(Math.max(i * p, 0.22), f.len - 0.22);
      f.box('conc', u - 0.22, u + 0.22, 0, T - 0.3, -1.25, 0.1, C);
    }
    f.box('conc', -0.5, f.len + 0.5, T - 0.3, T + 0.12, -1.3, 0.6, L(rgb(200, 201, 194)), true);
    k.detail(() => {
      // machines on the ledges, as many as the offices behind them
      for (let j = 0; j < 7; j++) for (let i = 0; i < n; i++) {
        if (front && i === 3) continue;
        const m = R() < 0.55 ? 0 : R() < 0.6 ? 1 : 3;
        for (let q = 0; q < m; q++) {
          const u = i * p + 0.8 + R() * 0.6 + q * 1.15, y = y0 + j * fh + 0.06;
          f.box('metal', u, u + 0.9, y + 0.04, y + 0.68, -0.4, -0.02, L(rgb(204, 205, 200)));
          const c = f.at(u + 0.34, y + 0.36, -0.01), o: [number, number][] = Array.from({ length: 10 }, (_, a) => [u + 0.34 + Math.cos(a * 0.628) * 0.24, y + 0.36 + Math.sin(a * 0.628) * 0.24]);
          void c;
          f.plate('metal', o, -0.02, -0.01, L(rgb(70, 74, 76)));
        }
      }
      f.wire('metal', [[0, T + 1.0, 0.3], [f.len, T + 1.0, 0.3]], 0.05, L(STEEL));
      for (let u = 0.3; u < f.len; u += 1.9) f.box('metal', u - 0.02, u + 0.02, T + 0.1, T + 1.0, 0.28, 0.32, L(STEEL));
    });
    if (front) {
      // the pierced screen: courses of short uprights and lying blocks before a dark wall
      const a = 3 * p + 0.15, b = 4 * p - 0.15, s = 0.62;
      f.rect('conc', a, b, y0, T - 0.3, -0.62, L(rgb(70, 72, 70)));
      f.rect('conc', a, b, 0, y0 + 3.2, 0.12, C);
      k.detail(() => {
        const o: [number, number][] = Array.from({ length: 16 }, (_, i) => [(a + b) / 2 + Math.cos(i * 0.3927) * 0.62, y0 + 1.5 + Math.sin(i * 0.3927) * 0.62]);
        f.plate('metal', o, 0.12, 0.17, L(rgb(44, 42, 44)));
      });
      for (let y = y0 + 3.2, j = 0; y < T - 0.7; y += s, j++) {
        f.box('conc', a, b, y, y + 0.13, -0.5, 0.12, C);
        for (let u = a, i = 0; u < b - 0.1; u += s, i++) {
          f.box('conc', u, u + 0.13, y, y + s, -0.5, 0.12, C);
          if ((i + j) % 2) f.box('conc', u, u + s, y + 0.3, y + 0.42, -0.5, 0.1, C);
          else f.box('conc', u + 0.3, u + 0.42, y, y + s, -0.5, 0.1, C);
        }
      }
    }
  }
  k.cap('conc', ring, T + 0.1, DECK);
  const f = facing(k, ring, -1, 0);
  // on the roof: the lift house with its mast, a low block, a dish
  f.box('conc', 22.2, 31.8, T, T + 2.9, -13, -5, L(rgb(174, 172, 164)), true);
  f.box('conc', 31.8, 35.4, T, T + 2.6, -11, -6, L(rgb(160, 160, 154)), true);
  f.box('conc', 14.8, 20, T, T + 1.0, -9, -4, L(rgb(190, 190, 184)), true);
  k.detail(() => {
    ball(k, 'metal', f.at(7.6, T + 1.4, -4), 1.15, L(rgb(66, 74, 82)), 12, 0.95);
    for (const [u, h] of [[2.6, 2.2], [5.4, 1.4], [9.8, 3.2], [22.9, 4.6], [35.6, 2.1], [42, 3.6], [53.8, 5.2]]) f.box('metal', u - 0.05, u + 0.05, T, T + h, -3.1, -3, L(rgb(186, 186, 182)), true);
    for (const y of [1.2, 2.2, 3.2, 4.2]) f.box('metal', 22.5, 23.3, T + y, T + y + 0.4, -3.3, -2.8, L(rgb(206, 206, 202)), true);
  });
  roofPlant(k, f, 38, 58, -19, -10, T + 0.1, 61, 2.4);
}

/** A curtain wall as the telephone company's old building wears since 2025: rows of glass, a pale panel at each column. */
function clad(k: Kit, f: Face, rows: [number, number][], cols: number[], seed: number, o: { from?: number; to?: number; skip?: (u: number, y: number) => boolean; dark?: boolean } = {}) {
  const R = rng(seed), a0 = o.from ?? 0, b0 = o.to ?? f.len, teal = rgb(134, 172, 168), navy = rgb(52, 74, 94), mid = rgb(92, 128, 138), sp = o.dark ? L(rgb(92, 106, 106), 1.2, 0) : L(rgb(150, 162, 160), 1.2, 0);
  const C = [a0, ...cols.filter((c) => c > a0 + 0.6 && c < b0 - 0.6), b0];
  rows.forEach(([y0, y1], j) => {
    const up = rows[j + 1]?.[0] ?? y1 + 1.3;
    for (let i = 0; i + 1 < C.length; i++) {
      const a = C[i], b = C[i + 1];
      if (o.skip?.((a + b) / 2, (y0 + y1) / 2)) continue;
      const g = i ? 0.95 : 0, m = R();
      if (g) f.glass(a, a + g, y0, y1, 0, { nu: 1, nv: 1, col: rgb(196, 208, 200), line: 0.03, use: 4 });
      // clear, half drawn, or the blinds down, storey by storey much alike
      const c = o.dark ? (m > 0.7 ? mid : rgb(44, 60, 66)) : m > 0.66 ? teal : m > 0.36 ? mid : navy, n = Math.max(1, Math.round((b - a - g) / 1.2));
      const cut = m > 0.36 && m < 0.8 && !o.dark ? y0 + (y1 - y0) * 0.3 : y0;
      if (cut > y0) f.glass(a + g, b, y0, cut, 0, { nu: n, nv: 1, col: navy, line: 0.03, use: 0 });
      f.glass(a + g, b, cut, y1, 0, { nu: n, nv: 1, col: c, line: 0.03, dark: false, use: 0 });
    }
    for (let i = 0; i + 1 < C.length; i++) if (!o.skip?.((C[i] + C[i + 1]) / 2, (y0 + y1) / 2)) f.box('metal', C[i], C[i + 1], y1, up, 0, 0.07, sp);
  });
}

/**
 * The telephone company's west building (세종대로 178), as it came out of its rebuilding in 2025: fifteen storeys of green-grey
 * glass, two screens on it (one bent round the south corner), a plinth of ribbed glass two storeys high over shops, the south end
 * in three slices. Heights and bays from the press picture of September 2025 laid flat, checked on the bare frame of 2023.
 */
export function phoneWest(k: Kit) {
  const f = new Face(k, [4602.45, -1687.2], [4603.65, -1600.6]), W = f.len, sc = W / 82.66, D1 = -18;
  const ring: V2[] = [[4602.5, -1687.2], [4639.7, -1687.6], [4640.9, -1601], [4603.65, -1600.6]];
  const cols = [4.0, 13, 18.5, 24.3, 30.3, 36, 42, 47.5, 53.5, 59, 64.7, 70.4, 78.6].map((u) => u * sc);
  const up: [number, number][] = [[34.5, 37], [38, 40.75], [41.8, 44.5], [45.6, 48.3], [49.5, 52.3], [53.3, 56.1], [57.05, 59.85], [60.9, 63.7]];
  const low: [number, number][] = [[16.4, 19.2], [20.8, 23.7], [25.3, 28.1], [29.8, 32.7]];
  const main = strip(f, 0, W, D1, 0), rows = [...low, ...up], Sa = 29.2 * sc, Sb = 52 * sc;
  clad(k, f, rows, cols, 178, { skip: (u, y) => y < 33 && (u < Sa || u > Sb) });
  f.rect('metal', 0, W, 14.9, 16.4, 0, L(rgb(110, 122, 120), 1.2, 0));
  f.glass(0, W, 12.0, 14.9, -0.3, { nu: 72, nv: 1, col: rgb(56, 80, 80), line: 0.03, use: 0 });
  // thin white blades down the upper storeys, a railing of the same over the roof
  k.detail(() => fins(f, 'metal', 0.05, 73, (W - 0.12) / 72, 0.06, 34.4, 65.4, 0, 0.32, L(rgb(214, 217, 214))));
  const crown = (g: Face, y: number) => {
    g.box('metal', 0, g.len, y - 0.25, y, -0.9, 0.3, L(rgb(214, 216, 212)), true);
    k.detail(() => { for (let u = 0.3; u < g.len; u += 1.2) g.box('metal', u, u + 0.16, y - 1.6, y - 0.2, -0.4, 0.28, L(rgb(206, 208, 204))); });
  };
  crown(f, 67);
  k.cap('conc', main, 65.5, DECK);
  // the south end: the main slice, dark glass that mirrors the insurer's tower; a slot; the rear slice, lower
  const s = new Face(k, f.xz(W, 0), f.xz(W, D1)), n0 = new Face(k, f.xz(0, D1), f.xz(0, 0));
  for (const g of [s, n0]) {
    const o = g === n0;
    if (o) clad(k, g, rows, [5.9, 11.8], 12, { dark: false });
    else {
      g.glass(0, g.len, 14.9, 65.5, 0, { nu: 13, nv: 27, col: rgb(44, 48, 50), line: 0.05, use: 0 });
      k.detail(() => { for (let y = 34.4; y < 65; y += 0.95) g.box('metal', 0, g.len, y, y + 0.1, 0, 0.16, L(rgb(70, 66, 60))); });
    }
    if (o) g.rect('metal', 0, g.len, 12, 16.4, 0, L(rgb(110, 122, 120), 1.2, 0));
    else g.glass(0, g.len, 12, 14.9, 0, { nu: 13, nv: 1, col: rgb(56, 80, 80), line: 0.03 });
    crown(g, 67);
  }
  const slot = strip(f, 1.5, W - 1.5, -26, D1), rear = strip(f, 0, W, -37.2, -26);
  for (const g of k.faces(slot)) g.rect('metal', 0, g.len, 0, 68.6, 0, L(rgb(46, 50, 54), 1.6, 4));
  k.cap('conc', slot, 68.6, DECK);
  for (const g of k.faces(rear)) {
    const c = Array.from({ length: Math.floor(g.len / 5.9) }, (_, i) => (i + 1) * 5.9);
    clad(k, g, [[4, 6.6] as [number, number], [8.2, 10.6], [12, 14.6], ...rows.filter((r) => r[0] < 57)], c, 90 + Math.round(g.len), { dark: true });
    g.rect('metal', 0, g.len, 0, 4, 0, L(rgb(108, 116, 114), 1.2, 0));
    if (g.len < 20) g.box('metal', g.n[1] > 0 ? 0 : g.len - 1.1, g.n[1] > 0 ? 1.1 : g.len, 0, 59.5, 0, 0.35, L(rgb(178, 190, 184), 0, 3.8), true);
    crown(g, 59.6);
  }
  k.cap('conc', rear, 58.4, DECK);
  // ---- the screens
  const scr = (g: Face, a: number, b: number, id: string, d = 0.95) => {
    g.pic(id, a, b, 14.95, 33.2, d + 0.02, 0.2, 0, 'sign');
    g.box('metal', a, b, 33.2, 34.0, -0.1, d + 0.05, L(rgb(30, 32, 36)), true);
    g.box('metal', a, b, 34.05, 34.35, -0.1, d + 0.5, L(rgb(120, 126, 128)), true);
  };
  const BX = L(rgb(40, 42, 48));
  f.box('metal', 0, Sa, 14.9, 34, 0, 0.95, BX, true);
  scr(f, 0.05, Sa - 0.2, 'scr_wave');
  f.box('metal', Sb, W + 0.95, 14.9, 34, 0, 0.95, BX, true);
  s.box('metal', -0.95, 5.2, 14.9, 34, 0, 0.95, BX, true);
  scr(f, Sb + 0.05, W + 0.95, 'scr_city');
  s.box('metal', -0.93, 5.2, 14.95, 33.2, 0.95, 0.98, L(rgb(206, 208, 212), 0, 0));
  s.letters('qt_say', 2.4, 27.6, 1.1, { col: rgb(52, 54, 60), d: 0.98, t: 0.03, day: 0, night: 0.2 });
  s.letters('qt_say2', 2.4, 25.6, 1.1, { col: rgb(52, 54, 60), d: 0.98, t: 0.03, day: 0, night: 0.2 });
  // ---- the plinth: two bands of ribbed glass, a floor of wide windows between them, brick and glass at the pavement
  const PO = 1.05, rib = L(rgb(138, 150, 146), 0.42, 0);
  const plinth = (g: Face, a: number, b: number) => {
    for (const [y0, y1] of [[4.95, 7.35], [10.1, 12.0]]) g.box('metal', a, b, y0, y1, -0.5, PO, rib, true);
    fitOut(k, g.part(a, b, PO - 0.4), 0, b - a, 7.35, 10.1, 0, ['cafe', 'office', 'lobby'], 22);
    fins(g, 'metal', a + 0.2, Math.floor((b - a) / 1.2), 1.2, 0.07, 7.35, 10.1, PO - 0.4, PO - 0.05, L(rgb(166, 174, 170)));
  };
  plinth(f, 0, W);
  plinth(s, -PO + 0.02, 13.5);
  k.cap('conc', strip(f, 0, W, -0.6, PO), 12.02, DECK);
  const g = f.part(0, W, PO - 1.6), white = L(rgb(204, 204, 196)), brick = L(rgb(112, 76, 60), 0.21, 0.07, 2);
  const shop = (a: number, b: number, t: ('cafe' | 'lobby' | 'office' | 'beauty')[], seed: number) => fitOut(k, g, a, b, 0.12, 4.6, 0, t, seed);
  g.box('metal', 0, W, 4.6, 4.95, -0.2, 0.2, L(DARK));
  shop(0, 14, ['lobby'], 1);
  for (let i = 0; i < 6; i++) {
    const a = 20 * sc + i * 5.75, b = a + 5.75;
    g.box('brick', a + 0.6, b, 0, 4.6, -0.3, 0, brick);
    g.box('conc', a, a + 0.6, 0, 4.6, -0.3, 0.12, white);
    const h = { u0: a + 2, u1: a + 4.2, y0: 0.12, y1: 3.1 };
    g.rect('metal', h.u0, h.u1, h.y0, h.y1, 0.01, L(BLACK));
    g.glass(h.u0 + 0.1, h.u1 - 0.1, 0.2, 3, 0.03, { nu: 2, nv: 1, col: rgb(92, 96, 92), line: 0.05, use: 2 });
    k.detail(() => g.frame(h, 0.02, 0.08, 0.08, L(DARK)));
  }
  shop(14, 20 * sc, ['cafe'], 2);
  shop(20 * sc + 34.5, W - 14, ['cafe', 'beauty', 'lobby'], 3);
  shop(W - 14, W - 0.4, ['lobby'], 4);
  doors(k, g, 40 * sc + 14, 3, 0.12, 0.03);
  g.letters('qt', 72 * sc, 5.65, 0.9, { col: rgb(236, 238, 238), d: PO - 0.55 + 1.12, t: 0.08, day: 0.05, night: 1 });
  const sg = s.part(0, 13.5, PO - 1.4);
  fitOut(k, sg, 0, 13.5, 0.12, 4.6, 0, ['lobby', 'cafe'], 9);
  k.cap('stone', strip(f, 0, W, -26, PO), 0.11, L(rgb(168, 166, 160), 0.9, 0.9));
  bed(k, f, 46 * sc, 53 * sc, 2.2, 3.2, 3);
  bed(k, f, 58 * sc, 70 * sc, 2.2, 3.2, 4);
  // its name at the top right corner, and on the end
  f.box('metal', W - 11.5, W - 2.2, 60.9, 64.9, 0.02, 0.36, L(rgb(58, 70, 84), 1.2, 0));
  f.letters('qt', W - 5.2, 61.5, 2.5, { col: rgb(226, 228, 228), side: rgb(120, 124, 126), d: 0.38, t: 0.2, day: 0.1, night: 1.2 });
  f.box('face', W - 5.4, W - 3.2, 64.25, 64.55, 0.4, 0.56, G(rgb(190, 44, 44), 0.05, 1.1));
  roofPlant(k, f, 8, 34, -15, -3, 65.5, 178, 1.4);
  roofPlant(k, f, 40, 74, -15, -3, 65.5, 179, 1.4);
}

/**
 * Its east building (종로3길 33) behind: a sheer tower of glass whose storeys show as thin lines, blinds down here and there, its
 * short ends in grey metal mesh, all of it lifted 13 m off the ground on slim columns; over the roof garden a thin slab that
 * reaches out on every side. 110 m on the map.
 */
export function phoneEast(k: Kit) {
  const ring: V2[] = [[4691.95, -1650.6], [4730.4, -1651.0], [4731, -1600.2], [4692.65, -1600]];
  const T = 104, y0 = 15.2, fh = 4.22, n = 21, R = rng(33), sky = rgb(150, 168, 180), pale = rgb(190, 198, 198), deep = rgb(118, 140, 154);
  const east = facing(k, ring, 1, 0), west = facing(k, ring, -1, 0);
  for (const f of k.faces(ring)) {
    if (Math.abs(f.n[0]) > 0.9) {
      for (let i = 0; i < n; i++) {
        const y = y0 + i * fh;
        // storeys of tall panes: long runs alike, odd ones with the blinds up
        for (let u = 0; u < f.len - 0.1; ) {
          const w = Math.min(f.len - u, 4.5 * (1 + Math.floor(R() * 4))), m = R();
          const c = m > 0.86 ? pale : m > 0.72 ? deep : sky;
          f.glass(u, u + w, y + 1.0, y + fh - 0.08, 0, { nu: Math.max(1, Math.round(w / 1.5)), nv: 1, col: c, line: 0.014, dark: false, use: 0 });
          f.glass(u, u + w, y, y + 1.0, 0, { nu: Math.max(1, Math.round(w / 1.5)), nv: 1, col: m > 0.8 ? rgb(92, 108, 120) : shade(sky, 0.92), line: 0.014, dark: false, use: 0 });
          u += w;
        }
        f.box('metal', 0, f.len, y - 0.08, y, 0, 0.1, L(rgb(176, 184, 186)));
      }
      f.glass(0, f.len, y0 + n * fh, T, 0, { nu: Math.round(f.len / 1.5), nv: 1, col: rgb(150, 170, 180), line: 0.014, dark: false, use: -1 });
    } else {
      f.rect('metal', 0, f.len, y0, T, 0, L(rgb(140, 143, 140), 4.4, fh));
      k.detail(() => { for (let y = y0; y < T; y += fh) f.box('metal', 0, f.len, y, y + 0.07, 0, 0.05, L(rgb(112, 114, 112))); });
      for (const u of [0, f.len - 0.5]) f.box('metal', u, u + 0.5, y0, T, 0, 0.12, L(rgb(180, 184, 182), 0, fh));
    }
  }
  k.cap('metal', ring, y0, L(rgb(120, 122, 120), 1.5, 1.5), true);
  k.cap('conc', ring, T - 1.2, DECK);
  // the garden and its slab
  const hut = back(ring, 5);
  for (const f of k.faces(hut)) f.glass(0, f.len, T - 1.2, T + 4.4, 0, { nu: Math.round(f.len / 2), nv: 1, col: rgb(122, 146, 156), line: 0.04, use: 0 });
  const lid = back(ring, -3.4);
  k.block('metal', lid, T + 4.4, T + 5.2, L(rgb(186, 182, 172), 2.4, 0), true, L(rgb(160, 158, 150), 2, 2));
  for (const f of [east, west]) for (let u = 3; u < f.len; u += 7.2) { const p = f.xz(u, -1); k.tube('metal', p[0], p[1], 0.18, T - 1.2, T + 4.4, L(rgb(196, 198, 196)), 8); }
  k.detail(() => { for (const f of [east, west]) for (let u = 4; u < f.len - 3; u += 1.6) { const p = f.xz(u, 0.4 - R() * 3); k.shrub(p[0], T + 5.2, p[1], 0.9 + R() * 0.7, Math.round(u * 7)); } });
  // ---- under it: the columns, a glass hall further in, a wing over the lane to the west
  for (const f of [east, west]) for (let u = 4; u < f.len; u += 8.4) { const p = f.xz(u, -2); k.tube('conc', p[0], p[1], 0.62, 0, y0, L(rgb(196, 194, 188)), 18); }
  const hall = back(ring, 5.5);
  for (const f of k.faces(hall)) {
    f.glass(0, f.len, 5.2, y0, 0, { nu: Math.round(f.len / 1.6), nv: 3, col: rgb(104, 118, 122), line: 0.035, use: 2 });
    f.box('metal', 0, f.len, 4.7, 5.2, -0.1, 0.12, L(DARK));
    fitOut(k, f, 0, f.len, 0.12, 4.7, 0, f.n[0] < -0.9 ? ['lobby', 'cafe', 'books'] : ['lobby', 'office'], 33 + Math.round(f.len));
    if (f.len > 35) doors(k, f, f.len / 2 - 3, 3, 0.12, 0.03);
  }
  const wing = [[4681.85, -1632.3], [4694, -1632.4], [4694, -1620.7], [4682.0, -1620.55]] as V2[];
  k.block('metal', wing, 5.4, 12.6, L(rgb(170, 172, 168), 1.5, 0), true, DECK);
  const wf = facing(k, wing, -1, 0);
  wf.glass(0.4, wf.len - 0.4, 6, 12.1, 0.02, { nu: 7, nv: 2, col: rgb(120, 146, 154), line: 0.04, use: 0 });
  for (const u of [1.2, wf.len - 1.2]) { const p = wf.xz(u, -1); k.tube('conc', p[0], p[1], 0.35, 0, 5.4, L(rgb(196, 194, 188)), 12); }
  k.cap('stone', ring, 0.1, L(rgb(166, 164, 158), 0.9, 0.9));
  const south = facing(k, ring, 0, 1);
  west.letters('qt', west.len - 6.2, 97.6, 3.4, { col: rgb(56, 60, 66), side: rgb(40, 42, 46), d: 0.12, t: 0.16, day: 0.02, night: 1 });
  west.box('face', west.len - 6.6, west.len - 3.6, 101.4, 101.8, 0.12, 0.3, G(rgb(190, 44, 44), 0.05, 1.1));
  void south;
  void PALE;
}
