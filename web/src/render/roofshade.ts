// Shade under a great open roof. The sky's light in this game reaches every surface alike, so the
// steps under Yongsan's canopy were as pale as the square before it, while in photographs they are
// nearly black and people on them silhouettes. Here the light of the sky falls off with the way in
// from the roof's open edge, and what turns its back to the opening gets least. Everything lit
// takes part (steps, benches, people, pigeons): a few lines added once to a shared three.js chunk,
// with one roof's place in two uniforms shared by all materials, so no program is added. Lamps and
// the sun's own rays (which have their shadows) are left as they are. The fall-off is an estimate
// by eye, not a measurement.
import * as THREE from 'three';

/** Foot of the climb x, z and the way in; front edge, where it is darkest, right edge, height (0: no roof). */
const A = { value: new THREE.Vector4(0, 0, 1, 0) }, B = { value: new THREE.Vector4(0, 1, 0, 0) };
const LIT = ['standard', 'physical', 'lambert', 'phong', 'toon'] as const;
/** Sky light left on a level floor deep under the roof. */
export const DEEP = 0.13;
let on = false;

/** Call once, before the first shader is compiled. */
export function installRoofShade() {
  if (on) return;
  on = true;
  for (const k of LIT) { const u = THREE.ShaderLib[k].uniforms as Record<string, THREE.IUniform>; u.uKtaRoofA = { value: A.value }; u.uKtaRoofB = { value: B.value }; }
  THREE.ShaderChunk.lights_pars_begin += '\nuniform vec4 uKtaRoofA, uKtaRoofB;\n';
  THREE.ShaderChunk.lights_fragment_end += /* glsl */ `
if (uKtaRoofB.w > 0.0) {
  mat3 kRfV = transpose(mat3(viewMatrix));
  vec3 kRfP = ktaLocal(cameraPosition + kRfV * geometryPosition) - vec3(uKtaRoofA.x, 0.0, uKtaRoofA.y);
  float kRfL = dot(kRfP.xz, uKtaRoofA.zw), kRfO = dot(kRfP.xz, vec2(-uKtaRoofA.w, uKtaRoofA.z));
  if (kRfL > uKtaRoofB.x && kRfL < 38.0 && kRfO > uKtaRoofB.z - 3.0 && kRfO < 26.0 && kRfP.y > -1.0 && kRfP.y < uKtaRoofB.w) {
    float kRfF = dot((kRfV * geometryNormal).xz, uKtaRoofA.zw);
    float kRfS = mix(1.0, ${DEEP}, smoothstep(uKtaRoofB.x, uKtaRoofB.y, kRfL)) * (1.0 - 0.6 * kRfF * smoothstep(uKtaRoofB.x, uKtaRoofB.x + 12.0, kRfL));
    kRfS = mix(1.0, min(kRfS, 1.0), smoothstep(uKtaRoofB.z - 3.0, uKtaRoofB.z + 1.5, kRfO) * (1.0 - smoothstep(34.0, 38.0, kRfL)) * (1.0 - smoothstep(18.0, 26.0, kRfO)));
    reflectedLight.indirectDiffuse *= kRfS;
    reflectedLight.indirectSpecular *= kRfS;
  }
}
`;
}

/** The roof to shade under (one at a time: only one such canopy stands so far). */
export function setRoof(r: { foot: [number, number]; up: [number, number]; front: number; deep: number; side: number; y: number }) {
  A.value.set(r.foot[0], r.foot[1], r.up[0], r.up[1]);
  B.value.set(r.front, r.deep, r.side, r.y);
}
