// The old gates, halls and stones of 종로 (docs/districts/jongno.md: photographs, measures, estimates).
import { ball } from '../../indoors';
import { Face, inset, rgb, shade, type Kit, type RGB, type V2, type V3 } from '../../kit';
import { cheek, facing, gabled, L, steps, tent, tiled, turned } from './parts';

const RED = rgb(112, 56, 46), GREEN = rgb(70, 94, 85), OCHRE = rgb(142, 112, 80), TILE = rgb(74, 78, 82), GRANITE = rgb(172, 166, 154);

/** Painted timber: a beam in bands of green, ochre and dark blue between two posts. */
function painted(f: Face, u0: number, u1: number, y: number, h: number, d: number, t = 0.24) {
  f.box('conc', u0, u1, y, y + h, d - t, d, L(GREEN));
  f.k.detail(() => {
    const w = u1 - u0;
    for (const [a, b, c] of [[0.03, 0.09, OCHRE], [0.1, 0.13, rgb(52, 70, 104)], [0.14, 0.2, rgb(150, 70, 54)], [0.8, 0.86, rgb(150, 70, 54)], [0.87, 0.9, rgb(52, 70, 104)], [0.91, 0.97, OCHRE]] as [number, number, RGB][]) f.box('conc', u0 + a * w, u0 + b * w, y + 0.03, y + h - 0.03, d - 0.02, d + 0.012, L(c));
    f.box('conc', u0 + 0.3 * w, u0 + 0.7 * w, y + h * 0.3, y + h * 0.7, d - 0.02, d + 0.012, L(rgb(92, 118, 106)));
  });
}
/** A cluster of brackets on a post's head, stepping out to carry the eaves. */
function brackets(f: Face, u: number, y: number, h: number, d: number, reach: number, big: boolean) {
  const n = 3, C: RGB[] = [GREEN, OCHRE, rgb(74, 122, 104)];
  for (let i = 0; i < n; i++) {
    const e = ((i + 1) / n) * reach, w = (big ? 0.42 : 0.3) + i * 0.16, a = y + (i / n) * h;
    f.box('conc', u - 0.07, u + 0.07, a, a + (h / n) * 0.8, d - 0.2, d + e, L(C[i]));
    f.box('conc', u - w, u + w, a + (h / n) * 0.35, a + (h / n) * 0.85, d + e - 0.16, d + e - 0.02, L(shade(C[(i + 1) % n], 0.9)));
  }
}
/** A stone rail on lotus blocks. */
function stoneRail(f: Face, u0: number, u1: number, y: number, d: number) {
  const l = L(GRANITE);
  f.box('stone', u0, u1, y + 0.66, y + 0.84, d - 0.13, d + 0.13, l, true);
  f.box('stone', u0, u1, y, y + 0.1, d - 0.16, d + 0.16, l);
  f.k.detail(() => {
    const n = Math.max(1, Math.round((u1 - u0) / 1.05));
    for (let i = 0; i < n; i++) {
      const u = u0 + ((i + 0.5) * (u1 - u0)) / n;
      f.box('stone', u - 0.14, u + 0.14, y + 0.1, y + 0.32, d - 0.09, d + 0.09, l);
      f.box('stone', u - 0.3, u + 0.3, y + 0.32, y + 0.52, d - 0.11, d + 0.11, l);
      f.box('stone', u - 0.2, u + 0.2, y + 0.52, y + 0.66, d - 0.09, d + 0.09, l);
    }
  });
  for (const u of [u0, u1]) {
    f.box('stone', u - 0.15, u + 0.15, y - 0.1, y + 1.12, d - 0.15, d + 0.15, l);
    ball(f.k, 'conc', f.at(u, y + 1.22, d), 0.17, l, 8);
  }
}

/**
 * 보신각: the bell pavilion at the crossing of 종각, five bays by four and two storeys high, its front to the crossing. The stone
 * terrace is the map's outline (25.5 x 19.7 m); the rest is scaled from it on a picture square to the front (2025), heights to half a metre.
 */
export function bosingak(k: Kit) {
  const x = 5135.1, z = -1381.4, yaw = 0.905, y0 = 1.4, y1 = 4.5, y2 = 5.0, y3 = 8.3;
  const TER = turned(x, z, 12.75, 9.8, yaw), S = L(GRANITE, 1.3, 0.48), fr: V2 = [-Math.sin(yaw), -Math.cos(yaw)];
  k.block('stone', TER, 0, y0, S, false, L(rgb(150, 146, 136), 0.9, 0.9));
  for (const f of k.faces(TER)) {
    f.box('stone', -0.12, f.len + 0.12, y0 - 0.22, y0, -0.3, 0.12, S);
    const m = f.len / 2, way = f.n[0] * fr[0] + f.n[1] * fr[1] > 0.9;
    if (way) {
      stoneRail(f, 0.2, m - 2.3, y0, -0.2);
      stoneRail(f, m + 2.3, f.len - 0.2, y0, -0.2);
      steps(f, m - 2.1, m + 2.1, 0, 1.9, 0, y0, L(rgb(160, 154, 142), 1.4, 0));
      for (const u of [m - 2.3, m + 2.3]) f.plate('stone', [[u - 0.18, 0], [u + 0.18, 0], [u + 0.18, y0], [u - 0.18, y0]], 0, 1.2, S, S, 'stone');
    } else stoneRail(f, 0.2, f.len - 0.2, y0, -0.2);
  }
  // posts: five bays by four, two rings and the inner rows
  const bx = [-8.3, -5.1, -1.75, 1.75, 5.1, 8.3], bz = [-6.2, -3.1, 0, 3.1, 6.2], c = Math.cos(yaw), s = Math.sin(yaw), at = (a: number, b: number): V2 => [x + a * c + b * s, z - a * s + b * c];
  for (const [i, a] of bx.entries()) for (const [j, b] of bz.entries()) {
    const rim = i === 0 || i === 5 || j === 0 || j === 4;
    if (!rim && j === 2 && (i === 2 || i === 3)) continue;
    const p = at(a, b);
    k.tube('stone', p[0], p[1], 0.55, y0, y0 + 0.22, L(GRANITE), 10);
    k.tube('conc', p[0], p[1], 0.36, y0 + 0.2, y1, L(RED), 12);
    if (rim || j !== 2) k.tube('conc', p[0], p[1], 0.3, y2, rim ? y3 : y3 + 1.2, L(RED), 12);
    if (rim) k.detail(() => k.tube('conc', p[0], p[1], 0.315, y3 - 1.15, y3 - 0.1, L(GREEN), 12));
  }
  // the gallery: a red girdle, its boards, the rail with green lotus caps
  const GAL = turned(x, z, 9.75, 7.65, yaw);
  k.cap('conc', GAL, y2, L(rgb(84, 62, 50), 0.4, 0));
  k.cap('conc', GAL, y1, L(shade(GREEN, 0.7), 0.7, 0.7), true);
  for (const f of k.faces(GAL)) {
    f.box('conc', 0, f.len, y1, y2 + 0.12, -0.3, 0, L(rgb(120, 58, 48), 1.7, 0));
    f.box('conc', 0, f.len, y1 - 0.18, y1, -0.4, -0.12, L(GREEN));
    f.box('conc', 0, f.len, y2 + 0.42, y2 + 0.52, -0.16, -0.06, L(RED), true);
    f.box('conc', 0, f.len, y2 + 0.98, y2 + 1.08, -0.02, 0.1, L(rgb(124, 60, 48)), true);
    k.detail(() => {
      const n = Math.round(f.len / 0.85);
      for (let i = 0; i <= n; i++) {
        const u = (f.len * i) / n;
        f.wire('conc', [[u, y2 - 0.3, 0.03], [u, y2 + 0.45, 0.02], [u, y2 + 0.86, 0.06]], 0.09, L(RED));
        f.box('conc', u - 0.09, u + 0.09, y2 + 0.84, y2 + 0.97, -0.02, 0.12, L(rgb(82, 112, 100)));
        if (i < n) f.box('conc', u + 0.22, u + f.len / n - 0.22, y2 + 0.2, y2 + 0.34, -0.12, -0.02, L(rgb(80, 128, 106)));
      }
    });
  }
  // beams, brackets, ceiling
  const HEAD = turned(x, z, 8.5, 6.4, yaw);
  for (const f of k.faces(HEAD)) {
    const long = f.len > 14, P = (long ? bx : bz).map((v) => v + f.len / 2);
    for (let i = 0; i + 1 < P.length; i++) {
      painted(f, P[i], P[i + 1], y3 - 0.55, 0.32, 0.02);
      painted(f, P[i], P[i + 1], y3 - 0.12, 0.28, 0.08);
      k.detail(() => brackets(f, (P[i] + P[i + 1]) / 2, y3 + 0.16, 0.85, 0.05, 0.9, false));
    }
    for (const u of P) brackets(f, u, y3 + 0.16, 0.95, 0.05, 1.2, true);
    f.box('conc', 0, f.len, y3 + 1.0, y3 + 1.25, -0.2, 0.25, L(shade(OCHRE, 0.8)));
  }
  k.cap('conc', HEAD, y3 + 1.2, L(rgb(96, 74, 60), 0.6, 0.6), true);
  tiled(k, x, z, yaw, { hx: 11.5, hz: 9.3, eave: 9.35, ridge: 14.1, rx: 6.3, lift: 1.15, out: 0.55, gable: 0.42, tile: TILE, paint: GREEN });
  // the board with its name, gold on black, over the middle bay
  const f = facing(k.faces(HEAD), fr[0], fr[1]), m = f.len / 2;
  const B = new Face(k, f.xz(m - 1.25, 0.95), f.xz(m + 1.25, 0.95));
  B.box('conc', 0, 2.5, y3 - 0.2, y3 + 0.95, -0.1, 0, L(rgb(120, 70, 46)), true);
  B.rect('conc', 0.12, 2.38, y3 - 0.08, y3 + 0.83, 0.01, L(rgb(28, 28, 30)));
  B.letters('jongno_bosin', 1.25, y3 + 0.08, 0.6, { col: rgb(196, 158, 78), d: 0.02, t: 0.04, day: 0.02, night: 0.12, fit: 1.95 });
  // the bell in the middle of the upper floor, the beam it is struck with
  const BZ = L(rgb(52, 54, 48)), prof: V2[] = [[1.1, 0.35], [1.14, 0.7], [1.08, 0.75], [1.1, 1.5], [1.02, 2.3], [0.86, 2.85], [0.6, 3.1], [0.16, 3.15], [0.14, 3.6]];
  for (let i = 0; i + 1 < prof.length; i++) for (let j = 0; j < 14; j++) {
    const p = (e: number, q: V2): V3 => [x + Math.cos((e / 14) * 6.2832) * q[0], y2 + q[1], z + Math.sin((e / 14) * 6.2832) * q[0]];
    k.quad('metal', p(j + 1, prof[i]), p(j, prof[i]), p(j, prof[i + 1]), p(j + 1, prof[i + 1]), BZ);
  }
  const w = at(-2.2, 0), v = at(-4.6, 0);
  k.bar('conc', [w[0], y2 + 1.2, w[1]], [v[0], y2 + 1.2, v[1]], 0.36, 0.36, L(rgb(92, 66, 48)));
  // the stairs up at the back, two boards that tell the hours before the terrace
  const r = facing(k.faces(turned(x, z, 6, 5, yaw)), -fr[0], -fr[1]);
  for (let i = 0; i < 16; i++) r.box('conc', 0.6 + i * 0.27, 1.0 + i * 0.27, y0 + i * 0.2, y0 + 0.06 + i * 0.2, -1.3, -0.2, L(rgb(86, 48, 40)), true);
}

/**
 * 원각사지 십층석탑 in its glass house (1999): the case is the map's 8.9 m square and 14.8 m high, four panes across and six up, read off a
 * picture taken almost square to it (people 1.65 m); the marble pagoda in it is 12 m, of three stepped tiers and ten storeys.
 */
export function pagodaCase(k: Kit) {
  const ring: V2[] = [[5540.45, -1574.35], [5532.05, -1570.9], [5528.75, -1579.3], [5537.1, -1582.7]], ST = L(rgb(150, 160, 170)), H = 14.8, g0 = 1.15, g1 = 13.2;
  const cx = 5534.6, cz = -1576.8, yaw = Math.atan2(3.45, 8.4) * 1, M = rgb(150, 150, 130);
  k.block('stone', inset(ring, -0.7), 0, 0.12, L(rgb(140, 138, 132), 0.9, 0.9));
  for (const [i, f] of k.faces(ring).entries()) {
    // columns of doubled steel at the corners, a deep sill with a grating, a header with louvres
    for (const [a, b] of [[0, 0.62], [f.len - 0.62, f.len]]) {
      f.box('metal', a, b, 0, H, -0.5, -0.12, ST);
      f.box('metal', a, a + 0.16, 0, H, -0.12, 0.02, ST);
      f.box('metal', b - 0.16, b, 0, H, -0.12, 0.02, ST);
    }
    f.box('metal', 0.6, f.len - 0.6, 0.12, g0, -0.4, -0.1, ST);
    f.box('metal', 0.6, f.len - 0.6, g0 - 0.1, g0, -0.4, 0.05, ST);
    f.box('metal', 0.6, f.len - 0.6, g1, H, -0.5, -0.1, ST);
    f.box('metal', -0.15, f.len + 0.15, H - 0.12, H + 0.06, -0.6, 0.18, L(rgb(108, 116, 124)));
    f.box('metal', 0.6, f.len - 0.6, g1, g1 + 0.2, -0.4, 0, ST);
    for (let j = 0; j < 5; j++) {
      const w = (f.len - 1.5) / 5, u = 0.75 + j * w;
      f.rect('metal', u, u + w - 0.12, 0.42, 0.78, -0.09, L(rgb(84, 90, 96), 0, 0.07));
      f.rect('metal', u, u + w - 0.12, g1 + 0.5, g1 + 0.95, -0.09, L(rgb(84, 90, 96), 0, 0.09));
    }
    f.rect('pane', 0.6, f.len - 0.6, g0, g1, -0.15, { col: rgb(150, 206, 200), aux: [0.34, 1, 0] });
    k.detail(() => {
      const w = (f.len - 1.2) / 4, h = (g1 - g0) / 6, J = L(rgb(66, 110, 108));
      for (let j = 1; j < 4; j++) f.box('metal', 0.6 + j * w - 0.012, 0.6 + j * w + 0.012, g0, g1, -0.16, -0.13, J);
      for (let j = 1; j < 6; j++) f.box('metal', 0.6, f.len - 0.6, g0 + j * h - 0.012, g0 + j * h + 0.012, -0.16, -0.13, J);
      // the spiders that hold the panes
      for (let j = 0; j <= 4; j++) for (let e = 1; e < 6; e++) f.box('metal', 0.6 + j * w - 0.07, 0.6 + j * w + 0.07, g0 + e * h - 0.07, g0 + e * h + 0.07, -0.2, -0.12, L(rgb(178, 182, 184)));
      // the frame of the lift and its ladder on one side
      if (i === 1) for (const u of [1.6, 2.6]) f.box('metal', u, u + 0.12, g0, g1, -0.7, -0.55, ST);
      if (i === 1) for (let y = g0; y < g1; y += 0.7) f.box('metal', 1.6, 2.7, y, y + 0.06, -0.68, -0.6, ST);
    });
  }
  k.block('metal', inset(ring, 0.1), H - 0.1, H, L(rgb(120, 126, 130)));
  k.cap('inn', inset(ring, 0.5), g1 + 0.1, { col: rgb(150, 164, 160), aux: [0.05, 3, 1] }, true);
  // the pagoda: tiers with a cross-shaped plan below, square storeys above, each under its own roof
  const cross = (r: number, n: number): V2[] => {
    const p: V2[] = [[-n, -r], [n, -r], [n, -n], [r, -n], [r, n], [n, n], [n, r], [-n, r], [-n, n], [-r, n], [-r, -n], [-n, -n]], c = Math.cos(yaw), s = Math.sin(yaw);
    return p.map(([a, b]) => [cx + a * c + b * s, cz - a * s + b * c]);
  };
  let y = 0.5;
  const tier = (r: number, n: number, h: number, body: RGB) => { k.block('stone', cross(r, n), y, y + h, L(body)); y += h; };
  k.block('stone', turned(cx, cz, 2.2, 2.2, yaw), 0.1, y, L(rgb(140, 138, 126)));
  const D = shade(M, 0.82), T: [number, number][] = [[1.75, 1.05], [1.6, 0.95], [1.45, 0.88]];
  for (const [r, n] of T) tier(r + 0.1, n + 0.1, 0.12, M), tier(r - 0.12, n - 0.1, 0.62, D), tier(r + 0.06, n + 0.08, 0.14, M);
  for (let i = 0; i < 3; i++) {
    const r = 1.3 - i * 0.1, n = 0.8 - i * 0.05;
    tier(r - 0.22, n - 0.16, 0.72, D);
    tier(r + 0.12, n + 0.14, 0.07, M);
    tier(r + 0.2, n + 0.22, 0.12, M);
    tier(r + 0.02, n + 0.04, 0.12, M);
    k.detail(() => {
      // tips of the eaves turned up
      for (const p of cross(r + 0.22, n + 0.24)) k.box('stone', p[0], y - 0.2, p[1], 0.07, 0.14, 0.07, yaw, L(M));
    });
  }
  for (let i = 0; i < 7; i++) {
    const r = 0.78 - i * 0.055, sq = (q: number, h: number, c: RGB) => { k.block('stone', turned(cx, cz, q, q, yaw), y, y + h, L(c)); y += h; };
    sq(r * 0.82, 0.42, D);
    sq(r + 0.1, 0.05, M);
    sq(r + 0.16, 0.09, M);
    sq(r * 0.92, 0.09, M);
  }
  k.block('stone', turned(cx, cz, 0.22, 0.22, yaw), y, 12.3, L(M));
}

/**
 * 팔각정 of 탑골공원 (1902): eight sides, a ring of posts and four more inside, five steps round it. Scaled from the map's outline of its
 * steps (14.6 m) on a picture taken level with it; heights to 0.3 m.
 */
export function palgak(k: Kit) {
  const x = 5541.7, z = -1550.1, turn = 0.166, ring = (r: number, o = 0): V2[] => Array.from({ length: 8 }, (_, i) => [x + Math.cos(turn + o + (i * Math.PI) / 4) * r, z + Math.sin(turn + o + (i * Math.PI) / 4) * r]);
  const y0 = 0.95, y1 = 4.7;
  for (let i = 0; i < 5; i++) k.block('stone', ring(7.3 - i * 0.36), i * 0.19, (i + 1) * 0.19, L(rgb(166 - i * 2, 160 - i * 2, 148 - i * 2), 1.5, 0));
  for (const [r, n, o] of [[5.15, 8, 0], [2.7, 8, 0]] as const) for (let i = 0; i < n; i++) {
    const p = ring(r, o)[i];
    k.tube('stone', p[0], p[1], 0.36, y0, y0 + 0.2, L(GRANITE), 8);
    k.tube('conc', p[0], p[1], 0.22, y0 + 0.2, y1, L(RED), 10);
    k.detail(() => k.tube('conc', p[0], p[1], 0.232, y1 - 0.8, y1 - 0.1, L(GREEN), 10));
  }
  for (const f of k.faces(ring(5.2))) {
    painted(f, 0, f.len, y1 - 0.42, 0.26, 0.05);
    painted(f, 0, f.len, y1 - 0.06, 0.24, 0.1);
    for (const u of [0, f.len / 2]) brackets(f, u, y1 + 0.18, 0.55, 0.08, 0.8, !u);
    // the fringe of carved boards under the beam
    k.detail(() => { for (let i = 0; i < 9; i++) f.plate('conc', [[f.len * (i / 9) + 0.05, y1 - 0.42], [f.len * ((i + 1) / 9) - 0.05, y1 - 0.42], [f.len * ((i + 0.5) / 9), y1 - 0.42 - 0.12 - 0.35 * Math.abs(i / 4 - 1) ** 2]], -0.05, 0, L(rgb(74, 128, 108))); });
  }
  k.cap('conc', ring(5.2), y1 + 0.75, L(shade(GREEN, 0.8), 0.5, 0.5), true);
  tent(k, x, z, 8, turn, 7.5, 5.35, 9.0, 0.6, TILE, GREEN);
  for (const [y, r] of [[8.9, 0.42], [9.3, 0.3], [9.65, 0.34], [10, 0.2]] as V2[]) ball(k, 'conc', [x, y, z], r, L(rgb(92, 94, 94)), 8);
  k.bar('metal', [x, 10, z], [x, 10.9, z], 0.05, 0.05, L(rgb(80, 80, 80)));
}

/**
 * 삼일문, the south gate of 탑골공원 (1967): three bays under one gable roof, the middle one open, walls with tiled copings running off it.
 * The roof is the map's outline (15 x 9.3 m); heights from a picture square to the front, to 0.3 m.
 */
export function samilmun(k: Kit) {
  const x = 5570.2, z = -1463.8, yaw = -0.057, y1 = 3.35, front = turned(x, z, 5.05, 2.6, yaw), F = k.faces(front), S = facing(F, 0, 1), N = facing(F, 0, -1);
  k.block('stone', turned(x, z, 5.9, 3.5, yaw), 0, 0.16, L(rgb(156, 150, 140), 0.9, 0.9));
  const U = [0.05, 3.4, 6.7, 10.05];
  for (const f of [S, N]) {
    for (const u of U) {
      const p = f.xz(u, 0);
      k.tube('stone', p[0], p[1], 0.4, 0.1, 0.32, L(GRANITE), 10);
      k.tube('conc', p[0], p[1], 0.27, 0.3, y1, L(RED), 12);
      brackets(f, u, y1 + 0.1, 0.75, 0.06, 0.85, true);
    }
    for (let i = 0; i < 3; i++) {
      painted(f, U[i], U[i + 1], y1 - 0.4, 0.28, 0.06);
      painted(f, U[i], U[i + 1], y1 - 0.04, 0.24, 0.12);
      for (const t of [1 / 3, 2 / 3]) k.detail(() => brackets(f, U[i] + (U[i + 1] - U[i]) * t, y1 + 0.2, 0.62, 0.06, 0.7, false));
    }
    f.box('conc', -0.6, f.len + 0.6, y1 + 0.85, y1 + 1.05, -0.2, 0.2, L(shade(OCHRE, 0.8)));
  }
  for (const f of [facing(F, 1, 0), facing(F, -1, 0)]) painted(f, 0, f.len, y1 - 0.3, 0.3, 0.05), f.plate('conc', [[-0.3, y1 + 0.8], [f.len + 0.3, y1 + 0.8], [f.len / 2, y1 + 2.7]], -0.1, 0, L(rgb(126, 58, 48), 0.3, 0));
  // the doors stand in the middle row: open in the middle, latticed on both sides
  const D = new Face(k, S.xz(0, -2.6), S.xz(S.len, -2.6));
  D.box('conc', 0, S.len, 2.75, 3.2, -0.12, 0.12, L(RED), true);
  for (const u of U) D.box('conc', u - 0.16, u + 0.16, 0.16, 3.3, -0.16, 0.16, L(RED), true);
  for (const [a, b] of [[U[0], U[1]], [U[2], U[3]]]) {
    D.box('conc', a, b, 0.16, 2.75, -0.05, 0.05, L(shade(RED, 0.85), 0.8, 0), true);
    k.detail(() => {
      for (const s of [1, 2]) {
        const w = (b - a) / 2, u0 = a + (s - 1) * w + 0.32, u1 = a + s * w - 0.32;
        D.box('conc', u0, u1, 1.2, 2.55, 0.05, 0.08, L(rgb(52, 92, 78)));
        for (let i = 0; i < 5; i++) for (let j = 0; j < 6; j++) D.box('conc', u0 + 0.05 + (i * (u1 - u0)) / 5, u0 + ((i + 1) * (u1 - u0)) / 5 - 0.05, 1.25 + j * 0.215, 1.4 + j * 0.215, 0.08, 0.1, L(rgb(24, 34, 32)));
        D.box('conc', u0, u1, 0.4, 1.0, 0.05, 0.08, L(rgb(124, 48, 40)));
      }
    });
  }
  for (const [u, e] of [[U[1] + 0.2, 1], [U[2] - 0.2, -1]]) cheek(D, 'conc', u, 0.2, 2.75, 0, 1.4, e > 0, L(shade(RED, 0.85))), cheek(D, 'conc', u, 0.2, 2.75, 0, 1.4, e < 0, L(shade(RED, 0.85)));
  gabled(k, x, z, yaw, 7.5, 4.65, 4.35, 6.9, TILE, GREEN);
  const B = new Face(k, S.xz(S.len / 2 - 0.8, 1.05), S.xz(S.len / 2 + 0.8, 1.05));
  B.box('conc', 0, 1.6, y1 - 0.02, y1 + 0.62, -0.08, 0, L(rgb(110, 66, 44)), true);
  B.rect('conc', 0.07, 1.53, y1 + 0.05, y1 + 0.55, 0.008, L(rgb(28, 28, 30)));
  B.letters('jongno_samilmun', 0.8, y1 + 0.13, 0.33, { col: rgb(206, 204, 196), d: 0.015, t: 0.03, day: 0.02, night: 0.15, fit: 1.2 });
  // walls of stone and dark brick on both sides, their coping tiled
  for (const [a, b] of [[-1.9, 0], [S.len, S.len + 1.9]]) {
    D.box('stone', a, b, 0, 1.0, -0.22, 0.22, L(rgb(156, 150, 138), 0.42, 0.25, 2), true);
    D.box('brick', a, b, 1.0, 2.0, -0.2, 0.2, L(rgb(92, 88, 84), 0.3, 0.09, 2), true);
    D.box('stone', a - 0.1, b + 0.1, 2.0, 2.12, -0.45, 0.45, L(TILE), true);
    D.box('stone', a - 0.1, b + 0.1, 2.12, 2.3, -0.24, 0.24, L(shade(TILE, 0.85)), true);
  }
}
