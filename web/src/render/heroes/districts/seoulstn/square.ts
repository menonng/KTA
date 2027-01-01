// The square before 서울역: the round roof of glass over the subway's stairs, the clock, paving, trees, signs, the taxi islands
// beside it; and the bus station on the long islands in the middle of 한강대로. Plan from the map's platforms (OpenStreetMap) and a
// satellite picture, heights from street photographs (docs/districts/seoulstn.md 8). Everything stands on the land's own height.
import { guest } from '../../indoors';
import { Face, rgb, rng, type Kit, type V2, type V3 } from '../../kit';
import { ashtray, bench, pot, tree } from '../itaewon/extras';
import { landFrom } from './land';
import { BUS_ON, KTX_ON, TAXI_ON } from './pavements';
import { DARK, L, STEEL, every } from './parts';

type Land = (x: number, z: number) => number;
const GRAN = L(rgb(136, 135, 129), 0.6, 0.6), KERB = L(rgb(142, 141, 136), 1, 0), YEL = L(rgb(172, 138, 62), 0.3, 0.3), BLACK = L(rgb(36, 38, 41)), TAR = L(rgb(58, 59, 61)), WHITE = L(rgb(190, 190, 184)), INOX = L(rgb(178, 182, 184)), COATS = [rgb(40, 44, 54), rgb(120, 104, 88), rgb(186, 180, 170), rgb(96, 44, 48), rgb(54, 72, 110)], HAIR = [rgb(26, 22, 21), rgb(44, 33, 28)];

/** Something flat lying on the land `up` over it: a strip from a to b, w wide, cut so that it follows the slope. */
function lay(k: Kit, T: Land, a: V2, b: V2, w: number, up: number, l: ReturnType<typeof L>, m: 'stone' | 'conc' = 'stone', cut = 5) {
  const f = new Face(k, a, b), n = Math.max(1, Math.round(f.len / cut)), h = w / 2, v = Math.max(1, Math.round(w / 10));
  const P = (i: number, j: number): V3 => { const p = f.xz((f.len * i) / n, h - (w * j) / v); return [p[0], T(p[0], p[1]) + up, p[1]]; };
  for (let i = 0; i < n; i++) for (let j = 0; j < v; j++) k.quad(m, P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1), l);
}
/** A raised strip with kerbs, its paving and the yellow line along one side. */
function island(k: Kit, T: Land, a: V2, b: V2, w: number, h = 0.17, l = GRAN, yellow = 0) {
  lay(k, T, a, b, w, h, l);
  const f = new Face(k, a, b), n = Math.max(1, Math.round(f.len / 6));
  for (const s of [1, -1]) for (let i = 0; i < n; i++) {
    const p = f.xz((f.len * i) / n, (s * w) / 2), q = f.xz((f.len * (i + 1)) / n, (s * w) / 2), A: V3 = [p[0], T(...p), p[1]], B: V3 = [q[0], T(...q), q[1]], g = [[A[0], A[1] - 0.2, A[2]], [B[0], B[1] - 0.2, B[2]], [B[0], B[1] + h + 0.01, B[2]], [A[0], A[1] + h + 0.01, A[2]]] as V3[];
    if (s < 0) g.reverse();
    k.quad('stone', g[0], g[1], g[2], g[3], KERB), k.bar('stone', [A[0], A[1] + h - 0.02, A[2]], [B[0], B[1] + h - 0.02, B[2]], 0.22, 0.07, KERB);
  }
  for (const [p, q] of [[f.xz(0, -w / 2), f.xz(0, w / 2)], [f.xz(f.len, w / 2), f.xz(f.len, -w / 2)]]) k.quad('stone', [p[0], T(...p) - 0.2, p[1]], [q[0], T(...q) - 0.2, q[1]], [q[0], T(...q) + h, q[1]], [p[0], T(...p) + h, p[1]], KERB);
  if (yellow) k.detail(() => lay(k, T, f.xz(0.5, yellow * (w / 2 - 0.55)), f.xz(f.len - 0.5, yellow * (w / 2 - 0.55)), 0.3, h + 0.008, YEL));
}
/** Steel rail on posts along a line on the land. */
function fence(k: Kit, T: Land, a: V2, b: V2, up: number, h = 1, l = BLACK, bars = 3) {
  k.detail(() => {
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(d / 2)), P = (i: number, y: number): V3 => { const x = a[0] + ((b[0] - a[0]) * i) / n, z = a[1] + ((b[1] - a[1]) * i) / n; return [x, T(x, z) + up + y, z]; };
    for (let i = 0; i <= n; i++) k.bar('metal', P(i, 0), P(i, h), 0.055, 0.055, l);
    for (let i = 0; i < n; i++) for (let j = 0; j < bars; j++) k.bar('metal', P(i, h - (j * (h - 0.15)) / bars), P(i + 1, h - (j * (h - 0.15)) / bars), j ? 0.03 : 0.06, 0.04, l);
  });
}
/** A street lamp with two arms. */
function lamp(k: Kit, T: Land, x: number, z: number, h: number, arms: number, dir: V2 = [1, 0]) {
  const y = T(x, z), l = L(rgb(122, 126, 128));
  k.tube('metal', x, z, 0.11, y - 0.1, y + h, l, 8);
  k.detail(() => {
    k.tube('metal', x, z, 0.17, y, y + 1.1, l, 8);
    for (let i = 0; i < arms; i++) { const s = i ? -1 : 1, e: V3 = [x + dir[0] * 2.3 * s, y + h + 0.35 + i * 0.3, z + dir[1] * 2.3 * s]; k.bar('metal', [x, y + h - 0.2, z], e, 0.07, 0.07, l), k.bar('metal', e, [e[0] + dir[0] * 0.8 * s, e[1] + 0.08, e[2] + dir[1] * 0.8 * s], 0.3, 0.1, L(rgb(70, 74, 76))), k.bar('lamp', [e[0], e[1] - 0.06, e[2]], [e[0] + dir[0] * 0.7 * s, e[1] + 0.02, e[2] + dir[1] * 0.7 * s], 0.22, 0.04, { col: rgb(255, 236, 200) }); }
  });
}
/** People waiting. */
const wait = (k: Kit, T: Land, p: V2, up: number, yaw: number, i: number) => k.detail(() => guest(k, p[0], T(...p) + up, p[1], yaw, false, COATS[i % 5], HAIR[i % 2], 0.2));

export function square(k: Kit) {
  const T = landFrom(KTX_ON), R = rng(1250), c: V2 = [4077.3, 247.1], y0 = T(...c);
  // pale granite round the round roof, bands of it through the tar of the square, the yellow way for the blind
  for (let z = 236; z < 266; z += 6) lay(k, T, [4066, z + 3], [4093, z + 3], 6, 0.035, GRAN);
  for (const [a, b] of [[[4096, 214], [4096, 266]], [[4084, 213.4], [4100, 213.4]], [[4101.5, 282], [4101.5, 299]]] as [V2, V2][]) lay(k, T, a, b, 0.9, 0.035, L(rgb(112, 108, 100), 0.3, 0.3));
  k.detail(() => { for (const [a, b] of [[[4098, 232], [4098, 276]], [[4098, 274], [4096.3, 274]], [[4098, 232], [4084, 227]]] as [V2, V2][]) lay(k, T, a, b, 0.3, 0.045, YEL); });
  // ---- the round roof: glass on a web of steel, on eight posts
  const top = (r: number) => y0 + 6 - 1.35 * (r / 13) ** 2, N = 32, P = (r: number, i: number, o = 0, n = N): V3 => [c[0] + Math.cos((i / n) * 6.28319) * r, top(r) + o, c[1] + Math.sin((i / n) * 6.28319) * r], RR = [0.01, 3.4, 6.6, 9.8, 13];
  for (let j = 0; j < 4; j++) for (let i = 0; i < N; i++) {
    const g = 0.9 + ((i * 7 + j * 5) % 5) * 0.05, l = { col: [rgb(128, 152, 150)[0] * g, rgb(128, 152, 150)[1] * g, rgb(128, 152, 150)[2] * g] as [number, number, number], aux: [0.02, 0.02, -1] as V3 };
    k.quad('glass', P(RR[j], i), P(RR[j], i + 1), P(RR[j + 1], i + 1), P(RR[j + 1], i), l, [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]]);
    k.quad('metal', P(RR[j + 1], i, -0.05), P(RR[j + 1], i + 1, -0.05), P(RR[j], i + 1, -0.05), P(RR[j], i, -0.05), L(rgb(120, 144, 142), 0, 0));
  }
  for (let i = 0; i < N; i++) k.bar('metal', P(13, i, -0.06), P(13, i + 1, -0.06), 0.16, 0.2, L(rgb(128, 134, 128)));
  const web = L(rgb(118, 124, 112));
  k.detail(() => {
    const low: [number, number, number][] = [[11.3, 16, -0.95], [7.6, 16, -1.1], [4, 8, -1.15]];
    for (const [r, n, o] of low) for (let i = 0; i < n; i++) {
      k.bar('metal', P(r, i, o, n), P(r, i + 1, o, n), 0.07, 0.07, web);
      for (const [q, e] of [[r + 1.9, 0.5], [r + 1.9, -0.5], [r - 1.7, 0.5], [r - 1.7, -0.5]]) k.bar('metal', P(r, i, o, n), P(Math.min(13, q), i + e, -0.1, n), 0.05, 0.05, web);
    }
    for (let i = 0; i < 16; i++) k.bar('metal', P(11.3, i, -0.95, 16), P(7.6, i, -1.1, 16), 0.06, 0.06, web), i % 2 || k.bar('metal', P(7.6, i, -1.1, 16), P(4, i / 2, -1.15, 8), 0.06, 0.06, web);
  });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * 6.28319, x = c[0] + Math.cos(a) * 9.8, z = c[1] + Math.sin(a) * 9.8, y = T(x, z);
    k.tube('metal', x, z, 0.27, y, y + 3, L(rgb(176, 176, 166)), 14), k.box('stone', x, y - 0.3, z, 0.6, 0.68, 0.6, a, L(rgb(132, 126, 118)));
    k.tube('metal', x, z, 0.36, y + 2.95, y + 3.12, L(rgb(120, 122, 112)), 12);
    for (const [r, e] of [[11.3, 0.5], [11.3, -0.5], [7.6, 0.5], [7.6, -0.5]]) k.bar('metal', [x, y + 3.1, z], P(r, i * 2 + e, r > 9 ? -0.95 : -1.1, 16), 0.11, 0.11, web);
    k.detail(() => { for (const s of [-1, 1]) for (const e of [-0.22, 0.22]) { const u = a + 1.57, p = (d: number, h: number): V3 => [x + Math.cos(u) * d - Math.sin(u) * e, y + h, z + Math.sin(u) * d + Math.cos(u) * e]; k.bar('metal', p(s * 0.5, 0.36), p(s * 0.52, 0.8), 0.05, 0.05, INOX), k.bar('metal', p(s * 0.52, 0.8), p(s * 0.3, 0.95), 0.05, 0.05, INOX); } }); // round guards about its foot
  }
  // the rail round the stairs' well on the side of the station, with the bills of the food hall on it, and benches behind
  k.detail(() => {
    const n = 11, A = (i: number): V2 => { const a = 1.25 + (i / n) * 3.3; return [c[0] + Math.cos(a) * 7.4, c[1] + Math.sin(a) * 7.4]; }, B = [rgb(206, 200, 188), rgb(60, 54, 48), rgb(196, 190, 178), rgb(200, 194, 182)];
    for (let i = 0; i < n; i++) { const p = A(i), q = A(i + 1), y = T(...p), f = new Face(k, p, q), b = new Face(k, q, p); for (const g of [f, b]) g.rect('metal', 0, g.len, y + 0.1, y + 0.95, 0.02, L(B[i % 4])), g.rect('metal', g.len * 0.2, g.len * 0.7, y + 0.35, y + 0.6, 0.024, L([rgb(150, 76, 58), rgb(206, 200, 190), rgb(84, 110, 66), rgb(60, 58, 56)][i % 4])); k.bar('metal', [p[0], y + 1.12, p[1]], [q[0], y + 1.12, q[1]], 0.08, 0.06, INOX), k.bar('metal', [p[0], y, p[1]], [p[0], y + 1.12, p[1]], 0.05, 0.05, INOX); }
  });
  // the long blue board hung under the roof
  for (const s of [0, 1]) { const a: V2 = [4084.5, 233.9], b: V2 = [4074.5, 233.1], f = s ? new Face(k, a, b) : new Face(k, b, a); if (!s) f.box('metal', 0, f.len, y0 + 3.55, y0 + 4.45, -0.14, 0, L(rgb(40, 76, 140)), true); else f.rect('face', 0.1, f.len - 0.1, y0 + 3.6, y0 + 4.4, 0.01, { col: rgb(44, 84, 150), aux: [0.15, 0.7, 0] }), f.letters('seoulstn_sq_way', f.len / 2, y0 + 3.85, 0.34, { col: rgb(214, 218, 222), d: 0.02, t: 0.02, day: 0.3, night: 1.1 }); }
  // ---- the clock: a drum of steel on four blue posts
  {
    const x = 4099.6, z = 284.5, y = T(x, z), bl = L(rgb(44, 92, 150)), s = L(rgb(176, 180, 182));
    k.tube('conc', x, z, 0.95, y - 0.3, y + 0.5, L(rgb(140, 138, 132)), 20), k.tube('metal', x, z, 0.62, y + 0.5, y + 2.6, s, 18), k.tube('metal', x, z, 1.05, y + 2.6, y + 2.95, L(rgb(150, 42, 44)), 20), k.tube('metal', x, z, 1.05, y + 2.95, y + 3.3, L(rgb(206, 206, 202)), 20), k.tube('metal', x, z, 1.05, y + 3.3, y + 3.55, L(rgb(36, 48, 88)), 20);
    k.tube('metal', x, z, 0.5, y + 3.55, y + 5.3, L(rgb(124, 84, 66)), 14), k.tube('metal', x, z, 0.86, y + 7.1, y + 10.1, s, 22), k.tube('metal', x, z, 1.12, y + 10.1, y + 10.5, L(rgb(36, 42, 62)), 22), k.tube('metal', x, z, 0.02, y + 10.5, y + 11.4, BLACK, 5);
    for (let i = 0; i < 4; i++) {
      const a = i * 1.5708 + 0.785, u = a - 0.785; k.tube('metal', x + Math.cos(a) * 1.12, z + Math.sin(a) * 1.12, 0.1, y, y + 10.1, bl, 8);
      const t: V2 = [Math.sin(u), -Math.cos(u)], p: V2 = [x + Math.cos(u) * 0.9, z + Math.sin(u) * 0.9], f = new Face(k, [p[0] - t[0] * 0.95, p[1] - t[1] * 0.95], [p[0] + t[0] * 0.95, p[1] + t[1] * 0.95]), ring = (r: number): V2[] => Array.from({ length: 24 }, (_, j) => [0.95 + Math.cos(j * 0.2618) * r, y + 8.8 + Math.sin(j * 0.2618) * r]);
      f.box('face', 0.05, 1.85, y + 5.5, y + 6.9, -0.2, 0.12, { col: rgb(44, 78, 140), aux: [0.15, 0.7, 0] }), f.letters('seoulstn_st_ko', 0.95, y + 5.95, 0.5, { col: rgb(214, 218, 222), d: 0.13, t: 0.03, day: 0.3, night: 1.1 });
      f.plate('metal', ring(0.66), 0, 0.14, L(rgb(70, 74, 78)), L(rgb(70, 74, 78))), f.plate('face', ring(0.58), 0.14, 0.15, { col: rgb(206, 206, 198), aux: [0.1, 0.9, 0] });
      for (let j = 0; j < 12; j++) { const e = j * 0.5236, q = (r: number): V3 => f.at(0.95 + Math.sin(e) * r, y + 8.8 + Math.cos(e) * r, 0.17); k.bar('metal', q(0.47), q(0.55), 0.035, 0.02, BLACK); }
      k.bar('metal', f.at(0.95, y + 8.8, 0.18), f.at(1.15, y + 9.05, 0.18), 0.05, 0.02, BLACK), k.bar('metal', f.at(0.95, y + 8.8, 0.19), f.at(0.9, y + 9.27, 0.19), 0.035, 0.02, BLACK);
    }
  }
  // ---- posts of the subway and the station, lamps with banners
  for (const [x, z, id, col, up] of [[4092.3, 257.6, 'seoulstn_sq_one', rgb(36, 84, 96), 1], [4104.6, 296, 'seoulstn_st_ko', rgb(44, 92, 156), 0]] as const) {
    const y = T(x, z); k.tube('metal', x, z, 0.09, y - 0.1, y + (up ? 1.9 : 0.8), L(rgb(64, 84, 92)), 10);
    for (const s of [1, -1]) { const f = new Face(k, [x - 0.36 * s, z + 0.22], [x + 0.36 * s, z + 0.22 - 0.0]), g = s > 0 ? f : new Face(k, [x + 0.36, z - 0.22], [x - 0.36, z - 0.22]); g.box('face', 0, 0.72, y + (up ? 1.8 : 0.7), y + 4.4, -0.22, 0, { col, aux: [0.12, 0.55, 0] }); if (up) g.box('face', -0.02, 0.74, y + 4.4, y + 5, -0.24, 0.02, { col: rgb(206, 166, 60), aux: [0.2, 0.9, 0] }), g.letters('seoulstn_sq_one', 0.36, y + 3.85, 0.42, { col: rgb(206, 166, 60), d: 0.01, t: 0.02, day: 0.3, night: 1.1 }); g.letters('seoulstn_st_ko', 0.36, y + (up ? 3.2 : 3.6), 0.4, { col: rgb(214, 218, 220), d: 0.01, t: 0.02, down: 1.25, day: 0.3, night: 1.1 }); }
  }
  k.detail(() => {
    for (const [x, z] of [[4088, 219], [4101.8, 262], [4087, 269]] as V2[]) { const y = T(x, z); k.tube('metal', x, z, 0.07, y, y + 5, INOX, 8), k.tube('lamp', x, z, 0.19, y + 5, y + 5.4, { col: rgb(255, 238, 206) }, 10), k.tube('metal', x, z, 0.28, y + 5.4, y + 5.47, INOX, 10); for (const s of [1, -1]) for (const g of [0, 1]) { const a: V2 = [x + s * 0.12, z], b: V2 = [x + s * 0.72, z], f = g ? new Face(k, a, b) : new Face(k, b, a); f.plate('metal', [[0, y + 2.6], [0.3, y + 2.2], [0.6, y + 2.6], [0.6, y + 4.3], [0, y + 4.3]], 0, 0.01, L(rgb(150, 50, 52))); } }
    for (let i = 0; i < 7; i++) pot(k, 4074 + i * 1.9, T(4080, 212.4), 212.4, 0.3, 0.5, 40 + i, { col: rgb(186, 186, 180), tall: 1.1 }); // (thujas in white pots before the old station's wing)
  });
  // ---- towards the taxis: trees in boxes of boards, benches, bins, a board with the way, parcels of people
  const E = new Face(k, [4101.3, 299], [4101.3, 200]);
  for (const [i, z] of [206, 219, 242, 253, 288].entries()) {
    const x = 4101.2, y = T(x, z); tree(k, x, y + 0.5, z, 6.4 + (i % 3) * 0.7, 90 + i, 2.3);
    k.detail(() => { k.box('conc', x, y - 0.1, z, 1, 0.72, 1, 0, L(rgb(92, 70, 54), 0, 0.14)); for (let j = 0; j < 4; j++) k.shrub(x - 0.45 + (j % 2) * 0.9, y + 0.55, z - 0.45 + Math.floor(j / 2) * 0.9, 0.5, 200 + i * 4 + j); });
    bench(k, E, 299 - z + 1.6, 299 - z + 3.8, -0.1, y), ashtray(k, x - 0.2, y, z + 2);
  }
  k.detail(() => {
    const f = new Face(k, [4100.6, 268.6], [4100.6, 266.2]), y = T(4100.6, 267); for (const s of [0, 1]) { const g = s ? new Face(k, f.b, f.a) : f; g.rect('metal', 0, 2.4, y + 0.7, y + 2.3, 0.03, L(rgb(206, 206, 200))), g.rect('face', 0.1, 2.3, y + 0.8, y + 2.2, 0.035, { col: rgb(106, 142, 170), aux: [0.1, 0.6, 0] }), g.rect('metal', 0.5, 1.9, y + 1.1, y + 1.8, 0.04, L(rgb(190, 186, 168))); } for (const u of [0.05, 2.35]) { const p = f.xz(u); k.tube('metal', p[0], p[1], 0.05, y, y + 2.4, INOX, 8); }
    for (let i = 0; i < 12; i++) wait(k, T, [4086 + R() * 13, 216 + R() * 46], 0, R() * 6.3, i);
  });
}

/** A bus or taxi stop's roof: a dark frame, clear glass behind, a seat, a screen. Along a face whose front is the lane. */
function shelter(k: Kit, T: Land, a: V2, b: V2, deep: number, up: number, o: { frost?: boolean; no?: string; name?: string; seed?: number } = {}) {
  const f = new Face(k, a, b), w = f.len, y = Math.max(T(...a), T(...b)) + up, H = 2.75, n = Math.max(3, Math.round(w / 1.5)), fr = o.frost ? INOX : BLACK;
  f.box('metal', -0.25, w + 0.25, y + H, y + H + 0.24, -deep - 0.1, 0.35, fr, true), f.box('metal', 0.1, w - 0.1, y + H + 0.24, y + H + 0.3, -deep + 0.1, 0.1, L(rgb(96, 99, 102)), true);
  for (const u of every(0.08, w - 0.08, 3)) for (const d of [-deep + 0.06, ...(deep > 1.3 ? [-0.1] : [])]) f.box('metal', u - 0.05, u + 0.05, y - 0.15, y + H, d - 0.05, d + 0.05, fr, true);
  f.rect('lamp', 0.3, w - 0.3, y + H - 0.02, y + H + 0.02, 0.36, { col: rgb(214, 224, 236) }), k.quad('lamp', f.at(0.4, y + H - 0.01, -deep * 0.55), f.at(w - 0.4, y + H - 0.01, -deep * 0.55), f.at(w - 0.4, y + H - 0.01, -deep * 0.35), f.at(0.4, y + H - 0.01, -deep * 0.35), { col: rgb(255, 244, 222) });
  const g = new Face(k, f.xz(w, -deep), f.xz(0, -deep)); // (its back)
  for (let i = 0; i < n; i++) { const u = (w * i) / n + 0.06, v = (w * (i + 1)) / n - 0.06; if (o.frost) for (const h of [f.part(0, w, -deep + 0.02), g]) h.rect('face', u, v, y + 0.25, y + H - 0.1, h === g ? 0.02 : 0, { col: [0.33 + (i % 3) * 0.03, 0.38, 0.4], aux: [0.05, 0.32, 0] }); else f.pane(u, v, y + 0.25, y + H - 0.1, -deep + 0.03, 0.22, 1.2); f.box('metal', v + 0.02, v + 0.1, y + 0.15, y + H, -deep - 0.02, -deep + 0.06, fr, true); }
  f.box('metal', 0, w, y + 0.15, y + 0.25, -deep - 0.02, -deep + 0.06, fr, true);
  k.detail(() => {
    for (const u of every(1.8, w - 3.4, Math.max(1, Math.round((w - 5) / 3)))) f.box('conc', u, u + 1.6, y + 0.42, y + 0.47, -deep + 0.15, -deep + 0.52, L(rgb(122, 92, 66)), true), f.box('metal', u + 0.2, u + 0.26, y, y + 0.42, -deep + 0.2, -deep + 0.45, fr, true), f.box('metal', u + 1.34, u + 1.4, y, y + 0.42, -deep + 0.2, -deep + 0.45, fr, true);
    // the screen of arrivals, the map of lines, its bin
    f.box('metal', w - 1.5, w - 0.3, y + 1.75, y + 2.45, -deep + 0.12, -deep + 0.22, BLACK, true), f.rect('face', w - 1.45, w - 0.35, y + 1.8, y + 2.4, -deep + 0.23, { col: rgb(22, 30, 44), aux: [0.4, 0.8, 0] });
    for (let r = 0; r < 5; r++) f.rect('face', w - 1.4, w - 1.15, y + 2.27 - r * 0.11, y + 2.34 - r * 0.11, -deep + 0.235, { col: rgb(90, 160, 110), aux: [0.5, 1, 0] }), f.rect('face', w - 1.05, w - 0.5 - (r % 3) * 0.12, y + 2.27 - r * 0.11, y + 2.34 - r * 0.11, -deep + 0.235, { col: rgb(206, 190, 110), aux: [0.5, 1, 0] });
    f.rect('metal', 0.3, 1.3, y + 0.8, y + 2.1, -deep + 0.09, L(rgb(200, 200, 194))), f.rect('metal', 0.4, 1.2, y + 1.3, y + 2, -deep + 0.095, L(rgb(96, 130, 160)));
    if (o.name) f.letters(o.name as never, w / 2, y + H + 0.05, 0.15, { col: rgb(210, 212, 212), d: 0.36, t: 0.015, day: 0.3, night: 1.1 });
  });
  if (o.no) { // the number of the platform on a dark post at its head
    const p = f.xz(-1.3, -0.3), q = T(...p) + up; k.tube('metal', p[0], p[1], 0.09, q, q + 3.1, BLACK, 8);
    for (let i = 0; i < 4; i++) { const t = i * 1.5708, s: V2 = [Math.cos(t), Math.sin(t)], e = new Face(k, [p[0] - s[0] * 0.24 + s[1] * 0.24, p[1] - s[1] * 0.24 - s[0] * 0.24], [p[0] + s[0] * 0.24 + s[1] * 0.24, p[1] + s[1] * 0.24 - s[0] * 0.24]); e.rect('face', 0, 0.48, q + 2.5, q + 3.7, 0, { col: rgb(30, 32, 36), aux: [0.1, 0.1, 0] }), e.rect('face', 0.02, 0.46, q + 3.7, q + 4.15, 0, { col: rgb(206, 206, 202), aux: [0.1, 0.9, 0] }), i % 2 === 0 && e.letters(o.no as never, 0.24, q + 2.8, 0.52, { col: rgb(214, 216, 216), d: 0.005, t: 0.015, day: 0.3, night: 1.1 }); }
    k.cap('metal', [[p[0] - 0.25, p[1] - 0.25], [p[0] + 0.25, p[1] - 0.25], [p[0] + 0.25, p[1] + 0.25], [p[0] - 0.25, p[1] + 0.25]], q + 4.15, BLACK);
  }
}

/** The three narrow islands where taxis and the buses of platform 3 stop, and the long bed of grass beside the road. */
export function taxiIslands(k: Kit) {
  const T = landFrom(TAXI_ON);
  island(k, T, [4109.15, 275], [4109.15, 250.5], 1.7), island(k, T, [4118.85, 275], [4118.85, 233], 1.7), island(k, T, [4105.2, 232.5], [4105.2, 232], 0.1);
  island(k, T, [4134.4, 274.5], [4133.3, 176], 5.2, 0.16, L(rgb(112, 103, 78)));
  island(k, T, [4125.3, 275], [4125.3, 232.5], 1.9, 0.17, GRAN, -1);
  shelter(k, T, [4109.9, 272], [4109.9, 262], 1.2, 0.17, { no: 'seoulstn_bus_1', name: 'seoulstn_bus_taxi' }), shelter(k, T, [4119.6, 272], [4119.6, 262], 1.2, 0.17, { no: 'seoulstn_bus_2', name: 'seoulstn_bus_taxi' }), shelter(k, T, [4119.6, 252], [4119.6, 242], 1.2, 0.17, { name: 'seoulstn_bus_taxi' });
  shelter(k, T, [4126.15, 272], [4126.15, 260], 1.3, 0.17, { no: 'seoulstn_bus_3', name: 'seoulstn_bus_name' }), shelter(k, T, [4126.15, 250], [4126.15, 238], 1.3, 0.17, { name: 'seoulstn_bus_name' });
  for (const [x, z0, z1] of [[4134.9, 262, 254], [4134.9, 223, 216.5], [4133.6, 207.4, 201]]) shelter(k, T, [x - 1.1, z1], [x - 1.1, z0], 1.5, 0.16, { name: 'seoulstn_bus_name' });
  { const x = 4133.7, z = 194.3, y = T(x, z); k.box('metal', x, y, z, 0.95, 2.5, 2.4, 0, L(rgb(122, 128, 130), 1.2, 0)), k.box('metal', x, y + 2.5, z, 1.05, 0.12, 2.5, 0, BLACK); } // (a grey box of switches)
  k.detail(() => { const y = T(4134.5, 236); k.box('metal', 4134.5, y + 0.2, 236, 0.5, 1.25, 1, 0, L(rgb(108, 114, 116))), k.box('metal', 4134.5, y + 1.45, 236, 0.56, 0.1, 1.06, 0, L(rgb(140, 146, 148))); });
  for (const [a, b] of [[[4131.9, 274], [4130.7, 177]], [[4136.9, 274], [4135.8, 177]]] as [V2, V2][]) for (const [s, e] of [[0, 0.155], [0.2, 0.96]]) fence(k, T, [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s], [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e], 0.16);
  for (const z of [184, 212, 240, 248]) lamp(k, T, 4134.6, z, 9.6, 2);
  // dry grass and low shrubs on the bed
  k.detail(() => { const R = rng(77); for (let i = 0; i < 60; i++) { const z = 179 + R() * 90; if ([258, 219.7, 204.2, 194.3].some((q) => Math.abs(z - q) < 5.5)) continue; k.shrub(4134 - (275 - z) * 0.011 + (R() - 0.5) * 3.6, T(4134, z) + 0.1, z, 0.28 + R() * 0.22, 900 + i); } for (let i = 0; i < 9; i++) wait(k, T, [i < 4 ? 4109.5 : i < 6 ? 4119.3 : 4125.8, 240 + ((i * 11) % 33) + (i < 4 ? 15 : 0)], 0.17, 1.57, i); });
}

/** 서울역버스환승센터: platforms 4 to 7 and the lanes between them. */
export function busStation(k: Kit) {
  const T = landFrom(BUS_ON), R = rng(2009), PL: [string, V2, V2, number, [number, number][], number][] = [
    // (number, from, to, width, where its roofs stand: metres from the south end, which side the buses stop at)
    ['seoulstn_bus_4', [4153.6, 256.5], [4152.9, 160], 2.9, [[16, 30], [39, 53], [62, 76]], 1],
    ['seoulstn_bus_5', [4160.6, 243], [4159.7, 161], 2.9, [[4, 18], [28.5, 42.5], [53, 67]], 1],
    ['seoulstn_bus_6', [4169.3, 243], [4168.3, 160], 3.2, [[4, 18], [28.5, 42.5], [53, 67]], 1],
    ['seoulstn_bus_7', [4189.6, 259.5], [4188.6, 171], 3, [[6, 20], [30.5, 44.5], [55, 69]], -1],
  ];
  // the lanes' tar, with their lines
  for (const [a, b, w] of [[[4157.1, 262], [4156.2, 150], 3.9], [[4164.9, 262], [4164, 150], 5.4], [[4179.5, 262], [4178.6, 150], 16.4]] as [V2, V2, number][]) lay(k, T, a, b, w, 0.03, TAR, 'conc', 10);
  lay(k, T, [4172.5, 277], [4172.5, 262], 41, 0.03, TAR, 'conc', 10), lay(k, T, [4172.3, 150], [4170, 138], 36, 0.03, TAR, 'conc', 10);
  const line = (a: V2, b: V2, w: number, dash = 0, l = WHITE) => k.detail(() => { const f = new Face(k, a, b); if (!dash) return lay(k, T, a, b, w, 0.042, l, 'conc', 10); for (let u = 0; u + dash < f.len; u += dash * 2.6) lay(k, T, f.xz(u), f.xz(u + dash), w, 0.042, l, 'conc', 10); });
  const blue = L(rgb(66, 92, 140));
  for (const [a, b] of [[[4175.6, 262], [4174.7, 150]], [[4182.4, 262], [4181.5, 150]]] as [V2, V2][]) line(a, b, 0.14, 0, blue), line([a[0] + 0.3, a[1]], [b[0] + 0.3, b[1]], 0.14, 3);
  for (const x of [4155.7, 4166.3, 4163]) line([x + 0.2, 258], [x - 0.6, 152], 0.1, 0, blue);
  for (const [no, a, b, w, roofs, side] of PL) {
    island(k, T, a, b, w, 0.18, GRAN, side);
    const f = new Face(k, a, b);
    roofs.forEach(([u, v], i) => {
      // (its front is the side the bus stops at, by its doors: east of 4, 5 and 6, west of 7)
      const d = side > 0 ? w / 2 - 0.75 : -(w / 2 - 0.75), p = f.xz(u, d), q = f.xz(v, d);
      shelter(k, T, side > 0 ? p : q, side > 0 ? q : p, 1.35, 0.18, { frost: true, no: i === 0 || i === 2 ? no : undefined, name: 'seoulstn_bus_name' });
    });
    const e = side > 0 ? -(w / 2 - 0.2) : w / 2 - 0.2;
    for (const [s, t] of [[1, f.len * 0.48], [f.len * 0.52, f.len - 1]]) fence(k, T, f.xz(s, e), f.xz(t, e), 0.18, 1, INOX);
    for (let u = 9; u < f.len; u += 25) { const p = f.xz(u, e * 0.7); lamp(k, T, p[0], p[1], 8.6, 2); }
    for (const [i, u] of [56].entries()) { const p = f.xz(u, e * 0.35); tree(k, p[0], T(...p) + 0.18, p[1], 5.2, 300 + i + Math.round(a[0]), 1.5), k.detail(() => k.box('stone', p[0], T(...p) + 0.16, p[1], 0.55, 0.34, 0.55, 0, L(rgb(128, 124, 116)))); }
    k.detail(() => {
      for (let i = 0; i < 4; i++) { const p = f.xz(roofs[i % 3][0] + 2 + R() * 10, side > 0 ? w / 2 - 0.5 : -(w / 2 - 0.5)); guest(k, p[0], T(...p) + 0.18, p[1], side > 0 ? 1.57 : -1.57, false, COATS[i % 5], HAIR[i % 2], 0.2); }
      for (const s of [0.3, f.len - 0.3]) for (const d of [-w * 0.32, w * 0.32]) { const p = f.xz(s, d); k.tube('metal', p[0], p[1], 0.06, T(...p) + 0.17, T(...p) + 0.95, L(rgb(150, 62, 48)), 8), k.tube('metal', p[0], p[1], 0.063, T(...p) + 0.6, T(...p) + 0.75, WHITE, 8); }
    });
  }
  // the way across all of them at the south end
  k.detail(() => { for (const [x0, x1] of [[4155.3, 4159], [4162.3, 4167.5], [4171.2, 4187.9]]) for (let x = x0 + 0.3; x < x1; x += 0.95) lay(k, T, [x, 247.6], [x, 244], 0.45, 0.045, WHITE, 'conc', 10); });
  // the small island with the high pines south of it, held by its kerb
  const isl = [[4164, 320.5], [4164, 331], [4169, 334.8], [4179.5, 334.6], [4182.8, 331], [4183, 322.4], [4181, 320.6]] as V2[];
  for (const f of k.faces(isl)) for (let i = 0; i < 2; i++) { const g = f.part((f.len * i) / 2, (f.len * (i + 1)) / 2), y = Math.min(T(...g.a), T(...g.b)); g.rect('stone', 0, g.len, y - 0.3, y + 0.3, 0, KERB); }
  k.cap('conc', isl, T(4173, 328) + 0.28, L(rgb(92, 92, 62)));
  for (let i = 0; i < 6; i++) k.pine(4167.5 + (i % 3) * 5.6, T(4173, 328) + 0.2, 324.5 + Math.floor(i / 3) * 6 + (i % 2), 11 + (i % 4) * 1.3, 620 + i);
  void DARK, STEEL;
}
