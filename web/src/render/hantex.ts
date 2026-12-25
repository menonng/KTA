// Procedural textures for the Han (render/hanriver.ts): each new object has a texture of its own
// kind, drawn on a canvas when the river is built (after the first frames), so nothing is
// downloaded for them and the first screen does not wait.
//
//   ripples    tiling height-field normal map of a slow, wide river (two scales sampled in the shader)
//   revetment  식생블록: interlocking concrete blocks with grass in the joints (upper bank slope)
//   concrete   weathered in-situ concrete: formwork panel joints, tie holes, rain streaks (banks,
//              decks, piers)
//   steel      painted plate girder: web stiffeners every 1.5 m, bolted splices, run marks (tinted)
//   railing    pipe guard rail: posts every 2 m, two rails (alpha mask)
//   ballast    railway track bed: grey ballast, timber-brown concrete sleepers, two rails
//   willow     the low islands' cover: willow and reed greens, mottled
//   streak     a soft vertical streak (lamp reflections on the water at night)
import * as THREE from 'three';

function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

/** Tiling value noise (n x n), octaves summed, 0..1. */
function noise(n: number, cells: number[], seed: number) {
  const out = new Float32Array(n * n);
  let wsum = 0;
  cells.forEach((c, o) => {
    const r = rng(seed + o * 101);
    const g = new Float32Array(c * c);
    for (let i = 0; i < g.length; i++) g[i] = r();
    const w = 1 / (o + 1);
    wsum += w;
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const fx = (x / n) * c, fy = (y / n) * c;
        const x0 = Math.floor(fx), y0 = Math.floor(fy);
        const tx = fx - x0, ty = fy - y0;
        const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
        const a = g[(y0 % c) * c + (x0 % c)], b = g[(y0 % c) * c + ((x0 + 1) % c)];
        const d = g[((y0 + 1) % c) * c + (x0 % c)], e = g[((y0 + 1) % c) * c + ((x0 + 1) % c)];
        out[y * n + x] += w * (a + (b - a) * sx + (d - a) * sy + (a - b - d + e) * sx * sy);
      }
  });
  for (let i = 0; i < out.length; i++) out[i] /= wsum;
  return out;
}

function tex(c: HTMLCanvasElement, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

function canvas(w: number, h = w) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return { c, g: c.getContext('2d')! };
}

/** Pixels from a function (r, g, b in 0..255). */
function paint(n: number, f: (x: number, y: number, i: number) => [number, number, number, number?], srgb = true) {
  const { c, g } = canvas(n);
  const img = g.createImageData(n, n);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = y * n + x;
      const [r, gg, b, a = 255] = f(x, y, i);
      img.data[i * 4] = r;
      img.data[i * 4 + 1] = gg;
      img.data[i * 4 + 2] = b;
      img.data[i * 4 + 3] = a;
    }
  g.putImageData(img, 0, 0);
  return tex(c, srgb);
}

const cache = new Map<string, THREE.Texture>();
function once(key: string, make: () => THREE.Texture) {
  let t = cache.get(key);
  if (!t) cache.set(key, (t = make()));
  return t;
}

/** Normal map of a wide river's surface: long, low swell crossed by short wind ripples. */
export function rippleTexture() {
  const g = rippleSteps();
  for (;;) {
    const r = g.next();
    if (r.done) return r.value;
  }
}

/** The same, a millisecond's work a step. */
export function* rippleSteps(): Generator<void, THREE.Texture> {
  const have = cache.get('ripple');
  if (have) return have;
  const N = 256;
  const h = new Float32Array(N * N);
  const r = rng(7);
  // A random sea: many small sinusoids, each periodic over the tile, random phases, directions
  // spread round the wind. With this many, no two stand out and cross into a lattice (a handful of
  // sharp-crested wave trains did, at every mip level, and read as a grid from any distance).
  const sinT = new Float32Array(N);
  for (let i = 0; i < N; i++) sinT[i] = Math.sin((i / N) * 6.2832);
  for (let k = 0; k < 150; k++) {
    const ang = -0.5 + (r() + r() - 1) * 1.3;
    const f = 2 + r() * r() * 40;
    const kx = Math.round(Math.cos(ang) * f), ky = Math.round(Math.sin(ang) * f);
    const ph = Math.floor(r() * N);
    if (!kx && !ky) continue;
    const a = 1 / Math.pow(Math.hypot(kx, ky), 1.15);
    for (let y = 0; y < N; y++) {
      const row = y * N, b = ky * y + ph;
      for (let x = 0; x < N; x++) h[row + x] += a * sinT[(kx * x + b) & (N - 1)];
      // (the first ones run cold)
      if (y % (k < 4 ? 16 : 128) === 15 && k < 24) yield;
    }
    if (k % 3 === 2) yield;
  }
  // peaked crests and flat troughs, then scale so the slopes are those of a wind-ruffled river
  let ss = 0;
  for (let i = 0; i < h.length; i++) {
    ss += h[i] * h[i];
    if (i % 16384 === 16383) yield;
  }
  const sd = Math.sqrt(ss / h.length);
  for (let i = 0; i < h.length; i++) {
    const v = h[i] / sd;
    h[i] = v + 0.28 * v * v;
    if (i % 16384 === 16383) yield;
  }
  yield;
  let gs = 0;
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const dx = h[y * N + ((x + 1) % N)] - h[y * N + ((x + N - 1) % N)];
      gs += dx * dx;
    }
    if (y % 32 === 31) yield;
  }
  const k = 0.13 / Math.sqrt(gs / h.length);
  for (let i = 0; i < h.length; i++) h[i] *= k;
  yield;
  const { c, g } = canvas(N), img = g.createImageData(N, N);
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const dx = h[y * N + ((x + 1) % N)] - h[y * N + ((x + N - 1) % N)];
      const dy = h[((y + 1) % N) * N + x] - h[((y + N - 1) % N) * N + x];
      const nx = -dx * 1.4, ny = -dy * 1.4, l = Math.hypot(nx, ny, 1), i = (y * N + x) * 4;
      img.data[i] = (nx / l * 0.5 + 0.5) * 255;
      img.data[i + 1] = (ny / l * 0.5 + 0.5) * 255;
      img.data[i + 2] = (1 / l * 0.5 + 0.5) * 255;
      img.data[i + 3] = 255;
    }
    if (y % 16 === 15) yield;
  }
  g.putImageData(img, 0, 0);
  const t = cache.get('ripple') ?? tex(c, false);
  cache.set('ripple', t);
  return t;
}

/** 식생블록 (vegetated concrete revetment blocks): one tile is 2 x 2 m, 4 x 4 blocks. */
export function revetmentTexture() {
  return once('revet', () => {
    const N = 256;
    const nz = noise(N, [6, 24, 64], 11);
    const gz = noise(N, [16, 48], 12);
    const r = rng(5);
    const tone = Array.from({ length: 16 }, () => 0.86 + r() * 0.22);
    return paint(N, (x, y, i) => {
      const bx = Math.floor(x / 64), by = Math.floor(y / 64);
      const fx = (x % 64) / 64, fy = (y % 64) / 64;
      // each block a rounded square with a hole of grass in its middle; joints between blocks
      const edge = Math.min(fx, 1 - fx, fy, 1 - fy);
      const hole = Math.hypot(fx - 0.5, fy - 0.5) < 0.16;
      const grass = edge < 0.06 || hole;
      const n = nz[i];
      if (grass) {
        const gg = gz[i];
        const dry = gg > 0.62;
        return dry ? [120 + n * 40, 112 + n * 30, 70 + n * 20] : [62 + n * 40, 88 + n * 46, 38 + n * 22];
      }
      const t = tone[(by % 4) * 4 + (bx % 4)] * (0.82 + n * 0.3) * (edge < 0.1 ? 0.85 : 1);
      return [168 * t, 166 * t, 158 * t];
    });
  });
}

/** In-situ concrete, 4 x 4 m a tile: 1.2 x 2.4 m formwork panels, tie holes, rain streaks. */
export function concreteTexture() {
  return once('conc', () => {
    const N = 256;
    const nz = noise(N, [4, 12, 40, 96], 21);
    const st = noise(N, [64, 8], 22);
    return paint(N, (x, y, i) => {
      const u = x / N, v = y / N;
      const pu = (u * 4) / 1.2, pv = (v * 4) / 2.4;
      const ju = Math.abs(pu - Math.round(pu)) * 1.2, jv = Math.abs(pv - Math.round(pv)) * 2.4;
      const joint = Math.min(ju, jv) < 0.012 ? 0.8 : 1;
      const tu = ((u * 4) % 0.6) - 0.3, tv = ((v * 4) % 0.6) - 0.3;
      const tie = Math.hypot(tu, tv) < 0.022 ? 0.7 : 1;
      // streaks hanging down from the top of each panel row
      const streak = 1 - 0.18 * Math.max(0, st[(i % N) + 0] - 0.45) * (1 - (pv % 1));
      const n = 0.84 + nz[i] * 0.3;
      const k = n * joint * tie * streak;
      return [190 * k, 187 * k, 178 * k];
    });
  });
}

/** Painted plate girder (greyscale, tinted by vertex colour), 6 x 3 m a tile. */
export function steelTexture() {
  return once('steel', () => {
    const N = 256;
    const nz = noise(N, [8, 32, 128], 31);
    return paint(N, (x, y, i) => {
      const u = (x / N) * 6, v = (y / N) * 3;
      const stiff = Math.abs(u % 1.5 - 0.75) < 0.03 ? 0.78 : 1; // web stiffeners
      const flange = v < 0.12 || v > 2.88 ? 0.9 : 1;
      const splice = Math.abs(u - 3) < 0.35 && Math.abs((v % 0.15) - 0.075) < 0.02 && Math.abs((u % 0.15) - 0.075) < 0.02 ? 0.6 : 1;
      const runs = 1 - 0.1 * Math.max(0, nz[i] - 0.55) * (v / 3);
      const k = (0.86 + nz[i] * 0.2) * stiff * flange * splice * runs;
      return [220 * k, 220 * k, 220 * k];
    });
  });
}

/** Pipe guard rail: post every 2 m (u 0..1 is 2 m), rails at the top and halfway (alpha in r). */
export function railingTexture() {
  return once('rail', () => {
    const { c, g } = canvas(128, 128);
    g.fillStyle = '#000';
    g.fillRect(0, 0, 128, 128);
    g.fillStyle = '#fff';
    g.fillRect(0, 0, 128, 9); // top rail
    g.fillRect(0, 58, 128, 6); // mid rail
    g.fillRect(0, 116, 128, 6); // bottom rail
    g.fillRect(58, 0, 8, 128); // post
    return tex(c, false);
  });
}

/** Track bed, 4 m along x 2.5 m across a tile: ballast, sleepers every 0.6 m, two rails. */
export function ballastTexture() {
  return once('ballast', () => {
    const N = 256;
    const nz = noise(N, [32, 96], 41);
    return paint(N, (x, y, i) => {
      const u = (x / N) * 4, v = (y / N) * 2.5;
      const n = nz[i];
      if (Math.abs(v - 0.53) < 0.035 || Math.abs(v - 1.97) < 0.035) return [150, 146, 140]; // rail heads
      if (Math.abs((u % 0.6) - 0.3) < 0.12 && v > 0.2 && v < 2.3) return [120 + n * 30, 116 + n * 28, 108 + n * 24]; // concrete sleeper
      return [92 + n * 70, 88 + n * 66, 82 + n * 60];
    });
  });
}

/** The low islands' cover (willow, reed): mottled greens with lighter seed heads, 8 m a tile. */
export function willowTexture() {
  return once('willow', () => {
    const N = 256;
    const nz = noise(N, [8, 32, 128], 51);
    const n2 = noise(N, [64], 52);
    return paint(N, (x, y, i) => {
      const n = nz[i];
      const reed = n2[i] > 0.66;
      return reed ? [128 + n * 40, 124 + n * 36, 82 + n * 20] : [42 + n * 50, 70 + n * 64, 30 + n * 24];
    });
  });
}

/** A soft streak, bright along its middle (lamp reflections). */
export function streakTexture() {
  return once('streak', () => {
    const { c, g } = canvas(32, 128);
    const img = g.createImageData(32, 128);
    for (let y = 0; y < 128; y++)
      for (let x = 0; x < 32; x++) {
        const u = (x + 0.5) / 32 - 0.5, v = (y + 0.5) / 128;
        const a = Math.exp(-u * u * 40) * Math.sin(Math.PI * v) ** 0.7 * (0.75 + 0.25 * Math.sin(v * 70));
        const i = (y * 32 + x) * 4;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = Math.min(255, a * 255);
        img.data[i + 3] = 255;
      }
    g.putImageData(img, 0, 0);
    const t = tex(c, false);
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    return t;
  });
}
