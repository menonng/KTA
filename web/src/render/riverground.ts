// The Han's field for the street-level ground (world.ts groundShader) and the water: signed
// distance to the bank's top edge and the riverside parks, one texel per 4 m
// (data/<region>.riversdf.png, tools/world/river_geo.py). Until it is loaded uRvBox.z is 0 and
// nothing changes. Over the river (d > 0) the ground is not drawn (render/hanriver.ts builds what
// is below: banks, water, islands, bridges); inside a riverside park it is lawn.
import * as THREE from 'three';
import { VEG } from './seasonveg';

export const RIVER = {
  tRiver: { value: null as THREE.Texture | null },
  /** x0, z0, 1 / width (m), 1 / height (m); z = 0 while there is no river */
  uRvBox: { value: new THREE.Vector4(0, 0, 0, 0) },
  /** The grass's season (render/seasonveg.ts). */
  uVegGrass: VEG.uVegGrass,
};

export function setRiverField(tex: THREE.Texture, box: number[]) {
  RIVER.tRiver.value = tex;
  RIVER.uRvBox.value.set(box[0], box[1], 1 / (box[2] - box[0]), 1 / (box[3] - box[1]));
}

/** GLSL (needs world.ts HASH: kH2, kN). */
export const RIVER_LIB = /* glsl */ `
uniform sampler2D tRiver;
uniform vec4 uRvBox;
uniform vec4 uVegGrass;
// x: signed distance to the Han's bank top (m, > 0 over the river), y: riverside park 0..1
vec2 kRiver(vec2 p) {
  if (uRvBox.z <= 0.0) return vec2(-32.0, 0.0);
  vec2 uv = (p - uRvBox.xy) * uRvBox.zw;
  if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) return vec2(-32.0, 0.0);
  vec3 t = texture(tRiver, uv).rgb;
  return vec2((t.r * 255.0 - 128.0) * 0.25, t.b);
}
// Mown lawn of the riverside parks (한강공원 잔디밭): blades below a pixel settle to their mean,
// worn and dry patches, mowing stripes faintly.
vec3 kLawn(vec2 p, vec2 pw) {
  float n1 = kN(p * 0.045 + 11.0), n2 = kN(p * 0.5 + 3.0);
  vec3 c = mix(vec3(0.062, 0.092, 0.03), vec3(0.11, 0.13, 0.05), n1);
  c *= 0.86 + 0.28 * n2;
  float dry = smoothstep(0.6, 0.82, kN(p * 0.09 + 7.0));
  c = mix(c, vec3(0.19, 0.16, 0.09), dry * 0.55);
  float stripe = step(0.5, fract(p.x / 3.0 + 0.2 * kN(p * 0.02)));
  c *= 0.96 + 0.06 * stripe;
  float f = 1.0 - smoothstep(0.015, 0.05, max(pw.x, pw.y));
  float bl = kH2(floor(p * 45.0));
  c *= mix(1.0, 0.72 + 0.56 * bl, f);
  // the season (render/seasonveg.ts): dormant straw in winter, fresher in spring, deep in summer
  float g = uVegGrass.x;
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  if (g < 0.0) c = mix(c, l * vec3(3.3, 2.5, 1.15), -g * 0.85);
  else c = mix(c, c * mix(vec3(0.95, 1.12, 0.8), vec3(1.2, 1.28, 0.85), uVegGrass.y), g);
  return c;
}
`;
