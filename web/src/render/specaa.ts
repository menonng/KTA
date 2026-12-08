// Specular anti-aliasing for every lit (standard / physical) material.
//
// A highlight narrower than a pixel is sampled at one point per pixel: on bumpy normal maps
// (paving, brick, bodywork flakes) and low-roughness surfaces (glass, wet asphalt, paint) it lands
// on a different pixel every frame and the surface sparkles as the camera moves. three.js widens
// the lobe only by the curvature of the mesh normal; this also widens it by the screen-space
// variance of the shading normal itself (normal maps and shader bumps included), the
// Kaplanyan-Hoffman / Tokuyoshi filter as used by Filament. Close up, where the normal varies
// slowly across pixels, nothing changes; far away, where a pixel covers many bumps, the lobe gets
// as wide as the bumps it averages, which is what the surface really looks like at that size.
// The IBL lookup reads the same roughness, so reflections in glass and puddles are filtered too.

import * as THREE from 'three';

const ANCHOR = 'material.roughness = min( material.roughness, 1.0 );';

const FILTER = /* glsl */ `
{
  vec3 kDu = dFdx( normal );
  vec3 kDv = dFdy( normal );
  float kVar = 0.15 * ( dot( kDu, kDu ) + dot( kDv, kDv ) );
  float kA = material.roughness * material.roughness;
  material.roughness = sqrt( sqrt( clamp( kA * kA + min( 2.0 * kVar, 0.2 ), 0.0, 1.0 ) ) );
}`;

let installed = false;

/** Patch the shared lighting chunk once, before any lit program is compiled. */
export function installSpecularAA() {
  if (installed) return;
  const chunk = THREE.ShaderChunk.lights_physical_fragment;
  if (!chunk.includes(ANCHOR)) {
    console.warn('specular AA: lighting chunk changed, filter not installed');
    return;
  }
  (THREE.ShaderChunk as Record<string, string>).lights_physical_fragment = chunk.replace(ANCHOR, ANCHOR + FILTER);
  installed = true;
}
