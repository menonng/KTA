// What grows on the open ground of the whole map, coarse (data/<region>.wild.binz: tools/world/wildground.py, 12 m cells).
// The parks and open areas are built near the player only (render/parks.ts, render/plains.ts: 380 m); past that, and where
// nobody mapped anything between them and the last houses, a hillside or a field was drawn as the city's paving. The
// ground shader paints these with it. Four weights a cell (grass, woods, soil, water), so that it blends and has mipmaps.
import * as THREE from 'three';
import { fetchBinz } from '../net';
import { N_KINDS } from '../sim/phenology';
import { VEG } from './seasonveg';

const blank = () => { const t = new THREE.DataTexture(new Uint8Array(4), 1, 1); t.needsUpdate = true; return t; };
/** Uniforms of the ground material (world.ts groundShader). */
export const WILD = {
  tWild: { value: blank() as THREE.DataTexture },
  /** x0, z0, 1 / width, 1 / depth (m); nothing while the third is 0. */
  uWild: { value: new THREE.Vector4() },
  /** The trees' leaves today (render/seasonveg.ts). */
  uVegA: VEG.uVegA,
  uVegB: VEG.uVegB,
};
/** Class -> weights: grass, woods, soil, water. */
const MIX: Record<number, readonly [number, number, number, number]> = {
  1: [255, 0, 0, 0], 2: [20, 0, 235, 0], 3: [0, 255, 0, 0], 4: [110, 60, 85, 0], 5: [255, 0, 0, 0],
  7: [0, 0, 255, 0], 8: [10, 0, 245, 0], 9: [0, 0, 0, 255], 10: [120, 90, 45, 0],
};

/** After the first frames. */
export async function loadWild(region: string) {
  const b = await fetchBinz(`data/${region}.wild.binz`).catch(() => null);
  if (!b) return;
  const [x0, z0, w, h, cell] = new Int32Array(b, 0, 5), c = new Uint8Array(b, 20), px = new Uint8Array(w * h * 4);
  for (let i = 0; i < c.length; i++) {
    const m = MIX[c[i]];
    if (m) px.set(m, i * 4);
    if ((i & 262143) === 262143) await new Promise((r) => setTimeout(r));
  }
  const t = new THREE.DataTexture(px, w, h);
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.onUpdate = () => { t.image = { data: null as unknown as Uint8Array<ArrayBuffer>, width: w, height: h }; t.onUpdate = null; };
  t.needsUpdate = true;
  WILD.tWild.value.dispose();
  WILD.tWild.value = t;
  WILD.uWild.value.set(x0, z0, 1 / (w * cell), 1 / (h * cell));
}

/** GLSL: how much of the ground at p is not paved, and its colour (needs GROUND_LIB's kN, kLawn, uVegGrass). */
export const WILD_LIB = /* glsl */ `
uniform sampler2D tWild;
uniform vec4 uWild;
uniform vec4 uVegA[${N_KINDS}];
uniform vec4 uVegB[${N_KINDS}];
// A wood from above, crown by crown (about 6 m): pines in clumps green the year round, the oaks between them as the
// season has them (bare: grey-brown twigs over the leaf litter), each crown a little apart and lit on its upper side.
vec3 kWoodTop(vec2 p, vec2 pw) {
  vec4 A = uVegA[8], B = uVegB[8];
  vec3 oak = mix(vec3(0.12, 0.092, 0.062), mix(A.rgb, B.rgb, B.w) * 0.62, clamp(A.w, 0.0, 1.0));
  vec3 pine = vec3(0.027, 0.045, 0.021);
  float far = smoothstep(1.2, 4.0, max(pw.x, pw.y)), big = kN(p * 0.021 + 3.0) * 0.6 + kN(p * 0.07 + 9.0) * 0.4;
  float share = smoothstep(0.5, 0.66, big);
  vec3 mean = mix(oak, pine, share * 0.8 + 0.1) * (0.7 + 0.3 * kN(p * 0.05 + 5.0));
  if (far >= 1.0) return mean;
  // (ragged: the crowns' edges pushed about by a coarse and a fine noise)
  vec2 r = p + (vec2(kN(p * 0.42 + 1.0), kN(p * 0.42 + 41.0)) - 0.5) * 3.4 + (vec2(kN(p * 1.9 + 5.0), kN(p * 1.9 + 61.0)) - 0.5) * 1.5;
  vec2 q = r / 5.0, i = floor(q - 0.5);
  float best = 9.0;
  vec2 at = vec2(0.0), id = vec2(0.0);
  for (int k = 0; k < 4; k++) {
    vec2 c = i + vec2(float(k & 1), float(k >> 1)), o = c + 0.5 + (kH22(c + 7.0) - 0.5) * 0.7;
    float d = dot(q - o, q - o) * (0.8 + 0.5 * kH2(c + 19.0));
    if (d < best) { best = d; at = q - o; id = c; }
  }
  float h = kH2(id + 3.0), t = kH2(id + 11.0);
  vec3 c = mix(oak, pine, step(h, share * 0.8 + 0.1)) * (0.75 + 0.5 * t);
  // the crown's own round: dark where it meets the next, light towards the south-west
  c *= (1.15 - 1.5 * min(best, 0.5)) * (1.0 + 0.5 * dot(at, vec2(-0.6, 0.8))) * (0.55 + 0.5 * kN(p * 1.3 + 2.0) + 0.45 * kN(p * 3.7));
  // gaps, the litter in the shade below
  c = mix(c, vec3(0.05, 0.036, 0.02), smoothstep(0.62, 0.78, kN(p * 0.33 + 17.0) + best * 0.35));
  return mix(c, mean, far);
}
float kWild(vec2 p, vec2 pw, out vec3 c) {
  c = vec3(0.0);
  if (uWild.z <= 0.0) return 0.0;
  // (the cells' corners worn off: looked up a little aside)
  vec2 uv = (p + (vec2(kN(p * 0.11 + 1.7), kN(p * 0.11 + 31.3)) - 0.5) * 16.0 - uWild.xy) * uWild.zw;
  if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) return 0.0;
  vec4 w = texture(tWild, uv);
  float s = w.r + w.g + w.b + w.a;
  if (s < 0.02) return 0.0;
  float n = kN(p * 0.045 + 9.0), m = kN(p * 0.23 + 4.0) * 0.7 + kN(p * 0.61 + 8.0) * 0.3;
  vec3 wood = kWoodTop(p, pw);
  vec3 soil = mix(vec3(0.2, 0.15, 0.095), vec3(0.27, 0.22, 0.15), n) * (0.85 + 0.3 * m);
  c = (kLawn(p, pw) * w.r + wood * w.g + soil * w.b + vec3(0.03, 0.045, 0.04) * w.a) / s;
  return smoothstep(0.3, 0.6, s + (kN(p * 0.35 + 15.0) - 0.5) * 0.3);
}
`;
