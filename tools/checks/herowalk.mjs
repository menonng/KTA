// node --max-old-space-size=6000 tools/checks/herowalk.mjs : the ways up and through 서울역 walked by the player's own code, no browser (about 40 s).
// Further places: web/src/render/heroes/districts/<id>/ways.json, { "ways": { name: [[x, z] …] }, "shut": { … } }, each from the street; `herowalk.mjs <id>` walks that one only.
// Each way must be walked to its end (ok) or be shut (the last ones). Exit code 1 otherwise.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import { fileURLToPath, pathToFileURL } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), repo = path.join(here, '../..'), web = path.join(repo, 'web'), out = fs.mkdtempSync(path.join(os.tmpdir(), 'kta-herowalk-'));
execFileSync('node', [path.join(repo, 'tools/softgl/build.mjs'), repo, path.join(here, 'herowalk/entry.ts'), out], { stdio: ['ignore', 'ignore', 'inherit'] });
const g2d = new Proxy(function () {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'data' ? new Uint8ClampedArray(4) : g2d), apply: () => g2d, set: () => true }), canvas = () => ({ width: 1, height: 1, style: {}, getContext: () => g2d, addEventListener() {} });
Object.assign(globalThis, { document: { createElement: canvas, createElementNS: canvas, getElementById: () => null, addEventListener() {}, documentElement: { style: {} }, body: {} }, window: globalThis, location: { search: '?quality=high', href: 'http://localhost/', hostname: 'localhost' }, localStorage: { getItem: () => null, setItem() {}, removeItem() {} }, addEventListener() {} });
globalThis.fetch = async () => new Response(fs.readFileSync(path.join(web, 'public/data/seoul.terrain.bin')));
const { open, walk } = await import(pathToFileURL(path.join(out, 'page.mjs')).href); fs.rmSync(out, { recursive: true });
const dir = path.join(web, 'public/data/tiles'), parts = fs.readdirSync(dir).filter((f) => f.startsWith('seoul_')).sort().map((f) => fs.readFileSync(path.join(dir, f))), head = Buffer.alloc(8 + 4 * parts.length);
head.write('KTAM'); head.writeUInt32LE(parts.length, 4); parts.forEach((p, i) => head.writeUInt32LE(p.length, 8 + 4 * i));
const stations = path.join(web, 'public/data/stations'), plans = JSON.parse(fs.readFileSync(path.join(stations, 'index.json'), 'utf8')).filter((s) => s.ready).map((s) => fs.readFileSync(path.join(stations, `${s.key}.json`), 'utf8'));
const S = await open(fs.readFileSync(path.join(web, 'src/wasm/kta_wasm_bg.wasm')), new Uint8Array(Buffer.concat([head, ...parts])), `[${plans.join(',')}]`);
const HALL = [[4064, 331], [4030, 352], [3991, 360], [3950, 352], [3921, 349.5]], WEST = [[3908.8, 344.1], [3897, 356.6], [3878.2, 374.6], [3872, 380]];
const WAYS = {
  'great stairs, hall, out in the west': [[4100, 277], [4095, 277], [4080, 277], [4076, 300], [4079, 332], ...HALL, ...WEST],
  'back again': [...[...WEST].reverse(), ...[...HALL].reverse(), [4079, 332], [4076, 300], [4080, 271], [4099, 271]],
  'southern stairs': [[4107, 306], [4092, 312.5], [4080, 312]],
  'northern stairs': [[4082, 226], [4063, 226], [4060, 222]],
  'moving stairs from the square': [[4103, 298.6], [4087, 306], [4078, 310]],
  'moving stairs from the subway': [[4079, 249.5], [4062, 257.2], [4061, 270]],
  'moving stairs in the west': [[3883.3, 379], [3901.6, 361.5], [3905, 348]],
  'along the shops': [[4100, 277], [4080, 277], [4058, 290], [4060, 262], [4058, 246], [4050, 230]],
};
const SHUT = { 'through the glass of the hall': [[4100, 277], [4080, 277], [4072, 316], [4060, 324]], 'off the deck': [[4100, 277], [4080, 277], [4079, 271], [4078, 262]], 'under the deck': [[4076, 272], [4076, 262], [4070, 275]] };
const only = process.argv[2], root = path.join(web, 'src/render/heroes/districts');
if (only && only !== 'seoulstn') for (const o of [WAYS, SHUT]) for (const k of Object.keys(o)) delete o[k];
for (const d of fs.readdirSync(root)) {
  const f = path.join(root, d, 'ways.json');
  if (!fs.existsSync(f) || (only && only !== d)) continue;
  const w = JSON.parse(fs.readFileSync(f, 'utf8'));
  for (const [k, v] of Object.entries(w.ways ?? {})) WAYS[`${d}: ${k}`] = v;
  for (const [k, v] of Object.entries(w.shut ?? {})) SHUT[`${d}: ${k}`] = v;
}
let bad = 0;
for (const [n, w] of Object.entries(WAYS)) { const r = walk(S, w); bad += !!r.stuck; console.log(r.stuck ? `STUCK before point ${r.stuck}` : 'ok', n, JSON.stringify(r.stuck ? r : r.log)); }
for (const [n, w] of Object.entries(SHUT)) { const r = walk(S, w); bad += !r.stuck; console.log(r.stuck ? 'shut' : 'OPEN', n, JSON.stringify(r)); }
process.exit(bad ? 1 : 0);
