// The checks of alleydress.mjs (bundled and run in Node; see there).
import { GameBoot, initSync, type Game } from '../../web/src/wasm/kta_wasm.js';
import { loadTerrain, setTerrain, terrainForCore, setCorePad, setCoreWallPad } from '../../web/src/render/terrain';
import { AlleyProps } from '../../web/src/render/alleyprops';
import { AlleyDress, type Dress } from '../../web/src/render/alleydress';
import { StreetSet } from '../../web/src/render/streetset';

interface Env { ix: number; iz: number; r: number; env: Record<string, string | undefined>; readFile(f: string): Uint8Array; writeFile(f: string, s: string): void }

export async function run(e: Env): Promise<number> {
  const json = (f: string) => JSON.parse(new TextDecoder().decode(e.readFile(`public/data/${f}`)));
  const core = initSync({ module: e.readFile('src/wasm/kta_wasm_bg.wasm') });
  const man = json('seoul.tiles.json') as { tiles: { file: string; ix: number; iz: number }[] };
  const parts = man.tiles.filter((t) => Math.max(Math.abs(t.ix - e.ix), Math.abs(t.iz - e.iz)) <= e.r).map((t) => e.readFile(`public/data/${t.file}`));
  const bin = new Uint8Array(8 + 4 * parts.length + parts.reduce((a, b) => a + b.length, 0));
  const dv = new DataView(bin.buffer);
  bin.set([0x4b, 0x54, 0x41, 0x4d]);
  dv.setUint32(4, parts.length, true);
  let o = 8 + 4 * parts.length;
  parts.forEach((b, i) => (dv.setUint32(8 + 4 * i, b.length, true), bin.set(b, o), (o += b.length)));
  const gb = new GameBoot(bin, 20261127, 0);
  const td = (await loadTerrain('data/seoul.terrain.bin'))!;
  gb.set_land(...terrainForCore(td));
  gb.set_real_uses(new Float32Array((json('seoul.realuse.json') as { flat: number[] }).flat));
  while (!gb.step());
  const game: Game = gb.finish();
  setTerrain(td);
  game.set_terrain(...terrainForCore(td));
  setCorePad((x, z) => game.pad_of(x, z));
  setCoreWallPad((x, z) => game.pad_at(x, z));

  // the planner without its textures and meshes
  /* eslint-disable @typescript-eslint/no-explicit-any */
  const dress = Object.create(AlleyDress.prototype) as any;
  dress.stats = { scenes: {}, meshMs: 0 };
  let tris = 0;
  const cells: Record<string, number[]> = {};
  dress.finish = function* (d: Dress) {
    let n = 0;
    for (const k of ['solid', 'wall', 'ground', 'bulb'] as const) {
      yield;
      const t0 = performance.now();
      const g = d[k].build();
      dress.stats.meshMs = Math.max(dress.stats.meshMs, performance.now() - t0);
      if (g) (n += g.index!.count / 3), (cells[k] ??= [0]), (cells[k][0] += g.index!.count / 3);
    }
    tris += n;
  };
  const make = () => {
    const a = Object.create(AlleyProps.prototype) as any;
    // (props stay solid in the core: not here, or a second build would stand beside the first)
    const core = new Proxy(game, { get: (g, k) => (k === 'add_obstacles' ? () => {} : typeof (g as any)[k] === 'function' ? (g as any)[k].bind(g) : (g as any)[k]) });
    Object.assign(a, { d: { game: core }, bigs: new Map(), done: new Map(), segCache: new Map(), winter: false, dress, stats: { boxes: 0, props: 0 }, rej: { notAlley: 0, angle: 0, gap: 0, walls: 0, draw: 0, room: 0, traffic: 0, clash: 0, contact: 0, step: 0 } });
    return a;
  };
  if (e.env.AT) {
    // what the core puts near a place: model and kit records, and its own primitives by material
    const [x, z, r] = e.env.AT.split(',').map(Number);
    const c = [Math.floor(x / 128), Math.floor(z / 128)] as const, f = game.prop_cell_instances(...c);
    for (let i = 0; i + 7 < f.length; i += 8) if (Math.hypot(f[i + 1] - x, f[i + 3] - z) < r) console.log('record', Array.from(f.slice(i, i + 8), (v) => +v.toFixed(2)).join(' '));
    const d = game.build_prop_cell(...c), mem = core.memory.buffer;
    const pos = new Float32Array(mem, d[0], d[1]), col = new Uint8Array(mem, d[4], d[5]);
    const seen = new Set<string>();
    for (let v = 0; v < pos.length / 3; v++) if (Math.hypot(pos[v * 3] - x, pos[v * 3 + 2] - z) < r) seen.add(`layer ${254 - col[v * 4 + 3]} colour ${col.slice(v * 4, v * 4 + 3).join()}`);
    for (const l of seen) console.log('primitive', l);
    return 0;
  }
  if (e.env.ROADS) {
    const [x, z, r] = e.env.ROADS.split(',').map(Number);
    for (const s of make().roadsAround(x, z, r)) console.log(`kind ${s.kind} w ${s.w.toFixed(1)}  ${s.ax.toFixed(1)},${s.az.toFixed(1)} -> ${s.bx.toFixed(1)},${s.bz.toFixed(1)}`);
    return 0;
  }
  if (e.env.STREETS) return streets(e, game, man.tiles);
  const a = make();
  const slices: number[] = [], look: number[] = [];
  const SIZE = +(e.env.TILE ?? 1000);
  const keys: [number, number][] = [];
  for (let cx = Math.floor((e.ix * SIZE) / 48); cx < ((e.ix + 1) * SIZE) / 48; cx++) for (let cz = Math.floor((e.iz * SIZE) / 48); cz < ((e.iz + 1) * SIZE) / 48; cz++) keys.push([cx, cz]);
  const sum = (d: Dress) => JSON.stringify([d.recs, d.lamps, d.solid.q, d.wall.q, d.ground.q, Array.from((d.wall as any).p.slice(0, 60))]);
  const names: number[] = [];
  let bad = 0, props = 0, lamps = 0;
  const first = new Map<string, string>();
  const finish = dress.finish;
  dress.finish = (d: Dress) => (first.set(cur, sum(d)), finish(d));
  let cur = '';
  for (const [cx, cz] of keys) {
    cur = `${cx},${cz}`;
    // (the core's lookups of roads and buildings for the cell are their own cost)
    const t1 = performance.now();
    a.segsOf(cx, cz), a.buildingsIn(cx, cz);
    look.push(performance.now() - t1);
    const g = a.build(cx, cz);
    for (;;) {
      const t0 = performance.now();
      const r = g.next();
      slices.push(performance.now() - t0);
      if (r.done) break;
    }
    const d = a.done.get(cur).dress as Dress | null;
    if (!d) continue;
    d.recs.forEach((r, i) => ((names[i] = (names[i] ?? 0) + r.length / 10), (props += r.length / 10)));
    lamps += d.lamps.length / 6;
    const segs = a.segsOf(cx, cz), bx = a.done.get(cur).boxes as number[];
    for (let i = 0; i < bx.length; i += 6) if (!a.clearOf(segs, bx[i], bx[i + 1])) bad++;
  }
  // built again in the other order (as when one comes from the other side)
  const was = new Map(first), b = make();
  let changed = 0;
  for (const [cx, cz] of keys.slice().reverse()) {
    cur = `${cx},${cz}`;
    for (const _ of b.build(cx, cz)) void _;
    if (was.get(cur) !== first.get(cur)) {
      const p = was.get(cur)!, q = first.get(cur)!;
      let i = 0;
      while (p[i] === q[i]) i++;
      if (changed++ < 3) console.log(`cell ${cur} differs: ${p.slice(Math.max(0, i - 60), i + 60)} | ${q.slice(Math.max(0, i - 10), i + 60)}`);
    }
  }
  slices.sort((p, q) => p - q);
  const at = (q: number) => slices[Math.min(slices.length - 1, Math.floor(slices.length * q))].toFixed(2);
  console.log(`cells ${keys.length}, models ${props}, lamps ${lamps}, triangles of the marks ${tris / 2} ${JSON.stringify(cells)}`);
  console.log('scenes (both runs)', JSON.stringify(dress.stats.scenes));
  console.log('models by kind', names.join(' '));
  console.log(`slices (ms): median ${at(0.5)} p95 ${at(0.95)} p99 ${at(0.99)} most ${at(1)}; lookups median ${look.sort((p, q) => p - q)[look.length >> 1].toFixed(2)} most ${look[look.length - 1].toFixed(2)}; meshes ${dress.stats.meshMs.toFixed(2)}`);
  console.log(`solid props in the traffic's band: ${bad}; cells changed on a second build: ${changed}`);
  return bad + changed;
}

/** The street furniture of render/streetset.ts on every loaded tile, its boxes written to STREETS. */
function streets(e: Env, game: Game, tiles: { ix: number; iz: number }[]): number {
  /* eslint-disable @typescript-eslint/no-explicit-any */
  const SIZE = 1000, CELL = 48;
  const lay = (back: boolean) => {
    // (props stay solid in the core: here each run starts from the bare street)
    const bare = new Proxy(game, { get: (g, k) => (k === 'add_obstacles' ? () => {} : typeof (g as any)[k] === 'function' ? (g as any)[k].bind(g) : (g as any)[k]) });
    const s = Object.create(StreetSet.prototype) as any;
    Object.assign(s, { game: bare, done: new Map(), ents: game.entrances(), cross: game.crosswalks(), stats: { cells: 0, built: 0, maxSliceMs: 0, pieces: 0, refused: 0, boxes: 0 } });
    const keys = new Set<string>();
    for (const t of tiles) {
      if (Math.max(Math.abs(t.ix - e.ix), Math.abs(t.iz - e.iz)) > e.r) continue;
      for (let cx = Math.floor((t.ix * SIZE) / CELL); cx < ((t.ix + 1) * SIZE) / CELL; cx++) for (let cz = Math.floor((t.iz * SIZE) / CELL); cz < ((t.iz + 1) * SIZE) / CELL; cz++) keys.add(`${cx},${cz}`);
    }
    const ms: number[] = [];
    for (const k of back ? [...keys].reverse() : keys) {
      const g = s.build(k, ...k.split(',').map(Number));
      for (;;) {
        const t0 = performance.now(), r = g.next();
        ms.push(performance.now() - t0);
        if (r.done) break;
      }
    }
    ms.sort((a, b) => a - b);
    const lines = (s.boxes() as string).split('\n').filter(Boolean).sort();
    return { s, ms, lines };
  };
  const a = lay(false), b = lay(true), other = new Set(b.lines);
  const changed = a.lines.filter((l) => !other.has(l)).length + Math.abs(a.lines.length - b.lines.length);
  // pieces of two cells that stand in each other
  const p = a.lines.map((l) => l.split(' ').map(Number)), grid = new Map<string, number[]>();
  let clash = 0;
  p.forEach((q, i) => {
    const gx = Math.floor(q[0] / 4), gz = Math.floor(q[1] / 4);
    for (let x = gx - 1; x <= gx + 1; x++) for (let z = gz - 1; z <= gz + 1; z++) for (const j of grid.get(`${x},${z}`) ?? []) if (Math.hypot(p[j][0] - q[0], p[j][1] - q[1]) < Math.min(p[j][3], p[j][4]) + Math.min(q[3], q[4])) clash++;
    (grid.get(`${gx},${gz}`) ?? grid.set(`${gx},${gz}`, []).get(`${gx},${gz}`)!).push(i);
  });
  e.writeFile(e.env.STREETS!, a.lines.join('\n'));
  const at = (q: number) => a.ms[Math.min(a.ms.length - 1, Math.floor(a.ms.length * q))].toFixed(2);
  console.log(`cells ${a.s.done.size}, pieces ${a.s.stats.pieces}, refused ${a.s.stats.refused}, boxes ${a.lines.length}`);
  console.log(`slices (ms): median ${at(0.5)} p95 ${at(0.95)} p99 ${at(0.99)} most ${at(1)}`);
  console.log(`pieces in each other: ${clash}; boxes changed by the order of building: ${changed}`);
  return clash + changed;
}
