// The offices round the hotel: the tower of pale stone and blue glass at the corner of 소공로, the white slab of ribbon windows beside the
// main gate, the one with the round corner across the road, the brown one in bands of bronze. Street photographs of 2025 (docs/districts/sogong.md).
import { Face, inset, outward, rgb, rng, shade, type Kit, type V2, type V3 } from '../../kit';
import { landFrom } from './land';
import { CORNER_ON } from './pavements';
import { backs, belt, camera, condenserOf, front, glass, grid, line, pipe, planter, roofKit, roofPlant, roofTop, rounded } from './street';
import { L } from './timber';

const STEEL = L(rgb(172, 176, 178));

/** 소공로 109 (1998, 19 storeys): a grid of pale stone with two panes in every square, its rounded corners all glass, a red roof like a sail at the door. */
export function corner(k: Kit) {
  const T = landFrom(CORNER_ON), TOP = 80.5, FH = 3.95, Y = 8.6, N = 18, lo = -4.5;
  const ring = outward([[4674.3, -755.3], [4669.4, -754.4], [4654.2, -775.9], [4655.1, -780], [4658.6, -781.5], [4676, -784.5], [4679.3, -779.2], [4688.2, -785.7], [4697, -773.4], [4701.2, -771.9], [4704.9, -767.4], [4705.5, -763.8], [4704.7, -762.3], [4715.1, -748.6], [4685.9, -740.6], [4682.7, -745.2], [4677.8, -745.4], [4674.1, -748.3], [4673.3, -751.8]]);
  const st = L(rgb(176, 171, 160), 2.1, 0.98), blue = rgb(50, 88, 112);
  for (const [i, f] of k.faces(ring).entries()) {
    const w = f.len;
    if (w < 6.5) { // (the rounded corners: glass with level lines)
      for (let j = 0; j < N; j++) glass(f, 0, w, Y + j * FH, Y + (j + 1) * FH, 0, { nu: Math.max(1, Math.round(w / 1.4)), nv: 2, col: shade(blue, 0.95 + 0.1 * (j % 2)), line: 0.05, dark: false, use: 0 });
      k.detail(() => { for (let j = 0; j <= N; j++) f.box('metal', -0.04, w + 0.04, Y + j * FH - 0.09, Y + j * FH + 0.09, 0, 0.16, STEEL); });
    } else grid(f, { y0: Y, fh: FH, n: N, bay: 2.55, pier: 0.62, band: 1.15, deep: 0.28, wall: st, glass: blue, nu: 2, out: 0.06, line: 0.035, dark: false }, 109 + i);
    f.rect('stone', 0, w, Y + N * FH, TOP, 0.06, st), f.box('stone', 0, w, Y - 1.3, Y, -0.3, 0.14, L(rgb(150, 144, 134), 2.1, 0)), f.rect('stone', 0, w, lo, 0.1, 0.05, L(rgb(120, 112, 104), 1.2, 0.6));
    const face = f.n[1] > 0.5 || f.n[0] > 0.5;
    if (w > 6.5 && face) front(k, f, 0, w, 0.1, Y - 1.3, Math.round(w / 5.1), 0.8, L(rgb(150, 138, 128), 0.9, 0.9), ['lobby', 'bank', 'lobby'], 21 + i, { d: -0.7, door: f.n[1] > 0.8 ? [1, 3] : [1], bare: [2, 5] }); else if (w > 6.5) backs(f, 0, w, 0.1, Y - 1.3, Math.round(w / 5.6), 0.8, L(rgb(150, 138, 128), 0.9, 0.9)); else f.glass(0, w, 0.1, Y - 1.3, -0.1, { nu: Math.max(1, Math.round(w / 1.5)), nv: 2, col: rgb(66, 84, 92), line: 0.05, use: 2 });
  }
  k.roof('conc', ring, TOP, 1.4, 0.35, st), roofTop(k, ring, TOP, TOP - 1.4, 39, { rail: true });
  roofPlant(k, 4684, -763, TOP - 1.4, 17, 12, 5.6, 0.62, 5), k.box('metal', 4672, TOP + 3.1, -770, 6.6, 0.3, 6.6, 0.62, L(rgb(92, 124, 104)), true);
  for (const [a, b] of [[-5, -5], [5, -5], [5, 5], [-5, 5]]) k.tube('metal', 4672 + a, -770 + b, 0.14, TOP - 1.4, TOP + 3.1, STEEL, 6);
  const s = new Face(k, [4685.9, -740.6], [4715.1, -748.6]), F = s.n[1] > 0 ? s : new Face(k, [4715.1, -748.6], [4685.9, -740.6]), m = F.len;
  F.letters('sogong_hangyeol', m - 3.4, TOP - 3.9, 2.3, { col: rgb(186, 98, 46), d: 0.12, t: 0.22, day: 0.1, night: 1.5 });
  // the red roof over the door: two sails, one over the other, on slanting posts
  for (const [u0, u1, y, out, r] of [[3, 17, 5.1, 6.2, 1.3], [14.5, 24, 4.4, 4.6, 1]]) {
    const n = 10, P = (t: number, d: number, e: number): V3 => F.at(u0 + (u1 - u0) * t, y + r * Math.sin(Math.PI * (0.15 + 0.7 * t)) * 0.6 + (d / out) * 0.9 + e, d), red = L(rgb(112, 44, 34), 0.9, 0), edge = (t: number) => out * (0.72 + 0.28 * Math.sin(Math.PI * t));
    for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n; k.quad('metal', P(a, edge(a), 0.3), P(b, edge(b), 0.3), P(b, 0, 0.3), P(a, 0, 0.3), red), k.quad('metal', P(a, 0, 0), P(b, 0, 0), P(b, edge(b), 0), P(a, edge(a), 0), L(rgb(146, 88, 70), 0.9, 0)), k.quad('metal', P(a, edge(a), 0), P(b, edge(b), 0), P(b, edge(b), 0.3), P(a, edge(a), 0.3), red); }
    k.detail(() => { for (const t of [0.12, 0.5, 0.88]) k.bar('metal', F.at(u0 + (u1 - u0) * t, 0, 0.6), P(t, edge(t) * 0.7, 0), 0.16, 0.16, STEEL); for (let i = 1; i < 8; i++) { const q = P(i / 8, edge(i / 8) * 0.5, -0.03); k.box('lamp', q[0], q[1], q[2], 0.1, 0.04, 0.1, 0, { col: rgb(255, 226, 178) }, true); } });
  }
  // pines in their beds before it
  k.detail(() => { for (const [x, z, h, i] of [[4690, -735.2, 7.6, 2], [4701, -738.4, 8.4, 4], [4712, -741.6, 7.2, 6], [4680.6, -737.2, 7.8, 9], [4664.5, -751, 7.4, 12], [4657, -762, 7.8, 15]]) { const y = T(x, z); k.pine(x, y, z, h, i * 7 + 1); for (let j = 0; j < 4; j++) k.shrub(x + Math.cos(j * 1.6) * 1.2, y - 0.05, z + Math.sin(j * 1.6) * 1.0, 0.45, 2000 + i * 10 + j); } });
}

/** 소공로 116 (1971, 16 storeys): a slab of white ribbons, its end towards the main gate a blank pale wall, the other grooved. */
export function slab(k: Kit) {
  const TOP = 59.2, FH = 3.42, Y = 6.3, N = 15, lo = -5, R: V2[] = [[4709.3, -829.6], [4711.05, -852.05], [4729.7, -844.6], [4722, -812.3]];
  const pale = L(rgb(172, 166, 152), 3.3, 3.42), rib = L(rgb(164, 161, 152), 2.9, 0), gl = rgb(58, 66, 74), P = L(rgb(146, 140, 130), 0.9, 0.9);
  for (const [i, f] of k.faces(R).entries()) {
    const w = f.len, east = f.n[0] > 0.9, west = f.n[0] < -0.9, north = f.n[1] < -0.7;
    if (east) grid(f, { y0: Y, fh: FH, n: N, bay: 2.9, pier: 0.16, band: 1.62, deep: 0.3, wall: rib, glass: gl, nu: 2, out: 0.02 }, 116);
    else if (west) grid(f, { y0: Y, fh: FH, n: N, bay: 2.9, pier: 0.75, band: 1.35, deep: 0.55, wall: L(rgb(134, 128, 118), 2.9, 0), glass: shade(gl, 0.8), nu: 2, out: 0.14 }, 117);
    else {
      f.rect('stone', 0, w, Y, TOP, 0, pale);
      k.detail(() => { for (let j = 1; j <= N; j++) f.box('stone', 0, w, Y + j * FH - 0.05, Y + j * FH + 0.05, 0, 0.03, L(shade(pale.col, 0.84))); if (!north) for (const u of [w * 0.3, w * 0.36, w * 0.64, w * 0.7]) f.box('stone', u, u + 0.35, Y, TOP, 0, 0.16, L(shade(pale.col, 0.9))); });
      if (!north) for (let j = 0; j < N; j++) f.glass(w * 0.44, w * 0.56, Y + j * FH + 1.3, Y + j * FH + 2.9, 0.02, { nu: 2, nv: 1, col: gl, line: 0.05, use: 0 });
    }
    f.rect('stone', 0, w, Y + N * FH, TOP, 0.05, rib), f.box('stone', 0, w, 5.1, Y, -0.3, 0.16, P), f.rect('stone', 0, w, lo, 0.05, 0.04, P);
    if (west || (!north && !east)) front(k, f, 0, w, 0.05, 5.1, Math.round(w / 5), 0.9, P, ['lobby', 'bank', 'cafe'], 31 + i, { door: [1, 3], d: -0.8 }); else backs(f, 0, w, 0.05, 5.1, Math.round(w / 4.6), 1, P);
    if (north) { pipe(k, f, w - 1.2, lo, TOP - 1), camera(k, f, 1.4, 4.4); f.k.detail(() => f.box('metal', w * 0.6, w * 0.6 + 1.6, 8.2, 9.4, 0.01, 0.07, L(rgb(120, 122, 120), 0, 0.12))); }
  }
  k.roof('conc', R, TOP, 1.2, 0.35, rib), roofTop(k, R, TOP, TOP - 1.2, 16, { rail: true }), roofPlant(k, 4716, -838, TOP - 1.2, 9, 8, 4.4, 0.1, 7);
  // slats laid over its roof, as the satellite sees them
  k.detail(() => { for (let i = 0; i < 11; i++) { const t = i / 10, p: V3 = [4710.6 + 0.7 * t, TOP + 1.2, -830.5 - 13 * t], q: V3 = [4725.4 + 2.9 * t, TOP + 1.2, -830 - 13 * t]; k.bar('metal', p, q, 0.5, 0.16, L(rgb(190, 188, 180))); } });
}

/** 소공로 아래 모퉁이 (1969, 15 storeys): white bands round a soft corner, green glass between, boxes of coolers hung on them; to the lane its glass is folded, steel arms before it. */
export function round(k: Kit) {
  const TOP = 52.6, FH = 3.2, Y = 4.6, N = 15, R = rounded([[4697.8, -716.8], [4743.6, -724.3], [4744.9, -720.6], [4741.3, -709], [4699.9, -703.1]], (i) => [0, 1, 2.6, 4, 0][i] ?? 1, 5), band = L(rgb(184, 182, 172), 1.9, 0), gl = rgb(56, 86, 84), r = rng(15);
  for (const [i, f] of k.faces(R).entries()) {
    const w = f.len, lane = f.n[1] > 0.7, n = Math.max(1, Math.round(w / 1.6));
    for (let j = 0; j < N; j++) {
      const y = Y + j * FH;
      if (lane) { // folded glass, each fold with a sill of steel
        const m = Math.max(1, Math.round(w / 3.2)), s = w / m;
        for (let q = 0; q < m; q++) { const A = f.xz(q * s, 0), B = f.xz((q + 0.62) * s, 0.75), C = f.xz((q + 1) * s, 0); for (const [a, b] of [[A, B], [B, C]]) { const g = new Face(k, a, b); glass(g, 0, g.len, y + 0.35, y + FH, 0, { nu: 1, nv: 2, col: shade(gl, 0.9 + 0.3 * r()), line: 0.05, dark: false, use: 0 }), g.rect('metal', 0, g.len, y, y + 0.35, 0.03, STEEL); } }
        k.detail(() => { if (j % 2 && j < 10) for (let q = 0; q < m; q++) f.wire('metal', [[(q + 0.62) * s, y + 0.2, 0.75], [(q + 0.62) * s, y + 0.9, 1.5], [(q + 0.62) * s, y + 1.6, 0.9]], 0.08, STEEL); });
      } else {
        f.rect('metal', 0, w, y, y + 1.5, 0, band), k.quad('metal', f.at(0, y + 1.5, 0), f.at(w, y + 1.5, 0), f.at(w, y + 1.5, -0.2), f.at(0, y + 1.5, -0.2), band), k.quad('metal', f.at(0, y, -0.2), f.at(w, y, -0.2), f.at(w, y, 0), f.at(0, y, 0), band);
        glass(f, 0, w, y + 1.5, y + FH, -0.18, { nu: n, nv: 1, col: shade(gl, 0.85 + 0.3 * r()), line: 0.04, use: 0 });
        if (w > 4 && j < 7 && j % 2 === i % 2) for (let u = 2 + r() * 4; u < w - 1; u += 5 + r() * 7) condenserOf(f, u, y + 0.25, 0.03);
      }
    }
    f.rect('metal', 0, w, Y + N * FH, TOP, 0, band), f.box('metal', 0, w, 3.9, Y, -0.2, 0.2, L(rgb(70, 78, 80)));
    if (w > 6) front(k, f, 0, w, 0, 3.9, Math.round(w / 4.6), 0.5, L(rgb(132, 126, 118), 0.8, 0.8), ['cafe', 'market', 'bakery', 'bank'], 40 + i, { d: -0.35, door: [0, 2, 4, 6], bare: i % 2 ? [1, 3, 5, 7, 9] : [1, 2, 4, 5, 7, 8] }); else f.glass(0, w, 0, 3.9, -0.1, { nu: 1, nv: 2, col: rgb(60, 74, 76), line: 0.05, use: 2 });
    f.rect('stone', 0, w, -3, 0.02, 0.03, L(rgb(132, 126, 118), 0.8, 0.5));
    if (w > 20 && !lane) { f.box('face', w - 9, w - 2, 4.05, 4.5, 0.2, 0.27, { col: rgb(52, 84, 128), aux: [0.15, 1, 0] }), f.letters('sogong_clinic', w - 5.5, 4.13, 0.3, { col: rgb(214, 216, 214), d: 0.27, t: 0.02, day: 0.3, night: 1.3 }), f.letters('sogong_samo', 6.5, TOP - 1.9, 1.1, { col: rgb(70, 78, 84), d: 0.05, t: 0.12, day: 0.05, night: 0.9 }); }
  }
  k.roof('conc', R, TOP, 1.1, 0.3, band), roofTop(k, R, TOP, TOP - 1.1, 41, { rail: true }), roofPlant(k, 4722, -713, TOP - 1.1, 12, 7, 3.8, -0.15, 9);
}

/** 소공로 94 (1985, 20 storeys): bands of brown metal and bronze glass running round its soft corners, a lobby of stone and clear glass. */
export function bronze(k: Kit) {
  const TOP = 73.5, FH = 3.55, Y = 6.2, N = 18, R = rounded([[4854.6, -645.6], [4828.6, -681.2], [4842.4, -691.7], [4846, -691.3], [4846.8, -695.8], [4870.9, -692], [4879.2, -680.2], [4872.9, -660], [4869.5, -660.2], [4868.6, -655.3]], (i) => [3, 3, 2, 0, 1.5, 3, 3, 2, 0, 2][i] ?? 1, 4);
  const br = L(rgb(92, 79, 73), 1.55, 0), gl = rgb(84, 74, 66), stone = L(rgb(140, 124, 114), 0.9, 0.7);
  for (const [i, f] of k.faces(R).entries()) {
    const w = f.len, n = Math.max(1, Math.round(w / 1.55));
    for (let j = 0; j < N; j++) { const y = Y + j * FH; f.rect('metal', 0, w, y, y + 1.75, 0, br), k.quad('metal', f.at(0, y + 1.75, 0), f.at(w, y + 1.75, 0), f.at(w, y + 1.75, -0.16), f.at(0, y + 1.75, -0.16), br), k.quad('metal', f.at(0, y, -0.16), f.at(w, y, -0.16), f.at(w, y, 0), f.at(0, y, 0), br), glass(f, 0, w, y + 1.75, y + FH, -0.15, { nu: n, nv: 1, col: shade(gl, 0.9 + 0.2 * ((j * 3 + i) % 3) / 2), line: 0.035, use: 0 }); k.detail(() => f.box('metal', 0, w, y + 0.83, y + 0.88, 0, 0.03, L(shade(br.col, 0.6)))); }
    f.rect('metal', 0, w, Y + N * FH, TOP, 0, br), f.box('metal', 0, w, 5.2, Y, -0.2, 0.12, L(shade(br.col, 0.8))), f.rect('stone', 0, w, -3.5, 0.03, 0.03, stone);
    if (w > 7) front(k, f, 0, w, 0.03, 5.2, Math.round(w / 5), 0.9, stone, f.n[0] < 0 ? ['lobby', 'lobby', 'cafe'] : ['cafe', 'office'], 60 + i, { d: -1.1, door: [1, 4], bare: [2, 3, 6, 7] }); else f.glass(0, w, 0.03, 5.2, -0.3, { nu: 1, nv: 2, col: rgb(74, 78, 78), line: 0.05, use: 2 });
  }
  k.cap('conc', inset(R, 1), 5.2, L(rgb(90, 84, 78)), true), k.roof('conc', R, TOP, 1.2, 0.35, br), roofTop(k, R, TOP, TOP - 1.2, 94, { rail: true }), roofPlant(k, 4852, -672, TOP - 1.2, 15, 12, 5, 0.95, 11);
  k.box('metal', 4862, TOP + 2.8, -667, 6.4, 0.3, 6.4, 0.95, L(rgb(92, 124, 104)), true); for (const [a, b] of [[-4, -4], [4, -4], [4, 4], [-4, 4]]) k.tube('metal', 4862 + a, -667 + b, 0.14, TOP - 1.2, TOP + 2.8, STEEL, 6);
  const f = line(k, [[4828.6, -681.2], [4854.6, -645.6]])[0], g = f.n[0] < 0 ? f : new Face(k, [4854.6, -645.6], [4828.6, -681.2]);
  g.letters('sogong_saegyeol', g.len / 2, TOP - 3.1, 1.5, { col: rgb(206, 198, 186), d: 0.06, t: 0.16, day: 0.08, night: 1.4 });
  for (const [a, b] of [[4, 11], [15, 22], [30, 38]]) planter(k, g, a, b, 1.4, 2.3, 0, 0.5, stone, 1700 + a);
  void belt, roofKit;
}
