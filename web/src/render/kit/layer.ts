// Instanced drawing of the kitbash parts: one InstancedMesh per part type and LOD, all sharing
// one array texture and one shader. Instances are handed over per type as flat records and
// sorted into the LOD meshes by distance (with a margin), a few types per frame; the shader
// cross-fades neighbouring LODs and the ring's edge by screen-door dithering at the exact
// per-frame distance, so nothing pops.

import * as THREE from 'three';
import { SURFACE } from '../surface';
import { weather } from '../weathering';
import { snowTop } from '../topsnow';
import { NIGHT_MIX } from '../nightlight';
import { NIGHT_GLOW } from '../nightlook';
import { levelInstance, terrainOn } from '../terrain';
import { Q } from '../../settings';
import { L } from './tex';
import { OPENINGS, OPENINGS_BAY } from '../openings';
import { FRONT_MASK, FRONT_HEAD } from '../frontmask';

/** Floats per instance record: x, y, z, yaw, pitch, roll, sx, sy, sz, parts, r, g, b, layer offset. */
export const STRIDE = 14;

export interface Lod {
  geom: THREE.BufferGeometry;
  /** Far end of this LOD (m); the next one takes over there. */
  far: number;
}
export interface PartType {
  name: string;
  lods: Lod[];
  /** LODs up to this index cast sun shadows (-1: none). */
  shadow: number;
  /** Fade band at the far end of the last LOD (m). */
  fadeOut?: number;
}

const KIT_VERT_PARS = /* glsl */ `
attribute vec3 aAnchor;
attribute vec4 aM;
attribute vec4 aKS;
attribute vec4 aKT;
uniform vec4 uKitFade;
varying vec3 vKUV;
varying vec3 vKTint;
varying float vKAO;
varying vec2 vKFade;
varying float vKLit;
varying float vKGlow;
`;
/** In an instance's part mask: a bay of a shop front's joinery, not drawn where the shop is a real
 * room with a front of its own (render/openings.ts). */
export const FRONT_BIT = 32768;
// Stretch by the instance size; parts not in the instance's mask collapse to a point.
const KIT_BEGIN = /* glsl */ `
vec3 transformed = position + aAnchor * aKS.xyz;
if (aM.z > 0.5 && mod(floor(aKS.w / exp2(aM.z - 1.0) + 0.001), 2.0) < 0.5) transformed = vec3(0.0);
`;
const KIT_FRONT = /* glsl */ `
if (mod(floor(aKS.w / ${FRONT_BIT}.0 + 0.00001), 2.0) > 0.5) {
  vec3 kBm = (instanceMatrix * vec4(aKS.x * 0.5, 0.0, 0.0, 1.0)).xyz;
  vec2 kBn = normalize((instanceMatrix * vec4(0.0, 0.0, 1.0, 0.0)).xz);
  if (kOpenBay(kBm.xz, aKS.x * 0.5) || kFrontTop(kBm.xz, kBn) > 0.5) transformed = vec3(0.0);
}
`;
const KIT_UV = /* glsl */ `
{
  vec4 kO = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  // a hash of the instance's place (half-metre cells): which rooms behind the window glass are lit
  uvec3 kq = uvec3(ivec3(floor(kO.xyz * 2.0)) + 65536);
  uint kh = kq.x * 0x8da6b343u ^ kq.y * 0xd8163841u ^ kq.z * 0xcb1ab31fu;
  kh ^= kh >> 16u; kh *= 0x7feb352du; kh ^= kh >> 15u;
  vKLit = float(kh >> 8u) * (1.0 / 16777216.0);
  float mode = mod(aM.y, 10.0);
  vec3 an = abs(objectNormal);
  vec2 kuv = an.x > an.y && an.x > an.z ? vec2(transformed.z, transformed.y) : an.y > an.z ? transformed.xz : transformed.xy;
  // (mode 3: a lamp's diffuser, its state in the instance's size z: 0 off, 1 warm, 2 cool, 3 a lit film)
  vKGlow = mode > 2.5 ? aKS.z : 0.0;
  if ((mode > 0.5 && mode < 1.5) || mode > 2.5) kuv = uv;
  else if (mode > 1.5) kuv = vec2(uv.x, transformed.y);
  // (each window its own drapes: the glass layer shifted along by the hash)
  if (abs(aM.x - ${L.WINGLASS}.0) < 0.5) kuv.x += floor(vKLit * 7.0) * 0.371;
  vKUV = vec3(kuv, aM.x + (aM.y > 9.5 ? aKT.w : 0.0));
  vKTint = aKT.rgb;
  vKAO = aM.w;
  float kd = distance(kO.xyz, ktaCam);
  vKFade = vec2(uKitFade.y > uKitFade.x ? smoothstep(uKitFade.x, uKitFade.y, kd) : 1.0, 1.0 - smoothstep(uKitFade.z, uKitFade.w, kd));
}
`;
const KIT_FRAG_PARS = /* glsl */ `
precision highp sampler2DArray;
uniform sampler2DArray tKit;
uniform float uKitWet;
varying vec3 vKUV;
varying vec3 vKTint;
varying float vKAO;
varying vec2 vKFade;
varying float vKLit;
varying float vKGlow;
uniform float uKitNight;
uniform vec4 uNightMix;
float kitDither() { return fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); }
`;
const KIT_COLOR = /* glsl */ `
vec4 kTex = texture(tKit, vKUV);
if (kTex.a < 0.04) discard;
{
  float h = kitDither();
  if (h > vKFade.y || 1.0 - h > vKFade.x) discard;
}
diffuseColor.rgb *= kTex.rgb * vKTint * vKAO;
diffuseColor.rgb *= 1.0 - 0.25 * uKitWet;
`;
const KIT_ROUGH = /* glsl */ `
roughnessFactor *= mix(kTex.a, kTex.a * 0.45, uKitWet);
`;
// Relief out of the drawn picture (setting `relief`, within 26 m): louvre slats, shutter ribs, panel joints,
// tread and crate lattice are dark where they lie deep, so the brightness serves as a height, up to a few
// millimetres. Prints, glass and leaves are flat, whatever is on them. All the parts share the one
// array of drawn sheets (tex.ts), so this gives every one of them a normal map without another texture.
const FLAT = [L.FLYER, L.BAND, L.GLASS, L.METER, L.EMETER, L.LEAF, L.ENTRY, L.VNAME, L.BANNER, L.WINGLASS, L.FROST, L.LENS, L.DLOGO];
const KIT_RELIEF = /* glsl */ `
{
  float kl = floor(vKUV.z + 0.5), kNear = 1.0 - smoothstep(14.0, 26.0, length(vViewPosition));
  vec2 kdx = dFdx(vKUV.xy), kdy = dFdy(vKUV.xy);
  vec3 kpx = dFdx(-vViewPosition), kpy = dFdy(-vViewPosition);
  if (kNear > 0.0${FLAT.map((l) => ` && kl != ${l}.0`).join('')}) {
    // slope of the picture, over a texel or a pixel, the wider
    float ke = max(1.0 / float(textureSize(tKit, 0).x), 0.7 * max(length(kdx), length(kdy)));
    const vec3 kY = vec3(0.3, 0.55, 0.15);
    float h0 = sqrt(dot(kTex.rgb, kY));
    vec2 kg = vec2(sqrt(dot(textureGrad(tKit, vKUV + vec3(ke, 0.0, 0.0), kdx, kdy).rgb, kY)), sqrt(dot(textureGrad(tKit, vKUV + vec3(0.0, ke, 0.0), kdx, kdy).rgb, kY))) - h0;
    kg *= 0.007 * kNear / ke;
    vec2 kH = vec2(dot(kg, kdx), dot(kg, kdy));
    vec3 kr1 = cross(kpy, normal), kr2 = cross(normal, kpx);
    float kd = dot(kpx, kr1) * faceDirection;
    vec3 kn = abs(kd) * normal - sign(kd) * (kH.x * kr1 + kH.y * kr2);
    // (no steeper than 45 degrees: a stain's hard edge is no cliff)
    vec3 kt = kn / max(abs(kd), 1e-9) - normal;
    normal = normalize(normal + kt / max(1.0, length(kt)));
  }
}
`;
// Window glass of bay windows and enclosed balconies: the room behind lit after dark, in the
// share of homes lit at the hour (render/nightlight.ts uNightMix.y), warm or daylight white as the
// facade shader's windows; the drapes glow, the gaps between them less.
const KIT_EMIT = /* glsl */ `
if (abs(vKUV.z - ${L.WINGLASS}.0) < 0.5 && uKitNight > 0.0) {
  float kOn = step(vKLit, uNightMix.y);
  vec3 kLc = mix(vec3(1.0, 0.76, 0.5), vec3(0.8, 0.88, 1.0), step(0.5, fract(vKLit * 13.7)));
  totalEmissiveRadiance += (kTex.rgb * ${NIGHT_GLOW.bay.toFixed(2)} + 0.02) * kLc * kOn * uKitNight;
}
// Door lamps' diffusers (uv mode 3): lit after dark, warm 3000 K-look or cool white
if (vKGlow > 0.5 && uKitNight > 0.0) {
  vec3 kGc = vKGlow < 1.5 || (vKGlow > 1.6 && vKGlow < 1.9) ? vec3(1.0, 0.8, 0.56) : vec3(0.86, 0.92, 1.0);
  totalEmissiveRadiance += kTex.rgb * (vKGlow < 2.5 ? kGc * ${NIGHT_GLOW.lamp.toFixed(2)} : vec3(${NIGHT_GLOW.film.toFixed(2)})) * uKitNight;
}
// (1.75: a warm tube that burns by day too, under a deep awning)
if (vKGlow > 1.6 && vKGlow < 1.9) totalEmissiveRadiance += kTex.rgb * vec3(1.0, 0.84, 0.6) * 0.95 * (1.0 - uKitNight);
// (3: a printed film lit from behind, seen in the shade by day too; render/frontage.ts)
if (vKGlow > 2.5) totalEmissiveRadiance += kTex.rgb * 0.22;
`;

/** The scene's night factor (0 day .. 1 night) for the lit window glass; Kit hands in the one the
 * rest of the city uses (main.ts env.night). */
export const KIT_NIGHT = { value: 0 };

function kitMaterial(tex: THREE.Texture, fade: THREE.Vector4, night: { value: number }): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0 });
  m.onBeforeCompile = (s) => {
    s.uniforms.tKit = { value: tex };
    s.uniforms.uKitFade = { value: fade };
    s.uniforms.uKitWet = SURFACE.uWet;
    s.uniforms.uKitNight = night;
    s.uniforms.uNightMix = NIGHT_MIX;
    Object.assign(s.uniforms, OPENINGS, FRONT_MASK);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\n${KIT_VERT_PARS}\n${OPENINGS_BAY}\n${FRONT_HEAD}`)
      .replace('#include <begin_vertex>', KIT_BEGIN + KIT_FRONT)
      .replace('#include <uv_vertex>', '#include <uv_vertex>')
      .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>\n${KIT_UV}`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\n${KIT_FRAG_PARS}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${KIT_COLOR}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${KIT_ROUGH}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${Q.relief > 0 ? KIT_RELIEF : ''}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${KIT_EMIT}`);
  };
  m.customProgramCacheKey = () => `kta-kit-5${Q.relief > 0 ? 'r' : ''}`;
  snowTop(m);
  // Splash grime near the ground, rain streaks, chips (world space, on top of the drawn wear).
  weather(m, 0.55, 'kit');
  return m;
}
// Shadow pass: the same stretch and part mask, no texture.
function kitDepthMaterial(): THREE.MeshDepthMaterial {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aAnchor;\nattribute vec4 aM;\nattribute vec4 aKS;')
      .replace('#include <begin_vertex>', KIT_BEGIN);
  };
  m.customProgramCacheKey = () => 'kta-kit-depth-1';
  return m;
}

interface Slot {
  mesh: THREE.InstancedMesh;
  ks: THREE.InstancedBufferAttribute;
  kt: THREE.InstancedBufferAttribute;
  cap: number;
  fade: THREE.Vector4;
  near: number;
  far: number;
}

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler(0, 0, 0, 'YXZ');
const _p = new THREE.Vector3();
const _s = new THREE.Vector3(1, 1, 1);

export class KitLayer {
  readonly group = new THREE.Group();
  private slots: Slot[][] = [];
  private data: Float32Array[] = [];
  private counts: number[] = [];
  private dirty: boolean[] = [];
  private at: [number, number, number][] = [];
  private rr = 0;
  private depth = kitDepthMaterial();
  /** Types that hang on buildings: kept level at the height of their middle where the land slopes
   *  (render/terrain.ts levelInstance; true: across their depth too); the others lean with the
   *  ground they stand on. */
  readonly level = new Map<number, boolean>();
  /** Triangles in the instances last committed (all LODs, before culling). */
  tris = 0;

  constructor(readonly types: PartType[], private tex: THREE.Texture, private shadows: boolean, night: { value: number } = KIT_NIGHT) {
    this.group.name = 'kitbash';
    for (const t of types) {
      const row: Slot[] = [];
      let near = 0;
      t.lods.forEach((l, li) => {
        const fade = new THREE.Vector4();
        const last = li === t.lods.length - 1;
        const band = last ? t.fadeOut ?? Math.max(3, l.far * 0.08) : Math.max(1.5, l.far * 0.04);
        const nb = li === 0 ? 0 : Math.max(1.5, near * 0.04);
        fade.set(li === 0 ? 0 : near - nb, li === 0 ? 0 : near + nb, l.far - band, l.far + (last ? 0 : band));
        const mat = kitMaterial(tex, fade, night);
        const slot = this.alloc(l.geom, mat, 16);
        slot.fade = fade;
        slot.near = li === 0 ? 0 : near - nb;
        slot.far = l.far + (last ? 0 : band);
        slot.mesh.castShadow = this.shadows && li <= t.shadow;
        slot.mesh.receiveShadow = true;
        slot.mesh.name = `kit:${t.name}:${li}`;
        row.push(slot);
        near = l.far;
      });
      this.slots.push(row);
      this.data.push(new Float32Array(0));
      this.counts.push(0);
      this.dirty.push(false);
      this.at.push([Infinity, 0, 0]);
    }
  }

  private alloc(geom: THREE.BufferGeometry, mat: THREE.Material, cap: number): Slot {
    const mesh = new THREE.InstancedMesh(geom, mat, cap);
    mesh.count = 0;
    mesh.visible = false;
    mesh.frustumCulled = true;
    mesh.matrixAutoUpdate = false;
    mesh.customDepthMaterial = this.depth;
    const ks = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4);
    const kt = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4);
    ks.setUsage(THREE.DynamicDrawUsage);
    kt.setUsage(THREE.DynamicDrawUsage);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    geom.setAttribute('aKS', ks);
    geom.setAttribute('aKT', kt);
    this.group.add(mesh);
    return { mesh, ks, kt, cap, fade: new THREE.Vector4(), near: 0, far: 0 };
  }

  private grow(slot: Slot, need: number) {
    if (need <= slot.cap) return;
    let cap = slot.cap;
    while (cap < need) cap *= 2;
    const old = slot.mesh;
    const geom = old.geometry;
    const mesh = new THREE.InstancedMesh(geom, old.material, cap);
    mesh.castShadow = old.castShadow;
    mesh.receiveShadow = old.receiveShadow;
    mesh.name = old.name;
    mesh.matrixAutoUpdate = false;
    mesh.customDepthMaterial = this.depth;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    slot.ks = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4);
    slot.kt = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4);
    slot.ks.setUsage(THREE.DynamicDrawUsage);
    slot.kt.setUsage(THREE.DynamicDrawUsage);
    geom.setAttribute('aKS', slot.ks);
    geom.setAttribute('aKT', slot.kt);
    this.group.remove(old);
    old.dispose();
    this.group.add(mesh);
    slot.mesh = mesh;
    slot.cap = cap;
  }

  /** Replace the instances of type `t` (`count` records of STRIDE floats). */
  set(t: number, data: Float32Array, count: number) {
    this.data[t] = data;
    this.counts[t] = count;
    this.dirty[t] = true;
  }
  count(t: number) {
    return this.counts[t];
  }
  /** The records of type `t` as last handed over (read only; render/alleyprops.ts reads the
   * poles, front doors and garage shutters from them). */
  records(t: number): [Float32Array, number] {
    return [this.data[t], this.counts[t]];
  }

  /**
   * Sort the instances into their LOD meshes around the camera: the types whose data changed
   * or that the camera moved 4 m away from since their last pass, `budget` types per call.
   */
  update(cam: THREE.Vector3, budget = 3) {
    const n = this.types.length;
    let done = 0;
    for (let k = 0; k < n && done < budget; k++) {
      const t = (this.rr + k) % n;
      const a = this.at[t];
      const moved = (a[0] - cam.x) ** 2 + (a[1] - cam.y) ** 2 + (a[2] - cam.z) ** 2 > 16;
      if (!this.dirty[t] && !(moved && this.counts[t] > 0)) continue;
      this.commit(t, cam);
      done++;
      if (done === budget) this.rr = (t + 1) % n;
    }
    // everything visible at once after a jump (teleport): budget Infinity
  }
  /** All types now (after a jump). */
  flush(cam: THREE.Vector3) {
    for (let t = 0; t < this.types.length; t++) this.commit(t, cam);
  }

  private commit(t: number, cam: THREE.Vector3) {
    const row = this.slots[t];
    const d = this.data[t], cnt = this.counts[t];
    const M = 6; // metres the camera may move before the next pass
    const level = terrainOn() ? this.level.get(t) : undefined;
    // Count per LOD first.
    const per = new Array<number>(row.length).fill(0);
    const dist = new Float32Array(cnt);
    for (let i = 0; i < cnt; i++) {
      const o = i * STRIDE;
      const dd = Math.hypot(d[o] - cam.x, d[o + 1] - cam.y, d[o + 2] - cam.z);
      dist[i] = dd;
      for (let l = 0; l < row.length; l++) if (dd >= row[l].near - M && dd <= row[l].far + M) per[l]++;
    }
    let tris = 0;
    for (let l = 0; l < row.length; l++) {
      const slot = row[l];
      this.grow(slot, per[l]);
      const mesh = slot.mesh;
      const im = mesh.instanceMatrix.array as Float32Array;
      const ks = slot.ks.array as Float32Array, kt = slot.kt.array as Float32Array;
      let j = 0;
      for (let i = 0; i < cnt; i++) {
        const dd = dist[i];
        if (dd < slot.near - M || dd > slot.far + M) continue;
        const o = i * STRIDE;
        _p.set(d[o], d[o + 1], d[o + 2]);
        _e.set(d[o + 4], d[o + 3], d[o + 5]);
        _q.setFromEuler(_e);
        _m.compose(_p, _q, _s);
        _m.toArray(im, j * 16);
        // (records hold the turn about y in their fourth number, their width in the seventh)
        if (level !== undefined) levelInstance(im, j * 16, Math.cos(d[o + 3]), -Math.sin(d[o + 3]), Math.max(0.3, d[o + 6] / 2), level);
        ks[j * 4] = d[o + 6];
        ks[j * 4 + 1] = d[o + 7];
        ks[j * 4 + 2] = d[o + 8];
        ks[j * 4 + 3] = d[o + 9];
        kt[j * 4] = d[o + 10];
        kt[j * 4 + 1] = d[o + 11];
        kt[j * 4 + 2] = d[o + 12];
        kt[j * 4 + 3] = d[o + 13];
        j++;
      }
      mesh.count = j;
      mesh.visible = j > 0;
      if (j > 0) {
        mesh.instanceMatrix.clearUpdateRanges();
        mesh.instanceMatrix.addUpdateRange(0, j * 16);
        mesh.instanceMatrix.needsUpdate = true;
        slot.ks.clearUpdateRanges();
        slot.ks.addUpdateRange(0, j * 4);
        slot.ks.needsUpdate = true;
        slot.kt.clearUpdateRanges();
        slot.kt.addUpdateRange(0, j * 4);
        slot.kt.needsUpdate = true;
        // Bounds of the instances (a sphere around the camera ring, padded for stretched parts).
        mesh.boundingSphere = new THREE.Sphere(cam.clone(), slot.far + M + 12);
        const ix = mesh.geometry.index;
        tris += j * (ix ? ix.count / 3 : 0);
      }
    }
    this.tris += tris - (this.lastTris[t] ?? 0);
    this.lastTris[t] = tris;
    this.at[t] = [cam.x, cam.y, cam.z];
    this.dirty[t] = false;
  }
  private lastTris: number[] = [];

  /** Meshes with instances (draw calls before shadows), and per type: instances, triangles. */
  stats() {
    let calls = 0, shadowCalls = 0;
    const types: Record<string, number> = {};
    this.slots.forEach((row, t) => {
      for (const s of row) {
        if (s.mesh.visible) {
          calls++;
          if (s.mesh.castShadow) shadowCalls++;
        }
      }
      types[this.types[t].name] = this.counts[t];
    });
    return { calls, shadowCalls, tris: this.tris, types };
  }
  /** Triangle counts of each type's LODs (one instance, every optional part shown). */
  lodTris() {
    const out: Record<string, number[]> = {};
    for (const t of this.types) out[t.name] = t.lods.map((l) => (l.geom.index ? l.geom.index.count / 3 : 0));
    return out;
  }
}
