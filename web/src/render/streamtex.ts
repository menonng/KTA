// Textures of the streams (render/streams.ts), all painted here a few rows at a time: one array
// texture for everything solid (a layer each: retaining wall, boulder pitching, vegetated blocks,
// the walks, the bed, columns, stair treads ...; the alpha channel is the surface's height, read as
// relief) and one card atlas for the plants. Colours follow photographs of 도림천, 불광천, 홍제천
// and 안양천 (looked at only, docs/licenses.md).
import * as THREE from 'three';

/** Layers, in the order they are painted. */
export const L = { WALL: 0, STONE: 1, BLOCK: 2, PATH_A: 3, PATH_B: 4, PATH_C: 5, GRASS: 6, BED: 7, COPE: 8, SOFFIT: 9, COLUMN: 10, TREAD: 11, ROCK: 12, STEEL: 13 } as const;
export const LAYERS = 14;
/** Metres a tile covers (u, v). */
export const TILE: [number, number][] = [[3, 3], [3.2, 3.2], [2, 2], [3.8, 3.8], [3.8, 3.8], [3.8, 3.8], [4, 4], [3, 3], [2, 2], [4, 4], [2.4, 2.4], [1.2, 1.2], [1, 1], [2, 2]];
/** Height of the relief (m) between alpha 0 and 1. */
export const RELIEF = [0.03, 0.22, 0.07, 0.008, 0.012, 0.008, 0.07, 0.1, 0.012, 0.03, 0.012, 0.012, 0.03, 0.01];

const hash = (x: number, y: number, s: number) => {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const mod = (a: number, n: number) => ((a % n) + n) % n;
const smooth = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** Tiling value noise with `n` cells across the tile. */
function vn(u: number, v: number, n: number, s: number, m = n) {
  const x = u * n, y = v * m, i = Math.floor(x), j = Math.floor(y);
  let f = x - i, g = y - j;
  f = f * f * (3 - 2 * f);
  g = g * g * (3 - 2 * g);
  const a = hash(mod(i, n), mod(j, m), s), b = hash(mod(i + 1, n), mod(j, m), s), c = hash(mod(i, n), mod(j + 1, m), s), d = hash(mod(i + 1, n), mod(j + 1, m), s);
  return (a + (b - a) * f) * (1 - g) + (c + (d - c) * f) * g;
}
const fbm = (u: number, v: number, n: number, s: number) => vn(u, v, n, s) * 0.5 + vn(u, v, n * 2, s + 1) * 0.28 + vn(u, v, n * 4, s + 2) * 0.22;
/** Stones: distance to the joint and the stone's number (tiling, n x m stones). */
const vo = { edge: 0, id: 0 };
function stones(u: number, v: number, n: number, m: number, s: number, jit: number) {
  const x = u * n, y = v * m, i = Math.floor(x), j = Math.floor(y);
  let a = 9, b = 9, id = 0;
  for (let q = -1; q <= 1; q++)
    for (let p = -1; p <= 1; p++) {
      const ci = mod(i + p, n), cj = mod(j + q, m);
      const dx = i + p + 0.5 + (hash(ci, cj, s) - 0.5) * jit - x + (cj & 1 ? 0.25 : -0.25), dy = j + q + 0.5 + (hash(ci, cj, s + 1) - 0.5) * jit - y;
      const d = Math.pow(dx ** 4 + dy ** 4, 0.25);
      if (d < a) {
        b = a;
        a = d;
        id = hash(ci, cj, s + 2);
      } else if (d < b) b = d;
    }
  vo.edge = b - a;
  vo.id = id;
}

type RGBH = [number, number, number, number];
const mixc = (o: RGBH, r: number, g: number, b: number, k: number) => {
  o[0] += (r - o[0]) * k;
  o[1] += (g - o[1]) * k;
  o[2] += (b - o[2]) * k;
};
const grey = (o: RGBH, l: number, warm = 0) => {
  o[0] = l + warm;
  o[1] = l;
  o[2] = l - warm;
};

/** Block paving: joint distance (m) and number; w x h blocks in running bond on a tile. */
function bond(x: number, y: number, w: number, h: number, nx: number, ny: number) {
  const r = Math.floor(y / h), xx = x + (r & 1 ? w / 2 : 0), c = Math.floor(xx / w);
  const dx = Math.abs(xx - (c + 0.5) * w), dy = Math.abs(y - (r + 0.5) * h);
  vo.edge = Math.min(w / 2 - dx, h / 2 - dy);
  vo.id = hash(mod(c, nx), mod(r, ny), 77);
}

/** One texel of a layer: u, v in 0..1 (v up the wall, along the walk), colour 0..255, height 0..1. */
const paintAt: ((o: RGBH, u: number, v: number) => void)[] = [
  // retaining wall: 1.5 m x 0.75 m form panels, tie holes, water stains from the top
  (o, u, v) => {
    const n = fbm(u, v, 5, 1), f = vn(u, v, 90, 4);
    grey(o, 134 + n * 34 + f * 12, 3);
    const px = mod(u * 2, 1), py = mod(v * 4, 1);
    const j = Math.min(Math.min(px, 1 - px) * 1.5, Math.min(py, 1 - py) * 0.75);
    o[3] = 0.6 + n * 0.12 - (j < 0.012 ? 0.35 : 0);
    if (j < 0.012) mixc(o, 74, 72, 68, 0.6);
    const hx = (mod(u * 4, 1) - 0.5) * 0.75, hy = (py - 0.5) * 0.75, r = Math.hypot(hx, hy);
    if (r < 0.018) {
      mixc(o, 52, 50, 48, 0.85);
      o[3] = 0.1;
    }
    const st = smooth(0.55, 0.9, vn(u, v, 26, 7, 2)) * (0.35 + 0.65 * vn(u, v, 60, 9, 4));
    mixc(o, 62, 62, 56, st * 0.55);
    const lime = smooth(0.72, 0.95, vn(u, v, 34, 11, 2));
    mixc(o, 196, 194, 186, lime * 0.35);
  },
  // boulder pitching with earth and grass in the joints
  (o, u, v) => {
    const w = vn(u, v, 12, 21) * 0.05;
    stones(u + w, v + w, 7, 8, 23, 0.8);
    const e = smooth(0.03, 0.2, vo.edge), n = fbm(u, v, 14, 25);
    const l = 104 + vo.id * 56 + (n - 0.5) * 50;
    grey(o, l, 2 + vo.id * 6);
    const g = vn(u, v, 40, 27);
    const over = smooth(0.46, 0.7, fbm(u, v, 5, 29));
    mixc(o, 82 + g * 46, 78 + g * 40, 52 + g * 16, Math.max(1 - e, over * smooth(0.3, 0.6, g + 0.15) * 0.8));
    o[3] = Math.min(1, e * (0.55 + 0.45 * smooth(0.1, 0.6, vo.edge)) + (n - 0.5) * 0.12);
  },
  // vegetated concrete blocks, 0.5 m, grass out of their cells
  (o, u, v) => {
    const x = mod(u * 4, 1) - 0.5, y = mod(v * 4 + (Math.floor(u * 4) & 1 ? 0.5 : 0), 1) - 0.5;
    const r = Math.max(Math.abs(x), Math.abs(y)), n = fbm(u, v, 24, 31), gr = vn(u, v, 80, 35);
    grey(o, 128 + n * 40, 4);
    const over = smooth(0.42, 0.62, fbm(u, v, 6, 38));
    const cell = r < 0.27 || r > 0.475 ? 1 : 0;
    const g = Math.max(cell * smooth(0.2, 0.5, n), over * smooth(0.25, 0.55, gr + 0.2));
    mixc(o, 116 + gr * 70, 106 + gr * 56, 62 + gr * 26, g);
    o[3] = 0.55 - cell * 0.4 + g * gr * 0.6;
  },
  // 도림천: a salmon-red cycle lane with a dashed yellow middle, white edge, and a block walk
  (o, u, v) => walkway(o, u, v, [160, 106, 90], 0.56),
  // 안양천, 홍제천: worn dark asphalt for both, yellow dashes
  (o, u, v) => walkway(o, u, v, [86, 86, 86], 1),
  // 불광천: a red cycle lane beside a green walk
  (o, u, v) => walkway(o, u, v, [148, 74, 62], -0.54),
  // the low bank: matted straw, sedge, mud
  (o, u, v) => {
    const a = fbm(u, v, 5, 61), b = vn(u, v, 46, 63, 20), c = vn(u, v, 110, 65, 60);
    o[0] = 98 + b * 44 + c * 34;
    o[1] = 90 + b * 38 + c * 30;
    o[2] = 62 + b * 24 + c * 18;
    mixc(o, 76 + c * 34, 84 + c * 34, 48 + c * 18, smooth(0.5, 0.75, a) * 0.5);
    mixc(o, 84 + c * 22, 75 + c * 20, 58 + c * 14, smooth(0.5, 0.28, a) * 0.5);
    o[3] = b * 0.5 + c * 0.5;
  },
  // the bed: silt, gravel and cobbles
  (o, u, v) => {
    const a = fbm(u, v, 4, 71);
    stones(u, v, 22, 22, 73, 0.9);
    const e = smooth(0.05, 0.4, vo.edge) * smooth(0.35, 0.6, a + vo.id * 0.3);
    grey(o, 66 + a * 24, 7);
    mixc(o, 96 + vo.id * 60, 90 + vo.id * 58, 78 + vo.id * 54, e);
    o[3] = e * (0.4 + 0.6 * vo.id);
  },
  // parapets and copings: fair-faced concrete, dark under the arris
  (o, u, v) => {
    const n = fbm(u, v, 7, 81), f = vn(u, v, 120, 83);
    grey(o, 158 + n * 26 + f * 12, 3);
    const s = smooth(0.6, 0.95, vn(u, v, 30, 85, 2));
    mixc(o, 92, 90, 84, s * 0.45);
    const j = Math.abs(mod(u, 1) - 0.5) > 0.494 ? 1 : 0;
    mixc(o, 80, 78, 74, j * 0.7);
    o[3] = 0.6 + n * 0.3 - j * 0.6;
  },
  // under the slabs: beams' shadow lines, soot and lime
  (o, u, v) => {
    const n = fbm(u, v, 5, 91), f = vn(u, v, 100, 94);
    grey(o, 116 + n * 34 + f * 10, 3);
    const p = mod(v * 4, 1);
    const j = Math.min(p, 1 - p);
    if (j < 0.02) mixc(o, 60, 58, 55, 0.7);
    mixc(o, 176, 172, 162, smooth(0.7, 0.9, vn(u, v, 9, 96, 18)) * 0.4);
    mixc(o, 98, 70, 48, smooth(0.8, 0.97, vn(u, v, 16, 98)) * 0.5);
    o[3] = 0.5 + n * 0.3 - (j < 0.02 ? 0.4 : 0);
  },
  // columns: off-white paint over concrete, scuffed, dirty at splash height
  (o, u, v) => {
    const n = fbm(u, v, 5, 101), f = vn(u, v, 110, 104);
    grey(o, 196 + n * 20 + f * 7, 4);
    mixc(o, 150, 146, 136, smooth(0.55, 0.9, vn(u, v, 22, 106, 2)) * 0.5);
    mixc(o, 138, 134, 126, smooth(0.76, 0.86, fbm(u, v, 9, 108)) * 0.7);
    o[3] = 0.5 + n * 0.2 + f * 0.1;
  },
  // stair treads: precast terrazzo-grey with a rough nosing line
  (o, u, v) => {
    const f = vn(u, v, 130, 111), n = fbm(u, v, 6, 113);
    grey(o, 146 + n * 26 + (f - 0.5) * 38, 2);
    o[3] = 0.5 + (f - 0.5) * 0.4;
    const j = Math.min(u, 1 - u) < 0.006;
    if (j) mixc(o, 78, 76, 72, 0.7);
  },
  // stepping stones and boulders: granite
  (o, u, v) => {
    const f = vn(u, v, 100, 121), g = vn(u, v, 60, 123), n = fbm(u, v, 4, 125);
    grey(o, 132 + n * 40 + (f - 0.5) * 40, 4);
    if (g > 0.86) mixc(o, 58, 56, 56, 0.6);
    mixc(o, 92, 96, 70, smooth(0.6, 0.85, fbm(u, v, 5, 128)) * 0.4);
    o[3] = n * 0.7 + f * 0.3;
  },
  // painted steel (rails, footbridges): the colour is the vertex colour's
  (o, u, v) => {
    const n = fbm(u, v, 6, 131), f = vn(u, v, 90, 133);
    grey(o, 214 + n * 22 + f * 6, 0);
    mixc(o, 128, 88, 60, smooth(0.78, 0.92, fbm(u, v, 12, 135)) * 0.6);
    o[3] = 0.5 + n * 0.2;
  },
];

/** The walks: u across (0 the water's side), one tile 3.8 m. `split` > 0: lane, then pavers;
 *  < 0: lane, then a green walk; 1: one surface. */
function walkway(o: RGBH, u: number, v: number, lane: [number, number, number], split: number) {
  const s = Math.abs(split), f = vn(u, v, 200, 41), n = fbm(u, v, 5, 43), x = u * 3.8;
  const wear = smooth(0.55, 0.85, fbm(u, v, 3, 45));
  if (u < s || split === 1) {
    o[0] = lane[0] + (f - 0.5) * 46 + (n - 0.5) * 26;
    o[1] = lane[1] + (f - 0.5) * 40 + (n - 0.5) * 24;
    o[2] = lane[2] + (f - 0.5) * 36 + (n - 0.5) * 22;
    o[3] = 0.35 + (f - 0.5) * 0.4;
    mixc(o, 128, 116, 104, wear * 0.4);
    const mid = Math.abs(x - s * 1.9);
    if (mid < 0.05 && v < 0.52) mixc(o, 206, 168, 58, 0.55 + 0.4 * f);
  } else if (split > 0) {
    bond(x, v * 3.8, 0.211, 0.105556, 18, 36);
    const l = 142 + vo.id * 30 + (f - 0.5) * 26;
    o[0] = l + 8;
    o[1] = l - 2;
    o[2] = l - 10;
    if (vo.edge < 0.006) mixc(o, 84, 78, 70, 0.75);
    o[3] = 0.4 + smooth(0, 0.012, vo.edge) * 0.4;
  } else {
    o[0] = 74 + (f - 0.5) * 34;
    o[1] = 106 + (f - 0.5) * 40;
    o[2] = 82 + (f - 0.5) * 32;
    o[3] = 0.35 + (f - 0.5) * 0.4;
    mixc(o, 120, 118, 100, wear * 0.35);
  }
  // white lines at the lane's edge, kerbs along both sides, grit against them
  if (split !== 1 && Math.abs(x - s * 3.8) < 0.05) mixc(o, 208, 206, 198, 0.75);
  const k = Math.min(x, 3.8 - x);
  if (k < 0.11) {
    grey(o, 150 + (f - 0.5) * 26 + n * 14, 3);
    if (mod(v * 3.8, 0.95) < 0.012 || k > 0.1) mixc(o, 78, 76, 70, 0.7);
    o[3] = 1;
  } else mixc(o, 112, 100, 76, smooth(0.5, 0.11, k) * (0.25 + 0.5 * n));
}

/** The array texture: painted `rows` a step (yields between), sRGB colour, height in alpha. */
export function* streamArray(size: number): Generator<void, THREE.DataArrayTexture> {
  const d = new Uint8Array(size * size * 4 * LAYERS);
  const o: RGBH = [0, 0, 0, 0];
  for (let l = 0; l < LAYERS; l++) {
    const p = paintAt[l], b = l * size * size * 4;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        p(o, (x + 0.5) / size, (y + 0.5) / size);
        const i = b + (y * size + x) * 4;
        d[i] = Math.max(0, Math.min(255, o[0]));
        d[i + 1] = Math.max(0, Math.min(255, o[1]));
        d[i + 2] = Math.max(0, Math.min(255, o[2]));
        d[i + 3] = Math.max(0, Math.min(255, o[3] * 255));
      }
      yield;
    }
  }
  const t = new THREE.DataArrayTexture(d, size, size, LAYERS);
  t.format = THREE.RGBAFormat;
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.needsUpdate = true;
  t.onUpdate = () => {
    // (the GPU has it: 20 MB of bytes let go)
    (t.image as { data: Uint8Array | null }).data = null;
  };
  return t;
}

/** Colour under the clear parts of a card (else the mips grow dark rims). */
function cardTexture(w: number, h: number, bg: [number, number, number], draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  draw(g);
  const s = g.getImageData(0, 0, w, h).data, d = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4, j = ((h - 1 - y) * w + x) * 4; // (bottom row first)
      const a = s[i + 3] / 255;
      for (let k = 0; k < 3; k++) d[j + k] = s[i + k] * a + bg[k] * (1 - a);
      d[j + 3] = s[i + 3];
    }
  c.width = c.height = 0;
  const t = new THREE.DataTexture(d, w, h);
  t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

/** Plants, four cells across: common reed with plumes, silver grass, a shrub, low weeds. */
export function plantTexture() {
  const C = 256;
  return cardTexture(C * 4, C, [126, 112, 72], (g) => {
    let sd = 5;
    const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    const blade = (x: number, y: number, h: number, lean: number, w: number, col: string, droop = 0) => {
      g.strokeStyle = col;
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(x + lean * 0.35, y - h * 0.65, x + lean, y - h + droop);
      g.stroke();
    };
    const straw = (k = 0) => {
      const l = 0.62 + r() * 0.42;
      return `rgb(${(186 - k * 60) * l | 0},${(164 - k * 28) * l | 0},${(106 - k * 40) * l | 0})`;
    };
    g.lineCap = 'round';
    // reed
    g.save();
    g.beginPath();
    g.rect(0, 0, C, C);
    g.clip();
    for (let i = 0; i < 74; i++) {
      const x = 26 + r() * (C - 52), h = 120 + r() * 112, lean = (r() - 0.5) * 50;
      blade(x, C, h, lean, 2 + r() * 1.2, straw(r() * 0.5));
      for (let k = 0; k < 4; k++) blade(x + lean * 0.3 * k * 0.4, C - h * (0.2 + 0.18 * k), 26 + r() * 30, (r() < 0.5 ? -1 : 1) * (16 + r() * 26), 2.2, straw(r() * 0.8), 14);
      if (r() < 0.62)
        for (let k = 0; k < 16; k++) {
          const l = 0.7 + r() * 0.4;
          g.strokeStyle = `rgb(${168 * l | 0},${148 * l | 0},${118 * l | 0})`;
          g.lineWidth = 1.8;
          const px = x + lean - lean * k * 0.004, py = C - h + k * 1.9;
          g.beginPath();
          g.moveTo(px, py);
          g.lineTo(px + (r() - 0.3) * 13, py + 6 + r() * 6);
          g.stroke();
        }
    }
    g.restore();
    // silver grass: a fountain of arching leaves, pale plumes
    g.save();
    g.beginPath();
    g.rect(C, 0, C, C);
    g.clip();
    for (let i = 0; i < 120; i++) {
      const a = (r() - 0.5) * 2;
      blade(C * 1.5 + a * 26, C, 90 + r() * 80 - Math.abs(a) * 20, a * 105, 2.2, straw(r()), Math.abs(a) * 46);
    }
    for (let i = 0; i < 15; i++) {
      const a = (r() - 0.5) * 2, h = 170 + r() * 60, x = C * 1.5 + a * 16, tx = x + a * 62;
      blade(x, C, h, a * 62, 1.8, straw(0.1));
      for (let k = 0; k < 22; k++) {
        const l = 0.82 + r() * 0.24;
        g.strokeStyle = `rgba(${222 * l | 0},${212 * l | 0},${192 * l | 0},0.95)`;
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(tx, C - h + k);
        g.quadraticCurveTo(tx + a * 14, C - h + 4 + k, tx + a * 18 + (r() - 0.5) * 12, C - h + 20 + k * 1.2);
        g.stroke();
      }
    }
    g.restore();
    // shrub: bare twigs with some dull green leaves
    g.save();
    g.beginPath();
    g.rect(C * 2, 0, C, C);
    g.clip();
    const twig = (x: number, y: number, a: number, len: number, w: number) => {
      const x2 = x + Math.sin(a) * len, y2 = y - Math.cos(a) * len;
      const l = 0.7 + r() * 0.5;
      g.strokeStyle = `rgb(${96 * l | 0},${80 * l | 0},${62 * l | 0})`;
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x2, y2);
      g.stroke();
      if (len > 11) for (let k = 0; k < 3; k++) twig(x + (x2 - x) * (0.5 + 0.25 * k), y + (y2 - y) * (0.5 + 0.25 * k), a + (r() - 0.5) * 1.5, len * (0.5 + r() * 0.24), Math.max(1.1, w * 0.62));
      else {
        g.fillStyle = r() < 0.55 ? `rgb(${88 * l | 0},${100 * l | 0},${52 * l | 0})` : `rgb(${134 * l | 0},${106 * l | 0},${62 * l | 0})`;
        g.beginPath();
        g.ellipse(x2, y2, 4.6, 2.8, r() * 3, 0, 7);
        g.fill();
      }
    };
    for (let i = 0; i < 9; i++) twig(C * 2.5 + (r() - 0.5) * 60, C, (r() - 0.5) * 1.3, 60 + r() * 30, 3.6);
    g.restore();
    // low weeds
    g.save();
    g.beginPath();
    g.rect(C * 3, 0, C, C);
    g.clip();
    for (let i = 0; i < 240; i++) {
      const x = C * 3 + 14 + r() * (C - 28);
      blade(x, C, 40 + r() * 130 * (0.4 + 0.6 * r()), (r() - 0.5) * 90, 2.4, r() < 0.45 ? `rgb(${88 + r() * 34 | 0},${104 + r() * 34 | 0},${50 + r() * 16 | 0})` : straw(r() * 0.7), r() * 26);
    }
    g.restore();
  });
}

/** Balusters of the light steel railing, 1.2 m a tile (alpha cut). */
export function balusterTexture() {
  const t = cardTexture(128, 64, [150, 165, 172], (g) => {
    for (let i = 0; i < 10; i++) {
      const x = i * 12.8 + 4;
      const k = g.createLinearGradient(x, 0, x + 4.4, 0);
      k.addColorStop(0, 'rgb(176,192,199)');
      k.addColorStop(0.5, 'rgb(158,175,183)');
      k.addColorStop(1, 'rgb(104,118,126)');
      g.fillStyle = k;
      g.fillRect(x, 0, 4.4, 64);
    }
  });
  t.wrapS = THREE.RepeatWrapping;
  return t;
}
