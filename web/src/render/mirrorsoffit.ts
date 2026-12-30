// The rippled mirror under Yongsan's front canopy (two photographs, one of them the user's, looked at
// only): polished sheets a little out of true, in which the steps, the square, the columns and the
// planting hang upside down, drawn out and broken by the ripples. No second picture is rendered:
// the ray thrown back by the rippled sheet is followed, in the canopy's own frame, to the square, the
// slope of the steps, and what stands there: the square as seen from above is a small painted map
// (cars, booth, garden, lines), columns, people and the sculpture are upright cylinders, the
// coloured panels and the stepped wall plain rectangles, the town beyond glass and walls with their
// floors. It is a likeness from tables: people who walk about are not followed.
import * as THREE from 'three';
import { lazyCanvasTexture } from './bmtex';
import { DEEP, setRoof } from './roofshade';
import { rng } from './station';

export interface MirrorSite {
  /** Foot of the steps, the way up them, their run and rise, the sheet's height. */
  foot: [number, number]; up: [number, number]; len: number; rise: number; y: number;
  /** Middle (along the climb from the foot, to its left) and radius of what stands under it. */
  posts: [number, number, number][];
  /** The canopy's edges: before the foot, and to the right of the climb's middle (negative). */
  front: number; side: number;
  /** Upright things under it: l, o, radius, foot, top, colour (0..1). */
  things?: [number, number, number, number, number, number, number, number][];
}
const MAX = 10, THINGS = 16;
/** The map's square: l from here, o from here, metres across. */
const MAP = { l: -96, o: -60, m: 120 };
/** The square from above, as the sheet mirrors it: paving, lanes, lawn, booth, garden, cars. */
const squareMap = () => lazyCanvasTexture(1024, 1024, (g) => {
  const r = rng(1213), k = 1024 / MAP.m, X = (l: number) => (l - MAP.l) * k, Y = (o: number) => (o - MAP.o) * k;
  const poly = (c: string, P: [number, number][]) => { g.fillStyle = c; g.beginPath(); P.forEach(([l, o], i) => (i ? g.lineTo(X(l), Y(o)) : g.moveTo(X(l), Y(o)))); g.fill(); };
  const rect = (c: string, l: number, o: number, a: number, b: number, t = 0) => { g.save(); g.translate(X(l), Y(o)); g.rotate(t); g.fillStyle = c; g.fillRect((-a / 2) * k, (-b / 2) * k, a * k, b * k); g.restore(); };
  g.fillStyle = '#7f8284';
  g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 1500; i++) { const v = 104 + r() * 48; g.fillStyle = `rgba(${v},${v},${v},0.5)`; g.fillRect(r() * 1024, r() * 1024, 4 + r() * 16, 4); }
  g.fillStyle = '#eeeeea';
  for (let o = -57.6; o < 60; o += 9.6) { g.fillRect(0, Y(o), 1024, 1.6); g.fillRect(0, Y(o) + 3, 1024, 1); }
  for (let l = -88.8; l < 30; l += 9.6) g.fillRect(X(l), 0, 1.2, 1024);
  // lanes and street, lawn
  poly('#54565a', [[-43, 60], [-46, 3], [-54, -7], [-62, -24], [-66, -60], [-82, -60], [-80, 60]]);
  poly('#a8894f', [[-84, 60], [-83, 16], [-94, -46], [-96, -60], [-96, 60]]);
  g.fillStyle = '#d8d8d4';
  for (let i = 0; i < 26; i++) rect('#d0d0cc', -62 - i * 0.25, 56 - i * 4.2, 0.2, 2);
  poly('#4a5230', [[-22, -34], [-29, -24], [-40, -25], [-50, -33], [-55, -44], [-50, -56], [-32, -60], [-14, -58], [-10, -42]]);
  for (let i = 0; i < 260; i++) { g.fillStyle = ['#2c3a1c', '#5c6a34', '#7a6a3a', '#3c4a26'][Math.floor(r() * 4)]; const a = r() * 6.3, q = Math.sqrt(r()) * 17; g.beginPath(); g.arc(X(-33 + Math.sin(a) * q), Y(-44 + Math.cos(a) * q), 4 + r() * 9, 0, 7); g.fill(); }
  rect('#2f5cb0', -16.4, -24.4, 8, 11, -0.62);
  rect('#c8cccc', -17.4, -24, 4, 7.6, -0.62);
  for (const [l, o, a, b, c] of [[-44.6, -5.2, 2.6, 11, '#2a2c30'], [-41.6, 9.8, 2.6, 8.5, '#2a2c30'], [-47, 7.5, 2, 4.6, '#d9682a'], [-46.2, 13, 2, 4.6, '#e8e8e8'], [-45.4, 18.6, 2, 4.6, '#e8e8e8'], [-44.6, 24.2, 2, 4.6, '#d9682a'], [-51.5, -1, 2.6, 11, '#2f66b5'], [-49.6, 16, 2.6, 11, '#3f9a50']] as [number, number, number, number, string][]) rect(c, l, o, a, b);
  rect('#e2588f', -43.4, -10.4, 1, 1.8);
  rect('#e2588f', -43.4, 0.2, 1, 1.8);
  for (let i = 0; i < 46; i++) { const l = -44 + r() * 42, o = -14 + r() * 42; g.fillStyle = '#26272b'; g.beginPath(); g.ellipse(X(l), Y(o), 4 + r() * 5, 2.4, r() * 0.6, 0, 7); g.fill(); }
});

export function mirrorSoffit(q: MirrorSite): THREE.Material {
  setRoof({ foot: q.foot, up: q.up, front: q.front, deep: q.len - 1, side: q.side, y: q.y });
  const m = new THREE.MeshStandardMaterial({ color: 0x8c9294, roughness: 0.2, metalness: 0 });
  const P = Array.from({ length: MAX }, (_, i) => new THREE.Vector3(...(q.posts[i] ?? [9999, 9999, 0.1])));
  const K = Array.from({ length: THINGS }, (_, i) => new THREE.Vector4(...((q.things?.[i]?.slice(0, 3) ?? [9999, 9999, 0.1]) as [number, number, number]), q.things?.[i]?.[4] ?? 0));
  const Kc = Array.from({ length: THINGS }, (_, i) => new THREE.Vector4(...((q.things?.[i]?.slice(5) ?? [0, 0, 0]) as [number, number, number]), q.things?.[i]?.[3] ?? 0));
  const map = squareMap();
  m.addEventListener('dispose', () => map.dispose());
  m.onBeforeCompile = (s) => {
    s.uniforms.uMsK = { value: K };
    s.uniforms.uMsKc = { value: Kc };
    s.uniforms.tMsMap = { value: map };
    s.uniforms.uMsA = { value: new THREE.Vector4(q.foot[0], q.foot[1], q.up[0], q.up[1]) };
    s.uniforms.uMsB = { value: new THREE.Vector4(q.len, q.rise, q.y, q.front) };
    s.uniforms.uMsSide = { value: q.side };
    s.uniforms.uMsP = { value: P };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMsP;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvMsP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', /* glsl */ `#include <common>
varying vec3 vMsP;
uniform vec4 uMsA, uMsB;
uniform float uMsSide;
uniform vec3 uMsP[${MAX}];
uniform vec4 uMsK[${THINGS}], uMsKc[${THINGS}];
uniform sampler2D tMsMap;
float msH(vec2 p) { uvec2 q = uvec2(ivec2(floor(p))) * uvec2(1597334677u, 3812015801u); uint h = (q.x ^ q.y) * 1597334677u; h ^= h >> 15; return float(h & 0xffffu) / 65535.0; }
float msN(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f); return mix(mix(msH(i), msH(i + vec2(1.0, 0.0)), f.x), mix(msH(i + vec2(0.0, 1.0)), msH(i + 1.0), f.x), f.y); }
// the panels' and murals' paints (render/dressing/yongsan.ts), linear
vec3 msHue(float h) { return h < 0.2 ? vec3(0.03, 0.05, 0.3) : h < 0.4 ? vec3(0.65, 0.09, 0.03) : h < 0.55 ? vec3(0.02, 0.3, 0.42) : h < 0.7 ? vec3(0.27, 0.13, 0.48) : h < 0.85 ? vec3(0.75, 0.68, 0.52) : vec3(0.7, 0.3, 0.03); }
// slope of the sheet: long swells, short ripples across them, each sheet hung a little askew
vec2 msSlope(vec2 p, float far) {
  vec2 w = p + 1.3 * vec2(msN(p * 0.55), msN(p * 0.55 + 31.0));
  vec2 g = 0.022 * vec2(cos(dot(w, vec2(1.7, 0.6)) + 1.0), 0.8 * cos(dot(w, vec2(-0.7, 1.9))));
  g += 0.034 * (1.0 - 0.6 * far) * vec2(cos(dot(w, vec2(5.3, 1.1)) + 3.0 * msN(p * 0.9)), 0.45 * cos(dot(w, vec2(2.1, 4.7))));
  g += 0.016 * (1.0 - far) * vec2(cos(dot(w, vec2(12.1, -3.4)) + 4.0 * msN(p * 1.7 + 9.0)), 0.3 * cos(dot(w, vec2(4.0, 13.0))));
  vec2 c = floor(p / vec2(3.0, 1.5));
  return g + 0.02 * (vec2(msH(c), msH(c + 57.0)) - 0.5);
}`)
      .replace('#include <opaque_fragment>', /* glsl */ `{
  // in the canopy's frame: x up the steps, z to the left of the climb
  vec2 kU = uMsA.zw, kV = vec2(-uMsA.w, uMsA.z);
  #define MSF(v) vec3(dot((v).xz, kU), (v).y, dot((v).xz, kV))
  vec3 kP = MSF(vMsP - vec3(uMsA.x, 0.0, uMsA.y)), kD = MSF(vMsP - ktaCam);
  float kFar = clamp((length(kD) - 12.0) / 50.0, 0.0, 1.0);
  vec2 kS = msSlope(kP.xz, kFar);
  vec3 kI = normalize(kD), kN = normalize(vec3(kS.x, -1.0, kS.y)), kR = reflect(kI, kN);
  // light on level ground: from the sky, and the sun where the canopy leaves it
  vec3 kUpV = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz), kSky = ambientLightColor;
  #if NUM_HEMI_LIGHTS > 0
  kSky += getHemisphereLightIrradiance(hemisphereLights[0], kUpV);
  #endif
  #if defined(USE_ENVMAP) && defined(ENVMAP_TYPE_CUBE_UV)
  kSky += getIBLIrradiance(kUpV);
  #endif
  vec3 kSun = vec3(0.0), kL = vec3(0.0, 1.0, 0.0);
  #if NUM_DIR_LIGHTS > 0
  kL = MSF(inverseTransformDirection(directionalLights[0].direction, viewMatrix));
  kSun = directionalLights[0].color * max(kL.y, 0.0);
  #endif
  float len = uMsB.x, rise = uMsB.y, H = uMsB.z, ry = min(kR.y, -0.012);
  // the square, the slope of the steps, or the landing at their head
  float t = kP.y / -ry, hy = 0.0;
  vec3 q = kP + kR * t;
  if (q.x > 0.0) {
    float s = rise / len, t2 = (kP.y - s * kP.x) / (s * kR.x - ry);
    if (t2 > 0.0) { vec3 a = kP + kR * t2; if (a.x > 0.0) { t = t2; q = a; } }
    if (q.x > len) { t = (kP.y - rise) / -ry; q = kP + kR * t; }
    hy = clamp(q.x / len, 0.0, 1.0) * rise;
  }
  float kGrain = msN(q.xz * 2.3);
  vec3 kC;
  if (q.x > 0.0) {
    kC = vec3(0.17, 0.175, 0.18) * (0.9 + 0.2 * kGrain);
    kC *= 1.0 - 0.12 * smoothstep(0.6, 0.75, fract(q.x / 0.84)) * (1.0 - smoothstep(14.0, 30.0, t));
    if (q.x > len) kC = vec3(0.2, 0.19, 0.17);
  } else {
    vec2 u = (q.xz - vec2(${MAP.l.toFixed(1)}, ${MAP.o.toFixed(1)})) / ${MAP.m.toFixed(1)};
    kC = textureLod(tMsMap, clamp(vec2(u.x, 1.0 - u.y), 0.002, 0.998), clamp(log2(t / 14.0), 0.0, 5.0)).rgb * (0.9 + 0.2 * kGrain);
  }
  // planting along the steps' right side
  float kPl = smoothstep(uMsSide - 0.8, uMsSide - 1.6, q.z + 0.8 * (kGrain - 0.5));
  kC = mix(kC, mix(vec3(0.022, 0.034, 0.014), vec3(0.085, 0.088, 0.04), msN(q.xz * 1.9 + kP.y)), kPl * step(-6.0, q.x));
  // what of the sun and the sky gets there
  vec3 kT = q + kL * ((H - hy) / max(kL.y, 0.05));
  float kOut = 1.0 - smoothstep(uMsB.w - 0.5, uMsB.w + 0.5, kT.x) * smoothstep(uMsSide - 0.5, uMsSide + 0.5, kT.z);
  float kOpen = mix(1.0, ${DEEP}, smoothstep(uMsB.w, len - 1.0, q.x) * smoothstep(uMsSide - 3.0, uMsSide + 1.5, q.z));
  vec3 kOutC = kC * RECIPROCAL_PI * (kSky * kOpen + kSun * kOut);
  // the stepped wall beside the steps, its figures as spots of colour
  if (kR.z < -1e-4) {
    float th = (-7.62 - kP.z) / kR.z;
    vec3 h = kP + kR * th;
    float sl = clamp(h.x / len, 0.0, 1.0) * rise, dy = h.y - sl;
    if (th > 0.0 && th < t && h.x > 1.4 && h.x < 26.6 && dy > -0.4 && dy < 1.75 + 0.18 * (fract((h.x - 1.4) / 1.4) - 0.5)) {
      vec2 c = floor(vec2(h.x / 1.7, 0.0)); vec2 e = vec2(fract(h.x / 1.7) - 0.5, (dy - 0.75) / 1.7 + 0.3 * (msH(c) - 0.5));
      vec3 w = vec3(0.5, 0.5, 0.42), hue = msHue(msH(c + 7.0));
      w = mix(w, hue, step(length(e), 0.17) * step(0.35, msH(c + 3.0)));
      kOutC = w * RECIPROCAL_PI * (kSky * 0.5 + kSun * 0.2);
      t = th;
    }
  }
  // the coloured panels under the front edge
  if (kR.x < -1e-4) {
    float th = (-12.0 - kP.x) / kR.x;
    vec3 h = kP + kR * th;
    vec2 e = vec2((6.3 - h.z) / 2.02, (h.y - 7.7) / 1.2);
    if (th > 0.0 && th < t && e.x > -0.5 && e.x < 6.0 && e.y > 0.0 && e.y < 5.0) {
      vec2 c = floor(e), f = abs(fract(e) - 0.5);
      bool frame = max(f.x, f.y * 0.95) > 0.455, held = e.x > 0.0 && e.x < 4.0 && e.y < 4.0;
      vec3 hue = msHue(msH(c + 21.0));
      if (frame || held) { kOutC = (frame ? vec3(0.8) : hue) * RECIPROCAL_PI * kSky * 0.75; t = th; }
    }
  }
  // people, the sculpture: upright, one colour each
  for (int i = 0; i < ${THINGS}; i++) {
    vec2 o = uMsK[i].xy - kP.xz, d = kR.xz;
    float dd = max(dot(d, d), 1e-5), tc = dot(o, d) / dd;
    vec2 n = o - d * tc;
    float e = uMsK[i].z * uMsK[i].z - dot(n, n);
    if (tc > 0.0 && e > 0.0) {
      float th = max(tc - sqrt(e / dd), 0.0), y = kP.y + kR.y * th, y0 = uMsKc[i].w, y1 = uMsK[i].w;
      // (seen from above: into its top where the ray comes in over it)
      if (y > y1) { th = (kP.y - y1) / -ry; vec2 a = kP.xz + d * th - uMsK[i].xy; if (dot(a, a) > uMsK[i].z * uMsK[i].z) continue; y = y1; }
      if (th < t && y >= y0) { t = th; kOutC = uMsKc[i].rgb * RECIPROCAL_PI * (kSky * mix(0.8, 0.3, step(-6.0, uMsK[i].x)) + kSun * 0.1); }
    }
  }
  // round columns, light stone
  for (int i = 0; i < ${MAX}; i++) {
    vec2 o = uMsP[i].xy - kP.xz, d = kR.xz;
    float dd = max(dot(d, d), 1e-5), tc = dot(o, d) / dd;
    vec2 n = o - d * tc;
    float rr = uMsP[i].z, e = rr * rr - dot(n, n);
    if (tc > 0.0 && e > 0.0) {
      float th = tc - sqrt(e / dd);
      if (th < t && th > 0.0) {
        vec2 nn = (kP.xz + d * th - uMsP[i].xy) / rr;
        t = th;
        kOutC = vec3(0.56, 0.56, 0.54) * RECIPROCAL_PI * (kSky * (0.8 + 0.3 * -nn.x) + kSun * 0.5 * max(dot(nn, kL.xz), 0.0) * step(uMsP[i].x, uMsB.w + 14.0));
      }
    }
  }
  // the town: rays that leave almost level meet its glass and walls, then the sky
  float kAz = atan(kR.z, kR.x) * 9.0, kB = msH(vec2(floor(kAz), 3.0)), kF = fract(kAz * (4.0 + 5.0 * kB)), kG = fract(kR.y * 160.0);
  vec3 kTown = mix(vec3(0.12, 0.24, 0.32), vec3(0.6, 0.59, 0.55), step(0.55, kB));
  kTown = kSky * RECIPROCAL_PI * mix(kTown, vec3(0.05, 0.08, 0.11), step(0.3, kF) * step(0.35, kG) * 0.75);
  kOutC = mix(kOutC, kTown, smoothstep(70.0, 130.0, t));
  kOutC = mix(kOutC, kSky * RECIPROCAL_PI * vec3(0.85, 0.93, 1.0), smoothstep(-0.005, 0.05, kR.y));
  // seams between the sheets
  vec2 kE = abs(fract(kP.xz / vec2(3.0, 1.5)) - 0.5) * vec2(3.0, 1.5);
  float kJ = max(smoothstep(1.485, 1.497, kE.x), smoothstep(0.735, 0.747, kE.y)) * (1.0 - kFar);
  outgoingLight = kOutC * vec3(0.56, 0.58, 0.59) * (1.0 - 0.55 * kJ) + totalEmissiveRadiance;
}
#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'mirror-soffit';
  return m;
}
