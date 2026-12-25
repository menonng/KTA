// The page of mallpage.mjs: 애겸타워's mall alone under the game's own light and post chain. See there.
import * as THREE from 'three';
import fontUrl from 'pretendard/dist/web/static/woff2-subset/Pretendard-Bold.subset.woff2?url';
import { Q } from '../../web/src/settings';
import { Environment } from '../../web/src/render/environment';
import { Post } from '../../web/src/render/post';
import { installSpecularAA } from '../../web/src/render/specaa';
import { liftDuring, warpCamera } from '../../web/src/render/terrain';
import { installLampLighting, setRoomLight, updateLampGrid } from '../../web/src/render/lampgrid';
import { ModelLayer } from '../../web/src/render/models';
import { AQ, AQ_LIVE, aqTrees, FLOORS, HOTEL_Y, aqWorld } from '../../web/src/render/aqsite';
import { HOTEL_F, buildFloor, buildLane, lanes, wellCap } from '../../web/src/render/aqmall';
import { setInteriorGlow } from '../../web/src/render/intex';
import { buildAqTower } from '../../web/src/render/aqtower';
import { HumanLayer, loadHumans, type HumanKind } from '../../web/src/render/humans';
const w = window as any;
async function boot() {
  document.fonts.add(await new FontFace('Pretendard', `url(${fontUrl})`, { weight: '100 900' }).load());
  const canvas = document.getElementById('view') as HTMLCanvasElement;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, stencil: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(innerWidth, innerHeight);
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.info.autoReset = false;
  renderer.shadowMap.enabled = Q.shadow > 0;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  installSpecularAA();
  installLampLighting(Q.shader >= 1);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.3, 900);
  const env: any = new Environment(scene, renderer);
  warpCamera(camera);
  liftDuring(renderer);
  env.weather = 'clear';
  const post: any = new Post(renderer);
  liftDuring(post);
  post.light = env.sun;
  // people: the crowd's bodies standing where the mall puts them
  const layers: HumanLayer[] = [];
  const first = await loadHumans(renderer);
  first.crowd.forEach((k: HumanKind) => {
    const l = new HumanLayer(k, 90, 0, true, false);
    layers.push(l);
    for (const m of l.meshes) scene.add(m);
  });
  await first.texturesReady;
  const built = new Map<number, any>();
  const floor = (k: number) => {
    let f = built.get(k);
    if (f) return f;
    const g = buildFloor(k);
    for (;;) {
      const r = g.next();
      if (r.done) { f = r.value; break; }
    }
    scene.add(f.group);
    built.set(k, f);
    return f;
  };
  const ln = lanes().map((l) => { const b = buildLane(l), g = new THREE.Group(); g.add(b.fixed, b.steps); scene.add(g); return { l, g }; });
  const trees = new ModelLayer(renderer);
  scene.add(trees.group);
  await trees.load();
  trees.set('aq', aqTrees());
  let tower: any = null;
  const night = { value: 0 };
  w.view = async (v: any) => {
    const t0 = performance.now(), k = v.f ?? 0, y = k === HOTEL_F ? HOTEL_Y : FLOORS[k];
    if (v.out && !tower) { tower = await buildAqTower(night, new Float32Array(0) as any); scene.add(tower.group); }
    trees.group.visible = !!v.out;
    // (bare: 1 shows the trees' bark without its own shades, as it was before)
    trees.group.traverse((o: any) => {
      for (const m of o.material ? [o.material].flat() : []) if (m.userData.bark ?? (m.vertexColors && m.map)) (m.userData.bark = true), m.vertexColors !== !v.bare && ((m.vertexColors = !v.bare), (m.needsUpdate = true));
    });
    const f = floor(k), others = k && k < 5 ? [k - 1, k + 1].filter((q) => q < 5) : k === 0 ? [1] : [];
    for (const q of others) floor(q);
    AQ_LIVE.ground = AQ_LIVE.upper = true;
    for (const [q, b] of built) b.group.visible = q === k || others.includes(q);
    for (const l of ln) l.g.visible = Math.abs(l.l.floor - k) < 2;
    const n = v.time > 19 || v.time < 6 ? 1 : 0;
    env.setTime(v.time ?? 13); env.snap?.(); night.value = n;
    tower?.tick(n); setInteriorGlow(n);
    scene.updateMatrixWorld(true);
    const at = ([u, h, q]: number[]) => { const [x, z] = aqWorld(u, q); return new THREE.Vector3(x, h + (k ? y : 0), z); };
    camera.fov = v.fov ?? 62; camera.updateProjectionMatrix();
    camera.position.copy(at(v.e)); camera.lookAt(at(v.t)); camera.updateMatrixWorld();
    trees.update(camera.position.x, camera.position.z);
    trees.flush();
    for (const l of layers) l.begin();
    let i = 0;
    const put = (p: any) => { const l = layers[(i * 7) % layers.length], [a, b, m] = l.rows('idle', (i++ * 0.37) % 1); l.add(0, p.x, y * (k ? 1 : 0), p.z, p.yaw, a, b, m); };
    f.staff.forEach(put);
    [...f.browse, ...f.outside].forEach((p: any, j: number) => (j * 0.618) % 1 < 0.55 && Math.hypot(p.x - camera.position.x, p.z - camera.position.z) > 1.2 && put(p));
    if (k < 5) for (let j = 0; j < 20; j++) { const u = -33 + ((j * 47) % 80), q = -1.2 - ((j * 13) % 6) * 0.1, [x, z] = aqWorld(u, q), [x1, z1] = aqWorld(u + (j % 2 ? 1 : -1), q); if (Math.hypot(x - camera.position.x, z - camera.position.z) > 2) put({ x, z, yaw: Math.atan2(x1 - x, z1 - z) }); }
    for (const l of layers) l.end();
    const [lx, lz] = aqWorld(1, 0), ly = k ? y : 0;
    setRoomLight({ x: AQ.x, z: AQ.z, ax: lx - AQ.x, az: lz - AQ.z, u0: k ? -48.8 : -36, u1: k ? 58 : 54, v0: -15.4, v1: k ? 16.7 : 12.5, y0: ly - 6, y1: ly + 10 });
    updateLampGrid(camera.position.x, camera.position.z, n);
    renderer.shadowMap.needsUpdate = true;
    for (let q = 0; q < (v.n ?? 2); q++) { renderer.info.reset(); post.render(scene, camera, env.grade); }
    return { url: canvas.toDataURL('image/jpeg', 0.92), people: i, calls: renderer.info.render.calls, tris: renderer.info.render.triangles, ms: Math.round(performance.now() - t0) };
  };
  void wellCap;
  w.ready = true;
}
boot().catch((e) => { w.err = String(e.stack ?? e); });
