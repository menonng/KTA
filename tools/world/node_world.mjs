// The game's core on the committed tiles, in Node, for the tools that place things by it
// (race_courses.mjs, bodyshop_sites.mjs): `game` is the wasm core, `L` the traffic lanes as
// render/traffic.ts builds them (bundled with the rolldown that vite brings; `npm ci` in web/ first).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const web = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../web');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kta-races-'));
const entry = path.join(web, 'src/__race_entry.ts');
fs.writeFileSync(entry, "export { buildLanes } from './render/traffic';\nexport { route } from './sim/taxi';\nexport { loadTerrain, terrainForCore } from './render/terrain';\n" +
  // (the layers that name places: stop_names.mjs)
  "export { loadDongs, dongAt } from './sim/dongs';\nexport { Facilities } from './render/facilities';\nexport { parseFlat, nameSites, NAMES as BRANDS } from './render/complexes';\nexport * as uses from './render/uses';\n");
try {
  execFileSync(process.execPath, [path.join(web, 'node_modules/rolldown/bin/cli.mjs'), entry, '-f', 'esm', '-d', tmp], { cwd: web });
} finally {
  fs.unlinkSync(entry);
}
// what the bundled modules touch while loading
const nothing = new Proxy(() => nothing, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : nothing), apply: () => nothing });
Object.assign(globalThis, { window: globalThis, document: { createElement: () => ({ getContext: () => nothing, style: {} }), body: {}, documentElement: { style: {} } }, location: { search: '' }, localStorage: { getItem: () => null, setItem() {} }, sessionStorage: { getItem: () => null, setItem() {} }, addEventListener() {} });
const mod = await import(pathToFileURL(path.join(tmp, fs.readdirSync(tmp).find((f) => f.endsWith('.js')))).href);
const { buildLanes, route, loadTerrain, terrainForCore } = mod;
export const names = mod;
const w = await import(pathToFileURL(path.join(web, 'src/wasm/kta_wasm.js')).href);
w.initSync({ module: fs.readFileSync(path.join(web, 'src/wasm/kta_wasm_bg.wasm')) });
export const data = path.join(web, 'public/data');
const parts = JSON.parse(fs.readFileSync(path.join(data, 'seoul.tiles.json'), 'utf8')).tiles.map((t) => fs.readFileSync(path.join(data, t.file)));
const head = 8 + 4 * parts.length;
const map = new Uint8Array(head + parts.reduce((a, q) => a + q.length, 0));
const dv = new DataView(map.buffer);
map.set([0x4b, 0x54, 0x41, 0x4d]);
dv.setUint32(4, parts.length, true);
let off = head;
parts.forEach((q, i) => {
  dv.setUint32(8 + 4 * i, q.length, true);
  map.set(q, off);
  off += q.length;
});
const gb = new w.GameBoot(map, 20261127, 100);
// (the road decks are laid over the land, as main.ts does)
const land = await loadTerrain(`data:application/octet-stream;base64,${fs.readFileSync(path.join(data, 'seoul.terrain.bin')).toString('base64')}`);
if (land) gb.set_land(...terrainForCore(land));
else console.warn('no terrain: decks as on flat land');
const real = path.join(data, 'seoul.realuse.json');
if (fs.existsSync(real)) {
  const u = JSON.parse(fs.readFileSync(real, 'utf8'));
  gb.set_real_uses(new Float32Array(u.flat));
  gb.set_grounds(new Float32Array(u.grounds));
}
while (!gb.step());
export const game = gb.finish();
export const L = buildLanes(new Float32Array(game.minimap_roads()), new Float32Array(game.lane_plan()));
export { route };
export const done = () => {
  fs.rmSync(tmp, { recursive: true });
  process.exit(0);
};
