// What stands on the ground at 종각 (photographs 17, 18), the north mouth of 인사동길 (02) and over
// the roofs beside 세종대로 80 (34), counted in those photographs: terraces with timber seats and
// clipped hedges, a pink kiosk, cafe tables, roped posts, a planted corner under a green parasol,
// signal masts, tall conifers; tactile blocks, a painted road, a pen of blue barriers, a bicycle,
// crates, chains, plates with names; ducts, tanks, aerials, roof beds. Sizes are read off them.
import { type Kit, type PlaceMats, type V3, grain, hash, rand, wallsOf } from './placekit';
import type { Place } from './photoplaces';
import { clump } from './placegwh';
import { barrier, both, cone, lie, parasol, pictures as common } from './placegwhlife';
import { HOUSE } from './placeinsa';
import { padOf } from './terrain';

const Y = 0.075, FONT = '"Pretendard", "Noto Sans KR", sans-serif';

/** A conifer clipped by nothing: a narrow cone of soft tiers, `h` high. */
function conifer(K: Kit, x: number, z: number, h: number, r: number, seed: number) {
  K.frame(x, z);
  K.tube('wood', [[0, 0, 0], [0, h * 0.5, 0], [0, h * 0.96, 0]], [0.16, 0.1, 0.02], 7, 1, 0.6);
  const n = Math.round(h * 5);
  for (let i = 0; i < n; i++) {
    const f = (i + 0.5) / n, q = r * (1 - f) ** 0.7 * (0.55 + 0.45 * hash(seed + i)), a = i * 2.4;
    clump(K, 'leaf', Math.cos(a) * q * 0.7, h * (0.1 + 0.88 * f), Math.sin(a) * q * 0.7, 0.35 + q * 0.6, 0.9, seed + i * 13, 4);
  }
}
/** A pine: leaning stem, flat pads of needles. */
function pine(K: Kit, x: number, z: number, h: number, seed: number) {
  K.frame(x, z);
  const lean = (hash(seed) - 0.5) * 1.6, P = (f: number): V3 => [lean * f + 0.25 * Math.sin(f * 5 + seed), h * f, 0.3 * Math.sin(f * 4)];
  K.tube('ybark', [P(0), P(0.25), P(0.5), P(0.75), P(1)], [0.17, 0.14, 0.11, 0.08, 0.03], 8, 1);
  const n = 15;
  for (let i = 0; i < n; i++) {
    const f = 0.44 + 0.56 * (i / (n - 1)), p = P(f), a = i * 2.4 + seed, l = (1.55 - f) * 1.9 * (0.7 + 0.5 * hash(seed + i)), e: V3 = [p[0] + Math.cos(a) * l, p[1] + 0.3, p[2] + Math.sin(a) * l], m: V3 = [(p[0] + e[0]) / 2, p[1] + 0.1, (p[2] + e[2]) / 2];
    K.tube('ybark', [p, m, e], [0.055, 0.04, 0.02], 5, 1);
    clump(K, 'leaf', e[0], e[1] - 0.15, e[2], 1.25, 0.6, seed + i * 31, 10);
    if (i % 2) clump(K, 'leaf', m[0], m[1] + 0.1, m[2], 0.9, 0.5, seed + i * 17, 6);
  }
}
/** A round broadleaf: short stem, five limbs, a full crown `r` wide. */
function round(K: Kit, x: number, z: number, h: number, r: number, seed: number) {
  K.frame(x, z);
  const c = h - r * 0.9;
  K.tube('ybark', [[0, 0, 0], [0.06, c * 0.5, 0.04], [0, c, 0]], [0.16, 0.12, 0.09], 8, 1);
  for (let i = 0; i < 5; i++) {
    const a = i * 1.257 + seed;
    K.tube('ybark', [[0, c * 0.72, 0], [Math.cos(a) * r * 0.55, c + 0.3 * r, Math.sin(a) * r * 0.55]], [0.07, 0.02], 5, 1);
  }
  for (let i = 0; i < 26; i++) {
    const v = 1 - (2 * (i + 0.5)) / 26, q = Math.sqrt(1 - v * v) * r * (0.72 + 0.2 * hash(seed + i)), a = i * 2.4;
    clump(K, 'leaf', Math.cos(a) * q, c + v * r * 0.8 - 0.35 * r, Math.sin(a) * q, 0.62 * r, 0.62 * r, seed + i * 13, 6);
  }
}
function post(K: Kit, P: [number, number][], y = 0) {
  for (const [x, z] of P) K.lathe('ybrass', x, z, [[0.13, y], [0.13, y + 0.03], [0.02, y + 0.05], [0.02, y + 0.88], [0, y + 0.92]], 8, 1);
  for (let i = 0; i + 1 < P.length; i++) K.tube('lifeblack', Array.from({ length: 6 }, (_, j): V3 => [P[i][0] + ((P[i + 1][0] - P[i][0]) * j) / 5, y + 0.8 - 0.16 * (1 - (j / 2.5 - 1) ** 2), P[i][1] + ((P[i + 1][1] - P[i][1]) * j) / 5]), 0.012, 4);
}
/** Three lamps in a row or four, hooded, hung from an arm; looks along +z of the frame. */
function signal(K: Kit, x: number, y: number, z: number, n: number) {
  K.box('lifeblack', x, x + n * 0.36, y, y + 0.36, z - 0.09, z + 0.05, 1, 1, '');
  for (let i = 0; i < n; i++) {
    const c = x + 0.18 + i * 0.36;
    K.tube('lifeblack', [[c, y + 0.18, z + 0.05], [c, y + 0.18, z + 0.3]], 0.15, 12);
    K.card(i === n - 1 ? 'ygreen' : 'yglass', c - 0.12, c + 0.12, y + 0.06, y + 0.3, z + 0.056);
  }
}

/** Before the building at 종각's west (photograph 18). */
function* front(K: Kit): Generator<void> {
  const z1 = -1447.0;
  // two terraces, a hedge at the wall side, stepped timber seats to the pavement
  for (const [a, b] of [[4910, 4926], [4951, 4965]]) {
    K.frame(0, 0);
    K.box('graniteD', a, b, 0, 0.42, z1 - 0.75, z1 - 0.1, 1.5);
    K.box('soil', a + 0.1, b - 0.1, 0.42, 0.46, z1 - 0.7, z1 - 0.15, 1);
    for (let i = 0; i < (b - a) * 2.2; i++) clump(K, 'leaf', a + 0.3 + i / 2.2, 0.42, z1 - 0.42, 0.42, 0.42, a + i * 7, 6);
    for (let j = 0; j < 4; j++) K.box('ywood', a, b, 0.36, 0.42, z1 - 0.1 + j * 0.14, z1 + 0.02 + j * 0.14, 1.6, 0.92 + 0.12 * hash(j + a));
    for (let x = a + 0.3; x < b; x += 2) K.box('lifeblack', x, x + 0.06, 0, 0.36, z1 - 0.1, z1 + 0.42);
    yield;
  }
  // tables on the pavement by the glass, posts with ropes, two boards, bins
  for (let i = 0; i < 6; i++) {
    const x = 4928.6 + i * 1.75 + (i > 2 ? 9.5 : 0), z = -1447.9;
    K.frame(x, z);
    K.lathe('lifeblack', 0, 0, [[0.24, 0], [0.24, 0.03], [0.025, 0.05], [0.025, 0.7]], 9, 1);
    K.lathe('ywood', 0, 0, [[0.34, 0.7], [0.34, 0.74], [0, 0.74]], 14, 1);
    for (const s of [-0.58, 0.58]) {
      K.box('ywood', s - 0.2, s + 0.2, 0.43, 0.47, -0.2, 0.2, 1);
      K.box('ywood', s + Math.sign(s) * 0.18 - 0.015, s + Math.sign(s) * 0.18 + 0.015, 0.47, 0.84, -0.19, 0.19, 1);
      for (const [p, q] of [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]]) K.box('lifeblack', s + p - 0.012, s + p + 0.012, 0, 0.43, q - 0.012, q + 0.012);
    }
    K.lathe('lifewhite', 0.1, 0.06, [[0.03, 0.74], [0.04, 0.83], [0, 0.83]], 8, 1);
  }
  yield;
  K.frame(0, 0);
  post(K, [[4943.6, -1446.6], [4945.4, -1446.6], [4947.2, -1446.6], [4949.0, -1446.6]]);
  for (const [x, a] of [[4936.2, 0.2], [4950.0, -0.3]]) {
    K.frame(x, -1446.7, Math.cos(a), Math.sin(a));
    both(K, 'lifesandwich', -0.32, 0.32, 0.08, 1.12, 0, 0.03);
    for (const s of [-0.3, 0.3]) K.box('lifeblack', s - 0.02, s + 0.02, 0, 0.1, -0.2, 0.2);
  }
  // the pink kiosk with its grid of small doors, a counter under its eave
  K.frame(4969.5, -1447.35);
  K.box('ypink', -1.4, 1.4, 0, 2.9, -1.0, 0.9, 2);
  K.card('ylockers', -1.25, 1.25, 0.7, 2.3, 0.91);
  K.box('ypink', -1.55, 1.55, 2.9, 3.05, -1.1, 1.35, 2, 0.95, '');
  K.card('ykiosk', -1.3, 1.3, 2.42, 2.82, 0.915);
  K.box('ypink', -1.3, 1.3, 0.62, 0.68, 0.9, 1.2, 2, 0.9, '');
  yield;
  // bins, a bollard row, pines at the corner, a dark patch and lids in the road and the walk
  for (const [x, m] of [[4933.4, 'lifeblack'], [4934.1, 'steel']] as const) (K.frame(x, -1444.0), K.box(m, -0.28, 0.28, 0.05, 1.0, -0.28, 0.28, 1), K.box('lifeblack', -0.2, 0.2, 0.78, 0.9, 0.28, 0.285, 1, 0.4));
  for (const [x, z, h] of [[4973.5, -1447.4, 6.2], [4977.0, -1446.9, 7.0], [4981.0, -1447.5, 5.8]]) (pine(K, x, z, h, x), clump(K, 'leaf', 0.9, 0.05, 0.1, 0.8, 0.8, x * 3, 9), clump(K, 'bloom', -0.9, 0.05, 0.2, 0.6, 0.6, x * 5, 7));
  yield;
  K.frame(4938, -1439.4);
  K.flat('ypatch', -4.2, 3.4, -1.5, 1.6, 0.012, 2);
  for (const [x, z, r] of [[4936, -1440.6, 0.33], [4952.4, -1440.9, 0.33], [4920.5, -1443.4, 0.3], [4944.4, -1443.7, 0.36], [4962, -1443.4, 0.3]]) (K.frame(x, z), K.disc('ylid', 0, z < -1442 ? Y + 0.012 : 0.02, 0, r, 22));
  for (let i = 0; i < 40; i++) (K.frame(4906 + 78 * hash(i * 2.1), -1446.2 + 4 * hash(i * 5.3)), lie(K, hash(i) < 0.5 ? 'lifegum' : 'yleaves', 0, 0, 0.18 + 0.3 * hash(i * 7.1), Y + 0.01, hash(i * 3) * 3, 0.6));
  yield;
}

/** The corner south-west of the tower (photograph 17). */
function* corner(K: Kit): Generator<void> {
  const cx = 5049, cz = -1366;
  K.frame(cx, cz);
  for (const [r, h] of [[2.6, 0.38]]) (K.lathe('granite', 0, 0, [[r, 0], [r, h], [r - 0.25, h], [r - 0.25, h - 0.06]], 32, 1.5), K.disc('soil', 0, h - 0.06, 0, r - 0.24, 24));
  for (let i = 0; i < 44; i++) {
    const a = i * 2.4, q = 2.15 * Math.sqrt((i + 0.5) / 44);
    clump(K, ['leaf', 'leaf', 'bloom', 'ygold'][i % 4], Math.cos(a) * q, 0.32, Math.sin(a) * q, 0.42, 0.45 + 0.5 * hash(i) * (1.2 - q / 2.6), i * 17, 7);
    if (i % 15 === 14) yield;
  }
  parasol(K, 5051.6, -1361.2, 'ygreencloth', 2.0);
  parasol(K, 5050.4, -1371.4, 'ygreencloth', 1.8);
  yield;
  // signal mast: its arm over the road, plates seen from behind, cabinet, the red figure
  K.frame(5053.4, -1365);
  K.lathe('ygrey', 0, 0, [[0.2, 0], [0.2, 0.3], [0.13, 0.36], [0.09, 6.9], [0, 6.92]], 12, 1);
  K.tube('ygrey', [[0, 5.9, 0], [3, 6.5, 0], [8.2, 7.0, 0]], [0.08, 0.07, 0.045], 8);
  K.tube('ygrey', [[0, 5.1, 0], [6.6, 5.2, 0]], 0.04, 6);
  signal(K, 5.4, 6.45, 0.1, 4);
  for (const x of [3.4, 5.1]) (K.tube('steel', [[x, 5.45, 0.02], [x, 5.45, 0.06]], 0.42, 20, 1, 1, true), K.box('steel', x - 0.42, x + 0.42, 4.62, 5.0, 0.02, 0.05, 1, 1, ''));
  K.box('ygrey', -0.36, -0.02, 0.35, 1.7, 0.12, 0.5, 1);
  K.card('lifepaper', -0.32, -0.08, 1.05, 1.4, 0.505);
  K.box('lifeblack', 0.12, 0.44, 2.5, 3.2, -0.05, 0.12, 1, 1, '');
  K.card('yman', 0.15, 0.41, 2.86, 3.16, 0.125);
  yield;
  // lids, tactile strip at the kerb, seats, cones
  for (const [x, z, r] of [[5052.6, -1357.2, 0.42], [5046.4, -1359, 0.33], [5055.4, -1373, 0.33]]) (K.frame(x, z), K.disc('ylid', 0, Y + 0.012, 0, r, 22));
  K.frame(5046.5, -1356.6);
  K.flat('ytactile', 0, 7.2, 0, 0.6, Y + 0.01, 0.3);
  for (let i = 0; i < 3; i++) (K.frame(5044.8, -1360 - i * 2.6), K.box('granite', -0.3, 0.3, 0, 0.44, -0.8, 0.8, 1.5));
  for (const [x, z] of [[5047.6, -1361.7], [5048.4, -1361.4]]) cone(K, x, z);
  yield;
  // the tall conifers before the round tower, and shrubs at their feet
  for (const [i, [x, z, h]] of [[5102.0, -1452.4, 15.5], [5107.0, -1449.6, 17.5], [5108.4, -1455.0, 14.5], [5113.0, -1446.8, 13]].entries()) {
    conifer(K, x, z, h, 2.2, i * 100 + 7);
    for (let j = 0; j < 5; j++) clump(K, j === 2 ? 'bloom' : 'leaf', Math.cos(j * 1.3) * 1.4, 0.04, Math.sin(j * 1.3) * 1.1, 0.7, 0.8, i * 50 + j, 7);
    yield;
  }
}

/** The mouth of 인사동길 (photograph 02, taken from the road north of it, so x runs to the left). */
function* insa(K: Kit): Generator<void> {
  // the kerbed point of the pavement with its yellow blocks in steps
  K.frame(5108.6, -2003.6, -0.994, 0.11);
  for (const [i, [a, n]] of [[0, 9], [1, 7], [2, 6], [3, 3], [4, 3]].entries()) K.flat('ytactile', i === 0 ? -1.5 : a * 0.3 - 0.3, i === 0 ? n * 0.3 - 1.5 : a * 0.3 - 0.3 + n * 0.3, -i * 0.3, -i * 0.3 + 0.3, Y + 0.02, 0.3);
  yield;
  // letters painted on the dark stone, worn; patches of the pale bands; lids and a small grating
  K.frame(5106.2, -1997.4, -0.9, 0.44);
  K.flat('ypaint', -2.4, 2.4, -2.1, 2.1, Y + 0.02, 4.8, 4.2);
  K.frame(5103.0, -2001.2);
  K.flat('igrate', -0.35, 0.35, -0.2, 0.2, Y + 0.022, 0.42);
  for (const [x, z] of [[5092.4, -2001.4], [5098.6, -1997.2], [5110.2, -1994.4], [5106, -1983]]) (K.frame(x, z), K.disc('ylid', 0, Y + 0.022, 0, 0.32, 22));
  yield;
  // chains from the posts to the boards
  for (const [a, b] of [[[5091.0, 0.95, -2001.4], [5093.4, 1.0, -2000.3]], [[5102.6, 0.95, -2002.8], [5100.6, 1.0, -2000.8]]] as [V3, V3][]) for (const y of [0, -0.42]) {
    K.frame(0, 0);
    K.tube('steel', Array.from({ length: 9 }, (_, j): V3 => [a[0] + ((b[0] - a[0]) * j) / 8, a[1] + y - 0.22 * (1 - (j / 4 - 1) ** 2), a[2] + ((b[2] - a[2]) * j) / 8]), 0.016, 5);
  }
  // a pen of blue barriers with things under covers in it
  for (const [x, z, a] of [[5104.0, -1986.4, 0.35], [5101.9, -1987.2, 0.35], [5100.8, -1986.3, 1.9], [5105.1, -1984.6, 1.9]]) {
    K.frame(x, z, Math.cos(a), Math.sin(a));
    both(K, 'ysafe', -1.05, 1.05, 0.12, 1.05, 0, 0.02);
    K.tube('steel', [[-1.08, 0, 0], [-1.08, 1.1, 0], [1.08, 1.1, 0], [1.08, 0, 0]], 0.02, 6);
    for (const s of [-0.8, 0.8]) K.box('steel', s - 0.03, s + 0.03, 0, 0.05, -0.28, 0.28);
  }
  for (const [x, z, s, m] of [[5102.4, -1985.4, 0.55, 'lifewhite'], [5103.3, -1984.9, 0.5, 'ytarp'], [5103.9, -1985.6, 0.4, 'lifewhite'], [5102.9, -1984.3, 0.45, 'ytarp']] as const) (K.frame(x, z), K.lathe(m, 0, 0, [[s * 0.9, 0], [s, s * 0.6], [s * 0.7, s * 1.5], [s * 0.2, s * 1.8], [0, s * 1.75]], 9, 1));
  yield;
  // a bicycle against the wall, stacks of crates, bottles of gas, a mat
  K.frame(5108.2, -1979.3, 0.88, -0.48);
  for (const s of [-0.52, 0.52]) {
    K.tube('lifeblack', Array.from({ length: 15 }, (_, j): V3 => [s + Math.cos((j / 14) * 6.2832) * 0.32, 0.34 + Math.sin((j / 14) * 6.2832) * 0.32, 0]), 0.018, 5);
    for (let j = 0; j < 6; j++) K.tube('steel', [[s, 0.34, 0], [s + Math.cos(j * 1.047) * 0.31, 0.34 + Math.sin(j * 1.047) * 0.31, 0]], 0.003, 3);
  }
  K.tube('ytarp', [[-0.52, 0.34, 0], [-0.32, 0.78, 0], [0.36, 0.8, 0], [0.02, 0.32, 0], [-0.32, 0.78, 0]], 0.018, 6);
  K.tube('ytarp', [[-0.52, 0.34, 0], [0.02, 0.32, 0]], 0.012, 5);
  K.tube('ytarp', [[0.52, 0.34, 0], [0.34, 0.95, 0]], 0.016, 5);
  K.tube('lifeblack', [[0.3, 0.98, -0.26], [0.36, 0.98, 0], [0.3, 0.98, 0.26]], 0.014, 5);
  K.box('lifeblack', -0.42, -0.2, 0.88, 0.93, -0.06, 0.06, 1, 1, '');
  for (let i = 0; i < 7; i++) {
    K.frame(5105.2 + (i % 3) * 0.5, -1978.1 - (i % 3) * 0.28, 0.88, -0.48);
    const y = Math.floor(i / 3) * 0.28;
    K.box('ycrate', -0.23, 0.23, y, y + 0.27, -0.17, 0.17, 0.5);
  }
  yield;
  // plates and boards at the foot of the tower and the house: names, a menu, hours; a palm in a pot
  for (const [x, z, a, m, w, h] of [[5100.4, -1976.6, 0.44, 'yplate', 0.45, 1.7], [5097.8, -1978.2, 0.44, 'lifemenu', 0.35, 1.3], [5112.2, -1980.4, -0.5, 'lifesandwich', 0.33, 1.1], [5099.4, -1977.9, 0.44, 'lifepaper', 0.3, 0.9]] as const) {
    K.frame(x, z, -Math.cos(a), -Math.sin(a));
    K.box('lifeblack', -w - 0.03, w + 0.03, 0.05, h + 0.03, -0.05, 0.03, 1);
    K.card(m, -w, w, 0.1, h, 0.035);
    K.box('lifeblack', -w, w, 0, 0.05, -0.2, 0.2);
  }
  for (const [x, z] of [[5101.6, -1977.4], [5094.6, -1974.2], [5088.6, -1971.4]]) {
    K.frame(x, z);
    K.lathe('graniteD', 0, 0, [[0.24, 0], [0.32, 0.5], [0.28, 0.5], [0.27, 0.45]], 14, 1);
    K.tube('wood', [[0, 0.4, 0], [0.04, 1.4, 0]], 0.05, 6);
    for (let i = 0; i < 9; i++) {
      const p = i * 0.7;
      K.quad('leaf', [0, 1.35, 0], [Math.cos(p) * 0.5, 1.75, Math.sin(p) * 0.5], [Math.cos(p + 0.25) * 0.85, 1.4, Math.sin(p + 0.25) * 0.85], [Math.cos(p + 0.5) * 0.4, 1.45, Math.sin(p + 0.5) * 0.4]);
    }
  }
  yield;
  // on the house: coloured film along the shop's glass, papers, a red fire box, plates, blades; a flue over the roof
  const w = wallsOf(HOUSE).find((q) => q.z < -1972.5 && Math.abs(q.L - 11.4) < 0.5);
  if (w) {
    K.frame(w.x, w.z, w.ux, w.uz, padOf(HOUSE.flat()));
    for (let i = 0; i < 4; i++) K.card('yfilm', 1.0 + i * 1.9, 2.75 + i * 1.9, 1.0, 1.85, 0.03, [[(i % 4) / 4, 0], [(i % 4) / 4 + 0.25, 0], [(i % 4) / 4 + 0.25, 1], [(i % 4) / 4, 1]]);
    K.box('yfilmband', 0.95, 8.55, 0.3, 0.62, 0.0, 0.03, 1);
    K.box('lifered', 0.3, 0.62, 1.5, 1.85, 0.1, 0.26, 1);
    K.card('lifepaper', 0.28, 0.6, 1.0, 1.4, 0.13);
    K.card('lifemenu', 8.62, 8.95, 1.0, 1.7, 0.03);
    for (const [y, m] of [[3.2, 'lifepaper'], [4.3, 'lifesandwich']] as const) (K.box('lifeblack', w.L - 0.12, w.L - 0.04, y, y + 0.95, 0.05, 0.75, 1, 1, ''), K.quad(m, [w.L - 0.125, y + 0.03, 0.08], [w.L - 0.125, y + 0.03, 0.72], [w.L - 0.125, y + 0.92, 0.72], [w.L - 0.125, y + 0.92, 0.08]));
    K.tube('steel', [[7.4, 11, -3], [7.4, 12.8, -3]], 0.16, 9, 1, 1, true);
  }
  yield;
  // broad steps and a rail to the tower's door, low hedges along its foot
  K.frame(5090.6, -1969.0, -0.9, -0.44);
  for (let i = 0; i < 3; i++) K.box('granite', -2.4, 2.4, i * 0.14, (i + 1) * 0.14, -0.9, 0.55 - i * 0.32, 1.5);
  for (const s of [-2.3, 0, 2.3]) K.tube('steel', [[s, 0.05, 0.6], [s, 0.9, 0.6], [s, 1.3, -0.6], [s, 0.4, -0.6]], 0.022, 6);
  K.frame(0, 0);
  for (let i = 0; i < 26; i++) {
    const f = i / 25;
    if (Math.abs(f - 0.55) < 0.14) continue;
    clump(K, 'leaf', 5079 + 20 * f, 0.05, -1964.4 - 10.1 * f, 0.5, 0.62, i * 19, 7);
  }
  yield;
  // the lamps on the arm that carries the sign, and two more plates
  K.frame(5108.8, -2008.4, -1, 0);
  signal(K, 7.3, 5.95, 0.05, 3);
  K.box('ygrey', 0.12, 0.5, 1.0, 1.7, -0.15, 0.15, 1);
  for (let i = 0; i < 26; i++) (K.frame(5088 + 24 * hash(i * 3.3), -2000 + 18 * hash(i * 6.1)), lie(K, hash(i) < 0.6 ? 'lifegum' : 'yleaves', 0, 0, 0.15 + 0.25 * hash(i * 9.7), Y + 0.018, i, 0.6));
  yield;
}

/** Roofs, aerials and planting that the window over 세종대로 looks down on (photograph 34). */
function* roofs(K: Kit): Generator<void> {
  const LET = padOf([4456.7, -676.6, 4456.6, -685.8, 4467.7, -686.0, 4467.4, -695.5, 4476.7, -695.9, 4477.0, -687.4, 4480.3, -687.5, 4480.4, -677.0]);
  const h = 11.15, unit = (x: number, z: number, y: number, s = 1) => {
    K.box('lifewhite', x - 0.48 * s, x + 0.48 * s, y + 0.12, y + 1.05 * s, z - 0.2, z + 0.2, 1);
    K.tube('lifeblack', [[x - 0.12, y + 0.6, z + 0.2], [x - 0.12, y + 0.6, z + 0.215]], 0.3 * s, 14, 1, 1, true);
    for (const q of [-0.35, 0.35]) K.box('steel', x + q - 0.03, x + q + 0.03, y, y + 0.12, z - 0.2, z + 0.2);
  };
  K.frame(4470, -681.5, 1, 0, LET);
  for (let i = 0; i < 7; i++) unit(-10 + i * 1.5, -2.6, h);
  for (let i = 0; i < 4; i++) unit(2 + i * 1.7, 3.6, h);
  K.lathe('ytank', 7.5, -2.5, [[1.0, h], [1.0, h + 1.8], [0.5, h + 2.1], [0, h + 2.12]], 18, 1);
  for (const z of [-0.6, 0.2]) K.tube('steel', [[-9, h + 0.4, z], [2.5, h + 0.4, z], [2.5, h + 0.9, z], [6.4, h + 0.9, z]], 0.13, 8);
  for (let i = 0; i < 9; i++) (K.box('graniteD', -9 + i * 1.3, -8 + i * 1.3, h, h + 0.4, 4.0, 4.5, 1.2), clump(K, i % 3 ? 'leaf' : 'bloom', -8.5 + i * 1.3, h + 0.35, 4.25, 0.5, 0.6, i * 23, 7));
  yield;
  const st = padOf([4459.5, -646.2, 4453.0, -648.0, 4454.4, -653.7, 4457.0, -673.2, 4465.4, -672.3, 4465.5, -668.8, 4466.4, -668.5, 4467.0, -666.5, 4467.1, -658.9, 4464.0, -650.5]);
  K.frame(4460, -662, 0, 1, st);
  for (let i = 0; i < 6; i++) unit(-7 + i * 1.6, 2.2, 11.7);
  K.box('ygrey', -9.5, -6.6, 11.6, 14.1, -2.4, 1.2, 2);
  K.box('lifeblack', -8.6, -7.7, 11.6, 13.6, 1.2, 1.23, 1, 0.8);
  K.tube('steel', [[-5, 12.2, -1.6], [5, 12.2, -1.6], [5, 12.2, 1]], 0.17, 8);
  for (let i = 0; i < 12; i++) clump(K, 'leaf', -5 + i * 0.9, 11.62, 3.4, 0.5, 0.7, 500 + i * 9, 6);
  yield;
  // aerials and dishes over the two towers
  for (const [x, z, y, o] of [[4485, -704, 44.8, padOf([4472.6, -697.3, 4472.6, -712.8, 4488.6, -720.5, 4498.0, -709.2, 4498.3, -708.3, 4491.9, -690.3, 4478.0, -689.0, 4477.5, -697.5])], [4417, -674, 43.6, padOf([4415.4, -661.0, 4407.0, -680.2, 4420.8, -687.0, 4426.9, -674.2, 4424.9, -673.0, 4427.1, -662.2])]] as const) {
    K.frame(x, z, 1, 0, o);
    for (const [p, q, l] of [[-2, 0, 6], [1.5, 1, 4.2], [2.4, -1.4, 5.1]]) {
      K.tube('steel', [[p, y, q], [p, y + l, q]], 0.05, 5);
      for (let i = 1; i < 4; i++) K.box('steel', p - 0.5, p + 0.5, y + l - i * 0.5, y + l - i * 0.5 + 0.03, q - 0.015, q + 0.015);
    }
    K.lathe('lifewhite', 0, -2, [[0.02, y + 0.8], [0.5, y + 1.0], [0.75, y + 1.4]], 14, 1);
  }
  yield;
  // pines and round trees along the pavement before the houses, their beds, a line of parked bicycles
  for (const [i, [x, z]] of [[4487.0, -664], [4486.4, -671], [4487.6, -678.5], [4486.6, -657.5], [4488.0, -684.8]].entries()) {
    pine(K, x, z, 7.6 + hash(i * 3) * 1.6, 900 + i * 7);
    for (let j = 0; j < 6; j++) clump(K, j === 3 ? 'bloom' : 'leaf', Math.cos(j) * 1.2, 0.05, Math.sin(j) * 1.6, 0.6, 0.6, 60 + i * 30 + j, 7);
    yield;
  }
  for (const [i, [x, z]] of [[4488.4, -667.6], [4485.6, -674.8], [4488.6, -681.6], [4485.2, -661.0], [4489.2, -654.2], [4486.2, -688.4]].entries()) {
    round(K, x, z, 5.2 + hash(i * 5) * 1.8, 1.7 + hash(i * 9) * 0.5, 1200 + i * 41);
    yield;
  }
}

type D = [number, number, (g: CanvasRenderingContext2D, w: number, h: number) => void];
const plain = (c: string, seed: number, n = 500): D => [64, 64, (g, w, h) => ((g.fillStyle = c), g.fillRect(0, 0, w, h), grain(g, w, h, n, 0.2, rand(seed), 3))];
export function pictures(M: PlaceMats) {
  common(M);
  const text = (g: CanvasRenderingContext2D, t: string, s: number, x: number, y: number, c: string) => ((g.fillStyle = c), (g.textAlign = 'center'), (g.textBaseline = 'middle'), (g.font = `800 ${s}px ${FONT}`), g.fillText(t, x, y));
  M.add({
    ygrey: plain('#5d6163', 401),
    ybrass: plain('#8d7a4a', 402),
    ypink: plain('#b8677c', 403),
    ygreencloth: plain('#2f4a3d', 404),
    ytarp: plain('#3c5a7c', 405),
    ytank: plain('#4f7a86', 406),
    ygold: [128, 128, (g, w, h) => {
      const r = rand(407);
      g.clearRect(0, 0, w, h);
      for (let i = 0; i < 260; i++) ((g.fillStyle = ['#5f7a34', '#49632b', '#b98f34', '#c7a24a', '#a5533a'][(r() * 5) | 0]), g.beginPath(), g.ellipse(r() * w, h * (0.1 + 0.88 * r()), 3 + r() * 4, 2 + r() * 3, r() * 3, 0, 7), g.fill());
    }],
    ybark: [128, 128, (g, w, h) => {
      const r = rand(408);
      g.fillStyle = '#7a5440';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 240; i++) ((g.fillStyle = r() < 0.5 ? 'rgba(48,32,24,0.5)' : 'rgba(168,122,92,0.4)'), g.fillRect(r() * w, r() * h, 4 + r() * 10, 2 + r() * 6));
    }],
    ywood: [256, 256, (g, w, h) => {
      const r = rand(409);
      for (let i = 0; i < 8; i++) {
        const t = 0.9 + 0.2 * r();
        g.fillStyle = `rgb(${128 * t},${92 * t},${62 * t})`;
        g.fillRect(0, i * 32, w, 31);
        for (let j = 0; j < 9; j++) ((g.fillStyle = 'rgba(60,38,22,0.22)'), g.fillRect(r() * w, i * 32 + r() * 30, 40 + r() * 120, 1));
      }
    }],
    ylockers: [512, 320, (g, w, h) => {
      g.fillStyle = '#5b2e3a';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 10; i++) for (let j = 0; j < 7; j++) ((g.fillStyle = (i * 3 + j) % 5 ? '#b0627a' : '#8d4a5e'), g.fillRect(8 + i * 50, 8 + j * 44, 44, 38), (g.fillStyle = '#3a1c25'), g.fillRect(42 + i * 50, 24 + j * 44, 5, 9));
    }],
    ykiosk: [512, 80, (g, w, h) => ((g.fillStyle = '#d8b9c1'), g.fillRect(0, 0, w, h), text(g, '책 우편함', 52, w / 2, h / 2 + 2, '#5b2e3a'))],
    ypatch: [256, 256, (g, w, h) => {
      g.fillStyle = '#3c3d3f';
      g.fillRect(0, 0, w, h);
      grain(g, w, h, 12000, 0.24, rand(410), 2);
    }],
    ylid: [256, 256, (g, w) => {
      g.fillStyle = '#4b3a31';
      g.fillRect(0, 0, w, w);
      g.strokeStyle = '#2b211c';
      g.lineWidth = 8;
      for (const r of [122, 92, 34]) (g.beginPath(), g.arc(128, 128, r, 0, 7), g.stroke());
      g.fillStyle = '#6d584b';
      for (let i = 0; i < 24; i++) for (const r of [48, 64, 80, 106]) (g.beginPath(), g.arc(128 + Math.cos(i * 0.2618 + r) * r, 128 + Math.sin(i * 0.2618 + r) * r, 5, 0, 7), g.fill());
    }],
    yleaves: [128, 128, (g, w, h) => {
      const r = rand(411);
      g.clearRect(0, 0, w, h);
      for (let i = 0; i < 26; i++) ((g.fillStyle = ['#7d6a38', '#8f6f3a', '#5f6a34', '#6b4a2c'][(r() * 4) | 0]), g.beginPath(), g.ellipse(20 + r() * 88, 20 + r() * 88, 6, 3, r() * 3, 0, 7), g.fill());
    }],
    ytactile: [128, 128, (g, w) => {
      g.fillStyle = '#c69332';
      g.fillRect(0, 0, w, w);
      g.strokeStyle = '#8a6420';
      g.lineWidth = 2;
      g.strokeRect(0, 0, w, w);
      for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) {
        const x = 11 + i * 21.2, y = 11 + j * 21.2;
        (g.fillStyle = '#8f6821', g.beginPath(), g.arc(x + 1.5, y + 2, 7.5, 0, 7), g.fill());
        (g.fillStyle = '#d6a848', g.beginPath(), g.arc(x, y, 6.5, 0, 7), g.fill());
      }
    }],
    ypaint: [512, 448, (g, w, h) => {
      const r = rand(412);
      g.clearRect(0, 0, w, h);
      g.fillStyle = g.strokeStyle = '#b9b8b3';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = `800 190px ${FONT}`;
      g.fillText('천천', w / 2, 120);
      g.lineWidth = 16;
      (g.beginPath(), g.ellipse(w / 2, 320, 150, 104, 0, 0, 7), g.stroke());
      g.fillText('20', w / 2, 326);
      g.globalCompositeOperation = 'destination-out';
      for (let i = 0; i < 900; i++) (g.beginPath(), g.arc(r() * w, r() * h, 1 + r() * 4, 0, 7), g.fill());
      g.globalCompositeOperation = 'source-over';
    }],
    ysafe: [512, 220, (g, w, h) => {
      g.fillStyle = '#2e5490';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#d8d8d2';
      g.fillRect(0, 74, w, 72);
      text(g, '안전 먼저', 58, w / 2, 112, '#2e5490');
      g.strokeStyle = 'rgba(16,30,56,0.4)';
      for (let i = 0; i < 9; i++) (g.beginPath(), g.moveTo(i * 60, 0), g.quadraticCurveTo(i * 60 + 18, 110, i * 60 - 8, h), g.stroke());
    }],
    yfilm: [512, 128, (g, w, h) => {
      ['#3b7f95', '#a9793a', '#9c4a45', '#4b6b9c'].forEach((c, i) => {
        g.fillStyle = c;
        g.fillRect(i * 128, 0, 128, h);
        g.fillStyle = 'rgba(232,228,214,0.9)';
        (g.beginPath(), g.ellipse(i * 128 + 40, 74, 22 + i * 3, 32, 0.2, 0, 7), g.fill());
        text(g, ['삼각김밥', '갓 내린 커피', '1+1', '얼음컵'][i], 25, i * 128 + 74, 26, '#efeadc');
        for (let j = 0; j < 3; j++) g.fillRect(i * 128 + 74, 58 + j * 18, 40 - j * 8, 7);
      });
      void w;
    }],
    yfilmband: plain('#5fa3ad', 415),
    ycrate: [128, 64, (g, w, h) => {
      g.fillStyle = '#2f6c94';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#17384e';
      for (let i = 0; i < 6; i++) for (const y of [12, 36]) g.fillRect(7 + i * 20, y, 13, 16);
    }],
    yplate: [256, 480, (g, w, h) => {
      g.fillStyle = '#3a3d40';
      g.fillRect(0, 0, w, h);
      text(g, '한붓빌딩', 42, w / 2, 44, '#dcd9cf');
      ['9 새물결신문', '7 물레 건축', '5 종이와 먹', '4 참한그릇', '3 고요 치과', '2 꽃마루 카페', '1 관리실'].forEach((t, i) => ((g.fillStyle = i & 1 ? '#474b4f' : '#515559'), g.fillRect(14, 86 + i * 54, w - 28, 48), text(g, t, 26, w / 2, 111 + i * 54, '#cfccc2')));
    }],
    yglass: plain('#1d2422', 413),
    ygreen: plain('#3fae8c', 414),
    yman: [64, 64, (g) => {
      g.fillStyle = '#160d0c';
      g.fillRect(0, 0, 64, 64);
      g.fillStyle = '#d2432f';
      (g.beginPath(), g.arc(32, 14, 6, 0, 7), g.fill());
      g.fillRect(24, 22, 16, 18);
      g.fillRect(25, 40, 6, 18);
      g.fillRect(33, 40, 6, 18);
    }],
  }, {
    ygrey: { pict: 'ygrey', rough: 0.6, metal: 0.2 },
    ybrass: { pict: 'ybrass', rough: 0.4, metal: 0.6 },
    ypink: { pict: 'ypink', snow: true },
    ygreencloth: { pict: 'ygreencloth', snow: true, both: true },
    ytarp: { pict: 'ytarp' },
    ytank: { pict: 'ytank', snow: true },
    ygold: { pict: 'ygold', cut: true, both: true },
    ybark: { pict: 'ybark' },
    ywood: { pict: 'ywood', snow: true },
    ylockers: { pict: 'ylockers' },
    ykiosk: { pict: 'ykiosk', lit: 0.8 },
    ypatch: { pict: 'ypatch', snow: true, bias: -4 },
    ylid: { pict: 'ylid', rough: 0.6, metal: 0.4, bias: -7 },
    yleaves: { pict: 'yleaves', cut: true, bias: -6 },
    ytactile: { pict: 'ytactile', snow: true, bias: -6 },
    ypaint: { pict: 'ypaint', cut: true, bias: -6 },
    ysafe: { pict: 'ysafe' },
    yfilm: { pict: 'yfilm', lit: 0.7 },
    yfilmband: { pict: 'yfilmband' },
    ycrate: { pict: 'ycrate' },
    yplate: { pict: 'yplate' },
    yglass: { pict: 'yglass', rough: 0.3 },
    ygreen: { pict: 'ygreen', lit: 2 },
    yman: { pict: 'yman', lit: 2 },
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
  place('jongno-walk', 4942, -1446, 200, front, [4918, -1447.05, 0, 8, 0.75, 0.42, 4958, -1447.05, 0, 7, 0.75, 0.42, 4969.5, -1447.4, 0, 1.45, 1.0, 3, ...[4973.5, 4977, 4981].flatMap((x) => [x, -1447.3, 0, 0.18, 0.4, 5])]),
  place('jongno-corner', 5062, -1395, 260, corner, [5049, -1366, 0, 2.2, 2.2, 0.38, 5053.4, -1365, 0, 0.2, 0.2, 6, ...[[5102, -1452.4], [5107, -1449.6], [5108.4, -1455], [5113, -1446.8]].flatMap(([x, z]) => [x, z, 0, 0.18, 0.18, 6])]),
  place('insa-walk', 5099, -1990, 180, insa, [5103, -1985.6, -0.35, 2.2, 1.2, 1.1, ...[[5101.6, -1977.4], [5094.6, -1974.2], [5088.6, -1971.4]].flatMap(([x, z]) => [x, z, 0, 0.3, 0.3, 1.2])]),
  place('sejong-roofs', 4472, -680, 320, roofs, [[4487.0, -664], [4486.4, -671], [4487.6, -678.5], [4486.6, -657.5], [4488.0, -684.8]].flatMap(([x, z]) => [x, z, 0, 0.18, 0.18, 6])),
];
