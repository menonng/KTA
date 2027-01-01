// What the walls and the ground are drawn with until their own shader program is done.
//
// Their materials are the longest shaders of the game: on a first visit a Windows driver works on one for
// seconds, up to a minute, and a thing whose program is not done is left out of the picture (render/drawskip.ts).
// A street without walls is no street, so these two kinds have a plain stand-in of a few lines that is ready at
// once: the right shape and roughly the right colours, lit by the same sky and sun, unlit windows in rows.
import * as THREE from 'three';
import { RELIEF } from './relief';

interface Sky { uTop: { value: THREE.Color }; uHorizon: { value: THREE.Color } }
const LIGHT = /* glsl */ `
uniform vec3 uTop, uHorizon, uSunL;
uniform float uNight;
varying vec3 vSiN;
varying vec4 vSiA;
vec3 siLit(vec3 c, vec3 n) {
  vec3 sky = mix(uHorizon, uTop, 0.5 + 0.5 * n.y) * (0.3 + 0.12 * n.y);
  sky = mix(sky, vec3(dot(sky, vec3(0.333))), 0.7);
  return c * (sky * 0.7 + vec3(0.8, 0.75, 0.66) * max(dot(n, uSunL), 0.0) * (1.0 - uNight));
}
float siHash(float s) { return fract(sin(s * 12.9898) * 43758.5453); }
`;
/** A material of a few lines over `attr` (a vec4 attribute of the geometry; '' for none): `body` sets `c` from `vSiA` and `vSiN`. */
function plain(key: string, attr: string, body: string, night: { value: number }, sky: Sky) {
  const m = new THREE.MeshBasicMaterial();
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uTop: sky.uTop, uHorizon: sky.uHorizon, uSunL: RELIEF.uSunL, uNight: night });
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\n${attr ? `attribute vec4 ${attr};\n` : ''}varying vec3 vSiN;\nvarying vec4 vSiA;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvSiN = normal;\nvSiA = ${attr || 'vec4(0.0)'};`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\n${LIGHT}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n{ vec3 n = normalize(vSiN), c; ${body} diffuseColor.rgb = siLit(c, n); }`);
  };
  m.customProgramCacheKey = () => `kta-standin-${key}`;
  made.push(m);
  return m;
}

const made: THREE.Material[] = [];
/** One small thing for each stand-in, to have their programs made before the first picture asks for them. */
export function standInProbes(): THREE.Object3D {
  const g = new THREE.Group(), box = new THREE.BufferGeometry();
  box.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3));
  for (const m of made) g.add(new THREE.Mesh(box, m));
  return g;
}

/** aFacade (render/world.ts): centimetres along the wall and up it, seed, kind. */
export const wallStandIn = (night: { value: number }, sky: Sky) => plain('wall', 'aFacade', `
  float h = siHash(floor(vSiA.z + 0.5));
  c = mix(vec3(0.46, 0.43, 0.38), h < 0.35 ? vec3(0.3, 0.17, 0.12) : vec3(0.55, 0.54, 0.52), step(0.35, h) * h + step(h, 0.35));
  if (abs(n.y) < 0.5) {
    vec2 f = fract(vSiA.xy / vec2(290.0, 330.0));
    c = mix(c, vec3(0.07, 0.085, 0.1), step(0.22, f.x) * step(f.x, 0.8) * step(0.3, f.y) * step(f.y, 0.78));
  } else c = vec3(0.3, 0.31, 0.3);`, night, sky);
export const groundStandIn = (night: { value: number }, sky: Sky) => plain('ground', '', 'c = vec3(0.07, 0.07, 0.069);', night, sky);
