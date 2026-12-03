// Street vehicles from real (CC-BY) models, built by tools/asset-pipeline/vehicles:
// one GLB with "<type>-<near|far>-<body|glass|wheels>" meshes and one texture
// atlas per source model. The atlas alpha marks paint (multiplied by the
// per-vehicle instance colour, clear-coated); _MAT = (lamp emission, metal).
// Types without a model keep the procedural builder in cars.ts.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import type { CarLods, CarPart, CarType } from './cars';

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

function bodyMaterial(map: THREE.Texture, night: { value: number }, spin: boolean, rim = 1) {
  const m = new THREE.MeshPhysicalMaterial({
    map,
    roughness: 0.5,
    metalness: 0.2,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
  });
  if (spin) m.defines = { KTA_SPIN: '', KTA_RIM: rim.toFixed(3) };
  m.onBeforeCompile = (s) => {
    s.uniforms.uNight = night;
    s.vertexShader = SPIN_VERTEX(s.vertexShader);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uNight;\nvarying vec2 vMat;')
      .replace(
        '#include <map_fragment>',
        // Paint: atlas alpha = 1 where the per-vehicle colour applies.
        `vec4 kTex = texture2D(map, vMapUv);
float kPaint = kTex.a;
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
  m.customProgramCacheKey = () => `kta-vehicle-${spin ? 1 : 0}-${rim}`;
  return m;
}

/** Loads models/vehicles.glb; resolves to null (procedural fallback) on failure. */
export async function loadVehicleModels(renderer: THREE.WebGLRenderer, night: { value: number }, glass: THREE.Material): Promise<VehicleModels | null> {
  try {
    const ktx2 = new KTX2Loader().setTranscoderPath('basis/').detectSupport(renderer);
    const gltf = await new GLTFLoader()
      .setKTX2Loader(ktx2)
      .setMeshoptDecoder(MeshoptDecoder)
      .loadAsync('models/vehicles.glb')
      .finally(() => ktx2.dispose());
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
        const key = `${map.uuid}|${rim}`;
        if (!mats.has(key)) mats.set(key, bodyMaterial(map, night, part === 'wheels', rim || 1));
        mat = mats.get(key)!;
      }
      if (!lods.has(type)) lods.set(type, { near: [], far: [] });
      const p: CarPart = {
        geo,
        mat,
        tint: part === 'body',
        shadow: part !== 'glass',
        spin: part === 'wheels',
      };
      lods.get(type)![lod].push(p);
      const ex = mesh.userData as { dims?: [number, number, number] };
      if (ex.dims) dims.set(type, ex.dims);
    });
    return { lods, dims, texBytes };
  } catch (e) {
    console.warn('vehicle models unavailable, using procedural cars', e);
    return null;
  }
}
