// The flower beds at the west side of 서울광장, after a photograph of 2026-03 taken beside the first
// of them (looked at only): a rounded bed edged with flat granite, a band of turf, tulips in red with
// yellow and white among them, a clipped hedge behind and a tall clipped conifer; more beds and
// conifers are seen going north along 세종대로. The pink figure on its plinth is a work of art and left
// out. They stand clear of the map's footway
// along the west side. Where the first bed lies is read off the photograph; the other two, all sizes, and what is
// planted outside spring are ESTIMATES.
import { cross, hash, norm, rand, type Kit, type PlaceMats, type V3 } from './placekit';
import type { Place } from './photoplaces';
import { vegDoy } from './seasonveg';

interface Bed { x: number; z: number; rx: number; rz: number; hedge: [number, number, number, number]; firs: [number, number, number][] }
const BEDS: Bed[] = [
  { x: 4586.2, z: -865, rx: 4.8, rz: 3.7, hedge: [-2.6, 1.3, -0.4, 0.8], firs: [[2.6, -0.4, 5.2]] },
  { x: 4584.4, z: -884, rx: 3.3, rz: 7.2, hedge: [-0.6, 0.6, -3.6, 3.6], firs: [[0, -5.0, 4.4], [0, 5.0, 4.0]] },
  { x: 4583.7, z: -906, rx: 2.9, rz: 7.2, hedge: [-0.6, 0.6, -3.6, 3.6], firs: [[0, -5.0, 4.1], [0, 5.0, 4.6]] },
];

/** A rounded rectangle's edge (between an ellipse and a box), k of the way out from the middle. */
const edge = (b: Bed, a: number, off: number): [number, number] => {
  const c = Math.cos(a), s = Math.sin(a), q = (v: number) => Math.sign(v) * Math.abs(v) ** 0.72;
  return [q(c) * (b.rx + off), q(s) * (b.rz + off)];
};

function* bed(K: Kit, b: Bed, id: number, col: number): Generator<void> {
  K.frame(b.x, b.z);
  const N = 56, band = (m: string, o0: number, o1: number, y0: number, y1: number, U: number) => {
    for (let i = 0; i < N; i++) {
      const a = (i / N) * 6.2832, c = ((i + 1) / N) * 6.2832, [p, q, r, s] = [edge(b, a, o0), edge(b, c, o0), edge(b, c, o1), edge(b, a, o1)], uv = (v: [number, number]) => [v[0] / U, v[1] / U] as const;
      K.quad(m, [q[0], y0, q[1]], [p[0], y0, p[1]], [s[0], y1, s[1]], [r[0], y1, r[1]], [uv(q), uv(p), uv(s), uv(r)]);
    }
  };
  // granite edging just proud of the paving, turf, the dug soil heaped towards the middle
  band('granite', 0, 0, 0, 0.07, 1);
  band('granite', 0, -0.28, 0.07, 0.07, 1);
  band('plazaturf', -0.28, -0.85, 0.07, 0.11, 1);
  band('plazasoil', -0.85, -1.9, 0.11, 0.2, 1.4);
  band('plazasoil', -1.9, -Math.min(b.rx, b.rz) + 0.05, 0.2, 0.26, 1.4);
  yield;
  const [hx0, hx1, hz0, hz1] = b.hedge;
  // flowers: thick to the turf, a card of two or three heads each; none under the hedge
  let n = 0;
  const step = 0.235;
  for (let z = -b.rz; z < b.rz; z += step) for (let x = -b.rx; x < b.rx; x += step) {
    const h1 = hash(x * 41.3 + z * 17.7 + id * 91), h2 = hash(h1 * 977.1), h3 = hash(h2 * 613.7), px = x + (h1 - 0.5) * 0.2, pz = z + (h2 - 0.5) * 0.2;
    const k = Math.hypot((Math.abs(px) / (b.rx - 0.95)) ** 1.39, (Math.abs(pz) / (b.rz - 0.95)) ** 1.39);
    if (k > 1 || k < 0.2 || (px > hx0 - 0.15 && px < hx1 + 0.15 && pz > hz0 - 0.15 && pz < hz1 + 0.15) || b.firs.some((f) => Math.hypot(px - f[0], pz - f[1]) < f[2] * 0.17)) continue;
    // (mostly the first kind: the others by handfuls)
    const mix = hash(Math.floor(px * 1.3) * 7.1 + Math.floor(pz * 1.3) * 3.3 + id), kind = h3 < 0.72 ? 0 : mix < 0.5 ? 1 : mix < 0.8 ? 2 : 3;
    const u0 = kind / 4, v0 = 1 - (col + 1) / 4, uv = [[u0 + 0.004, v0 + 0.004], [u0 + 0.246, v0 + 0.004], [u0 + 0.246, v0 + 0.246], [u0 + 0.004, v0 + 0.246]] as const;
    const tall = [0.5, 0.36, 0.44, 0.27][col] * (0.82 + 0.36 * h2), w = 0.17 + 0.05 * h1, y = 0.13 + 0.1 * (1 - k), a0 = h3 * 3.1416, lean = 0.05 * (h1 - 0.5);
    for (const a of [a0, a0 + 1.5708, a0 + 3.1416, a0 + 4.7124]) { // (both faces: a back face would be lit from below)
      const dx = Math.cos(a) * w, dz = Math.sin(a) * w;
      K.quad('plazaflower', [px - dx, y, pz - dz], [px + dx, y, pz + dz], [px + dx + lean, y + tall, pz + dz], [px - dx + lean, y + tall, pz - dz], uv, 0.88 + 0.24 * h2, [[0, 1, 0], [0, 1, 0], [0, 1, 0], [0, 1, 0]]);
    }
    if (++n % 240 === 0) yield;
  }
  yield;
  // the hedge: a dark leafy body, sprigs standing out of it all over
  const H = 0.92;
  K.box('plazahedge', hx0 + 0.06, hx1 - 0.06, 0.1, H - 0.06, hz0 + 0.06, hz1 - 0.06, 0.8, 0.8, '');
  const sprig = (x: number, y: number, z: number, nx: number, ny: number, nz: number, s: number, h: number) => {
    const N0 = norm([nx + (hash(h) - 0.5) * 1.1, ny + 0.4 + (hash(h * 1.7) - 0.5) * 0.8, nz + (hash(h * 2.3) - 0.5) * 1.1]), t = norm(cross(N0, Math.abs(N0[1]) > 0.8 ? [1, 0, 0] : [0, 1, 0])), e = cross(N0, t), c = Math.cos(h * 9), q = Math.sin(h * 9);
    const A = t.map((v, i) => (v * c + e[i] * q) * s) as V3, B = t.map((v, i) => (e[i] * c - v * q) * s) as V3, at = (i: number, j: number): V3 => [x + A[0] * i + B[0] * j, y + A[1] * i + B[1] * j, z + A[2] * i + B[2] * j];
    const up: V3 = norm([nx, ny + 0.5, nz]);
    K.quad('plazasprig', at(-1, -1), at(1, -1), at(1, 1), at(-1, 1), undefined, 0.8 + 0.4 * hash(h * 3.1), [up, up, up, up]);
  };
  const LX = hx1 - hx0, LZ = hz1 - hz0;
  let s = id * 1000;
  for (let i = 0; i < LX * LZ * 34; i++) sprig(hx0 + LX * hash(++s), H - 0.05, hz0 + LZ * hash(++s), 0, 1, 0, 0.1, ++s * 0.37);
  for (const [ax, side, len] of [[0, -1, LX], [0, 1, LX], [1, -1, LZ], [1, 1, LZ]]) for (let i = 0; i < len * 26; i++) {
    const o = len * hash(++s), y = 0.16 + (H - 0.2) * hash(++s);
    if (ax) sprig(side < 0 ? hx0 + 0.04 : hx1 - 0.04, y, hz0 + o, side, 0, 0, 0.1, ++s * 0.37);
    else sprig(hx0 + o, y, side < 0 ? hz0 + 0.04 : hz1 - 0.04, 0, 0, side, 0.1, ++s * 0.37);
  }
  yield;
  // the clipped conifers: a slim cone, feathery all the way up
  for (const [fx, fz, h] of b.firs) {
    const r = h * 0.155;
    K.lathe('plazahedge', fx, fz, [[r * 0.7, 0.2], [r * 0.93, h * 0.12], [r * 0.8, h * 0.35], [r * 0.52, h * 0.65], [r * 0.2, h * 0.9], [0.01, h * 0.99]], 14, 0.8, 0.62);
    for (let i = 0; i < h * 105; i++) {
      const f = 1 - Math.sqrt(1 - hash(++s) * 0.985), a = hash(++s) * 6.2832, q = r * (f < 0.12 ? 0.75 + 2.1 * f : 1.06 * (1 - f)) + 0.02, sz = 0.17 - 0.07 * f, c = Math.cos(a), t = Math.sin(a);
      // (sprays point up along the cone)
      const A: V3 = [-t * sz, 0, c * sz], x = fx + c * q, z = fz + t * q, y = 0.25 + (h - 0.35) * f, tilt = 0.25 + 0.3 * hash(++s), nn: V3 = norm([c, 0.35, t]);
      K.quad('plazafir', [x - A[0], y - sz, z - A[2]], [x + A[0], y - sz, z + A[2]], [x + A[0] + c * tilt * sz, y + sz * 1.3, z + A[2] + t * tilt * sz], [x - A[0] + c * tilt * sz, y + sz * 1.3, z - A[2] + t * tilt * sz], undefined, 0.72 + 0.5 * hash(++s), [nn, nn, nn, nn]);
      if (i % 220 === 219) yield;
    }
  }
  yield;
}

export function pictures(M: PlaceMats) {
  type G = CanvasRenderingContext2D;
  const leaf = (g: G, x: number, y: number, a: number, l: number, w: number, c: string) => {
    g.save();
    g.translate(x, y);
    g.rotate(a);
    g.fillStyle = c;
    g.beginPath();
    g.moveTo(0, 0);
    g.quadraticCurveTo(w, -l * 0.45, 0, -l);
    g.quadraticCurveTo(-w, -l * 0.45, 0, 0);
    g.fill();
    g.restore();
  };
  M.add({
    plazaturf: [256, 256, (g, w, h) => {
      const r = rand(311);
      g.fillStyle = '#3f5a2c';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 9000; i++) {
        const x = r() * w, y = r() * h;
        g.strokeStyle = ['#4d6b34', '#33491f', '#66803f', '#7d8550'][Math.floor(r() * 4)];
        g.globalAlpha = 0.6;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + (r() - 0.5) * 6, y - 3 - r() * 6);
        g.stroke();
      }
      g.globalAlpha = 1;
    }],
    plazasoil: [256, 256, (g, w, h) => {
      const r = rand(313);
      g.fillStyle = '#41352a';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 5200; i++) {
        g.fillStyle = r() < 0.55 ? `rgba(24,18,13,${0.4 * r()})` : `rgba(128,106,82,${0.4 * r()})`;
        g.beginPath();
        g.arc(r() * w, r() * h, 0.6 + r() * r() * 5, 0, 7);
        g.fill();
      }
    }],
    // the hedge's body: small leaves over dark
    plazahedge: [256, 256, (g, w, h) => {
      const r = rand(317);
      g.fillStyle = '#1b2415';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 2600; i++) leaf(g, r() * w, r() * h, r() * 6.3, 9 + r() * 7, 5, ['#33451f', '#415426', '#26351a', '#55672f'][Math.floor(r() * 4)]);
    }],
    plazasprig: [128, 128, (g, w, h) => {
      const r = rand(331);
      g.clearRect(0, 0, w, h);
      for (let i = 0; i < 46; i++) {
        const a = r() * 6.3, d = r() * 48;
        leaf(g, w / 2 + Math.cos(a) * d, h / 2 + Math.sin(a) * d, r() * 6.3, 15 + r() * 9, 8, ['#4c6129', '#5f7532', '#7a8b3f', '#384b20'][Math.floor(r() * 4)]);
      }
    }],
    // a spray of scale leaves, tip up
    plazafir: [128, 128, (g, w, h) => {
      const r = rand(337);
      g.clearRect(0, 0, w, h);
      const twig = (x: number, y: number, a: number, l: number, d: number) => {
        const ex = x + Math.sin(a) * l, ey = y - Math.cos(a) * l;
        g.strokeStyle = ['#2c4124', '#3a5230', '#4a6339'][Math.min(2, d)];
        g.lineWidth = 7 - d * 1.2;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(ex, ey);
        g.stroke();
        if (d < 2) for (let i = 0; i < 6; i++) {
          const f = 0.12 + 0.86 * (i / 5);
          twig(x + (ex - x) * f, y + (ey - y) * f, a + (i & 1 ? 1 : -1) * (0.5 + r() * 0.25), l * (0.5 - 0.3 * f), d + 1);
        }
      };
      for (const a of [-0.35, 0, 0.35]) twig(w / 2 + a * 30, h - 6, a, h * 0.78, 0);
    }],
    // four rows by season (spring tulips; summer salvia and marigold; autumn chrysanthemums; winter
    // ornamental cabbage), four colours each
    plazaflower: [1024, 1024, (g, w) => {
      const r = rand(347), C = w / 4;
      g.clearRect(0, 0, w, w);
      const cols = [
        [['#b3121c', '#d8232a', '#7e0a14'], ['#e2a812', '#f3c62e', '#b57d08'], ['#d9d3c0', '#f0ebdd', '#aaa48e'], ['#a44a68', '#cf7d97', '#74304a']],
        [['#b8201e', '#d43a2c', '#7c1212'], ['#d97a10', '#ee9a2a', '#a35407'], ['#dba51a', '#f0c545', '#a87708'], ['#59407f', '#7a60a2', '#3b2a58']],
        [['#c78f14', '#e3b23a', '#8f620a'], ['#7a2438', '#a03c50', '#521524'], ['#d7d1c4', '#efeade', '#a59f90'], ['#8a5a86', '#ad80a8', '#5f3b5c']],
        [['#7b3f66', '#a0648a', '#4a6a4e'], ['#d6d3c0', '#ece8d6', '#5b7a58'], ['#6d3558', '#8f4f78', '#41604a'], ['#cbb5c0', '#e2d2da', '#58745a']],
      ];
      for (let row = 0; row < 4; row++) for (let k = 0; k < 4; k++) {
        g.save();
        g.beginPath();
        g.rect(k * C, row * C, C, C);
        g.clip();
        g.translate(k * C, row * C);
        const [mid, lit, dark] = cols[row][k];
        if (row < 3) for (let i = 0; i < (row ? 34 : 9); i++) leaf(g, C * (0.2 + 0.6 * r()), C, (r() - 0.5) * (row ? 1.5 : 0.8), C * (row ? 0.26 + 0.22 * r() : 0.45 + 0.25 * r()), row ? 16 : 26, ['#4f6e3c', '#3c5830', '#6b8650'][Math.floor(r() * 3)]);
        if (row === 0) for (const [x, y] of [[0.27, 0.3], [0.52, 0.16], [0.76, 0.36]]) {
          const X = x * C, Y = y * C, q = C * 0.115;
          g.strokeStyle = '#5d7a43';
          g.lineWidth = 6;
          g.beginPath();
          g.moveTo(X, Y + q);
          g.quadraticCurveTo(X + (r() - 0.5) * 20, C * 0.7, C * (0.4 + 0.2 * r()), C);
          g.stroke();
          // the cup: outer petals either side, one in front
          for (const [dx, c, s] of [[-0.45, dark, 1], [0.45, dark, 1], [0, mid, 1.05], [-0.62, mid, 0.92], [0.62, mid, 0.92]] as const) {
            g.fillStyle = c;
            g.beginPath();
            g.moveTo(X, Y + q * 1.2);
            g.bezierCurveTo(X + dx * q - q * 0.85, Y + q * 0.6, X + dx * q - q * 0.5, Y - q * s, X + dx * q * 0.9, Y - q * 1.25 * s);
            g.bezierCurveTo(X + dx * q + q * 0.5, Y - q * s, X + dx * q + q * 0.85, Y + q * 0.6, X, Y + q * 1.2);
            g.fill();
          }
          g.fillStyle = lit;
          g.globalAlpha = 0.55;
          g.beginPath();
          g.ellipse(X - q * 0.2, Y - q * 0.1, q * 0.2, q * 0.75, 0.1, 0, 7);
          g.fill();
          g.globalAlpha = 1;
        } else if (row < 3) for (let i = 0; i < 17; i++) {
          const X = C * (0.13 + 0.74 * r()), Y = C * (0.13 + 0.62 * ((i + r()) / 17)), q = C * (0.09 + 0.035 * r()), n = 16;
          for (const [s, c] of [[1, dark], [0.8, mid], [0.5, lit]] as const) for (let j = 0; j < n; j++) leaf(g, X, Y, (j / n) * 6.2832 + s, q * s, q * 0.3, c);
        } else for (const [x, y] of [[0.3, 0.62], [0.7, 0.62], [0.5, 0.42]]) {
          for (const [s, c] of [[1, dark], [0.8, dark], [0.62, mid], [0.4, lit]] as const) for (let j = 0; j < 11; j++) leaf(g, x * C, y * C + 24, (j / 11) * 6.2832 + s * 3, C * 0.27 * s, C * 0.15 * s, c);
        }
        g.restore();
      }
    }],
  }, {
    plazaturf: { pict: 'plazaturf', rough: 0.95, env: 0.4, snow: true },
    plazasoil: { pict: 'plazasoil', rough: 0.95, env: 0.4, snow: true },
    plazahedge: { pict: 'plazahedge', rough: 0.95, env: 0.35, snow: true },
    plazasprig: { pict: 'plazasprig', rough: 0.9, env: 0.4, cut: true, both: true },
    plazafir: { pict: 'plazafir', rough: 0.9, env: 0.4, cut: true, both: true },
    plazaflower: { pict: 'plazaflower', rough: 0.85, env: 0.4, cut: true },
  });
}

/** What is planted by the day of the year: tulips from late March, summer flowers, chrysanthemums, cabbage. */
const planted = (d: number) => (d >= 80 && d < 145 ? 0 : d >= 145 && d < 262 ? 1 : d >= 262 && d < 335 ? 2 : 3);

export const PLACES: Place[] = BEDS.map((b, i) => ({
  id: `plazabed${i}`, x: b.x, z: b.z, show: 260,
  boxes: [b.x, b.z, 0, b.rx - 0.5, b.rz * 0.6, 0.6, b.x, b.z, 0, b.rx * 0.6, b.rz - 0.5, 0.6],
  build: (K) => bed(K, b, i + 1, planted(vegDoy())),
}));
