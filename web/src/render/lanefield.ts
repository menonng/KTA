// Which of the open ground belongs to a back lane. In photographs of lanes (서교동, 연남동, 갈월동)
// one dark, patched asphalt runs from wall to wall; the open ground's brick pavers belong to the
// avenues' lots and to courtyards. The ground shader reads this field: a window of 6 m texels
// round the camera with the distance to the nearest lane's edge and how much nearer that is than
// a main road, worked out from the core's roads a slice a frame as the camera moves.
import * as THREE from 'three';
import type { Game } from '../wasm/kta_wasm.js';

const N = 160, CELL = 6, REACH = 24, MOVE = 150;
const blank = () => {
  const t = new THREE.DataTexture(new Uint8Array(N * N * 2), N, N, THREE.RGFormat);
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.generateMipmaps = false;
  t.needsUpdate = true;
  return t;
};

/** Uniforms of the ground material (world.ts groundShader). */
export const LANE = {
  tLane: { value: blank() },
  /** x0, z0, 1 / width (m), on (1) */
  uLaneBox: { value: new THREE.Vector4(0, 0, 0, 0) },
};

/** GLSL: 0..1, how far the ground at p is a lane's; and the lane's asphalt (needs HASH, GROUND_LIB). */
export const LANE_LIB = /* glsl */ `
uniform sampler2D tLane;
uniform vec4 uLaneBox;
float kLaneAt(vec2 p) {
  if (uLaneBox.w < 0.5) return 0.0;
  vec2 uv = (p - uLaneBox.xy) * uLaneBox.z;
  if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) return 0.0;
  vec2 t = textureLod(tLane, uv, 0.0).rg * 255.0;
  return smoothstep(-0.7, 0.7, t.r * 0.25 - 32.0) * (1.0 - smoothstep(10.0, 13.0, t.g * 0.1));
}
// A square-cut patch, at most one in each size m cell, in a share some of them: distance to its edge (m, under 0
// inside), and two chances of its own.
vec3 kCutPatch(vec2 p, float size, float some, float seed) {
  vec2 i = floor(p / size), f = (fract(p / size) - 0.5) * size;
  float h = kH2(i + seed), a = kH2(i + seed + 3.7), b = kH2(i + seed + 9.1), d = kH2(i + seed + 15.3);
  if (h > some) return vec3(9.0, 0.0, 0.0);
  float an = (a - 0.5) * 0.9 + (d > 0.5 ? 1.5708 : 0.0);
  f = mat2(cos(an), sin(an), -sin(an), cos(an)) * (f - (vec2(b, a) - 0.5) * size * 0.12);
  vec2 e = abs(f) - size * vec2(0.16 + 0.17 * b, 0.07 + 0.13 * d);
  return vec3(max(e.x, e.y), fract(h * 91.7), a);
}
// Old lane asphalt in world metres, the same on the carriageway and on the ground beside it: dark
// neutral grey, ragged overlays of other ages with a sealed edge, spills, dust. pf: pixel (m).
vec3 kLaneRoad(vec2 p, float pf, bool mid, out vec3 n) {
  float l = 1.0;
  n = vec3(0.0, 0.0, 1.0);
  if (mid) {
    vec3 c;
    kHex(0.0, p / 4.0, 1.0, c, n);
    vec3 mean = textureLod(tGroundA, vec3(0.5, 0.5, 0.0), 12.0).rgb;
    kCracks(c, n, mean, smoothstep(0.58, 0.68, kN(p * 0.06 + 31.0)));
    l = clamp(dot(c, vec3(0.333)) / max(dot(mean, vec3(0.333)), 0.01), 0.25, 1.8);
  }
  vec3 c = vec3(0.088, 0.087, 0.085) * mix(1.0, l, 0.85) * (0.86 + 0.28 * kN(p * 0.09 + 13.0)) * (0.93 + 0.14 * kN(p * 0.7 + 5.0));
  // overlays cut square and laid at different times (trenches and squares in the photographs, not islands): the
  // large ones darker or paler, the small ones darker, each with its sealed edge
  float ea = 0.015 + pf * 0.6;
  for (int i = 0; i < 2; i++) {
    vec3 t = kCutPatch(p, i == 0 ? 11.0 : 5.5, i == 0 ? 0.42 : 0.3, i == 0 ? 17.0 : 61.0);
    float on = 1.0 - smoothstep(-ea, ea, t.x);
    c *= mix(1.0, t.y < 0.68 ? 0.74 + 0.16 * t.z : 1.12 + 0.1 * t.z, on);
    c *= 1.0 - 0.38 * (1.0 - smoothstep(0.02, 0.05 + pf, abs(t.x))) * min(1.0, 0.06 / max(pf, 0.001));
  }
  // spills and drips, and the pale dust that gathers between
  float sp = smoothstep(0.76, 0.94, kN(p * 0.95 + 53.0)) * 0.2 + smoothstep(0.86, 0.94, kN(p * 4.7 + 13.0)) * 0.35 * (1.0 - smoothstep(0.05, 0.14, pf));
  c *= 1.0 - sp;
  c += vec3(0.010, 0.0092, 0.008) * smoothstep(0.5, 0.85, kN(p * 0.4 + 71.0)) * (0.6 + 0.8 * kN(p * 3.1));
  return c;
}
`;

const LANES = (k: number) => k === 4 || k === 5;
const MAIN = (k: number) => k === 1 || k === 2 || k === 3 || k === 6 || k === 8 || k === 10;

export class LaneField {
  private at: [number, number] = [Infinity, Infinity];
  private work: Generator<void, void, void> | null = null;
  private spare = blank();
  ms = 0;
  constructor(private game: Game) {}

  update(x: number, z: number, all = false) {
    if (!this.work && Math.hypot(x - this.at[0], z - this.at[1]) > MOVE) {
      this.at = [x, z];
      this.work = this.paint(x, z);
    }
    if (!this.work) return;
    const t0 = performance.now();
    do {
      if (this.work.next().done) { this.work = null; break; }
    } while (all || performance.now() - t0 < 0.7);
    this.ms = Math.max(this.ms, performance.now() - t0);
  }

  private *paint(x: number, z: number): Generator<void, void, void> {
    const x0 = (Math.round(x / CELL) - N / 2) * CELL, z0 = (Math.round(z / CELL) - N / 2) * CELL;
    const lane = new Float32Array(N * N).fill(REACH), main = new Float32Array(N * N).fill(REACH);
    const r = this.game.roads_near(x, z, (N * CELL) / Math.SQRT2 + 150);
    yield;
    let n = 0;
    for (let i = 0; i < r.length; ) {
      const kind = r[i] & 15, half = r[i + 1] / 2, m = r[i + 2], p = i + 3;
      i += 3 + m * 2;
      const f = LANES(kind) ? lane : MAIN(kind) ? main : null;
      if (!f) continue;
      for (let k = 0; k + 1 < m; k++) {
        const ax = r[p + k * 2], az = r[p + k * 2 + 1], dx = r[p + k * 2 + 2] - ax, dz = r[p + k * 2 + 3] - az, l2 = dx * dx + dz * dz || 1e-6;
        const R = REACH + half;
        const i0 = Math.max(0, Math.ceil((Math.min(ax, ax + dx) - R - x0) / CELL - 0.5)), i1 = Math.min(N - 1, Math.floor((Math.max(ax, ax + dx) + R - x0) / CELL - 0.5));
        const j0 = Math.max(0, Math.ceil((Math.min(az, az + dz) - R - z0) / CELL - 0.5)), j1 = Math.min(N - 1, Math.floor((Math.max(az, az + dz) + R - z0) / CELL - 0.5));
        for (let j = j0; j <= j1; j++)
          for (let q = i0; q <= i1; q++) {
            const px = x0 + (q + 0.5) * CELL - ax, pz = z0 + (j + 0.5) * CELL - az;
            const t = Math.max(0, Math.min(1, (px * dx + pz * dz) / l2));
            const d = Math.hypot(px - dx * t, pz - dz * t) - half;
            if (d < f[j * N + q]) f[j * N + q] = d;
          }
        if ((n += (i1 - i0 + 1) * (j1 - j0 + 1)) > 2500) { n = 0; yield; }
      }
    }
    const a = this.spare.image.data as Uint8Array;
    for (let k = 0; k < N * N; k++) {
      // (a main road's forecourts reach as far as a lane's: the nearer edge has the ground)
      a[k * 2] = Math.max(0, Math.min(255, Math.round((main[k] - lane[k] + 32) * 4)));
      a[k * 2 + 1] = Math.max(0, Math.min(255, Math.round(lane[k] * 10)));
      if (k % 6400 === 6399) yield;
    }
    const t = this.spare;
    this.spare = LANE.tLane.value;
    t.needsUpdate = true;
    LANE.tLane.value = t;
    LANE.uLaneBox.value.set(x0, z0, 1 / (N * CELL), 1);
  }
}
