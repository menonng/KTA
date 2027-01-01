// The big hotel on 서울광장's south side (소공로 119, 1978, its fronts made new in 2010): a slab 87 m high, hollow towards the square, all of it cream
// scoops with a window at the bottom of each; ends of dark brown boards in folds; at its foot belts of glossy green tiles that climb to the
// west, and between two of them a cream screen full of pebble-shaped holes. Photographs of 2025 from the square and the street behind, a satellite
// picture for the roof (docs/districts/sogong.md).
import * as THREE from 'three';
import { Face, rgb, rng, shade, type Kit, type V2, type V3 } from '../../kit';
import { room } from '../../indoors';
import { fitOut } from '../../trades';
import { bollard, condenserOf, door, glass, planter, roofKit } from './street';
import { landFrom } from './land';
import { PLAZA_ON } from './pavements';
import { L, pic } from './timber';

const T = landFrom(PLAZA_ON);
const CREAM = L(rgb(188, 166, 142)), CREAM2 = L(rgb(164, 143, 121)), BROWN = L(rgb(56, 45, 41), 0, 0.4), DARK = L(rgb(36, 34, 34)), GLASS = rgb(54, 58, 62);
const TOP = 86.4, FH = 3.08;
/** The hollow front, left to right from the square: from its east end to its west end. */
const A: V2 = [4676.6, -826.4], B: V2 = [4612.6, -827.6], SAG = 3.4, N = 24;
const arc = (i: number): V2 => { const t = i / N, q = 4 * t * (1 - t) * SAG; return [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t + q]; };
/** How high a belt stands at column i: level, then climbing, then level again. */
const climb = (i: number, y0: number, y1: number, a: number, b: number) => y0 + (y1 - y0) * Math.max(0, Math.min(1, (i - a) / (b - a)));
const START = (i: number) => climb(i, 16.4, 28.6, 11, 21);

export function gwangjang(k: Kit) {
  const R = rng(1978), P = Array.from({ length: N + 1 }, (_, i) => arc(i));
  // ---- the scoops: one side of each cut straight in, the other slanting, a sill falling outwards
  const rows = Math.round((TOP - 2.2 - 16.4) / FH), y0 = TOP - 2.2 - rows * FH;
  for (let i = 0; i < N; i++) {
    const f = new Face(k, P[i], P[i + 1]), w = f.len, gl = w * 0.46, gr = w - 0.1, dp = -0.72;
    for (let j = 0; j < rows; j++) {
      const y = y0 + j * FH, a = y + 0.72, b = y + FH - 0.22;
      if (y < START(i + 0.5) - 1.4) continue;
      f.rect('stone', 0, w, y - 0.22, y + 0.5, 0, CREAM, i * w), k.quad('stone', f.at(0, y + 0.5, 0), f.at(w, y + 0.5, 0), f.at(gr, a, dp), f.at(gl, a, dp), CREAM2);
      k.tri('stone', f.at(0, y + 0.5, 0), f.at(gl, a, dp), f.at(0, b, 0), CREAM2), k.tri('stone', f.at(gl, a, dp), f.at(gl, b, dp), f.at(0, b, 0), CREAM2);
      k.quad('stone', f.at(gr, a, dp), f.at(w, y + 0.5, 0), f.at(w, b, 0), f.at(gr, b, dp), CREAM), k.quad('stone', f.at(gl, b, dp), f.at(gr, b, dp), f.at(w, b, 0), f.at(0, b, 0), CREAM2);
      glass(f, gl, gr, a, b, dp, { nu: 1, nv: 1, col: shade(GLASS, 0.8 + 0.5 * R()), line: 0.03, use: 1 });
    }
    f.box('stone', 0, w, y0 + rows * FH - 0.22, TOP, -0.6, 0.06, CREAM2);
    k.detail(() => f.box('metal', 0, w, TOP, TOP + 0.08, -0.7, 0.14, L(rgb(120, 104, 92))));
    foot(k, f, i);
  }
  screen(k, P), ends(k), back(k), crown(k, P), before(k);
}

/** What lies under the scoops at column i: the recessed lobby, green belts, dark glass between them. */
function foot(k: Kit, f: Face, i: number) {
  const w = f.len, belts: [number, number, number, number, number, number, number][] = [[4.1, 4.7, 13, 18, 2.1, 1.9, 0], [9.4, 10.5, 12, 17, 2.1, 2.1, 1], [14.6, 21.2, 11, 18, 1.8, 1.5, 2], [14.6, 26.8, 15, 21, 1.8, 0.9, 3]];
  for (const [a, b, p, q, h, out, n] of belts) {
    if (n === 3 && i < 15) continue;
    const l = climb(i, a, b, p, q), r = climb(i + 1, a, b, p, q), X = (u: number, y: number, d: number) => f.at(u, y, d);
    pic(k, 'so_green', X(0, l, out), X(w, r, out), X(w, r + h, out), X(0, l + h, out), 0.8, undefined, 0.02);
    if (i === N - 1) pic(k, 'so_green', X(w, r, out), X(w, r, -0.4), X(w, r + h, -0.4), X(w, r + h, out), 0.8, [0, 0.6, 0, 1], 0.02);
    if (!i) pic(k, 'so_green', X(0, l, -0.4), X(0, l, out), X(0, l + h, out), X(0, l + h, -0.4), 0.8, [0, 0.6, 0, 1], 0.02);
    k.quad('metal', X(0, l + h, out), X(w, r + h, out), X(w, r + h, -0.8), X(0, l + h, -0.8), L(rgb(58, 62, 58))), k.quad('metal', X(0, l, -0.8), X(w, r, -0.8), X(w, r, out), X(0, l, out), L(rgb(176, 156, 134)));
    k.detail(() => { for (const e of [l - 0.05, l + h]) k.quad('metal', X(0, e, out + 0.05), X(w, e + r - l, out + 0.05), X(w, e + r - l + 0.07, out + 0.05), X(0, e + 0.07, out + 0.05), L(rgb(150, 132, 112))); });
  }
  const c2 = climb(i + 0.5, 9.4, 10.5, 12, 17), t = Math.min(START(i), START(i + 1)) - 0.2;
  f.glass(0, w, c2 + 2, Math.max(c2 + 2.3, t + 0.6), -0.7, { nu: 2, nv: Math.max(1, Math.round((t - c2 - 2) / 3.4)), col: rgb(38, 42, 46), line: 0.04, use: 2 });
  if (i < 22) {
    // the lobby under the lowest belt, five metres in
    const a = i ? 0 : 0.4, d = -3.2; i % 2 === 0 ? fitOut(k, f, a, w, 0.05, 3.95, d, ['lobby'], 1400 + i) : (room(k, f, a, w, 0.05, 3.95, d - 0.06, 8, { floor: rgb(112, 104, 96), wall: rgb(84, 70, 60), ceil: rgb(60, 54, 50), lamps: 'spots' }), f.pane(a, w, 0.05, 3.95, d, 0.22, 1.3));
    k.quad('conc', f.at(0, 4.05, d - 0.4), f.at(w, 4.05, d - 0.4), f.at(w, 4.05, 0), f.at(0, 4.05, 0), L(rgb(54, 50, 48), 1.2, 0)), k.quad('stone', f.at(0, 0.03, 1.9), f.at(w, 0.03, 1.9), f.at(w, 0.03, d), f.at(0, 0.03, d), L(rgb(96, 92, 88), 0.9, 0.9));
    k.detail(() => {
      f.frame({ u0: a, u1: w, y0: 0.05, y1: 3.95 }, d, 0.05, 0.09, DARK, { u: [(a + w) / 2], y: [2.8] });
      for (const u of [w * 0.3, w * 0.8]) for (const v of [-2.4, -0.9, 0.7]) f.box('lamp', u - 0.07, u + 0.07, 4.0, 4.04, v - 0.07, v + 0.07, { col: rgb(255, 224, 176) }, true);
      if (i === 8 || i === 13) door(k, f, 0.35, 2.25, 0.05, 2.7, d + 0.02, { leaves: 2, col: rgb(150, 124, 86) });
    });
    if (i % 4 === 2) { const p = f.xz(0, -0.6); k.box('stone', p[0], 0, p[1], 0.38, 4.1, 0.38, 0, L(rgb(84, 66, 58), 0.8, 0.8)); }
  } else f.rect('stone', 0, w, -0.5, 4.2, 0.4, L(rgb(112, 92, 82), 1.2, 1.4)), f.rect('stone', 0, w, 4.2, 11, 0.05, CREAM2), f.rect('stone', 0, w, 11, START(i) + 1, 0.05, CREAM);
}

/** The cream screen between the two lower belts: pebbles cut out of it, lit from behind after dark. */
function screen(k: Kit, P: V2[]) {
  const R = rng(119), d = 1.7;
  for (let i = 0; i + 1 < P.length; i += 2) {
    const f = new Face(k, P[i], P[Math.min(N, i + 2)]), w = f.len, lo = climb(i, 4.1, 4.7, 13, 18) + 2.05, hi = climb(i, 9.4, 10.5, 12, 17) + 0.05, hs: V2[][] = [];
    if (i >= 22) { f.rect('stone', 0, w, lo, hi, d, CREAM); continue; }
    for (let q = 0; q < 2; q++) for (let c = 0; c < 4; c++) {
      // (set in a loose honeycomb so that no two touch)
      const u = ((c + 0.5 + (q ? 0.16 : -0.12) + (R() - 0.5) * 0.16) * w) / 4, y = lo + (hi - lo) * (q ? 0.72 : 0.28) + (R() - 0.5) * 0.16, rx = (w / 8) * (0.5 + 0.42 * R()), ry = (hi - lo) * (0.12 + 0.1 * R()), a = (R() - 0.5) * 2.4, s = R() * 6;
      hs.push(Array.from({ length: 10 }, (_, j) => { const t = (j / 10) * 6.28319, r = 1 + 0.16 * Math.sin(2 * t + s), x = Math.cos(t) * rx * r, v = Math.sin(t) * ry * r; return [u + x * Math.cos(a) - v * Math.sin(a) * 0.5, y + x * Math.sin(a) * 0.5 + v * Math.cos(a)] as V2; }));
    }
    const all = [[0, lo], [w, lo], [w, hi], [0, hi]] as V2[], pts = [...all, ...hs.flat()], tri = THREE.ShapeUtils.triangulateShape(all.map(([x, y]) => new THREE.Vector2(x, y)), hs.map((h) => [...h].reverse().map(([x, y]) => new THREE.Vector2(x, y)))), ord = [...all, ...hs.flatMap((h) => [...h].reverse())];
    void pts;
    for (const t of tri) { const [a, b, c] = t.map((n) => ord[n]), up = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0, g = up ? [a, b, c] : [a, c, b]; k.tri('stone', f.at(...g[0], d), f.at(...g[1], d), f.at(...g[2], d), CREAM); }
    k.detail(() => { for (const h of hs) h.forEach((p, j) => { const q = h[(j + 1) % h.length]; k.quad('stone', f.at(...q, d - 0.34), f.at(...p, d - 0.34), f.at(...p, d), f.at(...q, d), CREAM2); }); });
    f.glass(0, w, lo, hi, d - 0.35, { nu: 4, nv: 1, col: rgb(30, 32, 34), line: 0.02, use: 2 });
  }
}

/** The ends: boards of dark brown laid level, in two folds with a deep groove between them. */
function ends(k: Kit) {
  for (const P of [[[4612.6, -827.6], [4606.4, -829.2], [4602.4, -824.6], [4601.2, -825.6], [4597.2, -820.4], [4594.2, -815.9], [4597.2, -804.6], [4626, -803.6]], [[4666, -802.4], [4687, -803.2], [4688.6, -806.6], [4683.5, -813.4], [4682.3, -812.5], [4677.3, -820.2], [4676.6, -826.4]]] as V2[][])
    for (let i = 0; i + 1 < P.length; i++) {
      const f = new Face(k, P[i], P[i + 1]), w = f.len, g = Math.min(T(...P[i]), T(...P[i + 1])) - 0.4, groove = w < 2;
      f.rect('stone', 0, w, g, TOP + 0.6, 0, groove ? L(rgb(40, 31, 29), 0, 0.4) : BROWN);
      if (!groove) k.detail(() => { for (let y = 1; y < 24; y += 0.4) f.box('metal', 0.03, w - 0.03, y, y + 0.045, 0, 0.045, L(rgb(84, 67, 60))); for (const e of [0, w - 0.1]) f.box('metal', e, e + 0.1, 0, TOP + 0.6, -0.02, 0.06, L(rgb(58, 44, 40))); });
    }
}

/** The back towards the lanes: dull brown, a small square window to every room, the kitchens' louvres and doors below. */
function back(k: Kit) {
  const f = new Face(k, [4626, -803.6], [4666, -802.4]), w = f.len, n = 15, s = w / n, R = rng(33), wall = L(rgb(122, 102, 92), s, 3.08);
  for (let j = 0; j < 22; j++) { const y = 14.6 + j * 3.08; for (let i = 0; i < n; i++) { const a = i * s, h = { u0: a + 0.6, u1: a + s - 0.6, y0: y + 0.85, y1: y + 2.45 }; f.rect('stone', a, a + 0.6, y, y + 3.08, 0, wall), f.rect('stone', h.u1, a + s, y, y + 3.08, 0, wall), f.rect('stone', h.u0, h.u1, y, h.y0, 0, wall), f.rect('stone', h.u0, h.u1, h.y1, y + 3.08, 0, wall), glass(f, h.u0, h.u1, h.y0, h.y1, -0.2, { nu: 1, nv: 1, col: shade(rgb(150, 156, 158), 0.6 + 0.5 * R()), line: 0.03, use: 1 }); if (y < 40) k.detail(() => f.reveal('stone', h, 0.2, wall)); } }
  f.rect('stone', 0, w, 14.6 + 22 * 3.08, TOP, 0, wall), f.rect('stone', 0, w, -0.6, 14.6, 0.5, L(rgb(108, 86, 77), 1.6, 0.9)), f.k.quad('stone', f.at(0, 14.6, 0.5), f.at(w, 14.6, 0.5), f.at(w, 14.6, 0), f.at(0, 14.6, 0), wall);
  k.detail(() => { for (let i = 0; i < 6; i++) { const a = 2 + i * 6.3; f.box('metal', a, a + 3.6, 5.2, 7.6, 0.5, 0.56, L(rgb(70, 64, 60), 0, 0.14)), i % 2 ? f.box('metal', a + 0.6, a + 2.9, 0, 2.7, 0.5, 0.57, L(rgb(92, 92, 90), 0, 0.12)) : f.glass(a, a + 3.6, 0.9, 3.4, 0.52, { nu: 3, nv: 1, col: rgb(66, 74, 78), line: 0.04, use: 2 }); condenserOf(f, a + 4.6, 0.2, 0.55); } });
}

/** The roof: plant behind its edge, the square for helicopters in the middle, the hotel's name on both long sides. */
function crown(k: Kit, P: V2[]) {
  const ring: V2[] = [...P, [4606.4, -829.2], [4597.2, -820.4], [4594.2, -815.9], [4597.2, -804.6], [4626, -803.6], [4666, -802.4], [4687, -803.2], [4688.6, -806.6], [4677.3, -820.2]];
  k.cap('conc', ring, TOP - 0.3, L(rgb(122, 120, 114), 3, 3));
  k.box('conc', 4655, TOP - 0.3, -813, 14, 4.2, 6, 0.02, L(rgb(132, 116, 104), 1.5, 1)), k.box('conc', 4611, TOP - 0.3, -814, 7.5, 3.6, 6, 0, L(rgb(118, 102, 92), 1.5, 1)), k.box('metal', 4630, TOP + 3.4, -813.5, 9.4, 0.35, 9, 0.02, L(rgb(62, 112, 84)), true);
  for (const [a, b] of [[-7.5, -7], [7.5, -7], [7.5, 7], [-7.5, 7]]) k.tube('metal', 4630 + a, -813.5 + b, 0.16, TOP - 0.3, TOP + 3.4, L(rgb(168, 170, 170)), 6);
  k.detail(() => { const c = { col: rgb(206, 204, 194), aux: [0.02, 0.1, 0] as V3 }, y = TOP + 3.77; for (const [x, z, a, b] of [[-2, 0, 0.35, 2.6], [2, 0, 0.35, 2.6], [0, 0, 1.8, 0.33], [0, -7.6, 7.8, 0.12], [0, 7.6, 7.8, 0.12], [-7.8, 0, 0.12, 7.6], [7.8, 0, 0.12, 7.6]]) k.cap('face', [[4630 + x - a, -813.5 + z - b], [4630 + x + a, -813.5 + z - b], [4630 + x + a, -813.5 + z + b], [4630 + x - a, -813.5 + z + b]], y, c); });
  roofKit(k, new Face(k, [4670, -806], [4684, -806]), 1, 12, -6, -1, TOP - 0.3, 29, 6);
  const s = new Face(k, [4666, -819.1], [4644, -819.1]); s.letters('sogong_plaza', s.len / 2, TOP + 1.5, 1.7, { col: rgb(206, 196, 180), d: 0.1, t: 0.2, day: 0.08, night: 1.5 });
  const w = new Face(k, [4606.4, -829.2], [4602.4, -824.6]); w.letters('sogong_plaza', w.len / 2, TOP - 4.4, 0.62, { col: rgb(206, 196, 180), d: 0.05, t: 0.1, day: 0.08, night: 1.5, fit: w.len * 0.86 });
}

/** The drive before the lobby: kerbs, posts, low tubs of box. */
function before(k: Kit) {
  const f = new Face(k, [4670, -830.6], [4618, -831.6]);
  for (let u = 3; u < f.len - 3; u += 5.2) { const g = T(...f.xz(u, 0)); planter(k, f, u, u + 2.4, -0.4, 0.3, g, 0.5, L(rgb(84, 80, 76), 1.2, 0), 1500 + Math.round(u), { r: 0.34 }); }
  for (let u = 1; u < f.len; u += 5.2) { const p = f.xz(u + 1.2, 0), g = T(...p); bollard(k, p[0], g, p[1], { r: 0.07 }); }
}
