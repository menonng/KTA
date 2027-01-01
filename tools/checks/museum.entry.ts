// Walks the museum's court, stairs and ways (render/museum.ts) without a browser: the real core, the
// real boxes and floors, the climbing code (play/climb.ts), a man at 1.4 m/s; builds its meshes too.
//
//   ENTRY=museum.entry.ts node tools/checks/stationhalls.mjs 4,3
//
// Heights at the ends are over PAD (null: on the land). `faults` must be 0.
import { existsSync, readFileSync } from 'node:fs';
import * as THREE from 'three';
import { GameBoot, initSync } from '../../web/src/wasm/kta_wasm.js';
import { C, Museum, PAD, U } from '../../web/src/render/museum';
import { loadTerrain, setTerrain, terrainForCore, terrainT } from '../../web/src/render/terrain';
import { Dressing } from '../../web/src/render/dressing';
import { MODEL } from '../../web/src/render/models';
import { Climb } from '../../web/src/play/climb';

type P = [number, number];
const LEGS: { name: string; way: P[]; end: number | null; from?: number; stop?: boolean }[] = [
  { name: 'square, front steps, court', way: [[4685, 3825], [4693, 3800], [4702, 3787.5], [4710.3, 3780.5], [4724, 3772], [4731, 3769], [4747, 3762.5], [4775, 3740]], end: C },
  { name: 'court, great stair, terrace', way: [[4775, 3740], [4785.9, 3700], [4785, 3686], [4785, 3669], [4790, 3645]], from: C, end: U },
  { name: 'terrace, way down behind, street', way: [[4783, 3646], [4783, 3638.2], [4857, 3635], [4857, 3625.5], [4809, 3622.5], [4809, 3617.9], [4861, 3617.4], [4861, 3611.5], [4799, 3610], [4790, 3610]], from: U, end: null },
  { name: 'street, way up behind, terrace', way: [[4792, 3610], [4861, 3611.5], [4861, 3617.4], [4809, 3617.9], [4809, 3622.5], [4857, 3625.5], [4857, 3635], [4783, 3638.2], [4783, 3646]], end: U },
  { name: 'terrace, great stair down, court, front steps down', way: [[4790, 3645], [4785, 3669], [4785, 3690], [4775, 3740], [4747, 3762.5], [4731, 3769], [4724, 3772], [4710.3, 3780.5], [4702, 3787.5], [4693, 3800], [4685, 3825]], from: U, end: null },
  { name: 'along the south front, out at the east end', way: [[4790, 3740], [4815, 3748], [5010, 3746], [5018, 3738.5], [5030, 3738]], from: C, end: null },
  { name: 'sloping way down to the pond', way: [[4800, 3761], [4812, 3761], [4848, 3761]], from: C, end: null },
  { name: 'under the drum, to the doors', way: [[4780, 3730], [4800, 3705], [4805.5, 3699]], from: C, end: C },
  { name: 'not through the body from the court', way: [[4900, 3745], [4900, 3700]], from: C, end: C, stop: true },
  { name: 'not off the terrace', way: [[4810, 3650], [4810, 3630]], from: U, end: U, stop: true },
  { name: 'not off the court', way: [[4780, 3760], [4780, 3780]], from: C, end: C, stop: true },
  { name: 'not into the court through its wall', way: [[4780, 3785], [4780, 3755]], end: null, stop: true },
];

export async function run(web: string, tc = '4,3') {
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
  const moves: any = { act: 'none', lift: 0, vy: 0, base: 0, pass: 0, gate: 0, ext: null };
  const climb = new Climb(game, moves, { free: () => true, cars: () => [], hurt: () => {}, kill: () => {}, shift: () => {}, event: () => {} }, new Float32Array(0));
  const m = (await Museum.load('seoul', { game, scene: new THREE.Scene(), climb }))!, st = m.buildNow(4800, 3740);
  let nan = 0;
  m.group.traverse((q: any) => q.isMesh && Object.values(q.geometry.attributes).forEach((a: any) => { for (const v of a.array) if (!Number.isFinite(v)) nan++; }));
  console.log('built: triangles', Math.round(st.tris), 'not finite', nan);
  const d = new Dressing({ game, scene: new THREE.Scene(), models: { set() {}, remove() {} }, model: MODEL, cars: { addParked() {} }, plan: () => null, hour: () => 13, high: true });
  await d.ensure(4790, 3740);
  console.log('its people and things:', JSON.stringify(d.stats), d.walkers(4790, 3740).length);
  const pv = () => new Float32Array(wasm.memory.buffer, game.player_ptr(), 5);
  let faults = nan ? 1 : 0;
  for (const leg of LEGS) {
    game.spawn(...leg.way[0]);
    const over = (h: number, v: Float32Array) => h + PAD - terrainT(v[0], v[2]);
    climb.pre(0, pv());
    climb.floor = leg.from === undefined ? 0 : over(leg.from, pv());
    game.set_player_floor(climb.floor);
    // (the drawn height follows the floor in its own time)
    for (let n = 0; n < 200; n++) game.step(1 / 60, 0, 0, 0);
    let i = 1, idle = 0, best = 1e9, jump = 0, prev = climb.floor, stuck = '';
    for (let n = 0; i < leg.way.length && n < 40000; n++) {
      const v = pv(), dx = leg.way[i][0] - v[0], dz = leg.way[i][1] - v[2], d = Math.hypot(dx, dz);
      if (d < 0.35) { i++; best = 1e9; continue; }
      if (d < best - 0.01) (best = d), (idle = 0);
      else if (++idle > 150) { stuck = `${d.toFixed(1)} m short of point ${i}`; break; }
      const dt = 1 / 60;
      climb.pre(dt, pv());
      if (moves.act === 'air') { moves.vy -= 9.8 * dt; moves.lift += moves.vy * dt; if (moves.lift <= 0) (moves.lift = 0), (moves.vy = 0), (moves.act = 'none'); }
      game.step(dt, 1, dx / d, dz / d);
      climb.post(pv());
      jump = Math.max(jump, Math.abs(climb.floor - prev));
      prev = climb.floor;
    }
    const v = pv(), want = leg.end === null ? 0 : over(leg.end, v);
    let bad = leg.stop ? (stuck ? '' : 'got through') : stuck;
    if (!bad && Math.abs(climb.floor - want) > 0.25) bad = `ends ${climb.floor.toFixed(2)} over the land, wanted ${want.toFixed(2)}`;
    if (!bad && jump > 0.5) bad = `a jump of ${jump.toFixed(2)} m`;
    if (bad) faults++;
    console.log(bad ? 'FAULT' : 'ok   ', leg.name, '| at', v[0].toFixed(1), v[2].toFixed(1), 'height', climb.floor.toFixed(2), 'largest step', jump.toFixed(2), bad);
  }
  console.log('faults', faults);
}
