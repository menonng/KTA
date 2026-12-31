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
  // How bright the row of lamps is where a mirrored ray meets it, 'across' and 'along' in metres: fittings
  // of different age with gaps between them, run together the further the ray has spread ('soft' 0..1).
  float stRowAt(float across, float along, float soft) {
    float row = floor(across / 2.4 + 0.5), g = along / 2.4, i = floor(g), f = fract(g);
    float a = mix(stLamp(row, i), stLamp(row, i + 1.0), smoothstep(0.3, 0.7, f));
    float gap = smoothstep(0.0, 0.16 + 0.3 * soft, abs(f - 0.5));
    return a * mix(gap, 0.75, soft);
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
  /** Walls: base roughness of the finish (enamel 0.2). Floors: roughness where nobody walks (polished stone 0.13). */
  rough?: number;
  /** Floors: how much of the ceiling lights the finish mirrors (polished stone 1, setts near 0). */
  sheen?: number;
  /** How unevenly the hall's lamps light this finish (1; 0 = even light). */
  pool?: number;
  /** Shade difference between slabs or tiles, on top of the texture's own (floors 1, walls 0). */
  slab?: number;
  /** Slabs or tiles across and along the texture (4 x 4). */
  cells?: [number, number];
  /** The material's normal map is a relief map (render/stationtiles.ts): normal in x and y, added roughness in blue. */
  relief?: boolean;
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
  // (numbers go in as uniforms: every finish of a kind shares one program)
  const uStA = { value: new THREE.Vector4(o.vm ?? 3.2, o.rough ?? (kind === 'floor' ? 0.13 : 0.2), o.sheen ?? 1, o.slab ?? (kind === 'floor' ? 1 : 0)) };
  const uStB = { value: new THREE.Vector4(o.pool ?? poolNow, o.cells?.[0] ?? 4, o.cells?.[1] ?? 4, 0) };
  m.onBeforeCompile = (s) => {
    s.uniforms.uStA = uStA;
    s.uniforms.uStB = uStB;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 aRef;\nvarying vec4 vRef;\nvarying vec3 vStP;\nvarying vec3 vStN;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvRef = aRef;\nvStP = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvStN = normalize(mat3(modelMatrix) * objectNormal);');
    const floor = /* glsl */ `
      // foot traffic dulls the polish in broad lanes; each slab took the polish a little differently
      float stBig = stN(vStP.xz * 0.21) * 0.62 + stN(vStP.xz * 0.83 + 17.0) * 0.38;
      float stDull = smoothstep(0.38, 0.72, stBig);
      float stTile = stH(floor(vMapUv * uStB.yz + 0.001));
      float stFine = stN(vStP.xz * 11.0);
      diffuseColor.rgb *= (1.0 - 0.1 * stDull) * (1.0 + 0.09 * uStA.w * (stTile - 0.5)) * (0.97 + 0.06 * stFine);
      // faint grey film of trodden dust in the lanes
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.333))) * 0.93, 0.25 * stDull);
      float stRough = clamp(mix(uStA.y, uStA.y + 0.33, stDull) + (stTile - 0.5) * 0.1 * uStA.w + (stFine - 0.5) * 0.06, 0.06, 1.0);
      {
        float stAlong = dot(vStP.xz, vec2(-vRef.z, vRef.y));
        // no lamps overhead (a stair, a shaft): only what spills in
        float stL = vRef.w > 0.5 ? stLit(vRef.x, stAlong, vRef.w, uStB.x, vStP.xz) : mix(1.0, 0.55, uStB.x);
        diffuseColor.rgb *= stL;
      }
    `;
    const wall = /* glsl */ `
      float stV = vMapUv.y * uStA.x; // metres above the floor (walls with a reference only)
      float stHas = step(0.5, vRef.w);
      float stRun = stN(vec2(vMapUv.x * 46.0, vMapUv.y * 1.3));
      float stBlot = stN(vMapUv * vec2(5.0, 4.0) + 3.0);
      // dust washed down the panels, scuffs along the dado, dirt where the mop stops
      float stDirt = 0.1 * smoothstep(0.45, 0.9, stRun) * smoothstep(0.2, 0.75, stBlot);
      stDirt += stHas * 0.22 * smoothstep(0.32, 0.0, stV) * (0.5 + 0.5 * stBlot);
      stDirt += stHas * 0.1 * smoothstep(0.16, 0.0, abs(stV - 0.55)) * smoothstep(0.4, 0.8, stN(vec2(vMapUv.x * 9.0, 2.0)));
      diffuseColor.rgb *= 1.0 - stDirt;
      // no two pieces of a wall are the same shade, however often the texture comes round
      diffuseColor.rgb *= 1.0 + 0.05 * uStA.w * (stH(floor(vMapUv * uStB.yz + 0.001)) - 0.5);
      // contact shade at the floor and under the ceiling
      float stTop = max(0.0, vRef.w - stV);
      diffuseColor.rgb *= mix(1.0, mix(0.74, 1.0, smoothstep(0.0, 0.5, stV)) * mix(0.8, 1.0, smoothstep(0.0, 0.6, stTop)), stHas);
      float stRough = clamp(uStA.y + 0.5 * stDirt * 4.0 + (stBlot - 0.5) * 0.1, 0.1, 1.0);
      {
        float stAlong = dot(vStP.xz, vec2(-vRef.z, vRef.y));
        float stL = vRef.w > 0.5 ? stLit(vRef.x, stAlong, max(stTop, 0.0) + 0.35, uStB.x, vStP.xz) : mix(1.0, 0.55, uStB.x);
        diffuseColor.rgb *= stL;
      }
    `;
    const reflFloor = /* glsl */ `
      {
        vec3 stV3 = normalize(ktaCam - vStP);
        if (vRef.w > 0.5 && stV3.y > 0.002) {
          float t = vRef.w / stV3.y;
          // No floor is one flat mirror: every slab lies a shade out of level, so the image of a
          // light line steps sideways at each joint, and the polish itself is faintly wavy. The
          // stone scatters as well as mirrors, so the line arrives as a soft streak, never an edge.
          vec2 stSl = floor(vMapUv * uStB.yz + 0.001);
          float stTilt = (stH(stSl + 7.3) - 0.5) * 0.02 + (stN(vStP.xz * 0.47 + 5.0) - 0.5) * 0.03 + (stN(vStP.xz * 1.9) - 0.5) * 0.016 + (stN(vStP.xz * 9.0) - 0.5) * 0.006;
          float hit = vRef.x - t * dot(stV3.xz, vRef.yz) + t * stTilt;
          vec2 stJ = abs(fract(vMapUv * uStB.yz) - 0.5);
          float stJoint = smoothstep(0.5, 0.485, max(stJ.x, stJ.y));
          stRough = max(stRough, 0.2) + 0.1 * stH(stSl + 3.1);
          float fres = (0.04 + 0.96 * pow(1.0 - stV3.y, 5.0)) * 0.55 * stJoint;
          // a ray that travels far has left the hall's lit stretch: fade the sheen out
          float reach = 1.0 - smoothstep(40.0, 110.0, t);
          // (the trodden lanes and the fittings' own ages break the image up: no two streaks alike)
          float stRow = stRowAt(hit, dot(vStP.xz, vec2(-vRef.z, vRef.y)) - t * dot(stV3.xz, vec2(-vRef.z, vRef.y)), clamp(stRough * t * 0.12, 0.0, 1.0));
          totalEmissiveRadiance += ${LINE_L} * stLine(hit, t, stRough) * stRow * fres * reach * 0.52 * uStA.z * (1.0 - 0.7 * stDull) * (0.55 + 0.6 * stN(vStP.xz * 0.36 + 31.0));
        }
      }
    `;
    const reflWall = /* glsl */ `
      {
        vec3 stV3 = normalize(ktaCam - vStP);
        ${o.relief ? '// each tile throws the light its own way\n        vec3 stNn = inverseTransformDirection(normal, viewMatrix);' : 'vec3 stNn = normalize(vStN) * (gl_FrontFacing ? 1.0 : -1.0);'}
        vec3 stR = reflect(-stV3, stNn);
        float stUp = max(0.0, vRef.w - vMapUv.y * uStA.x);
        if (vRef.w > 0.5 && stR.y > 0.01 && stUp > 0.0) {
          float t = stUp / stR.y;
          float hit = vRef.x + t * dot(stR.xz, vRef.yz);
          float nv = clamp(dot(stV3, stNn), 0.0, 1.0);
          // a dull face scatters the lamps it would mirror at a glancing look, and smears their edge
          float fres = 0.05 + 0.95 * pow(1.0 - nv, 5.0) * smoothstep(0.62, 0.2, stRough);
          float reach = 1.0 - smoothstep(30.0, 80.0, t);
          totalEmissiveRadiance += ${LINE_L} * stLine(hit, t + 2.0 * (1.0 - nv), stRough) * fres * reach * 0.8;
        }
      }
    `;
    if (o.relief) {
      s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', /* glsl */ `
        vec3 mapN;
        mapN.xy = (stPk.xy - 0.502) * 2.0 * normalScale;
        mapN.z = sqrt(max(0.02, 1.0 - dot(mapN.xy, mapN.xy)));
        normal = normalize(tbn * mapN);
      `);
    }
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec4 uStA;\nuniform vec4 uStB;\n' + COMMON + LIGHT)
      .replace('#include <map_fragment>', '#include <map_fragment>\n' + (kind === 'floor' ? floor : wall))
      .replace('#include <roughnessmap_fragment>', o.relief
        ? 'vec4 stPk = texture2D(normalMap, vNormalMapUv);\nstRough = clamp(stRough + (stPk.b - 0.502) * 2.0, 0.06, 1.0);\nfloat roughnessFactor = stRough;'
        : '#include <roughnessmap_fragment>\nroughnessFactor = stRough;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + (kind === 'floor' ? reflFloor : reflWall));
  };
  m.customProgramCacheKey = () => `station-${kind}-${o.relief ? 'r' : 'p'}`;
  return m;
}

/** Lamps of a ceiling (sim/stationlooks.ts CeilSpec): the trays' relief, and the fittings drawn in the shader. */
export interface CeilOpts { pu: number; pv: number; lamp?: [number, number, number, number]; frame?: string; rough: number; gloss?: number }
/**
 * A ceiling: trays from a relief map, and the lamp rows every 2.4 m (where stationSurface mirrors
 * them) drawn from the uv in metres, so a fitting has a clean edge however small the texture is.
 * One program for every ceiling.
 */
export function stationCeiling<M extends THREE.MeshStandardMaterial>(m: M, o: CeilOpts): M {
  const uCeM = { value: new THREE.Vector4(o.pu, o.pv, o.rough, o.gloss ?? 0) };
  const uCeL = { value: new THREE.Vector4(...(o.lamp ?? [0, 0, 1, 0])) };
  const uCeF = { value: new THREE.Color(o.frame ?? '#888888') };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uCeM, uCeL, uCeF });
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec4 uCeM;\nuniform vec4 uCeL;\nuniform vec3 uCeF;')
      .replace('#include <map_fragment>', /* glsl */ `#include <map_fragment>
        vec2 ceP = vMapUv * uCeM.xy;
        // from the lamp row's middle, and from the middle of the nearest fitting along it
        vec2 ceD = vec2(abs(fract(ceP.x / 2.4) - 0.5) * 2.4, abs(fract(ceP.y / uCeL.z + 0.5) - 0.5) * uCeL.z);
        vec2 ceW = max(fwidth(ceP), vec2(0.001));
        float ceEnd = uCeL.y >= uCeL.z - 0.01 ? 1.0 : 0.0;
        vec2 ceHalf = uCeL.xy * 0.5;
        float ceOn = step(0.001, uCeL.w);
        // the diffuser, and the painted rim round it
        vec2 ceIn = 1.0 - smoothstep(ceHalf - 0.5 * ceW, ceHalf + 0.5 * ceW, ceD);
        vec2 ceRim = 1.0 - smoothstep(ceHalf + 0.035 - 0.5 * ceW, ceHalf + 0.035 + 0.5 * ceW, ceD);
        float ceLamp = ceIn.x * max(ceIn.y, ceEnd) * ceOn, ceFit = ceRim.x * max(ceRim.y, ceEnd) * ceOn;
        diffuseColor.rgb = mix(diffuseColor.rgb, uCeF, ceFit);
        // each fitting has aged its own way
        float ceAge = fract(sin(dot(vec2(floor(ceP.x / 2.4), floor(ceP.y / uCeL.z + 0.5)), vec2(12.99, 78.23))) * 43758.5);
      `)
      .replace('#include <roughnessmap_fragment>', 'vec4 cePk = texture2D(normalMap, vNormalMapUv);\nfloat roughnessFactor = clamp(uCeM.z + (cePk.b - 0.502) * 2.0, 0.06, 1.0);')
      .replace('#include <normal_fragment_maps>', /* glsl */ `
        vec3 mapN;
        mapN.xy = (cePk.xy - 0.502) * 2.0 * normalScale * (1.0 - ceFit);
        mapN.z = sqrt(max(0.02, 1.0 - dot(mapN.xy, mapN.xy)));
        normal = normalize(tbn * mapN);
      `)
      .replace('#include <emissivemap_fragment>', /* glsl */ `
        // tubes behind the diffuser: brighter along its middle; beside it the tray catches the spill
        float ceTube = 0.82 + 0.18 * cos(clamp(ceD.x / max(ceHalf.x, 0.01), 0.0, 1.0) * 3.14159);
        float ceSpill = ceOn * (exp(-max(ceD.x - ceHalf.x, 0.0) * 5.0) * 0.18 + exp(-max(ceD.x - ceHalf.x, 0.0) * 1.1) * 0.3);
        totalEmissiveRadiance = vec3(1.0, 0.98, 0.94) * uCeL.w * ceLamp * ceTube * mix(0.82, 1.08, ceAge)
          + totalEmissiveRadiance * diffuseColor.rgb + diffuseColor.rgb * ceSpill * (1.0 - ceFit);
        if (uCeM.w > 0.0) {
          // brushed sheet over tubes along its foot: they smear up the shoulder, each sheet a little its own way,
          // and pale streaks lie across the crown
          float cePan = fract(sin(floor(ceP.y / 0.3) * 91.7) * 43758.5), ceHair = fract(sin(floor(ceP.y * 90.0) * 12.99) * 43758.5);
          float ceUp = exp(-ceP.x * 3.0) * 2.6 + exp(-abs(ceP.x - 0.95 - 0.12 * cePan) * 9.0) * (0.25 + 1.3 * cePan * cePan) + 0.05 + 0.5 * cePan * cePan * smoothstep(1.2, 2.6, ceP.x);
          totalEmissiveRadiance += uCeM.w * mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.42))), 0.08 + 0.3 * cePan) * ceUp * (0.86 + 0.28 * ceHair);
        }
      `);
  };
  m.customProgramCacheKey = () => 'station-ceil';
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
