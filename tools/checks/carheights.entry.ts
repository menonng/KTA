// The check of carheights.mjs (bundled and run in Node; see there).
import { readFileSync } from 'node:fs';
import { Scene, type Mesh, type Object3D } from 'three';
import { initSync, GameBoot } from '../../web/src/wasm/kta_wasm.js';
import { loadTerrain, setTerrain, terrainForCore } from '../../web/src/render/terrain';
import { buildLanes, laneAt, linkCurve } from '../../web/src/render/lanenet';
import { Overpass } from '../../web/src/render/overpass';
import { riverDecks } from '../../web/src/render/riverdecks';

/** How far a car may be drawn off the surface under it (m), and how far apart the looks are. */
const OFF = +(process.env.OFF ?? 0.15), STEP = +(process.env.STEP ?? 5);
/** Side of a square of the index (m). */
const C = 8;

export async function run(web: string) {
  const D = `${web}/public/data/`;
  const wasm = initSync({ module: readFileSync(`${web}/src/wasm/kta_wasm_bg.wasm`) });
  const files = JSON.parse(readFileSync(`${D}seoul.tiles.json`, 'utf8')).tiles.map((t: { file: string }) => readFileSync(D + t.file)) as Buffer[];
  const head = 8 + 4 * files.length, bytes = new Uint8Array(head + files.reduce((a, b) => a + b.length, 0)), dv = new DataView(bytes.buffer);
  bytes.set([0x4b, 0x54, 0x41, 0x4d]);
  dv.setUint32(4, files.length, true);
  let o = head;
  files.forEach((b, i) => {
    dv.setUint32(8 + 4 * i, b.length, true);
    bytes.set(b, o);
    o += b.length;
  });
  const gb = new GameBoot(bytes, 20261127, 200);
  globalThis.fetch = (async (f: string) => new Response(readFileSync(D + f.split('?')[0].replace(/^.*data\//, '')))) as unknown as typeof fetch;
  const land = (await loadTerrain('data/seoul.terrain.bin'))!;
  gb.set_land(...terrainForCore(land));
  setTerrain(land);
  gb.set_streams(new Float32Array(JSON.parse(readFileSync(`${D}seoul.streams.json`, 'utf8')).flat));
  while (!gb.step());
  const game = gb.finish();

  // ---- where cars are drawn: along the lanes and the ways on between them, and the parked ones
  const levels = new Float32Array(game.road_levels());
  const river = riverDecks(levels, game.river_decks(), new Float32Array(game.river_piers()));
  const lanes = buildLanes(new Float32Array(game.minimap_roads()), new Float32Array(game.lane_plan()), game.road_ext(), levels, new Float32Array(game.tunnels()), river, (x, z) => game.stream_void(x, z));
  // (a car that leaps from one road up on to another between two samples)
  let leaps = 0;
  const leapt = new Map<string, string>();
  const leap = (c: { pts: Float32Array; ys: Float32Array | null }, name: string) => {
    for (let i = 1; c.ys && i < c.ys.length; i++) {
      const up = Math.abs(c.ys[i] - c.ys[i - 1]), on = Math.hypot(c.pts[i * 2] - c.pts[i * 2 - 2], c.pts[i * 2 + 1] - c.pts[i * 2 - 1]);
      if (up < 0.4 || up < on * 0.45) continue;
      leaps++;
      if (!leapt.has(name)) leapt.set(name, `leap: ${name} at ${c.pts[i * 2].toFixed(1)}, ${c.pts[i * 2 + 1].toFixed(1)}, ${c.ys[i - 1].toFixed(2)} to ${c.ys[i].toFixed(2)} in ${on.toFixed(1)} m`);
    }
  };
  const at: number[] = []; // x, z, y, what (0 lane, 1 way on, 2 parked), which, how far along
  const p = { x: 0, z: 0, dx: 0, dz: 0, y: 0 };
  /** Over a stream or beside one nothing is under a car at the street's height but a road. */
  const bed = (xs: number[]) => game.stream_heights(new Float32Array(xs), false).map((y, i) => (game.stream_void(xs[i * 2], xs[i * 2 + 1]) ? y : NaN));
  lanes.forEach((L, i) => {
    leap(L, `lane of way ${L.way}`);
    for (let s = 0; ; s = Math.min(L.len, s + STEP)) {
      laneAt(L, s, p);
      at.push(p.x, p.z, p.y, 0, i, s);
      if (s >= L.len) break;
    }
    for (const t of L.out) {
      const c = linkCurve(lanes, L, t);
      leap(c, `way ${L.way} on to ${lanes[t.to].way}`);
      if (process.env.CURVES?.split(',').includes(String(L.way))) console.log(`curve ${i} way ${L.way} -> ${lanes[t.to].way} turn ${t.turn}: ${Array.from(c.ys, (y, k) => `${c.pts[k * 2].toFixed(1)},${c.pts[k * 2 + 1].toFixed(1)} ${y.toFixed(2)}`).join(' | ')}`);
      if (!L.ys && !lanes[t.to].ys) continue;
      for (let s = STEP / 2; s < c.len; s += STEP) {
        laneAt(c, s, p);
        at.push(p.x, p.z, p.y, 1, i, s);
      }
    }
  });
  const parked = game.parked_cars();
  for (let i = 0; i < parked.length; i += 5) at.push(parked[i], parked[i + 1], 0, 2, i / 5, 0);
  const n = at.length / 6;
  const beds = bed(Array.from({ length: n * 2 }, (_, k) => at[(k >> 1) * 6 + (k & 1)]));

  // ---- the surfaces drawn: the core's roads by cell, the tunnels' and bridges' floors
  const key = (x: number, z: number) => Math.floor(x / C) * 100003 + Math.floor(z / C);
  const want = new Map<number, number[]>();
  // (at grade off the streams: the ground)
  const level = (i: number) => Math.abs(at[i * 6 + 2]) > 0.3 || !Number.isNaN(beds[i]);
  const wi = new Set<number>();
  for (let i = 0; i < levels.length; i += 3 + levels[i + 2] * 3) wi.add(levels[i]);
  const minor = new Map<number, 1>();
  // the parked ones beside a road off the ground are looked at too
  for (let i = 0; i < levels.length; ) {
    const m = levels[i + 2], h = levels[i + 1];
    for (let k = 0; k < m; k++) {
      const q = i + 3 + k * 3;
      if (Math.abs(levels[q + 1]) < 0.1) continue;
      for (let x = levels[q] - h - C; x <= levels[q] + h + C; x += C) for (let z = levels[q + 2] - h - C; z <= levels[q + 2] + h + C; z += C) minor.set(key(x, z), 1);
    }
    i += 3 + m * 3;
  }
  const look: number[] = [];
  for (let i = 0; i < n; i++) if (level(i) || (at[i * 6 + 3] === 2 && minor.has(key(at[i * 6], at[i * 6 + 1])))) {
    look.push(i);
    const k = key(at[i * 6], at[i * 6 + 1]);
    if (!want.has(k)) want.set(k, []);
  }
  const tri: number[] = [], low: number[] = [];
  const under0 = new Map<number, number[]>();
  const add = (pos: ArrayLike<number>, idx: ArrayLike<number> | null, m: number) => {
    for (let i = 0; i < m; i += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => (idx ? idx[i + k] : i + k) * 3);
      const x0 = pos[a], z0 = pos[a + 2], ux = pos[b] - x0, uz = pos[b + 2] - z0, vx = pos[c] - x0, vz = pos[c + 2] - z0;
      // (facing up)
      const up = uz * vx - ux * vz;
      const down = up < -1e-4;
      if (up < 1e-4 && !down) continue;
      const lx = Math.min(x0, pos[b], pos[c]), hx = Math.max(x0, pos[b], pos[c]), lz = Math.min(z0, pos[b + 2], pos[c + 2]), hz = Math.max(z0, pos[b + 2], pos[c + 2]);
      let t = -1;
      for (let x = Math.floor(lx / C); x <= Math.floor(hx / C); x++) for (let z = Math.floor(lz / C); z <= Math.floor(hz / C); z++) {
        const q = x * 100003 + z;
        if (!want.has(q)) continue;
        if (down && !under0.has(q)) under0.set(q, []);
        const l = (down ? under0 : want).get(q)!, into = down ? low : tri;
        if (t < 0) (t = into.length), into.push(x0, pos[a + 1], z0, pos[b], pos[b + 1], pos[b + 2], pos[c], pos[c + 1], pos[c + 2]);
        l.push(t);
      }
    }
  };
  const cells = game.ground_cells();
  for (let i = 0; i < cells.length; i += 2) {
    const r = game.road_cell(cells[i], cells[i + 1]), buf = wasm.memory.buffer;
    if (r[5]) add(new Float32Array(buf, r[0], r[1]), new Uint32Array(buf, r[4], r[5]), r[5]);
  }
  const scene = new Scene();
  new Overpass().build(game, scene);
  scene.updateMatrixWorld(true);
  scene.traverse((m: Object3D) => {
    if (!(m as Mesh).isMesh) return;
    const G = (m as Mesh).geometry.applyMatrix4(m.matrixWorld), v = G.attributes.position;
    add(v.array as Float32Array, G.index?.array ?? null, G.index?.count ?? v.count);
  });

  // ---- compare
  /** The drawn surface nearest height `y` at (x, z). */
  const under = (x: number, z: number, y: number, index = want, tri_ = tri) => {
    const tri = tri_;
    let best = NaN;
    for (const t of index.get(key(x, z)) ?? []) {
      const ux = tri[t + 3] - tri[t], uz = tri[t + 5] - tri[t + 2], vx = tri[t + 6] - tri[t], vz = tri[t + 8] - tri[t + 2], d = ux * vz - uz * vx, px = x - tri[t], pz = z - tri[t + 2];
      const a = (px * vz - pz * vx) / d, b = (ux * pz - uz * px) / d;
      if (a < -0.02 || b < -0.02 || a + b > 1.02) continue;
      const h = tri[t + 1] + (tri[t + 4] - tri[t + 1]) * a + (tri[t + 7] - tri[t + 1]) * b;
      if (!(Math.abs(h - y) >= Math.abs(best - y))) best = h;
    }
    return best;
  };
  if (process.env.TRI) {
    const [x, z] = process.env.TRI.split(',').map(Number);
    for (const t of want.get(key(x, z)) ?? []) console.log('tri', tri.slice(t, t + 9).map((v) => v.toFixed(1)).join(' '));
  }
  const WHAT = ['lane', 'way on', 'parked'];
  const bad = [0, 0, 0], all = [0, 0, 0], seen = new Map<string, { n: number; worst: number; line: string }>();
  for (const i of look) {
    const [x, z, y, w, id, s] = at.slice(i * 6, i * 6 + 6);
    all[w]++;
    // (at a slit between two pieces: what is beside it)
    let h = under(x, z, y);
    for (const [a, b] of [[0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]]) if (!(Math.abs(h - y) <= OFF)) {
      const q = under(x + a, z + b, y);
      if (Math.abs(q - y) <= OFF) h = q;
    }
    // the ground plane, where no channel is cut into it
    if (Number.isNaN(beds[i]) && !(Math.abs(h - y) <= Math.abs(y - 0.03))) h = 0.03;
    const d = Number.isNaN(h) ? -99 : y - h;
    // (a parked car has its wheels at the ground's height, a little under any road's)
    if (Math.abs(d) <= OFF) continue;
    bad[w]++;
    const L = w < 2 ? lanes[id] : null, k = `${w} ${L ? L.way : `p${id}`}`, e = seen.get(k), line = `${WHAT[w].padEnd(6)} way ${L ? L.way : '-'} kind ${L ? L.kind : '-'}${L?.tunnel ? ' tunnel' : ''}${L && river.ways.has(L.way) ? ' river' : ''} at ${x.toFixed(1)}, ${z.toFixed(1)} (${s.toFixed(0)} m along): car ${y.toFixed(2)}, surface ${Number.isNaN(h) ? 'none' : h.toFixed(2)}`;
    if (!e) seen.set(k, { n: 1, worst: Math.abs(d), line });
    else {
      e.n++;
      if (Math.abs(d) > e.worst) (e.worst = Math.abs(d)), (e.line = line);
    }
  }
  if (process.env.WAYS) {
    // profiles of some ways, with the stream's bed under them
    const ids = process.env.WAYS.split(',').map(Number);
    for (let i = 0; i < levels.length; i += 3 + levels[i + 2] * 3) if (ids.includes(levels[i])) {
      const m = levels[i + 2], q = levels.subarray(i + 3, i + 3 + m * 3), b = bed(Array.from({ length: m * 2 }, (_, k) => q[(k >> 1) * 3 + (k & 1) * 2]));
      console.log(levels[i], 'half', levels[i + 1], Array.from({ length: m }, (_, k) => `${q[k * 3].toFixed(0)},${q[k * 3 + 2].toFixed(0)} ${q[k * 3 + 1].toFixed(1)}/${b[k].toFixed(1)}`).filter((_, k) => k % Math.ceil(m / 24) === 0 || k === m - 1).join(' | '));
    }
  }
  for (const near of process.env.NEAR?.split(' ') ?? []) {
    // everything looked at round x,z,r (several, a space between), and the ends of the profiles there
    const [nx, nz, nr] = near.split(',').map(Number);
    console.log(`round ${near}`);
    for (let i = 0; i < levels.length; i += 3 + levels[i + 2] * 3) {
      const m = levels[i + 2], q = levels.subarray(i + 3, i + 3 + m * 3), l: string[] = [];
      for (let k = 0; k < m; k++) if (Math.hypot(q[k * 3] - nx, q[k * 3 + 2] - nz) < nr) l.push(`${k ? '' : 'START '}${q[k * 3].toFixed(1)},${q[k * 3 + 2].toFixed(1)} ${q[k * 3 + 1].toFixed(2)}${k === m - 1 ? ' END' : ''}`);
      if (l.length) console.log(`  profile ${levels[i]} half ${levels[i + 1]}: ${l.join(' | ')}`);
    }
    for (let i = 0; i < n; i++) if (Math.hypot(at[i * 6] - nx, at[i * 6 + 1] - nz) < nr) {
      const [x, z, y, w, id, s] = at.slice(i * 6, i * 6 + 6), h = under(x, z, y);
      console.log(`  ${WHAT[w]} ${w < 2 ? lanes[id].way : id} ${x.toFixed(0)}, ${z.toFixed(0)} (${s.toFixed(0)}) car ${y.toFixed(2)} surface ${h.toFixed(2)} bed ${beds[i].toFixed(1)}`);
    }
  }
  // Over an open channel a road off the ground has an underside, or the cars show through it.
  let bare = 0;
  const holes = new Map<number, string>();
  for (const i of look) {
    const [x, z, y, w, id] = at.slice(i * 6, i * 6 + 5);
    if (Number.isNaN(beds[i]) || y < beds[i] + 1.5 || w === 2 || !lanes[id].ys || river.ways.has(lanes[id].way)) continue;
    const u = under(x, z, y - 0.8, under0, low);
    if (u < y && u > y - 2.5) continue;
    bare++;
    if (!holes.has(lanes[id].way)) holes.set(lanes[id].way, `no underside: way ${lanes[id].way} at ${x.toFixed(1)}, ${z.toFixed(1)}, car ${y.toFixed(2)}, nearest ${u.toFixed(2)}`);
  }
  for (const l of holes.values()) console.log(l);
  console.log(`${bare} points over an open channel with no underside (${holes.size} ways)`);
  for (const l of leapt.values()) console.log(l);
  console.log(`${leaps} leaps (${leapt.size} places)`);
  const list = [...seen.values()].sort((a, b) => b.worst - a.worst);
  for (const e of list.slice(0, +(process.env.LIST ?? 40))) console.log(`${e.line}  [${e.n}]`);
  console.log(`${lanes.length} lanes; off the surface by over ${OFF} m: lanes ${bad[0]} of ${all[0]}, ways on ${bad[1]} of ${all[1]}, parked ${bad[2]} of ${all[2]} looked at (${list.length} places)`);
  process.exit(bare || leaps || bad.some((b) => b) ? 1 : 0);
}
