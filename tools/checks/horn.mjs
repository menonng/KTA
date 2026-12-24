// Blocking the way of cars and buses, without a browser: they must brake, wait, sound the horn
// (a tap, then longer) and drive on afterwards. The last line must say ok.
//   node tools/checks/horn.mjs [x,z]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), web = path.join(here, '../../web');
const req = createRequire(path.join(web, 'package.json'));
const { rolldown } = await import(pathToFileURL(req.resolve('rolldown')).href);
const out = fs.mkdtempSync(path.join(os.tmpdir(), 'kta-horn-'));
const b = await rolldown({ input: path.join(here, 'streetsim/horn.entry.ts'), platform: 'node', logLevel: 'silent', resolve: { modules: [path.join(web, 'node_modules')] }, transform: { define: { 'import.meta.env.BASE_URL': '"/"', 'import.meta.env.DEV': 'false' } } });
await b.write({ dir: out, format: 'esm', entryFileNames: 'sim.mjs' });
const g2d = new Proxy(function () {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'data' ? new Uint8ClampedArray(4) : g2d), apply: () => g2d, set: () => true });
const canvas = () => ({ width: 1, height: 1, style: {}, getContext: () => g2d, addEventListener() {} });
globalThis.document ??= { createElement: canvas, createElementNS: canvas, getElementById: () => null, addEventListener() {}, documentElement: { style: {} }, body: {} };
globalThis.window ??= globalThis;
globalThis.location ??= { search: '?quality=high', href: 'http://localhost/', hostname: 'localhost' };
globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.sessionStorage ??= globalThis.localStorage;
const { open, block, queue } = await import(pathToFileURL(path.join(out, 'sim.mjs')).href);
const [x, z] = (process.argv[2] ?? '-222,146').split(',').map(Number);
const dir = path.join(web, 'public/data/tiles');
const parts = fs.readdirSync(dir).filter((f) => /^seoul_-?[01]_-?[01]\./.test(f)).sort().map((f) => fs.readFileSync(path.join(dir, f)));
const head = Buffer.alloc(8 + 4 * parts.length);
head.write('KTAM');
head.writeUInt32LE(parts.length, 4);
parts.forEach((p, i) => head.writeUInt32LE(p.length, 8 + 4 * i));
const S = open(fs.readFileSync(path.join(web, 'src/wasm/kta_wasm_bg.wasm')), new Uint8Array(Buffer.concat([head, ...parts])), 8, []);
let ok = true;
for (const [how, bus] of [['stand', false], ['stand', true], ['step', false], ['stand', false]]) {
  const r = block(S, x, z, how, bus);
  ok &&= r.ok;
  console.log(JSON.stringify(r));
}
const q = queue(S, x, z, 6);
console.log(JSON.stringify(q));
console.log(ok ? 'ok' : 'WRONG');
fs.rmSync(out, { recursive: true });
