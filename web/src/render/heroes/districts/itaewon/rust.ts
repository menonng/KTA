// The museum on the hill, its second wing: boxes of blackened, rusting steel hung under a wide flat roof, a glazed ground floor behind
// birches and a low rail (docs/districts/itaewon.md 1-8). Plan from the map's outline, heights and the front off two photographs.
import { Face, rgb, type Kit, type V2, type V3 } from '../../kit';
import { bench, bollard, camera, door, grille, pipe, roofKit, tree, unit } from './extras';
import { DARK, foot, L, slab } from './parts';
import { inside, jars } from './rooms';

const IRON = L(rgb(40, 35, 33)), EDGE = L(rgb(30, 27, 26)), SEAM = L(rgb(26, 22, 21)), WARM = rgb(92, 50, 21);
const BOX = [rgb(61, 48, 42), rgb(56, 46, 42), rgb(68, 51, 43), rgb(52, 43, 40), rgb(63, 52, 47)];

export function rust(k: Kit) {
  const f = new Face(k, [6495.6, 2094.5], [6524.7, 2107.8]);
  const body: V2[] = [[0, -0.6], [31.2, -0.6], [30, -45], [5.5, -43], [7, -24.5], [-9.8, -19.6]], roof: V2[] = [[-1, 1.5], [35, 1.5], [33.6, -46.4], [3.2, -44.4], [5.2, -26], [-11.6, -21]];
  foot(k, body.map((p) => f.xz(...p)), 3.5, L(rgb(108, 104, 98), 0.9, 0.9));
  slab(k, f, 'metal', roof, 10.25, 1.5, L(rgb(44, 39, 37), 2, 3, 0), L(rgb(112, 110, 104), 1, 1));
  k.cap('metal', roof.map((p) => f.xz(...p)), 8.745, L(rgb(34, 31, 30), 1.2, 1.2), true);
  // each side: glass below, a steel band, boxes above with glass between them
  const sides: { b: [number, number][]; g: [number, number][] }[] = [
    { b: [[1, 8.4], [10.8, 21.4]], g: [[0.9, 8.3], [12.9, 21.9], [22.5, 30.4]] },
    { b: [[3, 11], [13.4, 25], [28, 40]], g: [[2, 9], [12, 24], [30, 40]] },
    { b: [[2, 10], [13, 22]], g: [[3, 20]] },
    { b: [[2, 8], [10, 17]], g: [] },
    { b: [[2, 13]], g: [] },
    { b: [[1.5, 9], [11.5, 19.5]], g: [[4, 16]] },
  ];
  const W = body.map((p) => f.xz(...p));
  W.forEach((p, i) => {
    const s = new Face(k, p, W[(i + 1) % W.length]), w = s.len, { b, g } = sides[i], real = i < 2 || i === 5;
    const P = i ? L(rgb(46, 40, 38), 1.5, 3.4) : IRON;
    s.wall('metal', 0, w, 0, 3.4, g.map(([u0, u1]) => ({ u0, u1, y0: 0.15, y1: 3.1 })), { col: P.col, aux: [1.5, 3.4, 0] });
    for (const [n, [a, c]] of g.entries()) {
      const h = { u0: a, u1: c, y0: 0.15, y1: 3.1 }, m = Math.round((c - a) / 1.5);
      s.reveal('metal', h, 0.25, EDGE);
      if (real && !(i === 0 && n === 1)) jars(k, s, [a, c, 0.15, 3.1], -0.25, 61 + i * 7 + n, { deep: 5.5, people: i ? 1 : 2, wall: rgb(150, 142, 130), ceil: rgb(128, 122, 114), floor: rgb(122, 92, 68), lit: 1.7 });
      if (real) s.pane(a, c, 0.15, 3.1, -0.22, 0.2, 1.3);
      else s.glass(a, c, 0.15, 3.1, -0.22, { nu: m, nv: 1, col: rgb(88, 98, 102), line: 0.05, use: 0 });
      k.detail(() => {
        s.frame(h, -0.2, 0.07, 0.12, L(DARK), { u: Array.from({ length: m - 1 }, (_, j) => a + ((c - a) * (j + 1)) / m), y: [2.45] });
        if (real) for (let j = 0; j < m; j++) if ((j * 7 + i * 3 + n) % 5 < 2) s.rect('metal', a + ((c - a) * j) / m + 0.04, a + ((c - a) * (j + 1)) / m - 0.04, 1.1 + ((j * 5) % 3) * 0.5, 3.08, -0.3, L(rgb(166, 164, 158), 0.03, 0)); // (blinds let down against the sun)
      });
    }
    // the band of the floor above, its seams
    s.box('metal', -0.35, w + 0.35, 3.4, 4.35, -0.5, 0.35, L(rgb(46, 39, 36), 3, 2, 0), true);
    k.detail(() => s.box('metal', -0.36, w + 0.36, 4.33, 4.37, 0.1, 0.37, EDGE, true));
    // upstairs: one dark room behind the slits, or plain glass where nobody stands near
    const gaps: [number, number][] = [[0.05, b[0][0]], ...b.map(([, c], q) => [c, q + 1 < b.length ? b[q + 1][0] : i ? w - 0.05 : 24] as [number, number])];
    if (i === 0) {
      jars(k, s, [0.05, w - 0.05, 4.35, 8.7], -0.55, 77, { deep: 7, people: 4, step: 2.6, wall: rgb(120, 104, 90), ceil: rgb(112, 94, 80) });
      for (const [a, c] of [...gaps, [29.6, w - 0.05] as [number, number]]) s.pane(a, c, 4.35, 8.7, -0.52, 0.22, 1.5), k.detail(() => s.frame({ u0: a, u1: c, y0: 4.35, y1: 8.7 }, -0.5, 0.06, 0.1, L(DARK), c - a > 1.6 ? { u: [(a + c) / 2] } : {}));
    } else s.glass(0, w, 4.35, 8.7, -0.55, { nu: Math.max(1, Math.round(w / 2.1)), nv: 1, col: rgb(84, 94, 98), line: 0.05, use: 0 });
    b.forEach(([a, c], q) => {
      const n = Math.max(1, Math.round((c - a) / (i ? 3 : 3.6)));
      for (let j = 0; j < n; j++) {
        const u0 = a + ((c - a) * j) / n + 0.012, u1 = a + ((c - a) * (j + 1)) / n - 0.012, l = { col: BOX[(j * 2 + q * 3 + i) % 5], aux: [(u1 - u0) / 2, 3.9, 0] as V3 };
        s.box('metal', u0, u1, 4.1, 8.02, -0.5, 1, l, true);
      }
      k.detail(() => {
        // (the lamps over them: a fan of light from each, brightest under the eaves)
        for (let u = a + 0.9, N = Math.max(1, Math.round((c - a) / 1.9)), t = (c - a) / N, j = 0; j < N; j++) {
          u = a + t * (j + 0.5);
          s.wash(u - t * 0.5, u + t * 0.5, 8.0, 4.4, 1.015, WARM), s.wash(u - 0.42, u + 0.42, 8.0, 6.0, 1.02, rgb(70, 40, 18));
          s.box('metal', u - 0.05, u + 0.05, 8.5, 8.72, 1.2, 1.32, SEAM, true), s.box('lamp', u - 0.04, u + 0.04, 8.48, 8.5, 1.21, 1.31, { col: rgb(255, 204, 140) }, true);
        }
        s.box('metal', a - 0.02, c + 0.02, 8.0, 8.05, -0.4, 1.03, EDGE, true), s.box('metal', a - 0.02, c + 0.02, 4.07, 4.12, -0.4, 1.03, EDGE, true);
      });
    });
    if (i === 0) {
      // the third box stands back in the row, the building's corner past it
      s.box('metal', 24, 29.6, 4.35, 8.7, -0.6, 0.02, { col: BOX[3], aux: [1.4, 2.2, 0] }, true);
      // the entrance: a dark portal under the second box, steel leaves with long pulls, a mat of light
      s.box('metal', 8.9, 9.3, 0, 3.4, -0.2, 0.75, EDGE, true), s.box('metal', 12.2, 12.6, 0, 3.4, -0.2, 0.75, EDGE, true), s.box('metal', 8.9, 12.6, 2.75, 3.4, -0.2, 0.75, { col: EDGE.col, aux: [1.85, 2, 0] }, true);
      s.box('stone', 8.7, 12.8, 0, 0.06, 0, 1.45, L(rgb(96, 92, 88), 0.8, 0.8), true);
      door(k, s, 9.32, 12.18, 0.06, 2.72, 0.05, { leaves: 2, col: rgb(38, 33, 31), w: 0.08, bar: 'long' });
      k.detail(() => {
        s.rect('metal', 9.3, 12.2, 0.06, 2.75, -0.02, L(rgb(34, 30, 29), 0.72, 2.7)), s.wash(9.35, 12.15, 2.7, 0.1, 0.07, rgb(80, 52, 28));
        for (const u of [10, 10.75, 11.5]) s.box('lamp', u - 0.05, u + 0.05, 2.735, 2.75, 0.35, 0.45, { col: rgb(255, 220, 170) }, true);
        s.letters('itaewon_san', 9.02, 2.45, 0.17, { col: rgb(176, 168, 152), side: EDGE.col, d: 0.755, t: 0.02, day: 0.1, night: 0.9, down: 1.2 });
        s.letters('itaewon_wing', 12.3, 2.1, 0.3, { col: rgb(176, 168, 152), side: EDGE.col, d: 0.755, t: 0.02, day: 0.1, night: 0.9 });
        s.letters('itaewon_sanen', 13.1, 3.72, 0.26, { col: rgb(168, 160, 146), side: EDGE.col, d: 0.36, t: 0.03, day: 0.08, night: 0.85 });
      });
      camera(k, s, 9.0, 3.2, 0.36, 0.5);
    } else if (i > 1 && i < 5) for (const u of [3, 4.2, 5.4]) if (u < w - 1) unit(k, s, u + (i === 2 ? 18 : 0), 0.15), grille(k, s, 1, 2.2, 2.2, 2.9, 0, rgb(60, 56, 54));
    if (i === 3) pipe(k, s, w - 0.4, 0, 8.7, { col: rgb(52, 46, 44) }), door(k, s, 10, 11, 0.02, 2.2, 0.02, { col: rgb(58, 52, 50), bar: 'knob' });
  });
  { // the lobby behind the middle glass: a desk, a rack of leaflets, a hanging in the black, people with tickets
    const s = new Face(k, W[0], W[1]), q = inside(k, s, 0.15, -0.25), oak = rgb(132, 96, 66);
    jars(k, s, [12.9, 21.9, 0.15, 3.1], -0.25, 91, { deep: 8, people: 1, step: 5.5, wall: rgb(162, 154, 142), ceil: rgb(132, 126, 118), floor: rgb(126, 96, 70), lit: 1.7 });
    k.detail(() => {
      q.box(14.6, 18.2, 0, 1.0, 3.4, 4.1, rgb(48, 42, 40)), q.box(14.55, 18.25, 1.0, 1.05, 3.35, 4.15, oak);
      for (const u of [15.1, 16.6]) q.box(u, u + 0.42, 1.12, 1.4, 3.75, 3.78, rgb(28, 30, 33)), q.who(u + 0.25, 4.6);
      q.who(16.0, 2.7, 3.3), q.who(20.6, 2.2, 2.2), q.who(19.9, 1.9, 4.6);
      q.box(21.1, 21.7, 0, 1.6, 1.4, 1.7, rgb(60, 54, 50)); for (let i = 0; i < 12; i++) q.box(21.14 + (i % 3) * 0.18, 21.29 + (i % 3) * 0.18, 0.6 + Math.floor(i / 3) * 0.24, 0.8 + Math.floor(i / 3) * 0.24, 1.37, 1.4, [rgb(190, 180, 160), rgb(112, 70, 50), rgb(70, 88, 94)][(i * 2 + Math.floor(i / 3)) % 3]);
      for (const u of [14.9, 15.9, 16.9, 17.9]) q.drop(u, 2.0, 3.7, 2.9, 0.1);
      q.box(13.1, 14.3, 0.36, 0.44, 1.2, 1.7, oak), q.box(13.2, 13.3, 0, 0.36, 1.25, 1.65, rgb(46, 42, 40)), q.box(14.1, 14.2, 0, 0.36, 1.25, 1.65, rgb(46, 42, 40)), q.who(13.7, 1.45, 0, true);
    });
  }
  k.detail(() => {
    // under the roof's edge: a grid of steel joists, and the seams of its face with a clip at each
    const J = L(rgb(38, 33, 31));
    for (let u = -0.6; u < 34.8; u += 1.2) f.box('metal', u - 0.03, u + 0.03, 8.35, 8.72, -0.55, 1.42, J, true);
    for (const d of [0.1, 0.75, 1.38]) f.box('metal', -0.8, 34.8, 8.42, 8.72, d - 0.025, d + 0.025, J, true);
    for (let u = 0; u < 35; u += 2) f.box('metal', u - 0.014, u + 0.014, 8.77, 10.24, 1.5, 1.512, SEAM), f.box('metal', u - 0.03, u + 0.03, 10.24, 10.42, 1.3, 1.36, SEAM, true);
    const e = new Face(k, f.xz(35, 1.5), f.xz(33.6, -46.4));
    for (let u = 2; u < e.len; u += 2) e.box('metal', u - 0.014, u + 0.014, 8.77, 10.24, 0, 0.012, SEAM);
    f.wire('metal', [[-1, 10.42, 1.33], [35, 10.42, 1.33]], 0.025, L(DARK));
    // the low rails along the drive, the birches behind them, a lamp at each foot
    for (const [a, b] of [[-0.9, 8.4], [13.1, 31.6]]) {
      for (const y of [0.34, 0.6]) f.wire('metal', [[a, y, 1.36], [b, y, 1.36]], 0.022, IRON);
      f.box('metal', a, b, 0.84, 0.9, 1.32, 1.4, IRON, true), f.box('stone', a, b, 0, 0.14, 1.3, 1.42, L(rgb(84, 80, 76), 1.2, 1), true);
      for (let u = a; u <= b + 0.01; u += (b - a) / Math.round((b - a) / 1.3)) f.box('metal', u - 0.025, u + 0.025, 0.14, 0.86, 1.33, 1.39, IRON, true);
      f.wash(a, b, 0.2, 2.6, 0.04, rgb(66, 46, 20));
      for (let u = a + 1; u < b; u += 1.9) { f.box('metal', u - 0.07, u + 0.07, 0.02, 0.16, 1.0, 1.14, SEAM, true), f.box('lamp', u - 0.05, u + 0.05, 0.16, 0.17, 1.02, 1.12, { col: rgb(255, 210, 140) }, true); }
    }
  });
  for (const [u, h, s] of [[0.6, 2.7, 1], [2.3, 3.1, 2], [4.3, 2.6, 3], [6.2, 3.2, 4], [7.7, 2.5, 5], [14.2, 2.4, 6], [22.9, 2.7, 7], [24.9, 3.0, 8], [26.9, 2.6, 9], [28.8, 3.1, 10], [30.6, 2.6, 11]]) { const p = f.xz(u, 0.72); tree(k, p[0], 0.05, p[1], h, 300 + s, 0.62, 3); }
  for (const [a, b] of [[-0.8, 8.3], [13.2, 31.5]]) f.box('conc', a, b, 0, 0.06, 0, 1.3, L(rgb(66, 62, 50)), true);
  bench(k, f, 16, 18.4, 0.75, 0.02, rgb(108, 76, 54), 0.42);
  for (const u of [8.72, 12.86]) { const p = f.xz(u, 1.34); bollard(k, p[0], 0, p[1], { h: 0.75, r: 0.05, col: rgb(44, 40, 38), lit: true }); }
  // on the roof: the lanterns over the galleries, hoods, plant behind a screen
  for (const [u, d] of [[6, -8], [13, -8], [20, -8], [27, -8], [14, -18], [21, -18], [28, -18]]) {
    f.box('metal', u - 1.5, u + 1.5, 10.25, 10.75, d - 1.5, d + 1.5, L(rgb(70, 66, 63)), true);
    k.cap('glass', [f.xz(u - 1.35, d - 1.35), f.xz(u + 1.35, d - 1.35), f.xz(u + 1.35, d + 1.35), f.xz(u - 1.35, d + 1.35)], 10.77, { col: rgb(96, 108, 112), aux: [0.05, 0.9, 0] });
  }
  roofKit(k, f, 12, 30, -40, -30, 10.25, 5, 5);
  f.box('metal', 10, 30, 10.25, 11.9, -28.4, -28.2, L(rgb(52, 46, 43), 0.2, 2), false);
}
