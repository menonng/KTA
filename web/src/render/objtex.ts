// Object textures for materials that were a flat colour: every object gets a texture of its own
// kind (painted lamp-post steel, cast iron, enamel panels, hairline stainless, tyre tread, ...)
// from the layers of the shared kit texture (kit/tex.ts), one array texture already on the GPU,
// so no download, no extra sampler per object and no extra program per layer.
//
// A layer is read as a pattern around its own mean colour (its 1x1 mip level): the material's
// colour (or vertex / instance colour) stays the base and the layer adds what stands out from
// it, so a white sticker on a charcoal post stays white and rust stays rust. Before the layers are
// painted (they are baked a slice at a time after the first frame) every layer is one flat grey,
// its own mean, and the material looks exactly as it did.
//
// Projection: triplanar in the mesh's own space (merged street meshes and station halls are built
// in world coordinates, so for them it is world space: every lamp post differs from the next one;
// things that move keep their texture), shifted per instance by the instance's position so a row
// of one model does not repeat. 'world' is there for a moving or posed mesh that should not carry
// its texture along (none so far): it is a program of its own.
// The layer comes from a uniform (any material) or, for the core's merged prop cells, from the
// vertex alpha (see props.ts): alpha 255 is untextured, 254 - k is layer k, below 128 glows.

import * as THREE from 'three';
import { sharedKitTexture } from './kit/tex';
import { prevKeyOf } from './detail';

export { L as TEX } from './kit/tex';

export interface ObjTexOpts {
  /** Kit layer (TEX.*); leave out to take it from the vertex alpha. */
  layer?: number;
  /** Texture repeats per metre (the layers are drawn for 1 m). */
  scale?: number;
  /** 0..1: how strongly the pattern shows. */
  amount?: number;
  /** 'object' (default): the mesh's own space, per-instance shift; 'world': world space. */
  space?: 'world' | 'object';
}

const VERT = (vertexLayer: boolean, world: boolean) => /* glsl */ `
{
  vec4 kp = vec4(transformed, 1.0);
  vec3 kn = objectNormal;
  ${
    world
      ? `#ifdef USE_INSTANCING
    kp = instanceMatrix * kp;
    kn = mat3(instanceMatrix) * kn;
  #endif
  kp = modelMatrix * kp;
  kn = mat3(modelMatrix) * kn;`
      : `#ifdef USE_INSTANCING
    kp.xyz += fract(instanceMatrix[3].xyz * vec3(0.1373, 0.0, 0.0917)) * 7.0;
  #endif`
  }
  vKtP = kp.xyz;
  vKtN = kn;
  ${
    vertexLayer
      ? `#ifdef USE_COLOR_ALPHA
    vKtL = color.a > 0.5 ? floor((1.0 - color.a) * 255.0 + 0.5) - 1.0 : -1.0;
  #else
    vKtL = -1.0;
  #endif`
      : ''
  }
}
`;

const FRAG = (vertexLayer: boolean) => /* glsl */ `
{
  float ktL = ${vertexLayer ? 'vKtL' : 'uKt.x'};
  if (ktL > -0.5) {
    ktOn = 1.0;
    vec3 bw = pow(abs(normalize(vKtN)), vec3(4.0));
    bw /= (bw.x + bw.y + bw.z);
    vec3 P = vKtP * uKt.y;
    vec4 t = texture(tKit, vec3(P.zy, ktL)) * bw.x + texture(tKit, vec3(P.xz, ktL)) * bw.y + texture(tKit, vec3(P.xy, ktL)) * bw.z;
    vec4 a = textureLod(tKit, vec3(0.5, 0.5, ktL), 12.0);
    vec3 ratio = clamp(t.rgb / max(a.rgb, vec3(0.003)), 0.0, 8.0);
    diffuseColor.rgb *= mix(vec3(1.0), ratio, uKt.z);
    ktRough = mix(1.0, clamp(t.a / max(a.a, 0.02), 0.25, 2.5), uKt.z);
  }
}
`;

/**
 * Give a flat-coloured standard material an object texture (chains with any onBeforeCompile
 * already set; detail() patterns on the same material step aside where a layer is drawn).
 * Materials with the same mode share one program: layer, scale and amount are uniforms.
 */
export function objTex<M extends THREE.MeshStandardMaterial>(m: M, opts: ObjTexOpts = {}): M {
  const vertexLayer = opts.layer === undefined;
  const world = opts.space === 'world';
  const uKt = { value: new THREE.Vector4(opts.layer ?? -1, opts.scale ?? 1, opts.amount ?? 1, 0) };
  const prev = m.onBeforeCompile;
  const prevKey = prevKeyOf(m);
  m.onBeforeCompile = (s, r) => {
    prev?.call(m, s, r);
    s.uniforms.tKit = { value: sharedKitTexture().tex };
    s.uniforms.uKt = uKt;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vKtP;\nvarying vec3 vKtN;\n${vertexLayer ? 'varying float vKtL;' : ''}`)
      .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>\n${VERT(vertexLayer, world)}`);
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nprecision highp sampler2DArray;\nuniform sampler2DArray tKit;\nuniform vec4 uKt;\nvarying vec3 vKtP;\nvarying vec3 vKtN;\n${vertexLayer ? 'varying float vKtL;' : ''}\n#define KTEX 1\nfloat ktOn = 0.0;\nfloat ktRough = 1.0;`,
      )
      .replace('#include <color_fragment>', `#include <color_fragment>\n${FRAG(vertexLayer)}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor * ktRough, 0.04, 1.0);');
  };
  m.customProgramCacheKey = () => `${prevKey}|ktex-${vertexLayer ? 'v' : 'u'}-${world ? 'w' : 'o'}`;
  (m.userData as { objTex?: typeof uKt }).objTex = uKt;
  return m;
}

/** Vertex alpha of a prop-cell vertex drawn with kit layer `layer` (see the core's `tl`). */
export const layerAlpha = (layer: number) => 254 - layer;
