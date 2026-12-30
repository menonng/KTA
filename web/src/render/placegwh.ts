// 광화문광장 beside 세종문화회관, after two photographs taken there and OpenStreetMap's outlines:
//
//   - the tunnel fountain: a row of nozzles in a strip of dark stone, their jets thrown over the walk
//     into a drain on its other side. It runs between the gardens and the row of trees (OSM's trees at
//     x 4524); 77 jets are the city's figure, the spacing (0.72 m) and the height (3.7 m) estimates.
//   - the round floor fountain before exit 9 (OSM way 1412418153, 14.4 m across): a ring of upright
//     jets in a dark band round a sheet of water, dark and light granite about it, flower boxes
//   - over the lane behind it, the shop building hung with copper-coloured scales in a dark frame, and
//     the narrow one of blue glass on an arched stone base with a big clock. Heights from the map
//     (17.4 and 22.5 m), the divisions from the photograph. Their names are not given here.
import { Kit, hash, rand, roofOf, slabs, wallsOf, type Hole, type PlaceMats, type V3 } from './placekit';
import { padOf } from './terrain';
import type { Place } from './photoplaces';

const Y = 0.075;
/** Drain, walk and nozzle strip of the tunnel: x from west to east; z from south to north. */
const T = { x0: 4516.3, x1: 4517.0, x2: 4521.5, x3: 4522.6, z0: -1560.6, z1: -1616.0, n: 77, top: 3.7 };

/** A clump of leaf cards about a point. */
export function clump(K: Kit, m: string, x: number, y: number, z: number, r: number, h: number, seed: number, n = 7) {
  for (let i = 0; i < n; i++) {
    const a = hash(seed + i * 1.7) * 6.28, q = hash(seed + i * 3.1) * r * 0.62, s = r * (0.55 + 0.4 * hash(seed + i * 5.3)), cx = x + Math.cos(a) * q, cz = z + Math.sin(a) * q;
    const b = a + 0.6 + hash(seed + i) * 1.2, dx = Math.cos(b) * s, dz = Math.sin(b) * s, y0 = y - 0.08, y1 = y + h * (0.65 + 0.45 * hash(seed + i * 7.7)), t = 0.18 * s, k = 0.8 + 0.2 * hash(seed + i * 9.1);
    const N: V3 = [Math.cos(a) * 0.45, 0.89, Math.sin(a) * 0.45];
    K.quad(m, [cx - dx, y0, cz - dz], [cx + dx, y0, cz + dz], [cx + dx + t * Math.sin(b), y1, cz + dz], [cx - dx + t * Math.sin(b), y1, cz - dz], undefined, [k * 0.55, k * 0.55, k, k], [N, N, N, N]);
  }
}

/** A round tree with bark-textured limbs is not made here: the plaza's trees are the street trees' (render/plazas.ts). */
function* tunnel(K: Kit): Generator<void> {
  const { x0, x1, x2, x3, z0, z1, n, top } = T;
  K.frame(0, 0);
  const a = z1 - 1.6, b = z0 + 1.6;
  // (each strip begins its own picture; whole metres off, so the numbers stay small)
  K.frame(x0, a);
  K.flat('slots', 0, x1 - x0, 0, b - a, Y + 0.006, 0.6);
  K.flat('wet', x1 - x0, x2 - x0, 0, b - a, Y, 2.7);
  K.flat('darkwet', x2 - x0, x3 - x0, 0, b - a, Y + 0.004, 1.6);
  yield;
  K.frame(0, 0);
  const xs = x3 - 0.5, xe = x0 + 0.35, m = 22;
  for (let i = 0; i < n; i++) {
    const z = z0 - ((z0 - z1) * i) / (n - 1), h = top * (0.985 + 0.03 * hash(i)), v0 = hash(i * 13.7);
    K.disc('plate', xs, Y + 0.012, z, 0.16, 14);
    // the path of the water: a thrown body, seen from along the walk and from beside it
    let len = 0, was: V3 | null = null;
    for (let j = 0; j <= m; j++) {
      const f = j / m, p: V3 = [xs + (xe - xs) * f, Y + 4 * h * f * (1 - f), z];
      if (was) {
        const d = Math.hypot(p[0] - was[0], p[1] - was[1]), tx = (p[0] - was[0]) / d, ty = (p[1] - was[1]) / d, w = 0.032 + 0.02 * f, u = [v0 + len / 2, v0 + (len + d) / 2], nx = -ty * w, ny = tx * w;
        K.quad('beads', [was[0] - nx, was[1] - ny, z], [was[0] + nx, was[1] + ny, z], [p[0] + nx, p[1] + ny, z], [p[0] - nx, p[1] - ny, z], [[0, u[0]], [1, u[0]], [1, u[1]], [0, u[1]]], 1, UPS);
        if (!(j & 1)) K.quad('beads', [was[0], was[1], z - w], [was[0], was[1], z + w], [p[0], p[1], z + w], [p[0], p[1], z - w], [[0, u[0]], [1, u[0]], [1, u[1]], [0, u[1]]], 1, UPS);
        len += d;
      }
      was = p;
    }
    if (i % 4 === 3) yield;
  }
  // the bed under the row of trees on the east: a dark kerb, planting, a timber rail along the plaza
  const e0 = 4523.3, e1 = 4525.9, za = -1612.4, zb = -1566.0;
  K.frame(e0, za);
  const L = zb - za, W = e1 - e0;
  for (let i = 0; i < 8; i++) {
    const p = (L * i) / 8, q = (L * (i + 1)) / 8;
    K.box('graniteD', 0, 0.12, -0.05, 0.26, p, q, 1.5, 1, 'ufb');
    K.box('graniteD', W - 0.12, W, -0.05, 0.26, p, q, 1.5, 1, 'ufb');
    K.flat('soil', 0.12, W - 0.12, p, q, 0.2, 1);
  }
  K.box('graniteD', 0, W, -0.05, 0.26, -0.12, 0, 1.5);
  K.box('graniteD', 0, W, -0.05, 0.26, L, L + 0.12, 1.5);
  yield;
  K.frame(0, 0);
  for (let i = 0; i < 74; i++) {
    const z = za + 0.4 + (L - 0.8) * ((i + hash(i)) / 75), x = e0 + 0.45 + (W - 0.9) * hash(i * 3.3), big = hash(i * 5.9) < 0.22;
    clump(K, hash(i * 7.1) < 0.12 ? 'bloom' : 'leaf', x, 0.2, z, big ? 0.62 : 0.4, big ? 1.15 : 0.55, i * 17, big ? 9 : 6);
    if (i % 8 === 7) yield;
  }
  const rail = e1 + 0.1;
  for (let z = za; z < zb + 0.1; z += 1.93) K.box('black', rail - 0.03, rail + 0.03, 0, 0.92, z - 0.03, z + 0.03);
  for (let i = 0; i < 8; i++) K.box('wood', rail - 0.06, rail + 0.06, 0.9, 0.98, za + (L * i) / 8, za + (L * (i + 1)) / 8, 1.2, 1, 'fb');
  for (const y of [0.32, 0.6]) for (let i = 0; i < 8; i++) K.box('black', rail - 0.012, rail + 0.012, y, y + 0.03, za + (L * i) / 8, za + (L * (i + 1)) / 8, 1, 1, 'fb');
  yield;
  // blocks of timber to sit on, stepped, at the far end
  K.frame(4519.2, -1624.5);
  for (const [x, z, h] of [[-1.7, 0, 0.42], [-0.1, -0.5, 0.84], [1.5, 0.2, 0.42], [0.2, 1.1, 0.42]]) {
    K.box('wood', x - 0.78, x + 0.78, 0.06, h, z - 0.5, z + 0.5, 1.2);
    K.box('black', x - 0.7, x + 0.7, -0.02, 0.06, z - 0.42, z + 0.42);
  }
  // planting along the gardens' edge on the west
  K.frame(0, 0);
  for (let i = 0; i < 70; i++) {
    const z = -1613.6 + 52.6 * ((i + hash(i * 2.3)) / 70), x = 4513.2 - 0.5 * hash(i * 4.4);
    clump(K, hash(i * 6.7) < 0.1 ? 'bloom' : 'leaf', x, 0.45, z, 0.52, hash(i * 8.8) < 0.3 ? 1.3 : 0.7, 900 + i * 13, 7);
    if (i % 10 === 9) yield;
  }
}
const UP: V3 = [0, 1, 0];
export const UPS = [UP, UP, UP, UP];

const C = { x: 4509.3, z: -1547.8, r: 7.2 };
function* round(K: Kit): Generator<void> {
  const { x, z, r } = C;
  // the paving about it: light slabs, two courses of dark blocks crossing it
  K.frame(4499.6, -1559.0);
  K.flat('slab', 0, 19.6, 0, 21.4, Y - 0.012, 2.4);
  K.flat('dark', -8.4, 20.2, 19.6, 21.2, Y - 0.006, 1.6);
  K.flat('dark', 1.0, 2.6, 0, 19.6, Y - 0.006, 1.6);
  K.flat('slab', -8.4, 0, 0, 25.0, Y - 0.012, 2.4);
  K.flat('slab', 0, 19.6, 21.2, 25.0, Y - 0.012, 2.4);
  yield;
  K.frame(x, z);
  // the sheet of water over tan slabs
  const N = 24;
  for (let j = 0; j < N; j++) {
    const a = (j / N) * 6.2832, b = ((j + 1) / N) * 6.2832, R = r - 0.95, p = (q: number, s: number): V3 => [Math.cos(q) * R * s, Y + 0.004, Math.sin(q) * R * s];
    for (const [s0, s1] of [[0, 0.5], [0.5, 1]]) {
      const P = [p(b, s0), p(b, s1), p(a, s1), p(a, s0)];
      K.quad('mirror', P[0], P[1], P[2], P[3], P.map((q) => [q[0] / 2.4, -q[2] / 2.4]));
    }
  }
  K.ring('darkwet', 0, Y + 0.006, 0, r - 0.97, r, 1.6, 72);
  K.ring('black', 0, Y + 0.008, 0, r, r + 0.045, 1, 72, 0.35);
  yield;
  const n = 56;
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * 6.2832, px = Math.cos(a) * (r - 0.48), pz = Math.sin(a) * (r - 0.48), h = 1.0 + 0.45 * hash(i * 3.9);
    K.disc('plate', px, Y + 0.016, pz, 0.19, 16);
    for (const q of [0, 1.05, 2.1]) {
      const w = 0.085, dx = Math.cos(a + q) * w, dz = Math.sin(a + q) * w, u = hash(i + q) < 0.5 ? 0 : 1;
      K.quad('spout', [px - dx, Y, pz - dz], [px + dx, Y, pz + dz], [px + dx, Y + h, pz + dz], [px - dx, Y + h, pz - dz], [[u, 0.004], [1 - u, 0.004], [1 - u, 0.996], [u, 0.996]], 1, UPS);
    }
    // the splash on the stone round it
    K.disc('puddle', px * 1.0, Y + 0.012, pz * 1.0, 0.3, 8);
    if (i % 10 === 9) yield;
  }
  for (const [px, pz, s] of [[6.6, 6.4, 2.6], [2.4, 8.3, 2.2], [8.6, 1.5, 1.9], [-6.4, 6.1, 2.4], [-3.0, 8.6, 1.5]]) K.card2(px, pz, s, Y + 0.002);
  yield;
  // flower boxes between it and the lane
  for (let i = 0; i < 6; i++) {
    K.frame(4500.6 + (i % 2) * 0.2, -1540.2 - i * 3.35, Math.cos(1.45), Math.sin(1.45));
    K.box('black', -0.86, 0.86, 0.1, 0.72, -0.42, 0.42, 1);
    for (let j = 0; j < 5; j++) K.box('steel', -0.86, 0.86, 0.17 + j * 0.115, 0.18 + j * 0.115, -0.428, 0.428, 1, 0.35, 'utb');
    K.box('black', -0.78, 0.78, 0, 0.1, -0.34, 0.34, 1, 0.5);
    K.box('soil', -0.8, 0.8, 0.6, 0.68, -0.37, 0.37, 1);
    for (let j = 0; j < 6; j++) clump(K, j % 3 === 2 ? 'leaf' : 'bloom', -0.68 + j * 0.27, 0.66, (hash(i * 9 + j) - 0.5) * 0.3, 0.36, 0.5, i * 101 + j * 7, 6);
  }
  yield;
}

type P2 = [number, number];
/** The map's outlines (render: b5327 and b5321), corner by corner. */
export const SCALE: P2[] = [[4490.8, -1536.7], [4479.4, -1536.4], [4478.3, -1550.2], [4484.1, -1553.8], [4490.3, -1555.3]];
export const GLASS: P2[] = [[4489.9, -1580.1], [4490.0, -1561.2], [4483.8, -1560.8], [4482.5, -1568.9], [4481.5, -1568.9], [4479.9, -1579.7]];

/** The shop building: glazed below, a dark-framed box of copper scales above. */
function* scales(K: Kit): Generator<void> {
  const pad = padOf(SCALE.flat()), H = 17.4, y1 = 4.1, y2 = 8.6;
  for (const [i, w] of wallsOf(SCALE).entries()) {
    K.frame(w.x, w.z, w.ux, w.uz, pad);
    const L = w.L, street = i === 4 || i === 0;
    if (!street) {
      // plain rendered backs
      const h: Hole[] = [];
      for (let f = 0; f < 4; f++) for (let x = 1.4; x + 1.6 < L; x += 3.1) h.push([x, x + 1.3, 1.3 + f * 4.2, 3.0 + f * 4.2]);
      K.holed('concrete', 0, L, -1, H, 0, h, 4);
      for (const q of h) (K.reveal('concrete', q, 0, 0.12, 4), K.window(q, -0.12, 'glass', 'black', q[0] + q[2] * 3 + i, [0.5]));
      yield;
      continue;
    }
    // the ground floor: piers of pale stone, shop glass, the dark sign band over it
    const bays = Math.max(2, Math.round(L / 4.6)), holes: Hole[] = [];
    for (let b = 0; b < bays; b++) holes.push([(b * L) / bays + (b ? 0.35 : 0.7), ((b + 1) * L) / bays - (b < bays - 1 ? 0.35 : 0.7), 0.12, 3.05]);
    K.holed('ashlar', 0, L, -1, y1, 0, holes, 2.4);
    for (const [j, h] of holes.entries()) (K.reveal('ashlar', h, 0, 0.3, 2.4), K.window(h, -0.3, 'shop', 'black', j * 7 + i * 31, [0.25, 0.5, 0.75], [0.78], 0.06));
    K.box('black', -0.05, L + 0.05, 3.15, 4.15, 0, 0.42, 1.5);
    if (i === 4) K.card('cafe', L * 0.12, L * 0.12 + 5.6, 3.3, 4.0, 0.43);
    // the second floor: broad glass between piers, and a stretch of stone
    const up: Hole[] = [];
    for (let b = 0; b < bays; b++) if (!(i === 4 && b === bays - 1)) up.push([(b * L) / bays + 0.5, ((b + 1) * L) / bays - 0.5, y1 + 0.5, y2 - 0.5]);
      else up.push([(b * L) / bays + 0.5, (b * L) / bays + 2.4, y1 + 0.5, y2 - 0.5]);
    K.holed('ashlar', 0, L, y1, y2, 0, up, 2.4);
    for (const [j, h] of up.entries()) (K.reveal('ashlar', h, 0, 0.28, 2.4), K.window(h, -0.28, 'glass', 'black', j * 5 + i * 17, [0.2, 0.4, 0.6, 0.8], [0.2], 0.045));
    yield;
    // the box: a frame of dark weathered metal 0.55 m deep about the scales
    const o = 0.55, g0 = i === 0 ? 0 : -o, g1 = i === 4 ? L : L + o;
    for (const [a, b, c, d] of [[g0, g1, y2, y2 + 0.8], [g0, g1, H - 0.85, H]]) K.box('weather', a, b, c, d, -0.1, o, 3);
    K.box('weather', i === 4 ? L - 0.75 : L + o - 0.75, g1 + (i === 4 ? o : 0), y2 + 0.8, H - 0.85, -0.1, o, 3);
    if (i === 0) K.box('weather', 0, 0.02, y2 + 0.8, H - 0.85, -0.1, o, 3);
    const c0 = y2 + 0.8, c1 = H - 0.85, X1 = L - (i === 4 ? 0.75 : 0.2), win: Hole[] = i === 4 ? [[0, L * 0.47, c0 + 1.5, c0 + 3.45], [L * 0.1, L * 0.47, c1 - 1.95, c1]] : [[L * 0.3, L, c0 + 1.5, c0 + 3.45]];
    K.holed('scale', 0, X1, c0, c1, 0.18, win, 2.4);
    for (const [j, h] of win.entries()) {
      K.reveal('black', h, 0.18, 0.4, 1);
      K.window(h, -0.2, 'glass', 'black', 60 + j * 3 + i, [1 / 8, 2 / 8, 3 / 8, 4 / 8, 5 / 8, 6 / 8, 7 / 8], [0.72], 0.05);
      // the last course of scales hangs into the opening
      K.quad('scallop', [h[0], h[3] - 0.2, 0.2], [Math.min(h[1], X1), h[3] - 0.2, 0.2], [Math.min(h[1], X1), h[3], 0.2], [h[0], h[3], 0.2], [[h[0] / 0.4, 0], [Math.min(h[1], X1) / 0.4, 0], [Math.min(h[1], X1) / 0.4, 1], [h[0] / 0.4, 1]]);
    }
    yield;
  }
  roofOf(K, 'concrete', SCALE, H - 0.35, pad);
  K.frame(4484.6, -1545.6, 1, 0, pad);
  K.box('concrete', -2.2, 2.0, H - 0.4, H + 2.6, -3, 2.4, 4);
  for (const x of [-4.2, 3.4]) K.box('steel', x - 0.6, x + 0.6, H - 0.35, H + 0.9, 3, 4.2, 1, 0.8);
  yield;
}

/** The narrow building: a cream stone base with arches and a clock, blue glass with black fins over it, brick on its flank. */
function* clockhouse(K: Kit): Generator<void> {
  const pad = padOf(GLASS.flat()), H = 22.5, B = 8.0;
  for (const [i, w] of wallsOf(GLASS).entries()) {
    K.frame(w.x, w.z, w.ux, w.uz, pad);
    const L = w.L;
    if (i !== 0) {
      const h: Hole[] = [];
      if (i > 2 && L > 5) for (let f = 1; f < 5; f++) for (let x = 1.5; x + 1.4 < L; x += 3.4) h.push([x, x + 1.1, 1.2 + f * 4.1, 2.8 + f * 4.1]);
      K.holed('buff', 0, L, -1, H - 0.4, 0, h, 2.4);
      for (const q of h) (K.reveal('buff', q, 0, 0.12, 2.4), K.window(q, -0.12, 'glass', 'black', q[0] + q[2] + i, [0.5]));
      // the corner of glass turned on to the flank
      if (i === 1) {
        K.box('blue', L - 1.9, L + 0.02, B + 0.4, H, 0, 0.32, 1, 1, 'ub');
        for (let y = B + 0.4; y < H; y += 1.36) K.box('black', L - 1.9, L + 0.02, y, y + 0.05, 0.32, 0.36);
      }
      K.box('cream', 0, L, H - 0.4, H, -0.3, 0.12, 2);
      yield;
      continue;
    }
    // the base: a storey of glass under a storey of arches
    const n = 5, bw = L / n, shop: Hole[] = [], arch: { c: number; r: number }[] = [];
    for (let b = 0; b < n; b++) {
      shop.push([b * bw + 0.45, (b + 1) * bw - 0.45, 0.1, 3.2]);
      if (b !== 1) arch.push({ c: (b + 0.5) * bw, r: 0.95 });
    }
    K.holed('cream', 0, L, -1, 4.2, 0, shop, 2.4);
    for (const [j, h] of shop.entries()) (K.reveal('cream', h, 0, 0.32, 2.4), K.window(h, -0.32, 'shop', 'black', j * 9 + 4, [0.5], [0.76], 0.06));
    // (the wall round the arches: rectangles, and the corners over each curve)
    const sp = 5.75, hs: Hole[] = arch.map((a) => [a.c - a.r, a.c + a.r, 4.85, sp + a.r]);
    K.holed('cream', 0, L, 4.2, B, 0, hs, 2.4);
    for (const [j, a] of arch.entries()) {
      const m = 10, top = sp + a.r;
      for (let q = 0; q < m; q++) {
        const p = (f: number): [number, number] => [a.c - Math.cos((f / m) * Math.PI) * a.r, sp + Math.sin((f / m) * Math.PI) * a.r], [xa, ya] = p(q), [xb, yb] = p(q + 1);
        K.quad('cream', [xa, ya, 0], [xb, yb, 0], [xb, top, 0], [xa, top, 0], [[xa / 2.4, ya / 2.4], [xb / 2.4, yb / 2.4], [xb / 2.4, top / 2.4], [xa / 2.4, top / 2.4]]);
        K.quad('cream', [xb, yb, 0], [xa, ya, 0], [xa, ya, -0.35], [xb, yb, -0.35], [[0, 0], [0.12, 0], [0.12, 0.15], [0, 0.15]], 0.6);
        // the moulding round it
        const o = 1.17, e = (x: number, y: number): [number, number] => [a.c + (x - a.c) * o, sp + (y - sp) * o], [xc, yc] = e(xa, ya), [xd, yd] = e(xb, yb);
        K.quad('cream', [xa, ya, 0.07], [xb, yb, 0.07], [xd, yd, 0.07], [xc, yc, 0.07], undefined, 1.0);
        K.quad('cream', [xc, yc, 0.07], [xd, yd, 0.07], [xd, yd, 0], [xc, yc, 0], undefined, 0.9);
      }
      for (const s of [-1, 1]) K.box('cream', a.c + s * a.r * 1.085 - 0.08, a.c + s * a.r * 1.085 + 0.08, 4.85, sp, 0, 0.07, 2.4);
      K.reveal('cream', [a.c - a.r, a.c + a.r, 4.85, sp], 0, 0.35, 2.4);
      K.pane('glass', a.c - a.r, a.c + a.r, 4.85, top, -0.35, j * 11 + 70);
      for (const x of [-0.33, 0.33]) K.box('black', a.c + x * a.r - 0.03, a.c + x * a.r + 0.03, 4.85, top, -0.35, -0.3);
      K.box('black', a.c - a.r, a.c + a.r, sp - 0.03, sp + 0.03, -0.35, -0.3);
      K.box('cream', a.c - a.r - 0.25, a.c + a.r + 0.25, 4.68, 4.85, 0, 0.16, 2.4);
      yield;
    }
    // small windows at the lane end, the clock in its iron frame, lamps
    const cx = 1.5 * bw;
    K.box('black', cx - 1.12, cx + 1.12, 4.75, 7.2, 0, 0.14, 1);
    K.card('clock', cx - 1.05, cx + 1.05, 4.87, 7.08, 0.145);
    K.box('cream', -0.02, L, 4.1, 4.4, 0, 0.18, 2.4);
    K.box('cream', -0.1, L, B - 0.75, B - 0.45, 0, 0.22, 2.4);
    K.box('cream', -0.18, L, B - 0.45, B, -0.1, 0.36, 2.4);
    for (const x of [bw * 0.06, bw * 2, bw * 3, bw * 4]) (K.box('black', x - 0.09, x + 0.09, 5.5, 6.0, 0, 0.2, 1), K.card('lamp', x - 0.06, x + 0.06, 5.55, 5.95, 0.205));
    yield;
    // the glass: panes 1.36 m high, black fins standing out between the bays
    const g0 = 0, g1 = L, z = -0.05;
    K.face('blue', g0, g1, B, H, z, 4, 4);
    for (let y = B; y < H; y += 1.36 * 2) K.box('black', g0, g1, y, y + 0.05, z, z + 0.05);
    const f = 11;
    for (let q = 0; q <= f; q++) {
      const x = g0 + ((g1 - g0) * q) / f;
      K.box('black', x - 0.035, x + 0.035, B, H + 0.1, z, 0.3, 1);
      yield;
    }
    K.box('black', g0, g1, H - 0.05, H + 0.12, z, 0.3);
  }
  roofOf(K, 'concrete', GLASS, H - 0.5, pad);
  // the railing round the roof
  for (const w of wallsOf(GLASS)) {
    K.frame(w.x, w.z, w.ux, w.uz, pad);
    for (let x = 0.2; x < w.L; x += 1.5) K.box('steel', x - 0.02, x + 0.02, H - 0.4, H + 1.0, -0.3, -0.26, 1);
    K.box('steel', 0, w.L, H + 0.96, H + 1.0, -0.3, -0.26, 1);
  }
  yield;
}

export function pictures(M: PlaceMats) {
  M.add({
    soil: [128, 128, (g, w, h) => {
      const r = rand(4);
      g.fillStyle = '#3f3225';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 900; i++) ((g.fillStyle = r() < 0.5 ? '#2c2219' : '#5c4a37'), g.fillRect(r() * w, r() * h, 2 + r() * 4, 1 + r() * 2));
    }],
    ashlar: [512, 512, (g, w, h) => slabs(g, w, h, 4, 2, '#b9b5ab', '#807c72', 0.1, 51, 0.5, 3, 22000)],
    cream: [512, 512, (g, w, h) => slabs(g, w, h, 3, 2, '#b9ab92', '#96896f', 0.05, 52, 0.5, 2, 16000)],
    buff: [512, 512, (g, w, h) => slabs(g, w, h, 16, 5, '#9a8468', '#7a6a55', 0.22, 53, 0.5, 2, 20000)],
    // rounded shingles in courses, each overlapping the one below it
    scale: [1024, 1024, (g, w, h) => {
      const r = rand(54), c = 6, s = w / c, rows = 12, rh = h / rows;
      g.fillStyle = '#4c3024';
      g.fillRect(0, 0, w, h);
      for (let j = -1; j <= rows; j++) for (let i = -1; i <= c; i++) {
        const x = (i + (((j % 2) + 2) % 2 ? 0.5 : 0)) * s, y = h - (rows - j) * rh, k = 0.86 + 0.26 * hash((((j + rows) % rows) * 31 + ((i + c) % c)) * 1.0);
        // (from the top course down: the lower edge of each lies on the next)
        const p = new Path2D();
        p.moveTo(x + 2, y - rh);
        p.lineTo(x + 2, y - rh * 0.1);
        p.bezierCurveTo(x + 2, y + rh * 0.45, x + s * 0.3, y + rh * 0.92, x + s / 2, y + rh);
        p.bezierCurveTo(x + s * 0.7, y + rh * 0.92, x + s - 2, y + rh * 0.45, x + s - 2, y - rh * 0.1);
        p.lineTo(x + s - 2, y - rh);
        p.closePath();
        g.globalCompositeOperation = 'destination-over';
        void p;
        g.globalCompositeOperation = 'source-over';
        SC.push({ p, x, y, k });
      }
      for (const q of SC.splice(0).reverse()) {
        const f = g.createLinearGradient(0, q.y - rh * 0.2, 0, q.y + rh);
        f.addColorStop(0, `rgb(${66 * q.k},${49 * q.k},${42 * q.k})`);
        f.addColorStop(0.45, `rgb(${112 * q.k},${84 * q.k},${72 * q.k})`);
        f.addColorStop(1, `rgb(${142 * q.k},${108 * q.k},${94 * q.k})`);
        g.fillStyle = f;
        g.fill(q.p);
        g.strokeStyle = 'rgba(36,20,13,0.85)';
        g.lineWidth = 3.4;
        g.stroke(q.p);
        g.strokeStyle = 'rgba(214,160,132,0.35)';
        g.lineWidth = 1.4;
        g.save();
        g.translate(0, -3.5);
        g.stroke(q.p);
        g.restore();
      }
      void r;
    }],
    scallop: [128, 64, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      g.fillStyle = '#7a4f3c';
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(w, 0);
      g.bezierCurveTo(w, h * 0.8, w * 0.75, h, w / 2, h);
      g.bezierCurveTo(w * 0.25, h, 0, h * 0.8, 0, 0);
      g.fill();
    }],
    weather: [512, 512, (g, w, h) => {
      const r = rand(55);
      g.fillStyle = '#3a332f';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 260; i++) {
        const x = r() * w, y = r() * h;
        g.fillStyle = r() < 0.4 ? `rgba(150,140,130,${0.05 + r() * 0.12})` : `rgba(12,9,8,${0.06 + r() * 0.14})`;
        g.fillRect(x, y, 3 + r() * 9, 14 + r() * 70);
      }
      for (let i = 0; i < 3; i++) ((g.fillStyle = 'rgba(8,6,5,0.8)'), g.fillRect((i * w) / 2, 0, 3, h));
    }],
    // panes that hold the sky
    blue: [512, 512, (g, w) => {
      const c = w / 3, r = rand(56);
      for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) {
        const k = 0.86 + r() * 0.24, f = g.createLinearGradient(0, j * c, c * 0.4, (j + 1) * c);
        f.addColorStop(0, `rgb(${40 * k},${70 * k},${104 * k})`);
        f.addColorStop(1, `rgb(${22 * k},${42 * k},${70 * k})`);
        g.fillStyle = f;
        g.fillRect(i * c, j * c, c, c);
        g.fillStyle = 'rgba(8,16,26,0.85)';
        g.fillRect(i * c, j * c, c, 3);
      }
    }],
    clock: [512, 512, (g, w) => {
      const c = w / 2, face = '#d8d0b4';
      g.fillStyle = '#17181a';
      g.fillRect(0, 0, w, w);
      for (const [x, y] of [[0.09, 0.09], [0.91, 0.09], [0.09, 0.91], [0.91, 0.91]]) {
        g.strokeStyle = '#6d675a';
        g.lineWidth = 5;
        for (const q of [12, 26]) (g.beginPath(), g.arc(x * w, y * w, q, 0, 7), g.stroke());
      }
      g.fillStyle = '#2a2a2a';
      g.beginPath();
      g.arc(c, c, 236, 0, 7);
      g.fill();
      g.strokeStyle = face;
      g.lineWidth = 7;
      for (const q of [226, 142]) (g.beginPath(), g.arc(c, c, q, 0, 7), g.stroke());
      g.fillStyle = face;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = '700 62px "Times New Roman", serif';
      ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((s, i) => {
        g.save();
        g.translate(c, c);
        g.rotate((i / 12) * 6.2832);
        g.fillText(s, 0, -183);
        g.restore();
      });
      for (let i = 0; i < 60; i++) {
        g.save();
        g.translate(c, c);
        g.rotate((i / 60) * 6.2832);
        g.fillRect(-2, -224, 4, i % 5 ? 8 : 16);
        g.restore();
      }
      for (const [a, l, q] of [[(2.32 / 12) * 6.2832, 104, 13], [(19 / 60) * 6.2832, 168, 8]]) {
        g.save();
        g.translate(c, c);
        g.rotate(a);
        g.fillRect(-q / 2, -l, q, l + 26);
        g.restore();
      }
      g.beginPath();
      g.arc(c, c, 15, 0, 7);
      g.fill();
    }],
    cafe: [1024, 128, (g, w, h) => {
      g.fillStyle = '#17181a';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#efece4';
      g.textBaseline = 'middle';
      g.font = '700 92px "Pretendard", "Noto Sans KR", sans-serif';
      g.fillText('새벽커피', 20, h / 2 + 4);
      g.font = '800 78px "Pretendard", Arial, sans-serif';
      g.fillText('SAEBYEOK COFFEE', 400, h / 2 + 4, 600);
    }],
    lamp: [16, 32, (g, w, h) => ((g.fillStyle = '#f4e6c4'), g.fillRect(0, 0, w, h))],
  }, {
    soil: { pict: 'soil', rough: 1, snow: true },
    mirror: { pict: 'pathway', color: 0x6d675c, rough: 0.11, metal: 0.05, env: 0.5, bias: -3 },
    ashlar: { pict: 'ashlar', snow: true },
    cream: { pict: 'cream', color: 0xe2e0e0, snow: true },
    buff: { pict: 'buff', color: 0xd6d6dc, snow: true },
    scale: { pict: 'scale', rough: 0.5, metal: 0.3, env: 1 },
    scallop: { pict: 'scallop', rough: 0.55, metal: 0.3, cut: true, both: true },
    weather: { pict: 'weather', rough: 0.7, metal: 0.25, snow: true },
    blue: { pict: 'blue', rough: 0.08, metal: 0.08, env: 0.9, lit: 0.5 },
    clock: { pict: 'clock', rough: 0.6, lit: 0.8 },
    cafe: { pict: 'cafe', rough: 0.5, lit: 2 },
    lamp: { pict: 'lamp', lit: 2 },
    shop: { pict: 'panes', color: 0xf2ead8, rough: 0.08, metal: 0.15, env: 1.1, lit: 1.5 },
  });
}
const SC: { p: Path2D; x: number; y: number; k: number }[] = [];

export const PLACES: Place[] = [
  {
    id: 'gwh', x: 4510, z: -1575, show: 260,
    *build(K, M) {
      pictures(M);
      yield* round(K);
      yield* tunnel(K);
    },
    boxes: [
      ...Array.from({ length: 6 }, (_, i) => [4500.6 + (i % 2) * 0.2, -1540.2 - i * 3.35, -1.45, 0.86, 0.42, 0.72]).flat(),
      4524.6, -1589.2, 0, 1.3, 23.2, 0.26,
      4519.2, -1624.2, 0, 2.4, 1.3, 0.42,
    ],
  },
  {
    id: 'gwh-fronts', x: 4485, z: -1558, show: 1000,
    *build(K, M) {
      pictures(M);
      yield* scales(K);
      yield* clockhouse(K);
    },
  },
];
