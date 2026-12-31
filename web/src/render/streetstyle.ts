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
// and, back streets with a paving of their own from wall to wall (kta_core::streets BACK_STREETS,
// a second window of the same texture, looked up by kBack and laid by kBackPave):
//
//   레드로드 (어울마당로)            pink-brown blocks 300 x 150 in running bond, some grey, a mint
//                                  painted panel here and there (press and city photographs 2024-2026)
//   홍대 축제거리 (its walking part)  ochre 200 mm blocks, wide dark joints, big coloured discs
//   연남동 세모길 (동교로51길)      grey setts 200 x 100 mm, carriageway and all, laid in broad dark
//                                  and light sweeps (경향신문 2021-03, photograph)
//   명동 차없는거리                  small red-brown granite blocks in courses with a grey band across
//                                  now and then (명동길, 명동8길); near-black pavers in its lanes
//                                  (Mapillary street photographs 2023-2025)
//   (0 elsewhere downtown: the plain light slabs of world.ts kSlab)
//
// One shader for all of them: the style is a byte per 2 m cell in a data texture (the core's
// raster, plus the plaza and the palace wall painted in here), looked up with texelFetch and
// branched on, so no new shader programs. Also here: the 청계천 channel mask, the ground and
// the pavements are cut away over the stream (render/streams.ts builds what is below).
import * as THREE from 'three';
import type { Game } from '../wasm/kta_wasm.js';

export const ST = { NONE: 0, JONGNO: 1, SEJONG: 2, CHEONGGYE: 3, EULJI: 4, DEOKSU: 5, GWANGHWAMUN: 6, PALACE: 7 } as const;

/** Uniforms shared by the ground and road materials (world.ts groundShader). */
export const STREET = {
  tStreet: { value: null as THREE.Texture | null },
  /** x0, z0, 1 / cell, on (1) */
  uStBox: { value: new THREE.Vector4(0, 0, 0, 0) },
  /** the back streets' window in tStreet: x0, z0, 1 / cell, on (1) */
  uBkBox: { value: new THREE.Vector4(0, 0, 0, 0) },
  /** its width and height in cells, and its first row (= the rows of the avenues' window) */
  uBkWin: { value: new THREE.Vector3(0, 0, 0) },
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
  const [bx0, bz0, bw, bh] = [b[5], b[6], b[7] | 0, b[8] | 0];
  if (!w || !(h + bh)) return;
  const s = game.street_styles();
  const tex = new THREE.DataTexture(s, w, h + bh, THREE.RedFormat, THREE.UnsignedByteType);
  tex.magFilter = tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  raster = { x0, z0, cell, w, h, s, tex };
  STREET.tStreet.value = tex;
  STREET.uStBox.value.set(x0, z0, 1 / cell, h ? 1 : 0);
  STREET.uBkBox.value.set(bx0, bz0, 1 / cell, bh ? 1 : 0);
  STREET.uBkWin.value.set(bw, bh, h);
  backWin = bh ? { x0: bx0, z0: bz0, cell, w: bw, h: bh, row: h } : null;
}

/** Style at (x, z). */
export function styleAt(x: number, z: number) {
  const r = raster;
  if (!r) return ST.NONE;
  const i = Math.floor((x - r.x0) / r.cell), j = Math.floor((z - r.z0) / r.cell);
  return i >= 0 && j >= 0 && i < r.w && j < r.h ? r.s[j * r.w + i] : ST.NONE;
}

let backWin: { x0: number; z0: number; cell: number; w: number; h: number; row: number } | null = null;

/** The back street paving at (x, z): which (kta_core::streets BACK_*) and its courses' angle. */
export function backAt(x: number, z: number): { style: number; ang: number } | null {
  const b = backWin, r = raster;
  if (!b || !r) return null;
  const i = Math.floor((x - b.x0) / b.cell), j = Math.floor((z - b.z0) / b.cell);
  if (i < 0 || j < 0 || i >= b.w || j >= b.h) return null;
  const c = r.s[(b.row + j) * r.w + i];
  const style = (c >> 5) & 3;
  return c & 128 ? { style, ang: ((c & (style === 3 ? 30 : 31)) * Math.PI) / 64 } : null;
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
/** The roads' cuttings alone, same window (render/overpass.ts): a valley's bank is cut away by them too. */
export const CUTTINGS = { tCut: { value: null as THREE.Texture | null }, uCutBox: { value: new THREE.Vector4(0, 0, 0, 0) } };
export const CUTTINGS_LIB = 'uniform sampler2D tCut;\nuniform vec4 uCutBox;';
/** Discards what lies over a cutting (`xz`: the world position in GLSL). */
export const cuttingDiscard = (xz: string) => `{ vec2 kCu = (${xz} - uCutBox.xy) * uCutBox.zw; if (uCutBox.z > 0.0 && all(greaterThan(kCu, vec2(0.0))) && all(lessThan(kCu, vec2(1.0))) && textureLod(tCut, kCu, 0.0).r > 0.5) discard; }`;
export function setCuttings(data: Uint8Array, n: number, x0: number, z0: number, cell: number) {
  const tex = new THREE.DataTexture(data, n, n, THREE.RedFormat, THREE.UnsignedByteType);
  tex.magFilter = tex.minFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  CUTTINGS.tCut.value?.dispose();
  CUTTINGS.tCut.value = tex;
  CUTTINGS.uCutBox.value.set(x0, z0, 1 / (n * cell), 1 / (n * cell));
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
uniform vec4 uBkBox;
uniform vec3 uBkWin;
uniform sampler2D tChan;
uniform vec4 uChBox;
uniform vec4 uChFar;
uniform vec4 uLaneMk;
int kStreet(vec2 p) {
  if (uStBox.w < 0.5) return 0;
  ivec2 c = ivec2(floor((p - uStBox.xy) * uStBox.z));
  if (c.x < 0 || c.y < 0 || c.x >= textureSize(tStreet, 0).x || c.y >= int(uBkWin.z)) return 0;
  return int(texelFetch(tStreet, c, 0).r * 255.0 + 0.5);
}
int kBackCell(ivec2 c) {
  if (c.x < 0 || c.y < 0 || c.x >= int(uBkWin.x) || c.y >= int(uBkWin.y)) return 0;
  return int(texelFetch(tStreet, ivec2(c.x, c.y + int(uBkWin.z)), 0).r * 255.0 + 0.5);
}
// The back street paving at p: 0 none, else 1 + kta_core::streets BACK_* (명동: 4 red-brown, 5 dark); ang: its courses' angle.
// Its edge runs between the cells' centres (their coverage, blended), not round the 2 m cells.
int kBack(vec2 p, out float ang) {
  ang = 0.0;
  if (uBkBox.w < 0.5) return 0;
  vec2 g = (p - uBkBox.xy) * uBkBox.z - 0.5;
  if (g.x < -1.0 || g.y < -1.0 || g.x > uBkWin.x || g.y > uBkWin.y) return 0;
  ivec2 b = ivec2(floor(g));
  vec2 f = g - vec2(b);
  int c00 = kBackCell(b), c10 = kBackCell(b + ivec2(1, 0)), c01 = kBackCell(b + ivec2(0, 1)), c11 = kBackCell(b + ivec2(1, 1));
  float on = mix(mix(c00 > 127 ? 1.0 : 0.0, c10 > 127 ? 1.0 : 0.0, f.x), mix(c01 > 127 ? 1.0 : 0.0, c11 > 127 ? 1.0 : 0.0, f.x), f.y);
  if (on < 0.5) return 0;
  int near = f.y < 0.5 ? (f.x < 0.5 ? c00 : c10) : (f.x < 0.5 ? c01 : c11);
  int c = near > 127 ? near : max(max(c00, c10), max(c01, c11));
  int s = (c >> 5) & 3;
  ang = float(s == 3 ? c & 30 : c & 31) * 0.0490874;
  return s == 3 ? 4 + (c & 1) : 1 + s;
}
// Is p over a channel or a cutting (ground cut away)?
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
  // (each slab its own grey, some bluish, some a shade of brown; walked-in dirt in patches, dark joints)
  float h = mix(0.5, kH2(bi + 19.0), j.y), t = mix(0.4, kH2(bi * 1.3 + 71.0), j.y);
  vec3 c = mix(vec3(0.255, 0.26, 0.26), vec3(0.262, 0.248, 0.23), smoothstep(0.35, 0.95, t)) * (0.88 + 0.22 * h);
  c = kSpeck(c, p, pw) * (0.84 + 0.24 * kN(p * 0.08 + 3.0)) * (0.93 + 0.12 * kN(p * 1.1 + 7.0));
  return mix(c, c * 0.34, j.x);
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
// Stamped concrete (스탬프 포장) of the housing lanes: rings of stones pressed into grey concrete round
// a crossed diamond, two metres apart, straight courses between them (a photograph VSM sent, 2026-12;
// docs (141)). p: metres along and across the lane.
vec3 kStamp(vec2 p, float pw, out vec3 n, out float jt) {
  const float C = 2.04, R = 0.185;
  vec2 g = floor(p / C), q = p - (g + 0.5) * C;
  float r = length(q), a = atan(q.y, q.x) / 6.2832 + 0.5, e;
  float ring = floor(r / R), id;
  if (ring < 5.0) {
    float m = ring < 0.5 ? 4.0 : 4.0 + 4.0 * ring, f = fract(a * m + 0.5 * mod(ring, 2.0) * step(0.5, ring));
    float er = min(fract(r / R), 1.0 - fract(r / R)) * R, ea = min(f, 1.0 - f) / m * 6.2832 * r;
    e = min(ring < 0.5 ? 1.0 - 0.0 : er, ea);
    if (ring < 1.0) e = min(ea, abs(abs(q.x) + abs(q.y) - R * 1.25));
    id = ring * 31.0 + floor(a * m + 0.5 * mod(ring, 2.0) * step(0.5, ring));
  } else {
    // the corners: a line that runs on from cell to cell, stones cut to the ring
    vec2 h = C * 0.5 - abs(q);
    float d = abs(h.x - h.y) * 0.7071;
    e = min(min(r - 5.0 * R, min(h.x, h.y)), min(d, abs(r - 6.1 * R)));
    id = 200.0 + step(0.0, q.x) + 2.0 * step(0.0, q.y) + 4.0 * step(h.x, h.y) + 8.0 * step(6.1 * R, r);
  }
  float w = 0.011;
  jt = 1.0 - smoothstep(w - 0.5 * pw, w + 0.5 * pw + 0.004, e);
  jt *= mix(1.0, 0.35, smoothstep(0.02, 0.09, pw));
  n = vec3(0.0, 0.0, 1.0);
  float tone = kH2(g * 7.0 + id);
  vec3 c = vec3(0.196, 0.202, 0.212) * (0.86 + 0.24 * tone) * (0.64 + 0.6 * kN(p * 0.5 + 3.0)) * (0.86 + 0.26 * kN(p * 3.1));
  // the colour is worn through where cars turn, and tar and damp lie in the joints
  c *= 1.0 - 0.34 * smoothstep(0.55, 0.8, kN(p * 0.9 + 23.0)) * (0.6 + 0.6 * kN(p * 6.0));
  c = mix(c, vec3(0.26, 0.25, 0.235), 0.5 * smoothstep(0.6, 0.85, kN(p * 1.7 + 11.0)));
  float gF = 1.0 - smoothstep(0.002, 0.008, pw);
  c *= mix(1.0, 0.82 + 0.36 * kH2(floor(p * 260.0)), gF);
  return mix(c, vec3(0.045, 0.045, 0.047), 0.85 * jt);
}
// A back street's paving (kBack) at world point w, its courses turned by ang; pw: the pixel's
// footprint in metres. n: the blocks' bevels, along the courses' axes; jt: joint coverage.
vec3 kBackPave(vec2 w, float pw, int bk, float ang, out vec3 n, out float jt) {
  float cA = cos(ang), sA = sin(ang);
  vec2 p = vec2(w.x * cA + w.y * sA, -w.x * sA + w.y * cA);
  vec2 sz = bk == 2 ? vec2(0.2) : bk == 3 ? vec2(0.2, 0.1) : bk == 4 ? vec2(0.2, 0.1) : bk == 5 ? vec2(0.3, 0.1) : vec2(0.3, 0.15);
  float gap = bk == 2 ? 0.009 : bk == 3 ? 0.011 : bk == 4 ? 0.007 : 0.005;
  vec2 q = p / sz;
  if (bk != 2) q.x += 0.5 * mod(floor(q.y), 2.0);
  vec2 bi = floor(q);
  vec2 bf = fract(q);
  float bF = 1.0 - smoothstep(0.25, 0.8, pw / sz.y);
  vec2 ed = min(bf, 1.0 - bf) * sz; // metres to the block's nearest edges
  float e = min(ed.x, ed.y);
  jt = kPulse(q.x + 0.5 * gap / sz.x, 0.0, gap / sz.x, max(pw / sz.x, 0.3 * gap / sz.x));
  jt = max(jt, kPulse(q.y + 0.5 * gap / sz.y, 0.0, gap / sz.y, max(pw / sz.y, 0.3 * gap / sz.y)));
  float h = mix(0.5, kH2(bi + 13.0), bF);
  float h2 = kH2(bi * 1.71 + 5.0);
  vec3 c;
  if (bk == 2) {
    c = vec3(0.31, 0.2, 0.128) * (0.84 + 0.3 * h);
    // discs of violet and brick-red blocks cut to the round against a steel edging, up to 4.5 m across the walk, one to a 13 m cell
    vec2 g = floor(w / 13.0);
    vec2 o = (vec2(kH2(g + 3.0), kH2(g + 9.0)) - 0.5) * 5.0;
    float r = 2.6 + 2.2 * kH2(g + 21.0);
    float k = kH2(g + 31.0);
    float rd = length(w - (g + 0.5) * 13.0 - o) - r;
    float disc = (1.0 - smoothstep(-0.5 * pw, 0.5 * pw + 0.004, rd)) * step(k, 0.72);
    c = mix(c, (k < 0.4 ? vec3(0.135, 0.11, 0.165) : vec3(0.24, 0.105, 0.075)) * (0.8 + 0.4 * h), disc * 0.93);
    c = mix(c, vec3(0.1, 0.098, 0.095), 0.85 * kBand(rd, -0.012, 0.012, pw) * step(k, 0.72));
  } else if (bk == 3) {
    // dark and light sweeps some 2 m wide that bend slowly along the lane; every sett its own grey
    float wv = p.y + 1.6 * sin(p.x * 0.16 + 3.0 * kN(w * 0.02 + 4.0)) + 1.1 * sin(p.x * 0.061 + 1.0);
    float bd = smoothstep(0.42, 0.42 + 0.12 * bF + 0.02, abs(fract(wv / 4.6 + 0.12 * (h - 0.5) * bF) - 0.5) * 2.0);
    c = mix(vec3(0.33, 0.315, 0.29), vec3(0.105, 0.108, 0.115), bd) * (0.72 + 0.56 * h);
    c = mix(c, vec3(0.3, 0.255, 0.21), step(0.86, h2) * bF * 0.55 * (1.0 - bd));
  } else if (bk == 4) {
    // flamed granite, each block its own red-brown, pink-grey or liver; a band of grey setts
    // across the street every 10 to 14 m, curving a little
    c = mix(vec3(0.262, 0.19, 0.135), vec3(0.33, 0.265, 0.2), h2 * bF + 0.5 * (1.0 - bF)) * (0.76 + 0.48 * h);
    c = mix(c, vec3(0.135, 0.094, 0.076), step(0.84, h) * bF * 0.8);
    c = mix(c, vec3(0.3, 0.265, 0.24), step(h, 0.1) * bF * 0.7);
    float bw = p.x + 0.9 * sin(p.y * 0.22 + 2.0) + 2.0 * kN(vec2(floor(p.x / 12.0), 3.0));
    float gb = kBand(abs(fract(bw / 12.0) - 0.5) * 12.0, -1.0, 0.45, pw);
    c = mix(c, vec3(0.215, 0.2, 0.178) * (0.72 + 0.5 * h), gb * 0.92);
  } else if (bk == 5) {
    // dark basalt-grey pavers, some worn lighter, patches relaid in a paler lot
    c = vec3(0.072, 0.074, 0.079) * (0.72 + 0.6 * h);
    c = mix(c, vec3(0.13, 0.13, 0.132), step(0.9, h2) * bF * 0.7);
    c = mix(c, vec3(0.105, 0.102, 0.1) * (0.8 + 0.4 * h), smoothstep(0.62, 0.7, kN(floor(p / vec2(2.4, 1.6)) * 0.37 + 5.0)) * 0.7);
  } else {
    c = vec3(0.225, 0.13, 0.112) * (0.8 + 0.4 * h);
    c = mix(c, mix(vec3(0.235, 0.135, 0.117), vec3(0.285, 0.2, 0.175), bF), step(h2, 0.16) * bF);
    c = mix(c, vec3(0.145, 0.082, 0.073), step(0.93, h2) * bF * 0.7);
    // whole panels: a few laid in grey, a few painted mint (worn on the blocks' high middles)
    vec2 g = floor(p / vec2(2.7, 1.8));
    float k = kH2(g + 47.0);
    float side = kN(w * 0.045 + 7.0); // (they come in runs along the street)
    if (k > 0.88) c = mix(c, vec3(0.2, 0.195, 0.19) * (0.82 + 0.36 * h), 0.95);
    else if (side > 0.6 && k < 0.2) c = mix(c, vec3(0.135, 0.235, 0.205) * (0.85 + 0.2 * h), 0.62 + 0.3 * kN(p * 2.3 + 9.0));
  }
  // concrete grain, and the pits the wear opens in it
  float gF = 1.0 - smoothstep(0.0015, 0.006, pw);
  c *= mix(1.0, 0.8 + 0.4 * kH2(floor(p * 300.0)), gF);
  c *= 1.0 - 0.5 * step(0.94, kH2(floor(p * 130.0) + 3.0)) * gF;
  // trodden dirt: broad, and darker towards the joints
  c *= (0.74 + 0.4 * kN(w * 0.11 + 5.0)) * (0.86 + 0.24 * kN(w * 0.9 + 1.0));
  c *= mix(1.0, 0.86 + 0.14 * smoothstep(0.004, 0.03, e), bF);
  // chewing gum trodden flat: dark spots of 2 to 4 cm, thick where people stand
  vec2 gc = floor(w / 0.42);
  vec2 gp = (gc + 0.2 + 0.6 * vec2(kH2(gc + 61.0), kH2(gc + 67.0))) * 0.42 - w;
  float gr = 0.009 + 0.011 * kH2(gc + 71.0);
  float gum = (1.0 - smoothstep(gr - pw, gr + pw + 0.001, length(gp * vec2(1.0, 1.0 + 0.5 * kH2(gc + 73.0))))) * step(kH2(gc + 79.0), 0.12 + 0.4 * smoothstep(0.35, 0.8, kN(w * 0.16 + 3.0)));
  c = mix(c, vec3(0.055, 0.05, 0.05), gum * 0.72 * (1.0 - smoothstep(0.008, 0.02, pw)));
  c = mix(c, vec3(0.075, 0.065, 0.055), jt * 0.85);
  vec2 dir = ed.x < ed.y ? vec2(bf.x < 0.5 ? -1.0 : 1.0, 0.0) : vec2(0.0, bf.y < 0.5 ? -1.0 : 1.0);
  float bev = (1.0 - smoothstep(0.0, 0.012, e)) * (1.0 - smoothstep(0.003, 0.01, pw));
  vec2 tilt = (vec2(kH2(bi * 1.91 + 3.0), kH2(bi * 2.37 + 8.0)) - 0.5) * 0.04 * bF;
  dir = dir * bev * 0.75 + tilt;
  n = normalize(vec3(dir.x * cA - dir.y * sA, dir.x * sA + dir.y * cA, 1.0));
  return c;
}
// Yellow guide line (점자블록 선형) along the kerb: 300 mm blocks of raised bars.
vec3 kTactile(vec3 c, vec2 p, vec2 pw, float ac, float at, inout vec3 n) {
  float on = kBand(ac, at, at + 0.3, pw.y);
  if (on <= 0.0) return c;
  // 300 mm blocks with four bars along the way: worn to different shades, the odd one new or grey
  vec2 g = vec2(floor(p.x / 0.3), 0.0);
  float bF = 1.0 - smoothstep(0.25, 0.8, pw.x / 0.3);
  float h = mix(0.5, kH2(g + vec2(61.0, floor(ac) + 3.0)), bF);
  vec3 y = vec3(0.33, 0.232, 0.05) * (0.66 + 0.5 * h) * (0.86 + 0.24 * kN(p * 1.7));
  y = mix(y, vec3(0.3, 0.28, 0.24), step(h, 0.04) * bF * 0.8);
  float v = (ac - at) / 0.075, f = fract(v) - 0.5, w = pw.y / 0.075;
  float bars = kPulse(v, 0.26, 0.74, w);
  // dirt lies between the bars and at the blocks' ends, their tops are rubbed pale
  float film = 0.3 + 0.7 * kN(p * 0.6 + 40.0);
  y = mix(y, vec3(0.1, 0.085, 0.065), (1.0 - bars) * 0.6 * film + 0.35 * smoothstep(0.55, 0.9, kN(p * 0.9 + 12.0)));
  y *= 1.0 + 0.12 * bars;
  float joint = kPulse(p.x / 0.3, 0.0, 0.03, pw.x / 0.3);
  y = mix(y, y * 0.4, joint);
  float fine = on * (1.0 - smoothstep(0.1, 0.4, w));
  n = normalize(mix(n, vec3(0.0, sign(f) * 0.75 * kBand(abs(f), 0.17, 0.3, 0.02), 1.0), fine));
  return mix(c, y, on);
}
/**
 * The footway's own paving by district: 0 the 300 mm concrete blocks of world.ts, 1 small blocks
 * (200 x 100 mm), grey with red ones strewn in, 2 the same with the red in bands, 3 mostly red
 * brown with grey ones. A district keeps one for some 300 m, as streets are relaid in lengths.
 */
int kWalkKind(vec2 w) {
  float h = kH2(floor(w / 310.0 + 0.37) + 88.0);
  return h < 0.3 ? 0 : h < 0.62 ? 1 : h < 0.84 ? 2 : 3;
}
vec3 kWalkPave(vec2 p, vec2 pw, int kind, out vec3 n, out float jt) {
  vec2 bi;
  vec2 q = p.yx, w = pw.yx; // (courses across the way, their long side to the kerb's normal)
  if (kind == 2) { q = p; w = pw; }
  vec2 sz = vec2(0.2, 0.1);
  vec3 j = kBond(q, w, sz, 0.005, bi);
  float h = kH2(bi + 51.0), t = mix(0.5, kH2(bi * 1.31 + 9.0), j.y);
  vec3 grey = vec3(0.205, 0.201, 0.19), red = vec3(0.15, 0.078, 0.059), dark = vec3(0.115, 0.113, 0.11);
  float r = kind == 3 ? 0.78 : 0.15, d = 0.09;
  if (kind == 2) { // two courses of red every 1.8 m, a few blocks lost to repairs
    float band = kPulse(p.x / 1.8, 0.0, 0.2 / 1.8, max(pw.x / 1.8, 0.001));
    r = mix(0.03, 0.9, band);
  }
  vec3 mean = grey * (1.0 - r - d * (1.0 - r)) + red * r + dark * d * (1.0 - r);
  vec3 one = h < r ? red : h < r + d * (1.0 - r) ? dark : grey;
  vec3 c = mix(mean, one, j.y) * (0.76 + 0.42 * t);
  float fine = 1.0 - smoothstep(0.004, 0.014, max(pw.x, pw.y));
  c *= mix(1.0, 0.84 + 0.32 * kN(p * 58.0), fine) * (0.94 + 0.12 * kN(p * 13.0));
  // walked grey, dark where water stands and under what drips
  c *= 0.8 + 0.3 * kN(p * 0.11 + 6.0);
  c = mix(c, vec3(0.13, 0.12, 0.105), 0.45 * smoothstep(0.62, 0.92, kN(p * 0.55 + 14.0)));
  // chewing gum trodden flat
  vec2 gc = floor(p * 1.9), gf = fract(p * 1.9) - 0.2 - 0.6 * vec2(kH2(gc + 3.0), kH2(gc + 5.0));
  c *= 1.0 - 0.4 * step(0.62, kH2(gc + 71.0)) * (1.0 - smoothstep(0.03, 0.045 + 2.0 * pw.x, length(gf))) * fine;
  jt = j.x;
  // arrises: 4 mm chamfers, and each block a hair off level
  vec2 u = q / sz;
  u.x += 0.5 * mod(floor(u.y), 2.0);
  vec2 f = (fract(u) - 0.5) * sz, e = 0.5 * sz - abs(f);
  vec2 dir = e.x < e.y ? vec2(sign(f.x), 0.0) : vec2(0.0, sign(f.y));
  float near = 1.0 - smoothstep(0.003, 0.009, max(pw.x, pw.y));
  vec2 nn = dir * (1.0 - smoothstep(0.003, 0.007, min(e.x, e.y))) * 0.8 * near + (vec2(kH2(bi + 13.0), kH2(bi + 29.0)) - 0.5) * 0.07 * j.y;
  n = normalize(vec3(kind == 2 ? nn : nn.yx, 1.0));
  return mix(c, vec3(0.085, 0.078, 0.066), j.x * 0.85);
}
`;
