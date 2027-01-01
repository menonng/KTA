// Procedural wear for flat-coloured street furniture (lamp posts, signal poles,
// cabinets, shelters, parasols, poles): no texture fetches, world-space
// triplanar value noise.
//  - colour mottling and fine grain (paint, galvanised steel, fabric weave)
//  - grime rising from the ground (splash zone, about 0.6 m), darker in cracks
//  - rain streaks running down vertical faces
//  - scratches and chipped paint showing a lighter or rusty base
// Roughness varies with the same fields (grime is matte, worn spots shine).

import type * as THREE from 'three';
import * as THREE_MAT from 'three';
import { afterStart } from './afterstart';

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

/**
 * Clear glazing (bus shelters, entrance canopies, kiosks): nearly see-through face-on, reflective at
 * grazing angles (Schlick Fresnel on opacity), with a slightly green edge tint, a grime band along
 * the bottom, hand smudges at 0.9-1.7 m and dried rain spots. Smudges also roughen the reflection.
 */
let grimeTex: THREE.Texture | null = null;
/**
 * Tiling grime map for glass (1 texel = 2 mm over a 2 m tile), painted once on a canvas:
 * R = dust film, G = dried rain runs (vertical streaks with a bead at the bottom),
 * B = hand smears and fingerprints, A = fine scratches.
 */
/** (a fifth of a second: after the first frames, render/afterstart.ts; clean glass until then) */
function paintGrime(g: CanvasRenderingContext2D, N: number) {
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const layer = (paint: (c: CanvasRenderingContext2D) => void) => {
    const l = document.createElement('canvas');
    l.width = l.height = N;
    const c = l.getContext('2d')!;
    c.fillStyle = '#000';
    c.fillRect(0, 0, N, N);
    paint(c);
    return c.getImageData(0, 0, N, N).data;
  };
  // Draw with wrap-around so the tile repeats without seams.
  const wrap = (c: CanvasRenderingContext2D, f: (dx: number, dy: number) => void) => {
    for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) f(dx, dy);
  };
  const dust = layer((c) => {
    for (let i = 0; i < 2600; i++) {
      const x = rnd() * N, y = rnd() * N, r = 6 + rnd() * 60;
      const gr = c.createRadialGradient(x, y, 0, x, y, r);
      const a = 0.05 + rnd() * 0.12;
      gr.addColorStop(0, `rgba(255,255,255,${a})`);
      gr.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = gr;
      wrap(c, (dx, dy) => c.fillRect(x - r + dx, y - r + dy, r * 2, r * 2));
    }
    for (let i = 0; i < 9000; i++) {
      c.fillStyle = `rgba(255,255,255,${0.2 + rnd() * 0.6})`;
      const s = 0.6 + rnd() * 1.8;
      c.fillRect(rnd() * N, rnd() * N, s, s);
    }
  });
  const runs = layer((c) => {
    c.lineCap = 'round';
    for (let i = 0; i < 260; i++) {
      let x = rnd() * N, y = rnd() * N;
      const len = 40 + rnd() * 340, w = 1.2 + rnd() * 3.5;
      const a = 0.25 + rnd() * 0.55;
      c.strokeStyle = `rgba(255,255,255,${a * 0.6})`;
      c.lineWidth = w;
      c.beginPath();
      wrap(c, (dx, dy) => c.moveTo(x + dx, y + dy));
      const pts: [number, number][] = [];
      for (let t = 0; t < len; t += 6) {
        x += (rnd() - 0.5) * 2.2;
        y += 6;
        pts.push([x, y]);
      }
      wrap(c, (dx, dy) => {
        c.moveTo(pts[0][0] + dx, pts[0][1] - 6 + dy);
        for (const [px, py] of pts) c.lineTo(px + dx, py + dy);
      });
      c.stroke();
      // Dried bead with a darker rim at the end of the run.
      c.fillStyle = `rgba(255,255,255,${a * 0.3})`;
      wrap(c, (dx, dy) => {
        c.beginPath();
        c.ellipse(x + dx, y + dy, w * 0.9, w * 1.2, 0, 0, Math.PI * 2);
        c.fill();
      });
    }
  });
  const hands = layer((c) => {
    for (let i = 0; i < 70; i++) {
      const x = rnd() * N, y = rnd() * N;
      const s = 0.6 + rnd() * 0.8;
      // A palm smear and four finger pads, faint, with whorl rings on some pads.
      const blob = (bx: number, by: number, rx: number, ry: number, a: number) => {
        const gr = c.createRadialGradient(bx, by, 0, bx, by, Math.max(rx, ry));
        gr.addColorStop(0, `rgba(255,255,255,${a})`);
        gr.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = gr;
        wrap(c, (dx, dy) => {
          c.beginPath();
          c.ellipse(bx + dx, by + dy, rx, ry, 0, 0, Math.PI * 2);
          c.fill();
        });
      };
      if (rnd() < 0.6) blob(x, y, 34 * s, 42 * s, 0.22);
      for (let f = 0; f < 4; f++) {
        const fx = x + (f - 1.5) * 15 * s, fy = y - (48 + (f === 1 || f === 2 ? 10 : 0)) * s;
        blob(fx, fy, 6 * s, 8 * s, 0.45);
        if (rnd() < 0.5) {
          c.strokeStyle = 'rgba(255,255,255,0.25)';
          c.lineWidth = 0.6;
          for (let r = 1.5; r < 6 * s; r += 1.3) wrap(c, (dx, dy) => {
            c.beginPath();
            c.ellipse(fx + dx, fy + dy, r, r * 1.3, 0, 0, Math.PI * 2);
            c.stroke();
          });
        }
      }
    }
    // Wiped arcs (cleaning cloth marks).
    for (let i = 0; i < 26; i++) {
      const x = rnd() * N, y = rnd() * N, r = 60 + rnd() * 160;
      c.strokeStyle = `rgba(255,255,255,${0.06 + rnd() * 0.08})`;
      c.lineWidth = 14 + rnd() * 30;
      const a0 = rnd() * Math.PI * 2;
      wrap(c, (dx, dy) => {
        c.beginPath();
        c.arc(x + dx, y + dy, r, a0, a0 + 1 + rnd() * 1.5);
        c.stroke();
      });
    }
  });
  const scratch = layer((c) => {
    c.lineWidth = 0.7;
    for (let i = 0; i < 420; i++) {
      const x = rnd() * N, y = rnd() * N, l = 8 + rnd() * 120, an = rnd() * Math.PI;
      c.strokeStyle = `rgba(255,255,255,${0.25 + rnd() * 0.5})`;
      wrap(c, (dx, dy) => {
        c.beginPath();
        c.moveTo(x + dx, y + dy);
        c.lineTo(x + dx + Math.cos(an) * l, y + dy + Math.sin(an) * l);
        c.stroke();
      });
    }
  });
  const img = g.createImageData(N, N);
  for (let i = 0; i < N * N * 4; i += 4) {
    img.data[i] = dust[i];
    img.data[i + 1] = runs[i];
    img.data[i + 2] = hands[i];
    img.data[i + 3] = 255 - scratch[i] * 0.8; // canvas premultiplies alpha: keep it opaque-ish
  }
  g.putImageData(img, 0, 0);
}

function glassGrime(): THREE.Texture {
  if (grimeTex) return grimeTex;
  const N = 1024;
  const cv = document.createElement('canvas');
  cv.width = cv.height = N;
  const g = cv.getContext('2d')!;
  g.fillStyle = '#000';
  g.fillRect(0, 0, N, N);
  const t = new THREE_MAT.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE_MAT.RepeatWrapping;
  t.colorSpace = THREE_MAT.NoColorSpace;
  t.anisotropy = 4;
  t.generateMipmaps = true;
  t.premultiplyAlpha = false;
  grimeTex = t;
  afterStart(() => {
    paintGrime(g, N);
    t.needsUpdate = true;
  });
  return t;
}

/**
 * Real glass for street furniture and canopies: reflections at full strength (premultiplied
 * blending: only the transmitted part is see-through), a slight float-glass waviness that
 * wobbles the reflection, a green edge tint at grazing angles, and a painted grime map
 * (dust film, dried rain runs, hand smears, fine scratches) that scatters light and blurs the
 * reflection where it lies. Lower panes collect splash dirt.
 */
export function glass(opts: { tint?: number; base?: number; dirt?: number; key?: string } = {}) {
  const tint = opts.tint ?? 0x4f605c;
  const base = opts.base ?? 0.03;
  const dirt = opts.dirt ?? 0.4; // light film: heavier read as bird droppings
  const m = new THREE_MAT.MeshStandardMaterial({ color: tint, roughness: 0.03, metalness: 0, envMapIntensity: 1.25, transparent: true, opacity: 1, depthWrite: false });
  m.premultipliedAlpha = true;
  const grime = glassGrime();
  m.onBeforeCompile = (s) => {
    s.uniforms.tGlassGrime = { value: grime };
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vGwP;\nvarying vec3 vGwN;')
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        {
          vec4 wp = vec4(transformed, 1.0);
          vec3 wn = objectNormal;
          #ifdef USE_INSTANCING
            wp = instanceMatrix * wp;
            wn = mat3(instanceMatrix) * wn;
          #endif
          vGwP = (modelMatrix * wp).xyz;
          vGwN = normalize(mat3(modelMatrix) * wn);
        }`,
      );
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vGwP;\nvarying vec3 vGwN;\nuniform sampler2D tGlassGrime;\n${NOISE}`)
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float gD = ${dirt.toFixed(3)};
        // Planar projection on the pane: horizontal axis along the pane, vertical = world up.
        vec2 gUv = (abs(vGwN.x) > abs(vGwN.z) ? vec2(vGwP.z, vGwP.y) : vec2(vGwP.x, vGwP.y)) * 0.5;
        vec4 gG = texture2D(tGlassGrime, gUv);
        vec4 gG2 = texture2D(tGlassGrime, gUv * 0.37 + 0.31);
        float gScr = 1.0 - gG.a;
        float gReg = kwN(vGwP * 0.6); // how long since this pane was cleaned
        float gBand = (1.0 - smoothstep(0.05, 0.4 + 0.25 * kwN(vGwP * 1.3), vGwP.y)) * gD;
        float gDust = (gG.r * 0.6 + gG2.r * 0.4) * (0.35 + 0.9 * gReg) * gD;
        float gRun = gG.g * smoothstep(0.45, 0.85, gReg) * gD * 0.6;
        float gHand = gG2.b * smoothstep(0.7, 1.0, vGwP.y) * (1.0 - smoothstep(1.7, 2.0, vGwP.y)) * gD;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.41, 0.38), clamp(gDust * 0.5 + gRun * 0.6 + gHand * 0.5 + gBand * 0.6, 0.0, 1.0));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.36, 0.33, 0.29), gBand * 0.5);`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        // Float-glass waviness and the relief of runs and smears tilt the reflection a little.
        {
          vec3 gw = vec3(kwN(vGwP * vec3(1.7, 0.45, 1.7)) - 0.5, kwN(vGwP * vec3(0.45, 1.7, 0.45) + 3.1) - 0.5, 0.0);
          normal = normalize(normal + (gw.x * 0.018 + (gRun + gHand) * 0.05) * normalize(cross(normal, vec3(0.0, 1.0, 0.0)) + 1e-4) + gw.y * 0.018 * vec3(0.0, 1.0, 0.0));
        }`,
      )
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + gDust * 0.1 + gRun * 0.2 + gHand * 0.3 + gBand * 0.45 + gScr * 0.04, 0.0, 1.0);')
      .replace(
        '#include <opaque_fragment>',
        `{
          vec3 gV = normalize(vViewPosition);
          float gF = pow(1.0 - clamp(abs(dot(normalize(normal), gV)), 0.0, 1.0), 5.0);
          // Seen through: the tint, the grime scattering light; reflected: at full strength.
          float gA = clamp(${base.toFixed(3)} + 0.2 * gF + gDust * 0.05 + gRun * 0.1 + gHand * 0.06 + gBand * 0.3 + gScr * 0.03, 0.0, 0.95);
          vec3 gDiff = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
          // The environment map is sky only: on a flat pane it reads as an even milky veil. Mask
          // it with a cheap street probe: ground below the horizon, a jagged skyline of dark
          // facades with window rows above it, sky only above the roofs.
          vec3 gRd = normalize(vGwP - ktaCam);
          vec3 gRr = reflect(gRd, normalize(vGwN));
          float gAz = atan(gRr.x, gRr.z);
          float gSky = 0.08 + 0.26 * kwN(vec3(gAz * 7.0, 1.0, 0.0)) + 0.12 * step(0.68, kwN(vec3(gAz * 23.0, 4.0, 0.0)));
          vec2 gWg = vec2(gAz * 46.0, gRr.y * 70.0);
          float gWin = step(0.3, fract(gWg.x)) * step(0.4, fract(gWg.y)) * (0.4 + 0.6 * kwN(vec3(floor(gWg), 2.0)));
          float gMask = gRr.y < 0.0 ? 0.1 + 0.05 * kwN(vGwP * 2.0) : (gRr.y < gSky ? 0.14 + 0.22 * gWin : 1.0);
          gMask = mix(gMask, 0.45, clamp(roughnessFactor * 2.5, 0.0, 1.0)); // grime blurs it
          vec3 gSpec = reflectedLight.directSpecular + reflectedLight.indirectSpecular * gMask;
          // Edge tint: the pane's iron content shows green where the path through it is long.
          gSpec *= mix(vec3(1.0), vec3(0.82, 0.95, 0.9), gF);
          gl_FragColor = vec4(gDiff * gA + gSpec + totalEmissiveRadiance * gA, gA);
        }`,
      )
      .replace('#include <premultiplied_alpha_fragment>', '');
  };
  m.customProgramCacheKey = () => `glass2-${opts.key ?? 'g'}-${tint}-${base}-${dirt}`;
  return m;
}
