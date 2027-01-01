// The lie of the land (고도차). The game's physics stay on one flat plane, the 'local' frame:
// walking, driving, collisions, the stations, the overpasses and the river are where they always
// were. Only the screen bends: every vertex is moved up by W(x, y, z), from a height field T over
// the map (data/<region>.terrain.bin, tools/world/terrain_geo.py):
//
//   W = T(x, z)            at and above the street (local y >= -2)
//   W = Tu(x, z)           deep underground: T smoothed over ~150 m, but not above T smoothed
//                          over ~40 m (nor 0.5 m above T): a platform under a ridge stays level
//                          instead of following the street; under a hollow (where streets and
//                          lines run) it follows the street, smoothed; over the Han it is set so
//                          that the water stays level under a lifted deck
//   W = T - (T - Tu) u     in between, u = (-2 - y) / L clamped to 0..1, L = max(8, T - Tu):
//                          the band of the stairs down. As Tu <= T (+0.5), y + W stretches there
//                          (d/dy = 1 + (T - Tu) / L, 2 at most) and never folds or squeezes a
//                          hall shut. (A smoothstep band that also let Tu > T squeezed a shallow
//                          concourse in a hollow to nothing: Ahyeon, 2026-12-17.)
//
// A building is lifted by one height for all of it (its pad: the lowest T round its footprint but
// where the building meets its street, set per vertex by the core, attribute `ktaPad`), so its
// roof and its rows of windows stay level; on a slope its uphill side sinks into the ground as
// deep as a half-sunk ground floor at most, and under its downhill side a foundation wall goes
// down to the land (render/plinths.ts).
//
// How: three.js's own shader chunks are patched once, before any program is built (this module
// is imported first by main.ts): `project_vertex` and `worldpos_vertex` bend the world position,
// the normal is sheared to match (n' = (nx - Tx ny, ny, nz - Tz ny)), and every material is given
// the shared uniforms (a getter on Material.prototype.onBeforeCompile). No program is added: the
// chunks are the same for every material. The camera and the lights are lifted by W at their own
// place while a frame is drawn (`liftFor`), so the depth, the shadows and the TAA see the bent
// world as the real one. Frustum culling shifts each bounding sphere by the height range under it.
//
// Hand-written ShaderMaterials bend with `#include <kta_warp_vertex>` and `ktaMV(position)`.

import * as THREE from 'three';
import { packVertices } from './lean';
import { fetchBinz, packed } from '../net';

/** The magic second component of `ktaPad`: (pad, PAD_ON) lifts by `pad` instead of W. */
export const PAD_ON = 4096;

const GLSL_COMMON = /* glsl */ `
#ifndef KTA_COMMON
#define KTA_COMMON
uniform highp sampler2D ktaTerr; // T, dT/dx, dT/dz, Tu per grid point (RGBA32F, texelFetch)
uniform vec4 ktaTerrR; // x0, z0, 1 / step, on (0 or 1)
uniform vec3 ktaCam; // the camera in the local frame (before it is lifted)
vec4 ktaTerrS(vec2 xz) {
  if (ktaTerrR.w < 0.5) return vec4(0.0);
  ivec2 sz = textureSize(ktaTerr, 0);
  vec2 g = clamp((xz - ktaTerrR.xy) * ktaTerrR.z, vec2(0.0), vec2(sz - 1) - 0.001);
  ivec2 i = ivec2(floor(g));
  vec2 f = g - vec2(i);
  vec4 a = texelFetch(ktaTerr, i, 0), b = texelFetch(ktaTerr, i + ivec2(1, 0), 0);
  vec4 c = texelFetch(ktaTerr, i + ivec2(0, 1), 0), d = texelFetch(ktaTerr, i + ivec2(1, 1), 0);
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}
// W at a local point and its slope (dW/dx, dW/dz; Tu's own slope is left out).
float ktaWarp(vec3 p, out vec2 grad) {
  vec4 s = ktaTerrS(p.xz);
  float d = s.x - s.w;
  float u = clamp((-2.0 - p.y) / max(8.0, d), 0.0, 1.0);
  grad = s.yz * (1.0 - u);
  return s.x - d * u;
}
float ktaWarp(vec3 p) { vec2 g; return ktaWarp(p, g); }
// A local normal at a local point, leaned with the drawn ground.
vec3 ktaShear(vec3 n, vec3 p) {
  vec2 g;
  ktaWarp(p, g);
  return normalize(vec3(n.x - g.x * n.y, n.y, n.z - g.y * n.y));
}
// A bent (screen-world) point back to the local frame.
vec3 ktaLocal(vec3 w) {
  vec3 p = w;
  p.y = w.y - ktaWarp(p);
  p.y = w.y - ktaWarp(p);
  return p;
}
#endif
`;

const GLSL_VERTEX = /* glsl */ `
${GLSL_COMMON}
// The bent world position of a local point and its view-space position.
vec4 ktaBend(vec4 w) { w.y += ktaWarp(w.xyz); return w; }
vec4 ktaMV(vec3 p) { return viewMatrix * ktaBend(modelMatrix * vec4(p, 1.0)); }
`;

const ch = THREE.ShaderChunk as unknown as Record<string, string>;
ch.kta_warp_vertex = GLSL_VERTEX;
ch.kta_warp_common = GLSL_COMMON; // (for a pass that works places out from the depth)
ch.common = ch.common + GLSL_COMMON;
// The pad attribute: not with skinning, instancing or batching (attribute slots are precious there).
ch.logdepthbuf_pars_vertex =
  ch.logdepthbuf_pars_vertex +
  `
#if !defined(USE_SKINNING) && !defined(USE_INSTANCING) && !defined(USE_BATCHING) && !defined(KTA_PAD_ATTR)
#define KTA_PAD_ATTR
in vec2 ktaPad;
#endif
`;
ch.defaultnormal_vertex = ch.defaultnormal_vertex + '\n#define KTA_TN\n';
ch.normal_vertex = ch.normal_vertex.replace('vNormal = normalize( transformedNormal );', 'vNormal = normalize( transformedNormal );\n#define KTA_VN');
ch.project_vertex = /* glsl */ `
vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
  mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
  mvPosition = instanceMatrix * mvPosition;
#endif
vec4 ktaWp = modelMatrix * mvPosition;
#define KTA_WP
#ifndef KTA_FLAT
{
  vec2 ktaG;
  float ktaH = ktaWarp(ktaWp.xyz, ktaG);
#ifdef KTA_PAD_ATTR
  if (abs(ktaPad.y - ${PAD_ON.toFixed(1)}) < 0.5) { ktaH = ktaPad.x; ktaG = vec2(0.0); }
#endif
  ktaWp.y += ktaH;
#ifdef KTA_TN
  if (dot(ktaG, ktaG) > 0.0) {
    vec3 ktaN = inverseTransformDirection(transformedNormal, viewMatrix);
    ktaN = normalize(vec3(ktaN.x - ktaG.x * ktaN.y, ktaN.y, ktaN.z - ktaG.y * ktaN.y));
    transformedNormal = normalize((viewMatrix * vec4(ktaN, 0.0)).xyz);
#ifdef KTA_VN
    vNormal = transformedNormal;
#endif
  }
#endif
}
#endif
mvPosition = viewMatrix * ktaWp;
gl_Position = projectionMatrix * mvPosition;
`;
// three.js prefilters the sky (the light in every shade: scene.environment) by drawing a small box
// from its middle to the six sides of a cube. It stands at the map's origin, and must not rise with
// the land there: lifted, only the side looking up still saw the sky, and walls got none of its light.
ch.cube_vert = '#define KTA_FLAT\n' + ch.cube_vert;
ch.worldpos_vertex = ch.worldpos_vertex.replace(
  'worldPosition = modelMatrix * worldPosition;',
  `worldPosition = modelMatrix * worldPosition;
#ifdef KTA_WP
  worldPosition.y = ktaWp.y;
#elif !defined(KTA_FLAT)
  worldPosition.y += ktaWarp(worldPosition.xyz);
#endif`,
);

/** The uniforms every material shares (by reference). */
export const TERRAIN_U = {
  ktaTerr: { value: new THREE.DataTexture(new Float32Array(4), 1, 1, THREE.RGBAFormat, THREE.FloatType) as THREE.Texture },
  ktaTerrR: { value: new THREE.Vector4(0, 0, 1, 0) },
  ktaCam: { value: new THREE.Vector3() },
};
TERRAIN_U.ktaTerr.value.needsUpdate = true;

// Every material, made now or later, hands the shared uniforms to its program. The material's
// own onBeforeCompile (if any) still runs, and its text still keys the program cache.
type OBC = (shader: THREE.WebGLProgramParametersWithUniforms, r: THREE.WebGLRenderer) => void;
// The wrapper is made for the material's function of the moment: code that chains onto the
// previous one (`const prev = m.onBeforeCompile; m.onBeforeCompile = (s) => { prev(s); .. }`)
// gets that wrapper, which calls the old function, not itself.
const inner = new WeakMap<THREE.Material, OBC>();
const outer = new WeakMap<OBC, OBC>();
const NOOP: OBC = THREE.Material.prototype.onBeforeCompile as OBC;
function wrap(fn: OBC): OBC {
  let w = outer.get(fn);
  if (!w) {
    w = function (this: unknown, shader, r) {
      const p = shader as unknown as { uniforms: Record<string, THREE.IUniform>; index0AttributeName?: string; morphTargets?: boolean };
      if (p.uniforms) Object.assign(p.uniforms, TERRAIN_U);
      if (p.index0AttributeName === undefined && !p.morphTargets) p.index0AttributeName = 'position';
      fn.call(this, shader, r);
    };
    w.toString = () => fn.toString();
    outer.set(fn, w);
  }
  return w;
}
Object.defineProperty(THREE.Material.prototype, 'onBeforeCompile', {
  configurable: true,
  get(this: THREE.Material) {
    return wrap(inner.get(this) ?? NOOP);
  },
  set(this: THREE.Material, fn: OBC) {
    inner.set(this, fn);
  },
});

// ---------------------------------------------------------------------------------------------
// The field on the CPU: the same numbers, sampled the same way as the shader.

let on = false;
/** Counts the fields set (what was worked out from an older one is stale). */
let fieldNo = 0;
let X0 = 0, Z0 = 0, STEP = 20, INV = 1 / 20, NX = 1, NZ = 1;
let F = new Float32Array(4); // T, Tx, Tz, Tu per point
// Height range per block of 8 x 8 points (min / max of T and Tu): for culling.
const BLK = 8;
let BX = 1, BZ = 1;
let bmin = new Float32Array(1), bmax = new Float32Array(1);
let gmin = 0, gmax = 0;

/** Whether a height field is in use. */
export function terrainOn() {
  return on;
}

function sample4(x: number, z: number, out: number[]) {
  let gx = (x - X0) * INV, gz = (z - Z0) * INV;
  gx = Math.min(Math.max(gx, 0), NX - 1.001);
  gz = Math.min(Math.max(gz, 0), NZ - 1.001);
  const i = Math.floor(gx), j = Math.floor(gz);
  const fx = gx - i, fz = gz - j;
  const a = (j * NX + i) * 4, b = a + 4, c = a + NX * 4, d = c + 4;
  for (let k = 0; k < 4; k++) {
    const top = F[a + k] + (F[b + k] - F[a + k]) * fx;
    const bot = F[c + k] + (F[d + k] - F[c + k]) * fx;
    out[k] = top + (bot - top) * fz;
  }
}
const s4 = [0, 0, 0, 0];

/** T at (x, z): how far the street there is lifted (m). */
export function terrainT(x: number, z: number) {
  if (!on) return 0;
  sample4(x, z, s4);
  return s4[0];
}

/** The slope of T at (x, z): [dT/dx, dT/dz]. */
export function terrainSlope(x: number, z: number): [number, number] {
  if (!on) return [0, 0];
  sample4(x, z, s4);
  return [s4[1], s4[2]];
}

/** W from a sample (T, Tx, Tz, Tu) at local height y (as ktaWarp in the shaders). */
function warpOf(s: number[], y: number) {
  const d = s[0] - s[3];
  const u = Math.min(Math.max((-2 - y) / Math.max(8, d), 0), 1);
  return s[0] - d * u;
}

/** W at a local point: how far it is drawn above where it is. */
export function terrainW(x: number, y: number, z: number) {
  if (!on) return 0;
  sample4(x, z, s4);
  return warpOf(s4, y);
}

/** A point on the screen's (bent) world back in the local frame: the y with y + W(y) = wy
 *  (y + W rises with y, so a bisection finds it). */
export function toLocalY(x: number, wy: number, z: number) {
  if (!on) return wy;
  sample4(x, z, s4);
  let lo = wy - Math.max(s4[0], s4[3]) - 0.01, hi = wy - Math.min(s4[0], s4[3]) + 0.01;
  for (let i = 0; i < 30 && hi - lo > 1e-4; i++) {
    const m = 0.5 * (lo + hi);
    if (m + warpOf(s4, m) < wy) lo = m;
    else hi = m;
  }
  return 0.5 * (lo + hi);
}

/** The lowest and highest W anywhere within r of (x, z). */
export function terrainRange(x: number, z: number, r: number, out: [number, number]) {
  if (!on) {
    out[0] = out[1] = 0;
    return out;
  }
  const s = STEP * BLK;
  const i0 = Math.max(0, Math.floor((x - r - X0) / s)), i1 = Math.min(BX - 1, Math.floor((x + r - X0) / s));
  const j0 = Math.max(0, Math.floor((z - r - Z0) / s)), j1 = Math.min(BZ - 1, Math.floor((z + r - Z0) / s));
  if (i1 < i0 || j1 < j0 || (i1 - i0 + 1) * (j1 - j0 + 1) > 256) {
    out[0] = gmin;
    out[1] = gmax;
    return out;
  }
  let lo = Infinity, hi = -Infinity;
  for (let j = j0; j <= j1; j++)
    for (let i = i0; i <= i1; i++) {
      const k = j * BX + i;
      if (bmin[k] < lo) lo = bmin[k];
      if (bmax[k] > hi) hi = bmax[k];
    }
  out[0] = lo;
  out[1] = hi;
  return out;
}

export interface TerrainData {
  x0: number;
  z0: number;
  step: number;
  nx: number;
  nz: number;
  base: number;
  /** T per point, row z (m). */
  t: Float32Array;
  /** One bit per point: over the Han or on its bank (the file's 'RIVR' block), if it has one. */
  river?: Uint8Array;
  /** Points of the deep field moved after it is worked out, and by how much: pairs (the file's 'DEEP' block,
   *  tools/world/road_level.py: level across the road tunnels under the hills). */
  deeper?: Float32Array;
}

/** Fetch and decode data/<region>.terrain.bin (null without one: the world stays flat). */
export async function loadTerrain(url: string): Promise<TerrainData | null> {
  if (new URLSearchParams(location.search).has('flat')) return null;
  try {
    const buf = await fetchBinz(packed(url));
    const dv = new DataView(buf);
    if (dv.getUint32(0, true) !== 0x5441544b) return null; // 'KTAT'
    const x0 = dv.getFloat32(8, true), z0 = dv.getFloat32(12, true), step = dv.getFloat32(16, true);
    const nx = dv.getUint32(20, true), nz = dv.getUint32(24, true);
    const unit = dv.getFloat32(28, true), base = dv.getFloat32(32, true);
    const q = new Uint16Array(buf, 36, nx * nz);
    const t = new Float32Array(nx * nz);
    for (let i = 0; i < t.length; i++) t[i] = q[i] * unit;
    const tail = 36 + t.length * 2, bits = (t.length + 7) >> 3;
    const river = buf.byteLength >= tail + 4 + bits && dv.getUint32(tail, true) === 0x52564952 ? new Uint8Array(buf, tail + 4, bits) : undefined; // 'RIVR'
    const at = tail + (river ? 4 + bits : 0);
    let deeper: Float32Array | undefined;
    if (buf.byteLength >= at + 8 && dv.getUint32(at, true) === 0x50454544) { // 'DEEP'
      const n = Math.min(dv.getUint32(at + 4, true), Math.floor((buf.byteLength - at - 8) / 6));
      deeper = new Float32Array(n * 2);
      for (let i = 0; i < n; i++) (deeper[i * 2] = dv.getUint32(at + 8 + i * 6, true)), (deeper[i * 2 + 1] = dv.getInt16(at + 12 + i * 6, true) * unit);
    }
    return { x0, z0, step, nx, nz, base, t, river, deeper };
  } catch {
    return null;
  }
}

/** Box blur of a grid along rows then columns, radius r points (in place, via tmp). */
function boxBlur(a: Float32Array, nx: number, nz: number, r: number) {
  const tmp = new Float32Array(Math.max(nx, nz));
  const w = 2 * r + 1;
  for (let j = 0; j < nz; j++) {
    const o = j * nx;
    let s = 0;
    for (let k = -r; k <= r; k++) s += a[o + Math.min(Math.max(k, 0), nx - 1)];
    for (let i = 0; i < nx; i++) {
      tmp[i] = s / w;
      s += a[o + Math.min(i + r + 1, nx - 1)] - a[o + Math.max(i - r, 0)];
    }
    a.set(tmp.subarray(0, nx), o);
  }
  for (let i = 0; i < nx; i++) {
    let s = 0;
    for (let k = -r; k <= r; k++) s += a[Math.min(Math.max(k, 0), nz - 1) * nx + i];
    for (let j = 0; j < nz; j++) {
      tmp[j] = s / w;
      s += a[Math.min(j + r + 1, nz - 1) * nx + i] - a[Math.max(j - r, 0) * nx + i];
    }
    for (let j = 0; j < nz; j++) a[j * nx + i] = tmp[j];
  }
}

/** Smoothing of the underground field: three box passes of this radius (points): sigma ~150 m. */
const TU_R = 7;
/** ...and of the street's own field it may not rise above: two passes of this radius (~40 m). */
const TU_NEAR = 2;

/** The Han's surface (render/hanriver.ts Y_WATER). */
const RIVER_Y = -8.5;

/** Put a height field in use (the texture, the CPU copy, the culling blocks). */
export function setTerrain(d: TerrainData) {
  X0 = d.x0;
  Z0 = d.z0;
  STEP = d.step;
  INV = 1 / d.step;
  NX = d.nx;
  NZ = d.nz;
  const n = NX * NZ;
  const tu = new Float32Array(d.t);
  for (let p = 0; p < 3; p++) boxBlur(tu, NX, NZ, TU_R);
  // Never above the street (lightly smoothed, so the underground keeps clear of its bumps): a
  // field above T would squeeze the halls under a hollow (Ahyeon) and lift the river's bed.
  const near = new Float32Array(d.t);
  for (let p = 0; p < 2; p++) boxBlur(near, NX, NZ, TU_NEAR);
  for (let k = 0; k < n; k++) tu[k] = Math.min(tu[k], near[k], d.t[k] + 0.5);
  // Over the Han the land under a bridge is lifted to carry its deck (tools/world/river_banks.py);
  // the water, RIVER_Y below, stays level: Tu is what makes W 0 there (exact while T <= 6.5 m).
  if (d.river) for (let k = 0; k < n; k++) if (d.river[k >> 3] & (1 << (k & 7))) tu[k] = -d.t[k] * (8 / (-2 - RIVER_Y) - 1);
  if (d.deeper) for (let i = 0; i < d.deeper.length; i += 2) tu[d.deeper[i]] += d.deeper[i + 1];
  F = new Float32Array(n * 4);
  const t = d.t;
  for (let j = 0; j < NZ; j++)
    for (let i = 0; i < NX; i++) {
      const k = j * NX + i;
      const l = t[j * NX + Math.max(i - 1, 0)], r = t[j * NX + Math.min(i + 1, NX - 1)];
      const u = t[Math.max(j - 1, 0) * NX + i], dn = t[Math.min(j + 1, NZ - 1) * NX + i];
      const ex = (Math.min(i + 1, NX - 1) - Math.max(i - 1, 0)) * STEP, ez = (Math.min(j + 1, NZ - 1) - Math.max(j - 1, 0)) * STEP;
      F[k * 4] = t[k];
      F[k * 4 + 1] = (r - l) / ex;
      F[k * 4 + 2] = (dn - u) / ez;
      F[k * 4 + 3] = tu[k];
    }
  BX = Math.ceil(NX / BLK);
  BZ = Math.ceil(NZ / BLK);
  bmin = new Float32Array(BX * BZ).fill(Infinity);
  bmax = new Float32Array(BX * BZ).fill(-Infinity);
  gmin = Infinity;
  gmax = -Infinity;
  for (let j = 0; j < NZ; j++)
    for (let i = 0; i < NX; i++) {
      const k = j * NX + i;
      const lo = Math.min(F[k * 4], F[k * 4 + 3]), hi = Math.max(F[k * 4], F[k * 4 + 3]);
      // A block also covers the bilinear span to the next point: count the point in the blocks
      // on both sides of a block edge.
      const bi = (i / BLK) | 0, bj = (j / BLK) | 0, ci = i && i % BLK === 0 ? bi - 1 : bi, cj = j && j % BLK === 0 ? bj - 1 : bj;
      for (let q = cj; q <= bj; q++) for (let p = ci; p <= bi; p++) {
        const b = q * BX + p;
        if (lo < bmin[b]) bmin[b] = lo;
        if (hi > bmax[b]) bmax[b] = hi;
      }
      if (lo < gmin) gmin = lo;
      if (hi > gmax) gmax = hi;
    }
  const tex = new THREE.DataTexture(F, NX, NZ, THREE.RGBAFormat, THREE.FloatType);
  tex.minFilter = tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  TERRAIN_U.ktaTerr.value = tex;
  TERRAIN_U.ktaTerrR.value.set(X0, Z0, INV, 1);
  on = true;
  fieldNo++;
  // The core gets the same field (building pads, roofs): see main.ts.
}

/** The field as the core takes it: [x0, z0, step, nx, nz] and T per point, then the moved deep points. */
export function terrainForCore(d: TerrainData): [Float32Array, Float32Array] {
  const head = new Float32Array([d.x0, d.z0, d.step, d.nx, d.nz]);
  if (!d.deeper?.length) return [head, d.t];
  const t = new Float32Array(d.t.length + d.deeper.length);
  t.set(d.t);
  t.set(d.deeper, d.t.length);
  return [head, t];
}

// ---------------------------------------------------------------------------------------------
// Culling: three.js tests a bounding sphere in the local frame; the drawn thing is W higher.

const warpFrustums = new WeakSet<THREE.Frustum>();
/** > 0 while a frame is drawn with the lifted camera. */
let drawing = 0;
const rng: [number, number] = [0, 0];
const tmpSphere = new THREE.Sphere();
const tmpBox = new THREE.Box3();
const origSphere = THREE.Frustum.prototype.intersectsSphere;
const origBox = THREE.Frustum.prototype.intersectsBox;
THREE.Frustum.prototype.intersectsSphere = function (this: THREE.Frustum, s: THREE.Sphere) {
  if (!on || !(drawing > 0 || warpFrustums.has(this))) return origSphere.call(this, s);
  terrainRange(s.center.x, s.center.z, s.radius, rng);
  tmpSphere.center.set(s.center.x, s.center.y + (rng[0] + rng[1]) / 2, s.center.z);
  tmpSphere.radius = s.radius + (rng[1] - rng[0]) / 2;
  return origSphere.call(this, tmpSphere);
};
THREE.Frustum.prototype.intersectsBox = function (this: THREE.Frustum, b: THREE.Box3) {
  if (!on || !(drawing > 0 || warpFrustums.has(this))) return origBox.call(this, b);
  const cx = (b.min.x + b.max.x) / 2, cz = (b.min.z + b.max.z) / 2;
  terrainRange(cx, cz, Math.hypot(b.max.x - b.min.x, b.max.z - b.min.z) / 2, rng);
  tmpBox.min.set(b.min.x, b.min.y + rng[0], b.min.z);
  tmpBox.max.set(b.max.x, b.max.y + rng[1], b.max.z);
  return origBox.call(this, tmpBox);
};

// The view and the shadow pass each test some 5,000 meshes a frame, nearly all of which never
// move: the sphere in the world, lifted by the land under it, is kept per object and worked out
// again only when the matrix or the bounds it came from have changed (compared by value: both
// are edited in place all over). Same answer as the sphere test above, without the terrain lookup.
interface CullKey {
  cullKey?: Float64Array;
  /** Placed at its height as drawn (its own pad is 0: the helicopters): the land adds nothing. */
  ktaDrawn?: boolean;
}
const origObject = THREE.Frustum.prototype.intersectsObject;
const keepCulls = !new URLSearchParams(location.search).has('nocullkey');
/** Spheres worked out and spheres reused since the start (debug: __kta.terrain.culls). */
export const cullStats = { made: 0, kept: 0 };
/** The kept numbers of an object: [17..20] its bounding sphere in the world, lifted by the land. */
export function liftedSphere(o: THREE.Object3D): Float64Array {
  const m = o as THREE.Mesh & { boundingSphere?: THREE.Sphere | null; computeBoundingSphere?: () => void };
  let s: THREE.Sphere;
  if (m.boundingSphere !== undefined) {
    if (m.boundingSphere === null) m.computeBoundingSphere!();
    s = m.boundingSphere!;
  } else {
    if (m.geometry.boundingSphere === null) m.geometry.computeBoundingSphere();
    s = m.geometry.boundingSphere!;
  }
  const e = o.matrixWorld.elements, c = s.center;
  // [0..11] the matrix's 12 affine numbers, [12..15] the local sphere, [16] the field, [17..20] the lifted sphere
  let k = (o as CullKey).cullKey;
  if (
    k === undefined ||
    k[9] !== e[12] || k[11] !== e[14] || k[10] !== e[13] || k[0] !== e[0] || k[2] !== e[2] || k[8] !== e[10] || k[6] !== e[8] || k[4] !== e[5] ||
    k[1] !== e[1] || k[3] !== e[4] || k[5] !== e[6] || k[7] !== e[9] ||
    k[12] !== c.x || k[13] !== c.y || k[14] !== c.z || k[15] !== s.radius || k[16] !== fieldNo
  ) {
    k ??= (o as CullKey).cullKey = new Float64Array(21);
    k[0] = e[0]; k[1] = e[1]; k[2] = e[2]; k[3] = e[4]; k[4] = e[5]; k[5] = e[6]; k[6] = e[8]; k[7] = e[9]; k[8] = e[10]; k[9] = e[12]; k[10] = e[13]; k[11] = e[14];
    k[12] = c.x; k[13] = c.y; k[14] = c.z; k[15] = s.radius; k[16] = fieldNo;
    tmpSphere.copy(s).applyMatrix4(o.matrixWorld);
    if ((o as CullKey).ktaDrawn) rng[0] = rng[1] = 0;
    else terrainRange(tmpSphere.center.x, tmpSphere.center.z, tmpSphere.radius, rng);
    k[17] = tmpSphere.center.x;
    k[18] = tmpSphere.center.y + (rng[0] + rng[1]) / 2;
    k[19] = tmpSphere.center.z;
    k[20] = tmpSphere.radius + (rng[1] - rng[0]) / 2;
    cullStats.made++;
  } else cullStats.kept++;
  return k;
}
THREE.Frustum.prototype.intersectsObject = function (this: THREE.Frustum, o: THREE.Object3D) {
  if (!keepCulls || !on || !(drawing > 0 || warpFrustums.has(this))) return origObject.call(this, o as THREE.Mesh);
  const k = liftedSphere(o);
  const x = k[17], y = k[18], z = k[19], r = -k[20], P = this.planes;
  for (let i = 0; i < 6; i++) {
    const n = P[i].normal;
    if (n.x * x + n.y * y + n.z * z + P[i].constant < r) return false;
  }
  return true;
};

/** Debug: three.js's own test of an object against the camera's view as drawn. */
export function viewTest(camera: THREE.Camera) {
  const f = warpedFrustum(new THREE.Frustum(), camera, new THREE.Matrix4());
  return (o: THREE.Object3D) => origObject.call(f, o as THREE.Mesh);
}

/** Debug: visible meshes the kept spheres judge otherwise than three's own test (should be none). */
export function checkCulls(scene: THREE.Scene, camera: THREE.Camera) {
  const f = warpedFrustum(new THREE.Frustum(), camera, new THREE.Matrix4());
  const bad: string[] = [];
  let n = 0, seen = 0;
  scene.traverseVisible((o) => {
    const m = o as THREE.Mesh;
    if (!(m.isMesh || (o as THREE.Line).isLine || (o as THREE.Points).isPoints) || !m.geometry || !m.frustumCulled) return;
    n++;
    const a = f.intersectsObject(m), b = origObject.call(f, m);
    if (b) seen++;
    if (a !== b) bad.push(o.name || o.parent?.name || o.type);
  });
  return { tested: n, seen, bad };
}

/**
 * Set `f` to the camera's frustum as drawn (lifted) for the game's own culling (crowd, cars):
 * its sphere tests then allow for the height under each sphere.
 */
export function warpedFrustum(f: THREE.Frustum, camera: THREE.Camera, pm: THREE.Matrix4) {
  camera.updateMatrixWorld();
  const h = camLift(camera);
  pm.copy(camera.matrixWorld);
  pm.elements[13] += h;
  pm.invert().premultiply(camera.projectionMatrix);
  f.setFromProjectionMatrix(pm);
  warpFrustums.add(f);
  return f;
}

// ---------------------------------------------------------------------------------------------
// The camera and the lights are lifted while a frame is drawn.

const warpCams = new WeakSet<THREE.Camera>();
const followers = new Set<THREE.Object3D>();
let lights: THREE.Light[] = [];
let lightsAt = -1e9;
let lifts = 0;

let mainCam: THREE.Camera | null = null;
/** Draw this camera's frames in the bent world (the game camera first, then photo cameras). */
export function warpCamera(c: THREE.Camera) {
  warpCams.add(c);
  mainCam ??= c;
}
/** How far the game camera is lifted when drawn (its rays start that much higher). */
export function viewLift() {
  if (!on || !mainCam) return 0;
  mainCam.updateMatrixWorld();
  return camLift(mainCam);
}
/** Lift this object with the camera while drawing (the sky dome, centred on the camera). */
export function liftWith(o: THREE.Object3D) {
  followers.add(o);
}

let focus: [number, number, number] | null = null;
/**
 * What the camera looks at (the player): the camera is lifted by the higher of W under itself
 * and W at the focus, so walking up a hill the player stays where he is on the screen, and the
 * camera never sinks into the hill behind him.
 */
export function setFocus(x: number, y: number, z: number) {
  focus = [x, y, z];
}

function camLift(c: THREE.Camera) {
  const e = c.matrixWorld.elements;
  const wc = terrainW(e[12], e[13], e[14]);
  if (!focus || Math.hypot(focus[0] - e[12], focus[2] - e[14]) > 40) return wc;
  return Math.max(wc, terrainW(focus[0], focus[1], focus[2]));
}

type Saved = { o: THREE.Object3D; y: number; t?: THREE.Object3D; ty?: number }[];
const saved: Saved = [];

let lastScene: THREE.Object3D | null = null;
function liftAll(scene: THREE.Object3D, camera: THREE.Camera) {
  lastScene = scene;
  splitPending();
  camera.updateMatrixWorld();
  const e = camera.matrixWorld.elements;
  TERRAIN_U.ktaCam.value.set(e[12], e[13], e[14]);
  const h = camLift(camera);
  saved.length = 0;
  const lift = (o: THREE.Object3D, dy: number) => {
    saved.push({ o, y: o.position.y });
    o.position.y += dy;
    o.updateMatrixWorld();
  };
  lift(camera, h);
  for (const f of followers) if (f.parent) lift(f, h);
  // The lights: a sun at W of its target (the player), lamps at W of their own place.
  if (lifts++ - lightsAt > 60 || lightsAt < 0) {
    lightsAt = lifts;
    lights = [];
    scene.traverse((o) => {
      if ((o as THREE.Light).isLight && !(o as THREE.HemisphereLight).isHemisphereLight && !(o as THREE.AmbientLight).isAmbientLight) lights.push(o as THREE.Light);
    });
  }
  for (const l of lights) {
    const t = (l as THREE.DirectionalLight).target as THREE.Object3D | undefined;
    if ((l as THREE.DirectionalLight).isDirectionalLight && t) {
      t.updateMatrixWorld();
      const te = t.matrixWorld.elements;
      const dy = terrainW(te[12], te[13], te[14]);
      saved.push({ o: l, y: l.position.y, t, ty: t.position.y });
      l.position.y += dy;
      t.position.y += dy;
      l.updateMatrixWorld();
      t.updateMatrixWorld();
    } else {
      l.updateMatrixWorld();
      const le = l.matrixWorld.elements;
      const dy = terrainW(le[12], le[13], le[14]);
      const s: Saved[number] = { o: l, y: l.position.y };
      l.position.y += dy;
      if (t) {
        t.updateMatrixWorld();
        const te = t.matrixWorld.elements;
        s.t = t;
        s.ty = t.position.y;
        t.position.y += terrainW(te[12], te[13], te[14]);
        t.updateMatrixWorld();
      }
      saved.push(s);
      l.updateMatrixWorld();
    }
  }
}

function restoreAll() {
  for (let i = saved.length - 1; i >= 0; i--) {
    const s = saved[i];
    s.o.position.y = s.y;
    s.o.updateMatrixWorld();
    if (s.t) {
      s.t.position.y = s.ty!;
      s.t.updateMatrixWorld();
    }
  }
  saved.length = 0;
}

/** Whether a frame is being drawn with the lifted camera now. */
export function terrainDrawing() {
  return drawing > 0;
}

/**
 * Wrap `obj.render(scene, camera, ...)` (the renderer, the post chain): while it runs with a
 * camera given to warpCamera, the camera, its followers and the scene's lights are lifted.
 * Calls nested inside one another lift once.
 */
export function liftDuring<T extends { render: (...a: never[]) => unknown }>(obj: T) {
  const orig = obj.render.bind(obj) as (...a: unknown[]) => unknown;
  (obj as unknown as { render: (...a: unknown[]) => unknown }).render = (...a: unknown[]) => {
    const scene = a[0] as THREE.Object3D, camera = a[1] as THREE.Camera;
    if (drawing > 0 || !on || !camera || !warpCams.has(camera)) {
      if (camera && warpCams.has(camera) && drawing === 0) {
        camera.updateMatrixWorld();
        const e = camera.matrixWorld.elements;
        TERRAIN_U.ktaCam.value.set(e[12], e[13], e[14]);
      }
      return orig(...a);
    }
    liftAll(scene, camera);
    drawing++;
    try {
      return orig(...a);
    } finally {
      drawing--;
      restoreAll();
    }
  };
}

/**
 * Where a local point is drawn on the screen: like `v.project(camera)` for a camera given to
 * warpCamera (with the camera where it is between frames, in the local frame).
 */
const origProject = THREE.Vector3.prototype.project;
THREE.Vector3.prototype.project = function (this: THREE.Vector3, camera: THREE.Camera) {
  if (on && drawing === 0 && warpCams.has(camera)) this.y += terrainW(this.x, this.y, this.z) - camLift(camera);
  return origProject.call(this, camera);
};

/**
 * A ray from the camera (local frame, as Raycaster.setFromCamera gives it) to the first point of
 * the bent ground (T) it meets, in the local frame; null if it meets none within `far`.
 * The ray is marched in the bent world (from the lifted camera) and the hit put back.
 */
export function rayToGround(o: THREE.Vector3, d: THREE.Vector3, far = 600, out = new THREE.Vector3()) {
  const h0 = terrainW(o.x, o.y, o.z);
  let prev = 0;
  const f = (t: number) => o.y + h0 + d.y * t - terrainT(o.x + d.x * t, o.z + d.z * t);
  if (f(0) < 0) return null;
  for (let t = 1; t <= far; t += t < 50 ? 1 : 4) {
    if (f(t) < 0) {
      let a = prev, b = t;
      for (let k = 0; k < 20; k++) {
        const m = (a + b) / 2;
        if (f(m) < 0) b = m;
        else a = m;
      }
      out.set(o.x + d.x * b, o.y + h0 + d.y * b, o.z + d.z * b);
      out.y = toLocalY(out.x, out.y, out.z);
      return out;
    }
    prev = t;
  }
  return null;
}

/**
 * A ray from the camera in the local frame, as drawn: the same direction from the lifted eye.
 * Returns the bent-world origin (copy) so callers can march it; see toLocalY for hits.
 */
export function eyeLift(o: THREE.Vector3) {
  return terrainW(o.x, o.y, o.z);
}

// ---------------------------------------------------------------------------------------------
// Long triangles: the bend happens at the vertices, so a ground triangle 50 m long would cut
// through the hill under it. Edges longer than `len` in plan (xz) are halved, by the edge's
// own length only, so neighbours sharing an edge split it the same way (no cracks).

/** How many vertices the splitting has added (stats). */
export const splitStats = { geos: 0, before: 0, after: 0, ms: 0 };

/**
 * Split every triangle edge longer than `len` (m, in xz after `matrix`, if any) whose middle is
 * off the straight line between its ends by more than `tol` in T, or longer than 6 `len` anyway.
 * Works on indexed or plain BufferGeometry; all attributes are interpolated linearly
 * (normals renormalised). Returns the same geometry if nothing needed splitting.
 */
export function splitLong(g: THREE.BufferGeometry, len = 8, tol = 0.02, matrix?: THREE.Matrix4): THREE.BufferGeometry {
  if (!on) return g;
  const pos = g.getAttribute('position') as THREE.BufferAttribute | undefined;
  if (!pos || !pos.array || (pos as unknown as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute) return g;
  const t0 = performance.now();
  const names = Object.keys(g.attributes).filter((n) => !(g.attributes[n] as unknown as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute && g.attributes[n].array);
  const attrs = names.map((n) => g.attributes[n] as THREE.BufferAttribute);
  const n0 = pos.count;
  const idx: ArrayLike<number> = g.index ? g.index.array : Uint32Array.from({ length: n0 }, (_, i) => i);
  const ni0 = Math.floor(idx.length / 3) * 3;
  // World xz per vertex, and T there (NaN until asked for).
  let cap = n0 + (n0 >> 1) + 64;
  let X = new Float64Array(cap), Z = new Float64Array(cap), Tv = new Float64Array(cap).fill(NaN);
  const v = new THREE.Vector3();
  if (!matrix && !pos.normalized && pos.itemSize === 3) for (let i = 0, p = pos.array; i < n0; i++) (X[i] = p[i * 3]), (Z[i] = p[i * 3 + 2]);
  else
    for (let i = 0; i < n0; i++) {
      v.fromBufferAttribute(pos, i);
      if (matrix) v.applyMatrix4(matrix);
      X[i] = v.x;
      Z[i] = v.z;
    }
  const len2 = len * len, far2 = 36 * len2;
  const tOf = (i: number) => {
    const t = Tv[i];
    return t === t ? t : (Tv[i] = terrainT(X[i], Z[i]));
  };
  const needs = (lo: number, hi: number) => {
    const dx = X[hi] - X[lo], dz = Z[hi] - Z[lo];
    const l2 = dx * dx + dz * dz;
    if (l2 <= len2) return false;
    if (l2 > far2) return true;
    return Math.abs(terrainT((X[lo] + X[hi]) / 2, (Z[lo] + Z[hi]) / 2) - (tOf(lo) + tOf(hi)) / 2) > tol;
  };
  // (most of what comes has nothing to split: found out before anything is copied)
  let first = 0;
  while (first < ni0 && !needs(idx[first], idx[first + 1]) && !needs(idx[first + 1], idx[first + 2]) && !needs(idx[first + 2], idx[first])) first += 3;
  if (first >= ni0) return g;
  // Growable stores: the attributes' values, the triangles, and the halves of edges by their ends.
  const sizes = attrs.map((a) => a.itemSize);
  const grown = <T extends THREE.TypedArray>(a: T, n: number): T => {
    const b = new (a.constructor as new (n: number) => T)(n);
    b.set(a.length > n ? (a.subarray(0, n) as T) : a);
    return b;
  };
  const data = attrs.map((a, q) => grown((a.array as THREE.TypedArray).subarray(0, n0 * sizes[q]), cap * sizes[q]));
  let nv = n0;
  let ends = new Uint32Array((cap - n0) * 2);
  let slots = 256;
  while (slots < (cap - n0) * 2) slots *= 2;
  let table = new Int32Array(slots).fill(-1);
  const slotOf = (lo: number, hi: number) => {
    let h = (Math.imul(lo, 0x9e3779b1) ^ Math.imul(hi, 0x85ebca6b)) >>> 0;
    h = (h ^ (h >>> 15)) & (slots - 1);
    for (let k = table[h]; k >= 0 && (ends[(k - n0) * 2] !== lo || ends[(k - n0) * 2 + 1] !== hi); k = table[h]) h = (h + 1) & (slots - 1);
    return h;
  };
  const mid = (a: number, b: number): number => {
    const lo = a < b ? a : b, hi = a < b ? b : a;
    let h = slotOf(lo, hi);
    if (table[h] >= 0) return table[h];
    if (nv === cap) {
      cap = cap * 2 - (n0 >> 1);
      X = grown(X, cap);
      Z = grown(Z, cap);
      Tv = grown(Tv, cap).fill(NaN, nv);
      for (let q = 0; q < data.length; q++) data[q] = grown(data[q], cap * sizes[q]);
      ends = grown(ends, (cap - n0) * 2);
      while (slots < (cap - n0) * 2) slots *= 2;
      table = new Int32Array(slots).fill(-1);
      for (let k = n0; k < nv; k++) table[slotOf(ends[(k - n0) * 2], ends[(k - n0) * 2 + 1])] = k;
      h = slotOf(lo, hi);
    }
    const k = nv++;
    X[k] = (X[lo] + X[hi]) / 2;
    Z[k] = (Z[lo] + Z[hi]) / 2;
    for (let q = 0; q < data.length; q++) {
      const s = sizes[q], d = data[q];
      for (let c = 0; c < s; c++) d[k * s + c] = (d[lo * s + c] + d[hi * s + c]) / 2;
    }
    ends[(k - n0) * 2] = lo;
    ends[(k - n0) * 2 + 1] = hi;
    table[h] = k;
    return k;
  };
  let out = new Uint32Array(ni0 * 2 + 96), no = 0;
  const triStart = new Uint32Array(ni0 / 3 + 1);
  for (let t = 0; t < first; t += 3) triStart[t / 3] = t;
  for (; no < first; no++) out[no] = idx[no];
  const stack = new Float64Array(4 * 64);
  for (let t = first; t < ni0; t += 3) {
    triStart[t / 3] = no;
    stack[0] = idx[t], stack[1] = idx[t + 1], stack[2] = idx[t + 2], stack[3] = 0;
    let sp = 4;
    const push = (a: number, b: number, c: number, d: number) => {
      stack[sp] = a, stack[sp + 1] = b, stack[sp + 2] = c, stack[sp + 3] = d;
      sp += 4;
    };
    while (sp) {
      sp -= 4;
      const a = stack[sp], b = stack[sp + 1], c = stack[sp + 2], depth = stack[sp + 3];
      // (each edge from its lower end, so that both its triangles judge it alike)
      const deep = depth > 12;
      const sab = !deep && (a < b ? needs(a, b) : needs(b, a)), sbc = !deep && (b < c ? needs(b, c) : needs(c, b)), sca = !deep && (c < a ? needs(c, a) : needs(a, c));
      if (!sab && !sbc && !sca) {
        if (no + 3 > out.length) out = grown(out, out.length * 2);
        out[no] = a, out[no + 1] = b, out[no + 2] = c;
        no += 3;
        continue;
      }
      const d = depth + 1;
      if (sab && sbc && sca) {
        const ab = mid(a, b), bc = mid(b, c), ca = mid(c, a);
        push(a, ab, ca, d), push(ab, b, bc, d), push(ca, bc, c, d), push(ab, bc, ca, d);
      } else if (sab && sbc) {
        const ab = mid(a, b), bc = mid(b, c);
        push(a, ab, c, d), push(ab, bc, c, d), push(ab, b, bc, d);
      } else if (sbc && sca) {
        const bc = mid(b, c), ca = mid(c, a);
        push(a, b, bc, d), push(a, bc, ca, d), push(ca, bc, c, d);
      } else if (sca && sab) {
        const ca = mid(c, a), ab = mid(a, b);
        push(a, ab, ca, d), push(ab, b, c, d), push(ab, c, ca, d);
      } else if (sab) {
        const ab = mid(a, b);
        push(a, ab, c, d), push(ab, b, c, d);
      } else if (sbc) {
        const bc = mid(b, c);
        push(a, b, bc, d), push(a, bc, c, d);
      } else {
        const ca = mid(c, a);
        push(a, b, ca, d), push(ca, b, c, d);
      }
    }
  }
  triStart[ni0 / 3] = no;
  const n1 = nv;
  attrs.forEach((a, q) => {
    const arr = data[q].slice(0, n1 * sizes[q]) as THREE.TypedArray;
    const na = new THREE.BufferAttribute(arr, a.itemSize, a.normalized);
    na.usage = a.usage;
    const cb = (a as unknown as { onUploadCallback: () => void }).onUploadCallback;
    if (cb) na.onUpload(cb);
    if (names[q] === 'normal' && !a.normalized) {
      for (let i = n0; i < n1; i++) {
        v.fromBufferAttribute(na, i).normalize();
        na.setXYZ(i, v.x, v.y, v.z);
      }
    }
    g.setAttribute(names[q], na);
  });
  const ni = n1 < 65536 ? new Uint16Array(out.subarray(0, no)) : out.slice(0, no);
  const ia = new THREE.BufferAttribute(ni, 1);
  const icb = g.index ? (g.index as unknown as { onUploadCallback: () => void }).onUploadCallback : undefined;
  if (icb) ia.onUpload(icb);
  g.setIndex(ia);
  // Groups (one material each) keep their triangles, now more of them.
  const groups = g.groups.map((gr) => ({ ...gr }));
  g.clearGroups();
  const nt = Math.floor(idx.length / 3);
  for (const gr of groups) {
    const a = Math.min(nt, Math.floor(gr.start / 3)), b = Math.min(nt, Math.floor(Math.min(gr.start + gr.count, ni0) / 3));
    g.addGroup(triStart[a], triStart[b] - triStart[a], gr.materialIndex);
  }
  splitStats.geos++;
  splitStats.before += n0;
  splitStats.after += n1;
  splitStats.ms += performance.now() - t0;
  return g;
}

/**
 * Give a rigid model one lift for all of it (`pad`, m): its own `ktaPad` attribute. With `use`
 * false the attribute is there but off (the vertices bend with the land as usual), so meshes
 * merged from both kinds share one attribute set.
 */
export function padGeometry(g: THREE.BufferGeometry, pad: number, use = true) {
  const n = g.getAttribute('position').count;
  const a = new Float32Array(n * 2);
  if (use)
    for (let i = 0; i < n; i++) {
      a[i * 2] = pad;
      a[i * 2 + 1] = PAD_ON;
    }
  g.setAttribute('ktaPad', new THREE.BufferAttribute(a, 2));
}

/** Pads set apart from the lowest-corner rule (the core's `set_hill`), by the mean of a footprint's corners. */
export const padOverride = new Map<number, number>();
export const padKey = (cx: number, cz: number) => Math.round(cx * 10) * 1e6 + Math.round(cz * 10);
export function padKeyOf(pts: ArrayLike<number>) {
  let sx = 0, sz = 0;
  const n = pts.length >> 1;
  for (let i = 0; i < n; i++) (sx += pts[i * 2]), (sz += pts[i * 2 + 1]);
  return padKey(sx / n, sz / n);
}

/** How far the ground may cover a footprint that is no building of the core's (m). */
export const PAD_SINK = 0.4;
/** The core's pad of the building whose corners' mean is (x, z), NaN when there is none (Game.pad_of). */
let corePad: ((x: number, z: number) => number) | null = null;
export function setCorePad(f: (x: number, z: number) => number) {
  corePad = f;
}

/** A footprint's pad (x, z pairs): the core's for a building (kta_core::terrain::Terrain::pad_on:
 * the ground at its street walls; the downhill side stands on a plinth, render/plinths.ts), else
 * the lowest T at its corners but no more than PAD_SINK below the highest. */
/** The core's pad of the building a wall point belongs to (kta_core World::pad_at). */
let coreWall: ((x: number, z: number) => number) | null = null;
export function setCoreWallPad(f: (x: number, z: number) => number) {
  coreWall = f;
}
/** From this drop on a building's downhill side has lower storeys of its own (render/plinths.ts
 *  LOW_FROM), with the shop fronts at the foot. */
const LOWER_STOREY = 2.8;
/**
 * The height (T's scale) a sign on a wall hangs from, so that it is drawn at `y` over it whatever
 * the land under its own middle does: the building's pad, as the building stands level on it; but
 * a ground-floor sign stays by the pavement at (sx, sz), its own place, where the lower storeys
 * look out, and so does one on no building of the core's (a subway canopy's). (x, z) just inside
 * the wall, y the sign's height over the street.
 */
export function wallBase(x: number, z: number, y: number, sx: number, sz: number) {
  const t = terrainT(sx, sz);
  if (!on || !coreWall) return t;
  let p = coreWall(x, z);
  // Nothing behind it but a building right before it: a map sign facing into that building, back to
  // back with the building's own. On the flat that one hides it; with its pad it goes on doing so.
  if (p !== p && Math.hypot(x - sx, z - sz) < 1) p = coreWall((x = 2 * sx - x), (z = 2 * sz - z));
  return p !== p || (p - terrainT(x, z) > LOWER_STOREY && y < 4.6) ? t : p;
}

/** T alone (terrainT for the instance loops). */
function heightT(x: number, z: number) {
  const gx = Math.min(Math.max((x - X0) * INV, 0), NX - 1.001), gz = Math.min(Math.max((z - Z0) * INV, 0), NZ - 1.001);
  const i = Math.floor(gx), j = Math.floor(gz), fx = gx - i, fz = gz - j;
  const a = (j * NX + i) * 4, c = a + NX * 4;
  const top = F[a] + (F[a + 4] - F[a]) * fx, bot = F[c] + (F[c + 4] - F[c]) * fx;
  return top + (bot - top) * fz;
}

/**
 * Keep an instance level. Instances bend with the land vertex by vertex, so a wide thing on a
 * building's wall (a sign, a cornice, a shutter) leant with the street while the wall behind it
 * stands level: up to metres apart at its ends. Its matrix (`e`, 16 floats from `o`, already
 * composed) is sheared the other way: what is drawn stands level at the height the land gives its
 * middle, its two ends (`hw` either side along the unit vector tx, tz) exactly there. `deep`:
 * across its depth too; not for a flat thing, whose face would be lit as if it leant (three.js
 * turns an instance's normals by the matrix itself, right for a turn but not for a shear).
 */
export function levelInstance(e: Float32Array | number[], o: number, tx: number, tz: number, hw: number, deep: boolean) {
  if (!on) return;
  const x = e[o + 12], z = e[o + 14];
  const t = heightT(x, z), a = heightT(x - tx * hw, z - tz * hw), b = heightT(x + tx * hw, z + tz * hw);
  const g = (b - a) / (2 * hw), n = deep ? heightT(x - tz, z + tx) - t : 0;
  for (let c = o; c < o + 12; c += 4) e[c + 1] -= g * (e[c] * tx + e[c + 2] * tz) + n * (e[c + 2] * tx - e[c] * tz);
  e[o + 13] += t - (a + b) / 2;
}

export function padOf(pts: ArrayLike<number>) {
  if (!on) return 0;
  // (a house up on its own platform: render/hillside.ts)
  if (padOverride.size && pts.length >= 2) {
    const o = padOverride.get(padKeyOf(pts));
    if (o !== undefined) return o;
  }
  if (corePad && pts.length >= 6) {
    let sx = 0, sz = 0;
    const n = pts.length >> 1;
    for (let i = 0; i < n; i++) (sx += pts[i * 2]), (sz += pts[i * 2 + 1]);
    const p = corePad(sx / n, sz / n);
    if (p === p) return p;
  }
  let m = Infinity, M = -Infinity;
  for (let i = 0; i + 1 < pts.length; i += 2) {
    const t = terrainT(pts[i], pts[i + 1]);
    m = Math.min(m, t);
    M = Math.max(M, t);
  }
  return Number.isFinite(m) ? Math.max(m, M - PAD_SINK) : 0;
}

/** Debug (`__kta.terrain`): the field at a point, what the splitting cost. */
export const terrainDebug = {
  on: () => on,
  T: (x: number, z: number) => terrainT(x, z),
  W: (x: number, y: number, z: number) => terrainW(x, y, z),
  slope: (x: number, z: number) => terrainSlope(x, z),
  split: () => ({ ...splitStats, ms: Math.round(splitStats.ms) }),
  /** Hide the visible meshes the box filter of `near` picks (debugging); returns how many. */
  hide: (x: number, z: number, r: number, y0: number, y1: number, kind = '') => {
    let n = 0;
    const b = new THREE.Box3();
    const hit: THREE.Object3D[] = [];
    lastScene?.traverseVisible((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh || !m.geometry) return;
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
      b.copy(m.geometry.boundingBox!).applyMatrix4(m.matrixWorld);
      if (b.min.x > x + r || b.max.x < x - r || b.min.z > z + r || b.max.z < z - r || b.min.y < y0 || b.max.y > y1) return;
      const mat = Array.isArray(m.material) ? m.material[0] : m.material;
      if (kind && mat?.type !== kind) return;
      hit.push(m);
    });
    for (const m of hit) (m.visible = false), n++;
    return n;
  },
  /** Visible meshes whose world box reaches within r of (x, z) between local heights y0 and y1. */
  near: (x: number, z: number, r: number, y0: number, y1: number) => {
    const out: { name: string; mat: string; box: number[]; pad: boolean; why: string; tris: number }[] = [];
    const b = new THREE.Box3();
    lastScene?.traverseVisible((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh || !m.geometry) return;
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
      b.copy(m.geometry.boundingBox!).applyMatrix4(m.matrixWorld);
      if (b.min.x > x + r || b.max.x < x - r || b.min.z > z + r || b.max.z < z - r || b.min.y > y1 || b.max.y < y0) return;
      const mat = Array.isArray(m.material) ? m.material[0] : m.material;
      const col = (mat as THREE.MeshStandardMaterial)?.color?.getHexString?.() ?? '';
      out.push({ name: `${m.parent?.name ?? ''}/${m.name}`, mat: `${mat?.type}:${col}:${(mat as THREE.Material)?.side}`, box: [b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z].map((v) => Math.round(v)), pad: !!m.geometry.getAttribute('ktaPad'), why: `${seenGeo.has(m.geometry) ? 'seen' : 'unseen'}:${noSplitWhy(m)}`, tris: (m.geometry.index?.count ?? m.geometry.getAttribute('position').count) / 3 });
    });
    return out;
  },
};

// ---------------------------------------------------------------------------------------------
// Everything flat and large added to the scene is split on its way in (before its first draw):
// park lawns, plazas, decks, rails, kerbs, complex grounds, station halls. Moving things (a matrix
// that updates itself and is not the identity), instanced, skinned and padded meshes are left.
// After the first frames, at most SPLIT_MS a frame (a hall built later waits a frame or two).

const seenGeo = new WeakSet<THREE.BufferGeometry>();
let pending: THREE.Object3D[] = [];
const origAdd = THREE.Object3D.prototype.add;
THREE.Object3D.prototype.add = function (this: THREE.Object3D, ...objs: THREE.Object3D[]) {
  if (on) for (const o of objs) pending.push(o);
  return origAdd.apply(this, objs);
};

/** Vertices already in place in the world: no turn, no scale, no shift along the ground. (A lift is
 * fine: the yards of schools and hospitals lie a centimetre up by their position, and were left as
 * triangles 100 m long, metres over the land under them.) */
function identityLike(e: number[]) {
  return Math.abs(e[0] - 1) < 1e-6 && Math.abs(e[5] - 1) < 1e-6 && Math.abs(e[10] - 1) < 1e-6 && Math.abs(e[1]) + Math.abs(e[2]) + Math.abs(e[4]) + Math.abs(e[6]) + Math.abs(e[8]) + Math.abs(e[9]) < 1e-6 && Math.abs(e[12]) + Math.abs(e[14]) < 1e-3 && Math.abs(e[13]) < 0.5;
}

const bbW = new THREE.Box3();
/** Why a mesh is not split ('' when it is to be). */
function noSplitWhy(m: THREE.Mesh): string {
  if (!m.isMesh || (m as THREE.InstancedMesh).isInstancedMesh || (m as THREE.SkinnedMesh).isSkinnedMesh || m.userData.noSplit) return 'kind';
  const g = m.geometry;
  if (!g) return 'nogeo';
  if (g.userData.noSplit || g.attributes.ktaPad || g.morphAttributes.position) return 'flag';
  const pos = g.attributes.position as THREE.BufferAttribute | undefined;
  if (!pos || !pos.array || (pos as unknown as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute) return 'attr';
  if (pos.usage !== THREE.StaticDrawUsage) return 'usage';
  if (g.drawRange.start !== 0 || g.drawRange.count !== Infinity || pos.count < 3) return 'range';
  m.updateWorldMatrix(true, false);
  if (m.matrixAutoUpdate && !identityLike(m.matrixWorld.elements)) return 'moving';
  if (!g.boundingBox) g.computeBoundingBox();
  bbW.copy(g.boundingBox!).applyMatrix4(m.matrixWorld);
  if (Math.max(bbW.max.x - bbW.min.x, bbW.max.z - bbW.min.z) < 8) return 'small';
  return '';
}

function maybeSplit(o: THREE.Object3D) {
  const m = o as THREE.Mesh;
  if (!m.isMesh || !m.geometry || seenGeo.has(m.geometry)) return;
  seenGeo.add(m.geometry);
  if (!noSplitWhy(m)) splitLong(m.geometry, 8, 0.02, m.matrixWorld);
  // (an instanced mesh's own few vertices are not worth it; round and polished things keep finer normals)
  if ((m as THREE.InstancedMesh).isInstancedMesh && (m.geometry.attributes.position?.count ?? 0) < 1500) return;
  const mat = (Array.isArray(m.material) ? m.material[0] : m.material) as THREE.MeshStandardMaterial | undefined;
  packVertices(m.geometry, (m as THREE.SkinnedMesh).isSkinnedMesh || !mat || (mat.roughness ?? 1) < 0.5 || (mat.metalness ?? 0) > 0.4);
}

const SPLIT_MS = 6;
let queue: THREE.Mesh[] = [];
let free = true;
/** While the loading cover is up everything is split at once. */
export function splitFreely(on: boolean) {
  free = on;
}
/** Split what was added since the last frames (called before each lifted draw). */
function splitPending(all = false) {
  if (pending.length) {
    const list = pending;
    pending = [];
    for (const o of list)
      o.traverse((c) => {
        if ((c as THREE.Mesh).isMesh) queue.push(c as THREE.Mesh);
      });
  }
  if (!queue.length) return;
  const t0 = performance.now(), unlimited = all || free;
  let i = 0;
  for (; i < queue.length; i++) {
    if (!unlimited && performance.now() - t0 > SPLIT_MS) break;
    maybeSplit(queue[i]);
  }
  queue = i >= queue.length ? [] : queue.slice(i);
}

/** Split everything already in `root` (once the field is set, for what was added before). */
export function splitScene(root: THREE.Object3D) {
  pending.push(root);
  splitPending(true);
}

/**
 * A rigid model (a landmark) lifted by one height for all of it: the lowest T under the corners
 * of its box, `parent` the group it is going into (placed already). Its plain meshes take a
 * `ktaPad`; instanced ones bend with the land, as do those with `userData.onLand` (what stands at
 * places of its own on the pavement). `at`: this height instead. Returns the pad.
 */
export function padTree(root: THREE.Object3D, parent: THREE.Object3D, at?: number) {
  if (!on) return 0;
  parent.updateMatrixWorld(true);
  root.updateMatrixWorld(true);
  const box = new THREE.Box3();
  const m = new THREE.Matrix4();
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh || !mesh.geometry) return;
    if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
    m.multiplyMatrices(parent.matrixWorld, mesh.matrixWorld);
    box.union(mesh.geometry.boundingBox!.clone().applyMatrix4(m));
  });
  if (box.isEmpty()) return 0;
  const pad = at ?? Math.min(terrainT(box.min.x, box.min.z), terrainT(box.max.x, box.min.z), terrainT(box.min.x, box.max.z), terrainT(box.max.x, box.max.z), terrainT((box.min.x + box.max.x) / 2, (box.min.z + box.max.z) / 2));
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh || mesh.userData.onLand || (mesh as THREE.InstancedMesh).isInstancedMesh || (mesh as THREE.SkinnedMesh).isSkinnedMesh || !mesh.geometry?.getAttribute('position')) return;
    padGeometry(mesh.geometry, pad);
  });
  return pad;
}
