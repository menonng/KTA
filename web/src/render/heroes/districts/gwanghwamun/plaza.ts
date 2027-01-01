// Both sides of 광화문광장: the government's old slab and its tower, the museum with the long screen, the
// embassy, the telephone company's two buildings. Every front was laid flat from a panorama taken on the
// square on 2023-12-03 (docs/districts/gwanghwamun.md): lengths are the map's, all else was read off in metres.
import type { NameId } from '../../letters';
import { Face, rgb, rng, shade, type Hole, type Kit, type RGB, type V2 } from '../../kit';
import { ball, guest } from '../../indoors';
import { fitOut } from '../../trades';
import { rail } from '../itaewon/parts';
import { coffee, gallery, jars } from '../itaewon/rooms';
import { bicycle, camera, condenser, drain } from '../ydp/fittings';
import { back, bench, BLACK, bed, bollards, bowl, cheek, cones, DARK, DECK, doors, facing, fins, flat, front, front as frontOf, G, L, lathe, notice, parlour, punched, revolver, roofPlant, soffit, STEEL, stoneFloor, storeys, strip } from './lib';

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
  const st = rgb(166, 161, 150), S = L(st, 0, 2.6), IN = L(shade(st, 0.78), 0, 2.6), band = L(rgb(36, 40, 46), 1.3, 0), glass = rgb(24, 32, 42), T = 84.5, D = -1.5;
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
      f.rect('metal', a, b, 74.5, 78, D + 0.02, L(rgb(44, 48, 52), 0.97, 0));
      k.quad('metal', f.at(b, 74.5, D), f.at(a, 74.5, D), f.at(a, 78, D), f.at(b, 78, D), L(rgb(70, 72, 72)));
      k.detail(() => f.box('metal', a, b, 75.5, 75.56, D, D + 0.1, L(rgb(120, 118, 112))));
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
  k.cap('conc', roof, 74.55, L(rgb(120, 120, 114), 1.2, 1.2));
  k.cap('stone', ring, T, S, false, [back(ring, 1.8)]);
  const east = facing(k, ring, 1, 0), L0 = east.len, grey = L(rgb(128, 122, 112), 1.2, 1.1);
  // the lift houses in the middle of the roof with their doors and louvres, what stands beside them, a mast, two dishes
  east.box('stone', L0 * 0.3, L0 * 0.7, 74.5, 80.2, -21, -9, L(shade(st, 0.8), 2, 2), true);
  roofPlant(k, east, L0 * 0.04, L0 * 0.28, -22, -8, 74.5, 9);
  roofPlant(k, east, L0 * 0.72, L0 * 0.96, -22, -8, 74.5, 10);
  k.detail(() => {
    for (let i = 0; i < 5; i++) east.box('metal', L0 * 0.34 + i * 7, L0 * 0.34 + i * 7 + 3.2, 76.2, 78.6, -9, -8.9, L(rgb(96, 102, 104), 0, 0.16));
    for (const u of [L0 * 0.32, L0 * 0.67]) east.box('metal', u, u + 1, 74.5, 76.6, -9, -8.92, L(rgb(110, 118, 120)));
    const m = east.xz(L0 * 0.5, -15);
    k.tube('metal', m[0], m[1], 0.14, 80.2, 94, L(rgb(190, 192, 190)), 8);
    for (const y of [84, 88, 91.5]) east.wire('metal', [[L0 * 0.5 - 1, y, -15], [L0 * 0.5 + 1, y, -15]], 0.05, L(STEEL)), east.wire('metal', [[L0 * 0.5, y, -16], [L0 * 0.5, y, -14]], 0.05, L(STEEL));
    for (const u of [L0 * 0.36, L0 * 0.62]) { const o = Array.from({ length: 14 }, (_, i) => [u + Math.cos(i * 0.4488) * 1.1, 82 + Math.sin(i * 0.4488) * 1.1] as V2); east.plate('metal', o, -12.1, -12, L(rgb(196, 198, 196))), east.wire('metal', [[u, 80.2, -12.3], [u, 82, -12.2], [u, 82, -11.2]], 0.07, L(STEEL)); }
  });
  // ---- the ground floor stands back behind the ribs: granite with upright windows, a hall of three rooms under the porch
  const core = back(ring, 4.2), hall = facing(k, core, 1, 0), P0 = 33.2, P1 = 50.6, h0 = P0 - 4.2, h1 = P1 - 4.2;
  const granite = (f: Face, a: number, b: number) => stoneFloor(f, a, b, y0, grey, { glass: rgb(40, 50, 58) });
  for (const f of k.faces(core)) if (f.n[0] < 0.9) granite(f, 0, f.len);
  granite(hall, 0, h0), granite(hall, h1, hall.len);
  const Z = 0.45, top = 4.5, mid = (h0 + h1) / 2;
  hall.box('stone', h0, h1, top, y0, -0.3, 0.05, grey), hall.box('stone', h0, h1, 0, Z, -0.4, 0, L(rgb(120, 116, 108), 1.2, 0));
  const R3: [number, number, Parameters<typeof parlour>[5]][] = [[h0 + 0.2, mid - 3.2, 'desk'], [mid - 3, mid + 3, 'lobby'], [mid + 3.2, h1 - 0.2, 'cakes']];
  for (const [i, [a, b, kind]] of R3.entries()) {
    parlour(k, hall, [a, b, Z, top], -0.1, 7.5, kind, 209 + i);
    hall.pane(a, b, Z, top, -0.1, 0.1, 1.1);
    front(hall, a, b, Z, top, -0.1, { doors: i === 1 ? [mid - 2.95, mid - 0.95, mid + 1.05] : [], transom: 2.5, step: 1.45, sill: i === 1 ? undefined : 0.5, col: rgb(84, 76, 62) });
    if (i) hall.box('stone', a - 0.3, a + 0.02, 0, top, -0.4, 0.16, grey, true);
  }
  k.detail(() => {
    // in the hall: the gates one passes with a card, and who watches them
    for (let i = 0; i < 5; i++) hall.box('inn', mid - 2.4 + i * 1.1, mid - 2.18 + i * 1.1, Z, Z + 1, -4.6, -3.2, { col: rgb(150, 154, 156), aux: [0.03, 3.3, 1] }), hall.box('inn', mid - 2.34 + i * 1.1, mid - 2.24 + i * 1.1, Z + 1, Z + 1.02, -3.5, -3.3, { col: rgb(90, 160, 120), aux: [1.2, 3.3, 1] });
    const g = hall.at(mid + 2.3, Z, -2.4);
    guest(k, g[0], g[1], g[2], Math.atan2(hall.n[0], hall.n[1]), false, rgb(38, 44, 60), rgb(24, 22, 22), 2.4);
  });
  // steps the width of the porch, a ramp beside them with its rails
  for (let i = 0; i < 3; i++) east.box('stone', P0 + 0.6, P1 - 0.6, 0, Z - i * 0.15, -4.25, -2.2 + i * 0.34, L(rgb(138, 134, 126), 1.5, 0), true);
  east.box('stone', P1 - 0.6, P1 + 7, 0, 0.14, -3.9, -2.3, L(rgb(138, 134, 126), 1.5, 0), true);
  rail(k, east, [[P1 - 0.4, Z - 0.05, -2.35], [P1 + 7, 0.1, -2.35]], 0.9, L(rgb(168, 170, 170)), 2, 1.3);
  for (const u of [P0 + 0.9, P1 - 0.9]) rail(k, east, [[u, Z, -3.9], [u, Z, -2.3], [u, 0.05, -1.4]], 0.9, L(rgb(168, 170, 170)), 2, 0.9);
  k.cap('stone', ring, y0, L(rgb(142, 136, 126), 2.6, 2.6), true);
  k.cap('stone', back(ring, -1.5), 0.06, L(rgb(146, 142, 134), 0.9, 0.9));
  // the porch: a slab out before the ribs on four posts, lamps in its soffit, the name on its edge
  east.box('stone', P0, P1, 4.5, 5.3, -4.2, 4.6, L(st, 2.4, 0), true);
  east.box('metal', P0 - 0.05, P1 + 0.05, 5.3, 5.36, -4.2, 4.65, L(rgb(110, 108, 102)), true);
  for (const u of [P0 + 0.9, P0 + 6, P1 - 6, P1 - 0.9]) east.box('stone', u - 0.35, u + 0.35, 0, 4.5, 3.5, 4.2, L(shade(st, 0.94), 0.7, 1.1), true);
  for (const d of [-2.6, 0.8, 2.9]) soffit(east, P0 + 1, P1 - 1, 4.5, d, 7, { wall: d < 0 ? -4.05 : -40, fall: 3.6 });
  east.letters('gov', (P0 + P1) / 2, 4.66, 0.5, { col: rgb(84, 70, 46), side: rgb(60, 50, 36), d: 4.62, t: 0.06, day: 0.02, night: 0.55 });
  // round it: two flags on their tall poles, clipped hedges and pines between the ribs and the drive, bollards, benches
  flagpole(k, east, 38.5, 5.6, 27, 'taegeuk'), flagpole(k, east, 53, 5.6, 27, 'gb_gov');
  bed(k, east, 0.5, P0 - 1.5, 1.6, 2.9, 31), bed(k, east, 53.8, L0 - 0.5, 1.6, 2.9, 32);
  for (const [i, u] of [4, 12.5, 20, 27.5, 60, 68, 77, 85, 94].entries()) { const p = east.xz(u, 4.6 + (i % 3) * 0.7); k.pine(p[0], 0, p[1], 6.4 + (i % 4) * 0.9, 210 + i); }
  bollards(east, Array.from({ length: 9 }, (_, i) => P0 + 0.6 + i * 2), 6.4);
  bench(east, 22, 24, 3.6), bench(east, 62.5, 64.5, 3.6);
  for (const f of k.faces(ring)) { camera(f, 1.35, 5.2, 0), camera(f, f.len - 1.35, 5.2, 0); for (let u = 9.1; u < f.len - 3; u += 15.5) f.wash(u - 1.3, u + 1.3, 0.3, 11, 0.03, rgb(64, 56, 42)); }
  // the back: the door of the kitchens and the plant, pipes, units behind a screen
  const rear = facing(k, core, -1, 0);
  k.detail(() => {
    rear.box('metal', 44, 48, 0, 3.2, 0, 0.14, L(rgb(104, 110, 112), 0, 0.12)), rear.box('metal', 43.6, 48.4, 3.3, 3.42, 0, 1.6, L(rgb(120, 122, 120)), true), rear.box('metal', 52, 53, 0, 2.2, 0, 0.08, L(rgb(92, 100, 104)));
  });
  for (let i = 0; i < 6; i++) condenser(rear, 56 + i * 1.3, 0.1, 0.1, true);
  drain(rear, 42.6, 0, y0, 0, rgb(126, 122, 114), 0.07), drain(rear, 65, 0, y0, 0, rgb(126, 122, 114), 0.07);
}

/**
 * The ministry's tower (사직로8길 60), 90.5 m: pale stone with square windows, eleven to a side 3.22 m apart, storeys of 4.07 m;
 * strips of blue glass where the corners would be; over the sixteenth a crown set in, its middle three bays open, under a thin lid.
 */
export function govTower(k: Kit) {
  const ring: V2[] = [[4391.0, -1775.15], [4348.15, -1774.05], [4347.15, -1816.6], [4389.5, -1816.95]];
  const st = rgb(180, 172, 162), S = L(st, 1.61, 1.36), blue = rgb(58, 88, 106), win = rgb(54, 68, 76), fh = 4.07, T = 90.5;
  const C = 2.55, y0 = 23.4 - 4 * fh;
  for (const f of k.faces(ring)) {
    const W = f.len, p = (W - 2 * C - 2.2) / 10, u = C + 1.1 - 1.03, east = f.n[0] > 0.9, seen = east || f.n[1] < -0.9, ln = seen ? 0.035 : 0.011;
    // the strips of glass at both ends, a hand behind the stone
    for (const [a, b] of [[0, C], [W - C, W]]) {
      f.glass(a, b, 8, 74.3, -0.35, { nu: 2, nv: 33, col: blue, line: seen ? 0.03 : 0.011, use: 0 });
      f.rect('stone', a, b, 0, 8, -0.35, S);
      f.rect('stone', a, b, 74.3, 76.2, 0, S);
    }
    cheek(f, 'stone', C, 0, 74.3, -0.35, 0, 1, S);
    cheek(f, 'stone', W - C, 0, 74.3, -0.35, 0, -1, S);
    // seventeen rows of windows; the lowest five storeys of the middle are one tall sheet of glass
    const a = u + 4 * p - 0.5, b = u + 6 * p + 2.55, low = y0 + 5 * fh - 0.7;
    punched(k, f, C, W - C, 5.6, y0, { n: 0, u: 0, pitch: 1, w: 0, rows: 0, y: 0, fh: 1, h: 0, depth: 0, wall: S, glass: win });
    for (const [q0, q1, i0, i1] of [[C, a, 0, 4], [b, W - C, 7, 11]]) {
      punched(k, f, q0, q1, y0, low, { n: i1 - i0, u: u + i0 * p, pitch: p, w: 2.06, rows: 5, y: y0 + 0.1, fh, h: 2.32, depth: 0.42, wall: S, glass: win, line: ln });
    }
    f.glass(a, b, y0, low, -0.5, { nu: 6, nv: 15, col: rgb(82, 112, 124), line: 0.035, use: 0 });
    for (const [q, s] of [[a, 1], [b, -1]] as const) cheek(f, 'stone', q, y0, low, -0.5, 0, s === 1 ? -1 : 1, S);
    punched(k, f, C, W - C, low, 76.2, { n: 11, u, pitch: p, w: 2.06, rows: 12, y: y0 + 5 * fh + 0.1, fh, h: 2.32, depth: 0.42, wall: S, glass: win, line: ln });
    // the pale sash in each window that opens, and a rail
    if (seen) k.detail(() => {
      for (let j = -5; j < 12; j++) for (let i = 0; i < 11; i++) {
        if (j < 0 && i > 3 && i < 7) continue;
        const c = u + i * p + 0.62, y = y0 + (5 + j) * fh + 0.35;
        f.frame({ u0: c, u1: c + 0.85, y0: y, y1: y + 1.5 }, -0.42, 0.06, 0.05, L(rgb(196, 198, 196)));
      }
    });
    // the foot: granite; to the square a hall behind glass under a roof that reaches over the drive, elsewhere windows
    const g = L(rgb(146, 140, 130), 1.5, 0.9), h0 = a - 3, h1 = b + 3, F = 0.45;
    // (to the north the house for petitions stands against it)
    if (!east) { stoneFloor(f, C, W - C, 5.6, g, { d: 0.06, step: 4.4, w: 2.7, sill: 1, head: 4.3, not: (i) => i % 4 === 1 }), drain(f, C + 0.5, 0, 5.6, 0.06, rgb(140, 136, 126), 0.07), camera(f, W - C - 1, 4.8, 0.06); continue; }
    f.wall('stone', C, h0, 0, 5.6, [{ u0: C + 1.6, u1: h0 - 1.6, y0: 1.1, y1: 4.5 }], g, 0.06), f.wall('stone', h1, W - C, 0, 5.6, [{ u0: h1 + 1.6, u1: W - C - 1.6, y0: 1.1, y1: 4.5 }], g, 0.06), f.rect('stone', h0, h1, 4.8, 5.6, 0.06, g), f.rect('stone', h0, h1, 0, F, 0.06, g);
    for (const [q0, q1] of [[C + 1.6, h0 - 1.6], [h1 + 1.6, W - C - 1.6]]) { const o = { u0: q0, u1: q1, y0: 1.1, y1: 4.5 }; f.reveal('stone', o, 0.5, L(rgb(108, 104, 96)), 0.06), f.glass(q0, q1, 1.1, 4.5, -0.44, { nu: Math.round((q1 - q0) / 1.3), nv: 2, col: win, line: 0.04, use: 0 }), k.detail(() => { f.frame(o, -0.44, 0.08, 0.1, L(rgb(80, 82, 82))), f.box('stone', q0 - 0.1, q1 + 0.1, 0.96, 1.1, 0, 0.18, L(rgb(160, 156, 146)), true); }); }
    f.box('stone', C, h0, 0, 0.6, 0.06, 0.18, L(rgb(104, 100, 92), 1.5, 0)), f.box('stone', h1, W - C, 0, 0.6, 0.06, 0.18, L(rgb(104, 100, 92), 1.5, 0));
    const c1 = h0 + (h1 - h0) * 0.32, c2 = h0 + (h1 - h0) * 0.68, mid = (c1 + c2) / 2, sd = east ? 60 : 64;
    parlour(k, f, [h0 + 0.1, c1 - 0.1, F, 4.8], -0.6, 6.5, east ? 'desk' : 'cakes', sd), parlour(k, f, [c1 + 0.1, c2 - 0.1, F, 4.8], -0.6, 7.5, 'lobby', sd + 1), parlour(k, f, [c2 + 0.1, h1 - 0.1, F, 4.8], -0.6, 6.5, east ? 'cakes' : 'desk', sd + 2);
    for (const [p0, p1, m] of [[h0, c1, 0], [c1, c2, 1], [c2, h1, 0]]) f.pane(p0 + 0.1, p1 - 0.1, F, 4.8, -0.6, 0.12, 1.15), front(f, p0 + 0.1, p1 - 0.1, F, 4.8, -0.6, { doors: m ? [mid - 2.95, mid - 0.95, mid + 1.05] : [], transom: 2.6, step: 1.45, sill: m ? undefined : 0.45, col: rgb(110, 112, 110) });
    for (const u of [c1, c2]) f.box('stone', u - 0.25, u + 0.25, 0, 4.8, -0.8, 0.1, g, true);
    f.reveal('stone', { u0: h0, u1: h1, y0: F, y1: 4.8 }, 0.66, g, 0.06);
    for (let j = 0; j < 3; j++) f.box('stone', h0 + 0.6, h1 - 0.6, 0, F - j * 0.15, 0, 0.9 + j * 0.34, L(rgb(154, 150, 140), 1.5, 0), true);
    // (the roof over the drive: 15.6 m out, 13 m wide, on four round columns, a lit soffit)
    const PD = 15.6;
    f.box('metal', h0 - 1, h1 + 1, 4.9, 5.5, 0, PD, L(rgb(166, 168, 164), 1.4, 0), true), f.box('metal', h0 - 1.05, h1 + 1.05, 5.5, 5.58, 0, PD + 0.05, L(rgb(100, 104, 104)), true);
    for (const c of [h0 - 0.2, h1 + 0.2]) for (const d of [3.8, PD - 0.9]) { const q = f.xz(c, d); k.tube('stone', q[0], q[1], 0.34, -0.3, 4.9, g, 14), k.tube('stone', q[0], q[1], 0.44, -0.3, 0.3, L(rgb(110, 106, 98)), 14); }
    soffit(f, h0, h1, 4.9, 1.2, 8, { wall: -0.5, fall: 3.8 }); for (const d of [4.6, 8, 11.4, 14.4]) soffit(f, h0, h1, 4.9, d, 5, { wall: -60 });
    for (const u of [C + 1, h0 - 0.8, h1 + 0.8, W - C - 1]) f.wash(u - 0.7, u + 0.7, 0.3, 5, 0.08, rgb(52, 48, 38));
    camera(f, h0 - 1.6, 4.9, 0.06), camera(f, h1 + 1.6, 4.9, 0.06), notice(f, c1 - 1, 1.5, 0.5, 0.7, -0.58);
    for (const [u, v] of [[C + 0.4, h0 - 1.6], [h1 + 1.6, W - C - 0.4]]) { bed(k, f, u, v, 0.9, 2, 600 + Math.round(u)); for (let p = u + 1.5; p < v - 1; p += 4.3) { const q = f.xz(p, 1.5); k.detail(() => k.pine(q[0], 0.3, q[1], 5.6 + (Math.round(p) % 3) * 0.8, 620 + Math.round(p))); } }
    bollards(f, Array.from({ length: 8 }, (_, i) => h0 + 0.4 + (i * (h1 - h0 - 0.8)) / 7), 3.2);
    // a cloth four storeys of windows wide and eight high, down the middle of the upper floors
    const t0 = u + 4 * p - 0.5, t1 = u + 6 * p + 2.55;
    k.detail(() => {
      f.box('metal', t0, t1, 35.4, 67.6, 0.12, 0.16, L(rgb(60, 72, 104)), true), f.pic('gb_forum', t0 + 0.02, t1 - 0.02, 35.42, 67.58, 0.166, 0, 0, 'sign');
      for (let y = 35.4; y < 68; y += 4.02) f.box('metal', t0, t1, y - 0.03, y + 0.03, 0.05, 0.13, L(STEEL));
    });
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
  f.letters('gov2', 30.6, 88.25, 1.35, { col: rgb(92, 96, 100), side: rgb(70, 72, 76), d: -0.7, t: 0.1, day: 0, night: 0.8 }), f.letters('mofa_en', 36.6, 88.6, 0.42, { col: rgb(92, 96, 100), side: rgb(70, 72, 76), d: -0.7, t: 0.06, day: 0, night: 0.6 });
  flagpole(k, f, 12, 7, 14), flagpole(k, f, 14.5, 7, 14, 'gb_gov');
  k.detail(() => { for (const u of [6, 36]) for (const d of [-6, -24]) f.box('metal', u, u + 0.1, T, T + 1.1, d, d + 12, L(STEEL), true); });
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
  const G0 = 0.9, G1 = 13.2, wallIn = L(rgb(186, 184, 174), 1.2, 1.1);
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
    stoneFloor(g, 0, n, 5.75, L(rgb(168, 164, 154), 1.2, 1.1), { d: -0.6, step: 4.6, w: 3.2, sill: s ? 1.2 : 0.9, head: 4.7, glass: rgb(58, 74, 82), not: (i) => (s ? i === 0 : g === north) });
    if (s) cheek(f, 'stone', W - 0.62, 0, 5.75, -4.3, -0.4, -1, wallIn);
    k.detail(() => { for (let u = 1.2; u < n - 1; u += 1.24) g.box('metal', u, u + 0.06, 5.9, 25, -0.5, -0.4, L(rgb(186, 190, 182))); });
    camera(g, 1, 5.2, -0.6), camera(g, n - 1, 5.2, -0.6), g.wash(2, n - 2, 5.9, 11, -0.46, rgb(26, 27, 24));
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
  f.glass(G0, G1, 2.04, 11.2, -22, { nu: 8, nv: 4, col: rgb(60, 74, 80), line: 0.06, use: 3 });
  f.rect('stone', G0, G1, 0, 2.04, -21.9, L(rgb(140, 132, 118), 1.2, 0));
  for (let i = 0; i < 12; i++) f.box('stone', 3.4, G1, i * 0.17, (i + 1) * 0.17, -21, -7 - i * 0.34, L(rgb(160, 150, 132), 1.2, 0));
  for (const [u, d] of [[2.6, -5], [7.8, -1.6], [7.8, -9], [10.6, -14]]) f.box('conc', u - 0.45, u + 0.45, 0, 11.2, d - 0.9, d, L(rgb(196, 195, 188)));
  k.detail(() => {
    // the banners hung in it, and the lamps in its ceiling
    f.box('metal', 9.3, 10.6, 3.4, 7.0, -3.1, -3.06, L(rgb(150, 148, 140)), true), f.pic('ban_b', 9.33, 10.57, 3.43, 6.97, -3.05, 0, 0.3, 'sign');
    f.box('metal', 11.5, 12.9, 4.6, 7.5, -4.1, -4.06, L(rgb(150, 148, 140)), true), f.pic('ban_a', 11.53, 12.87, 4.63, 7.47, -4.05, 0, 0.3, 'sign');
    for (const [u, d] of [[9.4, -3.08], [10.5, -3.08], [11.6, -4.08], [12.8, -4.08]]) f.wire('metal', [[u, 7, d], [u, 11.2, d]], 0.015, L(STEEL));
    // two rails up the stairs, people on them and in the court, a board of what is on, glass doors at the head
    for (const u of [4.2, 8.9, 12.6]) rail(k, f, [[u, 0.05, -6.9], [u, 2.04, -11.1], [u, 2.04, -13]], 0.92, L(rgb(176, 178, 176)), 2, 1.2);
    for (const [u, y, d, a] of [[6.1, 0.85, -8.6, 3.0], [6.9, 0.85, -8.7, 3.2], [10.2, 0.12, -4.8, 0.4], [5.2, 2.04, -13.4, 0.2], [11.3, 1.53, -10.1, 0.1], [4.1, 0.12, -3.2, 2.5]]) { const q = f.at(u, y, d); guest(k, q[0], q[1], q[2], Math.atan2(f.n[0], f.n[1]) + a, false, rgb(60, 64, 74), rgb(26, 23, 22), 1.5); }
    f.box('metal', 5.0, 6.9, 0.12, 2.1, -3.5, -3.36, L(rgb(58, 62, 66)), true), f.pic('ban_shop', 5.06, 6.0, 0.5, 2.04, -3.35, 0, 0.3, 'sign'), notice(f, 6.1, 0.7, 0.72, 1.25, -3.37);
    for (const [u, w] of [[4.6, 2], [7, 2], [9.4, 2]]) { f.frame({ u0: u, u1: u + w, y0: 2.04, y1: 4.4 }, -21.98, 0.08, 0.1, L(rgb(150, 154, 154)), { u: [u + w / 2] }); }
    for (let d = -3; d > -20; d -= 3) for (const u of [4.8, 9.6]) f.box('lamp', u, u + 0.9, 11.12, 11.18, d - 0.2, d, L(rgb(240, 228, 200)), true);
  });
  // ---- the ground floor beside it: a blank wall with posters and a sheet of glass, then the doors under a flat roof
  const wall = L(rgb(186, 184, 174), 1.2, 1.1);
  body.wall('stone', G1, 31.2, 0, 5.75, [{ u0: 19.7, u1: 23.6, y0: 0.3, y1: 4.9 }], wall);
  fitOut(k, body, 19.7, 23.6, 0.3, 4.9, -0.2, ['books'], 5), front(body, 19.7, 23.6, 0.3, 4.9, -0.2, { step: 0.98, transom: 3, col: rgb(150, 156, 154) });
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
  // (from the gate southwards: pictures to the street, the hall with its desk and gates, cases of old things, the book shop)
  gallery(k, inn, [0.1, 5.3, 0.15, 3.1], 0, 41, { deep: 6.5, people: 2, bench: true }), parlour(k, inn, [5.5, 12.7, 0.15, 3.1], 0, 7.5, 'lobby', 198), jars(k, inn, [12.9, 18.2, 0.15, 3.1], 0, 43, { deep: 6.5, people: 2, lit: 0.9 }), fitOut(k, inn, 18.4, 22.4, 0.15, 3.1, 0, ['books'], 7);
  inn.pane(0.1, 5.3, 0.15, 3.1, 0, 0.1, 1.1), inn.pane(5.5, 12.7, 0.15, 3.1, 0, 0.1, 1.1), inn.pane(12.9, 18.2, 0.15, 3.1, 0, 0.1, 1.1);
  for (const [a, b] of [[0.1, 5.3], [5.5, 12.7], [12.9, 18.2], [18.4, 22.4]]) front(inn, a, b, 0.15, 3.1, 0, { doors: a === 5.5 ? [6.3, 8.3, 10.3] : [], transom: 2.35, step: 1.4, sill: a === 5.5 ? undefined : 0.35, col: rgb(74, 78, 80) });
  for (const u of [5.4, 12.8, 18.3]) inn.box('stone', u - 0.14, u + 0.14, 0, 3.1, -0.3, 0.16, wall);
  inn.glass(0, 22.4, 3.4, 5.62, 0, { nu: 14, nv: 1, col: rgb(48, 60, 66), line: 0.05, use: 2 });
  soffit(f, 32.4, 50, 3.1, -1.8, 8, { wall: -4.15, fall: 2.7 }), soffit(f, 31.6, 53, 5.6, -2.9, 9, { wall: -60 });
  notice(inn, 5.75, 1.3, 0.4, 0.56, 0), notice(inn, 19, 1.3, 0.34, 0.5, 0, rgb(160, 166, 160)), camera(inn, 22.9, 4.6, 0), camera(body, 24.6, 5.3, 0);
  inn.box('metal', 0, 22.4, 3.1, 3.4, 0, 0.08, L(DARK));
  inn.rect('stone', 22.4, inn.len, 0, 5.75, 0, wall);
  f.box('metal', 32, 50.5, 3.1, 3.42, -4.2, 0.9, L(rgb(200, 202, 198), 1.6, 0), true);
  for (const u of [41.6, 47.6, 53.4]) f.box('conc', u - 0.42, u + 0.42, 0, 5.62, -1.9, -1.1, L(rgb(200, 199, 192)));
  k.detail(() => { for (let u = 26; u < 38; u += 1.95) f.box('conc', u, u + 0.24, 0, 1.45, 1.7, 1.94, L(rgb(196, 194, 188))); });
  k.cap('stone', ring, 0.12, L(rgb(170, 166, 156), 0.9, 0.9));
  bed(k, f, 13.8, 24.5, 0.2, 1.2, 21);
  // round it: benches by the white posts, a rack with bicycles, the pines of the garden at its south end, light on the stone
  bench(f, 14.5, 16.7, 1.9), bench(f, 19.5, 21.7, 1.9);
  for (let i = 0; i < 5; i++) k.detail(() => f.wire('metal', [[52 + i * 0.8, 0, 1.5], [52 + i * 0.8, 0.72, 1.5], [52 + i * 0.8, 0.72, 0.8], [52 + i * 0.8, 0, 0.8]], 0.05, L(STEEL)));
  for (const i of [0, 2, 3]) { const p = f.xz(52.4 + i * 0.8, 1.2); bicycle(k, p[0], p[1], Math.atan2(f.n[1], f.n[0]), [rgb(70, 92, 84), rgb(40, 42, 46), rgb(118, 60, 48), rgb(150, 152, 150)][i], 0.06); }
  for (const [i, [u, d]] of ([[63, -2.5], [66.5, -5.5], [64.5, -11], [69, -2]] as V2[]).entries()) { const p = f.xz(u, d); k.pine(p[0], 0, p[1], 6 + (i % 3) * 1.1, 330 + i); }
  for (let i = 0; i < 7; i++) { const p = f.xz(62.4 + i * 1.2, 0.3); k.shrub(p[0], 0, p[1], 0.5 + (i % 3) * 0.07, 340 + i); }
  for (const [a, b] of [[13.6, 19.2], [24.2, 31]]) body.wash(a, b, 0.3, 4.6, 0.02, rgb(44, 40, 32));
  for (const y of Y.slice(0, 3)) if (y > 6) body.wash(14, W - 1, y + 0.15, y + 2.6, 0.03, rgb(22, 24, 22));
  for (const u of [14.2, 30.6]) drain(body, u, 0, 5.6, 0, rgb(150, 150, 144), 0.05);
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
  const pale = rgb(174, 176, 170), P = L(pale, 1.99, 0), C = L(rgb(146, 146, 139), 0, 1.13), glass = rgb(40, 62, 70), fh = 3.39, T = 27.4, y0 = T - 7 * fh - 0.45;
  const R = rng(61);
  for (const f of k.faces(ring)) {
    const long = f.len > 40, front = f.n[0] < -0.9, n = long ? 10 : 4, p = f.len / n;
    stoneFloor(f, 0, f.len, y0, L(rgb(150, 150, 142), 1.2, 0.9), { d: -1.2, step: p, w: p - 1.6, sill: 1.1, head: y0 - 0.5, glass: rgb(44, 58, 64), deep: 0.25, not: (i) => front && i === 7 });
    if (front) { // the way in, seen through the gate
      const a = 7 * p + 0.5, b = 8 * p - 0.5;
      parlour(k, f, [a, b, 0.15, y0 - 0.5], -1.25, 6, 'lobby', 88), f.pane(a, b, 0.15, y0 - 0.5, -1.18, 0.1, 1.1), frontOf(f, a, b, 0.15, y0 - 0.5, -1.18, { doors: [a + 1.5], transom: 2.3, step: 1.6 });
    }
    for (let j = 0; j < 7; j++) {
      const y = y0 + j * fh;
      // slab edge, parapet behind it, windows further in
      f.box('stone', -0.3, f.len + 0.3, y - 0.24, y + 0.06, -1.25, 0.32, L(rgb(170, 171, 165), 1.99, 0), true);
      f.rect('stone', 0, f.len, y + 0.06, y + 1.36, -0.62, P);
      k.quad('conc', f.at(0, y + 1.36, -0.62), f.at(f.len, y + 1.36, -0.62), f.at(f.len, y + 1.36, -0.95), f.at(0, y + 1.36, -0.95), P);
      for (let i = 0; i < n; i++) {
        if (front && i === 3) continue;
        const blind = R();
        f.glass(i * p + 0.2, (i + 1) * p - 0.2, y + 1.36, y + fh - 0.24, -0.94, { nu: 6, nv: 3, col: blind > 0.75 ? rgb(66, 92, 98) : blind > 0.28 ? glass : rgb(30, 40, 46), line: 0.03, dark: false, use: 0 });
      }
    }
    for (let i = 0; i <= n; i++) {
      const u = Math.min(Math.max(i * p, 0.22), f.len - 0.22);
      f.box('stone', u - 0.22, u + 0.22, 0, T - 0.3, -1.25, 0.1, C);
    }
    f.box('stone', -0.5, f.len + 0.5, T - 0.3, T + 0.12, -1.3, 0.6, L(rgb(188, 189, 182), 1.99, 0), true);
    k.detail(() => {
      // machines on the ledges, as many as the offices behind them
      for (let j = 0; j < 7; j++) for (let i = 0; i < n; i++) {
        if (front && i === 3) continue;
        const m = R() < 0.55 ? 0 : R() < 0.6 ? 1 : 3;
        for (let q = 0; q < m; q++) {
          const u = i * p + 0.8 + R() * 0.6 + q * 1.15, y = y0 + j * fh + 0.06;
          f.box('metal', u, u + 0.9, y + 0.04, y + 0.68, -0.4, -0.02, L(rgb(204, 205, 200)));
          const o: [number, number][] = Array.from({ length: 10 }, (_, a) => [u + 0.34 + Math.cos(a * 0.628) * 0.24, y + 0.36 + Math.sin(a * 0.628) * 0.24]);
          f.plate('metal', o, -0.02, -0.01, L(rgb(70, 74, 76)));
          f.box('metal', u + 0.06, u + 0.62, y + 0.35, y + 0.37, -0.01, 0.005, L(rgb(160, 162, 158))), f.box('metal', u + 0.33, u + 0.35, y + 0.1, y + 0.62, -0.01, 0.005, L(rgb(160, 162, 158)));
          f.wire('metal', [[u + 0.95, y + 0.3, -0.2], [u + 1.02, y + 0.3, -0.4], [u + 1.02, y + 1.5, -0.6]], 0.04, L(rgb(190, 188, 178)));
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
  k.cap('conc', ring, T + 0.1, L(rgb(122, 122, 116), 1.5, 1.5));
  const f = facing(k, ring, -1, 0), bp = f.len / 10;
  // the cloth hung before the pierced screen, roped at its corners
  k.detail(() => {
    const a = 3 * bp + 0.25, b = 4 * bp - 0.25;
    f.box('metal', a, b, 14.3, 24.2, 0.36, 0.39, L(rgb(170, 170, 164)), true), f.pic('gb_cloth', a + 0.02, b - 0.02, 14.32, 24.18, 0.396, 0, 0, 'sign');
    for (const u of [a, b]) for (const [y, e] of [[24.2, 24.9], [14.3, 13.6]]) f.wire('metal', [[u, y, 0.37], [u, e, 0.1]], 0.02, L(DARK));
    f.box('metal', a, b, 24.15, 24.22, 0.34, 0.42, L(STEEL)), f.box('metal', a, b, 14.28, 14.36, 0.34, 0.42, L(STEEL));
  });
  // ---- before it: a wall of pale blocks with a rail and cameras on it, the steel gate, the flat roof on a truss over the way in
  const X = 5.2, blk = rgb(176, 175, 166), WB = L(blk, 0.95, 0.47), w0 = -0.8, w1 = f.len + 0.8, g0 = 35.5, g1 = 41.3, H = 2.8;
  const ends: [Face, number, number][] = [[f.part(w0, w1, X), 0, g0 - w0], [f.part(w0, w1, X), 47 - w0, w1 - w0], [new Face(k, f.xz(w0, 0.2), f.xz(w0, X)), 0, X - 0.2], [new Face(k, f.xz(w1, X), f.xz(w1, 0.2)), 0, X - 0.2]];
  for (const [g, a, b] of ends) {
    g.box('stone', a, b, 0, H, -0.35, 0, WB, true), g.box('stone', a, b, H, H + 0.14, -0.42, 0.07, L(rgb(160, 158, 150), 1.4, 0), true), g.box('stone', a, b, 0, 0.35, 0, 0.08, L(rgb(132, 130, 124), 1.4, 0));
    k.detail(() => {
      const m = Math.round((b - a) / 0.95), q = (b - a) / m;
      for (let j = 0; j < 5; j++) for (let i = 0; i < m; i++) { // (each block a pillow: a field standing out of its edges)
        const u = a + i * q + 0.07, v = 0.42 + j * 0.47 + 0.05, e = q - 0.14, h = 0.37, P = (x: number, y: number, d: number) => g.at(u + x, v + y, d), l = L(shade(blk, 0.94 + 0.1 * (((i * 7 + j * 3) % 5) / 5)));
        k.quad('stone', P(0.09, 0.09, 0.05), P(e - 0.09, 0.09, 0.05), P(e - 0.09, h - 0.09, 0.05), P(0.09, h - 0.09, 0.05), l);
        k.quad('stone', P(0, 0, 0.004), P(e, 0, 0.004), P(e - 0.09, 0.09, 0.05), P(0.09, 0.09, 0.05), l), k.quad('stone', P(0.09, h - 0.09, 0.05), P(e - 0.09, h - 0.09, 0.05), P(e, h, 0.004), P(0, h, 0.004), l);
        k.quad('stone', P(0, 0, 0.004), P(0.09, 0.09, 0.05), P(0.09, h - 0.09, 0.05), P(0, h, 0.004), l), k.quad('stone', P(e - 0.09, 0.09, 0.05), P(e, 0, 0.004), P(e, h, 0.004), P(e - 0.09, h - 0.09, 0.05), l);
      }
      for (let u = a + 0.3; u < b; u += 2.4) g.box('metal', u, u + 0.06, H + 0.14, H + 1.2, -0.2, -0.14, L(STEEL)), g.wire('metal', [[u + 0.03, H + 1.2, -0.17], [u + 0.03, H + 1.45, 0.12]], 0.05, L(STEEL));
      for (const [y, d] of [[H + 0.5, -0.17], [H + 0.85, -0.17], [H + 1.18, -0.17], [H + 1.44, 0.11]]) g.wire('metal', [[a, y, d], [b, y, d]], 0.02, L(STEEL));
    });
    for (let u = a + 4; u < b - 1; u += 11) camera(g, u, H + 0.9, -0.1);
    for (let u = a + 2; u < b - 2; u += 5.5) g.wash(u - 1.2, u + 1.2, H, 0.4, 0.09, rgb(40, 37, 30));
  }
  // the gate: stone posts, two leaves of upright bars before a sheet of steel; the booth beside it with its guard
  for (const u of [g0, g1, 46.3]) f.box('stone', u - 0.1, u + 0.75, 0, 3.1, X - 0.75, X + 0.12, L(rgb(160, 156, 146), 0.9, 0.62), true), f.box('stone', u - 0.18, u + 0.83, 3.1, 3.26, X - 0.83, X + 0.2, L(rgb(150, 147, 138)), true);
  const a0 = g0 + 0.75, mid = (a0 + g1 - 0.1) / 2, dark = L(rgb(66, 72, 76));
  for (const [a, b] of [[a0, mid - 0.02], [mid + 0.02, g1 - 0.1]]) {
    f.box('metal', a, b, 0.12, 2.6, X - 0.36, X - 0.3, L(rgb(96, 104, 108), 0.6, 0), true);
    k.detail(() => { for (let u = a + 0.1; u < b; u += 0.17) f.box('metal', u, u + 0.035, 0.1, 2.85, X - 0.28, X - 0.24, dark); for (const y of [0.15, 1.3, 2.6]) f.box('metal', a, b, y, y + 0.07, X - 0.3, X - 0.22, dark); });
  }
  const bo = f.part(g1 + 0.75, 46.2, X - 0.1);
  parlour(k, bo, [0.1, bo.len - 0.1, 0.9, 2.75], 0, 2.2, 'desk', 12), bo.pane(0.1, bo.len - 0.1, 0.9, 2.75, 0, 0.16, 1.2), frontOf(bo, 0, bo.len, 0.9, 2.75, 0, { transom: 0, step: 1.3 }), bo.rect('stone', 0, bo.len, 0, 0.9, 0, WB), bo.box('metal', -0.1, bo.len + 0.1, 2.75, 3, -2.4, 0.3, L(rgb(170, 172, 168)), true);
  // the roof over them: flat, on a truss whose members show
  const t0 = 35.2, t1 = 60, white = L(rgb(184, 186, 182));
  f.box('metal', t0, t1, 6.6, 7.0, 1.2, X + 1.9, L(rgb(178, 180, 176), 1.5, 0), true);
  for (const d of [1.7, X + 1.4]) {
    for (const y of [5.0, 6.5]) f.box('metal', t0 + 0.3, t1 - 0.3, y - 0.07, y + 0.07, d - 0.07, d + 0.07, white, true);
    for (const u of [t0 + 0.5, t0 + 11.4, t1 - 0.5]) { const p = f.xz(u, d); k.tube('metal', p[0], p[1], 0.14, 0, 6.6, white, 10); }
    k.detail(() => { for (let u = t0 + 0.4, i = 0; u < t1 - 1.6; u += 1.4, i++) f.wire('metal', [[u, i % 2 ? 6.5 : 5, d], [u + 1.4, i % 2 ? 5 : 6.5, d]], 0.07, white), f.wire('metal', [[u, 5, d], [u, 6.5, d]], 0.05, white); });
  }
  soffit(f, t0 + 1, t1 - 1, 6.58, X + 0.8, 8, { wall: -60 });
  // a pole, trees in the yard over the wall, posts along its foot
  flagpole(k, f, 27.5, 3.4, 21, 'gb_gov');
  for (const [i, u] of [3, 9.5, 14, 30].entries()) { const p = f.xz(u, 2.9); k.pine(p[0], 0, p[1], 6.2 + (i % 2), 400 + i); }
  bollards(f, Array.from({ length: 12 }, (_, i) => 1 + i * 2.9), X + 1.2), bollards(f, [37, 38.6, 40.2], X + 2.4);
  const rear = facing(k, ring, 1, 0);
  for (const u of [0.6, 24, rear.len - 0.6]) drain(rear, u, 0, T, 0.12, rgb(150, 150, 142), 0.07);
  for (let i = 0; i < 5; i++) condenser(rear, 30 + i * 1.3, 0.1, -1.1, true);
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
function clad(k: Kit, f: Face, rows: [number, number][], cols: number[], seed: number, o: { from?: number; to?: number; skip?: (u: number, y: number) => boolean; dark?: boolean; plain?: boolean } = {}) {
  const R = rng(seed), a0 = o.from ?? 0, b0 = o.to ?? f.len, teal = rgb(92, 124, 122), navy = rgb(32, 46, 60), mid = rgb(62, 90, 98), sp = o.dark ? L(rgb(74, 86, 86), 1.2, 0) : L(rgb(104, 116, 114), 1.2, 0);
  const C = [a0, ...cols.filter((c) => c > a0 + 0.6 && c < b0 - 0.6), b0];
  rows.forEach(([y0, y1], j) => {
    const ln = o.plain || y0 > 34 ? 0.011 : 0.03; // (higher up the blades stand for the bars)
    const up = rows[j + 1]?.[0] ?? y1 + 1.3;
    for (let i = 0; i + 1 < C.length; i++) {
      const a = C[i], b = C[i + 1];
      if (o.skip?.((a + b) / 2, (y0 + y1) / 2)) continue;
      const g = i ? 0.95 : 0, m = R();
      if (g) f.glass(a, a + g, y0, y1, 0, { nu: 1, nv: 1, col: rgb(112, 126, 121), line: 0.011, use: 4 });
      // clear, half drawn, or the blinds down, storey by storey much alike
      const c = o.dark ? (m > 0.7 ? mid : rgb(44, 60, 66)) : m > 0.66 ? teal : m > 0.36 ? mid : navy, n = Math.max(1, Math.round((b - a - g) / 1.2));
      const cut = m > 0.36 && m < 0.8 && !o.dark ? y0 + (y1 - y0) * 0.3 : y0;
      if (cut > y0) f.glass(a + g, b, y0, cut, 0, { nu: n, nv: 1, col: navy, line: ln, use: 0 });
      f.glass(a + g, b, cut, y1, 0, { nu: n, nv: 1, col: c, line: ln, dark: false, use: 0 });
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
  f.glass(0, W, 12.0, 14.9, -0.3, { nu: 72, nv: 1, col: rgb(44, 62, 64), line: 0.03, use: 0 });
  // thin white blades down the upper storeys, a railing of the same over the roof
  k.detail(() => fins(f, 'metal', 0.05, 73, (W - 0.12) / 72, 0.05, 34.4, 65.4, 0, 0.26, L(rgb(132, 140, 138))));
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
    if (o) clad(k, g, rows, [5.9, 11.8], 12, { plain: true });
    else {
      g.glass(0, g.len, 14.9, 65.5, 0, { nu: 13, nv: 27, col: rgb(44, 48, 50), line: 0.011, use: 0 });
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
    clad(k, g, [[4, 6.6] as [number, number], [8.2, 10.6], [12, 14.6], ...rows.filter((r) => r[0] < 57)], c, 90 + Math.round(g.len), { dark: true, plain: true });
    stoneFloor(g, 0, g.len, 4, L(rgb(112, 114, 110), 1.2, 0.8), { step: 4.6, w: 2.8, sill: 1, head: 3.3, not: (i) => i % 4 === 2 }), camera(g, g.len / 2, 3.7, 0);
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
  scr(f, 0.05, Sa - 0.2, 'gb_spray');
  f.box('metal', Sb, W + 0.95, 14.9, 34, 0, 0.95, BX, true);
  s.box('metal', -0.95, 5.2, 14.9, 34, 0, 0.95, BX, true);
  scr(f, Sb + 0.05, W + 0.95, 'scr_city');
  s.box('metal', -0.93, 5.2, 14.95, 33.2, 0.95, 0.98, L(rgb(206, 208, 212), 0, 0));
  s.letters('qt_say', 2.4, 27.6, 1.1, { col: rgb(52, 54, 60), d: 0.98, t: 0.03, day: 0, night: 0.2 });
  s.letters('qt_say2', 2.4, 25.6, 1.1, { col: rgb(52, 54, 60), d: 0.98, t: 0.03, day: 0, night: 0.2 });
  // ---- the plinth: two bands of ribbed glass, a floor of wide windows between them, brick and glass at the pavement
  const PO = 1.05, rib = L(rgb(102, 112, 109), 0.42, 0);
  const plinth = (g: Face, a: number, b: number) => {
    for (const [y0, y1] of [[4.95, 7.35], [10.1, 12.0]]) g.box('metal', a, b, y0, y1, -0.5, PO, rib, true);
    // (the storey between: wide panes, warm behind, a rail across them)
    g.glass(a, b, 7.35, 10.1, PO - 0.4, { nu: Math.round((b - a) / 1.2), nv: 1, col: rgb(50, 60, 60), line: 0.011, use: 2 }), k.detail(() => g.box('metal', a, b, 8.35, 8.41, PO - 0.38, PO - 0.3, L(rgb(150, 156, 152))));
    k.detail(() => { for (const [y0, y1] of [[4.95, 7.35], [10.1, 12.0]]) for (let u = a + 0.6; u < b; u += 2.4) g.box('metal', u, u + 0.05, y0 + 0.02, y1 - 0.02, PO, PO + 0.05, L(rgb(128, 137, 133))); });
    soffit(g, a + 1, b - 1, 4.95, PO - 0.45, Math.round((b - a) / 3.4), { wall: PO - 1.55, fall: 3.6 });
    fins(g, 'metal', a + 0.2, Math.floor((b - a) / 1.2), 1.2, 0.07, 7.35, 10.1, PO - 0.4, PO - 0.05, L(rgb(132, 140, 136)));
  };
  plinth(f, 0, W);
  plinth(s, -PO + 0.02, 13.5);
  k.cap('conc', strip(f, 0, W, -0.6, PO), 12.02, DECK);
  const g = f.part(0, W, PO - 1.6), white = L(rgb(204, 204, 196)), brick = L(rgb(112, 76, 60), 0.21, 0.07, 2);
  const F = 0.13, c1 = 4.6, q0 = 20 * sc, q1 = q0 + 34.5, dk = rgb(62, 66, 66);
  g.box('metal', 0, W, c1, 4.95, -0.2, 0.2, L(DARK, 1.2, 0));
  // ---- from the north: the hall of the offices, a tea bar, six bays of brick with a shop door each, coffee, the company's own shop, the corner hall
  const room1 = (w: Face, a: number, b: number, kind: Parameters<typeof parlour>[5] | 'coffee', seed: number, doors: number[], sill?: number) => {
    if (kind === 'coffee') coffee(k, w, [a, b, F, c1], -0.05, seed, { deep: 6, people: 0.4, wall: rgb(140, 126, 108) });
    else parlour(k, w, [a, b, F, c1], -0.05, 6, kind, seed);
    w.pane(a, b, F, c1, -0.05, 0.1, 1.15), front(w, a, b, F, c1, -0.05, { doors, transom: 2.7, step: 1.5, col: dk, sill });
    w.box('conc', a - 0.3, a + 0.02, 0, c1, -0.4, 0.14, white, true), notice(w, a + 0.2, 1.3, 0.34, 0.5, -0.03);
  };
  room1(g, 0.35, 13.8, 'lobby', 181, [4.2, 6.2, 8.2]), room1(g, 14.2, q0 - 0.1, 'cakes', 182, [15.6], 0.4);
  for (let i = 0; i < 6; i++) {
    const a = q0 + i * 5.75, b = a + 5.75, h = { u0: a + 1.5, u1: a + 4.7, y0: F, y1: 3.2 };
    g.wall('brick', a + 0.6, b, 0, c1, [h], brick), g.box('conc', a, a + 0.6, 0, c1, -0.3, 0.14, white, true), g.reveal('brick', h, 0.3, brick);
    parlour(k, g, [h.u0 - 0.6, h.u1 + 0.6, F, 3.3], -0.32, 3.2, 'desk', 190 + i), g.pane(h.u0, h.u1, h.y0, h.y1, -0.3, 0.12, 1.15), front(g, h.u0, h.u1, h.y0, h.y1, -0.3, { doors: [h.u0 + 0.05], dw: 1.5, transom: 2.3, step: 1.6, col: rgb(44, 46, 48) });
    k.detail(() => { g.box('metal', h.u0 - 0.1, h.u1 + 0.1, 3.25, 3.75, 0, 0.14, L([rgb(52, 64, 60), rgb(66, 54, 48), rgb(52, 58, 72)][i % 3]), true), g.box('metal', b - 0.55, b - 0.15, 1.9, 2.3, 0.02, 0.3, L(DARK), true); });
    g.wash(a + 0.05, a + 0.55, 0.2, 4, 0.16, rgb(48, 44, 34));
  }
  for (const [i, id] of (['gb_trip', 'gb_tea', 'pharm', 'gb_tax', 'gb_cacao', 'gb_soap'] as const).entries()) k.detail(() => g.letters(id as NameId, q0 + i * 5.75 + 3.1, 3.38, 0.24, { col: rgb(206, 202, 190), d: 0.15, t: 0.03, day: 0.05, night: 1, ...(i === 5 ? { fit: 2.6 } : {}) }));
  const m0 = q1 + 9;
  room1(g, q1 + 0.3, m0 - 0.1, 'coffee', 183, [q1 + 4], 0.4), room1(g, m0 + 0.3, W - 14.2, 'soap', 184, [m0 + 2.4]), room1(g, W - 13.8, W - 0.4, 'lobby', 185, [W - 9, W - 7, W - 5]);
  k.detail(() => g.letters('books', q1 + 4.6, 4.66, 0.26, { col: rgb(206, 202, 190), d: 0.21, t: 0.04, day: 0.05, night: 1 })), g.letters('qt', m0 + 4, 4.66, 0.26, { col: rgb(206, 206, 202), d: 0.21, t: 0.04, day: 0.05, night: 1.1 });
  g.letters('qt', 72 * sc, 5.65, 0.9, { col: rgb(206, 208, 206), d: PO - 0.55 + 1.12, t: 0.08, day: 0.05, night: 1 });
  const sg = s.part(0, 13.5, PO - 1.4);
  room1(sg, 0.35, 6.4, 'desk', 186, [2.6]), room1(sg, 6.8, 13.2, 'cakes', 187, [9]);
  camera(g, 14, 4.2, 0.14), camera(g, W - 14, 4.2, 0.14), camera(sg, 6.6, 4.2, 0.14);
  k.cap('stone', strip(f, 0, W, -26, PO), 0.11, L(rgb(168, 166, 160), 0.9, 0.9));
  bed(k, f, 46 * sc, 53 * sc, 2.2, 3.2, 3);
  bed(k, f, 58 * sc, 70 * sc, 2.2, 3.2, 4);
  bench(f, 24, 26.2, 3), bench(f, 31, 33.2, 3), bench(f, 38, 40.2, 3), bollards(f, [3.5, 5.3, 7.1, 8.9, 10.7, W - 11, W - 9.2, W - 7.4, W - 5.6], 3.2);
  for (const u of [15, 18, q1 + 1, q1 + 8]) { const p = f.xz(u, PO + 0.5); k.detail(() => { k.tube('conc', p[0], p[1], 0.3, 0, 0.5, L(rgb(132, 128, 120)), 12), k.shrub(p[0], 0.42, p[1], 0.44, 1500 + Math.round(u)); }); }
  // (the garden on its roof shows over the edge)
  k.detail(() => { const G = rng(1789); for (let u = 6; u < W - 4; u += 2.1) if (G() < 0.7) { const p = f.xz(u, -1.6 - G()); k.shrub(p[0], 65.5, p[1], 1 + G() * 0.7, 1600 + Math.round(u)); } });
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
  const T = 104, y0 = 15.2, fh = 4.22, n = 21, R = rng(33), sky = rgb(92, 112, 126), pale = rgb(132, 142, 142), deep = rgb(62, 82, 96);
  const east = facing(k, ring, 1, 0), west = facing(k, ring, -1, 0);
  for (const f of k.faces(ring)) {
    if (Math.abs(f.n[0]) > 0.9) {
      for (let i = 0; i < n; i++) {
        const y = y0 + i * fh, ln = f === west && y < 50 ? 0.016 : 0.011;
        // storeys of tall panes: long runs alike, odd ones with the blinds up
        for (let u = 0; u < f.len - 0.1; ) {
          const w = Math.min(f.len - u, 4.5 * (1 + Math.floor(R() * 4))), m = R();
          const c = m > 0.86 ? pale : m > 0.72 ? deep : sky;
          f.glass(u, u + w, y + 1.0, y + fh - 0.08, 0, { nu: Math.max(1, Math.round(w / 1.5)), nv: 1, col: c, line: ln, dark: false, use: 0 });
          f.glass(u, u + w, y, y + 1.0, 0, { nu: Math.max(1, Math.round(w / 1.5)), nv: 1, col: m > 0.8 ? rgb(66, 80, 90) : shade(sky, 0.9), line: 0.011, dark: false, use: 0 });
          u += w;
        }
        f.box('metal', 0, f.len, y - 0.08, y, 0, 0.1, L(rgb(176, 184, 186)));
      }
      f.glass(0, f.len, y0 + n * fh, T, 0, { nu: Math.round(f.len / 1.5), nv: 1, col: rgb(150, 170, 180), line: 0.014, dark: false, use: -1 });
      // (thin blades between the panes of the storeys one walks under)
      if (f === west) k.detail(() => fins(f, 'metal', 0, Math.round(f.len / 1.5) + 1, (f.len - 0.05) / Math.round(f.len / 1.5), 0.05, y0, y0 + 8 * fh, 0, 0.2, L(rgb(176, 184, 186))));
    } else {
      f.rect('metal', 0, f.len, y0, T, 0, L(rgb(140, 143, 140), 2.2, fh));
      // (the corners of the mesh ends are glass, a pane and a half wide; a stack of doors to the plant down the middle)
      for (const a of [0.5, f.len - 3.9]) f.glass(a, a + 3.4, y0, T - 2, 0.03, { nu: 3, nv: n * 2, col: rgb(74, 98, 122), line: 0.011, use: 0 });
      for (let i = 1; i < n; i++) f.rect('metal', f.len / 2 - 3, f.len / 2 + 3, y0 + i * fh + 0.6, y0 + i * fh + 2.9, 0.04, L(rgb(96, 100, 100), 0, 0.19));
      k.detail(() => { for (let y = y0; y < T; y += fh) f.box('metal', 0, f.len, y, y + 0.07, 0, 0.05, L(rgb(112, 114, 112))); });
      for (const u of [0, f.len - 0.5]) f.box('metal', u, u + 0.5, y0, T, 0, 0.12, L(rgb(180, 184, 182), 0, fh));
    }
  }
  k.cap('conc', ring, y0, L(rgb(150, 148, 140), 4.2, 4.2), true);
  k.cap('conc', ring, T - 1.2, DECK);
  // the garden and its slab
  const hut = back(ring, 5);
  for (const f of k.faces(hut)) f.glass(0, f.len, T - 1.2, T + 4.4, 0, { nu: Math.round(f.len / 2), nv: 1, col: rgb(122, 146, 156), line: 0.04, use: 0 });
  const lid = back(ring, -3.4);
  k.block('metal', lid, T + 4.4, T + 5.2, L(rgb(186, 182, 172), 2.4, 0), true, L(rgb(160, 158, 150), 2, 2));
  for (const f of [east, west]) for (let u = 3; u < f.len; u += 7.2) { const p = f.xz(u, -1); k.tube('metal', p[0], p[1], 0.18, T - 1.2, T + 4.4, L(rgb(196, 198, 196)), 8); }
  k.detail(() => { for (const f of [east, west]) for (let u = 4; u < f.len - 3; u += 1.6) { const p = f.xz(u, 0.4 - R() * 3); k.shrub(p[0], T + 5.2, p[1], 0.9 + R() * 0.7, Math.round(u * 7)); } });
  // ---- under it: a smooth pale soffit with lamps, speckled round columns, a hall of glass further in, a wing over the lane to the west
  const col = L(rgb(176, 173, 166), 0, 0), dk = rgb(66, 70, 72), F = 0.14, c1 = 4.6;
  for (const f of [east, west]) { for (let u = 4; u < f.len; u += 8.4) { const p = f.xz(u, -2); k.tube('conc', p[0], p[1], 0.62, 0, y0, col, 20), k.tube('metal', p[0], p[1], 0.66, 0, 0.14, L(rgb(120, 122, 120)), 20); } soffit(f, 1, f.len - 1, y0, -3.4, 12, { wall: -60, r: 0.14 }), soffit(f, 1, f.len - 1, y0, -0.9, 12, { wall: -60, r: 0.14 }); }
  const hall = back(ring, 5.5), gr = L(rgb(138, 136, 130), 1.2, 0.9);
  for (const f of k.faces(hall)) {
    const w = f.len, wst = f.n[0] < -0.9, sth = f.n[1] > 0.9;
    f.glass(0, w, 5.2, y0, 0, { nu: Math.round(w / 1.6), nv: 3, col: rgb(58, 72, 78), line: wst || sth ? 0.035 : 0.011, use: 2 });
    f.box('metal', 0, w, c1, 5.2, -0.1, 0.14, L(DARK, 1.6, 0), true);
    for (let u = 0; u < w; u += 9) f.wash(u + 1, u + 4, 5.25, 11, 0.06, rgb(40, 38, 32));
    if (!wst && !sth) { stoneFloor(f, 0, w, c1, gr, { step: 4.6, w: 2.9, sill: 1, head: 3.8, not: (i) => i % 4 === 2 }), camera(f, w / 2, 4.2, 0); continue; }
    // (a room every stretch: to the lane a gallery of old telephones, the hall, a tea bar, books; to the south the hall again)
    const K: [number, number, Parameters<typeof parlour>[5] | 'show' | 'books'][] = wst ? [[0, 10.5, 'show'], [10.5, 24.5, 'lobby'], [24.5, 32, 'cakes'], [32, w, 'books']] : [[0, 9, 'desk'], [9, w - 8, 'lobby'], [w - 8, w, 'soap']];
    for (const [a0, b0, kind] of K) {
      const a = a0 + 0.2, b = b0 - 0.2, mid = (a + b) / 2, big = kind === 'lobby';
      if (kind === 'show') jars(k, f, [a, b, F, c1], -0.05, 331, { deep: 6.5, people: 2, lit: 0.95 });
      else if (kind === 'books') fitOut(k, f, a, b, F, c1, -0.05, ['books'], 33);
      else parlour(k, f, [a, b, F, c1], -0.05, big ? 7.5 : 6, kind, 330 + Math.round(a));
      if (kind !== 'books') f.pane(a, b, F, c1, -0.05, 0.1, 1.15);
      front(f, a, b, F, c1, -0.05, { doors: big ? [mid - 4.6, mid + 2.7] : [mid - 0.95], transom: 2.7, step: 1.6, col: dk }), f.box('stone', b0 - 0.2, Math.min(w, b0 + 0.2), 0, c1, -0.4, 0.16, gr, true);
      if (big) revolver(f, mid, F, 2.6, 0.5, 1.3, rgb(120, 124, 126)), k.detail(() => f.box('conc', mid - 4.8, mid + 4.8, 0.1, 0.13, 1.9, 3.3, L(rgb(58, 58, 58)))), f.letters('qt', mid, 4.66, 0.44, { col: rgb(206, 208, 206), d: 0.16, t: 0.06, day: 0.05, night: 1.1 });
      notice(f, a + 0.2, 1.3, 0.34, 0.5, -0.03);
    }
  }
  const wing = [[4681.85, -1632.3], [4694, -1632.4], [4694, -1620.7], [4682.0, -1620.55]] as V2[];
  k.block('metal', wing, 5.4, 12.6, L(rgb(160, 162, 158), 1.5, 1.2), true, DECK);
  for (const wf of k.faces(wing)) {
    if (wf.n[0] > 0.9) continue;
    const h = { u0: 0.5, u1: wf.len - 0.5, y0: 6.1, y1: 12 };
    wf.glass(h.u0, h.u1, h.y0, h.y1, 0.03, { nu: 7, nv: 2, col: rgb(70, 92, 102), line: 0.035, use: 0 }), k.detail(() => { wf.frame(h, 0.03, 0.14, 0.14, L(rgb(150, 154, 152))); for (const y of [7.4, 8.1]) wf.box('metal', h.u0, h.u1, y, y + 0.05, 0.05, 0.16, L(STEEL)); }), wf.box('metal', 0, wf.len, 12.6, 12.85, -0.2, 0.12, L(rgb(130, 132, 130)), true);
    soffit(wf, 0.8, wf.len - 0.8, 5.4, -1.2, 4, { wall: -60 });
  }
  const wf = facing(k, wing, -1, 0);
  for (const u of [1.2, wf.len - 1.2]) { const p = wf.xz(u, -1); k.tube('conc', p[0], p[1], 0.35, 0, 5.4, col, 14); }
  // ---- the garden on both sides of the way in: great white bowls, boxes of conical evergreens, boulders in a dry bed, low green, a bench
  for (const [n, [u, d, q]] of ([[3.2, 1.6, 1.3], [6.6, 3.4, 1.05], [9.6, 1.4, 1.2], [33.6, 2.0, 1.25], [37, 3.6, 1.0], [45.5, 2.4, 1.3]] as [number, number, number][]).entries()) bowl(k, west.xz(u, d), q, 1100 + n * 7);
  for (const [n, u] of [11.6, 14, 40, 42.4].entries()) cones(west, u, 4.6, 1200 + n * 31);
  k.detail(() => {
    west.box('conc', 0.5, 15.8, 0, 0.06, 5.8, 8.4, L(rgb(88, 76, 62))), west.box('conc', 34.5, 49, 0, 0.06, 5.8, 8.4, L(rgb(88, 76, 62)));
    const G = rng(333);
    for (let i = 0; i < 60; i++) { const u = (i % 2 ? 34.8 : 0.8) + G() * 13.8, d = 6.2 + G() * 1.9, p = west.xz(u, d), q = 0.16 + G() * 0.34; lathe(k, 'stone', p[0], p[1], [[q, 0], [q * 1.05, q * 0.35], [q * 0.7, q * 0.72], [0.01, q * 0.82]], L(shade(rgb(150, 142, 130), 0.8 + G() * 0.35)), 7); }
    for (let i = 0; i < 44; i++) { const u = (i % 2 ? 34.8 : 0.8) + G() * 13.8, p = west.xz(u, (i % 3 ? 7.9 : 5.9) + G() * 0.5); k.shrub(p[0], 0, p[1], 0.3 + G() * 0.32, 1300 + i); }
    for (let i = 0; i < 12; i++) { const p = west.xz(-3.4 + (i % 6) * 1.1, 2.6 + Math.floor(i / 6) * 1.5 + (i % 2) * 0.5); k.shrub(p[0], 0, p[1], 0.95 + (i % 4) * 0.1, 1400 + i); }
    for (const [u, d, a] of [[22, 2.4, 0.3], [18.6, 3.2, 3.4], [28.4, 1.4, 1.7]]) { const p = west.at(u, 0.1, d); guest(k, p[0], p[1], p[2], a, false, rgb(66, 70, 82), rgb(26, 23, 22), 0.4); }
  });
  bench(west, 16.4, 18.4, 5.4), bench(west, 31, 33, 5.4), bollards(west, [19.5, 21.2, 22.9, 24.6, 26.3, 28], 6.4);
  for (const g of k.faces(ring)) if (g !== west && g !== east) { camera(g, 2, y0 - 0.3, 0); }
  k.cap('stone', ring, 0.1, L(rgb(166, 164, 158), 0.9, 0.9));
  west.letters('qt', west.len - 6.2, 97.6, 3.4, { col: rgb(56, 60, 66), side: rgb(40, 42, 46), d: 0.12, t: 0.16, day: 0.02, night: 1 });
  west.box('face', west.len - 6.6, west.len - 3.6, 101.4, 101.8, 0.12, 0.3, G(rgb(190, 44, 44), 0.05, 1.1));
}
