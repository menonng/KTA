// Surface relief: what tessellated displacement would give the city's walls and pavements, done
// the way WebGL2 allows (it has no tessellation or geometry stage): analytic relief shading,
// parallax occlusion traced in the pixel shader, and water and snow that follow the relief.
//
//  - Q.relief (settings.ts) is fixed per page load and goes into the shaders as `#define
//    KTA_RELIEF n` inside the programs that exist anyway (the road, ground and building materials),
//    so no tier gets a program more. At 0 (낮음, 기본) the preprocessor removes every line of it:
//    the same picture and the same cost as before.
//  - 1: analytic shading only (block heights and tilts, chamfered arrises, joint occlusion).
//  - 2: parallax occlusion near the camera. The 300 mm pavement blocks are traced against their own
//    analytic profile (no texture: per-block height, 45-degree chamfers, sand down in the joints);
//    brick, tile, granite and panel walls and the paver ground against photo height maps (Poly
//    Haven displacement maps, CC0), fetched after the first frame (the sampler starts on a flat
//    1x1 layer). Steps follow the parallax in pixels and stop once it is under a pixel.
//  - 3 (최상): more steps, and the sun's shadow inside the pavement joints.
//  - RELIEF.uRelief (0..1) scales the step budget for the 최상 ladder in main.ts (relief goes
//    before the resolution does); at 0 the parallax is skipped (a uniform branch).
//
// The parallax shifts only the texture lookup: the depth buffer, GTAO, the sun's shadow map and
// silhouettes stay flat (edges of a pavement or a wall show it at grazing angles).
import * as THREE from 'three';
import { Q } from '../settings';

export const RELIEF = {
  /** Ladder factor 0..1 on the parallax step budget (main.ts LADDER). */
  uRelief: { value: 1 },
  /** Direction towards the sun (or the moon at night), world, unit (render/environment.ts). */
  uSunL: { value: new THREE.Vector3(0.3, 0.8, 0.2) },
  /** Height maps (R8 arrays, 1 = face, 0 = deepest) in the layer order of the photo arrays. */
  tWallH: { value: flatLayer() as THREE.Texture },
  tGroundH: { value: flatLayer() as THREE.Texture },
};

function flatLayer() {
  const t = new THREE.DataArrayTexture(new Uint8Array([255]), 1, 1, 1);
  t.format = THREE.RedFormat;
  t.needsUpdate = true;
  return t;
}

/** Shader header lines (inside `#include <common>`), the same on every material that uses relief. */
export function reliefHead(ground: boolean) {
  if (!Q.relief) return '#define KTA_RELIEF 0\n';
  return `#define KTA_RELIEF ${Q.relief}\nuniform float uRelief;\nuniform vec3 uSunL;\nuniform sampler2DArray ${ground ? 'tGroundH' : 'tWallH'};\n${RELIEF_LIB}`;
}

/** Cache-key suffix: a page only ever compiles one of them. */
export const reliefKey = () => (Q.relief ? `-r${Q.relief}` : '');

export const RELIEF_LIB = /* glsl */ `
// Step budget of a parallax trace: the full-depth shift in pixels, at most one step a pixel,
// at least two; 0 when the shift is under three quarters of a pixel (nothing to see).
int kReliefSteps(float shiftPx) {
  float mx = KTA_RELIEF >= 3 ? 14.0 : 5.0;
  if (shiftPx < 0.75 || uRelief <= 0.0) return 0;
  return int(clamp(ceil(shiftPx), 2.0, max(2.0, floor(mx * uRelief))));
}
// Parallax occlusion against a height layer (1 = face, 0 = full depth): the view ray enters at uv0
// and shifts by du at full depth. Fixed steps down the ray, then the crossing between the last two
// steps by linear interpolation of the two depth differences (Tatarchuk 2006). The gradients of
// the unshifted uv (gx, gy) keep the mip level of the plain lookup. Returns (uv, depth 0..1).
vec3 kPomArr(sampler2DArray hm, float layer, vec2 uv0, vec2 du, vec2 gx, vec2 gy, int n) {
  float dz = 1.0 / float(n);
  float pd = 0.0;
  float ps = 1.0 - textureGrad(hm, vec3(uv0, layer), gx, gy).r;
  if (ps <= 0.0) return vec3(uv0, 0.0);
  for (int i = 1; i <= 16; i++) {
    if (i > n) break;
    float d = float(i) * dz;
    float s = 1.0 - textureGrad(hm, vec3(uv0 + du * d, layer), gx, gy).r;
    if (s <= d) {
      float a = ps - pd, b = d - s;
      float h = pd + dz * a / max(a + b, 1e-5);
      return vec3(uv0 + du * h, h);
    }
    pd = d;
    ps = s;
  }
  return vec3(uv0 + du, 1.0);
}
// Self-shadow of a parallax hit (최상): from the point found at depth d (0..1) march towards the
// light, rising; dl is the uv shift per unit of rise (the light's tangent part over its normal
// part, times the depth). 1 lit, 0 under a brick's or block's edge. Four lookups.
float kPomShadow(sampler2DArray hm, float layer, vec2 uv, float d, vec2 dl, vec2 gx, vec2 gy) {
  float sh = 0.0;
  for (int i = 1; i <= 4; i++) {
    float t = d * float(i) * 0.25;
    float s = 1.0 - textureGrad(hm, vec3(uv + dl * t, layer), gx, gy).r;
    sh = max(sh, clamp((d - t - s) * 10.0, 0.0, 1.0));
  }
  return 1.0 - sh;
}
// Height (m, 0 = the laid top) of the 300 mm concrete block pavement at p (pavement metres, the
// blocks in stack bond on the p grid): each block sits up to 2 mm proud or sunk and leans up to
// half a degree, 6 mm 45-degree chamfers on its arrises, a 5 mm gap filled with sand 9 mm down.
// e: distance to the block's nearest edge (m).
float kPaveH(vec2 p, out float e) {
  vec2 bp = p / 0.3;
  vec2 bi = floor(bp);
  vec2 bf = fract(bp) - 0.5;
  vec2 ed = (0.5 - abs(bf)) * 0.3;
  e = min(ed.x, ed.y);
  vec2 tilt = (vec2(kH2(bi * 1.91 + 3.0), kH2(bi * 2.37 + 8.0)) - 0.5) * 0.017;
  float top = (kH2(bi * 2.31 + 11.0) - 0.5) * 0.004 + dot(bf * 0.3, tilt);
  float h = top - max(0.0085 - e, 0.0);
  return e < 0.0025 ? -0.009 : max(h, -0.009);
}
// Trace the view ray into that profile from the pavement point p. v: horizontal pavement metres
// travelled per metre of depth (the view ray under the surface). Starts 3.5 mm above the plane (the
// proud blocks), ends under the sand. Returns the point hit (xy) and its height (z).
vec3 kPaveTrace(vec2 p, vec2 v, int n) {
  float e;
  float d0 = -0.0035, d1 = 0.0095;
  float dz = (d1 - d0) / float(n);
  float pd = d0;
  float pf = -d0 - kPaveH(p + v * d0, e); // > 0: ray above the surface
  for (int i = 1; i <= 16; i++) {
    if (i > n) break;
    float d = d0 + float(i) * dz;
    float f = -d - kPaveH(p + v * d, e);
    if (f <= 0.0) {
      float h = pd + dz * pf / max(pf - f, 1e-6);
      return vec3(p + v * h, -h);
    }
    pd = d;
    pf = f;
  }
  return vec3(p + v * d1, -d1);
}
// Sun on a pavement point at height z: march towards the sun over the profile (3 steps across
// the joint's width); 1 lit, 0 in the shadow of a block edge. s: the sun in pavement metres per
// metre of rise.
float kPaveSun(vec2 p, float z, vec2 s) {
  float e, lit = 1.0;
  for (int i = 1; i <= 3; i++) {
    float up = 0.004 * float(i);
    float h = kPaveH(p + s * up, e);
    lit = min(lit, clamp((z + up - h) * 600.0 + 0.5, 0.0, 1.0));
  }
  return lit;
}
// Jacobian from world xz offsets to a surface's own coordinates (uv or road metres), from the
// screen derivatives of both (taken outside any branch).
mat2 kSurfJac(vec2 dpx, vec2 dpy, vec2 dux, vec2 duy) {
  mat2 P = mat2(dpx, dpy);
  float det = determinant(P);
  return abs(det) > 1e-14 ? mat2(dux, duy) * inverse(P) : mat2(0.0);
}
`;

/** Fetch the height arrays (after the first frame; the flat layer stands in until then). */
export async function loadReliefHeights(renderer: THREE.WebGLRenderer) {
  if (Q.relief < 2) return;
  const one = async (name: string, layers: number) => {
    const res = await fetch(`textures/relief/${name}.png`);
    if (!res.ok) throw new Error(`${name}: ${res.status}`);
    const bmp = await createImageBitmap(await res.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
    const w = bmp.width, h = bmp.height / layers;
    const c = new OffscreenCanvas(bmp.width, bmp.height);
    const g = c.getContext('2d', { willReadFrequently: true })!;
    g.drawImage(bmp, 0, 0);
    bmp.close();
    const px = g.getImageData(0, 0, c.width, c.height).data;
    const r = new Uint8Array(w * h * layers);
    for (let i = 0; i < r.length; i++) r[i] = px[i * 4];
    const t = new THREE.DataArrayTexture(r, w, h, layers);
    t.format = THREE.RedFormat;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    t.needsUpdate = true;
    // (the CPU copy goes once the GPU has it)
    t.onUpdate = () => {
      (t.image as { data: Uint8Array | null }).data = null;
    };
    return t;
  };
  const [w, g] = await Promise.all([one('walls_h', 9), one('ground_h', 4)]);
  RELIEF.tWallH.value = w;
  RELIEF.tGroundH.value = g;
}
