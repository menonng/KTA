// The places filled in from photographs (render/dressing) without a browser: every scene is built
// (meshes, triangles, longest step), nobody of it stands in something solid, and a man walks
// through it with the real core.
//
//   ENTRY=dressing.entry.ts node tools/checks/stationhalls.mjs 3,3      (용산; 1,5: 노량진)
//
// `faults` must be 0.
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { initSync } from '../../web/src/wasm/kta_wasm.js';
import { boot } from './stationhalls.entry';
import { Dressing, SITES } from '../../web/src/render/dressing';
import { onMap, type Frame } from '../../web/src/render/dressing/kit';
import * as yongsan from '../../web/src/render/dressing/yongsan';
import { MODEL } from '../../web/src/render/models';
import { SurfacePlans } from '../../web/src/render/surfaceplan';

type P = [number, number];
/** Ways through each scene, in its own frame, on the street's level. */
const WAYS: { frame: Frame; at: P; name: string; way: P[] }[] = [
  { frame: yongsan.FRAME, at: [-20, 0], name: 'from the foot of the steps to the shelters', way: [[-1.5, 0], [-20, 0], [-42.5, 0]] },
  { frame: yongsan.FRAME, at: [-20, 0], name: 'round the great post', way: [[-4, -1.5], [-8, -1.5], [-16, -5], [-16, -10], [-12, -11.5], [-5.5, -8], [-4, -2]] },
  { frame: yongsan.FRAME, at: [-20, 0], name: 'along the wall and between booth and post', way: [[-3, -7.5], [-9, -13.8], [-26, -14], [-33, -21.6], [-44, -23.5]] },
  { frame: yongsan.FRAME, at: [-20, 0], name: 'from the shelter through the gap to the crossing', way: [[-38, -4], [-56, -16], [-59.5, -27.5]] },
  { frame: yongsan.FRAME, at: [-20, 0], name: 'past the pomegranate side, under the drum', way: [[-2, 5], [-9, 5.5], [-9, 11], [-30, 20]] },
];

export async function run(web: string, tc = '3,3') {
  const { game } = boot(web, tc), wasm: any = initSync({ module: readFileSync(`${web}/src/wasm/kta_wasm_bg.wasm`) });
  const D = `${web}/public/data/stations`, texts = JSON.parse(readFileSync(`${D}/index.json`, 'utf8')).filter((q: any) => q.ready).map((q: any) => readFileSync(`${D}/${q.key}.json`, 'utf8')) as string[];
  const scene = new THREE.Scene(), under: number[] = [], boxes: number[] = [], add = game.add_obstacles.bind(game);
  new SurfacePlans(texts.map((t) => JSON.parse(t)), scene, game);
  game.add_obstacles = (b: Float32Array) => (boxes.push(...b), add(b));
  const addU = game.add_under_boxes.bind(game);
  game.add_under_boxes = (b: Float32Array) => (under.push(...b), addU(b));
  const d = new Dressing({ game, scene, models: { set() {}, remove() {} }, model: MODEL, cars: { addParked() {} }, plan: (n) => texts.map((t) => JSON.parse(t)).find((q) => q.name === n), hour: () => 13, high: true });
  let faults = 0;
  const size = Number(tc.split(',')[2] ?? 1) + 0.5, near = ([x, z]: P) => Math.abs(x / 1000 - 0.5 - Number(tc.split(',')[0])) < size && Math.abs(z / 1000 - 0.5 - Number(tc.split(',')[1])) < size;
  const ways = WAYS.filter((w) => near(onMap(w.frame, ...w.at)));
  for (const { x, z, id } of SITES.filter((q) => near([q.x, q.z]))) {
    const s = id;
    await d.ensure(x, z);
    let tris = 0, meshes = 0;
    d.group.traverse((q) => { const m = q as THREE.Mesh; if (m.isMesh) { meshes++; tris += m.geometry.getAttribute('position').count / 3 * ((m as THREE.InstancedMesh).count ?? 1); } });
    console.log('scene at', s, 'meshes', meshes, 'triangles', Math.round(tris), 'boxes', boxes.length / 6, 'on its level', under.length / 10, 'people', d.walkers(x, z).length, JSON.stringify(d.stats));
    for (let k = 0; k < 900; k++) {
      d.update(0.2, x, z);
      for (const w of d.walkers(x, z)) for (let i = 0; i < boxes.length; i += 6) {
        const a = w.x - boxes[i], b = w.z - boxes[i + 1], c = Math.cos(boxes[i + 2]), n = Math.sin(boxes[i + 2]);
        if (w.y < boxes[i + 5] - 0.5 && Math.abs(a * c - b * n) < boxes[i + 3] + 0.12 && Math.abs(a * n + b * c) < boxes[i + 4] + 0.12 && !(w as any).told) { (w as any).told = 1; faults++; console.log('FAULT somebody in a box', w.seed, w.x.toFixed(1), w.z.toFixed(1), 'box', [...boxes.slice(i, i + 6)].map((v) => v.toFixed(1)).join()); }
      }
    }
  }
  const pv = () => new Float32Array(wasm.memory.buffer, game.player_ptr(), 5);
  for (const w of ways) {
    const way = w.way.map((q) => onMap(w.frame, ...q));
    game.spawn(...way[0]);
    let i = 1, idle = 0, best = 1e9, bad = '';
    for (let n = 0; i < way.length && n < 20000; n++) {
      const v = pv(), dx = way[i][0] - v[0], dz = way[i][1] - v[2], l = Math.hypot(dx, dz);
      if (l < 0.3) { i++; best = 1e9; continue; }
      if (l < best - 0.01) (best = l), (idle = 0);
      else if (++idle > 180) { bad = `stuck ${l.toFixed(1)} m short of point ${i}, at ${v[0].toFixed(1)}, ${v[2].toFixed(1)}`; break; }
      game.step(1 / 60, 1, dx / l, dz / l);
    }
    if (bad) faults++;
    console.log(bad ? 'FAULT' : 'ok   ', w.name, bad);
  }
  console.log('faults', faults);
}
