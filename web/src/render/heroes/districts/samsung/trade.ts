// 무역타워 (the trade tower of 삼성동, 228 m, 55 storeys; docs/districts/samsung.md 1): a slab of blue-green glass whose east end, towards
// 영동대로, is two piers of cream tile that step out four times on the way down, each step under a sloped shoulder, with a gorge of
// dark glass between them; at the foot of the gorge a long slope of glass comes down over the doors.
import { sheet } from '../gongdeok/parts';
import { bollards, box4, camera, CREAM, downlights, frame, hall, L, lattice4, pad, paving, rgb, roofRow, roundBed, shade, slab, storeys, topGear, wall, type Kit, type V2, type V3 } from './parts';

const FL = 228 / 55, GLASS = rgb(56, 76, 86), GORGE = rgb(30, 44, 52);
export function tradeTower(k: Kit) {
  const q = frame([11923.9, 5185.85], [0.9217, -0.3879]), W = 41.9, Y = [0, 12, 25, 38, 51, 55].map((n) => n * FL), E = [50, 45, 40, 35, 29], H = Y[5], V0 = 14.3, V1 = 27.8, G = 26;
  const tile = L(CREAM, 1.2, 0.6), east = q(200, W / 2), y3 = (p: V2, y: number): V3 => [p[0], y, p[1]];
  // the two long faces: glass to a cream edge, stepping with the piers
  for (const v of [0, W]) {
    const n = v === 0, f = wall(k, q(0, v), q(50, v), q(25, n ? -50 : W + 50)), U = (a: number, b: number): [number, number] => (n ? [50 - b, 50 - a] : [a, b]);
    f.rect('stone', ...U(0, 1.6), 0, H, 0, tile);
    for (let i = 0; i < 5; i++) {
      const e = E[i], e1 = E[i + 1] ?? e, s = i < 4 ? FL : 0, y0 = Math.max(Y[i], 2 * FL), y1 = Y[i + 1];
      storeys(f, ...U(1.6, e - 1.2), y0, y1 - s, FL, 1.5, GLASS), f.rect('stone', ...U(e - 1.2, e), Y[i], y1 - s, 0, tile);
      if (s) storeys(f, ...U(1.6, e1 - 1.2), y1 - s, y1, FL, 1.5, GLASS), f.rect('stone', ...U(e1 - 1.2, e1), y1 - s, y1, 0, tile), f.plate('stone', [[U(e1, e1)[0], y1 - s], [U(e, e)[0], y1 - s], [U(e1, e1)[0], y1]], 0, 0, tile);
    }
    // the foot: two storeys of clear glass between stone piers
    for (let u = 1.6; u < 48; u += 7.8) { const [a, b] = U(u, Math.min(u + 7.8, 48.8)); f.rect('stone', a, a + 0.9, 0, 2 * FL, 0.12, L(shade(CREAM, 0.86), 0.9, 0.6)), f.glass(a + 0.9, b, 0.5, 2 * FL - 0.8, -0.25, { nu: 4, nv: 2, col: rgb(40, 56, 62), use: 2 }); }
    f.rect('stone', ...U(1.6, 48.8), 2 * FL - 0.8, 2 * FL, 0.1, tile), f.rect('stone', ...U(1.6, 48.8), 0, 0.5, 0.1, L(rgb(96, 92, 88), 1.2, 0));
    k.detail(() => { for (const u of [6, 44]) camera(f, U(u, u)[0], 2 * FL - 1.2, 0.14); f.wash(...U(2, 48), 2 * FL, 2 * FL + 9, 0.03, rgb(40, 44, 40)); });
  }
  // the piers of the east end, band by band: their fronts, the shoulders, their sides into the gorge
  for (let i = 0; i < 5; i++) {
    const e = E[i], e1 = E[i + 1] ?? e, s = i < 4 ? FL : 0, y0 = Y[i], y1 = Y[i + 1];
    for (const [a, b] of i === 4 ? [[0, W]] : [[0, V0], [V1, W]]) {
      const f = wall(k, q(e, a), q(e, b), east); f.rect('stone', 0, f.len, y0, y1 - s, 0, tile);
      if (!s) continue;
      const A = q(e, a), B = q(e, b), C = q(e1, b), D = q(e1, a); slab(k, 'stone', [y3(A, y1 - s), y3(B, y1 - s), y3(C, y1), y3(D, y1)], tile, [east[0], 900, east[1]]);
      // the grey field set in every shoulder, with three hoods
      k.detail(() => { const P = (t: number, r: number, up = 0.06): V3 => { const m = q(e + (e1 - e) * r, a + (b - a) * t); return [m[0], y1 - s + s * r + up, m[1]]; }; slab(k, 'metal', [P(0.12, 0.14), P(0.88, 0.14), P(0.88, 0.86), P(0.12, 0.86)], L(rgb(118, 122, 124), 1.1, 0), [east[0], 900, east[1]]); for (const t of [0.3, 0.5, 0.7]) { const c = P(t, 0.55, 0.3); k.box('metal', c[0], c[1], c[2], 0.5, 0.45, 0.35, 0.4, L(rgb(150, 152, 150))); } });
      if (i < 4) k.detail(() => f.wash(1, f.len - 1, y1 - s - 0.3, y1 - s - 16, 0.04, rgb(70, 62, 46)));
    }
    if (i < 4) for (const [v, to] of [[V0, W], [V1, 0]]) {
      const f = wall(k, q(G, v), q(e, v), q(G, to)), r = f.a[0] === q(G, v)[0] && f.a[1] === q(G, v)[1], U = (u: number) => (r ? u - G : e - u);
      f.rect('stone', Math.min(U(G), U(e)), Math.max(U(G), U(e)), y0, y1 - s, 0, tile); f.rect('stone', Math.min(U(G), U(e1)), Math.max(U(G), U(e1)), y1 - s, y1, 0, tile); f.plate('stone', [[U(e1), y1 - s], [U(e), y1 - s], [U(e1), y1]], 0, 0, tile);
    }
  }
  // the gorge: dark glass, two bands of louvres, its lintel with the name
  const g = wall(k, q(G, V0), q(G, V1), east); storeys(g, 0, g.len, 44, Y[4], FL, 1.5, GORGE, { rows: 3 });
  for (const [a, b] of [[22, 24], [44, 46.4]]) g.rect('metal', 0, g.len, a * FL, b * FL, 0.08, L(rgb(44, 48, 50), 0, 0.22));
  k.cap('stone', box4(q, G, E[4], V0, V1), Y[4], tile, true);
  const top = wall(k, q(E[4], 0), q(E[4], W), east); top.letters('ss_trade', top.len / 2, H - 9, 3.4, { col: rgb(46, 48, 52), d: 0.05, t: 0.3, day: 0.02, night: 0.5, fit: 26 });
  k.detail(() => { for (const a of [22, 44]) g.wash(0.5, g.len - 0.5, a * FL - 0.2, a * FL - 14, 0.05, rgb(44, 50, 52)); });
  // the west end (어림: no photograph of it): the piers without steps, glass between them
  const w = wall(k, q(0, 0), q(0, W), q(-200, W / 2)); for (const [a, b] of [[0, V0], [V1, W]]) w.rect('stone', a, b, 0, H, 0, tile); storeys(w, V0, V1, 2 * FL, H - 2 * FL, FL, 1.5, GORGE, { d: -0.6 }); w.rect('stone', V0, V1, H - 2 * FL, H, 0, tile), w.rect('stone', V0, V1, 0, 2 * FL, 0, tile);
  k.detail(() => { w.glass(V0 + 2, V1 - 2, 0.1, 5.4, 0.02, { nu: 4, nv: 2, col: rgb(40, 52, 58), use: 2 }); for (const a of [22, 44]) w.rect('metal', V0, V1, a * FL, (a + 2) * FL, -0.5, L(rgb(44, 48, 50), 0, 0.22)); });
  // the roof: a parapet, the coolers behind screens, a landing ring, the mast of red and white
  k.roof('stone', box4(q, 0, E[4], 0, W), H, 1.4, 0.5, tile); const rf = wall(k, q(0, W), q(E[4], W), q(10, 200));
  k.detail(() => topGear(k, box4(q, 3, 12, 4, W - 4), H - 1.4, 11, { h: 4.2, screen: rgb(150, 150, 144) })), k.detail(() => roofRow(k, rf, 14, 26, H - 1.4, -4, 12, { units: 6 })); pad(k, q(20, 12), 5, H + 1.2, 0.4);
  const m = q(9, W / 2); lattice4(k, m[0], m[1], H + 2.8, H + 31, 1.9, 0.5, 10);
  // the slope of glass at the foot of the gorge: out over the doors, a stone fascia with the name, cream cheeks
  const f = wall(k, q(50, V0), q(50, V1), east), n = f.len, X = 11.4, Y0 = 8, Y1 = 46;
  sheet(k, f, [[0.5, Y0, X], [n - 0.5, Y0, X], [n - 0.5, Y1, G - 50 + 0.4], [0.5, Y1, G - 50 + 0.4]], 1.5, 2.2, rgb(44, 70, 82));
  for (const [v, to] of [[V0, 0], [V1, W], [V0, W], [V1, 0]]) {
    const c = wall(k, q(50, v), q(50 + X, v), q(50, to)), r = Math.hypot(c.a[0] - q(50, v)[0], c.a[1] - q(50, v)[1]) < 0.01, U = (u: number) => (r ? u - 50 : 50 + X - u), sl = (u: number) => Y0 + ((50 + X - u) / (50 + X - G)) * (Y1 - Y0), inner = (to === W) === (v === V0);
    c.plate('stone', [[U(50), 0], [U(56), 0], [U(56), 5], [U(50 + X), 5], [U(50 + X), Y0 + 0.6], [U(50), sl(50) + 0.6]], inner ? 0 : -0.5, inner ? 0.5 : 0, tile, tile, 'stone');
  }
  f.box('stone', 0, n, 5, Y0, X - 1, X + 0.1, tile); k.cap('metal', box4(q, 50, 50 + X, V0, V1), 5, L(rgb(168, 160, 144), 1.2, 1.2), true); downlights(f, 1, n - 1, 4.98, 1, X - 1, 2.2);
  k.detail(() => f.letters('ss_trade', n / 2, 5.9, 1.1, { col: rgb(214, 208, 192), d: X + 0.12, t: 0.12, day: 0.1, night: 1.5, fit: 10 }));
  hall(f, 0.4, n - 0.4, 0.05, 4.8, { deep: 12, doors: [n / 2 - 2.4, n / 2, n / 2 + 2.4], lifts: 6, gates: 4, desk: n - 3, lights: 'lines', floor: rgb(168, 160, 146), wall: rgb(176, 162, 138), ceil: rgb(190, 186, 176), col: rgb(84, 80, 72), seed: 31, people: 0 });
  // the piers' feet on the road side: dark stone to a man's height, then the tile
  for (const [a, b] of [[0, V0], [V1, W]]) { const p = wall(k, q(50, a), q(50, b), east); p.rect('stone', 0, p.len, 0, 1.4, 0.06, L(rgb(92, 88, 84), 1.2, 0.7)); k.detail(() => { p.wash(0.6, p.len - 0.6, 1.5, 12, 0.03, rgb(60, 54, 42)); camera(p, 1, 4.2, 0.02); }); }
  // before the doors: granite slabs, round beds of clipped green with pines, posts against cars
  paving(k, box4(q, 50.2, 50 + X + 5, 2, W - 2), rgb(146, 140, 130), 0.9);
  roundBed(k, q(57, 7), 3.6, 41, { pine: 6.4 }), roundBed(k, q(57, W - 7), 3.6, 42, { pine: 7 }), k.detail(() => { roundBed(k, q(63.5, 9.5), 2.2, 43), roundBed(k, q(63.5, W - 9.5), 2.2, 44); });
  bollards(k, q(50 + X + 4, V0), q(50 + X + 4, V1), 7);
}
