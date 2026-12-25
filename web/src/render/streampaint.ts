// The bytes of the streams' array texture (render/streamtex.ts), painted off the main thread: several
// seconds of noise and stones at 512, too much to slice into frames. In a worker it answers with the
// bytes; without workers the main thread paints them a row a step. Colours follow photographs of
// 도림천, 불광천, 홍제천 and 안양천 (looked at only, docs/licenses.md).

/** Layers, in the order they are painted. */
export const L = { WALL: 0, STONE: 1, BLOCK: 2, PATH_A: 3, PATH_B: 4, PATH_C: 5, GRASS: 6, BED: 7, COPE: 8, SOFFIT: 9, COLUMN: 10, TREAD: 11, ROCK: 12, STEEL: 13, ASHLAR: 14, SLABS: 15, CONC: 16 } as const;
export const LAYERS = 17;
/** Metres a tile covers (u, v). */
export const TILE: [number, number][] = [[3, 3], [3.2, 3.2], [2, 2], [3.8, 3.8], [3.8, 3.8], [3.8, 3.8], [4, 4], [3, 3], [2, 2], [4, 4], [2.4, 2.4], [1.2, 1.2], [1, 1], [2, 2], [4.8, 3.2], [3.6, 7.2], [3.8, 7.6]];
/** Height of the relief (m) between alpha 0 and 1. */
export const RELIEF = [0.03, 0.055, 0.07, 0.008, 0.012, 0.008, 0.07, 0.1, 0.012, 0.03, 0.012, 0.012, 0.03, 0.01, 0.03, 0.004, 0.006];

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
    stones(u + vn(u, v, 12, 21) * 0.018, v + vn(u, v, 12, 22) * 0.018, 7, 8, 23, 0.8);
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
  // 청계천's walls: long blocks of dressed granite, 0.4 m courses, buff to grey, picked faces with
  // a smooth margin, dark open joints, rain streaks and moss in the lowest course
  (o, u, v) => {
    const x = u * 4.8, y = v * 3.2;
    bond(x, y, 1.2, 0.4, 4, 8);
    const e = vo.edge, id = vo.id, f = vn(u, v, 220, 141, 150), g = vn(u, v, 90, 143, 60), n = fbm(u, v, 6, 145);
    const l = 146 + id * 40 + (n - 0.5) * 34 + (f - 0.5) * 40;
    grey(o, l, 6 + ((id * 7.3) % 1) * 9);
    if (g > 0.84) mixc(o, 84, 80, 76, 0.4);
    mixc(o, 104, 100, 92, smooth(0.55, 0.9, vn(u, v, 40, 147, 3)) * 0.4);
    mixc(o, 78, 86, 58, smooth(0.62, 0.85, fbm(u, v, 7, 149)) * 0.35);
    const face = smooth(0.012, 0.045, e);
    if (e < 0.007) mixc(o, 48, 45, 42, 0.85);
    else mixc(o, 176, 170, 160, (1 - face) * 0.3);
    o[3] = e < 0.007 ? 0 : 0.45 + face * (0.25 + (f - 0.5) * 0.35 + (n - 0.5) * 0.3);
  },
  // the walk by the square: granite slabs 0.6 x 0.9 m, a band of dark ones every 7.2 m
  (o, u, v) => {
    const x = u * 3.6, y = v * 7.2;
    bond(y, x, 0.9, 0.6, 8, 6);
    const e = vo.edge, id = vo.id, f = vn(u, v, 200, 151, 400), n = fbm(u, v, 5, 153);
    grey(o, 158 + id * 30 + (n - 0.5) * 26 + (f - 0.5) * 34, 5);
    if (y < 0.6) mixc(o, 78, 78, 80, 0.75);
    mixc(o, 112, 106, 96, smooth(0.6, 0.9, fbm(u, v, 9, 155)) * 0.35);
    if (e < 0.005) mixc(o, 70, 67, 62, 0.75);
    o[3] = e < 0.005 ? 0 : 0.6 + (f - 0.5) * 0.3;
  },
  // the walk further down: buff concrete with washed gravel, a joint every 3.8 m, grass at both edges
  (o, u, v) => {
    const f = vn(u, v, 240, 161, 480), g = vn(u, v, 120, 163, 240), n = fbm(u, v, 4, 165), x = u * 3.8, y = mod(v * 7.6, 3.8);
    o[0] = 158 + (n - 0.5) * 34 + (f - 0.5) * 34;
    o[1] = 142 + (n - 0.5) * 32 + (f - 0.5) * 32;
    o[2] = 116 + (n - 0.5) * 28 + (f - 0.5) * 28;
    if (g > 0.8) mixc(o, 98, 92, 84, 0.45);
    mixc(o, 108, 100, 86, smooth(0.58, 0.85, fbm(u, v, 5, 167)) * 0.4);
    const j = Math.min(y, 3.8 - y);
    if (j < 0.008) mixc(o, 74, 68, 58, 0.8);
    // a thin crack that wanders across here and there
    const c = Math.abs(v * 7.6 - 5.4 - (vn(u, v, 9, 169, 1) - 0.5) * 0.9);
    if (c < 0.006) mixc(o, 80, 72, 60, 0.7);
    const k = Math.min(x, 3.8 - x) + (vn(u, v, 6, 171, 60) - 0.5) * 0.16;
    mixc(o, 92 + f * 40, 88 + f * 38, 52 + f * 20, smooth(0.14, 0.02, k));
    o[3] = j < 0.008 ? 0 : 0.5 + (f - 0.5) * 0.4;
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

/** All layers' bytes, a row a step (yields between): sRGB colour, height in alpha. */
export function* streamBytes(size: number): Generator<void, Uint8Array> {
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
  return d;
}

// In a worker: paint once, answer with the bytes (transferred).
const scope = globalThis as unknown as { document?: unknown; onmessage: ((e: MessageEvent) => void) | null; postMessage(m: unknown, t: Transferable[]): void };
if (typeof scope.document === 'undefined' && typeof (globalThis as { WorkerGlobalScope?: unknown }).WorkerGlobalScope !== 'undefined') {
  scope.onmessage = (e: MessageEvent<number>) => {
    const g = streamBytes(e.data);
    let r = g.next();
    while (!r.done) r = g.next();
    scope.postMessage(r.value, [r.value.buffer as ArrayBuffer]);
  };
}
