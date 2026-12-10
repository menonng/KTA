// Vehicle damage: bodywork crushed in proportion to the impact and to how hard the thing hit was.
//
// Every vehicle carries eight numbers (CarInst.dmg): crush depth in metres at the front, rear,
// +x side and -x side, and where along that face the dent is centred (x across the front/rear,
// z along the sides). The vertex shader of every vehicle material (except spinning wheels)
// pushes the vertices near a damaged face inwards over a falloff that grows with the crush,
// with a crumple pattern so panels fold rather than slide, bends the normals to match, scrapes
// the paint off in the dented area and crazes the glass. Nothing is re-meshed: the cost is a few
// instructions per vertex and three small per-instance attributes.
import * as THREE from 'three';
import { GLASS_TEX } from './glassfx';

export interface Damaged {
  t: number;
  x: number;
  z: number;
  yaw: number;
  /** [front, rear, +x side, -x side] crush (m), then dent centres [front x, rear x, +x side z, -x side z]. */
  dmg?: Float32Array;
}

/** Hardness of what a vehicle hits (1 = a concrete wall). */
export const HARD = { wall: 1, pole: 1.1, car: 0.75, bike: 0.25, person: 0.04, soft: 0.15 } as const;

/**
 * Per vehicle type (sedan, compact, SUV, taxi, 1-ton truck, bus, large sedan, small SUV, van,
 * boxy kei car, scooter, motorbike, bicycle, 또롱이):
 *  - SOFT: how readily its own body crushes (crumple zones, sheet thickness, frame);
 *  - IMPACT: how hard it is as the thing that strikes another (bumper height, frame, mass spread).
 * A body-on-frame SUV or a bus barely dents and wrecks what it hits; a kei car folds.
 */
export const SOFT = [1.0, 1.2, 0.8, 1.0, 1.1, 0.45, 0.9, 0.92, 1.05, 1.25, 1.0, 0.9, 1.3, 1.2];
/** Crash hook for the windows (play/glass.ts `Glass.carCrash`): face 0 front, 1 rear, 2 +x, 3 -x. */
export const carGlassHook: { crash: ((c: Damaged, face: number, along: number, dv: number, hard: number) => void) | null } = { crash: null };

export const IMPACT = [0.75, 0.62, 0.95, 0.75, 1.0, 1.35, 0.85, 0.85, 0.85, 0.65, 0.3, 0.35, 0.15, 0.18];

/**
 * Record an impact. `px, pz`: the contact point (world); `dv`: closing speed (m/s) along the
 * contact normal; `hard`: hardness factor of the other body (HARD, scaled by mass share for
 * vehicles). `half`: the vehicle's half width and length. Returns the added crush (m).
 */
export function addDamage(c: Damaged, half: [number, number], px: number, pz: number, dv: number, hard: number): number {
  // Below about 9 km/h nothing bends (bumpers absorb it); above, crush grows with speed and
  // levels off as the structure stiffens (a car is 0.5-0.7 m shorter after a 50 km/h wall crash).
  const over = dv - 2.5;
  if (over <= 0 || hard <= 0) return 0;
  const [hw, hl] = half;
  const dx = px - c.x, dz = pz - c.z;
  const cs = Math.cos(c.yaw), sn = Math.sin(c.yaw);
  const lx = dx * cs - dz * sn, lz = dx * sn + dz * cs;
  const d = (c.dmg ??= new Float32Array(8));
  const end = hl - Math.abs(lz) < (hw - Math.abs(lx)) * 1.3;
  const two = hw < 0.5;
  const face = end ? (lz > 0 ? 0 : 1) : lx > 0 ? 2 : 3;
  const max = two ? 0.14 : end ? Math.min(1.1, hl * 0.45) : hw * 0.55;
  const add = Math.min(max - d[face], over * 0.052 * hard * (SOFT[c.t] ?? 1) * (1 - (d[face] / max) * 0.5));
  if (add <= 0.004) return 0;
  // The dent centre moves towards the new hit in proportion to the crush it adds.
  const pos = end ? Math.max(-hw, Math.min(hw, lx)) : Math.max(-hl, Math.min(hl, lz));
  const w = add / (d[face] + add);
  d[4 + face] = d[4 + face] * (1 - w) + pos * w;
  d[face] += add;
  if (dv > 8 && !two) carGlassHook.crash?.(c, face, pos, dv, hard);
  return add;
}

/** Total crush (m), for handling and smoke. */
export function damageTotal(c: Damaged) {
  const d = c.dmg;
  return d ? d[0] + d[1] + d[2] + d[3] : 0;
}

const VERT_DECL = /* glsl */ `
attribute vec4 aDmg;
attribute vec4 aDmgP;
attribute vec4 aBox;
varying vec4 vGlassSt;
varying float vDmgW;
varying float vDmgAll;
varying vec3 vDmgLP;
// Crush offset of a local vertex and how damaged its area is (w, metres).
vec3 kDmgOff(vec3 p, out float w) {
  vec3 o = vec3(0.0);
  w = 0.0;
  float hw = max(aBox.x, 0.05), hl = max(aBox.y, 0.05);
  // Panels fold: a crumple factor varying over ~10 cm.
  float cr = 0.8 + 0.2 * sin(p.x * 11.0 + p.y * 6.0) * sin(p.z * 8.0 + p.y * 12.0);
  float lowZ = smoothstep(0.08, 0.35, p.y);
  if (aDmg.x > 0.0) {
    float r = 0.25 + aDmg.x * 2.0;
    float k = smoothstep(hl - r, hl + 0.02, p.z) * exp(-pow((p.x - aDmgP.x) / (hw * 1.25), 2.0));
    o.z -= aDmg.x * k * cr;
    // The bonnet buckles up, the wings bow out.
    o.y += aDmg.x * k * 0.22 * max(0.0, sin(p.x * 4.0 + p.z * 6.0)) * step(0.55, p.y);
    o.x += sign(p.x) * aDmg.x * k * 0.08;
    w = max(w, k * aDmg.x);
  }
  if (aDmg.y > 0.0) {
    float r = 0.25 + aDmg.y * 2.0;
    float k = smoothstep(hl - r, hl + 0.02, -p.z) * exp(-pow((p.x - aDmgP.y) / (hw * 1.25), 2.0));
    o.z += aDmg.y * k * cr;
    o.y += aDmg.y * k * 0.16 * max(0.0, sin(p.x * 5.0 - p.z * 5.0)) * step(0.55, p.y);
    o.x += sign(p.x) * aDmg.y * k * 0.06;
    w = max(w, k * aDmg.y);
  }
  if (aDmg.z > 0.0) {
    float r = 0.12 + aDmg.z * 1.4;
    float k = smoothstep(hw - r, hw + 0.02, p.x) * exp(-pow((p.z - aDmgP.z) / (0.6 + aDmg.z * 2.2), 2.0)) * lowZ;
    o.x -= aDmg.z * k * cr;
    w = max(w, k * aDmg.z);
  }
  if (aDmg.w > 0.0) {
    float r = 0.12 + aDmg.w * 1.4;
    float k = smoothstep(hw - r, hw + 0.02, -p.x) * exp(-pow((p.z - aDmgP.w) / (0.6 + aDmg.w * 2.2), 2.0)) * lowZ;
    o.x += aDmg.w * k * cr;
    w = max(w, k * aDmg.w);
  }
  return o;
}
`;

const FRAG_DECL = /* glsl */ `
varying vec4 vGlassSt;
#ifdef KTA_DMG_GLASS
uniform sampler2D tGlCrack;
#endif
varying float vDmgW;
varying float vDmgAll;
varying vec3 vDmgLP;
float kDmgHash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
float kDmgNoise(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(kDmgHash(i), kDmgHash(i + vec3(1, 0, 0)), f.x), mix(kDmgHash(i + vec3(0, 1, 0)), kDmgHash(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(kDmgHash(i + vec3(0, 0, 1)), kDmgHash(i + vec3(1, 0, 1)), f.x), mix(kDmgHash(i + vec3(0, 1, 1)), kDmgHash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
`;

/** Paint scraped to primer and bare metal; glass crazed white round the impact. */
const FRAG_BODY = /* glsl */ `
{
  float sc = smoothstep(0.04, 0.3, vDmgW);
#ifdef KTA_DMG_GLASS
  // Windows broken by rounds and crashes (play/glass.ts): a tempered side or rear pane gone (its
  // crumbs round the edge), the laminated windscreen crazed in a web round the hits.
  if (vGlassSt.z > 0.5 || vGlassSt.w > 0.0) {
    vec3 q = vDmgLP;
    float hw = max(vGlassSt.x, 0.3), hl = max(vGlassSt.y, 0.5);
    vec3 fn = normalize(cross(dFdx(q), dFdy(q)));
    bool side = abs(fn.x) > 0.62;
    float bits = vGlassSt.z;
    bool gone = side ? (q.x > 0.0 ? mod(bits, 2.0) > 0.5 : mod(floor(bits / 2.0), 2.0) > 0.5) : q.z < 0.0 && mod(floor(bits / 4.0), 2.0) > 0.5;
    if (gone) {
      float crumb = step(0.86, fract(sin(dot(floor(q * 70.0), vec3(12.9898, 78.233, 37.719))) * 43758.5453));
      if (crumb < 0.5) discard;
      diffuseColor = vec4(0.8, 0.84, 0.84, 0.95);
    } else if (!side && q.z > 0.0 && vGlassSt.w > 0.0) {
      float hits = floor(vGlassSt.w);
      float ax = (fract(vGlassSt.w) * 2.01 - 1.0) * hw * 0.5;
      float sz = 0.22 + 0.12 * min(hits, 6.0);
      vec2 l = vec2(q.x - ax, q.y - (hl > 3.0 ? 1.9 : 1.12)) / sz;
      vec2 gx = dFdx(l), gy = dFdy(l);
      vec3 t = abs(l.x) < 0.98 && abs(l.y) < 0.98 ? textureGrad(tGlCrack, (l * 0.5 + 0.5) * 0.5, gx * 0.25, gy * 0.25).rgb : vec3(0.0);
      float c = max(t.r, t.b * 0.8);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.84, 0.87, 0.87), c);
      diffuseColor.a = max(diffuseColor.a, c * 0.95);
    }
  }
  if (vDmgAll > 0.2) {
    vec3 q = vDmgLP * 9.0;
    float a = abs(fract(q.x + 0.6 * q.y) - 0.5) + abs(fract(q.z * 1.3 - 0.4 * q.y) - 0.5) * 0.7;
    float crack = smoothstep(0.06, 0.0, abs(fract(q.y * 2.0 + q.z + a * 3.0) - 0.5) - 0.44) + smoothstep(0.035, 0.0, abs(a - 0.4));
    float k = clamp((vDmgAll - 0.2) * 2.5, 0.0, 1.0) * max(sc, 0.35);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.82, 0.84, 0.85), clamp(crack, 0.0, 1.0) * k);
    diffuseColor.a = mix(diffuseColor.a, 0.92, k * 0.6);
  }
#else
  // Scrapes only in the dented core: blotches of primer and bare metal plus fine horizontal score lines.
  float core = smoothstep(0.1, 0.5, vDmgW);
  if (core > 0.0) {
    vec3 q = vDmgLP;
    float blot = kDmgNoise(q * 9.0) * 0.65 + kDmgNoise(q * 31.0) * 0.35;
    float fine = kDmgHash(floor(q * 160.0));
    float lines = step(0.96, kDmgHash(floor(vec3(q.x * 3.0, q.y * 260.0, q.z * 3.0)))) * step(0.5, kDmgNoise(q * 6.0));
    float m = clamp(smoothstep(0.78 - core * 0.45, 0.85 - core * 0.45, blot) + lines * 0.8, 0.0, 1.0) * core;
    vec3 bare = mix(vec3(0.33, 0.33, 0.32), vec3(0.58, 0.58, 0.56), fine);
    diffuseColor.rgb = mix(diffuseColor.rgb * (1.0 - core * 0.1), bare, m * 0.85);
    roughnessFactor = mix(roughnessFactor, 0.72, m);
  }
#endif
}
`;

const patched = new WeakSet<THREE.Material>();

/** Add the crush deformation to a vehicle material (once; keeps its own shader patches). */
export function damageMaterial(m: THREE.Material) {
  if (patched.has(m)) return;
  patched.add(m);
  if (m.transparent) m.defines = { ...(m.defines ?? {}), KTA_DMG_GLASS: '' };
  const prev = m.onBeforeCompile.bind(m);
  const prevKey = m.customProgramCacheKey.bind(m);
  m.onBeforeCompile = (s, r) => {
    prev(s, r);
    // A material whose onBeforeCompile calls another patched material's (clones) is patched already.
    if (s.vertexShader.includes('kDmgOff')) return;
    if (m.transparent) s.uniforms.tGlCrack = GLASS_TEX; // the windscreen's web (render/glassfx.ts)
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\n' + VERT_DECL)
      .replace(
        '#include <beginnormal_vertex>',
        `#include <beginnormal_vertex>
{
  float kw0;
  vec3 kp = position;
  vec3 o0 = kDmgOff(kp, kw0);
  if (kw0 > 0.0) {
    // Normal from the displaced neighbourhood (finite differences along the surface).
    vec3 t = normalize(abs(objectNormal.y) < 0.9 ? cross(objectNormal, vec3(0.0, 1.0, 0.0)) : cross(objectNormal, vec3(1.0, 0.0, 0.0)));
    vec3 b = cross(objectNormal, t);
    float e = 0.04, kw1;
    vec3 pt = kp + t * e + kDmgOff(kp + t * e, kw1) - kp - o0;
    vec3 pb = kp + b * e + kDmgOff(kp + b * e, kw1) - kp - o0;
    vec3 nn = cross(pt, pb);
    if (dot(nn, nn) > 1e-10) objectNormal = normalize(nn) * sign(dot(nn, objectNormal) + 1e-6);
  }
}`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
{
  float kw;
  transformed += kDmgOff(position, kw);
  vDmgW = kw;
  vDmgAll = aDmg.x + aDmg.y + aDmg.z + aDmg.w;
  vDmgLP = position;
  vGlassSt = aBox;
}`,
      );
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\n' + FRAG_DECL)
      .replace('#include <normal_fragment_begin>', FRAG_BODY + '\n#include <normal_fragment_begin>');
  };
  m.customProgramCacheKey = () => prevKey() + '-dmg1';
  m.needsUpdate = true;
}

/** Per-instance damage attributes on an instanced geometry. */
export function damageAttributes(geo: THREE.BufferGeometry, cap: number) {
  const mk = (n: number) => {
    const a = new THREE.InstancedBufferAttribute(new Float32Array(cap * n), n);
    a.setUsage(THREE.DynamicDrawUsage);
    return a;
  };
  const dmg = mk(4), pos = mk(4), box = mk(4);
  geo.setAttribute('aDmg', dmg);
  geo.setAttribute('aDmgP', pos);
  geo.setAttribute('aBox', box);
  return { dmg, pos, box };
}
