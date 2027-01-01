// 양화로 153: the cinema's tower in purple and white bands.
import { disc, I } from '../indoors';
import { Face, inset, rgb, type Kit, type V2, type V3 } from '../kit';
import { plant } from '../station';
import { fitOut } from '../trades';
import { aBoard, BLACK, cables, camera, condenser, doors, drain, G, gas, L, meters, put, STEEL } from './parts';

/**
 * Measured on two street photographs of 2019 at once (tools/photo/stripe.py, 2 px off on the average): the front 24.7 m wide, its left half
 * in bands of 2.11 m from 18.8 m up, its right half a veil of slats from 14.3 m hung on fins every 2.05 m; storeys of glass
 * with a frosted strip over each floor, a canopy of dark glass at 4.1 to 5.6 m. The side by the lane is white on pale grey.
 */
export function stripeTower(k: Kit) {
  const ring: V2[] = [[-235, 91.5], [-253.6, 107.8], [-270.1, 89.9], [-269.4, 89.2], [-270.7, 87.4], [-251, 67.8], [-248.2, 65.3], [-235.3, 79.1], [-240.9, 85]];
  const Y0 = 18.83, P = 2.11, N = 18, H = 57.5, J = 12.24, LO = 14.32, LT = 46.6, M = 2.06;
  const white = L(rgb(178, 175, 186), M, 0), purple = L(rgb(62, 52, 82), M, 0), pale = L(rgb(158, 158, 166), M, 0), grey = L(rgb(112, 113, 118), 1.5, 1.5), stone = L(rgb(128, 128, 130), 1.2, 0.6), K = L(BLACK), IRON = L(rgb(146, 150, 154));
  const clear = rgb(70, 90, 94), frost = rgb(116, 138, 130);
  const front = new Face(k, [-253.6, 107.8], [-235, 91.5]);
  /** Bands of sheet from u0 to u1, each white one lying over the purple. */
  const bands = (f: Face, u0: number, u1: number, from: number, y1: number, a = purple, b = white, d = 0) => {
    for (let i = from; Y0 + i * P < y1; i++) { const y = Y0 + i * P, t = Math.min(y1, y + P); f.rect('metal', u0, u1, Math.max(0, y), Math.min(y1, y + 1.17), d, a); if (y + 1.15 < y1) f.box('metal', u0, u1, Math.max(0, y + 1.15), t, d - 0.05, d + 0.07, b); }
  };
  /** A storey of point-fixed glass: clear below, frosted from `c` up over the floor. */
  const glass = (f: Face, u0: number, u1: number, y0: number, c: number, y1: number) => {
    const n = Math.max(1, Math.round((u1 - u0) / M)), w = (u1 - u0) / n;
    f.glass(u0, u1, y0, c, -0.06, { nu: n, nv: 1, col: clear, line: 0.018, use: 2 });
    if (y1 > c) f.glass(u0, u1, c, y1, -0.06, { nu: n, nv: 1, col: frost, line: 0.018, use: 4 });
    k.detail(() => { for (let i = 0; i <= n; i++) for (const y of [y0 + 0.12, c, y1 - 0.12]) { const u = Math.min(u1 - 0.09, Math.max(u0 + 0.09, u0 + i * w)); f.box('metal', u - 0.07, u + 0.07, y - 0.02, y + 0.02, -0.05, 0.05, IRON), f.box('metal', u - 0.02, u + 0.02, y - 0.07, y + 0.07, -0.05, 0.05, IRON); } });
  };
  const FL: [number, number, number][] = [[5.6, 8.38, 10], [10, 12.74, 14.5], [14.5, 17.53, Y0]];
  for (const f of k.faces(ring)) {
    const c = f.n[0] * front.n[0] + f.n[1] * front.n[1];
    if (c > 0.99 && f.len > 20) continue;
    if (f.len > 20 && f.a[0] < -260 && f.n[1] > 0) {
      // ---- the lane's side: white on pale grey, glass round the corner, grey sheet behind it, a black foot with the way in to the lifts
      const E = f.len, g = E - 11.3;
      bands(f, 0, E, 0, H, pale, white);
      for (const [a, b, t] of FL) glass(f, g, E, a, b, t);
      f.rect('metal', 0, g, 5.6, 13.4, 0, grey), f.glass(0, g, 13.4, Y0, -0.06, { nu: 6, nv: 2, col: frost, line: 0.02, use: 4 }), f.box('metal', g - 0.12, g + 0.12, 5.6, Y0, -0.08, 0.1, IRON);
      f.box('metal', 0, E, 4.07, 5.6, -0.1, 0.12, L(rgb(44, 45, 48), M, 0.76));
      fitOut(k, f, E - 9.6, E - 0.4, 0.12, 4.07, -0.3, ['shoes'], 21), f.box('conc', E - 9.6, E - 0.4, -0.5, 0.12, -0.4, 0, L(rgb(70, 70, 72)));
      f.wall('stone', 0, E, -0.5, 4.07, [{ u0: E - 9.6, u1: E - 0.4, y0: 0.12, y1: 4.07 }, { u0: 8.4, u1: 11.6, y0: 0, y1: 3.1 }, { u0: 1, u1: 6.4, y0: 0, y1: 3.3 }], L(rgb(62, 62, 66), 1.2, 0.8));
      fitOut(k, f, 8.4, 11.6, 0.05, 3.1, -0.5, ['lobby'], 1), f.reveal('stone', { u0: 8.4, u1: 11.6, y0: 0.05, y1: 3.1 }, 0.5, K), doors(f, 9.0, 11.0, 0.05, 2.4, -0.48);
      f.rect('metal', 1, 6.4, 0, 3.3, -0.25, L(rgb(104, 108, 112), 0, 0.12)), f.reveal('stone', { u0: 1, u1: 6.4, y0: 0, y1: 3.3 }, 0.25, K); // (the lorries' shutter)
      k.detail(() => {
        for (const y of [0, 1.1, 2.2]) f.box('metal', E - 9.6, E - 0.4, y + 0.1, y + 0.16, -0.32, -0.2, K); for (let i = 0; i <= 5; i++) f.box('metal', E - 9.6 + i * 1.84 - 0.04, E - 9.6 + i * 1.84 + 0.04, 0.12, 4.07, -0.32, -0.18, K);
        for (let i = 0; i < 9; i++) f.box('metal', 0.1, 1.1, 20.4 + i * 4.22, 21.7 + i * 4.22, 0, 0.5, L(rgb(52, 50, 60)), true); // the stair's hoods by the back corner
        f.box('metal', 8.2, 11.8, 3.15, 3.35, -0.1, 0.9, K, true), f.letters('czv', 10, 3.42, 0.5, { col: rgb(190, 56, 52), d: 0.75, t: 0.08, day: 0.2, night: 1.2 });
        for (const u of [1.3, 1.9]) f.box('metal', 6.7 + u - 1.3, 7.0 + u - 1.3, 1.1, 1.9, 0, 0.14, L(rgb(150, 152, 152)));
        for (let i = 0; i < 5; i++) { const p = f.xz(E - 1.5 - i * 1.9, 1.2); k.tube('metal', p[0], p[1], 0.06, -0.1, 0.85, L(STEEL), 10), k.tube('metal', p[0], p[1], 0.063, 0.66, 0.74, L(rgb(168, 136, 62)), 10); }
      });
      for (let i = 0; i < 16; i++) f.box('metal', E - 8.2, E - 3.2, 51.2 + i * 0.28, 51.36 + i * 0.28, 0, 0.16, L(rgb(54, 54, 60))); f.rect('metal', E - 8.2, E - 3.2, 51.1, 55.8, 0.08, L(rgb(30, 30, 34)));
      f.letters('czv', E - 1.5, 54.6, 1.5, { col: rgb(186, 50, 48), side: rgb(104, 26, 28), d: 0.3, t: 0.35, day: 0.15, night: 1.3, down: 1.15 });
      camera(f, E - 10.2, 3.5), camera(f, 7.6, 3.6), cables(f, 0.4, 8, 3.75, 0, 3, 4);
      f.wash(8.2, 11.8, 3.1, 0.6, -0.02, rgb(44, 42, 38));
      continue;
    }
    // ---- the other sides: bands down to the ground by the notch, stone under them at the back
    const street = f.a[0] > -242 && f.b[0] > -250;
    if (street) bands(f, 0, f.len, -8, H), f.rect('stone', 0, f.len, -0.5, 2, 0.08, stone);
    else {
      bands(f, 0, f.len, 0, H), f.rect('stone', 0, f.len, -0.5, Y0, 0, stone);
      if (f.len < 8) continue;
      for (let i = 0; i < 4; i++) for (let j = 0; j < Math.floor(f.len / 5); j++) { const h = { u0: 1.6 + j * 5, u1: 3.4 + j * 5, y0: 5.4 + i * 3.4, y1: 6.8 + i * 3.4 }; f.glass(h.u0, h.u1, h.y0, h.y1, 0.02, { nu: 2, nv: 1, col: rgb(84, 98, 104), line: 0.03 }), k.detail(() => (f.frame(h, 0.02, 0.06, 0.07, IRON), f.box('stone', h.u0 - 0.1, h.u1 + 0.1, h.y0 - 0.1, h.y0, 0, 0.14, stone))); }
      for (let j = 0; j < 6; j++) condenser(f, 2.2 + j * 1.3, 0.3, 0, true); drain(f, 0.5, 0, H - 1, 0, rgb(120, 118, 124)), drain(f, f.len - 0.5, 0, H - 1, 0, rgb(120, 118, 124)), meters(f, f.len * 0.55, 1.2, 6), gas(f, f.len * 0.7, 1.1, 4.4), cables(f, 1, f.len - 1, 3.2, 0, 4, 9);
      k.detail(() => { f.box('metal', f.len * 0.82, f.len * 0.82 + 1.2, 0, 2.2, 0, 0.06, L(rgb(96, 102, 106))), f.box('metal', f.len * 0.82 + 1.02, f.len * 0.82 + 1.07, 0.95, 1.15, 0.06, 0.13, L(STEEL)); });
    }
  }
  // ---- the front
  const f = front, W = f.len;
  bands(f, 0, J, 0, H), bands(f, J, W, 13, H, purple, white, -0.25);
  f.box('metal', J - 0.1, J + 0.1, LO, H, -0.3, 0.16, IRON);
  // the veil: dark glass behind, slats in front, fins that run up past it to the top
  f.glass(J + 0.1, W, LO, LT, -0.3, { nu: 6, nv: 8, col: rgb(58, 72, 78), line: 0.02, use: 0 });
  f.rect('metal', J + 0.1, W, LO, LT, -0.02, { col: rgb(116, 122, 126), aux: [0.32, 0.32, 1] });
  for (let i = 0; i <= 6; i++) { const u = J + 0.3 + (i * (W - J - 0.42)) / 6; f.box('metal', u - 0.05, u + 0.05, LO - 0.1, H + 0.3, -0.1, 0.34, IRON); }
  k.detail(() => {
    for (let y = LO + 0.1; y < LT; y += 0.3) { const P = (u: number, q: number, d: number): V3 => f.at(u, q, d); k.quad('metal', P(J + 0.2, y, 0.16), P(W - 0.1, y, 0.16), P(W - 0.1, y + 0.16, 0), P(J + 0.2, y + 0.16, 0), L(rgb(140, 146, 150))), k.quad('metal', P(W - 0.1, y, 0.155), P(J + 0.2, y, 0.155), P(J + 0.2, y + 0.155, -0.005), P(W - 0.1, y + 0.155, -0.005), L(rgb(70, 74, 78))); }
    // gangways behind it, every other floor, and the clips of the slats
    for (const y of [20.6, 29.5, 38.4]) for (let i = 0; i < 6; i++) { const u = J + 0.3 + ((i + 0.5) * (W - J - 0.42)) / 6; for (const s of [-0.42, 0.42]) f.box('metal', u + s - 0.05, u + s + 0.05, y - 0.35, y + 0.35, 0.1, 0.2, IRON); f.box('metal', u - 0.42, u + 0.42, y - 0.04, y + 0.04, 0.1, 0.2, IRON); }
  });
  // three storeys of glass on the left, two under the veil
  for (const [a, b, t] of FL) glass(f, 0, J, a, b, t);
  for (const [a, b, t] of FL.slice(0, 2)) glass(f, J, W, a, b, Math.min(t, LO));
  for (const [a, b] of [[0, 0.75], [J - 0.8, J + 0.7], [W - 0.75, W]]) f.glass(a, b, 5.6, b < 20 && a < 5 ? Y0 : LO, -0.04, { nu: 1, nv: 3, col: rgb(128, 158, 146), line: 0.012, use: 4 });
  f.box('metal', J - 0.05, J + 0.05, 5.6, Y0, -0.05, 0.05, IRON);
  // cream rails along two floors with the restaurants' names on them, the cinema's in bulbs over them
  const cream = L(rgb(178, 170, 148)), gold = (day = 0.12) => ({ col: rgb(206, 186, 138), side: rgb(104, 90, 62), d: 0.3, t: 0.1, day, night: 1.2 });
  for (const y of [9.06, 13.6]) { f.box('metal', -0.1, J - 0.1, y - 0.09, y + 0.09, 0.14, 0.26, cream, true); k.detail(() => { for (let u = 0.4; u < J; u += M) f.box('metal', u - 0.03, u + 0.03, y - 0.04, y + 0.04, -0.05, 0.15, IRON); }); }
  f.letters('pizza', 3.1, 13.3, 0.85, gold()), f.letters('table', 8.9, 13.3, 0.72, gold()), f.letters('butter', 2.9, 8.82, 0.6, gold()), f.letters('shabu', 9.3, 8.78, 0.68, { ...gold(), col: rgb(198, 156, 66) });
  const cz = f.letters('czv', 3.3, 15.1, 1.35, { col: rgb(150, 44, 46), side: rgb(84, 22, 26), d: 0.15, t: 0.2, day: 0.1, night: 0.9 });
  k.detail(() => {
    for (let i = 0; i < 26; i++) { const u = cz.left - 0.35 + ((cz.w + 0.7) * (i % 13)) / 12, y = i < 13 ? 14.95 : 16.62; disc(k, f.at(u, y, 0.3), 0.001, I(rgb(255, 120, 96), 0, 1), 3), f.box('lamp', u - 0.035, u + 0.035, y - 0.035, y + 0.035, 0.1, 0.2, L(rgb(255, 150, 120))); }
    f.plate('face', [[0, 0.5], [0.5, 0.24], [0.5, -0.3], [0, -0.56], [-0.5, -0.3], [-0.5, 0.24]].map(([x, y]) => [8.3 + x, 15.6 + y] as V2), 0.06, 0.16, G(rgb(112, 64, 128), 0.1, 0.8), L(rgb(60, 36, 70)));
    f.box('face', 7.98, 8.62, 15.5, 15.62, 0.16, 0.18, G(rgb(206, 200, 206), 0.15, 1));
  });
  // printed sheets on the glass: the grill's along the third floor, two posters under it
  f.rect('face', J + 1.3, W - 1, 10.25, 12.6, 0.0, G(rgb(34, 50, 50), 0.02, 0.1)), f.letters('grill', J + 5, 11.1, 0.62, { col: rgb(176, 190, 182), d: 0.0, t: 0.02, day: 0.05, night: 0.6, fit: 6.6 });
  f.pic('ad_drink', W - 3.4, W - 1.1, 10.25, 12.6, 0.02, 0.3, 0, 'sign'), f.pic('film1', W - 6.9, W - 4.9, 5.8, 8.2, 0.02, 0.3, 0, 'sign'), f.pic('ad_tour', W - 4.7, W - 2.9, 5.8, 8.2, 0.02, 0.3, 0, 'sign');
  // the canopy: dark glass sloping out on black arms, a beam along its edge, the shop's name standing on it
  { const y1 = 5.6, y2 = 4.55, D = 1.9, n = 12, q = (u: number, y: number, d: number): V3 => f.at(u, y, d);
    for (const [a, b] of [[q(0, y2, D), q(W, y2, D)]]) k.quad('glass', a, b, q(W, y1, 0.05), q(0, y1, 0.05), { col: rgb(44, 50, 54), aux: [-0.03, 0.03, -1] }, [[0, 0], [n, 0], [n, 1], [0, 1]]);
    k.quad('metal', q(W, y2 - 0.05, D), q(0, y2 - 0.05, D), q(0, y1 - 0.06, 0.05), q(W, y1 - 0.06, 0.05), L(rgb(34, 35, 38)));
    f.box('metal', -0.1, W + 0.1, 4.07, 4.55, D - 0.12, D + 0.06, L(rgb(40, 41, 44), M, 0), true), f.box('metal', 0, W, 4.07, 4.2, -0.1, D - 0.1, L(rgb(44, 45, 48), M, 0), true);
    k.detail(() => { for (let i = 0; i <= n; i++) k.bar('metal', q((i * W) / n, y1 + 0.03, 0.08), q((i * W) / n, y2 + 0.05, D), 0.07, 0.1, K); for (let u = 1; u < W; u += 1.55) for (const d of [0.5, 1.35]) disc(k, f.at(u, 4.06, d), 0.07, I(rgb(255, 240, 214), 0, 2.4), 10); }); }
  f.rect('metal', 0, W, 4.07, 5.6, -0.03, L(rgb(44, 45, 48), M, 0.76));
  f.letters('shoes', 15.6, 4.62, 0.95, { col: rgb(188, 172, 126), side: rgb(96, 84, 56), d: 1.9, t: 0.16, day: 0.12, night: 1.1 }), f.letters('spa', 16, 4.2, 0.2, { col: rgb(206, 200, 184), d: 1.97, t: 0.03, day: 0.2, night: 1.1 });
  f.wash(0.3, W - 0.3, 4.07, 1.2, 0.02, rgb(54, 46, 34));
  // the shop: black frames, a bar at 2.9 m, the way in between two dark piers
  const in0 = 14.1, in1 = 18.3;
  fitOut(k, f, 0.3, in0 - 0.45, 0.12, 4.07, -0.35, ['shoes', 'clothes'], 2), fitOut(k, f, in1 + 0.45, W - 0.3, 0.12, 4.07, -0.35, ['shoes'], 9), fitOut(k, f, in0, in1, 0.05, 4.07, -1.6, ['market'], 4, rgb(150, 146, 138));
  for (const u of [in0 - 0.45, in1]) f.box('metal', u, u + 0.45, 0, 4.07, -1.6, 0.12, K, true); f.box('conc', 0, W, -0.5, 0.12, -0.45, -0.05, L(rgb(70, 70, 72), 1.2, 0)), f.box('metal', in0, in1, 3.0, 4.07, -1.55, -0.1, L(rgb(36, 37, 40), M, 0), true);
  f.box('conc', in0, in1, -0.3, 0.05, -1.7, 0.02, L(rgb(112, 110, 106), 0.6, 0.6));
  for (const u of [0, W - 0.3]) f.box('metal', u, u + 0.3, 0, 4.07, -0.4, 0.08, K, true);
  doors(f, in0 + 0.1, in0 + 2.1, 0.05, 2.5, -1.58, K), doors(f, in1 - 2.1, in1 - 0.1, 0.05, 2.5, -1.58, K);
  k.detail(() => {
    for (const [a, b] of [[0.3, in0 - 0.45], [in1 + 0.45, W - 0.3]]) {
      const n = Math.max(1, Math.round((b - a) / M)); for (let i = 0; i <= n; i++) f.box('metal', a + ((b - a) * i) / n - 0.035, a + ((b - a) * i) / n + 0.035, 0.12, 4.07, -0.38, -0.24, K);
      for (const y of [0.16, 2.9, 4.03]) f.box('metal', a, b, y - 0.04, y + 0.04, -0.38, -0.26, K);
    }
    for (const [u, id] of [[1.5, 'ad_face1'], [5.9, 'ad_face3'], [20.2, 'ad_face2']] as const) f.pic(id, u, u + 1.05, 0.9, 2.5, -0.33, 0.25, 0, 'sign');
    f.box('face', 9.2, 9.75, 0.9, 3.7, -0.32, -0.26, G(rgb(196, 152, 62), 0.15, 0.9)); // (the tall gold word in the window)
    const q = put(k, f, 0.12, -0.35); for (const [u, v, t] of [[3.3, 1.3, 2.9], [7.7, 1.6, 0.4], [21.8, 1.5, 3.3]] as V3[]) q.who(u, v, t, false, 0, u);
  });
  // brown troughs of green under the canopy, a board, bins for umbrellas
  for (const u of [2.2, 8.2, 11.2, 20.8]) { f.box('metal', u, u + 1.5, 0, 0.62, 0.45, 0.95, L(rgb(96, 62, 46), 0.25, 0)), k.detail(() => { f.box('conc', u + 0.04, u + 1.46, 0.62, 0.63, 0.49, 0.91, L(rgb(52, 44, 36))); for (let i = 0; i < 3; i++) k.shrub(...f.at(u + 0.28 + i * 0.47, 0.6, 0.7), 0.36, Math.round(u * 10) + i); }); }
  aBoard(f, 13.0, 1.0, 0), camera(f, 13.9, 3.6, 0.12);
  k.roof('metal', ring, H, 1.0, 0.3, white);
  plant(k, inset(ring, 5), H - 1, 153);
  { const r = front; for (let i = 0; i < 5; i++) condenser(r, 4 + i * 1.3, H - 1, -2.2, true); }
  for (let i = 0; i <= 12; i++) { const a = f.xz((i * W) / 12, -0.6); k.detail(() => k.tube('metal', a[0], a[1], 0.025, H, H + 1, IRON, 6)); }
  k.detail(() => f.wire('metal', [[0, H + 1, -0.6], [W, H + 1, -0.6]], 0.04, IRON));
}
