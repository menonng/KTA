// The ground 숭례문 stands in (the gate itself: render/landmarks.ts). The outlines of its sand, grass
// and stone walk are OpenStreetMap's, (c) OpenStreetMap contributors, ODbL 1.0; what they look like is
// after a Mapillary street photograph of 2026 (looked at only): a dark steel railing with a clipped
// hedge behind it along the street, grey stone with darker bands, boards on two legs, a broad low pine,
// and the city wall going away to the south-east. Heights and sizes are read off it, not measured.
import type { PlaceMats, V3, Kit } from './placekit';
import { hash, rand } from './placekit';
import type { Place } from './photoplaces';
import { sprigs } from './placeseoullo';
import { lawnCanvas } from './parks';
import { SUNGNYE } from './parkground';
import { vegDoy } from './seasonveg';

type P = [number, number];
const SAND: P[] = [[4386.3, -296.9], [4380.9, -301.4], [4370.7, -298.7], [4367.6, -298.7], [4367.5, -294.6], [4369.2, -294.2], [4370.4, -293.7], [4371.4, -292.6], [4372, -291], [4372, -289.7], [4371.7, -288.4], [4354, -266.7], [4353.6, -266], [4353.3, -265.2], [4350, -254.8], [4367.7, -242.2], [4394.5, -276], [4395.5, -276.7], [4396.3, -276.9], [4397.5, -276.6], [4398.5, -275.9], [4399.3, -274.9], [4399.8, -273.8], [4399.9, -272.6], [4400.4, -227.6], [4407, -226.7], [4406.5, -230.7], [4406.5, -278.5], [4400.7, -283.8], [4396.9, -287.5], [4393.6, -290.6], [4391.1, -292.9]];
const GRASS: P[][] = [
  [[4394.5, -276], [4367.7, -242.2], [4384.3, -229.5], [4379.4, -222.5], [4382, -220.9], [4391.3, -225], [4398.4, -217.5], [4382.6, -203.7], [4388.5, -199.8], [4407.4, -219.7], [4407, -226.5], [4400.4, -227.6], [4399.9, -272.6], [4399.8, -273.8], [4399.3, -274.9], [4398.5, -275.9], [4397.5, -276.6], [4396.3, -276.9], [4395.5, -276.7]],
  [[4410.4, -283.4], [4410, -284.6], [4413.3, -288.1], [4414.3, -287.5], [4419.9, -281.8], [4419.8, -279.9], [4421, -279.4], [4416.7, -240.3], [4416.3, -235.2], [4413.6, -233.3], [4413, -231.7], [4408, -232.7], [4408.2, -253], [4408.2, -271.7], [4408.4, -277.5]],
  [[4367.3, -298.6], [4364.8, -300.2], [4361.1, -299.5], [4357.8, -292.8], [4354.1, -285.7], [4349.4, -268.3], [4340.5, -230.6], [4342.1, -229.1], [4349.1, -252.9], [4350, -254.8], [4353.3, -265.2], [4353.6, -266], [4354, -266.7], [4371.7, -288.4], [4372, -289.7], [4372, -291], [4371.4, -292.6], [4370.4, -293.7], [4369.2, -294.2], [4367.5, -294.6]],
  [[4370.2, -228.2], [4371.1, -230.5], [4371.2, -231.6], [4371.1, -232.3], [4370.7, -233.1], [4360.4, -240.1], [4359.4, -240.6], [4358.4, -240.8], [4357.4, -240.7], [4356.6, -240.2], [4355.8, -238.9], [4350.4, -215.8], [4384.7, -194.1], [4388.5, -199.8], [4382.6, -203.7], [4381.4, -204.8], [4381.9, -206.9], [4370.4, -213.4], [4371, -214.8], [4361.5, -220.2], [4367.6, -229.8]],
  [[4392, -322.2], [4395.5, -317], [4394.7, -316.1], [4396.6, -314.2], [4398.5, -316], [4409.1, -326.2], [4404.4, -326.4], [4401.2, -326], [4394.9, -323.6]],
];

/** A level outline laid as strips between its corners' z, cut so it follows the land. */
export function lay(K: Kit, m: string, p: P[], y: number, U: number, step = 4) {
  const zs = [...new Set(p.map((q) => q[1]))].sort((a, b) => a - b), rows: number[] = [];
  for (let i = 0; i + 1 < zs.length; i++) for (let n = Math.ceil((zs[i + 1] - zs[i]) / step), j = 0; j < n; j++) rows.push(zs[i] + ((zs[i + 1] - zs[i]) * j) / n);
  rows.push(zs[zs.length - 1]);
  for (let r = 0; r + 1 < rows.length; r++) {
    const a = rows[r], b = rows[r + 1], c = (a + b) / 2, hit: [number, number, number][] = [];
    for (let i = 0; i < p.length; i++) {
      const [x0, z0] = p[i], [x1, z1] = p[(i + 1) % p.length];
      if (z0 > c === z1 > c) continue;
      const at = (z: number) => x0 + ((x1 - x0) * (z - z0)) / (z1 - z0);
      hit.push([at(c), at(a), at(b)]);
    }
    hit.sort((s, t) => s[0] - t[0]);
    for (let i = 0; i + 1 < hit.length; i += 2) {
      const [, l0, l1] = hit[i], [, r0, r1] = hit[i + 1], n = Math.max(1, Math.ceil((hit[i + 1][0] - hit[i][0]) / step));
      for (let j = 0; j < n; j++) {
        const q = (l: number, s: number, t: number) => l + ((s - l) * t) / n, v = (x: number, z: number): V3 => [x, y, z], A = v(q(l1, r1, j), b), B = v(q(l1, r1, j + 1), b), C = v(q(l0, r0, j + 1), a), D = v(q(l0, r0, j), a);
        K.quad(m, A, B, C, D, [A, B, C, D].map((s) => [s[0] / U, -s[2] / U] as const));
      }
    }
  }
}

/** Along a line of points in pieces of about `d` m: the frame's x runs along each. */
function along(K: Kit, line: P[], d: number, f: (l: number, s: number, i: number) => void) {
  let s = 0, n = 0;
  for (let i = 0; i + 1 < line.length; i++) {
    const [a, b] = [line[i], line[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(1, Math.round(L / d)), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L;
    for (let j = 0; j < k; j++) {
      K.frame(a[0] + (ux * L * j) / k, a[1] + (uz * L * j) / k, ux, uz);
      f(L / k, s + (L * j) / k, n++);
    }
    s += L;
  }
}

// the railing: all along the street, open to the south and at the crossing to the market
const RAIL: P[][] = [SUNGNYE.slice(1, 14), SUNGNYE.slice(18, 27)];
const HEDGE: P[] = [[4342.2, -230.8], [4350.7, -267.9], [4352.4, -274.6], [4355.4, -285.2], [4359, -292.2], [4362.6, -299.4]];
/** The city wall from the gate's east corner (its outer face to the street, on the left going south). */
const WALL: P[] = [[4417.3, -283.6], [4420.4, -279.6], [4419.9, -262], [4418.4, -245], [4417.2, -233.4]];
const WH = 5.3, WT = 1.5;
/** Broad low pines, and the bushes of the west lawn, where the map has its trees. */
const PINES: [number, number, number][] = [[4390, -266, 1.05], [4394.5, -265.5, 0.9], [4388, -260.5, 1.1], [4392.5, -259.5, 1.25], [4395.6, -257.6, 0.85]];
const BUSH: P[] = [[4359.9, -290.8], [4363.4, -290.5], [4366.4, -290.2], [4369.4, -288.4], [4367.9, -285.9], [4365.7, -283.2], [4361.6, -284.1], [4358.2, -285.9], [4358.3, -289.4], [4361.4, -288], [4365.1, -287.4]];
const BOARDS: P[] = [[4356.9, -238.3], [4356.2, -233.9], [4355.3, -229.6]];

function* ground(K: Kit): Generator<void> {
  const d = vegDoy(), lawn = d > 318 || d < 98 ? 'snlawnd' : 'snlawn';
  K.frame(0, 0);
  lay(K, 'snpath', SUNGNYE, 0.05, 6);
  yield;
  lay(K, 'snsand', SAND, 0.075, 5);
  yield;
  for (const g of GRASS) lay(K, lawn, g, 0.09, 3);
  yield;
  // a low edging of dark stone round the grass
  for (const g of GRASS) along(K, [...g, g[0]], 3, (l) => K.box('snedge', 0, l, 0, 0.15, -0.06, 0.06, 1, 1));
  yield;
  // railing: flat posts, two rails, upright bars
  for (const line of RAIL) {
    along(K, line, 2, (l) => {
      K.box('snrail', -0.03, 0.03, 0, 1.2, -0.05, 0.05, 1, 1, '');
      K.box('snrail', 0, l, 1.12, 1.18, -0.035, 0.035, 1, 1, 'lr');
      K.box('snrail', 0, l, 0.1, 0.14, -0.02, 0.02, 1, 1, 'lr');
      for (let i = 1, k = Math.round(l / 0.125); i < k; i++) K.box('snrail', (i * l) / k - 0.011, (i * l) / k + 0.011, 0.14, 1.12, -0.011, 0.011, 1, 0.95, 'tu');
    });
    yield;
  }
  // hedge: a leafy body, sprigs all over
  const bare = d > 345 || d < 70;
  along(K, HEDGE, 1.6, (l, _s, i) => {
    K.box('plazahedge', -0.1, l + 0.1, 0.05, 0.62, -0.42, 0.42, 0.8, bare ? 0.7 : 0.9, 'u');
    for (let j = 0; j < 46; j++) {
      const h = hash(i * 57.3 + j), q = hash(h * 731.1), t = hash(q * 517.3), up = j % 5 < 3, x = l * h, z = up ? (q - 0.5) * 0.84 : (q < 0.5 ? -0.43 : 0.43), y = up ? 0.64 + 0.05 * t : 0.12 + 0.5 * t, w = 0.1 + 0.04 * t, a = t * 6.3, c = Math.cos(a) * w, e = Math.sin(a) * w;
      K.quad('plazasprig', [x - c, y - w * 0.6, z - e], [x + c, y - w * 0.6, z + e], [x + c * 0.8, y + w, z + e * 0.8], [x - c * 0.8, y + w, z - e * 0.8], undefined, 0.75 + 0.35 * h, [[0, 1, 0], [0, 1, 0], [0, 1, 0], [0, 1, 0]]);
    }
  });
  yield;
  // boards on two legs, looking to the walk
  for (const [x, z] of BOARDS) {
    K.frame(x, z, -0.24, 0.97);
    for (const s of [-0.62, 0.62]) K.box('snrail', s - 0.035, s + 0.035, 0, 1.05, -0.03, 0.03, 1, 1, 'u');
    K.box('snrail', -0.75, 0.75, 0.72, 1.3, -0.045, 0.01, 1, 1, 'f');
    K.card('snboard', -0.75, 0.75, 0.72, 1.3, 0.012);
  }
  yield;
  for (const [i, [x, z]] of BUSH.entries()) {
    K.frame(x, z);
    const r = 0.75 + 0.35 * hash(i * 9.1);
    K.lathe('plazahedge', 0, 0, [[r * 0.75, 0.08], [r * 0.85, r * 0.45], [r * 0.5, r * 0.85], [0.02, r * 0.95]], 12, 0.8, 0.8);
    sprigs(K, 'plazasprig', 0, r * 0.42, 0, r * 1.05, r * 0.62, 120, 0.11, i * 71 + 5);
  }
  yield;
  for (const [i, [x, z, q]] of PINES.entries()) {
    // many stems from the ground, a flat dome of needles
    K.frame(x, z);
    for (let j = 0; j < 7; j++) {
      const a = j * 0.9 + i, e = 1.5 * q;
      K.tube('ybark', [[Math.cos(a) * 0.12, 0, Math.sin(a) * 0.12], [Math.cos(a) * 0.5 * q, 1 * q, Math.sin(a) * 0.5 * q], [Math.cos(a) * e, 2.5 * q, Math.sin(a) * e]], [0.1, 0.07, 0.03], 5, 1);
    }
    K.lathe('snneedle', 0, 0, [[0.4 * q, 1.75 * q], [2.0 * q, 1.7 * q], [2.25 * q, 2.3 * q], [1.6 * q, 3.2 * q], [0.03, 3.65 * q]], 14, 1, 0.5);
    sprigs(K, 'plazafir', 0, 2.5 * q, 0, 2.65 * q, 1.35 * q, 620, 0.24, i * 97 + 11);
    yield;
  }
}

/** Dressed stones in courses that get smaller upwards, each its own face, a parapet with slots on the street side. */
function* wall(K: Kit): Generator<void> {
  const H = [0.62, 0.6, 0.56, 0.52, 0.5, 0.46, 0.44, 0.42, 0.4, 0.4, 0.38];
  along(K, WALL, 4, (l, _s, i) => {
    for (const side of [-1, 1]) {
      let y = 0;
      for (const [r, h] of H.entries()) {
        if (y > WH) break;
        const t = WT - y * 0.045;
        for (let x = 0, j = 0; x < l - 0.01; j++) {
          const q = hash(i * 31.7 + r * 7.9 + j * 3.3 + side), w = Math.min(l - x, 0.55 + 0.75 * q), e = w > l - x - 0.3 ? l - x : w, k = 0.78 + 0.26 * hash(q * 911), o = 0.035 * hash(q * 317), g = 0.006;
          const z = side * (t + o), u0 = q * 7, v0 = r * 0.37;
          const A: V3 = [x + g, y + g, z], B: V3 = [x + e - g, y + g, z], C: V3 = [x + e - g, y + h - g, z], D: V3 = [x + g, y + h - g, z], uv = [[u0, v0], [u0 + e / 2, v0], [u0 + e / 2, v0 + h / 2], [u0, v0 + h / 2]] as const;
          side > 0 ? K.quad('snstone', A, B, C, D, uv, k) : K.quad('snstone', B, A, D, C, [uv[1], uv[0], uv[3], uv[2]], k);
          x += e;
        }
        y += h;
      }
      // what shows in the joints
      const z0 = side * (WT + 0.004), z1 = side * (WT - WH * 0.045);
      side > 0 ? K.quad('snjoint', [0, 0, z0], [l, 0, z0], [l, WH, z1], [0, WH, z1]) : K.quad('snjoint', [l, 0, z0], [0, 0, z0], [0, WH, z1], [l, WH, z1]);
    }
    K.quad('granite', [0, WH, 1.3], [l, WH, 1.3], [l, WH, -1.3], [0, WH, -1.3], [[0, 0], [l, 0], [l, 2.6], [0, 2.6]]);
    // the parapet, its street side to the east (left going south)
    K.box('snstone', 0.1, l - 0.1, WH, WH + 0.95, -1.28, -0.78, 1.6, 0.9);
    K.box('snstone', 0.02, l - 0.02, WH + 0.95, WH + 1.12, -1.36, -0.7, 1.6, 0.75);
    for (const c of [0.25, 0.5, 0.75]) for (const z of [-1.285, -0.775]) z < -1 ? K.quad('snjoint', [l * c + 0.13, WH + 0.3, z], [l * c - 0.13, WH + 0.3, z], [l * c - 0.13, WH + 0.58, z], [l * c + 0.13, WH + 0.58, z]) : K.card('snjoint', l * c - 0.13, l * c + 0.13, WH + 0.3, WH + 0.58, z);
  });
  yield;
  // its cut end
  const a = WALL[WALL.length - 2], b = WALL[WALL.length - 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  K.frame(b[0], b[1], -(b[1] - a[1]) / L, (b[0] - a[0]) / L);
  let y = 0;
  for (const [r, h] of H.entries()) {
    if (y > WH) break;
    const t = WT - y * 0.045 + 0.02;
    for (const [x0, x1] of r % 2 ? [[-t, -0.5], [-0.5, 0.6], [0.6, t]] : [[-t, -0.1], [-0.1, t]]) K.card('snstone', x0 + 0.012, x1 - 0.012, y + 0.012, y + h - 0.012, 0.02, [[r * 0.3, x0], [r * 0.3 + 0.6, x0], [r * 0.3 + 0.6, x0 + 0.25], [r * 0.3, x0 + 0.25]], 0.8 + 0.2 * hash(r * 5.1 + x0));
    y += h;
  }
  K.card('snjoint', -WT, WT, 0, WH, 0);
  yield;
}

/** The cycle crossing beside the one on foot to the market: a red band, white dashes either side. */
function* cycle(K: Kit): Generator<void> {
  K.frame(4428.6, -324.6, 1, 0);
  K.flat('snred', 0, 16.1, -1.1, 1.1, 0.035, 3, 3, 1, 2);
  for (let x = 0.2; x < 15.6; x += 1) for (const z of [-1.25, 1.1]) K.flat('snwhite', x, x + 0.5, z, z + 0.15, 0.036, 1);
  yield;
}

export function pictures(M: PlaceMats) {
  type G = CanvasRenderingContext2D;
  const speck = (g: G, w: number, h: number, n: number, dark: string, lit: string, seed: number, s = 1.6) => {
    const r = rand(seed);
    for (let i = 0; i < n; i++) ((g.fillStyle = `rgba(${r() < 0.5 ? dark : lit},${r() * 0.28})`), g.fillRect(r() * w, r() * h, 0.6 + r() * s, 0.6 + r() * s));
  };
  M.add({
    // setts of grey granite between bands of darker ones, 3 m apart
    snpath: [1024, 1024, (g, w, h) => {
      const r = rand(911), n = 20, c = w / n;
      for (let j = 0; j < n; j++) for (let i = -1; i < n; i++) {
        const band = j % 10 === 0 || (((i % 10) + 10) % 10 === 0 && !(j % 2)) || (((i % 10) + 10) % 10 === 9 && j % 2), v = (band ? 92 : 150) + (r() - 0.5) * 24;
        g.fillStyle = `rgb(${v},${v - 2},${v - 7})`;
        g.fillRect((i + (j % 2) / 2) * c + 1, j * c + 1, c - 1.5, c - 1.5);
        g.fillStyle = 'rgba(50,48,44,0.6)';
        g.fillRect((i + (j % 2) / 2) * c - 0.5, j * c, 1.5, c);
      }
      g.fillStyle = 'rgba(50,48,44,0.6)';
      for (let j = 0; j < n; j++) g.fillRect(0, j * c - 0.5, w, 1.5);
      speck(g, w, h, 26000, '40,38,36', '225,222,214', 913);
    }],
    snsand: [512, 512, (g, w, h) => {
      const r = rand(917);
      g.fillStyle = '#b09a76';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 30; i++) for (const [x, y, q, k] of [[r() * w, r() * h, 25 + r() * 80, r() < 0.5 ? '98,80,54' : '206,188,150']] as const) for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) {
        const f = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, q);
        f.addColorStop(0, `rgba(${k},0.16)`);
        f.addColorStop(1, `rgba(${k},0)`);
        g.fillStyle = f;
        g.fillRect(x + ox - q, y + oy - q, 2 * q, 2 * q);
      }
      speck(g, w, h, 16000, '84,66,44', '228,212,178', 919, 2);
    }],
    snlawnd: [256, 256, (g) => lawnCanvas(g)],
    snlawn: [256, 256, (g, w, h) => {
      const r = rand(923);
      g.fillStyle = '#666a44';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 6500; i++) {
        const x = r() * w, y = r() * h;
        g.strokeStyle = ['#70764a', '#545a36', '#868657', '#968c5c'][Math.floor(r() * 4)];
        g.globalAlpha = 0.6;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + (r() - 0.5) * 5, y - 2 - r() * 4);
        g.stroke();
      }
      g.globalAlpha = 1;
    }],
    // granite weathered buff and grey
    snstone: [512, 512, (g, w, h) => {
      const r = rand(937);
      g.fillStyle = '#a99c86';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 46; i++) {
        const x = r() * w, y = r() * h, q = 20 + r() * 90, k = ['120,104,80', '196,186,168', '112,110,104'][Math.floor(r() * 3)];
        for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) {
          const f = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, q);
          f.addColorStop(0, `rgba(${k},0.22)`);
          f.addColorStop(1, `rgba(${k},0)`);
          g.fillStyle = f;
          g.fillRect(x + ox - q, y + oy - q, 2 * q, 2 * q);
        }
      }
      speck(g, w, h, 22000, '52,46,38', '236,228,212', 941, 2);
    }],
    snneedle: [128, 128, (g, w, h) => {
      const r = rand(947);
      g.fillStyle = '#1d281a';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 1500; i++) {
        const x = r() * w, y = r() * h, a = r() * 6.3;
        g.strokeStyle = ['#2c3b25', '#3a4c2e', '#22301d'][Math.floor(r() * 3)];
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + Math.cos(a) * 9, y + Math.sin(a) * 9);
        g.stroke();
      }
    }],
    snboard: [512, 200, (g, w, h) => {
      g.fillStyle = '#d9d6cc';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#2c2b29';
      g.font = '700 24px "Pretendard", "Noto Sans KR", sans-serif';
      g.fillText('숭례문의 어제와 오늘', 20, 36);
      const r = rand(953);
      for (let i = 0; i < 9; i++) ((g.fillStyle = 'rgba(60,58,54,0.55)'), g.fillRect(20, 54 + i * 15, 150 + r() * 60, 4));
      for (const [x, k] of [[250, 0], [378, 1]]) {
        // drawings of the gate, before and after
        g.fillStyle = k ? '#b9c3c4' : '#b8ae9a';
        g.fillRect(x, 52, 116, 126);
        g.fillStyle = k ? '#8d8672' : '#6f6553';
        g.fillRect(x + 12, 126, 92, 34);
        g.fillStyle = '#33302b';
        for (const y of [70, 98]) ((g.beginPath()), g.moveTo(x + 14, y + 20), g.lineTo(x + 28, y), g.lineTo(x + 88, y), g.lineTo(x + 102, y + 20), g.fill());
        g.beginPath();
        g.arc(x + 58, 148, 10, Math.PI, 0);
        g.rect(x + 48, 148, 20, 12);
        g.fill();
      }
    }],
    snred: [256, 256, (g, w, h) => {
      g.fillStyle = '#6d3a36';
      g.fillRect(0, 0, w, h);
      speck(g, w, h, 9000, '50,24,22', '190,120,110', 967);
    }],
  }, {
    snpath: { pict: 'snpath', rough: 0.88, bias: -2, snow: true },
    snsand: { pict: 'snsand', rough: 1, env: 0.4, bias: -3, snow: true },
    snlawn: { pict: 'snlawn', rough: 1, env: 0.35, bias: -3, snow: true },
    snlawnd: { pict: 'snlawnd', rough: 1, env: 0.35, bias: -3, snow: true },
    snedge: { pict: 'granite', color: 0x8a8984, rough: 0.9, snow: true },
    snrail: { pict: 'metal', color: 0x46474a, rough: 0.55, metal: 0.4, snow: true },
    snstone: { pict: 'snstone', color: 0xc4c2be, rough: 0.92, snow: true },
    snjoint: { pict: 'snstone', color: 0x5a5348, rough: 1 },
    snneedle: { pict: 'snneedle', rough: 0.95, env: 0.35, snow: true },
    snboard: { pict: 'snboard', rough: 0.5 },
    snred: { pict: 'snred', rough: 0.9, bias: -4, snow: true },
    snwhite: { pict: 'concrete', color: 0xf2f2ee, rough: 0.8, bias: -5 },
  });
}

/** x, z, yaw, half length, half width, height of a line's pieces. */
const solid = (line: P[], w: number, h: number) => line.slice(1).flatMap((b, i) => {
  const a = line[i];
  return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.atan2(-(b[1] - a[1]), b[0] - a[0]), Math.hypot(b[0] - a[0], b[1] - a[1]) / 2, w, h];
});

export const PLACES: Place[] = [
  { id: 'sungnye', x: 4380, z: -260, show: 420, build: ground, boxes: [...RAIL.flatMap((l) => solid(l, 0.06, 1.2)), ...solid(HEDGE, 0.42, 0.65), ...BOARDS.flatMap(([x, z]) => [x, z, Math.atan2(0.97, 0.24), 0.75, 0.06, 1.3]), ...PINES.flatMap(([x, z]) => [x, z, 0, 0.3, 0.3, 3]), ...BUSH.flatMap(([x, z]) => [x, z, 0, 0.6, 0.6, 0.8])] },
  { id: 'sungnyewall', x: 4419, z: -258, show: 650, build: wall, boxes: solid(WALL, WT, WH + 1) },
  { id: 'sungnyecycle', x: 4441, z: -324, show: 260, build: cycle },
];
