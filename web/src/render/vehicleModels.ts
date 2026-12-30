// Street vehicles from real (CC-BY) models, built by tools/asset-pipeline/vehicles:
// one GLB with "<type>-<near|far>-<body|glass|wheels>" meshes and one texture
// atlas per source model. The atlas alpha marks paint (multiplied by the
// per-vehicle instance colour, clear-coated); _MAT = (lamp emission, metal).
// Types without a model keep the procedural builder in cars.ts.
import * as THREE from 'three';
import { ktx2Loader } from './ktx2';
import { snowTop } from './topsnow';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { loadGlb } from '../net';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import type { CarLods, CarPart, CarType } from './cars';
import { BUS_ROUTES, CELL, busSignAtlas } from './busRoutes';
import { busInteriorParts } from './businterior';
import { streetMirror } from './streetmirror';
import { trimOf, withoutBox } from './cartrim';
import { BUS_DIMS, busPieces, busSheet, busWheels, joined } from './citybus';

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

/** Seconds, for the flashing lamps of service vehicles (set by the game loop). */
export const serviceClock = { value: 0 };

/** Box of the 1-tonne truck (model metres): the flanks carry the service livery. */
const BOX = { z0: -2.5, z1: 0.68, y0: 0.74, y1: 2.2 };

/**
 * Flank panels of the two service trucks, one above the other: the fire engine (top) and the
 * ambulance (bottom). Read by the truck body shader over the box sides.
 */
let serviceTex: THREE.CanvasTexture | null = null;
function serviceLivery() {
  if (serviceTex) return serviceTex;
  const cv = document.createElement('canvas');
  cv.width = 1024;
  cv.height = 1024;
  const c = cv.getContext('2d')!;
  const ko = '"Pretendard", "Noto Sans KR", "Malgun Gothic", "Apple SD Gothic Neo", sans-serif';
  c.textBaseline = 'middle';
  // Fire engine: red, a reflective yellow line low down, white lettering.
  c.fillStyle = '#a3130f';
  c.fillRect(0, 0, 1024, 512);
  c.fillStyle = '#e9c21c';
  c.fillRect(0, 392, 1024, 34);
  c.fillStyle = '#f3efe6';
  c.fillRect(0, 432, 1024, 8);
  c.font = `900 250px ${ko}`;
  c.fillText('119', 56, 208);
  c.font = `800 118px ${ko}`;
  c.fillText('소방', 560, 150);
  c.font = `700 50px ${ko}`;
  c.fillText('화재 · 구조 · 구급', 560, 270);
  c.font = `600 34px ${ko}`;
  c.fillText('소방차 길 터주기는 생명을 살립니다', 56, 474);
  // Ambulance: white, a red band with yellow-green blocks, red lettering.
  c.fillStyle = '#efefec';
  c.fillRect(0, 512, 1024, 512);
  c.fillStyle = '#b41a15';
  c.fillRect(0, 512 + 356, 1024, 60);
  c.fillStyle = '#c7dc3c';
  for (let i = 0; i < 9; i++) c.fillRect(i * 120 + 20, 512 + 424, 60, 46);
  c.fillStyle = '#b41a15';
  c.font = `900 230px ${ko}`;
  c.fillText('119', 56, 512 + 190);
  c.font = `800 122px ${ko}`;
  c.fillText('구급대', 540, 512 + 150);
  c.fillStyle = '#1d6a43';
  c.font = `700 52px ${ko}`;
  c.fillText('응급 환자 이송', 544, 512 + 268);
  serviceTex = new THREE.CanvasTexture(cv);
  serviceTex.colorSpace = THREE.SRGBColorSpace;
  serviceTex.anisotropy = 8;
  return serviceTex;
}

/** Sedan flank layout for the police livery (model metres: z forward, y up from the ground). */
const LIV = { z0: -1.75, z1: 1.55, band0: 0.36, band1: 0.66, line0: 0.69, line1: 0.74, txt0: 0.39, txt1: 0.63 };

function bodyMaterial(map: THREE.Texture, night: { value: number }, spin: boolean, rim = 1, bus = false, police = false, service = false) {
  const m = new THREE.MeshPhysicalMaterial({
    map,
    roughness: 0.5,
    metalness: 0.2,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
  });
  if (spin) m.defines = { KTA_SPIN: '', KTA_RIM: rim.toFixed(3) };
  if (bus) m.defines = { KTA_BUS: '' };
  if (police) m.defines = { KTA_POLICE: '', KTA_LIV: '' };
  if (service) m.defines = { KTA_SERVICE: '', KTA_LIV: '' };
  m.onBeforeCompile = (s) => {
    s.uniforms.uNight = night;
    if (police) s.uniforms.uLiv = { value: policeLetters() };
    if (service) s.uniforms.uLiv = { value: serviceLivery() };
    s.uniforms.uBusEv = { value: BUS_ROUTES.map((r) => (r.ev ? 1 : 0)).concat(new Array(16).fill(0)).slice(0, 16) };
    s.vertexShader = SPIN_VERTEX(s.vertexShader)
      .replace('#include <common>', '#include <common>\n#ifdef KTA_BUS\nattribute float aRoute;\nuniform float uBusEv[16];\nvarying vec3 vKPos;\nvarying float vRoof;\n#endif\n#ifdef KTA_LIV\nattribute float aRoute;\nvarying vec3 vLPos;\nvarying vec3 vLNor;\nvarying float vLiv;\n#endif')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef KTA_BUS\nvKPos = position;\nvRoof = uBusEv[int(aRoute + 0.5)];\n#endif\n#ifdef KTA_LIV\nvLPos = position;\nvLNor = normal;\nvLiv = aRoute;\n#endif');
    s.fragmentShader = streetMirror(s.fragmentShader, 'uNight')
      .replace('#include <common>', '#include <common>\nuniform float uNight;\nvarying vec2 vMat;\n#ifdef KTA_BUS\nvarying vec3 vKPos;\nvarying float vRoof;\n#endif\n#ifdef KTA_LIV\nuniform sampler2D uLiv;\nvarying vec3 vLPos;\nvarying vec3 vLNor;\nvarying float vLiv;\n#endif')
      .replace(
        '#include <map_fragment>',
        // Paint: atlas alpha = 1 where the per-vehicle colour applies.
        `vec4 kTex = texture2D(map, vMapUv);
float kPaint = kTex.a, kEm = vMat.x, kRim = 0.0;
// (rear lamps a model leaves dark: 3 in place of 1, see loadVehicleModels)
if (kEm > 1.5) { kTex.rgb = vec3(0.36, 0.014, 0.012); kPaint = 0.0; kEm = 1.0; }
#ifdef KTA_BUS
{
  // The roof is white on electric buses and the grey of the tank cover on the rest.
  if (kPaint > 0.5 && vKPos.y > 2.99) { kTex.rgb *= mix(0.62, 0.9, vRoof); kPaint = 0.0; }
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
#ifdef KTA_SERVICE
if (vLiv > 1.5) {
  // Fire engine (3) and ambulance (2) on the 1-tonne box truck: the white cab, the box and the
  // painted trim take the service colour (lamps, glass rubber and dark trim stay), the box
  // flanks carry the lettering and the rear doors reflective chevrons.
  bool fire = vLiv > 2.6;
  float hi = max(kTex.r, max(kTex.g, kTex.b)), lo = min(kTex.r, min(kTex.g, kTex.b));
  if (kPaint > 0.5 || (hi > 0.45 && hi - lo < 0.14 && vMat.x < 0.05 && vMat.y < 0.5)) {
    float shade = kPaint > 0.5 ? 1.0 : clamp(hi / 0.85, 0.55, 1.0);
    vec3 liv = fire ? vec3(0.36, 0.012, 0.01) : vec3(0.86);
    float y = vLPos.y, z = vLPos.z;
    bool box = z > ${BOX.z0.toFixed(2)} && z < ${BOX.z1.toFixed(2)} && y > ${BOX.y0.toFixed(2)} && y < ${BOX.y1.toFixed(2)};
    if (box && abs(vLNor.x) > 0.6) {
      float u = vLPos.x > 0.0 ? (${BOX.z1.toFixed(2)} - z) : (z - (${BOX.z0.toFixed(2)}));
      vec2 t = vec2(u / ${(BOX.z1 - BOX.z0).toFixed(2)}, (y - ${BOX.y0.toFixed(2)}) / ${(BOX.y1 - BOX.y0).toFixed(2)});
      liv = texture2D(uLiv, vec2(t.x, t.y * 0.5 + (fire ? 0.5 : 0.0))).rgb;
    } else if (z < ${(BOX.z0 + 0.1).toFixed(2)} && vLNor.z < -0.6 && y > ${BOX.y0.toFixed(2)} && y < ${(BOX.y0 + 0.62).toFixed(2)}) {
      float k = fract((abs(vLPos.x) + y) * 2.4);
      liv = k < 0.5 ? (fire ? vec3(0.82, 0.55, 0.02) : vec3(0.57, 0.72, 0.045)) : vec3(0.42, 0.012, 0.01);
    }
    kTex.rgb = liv * shade;
    kPaint = 1.0;
  }
} else if (vLPos.z > 0.7) {
  // the cab is one colour: what the model leaves white takes the paint too
  float hi = max(kTex.r, max(kTex.g, kTex.b)), lo = min(kTex.r, min(kTex.g, kTex.b));
  if (kPaint < 0.5 && hi > 0.45 && hi - lo < 0.14 && vMat.x < 0.05 && vMat.y < 0.5) { kTex.rgb /= 0.86; kPaint = 1.0; }
}
#endif
#ifdef KTA_RIM
// (plain white wheels: cast alloy, its colour from what it reflects)
kRim = KTA_RIM < 0.9 ? smoothstep(0.35, 0.7, dot(kTex.rgb, vec3(0.3, 0.5, 0.2))) : 0.0;
kTex.rgb *= mix(1.0, 0.42, kRim);
#else
// (bright trim reflects a street, not a sky)
kTex.rgb *= mix(1.0, 0.4, vMat.y * (1.0 - kEm) * (1.0 - kPaint));
#endif
#if defined(USE_INSTANCING_COLOR) || defined(USE_COLOR)
diffuseColor.rgb *= mix(kTex.rgb, kTex.rgb * vColor.rgb, kPaint);
#else
diffuseColor.rgb *= kTex.rgb;
#endif`,
      )
      .replace('#include <color_fragment>', '')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(mix(mix(0.62, 0.18, vMat.y), 0.34, kRim), 0.3, kPaint);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = mix(mix(mix(0.04, 0.95, vMat.y), 0.8, kRim), ' + (bus ? '0.08' : '0.36') + ', kPaint);')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat = kPaint;\n#endif')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += kTex.rgb * kEm * mix(0.12, 2.6, uNight);');
  };
  m.customProgramCacheKey = () => `kta-vehicle3-${spin ? 1 : 0}-${rim}-${bus ? 1 : 0}-${police ? 1 : 0}-${service ? 1 : 0}`;
  return m;
}

const dimsOf = (m: THREE.Mesh) => (m.userData as { dims?: [number, number, number] }).dims;

/** Loads models/vehicles.glb; resolves to null (procedural fallback) on failure. */
export async function loadVehicleModels(renderer: THREE.WebGLRenderer, night: { value: number }, glass: THREE.Material): Promise<VehicleModels | null> {
  try {
    const ktx2 = ktx2Loader(renderer);
    const gltf = await loadGlb(new GLTFLoader().setKTX2Loader(ktx2).setMeshoptDecoder(MeshoptDecoder), 'models/vehicles.glb');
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
      if (type === 'bus') return; // (built in citybus.ts)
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
      }
      if (geo.getAttribute('_mat')) {
        geo.setAttribute('aMat', geo.getAttribute('_mat'));
        geo.deleteAttribute('_mat');
      }
      if (geo.getAttribute('_hub')) {
        geo.setAttribute('aHub', geo.getAttribute('_hub'));
        geo.deleteAttribute('_hub');
      }
      // The saloon's rear lamps are drawn in the grey of their glass: marked for the shader. And
      // the panes over head lamps are clear.
      const mt = geo.getAttribute('aMat'), pos = geo.getAttribute('position');
      if (part === 'body' && mt && !(mt.array instanceof Float32Array) && (type === 'sedan' || type === 'taxi' || type === 'large')) {
        const f = new Float32Array(mt.count * 2);
        for (let i = 0; i < mt.count; i++) f.set([mt.getX(i) > 0.9 && mt.getY(i) > 0.9 && pos.getZ(i) < 0 ? 3 : mt.getX(i), mt.getY(i)], i * 2);
        geo.setAttribute('aMat', new THREE.BufferAttribute(f, 2));
      }
      if (part === 'glass' && dimsOf(mesh)) {
        const [, h, l] = dimsOf(mesh)!, f = new Float32Array(pos.count);
        for (let i = 0; i < f.length; i++) f[i] = Math.abs(pos.getZ(i)) > l * 0.3 && pos.getY(i) < h * 0.6 ? 0.9 : 0;
        geo.setAttribute('aLit', new THREE.BufferAttribute(f, 1));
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
        const police = type === 'sedan' && part === 'body';
        const service = type === 'truck' && part === 'body';
        const key = `${map.uuid}|${rim}|${police}|${service}`;
        if (!mats.has(key)) {
          const bm = bodyMaterial(map, night, part === 'wheels', rim || 1, false, police, service);
          mats.set(key, part === 'body' ? snowTop(bm) : bm);
        }
        mat = mats.get(key)!;
      }
      if (!lods.has(type)) lods.set(type, { near: [], far: [] });
      const p: CarPart = {
        geo,
        mat,
        tint: part === 'body',
        shadow: part !== 'glass',
        spin: part === 'wheels',
        // Per-instance index: bus route, 1 = police livery on the sedan, 2 / 3 = ambulance / fire
        // engine on the truck (+0.25 while its lamps flash).
        route: (type === 'sedan' || type === 'truck') && part === 'body',
      };
      lods.get(type)![lod].push(p);
      const ex = mesh.userData as { dims?: [number, number, number] };
      if (ex.dims) dims.set(type, ex.dims);
    });
    const bus: CarLods = { near: [], far: [] };
    lods.set('bus', bus);
    dims.set('bus', BUS_DIMS);
    {
      const map = busSheet(), body = snowTop(bodyMaterial(map, night, false, 1, true)), wheels = bodyMaterial(map, night, true, 1);
      texBytes += 2048 * 2048 * 5.33;
      for (const l of ['near', 'far'] as const) {
        const p = busPieces(l === 'near'), g = joined([p.glass, ...p.leaves.map((q) => q.glass)]).geometry();
        // (the saloon shows through a bus's panes: the glass material in cars.ts)
        g.setAttribute('aLit', new THREE.BufferAttribute(new Float32Array(g.getAttribute('position').count).fill(1), 1));
        bus[l].push(
          { geo: joined([p.body, ...p.leaves.map((q) => q.body)]).geometry(), mat: body, tint: true, shadow: true, route: true },
          { geo: g, mat: glass, tint: false, shadow: false },
          { geo: busWheels(l === 'near'), mat: wheels, tint: false, shadow: true, spin: true },
        );
      }
      bus.near.push(...busSigns());
      // The model is an outer shell only: an interior, so the windows do not show the street
      // through the bus (render/businterior.ts).
      // Drawn with the route-sign decal's program (same material kind, alpha test, shader patch
      // and key), so the bus adds no shader program: its geometry carries aRoute = 0 and v
      // stretched so the patch's row remap gives back its own atlas coordinates.
      const inside = busInteriorParts();
      const rows = BUS_ROUTES.length;
      for (const g of [inside.near, inside.far]) {
        const uv = g.getAttribute('uv') as THREE.BufferAttribute;
        for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - rows * (1 - uv.getY(i)));
        g.setAttribute('aRoute', new THREE.Float32BufferAttribute(new Float32Array(uv.count), 1));
      }
      if (!inside.mat.userData.route) {
        inside.mat.userData.route = true;
        remapRoute(inside.mat, night);
      }
      bus.near.push({ geo: inside.near, mat: inside.mat, tint: false, shadow: false });
      bus.far.push({ geo: inside.far, mat: inside.mat, tint: false, shadow: false });
    }
    const truck = lods.get('truck');
    if (truck) {
      const cut = (l: CarPart[]) => l.map((p) => (p.route ? { ...p, geo: withoutBox(p.geo) } : p));
      truck.open = { near: cut(truck.near), far: cut(truck.far) };
      for (const l of [truck.near, truck.far]) l.push(serviceBar());
    }
    // what they carry besides their bodies (render/cartrim.ts)
    for (const [t, l] of lods) {
      if (t === 'bus') continue;
      const body = l.near.find((p) => p.tint)?.geo, panes = l.near.find((p) => p.mat === glass)?.geo ?? null;
      if (!body?.index) continue;
      const sign = t === 'taxi' ? oldSign([l.near, l.far]) : null;
      for (const near of [true, false]) {
        const a = trimOf(t, body, panes, near, night, sign), b = l.open && trimOf(t, body, panes, near, night, null, true);
        if (a) l[near ? 'near' : 'far'].push(a);
        if (b) l.open![near ? 'near' : 'far'].push(b);
      }
    }
    return { lods, dims, texBytes };
  } catch (e) {
    console.warn('vehicle models unavailable, using procedural cars', e);
    return null;
  }
}

/** Takes the model's plain roof lamp off the taxi's bodies; the middle of its foot. */
function oldSign(lods: CarPart[][]): [number, number, number] {
  const lo = [9, 9, 9], hi = [-9, -9, -9];
  for (const l of lods) for (const p of l) {
    if (!p.tint) continue;
    const m = p.geo.getAttribute('aMat'), pos = p.geo.getAttribute('position'), I = p.geo.index!.array, keep: number[] = [];
    for (let i = 0; i < I.length; i += 3) {
      if (![0, 1, 2].every((k) => Math.abs(m.getX(I[i + k]) - 0.6) < 0.1 && pos.getY(I[i + k]) > 1.4)) { keep.push(I[i], I[i + 1], I[i + 2]); continue; }
      for (let k = 0; k < 3; k++) [pos.getX(I[i + k]), pos.getY(I[i + k]), pos.getZ(I[i + k])].forEach((v, c) => { lo[c] = Math.min(lo[c], v); hi[c] = Math.max(hi[c], v); });
    }
    p.geo.setIndex(keep);
  }
  return lo[0] > hi[0] ? [0, 1.5, 0] : [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2];
}

/**
 * Roof lamps of the service trucks (instanced through aRoute; ordinary trucks have none): a bar
 * across the top of the cab, red on the fire engine and green on the ambulance, the two halves
 * flashing in turn while the vehicle is on a run.
 */
function serviceBar(): CarPart {
  const half = (sx: number) => {
    const g = new THREE.BoxGeometry(0.54, 0.13, 0.24).translate(sx * 0.29, 2.33, 0.92).toNonIndexed();
    g.setAttribute('aSide', new THREE.Float32BufferAttribute(new Float32Array(g.getAttribute('position').count).fill(sx > 0 ? 1 : 0), 1));
    return g;
  };
  const a = half(-1), b = half(1);
  const geo = new THREE.BufferGeometry();
  for (const n of ['position', 'normal', 'uv', 'aSide']) {
    const x = a.getAttribute(n), y = b.getAttribute(n);
    const f = new Float32Array(x.array.length + y.array.length);
    f.set(x.array as Float32Array, 0);
    f.set(y.array as Float32Array, x.array.length);
    geo.setAttribute(n, new THREE.BufferAttribute(f, x.itemSize));
  }
  geo.computeBoundingSphere();
  const mat = new THREE.MeshBasicMaterial({ toneMapped: false });
  mat.onBeforeCompile = (s) => {
    s.uniforms.uClock = serviceClock;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aRoute;\nattribute float aSide;\nvarying float vLiv;\nvarying float vSide;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLiv = aRoute;\nvSide = aSide;\nif (aRoute < 1.5) transformed = vec3(0.0);');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uClock;\nvarying float vLiv;\nvarying float vSide;')
      .replace(
        '#include <map_fragment>',
        `{
  vec3 lamp = vLiv > 2.6 ? vec3(1.0, 0.06, 0.04) : vec3(0.08, 1.0, 0.32);
  float run = step(0.1, fract(vLiv));
  float on = run * step(0.5, fract(uClock * 3.0 + vSide * 0.5));
  diffuseColor.rgb = lamp * (0.16 + 3.2 * on);
}`,
      );
  };
  mat.customProgramCacheKey = () => 'kta-servicebar';
  return { geo, mat, tint: false, shadow: false, route: true };
}

/**
 * Route signs and markings on the bus (instanced by route through aRoute): amber LED
 * destination signs behind the windscreen, the first side window and the rear window, the
 * route-type letter disk on both flanks and the low-floor badge by the front door.
 */
/** Atlas row by bus route (aRoute): the sign materials' shader patch. */
function remapRoute(m: THREE.Material, lit: { value: number } = { value: 0 }) {
  const rows = BUS_ROUTES.length.toFixed(1);
  // (`lit`: the saloon under its own lamps by night)
  m.onBeforeCompile = (s) => {
    s.uniforms.uLit = lit;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uLit;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * uLit * vec3(0.5, 0.51, 0.52);');
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aRoute;')
      .replace('#include <uv_vertex>', `#include <uv_vertex>\nvMapUv.y = 1.0 - (aRoute + 1.0 - vMapUv.y) / ${rows};`);
  };
  m.customProgramCacheKey = () => `kta-bussign-${m.type}`;
}

function busSigns(): CarPart[] {
  const tex = busSignAtlas();
  const remap = remapRoute;
  const hw = 1.246;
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
    plane(1.76, 0.26, CELL.front, [0, 2.71, 5.12], 0),
    plane(1.0, 0.25, CELL.side, [-1.196, 2.44, 2.62], -Math.PI / 2),
    plane(1.0, 0.25, CELL.side, [1.196, 2.44, 2.62], Math.PI / 2),
    plane(0.62, 0.3, CELL.rear, [0, 2.34, -5.44], Math.PI),
  ]);
  const decal = merge([
    plane(0.5, 0.5, CELL.letter, [hw + 0.006, 0.87, 4.35], Math.PI / 2),
    plane(0.5, 0.5, CELL.letter, [-hw - 0.006, 0.87, -4.4], -Math.PI / 2),
    plane(0.3, 0.3, CELL.badge, [-hw - 0.006, 0.9, 3.2], -Math.PI / 2),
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
