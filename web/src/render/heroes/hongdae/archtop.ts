// 와우산로 81: the stone building under a round vault, its wing beside it.
import * as THREE from 'three';
import { ball, I, room } from '../indoors';
import { Face, rgb, shade, type Hole, type Kit, type RGB, type V2, type V3 } from '../kit';
import { fitOut } from '../trades';
import { aBoard, awning, BLACK, boardLamp, cables, camera, coffee, condenser, doors, drain, flat, G, gas, inside, L, meters, outTable, rail, sash, spots, STEEL, tub } from './parts';

/**
 * 와우산로 81, pale stone, eight floors under a barrel vault, and its wing whose vault runs the other
 * way, along the street. Measured with its neighbour (tools/photo/folded.py): 14.1 m wide, the crown at
 * 29.9 m, windows every 3.03 m, the great window 8.2 m across with three rings stepping in to it.
 */
export function archTop(k: Kit) {
  const st = rgb(180, 176, 164), S = L(st, 1.2, 0.62), W = L(rgb(196, 194, 186), 1.2, 0), g = 0.77; // (heights were taken from the neighbour's door, 0.77 m lower)
  const f = new Face(k, [-197.7, 623.95], [-193.95, 610.35]), wing = new Face(k, [-196.2, 609.6], [-194.12, 601.6]);
  const len = f.len, c = len / 2, r = c, H = 30.66 - g, spring = H - r, deep = 14.6, N = 28;
  const arc = (q: number, y = spring, n = N, a0 = 0, a1 = Math.PI): V2[] => Array.from({ length: n + 1 }, (_, i) => [c + Math.cos(a0 + ((a1 - a0) * i) / n) * q, y + Math.sin(a0 + ((a1 - a0) * i) / n) * q]);
  const rows = [21.99, 18.96, 15.91, 12.88, 9.83].map((y) => y - g), wh = 1.08, wins: Hole[] = rows.flatMap((y) => [[-3.5, -0.58], [0.6, 3.5]].map(([a, b]) => ({ u0: c + a, u1: c + b, y0: y - wh, y1: y })));
  const wy = 23.33 - g, R0 = 4.12, R = 3.45, base = 8.35 - g;
  // the front over the shops, cut for the windows and the great arch
  const sh = new THREE.Shape([[0, base] as V2, [len, base] as V2, ...arc(r)].map(([x, y]) => new THREE.Vector2(x, y)));
  sh.holes.push(new THREE.Path(arc(R0, wy).reverse().map(([x, y]) => new THREE.Vector2(x, y))));
  for (const h of wins) sh.holes.push(new THREE.Path([[h.u0, h.y0], [h.u1, h.y0], [h.u1, h.y1], [h.u0, h.y1]].map(([x, y]) => new THREE.Vector2(x, y))));
  flat(k, f, 'stone', sh, 0, S);
  // two sashes to a window in white frames; the glass of half of them hung with pale blinds, one light standing open
  wins.forEach((h, i) => sash(f, h, { wall: S, r: 0.2, nu: 2, nv: 1, w: 0.075, sill: L(rgb(150, 147, 137)), frame: rgb(206, 207, 203), col: [rgb(104, 132, 128), rgb(78, 92, 98), rgb(92, 112, 112)][i % 3], open: i === 3 || i === 6 ? i % 2 : undefined }));
  // between each pair a half drum, closed above and rounded off below
  for (const y of rows) {
    const q = Array.from({ length: 11 }, (_, j) => [Math.cos((Math.PI * (10 - j)) / 10) * 0.56, Math.sin((Math.PI * j) / 10) * 0.52] as V2);
    for (let j = 0; j < 10; j++) {
      const nn = (v: V2): V3 => {
        const l = Math.hypot(v[0], v[1]) || 1;
        return [(f.t[0] * v[0] + f.n[0] * v[1]) / l, 0, (f.t[1] * v[0] + f.n[1] * v[1]) / l];
      };
      const a = q[j], b = q[j + 1], y0 = y - 1.45, y1 = y + 0.1, A = f.at(c + a[0], y0, a[1]), B = f.at(c + b[0], y0, b[1]), D = f.at(c + a[0], y1, a[1]), E = f.at(c + b[0], y1, b[1]);
      k.tri('stone', A, B, E, S, undefined, [nn(a), nn(b), nn(b)]);
      k.tri('stone', A, E, D, S, undefined, [nn(a), nn(b), nn(a)]);
      const m = f.at(c, y0 - 0.16, 0);
      k.tri('stone', B, A, m, L(shade(st, 0.72)));
    }
    k.cap('stone', q.map(([a, d]) => f.xz(c + a, d)), y + 0.1, S);
  }
  // the great window: three rings stepping in, dark glass with blue bars, a stone sill between two small lights
  const P = (t: number, q: number, d: number) => f.at(c + Math.cos(t) * q, wy + Math.sin(t) * q, d);
  for (let i = 0; i < N; i++) {
    const a = (Math.PI * i) / N, b = (Math.PI * (i + 1)) / N;
    for (let s = 0; s < 3; s++) {
      const o = R0 - s * 0.223, n = o - 0.223, d0 = -s * 0.15, d1 = d0 - 0.15;
      k.quad('stone', P(a, o, d0), P(b, o, d0), P(b, o, d1), P(a, o, d1), L(shade(st, 0.66)));
      k.quad('stone', P(a, n, d1), P(a, o, d1), P(b, o, d1), P(b, n, d1), L(shade(st, 0.94 - s * 0.05)));
    }
    k.quad('stone', P(a, R, -0.45), P(b, R, -0.45), P(b, R, -0.75), P(a, R, -0.75), L(shade(st, 0.6)));
    k.tri('glass', f.at(c, wy, -0.72), P(a, R, -0.72), P(b, R, -0.72), { col: rgb(52, 66, 80), aux: [-0.001, 0.001, 0] }, [[20, 0], [20 + (Math.cos(a) * R) / 1.12, (Math.sin(a) * R) / 2.9], [20 + (Math.cos(b) * R) / 1.12, (Math.sin(b) * R) / 2.9]]);
  }
  k.cap('stone', [f.xz(c - R0, 0), f.xz(c + R0, 0), f.xz(c + R0, -0.75), f.xz(c - R0, -0.75)], wy, L(shade(st, 0.9)));
  f.box('stone', c - 2.55, c + 2.45, wy, wy + 0.6, -0.7, -0.02, S);
  k.detail(() => {
    const B = L(rgb(58, 84, 120));
    for (const x of [-0.62, 0.5]) f.box('metal', c + x - 0.06, c + x + 0.06, wy + 0.6, wy + Math.sqrt(R * R - x * x) - 0.02, -0.72, -0.62, B);
    f.box('metal', c - 0.62, c + 0.5, wy + 1.62, wy + 1.72, -0.72, -0.62, B);
    f.box('metal', c - 0.62, c + 0.5, wy + 0.6, wy + 0.7, -0.72, -0.62, B);
    for (const [a, b] of [[-3.4, -2.6], [2.5, 3.4]]) f.frame({ u0: c + a, u1: c + b, y0: wy, y1: wy + 0.6 }, -0.68, 0.06, 0.08, B);
    // the two lower lights hang open from their heads, as on most days
    for (const [a, b] of [[-0.62, -0.06], [-0.06, 0.5]]) { const P = (u: number, y: number, d: number) => f.at(c + u, wy + y, d); k.quad('glass', P(a + 0.03, 0.72, -0.3), P(b - 0.03, 0.72, -0.3), P(b - 0.03, 1.6, -0.62), P(a + 0.03, 1.6, -0.62), { col: rgb(70, 92, 112), aux: [0.05, 0.05, -1] }, [[0, 0], [1, 0], [1, 1], [0, 1]]); for (const u of [a + 0.03, b - 0.03]) k.bar('metal', P(u, 0.72, -0.3), P(u, 1.6, -0.62), 0.05, 0.05, B); k.bar('metal', P(a, 0.72, -0.3), P(b, 0.72, -0.3), 0.05, 0.05, B); }
    // streaks where the sill's water runs, a cable brought down the edge of the front
    f.wire('metal', [[0.62, base + 0.3, 0.03], [0.62, 20, 0.03], [0.8, 20.4, 0.03]], 0.02, L(BLACK));
  });
  // its vault runs back over the whole depth
  const A = arc(r), BK = L(rgb(188, 182, 166), 1.2, 0.62);
  const nrm = (i: number): V3 => {
    const t = (Math.PI * i) / N;
    return [f.t[0] * Math.cos(t), Math.sin(t), f.t[1] * Math.cos(t)];
  };
  for (let i = 0; i < N; i++) {
    const a = f.at(A[i][0], A[i][1], 0), b = f.at(A[i][0], A[i][1], -deep), d = f.at(A[i + 1][0], A[i + 1][1], -deep), e = f.at(A[i + 1][0], A[i + 1][1], 0), s0 = (Math.PI * r * i) / N, s1 = (Math.PI * r * (i + 1)) / N;
    k.tri('stone', a, b, d, BK, [[0, s0], [deep, s0], [deep, s1]], [nrm(i), nrm(i), nrm(i + 1)]);
    k.tri('stone', a, d, e, BK, [[0, s0], [deep, s1], [0, s1]], [nrm(i), nrm(i + 1), nrm(i + 1)]);
  }
  const sideN = new Face(k, f.xz(len, 0), f.xz(len, -deep)), sideS = new Face(k, f.xz(0, -deep), f.xz(0, 0)), rear = new Face(k, f.xz(len, -deep), f.xz(0, -deep));
  sideN.rect('stone', 0, deep, -0.5, spring, 0, S);
  sideS.rect('stone', 0, deep, -0.5, spring, 0, S);
  // the back: three small windows a floor to the stairs and the washrooms, pipes, a door to the lane
  { const s = new THREE.Shape([[0, -0.5] as V2, [len, -0.5] as V2, ...arc(r)].map(([x, y]) => new THREE.Vector2(x, y))), hs: Hole[] = [3, 6, 9, 12, 15, 18, 21].flatMap((y) => [2.4, 6.2, 10].map((u, i) => ({ u0: u, u1: u + (i === 1 ? 0.9 : 1.7), y0: y, y1: y + (i === 1 ? 0.7 : 1.15) }))), door: Hole = { u0: 10.2, u1: 11.3, y0: 0, y1: 2.15 };
    for (const h of [...hs, door]) s.holes.push(new THREE.Path([[h.u0, h.y0], [h.u1, h.y0], [h.u1, h.y1], [h.u0, h.y1]].map(([x, y]) => new THREE.Vector2(x, y))));
    flat(k, rear, 'stone', s, 0, BK);
    hs.forEach((h, i) => sash(rear, h, { wall: BK, r: 0.18, nu: i % 3 === 1 ? 1 : 2, col: rgb(84, 98, 100), sill: L(rgb(146, 142, 130)) }));
    rear.reveal('stone', door, 0.2, BK), rear.rect('metal', door.u0, door.u1, 0, 2.15, -0.2, L(rgb(96, 100, 100))), k.detail(() => rear.box('metal', 11.05, 11.1, 0.95, 1.15, -0.2, -0.12, L(STEEL)));
    for (const u of [0.5, 9.2, 13.5]) drain(rear, u, 0, spring - 0.5, 0, rgb(132, 128, 118), 0.055);
    for (const [u, y] of [[4.9, 3], [4.9, 6], [8.3, 9], [4.9, 12], [8.3, 15], [8.3, 18]]) condenser(rear, u, y, 0);
    gas(rear, 12.1, 1.1, 3.6), meters(rear, 7.4, 1.3, 4), cables(rear, 0.6, 13.2, 2.7, 0, 3, 7), camera(rear, 11.7, 2.9); }
  for (const [u, y] of [[12.6, 6], [12.6, 12]]) condenser(sideS, u, y, 0);
  k.detail(() => {
    // seams of the lead over the crown, aerials, and the terracotta pipe laid along its back edge
    for (const [u, d, h] of [[c + 1.6, -5, 3.2], [c - 3.4, -7, 2.4]] as const) {
      const p = f.xz(u, d), y = spring + Math.sqrt(r * r - (u - c) ** 2);
      k.tube('metal', p[0], p[1], 0.03, y - 0.1, y + h, L(rgb(150, 150, 148)), 6), k.box('metal', p[0], y - 0.05, p[1], 0.14, 0.12, 0.14, 0, L(rgb(120, 120, 116)));
      for (let i = 0; i < 5; i++) { const q = y + h - 0.1 - i * 0.16, w = 0.5 - i * 0.05; k.bar('metal', [p[0] - f.t[0] * w, q, p[1] - f.t[1] * w], [p[0] + f.t[0] * w, q, p[1] + f.t[1] * w], 0.016, 0.016, L(rgb(168, 170, 170))); }
    }
    for (let i = 0, o: V3 | null = null; i <= 18; i++) { const t = i / 18, u = 1.2 + t * 8.4, d = -deep + 0.5 + 4.6 * t * t, p = f.at(u, spring + Math.sqrt(r * r - (u - c) ** 2) + 0.06, d); if (o) k.bar('metal', o, p, 0.16, 0.14, L(rgb(132, 78, 58))); o = p; }
  });
  // the shops: a black ribbed band, a glazed second floor, a brown band, an awning over the deck
  const sr = 10.73, y2 = 6.94 - g, y3 = 4.77 - g, y4 = 3.8 - g, IR = L(rgb(66, 64, 64));
  f.box('stone', -0.1, len, base - 0.06, base + 0.2, -0.05, 0.22, W, true);
  f.rect('metal', 0, sr, y2, base - 0.06, 0.1, L(rgb(34, 35, 38)));
  k.detail(() => { for (let u = 0.02; u < sr; u += 0.16) f.box('metal', u, u + 0.085, y2, base - 0.07, 0.1, 0.145, L(rgb(40, 41, 45))); });
  f.box('metal', 0, sr, y2 - 0.08, y2, -0.3, 0.16, L(BLACK), true);
  // second floor: the instruments' showroom, a steel panel, its counter for repairs
  fitOut(k, f, 0.35, 6.5, y3, y2 - 0.08, -0.35, ['music'], 2);
  fitOut(k, f, 7.7, sr - 0.15, y3, y2 - 0.08, -0.35, ['music'], 5);
  f.box('metal', 6.5, 7.7, y3, y2 - 0.08, -0.4, -0.1, L(rgb(92, 84, 78), 1.2, 1.05));
  k.detail(() => {
    const q = inside(k, f, y3, -0.35, 11), C = [rgb(122, 46, 40), rgb(36, 36, 40), rgb(176, 130, 78), rgb(58, 78, 96), rgb(196, 190, 176)];
    // guitars on stands along the glass, loudspeakers in pairs, a drum kit
    for (let i = 0; i < 7; i++) { const u = i < 5 ? 0.85 + i * 0.52 : 8.3 + (i - 5) * 0.55, c = C[i % 5]; f.plate('inn', [[-0.15, 0], [-0.17, 0.14], [-0.1, 0.24], [-0.13, 0.36], [0, 0.42], [0.13, 0.36], [0.1, 0.24], [0.17, 0.14], [0.15, 0]].map(([x, y]) => [u + x, y3 + 0.3 + y] as V2), -1.06, -1.0, q.l(c, 0.7), q.l(shade(c, 0.6), 0.7), 'inn'), q.box(u - 0.022, u + 0.022, 0.66, 1.26, 0.67, 0.7, rgb(84, 58, 40)), q.box(u - 0.04, u + 0.04, 1.26, 1.42, 0.67, 0.7, rgb(40, 34, 30)), q.bar([u - 0.16, 0, 0.55], [u, 0.34, 0.78], 0.02, BLACK), q.bar([u + 0.16, 0, 0.55], [u, 0.34, 0.78], 0.02, BLACK); }
    for (const u of [3.75, 4.35, 9.7]) { q.box(u - 0.2, u + 0.2, 0, 1.15, 0.6, 1.0, rgb(38, 38, 40)); q.dial(u, 0.32, 0.6, 0.15, rgb(78, 80, 84)), q.dial(u, 0.68, 0.6, 0.15, rgb(78, 80, 84)), q.dial(u, 0.98, 0.6, 0.07, rgb(150, 152, 150)); }
    for (const [u, v, r0, h0, h1] of [[5.3, 1.0, 0.28, 0.05, 0.6], [5.75, 1.35, 0.2, 0.3, 0.6], [4.95, 1.4, 0.17, 0.62, 0.8]] as const) { const p = q.at(u, 0, v); k.tube('inn', p[0], p[2], r0, y3 + h0, y3 + h1, q.l(rgb(120, 42, 40), v), 16), k.tube('inn', p[0], p[2], r0 * 0.96, y3 + h1, y3 + h1 + 0.01, q.l(rgb(206, 204, 196), v), 16); }
    for (const [u, v] of [[4.85, 0.85], [6.0, 0.95]] as const) { const p = q.at(u, 0, v); k.tube('inn', p[0], p[2], 0.25, y3 + 1.05, y3 + 1.065, q.l(rgb(176, 146, 76), v), 16), k.bar('inn', p, [p[0], y3 + 1.05, p[2]], 0.02, 0.02, q.l(STEEL, v)); }
    for (const u of [2.4, 4.45, 9.2]) f.box('metal', u - 0.04, u + 0.04, y3, y2 - 0.08, -0.36, -0.24, IR);
    for (const [a, b] of [[0.35, 6.5], [7.7, sr - 0.15]]) f.frame({ u0: a, u1: b, y0: y3, y1: y2 - 0.08 }, -0.37, 0.06, 0.12, IR), f.box('metal', a, b, y3 - 0.02, y3 + 0.03, -0.35, 0.05, L(rgb(140, 138, 132)));
    for (const u of [0.9, 1.6]) f.rect('face', u, u + 0.5, y3 + 0.35, y3 + 0.43, -0.34, G(rgb(190, 192, 188), 0.1, 0.3));
  });
  f.rect('metal', 0, sr, y4, y3, -0.02, L(rgb(76, 62, 56), 2.15, 0));
  f.box('metal', 0, sr, y4 - 0.06, y4, -0.7, 0, L(BLACK), true);
  // ground floor: the café, a flight of two steps up with the deck
  coffee(k, f, [0.35, sr - 0.15, 0.42, y4 - 0.06], -0.7, 31, { deep: 7.5, wall: rgb(132, 104, 84), ceil: rgb(66, 62, 60), people: 0.55 });
  f.pane(0.35, sr - 0.15, 0.42, y4 - 0.06, -0.7, 0.1, 1.15);
  f.box('stone', 0, sr, -0.5, 0.42, -0.75, -0.5, L(rgb(104, 101, 96), 0.6, 0));
  for (const u of [0.12, sr - 0.1]) f.box('stone', u - 0.24, u + 0.24, -0.5, y4, -0.7, 0, W);
  doors(f, 4.62, 6.78, 0.42, 2.6, -0.69, L(rgb(96, 72, 56)));
  k.detail(() => {
    const B = L(rgb(88, 66, 52));
    for (const u of [2.4, 4.6, 6.8, 8.8]) f.box('metal', u - 0.045, u + 0.045, 0.42, y4, -0.72, -0.6, B);
    f.box('metal', 0.35, sr - 0.15, 2.6, 2.68, -0.72, -0.6, B), f.box('metal', 0.35, 4.6, 0.42, 0.52, -0.72, -0.6, B), f.box('metal', 6.8, sr - 0.15, 0.42, 0.52, -0.72, -0.6, B);
    f.box('metal', 1.0, 1.7, 1.15, 1.95, -0.69, -0.67, L(rgb(206, 200, 186))), f.rect('face', 1.06, 1.64, 1.7, 1.85, -0.665, G(rgb(92, 58, 42), 0.02, 0.02));
    for (let i = 0; i < 6; i++) f.rect('metal', 1.08, 1.5 + (i % 3) * 0.05, 1.6 - i * 0.07, 1.625 - i * 0.07, -0.665, L(rgb(96, 90, 84)));
    f.box('metal', 6.95, 7.3, 1.2, 1.45, -0.69, -0.66, L(rgb(60, 62, 64)));
  });
  f.sign('sound', 8.75, 7.6 - g, 0.72, 0.2);
  f.sign('black', 5.6, 4.27 - g, 0.5, 0.05);
  k.detail(() => {
    // a cup beside its name, an orange note before the other; lamps on arms over the brown band
    const disk = (u: number, y: number, q: number, d: number, c: RGB, n = 0.9) => f.plate('face', Array.from({ length: 18 }, (_, i) => [u + Math.cos(i * 0.349) * q, y + Math.sin(i * 0.349) * q] as V2), d, d + 0.05, G(c, 0.1, n), L(shade(c, 0.4)));
    disk(4.35, 4.27 - g, 0.16, 0.05, rgb(206, 202, 192)), disk(4.35, 4.27 - g, 0.1, 0.1, rgb(70, 50, 40), 0.05);
    disk(7.36, 7.5 - g, 0.13, 0.16, rgb(190, 104, 48)), f.box('face', 7.44, 7.49, 7.5 - g, 7.95 - g, 0.16, 0.21, G(rgb(190, 104, 48))), f.box('face', 7.44, 7.68, 7.9 - g, 7.97 - g, 0.16, 0.21, G(rgb(190, 104, 48)));
    for (const u of [3.9, 5.6, 7.3]) boardLamp(f, u, 4.66 - g, 0, 0.5);
  });
  f.wash(3, 8.2, y4 + 0.7, y4, 0.0, rgb(70, 52, 34)), f.wash(0.2, sr, base + 0.2, base + 2, 0.02, rgb(26, 24, 20));
  // the plain stone bay with its picture of a map and the way down to the basement and up
  const st0: Hole = { u0: 11.87, u1: 13.19, y0: 0, y1: 3.66 - g };
  f.wall('stone', sr, len, -0.5, base, [st0], L(st, 1.2, 0.62));
  f.reveal('stone', st0, 0.9, S);
  room(k, f, st0.u0, st0.u1, 0, st0.y1, -0.9, 6, { floor: rgb(84, 80, 75), wall: rgb(112, 105, 94), ceil: rgb(120, 117, 110), lamps: 'spots', lit: 0.6 });
  k.detail(() => {
    // stairs going up inside, a strip of brass on each, the rail, post boxes, a list of the floors
    const q = inside(k, f, 0, -0.9, 5);
    for (let i = 0; i < 12; i++) q.box(st0.u0 + 0.02, st0.u1 - 0.02, i * 0.17, (i + 1) * 0.17, 1.5 + i * 0.28, 1.78 + i * 0.28, rgb(88, 84, 78)), q.box(st0.u0 + 0.02, st0.u1 - 0.02, (i + 1) * 0.17, (i + 1) * 0.17 + 0.008, 1.5 + i * 0.28, 1.55 + i * 0.28, rgb(158, 132, 84));
    q.bar([st0.u1 - 0.09, 0.95, 1.4], [st0.u1 - 0.09, 2.75, 4.6], 0.04, rgb(96, 66, 46));
    for (let i = 0; i < 12; i++) f.box('inn', st0.u0 + 0.02, st0.u0 + 0.1, 1.0 + Math.floor(i / 3) * 0.17, 1.15 + Math.floor(i / 3) * 0.17, -1.56 - (i % 3) * 0.24, -1.34 - (i % 3) * 0.24, q.l(rgb(168, 172, 172), 0.5));
    f.box('metal', 11.45, 11.74, 1.1, 2.3, 0, 0.03, L(rgb(50, 52, 56))); for (let i = 0; i < 8; i++) f.rect('face', 11.49, 11.52 + 0.13 + (i % 3) * 0.03, 2.16 - i * 0.13, 2.21 - i * 0.13, 0.034, G(rgb(206, 204, 196), 0.15, 0.4));
    f.box('metal', 11.5, 11.66, 0.95, 1.05, 0, 0.05, L(STEEL));
    spots(f, [12.53], st0.y1 - 0.01, -0.45, 0.09), camera(f, 13.45, 3.1);
  });
  f.box('stone', 13.19, len + 0.02, -0.5, 0.72, -0.1, 0.03, L(rgb(52, 52, 54), 0.9, 0)), f.box('stone', sr + 0.1, 11.87, -0.5, 0.72, -0.1, 0.03, L(rgb(52, 52, 54), 0.9, 0));
  k.detail(() => {
    f.box('metal', 10.95, 14.0, 4.75 - g, 6.95 - g, 0, 0.05, L(rgb(200, 203, 201), 1.02, 1.1));
    const T = G(rgb(44, 132, 122), 0.05, 0.12), n: V3 = [f.n[0], 0, f.n[1]];
    for (const [a, b] of [[[11.3, 5.0], [12.6, 6.35]], [[12.6, 6.35], [14.0, 6.35]], [[11.3, 5.0], [11.3, 5.5]], [[11.3, 5.0], [11.8, 5.0]]] as V2[][]) k.bar('face', f.at(a[0], a[1] - g, 0.06), f.at(b[0], b[1] - g, 0.06), 0.09, 0.02, T, n);
    // a square code in its corner
    for (let i = 0; i < 49; i++) if ((i * 37 + Math.floor(i / 7) * 11) % 5 < 3) f.rect('face', 13.42 + (i % 7) * 0.062, 13.475 + (i % 7) * 0.062, 4.95 - g + Math.floor(i / 7) * 0.062, 5.005 - g + Math.floor(i / 7) * 0.062, 0.056, T);
    for (const u of [11.6, 12.05, 12.5, 12.95]) {
      const p = f.xz(u, 0.16);
      f.box('metal', u - 0.008, u + 0.008, 7.2 - g, 7.95 - g, 0.15, 0.166, L(BLACK)), k.tube('metal', p[0], p[1], 0.055, 7.08 - g, 7.24 - g, L(BLACK), 10), k.tube('metal', p[0], p[1], 0.09, 7.0 - g, 7.08 - g, L(BLACK), 10), ball(k, 'lamp', [p[0], 7.0 - g, p[1]], 0.055, L(rgb(255, 226, 176)), 8);
    }
    f.box('metal', 11.5, 13.05, 7.95 - g, 8.0 - g, 0, 0.18, L(BLACK), true);
  });
  for (const u of [11.6, 12.5]) f.wash(u - 0.75, u + 0.75, 6.95 - g, 4.9 - g, 0.065, rgb(112, 92, 62));
  // a gold cup on a black disc, hung from an iron arm by the stairs
  k.detail(() => {
    const q = f.part(13.9, 14.1, 0), a = new Face(k, q.xz(0, 0.95), q.xz(0, 0.1)), o = (r: number, x = 0, y = 0) => Array.from({ length: 20 }, (_, i) => [0.42 + x + Math.cos(i * 0.314) * r, 3.05 + y + Math.sin(i * 0.314) * r] as V2);
    f.wire('metal', [[13.9, 3.62, 0], [13.9, 3.62, 1.0]], 0.035, L(BLACK)), f.wire('metal', [[13.9, 2.5, 0.02], [13.9, 3.75, 0.02]], 0.05, L(BLACK));
    for (const s of [a, new Face(k, a.b, a.a)]) { const x = s === a ? 0 : a.len - 0.84; s.plate('metal', o(0.34, x), -0.03, 0.03, L(rgb(36, 35, 34))), s.plate('face', o(0.3, x), 0.03, 0.034, G(rgb(60, 52, 40), 0.1, 0.3)), s.plate('face', [[0.28, 3.14], [0.33, 2.9], [0.51, 2.9], [0.56, 3.14]].map(([u, y]) => [u + x, y] as V2), 0.034, 0.045, G(rgb(186, 148, 76), 0.15, 0.8)), s.box('face', 0.56 + x, 0.62 + x, 2.98, 3.1, 0.034, 0.045, G(rgb(186, 148, 76), 0.15, 0.8)); }
  });
  drain(f, 0.35, base + 0.4, 22.4, 0, rgb(126, 124, 116), 0.06);
  // the blade of the billiard and game rooms, out over the gap on the left
  f.box('metal', -0.72, 0.12, 13.7, 19.0, 0.06, 0.3, L(rgb(196, 196, 192)), true);
  k.detail(() => { f.frame({ u0: -0.72, u1: 0.12, y0: 13.7, y1: 19.0 }, 0.3, 0.05, 0.03, L(rgb(86, 88, 90))); for (const y of [14.4, 16.3, 18.3]) f.box('metal', -0.1, 0.4, y, y + 0.06, 0, 0.1, L(rgb(86, 88, 90)), true); });
  f.rect('face', -0.66, 0.06, 13.76, 18.94, 0.305, G(rgb(196, 194, 188), 0.05, 0.55)), f.rect('face', -0.66, 0.06, 18.05, 18.94, 0.31, G(rgb(70, 82, 112), 0.08, 0.5));
  f.letters({ t: 'PC방', f: 'black' }, -0.3, 17.1, 0.62, { col: rgb(150, 44, 46), d: 0.31, t: 0.03, day: 0.08, night: 0.8, down: 1.22 });
  f.letters({ t: '3F', f: 'extra' }, -0.3, 18.3, 0.4, { col: rgb(206, 206, 200), d: 0.31, t: 0.03, day: 0.1, night: 0.8 });
  // the awning, orange then grey, lamps under it
  awning(f, 3.2, [[5.0, rgb(176, 98, 54)], [8.4, rgb(86, 88, 94)]], 2.38 - g + 0.06, 3.43 - g, 0.05, 1.72);
  // the timber deck before it in two halves, the steps between them, rails, tables, plants
  const WD = L(rgb(126, 86, 58), 0, 0.14), RAIL = L(rgb(58, 46, 40)), dk = 0.42, s0 = 2.0, s1 = 3.5;
  const block = (a: number, b: number, d0: number, d1: number, y = dk) => { f.box('metal', a, b, -0.4, y - 0.03, d0, d1, WD); k.detail(() => { const n = Math.round((d1 - d0) / 0.145), t = (d1 - d0) / n; for (let i = 0; i < n; i++) f.box('conc', a - 0.02, b + 0.02, y - 0.03, y, d0 + i * t + 0.004, d0 + (i + 1) * t - 0.004, L(shade(rgb(140, 98, 66), 0.86 + ((i * 7) % 5) * 0.06))); }); };
  block(0.1, s0, 0, 5.4), block(s1, 8.6, 0, 5.4), block(s0, s1, 0, 4.7), block(s0, s1, 4.7, 5.05, 0.28), block(s0, s1, 5.05, 5.4, 0.14), block(s0, s1, 5.4, 5.75, -0.02), block(8.6, 9.6, 0.1, 3.6, 0.22);
  rail(k, f, [[0.2, dk, 0.5], [0.2, dk, 5.3], [s0 - 0.06, dk, 5.3], [s0 - 0.06, dk, 4.0]], 1.0, RAIL, 4, 1.35);
  rail(k, f, [[s1 + 0.06, dk, 4.0], [s1 + 0.06, dk, 5.3], [8.5, dk, 5.3], [8.5, dk, 3.7]], 1.0, RAIL, 4, 1.35);
  for (const [u, d, n, t] of [[5.0, 3.6, 4, 0.5], [7.1, 3.5, 4, 0.2], [1.15, 3.1, 2, 1.57], [8.0, 1.6, 2, 1.57], [2.6, 1.3, 2, 0.1]] as [number, number, 2 | 4, number][]) outTable(f, u, d, dk, n, rgb(150, 112, 78), rgb(74, 64, 58), t);
  for (const [u, d] of [[0.65, 0.5], [3.95, 4.95], [8.15, 4.95], [1.55, 4.95], [4.1, 0.1]]) tub(k, ...([f.xz(u, d)[0], dk, f.xz(u, d)[1]] as V3), 0.24, 80 + Math.round(u * 9));
  aBoard(f, 9.1, 4.6, -0.05), aBoard(f, 4.25, 1.0, dk);
  k.detail(() => { // lamps strung over the deck from the awning's rail
    const p: V3[] = []; for (let i = 0; i <= 24; i++) { const t = i / 24, s = (t * 3) % 1; p.push([0.4 + t * 8, 3.3 - g - 4 * s * (1 - s) * 0.18, 1.9]); } f.wire('metal', p, 0.014, L(BLACK)); for (let i = 1; i < 24; i += 2) ball(k, 'lamp', f.at(p[i][0], p[i][1] - 0.05, 1.9), 0.035, L(rgb(255, 222, 160)), 6);
  });
  // the wing: a wall with one slit, bending back over the top into a vault along the street
  const wl = wing.len, wd = 8.7, q0 = wd / 2, wt = 28.6 - g, ws = wt - q0, BW = L(rgb(170, 160, 142), 1.2, 0.62), M = 14;
  const slit: Hole = { u0: 3.3, u1: 3.62, y0: 9.1 - g, y1: 22.1 - g }, gate: Hole = { u0: 0.25, u1: 4.35, y0: -0.5, y1: 2.75 };
  wing.wall('stone', 0, wl, -0.5, ws, [slit, gate], BW);
  wing.reveal('stone', slit, 0.35, L(rgb(112, 105, 94))), wing.glass(slit.u0, slit.u1, slit.y0, slit.y1, -0.35, { nu: 1, nv: 8, col: rgb(64, 78, 86), line: 0.02 });
  wing.reveal('conc', gate, 0.5, L(rgb(120, 116, 108)));
  const wp = (i: number) => [-q0 + Math.cos((Math.PI * i) / M) * q0, ws + Math.sin((Math.PI * i) / M) * q0], wn = (i: number): V3 => [wing.n[0] * Math.cos((Math.PI * i) / M), Math.sin((Math.PI * i) / M), wing.n[1] * Math.cos((Math.PI * i) / M)];
  for (let i = 0; i < M; i++) {
    const [d0, y0] = wp(i), [d1, y1] = wp(i + 1), s0 = (Math.PI * q0 * i) / M, s1 = (Math.PI * q0 * (i + 1)) / M;
    k.tri('stone', wing.at(0, y0, d0), wing.at(wl, y0, d0), wing.at(wl, y1, d1), BW, [[0, s0], [wl, s0], [wl, s1]], [wn(i), wn(i), wn(i + 1)]);
    k.tri('stone', wing.at(0, y0, d0), wing.at(wl, y1, d1), wing.at(0, y1, d1), BW, [[0, s0], [wl, s1], [0, s1]], [wn(i), wn(i + 1), wn(i + 1)]);
  }
  // its gable to the north has the same round window, smaller
  const gb = new Face(k, wing.xz(wl, 0), wing.xz(wl, -wd)), gs = new THREE.Shape([[0, -0.5] as V2, [wd, -0.5] as V2, ...Array.from({ length: M + 1 }, (_, i) => [q0 + Math.cos((Math.PI * i) / M) * q0, ws + Math.sin((Math.PI * i) / M) * q0] as V2)].map(([x, y]) => new THREE.Vector2(x, y)));
  const gw = Array.from({ length: 17 }, (_, i) => [q0 + Math.cos((Math.PI * i) / 16) * 2.2, ws - 0.4 + Math.sin((Math.PI * i) / 16) * 2.2] as V2);
  gs.holes.push(new THREE.Path([...gw].reverse().map(([x, y]) => new THREE.Vector2(x, y))));
  // (and small windows in pairs to the stairs behind it, as the back of the lot shows them)
  const gh: Hole[] = [5.2, 8.9, 12.6, 16.3, 19.8].flatMap((y) => [5.9, 6.8].map((u) => ({ u0: u, u1: u + 0.6, y0: y, y1: y + 0.62 })));
  for (const h of gh) gs.holes.push(new THREE.Path([[h.u0, h.y0], [h.u1, h.y0], [h.u1, h.y1], [h.u0, h.y1]].map(([x, y]) => new THREE.Vector2(x, y))));
  flat(k, gb, 'stone', gs, 0, BW);
  for (const h of gh) sash(gb, h, { wall: BW, r: 0.16, nu: 1, w: 0.04, frame: rgb(70, 72, 74), col: rgb(60, 72, 78) });
  for (let i = 0; i < 16; i++) {
    k.tri('glass', gb.at(q0, ws - 0.4, -0.4), gb.at(gw[i][0], gw[i][1], -0.4), gb.at(gw[i + 1][0], gw[i + 1][1], -0.4), { col: rgb(48, 60, 72), aux: [-0.001, 0.001, 0] }, [[30, 0], [30 + (gw[i][0] - q0) / 1.4, (gw[i][1] - ws + 0.4) / 2.3], [30 + (gw[i + 1][0] - q0) / 1.4, (gw[i + 1][1] - ws + 0.4) / 2.3]]);
    k.quad('stone', gb.at(gw[i][0], gw[i][1], 0), gb.at(gw[i + 1][0], gw[i + 1][1], 0), gb.at(gw[i + 1][0], gw[i + 1][1], -0.4), gb.at(gw[i][0], gw[i][1], -0.4), L(shade(st, 0.7)));
  }
  gb.rect('stone', q0 - 2.2, q0 + 2.2, ws - 0.4, ws - 0.39, 0, BW);
  new Face(k, wing.xz(wl, -wd), wing.xz(0, -wd)).rect('stone', 0, wl, -0.5, ws, 0, BW);
  k.detail(() => { for (const u of [q0 - 0.7, q0 + 0.7]) gb.box('metal', u - 0.035, u + 0.035, ws - 0.4, ws - 0.4 + Math.sqrt(4.84 - 0.49), -0.4, -0.32, L(rgb(60, 72, 88))); gb.box('metal', q0 - 1.9, q0 + 1.9, ws + 0.55, ws + 0.62, -0.4, -0.32, L(rgb(60, 72, 88))); });
  // the stair head behind the vault, a small barrel with air conditioners before it
  const hd = new Face(k, wing.xz(0.6, -8.9), wing.xz(5.2, -8.9)), hr = hd.len / 2, hy = 30.2 - g;
  const hs: V2[] = [[0, 22], [hd.len, 22], ...Array.from({ length: 13 }, (_, i) => [hr + Math.cos((Math.PI * i) / 12) * hr, hy + Math.sin((Math.PI * i) / 12) * hr] as V2)];
  flat(k, hd, 'stone', new THREE.Shape(hs.map(([x, y]) => new THREE.Vector2(x, y))), 0, S);
  for (let i = 0; i < hs.length; i++) {
    const a = hs[i], b = hs[(i + 1) % hs.length];
    k.quad('stone', hd.at(a[0], a[1], 0), hd.at(a[0], a[1], -4), hd.at(b[0], b[1], -4), hd.at(b[0], b[1], 0), S);
  }
  // the machines on the flat white deck between the two vaults
  for (const u of [0.55, 2.35]) for (const y of [26.6, 28.0]) condenser(hd, u + 0.5, y, 0.02, true, y > 27);
  k.detail(() => { hd.box('metal', -0.1, 3.5, 27.9, 27.96, 0, 0.55, L(rgb(120, 122, 120)), true); hd.box('metal', 3.5, 4.3, 26.6, 28.6, 0, 0.05, L(rgb(104, 110, 112))), hd.box('metal', 4.15, 4.2, 27.5, 27.7, 0.05, 0.1, L(STEEL)); for (const u of [0.3, 1.9]) hd.wire('metal', [[u + 1.1, 26.7, 0.06], [u + 1.1, 29.4, 0.06]], 0.05, L(rgb(190, 188, 178))); });
  // the car park's way down under a green awning: a ramp, its kerbs yellow, posts, a beam with the height, machines for tickets
  { const u0 = gate.u0, u1 = gate.u1, D = 9, P = (u: number, y: number, v: number) => wing.at(u, y, -v), lo = -2.4, T = (o: number, ...p: V2[]) => p.map(([a, b]) => [a + o, b]) as [V2, V2, V2, V2], wl0 = rgb(84, 83, 79);
    k.quad('inn', P(u0, -0.02, 0), P(u1, -0.02, 0), P(u1, lo, D), P(u0, lo, D), I(rgb(62, 61, 58), 2.2, 0, 0.6), T(1000, [u0, 0], [u1, 0], [u1, D], [u0, D]));
    k.quad('inn', P(u0, gate.y1, D), P(u1, gate.y1, D), P(u1, gate.y1, 0), P(u0, gate.y1, 0), I(rgb(70, 69, 66), 3, 0, 0.5), T(3000, [u0, D], [u1, D], [u1, 0], [u0, 0]));
    for (const [u, a, b] of [[u0, 0, D], [u1, D, 0]]) k.quad('inn', P(u, lo, a), P(u, lo, b), P(u, gate.y1, b), P(u, gate.y1, a), I(wl0, 2.4, 0, -0.5), T(2000, [a, lo], [b, lo], [b, 2.7], [a, 2.7]));
    k.quad('inn', P(u0, lo, D), P(u1, lo, D), P(u1, gate.y1, D), P(u0, gate.y1, D), I(wl0, 6, 0, -0.45), T(2000, [u0, lo], [u1, lo], [u1, 2.7], [u0, 2.7]));
    k.detail(() => {
      const y = (v: number) => -0.02 + (lo * v) / D, YL = rgb(170, 134, 52);
      for (const [a, b] of [[u0 + 0.04, u0 + 0.22], [u1 - 0.22, u1 - 0.04]]) for (let v = 0; v < 8; v += 0.6) k.quad('inn', P(a, y(v) + 0.1, v), P(b, y(v) + 0.1, v), P(b, y(v + 0.6) + 0.1, v + 0.6), P(a, y(v + 0.6) + 0.1, v + 0.6), I(v % 1.2 < 0.5 ? YL : rgb(40, 40, 40), v));
      for (let v = 0.7; v < 8; v += 0.5) k.quad('inn', P(u0 + 0.3, y(v) + 0.012, v), P(u1 - 0.3, y(v) + 0.012, v), P(u1 - 0.3, y(v + 0.06) + 0.012, v + 0.06), P(u0 + 0.3, y(v + 0.06) + 0.012, v + 0.06), I(rgb(78, 76, 72), v));
      for (const v of [2, 4.4, 6.8]) wing.box('inn', 1.2, 3.4, gate.y1 - 0.1, gate.y1 - 0.03, -v - 0.12, -v, I(rgb(240, 244, 236), v, 2.4));
      wing.wire('inn', [[u0 + 0.14, gate.y1 - 0.25, -0.2], [u0 + 0.14, gate.y1 - 0.25, -8]], 0.07, I(rgb(134, 62, 50), 2)), wing.wire('inn', [[u1 - 0.14, gate.y1 - 0.3, -0.2], [u1 - 0.14, gate.y1 - 0.3, -8]], 0.06, I(rgb(150, 150, 144), 2));
      // the beam, its stripes; a mirror; the shutter's case
      for (let i = 0; i < 16; i++) { const a = u0 + 0.1 + i * 0.24; wing.plate('metal', [[a, 2.35], [a + 0.12, 2.35], [a + 0.24, 2.53], [a + 0.12, 2.53]], 0.32, 0.34, L(i % 2 ? rgb(38, 38, 38) : YL)); }
      wing.box('metal', u0 + 0.05, u1 - 0.05, 2.33, 2.55, 0.26, 0.32, L(YL), true); for (const u of [u0 + 0.4, u1 - 0.4]) wing.wire('metal', [[u, 2.55, 0.29], [u, 2.95, 0.29]], 0.02, L(BLACK));
      wing.letters({ t: '2.1', f: 'black' }, 2.3, 2.38, 0.13, { col: rgb(200, 200, 194), d: 0.345, t: 0.01, day: 0.05, night: 0.2 });
      for (const [u, d] of [[4.72, 0.55], [4.72, 1.35]]) { wing.box('metal', u - 0.2, u + 0.2, -0.3, 1.75, d - 0.14, d + 0.2, L(rgb(44, 70, 124)), true), wing.box('metal', u - 0.14, u + 0.14, 1.05, 1.4, d + 0.2, d + 0.21, L(rgb(40, 44, 48))), wing.rect('face', u - 0.12, u + 0.12, 1.1, 1.35, d + 0.215, G(rgb(110, 150, 176), 0.2, 0.9)), wing.rect('face', u - 0.15, u + 0.15, 1.52, 1.68, d + 0.205, G(rgb(190, 194, 196), 0.1, 0.5)); }
      wing.box('metal', 4.5, 4.62, -0.3, 1.0, 1.9, 2.15, L(rgb(168, 140, 60)), true), wing.wire('metal', [[4.56, 0.9, 2.02], [1.0, 0.95, 2.02]], 0.07, L(rgb(196, 190, 178))); for (let i = 0; i < 6; i++) wing.box('metal', 1.2 + i * 0.55, 1.45 + i * 0.55, 0.9, 0.99, 1.98, 2.065, L(rgb(150, 52, 44)), true);
    }); }
  { const C = rgb(48, 76, 50), y0 = 3.02 - g, y1 = 4.2 - g; // (a cloth of plastic grass over hoops)
    const at = (i: number): [number, number] => { const t = i / 6; return [y1 + (y0 - y1) * (1 - Math.cos(t * 1.57)), 0.05 + 1.9 * Math.sin(t * 1.57)]; };
    for (let i = 0; i < 6; i++) { const [ya, da] = at(i), [yb, db] = at(i + 1), q = [wing.at(-0.35, yb, db), wing.at(4.5, yb, db), wing.at(4.5, ya, da), wing.at(-0.35, ya, da)] as [V3, V3, V3, V3]; k.quad('conc', ...q, L(C)), k.quad('conc', q[1], q[0], q[3], q[2], L(shade(C, 0.45))); k.detail(() => { for (const u of [-0.35, 1.2, 2.9, 4.5]) k.bar('metal', wing.at(u, ya - 0.03, da), wing.at(u, yb - 0.03, db), 0.045, 0.045, L(STEEL)); }); }
    k.detail(() => { wing.box('conc', -0.35, 4.5, y0 - 0.16, y0, 1.94, 1.96, L(shade(C, 0.9)), true); for (const u of [-0.3, 4.45]) k.bar('metal', wing.at(u, -0.3, 1.9), wing.at(u, y0, 1.9), 0.06, 0.06, L(rgb(150, 152, 154))); }); }
  wing.wash(0.4, 4.2, 2.7, 0.4, 0.5, rgb(40, 38, 30));
  // a framed list of the floors, a dark strip between the two walls, cables from the pole, the unit for the booth
  wing.box('metal', -0.25, 0.12, -0.4, 8.6, -0.3, 0.05, L(rgb(70, 74, 80), 0, 1.3));
  k.detail(() => {
    wing.box('metal', 2.3, 3.75, 4.1, 5.5, 0, 0.06, L(rgb(122, 116, 100))), wing.rect('metal', 2.36, 3.69, 4.16, 5.44, 0.065, L(rgb(186, 180, 164)));
    for (let r = 0; r < 5; r++) for (let i = 0; i < 2; i++) wing.rect('metal', 2.45 + i * 0.64, 2.45 + i * 0.64 + 0.36 + ((r * 3 + i) % 3) * 0.07, 5.16 - r * 0.24, 5.3 - r * 0.24, 0.07, L([rgb(64, 66, 72), rgb(120, 62, 52), rgb(64, 84, 104)][(r + i) % 3]));
  });
  cables(wing, 0.2, 7.6, 6.2, 0, 4, 3), drain(wing, 7.75, 0, ws - 0.2, 0, rgb(140, 132, 118)), condenser(wing, 6.7, 4.6, 0), meters(wing, 4.75, 2.9, 2), camera(wing, 4.3, 3.6);
  // a round booth of the same stone at the corner by the garden: its window, door, ledge, a lamp
  const bc = wing.xz(5.7, 1.0), bt = 4.9 - g, bf = (a: number) => { const s = Math.sin(a), c0 = Math.cos(a), m = [bc[0] + wing.t[0] * s * 1.33 + wing.n[0] * c0 * 1.33, bc[1] + wing.t[1] * s * 1.33 + wing.n[1] * c0 * 1.33], t = [wing.t[0] * c0 - wing.n[0] * s, wing.t[1] * c0 - wing.n[1] * s]; return new Face(k, [m[0] - t[0] * 0.45, m[1] - t[1] * 0.45], [m[0] + t[0] * 0.45, m[1] + t[1] * 0.45]); };
  k.tube('stone', bc[0], bc[1], 1.35, -0.4, bt, S, 24);
  k.tube('stone', bc[0], bc[1], 1.47, bt, bt + 0.2, W, 24), k.tube('conc', bc[0], bc[1], 1.28, bt + 0.2, bt + 0.24, L(rgb(108, 106, 100)), 24);
  { const q = bf(-0.25), e = bf(0.95);
    q.box('metal', 0.0, 0.9, 1.0, 2.1, -0.05, 0.09, L(rgb(64, 66, 70)), true), q.glass(0.06, 0.84, 1.06, 2.04, 0.095, { nu: 1, nv: 1, col: rgb(110, 124, 128), use: 3, line: 0.011 }), q.box('stone', -0.06, 0.96, 0.9, 1.0, -0.05, 0.28, W, true);
    e.box('metal', 0.02, 0.88, 0, 2.1, -0.05, 0.08, L(rgb(88, 94, 98)), true);
    k.detail(() => { q.box('metal', 0.43, 0.47, 1.06, 2.04, 0.09, 0.12, L(STEEL)), q.box('metal', 0.5, 0.8, 1.06, 1.14, 0.09, 0.13, L(STEEL)), e.box('metal', 0.12, 0.17, 0.95, 1.1, 0.08, 0.15, L(STEEL)), e.box('metal', 0.14, 0.76, 1.4, 1.95, 0.08, 0.085, L(rgb(60, 72, 80)));
      q.box('metal', -0.1, 1.0, 2.35, 2.95, 0.02, 0.1, L(rgb(60, 62, 66)), true), q.letters({ t: '주차', f: 'black' }, 0.45, 2.47, 0.34, { col: rgb(206, 204, 196), d: 0.1, t: 0.03, day: 0.15, night: 0.9 }); });
    q.wash(-0.3, 1.2, 2.3, 0.6, 0.1, rgb(60, 52, 38)); }
}

