// Pavements of the city centre's avenues, each as it is on the street (kta_core::streets; Mapillary
// street photographs, CC BY-SA 4.0, looked at for the layout only, see docs/licenses.md):
//
//   1 종로       grey granite slabs 300 x 600 in running bond
//   2 세종대로   small grey blocks in running bond, dark grey bands across, a dark cycle strip
//   3 청계천로   grey slabs in a dark grey 2.4 m grid
//   4 을지로     small grey blocks with dark blocks dotted through them
//   5 덕수궁     red clay blocks, a grey slab band along the kerb (the palace wall's pavements)
//   6 광화문광장 large light slabs with dark, rough-faced oval discs scattered over them
//   7 덕수궁 inside the wall: decomposed granite (마사토)
//   (0 elsewhere downtown: the plain light slabs of world.ts kSlab)
//
// One shader for all of them: the style is a byte per 2 m cell in a data texture (the core's
// raster, plus the plaza and the palace wall painted in here), looked up with texelFetch and
// branched on, so no new shader programs. Also here: the 청계천 channel mask, the ground and
// the pavements are cut away over the stream (render/cheonggye.ts builds what is below).
import * as THREE from 'three';
import type { Game } from '../wasm/kta_wasm.js';

export const ST = { NONE: 0, JONGNO: 1, SEJONG: 2, CHEONGGYE: 3, EULJI: 4, DEOKSU: 5, GWANGHWAMUN: 6, PALACE: 7 } as const;

/** Uniforms shared by the ground and road materials (world.ts groundShader). */
export const STREET = {
  tStreet: { value: null as THREE.Texture | null },
  /** x0, z0, 1 / cell, on (1) */
  uStBox: { value: new THREE.Vector4(0, 0, 0, 0) },
  tChan: { value: null as THREE.Texture | null },
  /** x0, z0, 1 / width (m), 1 / height (m); z = 0 when there is no channel */
  uChBox: { value: new THREE.Vector4(0, 0, 0, 0) },
  /** the same for the far window under the first in tChan (z = 0: there is none) */
  uChFar: { value: new THREE.Vector4(0, 0, 0, 0) },
  /** x0, z0, x1, z1 of the box where render/lanemarks.ts has laid the lane plan's decals: the road
   *  shader leaves its own lines off marked roads there (empty box: none laid) */
  uLaneMk: { value: new THREE.Vector4(0, 0, -1, -1) },
};

let raster: { x0: number; z0: number; cell: number; w: number; h: number; s: Uint8Array; tex: THREE.DataTexture } | null = null;

export function setStreetStyles(game: Game) {
  const b = game.street_style_box();
  const [x0, z0, cell, w, h] = [b[0], b[1], b[2], b[3] | 0, b[4] | 0];
  if (!w || !h) return;
  const s = game.street_styles();
  const tex = new THREE.DataTexture(s, w, h, THREE.RedFormat, THREE.UnsignedByteType);
  tex.magFilter = tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  raster = { x0, z0, cell, w, h, s, tex };
  STREET.tStreet.value = tex;
  STREET.uStBox.value.set(x0, z0, 1 / cell, 1);
}

/** Style at (x, z). */
export function styleAt(x: number, z: number) {
  const r = raster;
  if (!r) return ST.NONE;
  const i = Math.floor((x - r.x0) / r.cell), j = Math.floor((z - r.z0) / r.cell);
  return i >= 0 && j >= 0 && i < r.w && j < r.h ? r.s[j * r.w + i] : ST.NONE;
}

/**
 * Paint style `st` over the cells whose centres are inside the polygon `poly` (x, z pairs) or,
 * with `band` > 0, within `band` m of its outline (outside it: the pavement along a wall).
 * `keep`: styles left as they are.
 */
export function paintStyle(poly: [number, number][], st: number, band = 0, keep: number[] = []) {
  const r = raster;
  if (!r || poly.length < 3) return;
  let ax = Infinity, az = Infinity, bx = -Infinity, bz = -Infinity;
  for (const [x, z] of poly) (ax = Math.min(ax, x)), (az = Math.min(az, z)), (bx = Math.max(bx, x)), (bz = Math.max(bz, z));
  const i0 = Math.max(0, Math.floor((ax - band - r.x0) / r.cell)), i1 = Math.min(r.w - 1, Math.floor((bx + band - r.x0) / r.cell));
  const j0 = Math.max(0, Math.floor((az - band - r.z0) / r.cell)), j1 = Math.min(r.h - 1, Math.floor((bz + band - r.z0) / r.cell));
  for (let j = j0; j <= j1; j++)
    for (let i = i0; i <= i1; i++) {
      const x = r.x0 + (i + 0.5) * r.cell, z = r.z0 + (j + 0.5) * r.cell;
      const k = j * r.w + i;
      if (keep.includes(r.s[k])) continue;
      const inside = inPolygon(x, z, poly);
      if (band > 0 ? !inside && distToOutline(x, z, poly) < band : inside) r.s[k] = st;
    }
  r.tex.needsUpdate = true;
}

export function inPolygon(x: number, z: number, p: [number, number][]) {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [xi, zi] = p[i], [xj, zj] = p[j];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
  }
  return c;
}

export function distToOutline(x: number, z: number, p: [number, number][], closed = true) {
  let d = Infinity;
  const n = closed ? p.length : p.length - 1;
  for (let i = 0; i < n; i++) {
    const [ax, az] = p[i], [bx, bz] = p[(i + 1) % p.length];
    const dx = bx - ax, dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    d = Math.min(d, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return d;
}

/** The channel mask (render/cheonggye.ts): 255 where the ground is cut away. */
export function setChannelMask(data: Uint8Array, w: number, h: number, x0: number, z0: number, cell: number) {
  channelSource = { data, w, h, x0, z0, cell };
  if (channelHook) channelHook();
  else applyChannelMask(data, w, h, x0, z0, cell);
}
/** The channel raster as given (render/overpass.ts folds it into its moving window of cuttings). */
export let channelSource: { data: Uint8Array; w: number; h: number; x0: number; z0: number; cell: number } | null = null;
/** Set by render/overpass.ts: it uploads the combined mask itself. */
export let channelHook: (() => void) | null = null;
export function setChannelHook(f: (() => void) | null) {
  channelHook = f;
}
/** Upload a cut mask raster (255 = ground cut away) without keeping it as the channel source. */
export function applyChannelMask(data: Uint8Array, w: number, h: number, x0: number, z0: number, cell: number, far?: { data: Uint8Array; x0: number; z0: number; cell: number }) {
  if (far) {
    // a second, coarser window of the same size under the first (the streams far off)
    const d = new Uint8Array(w * h * 2);
    d.set(data);
    d.set(far.data, w * h);
    data = d;
  }
  const tex = new THREE.DataTexture(data, w, far ? h * 2 : h, THREE.RedFormat, THREE.UnsignedByteType);
  tex.magFilter = tex.minFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  STREET.tChan.value?.dispose();
  STREET.tChan.value = tex;
  STREET.uChBox.value.set(x0, z0, 1 / (w * cell), 1 / (h * cell));
  if (far) STREET.uChFar.value.set(far.x0, far.z0, 1 / (w * far.cell), 1 / (h * far.cell));
  else STREET.uChFar.value.set(0, 0, 0, 0);
}

/** Declarations and the pavement patterns (needs world.ts HASH: kH2, kN, kPulse, kBand). */
export const STREET_LIB = /* glsl */ `
uniform sampler2D tStreet;
uniform vec4 uStBox;
uniform sampler2D tChan;
uniform vec4 uChBox;
uniform vec4 uChFar;
uniform vec4 uLaneMk;
int kStreet(vec2 p) {
  if (uStBox.w < 0.5) return 0;
  ivec2 c = ivec2(floor((p - uStBox.xy) * uStBox.z));
  ivec2 n = textureSize(tStreet, 0);
  if (c.x < 0 || c.y < 0 || c.x >= n.x || c.y >= n.y) return 0;
  return int(texelFetch(tStreet, c, 0).r * 255.0 + 0.5);
}
// Is p over the 청계천 channel (ground cut away)?
bool kChannel(vec2 p) {
  if (uChBox.z <= 0.0) return false;
  vec2 uv = (p - uChBox.xy) * uChBox.zw;
  if (uChFar.z > 0.0) {
    float h = float(textureSize(tChan, 0).y);
    if (uv.x > 0.003 && uv.y > 0.003 && uv.x < 0.997 && uv.y < 0.997) uv.y *= 0.5;
    else {
      uv = (p - uChFar.xy) * uChFar.zw;
      if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) return false;
      uv.y = 0.5 + max(uv.y * 0.5, 0.5 / h);
    }
    return textureLod(tChan, uv, 0.0).r > 0.5;
  }
  if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) return false;
  return texture(tChan, uv).r > 0.5;
}
// Granite speckle over a base colour; it settles to its mean below a pixel.
vec3 kSpeck(vec3 c, vec2 p, vec2 pw) {
  float sp = kH2(floor(p * 220.0) + 7.0);
  float spF = 1.0 - smoothstep(0.3, 1.0, max(pw.x, pw.y) * 220.0);
  c = mix(c, vec3(0.1), mix(0.07, step(0.88, sp) * 0.7, spF));
  return mix(c, vec3(0.62), mix(0.03, step(sp, 0.06) * 0.5, spF));
}
// Units of size sz in running bond along p.x: unit index, joint coverage (box-filtered).
vec3 kBond(vec2 p, vec2 pw, vec2 sz, float jt, out vec2 bi) {
  vec2 q = p / sz;
  q.x += 0.5 * mod(floor(q.y), 2.0);
  bi = floor(q);
  vec2 bw = pw / sz;
  vec2 jw = max(bw, jt / sz);
  float joint = max(kPulse(q.x + 0.5 * jt / sz.x, 0.0, jt / sz.x, jw.x), kPulse(q.y + 0.5 * jt / sz.y, 0.0, jt / sz.y, jw.y));
  return vec3(joint, 1.0 - smoothstep(0.25, 0.8, max(bw.x, bw.y)), 0.0);
}
// Small blocks (석재 소형 블록): grey, per-block tone.
vec3 kBlocks(vec2 p, vec2 pw, vec3 base, vec2 sz, out vec2 bi) {
  vec3 j = kBond(p, pw, sz, 0.008, bi);
  vec3 c = base * (0.86 + 0.22 * mix(0.5, kH2(bi + 31.0), j.y));
  c = kSpeck(c, p, pw);
  c *= (0.9 + 0.12 * kN(p * 0.08 + 5.0));
  return mix(c, c * 0.52, j.x);
}
// 300 x 600 granite slabs in running bond (종로; also the band along the palace wall's kerb).
vec3 kJongno(vec2 p, vec2 pw) {
  vec2 bi;
  vec3 j = kBond(p, pw, vec2(0.6, 0.3), 0.01, bi);
  vec3 c = vec3(0.36, 0.36, 0.35) * (0.9 + 0.14 * mix(0.5, kH2(bi + 19.0), j.y));
  c = kSpeck(c, p, pw) * (0.92 + 0.1 * kN(p * 0.08 + 3.0));
  return mix(c, c * 0.5, j.x);
}
// The pavement of style st at p (metres; along the kerb in x where known). ac: distance from the
// kerb line (< 0: not known, open ground), aw: the pavement's width.
vec3 kPave(vec2 p, vec2 pw, int st, float ac, float aw) {
  vec2 bi;
  if (st == 1) return kJongno(p, pw); // 종로: very even

  if (st == 2) {
    // 세종대로: small grey blocks, dark grey bands across every 6 m and one along the middle,
    // a dark grey cycle strip 1.2 - 2.7 m from the kerb where the pavement is wide.
    vec3 c = kBlocks(p, pw, vec3(0.34, 0.34, 0.33), vec2(0.3, 0.15), bi);
    vec3 dark = kBlocks(p, pw, vec3(0.13, 0.13, 0.135), vec2(0.3, 0.15), bi);
    float band = kPulse(p.x / 6.0, 0.0, 0.6 / 6.0, pw.x / 6.0);
    if (ac >= 0.0) {
      band = max(band, kBand(ac, aw * 0.5 + 0.6, aw * 0.5 + 0.9, pw.y) * step(4.0, aw));
      float bike = kBand(ac, 1.2, 2.7, pw.y) * step(5.0, aw);
      c = mix(c, dark * 1.15, bike);
    } else {
      band = max(band, kPulse(p.y / 6.0, 0.0, 0.6 / 6.0, pw.y / 6.0));
    }
    return mix(c, dark, band);
  }
  if (st == 3) {
    // 청계천로: grey slabs, a dark grey grid of 200 mm bands every 2.4 m.
    vec3 j = kBond(p, pw, vec2(0.6, 0.4), 0.01, bi);
    vec3 c = vec3(0.35, 0.35, 0.34) * (0.88 + 0.16 * mix(0.5, kH2(bi + 7.0), j.y));
    c = kSpeck(c, p, pw) * (0.9 + 0.12 * kN(p * 0.08 + 9.0));
    c = mix(c, c * 0.5, j.x);
    vec2 gq = p / 2.4;
    float grid = max(kPulse(gq.x, 0.0, 0.2 / 2.4, pw.x / 2.4), kPulse(gq.y, 0.0, 0.2 / 2.4, pw.y / 2.4));
    return mix(c, kSpeck(vec3(0.12, 0.12, 0.125), p, pw), grid);
  }
  if (st == 4) {
    // 을지로: small grey blocks, a dark one here and there.
    vec3 c = kBlocks(p, pw, vec3(0.33, 0.33, 0.32), vec2(0.2, 0.2), bi);
    float d = step(kH2(bi * 1.71 + 3.0), 0.08) * (1.0 - smoothstep(0.25, 0.8, max(pw.x, pw.y) / 0.2));
    return mix(c, c * 0.38, d);
  }
  if (st == 5) {
    // 덕수궁 wall: red clay blocks 200 x 100, a 0.9 m grey slab band along the kerb.
    vec3 j = kBond(p, pw, vec2(0.2, 0.1), 0.006, bi);
    vec3 c = vec3(0.3, 0.1, 0.065) * (0.8 + 0.35 * mix(0.5, kH2(bi + 41.0), j.y));
    c *= 0.9 + 0.14 * kN(p * 0.1 + 2.0);
    c = mix(c, vec3(0.2, 0.17, 0.15), j.x);
    if (ac >= 0.0) {
      c = mix(c, kJongno(p, pw), kBand(ac, -1.0, 0.9, pw.y));
    }
    return c;
  }
  if (st == 6) {
    // 광화문광장: big light slabs in straight courses, most with one oval cut into them, a shade
    // off the slab with a thin pale rim (street photographs; the sizes are estimates).
    vec2 q = p / vec2(1.8, 1.2), w = pw / vec2(1.8, 1.2);
    vec2 g = floor(q);
    float far = smoothstep(0.3, 0.9, max(w.x, w.y));
    vec3 c = vec3(0.42, 0.42, 0.41) * (0.92 + 0.12 * mix(kH2(g + 13.0), 0.5, far));
    c = kSpeck(c, p, pw) * (0.93 + 0.08 * kN(p * 0.06 + 4.0));
    float e = length((q - g - 0.5) * vec2(1.8, 1.2) / vec2(0.7, 0.47));
    float ew = max(pw.x, pw.y) / 0.47;
    float has = smoothstep(0.42, 0.5, kN(p * 0.045 + 21.0)) * (1.0 - far); // (in fields, the rest is plain)
    float tone = mix(0.78, 1.08, kH2(g + 23.0));
    c *= mix(1.0, tone, has * (1.0 - smoothstep(1.0 - ew, 1.0 + ew, e)));
    c *= 1.0 + 0.16 * has * (1.0 - smoothstep(0.02, 0.05 + ew, abs(e - 1.0))) * min(1.0, 0.04 / ew);
    float jt = max(kPulse(q.x, 0.0, 0.008 / 1.8, w.x), kPulse(q.y, 0.0, 0.008 / 1.2, w.y));
    return mix(c, c * 0.62, jt);
  }
  if (st == 7) {
    // 마사토: beige decomposed granite, fine grit and a few pebbles, faint raking marks.
    float gF = 1.0 - smoothstep(0.004, 0.02, max(pw.x, pw.y));
    vec3 c = vec3(0.42, 0.35, 0.26) * (0.86 + 0.18 * kN(p * 0.35 + 1.0));
    c *= mix(1.0, 0.85 + 0.3 * kH2(floor(p * 90.0)), gF);
    float peb = step(0.985, kH2(floor(p * 18.0) + 5.0)) * gF;
    return mix(c, vec3(0.5, 0.48, 0.45), peb * 0.7);
  }
  return vec3(-1.0);
}
// Yellow guide line (점자블록 선형) along the kerb: 300 mm blocks of raised bars.
vec3 kTactile(vec3 c, vec2 p, vec2 pw, float ac) {
  float on = kBand(ac, 0.45, 0.75, pw.y);
  if (on <= 0.0) return c;
  vec3 y = vec3(0.6, 0.42, 0.04) * (0.9 + 0.12 * kN(p * 3.0));
  float bars = kPulse((ac - 0.45) / 0.075, 0.25, 0.75, pw.y / 0.075);
  y *= 1.0 - 0.18 * bars;
  float joint = kPulse(p.x / 0.3, 0.0, 0.03, pw.x / 0.3);
  y = mix(y, y * 0.55, joint);
  return mix(c, y, on);
}
`;
