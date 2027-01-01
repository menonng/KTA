// What one sees of the store's inside through the glass of its roof, its ends and its doors: the two long halls with their white
// balconies, the garden on the fifth floor with its arbours and the café in a cage of white hoops, and the round pools into which
// water falls 12 m from the third floor.
import { guest } from '../../indoors';
import { Face, rgb, rng, type Kit, type Look, type RGB, type V2, type V3 } from '../../kit';
import { tree } from '../itaewon/extras';
import { escalator } from '../seoulstn/station';
import { both, plan, q3 } from './storeparts';
import { C0, C1, V1, W0, W1, X0, X1 } from './storeplan';

const FL = [8, 14.5, 21, 27.5], BAL = rgb(218, 216, 210), STONE = rgb(196, 184, 166), WOOD = rgb(170, 128, 88);
const lit = (c: RGB, deep = 0.9, glow = 0.34): Look => ({ col: c, aux: [glow, deep, 1] });
/** A rounded hole in the floors. */
const hole = (u0: number, u1: number, v0: number, v1: number, r: number, n = 3): V2[] => ([[u1 - r, v1 - r, 0], [u0 + r, v1 - r, 1], [u0 + r, v0 + r, 2], [u1 - r, v0 + r, 3]] as const).flatMap(([a, b, q]) => Array.from({ length: n + 1 }, (_, i) => { const w = ((q + i / n) * Math.PI) / 2; return [a + r * Math.cos(w), b + r * Math.sin(w)] as V2; }));

export function storeInside(k: Kit) {
  const p = plan(k), R = rng(77), M = (r: V2[]) => r.map(([u, v]) => p.xz(u, v)), yaw = p.yaw;
  // four long openings beside the island and the great one of the waterfall
  const side: V2[][] = [hole(31, 40.5, -8, 34, 3.5), hole(31, 40.5, 41, 80, 3.5), hole(66.5, 76, -8, 34, 3.5), hole(66.5, 76, 41, 80, 3.5)];
  const fall = (i: number): V2[] => { const e = [0, 2, 1, -1.5][i]; return [[33, 88], [36, 84 + e], [44, 84 + e], [49, 88 + e], [53.5, 90 + e], [58, 88 + e], [63, 84 + e], [71, 84 + e], [74, 88], [74, 112], [71, 115], [36, 115], [33, 112]]; };
  const all: V2[] = [[W1, C0], [X0, C0], [X0, C1], [W1, C1]];
  k.cap('inn', M([[W1, C0 - 11.5], [X0, C0 - 11.5], [X0, V1 - 4.3], [W1, V1 - 4.3]]), 0.06, lit(rgb(202, 194, 182), 1.2, 0.32));
  k.detail(() => { for (let i = 0; i < 56; i++) { const u = 31 + R() * 45, v = -14 + R() * 144, w = 0.5 + R() * 0.5, l = 1.5 + R() * 2.5, c = p.p(u, 0.07, v); k.cap('inn', [p.xz(u - w, v - l), p.xz(u + w, v - l), p.xz(u + w, v + l), p.xz(u - w, v + l)], c[1], lit([rgb(168, 148, 126), rgb(206, 198, 184), rgb(150, 132, 114)][i % 3], 1.2, 0.1)); } });
  FL.forEach((y, i) => {
    const H = [...side, fall(i)].map(M), top = i === 3;
    k.cap('inn', M(all), y, lit(top ? rgb(188, 176, 164) : rgb(202, 194, 182), top ? 0.7 : 1.2, top ? 0.22 : 0.32), false, H);
    k.cap('inn', M(all), y - 0.9, lit(rgb(222, 220, 214), 2.4, 0.2), true, H);
    for (const r of H) {
      const A = new Face(k, r[0], r[1]), mid = r.reduce((q, c) => [q[0] + c[0] / r.length, q[1] + c[1] / r.length] as V2, [0, 0] as V2), inw = A.n[0] * (mid[0] - r[0][0]) + A.n[1] * (mid[1] - r[0][1]) > 0, L = inw ? r : [...r].reverse();
      L.forEach((a, j) => {
        const b = L[(j + 1) % L.length], f = new Face(k, a, b);
        // the white band of each floor bulges a little over the hall; glass and a rail of brass on it
        f.rect('inn', -0.1, f.len + 0.1, y - 1, y + 0.35, 0.35, lit(BAL, 0.8, 0.5)), q3(k, 'inn', f.at(0, y + 0.35, 0.35), f.at(f.len, y + 0.35, 0.35), f.at(f.len, y + 0.35, 0), f.at(0, y + 0.35, 0), [0, 1, 0], lit(BAL, 0.5)), q3(k, 'inn', f.at(0, y - 1, 0), f.at(f.len, y - 1, 0), f.at(f.len, y - 1, 0.35), f.at(0, y - 1, 0.35), [0, -1, 0], lit(BAL, 2, 0.1));
        k.detail(() => { both(k, 'pane', f.at(0, y + 0.35, 0.15), f.at(f.len, y + 0.35, 0.15), f.at(f.len, y + 1.15, 0.15), f.at(0, y + 1.15, 0.15), { col: [1, 1, 1], aux: [0.1, 1, 0] }), k.bar('inn', f.at(0, y + 1.18, 0.15), f.at(f.len, y + 1.18, 0.15), 0.07, 0.06, lit(rgb(190, 150, 104), 0.8)); });
      });
    }
  });
  // the wings' walls along the court, floor by floor: fronts with lit goods, white pleated panels over the garden
  for (const [u, f] of [[W1, p.face(W1, C1, W1, C0)], [X0, p.face(X0, C0, X0, C1)]] as const) {
    const g = (f.n[0] * p.t[0] + f.n[1] * p.t[1]) * (u === W1 ? 1 : -1) > 0 ? f : u === W1 ? p.face(W1, C0, W1, C1) : p.face(X0, C1, X0, C0), w = g.len;
    g.rect('inn', 0, w, 33.2, 44.9, 0.02, lit(rgb(218, 218, 214), 0.9, 0.34));
    k.detail(() => { for (let q = 0.5; q < w; q += 1) g.box('inn', q - 0.09, q + 0.09, 34, 44.6, 0.02, 0.16, lit(rgb(226, 228, 226), 0.8, 0.36)); for (let q = 9; q < w; q += 21) g.box('inn', q - 1, q + 1, 35, 42, 0.2, 0.26, lit([rgb(52, 74, 104), rgb(120, 92, 70), rgb(70, 92, 84)][Math.floor(q / 21) % 3], 0.9, 0.2)), g.box('inn', q + 5, q + 8, 38, 40.5, 0.02, 0.1, lit(rgb(96, 116, 126), 2)); });
    for (const [j, y] of [0.06, ...FL].entries()) {
      const top = (FL[j] ?? 33.2) - 0.9;
      for (const [e0, e1, h] of j ? [[0, w, y]] : [[0, 58, y], [78, w, y], [58, 78, 6.6]]) g.rect('inn', e0, e1, h, top, 0.03, lit(rgb(186, 176, 162), 3.5, 0.2));
      // (the ways in from the streets cut through the ground floor's)
      for (let q = 1.5, n = 0; q < w - 7; q += 9.1, n++) { if (!j && q + 7.4 > 58 && q < 78) continue; const c = [rgb(226, 204, 166), rgb(206, 210, 212), rgb(178, 150, 120), rgb(222, 212, 196), rgb(120, 128, 138)][(n * 3 + j) % 5]; g.rect('inn', q, q + 7.4, y + 0.1, y + 3.7, 0.06, lit(c, 3, 0.5)); k.detail(() => { g.box('inn', q, q + 7.4, y + 3.7, y + 4.5, 0.05, 0.3, lit(rgb(40, 42, 46), 3)); for (const e of [0, 3.7, 7.4]) g.box('inn', q + e - 0.05, q + e + 0.05, y, y + 3.7, 0.05, 0.16, lit(rgb(58, 56, 54), 3)); for (let e = 0; e < 3; e++) g.box('inn', q + 0.5 + e * 2.3, q + 1.9 + e * 2.3, y + 0.2, y + 0.9 + 0.8 * R(), 0.1, 0.45, lit(rgb(120 + R() * 60, 112 + R() * 56, 104 + R() * 56), 3, 0.15)); }); }
    }
    // a gallery over the garden with plants along it
    const gal = 2.6; g.box('inn', 0, w, 32.3, 33.3, 0.05, gal, lit(BAL, 0.9, 0.2), true); k.detail(() => { k.bar('inn', g.at(0, 34.4, gal - 0.1), g.at(w, 34.4, gal - 0.1), 0.06, 0.06, lit(rgb(120, 130, 132), 1)); for (let q = 1.4; q < w; q += 2.6) { const c = g.at(q, 33.3, gal - 0.5); k.box('inn', c[0], c[1], c[2], 0.3, 0.42, 0.3, yaw, lit(rgb(170, 128, 104), 1)), k.shrub(c[0], c[1] + 0.35, c[2], 0.55, 4000 + Math.round(q * 9) + u); } });
  }
  // columns of the island
  for (const u of [44, 63]) for (let v = -6; v < 84; v += 14.6) { const q = p.xz(u, v); k.box('inn', q[0], 0.06, q[1], 0.55, 27, 0.55, yaw, lit(rgb(190, 186, 178), 2, 0.1)); }
  // ---- the garden: lawns, trees in them, arbours of blue-grey steel, tables, lamps (d00 of the doc's list)
  const Y = 27.5, lawn = (q: V2[]) => k.cap('inn', M(q), Y + 0.1, { col: rgb(82, 104, 56), aux: [0.3, 0.5, 1] });
  lawn([[44, 77], [63, 77], [62.6, 81.4], [58, 85.4], [53.5, 87.3], [49, 85.4], [44.4, 81.4]]), lawn([[42, 60], [47, 62], [46, 74], [42, 75]]), lawn([[65, 60], [60, 62], [61, 74], [65, 75]]), lawn([[42, 36], [47, 37], [46, 48], [42, 49]]), lawn([[65, 36], [60, 37], [61, 48], [65, 49]]), lawn([[48, 32], [59, 32], [58, 37], [49, 37]]);
  const spots: V2[] = [[46, 79], [49.5, 82.4], [53, 80], [56.5, 84], [61, 79], [59.4, 81.8], [44, 63], [44.5, 70], [63, 64], [62.6, 71.5], [44, 40], [44, 46], [63, 39], [62.8, 46], [51, 34.5], [56, 34.5], [53.5, 35.5]];
  spots.forEach(([u, v], i) => { const q = p.p(u, Y, v), h = 3.4 + R() * 2.2; if (i % 3) { k.bar('conc', q, [q[0], Y + h * 0.5, q[2]], 0.12, 0.12, { col: rgb(84, 70, 56), aux: [0, 0, 0] }); for (let j = 0; j < 4; j++) k.shrub(q[0], Y + h * (0.2 + j * 0.2), q[2], 1.05 - j * 0.2, 700 + i * 7 + j); } else tree(k, q[0], Y, q[2], h + 1, 800 + i, 1.5); });
  k.detail(() => {
    for (let i = 0; i < 38; i++) { const a = [[45, 62, 77, 82.4], [42, 46.5, 61, 74], [60.5, 65, 61, 74], [42, 46.5, 37, 48], [60.5, 65, 37, 48]][i % 5], q = p.p(a[0] + 0.7 + R() * (a[1] - a[0] - 1.4), Y + 0.08, a[2] + 0.7 + R() * (a[3] - a[2] - 1.4)); k.shrub(q[0], q[1], q[2], 0.35 + R() * 0.3, 1500 + i); }
    const blue = lit(rgb(92, 112, 128), 0.8, 0.12);
    for (const [u, v] of [[47, 66], [60, 66], [48, 75], [59, 75.5], [47.5, 43], [59.5, 43]]) { // arbours: four posts, hoops, a half-round end
      for (const a of [-1.3, 1.3]) for (const b of [-2, 2]) k.bar('inn', p.p(u + a, Y, v + b), p.p(u + a, Y + 2.3, v + b), 0.1, 0.1, blue);
      for (const b of [-2, -1, 0, 1, 2]) for (let i = 0; i < 6; i++) { const c = (w: number): V3 => p.p(u + Math.cos(w) * 1.3, Y + 2.3 + Math.sin(w) * 1.3, v + b); k.bar('inn', c((i * Math.PI) / 6), c(((i + 1) * Math.PI) / 6), 0.07, 0.07, blue); }
      for (const a of [-1.3, 0, 1.3]) k.bar('inn', p.p(u + a, Y + (a ? 2.3 : 3.6), v - 2), p.p(u + a, Y + (a ? 2.3 : 3.6), v + 2), 0.07, 0.07, blue);
      k.box('inn', ...p.p(u, Y, v), 1.2, 0.45, 0.3, yaw, lit(rgb(92, 112, 128), 0.9)), k.shrub(...p.p(u - 0.9, Y + 0.4, v + 1.2), 0.5, 900 + u), k.shrub(...p.p(u + 0.9, Y + 0.4, v - 1.2), 0.45, 930 + u);
    }
    for (let i = 0; i < 12; i++) { const u = 50 + (i % 3) * 3.4, v = 42 + Math.floor(i / 3) * 8.6, c = p.p(u, Y, v); k.tube('inn', c[0], c[2], 0.42, Y + 0.7, Y + 0.74, lit(rgb(64, 84, 78), 0.8), 10), k.tube('inn', c[0], c[2], 0.04, Y, Y + 0.7, lit(rgb(50, 60, 58)), 6); for (const s of [-1, 1]) { const q = p.p(u + s * 0.8, Y, v); k.box('inn', q[0], Y + 0.42, q[2], 0.2, 0.05, 0.2, yaw, lit(rgb(64, 84, 78), 0.8), true); if (i % 4 === 0 && s > 0) guest(k, q[0], Y + 0.46, q[2], yaw + 1.57 - s * 1.57, true, rgb(90 + R() * 90, 84 + R() * 80, 80 + R() * 80), rgb(30, 25, 22), 0.8); } }
    for (const [u, v] of [[52, 72], [56, 50], [51, 58]]) { const c = p.xz(u, v); k.tube('inn', c[0], c[1], 0.05, Y, Y + 3, lit(rgb(44, 48, 50)), 6), k.tube('inn', c[0], c[1], 0.16, Y + 3, Y + 3.35, lit(rgb(255, 240, 210), 1, 1.6), 8); }
    for (let i = 0; i < 6; i++) { const q = p.p(48 + R() * 11, Y, 38 + R() * 38); guest(k, q[0], Y + 0.01, q[2], R() * 6.28, false, rgb(70 + R() * 120, 70 + R() * 100, 74 + R() * 90), rgb(28, 24, 22), 0.8); }
  });
  // the café in its cage of hoops at the towers' end of the garden, its upper deck hung with green
  {
    const u = 53.5, v = 16, a = 9.5, b = 12, cage = lit(rgb(200, 206, 200), 0.7, 0.1);
    k.cap('inn', hole(u - a, u + a, v - b, v + b, 7, 5).map(([x, y]) => p.xz(x, y)), Y + 5, lit(rgb(176, 166, 148), 0.7)), k.ring('inn', hole(u - a, u + a, v - b, v + b, 7, 5).map(([x, y]) => p.xz(x, y)), Y + 4.2, Y + 5.1, lit(rgb(196, 202, 196), 0.8, 0.15));
    k.box('inn', ...p.p(u, Y, v), 4.6, 4.2, 6, yaw, lit(WOOD, 1.6, 0.25)), k.box('inn', ...p.p(u, Y + 5, v), 4, 3, 4.4, yaw, lit(rgb(206, 176, 130), 1, 0.3));
    for (let i = 0; i < 9; i++) { const q = v - b + 1.2 + (i * (2 * b - 2.4)) / 8, pt = (w: number): V3 => p.p(u - Math.cos(w) * a, Y + 6.6 + Math.sin(w) * 5.6, q); for (const s of [-1, 1]) k.bar('inn', p.p(u + s * a, Y, q), p.p(u + s * a, Y + 6.6, q), 0.14, 0.14, cage); for (let j = 0; j < 8; j++) k.bar('inn', pt((j * Math.PI) / 8), pt(((j + 1) * Math.PI) / 8), 0.14, 0.14, cage); }
    k.detail(() => {
      for (const w of [0, 0.79, 1.57, 2.36, 3.14]) k.bar('inn', p.p(u - Math.cos(w) * a, Y + 6.6 + Math.sin(w) * 5.6, v - b + 1.2), p.p(u - Math.cos(w) * a, Y + 6.6 + Math.sin(w) * 5.6, v + b - 1.2), 0.1, 0.1, cage);
      for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1, q = p.p(i < 20 ? u + s * (a + 0.1) : u + (i - 23) * 2.4, Y + 4.5 - R() * 0.4, i < 20 ? v - b + 2 + Math.floor(i / 2) * 2.2 : v + b); k.shrub(q[0], q[1], q[2], 0.7, 1700 + i); }
      for (let i = 0; i < 6; i++) { const s = i % 2 ? 1 : -1, q = p.p(u + s * 7, Y, v - 8 + Math.floor(i / 2) * 4); k.tube('inn', q[0], q[2], 0.45, Y + 0.7, Y + 0.74, lit(rgb(150, 116, 80)), 10), guest(k, ...p.p(u + s * 7.8, Y + 0.45, v - 8 + Math.floor(i / 2) * 4), yaw + (s > 0 ? 3.14 : 0), true, rgb(80 + R() * 100, 74 + R() * 90, 76 + R() * 80), rgb(28, 24, 22), 0.8); }
    });
  }
  // ---- the waterfall: a round pool on the ground, two lobed decks with trees over it, water from the third floor
  {
    const disc = (u: number, v: number, a: number, b: number, n = 26): V2[] => Array.from({ length: n }, (_, i) => { const w = (i / n) * 6.28319, q = 1 + 0.07 * Math.sin(w * 3 + u); return p.xz(u + a * q * Math.cos(w), v + b * q * Math.sin(w)); });
    const basin = (u: number, v: number, a: number, b: number, y: number, h: number, under: boolean) => {
      const o = disc(u, v, a, b), i = disc(u, v, a - 0.9, b - 0.9);
      k.ring('inn', o, y - (under ? 0.7 : 0), y + h, lit(rgb(224, 222, 216), 0.8, 0.2)), k.cap('inn', o, y + h, lit(rgb(228, 226, 220), 0.5, 0.15), false, [i]), k.cap('inn', i, y + h - 0.25, { col: rgb(24, 30, 32), aux: [0.05, 0.6, 1] });
      if (under) k.cap('inn', o, y - 0.7, lit(rgb(206, 202, 194), 2), true);
      k.detail(() => i.forEach((q, j) => { const r = i[(j + 1) % i.length]; k.bar('inn', [q[0], y + h - 0.2, q[1]], [r[0], y + h - 0.2, r[1]], 0.14, 0.05, lit(rgb(255, 226, 170), 1, 1.4)); }));
    };
    basin(56, 104, 9.5, 7, 0.06, 0.55, false), basin(50, 99.5, 7, 4.4, 8.2, 0.9, true), basin(62.5, 107, 5.4, 4.2, 8.2, 0.9, true);
    for (const [u, v] of [[52, 99.6], [63, 107]]) { const q = p.xz(u, v); k.tube('inn', q[0], q[1], 0.7, 0.06, 7.6, lit(rgb(216, 214, 208), 1.2), 14); }
    // green islands in the basins, three slim trees
    for (const [u, v, a, y] of [[49, 99.5, 2.6, 8.9], [63, 107.2, 2, 8.9], [60, 105, 1.8, 0.5], [52.5, 102.5, 1.5, 0.5]] as const) { k.block('inn', disc(u, v, a, a * 0.8, 16), y, y + 0.35, lit(rgb(200, 198, 190), 0.8)), k.cap('inn', disc(u, v, a * 0.9, a * 0.7, 16), y + 0.36, { col: rgb(66, 92, 46), aux: [0.1, 0.6, 1] }); k.detail(() => { for (let i = 0; i < 6; i++) { const w = i * 1.05, q = p.p(u + Math.cos(w) * a * 0.55, y + 0.3, v + Math.sin(w) * a * 0.45); k.shrub(q[0], q[1], q[2], 0.5, 2000 + i + Math.round(u * 3)); } }); }
    tree(k, ...p.p(49, 9.2, 99.5), 6.5, 61, 1.9, 3), tree(k, ...p.p(63, 9.2, 107.2), 5.6, 62, 1.6, 3), tree(k, ...p.p(60, 0.8, 105), 4, 63, 1.2, 2);
    // the fall: a bright curtain in strands from a lip under the third floor's edge into the pool
    const lip = 12.6, bright = (c: number): Look => ({ col: rgb(c, c + 6, c + 8), aux: [0.3, 0.5, 1] });
    for (let i = 0; i < 40; i++) { const w = 0.05 + 0.13 * R(), e = 3.2 + 0.5 * Math.sin(i), z = p.p(66 - (i * 0.55 + 0.6), 0, 90.5 + 1.1 + e * 0.1); both(k, 'inn', [z[0] - p.t[0] * w, 0.7, z[2] - p.t[1] * w], [z[0] + p.t[0] * w, 0.7, z[2] + p.t[1] * w], [z[0] + p.t[0] * w * 0.7, lip, z[2] + p.t[1] * w * 0.7], [z[0] - p.t[0] * w * 0.7, lip, z[2] - p.t[1] * w * 0.7], bright(190 + Math.floor(R() * 40))); }
    k.box('inn', ...p.p(53.5, lip - 0.1, 91.3), 12.9, 0.5, 0.5, yaw, lit(rgb(222, 220, 214), 0.8, 0.25), true);
    const pool = p.rect(40, 67, 90.6, 93.4); k.ring('inn', pool, 0.06, 0.6, lit(rgb(222, 220, 214), 0.9)), k.cap('inn', pool, 0.5, { col: rgb(40, 52, 54), aux: [0.1, 0.6, 1] });
    k.detail(() => { for (let i = 0; i < 40; i++) { const q = p.p(41.5 + R() * 24, 0.55, 91.3 + R() * 0.8); k.box('inn', q[0], q[1], q[2], 0.14, 0.05 + 0.18 * R(), 0.14, R() * 3, bright(214)); } });
    // moving stairs up through the great opening, in green sides
    for (let i = 0; i < 4; i++) { const y = [0.06, ...FL][i], z = FL[i], u = 70.5, a = i % 2 ? 113 : 92, b = i % 2 ? 97 : 108; k.detail(() => escalator(k, p.p(u, y, a), p.p(u, z, b), 1.1)); }
    k.detail(() => { for (let i = 0; i < 7; i++) { const q = p.p(34 + R() * 38, 0.08, i < 6 ? 112 + R() * 17 : 84 + R() * 5); guest(k, q[0], q[1], q[2], R() * 6.28, false, rgb(60 + R() * 130, 60 + R() * 110, 66 + R() * 100), rgb(28, 24, 22), 1); } });
  }
  // the way through from the main doors to the halls, and its walls
  for (const [u0, u1] of [[W0 - 0.5, W1], [X0, X1 + 0.5]]) {
    k.cap('inn', p.rect(u0, u1, 42, 62), 0.05, lit(STONE, 2, 0.16)), k.cap('inn', p.rect(u0, u1, 42, 62), 6.6, lit(rgb(222, 220, 214), 3, 0.25), true);
    for (const v of [42, 62]) { both(k, 'inn', p.p(u0, 0.05, v), p.p(u1, 0.05, v), p.p(u1, 6.6, v), p.p(u0, 6.6, v), lit(rgb(200, 184, 158), 3, 0.3)); k.detail(() => { for (let i = 0; i < 3; i++) { const g = v === 42 ? p.face(u0 + 2 + i * 8, v + 0.05, u0 + 8.4 + i * 8, v + 0.05) : p.face(u0 + 8.4 + i * 8, v - 0.05, u0 + 2 + i * 8, v - 0.05); g.box('inn', 0, g.len, 0.2, 4.2, 0, 0.12, lit([rgb(232, 214, 180), rgb(214, 216, 218), rgb(226, 206, 190)][i], 2, 0.6)), g.box('inn', -0.1, g.len + 0.1, 4.2, 4.9, 0, 0.3, lit(rgb(44, 44, 46), 2)); for (let j = 0; j < 4; j++) g.box('inn', 0.6 + j * 1.5, 1.4 + j * 1.5, 0.2, 1.3, 0.3, 0.8, lit(rgb(190, 186, 178), 2, 0.2)); } }); }
    k.detail(() => { for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) { const q = p.p(u0 + 2.5 + i * 4.2, 6.57, 45.5 + j * 6.5); k.cap('inn', Array.from({ length: 14 }, (_, n) => [q[0] + Math.cos(n * 0.4488) * 1.1, q[2] + Math.sin(n * 0.4488) * 1.1] as V2), q[1], lit(rgb(255, 246, 228), 2, 1.5), true); } for (let i = 0; i < 5; i++) { const q = p.p(u0 + 3 + R() * 21, 0.06, 45 + R() * 14); guest(k, q[0], q[1], q[2], R() * 6.28, false, rgb(60 + R() * 130, 60 + R() * 110, 66 + R() * 100), rgb(28, 24, 22), 2); } });
  }
}
