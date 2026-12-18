// Snow lying on things: the roofs, bonnets and windscreens of cars, benches, bollards, outdoor
// air-conditioning units, awnings, the tops of sign boxes and the wires, as the ground holds it
// (sim/climate.ts `Ground.snow`, the pavements' cover `SURFACE.uSnow`).
//
// No program of its own. The code is added once to two shared three.js chunks (every lit
// material's text changes the same way), and a material takes part through a uniform, not a
// define: every lit material has `uKtaSnowTop`, pointing at OFF unless `snowTop(m)` pointed it at
// the live value. The material's program cache key is left as it was, so a snowy and a bare
// material of the same kind share one program (three calls onBeforeCompile once per material
// and program, which is where the uniform is swapped).
//
// The ground, the facades (KTA_Q) and the planting (render/seasonveg.ts) draw their own snow and
// never take this. Skinned meshes (people) are left out by the chunk.
import * as THREE from 'three';
import { SURFACE } from './surface';

/** Uniform values (plain objects: three's uniform cloning keeps them by reference). */
const OFF = { x: 0, y: 0, z: 0, w: 0 };
/** x: cover on flat tops (0..1.5), y: this frame's sheltered gate already applied, z: unused. */
const LIVE = { x: 0, y: 0, z: 0, w: 0 };
/** Half the cover: tops under a little shelter (awnings' arms, wires that shed it). */
const HALF = { x: 0, y: 0, z: 0, w: 0 };

const LIT = ['standard', 'physical', 'lambert', 'phong', 'toon'] as const;

let installed = false;
let defaultKey = '';

const PARS = /* glsl */ `
uniform vec4 uKtaSnowTop;
float ktsH(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float ktsN(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(ktsH(i), ktsH(i + vec2(1.0, 0.0)), f.x), mix(ktsH(i + vec2(0.0, 1.0)), ktsH(i + vec2(1.0, 1.0)), f.x), f.y);
}
`;

// After the emissive map: the normal is final (maps applied) and the light has not been worked
// out yet, so the snow is lit like any other surface. World normal and position come from the
// view-space ones (no varying added).
const BODY = /* glsl */ `
float ktsM = 0.0;
#define KTS_DONE
#if !defined( KTA_Q ) && !defined( KTA_NO_TOPSNOW ) && !defined( USE_SKINNING )
if ( uKtaSnowTop.x > 0.0 ) {
  vec3 ktsW = inverseTransformDirection( normal, viewMatrix );
  vec3 ktsP = ( vec4( -vViewPosition, 0.0 ) * viewMatrix ).xyz + cameraPosition;
  float ktsS = uKtaSnowTop.x;
  float ktsn = ktsN( ktsP.xz * 2.7 + ktsP.y * 0.9 ) * 0.62 + ktsN( ktsP.xz * 13.0 ) * 0.38;
  // Flat tops hold it all; slopes less (a windscreen keeps a sheet, a steep bonnet its rear
  // half); a light fall first shows in patches.
  float up = ktsW.y + ( ktsn - 0.5 ) * 0.22;
  ktsM = smoothstep( 0.34, 0.74, up ) * smoothstep( 0.05, 0.4, ktsS * 1.1 + ( ktsn - 0.55 ) * 0.7 * ( 1.0 - min( ktsS, 1.0 ) ) );
  ktsM *= min( 1.0, ktsS * 1.8 );
  vec3 ktsC = vec3( 0.86, 0.88, 0.92 ) * ( 0.93 + 0.07 * ktsn );
  diffuseColor.rgb = mix( diffuseColor.rgb, ktsC, ktsM );
  diffuseColor.a = mix( diffuseColor.a, 1.0, ktsM );
  totalEmissiveRadiance *= 1.0 - ktsM;
  #ifdef STANDARD
  roughnessFactor = mix( roughnessFactor, 0.82, ktsM );
  metalnessFactor = mix( metalnessFactor, 0.0, ktsM );
  #endif
}
#endif
`;

// The clearcoat of car paint would lay a varnish over the snow.
const CLEAR = /* glsl */ `
#if defined( USE_CLEARCOAT ) && defined( KTS_DONE )
material.clearcoat *= 1.0 - ktsM;
#endif
`;

/**
 * Add the code to the shared chunks (once, before any shader is compiled). Every lit material
 * gets the uniform, pointing at OFF.
 */
export function installTopSnow() {
  if (installed) return;
  installed = true;
  defaultKey = new THREE.Material().customProgramCacheKey();
  for (const k of LIT) (THREE.ShaderLib[k].uniforms as Record<string, THREE.IUniform>).uKtaSnowTop = { value: OFF };
  THREE.ShaderChunk.emissivemap_pars_fragment += PARS;
  THREE.ShaderChunk.emissivemap_fragment += BODY;
  THREE.ShaderChunk.lights_physical_fragment += CLEAR;
}

/**
 * Let snow settle on this material's upward faces (`half`: half as much). Call before the
 * material is first drawn; its program is the one it would have had without.
 */
export function snowTop<M extends THREE.Material>(m: M, half = false): M {
  if (m.userData.ktaSnowTop) return m;
  m.userData.ktaSnowTop = true;
  const val = half ? HALF : LIVE;
  const prev = m.onBeforeCompile;
  const own = m.customProgramCacheKey !== THREE.Material.prototype.customProgramCacheKey;
  const key = own ? null : m.customProgramCacheKey();
  const wrap = function (this: THREE.Material, s: THREE.WebGLProgramParametersWithUniforms, r: THREE.WebGLRenderer) {
    prev.call(this, s, r);
    s.uniforms.uKtaSnowTop = { value: val };
  };
  // Keys that read the text of onBeforeCompile when the program is made (three's default, and
  // patchers that chain to it lazily) read the text they read before.
  wrap.toString = () => prev.toString();
  m.onBeforeCompile = wrap;
  // (the key it had: the default key is the text of onBeforeCompile, which just changed)
  if (!own) m.customProgramCacheKey = () => key ?? defaultKey;
  return m;
}

/** Every material of an object tree (meshes made from shared materials need it only once). */
export function snowTopAll(o: THREE.Object3D, half = false) {
  o.traverse((c) => {
    const m = (c as THREE.Mesh).material;
    if (!m || (c as THREE.SkinnedMesh).isSkinnedMesh) return;
    for (const x of Array.isArray(m) ? m : [m]) snowTop(x, half);
  });
}

/**
 * Each frame: the cover on flat tops follows the pavements' (a little ahead of it: a car roof or
 * a bench holds the first flakes before the ground whitens), nothing while the camera is
 * indoors or underground (shop shelves, station fittings are never opted in, but whatever is
 * seen from there is under a roof).
 */
export function updateTopSnow(sheltered: boolean) {
  const c = sheltered ? 0 : Math.min(1.5, SURFACE.uSnow.value * 1.25);
  LIVE.x = c;
  HALF.x = c * 0.5;
}

/** Debug. */
export const topSnowState = () => ({ live: LIVE.x, half: HALF.x, installed });
