// The rust-red corner house on the steps of 신흥로25길 (docs/districts/itaewon.md 1-4): old brick below, two
// glazed floors between steel bands, a spiral stair outside. Plans and elevations are the architects'.
import { Face, rgb, shade, type Kit, type V2, type V3 } from '../../kit';
import { guest } from '../../indoors';
import { bench, cable, camera, door, grille, meters, notice, number, pipe, planter, pot, sconce, unit } from './extras';
import { DARK, flight, L, sheet, skin } from './parts';
import { chair, inside, storeyOf } from './rooms';

// x east, y south of the glass corner (the plan's north is up); level 0 is the lane at that corner
const M = (x: number, y: number): V2 => [5108.35 + 0.9956 * x - 0.07 * y, 1405.6 + 0.094 * x + 0.9975 * y];
const RUST = L(rgb(66, 40, 31)), RUST2 = L(rgb(50, 30, 24)), BRICK = L(rgb(82, 66, 58)), RED = L(rgb(68, 36, 28)), CLEAR = shade(rgb(255, 170, 96), 0.13);
const SW: V2 = [0.65, 5.75], SE: V2 = [5.2, 5.75], E: V2 = [8.65, 1.3], NE: V2 = [8.8, 0.3], N1: V2 = [6.8, -0.2], N0: V2 = [5.2, -0.2];
const TOP: V2[] = [[0, 0], [0, 4.7], SW, SE, E, NE, N1, N0, [5.2, 0]];
const LOW: V2[] = [[0.65, 0], SW, SE, E, NE, N1, N0, [5.2, 0]];

export function spiralHouse(k: Kit) {
  const face = (a: V2, b: V2) => new Face(k, M(...a), M(...b)), v = (p: V2, h: number): V3 => { const q = M(...p); return [q[0], h, q[1]]; };
  const ring = (r: V2[], out: number): V2[] => {
    const c = r.reduce((s, p) => [s[0] + p[0] / r.length, s[1] + p[1] / r.length], [0, 0]);
    return r.map((p) => { const d = Math.hypot(p[0] - c[0], p[1] - c[1]); return [p[0] + ((p[0] - c[0]) / d) * out, p[1] + ((p[1] - c[1]) / d) * out] as V2; });
  };
  const sides = (r: V2[], f: (g: Face, i: number) => void) => r.forEach((p, i) => f(face(p, r[(i + 1) % r.length]), i));
  const lit = (f: Face, u0: number, u1: number, y0: number, y1: number, d = 0) => {
    f.pane(u0, u1, y0, y1, d - 0.04, 0.16, 1.5);
  };
  const win = (f: Face, h: [number, number, number, number], n = 1, d = 0.14) => {
    lit(f, ...h, -d);
    f.reveal('metal', { u0: h[0], u1: h[1], y0: h[2], y1: h[3] }, d, RUST2);
    k.detail(() => { f.frame({ u0: h[0], u1: h[1], y0: h[2], y1: h[3] }, -d + 0.02, 0.06, 0.06, RUST2, { u: Array.from({ length: n - 1 }, (_, i) => h[0] + ((h[1] - h[0]) * (i + 1)) / n) }); f.box('metal', h[0] - 0.05, h[1] + 0.05, h[2] - 0.05, h[2], -d, 0.06, RUST2, true); });
  };
  type Win = [number, number, number, number];
  const wall = (f: Face, m: 'brick' | 'stone', y0: number, y1: number, hs: Win[], l: ReturnType<typeof L>) => {
    f.wall(m, 0, f.len, y0, y1, hs.map((h) => ({ u0: h[0], u1: h[1], y0: h[2], y1: h[3] })), l);
    for (const h of hs) win(f, h, h[1] - h[0] > 1.6 ? 2 : 1);
  };
  // the two old storeys: painted base, bare brick
  const w0: Record<number, Win[]> = { 0: [[0.7, 2.1, 0.68, 1.6], [3.15, 4.55, 0.68, 1.6]], 7: [[0.5, 1.1, 0.9, 1.5]] };
  const w1: Record<number, Win[]> = { 0: [[0.9, 3, 2.9, 4.08], [3.8, 5.2, 2.9, 4.08]], 2: [[2.1, 2.7, 2.7, 3.3]] };
  sides(LOW, (f, i) => {
    wall(f, 'stone', -1.5, 2.1, w0[i] ?? [], RUST);
    f.box('metal', -0.02, f.len + 0.02, 2.06, 2.13, 0, 0.05, RUST2);
    if (i === 0) k.detail(() => f.wash(0, f.len, 2.05, 1.2, 0.02, shade(CLEAR, 0.5)));
    wall(f, i > 2 ? 'stone' : 'brick', 2.1, 4.15, w1[i] ?? [], i > 2 ? RUST : BRICK);
  });
  // ---- what is in there: a listening bar in the old rooms, a shop on the first glazed floor, a workshop over it (the plans say `retail`)
  const lowP = LOW.map((p) => M(...p)), topP = TOP.map((p) => M(...p)), west = new Face(k, M(0, 0), M(0, 4.7));
  const raw = { floor: rgb(116, 112, 106), wall: rgb(150, 142, 130), ceil: rgb(126, 122, 114) };
  storeyOf(k, lowP, 0.03, 1.95, [0], { floor: rgb(104, 92, 80), wall: rgb(128, 116, 100), ceil: rgb(70, 64, 58), t: 0.2 });
  storeyOf(k, lowP, 2.13, 4.11, [0, 2], { floor: rgb(104, 84, 68), wall: rgb(128, 114, 96), ceil: rgb(74, 68, 62), t: 0.2 });
  storeyOf(k, topP, 4.62, 6.79, [0, 1, 8], raw), storeyOf(k, topP, 7.27, 9.39, [0, 1, 8], raw);
  k.detail(() => {
    const wood = rgb(126, 88, 58), pale = rgb(188, 168, 138);
    for (const [y0, H] of [[4.62, 2.17], [7.27, 2.12]]) { // steel posts and beams of the repair, strips of light hung under them
      const q = inside(k, west, y0, 0), st = rgb(150, 150, 146);
      for (const [u, v] of [[0.45, 0.45], [5.0, 0.55], [5.0, 4.3], [2.6, 6.3]]) q.box(u - 0.09, u + 0.09, 0, H, v - 0.09, v - 0.06, st), q.box(u - 0.09, u + 0.09, 0, H, v + 0.06, v + 0.09, st), q.box(u - 0.015, u + 0.015, 0, H, v - 0.06, v + 0.06, st);
      for (const v of [0.5, 2.6, 4.4]) q.box(0.2, 5.5, H - 0.2, H, v - 0.07, v + 0.07, st);
      for (const u of [1.1, 2.9, 4.4]) q.box(u - 0.03, u + 0.03, H - 0.3, H - 0.25, 0.7, u > 4 ? 3.9 : 6, rgb(255, 236, 204), 2.6);
    }
    { // the shop: rails of clothes, a long table of folded things and bottles, a desk, people
      const q = inside(k, west, 4.62, 0), W = [rgb(96, 44, 36), rgb(190, 180, 162), rgb(60, 66, 74), rgb(132, 116, 92), rgb(40, 40, 44), rgb(150, 92, 62), rgb(108, 116, 100)];
      for (const [u, v0, v1] of [[5.35, 1.3, 3.8], [0.4, 1.3, 2.9]]) { q.box(u - 0.015, u + 0.015, 1.5, 1.53, v0, v1, rgb(34, 32, 32)); for (const v of [v0, v1]) q.box(u - 0.015, u + 0.015, 0, 1.53, v - 0.015, v + 0.015, rgb(34, 32, 32)); for (let v = v0 + 0.08, i = 0; v < v1 - 0.06; v += 0.085, i++) q.box(u - 0.22, u + 0.22, 1.46 - 0.66 - ((i * 7) % 5) * 0.06, 1.46, v, v + 0.055, W[(i * 3 + Math.floor(i / 4)) % 7]); }
      q.box(2.3, 3.5, 0.72, 0.78, 1.5, 3.7, pale); for (const u of [2.36, 3.38]) for (const v of [1.56, 3.58]) q.box(u, u + 0.06, 0, 0.72, v, v + 0.06, rgb(44, 40, 38));
      for (let i = 0; i < 10; i++) q.box(2.38 + (i % 2) * 0.55, 2.8 + (i % 2) * 0.55, 0.78, 0.84 + ((i * 5) % 4) * 0.035, 1.6 + Math.floor(i / 2) * 0.41, 1.9 + Math.floor(i / 2) * 0.41, W[(i * 2) % 7]);
      q.box(1.2, 2.6, 0, 1.0, 5.2, 5.75, wood), q.box(1.15, 2.65, 1.0, 1.05, 5.15, 5.8, rgb(190, 184, 172)), q.box(1.5, 1.85, 1.05, 1.3, 5.45, 5.48, rgb(32, 34, 38));
      q.who(1.9, 6.15, 0), q.who(3.9, 2.4, 1.9), q.who(1.55, 3.2, 4.4);
      { const p = q.at(4.35, 0.12, 0.6); q.box(4.05, 4.65, 0, 0.12, 0.3, 0.9, rgb(190, 186, 178)); guest(k, p[0], p[1], p[2], Math.atan2(west.n[0], west.n[1]), false, W[0], rgb(210, 200, 188), 0.6); }
      for (let i = 0; i < 3; i++) q.box(0.9 + i * 0.5, 1.2 + i * 0.5, 0.0, 0.34 + i * 0.16, 0.45, 0.75, rgb(174, 168, 156)), q.box(0.97 + i * 0.5, 1.13 + i * 0.5, 0.34 + i * 0.16, 0.52 + i * 0.16, 0.52, 0.68, W[i * 2]);
    }
    { // the workshop: a long table under the lamps, stools, shelves with rolls and boxes
      const q = inside(k, west, 7.27, 0);
      q.box(1.7, 2.9, 0.72, 0.77, 1.1, 4.6, wood); for (const v of [1.3, 2.9, 4.35]) q.box(1.8, 2.8, 0, 0.72, v, v + 0.06, rgb(44, 40, 38));
      for (const [u, v, s] of [[1.35, 1.7, 2], [1.35, 2.8, 2], [3.25, 2.1, 3], [3.25, 3.4, 3]]) chair(q, u, v, s, rgb(70, 52, 42)), (u < 2 || v < 3) && q.who(u, v, s === 2 ? -1.57 : 1.57, true);
      for (let i = 0; i < 9; i++) q.box(1.85 + ((i * 5) % 7) * 0.12, 2.1 + ((i * 5) % 7) * 0.12, 0.77, 0.79 + ((i * 3) % 4) * 0.05, 1.2 + i * 0.36, 1.42 + i * 0.36, [rgb(196, 190, 176), rgb(60, 70, 84), rgb(160, 110, 72)][i % 3]);
      for (const y of [0.3, 0.75, 1.2, 1.65]) { q.box(5.1, 5.5, y, y + 0.03, 0.9, 3.9, wood); for (let v = 0.95, i = 0; v < 3.8; v += 0.2, i++) if ((i * 7 + Math.round(y * 9)) % 5) q.box(5.16, 5.44, y + 0.03, y + 0.14 + ((i * 3) % 5) * 0.05, v, v + 0.15, [rgb(188, 176, 154), rgb(104, 76, 56), rgb(74, 84, 86), rgb(156, 84, 60)][(i * 3) % 4]); }
      q.who(4.3, 3.0, 2.4), q.drop(2.3, 1.45, 2.1, 2.12, 0.15), q.drop(2.3, 1.45, 3.6, 2.12, 0.15);
    }
    { // the old rooms: records and a counter behind the lower windows
      const q = inside(k, face([0.65, 0], SW), 2.13, -0.15);
      q.box(0.5, 4.4, 0, 1.0, 2.2, 2.7, rgb(84, 58, 42)), q.box(0.45, 4.45, 1.0, 1.05, 2.15, 2.75, rgb(168, 150, 126));
      for (const y of [1.1, 1.5]) { q.box(0.5, 4.8, y, y + 0.03, 3.7, 3.95, rgb(84, 58, 42)); for (let u = 0.55, i = 0; u < 4.7; u += 0.115, i++) q.box(u, u + 0.08, y + 0.03, y + 0.2 + ((i * 7) % 4) * 0.04, 3.75, 3.85, [rgb(70, 92, 70), rgb(140, 92, 48), rgb(190, 176, 150), rgb(64, 46, 40), rgb(112, 40, 36)][(i * 3) % 5], 0.06); }
      for (let u = 0.9; u < 4.5; u += 0.75) q.box(u - 0.15, u + 0.15, 0.68, 0.72, 1.6, 1.9, rgb(54, 42, 36)), q.box(u - 0.02, u + 0.02, 0, 0.68, 1.73, 1.77, rgb(54, 42, 36)), Math.round(u * 4) % 3 && q.who(u, 1.75, 3.14, true, 0.72);
      q.who(2.2, 3.1), q.who(3.6, 3.15, 0.4);
      for (let u = 1.1; u < 5; u += 1.2) q.drop(u, 1.55, 2.3, 1.98, 0.09, rgb(255, 202, 128), 3);
      const b = inside(k, face([0.65, 0], SW), 0.03, -0.15);
      for (let i = 0; i < 6; i++) b.box(0.3 + i * 0.85, 1.05 + i * 0.85, 0, 1.45 - (i % 3) * 0.25, 2.6, 3, [rgb(122, 92, 62), rgb(150, 126, 92)][i % 2]), b.box(0.36 + i * 0.85, 0.99 + i * 0.85, 0.7, 0.76, 2.55, 2.6, rgb(210, 190, 150));
      b.box(0.8, 4.2, 1.7, 1.76, 1.2, 1.28, rgb(255, 214, 150), 2.4), b.who(2.0, 1.7, 2.6), b.who(3.9, 1.5, 0.4);
    }
  });
  // the bands, a lamp line on top of each
  for (const [a, b] of [[4.12, 4.6], [6.8, 7.25], [9.4, 9.87]]) {
    k.block('stone', ring(TOP, 0.1).map((p) => M(...p)), a, b, RUST, true, L(rgb(120, 112, 104)));
    sides(ring(TOP, 0.11), (f, i) => {
      f.box('metal', -0.03, f.len + 0.03, b - 0.03, b + 0.03, -0.12, 0.04, RUST2);
      if (i < 3 || i > 6) k.detail(() => { f.wash(0, f.len, b - 0.03, a, 0.015, CLEAR); f.box('lamp', 0, f.len, b - 0.042, b - 0.03, 0.005, 0.035, { col: rgb(255, 184, 104) }, true); });
    });
  }
  // the two glazed floors
  for (const s of [0, 1]) {
    const y0 = s ? 7.25 : 4.6, y1 = s ? 9.4 : 6.8, m = s ? 'stone' : 'brick', l = s ? RUST : BRICK;
    sides(TOP, (f, i) => {
      const glaze = (u0: number, u1: number, cuts: number[]) => {
        lit(f, u0, u1, y0, y1);
        k.detail(() => f.frame({ u0, u1, y0, y1 }, 0, 0.05, 0.08, L(rgb(74, 42, 34)), { u: cuts }));
      };
      if (i === 0) glaze(0, f.len, [1.54, 3.16]);
      else if (i === 1) glaze(0, f.len, []);
      else if (i === 2) {
        wall(f, m, y0, y1, [[2.8, 4.05, y0 + 0.02, y1 - 0.05]], l);
        door(k, f, 2.86, 3.98, y0 + 0.02, y1 - 0.1, -0.12, { col: rgb(46, 30, 26), w: 0.05 }), sconce(k, f, 2.5, y0 + 1.75, { h: 0.1, w: 0.05 }), notice(k, f, 3.6, y0 + 1.2, 0.18, 0.25, -0.05);
        k.detail(() => { const q = f.at(4.3, y0 + 1.7, 0.1); k.box('lamp', q[0], q[1], q[2], 0.07, 0.07, 0.07, 0.4, { col: rgb(255, 214, 160) }, true); });
      } else if (i === 3) wall(f, m, y0, y1, s ? [] : [[1.4, 2.2, y0 + 1.1, y1 - 0.05], [3.6, 3.95, y0 + 1.5, y1 - 0.1]], l);
      else if (i === 5) wall(f, 'stone', y0, y1, [[0.9, 1.4, y0 + 1.25, y0 + 1.8]], RUST);
      else if (i === 8) {
        const e = s ? 0.7 : 4.57;
        glaze(e, f.len, s ? [1.8, 3, 4.1] : []);
        if (e > 0) wall(face([5.2, 0], [5.2 - e, 0]), s ? 'stone' : 'brick', y0, y1, s ? [] : [[0.05, 1.1, y0 + 0.02, y1 - 0.02]], s ? RUST : BRICK);
      } else wall(f, 'stone', y0, y1, [], RUST);
    });
  }
  // the roof terrace behind perforated panels
  const P = L(rgb(74, 46, 39)), mesh = (a: V3, b: V3, c: V3, e: V3) => { k.quad('pane', a, b, c, e, { col: [1, 1, 1], aux: [0.26, 0.5, 0] }); k.quad('pane', b, a, e, c, { col: [1, 1, 1], aux: [0.26, 0.5, 0] }); };
  sides(ring(TOP, 0.04), (f, i) => {
    if (f.len < 0.5) return;
    const g0 = i === 2 ? 2.6 : f.len, bay = (u0: number, u1: number) => {
      const n = Math.max(1, Math.round((u1 - u0) / 0.95));
      mesh(f.at(u0, 9.95, 0), f.at(u1, 9.95, 0), f.at(u1, 11.2, 0), f.at(u0, 11.2, 0));
      for (const y of [9.95, 11.2]) f.box('metal', u0, u1, y - 0.025, y + 0.025, -0.03, 0.03, P, true);
      for (let j = 0; j <= n; j++) { const u = Math.min(u1 - 0.02, Math.max(u0 + 0.02, u0 + ((u1 - u0) * j) / n)); f.box('metal', u - 0.02, u + 0.02, 9.87, 11.2, -0.03, 0.03, P, true); }
      k.detail(() => { f.wire('metal', [[u0, 10.9, -0.07], [u1, 10.9, -0.07]], 0.04, P); f.wash(u0, u1, 11.17, 10.7, -0.035, shade(CLEAR, 0.6)); });
    };
    bay(0, g0);
    if (g0 < f.len - 0.8) bay(4.1, f.len);
  });

  k.cap('stone', ring(TOP, -0.12).map((p) => M(...p)), 9.885, L(rgb(132, 130, 124), 0.6, 0.6));
  k.detail(() => { // what stands on it: a bench round the corner, a table, pots, a unit in the blind corner
    bench(k, west, 0.6, 3.6, -0.55, 9.885, rgb(124, 84, 58), 0.45), planter(k, face([5.0, 0], [0.5, 0]), 0.3, 3.6, -0.75, -0.3, 9.885, 0.42, L(rgb(70, 42, 33)), 70, { m: 'metal', r: 0.34 });
    const p = M(2.6, 2.7); k.tube('metal', p[0], p[1], 0.03, 9.885, 10.6, L(DARK), 8), k.tube('metal', p[0], p[1], 0.36, 10.58, 10.62, L(rgb(96, 58, 46)), 16);
    for (const [x, y] of [[1.9, 2.5], [3.2, 3.1]]) { const c = M(x, y); k.tube('conc', c[0], c[1], 0.17, 9.885, 10.32, L(rgb(120, 82, 58)), 12); }
    for (const [x, y, t] of [[0.5, 4.5, 0.9], [7.9, 0.5, 0], [6.9, 0.6, 1.1]]) { const c = M(x, y); pot(k, c[0], 9.885, c[1], 0.22, 0.44, Math.round(x * 90), { col: rgb(112, 66, 50), tall: t, green: 0.38 }); }
  });
  unit(k, face(SE, E), 3.6, 7.6), unit(k, face(SE, E), 3.6, 5.0), pipe(k, face(SE, E), 2.9, -1, 9.4, { col: rgb(74, 46, 38) }), grille(k, face(SE, E), 0.5, 0.9, 8.6, 8.9, 0, rgb(74, 46, 38)), pipe(k, face(NE, N1), 0.35, -1, 9.4, { col: rgb(74, 46, 38) });
  // the steps of cast stone up the north side to the bar's door, their white balustrade
  { const f = face([5.1, 0], [0.65, 0]), g = L(rgb(150, 148, 142), 1.2, 0), a = 4.2, n = 12;
    for (let i = 0; i < n; i++) f.box('stone', a - (i + 1) * 0.27, a - i * 0.27, -1.5, 0.05 + (i + 1) * 0.17, 0.02, 0.85, g, true);
    f.box('stone', 0, a - n * 0.27, -1.5, 2.12, 0.02, 0.95, g, true);
    const w = L(rgb(178, 176, 168)), lo: V2[] = [[a + 0.1, 0.15], [a - 3.24, 2.25]];
    sheet(k, f, 'conc', [[lo[1][0], lo[1][1] + 0.62], [lo[1][0], lo[1][1] + 0.05], [lo[0][0], lo[0][1]], [lo[0][0], lo[0][1] + 0.57]], Array.from({ length: 8 }, (_, i) => { const t = (i + 0.7) / 8.4, u = lo[0][0] + (lo[1][0] - lo[0][0]) * t, y = lo[0][1] + (lo[1][1] - lo[0][1]) * t + 0.3; return Array.from({ length: 10 }, (_, j) => [u + Math.cos(j * 0.6283) * 0.13, y + Math.sin(j * 0.6283) * 0.13] as V2); }), w, { d: 0.95, deep: 0.1 });
    k.bar('conc', f.at(a + 0.14, 0.76, 0.9), f.at(lo[1][0] - 0.05, 2.9, 0.9), 0.2, 0.09, w), f.box('conc', a + 0.05, a + 0.25, -1.5, 0.95, 0.8, 1, w, true);
    f.reveal('stone', { u0: 0.12, u1: 0.92, y0: 2.13, y1: 4.02 }, 0, RUST2), f.rect('metal', 0.12, 0.92, 2.13, 4.02, 0.01, L(rgb(58, 34, 28))), door(k, f, 0.16, 0.88, 2.13, 3.98, 0.01, { col: rgb(50, 30, 24), bar: 'knob', mat: false }), sconce(k, f, 1.15, 3.45);
  }
  // the spiral stair: one turn from landing to landing round a post
  const C: V2 = [2.34, 6.83], R = 0.93;
  const path = (r: number): V2[] => {
    const q: V2[] = [[3.4, C[1] - r], [2.9, C[1] - r]];
    for (let i = 0; i <= 10; i++) { const t = -Math.PI / 2 - (i * Math.PI) / 10; q.push([C[0] + r * Math.cos(t), C[1] + r * Math.sin(t)]); }
    q.push([2.9, C[1] + r], [3.4, C[1] + r]);
    return q;
  };
  const out = path(R), inn = path(0.12), n = out.length;
  for (const h of [4.6, 7.25]) {
    const rise = h === 4.6 ? 2.65 : 2.62, y = (i: number) => h + (rise * Math.max(0, i - 0.4)) / (n - 1.4);
    skin(k, 'metal', [out.map((p, i) => v(p, y(i) - 0.32)), out.map((p, i) => v(p, y(i) + 0.14))], RUST2);
    skin(k, 'metal', [out.map((p, i) => v(p, y(i) - 0.32)), inn.map((p, i) => v(p, y(i) - 0.24))], RUST2);
    k.detail(() => {
      const a = out.map((p, i) => v(p, y(i) + 0.14)), b = out.map((p, i) => v(p, y(i) + 1.15));
      for (let i = 0; i + 1 < n; i++) {
        mesh(a[i], a[i + 1], b[i + 1], b[i]);
        k.bar('metal', b[i], b[i + 1], 0.045, 0.045, P);
        k.bar('metal', a[i], a[i + 1], 0.03, 0.03, P);
        const st = 17, s0 = Math.floor((i * st) / (n - 1)), s1 = Math.floor(((i + 1) * st) / (n - 1));
        for (let s = s0; s < s1; s++) {
          const t0 = s / st, t1 = (s + 1) / st, at = (q: V2[], t: number): V2 => { const x = t * (n - 1), j = Math.min(n - 2, Math.floor(x)); return [q[j][0] + (q[j + 1][0] - q[j][0]) * (x - j), q[j][1] + (q[j + 1][1] - q[j][1]) * (x - j)]; };
          const hh = h + (rise * (s + 1)) / 18;
          k.quad('metal', v(at(inn, t0), hh), v(at(out, t0), hh), v(at(out, t1), hh), v(at(inn, t1), hh), RUST);
          k.quad('metal', v(at(inn, t0), hh - rise / 18), v(at(out, t0), hh - rise / 18), v(at(out, t0), hh), v(at(inn, t0), hh), RUST2);
        }
      }
      for (const i of [0, 4, 7, 10, n - 1]) k.bar('metal', a[i], b[i], 0.035, 0.035, P);
    });
    // the landing it reaches, white underneath
    const g = h + rise, tri: V2[] = [[3.38, 5.75], [3.38, 7.78], [3.75, 7.78], [5.3, 5.8]];
    k.block('metal', tri.map((p) => M(...p)), g - 0.34, g, RUST2, true, RUST);
    k.cap('stone', tri.map((p) => M(p[0] + (4 - p[0]) * 0.12, p[1] + (6.6 - p[1]) * 0.12)), g - 0.35, L(rgb(206, 200, 188)), true);
    k.detail(() => {
      const e = face([3.75, 7.78], [5.3, 5.8]);
      mesh(e.at(0, g, 0), e.at(e.len, g, 0), e.at(e.len, g + 1.2, 0), e.at(0, g + 1.2, 0));
      for (const u of [0.03, e.len / 2, e.len - 0.03]) e.box('metal', u - 0.02, u + 0.02, g, g + 1.2, -0.03, 0.03, P, true);
      e.wire('metal', [[0, g + 1.2, 0], [e.len, g + 1.2, 0]], 0.05, P);
      const q = M(4.1, 6.6);
      k.box('lamp', q[0], g - 0.37, q[1], 0.08, 0.03, 0.08, 0, { col: rgb(255, 230, 190) }, true);
    });
  }
  k.bar('metal', v(C, 3), v(C, 10.9), 0.13, 0.13, P);
  for (const [x, y, t] of [[2.2, 7.6, 0], [2.15, 6.05, 0.6]]) { const q = M(x, y); pot(k, q[0], 4.6, q[1], 0.16, 0.3, Math.round(y * 50), { col: rgb(104, 62, 50), tall: t, green: 0.28 }); }
  cable(k, v([8.7, 0.4], 9.2), v([9.4, -3.5], 7.6), 0.5), cable(k, v([8.7, 0.5], 9.1), v([9.6, -3.4], 7.3), 0.6);
  // the brick block under it with the shop's door, and the red steps up beside it
  const D = face([1.9, 5.75], [1.9, 7.9]);
  D.wall('brick', 0, D.len, -1.5, 4.6, [{ u0: 0, u1: 0.85, y0: 1.95, y1: 3.95 }], BRICK);
  { const q = inside(k, D, 1.95, -0.12); q.flat(0, 0.85, 0, 2, 1.6, rgb(168, 138, 92), 0.1), q.box(0, 0.85, -0.02, 0, 0, 1.6, rgb(120, 76, 60)), q.box(0, 0.85, 2, 2.02, 0, 1.6, rgb(90, 80, 70)), q.box(0.2, 0.65, 1.0, 1.5, 1.54, 1.58, rgb(70, 60, 54)), q.box(0.1, 0.75, 1.96, 1.98, 0.5, 0.6, rgb(255, 214, 150), 2.4); }
  lit(D, 0, 0.85, 1.95, 3.95, -0.1), door(k, D, 0.05, 0.8, 1.97, 3.9, -0.1, { col: rgb(46, 28, 23), mat: false });
  D.box('metal', -0.05, 1.05, 4, 4.12, 0, 0.6, RUST2);
  face([1.9, 7.9], [3.1, 7.9]).rect('brick', 0, 1.2, -1.5, 4.6, 0, BRICK);
  k.cap('stone', [[1.9, 5.75], [1.9, 7.9], [3.4, 7.9], [5.2, 5.75]].map((p) => M(...(p as V2))), 4.6, L(rgb(120, 76, 66)));
  k.detail(() => {
    D.frame({ u0: 0, u1: 0.85, y0: 1.95, y1: 3.95 }, -0.08, 0.05, 0.05, RUST2);
    const q = D.at(1.12, 3.5, 0.1);
    k.box('lamp', q[0], q[1], q[2], 0.08, 0.08, 0.08, 0.4, { col: rgb(255, 214, 160) }, true);
  });
  // (the steps climb from the public stair, at 3.1, to the landing)
  const S = face([2.45, 9.1], [3.9, 7.25]);
  for (let i = 0; i < 9; i++) S.box('stone', (i * S.len) / 9, S.len, i ? 3.07 + i * 0.17 : -1.5, 3.07 + (i + 1) * 0.17, -0.95, 0, L(rgb(84, 48, 41)), true);
  for (const d of [0.02, -1.05]) sheet(k, S, 'metal', [[-0.1, 3], [0.4, 3], [S.len, 4.5], [S.len, 5.6], [0, 4.1], [-0.1, 4.1]], [], RUST2, { d });
  S.wire('metal', [[0.1, 4.0, 0.1], [S.len - 0.1, 5.5, 0.1]], 0.04, RUST2);
  S.box('stone', -0.015, S.len, -1.5, 3.1, -1.04, 0.012, RED, true);
  const B = face([1.25, 6.9], [2.2, 8.5]);
  B.box('brick', 0, B.len, -1.5, 3.65, -0.25, 0, RED, true);
  k.detail(() => B.wash(0, B.len, 3.6, 2.8, 0.015, shade(CLEAR, 0.7)));
  k.cap('stone', [[0.65, 5.75], [0.65, 5.9], [1.3, 6.95], [1.95, 6.9], [1.95, 5.75]].map((p) => M(...(p as V2))), 1.95, L(rgb(120, 76, 66)));
  face([0.65, 5.85], [1.3, 6.95]).rect('stone', 0, 1.28, -1.5, 1.95, 0, RED);
  // the stepped wall before the sunk windows and its lamp post
  const W = face([-0.45, -0.15], [-0.45, 5.2]);
  for (const [a, b, h] of [[0.4, 2.9, 0.95], [2.9, 4.3, 1.3], [4.3, W.len, 1.65]]) W.box('stone', a, b, -1.5, h, -0.2, 0, RED, true);
  W.box('brick', 0, 0.45, -1.5, 1.35, -0.42, 0.03, RED, true);
  for (const [a, b, h] of [[0.4, 2.9, 0.95], [2.9, 4.3, 1.3], [4.3, W.len, 1.65]]) W.box('stone', a - 0.02, b + 0.02, h, h + 0.05, -0.23, 0.03, RUST2, true);
  k.quad('stone', W.at(0.3, 0.02, -0.2), W.at(W.len, 0.02, -0.2), W.at(W.len, 0.02, -1.1), W.at(0.3, 0.02, -1.1), L(rgb(84, 48, 41), 0.3, 0.3));
  for (const [u, i] of [[3.2, 1], [3.9, 2], [1.4, 3]]) { const q = W.xz(u, -0.6); pot(k, q[0], 0.02, q[1], 0.17, 0.34, 40 + i, { col: rgb(104, 62, 50), green: 0.3 }); }
  number(k, W, 0.72, 0.55, 0.01), camera(k, face([0.65, 0], SW), 5.3, 3.85, 0, -0.8), meters(k, face([0.65, 0], SW), 2.45, 0.35, 2);
  W.box('stone', -0.04, 0.49, 1.35, 1.43, -0.46, 0.07, RUST2, true);
  k.detail(() => {
    for (const y of [0.85, 1.15]) { const q = W.at(0.22, y, 0.1); k.box('lamp', q[0], q[1], q[2], 0.08, 0.08, 0.08, 0.3, { col: rgb(255, 222, 172) }, true); }
    // the gas pipe up the corner
    const F = face([0.65, 0], SW), pipe = L(rgb(120, 58, 46));
    F.wire('metal', [[4.4, 1.7, 0.09], [4.4, 2.35, 0.09], [5.5, 2.35, 0.09], [5.5, 4.05, 0.09]], 0.045, pipe);
    D.wire('metal', [[0, 4.02, 0.09], [1.6, 4.02, 0.09], [1.6, 3.5, 0.09]], 0.045, pipe);
    D.box('metal', 1.35, 1.85, 3.1, 3.5, 0.02, 0.22, L(DARK));
    D.box('metal', 1.08, 1.2, 3.0, 3.18, 0, 0.03, L(rgb(150, 152, 152)));
  });
}
