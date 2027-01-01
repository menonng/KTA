// The shopping blocks on both sides of 용산역's steps (한강대로23길 55), measured in an aerial of 2026-05-27 tied to
// the map and to the drum (docs/districts/yongsan.md): the tall block left of the steps, the lower one right of them with
// the round corner. Between them: drum.ts, steps.ts; behind them: roofs.ts; before them: square.ts.
import { Face, type Kit, type V2 } from '../../kit';
import { P } from './land';
import { F1, F2, F3, F4, F5, F6 } from './mallplan';
import { dir, hedge, L, louvres, off, plant, poster, rgb, shops, SOOT, STEEL } from './parts';

const A: V2 = [3441.6, 3179.05], B: V2 = [3481.1, 3132.15], C: V2 = [3545.4, 3098.75], E: V2 = [3593.75, 3056.75];
export const uL = dir(A, B), uR = dir(C, E);
/** The fronts' own lines, left end and right end. */
export const LEFT: [V2, V2] = [off(A, uL, -4), off(A, uL, 63.2)], RIGHT: [V2, V2] = [off(C, uR, -2), off(C, uR, 54.5)];
export const CORNER: [number, number, number] = [3588.8, 3048.4, 10];
const PANEL = L(182, 184, 182, 1.5, 1), WARM = L(181, 178, 169, 1.5, 1), PIER = L(176, 170, 158, 1.4, 0.9), COPE = L(158, 160, 160), BROWN = L(52, 46, 42), BLUE = rgb(44, 78, 106), NAVY = L(58, 76, 98, 2, 1.2), CONC = L(186, 183, 173, 3, 2.6);

/** The pillared front at a block's foot: `n` bays, dark fins over the shops, a thick head. */
function arcade(k: Kit, f: Face, u0: number, u1: number, out: number, top: number, n: number, seed: number) {
  const w = (u1 - u0) / n, g = f.part(u0, u1, out), W = u1 - u0, y1 = 5.4;
  f.box('stone', u0, u1, top - 2.1, top, 0, out + 0.25, PIER);
  k.quad('stone', f.at(u0, 0, 0), f.at(u0, 0, out), f.at(u0, top, out), f.at(u0, top, 0), PIER);
  k.quad('stone', f.at(u1, 0, out), f.at(u1, 0, 0), f.at(u1, top, 0), f.at(u1, top, out), PIER);
  for (let i = 0; i <= n; i++) {
    const a = Math.max(0, w * i - 0.55), b = Math.min(W, w * i + 0.55);
    g.box('stone', a, b, 0, top - 2.1, -1.1, 0.2, PIER);
  }
  g.box('metal', 0, W, y1, y1 + 0.9, -1, -0.25, L(66, 62, 58));
  for (let i = 0; i < n; i++) {
    const a = w * i + 0.55, b = w * (i + 1) - 0.55;
    // hanging fins of bronzed metal before the wall
    g.rect('metal', a, b, y1 + 0.9, top - 2.1, -0.85, SOOT);
    for (let j = 0, m = 11; j < m; j++) {
      const u = a + ((b - a) * (j + 0.5)) / m;
      g.box('metal', u - 0.07, u + 0.07, y1 + 0.9, top - 2.1, -0.85, -0.35, BROWN);
    }
    if (i === Math.floor(n / 2) - 1 && seed === 350) {
      // (walked through: mallin.ts) the leaves stand open to both sides, a lit head
      k.detail(() => { for (const [p, q] of [[a, a + 0.9], [b - 0.9, b]]) g.pane(p, q, 0.15, 3, -0.8, 0.1), g.box('metal', p, q, 0.12, 0.24, -0.86, -0.74, STEEL), g.box('metal', p, q, 2.9, 3, -0.86, -0.74, STEEL); });
      g.box('metal', a, b, 3, 3.5, -0.9, -0.6, STEEL), g.pane(a, b, 3.5, y1, -0.8, 0.2), g.rect('room', a, b, 3.5, y1, -0.95, { col: rgb(236, 226, 206), aux: [5, 1.9, 1] });
    } else if (i === Math.floor(n / 2) - 1) {
      // the way in: glass doors under a lit head
      g.pane(a, b, 0, y1, -0.8, 0.25);
      g.rect('room', a, b, 0, y1, -0.9, { col: rgb(236, 226, 206), aux: [9, y1, 1] });
      k.detail(() => {
        for (let q = 0; q <= 4; q++) g.box('metal', a + ((b - a) * q) / 4 - 0.05, a + ((b - a) * q) / 4 + 0.05, 0, 3, -0.8, -0.68, STEEL);
        g.box('metal', a, b, 3, 3.5, -0.8, -0.6, STEEL);
      });
    } else shops(k, g, a, b, 0.05, y1, -0.8, ['clothes', 'beauty', 'shoes', 'cafe'], seed + i);
  }
  f.k.cap('conc', [f.xz(u0, 0), f.xz(u1, 0), f.xz(u1, out + 0.2), f.xz(u0, out + 0.2)], top + 0.01, L(140, 138, 130));
}

function left(k: Kit) {
  const f = new Face(k, ...LEFT), W = f.len, D = 22.5, top = 55.7, band = 47.6, r: V2[] = [f.xz(0), f.xz(W), f.xz(W, -D), f.xz(0, -D)];
  // --- the front: large pale panels, hanging clear of the ground at both ends
  const poster0 = [1.6, 10.6, 16.6, 35.4];
  f.wall('metal', 0, W, 14, band, [], PANEL);
  f.wall('metal', 13, W, 7, 14, [], PANEL);
  k.quad('metal', f.at(13, 7, -5), f.at(13, 7, 0), f.at(13, 14, 0), f.at(13, 14, -5), PANEL);
  k.cap('metal', [f.xz(0), f.xz(13), f.xz(13, -6), f.xz(0, -6)], 14, L(70, 72, 74), true);
  k.cap('metal', [f.xz(13), f.xz(W), f.xz(W, -6), f.xz(13, -6)], 7, L(70, 72, 74), true);
  // the dark storeys under it: bands of black louvres and glass
  f.rect('metal', 5, W, 0, 14, -4, L(38, 40, 43, 0, 0));
  new Face(k, f.xz(5, -D), f.xz(5, -4)).rect('conc', 0, D - 4, 0, 14, 0, L(120, 120, 116, 3, 2.4));
  k.cap('conc', [f.xz(0), f.xz(5.2), f.xz(5.2, -D), f.xz(0, -D)], 13.99, L(70, 72, 74), true);
  for (let y = 1.2; y < 13.8; y += 2.1) f.box('metal', 5, y < 6.5 ? W : 13, y, y + 0.5, -4, -3.2, L(58, 60, 62));
  // a projecting lip, then the upper screen a little behind it with its long slot
  f.box('metal', 0, W, band - 0.35, band, 0, 0.7, COPE);
  const s = { u0: 20.3, u1: 56.4, y0: 48.9, y1: 53.1 };
  f.wall('metal', 0, W, band, top, [s], PANEL, -0.5);
  f.reveal('metal', s, 0.5, COPE, -0.5);
  for (let i = 1; i < 7; i++) f.box('metal', s.u0 + ((s.u1 - s.u0) * i) / 7 - 0.2, s.u0 + ((s.u1 - s.u0) * i) / 7 + 0.2, s.y0, s.y1, -1.1, -0.7, PANEL, true);
  for (const y of [49.9, 50.9, 51.9]) f.box('metal', s.u0, s.u1, y, y + 0.28, -1, -0.75, L(196, 198, 197), true);
  // the roof yard behind it, blue walls, the cooling towers in two rows
  k.roof('metal', r, top, 7.9, 1, COPE, L(132, 134, 130));
  const inn = [f.xz(1.2, -1.2), f.xz(W - 1.2, -1.2), f.xz(W - 1.2, -D + 1.2), f.xz(1.2, -D + 1.2)];
  for (let i = 0; i < 4; i++) new Face(k, inn[(i + 1) % 4], inn[i]).rect('metal', 0, Math.hypot(inn[(i + 1) % 4][0] - inn[i][0], inn[(i + 1) % 4][1] - inn[i][1]), 47.8, 55, 0.05, NAVY);
  for (let i = 0; i < 11; i++) for (const d of [8, 13]) {
    const [x, z] = f.xz(23 + i * 3.3, -d);
    k.tube('metal', x, z, 1.35, 48, 52.2, L(200, 201, 198), 14);
    k.detail(() => k.tube('metal', x, z, 1.05, 52.2, 52.9, L(120, 122, 122), 14));
  }
  plant(k, [f.xz(3, -9), f.xz(19, -9), f.xz(19, -20), f.xz(3, -20)], 47.9, 41, 7);
  plant(k, [f.xz(23, -15.4), f.xz(62, -15.4), f.xz(62, -21), f.xz(23, -21)], 47.9, 42, 10);
  // the name box on the corner
  const b = f.part(1.3, 19.3, -0.4), bw = b.len, slate = L(58, 64, 70, 3, 1.6);
  b.box('metal', 0, bw, top, 67.2, -6.2, 0, slate, true);
  k.detail(() => {
    for (let i = 0; i < 14; i++) b.box('metal', 0.4 + (i * (bw - 0.8)) / 14, 0.4 + ((i + 0.55) * (bw - 0.8)) / 14, 67.2, 67.9, -5.8, -0.4, L(150, 152, 152));
  });
  b.letters('yongsan_rail', bw / 2, 61.9, 2.3, { col: rgb(226, 228, 228), d: 0.06, t: 0.35, day: 0.14, night: 1.1 });
  b.letters('yongsan_mall', bw / 2, 58, 2.2, { col: rgb(226, 228, 228), d: 0.06, t: 0.35, day: 0.14, night: 1.1 });
  const side = new Face(k, b.xz(bw, 0), b.xz(bw, -6.2));
  side.letters('yongsan_rp', 3.1, 60, 3, { col: rgb(196, 62, 52), t: 0.2, day: 0.12 });
  // letters, bars, the poster
  f.letters('yongsan_rpdc', 9, 44.4, 2.6, { col: rgb(222, 224, 224), side: rgb(120, 122, 122), d: 0.08, t: 0.3, day: 0.1, night: 0.9 });
  f.box('metal', 51.5, 58.2, 41.9, 44.9, 0, 0.45, L(36, 37, 40));
  f.box('metal', 58.2, 64.6, 41.9, 44.9, 0, 0.45, L(170, 44, 42));
  f.letters('yongsan_duty1', 50.7, 42.5, 1.6, { col: rgb(44, 46, 50), align: 'right', t: 0.25, day: 0, night: 0.9 });
  f.letters('yongsan_duty2', 54.85, 42.6, 1.6, { col: rgb(226, 226, 224), d: 0.46, t: 0.12, day: 0.12 });
  f.letters('yongsan_duty3', 61.4, 42.6, 1.6, { col: rgb(226, 226, 224), d: 0.46, t: 0.12, day: 0.12 });
  for (const y of [36.4, 30.3, 24.6]) f.box('metal', 33, 56.6, y - 0.22, y + 0.22, 0, 0.55, L(150, 150, 146));
  f.wire('metal', [[14.5, 21, 0.06], [14.5, 37, 0.06], [30, 37, 0.06]], 0.12, L(140, 142, 142));
  poster(f, 'yongsan_fair', poster0[0], poster0[1], poster0[2], poster0[3], 0.35);
  arcade(k, f, 13.2, 57.2, 5.2, 18.2, 8, 310);
  // --- its other sides
  for (const [i, y0] of [[0, 14], [2, 0]] as const) {
    const g = i === 0 ? new Face(k, r[3], r[0]) : new Face(k, r[1], r[2]);
    // (beside the steps: open where the long hall of the upper floors comes in, mallplan.ts)
    g.wall('metal', 0, g.len, i ? 7 : y0, top, i ? [F4, F5, F6].map((y) => ({ u0: 14.8, u1: 18.3, y0: y, y1: y + 2.85 })).concat({ u0: 19.9, u1: g.len, y0: F3, y1: F3 + 6.2 }) : [], PANEL);
    g.box('metal', 0, g.len, band - 0.35, band, 0, 0.5, COPE);
    if (i) {
      // beside the steps: glass at street level, the slats of the escalator hall over it
      g.rect('metal', 0, g.len, 0, 7, -1, L(38, 40, 43));
      louvres(g, 3, 19, 20, 23, 0.02, 0.6, L(168, 170, 168), 4);
      louvres(g, 3, 19, 30, 33, 0.02, 0.6, L(168, 170, 168), 4);
    } else for (const y of [16, 20.5, 25, 29.5, 34]) louvres(g, 9, g.len - 1.5, y, y + 1.9, 0.02, 0.5, L(150, 152, 150), 3);
  }
  // (its back: over what stands behind it, which is one with it inside)
  const bk = new Face(k, r[2], r[3]); bk.rect('metal', 0, W - 46.4, 23.5, top, 0, PANEL), bk.rect('metal', W - 46.4, W, 40, top, 0, PANEL);
  // the lower part behind, up to the blocks over the tracks; beside the garden only as high as its court
  const back: V2[] = [r[3], f.xz(46.4, -D), P(-69.3, 41), P(-69.3, 30), P(-118, 30)], low: V2[] = [f.xz(46.4, -D), r[2], P(-54.2, 38.4), P(-54.2, 41), P(-69.3, 41)];
  const roof = L(126, 128, 122), door = { u0: 5.4, u1: 8.6, y0: 23.5, y1: 26.35 };
  for (const g of k.faces(back)) { if (Math.abs(g.len - 11) > 0.05) { if ([g.a, g.b].some((p) => Math.hypot(p[0] - back[1][0], p[1] - back[1][1]) < 0.1)) continue; g.rect('metal', 0, g.len, 0, 40, 0, WARM); continue; } const u = Math.hypot(g.a[0] - P(-69.3, 30)[0], g.a[1] - P(-69.3, 30)[1]) < 1, h = u ? door : { ...door, u0: g.len - door.u1, u1: g.len - door.u0 }; g.wall('metal', 0, g.len, 22.6, 40, [h], WARM), k.detail(() => g.frame(h, 0, 0.14, 0.14, SOOT)); }
  k.cap('metal', back, 40, roof), k.cap('stone', low, 23.49, L(150, 146, 136, 1.8, 0.45));
}

function right(k: Kit) {
  const f = new Face(k, ...RIGHT), W = f.len, D = 20, top = 41.5, band = 37.3;
  const r: V2[] = [f.xz(0), f.xz(W), f.xz(W, -D), f.xz(0, -D)];
  f.wall('metal', 0, W, 8.6, band, [], WARM);
  k.cap('metal', [f.xz(0), f.xz(W), f.xz(W, -5), f.xz(0, -5)], 8.6, L(70, 72, 74), true);
  for (const [a, b] of [[0, 29], [34, W]]) f.rect('metal', a, b, 0, 8.6, -3, L(38, 40, 43));
  f.rect('metal', 29, 34, 4.1, 8.6, -3, L(38, 40, 43));
  for (const y of [2, 4.2, 6.4]) f.box('metal', 0, 12, y, y + 0.45, -3, -2.4, L(60, 62, 64));
  f.box('metal', 0, W, band - 0.3, band, 0, 0.6, COPE);
  f.rect('metal', 0, W, band, top, -0.4, WARM);
  f.box('metal', 0, W, top - 0.5, top, -0.4, 0.1, L(214, 213, 208));
  k.roof('metal', r, top, 1.2, 0.8, COPE, L(168, 166, 158));
  // the raised frame on the wall, the screen, the names
  for (const [a, b] of [[[27, 29.6], [51, 29.6]], [[51, 29.6], [51, 16.4]]] as const) f.wire('metal', [[a[0], a[1], 0.05], [b[0], b[1], 0.05]], 0.14, L(150, 148, 142));
  f.wire('metal', [[2, 9.5, 0.05], [2, band - 0.5, 0.05]], 0.14, L(150, 148, 142));
  poster(f, 'yongsan_screen', 9.6, 26.4, 19.8, 31, 0.5, { night: 0.5 });
  f.letters('yongsan_stn', 44.6, 38, 2.5, { col: rgb(38, 84, 146), d: -0.3, t: 0.3, day: 0.08, night: 1 });
  f.letters('yongsan_stn_en', 44.6, 36.2, 0.8, { col: rgb(38, 84, 146), d: 0.05, t: 0.12, day: 0.08, night: 1 });
  f.letters('yongsan_czv', 40, 31.4, 2, { col: rgb(188, 42, 40), align: 'left', t: 0.3, day: 0.1 });
  f.letters('yongsan_max', 46.6, 31.4, 1.9, { col: rgb(36, 74, 128), align: 'left', t: 0.3, day: 0.08 });
  arcade(k, f, 12.2, 56.4, 3.9, 15.1, 8, 350);
  // --- between it and the drum: three storeys of louvres, decks standing out under each
  const g = f.part(-11, 0, -2.4), white = L(206, 207, 203, 1.4, 1.2);
  g.rect('metal', 0, 11, 13.6, 38.4, -0.5, white);
  for (let i = 0; i < 3; i++) {
    const y = 15.4 + i * 7.6;
    g.box('metal', -1, 11, y - 1.5, y - 0.5, -0.5, 2.2, white);
    louvres(g, 1.6, 10.2, y + 0.5, y + 5, 0.05, 0.62, L(126, 126, 120), 2);
  }
  g.box('metal', -1, 11, 37.4, 38.5, -0.5, 1.2, white);
  k.block('metal', [g.xz(0, -0.55), g.xz(11, -0.55), g.xz(11, -14), g.xz(0, -14)], 13.6, 38.2, white, true, L(126, 128, 122));
  hedge(k, g.xz(1, -3), g.xz(10, -3), 38.2, 1.5, 88);
  // --- its left side, and what stands behind it: a terrace with trees, then the cinemas over the tracks
  new Face(k, r[3], r[0]).rect('metal', 0, D, 0, top, 0, WARM);
  // (towards the terrace on the low roof: glass doors and windows of its upper shops)
  const tb = new Face(k, r[2], r[3]), du = W - 38.6, h6 = { u0: du - 2.4, u1: du + 2.4, y0: 33.4, y1: 36.3 }; tb.wall('metal', 0, W, 33, top, [h6, { u0: 4, u1: du - 4, y0: 34, y1: 36.6 }, { u0: du + 4, u1: W - 4, y0: 34, y1: 36.6 }], WARM);
  for (const [a, b] of [[4, du - 4], [du + 4, W - 4]]) tb.glass(a, b, 34, 36.6, -0.1, { nu: Math.round((b - a) / 2), nv: 1, col: rgb(60, 84, 100), line: 0.04, use: 2 }); k.detail(() => tb.frame(h6, 0, 0.14, 0.16, SOOT));
  const low: V2[] = [r[3], r[2], [3581.5, 3041], [3580.8, 3029.6], [3595, 3015.4], [3585.2, 3005.6], [3519.3, 3066.9]];
  // (its walls but the one it shares with the front; towards the drum open at each storey)
  for (const g of k.faces(low)) {
    const near = (p: V2, q: V2) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.1, is = (p: V2, q: V2) => (near(g.a, p) && near(g.b, q)) || (near(g.a, q) && near(g.b, p));
    if (is(r[3], r[2])) continue;
    const side = is(low[6], r[3]), flip = near(g.a, r[3]), U = (t: number) => (flip ? g.len - (t - 39) : t - 39), hole = (t0: number, t1: number, y: number, h = y === F3 ? 5.4 : 3.6) => ({ u0: Math.min(U(t0), U(t1)), u1: Math.max(U(t0), U(t1)), y0: y, y1: y + h });
    g.wall('metal', 0, g.len, 0, 33.38, side ? [...[F1, F2, F3].map((y) => hole(44.4, 50.7, y)), ...[F4, F5].map((y) => hole(40.2, 46.1, y))] : [], WARM);
  }
  k.cap('metal', low, 33.38, L(150, 148, 140, 1.2, 1.2));
  for (const [a, b, sd] of [[P(21.4, 58.2), P(47, 58.2), 91], [P(33.4, 47.8), P(46.6, 47.8), 92]] as [V2, V2, number][]) { const q = new Face(k, a, b); q.box('stone', 0, q.len, 33.38, 33.95, -0.6, 0.6, L(150, 146, 136, 1.2, 0), true); hedge(k, a, b, 33.9, 1.1, sd); }
  // --- the round corner: blue glass, the painted drum of the big shop below on top
  const [x, z, R] = CORNER, n = 28, ang = (i: number) => (i / n) * Math.PI * 2;
  for (let i = 0; i < n; i++) {
    const q = new Face(k, [x + Math.cos(ang(i + 1)) * R, z + Math.sin(ang(i + 1)) * R], [x + Math.cos(ang(i)) * R, z + Math.sin(ang(i)) * R]);
    if (q.n[0] * -uR[1] + q.n[1] * uR[0] < -0.75) continue;
    q.rect('stone', 0, q.len, 0, 0.6, 0, PIER);
    q.glass(0, q.len, 0.6, 5.2, 0, { nu: 1, nv: 2, col: rgb(60, 92, 116), use: 2 });
    for (let s = 0; s < 8; s++) {
      q.rect('metal', 0, q.len, 5.2 + s * 4.5, 5.9 + s * 4.5, 0.12, STEEL);
      q.glass(0, q.len, 5.9 + s * 4.5, 9.7 + s * 4.5, 0, { nu: 2, nv: 2, col: BLUE, use: 0, dark: false });
    }
    q.rect('metal', 0, q.len, 41.2, 43, 0.12, STEEL);
  }
  const Y = L(226, 184, 52, 2.4, 2.4);
  k.tube('metal', x, z, R + 0.7, 43, 53.6, Y, 36);
  k.cap('metal', Array.from({ length: 36 }, (_, i) => [x + Math.cos((i / 36) * Math.PI * 2) * (R + 0.7), z + Math.sin((i / 36) * Math.PI * 2) * (R + 0.7)] as V2), 43, STEEL, true);
  // its name, letter by letter round the drum, to the square and to the avenue
  for (const mid of [1.95, 0.35]) ['yongsan_m1', 'yongsan_m2', 'yongsan_m3'].forEach((id, i) => {
    const a = mid + (1 - i) * 0.5, p: V2 = [x + Math.cos(a) * (R + 0.72), z + Math.sin(a) * (R + 0.72)], t: V2 = [Math.sin(a), -Math.cos(a)];
    new Face(k, off(p, t, -2.4), off(p, t, 2.4)).letters(id, 2.4, 46.2, 4.3, { col: rgb(44, 42, 40), d: 0.1, t: 0.25, day: 0, night: 0.7 });
  });
}

export function mall(k: Kit) {
  left(k);
  right(k);
}
