// Builds every station hall of the map in Node (no browser, no GPU): errors, meshes (draw calls)
// and vertices a hall, the collision boxes, and the longest build steps.
//
//   node tools/checks/stationhalls.mjs [ix,iz[,tiles round it] | all] [out.json | -] [folder of plans | none]      (cd web && npm ci first)
//
// HALLS=0: the planned stations only. `failed` must be 0. out.json: every hall's figures and the boxes, to compare two versions.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const web = path.resolve(here, '../../web');
const { build } = await import(pathToFileURL(createRequire(path.join(web, 'package.json')).resolve('rolldown')));
const [TC = 'all', OUT = '', PLANS = ''] = process.argv.slice(2);
// what the modules look for in a page
const g = globalThis;
const any = new Proxy(function () {}, { get: (_t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'width' ? 10 : k === 'data' ? new Uint8ClampedArray(4 * 4096 * 4) : any), apply: () => any, set: () => true, construct: () => any });
const canvas = () => { const c = { width: 1, height: 1, style: {}, getContext: () => any, addEventListener() {}, toDataURL: () => '' }; return c; };
g.location = { search: '?quality=ultra', href: 'http://x/', hash: '' };
g.window = g; g.addEventListener = () => {}; g.innerWidth = 1600; g.innerHeight = 900; g.devicePixelRatio = 1;
g.localStorage = g.sessionStorage = { getItem: () => null, setItem() {}, removeItem() {} };
g.document = { createElement: canvas, createElementNS: canvas, getElementById: () => null, addEventListener() {}, body: { appendChild() {} }, querySelector: () => null, fonts: { add() {}, load: async () => [] }, hidden: false };
g.Image = class { set src(_v) {} addEventListener() {} };
g.requestAnimationFrame = () => 0; g.matchMedia = () => ({ matches: false, addEventListener() {} });
g.Path2D = class { moveTo() {} lineTo() {} closePath() {} rect() {} arc() {} addPath() {} roundRect() {} bezierCurveTo() {} quadraticCurveTo() {} ellipse() {} };
g.OffscreenCanvas = class { width = 1; height = 1; getContext() { return any; } };
g.Worker = class { postMessage() {} addEventListener() {} };

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'stationhalls-'));
await build({ input: path.join(here, process.env.ENTRY ?? 'stationhalls.entry.ts'), platform: 'node', resolve: { alias: { three: path.join(web, 'node_modules/three') } }, moduleTypes: { '.woff2': 'empty', '.wasm': 'empty' }, plugins: [{ name: 'url', resolveId: (id) => (/\?(url|worker)/.test(id) ? { id: `\0${id}` } : null), load: (id) => (id.startsWith('\0') && /\?(url|worker)/.test(id) ? 'export default "";' : null) }], logLevel: 'silent', output: { file: path.join(dir, 'c.mjs'), format: 'esm', codeSplitting: false } });
await (await import(pathToFileURL(path.join(dir, 'c.mjs')))).run(web, TC === 'all' ? '' : TC, OUT === '-' ? '' : OUT, PLANS);
fs.rmSync(dir, { recursive: true, force: true });
