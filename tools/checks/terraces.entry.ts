// Walks the terraces and steps of the hand-built landmarks without a browser: the real core, the
// real landmark boxes and surfaces, the real climbing code (play/climb.ts), a man at 1.4 m/s.
//
//   ENTRY=terraces.entry.ts node tools/checks/stationhalls.mjs 4,-3      (경복궁)
//   ENTRY=terraces.entry.ts node tools/checks/stationhalls.mjs -1,2      (국회의사당)
// OBS=<file>: writes the boxes the landmarks and grounds put in the way (PARKOBS of lanecheck).
//
// Each leg goes through points given in a landmark's own metres (x right, y back) and names the
// height over the ground expected at its end; `faults` must be 0.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { GameBoot, initSync } from '../../web/src/wasm/kta_wasm.js';
import { Landmarks } from '../../web/src/render/landmarks';
import { AssemblyGrounds } from '../../web/src/render/assembly';
import { Palace } from '../../web/src/render/palace';
import { loadTerrain, setTerrain, terrainForCore, terrainT } from '../../web/src/render/terrain';
import { Climb } from '../../web/src/play/climb';
import * as THREE from 'three';

type P = [number, number];
interface Leg { id: string; name: string; way: P[]; top: number | null }

/** Heights are over the landmark's own ground level (its first surface); null: back on the ground. */
const LEGS: Leg[] = [
  { id: 'geunjeongjeon', name: 'front steps, both terraces', way: [[0, -44], [0, -34], [0, -28]], top: 2.72 },
  { id: 'geunjeongjeon', name: 'front steps, down again', way: [[3, -28], [3, -34], [3, -46]], top: null },
  { id: 'geunjeongjeon', name: 'east steps', way: [[33, -14.6], [25.4, -14.6], [20, -14.6]], top: 2.72 },
  { id: 'geunjeongjeon', name: 'west steps', way: [[-33, 1], [-25.4, 1], [-20, 1]], top: 2.72 },
  { id: 'geunjeongjeon', name: 'back steps', way: [[0, 24], [0, 14.5], [0, 13.2]], top: 2.72 },
  { id: 'geunjeongjeon', name: 'round the upper terrace', way: [[33, -14.6], [20, -14.6], [20, 13.3], [-20, 13.3], [-20, -28.5], [3, -28.5]], top: 2.72 },
  { id: 'geunjeongjeon', name: 'round the lower terrace', way: [[0, -44], [0, -35], [3.5, -35], [26.2, -35], [26.2, 17.4], [-26.2, 17.4], [-26.2, -34.8], [-4, -34.8]], top: 1.36 },
  { id: 'geunjeongjeon', name: 'lower terrace, down the west steps', way: [[0, -44], [0, -35], [-25, -35], [-25, -14.6], [-33, -14.6]], top: null },
  { id: 'geunjeongmun', name: 'through the gate', way: [[0, -22], [0, 0]], top: Infinity },
  { id: 'geunjeongmun', name: 'and out into the court', way: [[0, 0], [0, 22]], top: null },
  { id: 'heungnyemun', name: 'through the gate', way: [[0, -22], [0, 0]], top: Infinity },
  { id: 'heungnyemun', name: 'and out', way: [[0, 0], [0, 22]], top: null },
  { id: 'gwanghwamun', name: 'up the way from the street', way: [[0, -62], [0, -30]], top: Infinity },
  { id: 'gwanghwamun', name: 'through the middle arch', way: [[0, -30], [0, 12]], top: null },
  { id: 'sejong', name: 'up to the six columns', way: [[0, -8], [0, 4]], top: 1.2 },
  { id: 'sejong', name: 'the broad stair, the deck, along the side columns', way: [[-50, 3], [-50, 30], [-39, 30], [-34, 30]], top: 5.6 },
  { id: 'sejong', name: 'along the front of the smaller hall', way: [[-104, -5], [-60, -5]], top: null },
  { id: 'kyobo', name: 'into the loggia, under the board', way: [[-15.5, -8], [-15.5, 5.5]], top: null },
  { id: 'jongno', name: 'up to the door', way: [[-32, -16], [-24, -9]], top: null },
  { id: 'assembly', name: 'front steps', way: [[5, -101], [5, -60]], top: 5 },
  { id: 'assembly', name: 'side steps', way: [[112, 3], [78, 3]], top: 5 },
  { id: 'assembly', name: 'to the back door', way: [[7, 97], [7, 72]], top: 0 },
  { id: 'assembly', name: 'the street under the front', way: [[60, -78], [-60, -78]], top: null },
  { id: 'assembly', name: 'in at the gate, up the walk, round the fountain, up the steps', way: [[-38, -400], [-38, -330], [-6, -318], [-6, -245], [-14, -222], [-6, -198], [-6, -112], [-5, -101], [-5, -60]], top: 5 },
  { id: 'nalibrary', name: 'front steps', way: [[3, -54], [3, -38]], top: 2.2 },
];

export async function run(web: string, tc = '4,-3') {
  const D = `${web}/public/`;
  (globalThis as any).fetch = async (u: string) => {
    const f = D + u;
    if (!existsSync(f)) return { ok: false, status: 404 };
    const b = readFileSync(f);
    return { ok: true, status: 200, json: async () => JSON.parse(b.toString('utf8')), text: async () => b.toString('utf8'), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) };
  };
  const wasm: any = initSync({ module: readFileSync(`${web}/src/wasm/kta_wasm_bg.wasm`) });
  const [ix, iz, r = 1] = tc.split(',').map(Number);
  const parts = JSON.parse(readFileSync(`${D}data/seoul.tiles.json`, 'utf8')).tiles.filter((t: any) => Math.max(Math.abs(t.ix - ix), Math.abs(t.iz - iz)) <= r).map((t: any) => readFileSync(`${D}data/${t.file}`));
  const head = 8 + 4 * parts.length, out = new Uint8Array(head + parts.reduce((a: number, b: any) => a + b.length, 0)), dv = new DataView(out.buffer);
  out.set([0x4b, 0x54, 0x41, 0x4d]);
  dv.setUint32(4, parts.length, true);
  let o = head;
  parts.forEach((b: any, i: number) => (dv.setUint32(8 + 4 * i, b.length, true), out.set(b, o), (o += b.length)));
  const gb = new GameBoot(out, 20261127, 0), land = (await loadTerrain('data/seoul.terrain.bin'))!;
  gb.set_land(...terrainForCore(land));
  while (!gb.step());
  const game = gb.finish();
  setTerrain(land);
  game.set_terrain(...terrainForCore(land));
  const boxes: number[] = [], add = game.add_obstacles.bind(game);
  game.add_obstacles = (b: Float32Array) => (boxes.push(...b), add(b));
  const lms = new Landmarks(game);
  const list = await lms.load('seoul');
  const moves: any = { act: 'none', lift: 0, vy: 0, base: 0, pass: 0, gate: 0, ext: null };
  const climb = new Climb(game, moves, { free: () => true, cars: () => [], hurt: () => {}, kill: () => {}, shift: () => {}, event: () => {} }, new Float32Array(0));
  climb.providers.push((x, z) => lms.surfaces(x, z));
  if (!process.env.NOPALACE) await Palace.load('seoul', { game, scene: new THREE.Scene(), climb });
  await AssemblyGrounds.load('seoul', { game, scene: new THREE.Scene() });
  if (process.env.OBS) writeFileSync(process.env.OBS, boxes.map((v) => v.toFixed(3)).join(' '));
  const pv = () => new Float32Array(wasm.memory.buffer, game.player_ptr(), 5);
  let faults = 0, legs = 0;
  if (process.env.LINE) {
    const [x, z, x1, z1] = process.env.LINE.split(',').map(Number), L = Math.hypot(x1 - x, z1 - z);
    let f = 0;
    for (let i = 0; i <= L * 5; i++) {
      const px = x + ((x1 - x) * i) / L / 5, pz = z + ((z1 - z) * i) / L / 5;
      game.place_player(px, pz, 0, 1.4);
      climb.pre(0.016, pv());
      f = climb.support(px, pz, f).top;
      if (i % 4 === 0) console.log(px.toFixed(1), pz.toFixed(1), 'floor', f.toFixed(2), 'over it', climb.surfaces().filter((q) => px > q.x0 && px < q.x1 && pz > q.z0 && pz < q.z1).map((q) => climb.support(px, pz, 20).top.toFixed(2)).slice(0, 1), climb.surfaces().length, game.resolve_circle(px, pz, 0.3).slice(0, 2).join());
    }
  }
  for (const leg of LEGS) {
    const l = list.find((q) => q.id === leg.id);
    if (!l || Math.abs(l.x / 1000 - 0.5 - ix) > r + 0.4 || Math.abs(l.z / 1000 - 0.5 - iz) > r + 0.4) continue;
    legs++;
    const c = Math.cos(l.yaw), n = Math.sin(l.yaw), at = ([x, y]: P): P => [l.x + x * c - y * n, l.z - x * n - y * c];
    const way = leg.way.map(at), seen: number[] = [];
    // (a start up on something: put there at that height by walking in from the last leg is not needed, the climb code finds it)
    game.spawn(...way[0]);
    climb.pre(0, pv());
    const start = Math.max(0, ...climb.surfaces().filter((s) => way[0][0] > s.x0 && way[0][0] < s.x1 && way[0][1] > s.z0 && way[0][1] < s.z1).map((s) => (leg.top === null ? climb.support(...way[0], 20).top : 0)));
    climb.floor = start;
    game.set_player_floor(start);
    let i = 1, idle = 0, best = 1e9, steps = 0, high = 0, jump = 0, bad = '';
    let prev = start;
    while (i < way.length && steps++ < 20000) {
      const v = pv(), dx = way[i][0] - v[0], dz = way[i][1] - v[2], d = Math.hypot(dx, dz);
      if (d < 0.25) {
        i++;
        best = 1e9;
        continue;
      }
      if (d < best - 0.01) (best = d), (idle = 0);
      else if (++idle > 120) {
        bad = `stuck ${[v[0], v[2]].map((q) => q.toFixed(1))} at ${climb.floor.toFixed(2)}, ${d.toFixed(1)} m short of point ${i}`;
        break;
      }
      const dt = 1 / 60;
      climb.pre(dt, pv());
      if (moves.act === 'air') {
        moves.vy -= 9.8 * dt;
        moves.lift += moves.vy * dt;
        if (moves.lift <= 0) (moves.lift = 0), (moves.vy = 0), (moves.act = 'none');
      }
      game.step(dt, 1, dx / d, dz / d);
      climb.post(pv());
      jump = Math.max(jump, Math.abs(climb.floor - prev));
      prev = climb.floor;
      high = Math.max(high, climb.floor);
      if (steps % 40 === 0) seen.push(+climb.floor.toFixed(2));
    }
    const v = pv(), end = climb.floor, ground = terrainT(v[0], v[2]);
    const pad = (lms as any).pads.get(l.id) as number, want = leg.top === null ? 0 : leg.top === Infinity ? null : Math.max(0, leg.top + pad - ground);
    if (!bad && want !== null && Math.abs(end - want) > 0.25) bad = `ends at ${end.toFixed(2)}, wanted ${want.toFixed(2)}`;
    if (!bad && want === null && end < 0.1) bad = `ends at ${end.toFixed(2)}, wanted to be up on it`;
    if (!bad && jump > 0.5) bad = `a jump of ${jump.toFixed(2)} m`;
    if (bad) faults++;
    console.log(bad ? 'FAULT' : 'ok   ', leg.id, '|', leg.name, '| end', end.toFixed(2), 'highest', high.toFixed(2), 'largest step', jump.toFixed(2), bad, process.env.TRACE || bad ? seen.join(' ') : '');
  }
  console.log('legs', legs, 'faults', faults);
}
