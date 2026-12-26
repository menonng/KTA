// How much sky a place sees (높음·최상): the big shade of a city.
//
// The light of the sky was the same in a 4 m alley and on a ten-lane avenue: the image it comes from
// (render/environment.ts) knows one city, and the screen-space occlusion reaches under a metre and a
// half. Here the roofs round the player are kept as a height map of 2 m cells, and the occlusion pass
// walks out from every pixel over it in a few directions to the highest thing that stands there. What
// comes out is the share of the sky the surface sees, over the share the image takes for granted; the
// composite scales what is not sunlit by it. Walls, road, people, cars and things all get it at once
// and no material spends a texture slot (the walls' shader has none left).
//
// The map covers SIZE metres and is drawn afresh, a slice of a frame's time at a go, when the player
// has walked on. Heights are those of the drawn land (render/terrain.ts). `?nosky`: off.
import * as THREE from 'three';
import type { Game } from '../wasm/kta_wasm';
import { Q } from '../settings';
import { terrainT } from './terrain';

export const SKY_ON = Q.ao && Q.shader >= 2 && !(typeof location !== 'undefined' && new URLSearchParams(location.search).has('nosky'));

const CELL = 2, N = 288, SIZE = CELL * N;
/** The player may stray this far from the middle before the map is drawn round him again (m). */
const STRAY = 40;
/** Buildings are looked up by squares of this size (m). */
const BIN = 64;
/** What a cell without a building holds (m): under any land. */
const NONE = -1000;

/** For the passes: the map, and its corner (x, z), one over its size, on (0 or 1). */
export const SKY_U = {
  tRoofs: { value: new THREE.DataTexture(new Float32Array([NONE]), 1, 1, THREE.RedFormat, THREE.FloatType) as THREE.Texture },
  uRoofs: { value: new THREE.Vector4(0, 0, 1 / SIZE, 0) },
};
SKY_U.tRoofs.value.needsUpdate = true;

/**
 * skyOpen(world point, world normal, turn 0..1): light of the sky and of the houses that hide it, over what
 * the sky's image alone gives. Four directions a pixel, turned over the 4 x 4 pattern the blur averages.
 */
export const skyOpenGlsl = /* glsl */ `
uniform highp sampler2D tRoofs;
uniform vec4 uRoofs;
float roofAt(vec2 xz) {
  vec2 q = (xz - uRoofs.xy) * uRoofs.z;
  return q.x > 0.0 && q.y > 0.0 && q.x < 1.0 && q.y < 1.0 ? texelFetch(tRoofs, ivec2(q * ${N.toFixed(1)}), 0).r : ${NONE.toFixed(1)};
}
float skyOpen(vec3 p, vec3 n, float turn) {
  if (uRoofs.w < 0.5) return 1.0;
  vec2 nh = n.xz;
  float side = length(nh);
  p.xz += side > 0.2 ? nh / side * 1.6 : vec2(0.0); // (off the wall's own cell)
  if (roofAt(p.xz) > p.y + 1.0) return 1.0; // under a roof: not a matter of the street
  float s = 0.0, w = 0.0;
  for (int i = 0; i < 4; i++) {
    float a = (float(i) + turn) * 1.5707963;
    vec2 d = vec2(cos(a), sin(a));
    // The steepest line to a roof along the way: its slope, height over distance.
    float up = 0.0;
    for (int j = 0; j < 6; j++) {
      float r = j == 0 ? 2.5 : j == 1 ? 5.5 : j == 2 ? 10.0 : j == 3 ? 18.0 : j == 4 ? 32.0 : 56.0;
      r *= 0.85 + 0.3 * turn;
      up = max(up, (roofAt(p.xz + d * r) - p.y) / r);
    }
    float el = atan(up), flat_ = max(n.y, 0.0), wall = max(dot(d, nh), 0.0);
    float c = cos(el);
    s += flat_ * c * c + wall * (1.0 - (el + sin(el) * c) / 1.5707963) * 1.5707963;
    w += flat_ + wall * 1.5707963;
  }
  if (w < 0.05) return 1.0;
  s /= w;
  // What hides the sky returns a part of its light. The image has houses up to about 25 degrees already.
  float seen = mix(0.26, 1.0, s), usual = mix(0.26, 1.0, mix(0.48, 0.82, clamp(n.y, 0.0, 1.0)));
  vec2 e = abs((p.xz - uRoofs.xy) * uRoofs.z - 0.5) * 2.0;
  return mix(clamp(seen / usual, 0.3, 1.15), 1.0, smoothstep(0.75, 0.98, max(e.x, e.y)));
}
`;

export class SkyOpen {
  private pts: Float32Array;
  private tall: Float32Array;
  /** Start of each building's points in `pts`, and how many. */
  private at: Uint32Array;
  private bins = new Map<number, number[]>();
  private indexed = 0;
  private roofs = new Float32Array(N * N);
  private tex: THREE.DataTexture;
  private x0 = NaN;
  private z0 = NaN;
  /** The drawing under way: its corner and the buildings left. */
  private job: { x0: number; z0: number; ids: number[]; i: number } | null = null;

  constructor(game: Game) {
    this.pts = game.minimap_buildings();
    this.tall = game.building_heights();
    this.at = new Uint32Array(this.tall.length);
    for (let i = 0, o = 0; i < this.tall.length; i++) {
      this.at[i] = o;
      o += 1 + this.pts[o] * 2;
    }
    this.tex = new THREE.DataTexture(new Float32Array(N * N).fill(NONE), N, N, THREE.RedFormat, THREE.FloatType);
    this.tex.needsUpdate = true;
  }

  private static key = (x: number, z: number) => (Math.floor(x / BIN) + 4096) * 8192 + Math.floor(z / BIN) + 4096;

  /** Each frame: carry on with what is due for at most `ms`. `now`: finish it (a jump, a picture). */
  update(x: number, z: number, ms = 0.7, now = false) {
    const t = performance.now(), late = () => !now && performance.now() - t > ms;
    // Which buildings touch which square: once, in the first frames.
    while (this.indexed < this.tall.length) {
      const i = this.indexed++, o = this.at[i], n = this.pts[o];
      let ax = Infinity, az = Infinity, bx = -Infinity, bz = -Infinity;
      for (let k = 0; k < n; k++) {
        const px = this.pts[o + 1 + k * 2], pz = this.pts[o + 2 + k * 2];
        ax = Math.min(ax, px), bx = Math.max(bx, px), az = Math.min(az, pz), bz = Math.max(bz, pz);
      }
      for (let u = Math.floor(ax / BIN); u <= Math.floor(bx / BIN); u++)
        for (let v = Math.floor(az / BIN); v <= Math.floor(bz / BIN); v++) {
          const key = SkyOpen.key(u * BIN, v * BIN), l = this.bins.get(key);
          if (l) l.push(i);
          else this.bins.set(key, [i]);
        }
      if ((i & 63) === 0 && late()) return;
    }
    if (!this.job && !(Math.abs(x - this.x0 - SIZE / 2) < STRAY && Math.abs(z - this.z0 - SIZE / 2) < STRAY)) {
      const x0 = Math.round((x - SIZE / 2) / 16) * 16, z0 = Math.round((z - SIZE / 2) / 16) * 16, ids = new Set<number>();
      for (let u = Math.floor(x0 / BIN); u <= Math.floor((x0 + SIZE) / BIN); u++)
        for (let v = Math.floor(z0 / BIN); v <= Math.floor((z0 + SIZE) / BIN); v++) for (const i of this.bins.get(SkyOpen.key(u * BIN, v * BIN)) ?? []) ids.add(i);
      this.roofs.fill(NONE);
      this.job = { x0, z0, ids: [...ids], i: 0 };
    }
    const j = this.job;
    if (!j) return;
    while (j.i < j.ids.length) {
      this.draw(j.ids[j.i++], j.x0, j.z0);
      if ((j.i & 7) === 0 && late()) return;
    }
    (this.tex.image.data as unknown as Float32Array).set(this.roofs);
    this.tex.needsUpdate = true;
    SKY_U.tRoofs.value = this.tex;
    SKY_U.uRoofs.value.set((this.x0 = j.x0), (this.z0 = j.z0), 1 / SIZE, 1);
    this.job = null;
  }

  /** One building into the map: the cells whose middle its outline holds, row by row. */
  private draw(i: number, x0: number, z0: number) {
    const o = this.at[i], n = this.pts[o], P = this.pts;
    let az = Infinity, bz = -Infinity, mx = 0, mz = 0;
    for (let k = 0; k < n; k++) {
      const z = P[o + 2 + k * 2];
      az = Math.min(az, z), bz = Math.max(bz, z), (mx += P[o + 1 + k * 2]), (mz += z);
    }
    const top = terrainT(mx / n, mz / n) + this.tall[i];
    const xs: number[] = [];
    for (let r = Math.max(0, Math.ceil((az - z0) / CELL - 0.5)); r < N; r++) {
      const z = z0 + (r + 0.5) * CELL;
      if (z > bz) break;
      xs.length = 0;
      for (let k = 0, l = n - 1; k < n; l = k++) {
        const za = P[o + 2 + l * 2], zb = P[o + 2 + k * 2];
        if (za > z !== zb > z) xs.push(P[o + 1 + l * 2] + ((z - za) / (zb - za)) * (P[o + 1 + k * 2] - P[o + 1 + l * 2]));
      }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2)
        for (let c = Math.max(0, Math.ceil((xs[k] - x0) / CELL - 0.5)), e = Math.min(N - 1, Math.floor((xs[k + 1] - x0) / CELL - 0.5)); c <= e; c++) {
          const q = r * N + c;
          if (this.roofs[q] < top) this.roofs[q] = top;
        }
    }
  }

  /** Debug: the roof (m) over a place, and the state. */
  info(x: number, z: number) {
    const c = Math.floor((x - this.x0) / CELL), r = Math.floor((z - this.z0) / CELL);
    return { roof: this.roofs[r * N + c], on: SKY_U.uRoofs.value.w, buildings: this.tall.length, left: this.job ? this.job.ids.length - this.job.i : 0 };
  }
}
