// The shadows of the low clouds on the ground (높음·최상): the sun's light on every lit surface is
// held back where a cloud of the painted sky (render/skypano.ts) stands between it and the sun. Same
// noise, same drift, same place, so the sun goes in when the cloud one sees reaches it, a street lies
// in the light while the hills behind it are in the shade, and the patches cross the river with the
// wind. Three looks at a noise per lit pixel, no texture and no pass.
import * as THREE from 'three';
import { PANO_ON } from './skypano';
import { TERRAIN_U } from './terrain';

/** Height of the cloud base (m): the panorama counts in it. */
export const CLOUD_BASE = 1300;

const U = {
  /** cover, how much of the sun goes, drift now (x, z). */
  ktaCloudA: { value: new THREE.Vector4() },
  /** From the ground to the cloud that hides the sun (cloud-base heights), and over the base height. */
  ktaCloudB: { value: new THREE.Vector3(0, 0, 1 / CLOUD_BASE) },
};

export function cloudShade(cover: number, strength: number, sun: THREE.Vector3, wind: THREE.Vector2, time: number) {
  U.ktaCloudA.value.set(cover, strength, wind.x * time, wind.y * time);
  const k = 1.22 / Math.max(sun.y, 0.08);
  U.ktaCloudB.value.set(sun.x * k, sun.z * k, 1 / CLOUD_BASE);
}

const FN = /* glsl */ `
uniform vec4 ktaCloudA;
uniform vec3 ktaCloudB;
vec2 ktaCGrad(vec2 i) {
  vec3 p = fract(i.xyx * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yzx + 33.33);
  return fract((p.xx + p.yz) * p.zy) * 2.0 - 1.0;
}
float ktaCNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p), u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float a = dot(ktaCGrad(i), f), b = dot(ktaCGrad(i + vec2(1.0, 0.0)), f - vec2(1.0, 0.0));
  float c = dot(ktaCGrad(i + vec2(0.0, 1.0)), f - vec2(0.0, 1.0)), d = dot(ktaCGrad(i + vec2(1.0, 1.0)), f - vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y) * 1.6;
}
// The plan of the heaps, as kCumulus has it (render/skypano.ts).
float ktaCloudSun(vec3 wp) {
  if (ktaCloudA.y < 0.01) return 1.0;
  vec2 p = (wp.xz * ktaCloudB.z + ktaCloudB.xy) * 1.35 + ktaCloudA.zw;
  float f = ktaCNoise(p * 0.8) * 1.25 + 0.42 * ktaCNoise(mat2(0.8, -0.6, 0.6, 0.8) * p * 1.9 + 4.0);
  float plan = f * 0.5 + 0.44 - (1.0 - ktaCloudA.x * (0.35 + 1.3 * (ktaCNoise(p * 0.22 + 31.0) * 0.5 + 0.5)));
  return 1.0 - ktaCloudA.y * smoothstep(0.02, 0.26, plan);
}
`;

/** Once, before any material is compiled. */
export function installCloudShade() {
  if (!PANO_ON) return;
  const call = 'getDirectionalLightInfo( directionalLight, directLight );', c = THREE.ShaderChunk;
  if (!c.lights_fragment_begin.includes(call)) throw new Error('three changed: lights_fragment_begin');
  Object.assign(TERRAIN_U, U);
  c.lights_fragment_begin = c.lights_fragment_begin.replace(call, `${call}
    if ( UNROLLED_LOOP_INDEX == 0 ) directLight.color *= ktaCloudSun( cameraPosition - ( vec4( vViewPosition, 0.0 ) * viewMatrix ).xyz );`);
  c.lights_pars_begin = `${c.lights_pars_begin}\n${FN}`;
}
