// Hand-built buildings (web/src/render/heroes) alone on flat land among grey outlines of their
// neighbours, under the game's own sky, light and post chain: tools/heroes/hero.sh. In map metres.
// window.city(list): neighbours { p: [[x, z], …], h }. window.view({ eye, to, fov, w, h, night }).
import * as THREE from 'three';
import fontUrl from 'pretendard/dist/web/static/woff2-subset/Pretendard-Bold.subset.woff2?url';
import { Q } from '../../web/src/settings';
import { Environment } from '../../web/src/render/environment';
import { Post } from '../../web/src/render/post';
import { build } from '../../web/src/render/heroes/build';
import { PAINTERS } from '../../web/src/render/heroes/districts';
import { pageOf } from '../../web/src/render/heroes/common';
import { geometryOf, HERO_U, heroMaterials, signMaterials, type SignPage } from '../../web/src/render/heroes/mats';
import { HEROES } from '../../web/src/render/heroes/places';
import { doyOf } from '../../web/src/sim/climate';
import { loadTextures, upgradeTextures } from '../../web/src/render/textures';
import { loadReliefHeights, RELIEF } from '../../web/src/render/relief';
import { loadRoomHQ, roomHQ } from '../../web/src/render/interiors-ultra';
import { installTopSnow } from '../../web/src/render/topsnow';
import { installSpecularAA } from '../../web/src/render/specaa';

const w = window as any;
async function boot() {
  const p = new URLSearchParams(location.search), font = new FontFace('Pretendard', `url(${fontUrl})`, { weight: '700' });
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
  installTopSnow();
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(62, 1, 0.3, 1600), env = new Environment(scene, renderer);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1200, 1200).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x77736b, roughness: 0.95 }));
  ground.receiveShadow = true;
  scene.add(ground);
  const day = (p.get('date') ?? '10-05').split('-').map(Number);
  const hour = (h: number) => {
    env.setAir({ doy: doyOf(day[0], day[1]), hour: h, temp: 20, humidity: 0.5, cloud: 0.2, rate: 0, falling: 'none', snowShare: 0, showery: 0, storm: 0, wind: 2, windTo: 0, fog: 0, pm10: 30, yellow: 0 }, { wet: 0, puddle: 0, snow: 0, roadSnow: 0, ice: 0 }, 0, doyOf(day[0], day[1]));
    env.setTime(h);
    (env as any).snap?.();
  };
  hour(Number(p.get('time') ?? 13));
  const post = new Post(renderer);
  (post as any).light = env.sun;
  // the city's wall photos, their relief and the baked rooms, as the game has them at this quality
  RELIEF.uSunL.value = env.sunDirection;
  const tex = await loadTextures(renderer);
  await Promise.all([upgradeTextures(renderer, tex), loadReliefHeights(renderer), loadRoomHQ(renderer)]);
  console.log('textures', tex.state, roomHQ.state);
  // the buildings asked for (&ids=a,b or &of=district): their triangles, or what went wrong
  const ids = p.get('ids')?.split(','), of = p.get('of'), T: Record<string, unknown> = {}, shared = heroMaterials(tex.u), pages = new Map<string, { page: SignPage; m: any }>();
  for (const h of HEROES.filter((h) => (ids ? ids.includes(h.id) : h.of === of))) {
    let d = pages.get(h.of!);
    if (!d) {
      const page = pageOf(await PAINTERS[h.of!]());
      await page.done(async () => {});
      pages.set(h.of!, (d = { page, m: signMaterials(page) }));
    }
    const b = await build({ id: h.id, of: h.of!, x: h.at[0][0], z: h.at[0][1], signs: d.page.rects });
    if (b.err) {
      T[h.id] = b.err;
      continue;
    }
    const mats: any = { ...shared, ...d.m };
    let n = 0;
    for (const [m, a] of [...b.base, ...b.fine]) {
      if (!a.p.length) continue;
      const mesh = new THREE.Mesh(geometryOf(a), mats[m]);
      mesh.position.set(h.at[0][0], 0.02, h.at[0][1]);
      mesh.castShadow = !['sign', 'lamp', 'inn', 'pic', 'pane', 'wash', 'pit'].includes(m);
      mesh.receiveShadow = true;
      if (m === 'pane') mesh.renderOrder = 2;
      scene.add(mesh);
      n += a.p.length / 9;
    }
    T[h.id] = { tris: n, fine: b.fine.reduce((q, [, a]) => q + a.p.length / 9, 0), ms: +b.ms.toFixed(1) };
  }
  w.T = T;
  w.heroPts = () => HEROES.flatMap((h) => (T[h.id] ? h.at : []));
  w.city = (list: { p: [number, number][]; h: number }[]) => {
    const m = new THREE.MeshStandardMaterial({ color: 0x9a978f, roughness: 0.9, side: THREE.DoubleSide });
    for (const b of list) {
      const s = new THREE.Shape(b.p.map(([x, z]) => new THREE.Vector2(x, -z))), o = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: b.h, bevelEnabled: false }).rotateX(-Math.PI / 2), m);
      o.castShadow = o.receiveShadow = true;
      scene.add(o);
    }
  };
  w.view = async (v: any) => {
    const t0 = performance.now(), W = v.w ?? 960, H = v.h ?? 720;
    if (v.time !== undefined) hour(v.time);
    HERO_U.uHeroNight.value = env.night.value;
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
    ground.position.set(v.eye[0], 0, v.eye[2]);
    for (let i = 0; i < (v.f ?? 5); i++) {
      env.follow(v.eye[0], v.eye[2]);
      renderer.shadowMap.needsUpdate = i === 0;
      env.sky.position.copy(camera.position);
      renderer.info.reset();
      (post as any).render(scene, camera, (env as any).grade);
      await new Promise((r) => setTimeout(r, 2));
    }
    return { url: canvas.toDataURL('image/jpeg', 0.92), calls: renderer.info.render.calls, ms: Math.round(performance.now() - t0) };
  };
  w.ready = true;
}
boot().catch((e) => {
  w.err = String(e.stack ?? e);
});
