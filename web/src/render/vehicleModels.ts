// Street vehicles from real (CC-BY) models, built by tools/asset-pipeline/vehicles:
// one GLB with "<type>-<near|far>-<body|glass|wheels>" meshes and one texture
// atlas per source model. The atlas alpha marks paint (multiplied by the
// per-vehicle instance colour, clear-coated); _MAT = (lamp emission, metal).
// Types without a model keep the procedural builder in cars.ts.
import * as THREE from 'three';
import { ktx2Loader } from './ktx2';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import type { CarLods, CarPart, CarType } from './cars';
import { BUS_ROUTES, CELL, busSignAtlas } from './busRoutes';

/** The bus model is 2.68 m across the body; Korean city buses are 2.49 m wide. */
const BUS_WX = 0.93;
/** Wheel stations of the bus model (z, m): the arches stay unpainted. */
const BUS_AXLES = [2.42, -3.1];

export interface VehicleModels {
  lods: Map<CarType, CarLods>;
  /** Overall size (x, y, z) per type, metres. */
  dims: Map<CarType, [number, number, number]>;
  texBytes: number;
}

const SPIN_VERTEX = (v: string) =>
  v
    .replace('#include <common>', '#include <common>\nattribute vec2 aMat;\nvarying vec2 vMat;\n#ifdef KTA_SPIN\nattribute vec2 aHub;\nattribute float aSpin;\n#endif')
    .replace(
      '#include <beginnormal_vertex>',
      '#include <beginnormal_vertex>\nvMat = aMat;\n#ifdef KTA_SPIN\n{ float c = cos(aSpin), s = sin(aSpin); objectNormal.yz = vec2(objectNormal.y * c - objectNormal.z * s, objectNormal.y * s + objectNormal.z * c); }\n#endif',
    )
    .replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n#ifdef KTA_SPIN\n{ float c = cos(aSpin), s = sin(aSpin); vec2 d = transformed.yz - aHub; transformed.yz = aHub + vec2(d.x * c - d.y * s, d.x * s + d.y * c); }\n#endif',
    );

/**
 * Lettering for the police livery: 경찰 / POLICE in white, read by the sedan body shader in the
 * band along both flanks (alpha only).
 */
let policeTex: THREE.CanvasTexture | null = null;
function policeLetters() {
  if (policeTex) return policeTex;
  const cv = document.createElement('canvas');
  cv.width = 1024;
  cv.height = 160;
  const c = cv.getContext('2d')!;
  c.fillStyle = '#fff';
  c.textBaseline = 'middle';
  c.font = '900 128px "Noto Sans KR", "Malgun Gothic", "Apple SD Gothic Neo", sans-serif';
  c.fillText('경찰', 40, 86);
  c.font = '800 92px "Arial Black", "Helvetica Neue", Arial, sans-serif';
  c.fillText('POLICE', 440, 86);
  policeTex = new THREE.CanvasTexture(cv);
  policeTex.anisotropy = 4;
  return policeTex;
}

/** Sedan flank layout for the police livery (model metres: z forward, y up from the ground). */
const LIV = { z0: -1.75, z1: 1.55, band0: 0.36, band1: 0.66, line0: 0.69, line1: 0.74, txt0: 0.39, txt1: 0.63 };

function bodyMaterial(map: THREE.Texture, night: { value: number }, spin: boolean, rim = 1, bus = false, police = false) {
  const m = new THREE.MeshPhysicalMaterial({
    map,
    roughness: 0.5,
    metalness: 0.2,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
  });
  if (spin) m.defines = { KTA_SPIN: '', KTA_RIM: rim.toFixed(3) };
  if (bus) m.defines = { KTA_BUS: '' };
  if (police) m.defines = { KTA_POLICE: '' };
  m.onBeforeCompile = (s) => {
    s.uniforms.uNight = night;
    if (police) s.uniforms.uLiv = { value: policeLetters() };
    s.uniforms.uBusEv = { value: BUS_ROUTES.map((r) => (r.ev ? 1 : 0)).concat(new Array(16).fill(0)).slice(0, 16) };
    s.vertexShader = SPIN_VERTEX(s.vertexShader)
      .replace('#include <common>', '#include <common>\n#ifdef KTA_BUS\nattribute float aRoute;\nuniform float uBusEv[16];\nvarying vec3 vKPos;\nvarying float vRoof;\n#endif\n#ifdef KTA_POLICE\nattribute float aRoute;\nvarying vec3 vLPos;\nvarying vec3 vLNor;\nvarying float vLiv;\n#endif')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef KTA_BUS\nvKPos = position;\nvRoof = uBusEv[int(aRoute + 0.5)];\n#endif\n#ifdef KTA_POLICE\nvLPos = position;\nvLNor = normal;\nvLiv = aRoute;\n#endif');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uNight;\nvarying vec2 vMat;\n#ifdef KTA_BUS\nvarying vec3 vKPos;\nvarying float vRoof;\n#endif\n#ifdef KTA_POLICE\nuniform sampler2D uLiv;\nvarying vec3 vLPos;\nvarying vec3 vLNor;\nvarying float vLiv;\n#endif')
      .replace(
        '#include <map_fragment>',
        // Paint: atlas alpha = 1 where the per-vehicle colour applies.
        `vec4 kTex = texture2D(map, vMapUv);
float kPaint = kTex.a;
#ifdef KTA_BUS
{
  // Seoul livery on the imported bus: its dark lower skirt panels become body paint (the
  // bumpers at the ends and the wheel arches stay dark), the roof is white on electric
  // buses and the grey of the CNG tank cover on the rest.
  float lum = dot(kTex.rgb, vec3(0.3, 0.5, 0.2));
  bool arch = abs(vKPos.z - ${BUS_AXLES[0].toFixed(2)}) < 0.66 || abs(vKPos.z - (${BUS_AXLES[1].toFixed(2)})) < 0.66;
  if (kPaint < 0.5 && vKPos.y > 0.42 && vKPos.y < 0.93 && lum < 0.3 && abs(vKPos.z) < 4.95 && abs(vKPos.x) > 1.0 && !arch) { kTex.rgb = vec3(0.86); kPaint = 1.0; }
  if (kPaint > 0.5 && vKPos.y > 2.98) { kTex.rgb = vec3(mix(0.6, 0.88, vRoof)); kPaint = 0.0; }
}
#endif
#ifdef KTA_POLICE
if (vLiv > 0.5 && kPaint > 0.5) {
  // Korean patrol car: white body; along the flanks a navy band carrying 경찰 POLICE with a
  // yellow line above it; navy roof edge round the light bar.
  vec3 liv = vec3(1.0);
  if (abs(vLNor.x) > 0.45 && vLPos.z > ${LIV.z0.toFixed(2)} && vLPos.z < ${LIV.z1.toFixed(2)}) {
    float y = vLPos.y;
    if (y > ${LIV.band0.toFixed(2)} && y < ${LIV.band1.toFixed(2)}) liv = vec3(0.05, 0.13, 0.36);
    else if (y > ${LIV.line0.toFixed(2)} && y < ${LIV.line1.toFixed(2)}) liv = vec3(1.0, 0.76, 0.08);
    float u = vLPos.x > 0.0 ? (${LIV.z1.toFixed(2)} - vLPos.z) : (vLPos.z - (${LIV.z0.toFixed(2)}));
    vec2 tuv = vec2(u / ${(LIV.z1 - LIV.z0).toFixed(2)}, (y - ${LIV.txt0.toFixed(2)}) / ${(LIV.txt1 - LIV.txt0).toFixed(2)});
    if (tuv.y > 0.0 && tuv.y < 1.0) liv = mix(liv, vec3(1.0), texture2D(uLiv, tuv).a);
  }
  kTex.rgb = kTex.rgb / max(max(kTex.r, kTex.g), max(kTex.b, 0.05)) * liv * 0.92;
}
#endif
#ifdef KTA_RIM
kTex.rgb *= mix(1.0, KTA_RIM, smoothstep(0.35, 0.7, dot(kTex.rgb, vec3(0.3, 0.5, 0.2))));
#endif
#if defined(USE_INSTANCING_COLOR) || defined(USE_COLOR)
diffuseColor.rgb *= mix(kTex.rgb, kTex.rgb * vColor.rgb, kPaint);
#else
diffuseColor.rgb *= kTex.rgb;
#endif`,
      )
      .replace('#include <color_fragment>', '')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(mix(0.62, 0.18, vMat.y), 0.3, kPaint);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = mix(mix(0.04, 0.95, vMat.y), 0.42, kPaint);')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat = kPaint;\n#endif')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += kTex.rgb * vMat.x * mix(0.12, 2.6, uNight);');
  };
  m.customProgramCacheKey = () => `kta-vehicle-${spin ? 1 : 0}-${rim}-${bus ? 1 : 0}-${police ? 1 : 0}`;
  return m;
}

/** Loads models/vehicles.glb; resolves to null (procedural fallback) on failure. */
export async function loadVehicleModels(renderer: THREE.WebGLRenderer, night: { value: number }, glass: THREE.Material): Promise<VehicleModels | null> {
  try {
    const ktx2 = ktx2Loader(renderer);
    const gltf = await new GLTFLoader()
      .setKTX2Loader(ktx2)
      .setMeshoptDecoder(MeshoptDecoder)
      .loadAsync('models/vehicles.glb');
    const lods = new Map<CarType, CarLods>();
    const dims = new Map<CarType, [number, number, number]>();
    const mats = new Map<string, THREE.Material>();
    const seenTex = new Set<THREE.Texture>();
    let texBytes = 0;
    gltf.scene.updateMatrixWorld(true);
    const done = new WeakSet<THREE.BufferGeometry>();
    gltf.scene.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      const mm = /^([a-z]+)-(near|far)-(body|glass|wheels)/.exec(mesh.name);
      if (!mm) return;
      const [, type, lod, part] = mm as unknown as [string, CarType, 'near' | 'far', 'body' | 'glass' | 'wheels'];
      // Quantised positions carry their scale/offset on the node: bake it in.
      const geo = mesh.geometry;
      // Identical parts (sedan/taxi wheels) share one deduplicated geometry: transform it once.
      if (!done.has(geo)) {
        done.add(geo);
        for (const name of ['position', 'normal']) {
          const a = geo.getAttribute(name);
          const f = new Float32Array(a.count * 3);
          for (let i = 0; i < a.count; i++) f.set([a.getX(i), a.getY(i), a.getZ(i)], i * 3);
          geo.setAttribute(name, new THREE.BufferAttribute(f, 3));
        }
        geo.applyMatrix4(mesh.matrixWorld);
        if (type === 'bus') geo.scale(BUS_WX, 1, 1);
      }
      if (geo.getAttribute('_mat')) {
        geo.setAttribute('aMat', geo.getAttribute('_mat'));
        geo.deleteAttribute('_mat');
      }
      if (geo.getAttribute('_hub')) {
        geo.setAttribute('aHub', geo.getAttribute('_hub'));
        geo.deleteAttribute('_hub');
      }
      geo.computeBoundingSphere();
      let mat: THREE.Material = glass;
      if (part !== 'glass') {
        const map = (mesh.material as THREE.MeshStandardMaterial).map!;
        if (!seenTex.has(map)) {
          seenTex.add(map);
          map.anisotropy = 4;
          const img = map.image as { width: number; height: number };
          texBytes += img.width * img.height * 1.33;
        }
        const rim = part === 'wheels' ? ((mesh.userData as { rimShade?: number }).rimShade ?? 1) : 0;
        const bus = type === 'bus' && part === 'body';
        const police = type === 'sedan' && part === 'body';
        const key = `${map.uuid}|${rim}|${bus}|${police}`;
        if (!mats.has(key)) mats.set(key, bodyMaterial(map, night, part === 'wheels', rim || 1, bus, police));
        mat = mats.get(key)!;
      }
      if (!lods.has(type)) lods.set(type, { near: [], far: [] });
      const p: CarPart = {
        geo,
        mat,
        tint: part === 'body',
        shadow: part !== 'glass',
        spin: part === 'wheels',
        // Per-instance index: bus route, or 1 = police livery on the sedan.
        route: (type === 'bus' || type === 'sedan') && part === 'body',
      };
      lods.get(type)![lod].push(p);
      const ex = mesh.userData as { dims?: [number, number, number] };
      if (ex.dims) dims.set(type, type === 'bus' ? [ex.dims[0] * BUS_WX, ex.dims[1], ex.dims[2]] : ex.dims);
    });
    const bus = lods.get('bus');
    if (bus) bus.near.push(...busSigns());
    return { lods, dims, texBytes };
  } catch (e) {
    console.warn('vehicle models unavailable, using procedural cars', e);
    return null;
  }
}

/**
 * Route signs and markings on the bus (instanced by route through aRoute): amber LED
 * destination signs behind the windscreen, the first side window and the rear window, the
 * route-type letter disk on both flanks and the low-floor badge by the front door.
 */
function busSigns(): CarPart[] {
  const tex = busSignAtlas();
  const rows = BUS_ROUTES.length.toFixed(1);
  const remap = (m: THREE.Material) => {
    m.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float aRoute;')
        .replace('#include <uv_vertex>', `#include <uv_vertex>\nvMapUv.y = 1.0 - (aRoute + 1.0 - vMapUv.y) / ${rows};`);
    };
    m.customProgramCacheKey = () => `kta-bussign-${m.type}`;
  };
  const hw = 1.34 * BUS_WX;
  const plane = (w: number, h: number, cell: readonly [number, number], at: [number, number, number], yaw: number) => {
    const g = new THREE.PlaneGeometry(w, h);
    const uv = g.getAttribute('uv');
    for (let i = 0; i < uv.count; i++) uv.setX(i, cell[0] + uv.getX(i) * (cell[1] - cell[0]));
    g.rotateY(yaw).translate(...at);
    return g;
  };
  const merge = (gs: THREE.BufferGeometry[]) => {
    const out = gs[0].clone();
    const pos: number[] = [], nor: number[] = [], uvs: number[] = [], idx: number[] = [];
    for (const g of gs) {
      const base = pos.length / 3;
      pos.push(...(g.getAttribute('position').array as Float32Array));
      nor.push(...(g.getAttribute('normal').array as Float32Array));
      uvs.push(...(g.getAttribute('uv').array as Float32Array));
      for (const i of g.index!.array) idx.push(base + i);
    }
    out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    out.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    out.setIndex(idx);
    out.computeBoundingSphere();
    return out;
  };
  const led = merge([
    plane(1.6, 0.24, CELL.front, [0, 2.7, 4.77], 0),
    plane(0.96, 0.24, CELL.side, [-1.19, 2.45, 3.35], -Math.PI / 2),
    plane(0.62, 0.3, CELL.rear, [0, 2.6, -5.4], Math.PI),
  ]);
  const decal = merge([
    plane(0.5, 0.5, CELL.letter, [hw + 0.012, 1.18, 3.62], Math.PI / 2), // driver's side: ahead of the engine vent
    plane(0.5, 0.5, CELL.letter, [-hw - 0.012, 1.18, -4.35], -Math.PI / 2),
    plane(0.3, 0.3, CELL.badge, [-hw - 0.012, 1.2, 3.62], -Math.PI / 2),
  ]);
  const ledMat = new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(1.5, 1.5, 1.5) });
  const decalMat = new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.5, roughness: 0.45, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  remap(ledMat);
  remap(decalMat);
  return [
    { geo: led, mat: ledMat, tint: false, shadow: false, route: true },
    { geo: decal, mat: decalMat, tint: false, shadow: false, route: true },
  ];
}
