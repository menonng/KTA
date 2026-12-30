// Pictures of station halls (and street exits) from a page with nothing but the stations on it:
// about 12 s a picture on the software renderer, where the whole game takes minutes.
//
//   node tools/checks/stationpage.mjs <out folder> [views.json] [ix,iz]      (cd web && npm ci first)
//
// views.json: [{ n: name, s: station, l: line, w: 'platform' | 'concourse', e: [x, up, z], t: [...], fov }],
// eye and target in the box's own axes; { at: [x, floor y, z, yaw] } instead of s, l, w: any place (passages); { street: 1 } looks at the station's nearest exit instead.
// { world: 1 }: eye and target as they are, in map metres. PLANS=hongik,…: these stations in their planned shape
// (planpics.entry.ts with VIEWS=<folder> writes the views it takes itself as <folder>/<key>.json, to use here).
// COST=1: first what building each planned station costs the page, sliced as in the game. BAKED=1: the
// stations' geometry from their files (stationbake.mjs).
// ENTRY=landmarkpage.entry.ts: the palace, the squares and the landmark models instead (see there); X=&a=b: more for the address.
// QUAL=ultra|high|..., AGAIN=1 (take pictures that are there already), PORT=5267.
// Each line: draw calls, triangles, programs, textures, ms to build the halls in view.
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium, launch } from './pw.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const web = path.resolve(here, '../../web');
const { build } = await import(pathToFileURL(path.join(path.dirname(createRequire(path.join(web, 'package.json')).resolve('vite/package.json')), 'dist/node/index.js')));
const [OUT = 'stationpage', VIEWS, TC] = process.argv.slice(2);
const P = (s, l) => ({ n: `${s}${l}-p`, s, l, e: [0.4, 1.65, -22], t: [-0.6, 1.5, 12] });
const views = VIEWS ? JSON.parse(fs.readFileSync(VIEWS)).filter((v) => !process.env.ONLY || process.env.ONLY.split(",").includes(v.n)) : [P('홍대입구', 2), P('합정', 6), P('공덕', 5), P('시청', 2), P('종로3가', 1), P('서울역', 4)];
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'stationpage-')), dist = path.join(tmp, 'dist'), pub = path.join(web, 'public');
fs.writeFileSync(path.join(tmp, 'index.html'), `<!doctype html><html><head><style>body{margin:0}canvas{display:block}</style></head><body><canvas id="view"></canvas><div id="hud"></div><script type="module" src="./page.ts"></script></body></html>`);
fs.writeFileSync(path.join(tmp, 'page.ts'), `import ${JSON.stringify(path.join(here, process.env.ENTRY ?? 'stationpage.entry.ts'))};`);
await build({ root: tmp, configFile: false, base: './', publicDir: false, logLevel: 'error', resolve: { alias: { three: path.join(web, 'node_modules/three'), pretendard: path.join(web, 'node_modules/pretendard') } }, build: { target: 'es2022', outDir: dist, assetsInlineLimit: 0, chunkSizeWarningLimit: 9999 } });
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.wasm': 'application/wasm', '.json': 'application/json', '.woff2': 'font/woff2' };
const port = Number(process.env.PORT ?? 5267);
const srv = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]);
  const f = [dist, pub].map((d) => path.join(d, u === '/' ? 'index.html' : u)).find((x) => fs.existsSync(x));
  if (!f) return r.writeHead(404).end();
  r.writeHead(200, { 'content-type': mime[path.extname(f)] ?? 'application/octet-stream' });
  fs.createReadStream(f).pipe(r);
}).listen(port, '127.0.0.1');
fs.mkdirSync(OUT, { recursive: true });
const t0 = Date.now(), say = (...a) => console.log(((Date.now()-t0)/1000).toFixed(0)+'s', ...a);
const b = await chromium.launch(launch);
try {
  const page = await b.newPage({ viewport: { width: 1600, height: 900 } });
  page.on('pageerror', (e) => say('ERR', String(e).slice(0, 500)));
  page.on('console', (m) => { if (m.type() === 'error') say('CON', m.text().slice(0, 700)); });
  await page.goto(`http://127.0.0.1:${port}/?quality=${process.env.QUAL ?? 'ultra'}&tc=${TC ?? ''}&plans=${process.env.PLANS ?? ''}${process.env.BAKED ? '&baked=1' : ''}${process.env.X ?? ''}`);
  await page.waitForFunction(() => window.ready || window.err, null, { timeout: 250000, polling: 300 });
  const err = await page.evaluate(() => window.err); if (err) throw new Error(err);
  say('ready', JSON.stringify(await page.evaluate(() => window.T)));
  if (process.env.COST) for (let i = 0; i < process.env.PLANS.split(',').length; i++) say('cost', JSON.stringify(await page.evaluate((i) => window.cost(i), i)));
  for (const v of views) {
    if (fs.existsSync(`${OUT}/${v.n}.jpg`) && !process.env.AGAIN) continue;
    const { n, ...q } = v;
    const r = await page.evaluate((v) => window.view(v), q);
    if (!r) { say(n, 'none'); continue; }
    fs.writeFileSync(`${OUT}/${n}.jpg`, Buffer.from(r.url.split(',')[1], 'base64')); delete r.url;
    say(n, JSON.stringify(r));
  }
} finally { await b.close(); srv.close(); fs.rmSync(tmp, { recursive: true, force: true }); }
