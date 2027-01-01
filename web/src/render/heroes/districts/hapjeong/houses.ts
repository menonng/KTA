// The small architect-built houses of 합정동, 당인동 and 상수 (docs/districts/hapjeong.md).
import { ball, guest, I, room, shelves, table } from '../../indoors';
import { Face, inset, rgb, shade, type Hole, type Kit, type Look, type V2, type V3 } from '../../kit';
import { DARK, L, mix, rail, sheet, cooler } from './parts';
import { aboard, ALU, bamboo, bed, bench, bike, bollard, cable, camera, can, chair, fit, gas, grate, guard, hoops, INK, IRON, leaf, louvre, manhole, OAK, pipe, pot, power, sheetOf, shopfront, spots, stand, tree, vent } from './street';

/** The cones left by the ties of a concrete wall's forms, two to a board of 1.2 by 0.9 m. */
function ties(k: Kit, f: Face, u0: number, u1: number, y0: number, y1: number, not: Hole[] = [], d = 0.003) {
  const l = L(rgb(112, 109, 101));
  k.detail(() => {
    for (let u = u0 + 0.3; u < u1; u += 0.6) for (let y = y0 + 0.45; y < y1; y += 0.9)
      if (!not.some((h) => u > h.u0 - 0.08 && u < h.u1 + 0.08 && y > h.y0 - 0.08 && y < h.y1 + 0.08)) f.plate('conc', [[u - 0.022, y], [u - 0.011, y - 0.019], [u + 0.011, y - 0.019], [u + 0.022, y], [u + 0.011, y + 0.019], [u - 0.011, y + 0.019]], d, d, l);
  });
}
/** Steps between two points, w wide, n of them. */
function steps(k: Kit, a: V3, b: V3, across: V2, w: number, n: number, l: Look, m: 'conc' | 'stone' = 'conc') {
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, h = (b[1] - a[1]) / n, c: V3 = [mix(a[0], b[0], t), a[1] + (i + 0.5) * h, mix(a[2], b[2], t)], go = Math.hypot(b[0] - a[0], b[2] - a[2]) / n + 0.03;
    k.bar(m, [c[0] - (across[0] * w) / 2, c[1], c[2] - (across[1] * w) / 2], [c[0] + (across[0] * w) / 2, c[1], c[2] + (across[1] * w) / 2], go, Math.abs(h) + 0.02, l, [0, 1, 0]);
  }
}

/** A window: hole, reveal, glass, frame with a post and a bar. */
function win(k: Kit, f: Face, h: Hole, o: { deep?: number; post?: number; bar?: number; col?: Look; m?: 'conc' | 'brick'; d?: number; glass?: [number, number, number]; use?: number } = {}) {
  const deep = o.deep ?? 0.2, d = o.d ?? 0, fr = L(rgb(58, 60, 62));
  f.reveal(o.m ?? 'conc', h, deep, o.col ?? L(rgb(90, 90, 88)), d);
  f.glass(h.u0, h.u1, h.y0, h.y1, d - deep, { nu: 1, nv: 1, col: o.glass ?? rgb(70, 88, 102), line: 0.02, use: o.use ?? 0 });
  k.detail(() => f.frame(h, d - deep, 0.06, 0.07, fr, { u: o.post ? [o.post] : [], y: o.bar ? [o.bar] : [] }));
}

/** A window over the street with its room behind it, in a wall standing `d` out. */
function upstairs(k: Kit, f: Face, h: Hole, d: number, l: Look, trade: 'office' | 'music' | 'books', posts: number[], seed: number) {
  f.reveal('conc', h, 0.22, l, d), fit(k, f, h.u0, h.u1, h.y0, h.y1, d - 0.2, [trade], seed, rgb(192, 186, 174)), k.detail(() => f.frame(h, d - 0.2, 0.05, 0.08, INK, { u: posts }));
}
/**
 * Four storeys of grey stucco on a lane corner (2020): each floor a band with a drip edge, one window to a floor wandering
 * across the front, the corner lifted off the ground over an open stair.
 */
export function stuccoCorner(k: Kit) {
  const nw: V2 = [-734.65, 1161.15], ne: V2 = [-722.9, 1165.0], se: V2 = [-725.8, 1172.95], sw: V2 = [-737.45, 1168.85];
  const W = new Face(k, nw, sw), S = new Face(k, sw, se), E = new Face(k, se, ne), N = new Face(k, ne, nw), q = W.len / 9.35, g = rgb(134, 135, 131), C = L(g), IN = L(shade(g, 0.75)), Y = [2.5, 5.35, 8.35, 12.2];
  const holes: Hole[] = [{ u0: 4.1 * q, u1: 7.5 * q, y0: 3.45, y1: 5.31 }, { u0: 2 * q, u1: 4.95 * q, y0: 6.4, y1: 8.31 }, { u0: 6.8 * q, u1: 8.2 * q, y0: 9.6, y1: 11.1 }];
  // (each band stands a finger's width out over the one below, a dark groove between them)
  for (let i = 0; i < 3; i++) {
    const y0 = Y[i], y1 = Y[i + 1], yt = Math.round((y1 - 0.05) * 1000) / 1000, d = 0.03 * (i + 1), h = holes[i];
    W.wall('conc', -d, W.len + d, y0, yt, [h], C, d);
    if (i < 2) upstairs(k, W, h, d, IN, i ? 'music' : 'office', [i ? h.u0 + 0.95 : h.u1 - 0.85], 3 + i); else win(k, W, h, { d, col: IN, bar: h.y0 + 0.35 });
    if (i === 0) W.box('metal', h.u1 - 0.85, h.u1, y0 + 1.85, y0 + 1.9, d - 0.2, d - 0.1, L(DARK)), W.box('metal', h.u1 - 0.85, h.u1, 4.1, 4.16, d - 0.2, d - 0.12, L(DARK));
    if (i === 1) W.box('metal', h.u0, h.u0 + 0.95, 7.05, 7.11, d - 0.2, d - 0.12, L(DARK));
    const slit: V2[] = [[0.75, 3.93], [2.05, 3.9], [2.25, 3.99], [3.0, 3.74], [2.8, 3.42], [1.15, 3.47]];
    sheet(k, S, 'conc', [[-d, y0], [S.len + d, y0], [S.len + d, y1 - 0.05], [-d, y1 - 0.05]], i ? [] : [slit], d, C);
    if (!i) {
      slit.forEach((p, j) => { const n = slit[(j + 1) % slit.length]; k.quad('conc', S.at(...p, d), S.at(...n, d), S.at(...n, d - 0.3), S.at(...p, d - 0.3), IN); });
      // (no glass: the stair's warm wall a little way behind it)
      sheet(k, S, 'inn', [[0.6, 3.3], [3.2, 3.3], [3.2, 4.1], [0.6, 4.1]], [], d - 1.1, I(rgb(150, 112, 74), 1, 0.5)), S.box('inn', 0.9, 2.9, 3.98, 4.01, -0.9, -0.87, I(rgb(255, 206, 140), 0.6, 2.4));
    }
    const eh: Hole[] = i ? [{ u0: 0.5, u1: 1.5, y0: 5.2 + (i - 1) * 3, y1: 6.5 + (i - 1) * 3 }].filter((v) => v.y0 > y0 && v.y1 < y1) : [];
    E.wall('conc', -d, i === 2 ? 4.3 : E.len + d, y0, yt, eh, C, d);
    for (const v of eh) win(k, E, v, { d, col: IN });
    const nh: Hole[] = [[{ u0: 2.5, u1: 3.6, y0: 4.05, y1: 5.2 }, { u0: 8.3, u1: 11.2, y0: 4.05, y1: 5.2 }], [{ u0: 2.5, u1: 5, y0: 7, y1: 8.2 }], []][i];
    N.wall('conc', -d, N.len + d, y0, i === 2 ? 9.0 : yt, nh, C, d);
    for (const v of nh) v.u1 - v.u0 > 2 ? upstairs(k, N, v, d, IN, i ? 'music' : 'office', [v.u0 + 1], 7 + i) : win(k, N, v, { d, col: IN });
    for (const f of [W, S, E, N]) f.rect('conc', 0, f.len, y1 - 0.05, y1, d - 0.05, L(shade(g, 0.4)));
    k.quad('conc', W.at(W.len + d, y0, d), W.at(-d, y0, d), W.at(-d, y0, 0), W.at(W.len + d, y0, 0), IN);
    k.quad('conc', S.at(S.len + d, y0, d), S.at(-d, y0, d), S.at(-d, y0, 0), S.at(S.len + d, y0, 0), IN);
  }
  // top: set back behind a roof terrace on the north, its west wall kept standing at the lane
  const back = new Face(k, N.xz(0, -4.1), N.xz(N.len, -4.1)), top = [N.xz(0, -4.1), N.xz(N.len, -4.1), sw, se];
  back.wall('conc', 0, back.len, 8.6, 12.2, [{ u0: 6.1, u1: 9.5, y0: 8.7, y1: 10.9 }], C);
  win(k, back, { u0: 6.1, u1: 9.5, y0: 8.7, y1: 10.9 }, { col: IN, post: 7.2 });
  k.roof('conc', top, 12.2, 0.5, 0.25, L(shade(g, 0.8)));
  k.cap('conc', [ne, nw, N.xz(N.len, -4.1), N.xz(0, -4.1)], 8.62, L(rgb(150, 148, 142), 0.4, 0.4));
  k.block('conc', [N.xz(N.len - 0.25, -0.25), N.xz(N.len, -0.25), N.xz(N.len, -4.1), N.xz(N.len - 0.25, -4.1)], 8.6, 12.2, C);
  rail(k, N, [[0.1, 9.0, -0.12], [N.len - 0.3, 9.0, -0.12]], 0.75, L(DARK), 2, 0.6);
  const c = S.xz(7, -3.6);
  k.box('conc', c[0], 11.7, c[1], 1, 1.2, 1, 0.33, C);
  // the ground floor under it, 1.5 m in at the stair
  const u7 = 7.55 * q;
  W.wall('conc', 0, u7, 0, Y[0], [{ u0: 2.75 * q, u1: 7.2 * q, y0: 0.12, y1: 2.42 }], C);
  const cafe = { u0: 2.75 * q, u1: 7.2 * q, y0: 0.12, y1: 2.42 };
  shopfront(k, W, cafe, { trades: ['cafe'], seed: 5, d: -0.25, lining: IN, posts: [5.95 * q], doors: [[6.02 * q, 7.14 * q, 'r']], tint: rgb(196, 176, 150) });
  k.detail(() => {
    // the long pale table at the window, people at it, a tube of light over it, an orange column behind
    W.box('inn', 2.95 * q, 5.6 * q, 0.84, 0.88, -1.15, -0.62, I(rgb(214, 218, 210), 0.9));
    for (const u of [3.0, 4.3, 5.52]) for (const v of [-1.1, -0.68]) W.box('inn', u * q - 0.015, u * q + 0.015, 0.12, 0.84, v, v + 0.03, I(rgb(196, 200, 194), 0.9));
    for (const [u, t] of [[3.5, 3.1], [5.0, 2.9]]) { const p = W.at(u * q, 0.56, -1.6); guest(k, p[0], p[1], p[2], Math.atan2(W.n[0], W.n[1]), true, rgb(120, 104, 88), rgb(44, 33, 28), 1.4); W.box('inn', u * q - 0.18, u * q + 0.18, 0.52, 0.56, -1.75, -1.42, I(rgb(150, 112, 76), 1.4)); W.box('inn', u * q - 0.03, u * q + 0.03, 0.12, 0.52, -1.62, -1.56, I(rgb(50, 50, 50), 1.4)); void t; }
    W.box('inn', 2.95 * q, 5.4 * q, 2.2, 2.235, -1.2, -1.165, I(rgb(255, 214, 150), 0.6, 3.2)), W.box('inn', 4.55 * q, 4.8 * q, 0.12, 2.4, -2.6, -2.35, I(rgb(178, 88, 44), 2.2));
    W.letters('hapjeong_gam', 4.15 * q, 0.5, 0.28, { col: rgb(214, 212, 206), d: -0.235, t: 0, day: 0.12, night: 0.5 });
    sheetOf(k, W, 'hj_hours', 5.35 * q, 1.35, 0.62, -0.235, { rim: null, night: 0.25 });
    // the café's orange box at the far corner, a double lamp, a camera
    W.box('metal', -0.05, 1.05, 2.62, 2.95, 0.03, 0.17, L(rgb(178, 84, 42)));
    W.letters('hapjeong_gam', 0.5, 2.72, 0.13, { col: rgb(214, 208, 200), d: 0.175, t: 0, day: 0.12, night: 0.8 });
    for (const [u, y] of [[7.15, 2.86], [7.32, 2.86], [7.2, 3.02]]) W.box('lamp', u * q, u * q + 0.1, y, y + 0.1, 0.05, 0.13, L(rgb(255, 214, 160)));
  });
  const st = 1.45, b = new Face(k, S.xz(0, -st), S.xz(8.1, -st));
  b.rect('conc', 0, 8.1, 0, Y[0], 0, C);
  b.wash(0.2, 6.5, Y[0], 0.4, 0.02, rgb(120, 84, 46));
  k.quad('conc', W.at(u7, 0, 0), W.at(u7, 0, -0.01), W.at(u7, Y[0], -0.01), W.at(u7, Y[0], 0), C);
  // flush wall below the upper half of the flight, a recessed door, open parking under the far end
  S.plate('conc', [[4.1, 0], [8.1, 0], [8.1, Y[0]], [7.5, Y[0]], [4.1, 1.05]], -0.25, 0, C, C, 'conc');
  S.rect('conc', 8.1, 10.3, 0, Y[0], -0.9, C), S.box('metal', 8.35, 9.45, 0, 2.15, -0.9, -0.84, L(rgb(70, 72, 74)));
  leaf(k, S, 8.42, 9.38, 0.04, 2.1, -0.86, L(rgb(92, 95, 97)), 'l'), S.pane(8.5, 9.3, 0.3, 2.0, -0.83, 0.4, 1.3), sheetOf(k, S, 'hj_info', 9.85, 1.25, 0.5, -0.89), sheetOf(k, S, 'hj_cctv', 10.1, 1.95, 0.24, -0.89, { rim: null });
  spots(k, [S.at(8.9, Y[0] - 0.012, -0.45), S.at(1.1, Y[0] - 0.012, -0.7), S.at(2.6, Y[0] - 0.012, -0.7)], 0.06);
  const E1 = new Face(k, S.xz(10.3, 0), S.xz(10.3, -8.1));
  E1.rect('conc', 0, 8.1, 0, Y[0], 0, C);
  const nh0 = { u0: 6.1, u1: 10.4, y0: 0.06, y1: 2.35 };
  N.wall('conc', 2.1, N.len, 0, Y[0], [nh0], C), shopfront(k, N, nh0, { trades: ['books'], seed: 9, d: -0.2, lining: IN, posts: [7.5, 8.95], doors: [[7.53, 8.92, 'l']], tint: rgb(186, 176, 160) });
  k.cap('conc', [nw, ne, se, sw], Y[0], L(shade(g, 0.86)), true);
  for (let i = 0; i < 13; i++) S.box('conc', 2.3 + i * 0.27, 2.62 + i * 0.27, 0.1 + i * 0.175, 0.18 + i * 0.175, -st, -0.12, L(rgb(150, 150, 146)), true), k.detail(() => S.box('metal', 2.3 + i * 0.27, 2.325 + i * 0.27, 0.165 + i * 0.175, 0.185 + i * 0.175, -st, -0.11, IRON));
  k.bar('conc', S.at(2.3, 0, -0.8), S.at(5.9, 2.3, -0.8), 0.9, 0.12, L(rgb(120, 120, 116)));
  k.detail(() => {
    for (let i = 0; i < 14; i++) S.box('metal', 2.4 + i * 0.27, 2.415 + i * 0.27, 0.15 + i * 0.175, Y[0], -0.14, -0.12, L(rgb(150, 152, 152)));
    S.wire('metal', [[1.6, 0.8, -st + 0.12], [2.3, 0.95, -st + 0.12], [5.7, 3.1, -st + 0.12]], 0.05, L(DARK));
  });
  // sills under the windows, a thin steel edge on the top, rain pipes, gas, machines and vents round the back
  k.detail(() => {
    holes.forEach((h, i) => W.box('metal', h.u0 - 0.02, h.u1 + 0.02, h.y0 - 0.03, h.y0 + 0.01, 0.03 * (i + 1) - 0.2, 0.03 * (i + 1) + 0.03, IRON));
    for (const f of [W, S, E]) f.box('metal', -0.11, f === E ? 4.3 : f.len + 0.11, 12.2, 12.25, -0.16, 0.13, L(rgb(92, 94, 95)));
    for (const [u, y] of [[1.3, 2.9], [3.1, 2.9], [1.3, 6.2]]) N.box('metal', u - 0.5, u + 0.5, y - 0.06, y, 0.06, 0.55, IRON, true), cooler(N, u, y, 0.06);
  });
  pipe(k, N, 0.5, 0, 8.8, 0.06), pipe(k, E, 7.9, 2.5, 12), gas(k, N, 3.1, 1.15, 4, 0, 6.6), power(k, N, 5.2, 1.2, 3, 0, 4), vent(k, E, 3, 4.6, 0.03), vent(k, E, 3.5, 4.6, 0.03), vent(k, E, 3, 7.6, 0.06), vent(k, E, 3, 10.6, 0.09), louvre(k, N, 6.2, 7.6, 7.2, 8, 0.06);
  camera(k, S, 0.35, 2.78, 0.03), camera(k, N, 10.9, 2.75, 0.03), can(k, N, 5.4, 2.3), can(k, N, 11, 2.3);
  // behind: two bicycles and bins under the overhang, a hoop, the wheel stops of two parking places
  hoops(k, ...S.xz(11.2, -3), S.len ? Math.atan2(-S.t[1], S.t[0]) : 0, 2), bike(k, ...S.xz(11.15, -2.4), Math.atan2(-S.t[1], S.t[0]) + 1.5, rgb(64, 88, 96), 0), bike(k, ...S.xz(11.5, -4.4), Math.atan2(-S.t[1], S.t[0]) + 1.62, rgb(150, 142, 128), 0);
  k.detail(() => { for (const u of [0.8, 1.5]) { const p = E1.xz(5 + u, 0.5); k.box('metal', p[0], 0, p[1], 0.28, 0.86, 0.3, 0.33, L(u < 1 ? rgb(92, 104, 88) : rgb(104, 102, 98))), k.box('metal', p[0], 0.86, p[1], 0.3, 0.05, 0.32, 0.33, INK); } });
  // beside the café a slatted gate and a planter of boards, as in the photograph
  k.detail(() => {
    for (let i = 0; i < 7; i++) W.box('conc', -0.62 + i * 0.075, -0.565 + i * 0.075, 0.08, 1.45, -0.1, -0.06, OAK), W.box('conc', -1.95 + i * 0.0, -0.78, 0.1 + i * 0.065, 0.15 + i * 0.065, 0.06, 0.1, OAK);
    W.box('metal', -0.66, -0.63, 0, 1.55, -0.12, -0.04, INK), W.box('metal', -0.1, -0.07, 0, 1.55, -0.12, -0.04, INK);
  });
  bed(k, W, -1.95, -0.78, -0.35, 0.06, 0.5, 23, { l: OAK, r: 0.34 });
  aboard(k, ...W.xz(2.2 * q, 0.5), Math.atan2(W.n[0], W.n[1]) + 0.25, 'hj_cafe', OAK, 0.95, 0.06);
  grate(k, ...S.xz(3.2, 1.15), Math.atan2(-S.t[1], S.t[0]), 1, 0.35, 0.06), grate(k, ...S.xz(5.2, 1.15), Math.atan2(-S.t[1], S.t[0]), 1, 0.35, 0.06), manhole(k, ...S.xz(7.4, 0.8), 0.26, 0.06), grate(k, ...W.xz(1.2, 0.6), Math.atan2(-W.t[1], W.t[0]), 0.7, 0.3, 0.06);
  // the roof terrace: boards, a table, tubs; machines and a mast on the top roof
  chair(k, ...N.xz(3, -1.6), 1.2, IRON, 8.62), chair(k, ...N.xz(4.4, -2), 4.5, IRON, 8.62), stand(k, ...N.xz(3.7, -1.8), 0.36, IRON, 8.62);
  for (const [u, d] of [[0.7, -0.7], [1.6, -0.6], [8.8, -0.7], [10.2, -0.7]]) pot(k, ...N.xz(u, d), 0.26, 0.42, 30 + Math.round(u), undefined, 8.62, 1.4);
  k.detail(() => { for (let i = 0; i < 3; i++) cooler(S, 2 + i * 1.2, 11.72, -2.4, true); });
  guard(k, [S.at(0.3, 11.7, -4.4), S.at(S.len - 0.3, 11.7, -4.4)], 1.0, ALU, 1.4);
  cable(k, W.at(0.1, 8.2, 0.1), W.at(-9, 9.4, 3.5), 0.4, 0.022, INK, 10), cable(k, W.at(0.1, 8.0, 0.1), W.at(-9, 9.1, 3.5), 0.5, 0.022, INK, 10);
  k.block('stone', [W.xz(-0.4, 0), W.xz(-0.4, 0.75), W.xz(W.len + 0.5, 0.95), S.xz(2.4, 1.5), S.xz(9, 1.6), S.xz(9, 0)], 0, 0.06, L(rgb(168, 150, 120), 1.4, 1.4));
}

/**
 * Dark brick with pale concrete between its floors (2017, 21.81 m): a cut corner with windows bent round it over a concrete
 * ledge, a wall that ends in a point, decks stepping down behind it.
 */
export function blackBrick(k: Kit) {
  const a: V2 = [-901.5, 649.2], b: V2 = [-895.9, 639.1], c: V2 = [-901.6, 635.25], d1: V2 = [-901.8, 633], e1: V2 = [-904.65, 628.4], g1: V2 = [-912, 631.45];
  const br = rgb(60, 57, 57), B = L(br), BI = L(shade(br, 0.7)), pale = rgb(196, 192, 182), C = L(rgb(170, 166, 156), 1.8, 0.9), dk = L(rgb(56, 58, 60)), pane = rgb(92, 112, 126);
  const S0 = new Face(k, a, b), N0 = new Face(k, b, c), cut = 1.25;
  // (`S` the street, `K` the cut corner, `N` the side street)
  const S = new Face(k, a, S0.xz(S0.len - cut)), K = new Face(k, S.b, N0.xz(cut)), N = new Face(k, K.b, c), H = 20.7;
  const rows: V2[] = [[6.5, 9.3], [9.9, 12.7], [13.3, 16.0], [17.4, 20.0]];
  const w = new Face(k, g1, a), t = 9.2, back = new Face(k, c, w.xz(t));
  // street front: the far third plain concrete, then brick: slots, and a tall bay by the corner
  const con = 3.4, us: V2[] = [[4.3, 4.65], [6.9, 7.25]];
  S.wall('conc', 0, con, 6.45, H - 0.4, [], C), S.rect('brick', 0, 4.2, 0, 6, 0, B);
  const hs = [...rows.slice(0, 4).map(([y0, y1]) => ({ u0: S.len - 1.5, u1: S.len, y0, y1 })), ...rows.slice(0, 3).map(([y0, y1]) => ({ u0: S.len - 2.9, u1: S.len - 2.1, y0, y1 })), { u0: S.len - 3, u1: S.len - 2.6, y0: 17.8, y1: 19.6 }, ...rows.map(([y0]) => ({ u0: us[0][0], u1: us[0][1], y0: y0 + 1, y1: y0 + 1.6 }))];
  S.wall('brick', con, S.len, 6.45, H, hs, B);
  const kh = rows.map(([y0, y1]) => ({ u0: 0, u1: K.len, y0, y1 }));
  K.wall('brick', 0, K.len, 6.45, H, kh, B);
  sheet(k, N, 'brick', [[0, 3.45], [N.len, 3.45], [N.len, 21.8], [0, H]], [], 0, B);
  for (const [y0, y1] of [[3.7, 6.2], ...rows]) {
    // (the corner window: three flats of glass with dark posts at the bends)
    for (const [f, u0, u1] of [[S, S.len - 1.5, S.len], [K, 0, K.len], [N, 0, 0.55]] as [Face, number, number][]) {
      if (y0 < 6) continue;
      if (f === N) f.box('brick', 0, 0.55, y0, y1, -0.1, 0.004, BI);
      f.glass(u0, u1, y0, y1, f === N ? 0.012 : -0.14, { nu: 1, nv: 1, col: pane, line: 0.03, use: 0 });
      f.box('metal', u0, u1, y0, y0 + 0.08, -0.14, 0.03, dk), f.box('metal', u0, u1, y1 - 0.08, y1, -0.14, 0.03, dk), f.box('metal', u0, u1, y0 + 0.75, y0 + 0.81, -0.14, 0.02, dk);
    }
    if (y0 > 6) for (const u of [0, K.len]) K.box('metal', u - 0.05, u + 0.05, y0, y1, -0.16, 0.03, dk);
    // the wide window on the side street
    N.glass(1.75, 4.0, y0, y1 - 0.1, 0.01, { nu: 1, nv: 1, col: pane, line: 0.03, use: 0 });
    N.frame({ u0: 1.7, u1: 4.05, y0: y0 - 0.05, y1: y1 - 0.05 }, 0, 0.08, 0.07, dk, { u: [2.7, 3.35], y: [y0 + 0.75] });
  }
  for (const h of hs.slice(4)) win(k, S, h, { m: 'brick', col: BI, deep: 0.12, glass: pane });
  N.box('metal', N.len - 1.05, N.len - 0.35, 17.4, 19.6, 0, 0.05, dk), N.glass(N.len - 1, N.len - 0.4, 17.45, 19.55, 0.055, { nu: 1, nv: 1, col: rgb(50, 56, 62), use: 0 });
  // the pale band under the top floor, round the corner
  for (const f of [S, K, N]) f.box('conc', f === S ? con : 0, f.len, 16.2, 16.85, -0.1, 0.05, L(pale));
  // rear wall of the tall part, its roof
  sheet(k, back, 'brick', [[0, 6], [back.len, 6], [back.len, 20.4], [0, 21.8]], [], 0, B);
  k.cap('conc', [a, S.b, K.b, c, w.xz(t)], H - 0.5, L(rgb(120, 120, 116)));
  // (its walls seen from the roof)
  for (const [p, q, y0, y1] of [[K.b, c, H, 21.8], [S.b, K.b, H, H], [a, S.b, H - 0.4, H]] as [V2, V2, number, number][]) {
    const r = new Face(k, q, p);
    sheet(k, r, 'brick', [[0, H - 0.5], [r.len, H - 0.5], [r.len, y0], [0, y1]], [], -0.22, B);
    k.bar('metal', [p[0], y0 + 0.02, p[1]], [q[0], y1 + 0.02, q[1]], 0.3, 0.06, dk);
  }
  // blind side: concrete, a tall fin that runs up to a point behind the decks
  w.rect('conc', t, w.len, 0, H - 0.4, 0, C);
  sheet(k, w, 'conc', [[0, 0], [t, 0], [t, 14.6], [3.2, 20.6], [3.2, 9.4], [0, 8.2]], [[[3.9, 14.5], [4.5, 14.5], [4.5, 17.8], [3.9, 17.8]]], 0, C);
  const wi = new Face(k, w.xz(t, -0.3), w.xz(0, -0.3));
  sheet(k, wi, 'conc', [[t, 6], [0, 6], [0, 14.6], [t - 3.2, 20.6], [t - 3.2, 9.4], [t, 8.2]].map(([u, y]) => [u, y] as V2), [], 0, C);
  k.bar('conc', w.at(3.2, 9.4, -0.15), w.at(3.2, 20.6, -0.15), 0.3, 0.3, C), k.bar('conc', w.at(3.2, 20.6, -0.15), w.at(t, 14.6, -0.15), 0.3, 0.12, C);
  // behind: brick rooms with a deck on each, the upper one under a thin slanting roof
  const low: V2[] = [c, d1, e1, g1, w.xz(t)], mid: V2[] = [c, d1, w.xz(4.6, -5.6), w.xz(4.6), w.xz(t)];
  const tile = L(rgb(172, 170, 164), 0.3, 0.3);
  const lowF = [new Face(k, c, d1), new Face(k, d1, e1), new Face(k, e1, g1), new Face(k, g1, w.xz(t))], lh: Hole[][] = [[], [{ u0: 0.5, u1: 4.7, y0: 0.15, y1: 2.85 }, { u0: 1, u1: 3.4, y0: 3.4, y1: 5.3 }], [{ u0: 0.8, u1: 6.2, y0: 0.15, y1: 2.85 }], []];
  lowF.forEach((f, i) => (f.wall('brick', 0, f.len, 0, 5.4, lh[i], B), lh[i].forEach((h, j) => shopfront(k, f, h, { trades: [j ? 'office' : i === 1 ? 'music' : 'books'], seed: i * 3 + j, d: -0.2, m: 'brick', lining: BI, l: dk, posts: j ? [2.2] : [h.u0 + 1.4, h.u0 + 2.8], doors: j ? [] : [[h.u0 + 1.43, h.u0 + 2.77, 'l']] }))));
  k.ring('conc', low, 5.4, 6.3, L(pale, 2.4, 0)), k.cap('conc', low, 6.3, tile);
  k.ring('brick', mid, 6.3, 9.1, B), k.ring('conc', mid, 9.1, 9.7, L(pale)), k.cap('conc', mid, 9.7, tile);
  const f1 = new Face(k, c, d1), f2 = new Face(k, d1, e1), f3 = new Face(k, e1, g1), m2 = new Face(k, mid[1], mid[2]);
  m2.glass(0.3, 2.4, 6.4, 8.9, 0.02, { nu: 2, nv: 1, col: rgb(60, 70, 74), use: 0 }), f1.glass(0.4, 1.9, 6.4, 8.9, 0.02, { nu: 1, nv: 1, col: rgb(60, 70, 74), use: 0 });
  back.glass(0.5, back.len - 1, 9.8, 12.3, 0.02, { nu: 4, nv: 1, col: rgb(54, 62, 66), use: 3 });
  k.block('metal', inset(mid, 0.1), 12.7, 12.9, L(rgb(70, 72, 76)), true);
  for (const p of [mid[2], mid[1]]) k.box('metal', p[0], 9.7, p[1], 0.06, 3, 0.06, 0, dk);
  k.quad('conc', back.at(0.2, 16.2, 0), back.at(back.len - 0.4, 16.2, 0), back.at(back.len - 0.4, 16.2, 1.6), back.at(0.2, 16.2, 1.6), L(shade(pale, 0.8)));
  back.box('conc', 0.2, back.len - 0.4, 16.2, 16.6, 0, 1.6, L(pale), true), back.glass(0.6, back.len - 1, 13.2, 15.8, 0.02, { nu: 4, nv: 1, col: rgb(54, 62, 66), use: 0 });
  const over = (r: V2[], y: number) => {
    for (let i = 0; i < r.length - 2; i++) {
      const f = new Face(k, r[i], r[i + 1]);
      if (f.len > 0.3) rail(k, f, [[0.05, y, -0.1], [f.len - 0.05, y, -0.1]], 1.1, dk, 1, 0.16);
    }
  };
  over(low, 6.3), over(mid, 9.7);
  rail(k, back, [[0.3, 16.6, 1.5], [back.len - 0.5, 16.6, 1.5]], 1.1, dk, 1, 0.16);
  // one pale ribbon of concrete round the first floor: over it a slab, at the side street an upright, under it a tray,
  // and between them a balcony with the hairdresser's behind it
  const P = L(pale, 2.4, 0), cream = L(rgb(172, 166, 150), 2.4, 1.55), BK = L(shade(br, 0.8)), yaw = Math.atan2(N.n[0], N.n[1]), syaw = Math.atan2(S.n[0], S.n[1]);
  S.box('conc', 0, 4.2, 6, 6.45, -0.1, 0.05, P, true);
  k.block('conc', [S.xz(4.2, 0.05), S.xz(S.len + 0.03, 0.05), N.xz(-0.03, 0.05), N.xz(0.6, 0.05), N.xz(0.6, -1.6), S.xz(4.2, -1.6)], 6, 6.45, P, true);
  N.box('conc', 0, 0.6, 3.45, 6, -1.4, 0.06, P, true);
  k.block('conc', [S.xz(5.2, 0.62), S.xz(S.len + 0.28, 0.62), N.xz(-0.28, 0.62), N.xz(N.len + 0.4, 0.4), N.xz(N.len + 0.4, -1.5), S.xz(5.2, -1.6)], 3.1, 3.45, P, true);
  const sal = { u0: 5.3, u1: S.len + 0.7, y0: 3.5, y1: 5.95 };
  fit(k, S, sal.u0, sal.u1, sal.y0, sal.y1, -1.35, ['beauty'], 6, rgb(206, 196, 182));
  k.detail(() => S.frame(sal, -1.35, 0.06, 0.1, dk, { u: [6.9, 8.5, 9.6], y: [5.2] })), leaf(k, S, 8.5, 9.6, 3.5, 5.2, -1.35, dk);
  const cheek = (u: number, y0: number, y1: number, d: number, l: Look, right: boolean, m: 'brick' | 'conc' = 'brick') => { const f = right ? new Face(k, S.xz(u, 0), S.xz(u, -d)) : new Face(k, S.xz(u, -d), S.xz(u, 0)); f.rect(m, 0, d, y0, y1, 0, l); };
  cheek(4.2, 0, 6, 3.2, BK, true), S.rect('brick', 4.2, 5.3, 3.1, 6, -1.35, BK);
  rail(k, S, [[5.25, 3.45, 0.52], [S.len + 0.2, 3.45, 0.52]], 1.05, dk, 1, 0.13), rail(k, K, [[0.02, 3.45, 0.52], [K.len - 0.02, 3.45, 0.52]], 1.05, dk, 1, 0.13);
  // (cloth tied along the rail, its end turned round the corner)
  sheetOf(k, S, 'hj_cloth', S.len - 1.45, 3.6, 0.95, 0.56, { rim: null, col: [0.9, 0.9, 0.9] });
  k.detail(() => { for (const u of [S.len - 2.9, S.len]) for (const y of [3.6, 4.52]) S.box('metal', u - 0.02, u + 0.02, y, y + 0.03, 0.5, 0.57, INK); });
  // the garage under it: dark brick, a shutter, lamps, bicycles
  S.rect('metal', 4.9, S.len - 0.3, 0, 2.7, -3.2, L(rgb(120, 122, 122), 0, 0.085)), S.rect('brick', 4.2, S.len + 1, 2.7, 3.1, -3.19, BK), S.rect('brick', 4.2, 4.9, 0, 2.7, -3.19, BK), S.rect('brick', S.len - 0.3, S.len + 1, 0, 2.7, -3.19, BK);
  k.detail(() => { for (const u of [4.9, S.len - 0.35]) S.box('metal', u, u + 0.06, 0, 2.72, -3.2, -3.08, INK); S.box('metal', 4.9, S.len - 0.3, 2.66, 2.9, -3.2, -2.9, IRON, true), S.box('metal', 4.9, S.len - 0.3, 0.0, 0.07, -3.2, -3.14, INK); });
  spots(k, [5.4, 7, 8.6].map((u) => S.at(u, 3.085, -1.4)), 0.08);
  bike(k, ...S.xz(5, -1.7), syaw, rgb(74, 82, 92)), bike(k, ...S.xz(5.5, -2.3), syaw + 0.1, rgb(150, 84, 52)), pot(k, ...S.xz(8.8, -2.6), 0.24, 0.4, 41);
  // the left pier: a door in the brick, the house's small lit sign, number, hose inlets
  S.box('metal', 0.75, 1.65, 0, 2.15, -0.12, 0.012, L(rgb(44, 46, 48))), leaf(k, S, 0.78, 1.62, 0.03, 2.12, 0.0, L(rgb(70, 72, 74)));
  k.detail(() => {
    S.box('metal', 2.7, 3.05, 2.5, 3.5, 0.04, 0.16, L(rgb(188, 188, 184)), true), S.rect('face', 2.72, 3.03, 2.52, 3.48, 0.165, { col: rgb(206, 205, 198), aux: [0.18, 0.9, 0] }), S.letters('hapjeong_mari_ko', 2.875, 3.12, 0.22, { col: rgb(50, 52, 58), d: 0.168, t: 0, day: 0.02, night: 0.1, down: 1.25 });
    for (const u of [2.4, 2.62]) { const p = S.xz(u, 0.09); k.tube('metal', p[0], p[1], 0.055, 0.62, 0.74, L(rgb(140, 64, 48)), 8), k.bar('metal', S.at(u, 0.68, 0), S.at(u, 0.68, 0.17), 0.09, 0.09, L(rgb(140, 64, 48))); }
  });
  sheetOf(k, S, 'hj_n65', 3.5, 1.75, 0.3, 0.004, { rim: null, night: 0.05 }), sheetOf(k, S, 'hj_cctv', 3.9, 1.5, 0.28, 0.004), power(k, S, 1.9, 1.3, 2, 0, 2.6), camera(k, S, 4, 2.9), can(k, S, 1.2, 2.5);
  // the plastered box on the corner: a tall picture window, two wooden notices, a line of light over it
  const slot: Hole = { u0: 0.75, u1: 1.6, y0: 0.75, y1: 2.65 };
  N.wall('conc', -0.95, 3.3, 0, 3.1, [slot], cream, -0.2), N.reveal('conc', slot, 0.12, L(shade(rgb(172, 166, 150), 0.7)), -0.2);
  { const f = new Face(k, N.xz(-0.95, -3), N.xz(-0.95, -0.2)); f.rect('conc', 0, 2.8, 0, 3.1, 0, cream); const g = new Face(k, N.xz(3.3, -0.2), N.xz(3.3, -1.1)); g.rect('conc', 0, 0.9, 0, 3.1, 0, cream); }
  room(k, N, -0.7, 3.25, 0, 3.05, -0.34, 1.7, { floor: rgb(118, 92, 68), wall: rgb(150, 110, 74), ceil: rgb(70, 62, 56), lamps: 'spots', lamp: rgb(255, 214, 160) }), N.pane(slot.u0, slot.u1, slot.y0, slot.y1, -0.32, 0.2, 1.2);
  k.detail(() => {
    N.frame(slot, -0.32, 0.04, 0.08, OAK, {}, 'conc');
    const t = N.at(1.2, 0, -1.15);
    table(k, t[0], 0, t[2], 0.4, 0.74, rgb(150, 104, 66), 1.4);
    for (const s of [-0.7, 0.7]) { const p = N.at(1.2 + s, 0.45, -1.15); guest(k, p[0], p[1], p[2], yaw - Math.sign(s) * 1.57, true, rgb(90, 84, 80), rgb(24, 21, 20), 1.4); }
  });
  sheetOf(k, N, 'hj_notice', 0.15, 1.4, 0.5, -0.19, { rim: null }), sheetOf(k, N, 'hj_p2', 2.45, 1.2, 0.85, -0.19, { rim: OAK });
  N.box('lamp', 0.0, 3.2, 3.04, 3.085, -0.16, -0.1, L(rgb(255, 200, 126)), true), N.wash(-0.1, 3.3, 3.03, 0.7, -0.188, rgb(150, 98, 46));
  // the grill beside it, its timber front open to the yard
  const gr: Hole = { u0: 3.3, u1: N.len, y0: 0.05, y1: 3.05 };
  // (shallow: the garage is right behind it. A bar with bottles, two at it, lamps low over the counter)
  const gu = N.len - 0.05;
  room(k, N, gr.u0, gu, gr.y0, gr.y1, -1.12, 2.3, { floor: rgb(112, 88, 66), wall: rgb(150, 106, 66), ceil: rgb(72, 60, 50), lamps: 'spots', lamp: rgb(255, 206, 140) }), N.pane(gr.u0, gu, gr.y0, gr.y1, -1.1, 0.1, 1.1);
  shelves(k, N, gr.u0 + 0.2, gu - 0.2, 1.1, 2.5, -3.35, 4, 'g_bakery', 91, rgb(104, 72, 48), 0.25, 2.2);
  N.box('inn', gr.u0 + 0.2, gu - 0.5, gr.y0, 1.08, -2.75, -2.3, I(rgb(122, 82, 52), 1.5)), N.box('inn', gr.u0 + 0.15, gu - 0.45, 1.08, 1.13, -2.8, -2.2, I(rgb(70, 52, 40), 1.4));
  k.detail(() => {
    for (const u of [3.75, 4.6]) { const p = N.at(u, 0.6, -1.75), b = N.at(u, 2.05, -2.5); guest(k, p[0], p[1], p[2], yaw + 3.14, true, u < 4 ? rgb(84, 92, 84) : rgb(128, 108, 96), rgb(24, 21, 20), 1); N.box('inn', u - 0.16, u + 0.16, 0.56, 0.6, -1.9, -1.6, I(rgb(140, 96, 60), 1)), N.box('inn', u - 0.02, u + 0.02, 0.05, 0.56, -1.77, -1.73, I(rgb(50, 46, 42), 1)); ball(k, 'inn', b, 0.11, I(rgb(255, 214, 150), 1.5, 3), 8), k.bar('inn', b, [b[0], 3, b[2]], 0.01, 0.01, I(rgb(40, 36, 32), 1.5)); }
    const w = N.at(4.2, 0.05, -3.05); guest(k, w[0], w[1], w[2], yaw, false, rgb(60, 56, 54), rgb(24, 21, 20), 2);
  });
  k.detail(() => N.frame(gr, -1.1, 0.07, 0.1, OAK, { u: [4.25], y: [2.4] }, 'conc')), leaf(k, N, 4.25, N.len - 0.05, 0.05, 2.35, -1.1, OAK);
  // tables in the yard, boards on the pavement, a low wall and a hedge
  for (const [u, d, a] of [[0.9, 1.15, 1.6], [2.3, 1.25, -1.5], [1.65, 0.45, 0.1]]) chair(k, ...N.xz(u, d), yaw + a, IRON, 0.04);
  stand(k, ...N.xz(1.6, 1.2), 0.42, IRON, 0.04);
  aboard(k, ...S.xz(3.6, 0.7), syaw + 0.5, 'hj_hair', L(rgb(122, 78, 56))), aboard(k, ...S.xz(7.6, 1), syaw + 0.5, 'hj_lunch', L(rgb(122, 78, 56))), aboard(k, ...N.xz(-0.3, 1.6), yaw - 0.6, 'hj_lunch', L(rgb(122, 78, 56)));
  k.block('stone', [S.xz(4.2, 0.9), S.xz(S.len + 0.5, 1.1), N.xz(-0.4, 1.9), N.xz(3.6, 1.9), N.xz(N.len, 1.5), N.xz(N.len, -1.1), S.xz(4.2, -3.2)], 0, 0.04, L(rgb(140, 137, 130), 0.5, 0.25));
  bed(k, N, 3.9, N.len + 0.9, 1.2, 1.7, 0.85, 47, { l: L(rgb(168, 165, 156), 0.4, 0.2), m: 'stone', r: 0.42 });
  tree(k, ...N.xz(3.7, 1.05), 3.4, 5, 0.04, { r: 0.8 }), grate(k, ...N.xz(1.4, 1.75), Math.atan2(-N.t[1], N.t[0]), 2.4, 0.18, 0.04);
  // on the decks behind: chairs in the sun, tubs, lamps by the doors, a rack; on the roofs machines and a hatch
  chair(k, ...f2.xz(1, -1.2), 2, IRON, 6.3), chair(k, ...f2.xz(2.3, -1.3), 4.2, IRON, 6.3), stand(k, ...f2.xz(1.6, -1.1), 0.36, IRON, 6.3);
  for (const [f, u, d, y] of [[f2, 3.8, -0.6, 6.3], [f2, 4.6, -0.6, 6.3], [f3, 1, -0.6, 6.3], [f3, 5.6, -0.7, 6.3], [m2, 1, -0.6, 9.7]] as [Face, number, number, number][]) pot(k, ...f.xz(u, d), 0.25, 0.42, Math.round(u * 9 + y), undefined, y, 1.35);
  chair(k, ...m2.xz(2, -1.1), 1, IRON, 9.7), chair(k, ...m2.xz(3.2, -1.4), 4, IRON, 9.7), stand(k, ...m2.xz(2.6, -1.2), 0.34, IRON, 9.7);
  can(k, f1, 0.2, 8.4), can(k, back, 0.25, 12), can(k, f3, 6.6, 2.5);
  leaf(k, back, 2.2, 3.1, 9.75, 12.25, 0.05, dk), leaf(k, m2, 0.4, 1.3, 6.35, 8.85, 0.05, dk);
  k.detail(() => {
    for (let i = 0; i < 4; i++) cooler(S, 3 + i * 1.3, H - 0.5, -3.2 - (i % 2) * 0.1, true);
    for (const [u, y] of [[t - 1, 15], [t - 1, 11.6], [t + 0.9, 4]]) w.box('metal', u - 0.5, u + 0.5, y - 0.06, y, 0, 0.5, IRON, true), cooler(w, u, y, 0);
    for (const q of [0, 0.1, 0.2]) w.wire('metal', [[t + 1.4 + q, 4.2, 0.06], [t + 1.4 + q, 13 - q * 3, 0.06], [t + 0.6, 13.6 - q * 2, 0.06]], 0.05, L(rgb(188, 188, 182)));
  });
  pipe(k, w, w.len - 0.5, 0, 20), pipe(k, f3, 7.1, 0, 6.2), gas(k, w, 11, 1.2, 4, 0, 14), vent(k, w, 10.4, 8), vent(k, w, 10.4, 11.3), vent(k, w, 10.4, 14.6), vent(k, N, N.len - 0.4, 15.6), louvre(k, f3, 2, 3.4, 3.6, 4.8);
}

/**
 * Bare concrete on a plot four metres wide behind an old house (17.15 m): a long low body, an arm of it held out over the way
 * in with one tall window at its end, and on the roof a wedge that leans against its own back wall.
 */
export function wedgeHouse(k: Kit) {
  const o: V2 = [-966.4, 1440.1], ex: V2 = [9.7 / 12.8, 8.35 / 12.8], ew: V2 = [-0.669, 0.7433];
  const P = (x: number, w: number): V2 => [o[0] + ex[0] * x + ew[0] * w, o[1] + ex[1] * x + ew[1] * w], V = (x: number, w: number, y: number): V3 => { const p = P(x, w); return [p[0], y, p[1]]; };
  const con = rgb(182, 178, 166), C = L(con, 1.2, 0.9), D = L(shade(con, 0.75)), dk = L(rgb(66, 68, 70)), T = 9.1, TOP = 17.15, pane = rgb(98, 116, 126);
  // (seen from outside, left to right: the long sides, the back, the front)
  const NE = new Face(k, P(13, 0), P(0, 0)), SW = new Face(k, P(0, 4.2), P(9, 4.2)), NW = new Face(k, P(0, 0), P(0, 4.2)), IN = new Face(k, P(9, 1.85), P(13, 1.85)), F9 = new Face(k, P(9, 4.2), P(9, 1.85)), END = new Face(k, P(13, 1.85), P(13, 0));
  const white = { floor: rgb(150, 146, 138), wall: rgb(208, 205, 196), ceil: rgb(198, 195, 186), lamps: 'spots' as const };
  const nh: Hole[] = [{ u0: 4.1, u1: 6.4, y0: 6.6, y1: 8.4 }, { u0: 10.4, u1: 11.3, y0: 6.9, y1: 7.6 }];
  NE.wall('conc', 0, 4, 3.1, T, [], C), NE.wall('conc', 4, 13, 0, T, nh, C);
  for (const h of nh) win(k, NE, h, { col: D, deep: 0.25, glass: pane });
  const sh: Hole[] = [{ u0: 2.4, u1: 5.4, y0: 3.8, y1: 5.6 }, { u0: 2.4, u1: 5.4, y0: 0.1, y1: 1.9 }];
  SW.wall('conc', 0, 9, 0, T, sh, C);
  sh.forEach((h, i) => { // (rooms no deeper than the house is wide: a desk at the window, shelves on the far wall)
    SW.reveal('conc', h, 0.25, D), room(k, SW, h.u0 - 0.3, h.u1 + 0.1, h.y0 - (i ? 0 : 0.6), h.y1 + 0.3, -0.27, 3.6, white), SW.pane(h.u0, h.u1, h.y0, h.y1, -0.25, 0.14, 1.1);
    shelves(k, SW, h.u0, h.u1 - 0.3, h.y0 + 0.2, h.y1 + 0.2, -3.8, 4, i ? 'g_game' : 'g_bakery', 60 + i, rgb(196, 186, 168), 0.2, 3.5);
    k.detail(() => {
      SW.frame(h, -0.25, 0.05, 0.09, dk, { u: [(h.u0 + h.u1) / 2] });
      const y = h.y0 - (i ? 0 : 0.6), p = SW.at(3.3, y + 0.46, -1.5), q = SW.at(4.5, y, -2);
      SW.box('inn', 2.5, 5, y + 0.7, y + 0.74, -1.05, -0.45, I(rgb(178, 150, 112), 0.8)), SW.box('inn', 3.1, 3.5, y + 0.95, y + 1.22, -0.75, -0.72, I(rgb(58, 62, 66), 0.8, 0.2)), guest(k, p[0], p[1], p[2], Math.atan2(SW.n[0], SW.n[1]), true, rgb(104, 108, 112), rgb(24, 21, 20), 1.5), guest(k, q[0], q[1], q[2], 2, false, rgb(120, 104, 88), rgb(44, 33, 28), 2);
    });
  });
  const wh: Hole[] = [{ u0: 1.1, u1: 1.7, y0: 7, y1: 7.9 }, { u0: 0.7, u1: 1.3, y0: 1, y1: 1.7 }];
  NW.wall('conc', 0, NW.len, 0, T, wh, C);
  for (const h of wh) win(k, NW, h, { col: D, deep: 0.2, glass: pane });
  IN.rect('conc', 0, 4, 3.1, T, 0, C);
  
  // (a studio on the ground, a kitchen and a workroom over it, each with a glass door to the stair)
  const back: Hole[] = [{ u0: 0.2, u1: 1.5, y0: 0.95, y1: 3.3 }, { u0: 0.2, u1: 1.5, y0: 3.7, y1: 5.95 }, { u0: 0.2, u1: 1.5, y0: 6.3, y1: 8.6 }];
  F9.wall('conc', 0, F9.len, 0, T, back, D);
  back.forEach((h, i) => {
    F9.reveal('conc', h, 0.15, D), room(k, F9, 0.02, F9.len - 0.02, h.y0 - 0.02, h.y1 + 0.1, -0.16, 3.2, white), F9.pane(h.u0, h.u1, h.y0, h.y1, -0.15, 0.14, 1.1);
    leaf(k, F9, h.u0 + 0.4, h.u1, h.y0, h.y1, -0.15, dk, 'r'), k.detail(() => {
      F9.frame({ u0: h.u0, u1: h.u0 + 0.4, y0: h.y0, y1: h.y1 }, -0.15, 0.05, 0.1, dk);
      const p = F9.at(0.7 + i * 0.5, h.y0, -1.6 - i * 0.5);
      guest(k, p[0], p[1], p[2], i * 2.1, false, rgb(90, 96, 104), rgb(44, 33, 28), 2.4);
      shelves(k, F9, 0.2, 1.9, h.y0 + 0.5, h.y1 - 0.2, -3.34, 4, i === 1 ? 'g_bakery' : 'g_game', 70 + i, rgb(196, 186, 168), 0.2, 3.2);
    });
  });

  k.cap('conc', [P(9, 0), P(13, 0), P(13, 1.85), P(9, 1.85)], 3.1, L(shade(con, 0.9)), true);
  k.block('conc', [P(9, 1.62), P(12, 1.62), P(12, 1.85), P(9, 1.85)], 0, 3.1, C);
  { // the bay's back: a strip of lit glass beside the fin, a meter cupboard; a lamp and lids in its floor
    const b = new Face(k, P(8.2, 1.62), P(8.2, 0)), h = { u0: 0.04, u1: 0.46, y0: 0.08, y1: 3.0 };
    b.wall('conc', 0, 1.62, 0, 3.1, [h], C), b.reveal('conc', h, 0.1, D), room(k, b, -0.2, 1.6, 0.08, 3.05, -0.12, 2.4, white), b.pane(h.u0, h.u1, h.y0, h.y1, -0.1, 0.1, 1);
    k.detail(() => b.frame(h, -0.1, 0.035, 0.07, dk, { y: [0.95] })), ties(k, b, 0.5, 1.62, 0, 3.1), power(k, b, 1.02, 1.2, 2, 0, 3.1);
    const fin = new Face(k, P(9, 1.62), P(12, 1.62)), finL = new Face(k, P(12, 1.85), P(9, 1.85)), tip = new Face(k, P(12, 1.85), P(12, 1.62));
    void fin, ties(k, new Face(k, P(12, 1.62), P(9, 1.62)), 0, 3, 0, 3.1), ties(k, finL, 0, 3, 0, 3.1);
    sheetOf(k, tip, 'hj_n34', 0.115, 1.72, 0.16, 0.004, { rim: null, night: 0.05 });
    spots(k, [V(9.4, 0.85, 3.085), V(11.4, 0.85, 3.085)], 0.06), b.wash(0.1, 1.5, 3.05, 0.5, 0.02, rgb(96, 84, 60));
  }
  // the arm's end: a square eye, the glass deep in it
  const eye: Hole = { u0: 0.32, u1: END.len - 0.32, y0: 3.55, y1: 8.5 };
  END.wall('conc', 0, END.len, 3.1, T, [eye], C), END.reveal('conc', eye, 0.42, D);
  // (a white shaft of a room with a slanting line of light down its side, a stair's underside across the back)
  room(k, END, 0.05, END.len - 0.05, eye.y0, eye.y1, -0.44, 4.2, { ...white, floor: rgb(176, 170, 158) }), END.pane(eye.u0, eye.u1, eye.y0, eye.y1, -0.42, 0.06, 1.1);
  { const q = (u: number, y: number, d: number) => END.at(u, y, d), w = I(rgb(214, 210, 200), 2, 0.1);
    k.quad('inn', q(0.06, 8.4, -1.4), q(0.06, 8.4, -1.2), q(0.06, 3.7, -3.8), q(0.06, 3.7, -4.0), I(rgb(255, 246, 226), 2, 2.4));
    k.quad('inn', q(0.1, 7.9, -4.5), q(1.75, 4.1, -4.5), q(1.75, 3.55, -4.5), q(0.1, 7.35, -4.5), w);
    k.detail(() => {
      for (const [u, y, d] of [[0.9, 7.6, -1.6], [0.7, 6.9, -2.2], [1.1, 6.5, -1.3], [0.8, 4.9, -3]] as V3[]) ball(k, 'inn', q(u, y, d), 0.07, I(rgb(255, 238, 206), 1.5, 3.4), 8), k.bar('inn', q(u, y, d), q(u, 8.5, d), 0.01, 0.01, I(rgb(60, 60, 60), 1.5));
      const p = q(1.15, 3.55, -2.3), t = q(0.65, 3.55, -1.5);
      guest(k, p[0], p[1], p[2], Math.atan2(END.n[0], END.n[1]) + 0.7, false, rgb(70, 80, 88), rgb(24, 21, 20), 2), table(k, t[0], t[1], t[2], 0.28, 0.72, rgb(178, 150, 112), 1.2);
    }); }
  k.detail(() => END.frame(eye, -0.42, 0.05, 0.09, dk, { u: [eye.u0 + 0.14], y: [6.2] }));
  ties(k, END, 0, END.len, 3.1, T, [eye]), ties(k, NE, 0.4, 13, 0.3, T, nh), ties(k, SW, 0, 9, 0.3, T, sh), ties(k, NW, 0, NW.len, 0.3, T, wh), ties(k, IN, 0, 4, 3.1, T);
  k.cap('conc', [P(0, 0), P(13, 0), P(13, 1.85), P(9, 1.85), P(9, 4.2), P(0, 4.2)], T - 0.05, L(rgb(176, 174, 164), 0.6, 0.6));
  // the wedge: upright wall on the south-west, the other leaning onto it, its back slanting too
  const x0 = 2.4, x1 = 10.5, r0 = 5.5, w0 = 1.65, wt = 3.85;
  const sheet3 = (p: V3[], l: Look) => { for (let i = 1; i + 1 < p.length; i++) k.tri('conc', p[0], p[i], p[i + 1], l); };
  sheet3([V(x0, 4.2, T), V(x1, 4.2, T), V(x1, 4.2, TOP), V(r0, 4.2, TOP)], C);
  sheet3([V(9, 4.2, 5.8), V(x1, 4.2, 5.8), V(x1, 4.2, T), V(9, 4.2, T)], C);
  sheet3([V(x1, 3.95, 5.8), V(9, 3.95, 5.8), V(9, 3.95, T), V(x1, 3.95, T)], C);
  // (the leaning side, its low corner cut away for a door to the terrace)
  sheet3([V(x1, w0, T), V(4.4, w0, T), V(4.7, mix(w0, wt, 0.26), T + 2.1), V(r0, wt, TOP), V(x1, wt, TOP)], C);
  sheet3([V(3.5, w0 + 0.05, T), V(x0, 4.2, T), V(r0, 4.2, TOP), V(r0, wt, TOP), V(4.7, mix(w0, wt, 0.26), T + 2.1), V(3.6, 2.5, T + 2.1)], C);
  sheet3([V(4.4, w0 + 0.5, T), V(3.4, w0 + 0.9, T), V(3.6, 2.7, T + 2.1), V(4.7, 2.3, T + 2.1)], L(rgb(48, 52, 54)));
  sheet3([V(r0, wt, TOP), V(r0, 4.2, TOP), V(x1, 4.2, TOP), V(x1, wt, TOP)], C);
  // front: a tall triangle, its rim a hand wide, glass well back
  const tri = (e: number, y0: number): V2[] => [[e, y0], [4.2 - w0 - e * 1.25, y0], [0.35, TOP - e * 2.4], [e, TOP - e * 2.4]], Fw = new Face(k, P(x1, 4.2), P(x1, w0)), inner = tri(0.26, T - 0.2);
  sheet(k, Fw, 'conc', tri(0, 6.2).map(([u, y], i) => (i === 1 ? [4.2 - w0, y] : i === 2 ? [0.35, TOP] : [u, i === 3 ? TOP : y]) as V2), [tri(0.26, 6.2 + 0.01).map(([u, y]) => [u, y] as V2)], 0, C);
  inner.forEach((p, i) => { const n = inner[(i + 1) % 4]; k.quad('conc', Fw.at(...p, 0), Fw.at(...n, 0), Fw.at(...n, -0.9), Fw.at(...p, -0.9), D); });
  // (the loft in the point: raw walls washed with warm light, a chandelier of bulbs, a table under it)
  inner.forEach((p, i) => { const n = inner[(i + 1) % 4]; k.quad('inn', Fw.at(...p, -0.9), Fw.at(...n, -0.9), Fw.at(...n, -4.4), Fw.at(...p, -4.4), I(i ? rgb(206, 160, 104) : rgb(128, 104, 80), 2.4, i ? 0.22 : 0.05)); });
  sheet(k, Fw, 'inn', inner, [], -4.4, I(rgb(214, 166, 106), 3, 0.3));
  for (const t of [[0, 1, 2], [0, 2, 3]]) k.tri('pane', ...(t.map((i) => Fw.at(...inner[i], -0.9)) as [V3, V3, V3]), { col: [1, 1, 1], aux: [0.16, 1.2, 0] });
  k.detail(() => {
    { const lo = Math.min(...inner.map((p) => p[0])), hi = Math.max(...inner.map((p) => p[0])); Fw.box('inn', lo, hi, T - 0.12, T, -4.38, -1.3, I(rgb(150, 116, 80), 2, 0.1), true); }
    const c = Fw.at(0.95, 11.5, -2.4), t = Fw.at(1.1, T, -2.4), p = Fw.at(1.7, T, -3);
    k.bar('inn', c, [c[0], 14.4, c[2]], 0.012, 0.012, I(rgb(40, 36, 32), 2));
    for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.1 + (i % 3) * 0.1, q: V3 = [c[0] + Math.cos(a) * r, c[1] - 0.05 + (i % 4) * 0.09, c[2] + Math.sin(a) * r]; ball(k, 'inn', q, 0.035, I(rgb(255, 226, 172), 2, 4), 6), k.bar('inn', c, q, 0.008, 0.008, I(rgb(150, 120, 70), 2)); }
    table(k, t[0], T, t[2], 0.5, 0.72, rgb(160, 116, 74), 2), guest(k, p[0], T, p[2], 2.2, false, rgb(120, 104, 88), rgb(44, 33, 28), 2.5);
  });
  k.detail(() => {
    for (const y of [10.6, 13]) Fw.box('metal', 0.26, 0.26 + (2.2 * (TOP - y)) / 8, y, y + 0.06, -0.9, -0.84, dk);
    // glass rails round the terrace
    const g = (a: V2, b: V2) => { const f = new Face(k, a, b); f.rect('pane', 0, f.len, T, T + 1, 0, { col: [1, 1, 1], aux: [0.08, 0.8, 0] }); f.box('metal', 0, f.len, T, T + 0.06, -0.03, 0.03, dk); };
    g(P(9, 0.25), P(0.25, 0.25)), g(P(0.25, 0.25), P(0.25, 3.95)), g(P(0.25, 3.95), P(2.4, 3.95)), g(P(9, 1.6), P(9, 0.25));
  });
  // the stair in the point of the plot: flights, three-cornered landings, a skin of thin rods
  const tip = P(15.6, 2.9), L1: V2[] = [P(10.6, 1.95), P(12.9, 1.95), tip, P(10.6, 4.15)];
  for (const [i, y] of [2.3, 5.0].entries()) {
    k.block('conc', L1, y - 0.16, y, C, true);
    const lo = V(9, i ? 3.6 : 3.6, y + 1.15), hi = V(10.7, 3.6, y);
    k.bar('conc', [lo[0], lo[1] - 0.13, lo[2]], [hi[0], hi[1] - 0.13, hi[2]], 0.95, 0.12, C), steps(k, hi, lo, ew, 0.95, 7, C);
    { const p = V(9, 2.5, y - 1.35), q = V(10.7, 2.5, y); k.bar('conc', [p[0], p[1] - 0.13, p[2]], [q[0], q[1] - 0.13, q[2]], 0.95, 0.12, C), steps(k, p, q, ew, 0.95, 8, C); }
    guard(k, [V(9, 3.06, y - 1.35), V(10.7, 3.06, y)], 0.95, L(rgb(150, 152, 150)), 0.3, 1), guard(k, [V(10.7, 3.08, y), V(9, 3.08, y + 1.15)], 0.95, L(rgb(150, 152, 150)), 0.3, 1);
    k.detail(() => {
      for (const [a, b] of [[L1[3], tip], [tip, L1[1]]] as [V2, V2][]) {
        const f = new Face(k, a, b);
        for (let u = 0; u <= f.len; u += 0.13) f.box('metal', u, u + 0.018, y, y + (i ? 1.05 : 2.55), -0.02, 0, L(rgb(150, 152, 150)));
        f.box('metal', 0, f.len, y + 1.02, y + 1.07, -0.03, 0.01, L(rgb(150, 152, 150)));
      }
    });
  }
  k.tube('conc', ...P(13.6, 3), 0.15, 0, 2.2, C, 16);
  // five steps up from the lane to the door, their rail; the wall that holds them
  steps(k, V(11.7, 2.45, 0.04), V(10.1, 2.45, 0.95), ew, 1.05, 5, C), k.block('conc', [P(8.9, 1.85), P(10.1, 1.85), P(10.1, 4.2), P(8.9, 4.2)], 0, 0.95, C);
  guard(k, [V(11.8, 2.98, 0.05), V(10.1, 2.98, 0.95), V(9.1, 2.98, 0.95)], 0.95, L(rgb(150, 152, 150)), 0.35, 1);
  k.block('conc', [P(8.3, 0), P(13.4, 0), P(15.9, 1), P(16.2, 2.8), P(9, 4.2), P(9, 1.62)], 0, 0.05, L(rgb(176, 172, 160), 1.6, 1.6));
  k.detail(() => {
    IN.box('metal', 3.05, 3.3, 1.5, 1.72, -0.02, 0.02, L(rgb(44, 60, 92)));
    k.quad('lamp', V(10.2, 0.8, 3.09), V(10.35, 0.8, 3.09), V(10.35, 0.95, 3.09), V(10.2, 0.95, 3.09), L(rgb(255, 232, 196)));
    // the bay's painted line, lids and a drain in the concrete
    for (const [p, q] of [[[9.1, 0.12], [13.2, 0.12]], [[13.2, 0.12], [13.9, 1.5]], [[9.1, 1.5], [13.9, 1.5]]] as [V2, V2][]) k.bar('conc', V(...p, 0.05), V(...q, 0.05), 0.07, 0.006, L(rgb(196, 194, 186)), [0, 1, 0]);
    const yaw = Math.atan2(ex[0], ex[1]);
    for (const [x, w] of [[10, 0.8], [11.4, 0.75], [12.6, 0.8]]) manhole(k, ...P(x, w), x > 12 ? 0.2 : 0.26);
    grate(k, ...P(14.2, 1.5), yaw, 1.15, 0.5), grate(k, ...P(15.1, 2.2), yaw, 0.5, 0.35), manhole(k, ...P(14.6, 3.3), 0.24);
    // the strip of black gravel with its bamboo, a blue tap, pots by the lane
    k.block('conc', [P(10.2, 4.25), P(15.4, 3.1), P(15.5, 3.5), P(10.2, 4.75)], 0, 0.07, L(rgb(64, 66, 68)));
    for (let i = 0; i < 90; i++) { const t = (i * 0.618) % 1, v = (i * 0.37) % 1, x = mix(10.3, 15.3, t); k.box('conc', ...V(x, mix(4.3, 3.15, t) + v * 0.35, 0.06), 0.035, 0.03, 0.045, i, L(rgb(58 + (i % 5) * 9, 60 + (i % 5) * 9, 63 + (i % 5) * 9))); }
    bamboo(k, P(10.5, 4.45), P(13.9, 3.68), 17, 2.7, 9);
    k.bar('metal', V(14.9, 3.2, 0), V(14.9, 3.2, 0.5), 0.05, 0.05, L(rgb(64, 96, 128))), k.bar('metal', V(14.9, 3.2, 0.46), V(15.05, 3.2, 0.44), 0.035, 0.035, ALU);
    for (const [x, w, r, i] of [[15.9, 4.3, 0.24, 1], [16.5, 4.5, 0.17, 2], [15.5, 4.75, 0.19, 3], [16.2, 4.95, 0.22, 4]]) pot(k, ...P(x, w), r, r * 1.5, 80 + i, L([rgb(128, 128, 124), rgb(122, 74, 52), rgb(92, 84, 76), rgb(140, 136, 126)][i - 1]), 0, i === 1 ? 1.5 : 1);
  });
  // what hangs on its sides: rain pipes, gas, vents, the spouts of the terrace, machines on the roof
  pipe(k, NE, 3.6, 3.1, 8.9), pipe(k, SW, 1.1, 0, 8.9), pipe(k, NW, 3.6, 0, 8.9), gas(k, NW, 2.3, 1.1, 3, 0, 8), vent(k, NE, 8.2, 5.4), vent(k, NE, 7.8, 5.4), vent(k, NE, 8.2, 2.5), vent(k, SW, 6.3, 5.2), vent(k, SW, 6.3, 7.9);
  k.detail(() => { for (const u of [1.6, 8.6]) NE.box('metal', u - 0.05, u + 0.05, T - 0.14, T - 0.06, 0, 0.22, ALU, true); cooler(NW, 1.2, 2.3, 0), cooler(NW, 1.2, 4.6, 0), NW.box('metal', 0.75, 1.65, 2.24, 2.3, 0, 0.5, IRON, true), NW.box('metal', 0.75, 1.65, 4.54, 4.6, 0, 0.5, IRON, true); });
  camera(k, END, 0.2, 3.35), cable(k, V(13, 0.15, 8.6), V(21, -1.6, 7.4), 0.5, 0.025, INK, 10), cable(k, V(13, 0.15, 8.3), V(21, -1.9, 7.2), 0.6, 0.02, INK, 10);
  // the terrace: two chairs, a table, a tree in a tub
  chair(k, ...P(1.2, 1.2), 2.2, IRON, T), chair(k, ...P(1.3, 2.6), 0.6, IRON, T), stand(k, ...P(1.25, 1.9), 0.33, IRON, T), pot(k, ...P(0.75, 3.5), 0.3, 0.45, 88, undefined, T, 1.5), pot(k, ...P(0.7, 0.7), 0.24, 0.35, 89, undefined, T);
  k.detail(() => { for (const [x, w] of [[9.6, 0.6], [11, 0.6]]) { const q = new Face(k, P(x + 0.5, w), P(x - 0.5, w)); cooler(q, 0.5, T + 0.1, 0); } });
}
