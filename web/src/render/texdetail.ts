// Texture detail per quality tier, applied to every texture as it is uploaded:
//  - retro tiers skip the top mip levels (TEXTURE_BASE_LEVEL), which gives the blurry low-resolution
//    surfaces of mid-2000s games without a second set of texture files;
//  - anisotropic filtering follows the tier (off .. 16x).
// Installed once, before any texture exists: three.js calls texture.onUpdate right after an upload,
// while the texture is still bound, so the hook rides on that.

import * as THREE from 'three';
import { Q } from '../settings';

type Hooked = THREE.Texture & { _ktaUser?: ((t: THREE.Texture) => void) | null; _ktaHook?: (t: THREE.Texture) => void };

const MIP_FILTERS = new Set<number>([THREE.NearestMipmapNearestFilter, THREE.NearestMipmapLinearFilter, THREE.LinearMipmapNearestFilter, THREE.LinearMipmapLinearFilter]);

export function installTextureDetail(renderer: THREE.WebGLRenderer) {
  const gl = renderer.getContext() as WebGL2RenderingContext;
  const anisoExt = renderer.extensions.get('EXT_texture_filter_anisotropic') as { TEXTURE_MAX_ANISOTROPY_EXT: number } | null;
  const aniso = Math.min(Q.aniso, renderer.capabilities.getMaxAnisotropy());
  if (Q.texSkip <= 0 && Q.aniso === 4) return; // the default tier: textures as authored

  const apply = (t: THREE.Texture) => {
    if (!MIP_FILTERS.has(t.minFilter)) return;
    const img = t.image as { width?: number; height?: number } | undefined;
    const size = Math.max(img?.width ?? 0, img?.height ?? 0);
    const levels = t.mipmaps && t.mipmaps.length > 1 ? t.mipmaps.length : t.generateMipmaps ? Math.floor(Math.log2(Math.max(1, size))) + 1 : 1;
    if (levels < 2) return;
    const x = t as unknown as { isCubeTexture?: boolean; isDataArrayTexture?: boolean; isCompressedArrayTexture?: boolean; isData3DTexture?: boolean; isCompressedTexture?: boolean };
    const target = x.isCubeTexture ? gl.TEXTURE_CUBE_MAP : x.isDataArrayTexture || x.isCompressedArrayTexture ? gl.TEXTURE_2D_ARRAY : x.isData3DTexture ? gl.TEXTURE_3D : gl.TEXTURE_2D;
    if (anisoExt && !x.isCubeTexture) gl.texParameterf(target, anisoExt.TEXTURE_MAX_ANISOTROPY_EXT, Math.max(1, aniso));
    if (Q.texSkip <= 0) return;
    // Photo textures (compressed) lose the full amount; drawn atlases (lettering, markings) one
    // level less so signs stay legible. Never below 64 px, and a texture can opt out or cap it.
    let skip = x.isCompressedTexture ? Q.texSkip : Q.texSkip - 1;
    const cap = t.userData?.texSkipMax as number | undefined;
    if (cap !== undefined) skip = Math.min(skip, cap);
    while (skip > 0 && (size >> skip) < 64) skip--;
    skip = Math.min(skip, levels - 1);
    if (skip > 0) gl.texParameteri(target, gl.TEXTURE_BASE_LEVEL, skip);
  };

  Object.defineProperty(THREE.Texture.prototype, 'onUpdate', {
    configurable: true,
    get(this: Hooked) {
      return (this._ktaHook ??= (t: THREE.Texture) => {
        this._ktaUser?.(t);
        apply(t);
      });
    },
    set(this: Hooked, fn: ((t: THREE.Texture) => void) | null) {
      this._ktaUser = fn;
    },
  });
}
