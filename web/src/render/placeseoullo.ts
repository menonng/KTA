// 서울로 7017 over the 서울역 junction and the railway: what stands on the old flyover (the deck itself:
// kta_core::skywalk, its underside and piers: render/overpass.ts). After Mapillary street photographs
// of 2023 and 2026 and photographs on Wikimedia Commons, looked at only: a bare floor of pale concrete,
// round concrete planters of every size with a ring of blue light under them, some stepped with
// a timber seat, glass along the edges on grey posts, tall posts with lamps, a round white lift tower.
// Where each planter stands and what grows in it are made up; so are all sizes (off the photographs).
import type { Surface } from '../play/climb';
import { hash, rand, type Kit, type PlaceMats, type V3 } from './placekit';
import type { Place } from './photoplaces';
import { vegDoy } from './seasonveg';
import { SKY, SKY_FREE, SKY_SLAB, skyReady } from './skydecks';

/** Round tubs: x, z, height of the deck, radius, kind (0 low bed, 1 shrub tub, 2 stepped with a seat, 3 tree). */
type Tub = { x: number; z: number; y: number; r: number; kind: number; seed: number };
/** Walkers keep to the middle this wide either side (kta_core::sim). */
const CLEAR = 2.05;
const WIDE = 4;

let tubs: Tub[] | null = null;
function plan(): Tub[] {
  if (tubs) return tubs;
  tubs = [];
  for (const d of SKY.decks) {
    if (d.half < WIDE) continue;
    let next = 6, at = 0, n = 0;
    for (let k = 0; k + 1 < d.x.length; k++) {
      const dx = d.x[k + 1] - d.x[k], dz = d.z[k + 1] - d.z[k], l = Math.hypot(dx, dz);
      while (next < at + l) {
        const t = (next - at) / l, h = hash(n * 13.7 + 3.1), h2 = hash(h * 811.3), side = n % 2 ? 1 : -1;
        const kind = h < 0.26 ? 0 : h < 0.58 ? 1 : h < 0.76 ? 2 : 3, room = d.half - CLEAR - 0.1, r = Math.min(room / 2, [1.42, 0.62 + 0.4 * h2, 1.3, 1.05 + 0.3 * h2][kind]);
        const off = side * (d.half - 0.12 - r), x = d.x[k] + dx * t + (dz / l) * off, z = d.z[k] + dz * t - (dx / l) * off, y = d.y[k] + (d.y[k + 1] - d.y[k]) * t;
        // (not where a link or the other branch leaves)
        const clear = SKY.decks.every((o) => o === d || o.x.every((ox, j) => {
          if (!j) return true;
          const vx = ox - o.x[j - 1], vz = o.z[j] - o.z[j - 1], q = Math.max(0, Math.min(1, ((x - o.x[j - 1]) * vx + (z - o.z[j - 1]) * vz) / (vx * vx + vz * vz || 1)));
          return Math.hypot(x - o.x[j - 1] - vx * q, z - o.z[j - 1] - vz * q) > o.half + r + 0.6;
        }));
        if (y > 1 && clear) tubs.push({ x, z, y, r, kind, seed: n });
        next += 2 * r + 0.5 + 2.2 * h2 * h2;
        n++;
      }
      at += l;
    }
  }
  return tubs;
}

const DECK_UP = 0.12;

export function sprigs(K: Kit, m: string, cx: number, cy: number, cz: number, rx: number, ry: number, n: number, s: number, seed: number) {
  for (let i = 0; i < n; i++) {
    const a = hash(seed + i * 1.71) * 6.2832, u = hash(seed + i * 2.93) * 1.7 - 0.7, w = Math.sqrt(Math.max(0, 1 - u * u)), q = 0.72 + 0.32 * hash(seed + i * 4.1);
    const n0: V3 = [Math.cos(a) * w, u, Math.sin(a) * w], x = cx + n0[0] * rx * q, y = cy + n0[1] * ry * q, z = cz + n0[2] * rx * q, b = hash(seed + i * 5.3) * 6.2832, c = Math.cos(b) * s, t = Math.sin(b) * s, tilt = (hash(seed + i * 6.7) - 0.3) * s;
    const up: V3 = [n0[0] * 0.55, 0.75, n0[2] * 0.55];
    K.quad(m, [x - c, y - s, z - t], [x + c, y - s, z + t], [x + c + t * 0.4, y + s, z + t + tilt], [x - c + t * 0.4, y + s, z - t + tilt], undefined, 0.72 + 0.34 * Math.max(0, u) + 0.2 * hash(seed + i * 7.9), [up, up, up, up]);
  }
}

function tub(K: Kit, b: Tub) {
  const { r, kind, seed } = b, y = b.y + DECK_UP, d = vegDoy(), bare = d > 338 || d < 82, m = bare ? 'srtwig' : d > 285 ? (hash(seed * 3.3) < 0.6 ? 'srleafa' : 'srleafr') : d < 112 && seed % 3 === 0 ? 'srbloom' : 'srleaf';
  K.frame(b.x, b.z);
  const H = [0.5, 0.78, 0.46, 0.72][kind], N = 28;
  // the ring of light under it, its glow on the floor
  K.lathe('srblue', 0, 0, [[r - 0.12, y + 0.01], [r - 0.1, y + 0.07]], N);
  const g = r * 1.75;
  K.quad('srpool', [-g, y + 0.015, g], [g, y + 0.015, g], [g, y + 0.015, -g], [-g, y + 0.015, -g]);
  let top = y + H, in0 = r - 0.09;
  K.lathe('srtub', 0, 0, [[r - 0.1, y + 0.06], [r, y + 0.12], [r + 0.01, y + H - 0.02], [r - 0.01, y + H], ...(kind === 2 ? [[r * 0.56, y + H] as const] : [[in0, y + H] as const, [in0, y + H - 0.12] as const])], N, 1.2);
  if (kind === 2) {
    // a smaller tub on the round step, slats of dark timber on a third of it
    const q = r * 0.58;
    K.lathe('srtub', 0, 0, [[q, top], [q + 0.01, top + 0.44], [q - 0.09, top + 0.45], [q - 0.09, top + 0.33]], N, 1.2);
    const a0 = seed * 1.9;
    for (let i = 0; i < 9; i++) {
      const a = a0 + i * 0.25, c = a + 0.23, P = (t: number, u: number, h: number): V3 => [Math.cos(t) * u, top + h, Math.sin(t) * u];
      K.quad('srslat', P(c, q + 0.04, 0.05), P(c, r - 0.02, 0.05), P(a, r - 0.02, 0.05), P(a, q + 0.04, 0.05));
      K.quad('srslat', P(c, r - 0.02, 0), P(a, r - 0.02, 0), P(a, r - 0.02, 0.05), P(c, r - 0.02, 0.05), undefined, 0.8);
    }
    top += 0.45;
    in0 = q - 0.09;
  }
  K.disc('plazasoil', 0, top - 0.09, 0, in0, N, 0.9);
  if (kind === 0) {
    if (!bare) sprigs(K, m === 'srbloom' ? 'srleaf' : m, 0, top - 0.02, 0, in0 * 0.92, 0.34, 90, 0.13, seed * 31);
    else sprigs(K, 'srtwig', 0, top + 0.02, 0, in0 * 0.8, 0.3, 26, 0.24, seed * 31);
  } else if (kind === 1) sprigs(K, seed % 4 === 1 ? 'srleaf' : m, 0, top + 0.42 + r * 0.2, 0, r * 0.95, 0.6 + r * 0.25, bare && seed % 4 !== 1 ? 40 : 110, bare && seed % 4 !== 1 ? 0.3 : 0.15, seed * 37);
  else {
    // a young tree of several stems
    const th = kind === 2 ? 2.3 : 3.1 + 0.9 * hash(seed * 7.7), stems = 3 + (seed % 2);
    for (let i = 0; i < stems; i++) {
      const a = (i / stems) * 6.2832 + seed, e: V3 = [Math.cos(a) * th * 0.3, top + th * 0.86, Math.sin(a) * th * 0.3], mid: V3 = [Math.cos(a) * 0.16, top + th * 0.4, Math.sin(a) * 0.16];
      K.tube('ybark', [[Math.cos(a) * 0.05, top - 0.1, Math.sin(a) * 0.05], mid, e], [0.045, 0.034, 0.012], 5, 1);
      for (let j = 0; j < 3; j++) {
        const f = 0.45 + j * 0.2, p: V3 = [mid[0] + (e[0] - mid[0]) * f, mid[1] + (e[1] - mid[1]) * f, mid[2] + (e[2] - mid[2]) * f], g = a + (j - 1) * 1.4;
        K.tube('ybark', [p, [p[0] + Math.cos(g) * 0.5, p[1] + 0.42, p[2] + Math.sin(g) * 0.5]], [0.018, 0.006], 4, 1);
      }
    }
    sprigs(K, m, 0, top + th * 0.78, 0, th * 0.36, th * 0.33, bare ? 60 : 210, bare ? 0.3 : 0.17, seed * 41);
    sprigs(K, 'srleaf', 0, top - 0.02, 0, in0 * 0.85, 0.16, 26, 0.12, seed * 43);
  }
}

/** The steel under the slab: girders along it, cross frames between them, brackets out to the edge, pipes. */
function* girders(K: Kit, inside: (x: number, z: number) => boolean): Generator<void> {
  for (const d of SKY.decks) {
    const n = d.x.length, wide = d.half > WIDE, F = wide ? [-0.78, -0.27, 0.27, 0.78] : [-0.62, 0.62], bot = wide ? 1.38 : 1.05;
    const side = (k: number): [number, number] => {
      const a = Math.max(0, k - 1), b = Math.min(n - 1, k + 1), ux = d.x[b] - d.x[a], uz = d.z[b] - d.z[a], l = Math.hypot(ux, uz) || 1;
      return [uz / l, -ux / l];
    };
    const N = Array.from({ length: n }, (_, k) => side(k));
    K.frame(0, 0);
    let run = 0;
    for (let k = 0; k + 1 < n; k++) {
      const l = Math.hypot(d.x[k + 1] - d.x[k], d.z[k + 1] - d.z[k]), s0 = run;
      run += l;
      if (Math.min(d.y[k], d.y[k + 1]) <= SKY_FREE || !inside((d.x[k] + d.x[k + 1]) / 2, (d.z[k] + d.z[k + 1]) / 2)) continue;
      // a point t along the piece, o m to the side, h under the walk
      const P = (t: number, o: number, h: number): V3 => {
        const nx = N[k][0] + (N[k + 1][0] - N[k][0]) * t, nz = N[k][1] + (N[k + 1][1] - N[k][1]) * t;
        return [d.x[k] + (d.x[k + 1] - d.x[k]) * t + nx * o, d.y[k] + (d.y[k + 1] - d.y[k]) * t - h, d.z[k] + (d.z[k + 1] - d.z[k]) * t + nz * o];
      };
      const plate = (a: V3, b: V3, c: V3, e: V3, u: number, v: number, m = 'srgirder', q = 1) => {
        const t = [[0, 0], [u, 0], [u, v], [0, v]] as const;
        K.quad(m, a, b, c, e, t, q);
        K.quad(m, b, a, e, c, [t[1], t[0], t[3], t[2]], q);
      };
      for (const f of F) {
        const o = f * d.half;
        plate(P(0, o, bot), P(1, o, bot), P(1, o, SKY_SLAB - 0.02), P(0, o, SKY_SLAB - 0.02), l, 1);
        plate(P(0, o - 0.24, bot), P(1, o - 0.24, bot), P(1, o + 0.24, bot), P(0, o + 0.24, bot), l, 0.48, 'srgirder', 1.06);
      }
      // cross frames every 5 m of the walk, a bracket each side where they are and between them
      for (let s = Math.ceil(s0 / 2.5) * 2.5; s < run; s += 2.5) {
        const t = (s - s0) / l, full = Math.round(s / 2.5) % 2 === 0, e = d.half + 0.2;
        if (full) for (let i = 0; i + 1 < F.length; i++) {
          const a = F[i] * d.half, b = F[i + 1] * d.half, y0 = wide ? 1.05 : 0.8;
          plate(P(t, a, y0), P(t, b, y0), P(t, b, SKY_SLAB), P(t, a, SKY_SLAB), b - a, 0.6, 'srgirder', 0.94);
        }
        for (const g of [-1, 1]) {
          const a = g * Math.abs(F[0]) * d.half;
          K.quad('srgirder', P(t, a, bot - 0.1), P(t, g * e, SKY_SLAB + 0.16), P(t, g * e, SKY_SLAB), P(t, a, SKY_SLAB), [[0, 0], [1, 0.6], [1, 0.8], [0, 0.8]]);
          K.quad('srgirder', P(t, g * e, SKY_SLAB + 0.16), P(t, a, bot - 0.1), P(t, a, SKY_SLAB), P(t, g * e, SKY_SLAB), [[1, 0.6], [0, 0], [0, 0.8], [1, 0.8]]);
        }
        if (full && wide) for (const o of [-0.12, 0.14]) K.tube('srgirder', [P(t, o * d.half, SKY_SLAB), P(t, o * d.half, 1.22)], 0.015, 4);
      }
      if (wide) for (const [o, r] of [[-0.12, 0.09], [-0.06, 0.05], [0.14, 0.11]]) K.tube('srgirder', [P(0, o * d.half, 1.22), P(1, o * d.half, 1.22)], r, 7, 1, 0.8);
      if (k % 12 === 11) yield;
    }
    yield;
  }
}

/** The way up from the bus stops (photographs 245454798348819, 1475116459712788, 378317591222357): a stair in a hall
 *  of green glass on pale green sheet, over a rounded house of concrete, to the link at its east end. Not climbed. */
const STAIR = { x: 4227, z: 94.7, w: 1.25, foot: 1.6, peak: 18.6, end: 30.4, top: 10.5 };
const HOUSE = { x: 4249.5, z: 94, a: 5.4, b: 3.3, h: 6.1 };
function* stairhouse(K: Kit): Generator<void> {
  const { w, foot, peak, end, top } = STAIR, fl = (x: number) => (x <= foot ? 0 : x >= peak ? top : (top * (x - foot)) / (peak - foot));
  K.frame(STAIR.x, STAIR.z);
  const xs = [0, foot];
  for (let i = 1; i <= 12; i++) xs.push(foot + ((peak - foot) * i) / 12);
  for (let i = 1; i <= 8; i++) xs.push(peak + ((end - peak) * i) / 8);
  const under = (x: number) => (x < foot + 1.4 ? 0 : fl(x) - 1.05), band = (x: number) => fl(x) + 0.75, roof = (x: number) => fl(x) + (x < 0.01 ? 2.9 : 3.15);
  for (const [i, x0] of xs.entries()) {
    // frames: two posts and a beam over
    for (const s of [-1, 1]) K.tube('srmint', [[x0, under(x0), s * w], [x0, roof(x0), s * w]], 0.05, 6);
    K.tube('srmint', [[x0, roof(x0), -w], [x0, roof(x0) + 0.12, 0], [x0, roof(x0), w]], 0.05, 6);
    const x1 = xs[i + 1];
    if (x1 === undefined) break;
    for (const s of [-1, 1]) {
      const z = s * w, sheet = (m: string, a: (x: number) => number, b: (x: number) => number, o: number, U: number) => {
        const q: V3[] = [[x0, a(x0), z + o * s], [x1, a(x1), z + o * s], [x1, b(x1), z + o * s], [x0, b(x0), z + o * s]], t = q.map((e) => [e[0] / U, e[1] / U] as const);
        K.quad(m, q[0], q[1], q[2], q[3], t);
        K.quad(m, q[1], q[0], q[3], q[2], [t[1], t[0], t[3], t[2]]);
      };
      sheet('srmintsheet', under, band, 0.03, 1.4);
      sheet('srgreen', band, roof, 0, 2);
      for (const h of [0.76, 1.95, 3.12]) K.tube('srmint', [[x0, fl(x0) + h, z], [x1, fl(x1) + h, z]], h > 3 || h < 1 ? 0.045 : 0.028, 5);
      K.tube('sryellow', [[x0, fl(x0) + 0.98, z - 0.2 * s], [x1, fl(x1) + 0.98, z - 0.2 * s]], 0.03, 5);
    }
    // glass over it, the sheet under it
    const r: V3[] = [[x0, roof(x0) + 0.05, w], [x1, roof(x1) + 0.05, w], [x1, roof(x1) + 0.05, -w], [x0, roof(x0) + 0.05, -w]];
    K.quad('srgreen', r[0], r[1], r[2], r[3]);
    K.quad('srgreen', r[1], r[0], r[3], r[2]);
    if (x1 > foot + 1.5) K.quad('srsoffit', [x0, under(x0), -w], [x1, under(x1), -w], [x1, under(x1), w], [x0, under(x0), w], [[x0, 0], [x1, 0], [x1, 2.5], [x0, 2.5]]);
    if (i % 4 === 3) yield;
  }
  // the steps
  const n = 62;
  for (let i = 0; i < n; i++) {
    const a = foot + ((peak - foot) * i) / n, b = foot + ((peak - foot) * (i + 1)) / n, y = (top * i) / n, h = top / n;
    K.quad('srtub', [a, y, w - 0.05], [a, y, -w + 0.05], [a, y + h, -w + 0.05], [a, y + h, w - 0.05], undefined, 0.8);
    K.flat('srtub', a, b, -w + 0.05, w - 0.05, y + h, 1.5);
  }
  K.flat('srtub', peak, end, -w, w, top + 0.01, 1.5);
  // the way in at the foot, a wall at the far end but for the link's side
  for (const s of [-1, 1]) K.box('srmint', -0.03, 0.03, 0, 2.3, s * 0.62 - 0.03, s * 0.62 + 0.03);
  K.box('srmint', -0.04, 0.04, 2.26, 2.36, -w, w, 1, 1, '');
  K.quad('srgreen', [0, 0.05, -0.6], [0, 0.05, 0.6], [0, 2.26, 0.6], [0, 2.26, -0.6]);
  K.quad('srgreen', [end, top, w], [end, top, -w], [end, top + 3.1, -w], [end, top + 3.1, w]);
  // a round leg under the flight, two under the landing
  for (const x of [11.2, 28.6]) K.lathe('srtub', x, 0, [[0.34, 0], [0.34, fl(x) - 1.02]], 16, 1.4);
  yield;
  // the rounded house
  K.frame(HOUSE.x, HOUSE.z);
  const M = 40, E = (i: number, g: number, y: number): V3 => {
    const a = (i / M) * Math.PI * 2;
    return [Math.cos(a) * (HOUSE.a + g), y, Math.sin(a) * (HOUSE.b + g)];
  };
  const skin = (m: string, i0: number, i1: number, y0: number, y1: number, g: number, U: number, whole = false) => {
    let s = 0;
    for (let i = i0; i < i1; i++) {
      const A = E(i, g, y0), B = E(i + 1, g, y0), l = Math.hypot(A[0] - B[0], A[2] - B[2]), u0 = whole ? (i - i0) / (i1 - i0) : s / U, u1 = whole ? (i + 1 - i0) / (i1 - i0) : (s + l) / U, v = whole ? 1 : (y1 - y0) / U;
      s += l;
      K.quad(m, B, A, E(i, g, y1), E(i + 1, g, y1), [[1 - u1, 0], [1 - u0, 0], [1 - u0, v], [1 - u1, v]]);
    }
  };
  skin('srhouse', 0, M, 0, HOUSE.h, 0, 2.4);
  for (const y of [2.9]) skin('srjoint', 0, M, y, y + 0.03, 0.006, 1);
  for (let i = 0; i < M; i++) K.quad('srfloor', E(i, 0, HOUSE.h), [0, HOUSE.h, 0], [0, HOUSE.h, 0], E(i + 1, 0, HOUSE.h));
  // its big dark windows (south-west and south), steel round them, glass below
  for (const [a, b] of [[14, 18], [6, 10]]) {
    skin('srsteel', a, b, 3.35, 5.35, 0.03, 1);
    skin('srdark', a, b, 3.43, 5.27, 0.05, 1, true);
  }
  for (const [a, b] of [[15, 18], [4, 6]]) {
    skin('srsteel', a, b, 0.05, 2.5, 0.03, 1);
    skin('srdark', a, b, 0.1, 2.42, 0.05, 1, true);
  }
  // round pots with thin shrubs along the wall
  for (let i = 0; i < 9; i++) {
    const a = 0.95 + i * 0.27, x = Math.cos(a) * (HOUSE.a + 0.42), z = Math.sin(a) * (HOUSE.b + 0.3);
    K.lathe('srtub', x, z, [[0.2, 0], [0.27, 0.5], [0.22, 0.5], [0.2, 0.42], [0.01, 0.42]], 12, 1, 0.95);
    sprigs(K, 'plazasprig', x, 0.95, z, 0.26, 0.5, 34, 0.07, i * 13 + 7);
  }
  yield;
}

function* zone(K: Kit, inside: (x: number, z: number) => boolean): Generator<void> {
  // the floor: concrete over the map's paving (each branch a hair higher than the last)
  for (const [i, d] of SKY.decks.entries()) {
    const n = d.x.length, nx: number[] = [], nz: number[] = [];
    for (let k = 0; k < n; k++) {
      const a = Math.max(0, k - 1), b = Math.min(n - 1, k + 1), ux = d.x[b] - d.x[a], uz = d.z[b] - d.z[a], l = Math.hypot(ux, uz) || 1;
      (nx[k] = uz / l), (nz[k] = -ux / l);
    }
    let s = 0;
    for (let k = 0; k + 1 < n; k++) {
      const l = Math.hypot(d.x[k + 1] - d.x[k], d.z[k + 1] - d.z[k]), s0 = s;
      s += l;
      if (!inside((d.x[k] + d.x[k + 1]) / 2, (d.z[k] + d.z[k + 1]) / 2) || Math.max(d.y[k], d.y[k + 1]) < 0.05) continue;
      K.frame(0, 0);
      const h = d.half + 0.3, up = DECK_UP - i * 0.004, P = (q: number, f: number): V3 => [d.x[q] + nx[q] * h * f, d.y[q] + up, d.z[q] + nz[q] * h * f], uv = (v: number, f: number) => [(f * h) / 5, v / 5] as const;
      // (three strips: the deck bends with the land across its width too)
      for (const [f0, f1] of [[-1, 0], [0, 1]]) K.quad('srfloor', P(k, f0), P(k + 1, f0), P(k + 1, f1), P(k, f1), [uv(s0, f0), uv(s, f0), uv(s, f1), uv(s0, f1)]);
    }
    yield;
  }
  yield* girders(K, inside);
  // the edges: a kerb, glass, grey posts with a rail
  for (const e of SKY.edges) {
    const n = e.pts.length / 3, at = (k: number): V3 => [e.pts[k * 3], e.pts[k * 3 + 1] + 0.06, e.pts[k * 3 + 2]];
    let run = 0;
    for (let k = 0; k + 1 < n; k++) {
      const a = at(k), b = at(k + 1), l = Math.hypot(b[0] - a[0], b[2] - a[2]);
      run += l;
      if (l < 0.05 || !inside((a[0] + b[0]) / 2, (a[2] + b[2]) / 2)) continue;
      const ux = (b[0] - a[0]) / l, uz = (b[2] - a[2]) / l, dy = b[1] - a[1];
      K.frame(a[0], a[2], ux, uz);
      const y = (x: number, h: number) => a[1] + (dy * x) / l + h;
      const strip = (m: string, h0: number, h1: number, z: number, back: boolean, U: number, c = 1) => {
        const q: V3[] = [[0, y(0, h0), z], [l, y(l, h0), z], [l, y(l, h1), z], [0, y(0, h1), z]], t: [number, number][] = [[run / U, 0], [(run + l) / U, 0], [(run + l) / U, (h1 - h0) / U], [run / U, (h1 - h0) / U]];
        back ? K.quad(m, q[1], q[0], q[3], q[2], [t[1], t[0], t[3], t[2]], c) : K.quad(m, q[0], q[1], q[2], q[3], t, c);
      };
      strip('srtub', -0.1, 0.28, 0.12, false, 1.2);
      strip('srtub', -0.1, 0.28, -0.12, true, 1.2);
      K.quad('srtub', [0, y(0, 0.28), 0.12], [l, y(l, 0.28), 0.12], [l, y(l, 0.28), -0.12], [0, y(0, 0.28), -0.12], [[run / 1.2, 0], [(run + l) / 1.2, 0], [(run + l) / 1.2, 0.2], [run / 1.2, 0.2]]);
      strip('srglass', 0.3, 1.32, 0, false, 2);
      strip('srglass', 0.3, 1.32, 0, true, 2);
      K.tube('srsteel', [[0, y(0, 1.36), 0], [l, y(l, 1.36), 0]], 0.026, 6);
      // (every sixth post goes on up, a small lamp on it)
      const tall = k % 6 === 3;
      K.box('srsteel', -0.03, 0.03, y(0, 0.2), y(0, tall ? 2.75 : 1.38), -0.045, 0.045, 1, 1, tall ? '' : 'u');
      if (tall) K.box('srlamp', -0.045, 0.045, y(0, 2.55), y(0, 2.8), -0.06, 0.06, 1, 1, '');
      if (k % 60 === 59) yield;
    }
    yield;
  }
  let n = 0;
  for (const b of plan()) if (inside(b.x, b.z)) {
    tub(K, b);
    if (++n % 3 === 0) yield;
  }
  // tall white posts with their lamps up the sides, every thirty metres
  for (const d of SKY.decks) {
    if (d.half < WIDE) continue;
    for (let k = 3, q = 0; k < d.x.length - 1; k += 4, q++) {
      if (d.y[k] < 1.5 || !inside(d.x[k], d.z[k])) continue;
      const ux = d.x[k + 1] - d.x[k - 1], uz = d.z[k + 1] - d.z[k - 1], l = Math.hypot(ux, uz), s = q % 2 ? 1 : -1, o = s * (d.half - 0.02);
      K.frame(d.x[k] + (uz / l) * o, d.z[k] - (ux / l) * o, uz / l * -s, (-ux / l) * -s);
      const y = d.y[k];
      K.lathe('srwhite', 0, 0, [[0.1, y], [0.09, y + 0.4], [0.06, y + 6.4], [0.01, y + 6.45]], 12);
      for (const [h, a] of [[4.4, 0.5], [5.2, -0.6], [6.0, 0]]) {
        const c = Math.cos(a), t = Math.sin(a);
        K.tube('srwhite', [[0, y + h, 0], [c * 0.32, y + h + 0.05, t * 0.32]], 0.02, 5);
        K.lathe('srwhite', c * 0.36, t * 0.36, [[0.05, y + h - 0.05], [0.085, y + h - 0.08], [0.07, y + h + 0.12], [0.01, y + h + 0.14]], 10);
        K.disc('srlamp', c * 0.36, y + h - 0.06, t * 0.36, 0.08, 10);
        K.quad('srlamp', [c * 0.36 - 0.06, y + h - 0.085, t * 0.36 - 0.06], [c * 0.36 + 0.06, y + h - 0.085, t * 0.36 - 0.06], [c * 0.36 + 0.06, y + h - 0.085, t * 0.36 + 0.06], [c * 0.36 - 0.06, y + h - 0.085, t * 0.36 + 0.06]);
      }
    }
    yield;
  }
}

/** The lift towers: at the end of a short link, a round shaft of pale concrete (x, z, radius, height of the deck, yaw to it). */
const TOWERS: [number, number, number, number][] = [[4224.35, 94.05, 1.3, 12.2]];
function* tower(K: Kit, [x, z, r, top]: (typeof TOWERS)[number]): Generator<void> {
  K.frame(x, z);
  const H = top + 4.2;
  K.lathe('srtub', 0, 0, [[r, -0.3], [r, H - 0.3], [r - 0.06, H], [0.01, H + 0.03]], 28, 1.6, 1.06);
  for (const y of [3.4, 6.8, 10.2, 13.4]) if (y < H - 0.5) K.lathe('srjoint', 0, 0, [[r + 0.006, y], [r + 0.006, y + 0.03]], 28);
  for (const [y, s] of [[0.05, 1], [0.05, -1], [top + 0.12, -1]] as const) {
    // steel doors in a flat frame, one to the pavement, one on the deck
    const D = r - 0.12;
    if (s > 0) {
      K.box('srsteel', -0.68, 0.68, y, y + 2.45, D, r + 0.1, 1, 0.8);
      K.card('srdoor', -0.55, 0.55, y, y + 2.25, r + 0.105);
    } else {
      K.box('srsteel', -0.68, 0.68, y, y + 2.45, -r - 0.1, -D, 1, 0.8, y > 1 ? '' : 'u');
      K.quad('srdoor', [0.55, y, -r - 0.105], [-0.55, y, -r - 0.105], [-0.55, y + 2.25, -r - 0.105], [0.55, y + 2.25, -r - 0.105]);
    }
  }
  yield;
}

type G = CanvasRenderingContext2D;
export function pictures(M: PlaceMats) {
  const conc = (base: string, seed: number, joints: boolean) => (g: G, w: number, h: number) => {
    const r = rand(seed);
    g.fillStyle = base;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) {
      const x = r() * w, y = r() * h, q = 30 + r() * 110, k = r() < 0.5 ? '70,66,58' : '225,221,210';
      for (const [ox, oy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) {
        const f = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, q);
        f.addColorStop(0, `rgba(${k},0.13)`);
        f.addColorStop(1, `rgba(${k},0)`);
        g.fillStyle = f;
        g.fillRect(x + ox - q, y + oy - q, 2 * q, 2 * q);
      }
    }
    for (let i = 0; i < 9000; i++) ((g.fillStyle = r() < 0.5 ? `rgba(60,56,50,${r() * 0.2})` : `rgba(235,231,222,${r() * 0.2})`), g.fillRect(r() * w, r() * h, 1 + r() * 1.6, 1 + r() * 1.6));
    if (!joints) return;
    // saw cuts, hairline cracks, old gum and tyre-dark smudges
    g.fillStyle = 'rgba(48,45,40,0.75)';
    g.fillRect(0, 0, w, 3);
    g.fillRect(0, 0, 3, h);
    for (let i = 0; i < 5; i++) {
      let x = r() * w, y = r() * h, a = r() * 6.3;
      g.strokeStyle = 'rgba(62,58,52,0.5)';
      g.lineWidth = 1.1;
      g.beginPath();
      g.moveTo(x, y);
      for (let j = 0; j < 26; j++) ((a += (r() - 0.5) * 0.9), (x += Math.cos(a) * 9), (y += Math.sin(a) * 9), g.lineTo(x, y));
      g.stroke();
    }
    for (let i = 0; i < 40; i++) ((g.fillStyle = `rgba(58,54,49,${0.15 + r() * 0.3})`), g.beginPath(), g.ellipse(r() * w, r() * h, 1.5 + r() * 2.5, 1.5 + r() * 2, 0, 0, 7), g.fill());
  };
  const spray = (cols: string[], seed: number, n = 40) => (g: G, w: number, h: number) => {
    const r = rand(seed);
    g.clearRect(0, 0, w, h);
    for (let i = 0; i < n; i++) {
      const a = r() * 6.3, d = r() * w * 0.36;
      g.save();
      g.translate(w / 2 + Math.cos(a) * d, h / 2 + Math.sin(a) * d);
      g.rotate(r() * 6.3);
      g.fillStyle = cols[Math.floor(r() * cols.length)];
      const l = w * (0.11 + r() * 0.07);
      g.beginPath();
      g.moveTo(0, 0);
      g.quadraticCurveTo(l * 0.42, -l * 0.5, 0, -l);
      g.quadraticCurveTo(-l * 0.42, -l * 0.5, 0, 0);
      g.fill();
      g.restore();
    }
  };
  M.add({
    srfloor: [1024, 1024, conc('#a8a499', 503, true)],
    srtub: [512, 512, conc('#b4b0a4', 509, false)],
    srleaf: [128, 128, spray(['#4b6330', '#61783a', '#39502a', '#7c8d48'], 521)],
    srleafa: [128, 128, spray(['#a8772a', '#c0923c', '#8a5a22', '#7d7a35'], 523)],
    srleafr: [128, 128, spray(['#8c3a26', '#a8553a', '#6e2a20', '#b0702f'], 541)],
    srbloom: [128, 128, spray(['#d9ac22', '#e6c040', '#b98a14', '#8d9440'], 547, 60)],
    srtwig: [128, 128, (g, w, h) => {
      const r = rand(557);
      g.clearRect(0, 0, w, h);
      g.strokeStyle = '#6b5c4d';
      for (let i = 0; i < 9; i++) {
        const x = w * (0.3 + 0.4 * r());
        g.lineWidth = 2.6;
        g.beginPath();
        g.moveTo(x, h);
        g.quadraticCurveTo(x + (r() - 0.5) * 30, h * 0.5, x + (r() - 0.5) * 90, h * 0.05);
        g.stroke();
      }
    }],
    srslat: [64, 256, (g, w, h) => {
      const r = rand(563);
      g.fillStyle = '#3f3a35';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 90; i++) ((g.fillStyle = r() < 0.5 ? 'rgba(20,17,14,0.3)' : 'rgba(120,108,94,0.2)'), g.fillRect(r() * w, 0, 1 + r() * 2, h));
      g.fillStyle = 'rgba(8,7,6,0.8)';
      g.fillRect(0, 0, 4, h);
    }],
    srpool: [128, 128, (g, w) => {
      g.clearRect(0, 0, w, w);
      const f = g.createRadialGradient(w / 2, w / 2, w * 0.2, w / 2, w / 2, w * 0.5);
      f.addColorStop(0, 'rgb(255,255,255)');
      f.addColorStop(0.45, 'rgb(150,150,150)');
      f.addColorStop(1, 'rgb(0,0,0)');
      g.fillStyle = f;
      g.fillRect(0, 0, w, w);
    }],
    srdoor: [128, 256, (g, w, h) => {
      g.fillStyle = '#8d9294';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < w; i++) ((g.fillStyle = `rgba(${i % 2 ? '255,255,255' : '0,0,0'},0.05)`), g.fillRect(i, 0, 1, h));
      g.fillStyle = '#2f3436';
      g.fillRect(w / 2 - 1.5, 0, 3, h);
      for (const x of [w * 0.12, w * 0.6]) ((g.fillStyle = '#39474e'), g.fillRect(x, h * 0.14, w * 0.28, h * 0.42));
    }],
  }, {
    srfloor: { pict: 'srfloor', rough: 0.92, snow: true },
    srtub: { pict: 'srtub', rough: 0.9, snow: true },
    srleaf: { pict: 'srleaf', rough: 0.9, env: 0.4, cut: true, both: true },
    srleafa: { pict: 'srleafa', rough: 0.9, env: 0.4, cut: true, both: true },
    srleafr: { pict: 'srleafr', rough: 0.9, env: 0.4, cut: true, both: true },
    srbloom: { pict: 'srbloom', rough: 0.9, env: 0.4, cut: true, both: true },
    srtwig: { pict: 'srtwig', rough: 0.95, env: 0.4, cut: true, both: true },
    srslat: { pict: 'srslat', rough: 0.75, snow: true },
    srdoor: { pict: 'srdoor', rough: 0.4, metal: 0.4, lit: 0.25 },
    srjoint: { pict: 'metal', color: 0x6c6a64, rough: 0.9 },
    srsteel: { pict: 'metal', color: 0x8d9396, rough: 0.45, metal: 0.55, snow: true },
    srwhite: { pict: 'metal', color: 0xc9cac6, rough: 0.5, snow: true },
    srhouse: { pict: 'srtub', color: 0xc6c6c4, rough: 0.92, snow: true },
    srgirder: { pict: 'metal', color: 0x9b978c, rough: 0.7, metal: 0.05 },
    srmint: { pict: 'metal', color: 0xb9cdbb, rough: 0.5, metal: 0.1 },
    srmintsheet: { pict: 'metal', color: 0xb3c9b6, rough: 0.55, metal: 0.05 },
    srgreen: { pict: 'metal', color: 0xb2d2bc, rough: 0.08, metal: 0.1, env: 1.2, clear: 0.3 },
    srsoffit: { pict: 'metal', color: 0x8a6d55, rough: 0.8 },
    sryellow: { pict: 'metal', color: 0xd9a92c, rough: 0.5 },
    srdark: { pict: 'metal', color: 0x23282c, rough: 0.1, metal: 0.4, env: 1.3 },
    srglass: { pict: 'metal', color: 0xa9c0c2, rough: 0.08, metal: 0.1, env: 1.3, clear: 0.2 },
    srlamp: { pict: 'metal', color: 0xd8d5c8, rough: 0.4, lit: 1.5 },
    srblue: { pict: 'metal', color: 0x5f6f9a, rough: 0.4, lit: 1.35, glow: 0x4a63ff },
    srpool: { pict: 'srpool', color: 0x000000, rough: 1, env: 0, lit: 0.32, glow: 0x3a46e0, sum: true },
  });
}

/** What the player bumps into up there. */
export function solids(): Surface[] {
  return plan().map((b) => {
    const n = 10, pts = new Float32Array(n * 2), h = [0.5, 0.78, 0.92, 0.72][b.kind] + DECK_UP;
    for (let i = 0; i < n; i++) (pts[i * 2] = b.x + Math.cos((i / n) * 6.2832) * b.r), (pts[i * 2 + 1] = b.z + Math.sin((i / n) * 6.2832) * b.r);
    return { kind: 'prop', top: 0, level: b.y + h, solid: h + 0.4, stand: true, pts, x0: b.x - b.r, z0: b.z - b.r, x1: b.x + b.r, z1: b.z + b.r };
  });
}

const EDGES = [3700, 3830, 3920, 4030, 4120, 4210, 4300, 4450];
export const PLACES: Place[] = [
  ...EDGES.slice(1).map((x1, i): Place => {
    const x0 = EDGES[i];
    return { id: `seoullo${i}`, x: (x0 + x1) / 2, z: [150, 70, 66, 68, 80, 86, 45][i], show: 520, need: () => skyReady, build: (K) => zone(K, (x) => x >= x0 && x < x1) };
  }),
  { id: 'seoullostair', x: 4242, z: 94.5, show: 600, build: stairhouse, boxes: [STAIR.x + 3.4, STAIR.z, 0, 3.4, STAIR.w, 3, STAIR.x + 11.2, STAIR.z, 0, 0.34, 0.34, 4, HOUSE.x, HOUSE.z, 0, HOUSE.a * 0.86, HOUSE.b * 0.62, 6, HOUSE.x, HOUSE.z, 0, HOUSE.a * 0.55, HOUSE.b, 6] },
  ...TOWERS.map((t, i): Place => ({ id: `seoullolift${i}`, x: t[0], z: t[1], show: 600, build: (K) => tower(K, t), boxes: [t[0], t[1], 0, t[2] * 0.88, t[2] * 0.88, 9] })),
];
