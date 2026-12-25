// What stands about on 광화문광장, item by item from photographs 19, 20 and 33 (the list with counts:
// the density inventory of the place): the stage and screens put up for an event with its tents,
// barriers and lamps, camera masts, lamp posts with flower baskets, decks of timber, parasols,
// notices, the wet and the dry of the paving, what hangs on the two house fronts, and up the road
// the message boards, speed signs and a screen on its post. Sizes are read off the photographs.
import { type Kit, type PlaceMats, type V3, grain, hash, rand, wallsOf } from './placekit';
import type { Place } from './photoplaces';
import { SCALE, GLASS, UPS, clump, pictures as common } from './placegwh';
import { padOf } from './terrain';

type P2 = [number, number];
const Y = 0.075;
const FOUNT = { x: 4509.3, z: -1547.8, r: 7.2 };

/** A picture lying on the ground, `s` by `s * q` metres half size, turned by `yaw`. */
export function lie(K: Kit, m: string, x: number, z: number, s: number, y: number, yaw = 0, q = 0.7, k = 1) {
  const c = Math.cos(yaw), n = Math.sin(yaw), p = (a: number, b: number): V3 => [x + a * c - b * n, y, z + a * n + b * c];
  K.quad(m, p(-s, s * q), p(s, s * q), p(s, -s * q), p(-s, -s * q), undefined, k);
}
/** A board to be read from both sides, standing in the frame's plane. */
export function both(K: Kit, m: string, x0: number, x1: number, y0: number, y1: number, z = 0, d = 0.02) {
  K.card(m, x0, x1, y0, y1, z + d);
  K.quad(m, [x1, y0, z - d], [x0, y0, z - d], [x0, y1, z - d], [x1, y1, z - d]);
}

/** Lattice of four tubes and lacing from a to b (along x, y or z), `w` wide. */
function truss(K: Kit, a: V3, b: V3, w = 0.36, step = 0.8) {
  const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d), up = Math.abs(d[1]) > L * 0.9;
  const s: V3 = up ? [w / 2, 0, 0] : [0, w / 2, 0], t: V3 = up ? [0, 0, w / 2] : Math.abs(d[0]) > Math.abs(d[2]) ? [0, 0, w / 2] : [w / 2, 0, 0];
  const at = (f: number, i: number, j: number): V3 => [a[0] + d[0] * f + s[0] * i + t[0] * j, a[1] + d[1] * f + s[1] * i + t[1] * j, a[2] + d[2] * f + s[2] * i + t[2] * j];
  for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) K.tube('steel', [at(0, i, j), at(1, i, j)], 0.026, 5);
  const n = Math.max(1, Math.round(L / step));
  for (let q = 0; q < n; q++) for (const [i, j, k, l] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) K.tube('steel', [at(q / n, i, j), at((q + 1) / n, k, l)], 0.013, 4, 1, 0.85);
}

/** The hall for an evening's music: deck, roof on towers, black cloth, lamps, screens. Faces south. */
function* stage(K: Kit): Generator<void> {
  K.frame(4536.4, -1652);
  const W = 6.6, D = 4.2, H = 8.2;
  K.box('lifeblack', -W, W, 0, 1.2, -D, D, 2, 0.8);
  K.box('lifedeck', -W, W, 1.2, 1.28, -D, D, 2.4);
  for (let i = 0; i < 4; i++) K.box('lifedeck', W - 2.2, W - 0.7, 0, 1.05 - i * 0.26, D + i * 0.3, D + (i + 1) * 0.3, 1.2);
  for (const x of [-W - 0.4, W + 0.4]) for (const z of [-D, D]) (truss(K, [x, 0, z], [x, H, z]), K.box('steel', x - 0.5, x + 0.5, 0, 0.08, z - 0.5, z + 0.5));
  yield;
  for (const z of [-D, 0, D]) truss(K, [-W - 0.4, H, z], [W + 0.4, H, z]);
  for (const x of [-W - 0.4, W + 0.4]) truss(K, [x, H, -D], [x, H, D]);
  yield;
  K.box('lifeblack', -W - 0.6, W + 0.6, H + 0.2, H + 0.45, -D - 0.4, D + 0.4, 2, 0.9, '');
  K.box('lifeblack', -W, W, 1.28, H - 0.2, -D - 0.06, -D, 2, 0.7);
  K.card('lifeshow', -4.4, 4.4, 2.6, 6.6, -D + 0.03);
  // lamps on the front and middle bars: cans on yokes, turned down
  for (const [z, n] of [[D, 14], [0, 10]] as const) for (let i = 0; i < n; i++) {
    const x = -W + 0.5 + ((2 * W - 1) * i) / (n - 1), a = 0.35 + 0.5 * hash(i + z), y = H - 0.36;
    K.tube('lifeblack', [[x, y + 0.12, z], [x, y - 0.12, z]], 0.02, 4);
    K.tube('lifeblack', [[x, y - 0.1, z + 0.12], [x, y - 0.1 - 0.4 * Math.cos(a), z + 0.12 - 0.4 * Math.sin(a)]], [0.1, 0.14], 8, 1, 1, true);
  }
  yield;
  // loudspeakers in two hanging rows, monitors on the lip, a desk and cases beside
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) K.box('lifeblack', s * (W - 0.4) - 0.45, s * (W - 0.4) + 0.45, H - 1.1 - i * 0.34, H - 0.8 - i * 0.34, D - 0.7 + i * 0.05, D + 0.05 + i * 0.05, 1, 1, '');
  for (let i = 0; i < 5; i++) K.box('lifeblack', -4 + i * 2 - 0.3, -4 + i * 2 + 0.3, 1.28, 1.6, D - 0.6, D - 0.15, 1);
  for (const [x, z, h] of [[-8.6, 1, 0.9], [-8.4, 2.4, 0.6], [-9.7, 1.5, 1.2], [8.8, -1, 0.9], [8.6, 0.6, 1.2]]) (K.box('lifecase', x - 0.5, x + 0.5, 0.1, h, z - 0.35, z + 0.35, 0.9), K.box('black', x - 0.4, x + 0.4, 0, 0.1, z - 0.3, z + 0.3));
  yield;
  // the screen for those farther back: black, on scaffold, the programme hung on its near face
  K.frame(4532.8, -1601);
  for (const x of [-5, 0, 5]) for (const z of [-1.1, 0]) K.tube('steel', [[x, 0, z - 0.4], [x, 9.4, z - 0.4]], 0.03, 5);
  for (const y of [0.4, 2.4, 4.4, 6.4, 8.4]) for (const z of [-1.5, -0.4]) K.tube('steel', [[-5, y, z], [5, y, z]], 0.024, 5);
  for (let i = 0; i < 4; i++) for (const x of [-5, 0]) K.tube('steel', [[x + (i & 1 ? 5 : 0), 0.4 + i * 2, -1.5], [x + (i & 1 ? 0 : 5), 2.4 + i * 2, -1.5]], 0.02, 4);
  K.box('lifeblack', -5.2, 5.2, 3.4, 8.8, -0.35, 0, 2, 1, '');
  for (let i = 0; i <= 8; i++) K.box('black', -5.2 + i * 1.3 - 0.01, -5.2 + i * 1.3 + 0.01, 3.4, 8.8, 0, 0.012, 1, 2);
  yield;
  K.box('lifeblack', -5.2, 5.2, 0.1, 3.3, -0.3, -0.05, 2, 1, '');
  K.card('lifeposter', -5.1, 1.1, 0.15, 3.25, 0);
  K.card('lifeposter2', 1.5, 5.1, 0.15, 3.25, 0);
  for (const x of [-4.6, -1.5, 1.6, 4.6]) K.box('lifecase', x - 0.4, x + 0.4, 0, 0.45, -1.4, -0.6, 0.9, 0.8);
  yield;
}

/** A white tent, 3 m square with a drawn-up roof, its walls half open. */
function tent(K: Kit, x: number, z: number, yaw: number, wall: number, sign = '') {
  K.frame(x, z, Math.cos(yaw), Math.sin(yaw));
  const a = 1.5, e = 2.35;
  for (const s of [-1, 1]) for (const t of [-1, 1]) K.tube('steel', [[s * a, 0, t * a], [s * a, e, t * a]], 0.028, 6);
  const m = 5, P = (i: number): [number, number] => [a * 1.05 * (1 - i / m), e + 1.35 * (i / m) ** 1.7];
  for (let q = 0; q < 4; q++) {
    const c = [1, 0, -1, 0][q], n = [0, 1, 0, -1][q], w = (u: number, d: number, y: number): V3 => [u * c + d * n, y, -u * n + d * c];
    for (let i = 0; i < m; i++) {
      const [r0, y0] = P(i), [r1, y1] = P(i + 1);
      K.quad('lifetent', w(-r0, r0, y0), w(r0, r0, y0), w(r1, r1, y1), w(-r1, r1, y1), [[0, i / m], [1, i / m], [1, (i + 1) / m], [0, (i + 1) / m]]);
    }
    K.quad('lifetent', w(-a * 1.05, a * 1.05, e - 0.3), w(a * 1.05, a * 1.05, e - 0.3), w(a * 1.05, a * 1.05, e), w(-a * 1.05, a * 1.05, e), undefined, 0.9);
    if ((wall >> q) & 1) K.quad('lifetent', w(-a, a, 0.05), w(a, a, 0.05), w(a, a, e - 0.2), w(-a, a, e - 0.2), undefined, 0.8);
    if (sign && q === 0) K.quad(sign, w(-1.1, a * 1.06, e - 0.27), w(1.1, a * 1.06, e - 0.27), w(1.1, a * 1.06, e - 0.03), w(-1.1, a * 1.06, e - 0.03));
  }
}
/** A length of steel barrier, 2.2 m, on two flat feet. */
export function barrier(K: Kit, x: number, z: number, yaw: number) {
  K.frame(x, z, Math.cos(yaw), Math.sin(yaw));
  const w = 1.08;
  K.tube('steel', [[-w, 0.06, 0], [-w, 0.98, 0], [-w + 0.09, 1.08, 0], [w - 0.09, 1.08, 0], [w, 0.98, 0], [w, 0.06, 0]], 0.02, 6);
  K.tube('steel', [[-w, 0.24, 0], [w, 0.24, 0]], 0.014, 5);
  for (let i = 1; i < 15; i++) K.box('steel', -w + (i * 2 * w) / 15 - 0.006, -w + (i * 2 * w) / 15 + 0.006, 0.24, 1.07, -0.006, 0.006, 1, 0.9, 'btu');
  for (const s of [-0.8, 0.8]) K.box('steel', s - 0.03, s + 0.03, 0, 0.05, -0.3, 0.3, 1, 0.8);
}
export function cone(K: Kit, x: number, z: number) {
  K.frame(x, z);
  K.box('lifered', -0.2, 0.2, 0, 0.04, -0.2, 0.2, 1);
  const p: [string, number, number, number, number][] = [['lifered', 0.15, 0.04, 0.12, 0.24], ['lifewhite', 0.12, 0.24, 0.095, 0.38], ['lifered', 0.095, 0.38, 0.075, 0.5], ['lifewhite', 0.075, 0.5, 0.055, 0.6], ['lifered', 0.055, 0.6, 0.02, 0.72]];
  for (const [m, r0, y0, r1, y1] of p) K.lathe(m, 0, 0, [[r0, y0], [r1, y1]], 10, 1);
}
export function parasol(K: Kit, x: number, z: number, m: string, r = 1.35) {
  K.frame(x, z);
  K.tube('steel', [[0, 0, 0], [0, 2.5, 0]], 0.022, 6);
  K.box('black', -0.28, 0.28, 0, 0.1, -0.28, 0.28, 1);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * 6.2832, b = ((i + 1) / 8) * 6.2832, k = i & 1 ? 1 : 0.86, p = (q: number, s: number, y: number): V3 => [Math.cos(q) * r * s, y, Math.sin(q) * r * s];
    K.quad(m, p(b, 1, 2.05), p(a, 1, 2.05), p(a, 0.02, 2.55), p(b, 0.02, 2.55), undefined, k);
    K.quad(m, p(a, 1, 2.05), p(b, 1, 2.05), p(b, 0.02, 2.55), p(a, 0.02, 2.55), undefined, k * 0.5);
    K.quad(m, p(b, 1, 1.9), p(a, 1, 1.9), p(a, 1, 2.05), p(b, 1, 2.05), undefined, k * 0.9);
  }
  K.lathe('steel', 0, 0, [[0.5, 0.7], [0.5, 0.73], [0.02, 0.73]], 12, 1);
  for (const a of [0.6, 2.7, 4.7]) K.lathe('lifewhite', Math.cos(a) * 0.95, Math.sin(a) * 0.95, [[0.2, 0], [0.17, 0.42], [0.01, 0.43]], 8, 1);
}

function* walk(K: Kit): Generator<void> {
  // the wet round the round sheet of water: dark stone, breaking up outwards, pale where it has dried
  const { x, z, r } = FOUNT;
  K.frame(x, z);
  K.ring('lifewet', 0, Y + 0.001, 0, r + 0.045, r + 1.7, 2.4, 60);
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * 6.2832 + 0.1 * hash(i), q = r + 1.7 + 0.7 * hash(i * 3.3);
    lie(K, 'puddle', Math.cos(a) * q, Math.sin(a) * q, 1.25 + 0.7 * hash(i * 7.7), Y + 0.002 + 0.0004 * (i % 5), a + 1.57, 0.62);
  }
  yield;
  for (const [a, q, s] of [[0.75, 1.5, 1.35], [1.05, 1.75, 1.2], [0.42, 1.8, 0.9], [1.42, 1.5, 0.9], [2.2, 1.6, 1.1], [3.0, 1.7, 1.2], [4.2, 1.5, 1.1], [5.1, 1.7, 1.2], [5.8, 1.4, 1.0]]) lie(K, 'lifedry', Math.cos(a) * (r + q), Math.sin(a) * (r + q), s, Y + 0.0055, a + 1.4, 0.5);
  // plates of the inner ring, small jets, the mist where the water comes down
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * 6.2832, q = r * 0.62, px = Math.cos(a) * q, pz = Math.sin(a) * q, h = 0.35 + 0.5 * hash(i * 2.7);
    K.disc('plate', px, Y + 0.012, pz, 0.17, 14);
    for (const t of [0, 1.57]) K.quad('spout', [px - Math.cos(t) * 0.07, Y, pz - Math.sin(t) * 0.07], [px + Math.cos(t) * 0.07, Y, pz + Math.sin(t) * 0.07], [px + Math.cos(t) * 0.07, Y + h, pz + Math.sin(t) * 0.07], [px - Math.cos(t) * 0.07, Y + h, pz - Math.sin(t) * 0.07]);
  }
  yield;
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * 6.2832, q = r - 0.5 + 0.5 * (hash(i) - 0.5), px = Math.cos(a) * q, pz = Math.sin(a) * q, s = 0.42 + 0.3 * hash(i * 5.1);
    for (const t of [a, a + 1.57]) K.quad('spout', [px - Math.cos(t) * s, Y, pz - Math.sin(t) * s], [px + Math.cos(t) * s, Y, pz + Math.sin(t) * s], [px + Math.cos(t) * s, Y + s * 0.8, pz + Math.sin(t) * s], [px - Math.cos(t) * s, Y + s * 0.8, pz - Math.sin(t) * s], [[0, 0.72], [1, 0.72], [1, 0.99], [0, 0.99]], 0.95);
  }
  // the thin black drain crossing the paving, scuffs and chewing gum on the slabs
  K.frame(4499.6, -1559);
  K.flat('black', -8.4, 20.2, 19.2, 19.24, Y + 0.004, 1);
  K.flat('black', -8.4, 20.2, 16.9, 16.93, Y - 0.002, 1);
  for (let i = 0; i < 34; i++) lie(K, hash(i) < 0.6 ? 'lifescuff' : 'lifegum', -7 + 26 * hash(i * 1.9), 1 + 23 * hash(i * 4.7), 0.16 + 0.25 * hash(i * 8.3), Y + 0.006, hash(i * 2.2) * 3, 0.5);
  yield;
  // beside the tunnel: the west bed's tall shrubs, its black hose, stakes to the trees
  K.frame(0, 0);
  for (let i = 0; i < 30; i++) {
    const zz = -1612.4 + 50.6 * ((i + hash(i * 1.3)) / 30);
    clump(K, hash(i * 3.7) < 0.12 ? 'bloom' : 'leaf', 4513.0 - 0.6 * hash(i * 2.9), 0.4, zz, 0.72, 1.5 + 0.7 * hash(i * 6.1), 4000 + i * 19, 9);
    clump(K, 'leaf', 4513.95, 0.12, zz + 0.5, 0.42, 0.42, 6000 + i * 23, 6);
    if (i % 10 === 9) yield;
  }
  K.tube('lifeblack', Array.from({ length: 27 }, (_, i): V3 => [4514.45 + 0.07 * Math.sin(i * 1.7), Y + 0.07, -1613.5 + i * 2]), 0.075, 7);
  yield;
  for (const zz of [-1567.8, -1572.8, -1575.8, -1582, -1588, -1592.7, -1597.6, -1601.6, -1608]) for (let q = 0; q < 3; q++) {
    const a = q * 2.09 + zz;
    K.tube('wood', [[4524.4 + Math.cos(a) * 0.85, 0.2, zz + Math.sin(a) * 0.85], [4524.4 + Math.cos(a) * 0.12, 1.75, zz + Math.sin(a) * 0.12]], 0.035, 5, 1);
  }
  // where the arcs break up: drops in the air over the west side
  K.frame(0, 0);
  for (let i = 0; i < 340; i++) {
    const zz = -1561 - 54.5 * hash(i * 1.37), xx = 4513.6 + 4.6 * hash(i * 2.71) ** 0.8, top = 0.5 + 3.0 * Math.min(1, Math.max(0, (xx - 4513.4) / 4)), yy = Y + 0.15 + top * hash(i * 4.13);
    const s = 0.016 + 0.014 * hash(i * 6.7), u = hash(i * 9.1), a = hash(i * 3.3) * 3.14, dx = Math.cos(a) * s, dz = Math.sin(a) * s;
    K.quad('beads', [xx - dx, yy, zz - dz], [xx + dx, yy, zz + dz], [xx + dx, yy + 0.09, zz + dz], [xx - dx, yy + 0.09, zz - dz], [[0, u], [1, u], [1, u + 0.045], [0, u + 0.045]], 1, UPS);
    if (i % 90 === 89) yield;
  }
  // the drip line under the arcs, dark patches where shoes carry water off, lettering let into the floor
  for (let i = 0; i < 46; i++) lie(K, 'puddle', 4515.6 + (i & 1 ? 7.6 : 0) + 0.5 * hash(i), -1614 + 52 * (i / 46), 0.35 + 0.5 * hash(i * 3.1), Y + 0.003, hash(i * 7) * 3, 0.6);
  yield;
  K.frame(4523.05, -1571, 0, -1);
  K.flat('lifeletters', -1.6, 1.6, -0.18, 0.18, Y + 0.008, 3.2, 0.36);
  yield;
  // masts with cameras on arms
  for (const [mx, mz, s] of [[4511.2, -1566.5, 1], [4526.4, -1597.5, -1], [4512.8, -1633, 1]]) {
    K.frame(mx, mz);
    K.lathe('lifeblack', 0, 0, [[0.16, 0], [0.16, 0.5], [0.09, 0.56], [0.07, 5.4], [0.05, 5.45]], 10, 1);
    K.box('lifeblack', 0, s * 3.4 > 0 ? 3.4 : 0, 4.9, 4.97, -0.035, 0.035);
    if (s < 0) K.box('lifeblack', -3.4, 0, 4.9, 4.97, -0.035, 0.035);
    K.box('lifeblack', s * 3.3 - 0.13, s * 3.3 + 0.13, 4.97, 5.2, -0.24, 0.14, 1, 1.4, '');
    K.lathe('lifewhite', s * 3.2, 0, [[0.03, 4.9], [0.13, 4.84], [0.14, 4.66]], 12, 1);
    K.lathe('lifeblack', s * 3.2, 0, [[0.14, 4.66], [0.12, 4.54], [0.0, 4.49]], 12, 1);
    K.box('steel', -0.16, 0.16, 1.1, 1.75, 0.08, 0.26, 1, 0.9);
  }
  yield;
  // lamp posts with two baskets of flowers each
  for (const lz of [-1577, -1594, -1611.5, -1632]) {
    K.frame(4512.0, lz);
    K.lathe('lifeblack', 0, 0, [[0.11, 0], [0.11, 0.9], [0.06, 1.0], [0.05, 4.6]], 10, 1);
    K.box('lifeblack', -0.06, 0.95, 4.5, 4.58, -0.09, 0.09, 1, 1, '');
    K.card('lamp', 0.2, 0.9, 4.4, 4.5, 0.091);
    for (const s of [-1, 1]) {
      K.tube('lifeblack', [[0, 2.5, 0], [s * 0.42, 2.55, 0]], 0.014, 4);
      K.lathe('soil', s * 0.42, 0, [[0.02, 2.0], [0.2, 2.1], [0.26, 2.3]], 10, 1);
      clump(K, 'bloom', s * 0.42, 2.28, 0, 0.36, 0.34, lz * 3 + s, 8);
      clump(K, 'bloom', s * 0.42, 1.98, 0, 0.3, 0.3, lz * 5 + s, 5);
    }
  }
  yield;
  // decks of timber one over another on the walk's far end
  for (const [dx, dz, w, d, h, t] of [[4513.2, -1622.5, 1.9, 1.0, 0.42, 2], [4513.6, -1627.6, 2.4, 1.2, 0.6, 3], [4513.2, -1636.5, 1.9, 1.0, 0.42, 2], [4526.4, -1636, 1.4, 0.9, 0.42, 2]]) {
    K.frame(dx, dz);
    for (let i = 0; i < t; i++) for (let j = 0; j < 7; j++) K.box('wood', -w + i * 0.35, w - i * 0.35, (h * i) / t + 0.04, (h * (i + 1)) / t, -d + i * 0.3 + (j * 2 * (d - i * 0.3)) / 7, -d + i * 0.3 + ((j + 0.9) * 2 * (d - i * 0.3)) / 7, 1.2, 0.9 + 0.2 * hash(i * 9 + j));
  }
  yield;
  for (const [a, b, m] of [[4513.0, -1644, 'lifepink'], [4526.2, -1643.0, 'lifeblue'], [4512.4, -1648.4, 'lifepink'], [4526.4, -1648.4, 'lifeblue']] as const) (parasol(K, a, b, m), yield);
}

function* event(K: Kit): Generator<void> {
  yield* stage(K);
  for (const [x, z, a, w, s] of [[4533.5, -1607, 0, 4, 'lifegate'], [4530.2, -1611.5, 0, 4, 'lifehelp'], [4536, -1611.5, 0, 12, 'lifehelp'], [4504, -1603, 1.57, 4, ''], [4504, -1598.6, 1.57, 5, ''], [4504, -1592, 1.57, 4, '']] as const) (tent(K, x, z, a, w, s), yield);
  // barriers: a pen before the stage, a line back along the walk
  for (let i = 0; i < 7; i++) barrier(K, 4530.0 + i * 2.2, -1643.6, 0);
  yield;
  for (let i = 0; i < 9; i++) (barrier(K, 4528.9, -1615.6 - i * 2.22, 1.5708), i % 3 === 2 ? yield : 0);
  for (let i = 0; i < 4; i++) barrier(K, 4528.6 + i * 2.2, -1597.4, 0);
  yield;
  // standing notices
  for (const [x, z, a, m, h] of [[4527.9, -1614.4, 0.2, 'lifenotice', 1.8], [4531.9, -1604.2, -0.2, 'lifenotice', 1.8], [4513.9, -1617.6, 0.1, 'liferule', 1.3]] as const) {
    K.frame(x, z, Math.cos(a), Math.sin(a));
    both(K, m, -0.42, 0.42, h - 1.3 + 0.1, h, 0);
    K.tube('steel', [[-0.44, 0, 0], [-0.44, h + 0.03, 0], [0.44, h + 0.03, 0], [0.44, 0, 0]], 0.016, 5);
    for (const s of [-0.44, 0.44]) K.box('steel', s - 0.03, s + 0.03, 0, 0.03, -0.25, 0.25);
  }
  yield;
}

/** What hangs on and stands before the two houses. */
function* fronts(K: Kit): Generator<void> {
  const pad = padOf(SCALE.flat()), w = wallsOf(SCALE)[4], L = w.L;
  K.frame(w.x, w.z, w.ux, w.uz, pad);
  // the pale porch wall that stands out of the front, its blind door, the band's return
  K.box('ashlar', 10.8, 16.9, 0, 3.15, 0.02, 0.4, 2.4);
  K.box('ashlar', 10.8, 16.9, 4.15, 6.3, 0.02, 0.4, 2.4);
  K.box('ashlar', 16.25, 16.9, 3.15, 4.15, 0.02, 0.4, 2.4);
  K.box('steel', 14.2, 15.3, 0.05, 2.35, 0.4, 0.415, 1, 1.05);
  for (const x of [14.2, 15.3]) K.box('concrete', x - 0.02, x + 0.02, 0.05, 2.37, 0.4, 0.425);
  K.card('lifeupright', 1.45, 1.72, 0.9, 2.9, 0.06);
  K.card('lifepaper', 0.85, 1.3, 1.15, 1.75, 0.05);
  // a sun over a cup on the upper window, menus and hours by the doors
  K.card('lifeemblem', L * 0.33, L * 0.33 + 1.35, 15.0, 16.35, 0.0);
  for (const [x, m] of [[5.2, 'lifepaper'], [9.2, 'lifemenu'], [17.6, 'lifepaper']] as const) K.card(m, x, x + 0.42, 1.2, 1.8, 0.03);
  for (let i = 0; i < 9; i++) K.box('lamp', 0.8 + i * 1.9, 0.92 + i * 1.9, 3.1, 3.14, 0.1, 0.22, 1, 1, '');
  yield;
  const p2 = padOf(GLASS.flat()), W = wallsOf(GLASS), g = W[0], bw = g.L / 5;
  K.frame(g.x, g.z, g.ux, g.uz, p2);
  K.card('lifearch', 1.5 * bw - 1.1, 1.5 * bw + 1.1, 3.45, 4.65, 0.03);
  // a menu board on its feet, cloths on trestles with things laid out, pictures by the doors
  for (const [x, m] of [[bw * 0.98, 'lifemenu'], [bw * 2.05, 'lifemenu'], [bw * 3.02, 'lifepaper']] as const) K.card(m, x - 0.25, x + 0.25, 1.2, 2.0, 0.03);
  for (const [x, m] of [[bw * 1.9, 'lifewhite'], [bw * 2.7, 'lifepink'], [bw * 3.5, 'lifewhite']] as const) {
    K.box(m, x - 0.85, x + 0.85, 0.02, 0.76, 1.7, 2.35, 1);
    for (let i = 0; i < 7; i++) K.box(['lifepink', 'lifeblue', 'wood', 'lifecase', 'lifenotice', 'lifewhite', 'lifered'][i], x - 0.75 + i * 0.22, x - 0.62 + i * 0.22, 0.76, 0.84 + 0.18 * hash(i + x), 1.85, 2.15, 0.4);
  }
  // two cameras and their boxes at the corner
  for (const x of [0.35, 0.75]) (K.box('lifewhite', x - 0.05, x + 0.05, 3.6, 3.7, 0, 0.32, 1), K.box('lifewhite', x - 0.08, x + 0.08, 3.5, 3.6, 0.2, 0.42, 1, 0.9, ''));
  K.box('lifeblack', 0.3, 0.8, 2.85, 3.05, 0, 0.14, 1);
  yield;
  // the white waste pipe down the brick flank
  const s = W.reduce((a, b) => (b.ux > 0.8 && b.L > 4 && b.z > -1562 ? b : a), W[1]);
  K.frame(s.x, s.z, s.ux, s.uz, p2);
  K.tube('lifewhite', [[s.L - 2.6, 5.4, 0.16], [s.L - 2.6, 4.1, 0.16], [s.L - 2.3, 3.7, 0.16], [s.L - 2.3, 3.2, 0.16], [s.L - 1.7, 2.9, 0.16], [s.L - 1.7, 0.1, 0.16]], 0.075, 8);
  for (const y of [5.2, 4.2, 2.6, 1.2]) K.box('lifeblack', s.L - (y > 4 ? 2.72 : 1.82), s.L - (y > 4 ? 2.48 : 1.58), y, y + 0.05, 0, 0.26);
  K.box('steel', s.L - 4.3, s.L - 3.4, 0.4, 1.3, 0.05, 0.45, 1, 0.9);
  // on the roof: the frame of a sign, cooling towers, a mast
  K.frame(4488.4, -1562.6, 0, 1, p2);
  for (const x of [0, 1.8]) for (const zz of [0, 0.7]) K.tube('lifeblack', [[x, 22, zz], [x, 25.3, zz]], 0.05, 5);
  for (const y of [22.8, 24, 25.2]) K.tube('lifeblack', [[0, y, 0], [1.8, y, 0], [1.8, y, 0.7], [0, y, 0.7], [0, y, 0]], 0.035, 5);
  K.tube('lifeblack', [[0, 22.8, 0], [1.8, 25.2, 0]], 0.03, 5);
  K.frame(4485.6, -1572, 1, 0, p2);
  for (const zz of [-4, 0, 4]) (K.box('lifecooler', -1.4, 1.4, 22.1, 24.4, zz - 1.4, zz + 1.4, 2.8), K.lathe('steel', 0, zz, [[0.9, 24.4], [0.9, 24.8], [0.75, 24.8]], 14, 1));
  yield;
  // before the houses: an A-board, a cone, a ring of light and a camera on their tripods, folding seats
  for (const [x, z, a] of [[4495.0, -1557.2, 1.3], [4494.4, -1541.5, 1.9]]) {
    K.frame(x, z, Math.cos(a), Math.sin(a));
    for (const q of [1, -1]) {
      const f = (u: number, y: number): V3 => [u * q, y, q * (0.3 - y * 0.22)];
      K.quad('lifesandwich', f(-0.34, 0.05), f(0.34, 0.05), f(0.34, 1.15), f(-0.34, 1.15));
    }
  }
  for (const [x, z] of [[4495.6, -1575.6], [4496.2, -1577.4], [4528.2, -1613.2], [4527.0, -1595.6]]) cone(K, x, z);
  for (const [x, z, ring] of [[4496.4, -1552.6, 0], [4497.6, -1554.2, 1]]) {
    K.frame(x, z, 0.6, 0.8);
    for (let q = 0; q < 3; q++) K.tube('lifeblack', [[Math.cos(q * 2.09) * 0.42, 0, Math.sin(q * 2.09) * 0.42], [0, 1.15, 0]], 0.014, 5);
    K.tube('lifeblack', [[0, 1.1, 0], [0, ring ? 1.75 : 1.42, 0]], 0.02, 6);
    if (ring) K.tube('lamp', Array.from({ length: 17 }, (_, i): V3 => [Math.cos((i / 16) * 6.2832) * 0.2, 1.97 + Math.sin((i / 16) * 6.2832) * 0.2, 0]), 0.022, 6);
    else (K.box('lifeblack', -0.09, 0.09, 1.42, 1.68, -0.25, 0.25, 1, 1, ''), K.tube('lifeblack', [[0, 1.55, 0.25], [0, 1.55, 0.45]], [0.06, 0.08], 10, 1, 1, true), K.box('lifeblack', -0.05, 0.05, 1.68, 1.8, -0.12, 0.16, 1, 1.4, ''));
  }
  yield;
}

/** Up the road: masts at the kerbs with arms over the lanes. */
function* road(K: Kit): Generator<void> {
  const mast = (x: number, z: number, d: number, arm: number, h = 6.4) => {
    K.frame(x, z);
    K.lathe('lifemast', 0, 0, [[0.24, 0], [0.24, 0.9], [0.17, 1.0], [0.12, h + 0.4], [0, h + 0.42]], 10, 1);
    K.tube('lifemast', [[0, h, 0], [d * arm * 0.5, h + 0.12, 0], [d * arm, h + 0.14, 0]], [0.09, 0.07, 0.05], 7);
    K.box('steel', -0.2, 0.2, 1.4, 2.2, 0.12, 0.34, 1, 0.8);
  };
  const disc = (m: string, x: number, y: number, r: number) => {
    // round, facing south to the traffic going north, grey behind
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * 6.2832, b = ((i + 1) / 20) * 6.2832, p = (q: number, z: number): V3 => [x + Math.cos(q) * r, y + Math.sin(q) * r, z], u = (q: number): [number, number] => [0.5 + Math.cos(q) / 2, 0.5 + Math.sin(q) / 2];
      K.quad(m, p(a, 0.1), p(b, 0.1), [x, y, 0.1], [x, y, 0.1], [u(a), u(b), [0.5, 0.5], [0.5, 0.5]]);
      K.quad('steel', p(b, 0.08), p(a, 0.08), [x, y, 0.08], [x, y, 0.08], undefined, 0.8);
    }
  };
  // the camera gantry with the limit
  mast(4573.0, -912, -1, 7.5);
  disc('life50', -2.2, 6.5, 0.45);
  disc('life50', -5.6, 6.5, 0.45);
  K.box('lifecam', -4.9, -3.0, 6.6, 7.0, 0.05, 0.1, 1, 1, '');
  K.box('lifewhite', -6.9, -6.4, 6.65, 6.95, -0.1, 0.45, 1, 1, '');
  K.box('lifewhite', -1.2, -0.7, 6.65, 6.95, -0.1, 0.45, 1, 1, '');
  yield;
  // boards of lights telling the way ahead, green boards of directions
  for (const [x, z, d, m] of [[4548.8, -1105, 1, 'lifevms'], [4573.2, -1240, -1, 'lifevms'], [4573.2, -1020, -1, 'lifeway'], [4573.2, -1165, -1, 'lifeway']] as const) {
    mast(x, z, d, 7, 6.6);
    const a = d * 2.6, b = d * 6.8, l = Math.min(a, b), r = Math.max(a, b);
    K.box('lifeblack', l - 0.06, r + 0.06, 5.9, 7.9, -0.12, 0.08, 1, 1, '');
    K.card(m, l, r, 5.96, 7.84, 0.09);
    if (m === 'lifevms') K.box('steel', l, r, 7.9, 7.98, -0.1, 0.06);
    yield;
  }
  // round signs by themselves on the pavements
  for (const [x, z, m] of [[4573.4, -1062, 'lifeturn'], [4573.4, -1130, 'life50'], [4573.4, -1206, 'lifeturn'], [4573.4, -962, 'lifeturn'], [4548.6, -1010, 'life50'], [4548.6, -1190, 'lifeturn']] as const) {
    K.frame(x, z);
    K.tube('steel', [[0, 0, 0], [0, 3.3, 0]], 0.032, 7);
    disc(m, 0, 3.0, 0.32);
    K.card('lifeplate', -0.3, 0.3, 2.35, 2.6, 0.1);
  }
  yield;
  // a screen on a post at the corner of the plaza before the old city hall
  K.frame(4581.5, -1072, 0.94, 0.34);
  K.lathe('steel', 0, 0, [[0.5, 0], [0.5, 1.2], [0.42, 1.3], [0.42, 11]], 14, 1, 0.9);
  K.box('lifeblack', -5.2, 5.2, 11, 17, -0.7, 0.5, 2, 1, '');
  K.quad('screen', [-5.0, 11.2, 0.51], [5.0, 11.2, 0.51], [5.0, 16.8, 0.51], [-5.0, 16.8, 0.51], [[0, 0.36], [1, 0.36], [1, 0.64], [0, 0.64]]);
  yield;
  // cones along the plaza's kerb, a low black fence round its corner bed
  for (let i = 0; i < 18; i++) cone(K, 4549.2 + 0.3 * hash(i), -922 - i * 3.4 - hash(i * 3));
  for (let i = 0; i < 6; i++) {
    K.frame(4547.2, -986 - i * 2.05, 0, -1);
    K.box('lifeblack', -1, 1, 0.92, 0.98, -0.03, 0.03, 1, 1, '');
    K.box('lifeblack', -1, 1, 0.12, 0.17, -0.02, 0.02);
    for (let j = 0; j <= 14; j++) K.box('lifeblack', -1 + j / 7 - 0.012, -1 + j / 7 + 0.012, 0, 0.94, -0.012, 0.012, 1, 1, 'btu');
  }
  yield;
  // barriers and planters along the crossing
  for (let i = 0; i < 5; i++) barrier(K, 4546.6, -1070 - i * 2.22, 1.5708);
  for (let i = 0; i < 7; i++) {
    K.frame(4574.6, -1000 - i * 7);
    K.box('graniteD', -0.5, 0.5, 0, 0.62, -1.3, 1.3, 1.5);
    K.box('soil', -0.42, 0.42, 0.6, 0.66, -1.2, 1.2, 1);
    for (let j = 0; j < 6; j++) clump(K, j & 1 ? 'bloom' : 'leaf', 0, 0.64, -1 + j * 0.4, 0.4, 0.5, i * 77 + j * 5, 6);
    if (i === 3) yield;
  }
  yield;
}

const FONT = '"Pretendard", "Noto Sans KR", sans-serif';
type D = [number, number, (g: CanvasRenderingContext2D, w: number, h: number) => void];
const plain = (c: string, seed: number, n = 500): D => [64, 64, (g, w, h) => ((g.fillStyle = c), g.fillRect(0, 0, w, h), grain(g, w, h, n, 0.2, rand(seed), 3))];
/** Lines of lettering on a ground: [text, size, x, y, colour?]. */
const sheet = (w: number, h: number, bg: string, fg: string, L: readonly (readonly [string, number, number, number, string?])[], more?: (g: CanvasRenderingContext2D) => void): D => [w, h, (g) => {
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);
  more?.(g);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (const [t, s, x, y, c] of L) ((g.fillStyle = c ?? fg), (g.font = `700 ${s}px ${FONT}`), g.fillText(t, x, y, w - 16));
}];
const lines = (g: CanvasRenderingContext2D, x: number, y: number, w: number, n: number, d: number, c: string, seed = 5) => {
  const r = rand(seed);
  g.fillStyle = c;
  for (let i = 0; i < n; i++) g.fillRect(x, y + i * d, w * (0.45 + r() * 0.55), Math.max(2, d * 0.32));
};

export function pictures(M: PlaceMats) {
  common(M);
  const blobs = (c: string, seed: number, n: number, speck: string): D => [512, 512, (g, w, h) => {
    const r = rand(seed);
    g.clearRect(0, 0, w, h);
    g.fillStyle = c;
    for (let i = 0; i < n; i++) {
      const a = r() * 6.28, q = Math.sqrt(r()) * w * 0.37, s = w * (0.02 + r() * 0.09);
      (g.beginPath(), g.ellipse(w / 2 + Math.cos(a) * q, h / 2 + Math.sin(a) * q * 0.9, s, s * (0.5 + r() * 0.5), r() * 3, 0, 7), g.fill());
    }
    g.globalCompositeOperation = 'source-atop';
    for (let i = 0; i < 9000; i++) ((g.fillStyle = r() < 0.5 ? speck : 'rgba(255,255,255,0.14)'), g.fillRect(r() * w, r() * h, 2, 2));
    g.globalCompositeOperation = 'source-over';
  }];
  M.add({
    lifeblack: plain('#17181a', 141),
    lifewhite: plain('#d2d0c9', 142),
    lifepink: plain('#c58a9a', 143),
    lifeblue: plain('#4a5f8c', 144),
    lifered: plain('#a8452c', 145),
    lifemast: plain('#62686a', 146),
    lifedeck: [256, 256, (g, w, h) => {
      const r = rand(147);
      for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) ((g.fillStyle = `rgb(${46 + r() * 16},${42 + r() * 14},${38 + r() * 12})`), g.fillRect(j * 128, i * 64, 126, 62));
      grain(g, w, h, 4000, 0.24, r, 6);
    }],
    lifecase: [128, 128, (g, w, h) => {
      g.fillStyle = '#2b2d31';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = '#8d9296';
      g.lineWidth = 9;
      g.strokeRect(4, 4, w - 8, h - 8);
      g.fillStyle = '#a5a9ab';
      for (const [x, y] of [[10, 10], [118, 10], [10, 118], [118, 118], [64, 60]]) g.fillRect(x - 8, y - 8, 16, 16);
    }],
    lifetent: [128, 128, (g, w, h) => {
      const f = g.createLinearGradient(0, 0, w, 0);
      f.addColorStop(0, '#c6c7c5');
      f.addColorStop(0.5, '#dedddA');
      f.addColorStop(1, '#c2c4c4');
      g.fillStyle = f;
      g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(110,116,120,0.3)';
      for (let i = 0; i < 9; i++) (g.beginPath(), g.moveTo(i * 16, 0), g.lineTo(64 + (i - 4) * 5, h), g.stroke());
    }],
    lifecooler: [128, 128, (g, w, h) => {
      g.fillStyle = '#c9cbc8';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#8b8f8d';
      for (let i = 0; i < 22; i++) g.fillRect(i * 6, 10, 2, h - 26);
      g.fillStyle = '#a4a8a6';
      g.fillRect(0, h * 0.5, w, 5);
    }],
    lifewet: [512, 512, (g, w, h) => {
      const r = rand(149);
      g.fillStyle = '#2f2f2e';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) ((g.fillStyle = `rgba(${r() < 0.5 ? '18,18,18' : '96,94,88'},0.18)`), g.fillRect((i * w) / 3 + 2, (j * h) / 3 + 2, w / 3 - 4, h / 3 - 4));
      grain(g, w, h, 30000, 0.24, r, 8);
    }],
    lifedry: blobs('#a3a29d', 151, 240, 'rgba(60,60,60,0.3)'),
    lifescuff: [128, 128, (g, w) => {
      const r = rand(152);
      g.clearRect(0, 0, w, w);
      g.strokeStyle = '#a9a8a3';
      for (let i = 0; i < 26; i++) (g.beginPath(), (g.lineWidth = 1 + r() * 2.4), g.moveTo(10 + r() * 40, 40 + r() * 50), g.lineTo(60 + r() * 60, 40 + r() * 50), g.stroke());
    }],
    lifegum: blobs('#3d3d3c', 153, 70, 'rgba(20,20,20,0.3)'),
    lifeshow: sheet(1024, 460, '#17101a', '#ded6c4', [['광장 작은 음악회', 118, 512, 170], ['해 지는 저녁, 돌 위의 노래', 44, 512, 290], ['한강실내악단 · 노을합창단 · 북촌거문고모임', 32, 512, 372, '#a99fb0']], (g) => {
      for (let i = 0; i < 9; i++) ((g.strokeStyle = `rgba(${150 - i * 8},${70 + i * 9},${110 + i * 8},0.5)`), (g.lineWidth = 3), g.beginPath(), g.arc(512, 620, 200 + i * 46, 3.14, 6.28), g.stroke());
    }),
    lifeposter: sheet(1024, 512, '#1a1b20', '#d8d2c6', [['제2회', 34, 150, 62], ['광장 작은 음악회', 104, 512, 190, '#c98593'], ['Little Music on the Square', 40, 512, 290], ['걸어와서 듣는 사흘 · 입장 무료', 36, 512, 372]], (g) => (lines(g, 60, 430, 380, 4, 18, '#8a8790', 7), lines(g, 560, 430, 380, 4, 18, '#8a8790', 8))),
    lifeposter2: sheet(512, 440, '#1a1b20', '#d8d2c6', [['오늘의 순서', 48, 256, 60, '#c98593']], (g) => {
      lines(g, 60, 120, 150, 11, 27, '#b9b3a8', 9);
      lines(g, 260, 120, 200, 11, 27, '#8a8790', 10);
    }),
    lifegate: sheet(512, 64, '#dddcd6', '#33363a', [['A · C 들어오는 곳  ENTRANCE', 38, 256, 34]]),
    lifehelp: sheet(512, 64, '#dddcd6', '#33363a', [['안내 · 물품 보관', 40, 256, 34]]),
    lifenotice: sheet(256, 400, '#d8c3cb', '#4a3440', [['조용한', 46, 128, 60], ['공연장', 46, 128, 112], ['사진은 쉬는 시간에', 24, 128, 170]], (g) => (lines(g, 30, 210, 196, 9, 18, '#8b6d79', 11), (g.fillStyle = '#b86f86'), g.fillRect(0, 380, 256, 20))),
    liferule: sheet(256, 400, '#e0ded6', '#2b3a44', [['물놀이 안전 안내', 28, 128, 40]], (g) => {
      for (let i = 0; i < 4; i++) ((g.strokeStyle = '#8a3a30'), (g.lineWidth = 6), g.beginPath(), g.arc(52, 100 + i * 74, 24, 0, 7), g.moveTo(35, 83 + i * 74), g.lineTo(69, 117 + i * 74), g.stroke(), lines(g, 96, 84 + i * 74, 130, 3, 14, '#5b6870', 12 + i));
    }),
    lifeletters: [1024, 116, (g, w, h) => {
      g.fillStyle = '#55565a';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#b9b8b2';
      g.textBaseline = 'middle';
      g.font = `600 44px ${FONT}`;
      g.fillText('이 자리는 옛 육조거리의 길바닥이 있던 곳입니다', 24, h / 2, w - 48);
    }],
    lifeupright: sheet(64, 480, '#121315', '#efece4', [...'새벽커피'].map((c, i) => [c, 58, 32, 70 + i * 110] as const)),
    lifepaper: sheet(200, 280, '#c8b04c', '#33301f', [['새로 나온', 32, 100, 44], ['보리 라테', 38, 100, 92]], (g) => ((g.fillStyle = '#5d4a24'), g.beginPath(), g.ellipse(100, 178, 44, 40, 0, 0, 7), g.fill(), lines(g, 30, 234, 140, 3, 14, '#6d6130', 21))),
    lifemenu: sheet(200, 320, '#e2dfd5', '#2c2b28', [['차림표', 34, 100, 36]], (g) => (lines(g, 20, 70, 100, 13, 18, '#55524a', 22), lines(g, 146, 70, 34, 13, 18, '#8a5a3c', 23))),
    lifesandwich: sheet(256, 400, '#e4e1d8', '#2d2c2a', [['오늘의 차', 48, 128, 78], ['대추차 6,000', 30, 128, 250], ['유자차 5,500', 30, 128, 296], ['어서 오세요', 26, 128, 350]], (g) => ((g.strokeStyle = '#9c3f2f'), (g.lineWidth = 20), g.strokeRect(10, 10, 236, 380), (g.fillStyle = '#b06a45'), g.beginPath(), g.arc(128, 166, 44, 0, 7), g.fill())),
    lifeemblem: [256, 256, (g, w) => {
      const c = w / 2;
      g.clearRect(0, 0, w, w);
      g.fillStyle = '#cfe0dc';
      g.beginPath();
      g.arc(c, c, 122, 0, 7);
      g.fill();
      g.fillStyle = '#26443f';
      g.beginPath();
      g.arc(c, c, 106, 0, 7);
      g.fill();
      g.fillStyle = '#cfe0dc';
      // a sun coming up out of a cup
      g.beginPath();
      g.arc(c, 118, 34, Math.PI, 0);
      g.fill();
      for (let i = 0; i < 7; i++) (g.save(), g.translate(c, 118), g.rotate(-1.2 + i * 0.4), g.fillRect(-4, -72, 8, 28), g.restore());
      g.beginPath();
      g.moveTo(66, 128);
      g.lineTo(190, 128);
      g.quadraticCurveTo(184, 202, 128, 204);
      g.quadraticCurveTo(72, 202, 66, 128);
      g.fill();
    }],
    lifearch: [512, 280, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      g.fillStyle = '#3a352e';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = '800 76px "Nanum Myeongjo", serif';
      [...'시계다방'].forEach((c, i) => {
        g.save();
        g.translate(w / 2, 380);
        g.rotate((i - 1.5) * 0.36);
        g.fillText(c, 0, -300);
        g.restore();
      });
      g.beginPath();
      g.arc(w / 2, 180, 40, 0, 7);
      g.arc(w / 2, 180, 28, 0, 7, true);
      g.fill();
      g.font = '700 34px "Nanum Myeongjo", serif';
      g.fillText('茶', w / 2, 182);
      g.fillText('since 달밤', w / 2, 250);
    }],
    life50: [256, 256, (g, w) => {
      g.fillStyle = '#e4e2db';
      g.fillRect(0, 0, w, w);
      g.strokeStyle = '#a8322b';
      g.lineWidth = 34;
      g.beginPath();
      g.arc(128, 128, 110, 0, 7);
      g.stroke();
      g.fillStyle = '#1d1e20';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = `800 128px ${FONT}`;
      g.fillText('50', 128, 134);
    }],
    lifeturn: [256, 256, (g, w) => {
      g.fillStyle = '#e4e2db';
      g.fillRect(0, 0, w, w);
      g.strokeStyle = '#1d1e20';
      g.lineWidth = 24;
      g.beginPath();
      g.moveTo(160, 200);
      g.lineTo(160, 116);
      g.arc(128, 116, 32, 0, Math.PI, true);
      g.lineTo(96, 150);
      g.stroke();
      g.strokeStyle = '#a8322b';
      g.lineWidth = 28;
      g.beginPath();
      g.arc(128, 128, 112, 0, 7);
      g.moveTo(50, 50);
      g.lineTo(206, 206);
      g.stroke();
    }],
    lifeplate: sheet(256, 106, '#e0ded6', '#26282b', [['버스 제외', 58, 128, 56]]),
    lifecam: sheet(512, 108, '#c49a3a', '#1f1c14', [['신호·과속 단속', 68, 256, 58]]),
    lifevms: [768, 344, (g, w, h) => {
      g.fillStyle = '#0c0d0e';
      g.fillRect(0, 0, w, h);
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = `700 78px ${FONT}`;
      for (const [t, y, c] of [['세종대로 서행', 74, '#d98a3a'], ['사직로 원활', 172, '#6fae5e'], ['숭례문 정체', 270, '#c4483a']] as const) ((g.fillStyle = c), g.fillText(t, w / 2, y, w - 40));
      // made of points
      g.fillStyle = 'rgba(0,0,0,0.55)';
      for (let i = 0; i < w; i += 6) g.fillRect(i, 0, 2, h);
      for (let i = 0; i < h; i += 6) g.fillRect(0, i, w, 2);
    }],
    lifeway: sheet(768, 344, '#1f5f52', '#e8e8e2', [['경복궁', 74, 384, 74], ['종로', 66, 610, 220], ['서대문', 66, 150, 220], ['세종대로  Sejong-daero', 34, 384, 312]], (g) => {
      g.strokeStyle = '#e8e8e2';
      g.lineWidth = 7;
      g.strokeRect(9, 9, 750, 326);
      g.lineWidth = 18;
      g.beginPath();
      g.moveTo(384, 280);
      g.lineTo(384, 130);
      g.moveTo(270, 220);
      g.lineTo(510, 220);
      g.stroke();
    }),
  }, {
    lifeblack: { pict: 'lifeblack', rough: 0.7, metal: 0.1, snow: true },
    lifewhite: { pict: 'lifewhite', rough: 0.6, snow: true },
    lifepink: { pict: 'lifepink', snow: true, both: true },
    lifeblue: { pict: 'lifeblue', snow: true, both: true },
    lifered: { pict: 'lifered', rough: 0.6 },
    lifemast: { pict: 'lifemast', rough: 0.5, metal: 0.3 },
    lifedeck: { pict: 'lifedeck', snow: true },
    lifecase: { pict: 'lifecase', rough: 0.5, metal: 0.2 },
    lifetent: { pict: 'lifetent', rough: 0.75, both: true, snow: true },
    lifecooler: { pict: 'lifecooler', snow: true },
    lifewet: { pict: 'lifewet', rough: 0.22, env: 0.5, bias: -3 },
    lifedry: { pict: 'lifedry', cut: true, bias: -6 },
    lifescuff: { pict: 'lifescuff', cut: true, bias: -5 },
    lifegum: { pict: 'lifegum', cut: true, bias: -5 },
    lifeshow: { pict: 'lifeshow', rough: 0.4, lit: 1.6 },
    lifeposter: { pict: 'lifeposter', lit: 0.4 },
    lifeposter2: { pict: 'lifeposter2', lit: 0.4 },
    lifegate: { pict: 'lifegate' },
    lifehelp: { pict: 'lifehelp' },
    lifenotice: { pict: 'lifenotice' },
    liferule: { pict: 'liferule' },
    lifeletters: { pict: 'lifeletters', rough: 0.6, bias: -5 },
    lifeupright: { pict: 'lifeupright', lit: 2 },
    lifepaper: { pict: 'lifepaper' },
    lifemenu: { pict: 'lifemenu' },
    lifesandwich: { pict: 'lifesandwich' },
    lifeemblem: { pict: 'lifeemblem', cut: true, bias: -2, lit: 0.8 },
    lifearch: { pict: 'lifearch', cut: true, bias: -2 },
    life50: { pict: 'life50' },
    lifeturn: { pict: 'lifeturn' },
    lifeplate: { pict: 'lifeplate' },
    lifecam: { pict: 'lifecam' },
    lifevms: { pict: 'lifevms', lit: 1.7 },
    lifeway: { pict: 'lifeway', lit: 0.35 },
  });
}

export const PLACES: Place[] = [
  {
    id: 'gwh-walk', x: 4516, z: -1590, show: 190,
    *build(K, M) {
      pictures(M);
      yield* walk(K);
      yield* fronts(K);
    },
    boxes: [
      ...[-1577, -1594, -1611.5, -1632].flatMap((z) => [4512, z, 0, 0.12, 0.12, 4.5]),
      4511.2, -1566.5, 0, 0.17, 0.17, 5, 4526.4, -1597.5, 0, 0.17, 0.17, 5, 4512.8, -1633, 0, 0.17, 0.17, 5,
      4513.2, -1622.5, 0, 1.9, 1.0, 0.42, 4513.6, -1627.6, 0, 2.4, 1.2, 0.6, 4513.2, -1636.5, 0, 1.9, 1.0, 0.42, 4526.4, -1636, 0, 1.4, 0.9, 0.42,
    ],
  },
  {
    id: 'gwh-event', x: 4536, z: -1625, show: 420,
    *build(K, M) {
      pictures(M);
      yield* event(K);
    },
    boxes: [
      4536.4, -1652, 0, 7.2, 4.3, 1.28, 4532.8, -1601.4, 0, 5.3, 0.9, 8.8,
      4536.6, -1643.6, 0, 7.7, 0.05, 1.08, 4528.9, -1624.5, 0, 0.05, 10, 1.08, 4531.9, -1597.4, 0, 4.4, 0.05, 1.08,
    ],
  },
  {
    id: 'gwh-road', x: 4565, z: -1080, show: 420,
    *build(K, M) {
      pictures(M);
      yield* road(K);
    },
    boxes: [
      4573, -912, 0, 0.24, 0.24, 6, 4548.8, -1105, 0, 0.24, 0.24, 6, 4573.2, -1240, 0, 0.24, 0.24, 6, 4573.2, -1020, 0, 0.24, 0.24, 6, 4573.2, -1165, 0, 0.24, 0.24, 6,
      4581.5, -1072, 0, 0.5, 0.5, 11,
      ...Array.from({ length: 7 }, (_, i) => [4574.6, -1000 - i * 7, 0, 0.5, 1.3, 0.62]).flat(),
    ],
  },
];
