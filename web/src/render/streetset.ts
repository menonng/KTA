// The street furniture: of every street by its class (CITY: benches, planters, litter bins, post and
// grit boxes, taxi stands, notice boards, barriers), and of back streets with a paving of their own
// (kta_core::streets BACK_STREETS: 레드로드 and its walking part). Photographs of 2024 to 2026 (looked at only; docs, 홍대 바닥) show,
// along the kerbs: rows of stainless hoops, long dark-stone planters of clipped hedge, red
// lettered bollards, white drums for cigarette ends, a street map board and finger posts; round
// the square of 걷고싶은거리 a small stage with a crescent of timber steps, silver pebble seats
// and pines in big red pots; and litter where people stand.
//
// Which piece stands where comes from tables: CITY and SETS, what a class of street and a kind of back
// street have along them, drawn from hashes of the places (another street gets its furniture by its
// name in the core's BACK_STREETS and a row here), and render/streetsites.ts, the pieces that stand at
// one known place.
//
// Drawn with the kitbash shader (render/kit/layer.ts) from its own array texture
// (render/streettex.ts): no new program. Placed near the player like render/alleyprops.ts: cells
// of 48 m, worked out once, solid from then on (Game.add_obstacles). A piece stands only where
// the core has nothing, outside every lane and walkers' band, off the way out of a subway exit,
// and with a way past it on the wall's side. `?nostreetset` turns it off.
import * as THREE from 'three';
import type { Game } from '../wasm/kta_wasm';
import { Q } from '../settings';
import { polySurface, type Surface } from '../play/climb';
import { KB } from './kit/mesh';
import { KitLayer, STRIDE, type PartType } from './kit/layer';
import { startStreetTexture, SL } from './streettex';
import { backAt } from './streetstyle';
import { MODEL, type ModelInst } from './models';
import { BLD_HEAD } from './storey';
import { mail, grit, bins, seat, tub, taxi, notice, hoard, barrier, nopark, shelterFit, stopSheet } from './streetparts';
import { STATIONS_PLACED } from './bikes';
import { PLACED as SITES } from './streetsites';

type V3 = [number, number, number];
const CELL = 48;
const frac = (x: number) => x - Math.floor(x);
const hash = (x: number, z: number, s: number) => frac(Math.sin(Math.round(x) * 12.9898 + Math.round(z) * 78.233 + s * 37.719) * 43758.5453);

const P = { BOLLARD: 0, RACK: 1, HEDGE: 2, DRUM: 3, BOARD: 4, FINGER: 5, PINE: 6, PEBBLE: 7, BENCH: 8, STAGE: 9, LITTER: 10, MAIL: 11, GRIT: 12, BINS: 13, SEAT: 14, TUB: 15, TAXI: 16, NOTICE: 17, HOARD: 18, BARRIER: 19, NOPARK: 20, SHELTER: 21, STOP: 22, VERGE: 23, BED: 24, EDGE: 25, EDGE_END: 26 } as const;
const TYPES = Object.keys(P).length;

// --- parts (local frame: +x along the street, +z towards its middle) -----------------------------

function bollard(lod: number) {
  const k = new KB().s({ layer: SL.RED, mode: 1, ao: 1 });
  const seg = lod === 0 ? 18 : 9;
  // (u runs against the angle, so the lettering reads from outside)
  k.cyl([0, 0, 0], 0.115, 0.115, 0.72, seg, { caps: 0, uRep: -1, v0: 1, v1: 0.1, ao0: 0.85 });
  const ring: [number, number][] = [[0.115, 0.72], [0.108, 0.757], [0.085, 0.785], [0.045, 0.8], [0, 0.803]];
  const n = lod === 0 ? 5 : 3;
  for (let i = 0; i + 1 < n; i++) {
    const [r0, y0] = ring[lod === 0 ? i : i * 2], [r1, y1] = ring[lod === 0 ? i + 1 : i * 2 + 2];
    k.cyl([0, y0, 0], r0, r1, y1 - y0, seg, { caps: 0, uRep: -1, v0: 0.1 - 0.02 * i, v1: 0.08 - 0.02 * i });
  }
  return k.build();
}

/** A hoop to chain a bicycle to, across the kerb line. */
function rack(lod: number) {
  const k = new KB().s({ layer: SL.STEEL, mode: 1, ao: 1 });
  const w = 0.31, h = 0.74, r = 0.13, n = lod === 0 ? 5 : 2;
  const path: V3[] = [[0, 0, -w]];
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 0.5;
    path.push([0, h - r + Math.sin(a) * r, -w + r - Math.cos(a) * r]);
  }
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 0.5;
    path.push([0, h - r + Math.cos(a) * r, w - r + Math.sin(a) * r]);
  }
  path.push([0, 0, w]);
  k.tube(path, 0.026, lod === 0 ? 8 : 4);
  if (lod === 0) for (const z of [-w, w]) k.cyl([0, 0, z], 0.06, 0.06, 0.012, 10, { caps: 2, uRep: 1 });
  return k.build();
}

/** A planter 2.4 m long: dark stone walls with a granite coping, a clipped hedge that swells over it. */
function hedge(lod: number) {
  const k = new KB();
  const L = 1.2, W = 0.36, H = 0.4;
  k.s({ layer: SL.STONE, mode: 0, ao: 1 }).box([-L, 0, -W], [L, H, W], { skip: 'yY', aoBottom: 0.6 });
  k.s({ layer: SL.GRANITE });
  for (const s of [-1, 1]) {
    k.box([-L - 0.015, H, s > 0 ? W - 0.11 : -W - 0.015], [L + 0.015, H + 0.05, s > 0 ? W + 0.015 : -W + 0.11], { skip: 'y' });
    k.box([s > 0 ? L - 0.11 : -L - 0.015, H, -W + 0.11], [s > 0 ? L + 0.015 : -L + 0.11, H + 0.05, W - 0.11], { skip: 'yzZ' });
  }
  k.s({ layer: SL.SOIL }).plane([[-L + 0.1, H + 0.01, W - 0.1], [L - 0.1, H + 0.01, W - 0.1], [L - 0.1, H + 0.01, -W + 0.1], [-L + 0.1, H + 0.01, -W + 0.1]], [0, 1, 0], [[0, 0], [2, 0], [2, 0.6], [0, 0.6]]);
  // the hedge: a rounded section along x, its size uneven, the ends drawn in
  const nx = lod === 0 ? 20 : 8, na = lod === 0 ? 10 : 6;
  const at = (i: number, j: number): V3 => {
    const u = i / nx, a = (j / na) * Math.PI;
    const end = Math.pow(Math.max(0, 1 - Math.abs(u * 2 - 1) ** 7), 0.5);
    const b = 1 + 0.09 * Math.sin(i * 1.9 + j * 0.8) + 0.07 * Math.sin(i * 0.83 - j * 2.1);
    const c = Math.cos(a), s = Math.sin(a);
    const rz = 0.35 * end * b, ry = 0.54 * (0.35 + 0.65 * end) * (0.94 + 0.09 * Math.sin(i * 0.7 + 1));
    return [-1.13 + 2.26 * u, H + 0.02 + Math.pow(s, 0.45) * ry, Math.sign(c) * Math.pow(Math.abs(c), 0.45) * rz];
  };
  k.s({ layer: SL.LEAF, mode: 1 });
  const ids: number[][] = [];
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
  for (let i = 0; i <= nx; i++) {
    ids.push([]);
    let arc = 0, was = at(i, 0);
    for (let j = 0; j <= na; j++) {
      const p = at(i, j);
      A.set(...at(Math.min(nx, i + 1), j)).sub(B.set(...at(Math.max(0, i - 1), j)));
      C.set(...at(i, Math.min(na, j + 1))).sub(B.set(...at(i, Math.max(0, j - 1))));
      A.cross(C).normalize().negate();
      if (A.y < 0 && j > 0 && j < na) A.negate();
      if (!Number.isFinite(A.x) || A.lengthSq() < 0.5) A.set(0, 1, 0);
      const low = Math.sin((j / na) * Math.PI);
      if (j > 0) arc += Math.hypot(p[1] - was[1], p[2] - was[2]);
      was = p;
      ids[i].push(k.v(p, [A.x, A.y, A.z], [p[0] * 1.6, arc * 1.6], [0, 0, 0], 0.5 + 0.5 * Math.pow(low, 0.6)));
    }
  }
  for (let i = 0; i < nx; i++) for (let j = 0; j < na; j++) k.quad(ids[i][j], ids[i + 1][j], ids[i + 1][j + 1], ids[i][j + 1]);
  // sprigs that break the outline
  if (lod === 0) {
    k.s({ layer: SL.SPRIG, mode: 1 });
    for (let q = 0; q < 26; q++) {
      const x = -1.04 + q * 0.083, z = 0.24 * Math.sin(q * 2.4), y = H + 0.4 + 0.04 * Math.sin(q * 1.7) - 0.3 * z * z, a = q * 1.1;
      const dx = Math.cos(a) * 0.12, dz = Math.sin(a) * 0.12, u = (q % 4) * 0.25;
      card(k, [[x - dx, y, z - dz], [x + dx, y, z + dz], [x + dx, y + 0.24, z + dz], [x - dx, y + 0.24, z - dz]], [[u, 1], [u + 0.3, 1], [u + 0.3, 0.25], [u, 0.25]]);
    }
  }
  return k.build();
}

/**
 * 2.4 m of a shrub row planted in the ground between the walk and the road, as along 양화로: loose, knee to
 * hip high, bare stems at its foot, a low granite edging. Pieces join end to end (their ends are open).
 */
function verge(lod: number, edged = true) {
  const k = new KB();
  const L = 1.2, W = 0.42;
  k.s({ layer: SL.GRANITE });
  if (edged) for (const s of [-1, 1]) k.box([-L, 0, s > 0 ? W - 0.1 : -W], [L, 0.1, s > 0 ? W : -W + 0.1], { skip: 'y' });
  const G = edged ? W - 0.1 : W;
  k.s({ layer: SL.SOIL }).plane([[-L, 0.06, G], [L, 0.06, G], [L, 0.06, -G], [-L, 0.06, -G]], [0, 1, 0], [[0, 0], [2, 0], [2, 0.6], [0, 0.6]]);
  // the mass of it: a ragged slab, darker towards its foot (whole waves along x, so that pieces meet)
  const nx = lod ? 6 : 16, na = lod ? 5 : 8, w = (Math.PI * 2) / nx;
  const rag = (i: number, j: number) => (lod ? 0.03 : 0.06) * Math.sin(i * w * 5 + j * 2.3) + 0.04 * Math.sin(i * w * 3 - j * 1.7) + 0.03 * Math.sin(i * w * 2 + j * 4.1);
  const at = (i: number, j: number): V3 => {
    const a = (j / na) * Math.PI, c = Math.cos(a), s = Math.sin(a), g = rag(i, j);
    return [-L + (2 * L * i) / nx, 0.16 + Math.pow(s, 0.5) * (0.5 + g * 1.1), Math.sign(c) * Math.pow(Math.abs(c), 0.6) * (0.3 + g)];
  };
  k.s({ layer: SL.LEAF, mode: 1 });
  const ids: number[][] = [];
  for (let i = 0; i <= nx; i++) {
    ids.push([]);
    for (let j = 0; j <= na; j++) {
      const p = at(i, j), a = (j / na) * Math.PI;
      // (lit as leaves are, from above, more than as a surface)
      const n = new THREE.Vector3(0, 0.75 + 0.5 * Math.sin(a), Math.cos(a) * 0.8).normalize();
      ids[i].push(k.v(p, [n.x, n.y, n.z], [p[0] * 1.25, (j / na) * 2], [0, 0, 0], 0.42 + 0.5 * Math.pow(Math.sin(a), 0.7)));
    }
  }
  for (let i = 0; i < nx; i++) for (let j = 0; j < na; j++) k.quad(ids[i][j], ids[i + 1][j], ids[i + 1][j + 1], ids[i][j + 1]);
  // shoots all over it: upright on top, leaning out at the sides
  k.s({ layer: SL.SPRIG, mode: 1 });
  const n = lod ? 14 : 84;
  for (let q = 0; q < n; q++) {
    const h = (v: number) => { const f = Math.sin(q * 12.9898 + v * 78.233) * 43758.5453; return f - Math.floor(f); };
    const x = -L + 0.1 + ((q + 0.5) / n) * (2 * L - 0.2), a = (0.16 + 0.68 * h(1)) * Math.PI, c = Math.cos(a), s = Math.sin(a);
    const y = 0.1 + Math.pow(s, 0.5) * 0.46, z = Math.sign(c) * Math.pow(Math.abs(c), 0.6) * 0.27;
    const t = h(2) * Math.PI, len = 0.24 + 0.16 * h(3), wd = lod ? 0.3 : 0.17, ox = Math.cos(t) * wd, oz = Math.sin(t) * wd, lz = c * 0.75 * len, ly = Math.max(0.35, s) * len, lx = (h(4) - 0.5) * 0.2, u = Math.floor(h(5) * 3) * 0.25;
    card(k, [[x - ox, y, z - oz], [x + ox, y, z + oz], [x + ox + lx, y + ly, z + oz + lz], [x - ox + lx, y + ly, z - oz + lz]], [[u, 1], [u + 0.36, 1], [u + 0.36, 0.2], [u, 0.2]], [0, 0.6, Math.sign(c) * 0.8], 0.4 + 0.2 * h(6));
  }
  return k.build();
}

/** A length of the granite kerb round a bed of a forecourt (one row of `verge` without its own edging per 0.84 m of depth). */
function edge(half: number) {
  return new KB().s({ layer: SL.GRANITE }).box([-half, 0, -0.07], [half, 0.17, 0.07], { skip: 'y' }).build();
}

function drum(lod: number) {
  const k = new KB();
  const seg = lod === 0 ? 20 : 10;
  k.s({ layer: SL.DRUM, mode: 1, ao: 1 }).cyl([0, 0, 0], 0.21, 0.21, 0.86, seg, { caps: 0, uRep: -1, v0: 1, v1: 0, ao0: 0.65 });
  k.s({ layer: SL.STEEL }).cyl([0, 0.86, 0], 0.22, 0.22, 0.05, seg, { caps: 0, uRep: 2 });
  k.s({ mode: 0 }).disc([0, 0.88, 0], 0.215, seg, 1);
  if (lod === 0) {
    k.s({ layer: SL.IRON, ao: 0.35 });
    for (let i = 0; i < 6; i++) k.at([Math.cos(i * 1.047) * 0.11, 0.8805, Math.sin(i * 1.047) * 0.11]).disc([0, 0, 0], 0.028, 7, 1).pop();
  }
  return k.build();
}

/** A two-sided card of foliage, lit from above on both sides. */
function card(k: KB, p: V3[], uv: [number, number][], n: V3 = [0, 1, 0], ao = 1) {
  const a = p.map((q, i) => k.v(q, n, uv[i], [0, 0, 0], ao));
  k.quad(a[0], a[1], a[2], a[3]);
  k.quad(a[3], a[2], a[1], a[0]);
}

/** The street map board: a red steel frame on two posts, the face on both sides, a cream strip below. */
function board() {
  const k = new KB().s({ layer: SL.POT, mode: 0, ao: 1 });
  k.s({ layer: SL.RED, mode: 1 });
  const post = (x: number) => k.at([x, 0, 0]).cyl([0, 0, 0], 0.035, 0.035, 1.95, 8, { caps: 2, uRep: 0.05, v0: 0.03, v1: 0.04 }).pop();
  post(-0.93);
  post(0.93);
  for (const y of [0.32, 0.72, 1.86]) k.at([-0.93, y, 0], 0, 0, -Math.PI / 2).cyl([0, 0, 0], 0.024, 0.024, 1.86, 6, { caps: 0, uRep: 0.05, v0: 0.03, v1: 0.04 }).pop();
  k.s({ layer: SL.IRON, mode: 0 }).box([-0.9, 0.76, -0.018], [0.9, 1.83, 0.018], { skip: 'zZ' });
  k.s({ layer: SL.BOARD, mode: 1 });
  const y0 = 0.76, y1 = 1.83, x = 0.9, z = 0.019;
  k.plane([[-x, y0, z], [x, y0, z], [x, y1, z], [-x, y1, z]], [0, 0, 1], [[0, 1], [1, 1], [1, 0], [0, 0]]);
  k.plane([[x, y0, -z], [-x, y0, -z], [-x, y1, -z], [x, y1, -z]], [0, 0, -1], [[0, 1], [1, 1], [1, 0], [0, 0]]);
  return k.build();
}

function finger(lod: number) {
  const k = new KB().s({ layer: SL.IRON, mode: 0, ao: 1 });
  k.s({ mode: 1 }).cyl([0, 0, 0], 0.055, 0.055, 2.9, lod === 0 ? 10 : 6, { caps: 2, uRep: 0.4 });
  k.cyl([0, 0, 0], 0.09, 0.07, 0.25, lod === 0 ? 10 : 6, { caps: 0, uRep: 0.5 });
  for (let i = 0; i < 6; i++) {
    const y = 2.62 - Math.floor(i / 2) * 0.24, yaw = [0, Math.PI, 0.35, Math.PI + 0.2, -0.5, Math.PI - 0.45][i];
    k.at([0, y, 0], yaw);
    const v0 = i / 6 + 0.004, v1 = (i + 1) / 6 - 0.004;
    k.s({ layer: SL.IRON, mode: 0 }).box([0.06, -0.09, -0.012], [0.92, 0.09, 0.012], { skip: 'zZ' });
    k.s({ layer: SL.FINGER, mode: 1 });
    k.plane([[0.06, -0.09, 0.013], [0.92, -0.09, 0.013], [0.92, 0.09, 0.013], [0.06, 0.09, 0.013]], [0, 0, 1], [[0, v1], [1, v1], [1, v0], [0, v0]]);
    // (its back reads the other way: the plain strip at the blade's root)
    k.plane([[0.92, -0.09, -0.013], [0.06, -0.09, -0.013], [0.06, 0.09, -0.013], [0.92, 0.09, -0.013]], [0, 0, -1], [[0, v1], [0.05, v1], [0.05, v0], [0, v0]]);
    k.pop();
  }
  return k.build();
}

/** A pine trained flat and wide in a big red pot. */
function pine(lod: number) {
  const k = new KB();
  const seg = lod === 0 ? 22 : 10;
  k.s({ layer: SL.POT, mode: 1, ao: 1 }).cyl([0, 0, 0], 0.4, 0.55, 0.92, seg, { caps: 0, uRep: -1, v0: 1, v1: 0.1, ao0: 0.65 });
  k.cyl([0, 0.92, 0], 0.585, 0.585, 0.1, seg, { caps: 0, uRep: -1, v0: 0.08, v1: 0.01 });
  k.cyl([0, 0.9, 0], 0.51, 0.51, 0.12, seg, { caps: 0, uRep: 1, v0: 0.05, v1: 0.02 });
  k.s({ layer: SL.SOIL, mode: 0 }).disc([0, 0.94, 0], 0.52, seg, 1);
  k.s({ layer: SL.BARK, mode: 1 });
  const tips: V3[] = [];
  const nb = 5;
  for (let i = 0; i < nb; i++) {
    const a = i * 1.257 + 0.4, r = 0.62 + 0.2 * Math.sin(i * 2.3), y = 2.0 + 0.24 * Math.sin(i * 1.7);
    const mid: V3 = [Math.cos(a) * r * 0.4, 1.45 + 0.08 * i, Math.sin(a) * r * 0.4];
    const end: V3 = [Math.cos(a) * r, y, Math.sin(a) * r];
    k.tube([[0.03 * Math.cos(a), 0.92, 0.03 * Math.sin(a)], mid, end], 0.04 - 0.002 * i, lod === 0 ? 6 : 4);
    tips.push(end);
  }
  tips.push([0, 2.35, 0]);
  k.s({ layer: SL.NEEDLE, mode: 1 });
  // Each branch carries a pad of tufts: dark and shaded underneath, light where the needles
  // reach out of it. Normals point out of the pad, so its far side falls into shade.
  let q = 0;
  for (const [x, y, z] of tips) {
    const tufts: [number, number, number, number][] = lod === 0 ? [[0, -0.04, 0, 0.3]] : [[0, 0, 0, 0.42]];
    const ring = lod === 0 ? 6 : 3;
    for (let i = 0; i < ring; i++) {
      const a = q * 0.9 + (i / ring) * 2 * Math.PI, r = 0.27 + 0.07 * Math.sin(i * 2.9 + q);
      tufts.push([Math.cos(a) * r, 0.05 * Math.sin(i * 4.1 + q) - 0.05, Math.sin(a) * r, lod === 0 ? 0.24 : 0.34]);
    }
    if (lod === 0) for (let i = 0; i < 3; i++) tufts.push([Math.cos(i * 2.1 + q) * 0.13, 0.12, Math.sin(i * 2.1 + q) * 0.13, 0.22]);
    for (const [dx, dy, dz, r] of tufts) {
      for (let f = 0; f < (lod === 0 ? 3 : 2); f++) {
        const a = q * 1.9 + (f * Math.PI) / 3, c = Math.cos(a) * r, d = Math.sin(a) * r;
        // (two or three upright cards leaning into each other)
        const lean = 0.35 * Math.sin(q * 2.3 + f * 2.1) * r;
        const at = (sx: number, sy: number): V3 => [x + dx + c * sx + lean * sy * -Math.sin(a), y + dy + 0.62 * r * sy + 0.06, z + dz + d * sx + lean * sy * Math.cos(a)];
        const id = ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as [number, number][]).map(([sx, sy]) => {
          const p = at(sx, sy), n: V3 = [p[0] - x, (p[1] - y) * 2.2 + 0.1, p[2] - z], l = Math.hypot(...n) || 1;
          const h = (p[1] - y + 0.25) / 0.6;
          return k.v(p, [n[0] / l, n[1] / l, n[2] / l], [(sx + 1) / 2, (1 - sy) / 2], [0, 0, 0], 0.32 + 0.68 * Math.min(1, Math.max(0, h)));
        });
        k.quad(id[0], id[1], id[2], id[3]);
        k.quad(id[3], id[2], id[1], id[0]);
      }
      q++;
    }
  }
  return k.build();
}

function pebble(lod: number) {
  const k = new KB().s({ layer: SL.PEBBLE, mode: 0, ao: 1 });
  k.push(new THREE.Matrix4().makeScale(0.68, 0.235, 0.36));
  const n = lod === 0 ? 9 : 5, prof: [number, number][] = [];
  for (let i = 0; i <= n; i++) {
    const a = -1.25 + (i / n) * (Math.PI / 2 + 1.25);
    prof.push([Math.max(0, Math.cos(a)), Math.sin(a) + 0.95]);
  }
  k.lathe([0, 0, 0], prof, lod === 0 ? 24 : 12, {});
  k.pop();
  return k.build();
}

/** A brown steel box seat with a slatted top (1.8 m). */
function bench() {
  const k = new KB().s({ layer: SL.TIMBER, mode: 0, ao: 1 });
  k.box([-0.9, 0.37, -0.23], [0.9, 0.44, 0.23]);
  k.s({ layer: SL.IRON }).box([-0.86, 0, -0.18], [0.86, 0.37, 0.18], { skip: 'yY', aoBottom: 0.55 });
  return k.build();
}

/** The stage's crescent: tiers rising away from the floor, parts of rings round (0, z = STAGE.c). */
export const STAGE = { c: 11, r0: 12.4, step: 0.46, rise: 0.18, tiers: 3, half: 0.41, back: 0.3 };
const stagePt = (r: number, a: number): [number, number] => [Math.sin(a) * r, STAGE.c - Math.cos(a) * r];
function stage(lod: number) {
  const k = new KB();
  const n = lod === 0 ? 28 : 12, S = STAGE;
  // the floor: blocks' own granite rim, the cream lens on it
  k.s({ layer: SL.LENS, mode: 1, ao: 1 });
  for (let i = 0; i < 8; i++)
    for (let j = 0; j < 4; j++) {
      const x0 = -4 + i, x1 = x0 + 1, z0 = -0.75 + j * 0.8, z1 = z0 + 0.8;
      k.plane([[x0, 0.03, z1], [x1, 0.03, z1], [x1, 0.03, z0], [x0, 0.03, z0]], [0, 1, 0], [[i / 8, (j + 1) / 4], [(i + 1) / 8, (j + 1) / 4], [(i + 1) / 8, j / 4], [i / 8, j / 4]]);
    }
  const band = (r0: number, r1: number, y0: number, y1: number, ends = true) => {
    for (let i = 0; i < n; i++) {
      const a = -S.half + (2 * S.half * i) / n, b = -S.half + (2 * S.half * (i + 1)) / n;
      const [ax, az] = stagePt(r0, a), [bx, bz] = stagePt(r0, b), [cx, cz] = stagePt(r1, b), [dx, dz] = stagePt(r1, a);
      const m = (a + b) / 2, u0 = a * r0, u1 = b * r0;
      // tread (boards along the arc), riser towards the floor
      k.plane([[ax, y1, az], [bx, y1, bz], [cx, y1, cz], [dx, y1, dz]], [0, 1, 0], [[u0, 0], [u1, 0], [u1, r1 - r0], [u0, r1 - r0]]);
      k.plane([[ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az]], [-Math.sin(m), 0, Math.cos(m)], [[u0, y1 - y0], [u1, y1 - y0], [u1, 0], [u0, 0]]);
    }
    if (ends)
      for (const s of [-1, 1]) {
        const [ax, az] = stagePt(r0, s * S.half), [bx, bz] = stagePt(r1, s * S.half);
        const p: V3[] = s < 0 ? [[bx, y0, bz], [ax, y0, az], [ax, y1, az], [bx, y1, bz]] : [[ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az]];
        k.plane(p, [s * Math.cos(S.half), 0, Math.sin(S.half)], [[0, y1 - y0], [r1 - r0, y1 - y0], [r1 - r0, 0], [0, 0]]);
      }
  };
  k.s({ layer: SL.GRANITE });
  band(S.r0 - 0.28, S.r0, 0, 0.04, false);
  k.s({ layer: SL.TIMBER });
  for (let t = 0; t < S.tiers; t++) {
    k.s({ ao: 0.92 });
    band(S.r0 + t * S.step, S.r0 + (t + 1) * S.step, t * S.rise, (t + 1) * S.rise);
    // (ends: down to the ground under the upper tiers)
    if (t > 0)
      for (const s of [-1, 1]) {
        const [ax, az] = stagePt(S.r0 + t * S.step, s * S.half), [bx, bz] = stagePt(S.r0 + (t + 1) * S.step, s * S.half);
        const p: V3[] = s < 0 ? [[bx, 0, bz], [ax, 0, az], [ax, t * S.rise, az], [bx, t * S.rise, bz]] : [[ax, 0, az], [bx, 0, bz], [bx, t * S.rise, bz], [ax, t * S.rise, az]];
        k.plane(p, [s * Math.cos(S.half), 0, Math.sin(S.half)], [[0, t * S.rise], [S.step, t * S.rise], [S.step, 0], [0, 0]]);
      }
  }
  // the granite wall behind, and a railing on it
  k.s({ layer: SL.GRANITE, ao: 1 });
  const rb = S.r0 + S.tiers * S.step, top = S.tiers * S.rise;
  band(rb, rb + S.back, top - 0.02, top + 0.02);
  for (let i = 0; i < n; i++) {
    const a = -S.half + (2 * S.half * i) / n, b = -S.half + (2 * S.half * (i + 1)) / n;
    const [ax, az] = stagePt(rb + S.back, a), [bx, bz] = stagePt(rb + S.back, b), m = (a + b) / 2;
    k.plane([[bx, 0, bz], [ax, 0, az], [ax, top + 0.02, az], [bx, top + 0.02, bz]], [Math.sin(m), 0, -Math.cos(m)], [[b * rb, top], [a * rb, top], [a * rb, 0], [b * rb, 0]]);
  }
  k.s({ layer: SL.IRON, mode: 1 });
  const rr = rb + S.back * 0.5, np = 7;
  for (let i = 0; i < np; i++) {
    const [x, z] = stagePt(rr, -S.half + (2 * S.half * i) / (np - 1));
    k.cyl([x, top, z], 0.022, 0.022, 0.92, lod === 0 ? 6 : 4, { caps: 0, uRep: 0.2 });
  }
  for (const y of lod === 0 ? [0.3, 0.6, 0.92] : [0.45, 0.92]) {
    const path: V3[] = [];
    for (let i = 0; i <= n; i++) {
      const [x, z] = stagePt(rr, -S.half + (2 * S.half * i) / n);
      path.push([x, top + y, z]);
    }
    k.tube(path, y > 0.9 ? 0.024 : 0.013, lod === 0 ? 5 : 3);
  }
  return k.build();
}

/** Flat things on the paving, parts 1 to 16, one tile of the LITTER layer each. */
function litter() {
  const k = new KB().s({ layer: SL.LITTER, mode: 1, ao: 1 });
  const size = [0.24, 0.24, 0.24, 0.24, 0.17, 0.17, 0.25, 0.25, 0.25, 0.17, 0.11, 0.22, 0.3, 0.3, 0.3, 0.3];
  for (let q = 0; q < 16; q++) {
    const u = (q % 4) / 4, v = Math.floor(q / 4) / 4, s = size[q] / 2;
    k.s({ part: q + 1 }).plane([[-s, 0, s], [s, 0, s], [s, 0, -s], [-s, 0, -s]], [0, 1, 0], [[u + 0.01, v + 0.24], [u + 0.24, v + 0.24], [u + 0.24, v + 0.01], [u + 0.01, v + 0.01]]);
  }
  return k.build();
}

/** Metres inside 양화로's corridor round 홍대입구역 (negative: outside), as world.ts kAvenue has it. */
function onAvenue(x: number, z: number) {
  const qx = x + 450, qz = z - 335, u = qx * 0.7246 - qz * 0.6892, v = qx * 0.6892 + qz * 0.7246;
  return Math.min(36 - Math.abs(v), u, 700 - u);
}

function partTypes(ring: number): PartType[] {
  const near = Math.min(28, ring * 0.35), far = ring * 1.3;
  const two = (name: string, f: (l: number) => THREE.BufferGeometry, end = far, shadow = 0): PartType => ({ name, lods: [{ geom: f(0), far: near }, { geom: f(1), far: end }], shadow, fadeOut: 8 });
  return [
    two('sbollard', bollard),
    two('srack', rack),
    two('shedge', hedge, far * 1.3, 1),
    two('sdrum', drum),
    { name: 'sboard', lods: [{ geom: board(), far }], shadow: 0, fadeOut: 8 },
    two('sfinger', finger),
    two('spine', pine, far * 1.3, 1),
    two('spebble', pebble),
    { name: 'sbench', lods: [{ geom: bench(), far }], shadow: 0, fadeOut: 8 },
    two('sstage', stage, far * 1.3, 1),
    { name: 'slitter', lods: [{ geom: litter(), far: Math.min(36, ring * 0.45) }], shadow: -1, fadeOut: 8 },
    two('smail', mail),
    { name: 'sgrit', lods: [{ geom: grit(), far }], shadow: 0, fadeOut: 8 },
    two('sbins', bins),
    two('sseat', seat),
    two('stub', tub, far * 1.2),
    two('staxi', taxi, far * 1.2),
    two('snotice', notice),
    two('shoard', hoard, far * 1.4, 1),
    two('sbarrier', barrier),
    two('snopark', nopark),
    { name: 'sshelter', lods: [{ geom: shelterFit(), far: far * 1.6 }], shadow: -1, fadeOut: 8 },
    { name: 'sstop', lods: [{ geom: stopSheet(), far: far * 1.2 }], shadow: -1, fadeOut: 8 },
    two('sverge', verge, far * 1.3, 1),
    two('sbed', (l) => verge(l, false), far * 1.3, 1),
    { name: 'sedge', lods: [{ geom: edge(1.2), far: far * 1.3 }], shadow: 0, fadeOut: 8 },
    { name: 'sedgeend', lods: [{ geom: edge(0.49), far: far * 1.3 }], shadow: 0, fadeOut: 8 },
  ];
}

// --- where ---------------------------------------------------------------------------------------

/** What stands along a kind of back street (kta_core::streets BACK_*): the share of its 12 m bays,
 * on each side, that hold each row; one drum, map board and finger post to so many metres. */
interface SetRow {
  racks: number;
  hedge: number;
  bollards: number;
  bench: number;
  /** metres of one side per piece */
  drum: number;
  board: number;
  finger: number;
  /** pieces of litter to 12 m of one side */
  litter: number;
}
const SETS: SetRow[] = [
  // 레드로드: beside the red lane (115 drums on 2 km: one to about 35 m of a side)
  { racks: 0.24, hedge: 0.3, bollards: 0.26, bench: 0.06, drum: 40, board: 180, finger: 150, litter: 3 },
  // the walking part: kept open for the crowd
  { racks: 0, hedge: 0.05, bollards: 0.06, bench: 0.12, drum: 55, board: 200, finger: 160, litter: 4 },
];

/** What ordinary streets have along them: metres of one side to a piece. Post boxes and grit boxes
 * are rarer than the eye thinks; the figures are estimates from photographs, not a survey. */
interface CityRow {
  tub: number;
  seat: number;
  bins: number;
  mail: number;
  grit: number;
  notice: number;
  taxi: number;
  nopark: number;
  barrier: number;
}
const NEVER = Infinity;
const CITY: Record<number, CityRow> = {
  1: { tub: 34, seat: 110, bins: 130, mail: 480, grit: 190, notice: 420, taxi: 520, nopark: NEVER, barrier: 600 },
  2: { tub: 38, seat: 120, bins: 150, mail: 480, grit: 190, notice: 380, taxi: 700, nopark: NEVER, barrier: 500 },
  3: { tub: 46, seat: 150, bins: 190, mail: 560, grit: 210, notice: 330, taxi: NEVER, nopark: 260, barrier: 420 },
  4: { tub: 160, seat: NEVER, bins: NEVER, mail: NEVER, grit: 420, notice: 420, taxi: NEVER, nopark: 55, barrier: 170 },
  6: { tub: 30, seat: 45, bins: 90, mail: NEVER, grit: NEVER, notice: 260, taxi: NEVER, nopark: NEVER, barrier: 500 },
};
const CITY_PIECES = [['tub', P.TUB], ['seat', P.SEAT], ['bins', P.BINS], ['mail', P.MAIL], ['grit', P.GRIT], ['notice', P.NOTICE], ['taxi', P.TAXI], ['nopark', P.NOPARK], ['barrier', P.BARRIER]] as const;

/** Clear pavement kept round the stage's floor and in front of it, and beside an exit's way (m). */
const FREE = 2;
function atStage(x: number, z: number, r: number) {
  return SITES.some(([name, sx, sz, yaw]) => {
    if (name !== 'STAGE') return false;
    const dx = x - sx, dz = z - sz, c = Math.cos(yaw), s = Math.sin(yaw);
    const lx = dx * c - dz * s, lz = dx * s + dz * c;
    return Math.abs(lx) < 5.6 + FREE + r && lz > -3.2 - r && lz < 2.2 + FREE + r;
  });
}

/** Half sizes (along, across) and height of the solid pieces; how far from the kerb their middle stands. */
const SIZE: Record<number, { hx: number; hz: number; h: number; off: number; name: keyof SetRow | '' }> = {
  [P.BOLLARD]: { hx: 0.12, hz: 0.12, h: 0.8, off: 0.38, name: 'bollards' },
  [P.RACK]: { hx: 0.04, hz: 0.34, h: 0.74, off: 0.62, name: 'racks' },
  [P.HEDGE]: { hx: 1.21, hz: 0.37, h: 0.92, off: 0.72, name: 'hedge' },
  [P.DRUM]: { hx: 0.21, hz: 0.21, h: 0.9, off: 0.55, name: 'drum' },
  [P.BOARD]: { hx: 0.96, hz: 0.06, h: 1.9, off: 0.6, name: 'board' },
  [P.FINGER]: { hx: 0.08, hz: 0.08, h: 2.9, off: 0.45, name: 'finger' },
  [P.PINE]: { hx: 0.5, hz: 0.5, h: 1.6, off: 0.8, name: '' },
  [P.PEBBLE]: { hx: 0.62, hz: 0.32, h: 0.45, off: 0.6, name: '' },
  [P.VERGE]: { hx: 1.2, hz: 0.42, h: 0.72, off: 0.55, name: '' },
  [P.BED]: { hx: 1.2, hz: 0.42, h: 0.72, off: 0.55, name: '' },
  [P.BENCH]: { hx: 0.9, hz: 0.23, h: 0.44, off: 0.62, name: 'bench' },
  [P.MAIL]: { hx: 0.23, hz: 0.2, h: 1.3, off: 0.62, name: '' },
  [P.GRIT]: { hx: 0.58, hz: 0.37, h: 0.86, off: 0.7, name: '' },
  [P.BINS]: { hx: 0.5, hz: 0.25, h: 1.1, off: 0.65, name: '' },
  [P.SEAT]: { hx: 0.8, hz: 0.28, h: 0.86, off: 0.75, name: '' },
  [P.TUB]: { hx: 0.6, hz: 0.6, h: 0.8, off: 0.85, name: '' },
  [P.TAXI]: { hx: 0.17, hz: 0.17, h: 2.7, off: 0.55, name: '' },
  [P.NOTICE]: { hx: 0.95, hz: 0.1, h: 2.05, off: 0.6, name: '' },
  [P.HOARD]: { hx: 1.2, hz: 0.06, h: 2.4, off: 0.3, name: '' },
  [P.BARRIER]: { hx: 0.6, hz: 0.3, h: 0.9, off: 0.5, name: '' },
  [P.NOPARK]: { hx: 0.23, hz: 0.23, h: 1.0, off: 0.35, name: '' },
};

interface Road {
  kind: number;
  half: number;
  pts: Float32Array;
}
interface Cell {
  recs: number[][];
  boxes: number[];
  surf: Surface[];
  trees: ModelInst[];
}
/** An office tower's outline (x, z, ...) and its bounds. */
interface Tower { p: number[]; x0: number; z0: number; x1: number; z1: number; key: number }

export class StreetSet {
  readonly group = new THREE.Group();
  private layer: KitLayer;
  private bake = startStreetTexture();
  private ring: number;
  private done = new Map<string, Cell>();
  private shown = new Set<string>();
  private queue: string[] = [];
  private work: Generator<void, void, void> | null = null;
  private workKey = '';
  private at: [number, number] = [Infinity, Infinity];
  private dirty = false;
  private ents: Float32Array;
  /** crosswalks: x, z, yaw, width, length */
  private cross: Float32Array;
  stats = { cells: 0, built: 0, maxSliceMs: 0, pieces: 0, refused: 0, boxes: 0, beds: 0, courtTrees: 0 };
  private towers = new Map<string, Tower[]>();
  private woodMark = 0;

  private stopsKey = '';
  private stopsT = 0;

  /** `stops`: the bus shelters and stop poles that stand now (render/models.ts), to fit out. */
  constructor(private game: Game, scene: THREE.Scene, private stops?: () => [ModelInst[], ModelInst[]], private trees?: (key: string, list: ModelInst[]) => void) {
    this.ring = Math.max(60, Q.kit) * 1.2;
    this.ents = game.entrances();
    this.cross = game.crosswalks();
    this.layer = new KitLayer(partTypes(this.ring), this.bake.tex, Q.shadow > 0);
    this.group.name = 'surface:streetset';
    this.group.add(this.layer.group);
    scene.add(this.group);
  }

  /** The steps of the stage, for play/climb.ts. */
  surfaces(x: number, z: number): readonly Surface[] {
    const out: Surface[] = [];
    for (const k of this.shown)
      for (const s of this.done.get(k)?.surf ?? []) if (x > s.x0 - 40 && x < s.x1 + 40 && z > s.z0 - 40 && z < s.z1 + 40) out.push(s);
    return out;
  }

  update(cam: THREE.Vector3) {
    if (!this.bake.step(1.2)) return;
    if (Math.hypot(cam.x - this.at[0], cam.z - this.at[1]) > 12) this.plan(cam.x, cam.z);
    const t0 = performance.now();
    while (performance.now() - t0 < 1.5 && this.next()) {
      const s = performance.now();
      this.slice();
      this.stats.maxSliceMs = Math.max(this.stats.maxSliceMs, +(performance.now() - s).toFixed(2));
    }
    if (this.dirty) this.commit();
    if (performance.now() > this.stopsT) {
      this.stopsT = performance.now() + 1500;
      this.fitStops();
    }
    this.layer.update(cam, 2);
  }

  /** Posters and boards for the shelters and poles, which stream in and out. */
  private fitStops() {
    if (!this.stops) return;
    const both = this.stops();
    const key = both.map((l) => `${l.length} ${l.reduce((a, m) => a + m.x * 3 + m.z, 0).toFixed(1)}`).join('|');
    if (key === this.stopsKey) return;
    this.stopsKey = key;
    both.forEach((l, i) => {
      const a: number[] = [];
      for (const m of l) a.push(m.x, m.y, m.z, m.yaw, 0, 0, 0, 0, 3, 0, 1, 1, 1, i ? 0 : 2 * Math.floor(hash(m.x, m.z, 9) * 3));
      this.layer.set(i ? P.STOP : P.SHELTER, new Float32Array(a), l.length);
    });
  }

  /** Everything near the camera at once (teleport, debug). */
  flush(cam: THREE.Vector3) {
    this.bake.step(Infinity);
    this.plan(cam.x, cam.z);
    while (this.next()) this.slice();
    this.commit();
    this.fitStops();
    this.layer.flush(cam);
  }

  private next() {
    while (!this.work) {
      const key = this.queue.shift();
      if (key === undefined) return false;
      if (this.done.has(key)) continue;
      this.workKey = key;
      const [cx, cz] = key.split(',').map(Number);
      this.work = this.build(key, cx, cz);
    }
    return true;
  }
  private slice() {
    if (!this.work!.next().done) return;
    this.work = null;
    this.stats.built++;
    if (this.shown.has(this.workKey)) this.dirty = true;
  }

  private plan(px: number, pz: number) {
    this.at = [px, pz];
    const R = this.ring + 40, want = new Set<string>(), list: [number, string][] = [];
    for (let cx = Math.floor((px - R) / CELL); cx <= Math.floor((px + R) / CELL); cx++)
      for (let cz = Math.floor((pz - R) / CELL); cz <= Math.floor((pz + R) / CELL); cz++) {
        const d = Math.hypot(Math.max(0, Math.abs((cx + 0.5) * CELL - px) - CELL / 2), Math.max(0, Math.abs((cz + 0.5) * CELL - pz) - CELL / 2));
        if (d > R) continue;
        const key = `${cx},${cz}`;
        want.add(key);
        if (!this.done.has(key)) list.push([d, key]);
      }
    this.queue = list.sort((a, b) => a[0] - b[0]).map((x) => x[1]);
    if (want.size !== this.shown.size || [...want].some((k) => !this.shown.has(k))) this.dirty = true;
    this.shown = want;
    this.stats.cells = want.size;
  }

  private commit() {
    this.dirty = false;
    const all: number[][] = Array.from({ length: TYPES }, () => []);
    for (const key of this.shown) this.done.get(key)?.recs.forEach((r, t) => {
      for (const v of r) all[t].push(v);
    });
    // (the shelters and stops have a list of their own: fitStops)
    all.forEach((a, t) => t !== P.SHELTER && t !== P.STOP && this.layer.set(t, new Float32Array(a), a.length / STRIDE));
    const wood = [...this.shown].flatMap((k) => this.done.get(k)?.trees ?? []);
    const mark = wood.reduce((a, t) => a + t.x * 3 + t.z, wood.length);
    if (mark !== this.woodMark) this.trees?.('courts', wood);
    this.woodMark = mark;
    this.stats.courtTrees = wood.length;
  }

  /** Is (x, z) in the way out of a subway exit, or on its stair? */
  private atExit(x: number, z: number, r: number) {
    const e = this.ents;
    for (let i = 0; i + 3 < e.length; i += 4) {
      const dx = x - e[i], dz = z - e[i + 1];
      if (Math.abs(dx) + Math.abs(dz) > 14) continue;
      const s = Math.sin(e[i + 2]), c = Math.cos(e[i + 2]);
      if (Math.abs(dx * c - dz * s) < 2.1 + FREE * 0.5 + r && dx * s + dz * c > -8.2 - r && dx * s + dz * c < 4 + r) return true;
    }
    return false;
  }

  /** The office towers of a 512 m square: what stands on beds of its own (`court`). */
  private tower(x: number, z: number): Tower | null {
    const gx = Math.floor(x / 512), gz = Math.floor(z / 512), k = `${gx},${gz}`;
    let l = this.towers.get(k);
    if (!l) {
      l = [];
      const d = this.game.facade_cell(gx, gz);
      for (let o = 0; o < d.length; ) {
        const n = d[o + 1], h = d[o + 2], kind = d[o + 4], p: number[] = [];
        o += BLD_HEAD;
        let area = 0;
        for (let i = 0; i < n; i++, o += 3) p.push(d[o], d[o + 1]);
        for (let i = 0, j = n - 1; i < n; j = i++) area += (p[j * 2] * p[i * 2 + 1] - p[i * 2] * p[j * 2 + 1]) / 2;
        // (not the flats and houses, which have gardens: render/complexes.ts)
        if (h < 38 || Math.abs(area) < 500 || kind === 1 || kind === 5) continue;
        const xs = p.filter((_, i) => i % 2 === 0), zs = p.filter((_, i) => i % 2 === 1);
        l.push({ p, x0: Math.min(...xs), z0: Math.min(...zs), x1: Math.max(...xs), z1: Math.max(...zs), key: hash(xs[0], zs[0], 71) });
      }
      this.towers.set(k, l);
    }
    for (const t of l) {
      if (x < t.x0 || x > t.x1 || z < t.z0 || z > t.z1) continue;
      let c = false;
      for (let i = 0, j = t.p.length - 2; i < t.p.length; j = i, i += 2) if (t.p[i + 1] > z !== t.p[j + 1] > z && x < ((t.p[j] - t.p[i]) * (z - t.p[i + 1])) / (t.p[j + 1] - t.p[i + 1]) + t.p[i]) c = !c;
      if (c) return t;
    }
    return null;
  }

  private *build(key: string, cx: number, cz: number): Generator<void, void, void> {
    const out: Cell = { recs: Array.from({ length: TYPES }, () => []), boxes: [], surf: [], trees: [] };
    const mine = (x: number, z: number) => Math.floor(x / CELL) === cx && Math.floor(z / CELL) === cz;
    // (the planted strip between the walk and the road along 양화로: photographs of 2018-2024, docs (138))
    const avenue = onAvenue((cx + 0.5) * CELL, (cz + 0.5) * CELL) > -CELL;
    const game = this.game, self = this;
    const roads: Road[] = [];
    const a = game.roads_near((cx + 0.5) * CELL, (cz + 0.5) * CELL, 170);
    for (let i = 0; i < a.length; ) {
      const n = a[i + 2];
      roads.push({ kind: a[i] & 15, half: a[i + 1] / 2, pts: a.slice(i + 3, i + 3 + n * 2) });
      i += 3 + n * 2;
    }
    yield;
    // (nor before a crossing, where people wait and step off)
    const cross: number[] = [];
    for (let i = 0; i + 4 < this.cross.length; i += 5) if (Math.abs(this.cross[i] - (cx + 0.5) * CELL) < 60 && Math.abs(this.cross[i + 1] - (cz + 0.5) * CELL) < 60) cross.push(i);
    const atCrossing = (x: number, z: number, r: number) =>
      cross.some((i) => {
        const c = this.cross, dx = x - c[i], dz = z - c[i + 1], cs = Math.cos(c[i + 2]), sn = Math.sin(c[i + 2]);
        return Math.abs(dx * cs - dz * sn) < c[i + 3] / 2 + 1.6 + r && Math.abs(dx * sn + dz * cs) < c[i + 4] / 2 + 4 + r;
      });
    const placed: [number, number, number][] = [];
    const lane = (x: number, z: number) => {
      // metres outside the nearest road's own band: a lane to its edge, a walk to where its walkers go
      let d = Infinity;
      for (const r of roads) {
        if (r.kind === 9) continue;
        // (link roads are taken in a curve: half a metre more)
        const band = r.kind === 6 ? r.half - 0.6 : r.kind === 8 ? r.half + 0.5 : r.half;
        const p = r.pts;
        for (let i = 0; i + 3 < p.length; i += 2) {
          const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], l2 = dx * dx + dz * dz;
          const t = l2 > 0 ? Math.max(0, Math.min(1, ((x - p[i]) * dx + (z - p[i + 1]) * dz) / l2)) : 0;
          d = Math.min(d, Math.hypot(p[i] + dx * t - x, p[i + 1] + dz * t - z) - band);
        }
      }
      return d;
    };
    /** Does another carriageway run further out this way, within a dozen metres (this is a median, not a kerb)? */
    const median = (x: number, z: number, nx: number, nz: number) => {
      for (let q = 1.5; q < 14; q += 1.5)
        for (const r of roads) {
          if (r.kind > 3) continue;
          const p = r.pts, qx = x + nx * q, qz = z + nz * q;
          for (let i = 0; i + 3 < p.length; i += 2) {
            const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], l2 = dx * dx + dz * dz;
            const t = l2 > 0 ? Math.max(0, Math.min(1, ((qx - p[i]) * dx + (qz - p[i + 1]) * dz) / l2)) : 0;
            if (Math.hypot(p[i] + dx * t - qx, p[i + 1] + dz * t - qz) < r.half) return true;
          }
        }
      return false;
    };
    /** Is there room for a piece, and a way past it (on the side `n` away from the street)? */
    const fits = (t: number, x: number, z: number, yaw: number, n?: [number, number]) => {
      const { hx, hz } = SIZE[t], ux = Math.cos(yaw), uz = -Math.sin(yaw), vx = Math.sin(yaw), vz = Math.cos(yaw);
      const r = Math.min(hx, hz), steps = Math.max(1, Math.ceil(Math.max(hx, hz) / 0.4));
      if (this.atExit(x, z, Math.max(hx, hz)) || atStage(x, z, Math.max(hx, hz)) || atCrossing(x, z, Math.max(hx, hz))) return false;
      if (STATIONS_PLACED.some((q) => Math.abs(q.x - x) < 12 && Math.abs(q.z - z) < 12 && q.slots.some((c) => Math.hypot(c.x - x, c.z - z) < 1.4 + hx))) return false;
      for (let q = -steps; q <= steps; q++) {
        const f = q / steps, ox = hx > hz ? ux * (hx - r) * f : vx * (hz - r) * f, oz = hx > hz ? uz * (hx - r) * f : vz * (hz - r) * f;
        const px = x + ox, pz = z + oz;
        if (lane(px, pz) < r + 0.12) return false;
        if (game.contact_at(px, pz, r + 0.12)[0] !== 0) return false;
        // (0.9 m to walk behind it, unless it stands right against a wall)
        if (n && game.contact_at(px + n[0] * (hz + 0.5), pz + n[1] * (hz + 0.5), 0.42)[0] !== 0) return false;
      }
      return !placed.some(([bx, bz, br]) => Math.hypot(bx - x, bz - z) < br + Math.max(hx, hz) + 0.15);
    };
    const rec = (t: number, x: number, z: number, yaw: number, parts = 0, tint = 1, up = 0, g = tint, b = tint) => out.recs[t].push(x, game.ground_y(x, z) + up, z, yaw, 0, 0, 0, 0, 0, parts, tint, g, b, 0);
    const put = (t: number, x: number, z: number, yaw: number) => {
      const s = SIZE[t];
      rec(t, x, z, yaw, 0, 0.92 + 0.12 * hash(x * 3, z * 3, 3));
      out.boxes.push(x, z, yaw, s.hx, s.hz, s.h);
      // (lengths of the planted strip join end to end)
      if (t !== P.VERGE && t !== P.BED) placed.push([x, z, Math.max(s.hx, s.hz)]);
      this.stats.pieces++;
    };
    // the pieces that stand at one place
    for (const [name, x, z, yaw] of SITES) {
      if (!mine(x, z)) continue;
      if (name === 'STAGE') this.stageAt(out, x, z, yaw, placed, rec);
      else if (fits(P[name], x, z, yaw)) put(P[name], x, z, yaw);
      else this.stats.refused++;
    }
    yield;
    if (avenue)
      for (const r of roads) {
        if (r.kind > 3) continue;
        const p = r.pts;
        for (let i = 0; i + 3 < p.length; i += 2) {
          const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], len = Math.hypot(dx, dz);
          if (len < 2.4) continue;
          const ux = dx / len, uz = dz / len;
          for (let m = 1.2; m < len; m += 2.4)
            for (const sd of [1, -1]) {
              const nx = -uz * sd, nz = ux * sd, bx = p[i] + ux * m, bz = p[i + 1] + uz * m;
              // (from the kerb, which is not always at the map's half width: never on a carriageway)
              let o = r.half - 0.6;
              while (o < r.half + 3.2 && game.ground_y(bx + nx * o, bz + nz * o) < 0.08) o += 0.2;
              if (o >= r.half + 3.2) continue;
              o += SIZE[P.VERGE].off;
              const x = bx + nx * o, z = bz + nz * o;
              if (!mine(x, z) || onAvenue(x, z) < 0) continue;
              // (gaps here and there to the kerb, and wherever a crossing starts)
              if (hash(Math.floor(x / 9), Math.floor(z / 9), 61) > 0.78) continue;
              if (atCrossing(x, z, 1) || median(x, z, nx, nz)) continue;
              if (fits(P.VERGE, x, z, Math.atan2(-nx, -nz), [nx, nz])) put(P.VERGE, x, z, Math.atan2(-nx, -nz));
            }
        }
        yield;
      }
    // Beds on the forecourts of the office towers: shrubs behind a granite edging along the inner side
    // of the pavement, with a gap for the way in every 17 m, and tall pines (or small maples) in
    // threes. After photographs of 을지로 (June 2025); which tower has pines is drawn from its place.
    for (const r of roads) {
      if (r.kind > 3 || !this.trees) continue;
      const p = r.pts;
      let s0 = 0;
      for (let i = 0; i + 3 < p.length; i += 2) {
        const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], len = Math.hypot(dx, dz), start = s0;
        s0 += len;
        if (len < 2.4) continue;
        const ux = dx / len, uz = dz / len;
        for (let q = Math.ceil((start - 1.2) / 2.4); q * 2.4 + 1.2 < start + len; q++) {
          const m = q * 2.4 + 1.2 - start, slot = ((q % 7) + 7) % 7;
          if (m < 0 || slot > 4) continue;
          const bx = p[i] + ux * m, bz = p[i + 1] + uz * m;
          if (Math.hypot(bx - (cx + 0.5) * CELL, bz - (cz + 0.5) * CELL) > CELL + r.half + 12) continue;
          for (const sd of [1, -1]) {
            const nx = -uz * sd, nz = ux * sd, yaw = Math.atan2(-nx, -nz);
            let kerb = r.half;
            while (kerb < r.half + 3.2 && game.ground_y(bx + nx * kerb, bz + nz * kerb) < 0.08) kerb += 0.2;
            if (kerb >= r.half + 3.2) continue;
            const first = kerb + 4.7;
            if (!mine(bx + nx * first, bz + nz * first)) continue;
            // how deep the open ground is, and whose
            let deep = first + 1;
            while (deep < first + 22 && !self.tower(bx + nx * deep, bz + nz * deep)) deep += 1.5;
            const t = self.tower(bx + nx * deep, bz + nz * deep);
            if (!t || deep - first < 3.6 || t.key > 0.93) continue;
            const rows = Math.min(4, Math.floor((deep - first - 2.6) / 0.84));
            let n = 0;
            const spot = (o: number, a = 0): [number, number] => [bx + ux * a + nx * o, bz + uz * a + nz * o];
            while (n < rows && fits(P.BED, ...spot(first + n * 0.84), yaw, n === rows - 1 ? [nx, nz] : undefined)) n++;
            // (each row of a bed is one kind of shrub: fresh, deep or greyish green)
            for (let q = 0; q < n; q++) {
              const [x, z] = spot(first + q * 0.84), h = SIZE[P.BED], kind = Math.floor(frac(t.key * 97 + q * 0.37) * 3);
              const [cr, cg, cb] = [[1.15, 1.5, 0.75], [0.85, 1.2, 0.7], [1.2, 1.25, 0.95]][kind];
              rec(P.BED, x, z, yaw, 0, cr, 0, cg, cb);
              out.boxes.push(x, z, yaw, h.hx, h.hz, h.h);
              self.stats.beds++;
            }
            if (n) {
              rec(P.EDGE, ...spot(first - 0.49), yaw);
              rec(P.EDGE, ...spot(first + (n - 1) * 0.84 + 0.49), yaw);
              // (its two ends: where the neighbouring length is not planted)
              for (const e of [-1, 1]) if ((slot === 0 && e < 0) || (slot === 4 && e > 0)) for (let q = 0; q < n; q++) rec(P.EDGE_END, ...spot(first + q * 0.84, e * 1.21), yaw + Math.PI / 2);
            }
            if (!n || slot % 2 || (t.key > 0.5 && slot === 2)) continue;
            const o = first + (n - 1) * 0.42, g = hash(bx + nx, bz + nz, 72), al = (g - 0.5) * 0.9, x = bx + ux * al + nx * o, z = bz + uz * al + nz * o, k = 0.86 + 0.3 * hash(x, z, 73);
            // (a crown wants 2 m to the glass)
            if (game.contact_at(x + nx * 2, z + nz * 2, 0.5)[0] === 1) continue;
            out.trees.push({ m: t.key < 0.42 || t.key > 0.68 ? MODEL.tree_court : MODEL.tree_maple, x, y: game.ground_y(x, z) + 0.05, z, yaw: g * 6.283, sx: k, sy: k * (0.92 + 0.2 * hash(x, z, 74)), sz: k, bare: true });
          }
        }
        yield;
      }
    }
    /** One stretch of an ordinary street: a draw for each 6 m of either side, by its place. */
    const city = function* (r: Road, ax: number, az: number, ux: number, uz: number, start: number, len: number): Generator<void, void, void> {
      const set = CITY[r.kind];
      if (!set) return;
      const raised = r.kind < 4;
      for (let bay = Math.ceil((start - 3) / 6); bay * 6 + 3 < start + len; bay++) {
        const m = bay * 6 + 3 - start;
        if (m < 0) continue;
        const mx = ax + ux * m, mz = az + uz * m;
        if (Math.hypot(mx - (cx + 0.5) * CELL, mz - (cz + 0.5) * CELL) > CELL + r.half) continue;
        for (const sd of [1, -1]) {
          const nx = -uz * sd, nz = ux * sd, yaw = Math.atan2(-nx, -nz);
          let h = hash(mx + nx * 5, mz + nz * 5, 41), t = -1;
          for (const [name, type] of CITY_PIECES) if ((h -= 6 / set[name]) < 0) { t = type; break; }
          if (t < 0) continue;
          // on the footway: the first raised ground from the road's edge out, then the piece's own way in
          let kerb = r.half;
          if (raised) {
            while (kerb < r.half + 3.2 && game.ground_y(mx + nx * kerb, mz + nz * kerb) < 0.08) kerb += 0.2;
            if (kerb >= r.half + 3.2) continue;
          }
          const put1 = (type: number, al: number) => {
            // (a tree or a lamp in the way: a little further along)
            for (const d of [0, 1.1, -1.1, 2.2, -2.2]) {
              const o = kerb + SIZE[type].off, x = mx + ux * (al + d) + nx * o, z = mz + uz * (al + d) + nz * o;
              if (!mine(x, z)) return;
              // (clear of the cell's edge: two cells must not depend on which was built first)
              const e = Math.max(SIZE[type].hx, SIZE[type].hz) + 0.1;
              if (!mine(x - e, z - e) || !mine(x + e, z + e)) continue;
              if (fits(type, x, z, yaw, [nx, nz])) return put(type, x, z, yaw);
            }
            self.stats.refused++;
          };
          put1(t, 0);
          if (t === P.TUB && raised && hash(mx, mz, 43 + sd) < 0.5) put1(P.TUB, 2.6);
          if (t === P.BARRIER) put1(P.BARRIER, 1.5);
        }
        if (bay % 4 === 0) yield;
      }
    };
    // along the streets: a row in each 12 m bay of either side
    for (const r of roads) {
      if (!CITY[r.kind] && r.kind !== 6) continue;
      const p = r.pts;
      let s0 = 0;
      for (let i = 0; i + 3 < p.length; i += 2) {
        const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], len = Math.hypot(dx, dz);
        if (len < 0.01) continue;
        const ux = dx / len, uz = dz / len, start = s0;
        s0 += len;
        const b = backAt(p[i] + dx / 2, p[i + 1] + dz / 2);
        // (a side street in the paving's reach runs across its courses)
        if (!b || !SETS[b.style]) {
          yield* city(r, p[i], p[i + 1], ux, uz, start, len);
          continue;
        }
        if (r.kind !== 4 && r.kind !== 6) continue;
        const turn = Math.abs(((Math.atan2(uz, ux) - b.ang + 9 * Math.PI + Math.PI / 4) % (Math.PI / 2)) - Math.PI / 4);
        if (turn > 0.2) continue;
        const set = SETS[b.style];
        for (let bay = Math.ceil((start - 6) / 12); bay * 12 + 6 < start + len; bay++) {
          const m = bay * 12 + 6 - start;
          if (m < 0) continue;
          const mx = p[i] + ux * m, mz = p[i + 1] + uz * m;
          if (Math.hypot(mx - (cx + 0.5) * CELL, mz - (cz + 0.5) * CELL) > CELL) continue;
          for (const sd of [1, -1]) {
            const nx = -uz * sd, nz = ux * sd; // away from the street's middle
            // the piece's frame: +z back towards the street, +x along it
            const yaw = Math.atan2(-nx, -nz);
            const h = hash(mx + nx * 5, mz + nz * 5, 21);
            const spot = (t: number, along: number): [number, number] => {
              const o = r.half + SIZE[t].off - (r.kind === 6 ? 0.25 : 0);
              return [mx + ux * along + nx * o, mz + uz * along + nz * o];
            };
            const row = (t: number, alongs: number[]) => {
              for (const al of alongs) {
                if (m + al < -0.5 || m + al > len + 0.5) continue;
                const [x, z] = spot(t, al);
                if (!mine(x, z)) continue;
                if (fits(t, x, z, yaw, [nx, nz])) put(t, x, z, yaw);
                else this.stats.refused++;
              }
            };
            let e = set.racks;
            if (h < e) row(P.RACK, h < e * 0.5 ? [-1.8, -0.9, 0, 0.9, 1.8] : [-1.35, -0.45, 0.45, 1.35]);
            else if (h < (e += set.hedge)) row(P.HEDGE, h < e - set.hedge * 0.45 ? [-3.7, -1.25, 1.2] : [-1.22, 1.23]);
            else if (h < (e += set.bollards)) row(P.BOLLARD, [-3.9, -2.1, -0.3, 1.5, 3.3]);
            else if (h < (e += set.bench)) row(P.BENCH, [0]);
            // singles, in the gap at the bay's end
            const g = hash(mx + nx * 5, mz + nz * 5, 22);
            let f = 12 / set.drum;
            if (g < f) row(P.DRUM, [5.0]);
            else if (g < (f += 12 / set.board)) row(P.BOARD, [5.0]);
            else if (g < (f += 12 / set.finger)) row(P.FINGER, [5.0]);
            // litter: thick at the kerb and the walls, thickest round a drum
            const nl = Math.floor(set.litter * (0.4 + 1.2 * hash(mx, mz, 23 + sd)) + (g < 12 / set.drum ? 4 : 0));
            for (let q = 0; q < nl; q++) {
              const h1 = frac(hash(mx, mz, 31 + q * 3 + sd) * 7.13), h2 = hash(mx, mz, 32 + q * 3 + sd), h3 = hash(mx, mz, 33 + q * 3 + sd);
              const al = g < 12 / set.drum && q < 4 ? 5 + (h1 - 0.5) * 2.4 : (h1 - 0.5) * 12;
              const o = r.half + 0.15 + h2 * h2 * 2.6;
              const x = mx + ux * al + nx * o, z = mz + uz * al + nz * o;
              if (!mine(x, z) || game.contact_at(x, z, 0.1)[0] !== 0) continue;
              // (cigarette ends and leaves most of all)
              const k = h3 < 0.42 ? Math.floor(h3 * 9.5) : h3 < 0.7 ? 12 + Math.floor((h3 - 0.42) * 14.2) : 4 + Math.floor((h3 - 0.7) * 26.6);
              rec(P.LITTER, x, z, h2 * 40, 1 << Math.min(15, k), 0.9, 0.012);
            }
          }
        }
        yield;
      }
    }
    if (out.boxes.length) game.add_obstacles(new Float32Array(out.boxes));
    this.stats.boxes += out.boxes.length / 6;
    this.done.set(key, out);
  }

  private stageAt(out: Cell, x: number, z: number, yaw: number, placed: [number, number, number][], rec: (t: number, x: number, z: number, yaw: number) => void) {
    const S = STAGE, c = Math.cos(yaw), s = Math.sin(yaw);
    const W = (lx: number, lz: number): [number, number] => [x + c * lx + s * lz, z - s * lx + c * lz];
    rec(P.STAGE, x, z, yaw);
    placed.push([x, z, 3], [...W(-3.4, -0.6), 2.4], [...W(3.4, -0.6), 2.4]);
    const n = 10;
    for (let t = 0; t < S.tiers; t++) {
      const pts: number[] = [];
      for (let i = 0; i <= n; i++) pts.push(...W(...stagePt(S.r0 + t * S.step, -S.half + (2 * S.half * i) / n)));
      for (let i = n; i >= 0; i--) pts.push(...W(...stagePt(S.r0 + S.tiers * S.step + S.back, -S.half + (2 * S.half * i) / n)));
      out.surf.push(polySurface('prop', new Float32Array(pts), (t + 1) * S.rise));
    }
    // the wall and railing behind it are solid
    const rr = S.r0 + S.tiers * S.step + S.back * 0.5, nb = 6;
    for (let i = 0; i < nb; i++) {
      const a = -S.half + (2 * S.half * (i + 0.5)) / nb;
      const [bx, bz] = W(...stagePt(rr, a));
      out.boxes.push(bx, bz, yaw - a, (S.half * rr) / nb, 0.1, 1.46);
    }
    this.stats.pieces++;
  }

  /** The solid boxes placed so far (x z yaw hw hd h per line), for the core's lane checks. */
  boxes(): string {
    const lines: string[] = [];
    for (const c of this.done.values()) for (let i = 0; i < c.boxes.length; i += 6) lines.push(c.boxes.slice(i, i + 6).map((v) => v.toFixed(3)).join(' '));
    return lines.join('\n');
  }
  /** Pieces of one kind that stand near (x, z), nearest first: [x, z, yaw] (pictures, checks). */
  nearest(name: string, x: number, z: number): [number, number, number][] {
    const t = (P as Record<string, number>)[name], out: [number, number, number][] = [];
    for (const c of this.done.values()) for (let i = 0; i < c.recs[t].length; i += STRIDE) out.push([c.recs[t][i], c.recs[t][i + 2], c.recs[t][i + 3]]);
    return out.sort((a, b) => Math.hypot(a[0] - x, a[1] - z) - Math.hypot(b[0] - x, b[1] - z));
  }
  info() {
    return { ...this.stats, tris: this.layer.tris, counts: Object.fromEntries(Object.entries(P).map(([k, t]) => [k, this.layer.count(t)])) };
  }
}
