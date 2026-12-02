// Procedural wear for flat-coloured street furniture (lamp posts, signal poles,
// cabinets, shelters, parasols, poles): no texture fetches, world-space
// triplanar value noise.
//  - colour mottling and fine grain (paint, galvanised steel, fabric weave)
//  - grime rising from the ground (splash zone, about 0.6 m), darker in cracks
//  - rain streaks running down vertical faces
//  - scratches and chipped paint showing a lighter or rusty base
// Roughness varies with the same fields (grime is matte, worn spots shine).

import type * as THREE from 'three';

const NOISE = /* glsl */ `
float kwH(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float kwN(vec3 x) {
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(kwH(i), kwH(i + vec3(1, 0, 0)), f.x), mix(kwH(i + vec3(0, 1, 0)), kwH(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(kwH(i + vec3(0, 0, 1)), kwH(i + vec3(1, 0, 1)), f.x), mix(kwH(i + vec3(0, 1, 1)), kwH(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
`;

/** Patch a standard material (keeps any onBeforeCompile already set). `amount` scales the wear. */
export function weather(m: THREE.MeshStandardMaterial, amount = 1, key = 'w1') {
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    prev?.call(m, s, r);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWwP;\nvarying vec3 vWwN;')
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        {
          vec4 wp = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            wp = instanceMatrix * wp;
          #endif
          vWwP = (modelMatrix * wp).xyz;
          vec3 n = objectNormal;
          #ifdef USE_INSTANCING
            n = mat3(instanceMatrix) * n;
          #endif
          vWwN = normalize(mat3(modelMatrix) * n);
        }`,
      );
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vWwP;\nvarying vec3 vWwN;\n${NOISE}`)
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float kwA = ${amount.toFixed(3)};
        vec3 kwP = vWwP;
        float kwVert = 1.0 - abs(vWwN.y);
        float mott = kwN(kwP * 1.7) * 0.6 + kwN(kwP * 7.0) * 0.4;
        float grain = kwN(kwP * 60.0);
        diffuseColor.rgb *= (0.88 + 0.2 * mott) * (0.95 + 0.08 * grain);
        // Splash-zone grime near the ground.
        float g = 1.0 - smoothstep(0.1, 0.8 + 0.4 * kwN(kwP * 2.3), kwP.y);
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.55, 0.52, 0.47), g * 0.75 * kwA);
        // Rain streaks on vertical faces.
        float st = smoothstep(0.62, 0.95, kwN(vec3(kwP.x * 9.0, kwP.y * 0.6, kwP.z * 9.0))) * kwVert;
        diffuseColor.rgb *= 1.0 - 0.22 * st * kwA;
        // Chips and scratches: a lighter base metal, sometimes rust.
        float chip = smoothstep(0.82, 0.9, kwN(kwP * 13.0)) * smoothstep(0.4, 0.7, kwN(kwP * 3.1 + 7.0));
        vec3 base = kwN(kwP * 0.7 + 3.0) > 0.55 ? vec3(0.42, 0.25, 0.14) : vec3(0.62, 0.63, 0.64);
        diffuseColor.rgb = mix(diffuseColor.rgb, base, chip * 0.8 * kwA);
        float kwRough = clamp(0.62 + 0.25 * g + 0.15 * st - 0.25 * chip + 0.1 * (mott - 0.5), 0.2, 1.0);`,
      )
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, kwRough, 0.6);');
  };
  const prevKey = m.customProgramCacheKey?.bind(m);
  m.customProgramCacheKey = () => `${prevKey ? prevKey() : ''}|wear-${key}-${amount}`;
  return m;
}
