// The sun's shadow map without its colour.
//
// three.js draws a shadow map into a target with an RGBA8 colour texture beside the depth. The
// shadow lookups (three's, render/ultramat.ts, the light in the air of render/post-ultra.ts) read
// the depth texture only; nothing reads the colour. Yet every texel drawn also wrote its packed
// depth there: as many bytes again as the depth itself in the frame's largest pass (4096 x 4096,
// every frame on 최상), and 128 MB of video memory with the far half.
//
// Here the shadow draws leave the colour alone (with the colour write off a graphics chip skips
// the pixel shader of every caster that does not cut holes), and the texture, which WebGL still
// wants to be there, is one byte a texel. The depth is the same bit for bit. Switch:
// SAVING.shadowColor (the next shadow map made takes three's own again).
import * as THREE from 'three';
import { SAVING } from './savings';

/** Give shadow maps made from now on for `light` the smallest colour texture. */
export function leanShadowMap(light: THREE.Light) {
  const s = (light as THREE.DirectionalLight).shadow as unknown as { map: THREE.WebGLRenderTarget | null };
  if (!s) return;
  let map = s.map;
  Object.defineProperty(s, 'map', {
    configurable: true,
    enumerable: true,
    get: () => map,
    // (three makes the target when the light has none and hands it over before its first use)
    set: (t: THREE.WebGLRenderTarget | null) => {
      if (SAVING.shadowColor && t && t !== map && !(t as unknown as { isWebGLCubeRenderTarget?: boolean }).isWebGLCubeRenderTarget && t.texture.type === THREE.UnsignedByteType) t.texture.format = THREE.RedFormat;
      map = t;
    },
  });
}
