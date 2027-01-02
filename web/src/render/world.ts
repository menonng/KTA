// Buildings, roads, ground and subway entrances from the Rust core.
// Building facades (windows, shopfronts, colors, lit windows at night) are
// computed in the fragment shader, so the city uses no textures at all.

import { standFor } from './drawskip';
import { afterStart } from './afterstart';
import { groundStandIn, wallStandIn } from './standin';
import { DRESS_ON, WINDOW_DRESS } from './windowdress';
import { Q } from '../settings';
/** Second claddings on part of a wall (FACADE fMatW); `?nofacmix` leaves them out (to compare). */
const FACMIX = typeof location !== 'undefined' && new URLSearchParams(location.search).has('nofacmix') ? 0 : 1;
import { TRACKS, TRACKS_BODY, TRACKS_LIB, TRACKS_NORMAL } from './snowtracks';
import { SURFACE } from './surface';
import { STREET, STREET_LIB, setStreetStyles } from './streetstyle';
import { RIVER, RIVER_LIB } from './riverground';
import { LANE, LANE_LIB, LaneField } from './lanefield';
import { WILD, WILD_LIB } from './wildground';
import * as THREE from 'three';
import type { Game } from '../wasm/kta_wasm.js';
import type { TextureSet } from './textures';
import { FACADE_TABLE } from './facadetable';
import { FACADE_GLASS, FACADE_GLASS_HEAD } from './glassfx';
import { NIGHT_MIX, NIGHT_DECL } from './nightlight';
import { NATURAL_NIGHT, NIGHT_GLOW, SPILL_NATURAL } from './nightlook';
import { PANO_ON } from './skypano';
import { PAD_ON, terrainOn, terrainT } from './terrain';
import { inPoly } from './fronts/data';
import { Pool } from './pool';
import { addWalls, boxOf, dropWalls } from './occlusion';
import { GroundTiles } from './terrainground';
import { RELIEF, reliefHead, reliefKey } from './relief';
import { ROOM_HQ, roomHQHead, roomHQKey } from './interiors-ultra';
import { PILOTI_MASK, PILOTI_HEAD } from './pilotimask';
import { FRONT_MASK, FRONT_HEAD } from './frontmask';
import { OPENINGS, OPENINGS_HEAD } from './openings';

const HASH = /* glsl */ `
// Sine-free hashes (stable for large inputs on all GPUs).
float kH1(float n) { n = fract(n * 0.1031); n *= n + 33.33; n *= n + n; return fract(n); }
float kH2(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
// Integer hashes of a building seed (and a salt, and a bay and storey): exact on every GPU and
// the same as the facade kit's kHs / kHc (render/kit/facade.ts), so the parts it hangs on the
// wall land on the windows, columns and stair bay the shader paints. (The float kH1(seed * x)
// they replace came out differently between GPUs and the CPU for some seeds.)
float kHs(float s, uint salt) {
  highp uint h = uint(s) * 0x9E3779B1u ^ salt * 0x85EBCA77u;
  h ^= h >> 15u; h *= 0x2C1B3C6Du; h ^= h >> 12u; h *= 0x297A2D39u; h ^= h >> 15u;
  return float(h >> 8u) * (1.0 / 16777216.0);
}
float kHc(float s, vec2 c, uint salt) {
  highp uvec2 q = uvec2(c + 1024.0);
  return kHs(s, salt ^ (q.x * 0x27D4EB2Du) ^ (q.y * 0x165667B1u));
}
float kN(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(kH2(i), kH2(i + vec2(1.0, 0.0)), f.x), mix(kH2(i + vec2(0.0, 1.0)), kH2(i + vec2(1.0, 1.0)), f.x), f.y);
}
// Box-filtered periodic pulse: anti-aliased procedural lines without textures.
float kPI(float x, float a, float b) { return floor(x) * (b - a) + clamp(fract(x), a, b) - a; }
float kPulse(float x, float a, float b, float w) {
  w = max(w, 1e-4);
  float v = clamp((kPI(x + 0.5 * w, a, b) - kPI(x - 0.5 * w, a, b)) / w, 0.0, 1.0);
  // A one-pixel box still beats against a pattern near the pixel pitch (moire that crawls as the
  // view moves): from about two pixels per period down, settle on the pattern's mean.
  return mix(v, clamp(b - a, 0.0, 1.0), smoothstep(0.4, 0.9, w));
}
// Box-filtered coverage of the single interval [a, b] by a pixel footprint w centred at x.
float kBand(float x, float a, float b, float w) {
  w = max(w, 1e-4);
  return clamp((min(x + 0.5 * w, b) - max(x - 0.5 * w, a)) / w, 0.0, 1.0);
}
`;


const GROUND_LIB = /* glsl */ `
// Stochastic (hex) tiling: three lookups with random offset and rotation, blended on a triangle
// grid with variance-preserving weights, so a photo texture never shows its repeat.
vec2 kH22(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.103, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
void kHex(float layer, vec2 uv, float rotAmt, out vec3 col, out vec3 nrm) {
  vec2 st = uv * 0.6 * 3.4641016;
  vec2 sk = vec2(st.x, -0.57735027 * st.x + 1.15470054 * st.y);
  vec2 b = floor(sk);
  vec3 t = vec3(fract(sk), 0.0);
  t.z = 1.0 - t.x - t.y;
  float s = step(0.0, -t.z);
  float s2 = 2.0 * s - 1.0;
  vec3 w = vec3(-t.z * s2, s - t.y * s2, s - t.x * s2);
  vec2 v[3];
  v[0] = b + vec2(s, s);
  v[1] = b + vec2(s, 1.0 - s);
  v[2] = b + vec2(1.0 - s, s);
  w = pow(max(w, 0.0), vec3(4.0));
  w /= (w.x + w.y + w.z);
  vec2 dx = dFdx(uv), dy = dFdy(uv);
  vec3 mean = textureLod(tGroundA, vec3(0.5, 0.5, layer), 12.0).rgb;
  vec3 c = vec3(0.0), n = vec3(0.0);
  for (int i = 0; i < 3; i++) {
    vec2 h = kH22(v[i]);
    float a = (h.x * 2.0 - 1.0) * 3.14159 * rotAmt;
    float ca = cos(a), sa = sin(a);
    mat2 R = mat2(ca, sa, -sa, ca);
    vec2 u2 = R * uv + h * 17.0;
    vec3 ci = textureGrad(tGroundA, vec3(u2, layer), R * dx, R * dy).rgb;
    vec3 ni = textureGrad(tGroundN, vec3(u2, layer), R * dx, R * dy).xyz * 2.0 - 1.0;
    ni.xy = vec2(ca * ni.x + sa * ni.y, -sa * ni.x + ca * ni.y); // back into the unrotated frame
    c += w[i] * ci;
    n += w[i] * ni;
  }
  col = max(mean + (c - mean) / sqrt(dot(w, w)), 0.0);
  nrm = vec3(n.xy / sqrt(dot(w, w)), max(n.z, 0.2));
}
// Sparse cracks: the photo's dark cracks are lifted to the surrounding tone except inside a few
// regions (keep = 1), so each crack network is a one-off.
void kCracks(inout vec3 col, inout vec3 nrm, vec3 mean, float keep) {
  float l = dot(col, vec3(0.299, 0.587, 0.114));
  float lm = dot(mean, vec3(0.299, 0.587, 0.114));
  float dark = smoothstep(0.82, 0.55, l / max(lm, 1e-3));
  float k = dark * (1.0 - keep);
  col = mix(col, mean * (0.92 + 0.16 * (l / max(lm, 1e-3))), k);
  nrm = normalize(mix(nrm, vec3(0.0, 0.0, 1.0), k));
}
// Fan-shaped ginkgo leaves and chewing-gum spots on pavements (world xz, density 0..1).
vec4 kLitter(vec2 p, float leafDensity) {
  vec4 o = vec4(0.0);
  vec2 cell = floor(p / 0.11);
  vec2 f = fract(p / 0.11) - 0.5;
  float h = kH2(cell + 7.7);
  if (h < leafDensity) {
    float a = kH2(cell + 3.1) * 6.2832;
    vec2 q = mat2(cos(a), sin(a), -sin(a), cos(a)) * (f + (kH22(cell) - 0.5) * 0.4);
    float r = length(q);
    float ang = atan(q.x, q.y);
    float fan = step(abs(ang), 1.0) * smoothstep(0.34, 0.3, r) * step(0.04, r);
    float notch = smoothstep(0.03, 0.0, abs(ang)) * step(0.18, r);
    float leaf = fan * (1.0 - notch);
    vec3 lc = mix(vec3(0.86, 0.66, 0.12), vec3(0.62, 0.45, 0.12), kH2(cell + 9.3));
    o = vec4(lc, leaf);
  }
  vec2 gc = floor(p / 0.35);
  if (kH2(gc + 1.3) < 0.035) {
    float r = length(fract(p / 0.35) - 0.5 - (kH22(gc + 2.0) - 0.5) * 0.5);
    float g = smoothstep(0.07, 0.05, r);
    if (g > o.a) o = vec4(vec3(0.16, 0.15, 0.14), g * 0.7);
  }
  return o;
}
`;

// Windows by night and day, for every quality level (docs/visual-elements.md W1 to W3). None of it reads
// a texture or loops, and nothing else follows it (the kit and the breaking glass read other hashes).
//
// kLitRoom: is this room's light on, and how strong and what colour. Offices go by the floor (whole
// floors at work, others gone home: the threshold leans to one side a floor, the mean staying near
// the hour's share), one tone of light in most of a building; homes go by the flat (somebody in, then
// most rooms of it lit), each flat with its own lamps.
// kShell: a room without furniture from one box intersection: ceiling with its lamps, back wall with a
// dark band of furniture along its foot, side walls, floor. What low and basic show behind the glass,
// and what high and ultra pass to where the ray-cast rooms get too small to hold still.
// kDrape: what hangs in one window: roller blinds at any height in offices, sheers, curtains to the
// sides, drawn curtains and blinds at home. rgb the cloth, a its cover.
const WINDOWS = /* glsl */ `
// kPaneTone: no two panes of a front stand quite true, so each mirrors a slightly different piece of
// sky, lighter towards its head.
float kPaneTone(float seed, vec2 win, float up, float det) { return mix(1.0, 0.66 + 0.6 * kHc(seed, win, 919u) + 0.22 * (up - 0.5), det); }
vec4 kLitRoom(float seed, float storey, float unit, float room, float occ, bool office) {
  float hr = kHc(seed, vec2(room, storey), 901u), hc = kHc(seed, vec2(office ? 0.0 : unit, office ? 0.0 : storey), 903u);
  float on;
  if (office) {
    on = step(hr, clamp(occ + (kHc(seed, vec2(0.0, storey), 905u) - 0.5) * min(1.5, 5.0 * occ * (1.4 - occ)), 0.03, 0.97));
    if (kHc(seed, vec2(room, storey), 907u) > 0.86) hc = fract(hc + 0.4);
  } else on = step(kHc(seed, vec2(unit, storey), 909u), pow(occ, 0.6)) * step(hr, pow(occ, 0.4));
  vec3 c = office ? (hc < 0.42 ? vec3(0.88, 0.96, 1.04) : hc < 0.76 ? vec3(1.0, 0.92, 0.78) : vec3(1.05, 0.8, 0.54))
                  : (hc < 0.4 ? vec3(0.88, 0.96, 1.04) : hc < 0.62 ? vec3(1.0, 0.88, 0.7) : hc < 0.88 ? vec3(1.08, 0.72, 0.42) : vec3(1.1, 0.6, 0.3));
  float b = kHc(seed, vec2(room, storey), 911u);
  return vec4(c * (office ? 0.72 + 0.5 * b : 0.5 + 0.85 * b * b), on);
}
vec3 kShell(vec2 cell, vec3 r, vec3 size, float seed, bool office, float det) {
  vec3 p = vec3(cell * size.xy, 0.0);
  vec3 q = vec3(r.x + (r.x < 0.0 ? -1e-3 : 1e-3), r.y + (r.y < 0.0 ? -1e-3 : 1e-3), max(r.z, 0.08));
  float tx = ((q.x > 0.0 ? size.x : 0.0) - p.x) / q.x, ty = ((q.y > 0.0 ? size.y : 0.0) - p.y) / q.y, tz = size.z / q.z;
  float t = min(min(tx, ty), tz);
  vec3 h = p + q * t;
  float w = kH1(seed * 3.1);
  vec3 wall = office ? mix(vec3(0.74, 0.76, 0.78), vec3(0.8, 0.76, 0.7), w) : w < 0.4 ? vec3(0.84, 0.8, 0.72) : w < 0.75 ? vec3(0.82, 0.83, 0.82) : vec3(0.72, 0.62, 0.52);
  vec3 c;
  if (t == tz) {
    float u = floor(h.x / (office ? 1.3 : 0.8));
    float top = (office ? 1.15 : 0.45) + (office ? 0.35 : 1.5) * kH2(vec2(u, seed)) * step(0.45, kH2(vec2(u + 3.0, seed)));
    c = mix(wall, mix(vec3(0.16, 0.15, 0.15), vec3(0.42, 0.33, 0.25), kH2(vec2(u + 7.0, seed))), smoothstep(top + 0.06, top - 0.06, h.y) * mix(0.55, 0.9, det));
  } else if (t == ty) {
    c = q.y < 0.0 ? (office ? vec3(0.36, 0.36, 0.37) : vec3(0.42, 0.31, 0.22)) : vec3(0.86);
    if (q.y > 0.0) {
      float lamp = office ? step(abs(fract(h.z / 2.2) - 0.45), 0.09) * step(abs(fract(h.x / 1.9) - 0.5), 0.34) : 1.0 - smoothstep(0.3, 0.42, length(h.xz - size.xz * vec2(0.5, 0.45)));
      c += (office ? 1.9 : 2.2) * mix(office ? 0.12 : 0.05, lamp, det);
    }
  } else c = wall * 0.78;
  return c * mix(1.0, 0.66, h.z / size.z);
}
// (by lamplight, inside an exposure that the street sets: the lamps and what stands under them, the
// corners and furniture dark; a room of even light burns out to a white square)
vec3 kLamplit(vec3 room) { return min(room * dot(room, vec3(0.3, 0.59, 0.11)) * 1.4, vec3(2.4)); }
vec4 kDrape(vec2 w, float wide, float seed, vec2 win, bool office, vec2 px, float det) {
  float k = kHc(seed, win, 913u), v = kHc(seed, win, 915u);
  if (office) {
    float drop = k < 0.4 ? 0.0 : k < 0.9 ? 0.12 + 0.6 * v : 1.0;
    // (the blinds of one building are bought together: a tone or two)
    vec3 c = mix(vec3(0.72, 0.71, 0.68), vec3(0.52, 0.54, 0.56), step(0.5, fract(kHs(seed, 917u) + 0.2 * step(0.85, v))));
    return vec4(c * (1.0 - 0.12 * det * step(0.5, fract(w.y * 26.0))), smoothstep(1.0 - drop - px.y, 1.0 - drop + px.y + 1e-4, w.y) * step(0.01, drop));
  }
  float fold = 1.0 - det * 0.16 * (0.5 + 0.5 * sin(w.x * wide * 38.0 + 2.0 * sin(w.x * 7.0 + v * 30.0)));
  vec3 cloth = v < 0.45 ? vec3(0.8, 0.78, 0.73) : v < 0.62 ? vec3(0.62, 0.52, 0.42) : v < 0.76 ? vec3(0.5, 0.55, 0.6) : v < 0.88 ? vec3(0.66, 0.5, 0.46) : vec3(0.38, 0.42, 0.36);
  if (k < 0.3) return vec4(0.0);
  if (k < 0.55) return vec4(vec3(0.84, 0.83, 0.8) * fold, 0.78); // a sheer
  float e = 0.14 + 0.22 * fract(v * 7.0);
  if (k < 0.78) return vec4(cloth * fold, 1.0 - smoothstep(e - px.x, e + px.x + 1e-4, k < 0.7 ? min(w.x, 1.0 - w.x) : w.x)); // parted
  if (k < 0.9) return vec4(cloth * fold, 1.0); // drawn
  float drop = 0.25 + 0.7 * v;
  return vec4(vec3(0.76, 0.73, 0.66) * (1.0 - 0.12 * det * step(0.5, fract(w.y * 20.0))), smoothstep(1.0 - drop - px.y, 1.0 - drop + px.y + 1e-4, w.y));
}
`;

// Interior mapping: ray-cast into a box room behind each window (GTA V style), with a few
// solid furniture boxes inside so a room has a middle ground, not just painted walls.
// p in room meters (x across, y up, z=0 at glass), r ray in facade space (z into room).
// kind: 0 home, 1 office floor, 2 shop. Shops pick a layout from the seed: convenience /
// retail aisles, cafe / restaurant tables, clothing racks, salon / clinic chairs.
const INTERIOR = /* glsl */ `
float kBox(vec3 p, vec3 rr, vec3 bmin, vec3 bmax, out vec3 n) {
  vec3 inv = 1.0 / rr;
  vec3 t0 = (bmin - p) * inv, t1 = (bmax - p) * inv;
  vec3 tn3 = min(t0, t1), tf3 = max(t0, t1);
  float tn = max(max(tn3.x, tn3.y), tn3.z);
  float tf = min(min(tf3.x, tf3.y), tf3.z);
  if (tn > tf || tn < 0.0) return 1e5;
  n = (tn == tn3.x ? vec3(-sign(rr.x), 0.0, 0.0) : tn == tn3.y ? vec3(0.0, -sign(rr.y), 0.0) : vec3(0.0, 0.0, -sign(rr.z)));
  return tn;
}
// Nearest furniture hit: t, id (which piece, sets the colour), normal.
vec3 kCloth(float u) { return u < 0.22 ? vec3(0.12, 0.13, 0.15) : u < 0.4 ? vec3(0.62, 0.16, 0.18) : u < 0.58 ? vec3(0.16, 0.22, 0.38) : u < 0.76 ? vec3(0.82, 0.78, 0.7) : u < 0.88 ? vec3(0.45, 0.5, 0.34) : vec3(0.55, 0.42, 0.3); }
#define KB(mn, mx, ID) { vec3 nn; float tb = kBox(p, rr, mn, mx, nn); if (tb < ft) { ft = tb; fid = ID; fn = nn; } }

// Shop interior chosen from the shop's sign (setShopPlans): -1 = none (seeded pick).
float kPlan = -1.0;
uniform float uKtaFolk;
vec3 kRoom(vec2 cell, vec3 r, vec3 size, float seed, float kind, out float back) {
#if KTA_INTERIOR >= 1
  if (uRoomHQ > 0.5) return kRoomHQ(cell, r, size, seed, kind, kPlan, back); // 최상: baked rooms (render/interiors-ultra.ts)
#endif
  vec3 p = vec3(cell.x * size.x, cell.y * size.y, 0.0);
  r.z = max(r.z, 0.08);
  float shop = step(1.5, kind);
  float tx = r.x > 0.0 ? (size.x - p.x) / r.x : (r.x < 0.0 ? -p.x / r.x : 1e5);
  float ty = r.y > 0.0 ? (size.y - p.y) / r.y : (r.y < 0.0 ? -p.y / r.y : 1e5);
  float tz = size.z / r.z;
  float t = min(min(tx, ty), tz);
  vec3 h = p + r * t;
  float hw = kH1(seed * 3.1);
  // Shop plan: 0 retail, 1 cafe / restaurant, 2 clothing, 3 salon / clinic, 4 PC방.
  float plan = kPlan >= 0.0 ? kPlan : floor(kH1(seed * 6.3) * 4.0);
  vec3 wallC = shop > 0.5 && plan > 3.5 ? vec3(0.16, 0.16, 0.2) : shop > 0.5 ? (hw < 0.4 ? vec3(0.85, 0.85, 0.83) : hw < 0.7 ? vec3(0.55, 0.42, 0.32) : vec3(0.3, 0.32, 0.35)) : (hw < 0.33 ? vec3(0.86, 0.82, 0.74) : hw < 0.66 ? vec3(0.78, 0.84, 0.88) : vec3(0.9, 0.86, 0.8));
  vec3 c;
  back = 0.0;
  if (t == tz) {
    back = 1.0;
    c = wallC;
    float fx = h.x / size.x;
    if (shop > 0.5) {
      // Shelves with goods on the back wall.
      float sy = fract(h.y / 0.45);
      float g = kH2(floor(vec2(h.x / 0.22, h.y / 0.45)) + seed);
      vec3 goods = g < 0.25 ? vec3(0.85, 0.25, 0.2) : g < 0.5 ? vec3(0.95, 0.8, 0.3) : g < 0.75 ? vec3(0.2, 0.45, 0.8) : vec3(0.9, 0.9, 0.88);
      // Retail: shelves of goods. Cafe / restaurant: a lit menu board over the counter.
      // Clothing: a rail of hanging clothes. Salon: a row of mirrors. PC방: a neon strip.
      float shelfOn = plan < 0.5 ? 1.0 : 0.0;
      c = mix(c, goods * (0.6 + 0.4 * kH1(g * 9.0)), shelfOn * step(0.22, sy) * step(h.y, 2.0) * 0.9);
      c = mix(c, vec3(0.45), shelfOn * step(sy, 0.08) * step(h.y, 2.05));
      if (plan > 0.5 && plan < 1.5) {
        float board = step(abs(fx - 0.5), 0.3) * step(abs(h.y - 1.85), 0.3);
        c = mix(c, mix(vec3(0.12, 0.11, 0.1), vec3(0.95, 0.9, 0.78), step(0.7, fract(h.y / 0.12)) * step(0.15, fract(h.x / 0.5))), board);
      } else if (plan > 1.5 && plan < 2.5) {
        c = mix(c, kCloth(kH1(floor(h.x / 0.1) + seed)) * mix(1.0, 0.7, step(0.5, fract(h.x / 0.1))), step(0.7, h.y) * step(h.y, 1.6));
      } else if (plan > 2.5 && plan < 3.5) {
        c = mix(c, vec3(0.7, 0.76, 0.8), step(abs(fract(h.x / 1.3) - 0.5), 0.3) * step(abs(h.y - 1.35), 0.45));
      } else if (plan > 3.5) {
        c = mix(c, vec3(0.6, 0.3, 1.6), step(abs(h.y - 2.0), 0.03));
      }
    } else {
      float fpos = 0.25 + 0.5 * kH1(seed * 5.7);
      if (h.y > 1.25 && h.y < 1.85 && abs(fx - (1.0 - fpos)) < 0.12 && kH1(seed * 2.9) > 0.45) c = vec3(0.32, 0.26, 0.2); // frame / shelf
      if (kind > 0.5 && h.y > 0.9 && h.y < 1.9 && abs(fx - 0.5) < 0.18) c = vec3(0.9, 0.92, 0.94); // whiteboard
      // Door to the rest of the flat.
      if (kind < 0.5 && abs(fx - (fpos < 0.5 ? 0.88 : 0.12)) < 0.07 && h.y < 2.05) c = mix(vec3(0.55, 0.42, 0.3), vec3(0.85, 0.83, 0.8), step(0.5, kH1(seed * 8.3)));
    }
  } else if (t == ty) {
    c = r.y < 0.0 ? (shop > 0.5 ? mix(vec3(0.5, 0.48, 0.45), vec3(0.32, 0.24, 0.18), step(0.5, hw)) : vec3(0.42, 0.3, 0.2)) : vec3(0.95);
    if (r.y < 0.0) {
      // Floor: tiles in shops and offices, boards at home, a rug in some living rooms.
      vec2 fq = h.xz / (kind > 0.5 ? 0.6 : 0.18);
      float seam = max(step(fract(fq.x), 0.04), kind > 0.5 ? step(fract(fq.y), 0.04) : 0.0);
      c *= 1.0 - 0.18 * seam;
      if (kind < 0.5 && kH1(seed * 6.1) > 0.5 && abs(h.x / size.x - 0.5) < 0.25 && abs(h.z - size.z * 0.5) < 0.9) c = mix(vec3(0.62, 0.3, 0.28), vec3(0.3, 0.38, 0.5), kH1(seed * 2.2));
    } else {
      // Ceiling lights: one pendant / disc at home, rows of strip lights in shops and offices.
      float lamp = kind > 0.5 ? step(abs(fract(h.z / 2.4) - 0.5), 0.06) * step(abs(fract(h.x / 2.0) - 0.5), 0.28) : smoothstep(0.35, 0.0, length(vec2(h.x / size.x - 0.5, h.z / size.z - 0.5)));
      c += vec3(1.6, 1.5, 1.3) * lamp * 0.6;
    }
  } else {
    c = wallC * 0.82;
    if (shop > 0.5 && plan < 0.5) c = mix(c, vec3(0.7, 0.6, 0.4), step(0.3, fract(h.y / 0.45)) * step(h.y, 2.0) * 0.5);
    // Salon mirrors in front of the chairs (left wall); clothes along the walls of a clothing shop.
    if (shop > 0.5 && plan > 2.5 && plan < 3.5 && h.x < 0.1 && abs(fract((h.z - 2.4) / 1.3 + 0.5) - 0.5) < 0.3 && abs(h.y - 1.4) < 0.4) c = vec3(0.72, 0.78, 0.82);
    if (shop > 0.5 && plan > 1.5 && plan < 2.5 && h.y > 0.7 && h.y < 1.6) c = kCloth(kH1(floor(h.z / 0.1) + seed)) * 0.85;
    if (shop > 0.5 && plan > 3.5) c = mix(c, vec3(0.6, 0.3, 1.6), step(abs(h.y - 2.0), 0.03));
    // Side-wall details: a TV or a framed picture at home, an air conditioner up high.
    float wz = h.z / size.z;
    if (kind < 0.5 && abs(wz - 0.55) < 0.14 && abs(h.y - 1.25) < 0.3 && kH1(seed * 9.1) > 0.4) c = vec3(0.05, 0.06, 0.07);
    if (abs(wz - 0.3) < 0.08 && abs(h.y - (size.y - 0.4)) < 0.14 && kH1(seed * 4.9) > 0.5) c = vec3(0.92);
  }
  c *= mix(1.0, 0.6, h.z / size.z);

  // ---- furniture boxes (only where they matter: in front of the room hit)
  vec3 rr = vec3(abs(r.x) < 1e-4 ? 1e-4 : r.x, abs(r.y) < 1e-4 ? 1e-4 : r.y, r.z);
  float ft = t;
  float fid = -1.0;
  vec3 fn = vec3(0.0);
  float W = size.x, D = size.z;
  float s1 = kH1(seed * 6.3), s2 = kH1(seed * 2.7), s3 = kH1(seed * 8.9);
  if (shop > 0.5) {
    if (plan < 1.0) {
      // Convenience store / retail: aisles running back from the window, counter by the door.
      KB(vec3(W * 0.28 - 0.3, 0.0, 2.2), vec3(W * 0.28 + 0.3, 1.45, D - 1.3), 1.0);
      KB(vec3(W * 0.62 - 0.3, 0.0, 2.2), vec3(W * 0.62 + 0.3, 1.45, D - 1.3), 1.0);
      KB(vec3(0.0, 0.0, 0.9), vec3(1.3, 1.0, 1.5), 2.0);
      KB(vec3(0.35, 1.0, 1.05), vec3(0.7, 1.3, 1.3), 6.0);
    } else if (plan < 2.0) {
      // Cafe / restaurant: tables with chairs, a counter at the back, pendant lamps.
      for (int i = 0; i < 3; i++) {
        float fi = float(i);
        vec2 tc = vec2(W * (0.2 + 0.3 * fi) + (kH1(seed + fi) - 0.5) * 0.4, 1.6 + 1.6 * kH1(seed * 1.7 + fi));
        KB(vec3(tc.x - 0.38, 0.72, tc.y - 0.38), vec3(tc.x + 0.38, 0.77, tc.y + 0.38), 3.0);
        KB(vec3(tc.x - 0.05, 0.0, tc.y - 0.05), vec3(tc.x + 0.05, 0.72, tc.y + 0.05), 4.0);
        KB(vec3(tc.x - 0.2, 0.0, tc.y + 0.45), vec3(tc.x + 0.2, 0.46, tc.y + 0.85), 5.0);
        KB(vec3(tc.x - 0.2, 0.46, tc.y + 0.8), vec3(tc.x + 0.2, 0.95, tc.y + 0.86), 5.0);
        KB(vec3(tc.x - 0.12, size.y - 0.55, tc.y - 0.12), vec3(tc.x + 0.12, size.y - 0.4, tc.y + 0.12), 7.0);
      }
      KB(vec3(W * 0.15, 0.0, D - 1.6), vec3(W * 0.85, 1.05, D - 1.0), 2.0);
    } else if (plan < 3.0) {
      // Clothing: two racks of hanging clothes and a mannequin in the window.
      KB(vec3(W * 0.12, 0.6, 2.4), vec3(W * 0.45, 1.5, 2.9), 8.0);
      KB(vec3(W * 0.55, 0.6, 3.6), vec3(W * 0.88, 1.5, 4.1), 8.0);
      KB(vec3(W * 0.7 - 0.2, 0.0, 0.7), vec3(W * 0.7 + 0.2, 1.45, 0.95), 9.0);
      KB(vec3(W * 0.7 - 0.11, 1.45, 0.73), vec3(W * 0.7 + 0.11, 1.7, 0.93), 10.0);
    } else if (plan > 3.5) {
      // PC방: rows of desks with monitors facing the back wall, gaming chairs, a counter.
      for (int i = 0; i < 2; i++) {
        float z = 2.3 + float(i) * 2.2;
        KB(vec3(W * 0.1, 0.72, z), vec3(W * 0.9, 0.76, z + 0.7), 3.0);
        KB(vec3(W * 0.1, 0.0, z + 0.62), vec3(W * 0.9, 0.72, z + 0.7), 4.0);
        KB(vec3(W * 0.1, 0.76, z + 0.5), vec3(W * 0.9, 1.15, z + 0.58), 12.0);
        KB(vec3(W * 0.1, 0.0, z - 0.65), vec3(W * 0.9, 1.25, z - 0.2), 13.0);
      }
      KB(vec3(0.0, 0.0, 0.8), vec3(1.4, 1.05, 1.4), 2.0);
    } else {
      // Salon / clinic: a reception desk and chairs facing mirrors on the side wall.
      KB(vec3(W * 0.55, 0.0, 1.0), vec3(W * 0.95, 1.05, 1.6), 2.0);
      for (int i = 0; i < 3; i++) {
        float z = 2.4 + float(i) * 1.3;
        KB(vec3(0.5, 0.0, z - 0.28), vec3(1.05, 0.95, z + 0.28), 11.0);
      }
    }
  } else if (kind > 0.5) {
    // Office floor: rows of desks with monitors, office chairs behind them.
    for (int i = 0; i < 3; i++) {
      float z = 2.0 + float(i) * 2.4;
      KB(vec3(W * 0.08, 0.72, z), vec3(W * 0.92, 0.76, z + 0.8), 3.0);
      KB(vec3(W * 0.08, 0.0, z + 0.7), vec3(W * 0.92, 0.72, z + 0.76), 4.0);
      KB(vec3(W * 0.08, 0.76, z + 0.74), vec3(W * 0.92, 1.18, z + 0.8), 12.0);
      KB(vec3(W * 0.08, 0.0, z - 0.6), vec3(W * 0.92, 1.0, z - 0.2), 13.0);
    }
  } else {
    // Home: sofa or bed along the back, a low table, a wardrobe or fridge on a side wall.
    float fpos = 0.25 + 0.5 * kH1(seed * 5.7);
    float cx = W * fpos;
    if (s2 < 0.55) {
      KB(vec3(cx - 0.95, 0.0, D - 0.95), vec3(cx + 0.95, 0.45, D - 0.05), 14.0);
      KB(vec3(cx - 0.95, 0.45, D - 0.3), vec3(cx + 0.95, 0.85, D - 0.05), 14.0);
      KB(vec3(cx - 0.45, 0.0, D - 2.0), vec3(cx + 0.45, 0.42, D - 1.45), 3.0);
    } else {
      KB(vec3(cx - 0.75, 0.0, D - 2.1), vec3(cx + 0.75, 0.5, D - 0.05), 15.0);
      KB(vec3(cx - 0.75, 0.0, D - 0.15), vec3(cx + 0.75, 0.95, D - 0.05), 16.0);
    }
    float wx = fpos < 0.5 ? W - 0.6 : 0.0;
    if (s3 > 0.35) KB(vec3(wx, 0.0, D * 0.35), vec3(wx + 0.6, 1.95, D * 0.35 + 1.0), 16.0);
  }
  // Nobody stands in the rooms (uKtaFolk is always 0). The shape and its two colours below stay in the program all the same: the
  // deployment that took them out was the first to lose the graphics card on a real one under Direct3D, at the qualities that draw
  // rooms only (2027-01-02, found by trying the deployments one after another); whether this program was why is being tried.
  if (kH1(seed * 12.7) < uKtaFolk) {
    float px = W * (0.2 + 0.6 * kH1(seed * 13.3)), pz = 1.3 + (D - 2.5) * kH1(seed * 14.1);
    KB(vec3(px - 0.22, 0.0, pz - 0.13), vec3(px + 0.22, 1.42, pz + 0.13), 17.0);
    KB(vec3(px - 0.1, 1.42, pz - 0.1), vec3(px + 0.1, 1.66, pz + 0.1), 18.0);
  }
  if (fid >= 0.0) {
    vec3 q = p + rr * ft;
    float g = kH2(floor(vec2(q.z / 0.22 + q.x * 3.0, q.y / 0.36)) + seed);
    vec3 goods = g < 0.25 ? vec3(0.85, 0.25, 0.2) : g < 0.5 ? vec3(0.95, 0.8, 0.3) : g < 0.75 ? vec3(0.2, 0.45, 0.8) : vec3(0.92, 0.92, 0.9);
    vec3 fc =
      fid < 1.5 ? (fn.y > 0.5 ? vec3(0.5) : mix(vec3(0.42), goods, step(0.2, fract(q.y / 0.36)) * step(q.y, 1.4))) :  // shelf gondola
      fid < 2.5 ? mix(vec3(0.72, 0.7, 0.66), vec3(0.42, 0.3, 0.22), step(0.5, s2)) :                                   // counter / desk
      fid < 3.5 ? mix(vec3(0.62, 0.48, 0.34), vec3(0.85, 0.85, 0.82), step(0.6, s3)) :                                  // table top
      fid < 4.5 ? vec3(0.22) :                                                                                          // legs / panels
      fid < 5.5 ? mix(vec3(0.3, 0.22, 0.16), vec3(0.75, 0.74, 0.7), step(0.5, s3)) :                                    // chair
      fid < 6.5 ? vec3(0.12) :                                                                                          // till
      fid < 7.5 ? vec3(2.2, 1.9, 1.4) :                                                                                 // pendant lamp
      fid < 8.5 ? mix(vec3(0.15), kCloth(kH1(floor(q.x / 0.09) + seed)), step(q.y, 1.46)) : // clothes
      fid < 9.5 ? vec3(0.85, 0.82, 0.78) * mix(1.0, 0.4, step(q.y, 0.85)) :                                            // mannequin
      fid < 10.5 ? vec3(0.88, 0.84, 0.78) :
      fid < 11.5 ? vec3(0.12, 0.12, 0.13) :                                                                             // salon chair
      fid < 12.5 ? (fn.z < -0.5 ? mix(vec3(0.1), vec3(0.35, 0.5, 0.7), step(0.15, fract(q.x / 0.75)) * step(0.85, q.y)) : vec3(0.1)) : // monitors
      fid < 13.5 ? vec3(0.16, 0.17, 0.2) :                                                                              // office chairs
      fid < 14.5 ? mix(vec3(0.45, 0.47, 0.5), vec3(0.55, 0.4, 0.3), step(0.5, kH1(seed * 7.7))) :                       // sofa
      fid < 15.5 ? (q.y > 0.42 ? vec3(0.92, 0.9, 0.86) : vec3(0.5, 0.38, 0.28)) :                                       // bed
      fid < 16.5 ? mix(vec3(0.82, 0.8, 0.76), vec3(0.55, 0.42, 0.3), step(0.5, s1)) :                                  // headboard / wardrobe
      fid < 17.5 ? mix(vec3(0.15, 0.16, 0.2), vec3(0.6, 0.55, 0.48), step(0.6, kH1(seed * 15.7))) * mix(1.0, 0.55, step(q.y, 0.8)) : // person
      vec3(0.08, 0.06, 0.05);                                                                                           // head (hair)
    if (fid > 6.5 && fid < 7.5) return fc;
    float sh = fn.y > 0.5 ? 1.0 : abs(fn.x) > 0.5 ? 0.72 : 0.86;
    c = fc * 0.95 * sh * mix(1.0, 0.6, q.z / size.z);
    back = 0.0;
  }
  return c;
}
`;

const FACADE = /* glsl */ `
float fU = vFacade.x * 0.01;
float fV = vFacade.y * 0.01;
float fSeed = floor(vFacadeId.x + 0.5);
// District of the building (kta_core::mesh::zone), carried in the top bits of the seed:
// 0 housing, 1 housing with shops, 2 shopping street, 3 offices, 4 workshops and markets, 5 public,
// 6 school buildings, 7 university campus.
float fZone = floor(fSeed / 8192.0);
#if KTA_INTERIOR >= 1
kIMpp = min(fwidth(fU), fwidth(fV)); // 최상 baked rooms (render/interiors-ultra.ts)
#endif
float fKf = floor(vFacadeId.y + 0.5);
float fKind = mod(fKf, 16.0);
float fShopE = step(7.5, fKind); // street-facing shop-front wall
fKind = mod(fKind, 8.0);
float fRoof = mod(floor(fKf / 16.0), 2.0);
float fH = floor(fKf / 32.0) * 0.5;
// Facade type (kta_core::facade), bits 8-12 of the seed: cladding material (0 render, 1 red
// brick, 2 dark / buff brick, 3 facade tile, 4 mosaic tile, 5 concrete, 6 metal panel, 7 granite)
// and window layout (0 punched, 1 ribbon, 2 vertical fins, 3 curtain wall: then the material
// bits pick the glass tint).
float fType = mod(floor(fSeed / 256.0), 32.0);
// Buildings surveyed one by one (render/facadetable.ts): a raster of table rows over the map,
// looked up just inside the wall; a row overrides the type, colours, bays and storeys.
vec4 fP0 = vec4(0.0), fP1 = vec4(0.0), fP2 = vec4(0.0), fP3 = vec4(0.0), fP4 = vec4(0.0);
if (uFacRect.w > 0.0) {
  // (1 m cells in 64 m pages, 16 pages across; the texture's first rows list the pages)
  ivec2 tq = ivec2(floor(vWP.xz - normalize(vWN).xz * 0.7 - uFacRect.xy)), tp = tq >> 6;
  int tn = int(uFacRect.w);
  if (tq.x >= 0 && tq.y >= 0 && tp.x < tn && tp.y < tn) {
    int ti = (tp.y * tn + tp.x) * 2;
    ivec2 ta = ivec2(ti & 1023, ti >> 10);
    int pg = int(texelFetch(uFacIdx, ta, 0).r * 255.0 + 0.5) + 256 * int(texelFetch(uFacIdx, ta + ivec2(1, 0), 0).r * 255.0 + 0.5) - 1;
    int row = pg < 0 ? 0 : int(texelFetch(uFacIdx, ivec2((pg & 15) << 6, ((pg >> 4) << 6) + int(uFacRect.z)) + (tq & 63), 0).r * 255.0 + 0.5);
    if (row > 0) {
      fP0 = texelFetch(uFacPar, ivec2(0, row), 0);
      fP1 = texelFetch(uFacPar, ivec2(1, row), 0);
      fP2 = texelFetch(uFacPar, ivec2(2, row), 0);
      fP3 = texelFetch(uFacPar, ivec2(3, row), 0);
      fP4 = texelFetch(uFacPar, ivec2(4, row), 0);
      fType = floor(fP0.r * 255.0 + 0.5);
    }
  }
}
float fTab = step(0.5, fP0.a);
float fMat = mod(fType, 8.0);
float fFen = floor(fType / 8.0);
// The storeys: the height of the ground floor and of each floor over it, from the core
// (kta_core::storey: as many as the register counts; the kit, the glass and the signs read the
// same two numbers). fOff: how far the upper floors stand over j * floorH.
// The same two numbers carry what stands on the ground floor of a wall with no shop front
// (kta_core::groundfloor pack): fGfC 0 nothing, 1 a side wall, 2 a street wall, 3 the wall with the
// entrance; fGfK the entrance's bay (modulo 32); fGfG 1 / 2 a garage shutter two bays up / down,
// 3 a lobby front.
highp uint fGfA = uint(vFacadeId.z + 0.5), fGfB = uint(vFacadeId.w + 0.5);
float floorH = float(fGfB & 8191u) * 0.001;
float fGr = float(fGfA & 1023u) * 0.01;
float fGfC = float((fGfA >> 15u) | ((fGfB >> 13u) & 1u) << 1u);
float fGfK = float((fGfA >> 10u) & 31u);
float fGfG = float(fGfB >> 14u);
float colW = 2.2 + kHs(fSeed, 21u) * 1.8;
// Vertical fins and ribbon mullions stand closer than the bays of punched windows.
if (fFen > 1.5 && fFen < 2.5) colW = 1.25 + kHs(fSeed, 21u) * 0.75;
else if (fFen > 0.5 && fFen < 1.5) colW = 1.3 + kHs(fSeed, 21u) * 0.6;
// Schools: classrooms in regular bays. Campus halls (lecture rooms, studios): wider bays.
if (fZone > 6.5) { colW = 2.8 + kHs(fSeed, 21u) * 1.4; }
else if (fZone > 5.5) { colW = 3.0 + kHs(fSeed, 21u) * 0.5; }
// A public building (office of state, court, police, station, hospital, museum ..) with punched
// windows: the wide bays of offices, in one of four forms (kta_core::realuse::form, the kit's
// look().form): 0 wide windows, 1 near-continuous between thin piers, 2 glazed strips up the wall, 3 large
// blank slabs with a tall window here and there.
bool fPub = fTab < 0.5 && fZone > 4.5 && fZone < 5.5 && fFen < 0.5 && fKind != 5.0;
float fForm = fPub ? floor(kHs(fSeed, 837u) * 4.0) : 0.0;
if (fPub) colW = 2.8 + kHs(fSeed, 21u) * 0.9;
// Apartment blocks (kta_core::complex): the era rides in the
// top two bits of the seed's low byte (0 1970s-80s slab, 1 1990s-2000s, 2 2010s tower, 3 corridor
// access), the same for every block of a complex. Bit 3 of the kind marks a gable end (fAptGab).
float fEra = floor(mod(fSeed, 256.0) / 64.0);
float fAptGab = fKind == 5.0 ? fShopE : 0.0;
if (fKind == 5.0) {
  colW = fEra < 0.5 ? 3.3 + 0.5 * kHs(fSeed, 21u) : fEra < 1.5 ? 2.9 + 0.5 * kHs(fSeed, 21u) : fEra < 2.5 ? 2.6 + 0.4 * kHs(fSeed, 21u) : 3.0;
}
// A house or villa: the windows of its flats, not an office's rows (kta_core::storey::home, the
// kit's look().home); the other people's homes behind the glass follow (interiors-ultra.ts).
bool fHome = fTab < 0.5 && fFen < 0.5 && fH <= 20.0 && (fKind == 1.0 ? fZone < 4.5 : fKind == 0.0 && fZone < 1.5);
if (fHome) colW = 2.7 + kHs(fSeed, 21u) * 0.7;
#if KTA_INTERIOR >= 1
kIZone = fHome ? min(fZone, 1.0) : fZone;
#endif
if (fP2.r > 0.0) colW = fP2.r * 25.5;
if (fP2.g > 0.0) { floorH = fP2.g * 12.75; fGr = floorH; }
float fOff = fGr - floorH;
// The stretch of wall (kta_core::massing part): 0 the building's own windows, 1 blank panels, 2 a
// stair hall behind a strip of glass, 3 a side wall with a few small windows, 4 curtain wall, 5 bare,
// 6 curtain wall behind horizontal blades; its glass tint or cladding (fPtT), its ends along the
// wall (fSeg, both 0: a whole wall of one kind) and the height the wall ends at (fTop).
float fPt = mod(vPart.x, 16.0), fPtT = floor(vPart.x / 16.0);
vec2 fSeg = vPart.yz * 0.01;
float fTop = vPart.w > 0.0 ? vPart.w * 0.01 : fH;
float fFenB = fFen; // (the lobby storeys go by the building's own windows)
bool fTabB = fTab > 0.5;
float fSmall = 0.0;
if (fRoof < 0.5 && fPt > 0.5) {
  if (fPt > 1.5 && fPt < 2.5 || fPt > 3.5 && fPt < 4.5 || fPt > 5.5) {
    fFen = 3.0; fMat = mod(fPtT, 8.0); fTab = 0.0; fHome = false;
  } else {
    // (blank and side walls: the building's cladding, or a cheaper one of their own)
    if (fPtT > 0.5) { fMat = fPtT - 1.0; fTab = 0.0; }
    fFen = 0.0; fHome = false; fPub = false; fForm = 0.0;
    fSmall = 1.0;
    float sw = fSeg.y - fSeg.x;
    colW = sw / max(1.0, floor(sw / 2.4 + 0.4));
  }
}
vec2 gp = vec2((fU - (fSmall > 0.5 ? fSeg.x : 0.0)) / colW, fV < fGr ? fV / fGr : 1.0 + (fV - fGr) / floorH);
vec2 gw = fwidth(gp);
float farF = smoothstep(0.2, 0.6, max(gw.x, gw.y));
// Rooms behind the glass (furniture, shelves of goods, floor seams, blinds, curtains) are made of
// parts far smaller than a window; ray-cast once per pixel they shimmer as the view moves long
// before the window itself gets small. They give way to the room's mean colour (as bright as the
// room, so lit windows keep their glow) while a window cell shrinks from about 20 to 5 pixels
// (s = the cell footprint in cells per pixel); farF then blends to the far look as before.
#define K_ROOM_FADE(s) max(farF, smoothstep(0.05, 0.2, s))
float fVw = fwidth(fV);
float farR = farF; // the footprint alone: sashes, frames, what stands behind the glass
#if KTA_Q < 2
farF = 1.0; // low and basic: no ray-cast rooms, no reveals, no small parts
#endif
float fRough = 0.86;
vec3 fEmis = vec3(0.0);
vec3 fCol;
vec3 fNt = vec3(0.0, 0.0, 1.0);
vec3 nW0 = normalize(vWN);
vec3 rd = normalize(vWP - kCamB);
vec3 Tw = normalize(vec3(-nW0.z, 0.0, nW0.x) + vec3(1e-5));
vec3 rT = vec3(dot(rd, Tw), rd.y, -dot(rd, nW0));
// Which way fU runs along Tw (+1 / -1), from screen derivatives (outside any branch).
float fUs = dot(dFdx(vWP), Tw) * dFdx(fU) + dot(dFdy(vWP), Tw) * dFdy(fU) < 0.0 ? -1.0 : 1.0;
float fres = 0.04 + 0.96 * pow(1.0 - clamp(abs(dot(rd, nW0)), 0.0, 1.0), 5.0);
vec3 skyRefl;
{
  // Cheap reflection probe: sky gradient above a jagged skyline of buildings.
  vec3 rr = reflect(rd, nW0);
  float az = atan(rr.x, rr.z);
  float sky = 0.06 + 0.22 * kN(vec2(az * 7.0, 1.0)) + 0.1 * step(0.7, kN(vec2(az * 23.0, 4.0)));
  vec3 skyC = mix(uHorizon, uTop, pow(clamp(rr.y, 0.0, 1.0), 0.55)) * 1.1;
#if defined(KTA_PANE_SKY) && defined(ENVMAP_TYPE_CUBE_UV)
  // the painted sky itself, clouds and all (the light's image has houses up to 33 degrees: looked at over them)
  skyC = textureCubeUV(envMap, normalize(vec3(rr.x, mix(0.62, 1.25, clamp(rr.y, 0.0, 1.0)) * max(length(rr.xz), 0.25), rr.z)), 0.0).rgb * mix(0.6, 1.0, uNight); // (by day the sky in the picture is held back too: render/tonecurve.ts skyAt)
#endif
  // (the houses opposite by day: pale and buff walls with rows of windows, bright where the sun
  // stands on them, which is where the sun is behind this wall)
  vec3 across = mix(vec3(0.27, 0.235, 0.19), vec3(0.33, 0.325, 0.31), kH1(floor(az * 11.0) * 3.1));
#if KTA_RELIEF >= 2
  across *= 0.24 + 0.8 * max(0.0, -dot(normalize(rr.xz + 1e-4), uSunL.xz));
#else
  across *= 0.5;
#endif
  float rowf = rr.y * 26.0;
  across *= 1.0 - 0.4 * step(0.45, fract(rowf)) * (1.0 - smoothstep(0.35, 0.9, fwidth(rowf)));
  vec3 bld = mix(across, vec3(0.012, 0.012, 0.018), uNight);
  // (lit windows across the street: small, and even out where they are finer than a pixel)
  vec2 wg = vec2(az * 130.0, rr.y * 170.0), wfw = fwidth(wg);
  float wfa = smoothstep(0.35, 0.9, max(wfw.x, wfw.y));
  bld += vec3(1.0, 0.8, 0.55) * uNight * KTA_CITY * mix(step(0.72, kH2(floor(wg))) * step(0.3, fract(wg.x)) * step(0.35, fract(wg.y)), 0.13, wfa);
  vec3 grd = mix(vec3(0.1, 0.1, 0.1), vec3(0.015), uNight);
  skyRefl = rr.y < 0.0 ? grd : (rr.y < sky ? bld : skyC);
}
if (fRoof > 0.5) {
  // Roofs as the aerial photographs show them. Flat slabs: a waterproofing coat rolled on in
  // green (most low-rise housing), grey or off-white, worn through where people walk and stained
  // where water stands; profiled steel sheet on sheds and workshops; grey slabs with joints on
  // the office blocks. Sloping faces (tile skirts, pitched house roofs): courses of tiles.
  vec2 rp = vec2(fU, fV);
  vec2 uv = rp / 3.0;
  vec3 conc = texture(tWallA, vec3(uv, 8.0)).rgb;
  fNt = texture(tWallN, vec3(uv, 8.0)).xyz * 2.0 - 1.0;
  float rs = kH1(fSeed * 3.7), rs2 = kH1(fSeed * 5.3);
  if (nW0.y < 0.97) {
    vec3 tc = rs2 < 0.36 ? vec3(0.36, 0.13, 0.09) : rs2 < 0.6 ? vec3(0.5, 0.2, 0.1) : rs2 < 0.78 ? vec3(0.13, 0.14, 0.16) : rs2 < 0.9 ? vec3(0.1, 0.2, 0.26) : vec3(0.14, 0.24, 0.13);
    float course = fV / 0.3;
    float pan = fU / 0.24;
    vec2 tw = fwidth(vec2(pan, course));
    float nearT = 1.0 - smoothstep(0.25, 0.7, max(tw.x, tw.y));
    float cy = fract(course), cx = fract(pan);
    float lap = mix(1.0, 0.55 + 0.45 * smoothstep(0.0, 0.3, 1.0 - cy), nearT);
    float roll = mix(1.0, 0.8 + 0.2 * sin(cx * 3.14159), nearT);
    float each = mix(1.0, 0.86 + 0.28 * kH2(floor(vec2(pan, course)) + fSeed), nearT);
    fCol = tc * lap * roll * each * (0.8 + 0.4 * kN(rp * 0.4 + fSeed));
    // moss and soot in the valleys
    fCol = mix(fCol, fCol * vec3(0.7, 0.78, 0.6), 0.5 * smoothstep(0.55, 0.9, kN(rp * 0.7 + fSeed * 2.0)));
    fNt = normalize(vec3((cx - 0.5) * 0.9 * nearT, (0.5 - cy) * 0.5 * nearT, 1.0));
    fRough = 0.62;
  } else {
    // class: 0 green coat, 1 grey coat, 2 off-white coat, 3 red oxide coat, 4 profiled sheet, 5 dark felt, 6 slab
    float cls;
    // Campus: the aerial photographs show the green waterproofing coat on most hall roofs.
    if (fZone > 6.5) cls = rs < 0.68 ? 0.0 : rs < 0.84 ? 1.0 : rs < 0.94 ? 6.0 : 2.0;
    else if (fZone > 5.5) cls = rs < 0.66 ? 0.0 : rs < 0.88 ? 1.0 : 2.0;
    else if (fZone > 2.5 && fZone < 3.5) cls = rs < 0.62 ? 6.0 : rs < 0.8 ? 5.0 : rs < 0.93 ? 2.0 : 0.0;
    else if (fZone > 3.5 && fZone < 4.5) cls = rs < 0.3 ? 4.0 : rs < 0.62 ? 1.0 : rs < 0.82 ? 0.0 : rs < 0.92 ? 5.0 : 3.0;
    else if (fZone > 1.5) cls = fH > 20.0 ? (rs < 0.55 ? 6.0 : rs < 0.75 ? 1.0 : rs < 0.9 ? 0.0 : 2.0) : (rs < 0.34 ? 0.0 : rs < 0.7 ? 1.0 : rs < 0.84 ? 2.0 : rs < 0.93 ? 5.0 : 4.0);
    else if (fZone > 0.5) cls = rs < 0.42 ? 0.0 : rs < 0.72 ? 1.0 : rs < 0.83 ? 2.0 : rs < 0.9 ? 3.0 : rs < 0.95 ? 4.0 : 5.0;
    else cls = rs < 0.52 ? 0.0 : rs < 0.76 ? 1.0 : rs < 0.85 ? 2.0 : rs < 0.93 ? 3.0 : rs < 0.97 ? 4.0 : 5.0;
    // Apartment roofs: the green coat on most old slabs, grey and off-white on the newer blocks,
    // grey slab on the towers.
    if (fKind == 5.0) cls = fEra < 0.5 || fEra > 2.5 ? (rs < 0.6 ? 0.0 : rs < 0.88 ? 1.0 : 2.0) : fEra < 1.5 ? (rs < 0.38 ? 0.0 : rs < 0.78 ? 1.0 : 2.0) : (rs < 0.45 ? 1.0 : rs < 0.75 ? 2.0 : 6.0);
    vec3 coat = cls < 0.5 ? mix(vec3(0.05, 0.27, 0.1), vec3(0.1, 0.34, 0.16), rs2)
              : cls < 1.5 ? mix(vec3(0.3, 0.3, 0.29), vec3(0.43, 0.42, 0.39), rs2)
              : cls < 2.5 ? mix(vec3(0.62, 0.62, 0.58), vec3(0.72, 0.7, 0.64), rs2)
              : cls < 3.5 ? mix(vec3(0.34, 0.11, 0.08), vec3(0.42, 0.17, 0.1), rs2)
              : cls < 4.5 ? (rs2 < 0.6 ? vec3(0.1, 0.2, 0.4) : rs2 < 0.85 ? vec3(0.45, 0.47, 0.48) : vec3(0.38, 0.16, 0.1))
              : cls < 5.5 ? vec3(0.07, 0.075, 0.08) : vec3(0.36, 0.36, 0.35);
    float grain = dot(conc, vec3(0.33));
    if (cls > 3.5 && cls < 4.5) {
      // profiled sheet: ribs every 0.33 m, lapped lengths, rust creeping from the fixings
      float along = rs2 > 0.5 ? fU : fV, across = rs2 > 0.5 ? fV : fU;
      float rb = across / 0.33;
      float rw = fwidth(rb);
      float rib = kPulse(fract(rb), 0.0, 0.16, rw) * (1.0 - smoothstep(0.3, 0.8, rw));
      fCol = coat * (0.85 + 0.25 * rib) * (0.92 + 0.12 * step(0.5, fract(along / 3.6)));
      float rust = smoothstep(0.62, 0.9, kN(rp * 0.6 + fSeed));
      fCol = mix(fCol, vec3(0.2, 0.09, 0.04), 0.55 * rust);
      fNt = normalize(vec3(0.0, 0.0, 1.0) + (rs2 > 0.5 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0)) * (rib - 0.5) * 0.5);
      fRough = 0.42;
    } else {
      fCol = coat * (0.55 + 1.1 * grain);
      // lanes left by the roller, the coat worn through to the screed, standing-water stains
      float lane = kN(vec2((rs2 > 0.5 ? fU : fV) * 2.2, (rs2 > 0.5 ? fV : fU) * 0.15) + fSeed);
      fCol *= 0.9 + 0.2 * lane;
      float wear = smoothstep(0.58, 0.9, kN(rp * 0.3 + fSeed * 1.3)) * (cls > 5.5 ? 0.0 : 0.75);
      fCol = mix(fCol, conc * vec3(0.62, 0.6, 0.56), wear);
      float damp = smoothstep(0.55, 0.85, kN(rp * 0.11 + fSeed * 2.7));
      fCol *= 1.0 - 0.3 * damp;
      fCol = mix(fCol, fCol * vec3(0.8, 0.86, 0.7), 0.35 * smoothstep(0.7, 0.95, kN(rp * 0.9 + fSeed)));
      if (cls > 5.5) {
        // slab laid in bays, the joints sealed dark
        vec2 j = rp / 3.0;
        vec2 jw = fwidth(j);
        float joint = clamp(kPulse(fract(j.x), 0.0, 0.02, jw.x) + kPulse(fract(j.y), 0.0, 0.02, jw.y), 0.0, 1.0) * (1.0 - smoothstep(0.2, 0.6, max(jw.x, jw.y)));
        fCol *= 1.0 - 0.45 * joint;
      }
      fRough = cls < 3.5 ? 0.82 : 0.95;
    }
  }
  // (snow on the roof: a dusting lies in patches, a real fall closes over)
  if (uSnow > 0.0) fCol = mix(fCol, vec3(0.86, 0.88, 0.92), min(uSnow * 2.0, 1.0) * smoothstep(0.75 - 0.5 * uSnow, 1.0 - 0.5 * uSnow, kN(rp * 0.4) + 0.2));
} else {
  float layer = 2.0;
  float scale = 2.5;
  vec3 tint = vec3(1.0);
  float fBrick = 0.0;
  // Cladding by facade type (kta_core::facade picks it from the district, use, height and the
  // avenue, in the proportions the street photographs show). fTarget: the colour the wall is
  // meant to have (linear albedo), carried by the photo texture's grain; 0 = the photo's own.
  vec3 fTarget = vec3(0.0);
  // Paint pick: an integer hash of the seed, the same on every GPU and in kta-core
  // (examples/uses_geo.rs paint_pick), so a use can ask for a paint. (The float hash it replaces
  // came out differently on a quarter of the seeds under SwiftShader alone.)
  highp uint fsu = uint(fSeed) * 0x9E3779B1u;
  fsu ^= fsu >> 15u; fsu *= 0x85EBCA77u; fsu ^= fsu >> 13u;
  float pr = float(fsu >> 8u) * (1.0 / 16777216.0);
  // A second cladding on part of the wall (docs (74)): the street photographs show many of the
  // 3-9 storey shop and office blocks in two or three materials, a stone base under the tile or
  // render of the floors above, a corner bay (the stair) clad in metal panel or another tile. Only
  // the wall's surface changes (fMatW, prW, read by the cladding below): the windows, bays and
  // storeys keep following fMat, as the façade kit (render/kit/facade.ts) places its parts by them.
  float fMatW = fMat, prW = pr;
#if KTA_FACMIX
  if (fTab < 0.5 && fKind != 5.0 && fFen < 2.5 && fZone > 0.5 && fZone < 4.5 && fH >= 9.0) {
    float mk = kHs(fSeed, 401u);
    float baseTop = floorH * (fH >= 16.0 && kHs(fSeed, 407u) < 0.55 ? 3.0 : 2.0) + fOff;
    float stripW = colW * (1.0 + floor(kHs(fSeed, 409u) * 2.0));
    bool baseOn = (mk < 0.22 || (mk > 0.42 && mk < 0.52 && fH >= 15.0)) && fV < baseTop && fH > baseTop + floorH;
    bool stripOn = mk > 0.22 && mk < 0.52 && fU < stripW && fV >= fGr;
    if (stripOn) {
      float sm = kHs(fSeed, 403u);
      fMatW = sm < 0.6 ? 6.0 : sm < 0.85 ? 3.0 : 0.0;
      if (fMatW == fMat) fMatW = fMat == 6.0 ? 7.0 : 6.0;
      prW = kHs(fSeed, 411u);
    } else if (baseOn) {
      fMatW = fMat > 6.5 ? 6.0 : 7.0;
      prW = kHs(fSeed, 405u);
    }
  }
#endif
  if (fFen > 2.5) { layer = 7.0; scale = 1.8; } // curtain wall: frames and spandrel backs
  else if (fMatW < 0.5) {
    // Painted render and EIFS (드라이비트): white, cool grey, warm beige, grey, pale pink, pale green.
    layer = 2.0; scale = 2.5;
    tint = prW < 0.36 ? vec3(1.04, 1.03, 1.0) : prW < 0.54 ? vec3(0.78, 0.9, 1.02) : prW < 0.68 ? vec3(1.0, 0.9, 0.78) : prW < 0.8 ? vec3(0.86, 0.86, 0.86) : prW < 0.91 ? vec3(1.06, 0.9, 0.88) : vec3(0.9, 1.0, 0.86);
    // School paint: ivory, white, warm beige or a pale grey-green.
    if (fZone > 5.5 && fZone < 6.5) tint = prW < 0.38 ? vec3(1.08, 1.04, 0.93) : prW < 0.62 ? vec3(1.1, 1.1, 1.07) : prW < 0.85 ? vec3(1.05, 0.97, 0.86) : vec3(0.96, 1.02, 0.95);
    // Campus paint: white, light grey, warm off-white, a darker grey.
    else if (fZone > 6.5) tint = prW < 0.45 ? vec3(1.12, 1.12, 1.1) : prW < 0.7 ? vec3(0.93, 0.94, 0.95) : prW < 0.9 ? vec3(1.07, 1.04, 0.97) : vec3(0.8, 0.81, 0.82);
  } else if (fMatW < 1.5) {
    // Red brick: the common red, a darker purple-red, an orange-red.
    layer = 0.0; scale = 1.8; fBrick = 1.0;
    tint = prW < 0.55 ? vec3(1.0) : prW < 0.8 ? vec3(0.8, 0.74, 0.72) : vec3(1.08, 0.96, 0.86);
  } else if (fMatW < 2.5) {
    // Dark brown, grey and buff (yellow-beige) brick of the 1990s-2000s villas and shops.
    layer = 1.0; scale = 1.8; fBrick = 1.0;
    fTarget = prW < 0.4 ? vec3(0.2, 0.12, 0.08) : prW < 0.62 ? vec3(0.24, 0.23, 0.22) : prW < 0.86 ? vec3(0.5, 0.4, 0.27) : vec3(0.32, 0.17, 0.11);
  } else if (fMatW < 3.5) {
    // Glazed facade tile: off-white, beige, grey, brown, white.
    layer = 3.0; scale = 1.2;
    fTarget = prW < 0.3 ? vec3(0.62, 0.6, 0.56) : prW < 0.5 ? vec3(0.56, 0.49, 0.4) : prW < 0.68 ? vec3(0.42, 0.42, 0.41) : prW < 0.84 ? vec3(0.42, 0.29, 0.2) : vec3(0.7, 0.69, 0.66);
  } else if (fMatW < 4.5) {
    layer = 4.0; scale = 1.2; // mosaic: tiles drawn below
  } else if (fMatW < 5.5) {
    layer = 6.0; scale = 3.0;
  } else if (fMatW < 6.5) {
    // Metal panel: silver, black, champagne, white, brown (corten-like), warm grey, copper, blue-grey.
    layer = 7.0; scale = 1.8;
    fTarget = prW < 0.24 ? vec3(0.5, 0.51, 0.52) : prW < 0.42 ? vec3(0.07, 0.072, 0.075) : prW < 0.54 ? vec3(0.46, 0.41, 0.32) : prW < 0.68 ? vec3(0.72, 0.72, 0.7) : prW < 0.78 ? vec3(0.24, 0.12, 0.06) : prW < 0.88 ? vec3(0.34, 0.33, 0.31) : prW < 0.94 ? vec3(0.42, 0.2, 0.1) : vec3(0.24, 0.29, 0.34);
    if (fZone > 6.5) fTarget = vec3(0.2, 0.21, 0.23); // campus: dark grey extensions
  } else {
    // Granite: light grey, warm beige, pinkish, mid grey, cream, near-black, rust brown.
    layer = 5.0; scale = 2.2;
    fTarget = prW < 0.3 ? vec3(0.55, 0.54, 0.52) : prW < 0.5 ? vec3(0.56, 0.5, 0.42) : prW < 0.62 ? vec3(0.54, 0.45, 0.4) : prW < 0.74 ? vec3(0.36, 0.36, 0.35) : prW < 0.84 ? vec3(0.62, 0.58, 0.5) : prW < 0.93 ? vec3(0.15, 0.15, 0.15) : vec3(0.36, 0.26, 0.21);
  }
  // More photos for the same claddings (layers 9.., render/textures.ts withExtra), so that two brick
  // or two stone buildings side by side are not of one brick or one stone: reclaimed brick, mixed
  // brick slips, long upright tile, split and rough stone, ribbed sheet, old concrete. Which claddings
  // stand on what is the core's (fMat); this only picks the piece. Each photo has its own joints.
  float own = 0.0;
  if (fFen < 2.5 && fKind != 5.0 && fZone < 5.5) {
    float xr = kHs(fSeed, fMatW == fMat ? 431u : 433u), xs = 0.0;
    if (fMatW > 0.5 && fMatW < 1.5) {
      if (xr < 0.34) { xs = 1.7; layer = 10.0; tint = vec3(1.15, 1.05, 1.0) * (0.95 + 0.35 * pr); }
      else if (xr < 0.5) { xs = 1.15; layer = 9.0; tint = vec3(1.1); }
    } else if (fMatW > 1.5 && fMatW < 2.5) {
      if (xr < 0.22) { xs = 1.15; layer = 9.0; fTarget = vec3(0.0); tint = prW < 0.5 ? vec3(0.85, 0.8, 0.78) : vec3(1.35, 1.2, 1.05); }
      else if (xr < 0.44) { xs = 1.7; layer = 10.0; }
    } else if (fMatW > 2.5 && fMatW < 3.5) {
      if (xr < 0.4) { xs = 1.0; layer = 11.0; }
    } else if (fMatW > 4.5 && fMatW < 5.5) {
      if (prW <= 0.5 && xr < 0.6) { xs = 2.6; layer = 16.0; tint = vec3(1.5, 1.6, 1.7); }
    } else if (fMatW > 5.5 && fMatW < 6.5) {
      if (xr < 0.36) { xs = 2.0; layer = 15.0; }
    } else if (fMatW > 6.5) {
      if (xr < 0.16) { xs = 2.0; layer = 12.0; fTarget = mix(vec3(0.07, 0.075, 0.08), vec3(0.2, 0.2, 0.19), pr); }
      else if (fV < fGr + floorH && xr < 0.34 || xr > 0.94) { xs = xr < 0.25 ? 2.0 : 1.7; layer = xr < 0.25 ? 13.0 : 14.0; }
    }
    if (xs > 0.0) {
      own = 1.0;
      scale = xs * float(textureSize(tWallA, 0).x) / 512.0;
    }
  }
  if (fTab > 0.5 && fP1.a > 0.5 && fFen < 2.5) fTarget = pow(fP1.rgb, vec3(2.2));
  if (fTarget.r + fTarget.g + fTarget.b > 0.0) tint = fTarget / max(textureLod(tWallA, vec3(0.5, 0.5, layer), 12.0).rgb, vec3(0.02));
  // Hard-used districts are dirtier, office districts kept clean.
  float fKeep = fZone > 3.5 && fZone < 4.5 ? 1.5 : fZone > 2.5 && fZone < 3.5 ? 0.45 : fZone > 5.5 ? 0.7 : 1.0;
  tint *= 0.92 + 0.14 * kH1(fSeed * 6.1);
  // Units of the cladding (granite slabs, metal panels, formwork panels): each its own patch of
  // the photo texture and its own tone, joints box-filtered over the pixel footprint (fwm, m).
  vec2 fwm = fwidth(vec2(fU, fV));
  vec2 wuv = vec2(fU, fV) / scale + vec2(kH1(fSeed * 8.3), kH1(fSeed * 9.7));
  vec2 dwx = dFdx(wuv), dwy = dFdy(wuv);
  float joint = 0.0, unitTone = 1.0;
  vec2 unitTilt = vec2(0.0);
  float units = fFen < 2.5 && (fMatW > 5.5 || (fMatW > 4.5 && prW > 0.5)) && (own < 0.5 || layer > 14.5) ? 1.0 : 0.0;
  if (units > 0.5) {
    float us = kH1(fSeed * 41.1);
    // granite 0.6 x 0.6 to 1.2 x 0.6 (some in running bond), panels 1.2-1.6 m by half a storey,
    // formwork 1.8 x 0.9
    // (low metal-clad houses and 원룸 blocks: horizontal siding strips 0.2 m high)
    float siding = fMatW > 5.5 && fMatW < 6.5 && fH < 16.0 && fZone < 2.5 && own < 0.5 ? 1.0 : 0.0;
    vec2 usz = fMatW > 6.5 ? vec2(us < 0.3 ? 0.6 : us < 0.6 ? 0.9 : 1.2, us < 0.8 ? 0.6 : 0.45)
             : siding > 0.5 ? vec2(400.0, 0.2) : fMatW > 5.5 ? vec2(1.2 + 0.4 * us, floorH * 0.5) : vec2(1.8, 0.9);
    float bond = fMatW > 6.5 ? step(0.6, kH1(fSeed * 41.9)) : 0.0;
    float jw = fMatW > 6.5 ? 0.008 : fMatW > 5.5 ? 0.02 : 0.005;
    vec2 q = vec2(fU, fV) / usz;
    q.x += bond * 0.5 * mod(floor(q.y), 2.0);
    vec2 uid = floor(q);
    vec2 qw = fwm / usz;
    vec2 jn = jw / usz;
    joint = max(kPulse(q.x + jn.x * 0.5, 0.0, jn.x, qw.x), kPulse(q.y + jn.y * 0.5, 0.0, jn.y, qw.y));
    float uF = 1.0 - smoothstep(0.12, 0.45, max(qw.x, qw.y));
    float h0 = kH2(uid + fSeed * 0.31), h1 = kH2(uid * 1.7 + 9.1);
    unitTone = mix(1.0, (fMatW > 5.5 && fMatW < 6.5 ? 0.95 + 0.1 * h0 : 0.88 + 0.24 * h0) * (fMatW > 5.5 && fMatW < 6.5 ? (siding > 0.5 ? 0.84 + 0.2 * fract(q.y) : 0.97 + 0.06 * fract(q.y)) : 1.0), uF);
    if (siding > 0.5) unitTilt = vec2(0.0, (0.5 - fract(q.y)) * 0.5 * uF);
    // Dry-hung slabs and panels never sit quite flat: each catches the light a little differently.
    unitTilt = (vec2(h0, h1) - 0.5) * (fMatW > 5.5 ? 0.12 : 0.04) * uF;
    if (own < 0.5) wuv += vec2(h0, h1) * 3.0 * uF; // (the ribs of a sheet run on from panel to panel)
  }
#if KTA_RELIEF >= 2
  // Parallax occlusion on the photo cladding (render/relief.ts kPomArr against the material's
  // height map): brick 14 mm mortar, facade tile 5, granite 4, panels 6. Only the photo lookups
  // move; windows, floor bands and the unit joints stay on fU, fV.
  float wDep = 0.0, wSun = 1.0;
  {
    float pomD = layer < 1.5 ? 0.014 : layer > 2.5 && layer < 3.5 ? 0.005 : layer > 4.5 && layer < 5.5 ? 0.004 : layer > 6.5 && layer < 7.5 ? 0.006 : 0.0;
    if (pomD > 0.0 && fFen < 2.5 && farF < 0.99) {
      vec2 duW = vec2(fUs * rT.x, rT.y) / max(rT.z, 0.3) * (pomD / scale);
      int nW = kReliefSteps(length(duW) / max(max(length(dwx), length(dwy)), 1e-6));
      if (nW > 0) {
        vec3 ph = kPomArr(tWallH, layer, wuv, duW, dwx, dwy, nW);
        wuv = ph.xy;
        wDep = ph.z;
#if KTA_RELIEF >= 3
        // the sun under the brick edges and in the tile joints
        float ln = dot(uSunL, nW0);
        if (wDep > 0.04 && ln > 0.05) wSun = kPomShadow(tWallH, layer, wuv, wDep, vec2(fUs * dot(uSunL, Tw), uSunL.y) / ln * (pomD / scale), dwx, dwy);
#endif
      }
    }
  }
#endif
  vec3 wcol = textureGrad(tWallA, vec3(wuv, layer), dwx, dwy).rgb * tint * unitTone;
#if KTA_RELIEF >= 2
  wcol *= (1.0 - 0.5 * wDep) * mix(1.0, 0.55, (1.0 - wSun) * (1.0 - uNight)); // deep mortar and tile joints are occluded
#endif
  // Campus paint is a cool white or grey, not the warm render of the housing alleys.
  if (fZone > 6.5 && layer == 2.0) wcol = mix(wcol, vec3(dot(wcol, vec3(0.3, 0.59, 0.11))) * 1.1, 0.8);
  if (fKind == 5.0) {
    // Apartment block paintwork by era (the survey's street photographs, docs (46)): the paint
    // draw (low six bits of the seed) is the complex's, so all its blocks match.
    // 1970s-80s slabs: cream, beige or pale yellow with a brown, green or rust band along the top
    //   floors and a strip down each end, weathered.
    // 1990s-2000s: white or pale grey, a coloured band on the top floors and a tall graphic
    //   (stripes) up the gable ends.
    // 2010s towers: white over a two-storey stone base, a charcoal or bronze crown on the top
    //   storeys and slim charcoal strips up the corners.
    // Corridor access: grey painted concrete, a darker band at the top.
    float ar = kH1(floor(mod(fSeed, 64.0)) * 23.1 + fEra * 5.0);
    vec3 body, acc;
    float band;
    if (fEra < 0.5) {
      body = ar < 0.4 ? vec3(0.8, 0.75, 0.62) : ar < 0.7 ? vec3(0.78, 0.72, 0.6) : vec3(0.84, 0.8, 0.6);
      acc = ar < 0.3 ? vec3(0.42, 0.3, 0.22) : ar < 0.55 ? vec3(0.33, 0.42, 0.33) : ar < 0.8 ? vec3(0.55, 0.32, 0.24) : vec3(0.3, 0.38, 0.48);
      band = max(step(fH - 3.0, fV), 0.55 * fAptGab);
    } else if (fEra < 1.5) {
      body = ar < 0.5 ? vec3(0.86, 0.86, 0.84) : ar < 0.8 ? vec3(0.78, 0.79, 0.8) : vec3(0.86, 0.83, 0.76);
      acc = ar < 0.25 ? vec3(0.24, 0.38, 0.58) : ar < 0.45 ? vec3(0.3, 0.5, 0.42) : ar < 0.65 ? vec3(0.6, 0.38, 0.3) : ar < 0.85 ? vec3(0.44, 0.44, 0.5) : vec3(0.62, 0.52, 0.34);
      band = step(fH - 5.6, fV);
      // the gable graphic: tall stripes of stepped heights across the end wall
      float gx = fU / 1.4;
      float stripe = kPulse(gx, 0.15, 0.75, fwidth(gx)) * step(fV, fH * (0.45 + 0.5 * kH1(floor(gx) * 1.3 + fSeed)));
      band = max(band, stripe * fAptGab);
    } else if (fEra < 2.5) {
      body = ar < 0.6 ? vec3(0.88, 0.88, 0.87) : vec3(0.84, 0.82, 0.78);
      acc = ar < 0.5 ? vec3(0.16, 0.17, 0.18) : ar < 0.8 ? vec3(0.32, 0.27, 0.22) : vec3(0.4, 0.42, 0.44);
      band = max(step(fH - 2.0 * floorH, fV), 0.7 * fAptGab);
    } else {
      body = ar < 0.5 ? vec3(0.62, 0.62, 0.6) : vec3(0.7, 0.68, 0.64);
      acc = vec3(0.4, 0.4, 0.4);
      band = step(fH - 1.4, fV);
    }
    wcol = wcol / max(tint, vec3(0.01)) * mix(body, acc, band * 0.85);
    if (fEra > 1.5 && fEra < 2.5 && fV < 2.0 * floorH + fOff) {
      // the stone base: granite slabs in courses
      vec2 sq = vec2(fU / 1.2, fV / 0.6);
      float sj = max(kPulse(sq.x, 0.0, 0.02, fwidth(sq.x)), kPulse(sq.y, 0.0, 0.03, fwidth(sq.y)));
      wcol = textureGrad(tWallA, vec3(wuv, 5.0), dwx, dwy).rgb * vec3(0.95, 0.9, 0.84) * (1.0 - 0.4 * sj) * (0.92 + 0.16 * kH2(floor(sq) + fSeed));
    }
    if (fEra < 0.5 || fEra > 2.5) wcol *= 0.9 + 0.1 * kN(vec2(fU * 0.3, fV * 0.8) + fSeed);
  }
  // (the extra layers repeat half as often in the normal map, which is half the size)
  fNt = textureGrad(tWallN, vec3(wuv * (1.0 + own), layer), dwx * (1.0 + own), dwy * (1.0 + own)).xyz * 2.0 - 1.0;
  fNt.xy += unitTilt;
  wcol *= 1.0 - (fMatW > 5.5 && fMatW < 6.5 ? 0.75 : 0.5) * joint;
  if (fMatW > 4.5 && fMatW < 5.5 && prW > 0.5 && fFen < 2.5) {
    // Fair-faced concrete of the newer studios and galleries: paler and cooler than the old
    // concrete, the form-tie holes in rows on every panel.
    wcol = mix(wcol, vec3(dot(wcol, vec3(0.33))) * 1.12, 0.6);
    vec2 hq = (fract(vec2(fU, fV) / vec2(0.6, 0.45)) - 0.5) * vec2(0.6, 0.45);
    float hole = (1.0 - smoothstep(0.011, 0.017, length(hq))) * (1.0 - smoothstep(0.004, 0.012, max(fwm.x, fwm.y)));
    wcol *= 1.0 - 0.6 * hole;
  }
  if (fMatW > 3.5 && fMatW < 4.5 && fFen < 2.5) {
    // Mosaic tile of the 1970s-90s blocks (45 mm squares on 50 mm): brown, beige, ivory,
    // salmon, blue-grey, grey-green, oxblood, white; a share of each sheet in a second shade.
    float mr = kH1(fSeed * 43.7);
    vec3 mc = mr < 0.22 ? vec3(0.24, 0.13, 0.08) : mr < 0.4 ? vec3(0.5, 0.41, 0.3) : mr < 0.55 ? vec3(0.64, 0.6, 0.5) : mr < 0.67 ? vec3(0.55, 0.32, 0.22) : mr < 0.77 ? vec3(0.3, 0.35, 0.4) : mr < 0.86 ? vec3(0.32, 0.38, 0.3) : mr < 0.94 ? vec3(0.27, 0.09, 0.06) : vec3(0.68, 0.68, 0.65);
    if (fTab > 0.5 && fP1.a > 0.5) mc = pow(fP1.rgb, vec3(2.2));
    vec2 mq = vec2(fU, fV) / 0.05;
    vec2 mw = fwm / 0.05;
    float mF = 1.0 - smoothstep(0.2, 0.6, max(mw.x, mw.y));
    float grout = max(kPulse(mq.x + 0.05, 0.0, 0.1, mw.x), kPulse(mq.y + 0.05, 0.0, 0.1, mw.y));
    vec2 mi = floor(mq);
    vec3 tc = mc * mix(1.0, 0.84 + 0.32 * kH2(mi + fSeed * 0.13), mF);
    tc = mix(tc, mc * vec3(0.8, 0.8, 0.84), mF * step(0.8, kH2(mi + 3.7)));
    float grain = dot(wcol, vec3(0.33)) / max(dot(tint * textureLod(tWallA, vec3(0.5, 0.5, layer), 12.0).rgb, vec3(0.33)), 0.02);
    wcol = mix(tc, mc * 0.55 + 0.06, grout) * mix(1.0, grain, 0.35);
    fNt = normalize(vec3((fract(mq) - 0.5) * 0.3 * mF * (1.0 - grout), 1.0));
  }
  if (fMatW > 2.5 && fMatW < 3.5 && fFen < 2.5 && own < 0.5 && kH1(fSeed * 44.3) < 0.55) {
    // Small square tiles (100-200 mm on grey joints) of the 원룸 blocks over the shops:
    // white, light grey, cream, beige.
    float tr = kH1(fSeed * 44.9);
    float ts = tr < 0.4 ? 0.1 : tr < 0.75 ? 0.15 : 0.2;
    vec3 tc0 = tr < 0.4 ? vec3(0.72, 0.72, 0.7) : tr < 0.6 ? vec3(0.55, 0.56, 0.56) : tr < 0.8 ? vec3(0.68, 0.63, 0.52) : vec3(0.6, 0.51, 0.39);
    if (fTab > 0.5 && fP1.a > 0.5) tc0 = pow(fP1.rgb, vec3(2.2));
    vec2 sq = vec2(fU, fV) / ts;
    vec2 sw = fwm / ts;
    float sF = 1.0 - smoothstep(0.2, 0.6, max(sw.x, sw.y));
    float jt = 0.007 / ts;
    float grout = max(kPulse(sq.x + jt * 0.5, 0.0, jt, sw.x), kPulse(sq.y + jt * 0.5, 0.0, jt, sw.y));
    float grain = dot(wcol, vec3(0.33)) / max(dot(tint * textureLod(tWallA, vec3(0.5, 0.5, layer), 12.0).rgb, vec3(0.33)), 0.02);
    vec3 tcol = tc0 * mix(1.0, 0.95 + 0.1 * kH2(floor(sq) + fSeed * 0.17), sF) * mix(1.0, grain, 0.3);
    wcol = mix(tcol, vec3(0.3, 0.3, 0.29), grout * 0.85);
    fNt = normalize(vec3((fract(sq) - 0.5) * 0.12 * sF * (1.0 - grout), 1.0));
  }
  if (fFen < 2.5) fRough = fMatW > 6.5 ? (kH1(fSeed * 45.3) < 0.4 ? 0.3 : 0.5) : fMatW > 5.5 ? 0.36 : fMatW > 2.5 && fMatW < 4.5 ? 0.5 : 0.86;
  // How soiled this building is: most walls are kept up, a few are let go. (One amount for the
  // whole city laid a grey-brown film over every street.)
  float fSoil = kHs(fSeed, 421u);
  fSoil = 0.2 + 0.8 * fSoil * fSoil;
  float streak = kN(vec2(fU * 1.4, fV * 0.05) + fSeed * 2.0);
  wcol *= 1.0 - 0.16 * fSoil * smoothstep(0.62, 0.95, streak) * smoothstep(fTop, fTop - 6.0, fV);
  // Weathering: blotchy discolouration, grime rising from the pavement, darker under the roof edge.
  wcol *= 1.0 + 0.24 * fSoil * (kN(vec2(fU, fV) * 0.18 + fSeed * 3.7) - 0.6);
  wcol *= mix(1.0 - 0.34 * fSoil, 1.0, smoothstep(0.0, 1.4, fV + 0.4 * kN(vec2(fU * 2.0, 1.3))));
  wcol *= 1.0 - 0.16 * fSoil * smoothstep(fTop - 1.6, fTop - 0.3, fV) * (0.6 + 0.4 * kN(vec2(fU * 3.0, fSeed)));
  // Per-building dirt: some walls are kept, many are not. Rain streaks run down from ledges
  // and sills, soot and damp gather low, the paint yellows unevenly.
  {
    float dirt = kH1(fSeed * 5.3);
    dirt = (0.1 + 0.95 * dirt * dirt) * fKeep;
    float rain = smoothstep(0.55, 0.95, kN(vec2(fU * 5.0, fV * 0.12) + fSeed * 1.9)) * (0.6 + 0.4 * kN(vec2(fU * 0.7, fV * 0.6)));
    wcol *= 1.0 - 0.22 * dirt * rain;
    float blot = smoothstep(0.5, 0.92, kN(vec2(fU, fV) * 0.45 + fSeed * 6.1));
    wcol = mix(wcol, wcol * vec3(0.84, 0.8, 0.72), 0.45 * dirt * blot);
    wcol *= 1.0 - 0.2 * dirt * (1.0 - smoothstep(0.0, 2.6, fV + 0.8 * kN(vec2(fU * 1.3, fSeed))));
    wcol *= 1.0 - 0.08 * dirt * smoothstep(0.7, 0.98, kN(vec2(fU, fV) * 3.1 + fSeed));
  }
  // Floor slab ledge: a lit top edge and a shadow line under it (reads as relief at a glance).
  float band = kPulse(gp.y, 0.0, 0.03, gw.y);
  float under = kPulse(gp.y, -0.025, 0.0, gw.y) * (1.0 - farF);
  fCol = wcol * (1.0 - 0.14 * band) * (1.0 - 0.35 * under);
#ifdef KTA_DRESS
  // bills on the blank walls of shopping streets
  if (fV < fGr && fV < 2.3 && fShopE < 0.5 && fZone > 1.5 && fZone < 2.5 && fKind != 5.0 && (fTab < 0.5 || fH < 24.0) && farF < 0.9) {
    vec4 bill = kBills(vec2(fU, fV), fSeed, max(fwm.x, fwm.y));
    fCol = mix(fCol, bill.rgb, bill.a * (1.0 - farF));
  }
#endif
  if (fZone > 5.5 && fZone < 6.5 && fBrick < 0.5) {
    // School paintwork: a band of colour along every floor under the windows (the spandrel)
    // and up the stair tower at one end of the block, as the 교사동 repaint schemes go.
    float sr = kH1(fSeed * 29.3);
    vec3 acc = sr < 0.3 ? vec3(0.6, 0.33, 0.23) : sr < 0.55 ? vec3(0.4, 0.53, 0.42) : sr < 0.8 ? vec3(0.36, 0.45, 0.6) : vec3(0.72, 0.58, 0.33);
    float spandrel = kPulse(fract(gp.y), 0.03, 0.27, gw.y) * step(fGr, fV) * step(0.9, fTop - fV);
    // (kPulse is periodic: a single strip needs a plain edge.)
    float tower = 1.0 - smoothstep(4.0, 4.0 + 2.0 * fwidth(fU), fU);
    float lum = dot(texture(tWallA, vec3(wuv, layer)).rgb, vec3(0.33));
    fCol = mix(fCol, acc * (0.7 + 0.6 * lum), max(spandrel * 0.85, tower * 0.75));
  }
  if (fZone > 6.5 && fBrick > 0.5) {
    // Campus brick halls: exposed concrete floor bands between the brick.
    float slab = kPulse(fract(gp.y), 0.0, 0.07, gw.y) * step(fGr - 0.1 * floorH, fV);
    fCol = mix(fCol, texture(tWallA, vec3(wuv * 0.7, 6.0)).rgb * 0.95, slab * 0.9);
  }
  fNt = normalize(mix(fNt, vec3(0.0, 0.85, 0.53), band * (1.0 - farF) * step(1.0, gp.y)));
  if (fPt > 0.5 && fPt < 1.5 && fV > fGr) {
    // blank panels: a deep dark groove at every storey, the panels' own joints finer
    float gy = (fV - fGr) / floorH, gvw = fVw / floorH;
    float gr = kPulse(gy, 0.0, 0.045, gvw);
    float nP = max(1.0, floor((fSeg.y - fSeg.x) / 1.5 + 0.5));
    float px = (fU - fSeg.x) / (fSeg.y - fSeg.x) * nP;
    float jn = max(kPulse(px, 0.0, 0.02, fwidth(px)), kPulse(gy * 2.0, 0.0, 0.02, gvw * 2.0));
    fCol *= (1.0 - 0.72 * gr) * (1.0 - 0.3 * jn);
    fNt = normalize(mix(fNt, vec3(0.0, 0.7, 0.7), kPulse(gy, 0.045, 0.06, gvw) * (1.0 - farF)));
  }
  bool shop = fShopE > 0.5 && fKind != 5.0;
  // Podium of the office towers and the big blocks (where the wall has no shop front): a lobby
  // storey, two on the tallest, faced in dark or light granite round tall glazing (1), or all
  // glass between slim stone piers (3). Surveyed buildings say which, and how many storeys.
  float podK = fTabB ? floor(fP0.g * 255.0 + 0.5)
             : ((fZone > 2.5 && fZone < 3.5) || fKind == 6.0 || fFenB > (fZone > 4.5 ? 2.5 : 1.5)) && (fH > 20.0 || fFenB > 2.5) && fKind != 5.0 && fZone < 5.5 ? (kHs(fSeed, 359u) < 0.3 ? 3.0 : 1.0) : 0.0;
  float podH = podK > 0.5 ? floorH * (fP3.a > 0.0 ? floor(fP3.a * 255.0 + 0.5) : fH > 60.0 && kHs(fSeed, 353u) < 0.5 ? 2.0 : 1.0) + fOff : 0.0;
  // (the lower block of a surveyed tower is its podium to the top, parapet and all)
  float podLow = fTabB && podK > 0.5 && fTop < min(fH * 0.5, 30.0) ? 1.0 : 0.0;
  if (podLow > 0.5) podH = fTop + 1.05;
  // (apartment blocks have flats on the ground floor too)
  float fBase = fKind == 5.0 ? 0.0 : max(fGr, podH);
  bool lobby = !shop && fV < podH;
  bool gfl = fV < fGr && fGfC > 0.5 && !lobby && fTab < 0.5 && fFen < 2.5;
  float frR = kH1(fSeed * 47.1);
  vec3 frameC = (fZone > 2.5 && fZone < 3.5) || fMat > 5.5 || fFen > 0.5 || fPub ? (frR < 0.6 ? vec3(0.05, 0.055, 0.06) : vec3(0.42, 0.44, 0.46))
              : frR < 0.55 ? vec3(0.8, 0.8, 0.79) : frR < 0.85 ? vec3(0.55, 0.57, 0.6) : vec3(0.07, 0.07, 0.075); // white PVC, silver, black
  if (fTab > 0.5 && fP3.r + fP3.g + fP3.b > 0.0) frameC = pow(fP3.rgb, vec3(2.2));
  // [glass damage] What each branch below knows of its pane (glass share, place on the glass plane,
  // cell size, first cell's height, stair shift, pane, kind, what an empty frame shows). The damage
  // is drawn by ONE call after the branches: kGlass inlined in each of the three cost 47 ms a frame
  // on an integrated GPU (1080p, high) with nothing broken at all; once, it costs nothing.
  float glG = 0.0, glO = 0.0, glS = 0.0, glK = 0.0;
  vec2 glF = vec2(0.0), glC = vec2(1.0);
  vec4 glR = vec4(0.0);
  vec3 glI = vec3(0.0);
  if ((fV < fGr && shop) || lobby) {
    // [fronts] near the player the shop is really there (render/fronts/city.ts)
    if (shop && fV < 4.0 && fV < kFrontTop(vWP.xz, nW0.xz)) discard;
    // Ground floor: granite cladding, aluminum frames, deep shop interiors. Lobbies: taller
    // glazing in wider bays, the office floor's lights behind.
    vec2 guv = vec2(fU, fV) / 2.0;
    vec3 gcol = texture(tWallA, vec3(guv, 5.0)).rgb * (kH1(fSeed * 4.4) > 0.5 ? vec3(1.05) : vec3(0.58, 0.56, 0.54));
    if (lobby) gcol = texture(tWallA, vec3(guv, 5.0)).rgb * (fP4.r + fP4.g + fP4.b > 0.0 ? pow(fP4.rgb, vec3(2.2)) * 2.0 : kH1(fSeed * 4.4) > 0.45 ? vec3(0.3, 0.3, 0.31) : vec3(1.08, 1.05, 1.0));
    vec3 gn = texture(tWallN, vec3(guv, 5.0)).xyz * 2.0 - 1.0;
    float mw = lobby ? 2.4 + kHs(fSeed, 77u) * 1.2 : 1.6 + kHs(fSeed, 77u) * 1.4;
    float gTop = lobby ? podH - 0.55 - 1.3 * podLow : 2.7;
    float gBot = lobby ? 0.08 : 0.35;
    float mx = fU / mw;
    float mwid = fwidth(mx);
    float inY = step(gBot, fV) * step(fV, gTop);
    float pier = lobby && podK < 2.5 ? 0.16 : 0.07;
    float glass = (1.0 - kPulse(mx, 0.0, pier, mwid)) * inY;
    float frame = clamp((1.0 - kPulse(mx, 0.0, pier * 0.6, mwid)) * step(gBot - 0.05, fV) * step(fV, gTop + 0.06) - glass, 0.0, 1.0);
    fCol = mix(gcol, vec3(0.55, 0.57, 0.6), frame);
    fNt = mix(gn, vec3(0.0, 0.0, 1.0), frame);
    fRough = mix(0.55, 0.35, frame);
    if (glass > 0.001) {
      float bay = floor(mx);
      float bs = kH1(floor(bay / (3.0 + floor(kHs(fSeed, 179u) * 3.0))) * 1.7 + fSeed);
      float back;
      // One shop room behind 3-5 glazing bays (mullions are not walls).
      float nB = 3.0 + floor(kHs(fSeed, 179u) * 3.0);
      float shopI = floor(bay / nB);
      float gH = gTop - gBot;
      vec2 cell = vec2((bay - shopI * nB + fract(mx)) / nB, clamp((fV - gBot) / gH, 0.0, 1.0));
      vec3 room = vec3(0.6, 0.55, 0.5);
      // The shop's trade from its sign, looked up at the middle of the room just inside the glass.
      vec3 rc = vWP + Tw * fUs * ((shopI + 0.5) * nB * mw - fU) - nW0 * 1.0;
      vec2 sg = (rc.xz - uShopRect.xy) / uShopRect.z;
      if (shop && sg.x >= 0.0 && sg.y >= 0.0 && sg.x < uShopRect.w && sg.y < uShopRect.w) { float sRaw = floor(texelFetch(uShopMap, ivec2(sg), 0).r * 255.0 + 0.5); kPlan = mod(sRaw, 8.0) - 1.0; KTA_ISUB(sRaw) }
      float roomF = K_ROOM_FADE(max(mwid, fVw / gH));
      if (roomF < 0.999) room = mix(kRoom(cell, rT, vec3(mw * nB, gH, lobby ? 9.0 : 7.0), shopI + fSeed, lobby ? 1.25 : 2.0, back), vec3(0.6, 0.55, 0.5), roomF);
      float trade = kPlan;
      vec4 art = vec4(0.0);
#ifdef KTA_DRESS
      if (shop && roomF < 0.95) {
        float wp = max(fwm.x, fwm.y), us = shopI * 5.13 + fSeed * 0.37, uW = mw * nB;
        float tr = trade < -0.5 ? floor(kH1(us * 2.7) * 3.7) : trade;
        vec2 wq = vec2(cell.x * uW, fV - gBot);
        vec2 wd = wq + rT.xy / max(rT.z, 0.25) * 0.45;
        vec4 sc = kShowcase(vec2(wd.x, wd.y + gBot), uW, us, tr, wp);
        room = mix(room, sc.rgb, sc.a * (1.0 - roomF));
        art = kGlassArt(wq, uW, gH, us, tr, wp);
        art.a *= 1.0 - roomF;
      }
#endif
      kPlan = -1.0; // skip the ray-cast where it is faded out
      vec3 lightC = bs < 0.35 ? vec3(1.0, 1.0, 1.02) : bs < 0.7 ? vec3(1.0, 0.86, 0.66) : vec3(1.0, 0.74, 0.55);
      // The light by the trade: convenience stores, pharmacies and phone shops daylight white; food,
      // cafes and clothes 2700-3500 K; salons and clinics neutral; PC방 a dim blue.
      if (trade > -0.5) lightC = trade < 0.5 ? (bs < 0.75 ? vec3(0.94, 0.98, 1.0) : vec3(1.0, 0.9, 0.75)) : trade < 1.5 ? mix(vec3(1.0, 0.68, 0.4), vec3(1.0, 0.8, 0.57), bs)
        : trade < 2.5 ? mix(vec3(1.0, 0.76, 0.52), vec3(1.0, 0.88, 0.72), bs) : trade < 3.5 ? vec3(1.0, 0.94, 0.86) : vec3(0.6, 0.68, 0.95);
      float on = mix(step(0.15, kH1(floor(bay / (3.0 + floor(kHs(fSeed, 179u) * 3.0))) + fSeed * 0.3)), 0.85, farF);
      vec3 inside = mix(room * lightC, vec3(0.75, 0.7, 0.62), farF);
      float level = mix(0.2, 0.5, uNight) * on;
      // >>> night window lighting (render/nightlight.ts): a shop window is the brightest thing on a
      // Seoul street after dark; shut ones (by the hour, uNightMix.z) keep a dim night light.
      {
        float openN = lobby ? 1.0 : step(kH1(shopI * 3.31 + fSeed * 0.71), uNightMix.z);
        // (a room with its lights off is dim, not a black hole)
        // (a lobby by day: dim behind coated glass, the street and the sky in it)
        level = mix((lobby ? 0.035 : 0.12) * mix(0.4, 1.0, on), mix(KTA_SHUT, KTA_SHOP, openN * on), uNight);
      }
      // <<< night window lighting
      fCol = mix(fCol, vec3(0.02), glass);
      fNt = mix(fNt, vec3(0.0, 0.0, 1.0), glass);
      fRough = mix(fRough, 0.06, glass);
      fres = max(fres, lobby ? mix(0.2, 0.06, uNight) : 0.06);
      fEmis = (inside * level * vec3(0.86, 0.92, 0.9) * (1.0 - fres) + skyRefl * fres) * glass;
      // (print on the glass takes the street's light by day; at night the shop's comes through it)
      fCol = mix(fCol, art.rgb, art.a * glass);
      fRough = mix(fRough, 0.5, art.a * glass);
      fEmis = mix(fEmis, art.rgb * lightC * level * 0.7 * uNight, art.a * glass);
      // [glass damage] broken / cracked shop fronts and lobbies (render/glassfx.ts)
      glG = glass; glF = vec2(fU, fV); glC = vec2(mw, gH); glO = gBot;
      glR = vec4((bay + pier) * mw, gBot, (bay + 1.0) * mw, gTop);
      glK = lobby ? (fH > 60.0 ? 2.0 : 1.0) : (fZone < 1.5 && fH <= 12.0 && kHs(fSeed, 617u) < 0.5 ? 0.0 : 1.0);
      glI = inside * level * 1.2;
    }
    if (fV > gTop + 0.06) fCol = gcol * 0.85;
    if (lobby) fCol = mix(fCol, frameC, frame);
  } else if (fV < 2.7 && fZone < 1.5 && fKind == 1.0 && fH > 9.0 && fH < 21.0 && kHs(fSeed, 193u) < 0.42) {
    // Villa on columns (필로티): the ground floor is the car park, open to the street between
    // the columns. Looked into like the rooms (ray-cast in the bay's frame): a light soffit with
    // LED panels, grey pavers with white bay lines and wheel stops, a car parked nose out in
    // most bays, the back wall 5.6 m in with a tiled dado and, in the entrance bay, the glazed
    // door of the stair hall, the mailboxes and the meter cabinet (street photographs of
    // 서교·연남·망원·북아현 villas). The kit (render/kit/facade.ts) puts real column jackets,
    // the beam and the entrance parts over it.
    float bw = 3.6 + 1.4 * kHs(fSeed, 209u);
    float bx = fU / bw;
    float col = kPulse(fract(bx), 0.0, 0.5 / bw, fwidth(bx));
    float open = (1.0 - col) * step(0.0, fV) * (1.0 - kBand(fV, 2.45, 2.7, fwidth(fV)));
    // [piloti 3D] near the player the car park is real (render/piloti.ts): its bays left open
    // (down to the wall's very foot: where the ground falls away nothing hides a last row of pixels)
    if ((open > 0.5 || fV < 0.02) && kPilotiBuilt(vWP.xz - nW0.xz * 0.6)) discard;
    if (open > 0.001) {
      const float PD = 5.6, PH = 2.45;
      vec3 ro = vec3(fU, fV, 0.0);
      vec3 rv = vec3(rT.x * fUs, rT.y, max(rT.z, 0.03));
      rv.x = abs(rv.x) < 1e-4 ? 1e-4 : rv.x;
      vec3 inv = 1.0 / rv;
      float tB = PD / rv.z;
      float tF = rv.y < 0.0 ? -fV / rv.y : 1e5;
      float tS = rv.y > 0.0 ? (PH - fV) / rv.y : 1e5;
      float tH = min(tB, min(tF, tS));
      float what = tH == tF ? 1.0 : tH == tS ? 2.0 : 0.0; // 0 back wall, 1 floor, 2 soffit, 3 car
      // The entrance bay (no car there): one of the first three bays of the building.
      float eBay = floor(kHs(fSeed, 219u) * 3.0);
      // Cars: the bay the ray enters and the next one along its way. Two boxes each: the body
      // (0-0.92 m, the whole length) and the cabin (0.92-1.46 m, between the pillars).
      vec3 cN = vec3(0.0), cLo = vec3(0.0), cHi = vec3(0.0);
      float cK = 0.0, cBox = 0.0;
      float k0 = floor(bx);
      for (int q = 0; q < 2; q++) {
        float k = k0 + (q == 0 ? 0.0 : sign(rv.x));
        if (k == eBay || k < 0.0 || kHc(fSeed, vec2(k, 0.0), 211u) > 0.74) continue;
        float cx = (k + 0.5) * bw + 0.25 + (kHc(fSeed, vec2(k, 1.0), 212u) - 0.5) * (bw - 2.6);
        for (int bI = 0; bI < 2; bI++) {
          vec3 lo = bI == 0 ? vec3(cx - 0.9, 0.08, 0.5) : vec3(cx - 0.78, 0.92, 1.75);
          vec3 hi = bI == 0 ? vec3(cx + 0.9, 0.92, 4.95) : vec3(cx + 0.78, 1.46, 3.85);
          vec3 t0 = (lo - ro) * inv, t1 = (hi - ro) * inv;
          vec3 tn = min(t0, t1), tx = max(t0, t1);
          float ti = max(max(tn.x, tn.y), tn.z), to = min(min(tx.x, tx.y), tx.z);
          if (ti < to && ti > 0.0 && ti < tH) {
            tH = ti; what = 3.0; cK = k; cBox = float(bI); cLo = lo; cHi = hi;
            cN = ti == tn.z ? vec3(0.0, 0.0, 1.0) : ti == tn.y ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
          }
        }
      }
      vec3 hp = ro + rv * tH;
      float dep = clamp(hp.z / PD, 0.0, 1.0);
      vec3 in_;
      float lit = 0.0; // lamps and lit glass (emissive)
      if (what > 2.5) {
        float cs = kHc(fSeed, vec2(cK, 2.0), 213u);
        // white, silver, black, grey, the odd dark blue or wine red (the colours of Seoul's cars)
        vec3 body = cs < 0.34 ? vec3(0.72, 0.72, 0.7) : cs < 0.56 ? vec3(0.42, 0.43, 0.45) : cs < 0.78 ? vec3(0.025, 0.026, 0.03)
                  : cs < 0.9 ? vec3(0.16, 0.165, 0.17) : cs < 0.96 ? vec3(0.03, 0.05, 0.11) : vec3(0.18, 0.03, 0.04);
        float cx = (cK + 0.5) * bw + 0.25 + (kHc(fSeed, vec2(cK, 1.0), 212u) - 0.5) * (bw - 2.6);
        float lx = abs(hp.x - cx);
        vec3 glassC = mix(vec3(0.03, 0.035, 0.04), vec3(0.12, 0.13, 0.15), clamp((hp.y - 0.92) * 2.0, 0.0, 1.0));
        if (cBox < 0.5) {
          if (cN.z > 0.5) {
            // the nose: grille, headlamps, number plate, bumper
            in_ = body;
            if (hp.y > 0.38 && hp.y < 0.66 && lx < 0.42) in_ = vec3(0.03);
            if (hp.y > 0.6 && hp.y < 0.78 && lx > 0.52 && lx < 0.84) { in_ = vec3(0.6, 0.62, 0.64); lit = 0.25; }
            if (hp.y > 0.27 && hp.y < 0.39 && lx < 0.26) in_ = vec3(0.75, 0.76, 0.74);
            if (hp.y < 0.24) in_ *= 0.55;
          } else if (cN.y > 0.5) in_ = body * 1.05; // bonnet / boot lid
          else {
            // the flank: wheels in their arches, the sill
            float wz = min(abs(hp.z - 1.35), abs(hp.z - 4.15));
            float wr = length(vec2(wz, hp.y - 0.33));
            in_ = wr < 0.32 ? (wr < 0.19 ? vec3(0.2) : vec3(0.02)) : body * 0.8;
            if (wr >= 0.32 && hp.y < 0.2) in_ = vec3(0.03);
          }
        } else {
          // the cabin: glass all round between the pillars, the roof
          in_ = cN.y > 0.5 ? body : glassC;
          if (cN.y < 0.5 && cN.z < 0.5 && abs(hp.z - 2.8) < 0.06) in_ = body * 0.7; // B pillar
          if (cN.z > 0.5 && lx > 0.7) in_ = body * 0.8; // A pillars
        }
        // rounded edges: darker towards the edges of the face that was hit
        vec3 rel = min(hp - cLo, cHi - hp);
        float e = cN.z > 0.5 ? min(rel.x, rel.y) : cN.y > 0.5 ? min(rel.x, rel.z) : min(rel.y, rel.z);
        in_ *= mix(0.5, 1.0, smoothstep(0.0, 0.14, e)) * (0.92 + 0.08 * kN(hp.xz * 5.0));
      } else if (what > 1.5) {
        // soffit: painted concrete, an LED panel over every bay
        in_ = vec3(0.5, 0.5, 0.48) * (0.94 + 0.06 * kN(hp.xz * 2.0));
        float lb = fract((hp.x - 0.25) / bw);
        float panel = step(abs(lb - 0.5) * bw, 0.3) * step(abs(hp.z - 2.9), 0.3);
        in_ = mix(in_, vec3(0.85), panel);
        lit = panel;
      } else if (what > 0.5) {
        // pavers 20 x 20 cm (laid in a grid), white bay lines along the column lines, wheel stops
        vec2 pv = hp.xz / 0.2;
        float j = max(kPulse(pv.x, 0.0, 0.06, 0.1), kPulse(pv.y, 0.0, 0.06, 0.1)) * (1.0 - farF);
        in_ = vec3(0.36, 0.355, 0.35) * (0.9 + 0.2 * kH2(floor(pv) + fSeed)) * (1.0 - 0.35 * j);
        float lb = fract((hp.x - 0.25) / bw) * bw;
        float line = (step(lb, 0.08) + step(bw - 0.08, lb)) * step(0.15, hp.z) * step(hp.z, 5.3);
        in_ = mix(in_, vec3(0.8, 0.8, 0.76), line * 0.85);
        float kb = floor((hp.x - 0.25) / bw);
        float stopX = abs(lb - bw * 0.5);
        if (kb != eBay && hp.z > 5.0 && hp.z < 5.25 && stopX > 0.25 && stopX < 0.85) in_ = vec3(0.12, 0.12, 0.12);
        // oil drips under the cars
        in_ *= 1.0 - 0.25 * smoothstep(0.55, 0.8, kN(hp.xz * 1.7 + fSeed)) * step(1.0, hp.z);
      } else {
        // back wall: render over a tiled dado
        float kb = floor((hp.x - 0.25) / bw);
        float lb = (hp.x - 0.25) - kb * bw;
        in_ = hp.y < 1.05 ? vec3(0.34, 0.33, 0.3) * (1.0 - 0.3 * max(kPulse(hp.x / 0.3, 0.0, 0.04, 0.03), kPulse(hp.y / 0.3, 0.0, 0.04, 0.03)))
                          : vec3(0.5, 0.49, 0.46) * (0.9 + 0.1 * kN(hp.xy * 3.0));
        if (kb == eBay) {
          // the stair hall door: aluminium frame, glass, the lit hall behind; mailboxes and the
          // meter cabinet beside it
          float dx = lb - bw * 0.42;
          if (abs(dx) < 0.55 && hp.y < 2.15) {
            float fr = step(0.47, abs(dx)) + step(2.07, hp.y) + step(abs(dx), 0.025);
            in_ = fr > 0.5 ? vec3(0.55, 0.56, 0.57) : vec3(0.5, 0.48, 0.42);
            lit = fr > 0.5 ? 0.0 : 0.45;
          }
          float mx = lb - bw * 0.42 - 1.15;
          if (mx > 0.0 && mx < 0.8 && hp.y > 1.0 && hp.y < 1.6) in_ = vec3(0.5, 0.51, 0.5) * (1.0 - 0.6 * max(kPulse(mx / 0.2, 0.0, 0.08, 0.04), kPulse((hp.y - 1.0) / 0.2, 0.0, 0.08, 0.04)));
          if (dx < -0.75 && dx > -1.45 && hp.y > 0.6 && hp.y < 1.9) in_ = vec3(0.6, 0.61, 0.62) * (1.0 - 0.5 * step(abs(dx + 1.1), 0.012));
        }
      }
      // Daylight comes in from the open side and fades towards the back; the lamps are on after
      // dark (and in the dim back by day).
      float occ = mix(0.78, 0.26, smoothstep(0.0, 1.0, dep)) * (what > 1.5 && what < 2.5 ? 0.7 : 1.0);
      fCol = mix(fCol, in_ * occ, open);
      // (light bounced in off the street and the cars keeps the shaded side readable by day)
      fEmis = (vec3(1.0, 0.97, 0.9) * lit * (0.2 + 1.6 * uNight) + in_ * occ * (0.14 + 0.3 * uNight)) * open;
      // (inside, out of the sun: the normal turned down so the sun on the front does not light it)
      fNt = mix(fNt, normalize(vec3(0.0, -0.75, 0.66)), open);
      fRough = mix(fRough, what > 2.5 ? 0.35 : 0.9, open);
    }
  } else if (fV >= fBase && fFen > 2.5) {
    // Glass curtain wall (the tall newer office towers, some 2000s-2010s shop blocks): tinted
    // panels in an aluminium grid, opaque spandrel band at each slab or glass all the way, some
    // with vertical mullion caps standing proud; office floors lit as a whole at night.
    // Tint (material bits): blue-green, grey, silver mirror, bronze, green, dark blue, clear, gold.
    float pv = kHs(fSeed, 127u);
    float pw = colW > 0.0 && fP2.r > 0.0 ? colW : pv < 0.2 ? 0.9 + pv : pv < 0.75 ? 1.2 + (pv - 0.2) * 0.8 : 1.5 + (pv - 0.75) * 1.2;
    float cu = fU;
    if (fPt > 0.5) {
      // (whole panes from end to end of the stretch; a stair's narrow ones)
      float sw = fSeg.y - fSeg.x;
      // (towers: half a room, a pane between two fins, a shop window)
      float wantW = fPt < 2.5 ? 1.0 : pw;
      if (fPt > 7.5) wantW = fPt < 8.5 ? sw / max(1.0, floor(sw / (fPtT > 7.5 ? 3.0 : 3.3) + 0.5)) * 0.5 : fPt < 9.5 ? 1.5 : 2.5;
      pw = sw / max(1.0, floor(sw / wantW + 0.5));
      cu = fU - fSeg.x;
    }
    vec2 cg = vec2(cu / pw, (fV - fGr) / floorH);
    vec2 cgw = fwidth(cg);
    // Surveyed rows: flags 1 proud caps, 2 glass all the way (no spandrel band).
    float fFl = floor(fP4.a * 255.0 + 0.5);
    float capW = (fTab > 0.5 ? mod(fFl, 2.0) > 0.5 : kHs(fSeed, 137u) < 0.3) ? 0.09 : 0.035;
    float spanOn = (fTab > 0.5 ? mod(floor(fFl / 2.0), 2.0) > 0.5 : kHs(fSeed, 133u) < 0.35) ? 0.0 : 1.0;
    float frm = clamp(kPulse(cg.x, 0.0, capW, cgw.x) + kPulse(cg.y, 0.0, 0.03, cgw.y) + spanOn * kPulse(cg.y, 0.24, 0.265, cgw.y), 0.0, 1.0) * (1.0 - farF * 0.7);
    if (fPt > 7.5) {
      spanOn = fPt > 8.5 && fPt < 9.5 ? spanOn : 0.0;
      capW = fPt > 8.5 && fPt < 9.5 ? 0.09 : 0.03;
      frm = clamp(kPulse(cg.x, 0.0, capW, cgw.x) + kPulse(cg.y, 0.0, fPt > 10.5 ? 0.08 : 0.03, cgw.y), 0.0, 1.0) * (1.0 - farF * 0.7);
    }
    float span = spanOn * kPulse(cg.y, 0.03, 0.24, cgw.y) * (1.0 - frm);
    // blades: aluminium slats across the glass, 0.42 m apart, each with its shadow on the glass
    float blade = 0.0;
    float bladeS = fPtT > 7.5 ? 1.1 : 0.42;
    if (fPt > 5.5 && fPt < 6.5) {
      float by = fV / bladeS, bw = fVw / bladeS;
      blade = kPulse(by, 0.0, fPtT > 7.5 ? 0.12 : 0.3, bw) * step(fV, fTop);
      // (few and dark: in runs, some stretches of the wall without)
      if (fPtT > 7.5) blade *= step(0.35, kHc(fSeed, vec2(floor(cu / 4.4), floor(floor(by) / 3.0)), 943u));
      frm *= 1.0 - blade;
      span *= 1.0 - blade;
    }
    float glassC = (1.0 - frm) * (1.0 - span) * (1.0 - blade);
    vec3 tintG = fMat < 0.5 ? vec3(0.27, 0.37, 0.47) : fMat < 1.5 ? vec3(0.36, 0.38, 0.4) : fMat < 2.5 ? vec3(0.55, 0.58, 0.6)
               : fMat < 3.5 ? vec3(0.44, 0.34, 0.25) : fMat < 4.5 ? vec3(0.3, 0.46, 0.36) : fMat < 5.5 ? vec3(0.17, 0.23, 0.34)
               : fMat < 6.5 ? vec3(0.52, 0.58, 0.58) : vec3(0.58, 0.48, 0.3);
    if (fTab > 0.5 && fP1.a > 0.5) tintG = pow(fP1.rgb, vec3(2.2)) * 1.4;
    // Mirror glass (silver, gold): little of the room shows, much of the sky.
    float mirrorG = fMat > 1.5 && fMat < 2.5 || fMat > 6.5 ? 1.0 : 0.0;
    // Open-plan office floor: one room spans 6 panes.
    float pI = floor(floor(cg.x) / 6.0);
    vec2 cell = vec2((floor(cg.x) - pI * 6.0 + fract(cg.x)) / 6.0, clamp((fract(cg.y) - 0.265) / 0.735, 0.0, 1.0));
    // (the pane: its floor, its place on the front, its roller blind)
    vec2 pane = floor(cg);
    vec2 pw2 = vec2((fract(cg.x) - capW) / (1.0 - capW), cell.y);
    float back;
    float roomF = K_ROOM_FADE(max(cgw.x, cgw.y));
    float detP = 1.0 - smoothstep(0.03, 0.2, max(cgw.x, cgw.y));
    float rSeed = pI * 1.3 + pane.y * 7.1 + fSeed;
    vec3 room = roomF > 0.001 ? mix(kShell(cell, rT, vec3(pw * 6.0, floorH * 0.73, 9.0), rSeed, true, detP), vec3(0.6, 0.59, 0.57), farR) : vec3(0.0);
    if (roomF < 0.999) room = mix(kRoom(cell, rT, vec3(pw * 6.0, floorH * 0.73, 9.0), rSeed, 1.0, back), room, roomF);
    vec4 drape = kDrape(pw2, pw, fSeed, pane, true, cgw / vec2(1.0, 0.735), detP);
    // night window lighting (render/nightlight.ts uNightMix.x: the share of offices at work)
    vec4 lr = kLitRoom(fSeed, pane.y, 0.0, pI, uNightMix.x, true);
    // (far away a room is a pixel or less: then the mean of the lit share)
    float lit = mix(lr.a, uNightMix.x * 0.9, smoothstep(0.5, 1.1, max(cgw.x / 6.0, cgw.y)));
    vec3 inside = mix(mix(room, min(kLamplit(room), 0.9 + 1.5 * lr.a), uNight), drape.rgb * mix(1.0, 0.55, uNight), drape.a * mix(1.0, 0.75, farR)) * mix(vec3(1.0), lr.rgb, uNight);
    float level = mix(mix(0.05, 0.16, drape.a), KTA_OFFICE * 1.05 * lit + 0.012, uNight);
    float fr3 = max(fres, mix(0.32, 0.62, mirrorG));
    level *= 1.0 - 0.7 * mirrorG * (1.0 - uNight);
    // Proud caps: the side of each cap facing away from the light falls in shadow.
    float capSide = capW > 0.05 ? kPulse(cg.x, capW * 0.5, capW, cgw.x) * (1.0 - farF) : 0.0;
    fCol = mix(vec3(0.02), frameC * (1.0 - 0.45 * capSide), frm);
    fCol = mix(fCol, tintG * 0.12, span);
    fRough = mix(0.06, 0.4, frm);
    if (fPt > 1.5 && fPt < 2.5) {
      // A stair hall: the landings and the flights between them a metre behind the glass.
      float hw = (fSeg.y - fSeg.x);
      vec2 sp = vec2(clamp((fU - fSeg.x + fUs * rT.x / max(rT.z, 0.2) * 1.1) / hw, 0.0, 1.0), cg.y + rT.y / max(rT.z, 0.2) * 1.1 / floorH);
      float sf = fract(sp.y), aw = max(cgw.y, 0.01);
      float fl = min(abs(sf - 0.5 * sp.x), min(abs(sf - 1.0 + 0.5 * sp.x), abs(sf - 1.0 - 0.5 * sp.x)));
      float rise = max(1.0 - smoothstep(0.05, 0.05 + aw, fl), 1.0 - smoothstep(0.045, 0.045 + aw, min(sf, 1.0 - sf)));
      room = mix(vec3(0.66, 0.65, 0.62) * (0.75 + 0.25 * sf), vec3(0.2, 0.2, 0.21), rise * (1.0 - farF));
      inside = room * mix(vec3(1.0), vec3(0.95, 0.97, 1.0), uNight);
      level = mix(0.12, KTA_OFFICE * 0.55, uNight);
      fr3 *= 0.75;
    }
    fNt = capSide > 0.0 ? normalize(vec3(0.6 * capSide, 0.0, 1.0)) : vec3(0.0, 0.0, 1.0);
    // (by day coated glass gives back half the sky at most, and all of it only along the wall: the
    // towers of the street photographs stand darker than the sky they mirror)
    float fGl = mix(mix(mix(0.5, 0.85, mirrorG), 1.0, smoothstep(0.35, 0.95, fres)), 1.0, uNight);
    fEmis = (inside * level * mix(tintG, vec3(0.5) + tintG * 0.9, uNight) * (1.0 - fr3) + skyRefl * kPaneTone(fSeed, pane, pw2.y, 1.0 - farR) * tintG * fr3 * 1.6 * fGl) * glassC + skyRefl * tintG * fr3 * 1.2 * fGl * span;
    if (blade > 0.0) {
      fCol = mix(fCol, fPtT > 7.5 ? vec3(0.05, 0.055, 0.06) : vec3(0.5, 0.51, 0.51), blade);
      fRough = mix(fRough, 0.45, blade);
      float bl = fract(fV / bladeS) / 0.3;
      fNt = normalize(mix(fNt, vec3(0.0, bl - 0.35, 1.0), blade * (1.0 - farF)));
      fEmis *= 1.0 - blade;
    }
    // Towers (core massing tower, the parts of render/kit/facade.ts planTier).
    if (fPt > 7.5 && fPt < 8.5) {
      // Room by room a box of metal round the window: two panes and beside them a panel leaning
      // in, on the left or the right; under it a sloping sill. Or white piers that swell and thin.
      float two = cu / (pw * 2.0), ix = floor(two + 1e-3), x = two - ix, iy = floor(cg.y), y = cg.y - iy, xw = cgw.x * 0.5;
      float win, lean = 0.0, sill = 0.0;
      vec3 skin;
      if (fPtT > 7.5) {
        float t0 = abs(fract(cg.y * 0.5 + ix * 0.5) * 2.0 - 1.0), t1 = 1.0 - t0;
        float a = 0.12 + 0.18 * t0, c = 0.88 - 0.18 * t1;
        win = smoothstep(a - xw, a + xw, x) * (1.0 - smoothstep(c - xw, c + xw, x));
        lean = x < 0.5 ? -(1.0 - smoothstep(0.0, a, x)) * 0.5 - 0.25 : (smoothstep(c, 1.0, x)) * 0.5 + 0.25;
        win *= 1.0 - kPulse(cg.y, 0.0, 0.06, cgw.y) * 0.5;
        skin = vec3(0.72, 0.72, 0.7);
      } else {
        float side = step(0.5, kH2(vec2(ix * 1.7 + iy, fSeed + iy * 0.37)));
        float q = side > 0.5 ? 1.0 - x : x; // the panel from 0.06 to 0.42 on one side
        win = smoothstep(0.42 - xw, 0.42 + xw, q) * (1.0 - smoothstep(0.93 - xw, 0.93 + xw, q)) * kPulse(cg.y, 0.17, 0.93, cgw.y);
        lean = (side > 0.5 ? 1.0 : -1.0) * -0.75 * step(0.05, q) * step(q, 0.42);
        sill = kPulse(cg.y, 0.04, 0.17, cgw.y);
        skin = mix(vec3(0.5, 0.52, 0.54), vec3(0.4, 0.42, 0.45), kH2(vec2(ix, iy * 3.0 + fSeed)));
        skin *= 1.0 - 0.45 * kPulse(cg.y, 0.93, 1.0, cgw.y);
      }
      vec3 metal = skin;
      fCol = mix(metal, fCol, win);
      fEmis *= win;
      fRough = mix(0.38, fRough, win);
      vec3 nn = normalize(vec3(lean, sill * 0.9, 1.0));
      fNt = normalize(mix(nn, fNt, win));
    } else if (fPt > 9.5 && fPt < 10.5) {
      // louvres
      float lb = kPulse(fV / 0.25, 0.0, 0.45, fVw / 0.25);
      fCol = mix(vec3(0.05), vec3(0.3, 0.31, 0.32), mix(lb, 0.45, farF));
      fEmis = vec3(0.0);
      fRough = 0.6;
      fNt = normalize(vec3(0.0, 0.5 * lb * (1.0 - farF), 1.0));
    } else if (fPt > 10.5) {
      // shop floors behind clear glass: lit all day, a poster here and there
      vec2 pc = vec2(floor(cu / (pw * 2.0)), floor(cg.y));
      vec2 pq = vec2(fract(cu / (pw * 2.0)), fract(cg.y));
      float ph = kH2(pc * vec2(3.1, 7.7) + fSeed);
      float poster = step(0.6, ph) * kBand(pq.x, 0.12, 0.88, cgw.x * 0.5) * kBand(pq.y, 0.2, 0.9, cgw.y);
      vec3 hue = ph < 0.79 ? vec3(0.62, 0.2, 0.17) : ph < 0.86 ? vec3(0.78, 0.74, 0.66) : ph < 0.93 ? vec3(0.14, 0.26, 0.36) : vec3(0.72, 0.56, 0.2);
      hue = mix(hue, hue.bgr * 0.6 + 0.25, step(0.55, fract(pq.x * 1.3 + pq.y * 0.7 + ph * 5.0)));
      // (the lit floor behind: lamps in rows under the slab, racks and people dark against it)
      float dz = clamp(rT.y / max(rT.z, 0.2) * 0.35, -0.3, 0.3);
      float hy = clamp(pq.y + dz * 0.2, 0.0, 1.0), rk = kH1(floor((cu + rT.x / max(rT.z, 0.2) * 1.2) / 0.85) * 1.9 + pc.y * 7.3 + fSeed);
      vec3 hall = mix(vec3(0.16, 0.145, 0.13), vec3(0.5, 0.48, 0.44), smoothstep(0.1, 0.95, hy));
      hall += vec3(0.9, 0.86, 0.78) * kBand(hy, 0.86, 0.9, cgw.y) * (1.0 - farF * 0.8);
      hall *= 1.0 - 0.6 * step(hy, 0.16 + 0.34 * rk) * step(0.35, rk) * (1.0 - farF * 0.7);
      fEmis = (hall * mix(0.24, KTA_OFFICE * 1.1 * max(uNightMix.x, 0.35), uNight) * (1.0 - fr3) + skyRefl * fr3 * 0.9) * glassC;
      fCol = mix(fCol, hue * 0.8, poster * 0.85);
      fEmis = mix(fEmis, fEmis * 0.35 + hue * mix(0.16, KTA_OFFICE * 0.35, uNight), poster);
    }
    if (fPt > 6.5 && fPt < 7.5) {
      // the frame of the signs: two posts and rungs of white tube over the glass
      float lx = (fU - fSeg.x) / (fSeg.y - fSeg.x), lw = fwidth(lx), ly = (fV - fGr) / 1.1;
      float tube = max(max(kBand(lx, 0.02, 0.14, lw), kBand(lx, 0.86, 0.98, lw)), kPulse(ly, 0.0, 0.09, fVw / 1.1));
      float d1 = abs(fract(ly) - lx);
      tube = max(tube, (1.0 - smoothstep(0.04, 0.05 + lw, d1)) * step(0.5, fract(ly * 0.5)));
      fCol = mix(fCol * 0.6, vec3(0.52, 0.53, 0.52), tube);
      fEmis *= 1.0 - tube;
      fRough = mix(fRough, 0.6, tube);
    }
    // [glass damage] curtain-wall panes (render/glassfx.ts)
    {
      float g0 = spanOn > 0.5 ? 0.265 : 0.03;
      vec2 ci = floor(cg);
      glG = fPt > 0.5 ? 0.0 : glassC; glF = vec2(fU, fV); glC = vec2(pw, floorH); glO = fGr; glK = 2.0;
      glR = vec4((ci.x + capW) * pw, fGr + floorH * (ci.y + g0), (ci.x + 1.0) * pw, fGr + floorH * (1.0 + ci.y));
      glI = inside * max(level, 0.04);
    }
  } else if (fV >= fBase || gfl) {
    // Inside the kitbash ring real surrounds, sills, bars and outdoor units stand on the wall
    // (render/kit/facade.ts): fade the painted ones out under them.
    float kitK = uKitRing.y > 0.0 && fFen < 0.5 ? 1.0 - smoothstep(uKitRing.x, uKitRing.y, distance(vWP, kCamB)) : 0.0;
    // (a tall building's entrance floor stays painted: render/groundfloor.ts KIT_MAX)
    if (gfl && fH > 17.2 && (fZone < 4.5 || fZone > 5.5)) kitK = 0.0;
    float winW = 0.40 + kHs(fSeed, 43u) * 0.32;
    float winH = 0.42 + kHs(fSeed, 59u) * 0.2;
    // Housing alleys: smaller windows, 15-30 % of the wall in glass.
    if (fZone < 1.5 && fKind != 6.0) { winW = 0.36 + kHs(fSeed, 43u) * 0.26; winH = 0.4 + kHs(fSeed, 59u) * 0.16; }
    // Shopping streets and offices: wide bands of glazing. Workshops: small windows.
    if (fZone < 3.5 && (fZone > 1.5 || fKind == 6.0)) { winW = min(0.92, winW + 0.26); winH += 0.08; }
    else if (fZone > 3.5 && fZone < 4.5) { winW *= 0.8; winH *= 0.85; }
    // Classrooms: wide windows filling each bay. Campus: big lecture-room and studio glazing.
    else if (fZone > 5.5 && fZone < 6.5) { winW = 0.86; winH = 0.5; }
    // Campus painted halls: continuous ribbon windows (bays meet at a thin mullion); brick halls
    // keep punched openings.
    else if (fZone > 6.5) { winW = fBrick > 0.5 ? 0.6 + kHs(fSeed, 43u) * 0.2 : 0.97; winH = 0.44 + kHs(fSeed, 59u) * 0.1; }
    // Apartments: the glazed balcony runs nearly the width of every bay. Factories: few, small.
    // By era: the 1970s-80s balconies glazed later in narrower frames, the 2000s full bays, the
    // 2010s floor-to-ceiling glass behind glass balustrades; the corridor face of a corridor block
    // is one open gallery a storey (aptCorr), the gable ends blank.
    float aptCorr = 0.0;
    if (fKind == 5.0) {
      winW = fEra < 0.5 ? 0.8 : fEra < 1.5 ? 0.88 : fEra < 2.5 ? 0.94 : 0.62;
      winH = fEra < 0.5 ? 0.52 : fEra < 1.5 ? 0.58 : fEra < 2.5 ? 0.66 : 0.46;
      if (fEra > 2.5 && nW0.z < -0.3) { aptCorr = 1.0; winW = 1.0; winH = 0.6; }
      if (fAptGab > 0.5) winW = 0.0;
    }
    else if (fKind == 7.0) { winW = 0.34; winH = 0.3; }
    // Ribbon windows: the bays meet at a thin mullion, a band of glass along every storey over a
    // solid spandrel band. Fins: tall glazing strips deep between vertical piers, a dark
    // spandrel panel between the storeys. Granite: smaller openings, deep-set.
    if (fFen > 0.5 && fFen < 1.5) { winW = 0.975; winH = 0.5 + 0.14 * kHs(fSeed, 59u); }
    else if (fFen > 1.5) { winW = 0.56 + 0.16 * kHs(fSeed, 43u); winH = 0.66; }
    else if (fMat > 6.5 && fZone > 1.5 && fKind != 5.0) { winW = 0.42 + 0.22 * kHs(fSeed, 43u) + (fH > 30.0 ? 0.12 : 0.0); winH = 0.48 + 0.14 * kHs(fSeed, 59u) + (fH > 30.0 ? 0.06 : 0.0); }
    if (fPub) {
      float p43 = kHs(fSeed, 43u), p59 = kHs(fSeed, 59u);
      if (fForm < 0.5) { winW = 0.62 + 0.16 * p43; winH = 0.5 + 0.08 * p59; }
      else if (fForm < 1.5) { winW = 0.93; winH = 0.46 + 0.08 * p59; }
      else if (fForm < 2.5) { winW = 0.5 + 0.12 * p43; winH = 0.64; }
      else { winW = 0.34 + 0.1 * p43; winH = 0.6; }
    }
    if (fP2.b > 0.0) winW = fP2.b;
    if (fP2.a > 0.0) winH = fP2.a;
    // The stair of a walk-up shows on the front: the first bay has a tall narrow window at
    // every half landing.
    float stairB = step(floor(gp.x), 0.5) * step(fZone, 2.5) * step(fH, 24.0) * step(fKind, 4.5) * step(kHs(fSeed, 217u), 0.7) * step(fFen, 0.5) * (1.0 - fTab);
    float wS = 0.3;     // the sill, in storeys
    float fCh = floorH; // the height of the cell
    float gfD = 99.0;   // from the entrance (m along the wall; the bay's middle)
    bool gfLob = false;
    bool fBigL = fZone > 4.5 && fZone < 5.5 && fH > 7.0; // the front hall of a public building
    if (gfl) {
      // The ground floor of a wall with no shop: the same choices as render/groundfloor.ts
      // groundWin and plinth (kept in step with it).
      stairB = 0.0;
      fCh = fGr;
      float gk = floor(gp.x);
      float hk = kHc(fSeed, vec2(gk, 0.0), 803u);
      bool st = fGfC > 1.5;
      bool gfDoor = fGfC > 2.5;
      bool lobW = gfDoor && fGfG > 2.5;
      if (gfDoor) gfD = (mod(gk - fGfK + 16.0, 32.0) - 16.0) * colW;
      float wm = 0.0, ws = 0.0, hm = 0.0;
      bool civ = (fZone > 2.5 && fZone < 3.5 && !fHome) || fZone > 4.5 || fKind == 6.0 || fKind == 3.0;
      if (civ) { if (hk < (fForm > 2.5 ? 0.3 : st ? 0.85 : 0.6)) { wm = winW * colW; ws = 0.9; hm = 1.6; } }
      else if (fZone > 3.5 || fKind == 7.0) { if (hk < 0.5) { wm = 1.4; ws = fGr - 1.3; hm = 0.7; } }
      else if (fH <= fGr + 0.3 * floorH + 0.9) { if (hk < (st ? 0.8 : 0.5)) { wm = 1.3; ws = 0.95; hm = 1.15; } }
      else if (fZone > 1.5) {
        if (hk < (st ? 0.3 : 0.2)) { wm = 0.9; ws = 1.7; hm = 0.6; }
        else if (st && hk < 0.6) { wm = 1.2; ws = 1.0; hm = 1.2; }
      } else if (kHs(fSeed, 801u) < 0.25) { if (hk < (st ? 0.7 : 0.4)) { wm = 1.1; ws = 0.22; hm = 0.42; } }
      else if (hk < (st ? 0.35 : 0.25)) { wm = 0.8; ws = 1.55; hm = 0.6; }
      else if (hk < (st ? 0.75 : 0.4)) { wm = 1.2; ws = 1.0; hm = 1.15; }
      wm = min(wm, colW * 0.96);
      hm = min(hm, min(fGr - 0.25, fH - 0.95) - ws);
      if (hm < 0.3) wm = 0.0;
      if (lobW) {
        if (abs(gfD) < (fBigL ? max((fH > 20.0 ? 2.2 : 1.2) * colW, 3.4) : 2.2)) { gfLob = true; wm = 0.94 * colW; ws = 0.04; hm = min(fGr - 0.45, fBigL ? 3.4 : 2.9) - 0.04; }
      } else if (gfDoor) {
        if (abs(gfD) < 1.0 + wm * 0.5) wm = 0.0;
        if (fGfG > 0.5 && abs(gfD - (fGfG < 1.5 ? 2.0 : -2.0) * colW) < 1.65 + wm * 0.5) wm = 0.0;
      }
      winW = wm / colW; winH = max(hm, 0.3) / fGr; wS = ws / fGr;
      // the foot of the wall: a granite band, or a coat of light paint against the splashes
      float pH = fKind < 1.5 && (fZone < 1.5 || (fZone < 2.5 && fH >= 6.5)) ? 0.55 : (fZone > 1.5 && fZone < 3.5) || fKind == 6.0 ? 0.45 : fZone < 5.5 ? 0.3 : 0.0;
      float p743 = kHs(fSeed, 743u);
      if (kHs(fSeed, 741u) < pH) {
        float p745 = kHs(fSeed, 745u);
        vec3 pc = p745 < 0.45 ? vec3(0.42, 0.42, 0.41) : p745 < 0.7 ? vec3(0.43, 0.4, 0.36) : p745 < 0.9 ? vec3(0.27) : vec3(0.1);
        pc *= (0.9 + 0.2 * kN(vec2(fU * 7.0, fV * 7.0))) * (1.0 - 0.35 * kPulse(fU / 0.9, 0.0, 0.012, gw.x * colW / 0.9) * (1.0 - farF));
        fCol = mix(fCol, pc, kBand(fV, -1.0, 0.55 + 0.35 * p743, fVw));
      } else if (fKind < 1.5 && fZone < 1.5 && kHs(fSeed, 817u) < 0.6) {
        fCol = mix(fCol, vec3(0.5, 0.49, 0.46) * (0.82 + 0.25 * kN(vec2(fU * 2.0, fV * 3.0) + fSeed)), kBand(fV, -1.0, 0.5 + 0.4 * p743, fVw) * 0.85);
      }
      // a round vent high on a blank bay now and then
      if (wm < 0.01 && abs(gfD) > 2.0 && kHc(fSeed, vec2(gk, 0.0), 809u) < 0.3) {
        float vr = length(vec2((gp.x - gk - 0.5) * colW - 0.35, fV - min(fGr - 0.45, 2.35)));
        fCol = mix(fCol, vec3(0.5, 0.5, 0.49) * (vr < 0.065 ? 0.35 : 1.0), (1.0 - smoothstep(0.085, 0.085 + fVw, vr)) * (1.0 - farF));
      }
    }
    if (fForm > 2.5 && !gfl && kHc(fSeed, vec2(floor(gp.x), 0.0), 839u) < 0.6) winW = 0.0;
    float frost = 0.0; // the bathroom's obscured glass
    if (fHome && !gfl && stairB < 0.5) {
      // The windows of the flats, bay by bay and the same on every storey: kit/facade.ts homeWin
      // (kept in step with it).
      float hkb = floor(gp.x);
      float hm5 = mod(hkb + floor(kHs(fSeed, 825u) * 5.0), 5.0);
      float hr = kHc(fSeed, vec2(hkb, 0.0), 827u);
      float hd = min(2.3, floorH - 0.35), sl = 0.3 * floorH, hw = 0.0;
      if (hm5 > 1.5 && hm5 < 2.5) { if (fGfC == 1.0 || hr < 0.75) { hw = 0.65; sl = hd - 0.6; frost = 1.0; } }
      else if (hm5 < 0.5 && fGfC != 1.0) hw = 2.1 + 0.3 * kHs(fSeed, 831u);
      else if (fGfC == 1.0 ? hm5 < 0.5 || (hm5 > 2.5 && hm5 < 3.5 && hr < 0.4) : hm5 < 3.5 || hr <= 0.5) { hw = 1.5 + 0.3 * kHs(fSeed, 829u); sl += 0.12 * kHs(fSeed, 833u); }
      // (whole under the roof, or not at all)
      if (fGr + (floor(gp.y) - 1.0) * floorH + hd > fH - 0.899) hw = 0.0;
      winW = hw / colW; wS = sl / floorH; winH = (hd - sl) / floorH;
    }
    if (fSeg.y > 0.0) stairB = 0.0;
    if (stairB > 0.5) { gp.y += 0.5; winW = 0.26; winH = 0.62; }
    if (!gfl && fSmall > 0.5) {
      // Side walls: one small window to a bay (a stair, a washroom, a kitchen), the same place on
      // every storey, some bays without; blank panels have none.
      float bk = floor(gp.x), q = kHc(fSeed, vec2(bk, fSeg.x * 3.0), 941u);
      float wm = q < 0.4 ? 0.8 : q < 0.78 ? 1.15 : 0.55;
      winW = fPt > 2.5 && fPt < 3.5 && (q < 0.9 || bk < 0.5) ? wm / colW : 0.0;
      winH = q < 0.4 ? 0.42 : q < 0.78 ? 0.36 : 0.2;
      wS = q < 0.78 ? 0.3 : 0.52;
    } else if (!gfl && fSeg.y > 0.0) {
      // (a window the end of the stretch would cut is not there)
      float bx = floor(gp.x);
      if ((bx + 0.5 - winW * 0.5) * colW < fSeg.x - 0.02 || (bx + 0.5 + winW * 0.5) * colW > fSeg.y + 0.02) winW = 0.0;
    }
    float cov = kPulse(gp.x, 0.5 - winW * 0.5, 0.5 + winW * 0.5, gw.x)
              * kPulse(gp.y, wS, wS + winH, gw.y)
              * step(0.9, fTop - fV);
    // Wall thickness: the glass sits 12-28 cm back in the opening. Seen at an angle, the ray
    // reaches the glass plane shifted, and where the shift leaves the opening it meets the
    // reveal: the soffit (dark), the sill (lit from above) or a side jamb.
    float roomF = K_ROOM_FADE(max(gw.x, gw.y));
    float revD = (fFen > 1.5 || fForm > 1.5 ? 0.4 + 0.25 * kH1(fSeed * 14.3) : fFen > 0.5 ? 0.06 + 0.08 * kH1(fSeed * 14.3) : fMat > 6.5 ? 0.2 + 0.15 * kH1(fSeed * 14.3) : 0.12 + 0.16 * kH1(fSeed * 14.3)) * (1.0 - farF);
    vec2 gpG = gp + rT.xy * (revD / max(rT.z, 0.12)) / vec2(colW, fCh);
    // (edges of the reveal filtered over the pixel footprint like the opening itself)
    vec2 c0 = floor(gp);
    float inG = kPulse(gpG.x, 0.5 - winW * 0.5, 0.5 + winW * 0.5, gw.x) * kPulse(gpG.y, wS, wS + winH, gw.y)
              * kBand(gpG.x, c0.x, c0.x + 1.0, gw.x) * kBand(gpG.y, c0.y, c0.y + 1.0, gw.y);
    float jamb = cov * (1.0 - inG);
    float fyG = fract(gpG.y);
    float jShade = mix(mix(0.66, 0.42, kBand(fyG, wS + winH, 2.0, gw.y)), 0.95, kBand(fyG, -1.0, wS, gw.y));
    float frameW = (1.0 - farR) * (1.0 - kPulse(gpG.x, 0.5 - winW * 0.44, 0.5 + winW * 0.44, gw.x)
              * kPulse(gpG.y, wS + winH * 0.04, wS + winH * 0.96, gw.y)) * cov * inG;
    float glassA = cov * inG - frameW;
    // Rain streaks washing down from the window sills.
    {
      float fy = fract(gp.y);
      float sx = kPulse(gp.x, 0.5 - winW * 0.5, 0.5 + winW * 0.5, gw.x);
      float st = kN(vec2(fU * 9.0, floor(gp.y) * 3.1 + fSeed));
      float wash = sx * smoothstep(0.3, 0.02, fy) * step(fy, wS) * smoothstep(0.35, 0.8, st) * (1.0 - cov) * (1.0 - farF);
      fCol *= 1.0 - 0.22 * wash;
      // Sill nose: a lit lip just under the opening and its shadow on the wall below.
      float sill = sx * kPulse(fy, max(wS - 0.03, 0.0), wS, gw.y) * (1.0 - farR) * (1.0 - kitK);
      float sillSh = sx * kPulse(fy, max(wS - 0.1, 0.0), max(wS - 0.03, 0.0), gw.y) * (1.0 - farR) * (1.0 - kitK);
      fCol = mix(fCol, fCol * 1.18, sill) * (1.0 - 0.3 * sillSh);
    }
    // Brick fronts: a stone lintel over and a sill under every opening. Housing: the outdoor
    // unit of the air conditioner on brackets under some windows (over a shop the first row's
    // place is the sign's: kit/facade.ts too).
    {
      float fy = fract(gp.y);
      float sxw = kPulse(gp.x, 0.5 - winW * 0.56, 0.5 + winW * 0.56, gw.x) * step(0.9, fTop - fV);
      float stone = sxw * (kPulse(fy, wS + winH, wS + winH + 0.055, gw.y) + kPulse(fy, max(wS - 0.055, 0.0), wS, gw.y)) * fBrick * (1.0 - farF) * (1.0 - kitK);
      fCol = mix(fCol, vec3(0.4, 0.39, 0.37) * (0.85 + 0.2 * kN(vec2(fU * 3.0, fV * 3.0))), stone * (1.0 - cov));
      float acS = kHc(fSeed, floor(gp), 71u);
      if ((fZone < 1.5 ? acS < 0.14 : fZone < 2.5 && fH <= 24.0 && acS < 0.2) && !gfl && !(shop && gp.y < 2.0) && stairB < 0.5 && kitK < 0.999 && fAptGab < 0.5 && aptCorr < 0.5) {
        vec2 ap = vec2((fract(gp.x) - 0.5) * colW + (acS - 0.1) * 3.0, fy * floorH - 0.28);
        float box = kPulse(ap.x, -0.4, 0.4, 0.01) * kPulse(ap.y, 0.0, 0.56, 0.01) * (1.0 - farF) * step(0.9, fTop - fV) * (1.0 - kitK);
        if (box > 0.001) {
          float fan = 1.0 - smoothstep(0.19, 0.21, length(ap - vec2(-0.1, 0.28)));
          float grille = 0.75 + 0.25 * kPulse(ap.y / 0.035, 0.5, 1.0, gw.y * floorH / 0.035);
          vec3 ac = mix(vec3(0.46, 0.46, 0.44), vec3(0.1) * grille, fan);
          ac *= 1.0 - 0.3 * kPulse(ap.y, 0.0, 0.03, 0.005);
          fCol = mix(fCol, ac, box);
          fNt = mix(fNt, vec3(0.0, 0.0, 1.0), box);
        }
      }
    }
    fCol = mix(fCol, wcol * jShade, jamb);
    fNt = mix(fNt, vec3(0.0, 0.0, 1.0), jamb);
    if (glassA > 0.001) {
      // Work rooms span 2-4 windows, homes one or two (a room a window); depth 4.5-7.5 m.
      bool work = !fHome && fKind != 5.0 && (fZone > 1.5 || fKind == 6.0);
      float nRoom = fHome ? 1.0 : work ? 2.0 + floor(kH1(fSeed * 15.1) * 3.0) : 1.0 + floor(kH1(fSeed * 15.1) * 2.0);
      float wx = floor(gpG.x);
      float roomI = floor(wx / nRoom);
      vec2 cell = vec2((wx - roomI * nRoom + fract(gpG.x)) / nRoom, fract(gpG.y));
      float back;
      vec2 wc = floor(gpG);
      float rs = kH2(vec2(roomI, wc.y) + fSeed * 0.37);
      vec3 rSize = vec3(colW * nRoom, fCh, 4.5 + 3.0 * kH1(fSeed * 16.7));
      float detW = 1.0 - smoothstep(0.03, 0.2, max(gw.x, gw.y));
      vec3 room = roomF > 0.001 ? mix(kShell(cell, rT, rSize, rs * 97.0, work, detW), vec3(0.6, 0.57, 0.53), farR) : vec3(0.0);
      float rKind = work ? 1.0 : 0.0;
#if KTA_INTERIOR >= 1
      if (uRoomHQ > 0.5) rKind = 0.0; // (the baked rooms are picked by district: kILayer)
#endif
      if (roomF < 0.999) room = mix(kRoom(cell, rT, rSize, rs * 97.0, rKind, back), room, roomF);
      vec2 wIn = vec2((fract(gpG.x) - 0.5) / winW + 0.5, (cell.y - wS) / winH);
      vec4 drape = gfLob ? vec4(0.0) : kDrape(wIn, winW * colW, fSeed, wc, work, gw / vec2(winW, winH), detW);
      // night window lighting (render/nightlight.ts): the share of lit rooms by the building's use
      // and the hour, by the floor in offices and by the flat at home, a television's flicker in
      // some living rooms.
      float occ = (fZone > 2.5 && fZone < 3.5 && !fHome) || fKind == 6.0 ? uNightMix.x : fZone > 1.5 && fZone < 2.5 && !fHome ? mix(uNightMix.x, uNightMix.y, 0.5) : uNightMix.y;
      vec4 lr = kLitRoom(fSeed, wc.y, floor(wx / 3.0), roomI, occ, work);
      if (gfLob) lr = vec4(1.0, 0.93, 0.82, 1.0);
      float tv = work ? 0.0 : lr.a * step(fract(rs * 29.3), 0.12);
      vec3 lightC = mix(lr.rgb, vec3(0.45, 0.6, 0.95) * (0.45 + 0.9 * kN(vec2(uNightMix.w * 6.0, rs * 91.0))), tv);
      float level = mix(mix(0.055, 0.16, drape.a), KTA_HOME * 0.8 * (1.0 - 0.3 * tv) * lr.a + 0.02, uNight);
      // (cloth between the lamp and the street: softer, its own colour)
      vec3 inside = mix(mix(room, min(kLamplit(room), 0.9 + 1.5 * lr.a), uNight), drape.rgb * mix(1.0, 0.55, uNight), drape.a) * mix(vec3(1.0), lightC, uNight);
      // (obscured glass shows only the light of the room and its own grain)
      if (frost > 0.5) inside = vec3(0.62, 0.66, 0.65) * (0.88 + 0.24 * kN(vec2(fU, fV) * 90.0) * (1.0 - farF)) * mix(vec3(1.0), lightC, uNight);
      fCol = mix(fCol, vec3(0.02), glassA);
      fRough = mix(fRough, 0.05, glassA);
      fNt = mix(fNt, vec3(0.0, 0.0, 1.0), cov);
      float fr2 = max(fres, 0.16);
      if (frost > 0.5) { fr2 *= 0.55; fRough = mix(fRough, 0.45, glassA); level = mix(level * 1.5, level, uNight); }
      fEmis = (inside * level * (1.0 - fr2) + skyRefl * kPaneTone(fSeed, wc, wIn.y, 1.0 - farR) * fr2) * glassA;
      // [glass damage] punched, ribbon and fin windows (render/glassfx.ts)
      {
        vec2 ci = floor(gpG);
        glG = aptCorr > 0.5 || fSmall > 0.5 && !gfl ? 0.0 : glassA; glO = gfl ? 0.0 : fOff; glF = gpG * vec2(colW, fCh) + vec2(0.0, glO); glC = vec2(colW, fCh); glS = stairB * 0.5 * floorH;
        glR = vec4((ci.x + 0.5 - winW * 0.5) * colW, (ci.y + wS) * fCh + glO, (ci.x + 0.5 + winW * 0.5) * colW, (ci.y + wS + winH) * fCh + glO);
        glK = (fKind == 7.0 || stairB > 0.5) ? 3.0 : (fZone < 1.5 || (fZone > 3.5 && fZone < 4.5) || (fZone > 1.5 && fZone < 2.5 && fH <= 15.0)) ? 0.0 : fH > 40.0 ? 2.0 : 1.0;
        glI = inside * level;
      }
      // Security bars (방범창) on low floors of houses and villas.
      if (gfl ? fZone < 2.5 && fKind < 2.5 && !gfLob : (fKind == 1.0 || fKind == 0.0) && fZone < 1.5 && floor(gp.y) <= 2.0 && kHs(fSeed, 33u) < 0.6) {
        float bx = fU / 0.13;
        float bars = kPulse(bx, 0.0, 0.2, fwidth(bx)) * (1.0 - farF) * glassA * (1.0 - kitK);
        fCol = mix(fCol, vec3(0.72, 0.72, 0.7), bars);
        fEmis *= 1.0 - bars;
        glG *= 1.0 - bars; // (the bars and the sash stile stand in front of the damage)
      }
    }
    {
      // sliding sashes: the meeting stile down the middle, a transom on the taller windows
      float mull = kPulse(gpG.x, 0.5 - 0.02 / colW, 0.5 + 0.02 / colW, gw.x) + (winH > 0.5 ? kPulse(fract(gpG.y), wS + winH * 0.7, wS + winH * 0.7 + 0.012, gw.y) : 0.0);
      float mm = clamp(mull, 0.0, 1.0) * glassA * (1.0 - farR);
      fCol = mix(fCol, fPub ? frameC : vec3(0.78, 0.79, 0.8), mm);
      fEmis *= 1.0 - mm;
      glG *= 1.0 - mm;
    }
    fCol = mix(fCol, frameC, frameW);
    if (gfl && fGfC > 2.5) {
      // The entrance and the shutter, painted: the kit's parts stand over them near the player
      // (render/kit/facade.ts), all but the steel leaf, which is this one everywhere.
      float px = gw.x * colW;
      float du = (gp.x - floor(gp.x) - 0.5) * colW + gfD;
      if (fGfG > 2.5) {
        // a lobby: the leaves' stiles and head in the glazing, a deep dark canopy over it
        float lt = min(fGr - 0.45, fBigL ? 3.4 : 2.9);
        float fr = max(kBand(abs(du), 0.92, 1.0, px), kBand(abs(du), -1.0, 0.03, px)) * kBand(fV, 0.0, 2.2, fVw);
        fr = max(fr, kBand(abs(du), -1.0, 1.0, px) * kBand(fV, 2.16, 2.26, fVw)) * step(fV, lt);
        fCol = mix(fCol, frameC, fr);
        fEmis *= 1.0 - fr;
        glG *= 1.0 - fr;
        float can = kBand(abs(du), -1.0, fBigL ? (floor(max((fH > 20.0 ? 2.2 : 1.2) * colW, 3.4) / colW) + 0.5) * colW + 0.2 : 2.4, px) * (1.0 - kitK);
        fCol = mix(fCol, vec3(0.07, 0.072, 0.078), can * kBand(fV, lt + 0.02, lt + (fBigL ? 0.4 : 0.27), fVw));
      } else {
        bool glz = fZone < 1.5 && fKind < 1.5 && fH >= 6.5;
        float dc = kHs(fSeed, 807u);
        vec3 leafC = glz ? vec3(0.06, 0.07, 0.08) : dc < 0.3 ? vec3(0.09, 0.085, 0.08) : dc < 0.55 ? vec3(0.17, 0.11, 0.075) : dc < 0.75 ? vec3(0.13, 0.16, 0.19) : dc < 0.9 ? vec3(0.3, 0.3, 0.29) : vec3(0.09, 0.15, 0.13);
        float leaf = kBand(du, -0.5, 0.5, px) * kBand(fV, 0.04, 2.08, fVw);
        float jm = kBand(du, -0.66, 0.66, px) * kBand(fV, -1.0, 2.24, fVw) * (1.0 - kitK);
        fCol = mix(fCol, dc < 0.5 ? vec3(0.62, 0.61, 0.58) : vec3(0.36, 0.355, 0.35), jm * (1.0 - leaf));
        // two pressed panels, the meeting line of the frame, the lever
        vec2 pv = vec2(abs(du), fV < 1.05 ? abs(fV - 0.58) - 0.34 : abs(fV - 1.52) - 0.38);
        float ridge = kBand(max(pv.x - 0.34, pv.y), -0.02, 0.02, max(px, fVw)) * (1.0 - farF);
        float lev = kBand(du, 0.36, 0.45, px) * kBand(fV, 1.0, 1.1, fVw) * (1.0 - farF);
        fCol = mix(fCol, mix(leafC * (1.0 - 0.45 * ridge), vec3(0.5), glz ? 0.0 : lev), leaf);
        fRough = mix(fRough, 0.45, leaf);
        fNt = mix(fNt, vec3(0.0, 0.0, 1.0), leaf);
        float can = kBand(du, -0.95, 0.95, px) * (1.0 - kitK);
        fCol *= 1.0 - 0.45 * can * kBand(fV, 2.3, 2.56, fVw);
        fCol = mix(fCol, vec3(0.45, 0.445, 0.43), can * kBand(fV, 2.56, 2.72, fVw));
        if (fGfG > 0.5) {
          float gu = du - (fGfG < 1.5 ? 2.0 : -2.0) * colW;
          float sw = 1.2 + 0.2 * kHs(fSeed, 815u), sh = 2.15 + 0.2 * kHs(fSeed, 819u);
          float sc = kHs(fSeed, 813u);
          vec3 shC = sc < 0.4 ? vec3(0.4, 0.31, 0.24) : sc < 0.75 ? vec3(0.5, 0.51, 0.52) : sc < 0.9 ? vec3(0.62, 0.62, 0.6) : vec3(0.24, 0.3, 0.27);
          float slat = kPulse(fV / 0.075, 0.0, 0.3, fVw / 0.075);
          float in_ = kBand(gu, -sw, sw, px) * (1.0 - kitK);
          fCol = mix(fCol, shC * (1.0 - 0.35 * slat), in_ * kBand(fV, -1.0, sh, fVw));
          fCol = mix(fCol, shC * 0.8, in_ * kBand(fV, sh, sh + 0.3, fVw));
        }
      }
    }
    if (aptCorr > 0.5) {
      // The open corridor of a corridor-access block: a dark gallery over the solid parapet,
      // the flats' steel doors in a row along its back wall, a lamp over each by night.
      float dx = fU / colW;
      float door = kPulse(dx, 0.32, 0.6, fwidth(dx));
      vec3 gal = mix(vec3(0.06, 0.06, 0.065), vec3(0.3, 0.29, 0.27), door * 0.7);
      fCol = mix(fCol, gal, cov);
      fEmis = mix(fEmis, vec3(1.0, 0.86, 0.6) * uNight * 0.3 * door, cov);
      fRough = mix(fRough, 0.9, cov);
    }
    if (fFen > 1.5 || (fPub && !gfl && fForm > 1.5 && winW > 0.0)) {
      // Between the storeys of each glazing strip: a dark spandrel panel set back with the glass,
      // so a strip reads as one tall slot between two fins.
      float sx = kPulse(gp.x, 0.5 - winW * 0.5, 0.5 + winW * 0.5, gw.x) * (1.0 - cov) * step(fBase, fV) * step(0.9, fTop - fV);
      fCol = mix(fCol, frameC * 0.5 + 0.015, sx);
      fRough = mix(fRough, 0.3, sx);
      fNt = mix(fNt, vec3(0.0, 0.0, 1.0), sx);
      fEmis += skyRefl * 0.08 * sx;
    }
    if (fZone > 6.5 && fBrick < 0.5) {
      // Campus halls: a projecting concrete slab sunshade over every window band. Its lit
      // edge runs along the wall over the glass, its shadow falls across the top of the glass.
      float fy = fract(gp.y);
      float top = wS + winH;
      float lip = kPulse(fy, top, top + 0.07, gw.y) * step(0.9, fTop - fV) * step(fGr, fV);
      float lipSh = kPulse(fy, top + 0.07, top + 0.1, gw.y) * step(0.9, fTop - fV) * step(fGr, fV) * (1.0 - farF);
      float shade = kPulse(fy, wS + winH * 0.6, top, gw.y) * cov;
      fCol = mix(fCol, vec3(0.84, 0.84, 0.82) * (0.92 + 0.12 * kN(vec2(fU * 0.8, fV * 2.0) + fSeed)), lip);
      fCol *= (1.0 - 0.3 * lipSh) * (1.0 - 0.35 * shade);
      fEmis *= 1.0 - 0.45 * shade;
      fNt = normalize(mix(fNt, vec3(0.0, 0.85, 0.53), lip * (1.0 - farF)));
    }
  }
  if (uGlN > 0) kGlass(glG, glF, glC, glO, glS, glR, glK, glI, fSeed, Tw * fUs, skyRefl, fCol, fEmis, fRough);
  // Crown: 1 a cornice band with a lit lip and its shadow, 2 a metal coping on the parapet, 3 a
  // solid band in place of the top storey's windows (louvres on a curtain wall).
  float crK = fTabB ? floor(fP0.b * 255.0 + 0.5) : fH > 14.0 && fKind != 5.0 && fZone > 0.5 && fZone < 5.5 ? floor(kHs(fSeed, 331u) * (fFen > 2.5 ? 4.0 : 3.4)) : 0.0;
  if ((fHome || fPt > 0.5) && crK > 2.5) crK = 0.0; // (people live on the top floor too)
  if (crK > 0.5 && crK < 1.5) {
    float cb = kBand(fV, fTop - 0.6, fTop - 0.12, fVw);
    float lip = kBand(fV, fTop - 0.12, fTop + 0.02, fVw);
    float sh = kBand(fV, fTop - 0.85, fTop - 0.6, fVw) * (1.0 - farF);
    fCol = mix(fCol, wcol * 1.12, cb);
    fCol = mix(fCol, wcol * 1.4, lip) * (1.0 - 0.4 * sh);
    fEmis *= 1.0 - max(cb, lip);
    fNt = normalize(mix(fNt, vec3(0.0, 0.8, 0.6), lip * (1.0 - farF)));
  } else if (crK > 1.5 && crK < 2.5) {
    float cop = kBand(fV, fTop + 0.7, fTop + 1.0, fVw);
    fCol = mix(fCol, vec3(0.42, 0.43, 0.44), cop);
    fRough = mix(fRough, 0.4, cop);
  } else if (crK > 2.5) {
    float topB = kBand(fV, fTop - floorH * 0.8, fTop + 1.0, fVw);
    vec3 bandC = fFen > 2.5 ? frameC * (0.75 + 0.25 * kPulse(fV / 0.18, 0.0, 0.5, fVw / 0.18)) : wcol * 0.94;
    fCol = mix(fCol, bandC, topB);
    fEmis *= 1.0 - topB;
    fRough = mix(fRough, 0.6, topB);
    fNt = mix(fNt, vec3(0.0, 0.0, 1.0), topB);
  }
  if (fTop - fV < 0.32) fCol *= 0.82;
  fCol *= 1.0 - 0.18 * uWet;
}
diffuseColor.rgb = fCol;
`;

// Apply the material normal map in facade tangent space (walls) or roof space.
const FACADE_NORMAL = /* glsl */ `
{
  vec3 Bw = vec3(0.0, 1.0, 0.0);
  vec3 Tn = Tw;
  if (fRoof > 0.5) { Tn = vec3(1.0, 0.0, 0.0); Bw = vec3(0.0, 0.0, -1.0); }
#if KTA_Q < 1
  fNt = vec3(0.0, 0.0, 1.0);
#endif
  vec3 nP = normalize(Tn * fNt.x * 0.9 + Bw * fNt.y * 0.9 + nW0 * max(fNt.z, 0.25));
  normal = normalize((viewMatrix * vec4(nP, 0.0)).xyz);
}
`;

const ROAD = /* glsl */ `
// Distance LOD: fine grain, litter and cracks are sub-pixel beyond a few tens of metres; skipping
// them there (coherent branches) is most of the road's cost on integrated GPUs.
float rDist = distance(vGP, ktaCam);
bool rNear = rDist < 40.0 * float(KTA_Q) * 0.5;
bool rMid = rDist < 90.0 * (0.4 + 0.3 * float(KTA_Q));
float rA = vRoad.x;
float rX = vRoad.y;
float rZ = vRoad.z;
// kind + 16 one-way + 32 Hongdae Red Road (어울마당로) + 64 plain bus lane (종로) + 128 a
// median bus lane the street does not have, drawn as a general lane (kta_core::streets) + 256 the
// core's lane plan paints this road (kta_core::lanes; render/lanemarks.ts lays it near the camera).
float rMk = step(255.5, rZ);
rZ -= 256.0 * rMk;
bool rDecal = rMk > 0.5 && vGP.x > uLaneMk.x && vGP.z > uLaneMk.y && vGP.x < uLaneMk.z && vGP.z < uLaneMk.w;
float rGen = step(127.5, rZ);
rZ -= 128.0 * rGen;
float rPlain = step(63.5, rZ);
rZ -= 64.0 * rPlain;
float rRed = step(31.5, rZ);
rZ -= 32.0 * rRed;
float rOne = step(15.5, rZ);
float rK = mod(rZ, 16.0);
float rHw = vRoad.w;
float rDt = kDowntown(vGP.xz);
float rBa;
int rBk = kBack(vGP.xz, rBa); // a back street with its own paving (render/streetstyle.ts)
// Pixel footprint in road metres (along, across), taken here outside every branch. Joints, kerb
// speckle, block colours and painted lines below are box-filtered by it, or fade to their mean
// once smaller than a pixel: unfiltered they turn to crawling noise as the camera moves.
// (gradient length per axis: fwidth's |dx| + |dy| overstates it by up to 1.4x and would wash
// out dashes that are still resolved)
vec2 rpW = vec2(length(vec2(dFdx(rA), dFdy(rA))), length(vec2(dFdx(rX), dFdy(rX))));
float rpF = max(rpW.x, rpW.y);
vec2 rgW = fwidth(vGP.xz); // world footprint (patterns laid in world metres, 광화문광장)
#if KTA_RELIEF >= 2
// Surface relief (render/relief.ts): the view ray under the surface and the sun, both in road
// metres per metre of depth / rise, from screen derivatives taken here outside every branch.
vec2 rRdx = dFdx(vec2(rA, rX)), rRdy = dFdy(vec2(rA, rX));
mat2 rJac = kSurfJac(dFdx(vGP.xz), dFdy(vGP.xz), rRdx, rRdy);
vec3 rRd = normalize(vGP - ktaCam);
vec2 rView = rJac * (rRd.xz / max(-rRd.y, 0.3));
if (dot(rView, rView) > 16.0) rView *= 4.0 / length(rView); // seams of the ribbon (rA jumps)
vec2 rSunV = rJac * (uSunL.xz / max(uSunL.y, 0.15));
if (dot(rSunV, rSunV) > 16.0) rSunV *= 4.0 / length(rSunV);
#endif
float gl = 0.0;
vec2 guv = vec2(rA, rX) / 4.0;
if (rK > 5.5 && rK < 6.5) { gl = 2.0; guv = vec2(rA, rX) / 2.0; }
else if (rK > 6.5 && rK < 7.5) { gl = 1.0; guv = vec2(rA, rX) / 2.0; }
vec3 rc;
vec3 gNt = vec3(0.0, 0.0, 1.0);
vec2 rp = vec2(rA, rX);
bool vertical = abs(vGN.y) < 0.5;
bool rLane = rK > 3.5 && rK < 5.5 && rRed < 0.5 && rBk == 0;
if (rK > 8.5 && rK < 9.5) {
  // Pavement (보도): 300 x 300 mm grey concrete blocks in stack bond along the
  // kerb, sand joints, a few newer replacement blocks; 200 mm granite kerb top.
  guv = rp;
  // rq: the point the eye sees on the blocks (moved by the relief trace below, else rp)
  vec2 rq = rp;
#if KTA_RELIEF >= 2
  // Parallax (render/relief.ts kPaveTrace): the view ray traced into the blocks' own profile, so
  // the far chamfer and the sand show in the joints and the near arris hides them as the eye
  // lowers. Only while the 13 mm deep trace moves a pixel or more (a few metres at grazing view);
  // not on the kerb top and not where the downtown slabs replace the blocks.
  int rN = vertical || rX < 0.25 || rDt > 0.99 ? 0 : kReliefSteps(length(rView) * 0.013 / max(rpF, 1e-5));
  if (rN > 0) {
    vec3 hit = kPaveTrace(rp, rView, rN);
    rq = hit.xy;
  }
#endif
  vec2 bp = rq / 0.3;
  vec2 bw = rpW / 0.3;
  vec2 bi = floor(bp);
  vec2 bf = fract(bp) - 0.5;
  vec2 ed = 0.5 - abs(bf);
  float e = min(ed.x, ed.y);
  // Per-block tone only while a block covers a few pixels (else it is noise per pixel).
  float bF = 1.0 - smoothstep(0.25, 0.8, max(bw.x, bw.y));
  float h1 = mix(0.5, kH2(bi + 17.0), bF);
  float h2 = kH2(bi * 1.37 + 5.0);
  vec3 blk = vec3(0.44, 0.43, 0.41) * (0.9 + 0.15 * h1);
  if (h2 < 0.05) blk *= mix(vec3(1.0), vec3(0.8, 0.82, 0.86), bF);
  else if (h2 > 0.975) blk *= mix(vec3(1.0), vec3(1.07, 1.05, 1.0), bF);
  float gr = rNear ? mix(0.5, kN(rq * 23.0), 1.0 - smoothstep(0.012, 0.03, rpF)) * 0.6 + mix(0.5, kN(rq * 61.0), 1.0 - smoothstep(0.004, 0.012, rpF)) * 0.4 : 0.5;
  blk *= 0.9 + 0.16 * gr;
  blk *= (0.86 + 0.18 * kN(rq * 0.09 + 2.0)) * (0.95 + 0.08 * kN(rq * 0.7 + 8.0));
  // Sand joints on the block edges: box-filtered, with the authored 18 mm softness up close.
  vec2 jw = max(bw, vec2(0.018));
  float joint = max(kPulse(bp.x + 0.019, 0.0, 0.038, jw.x), kPulse(bp.y + 0.019, 0.0, 0.038, jw.y));
  rc = mix(blk, blk * vec3(0.42, 0.41, 0.4), joint);
  // Bevelled arrises: a normal that flips within a pixel only sparkles, so it fades out
  // before the bevel shrinks below a pixel.
  vec2 edir = ed.x < ed.y ? vec2(sign(bf.x), 0.0) : vec2(0.0, sign(bf.y));
  gNt = normalize(vec3(edir * (1.0 - smoothstep(0.0, 0.045, e)) * 0.7 * (1.0 - smoothstep(0.02, 0.07, max(bw.x, bw.y))), 1.0));
#if KTA_RELIEF >= 1
  {
    // Relief shading (render/relief.ts kPaveH): the blocks' laid profile in place of the flat band
    // while its 8 mm chamfers still cover about a pixel; the painted joint beyond that.
    float pe;
    float ph = kPaveH(rq, pe);
    float fine = (1.0 - smoothstep(0.003, 0.009, rpF)) * (vertical ? 0.0 : 1.0);
    // sand in the gap (box-filtered over the pixel), dark and occluded down there
    float sand = 1.0 - smoothstep(0.0025 - 0.5 * rpF, 0.0025 + 0.5 * rpF, pe);
    float cham = (1.0 - smoothstep(0.0085 - 0.5 * rpF, 0.0085 + 0.5 * rpF, pe)) * (1.0 - sand);
    vec3 sandC = vec3(0.3, 0.27, 0.22) * (0.8 + 0.3 * kN(rq * 140.0));
    // the chamfer: the block's own face turned 45 degrees to the joint, a little occluded
    vec3 prof = mix(blk * mix(1.0, 0.82, cham), sandC * 0.55, sand);
#if KTA_RELIEF >= 3
    // the sun (or moon) down in the joint: shadowed by the arris on the far side
    if (rN > 0 && ph < 0.0) prof *= mix(0.55, 1.0, kPaveSun(rq, ph, rSunV));
#endif
    rc = mix(rc, prof, fine);
    // per-block lean (half a degree at most) as a normal, a block covering a few pixels
    vec2 tilt = (vec2(kH2(bi * 1.91 + 3.0), kH2(bi * 2.37 + 8.0)) - 0.5) * 0.017;
    vec3 nProf = normalize(vec3(edir * cham * 0.9 - tilt * bF * 2.5, 1.0));
    gNt = normalize(mix(gNt, nProf, fine));
    gNt.xy -= tilt * bF * 2.5 * (1.0 - fine);
    rH = ph * fine;
    rJoint = sand * fine;
  }
#endif
  int wk = vertical || rDt > 0.99 ? 0 : kWalkKind(vGP.xz);
  if (wk > 0) {
    // small blocks by district (render/streetstyle.ts kWalkPave), grey and red mixed
    float wj;
    rc = kWalkPave(rp, rpW, wk, gNt, wj);
#if KTA_RELIEF >= 1
    rH = 0.0;
    rJoint = wj * (1.0 - smoothstep(0.004, 0.012, rpF));
#endif
  }
  // the yellow guide line: inside the trees' strip where the pavement is wide enough for both
  // (3.2 m is a width in use, kta_core::kerb: a limit there flickers from pixel to pixel)
  float rTa = rHw > 3.1 ? 1.75 : 0.45;
  if (rHw > 2.5 && !vertical) rc = kTactile(rc, rp, rpW, rX, rTa, gNt);
  if (rDt > 0.0) {
    // Downtown: granite slabs, the long side along the kerb, or the avenue's own pavement
    // (render/streetstyle.ts), and the yellow guide line along the kerb.
    int rSt = kStreet(vGP.xz);
    vec3 pv = rSt == 6 ? kPave(vGP.xz, rgW, 6, -1.0, 0.0) : rSt > 0 ? kPave(rp, rpW, rSt, rX, rHw) : kSlab(rp, rpW);
    vec3 dn = vec3(0.0, 0.0, 1.0);
    // (종로 1가 has no guide strip along the kerb: street photographs of 2023-2024)
    if (rHw > 2.5 && !(rSt == 1 && vGP.x < 5050.0)) pv = kTactile(pv, rp, rpW, rX, rTa, dn);
    rc = mix(rc, pv, rDt);
    gNt = normalize(mix(gNt, dn, rDt));
#if KTA_RELIEF >= 1
    rH *= 1.0 - rDt;
    rJoint *= 1.0 - rDt;
#endif
  }
  if (rX < 0.2) {
#if KTA_RELIEF >= 1
    rH = 0.0;
    rJoint = 0.0;
#endif
    // Granite kerb top (화강석 경계석), 1 m stones.
    // Granite speckle (4 mm grains): their mean once a grain is under a pixel.
    float sp = kH2(floor(rp * 260.0) + 3.0);
    float spF = 1.0 - smoothstep(0.3, 1.0, rpF * 260.0);
    vec3 gran = vec3(0.6, 0.6, 0.59) * (0.9 + 0.12 * kN(rp * 3.0));
    gran = mix(gran, vec3(0.3), mix(0.112, step(0.86, sp) * 0.8, spF));
    gran = mix(gran, vec3(0.82), mix(0.048, step(sp, 0.08) * 0.6, spF));
    float kj = kPulse(rA + 0.006, 0.0, 0.012, max(rpW.x, 0.012));
    rc = mix(gran, gran * 0.5, max(kj, 1.0 - smoothstep(0.185, 0.2, 0.2 - rX + 0.185)));
    gNt = normalize(vec3(0.0, (1.0 - smoothstep(0.0, 0.025, rX)) * -0.8 * (1.0 - smoothstep(0.01, 0.04, rpW.y)), 1.0));
  }
  rc *= mix(0.82, 1.0, smoothstep(0.0, 0.5, rHw - rX));
  if (rNear) {
    vec4 lit = kLitter(vGP.xz, 0.035 * smoothstep(0.5, 0.85, kN(vGP.xz * 0.06 + 4.0)) + 0.003);
    lit.a *= 1.0 - smoothstep(0.006, 0.02, rpF);
    rc = mix(rc, lit.rgb, lit.a);
    gNt = normalize(mix(gNt, vec3(0.0, 0.0, 1.0), lit.a));
  }
} else if (rK > 10.5 && rK < 11.5) {
  // Kerb face: sawn granite, joints every metre, road grime at the foot.
  guv = vec2(rA, rX);
  float sp = kH2(floor(vec2(rA, rX) * 260.0) + 9.0);
  float spF = 1.0 - smoothstep(0.3, 1.0, rpF * 260.0);
  vec3 gran = vec3(0.56, 0.56, 0.55) * (0.88 + 0.14 * kN(vec2(rA * 3.0, rX * 9.0)));
  gran = mix(gran, vec3(0.28), mix(0.112, step(0.86, sp) * 0.8, spF));
  gran = mix(gran, vec3(0.8), mix(0.048, step(sp, 0.08) * 0.6, spF));
  float kj = kPulse(rA + 0.005, 0.0, 0.01, max(rpW.x, 0.01));
  rc = mix(gran, gran * 0.45, kj) * mix(0.55, 1.0, smoothstep(0.06, 0.13, rX));
} else if (rK > 11.5 && rK < 12.5) {
  // Back edge of a raised pavement.
  guv = vec2(rA, rX);
  rc = vec3(0.42, 0.41, 0.4) * (0.85 + 0.2 * kN(vec2(rA * 2.0, rX * 8.0)));
} else if (rK > 12.5 && rK < 13.5) {
  // The planted middle of a roundabout (kta_core::kerb PLANTED): lawn, and from 1.5 m inside the
  // paved ring low clipped shrubs (회양목) in clumps, darker between them.
  rc = kLawn(vGP.xz, rgW);
  float pIn = smoothstep(1.4, 1.7, rHw - length(rp));
  vec2 pc = vGP.xz / 0.42;
  float pn = kN(pc) * 0.6 + kN(pc * 2.7 + 11.0) * 0.4 * (1.0 - smoothstep(0.1, 0.4, rpF));
  vec3 bush = mix(vec3(0.028, 0.045, 0.016), vec3(0.085, 0.125, 0.04), smoothstep(0.25, 0.75, pn));
  rc = mix(rc, bush * (0.85 + 0.3 * kN(vGP.xz * 0.5 + 3.0)), pIn);
} else if (gl < 0.5) {
  // Asphalt: stochastic tiling, cracks kept only in a few places, broad tonal variation.
  if (rMid) {
    kHex(0.0, guv, 1.0, rc, gNt);
    vec3 mean = textureLod(tGroundA, vec3(0.5, 0.5, 0.0), 12.0).rgb;
    float keep = smoothstep(0.66, 0.74, kN(rp * 0.045 + 31.0));
    kCracks(rc, gNt, mean, keep);
  } else {
    // Far: one filtered fetch (the stochastic tiling and crack lifting average out there).
    rc = textureLod(tGroundA, vec3(0.5, 0.5, 0.0), 12.0).rgb;
    gNt = vec3(0.0, 0.0, 1.0);
  }
  rc *= vec3(1.04, 1.0, 0.93) * 0.95 * (0.84 + 0.22 * kN(rp * 0.05 + 13.0)) * (0.94 + 0.12 * kN(rp * 0.31 + 5.0));
  if (rLane) {
    rc = kLaneRoad(vGP.xz, max(rgW.x, rgW.y), rMid, gNt);
    guv = vGP.xz / 4.0;
  }
  if (rK > 9.5 && rK < 10.5) {
    // Median bus lane (중앙버스전용차로): plain asphalt between its lines on every street seen in
    // photographs; the red surfacing, worn in the wheel paths, only where the core says so
    // (kta_core::mesh::RED_BUS_STREETS, none at present).
    float l = dot(rc, vec3(0.333));
    float tr = exp(-pow((fract((rX + rHw) / 3.5) - 0.3) / 0.08, 2.0)) + exp(-pow((fract((rX + rHw) / 3.5) - 0.75) / 0.08, 2.0));
    if (rPlain < 0.5 && rGen < 0.5) rc = mix(vec3(0.42, 0.16, 0.13) * (0.75 + 0.6 * l), rc, 0.18 + 0.25 * tr);
  }
  // Wheel paths (polished, slightly lighter) and an oily band between them, per 3.25 m lane.
  float lanePos = fract((rOne < 0.5 ? abs(rX) : rX + rHw) / 3.25);
  float track = exp(-pow((lanePos - 0.27) / 0.07, 2.0)) + exp(-pow((lanePos - 0.73) / 0.07, 2.0));
  float oil = rMid ? exp(-pow((lanePos - 0.5) / 0.09, 2.0)) * smoothstep(0.45, 0.8, kN(vec2(rA * 0.35, rX * 2.0) + 3.0)) : 0.06;
  rc *= (1.0 + 0.06 * track) * (1.0 - 0.22 * oil);
  // Utility-cut repairs: darker, smoother rectangles with a sealed seam.
  vec2 pc = floor(vec2(rA / 13.0, rX / 3.25));
  float ph = kH2(pc + 41.0);
  float rCut = 0.0;
  if (rLane) {
    // a pipe's trench along the lane for a stretch, its edges sealed (most lanes have one)
    float tS = floor(rA / 43.0), tX = rX - (kH2(vec2(tS, 61.0)) - 0.5) * max(2.0 * rHw - 1.8, 0.0) - 0.05 * kN(vec2(rA * 0.8, 3.0));
    if (kH2(vec2(tS, 59.0)) < 0.5) {
      float tr = kBand(tX, -0.38, 0.38, rpW.y);
      rc *= 1.0 - 0.26 * tr;
      rc *= 1.0 - 0.5 * tr * (1.0 - kBand(tX, -0.345, 0.345, rpW.y));
    }
  }
  if (ph < (rLane ? 0.32 : 0.14) && (rK < 9.5 || rK > 10.5)) {
    vec2 pf = vec2(fract(rA / 13.0) * 13.0, fract(rX / 3.25) * 3.25);
    vec2 lo = vec2(1.0 + 5.0 * kH2(pc + 2.0), 0.3 + 0.8 * kH2(pc + 3.0));
    vec2 hi = lo + vec2(2.0 + 5.0 * kH2(pc + 4.0), 0.8 + 1.4 * kH2(pc + 5.0));
    vec2 dq = min(pf - lo, hi - pf);
    float inside = kBand(pf.x, lo.x, hi.x, rpW.x) * kBand(pf.y, lo.y, hi.y, rpW.y);
    float seam = inside * smoothstep(0.05, 0.0, min(dq.x, dq.y));
    rCut = inside * (1.0 - 0.8 * seam);
    rc = mix(rc, rc * vec3(0.7, 0.72, 0.76), inside * 0.9);
    rc *= 1.0 - 0.45 * seam;
    gNt = normalize(mix(gNt, vec3(0.0, 0.0, 1.0), inside * 0.5));
  }
  if (rRed > 0.5) {
    // Hongdae Red Road (마포구 2023; photographs of 2024 and 2026): red anti-slip surfacing over the
    // whole lane, faded to a brick brown, with the asphalt's own relief in it: laid in lengths of
    // about 11 m whose tones differ, greyed by tyres and shoes, rubbed through to the asphalt in the
    // wheel paths, cut away at trench repairs, ending in a broken edge short of the gutter.
    float lum = rMid ? dot(rc, vec3(0.333)) / max(dot(textureLod(tGroundA, vec3(0.5, 0.5, 0.0), 12.0).rgb, vec3(0.333)), 0.01) : 1.0;
    float fine = 1.0 - smoothstep(0.008, 0.03, rpF);
    float bay = rA / 11.0 + 0.012 * kN(vec2(rX * 2.3, 4.0));
    vec3 red = mix(vec3(0.132, 0.045, 0.034), vec3(0.11, 0.049, 0.039), kH2(vec2(floor(bay), 71.0))) * (0.86 + 0.26 * kH2(vec2(floor(bay), 73.0)));
    red *= mix(1.0, clamp(lum, 0.3, 1.7), 0.7) * (0.76 + 0.44 * kN(rp * 0.23 + 3.0)) * (0.86 + 0.26 * kN(rp * 1.3 + 8.0)) * mix(1.0, 0.82 + 0.36 * kN(rp * 47.0), fine);
    // tyres leave grey-black film in two bands that wander a little; shoes a dusty film everywhere
    float wx = abs(rX) + 0.12 * (kN(vec2(rA * 0.11, rX > 0.0 ? 3.0 : 9.0)) - 0.5);
    float tyre = exp(-pow((wx - 0.85) / 0.24, 2.0)) * (0.45 + 0.75 * kN(vec2(rA * 0.4, rX * 5.0)));
    red = mix(red, vec3(0.05, 0.043, 0.04), clamp(0.5 * tyre, 0.0, 0.6));
    red = mix(red, vec3(0.115, 0.09, 0.076), 0.24 * smoothstep(0.35, 0.8, kN(rp * 0.6 + 31.0)));
    // spills and drips: dark, round-edged
    float spill = smoothstep(0.76, 0.98, kN(rp * 1.15 + 53.0)) * 0.42 + smoothstep(0.89, 0.95, kN(rp * 5.5 + 13.0)) * 0.3 * (1.0 - smoothstep(0.05, 0.12, rpF));
    red *= 1.0 - spill;
    float thin = smoothstep(0.64, 0.9, kN(rp * vec2(0.5, 1.4) + 17.0) + 0.1 * tyre) * (0.12 + 0.88 * smoothstep(0.42, 0.78, kN(rp * 9.0 + 2.0)));
    float eb = rHw - abs(rX) - 0.43 - 0.07 * kN(vec2(rA * 1.7, rX > 0.0 ? 1.0 : 5.0)) - 0.035 * kN(vec2(rA * 9.0, rX * 9.0));
    float coat = (0.96 - 0.55 * thin) * smoothstep(-0.5 * rpW.y, 0.5 * rpW.y + 0.008, eb) * (1.0 - 0.94 * rCut * step(0.35, kH2(pc + 87.0)));
    rc = mix(rc, red, coat);
    // the seam between two lengths
    rc *= 1.0 - 0.4 * kPulse(bay, 0.0, 0.0014, max(rpW.x / 11.0, 0.0007)) * coat;
  }
  // housing lanes laid in stamped concrete, a stretch here and there; asphalt laid over it at the seams
  if (rK > 3.5 && rK < 5.5 && rHw < 3.6 && rRed < 0.5 && rBk == 0 && rDt < 0.01) {
    float zone = kN(vGP.xz * 0.0045 + 17.0) + 0.02 * kN(vGP.xz * 0.9) - 0.68 + 0.16 * step(0.5, kH2(vec2(floor(rA / 58.0), 5.0)));
    float on = smoothstep(-0.0015, 0.0015, zone) * (1.0 - rCut);
    // a patch of plain asphalt every so often, cut square
    vec2 pb = vec2(rA / 19.0, rX / 2.6 + 0.5);
    vec2 pf = abs(fract(pb) - 0.5) * vec2(19.0, 2.6);
    on *= 1.0 - step(0.8, kH2(floor(pb) + 77.0)) * step(pf.x, 1.6 + 1.4 * kH2(floor(pb) + 3.0)) * step(pf.y, 1.0);
    if (on > 0.0) {
      vec3 bn;
      float bj;
      rc = mix(rc, kStamp(rp, rpF, bn, bj), on);
      gNt = normalize(mix(gNt, bn, 0.7 * on));
#if KTA_RELIEF >= 1
      rJoint = bj * on;
      rH = -0.006 * bj * on;
#endif
    }
  }
  if (rBk == 3) {
    // a lane laid in setts from wall to wall (render/streetstyle.ts)
    vec3 bn;
    float bj;
    rc = kBackPave(vGP.xz, rpF, rBk, rBa, bn, bj);
    guv = vGP.xz;
    gNt = bn;
#if KTA_RELIEF >= 1
    rJoint = bj;
    rH = -0.005 * bj;
#endif
  }
} else {
#if KTA_RELIEF >= 2
  {
    // Photo pavers (brick pavement, interlocking blocks): parallax against their height map
    // (render/relief.ts kPomArr), 12 mm deep joints, the lookups at the plain uv's mip level.
    vec2 gx = rRdx * 0.5, gy = rRdy * 0.5;
    int gN = vertical ? 0 : kReliefSteps(length(rView) * 0.012 / max(rpF, 1e-5));
    float gDep = 0.0;
    float gSun = 1.0;
    if (gN > 0) {
      vec3 ph = kPomArr(tGroundH, gl, guv, rView * 0.012 * 0.5, gx, gy, gN);
      guv = ph.xy;
      gDep = ph.z;
#if KTA_RELIEF >= 3
      if (gDep > 0.04) gSun = kPomShadow(tGroundH, gl, guv, gDep, rSunV * 0.006, gx, gy);
#endif
    }
    rc = textureGrad(tGroundA, vec3(guv, gl), gx, gy).rgb * 0.85 * (1.0 - 0.4 * gDep) * mix(1.0, 0.6, (1.0 - gSun) * smoothstep(0.05, 0.25, uSunL.y));
    gNt = textureGrad(tGroundN, vec3(guv, gl), gx, gy).xyz * 2.0 - 1.0;
    rJoint = smoothstep(0.62, 0.95, gDep);
    rH = -0.012 * gDep;
  }
#else
  rc = texture(tGroundA, vec3(guv, gl)).rgb * 0.85;
  gNt = texture(tGroundN, vec3(guv, gl)).xyz * 2.0 - 1.0;
#endif
  rc *= (0.86 + 0.2 * kN(rp * 0.07 + 2.0)) * (0.93 + 0.12 * kN(rp * 0.6 + 8.0));
  if (rBk > 0) {
    vec3 bn;
    float bj;
    rc = kBackPave(vGP.xz, rpF, rBk, rBa, bn, bj);
    guv = vGP.xz; // (the bevels' normal is in world metres)
    gNt = bn;
#if KTA_RELIEF >= 1
    rJoint = bj;
    rH = -0.004 * bj;
#endif
    if (rBk == 5) {
      // a slot drain down one side of 명동's lanes
      float dr = kBand(abs(rX) - rHw * 0.55, 0.0, 0.12, rpW.y) * step(0.0, rX);
      vec3 ds = vec3(0.12, 0.12, 0.118) * (0.8 + 0.3 * kN(rp * 7.0));
      ds = mix(ds, vec3(0.015), kPulse(rA / 0.04, 0.0, 0.45, rpW.x / 0.04) * kBand(abs(rX) - rHw * 0.55, 0.025, 0.095, rpW.y));
      rc = mix(rc, ds, dr);
      gNt = normalize(mix(gNt, vec3(0.0, 0.0, 1.0), dr));
    }
    if (rRed > 0.5 && rBk < 4) {
      // the walk's edge (홍대 축제거리): a yellow line before the shops, a slot drain inside it
      float bE = rHw - abs(rX);
      rc = mix(rc, vec3(0.62, 0.42, 0.07) * (0.8 + 0.25 * kN(rp * 5.0)), kBand(bE, 0.02, 0.12, rpW.y) * (0.7 + 0.3 * kN(vec2(rA * 1.7, rX * 9.0))));
      float dr = kBand(bE, 0.2, 0.36, rpW.y);
      vec3 ds = vec3(0.23, 0.225, 0.215) * (0.8 + 0.3 * kN(rp * 7.0));
      ds = mix(ds, vec3(0.02), kPulse(rA / 0.03, 0.0, 0.42, rpW.x / 0.03) * kBand(bE, 0.235, 0.325, rpW.y));
      ds *= 1.0 - 0.6 * kPulse(rA, 0.0, 0.008, rpW.x);
      rc = mix(rc, ds, dr);
      gNt = normalize(mix(gNt, vec3(0.0, 0.0, 1.0), dr));
    }
  } else if (rDt > 0.0) {
    // Downtown footways and pedestrian streets: granite slabs (or the avenue's pavement), not
    // brick pavers.
    int rSt = kStreet(vGP.xz);
    vec3 pv = rSt == 6 ? kPave(vGP.xz, rgW, 6, -1.0, 0.0) : rSt > 0 ? kPave(rp, rpW, rSt, -1.0, 0.0) : kSlab(rp, rpW);
    rc = mix(rc, pv, rDt);
    gNt = normalize(mix(gNt, vec3(0.0, 0.0, 1.0), rDt));
  }
  vec3 rAv = kAvenue(vGP.xz);
  if (rAv.x > 0.0 && rRed < 0.5) {
    rc = mix(rc, kAvSlab(rAv, rpF), rAv.x);
    gNt = normalize(mix(gNt, vec3(0.0, 0.0, 1.0), rAv.x));
#if KTA_RELIEF >= 1
    rJoint *= 1.0 - rAv.x;
    rH *= 1.0 - rAv.x;
#endif
  }
  if (rNear) {
    vec4 lit = kLitter(vGP.xz, 0.035 * smoothstep(0.5, 0.85, kN(vGP.xz * 0.06 + 4.0)) + 0.003);
    lit.a *= 1.0 - smoothstep(0.006, 0.02, rpF);
    rc = mix(rc, lit.rgb, lit.a);
    gNt = normalize(mix(gNt, vec3(0.0, 0.0, 1.0), lit.a));
  }
}
float wear = 0.75 + 0.25 * kN(vec2(rA * 0.8, rX * 3.0));
vec3 yel = vec3(0.8, 0.6, 0.12);
vec3 wht = vec3(0.78, 0.78, 0.76);
if (rDecal) {
  // lines are decals here (render/lanemarks.ts)
} else if (rK < 3.5 || (rK > 7.5 && rK < 8.5)) {
  float ax = abs(rX);
  float edge = rHw - ax;
  if (rOne < 0.5) {
    // Painted lines as box-filtered coverage (far down a road a dash is under a pixel tall).
    if (rK < 2.5) rc = mix(rc, yel, wear * kBand(ax, 0.08, 0.26, rpW.y));
    else rc = mix(rc, yel, wear * kBand(ax, -1.0, 0.08, rpW.y) * kPulse(rA / 8.0, 0.0, 0.5, rpW.x / 8.0));
    float lane = ax / 3.25;
    if (rK < 2.5 && ax > 1.2 && edge > 1.0) rc = mix(rc, wht, wear * kPulse(lane + 0.035, 0.0, 0.07, rpW.y / 3.25) * kPulse(rA / 9.0, 0.0, 0.5, rpW.x / 9.0));
  } else {
    float fromL = rX + rHw;
    float lane = fromL / 3.25;
    if (fromL > 1.0 && edge > 1.0) rc = mix(rc, wht, wear * kPulse(lane + 0.035, 0.0, 0.07, rpW.y / 3.25) * kPulse(rA / 9.0, 0.0, 0.5, rpW.x / 9.0));
    rc = mix(rc, yel, wear * kBand(rHw - rX, 0.15, 0.3, rpW.y));
  }
  rc = mix(rc, wht, wear * kBand(edge, 0.3, 0.45, rpW.y));
} else if (rK > 9.5 && rK < 10.5 && rGen > 0.5) {
  // A general lane after all: the yellow centre line on its median (left, +rX) edge, which with
  // the opposite lane's makes the double line, and a dashed white lane line on the other.
  rc = mix(rc, yel, wear * kBand(rHw - rX, 0.05, 0.2, rpW.y));
  rc = mix(rc, wht, wear * kBand(rX + rHw, 0.0, 0.15, rpW.y) * kPulse(rA / 9.0, 0.0, 0.5, rpW.x / 9.0));
} else if (rK > 9.5 && rK < 10.5) {
  // Bus-only lane: a blue solid line (노면표시 504, 청색) against the general lanes, and towards
  // the opposite bus lane the yellow centre line, which with that lane's makes the double line
  // (양화로 in the 2026 site photographs: grey asphalt, one blue line, double yellow).
  vec3 blu = vec3(0.1, 0.26, 0.6);
  if (rHw > 2.5) {
    // both directions in one ribbon
    rc = mix(rc, yel, wear * kBand(abs(rX), 0.08, 0.26, rpW.y));
    rc = mix(rc, blu, wear * kBand(rHw - abs(rX), 0.2, 0.4, rpW.y));
  } else {
    // one lane: traffic runs with rA, the median is on its left (+rX)
    rc = mix(rc, yel, wear * kBand(rHw - rX, 0.05, 0.2, rpW.y));
    rc = mix(rc, blu, wear * kBand(rX + rHw, 0.2, 0.4, rpW.y));
  }
  // '버스전용' painted in each lane every 50 m, letters stretched along the lane (노면표시 534),
  // reading for the lane's own traffic (right-hand: +rA traffic in the rX < 0 lane).
  float along = mod(rA, 50.0);
  if (along > 20.0 && along < 24.5) {
    float t = (along - 20.0) / 4.5;
    vec2 tuv;
    if (rHw > 2.5) {
      // Two lanes in one ribbon: one per direction.
      float s = rX < 0.0 ? -1.0 : 1.0;
      tuv = vec2(s < 0.0 ? (-0.45 - rX) / (rHw - 1.0) : (rX - 0.45) / (rHw - 1.0), s < 0.0 ? t : 1.0 - t);
    } else {
      // One lane (a one-way way in the map: traffic runs with rA, its right is -rX).
      tuv = vec2((rHw - 0.45 - rX) / (2.0 * rHw - 0.9), t);
    }
    if (tuv.x > 0.0 && tuv.x < 1.0) rc = mix(rc, wht, texture(tBusText, vec2(tuv.x, 0.5 + 0.5 * tuv.y)).r * wear);
  }
} else if (rK > 3.5 && rK < 4.5 && rHw > 1.6 && rHw < 4.6) {
  // Housing alleys (이면도로). 2026-12-18 street audit (Mapillary, 갈월·후암·청파 and downtown back
  // streets, about 80 photographs): alleys up to 5 m wide carry no lines at all (14 of 14); the
  // 6-8 m local streets mostly a yellow solid no-parking line along the kerb (about 20 of 45),
  // white edge lines only on wide roads. OSM gives most untagged alleys a nominal 6.0 m, so the
  // yellow solid line inside each edge starts above 6.8 m (a width someone tagged), and
  // '천천히' every 140 m from 4 m.
  // What the alleys have instead of lines (same audit, 2026-12-18 (73)): a pale concrete gutter
  // (L형 측구) along both edges in 14 of 14 photographs, cast in 1 m lengths with a dark flow line;
  // a steel grate in it now and then (about 3 of 14); round cast-iron manhole covers in a ring of
  // newer asphalt, and small square valve boxes, out on the carriageway (about 8 of 14).
  {
    float aEd = rHw - abs(rX);
    float aSd = step(0.0, rX);
    // (thin, dirty and in lengths: elsewhere the asphalt runs on to the walls)
    float gW = rRed > 0.5 ? (rHw > 3.4 ? 0.3 : 0.4) : 0.24;
    float gut = kBand(aEd, rLane ? 0.0 : -1.0, gW, rpW.y);
    if (rLane) gut *= smoothstep(0.42, 0.44, kN(vec2(rA * 0.035, aSd * 23.0 + 7.0))) * (1.0 - 0.8 * smoothstep(0.66, 0.7, kN(vec2(rA * 0.9, aEd * 3.0 + aSd * 11.0))));
    if (gut > 0.0) {
      vec3 gc = (rLane ? vec3(0.112, 0.109, 0.103) * (0.75 + 0.4 * kN(vec2(rA * 2.3, aEd * 9.0))) : vec3(0.2, 0.196, 0.185)) * (0.78 + 0.3 * kN(vec2(rA * 0.7, aEd * 3.0) + 11.0 + aSd * 40.0)) * (0.93 + 0.1 * kN(vec2(rA, aEd) * 9.0));
      gc *= 1.0 - 0.3 * wear * exp(-pow((aEd - gW * 0.62) / (0.05 + rpW.y), 2.0));
      gc *= 1.0 - 0.4 * kBand(aEd, gW - 0.025, gW + 0.005, rpW.y);
      gc *= 1.0 - 0.45 * kPulse(rA + 0.01, 0.0, 0.016, rpW.x);
      if (rRed > 0.5) {
        // (레드로드: a granite kerb stone outside the gutter)
        vec3 gk = kSpeck(vec3(0.36, 0.36, 0.35) * (0.9 + 0.14 * kH2(vec2(floor(rA), aSd + 5.0))), vec2(rA, rX), rpW);
        gk *= 1.0 - 0.5 * kPulse(rA + 0.005, 0.0, 0.01, rpW.x);
        gc = mix(gc, gk, kBand(aEd, -1.0, 0.16, rpW.y));
        gc *= 1.0 - 0.4 * kBand(aEd, 0.15, 0.17, rpW.y);
      }
      rc = mix(rc, gc, gut);
      gNt = normalize(mix(gNt, vec3(0.0, 0.0, 1.0), gut * 0.7));
    }
    if (rMid) {
      // grates: one cell of 17 m per edge, a grate in a little over half of them
      float gC = floor(rA / 17.0);
      if (kH2(vec2(gC, aSd * 7.0 + 3.0)) < 0.55) {
        float ga = rA - (gC * 17.0 + 2.0 + 13.0 * kH2(vec2(gC, aSd * 7.0 + 5.0)));
        float gin = kBand(ga, -0.5, 0.5, rpW.x) * kBand(aEd, 0.03, 0.5, rpW.y);
        if (gin > 0.0) {
          float frm = 1.0 - kBand(ga, -0.455, 0.455, rpW.x) * kBand(aEd, 0.075, 0.455, rpW.y);
          float bar = kPulse(ga / 0.036 + 0.5, 0.0, 0.4, rpW.x / 0.036);
          float stl = max(frm, bar);
          vec3 st = vec3(0.27, 0.26, 0.245) * (0.75 + 0.45 * kN(vec2(ga, aEd) * 11.0)) + vec3(0.09, 0.035, 0.0) * smoothstep(0.4, 0.9, kN(vec2(ga, aEd) * 4.0 + gC));
          rc = mix(rc, mix(vec3(0.025, 0.024, 0.022), st, stl), gin);
          gNt = normalize(mix(gNt, vec3(0.0, 0.0, 1.0), gin));
#if KTA_RELIEF >= 1
          rJoint = max(rJoint, gin * (1.0 - stl));
#endif
        }
      }
      // covers: one cell of 31 m along the alley
      float mC = floor((rA + 9.0) / 31.0);
      float mH = kH2(vec2(mC, 17.0));
      if (mH < 0.66) {
        vec2 md = vec2(rA, rX) - vec2(mC * 31.0 - 4.0 + 21.0 * kH2(vec2(mC, 19.0)), (kH2(vec2(mC, 23.0)) - 0.5) * max(rHw - 1.4, 0.0));
        float pw = max(rpF, 0.004);
        if (mH < 0.5) {
          // 648 mm cast-iron cover in its frame, in a ragged ring of newer, darker asphalt
          float mr = length(md);
          float pr = 0.62 + 0.08 * kN(md * 4.0 + mC);
          float pat = 1.0 - smoothstep(pr - pw, pr + pw, mr);
          rc *= 1.0 - 0.22 * pat;
          rc *= 1.0 - 0.4 * kBand(mr, pr - 0.02, pr + 0.01, pw);
          float lid = 1.0 - smoothstep(0.4 - pw, 0.4 + pw, mr);
          if (lid > 0.0) {
            float frm = kBand(mr, 0.33, 0.4, pw);
            float gap = kBand(mr, 0.322, 0.334, pw);
            // raised pattern: concentric rings and a grid of studs, the high points polished
            float rings = kPulse(mr / 0.055, 0.0, 0.35, pw / 0.055);
            float studs = kPulse(md.x / 0.045, 0.0, 0.45, pw / 0.045) * kPulse(md.y / 0.045, 0.0, 0.45, pw / 0.045);
            float hi = mr < 0.12 ? rings : max(rings * step(0.27, mr), studs);
            vec3 iron = vec3(0.065, 0.062, 0.058) * (0.8 + 0.35 * kN(md * 13.0)) + vec3(0.05, 0.02, 0.0) * smoothstep(0.5, 0.9, kN(md * 5.0 + mC * 3.0));
            iron = mix(iron, vec3(0.13, 0.127, 0.12), hi * 0.6 + frm * 0.3);
            iron *= 1.0 - 0.8 * gap;
            rc = mix(rc, iron, lid);
            gNt = normalize(mix(gNt, vec3(0.0, 0.0, 1.0), lid * 0.8));
#if KTA_RELIEF >= 1
            rJoint = max(rJoint, lid * gap);
#endif
          }
        } else {
          // small square valve box (제수변), 0.32 m, on a darker patch
          vec2 qd = abs(md);
          float box = kBand(qd.x, -1.0, 0.16, pw) * kBand(qd.y, -1.0, 0.16, pw);
          float pat = kBand(qd.x, -1.0, 0.3, pw) * kBand(qd.y, -1.0, 0.3, pw);
          rc *= 1.0 - 0.18 * pat;
          vec3 iron = vec3(0.08, 0.077, 0.074) * (0.85 + 0.3 * kN(md * 17.0));
          iron *= 1.0 - 0.5 * kPulse(md.x / 0.06 + 0.5, 0.0, 0.25, pw / 0.06) * step(qd.x, 0.12) * step(qd.y, 0.12);
          iron *= 1.0 - 0.7 * (1.0 - kBand(qd.x, -1.0, 0.145, pw) * kBand(qd.y, -1.0, 0.145, pw));
          rc = mix(rc, iron, box);
        }
      }
    }
  }
  if (rRed > 0.5) rc = mix(rc, yel * vec3(0.8, 0.76, 0.8), wear * (0.35 + 0.65 * smoothstep(0.3, 0.5, kN(rp * 8.0 + 21.0))) * kBand(rHw - abs(rX), 0.52, 0.64, rpW.y) * kPulse(rA / 3.2, 0.0, 0.36, rpW.x / 3.2));
  else if (rHw > 3.4) rc = mix(rc, yel, wear * kBand(rHw - abs(rX), 0.3, 0.45, rpW.y));
  else if (rLane && rHw > 2.2 && kH2(vec2(floor(rA / 52.0), rX > 0.0 ? 81.0 : 83.0)) < 0.4)
    // short worn yellow dashes along one side or the other (no parking), as in the photographs
    rc = mix(rc, yel * vec3(0.72, 0.68, 0.7), 0.85 * smoothstep(0.3, 0.46, kN(rp * 7.0 + 21.0)) * kBand(rHw - abs(rX), 0.3, 0.42, rpW.y) * kPulse(rA / 2.6, 0.0, 0.36, rpW.x / 2.6));
  float aa = rA + 17.0;
  if (rLane && rHw > 1.95) {
    // the crossed white strokes before a corner
    float sC = floor(aa / 70.0);
    vec2 sP = vec2(aa - sC * 70.0 - 35.0, rX);
    if (kH2(vec2(sC, 87.0)) < 0.4 && dot(sP, sP) < 1.3) {
      float st = 0.0;
      for (int k = 0; k < 3; k++) {
        float an = 0.5236 + 1.0472 * float(k);
        vec2 u = vec2(cos(an), sin(an));
        float al = abs(dot(sP, u)), ac = dot(sP, vec2(-u.y, u.x));
        st = max(st, step(al, 0.95) * kBand(ac, -0.075, 0.075, rpF));
      }
      rc = mix(rc, wht * 0.82, st * smoothstep(0.26, 0.42, kN(rp * 6.0 + 5.0)) * 0.9);
    }
  }
  float along = mod(aa, 140.0);
  if (rHw > 1.95 && along < 3.2) {
    float w2 = min(rHw - 0.75, 1.5);
    vec2 tuv = vec2((w2 - rX) / (2.0 * w2), along / 3.2);
    if (mod(floor(aa / 140.0), 2.0) > 0.5) tuv = 1.0 - tuv;
    if (tuv.x > 0.0 && tuv.x < 1.0) rc = mix(rc, wht, texture(tBusText, vec2(tuv.x, 0.5 * tuv.y)).r * wear);
  }
}
diffuseColor.rgb = rc;
// (pavement and kerb keep their snow; the carriageway keeps a share of it, more along its
// gutters; a median bus lane is a ribbon of its own in the middle of the road, and a junction's
// fill has no width of its own: carriageway all over, both)
snowMask = vertical ? 0.0 : (rK > 9.5 && rK < 10.5 ? uSnowRoad : rK > 8.5 && rK < 12.5 ? 1.0 : rHw < 0.5 ? uSnowRoad : mix(uSnowRoad, 1.0, smoothstep(rHw - 1.4, rHw - 0.2, abs(rX))) + 0.75 * smoothstep(rHw - 1.1, rHw - 0.55, abs(rX)) * smoothstep(0.5, 1.0, uSnow) * (1.0 - uSnowRoad));
// (the last term: what the ploughs and shovels pushed off the carriageway, heaped along the kerb)
// Tracks in it (render/snowtracks.ts): people on the pavements and in the alleys, wheels in the lanes.
trodQ = rp;
{
  bool walk = rK > 8.5 && rK < 9.5 || rK > 10.5 && rK < 12.5;
  bool drive = !walk && rK < 12.5 && rHw > 0.5;
  bool onFoot = drive && rRed > 0.5; // (어울마당로: walked from wall to wall, neither salted nor ploughed)
  trodK = vertical || rK > 12.5 ? 0.0 : walk || onFoot ? 1.0 : drive && rHw < 3.4 ? 0.75 : 0.0;
  if (onFoot && !vertical) snowMask = 1.0;
  // (an alley gets no plough and few cars: most of its snow stays, trodden and driven flat)
  else if (drive && !vertical && rHw < 3.4) snowMask = max(snowMask, 0.82);
  if (drive && !vertical && !onFoot) {
    float lp = rHw < 2.8 ? abs(rX) / 3.25 + 0.5 : fract((rOne < 0.5 ? abs(rX) : rX + rHw) / 3.25);
    lp += 0.03 * (kN(vec2(rA * 0.05, 3.0)) - 0.5);
    laneT = (exp(-pow((lp - 0.27) / 0.075, 2.0)) + exp(-pow((lp - 0.73) / 0.075, 2.0))) * (rHw < 3.4 ? 0.75 : 1.0) * (1.0 - smoothstep(rHw - 0.7, rHw - 0.2, abs(rX)));
  }
}
`;

// Wet (uWet: it stays after the rain): darker, glossy ground; puddles stand where the water
// has gathered (uPuddle); drop rings only while rain falls (uRain). Snow (uSnow): a dusting in
// patches, closed cover from 1, thinner on the carriageway (snowMask from the road body).
const SURFACE_WEATHER = /* glsl */ `
float puddle = 0.0;
float snowC = 0.0;
float trackH = 0.0, trackWet = 0.0;
vec2 ripN = vec2(0.0);
if (uWet > 0.0) {
  puddle = smoothstep(0.56, 0.7, kN(vGP.xz * 0.11) * 0.7 + kN(vGP.xz * 0.6) * 0.3 - 0.3 * (1.0 - uPuddle)) * min(uPuddle * 3.0, 1.0);
#if KTA_RELIEF >= 1
  // (relief, render/relief.ts) water runs into the joints first, then films the sunk blocks
  puddle = max(puddle, min(uWet * 1.6, 1.0) * max(rJoint * 0.9, smoothstep(-0.0006, -0.0022, rH) * min(uPuddle * 2.0, 1.0) * 0.7));
#endif
  // Raindrop rings: two staggered grids of impacts, each ring expanding and fading in ~1 s.
  // Their slope tilts the normal (strongest in puddles, where the water stands).
  float near = 1.0 - smoothstep(12.0, 30.0, length(vGP - ktaCam));
  if (near > 0.0 && uRain > 0.0) {
    for (int k = 0; k < 2; k++) {
      vec2 q = vGP.xz * 2.2 + float(k) * vec2(0.37, 0.61);
      vec2 c = floor(q);
      float ph = fract(uTime * (0.8 + 0.4 * kH2(c + 3.7)) + kH2(c + 7.7));
      vec2 f = fract(q) - 0.5 - (vec2(kH2(c), kH2(c + 3.1)) - 0.5) * 0.5;
      float r = length(f);
      float d = r - ph * 0.45;
      float w = exp(-d * d * 700.0) * (1.0 - ph) * (1.0 - ph);
      ripN += f / max(r, 1e-3) * w * sin(d * 70.0);
    }
    ripN *= near * uRain * mix(0.25, 1.0, puddle);
  }
  diffuseColor.rgb *= mix(1.0, 0.6, uWet);
  diffuseColor.rgb *= 1.0 - 0.3 * puddle;
}
if (uSnow > 0.0) {
  float snowN = kN(vGP.xz * 0.35) * 0.5 + kN(vGP.xz * 1.9) * 0.32 + kN(vGP.xz * 7.3) * 0.18;
  snowC = min(uSnow * 2.0, 1.0) * smoothstep(0.8 - 0.5 * uSnow, 1.0 - 0.5 * uSnow, snowN * snowMask + 0.2 * snowMask);
#if KTA_RELIEF >= 1
  // (relief) a dusting lies on in the joints after the tops have lost it; proud blocks clear first
  snowC = max(snowC * (1.0 - 0.6 * smoothstep(0.0004, 0.0018, rH) * (1.0 - smoothstep(0.6, 1.0, uSnow))), rJoint * snowMask * min(uSnow * 4.0, 1.0) * (0.5 + 0.4 * kN(vGP.xz * 3.0)));
#endif
  vec3 bareGround = diffuseColor.rgb;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.84, 0.86, 0.9), snowC);
#if KTA_Q >= 1
${TRACKS_BODY}
#endif
  // Heaps pushed to the kerb: greyed with grit and exhaust, lumpy.
  float pile = smoothstep(1.15, 1.55, snowMask) * snowC;
  if (pile > 0.0) diffuseColor.rgb *= mix(vec3(1.0), vec3(0.93, 0.92, 0.9) * mix(0.7, 1.0, kN(vGP.xz * 2.6) * 0.7 + kN(vGP.xz * 9.0) * 0.3), pile);
}
`;

// Cotangent-frame normal mapping for flat ground surfaces.
const GROUND_NORMAL = /* glsl */ `
{
  vec3 N = normalize(vGN);
  vec3 dp1 = dFdx(vGP);
  vec3 dp2 = dFdy(vGP);
  vec2 duv1 = dFdx(guv);
  vec2 duv2 = dFdy(guv);
  vec3 dp2p = cross(dp2, N);
  vec3 dp1p = cross(N, dp1);
  vec3 T = dp2p * duv1.x + dp1p * duv2.x;
  vec3 B = dp2p * duv1.y + dp1p * duv2.y;
  float im = inversesqrt(max(max(dot(T, T), dot(B, B)), 1e-12));
#if KTA_Q < 1
  gNt = vec3(0.0, 0.0, 1.0);
#endif
  vec3 nP = normalize(T * im * gNt.x + B * im * gNt.y + N * max(gNt.z, 0.3));
  normal = normalize((viewMatrix * vec4(nP, 0.0)).xyz);
}
`;

export interface WorldStats {
  chunks: number;
  buildings: number;
  buildingTris: number;
  roadTris: number;
  gpuBytes: number;
  /** Night light-spill layer (a group of streamed cells); hidden in daylight to skip the pass. */
  spill: THREE.Object3D | null;
  /** Building chunks around the camera (meshed and dropped as it moves). */
  stream: ChunkStream;
}

function disposeArray(this: THREE.BufferAttribute) {
  // Free the CPU copy once the GPU has it (memory budget, plan 4.5).
  (this as unknown as { array: unknown }).array = null;
}

export interface SkyUniforms { uTop: THREE.IUniform; uHorizon: THREE.IUniform }

/**
 * Shop trades on the ground floor: a 2 m grid over the shops (R8: 0 none, 1 retail, 2 cafe /
 * restaurant / bar, 3 clothing, 4 salon / clinic, 5 PC방), read by the facade shader so the room
 * behind a sign matches it. rect = (x0, z0, cell size, cells per side).
 */
const SHOP_PLANS = {
  map: { value: new THREE.DataTexture(new Uint8Array(1), 1, 1, THREE.RedFormat) as THREE.DataTexture },
  rect: { value: new THREE.Vector4(0, 0, 1, 0) },
};

/** Trade category (sim/hours) -> interior plan + 1. */
// Plan code (1..5, read as kPlan + 1 = raw mod 8) plus a trade detail in the bits above (raw / 8)
// that only the 최상 baked rooms read (render/interiors-ultra.ts kILayer).
function planOf(cat: string): number {
  if (/^(clothes|vintage|shoes)$/.test(cat)) return 3;
  // A desk and chairs: salons, clinics, and the other counters (estate agents, photo studios...).
  // Detail: 1 salon, 2 clinic, 3 office counter.
  if (/^(hair|nail|massage|clinic|dentist|karaoke|coinkaraoke|realestate|bank|photo|laundry|pilates|studio|tattoo|hotel|guesthouse|photobooth|tarot|dance)$/.test(cat))
    return 4 + 8 * (/^(hair|nail|massage|tattoo)$/.test(cat) ? 1 : /^(clinic|dentist)$/.test(cat) ? 2 : /^(realestate|bank|photo|hotel|guesthouse|tarot)$/.test(cat) ? 3 : 0);
  // Rows of desks with monitors: PC방, arcades, academies (학원). Detail: 1 academy.
  if (/^(pc|arcade|academy|music_academy|art_academy)$/.test(cat)) return 5 + 8 * (/academy$/.test(cat) ? 1 : 0);
  // Food and drink. Detail: 1 cafe, 2 고깃집, 3 pub.
  if (/^(cafe|dessert|bakery|icecream|roomcafe|restaurant|baekban|korean|western|sushi|chinese|pizza|bbq|ramen|mala|vietnamese|thai|mexican|japanese|gukbap|tteokbokki|snack|food|burger|chicken|pocha|izakaya|bar|hof|club|livehall|billiards)$/.test(cat))
    return 2 + 8 * (/^(cafe|dessert|bakery|icecream|roomcafe)$/.test(cat) ? 1 : cat === 'bbq' ? 2 : /^(chicken|pocha|izakaya|bar|hof|club|livehall|billiards)$/.test(cat) ? 3 : 0);
  // Detail: 1 pharmacy.
  return 1 + 8 * (cat === 'pharmacy' ? 1 : 0);
}

/** Shops with their sign (centre, facing yaw, width) and trade category. */
export function setShopPlans(shops: { x: number; z: number; yaw: number; w: number; cat: string }[]) {
  if (!shops.length) return;
  const cell = 2;
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (const s of shops) {
    x0 = Math.min(x0, s.x);
    z0 = Math.min(z0, s.z);
    x1 = Math.max(x1, s.x);
    z1 = Math.max(z1, s.z);
  }
  x0 -= 16;
  z0 -= 16;
  const n = Math.min(2048, Math.ceil(Math.max(x1 - x0, z1 - z0) / cell) + 16);
  const data = new Uint8Array(n * n);
  // Behind the sign first (up to 5 m either side of the wall), then a margin beyond its ends
  // only where no other sign claimed the ground (shop rooms do not line up with the signs).
  for (const margin of [0, 3]) {
    for (const s of shops) {
      const code = planOf(s.cat);
      const ax = Math.cos(s.yaw), az = -Math.sin(s.yaw), nx = Math.sin(s.yaw), nz = Math.cos(s.yaw);
      const half = s.w / 2 + margin, far = (half + 8) / cell, cgx = (s.x - x0) / cell, cgz = (s.z - z0) / cell;
      if (cgx - far > n || cgz - far > n) continue; // (beyond the picture: it holds 4 km a side at most)
      for (let a = -half; a <= half; a += cell * 0.5) {
        for (let d = -5; d <= 5; d += cell * 0.5) {
          const gx = Math.floor((s.x + ax * a + nx * d - x0) / cell), gz = Math.floor((s.z + az * a + nz * d - z0) / cell);
          if (gx < 0 || gz < 0 || gx >= n || gz >= n) continue;
          if (margin === 0 || !data[gz * n + gx]) data[gz * n + gx] = code;
        }
      }
    }
  }
  const t = new THREE.DataTexture(data, n, n, THREE.RedFormat);
  t.needsUpdate = true;
  SHOP_PLANS.map.value.dispose();
  SHOP_PLANS.map.value = t;
  SHOP_PLANS.rect.value.set(x0, z0, cell, n);
}

/** Fade band (start, end in metres from the camera) of the façade kit ring; (0, 0) when off. */
export const KIT_RING = { value: new THREE.Vector2(0, 0) };

// The building's lift on the screen (its pad, render/terrain.ts): vWP stays in the local frame,
// and the camera is brought into that frame (kCamB) for the view rays into the rooms.
const PAD_VARYING = `#ifdef KTA_PAD_ATTR
vKPad = abs(ktaPad.y - ${PAD_ON.toFixed(1)}) < 0.5 ? ktaPad.x : ktaWarp(vWP);
#else
vKPad = ktaWarp(vWP);
#endif`;

export function createBuildingMaterial(night: { value: number }, tex: TextureSet, sky: SkyUniforms) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.86, metalness: 0.0 });
  m.onBeforeCompile = (s) => {
    s.uniforms.uNightMix = NIGHT_MIX; // night window lighting (render/nightlight.ts)
    s.uniforms.uKtaFolk = { value: 0 };
    s.uniforms.uNight = night;
    s.uniforms.uShopMap = SHOP_PLANS.map;
    s.uniforms.uShopRect = SHOP_PLANS.rect;
    s.uniforms.tWallA = tex.u.tWallA; // shared: the HD set swaps in later (render/textures.ts)
    s.uniforms.tWallN = tex.u.tWallN;
    s.uniforms.uTop = sky.uTop;
    s.uniforms.uHorizon = sky.uHorizon;
    s.uniforms.uWet = SURFACE.uWet;
    s.uniforms.uSnow = SURFACE.uSnow;
    s.uniforms.uKitRing = KIT_RING;
    s.uniforms.uFacIdx = FACADE_TABLE.uFacIdx;
    s.uniforms.uFacPar = FACADE_TABLE.uFacPar;
    s.uniforms.uFacRect = FACADE_TABLE.uFacRect;
    Object.assign(s.uniforms, FACADE_GLASS); // breakable glass (render/glassfx.ts)
    Object.assign(s.uniforms, OPENINGS); // fronts of the shops one walks into (render/openings.ts)
    Object.assign(s.uniforms, PILOTI_MASK, FRONT_MASK); // piloti car parks built in 3D (render/piloti.ts)
    if (Q.relief) Object.assign(s.uniforms, RELIEF); // surface relief (render/relief.ts)
    if (Q.interiors) Object.assign(s.uniforms, ROOM_HQ); // 최상 baked rooms (render/interiors-ultra.ts)
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 aFacade;\nattribute vec2 aStorey;\nattribute vec4 aPart;\nvarying vec2 vFacade;\nflat varying vec4 vFacadeId;\nflat varying vec4 vPart;\nvarying vec3 vWP;\nvarying vec3 vWN;\nvarying float vKPad;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFacade = aFacade.xy;\nvFacadeId = vec4(aFacade.zw, aStorey);\nvPart = aPart;\nvWP = (modelMatrix * vec4(position, 1.0)).xyz;\nvWN = normalize(mat3(modelMatrix) * normal);\n' + PAD_VARYING);
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\n#define KTA_Q ${Q.shader}\n${PANO_ON ? '#define KTA_PANE_SKY 1\n' : ''}#define KTA_FACMIX ${FACMIX}\n${DRESS_ON ? '#define KTA_DRESS 1\n' : ''}#define KTA_SHOP ${NIGHT_GLOW.shop.toFixed(3)}\n#define KTA_SHUT ${NIGHT_GLOW.shut.toFixed(3)}\n#define KTA_HOME ${NIGHT_GLOW.home.toFixed(3)}\n#define KTA_OFFICE ${NIGHT_GLOW.office.toFixed(3)}\n#define KTA_CITY ${NIGHT_GLOW.city.toFixed(3)}\nprecision highp sampler2DArray;\nuniform float uNight;\nuniform float uWet;\nuniform float uSnow;\nuniform vec3 uTop;\nuniform vec3 uHorizon;\nuniform sampler2DArray tWallA;\nuniform sampler2DArray tWallN;\nuniform sampler2D uShopMap;\nuniform vec4 uShopRect;\nuniform vec2 uKitRing;\nuniform sampler2D uFacIdx;\nuniform sampler2D uFacPar;\nuniform vec4 uFacRect;\nvarying vec2 vFacade;\nflat varying vec4 vFacadeId;\nflat varying vec4 vPart;\nvarying vec3 vWP;\nvarying vec3 vWN;\nvarying float vKPad;\n#define kCamB (cameraPosition - vec3(0.0, vKPad, 0.0))\n${HASH}\n${reliefHead(false)}\n${roomHQHead()}\n${INTERIOR}\n${DRESS_ON ? WINDOW_DRESS : ''}\n${FACADE_GLASS_HEAD}\n${WINDOWS}\n${PILOTI_HEAD}\n${FRONT_HEAD}\n${OPENINGS_HEAD}`,
      )
      .replace('#include <color_fragment>', `#include <color_fragment>\nif (kOpening(vWP, vKPad, vWN)) discard;\n${FACADE}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = fRough;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${FACADE_NORMAL}`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += fEmis;');
    s.fragmentShader = NIGHT_DECL + s.fragmentShader; // night window lighting (render/nightlight.ts)
  };
  m.customProgramCacheKey = () => 'kta-facade-tex-28-q' + Q.shader + reliefKey() + roomHQKey();
  return m;
}

/** Openings in the ground and sidewalks over the subway's street stairs (inside the canopies):
 * centre x, z, cos(yaw), sin(yaw) and half sizes in the stair's frame. */
const MAX_HOLES = 16;
const HOLES = {
  uHole: { value: Array.from({ length: MAX_HOLES }, () => new THREE.Vector4()) },
  uHoleH: { value: Array.from({ length: MAX_HOLES }, () => new THREE.Vector2()) },
  uHoleN: { value: 0 },
};
type GroundHole = { cx: number; cz: number; yaw: number; hx: number; hz: number };
let allHoles: GroundHole[] = [];
let holesAt: [number, number] | null = null;
export function setGroundHoles(holes: GroundHole[]) {
  allHoles = holes.slice();
  holesAt = null;
  focusGroundHoles(0, 0);
}
/** A map has more street stairs than the shader's loop holds: keep the ones nearest the camera
 * (re-picked when it has moved 12 m). */
export function focusGroundHoles(x: number, z: number) {
  if (holesAt && Math.hypot(x - holesAt[0], z - holesAt[1]) < 12) return;
  holesAt = [x, z];
  if (allHoles.length > MAX_HOLES) allHoles.sort((p, q) => Math.hypot(p.cx - x, p.cz - z) - Math.hypot(q.cx - x, q.cz - z));
  const n = Math.min(allHoles.length, MAX_HOLES);
  for (let i = 0; i < n; i++) {
    const h = allHoles[i];
    HOLES.uHole.value[i].set(h.cx, h.cz, Math.cos(h.yaw), Math.sin(h.yaw));
    HOLES.uHoleH.value[i].set(h.hx, h.hz);
  }
  HOLES.uHoleN.value = n;
}
/**
 * Downtown (kta_core::props::Downtown): the office share of every 100 m cell, from 0.3 up the
 * streets are dressed as the city centre's. Here it paves the pavements, the plazas and the
 * open ground in light grey granite slabs (화강석 판석) instead of the grey concrete blocks and
 * brick pavers of the rest of the city, as around 시청·광화문·종로.
 */
const DOWNTOWN = {
  tDowntown: { value: null as THREE.Texture | null },
  /** x0, z0 of the raster, 1 / its width and height in metres. */
  uDtBox: { value: new THREE.Vector4(0, 0, 0, 0) },
};
let downtownRaster: { x0: number; z0: number; cell: number; w: number; h: number; s: Float32Array } | null = null;
export function setDowntown(game: Game) {
  const g = game.downtown_grid();
  const [x0, z0, cell, w, h] = [g[0], g[1], g[2], g[3] | 0, g[4] | 0];
  const s = g.subarray(5);
  downtownRaster = { x0, z0, cell, w, h, s };
  const data = new Uint8Array(Math.max(1, w * h));
  for (let i = 0; i < w * h; i++) data[i] = Math.round(Math.min(1, s[i]) * 255);
  const t = new THREE.DataTexture(data, Math.max(1, w), Math.max(1, h), THREE.RedFormat, THREE.UnsignedByteType);
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  DOWNTOWN.tDowntown.value = t;
  DOWNTOWN.uDtBox.value.set(x0, z0, w > 0 ? 1 / (w * cell) : 0, h > 0 ? 1 / (h * cell) : 0);
}
/** Is (x, z) downtown (office share 0.3 and up, the core's rule)? */
export function isDowntown(x: number, z: number) {
  const r = downtownRaster;
  if (!r) return false;
  const i = Math.floor((x - r.x0) / r.cell), j = Math.floor((z - r.z0) / r.cell);
  return i >= 0 && j >= 0 && i < r.w && j < r.h && r.s[j * r.w + i] >= 0.3;
}
const DOWNTOWN_LIB = /* glsl */ `
uniform sampler2D tDowntown;
uniform vec4 uDtBox;
// 0 outside downtown, 1 inside, blended over the edge of a 100 m cell.
// 양화로 round 홍대입구역: the forecourts between the buildings and the pavement are laid with the same
// slabs, square to the street (photographs of 2018-2024, docs (141)). x: share, yz: metres along and across it.
vec3 kAvenue(vec2 p) {
  const vec2 A = vec2(-450.0, 335.0), D = vec2(0.7246, -0.6892);
  vec2 q = p - A;
  float u = dot(q, D), v = dot(q, vec2(-D.y, D.x));
  return vec3((1.0 - smoothstep(34.0, 38.0, abs(v))) * smoothstep(0.0, 8.0, u) * (1.0 - smoothstep(696.0, 704.0, u)), u, v);
}
float kDowntown(vec2 p) {
  vec2 uv = (p - uDtBox.xy) * uDtBox.zw;
  if (uDtBox.z <= 0.0 || uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) return 0.0;
  return smoothstep(0.27, 0.33, texture(tDowntown, uv).r);
}
// Granite slab paving (화강석 판석 보도): 600 x 300 mm slabs in running bond along p.x, light
// grey with a fine black-and-white speckle, narrow dark joints. Per-slab tone and the speckle
// settle to their mean once smaller than a pixel. p and its pixel footprint pw in metres.
vec3 kSlab(vec2 p, vec2 pw) {
  vec2 q = p / vec2(0.6, 0.3);
  q.x += 0.5 * mod(floor(q.y), 2.0);
  vec2 bi = floor(q);
  vec2 bw = pw / vec2(0.6, 0.3);
  float bF = 1.0 - smoothstep(0.25, 0.8, max(bw.x, bw.y));
  float h1 = mix(0.5, kH2(bi + 23.0), bF);
  // (trodden: a good deal darker than the new stone, the slabs a little apart in hue)
  vec3 c = mix(vec3(0.29, 0.295, 0.297), vec3(0.31, 0.29, 0.265), smoothstep(0.4, 0.95, mix(0.4, kH2(bi * 1.3 + 71.0), bF))) * (0.85 + 0.26 * h1);
  float sp = kH2(floor(p * 220.0) + 7.0);
  float spF = 1.0 - smoothstep(0.3, 1.0, max(pw.x, pw.y) * 220.0);
  c = mix(c, vec3(0.1), mix(0.07, step(0.88, sp) * 0.7, spF));
  c = mix(c, vec3(0.62), mix(0.03, step(sp, 0.06) * 0.5, spF));
  c *= (0.88 + 0.14 * kN(p * 0.08 + 5.0)) * (0.96 + 0.06 * kN(p * 0.9 + 1.0));
  vec2 jw = max(bw, vec2(0.01, 0.02));
  float joint = max(kPulse(q.x + 0.006, 0.0, 0.012, jw.x), kPulse(q.y + 0.012, 0.0, 0.024, jw.y));
  return mix(c, c * 0.5, joint);
}
// The avenue's slabs: a darker course every few metres, a dark slab here and there, a warm grey.
vec3 kAvSlab(vec3 av, float px) {
  vec3 c = kSlab(av.yz, vec2(px)) * vec3(1.08, 0.98, 0.87);
  vec2 sb = vec2(floor(av.y / 0.6 + 0.5 * mod(floor(av.z / 0.3), 2.0)), floor(av.z / 0.3));
  float band = step(0.86, fract(av.y / 4.2)), odd = step(0.94, kH2(sb + 41.0)) * (1.0 - smoothstep(0.1, 0.4, px));
  return c * (1.0 - 0.34 * max(band, odd));
}
`;
const HOLE_DISCARD = `for (int i = 0; i < ${MAX_HOLES}; i++) {
  if (i >= uHoleN) break;
  vec4 h = uHole[i];
  vec2 d = vGP.xz - h.xy;
  vec2 l = vec2(d.x * h.z - d.y * h.w, d.x * h.w + d.y * h.z);
  if (abs(l.x) < uHoleH[i].x && abs(l.y) < uHoleH[i].y && abs(vGP.y) < 0.6) discard;
}
if (vGP.y > KTA_CUT && vGP.y < 0.6 && kChannel(vGP.xz)) discard;`;
// (KTA_CUT: in a cutting the ground goes, 8 cm down; the road that goes down into it stays, and only what
// crosses it at street level, 3 cm up at least, is cut)

/** The same wells through another material laid on the ground (a lawn's: render/parks.ts). */
export function openWells<M extends THREE.Material>(m: M): M {
  const was = m.onBeforeCompile.bind(m), key = m.customProgramCacheKey.bind(m);
  m.onBeforeCompile = (s, r) => {
    was(s, r);
    Object.assign(s.uniforms, HOLES);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWell;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWell = (modelMatrix * vec4(position, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vWell;\nuniform vec4 uHole[${MAX_HOLES}];\nuniform vec2 uHoleH[${MAX_HOLES}];\nuniform int uHoleN;`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\nfor (int i = 0; i < ${MAX_HOLES}; i++) {\n  if (i >= uHoleN) break;\n  vec4 h = uHole[i];\n  vec2 d = vWell.xz - h.xy, l = vec2(d.x * h.z - d.y * h.w, d.x * h.w + d.y * h.z);\n  if (abs(l.x) < uHoleH[i].x && abs(l.y) < uHoleH[i].y && abs(vWell.y) < 0.6) discard;\n}`);
  };
  m.customProgramCacheKey = () => key() + '-wells';
  return m;
}

function groundShader(tex: TextureSet, body: string, extraVert: string) {
  return (s: THREE.WebGLProgramParametersWithUniforms) => {
    Object.assign(s.uniforms, HOLES, DOWNTOWN, STREET, RIVER, TRACKS, LANE, WILD);
    if (Q.relief) Object.assign(s.uniforms, RELIEF); // surface relief (render/relief.ts)
    s.uniforms.tGroundA = tex.u.tGroundA; // shared: the HD set swaps in later (render/textures.ts)
    s.uniforms.tGroundN = tex.u.tGroundN;
    s.uniforms.tBusText = { value: busText() };
    s.uniforms.uWet = SURFACE.uWet;
    s.uniforms.uSnow = SURFACE.uSnow;
    s.uniforms.uSnowRoad = SURFACE.uSnowRoad;
    s.uniforms.uPuddle = SURFACE.uPuddle;
    s.uniforms.uRain = SURFACE.uRain;
    s.uniforms.uTime = SURFACE.uTime;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vGP;\nvarying vec3 vGN;\n${extraVert}`)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGP = (modelMatrix * vec4(position, 1.0)).xyz;\nvGN = vec3(0.0, 1.0, 0.0);')
      // the land's slope (render/terrain.ts): the shading normal leans with the drawn ground
      .replace('#include <project_vertex>', '#include <project_vertex>\nvGN = ktaShear(vGN, vGP);');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\n#define KTA_Q ${Q.shader}\n#define KTA_CUT ${extraVert ? '0.028' : '-0.1'}\nprecision highp sampler2DArray;\nuniform sampler2DArray tGroundA;\nuniform sampler2DArray tGroundN;\nuniform sampler2D tBusText;\nuniform float uWet;\nuniform float uSnow;\nuniform float uSnowRoad;\nuniform float uPuddle;\nuniform float uRain;\nuniform float uTime;\nuniform vec4 uHole[${MAX_HOLES}];\nuniform vec2 uHoleH[${MAX_HOLES}];\nuniform int uHoleN;\nvarying vec3 vGP;\nvarying vec3 vGN;\n${HASH}\n${GROUND_LIB}\n${DOWNTOWN_LIB}\n${STREET_LIB}\n${RIVER_LIB}\n${TRACKS_LIB}\n${LANE_LIB}\n${extraVert ? '' : WILD_LIB}\n${reliefHead(true)}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${HOLE_DISCARD}\nfloat snowMask = 1.0, trodK = 0.25, laneT = 0.0;\nvec2 trodQ = vGP.xz;\n${Q.relief ? 'float rH = 0.0, rJoint = 0.0;' : ''}\n${body}\n${SURFACE_WEATHER}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, mix(0.3, 0.03, puddle), uWet);\nroughnessFactor = mix(roughnessFactor, 0.84, snowC);\nroughnessFactor = mix(roughnessFactor, 0.34, trackWet * 0.7);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\ngNt = mix(gNt, vec3(0.0, 0.0, 1.0), max(puddle, snowC));\ngNt.xy += ripN * 0.9;\n${GROUND_NORMAL}\n#if KTA_Q >= 1\n${TRACKS_NORMAL}\n#endif`);
  };
}

export function createRoadMaterial(tex: TextureSet) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92, metalness: 0.0 });
  const base = groundShader(tex, ROAD, 'attribute vec4 aRoad;\nvarying vec4 vRoad;');
  m.onBeforeCompile = (s) => {
    base(s);
    s.vertexShader = s.vertexShader.replace('vGN = vec3(0.0, 1.0, 0.0);', 'vGN = normalize(normal);\nvRoad = aRoad;');
    s.fragmentShader = s.fragmentShader.replace('varying vec3 vGN;', 'varying vec3 vGN;\nvarying vec4 vRoad;');
  };
  m.customProgramCacheKey = () => 'kta-road-tex-19-q' + Q.shader + reliefKey();
  return m;
}

export function createGroundMaterial(tex: TextureSet) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92 });
  m.onBeforeCompile = groundShader(
    tex,
    `vec2 gRv = kRiver(vGP.xz);
     if (gRv.x > 0.0) discard; // over the Han (render/hanriver.ts draws the banks and the water)
     vec2 guv = vGP.xz / 2.0;
     vec2 gpW = fwidth(vGP.xz);
#if KTA_RELIEF >= 2
     // brick pavers' parallax (render/relief.ts kPomArr), as on the paver roads
     vec2 ggx = dFdx(guv), ggy = dFdy(guv);
     vec3 gRd = normalize(vGP - ktaCam);
     vec2 gView = gRd.xz / max(-gRd.y, 0.3);
     int gN = kReliefSteps(length(gView) * 0.012 / max(max(gpW.x, gpW.y), 1e-5));
     float gDep = 0.0;
     float gSun = 1.0;
     if (gN > 0) {
       vec3 ph = kPomArr(tGroundH, 1.0, guv, gView * 0.006, ggx, ggy, gN);
       guv = ph.xy;
       gDep = ph.z;
#if KTA_RELIEF >= 3
       if (gDep > 0.04) gSun = kPomShadow(tGroundH, 1.0, guv, gDep, uSunL.xz / max(uSunL.y, 0.15) * 0.006, ggx, ggy);
#endif
     }
     vec3 gNt = textureGrad(tGroundN, vec3(guv, 1.0), ggx, ggy).xyz * 2.0 - 1.0;
     vec3 gc = textureGrad(tGroundA, vec3(guv, 1.0), ggx, ggy).rgb * 0.85 * (1.0 - 0.4 * gDep) * mix(1.0, 0.6, (1.0 - gSun) * smoothstep(0.05, 0.25, uSunL.y));
     rJoint = smoothstep(0.62, 0.95, gDep);
     rH = -0.012 * gDep;
#else
     vec3 gNt = texture(tGroundN, vec3(guv, 1.0)).xyz * 2.0 - 1.0;
     vec3 gc = texture(tGroundA, vec3(guv, 1.0)).rgb * 0.85;
#endif
     gc *= (0.86 + 0.2 * kN(vGP.xz * 0.07 + 2.0)) * (0.93 + 0.12 * kN(vGP.xz * 0.6 + 8.0));
     if (gRv.y > 0.02) {
       // riverside park (한강공원): lawn
       gc = mix(gc, kLawn(vGP.xz, gpW), smoothstep(0.02, 0.6, gRv.y));
       gNt = normalize(mix(gNt, vec3(0.0, 0.0, 1.0), gRv.y * 0.8));
#if KTA_RELIEF >= 1
       rJoint *= 1.0 - smoothstep(0.02, 0.6, gRv.y);
       rH *= 1.0 - smoothstep(0.02, 0.6, gRv.y);
#endif
     }
     float gBa;
     int gBk = kBack(vGP.xz, gBa);
     if (gBk > 0) {
       vec3 bn;
       float bj;
       gc = kBackPave(vGP.xz, max(gpW.x, gpW.y), gBk, gBa, bn, bj);
       guv = vGP.xz;
       gNt = bn;
#if KTA_RELIEF >= 1
       rJoint = bj;
       rH = -0.004 * bj;
#endif
     }
     // (명동's blocks run to the walls; the riverside park keeps its lawn)
     float gDt = gBk > 3 ? 0.0 : kDowntown(vGP.xz) * (1.0 - smoothstep(0.02, 0.6, gRv.y));
     vec3 gAv = kAvenue(vGP.xz);
     if (gAv.x > gDt) {
       vec3 sl = kAvSlab(gAv, max(gpW.x, gpW.y));
       gc = mix(gc, sl, gAv.x);
       gNt = normalize(mix(gNt, vec3(0.0, 0.0, 1.0), gAv.x));
#if KTA_RELIEF >= 1
       rJoint *= 1.0 - gAv.x;
       rH *= 1.0 - gAv.x;
#endif
       gDt = 0.0;
     }
     float gLn = gBk > 0 || gAv.x > 0.5 ? 0.0 : kLaneAt(vGP.xz) * (1.0 - smoothstep(0.02, 0.6, gRv.y));
     gDt *= 1.0 - gLn;
     if (gLn > 0.0) {
       // beside a back lane: the lane's own asphalt up to the walls (render/lanefield.ts)
       vec3 ln;
       vec3 lc = kLaneRoad(vGP.xz, max(gpW.x, gpW.y), distance(vGP, ktaCam) < 90.0, ln);
       gc = mix(gc, lc, gLn);
       guv = vGP.xz / 4.0;
       gNt = normalize(mix(gNt, ln, gLn));
#if KTA_RELIEF >= 1
       rJoint *= 1.0 - gLn;
       rH *= 1.0 - gLn;
#endif
     }
     if (gDt > 0.0) {
       // Downtown open ground (forecourts, plazas): granite slabs, or the avenue's pavement.
       int gSt = kStreet(vGP.xz);
       gc = mix(gc, gSt > 0 ? kPave(vGP.xz, gpW, gSt, -1.0, 0.0) : kSlab(vGP.xz, gpW), gDt);
       gNt = normalize(mix(gNt, vec3(0.0, 0.0, 1.0), gDt));
#if KTA_RELIEF >= 1
       rJoint *= 1.0 - gDt;
       rH *= 1.0 - gDt;
#endif
     }
     // open ground nobody paved (render/wildground.ts)
     vec3 gWc;
     float gWi = gBk > 0 ? 0.0 : kWild(vGP.xz, gpW, gWc) * (1.0 - gDt) * (1.0 - gLn) * (1.0 - gAv.x) * (1.0 - smoothstep(0.02, 0.6, gRv.y));
     if (gWi > 0.0) {
       gc = mix(gc, gWc, gWi);
       gNt = normalize(mix(gNt, vec3(0.0, 0.0, 1.0), gWi * 0.9));
#if KTA_RELIEF >= 1
       rJoint *= 1.0 - gWi;
       rH *= 1.0 - gWi;
#endif
     }
     // The wooded hills round the city (북악산, 인왕산 and the ranges behind them), which had the pavement's
     // blocks to their tops: pine and oak in clumps with the light on one side, pale granite where it is steep.
     vec3 gWp = cameraPosition - (vec4(vViewPosition, 0.0) * viewMatrix).xyz;
     float gSlope = 1.0 - normalize(vGN).y;
     float gWood = max(smoothstep(0.02, 0.05, gSlope) * smoothstep(22.0, 42.0, gWp.y) * smoothstep(250.0, 600.0, length(vViewPosition)), smoothstep(95.0, 135.0, gWp.y) * smoothstep(0.012, 0.03, gSlope));
     if (gWood > 0.0) {
       float far = smoothstep(2.0, 14.0, max(gpW.x, gpW.y));
       float crown = mix(kN(vGP.xz * 0.19 + 5.0), 0.5, far);
       vec3 wood = kWoodTop(vGP.xz, gpW);
       float bare = smoothstep(0.72, 0.84, kN(vGP.xz * 0.018 + 21.0) * 0.6 + kN(vGP.xz * 0.07 + 2.0) * 0.2 + gSlope * 1.3);
       wood = mix(wood, vec3(0.34, 0.32, 0.29) * (0.75 + 0.5 * crown), bare);
       gc = mix(gc, wood, gWood);
       vec2 dome = vec2(kN(vGP.xz * 0.09 + vec2(0.6, 0.0)) - kN(vGP.xz * 0.09 - vec2(0.6, 0.0)), kN(vGP.xz * 0.09 + vec2(0.0, 0.6)) - kN(vGP.xz * 0.09 - vec2(0.0, 0.6)));
       gNt = normalize(mix(gNt, vec3(dome * mix(0.8, 0.3, far), 1.0), gWood));
#if KTA_RELIEF >= 1
       rJoint *= 1.0 - gWood;
       rH *= 1.0 - gWood;
#endif
     }
     if (distance(vGP, ktaCam) < 40.0) {
       vec4 lit = kLitter(vGP.xz, 0.035 * smoothstep(0.5, 0.85, kN(vGP.xz * 0.06 + 4.0)) + 0.003);
       lit.a *= 1.0 - smoothstep(0.006, 0.02, max(gpW.x, gpW.y));
       gc = mix(gc, lit.rgb, lit.a);
       gNt = normalize(mix(gNt, vec3(0.0, 0.0, 1.0), lit.a));
     }
     diffuseColor.rgb = gc;`,
    '',
  );
  m.customProgramCacheKey = () => 'kta-ground-tex-17-q' + Q.shader + reliefKey();
  return m;
}

/** '버스전용' road text as a white-on-black mask (system Korean font, bold). */
function busText(): THREE.Texture {
  const c = document.createElement('canvas');
  // Top half '버스전용' (v 0.5-1), bottom half '천천히' for the housing alleys (v 0-0.5).
  c.width = 512;
  c.height = 512;
  const g = c.getContext('2d')!;
  g.fillStyle = '#000';
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = '#fff';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  // Narrow, tall letters: drawn wide here, the lane stretches them along the road.
  g.font = 'bold 200px "Pretendard", "Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
  const row = (chars: string[], y: number, sx: number) =>
    chars.forEach((ch, i) => {
      g.save();
      g.translate((i + 0.5) * (c.width / chars.length), y);
      g.scale(sx, 1.1);
      g.fillText(ch, 0, 0);
      g.restore();
    });
  row(['버', '스', '전', '용'], 128, 0.62);
  row(['천', '천', '히'], 384, 0.8);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.NoColorSpace;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.anisotropy = 4;
  return t;
}

/**
 * Building meshes follow the camera: the map can be any size, what is in memory is the ring
 * around the viewer. Within `near` a chunk has its full form, out to `far` the distant form
 * (walls and flat roof, no shadow), beyond that nothing (the air hides it). Chunks are meshed by
 * the core on demand, a few per frame, nearest first.
 */
export class ChunkStream {
  private readonly n: number;
  private readonly bounds: Float32Array;
  private readonly state: Uint8Array; // 0 none, 1 distant, 2 full
  private readonly meshes: (THREE.Mesh | null)[];
  private readonly bytes: Float64Array;
  near = 520;
  far = 1700;
  /** The ground-level layers stream along with the buildings (same centre, own radii). */
  ground: GroundStream | null = null;
  /** The open ground's tiles on the land's heights (render/terrainground.ts), if any. */
  tiles: GroundTiles | null = null;
  /** Which open ground is a back lane's (render/lanefield.ts). */
  readonly lanes: LaneField;
  constructor(private game: Game, private memory: WebAssembly.Memory, private scene: THREE.Scene, private mat: THREE.Material, private stats: WorldStats) {
    this.lanes = new LaneField(game);
    this.n = game.chunk_count();
    this.bounds = new Float32Array(this.n * 4);
    for (let i = 0; i < this.n; i++) this.bounds.set(game.chunk_bounds(i), i * 4);
    this.state = new Uint8Array(this.n);
    this.meshes = new Array(this.n).fill(null);
    this.bytes = new Float64Array(this.n);
  }
  private drop(i: number) {
    const m = this.meshes[i];
    if (!m) return;
    this.scene.remove(m);
    dropWalls(m);
    if (!this.pool.drop(m)) m.geometry.dispose();
    this.meshes[i] = null;
    this.stats.chunks--;
    this.stats.buildings -= m.userData.buildings as number;
    this.stats.buildingTris -= m.userData.tris as number;
    this.stats.gpuBytes -= this.bytes[i];
  }
  private readonly pool = new Pool({ position: { size: 3, array: 'f32' }, normal: { size: 3, array: 'i8', norm: true }, aFacade: { size: 4, array: 'u16' }, aStorey: { size: 2, array: 'u16' }, aPart: { size: 4, array: 'u16' }, ktaPad: { size: 2, array: 'f32' } });
  private build(i: number, far: boolean) {
    this.drop(i);
    const d = this.game.chunk_build(i, far);
    const buf = this.memory.buffer;
    const pos = new Float32Array(buf, d[0], d[1]).slice();
    const nrm = new Int8Array(buf, d[2], d[3]).slice();
    const att = new Uint16Array(buf, d[4], d[5]).slice();
    const idx = this.without(i, pos, new Uint16Array(buf, d[6], d[7]).slice());
    const sty = new Uint16Array(buf, d[11], d[12]).slice();
    const part = new Uint16Array(buf, d[13], d[14]).slice();
    // Each building lifted by one height (its pad, render/terrain.ts) where the land is not flat.
    const pad = d[10] ? new Float32Array(buf, d[9], d[10]) : null;
    const pa = pad && new Float32Array(d[10] * 2);
    if (pad) for (let k = 0; k < d[10]; k++) {
      pa![k * 2] = pad[k];
      pa![k * 2 + 1] = PAD_ON;
    }
    // (all of one material: from shared buffers, in one draw, render/pool.ts)
    let g = pa && this.pool.put({ position: pos, normal: nrm, aFacade: att, aStorey: sty, aPart: part, ktaPad: pa }, idx);
    if (!g) {
      g = new THREE.BufferGeometry();
      const put = (k: string, a: THREE.TypedArray, n: number, norm = false) => g!.setAttribute(k, new THREE.BufferAttribute(a, n, norm).onUpload(disposeArray));
      put('aStorey', sty, 2);
      put('aPart', part, 4);
      put('position', pos, 3);
      put('normal', nrm, 3, true);
      put('aFacade', att, 4);
      g.setIndex(new THREE.BufferAttribute(idx, 1).onUpload(disposeArray));
      if (pa) put('ktaPad', pa, 2);
    }
    const b = this.bounds, o = i * 4;
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(b[o], b[o + 1], b[o + 2]), b[o + 3]);
    g.boundingBox = new THREE.Box3(new THREE.Vector3(b[o] - b[o + 3], 0, b[o + 2] - b[o + 3]), new THREE.Vector3(b[o] + b[o + 3], b[o + 1] + b[o + 3], b[o + 2] + b[o + 3]));
    const mesh = new THREE.Mesh(g, this.mat);
    mesh.castShadow = !far;
    mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    mesh.userData = { buildings: d[8], tris: d[7] / 3 };
    // (its walls hide what is behind them: render/occlusion.ts)
    if (pad || !terrainOn()) mesh.userData.drawnBox = boxOf(pos, pad);
    addWalls(mesh, pos, nrm, idx, pad);
    mesh.name = 'surface:buildings'; // render/viewcull.ts
    this.pool.join(mesh);
    this.scene.add(mesh);
    this.meshes[i] = mesh;
    this.bytes[i] = pos.byteLength + nrm.byteLength + att.byteLength + idx.byteLength;
    this.stats.chunks++;
    this.stats.buildings += d[8];
    this.stats.buildingTris += d[7] / 3;
    this.stats.gpuBytes += this.bytes[i];
  }
  /** Bring the ring around (x, z) up to date: at most `budget` chunks are meshed per call. */
  /** `only`: for the first picture, what passes this test (x, z, radius). */
  update(x: number, z: number, budget = 3, only?: (x: number, z: number, r: number) => boolean) {
    this.tiles?.update(x, z);
    this.lanes.update(x, z, budget === Infinity);
    if (this.ground) {
      this.ground.far = this.far;
      this.ground.near = Math.min(this.near + 130, this.far);
      // A road cell costs about as much as a few building chunks: one a frame while streaming.
      this.ground.update(x, z, budget === Infinity ? Infinity : 1, only);
    }
    const b = this.bounds, todo: [number, number, number][] = [];
    for (let i = 0; i < this.n; i++) {
      const d = Math.hypot(b[i * 4] - x, b[i * 4 + 2] - z) - b[i * 4 + 3];
      const cur = this.state[i];
      // Hysteresis: a chunk keeps its form a little past the radius it was given it at.
      let want = d < this.near ? 2 : d < this.far ? 1 : 0;
      if (cur === 2 && want === 1 && d < this.near * 1.2) want = 2;
      if (cur !== 0 && want === 0 && d < this.far * 1.12) want = cur === 2 ? 1 : cur;
      if (want === cur && !(cur !== 0 && this.dirty.has(i))) continue;
      if (only && !only(b[i * 4], b[i * 4 + 2], b[i * 4 + 3])) continue;
      if (want === 0) {
        this.drop(i);
        this.state[i] = 0;
        this.dirty.delete(i);
      } else todo.push([d, i, want]);
    }
    if (!todo.length) return 0;
    todo.sort((p, q) => p[0] - q[0]);
    const k = Math.min(budget, todo.length);
    for (let j = 0; j < k; j++) {
      this.build(todo[j][1], todo[j][2] === 1);
      this.state[todo[j][1]] = todo[j][2];
      this.dirty.delete(todo[j][1]);
    }
    return todo.length - k;
  }
  private left: { h: number; pts: [number, number][]; x: number; z: number }[] = [];
  /** Leave these buildings out (render/fronts/ draws them); the chunks they stand in are meshed
   * again within the usual budget (a few frames, seen from far off). */
  leave(list: { h: number; pts: [number, number][] }[]) {
    const was = this.left;
    this.left = list.map((q) => ({ ...q, x: q.pts[0][0], z: q.pts[0][1] }));
    const key = (q: { x: number; z: number }) => `${q.x},${q.z}`;
    const a = new Set(was.map(key)), b = new Set(this.left.map(key));
    const moved = [...was.filter((q) => !b.has(key(q))), ...this.left.filter((q) => !a.has(key(q)))];
    for (let i = 0; i < this.n; i++) if (this.state[i] && moved.some((q) => this.reaches(i, q))) this.dirty.add(i);
  }
  private reaches(i: number, q: { x: number; z: number }) {
    const b = this.bounds, o = i * 4;
    return Math.hypot(b[o] - q.x, b[o + 2] - q.z) < b[o + 3] + 30;
  }
  /** The triangles not of a building left out (those whose corners all stand on its outline or in it). */
  private without(i: number, pos: Float32Array, idx: Uint16Array): Uint16Array {
    const near = this.left.filter((q) => this.reaches(i, q));
    if (!near.length) return idx;
    const n = pos.length / 3, own = new Uint8Array(n);
    for (let v = 0; v < n; v++) {
      const x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2];
      near.forEach((q, k) => {
        if (!own[v] && Math.abs(q.x - x) < 60 && Math.abs(q.z - z) < 60 && y < q.h + 1.5 && inPoly(q.pts, x, z, 0.05)) own[v] = k + 1;
      });
    }
    const out = new Uint16Array(idx.length);
    let m = 0;
    for (let t = 0; t < idx.length; t += 3) if (!own[idx[t]] || !own[idx[t + 1]] || !own[idx[t + 2]]) out[m++] = idx[t], out[m++] = idx[t + 1], out[m++] = idx[t + 2];
    return out.slice(0, m);
  }
  private readonly dirty = new Set<number>();
  /** The core changed these chunks' buildings (apartment complexes, render/complexes.ts): mesh
   *  those built again, in place, nearest first, within the usual budget. */
  refresh(ids: ArrayLike<number>) {
    for (let j = 0; j < ids.length; j++) if (this.state[ids[j]] !== 0) this.dirty.add(ids[j]);
  }
}

/** Contact shadow strips along walls (cheap baked AO). */
function createSkirtMaterial() {
  return new THREE.ShaderMaterial({
    vertexShader: /* glsl */ `
      #include <common>
      #include <fog_pars_vertex>
      #include <kta_warp_vertex>
      attribute float aA;
      varying float vA;
      void main() {
        vA = aA;
        vec4 mvPosition = ktaMV(position);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */ `
      #include <common>
      #include <fog_pars_fragment>
      varying float vA;
      void main() {
        float a = vA * vA * 0.6;
        #ifdef USE_FOG
          a *= 1.0 - smoothstep(fogNear, fogFar, vFogDepth);
        #endif
        gl_FragColor = vec4(0.0, 0.0, 0.0, a);
      }`,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {}]),
    fog: true,
    transparent: true,
    depthWrite: false,
  });
}

/**
 * Night light spill from shop fronts: multiply-add blending (dst * (1 + k)) brightens the
 * pavement in proportion to its own albedo, like real light.
 */
function createSpillMaterial(night: { value: number }) {
  return new THREE.ShaderMaterial({
    vertexShader: /* glsl */ `
      #include <kta_warp_vertex>
      attribute float aA;
      varying float vA;
      varying vec3 vP;
      void main() {
        vA = aA;
        vP = position;
        gl_Position = projectionMatrix * ktaMV(position);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uNight;
      uniform vec4 uNightMix;
      varying float vA;
      varying vec3 vP;
      float h(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      void main() {
        // Pools in front of individual shop bays rather than an even band.
        float bay = h(floor(vP.xz / 3.2));
#ifdef NATURAL
        ${SPILL_NATURAL}
#else
        float k = vA * vA * uNight * (2.6 + 3.4 * bay); // (night: shop light on the pavement, stronger)
        gl_FragColor = vec4(k * vec3(1.0, 0.82, 0.62), 1.0);
#endif
      }`,
    defines: NATURAL_NIGHT ? { NATURAL: 1 } : {},
    uniforms: { uNight: night, uNightMix: NIGHT_MIX },
    transparent: true,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.DstColorFactor,
    blendDst: THREE.OneFactor,
  });
}

/** One streamed layer of a ground cell: 0 roads and pavements, 1 contact shadows, 2 night spill. */
type GroundLayer = 0 | 1 | 2;

/**
 * The ground-level layers follow the camera in square cells (kta_core::stream::CELL, 512 m):
 * carriageways and pavements out to the building ring's far edge, contact shadows and night
 * light spill to `near` (they are faint, a few metres wide, and lost in the haze beyond). The
 * core builds a cell on demand from the map data around it (and caches the cell's walking
 * surface for ground_y); the mesh is dropped again once the camera is far away, so GPU memory
 * and draw calls follow the view radius, not the map's extent (plan 3.4.4).
 */
export class GroundStream {
  readonly size: number;
  private readonly cells: Int32Array;
  private readonly meshes: (THREE.Mesh | null)[][];
  private readonly bytes: Float64Array[];
  readonly spillGroup = new THREE.Group();
  /** Roads out to `far` (m from the cell's nearest point), shadows and spill out to `near`. */
  far = 1700;
  near = 650;
  built = 0;
  dropped = 0;
  constructor(private game: Game, private memory: WebAssembly.Memory, private scene: THREE.Scene, private roadMat: THREE.Material, private skirtMat: THREE.Material, private spillMat: THREE.Material, private stats: WorldStats) {
    this.size = game.ground_cell_size();
    this.cells = game.ground_cells();
    const n = this.cells.length / 2;
    this.meshes = [new Array(n).fill(null), new Array(n).fill(null), new Array(n).fill(null)];
    this.bytes = [new Float64Array(n), new Float64Array(n), new Float64Array(n)];
    this.spillGroup.matrixAutoUpdate = false;
    this.spillGroup.name = 'surface:spill';
    scene.add(this.spillGroup);
  }
  /** Centre and radius of every cell (the filler city and the ground plane keep to them). */
  extents(): [number, number, number][] {
    const out: [number, number, number][] = [];
    const h = this.size / 2;
    for (let i = 0; i < this.cells.length; i += 2) out.push([this.cells[i] * this.size + h, this.cells[i + 1] * this.size + h, h * Math.SQRT2]);
    return out;
  }
  /** Meshes held now (all layers). */
  get loaded() {
    let n = 0;
    for (const l of this.meshes) for (const m of l) if (m && m.visible) n++;
    return n;
  }
  get cellCount() {
    return this.cells.length / 2;
  }
  private drop(layer: GroundLayer, i: number) {
    const m = this.meshes[layer][i];
    if (!m) return;
    m.removeFromParent();
    m.geometry.dispose();
    this.meshes[layer][i] = null;
    this.stats.gpuBytes -= this.bytes[layer][i];
    if (layer === 0) this.stats.roadTris -= m.userData.tris as number;
    this.dropped++;
  }
  private build(layer: GroundLayer, i: number) {
    const cx = this.cells[i * 2], cz = this.cells[i * 2 + 1];
    const g = new THREE.BufferGeometry();
    let bytes = 0;
    let tris = 0;
    if (layer === 0) {
      const r = this.game.road_cell(cx, cz);
      if (!r[5]) return this.empty(layer, i);
      const buf = this.memory.buffer;
      const pos = new Float32Array(buf, r[0], r[1]).slice();
      const att = new Float32Array(buf, r[2], r[3]).slice();
      const nrm = new Int8Array(buf, r[6], r[7]).slice();
      const idx32 = new Uint32Array(buf, r[4], r[5]);
      const idx = pos.length / 3 < 65536 ? Uint16Array.from(idx32) : idx32.slice();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3).onUpload(disposeArray));
      g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3, true).onUpload(disposeArray));
      g.setAttribute('aRoad', new THREE.BufferAttribute(att, 4).onUpload(disposeArray));
      g.setIndex(new THREE.BufferAttribute(idx, 1).onUpload(disposeArray));
      bytes = pos.byteLength + att.byteLength + nrm.byteLength + idx.byteLength;
      tris = idx.length / 3;
    } else {
      const d = this.game.strip_cell(cx, cz, layer === 2);
      if (!d[5]) return this.empty(layer, i);
      const buf = this.memory.buffer;
      const pos = new Float32Array(buf, d[0], d[1]).slice();
      const a = new Uint8Array(buf, d[2], d[3]).slice();
      const idx32 = new Uint32Array(buf, d[4], d[5]);
      const idx = pos.length / 3 < 65536 ? Uint16Array.from(idx32) : idx32.slice();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3).onUpload(disposeArray));
      g.setAttribute('aA', new THREE.BufferAttribute(a, 1, true).onUpload(disposeArray));
      g.setIndex(new THREE.BufferAttribute(idx, 1).onUpload(disposeArray));
      bytes = pos.byteLength + a.byteLength + idx.byteLength;
    }
    // Bounds known from the cell: no pass over the vertices (they are freed after upload).
    const s = this.size, x0 = cx * s, z0 = cz * s;
    g.boundingBox = new THREE.Box3(new THREE.Vector3(x0 - 40, -1, z0 - 40), new THREE.Vector3(x0 + s + 40, 2, z0 + s + 40));
    g.boundingSphere = g.boundingBox.getBoundingSphere(new THREE.Sphere());
    const mesh = new THREE.Mesh(g, layer === 0 ? this.roadMat : layer === 1 ? this.skirtMat : this.spillMat);
    mesh.matrixAutoUpdate = false;
    if (layer === 0) mesh.receiveShadow = true;
    else mesh.renderOrder = layer;
    mesh.userData = { tris };
    mesh.name = 'surface:ground';
    (layer === 2 ? this.spillGroup : this.scene).add(mesh);
    this.meshes[layer][i] = mesh;
    this.bytes[layer][i] = bytes;
    this.stats.gpuBytes += bytes;
    this.stats.roadTris += tris;
    this.built++;
  }
  /** A cell with nothing in this layer: remembered as built (an empty placeholder). */
  private empty(layer: GroundLayer, i: number) {
    const m = new THREE.Mesh();
    m.visible = false;
    m.userData = { tris: 0 };
    this.meshes[layer][i] = m;
    this.bytes[layer][i] = 0;
  }
  /** Bring the cells around (x, z) up to date: at most `budget` cells are built per call. */
  update(x: number, z: number, budget = 1, only?: (x: number, z: number, r: number) => boolean) {
    const s = this.size, todo: [number, GroundLayer, number][] = [];
    for (let i = 0; i < this.cells.length / 2; i++) {
      const x0 = this.cells[i * 2] * s, z0 = this.cells[i * 2 + 1] * s;
      const d = Math.hypot(Math.max(x0 - x, x - x0 - s, 0), Math.max(z0 - z, z - z0 - s, 0));
      for (const layer of [0, 1, 2] as GroundLayer[]) {
        const r = layer === 0 ? this.far : this.near;
        const has = !!this.meshes[layer][i];
        // Hysteresis: a cell stays a little past the radius it came in at.
        if (!has && d < r && (!only || only(x0 + s / 2, z0 + s / 2, s * 0.71))) todo.push([d, layer, i]);
        else if (has && d > r * 1.15 + 60) this.drop(layer, i);
      }
    }
    if (!todo.length) return 0;
    todo.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
    // A full update (start, teleport) builds only what is close; the far ring follows a cell a
    // frame, so the first frame does not wait for every road out to the haze.
    const k = budget === Infinity ? todo.filter((t) => t[0] < this.near).length : Math.min(budget, todo.length);
    for (let j = 0; j < k; j++) this.build(todo[j][1], todo[j][2]);
    return todo.length - k;
  }
}

export function buildWorld(game: Game, memory: WebAssembly.Memory, scene: THREE.Scene, night: { value: number }, tex: TextureSet, sky: SkyUniforms): WorldStats {
  const stats: WorldStats = { chunks: 0, buildings: 0, buildingTris: 0, roadTris: 0, gpuBytes: 0, spill: null, stream: null as unknown as ChunkStream };
  const bmat = standFor(createBuildingMaterial(night, tex, sky), wallStandIn(night, sky));
  const floor = groundStandIn(night, sky);
  setDowntown(game);
  setStreetStyles(game);
  const n = game.chunk_count();
  /** Where the map's own data lies (x, z, radius): the filler city keeps out of it. */
  const used: [number, number, number][] = [];
  const stream = new ChunkStream(game, memory, scene, bmat, stats);
  stats.stream = stream;
  for (let i = 0; i < n; i++) {
    const b = game.chunk_bounds(i);
    used.push([b[0], b[2], b[3]]);
  }

  // Roads and pavements, wall contact shadows and night light spill: streamed per ground cell
  // (GroundStream) around the camera, like the building chunks.
  const ground0 = new GroundStream(game, memory, scene, standFor(createRoadMaterial(tex), floor), createSkirtMaterial(), createSpillMaterial(night), stats);
  stream.ground = ground0;
  stats.spill = ground0.spillGroup;
  for (const [x, z, r] of ground0.extents()) used.push([x, z, r]);

  game.free_meshes();

  // Ground.
  const gmat = standFor(createGroundMaterial(tex), floor);
  // 50 m cells, not one giant quad: depth interpolated across a giant triangle is not exact enough
  // to stay under the road surface 5-8 cm above it (the ground showed through at some resolutions).
  // It spans the whole map (whatever its extent) and 1 km beyond.
  let gx0 = -1400, gx1 = 1400, gz0 = -1400, gz1 = 1400;
  for (const [x, z, r] of used) {
    gx0 = Math.min(gx0, x - r); gx1 = Math.max(gx1, x + r); gz0 = Math.min(gz0, z - r); gz1 = Math.max(gz1, z + r);
  }
  const gw = Math.ceil((gx1 - gx0 + 2000) / 50) * 50, gd = Math.ceil((gz1 - gz0 + 2000) / 50) * 50;
  if (terrainOn()) {
    // On the land's heights (render/terrain.ts): tiles of finer grids, 8 cm under the street
    // (a grid's straight edges between its vertices stay below the roads' own).
    const tiles = new GroundTiles(gmat, (gx0 + gx1) / 2 - gw / 2, (gz0 + gz1) / 2 - gd / 2, (gx0 + gx1) / 2 + gw / 2, (gz0 + gz1) / 2 + gd / 2, -0.08);
    tiles.group.name = 'surface:ground-tiles';
    scene.add(tiles.group);
    stream.tiles = tiles;
  } else {
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(gw, gd, gw / 50, gd / 50).rotateX(-Math.PI / 2).translate((gx0 + gx1) / 2, 0, (gz0 + gz1) / 2), gmat);
    ground.receiveShadow = true;
    ground.matrixAutoUpdate = false;
    ground.name = 'surface:ground-plane';
    scene.add(ground);
  }

  afterStart(() => void scene.add(buildSkylineFiller(night, used)));
  return stats;
}

/**
 * Low-detail city beyond the data area so the horizon is not empty. It stands only where the map
 * has nothing of its own: the area the buildings and roads cover is rasterised, widened by a
 * margin, and the boxes are scattered over the band outside it.
 */
function buildSkylineFiller(night: { value: number }, used: [number, number, number][]): THREE.InstancedMesh {
  const CELL = 40, MARGIN = 2, BAND = 560;
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const [x, z, r] of used) {
    x0 = Math.min(x0, x - r); x1 = Math.max(x1, x + r); z0 = Math.min(z0, z - r); z1 = Math.max(z1, z + r);
  }
  if (!used.length) x0 = z0 = -600, x1 = z1 = 600;
  // The grid covers the whole map (any size or shape) plus the band the boxes go into.
  const OX = x0 - BAND - CELL * MARGIN, OZ = z0 - BAND - CELL * MARGIN;
  const GX = Math.ceil((x1 + BAND + CELL * MARGIN - OX) / CELL), GZ = Math.ceil((z1 + BAND + CELL * MARGIN - OZ) / CELL);
  const occ = new Uint8Array(GX * GZ);
  for (const [x, z, r] of used) {
    const a = Math.max(0, Math.floor((x - r - OX) / CELL) - MARGIN), b = Math.min(GX - 1, Math.floor((x + r - OX) / CELL) + MARGIN);
    const c = Math.max(0, Math.floor((z - r - OZ) / CELL) - MARGIN), e = Math.min(GZ - 1, Math.floor((z + r - OZ) / CELL) + MARGIN);
    for (let j = c; j <= e; j++) for (let i = a; i <= b; i++) occ[j * GX + i] = 1;
  }
  // Close the gaps inside the map (parks, rivers, wide junctions): a cell with data on both sides
  // along a row or a column is inside.
  const inside = new Uint8Array(occ);
  for (let j = 0; j < GZ; j++) {
    let a = -1, b = -1;
    for (let i = 0; i < GX; i++) if (occ[j * GX + i]) { if (a < 0) a = i; b = i; }
    for (let i = a; a >= 0 && i <= b; i++) inside[j * GX + i] = 1;
  }
  for (let i = 0; i < GX; i++) {
    let a = -1, b = -1;
    for (let j = 0; j < GZ; j++) if (occ[j * GX + i]) { if (a < 0) a = j; b = j; }
    for (let j = a; a >= 0 && j <= b; j++) inside[j * GX + i] = 1;
  }
  const free = (x: number, z: number) => {
    const i = Math.floor((x - OX) / CELL), j = Math.floor((z - OZ) / CELL);
    return i < 0 || j < 0 || i >= GX || j >= GZ || !inside[j * GX + i];
  };
  const hilly = (x: number, z: number, r: number) => {
    if (!terrainOn()) return false;
    let lo = Infinity, hi = -Infinity;
    for (const [dx, dz] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r], [r, r], [-r, -r], [r, -r], [-r, r]]) {
      const t = terrainT(x + dx, z + dz);
      lo = Math.min(lo, t);
      hi = Math.max(hi, t);
    }
    return hi > 90 || hi - lo > 0.15 * 2 * r;
  };
  // The cells of the band and how many are laid from the map's edge out to each: the nearer the denser,
  // or the ground would run on to the horizon behind the last street.
  const band: number[] = [], sum: number[] = [], far = Math.ceil(BAND / CELL) + 3;
  let total = 0;
  const step = new Uint8Array(inside);
  for (let ring = [...inside.keys()].filter((k) => inside[k]), d = 1; d <= far && ring.length; d++) {
    const next: number[] = [];
    for (const k of ring)
      for (const o of [k % GX ? k - 1 : -1, (k + 1) % GX ? k + 1 : -1, k - GX, k + GX]) {
        if (o < 0 || o >= step.length || step[o]) continue;
        step[o] = 1;
        next.push(o);
        band.push(o);
        sum.push((total += 1 / (1 + d / 4)));
      }
    ring = next;
  }
  // (about as many to the hectare next to the map as slabs of flats stand)
  const count = Math.min(16000, Math.max(1500, Math.round(total * 1.7)));
  const geo = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  const mat = new THREE.MeshStandardMaterial({ color: 0x8a8d92, roughness: 0.9 });
  // Window grid on the walls (world-space), dark by day, some lit at night; the body darkens at night.
  mat.onBeforeCompile = (s) => {
    s.uniforms.uNight = night;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vFW;\nvarying vec3 vFN;\nvarying float vFS;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFW = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;\nvFN = normalize(mat3(modelMatrix * instanceMatrix) * normal);\nvFS = fract(sin(dot(instanceMatrix[3].xz, vec2(12.9898, 78.233))) * 43758.5453);');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uNight;\nvarying vec3 vFW;\nvarying vec3 vFN;\nvarying float vFS;\nfloat fWin = 0.0;\nfloat fLit = 0.0;')
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        {
          float wall = step(abs(vFN.y), 0.5);
          float along = abs(vFN.x) > abs(vFN.z) ? vFW.z : vFW.x;
          vec2 g = vec2(along / 3.2, vFW.y / 3.3);
          vec2 f = fract(g);
          vec2 w = fwidth(g);
          float wx = smoothstep(0.22 - w.x, 0.22 + w.x, f.x) * (1.0 - smoothstep(0.78 - w.x, 0.78 + w.x, f.x));
          float wy = smoothstep(0.3 - w.y, 0.3 + w.y, f.y) * (1.0 - smoothstep(0.76 - w.y, 0.76 + w.y, f.y));
          fWin = wall * wx * wy * step(1.0, vFW.y);
          // (night window lighting: lit share by the hour, offices and homes mixed)
          fLit = step(1.0 - mix(uNightMix.x, uNightMix.y, 0.6), fract(sin(dot(floor(g), vec2(41.3, 289.1)) + vFS * 17.0) * 43758.5453));
          diffuseColor.rgb *= (0.75 + 0.5 * vFS) * mix(1.0, 0.45, fWin);
          diffuseColor.rgb *= 1.0 - 0.75 * uNight;
        }`,
      )
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += fWin * fLit * mix(vec3(1.0, 0.78, 0.52), vec3(0.82, 0.9, 1.0), step(0.5, fract(vFS * 7.3 + vFW.y * 0.03))) * 0.9 * uNight;');
    s.uniforms.uNightMix = NIGHT_MIX;
    s.fragmentShader = NIGHT_DECL + s.fragmentShader;
  };
  mat.customProgramCacheKey = () => 'kta-skyline-2';
  const inst = new THREE.InstancedMesh(geo, mat, count);
  inst.name = 'kta-skyline-filler'; // (render/hanriver.ts clears it off the river)
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  let s = 7;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  let placed = 0;
  for (let k = 0; band.length && k < count * 3 && placed < count; k++) {
    const at = rnd() * total;
    let lo = 0, hi = sum.length - 1;
    while (lo < hi) sum[(lo + hi) >> 1] < at ? (lo = ((lo + hi) >> 1) + 1) : (hi = (lo + hi) >> 1);
    const x = OX + ((band[lo] % GX) + rnd()) * CELL, z = OZ + (Math.floor(band[lo] / GX) + rnd()) * CELL;
    const w = 18 + rnd() * 30, h = 12 + Math.pow(rnd(), 2) * 70, dz = w * (0.6 + rnd()), yaw = rnd() * Math.PI;
    const r = Math.hypot(w, dz) / 2;
    if (!free(x, z) || !free(x + r, z) || !free(x - r, z) || !free(x, z + r) || !free(x, z - r)) continue;
    // On the land's heights, none on the mountains: these blocks are the size of apartment slabs,
    // and on slopes steeper than ~15 % or above ~100 m above sea level (T 90) Seoul has woods and at
    // most small houses (the ridges of 인왕산 and 안산 were crowned with boxes, 2026-12-17).
    if (hilly(x, z, r)) continue;
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
    m.compose(new THREE.Vector3(x, 0, z), q, new THREE.Vector3(w, h, dz));
    inst.setMatrixAt(placed++, m);
  }
  inst.count = placed;
  inst.frustumCulled = false;
  return inst;
}

