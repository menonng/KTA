// Seasonal vegetation on screen: the phenology state (sim/phenology.ts) as shader uniforms, and the
// shader patches that read it.
//
// Nothing is rebuilt as the seasons turn. Every patch adds a few uniforms and some lines to a
// material that already exists, so the number of shader programs stays the same:
//   - tree cards (the street-tree atlas, render/streetkit.ts; the park woods, render/parks.ts):
//     the baked late-November card is split into its twigs (dull dark brown) and its baked leaves
//     (bright or strongly coloured), and the season's own leaves and blossom are drawn over the
//     twigs as small rotated ellipses on a jittered grid, only where the card's twigs are (a
//     coarse mip of the card's alpha says where they are). Leaves come in small and grow, turn
//     their autumn colour one by one and drop out; the baked leaves come back for late November.
//     Lying snow whitens what faces up.
//   - grass (the tree-pit tufts, park lawns and beds, the complexes' grass, the forest-trail lawn):
//     greener or browner than the reference day by the luminance carried to a green or straw
//     tone, and the same snow cover as the pavements (render/surface.ts `uSnow`, same pattern).
//   - colours only (the Han's willow crowns and island ground): `vegTint`.
// On 28 November the state is neutral (no grown leaves, all baked leaves, grass at its reference)
// and every patch gives back exactly what the material drew before.
import * as THREE from 'three';
import { KINDS, N_KINDS, phenology, type RGB, type VegState } from '../sim/phenology';
import { SURFACE } from './surface';
import { TRACKS } from './snowtracks';
import { leafLight } from './subsurface';

const vec4s = () => Array.from({ length: N_KINDS }, () => new THREE.Vector4());

/** Shared uniforms (the same objects in every patched material). */
export const VEG = {
  /** By kind: grown-leaf colour (linear) and share on the tree. */
  uVegA: { value: vec4s() },
  /** Autumn colour and the share turned. */
  uVegB: { value: vec4s() },
  /** Blossom colour and share. */
  uVegC: { value: vec4s() },
  /** Leaf size, baked-leaf share, litter share, unused. */
  uVegD: { value: vec4s() },
  /** Litter colour. */
  uVegE: { value: vec4s() },
  /** Grass: greener (> 0) or browner (< 0) than 28 November, spring freshness 0..1. */
  uVegGrass: { value: new THREE.Vector4() },
  uSnow: SURFACE.uSnow,
};

let state: VegState | null = null;
let lastDoy = NaN;
/** Any grown leaves or blossom anywhere (the crowns then cast their own shadow shapes). */
let leafy = false;
const tints: { mat: THREE.MeshStandardMaterial; of: (s: VegState) => RGB }[] = [];
const col = new THREE.Color();
const lin = (c: RGB) => col.setRGB(c[0], c[1], c[2], THREE.SRGBColorSpace);

/** Call each frame with the (fractional) day of the year: the uniforms follow when it moves on. */
export function updateVeg(doy: number) {
  if (Math.abs(doy - lastDoy) < 0.01) return;
  lastDoy = doy;
  const s = (state = phenology(doy));
  leafy = false;
  s.trees.forEach((t, k) => {
    lin(t.leafCol);
    VEG.uVegA.value[k].set(col.r, col.g, col.b, t.leaf);
    lin(t.autumnCol);
    VEG.uVegB.value[k].set(col.r, col.g, col.b, t.turn);
    lin(t.flowerCol);
    VEG.uVegC.value[k].set(col.r, col.g, col.b, t.flower);
    VEG.uVegD.value[k].set(t.size, t.nov, t.litter, 0);
    lin(t.litterCol);
    VEG.uVegE.value[k].set(col.r, col.g, col.b, 0);
    if (KINDS[k] !== 'pine' && (t.leaf > 0.02 || t.flower > 0.02)) leafy = true;
  });
  VEG.uVegGrass.value.set(s.grass, s.grassFresh, 0, 0);
  for (const t of tints) t.mat.color.setRGB(...t.of(s), THREE.SRGBColorSpace);
}

/** How far the oaks of the woods have turned today 0..1. */
export const woodsTurn = () => (state ? state.trees[8].turn : 0);

/** How far the oak woods are in leaf (0 bare .. 1), for the hills seen from afar (render/farview.ts). */
export function woodsLeaf() {
  return state ? state.trees[8].leaf : 0;
}

/** The day of the year the plants stand at. */
export const vegDoy = () => lastDoy;

/** The state now (debug). */
export function vegState() {
  return { doy: lastDoy, leafy, ...state, near: vegTrees };
}

/** Keep a material's colour on the season (its texture is multiplied by it). */
export function vegTint(mat: THREE.MeshStandardMaterial, of: (s: VegState) => RGB) {
  tints.push({ mat, of });
  if (state) mat.color.setRGB(...of(state), THREE.SRGBColorSpace);
}
/** The willows' tint (render/hanriver.ts crowns), times `k` (a material's own tint against the crowns'). */
export const willowTint = (k: RGB = [1, 1, 1]) => (s: VegState): RGB => [s.willowCol[0] * k[0], s.willowCol[1] * k[1], s.willowCol[2] * k[2]];

// ------------------------------------------------------------------------------------- GLSL

export const VEG_HEAD = /* glsl */ `
uniform vec4 uVegA[${N_KINDS}];
uniform vec4 uVegB[${N_KINDS}];
uniform vec4 uVegC[${N_KINDS}];
uniform vec4 uVegD[${N_KINDS}];
uniform vec4 uVegE[${N_KINDS}];
uniform vec4 uVegGrass;
uniform float uSnow;
vec4 kVegH(vec2 p) {
  uvec2 q = uvec2(ivec2(floor(p)) + ivec2(1 << 20));
  uint h = q.x * 1664525u ^ (q.y * 1013904223u + 0x9e3779b9u);
  h ^= h >> 16; h *= 2246822519u; h ^= h >> 13; h *= 3266489917u; h ^= h >> 16;
  uvec4 v = uvec4(h, h ^ 0x68e31da4u, h ^ 0xb5297a4du, h ^ 0x1b56c4e9u) * uvec4(1u, 2654435761u, 2246822519u, 3266489917u);
  v ^= v >> 15;
  return vec4(v & 0xffffu) / 65535.0;
}
float kVegN(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(kVegH(i).x, kVegH(i + vec2(1.0, 0.0)).x, f.x), mix(kVegH(i + vec2(0.0, 1.0)).x, kVegH(i + vec2(1.0)).x, f.x), f.y);
}
// Lying snow on the ground, as the pavements have it (render/world.ts ground shader).
vec3 kVegSnow(vec3 c, vec2 p) {
  if (uSnow <= 0.0) return c;
  float n = kVegN(p * 0.35) * 0.5 + kVegN(p * 1.9) * 0.32 + kVegN(p * 7.3) * 0.18;
  float m = min(uSnow * 2.0, 1.0) * smoothstep(0.8 - 0.5 * uSnow, 1.0 - 0.5 * uSnow, n + 0.2);
  return mix(c, vec3(0.84, 0.86, 0.9), m);
}
// Grass greener or browner than the reference day: its luminance carried to a green or straw
// tone, by this material's share k (x: towards green, y: towards straw).
vec3 kVegGrass(vec3 c, vec2 k) {
  float g = uVegGrass.x;
  if (g == 0.0) return c;
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  // (not too pure: under the bright day grade a pure green reads as plastic turf)
  vec3 green = l * mix(vec3(0.36, 0.7, 0.2), vec3(0.48, 0.82, 0.22), uVegGrass.y);
  vec3 straw = l * vec3(1.32, 0.98, 0.52);
  return g > 0.0 ? mix(c, green, g * k.x) : mix(c, straw, -g * k.y);
}
`;

/** Blades and leaves have no common surface: seen low against the sun, three's rough mirror would turn a whole far lawn white. */
const MATT = '#include <lights_fragment_end>\nreflectedLight.directSpecular *= 0.12;';

const CARD_HEAD = /* glsl */ `
uniform vec2 uVegCells;
uniform vec2 uVegGrid;
uniform float uVegLod;
uniform vec4 uVegMap[2];
uniform float uVegSnowK;
float kVegLeaf = 0.0; // how much of the texel is leaf (render/subsurface.ts)
// The season over a tree card: o the baked texel, uv its atlas coordinate. (Put just before
// main(): it reads the map and vNormal, declared after <common>.)
vec4 kVegCard(vec4 o, vec2 uv) {
  vec2 cg = uv * uVegCells;
  vec2 ci = clamp(floor(cg), vec2(0.0), uVegCells - 1.0);
  int cell = int(ci.x + ci.y * uVegCells.x);
  int k = int(cell < 4 ? uVegMap[0][cell] : uVegMap[1][cell - 4]);
  vec4 A = uVegA[k], B = uVegB[k], C = uVegC[k], D = uVegD[k];
  // the baked late-November leaves are bright or strongly coloured, the twigs dull dark brown
  vec3 s = sqrt(max(o.rgb, vec3(0.0)));
  float isLeaf = smoothstep(0.15, 0.24, max(s.r, max(s.g, s.b)) - min(s.r, min(s.g, s.b)));
  // a share of them shown, by blocks about a leaf across
  float keep = step(kVegH(cg * 18.0 + 7.0).x, D.y);
  float a = o.a * mix(1.0, keep, isLeaf);
  vec3 col = o.rgb;
  kVegLeaf = isLeaf;
  // (the pines of the woods' cards have their needles in the picture)
  if ((A.w > 0.003 || C.w > 0.003) && !(k == 5 && uVegGrid.x > 20.0)) {
    // where the twigs are: the card's cover seen through a coarse mip
    float dens = textureLod(map, uv, uVegLod).a * 0.6 + textureLod(map, uv, uVegLod + 1.0).a * 0.4;
    vec2 lp = (cg - ci) * uVegGrid;
    float field = smoothstep(0.01, 0.08, dens);
    // no leaves up to the cell's edges, where twigs run off the card (square crowns otherwise)
    vec2 fc = cg - ci;
    float edgeD = min(min(fc.x, 1.0 - fc.x), min(fc.y, 1.0 - fc.y));
    field *= smoothstep(0.0, 0.16, edgeD + (kVegN(lp * 0.45 + ci * 5.0) - 0.5) * 0.18);
    // leaves come in masses with gaps between, not evenly (a few leaf cells across)
    float clump = smoothstep(0.28, 0.62, kVegN(lp * 0.19 + ci * 17.0));
    float massK = 0.55 + 1.1 * clump;
    // the inner crown is shaded by the outer leaves
    float shade = mix(0.96, 0.68, smoothstep(0.15, 0.6, dens));
    float fw = max(fwidth(lp.x), fwidth(lp.y));
    float far = smoothstep(0.35, 0.9, fw);
    float lA = 0.0;
    vec3 lC = vec3(0.0);
    for (int g = 0; g < 2; g++) {
      vec2 q = lp + (g == 1 ? vec2(0.5, 0.37) : vec2(0.0));
      vec4 h = kVegH(floor(q) + float(g) * 913.0 + ci * 4111.0);
      vec4 h2 = fract(h.yzwx * 7.31 + h.zwxy * 3.17);
      bool fl = h.x < C.w * field * massK;
      float on = fl || h.x < A.w * field * massK ? 1.0 : 0.0;
      vec2 f = fract(q) - 0.5 - (h.yz - 0.5) * 0.3;
      float an = h.w * 6.2832;
      vec2 r = mat2(cos(an), sin(an), -sin(an), cos(an)) * f;
      vec2 rad = fl ? vec2(0.36, 0.32) * (0.8 + 0.4 * h2.x) : vec2(0.5, 0.32) * D.x * (0.75 + 0.5 * h2.x);
      float d = length(r / rad);
      // a crisp edge: soft ones turn see-through under alpha-to-coverage (pale, speckled crowns)
      float e = min(0.3, fw / min(rad.x, rad.y));
      float cov = on * (1.0 - smoothstep(1.0 - e, 1.0 + e, d));
      // a pine's: tufts of needles about the shoot's end, dark in the middle, lighter at the tips
      if (k == 5) {
        vec2 t = f + (h.yz - 0.5) * 0.12;
        float tr = length(t), sp = abs(fract(atan(t.y, t.x) * 1.9099 + h2.x) - 0.5) * 2.0;
        float reach = 0.34 + 0.14 * h2.w + 0.06 * sin(sp * 9.0 + h.w * 40.0), wd = clamp(max(0.1 / max(tr, 0.02), fw * 4.0), 0.3, 1.0);
        cov = on * step(tr, reach) * step(1.0 - wd, sp);
        d = 1.0 - tr / 0.45;
      }
      // this leaf's colour: turned in its own order, a few dried, each a little apart
      vec3 lc = mix(A.rgb, B.rgb, step(h2.y, B.w));
      lc = mix(lc, B.rgb * 0.55, step(h2.y, B.w) * step(0.86, h2.z) * 0.6);
      lc *= (0.78 + 0.44 * h2.w) * (0.86 + 0.14 * (1.0 - d)) * shade;
      if (fl) lc = mix(C.rgb, C.rgb * vec3(1.0, 0.8, 0.86), (1.0 - d) * 0.45) * (0.92 + 0.12 * h2.w);
      // far off, a leaf shape is smaller than a pixel: cut the cell's mean cover out of a
      // smooth noise instead (a solid mean would turn see-through or into flat slabs under the
      // alpha test and alpha-to-coverage)
      float pOn = min(1.0, max(A.w, C.w) * field * massK);
      vec2 mr = C.w > A.w ? vec2(0.36, 0.32) : vec2(0.5, 0.32) * D.x;
      float mean = pOn * min(1.0, 3.1416 * mr.x * mr.y * 1.15);
      vec3 mc = mix(mix(A.rgb, B.rgb, B.w), C.rgb, C.w / max(1e-3, C.w + A.w)) * shade;
      float nf = kVegN(lp * 0.7 + float(g) * 37.0);
      float cut = smoothstep(1.0 - mean - 0.08, 1.0 - mean + 0.08, nf * 0.8 + 0.1);
      cov = mix(cov, cut, far);
      lc = mix(lc, mc, far);
      lC = mix(lC, lc, cov);
      lA = 1.0 - (1.0 - lA) * (1.0 - cov);
    }
    col = a > 0.01 ? mix(col, lC / max(lA, 1e-3), lA) : lC / max(lA, 1e-3);
    a = max(a, lA);
    kVegLeaf = max(isLeaf * (1.0 - lA), lA);
  }
#ifndef VEG_DEPTH
  // lying snow on what faces up
  if (uSnow > 0.0) {
    vec3 wn = normalize((vec4(vNormal, 0.0) * viewMatrix).xyz);
    float sn = kVegH(floor(cg * 40.0)).x;
    float m = min(uSnow * 1.5, 1.0) * uVegSnowK * smoothstep(0.1, 0.6, wn.y + (sn - 0.5) * 0.6);
    col = mix(col, vec3(0.8, 0.82, 0.86), m * 0.85);
  }
#endif
  return vec4(col, a);
}
`;

const MAP_FRAGMENT = /* glsl */ `
#ifdef USE_MAP
  vec4 sampledDiffuseColor = kVegCard(texture2D(map, vMapUv), vMapUv);
  diffuseColor *= sampledDiffuseColor;
#endif
`;

export interface CardLayout {
  /** Atlas cells across and down. */
  cells: [number, number];
  /** Leaf grid cells across and down one atlas cell. */
  grid: [number, number];
  /** Mip level whose alpha says where the twigs are (about a tenth of a cell per texel). */
  lod: number;
  /** Phenology kind (sim/phenology.ts KINDS) of each atlas cell, row by row (up to 8). */
  kinds: number[];
  /** Share of the snow cover (cards whose normals all point up take less). */
  snow?: number;
}

function cardUniforms(l: CardLayout) {
  const k = [...l.kinds, 0, 0, 0, 0, 0, 0, 0, 0].slice(0, 8);
  return {
    ...VEG,
    uVegCells: { value: new THREE.Vector2(...l.cells) },
    uVegGrid: { value: new THREE.Vector2(...l.grid) },
    uVegLod: { value: l.lod },
    uVegSnowK: { value: l.snow ?? 1 },
    uVegMap: { value: [new THREE.Vector4(k[0], k[1], k[2], k[3]), new THREE.Vector4(k[4], k[5], k[6], k[7])] },
  };
}

// One function object per patch kind: three keys programs on onBeforeCompile's source text, so
// every material patched the same way shares one program.
function cardCompile(this: { veg: ReturnType<typeof cardUniforms> }, s: THREE.WebGLProgramParametersWithUniforms) {
  Object.assign(s.uniforms, this.veg);
  s.fragmentShader = s.fragmentShader
    .replace('#include <lights_fragment_end>', MATT)
    .replace('#include <common>', `#include <common>\n${VEG_HEAD}`)
    .replace('void main() {', `${CARD_HEAD}\nvoid main() {`)
    .replace('#include <map_fragment>', MAP_FRAGMENT);
  leafLight(s, 'kLeafK = kVegLeaf;');
}
function cardDepthCompile(this: { veg: ReturnType<typeof cardUniforms> }, s: THREE.WebGLProgramParametersWithUniforms) {
  Object.assign(s.uniforms, this.veg);
  s.fragmentShader = s.fragmentShader
    .replace('#include <common>', `#include <common>\n#define VEG_DEPTH\n${VEG_HEAD}`)
    .replace('void main() {', `${CARD_HEAD}\nvoid main() {`)
    .replace('#include <map_fragment>', MAP_FRAGMENT);
}

/**
 * Put a tree-card material on the season. Its meshes get, through `userData.depthFor` (see
 * render/models.ts), a shadow material that casts the season's crowns while there are leaves;
 * the rest of the year the usual cut-out shadow (no extra program then).
 */
export function vegCards(mat: THREE.MeshStandardMaterial, layout: CardLayout) {
  const veg = cardUniforms(layout);
  const host = { veg };
  mat.onBeforeCompile = cardCompile.bind(host);
  mat.customProgramCacheKey = () => 'veg-card';
  let depth: THREE.MeshDepthMaterial | null = null;
  mat.userData.depthFor = () => {
    if (!leafy) return undefined;
    if (!depth) {
      depth = new THREE.MeshDepthMaterial();
      depth.onBeforeCompile = cardDepthCompile.bind(host);
      depth.customProgramCacheKey = () => 'veg-card-depth';
    }
    return depth;
  };
}

const falls = new Map<number, { rate: number; col: THREE.Color; petal: boolean }>();
let fallsAt = NaN;
/** What a street tree of this card cell sheds today (render/drift.ts): leaves from late October to early December, blossom in April. */
export function vegFall(cell: number) {
  if (!state) return null;
  if (fallsAt !== lastDoy) {
    fallsAt = lastDoy;
    falls.clear();
    state.trees.forEach((t, k) => {
      if (KINDS[k] === 'pine') return;
      // (petals while they are out, leaves once they have turned; the bare and the green shed next to nothing)
      const petal = t.flower > 0.05, rate = petal ? 0.9 * t.flower : t.turn * (0.15 + 0.85 * Math.min(1, (1 - t.leaf) * 2 + t.nov * 0.5)) * Math.min(1, t.leaf * 3 + t.nov * 0.6);
      if (rate > 0.02) falls.set(k, { rate, col: lin(petal ? t.flowerCol : t.autumnCol).clone(), petal });
    });
  }
  return falls.get(cell) ?? null;
}

/** Shadow material getter for a mesh of a patched card material (no-op for others). */
export function vegShadow(mesh: THREE.Mesh) {
  const df = (mesh.material as THREE.Material).userData?.depthFor as (() => THREE.Material | undefined) | undefined;
  if (!df) return;
  Object.defineProperty(mesh, 'customDepthMaterial', { get: df, configurable: true });
  if ((mesh as THREE.InstancedMesh).isInstancedMesh) crowns.add(mesh as THREE.InstancedMesh);
}
const crowns = new Set<THREE.InstancedMesh>();

/** Debug: the `n` nearest tree crowns drawn now to (x, z), of atlas cell `cell` if given (for shots). */
export function vegTrees(x: number, z: number, n = 5, cell = -1) {
  const out: { x: number; z: number; d: number; cell: number }[] = [];
  const m = new THREE.Matrix4();
  for (const im of crowns) {
    if (!im.parent) {
      crowns.delete(im);
      continue;
    }
    // the atlas cell (street trees: the species) from the crown's first uv
    const uv = im.geometry.getAttribute('uv');
    const c = uv ? Math.floor(uv.getX(0) * 4) + 4 * Math.floor(uv.getY(0) * 2) : -1;
    for (let i = 0; i < im.count; i++) {
      im.getMatrixAt(i, m);
      const px = m.elements[12], pz = m.elements[14];
      out.push({ x: +px.toFixed(1), z: +pz.toFixed(1), d: +Math.hypot(px - x, pz - z).toFixed(1), cell: c });
    }
  }
  return out.filter((o) => cell < 0 || o.cell === cell).sort((a, b) => a.d - b.d).slice(0, n);
}

// ------------------------------------------------------------------------------------- grass

export const WORLD_VARYING = /* glsl */ `
{
  vec4 vp = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    vp = instanceMatrix * vp;
  #endif
  vVegW = (modelMatrix * vp).xyz;
}
`;

function groundCompile(this: { k: { value: THREE.Vector2 } }, s: THREE.WebGLProgramParametersWithUniforms) {
  Object.assign(s.uniforms, VEG, { uVegK: this.k });
  s.vertexShader = s.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vVegW;')
    .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>\n${WORLD_VARYING}`);
  Object.assign(s.uniforms, TRACKS);
  s.fragmentShader = s.fragmentShader
    .replace('#include <lights_fragment_end>', MATT)
    .replace('#include <common>', `#include <common>\nvarying vec3 vVegW;\nuniform vec2 uVegK;\nuniform sampler2D tTrackN, tTrackF;\nuniform vec4 uTrack, uTrod;\n${VEG_HEAD}`)
    .replace('#include <color_fragment>', `#include <color_fragment>
diffuseColor.rgb = kVegGrass(diffuseColor.rgb, uVegK);
if (uSnow > 0.0) {
  // (prints and wheels in the snow of a lawn, render/snowtracks.ts: packed grey at their edge, the grass in the middle)
  vec3 kLawn = diffuseColor.rgb;
  diffuseColor.rgb = kVegSnow(kLawn, vVegW.xz);
  vec2 kTd = abs(vVegW.xz - uTrack.xy);
  float kTr = max(kTd.x, kTd.y);
  float kTp = mix(texture(tTrackN, vVegW.xz * uTrack.z).r * (1.0 - smoothstep(0.42, 0.49, kTr * uTrack.z)), texture(tTrackF, vVegW.xz * uTrack.w).r * (1.0 - smoothstep(0.42, 0.49, kTr * uTrack.w)), smoothstep(0.38, 0.47, kTr * uTrack.z));
  kTp *= uTrod.z * step(abs(vVegW.y - uTrod.y), 2.5);
  diffuseColor.rgb *= 1.0 - 0.45 * smoothstep(0.1, 0.5, kTp) * min(uSnow * 2.0, 1.0);
  diffuseColor.rgb = mix(diffuseColor.rgb, kLawn * 0.6, smoothstep(0.3, 0.8, kTp * (0.65 + 0.6 * kVegN(vVegW.xz * 9.0))) * (1.0 - 0.75 * smoothstep(0.9, 1.45, uSnow)));
}`);
}

/**
 * Put a ground material (lawn, bed, litter, grass photo) on the season: `toGreen` and `toStraw`
 * are its shares of the green and straw tones (0 for none: only the snow), e.g. a straw-coloured
 * winter lawn 1 / 0.2, a green grass photo 0.3 / 0.85.
 */
export function vegGround(mat: THREE.MeshStandardMaterial, toGreen: number, toStraw: number) {
  mat.onBeforeCompile = groundCompile.bind({ k: { value: new THREE.Vector2(toGreen, toStraw) } });
  mat.customProgramCacheKey = () => 'veg-ground';
}

function pitCompile(s: THREE.WebGLProgramParametersWithUniforms) {
  Object.assign(s.uniforms, VEG);
  s.vertexShader = s.vertexShader
    .replace('#include <common>', '#include <common>\nattribute float aLit;\nvarying float vLit;\nvarying vec3 vVegW;')
    .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>\nvLit = aLit;\n${WORLD_VARYING}`);
  s.fragmentShader = s.fragmentShader
    .replace('#include <lights_fragment_end>', MATT)
    .replace('#include <common>', `#include <common>\nvarying float vLit;\nvarying vec3 vVegW;\n${VEG_HEAD}`)
    .replace(
      '#include <color_fragment>',
      `#include <color_fragment>
      if (vLit >= 0.0) {
        // fallen leaves or petals: the kind in the whole part, the order they lie in the fraction
        int k = int(vLit);
        float rk = fract(vLit);
        if (rk > uVegD[k].z) discard;
        diffuseColor.rgb = uVegE[k].rgb * (0.7 + 0.6 * fract(rk * 17.31));
      } else diffuseColor.rgb = kVegGrass(diffuseColor.rgb, vec2(0.85, 0.6));
      diffuseColor.rgb = kVegSnow(diffuseColor.rgb, vVegW.xz);`,
    );
}

/** The tree-pit grass and litter material (render/streetkit.ts; geometry with an `aLit` attribute). */
export function vegPit(mat: THREE.MeshStandardMaterial) {
  mat.onBeforeCompile = pitCompile;
  mat.customProgramCacheKey = () => 'veg-pit';
}
