// Lightweight HDR post chain: scene -> HalfFloat target -> 3-level bloom
// (1/4, 1/8, 1/16 res) -> composite (exposure, split-tone grading, ACES,
// contrast/saturation, vignette, sRGB). About 1.3x one full-res target in
// memory, far less than a stock EffectComposer setup (plan 4.4 ③).

import * as THREE from 'three';
import { GpuTimer } from './gputimer';
import { FAR_ON, farMatrix } from './farshadow';
import { bakeSky, SKY_ON, SKY_U, skyOpenGlsl } from './skyopen';
import { drawSkip } from './drawskip';
import { SAVING } from './savings';
import { Q } from '../settings';
import { ULTRA, JITTER, BAD, taaFs, filmFs, gtaoFs, aoBlurDepthFs, volGlsl, VOL_LAMPS } from './post-ultra';
import { frameNoise } from './ultramat';
import { lampStrength, nearestLamps } from './lampgrid';
import { mirror, MIRROR_GLSL, MIRROR_ON, MIRROR_U } from './mirror';
import { BLUR_ON, MotionBlur } from './motionblur';
import { TONE, TONE_ON, meterGlsl, toneGlsl, wideFs } from './tonecurve';

export interface Grade {
  exposure: number;
  tint: THREE.Color;
  shadow: THREE.Color;
  high: THREE.Color;
  contrast: number;
  saturation: number;
  vignette: number;
  bloom: number;
  /** Daylight share of the picture: how much of it goes through render/tonecurve.ts (0 by night). */
  tone: number;
  /** The colour of that share (environment.ts GRADE); the fields above are the night's, and a station's. */
  day: { tint: THREE.Color; shadow: THREE.Color; high: THREE.Color; contrast: number; saturation: number; adapt: number; clear: number };
}

const vs = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const downFs = /* glsl */ `
${BAD}
uniform sampler2D tSrc;
uniform vec2 uTexel;
uniform float uThreshold;
varying vec2 vUv;
void main() {
  vec3 c = texture2D(tSrc, vUv + uTexel * vec2(-1.0, -1.0)).rgb
         + texture2D(tSrc, vUv + uTexel * vec2( 1.0, -1.0)).rgb
         + texture2D(tSrc, vUv + uTexel * vec2(-1.0,  1.0)).rgb
         + texture2D(tSrc, vUv + uTexel * vec2( 1.0,  1.0)).rgb;
  c *= 0.25;
  if (uThreshold > 0.0) {
    // One not-a-number or negative pixel in the scene would become a bright square here (min()
    // of NaN returns the other operand on some GPUs) and then bloom over the whole screen.
    if (bad3(c)) c = vec3(0.0);
    c = max(c, vec3(0.0));
    // Soft-knee threshold (knee 0.5).
    float br = max(c.r, max(c.g, c.b));
    float soft = clamp(br - uThreshold + 0.5, 0.0, 1.0);
    soft = soft * soft / (2.0 + 1e-4);
    c *= max(soft, br - uThreshold) / max(br, 1e-4);
    c = min(c, vec3(30.0));
  }
  gl_FragColor = vec4(c, 1.0);
}`;

const upFs = /* glsl */ `
uniform sampler2D tSrc;
uniform sampler2D tLow;
uniform vec2 uTexel;
varying vec2 vUv;
void main() {
  vec3 l = texture2D(tLow, vUv + uTexel * vec2(-1.0, -1.0)).rgb
         + texture2D(tLow, vUv + uTexel * vec2( 1.0, -1.0)).rgb
         + texture2D(tLow, vUv + uTexel * vec2(-1.0,  1.0)).rgb
         + texture2D(tLow, vUv + uTexel * vec2( 1.0,  1.0)).rgb;
  gl_FragColor = vec4(texture2D(tSrc, vUv).rgb + l * 0.25, 1.0);
}`;

// Screen-space ambient occlusion at half resolution from the scene depth:
// view-space hemisphere samples around the depth-derived normal.
const aoFs = /* glsl */ `
uniform sampler2D tDepth;
uniform mat4 uProj;
uniform mat4 uProjInv;
uniform vec2 uTexel;
uniform vec3 uKernel[12];
uniform float uRadius;
varying vec2 vUv;
${SKY_ON ? `uniform mat4 uViewInv;\n${skyOpenGlsl}` : ''}
vec3 viewPos(vec2 uv) {
  // One texel, and the point at that texel's own centre. At half size a pixel's centre falls on the
  // line between two texels of the depth: which of them came back changed with rounding from row to
  // row, a neighbour could be the same texel again, and the normal then faced the camera: rows of
  // flat road shaded themselves, a dark band across the picture.
  vec2 ts = vec2(textureSize(tDepth, 0));
  vec2 k = clamp(floor(uv * ts + 0.01), vec2(0.0), ts - 1.0);
  float d = texelFetch(tDepth, ivec2(k), 0).x;
  uv = (k + 0.5) / ts;
  vec4 v = uProjInv * vec4(uv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0);
  return v.xyz / v.w;
}
void main() {
  float d0 = texture2D(tDepth, vUv).x;
  if (d0 >= 0.99999) { gl_FragColor = vec4(1.0); return; }
  vec3 p = viewPos(vUv);
  vec3 pr = viewPos(vUv + vec2(uTexel.x, 0.0));
  vec3 pl = viewPos(vUv - vec2(uTexel.x, 0.0));
  vec3 pu = viewPos(vUv + vec2(0.0, uTexel.y));
  vec3 pd = viewPos(vUv - vec2(0.0, uTexel.y));
  vec3 dx = abs(pr.z - p.z) < abs(p.z - pl.z) ? pr - p : p - pl;
  vec3 dy = abs(pu.z - p.z) < abs(p.z - pd.z) ? pu - p : p - pd;
  vec3 n = normalize(cross(dx, dy));
  // Kernel rotation from a 4x4 interleaved pattern (16 angles) rather than white noise: the 4x4
  // blur below then averages every angle exactly once, so no residual noise is left to boil in
  // screen space while the scene moves under it.
  vec2 cell4 = mod(floor(gl_FragCoord.xy), 4.0);
  float a = (dot(cell4, vec2(1.0, 4.0)) * 0.6180339 + 0.25) * 6.2831853;
  vec3 rv = vec3(cos(a), sin(a), 0.0);
  vec3 t = normalize(rv - n * dot(rv, n));
  vec3 b = cross(n, t);
  mat3 tbn = mat3(t, b, n);
  float rad = uRadius * clamp(-p.z / 6.0, 0.6, 2.5);
  float occ = 0.0;
  for (int i = 0; i < 12; i++) {
    vec3 sp = p + tbn * uKernel[i] * rad;
    vec4 c = uProj * vec4(sp, 1.0);
    vec2 suv = c.xy / c.w * 0.5 + 0.5;
    if (suv.x < 0.0 || suv.y < 0.0 || suv.x > 1.0 || suv.y > 1.0) continue;
    float sz = viewPos(suv).z;
    float range = smoothstep(0.0, 1.0, rad / max(abs(p.z - sz), 1e-3));
    occ += step(sp.z + 0.04 * rad, sz) * range;
  }
  float ao = 1.0 - occ / 12.0;
  gl_FragColor = vec4(ao, 1.0, ${SKY_ON ? 'skyOpen((uViewInv * vec4(p, 1.0)).xyz, mat3(uViewInv) * n, (dot(cell4, vec2(1.0, 4.0)) + 0.5) / 16.0) * 0.8' : '0.8'}, 1.0);
}`;

// 4x4 box blur of the AO term (kills the per-pixel rotation noise).
const aoBlurFs = /* glsl */ `
uniform sampler2D tAO;
uniform vec2 uTexel;
varying vec2 vUv;
void main() {
  vec3 s = vec3(0.0);
  for (int x = -2; x < 2; x++) for (int y = -2; y < 2; y++) s += texture2D(tAO, vUv + (vec2(x, y) + 0.5) * uTexel).rgb;
  gl_FragColor = vec4(s / 16.0, 1.0);
}`;

const compFs = /* glsl */ `
uniform sampler2D tScene;
uniform sampler2D tBloom;
uniform sampler2D tAdapt;
uniform float uFogScale;
uniform vec3 uAirGlow;
uniform float uKey;
uniform sampler2D tAO;
uniform float uAO;
uniform sampler2D tDepth;
uniform sampler2D tSkyLUT;
uniform mat4 uProjInvC;
uniform mat4 uProjC;
uniform mat4 uViewInv;
uniform mat4 uView;
uniform vec3 uCamPos;
uniform float uFogDensity;
uniform float uFogFalloff;
uniform float uWet;
// A polished floor indoors, the one the player stands on: its height in the scene, how much it mirrors (0 none).
uniform vec2 uPolish;
uniform float uTime;
uniform float uLens;
uniform float uLensPhase;
uniform float uAspect;
uniform vec2 uSunUv;
uniform vec3 uSunCol;
uniform float uShaft;
uniform float uAgainst; // how straight one looks at the sun (0..1), under a clear sky
uniform vec3 uGlare; // colour of the glare of the open sun (0: it is not in view)
uniform float uAirBlue; // how much more of the blue the clear air adds and takes
uniform float uContactK;
uniform float uLitAO;
uniform float uSkyK;
uniform float uExposure;
uniform vec3 uTint;
uniform vec3 uShadow;
uniform vec3 uHigh;
uniform float uContrast;
uniform float uSat;
uniform float uVignette;
uniform float uBloom;
uniform vec2 uTexel;
varying vec2 vUv;
#include <kta_warp_common>
${MIRROR_ON ? MIRROR_GLSL : ''}
vec3 fetchS(vec2 uv) { return texture2D(tScene, uv).rgb; }
// Perceptual luma for edge detection on HDR input.
float lumP(vec3 c) { float l = dot(c, vec3(0.299, 0.587, 0.114)) * uExposure / 0.6; return l / (1.0 + l); }
// FXAA (console variant) on the HDR scene, before tone mapping.
vec3 fxaa(vec2 uv) {
  vec3 cM = fetchS(uv);
  float lM = lumP(cM);
  float lNW = lumP(fetchS(uv + vec2(-1.0, -1.0) * uTexel));
  float lNE = lumP(fetchS(uv + vec2(1.0, -1.0) * uTexel));
  float lSW = lumP(fetchS(uv + vec2(-1.0, 1.0) * uTexel));
  float lSE = lumP(fetchS(uv + vec2(1.0, 1.0) * uTexel));
  float lMin = min(lM, min(min(lNW, lNE), min(lSW, lSE)));
  float lMax = max(lM, max(max(lNW, lNE), max(lSW, lSE)));
  if (lMax - lMin < max(0.0312, lMax * 0.125)) return cM;
  vec2 dir = vec2(-((lNW + lNE) - (lSW + lSE)), (lNW + lSW) - (lNE + lSE));
  float red = max((lNW + lNE + lSW + lSE) * 0.03125, 1.0 / 128.0);
  dir = clamp(dir / (min(abs(dir.x), abs(dir.y)) + red), -8.0, 8.0) * uTexel;
  vec3 a = 0.5 * (fetchS(uv + dir * (1.0 / 3.0 - 0.5)) + fetchS(uv + dir * (2.0 / 3.0 - 0.5)));
  vec3 b = a * 0.5 + 0.25 * (fetchS(uv - dir * 0.5) + fetchS(uv + dir * 0.5));
  float lB = lumP(b);
  return (lB < lMin || lB > lMax) ? a : b;
}
vec3 worldAt(vec2 uv, float d) {
  vec4 v = uProjInvC * vec4(uv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0);
  return (uViewInv * vec4(v.xyz / v.w, 1.0)).xyz;
}
float nH(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float nV(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(nH(i), nH(i + vec2(1.0, 0.0)), f.x), mix(nH(i + vec2(0.0, 1.0)), nH(i + vec2(1.0, 1.0)), f.x), f.y);
}
vec3 skyAt(vec3 dir, float lod) {
  vec3 d = normalize(vec3(dir.x, max(dir.y, 0.015), dir.z));
  vec2 luv = vec2(atan(d.z, d.x) * 0.15915494 + 0.5, asin(clamp(d.y, -1.0, 1.0)) * 0.31830989 + 0.5);
  return textureLod(tSkyLUT, luv, lod).rgb;
}
// Filmic curve (Hable / Uncharted 2, as GTA V uses): keeps shadow detail, rolls highlights off softly.
vec3 hableC(vec3 x) { return ((x * (0.15 * x + 0.05) + 0.004) / (x * (0.15 * x + 0.5) + 0.06)) - 0.0666667; }
vec3 filmic(vec3 x) {
  vec3 c = clamp(hableC(x * 6.27) * 1.163, 0.0, 1.0);
  // Small black level so shadows keep depth (the curve's toe is lifted).
  return max(c - 0.006, 0.0) / 0.994;
}
// Raindrop rings on wet ground (same pattern as the ground shader's normals): offset for the
// reflection lookup so reflected lights shiver where the drops land.
vec2 ripP(vec2 p) {
  vec2 o = vec2(0.0);
  for (int k = 0; k < 2; k++) {
    vec2 q = p * 2.2 + float(k) * vec2(0.37, 0.61);
    vec2 c = floor(q);
    float ph = fract(uTime * (0.8 + 0.4 * nH(c + 3.7)) + nH(c + 7.7));
    vec2 f = fract(q) - 0.5 - (vec2(nH(c), nH(c + 3.1)) - 0.5) * 0.5;
    float r = length(f);
    float d = r - ph * 0.45;
    o += f / max(r, 1e-3) * exp(-d * d * 700.0) * (1.0 - ph) * (1.0 - ph) * sin(d * 70.0);
  }
  return o;
}
// Water on the camera lens: pinned beads and runners that bend the image behind them.
// Adapted from Meng To's build-lens-raindrops skill (MIT, github.com/MengTo/skills), folded into
// this pass: the drop field is evaluated here instead of in its own render target.
float lensHash(vec2 id) {
  vec3 h = fract(vec3(id.xyx) * vec3(0.1031, 0.1030, 0.0973));
  h += dot(h, h.yzx + 33.33);
  return fract((h.x + h.y) * h.z);
}
float lensLayer(vec2 p, float density, float travel, float wet, bool moving) {
  vec2 grid = p * density;
  float column = floor(grid.x);
  grid.y += lensHash(vec2(column, 1.0)) * 8.0;
  grid.y += travel * mix(0.65, 1.35, lensHash(vec2(column, 3.0)));
  vec2 cell = floor(grid);
  float seed = lensHash(cell + 7.3);
  float coverage = smoothstep(seed, seed + 0.12, wet * (moving ? 0.74 : 0.94));
  float radius = mix(0.065, 0.17, lensHash(cell + 19.0));
  vec2 center = vec2(mix(0.24, 0.76, lensHash(cell + 2.6)), moving ? 0.28 : 0.52);
  vec2 local = fract(grid) - center;
  if (moving) local.x += 0.024 * sin(8.0 * local.y + seed * 6.28);
  vec2 head = local / vec2(radius, radius * (moving ? 1.23 : 1.0));
  float height = pow(max(0.0, 1.0 - dot(head, head)), 1.45);
  if (moving) {
    float along = clamp(local.y / 0.54, 0.0, 1.0);
    float width = radius * mix(0.34, 0.06, along);
    float thread = 1.0 - smoothstep(0.0, width, abs(local.x));
    height = max(height, 0.24 * thread * smoothstep(0.0, 0.08, local.y) * (1.0 - along));
  }
  return coverage * height;
}
float lensHeight(vec2 p) {
  float wet = clamp(uLens, 0.0, 1.0);
  return max(0.65 * lensLayer(p, 38.0, 0.0, wet, false), lensLayer(p + vec2(0.13, 0.21), 12.0, uLensPhase * 0.52, wet, true));
}
vec3 toSRGB(vec3 c) { return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
/*ULTRA_DECL*/
/*TONE_DECL*/
void main() {
  vec2 uv = vUv;
  float glint = 0.0;
  if (uLens > 0.001) {
    vec2 p = vUv * vec2(uAspect, 1.0);
    float st = 1.0 / 540.0;
    float h = lensHeight(p);
    vec2 slope = vec2(lensHeight(p + vec2(st, 0.0)) - lensHeight(p - vec2(st, 0.0)), lensHeight(p + vec2(0.0, st)) - lensHeight(p - vec2(0.0, st))) / (2.0 * st);
    slope = clamp(slope / 125.0, -1.0, 1.0);
    float wet = clamp(uLens * 5.0, 0.0, 1.0);
    uv = clamp(vUv + slope * vec2(1.0 / uAspect, 1.0) * 0.012 * wet, 0.0, 1.0);
    glint = max(0.0, dot(slope, vec2(-0.6, 0.8))) * h * wet * 0.12;
  }
#if USE_FXAA
  vec3 c = fxaa(uv);
#else
  vec3 c = fetchS(uv);
#endif
  // Screen-space AO stands for the sky and bounce light a nook does not get, and the contact
  // shadows for the sun a small occluder takes; the image here has every light summed, so how
  // brightly a pixel is lit against the scene's average tells the two apart. A sunlit or lamp-lit
  // surface keeps most of its light under the AO (before, the whole pixel was scaled: lit walls,
  // the hero and the street all went darker on the top tier), and contact shadows only darken
  // what is lit (in a building's shade the sun is already gone: they darkened it twice).
  float litK = uLitAO * smoothstep(0.45, 1.5, dot(c, vec3(0.2126, 0.7152, 0.0722)) / max(texture2D(tAdapt, vec2(0.5)).r, 1e-4));
  float ao = mix(1.0, texture2D(tAO, uv).r, uAO * (1.0 - 0.6 * litK));
#ifdef CONTACT
  ao *= mix(1.0, texture2D(tAO, uv).g, uContactK * litK);
#endif
#ifdef SKY_OPEN
  // The share of the sky this place sees (render/skyopen.ts), over what the sky's image gives everywhere:
  // the sun and the lamps are not the sky's, so a brightly lit pixel keeps its light. By day.
  ao *= mix(1.0, texture2D(tAO, uv).b * 1.25, uSkyK * (1.0 - litK));
#endif
  c *= ao;
  float dz = texture2D(tDepth, uv).x;
#ifdef VOL_STEPS
  vec3 volC;
  {
    vec3 vw = worldAt(uv, min(dz, 0.99999));
    vec3 vr = vw - uCamPos;
    float vl = length(vr);
    volC = volLight(vr / max(vl, 1e-3), dz < 0.99999 ? vl : 1e4);
  }
#endif
  if (dz < 0.99999) {
    vec3 wp = worldAt(uv, dz);
    vec3 rd = wp - uCamPos;
    float dist = length(rd);
    vec3 dir = rd / max(dist, 1e-3);
    // Wet streets: screen-space reflection of the city in the ground plane.
    // (Every lookup in a loop here names its level: with implicit derivatives ANGLE flattens the ifs
    // round the loop, and dry streets paid for the whole march: 9 of 13 ms on an integrated GPU.)
#if SSR_STEPS > 0
    // (heights over the street: the land under it rises and falls with the map, render/terrain.ts)
    bool inl = uPolish.y > 0.0 && dist < 60.0 && abs(wp.y - uPolish.x) < 0.035 + dist * 0.0025 && uCamPos.y > uPolish.x;
    if (inl || (uWet > 0.0 && dist < 90.0 && abs(ktaLocal(wp).y - 0.1) < 0.2)) {
      vec3 R = reflect(dir, vec3(0.0, 1.0, 0.0));
      float pud = smoothstep(0.5, 0.72, nV(wp.xz * 0.11) * 0.7 + nV(wp.xz * 0.6) * 0.3);
      float fres = 0.08 + 0.92 * pow(1.0 - max(-dir.y, 0.0), 5.0);
      // (indoors: a stone floor's shine, and what the screen does not hold is the room's own light, not the sky)
      float strength = inl ? uPolish.y * (0.1 + 0.9 * pow(1.0 - max(-dir.y, 0.0), 3.5)) : uWet * mix(0.2, 0.8, pud) * fres;
      vec3 far = inl ? c * 0.92 : skyAt(R, 3.0);
#ifdef PLANAR
      // What the screen does not hold comes from the mirrored eye's picture (render/mirror.ts), as far
      // as the street lies in its plane.
      if (uKtaMir.y > 0.0 && !inl) {
        float off = abs(dot(uKtaMirN.xyz, wp) + uKtaMirN.w);
        vec4 m = kMirror(wp, ripP(wp.xz) * uWet * 0.012, 1.0 + dist * 0.02);
        far = mix(far, m.rgb, m.a * uKtaMir.y * (1.0 - smoothstep(0.35, 1.2, off)));
      }
#endif
      vec3 refl = far;
      float t = inl ? 0.12 : 0.6;
      for (int i = 0; i < SSR_STEPS; i++) {
        vec3 p = wp + R * t;
        vec4 cp = uProjC * (uView * vec4(p, 1.0));
        vec2 suv = cp.xy / cp.w * 0.5 + 0.5;
        if (suv.x < 0.0 || suv.x > 1.0 || suv.y < 0.0 || suv.y > 1.0) break;
        vec3 sp = worldAt(suv, textureLod(tDepth, suv, 0.0).x);
        float sceneDist = length(sp - uCamPos);
        float rayDist = length(p - uCamPos);
        if (sceneDist < rayDist - 0.05 && rayDist - sceneDist < t * 0.35 + 0.6) {
#ifdef SSR_REFINE
          // Binary search between the last two steps: the reflection lands on the hit itself,
          // not up to a step short of it (no stair-stepping on reflected kerbs and poles).
          float ta = t / SSR_GROW, tb = t;
          for (int r = 0; r < 5; r++) {
            float tm = 0.5 * (ta + tb);
            vec3 pm = wp + R * tm;
            vec4 cm = uProjC * (uView * vec4(pm, 1.0));
            vec2 muv = cm.xy / cm.w * 0.5 + 0.5;
            float sd = length(worldAt(muv, textureLod(tDepth, muv, 0.0).x) - uCamPos);
            if (sd < length(pm - uCamPos) - 0.05) { tb = tm; suv = muv; } else ta = tm;
          }
#endif
          // Rough wet asphalt: blur the hit and fade it with distance travelled.
          vec2 bl = vec2(0.004, 0.012) * (0.5 + t * 0.06);
          if (!inl) suv += ripP(wp.xz) * uWet * 0.012;
          refl = (textureLod(tScene, suv, 0.0).rgb * 2.0 + textureLod(tScene, suv + bl, 0.0).rgb + textureLod(tScene, suv - bl, 0.0).rgb + textureLod(tScene, suv + vec2(-bl.x, bl.y), 0.0).rgb) / 5.0;
          refl = mix(refl, far, smoothstep(8.0, 40.0, t) * 0.5);
          break;
        }
        t *= SSR_GROW;
      }
      c = mix(c, refl, clamp(strength, 0.0, 0.85));
    }
#endif
    // Aerial perspective: exponential height fog lit by the sky in that direction.
    float k = uFogFalloff;
    float h0 = max(uCamPos.y, 0.0);
    float ky = k * rd.y;
    float integ = abs(ky) > 1e-4 ? (1.0 - exp(-ky)) / ky : 1.0;
    // Clear air close to the camera: the haze builds up beyond ~25 m.
    float fogA = 1.0 - exp(-uFogDensity * exp(-k * h0) * max(dist - 25.0, 0.0) * integ);
    // By night the haze is lit from below by the city itself (street lamps, signs, windows), so
    // distance fades into a dull warm glow instead of into black: that is what separates the
    // rows of buildings after dark. Thinner higher up.
    vec3 air = skyAt(dir, 4.5) * 0.85 * uFogScale + uAirGlow * mix(0.55, 1.0, exp(-max(wp.y, 0.0) * 0.03));
    // clear air hands back more blue than red on the way: far blocks and hills go blue before they go pale
    vec3 fog3 = 1.0 - pow(vec3(1.0 - clamp(fogA, 0.0, 0.999)), mix(vec3(1.0), vec3(0.78, 1.0, 1.42), uAirBlue));
    c = mix(c, air * mix(vec3(1.0), vec3(0.86, 0.97, 1.16), uAirBlue), min(fog3, 0.82));
  }
#ifdef VOL_STEPS
  // In front of the haze: the lit air between the camera and the scene. (A clear sky's own colours are
  // photographs', which have that air in them already: it is not laid over them a second time.)
  c += volC * (dz >= 0.99999 ? 1.0 - 0.9 * uAirBlue : 1.0);
#endif
  c += texture2D(tBloom, uv).rgb * uBloom;
#ifdef SHAFTS
  // Light shafts: sky seen along the way to the sun brightens the air in front of the scene.
  if (uShaft > 0.001) {
    vec2 toSun = uSunUv - uv;
    float near = exp(-length(toSun * vec2(uAspect, 1.0)) * 1.7);
    if (near > 0.02) {
      vec2 stp = toSun / 24.0 * 0.92;
      vec2 q = uv + stp * fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
      float acc = 0.0;
      float w = 1.0;
      for (int i = 0; i < 24; i++) {
        q += stp;
        acc += step(0.99999, textureLod(tDepth, q, 0.0).x) * w;
        w *= 0.955;
      }
      c += uSunCol * (acc / 14.5) * near * uShaft * (1.0 - (dz >= 0.99999 ? 0.92 : 0.75) * uAirBlue);
    }
  }
#endif
#ifdef SHAFTS
  // The sun in view, through what stands before it (tAdapt.b: how much of it is open): the lens and the eye
  // flare: a wide veil over the picture, a close bright one, a tall thin streak through it.
  if (uGlare.r + uGlare.g + uGlare.b > 0.001) {
    vec2 g = (uv - uSunUv) * vec2(uAspect, 1.0);
    float r = length(g), open = texture2D(tAdapt, vec2(0.5)).b;
    float veil = 0.008 * exp(-r * 1.6) + 0.07 * exp(-r * 5.0) + 0.6 * exp(-r * 22.0);
    veil += 0.14 * exp(-abs(g.x) * 60.0) * exp(-abs(g.y) * 3.2) + 0.05 * exp(-abs(g.y) * 70.0) * exp(-abs(g.x) * 5.0);
    c += uGlare * veil * open;
  }
#endif
  c *= 1.0 + glint;
#ifdef TONE
  // By day: metered, local and rolled off (render/tonecurve.ts). By night the lines below, alone.
  vec3 day = vec3(0.0);
  float skyK = dz >= 0.99999 ? 1.0 : smoothstep(900.0, 7000.0, length(worldAt(uv, dz) - uCamPos));
  if (uTone > 0.0) day = tonePicture(c, uv, texture2D(tAdapt, vec2(0.5)).g, skyK, uAgainst * mix(texture2D(tAdapt, vec2(0.5)).a, 1.0, 0.7 * (1.0 - uDayGrade.z)));
#endif
  // Eye adaptation: partial correction towards a mid-grey key from the adapted average luminance.
  float adapted = max(texture2D(tAdapt, vec2(0.5)).r, 1e-4);
  float autoExp = clamp(pow(uKey / adapted, 0.5), 0.75, 1.2);
  c *= uExposure * autoExp * uTint / 0.6;
  float L = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c *= mix(uShadow, uHigh, smoothstep(0.02, 0.8, L));
  c = filmic(c);
  // Contrast about mid grey on a curve through 0 and 1. (A straight line about 0.5 in linear light
  // took everything under sRGB 60 of 255 to plain black at the day's 1.1, channel by channel: a
  // quarter of a sunny street's pixels, every shaded pillar, bus and face among them.)
  c = clamp(c, 0.0, 1.0);
  c = mix(0.18 * pow(c / 0.18, vec3(uContrast)), 1.0 - 0.82 * pow((1.0 - c) / 0.82, vec3(uContrast)), step(0.18, c));
  float g = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = clamp(mix(vec3(g), c, uSat), 0.0, 1.0);
  vec2 d = vUv - 0.5;
  float vig = 1.0 - uVignette * smoothstep(0.25, 0.85, dot(d, d) * 2.2);
  c *= vig;
  c = toSRGB(c);
#ifdef TONE
  // (the sky goes over to the night's lines last: its dusk is that of the table too)
  if (uTone > 0.0) c = mix(c, toneContrast(toSRGB(day * vig), skyK), mix(uTone, 1.0, skyK * uDayGrade.w * smoothstep(0.0, 0.35, uTone)));
#endif
  // Tiny dither against banding in the night sky.
  c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
  gl_FragColor = vec4(c, 1.0);
}`;

// Average log luminance of the HDR scene, 4x4 taps per texel of a small target.
/** The whole of the passes in one short one, for the first pictures (`Post.plain`): metered, rolled off, graded. */
const plainVs = /* glsl */ `
varying vec2 vUv;
varying float vEv;
uniform sampler2D tScene;
uniform float uExposure, uTone;
void main() {
  vUv = uv;
  float s = 0.0;
  for (int y = 0; y < 6; y++) for (int x = 0; x < 8; x++)
    s += log2(clamp(dot(textureLod(tScene, vec2(float(x) + 0.5, float(y) * 0.8 + 0.4) / vec2(8.0, 6.0), 0.0).rgb, vec3(0.2126, 0.7152, 0.0722)), 1e-3, 30.0));
  s /= 48.0;
  vEv = mix(uExposure * clamp(pow(0.18 / exp2(s), 0.5), 0.75, 1.2) / 0.6, exp2(clamp(${TONE.follow} * (log2(${TONE.target}) - s), ${TONE.evMin.toFixed(1)}, ${TONE.evMax})), uTone);
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;
const plainFs = /* glsl */ `
varying vec2 vUv;
varying float vEv;
uniform sampler2D tScene;
uniform vec3 uTint;
uniform float uSat, uTone, uContrast;
void main() {
  vec3 c = max(texture2D(tScene, vUv).rgb, vec3(0.0)) * vEv * uTint;
  c = mix(vec3(dot(c, vec3(0.2126, 0.7152, 0.0722))), c, uSat);
  c = max(c, vec3(0.0));
  vec3 over = max(c - 0.25, vec3(0.0)) / 0.75;
  c = min(c, vec3(0.25)) + 0.75 * over * (1.0 + over / 9.0) / (1.0 + over);
  c = clamp(c, 0.0, 1.0);
  c = mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
  const float P = ${TONE.pivot};
  c = mix(c, mix(P * pow(c / P, vec3(uContrast)), 1.0 - (1.0 - P) * pow((1.0 - c) / (1.0 - P), vec3(uContrast)), step(P, c)), uTone);
  gl_FragColor = vec4(c, 1.0);
}`;
const lumFs = /* glsl */ `
${BAD}
varying vec2 vUv;
uniform sampler2D tSrc;
uniform vec2 uTexel;
void main() {
  float s = 0.0;
  for (int y = 0; y < 4; y++) for (int x = 0; x < 4; x++) {
    vec2 o = (vec2(float(x), float(y)) - 1.5) * 0.25 * uTexel;
    vec3 c = texture2D(tSrc, vUv + o).rgb;
    float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
    // NaN / negative pixels would poison the adapted exposure for good (log of a negative).
    s += log((bad(l) ? 0.0 : max(l, 0.0)) + 1e-4);
  }
  gl_FragColor = vec4(s / 16.0, 0.0, 0.0, 1.0);
}`;

// Adapted luminance: average of the small target, eased over time (faster towards bright, like an eye).
const adaptFs = /* glsl */ `
${BAD}
varying vec2 vUv;
uniform sampler2D tLum;
uniform sampler2D tPrev;
uniform vec2 uSize;
uniform float uDt;
uniform vec3 uSunAt; // the sun on the picture (x, y) and 1 while it is in it
uniform sampler2D tSunSky;
#ifdef TONE
${meterGlsl}
#endif
void main() {
  float s = 0.0;
  for (int y = 0; y < 18; y++) for (int x = 0; x < 32; x++) {
    s += texture2D(tLum, (vec2(float(x), float(y)) + 0.5) / uSize).r;
  }
  float target = exp(s / 576.0);
  float prev = texture2D(tPrev, vec2(0.5)).r;
  if (bad(target)) target = 0.1;
  if (bad(prev) || !(prev > 0.0 && prev < 1e4)) prev = target;
  float rate = target > prev ? 1.6 : 0.8;
  gl_FragColor = vec4(prev + (target - prev) * (1.0 - exp(-uDt * rate)), 0.0, 0.0, 1.0);
#ifdef TONE
  gl_FragColor.g = meterEase(texture2D(tPrev, vec2(0.5)).g);
  // how much of the sun is open to the eye: past leaves and corners (depth) and clouds (the picture's own light there)
  float open = 0.0;
  if (uSunAt.z > 0.5) for (int i = 0; i < 24; i++) {
    float a = float(i) * 2.39996, r = sqrt((float(i) + 0.5) / 24.0) * 0.012;
    vec2 p = uSunAt.xy + vec2(cos(a) * r * 0.5625, sin(a) * r);
    if (p.x < 0.0 || p.y < 0.0 || p.x > 1.0 || p.y > 1.0) continue;
    if (textureLod(tDepth, p, 0.0).x >= 0.99999) open += smoothstep(1.0, 5.0, dot(textureLod(tSunSky, p, 0.0).rgb, vec3(0.333)));
  }
  open = min(open / 6.0, 1.0);
  float was = texture2D(tPrev, vec2(0.5)).b;
  gl_FragColor.b = bad(was) || uToneDt > 50.0 ? open : was + (open - was) * (1.0 - exp(-uToneDt * 9.0));
  // (the same more slowly: the exposure must not flicker as poles go by)
  was = texture2D(tPrev, vec2(0.5)).a;
  gl_FragColor.a = bad(was) || uToneDt > 50.0 ? open : was + (open - was) * (1.0 - exp(-uToneDt * 1.4));
#endif
}`;

export class Post {
  private scene!: THREE.WebGLRenderTarget;
  private down: THREE.WebGLRenderTarget[] = [];
  private up: THREE.WebGLRenderTarget[] = [];
  private quad: THREE.Mesh;
  private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private qscene = new THREE.Scene();
  private downMat: THREE.ShaderMaterial;
  private upMat: THREE.ShaderMaterial;
  private compMat: THREE.ShaderMaterial;
  private aoMat: THREE.ShaderMaterial;
  private aoBlurMat: THREE.ShaderMaterial;
  private ao!: THREE.WebGLRenderTarget;
  private aoBlur!: THREE.WebGLRenderTarget;
  aoStrength = 0.9;
  /** How dark the screen-space sun contact shadows go (share of the light taken). */
  contactK = 0.45;
  /** The camera is in the open above ground (main.ts): water and wet streets may be mirrored. */
  open = true;
  /** Debug (A/B): 0 scales the whole pixel by the AO and contact terms, as before 2026-12-19. */
  litAO = 1;
  /** Strength of the big shade between buildings (render/skyopen.ts), 0..1: main.ts, by the daylight. */
  skyOpen = 0;
  private lumMat!: THREE.ShaderMaterial;
  private adaptMat!: THREE.ShaderMaterial;
  private lum!: THREE.WebGLRenderTarget;
  private adapt: THREE.WebGLRenderTarget[] = [];
  private adaptIdx = 0;
  /** The surroundings of each pixel for the day's tone: 1/8 of the scene, then 1/32 (render/tonecurve.ts). */
  private wideMat: THREE.ShaderMaterial | null = null;
  private wide: THREE.WebGLRenderTarget[] = [];
  /** The meter jumps to the new place at once (teleport, a cut) instead of easing. */
  private toneCut = true;
  private toneCam = new THREE.Vector3();
  private lastT = 0;
  /** Atmosphere inputs (set by main from the Environment). */
  /** Water on the lens (main.ts drives it from rain, shelter and speed). */
  lens = { wet: 0, phase: 0 };
  /** Sun for the light shafts (top tier): direction towards it, colour, strength 0..1. */
  sun = { dir: new THREE.Vector3(0, 1, 0), /** the sun itself, under the horizon too */ at: new THREE.Vector3(0, 1, 0), color: new THREE.Color(1, 1, 1), strength: 0, glare: 0 };
  private glaring = false;
  private glareP = new THREE.Vector3();
  private sunP = new THREE.Vector3();
  private sunV = new THREE.Vector3();
  private sunW = new THREE.Vector3();
  /** The polished floor the player stands on indoors: its height in the scene, its shine. */
  readonly polish = new THREE.Vector2();
  atmo: { lut: THREE.Texture | null; density: number; falloff: number; wet: number; fogScale: number; glow: THREE.Color; blue: number } = { blue: 0, lut: null, density: 0.002, falloff: 0.01, wet: 0, fogScale: 1, glow: new THREE.Color(0, 0, 0) };
  bytes = 0;
  private bpp = 4;
  private samples = 0;

  /**
   * Debug (__kta.budget): the memory a frame must at least move, per pass, in MB: full-screen
   * inputs read once and outputs written once; the scene's colour and depth once per shaded
   * fragment (`over`: fragments per pixel, measured by render/budget.ts), the sun's shadow map
   * likewise (`shadow`: its size, the share of frames it is redrawn on, its overdraw).
   */
  traffic(over: number, shadow: { size: number; share: number; over: number }) {
    const MB = (b: number) => +(b / 1048576).toFixed(2);
    const w = this.scene.width, h = this.scene.height, n = w * h, fn = this.full.w * this.full.h;
    const c = this.bpp, ms = Math.max(1, this.samples);
    const out: { pass: string; MB: number }[] = [];
    // depth: 32-bit, read and written per fragment; MSAA multiplies the stored samples (+ resolve)
    out.push({ pass: 'scene', MB: MB(n * over * (c + 8) * ms + (this.samples ? n * (c + 4) * (ms + 1) : 0)) });
    if (shadow.size) out.push({ pass: 'shadow', MB: MB(shadow.size * shadow.size * (SAVING.shadowColor ? 4 : 8) * shadow.over * shadow.share) });
    if (Q.ao) {
      const a = this.ao.width * this.ao.height, ab = ULTRA.contact ? 2 : 1;
      out.push({ pass: 'ao', MB: MB(n * 4 + a * ab + (a * ab + n * 4 + a * ab)) });
    }
    if (Q.bloom > 0) {
      let b = 0, src = n * c;
      for (const t of this.down) { b += src + t.width * t.height * c; src = t.width * t.height * c; }
      for (const t of this.up) b += t.width * t.height * c * 3;
      out.push({ pass: 'bloom', MB: MB(b + n * c) });
    }
    if (TONE_ON) {
      const [a, b] = this.wide.map((t) => t.width * t.height * 4);
      out.push({ pass: 'tone', MB: MB(n * c + a + a + b) });
    }
    const aoIn = Q.ao ? this.aoBlur.width * this.aoBlur.height * (ULTRA.contact ? 2 : 1) : 0;
    const bloomIn = Q.bloom > 0 ? this.up[0].width * this.up[0].height * c : 0;
    out.push({ pass: 'comp', MB: MB(n * c + n * 4 + aoIn + bloomIn + (this.ldr ? n * 8 : fn * 4)) });
    if (this.ldr && this.hist.length) {
      const hn = this.hist[0].width * this.hist[0].height;
      out.push({ pass: 'taa', MB: MB(n * 8 + n * 4 + hn * 8 * 2) });
      out.push({ pass: 'film', MB: MB(hn * 8 + fn * 4) });
    }
    return out;
  }
  /** The sun light (shadow map, matrix, colour) for the volumetric light and contact shadows (최상). */
  light: THREE.DirectionalLight | null = null;
  // 최상: TAA targets and state.
  private taaMat: THREE.ShaderMaterial | null = null;
  private filmMat: THREE.ShaderMaterial | null = null;
  private ldr: THREE.WebGLRenderTarget | null = null;
  private hist: THREE.WebGLRenderTarget[] = [];
  /** Streaks at speed (render/motionblur.ts), the picture they are drawn from or into, and last frame's view. */
  readonly blur = BLUR_ON ? new MotionBlur(vs) : null;
  private streaked: THREE.WebGLRenderTarget | null = null;
  private blurVP = new THREE.Matrix4();
  private blurPrev = new THREE.Matrix4();
  private histIdx = 0;
  /** This frame's projection jitter (scene pixels) and its sign in the resolve (debug: -1 to test). */
  private jit = new THREE.Vector2();
  taauSign = 1;
  /** Debug: upscale the history bilinearly instead (the plain TAA a smaller scene had before). */
  taauOff = false;
  /** Debug: take the jitter out of the reprojection (false: the old, jitter-wobbled history). */
  jitVel = true;
  private histValid = false;
  private frameNo = 0;
  private prevVP = new THREE.Matrix4();
  private prevCam = new THREE.Vector3();
  /**
   * 최상: the frame the camera is carried in (room to world of the train car while riding), or
   * null. History is then reprojected in that frame, so the car's inside stays still on screen
   * as it is (the world outside the windows moves, and the variance clip handles it).
   */
  carry: THREE.Matrix4 | null = null;
  private prevCarry = new THREE.Matrix4();
  private hadCarry = false;
  private carryM = new THREE.Matrix4();
  private historyCut = true;
  /**
   * 최상: the player's vehicle (its frame to world now, half extents with y the height), or null.
   * The TAA reprojects its pixels with its own motion (there are no per-object motion vectors).
   */
  readonly mover = { on: false, m: new THREE.Matrix4(), half: new THREE.Vector3() };
  private moverPrev = new THREE.Matrix4();
  private hadMover = false;
  /** Drop the TAA history (a camera cut: teleport, entering or leaving a room drawn elsewhere). */
  resetHistory() {
    this.toneCut = true;
    this.historyCut = true;
  }
  private cutKey = -1;
  /** Drop the history whenever `key` (what kind of place the camera is in) changes. */
  cut(key: number) {
    if (key !== this.cutKey) this.historyCut = this.toneCut = true;
    this.cutKey = key;
  }
  private projSave = new THREE.Matrix4();
  private projInvSave = new THREE.Matrix4();
  private tmpV = new THREE.Vector3();
  private tmpM = new THREE.Matrix4();
  private volLamps = new Float32Array(VOL_LAMPS * 4);
  private volLampsAt = new THREE.Vector3(Infinity, 0, 0);

  constructor(private renderer: THREE.WebGLRenderer) {
    this.gpu = new GpuTimer(renderer.getContext() as WebGL2RenderingContext);
    this.downMat = new THREE.ShaderMaterial({
      vertexShader: vs,
      fragmentShader: downFs,
      uniforms: { tSrc: { value: null }, uTexel: { value: new THREE.Vector2() }, uThreshold: { value: 0 } },
      depthTest: false,
      depthWrite: false,
    });
    this.upMat = new THREE.ShaderMaterial({
      vertexShader: vs,
      fragmentShader: upFs,
      uniforms: { tSrc: { value: null }, tLow: { value: null }, uTexel: { value: new THREE.Vector2() } },
      depthTest: false,
      depthWrite: false,
    });
    this.compMat = new THREE.ShaderMaterial({
      vertexShader: vs,
      fragmentShader: compFs.replace('/*ULTRA_DECL*/', ULTRA.vol ? volGlsl : '').replace('/*TONE_DECL*/', TONE_ON ? toneGlsl : ''),
      uniforms: {
        tScene: { value: null },
        tBloom: { value: null },
        uExposure: { value: 1 },
        uTint: { value: new THREE.Color(1, 1, 1) },
        uShadow: { value: new THREE.Color(1, 1, 1) },
        uHigh: { value: new THREE.Color(1, 1, 1) },
        uContrast: { value: 1 },
        uSat: { value: 1 },
        uVignette: { value: 0.3 },
        uBloom: { value: 0.3 },
        tAdapt: { value: null },
        uFogScale: { value: 1 },
        uAirGlow: { value: new THREE.Color(0, 0, 0) },
        uKey: { value: 0.085 },
        uTexel: { value: new THREE.Vector2() },
      },
      defines: {
        SSR_STEPS: Q.ssrSteps,
        SSR_GROW: Q.ssrSteps > 24 ? '1.15' : '1.28',
        USE_FXAA: Q.fxaa && !ULTRA.taa ? 1 : 0,
        ...(Q.shafts ? { SHAFTS: 1 } : {}),
        ...(TONE_ON ? { TONE: 1 } : {}),
        ...(Q.ssrSteps > 24 ? { SSR_REFINE: 1 } : {}),
        ...(ULTRA.contact ? { CONTACT: 1 } : {}),
        ...(ULTRA.vol ? { VOL_STEPS: ULTRA.vol, ...(renderer.shadowMap.type === THREE.BasicShadowMap ? {} : { VOL_SHADOW_CMP: 1 }), ...(FAR_ON ? { VOL_FAR: 1 } : {}) } : {}),
        ...(SKY_ON ? { SKY_OPEN: 1 } : {}),
        ...(MIRROR_ON ? { PLANAR: 1 } : {}),
      },
      depthTest: false,
      depthWrite: false,
    });
    // Hemisphere kernel, denser near the centre.
    const kernel: THREE.Vector3[] = [];
    let seed = 3;
    const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
    for (let i = 0; i < 12; i++) {
      const v = new THREE.Vector3(rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 0.85 + 0.15).normalize();
      const k = (i + 1) / 12;
      v.multiplyScalar(0.15 + 0.85 * k * k);
      kernel.push(v);
    }
    this.aoMat = new THREE.ShaderMaterial({
      vertexShader: vs,
      fragmentShader: ULTRA.gtao ? gtaoFs : aoFs,
      uniforms: {
        tDepth: { value: null }, uProj: { value: new THREE.Matrix4() }, uProjInv: { value: new THREE.Matrix4() }, uTexel: { value: new THREE.Vector2() }, uKernel: { value: kernel }, uRadius: { value: ULTRA.gtao ? 1.0 : 0.75 },
        uFrame: { value: 0 }, uSunV: { value: new THREE.Vector3(0, 1, 0) }, uContact: { value: 0 },
        ...(SKY_ON ? { ...SKY_U, uViewInv: { value: new THREE.Matrix4() } } : {}),
      },
      depthTest: false,
      depthWrite: false,
    });
    this.aoBlurMat = new THREE.ShaderMaterial({
      vertexShader: vs,
      fragmentShader: ULTRA.gtao ? aoBlurDepthFs : aoBlurFs,
      uniforms: { tAO: { value: null }, uTexel: { value: new THREE.Vector2() }, tDepth: { value: null }, uZ: { value: new THREE.Vector2(1, 1) } },
      depthTest: false,
      depthWrite: false,
    });
    if (ULTRA.taa) {
      this.taaMat = new THREE.ShaderMaterial({
        vertexShader: vs,
        fragmentShader: taaFs,
        uniforms: {
          tCur: { value: null }, tHist: { value: null }, tDepth: { value: null }, uProjInvJ: { value: new THREE.Matrix4() }, uViewInv: { value: new THREE.Matrix4() },
          uPrevVP: { value: new THREE.Matrix4() }, uTexel: { value: new THREE.Vector2() }, uHistSize: { value: new THREE.Vector2() }, uReset: { value: 1 },
          uCurSize: { value: new THREE.Vector2() }, uJit: { value: new THREE.Vector2() }, uUp: { value: 0 }, uJitVel: { value: 1 },
          uMovInv: { value: new THREE.Matrix4() }, uMovPrev: { value: new THREE.Matrix4() }, uMovHalf: { value: new THREE.Vector3() }, uMovOn: { value: 0 },
        },
        depthTest: false,
        depthWrite: false,
      });
      this.filmMat = new THREE.ShaderMaterial({
        vertexShader: vs,
        fragmentShader: filmFs,
        uniforms: { tSrc: { value: null }, uTexel: { value: new THREE.Vector2() }, uSharp: { value: ULTRA.film ? 0.6 : 0 }, uGrain: { value: ULTRA.film ? 0.012 : 0 }, uFringe: { value: ULTRA.film ? 0.006 : 0 }, uFrame: { value: 0 } },
        depthTest: false,
        depthWrite: false,
      });
    }
    const cu = this.compMat.uniforms;
    if (MIRROR_ON) Object.assign(cu, MIRROR_U);
    cu.tAO = { value: null };
    cu.uAO = { value: 0.75 };
    cu.tDepth = { value: null };
    cu.tSkyLUT = { value: null };
    cu.uProjInvC = { value: new THREE.Matrix4() };
    cu.uProjC = { value: new THREE.Matrix4() };
    cu.uViewInv = { value: new THREE.Matrix4() };
    cu.uView = { value: new THREE.Matrix4() };
    cu.uCamPos = { value: new THREE.Vector3() };
    cu.uFogDensity = { value: 0.002 };
    cu.uFogFalloff = { value: 0.01 };
    cu.uWet = { value: 0 };
    cu.uPolish = { value: new THREE.Vector2() };
    cu.uTime = { value: 0 };
    cu.uLens = { value: 0 };
    cu.uLensPhase = { value: 0 };
    cu.uAspect = { value: 1 };
    cu.uSunUv = { value: new THREE.Vector2(0.5, 0.5) };
    cu.uSunCol = { value: new THREE.Color(1, 1, 1) };
    cu.uShaft = { value: 0 };
    cu.uAgainst = { value: 0 };
    cu.uGlare = { value: new THREE.Vector3() };
    cu.uAirBlue = { value: 0 };
    cu.uContactK = { value: 0 };
    cu.uLitAO = { value: 1 };
    cu.uSkyK = { value: 0 };
    cu.uSunM = { value: new THREE.Matrix4() };
    if (FAR_ON) cu.uKtaFar = { value: farMatrix };
    cu.uVolSun = { value: new THREE.Color(0, 0, 0) };
    cu.uVolDir = { value: new THREE.Vector3(0, 1, 0) };
    cu.uVolDensity = { value: 0 };
    cu.uVolNight = { value: 0 };
    cu.uVolFrame = { value: 0 };
    cu.uVolLamps = { value: this.volLamps };
    cu.tSunDepth = { value: null };
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.compMat);
    this.quad.frustumCulled = false;
    this.qscene.add(this.quad);
    const size = renderer.getDrawingBufferSize(new THREE.Vector2());
    this.lumMat = new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: lumFs, uniforms: { tSrc: { value: null }, uTexel: { value: new THREE.Vector2() } }, depthTest: false, depthWrite: false });
    this.adaptMat = new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: adaptFs, uniforms: { tLum: { value: null }, tPrev: { value: null }, uSize: { value: new THREE.Vector2(32, 18) }, uDt: { value: 0.016 } }, depthTest: false, depthWrite: false });
    if (TONE_ON) {
      this.wideMat = new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: BAD + wideFs, uniforms: { tSrc: { value: null }, uTexel: { value: new THREE.Vector2() }, uFirst: { value: 1 } }, depthTest: false, depthWrite: false });
      this.adaptMat.defines = { TONE: 1 };
      Object.assign(this.adaptMat.uniforms, { uSunAt: { value: new THREE.Vector3() }, tSunSky: { value: null }, tWide: { value: null }, tDepth: { value: null }, uToneDt: { value: 0 } });
      Object.assign(cu, { tWide: { value: null }, uWideSize: { value: new THREE.Vector2(1, 1) }, uTone: { value: 0 }, uDayTint: { value: new THREE.Color(1, 1, 1) }, uDayShadow: { value: new THREE.Color(1, 1, 1) }, uDayHigh: { value: new THREE.Color(1, 1, 1) }, uDayGrade: { value: new THREE.Vector4(1, 1, 0, 1) } });
    }
    const small = (w: number, h: number) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, stencilBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    this.lum = small(32, 18);
    this.adapt = [small(1, 1), small(1, 1)];
    this.setSize(size.x, size.y);
  }

  /** Internal render scale (dynamic resolution); the composite upscales to the canvas. */
  scale = Q.scale;
  private full = { w: 1, h: 1 };

  /** Change the internal render scale (rebuilds the targets; call sparingly). */
  setScale(s: number) {
    s = Math.min(Q.scale, Math.max(0.5, s));
    if (Math.abs(s - this.scale) < 0.01) return;
    this.scale = s;
    this.setSize(this.full.w, this.full.h);
  }

  setSize(fw: number, fh: number) {
    this.full = { w: fw, h: fh };
    const w = Math.max(1, Math.round(fw * this.scale));
    const h = Math.max(1, Math.round(fh * this.scale));
    // Packed R11G11B10 float colour (4 B/px instead of 8) where renderable:
    // HDR range kept, alpha not needed. Halves bandwidth of every pass.
    const packed = this.renderer.extensions.has('EXT_color_buffer_float');
    const mk = (sw: number, sh: number, depth: boolean, samples = 0) => {
      const t = new THREE.WebGLRenderTarget(Math.max(1, sw), Math.max(1, sh), {
        type: THREE.HalfFloatType,
        format: packed ? THREE.RGBFormat : THREE.RGBAFormat,
        depthBuffer: depth,
        stencilBuffer: false,
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        samples,
      });
      if (packed) t.texture.internalFormat = 'R11F_G11F_B10F';
      return t;
    };
    const bpp = packed ? 4 : 8;
    this.bpp = bpp;
    this.samples = 0;
    this.scene?.dispose();
    this.down.forEach((t) => t.dispose());
    this.up.forEach((t) => t.dispose());
    // The scene itself is multisampled on the upper tiers (resolved, depth included, before the
    // passes below read it): one shading sample per pixel but several coverage samples, so the
    // edges of poles, wires, mullions, railings and distant kerbs stop crawling as the camera
    // moves, without the blur of a post filter.
    // TAA (최상) resolves edges over frames instead: no multisampled scene buffer then.
    const samples = ULTRA.taa ? 0 : Math.min(Q.msaa, this.renderer.capabilities.maxSamples);
    this.samples = samples;
    this.scene = mk(w, h, true, samples);
    this.scene.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType);
    this.ao?.dispose();
    this.aoBlur?.dispose();
    const aoDiv = !Q.ao ? 16 : Q.aoFull ? 1 : 2;
    const aoT = () => new THREE.WebGLRenderTarget(Math.ceil(w / aoDiv), Math.ceil(h / aoDiv), { type: THREE.UnsignedByteType, format: SKY_ON ? THREE.RGBAFormat : ULTRA.contact ? THREE.RGFormat : THREE.RedFormat, depthBuffer: false, stencilBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    this.ao = aoT();
    this.aoBlur = aoT();
    // 높음·최상: one more, wider level (1/32) for the broad halo round lit signs and lamps at night.
    const lv = Q.bloom >= 1 ? [4, 8, 16, 32] : [4, 8, 16];
    this.down = lv.map((d) => mk(Math.ceil(w / d), Math.ceil(h / d), false));
    this.up = lv.slice(0, -1).map((d) => mk(Math.ceil(w / d), Math.ceil(h / d), false));
    this.wide.forEach((t) => t.dispose());
    this.wide = !TONE_ON ? [] : [8, 32].map((d) => new THREE.WebGLRenderTarget(Math.ceil(w / d), Math.ceil(h / d), { type: THREE.HalfFloatType, format: THREE.RGFormat, depthBuffer: false, stencilBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }));
    this.ldr?.dispose();
    this.hist.forEach((t) => t.dispose());
    this.ldr = null;
    this.hist = [];
    if (ULTRA.taa) {
      // Graded image and two history buffers, half float (8-bit would band once averaged).
      const hdr = () => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, stencilBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
      this.ldr = hdr();
      // History at the output resolution: when the scene is drawn smaller (dynamic resolution),
      // the resolve upsamples temporally into it (TAAU) instead of the film pass stretching it.
      const full = () => new THREE.WebGLRenderTarget(fw, fh, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, stencilBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
      this.hist = [full(), full()];
      this.histValid = false;
    }
    mirror?.setSize(w, h);
    this.streaked?.dispose();
    this.streaked = null;
    if (this.blur) {
      // 최상: between the resolve and the film pass, at the output's size. 높음: the graded picture itself.
      this.streaked = new THREE.WebGLRenderTarget(fw, fh, { type: ULTRA.taa ? THREE.HalfFloatType : THREE.UnsignedByteType, format: THREE.RGBAFormat, depthBuffer: false, stencilBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
      this.blur.setSize(w, h);
    }
    this.bytes = w * h * (bpp + 4) * (1 + samples) + [...this.down, ...this.up].reduce((s, t) => s + t.width * t.height * bpp, 0) + this.ao.width * this.ao.height * (ULTRA.contact ? 4 : 2) + (ULTRA.taa ? w * h * 8 + fw * fh * 8 * 2 : 0);
    this.compMat.uniforms.uTexel.value.set(1 / w, 1 / h);
  }

  private pass(mat: THREE.ShaderMaterial, target: THREE.WebGLRenderTarget | null) {
    this.quad.material = mat;
    this.renderer.setRenderTarget(target);
    this.renderer.render(this.qscene, this.cam);
  }

  /** Compile scene programs for the HDR target ahead of the first frame. */
  compile(scene: THREE.Scene, camera: THREE.Camera) {
    this.renderer.setRenderTarget(this.scene);
    this.renderer.compile(scene, camera);
    this.renderer.setRenderTarget(null);
  }

  /**
   * Like compile, but lets the driver compile in parallel (KHR_parallel_shader_compile) without
   * blocking. Compiled for the scene target (linear output): with no target set, three.js builds
   * the sRGB-output variants, which the game never draws with. `target`: the scene whose lights
   * apply when `scene` is an object not in it.
   */
  compileAsync(scene: THREE.Object3D, camera: THREE.Camera, target?: THREE.Scene): Promise<unknown> {
    this.renderer.setRenderTarget(this.scene);
    const p = this.renderer.compileAsync(scene, camera, target ?? null);
    this.renderer.setRenderTarget(null);
    return this.warmed || this.plainly ? p : Promise.all([p, this.warm()]);
  }

  /**
   * Start the post programs ahead of the scene's (main.ts), so they compile on the
   * driver's threads during loading rather than on the first frame. Each is compiled for the
   * target it draws into (the output colour space is part of the program).
   */
  warm(): Promise<unknown> {
    // (not for ever: a driver that never says it is done is waited for after all)
    return (this.warmed ??= Promise.race([this.warmAll(), new Promise((r) => setTimeout(r, 40000))]).finally(() => (this.plainly = false)));
  }
  private warmed: Promise<unknown> | null = null;
  /** The passes' own programs are not in yet: the picture is finished by `plain` (drawskip.ts: only where programs may be waited for). */
  plainly = false;
  private plainMat: THREE.ShaderMaterial | null = null;
  private plain(g: Grade) {
    const m = (this.plainMat ??= new THREE.ShaderMaterial({ vertexShader: plainVs, fragmentShader: plainFs, uniforms: { tScene: { value: null }, uExposure: { value: 1 }, uTone: { value: 0 }, uTint: { value: new THREE.Color() }, uSat: { value: 1 }, uContrast: { value: 1 } }, depthTest: false, depthWrite: false }));
    m.uniforms.uContrast.value = g.day.contrast;
    m.uniforms.tScene.value = this.scene.texture;
    m.uniforms.uExposure.value = g.exposure;
    m.uniforms.uTone.value = TONE_ON ? g.tone : 0;
    m.uniforms.uTint.value.copy(g.tint).lerp(g.day.tint, TONE_ON ? g.tone : 0);
    m.uniforms.uSat.value = TONE_ON ? g.saturation + (g.day.saturation - g.saturation) * g.tone : g.saturation;
    this.pass(m, null);
  }

  private warmAll(): Promise<unknown> {
    const r = this.renderer;
    const jobs: Promise<unknown>[] = [];
    const one = (mat: THREE.ShaderMaterial | null, target: THREE.WebGLRenderTarget | null) => {
      if (!mat) return;
      const m = new THREE.Mesh(this.quad.geometry, mat);
      m.frustumCulled = false;
      r.setRenderTarget(target);
      jobs.push(r.compileAsync(m, this.cam, this.qscene));
    };
    one(this.aoMat, this.ao);
    one(this.aoBlurMat, this.aoBlur);
    one(this.compMat, this.ldr);
    for (const m of [this.downMat, this.upMat, this.wideMat]) one(m, this.scene);
    one(this.lumMat, this.lum), one(this.adaptMat, this.adapt[0]);
    one(this.taaMat, this.hist[0] ?? null);
    one(this.filmMat, null);
    if (this.blur) {
      one(this.blur.velMat, this.streaked);
      one(this.blur.mat, this.streaked);
    }
    r.setRenderTarget(null);
    return Promise.all(jobs);
  }

  /** GPU pass timings (F3 overlay). */
  readonly gpu: GpuTimer;

  /** Called with the frame's camera (jitter and all) and the scene's size before the scene is drawn. */
  before: ((camera: THREE.PerspectiveCamera, w: number, h: number) => void) | null = null;

  render(scene: THREE.Scene, camera: THREE.Camera, g: Grade) {
    const r = this.renderer;
    const T = this.gpu;
    T.poll();
    const cam = camera as THREE.PerspectiveCamera;
    // 최상: sub-pixel jitter of the projection for this frame (undone at the end of the frame);
    // every pass below reconstructs positions with the jittered matrices, matching the depth.
    const taa = this.taaMat !== null && cam.isPerspectiveCamera;
    this.frameNo = (this.frameNo + 1) % 1024;
    // Per-frame noise only where TAA averages it; otherwise a fixed pattern (no boiling).
    frameNoise.x = taa ? this.frameNo % 64 : 0;
    if (taa) {
      this.projSave.copy(cam.projectionMatrix);
      this.projInvSave.copy(cam.projectionMatrixInverse);
      const j = JITTER[this.frameNo % JITTER.length];
      this.jit.set(j[0], j[1]);
      cam.projectionMatrix.elements[8] += (j[0] * 2) / this.scene.width;
      cam.projectionMatrix.elements[9] += (j[1] * 2) / this.scene.height;
      cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    }
    const blurring = this.blur !== null && cam.isPerspectiveCamera && this.blur.begin(cam, this.historyCut || this.carry !== null);
    if (!taa) this.historyCut = false; // (with the resolve it is taken note of there)
    if (this.blur) {
      this.blurPrev.copy(this.blurVP);
      this.blurVP.multiplyMatrices(taa ? this.projSave : cam.projectionMatrix, cam.matrixWorldInverse);
    }
    if (mirror && cam.isPerspectiveCamera) {
      T.begin('mirror');
      mirror.draw(r, scene, cam, this.atmo.wet, this.open);
      T.end();
    }
    // What lies past the far plane goes into its own picture first (render/farview.ts).
    if (cam.isPerspectiveCamera) this.before?.(cam, this.scene.width, this.scene.height);
    T.begin('scene');
    r.setRenderTarget(this.scene);
    r.render(scene, camera);
    T.end();
    if (this.plainly && drawSkip.live) {
      this.plain(g);
      this.histValid = false;
      if (taa) {
        cam.projectionMatrix.copy(this.projSave);
        cam.projectionMatrixInverse.copy(this.projInvSave);
      }
      return;
    }
    T.begin('ao');
    // Ambient occlusion (half res; full res on the top tier) + blur. Skipped on the retro tiers.
    const sun = this.light;
    const sunK = sun && sun.castShadow ? Math.min(1, sun.intensity / 2) : 0;
    if (Q.ao) {
      const au = this.aoMat.uniforms;
      au.tDepth.value = this.scene.depthTexture;
      au.uProj.value.copy(cam.projectionMatrix);
      au.uProjInv.value.copy(cam.projectionMatrixInverse);
      au.uTexel.value.set(1 / this.scene.width, 1 / this.scene.height);
      if (SKY_ON) {
        bakeSky(r);
        au.uViewInv.value.copy(cam.matrixWorld);
      }
      if (ULTRA.gtao) {
        au.uFrame.value = this.frameNo;
        au.uContact.value = ULTRA.contact && sunK > 0.02 ? 1 : 0;
        if (sun) au.uSunV.value.subVectors(sun.position, sun.target.position).normalize().transformDirection(cam.matrixWorldInverse);
        const bu = this.aoBlurMat.uniforms;
        bu.tDepth.value = this.scene.depthTexture;
        bu.uZ.value.set(-cam.projectionMatrix.elements[14], -cam.projectionMatrix.elements[10]);
      }
      this.pass(this.aoMat, this.ao);
      this.aoBlurMat.uniforms.tAO.value = this.ao.texture;
      this.aoBlurMat.uniforms.uTexel.value.set(1 / this.ao.width, 1 / this.ao.height);
      this.pass(this.aoBlurMat, this.aoBlur);
    }
    T.end();
    T.begin('bloom');
    // Downsample chain (first pass thresholds).
    let src: THREE.WebGLRenderTarget = this.scene;
    if (Q.bloom > 0) this.down.forEach((t, i) => {
      this.downMat.uniforms.tSrc.value = src.texture;
      this.downMat.uniforms.uTexel.value.set(1 / src.width, 1 / src.height);
      this.downMat.uniforms.uThreshold.value = i === 0 ? 1.0 : 0.0;
      this.pass(this.downMat, t);
      src = t;
    });
    // Upsample: up[last] = down[last] + down[last + 1]; up[i] = down[i] + up[i + 1].
    if (Q.bloom > 0) {
      for (let i = this.up.length - 1; i >= 0; i--) {
        const low = i === this.up.length - 1 ? this.down[i + 1] : this.up[i + 1];
        this.upMat.uniforms.tSrc.value = this.down[i].texture;
        this.upMat.uniforms.tLow.value = low.texture;
        this.upMat.uniforms.uTexel.value.set(1 / low.width, 1 / low.height);
        this.pass(this.upMat, this.up[i]);
      }
    }
    // Eye adaptation.
    const now = performance.now();
    const dt = this.lastT ? Math.min(0.25, (now - this.lastT) / 1000) : 10;
    this.lastT = now;
    this.lumMat.uniforms.tSrc.value = this.scene.texture;
    this.lumMat.uniforms.uTexel.value.set(1 / 32, 1 / 18);
    this.pass(this.lumMat, this.lum);
    const prev = this.adapt[this.adaptIdx];
    const next = this.adapt[1 - this.adaptIdx];
    this.adaptMat.uniforms.tLum.value = this.lum.texture;
    this.adaptMat.uniforms.tPrev.value = prev.texture;
    this.adaptMat.uniforms.uDt.value = dt;
    const camAt = this.sunP.setFromMatrixPosition(cam.matrixWorld);
    if (this.wideMat && g.tone > 0) {
      const wu = this.wideMat.uniforms;
      // (sixteen bilinear lookups two pixels apart: every pixel of the 8 x 8 counts)
      wu.tSrc.value = this.scene.texture;
      wu.uTexel.value.set(2 / this.scene.width, 2 / this.scene.height);
      wu.uFirst.value = 1;
      this.pass(this.wideMat, this.wide[0]);
      wu.tSrc.value = this.wide[0].texture;
      wu.uTexel.value.set(1.5 / this.wide[0].width, 1.5 / this.wide[0].height);
      wu.uFirst.value = 0;
      this.pass(this.wideMat, this.wide[1]);
      const au = this.adaptMat.uniforms;
      au.tWide.value = this.wide[1].texture;
      au.tDepth.value = this.scene.depthTexture;
      au.tSunSky.value = this.scene.texture;
      const sp = this.glareP.copy(this.sun.dir).multiplyScalar(1000).add(camAt).project(cam);
      this.glaring = Q.shafts && this.sun.glare > 0.001 && this.sunV.copy(this.sun.dir).dot(cam.getWorldDirection(this.sunW)) > 0.1 && Math.abs(sp.x) < 1.02 && Math.abs(sp.y) < 1.02;
      au.uSunAt.value.set(sp.x * 0.5 + 0.5, sp.y * 0.5 + 0.5, this.glaring ? 1 : 0);
      au.uToneDt.value = this.toneCut || camAt.distanceToSquared(this.toneCam) > 100 ? 100 : dt;
      this.toneCut = false;
    } else this.toneCut = true;
    this.toneCam.copy(camAt);
    this.pass(this.adaptMat, next);
    this.adaptIdx = 1 - this.adaptIdx;
    T.end();
    T.begin('comp');
    // Composite to screen.
    const u = this.compMat.uniforms;
    u.tAdapt.value = next.texture;
    u.tScene.value = this.scene.texture;
    u.tBloom.value = this.up[0].texture;
    u.tAO.value = this.aoBlur.texture;
    // (GTAO at full size finds about a third more occlusion than the half-size kernel AO of the
    // tiers below: the same strength left the shaded street about 10 % darker on the top tier)
    u.uAO.value = Q.ao ? this.aoStrength * (ULTRA.gtao ? 0.7 : 1) : 0;
    u.tDepth.value = this.scene.depthTexture;
    u.tSkyLUT.value = this.atmo.lut;
    u.uProjInvC.value.copy(cam.projectionMatrixInverse);
    u.uProjC.value.copy(cam.projectionMatrix);
    u.uViewInv.value.copy(cam.matrixWorld);
    u.uView.value.copy(cam.matrixWorldInverse);
    u.uCamPos.value.setFromMatrixPosition(cam.matrixWorld);
    u.uFogDensity.value = this.atmo.lut ? this.atmo.density : 0;
    u.uFogFalloff.value = this.atmo.falloff;
    u.uWet.value = this.atmo.wet;
    u.uPolish.value.copy(this.polish);
    u.uTime.value = (performance.now() / 1000) % 1000;
    u.uLens.value = Q.lensDrops ? this.lens.wet : 0;
    u.uLensPhase.value = this.lens.phase;
    u.uAspect.value = this.scene.width / this.scene.height;
    u.uFogScale.value = this.atmo.fogScale;
    u.uAirBlue.value = this.atmo.blue;
    (u.uAirGlow.value as THREE.Color).copy(this.atmo.glow);
    u.uExposure.value = g.exposure;
    u.uTint.value.copy(g.tint);
    u.uShadow.value.copy(g.shadow);
    u.uHigh.value.copy(g.high);
    u.uContrast.value = g.contrast;
    u.uSat.value = g.saturation;
    u.uVignette.value = g.vignette;
    u.uBloom.value = g.bloom * Q.bloom;
    if (this.wideMat) {
      u.tWide.value = this.wide[1].texture;
      u.uWideSize.value.set(this.wide[1].width, this.wide[1].height);
      u.uTone.value = g.tone;
      u.uDayTint.value.copy(g.day.tint);
      u.uDayShadow.value.copy(g.day.shadow);
      u.uDayHigh.value.copy(g.day.high);
      u.uDayGrade.value.set(g.day.contrast, g.day.saturation, g.day.adapt, g.day.clear);
    }
    if (Q.shafts) {
      // Sun on screen (in front of the camera only); the shafts fade as it leaves the view.
      const sp = this.sunP.copy(this.sun.dir).multiplyScalar(1000).add(u.uCamPos.value).project(cam);
      const front = this.sunV.copy(this.sun.dir).dot(cam.getWorldDirection(this.sunW));
      u.uSunUv.value.set(sp.x * 0.5 + 0.5, sp.y * 0.5 + 0.5);
      const off = Math.max(Math.abs(sp.x), Math.abs(sp.y));
      u.uAgainst.value = THREE.MathUtils.smoothstep(this.sunV.copy(this.sun.at).dot(this.sunW), 0.45, 0.92) * Math.min(1, this.sun.glare * 1.4);
      u.uShaft.value = front > 0.1 ? this.sun.strength * Math.min(1, Math.max(0, 1.8 - off)) : 0;
      u.uSunCol.value.copy(this.sun.color);
      (u.uGlare.value as THREE.Vector3).set(this.sun.color.r, this.sun.color.g, this.sun.color.b).multiplyScalar(this.glaring ? this.sun.glare : 0);
    }
    u.uContactK.value = ULTRA.contact ? this.contactK * sunK : 0;
    u.uLitAO.value = this.litAO;
    u.uSkyK.value = this.skyOpen;
    if (ULTRA.vol) {
      const map = sun?.shadow.map?.depthTexture ?? null;
      u.tSunDepth.value = map;
      u.uSunM.value.copy(sun ? sun.shadow.matrix : u.uSunM.value);
      if (sun) u.uVolDir.value.subVectors(sun.position, sun.target.position).normalize();
      (u.uVolSun.value as THREE.Color).copy(sun?.color ?? (u.uVolSun.value as THREE.Color)).multiplyScalar(map ? sunK * 2 : 0);
      // Thicker air in haze and rain, as the aerial fog; nothing underground (density 0 there).
      u.uVolDensity.value = this.atmo.density * 1.5 * (1 - 0.75 * this.atmo.blue); // (clear air: less of it lit)
      u.uVolNight.value = lampStrength();
      const cp = u.uCamPos.value as THREE.Vector3;
      if (u.uVolNight.value > 0.01 && cp.distanceToSquared(this.volLampsAt) > 16) {
        nearestLamps(cp.x, cp.z, VOL_LAMPS, 160, this.volLamps);
        this.volLampsAt.copy(cp);
      }
      u.uVolFrame.value = this.frameNo;
    }
    this.pass(this.compMat, taa ? this.ldr : blurring ? this.streaked : null);
    T.end();
    const streaks = (src: THREE.WebGLRenderTarget, out: THREE.WebGLRenderTarget | null) => {
      T.begin('blur');
      this.blur!.draw((m, t) => this.pass(m, t), src, out, { cam, depth: this.scene.depthTexture!, vp: this.blurVP, prevVP: this.blurPrev, mover: this.mover, frame: taa ? this.frameNo : 0 });
      T.end();
    };
    if (blurring && !taa) streaks(this.streaked!, null);
    if (taa) {
      T.begin('taa');
      // Temporal resolve into the other history buffer, then sharpen and grain to the screen.
      const camPos = this.tmpV.setFromMatrixPosition(cam.matrixWorld);
      const carried = this.carry !== null;
      const jump = camPos.distanceTo(this.prevCam) > 6 || this.historyCut || carried !== this.hadCarry;
      this.historyCut = false;
      const tu = this.taaMat!.uniforms;
      const src = this.hist[this.histIdx];
      const dst = this.hist[1 - this.histIdx];
      tu.tCur.value = this.ldr!.texture;
      tu.tHist.value = src.texture;
      tu.tDepth.value = this.scene.depthTexture;
      tu.uProjInvJ.value.copy(cam.projectionMatrixInverse);
      tu.uViewInv.value.copy(cam.matrixWorld);
      // Carried: last frame's view-projection of a point that moved with the car since.
      if (carried) tu.uPrevVP.value.copy(this.prevVP).multiply(this.carryM.copy(this.prevCarry).multiply(this.tmpM.copy(this.carry!).invert()));
      else tu.uPrevVP.value.copy(this.prevVP);
      tu.uTexel.value.set(1 / this.ldr!.width, 1 / this.ldr!.height);
      tu.uHistSize.value.set(src.width, src.height);
      tu.uCurSize.value.set(this.ldr!.width, this.ldr!.height);
      tu.uJit.value.copy(this.jit).multiplyScalar(this.taauSign);
      tu.uUp.value = src.width > this.ldr!.width + 0.5 && !this.taauOff ? 1 : 0;
      tu.uJitVel.value = this.jitVel ? 1 : 0;
      tu.uReset.value = this.histValid && !jump ? 0 : 1;
      const mv = this.mover;
      tu.uMovOn.value = mv.on && this.hadMover ? 1 : 0;
      if (mv.on) {
        tu.uMovInv.value.copy(mv.m).invert();
        tu.uMovPrev.value.copy(this.moverPrev);
        tu.uMovHalf.value.copy(mv.half);
        this.moverPrev.copy(mv.m);
      }
      this.hadMover = mv.on;
      this.pass(this.taaMat!, dst);
      this.histIdx = 1 - this.histIdx;
      this.histValid = true;
      if (blurring) {
        T.end();
        streaks(dst, this.streaked);
        T.begin('taa');
      }
      const fu = this.filmMat!.uniforms;
      fu.tSrc.value = (blurring ? this.streaked! : dst).texture;
      fu.uTexel.value.set(1 / dst.width, 1 / dst.height);
      fu.uFrame.value = this.frameNo;
      this.pass(this.filmMat!, null);
      // Undo the jitter; remember this frame's unjittered view-projection for the next reprojection.
      cam.projectionMatrix.copy(this.projSave);
      cam.projectionMatrixInverse.copy(this.projInvSave);
      this.prevVP.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
      if (carried) this.prevCarry.copy(this.carry!);
      this.hadCarry = carried;
      this.prevCam.copy(camPos);
      T.end();
    }
  }
}
