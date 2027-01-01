// What grows on the open ground of the whole map, coarse (data/<region>.wild.binz: tools/world/wildground.py, 12 m cells).
// The parks and open areas are built near the player only (render/parks.ts, render/plains.ts: 380 m); past that, and where
// nobody mapped anything between them and the last houses, a hillside or a field was drawn as the city's paving. The
// ground shader paints these with it. Four weights a cell (grass, woods, soil, water), so that it blends and has mipmaps.
import * as THREE from 'three';
import { fetchBinz } from '../net';

const blank = () => { const t = new THREE.DataTexture(new Uint8Array(4), 1, 1); t.needsUpdate = true; return t; };
/** Uniforms of the ground material (world.ts groundShader). */
export const WILD = {
  tWild: { value: blank() as THREE.DataTexture },
  /** x0, z0, 1 / width, 1 / depth (m); nothing while the third is 0. */
  uWild: { value: new THREE.Vector4() },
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
float kWild(vec2 p, vec2 pw, out vec3 c) {
  c = vec3(0.0);
  if (uWild.z <= 0.0) return 0.0;
  // (the cells' corners worn off: looked up a little aside)
  vec2 uv = (p + (vec2(kN(p * 0.11 + 1.7), kN(p * 0.11 + 31.3)) - 0.5) * 16.0 - uWild.xy) * uWild.zw;
  if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) return 0.0;
  vec4 w = texture(tWild, uv);
  float s = w.r + w.g + w.b + w.a;
  if (s < 0.02) return 0.0;
  float n = kN(p * 0.045 + 9.0), m = kN(p * 0.23 + 4.0) * 0.7 + kN(p * 0.61 + 8.0) * 0.3, g = uVegGrass.x;
  // the woods in crowns: pines green, the oaks between them with the year (as the wooded hills of world.ts)
  vec3 oak = g < 0.0 ? mix(vec3(0.115, 0.085, 0.042), vec3(0.105, 0.082, 0.062), -g) : mix(vec3(0.115, 0.085, 0.042), vec3(0.05, 0.085, 0.022), g);
  vec3 wood = mix(vec3(0.03, 0.05, 0.026), oak, smoothstep(0.4, 0.62, m * 0.6 + n * 0.4)) * (0.5 + 0.6 * kN(p * 0.19 + 5.0) + 0.45 * mix(kN(p * 0.9 + 2.0), 0.5, smoothstep(0.4, 2.5, max(pw.x, pw.y))));
  vec3 soil = mix(vec3(0.2, 0.15, 0.095), vec3(0.27, 0.22, 0.15), n) * (0.85 + 0.3 * m);
  c = (kLawn(p, pw) * w.r + wood * w.g + soil * w.b + vec3(0.03, 0.045, 0.04) * w.a) / s;
  return smoothstep(0.3, 0.6, s + (kN(p * 0.35 + 15.0) - 0.5) * 0.3);
}
`;
