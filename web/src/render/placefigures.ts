// 광화문광장: a king reading on his chair and an admiral with his sword, in bronze on granite, where
// the square has its two statues. The figures are our own design, not copies of the ones that
// stand there (tools/asset-pipeline/blender/figures.py makes models/figures.bin).
//
// The king's plinth is a building in the map (left out by tools/world/place_hide.py; its walls
// still stop one). The admiral's spot is an ESTIMATE: just behind the floor fountain, which the
// map has; the two are some 190 m apart. Heights after what the city gives: 17 m in all for the
// admiral, 6.2 m for the king on 3.3 m.
import type { Place } from './photoplaces';
import { grain, rand, type Kit, type PlaceMats, type V3 } from './placekit';

interface Fig { p: Int16Array; i: Uint16Array }
let figs: Fig[] = [];
const SCALE = 1 / 4000;

async function fetchFigures() {
  if (figs.length) return;
  const r = await fetch('models/figures.bin');
  if (!r.ok) throw new Error(`figures: ${r.status}`);
  const a = await r.arrayBuffer(), out: Fig[] = [];
  for (let o = 0; o < a.byteLength; ) {
    const [nv, ni] = new Uint32Array(a.slice(o, o + 8));
    out.push({ p: new Int16Array(a.slice(o + 8, o + 8 + nv * 6)), i: new Uint16Array(a.slice(o + 8 + nv * 6, o + 8 + nv * 6 + ni * 2)) });
    o += 8 + nv * 6 + ni * 2;
  }
  figs = out;
}

export function pictures(M: PlaceMats) {
  M.add({
    // aged bronze: brown, green where the rain runs, 2 m
    figbronze: [512, 512, (g, w, h) => {
      const r = rand(311);
      g.fillStyle = '#6d5a45';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 90; i++) {
        const x = r() * w, y = r() * h, q = 14 + r() * 60;
        g.fillStyle = r() < 0.5 ? 'rgba(92,112,96,0.10)' : 'rgba(44,33,24,0.12)';
        for (const ox of [0, -w, w]) (g.beginPath(), g.ellipse(x + ox, y, q * 0.5, q, 0, 0, 7), g.fill());
      }
      for (let i = 0; i < 70; i++) ((g.fillStyle = `rgba(118,138,116,${0.05 + r() * 0.12})`), g.fillRect(r() * w, r() * h, 2 + r() * 5, 40 + r() * 150));
      grain(g, w, h, 16000, 0.2, r, 12);
    }],
    // a cast panel: ships on waves, 2:1
    figrelief: [512, 256, (g, w, h) => {
      const r = rand(312);
      g.fillStyle = '#5c4c3b';
      g.fillRect(0, 0, w, h);
      const sail = (x: number, y: number, s: number) => {
        for (const [c, o] of [['#33291f', 3], ['#8a7559', 0]] as const) {
          g.fillStyle = c;
          g.beginPath();
          g.moveTo(x - 46 * s + o, y + o); g.lineTo(x + 46 * s + o, y + o); g.lineTo(x + 34 * s + o, y + 20 * s + o); g.lineTo(x - 34 * s + o, y + 20 * s + o);
          g.fill();
          g.fillRect(x - 26 * s + o, y - 50 * s + o, 24 * s, 44 * s);
          g.fillRect(x + 6 * s + o, y - 40 * s + o, 20 * s, 34 * s);
        }
      };
      for (let i = 0; i < 9; i++) sail(40 + i * 54, 92 + (i % 3) * 34, 0.55 + (i % 3) * 0.2);
      for (let j = 0; j < 6; j++) for (let i = 0; i < 26; i++) {
        g.strokeStyle = j % 2 ? '#8a7559' : '#36291f';
        g.lineWidth = 3;
        g.beginPath();
        g.arc(i * 21 + (j % 2) * 10, 196 + j * 11, 11, 3.3, 6.1);
        g.stroke();
      }
      g.strokeStyle = '#7d694f';
      g.lineWidth = 10;
      g.strokeRect(5, 5, w - 10, h - 10);
      grain(g, w, h, 6000, 0.2, r, 6);
    }],
    // big dressed blocks, 3 m
    figstone: [1024, 1024, (g, w, h) => {
      const r = rand(313);
      g.fillStyle = '#6e6d69';
      g.fillRect(0, 0, w, h);
      for (let j = 0; j < 4; j++) for (let i = -1; i < 3; i++) {
        const k = 160 + r() * 16;
        g.fillStyle = `rgb(${k},${k - 1},${k - 6})`;
        g.fillRect((i + (j % 2) / 2) * (w / 2) + 3, (j * h) / 4 + 3, w / 2 - 5, h / 4 - 5);
      }
      grain(g, w, h, 60000, 0.22, r, 16);
    }],
  }, {
    figbronze: { pict: 'figbronze', rough: 0.46, metal: 0.45, env: 1.1, snow: true },
    figrelief: { pict: 'figrelief', rough: 0.5, metal: 0.45, env: 1.1 },
    figstone: { pict: 'figstone', rough: 0.86, snow: true },
  });
}

/** A block of stone narrowing upwards, with a bevel round its top. */
function block(K: Kit, m: string, hx: number, hz: number, y0: number, y1: number, tx = hx, tz = hz, U = 3) {
  const c = 0.06, a: V3[] = [[-hx, y0, hz], [hx, y0, hz], [hx, y0, -hz], [-hx, y0, -hz]], b: V3[] = [[-tx, y1 - c, tz], [tx, y1 - c, tz], [tx, y1 - c, -tz], [-tx, y1 - c, -tz]];
  const t = b.map(([x, , z]) => [x - Math.sign(x) * c, y1, z - Math.sign(z) * c] as V3);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4, L = Math.hypot(a[j][0] - a[i][0], a[j][2] - a[i][2]) / 2;
    K.quad(m, a[i], a[j], b[j], b[i], [[-L / U, y0 / U], [L / U, y0 / U], [L / U, y1 / U], [-L / U, y1 / U]], [0.8, 0.8, 1, 1]);
    K.quad(m, b[i], b[j], t[j], t[i], [[-L / U, 0], [L / U, 0], [L / U, c / U], [-L / U, c / U]], 1.05);
  }
  K.quad(m, t[0], t[1], t[2], t[3], t.map(([x, , z]) => [x / U, -z / U] as const));
}

/** The turtle ship before the admiral: hull, spiked back, dragon's head, oars. */
function ship(K: Kit, y: number, z: number) {
  const m = 'figbronze', N = 14, R = 9, len = 1.55, at = (i: number, j: number): V3 => {
    const t = i / N, w = 0.52 * Math.sin(Math.PI * (0.12 + 0.76 * t)) ** 0.6, a = (j / R) * Math.PI;
    return [-len + 2 * len * t, y + 0.42 + 0.34 * Math.sin(a) ** 0.8, z + Math.cos(a) * w];
  };
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < R; j++) K.quad(m, at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1), undefined, 0.9 + 0.1 * (j % 2));
    for (const j of [0, R]) {
      const a = at(i, j), b = at(i + 1, j), d = (p: V3): V3 => [p[0] * 0.86, y, z + (p[2] - z) * 0.55], q: [V3, V3, V3, V3] = j ? [b, a, d(a), d(b)] : [d(a), d(b), b, a];
      K.quad(m, ...q, undefined, 0.8);
    }
    for (const j of [2, 4, 5, 7]) {
      const p = at(i, j);
      K.tube(m, [[p[0], p[1], p[2]], [p[0], p[1] + 0.07, p[2] + (p[2] - z) * 0.12]], [0.018, 0.003], 4);
    }
  }
  for (const s of [-1, 1]) for (let i = 0; i < 8; i++) K.tube(m, [[-0.95 + i * 0.27, y + 0.36, z + s * 0.46], [-1.05 + i * 0.27, y + 0.03, z + s * 0.92]], [0.02, 0.035], 4);
  K.tube(m, [[1.42, y + 0.45, z], [1.7, y + 0.72, z], [1.92, y + 0.8, z], [2.12, y + 0.7, z]], [0.13, 0.11, 0.14, 0.06], 7, 1, 1, true);
  for (const s of [-1, 1]) K.tube(m, [[1.9, y + 0.88, z + s * 0.06], [1.74, y + 1.04, z + s * 0.13]], [0.03, 0.006], 4);
}

function* admiral(K: Kit) {
  K.frame(4540.6, -1537);
  block(K, 'figstone', 4.6, 4.4, 0, 0.36);
  block(K, 'figstone', 3.9, 3.7, 0.36, 0.72);
  block(K, 'figstone', 3.2, 3.0, 0.72, 2.0);
  block(K, 'figstone', 2.35, 2.2, 2.0, 9.6, 1.75, 1.6);
  block(K, 'figstone', 2.0, 1.85, 9.6, 10.1);
  block(K, 'figstone', 1.75, 1.6, 10.1, 10.45);
  yield;
  // cast panels on the shaft's two sides, a name plate in front
  for (const s of [-1, 1]) {
    const p = (z: number, y: number): V3 => [s * (2.35 - (0.6 * (y - 2)) / 7.6 + 0.05), y, z];
    const q: [V3, V3, V3, V3] = s > 0 ? [p(1.5, 3.1), p(-1.5, 3.1), p(-1.5, 4.6), p(1.5, 4.6)] : [p(-1.5, 3.1), p(1.5, 3.1), p(1.5, 4.6), p(-1.5, 4.6)];
    K.quad('figrelief', ...q);
  }
  K.box('figstone', -1.9, 1.9, 0.72, 1.15, 3.05, 4.3, 3);
  ship(K, 1.15, 3.7);
  yield;
  // two war drums lying on their stands
  for (const s of [-1, 1]) {
    K.box('figstone', s * 5.6 - 0.75, s * 5.6 + 0.75, 0, 0.55, 2.3, 3.5, 3);
    K.tube('figbronze', [[s * 5.6 - 0.62, 1.12, 2.9], [s * 5.6 - 0.35, 1.12, 2.9], [s * 5.6 + 0.35, 1.12, 2.9], [s * 5.6 + 0.62, 1.12, 2.9]], [0.46, 0.57, 0.57, 0.46], 14, 1, 1, true);
  }
  yield;
  const f = figs[1];
  K.mesh('figbronze', f.p, f.i, SCALE, 0, 10.4, 0, 2, 0.75);
}

function* king(K: Kit) {
  K.frame(4538.0, -1724.6);
  block(K, 'figstone', 6.6, 5.5, 0, 0.18);
  block(K, 'figstone', 5.75, 4.6, 0.18, 0.6);
  block(K, 'figstone', 4.7, 3.7, 0.6, 2.9, 4.5, 3.5);
  block(K, 'figstone', 4.75, 3.75, 2.9, 3.3);
  // a frieze of cast panels round the plinth
  for (const [x0, x1] of [[-4.2, -1.5], [-1.35, 1.35], [1.5, 4.2]]) K.quad('figrelief', [x0, 1.15, 3.71], [x1, 1.15, 3.71], [x1, 2.45, 3.6], [x0, 2.45, 3.6]);
  yield;
  // before him: the ringed sky globe, the sundial, the rain gauge, each on its stone
  const y = 0.95;
  for (const [x, z] of [[0, 9.6], [-3.6, 9.2], [3.6, 9.2]]) block(K, 'figstone', 0.72, 0.72, 0, y, 0.66, 0.66);
  const ring = (c: V3, r: number, a: number, b: number, w = 0.028) => {
    const P: V3[] = [];
    for (let i = 0; i <= 28; i++) {
      const q = (i / 28) * Math.PI * 2, X = Math.cos(q) * r, Y = Math.sin(q) * r, Z = Y * Math.sin(b);
      P.push([c[0] + X * Math.cos(a) - Z * Math.sin(a), c[1] + Y * Math.cos(b), c[2] + X * Math.sin(a) + Z * Math.cos(a)]);
    }
    K.tube('figbronze', P, w, 5);
  };
  const g: V3 = [0, y + 1.0, 9.6];
  for (const [r, a, b, w] of [[0.72, 0, 1.571, 0.045], [0.72, 0.6, 0, 0.04], [0.66, 2.1, 0.2, 0.026], [0.6, 0.4, 0.9, 0.026], [0.54, 1.4, 1.1, 0.022]]) ring(g, r, a, b, w);
  K.lathe('figbronze', 0, 9.6, [[0.001, g[1] - 0.12], [0.1, g[1] - 0.06], [0.12, g[1]], [0.1, g[1] + 0.06], [0.001, g[1] + 0.12]], 10);
  for (let i = 0; i < 4; i++) {
    const a = 0.785 + i * 1.571, c = Math.cos(a), s = Math.sin(a);
    K.tube('figbronze', [[c * 0.5, y, 9.6 + s * 0.5], [c * 0.42, y + 0.35, 9.6 + s * 0.42], [c * 0.58, y + 0.7, 9.6 + s * 0.58], [c * 0.7, y + 0.98, 9.6 + s * 0.7]], [0.06, 0.04, 0.045, 0.035], 6);
  }
  yield;
  K.lathe('figbronze', -3.6, 9.2, [[0.2, y], [0.12, y + 0.25], [0.3, y + 0.36], [0.46, y + 0.55], [0.5, y + 0.78], [0.46, y + 0.79], [0.36, y + 0.56], [0.001, y + 0.44]], 18);
  K.tube('figbronze', [[-3.6, y + 0.46, 8.85], [-3.6, y + 0.74, 9.25]], [0.025, 0.004], 5);
  K.lathe('figbronze', 3.6, 9.2, [[0.21, y], [0.18, y + 0.05], [0.18, y + 0.4], [0.2, y + 0.42], [0.18, y + 0.45], [0.18, y + 0.85], [0.21, y + 0.88], [0.17, y + 0.89], [0.16, y + 0.2]], 16);
  yield;
  const f = figs[0];
  K.mesh('figbronze', f.p, f.i, SCALE, 0, 3.28, -0.3, 2, 0.75);
}

export const PLACES: Place[] = [
  {
    id: 'gwh-figures', x: 4539.5, z: -1632, show: 700,
    need: fetchFigures,
    *build(K, M) {
      pictures(M);
      yield* admiral(K);
      yield;
      yield* king(K);
    },
    boxes: [
      4540.6, -1537, 0, 3.9, 3.7, 10, 4535, -1534.1, 0, 0.75, 0.6, 1.6, 4546.2, -1534.1, 0, 0.75, 0.6, 1.6,
      4538, -1715, 0, 0.72, 0.72, 2.7, 4534.4, -1715.4, 0, 0.72, 0.72, 1.7, 4541.6, -1715.4, 0, 0.72, 0.72, 1.8,
    ],
  },
];
