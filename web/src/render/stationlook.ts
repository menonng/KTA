// Station finishes: what makes a polished hall read as one — the ceiling light lines mirrored in
// the granite floor and the enamel wall panels, wear where people walk, grime where nobody cleans,
// and contact shade where walls and columns meet the floor.
//
// The reflection is analytic, not a render pass: every floor and wall vertex carries aRef =
// (distance across the light lines in metres, the across axis in world x / z, clear height). The
// lines sit every 2.4 m across (stationCeiling uv), so the reflected ray's hit point on the
// ceiling tells how far it lands from the nearest line. Rough or far surfaces smear the line into
// an even sheen (the lines cover 7.8 % of the ceiling).

import * as THREE from 'three';

const COMMON = /* glsl */ `
  varying vec4 vRef;
  varying vec3 vStP;
  varying vec3 vStN;
  float stH(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float stN(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(stH(i), stH(i + vec2(1.0, 0.0)), f.x), mix(stH(i + vec2(0.0, 1.0)), stH(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  // Light line seen by a ray that lands 'hit' metres across the lines after 't' metres of travel.
  float stLine(float hit, float t, float rough) {
    float d = abs(fract(hit / 2.4 + 0.5) - 0.5) * 2.4;
    float w = 0.094 + 0.015 + rough * (0.07 + 0.09 * t);
    float sharp = smoothstep(w, w * 0.35, d) * min(1.0, 0.16 / w);
    return max(sharp, 0.078 * smoothstep(0.25, 1.1, w));
  }
`;

// Light and shade. A hall is not evenly lit: the lamps stand in rows 2.4 m apart, each fitting
// has aged differently and one in a dozen is out, the light thins between the rows and towards
// the corners, and whole stretches are dimmer than others. stLit is the share of the full light
// that reaches a point 'across' metres across the rows, 'along' them, 'up' metres under them;
// 'pool' is how strongly this hall shows it (0 = even light).
const LIGHT = /* glsl */ `
  float stLamp(float row, float i) {
    float a = stH(vec2(row * 1.37 + 3.1, i * 0.73 + 1.9));
    // one fitting in a dozen is out: its neighbours still light the floor under it
    return (0.76 + 0.44 * a) * mix(0.4, 1.0, step(0.085, stH(vec2(i * 1.91 + 5.3, row * 0.61 + 9.7))));
  }
  float stLit(float across, float along, float up, float pool, vec2 wp) {
    vec2 g = vec2(across, along) / 2.4;
    vec2 i = floor(g), f = fract(g);
    f = f * f * (3.0 - 2.0 * f);
    float lamp = mix(mix(stLamp(i.x, i.y), stLamp(i.x + 1.0, i.y), f.x), mix(stLamp(i.x, i.y + 1.0), stLamp(i.x + 1.0, i.y + 1.0), f.x), f.y);
    float d = abs(fract(across / 2.4 + 0.5) - 0.5) * 2.4;
    float h2 = max(up, 0.6) * max(up, 0.6);
    float fall = h2 / (h2 + d * d * 3.2);
    float zone = 0.72 + 0.5 * stN(wp * 0.057 + 11.0);
    return mix(1.0, max(lamp * mix(0.58, 1.0, fall) * zone * 1.3, 0.32), pool);
  }
`;

/** Light of the ceiling lines as the finishes mirror it (station.ts ceil emissive, toned). */
const LINE_L = 'vec3(2.1, 2.06, 1.96)';

export interface SurfaceOpts {
  /** Walls: metres of height per unit of the map's v (3.2 for the panel textures; the photo's size otherwise). */
  vm?: number;
  /** Walls: paint a polished stone dado up to 0.9 m and a band of the line's colour above it. */
  dado?: string;
  band?: string;
  /** Walls: base roughness of the finish (enamel 0.2). Floors: roughness where nobody walks (polished stone 0.13). */
  rough?: number;
  /** Floors: how much of the ceiling lights the finish mirrors (polished stone 1, setts near 0). */
  sheen?: number;
  /** How unevenly the hall's lamps light this finish (1; 0 = even light). */
  pool?: number;
  /** Floors: shade difference between 60 cm slabs (1; 0 for finishes whose photo has its own joints). */
  slab?: number;
}

let poolNow = 1;
/** Finishes made inside `make` take this unevenness of light unless they name their own
 * (a hall under continuous light lines is evener than one under a bare slab with hanging tubes). */
export function withPool<T>(pool: number, make: () => T): T {
  const was = poolNow;
  poolNow = pool;
  try {
    return make();
  } finally {
    poolNow = was;
  }
}

export function stationSurface<M extends THREE.MeshStandardMaterial>(m: M, kind: 'floor' | 'wall', o: SurfaceOpts = {}): M {
  const f = (v: number) => v.toFixed(4);
  const vec = (hex: string) => {
    const c = new THREE.Color(hex);
    return `vec3(${f(c.r)}, ${f(c.g)}, ${f(c.b)})`;
  };
  const VM = f(o.vm ?? 3.2), ROUGH = f(o.rough ?? 0.2);
  const FR = f(o.rough ?? 0.13), SHEEN = f(o.sheen ?? 1), SLAB = f(o.slab ?? 1), POOL = f(o.pool ?? poolNow);
  const dado = o.dado && o.band ? /* glsl */ `
      float stD = stHas * (1.0 - smoothstep(0.88, 0.9, stV));
      diffuseColor.rgb = mix(diffuseColor.rgb, ${vec(o.dado)} * (0.86 + 0.28 * stN(vStP.xz * 23.0 + vStP.y * 31.0)), stD);
      float stBd = stHas * smoothstep(0.9, 0.905, stV) * (1.0 - smoothstep(0.975, 0.98, stV));
      diffuseColor.rgb = mix(diffuseColor.rgb, ${vec(o.band)}, stBd);
      float stPolish = max(stD, stBd);
  ` : 'float stPolish = 0.0;';
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 aRef;\nvarying vec4 vRef;\nvarying vec3 vStP;\nvarying vec3 vStN;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvRef = aRef;\nvStP = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvStN = normalize(mat3(modelMatrix) * objectNormal);');
    const floor = /* glsl */ `
      // foot traffic dulls the polish in broad lanes; each slab took the polish a little differently
      float stBig = stN(vStP.xz * 0.21) * 0.62 + stN(vStP.xz * 0.83 + 17.0) * 0.38;
      float stDull = smoothstep(0.38, 0.72, stBig);
      float stTile = stH(floor(vMapUv * 4.0 + 0.001));
      float stFine = stN(vStP.xz * 11.0);
      diffuseColor.rgb *= (1.0 - 0.1 * stDull) * (1.0 + 0.09 * ${SLAB} * (stTile - 0.5)) * (0.97 + 0.06 * stFine);
      // faint grey film of trodden dust in the lanes
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.333))) * 0.93, 0.25 * stDull);
      float stRough = clamp(mix(${FR}, ${FR} + 0.33, stDull) + (stTile - 0.5) * 0.1 * ${SLAB} + (stFine - 0.5) * 0.06, 0.06, 1.0);
      {
        float stAlong = dot(vStP.xz, vec2(-vRef.z, vRef.y));
        // no lamps overhead (a stair, a shaft): only what spills in
        float stL = vRef.w > 0.5 ? stLit(vRef.x, stAlong, vRef.w, ${POOL}, vStP.xz) : mix(1.0, 0.55, ${POOL});
        diffuseColor.rgb *= stL;
      }
    `;
    const wall = /* glsl */ `
      float stV = vMapUv.y * ${VM}; // metres above the floor (walls with a reference only)
      float stHas = step(0.5, vRef.w);
      ${dado}
      float stRun = stN(vec2(vMapUv.x * 46.0, vMapUv.y * 1.3));
      float stBlot = stN(vMapUv * vec2(5.0, 4.0) + 3.0);
      // dust washed down the panels, scuffs along the dado, dirt where the mop stops
      float stDirt = 0.1 * smoothstep(0.45, 0.9, stRun) * smoothstep(0.2, 0.75, stBlot);
      stDirt += stHas * 0.22 * smoothstep(0.32, 0.0, stV) * (0.5 + 0.5 * stBlot);
      stDirt += stHas * 0.1 * smoothstep(0.16, 0.0, abs(stV - 0.55)) * smoothstep(0.4, 0.8, stN(vec2(vMapUv.x * 9.0, 2.0)));
      diffuseColor.rgb *= 1.0 - stDirt;
      // contact shade at the floor and under the ceiling
      float stTop = max(0.0, vRef.w - stV);
      diffuseColor.rgb *= mix(1.0, mix(0.74, 1.0, smoothstep(0.0, 0.5, stV)) * mix(0.8, 1.0, smoothstep(0.0, 0.6, stTop)), stHas);
      float stRough = clamp(mix(${ROUGH}, 0.22, stPolish) + 0.5 * stDirt * 4.0 + (stBlot - 0.5) * 0.1, 0.1, 1.0);
      {
        float stAlong = dot(vStP.xz, vec2(-vRef.z, vRef.y));
        float stL = vRef.w > 0.5 ? stLit(vRef.x, stAlong, max(stTop, 0.0) + 0.35, ${POOL}, vStP.xz) : mix(1.0, 0.55, ${POOL});
        diffuseColor.rgb *= stL;
      }
    `;
    const reflFloor = /* glsl */ `
      {
        vec3 stV3 = normalize(cameraPosition - vStP);
        if (vRef.w > 0.5 && stV3.y > 0.002) {
          float t = vRef.w / stV3.y;
          // No floor is one flat mirror: every slab lies a shade out of level, so the image of a
          // light line steps sideways at each joint, and the polish itself is faintly wavy. The
          // stone scatters as well as mirrors, so the line arrives as a soft streak, never an edge.
          vec2 stSl = floor(vMapUv * 4.0 + 0.001);
          float stTilt = (stH(stSl + 7.3) - 0.5) * 0.02 + (stN(vStP.xz * 1.9) - 0.5) * 0.016 + (stN(vStP.xz * 9.0) - 0.5) * 0.006;
          float hit = vRef.x - t * dot(stV3.xz, vRef.yz) + t * stTilt;
          vec2 stJ = abs(fract(vMapUv * 4.0) - 0.5);
          float stJoint = smoothstep(0.5, 0.485, max(stJ.x, stJ.y));
          stRough = max(stRough, 0.2) + 0.1 * stH(stSl + 3.1);
          float fres = (0.04 + 0.96 * pow(1.0 - stV3.y, 5.0)) * 0.55 * stJoint;
          // a ray that travels far has left the hall's lit stretch: fade the sheen out
          float reach = 1.0 - smoothstep(40.0, 110.0, t);
          totalEmissiveRadiance += ${LINE_L} * stLine(hit, t, stRough) * fres * reach * 0.75 * ${SHEEN} * (1.0 - 0.7 * stDull);
        }
      }
    `;
    const reflWall = /* glsl */ `
      {
        vec3 stV3 = normalize(cameraPosition - vStP);
        vec3 stNn = normalize(vStN) * (gl_FrontFacing ? 1.0 : -1.0);
        vec3 stR = reflect(-stV3, stNn);
        float stUp = max(0.0, vRef.w - vMapUv.y * ${VM});
        if (vRef.w > 0.5 && stR.y > 0.01 && stUp > 0.0) {
          float t = stUp / stR.y;
          float hit = vRef.x + t * dot(stR.xz, vRef.yz);
          float nv = clamp(dot(stV3, stNn), 0.0, 1.0);
          float fres = 0.05 + 0.95 * pow(1.0 - nv, 5.0);
          float reach = 1.0 - smoothstep(30.0, 80.0, t);
          totalEmissiveRadiance += ${LINE_L} * stLine(hit, t, stRough) * fres * reach * 0.8;
        }
      }
    `;
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\n' + COMMON + LIGHT)
      .replace('#include <map_fragment>', '#include <map_fragment>\n' + (kind === 'floor' ? floor : wall))
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = stRough;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + (kind === 'floor' ? reflFloor : reflWall));
  };
  m.customProgramCacheKey = () => `station-${kind}-${VM}-${ROUGH}-${SHEEN}-${SLAB}-${POOL}-${o.dado ?? ''}-${o.band ?? ''}`;
  return m;
}

function alphaTex(w: number, h: number, alpha: (u: number, v: number) => number) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  const img = g.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = 0;
    img.data[i + 3] = Math.round(255 * Math.min(1, Math.max(0, alpha((x + 0.5) / w, 1 - (y + 0.5) / h))));
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.NoColorSpace;
  return t;
}

/** Contact shade laid on the floor along a wall: v = 0 at the wall, fading out by v = 1. */
export function contactStripMaterial() {
  const map = alphaTex(4, 64, (_u, v) => 0.5 * Math.pow(1 - v, 2.2));
  return new THREE.MeshBasicMaterial({ map, color: 0x000000, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
}

/** Contact shade around a square base: the texture spans the base plus `spread` on every side. */
export function contactPadMaterial(base: number, spread: number) {
  const size = base + 2 * spread;
  const map = alphaTex(64, 64, (u, v) => {
    const x = Math.abs(u - 0.5) * size - base / 2, y = Math.abs(v - 0.5) * size - base / 2;
    const d = Math.hypot(Math.max(x, 0), Math.max(y, 0));
    return x < 0 && y < 0 ? 0.5 : 0.5 * Math.pow(Math.max(0, 1 - d / spread), 2.2);
  });
  return new THREE.MeshBasicMaterial({ map, color: 0x000000, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
}
