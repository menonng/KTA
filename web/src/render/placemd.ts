// 명동, after Mapillary street photographs of 2023 to 2025 (looked at only): the brick police box of
// 명동길 (명동치안센터: its place is OpenStreetMap's), the food carts along 명동길 and 명동8길, the board on
// a steel frame that closes a lane to cars by day and the yellow letters on the paving behind it.
// All sizes are estimates off the photographs; which cart sells what and just where each stands are
// made up (they stand clear of trees, lamps, crossings and the way out of the subway).
import { grain, rand, type Hole, type Kit, type PlaceMats, type V3 } from './placekit';
import type { Place } from './photoplaces';
import { padOf } from './terrain';

type G = CanvasRenderingContext2D;
type Cart = [number, number, number];
/** x, z, yaw: the counter looks to (sin yaw, cos yaw), the street's middle. */
const CARTS: Cart[] = [
  [5144.4, -713.0, 0.11], [5149.6, -701.7, -3.03], [5157.8, -702.8, -2.99], [5167.9, -716.3, 0.15], [5175.9, -717.4, 0.14],
  [5181.4, -706.3, -3.00], [5183.8, -718.5, 0.14], [5199.7, -720.7, 0.14], [5221.2, -712.1, -2.97], [5229.1, -713.4, -2.97],
  [5237.0, -714.8, -2.97], [5239.0, -727.1, 0.17], [5244.9, -716.1, -2.97], [5252.8, -717.4, -2.97], [5276.6, -722.4, -2.91],
  [5277.8, -734.8, 0.24], [5284.4, -724.3, -2.91], [5285.5, -736.7, 0.24], [5292.2, -726.2, -2.91], [5293.3, -738.6, 0.24],
  [5300.0, -728.0, -2.91], [5316.7, -744.2, 0.24], [5324.2, -734.5, -2.71], [5322.9, -746.9, 0.43], [5331.5, -737.8, -2.71],
  [5338.8, -741.2, -2.71], [5215.1, -707.9, -1.40], [5207.6, -702.6, 1.74], [5214.5, -663.2, 1.74], [5215.9, -655.3, 1.74],
  [5219.3, -639.3, 1.83], [5221.3, -631.6, 1.83], [5223.3, -623.8, 1.83], [5225.4, -616.1, 1.83], [5227.4, -608.4, 1.83],
  [5241.8, -565.7, -1.47], [5234.0, -560.9, 1.67], [5242.6, -557.8, -1.47], [5234.8, -553.0, 1.67], [5235.6, -545.0, 1.67],
  [5236.4, -537.0, 1.67], [5237.2, -529.1, 1.67], [5249.2, -502.4, -1.42], [5241.6, -497.2, 1.73], [5250.4, -494.5, -1.42],
  [5242.8, -489.3, 1.73], [5251.7, -486.6, -1.42], [5244.1, -481.4, 1.73],
];

// ---------------------------------------------------------------- the police box

/** The front wall of the block it is built into (tile outline), and that block. */
const BLOCK: [number, number][] = [[5186.0, -693.6], [5183.05, -692.85], [5183.7, -687.6], [5166.5, -691.5], [5166.0, -694.95], [5166.9, -702.2], [5184.6, -704.75]];

function* box(K: Kit): Generator<void> {
  const A = BLOCK[6], B = BLOCK[5], L = Math.hypot(B[0] - A[0], B[1] - A[1]), ux = (B[0] - A[0]) / L, uz = (B[1] - A[1]) / L, W = 6.3, D = 0.75;
  const o = L - W; // (the western third of the wall)
  K.frame(A[0] + ux * o, A[1] + uz * o, ux, uz, padOf(BLOCK.flat()));
  const door: Hole = [2.35, 3.95, 0.12, 2.75], arch: Hole[] = [[0.55, 1.75, 0.9, 2.75], [4.55, 5.75, 0.9, 2.75]], EAVE = 9.6;
  const wins: Hole[] = [];
  for (const y of [4.35, 7.1]) for (const x of [0.95, 4.15]) wins.push([x, x + 1.2, y, y + 1.55]);
  K.holed('mdbrick', 0, W, -0.6, EAVE, D, [door, ...arch, ...wins], 1.6);
  for (const x of [0, W]) {
    // the returns either side
    const s: V3[] = x ? [[W, -0.6, D], [W, -0.6, 0], [W, EAVE, 0], [W, EAVE, D]] : [[0, -0.6, 0], [0, -0.6, D], [0, EAVE, D], [0, EAVE, 0]];
    K.quad('mdbrick', s[0], s[1], s[2], s[3], [[0, 0], [D / 1.6, 0], [D / 1.6, EAVE / 1.6], [0, EAVE / 1.6]], 0.8);
  }
  yield;
  // the gable: stepped courses closing to the ridge, stone along its slopes
  const R = 12.0, N = 12;
  for (let i = 0; i < N; i++) {
    const y0 = EAVE + ((R - EAVE) * i) / N, y1 = EAVE + ((R - EAVE) * (i + 1)) / N, a0 = (W / 2) * (i / N), a1 = (W / 2) * ((i + 1) / N), u = (x: number, y: number) => [x / 1.6, y / 1.6] as const;
    K.quad('mdbrick', [a0, y0, D], [W - a0, y0, D], [W - a1, y1, D], [a1, y1, D], [u(a0, y0), u(W - a0, y0), u(W - a1, y1), u(a1, y1)]);
  }
  for (const s of [0, 1]) {
    const X = (t: number) => (s ? W - (W / 2) * t : (W / 2) * t), p = (t: number, dy: number, z: number): V3 => [X(t) + (s ? 0.12 : -0.12) * (1 - t), EAVE + (R - EAVE) * t + dy, z];
    const q = [p(0, -0.12, D + 0.12), p(1, -0.12, D + 0.12), p(1, 0.16, D + 0.12), p(0, 0.16, D + 0.12)];
    s ? K.quad('granite', q[1], q[0], q[3], q[2]) : K.quad('granite', q[0], q[1], q[2], q[3]);
    const r = [p(0, 0.16, D + 0.12), p(1, 0.16, D + 0.12), p(1, 0.16, -0.1), p(0, 0.16, -0.1)];
    s ? K.quad('graniteD', r[1], r[0], r[3], r[2]) : K.quad('graniteD', r[0], r[1], r[2], r[3]);
  }
  K.disc('graniteD', W / 2, R + 0.1, D, 0.01, 4);
  // the badge in the gable
  K.card('mdbadge', W / 2 - 0.42, W / 2 + 0.42, 10.05, 10.89, D + 0.03);
  yield;
  // white sashes with stone sills and heads
  for (const [i, h] of wins.entries()) {
    K.reveal('mdbrick', h, D, 0.16, 1.6);
    K.window(h, D - 0.16, 'glass', 'jwhite2', i * 5 + 3, [0.5], [0.5], 0.07);
    K.box('granite', h[0] - 0.12, h[1] + 0.12, h[2] - 0.14, h[2], D, D + 0.09, 1.5);
    K.box('granite', h[0] - 0.12, h[1] + 0.12, h[3], h[3] + 0.2, D, D + 0.05, 1.5);
  }
  // three round arches of pale stone on the ground floor, the middle one the door
  for (const [i, h] of [door, ...arch].entries()) {
    const cx = (h[0] + h[1]) / 2, r = (h[1] - h[0]) / 2, y = h[3];
    K.reveal('mdbrick', h, D, 0.22, 1.6);
    K.window(h, D - 0.22, 'glass', i ? 'jwhite2' : 'mdblue', i * 7 + 1, i ? [0.5] : [0.5], i ? [0.55] : [0.8], 0.07);
    for (let k = 0; k < 12; k++) {
      const a = Math.PI * (1 - k / 12), b = Math.PI * (1 - (k + 1) / 12), P = (t: number, q: number): V3 => [cx + Math.cos(t) * q, y + Math.sin(t) * q * 0.62, D + 0.05];
      K.quad('granite', P(a, r), P(b, r), P(b, r + 0.24), P(a, r + 0.24), [[k / 6, 0], [(k + 1) / 6, 0], [(k + 1) / 6, 0.2], [k / 6, 0.2]], k % 2 ? 0.9 : 1);
      K.quad(i ? 'mdbrick' : 'glass', P(b, 0), P(b, 0), P(b, r), P(a, r), undefined, 0.75);
    }
    for (const x of [h[0] - 0.2, h[1]]) K.box('granite', x, x + 0.2, h[2] - 0.12, y, D, D + 0.06, 1.5);
  }
  K.box('granite', -0.02, W + 0.02, -0.6, 0.45, D, D + 0.07, 1.5, 0.9);
  K.box('granite', -0.05, W + 0.05, 3.72, 3.92, D, D + 0.14, 1.5);
  K.box('granite', -0.05, W + 0.05, EAVE - 0.18, EAVE, D, D + 0.12, 1.5);
  // the blue board over the door
  K.box('mdblue', 1.0, W - 1.0, 3.3, 3.98, D + 0.1, D + 0.26, 1);
  K.card('mdpolice', 1.04, W - 1.04, 3.34, 3.94, D + 0.265);
  // lamps beside the door, a red one and a blue one
  for (const [x, m] of [[2.0, 'ired2'], [4.3, 'mdlamp']] as const) (K.box('black', x - 0.05, x + 0.05, 2.5, 2.62, D, D + 0.2), K.lathe(m, x, D + 0.2, [[0.03, 2.5], [0.1, 2.56], [0.1, 2.76], [0.05, 2.84], [0.01, 2.85]], 12));
  // the step
  K.box('granite', door[0] - 0.5, door[1] + 0.5, -0.4, 0.12, D, D + 0.7, 1.5);
  yield;
}

// ---------------------------------------------------------------- a food cart

const KINDS = 12;
function* cart(K: Kit, c: Cart, i: number): Generator<void> {
  const [x, z, yaw] = c, k = (i * 5 + 1) % KINDS, W = 0.95 + 0.12 * ((i * 3) % 3), H = 2.32 + 0.06 * (i % 3), skin = ['mdsteel', 'mdred', 'mdcream', 'mdsteel', 'mdgreen'][i % 5];
  K.frame(x, z, Math.cos(yaw), -Math.sin(yaw));
  // the body on its wheels: a printed front, steel sides
  K.box(skin, -W, W, 0.2, 0.86, -0.45, 0.42, 1, 1, 'f');
  const u0 = (k % 4) / 4, v0 = 1 - (Math.floor(k / 4) + 1) / 3, uv = (a: number, b: number): [number, number] => [u0 + 0.002 + a * 0.246, v0 + 0.003 + b * 0.327];
  K.card('mdfront', -W, W, 0.2, 0.86, 0.42, [uv(0, 0), uv(1, 0), uv(1, 0.62), uv(0, 0.62)]);
  K.box('mdsteel', -W - 0.05, W + 0.05, 0.86, 0.91, -0.5, 0.52, 1);
  for (const [a, b] of [[-0.7, 0.34], [0.7, 0.34], [-0.7, -0.36], [0.7, -0.36]]) K.tube('black', [[a, 0.13, b - 0.035], [a, 0.13, b + 0.035]], 0.13, 12, 1, 1, true);
  // what is cooked: a griddle or trays with the food on them, a guard of glass before it
  K.box('black', -W + 0.1, W - 0.1, 0.91, 0.97, -0.38, 0.3, 1);
  K.quad('mdfood', [-W + 0.14, 0.985, 0.27], [W - 0.14, 0.985, 0.27], [W - 0.14, 1.0, -0.35], [-W + 0.14, 1.0, -0.35], [uv(0, 0), uv(1, 0), uv(1, 1), uv(0, 1)]);
  K.box('mdsteel', -W + 0.05, W - 0.05, 0.91, 1.2, 0.36, 0.375, 1, 1.05, '');
  // paper cups and sauce bottles at the end of the counter
  for (let q = 0; q < 3; q++) K.lathe(q ? 'ired2' : 'jwhite2', W - 0.14 - q * 0.12, 0.44, [[0.03, 0.91], [0.035, 1.05], [0.012, 1.09], [0.01, 1.13]], 8);
  yield;
  // posts, the roof with its printed valance, the lamps under it
  for (const a of [-W, W]) for (const b of [-0.45, 0.46]) K.tube('mdsteel', [[a, 0.86, b], [a, H, b]], 0.017, 6);
  const F = H - 0.06, B = H + 0.2, m = ['mdred', 'mdcream', 'mdgreen', 'mdyel', 'mdnavy'][(i * 3) % 5];
  K.quad(m, [-W - 0.16, F, 0.82], [W + 0.16, F, 0.82], [W + 0.16, B, -0.6], [-W - 0.16, B, -0.6], [[0, 0], [2, 0], [2, 1.4], [0, 1.4]]);
  K.quad(m, [W + 0.16, F - 0.01, 0.82], [-W - 0.16, F - 0.01, 0.82], [-W - 0.16, B - 0.01, -0.6], [W + 0.16, B - 0.01, -0.6], [[0, 0], [2, 0], [2, 1.4], [0, 1.4]], 0.5);
  K.card('mdfront', -W - 0.16, W + 0.16, F - 0.26, F, 0.825, [uv(0, 0.66), uv(1, 0.66), uv(1, 0.99), uv(0, 0.99)]);
  K.quad(m, [W + 0.16, F - 0.26, 0.82], [-W - 0.16, F - 0.26, 0.82], [-W - 0.16, F, 0.82], [W + 0.16, F, 0.82], undefined, 0.6);
  K.box('mdled', -W + 0.1, W - 0.1, H - 0.05, H - 0.02, 0.4, 0.44, 1, 1, '');
  // the price board, standing at the side
  if (i % 2) K.quad('mdfront', [-W, 1.25, 0.47], [-W + 0.42, 1.25, 0.47], [-W + 0.42, 1.95, 0.47], [-W, 1.95, 0.47], [uv(0, 0.02), uv(0.42, 0.02), uv(0.42, 0.6), uv(0, 0.6)]);
  // a gas bottle and a crate behind
  K.lathe('mdgas', -W + 0.3, -0.72, [[0.13, 0], [0.15, 0.05], [0.15, 0.5], [0.1, 0.6], [0.05, 0.62], [0.05, 0.7], [0.02, 0.72]], 12);
  K.box('mdyel', W - 0.6, W - 0.15, 0, 0.3, -0.95, -0.62, 1, 0.8);
  yield;
}

// ---------------------------------------------------------------- the gate of the car-free lane

function* gate(K: Kit): Generator<void> {
  // the mouth of 명동10길 on 명동길, seen from 명동길; the lane runs on to the south
  const ax = 5261.8, az = -724.95, bx = 5273.75, bz = -674.5, L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L;
  const at = (s: number, c: number): [number, number] => [ax + ux * s - uz * c, az + uz * s + ux * c];
  {
    const [x, z] = at(8.2, -0.9);
    K.frame(x, z, -uz, ux); // (its face to 명동길)
    const w = 0.62;
    K.tube('steel', [[-w, 0, 0], [-w, 0.86, 0], [-w + 0.05, 0.98, 0], [-w + 0.17, 1.03, 0], [w - 0.17, 1.03, 0], [w - 0.05, 0.98, 0], [w, 0.86, 0], [w, 0, 0]], 0.04, 10, 1, 0.8);
    K.box('mdgate', -w + 0.09, w - 0.09, 0.16, 0.94, -0.02, 0.02, 1, 0.5, 'f');
    K.card('mdgate', -w + 0.09, w - 0.09, 0.16, 0.94, 0.022);
    K.tube('steel', [[-w, 0.12, 0], [w, 0.12, 0]], 0.03, 8, 1, 0.8);
    for (const s of [-w, w]) K.box('steel', s - 0.05, s + 0.05, 0, 0.05, -0.28, 0.28, 1, 0.7);
  }
  {
    // the letters lie so that who comes from 명동길 reads them
    const [x, z] = at(13.5, 0);
    K.frame(x, z, -uz, ux);
    const N = 6, W = 1.5, D = 2.6;
    for (let i = 0; i < N; i++) {
      const z1 = D - (2 * D * i) / N, z0 = D - (2 * D * (i + 1)) / N;
      K.quad('mdletters', [-W, 0.078, z1], [W, 0.078, z1], [W, 0.078, z0], [-W, 0.078, z0], [[0, i / N], [1, i / N], [1, (i + 1) / N], [0, (i + 1) / N]]);
    }
  }
  yield;
}

// ---------------------------------------------------------------- pictures

const NAMES: [string, string, string, string, string][] = [
  // what, in English, ground colour, letters, food colour
  ['떡볶이', 'TTEOKBOKKI', '#a81f1a', '#fff4dc', '#b3270f'], ['회오리감자', 'TORNADO POTATO', '#d79a1c', '#3a1d08', '#d9a441'], ['닭강정', 'SWEET CHICKEN', '#7c2413', '#ffd978', '#9a4114'],
  ['계란빵', 'EGG BREAD', '#e3c06a', '#5a2d10', '#e2b455'], ['과일꼬치', 'FRUIT SKEWER', '#b02a47', '#fff2ee', '#c5203a'], ['버터구이 랍스터', 'LOBSTER', '#1f2a35', '#f4b64e', '#c9502a'],
  ['호떡', 'HOTTEOK', '#5d3a22', '#ffe6b0', '#c5893c'], ['왕만두', 'KING DUMPLING', '#e8e2d2', '#8e2018', '#e9ddc4'], ['어묵', 'FISH CAKE', '#20466b', '#f6efdc', '#caa066'],
  ['치즈구이', 'GRILLED CHEESE', '#d8b02c', '#4a2508', '#eed27c'], ['석류주스', 'FRESH JUICE', '#8a1630', '#ffe9e4', '#a51c33'], ['소고기 불초밥', 'BEEF SUSHI', '#23211f', '#f3e3c4', '#8d3b2b'],
];
const FONT = '"Noto Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';

export function pictures(M: PlaceMats) {
  const cells = (g: G, w: number, h: number, f: (n: (typeof NAMES)[number], i: number, cw: number, ch: number) => void) => {
    const cw = w / 4, ch = h / 3;
    for (let i = 0; i < KINDS; i++) {
      g.save();
      g.beginPath();
      g.rect((i % 4) * cw, Math.floor(i / 4) * ch, cw, ch);
      g.clip();
      g.translate((i % 4) * cw, Math.floor(i / 4) * ch);
      f(NAMES[i], i, cw, ch);
      g.restore();
    }
  };
  const text = (g: G, s: string, x: number, y: number, size: number, max: number, c: string, weight = 800) => {
    g.font = `${weight} ${size}px ${FONT}`;
    g.fillStyle = c;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(s, x, y, max);
  };
  const bits = (g: G, c: string, i: number, w: number, h: number, n: number, r: () => number, s: number) => {
    const v = parseInt(c.slice(1), 16);
    for (let q = 0; q < n; q++) {
      const k = 0.6 + r() * 0.75, x = r() * w, y = r() * h, col = [16, 8, 0].map((b) => Math.min(255, Math.round(((v >> b) & 255) * k)));
      g.fillStyle = 'rgba(20,8,2,0.4)';
      g.beginPath();
      g.ellipse(x + 2, y + 3, s * (0.8 + r() * 0.5), s * (i % 3 ? 0.55 : 0.35), i % 3 ? r() * 3 : 0.4, 0, 7);
      g.fill();
      g.fillStyle = `rgb(${col})`;
      g.beginPath();
      g.ellipse(x, y, s * (0.8 + r() * 0.5), s * (i % 3 ? 0.55 : 0.35), i % 3 ? r() * 3 : 0.4, 0, 7);
      g.fill();
      g.fillStyle = 'rgba(255,240,210,0.35)';
      g.beginPath();
      g.ellipse(x - s * 0.2, y - s * 0.15, s * 0.3, s * 0.12, 0.4, 0, 7);
      g.fill();
    }
  };
  M.add({
    mdbrick: [512, 512, (g, w, h) => {
      const r = rand(401), ch = h / 22, cw = w / 7;
      g.fillStyle = '#9b8f82';
      g.fillRect(0, 0, w, h);
      for (let j = 0; j < 22; j++) for (let i = -1; i < 7; i++) {
        const k = 0.78 + r() * 0.44;
        g.fillStyle = `rgb(${(126 * k) | 0},${(58 * k) | 0},${(43 * k) | 0})`;
        g.fillRect((i + (j % 2) * 0.5) * cw + 1.5, j * ch + 1.5, cw - 3, ch - 3);
      }
      grain(g, w, h, 16000, 0.2, r, 12);
    }],
    // the board of the police box: the name over a white line
    mdpolice: [1024, 144, (g, w, h) => {
      g.fillStyle = '#17457c';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#e9e6da';
      g.fillRect(0, h - 14, w, 5);
      text(g, '명동치안센터', w * 0.44, h * 0.46, 88, w * 0.55, '#f4f2ea');
      text(g, 'POLICE', w * 0.84, h * 0.46, 52, w * 0.24, '#f4f2ea', 700);
    }],
    mdbadge: [128, 128, (g, w) => {
      g.clearRect(0, 0, w, w);
      g.fillStyle = '#d8d2c0';
      g.beginPath();
      g.arc(w / 2, w / 2, 60, 0, 7);
      g.fill();
      g.fillStyle = '#7b6a3e';
      g.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? 20 : 48;
        g.lineTo(w / 2 + Math.cos(a) * q, w / 2 + Math.sin(a) * q);
      }
      g.fill();
    }],
    // twelve carts: below, the printed front with pictures and prices; above, the valance
    mdfront: [2048, 1024, (g, w, h) => {
      const r = rand(409);
      cells(g, w, h, ([ko, en, bg, fg, food], i, cw, ch) => {
        g.fillStyle = bg;
        g.fillRect(0, 0, cw, ch);
        text(g, ko, cw * 0.36, ch * 0.17, ch * 0.2, cw * 0.62, fg, 900);
        text(g, en, cw * 0.83, ch * 0.18, ch * 0.09, cw * 0.3, fg, 700);
        g.fillStyle = i % 2 ? '#efe8d6' : '#26211d';
        g.fillRect(0, ch * 0.345, cw, ch * 0.65);
        for (let q = 0; q < 3; q++) {
          const x = cw * (0.03 + q * 0.325);
          g.save();
          g.beginPath();
          g.rect(x, ch * 0.4, cw * 0.29, ch * 0.36);
          g.clip();
          g.fillStyle = ['#d9cfb9', '#4b2a1a', '#e9e5da'][q];
          g.fillRect(x, 0, cw, ch);
          g.translate(x, ch * 0.4);
          bits(g, food, i + q, cw * 0.29, ch * 0.36, 46, r, 15 + q * 3);
          g.restore();
          text(g, `${ko.slice(-3)}`, x + cw * 0.14, ch * 0.82, ch * 0.075, cw * 0.27, i % 2 ? '#2a201a' : '#f2ead8', 700);
          text(g, `${[5, 6, 8, 10, 15][(i + q * 2) % 5]},000`, x + cw * 0.14, ch * 0.92, ch * 0.09, cw * 0.27, i % 2 ? '#a3201a' : '#f0c04a', 900);
        }
      });
    }],
    mdfood: [1024, 768, (g, w, h) => {
      const r = rand(419);
      cells(g, w, h, ([, , , , food], i, cw, ch) => {
        g.fillStyle = i % 3 === 0 ? food : '#3a332c';
        g.fillRect(0, 0, cw, ch);
        for (let q = 0; q < 3; q++) {
          g.save();
          g.translate((cw * q) / 3 + 5, 6);
          g.beginPath();
          g.rect(0, 0, cw / 3 - 10, ch - 12);
          g.clip();
          bits(g, food, i, cw / 3 - 10, ch - 12, 70, r, 12);
          g.restore();
        }
      });
    }],
    mdgate: [512, 384, (g, w, h) => {
      g.fillStyle = '#474b4d';
      g.fillRect(0, 0, w, h);
      grain(g, w, h, 5000, 0.12, rand(421), 4);
      g.fillStyle = '#c3272b';
      g.beginPath();
      g.arc(w * 0.17, h * 0.2, 44, 0, 7);
      g.fill();
      g.fillStyle = '#f2efe6';
      g.fillRect(w * 0.17 - 29, h * 0.2 - 8, 58, 16);
      text(g, '명 동', w * 0.62, h * 0.14, 54, w * 0.5, '#d9a05a');
      text(g, '차없는거리', w * 0.62, h * 0.31, 58, w * 0.62, '#d9a05a');
      g.fillStyle = '#e9e6dc';
      g.fillRect(w * 0.36, h * 0.52, w * 0.58, 2);
      text(g, '운영시간', w * 0.46, h * 0.59, 24, w * 0.3, '#e9e6dc', 600);
      text(g, '매일 10:00~23:00', w * 0.65, h * 0.71, 42, w * 0.58, '#f2efe6');
      text(g, '걷는 거리', w * 0.17, h * 0.64, 36, w * 0.28, '#f2efe6');
      text(g, '보행자 우선', w * 0.5, h * 0.9, 24, w * 0.6, '#e9e6dc', 600);
    }],
    mdletters: [512, 1024, (g, w, h) => {
      const r = rand(431);
      g.clearRect(0, 0, w, h);
      g.save();
      g.scale(1, 2.6);
      text(g, '차없는', w / 2, h / 2.6 * 0.26, 158, w * 0.96, '#c99a1e', 900);
      text(g, '거리', w / 2, h / 2.6 * 0.74, 158, w * 0.8, '#c99a1e', 900);
      g.restore();
      g.globalCompositeOperation = 'destination-out';
      // worn along the joints of the pavers
      for (let y = 0; y < h; y += 20) g.fillRect(0, y, w, 2);
      for (let i = 0; i < 2600; i++) g.fillRect(r() * w, r() * h, 1 + r() * 7, 1 + r() * 4);
      g.globalCompositeOperation = 'source-over';
    }],
  }, {
    mdbrick: { pict: 'mdbrick', rough: 0.9, snow: true },
    mdpolice: { pict: 'mdpolice', rough: 0.45, lit: 0.8 },
    mdbadge: { pict: 'mdbadge', rough: 0.5, cut: true },
    mdfront: { pict: 'mdfront', rough: 0.5, lit: 0.45 },
    mdfood: { pict: 'mdfood', rough: 0.45, lit: 0.35 },
    mdgate: { pict: 'mdgate', rough: 0.5 },
    mdletters: { pict: 'mdletters', rough: 0.8, cut: true, bias: -6 },
    mdled: { pict: 'metal', color: 0xfff1d2, rough: 0.4, lit: 1.6 },
    mdlamp: { pict: 'metal', color: 0x2b62a0, rough: 0.35, lit: 1 },
    ired2: { pict: 'metal', color: 0xb02a24, rough: 0.45 },
    jwhite2: { pict: 'metal', color: 0xdedcd4, rough: 0.6, snow: true },
    mdblue: { pict: 'metal', color: 0x1c4a80, rough: 0.5 },
    mdsteel: { pict: 'metal', color: 0xb4b8ba, rough: 0.35, metal: 0.65, snow: true },
    mdred: { pict: 'metal', color: 0xa3261f, rough: 0.7, snow: true },
    mdcream: { pict: 'metal', color: 0xd8cfb8, rough: 0.7, snow: true },
    mdgreen: { pict: 'metal', color: 0x2f6a45, rough: 0.7, snow: true },
    mdyel: { pict: 'metal', color: 0xd3a129, rough: 0.7, snow: true },
    mdnavy: { pict: 'metal', color: 0x27344c, rough: 0.7, snow: true },
    mdgas: { pict: 'metal', color: 0x8f9496, rough: 0.6 },
  });
}

/** The carts by stretches of the street, so that only those nearby are built. */
const GROUPS = [CARTS.filter((c) => c[1] < -690 && c[0] < 5215), CARTS.filter((c) => c[1] < -690 && c[0] >= 5215), CARTS.filter((c) => c[1] >= -690 && c[1] < -590), CARTS.filter((c) => c[1] >= -590)];
const mean = (g: Cart[], k: number) => g.reduce((s, c) => s + c[k], 0) / Math.max(1, g.length);

export const PLACES: Place[] = [
  { id: 'md-police', x: 5169.5, z: -703, show: 320, build: (K) => box(K) },
  { id: 'md-gate', x: 5264, z: -716, show: 150, build: (K) => gate(K), boxes: [5264.6, -717.2, 0, 0.6, 0.2, 1.05] },
  ...GROUPS.filter((g) => g.length).map((g, n): Place => ({
    id: `md-carts${n}`, x: mean(g, 0), z: mean(g, 1), show: 190,
    *build(K) {
      for (const [i, c] of g.entries()) yield* cart(K, c, i + n * 7);
    },
    boxes: g.flatMap((c) => [c[0], c[1], c[2], 1.05, 0.5, 2.2]),
  })),
];
