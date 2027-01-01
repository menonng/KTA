// The traffic's lanes against the map's roads, and the traffic itself, without a browser:
//   node tools/checks/lanes.mjs [links|drive|fast|cost|buses|all] [minutes] [x,z ...]
// links: dead ends, height jumps, signals on decks, turns from the wrong lane, tunnels (10 s).
// drive: cars taken away or put down in view, overlaps, speeds at Seoul Station, Jongno, Hongdae and,
//   without signals, on the expressway at (1100, 2100) (fast: only that). cost: Traffic.update per step (fastest of 5).
// buses: the busways round a point (the transfer centre at Seoul Station): who leads in and out, buses in, stops made.
// KTA_TRAFFIC=<file>: measure another version of render/traffic.ts (before and after).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), web = path.join(here, '../../web');
const req = createRequire(path.join(web, 'package.json'));
const { rolldown } = await import(pathToFileURL(req.resolve('rolldown')).href);
const out = fs.mkdtempSync(path.join(os.tmpdir(), 'kta-lanes-'));
const other = process.env.KTA_TRAFFIC;
const b = await rolldown({
  input: path.join(here, 'lanes/entry.ts'), platform: 'node', logLevel: 'silent',
  resolve: { modules: [path.join(web, 'node_modules')] },
  transform: { define: { 'import.meta.env.BASE_URL': '"/"', 'import.meta.env.DEV': 'false' } },
  plugins: other ? [{ name: 'other', load: (id) => (id.endsWith(path.join('render', 'traffic.ts')) ? fs.readFileSync(other, 'utf8') : null) }] : [],
});
await b.write({ dir: out, format: 'esm', entryFileNames: 'lanes.mjs' });
const g2d = new Proxy(function () {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'data' ? new Uint8ClampedArray(4) : g2d), apply: () => g2d, set: () => true });
const canvas = () => ({ width: 1, height: 1, style: {}, getContext: () => g2d, addEventListener() {} });
globalThis.document ??= { createElement: canvas, createElementNS: canvas, getElementById: () => null, addEventListener() {}, documentElement: { style: {} }, body: {} };
globalThis.window ??= globalThis;
globalThis.location ??= { search: '?quality=high', href: 'http://localhost/', hostname: 'localhost' };
globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.sessionStorage ??= globalThis.localStorage;
const { open, check, drive, buses } = await import(pathToFileURL(path.join(out, 'lanes.mjs')).href);
fs.rmSync(out, { recursive: true });
const [what = 'all', min = '2', ...at] = process.argv.slice(2);
const dir = path.join(web, 'public/data/tiles');
const parts = fs.readdirSync(dir).filter((f) => f.startsWith('seoul_')).sort().map((f) => fs.readFileSync(path.join(dir, f)));
const head = Buffer.alloc(8 + 4 * parts.length);
head.write('KTAM');
head.writeUInt32LE(parts.length, 4);
parts.forEach((p, i) => head.writeUInt32LE(p.length, 8 + 4 * i));
const S = open(fs.readFileSync(path.join(web, 'src/wasm/kta_wasm_bg.wasm')), new Uint8Array(Buffer.concat([head, ...parts])));
if (what === 'links' || what === 'all') for (const [k, v] of Object.entries(check(S))) console.log(k.padEnd(18), JSON.stringify(v));
const fast = () => console.log(JSON.stringify(drive(S, 1100, 2100, Math.max(5, +min), false)));
const town = [[4200, -60], [5210, -1490], [0, 0]];
if (what === 'drive' || what === 'all') {
  for (const [x, z] of at.length ? at.map((p) => p.split(',').map(Number)) : town) console.log(JSON.stringify(drive(S, x, z, +min)));
  if (!at.length) fast();
}
if (what === 'fast') fast();
if (what === 'buses') for (const p of at.length ? at : ['4160,203']) for (const b of buses(S, ...p.split(',').map(Number), +min)) console.log(JSON.stringify(b));
if (what === 'cost') for (const [x, z] of town) {
  const t = Array.from({ length: 5 }, () => drive(S, x, z, 0.5).usPerStep).sort((a, b) => a - b);
  console.log(`cost ${x},${z}: ${t[0]} us a step (median ${t[2]})`);
}
