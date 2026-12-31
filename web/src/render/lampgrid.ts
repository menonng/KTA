// Local lights for every lit surface (night): street lamps and security lights shine on walls,
// people, cars and the ground with distance falloff and facing, instead of a painted pool on
// the road. The lamps around the camera are binned into a grid texture (16 m cells, up to four
// lamps per cell); every standard material samples its cell and adds the lamps there. The grid
// follows the camera, so the cost does not grow with the map.
//
// How it reaches all materials: the lighting chunks of three.js are extended once (before any
// shader is compiled), and the texture is added to the built-in material uniform sets. The grid's
// origin travels in the texture's first texel, so no per-material uniform needs updating.
import * as THREE from 'three';
import { NATURAL_NIGHT, LAMP_COLOUR_GLSL, lampKind } from './nightlook';

const CELL = 16, N = 128; // 128 x 128 cells = 2 km square around the camera
const RANGE = 19; // metres a lamp reaches
const LAMP_GAIN = 6.0; // night strength in the grid header (lampStrength() stays 0..1)
const W = N * 2, H = N * 2 + 1; // 2 x 2 texels per cell, plus the header row
const data = new Float32Array(W * H * 4);
const tex = new THREE.DataTexture(data, W, H, THREE.RGBAFormat, THREE.FloatType);
tex.minFilter = tex.magFilter = THREE.NearestFilter;
tex.generateMipmaps = false;
tex.needsUpdate = true;
// three clones the built-in uniforms per material, textures included, and a clone only uploads
// when it is new: the grid's later changes (re-centring, the night strength) reached the GPU only
// when some new material happened to compile. One shared object for every material instead.
(tex as unknown as { clone: () => THREE.DataTexture }).clone = () => tex;

let lamps: Float32Array = new Float32Array(0); // x, z, height per lamp
let at = [Infinity, Infinity];
let enabled = false;

/** Extend three's lighting chunks. Call once, before the first render. */
export function installLampLighting(on: boolean) {
  enabled = on;
  if (!on) return;
  for (const k of ['standard', 'physical', 'lambert', 'phong', 'toon'] as const) (THREE.ShaderLib[k].uniforms as Record<string, THREE.IUniform>).tKtaLamps = { value: tex };
  if (NATURAL_NIGHT) {
    installNatural();
    return;
  }
  THREE.ShaderChunk.lights_pars_begin += /* glsl */ `
    uniform highp sampler2D tKtaLamps;
    // Lamps of the cell around a world position: diffuse light on a surface facing n, and the
    // strongest lamp's direction and power (for a highlight).
    vec3 ktaLamps(vec3 wp, vec3 n, out vec4 key) {
      key = vec4(0.0);
      vec4 hd = texelFetch(tKtaLamps, ivec2(0, 0), 0);
      if (hd.w <= 0.001 || wp.y < -1.5) return vec3(0.0);
      vec2 g = (wp.xz - hd.xy) / ${CELL.toFixed(1)};
      if (g.x < 0.0 || g.y < 0.0 || g.x >= ${N.toFixed(1)} || g.y >= ${N.toFixed(1)}) return vec3(0.0);
      ivec2 c = ivec2(g) * 2 + ivec2(0, 1);
      vec3 sum = vec3(0.0);
      for (int i = 0; i < 4; i++) {
        vec4 L = texelFetch(tKtaLamps, c + ivec2(i & 1, i >> 1), 0);
        if (L.w <= 0.0) continue;
        vec3 d = vec3(L.x, L.z, L.y) - wp;
        float r2 = dot(d, d);
        float k = clamp(1.0 - r2 / ${(RANGE * RANGE).toFixed(1)}, 0.0, 1.0);
        vec3 l = d * inversesqrt(max(r2, 1e-4));
        // A downward luminaire: little light above the head, a soft cut-off towards the horizon.
        float down = smoothstep(-0.25, 0.35, l.y);
        float e = L.w * k * k * down / (1.0 + r2 * 0.045);
        float ndl = clamp(dot(n, l) * 0.82 + 0.18, 0.0, 1.0);
        sum += e * ndl;
        if (e > key.w) key = vec4(l, e);
      }
      return sum * vec3(1.0, 0.93, 0.8) * hd.w;
    }
  `;
  THREE.ShaderChunk.lights_fragment_end += /* glsl */ `
    {
      mat3 ktaV = transpose(mat3(viewMatrix));
      vec3 ktaWp = ktaLocal(cameraPosition + ktaV * geometryPosition); // (lamps are in the local frame: render/terrain.ts)
      vec3 ktaN = ktaV * geometryNormal;
      vec4 ktaKey;
      vec3 ktaE = ktaLamps(ktaWp, ktaN, ktaKey);
      reflectedLight.directDiffuse += ktaE * BRDF_Lambert(material.diffuseColor);
      #ifdef STANDARD
        // The lamp head mirrored in smooth surfaces (wet asphalt, car paint, glass).
        vec3 ktaH = normalize(ktaKey.xyz + ktaV * geometryViewDir);
        float ktaR = max(material.roughness, 0.08);
        float ktaS = pow(max(dot(ktaN, ktaH), 0.0), 2.0 / (ktaR * ktaR) - 1.0) * (0.25 / (ktaR * ktaR));
        reflectedLight.directSpecular += vec3(1.0, 0.93, 0.8) * ktaKey.w * min(texelFetch(tKtaLamps, ivec2(0, 0), 0).w, 2.3) * min(ktaS, 40.0) * material.specularColor * max(dot(ktaN, ktaKey.xyz), 0.0);
      #endif
    }
  `;
}

/**
 * The natural night's lamp term (높음·최상, render/nightlook.ts): each lamp's own source colour
 * (its kind travels in the power slot, kind * 8 + power), a full cut-off luminaire (nothing at or
 * above the head's height, so walls are lit at the foot and dark above), plain facing (no wrap:
 * a face turned away from the lamp gets none of it) and a falloff close to the inverse square.
 */
function installNatural() {
  THREE.ShaderChunk.lights_pars_begin += /* glsl */ `
    uniform highp sampler2D tKtaLamps;
    ${LAMP_COLOUR_GLSL}
    vec3 ktaLamps(vec3 wp, vec3 n, out vec4 key, out vec3 keyC) {
      key = vec4(0.0);
      keyC = vec3(0.0);
      vec4 hd = texelFetch(tKtaLamps, ivec2(0, 0), 0);
      if (hd.w <= 0.001 || wp.y < -1.5) return vec3(0.0);
      vec2 g = (wp.xz - hd.xy) / ${CELL.toFixed(1)};
      if (g.x < 0.0 || g.y < 0.0 || g.x >= ${N.toFixed(1)} || g.y >= ${N.toFixed(1)}) return vec3(0.0);
      ivec2 c = ivec2(g) * 2 + ivec2(0, 1);
      vec3 sum = vec3(0.0);
      for (int i = 0; i < 4; i++) {
        vec4 L = texelFetch(tKtaLamps, c + ivec2(i & 1, i >> 1), 0);
        if (L.w <= 0.0) continue;
        float kind = floor(L.w / 8.0);
        float P = L.w - kind * 8.0;
        vec3 d = vec3(L.x, L.z, L.y) - wp;
        float r2 = dot(d, d);
        float k = clamp(1.0 - r2 / ${(RANGE * RANGE).toFixed(1)}, 0.0, 1.0);
        vec3 l = d * inversesqrt(max(r2, 1e-4));
        float down = smoothstep(0.02, 0.34, l.y);
        float e = P * k * k * down / (1.0 + r2 * 0.055);
        float ndl = clamp(dot(n, l) * 0.97 + 0.03, 0.0, 1.0);
        vec3 col = ktaLampCol(kind);
        sum += e * ndl * col;
        if (e > key.w) { key = vec4(l, e); keyC = col; }
      }
      return sum * hd.w;
    }
  `;
  THREE.ShaderChunk.lights_fragment_end += /* glsl */ `
    {
      mat3 ktaV = transpose(mat3(viewMatrix));
      vec3 ktaWp = ktaLocal(cameraPosition + ktaV * geometryPosition); // (lamps are in the local frame: render/terrain.ts)
      vec3 ktaN = ktaV * geometryNormal;
      vec4 ktaKey;
      vec3 ktaKC;
      vec3 ktaE = ktaLamps(ktaWp, ktaN, ktaKey, ktaKC);
      reflectedLight.directDiffuse += ktaE * BRDF_Lambert(material.diffuseColor);
      #ifdef STANDARD
        vec3 ktaH = normalize(ktaKey.xyz + ktaV * geometryViewDir);
        float ktaR = max(material.roughness, 0.08);
        float ktaS = pow(max(dot(ktaN, ktaH), 0.0), 2.0 / (ktaR * ktaR) - 1.0) * (0.25 / (ktaR * ktaR));
        reflectedLight.directSpecular += ktaKC * ktaKey.w * min(texelFetch(tKtaLamps, ivec2(0, 0), 0).w, 2.3) * min(ktaS, 40.0) * material.specularColor * max(dot(ktaN, ktaKey.xyz), 0.0);
      #endif
    }
  `;
}

export const lampLighting = () => enabled;
/** Lamp power by height (main road luminaires against security lights), as in the grid. */
const lampPower = (h: number) => (h > 7 ? 2.3 : h > 5 ? 1.25 : 1.0);

/** Current lamp strength (0 by day, 1 at night). */
export const lampStrength = () => (enabled ? data[3] / LAMP_GAIN : 0);

/**
 * The `n` lamps nearest to (x, z) within `range` m, written as x, head height, z, power into
 * `out` (4 floats each; unused slots get power 0). For the volumetric haze round the lamps.
 */
export function nearestLamps(x: number, z: number, n: number, range: number, out: Float32Array) {
  out.fill(0);
  const best: [number, number][] = [];
  const r2 = range * range;
  for (let i = 0; i < lamps.length; i += 3) {
    const dx = lamps[i] - x, dz = lamps[i + 1] - z;
    const d = dx * dx + dz * dz;
    if (d > r2) continue;
    if (best.length < n) best.push([d, i]);
    else {
      let w = 0;
      for (let k = 1; k < n; k++) if (best[k][0] > best[w][0]) w = k;
      if (best[w][0] > d) best[w] = [d, i];
    }
  }
  best.forEach(([, i], k) => out.set([lamps[i], lamps[i + 2], lamps[i + 1], lampPower(lamps[i + 2])], k * 4));
}

/** The map's lamps (x, z, height each). */
export function setLamps(list: Float32Array | number[]) {
  lamps = Float32Array.from(list);
  at = [Infinity, Infinity];
}

/** Keep the grid around the camera and set the strength (0 by day). */
export function updateLampGrid(cx: number, cz: number, night: number) {
  if (!enabled) return;
  // (night: Seoul's LED street lights keep the road and pavement plainly lit, not a dim glow)
  const power = night * LAMP_GAIN;
  if (Math.hypot(cx - at[0], cz - at[1]) < 96) {
    if (data[3] !== power) {
      data[3] = power;
      tex.needsUpdate = true;
    }
    return;
  }
  at = [cx, cz];
  const ox = Math.floor(cx / CELL) * CELL - (N / 2) * CELL, oz = Math.floor(cz / CELL) * CELL - (N / 2) * CELL;
  data.fill(0);
  data[0] = ox;
  data[1] = oz;
  data[3] = power;
  // nearest four per cell: distance of each slot to the cell centre
  const best = new Float32Array(N * N * 4).fill(Infinity);
  const reach = Math.ceil(RANGE / CELL);
  for (let i = 0; i < lamps.length; i += 3) {
    const x = lamps[i], z = lamps[i + 1], h = lamps[i + 2];
    const gx = Math.floor((x - ox) / CELL), gz = Math.floor((z - oz) / CELL);
    if (gx < -reach || gz < -reach || gx >= N + reach || gz >= N + reach) continue;
    const power = lampPower(h);
    for (let j = gz - reach; j <= gz + reach; j++) {
      if (j < 0 || j >= N) continue;
      for (let k = gx - reach; k <= gx + reach; k++) {
        if (k < 0 || k >= N) continue;
        const mx = ox + (k + 0.5) * CELL, mz = oz + (j + 0.5) * CELL;
        const d = Math.hypot(Math.max(Math.abs(x - mx) - CELL / 2, 0), Math.max(Math.abs(z - mz) - CELL / 2, 0));
        if (d > RANGE) continue;
        const dc = Math.hypot(x - mx, z - mz), b = (j * N + k) * 4;
        // insert into the cell's four slots, nearest first
        let slot = -1, worst = -1;
        for (let s = 0; s < 4; s++) {
          if (best[b + s] === Infinity) { slot = s; break; }
          if (worst < 0 || best[b + s] > best[b + worst]) worst = s;
        }
        if (slot < 0) {
          if (best[b + worst] <= dc) continue;
          slot = worst;
        }
        best[b + slot] = dc;
        const t = ((j * 2 + 1 + (slot >> 1)) * W + k * 2 + (slot & 1)) * 4;
        data[t] = x;
        data[t + 1] = z;
        data[t + 2] = h;
        data[t + 3] = NATURAL_NIGHT ? power + 8 * lampKind(x, z, h) : power;
      }
    }
  }
  tex.needsUpdate = true;
}
