// Headlamps as real lights (높음·최상, Q.beams): the low beams of the cars nearest the camera light
// whatever is in front of them — the road, walls, other cars, people — instead of a pool painted
// on the asphalt. 낮음·기본 keep the painted pools (render/carlights.ts).
//
// The beam is a low beam as fitted in Korea (right-hand traffic): a flat cut-off on the left
// (towards oncoming drivers) that steps up on the kerb side, wide across, its intensity
// climbing towards the cut-off so that the road is lit fairly evenly out to 30-40 m and fades
// beyond; walls and cars in the beam are lit below the lamps' height and stay dark above. The
// light falls off with the square of the distance and follows the facing of each surface. LED
// lamps are a cool white, the older halogen ones warm.
//
// How it reaches all materials: like the lamp grid (render/lampgrid.ts), three's lighting chunks
// are extended once before any shader is compiled and a small float texture (one header texel,
// two per beam) is added to the built-in uniform sets. The loop stops at the header's count, so
// by day (count 0) a fragment pays one texel fetch. No shadows: the light passes through.
import * as THREE from 'three';
import { CAR_HALF, type CarInst } from './traffic';

const MAXB = 12;
const W = 1 + MAXB * 2;
const data = new Float32Array(W * 4);
const tex = new THREE.DataTexture(data, W, 1, THREE.RGBAFormat, THREE.FloatType);
tex.minFilter = tex.magFilter = THREE.NearestFilter;
tex.generateMipmaps = false;
tex.needsUpdate = true;
// three clones the built-in uniforms per material (textures included): every material must
// see this one texture, or the per-frame updates never reach them.
(tex as unknown as { clone: () => THREE.DataTexture }).clone = () => tex;

/** Light per beam (scaled by the night amount); the road 10 m ahead ends up about as bright as under a street lamp. */
const GAIN = 11000;

let enabled = false;

/** Extend three's lighting chunks. Call once, before the first render. */
export function installHeadBeams(on: boolean) {
  enabled = on;
  if (!on) return;
  for (const k of ['standard', 'physical', 'lambert', 'phong', 'toon'] as const) (THREE.ShaderLib[k].uniforms as Record<string, THREE.IUniform>).tKtaBeams = { value: tex };
  THREE.ShaderChunk.lights_pars_begin += /* glsl */ `
    uniform highp sampler2D tKtaBeams;
    // Low beams near the camera: light on a surface at wp facing n.
    vec3 ktaBeams(vec3 wp, vec3 n) {
      vec4 hd = texelFetch(tKtaBeams, ivec2(0, 0), 0);
      int cnt = int(hd.x + 0.5);
      if (cnt == 0 || wp.y < -1.5) return vec3(0.0);
      vec3 sum = vec3(0.0);
      for (int i = 0; i < ${MAXB}; i++) {
        if (i >= cnt) break;
        vec4 A = texelFetch(tKtaBeams, ivec2(1 + i * 2, 0), 0); // lamp centre, power
        vec4 B = texelFetch(tKtaBeams, ivec2(2 + i * 2, 0), 0); // forward x z, half spacing, kind
        vec3 d = wp - A.xyz;
        float along = d.x * B.x + d.z * B.y;
        if (along < 0.3 || along > 48.0) continue;
        float side = d.z * B.x - d.x * B.y; // + to the driver's right (the kerb)
        float lat = max(abs(side) - B.z, 0.0) / along;
        float spread = side > 0.0 ? 0.95 : 0.72;
        float across = 1.0 - smoothstep(0.3 * spread, spread, lat);
        float av = d.y / along;
        // Cut-off: flat on the oncoming side, stepping up 15 degrees towards the kerb.
        float cut = side > 0.0 ? mix(-0.012, 0.03, smoothstep(0.02, 0.3, lat)) : -0.012;
        float core = max(exp(min(av - cut, 0.0) * 26.0), 0.008);
        float I = mix(0.035 * exp(-max(av - cut, 0.0) * 40.0), core, smoothstep(cut + 0.008, cut - 0.006, av));
        float r2 = dot(d, d);
        vec3 l = -d * inversesqrt(max(r2, 1e-4));
        float ndl = max(dot(n, l), 0.0);
        float fade = 1.0 - smoothstep(30.0, 46.0, along);
        float e = min(A.w * I * across * fade * ndl / max(r2, 0.8), 4.5);
        sum += e * (B.w < 0.5 ? vec3(0.9, 0.96, 1.06) : vec3(1.0, 0.86, 0.66));
      }
      return sum;
    }
  `;
  THREE.ShaderChunk.lights_fragment_end += /* glsl */ `
    {
      mat3 kbV = transpose(mat3(viewMatrix));
      vec3 kbWp = ktaLocal(cameraPosition + kbV * geometryPosition); // (cars are in the local frame)
      reflectedLight.directDiffuse += ktaBeams(kbWp, kbV * geometryNormal) * BRDF_Lambert(material.diffuseColor);
    }
  `;
}

export const headBeams = () => enabled;

/** Two-wheelers and the 또롱이 bike are not given a beam light (their lamps are small). */
const NO_BEAM = 12;
const LAMP_Y = [0.68, 0.62, 0.78, 0.68, 0.85, 1.0, 0.7, 0.72, 0.8, 0.7, 0.9, 0.95];

interface Pick { c: CarInst; d: number }
const picks: Pick[] = [];
/** Real-light share per car (fades in and out as cars enter and leave the nearest set). */
const weight = new Map<CarInst, number>();

/**
 * Pick the beams near the camera and fill the texture. `night` 0..1; `under` the camera is below
 * the street (no beams). `cars` are the drawn vehicles (traffic, police, the player's, wrecks).
 */
export function updateHeadBeams(cars: Iterable<CarInst>, cam: THREE.Vector3, fwd: THREE.Vector3, night: number, under: boolean, dt: number) {
  if (!enabled) return;
  picks.length = 0;
  const on = night > 0.04 && !under;
  if (on) {
    for (const c of cars) {
      if (c.t >= NO_BEAM || c.empty || c.under || c.shell) continue;
      const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw);
      // Where the beam does its work: about 12 m ahead of the car. Beams in view first.
      const mx = c.x + fx * 12 - cam.x, mz = c.z + fz * 12 - cam.z;
      let d = Math.hypot(mx, mz);
      if (d > 110) continue;
      if (mx * fwd.x + mz * fwd.z < -20) d += 40;
      if (c.player) d = -1;
      picks.push({ c, d });
    }
    picks.sort((a, b) => a.d - b.d);
    if (picks.length > MAXB) picks.length = MAXB;
  }
  // Fade the share of each car in (or out once it has left the set).
  const k = Math.min(1, dt * 5);
  const chosen = new Set<CarInst>();
  for (const p of picks) chosen.add(p.c);
  for (const [c, w] of weight) {
    if (chosen.has(c)) continue;
    const nw = w - k;
    if (nw <= 0) weight.delete(c);
    else weight.set(c, nw);
  }
  let n = 0;
  for (const p of picks) {
    const c = p.c;
    const w = Math.min(1, (weight.get(c) ?? 0) + k);
    weight.set(c, w);
    const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw);
    const [hw, hl] = CAR_HALF[c.t];
    const o = 1 + n * 2;
    const seed = c.seed ?? Math.abs(Math.sin(c.x * 3.1 + c.z * 7.7));
    // The player's own lamps a little stronger (a newer car seen from right behind).
    const power = GAIN * night * w * (c.t === 5 ? 1.25 : c.t >= 10 ? 0.45 : 1) * (c.player ? 1.1 : 1);
    data.set([c.x + fx * hl, (c.y ?? 0) + LAMP_Y[c.t], c.z + fz * hl, power], o * 4);
    // LED on most cars; halogen on taxis, trucks and about a third of the rest.
    const halogen = c.t === 3 || c.t === 4 || (seed * 7.31) % 1 < 0.3 ? 1 : 0;
    data.set([fx, fz, c.t >= 10 ? 0 : hw * 0.72, halogen], (o + 1) * 4);
    n++;
  }
  if (n === 0 && lastN === 0) return; // by day nothing to upload
  lastN = n;
  data[0] = n;
  data[1] = night;
  tex.needsUpdate = true;
}
let lastN = -1;

/** Share of the car's light done by the real beam (0..1): the painted pool takes the rest. */
export function beamShare(c: object): number {
  return weight.get(c as CarInst) ?? 0;
}
