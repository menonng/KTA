// People, signals and traffic together, without a browser (the core's wasm and the client's own
// render/traffic.ts, render/signals.ts, sim/crossings.ts, stepped at 60 Hz):
//   node tools/checks/streetsim.mjs [minutes] [crowd] [cars] [x,z ...]
// Counts how crossings are begun, who waits, and every time a person and a car touch.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), web = path.join(here, '../../web');
const req = createRequire(path.join(web, 'package.json'));
const { rolldown } = await import(pathToFileURL(req.resolve('rolldown')).href);
const out = fs.mkdtempSync(path.join(os.tmpdir(), 'kta-streetsim-'));
const b = await rolldown({ input: path.join(here, 'streetsim/entry.ts'), platform: 'node', logLevel: 'silent', resolve: { modules: [path.join(web, 'node_modules')] }, transform: { define: { 'import.meta.env.BASE_URL': '"/"', 'import.meta.env.DEV': 'false' } } });
await b.write({ dir: out, format: 'esm', entryFileNames: 'sim.mjs' });
// What the renderer modules touch while they load: a canvas nobody looks at.
const g2d = new Proxy(function () {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'data' ? new Uint8ClampedArray(4) : g2d), apply: () => g2d, set: () => true });
const canvas = () => ({ width: 1, height: 1, style: {}, getContext: () => g2d, addEventListener() {} });
globalThis.document ??= { createElement: canvas, createElementNS: canvas, getElementById: () => null, addEventListener() {}, documentElement: { style: {} }, body: {} };
globalThis.window ??= globalThis;
globalThis.location ??= { search: '?quality=high', href: 'http://localhost/', hostname: 'localhost' };
globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.sessionStorage ??= globalThis.localStorage;
const { open, run } = await import(pathToFileURL(path.join(out, 'sim.mjs')).href);
const [min = '5', crowd = '320', cars = '72', ...at] = process.argv.slice(2);
const dir = path.join(web, 'public/data/tiles');
const parts = fs.readdirSync(dir).filter((f) => f.startsWith('seoul_')).sort().map((f) => fs.readFileSync(path.join(dir, f)));
const head = Buffer.alloc(8 + 4 * parts.length);
head.write('KTAM');
head.writeUInt32LE(parts.length, 4);
parts.forEach((p, i) => head.writeUInt32LE(p.length, 8 + 4 * i));
const S = open(fs.readFileSync(path.join(web, 'src/wasm/kta_wasm_bg.wasm')), new Uint8Array(Buffer.concat([head, ...parts])), +crowd, JSON.parse(fs.readFileSync(path.join(web, 'public/data/seoul.parks.json'), 'utf8')).blocks);
for (const p of at.length ? at : ['5500,-900', '4500,-300', '3700,-900', '100,-6300']) {
  const [x, z] = p.split(',').map(Number);
  console.log(JSON.stringify(run(S, x, z, +min, +cars)));
}
fs.rmSync(out, { recursive: true });
