// Do the lanes and the traffic come out the same as in another version, and at what cost?
//   node tools/checks/lanesame.mjs [git rev, default HEAD] [steps, default 3000]
// The two versions of render/lanenet.ts and render/traffic.ts run in one process on the whole map:
// every field of every lane is compared byte for byte (the curves made on the way too), then the cars
// step for step from the same seed at five places, among people and with the player walking,
// driving and jumping about. Times: old and new in turns, user CPU of this process, least and median.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.join(here, '../..'), web = path.join(root, 'web');
const req = createRequire(path.join(web, 'package.json'));
const { rolldown } = await import(pathToFileURL(req.resolve('rolldown')).href);
const [rev = 'HEAD', steps = '3000'] = process.argv.slice(2);
const tmp = process.env.KEEP ?? fs.mkdtempSync(path.join(os.tmpdir(), 'kta-lanesame-'));
const g2d = new Proxy(function () {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'data' ? new Uint8ClampedArray(4) : g2d), apply: () => g2d, set: () => true });
const canvas = () => ({ width: 1, height: 1, style: {}, getContext: () => g2d, addEventListener() {} });
globalThis.document ??= { createElement: canvas, createElementNS: canvas, getElementById: () => null, addEventListener() {}, documentElement: { style: {} }, body: {} };
globalThis.window ??= globalThis;
globalThis.location ??= { search: '?quality=high', href: 'http://localhost/', hostname: 'localhost' };
globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.sessionStorage ??= globalThis.localStorage;
async function load(name, old) {
  const b = await rolldown({
    input: path.join(here, 'lanes/entry.ts'), platform: 'node', logLevel: 'silent',
    resolve: { modules: [path.join(web, 'node_modules')] },
    transform: { define: { 'import.meta.env.BASE_URL': '"/"', 'import.meta.env.DEV': 'false' } },
    plugins: old ? [{ name: 'old', load: (id) => (/render\/(traffic|lanenet)\.ts$/.test(id) ? execFileSync('git', ['show', `${old}:web/src/render/${path.basename(id)}`], { cwd: root, maxBuffer: 1e8 }).toString() : null) }] : [],
  });
  await b.write({ dir: tmp, format: 'esm', entryFileNames: name });
  return import(pathToFileURL(path.join(tmp, name)).href);
}
const V = [await load('old.mjs', rev), await load('new.mjs')];
if (!process.env.KEEP) fs.rmSync(tmp, { recursive: true });
const dir = path.join(web, 'public/data/tiles');
const parts = fs.readdirSync(dir).filter((f) => f.startsWith('seoul_')).sort().map((f) => fs.readFileSync(path.join(dir, f)));
const head = Buffer.alloc(8 + 4 * parts.length);
head.write('KTAM');
head.writeUInt32LE(parts.length, 4);
parts.forEach((p, i) => head.writeUInt32LE(p.length, 8 + 4 * i));
const map = V[0].inputs(fs.readFileSync(path.join(web, 'src/wasm/kta_wasm_bg.wasm')), new Uint8Array(Buffer.concat([head, ...parts])));

const cpu = (f) => {
  const a = process.cpuUsage().user, r = f();
  return [(process.cpuUsage().user - a) / 1000, r];
};
const show = (t) => `${Math.min(...t).toFixed(1)} / ${[...t].sort((a, b) => a - b)[t.length >> 1].toFixed(1)}`;
/** First place where two values differ, or null. */
function differ(a, b, at = '') {
  if (Object.is(a, b)) return null;
  if (typeof a !== 'object' || typeof b !== 'object' || !a || !b) return `${at}: ${a} | ${b}`;
  if (a.constructor.name !== b.constructor.name) return `${at}: ${a.constructor.name} | ${b.constructor.name}`;
  if (ArrayBuffer.isView(a)) {
    const u = (v) => Buffer.from(v.buffer, v.byteOffset, v.byteLength);
    return u(a).equals(u(b)) ? null : `${at}: arrays (${a.length} | ${b.length})`;
  }
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const d = differ(a[k], b[k], `${at}.${k}`);
    if (d) return d;
  }
  return null;
}
let bad = 0;
const say = (what, d) => (console.log(what, d ?? 'the same'), d && bad++);

const built = [[], []];
let lanes = [];
for (let r = 0; r < 7; r++) for (const v of r % 2 ? [1, 0] : [0, 1]) {
  globalThis.gc?.();
  const [ms, l] = cpu(() => V[v].buildLanes(map.roads, map.plan, map.ext, map.levels, map.tunnels));
  built[v].push(ms);
  if (!r) lanes[v] = l;
}
say(`lanes (${lanes[0].length}):`, differ(lanes[0], lanes[1]));
console.log(`buildLanes, ms (least / median of 7, first run of all: ${built[0][0].toFixed(0)} -> ${built[1][0].toFixed(0)}): ${show(built[0])} -> ${show(built[1])}`);

// the cars: everything a car is, but the lists the class keeps for itself
const fields = (c) => [c.t, c.color, c.lane, c.s, c.v, c.cu, c.clen, c.nextLane, c.x, c.z, c.y, c.pitch, c.yaw, c.side, c.seg, c.goal, c.rem, +c.held, c.waits, c.stuck, c.ghost, c.blockedBy, c.dwell, c.served, c.route ?? -1, c.roll ?? 0, +!!c.yielding, +!!c.lets, c.turn ? c.turn.to : -1];
const cost = [[], []];
const set = [];
const T = V.map((m, v) => {
  const [ms, t] = cpu(() => m.traffic(map, lanes[v]));
  set.push(ms.toFixed(0));
  return t;
});
console.log(`lights, stops and crossings put on the lanes, once, ms: ${set.join(' -> ')}`);
say('lanes with lights and stops:', differ(lanes[0], lanes[1]));
let at = '', n = 0, worst = null;
const places = [[4200, -60], [5210, -1490], [0, 0], [1100, 2100], [240, -60]];
for (const [q, [x0, z0]] of places.entries()) {
  for (let i = 0; i < +steps && !worst; i++) {
    const t = i / 60, dt = i % 97 === 5 ? 0.09 : i % 211 === 7 ? 0 : 1 / 60;
    // on foot, then driving round, then somewhere else at once
    const drives = i % 1500 > 700, a = t * 0.12, x = x0 + (drives ? 60 * Math.sin(a) : 1.2 * Math.sin(t)), z = z0 + (drives ? 60 * Math.cos(a) : t % 20);
    const crowd = new Float32Array(240 * 4);
    for (let k = 0; k < 240; k++) (crowd[k * 4] = x + 70 * Math.sin(k * 2.4 + t * 0.01) * Math.sqrt(k / 240)), (crowd[k * 4 + 1] = z + 70 * Math.cos(k * 2.4 + t * 0.01) * Math.sqrt(k / 240));
    V.forEach((_, v) => {
      const s = T[v];
      s.setTime(t + q * 1000);
      s.traffic.playerBox = drives ? [0.93, 2.42] : [0.4, 0.4];
      s.traffic.playerYaw = drives ? a + Math.PI / 2 : 0;
      s.traffic.speedK = i % 2000 > 1700 ? 0.7 : 1;
      s.traffic.obstacles = i % 900 > 450 ? [{ x: x0 + 8, z: z0 + 12, hw: 1, hl: 2.4 }] : [];
      s.traffic.target = i % 1200 > 1000 ? 40 : 72;
    });
    for (const v of i % 2 ? [1, 0] : [0, 1]) {
      const t0 = performance.now();
      T[v].traffic.update(dt, x, z, i % 5 ? crowd : null, i % 700 > 600 ? NaN : 0);
      cost[v].push(performance.now() - t0);
    }
    const A = T[0].traffic.cars, B = T[1].traffic.cars;
    if (A.length !== B.length) worst = `step ${i}: ${A.length} | ${B.length} cars`;
    for (let k = 0; k < A.length && !worst; k++) {
      const d = differ(fields(A[k]), fields(B[k]), `step ${i} car ${k} field`);
      if (d) worst = d;
      n++;
    }
  }
  if (worst) {
    at = ` at ${x0},${z0}`;
    break;
  }
}
say(`cars over ${steps} steps at ${places.length} places (${n} compared)${at}:`, worst);
say('lanes with their curves:', differ(lanes[0], lanes[1]));
const mid = cost.map((c) => c.slice(600).sort((a, b) => a - b)), us = (v, f) => (mid[v][Math.floor(mid[v].length * f)] * 1000).toFixed(0);
console.log(`Traffic.update, us a step (least tenth / median / nineteen in twenty): ${us(0, 0.1)} / ${us(0, 0.5)} / ${us(0, 0.95)} -> ${us(1, 0.1)} / ${us(1, 0.5)} / ${us(1, 0.95)}`);
process.exit(bad ? 1 : 0);
