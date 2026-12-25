// Where shop signs hang, and whether they stay put (docs (101)). No browser and no GPU: the game's own
// sign layer (web/src/render/signs.ts, signfill.ts) runs in Node over the real map, with the
// overlays that change buildings after loading (complexes, uses, campuses) handed over in the
// game's order, and every sign it would draw is held against the building behind it.
//
//   node tools/checks/signcheck.mjs [ix,iz[,r]]        (cd web && npm ci first)
//   node tools/checks/signcheck.mjs 0,0,1              the nine tiles round Hongdae (default)
//
// Prints the signs by building class, the faults, and how many signs change between visits.
// Exit code 1 when a sign stands on a forbidden wall, off its wall, over another sign, across the
// windows, or when a cell's set is not the same every time it is built. REPORT=1: never fails.
// LIST=office (part of a class name): also prints the entrances of those buildings.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const web = path.resolve(here, '../../web');
const { build } = await import(pathToFileURL(createRequire(path.join(web, 'package.json')).resolve('rolldown')));

const [AREA = '0,0,1'] = process.argv.slice(2);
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

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kta-sign-'));
const out = path.join(tmp, 'check.mjs');
await build({
  input: path.join(here, process.env.ENTRY ?? 'signcheck.entry.ts'),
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
  bad = await m.run({ ix, iz, r, env: process.env, readFile: (f) => fs.readFileSync(path.join(web, f)) });
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
process.exit(bad && !process.env.REPORT ? 1 : 0);
