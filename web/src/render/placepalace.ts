// The small things of 경복궁's courts that photographs 21-31 show and the halls' own layers do not:
// what tells and forbids, ropes, lamps, trays of water against fire, stone covers in the sand,
// grass in the joints, a wide stair of stands, the bald patches of the front lawn. In 경복궁's
// axes (x along the halls, z to the south); terrace heights as in palacefine.ts SPECS.
import { type Kit, type PlaceMats, type V3, grain, hash, rand } from './placekit';
import type { Place } from './photoplaces';
import { clump, pictures as common } from './placegwh';

const FONT = '"Pretendard", "Noto Sans KR", sans-serif';
/** Halls whose courts are furnished: middle, axis, half length and depth, terrace: height and reach in front. */
const H = {
  sajeong: [4546.035, -2407.602, 0.999, 0.04, 10.4, 7.0, 1.25],
  gangnyeong: [4547.814, -2458.815, 0.999, 0.035, 16.6, 9.0, 1.3],
  gyotae: [4550.841, -2501.449, 0.999, 0.033, 13.9, 8.4, 1.2],
  cheonchu: [4515.349, -2410.24, 0.999, 0.04, 7.0, 4.1, 0.95],
  manchun: [4576.658, -2407.793, 0.999, 0.04, 7.5, 4.1, 0.95],
} as const;

/** Black slab of a pillar with white lines, seen from both sides. */
function pillar(K: Kit, x: number, z: number, yaw: number, y = 0) {
  K.frame(x, z, Math.cos(yaw), Math.sin(yaw));
  K.box('pblack', -0.32, 0.32, y, y + 1.85, -0.09, 0.09, 1);
  K.card('ppillar', -0.29, 0.29, y + 0.12, y + 1.8, 0.095);
  K.quad('ppillar', [0.29, y + 0.12, -0.095], [-0.29, y + 0.12, -0.095], [-0.29, y + 1.8, -0.095], [0.29, y + 1.8, -0.095]);
  K.box('pstone', -0.45, 0.45, y, y + 0.06, -0.25, 0.25, 1.4);
}
/** A sloped board on two legs. */
function lectern(K: Kit, x: number, z: number, yaw: number, y = 0) {
  K.frame(x, z, Math.cos(yaw), Math.sin(yaw));
  for (const s of [-0.42, 0.42]) K.box('pblack', s - 0.035, s + 0.035, y, y + 0.92, -0.06, 0.0, 1);
  K.quad('pboard', [-0.62, y + 0.72, 0.24], [0.62, y + 0.72, 0.24], [0.62, y + 1.12, -0.22], [-0.62, y + 1.12, -0.22]);
  K.quad('pblack', [0.62, y + 0.7, 0.23], [-0.62, y + 0.7, 0.23], [-0.62, y + 1.1, -0.23], [0.62, y + 1.1, -0.23], undefined, 0.6);
}
/** Little board on a wire foot: do not go up, take off shoes. */
function forbid(K: Kit, x: number, z: number, yaw: number, y: number, m = 'pforbid') {
  K.frame(x, z, Math.cos(yaw), Math.sin(yaw));
  K.quad(m, [-0.2, y + 0.02, 0.1], [0.2, y + 0.02, 0.1], [0.2, y + 0.5, 0], [-0.2, y + 0.5, 0]);
  K.quad('pblack', [0.2, y + 0.02, -0.1], [-0.2, y + 0.02, -0.1], [-0.2, y + 0.5, 0], [0.2, y + 0.5, 0]);
}
/** Red fire box with two bottles in it. */
function firebox(K: Kit, x: number, z: number, yaw: number, y = 0) {
  K.frame(x, z, Math.cos(yaw), Math.sin(yaw));
  K.box('pred', -0.3, 0.3, y + 0.05, y + 0.75, -0.16, 0.12, 1);
  K.card('pfire', -0.27, 0.27, y + 0.08, y + 0.72, 0.125);
}
/** Posts of brass with a rope between. */
function rope(K: Kit, P: readonly [number, number][], y: number) {
  for (const [x, z] of P) (K.lathe('pbrass', x, z, [[0.14, y], [0.14, y + 0.03], [0.02, y + 0.05], [0.02, y + 0.85], [0.035, y + 0.88], [0, y + 0.92]], 9, 1));
  for (let i = 0; i + 1 < P.length; i++) {
    const [a, b] = [P[i], P[i + 1]];
    K.tube('prope', Array.from({ length: 7 }, (_, j): V3 => [a[0] + ((b[0] - a[0]) * j) / 6, y + 0.82 - 0.2 * (1 - ((j - 3) / 3) ** 2), a[1] + ((b[1] - a[1]) * j) / 6]), 0.014, 5);
  }
}
/** Frame of dressed stone flush in the sand, slabs in it. */
function cover(K: Kit, x: number, z: number, w: number, d: number) {
  K.frame(x, z, 0.999, 0.04);
  K.flat('pstone', -w, w, -d, d, 0.094, 2.2, 2.2, 0.98);
  for (let i = -1; i <= 1; i++) K.flat('pblack', (i * w) / 1.5 - 0.008, (i * w) / 1.5 + 0.008, -d * 0.8, d * 0.8, 0.1, 1);
  for (const s of [-1, 1]) (K.flat('pblack', -w * 0.86, w * 0.86, s * d * 0.8 - 0.008, s * d * 0.8 + 0.008, 0.1, 1), K.flat('pblack', s * w * 0.86 - 0.008, s * w * 0.86 + 0.008, -d * 0.8, d * 0.8, 0.1, 1));
}
/** Stand of stone for a sun dial: a foot, a shaft, a top. */
function stand(K: Kit, x: number, z: number, y = 0) {
  K.frame(x, z, 0.999, 0.04);
  K.box('pstone', -0.75, 0.75, y, y + 0.28, -0.6, 0.6, 1.6);
  K.box('pstone', -0.26, 0.26, y + 0.28, y + 0.95, -0.26, 0.26, 1.6, 0.96);
  K.box('pstone', -0.36, 0.36, y + 0.95, y + 1.12, -0.36, 0.36, 1.6);
  K.lathe('pbrass', 0, 0, [[0.05, y + 1.12], [0.2, y + 1.22], [0.24, y + 1.36], [0.2, y + 1.34], [0, y + 1.24]], 12, 1);
}
/** Slim mast with a camera and a flood lamp. */
function mast(K: Kit, x: number, z: number, s: number) {
  K.frame(x, z);
  K.lathe('pgrey', 0, 0, [[0.09, 0], [0.09, 0.4], [0.05, 0.5], [0.045, 4.2], [0, 4.22]], 8, 1);
  K.box('pgrey', Math.min(0, s * 0.6), Math.max(0, s * 0.6), 3.95, 4.0, -0.02, 0.02);
  K.box('pwhite', s * 0.55 - 0.07, s * 0.55 + 0.07, 3.78, 3.94, -0.16, 0.14, 1, 1, '');
  K.box('pblack', -0.16, 0.16, 3.2, 3.42, 0.06, 0.18, 1, 1, '');
}
/** Tufts between stones: short blades standing in the joints. */
function* tufts(K: Kit, x0: number, x1: number, z0: number, z1: number, n: number, seed: number): Generator<void> {
  K.frame(0, 0);
  for (let i = 0; i < n; i++) {
    const h = (q: number) => hash(seed + i * 1.37 + q * 11.1), x = x0 + (x1 - x0) * h(1), z = z0 + (z1 - z0) * h(2), a = h(3) * 6.28, l = 0.1 + 0.28 * h(4) ** 2;
    // (a flat smear of green and a few blades)
    const c = Math.cos(a) * l, s = Math.sin(a) * l;
    K.quad('ptuft', [x - c, 0.092, z - s], [x + c, 0.092, z + s], [x + c * 0.9, 0.092 + 0.05 + 0.06 * h(5), z + s * 0.9], [x - c * 0.9, 0.092 + 0.05 + 0.06 * h(5), z - s * 0.9], undefined, 1, [[0, 1, 0], [0, 1, 0], [0, 1, 0], [0, 1, 0]]);
    if (i % 60 === 59) yield;
  }
}

function* court(K: Kit): Generator<void> {
  for (const [k, h] of Object.entries(H)) {
    const [x, z, ux, uz, , b, y] = h, at = (p: number, q: number): [number, number] => [x + ux * p - uz * q, z + uz * p + ux * q], yaw = Math.atan2(uz, ux);
    const big = b > 5, w = h[4];
    // signs on the terrace, ropes over the open middle, fire boxes at the corners
    for (const p of big ? [-w * 0.55, -w * 0.25, w * 0.25, w * 0.55] : [-w * 0.4, w * 0.4]) (forbid(K, ...at(p, b - 1.2), yaw, y + 0.02, p < 0 ? 'pforbid' : 'pshoes'));
    for (const s of [-1, 1]) firebox(K, ...at(s * (w - 1.7), b - 1.35), yaw, y);
    K.frame(x, z, ux, uz);
    if (big) rope(K, [[-3.4, b - 1.0], [-1.9, b - 1.0], [-0.4, b - 1.0], [1.1, b - 1.0], [2.6, b - 1.0], [3.9, b - 1.0]], y);
    lectern(K, ...at(w * 0.72, b + (k === 'gangnyeong' ? 8.2 : 5.0)), yaw);
    yield;
  }
  // the court of 사정전 and that of 강녕전: stone covers, dial, pillars, masts
  for (const [x, z, w, d] of [[4534.5, -2399.6, 1.7, 1.15], [4557.6, -2396.4, 1.6, 1.1], [4531, -2392.4, 0.7, 0.5], [4528.5, -2405, 1.2, 0.8], [4536.4, -2437.5, 1.4, 0.9], [4560.5, -2436, 1.4, 0.9], [4537.4, -2485.5, 1.2, 0.8], [4563, -2483.6, 1.2, 0.8]]) cover(K, x, z, w, d);
  stand(K, 4554.4, -2396.9);
  stand(K, 4557.7, -2444.7);
  yield;
  pillar(K, 4552.0, -2441.9, 0.03);
  pillar(K, 4539.4, -2391.4, 0.04);
  pillar(K, 4557.5, -2481.0, 0.03);
  mast(K, 4531.6, -2388.6, 1);
  mast(K, 4569.0, -2424.0 - 3.4, -1);
  mast(K, 4527.0, -2479.6, 1);
  yield;
  // lamps hung in the gates' middle bays, wires along the beam
  for (const [x, z, y] of [[4545.71, -2386.56, 3.75], [4546.3, -2424.24, 3.5], [4550.3, -2475.05, 3.4]]) for (const s of [-1.7, 1.7]) {
    K.frame(x + s, z);
    K.tube('pblack', [[0, y + 0.5, 0], [0, y, 0]], 0.01, 4);
    K.lathe('pred', 0, 0, [[0.03, y + 0.02], [0.07, y], [0.075, y - 0.2], [0, y - 0.2]], 10, 1);
  }
  yield;
  // sand swept against the kerbs, footprints darker along the ways
  for (let i = 0; i < 70; i++) {
    const g = i % 3, x = [4546, 4547.4, 4549.6][g] + (hash(i * 3.1) - 0.5) * [26, 34, 26][g], z = [-2395, -2437, -2484][g] + (hash(i * 5.7) - 0.5) * 9, s = 0.5 + hash(i * 7.9) * 1.1, a = hash(i) * 3, c = Math.cos(a) * s, n = Math.sin(a) * s;
    K.frame(x, z);
    K.quad('pscuff', [-c + n * 0.6, 0.09, -n - c * 0.6], [-c - n * 0.6, 0.09, -n + c * 0.6], [c - n * 0.6, 0.09, n + c * 0.6], [c + n * 0.6, 0.09, n - c * 0.6]);
  }
  yield;
  // sprigs at the feet of the terraces and in the ways' joints
  for (let i = 0; i < 40; i++) {
    const s = i & 1 ? 1 : -1, t = hash(i * 2.3);
    K.frame(0, 0);
    clump(K, 'leaf', 4546 + s * (5 + t * 9), 0.08, -2396.6 + 0.3 * hash(i), 0.1, 0.12, i * 9, 2);
  }
  yield;
}

function* yard(K: Kit): Generator<void> {
  // the great court: grass between the stones, bronze rings for awnings, signs, masts, cones at the stair
  yield* tufts(K, 4549, 4584, -2322, -2284, 620, 11);
  yield* tufts(K, 4503, 4538, -2322, -2284, 420, 12);
  for (let i = 0; i < 10; i++) {
    const x = 4543.2 + (i & 1 ? 1 : -1) * (9 + (i >> 1) * 1.8), z = -2309 + (i % 5) * 1.3;
    K.frame(x, z);
    K.tube('pblack', Array.from({ length: 9 }, (_, j): V3 => [Math.cos((j / 8) * 6.2832) * 0.09, 0.12, Math.sin((j / 8) * 6.2832) * 0.09]), 0.014, 5);
  }
  yield;
  for (const [x, z, a] of [[4552.6, -2316, 0], [4534, -2316, 0], [4562.5, -2290, 0.2], [4521.5, -2291, -0.2]]) lectern(K, x, z, a);
  for (const [x, z] of [[4549.6, -2318.4], [4536.8, -2318.3], [4540.6, -2321.2], [4546.4, -2321.3]]) forbid(K, x, z, 0, 0.08);
  for (const [x, z, s] of [[4575.5, -2285.5, -1], [4512, -2284.7, 1], [4577, -2330, -1], [4510, -2329, 1]]) mast(K, x, z, s);
  yield;
}

function* lawn(K: Kit): Generator<void> {
  // before 광화문: tan paving of the way round the lawn, old stones laid along it, netted bald patches, cones
  K.frame(0, 0);
  for (let i = 0; i < 46; i++) {
    const x = 4552 + 34 * hash(i * 1.7), z = -2038 + 20 * hash(i * 4.3), s = 0.5 + 0.8 * hash(i * 9.1), a = hash(i * 3.3) * 3, c = Math.cos(a) * s, n = Math.sin(a) * s;
    K.quad('pbald', [x - c + n * 0.55, 0.132, z - n - c * 0.55], [x - c - n * 0.55, 0.132, z - n + c * 0.55], [x + c - n * 0.55, 0.132, z + n + c * 0.55], [x + c + n * 0.55, 0.132, z + n - c * 0.55]);
  }
  yield;
  for (let i = 0; i < 9; i++) {
    K.frame(4549.6 + 0.25 * hash(i), -2036 + i * 2.0, Math.cos(1.5 + 0.2 * hash(i * 5)), Math.sin(1.5));
    K.box('pstone', -0.8 - 0.2 * hash(i * 2), 0.8, 0, 0.16 + 0.12 * hash(i * 7), -0.3, 0.28, 1.6, 0.85 + 0.2 * hash(i * 6));
  }
  yield;
  for (const [x, z] of [[4552.6, -2050.2], [4553.6, -2050.6], [4516.8, -2049.8]]) {
    K.frame(x, z);
    K.box('pred', -0.19, 0.19, 0, 0.04, -0.19, 0.19, 1);
    K.lathe('pred', 0, 0, [[0.14, 0.04], [0.09, 0.34]], 10, 1);
    K.lathe('pwhite', 0, 0, [[0.09, 0.34], [0.065, 0.5]], 10, 1);
    K.lathe('pred', 0, 0, [[0.065, 0.5], [0.025, 0.7], [0, 0.7]], 10, 1);
  }
  lectern(K, 4557.5, -2046.5, 0.05);
  lectern(K, 4512, -2046.5, -0.05);
  yield;
}

type D = [number, number, (g: CanvasRenderingContext2D, w: number, h: number) => void];
const plain = (c: string, seed: number, n = 500, a = 0.2): D => [64, 64, (g, w, h) => ((g.fillStyle = c), g.fillRect(0, 0, w, h), grain(g, w, h, n, a, rand(seed), 3))];
export function pictures(M: PlaceMats) {
  common(M);
  const rows = (g: CanvasRenderingContext2D, x: number, y: number, w: number, n: number, d: number, c: string, seed: number) => {
    const r = rand(seed);
    g.fillStyle = c;
    for (let i = 0; i < n; i++) g.fillRect(x, y + i * d, w * (0.5 + 0.5 * r()), Math.max(2, d * 0.35));
  };
  const say = (g: CanvasRenderingContext2D, t: string, s: number, x: number, y: number, c: string, al: CanvasTextAlign = 'center') => ((g.fillStyle = c), (g.textAlign = al), (g.textBaseline = 'middle'), (g.font = `700 ${s}px ${FONT}`), g.fillText(t, x, y));
  const spots = (c: string, seed: number, n: number, net: boolean): D => [256, 256, (g, w, h) => {
    const r = rand(seed);
    g.clearRect(0, 0, w, h);
    for (let i = 0; i < n; i++) {
      const a = r() * 6.28, q = Math.sqrt(r()) * w * 0.4;
      g.fillStyle = c;
      g.globalAlpha = 0.5 + 0.5 * r();
      g.fillRect(w / 2 + Math.cos(a) * q, h / 2 + Math.sin(a) * q, 2 + r() * 5, 2 + r() * 4);
    }
    g.globalAlpha = 1;
    if (!net) return;
    g.strokeStyle = 'rgba(30,38,26,0.9)';
    g.lineWidth = 1.6;
    for (let i = 60; i < 200; i += 9) (g.beginPath(), g.moveTo(i, 70 + 20 * r()), g.lineTo(i + 6, 186 - 20 * r()), g.moveTo(66 + 20 * r(), i), g.lineTo(190 - 20 * r(), i + 5), g.stroke());
  }];
  M.add({
    pblack: plain('#232527', 301),
    pgrey: plain('#54585a', 302),
    pwhite: plain('#cfcdc6', 303),
    pred: plain('#8f2c22', 304),
    pbrass: plain('#8a6f3e', 305),
    prope: [32, 64, (g, w, h) => {
      g.fillStyle = '#6d2a26';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = '#94473c';
      g.lineWidth = 4;
      for (let i = -4; i < 12; i++) (g.beginPath(), g.moveTo(0, i * 8), g.lineTo(w, i * 8 + 16), g.stroke());
    }],
    pstone: [256, 256, (g, w, h) => {
      const r = rand(306);
      g.fillStyle = '#b0a48b';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 40; i++) ((g.fillStyle = `rgba(${r() < 0.5 ? '96,86,68' : '206,196,172'},0.07)`), g.beginPath(), g.ellipse(r() * w, r() * h, 10 + r() * 40, 6 + r() * 20, r() * 3, 0, 7), g.fill());
      grain(g, w, h, 9000, 0.24, r, 3);
    }],
    ppillar: [192, 560, (g, w, h) => {
      g.fillStyle = '#26292b';
      g.fillRect(0, 0, w, h);
      say(g, '안내', 46, w / 2, 58, '#ddd9ce');
      g.strokeStyle = '#b9b4a6';
      g.lineWidth = 3;
      // a plan of courts, one in another
      for (let i = 0; i < 4; i++) g.strokeRect(30 + i * 9, 110 + i * 40, 132 - i * 18, 34);
      rows(g, 28, 300, 136, 12, 18, '#9a978d', 21);
    }],
    pboard: [512, 256, (g, w, h) => {
      g.fillStyle = '#35393a';
      g.fillRect(0, 0, w, h);
      say(g, '이 집에 대하여', 34, 28, 40, '#e0dccf', 'left');
      rows(g, 28, 78, 220, 8, 19, '#aaa79c', 22);
      rows(g, 270, 78, 210, 5, 19, '#8f8c82', 23);
      g.strokeStyle = '#aaa79c';
      g.lineWidth = 3;
      (g.beginPath(), g.moveTo(290, 218), g.quadraticCurveTo(375, 170, 462, 218), g.lineTo(290, 218), g.moveTo(310, 218), g.lineTo(310, 236), g.moveTo(442, 218), g.lineTo(442, 236), g.stroke());
    }],
    pforbid: [160, 200, (g, w, h) => {
      g.fillStyle = '#dcd8cc';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = '#9c2f27';
      g.lineWidth = 11;
      (g.beginPath(), g.arc(80, 72, 46, 0, 7), g.moveTo(48, 40), g.lineTo(112, 104), g.stroke());
      say(g, '들어가지', 28, 80, 146, '#2b2a28');
      say(g, '마십시오', 28, 80, 178, '#2b2a28');
    }],
    pshoes: [160, 200, (g, w, h) => {
      g.fillStyle = '#4a3324';
      g.fillRect(0, 0, w, h);
      say(g, '올라서지', 30, 80, 60, '#ded4bd');
      say(g, '마십시오', 30, 80, 98, '#ded4bd');
      rows(g, 26, 130, 108, 3, 18, '#b3a68a', 24);
    }],
    pfire: [128, 160, (g, w, h) => {
      g.fillStyle = '#a3352a';
      g.fillRect(0, 0, w, h);
      say(g, '소화기', 32, 64, 30, '#e4ded2');
      for (const x of [34, 76]) ((g.fillStyle = '#74201a'), g.fillRect(x, 66, 26, 76), (g.fillStyle = '#1f1f1f'), g.fillRect(x + 6, 54, 14, 12), (g.fillStyle = '#d8d2c4'), g.fillRect(x + 4, 90, 18, 22));
    }],
    ptuft: [128, 64, (g, w, h) => {
      const r = rand(307);
      g.clearRect(0, 0, w, h);
      for (let i = 0; i < 70; i++) {
        const x = 8 + r() * 112;
        g.strokeStyle = ['#53692f', '#68803a', '#7d8a45', '#41552a'][(r() * 4) | 0];
        g.lineWidth = 2 + r() * 2;
        (g.beginPath(), g.moveTo(x, h), g.quadraticCurveTo(x + r() * 6 - 3, h * 0.6, x + r() * 22 - 11, h * (0.05 + 0.6 * r())), g.stroke());
      }
    }],
    pscuff: spots('rgba(150,122,82,0.62)', 308, 900, false),
    pbald: spots('#4c5a34', 309, 700, true),
  }, {
    pblack: { pict: 'pblack', rough: 0.7 },
    pgrey: { pict: 'pgrey', rough: 0.6, metal: 0.2 },
    pwhite: { pict: 'pwhite', rough: 0.6 },
    pred: { pict: 'pred', rough: 0.55 },
    pbrass: { pict: 'pbrass', rough: 0.4, metal: 0.7 },
    prope: { pict: 'prope' },
    pstone: { pict: 'pstone', snow: true, bias: -2 },
    ppillar: { pict: 'ppillar' },
    pboard: { pict: 'pboard' },
    pforbid: { pict: 'pforbid' },
    pshoes: { pict: 'pshoes' },
    pfire: { pict: 'pfire' },
    ptuft: { pict: 'ptuft', cut: true, both: true },
    pscuff: { pict: 'pscuff', cut: true, bias: -8 },
    pbald: { pict: 'pbald', cut: true, bias: -6 },
  });
}

const place = (id: string, x: number, z: number, show: number, f: (K: Kit) => Generator<void>, boxes: number[]): Place => ({
  id, x, z, show, boxes,
  *build(K, M) {
    pictures(M);
    yield* f(K);
  },
});
export const PLACES: Place[] = [
  place('palace-courts', 4546, -2440, 130, court, [
    4554.4, -2396.9, 0, 0.75, 0.6, 1.1, 4557.7, -2444.7, 0, 0.75, 0.6, 1.1, 4552, -2441.9, 0, 0.34, 0.12, 1.85, 4539.4, -2391.4, 0, 0.34, 0.12, 1.85, 4557.5, -2481, 0, 0.34, 0.12, 1.85,
    4531.6, -2388.6, 0, 0.09, 0.09, 4, 4569, -2427.4, 0, 0.09, 0.09, 4, 4527, -2479.6, 0, 0.09, 0.09, 4,
  ]),
  place('palace-yard', 4544, -2305, 120, yard, [4575.5, -2285.5, 0, 0.09, 0.09, 4, 4512, -2284.7, 0, 0.09, 0.09, 4, 4577, -2330, 0, 0.09, 0.09, 4, 4510, -2329, 0, 0.09, 0.09, 4]),
  place('palace-front', 4550, -2035, 130, lawn, []),
];
