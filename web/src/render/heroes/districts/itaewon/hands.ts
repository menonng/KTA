// The white office on 한남대로 whose front is one cast skin of balconies (docs/districts/itaewon.md 1-1): measured on the
// architects' plans, section and front elevation photograph.
import { Face, rgb, shade, type Kit, type V2, type V3 } from '../../kit';
import { DARK, G, hall, L, skin, slab, sheet, unit, rail } from './parts';
import { ball, guest, I, table } from '../../indoors';

const N: V2 = [7008.1, 2148], S: V2 = [7018.55, 2176.1], SE: V2 = [7025.4, 2173.55], NE: V2 = [7016.7, 2144.85];
const WHITE = L(rgb(208, 208, 206)), TOP = 19.75, FH = 3.74;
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
      hall(k, f, a, b, y0, y1, -DEEP - 0.05, 3.9, { floor: rgb(156, 146, 124), wall: rgb(224, 214, 186), ceil: rgb(226, 220, 200) });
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
  hall(k, f, 20.5, 29.6, 0, 3.4, -DEEP - 0.1, 3.9, { floor: rgb(96, 78, 62), wall: rgb(92, 70, 58), ceil: rgb(40, 38, 38), lamps: 'spots' });
  f.pane(20.5, 29.6, 0, 3.4, -DEEP - 0.08, 0.12, 1.1);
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
    e.room(a, 6.1, y, y + 2.6, -0.33, 6, 3.2, 0, rgb(232, 214, 176));
    e.pane(a, 6.1, y, y + 2.6, -0.3, 0.1, 1.1);
    k.detail(() => e.frame({ u0: a, u1: 6.1, y0: y, y1: y + 2.6 }, -0.3, 0.06, 0.06, black, { u: [a + 1.4, a + 3] }));
  }
  k.quad('conc', e.at(1.2, 0, -0.02), e.at(3, 3.5, -0.02), e.at(3, 3.5, -0.6), e.at(1.2, 0, -0.6), WHITE);
  e.room(2.3, 6.2, 0, 3.55, -0.53, 5, 3.5, 2, rgb(150, 122, 96));
  e.pane(2.3, 6.2, 0, 3.55, -0.5, 0.15, 1.1);
  k.detail(() => e.frame({ u0: 2.3, u1: 6.2, y0: 0, y1: 3.55 }, -0.5, 0.08, 0.08, black, { u: [3.6, 4.9] }));

  // back and north end: plain, the stair's small windows
  const n = new Face(k, NE, N);
  E.wall('conc', 0, E.len, 0, TOP, [], L(rgb(190, 190, 187), 2.4, FH));
  n.wall('conc', 0, n.len, 0, TOP, [1, 2, 3, 4].map((i) => ({ u0: 2, u1: 2.9, y0: i * FH + 1, y1: i * FH + 2.2 })), L(rgb(196, 196, 193)));
  for (let i = 1; i < 5; i++) n.glass(2, 2.9, i * FH + 1, i * FH + 2.2, -0.2, { nu: 1, nv: 1, col: rgb(90, 102, 110) }), n.reveal('conc', { u0: 2, u1: 2.9, y0: i * FH + 1, y1: i * FH + 2.2 }, 0.2, WHITE);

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
