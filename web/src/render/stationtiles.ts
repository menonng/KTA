// Pieces laid in courses: the wall tiles, enamel panels, stone slabs, floor slabs and ceiling
// trays of the stations, generated from a few numbers each (sim/stationlooks.ts names them, taken
// from photographs of the real halls). One description makes two textures:
//
//   albedo (sRGB)   the glaze or stone of each piece, a shade apart from its neighbours, the joints
//   relief          x, y of the surface normal (each piece slightly out of true, its edges rounded
//                   into the joint), and in blue how much rougher than the finish the spot is
//
// so a finish costs two maps, not three (render/stationlook.ts reads the relief). They are written
// straight into byte arrays, a few rows at a time in a hall build (render/paintlater.ts), and the
// arrays are let go once the GPU has them.

import * as THREE from 'three';
import { runStepsOrQueue } from './paintlater';

export interface PieceSpec {
  /** Size of a piece, m. */
  w: number;
  h: number;
  /** Colour of a piece and of the joint (#rrggbb). */
  tone: string;
  joint: string;
  /** Joint width, mm. */
  jw: number;
  /** Every other course shifted by this share of a piece (0: stacked). */
  bond?: number;
  /** How far the pieces differ in shade (0..1; glazed tile 0.06, enamel 0.02, granite 0.08). */
  vary?: number;
  /** What the surface itself looks like. */
  grain?: 'glaze' | 'enamel' | 'granite' | 'terrazzo' | 'slate' | 'brush' | 'ribs' | 'matt';
  /** How coarse and strong the grain is (1). */
  amount?: number;
  /** Roughness of the face (0..1). */
  rough: number;
  metal?: number;
  /** Rounded edge, mm (glazed tile 4, bent metal panel 12, sawn stone 1). */
  bevel?: number;
  /** How far out of true a piece lies (rad; hand-set small tile 0.012, panels 0.003). */
  tilt?: number;
  /** Courses in another colour, counted from the floor: [first, last, colour]. */
  rows?: [number, number, string][];
  /** Scattered pieces in another colour: [share, colour]. */
  mix?: [number, string][];
  /** Blocks of so many pieces across and up in another colour, by turns with the tone. */
  check?: [number, number, string];
  /** Colour of the piece at (i, j), where it differs from the tone. */
  paint?: (i: number, j: number) => string | null;
  /** Printed tiles, two pieces square, where `paint` colours all four: how much of `ink` lies at (u, v) of one (0..1). */
  decor?: { ink: string; draw: (u: number, v: number) => number };
  /** The wide joints run upright only (ribs between tall panels); level joints stay 8 mm. */
  upright?: boolean;
}

const lin = (hex: string): [number, number, number] => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const hash = (x: number, y: number, s: number) => {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 2147483647 - 58);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
/** Value noise that repeats every `p` cells both ways. */
const noise = (x: number, y: number, px: number, py: number, s: number) => {
  const xi = Math.floor(x), yi = Math.floor(y);
  let fx = x - xi, fy = y - yi;
  fx = fx * fx * (3 - 2 * fx);
  fy = fy * fy * (3 - 2 * fy);
  const x0 = ((xi % px) + px) % px, y0 = ((yi % py) + py) % py, x1 = (x0 + 1) % px, y1 = (y0 + 1) % py;
  const a = hash(x0, y0, s), b = hash(x1, y0, s), c = hash(x0, y1, s), d = hash(x1, y1, s);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
};

export interface PieceTex {
  map: THREE.Texture;
  relief: THREE.Texture;
  /** Metres the texture spans. */
  pu: number;
  pv: number;
  /** Pieces across and up. */
  nx: number;
  ny: number;
}

/** A byte texture whose array goes once it is on the GPU. */
function byteTex(w: number, h: number, srgb: boolean) {
  const data = new Uint8Array(w * h * 4);
  const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.userData.piece = true;
  t.onUpdate = () => {
    (t.source.data as { data: Uint8Array | null }).data = null;
  };
  return { t, data };
}

/**
 * The two textures of a finish. `span`: metres it should cover at least each way before it
 * repeats (walls with coloured courses must cover their full height: the caller asks for it).
 */
export function pieceTex(p: PieceSpec, spanU = 1.2, spanV = 1.2, seed = 1): PieceTex {
  const bonded = (p.bond ?? 0) > 0;
  let nx = Math.max(p.w >= 1.2 ? 1 : 2, Math.ceil(spanU / p.w - 0.01));
  let ny = Math.max(p.h >= 1.2 ? 1 : 2, Math.ceil(spanV / p.h - 0.01));
  if (bonded) {
    // (a repeat holds whole steps of the bond)
    const q = Math.max(2, Math.round(1 / p.bond!));
    ny = Math.ceil(ny / q) * q;
  }
  if (p.check) {
    nx = Math.ceil(nx / (2 * p.check[0])) * 2 * p.check[0];
    ny = Math.ceil(ny / (2 * p.check[1])) * 2 * p.check[1];
  }
  const pu = nx * p.w, pv = ny * p.h;
  // 2 mm to 4.7 mm a texel
  const size = (m: number) => (m > 2.6 ? 1024 : m > 0.62 ? 512 : 256);
  const W = size(pu), H = size(pv);
  const A = byteTex(W, H, true), R = byteTex(W, H, false);
  const ink = p.decor ? lin(p.decor.ink) : null, tone = lin(p.tone), joint = lin(p.joint), other = p.check ? lin(p.check[2]) : null;
  const rows = (p.rows ?? []).map(([a, b, c]) => [a, b, lin(c)] as const);
  const mix = (p.mix ?? []).map(([s, c]) => [s, lin(c)] as const);
  // (few pieces to a repeat: their differences would come round as a chequer; the shader adds its own)
  const vary = (p.vary ?? 0.05) * (nx * ny < 12 ? 0.4 : 1), amt = p.amount ?? 1, grain = p.grain ?? 'matt', tilt = p.tilt ?? 0.003;
  const mx = pu / W, my = pv / H; // metres a texel
  // a joint is never thinner than a texel, or it breaks up into dots
  const jx = Math.max(p.jw / 2000, mx * 0.55), jy = Math.max((p.upright ? 8 : p.jw) / 2000, my * 0.55);
  const bev = Math.max(0.001, (p.bevel ?? 2) / 1000), bx = Math.max(bev, mx * 1.2), by = Math.max(bev, my * 1.2);
  const steps: (() => void)[] = [];
  // (a step of about 1-2 ms)
  const CH = Math.max(2, 3072 / W);
  for (let y0 = 0; y0 < H; y0 += CH) {
    steps.push(() => {
      for (let y = y0; y < Math.min(H, y0 + CH); y++) {
        const vm = (y + 0.5) * my;
        const j = Math.min(ny - 1, Math.floor(vm / p.h));
        const dv = vm - j * p.h, ey0 = Math.min(dv, p.h - dv);
        const off = bonded ? ((j * p.bond!) % 1) * p.w : 0;
        const row = p.paint ? Array.from({ length: nx }, (_, i) => { const q = p.paint!(i, j); return q ? lin(q) : null; }) : null;
        let rowTone: readonly [number, number, number] | null = null;
        for (const [a, b, c] of rows) if (j >= a && j <= b) rowTone = c;
        for (let x = 0; x < W; x++) {
          const um = (x + 0.5) * mx + off;
          const iu = Math.floor(um / p.w), i = iu % nx;
          const du = um - iu * p.w, printed = !!ink && !!row?.[i];
          // (a printed tile has no joints inside)
          const ex = printed ? (i & 1 ? p.w - du : du) : Math.min(du, p.w - du), ey = printed ? (j & 1 ? p.h - dv : dv) : ey0;
          const o = (y * W + x) * 4;
          const h0 = hash(i, j, seed), h1 = hash(i, j, seed + 7), h2 = hash(i, j, seed + 13);
          let c: readonly [number, number, number] = rowTone ?? tone;
          if (row?.[i]) c = row[i]!;
          else if (other && !rowTone && ((Math.floor(i / p.check![0]) + Math.floor(j / p.check![1])) & 1)) c = other;
          else if (!rowTone) {
            let q = hash(i, j, seed + 29);
            for (const [s, m] of mix) {
              if (q < s) { c = m; break; }
              q -= s;
            }
          }
          let k = 1 + (h0 - 0.5) * 2 * vary;
          let nX = (h1 - 0.5) * 2 * tilt, nY = (h2 - 0.5) * 2 * tilt, rg = 0;
          if (printed) {
            const q = p.decor!.draw(((i & 1) + du / p.w) / 2, ((j & 1) + dv / p.h) / 2);
            c = [c[0] + (ink![0] - c[0]) * q, c[1] + (ink![1] - c[1]) * q, c[2] + (ink![2] - c[2]) * q];
          }
          let r = c[0], g = c[1], b = c[2];
          const U = um / pu, V = vm / pv;
          if (grain === 'granite' || grain === 'terrazzo') {
            // crystals of two sizes; terrazzo's chips are larger and rounder
            const big = grain === 'terrazzo' ? 3 : 1;
            const f = hash(x / big, y / big, seed + 41 + (big > 1 ? 1 : 0)), m = noise(U * W / 5, V * H / 5, Math.round(W / 5), Math.round(H / 5), seed + 43);
            const s = f < 0.2 ? -0.3 * (0.4 + f * 3) : f > 0.86 ? 0.16 : (f - 0.5) * 0.1;
            k *= 1 + (s + (m - 0.5) * 0.14) * amt;
            rg += (m - 0.5) * 0.08;
          } else if (grain === 'slate') {
            const a = noise(U * 14 + i * 3.1, V * 90, 1024, 1024, seed + 59), d = noise(U * W / 3, V * H / 3, Math.round(W / 3), Math.round(H / 3), seed + 61);
            k *= 1 + ((a - 0.5) * 0.22 + (d - 0.5) * 0.18) * amt;
            nX += (d - 0.5) * 0.02 * amt;
            nY += (a - 0.5) * 0.025 * amt;
            rg += (a - 0.5) * 0.14;
          } else if (grain === 'brush') {
            const a = hash(0, y * 3 + j, seed + 67) * 0.6 + noise(U * 6, V * H, 6, H, seed + 71) * 0.4;
            k *= 1 + (a - 0.5) * 0.16 * amt;
            nY += (a - 0.5) * 0.05 * amt;
            rg += (a - 0.5) * 0.1;
          } else if (grain === 'ribs') {
            // upright ribs, 5 cm
            const q = ((um * 20) % 1) * Math.PI * 2;
            nX += Math.cos(q) * 0.42 * amt;
            k *= 1 + Math.sin(q) * 0.12 * amt;
          } else if (grain === 'glaze') {
            // glaze pools a shade deeper towards the edges of a tile and ripples
            const a = noise(U * nx * 3, V * ny * 3, nx * 3, ny * 3, seed + 73);
            k *= 1 + (Math.min(ex, ey, 0.02) / 0.02 - 0.7) * 0.05 * amt;
            rg += (a - 0.5) * 0.06 * amt;
          } else if (grain === 'enamel') {
            // (no ripple in its normal: under two levels of a byte, a mirror shows it as contour lines)
            k *= 1 + (noise(U * nx * 2, V * ny * 2, nx * 2, ny * 2, seed + 83) - 0.5) * 0.015;
          } else {
            const f = hash(x, y, seed + 89), a = noise(U * 24, V * 24, 24, 24, seed + 97);
            k *= 1 + ((f - 0.5) * 0.07 + (a - 0.5) * 0.06) * amt;
          }
          // the edge turns down into the joint
          const ju = jx - ex, jv = jy - ey;
          if (ex < jx + bx) nX += (du < p.w / 2 ? -1 : 1) * 0.55 * (1 - Math.max(0, ex - jx) / bx) * (ju > 0 ? 0.3 : 1);
          if (ey < jy + by) nY += (dv < p.h / 2 ? -1 : 1) * 0.55 * (1 - Math.max(0, ey - jy) / by) * (jv > 0 ? 0.3 : 1);
          const J = Math.min(1, Math.max(0, Math.max(ju / mx, jv / my) + 0.5));
          if (J > 0) {
            const q = 0.9 + 0.2 * hash(x, y, seed + 101);
            r = (1 - J) * c[0] * k + J * joint[0] * q;
            g = (1 - J) * c[1] * k + J * joint[1] * q;
            b = (1 - J) * c[2] * k + J * joint[2] * q;
            rg += 0.45 * J;
          } else {
            r *= k;
            g *= k;
            b *= k;
          }
          A.data[o] = Math.max(0, Math.min(255, r));
          A.data[o + 1] = Math.max(0, Math.min(255, g));
          A.data[o + 2] = Math.max(0, Math.min(255, b));
          A.data[o + 3] = 255;
          R.data[o] = Math.max(0, Math.min(255, 128 + 127 * nX));
          R.data[o + 1] = Math.max(0, Math.min(255, 128 + 127 * nY));
          R.data[o + 2] = Math.max(0, Math.min(255, 128 + 127 * rg));
          R.data[o + 3] = 255;
        }
      }
    });
  }
  steps.push(() => {
    A.t.needsUpdate = true;
  });
  steps.push(() => {
    R.t.needsUpdate = true;
  });
  runStepsOrQueue(steps, `pieces ${W}x${H}`);
  return { map: A.t, relief: R.t, pu, pv, nx, ny };
}
