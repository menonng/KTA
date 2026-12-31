// The small architect-built houses of 합정동, 당인동 and 상수 (docs/districts/hapjeong.md).
import { Face, inset, rgb, shade, type Hole, type Kit, type Look, type V2, type V3 } from '../../kit';
import { fitOut } from '../../trades';
import { DARK, G, L, mix, rail, sheet } from './parts';

/** A window: hole, reveal, glass, frame with a post and a bar. */
function win(k: Kit, f: Face, h: Hole, o: { deep?: number; post?: number; bar?: number; col?: Look; m?: 'conc' | 'brick'; d?: number; glass?: [number, number, number]; use?: number } = {}) {
  const deep = o.deep ?? 0.2, d = o.d ?? 0, fr = L(rgb(58, 60, 62));
  f.reveal(o.m ?? 'conc', h, deep, o.col ?? L(rgb(90, 90, 88)), d);
  f.glass(h.u0, h.u1, h.y0, h.y1, d - deep, { nu: 1, nv: 1, col: o.glass ?? rgb(70, 88, 102), line: 0.02, use: o.use ?? 0 });
  k.detail(() => f.frame(h, d - deep, 0.06, 0.07, fr, { u: o.post ? [o.post] : [], y: o.bar ? [o.bar] : [] }));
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
    win(k, W, h, { d, col: IN, post: i === 0 ? h.u1 - 0.85 : i === 1 ? h.u0 + 0.95 : undefined, bar: i === 2 ? h.y0 + 0.35 : undefined });
    if (i === 0) W.box('metal', h.u1 - 0.85, h.u1, y0 + 1.85, y0 + 1.9, d - 0.2, d - 0.1, L(DARK)), W.box('metal', h.u1 - 0.85, h.u1, 4.1, 4.16, d - 0.2, d - 0.12, L(DARK));
    if (i === 1) W.box('metal', h.u0, h.u0 + 0.95, 7.05, 7.11, d - 0.2, d - 0.12, L(DARK));
    const slit: V2[] = [[0.75, 3.93], [2.05, 3.9], [2.25, 3.99], [3.0, 3.74], [2.8, 3.42], [1.15, 3.47]];
    sheet(k, S, 'conc', [[-d, y0], [S.len + d, y0], [S.len + d, y1 - 0.05], [-d, y1 - 0.05]], i ? [] : [slit], d, C);
    if (!i) {
      slit.forEach((p, j) => { const n = slit[(j + 1) % slit.length]; k.quad('conc', S.at(...p, d), S.at(...n, d), S.at(...n, d - 0.3), S.at(...p, d - 0.3), IN); });
      sheet(k, S, 'glass', slit, [], d - 0.3, { col: rgb(64, 74, 82), aux: [0.001, 0.001, 0] });
    }
    const eh: Hole[] = i ? [{ u0: 0.5, u1: 1.5, y0: 5.2 + (i - 1) * 3, y1: 6.5 + (i - 1) * 3 }].filter((v) => v.y0 > y0 && v.y1 < y1) : [];
    E.wall('conc', -d, i === 2 ? 4.3 : E.len + d, y0, yt, eh, C, d);
    for (const v of eh) win(k, E, v, { d, col: IN });
    const nh: Hole[] = [[{ u0: 2.5, u1: 3.6, y0: 4.05, y1: 5.2 }, { u0: 8.3, u1: 11.2, y0: 4.05, y1: 5.2 }], [{ u0: 2.5, u1: 5, y0: 7, y1: 8.2 }], []][i];
    N.wall('conc', -d, N.len + d, y0, i === 2 ? 9.0 : yt, nh, C, d);
    for (const v of nh) win(k, N, v, { d, col: IN });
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
  W.reveal('conc', { u0: 2.75 * q, u1: 7.2 * q, y0: 0.12, y1: 2.42 }, 0.25, IN);
  fitOut(k, W, 2.75 * q, 7.2 * q, 0.12, 2.42, -0.25, ['cafe'], 5, rgb(196, 176, 150));
  k.detail(() => {
    W.frame({ u0: 2.75 * q, u1: 7.2 * q, y0: 0.12, y1: 2.42 }, -0.25, 0.06, 0.09, L(DARK), { u: [5.9 * q, 6.2 * q] });
    W.letters('hapjeong_gam', 4.1 * q, 0.42, 0.26, { col: rgb(214, 212, 206), d: -0.23, t: 0, day: 0.12, night: 0.5 });
    // the café's orange box at the far corner, a double lamp, a camera
    W.box('metal', -0.05, 1.05, 2.62, 2.95, 0.03, 0.17, L(rgb(178, 84, 42)));
    W.letters('hapjeong_gam', 0.5, 2.72, 0.13, { col: rgb(214, 208, 200), d: 0.175, t: 0, day: 0.12, night: 0.8 });
    for (const [u, y] of [[7.15, 2.86], [7.32, 2.86], [7.2, 3.02]]) W.box('lamp', u * q, u * q + 0.1, y, y + 0.1, 0.05, 0.13, L(rgb(255, 214, 160)));
  });
  const st = 1.45, b = new Face(k, S.xz(0, -st), S.xz(4.1, -st));
  b.rect('conc', 0, 4.1, 0, Y[0], 0, C);
  b.wash(0.2, 4, Y[0], 0.4, 0.02, rgb(120, 84, 46));
  k.quad('conc', W.at(u7, 0, 0), W.at(u7, 0, -0.01), W.at(u7, Y[0], -0.01), W.at(u7, Y[0], 0), C);
  // flush wall below the upper half of the flight, a recessed door, open parking under the far end
  S.plate('conc', [[4.1, 0], [8.1, 0], [8.1, Y[0]], [7.5, Y[0]], [4.1, 1.05]], -0.25, 0, C, C, 'conc');
  S.rect('conc', 8.1, 10.3, 0, Y[0], -0.9, C), S.box('metal', 8.4, 9.4, 0, 2.1, -0.9, -0.85, L(rgb(70, 72, 74)));
  const E1 = new Face(k, S.xz(10.3, 0), S.xz(10.3, -8.1));
  E1.rect('conc', 0, 8.1, 0, Y[0], 0, C);
  N.wall('conc', 2.1, N.len, 0, Y[0], [{ u0: 6.1, u1: 10.4, y0: 0, y1: 2.35 }], C), N.glass(6.1, 10.4, 0, 2.35, -0.2, { nu: 3, nv: 1, col: rgb(84, 96, 100), use: 2 });
  k.cap('conc', [nw, ne, se, sw], Y[0], L(shade(g, 0.86)), true);
  for (let i = 0; i < 13; i++) S.box('conc', 2.3 + i * 0.27, 2.62 + i * 0.27, 0.1 + i * 0.175, 0.18 + i * 0.175, -st, -0.12, L(rgb(150, 150, 146)), true);
  k.bar('conc', S.at(2.3, 0, -0.8), S.at(5.9, 2.3, -0.8), 0.9, 0.12, L(rgb(120, 120, 116)));
  k.detail(() => {
    for (let i = 0; i < 14; i++) S.box('metal', 2.4 + i * 0.27, 2.415 + i * 0.27, 0.15 + i * 0.175, Y[0], -0.14, -0.12, L(rgb(150, 152, 152)));
    S.wire('metal', [[1.6, 0.8, -st + 0.12], [2.3, 0.95, -st + 0.12], [5.7, 3.1, -st + 0.12]], 0.05, L(DARK));
  });
  k.block('stone', [W.xz(-0.4, 0), W.xz(-0.4, 0.75), W.xz(W.len + 0.5, 0.95), S.xz(2.4, 1.5), S.xz(9, 1.6), S.xz(9, 0)], 0, 0.06, L(rgb(188, 164, 124), 1.4, 1.4));
}

/**
 * Dark brick with pale concrete between its floors (2017, 21.81 m): a cut corner with windows bent round it over a concrete
 * ledge, a wall that ends in a point, decks stepping down behind it.
 */
export function blackBrick(k: Kit) {
  const a: V2 = [-901.5, 649.2], b: V2 = [-895.9, 639.1], c: V2 = [-901.6, 635.25], d1: V2 = [-901.8, 633], e1: V2 = [-904.65, 628.4], g1: V2 = [-912, 631.45];
  const br = rgb(60, 57, 57), B = L(br), BI = L(shade(br, 0.7)), pale = rgb(196, 192, 182), C = L(rgb(170, 166, 156), 1.8, 0.9), dk = L(rgb(56, 58, 60)), pane = rgb(92, 112, 126);
  const S0 = new Face(k, a, b), N0 = new Face(k, b, c), cut = 1.25;
  const S = new Face(k, a, S0.xz(S0.len - cut)), K = new Face(k, S.b, N0.xz(cut)), N = new Face(k, K.b, c), H = 20.7;
  const rows: V2[] = [[6.5, 9.3], [9.9, 12.7], [13.3, 16.0], [17.4, 20.0]];
  const w = new Face(k, g1, a), t = 9.2, back = new Face(k, c, w.xz(t));
  // street front: the far third plain concrete, then brick: slots, and a tall bay by the corner
  const con = 3.4, us: V2[] = [[4.3, 4.65], [6.9, 7.25]];
  S.wall('conc', 0, con, 0, H - 0.4, [], C);
  const hs = [...rows.slice(0, 4).map(([y0, y1]) => ({ u0: S.len - 1.5, u1: S.len, y0, y1 })), ...rows.slice(0, 3).map(([y0, y1]) => ({ u0: S.len - 2.9, u1: S.len - 2.1, y0, y1 })), { u0: S.len - 3, u1: S.len - 2.6, y0: 17.8, y1: 19.6 }, ...rows.map(([y0]) => ({ u0: us[0][0], u1: us[0][1], y0: y0 + 1, y1: y0 + 1.6 }))];
  S.wall('brick', con, S.len, 4.4, H, hs, B);
  S.rect('brick', con, S.len - 3.2, 0, 4.4, 0, B);
  const kh = rows.map(([y0, y1]) => ({ u0: 0, u1: K.len, y0, y1 }));
  K.wall('brick', 0, K.len, 4.4, H, kh, B);
  const nh = [...rows.map(([y0, y1]) => ({ u0: 0, u1: 0.55, y0, y1 })), ...rows.map(([y0, y1]) => ({ u0: 1.7, u1: 3.9, y0, y1: y1 - 0.1 })), { u0: N.len - 1, u1: N.len - 0.35, y0: 17.4, y1: 19.6 }];
  sheet(k, N, 'brick', [[0, 4.4], [N.len, 4.4], [N.len, 21.8], [0, H]], [], 0, B);
  void nh;
  for (const [y0, y1] of rows) {
    // (the corner window: three flats of glass with dark posts at the bends)
    for (const [f, u0, u1] of [[S, S.len - 1.5, S.len], [K, 0, K.len], [N, 0, 0.55]] as [Face, number, number][]) {
      if (f === N) f.box('brick', 0, 0.55, y0, y1, -0.1, 0.004, BI);
      f.glass(u0, u1, y0, y1, f === N ? 0.012 : -0.14, { nu: 1, nv: 1, col: pane, line: 0.03, use: 0 });
      f.box('metal', u0, u1, y0, y0 + 0.08, -0.14, 0.03, dk), f.box('metal', u0, u1, y1 - 0.08, y1, -0.14, 0.03, dk), f.box('metal', u0, u1, y0 + 0.75, y0 + 0.81, -0.14, 0.02, dk);
    }
    for (const u of [0, K.len]) K.box('metal', u - 0.05, u + 0.05, y0, y1, -0.16, 0.03, dk);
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
  k.ring('brick', low, 0, 5.4, B), k.ring('conc', low, 5.4, 6.3, L(pale)), k.cap('conc', low, 6.3, tile);
  k.ring('brick', mid, 6.3, 9.1, B), k.ring('conc', mid, 9.1, 9.7, L(pale)), k.cap('conc', mid, 9.7, tile);
  const f1 = new Face(k, c, d1), f2 = new Face(k, d1, e1), f3 = new Face(k, e1, g1), m2 = new Face(k, mid[1], mid[2]);
  f2.glass(0.6, 4.6, 0.2, 2.8, 0.02, { nu: 3, nv: 1, col: rgb(60, 70, 74), use: 2 }), f3.glass(1, 6, 0.2, 2.8, 0.02, { nu: 4, nv: 1, col: rgb(60, 70, 74), use: 2 }), f2.glass(1, 3.4, 3.4, 5.3, 0.02, { nu: 2, nv: 1, col: pane, use: 0 });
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
  // the ledge: a concrete tray across the corner with a strip of light under it, the shop back in its shade
  const tray: V2[] = [S.xz(S.len - 4.6, 0.75), S0.xz(S0.len, 0.75), N0.xz(-0.0, 1.0), N0.xz(N0.len + 0.4, 0.5), N0.xz(N0.len + 0.4, -0.2), S.xz(S.len - 4.6, -0.2)];
  k.block('conc', tray, 3.1, 4.55, L(pale, 0, 0), true);
  for (const f of [S, K, N]) f.rect('conc', f === S ? S.len - 3.2 : 0, f.len, 0, 3.1, -0.9, L(rgb(170, 164, 150)));
  k.quad('conc', S.at(S.len - 3.2, 0, 0), S.at(S.len - 3.2, 0, -0.9), S.at(S.len - 3.2, 3.1, -0.9), S.at(S.len - 3.2, 3.1, 0), L(rgb(170, 164, 150)));
  S.glass(S.len - 3.1, S.len - 0.1, 0.1, 3.05, -0.7, { nu: 3, nv: 1, col: rgb(96, 100, 96), line: 0.05, use: 3 });
  N.glass(0.2, N.len - 0.3, 0.1, 3.05, -0.6, { nu: 4, nv: 1, col: rgb(96, 100, 96), line: 0.05, use: 3 });
  N.glass(0.2, 2.6, 4.75, 6.3, 0.02, { nu: 2, nv: 1, col: pane, use: 0 }), S.glass(S.len - 2.8, S.len - 0.1, 4.75, 6.3, 0.02, { nu: 3, nv: 1, col: pane, use: 0 }), K.glass(0, K.len, 4.6, 6.3, 0.02, { nu: 1, nv: 1, col: pane, use: 0 });
  k.quad('lamp', N.at(0.3, 3.07, -0.25), N.at(5, 3.07, -0.25), N.at(5, 3.07, -0.13), N.at(0.3, 3.07, -0.13), L(rgb(255, 196, 120)));
  N.wash(0.2, N.len, 3.05, 0.6, -0.58, rgb(120, 78, 36));
  k.detail(() => {
    // a cloth banner on the tray, a board on the brick, two chalk boards on the pavement
    S.box('metal', S.len - 4.3, S.len - 1.3, 3.3, 4.35, 0.75, 0.79, L(rgb(206, 204, 198)));
    S.letters('hapjeong_mari', S.len - 3.3, 3.75, 0.3, { col: rgb(44, 46, 52), d: 0.795, t: 0, day: 0.02, night: 0.1 });
    S.letters('hapjeong_mari_ko', S.len - 1.85, 3.72, 0.34, { col: rgb(44, 46, 52), d: 0.795, t: 0, day: 0.02, night: 0.1 });
    for (const u of [2.2, 5]) {
      const p = N.xz(u, 1.7);
      k.bar('conc', [p[0], 0, p[1]], [p[0], 0.95, p[1] - 0.18], 0.55, 0.04, L(rgb(168, 96, 58)), [N.n[0], 0.2, N.n[1]]);
    }
  });
  void G;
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
  const nh: Hole[] = [{ u0: 4.1, u1: 6.4, y0: 6.6, y1: 8.4 }, { u0: 10.4, u1: 11.3, y0: 6.9, y1: 7.6 }];
  NE.wall('conc', 0, 4, 3.1, T, [], C), NE.wall('conc', 4, 13, 0, T, nh, C);
  for (const h of nh) win(k, NE, h, { col: D, deep: 0.25, glass: pane });
  const sh: Hole[] = [{ u0: 2.4, u1: 5.4, y0: 3.8, y1: 5.6 }, { u0: 2.4, u1: 5.4, y0: 0.1, y1: 1.9 }];
  SW.wall('conc', 0, 9, 0, T, sh, C);
  for (const h of sh) win(k, SW, h, { col: D, deep: 0.25, glass: pane, post: (h.u0 + h.u1) / 2 });
  const wh: Hole[] = [{ u0: 1.1, u1: 1.7, y0: 7, y1: 7.9 }, { u0: 0.7, u1: 1.3, y0: 1, y1: 1.7 }];
  NW.wall('conc', 0, NW.len, 0, T, wh, C);
  for (const h of wh) win(k, NW, h, { col: D, deep: 0.2, glass: pane });
  IN.rect('conc', 0, 4, 3.1, T, 0, C);
  F9.rect('conc', 0, F9.len, 0, T, 0, D), F9.glass(0.2, 1.4, 3.7, 5.9, 0.02, { nu: 1, nv: 1, col: rgb(60, 66, 68), use: 0 }), F9.glass(0.2, 1.4, 6.3, 8.6, 0.02, { nu: 1, nv: 1, col: rgb(60, 66, 68), use: 0 }), F9.glass(0.2, 1.4, 0.1, 2.6, 0.02, { nu: 1, nv: 1, col: rgb(60, 66, 68), use: 3 });
  k.cap('conc', [P(9, 0), P(13, 0), P(13, 1.85), P(9, 1.85)], 3.1, L(shade(con, 0.9)), true);
  k.block('conc', [P(9, 1.62), P(12, 1.62), P(12, 1.85), P(9, 1.85)], 0, 3.1, C);
  new Face(k, P(8.2, 1.62), P(8.2, 0)).rect('conc', 0, 1.62, 0, 3.1, 0, C);
  // the arm's end: a square eye, the glass deep in it
  const eye: Hole = { u0: 0.32, u1: END.len - 0.32, y0: 3.55, y1: 8.5 };
  END.wall('conc', 0, END.len, 3.1, T, [eye], C), END.reveal('conc', eye, 0.42, D);
  fitOut(k, END, eye.u0, eye.u1, eye.y0, eye.y1, -0.42, ['lobby'], 3, rgb(226, 222, 212));
  k.detail(() => END.frame(eye, -0.42, 0.05, 0.08, dk, { y: [6.2] }));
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
  Fw.k.quad('glass', Fw.at(...inner[0], -0.9), Fw.at(...inner[1], -0.9), Fw.at(...inner[2], -0.9), Fw.at(...inner[3], -0.9), { col: rgb(82, 96, 104), aux: [0.02, 0.01, 3] }, [[7, 3], [9, 3], [8.1, 6], [7, 6]]);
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
    k.bar('conc', lo, hi, 0.95, 0.16, C);
    k.bar('conc', V(9, 2.5, y - 1.35), V(10.7, 2.5, y), 0.95, 0.16, C);
    k.detail(() => {
      for (const [a, b] of [[L1[3], tip], [tip, L1[1]]] as [V2, V2][]) {
        const f = new Face(k, a, b);
        for (let u = 0; u <= f.len; u += 0.13) f.box('metal', u, u + 0.018, y, y + (i ? 1.05 : 2.55), -0.02, 0, L(rgb(150, 152, 150)));
        f.box('metal', 0, f.len, y + 1.02, y + 1.07, -0.03, 0.01, L(rgb(150, 152, 150)));
      }
    });
  }
  k.tube('conc', ...P(13.6, 3), 0.15, 0, 2.2, C, 12);
  k.block('conc', [P(8.3, 0), P(13.4, 0), P(15.9, 1), P(16.2, 2.8), P(9, 4.2), P(9, 1.62)], 0, 0.05, L(rgb(176, 172, 160), 1.6, 1.6));
  k.detail(() => {
    IN.box('metal', 3.05, 3.3, 1.5, 1.72, -0.02, 0.02, L(rgb(44, 60, 92)));
    k.quad('lamp', V(10.2, 0.8, 3.09), V(10.35, 0.8, 3.09), V(10.35, 0.95, 3.09), V(10.2, 0.95, 3.09), L(rgb(255, 232, 196)));
    for (let i = 0; i < 6; i++) k.shrub(...V(9.6 + i * 0.95, 4.5 - i * 0.22, 0), 0.42, 40 + i);
  });
}
