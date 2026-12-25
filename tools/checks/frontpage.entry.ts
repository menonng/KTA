// The page of frontpage.mjs: the surveyed fronts (web/src/render/fronts/) alone under a plain sky.
import * as THREE from 'three';
import { RoomEnvironment } from '../../web/node_modules/three/examples/jsm/environments/RoomEnvironment.js';
import { buildCell, assemble, parts, site, OWN } from '../../web/src/render/fronts/cell';
import { bannerStand, unit } from '../../web/src/render/fronts/build';
import { rng, startTexture } from '../../web/src/render/fronts/tex';
import type { FrontsDoc, Surveyed } from '../../web/src/render/fronts/data';
import { inPoly } from '../../web/src/render/fronts/data';

declare global { interface Window { ready?: boolean; err?: string; T?: unknown; view(v: { e: number[]; t: number[]; fov?: number; night?: boolean; w?: number; h?: number }): unknown } }
void (async () => {
  const doc = (await (await fetch('data/seoul.fronts.json')).json()) as FrontsDoc;
  const outl = (await (await fetch('outlines.json')).json()) as { id: number; h: number; pts: [number, number][] }[];
  const list: Surveyed[] = doc.rows.flatMap((row) => outl.filter((b) => inPoly(b.pts, ...row.at)).slice(0, 1).map((b) => ({ row, ...b })));
  const R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, canvas: document.getElementById('view') as HTMLCanvasElement });
  R.toneMapping = THREE.ACESFilmicToneMapping;
  R.shadowMap.enabled = true;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 600);
  scene.environment = new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment()).texture;
  const sun = new THREE.DirectionalLight(0xfff2e0, 3), hemi = new THREE.HemisphereLight(0xcfe0f5, 0x9a8f80, 1);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  Object.assign(sun.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 1, far: 300 });
  sun.shadow.normalBias = 0.03;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(600, 600).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x9a7f70, roughness: 0.9 }));
  floor.position.set(-300, 0, 440);
  floor.receiveShadow = true;
  scene.add(floor, sun, sun.target, hemi);
  const T: Record<string, unknown> = { rows: `${list.length}/${doc.rows.length}` };
  const time = <V,>(g: Generator<void, V>, k: string): V => {
    let max = 0, n = 0;
    const t0 = performance.now();
    for (;;) {
      const t = performance.now(), q = g.next();
      max = Math.max(max, performance.now() - t);
      n++;
      if (q.done) return (T[k] = `${Math.round(performance.now() - t0)} ms, ${n} steps, longest ${max.toFixed(1)}`), q.value;
    }
  };
  const tex = startTexture(512);
  time(tex.run(), 'texture');
  const cells = new Map<string, Surveyed[]>();
  for (const s of list) {
    const k = String(Math.floor(s.row.at[1] / 60));
    cells.set(k, [...(cells.get(k) ?? []), s]);
  }
  for (const [k, l] of cells) {
    const c = time(buildCell(l, tex.tex, 512, { pave: () => 0, free: () => true }, 'surface:fronts'), `cell ${k} (${l.length})`);
    T[`tris ${k}`] = c.tris;
    scene.add(c.group);
  }
  // the city's fronts, every glazed trade in three makes, along z = 1000 from x = 1000
  {
    const P = parts(), S = site(P, 0, null as never, [], [], { pave: () => 0, free: () => true });
    const K = ['cafe', 'food', 'wear', 'bakery', 'cvs', 'salon', 'pub', 'books', 'office', 'pharmacy', 'laundry', 'cosmetics', 'stair', 'souvenir'], M = ['timber', 'steel', 'alu', 'bare', 'fold'];
    const C: Record<string, string> = { timber: '#7a4a2b', steel: '#26282b', alu: '#c4c8ca', bare: '#2a2b2e', fold: '#4a3022' };
    for (let j = 0; j < 3; j++) K.forEach((k, i) => {
      const j0 = M[(i + j * 2) % 5], z = 1000 + j * 40, x = 1000 + i * 5.2;
      for (const g = unit(S, { a: [x, z], b: [x + 5, z], nx: 0, nz: 1, len: 5 }, { w: 5, h: 3, body: ['stone', '#b9b5ad'], u: [] }, { k, w: 5, s: 'none', g: [], j: j0, f: C[j0], lid: 2.75 }, 0, 5, 3, 3.5, rng(77 + i * 13 + j * 999)); !g.next().done; );
      T[k] = Math.max(Number(T[k] ?? 0), Object.values(P).reduce((a, m) => a + m.tris, 0));
    });
    P.skin.frame(1050, 1040, 0, 1);
    bannerStand(S, 0, 0.75, 0, 5.2, rng(5));
    const c = time(assemble(P, null, tex.tex, 'surface:cityfronts', { gaps: [], solids: [], x: 0, z: 0 }), 'city parts');
    T['tris city parts (42)'] = c.tris;
    scene.add(c.group);
  }
  window.T = T;
  window.view = (v) => {
    R.setSize(v.w ?? 1600, v.h ?? 900, false);
    cam.aspect = (v.w ?? 1600) / (v.h ?? 900);
    cam.fov = v.fov ?? 60;
    cam.updateProjectionMatrix();
    cam.position.set(v.e[0], v.e[1], v.e[2]);
    cam.lookAt(v.t[0], v.t[1], v.t[2]);
    sun.target.position.set(v.t[0], 0, v.t[2]);
    sun.position.set(v.t[0] + 60, 90, v.t[2] + 70);
    sun.intensity = v.night ? 0 : 3;
    hemi.intensity = v.night ? 0.12 : 1;
    scene.environmentIntensity = v.night ? 0.06 : 0.45;
    scene.background = new THREE.Color(v.night ? 0x10131c : 0xa9c4e0);
    OWN.value = v.night ? 0.75 : 0.3;
    R.render(scene, cam);
    return { url: R.domElement.toDataURL('image/jpeg', 0.9), calls: R.info.render.calls, tris: R.info.render.triangles };
  };
  window.ready = true;
})().catch((e) => (window.err = String((e as Error).stack ?? e)));
