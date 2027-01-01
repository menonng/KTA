// The dark granite café on the corner of the main street and the brick house that leans on it (docs/districts/yeonnam.md). Measured on the 360° walk
// of 2025-06-13: the corner on v-m3 and v-m4, both from across the lane, the street side on v-k4.
import { I } from '../../indoors';
import { Face, outward, rgb, rng, shade, type Hole, type Kit, type V2, type V3 } from '../../kit';
import { ashtray, bench, bollard, camera, coping, door as glassDoor, easel, grille, meters, notice, number, pipe, pot, roofKit, unit, win } from '../itaewon/extras';
import { chair, coffee, inside, room, storeyOf } from '../itaewon/rooms';
import { blade, DARK, G, L, lightbox, roofGear } from './parts';

/** The face between two corners of a ring, looking out. */
const between = (k: Kit, ring: V2[], a: V2, b: V2) => {
  const near = (p: V2, q: V2) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.3;
  const r = outward(ring), i = r.findIndex((p, j) => { const q = r[(j + 1) % r.length]; return (near(p, a) && near(q, b)) || (near(p, b) && near(q, a)); });
  return new Face(k, r[i], r[(i + 1) % r.length]);
};
/**
 * The café on the corner of 동교로: bands of dark flamed granite with great windows between them on three floors, a white cornice that kinks up to the
 * corner, a storey of grey brick over it; down the street the brick comes to the ground, five storeys of deep windows.
 */
export function graniteCafe(k: Kit) {
  const ring: V2[] = [[-201.15, -49.8], [-206.85, -44.3], [-209.3, -47.15], [-211.45, -45.65], [-218.4, -52.9], [-214.05, -59.25], [-209.4, -59.1]];
  const st = rgb(76, 76, 75), S = L(st, 1.5, 1.05), IN = L(shade(st, 0.7)), br = rgb(90, 91, 88), B = L(br), glassC = rgb(70, 78, 80), H = 15.6, white = L(rgb(176, 174, 168), 1.6, 1.2);
  const main = between(k, ring, [-218.4, -52.9], [-214.05, -59.25]), side = between(k, ring, [-214.05, -59.25], [-209.4, -59.1]), long = between(k, ring, [-209.4, -59.1], [-201.15, -49.8]);
  const cut = 4.75;
  const left = Math.hypot(main.a[0] + 214.05, main.a[1] + 59.25) < 0.5; // (is the corner this face's left end?)
  const U = (u: number, v: number): V2 => (left ? [u, v] : [main.len - v, main.len - u]);
  const left0 = (f: Face) => Math.hypot(f.a[0] + 201.15, f.a[1] + 49.8) < 0.5; // (does the long face begin at its far end?)
  // the café: three open storeys behind the glass, the counter on the back wall, seats along every window
  const plan: V2[] = [[-216.65, -55.46], [-214.05, -59.25], [-209.4, -59.1], [-201.6, -50.3], [-206.85, -45], [-209.3, -50.25]].map(([x, z]) => [x * 0.96 + -209.5 * 0.04, z * 0.96 + -52.5 * 0.04] as V2);
  const pot2 = rgb(118, 86, 60);
  for (const [y0, y1] of [[0.37, 3.72], [4.4, 7.45], [8.15, 10.9]] as V2[]) storeyOf(k, plan, y0, y1, [0, 1, 2], { floor: rgb(112, 86, 64), wall: rgb(108, 100, 92), ceil: rgb(70, 68, 66), lit: 1.2, t: 0.05 });
  coffee(k, long, [0.3, long.len - 0.2, 0.37, 3.72], -0.35, 263, { deep: 6, bare: true, bar: left0(long) ? [0.7, 4.0] : [long.len - 4.0, long.len - 0.7], people: 0.5, lamp: 3.4, wood: pot2 });
  const seats = (f: Face, a: number, b: number, y0: number, H0: number, seed: number, step: number, rows: number[]) => k.detail(() => {
    const q = inside(k, f, y0, -0.35), T = rng(seed);
    for (const [j, v] of rows.entries()) for (let u = a + 0.9 + j * 0.5; u < b - 0.6; u += step) {
      q.table(u, v, 0.36, 0.73, rgb(150, 116, 80)), q.box(u - 0.1, u - 0.02, 0.73, 0.83, v, v + 0.08, rgb(200, 194, 184)), q.drop(u, H0 - 1.05, v, H0, 0.13, rgb(255, 220, 164), 3.4);
      for (const s of [-1, 1]) { chair(q, u + s * 0.62, v, s < 0 ? 2 : 3, rgb(64, 54, 48)); if (T() < 0.45) q.who(u + s * 0.6, v, -s * 1.57, true, 0.44, Math.floor(T() * 9)); }
      if (T() < 0.7) q.box(u + 0.06, u + 0.3, 0.73, 0.745, v - 0.12, v + 0.06, rgb(46, 50, 58));
    }
  });
  seats(main, ...U(0.3, 4.2), 0.37, 3.3, 7, 2.1, [1.1]), seats(side, 0.5, side.len - 0.4, 0.37, 3.3, 11, 2.1, [1.1]);
  seats(main, ...U(0.3, 4.2), 4.4, 3.0, 13, 2.0, [1.0, 2.8]), seats(side, 0.5, side.len - 0.4, 4.4, 3.0, 17, 2.0, [1.0]), seats(long, 0.6, long.len - 0.6, 4.4, 3.0, 19, 2.1, [1.0, 3.6]);
  seats(side, 0.5, side.len - 0.4, 8.15, 2.75, 23, 2.0, [1.0]), seats(long, 0.6, long.len - 0.6, 8.15, 2.75, 29, 2.4, [1.0]);
  /** Granite bands with windows between u0 and u1, the café behind the lowest. */
  const cafe = (f: Face, u0: number, u1: number, bays: V2[], door = -1) => {
    const rows: V2[] = [[0.55, 3.55], [5.0, 7.35], [8.75, 10.55]], holes: Hole[] = bays.flatMap(([a, b]) => rows.map(([y0, y1]) => ({ u0: a, u1: b, y0, y1 })));
    f.wall('stone', u0, u1, 0, 11.3, holes, S);
    for (const h of holes) {
      f.reveal('stone', h, 0.35, IN);
      if (h.y0 < 6 || f !== main) f.pane(h.u0, h.u1, h.y0, h.y1, -0.33, 0.08, 0.9);
      else f.glass(h.u0, h.u1, h.y0, h.y1, -0.33, { nu: 2, nv: 1, col: f === main ? rgb(122, 112, 136) : glassC, line: 0.03, dark: true, use: 2 });
      k.detail(() => f.frame(h, -0.36, 0.06, 0.08, L(DARK), { u: h.u1 - h.u0 > 2.9 ? [h.u0 + (h.u1 - h.u0) / 3, h.u0 + ((h.u1 - h.u0) * 2) / 3] : [(h.u0 + h.u1) / 2] }));
    }
    // (the wall's own inner side, seen across the corner through another window)
    for (const [y0, y1] of rows) {
      const e = [u0 + 0.3, ...bays.flat(), u1 - 0.3]; for (let i = 0; i < e.length; i += 2) if (e[i + 1] > e[i] + 0.02) k.quad('inn', f.at(e[i + 1], y0, -0.4), f.at(e[i], y0, -0.4), f.at(e[i], y1, -0.4), f.at(e[i + 1], y1, -0.4), I(rgb(104, 96, 88), 1.5, 0, -1), [[2000, 0], [2000 + e[i + 1] - e[i], 0], [2000 + e[i + 1] - e[i], y1 - y0], [2000, y1 - y0]]);
      k.quad('inn', f.at(u1 - 0.3, y0 - 0.2, -0.4), f.at(u0 + 0.3, y0 - 0.2, -0.4), f.at(u0 + 0.3, y0, -0.4), f.at(u1 - 0.3, y0, -0.4), I(rgb(104, 96, 88), 1.5, 0, -1), [[2000, 0], [2000 + u1 - u0, 0], [2000 + u1 - u0, 0.2], [2000, 0.2]]);
    }
    // the bands stand a little proud of the piers and throw their joints
    for (const y of [3.75, 7.55]) f.box('stone', u0, u1, y, y + 1.05, -0.05, 0.07, S);
    k.detail(() => {
      if (f === main) for (const [i, [h0, y0]] of ([[0.32, 9.1], [0.62, 9.35]] as V2[]).entries()) f.wire('metal', [[bays[0][0] + 0.15, y0, -0.3], [bays[0][0] + (bays[0][1] - bays[0][0]) * h0, y0 + 0.45, -0.3], [bays[0][1] - 0.15, y0 - 0.1 * i, -0.3]], 0.03, L(rgb(84, 76, 98)));
      for (const [i, [a]] of bays.entries()) for (const y of [3.0, 6.6, 9.9]) {
        f.box('metal', a - 0.3, a - 0.18, y, y + 0.34, 0.02, 0.14, L(DARK), true);
        if (i || y > 4) f.wash(a - 0.5, a + 0.05, y - 0.05, y - 1.3, 0.02, rgb(50, 40, 24)), f.wash(a - 0.36, a - 0.1, y - 0.05, y - 1.0, 0.024, rgb(56, 44, 27));
      }
      if (door >= 0) {
        f.box('metal', door, door + 1.15, 0.36, 3.3, -0.05, 0.06, L(rgb(52, 50, 48)));
        for (const [a, b, y0, y1] of [[0.1, 1.05, 0.5, 1.45], [0.1, 1.05, 2.75, 3.2]]) f.frame({ u0: door + a, u1: door + b, y0, y1 }, 0.065, 0.035, 0.02, L(rgb(70, 66, 62)));
        f.box('metal', door + 0.16, door + 0.19, 1.2, 2.1, 0.12, 0.15, L(rgb(150, 132, 96)), true); for (const y of [1.28, 2.0]) f.box('metal', door + 0.165, door + 0.185, y, y + 0.03, 0.05, 0.13, L(rgb(150, 132, 96)));
        f.letters('y_open', door + 0.57, 2.31, 0.11, { col: rgb(74, 52, 40), d: 0.085, t: 0.004, day: 0.03, night: 0.3 });
        f.plate('face', Array.from({ length: 14 }, (_, i) => [door + 0.57 + Math.cos(i * 0.449) * 0.24, 2.35 + Math.sin(i * 0.449) * 0.24] as V2), 0.06, 0.08, G(rgb(196, 170, 130), 0.12, 0.6), L(DARK));
      }
    });
    for (let i = 0; i < 2; i++) f.box('stone', u0, u1, 0, 0.36 - i * 0.18, 0, 0.35 + i * 0.32, L(rgb(110, 110, 108)));
  };
  cafe(main, ...U(0, cut), [U(1.05, cut - 0.25)], left ? 0.08 : main.len - 1.0);
  cafe(side, 0, side.len, [[0.7, side.len - 0.35]]);
  cafe(long, 0, long.len, [[0.4, 4.2], [5.0, 8.4], [9.2, long.len - 0.5]]);
  // the white cornice: rises towards the corner, a thin dark line under it
  for (const [f, a, b, y0, y1] of [[main, ...U(0, cut), left ? 12.0 : 11.55, left ? 11.55 : 12.0], [side, 0, side.len, 12.0, 12.0], [long, 0, long.len, 12.0, 12.0]] as [Face, number, number, number, number][]) {
    f.plate('conc', [[a, 11.3], [b, 11.3], [b, y1 + 0.25], [a, y0 + 0.25]], -0.1, 0.16, white, white, 'conc');
    f.plate('metal', [[a - 0.1, y0 + 0.25], [b + 0.1, y1 + 0.25], [b + 0.1, y1 + 0.4], [a - 0.1, y0 + 0.4]], -0.1, 0.32, L(DARK));
  }
  if (left) { // the white band comes down over the third-floor window in a wedge, a dark line under it
    main.plate('conc', [[1.5, 11.32], [cut, 11.32], [cut, 9.1], [1.5, 11.0]], -0.02, 0.1, white, white, 'conc');
    k.detail(() => main.wire('metal', [[1.5, 10.98, 0.08], [cut, 9.08, 0.08]], 0.09, L(DARK)));
  }
  // the brick storey over it and the brick house beside it
  const storey = (f: Face, a: number, b: number, n: number) => {
    const w = (b - a) / n, holes = Array.from({ length: n }, (_, i) => ({ u0: a + i * w + w * 0.16, u1: a + (i + 1) * w - w * 0.16, y0: 13.0, y1: 14.5 }));
    f.wall('brick', a, b, 11.9, H, holes, B);
    for (const h of holes) win(k, f, h, { deep: 0.3, m: 'brick', wall: L(shade(br, 0.7)), col: rgb(84, 118, 118), nu: 3, frame: rgb(168, 168, 164), use: 0 });
  };
  storey(main, ...U(0, cut), 1);
  storey(side, 0, side.len, 1);
  storey(long, 0, long.len, 3);
  {
    const f = main, [a, b] = U(cut, main.len), top = 16.6, holes: Hole[] = [4.6, 7.6, 10.6, 13.6].map((y) => ({ u0: a + 0.45, u1: b - 0.45, y0: y, y1: y + 1.75 })), door: Hole = { u0: a + 0.35, u1: b - 0.35, y0: 0.05, y1: 3.2 };
    f.wall('brick', a, b, 0, top, [...holes, door], B, 0.02);
    for (const h of holes) win(k, f, h, { deep: 0.5, m: 'brick', wall: L(shade(br, 0.6)), col: rgb(54, 58, 62), nu: 2, use: 0, d: 0.02 });
    f.reveal('brick', door, 1.6, L(shade(br, 0.6)), 0.02);
    // the entry of the singing rooms: a lit stair going down behind glass doors, posters, a list of the floors
    room(k, f, door.u0, door.u1, 0.05, 2.5, -1.56, 4.5, { floor: rgb(92, 88, 86), wall: rgb(112, 92, 104), ceil: rgb(120, 116, 112), lamps: 'lines', lit: 1.2 });
    f.pane(door.u0, door.u1, 0.05, 2.5, -1.5, 0.08, 0.8), glassDoor(k, f, door.u0 + 0.06, door.u1 - 0.06, 0.05, 2.4, -1.48, { leaves: 2 });
    k.detail(() => {
      const q = inside(k, f, 0.05, -1.56), w = door.u1 - door.u0;
      for (let i = 0; i < 9; i++) q.box(door.u0 + w * 0.5, door.u1 - 0.05, i * 0.17, (i + 1) * 0.17, 1.5 + i * 0.28, 4.4, rgb(130, 126, 122));
      for (let i = 0; i < 3; i++) q.box(door.u0 + 0.02, door.u0 + 0.05, 1.1, 1.9, 0.7 + i * 0.9, 1.3 + i * 0.9, [rgb(150, 74, 90), rgb(76, 84, 130), rgb(190, 150, 80)][i], 0.6);
      q.who(door.u0 + 0.6, 1.9, 0.4);
      f.box('lamp', door.u0 + 0.2, door.u1 - 0.2, 3.17, 3.19, -1.1, -0.7, { col: rgb(255, 240, 214) }, true);
      for (let i = 0; i < 2; i++) f.box('stone', door.u0, door.u1, 0, 0.05 + i * 0.02, -1.5 + i, -0.5 + i * 0.5, L(rgb(104, 104, 102), 0.6, 0.3));
    });
    notice(k, f, left ? a + 0.12 + 0.05 : b - 0.17, 3.0, 0.1, 0.1, 0.03), notice(k, f, door.u1 + 0.17, 1.55, 0.28, 0.42, 0.03, rgb(170, 60, 84), rgb(214, 206, 196)), number(k, f, door.u0 - 0.18, 2.5, 0.03);
    pipe(k, f, left ? b - 0.1 : a + 0.1, 0.2, top, { col: rgb(86, 84, 84) }), camera(k, f, left ? b - 0.4 : a + 0.4, 4.35, 0.02);
    f.rect('metal', door.u0, door.u1, 2.5, 3.2, -1.5, L(DARK));
    lightbox(f, a + 0.1, b - 0.1, 3.35, 4.1, 0.02, 0.22, rgb(30, 28, 34), { day: 0.1, night: 0.4 });
    f.letters('y_coin', (a + b) / 2, 3.5, 0.42, { col: rgb(214, 176, 62), side: rgb(150, 60, 70), d: 0.22, t: 0.07, day: 0.2, night: 1.5, fit: (b - a) * 0.8 });
    blade(k, f, left ? b - 0.12 : a + 0.12, 4.4, 5.5, 0.15, 0.7, rgb(186, 52, 92), (s) => { s.letters('y_coin2', s.len / 2, 4.8, 0.26, { col: rgb(246, 236, 240), d: 0.004, t: 0.01, day: 0.3, night: 1.4 }); });
    blade(k, f, left ? a + 0.12 : b - 0.12, 0.9, 3.1, 0.12, 0.42, rgb(206, 203, 196), (s) => { s.letters('y_noraebang', s.len / 2, 2.6, 0.24, { col: rgb(176, 56, 60), d: 0.004, t: 0.01, day: 0.1, night: 0.5, down: 1.3 }); });
    k.detail(() => { f.box('metal', a, b, top, top + 0.1, -0.3, 0.08, L(rgb(150, 150, 150))); });
  }
  for (const f of k.faces(ring)) {
    if ([main, side, long].some((q) => Math.hypot(q.a[0] - f.a[0], q.a[1] - f.a[1]) < 0.1)) continue;
    const n = Math.max(1, Math.floor(f.len / 3)), holes: Hole[] = f.len < 3 ? [] : Array.from({ length: n }, (_, i) => [4.6, 7.6, 10.6].map((y) => ({ u0: ((i + 0.5) * f.len) / n - 0.6, u1: ((i + 0.5) * f.len) / n + 0.6, y0: y, y1: y + 1.4 }))).flat();
    f.wall('brick', 0, f.len, 0, H, holes, B);
    for (const h of holes) win(k, f, h, { deep: 0.14, m: 'brick', wall: IN, col: glassC, nu: 2, use: 0, frame: rgb(150, 150, 148) });
    if (f.len < 2.5) continue;
    for (let i = 0; i < n; i += 2) unit(k, f, Math.min(f.len - 0.6, ((i + 0.5) * f.len) / n + 1.05), 7.4, 0), unit(k, f, Math.min(f.len - 0.6, ((i + 0.5) * f.len) / n + 1.05), 4.4, 0);
    pipe(k, f, 0.3, 0, H, { col: rgb(96, 94, 94) }), meters(k, f, f.len - 1.2, 1.1, 3), grille(k, f, f.len / 2 - 0.4, f.len / 2 + 0.4, 2.6, 3.2, 0);
  }
  k.roof('brick', ring, H, 0.8, 0.25, B, L(rgb(98, 106, 96), 2.4, 2.4));
  roofGear(k, long, 7.5, -6, H - 0.8, 263);
  for (const f of k.faces(ring)) coping(k, f, H, { col: rgb(122, 122, 120) });
  roofKit(k, long, 2, 6.5, -6, -2, H - 0.8, 41, 3);
  // its name in solid letters at the street end of the third floor, a lit one behind the glass
  const mid = (U(0, cut)[0] + U(0, cut)[1]) / 2;
  main.letters('y_hollos', mid + (left ? 1.2 : -1.2), 10.45, 0.34, { col: rgb(166, 48, 60), side: rgb(90, 28, 34), d: 0.1, t: 0.1, day: 0.1, night: 1.2, fit: 1.9 });
  side.letters('y_hollos', side.len / 2, 4.0, 0.42, { col: rgb(226, 222, 214), side: rgb(110, 108, 104), d: 0.08, t: 0.08, day: 0.12, night: 1.2, fit: 2.8 });
  long.letters('y_hollos', 6.6, 4.0, 0.42, { col: rgb(226, 222, 214), side: rgb(110, 108, 104), d: 0.08, t: 0.08, day: 0.12, night: 1.2, fit: 2.8 });
  // before the café: a landing of granite, olives in clay pots, a bench under the window, a board on legs, bollards at the corner
  const at = (u: number, d: number): V2 => main.xz(left ? u : main.len - u, d);
  for (const [i, u] of [2.0, 4.35].entries()) { const p = at(u, 0.95); pot(k, p[0], 0, p[1], 0.27, 0.5, 263 + i, { col: rgb(142, 132, 116), tall: 1.35, green: 0.3 }); }
  for (const [i, u] of [0.55, side.len - 0.5].entries()) { const p = side.xz(u, 0.95); pot(k, p[0], 0, p[1], 0.24, 0.44, 283 + i, { col: rgb(84, 82, 80), tall: i ? 0 : 1.1, green: 0.4 }); }
  bench(k, main, ...U(2.55, 3.95), 0.18, 0.36, rgb(128, 92, 62)), easel(k, main, left ? 1.45 : main.len - 1.45, 0.95, 0.2), ashtray(k, ...((q) => [q[0], 0, q[1]] as V3)(at(4.75, 0.9)));
  for (const u of [0.4, 4.4, 8.4, 12]) { const q = long.xz(u, 0.95); pot(k, q[0], 0, q[1], 0.2, 0.4, Math.round(u * 17), { col: rgb(84, 82, 80), green: 0.4 }); }
  for (const u of [0.9, 2.6]) { const q = side.xz(u + 0.5, 2.2); bollard(k, q[0], 0, q[1], { h: 0.85, r: 0.06, col: rgb(54, 56, 58), band: rgb(190, 186, 176) }); }
  notice(k, main, left ? 4.5 : main.len - 4.5, 1.7, 0.16, 1.5, 0.1, rgb(196, 192, 184), rgb(150, 60, 64)), camera(k, side, side.len - 0.25, 3.5, 0.08);
  k.detail(() => {
    // letters on the glass, lamps in the white cornice, a cable from the pole's side
    side.letters('y_hollos', side.len / 2, 1.5, 0.13, { col: rgb(214, 208, 196), d: -0.3, t: 0.005, day: 0.08, night: 0.6 });
    for (const [f, a, b] of [[main, ...U(0.4, cut - 0.3)], [side, 0.5, side.len - 0.4], [long, 0.5, long.len - 0.5]] as [Face, number, number][]) for (let u = a; u < b; u += 1.5) f.wash(u - 0.1, u + 1.1, 11.35, 12.0, 0.17, rgb(54, 46, 32));
    for (const f of [main, side, long]) f.wash(f === main ? U(0, cut)[0] : 0, f === main ? U(0, cut)[1] : f.len, 0.37, 0.05, 0.36, rgb(40, 30, 18));
  });
}
