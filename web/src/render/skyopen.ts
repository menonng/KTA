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
// The walk itself is baked (`BAKED`): each time the map is drawn, how high the roofs stand is worked out
// once for every cell, in eight directions and at eight heights over the ground, into a small volume, two
// slices a frame. A pixel then reads the volume twice instead of the map 24 times, and what it reads is the
// mean of many more lines (256 looks a cell and height), so there is no pattern left for the blur to hide.
// `?nobake`: the walk in every pixel, as before.
//
// The map covers SIZE metres and is drawn afresh, a slice of a frame's time at a go, when the player
// has walked on. Heights are those of the drawn land (render/terrain.ts). `?nosky`: off.
import * as THREE from 'three';
import type { Game } from '../wasm/kta_wasm';
import { Q } from '../settings';
import { terrainT } from './terrain';

export const SKY_ON = Q.ao && Q.shader >= 2 && !(typeof location !== 'undefined' && new URLSearchParams(location.search).has('nosky'));

const BAKED = SKY_ON && !new URLSearchParams(location.search).has('nobake');
/** Heights over the ground the volume holds, k = 0..7: 4 (2^(0.65 k) - 1) = 0, 2, 6, 11, 20, 34, 56, 90 m. */
const LEVELS = 8;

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
  /** Baked: elevation of the roofs (1 = straight up), directions 0..3 in the lower half, 4..7 in the upper. */
  tHorizon: { value: null as THREE.Texture | null },
};
SKY_U.tRoofs.value.needsUpdate = true;

/**
 * skyOpen(world point, world normal, turn 0..1): light of the sky and of the houses that hide it, over what
 * the sky's image alone gives. Four directions a pixel, turned over the 4 x 4 pattern the blur averages.
 */
const WALK = /* glsl */ `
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
  float seen = mix(0.34, 1.0, s), usual = mix(0.34, 1.0, mix(0.48, 0.82, clamp(n.y, 0.0, 1.0)));
  vec2 e = abs((p.xz - uRoofs.xy) * uRoofs.z - 0.5) * 2.0;
  return mix(clamp(seen / usual, 0.5, 1.12), 1.0, smoothstep(0.75, 0.98, max(e.x, e.y)));
}
`;

const LOOK = /* glsl */ `
uniform highp sampler2D tRoofs;
uniform highp sampler3D tHorizon;
uniform vec4 uRoofs;
float skyOpen(vec3 p, vec3 n, float turn) {
  if (uRoofs.w < 0.5) return 1.0;
  vec2 nh = n.xz;
  float side = length(nh);
  p.xz += side > 0.2 ? nh / side * 1.6 : vec2(0.0); // (off the wall's own cell)
  vec2 q = (p.xz - uRoofs.xy) * uRoofs.z;
  if (q.x < 0.004 || q.y < 0.004 || q.x > 0.996 || q.y > 0.996) return 1.0;
  vec2 rg = texelFetch(tRoofs, ivec2(q * ${N.toFixed(1)}), 0).rg;
  if (rg.r > p.y + 1.0) return 1.0; // under a roof: not a matter of the street
  float k = clamp(log2(1.0 + max(p.y - rg.g, 0.0) / 4.0) / 0.65, 0.0, ${(LEVELS - 1).toFixed(1)}) + 0.5;
  vec4 e0 = textureLod(tHorizon, vec3(q, k / ${(LEVELS * 2).toFixed(1)}), 0.0) * 1.5707963;
  vec4 e1 = textureLod(tHorizon, vec3(q, (k + ${LEVELS.toFixed(1)}) / ${(LEVELS * 2).toFixed(1)}), 0.0) * 1.5707963;
  float flat_ = max(n.y, 0.0);
  const vec4 CA = vec4(0.92388, 0.38268, -0.38268, -0.92388), SA = vec4(0.38268, 0.92388, 0.92388, 0.38268);
  vec4 w0 = max(CA * nh.x + SA * nh.y, 0.0), w1 = max(-CA * nh.x - SA * nh.y, 0.0);
  vec4 c0 = cos(e0), c1 = cos(e1);
  float s = flat_ * (dot(c0, c0) + dot(c1, c1)) + dot(w0, 1.5707963 - e0 - sin(e0) * c0) + dot(w1, 1.5707963 - e1 - sin(e1) * c1);
  float w = flat_ * 8.0 + (dot(w0, vec4(1.0)) + dot(w1, vec4(1.0))) * 1.5707963;
  if (w < 0.1) return 1.0;
  s /= w;
  // What hides the sky returns a part of its light. The image has houses up to about 25 degrees already.
  float seen = mix(0.34, 1.0, s), usual = mix(0.34, 1.0, mix(0.48, 0.82, clamp(n.y, 0.0, 1.0)));
  vec2 e = abs(q - 0.5) * 2.0;
  return mix(clamp(seen / usual, 0.5, 1.12), 1.0, smoothstep(0.75, 0.98, max(e.x, e.y)));
}
`;
export const skyOpenGlsl = BAKED ? LOOK : WALK;

/** The volume's drawing, slice by slice. */
class Bake {
  private rts: THREE.WebGL3DRenderTarget[];
  private back = 0;
  private slice = LEVELS * 2;
  private at = new THREE.Vector4();
  private roofs: THREE.Texture | null = null;
  private scene = new THREE.Scene();
  private cam = new THREE.Camera();
  private mat = new THREE.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: { tRoofs: { value: null }, uK: { value: 0 }, uHalf: { value: 0 } },
    vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: /* glsl */ `
uniform highp sampler2D tRoofs;
uniform float uK, uHalf;
float roof(vec2 c) {
  return c.x < 0.0 || c.y < 0.0 || c.x >= ${N.toFixed(1)} || c.y >= ${N.toFixed(1)} ? ${NONE.toFixed(1)} : texelFetch(tRoofs, ivec2(c), 0).r;
}
void main() {
  vec2 c = gl_FragCoord.xy;
  float h = 4.0 * (exp2(0.65 * uK) - 1.0) + 0.3, y = texelFetch(tRoofs, ivec2(c), 0).g + h;
  // A cell with a house at this height takes its open neighbour's: it is read only in a blend with that.
  if (roof(c) > y + 1.0) {
    vec2 o = c;
    for (int i = 0; i < 16; i++) {
      float a = float(i) * 0.7853982, r = i < 8 ? 1.0 : 2.0;
      vec2 t = c + floor(vec2(cos(a), sin(a)) * r + 0.5);
      if (roof(t) <= y + 1.0) { o = t; break; }
    }
    c = o;
  }
  vec4 el = vec4(0.0);
  for (int i = 0; i < 4; i++)
    for (int s = 0; s < 4; s++) {
      float a = (uHalf * 4.0 + float(i) + (float(s) + 0.5) * 0.25) * 0.7853982, up = 0.0;
      vec2 d = vec2(cos(a), sin(a)) / ${CELL.toFixed(1)};
      for (int j = 0; j < 8; j++) {
        float r = (j == 0 ? 2.4 : j == 1 ? 4.2 : j == 2 ? 6.6 : j == 3 ? 10.0 : j == 4 ? 15.5 : j == 5 ? 24.0 : j == 6 ? 37.0 : 57.0) * (0.86 + 0.09 * float(s));
        up = max(up, (roof(c + d * r) - y) / r);
      }
      el[i] += atan(up);
    }
  gl_FragColor = el / (4.0 * 1.5707963);
}`,
  });

  constructor() {
    this.rts = [0, 1].map(() => new THREE.WebGL3DRenderTarget(N, N, LEVELS * 2, { type: THREE.UnsignedByteType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, generateMipmaps: false }));
    const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat);
    q.frustumCulled = false;
    this.scene.add(q);
  }

  /** A new map: its volume is due. */
  start(roofs: THREE.Texture, x0: number, z0: number) {
    this.roofs = roofs;
    this.at.set(x0, z0, 1 / SIZE, 1);
    this.slice = 0;
  }

  step(r: THREE.WebGLRenderer, slices: number) {
    if (this.slice >= LEVELS * 2) return;
    const prev = r.getRenderTarget(), rt = this.rts[this.back], u = this.mat.uniforms;
    u.tRoofs.value = this.roofs;
    for (let i = 0; i < slices && this.slice < LEVELS * 2; i++, this.slice++) {
      u.uK.value = this.slice % LEVELS;
      u.uHalf.value = Math.floor(this.slice / LEVELS);
      r.setRenderTarget(rt, this.slice);
      r.render(this.scene, this.cam);
    }
    r.setRenderTarget(prev);
    if (this.slice < LEVELS * 2) return;
    SKY_U.tRoofs.value = this.roofs!;
    SKY_U.tHorizon.value = rt.texture;
    SKY_U.uRoofs.value.copy(this.at);
    this.back ^= 1;
  }
}
const bake = BAKED ? new Bake() : null;
/** Before the occlusion pass, each frame: the baking under way, a part of it (`all` of it for a picture). */
let rush = false;
export function bakeSky(r: THREE.WebGLRenderer) {
  bake?.step(r, rush ? LEVELS * 2 : 2);
  rush = false;
}

export class SkyOpen {
  private pts: Float32Array;
  private tall: Float32Array;
  /** Start of each building's points in `pts`, and how many. */
  private at: Uint32Array;
  private bins = new Map<number, number[]>();
  private indexed = 0;
  /** Baked: roof and ground of every cell; else the roof. */
  private wide = BAKED ? 2 : 1;
  private roofs = new Float32Array(N * N * this.wide);
  private texs: THREE.DataTexture[];
  private cur = 0;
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
    // (two: the volume in use keeps its own map until the next is baked)
    this.texs = (BAKED ? [0, 1] : [0]).map(() => {
      const t = new THREE.DataTexture(new Float32Array(N * N * this.wide).fill(NONE), N, N, BAKED ? THREE.RGFormat : THREE.RedFormat, THREE.FloatType);
      t.needsUpdate = true;
      return t;
    });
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
    if (BAKED) this.ground(j.x0, j.z0);
    const tex = this.texs[(this.cur = (this.cur + 1) % this.texs.length)];
    (tex.image.data as unknown as Float32Array).set(this.roofs);
    tex.needsUpdate = true;
    this.x0 = j.x0;
    this.z0 = j.z0;
    if (bake) {
      bake.start(tex, j.x0, j.z0);
      rush ||= now;
    } else {
      SKY_U.tRoofs.value = tex;
      SKY_U.uRoofs.value.set(j.x0, j.z0, 1 / SIZE, 1);
    }
    this.job = null;
  }

  /** The land under every cell, from its heights 8 m apart. */
  private ground(x0: number, z0: number) {
    const S = 4, M = N / S + 1, g = new Float32Array(M * M), R = this.roofs;
    for (let i = 0; i < M * M; i++) g[i] = terrainT(x0 + (i % M) * S * CELL, z0 + Math.floor(i / M) * S * CELL);
    for (let r = 0; r < N; r++) {
      const v = (r + 0.5) / S, a = Math.floor(v), fv = v - a;
      for (let c = 0; c < N; c++) {
        const u = (c + 0.5) / S, b = Math.floor(u), fu = u - b, k = a * M + b;
        R[(r * N + c) * 2 + 1] = (g[k] * (1 - fu) + g[k + 1] * fu) * (1 - fv) + (g[k + M] * (1 - fu) + g[k + M + 1] * fu) * fv;
      }
    }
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
          const q = (r * N + c) * this.wide;
          if (this.roofs[q] < top) this.roofs[q] = top;
        }
    }
  }

  /** How closed in a place is: the share of twelve lines out of it that meet a house within 9 m, half for 18 m. */
  walls(x: number, z: number, y: number) {
    let s = 0;
    for (let i = 0; i < 12; i++) {
      const a = i * 0.5236, dx = Math.cos(a), dz = Math.sin(a);
      for (const r of [5, 9, 18]) {
        const c = Math.floor((x + dx * r - this.x0) / CELL), q = Math.floor((z + dz * r - this.z0) / CELL);
        if (c < 0 || q < 0 || c >= N || q >= N || !(this.roofs[(q * N + c) * this.wide] > y + 4)) continue;
        s += r > 9 ? 0.5 : 1;
        break;
      }
    }
    return s / 12;
  }

  /** Debug: the roof (m) over a place, and the state. */
  info(x: number, z: number) {
    const c = Math.floor((x - this.x0) / CELL), r = Math.floor((z - this.z0) / CELL);
    return { roof: this.roofs[(r * N + c) * this.wide], on: SKY_U.uRoofs.value.w, baked: BAKED, buildings: this.tall.length, left: this.job ? this.job.ids.length - this.job.i : 0 };
  }
}
