// The cloth meshes' material (render/garment/*): the people's GPU skinning (humans.ts
// SKIN_VS_PARS, the same animation texture and upper-body blend as the body under it), a piece of
// a wardrobe drawn only when its slot is worn (aWear mask; otherwise collapsed), hidden where a
// piece over it covers it (aCov), its colourway picked per person from an atlas column (crowd)
// or its own texture (the protagonist, uCols = 1). The inside of a garment (cuffs, hems seen from
// below) is the cloth's darker reverse. One program for every piece, one for their shadows.
import * as THREE from 'three';
import { SALOON, SALOON_FLAG, SKIN_VS_PARS, type HumanKind } from '../humans';

// The wardrobe slot rides in the fourth bone index (its weight is 0: pieces use three bones),
// keeping within the 16 vertex attributes the instanced body already nearly fills.
const VS_HEAD = SKIN_VS_PARS + '\n#define aSlot aBones.w\nvarying float vGHide;\nvarying vec2 vTile;\nuniform float uCols;\n';

// A crowd's pieces share one atlas, a tile a look and slot: read no nearer a tile's edge than the
// pixel is wide, or the next tile's colour and relief run down every seam and hem as a pale line.
const TILE = `varying vec2 vTile;
uniform float uCols, uRows;
vec2 kTile(vec2 uv) {
  if (uRows < 1.5) return uv;
  vec2 n = vec2(uCols, uRows), q = uv * n - vTile, w = clamp(fwidth(uv) * n, 0.006, 0.12);
  return (vTile + clamp(q, w, 1.0 - w)) / n;
}`;
const inTile = (glsl: string) => glsl.replace(/, (vMapUv|vBumpMapUv)( \+ \w+)? \)/g, ', kTile( $1$2 ) )');

export function clothMaterial(kind: HumanKind, map: THREE.Texture, bump: THREE.Texture, rough: number, cols = 1, bumpScale = 1.6, rows = 1): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({ map, bumpMap: bump, bumpScale, roughness: rough, metalness: 0, side: THREE.DoubleSide });
  mat.defines = { KTA_UPPER: '' };
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uAnim: kind.animU, uNeckPivot: { value: kind.neckPivot }, uCols: { value: cols }, uRows: { value: rows }, uYouth: { value: cols > 1 ? 1 : 0 }, uSaloon: SALOON });
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\n' + VS_HEAD)
      .replace('#include <beginnormal_vertex>', 'mat4 kM = kSkin();\nvec3 objectNormal = normalize(mat3(kM) * normal);\n#ifdef USE_TANGENT\nvec3 objectTangent = vec3(tangent.xyz);\n#endif')
      .replace('#include <begin_vertex>', 'vec3 transformed = (kM * vec4(kFace(position, aAnimI.w), 1.0)).xyz;\nif (kBit(aWear.x, aSlot) < 0.5) transformed = vec3(0.0);\nvGHide = kHideAbove(aSlot);\nvSaloon = aAnimI.w > ' + (SALOON_FLAG - 1).toFixed(1) + ' ? uSaloon : 0.0;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvTile = vec2(kPick(aSlot), aSlot);\nvMapUv = vec2((uv.x + vTile.x) / uCols, uv.y);\n#ifdef USE_BUMPMAP\nvBumpMapUv = vMapUv;\n#endif');
    s.fragmentShader = s.fragmentShader
      .replace('#include <bumpmap_pars_fragment>', inTile(THREE.ShaderChunk.bumpmap_pars_fragment))
      .replace('#include <common>', `#include <common>\nvarying float vGHide;\nvarying float vSaloon;\n${TILE}`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vSaloon * 0.45;')
      .replace('#include <map_fragment>', 'if (vGHide > 0.0) discard;\n' + inTile(THREE.ShaderChunk.map_fragment) + '\nif (!gl_FrontFacing) diffuseColor.rgb *= 0.5;');
  };
  mat.customProgramCacheKey = () => 'kta-cloth-4';
  return mat;
}

export function clothDepth(kind: HumanKind, crowd = false): THREE.MeshDepthMaterial {
  const mat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  mat.defines = { KTA_UPPER: '' };
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uAnim: kind.animU, uNeckPivot: { value: kind.neckPivot }, uYouth: { value: crowd ? 1 : 0 } });
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\n' + SKIN_VS_PARS + '\n#define aSlot aBones.w\n')
      .replace('#include <begin_vertex>', 'mat4 kM = kSkin();\nvec3 transformed = (kM * vec4(kFace(position, aAnimI.w), 1.0)).xyz;\nif (kBit(aWear.x, aSlot) < 0.5) transformed = vec3(0.0);');
  };
  mat.customProgramCacheKey = () => 'kta-cloth-depth-2';
  return mat;
}

/** Roughness and bump strength of each cloth. */
export const CLOTH_LOOK: Record<string, [number, number]> = {
  jersey: [0.95, 1.2], knit: [1, 3], check: [0.92, 1], oxford: [0.9, 1], fleece: [1, 1.5], sweat: [1, 1.4], quilt: [0.62, 3.5],
  down: [0.5, 4], denim: [0.9, 1.6], twill: [0.9, 1], nylon: [0.55, 1], flannel: [0.95, 1.2], wool: [0.97, 1.6], canvas: [0.92, 1.2],
  leather: [0.55, 0.8], cap: [0.9, 1], beanie: [1, 2.5], rubber: [0.6, 0.6],
};
