// Street furniture of ordinary streets, as parts for render/streetset.ts (its texture layers,
// render/streettex.ts): post box, grit box, twin litter bin, bench, round planter, taxi stand,
// notice board, works hoarding, plastic barrier, no-parking stand. Local frame: +x along the
// street, +z towards the carriageway, so what people read or use faces -z, where they walk.
import type * as THREE from 'three';
import { KB } from './kit/mesh';
import { SL } from './streettex';

type V3 = [number, number, number];
type UV = [number, number, number, number]; // u0 v0 u1 v1, v from the picture's top

/** A picture on a face looking to -z (or +z with `out`). */
function face(k: KB, x0: number, y0: number, x1: number, y1: number, z: number, uv: UV, out = false) {
  const [a, b, c, d] = uv;
  if (out) k.plane([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], [0, 0, 1], [[a, d], [c, d], [c, b], [a, b]]);
  else k.plane([[x1, y0, z], [x0, y0, z], [x0, y1, z], [x1, y1, z]], [0, 0, -1], [[a, d], [c, d], [c, b], [a, b]]);
}
/** A box whose four sides and top all show one part of a layer. */
function skin(k: KB, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, [a, b, c, d]: UV, o: { front?: boolean; top?: boolean } = {}) {
  if (o.front !== false) face(k, x0, y0, x1, y1, z0, [a, b, c, d]);
  face(k, x0, y0, x1, y1, z1, [a, b, c, d], true);
  k.plane([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], [1, 0, 0], [[a, d], [c, d], [c, b], [a, b]]);
  k.plane([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0], [[a, d], [c, d], [c, b], [a, b]]);
  if (o.top !== false) k.plane([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], [0, 1, 0], [[a, d], [c, d], [c, b], [a, b]]);
}

export function mail(lod: number) {
  const k = new KB().s({ layer: SL.MAIL, mode: 1, ao: 1 });
  const plain: UV = [0.55, 0.3, 0.95, 0.95];
  k.s({ ao: 0.8 });
  skin(k, -0.19, 0, -0.15, 0.19, 0.12, 0.15, plain, { top: false });
  k.s({ ao: 1 });
  skin(k, -0.23, 0.12, -0.2, 0.23, 1.16, 0.2, plain, { front: false, top: false });
  face(k, -0.23, 0.12, 0.23, 1.16, -0.2, [0.01, 0.12, 0.49, 0.99]);
  // the arched head
  const n = lod === 0 ? 8 : 3, pt = (i: number): [number, number] => [-Math.cos((i / n) * Math.PI) * 0.2, 1.16 + Math.sin((i / n) * Math.PI) * 0.13];
  for (let i = 0; i < n; i++) {
    const [z0, y0] = pt(i), [z1, y1] = pt(i + 1), a = ((i + 0.5) / n) * Math.PI;
    k.plane([[-0.23, y1, z1], [0.23, y1, z1], [0.23, y0, z0], [-0.23, y0, z0]], [0, Math.sin(a), -Math.cos(a)], [[0.55, 0.4], [0.95, 0.4], [0.95, 0.3], [0.55, 0.3]]);
    for (const s of [-1, 1] as const) k.tri(...(s > 0 ? [0, 1, 2] : [0, 2, 1]).map((q) => k.v([[s * 0.23, 1.16, 0], [s * 0.23, y1, z1], [s * 0.23, y0, z0]][q] as V3, [s, 0, 0], [0.7, 0.5])) as [number, number, number]);
  }
  if (lod === 0) {
    k.s({ layer: SL.STEEL, mode: 0 }).box([-0.16, 0.92, -0.235], [0.16, 0.935, -0.2]);
    k.box([0.14, 0.42, -0.215], [0.17, 0.47, -0.2]);
  }
  return k.build();
}

export function grit() {
  const k = new KB().s({ layer: SL.GRIT, mode: 1, ao: 0.8 });
  const plain: UV = [0.05, 0.64, 0.95, 0.98];
  const L = 0.55, D = 0.34, H = 0.62;
  for (const s of [-1, 1]) k.s({ layer: SL.IRON, mode: 0, ao: 0.6 }).box([s * 0.42 - 0.05, 0, -D + 0.04], [s * 0.42 + 0.05, 0.07, D - 0.04]);
  k.s({ layer: SL.GRIT, mode: 1, ao: 1 });
  skin(k, -L, 0.07, -D, L, H, D, plain, { front: false, top: false });
  face(k, -L, 0.07, L, H, -D, [0, 0.02, 1, 0.62]);
  // the lid slopes to the front, its rim over the walls
  const e = 0.03, y0 = H + 0.06, y1 = H + 0.24;
  k.plane([[-L - e, y1, D + e], [L + e, y1, D + e], [L + e, y0, -D - e], [-L - e, y0, -D - e]], [0, 0.97, -0.25], [[0.05, 0.64], [0.95, 0.64], [0.95, 0.98], [0.05, 0.98]]);
  face(k, -L - e, H - 0.03, L + e, y0, -D - e, [0.05, 0.7, 0.95, 0.76]);
  face(k, -L - e, H - 0.03, L + e, y1, D + e, [0.05, 0.7, 0.95, 0.9], true);
  for (const s of [-1, 1]) {
    const x = s * (L + e), p: V3[] = [[x, H - 0.03, D + e], [x, H - 0.03, -D - e], [x, y0, -D - e], [x, y1, D + e]];
    k.plane(s > 0 ? p : [p[1], p[0], p[3], p[2]], [s, 0, 0], s > 0 ? [[0.1, 0.95], [0.6, 0.95], [0.6, 0.85], [0.1, 0.7]] : [[0.6, 0.95], [0.1, 0.95], [0.1, 0.7], [0.6, 0.85]]);
  }
  return k.build();
}

export function bins(lod: number) {
  const k = new KB().s({ layer: SL.IRON, mode: 0, ao: 0.6 }).box([-0.44, 0, -0.19], [0.44, 0.06, 0.19]);
  k.s({ layer: SL.STEEL, ao: 1 }).box([-0.47, 0.06, -0.22], [0.47, 1.06, 0.22], { skip: 'z', aoBottom: 0.75 });
  k.s({ layer: SL.BINS, mode: 1 });
  face(k, -0.47, 0.06, 0.47, 1.06, -0.22, [0, 0, 1, 1]);
  // a rain hood over both mouths
  k.s({ layer: SL.STEEL, mode: 0 }).box([-0.5, 1.06, -0.3], [0.5, 1.09, 0.25]);
  if (lod === 0) {
    k.box([-0.006, 0.06, -0.226], [0.006, 1.06, -0.22]);
    for (const x of [-0.08, 0.4]) k.box([x, 0.34, -0.235], [x + 0.025, 0.44, -0.22]);
  }
  return k.build();
}

/** A bench with a back: hardwood slats on two cast legs, 1.6 m, its back to the carriageway. */
export function seat(lod: number) {
  const k = new KB();
  const L = 0.8;
  k.s({ layer: SL.IRON, mode: 0, ao: 0.85 });
  for (const s of [-1, 1]) {
    const x = s * 0.62;
    k.tube([[x, 0, -0.24], [x, 0.4, -0.2], [x, 0.42, 0.14], [x, 0.86, 0.27]], 0.022, lod === 0 ? 6 : 3);
    k.tube([[x, 0.42, 0.14], [x, 0, 0.27]], 0.022, lod === 0 ? 6 : 3);
    if (lod === 0) k.tube([[x, 0.41, -0.2], [x, 0.62, -0.22], [x, 0.64, 0.19]], 0.016, 5);
  }
  k.s({ layer: SL.TIMBER, ao: 1 });
  const seats = lod === 0 ? 4 : 1, w = lod === 0 ? 0.082 : 0.38;
  for (let i = 0; i < seats; i++) k.box([-L, 0.435, -0.25 + i * 0.098], [L, 0.47, -0.25 + i * 0.098 + w]);
  if (lod === 0) for (let i = 0; i < 3; i++) k.at([0, 0.55 + i * 0.12, 0.185 + i * 0.035], 0, 0.28).box([-L, 0, -0.032], [L, 0.09, -0.004]).pop();
  else k.at([0, 0.55, 0.185], 0, 0.28).box([-L, 0, -0.03], [L, 0.35, -0.004]).pop();
  return k.build();
}

/** A round granite planter with bedding plants. */
export function tub(lod: number) {
  const k = new KB().s({ layer: SL.GRANITE, mode: 0, ao: 1 });
  const n = lod === 0 ? 20 : 9;
  k.lathe([0, 0, 0], [[0.4, 0], [0.44, 0.05], [0.56, 0.42], [0.6, 0.44], [0.6, 0.54], [0.5, 0.54], [0.49, 0.46]], n);
  k.s({ layer: SL.SOIL }).disc([0, 0.47, 0], 0.5, n, 1);
  k.s({ layer: SL.BLOOM, mode: 1 });
  const m = lod === 0 ? 9 : 4;
  for (let i = 0; i < m; i++) {
    const a = i * 2.4, r = i < 3 ? 0.08 : 0.3, x = Math.cos(a) * r, z = Math.sin(a) * r, b = a + 1.2, w = lod === 0 ? 0.24 : 0.34, h = 0.36 + 0.07 * Math.sin(i * 1.9);
    const dx = Math.cos(b) * w, dz = Math.sin(b) * w, u = ((i * 0.31) % 1) * 0.5;
    const p: V3[] = [[x - dx, 0.45, z - dz], [x + dx, 0.45, z + dz], [x + dx, 0.45 + h, z + dz], [x - dx, 0.45 + h, z - dz]];
    // (lit from above on both faces, or the far one is black)
    k.plane(p, [0, 1, 0], [[u, 1], [u + 0.5, 1], [u + 0.5, 0.18], [u, 0.18]]);
    k.plane([p[1], p[0], p[3], p[2]], [0, 1, 0], [[u + 0.5, 1], [u, 1], [u, 0.18], [u + 0.5, 0.18]]);
  }
  return k.build();
}

export function taxi(lod: number) {
  const k = new KB().s({ layer: SL.STEEL, mode: 0, ao: 1 });
  k.cyl([0, 0, 0], 0.045, 0.045, 2.75, lod === 0 ? 12 : 6, { caps: 2 });
  k.s({ layer: SL.IRON }).cyl([0, 0, 0], 0.17, 0.15, 0.07, lod === 0 ? 14 : 7, { caps: 2 });
  k.box([-0.36, 2.2, -0.08], [0.36, 2.58, 0.08], { skip: 'zZ' });
  k.box([-0.22, 1.12, -0.055], [0.22, 1.66, 0.055], { skip: 'zZ' });
  k.s({ layer: SL.TAXI, mode: 1 });
  for (const out of [false, true]) {
    face(k, -0.36, 2.2, 0.36, 2.58, out ? 0.081 : -0.081, [0, 0.005, 1, 0.495], out);
    face(k, -0.22, 1.12, 0.22, 1.66, out ? 0.056 : -0.056, [0, 0.505, 1, 0.995], out);
  }
  return k.build();
}

export function notice(lod: number) {
  const k = new KB().s({ layer: SL.STEEL, mode: 0, ao: 1 });
  for (const x of [-0.86, 0.86]) k.cyl([x, 0, 0], 0.035, 0.035, 2.05, lod === 0 ? 10 : 5, { caps: 2 });
  k.s({ layer: SL.IRON }).box([-0.83, 0.82, -0.05], [0.83, 1.98, 0.05], { skip: 'z' });
  k.box([-0.95, 2.0, -0.2], [0.95, 2.04, 0.14]);
  k.s({ layer: SL.NOTICE, mode: 1 });
  face(k, -0.83, 0.82, 0.83, 1.98, -0.051, [0, 0, 1, 1]);
  return k.build();
}

/** One 2.4 m sheet of a building site's hoarding, seen from both sides, with its brace inside. */
export function hoard(lod: number) {
  const k = new KB().s({ layer: SL.HOARD, mode: 1, ao: 1 });
  face(k, -1.2, 0, 1.2, 2.4, -0.02, [0, 0, 1, 1]);
  face(k, -1.2, 0, 1.2, 2.4, 0.02, [0, 0, 1, 1], true);
  k.s({ layer: SL.STEEL, mode: 0 }).box([-1.21, 2.38, -0.035], [1.21, 2.43, 0.035]);
  for (const x of lod === 0 ? [-1.2, 1.2] : [-1.2]) k.box([x - 0.025, 0, -0.03], [x + 0.025, 2.4, 0.03], { skip: 'yY' });
  return k.build();
}

/** A moulded barrier on two splayed feet, 1.2 m (the yellow ones round small works). */
export function barrier(lod: number) {
  const k = new KB().s({ layer: SL.BARRIER, mode: 1, ao: 1 });
  const plain: UV = [0.02, 0.55, 0.9, 0.98];
  skin(k, -0.6, 0.52, -0.035, 0.6, 0.88, 0.035, plain, { front: false });
  face(k, -0.6, 0.52, 0.6, 0.88, -0.035, [0, 0, 1, 0.5]);
  face(k, -0.6, 0.52, 0.6, 0.88, 0.0355, [0, 0, 1, 0.5], true);
  const n = lod === 0 ? 6 : 3;
  for (const s of [-1, 1])
    for (const d of [-1, 1]) k.tube([[s * 0.42, 0.56, 0], [s * (0.42 + 0.04 * d), 0.3, d * 0.1], [s * 0.42 + 0.05 * d, 0, d * 0.26]], 0.035, n);
  for (const s of [-1, 1]) skin(k, s * 0.42 - 0.06, 0, -0.3, s * 0.42 + 0.06, 0.05, 0.3, plain);
  return k.build();
}

/** A no-parking stand: a plate on a water-filled cone foot. */
export function nopark(lod: number) {
  const k = new KB().s({ layer: SL.NOPARK, mode: 1, ao: 1 });
  const plain: UV = [0.05, 0.55, 0.95, 0.98], n = lod === 0 ? 12 : 6;
  skin(k, -0.23, 0, -0.23, 0.23, 0.07, 0.23, plain);
  k.cyl([0, 0.07, 0], 0.2, 0.05, 0.36, n, { caps: 0, uRep: 1, v0: 0.95, v1: 0.55 });
  k.cyl([0, 0.43, 0], 0.028, 0.028, 0.14, lod === 0 ? 8 : 4, { caps: 0, uRep: 1, v0: 0.8, v1: 0.6 });
  skin(k, -0.16, 0.55, -0.022, 0.16, 1.0, 0.022, plain, { front: false });
  // (its lettering runs down the plate, as on the ones in the photographs)
  for (const s of [-1, 1] as const) {
    const p: V3[] = s < 0 ? [[0.16, 0.55, -0.023], [-0.16, 0.55, -0.023], [-0.16, 1.0, -0.023], [0.16, 1.0, -0.023]] : [[-0.16, 0.55, 0.023], [0.16, 0.55, 0.023], [0.16, 1.0, 0.023], [-0.16, 1.0, 0.023]];
    k.plane(p, [0, 0, s], [[1, 0.49], [1, 0.01], [0, 0.01], [0, 0.49]]);
  }
  return k.build();
}

/** What hangs in a roadside bus shelter (render/streetkit.ts `shelter`, whose frame this follows):
 * posters in its light box (mode 13: a lit film, which of the three in the instance's layer
 * shift), the arrivals display, the name board, the routes sheet on the glass. +z: the lanes. */
export function shelterFit() {
  const k = new KB().s({ layer: SL.POSTER, mode: 13, ao: 1 });
  const z = -0.03, h = 0.56;
  for (const [x, s] of [[3.438, -1], [3.602, 1]] as const)
    for (const up of [0, 1]) {
      k.s({ layer: SL.POSTER + 1 - up });
      const y0 = 0.29 + up * 0.86, y1 = y0 + 0.86, a = z + s * h, b = z - s * h;
      k.plane([[x, y0, a], [x, y0, b], [x, y1, b], [x, y1, a]], [s, 0, 0], [[0, 1], [1, 1], [1, 0], [0, 0]]);
    }
  k.s({ layer: SL.BIT, mode: 3 });
  face(k, -2.29, 2.22, -0.91, 2.54, 0.732, [0, 0, 1, 0.5]);
  face(k, -2.29, 2.22, -0.91, 2.54, 0.868, [0, 0, 1, 0.5], true);
  face(k, -3.4, 2.8, -1.8, 3.19, -0.6, [0, 0.5, 1, 1]);
  face(k, -3.4, 2.8, -1.8, 3.19, -0.5, [0, 0.5, 1, 1], true);
  k.s({ layer: SL.ROUTES, mode: 1 });
  face(k, 1.55, 0.95, 2.45, 1.95, -0.735, [0, 0, 1, 1], true);
  face(k, 1.55, 0.95, 2.45, 1.95, -0.765, [0, 0, 1, 1]);
  return k.build();
}
/** The sheet on a stop's pole (streetkit `stopPole`), both faces. */
export function stopSheet() {
  const k = new KB().s({ layer: SL.ROUTES, mode: 1, ao: 1 });
  face(k, -0.31, 1.75, 0.31, 2.65, 0.088, [0, 0, 1, 1], true);
  face(k, -0.31, 1.75, 0.31, 2.65, 0.032, [0, 0, 1, 1]);
  return k.build();
}

export type StreetPart = (lod: number) => THREE.BufferGeometry;
