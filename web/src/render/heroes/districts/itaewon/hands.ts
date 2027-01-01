// The white office on 한남대로 whose front is one cast skin of balconies (docs/districts/itaewon.md 1-1): measured on the
// architects' plans, section and front elevation photograph.
import { Face, rgb, shade, type Kit, type V2, type V3 } from '../../kit';
import { DARK, G, hall, L, skin, slab, sheet, unit, rail } from './parts';
import { ball, disc, guest, I, table } from '../../indoors';
import { ashtray, bollard, camera, coping, door, easel, grille, notice, number, pipe, pot, roofKit, sconce, unit as cooler, win } from './extras';
import { chair, COAT, inside, storeyOf } from './rooms';

const N: V2 = [7008.1, 2148], S: V2 = [7018.55, 2176.1], SE: V2 = [7025.4, 2173.55], NE: V2 = [7016.7, 2144.85];
const WHITE = L(rgb(198, 198, 196)), TOP = 19.75, FH = 3.74;
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** Columns of balconies: the edges between them, and each opening's half width. */
const COLS = [10.35, 15.42, 20.35, 25.32, 30], ROWS = [4.3, 8.1, 11.85, 15.6, TOP];
/** How far the skin stands out (0 its furthest): a wave with its crest on every other pier, on the other piers a floor up. */
const swell = (u: number, y: number) => {
  let c = 0;
  while (c < 3 && u > COLS[c + 1]) c++;
  const along = c + (u - COLS[c]) / (COLS[c + 1] - COLS[c]), r = Math.max(0, ROWS.findIndex((v) => y <= v + 1e-6)), lo = r ? ROWS[r - 1] : 0, up = r - 1 + (y - lo) / (ROWS[r] - lo);
  return smooth(5.8, 10.35, u) * (-1.02 - 1.02 * Math.cos(Math.PI * along) * Math.cos(Math.PI * up));
};

export function whiteWave(k: Kit) {
  const f = new Face(k, N, S), P = (u: number, y: number): V3 => f.at(u, y, swell(u, y));
  const nrm = (u: number, y: number): V3 => {
    const e = 0.05, a = f.at(u - e, y, swell(u - e, y)), b = f.at(u + e, y, swell(u + e, y)), c = f.at(u, y - e, swell(u, y - e)), d = f.at(u, y + e, swell(u, y + e));
    const s = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], t = [d[0] - c[0], d[1] - c[1], d[2] - c[2]];
    return unit([s[1] * t[2] - s[2] * t[1], s[2] * t[0] - s[0] * t[2], s[0] * t[1] - s[1] * t[0]]);
  };
  // the skin is netted from one set of stations along and up it, so that neighbouring pieces share their edges
  const U: number[] = [], Y: number[] = [];
  const put = (a: number[], ends: number[], step: number) => {
    for (let i = 0; i + 1 < ends.length; i++) for (let n = Math.round((ends[i + 1] - ends[i]) / step), j = 0; j < n; j++) a.push(ends[i] + ((ends[i + 1] - ends[i]) * j) / n);
    a.push(ends[ends.length - 1]);
  };
  put(U, [0, 1.7, 7.7, ...COLS], 0.62);
  put(Y, [0, ...ROWS], 0.62);
  const between = (a: number[], lo: number, hi: number) => a.filter((v) => v > lo - 1e-6 && v < hi + 1e-6);
  const plain = (u0: number, u1: number, y0: number, y1: number) => {
    const us = between(U, u0, u1), ys = between(Y, y0, y1);
    skin(k, 'conc', ys.map((y) => us.map((u) => P(u, y))), WHITE);
  };
  /** A piece of the skin with one opening: middle, half sizes, how square it is (left and right halves), `deep` to the glass. */
  const cell = (u0: number, u1: number, y0: number, y1: number, h: { u: number; y: number; a: number; b: number; e: number; el?: number }, deep: number, floor = true) => {
    const us = between(U, u0, u1), ys = between(Y, y0, y1), edge: V2[] = [];
    if (floor) for (const u of us.slice(0, -1)) edge.push([u, y0]);
    for (const y of floor ? ys.slice(0, -1) : ys) edge.push([u1, y]);
    for (const u of [...us].reverse().slice(floor ? 0 : 1, -1)) edge.push([u, y1]);
    for (const y of [...ys].reverse().slice(0, floor ? -1 : undefined)) edge.push([u0, y]);
    const lip = (p: V2, s: number): V2 => {
      const x = (p[0] - h.u) / h.a, y = (p[1] - h.y) / h.b, e = x < 0 ? (h.el ?? h.e) : h.e, r = (Math.abs(x) ** e + Math.abs(y) ** e) ** (-1 / e);
      return [h.u + x * r * h.a * s, h.y + y * r * h.b * s];
    };
    const rows: V3[][] = [];
    for (const t of [0, 0.35, 0.7, 0.9, 1]) rows.push(edge.map((p) => {
      const q = lip(p, 1), u = p[0] + (q[0] - p[0]) * t, y = p[1] + (q[1] - p[1]) * t;
      return f.at(u, y, swell(u, y) - (t > 0.7 ? [0, 0.05, 0.2][t === 0.9 ? 1 : 2] : 0));
    }));
    for (const d of [0.42, deep]) rows.push(edge.map((p) => {
      const q = lip(p, d === deep ? 1.06 : 1.01), v = swell(...lip(p, 1));
      return f.at(q[0], Math.max(q[1], floor ? 0 : h.y), d === deep ? -deep : v - d);
    }));
    skin(k, 'conc', rows, WHITE, { closed: floor, n0: edge.map((p) => nrm(...p)) });
  };
  const DEEP = 3.0;
  // the wall over the stairs, plain, and the drive under it
  plain(0, 1.7, 0, ROWS[0]);
  cell(1.7, COLS[0], 0, ROWS[0], { u: 6.4, y: 0, a: 3.75, b: 3.7, e: 5 }, 7, false);
  plain(0, 7.7, ROWS[0], TOP);
  // the skin comes down plain between the drive and the shop
  plain(COLS[0], COLS[2], 0, ROWS[0]);
  for (const [i, c] of [[2, 22.85], [3, 27.7]]) cell(COLS[i], COLS[i + 1], 0, ROWS[0], { u: c, y: 0, a: i === 2 ? 2.25 : 2.1, b: 3.62, e: 5 }, DEEP, false);
  const mid = [6.25, 9.98, 13.75, 17.45];
  mid.forEach((y, r) => {
    cell(7.7, COLS[0], ROWS[r], ROWS[r + 1], { u: 9.2, y, a: 0.95, b: 1.0, e: 5, el: 1.55 }, 1.6);
    for (let c = 0; c < 4; c++) cell(COLS[c], COLS[c + 1], ROWS[r], ROWS[r + 1], { u: (COLS[c] + COLS[c + 1]) / 2, y, a: 2.24, b: 1.2, e: 4.4 }, DEEP);
  });

  // the floors behind: one room each; the two over the middle bays are an open court
  const black = L(rgb(30, 31, 34)), deck = L(rgb(116, 92, 72), 0.14, 0);
  for (let r = 0; r < 4; r++) {
    const y0 = (r + 1) * FH + 0.1, y1 = y0 + 3.45;
    for (const [a, b] of r < 2 ? [[7.9, 29.7]] : [[7.9, 15.35], [25.35, 29.7]]) {
      // polished floor, white walls, round panels of light in the ceiling as in the photograph; rows of desks
      const end = b > 29, D0 = -DEEP - 0.05;
      storeyOf(k, [[a, D0], [b + 0.05, D0], [b + 0.05, D0 - 3.95], [a, D0 - 3.95]].map(([u, d]) => f.xz(u, d)), y0, y1, end && r < 2 ? [0, 1] : [0], { floor: rgb(146, 136, 116), wall: rgb(190, 184, 166), ceil: rgb(198, 194, 180), lit: 1.25, t: 0.02 });
      k.detail(() => {
        const q = inside(k, f, y0, D0), ply = rgb(188, 178, 160);
        for (let u = a + 1.3, i = 0; u < b - 0.6; u += 2.15, i++) {
          disc(k, q.at(u, 3.42, 1.1 + (i % 2) * 1.5), 0.5 + (i % 3) * 0.14, I(rgb(255, 246, 224), 1.5, 2.2), 16);
          if (i % 4 === 3) { // somewhere to sit between the desks
            q.table(u, 1.3, 0.4, 0.45, ply), q.box(u - 0.9, u + 0.9, 0.18, 0.44, 2.2, 2.9, COAT[(i + r) % 6]), q.box(u - 0.9, u + 0.9, 0.44, 0.8, 2.8, 2.95, COAT[(i + r) % 6]), q.who(u - 0.4, 2.45, 0, true, 0.44, i);
            continue;
          }
          q.box(u - 0.75, u + 0.75, 0.7, 0.73, 1.0, 1.7, ply); for (const e of [-0.72, 0.68]) q.box(u + e, u + e + 0.04, 0, 0.7, 1.05, 1.65, rgb(60, 62, 66));
          q.box(u - 0.3, u + 0.3, 0.86, 1.2, 1.25, 1.28, rgb(30, 32, 36)), q.box(u - 0.04, u + 0.04, 0.73, 0.88, 1.26, 1.3, rgb(60, 62, 66)), q.box(u - 0.2, u + 0.2, 0.73, 0.745, 1.45, 1.58, rgb(176, 174, 168)), q.box(u + 0.42, u + 0.62, 0.73, 0.78 + (i % 3) * 0.04, 1.2, 1.45, [rgb(150, 86, 66), rgb(84, 98, 116), rgb(190, 180, 156)][i % 3]);
          chair(q, u, 2.0, 0, rgb(58, 60, 66)); if ((i * 5 + r * 3) % 7 < 4) q.who(u, 2.02, 0, true, 0.45, i + r);
        }
        for (let u = a + 0.3; u < b - 1.4; u += 2.9) { q.box(u, u + 1.4, 0, 1.1, 3.5, 3.9, rgb(164, 160, 150)); for (let j = 0; j < 7; j++) q.box(u + 0.08 + j * 0.18, u + 0.2 + j * 0.18, 1.1, 1.34 + ((j * 3 + r) % 4) * 0.04, 3.6, 3.85, [rgb(150, 86, 66), rgb(84, 98, 116), rgb(190, 180, 156), rgb(70, 72, 76)][(j + r) % 4]); }
        if ((r + (a > 20 ? 1 : 0)) % 2) q.who(a + 1.6, 0.7, Math.PI * 0.9, false, 0, r);
      });
      f.pane(a, b, y0, y1, -DEEP - 0.02, 0.1, 1.1);
      k.detail(() => {
        for (const c of COLS.slice(0, 4).map((v, i) => (v + COLS[i + 1]) / 2)) if (c > a && c < b) {
          f.frame({ u0: c - 2.4, u1: Math.min(29.6, c + 2.4), y0, y1 }, -DEEP, 0.07, 0.08, black, { u: [c - 1.3, c - 0.35], y: [y1 - 0.75] });
          f.box('metal', c - 1.3, c - 0.35, y0, y0 + 0.12, -DEEP, -DEEP + 0.1, black);
        }
      });
    }
    // rails across each balcony, dipping in the middle
    k.detail(() => {
      for (let c = 0; c < 4; c++) {
        const m = (COLS[c] + COLS[c + 1]) / 2, y = mid[r], at = (u: number, h: number): V3 => [u, h, swell(u, y - 1.1) - 0.55];
        for (const s of c === 3 ? [-1] : [-1, 1]) {
          f.wire('metal', [at(m + s * 0.1, y - 1.25), at(m + s * 0.1, y - 0.42), at(m + s * 0.3, y - 0.36), at(m + s * 2.05, y - 0.22)], 0.05, black);
          f.wire('metal', [at(m + s * 0.1, y - 0.8), at(m + s * 2.0, y - 0.72)], 0.025, black);
        }
      }
    });
  }
  const inn = [15.35, 25.35], y0 = 11.2, white = L(rgb(200, 200, 197));
  slab(k, f, 'conc', [[inn[0], -DEEP], [inn[1], -DEEP], [inn[1], -8.3], [inn[0], -8.3]], y0, 0.12, deck);
  for (const [u, a, b] of [[inn[0], -8.3, -2.2], [inn[1], -2.2, -8.3]] as const) new Face(k, f.xz(u, a), f.xz(u, b)).rect('conc', 0, 6.1, y0, TOP, 0, white);
  const E = new Face(k, SE, NE);
  new Face(k, f.xz(inn[0], -7.4), f.xz(inn[1], -7.0)).rect('conc', 0, 10, y0, TOP, 0, white);
  k.detail(() => {
    for (let i = 0; i < 5; i++) {
      const b = new Face(k, f.xz(inn[0], -7.4), f.xz(inn[1], -7.0));
      b.box('lamp', 1.2 + i * 1.9 - 0.08, 1.2 + i * 1.9 + 0.08, y0 + 0.1, y0 + 0.18, 0.02, 0.12, { col: rgb(255, 214, 150) });
      b.wash(1.2 + i * 1.9 - 0.7, 1.2 + i * 1.9 + 0.7, y0 + 0.2, y0 + 2.4, 0.02, shade(rgb(255, 206, 140), 0.5));
    }
  });
  // the inside of the free skin before the court
  const back = new Face(k, f.xz(inn[1], -2.2), f.xz(inn[0], -2.2));
  const ov = (u: number, y: number): V2[] => Array.from({ length: 20 }, (_, i) => {
    const t = (i / 20) * 6.2832, e = 2 / 4.4, c = Math.cos(t), s = Math.sin(t);
    return [u + Math.sign(c) * Math.abs(c) ** e * 2.36, y + Math.sign(s) * Math.abs(s) ** e * 1.26] as V2;
  });
  sheet(k, back, 'conc', [[0, y0], [10, y0], [10, TOP], [0, TOP]], [ov(2.5, mid[2]), ov(7.46, mid[2]), ov(2.5, mid[3]), ov(7.46, mid[3])], white);

  // under it: the drive with its car lift and gate, the shop in the corner
  hall(k, f, 1.9, 10.2, 0, 3.62, -0.6, 6.8, { floor: rgb(118, 116, 112), wall: rgb(44, 45, 48), ceil: rgb(34, 34, 37), lamps: 'spots' });
  k.detail(() => {
    f.box('metal', 6.4, 9.6, 0, 2.5, -7.3, -7.15, L(rgb(112, 108, 102)));
    f.box('face', 6.8, 9.2, 2.6, 2.85, -7.3, -7.12, G(rgb(214, 168, 52), 0.1, 0.5));
    f.box('metal', 9.62, 9.9, 0, 2.5, -7.3, -6.9, L(rgb(60, 60, 62)));
    f.rect('inn', 3.2, 4.4, 1.0, 1.7, -7.32, { col: rgb(255, 236, 196), aux: [1.6, 4, 1] });
  });
  // (two shop bays, and round the corner)
  storeyOf(k, [[20.5, -DEEP - 0.1], [29.55, -DEEP - 0.1], [29.55, -7.1], [20.5, -7.1]].map(([u, d]) => f.xz(u, d)), 0.02, 3.4, [0, 1], { floor: rgb(96, 78, 62), wall: rgb(104, 80, 66), ceil: rgb(48, 46, 46), lit: 1.25, t: 0.02 });
  k.detail(() => {
    // behind the counter: the machine, a grinder, cups, tins on shelves, cakes under glass, two at work
    const q = inside(k, f, 0.02, -DEEP - 0.1), st = rgb(170, 172, 174), b = 3.0;
    q.box(22.6, 23.5, 1.12, 1.55, b + 0.05, b + 0.5, st), q.box(22.65, 23.45, 1.06, 1.12, b + 0.1, b + 0.45, rgb(40, 40, 42)); for (let i = 0; i < 12; i++) q.box(22.66 + (i % 6) * 0.13, 22.74 + (i % 6) * 0.13, 1.55, 1.63, b + 0.12 + Math.floor(i / 6) * 0.14, b + 0.2 + Math.floor(i / 6) * 0.14, rgb(200, 194, 184));
    q.box(23.7, 23.87, 1.1, 1.58, b + 0.1, b + 0.3, rgb(40, 40, 42)), q.box(24.4, 25.7, 1.1, 1.13, b, b + 0.5, rgb(150, 116, 80)), q.box(24.4, 25.7, 1.5, 1.53, b, b + 0.5, rgb(150, 116, 80)), q.flat(24.42, 25.68, 1.13, 1.5, b + 0.49, rgb(226, 200, 156), 0.5);
    for (let i = 0; i < 7; i++) q.box(24.5 + i * 0.17, 24.6 + i * 0.17, 1.13, 1.2 + (i % 3) * 0.03, b + 0.15, b + 0.32, [rgb(120, 72, 50), rgb(206, 180, 130), rgb(150, 66, 60)][i % 3]);
    for (const y of [1.5, 1.95]) { q.box(26.8, 29.2, y, y + 0.03, 3.6, 3.9, rgb(140, 104, 72)); for (let u = 26.9; u < 29.1; u += 0.14) q.box(u, u + 0.09, y + 0.03, y + 0.15 + ((u * 31) % 1) * 0.14, 3.68, 3.8, [rgb(190, 184, 170), rgb(74, 54, 42), rgb(108, 120, 106), rgb(164, 124, 80)][Math.floor(u * 7) % 4]); }
    q.who(23, 3.75, 0), q.who(25.2, 3.75, 0.2), q.who(24.2, 2.5, Math.PI), q.who(28.3, 1.2, 2.5);
    for (let u = 21; u < 29.4; u += 1.1) for (const v of [0.9, 2.6]) disc(k, q.at(u, 3.37, v), 0.06, I(rgb(255, 232, 190), v, 4), 6);
  });
  f.pane(20.5, 29.6, 0, 3.4, -DEEP - 0.08, 0.08, 1);
  door(k, f, 21.77, 22.68, 0.03, 2.4, -DEEP - 0.06, { leaves: 1, col: rgb(34, 35, 38) }), door(k, f, 26.6, 27.55, 0.03, 2.4, -DEEP - 0.06, { leaves: 1, col: rgb(34, 35, 38) });
  k.detail(() => {
    const c = -DEEP - 3.6;
    f.box('inn', 21, 26.5, 0, 1.06, c, c + 0.6, I(rgb(110, 76, 52), 3));
    f.box('inn', 20.9, 26.6, 1.06, 1.11, c - 0.05, c + 0.66, I(rgb(214, 206, 190), 3));
    f.pic('menu', 21.4, 26, 2.05, 2.9, c - 0.34, 0.8, 3.6);
    for (let i = 0; i < 5; i++) {
      const u = 21.4 + i * 1.8, d = -DEEP - 1.1 - (i % 2) * 0.7, p = f.at(u, 0, d), yaw = Math.atan2(f.n[0], f.n[1]);
      table(k, p[0], 0, p[2], 0.34, 0.72, rgb(180, 144, 104), 1.5);
      for (const e of [-0.6, 0.6]) {
        f.box('inn', u + e - 0.2, u + e + 0.2, 0.4, 0.45, d - 0.2, d + 0.2, I(rgb(40, 38, 36), 1.5));
        const q = f.at(u + e, 0.44, d);
        if ((i * 7 + (e > 0 ? 2 : 0)) % 3) guest(k, q[0], q[1], q[2], yaw + (e < 0 ? 1.57 : -1.57), true, [rgb(74, 80, 92), rgb(168, 152, 132), rgb(96, 60, 58)][i % 3], rgb(30, 26, 24), 1.5);
      }
      ball(k, 'inn', f.at(u, 2.3, d), 0.12, I(rgb(255, 222, 168), 1.5, 3), 8);
    }
  });
  k.detail(() => {
    for (const [a, b] of [[20.6, 25.1], [25.5, 29.5]]) {
      f.frame({ u0: a, u1: b, y0: 0, y1: 3.4 }, -DEEP - 0.08, 0.09, 0.1, black, { u: [a + (b - a) * 0.28, a + (b - a) * 0.52, a + (b - a) * 0.76], y: [2.45] });
      f.box('metal', a, b, 2.5, 2.62, -DEEP, -DEEP + 1.1, L(rgb(142, 30, 38)));
    }
    f.letters('itaewon_mul', 22.9, 2.78, 0.42, { col: rgb(226, 118, 44), d: -DEEP + 0.05, day: 0.12, night: 1.3 });
  });

  // the end to the side street: windows on two floors, the open corner under them, nothing above
  const e = new Face(k, S, SE), w = e.len;
  const quadR = (p: V2[], r = 0.4): V2[] => p.flatMap((c, i) => {
    const a = p[(i + p.length - 1) % p.length], b = p[(i + 1) % p.length], to = (q: V2): V2 => { const l = Math.hypot(q[0] - c[0], q[1] - c[1]); return [(q[0] - c[0]) / l, (q[1] - c[1]) / l]; }, s = to(a), t = to(b);
    return [0, 0.25, 0.5, 0.75, 1].map((v) => [c[0] + (s[0] * (1 - v) ** 2 + t[0] * v * v) * r, c[1] + (s[1] * (1 - v) ** 2 + t[1] * v * v) * r] as V2);
  });
  const holes = [quadR([[1.75, 5.0], [6.1, 5.0], [6.1, 7.6], [1.5, 7.6]]), quadR([[1.5, 8.75], [6.1, 8.75], [6.1, 11.35], [1.85, 11.35]])];
  // (its near edge is the skin's own profile)
  const ys = Y, edgeL = ys.map((y) => [-swell(29.99, y), y] as V2);
  sheet(k, e, 'conc', [[w, 0], [w, TOP], ...[...edgeL].reverse(), [0.6, 0], [2.3, 3.0], [2.7, 3.5], [3.1, 3.62], [5.9, 3.62], [6.15, 3.5], [6.25, 3.2], [6.25, 0]].map(([x, y], i, a) => [i < a.length - 8 ? x : x, y] as V2), holes, WHITE, { deep: 0.35 });
  for (const [a, y] of [[1.6, 5.0], [1.6, 8.75]]) {
    e.pane(a, 6.1, y, y + 2.6, -0.3, 0.08, 1);
    k.detail(() => e.frame({ u0: a, u1: 6.1, y0: y, y1: y + 2.6 }, -0.3, 0.06, 0.06, black, { u: [a + 1.4, a + 3] }));
  }
  k.quad('conc', e.at(1.2, 0, -0.02), e.at(3, 3.5, -0.02), e.at(3, 3.5, -0.6), e.at(1.2, 0, -0.6), WHITE);
  e.pane(2.3, 6.2, 0, 3.55, -0.5, 0.08, 1);
  k.detail(() => e.frame({ u0: 2.3, u1: 6.2, y0: 0, y1: 3.55 }, -0.5, 0.08, 0.08, black, { u: [3.6, 4.9] }));

  // back and north end: plain, the stair's small windows
  const n = new Face(k, NE, N);
  E.wall('conc', 0, E.len, 0, TOP, [], L(rgb(190, 190, 187), 2.4, FH));
  n.wall('conc', 0, n.len, 0, TOP, [1, 2, 3, 4].map((i) => ({ u0: 2, u1: 2.9, y0: i * FH + 1, y1: i * FH + 2.2 })), L(rgb(190, 190, 187), 2.4, FH));
  for (let i = 1; i < 5; i++) win(k, n, { u0: 2, u1: 2.9, y0: i * FH + 1, y1: i * FH + 2.2 }, { deep: 0.2, m: 'conc', wall: WHITE, col: rgb(90, 102, 110), nu: 1, use: 0 });
  // services on the two faces nobody photographs: pipes, grilles, coolers, a steel door
  for (const u of [0.5, E.len / 2, E.len - 0.5]) pipe(k, E, u, 0, TOP, { col: rgb(160, 160, 157) });
  for (let i = 1; i < 5; i++) grille(k, E, 4, 5, i * FH + 2.4, i * FH + 2.9, 0, rgb(150, 150, 148)), cooler(k, E, 8, i * FH + 0.4), cooler(k, E, 10.5, i * FH + 0.4);
  pipe(k, n, n.len - 0.4, 0, TOP, { col: rgb(160, 160, 157) }), door(k, n, n.len - 2.4, n.len - 1.4, 0.03, 2.2, 0.02, { leaves: 1, col: rgb(120, 122, 124), bar: 'knob', kick: 0.9 }), sconce(k, n, n.len - 2.8, 2.3), camera(k, n, n.len - 1, 3.1);

  // at the pavement: the number, a board and pots at the café, lamps in the drive's ceiling, a bollard each side of it, light rising up the skin
  number(k, f, 1.2, 1.7, 0.0 + swell(1.2, 1.7) + 0.01), notice(k, f, 11.1, 1.45, 0.34, 0.46, swell(11.1, 1.45) + 0.03), camera(k, e, 1.0, 3.9), camera(k, f, 10.6, 3.6, swell(10.6, 3.6));
  for (const u of [2.1, 10.5]) { const p = f.xz(u, 0.12); bollard(k, p[0], 0, p[1], { h: 0.8, r: 0.06, col: rgb(70, 72, 76), band: rgb(188, 176, 120) }); }
  easel(k, f, 25.3, 0.05), ashtray(k, f.xz(20.0, 0.05)[0], 0, f.xz(20.0, 0.05)[1]);
  for (const [i, u] of [20.9, 24.9, 25.75, 29.4].entries()) { const p = f.xz(u, -1.0); pot(k, p[0], 0, p[1], 0.24, 0.48, 61 + i, { col: rgb(74, 76, 80), tall: 0, green: 0.4 }); }
  k.detail(() => {
    for (let u = 2.4; u < 9.9; u += 1.5) for (const d of [-2.2, -4.4]) { const c = f.at(u, 3.6, d); k.box('lamp', c[0], c[1], c[2], 0.06, 0.02, 0.06, 0, { col: rgb(255, 238, 206) }, true); }
    const g = k.buf('wash'), v = (u: number, y: number, s: number) => { const q = swell(u, y), p = f.at(u, y, q + 0.02); g.vert([p[0] - k.cx, p[1], p[2] - k.cz], [0, 1, 0], [0, 0], [0.1 * s, 0.085 * s, 0.062 * s], [0, 0, 0]); };
    // (only where the skin is closed: the wall over the stairs and the piece between drive and shop)
    for (const [a, b, top] of [[0.05, 1.7, 8], [10.4, 20.3, 4.25]] as V3[]) { const us = between(U, a - 0.1, b + 0.1), ys = between(Y, 0, top); for (let i = 0; i + 1 < us.length; i++) for (let j = 0; j + 1 < ys.length; j++) { const e = (u: number) => Math.sin(Math.PI * Math.min(1, Math.max(0, (u - us[0]) / (us[us.length - 1] - us[0])))) ** 0.7, s0 = Math.max(0, 1 - ys[j] / top) ** 2, s1 = Math.max(0, 1 - ys[j + 1] / top) ** 2, p = e(us[i]), q = e(us[i + 1]); v(us[i], ys[j], s0 * p), v(us[i + 1], ys[j], s0 * q), v(us[i + 1], ys[j + 1], s1 * q), v(us[i], ys[j], s0 * p), v(us[i + 1], ys[j + 1], s1 * q), v(us[i], ys[j + 1], s1 * p); } }
  });
  coping(k, E, TOP, { col: rgb(168, 168, 166) }), coping(k, n, TOP, { col: rgb(168, 168, 166) }), roofKit(k, f, 3, 13, -7.6, -4.6, TOP - 0.05, 51, 4);

  // the roof: gravel and grasses along the front, coolers behind them, the court left open
  const roofL = L(rgb(150, 150, 146)), R = (a: number, b: number, d0: number, d1: number) => slab(k, f, 'conc', [[a, d0], [b, d0], [b, d1], [a, d1]], TOP - 0.25, 0.2, roofL);
  R(0.2, inn[0], -2.4, -8.4), R(inn[1], 29.8, -2.4, -7.1);
  skin(k, 'conc', [U.map((u) => P(u, TOP)), U.map((u) => f.at(u, TOP - 0.06, -2.5))], WHITE, { n0: U.map((): V3 => [0, 1, 0]) });
  k.detail(() => {
    for (const [a, b] of [[0.8, 14.8], [25.6, 29.2]]) for (let u = a; u < b; u += 0.8) {
      const p = f.at(u, TOP - 0.2, -2.6 - ((u * 7) % 1) * 0.4);
      k.shrub(p[0], p[1], p[2], 0.42, Math.round(u * 31));
    }
    for (const u of [9.2, 10.2, 11.2]) { const p = f.xz(u, -3.4); k.tube('metal', p[0], p[1], 0.45, TOP - 0.3, TOP + 0.8, L(rgb(120, 124, 126)), 12); }
    for (const u of [2.6, 3]) { const p = f.xz(u, -3); k.tube('metal', p[0], p[1], 0.12, TOP - 0.3, TOP + 1.5, L(rgb(186, 188, 190)), 8); }
    rail(k, f, [[15.4, TOP - 0.2, -8.2], [25.3, TOP - 0.2, -7.2]], 1.0, L(DARK));
  });
}
