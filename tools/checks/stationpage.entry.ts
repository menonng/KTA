// The page of stationpage.mjs: the stations alone (no street, people or cars) under the game's own
// underground light and post chain, over the whole map. See there.
import { warpCamera, liftDuring } from '../../web/src/render/terrain';
import * as THREE from 'three';
import fontUrl from 'pretendard/dist/web/static/woff2-subset/Pretendard-Bold.subset.woff2?url';
import wasmUrl from '../../web/src/wasm/kta_wasm_bg.wasm?url';
import init, { GameBoot } from '../../web/src/wasm/kta_wasm.js';
import { Q } from '../../web/src/settings';
import { Environment } from '../../web/src/render/environment';
import { Post } from '../../web/src/render/post';
import { loadBaked } from '../../web/src/render/stationbaked';
import { startStation } from '../../web/src/render/station';
import { AloftPlans } from '../../web/src/render/aloftplan';
import { buildEntrances } from '../../web/src/render/entrance';
import { installSpecularAA } from '../../web/src/render/specaa';
import { sharedKitTexture } from '../../web/src/render/kit/tex';
const w = window as any;
async function boot() {
  const T0 = performance.now(), T: any = {}, mark = (k: string) => (T[k] = Math.round(performance.now() - T0));
  const font = new FontFace('Pretendard', `url(${fontUrl})`, { weight: '700' });
  document.fonts.add(await font.load());
  const canvas = document.getElementById('view') as HTMLCanvasElement;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, stencil: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Q.supersample ?? 1);
  renderer.setSize(innerWidth, innerHeight);
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.info.autoReset = false;
  renderer.shadowMap.enabled = Q.shadow > 0;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  installSpecularAA();
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.3, 320);
  const env = new Environment(scene, renderer);
  warpCamera(camera); liftDuring(renderer);
  await init({ module_or_path: wasmUrl });
  const man = await fetch('data/seoul.tiles.json').then((r) => r.json());
  const p = new URLSearchParams(location.search);
  if (p.get('tc')) { const [x, z] = p.get('tc')!.split(',').map(Number); man.tiles = man.tiles.filter((t: any) => Math.max(Math.abs(t.ix - x), Math.abs(t.iz - z)) <= 1); }
  const parts: ArrayBuffer[] = [];
  for (const t of man.tiles) parts.push(await fetch(`data/${t.file}`).then((r) => r.arrayBuffer()));
  const head = 8 + 4 * parts.length, out = new Uint8Array(head + parts.reduce((a, b) => a + b.byteLength, 0)), dv = new DataView(out.buffer);
  out.set([0x4b, 0x54, 0x41, 0x4d]); dv.setUint32(4, parts.length, true);
  let o = head;
  parts.forEach((b, i) => { dv.setUint32(8 + 4 * i, b.byteLength, true); out.set(new Uint8Array(b), o); o += b.byteLength; });
  const gb = new GameBoot(out, 20261127, 0);
  // PLANS=key,...: these stations in their planned shape
  const keys = (p.get('plans') ?? '').split(',').filter(Boolean), texts = await Promise.all(keys.map((k) => fetch(`data/stations/${k}.json`).then((r) => r.text())));
  if (texts.length) { const no = gb.set_stations(`[${texts.join(',')}]`); if (no) console.error('left out by the core: ' + no); }
  while (!gb.step());
  const game = gb.finish();
  mark('core');
  const plans = texts.map((t) => JSON.parse(t));
  // BAKED=1: their geometry from its file (tools/checks/stationbake.mjs)
  if (p.get('baked')) for (let i = 0; i < keys.length; i++) {
    const t0 = performance.now(), b = await loadBaked(`data/stations/baked/${keys[i]}.bin`);
    if (!b) throw new Error(`no baked file for ${keys[i]}`);
    plans[i].baked = b;
    T[`load ${keys[i]}`] = Math.round(performance.now() - t0);
  }
  const sb = startStation(game, scene, plans), st = sb.station;
  sb.step(Infinity);
  // (views with `up: 1`: in the open, with the shells of the stations over the street)
  const aloft = new AloftPlans(plans, scene);
  if (!st.group.parent) scene.add(st.group);
  mark('data');
  const kt: any = sharedKitTexture();
  while (!kt.step(1000));
  mark('kit');
  (env as any).weather = 'cloudy'; env.setTime(13); env.snap?.();
  env.sky.visible = false;
  const post = new Post(renderer);
  liftDuring(post);
  (post as any).light = env.sun;
  post.setScale(Q.scale ?? 1);
  const day = { hemi: env.hemi.intensity };
  w.T = T;
  w.stops = () => st.stops.map((s: any) => `${s.name}|${s.line}`);
  let ent = false;
  w.view = async (v: any) => {
    const t0 = performance.now();
    const s: any = v.street || v.at || v.world ? null : st.stops.find((q: any) => q.name === v.s && q.line === v.l);
    if (!v.street && !v.at && !v.world && !s) return null;
    let e, t;
    if (v.street) {
      if (!ent) { ent = true; buildEntrances(game, scene, env.night); }
      const E = game.entrances(); let b = 0, bd = 1e18;
      const q = st.stops.find((r: any) => r.name === v.s && r.line === v.l) as any;
      if (!q) return null;
      for (let i = 0; i < E.length; i += 4) { const d = (E[i] - q.platform.x) ** 2 + (E[i + 1] - q.platform.z) ** 2; if (d < bd) { bd = d; b = i; } }
      const yaw = E[b + 2], c = Math.cos(yaw), n = Math.sin(yaw);
      const at = (a: number[]) => [E[b] + c * a[0] + n * a[2], a[1], E[b + 1] - n * a[0] + c * a[2]];
      e = at(v.e); t = at(v.t);
      env.setTime(13); env.sky.visible = true; scene.environmentIntensity = 1;
    } else {
      // (v.at: a place on the map, [x, floor y, z, yaw], for the passages)
      const f = v.world ? { x: 0, y: 0, z: 0, yaw: 0 } : v.at ? { x: v.at[0], y: v.at[1], z: v.at[2], yaw: v.at[3] } : s[v.w ?? 'platform'], c = Math.cos(f.yaw), n = Math.sin(f.yaw);
      const at = (a: number[]) => [f.x + c * a[0] + n * a[2], f.y + a[1], f.z - n * a[0] + c * a[2]];
      if (s?.side && (v.w ?? 'platform') === 'platform') { const X = s.hx; e = at([X - 2.0, 1.65, v.e[2]]); t = at([X - 1.3 - (v.look ?? 1), 1.55, v.t[2]]); }
      else { e = at(v.e); t = at(v.t); }
      // (main.ts under the street, underK = 1)
      env.sun.intensity = 0; env.sky.visible = false;
      if (v.up) { env.setTime(13); env.sky.visible = true; }
      else {
      env.hemi.color.set(0xf4f7fa); env.hemi.groundColor.set(0x8a8c8e); env.hemi.intensity = 1.28;
      scene.environmentIntensity = 0.45;
      }
      if (v.up) scene.environmentIntensity = 1;
    }
    camera.fov = v.fov ?? 62; camera.updateProjectionMatrix();
    camera.position.set(e[0], e[1], e[2]); camera.lookAt(t[0], t[1], t[2]); camera.updateMatrixWorld();
    st.ensure(e[0], e[2], 200);
    aloft.group.visible = !!v.up;
    if (v.up) { for (let k = 0; k < 9; k++) aloft.update(e[0], e[2], 1e9); env.sun.position.length(); renderer.shadowMap.needsUpdate = true; }
    await new Promise((r) => setTimeout(r, 700));
    const built = Math.round(performance.now() - t0);
    for (let i = 0; i < (v.n ?? 3); i++) { (st as any).showAll = true; st.update(0.001, true, e[0], e[2]); renderer.info.reset(); (post as any).render(scene, camera, (env as any).grade); }
    const r = renderer.info;
    return { url: canvas.toDataURL('image/jpeg', 0.92), calls: r.render.calls, tris: r.render.triangles, prog: r.programs!.length, tex: r.memory.textures, built, ms: Math.round(performance.now() - t0), lazy: (st as any).lazy().builds };
  };
  // What building planned station i costs the page: come near on the street, a frame at a time.
  w.cost = async (i: number) => {
    const S = (st as any).planStats()[i], frames: number[] = [], tex0 = renderer.info.memory.textures;
    const was = (st as any).showAll;
    (st as any).showAll = false;
    for (let k = 0; k < 5; k++) (st as any).update(0.001, true, 1e6, 1e6);
    const h = (st as any).holes.map((q: any) => [Math.hypot(q.cx - S.x, q.cz - S.z), q]).sort((a: any, b: any) => a[0] - b[0])[0][1];
    for (let k = 0; k < 20000; k++) {
      const t = performance.now();
      (st as any).update(0.001, false, h.cx + 3.5, h.cz + 3.5);
      frames.push(performance.now() - t);
      if ((st as any).planStats()[i].built) break;
      if (k % 20 === 0) await new Promise((r) => setTimeout(r, 0));
    }
    const q = (st as any).planStats()[i], g = st.group.children.find((c: any) => c.name === `station ${S.name}`)!;
    let calls = 0, bytes = 0, tris = 0, texB = 0;
    const seen = new Set<any>(), painted = new Set<any>();
    g.traverse((m: any) => {
      if (!m.isMesh) return;
      calls++;
      const G = m.geometry;
      for (const a of [...Object.values(G.attributes), G.index].filter(Boolean) as any[]) if (!seen.has(a)) { seen.add(a); bytes += a.array.byteLength; }
      tris += (G.index ? G.index.count : G.attributes.position.count) / 3;
      for (const x of Object.values(m.material) as any[]) if (x?.isTexture && !painted.has(x) && x.image) { painted.add(x); texB += (x.image.width ?? 0) * (x.image.height ?? 0) * (x.image.depth ?? 1) * 4; }
    });
    frames.sort((a, b) => b - a);
    const t1 = performance.now();
    (st as any).showAll = true;
    for (const c of g.children as any[]) c.frustumCulled = false;
    renderer.info.reset();
    renderer.render(scene, camera);
    renderer.getContext().finish();
    (st as any).showAll = was;
    return { name: S.name, js: Math.round(q.ms), frames: frames.length, worst: frames.slice(0, 5).map((v) => +v.toFixed(1)), meshes: calls, tris: Math.round(tris), geoMB: +(bytes / 1e6).toFixed(2), textures: painted.size, texMB: +(texB / 1e6).toFixed(1), texNew: renderer.info.memory.textures - tex0, steps: Object.entries((st as any).lazy().steps).sort((a: any, b: any) => b[1] - a[1]).slice(0, 8), painted: q.painted.map(([k, v]: any) => [k, +v.toFixed(1)]).sort((a: any, b: any) => b[1] - a[1]).slice(0, 25), paints: q.painted.length, kinds: Object.fromEntries(Object.entries(q.painted.reduce((o: any, [k, v]: any) => { const e = (o[k.replace(/ part$/, '')] ??= [0, 0]); e[0]++; e[1] += v; return o; }, {})).map(([k, v]: any) => [k, [v[0], Math.round(v[1])]]).sort((a: any, b: any) => b[1][1] - a[1][1])), firstDraw: Math.round(performance.now() - t1), parts: Object.fromEntries(Object.entries(q.parts).map(([k, v]: any) => [k, Math.round(v)]).filter(([, v]: any) => v)) };
  };
  w.ready = true;
}
boot().catch((e) => { w.err = String(e.stack ?? e); });
