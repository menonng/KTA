// The page of carpage.mjs: vehicles on a plain street. See there.
import * as THREE from 'three';
import fontUrl from 'pretendard/dist/web/static/woff2-subset/Pretendard-Bold.subset.woff2?url';
import { Q } from '../../web/src/settings';
import { Environment } from '../../web/src/render/environment';
import { Post } from '../../web/src/render/post';
import { warpCamera, liftDuring } from '../../web/src/render/terrain';
import { installSpecularAA } from '../../web/src/render/specaa';
import { loadCarModels, CAR_TYPES } from '../../web/src/render/cars';
import { BusShell } from '../../web/src/render/busshell';
import { CarLayer, riders, type CarInst } from '../../web/src/render/traffic';
import { BUS_ROUTES } from '../../web/src/render/busRoutes';
import { RIDER_LIT } from '../../web/src/render/acts';
import { HumanLayer, loadHumans, SALOON, SALOON_FLAG, type HumanKind } from '../../web/src/render/humans';
const w = window as any;
async function boot() {
  const T0 = performance.now(), T: any = {}, mark = (k: string) => (T[k] = Math.round(performance.now() - T0));
  document.fonts.add(await new FontFace('Pretendard', `url(${fontUrl})`, { weight: '700' }).load());
  const canvas = document.getElementById('view') as HTMLCanvasElement;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, stencil: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Q.supersample ?? 1);
  renderer.setSize(innerWidth, innerHeight);
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.info.autoReset = false;
  renderer.shadowMap.enabled = Q.shadow > 0;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  installSpecularAA();
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 400);
  const env = new Environment(scene, renderer);
  warpCamera(camera); liftDuring(renderer);
  await loadCarModels(renderer, env.night);
  mark('cars');
  // the street: asphalt with lane lines, a pavement, a row of plain buildings with lit shops to light and reflect
  const cv = document.createElement('canvas');
  cv.width = cv.height = 512;
  const g = cv.getContext('2d')!;
  g.fillStyle = '#4a4b4c'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 26000; i++) { const v = 50 + Math.random() * 60; g.fillStyle = `rgba(${v},${v},${v},0.5)`; g.fillRect(Math.random() * 512, Math.random() * 512, 2, 2); }
  g.fillStyle = '#c9c9c2'; g.fillRect(4, 100, 8, 200);
  const at = new THREE.CanvasTexture(cv); at.wrapS = at.wrapT = THREE.RepeatWrapping; at.repeat.set(40, 20); at.colorSpace = THREE.SRGBColorSpace; at.anisotropy = 8;
  const road = new THREE.Mesh(new THREE.PlaneGeometry(140, 160).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: at, roughness: 0.85 }));
  road.receiveShadow = true; scene.add(road);
  for (const s of [-1, 1]) {
    const walk = new THREE.Mesh(new THREE.BoxGeometry(5, 0.15, 160), new THREE.MeshStandardMaterial({ color: 0x8f8b84, roughness: 0.9 })); walk.position.set(s * 11.5, 0.07, 0); walk.receiveShadow = true; scene.add(walk);
    for (let k = -6; k < 6; k++) {
      const h = 9 + ((k * 7 + 40) % 5) * 3, b = new THREE.Mesh(new THREE.BoxGeometry(10, h, 12), new THREE.MeshStandardMaterial({ color: [0x9a8f80, 0x7d8388, 0xb4aca0, 0x6b4a3c][(k + 12) % 4], roughness: 0.85 }));
      b.position.set(s * 19.2, h / 2, k * 13); b.castShadow = b.receiveShadow = true; scene.add(b);
      const shop = new THREE.Mesh(new THREE.PlaneGeometry(9, 2.6), new THREE.MeshStandardMaterial({ color: 0x222222, emissive: [0xffe2b0, 0xe8f0ff, 0xffc890][(k + 12) % 3], emissiveIntensity: 1 })); shop.name = 'shop';
      shop.position.set(s * 14.15, 1.6, k * 13); shop.rotation.y = -s * Math.PI / 2; scene.add(shop);
    }
  }
  const layer = new CarLayer(env.night, new Float32Array(0)), shell = new BusShell(env.night);
  scene.add(layer.group, shell.group);
  const layers: HumanLayer[] = [], first = await loadHumans(renderer);
  first.crowd.forEach((k: HumanKind) => { const l = new HumanLayer(k, 60, 0, true, false); layers.push(l); for (const m of l.meshes) scene.add(m); });
  await first.texturesReady;
  mark('people');
  const post = new Post(renderer);
  liftDuring(post);
  (post as any).light = env.sun;
  post.setScale(Q.scale ?? 1);
  w.T = T;
  w.view = async (v: any) => {
    const t0 = performance.now();
    (env as any).weather = v.weather ?? 'clear'; env.setTime(v.time ?? 13); env.snap?.();
    const nt = (SALOON.value = env.night.value);
    scene.traverse((o: any) => { if (o.name === 'shop') o.material.emissiveIntensity = 0.1 + 1.1 * nt; });
    road.material.roughness = v.wet ? 0.22 : 0.85;
    const cars: CarInst[] = v.cars.map(([type, x, z, yaw, r, col]: any, i: number) => {
      const t = CAR_TYPES.indexOf(type);
      return { t, x, z, yaw: (yaw * Math.PI) / 180, route: type === 'bus' ? r ?? 0 : r ?? undefined, color: type === 'bus' ? BUS_ROUTES[r ?? 0].color : col ?? 0xf2f2f0, seed: 0.137 + i * 0.211, roll: 0.3 * i, v: 5 } as any;
    });
    camera.fov = v.fov ?? 50; camera.updateProjectionMatrix();
    camera.position.set(v.e[0], v.e[1], v.e[2]); camera.lookAt(v.t[0], v.t[1], v.t[2]); camera.updateMatrixWorld();
    if (v.shell) { cars[0].shell = true; shell.draw(cars[0], cars[0].x, cars[0].z, cars[0].yaw, v.shell, 0.01); } else shell.draw(null, 0, 0, 0, [0, 0], 0);
    layer.update(camera.position.x, camera.position.z, cars, nt, camera);
    const buf = new Float32Array(6 * 400), n = v.empty ? 0 : riders(cars, camera.position.x, camera.position.z, buf);
    for (const l of layers) l.begin();
    for (let i = 0; i < n; i++) {
      const [x, y, z, yaw, seed, code] = buf.subarray(i * 6, i * 6 + 6), l = layers[Math.floor(seed * 9973) % layers.length], clip = code % 8 === 0 ? 'drive' : code % 8 === 1 ? 'sit' : code % 8 === 3 ? 'ride' : 'idle';
      if (l.kind.clipFrames[clip] === undefined) continue;
      const [a, b, f] = l.rows(clip, seed);
      l.add(Math.hypot(x - camera.position.x, z - camera.position.z) < 14 ? 0 : 1, x, code % 8 === 2 ? y : y - 0.475, z, yaw, a, b, f, 0.95, code >= RIDER_LIT ? 1 + SALOON_FLAG : 1);
    }
    for (const l of layers) l.end();
    renderer.shadowMap.needsUpdate = true;
    for (let i = 0; i < (v.k ?? 4); i++) { renderer.info.reset(); (post as any).render(scene, camera, (env as any).grade); await new Promise((r) => setTimeout(r, 60)); }
    const r = renderer.info;
    return { url: canvas.toDataURL('image/jpeg', 0.92), calls: r.render.calls, tris: r.render.triangles, prog: r.programs!.length, people: n, ms: Math.round(performance.now() - t0) };
  };
  w.ready = true;
}
boot().catch((e) => { w.err = String(e.stack ?? e); });
