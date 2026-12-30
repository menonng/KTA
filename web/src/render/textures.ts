// CC0 photo textures (Poly Haven) packed as KTX2 2D arrays: one sampler for
// all wall materials, one for all ground materials (plan 5.2/5.3).
//
// Two sets (plan (69)):
//  - small: textures/{walls,ground}_{albedo,normal}.ktx2 (1K ETC1S albedo, 512 px UASTC normals),
//    the only set on 낮음·기본 and the first-frame set on 높음·최상;
//  - HD: textures/hd/<id>_{a,n}.ktx2, one file per layer (2K UASTC albedo with the material's
//    ambient occlusion multiplied in, 1K UASTC normals), fetched on 높음·최상 after the first
//    frames and assembled into arrays with the same layer order, then swapped into the shared
//    uniforms below. The shaders do not change and no program is added.

import * as THREE from 'three';
import { Q } from '../settings';
import { packed } from '../net';
import { ktx2Loader } from './ktx2';

type U = { value: THREE.Texture };

export interface TextureSet {
  wallA: THREE.Texture;
  wallN: THREE.Texture;
  groundA: THREE.Texture;
  groundN: THREE.Texture;
  /** Uniforms every wall/ground material shares, so a swap reaches all compiled programs. */
  u: { tWallA: U; tWallN: U; tGroundA: U; tGroundN: U };
  /** Transcoded GPU bytes of the set in use (mip chains included). */
  bytes: number;
  /** 'small' until the HD set is fetched, 'loading', 'hd' once swapped in; an error message if it failed. */
  state: string;
  /** Per array: size, layers, GL format of the textures in use; and the HD load time. */
  info: Record<string, string>;
  hdMs: number;
}

type Mip = { data: Uint8Array; width: number; height: number };

function mipsOf(t: THREE.Texture) {
  return t.mipmaps as unknown as Mip[];
}

function gpuBytes(t: THREE.Texture) {
  let b = 0;
  for (const m of mipsOf(t)) b += m.data.byteLength;
  return b;
}

function prepare(t: THREE.Texture, renderer: THREE.WebGLRenderer, srgb: boolean) {
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.needsUpdate = true;
  const mips = mipsOf(t);
  const bytes = gpuBytes(t); // actual transcoded GPU size
  // Free the transcoded CPU copy after upload (it would otherwise stay in the JS heap).
  t.onUpdate = () => {
    for (const m of mips) m.data = new Uint8Array(0);
  };
  return bytes;
}

function describe(t: THREE.Texture) {
  const img = t.image as { width: number; height: number; depth?: number };
  return `${img.width}x${img.height}x${img.depth ?? 1} f${t.format} ${(gpuBytes(t) / 1048576).toFixed(1)}MB`;
}

/**
 * Wall layers 9.. (tools/asset-pipeline/walls_extra.py): 512 px each, laid out here as a repeat of
 * themselves to the size of the array they join. Blocks are copied as they are, so nothing is
 * decoded and the picture stays as sharp as its file; the shader takes the repeat back out by the
 * array's size (render/world.ts WALLS2). A layer that cannot join (another GPU format, a failed
 * download) is stood in for by one of the first nine.
 */
const STAND_IN = [1, 0, 3, 5, 5, 5, 7, 6];
export function withExtra(base: THREE.Texture, extra: THREE.Texture | null): THREE.Texture {
  const B = mipsOf(base), E = extra ? mipsOf(extra) : null;
  const n0 = (base.image as { depth: number }).depth, nx = STAND_IN.length;
  const fits = !!E && extra!.format === base.format && extra!.type === base.type && (extra!.image as { depth: number }).depth === nx && B[0].width % E[0].width === 0;
  const raw = B[0].data.byteLength === B[0].width * B[0].height * 4 * n0; // (a GPU with no compressed format of ours)
  const mipmaps = B.map((lv, i) => {
    const one = lv.data.byteLength / n0;
    const data = new Uint8Array(one * (n0 + nx));
    data.set(lv.data);
    const blocks = (w: number) => (raw ? w : Math.max(1, Math.ceil(w / 4)));
    const wB = blocks(lv.width), size = one / (wB * blocks(lv.height));
    for (let j = 0; j < nx; j++) {
      const at = (n0 + j) * one;
      // the level that many times smaller, side by side; at the last few, where it is less than a
      // block, the extra's own level of that size
      const k = fits ? (E![i] && (raw || E![i].width >= 4) ? i : E!.findIndex((e) => e.width === lv.width)) : -1;
      if (k < 0) {
        data.copyWithin(at, STAND_IN[j] * one, (STAND_IN[j] + 1) * one);
        continue;
      }
      const src = E![k], w = blocks(src.width), h = blocks(src.height), len = src.data.byteLength / nx, row = w * size;
      for (let y = 0; y < blocks(lv.height); y++)
        for (let x = 0; x < wB; x += w) data.set(src.data.subarray(j * len + (y % h) * row, j * len + (y % h) * row + row), at + (y * wB + x) * size);
    }
    return { data, width: lv.width, height: lv.height };
  });
  const t = new THREE.CompressedArrayTexture(mipmaps as unknown as ImageData[], B[0].width, B[0].height, n0 + nx, base.format as THREE.CompressedPixelFormat, base.type);
  t.minFilter = mipmaps.length > 1 ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = false;
  base.dispose();
  return t;
}

export async function loadTextures(renderer: THREE.WebGLRenderer): Promise<TextureSet> {
  const loader = ktx2Loader(renderer);
  const more = (n: string) => loader.loadAsync(packed(`textures/${n}.ktx2`)).catch(() => null);
  const [[wA, wN, groundA, groundN], xA, xN] = await Promise.all([
    Promise.all(['walls_albedo', 'walls_normal', 'ground_albedo', 'ground_normal'].map((n) => loader.loadAsync(packed(`textures/${n}.ktx2`)))),
    more('walls2_albedo'), more('walls2_normal'),
  ]);
  const wallA = withExtra(wA, xA), wallN = withExtra(wN, xN);
  const info = { walls: `${describe(wallA)} / ${describe(wallN)}`, ground: `${describe(groundA)} / ${describe(groundN)}` };
  let bytes = 0;
  bytes += prepare(wallA, renderer, true) + prepare(groundA, renderer, true);
  bytes += prepare(wallN, renderer, false) + prepare(groundN, renderer, false);
  return {
    wallA, wallN, groundA, groundN,
    u: { tWallA: { value: wallA }, tWallN: { value: wallN }, tGroundA: { value: groundA }, tGroundN: { value: groundN } },
    bytes, state: 'small', info, hdMs: 0,
  };
}

/** One array texture from per-layer KTX2 files (same size, mip count and transcoded format). */
async function assemble(renderer: THREE.WebGLRenderer, urls: string[]) {
  const loader = ktx2Loader(renderer);
  const parts = await Promise.all(urls.map((u) => loader.loadAsync(u)));
  const first = parts[0];
  const m0 = mipsOf(first);
  for (const p of parts) {
    const m = mipsOf(p);
    if (p.format !== first.format || p.type !== first.type || m.length !== m0.length || m[0].width !== m0[0].width || m[0].height !== m0[0].height)
      throw new Error(`HD layers differ: ${urls[0]} vs ${urls[parts.indexOf(p)]}`);
  }
  // Array mip levels hold every layer's level in layer order (as the transcoder lays out arrays).
  const mipmaps = m0.map((lv, i) => {
    const n = lv.data.byteLength;
    const data = new Uint8Array(n * parts.length);
    parts.forEach((p, j) => {
      const d = mipsOf(p)[i].data;
      if (d.byteLength !== n) throw new Error(`HD level ${i} size differs`);
      data.set(d, j * n);
      mipsOf(p)[i].data = new Uint8Array(0); // the per-layer copy is not needed any more
    });
    return { data, width: lv.width, height: lv.height };
  });
  const t = new THREE.CompressedArrayTexture(mipmaps as unknown as ImageData[], m0[0].width, m0[0].height, parts.length, first.format as THREE.CompressedPixelFormat, first.type);
  t.minFilter = mipmaps.length > 1 ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = false;
  return t;
}

/** ?hdnow (tests under a software renderer): start the HD set during start-up, not after the first frames. */
export const HD_NOW = new URLSearchParams(location.search).has('hdnow');

/**
 * 높음·최상: fetch the HD layers, build the arrays and swap them in (after the first frames, so
 * the first-screen download and start-up stay as they were). The small set is disposed after.
 */
export async function upgradeTextures(renderer: THREE.WebGLRenderer, set: TextureSet) {
  if (!Q.hdTex || set.state !== 'small') return; // 낮음·기본 keep the small set only; once
  set.state = 'loading';
  const t0 = performance.now();
  try {
    const res = await fetch('textures/hd/index.json');
    if (!res.ok) throw new Error(`index ${res.status}`);
    const index = (await res.json()) as { walls: string[]; ground: string[] };
    // One array at a time: keeps the transcoded copies in the JS heap to one array's worth.
    const more = (n: string) => ktx2Loader(renderer).loadAsync(`textures/${n}.ktx2`).catch(() => null);
    const wallA = withExtra(await assemble(renderer, index.walls.map((id) => `textures/hd/${id}_a.ktx2`)), await more('hd/walls2_a'));
    const wallN = withExtra(await assemble(renderer, index.walls.map((id) => `textures/hd/${id}_n.ktx2`)), await more('walls2_normal'));
    const groundA = await assemble(renderer, index.ground.map((id) => `textures/hd/${id}_a.ktx2`));
    const groundN = await assemble(renderer, index.ground.map((id) => `textures/hd/${id}_n.ktx2`));
    const depth = (t: THREE.Texture) => (t.image as { depth: number }).depth;
    if (depth(wallA) !== depth(set.wallA) || depth(groundA) !== depth(set.groundA)) throw new Error('HD layer count differs from the small set');
    set.info = { walls: `${describe(wallA)} / ${describe(wallN)}`, ground: `${describe(groundA)} / ${describe(groundN)}` };
    let bytes = 0;
    bytes += prepare(wallA, renderer, true) + prepare(groundA, renderer, true);
    bytes += prepare(wallN, renderer, false) + prepare(groundN, renderer, false);
    // Upload one array per frame before the swap (a 2K array is tens of MB of GPU data).
    for (const t of [wallA, wallN, groundA, groundN]) {
      renderer.initTexture(t);
      await new Promise((r) => requestAnimationFrame(() => r(0)));
    }
    const old = [set.wallA, set.wallN, set.groundA, set.groundN];
    Object.assign(set, { wallA, wallN, groundA, groundN, bytes, state: 'hd', hdMs: Math.round(performance.now() - t0) });
    set.u.tWallA.value = wallA;
    set.u.tWallN.value = wallN;
    set.u.tGroundA.value = groundA;
    set.u.tGroundN.value = groundN;
    for (const t of old) t.dispose();
  } catch (e) {
    set.state = `small (HD failed: ${(e as Error).message})`;
    console.warn('HD textures', e);
  }
}
