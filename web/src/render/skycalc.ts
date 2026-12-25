// The arithmetic of the street light grid (render/skyfield.ts): how much of the sky each point of
// the streets sees, and the light the walls, roofs and ground around it send back. Runs in a worker
// (skyfieldWorker.ts) and, for its checks, in node (tools/checks/skyfield.mjs). No three.js here.
//
// The city is a height field of 2 m cells (building tops, ground, decks overhead as floating
// slabs). For every grid point, 16 directions round the compass are walked out to 150 m; in each,
// 24 bands of elevation (equal shares of the sphere) are closed one after another by what rises
// before them, and each closed band brings the light of what closed it. Kept per point: the mean
// over the sphere and the first moment (mean of value x direction), of the returned light (RGB) and
// of the open sky (0 or 1). A surface of normal n then receives pi (mean + 2 moment . n).
//
// Everything here depends on the place only (never on the order of the work), so a block worked
// out again is the same to the byte.

/** Cell (m), cells a block, blocks a side of the window, cells a side. */
export const CELL = 2, BLOCK = 64, SIDE = 4, NCELL = BLOCK * SIDE;
export const BLOCK_M = BLOCK * CELL;
/** Heights of the layers over the ground (m). */
export const HEIGHTS = [0.3, 1.5, 3, 5, 7.5, 10.5, 14, 18, 24, 31, 40, 52, 68, 90];
export const LAYERS = HEIGHTS.length;
/** From this layer up, one point per 2 x 2 cells. */
const COARSE = 5;
/** Depth of the texture: the mean, the three moments, the far map. */
export const DEPTH = LAYERS * 4 + 1;
/** The far map: cells a side, size of one (m). */
export const FAR_N = NCELL, FAR_CELL = 8;
/** Heights of the far map's red, green and blue (m). */
export const FAR_H = [1.5, 12, 30];

const AZ = 16, BANDS = 24, REACH = 75; // (cells)
const TILE = 64; // cells a side of a raster tile
const MARGIN = 6 * TILE; // cells of city round the window: 150 m of light and as far again of shade

export interface Building { pts: Float32Array; top: number; rgb: [number, number, number] }
/** A strip of road (on the ground) or of deck: x, z, half width per point; y of a deck's top. */
export interface Strip { pts: Float32Array; half: number; y?: Float32Array }
export interface Terrain { x0: number; z0: number; step: number; nx: number; nz: number; t: Float32Array }
/** glow: how far the evening's own lights (shop fronts, boards, windows) are on, 0..1. */
export interface Light { sun: [number, number, number]; sunE: [number, number, number]; skyE: [number, number, number]; glow?: number }
/** A lit shop front by the kind of its light (index into GLOW - 1), on the cells just inside the wall: x, z, kind. */
export type Glows = Float32Array;

/**
 * What a shop front sends out after dark, mean over glass, frames and goods (scene light), by the
 * light of its trade: 1 daylight white (convenience, pharmacy), 2 warm (food, cafes), 3 warm white
 * (clothes), 4 neutral (salons, clinics), 5 dim blue (PC rooms), 6 a mix (trade not known).
 */
export const GLOW: [number, number, number][] = [[0.36, 0.38, 0.4], [0.5, 0.31, 0.155], [0.47, 0.335, 0.205], [0.4, 0.365, 0.32], [0.13, 0.155, 0.23], [0.45, 0.34, 0.225]];
/** The board over the front (share of the front's light), and the windows upstairs, in the mean. */
const BOARD = 0.5, UP: [number, number, number] = [0.012, 0.0095, 0.007];
/** Top of the shop glass and of the boards over the street (m). */
const GLASS_TOP = 2.75, BOARD_TOP = 3.7;

const ROAD: [number, number, number] = [0.11, 0.11, 0.108], PAVE: [number, number, number] = [0.26, 0.25, 0.235], ROOF: [number, number, number] = [0.24, 0.24, 0.225];
const DECK_T = 1.4; // thickness of a deck and its beams (m)

// --- directions ------------------------------------------------------------------------------
const golden = 0.6180339887;
const cosA = new Float64Array(AZ), sinA = new Float64Array(AZ);
const slope = new Float64Array(AZ * BANDS); // tan of the band's middle
const preS = new Float64Array(AZ * (BANDS + 1)), preC = new Float64Array(AZ * (BANDS + 1)); // running sums of the sine and cosine
for (let a = 0; a < AZ; a++) {
  const p = ((a + 0.5) / AZ) * Math.PI * 2;
  cosA[a] = Math.cos(p);
  sinA[a] = Math.sin(p);
  const ph = (a * golden + 0.31) % 1;
  for (let b = 0; b < BANDS; b++) {
    // (bands of equal share of the sphere; the point in each is moved from one direction to the next)
    const s = -1 + (2 * (b + 0.15 + 0.7 * ph)) / BANDS, c = Math.sqrt(1 - s * s);
    slope[a * BANDS + b] = s / c;
    preS[a * (BANDS + 1) + b + 1] = preS[a * (BANDS + 1) + b] + s;
    preC[a * (BANDS + 1) + b + 1] = preC[a * (BANDS + 1) + b] + c;
  }
}
const steps: number[] = [];
for (let d = 1; d <= 15; d++) steps.push(d);
for (let d = 15 * 1.14; d <= REACH; d *= 1.14) steps.push(d);
const NS = steps.length;
const stepX = new Int32Array(AZ * NS), stepZ = new Int32Array(AZ * NS), stepD = new Float64Array(AZ * NS);
for (let a = 0; a < AZ; a++)
  for (let k = 0; k < NS; k++) {
    const i = Math.round(cosA[a] * steps[k]), j = Math.round(sinA[a] * steps[k]);
    stepX[a * NS + k] = i;
    stepZ[a * NS + k] = j;
    stepD[a * NS + k] = Math.hypot(i, j) * CELL;
  }

// --- the city ----------------------------------------------------------------------------------
interface Tile { glow: Uint8Array; top: Float32Array; g: Float32Array; id: Int32Array; road: Uint8Array; lo: Float32Array; hi: Float32Array }

const key = (i: number, j: number) => (i + 4096) * 8192 + j + 4096;

export class City {
  private bIn = new Map<number, number[]>();
  private rIn = new Map<number, number[]>();
  private dIn = new Map<number, number[]>();
  private tiles = new Map<number, Tile>();
  private gIn = new Map<number, number[]>();
  private readonly glows: Glows;
  readonly buildings: Building[];
  private readonly roads: Strip[];
  private readonly decks: Strip[];
  private readonly land: Terrain | null;
  constructor(buildings: Building[], roads: Strip[], decks: Strip[], land: Terrain | null, glows: Glows = new Float32Array(0)) {
    this.buildings = buildings;
    this.glows = glows;
    for (let i = 0; i < glows.length; i += 3) {
      const k = key(Math.floor(glows[i] / (TILE * CELL)), Math.floor(glows[i + 1] / (TILE * CELL))), l = this.gIn.get(k);
      if (l) l.push(i);
      else this.gIn.set(k, [i]);
    }
    this.roads = roads;
    this.decks = decks;
    this.land = land;
    const put = (m: Map<number, number[]>, p: Float32Array, pad: number, i: number) => {
      let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
      for (let k = 0; k < p.length; k += 2) {
        x0 = Math.min(x0, p[k]), x1 = Math.max(x1, p[k]), z0 = Math.min(z0, p[k + 1]), z1 = Math.max(z1, p[k + 1]);
      }
      const T = TILE * CELL;
      for (let a = Math.floor((x0 - pad) / T); a <= Math.floor((x1 + pad) / T); a++)
        for (let b = Math.floor((z0 - pad) / T); b <= Math.floor((z1 + pad) / T); b++) {
          const k = key(a, b), l = m.get(k);
          if (l) l.push(i);
          else m.set(k, [i]);
        }
    };
    buildings.forEach((b, i) => put(this.bIn, b.pts, 0, i));
    roads.forEach((r, i) => put(this.rIn, r.pts, r.half, i));
    decks.forEach((r, i) => put(this.dIn, r.pts, r.half, i));
  }

  groundAt(x: number, z: number) {
    const l = this.land;
    if (!l) return 0;
    const gx = Math.min(Math.max((x - l.x0) / l.step, 0), l.nx - 1.001), gz = Math.min(Math.max((z - l.z0) / l.step, 0), l.nz - 1.001);
    const i = Math.floor(gx), j = Math.floor(gz), fx = gx - i, fz = gz - j, o = j * l.nx + i, t = l.t;
    const a = t[o] + (t[o + 1] - t[o]) * fx, b = t[o + l.nx] + (t[o + l.nx + 1] - t[o + l.nx]) * fx;
    return a + (b - a) * fz;
  }

  /** Footprints whose bounds touch the tile, for the far map too. */
  tile(ti: number, tj: number): Tile {
    const k = key(ti, tj);
    let t = this.tiles.get(k);
    if (t) {
      this.tiles.delete(k); // (last used last)
      this.tiles.set(k, t);
      return t;
    }
    const n = TILE * TILE;
    t = { glow: new Uint8Array(n), top: new Float32Array(n), g: new Float32Array(n), id: new Int32Array(n).fill(-1), road: new Uint8Array(n), lo: new Float32Array(n).fill(1e9), hi: new Float32Array(n).fill(-1e9) };
    const ox = ti * TILE, oz = tj * TILE;
    for (let j = 0; j < TILE; j++) for (let i = 0; i < TILE; i++) t.g[j * TILE + i] = t.top[j * TILE + i] = this.groundAt((ox + i + 0.5) * CELL, (oz + j + 0.5) * CELL);
    const g = t.g, top = t.top, id = t.id;
    for (const b of this.bIn.get(k) ?? []) {
      const B = this.buildings[b], y = Math.fround(B.top);
      scan(B.pts, ox, oz, (c) => {
        if (y > top[c] && y > g[c] + 0.5) {
          top[c] = y;
          id[c] = b;
        }
      });
    }
    for (const i of this.gIn.get(k) ?? []) {
      const c = (Math.floor(this.glows[i + 1] / CELL) - oz) * TILE + Math.floor(this.glows[i] / CELL) - ox;
      if (id[c] >= 0 && !t.glow[c]) t.glow[c] = this.glows[i + 2];
    }
    for (const r of this.rIn.get(k) ?? []) strip(this.roads[r], ox, oz, (c) => (t!.road[c] = 1));
    for (const r of this.dIn.get(k) ?? [])
      strip(this.decks[r], ox, oz, (c, y) => {
        // (heights of decks are over the street below, as the game's; the lowest underside, the highest top)
        if (y < 3.2) return;
        const yy = y + g[c];
        t!.lo[c] = Math.min(t!.lo[c], yy - DECK_T);
        t!.hi[c] = Math.max(t!.hi[c], yy);
      });
    this.tiles.set(k, t);
    if (this.tiles.size > 700) this.tiles.delete(this.tiles.keys().next().value!);
    return t;
  }
}

/** Every cell of the tile at (ox, oz) whose middle lies in the ring. */
function scan(p: Float32Array, ox: number, oz: number, put: (c: number) => void) {
  const n = p.length / 2, xs: number[] = [];
  for (let j = 0; j < TILE; j++) {
    const z = (oz + j + 0.5) * CELL;
    xs.length = 0;
    for (let i = 0, k = n - 1; i < n; k = i++) {
      const za = p[k * 2 + 1], zb = p[i * 2 + 1];
      if (za > z !== zb > z) xs.push(p[k * 2] + ((p[i * 2] - p[k * 2]) * (z - za)) / (zb - za));
    }
    xs.sort((a, b) => a - b);
    for (let q = 0; q + 1 < xs.length; q += 2) {
      const a = Math.max(0, Math.ceil(xs[q] / CELL - 0.5 - ox)), b = Math.min(TILE - 1, Math.ceil(xs[q + 1] / CELL - 0.5 - ox) - 1);
      for (let i = a; i <= b; i++) put(j * TILE + i);
    }
  }
}

/** Every cell of the tile under a strip, with the strip's height there. */
function strip(s: Strip, ox: number, oz: number, put: (c: number, y: number) => void) {
  const p = s.pts, h = s.half;
  for (let q = 0; q + 3 < p.length; q += 2) {
    const ax = p[q], az = p[q + 1], dx = p[q + 2] - ax, dz = p[q + 3] - az, l2 = Math.max(dx * dx + dz * dz, 1e-6);
    const i0 = Math.max(0, Math.floor((Math.min(ax, ax + dx) - h) / CELL - ox)), i1 = Math.min(TILE - 1, Math.floor((Math.max(ax, ax + dx) + h) / CELL - ox));
    const j0 = Math.max(0, Math.floor((Math.min(az, az + dz) - h) / CELL - oz)), j1 = Math.min(TILE - 1, Math.floor((Math.max(az, az + dz) + h) / CELL - oz));
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const x = (ox + i + 0.5) * CELL - ax, z = (oz + j + 0.5) * CELL - az;
        const t = Math.min(1, Math.max(0, (x * dx + z * dz) / l2)), ex = x - dx * t, ez = z - dz * t;
        if (ex * ex + ez * ez <= h * h) put(j * TILE + i, s.y ? s.y[q / 2] + (s.y[q / 2 + 1] - s.y[q / 2]) * t : 0);
      }
  }
}

// --- the window ----------------------------------------------------------------------------------
const OL = [0.5, 8, 22, 45]; // heights of the openness used for what the walls send back (m)

/** The city round one window, and the light on it. */
export class Scene {
  /** Cell of the raster's corner, cells a side. */
  readonly ox: number;
  readonly oz: number;
  readonly n = NCELL + MARGIN * 2;
  private top: Float32Array;
  private g: Float32Array;
  private id: Int32Array;
  private lo: Float32Array;
  private hi: Float32Array;
  private road: Uint8Array;
  private glow: Uint8Array;
  private nx: Int8Array;
  private nz: Int8Array;
  private S: Float32Array; // absolute height the sun reaches down to
  private O: Float32Array; // share of the sky at OL, one point per 2 x 2 cells
  private Lt: Float32Array; // light sent up by the top of each cell
  private Ed: Float32Array; // light on a street-level surface facing up
  private readonly city: City;
  private readonly L: Light;
  /** What lies below everything: mean light sent up by the ground. */
  readonly under: [number, number, number];

  /** `bx`, `bz`: the window's first block. */
  constructor(city: City, bx: number, bz: number, L: Light) {
    this.city = city;
    this.L = L;
    const n = this.n, ox = (this.ox = bx * BLOCK - MARGIN), oz = (this.oz = bz * BLOCK - MARGIN);
    const N = n * n;
    this.top = new Float32Array(N);
    this.g = new Float32Array(N);
    this.id = new Int32Array(N);
    this.lo = new Float32Array(N);
    this.hi = new Float32Array(N);
    this.road = new Uint8Array(N);
    this.glow = new Uint8Array(N);
    const nt = n / TILE;
    for (let b = 0; b < nt; b++)
      for (let a = 0; a < nt; a++) {
        const t = city.tile(ox / TILE + a, oz / TILE + b);
        for (let j = 0; j < TILE; j++) {
          const d = (b * TILE + j) * n + a * TILE, s = j * TILE, e = s + TILE;
          this.top.set(t.top.subarray(s, e), d);
          this.g.set(t.g.subarray(s, e), d);
          this.id.set(t.id.subarray(s, e), d);
          this.lo.set(t.lo.subarray(s, e), d);
          this.hi.set(t.hi.subarray(s, e), d);
          this.road.set(t.road.subarray(s, e), d);
          this.glow.set(t.glow.subarray(s, e), d);
        }
      }
    // Which way each wall looks: away from its building's own cells.
    this.nx = new Int8Array(N);
    this.nz = new Int8Array(N);
    const id = this.id;
    for (let j = 2; j < n - 2; j++)
      for (let i = 2; i < n - 2; i++) {
        const c = j * n + i, b = id[c];
        if (b < 0) continue;
        let x = 0, z = 0;
        for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) if (id[c + v * n + u] !== b) (x += u / (u * u + v * v)), (z += v / (u * u + v * v));
        const l = Math.hypot(x, z);
        if (l > 0.05) (this.nx[c] = Math.round((x / l) * 127)), (this.nz[c] = Math.round((z / l) * 127));
      }
    const E = [0, 1, 2].map((k) => (L.skyE[k] * 0.6 + L.sunE[k] * Math.max(0, L.sun[1]) * 0.4) / Math.PI);
    this.under = [E[0] * 0.18, E[1] * 0.175, E[2] * 0.17];
    this.S = new Float32Array(N);
    this.O = new Float32Array((N >> 2) * OL.length);
    this.Lt = new Float32Array(N * 3);
    this.Ed = new Float32Array(N * 3);
    this.sunlight();
    this.openness();
    this.tops();
  }

  private sunlight() {
    const { n, top, S, lo, hi, g } = this, s = this.L.sun, h = Math.hypot(s[0], s[2]);
    const a = 24; // (cells at the edge: nothing asks for them)
    if (s[1] <= 0.01 || h < 1e-4) return void S.fill(s[1] <= 0.01 ? 1e6 : -1e6);
    const ux = s[0] / h, uz = s[2] / h, drop = (s[1] / h) * CELL;
    const len = Math.min(MARGIN - REACH - a, 210 / drop) | 0, st: number[] = [];
    for (let d = 1; d <= len; d += d < 24 ? 1 : 2) st.push(d);
    const off = st.map((d) => Math.round(uz * d) * n + Math.round(ux * d)), dy = st.map((d) => d * drop);
    const e0 = MARGIN - REACH - 4, e1 = n - e0;
    for (let j = e0; j < e1; j++)
      for (let i = e0; i < e1; i++) {
        const c = j * n + i, y0 = g[c];
        let m = -1e6;
        for (let k = 0; k < st.length; k++) {
          const q = c + off[k], y = top[q] - dy[k];
          if (y > m) m = y;
          // under a deck: the street there is in its shade
          const r = y0 + dy[k];
          if (lo[q] < r + 1 && hi[q] > r - 1 && y0 + 1.6 > m) m = y0 + 1.6;
        }
        S[c] = m;
      }
  }

  private openness() {
    const { n, top, O, g, lo, hi } = this, e0 = (MARGIN - REACH - 4) >> 1, m = n >> 1, e1 = m - e0;
    const st = steps.filter((d, k) => d <= 6 || k % 2 === 0);
    for (let j = e0; j < e1; j++)
      for (let i = e0; i < e1; i++) {
        const c = j * 2 * n + i * 2, base = g[c];
        for (let l = 0; l < OL.length; l++) {
          const y0 = base + OL[l];
          let sum = 0;
          for (let a = 0; a < 12; a++) {
            const p = ((a + 0.5) / 12) * Math.PI * 2, cx = Math.cos(p), cz = Math.sin(p);
            let t = 0, d0 = 1e9, d1 = 0;
            for (let k = 0; k < st.length; k++) {
              const d = st[k], q = c + Math.round(cz * d) * n + Math.round(cx * d), s = (top[q] - y0) / ((d - 0.5) * CELL);
              if (s > t) t = s;
              if (hi[q] > y0 && lo[q] > y0) {
                const s0 = (lo[q] - y0) / (d * CELL), s1 = (hi[q] - y0) / Math.max(0.5, (d - 1) * CELL);
                if (s0 < d0) d0 = s0;
                if (s1 > d1) d1 = s1;
              }
            }
            let open = 1 / (1 + t * t);
            if (d1 > t) (d0 = Math.max(d0, t)), (open -= 1 / (1 + d0 * d0) - (d1 > 4 ? 0 : 1 / (1 + d1 * d1)));
            sum += open;
          }
          O[(j * m + i) * OL.length + l] = Math.max(0, sum / 12);
        }
      }
  }

  /** Share of the sky at a height over cell c's ground. */
  private open(c: number, h: number) {
    const n = this.n, i = c % n, j = (c - i) / n, o = ((j >> 1) * (n >> 1) + (i >> 1)) * OL.length, O = this.O;
    if (h <= OL[0]) return O[o];
    for (let l = 1; l < OL.length; l++) if (h < OL[l]) return O[o + l - 1] + ((O[o + l] - O[o + l - 1]) * (h - OL[l - 1])) / (OL[l] - OL[l - 1]);
    return O[o + OL.length - 1];
  }

  private lit(y: number, c: number) {
    const v = (y - this.S[c]) / 1.5 + 0.5;
    return v <= 0 ? 0 : v >= 1 ? 1 : v;
  }

  private tops() {
    const { n, top, g, id, road, Lt, Ed, L } = this, e0 = MARGIN - REACH - 4, e1 = n - e0, up = Math.max(0, L.sun[1]);
    for (let j = e0; j < e1; j++)
      for (let i = e0; i < e1; i++) {
        const c = j * n + i, roof = id[c] >= 0, a = roof ? ROOF : road[c] ? ROAD : PAVE;
        const o = this.open(c, top[c] - g[c] + 0.5), s = this.lit(top[c] + 0.1, c) * up;
        for (let k = 0; k < 3; k++) {
          // (the light come round by other walls: their colour is taken as a plain grey)
          const e = L.skyE[k] * (o + (1 - o) * 0.22 * o) + L.sunE[k] * (s + 0.06 * up * (1 - o));
          Ed[c * 3 + k] = e;
          Lt[c * 3 + k] = (a[k] * e) / Math.PI;
        }
      }
  }

  /** One block of the grid, 4 half floats a point, DEPTH - 1 layers of BLOCK x BLOCK. */
  block(bx: number, bz: number, out = new Uint16Array(BLOCK * BLOCK * (DEPTH - 1) * 4)): Uint16Array {
    const P = 2, W = BLOCK + P * 2; // two cells round it, for the points inside the walls
    const val = new Float32Array(W * W * LAYERS * 16), ok = new Uint8Array(W * W * LAYERS);
    const x0 = bx * BLOCK - P - this.ox, z0 = bz * BLOCK - P - this.oz, { n, top, g } = this;
    const live = new Uint8Array(LAYERS);
    for (let j = 0; j < W; j++)
      for (let i = 0; i < W; i++) {
        const c = (z0 + j) * n + x0 + i;
        live.fill(0);
        let any = 0;
        for (let l = 0; l < COARSE; l++) if (g[c] + HEIGHTS[l] > top[c] || this.id[c] < 0) any |= live[l] = 1;
        // (upstairs, the first of the four cells that is out of doors speaks for all of them)
        if (any) this.gather(c, live, 0, COARSE, val, (j * W + i) * LAYERS);
        for (let l = 0; l < COARSE; l++) ok[(j * W + i) * LAYERS + l] = live[l];
        if (i & 1 || j & 1) continue;
        for (const q of [c, c + 1, c + n, c + n + 1]) {
          live.fill(0);
          any = 0;
          for (let l = COARSE; l < LAYERS; l++) if (!ok[(j * W + i) * LAYERS + l] && (g[q] + HEIGHTS[l] > top[q] || this.id[q] < 0)) any |= live[l] = 1;
          if (!any) continue;
          this.gather(q, live, COARSE, LAYERS, val, (j * W + i) * LAYERS);
          for (let l = COARSE; l < LAYERS; l++) if (live[l]) ok[(j * W + i) * LAYERS + l] = 1;
        }
        for (let l = COARSE; l < LAYERS; l++) {
          const s = (j * W + i) * LAYERS + l;
          if (!ok[s]) continue;
          for (const t of [1, W, W + 1]) {
            const d = s + t * LAYERS;
            ok[d] = 1;
            val.copyWithin(d * 16, s * 16, s * 16 + 16);
          }
        }
      }
    // Points inside the walls take what stands next to them out of doors.
    for (let r = 0; r < P; r++) {
      const was = ok.slice();
      for (let l = 0; l < LAYERS; l++)
        for (let j = 0; j < W; j++)
          for (let i = 0; i < W; i++) {
            const d = (j * W + i) * LAYERS + l;
            if (was[d]) continue;
            let m = 0;
            const o = d * 16;
            for (let v = -1; v <= 1; v++)
              for (let u = -1; u <= 1; u++) {
                if (i + u < 0 || j + v < 0 || i + u >= W || j + v >= W) continue;
                const s = d + (v * W + u) * LAYERS;
                if (!was[s]) continue;
                const w = u && v ? 0.5 : 1;
                m += w;
                for (let k = 0; k < 16; k++) val[o + k] += val[s * 16 + k] * w;
              }
            if (!m) continue;
            ok[d] = 1;
            for (let k = 0; k < 16; k++) val[o + k] /= m;
          }
    }
    for (let l = 0; l < LAYERS; l++)
      for (let j = 0; j < BLOCK; j++)
        for (let i = 0; i < BLOCK; i++) {
          const s = ((j + P) * W + i + P) * LAYERS + l;
          for (let m = 0; m < 4; m++) {
            const d = ((l + m * LAYERS) * BLOCK * BLOCK + j * BLOCK + i) * 4;
            // (deep in a building: an open sky, which leaves the rooms there as they were)
            if (!ok[s]) (out[d + 3] = m === 0 ? half(0.5) : m === 2 ? half(0.25) : 0), (out[d] = out[d + 1] = out[d + 2] = 0);
            else for (let k = 0; k < 4; k++) out[d + k] = half(val[s * 16 + m * 4 + k]);
          }
        }
    return out;
  }

  private readonly A = new Float64Array(LAYERS * 9); // r g b, their sin and cos parts
  private readonly at = new Int32Array(LAYERS);
  private readonly mask = new Int32Array(LAYERS);

  /** One column: the live layers of cell c into val at (o + layer) * 16: mean r g b sky, then the moments x, y, z. */
  private gather(c: number, live: Uint8Array, l0: number, l1: number, val: Float32Array, o: number) {
    const { top, g, id, n, Lt, Ed, lo, hi, A, at, mask, L, under } = this, B = this.city.buildings;
    const base = g[c], W1 = 1 / (AZ * BANDS), on = L.glow ?? 0;
    for (let l = l0; l < l1; l++) if (live[l]) val.fill(0, (o + l) * 16, (o + l) * 16 + 16);
    for (let a = 0; a < AZ; a++) {
      const ab = a * BANDS, ap = a * (BANDS + 1);
      A.fill(0);
      at.fill(0);
      mask.fill(0);
      const add = (l: number, b0: number, b1: number, r: number, gr: number, bl: number) => {
        // bands b0 .. b1 - 1 closed by something sending (r, gr, bl)
        const m = mask[l] >> b0;
        const q = l * 9;
        if (!m || !(m & ((1 << (b1 - b0)) - 1))) {
          const s = preS[ap + b1] - preS[ap + b0], cc = preC[ap + b1] - preC[ap + b0], k = b1 - b0;
          A[q] += r * k, A[q + 1] += gr * k, A[q + 2] += bl * k;
          A[q + 3] += r * s, A[q + 4] += gr * s, A[q + 5] += bl * s;
          A[q + 6] += r * cc, A[q + 7] += gr * cc, A[q + 8] += bl * cc;
          return;
        }
        for (let b = b0; b < b1; b++) {
          if (mask[l] & (1 << b)) continue;
          const s = preS[ap + b + 1] - preS[ap + b], cc = preC[ap + b + 1] - preC[ap + b];
          A[q] += r, A[q + 1] += gr, A[q + 2] += bl;
          A[q + 3] += r * s, A[q + 4] += gr * s, A[q + 5] += bl * s;
          A[q + 6] += r * cc, A[q + 7] += gr * cc, A[q + 8] += bl * cc;
        }
      };
      // A slab between two slopes: its underside from below, its top from above.
      const slab = (l: number, s0: number, s1: number, q: number, below: boolean) => {
        let b0 = at[l];
        while (b0 < BANDS && slope[ab + b0] < s0) b0++;
        let b1 = b0;
        while (b1 < BANDS && slope[ab + b1] < s1) b1++;
        if (b1 === b0) return;
        const k = below ? 0.3 / Math.PI : 0.11 / Math.PI;
        const r = below ? Ed[q * 3] * k : (L.skyE[0] * 0.8 + L.sunE[0] * L.sun[1]) * k;
        const gr = below ? Ed[q * 3 + 1] * k : (L.skyE[1] * 0.8 + L.sunE[1] * L.sun[1]) * k;
        const bl = below ? Ed[q * 3 + 2] * k : (L.skyE[2] * 0.8 + L.sunE[2] * L.sun[1]) * k;
        add(l, b0, b1, r, gr, bl);
        for (let b = b0; b < b1; b++) mask[l] |= 1 << b;
      };
      if (hi[c] > -1e8)
        for (let l = l0; l < l1; l++)
          if (live[l]) {
            const y = base + HEIGHTS[l];
            if (y < lo[c]) slab(l, (lo[c] - y) / CELL, 1e9, c, true);
            else if (y > hi[c]) slab(l, -1e9, (hi[c] - y) / CELL, c, false);
          }
      let prev = c;
      for (let k = 0; k < NS; k++) {
        const q = c + stepZ[a * NS + k] * n + stepX[a * NS + k], t = top[q], bi = id[q];
        const wall = bi >= 0 && id[prev] !== bi, deck = hi[q] > -1e8;
        const d = wall ? stepD[a * NS + k] - CELL / 2 : stepD[a * NS + k]; // (a wall stands at the near side of its cell)
        for (let l = l0; l < l1; l++) {
          if (!live[l]) continue;
          const y0 = base + HEIGHTS[l];
          if (deck) slab(l, (lo[q] - y0) / d, (hi[q] - y0) / d, q, y0 < lo[q]);
          let b = at[l];
          const s = (t - y0) / d;
          if (b >= BANDS || slope[ab + b] > s) continue;
          let e = b + 1;
          while (e < BANDS && slope[ab + e] <= s) e++;
          at[l] = e;
          if (!wall) {
            add(l, b, e, Lt[q * 3], Lt[q * 3 + 1], Lt[q * 3 + 2]);
            continue;
          }
          const w = B[bi].rgb;
          let nx = this.nx[q] / 127, nz = this.nz[q] / 127;
          if (nx * cosA[a] + nz * sinA[a] > -0.05) (nx = -cosA[a]), (nz = -sinA[a]);
          if (on > 0) {
            const G = this.glow[q] ? GLOW[this.glow[q] - 1] : null;
            for (let f = b; f < e; f++) {
              const h = y0 + slope[ab + f] * d - g[prev];
              if (h > BOARD_TOP) add(l, f, f + 1, UP[0] * on, UP[1] * on, UP[2] * on);
              else if (G && h > 0.2) {
                const v = on * (h < GLASS_TOP ? 1 : BOARD);
                add(l, f, f + 1, G[0] * v, G[1] * v, G[2] * v);
              }
            }
          }
          const cs = Math.max(0, nx * L.sun[0] + nz * L.sun[2]);
          for (; b < e; b += 3) {
            const f = Math.min(e, b + 3), y = Math.max(g[prev], y0 + slope[ab + ((b + f - 1) >> 1)] * d);
            const op = this.open(prev, y - g[prev]), li = cs > 0 ? this.lit(y, prev) * cs : 0;
            const near = Math.exp(-Math.max(0, y - g[prev]) / 12) * 0.5 * 0.2, z = prev * 3;
            const sky = 0.5 * op + 0.1 * (1 - op);
            add(l, b, f, (w[0] * (L.skyE[0] * sky + L.sunE[0] * li + Ed[z] * near)) / Math.PI, (w[1] * (L.skyE[1] * sky + L.sunE[1] * li + Ed[z + 1] * near)) / Math.PI, (w[2] * (L.skyE[2] * sky + L.sunE[2] * li + Ed[z + 2] * near)) / Math.PI);
          }
        }
        prev = q;
      }
      for (let l = l0; l < l1; l++) {
        if (!live[l]) continue;
        const v = (o + l) * 16, ca = cosA[a], sa = sinA[a], q = l * 9;
        // What is left: the ground too far to have been met, and the sky.
        let b = at[l], sky = 0, ss = 0, sc = 0;
        while (b < BANDS && slope[ab + b] <= 0) add(l, b, ++b, under[0], under[1], under[2]);
        if (!mask[l]) {
          sky = BANDS - b;
          ss = preS[ap + BANDS] - preS[ap + b];
          sc = preC[ap + BANDS] - preC[ap + b];
        } else
          for (; b < BANDS; b++)
            if (!(mask[l] & (1 << b))) {
              sky++;
              ss += preS[ap + b + 1] - preS[ap + b];
              sc += preC[ap + b + 1] - preC[ap + b];
            }
        for (let k = 0; k < 3; k++) {
          val[v + k] += A[q + k] * W1;
          val[v + 4 + k] += A[q + 6 + k] * ca * W1;
          val[v + 8 + k] += A[q + 3 + k] * W1;
          val[v + 12 + k] += A[q + 6 + k] * sa * W1;
        }
        val[v + 3] += sky * W1;
        val[v + 7] += sc * ca * W1;
        val[v + 11] += ss * W1;
        val[v + 15] += sc * sa * W1;
      }
    }
  }
}

// --- the far map ----------------------------------------------------------------------------------
/**
 * Past the window: how open the sky is at FAR_H over the ground, cells of FAR_CELL round cell
 * (cx, cz) (whole numbers). Texel (i, j) holds the cells whose number is i, j modulo FAR_N.
 */
export function farMap(city: City, cx: number, cz: number, out = new Uint16Array(FAR_N * FAR_N * 4)): Uint16Array {
  const M = 20, n = FAR_N + M * 2, x0 = cx - FAR_N / 2 - M, z0 = cz - FAR_N / 2 - M;
  const top = new Float32Array(n * n), g = new Float32Array(n * n);
  const at = new Int32Array(n * n), h = new Float32Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) g[j * n + i] = city.groundAt((x0 + i + 0.5) * FAR_CELL, (z0 + j + 0.5) * FAR_CELL);
  for (const b of city.buildings) {
    const p = b.pts;
    let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
    for (let k = 0; k < p.length; k += 2) (a0 = Math.min(a0, p[k])), (a1 = Math.max(a1, p[k])), (b0 = Math.min(b0, p[k + 1])), (b1 = Math.max(b1, p[k + 1]));
    const s = FAR_CELL / 2;
    if (a1 < x0 * FAR_CELL || b1 < z0 * FAR_CELL || a0 > (x0 + n) * FAR_CELL || b0 > (z0 + n) * FAR_CELL) continue;
    // four points a cell
    for (let v = Math.max(z0 * 2, Math.floor(b0 / s)); v <= Math.min((z0 + n) * 2 - 1, Math.floor(b1 / s)); v++) {
      const z = (v + 0.5) * s, xs: number[] = [];
      for (let i = 0, k = p.length - 2; i < p.length; k = i, i += 2) if (p[k + 1] > z !== p[i + 1] > z) xs.push(p[k] + ((p[i] - p[k]) * (z - p[k + 1])) / (p[i + 1] - p[k + 1]));
      xs.sort((q, r) => q - r);
      for (let q = 0; q + 1 < xs.length; q += 2)
        for (let u = Math.max(x0 * 2, Math.ceil(xs[q] / s - 0.5)); u <= Math.min((x0 + n) * 2 - 1, Math.ceil(xs[q + 1] / s - 0.5) - 1); u++) {
          const c = ((v >> 1) - z0) * n + (u >> 1) - x0;
          at[c]++;
          h[c] += b.top;
        }
    }
  }
  for (let c = 0; c < n * n; c++) top[c] = at[c] >= 2 ? h[c] / at[c] : g[c];
  const st = [1, 2, 3, 4, 6, 8, 11, 15, 19];
  for (let j = 0; j < FAR_N; j++)
    for (let i = 0; i < FAR_N; i++) {
      const c = (j + M) * n + i + M, X = x0 + M + i, Z = z0 + M + j, d = ((((Z % FAR_N) + FAR_N) % FAR_N) * FAR_N + (((X % FAR_N) + FAR_N) % FAR_N)) * 4;
      for (let l = 0; l < 3; l++) {
        let s = 0;
        for (let a = 0; a < 8; a++) {
          const p = ((a + 0.5) / 8) * Math.PI * 2, ca = Math.cos(p), sa = Math.sin(p);
          let t = 0;
          for (const r of st) {
            const u = Math.round(ca * r), v = Math.round(sa * r), q = c + v * n + u;
            // (its near face, not its middle)
            const w = (top[q] - g[c] - FAR_H[l]) / Math.max(5, Math.hypot(u, v) * FAR_CELL - FAR_CELL * 0.4);
            if (w > t) t = w;
          }
          s += 1 / (1 + t * t);
        }
        out[d + l] = half(s / 8);
      }
      out[d + 3] = 0;
    }
  return out;
}

const f32 = new Float32Array(1), u32 = new Uint32Array(f32.buffer);
/** A number as a half float (nothing here is negative zero, infinite or denormal enough to matter). */
export function half(v: number): number {
  f32[0] = v;
  const x = u32[0], s = (x >>> 16) & 0x8000, e = ((x >>> 23) & 255) - 112;
  if (e <= 0) return s;
  if (e >= 31) return s | 0x7bff;
  return s | ((e << 10) + (((x & 0x7fffff) + 0x1000) >>> 13));
}
export function unhalf(h: number): number {
  const e = (h >> 10) & 31, m = h & 1023, s = h & 0x8000 ? -1 : 1;
  return e === 0 ? s * m * 2 ** -24 : s * (1 + m / 1024) * 2 ** (e - 15);
}
