// What stands before the shops: menu boards, back-lit menu panels, cloth banners, clothes rails,
// goods stands, crates of produce, potted olives, stacked bottle crates and air-filled signs.
//
// The trade decides (SETS: for each kind of trade the stands it puts out and how often), from the
// photographs of 어울마당로 and its side streets (docs (117)); so every shopping street of the city
// is dressed by the same table and nothing here names a street. A stand goes on the half of the
// front its door is not in (play/walkin.ts draws the door's side from the same number), clear of
// the lanes, walls, cars and furniture (contact_at); the tall ones a step out from the wall where
// the pavement or the pedestrian street leaves the room. Goods and boards are taken in when the
// shop shuts and the panels are lit while it is open.
//
// Drawn as render/alleyprops.ts: the kit's instanced layer with its own array texture
// (render/frontagetex.ts), so no new program. Worked out near the camera, about 1 ms a frame. To
// the player they are things to bump into or step onto (play/climb.ts). 높음·최상; `?nofront`: off.

import * as THREE from 'three';
import type { Game } from '../wasm/kta_wasm';
import { polySurface, type Climb, type Surface } from '../play/climb';
import { KB } from './kit/mesh';
import { KitLayer, STRIDE, type PartType } from './kit/layer';
import { frontEnd } from './kit/alley';
import { FL, startFrontageTexture } from './frontagetex';

type V3 = [number, number, number];
const CELL = 48;

// ---------------------------------------------------------------------------------------------
// Parts. Local frame: +x along the wall, +y up, +z towards the street; the origin on the ground
// under the part's middle.

const UP = (half: number): [number, number][] => [[half * 0.5, 0], [half * 0.5 + 0.5, 0], [half * 0.5 + 0.5, 1], [half * 0.5, 1]];

/** A-frame menu board, 0.56 x 1.0 m; parts 1-8 the faces. */
function board() {
  const k = new KB(), H = 1.0, a = 0.17, w = 0.28;
  k.s({ layer: FL.WOOD, mode: 0, part: 0, ao: 1 });
  for (const s of [1, -1]) {
    k.at([0, 0, s * 0.19], 0, -s * a, 0);
    for (const x of [-w, w]) k.box([x - 0.02, 0, -0.014], [x + 0.02, H, 0.014], { aoBottom: 0.6 });
    k.box([-w, H - 0.05, -0.014], [w, H - 0.01, 0.014]).box([-w, 0.1, -0.014], [w, 0.14, 0.014], { aoBottom: 0.8 });
    k.pop();
  }
  for (let q = 0; q < 8; q++) {
    k.s({ layer: FL.BOARD + (q >> 1), mode: 1, part: q + 1 });
    for (const s of [1, -1]) {
      k.at([0, 0, s * 0.19], s > 0 ? 0 : Math.PI, -a, 0);
      k.plane([[-w + 0.02, 0.14, 0.006], [w - 0.02, 0.14, 0.006], [w - 0.02, H - 0.05, 0.006], [-w + 0.02, H - 0.05, 0.006]], [0, 0, 1], UP(q & 1));
      k.pop();
    }
  }
  return k.build();
}

/** Back-lit menu panel on a weighted foot, 0.62 x 1.5 m; parts 1-6 the films (lit: size z). */
function led() {
  const k = new KB();
  k.s({ layer: FL.METAL, mode: 0, part: 0, ao: 1 });
  k.box([-0.33, 0, -0.2], [0.33, 0.035, 0.2], { aoBottom: 0.7 });
  for (const x of [-0.2, 0.2]) k.box([x - 0.02, 0.035, -0.02], [x + 0.02, 0.3, 0.02], { aoBottom: 0.8 });
  // the frame's lip stands over the film
  k.box([-0.32, 0.28, -0.045], [0.32, 1.52, 0.045], { skip: 'Zz' });
  for (const s of [1, -1]) {
    k.at([0, 0, 0], s > 0 ? 0 : Math.PI);
    k.box([-0.32, 0.28, 0.03], [-0.29, 1.52, 0.05]).box([0.29, 0.28, 0.03], [0.32, 1.52, 0.05]);
    k.box([-0.29, 0.28, 0.03], [0.29, 0.31, 0.05]).box([-0.29, 1.49, 0.03], [0.29, 1.52, 0.05]);
    k.pop();
  }
  for (let q = 0; q < 6; q++) {
    k.s({ layer: FL.LED + (q >> 1), mode: 3, part: q + 1 });
    for (const s of [1, -1]) {
      k.at([0, 0, 0], s > 0 ? 0 : Math.PI);
      k.plane([[-0.29, 0.31, 0.038], [0.29, 0.31, 0.038], [0.29, 1.49, 0.038], [-0.29, 1.49, 0.038]], [0, 0, 1], UP(q & 1));
      k.pop();
    }
  }
  return k.build();
}

/** Cloth banner on a sprung stand, 0.6 x 1.7 m; parts 1-6 the cloths. */
function banner() {
  const k = new KB();
  k.s({ layer: FL.METAL, mode: 0, part: 0, ao: 1 });
  k.box([-0.05, 0, -0.24], [0.05, 0.03, 0.24], { aoBottom: 0.7 }).box([-0.3, 0, -0.03], [0.3, 0.03, 0.03], { aoBottom: 0.7 });
  k.cyl([0, 0.03, -0.05], 0.012, 0.01, 1.74, 6, { caps: 0 });
  k.box([-0.31, 0.1, -0.008], [0.31, 0.12, 0.008]).box([-0.31, 1.78, -0.012], [0.31, 1.8, 0.004]);
  for (let q = 0; q < 6; q++) {
    k.s({ layer: FL.BANNER + (q >> 1), mode: 1, part: q + 1 });
    // bellied a little by its weight and the wind
    const n = 6, u0 = (q & 1) * 0.5;
    for (let i = 0; i < n; i++) {
      const t0 = i / n, t1 = (i + 1) / n;
      const z = (t: number) => 0.045 * Math.sin(Math.PI * t) + 0.012 * Math.sin(t * 9);
      const y0 = 0.12 + 1.66 * t0, y1 = 0.12 + 1.66 * t1;
      k.plane([[-0.3, y0, z(t0)], [0.3, y0, z(t0)], [0.3, y1, z(t1)], [-0.3, y1, z(t1)]], [0, 0, 1], [[u0, t0], [u0 + 0.5, t0], [u0 + 0.5, t1], [u0, t1]], true);
    }
  }
  return k.build();
}

/** Clothes rail on castors, 1.25 x 1.5 m, full of garments. */
function rack() {
  const k = new KB();
  k.s({ layer: FL.METAL, mode: 0, part: 0, ao: 1 });
  for (const s of [-1, 1]) {
    k.box([s * 0.62 - 0.014, 0.08, -0.014], [s * 0.62 + 0.014, 1.52, 0.014], { aoBottom: 0.7 });
    k.box([s * 0.62 - 0.014, 0.08, -0.24], [s * 0.62 + 0.014, 0.108, 0.24], { aoBottom: 0.7 });
    for (const z of [-0.22, 0.22]) k.cyl([s * 0.62, 0, z], 0.03, 0.03, 0.08, 7, { caps: 2 });
  }
  k.tube([[-0.62, 1.5, 0], [0.62, 1.5, 0]], 0.014, 6).box([-0.62, 0.09, -0.012], [0.62, 0.106, 0.012]);
  // the garments: the rail's front and back, three layers deep, and its ends
  k.s({ layer: FL.CLOTH, mode: 1 });
  for (const [z, u, y] of [[0.2, 0, 0], [0.1, 0.31, 0.02], [-0.1, 0.62, 0.015], [-0.2, 0.17, 0]] as const) {
    const s = Math.sign(z);
    k.at([0, 0, z], s > 0 ? 0 : Math.PI, 0.05);
    k.plane([[-0.58, 0.34 + y, 0], [0.58, 0.34 + y, 0], [0.58, 1.5 + y, 0], [-0.58, 1.5 + y, 0]], [0, 0, 1], [[u, 0], [u + 1, 0], [u + 1, 1], [u, 1]]);
    k.pop();
  }
  k.s({ layer: FL.SLEEVE });
  for (const s of [1, -1]) {
    k.at([s * 0.575, 0, 0], (s * Math.PI) / 2);
    k.plane([[-0.25, 0.42, 0], [0.25, 0.42, 0], [0.25, 1.52, 0], [-0.25, 1.52, 0]], [0, 0, 1], [[0, 0], [1, 0], [1, 1], [0, 1]]);
    k.pop();
  }
  return k.build();
}

/** Goods stand 0.95 m wide: part 1 three stepped shelves of boxes, part 2 a pegboard with small wares. */
function stand() {
  const k = new KB();
  for (let i = 0; i < 3; i++) {
    const y = 0.3 + i * 0.3, z = 0.2 - i * 0.16;
    k.s({ layer: FL.SHELF, mode: 0, part: 1, ao: 1 });
    k.box([-0.47, y - 0.02, z - 0.17], [0.47, y, z + 0.05], { aoBottom: 0.6 });
    k.box([-0.47, y - 0.02, z + 0.05], [0.47, y + 0.04, z + 0.058], { decal: 'Z', decalLayer: FL.SHELF, uv: [0, 0.38, 2, 0.68] });
    // two rows of boxes with their tops
    k.s({ layer: FL.GOODS, mode: 1 });
    const v = 0.25 * (i + 1);
    k.plane([[-0.46, y, z + 0.02], [0.46, y, z + 0.02], [0.46, y + 0.21, z + 0.02], [-0.46, y + 0.21, z + 0.02]], [0, 0, 1], [[0, v], [1, v], [1, v + 0.21], [0, v + 0.21]]);
    k.plane([[-0.46, y + 0.17, z + 0.02], [0.46, y + 0.17, z + 0.02], [0.46, y + 0.17, z - 0.14], [-0.46, y + 0.17, z - 0.14]], [0, 1, 0], [[0, v + 0.06], [1, v + 0.06], [1, v + 0.12], [0, v + 0.12]]);
  }
  k.s({ layer: FL.METAL, mode: 0, part: 1 });
  for (const s of [-1, 1]) k.box([s * 0.475 - 0.012, 0, -0.28], [s * 0.475 + 0.012, 1.0, -0.25], { aoBottom: 0.6 }).box([s * 0.475 - 0.012, 0, -0.28], [s * 0.475 + 0.012, 0.28, 0.24], { aoBottom: 0.6 });
  k.box([-0.47, 0.02, -0.28], [0.47, 1.0, -0.268], { aoBottom: 0.6 });
  k.s({ part: 2 });
  k.box([-0.5, 0, -0.2], [-0.46, 1.62, -0.16], { aoBottom: 0.7 }).box([0.46, 0, -0.2], [0.5, 1.62, -0.16], { aoBottom: 0.7 });
  k.box([-0.5, 0, -0.2], [0.5, 0.05, 0.2], { aoBottom: 0.7 });
  k.s({ layer: FL.SMALL, mode: 1 });
  k.plane([[-0.46, 0.5, -0.15], [0.46, 0.5, -0.15], [0.46, 1.6, -0.15], [-0.46, 1.6, -0.15]], [0, 0, 1], [[0, 0], [1, 0], [1, 1], [0, 1]], true);
  // the wares hang off the board on their hooks: the same picture again a hand out, cut to strips
  for (let i = 0; i < 9; i++) {
    const x = -0.46 + ((14 + i * 28 - 10) / 256) * 0.92, w = (20 / 256) * 0.92, u = (14 + i * 28 - 10) / 256;
    k.plane([[x, 0.9, -0.09], [x + w, 0.9, -0.09], [x + w, 1.58, -0.09], [x, 1.58, -0.09]], [0, 0, 1], [[u, 0.36], [u + 20 / 256, 0.36], [u + 20 / 256, 0.98], [u, 0.98]]);
  }
  // a bin of sale goods at its foot
  k.s({ layer: FL.SHELF, mode: 0 }).box([-0.44, 0.05, -0.14], [0.44, 0.42, 0.19], { skip: 'Y', aoBottom: 0.6 });
  k.s({ layer: FL.GOODS, mode: 1 });
  k.at([0, 0.38, 0.03], 0, 0.12).plane([[-0.42, 0, 0.15], [0.42, 0, 0.15], [0.42, 0.03, -0.15], [-0.42, 0.03, -0.15]], [0, 1, 0], [[0, 0.02], [1, 0.02], [1, 0.4], [0, 0.4]]).pop();
  return k.build();
}

/** Greengrocer's sloped stand, 1.25 m wide: six crates in two rows. */
function produce() {
  const k = new KB();
  k.s({ layer: FL.WOOD, mode: 0, part: 0, ao: 1 });
  for (const x of [-0.58, 0.58]) for (const [z, h] of [[-0.3, 0.72], [0.3, 0.42]] as const) k.box([x - 0.025, 0, z - 0.025], [x + 0.025, h, z + 0.025], { aoBottom: 0.6 });
  for (let r = 0; r < 2; r++)
    for (let c = 0; c < 3; c++) {
      const q = (c + r * 2) % 4;
      k.at([-0.42 + c * 0.42, 0.44 + r * 0.17, 0.18 - r * 0.33], 0, 0.42);
      k.s({ layer: FL.WOOD, mode: 0 });
      k.box([-0.2, 0, -0.16], [0.2, 0.14, 0.16], { skip: 'Y', aoBottom: 0.7 });
      k.s({ layer: FL.FRUIT, mode: 1 });
      const u = (q % 2) * 0.5, v = 0.5 - Math.floor(q / 2) * 0.5;
      // heaped: higher in the middle
      const P = (x: number, z: number): V3 => [x, 0.12 + (Math.abs(x) < 0.1 && Math.abs(z) < 0.1 ? 0.05 : 0), z];
      const xs = [-0.19, -0.07, 0.07, 0.19], zs = [0.15, 0.05, -0.05, -0.15];
      for (let i = 0; i < 3; i++)
        for (let j = 0; j < 3; j++) {
          const uv = (x: number, z: number): [number, number] => [u + 0.01 + ((x + 0.19) / 0.38) * 0.48, v + 0.01 + ((0.15 - z) / 0.3) * 0.48];
          k.plane([P(xs[i], zs[j]), P(xs[i + 1], zs[j]), P(xs[i + 1], zs[j + 1]), P(xs[i], zs[j + 1])], [0, 1, 0], [uv(xs[i], zs[j]), uv(xs[i + 1], zs[j]), uv(xs[i + 1], zs[j + 1]), uv(xs[i], zs[j + 1])]);
        }
      k.pop();
    }
  return k.build();
}

/** Potted olive or box, 1.35 m; part 1 a round pot, part 2 a square one, part 3 the leaves. */
function pot(lod: number) {
  const k = new KB(), seg = lod ? 8 : 16;
  k.s({ layer: FL.POT, mode: 0, part: 1, ao: 1 });
  k.lathe([0, 0, 0], [[0.15, 0], [0.19, 0.12], [0.22, 0.4], [0.225, 0.43], [0.195, 0.43], [0.19, 0.37]], seg);
  k.s({ layer: FL.SOIL }).disc([0, 0.38, 0], 0.195, seg, 1);
  k.s({ layer: FL.POT, part: 2 });
  k.box([-0.19, 0, -0.19], [0.19, 0.44, 0.19], { skip: 'Y', aoBottom: 0.7 });
  k.s({ layer: FL.SOIL }).plane([[-0.18, 0.4, 0.18], [0.18, 0.4, 0.18], [0.18, 0.4, -0.18], [-0.18, 0.4, -0.18]], [0, 1, 0], [[0, 0], [0.36, 0], [0.36, 0.36], [0, 0.36]]);
  k.s({ layer: FL.LEAF, mode: 1, part: 3 });
  const n = lod ? 2 : 4;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI, c = Math.cos(a) * 0.44, s = Math.sin(a) * 0.44;
    k.plane([[-c, 0.4, s], [c, 0.4, -s], [c, 1.36, -s], [-c, 1.36, s]], [0, 1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]]);
    // (the back with the same upward normal: a card facing away from the sun is not black)
    k.plane([[c, 0.4, -s], [-c, 0.4, s], [-c, 1.36, s], [c, 1.36, -s]], [0, 1, 0], [[1, 0], [0, 0], [0, 1], [1, 1]]);
  }
  return k.build();
}

/** Air-filled standing sign on its blower, 0.62 x 2.2 m; parts 1-4 the skins (lit: size z). */
function air(lod: number) {
  const k = new KB(), seg = lod ? 10 : 18;
  k.s({ layer: FL.METAL, mode: 0, part: 0, ao: 1 });
  k.box([-0.29, 0, -0.29], [0.29, 0.2, 0.29], { aoBottom: 0.6 });
  const prof: [number, number][] = [[0.25, 0.18], [0.3, 0.26], [0.31, 0.7], [0.3, 0.74], [0.31, 0.78], [0.31, 1.24], [0.3, 1.28], [0.31, 1.32], [0.31, 1.8], [0.29, 2.0], [0.2, 2.14], [0.02, 2.18]];
  for (let q = 0; q < 4; q++) {
    k.s({ layer: FL.AIR + (q >> 1), mode: 3, part: q + 1 });
    const u0 = (q & 1) * 0.5;
    for (let i = 0; i + 1 < prof.length; i++) {
      const [r0, y0] = prof[i], [r1, y1] = prof[i + 1];
      for (let j = 0; j < seg; j++) {
        // (a word faces the street and one the wall: u 0.25 and 0.75 of the half at +z and -z)
        const A = (t: number) => t * Math.PI * 2 - Math.PI;
        const P = (t: number, r: number, y: number): V3 => [Math.sin(A(t)) * r, y, -Math.cos(A(t)) * r];
        const t0 = j / seg, t1 = (j + 1) / seg;
        const N = (t: number): V3 => [Math.sin(A(t)), (r0 - r1) / Math.max(0.02, y1 - y0) * 0.6, -Math.cos(A(t))];
        const U = (t: number) => u0 + 0.5 * ((((t + 0.75) % 1) + 1) % 1);
        const uA = U(t0), uB = uA + 0.5 / seg;
        const vv = (y: number) => (y - 0.18) / 2.0;
        const a = k.v(P(t0, r0, y0), N(t0), [uA, vv(y0)]), b = k.v(P(t1, r0, y0), N(t1), [uB, vv(y0)]);
        const c = k.v(P(t1, r1, y1), N(t1), [uB, vv(y1)]), d = k.v(P(t0, r1, y1), N(t0), [uA, vv(y1)]);
        k.quad(a, b, c, d);
      }
    }
  }
  return k.build();
}

/** Bottle crates 0.38 x 0.3 x 0.3 m: parts 1-6, two stacks of three. */
function crates() {
  const k = new KB();
  for (let i = 0; i < 6; i++) {
    const x = i < 3 ? -0.2 : 0.2, y = (i % 3) * 0.3, t = ((i * 37) % 7) * 0.01 - 0.03;
    k.s({ layer: FL.CRATE, mode: 1, part: i + 1, ao: 1 });
    k.at([x + t, y, t * 0.6], t * 2);
    for (let f = 0; f < 4; f++) {
      const w = f % 2 ? 0.15 : 0.19, d = f % 2 ? 0.19 : 0.15;
      k.at([0, 0, 0], (f * Math.PI) / 2);
      k.plane([[-w, 0, d], [w, 0, d], [w, 0.295, d], [-w, 0.295, d]], [0, 0, 1], [[0, 0], [f % 2 ? 0.78 : 1, 0], [f % 2 ? 0.78 : 1, 1], [0, 1]]);
      k.pop();
    }
    k.plane([[-0.19, 0.26, 0.15], [0.19, 0.26, 0.15], [0.19, 0.26, -0.15], [-0.19, 0.26, -0.15]], [0, 1, 0], [[0.05, 0.14], [0.95, 0.14], [0.95, 0.42], [0.05, 0.42]]);
    k.pop();
  }
  return k.build();
}

/** Garments hung high at the shop's edge, a bar 1.2 m long under the awning: tee-shirts and dresses
 * facing the street and the shop, over the rails that stand below. Origin on the ground. */
function hang() {
  const k = new KB();
  k.s({ layer: FL.METAL, mode: 0, part: 0, ao: 1 });
  k.tube([[-0.62, 2.46, 0], [0.62, 2.46, 0]], 0.012, 6);
  for (const s of [-0.55, 0.55]) k.box([s - 0.006, 2.46, -0.006], [s + 0.006, 2.72, 0.006], { skip: 'yY' });
  k.s({ layer: FL.CLOTH, mode: 1 });
  for (const [z, u, lo] of [[0.05, 0.13, 1.62], [-0.05, 0.55, 1.7]] as const) {
    k.at([0, 0, z], z > 0 ? 0 : Math.PI, 0.03);
    k.plane([[-0.58, lo, 0], [0.58, lo, 0], [0.58, 2.46, 0], [-0.58, 2.46, 0]], [0, 0, 1], [[u, 0.2], [u + 1, 0.2], [u + 1, 1], [u, 1]]);
    k.pop();
  }
  return k.build();
}

/** An oil-drum table with a fire in its lid and three or four round plastic stools (골목 포차). */
function drum() {
  const k = new KB();
  k.s({ layer: FL.METAL, mode: 0, part: 0, ao: 1 });
  k.lathe([0, 0, 0], [[0.27, 0], [0.285, 0.02], [0.28, 0.23], [0.292, 0.245], [0.28, 0.26], [0.28, 0.46], [0.292, 0.475], [0.28, 0.49], [0.285, 0.7]], 20);
  k.lathe([0, 0, 0], [[0.4, 0.7], [0.405, 0.73], [0.15, 0.735]], 24);
  k.lathe([0, 0, 0], [[0.15, 0.735], [0.14, 0.69], [0.001, 0.68]], 16);
  for (let i = -3; i <= 3; i++) k.box([i * 0.04 - 0.004, 0.735, -Math.sqrt(0.0225 - (i * 0.04) ** 2)], [i * 0.04 + 0.004, 0.743, Math.sqrt(0.0225 - (i * 0.04) ** 2)]);
  // on it: a kettle's worth of side dishes, a bottle and glasses
  for (const [x, z, r] of [[0.27, 0.1, 0.055], [-0.24, 0.16, 0.05], [0.05, -0.29, 0.055]] as const) k.lathe([x, 0.735, z], [[r * 0.6, 0], [r, 0.03], [r * 0.9, 0.028], [r * 0.5, 0.01], [0.001, 0.01]], 10);
  k.s({ layer: FL.POT });
  k.lathe([-0.22, 0.735, -0.12], [[0.03, 0], [0.031, 0.13], [0.012, 0.18], [0.012, 0.215], [0.001, 0.216]], 9);
  // the stools, 0.42 m: parts 1 all round, 2 the fourth
  for (const [i, a] of [0.5, 2.5, 4.4, 5.6].entries()) {
    k.s({ layer: FL.POT, part: i < 3 ? 0 : 1 });
    k.lathe([Math.cos(a) * 0.62, 0, Math.sin(a) * 0.62], [[0.165, 0], [0.16, 0.02], [0.125, 0.36], [0.15, 0.4], [0.145, 0.425], [0.001, 0.425]], 14);
  }
  return k.build();
}

/** A long folding table before a beer house, 1.2 x 0.6 m, laid with mugs and dried fish (part 1),
 * and four round plastic stools about it (part 2, tinted), as in 노가리골목. */
function table() {
  const k = new KB();
  k.s({ layer: FL.SHELF, mode: 0, part: 1, ao: 1 });
  k.box([-0.6, 0.7, -0.3], [0.6, 0.725, 0.3], { aoBottom: 0.7 });
  k.s({ layer: FL.METAL });
  for (const x of [-0.48, 0.48]) {
    for (const s of [1, -1]) k.at([x, 0.35, 0], 0, s * 0.62, 0).box([-0.011, -0.43, -0.011], [0.011, 0.43, 0.011], { aoBottom: 0.7 }).pop();
    k.box([x - 0.012, 0.67, -0.27], [x + 0.012, 0.7, 0.27]);
  }
  k.s({ layer: FL.POT });
  for (const [x, z] of [[-0.36, 0.12], [-0.3, -0.14], [0.2, 0.15], [0.42, -0.1]] as const) k.lathe([x, 0.725, z], [[0.034, 0], [0.04, 0.12], [0.036, 0.122], [0.034, 0.1], [0.001, 0.1]], 10);
  k.lathe([0.02, 0.725, -0.03], [[0.07, 0], [0.12, 0.018], [0.11, 0.02], [0.001, 0.012]], 14);
  k.s({ layer: FL.WOOD });
  for (let i = 0; i < 4; i++) k.at([0.02, 0.744, -0.03 + (i - 1.5) * 0.035], 0.3 * (i - 1.5)).box([-0.08, 0, -0.012], [0.08, 0.012, 0.012]).pop();
  k.s({ layer: FL.POT, part: 2 });
  for (const [x, z] of STOOLS.TABLE) k.lathe([x, 0, z], [[0.165, 0], [0.16, 0.02], [0.125, 0.36], [0.15, 0.4], [0.145, 0.425], [0.001, 0.425]], 14);
  return k.build();
}

/** A round white steel table and two folding chairs before a cafe (연남동). */
function bistro() {
  const k = new KB();
  k.s({ layer: FL.SHELF, mode: 0, part: 0, ao: 1 });
  k.lathe([0, 0, 0], [[0.29, 0.69], [0.3, 0.705], [0.295, 0.715], [0.001, 0.716]], 22);
  k.lathe([0, 0, 0], [[0.18, 0], [0.17, 0.02], [0.024, 0.04], [0.02, 0.69]], 14);
  k.s({ layer: FL.POT });
  k.lathe([0.1, 0.716, 0.05], [[0.028, 0], [0.036, 0.085], [0.031, 0.087], [0.001, 0.07]], 10);
  k.lathe([-0.13, 0.716, -0.06], [[0.05, 0], [0.075, 0.012], [0.001, 0.008]], 12);
  for (const [x, z] of STOOLS.BISTRO) {
    k.s({ layer: FL.SHELF });
    k.at([x, 0, z], x > 0 ? -Math.PI / 2 : Math.PI / 2);
    for (let i = 0; i < 5; i++) k.box([-0.19, 0.44, -0.17 + i * 0.076], [0.19, 0.456, -0.115 + i * 0.076]);
    for (const s of [-0.19, 0.19]) {
      k.at([s, 0.43, 0], 0, 0.42, 0).box([-0.01, -0.47, -0.01], [0.01, 0.02, 0.01], { aoBottom: 0.7 }).pop();
      k.at([s, 0.43, 0], 0, -0.36, 0).box([-0.01, -0.46, -0.01], [0.01, 0.42, 0.01], { aoBottom: 0.7 }).pop();
    }
    for (const y of [0.66, 0.74]) k.box([-0.19, y, -0.155 - (y - 0.62) * 0.3], [0.19, y + 0.05, -0.14 - (y - 0.62) * 0.3]);
    k.pop();
  }
  return k.build();
}

/** Cartons before a workshop: part 1 a pile of five, part 2 a hand truck with three more on it. */
function boxes() {
  const k = new KB();
  const carton = (x: number, y: number, z: number, w: number, h: number, d: number, yaw: number, q: number) => {
    k.at([x, y, z], yaw);
    for (let f = 0; f < 4; f++) {
      const a = f % 2 ? d / 2 : w / 2, b = f % 2 ? w / 2 : d / 2, u = ((q + f) & 1) * 0.5;
      k.at([0, 0, 0], (f * Math.PI) / 2);
      k.plane([[-a, 0, b], [a, 0, b], [a, h, b], [-a, h, b]], [0, 0, 1], [[u + 0.004, 0.504], [u + 0.496, 0.504], [u + 0.496, 0.996], [u + 0.004, 0.996]]);
      k.pop();
    }
    const u = (q & 1) * 0.5;
    k.plane([[-w / 2, h, d / 2], [w / 2, h, d / 2], [w / 2, h, -d / 2], [-w / 2, h, -d / 2]], [0, 1, 0], [[u + 0.004, 0.004], [u + 0.496, 0.004], [u + 0.496, 0.496], [u + 0.004, 0.496]]);
    k.pop();
  };
  k.s({ layer: FL.CARTON, mode: 1, part: 1, ao: 1 });
  carton(-0.26, 0, 0, 0.46, 0.34, 0.34, 0.05, 0);
  carton(-0.24, 0.34, 0.01, 0.42, 0.3, 0.32, -0.12, 1);
  carton(0.26, 0, -0.02, 0.4, 0.42, 0.36, -0.07, 1);
  carton(0.24, 0.42, 0, 0.36, 0.24, 0.3, 0.2, 0);
  carton(-0.22, 0.64, 0, 0.34, 0.2, 0.26, 0.3, 0);
  k.s({ part: 2 });
  for (let i = 0; i < 3; i++) carton(0.01 * i, 0.07 + i * 0.31, 0.06, 0.42, 0.305, 0.32, 0.04 * (i - 1), i);
  k.s({ layer: FL.CRATE, mode: 0 });
  for (const s of [-0.17, 0.17]) {
    k.tube([[s, 0.05, -0.14], [s, 1.02, -0.2], [s, 1.12, -0.3]], 0.014, 7);
    k.at([s * 1.25, 0.1, -0.17], Math.PI / 2).tube([[0, 0, -0.025], [0, 0, 0.025]], 0.1, 14).pop();
  }
  for (const y of [0.35, 0.7, 1.0]) k.box([-0.17, y, -0.19], [0.17, y + 0.02, -0.17]);
  k.box([-0.2, 0.04, -0.14], [0.2, 0.055, 0.2], { aoBottom: 0.6 });
  return k.build();
}

/** A pallet of printing paper, 1.0 x 0.7 m: part 1 the pallet and a low stack, part 2 a high one. */
function reams() {
  const k = new KB();
  k.s({ layer: FL.WOOD, mode: 0, part: 0, ao: 1 });
  for (const z of [-0.3, 0, 0.3]) k.box([-0.5, 0, z - 0.04], [0.5, 0.09, z + 0.04], { aoBottom: 0.6 });
  for (let i = 0; i < 6; i++) k.box([-0.5 + i * 0.176, 0.09, -0.35], [-0.38 + i * 0.176, 0.11, 0.35]);
  for (const [part, x0, x1, h] of [[1, -0.46, 0.0, 0.5], [2, -0.46, 0.0, 0.88], [1, 0.02, 0.47, 0.38], [2, 0.02, 0.47, 0.63]] as const) {
    k.s({ layer: FL.REAM, mode: 1, part });
    const w = (x1 - x0) / 2, d = 0.32;
    for (let f = 0; f < 4; f++) {
      const a = f % 2 ? d : w, b = f % 2 ? w : d;
      k.at([(x0 + x1) / 2, 0.11, 0], (f * Math.PI) / 2);
      k.plane([[-a, 0, b], [a, 0, b], [a, h, b], [-a, h, b]], [0, 0, 1], [[f * 0.13, 0], [f * 0.13 + a * 2, 0], [f * 0.13 + a * 2, h], [f * 0.13, h]]);
      k.pop();
    }
    k.plane([[x0, 0.11 + h, d], [x1, 0.11 + h, d], [x1, 0.11 + h, -d], [x0, 0.11 + h, -d]], [0, 1, 0], [[0.02, 0.02], [0.24, 0.02], [0.24, 0.11], [0.02, 0.11]]);
  }
  return k.build();
}

/** A long planter of shrubs, 0.95 x 0.3 m: part 1 the trough (tinted), part 2 the green. */
function planter() {
  const k = new KB();
  k.s({ layer: FL.POT, mode: 0, part: 1, ao: 1 });
  k.box([-0.47, 0, -0.15], [0.47, 0.36, 0.15], { skip: 'Y', aoBottom: 0.65 });
  k.box([-0.49, 0.33, 0.14], [0.49, 0.38, 0.17]).box([-0.49, 0.33, -0.17], [0.49, 0.38, -0.14]);
  k.s({ layer: FL.SOIL }).plane([[-0.46, 0.33, 0.14], [0.46, 0.33, 0.14], [0.46, 0.33, -0.14], [-0.46, 0.33, -0.14]], [0, 1, 0], [[0, 0], [0.9, 0], [0.9, 0.3], [0, 0.3]]);
  k.s({ layer: FL.LEAF, mode: 1, part: 2 });
  for (let i = 0; i < 6; i++) {
    const x = -0.38 + i * 0.152, h = 0.42 + 0.16 * ((i * 5) % 3), a = i * 1.9;
    for (const b of [0, Math.PI / 2]) {
      const c = Math.cos(a + b) * 0.19, s = Math.sin(a + b) * 0.19;
      k.plane([[x - c, 0.3, s], [x + c, 0.3, -s], [x + c, 0.3 + h, -s], [x - c, 0.3 + h, s]], [0, 1, 0], [[0, 0.3], [1, 0.3], [1, 1], [0, 1]]);
      k.plane([[x + c, 0.3, -s], [x - c, 0.3, s], [x - c, 0.3 + h, s], [x + c, 0.3 + h, -s]], [0, 1, 0], [[1, 0.3], [0, 0.3], [0, 1], [1, 1]]);
    }
  }
  return k.build();
}

/** Where one sits at each: x, z in the part's frame, facing its middle. */
const STOOLS = {
  DRUM: [0.5, 2.5, 4.4].map((a) => [Math.cos(a) * 0.62, Math.sin(a) * 0.62] as const),
  TABLE: [[-0.3, 0.48], [0.3, 0.48], [-0.3, -0.48], [0.3, -0.48]] as readonly (readonly [number, number])[],
  BISTRO: [[-0.52, 0], [0.52, 0]] as readonly (readonly [number, number])[],
};

const P = { BOARD: 0, LED: 1, BANNER: 2, RACK: 3, STAND: 4, PRODUCE: 5, POT: 6, AIR: 7, CRATES: 8, HANG: 9, DRUM: 10, TABLE: 11, BISTRO: 12, BOXES: 13, REAMS: 14, PLANTER: 15 } as const;
type Part = keyof typeof P;
/** Half width, half depth, height (0: nothing one can stand on or bump into), and how far out its
 * middle likes to be from the wall. `lit`: shines by itself after dark. */
const SIZE: Record<Part, { hw: number; hd: number; h: number; out: number; lit?: 1; stays?: 1 }> = {
  BOARD: { hw: 0.3, hd: 0.24, h: 1.0, out: 0.62 },
  LED: { hw: 0.33, hd: 0.2, h: 1.5, out: 0.95, lit: 1, stays: 1 },
  BANNER: { hw: 0.31, hd: 0.24, h: 0, out: 1.05 },
  RACK: { hw: 0.65, hd: 0.26, h: 1.5, out: 0.45 },
  STAND: { hw: 0.5, hd: 0.3, h: 1.0, out: 0.46 },
  PRODUCE: { hw: 0.64, hd: 0.36, h: 0.6, out: 0.5 },
  POT: { hw: 0.23, hd: 0.23, h: 0.44, out: 0.38, stays: 1 },
  AIR: { hw: 0.3, hd: 0.3, h: 2.1, out: 1.15, lit: 1 },
  CRATES: { hw: 0.4, hd: 0.17, h: 0.6, out: 0.32, stays: 1 },
  HANG: { hw: 0.62, hd: 0.1, h: 0, out: 0.3 },
  DRUM: { hw: 0.78, hd: 0.74, h: 0.7, out: 0.98 },
  TABLE: { hw: 0.62, hd: 0.66, h: 0.72, out: 0.9 },
  BISTRO: { hw: 0.74, hd: 0.32, h: 0.7, out: 0.6 },
  BOXES: { hw: 0.5, hd: 0.24, h: 0.6, out: 0.42 },
  REAMS: { hw: 0.52, hd: 0.37, h: 0.6, out: 0.5 },
  PLANTER: { hw: 0.5, hd: 0.18, h: 0.38, out: 0.32, stays: 1 },
};

function partTypes(ring: number): PartType[] {
  const near = Math.min(28, ring * 0.4);
  const one = (name: string, geom: THREE.BufferGeometry, far = ring, shadow = 0): PartType => ({ name, lods: [{ geom, far }], shadow });
  return [
    one('board', board(), ring * 0.8),
    one('led', led()),
    one('banner', banner()),
    one('rack', rack()),
    one('stand', stand(), ring * 0.8),
    one('produce', produce(), ring * 0.8),
    { name: 'pot', lods: [{ geom: pot(0), far: near }, { geom: pot(1), far: ring }], shadow: 0 },
    { name: 'air', lods: [{ geom: air(0), far: near }, { geom: air(1), far: ring * 1.3 }], shadow: 0 },
    one('crates', crates(), ring * 0.7),
    one('hang', hang(), ring * 0.8),
    one('drum', drum(), ring * 0.8),
    one('table', table(), ring * 0.8),
    one('bistro', bistro(), ring * 0.8),
    one('boxes', boxes(), ring * 0.8),
    one('reams', reams(), ring * 0.8),
    one('planter', planter(), ring * 0.8),
  ];
}

// ---------------------------------------------------------------------------------------------
// The trades' stands. Each entry: part, share of the shops that put it out, its faces (0-based).

type Put = readonly [Part, number, readonly number[]];
const CAFE: readonly Put[] = [['BISTRO', 0.3, []], ['BOARD', 0.6, [0, 1]], ['PLANTER', 0.22, []], ['POT', 0.55, []], ['LED', 0.18, [0]], ['BANNER', 0.12, [4]]];
const RICE: readonly Put[] = [['LED', 0.42, [4]], ['BOARD', 0.4, [2, 3]], ['BANNER', 0.22, [1]], ['CRATES', 0.12, []]];
const SNACK: readonly Put[] = [['LED', 0.3, [4]], ['BOARD', 0.45, [7]], ['BANNER', 0.2, [0, 1]]];
const GRILL: readonly Put[] = [['DRUM', 0.4, []], ['DRUM', 0.3, []], ['LED', 0.45, [1]], ['AIR', 0.24, [0, 2]], ['CRATES', 0.3, []], ['BANNER', 0.22, [2]]];
const PUB: readonly Put[] = [['TABLE', 0.34, []], ['DRUM', 0.12, []], ['TABLE', 0.2, []], ['LED', 0.4, [2]], ['BOARD', 0.35, [4]], ['AIR', 0.24, [1, 2]], ['CRATES', 0.3, []]];
const TABLE: readonly Put[] = [['BOARD', 0.35, [3]], ['LED', 0.35, [3]], ['POT', 0.35, []]];
const WINE: readonly Put[] = [['LED', 0.35, [5]], ['BOARD', 0.3, [1]], ['POT', 0.5, []]];
const CARE: readonly Put[] = [['BOARD', 0.3, [5]], ['BANNER', 0.25, [3]], ['POT', 0.3, []]];
const WEAR: readonly Put[] = [['RACK', 0.75, []], ['RACK', 0.55, []], ['STAND', 0.4, [1]], ['RACK', 0.35, []], ['STAND', 0.3, [0, 1]], ['BOARD', 0.25, [6]]];
const GIFT: readonly Put[] = [['STAND', 0.65, [0, 1]], ['STAND', 0.45, [1]], ['STAND', 0.25, [0, 1]], ['BOARD', 0.15, [6]], ['POT', 0.15, []]];
const FOOD: readonly Put[] = [['PRODUCE', 0.75, []], ['PRODUCE', 0.45, []], ['CRATES', 0.35, []]];
const PLAY: readonly Put[] = [['BANNER', 0.4, [5]], ['AIR', 0.12, [3]], ['POT', 0.1, []]];
/** Printers, tool shops, workshops (을지로): what came in this morning and goes out today. */
const PRINT: readonly Put[] = [['REAMS', 0.6, []], ['BOXES', 0.45, []], ['REAMS', 0.3, []], ['BOARD', 0.08, [6]]];
const WORK: readonly Put[] = [['BOXES', 0.65, []], ['STAND', 0.35, [0]], ['BOXES', 0.4, []], ['CRATES', 0.2, []]];
const QUIET: readonly Put[] = [['POT', 0.2, []]];

/** The second row before a shop on a pedestrian street, by trade (see front). */
const WEAR2: readonly Put[] = [['RACK', 0.6, []], ['STAND', 0.45, [0, 1]], ['RACK', 0.45, []], ['BANNER', 0.2, [4]]];
const GIFT2: readonly Put[] = [['STAND', 0.6, [0, 1]], ['STAND', 0.45, [0, 1]], ['BOARD', 0.2, [6]]];
const EAT2: readonly Put[] = [['BOARD', 0.4, [2, 3]], ['BANNER', 0.35, [1]], ['LED', 0.2, [4]]];
const CAFE2: readonly Put[] = [['BOARD', 0.35, [0, 1]], ['BANNER', 0.3, [4]], ['POT', 0.3, []]];
const OUT: Record<string, readonly Put[] | undefined> = {
  clothes: WEAR2, vintage: WEAR2, shoes: WEAR2, bag: WEAR2,
  cosmetics: GIFT2, gift: GIFT2, stationery: GIFT2, books: GIFT2, optician: GIFT2, manga: GIFT2, retail: GIFT2, phone: GIFT2,
  mart: [['PRODUCE', 0.6, []], ['CRATES', 0.3, []]],
  cafe: CAFE2, bakery: CAFE2, dessert: CAFE2, icecream: CAFE2, tea: CAFE2, brunch: CAFE2,
  restaurant: EAT2, korean: EAT2, snack: EAT2, tteokbokki: EAT2, burger: EAT2, chicken: EAT2, bbq: EAT2, food: EAT2, hof: EAT2, pocha: EAT2,
};

const SETS: Record<string, readonly Put[]> = {
  cafe: CAFE, bakery: CAFE, dessert: CAFE, icecream: CAFE, tea: CAFE, brunch: CAFE,
  restaurant: RICE, baekban: RICE, korean: RICE, gukbap: RICE, food: RICE, chinese: RICE, mala: RICE, noodle: RICE,
  snack: SNACK, tteokbokki: SNACK, burger: SNACK,
  bbq: GRILL, pocha: GRILL,
  hof: PUB, bar: PUB, izakaya: PUB, chicken: PUB, pizza: PUB, club: PUB,
  sushi: TABLE, japanese: TABLE, ramen: TABLE, vietnamese: TABLE, thai: TABLE,
  western: WINE, italian: WINE, mexican: WINE, liquor: WINE,
  hair: CARE, nail: CARE, massage: CARE, pilates: CARE, studio: CARE,
  clothes: WEAR, vintage: WEAR, shoes: WEAR, bag: WEAR,
  cosmetics: GIFT, gift: GIFT, stationery: GIFT, books: GIFT, optician: GIFT, manga: GIFT, retail: GIFT, phone: GIFT,
  mart: FOOD, flower: [['POT', 0.95, []], ['POT', 0.9, []], ['POT', 0.8, []], ['POT', 0.6, []]],
  print: PRINT, tools: WORK, lighting: WORK, fabric: WORK, kitchen: WORK, artshop: WORK, service: WORK,
  photobooth: PLAY, photo: PLAY, karaoke: [['AIR', 0.45, [3]], ['CRATES', 0.1, []]], pc: PLAY, arcade: PLAY,
  realestate: QUIET, pharmacy: QUIET, guesthouse: QUIET, clinic: QUIET, academy: QUIET, music_academy: QUIET, laundry: QUIET,
};

const frac = (v: number) => v - Math.floor(v);
const hash = (x: number, z: number, s: number) => frac(Math.sin(x * 12.9898 + z * 78.233 + s * 37.719) * 43758.5453);
/** The number play/walkin.ts draws a shop's door side from. */
const seedOf = (n: number) => {
  let h = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
};
const POT_TINT: V3[] = [[0.95, 0.94, 0.92], [0.42, 0.42, 0.43], [0.86, 0.6, 0.45], [0.72, 0.7, 0.64]];
const PLANT_TINT: V3[] = [[0.93, 0.92, 0.9], [0.86, 0.5, 0.26], [0.36, 0.37, 0.38], [0.62, 0.42, 0.32]];
const STOOL_TINT: V3[] = [[0.75, 0.2, 0.14], [0.2, 0.38, 0.62], [0.95, 0.95, 0.93], [0.25, 0.45, 0.33]];
const CRATE_TINT: V3[] = [[0.42, 0.62, 0.46], [0.62, 0.45, 0.32], [0.85, 0.72, 0.36], [0.5, 0.56, 0.66]];

export interface FrontShop {
  g: { x: number; z: number; yaw: number; w: number; label: number };
  cat: string;
}
interface Item {
  part: Part;
  shop: FrontShop;
  rec: number[];
  surf: Surface | null;
}

/** Pavement left to walk on between a stand and the carriageway (m): the painted guide line, whose
 * far edge is 0.75 m from the kerb, and room to pass. */
const WALK = 1.65;
const dotKey = (x: number, z: number) => Math.floor(x / 8) * 65536 + Math.floor(z / 8);

export class Frontage {
  readonly group = new THREE.Group();
  private layer: KitLayer;
  private bake: ReturnType<typeof startFrontageTexture>;
  private cells = new Map<string, { s: FrontShop; i: number }[]>();
  private done = new Map<string, Item[]>();
  private queue: string[] = [];
  private shown = new Set<string>();
  private at = [Infinity, Infinity];
  private dirty = false;
  private closed: ReadonlySet<object> = new Set();
  private near: Surface[] = [];
  /** Seats at the tables that are out now: x, z, yaw each. */
  stools: number[] = [];
  private ring: number;
  stats = { shops: 0, items: 0, buildMs: 0, maxSliceMs: 0, over4ms: 0, byPart: {} as Record<string, number> };

  constructor(private game: Game, scene: THREE.Scene, shops: readonly FrontShop[], climb: Climb | null, o: { ring: number; px: number; shadows: boolean; density: number }) {
    const tp = game.tactile();
    for (let i = 0; i < tp.length; i += 7) {
      const x = tp[i], z = tp[i + 2], q: [number, number, number] = [x, z, Math.max(tp[i + 4], tp[i + 5]) / 2];
      for (const k of new Set([-2.5, 2.5].flatMap((a) => [-2.5, 2.5].map((b) => dotKey(x + a, z + b))))) (this.dots.get(k) ?? this.dots.set(k, []).get(k)!).push(q);
    }
    this.ring = o.ring;
    this.density = o.density;
    this.bake = startFrontageTexture(o.px);
    this.layer = new KitLayer(partTypes(o.ring), this.bake.tex, o.shadows);
    this.group.name = 'surface:frontage';
    this.group.add(this.layer.group);
    shops.forEach((s, i) => {
      if (!SETS[s.cat]) return;
      const key = `${Math.floor(s.g.x / CELL)},${Math.floor(s.g.z / CELL)}`;
      const a = this.cells.get(key);
      if (a) a.push({ s, i });
      else this.cells.set(key, [{ s, i }]);
    });
    scene.add(this.group);
    climb?.providers.push((x, z) => this.near.filter((s) => x > s.x0 - 12 && x < s.x1 + 12 && z > s.z0 - 12 && z < s.z1 + 12));
  }
  private density: number;

  /** The shops shut now (main.ts, when it changes): their goods are in, their panels dark. */
  setClosed(c: ReadonlySet<object>) {
    this.closed = c;
    this.dirty = true;
  }

  update(cam: THREE.Vector3) {
    if (!this.bake.step(1.2)) return;
    if (Math.hypot(cam.x - this.at[0], cam.z - this.at[1]) > 12) this.plan(cam.x, cam.z);
    const t0 = performance.now();
    while (this.queue.length && performance.now() - t0 < 1) this.next();
    if (this.dirty) this.commit();
    this.layer.update(cam, 2);
  }
  /** Everything near the camera at once (debug, after a jump). */
  flush(cam: THREE.Vector3) {
    this.bake.step(Infinity);
    this.plan(cam.x, cam.z);
    while (this.queue.length) this.next();
    this.commit();
    this.layer.flush(cam);
  }
  /** The stands within reach of (x, z), without drawing any (tools/checks/frontcheck.mjs). */
  layout(x: number, z: number) {
    this.plan(x, z);
    while (this.queue.length) this.next();
    return [...this.shown].flatMap((k) => this.done.get(k) ?? []).map((i) => ({ part: i.part, cat: i.shop.cat, sx: i.shop.g.x, sz: i.shop.g.z, x: i.rec[0], z: i.rec[2], yaw: i.rec[3], ...SIZE[i.part] }));
  }
  info() {
    return { ...this.stats, cells: this.shown.size, ...this.layer.stats() };
  }

  private plan(px: number, pz: number) {
    this.at = [px, pz];
    const R = this.ring * 1.3 + 14, n = Math.ceil(R / CELL) + 1;
    const cx = Math.floor(px / CELL), cz = Math.floor(pz / CELL);
    const want: [number, string][] = [];
    for (let i = cx - n; i <= cx + n; i++)
      for (let j = cz - n; j <= cz + n; j++) {
        const key = `${i},${j}`;
        if (!this.cells.has(key)) continue;
        const d = Math.hypot(Math.max(0, Math.abs((i + 0.5) * CELL - px) - CELL / 2), Math.max(0, Math.abs((j + 0.5) * CELL - pz) - CELL / 2));
        if (d < R) want.push([d, key]);
      }
    want.sort((a, b) => a[0] - b[0]);
    this.shown = new Set(want.map((w) => w[1]));
    this.queue = want.map((w) => w[1]).filter((k) => !this.done.has(k));
    this.dirty = true;
  }

  private segs: number[][] = [];
  private around: number[][] = [];
  private block = '';
  private work: { key: string; k: number; out: Item[] } | null = null;
  /** One shop of the nearest unfinished cell. */
  private next() {
    const t = performance.now();
    const key = this.queue[0];
    if (this.work?.key !== key) {
      this.work = { key, k: 0, out: [] };
      const [i, j] = key.split(',').map(Number);
      // (asked for nine cells at once: the core's lookup scans every road)
      const a = Math.floor(i / 3), b = Math.floor(j / 3), block = `${a},${b}`;
      if (block !== this.block) {
        this.block = block;
        this.around = this.roads((a + 0.5) * CELL * 3, (b + 0.5) * CELL * 3);
        this.work = null;
        return;
      }
      const x0 = i * CELL - 20, x1 = x0 + CELL + 40, z0 = j * CELL - 20, z1 = z0 + CELL + 40;
      this.segs = this.around.filter((s) => Math.max(s[2], s[4]) > x0 && Math.min(s[2], s[4]) < x1 && Math.max(s[3], s[5]) > z0 && Math.min(s[3], s[5]) < z1);
    }
    const w = this.work, list = this.cells.get(key)!;
    if (w.k < list.length) this.front(list[w.k].s, list[w.k].i, w.out);
    if (++w.k >= list.length) {
      this.done.set(key, w.out);
      this.queue.shift();
      this.work = null;
      this.dirty = true;
      this.stats.shops += list.length;
      for (const it of w.out) this.stats.byPart[it.part] = (this.stats.byPart[it.part] ?? 0) + 1;
    }
    const ms = performance.now() - t;
    this.stats.buildMs += ms;
    if (ms > 4) this.stats.over4ms++;
    this.stats.maxSliceMs = Math.max(this.stats.maxSliceMs, +ms.toFixed(2));
  }

  /** The road pieces round a cell: kind, half width, ax, az, bx, bz. */
  private roads(x: number, z: number) {
    const a = this.game.roads_near(x, z, 190), out: number[][] = [];
    for (let i = 0; i < a.length; ) {
      const kind = a[i] & 15, w = a[i + 1], n = a[i + 2], p = i + 3;
      i += 3 + n * 2;
      for (let k = 0; k + 1 < n; k++) out.push([kind, w / 2, a[p + k * 2], a[p + k * 2 + 1], a[p + k * 2 + 2], a[p + k * 2 + 3]]);
    }
    return out;
  }
  /** Out of the lanes: an alley keeps the band its traffic drives, a pedestrian street 4 m of its
   * middle, every other road all of its width and WALK of
   * its pavement; nothing on tactile paving. */
  private clear(x: number, z: number) {
    for (const [kind, half, ax, az, bx, bz] of this.segs) {
      if (kind === 7) continue; // (a path: people walk round)
      const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
      const t = l2 > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)) : 0;
      const d = Math.hypot(ax + dx * t - x, az + dz * t - z);
      const keep = kind === 4 || kind === 5 ? Math.max(half - 1.0, Math.min(half, 1.8) + 0.2, 1.45) : kind === 6 ? Math.max(half - 2, Math.min(half, 2)) : half + WALK;
      if (d < keep) return false;
    }
    for (const t of this.dots.get(dotKey(x, z)) ?? []) if (Math.hypot(t[0] - x, t[1] - z) < t[2] + 0.5) return false;
    return true;
  }
  /** The tactile paving's pieces by 8 m squares: x, z, half its longer side. */
  private dots = new Map<number, [number, number, number][]>();
  private free(x: number, z: number, r: number) {
    return this.game.contact_at(x, z, r)[0] === 0;
  }

  private front(s: FrontShop, idx: number, out: Item[]) {
    const c = s.g, h = (k: number) => hash(c.x, c.z, 300 + k);
    // the street side of the sign, as render/kit/alley.ts shopFront finds it
    let nx = Math.sin(c.yaw), nz = Math.cos(c.yaw);
    if (!this.free(c.x + nx * 0.7, c.z + nz * 0.7, 0.3)) {
      nx = -nx;
      nz = -nz;
      if (!this.free(c.x + nx * 0.7, c.z + nz * 0.7, 0.3)) return;
    }
    // the wall itself: from 0.7 m out back towards it
    let wall = 0.7;
    while (wall > -0.6 && this.free(c.x + nx * (wall - 0.05), c.z + nz * (wall - 0.05), 0.04)) wall -= 0.05;
    if (wall <= -0.6) return; // (no wall under the sign: an arcade, a gate)
    const tx = nz, tz = -nx, yaw = Math.atan2(nx, nz);
    const half = c.w / 2 - 0.12;
    // walkin.ts: u runs the other way along the wall there
    const door = seedOf(idx * 7919 + c.label) % 2 ? -1 : 1;
    const seat = frontEnd(c.x, c.z, s.cat, this.density);
    // the door's half stays free past its jamb; the seats and scooters keep their end
    const lanes: { e: number; u: number; end: number }[] = [];
    for (const e of [-door, door]) {
      if (seat === 2 || seat === e) continue;
      lanes.push({ e, u: half, end: e === door ? half - 0.75 : 0.1 });
    }
    // the neighbours' halves of the wall: the front ends half way to the next sign (of two signs
    // in one place the first has it)
    const ends = { [1]: half, [-1]: half } as Record<number, number>;
    const round: FrontShop['g'][] = []; // fronts round a corner or across a narrow alley, first in the list
    const cx = Math.floor(c.x / CELL), cz = Math.floor(c.z / CELL);
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++)
        for (const q of this.cells.get(`${cx + i},${cz + j}`) ?? []) {
          if (q.i === idx) continue;
          const dx = q.s.g.x - c.x, dz = q.s.g.z - c.z, u = dx * tx + dz * tz, v = dx * nx + dz * nz;
          if ((Math.abs(v) > 2 || Math.abs(Math.sin(q.s.g.yaw) * nx + Math.cos(q.s.g.yaw) * nz) < 0.7) && q.i < idx && Math.hypot(u, v) < half + 7) round.push(q.s.g);
          if (Math.abs(u) > half * 2 + 6 || Math.abs(v) > 2) continue;
          if (Math.abs(u) < 1.2 && q.i < idx) return;
          if (Math.abs(u) >= 1.2) ends[Math.sign(u)] = Math.min(ends[Math.sign(u)], Math.abs(u) / 2 - 0.05);
        }
    for (const L of lanes) L.u = Math.min(L.u, ends[L.e]);
    // clothes hung over the shop's edge, clear of the door
    if (SETS[s.cat] === WEAR)
      for (const L of lanes)
        for (let u = L.u - 0.66, q = 0; q < 3 && u - 0.62 > L.end; u -= 1.34, q++) {
          if (h(60 + q + (L.e > 0 ? 4 : 0)) > 0.75) continue;
          const d = wall + SIZE.HANG.out, x = c.x + tx * L.e * u + nx * d, zz = c.z + tz * L.e * u + nz * d;
          if (this.free(x, zz, 0.08)) out.push({ part: 'HANG', shop: s, rec: [x, this.game.ground_y(x, zz), zz, yaw + (h(70 + q) - 0.5) * 0.06, 0, 0, 0, 0, 0, 0, 1, 1, 1, 0], surf: null });
        }
    let put = 0;
    const own: [number, number, number, number][] = []; // (what this front has out: along, out, half sizes)
    const row = (list: readonly Put[], k0: number, more: number, most: number) => list.forEach(([part, p, faces], i) => {
      const k = k0 + i;
      // (the photographs have more out than the first table gave: each stand gets a second chance)
      if (put >= most || h(k * 5) >= (1 - (1 - p) * (1 - p)) * (0.6 + 0.4 * this.density)) return;
      const z = SIZE[part];
      // things to look at stand well out, goods against the wall; an alley pulls everything in
      for (const L of lanes) {
        const u = L.u - z.hw;
        if (u - z.hw < L.end) continue;
        for (const o of more > 0 ? [Math.max(z.out, z.hd + 0.1) + more, Math.max(z.out, z.hd + 0.1) + more * 0.82] : z.out > 0.6 ? [z.out + h(k * 5 + 1) * 0.35, z.hd + 0.12] : [Math.max(z.out, z.hd + 0.1)]) {
          const d = wall + o;
          const x = c.x + tx * L.e * u + nx * d, zz = c.z + tz * L.e * u + nz * d;
          const y = this.game.ground_y(x, zz);
          const fx = x + nx * (z.hd + 0.05), fz = zz + nz * (z.hd + 0.05);
          // level ground under it, a clear front edge, nothing of the core's in it
          if (Math.abs(this.game.ground_y(fx, fz) - y) > 0.03 || !this.clear(fx, fz)) continue;
          const r = Math.min(z.hw, z.hd) * 0.8;
          let ok = this.free(x, zz, r);
          for (let a = -z.hw + r; a <= z.hw - r + 0.01; a += Math.max(0.2, z.hw - r)) if (!this.free(x + tx * a, zz + tz * a, r)) ok = false;
          if (own.some((q) => Math.abs(q[0] - L.e * u) < q[2] + z.hw + 0.08 && Math.abs(q[1] - d) < q[3] + z.hd + 0.08)) ok = false;
          if (!ok || round.some((q) => Math.hypot(q.x - x, q.z - zz) < q.w / 2 + (z.hd > 0.5 ? 2.1 : 1.3))) continue;
          const turn = part === 'BOARD' || part === 'BANNER' || part === 'LED' ? (h(k * 5 + 2) - 0.5) * 0.5 : (h(k * 5 + 2) - 0.5) * 0.08;
          let mask = 0, t: V3 = [1, 1, 1];
          if (faces.length) mask = 1 << faces[Math.floor(h(k * 5 + 3) * faces.length) % faces.length];
          else if (part === 'POT') {
            mask = h(k * 5 + 3) < 0.55 ? 1 : 2;
            t = POT_TINT[Math.floor(h(11) * POT_TINT.length) % POT_TINT.length];
          } else if (part === 'CRATES') {
            const n = 2 + Math.floor(h(k * 5 + 3) * 5);
            mask = (1 << Math.min(6, n)) - 1;
            t = CRATE_TINT[Math.floor(h(12) * CRATE_TINT.length) % CRATE_TINT.length];
          } else if (part === 'TABLE') mask = 1;
          else if (part === 'BOXES' || part === 'REAMS') mask = h(k * 5 + 3) < 0.5 ? 1 : 2;
          else if (part === 'PLANTER') {
            mask = 1;
            t = PLANT_TINT[Math.floor(h(13) * PLANT_TINT.length) % PLANT_TINT.length];
          }
          const rec = [x, y, zz, yaw + turn, 0, 0, 0, 0, z.lit ? 3 : 0, mask, t[0], t[1], t[2], 0];
          let surf: Surface | null = null;
          if (z.h > 0) {
            const cs = Math.cos(yaw + turn), sn = Math.sin(yaw + turn);
            const pts = new Float32Array(8);
            [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b], q) => {
              pts[q * 2] = x + cs * a * z.hw + sn * b * z.hd;
              pts[q * 2 + 1] = zz - sn * a * z.hw + cs * b * z.hd;
            });
            surf = polySurface('prop', pts, z.h, { solid: z.h, tag: -2, stand: z.h < 0.8 });
          }
          out.push({ part, shop: s, rec, surf });
          own.push([L.e * u, d, z.hw, z.hd]);
          // (the plant untinted, a size of its own)
          if (part === 'POT') out.push({ part, shop: s, rec: [x, y, zz, yaw + h(k * 5 + 4) * 6, 0, 0, 0, 0, 0, 4, 1, 1, 1, 0], surf: null });
          if (part === 'PLANTER') out.push({ part, shop: s, rec: [x, y, zz, yaw + turn, 0, 0, 0, 0, 0, 2, 1, 1, 1, 0], surf: null });
          if (part === 'TABLE') out.push({ part, shop: s, rec: [x, y, zz, yaw + turn, 0, 0, 0, 0, 0, 2, ...STOOL_TINT[Math.floor(h(14) * STOOL_TINT.length) % STOOL_TINT.length], 0], surf: null });
          // the next one beside it, a hand between; past a tall sign one can still see in
          L.u = u - z.hw - 0.2 - h(k * 5 + 4) * 0.2;
          put++;
          return;
        }
      }
    });
    row(SETS[s.cat], 0, 0, 6);
    // On a pedestrian street the goods come out under the awning in a second row, an aisle left
    // before the first (어울마당로, photographs of 2022-2023: rails and tables to the awning's edge).
    if (OUT[s.cat] && this.walked(c.x + nx * 3, c.z + nz * 3)) {
      for (const L of lanes) L.u = Math.min(half, ends[L.e]) - 0.15;
      row(OUT[s.cat]!, 12, 1.12, put + 5);
    }
  }
  /** Is this on a pedestrian street wide enough for a second row? */
  private walked(x: number, z: number) {
    return this.segs.some(([kind, half, ax, az, bx, bz]) => {
      if (kind !== 6 || half < 2.9) return false;
      const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
      const t = l2 > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)) : 0;
      return Math.hypot(ax + dx * t - x, az + dz * t - z) < half + 1;
    });
  }

  private commit() {
    this.dirty = false;
    const recs: number[][] = Object.keys(P).map(() => []);
    const near: Surface[] = [];
    let n = 0;
    for (const key of this.shown) {
      for (const it of this.done.get(key) ?? []) {
        const shut = this.closed.has(it.shop), z = SIZE[it.part];
        if (shut && !z.stays) continue;
        const o = recs[P[it.part]];
        for (const v of it.rec) o.push(v);
        if (shut && z.lit) o[o.length - STRIDE + 8] = 0;
        if (it.surf) near.push(it.surf);
        n++;
      }
    }
    this.near = near;
    // the places to sit at what is out: x, z, yaw (for sim/seats.ts)
    const seats: number[] = [];
    for (const key of this.shown)
      for (const it of this.done.get(key) ?? []) {
        const at = STOOLS[it.part as keyof typeof STOOLS];
        if (!at || !it.surf || this.closed.has(it.shop)) continue;
        const [x, , z, yaw] = it.rec, c = Math.cos(yaw), s2 = Math.sin(yaw);
        for (const [u, v] of at) seats.push(x + c * u + s2 * v, z - s2 * u + c * v, yaw + Math.atan2(-u, -v));
      }
    this.stools = seats;
    this.stats.items = n;
    recs.forEach((r, t) => this.layer.set(t, new Float32Array(r), r.length / STRIDE));
  }
}
