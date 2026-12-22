// How well the things that hang on a building, stand against it or lead into it follow it on
// sloping ground: the building is drawn lifted by its pad, the land and most other things by T
// (web/src/render/terrain.ts). No browser and no GPU: the game's own planners run in Node over the
// real map, and what they place is compared with the wall it belongs to, in metres.
//
//   node tools/checks/slopecheck.mjs [ix,iz[,r]] [kinds, comma separated]      (cd web && npm ci first)
//   node tools/checks/slopecheck.mjs 2,-1,1            the tiles round Ahyeon and Bugahyeon
//
// Per kind: how many were looked at, the share off by more than 0.1 / 0.3 / 1 m, the 95th
// percentile, the worst and where it is. Bundles tools/checks/slopecheck.entry.ts with the
// rolldown that comes with vite.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const web = path.resolve(here, '../../web');
const { build } = await import(pathToFileURL(createRequire(path.join(web, 'package.json')).resolve('rolldown')));

const [AREA = '2,-1,1', KINDS = ''] = process.argv.slice(2);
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

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kta-slope-'));
const out = path.join(tmp, 'check.mjs');
await build({
  input: path.join(here, 'slopecheck.entry.ts'),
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
try {
  const m = await import(pathToFileURL(out));
  await m.run({ web, ix, iz, r, kinds: KINDS ? KINDS.split(',') : null, readFile: (f) => fs.readFileSync(path.join(web, f)) });
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
process.exit(0);
