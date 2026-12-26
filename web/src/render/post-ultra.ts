// Top-tier (최상) additions to the post chain, all switchable from the quality table:
//  - TAA: Halton(2,3) sub-pixel jitter of the projection, history reprojected from the depth
//    buffer (camera motion; the player's own vehicle with its own motion), 3x3 YCoCg variance
//    clipping against ghosting on moving cars and people, Catmull-Rom history fetch so the image stays sharp. Runs on the graded image, so
//    the noisy terms of the composite (AO, contact shadows, volumetric march, SSR) are
//    accumulated over frames too, which is what lets them use few samples per pixel.
//  - GTAO: ground-truth (horizon-based) ambient occlusion, Jimenez et al. 2016, two slices of
//    six steps per side, rotated per frame; plus screen-space sun contact shadows.
//  - Volumetric light: the view ray marched through the sun's shadow map (crepuscular rays
//    behind buildings and trees, whether or not the sun is on screen) and, after dark, through
//    the lamp grid (haze lit around street lamps).
//  - Film pass: contrast-adaptive sharpening, fine luminance grain, slight lateral fringe.
// Only the top tier builds any of these programs, so the other tiers draw exactly as before.

import { Q } from '../settings';
import { SKY_ON, skyOpenGlsl } from './skyopen';

/** Halton sequence value (index from 1). */
export function halton(i: number, b: number) {
  let f = 1, r = 0;
  while (i > 0) {
    f /= b;
    r += f * (i % b);
    i = Math.floor(i / b);
  }
  return r;
}

/** Sub-pixel offsets (pixels, -0.5..0.5) for 16 frames. */
export const JITTER: [number, number][] = Array.from({ length: 16 }, (_, i) => [halton(i + 1, 2) - 0.5, halton(i + 1, 3) - 0.5]);

/** Not-a-number / infinity test on the bits (cannot be folded away like isnan()). */
export const BAD = /* glsl */ `
bool bad(float x) { return (floatBitsToUint(x) & 0x7f800000u) == 0x7f800000u; }
bool bad3(vec3 c) { return bad(c.x) || bad(c.y) || bad(c.z); }`;

const IGN = /* glsl */ `
float ignN(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }`;

export const taaFs = /* glsl */ `
uniform sampler2D tCur;
uniform sampler2D tHist;
uniform sampler2D tDepth;
uniform mat4 uProjInvJ;
uniform mat4 uViewInv;
uniform mat4 uPrevVP;
uniform vec2 uTexel;
uniform vec2 uHistSize;
uniform float uReset;
// Temporal upscaling (TAAU): the scene was drawn at uCurSize (smaller than the history, uUp 1);
// uJit is this frame's projection jitter in scene pixels. Each output pixel takes the nearest
// scene sample, weighted by how close that sample landed, so the history gathers the jittered
// samples of many frames into the full resolution instead of a bilinear blur of one.
uniform vec2 uCurSize;
uniform vec2 uJit;
uniform float uUp;
uniform float uJitVel;
// One rigid body moving with the camera (the player's vehicle): world -> its frame now, its
// frame -> world last frame, half extents in its frame (y from the ground up), on/off.
uniform mat4 uMovInv;
uniform mat4 uMovPrev;
uniform vec3 uMovHalf;
uniform float uMovOn;
varying vec2 vUv;
vec3 toY(vec3 c) { return vec3(dot(c, vec3(0.25, 0.5, 0.25)), dot(c, vec3(0.5, 0.0, -0.5)), dot(c, vec3(-0.25, 0.5, -0.25))); }
vec3 fromY(vec3 c) { return vec3(c.x + c.y - c.z, c.x + c.z, c.x - c.y - c.z); }
// Catmull-Rom history fetch in five bilinear taps (keeps the resolve from softening the image).
vec3 histCR(vec2 uv) {
  vec2 sp = uv * uHistSize;
  vec2 t1 = floor(sp - 0.5) + 0.5;
  vec2 f = sp - t1;
  vec2 w0 = f * (-0.5 + f * (1.0 - 0.5 * f));
  vec2 w1 = 1.0 + f * f * (-2.5 + 1.5 * f);
  vec2 w2 = f * (0.5 + f * (2.0 - 1.5 * f));
  vec2 w3 = f * f * (-0.5 + 0.5 * f);
  vec2 w12 = w1 + w2;
  vec2 c12 = (t1 + w2 / w12) / uHistSize;
  vec2 c0 = (t1 - 1.0) / uHistSize;
  vec2 c3 = (t1 + 2.0) / uHistSize;
  vec3 r = texture2D(tHist, vec2(c12.x, c0.y)).rgb * (w12.x * w0.y)
         + texture2D(tHist, vec2(c0.x, c12.y)).rgb * (w0.x * w12.y)
         + texture2D(tHist, c12).rgb * (w12.x * w12.y)
         + texture2D(tHist, vec2(c3.x, c12.y)).rgb * (w3.x * w12.y)
         + texture2D(tHist, vec2(c12.x, c3.y)).rgb * (w12.x * w3.y);
  float ws = w12.x * w0.y + w0.x * w12.y + w12.x * w12.y + w3.x * w12.y + w12.x * w3.y;
  return max(r / ws, 0.0);
}
vec3 clipBox(vec3 mn, vec3 mx, vec3 q) {
  vec3 c = 0.5 * (mx + mn);
  vec3 e = 0.5 * (mx - mn) + 1e-4;
  vec3 v = q - c;
  vec3 a = abs(v / e);
  float m = max(a.x, max(a.y, a.z));
  return m > 1.0 ? c + v / m : q;
}
// A pixel that is not a number (a 0/0 or a pow of a negative somewhere upstream; drivers differ
// in where those turn up) would be blended into the history and spread from there for good.
// Tested on the bits (an all-ones exponent is NaN or Inf): some shader compilers fold isnan()
// away under fast-math, integer tests they cannot. Then clamped to the graded range.
${BAD}
vec3 sane(vec3 c, vec3 alt) { return bad3(c) ? alt : min(max(c, 0.0), 4.0); }
void main() {
  // The scene sample this output pixel reads: the pixel itself at full resolution; when upscaling,
  // the nearest jittered sample (the projection jitter moved what pixel k shows to k + 0.5 + uJit).
  vec2 cuv = vUv;
  float conf = 1.0;
  vec3 curB = vec3(0.0);
  if (uUp > 0.5) {
    vec2 q = vUv * uCurSize;
    vec2 k = floor(q - uJit);
    cuv = (k + 0.5) / uCurSize;
    vec2 dOut = (q - (k + 0.5 + uJit)) * (uHistSize / uCurSize);
    conf = exp(-2.0 * dot(dOut, dOut));
    curB = texture2D(tCur, vUv).rgb;
  }
  vec3 cur = sane(texture2D(tCur, cuv).rgb, vec3(0.0));
  if (uUp > 0.5) curB = sane(curB, cur);
  // Nearest depth of the 3x3 neighbourhood: edges of foreground objects carry their own motion.
  float d = 1.0, dFar = 0.0;
  vec2 duv = cuv;
  vec3 m1 = vec3(0.0), m2 = vec3(0.0), mn = vec3(1e4), mx = vec3(-1e4);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 o = vec2(float(x), float(y)) * uTexel;
    vec3 s = toY(sane(texture2D(tCur, cuv + o).rgb, cur));
    m1 += s; m2 += s * s; mn = min(mn, s); mx = max(mx, s);
    float sd = texture2D(tDepth, cuv + o).x;
    if (sd < d) { d = sd; duv = vUv + o; }
    dFar = max(dFar, sd);
  }
  vec4 v = uProjInvJ * vec4(duv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0);
  v /= v.w;
  bool sky = d >= 0.99999;
  // View depth of this pixel's (dilated) surface, kept in the history's alpha for the next frame.
  float zNow = sky ? 1e4 : -v.z;
  vec4 wp = uViewInv * vec4(v.xyz, 1.0);
  // On the player's vehicle the surface moved with it since the last frame: carry the point back
  // with the vehicle's own motion (the camera follows it, so it stands nearly still on screen;
  // reprojected as if it stood still in the world it smeared at speed).
  if (!sky && uMovOn > 0.5) {
    vec3 lp = (uMovInv * wp).xyz;
    if (abs(lp.x) < uMovHalf.x && abs(lp.z) < uMovHalf.z && lp.y > -0.4 && lp.y < uMovHalf.y) wp = uMovPrev * vec4(lp, 1.0);
  }
  vec4 pc = sky ? uPrevVP * vec4(mat3(uViewInv) * v.xyz, 0.0) : uPrevVP * wp;
  // Motion from the surface's unjittered place now (the jitter moved it by -uJit scene pixels on
  // screen) to its place last frame: without that correction a still view read the history a
  // jitter step off every frame and the resampling softened it (twice as much when upscaling).
  vec2 prevUv = vUv + (pc.xy / pc.w * 0.5 + 0.5 - duv - uJitVel * uJit / uCurSize);
  if (uReset > 0.5 || pc.w <= 0.0 || prevUv.x < 0.0 || prevUv.y < 0.0 || prevUv.x > 1.0 || prevUv.y > 1.0) {
    gl_FragColor = vec4(uUp > 0.5 ? curB : cur, zNow);
    return;
  }
  // Disocclusion and moving objects (there are no per-object motion vectors): the depth the
  // history saw there against the depth this surface had in the previous view. A mismatch means
  // the history shows something else (a car that drove on, a person who walked past), so it
  // gets little weight instead of leaving a trail. Lenient where the 3x3 spans an edge.
  vec4 vf = uProjInvJ * vec4(0.0, 0.0, dFar * 2.0 - 1.0, 1.0);
  float spread = sky ? 0.0 : clamp((-vf.z / vf.w - zNow) / max(zNow, 0.1), 0.0, 1.0);
  float hz = texture2D(tHist, prevUv).a;
  float zPrev = sky ? 1e4 : pc.w;
  float rel = bad(hz) ? 1.0 : abs(hz - zPrev) / max(min(hz, zPrev), 0.1);
  float dis = sky && hz > 5e3 ? 0.0 : smoothstep(0.04 + spread, 0.16 + 2.0 * spread, rel);
  float px = length((vUv - prevUv) * uHistSize);
  vec3 mu = m1 / 9.0;
  vec3 sig = sqrt(abs(m2 / 9.0 - mu * mu));
  // Tighter box while moving (ghost trails), looser when still (less flicker on thin detail).
  float g = mix(mix(1.25, 0.8, clamp(px / 4.0, 0.0, 1.0)), 0.5, dis);
  vec3 h = toY(sane(histCR(prevUv), cur));
  h = clipBox(max(mu - g * sig, mn), min(mu + g * sig, mx), h);
  // Upscaling: a far sample counts little (the history fills in); where the history is wrong
  // (disocclusion) the smooth bilinear upscale stands in for it instead.
  if (uUp > 0.5) cur = mix(cur, curB, dis);
  vec3 cy = toY(cur);
  float a = mix(mix(0.085, 0.22, clamp(px / 8.0, 0.0, 1.0)) * mix(1.0, max(conf, 0.04), uUp), 0.85, dis);
  // Luma weighting (anti-flicker): bright sub-pixel sparkles weigh less.
  float wc = a / (1.0 + cy.x), wh = (1.0 - a) / (1.0 + h.x);
  vec3 r = sane(fromY((cy * wc + h * wh) / (wc + wh)), cur);
  gl_FragColor = vec4(r, zNow);
}`;

export const filmFs = /* glsl */ `
uniform sampler2D tSrc;
uniform vec2 uTexel;
uniform float uSharp;
uniform float uGrain;
uniform float uFringe;
uniform float uFrame;
varying vec2 vUv;
${IGN}
void main() {
  vec3 c = texture2D(tSrc, vUv).rgb;
  vec3 n = texture2D(tSrc, vUv + vec2(0.0, uTexel.y)).rgb;
  vec3 s = texture2D(tSrc, vUv - vec2(0.0, uTexel.y)).rgb;
  vec3 e = texture2D(tSrc, vUv + vec2(uTexel.x, 0.0)).rgb;
  vec3 w = texture2D(tSrc, vUv - vec2(uTexel.x, 0.0)).rgb;
  // Contrast-adaptive sharpening (AMD FidelityFX CAS, simplified): strong on soft detail, none on hard edges.
  vec3 mn = min(c, min(min(n, s), min(e, w)));
  vec3 mx = max(c, max(max(n, s), max(e, w)));
  vec3 amp = sqrt(clamp(min(mn, 1.0 - mx) / max(mx, 1e-4), 0.0, 1.0));
  vec3 wt = -amp * mix(0.125, 0.2, uSharp);
  c = clamp((c + (n + s + e + w) * wt) / (1.0 + 4.0 * wt), 0.0, 1.0);
  // Lateral colour fringe of a real lens: red and blue drift apart towards the corners.
  vec2 r = vUv - 0.5;
  float r2 = dot(r, r);
  if (uFringe > 0.0) {
    vec2 o = r * r2 * uFringe;
    c.r = mix(c.r, texture2D(tSrc, vUv + o).r, 0.85);
    c.b = mix(c.b, texture2D(tSrc, vUv - o).b, 0.85);
  }
  // Fine grain, stronger in the mid-tones than in the highlights, new every frame.
  float L = dot(c, vec3(0.2126, 0.7152, 0.0722));
  float gn = ignN(gl_FragCoord.xy + uFrame * 7.31) + ignN(gl_FragCoord.yx * 1.37 + uFrame * 3.17) - 1.0;
  c += gn * uGrain * (1.0 - 0.7 * L) * smoothstep(0.0, 0.08, L);
  c += (ignN(gl_FragCoord.xy * 0.71 + uFrame * 11.0) - 0.5) / 255.0;
  gl_FragColor = vec4(c, 1.0);
}`;

/** GTAO (R) and sun contact shadows (G) from the scene depth. */
export const gtaoFs = /* glsl */ `
uniform sampler2D tDepth;
uniform mat4 uProj;
uniform mat4 uProjInv;
uniform vec2 uTexel;
uniform float uRadius;
uniform float uFrame;
uniform vec3 uSunV;
uniform float uContact;
varying vec2 vUv;
${IGN}
${SKY_ON ? `uniform mat4 uViewInv;\n${skyOpenGlsl}` : ''}
vec3 viewPos(vec2 uv) {
  float d = textureLod(tDepth, uv, 0.0).x;
  vec4 v = uProjInv * vec4(uv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0);
  return v.xyz / v.w;
}
float acosF(float x) {
  float a = abs(x);
  float r = (-0.156583 * a + 1.5707963) * sqrt(1.0 - a);
  return x >= 0.0 ? r : 3.1415926 - r;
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
  vec3 V = normalize(-p);
  float rad = uRadius * clamp(-p.z / 6.0, 0.6, 2.5);
  vec2 sr = vec2(uProj[0][0], uProj[1][1]) * rad / -p.z * 0.5;
  // Rotation from a 4x4 interleaved pattern (the blur averages it) turned a little every frame (TAA averages that).
  vec2 cell4 = mod(floor(gl_FragCoord.xy), 4.0);
  float rot = fract(dot(cell4, vec2(1.0, 4.0)) * 0.0625 + uFrame * 0.618034);
  float jit = fract(ignN(gl_FragCoord.xy) + uFrame * 0.381966);
  float vis = 0.0;
  float ao = 1.0;
  if (sr.y > uTexel.y * 1.5) {
    for (int s = 0; s < 2; s++) {
      float phi = (float(s) + rot) * 1.5707963;
      vec2 dir = vec2(cos(phi), sin(phi));
      vec3 dv = vec3(dir, 0.0);
      vec3 ortho = dv - dot(dv, V) * V;
      vec3 axis = normalize(cross(dv, V));
      vec3 pn = n - axis * dot(n, axis);
      float pnl = max(length(pn), 1e-4);
      float sgn = sign(dot(ortho, pn));
      float cosN = clamp(dot(pn, V) / pnl, 0.0, 1.0);
      float nA = sgn * acosF(cosN);
      float low0 = cos(nA + 1.5707963), low1 = cos(nA - 1.5707963);
      float hc0 = low0, hc1 = low1;
      for (int j = 0; j < 6; j++) {
        float t = (float(j) + jit) / 6.0;
        t = t * t;
        vec2 o = dir * sr * t;
        o += sign(o) * uTexel; // at least a texel away
        vec2 u0 = vUv + o, u1 = vUv - o;
        vec3 s0 = viewPos(u0) - p;
        vec3 s1 = viewPos(u1) - p;
        float l0 = length(s0), l1 = length(s1);
        // Off-screen taps read the clamped edge texel (a false wall at the border): no weight.
        float w0 = clamp((rad - l0) / (rad * 0.4), 0.0, 1.0) * step(0.0, min(min(u0.x, u0.y), 1.0 - max(u0.x, u0.y)));
        float w1 = clamp((rad - l1) / (rad * 0.4), 0.0, 1.0) * step(0.0, min(min(u1.x, u1.y), 1.0 - max(u1.x, u1.y)));
        hc0 = max(hc0, mix(low0, dot(s0 / max(l0, 1e-4), V), w0));
        hc1 = max(hc1, mix(low1, dot(s1 / max(l1, 1e-4), V), w1));
      }
      float h0 = -acosF(clamp(hc1, -1.0, 1.0));
      float h1 = acosF(clamp(hc0, -1.0, 1.0));
      h0 = nA + clamp(h0 - nA, -1.5707963, 1.5707963);
      h1 = nA + clamp(h1 - nA, -1.5707963, 1.5707963);
      float sinN = sin(nA);
      float a0 = (cosN + 2.0 * h0 * sinN - cos(2.0 * h0 - nA)) * 0.25;
      float a1 = (cosN + 2.0 * h1 * sinN - cos(2.0 * h1 - nA)) * 0.25;
      vis += pnl * (a0 + a1);
    }
    ao = clamp(vis * 0.5, 0.0, 1.0);
    // Multiple bounces off mid-grey city surfaces (Jimenez' fit, albedo 0.45).
    ao = max(ao, ((ao * 0.586 - 1.516) * ao + 1.930) * ao);
    // Far away the depth buffer's steps (24 bits: ~0.2 m at 1 km) turn into normal noise: fade out.
    ao = mix(ao, 1.0, smoothstep(250.0, 600.0, -p.z));
  }
  // Contact shadows: a short march towards the sun catches the small occluders the shadow map
  // misses (kerbs, steps, bollards, feet, window reveals).
  float cs = 1.0;
  if (uContact > 0.0 && dot(n, uSunV) > 0.02 && -p.z < 45.0) {
    float len = 0.35 + -p.z * 0.012;
    vec3 ro = p + n * (0.015 - p.z * 0.0015);
    for (int i = 0; i < 10; i++) {
      float t = (float(i) + jit) / 10.0 * len;
      vec3 q = ro + uSunV * t;
      vec4 c = uProj * vec4(q, 1.0);
      vec2 suv = c.xy / c.w * 0.5 + 0.5;
      if (suv.x < 0.0 || suv.y < 0.0 || suv.x > 1.0 || suv.y > 1.0) break;
      float dz = viewPos(suv).z - q.z;
      if (dz > 0.01 - p.z * 0.0008 && dz < 0.3 + t * 0.4) { cs = 0.0; break; }
    }
    cs = mix(1.0, cs, smoothstep(45.0, 30.0, -p.z));
  }
  gl_FragColor = vec4(ao, cs, ${SKY_ON ? 'skyOpen((uViewInv * vec4(p, 1.0)).xyz, mat3(uViewInv) * n, fract((dot(cell4, vec2(1.0, 4.0)) + 0.5) / 16.0 + uFrame * 0.381966)) * 0.8' : '0.8'}, 1.0);
}`;

/** Depth-aware 4x4 blur of the AO and contact terms (no dark halos round silhouettes). */
export const aoBlurDepthFs = /* glsl */ `
uniform sampler2D tAO;
uniform sampler2D tDepth;
uniform vec2 uTexel;
uniform vec2 uZ;
varying vec2 vUv;
float linZ(vec2 uv) { return uZ.x / (uZ.y - (texture2D(tDepth, uv).x * 2.0 - 1.0)); }
void main() {
  float z0 = linZ(vUv);
  vec3 s = vec3(0.0);
  float ws = 0.0;
  for (int x = -2; x < 2; x++) for (int y = -2; y < 2; y++) {
    vec2 uv = vUv + (vec2(x, y) + 0.5) * uTexel;
    float w = exp(-abs(linZ(uv) - z0) / (z0 * 0.03 + 0.05));
    s += texture2D(tAO, uv).rgb * w;
    ws += w;
  }
  gl_FragColor = vec4(s / max(ws, 1e-4), 1.0);
}`;

/**
 * Volumetric light for the composite (#ifdef VOL_STEPS): the eye ray marched through the sun's
 * shadow map and, at night, the lamp grid. Returns HDR radiance to add.
 */
/** Lamps whose haze the composite integrates (the nearest to the camera). */
export const VOL_LAMPS = 24;

/**
 * Volumetric light for the composite (#ifdef VOL_STEPS): the eye ray marched through the sun's
 * shadow map, plus, at night, the light scattered round the nearest street lamps, integrated in
 * closed form along the ray (no march, so no noise and no grid seams). HDR radiance to add.
 */
export const volGlsl = /* glsl */ `
uniform mat4 uSunM;
#ifdef VOL_FAR
uniform mat4 uKtaFar;
#endif
uniform vec3 uVolSun;
uniform vec3 uVolDir;
uniform float uVolDensity;
uniform float uVolNight;
uniform float uVolFrame;
uniform vec4 uVolLamps[${VOL_LAMPS}];
#ifdef VOL_SHADOW_CMP
uniform highp sampler2DShadow tSunDepth;
float sunLit(vec3 sc) { return textureLod(tSunDepth, vec3(sc.xy, sc.z - 0.0012), 0.0); }
#else
uniform highp sampler2D tSunDepth;
float sunLit(vec3 sc) { return step(sc.z - 0.0012, textureLod(tSunDepth, sc.xy, 0.0).r); }
#endif
float ignV(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
// Light of a point lamp scattered towards the eye along a ray of length tMax: the integral of
// P / (c + r(t)^2) dt in closed form, damped above the luminaire (its light goes down).
vec3 lampHaze(vec3 dir, float tMax) {
  float sum = 0.0;
  for (int i = 0; i < ${VOL_LAMPS}; i++) {
    vec4 L = uVolLamps[i];
    if (L.w <= 0.0) continue;
    vec3 d = L.xyz - uCamPos;
    float t0 = dot(d, dir);
    float h2 = max(dot(d, d) - t0 * t0, 0.0);
    float a = sqrt(0.6 + h2);
    float I = (atan((tMax - t0) / a) + atan(t0 / a)) / a;
    vec3 cp = uCamPos + dir * clamp(t0, 0.0, tMax);
    float down = 0.2 + 0.8 * smoothstep(-0.4, 1.2, L.y - cp.y);
    sum += L.w * I * down * exp(-sqrt(h2) * 0.05);
  }
  return sum * vec3(1.0, 0.85, 0.64);
}
vec3 volLight(vec3 dir, float dist) {
  float night = uVolNight;
  vec3 lamp = night > 0.01 ? lampHaze(dir, min(dist, 400.0)) * night * 1.8 : vec3(0.0);
  if (dot(uVolSun, vec3(1.0)) <= 1e-4) return lamp * uVolDensity;
  float tMax = min(dist, 110.0);
  float dt = tMax / float(VOL_STEPS);
  float jit = fract(ignV(gl_FragCoord.xy) + uVolFrame * 0.618034);
  float ct = dot(dir, uVolDir);
  // Henyey-Greenstein forward lobe plus a little isotropic haze.
  float g = 0.6;
  float ph = (1.0 - g * g) / (12.566371 * pow(1.0 + g * g - 2.0 * g * ct, 1.5)) + 0.02;
  float acc = 0.0;
  for (int i = 0; i < VOL_STEPS; i++) {
    vec3 p = uCamPos + dir * ((float(i) + jit) * dt);
    vec4 sc = uSunM * vec4(p, 1.0);
    float lit = 1.0;
    #ifdef VOL_FAR
    if (sc.x > 0.0 && sc.y > 0.0 && sc.x < 1.0 && sc.y < 1.0 && sc.z < 1.0) lit = sunLit(vec3(sc.x * 0.5, sc.yz));
    else {
      vec3 f = (uKtaFar * vec4(sc.xyz, 1.0)).xyz;
      if (f.x > 0.0 && f.y > 0.0 && f.x < 1.0 && f.y < 1.0 && f.z < 1.0) lit = sunLit(vec3(0.5 + 0.5 * f.x, f.yz));
    }
    #else
    if (sc.x > 0.0 && sc.y > 0.0 && sc.x < 1.0 && sc.y < 1.0 && sc.z < 1.0) lit = sunLit(sc.xyz);
    #endif
    acc += lit * exp(-max(p.y, 0.0) * 0.025);
  }
  return (uVolSun * ph * acc * dt + lamp) * uVolDensity;
}
`;

export const ULTRA = { taa: Q.taa, gtao: Q.ao && Q.gtao, contact: Q.ao && Q.gtao && Q.contact, vol: Q.shadow > 0 ? Q.volSteps : 0, film: Q.taa && Q.film };
