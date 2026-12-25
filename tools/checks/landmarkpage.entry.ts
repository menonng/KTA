// The page of stationpage.mjs with ENTRY=landmarkpage.entry.ts: 경복궁, the squares, the places of photoplaces.ts and the landmark
// models alone on flat land (no core, no city, trees or people), under the game's own sky, light
// and post chain. Views: { n, eye, to, fov, w, h, up: [ids of models to wait for] } in map metres.
// Address: &nofine (경복궁 without its near form), &time=13, &date=11-28.
import * as THREE from 'three';
import fontUrl from 'pretendard/dist/web/static/woff2-subset/Pretendard-Bold.subset.woff2?url';
import { Q } from '../../web/src/settings';
import { Environment } from '../../web/src/render/environment';
import { Post } from '../../web/src/render/post';
import { Landmarks } from '../../web/src/render/landmarks';
import { Palace } from '../../web/src/render/palace';
import { doyOf } from '../../web/src/sim/climate';
import { PhotoPlaces } from '../../web/src/render/photoplaces';
import { installSpecularAA } from '../../web/src/render/specaa';
const w = window as any;
async function boot() {
  const T0 = performance.now(), T: any = {}, p = new URLSearchParams(location.search);
  const font = new FontFace('Pretendard', `url(${fontUrl})`, { weight: '700' });
  document.fonts.add(await font.load());
  const canvas = document.getElementById('view') as HTMLCanvasElement;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, stencil: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Q.supersample ?? 1);
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.info.autoReset = false;
  renderer.shadowMap.enabled = Q.shadow > 0;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  installSpecularAA();
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(62, 1, 0.3, 1600), env = new Environment(scene, renderer);
  // (a core that has nothing on its map)
  const game: any = new Proxy({}, { get: (_, k) => (k === 'then' ? undefined : k === 'resolve_circle' ? (x: number, z: number) => new Float32Array([x, z]) : k === 'ground_y' ? () => 0 : () => new Float32Array(0)) });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(4000, 6000).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x77736b, roughness: 0.95 }));
  ground.position.set(4500, -0.02, -1800);
  ground.receiveShadow = true;
  scene.add(ground);
  const lms = new Landmarks(game);
  scene.add(lms.group);
  await lms.load('seoul');
  const palace = await Palace.load('seoul', { game, scene });
  const places = await PhotoPlaces.load('seoul', { game, scene });
  (env as any).weather = 'clear';
  // &date=MM-DD: the sun's path of that day, a clear one
  const day = p.get('date')?.split('-').map(Number), hour = Number(p.get('time') ?? 13);
  if (day) env.setAir({ doy: doyOf(day[0], day[1]), hour, temp: 24, humidity: 0.5, cloud: 0.2, rate: 0, falling: 'none', snowShare: 0, showery: 0, storm: 0, wind: 2, windTo: 0, fog: 0, pm10: 30, yellow: 0 }, { wet: 0, puddle: 0, snow: 0, roadSnow: 0, ice: 0 }, 0, doyOf(day[0], day[1]));
  env.setTime(hour);
  (env as any).snap?.();
  const post = new Post(renderer);
  (post as any).light = env.sun;
  T.boot = Math.round(performance.now() - T0);
  Object.assign(w, { T, env, palace, places, lms, scene, renderer, THREE });
  w.view = async (v: any) => {
    const t0 = performance.now(), W = v.w ?? 810, H = v.h ?? 1440;
    renderer.setSize(W, H);
    post.setSize(W, H);
    post.setScale(Q.scale ?? 1);
    (post as any).resetHistory?.();
    camera.aspect = W / H;
    camera.fov = v.fov ?? 60;
    camera.updateProjectionMatrix();
    camera.position.fromArray(v.eye);
    camera.lookAt(v.to[0], v.to[1], v.to[2]);
    camera.updateMatrixWorld();
    for (let i = 0; i < 400; i++) {
      (lms as any).update(v.eye[0], v.eye[2], 0);
      if (!(v.wait ?? []).some((id: string) => (lms as any).sites.find((s: any) => s.id === id)?.state !== 2)) break;
      await new Promise((r) => setTimeout(r, 100));
    }
    const st = palace && !v.nopalace ? { ...palace.buildNow(v.eye[0], v.eye[2]) } : null;
    await places?.buildNow(v.eye[0], v.eye[2]);
    await new Promise((r) => setTimeout(r, 300));
    const built = Math.round(performance.now() - t0);
    for (let i = 0; i < (v.f ?? 5); i++) {
      env.follow(v.eye[0], v.eye[2]);
      renderer.shadowMap.needsUpdate = true;
      env.sky.position.copy(camera.position);
      renderer.info.reset();
      (post as any).render(scene, camera, (env as any).grade);
      await new Promise((r) => setTimeout(r, 5));
    }
    const r = renderer.info;
    return { url: canvas.toDataURL('image/jpeg', 0.92), calls: r.render.calls, tris: r.render.triangles, prog: r.programs!.length, tex: r.memory.textures, built, places: places?.stats, ms: Math.round(performance.now() - t0), st };
  };
  w.ready = true;
}
boot().catch((e) => { w.err = String(e.stack ?? e); });
