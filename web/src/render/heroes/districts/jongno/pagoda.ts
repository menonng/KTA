// 탑골공원: the marble pagoda of 원각사 터 in its glass house, the wall of rubble with pines behind it
// (docs/districts/jongno.md: photographs, measures, estimates).
import { ball } from '../../indoors';
import { Face, inset, rgb, rng, shade, type Kit, type Look, type RGB, type V2, type V3 } from '../../kit';
import { G, L, turned } from './parts';

/**
 * The case is the map's 8.9 m square, 14.8 m high, four panes across and six up (read off a picture taken almost square to it).
 * The pagoda: three storeys on a plan of twenty corners, each wing under a hipped roof of its own, seven square storeys on them;
 * widths and the heights of the eaves scaled from the same picture, its top 12.6 m.
 */
export function pagodaCase(k: Kit) {
  const ring: V2[] = [[5540.45, -1574.35], [5532.05, -1570.9], [5528.75, -1579.3], [5537.1, -1582.7]], H = 14.8, g0 = 1.15, g1 = 13.2;
  const ST = L(rgb(150, 160, 170), 2.9, 0), SD = L(rgb(112, 122, 132)), SLIT = L(rgb(66, 72, 78), 0, 0.07), BOLT = L(rgb(140, 148, 152)), J = L(rgb(52, 84, 84));
  const cx = 5534.6, cz = -1576.8, yaw = Math.atan2(3.45, 8.4), R = rng(1276);
  // ---- what it stands on: dark granite, and the ground of the pagoda inside
  k.block('stone', inset(ring, -1.1), 0, 0.1, L(rgb(128, 128, 126), 0.9, 0.45));
  k.cap('stone', inset(ring, 0.5), 0.34, L(rgb(112, 110, 104), 0.6, 0.6));
  for (const [i, f] of k.faces(ring).entries()) {
    const a0 = 0.72, a1 = f.len - 0.72, W = a1 - a0;
    // pairs of rolled columns at the corners: flanges before and behind, the web drawn back between them, plates where beams meet them
    for (const [a, b] of [[0, 0.62], [f.len - 0.62, f.len]]) {
      f.box('metal', a + 0.12, b - 0.12, 0, H, -0.5, -0.14, L(rgb(132, 142, 152), 0, 2.9));
      f.box('metal', a, a + 0.15, 0, H, -0.5, 0.02, ST), f.box('metal', b - 0.15, b, 0, H, -0.5, 0.02, ST);
      k.detail(() => {
        for (const y of [0.42, g0 - 0.05, g1 + 0.05, g1 + 0.48, g1 + 1.02, H - 0.2]) f.box('metal', a + 0.02, b - 0.02, y, y + 0.03, -0.3, 0, SD);
        f.box('metal', a - 0.06, b + 0.06, 0.1, 0.13, -0.5, 0.1, SD);
        for (const u of [a - 0.02, b + 0.02]) for (const d of [0.05, -0.1]) { const p = f.xz(u, d); k.tube('metal', p[0], p[1], 0.022, 0.13, 0.19, BOLT, 6); }
      });
    }
    // the plinth: a beam, air drawn in under it behind blades; the same over the glass
    for (const [y0, y1, v0, v1, d] of [[0.1, g0, 0.16, 0.56, -0.06], [g1, H - 0.1, g1 + 0.52, g1 + 1, -0.06]] as const) {
      f.box('metal', 0.6, f.len - 0.6, y0, v0, -0.5, d, ST), f.box('metal', 0.6, f.len - 0.6, v1, y1, -0.5, d, ST), f.rect('metal', 0.6, f.len - 0.6, v0, v1, -0.24, SLIT);
      f.box('metal', 0.6, f.len - 0.6, v1, v1 + 0.04, -0.2, 0.05, SD), f.box('metal', 0.6, f.len - 0.6, y1 - 0.05, y1, -0.3, 0.06, SD), f.box('metal', 0.6, f.len - 0.6, v0 - 0.04, v0, -0.2, 0.05, SD);
      k.detail(() => {
        for (let j = 0; j <= 5; j++) f.box('metal', 0.6 + ((f.len - 1.2) * j) / 5 - 0.05, 0.6 + ((f.len - 1.2) * j) / 5 + 0.05, v0, v1, -0.24, -0.03, ST);
        for (let y = v0 + 0.03; y < v1 - 0.02; y += 0.07) f.k.quad('metal', f.at(0.65, y, -0.09), f.at(f.len - 0.65, y, -0.09), f.at(f.len - 0.65, y + 0.04, -0.18), f.at(0.65, y + 0.04, -0.18), L(rgb(128, 136, 144)));
      });
    }
    // the glass: four by six, green in itself; seen from within through the far side
    for (const [e, g] of [[f, 0.9], [new Face(k, f.b, f.a), 1.5]] as const) {
      const d = e === f ? -0.14 : 0.17;
      e.rect('pane', f === e ? a0 - 0.1 : 0.62, f.len - 0.62, g0, g1, d, { col: [1, 1, 1], aux: [e === f ? 0.3 : 0.34, e === f ? 1.2 : 0.4, 0] });
      const V = (u: number, y: number) => e.at(u, y, d + 0.006), c = (q: number): RGB => shade(rgb(44, 128, 116), 0.12 * g * q), b = k.buf('wash'), n: V3 = [e.n[0], 0, e.n[1]];
      const put = (p: V3, q: number) => b.vert([p[0] - k.cx, p[1], p[2] - k.cz], n, [0, 0], c(q), [0, 0, 0]);
      const u0 = 0.62, u1 = f.len - 0.62, m = 5.5;
      for (const [y0, y1, q0, q1] of [[g0, m, 0.8, 0.62], [m, g1, 0.62, 0.9]]) { const A = V(u0, y0), B = V(u1, y0), C = V(u1, y1), D = V(u0, y1); put(A, q0), put(B, q0), put(C, q1), put(A, q0), put(C, q1), put(D, q1); }
    }
    k.detail(() => {
      const w = W / 4, h = (g1 - g0) / 6, S = L(rgb(96, 124, 122));
      for (let j = 0; j <= 4; j++) f.box('metal', a0 + j * w - 0.008, a0 + j * w + 0.008, g0, g1, -0.15, -0.132, J);
      for (let j = 1; j < 6; j++) f.box('metal', a0 - 0.1, a1 + 0.1, g0 + j * h - 0.008, g0 + j * h + 0.008, -0.15, -0.132, J);
      // four bolts where panes meet, the arms of a spider behind them, tubes it is tied to
      for (let j = 0; j <= 4; j++) for (let e = 0; e <= 6; e++) for (const [p, q] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        if ((j === 0 && p < 0) || (j === 4 && p > 0) || (e === 0 && q < 0) || (e === 6 && q > 0)) continue;
        const u = a0 + j * w + p * 0.085, y = g0 + e * h + q * 0.085;
        f.plate('metal', Array.from({ length: 6 }, (_, t) => [u + Math.cos(t * 1.0472) * 0.027, y + Math.sin(t * 1.0472) * 0.027] as V2), -0.115, -0.115, BOLT);
        if (e && e < 6) k.bar('metal', f.at(u, y, -0.17), f.at(a0 + j * w, g0 + e * h, -0.27), 0.03, 0.03, BOLT);
      }
      for (let j = 1; j < 4; j++) for (const d of [-0.3, -0.62]) k.bar('metal', f.at(a0 + j * w, g0, d), f.at(a0 + j * w, g1, d), 0.032, 0.032, S);
      for (let e = 1; e < 6; e++) { k.bar('metal', f.at(a0, g0 + e * h, -0.3), f.at(a1, g0 + e * h, -0.3), 0.026, 0.026, S); for (let j = 1; j < 4; j++) k.bar('metal', f.at(a0 + j * w, g0 + e * h, -0.3), f.at(a0 + j * w, g0 + e * h, -0.62), 0.03, 0.03, S), k.bar('metal', f.at(a0 + j * w, g0 + (e - 0.5) * h, -0.62), f.at(a0 + j * w, g0 + e * h, -0.3), 0.025, 0.025, S); }
      // along the back: the ladder up to the lamps with its cage
      if (i === 2) {
        for (const u of [6.5, 7.05]) k.bar('metal', f.at(u, g0, -0.8), f.at(u, g1, -0.8), 0.06, 0.06, S);
        for (let y = g0 + 0.3; y < g1; y += 0.3) k.bar('metal', f.at(6.5, y, -0.8), f.at(7.05, y, -0.8), 0.03, 0.03, S);
        for (let y = 3.4; y < g1; y += 1.1) for (let t = 0; t < 6; t++) { const p = (q: number): V3 => f.at(6.775 + Math.cos(q * 0.5236) * 0.36, y, -0.85 - Math.sin(q * 0.5236) * 0.5); k.bar('metal', p(t), p(t + 1), 0.045, 0.02, S); }
        for (const u of [6.45, 6.775, 7.1]) k.bar('metal', f.at(u, 3.4, u === 6.775 ? -1.35 : -1), f.at(u, g1 - 0.6, u === 6.775 ? -1.35 : -1), 0.03, 0.03, S);
      }
      // lamps along the roof's edge
      for (let j = 0; j < 4; j++) { const p = f.at(0.5 + ((f.len - 1) * j) / 3, H + 0.06, 0.12); k.bar('metal', p, [p[0], H + 0.16, p[2]], 0.03, 0.03, SD), ball(k, 'metal', [p[0], H + 0.2, p[2]], 0.055, BOLT, 6); }
    });
    f.box('metal', -0.2, f.len + 0.2, H - 0.1, H + 0.04, -0.6, 0.22, L(rgb(96, 102, 108)), true);
  }
  // the roof, and its underside of white cassettes with lamps between them
  k.block('metal', inset(ring, 0.2), H, H + 0.16, L(rgb(128, 134, 138), 0.9, 0.9));
  k.detail(() => { const r = turned(cx, cz, 1.3, 1, yaw); k.block('metal', r, H + 0.16, H + 0.5, L(rgb(150, 154, 156), 0.6, 0.2)); });
  k.cap('inn', inset(ring, 0.35), g1 + 0.1, { col: rgb(140, 158, 152), aux: [0.05, 3, 1] }, true);
  const T = (a: number, y: number, b: number): V3 => [cx + a * Math.cos(yaw) + b * Math.sin(yaw), y, cz - a * Math.sin(yaw) + b * Math.cos(yaw)];
  k.detail(() => {
    for (let a = -3; a <= 3; a++) { k.bar('inn', T(a * 1.1, g1 + 0.04, -3.9), T(a * 1.1, g1 + 0.04, 3.9), 0.09, 0.12, { col: rgb(176, 188, 184), aux: [0.06, 2, 1] }); k.bar('inn', T(-3.9, g1 + 0.04, a * 1.1), T(3.9, g1 + 0.04, a * 1.1), 0.05, 0.1, { col: rgb(176, 188, 184), aux: [0.06, 2, 1] }); }
    for (const a of [-2.75, 2.75]) for (const b of [-2.75, -0.55, 0.55, 2.75]) { const p = T(a, g1 + 0.02, b); k.box('lamp', p[0], p[1], p[2], 0.16, 0.03, 0.16, yaw, { col: rgb(236, 226, 200) }, true); }
    // floodlights on the floor round it
    for (const [a, b] of [[-2.7, -2.7], [2.7, -2.7], [2.7, 2.7], [-2.7, 2.7]]) { const p = T(a, 0.34, b); k.box('metal', p[0], p[1], p[2], 0.2, 0.28, 0.16, yaw + Math.atan2(a, b), SD); k.box('lamp', p[0], p[1] + 0.28, p[2], 0.15, 0.02, 0.12, yaw + Math.atan2(a, b), { col: rgb(236, 220, 180) }); }
  });

  // ---- the pagoda, marble gone grey and green
  const M = rgb(128, 134, 114), D = rgb(98, 106, 88), DK = rgb(66, 74, 60), tone = (c: RGB): Look => L(shade(c, 0.94 + R() * 0.12));
  /** The plan of twenty corners: wings `n` half wide out to r, the square `m` between them. */
  const plan = (r: number, n: number, m: number): V2[] => { const q: V2[] = [[n, r], [n, m], [m, m], [m, n], [r, n]], o: V2[] = []; for (let s = 0; s < 4; s++) for (const [a, b] of q) { const t = [[a, b], [b, -a], [-a, -b], [-b, a]][s]; const p = T(t[0], 0, t[1]); o.push([p[0], p[2]]); } return o; };
  /** One wing's roof towards quarter s: hipped, its slopes sagging, the two corners turned up. */
  const hip = (s: number, hw: number, end: number, y: number, h: number, lift: number, from: number, rows: number) => {
    const P = (a: number, yy: number, b: number): V3 => { const [x, z] = [[a, b], [b, -a], [-a, -b], [-b, a]][s]; return T(x, yy, z); }, up = (t: number) => y + h * (0.5 * t + 0.5 * t * t), run = Math.min(hw * 0.95, end - 0.1);
    const front = (e: number, t: number) => P(e * hw * (1 - t), up(t) + lift * Math.abs(e) ** 3 * (1 - t) ** 2, end - t * run + 0.05 * Math.abs(e) ** 3 * (1 - t));
    const side = (g: number, q: number, t: number) => P(g * hw * (1 - t), up(t) + lift * q ** 5 * (1 - t) ** 2, from + (end - t * run - from) * q);
    const l = tone(M), low = (p: V3, d: number): V3 => [p[0], p[1] - d, p[2]], N = 4, V = 2;
    const sheet = (f: (a: number, t: number) => V3, a0: number, a1: number) => {
      for (let i = 0; i < N; i++) {
        const a = a0 + ((a1 - a0) * i) / N, b = a0 + ((a1 - a0) * (i + 1)) / N;
        for (let j = 0; j < V; j++) k.quad('stone', f(a, j / V), f(b, j / V), f(b, (j + 1) / V), f(a, (j + 1) / V), l);
        k.quad('stone', low(f(a, 0), 0.07), low(f(b, 0), 0.07), f(b, 0), f(a, 0), tone(D));
        k.quad('stone', low(f(a, 0), 0.07), low(f(a, 0.4), 0.2), low(f(b, 0.4), 0.2), low(f(b, 0), 0.07), L(DK));
      }
      k.detail(() => { // rows of tiles, cut in the same stone
        if (rows) for (let i = 0; i <= rows; i++) { const a = a0 + ((a1 - a0) * i) / rows; k.bar('stone', f(a, 0), f(a, 0.5), 0.045, 0.05, tone(M)), i % 2 && k.bar('stone', f(a, 0.5), f(a, 1), 0.04, 0.04, tone(M)); }
      });
    };
    sheet((e, t) => front(e, t), -1, 1), sheet((q, t) => side(1, 1 - q, t), 0, 1), sheet((q, t) => side(-1, q, t), 0, 1);
    k.detail(() => { for (const g of [-1, 1]) for (let j = 0; j < 2; j++) k.bar('stone', front(g, j / 2), front(g, (j + 1) / 2), 0.07, 0.08, tone(M)); });
    k.bar('stone', P(0, up(1) + 0.03, end - run + 0.04), P(0, up(1) + 0.03, from), 0.09, 0.12, tone(M));
  };
  /** Walls of a storey: posts on the corners, framed panels with figures in low relief, a rail of stone under and over. */
  const walls = (r: V2[], y0: number, y1: number, posts: number, carve: boolean) => {
    k.ring('stone', r, y0, y1, L(D)), k.cap('stone', r, y1, L(D));
    k.block('stone', inset(r, -0.07), y0, y0 + 0.07, tone(M)), k.block('stone', inset(r, -0.05), y1 - 0.09, y1, tone(M), true);
    k.detail(() => {
      for (const p of r) k.tube('stone', p[0], p[1], posts, y0 + 0.05, y1 - 0.05, tone(M), 6);
      for (const f of k.faces(r)) {
        const n = f.len > 1 ? 2 : 1, w = (f.len - posts * 2) / n, h = y1 - y0;
        if (f.len < 0.34) continue;
        for (let i = 0; i < n; i++) {
          const a = posts + i * w + 0.03, b = a + w - 0.06, q = { u0: a, u1: b, y0: y0 + 0.12, y1: y1 - 0.14 };
          if (b - a < 0.12) continue;
          f.frame(q, 0, 0.025, 0.035, tone(M), {}, 'stone');
          if (carve) for (let j = 0, m = Math.max(1, Math.round((b - a) / 0.23)); j < m; j++) { // (worn figures: a body and a head each, no more than that)
            const u = a + ((b - a) * (j + 0.5)) / m, g = h * (0.2 + R() * 0.07), c = tone(M);
            ball(k, 'conc', f.at(u, y0 + 0.16 + g, 0), 0.07, c, 6, g / 0.085), ball(k, 'conc', f.at(u, y0 + 0.17 + g * 1.95, 0.015), 0.034, c, 6);
          }
        }
      }
    });
  };
  /** Little balusters round the foot of a storey. */
  const rail = (r: V2[], y: number, h: number) => {
    for (const f of k.faces(r)) { f.box('stone', 0, f.len, y + h - 0.035, y + h, -0.06, 0, tone(M), true), f.box('stone', 0, f.len, y, y + 0.05, -0.06, 0, tone(M)); k.detail(() => { const n = Math.max(1, Math.round(f.len / 0.26)); for (let i = 0; i <= n; i++) f.box('stone', (f.len * i) / n - 0.018, (f.len * i) / n + 0.018, y, y + h + (i % 3 ? 0 : 0.05), -0.05, -0.01, tone(M)); }); f.rect('stone', 0, f.len, y, y + h, -0.045, L(DK)); }
  };
  // three steps of the base (the lower two behind the plinth), then the winged storeys
  for (const [r, a, b] of [[2, 0.3, 0.62], [1.9, 0.62, 1.05]]) walls(plan(r, r * 0.52, r * 0.8), a, b, 0.05, false);
  k.block('stone', plan(1.98, 1.02, 1.58), 1.05, 1.2, tone(M)), walls(plan(1.78, 0.93, 1.42), 1.2, 1.62, 0.05, true), k.block('stone', plan(1.95, 1.0, 1.56), 1.62, 1.74, tone(M), true);
  const W3: [number, number, number, number][] = [[1.5, 1.74, 2.82, 0.44], [1.36, 3.38, 4.3, 0.42], [1.24, 4.84, 5.66, 0.36]];
  W3.forEach(([r, y0, y1, h], i) => {
    const n = r * 0.48, m = r * 0.74, o = 0.34;
    walls(plan(r, n, m), y0, y1, 0.065, true);
    for (const [e, y] of [[0.1, 0], [0.19, 0.07]]) k.block('stone', plan(r + e, n + e, m + e), y1 + y, y1 + y + 0.07, tone(D), true);
    const roof = (y: number, q: number) => {
      for (let s = 0; s < 4; s++) hip(s, n + o * q, r + o * q, y, h, 0.15, 0.3, 6);
      // (the square between the wings, with its corners out under roofs of their own)
      for (let s = 0; s < 4; s++) hip(s, m + o * q * 0.8, m + o * q * 0.8, y - 0.03, h * 0.95, 0.13, 0.25, 7);
    };
    roof(y1 + 0.2, 1);
    if (i === 2) { walls(plan(r - 0.12, n - 0.06, m - 0.1), y1 + 0.34, y1 + 0.66, 0.05, false), roof(y1 + 0.72, 0.92); }
    else rail(plan(r - 0.02, n - 0.04, m - 0.02), y1 + 0.44, 0.2), k.block('stone', plan(r - 0.06, n - 0.06, m - 0.05), y1 + 0.3, y1 + 0.5, tone(D));
  });
  // seven square storeys
  let y = 6.7;
  k.block('stone', turned(cx, cz, 0.86, 0.86, yaw), 6.45, y, tone(M));
  for (let i = 0; i < 7; i++) {
    const r = 0.74 - i * 0.05, h = 0.5 - i * 0.02, sq = (q: number) => turned(cx, cz, q, q, yaw);
    k.block('stone', sq(r + 0.07), y, y + 0.06, tone(M), true);
    walls(sq(r), y + 0.06, y + h, 0.045, i < 4);
    k.block('stone', sq(r + 0.07), y + h, y + h + 0.05, tone(D), true), k.block('stone', sq(r + 0.14), y + h + 0.05, y + h + 0.1, tone(D), true);
    for (let s = 0; s < 4; s++) hip(s, r + 0.27, r + 0.27, y + h + 0.13, 0.2, 0.09, 0.05, 0);
    y += h + 0.1;
    k.block('stone', sq(r * 0.86), y, y + 0.22, tone(M)), y += 0.22;
  }
  k.block('stone', turned(cx, cz, 0.3, 0.3, yaw), y, y + 0.16, tone(M)), ball(k, 'conc', [cx, y + 0.3, cz], 0.17, L(M), 10), ball(k, 'conc', [cx, y + 0.52, cz], 0.09, L(M), 8);
  // (after dark the floodlights rake it)
  for (const f of k.faces(turned(cx, cz, 1.56, 1.56, yaw))) f.wash(0.3, f.len - 0.3, 1.76, 6, 0.36, rgb(112, 100, 66));

  // ---- before it: two old stone posts, the board that tells of it
  const f = k.faces(ring).find((q) => q.n[1] > 0.7)!, g = L(rgb(128, 116, 100)), p1 = f.xz(3.1, 1.5), p2 = f.xz(4.7, 1.5);
  k.detail(() => {
    k.box('stone', p1[0], 0, p1[1], 0.21, 0.12, 0.21, yaw, g), k.box('stone', p1[0], 0.12, p1[1], 0.17, 0.84, 0.17, yaw, g), k.box('stone', p1[0], 0.96, p1[1], 0.22, 0.07, 0.22, yaw, L(rgb(142, 134, 120)), true), k.box('stone', p1[0], 1.03, p1[1], 0.17, 0.16, 0.17, yaw, L(rgb(134, 126, 110))), k.box('stone', p1[0], 1.19, p1[1], 0.2, 0.06, 0.2, yaw, L(rgb(142, 134, 120)), true);
    k.box('stone', p2[0], 0, p2[1], 0.15, 0.72, 0.13, yaw, L(rgb(140, 136, 124))), k.box('stone', p2[0], 0.72, p2[1], 0.11, 0.06, 0.1, yaw, L(rgb(140, 136, 124)));
    const b = new Face(k, f.xz(6.95, 1.5), f.xz(7.75, 1.5));
    b.box('metal', -0.1, 0.9, 0.1, 0.14, -0.16, 0.16, L(rgb(70, 72, 74))), b.box('metal', 0, 0.8, 0.12, 2, -0.04, 0.04, L(rgb(44, 45, 47)), true);
    b.letters('jongno_pagoda', 0.07, 1.78, 0.075, { col: rgb(206, 204, 196), d: 0.045, t: 0.004, align: 'left', day: 0.1, night: 0.1 });
    for (let i = 0; i < 26; i++) { const yy = 1.66 - i * 0.046 - (i > 11 ? 0.1 : 0); b.rect('face', 0.07, 0.07 + (i % 12 === 11 ? 0.3 : 0.6 + R() * 0.06), yy, yy + 0.014, 0.046, G(rgb(150, 150, 146), 0.05, 0.05)); }
    b.rect('face', 0.64, 0.74, 1.82, 1.92, 0.046, G(rgb(196, 196, 192), 0.05, 0.05)), b.rect('face', 0.07, 0.73, 1.06, 1.09, 0.046, G(rgb(120, 104, 70), 0.05, 0.05));
  });
  // ---- behind: a knee-high wall of field stones round the bed, box and pines over it
  const bed: V2[] = [[5524.2, -1566.5], [5522.6, -1572], [5521.8, -1578.5], [5523.6, -1585.6], [5529.5, -1589], [5536.2, -1590.4], [5542.5, -1588.8], [5546.5, -1584.2]];
  for (let i = 0; i + 1 < bed.length; i++) {
    const a = bed[i], b = bed[i + 1], w = new Face(k, b, a), n = w.n[0] * (cx - a[0]) + w.n[1] * (cz - a[1]) > 0 ? w : new Face(k, a, b);
    n.rect('stone', 0, n.len, 0, 0.62, -0.1, L(rgb(98, 92, 82), 0.5, 0.3, 2)), k.quad('conc', n.at(0, 0.6, -0.1), n.at(n.len, 0.6, -0.1), n.at(n.len, 0.66, -2.4), n.at(0, 0.66, -2.4), L(rgb(84, 76, 58)));
    k.detail(() => {
      for (let u = 0; u < n.len; ) for (let r = 0, s = 0.34 + R() * 0.3; r < 2; r++, r === 2 && (u += s)) { // stones, each its own
        const y0 = r * 0.31, e = 0.04 + R() * 0.08, c = shade(rgb(142, 134, 118), 0.75 + R() * 0.4), a0 = u + (r ? 0.1 : 0), m: V2[] = [[a0 + 0.02, y0 + 0.05], [a0 + s * 0.3, y0], [a0 + s - 0.06, y0 + 0.02], [a0 + s, y0 + 0.16], [a0 + s - 0.07, y0 + 0.29], [a0 + s * 0.4, y0 + 0.33], [a0 + 0.03, y0 + 0.26]];
        n.plate('stone', m, -0.12, e - 0.03, L(c), L(shade(c, 0.8)), 'stone');
      }
      for (let u = 0.5; u < n.len; u += 0.85) { const p = n.xz(u, -0.75); k.shrub(p[0], 0.55, p[1], 0.52 + R() * 0.16, 900 + i * 40 + Math.floor(u * 3)); }
    });
  }
  for (const [x, z, h, s] of [[5520, -1570.5, 9.5, 1], [5519.2, -1576.4, 11, 2], [5520.6, -1583, 9, 3], [5526, -1590.6, 10.5, 4], [5533, -1592.4, 8.6, 5], [5544.4, -1590.6, 10, 6]]) k.pine(x, 0.55, z, h, 700 + s);
  k.detail(() => { for (const [x, z, h, s] of [[5513.5, -1568, 11, 7], [5514.5, -1579, 12, 8], [5515.5, -1589, 10, 9], [5522, -1598, 12, 10], [5531, -1600, 11.5, 11], [5540.5, -1598.5, 12, 12], [5549.5, -1593, 9, 13], [5508, -1574, 12, 14]]) k.pine(x, 0, z, h, 700 + s); });
}
