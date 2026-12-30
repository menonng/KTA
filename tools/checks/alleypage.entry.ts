// The page of alleypage.mjs: a street alone (buildings, ground, signs, street furniture and the alley
// layers; no people, cars or shop insides) under the game's own light and post chain. See there.
import * as THREE from 'three';
import fontUrl from 'pretendard/dist/web/static/woff2-subset/Pretendard-Bold.subset.woff2?url';
import wasmUrl from '../../web/src/wasm/kta_wasm_bg.wasm?url';
import init, { GameBoot } from '../../web/src/wasm/kta_wasm.js';
import { Q } from '../../web/src/settings';
import { Environment } from '../../web/src/render/environment';
import { Post } from '../../web/src/render/post';
import { loadTextures } from '../../web/src/render/textures';
import { buildWorld } from '../../web/src/render/world';
import { buildEntrances } from '../../web/src/render/entrance';
import { buildSigns, loadSignTexture, SignView } from '../../web/src/render/signs';
import { SurfaceDecals } from '../../web/src/render/surfacedecals';
import { PropStreamer, buildStreetDetails } from '../../web/src/render/props';
import { ModelLayer } from '../../web/src/render/models';
import { Kit } from '../../web/src/render/kit';
import { updateVeg } from '../../web/src/render/seasonveg';
import { CarLayer } from '../../web/src/render/traffic';
import { loadCarModels } from '../../web/src/render/cars';
import { AlleyProps } from '../../web/src/render/alleyprops';
import { Plinths } from '../../web/src/render/plinths';
import { installSpecularAA } from '../../web/src/render/specaa';
import { installShadowLookups, installUltraMaterials } from '../../web/src/render/ultramat';
import { installTopSnow } from '../../web/src/render/topsnow';
import { installLampLighting, updateLampGrid } from '../../web/src/render/lampgrid';
import { RELIEF } from '../../web/src/render/relief';
import { loadTerrain, terrainForCore, setTerrain, setCorePad, setCoreWallPad, warpCamera, liftDuring, liftWith } from '../../web/src/render/terrain';
const w = window as any;
async function boot() {
  const T0 = performance.now(), T: any = {}, mark = (k: string) => (T[k] = Math.round(performance.now() - T0));
  const font = new FontFace('Pretendard', `url(${fontUrl})`, { weight: '700' });
  document.fonts.add(await font.load());
  const canvas = document.getElementById('view') as HTMLCanvasElement;
  installLampLighting(Q.shader >= 1);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, stencil: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Q.supersample ?? 1);
  renderer.setSize(innerWidth, innerHeight);
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.info.autoReset = false;
  renderer.shadowMap.enabled = Q.shadow > 0;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  installSpecularAA();
  installShadowLookups();
  installUltraMaterials(renderer);
  installTopSnow();
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.3, Q.far);
  const env = new Environment(scene, renderer);
  RELIEF.uSunL.value = env.sunDirection;
  const json = (f: string) => fetch(`data/seoul.${f}.json`).then((r) => r.json());
  const wasm = await init({ module_or_path: wasmUrl });
  const p = new URLSearchParams(location.search);
  const man = await json('tiles');
  const [tx, tz] = (p.get('tc') ?? '0,0').split(',').map(Number);
  man.tiles = man.tiles.filter((t: any) => Math.max(Math.abs(t.ix - tx), Math.abs(t.iz - tz)) <= 1);
  const parts: ArrayBuffer[] = await Promise.all(man.tiles.map((t: any) => fetch(`data/${t.file}`).then((r) => r.arrayBuffer())));
  const head = 8 + 4 * parts.length, out = new Uint8Array(head + parts.reduce((a, b) => a + b.byteLength, 0)), dv = new DataView(out.buffer);
  out.set([0x4b, 0x54, 0x41, 0x4d]);
  dv.setUint32(4, parts.length, true);
  let o = head;
  parts.forEach((b, i) => { dv.setUint32(8 + 4 * i, b.byteLength, true); out.set(new Uint8Array(b), o); o += b.byteLength; });
  const gb = new GameBoot(out, 20261127, 0);
  const land = await loadTerrain('data/seoul.terrain.bin');
  if (land) gb.set_land(...terrainForCore(land));
  // (the stations that show in the game: their exits stand where the plans put them)
  const ix = (await fetch('data/stations/index.json').then((r) => r.json())).filter((s: any) => s.ready);
  const plans = await Promise.all(ix.map((s: any) => fetch(`data/stations/${s.key}.json`).then((r) => r.text())));
  if (plans.length) gb.set_stations(`[${plans.join(',')}]`);
  const real = await json('realuse');
  gb.set_real_uses(new Float32Array(real.flat));
  gb.set_grounds(new Float32Array(real.grounds ?? []));
  while (!gb.step());
  const game = gb.finish();
  if (land) {
    setTerrain(land);
    const [h, t] = terrainForCore(land);
    game.set_terrain(h, t);
    setCorePad((x, z) => game.pad_of(x, z));
    setCoreWallPad((x, z) => game.pad_at(x, z));
  }
  warpCamera(camera); liftDuring(renderer); liftWith(env.sky);
  mark('core');
  const tex = await loadTextures(renderer);
  const world = buildWorld(game, wasm.memory, scene, env.night, tex, { uTop: env.uniforms.uTop, uHorizon: env.uniforms.uHorizon });
  buildEntrances(game, scene, env.night);
  const docs = await Promise.all(['complexes', 'uses', 'campus'].map((f) => json(f).catch(() => null)));
  game.settle_signs(new Float32Array(docs[0]?.flat ?? []), new Float32Array(docs[1]?.restyle ?? []), new Float32Array(docs[2]?.flat ?? []));
  const atlas = await json('signs');
  const signs = buildSigns(atlas, SignView.all(game.signs()), env.night);
  signs.setBuildings(game);
  scene.add(signs.group);
  signs.setTexture((await loadSignTexture(renderer, atlas.pages, atlas.prefix)).tex);
  buildStreetDetails(game, scene, env.night);
  const props = new PropStreamer(game, wasm.memory, scene, env.night);
  const models = new ModelLayer(renderer);
  scene.add(models.group);
  props.models = models;
  const kit = new Kit(game, 230, env.night);
  scene.add(kit.group);
  props.kit = kit.sink;
  await models.load();
  mark('models');
  const decals = Q.relief >= 2 ? new SurfaceDecals() : null;
  decals?.build(game, scene);
  // (the walls under houses lifted on a slope: without them the fronts seem to float)
  const plinths = Plinths.load(game, scene);
  await loadCarModels(renderer, env.night);
  const cars = new CarLayer(env.night, new Float32Array(game.parked_cars()));
  scene.add(cars.group);
  const alley = await AlleyProps.load({ game, scene, renderer, kitLayer: kit.layer, kitProps: (fn) => (kit as any).alley.setModels(fn), season: () => 'autumn', addCar: (c) => cars.addParked(c) });
  mark('alley');
  (env as any).weather = 'clear';
  world.stream.far = Q.far + 150;
  world.stream.near = 500;
  const post = new Post(renderer);
  liftDuring(post);
  (post as any).light = env.sun;
  post.setScale(Q.scale ?? 1);
  w.T = T;
  w.game = game; w.alley = alley; w.scene = scene;
  w.view = async (v: any) => {
    const t0 = performance.now(), [ex, ey, ez] = v.eye, [ax, ay, az] = v.to;
    updateVeg(332); // (28 November, the date the pictures are compared at)
    env.setTime(v.h ?? 13);
    env.snap();
    models.setNight(env.night.value);
    camera.fov = v.fov ?? 60;
    camera.updateProjectionMatrix();
    camera.position.set(ex, ey, ez);
    camera.lookAt(ax, ay, az);
    camera.updateMatrixWorld();
    env.follow(ax, az);
    world.stream.update(ex, ez, Infinity);
    for (let i = 0; i < 40; i++) signs.update(ex, ez, 50);
    props.update(ex, ez, 0, true);
    for (let i = 0; i < 40; i++) plinths.update(ex, ez);
    models.flush();
    models.update(ex, ez);
    kit.flush(camera.position);
    for (let i = 0; i < 60; i++) decals?.update(ex, ez);
    kit.flush(camera.position);
    // (after the kit: the poles and doors are read from it)
    alley.flush(camera.position);
    for (let i = 0; i < 31; i++) alley.update(camera.position);
    cars.update(ex, ez, [], env.night.value, camera);
    updateLampGrid(ex, ez, env.night.value);
    await new Promise((r) => setTimeout(r, 400));
    const built = Math.round(performance.now() - t0);
    for (let i = 0; i < (v.n ?? 3); i++) {
      post.atmo.lut = env.lut.texture;
      post.atmo.density = env.fog.density;
      post.atmo.falloff = env.fog.falloff;
      post.atmo.fogScale = 1 - 0.7 * env.night.value;
      post.atmo.glow.setRGB(0.016, 0.0105, 0.007).multiplyScalar(env.night.value);
      renderer.shadowMap.needsUpdate = i === 0;
      renderer.info.reset();
      post.render(scene, camera, env.grade);
    }
    const r = renderer.info;
    return { url: canvas.toDataURL('image/jpeg', 0.92), calls: r.render.calls, tris: r.render.triangles, prog: r.programs!.length, tex: r.memory.textures, built, ms: Math.round(performance.now() - t0), alley: { ...alley.stats, dress: alley.dress?.info() } };
  };
  /** Which mesh is at each point of the last view (0..1 from the upper left)? Hides one at a time. */
  w.probe = (pts: [number, number][]) => {
    const gl = renderer.getContext(), rt = new THREE.WebGLRenderTarget(800, 450), px = new Uint8Array(4);
    const read = () => {
      renderer.setRenderTarget(rt);
      renderer.clear();
      renderer.render(scene, camera);
      const o = pts.map(([x, y]) => (gl.readPixels(Math.round(x * 800), Math.round((1 - y) * 450), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px), px.join()));
      renderer.setRenderTarget(null);
      return o;
    };
    const base = read(), hit = pts.map(() => '');
    const walk = (list: THREE.Object3D[], path: string) => {
      for (const o of list) {
        if (!o.visible) continue;
        o.visible = false;
        const now = read();
        o.visible = true;
        const at = now.map((v, i) => v !== base[i]);
        if (!at.some((v) => v)) continue;
        const name = `${path}/${o.name || o.type}`;
        at.forEach((v, i) => v && (hit[i] = name));
        walk(o.children, name);
      }
    };
    walk(scene.children, '');
    return hit;
  };
  w.ready = true;
}
boot().catch((e) => { w.err = String(e.stack ?? e); });
