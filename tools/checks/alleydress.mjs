// What the alley dressing (web/src/render/alleydress.ts) puts where. No browser and no GPU: the
// game's own planner runs in Node over the real map.
//
//   node tools/checks/alleydress.mjs [ix,iz[,r]]        (default -1,-1,1)
//
// Prints the scenes, models, triangles and the time a slice took by 48 m cell. Exit code 1 when a
// solid prop stands in the band the traffic drives, or a cell is not the same built twice.
// ROADS=x,z,r lists the road pieces round a place instead; AT=x,z,r what the core itself puts there.
// STREETS=<file>: the street furniture (render/streetset.ts) instead, its solid boxes written to the
// file for PARKOBS=<file> examples/lanecheck and drivecheck (0,0,20 is the whole map).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const web = path.resolve(here, '../../web');
const { build } = await import(pathToFileURL(createRequire(path.join(web, 'package.json')).resolve('rolldown')));

const [AREA = '-1,-1,1'] = process.argv.slice(2);
const [ix, iz, r = 1] = AREA.split(',').map(Number);

// what the modules look for in a page while they load
const ctx = new Proxy(function () {}, { get: (_t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'data' ? new Uint8ClampedArray(4) : ctx), apply: () => ctx, set: () => true });
const el = () => new Proxy({ style: {}, classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, children: [], width: 1, height: 1 }, { get: (t, k) => (k in t ? t[k] : k === 'getContext' ? () => ctx : () => undefined), set: (t, k, v) => ((t[k] = v), true) });
Object.assign(globalThis, {
  window: globalThis,
  self: globalThis,
  location: { search: `?quality=ultra&tiles=${r}&tc=${ix},${iz}`, href: 'http://localhost/', pathname: '/' },
  localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
  sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} },
  document: { createElement: el, createElementNS: el, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], addEventListener() {}, body: el(), head: el(), documentElement: el(), fonts: { add() {}, load: async () => [] } },
  addEventListener() {},
  removeEventListener() {},
  requestAnimationFrame: (f) => setTimeout(f, 0),
  matchMedia: () => ({ matches: false, addEventListener() {} }),
  Image: class {},
  Worker: class { postMessage() {} addEventListener() {} },
  AudioContext: class {},
});
globalThis.fetch = async (u) => {
  const f = path.join(web, 'public', String(u).replace(/^https?:\/\/[^/]+\//, '').split('?')[0]);
  if (!fs.existsSync(f)) return { ok: false, status: 404 };
  const b = fs.readFileSync(f);
  return { ok: true, status: 200, json: async () => JSON.parse(b), text: async () => String(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) };
};

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kta-alley-'));
const out = path.join(tmp, 'check.mjs');
await build({
  input: path.join(here, 'alleydress.entry.ts'),
  platform: 'browser',
  logLevel: 'silent',
  plugins: [{
    name: 'page-assets',
    resolveId: (id) => (/\?(url|worker|raw|inline)|\.(css|woff2?|wasm)$/.test(id) ? `\0asset:${id}` : null),
    load: (id) => (id.startsWith('\0asset:') ? 'export default ""' : null),
  }],
  transform: { define: { 'import.meta.env.DEV': 'false', 'import.meta.env.PROD': 'true', 'import.meta.env.BASE_URL': '"/"' } },
  output: { file: out, format: 'esm', codeSplitting: false },
});
let bad = 0;
try {
  const m = await import(pathToFileURL(out));
  bad = await m.run({ ix, iz, r, env: process.env, readFile: (f) => fs.readFileSync(path.join(web, f)), writeFile: (f, s) => fs.writeFileSync(f, s) });
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
process.exit(bad && !process.env.REPORT ? 1 : 0);
