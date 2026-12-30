// Pictures of a street from a page with nothing but the street on it (buildings, ground, signs, street
// furniture, trees: no people, cars or shop insides), where the whole game takes minutes a view.
//
//   node tools/checks/streetpage.mjs <out folder> <views.json> [ix,iz]      (cd web && npm ci first)
//
// views.json: [{ name, eye: [x, up, z], to: [x, up, z], h: hour (13), fov (60) }] or { views: [...] }, in map
// metres, or { name, eye, near: 'TUB', nth: 0 } for the nth nearest piece of that kind; HOURS=13,21 takes each view at these hours. The light map round tile ix,iz (default 0,0).
// QUAL=ultra|high|..., AGAIN=1 (take pictures that are there already), ONLY=name,.., X=&nostreetset, PORT=5268.
// BOXES=<file>: the solid boxes of render/streetset.ts on the way, for PARKOBS=<file> examples/lanecheck.
// Each line: draw calls, triangles, programs, textures, ms, what render/streetset.ts put there.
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
const [OUT = 'streetpage', VIEWS, TC] = process.argv.slice(2);
let views = JSON.parse(fs.readFileSync(VIEWS));
views = (views.views ?? views).filter((v) => !process.env.ONLY || process.env.ONLY.split(',').includes(v.name));
views = views.flatMap((v) => (process.env.HOURS ?? `${v.h ?? 13}`).split(',').map((h) => ({ ...v, h: +h, n: `${v.name}_${h}` })));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'streetpage-')), dist = path.join(tmp, 'dist'), pub = path.join(web, 'public');
fs.writeFileSync(path.join(tmp, 'index.html'), `<!doctype html><html><head><style>body{margin:0}canvas{display:block}</style></head><body><canvas id="view"></canvas><div id="hud"></div><script type="module" src="./page.ts"></script></body></html>`);
fs.writeFileSync(path.join(tmp, 'page.ts'), `import ${JSON.stringify(path.join(here, 'streetpage.entry.ts'))};`);
await build({ root: tmp, configFile: false, base: './', publicDir: false, logLevel: 'error', resolve: { alias: { three: path.join(web, 'node_modules/three'), pretendard: path.join(web, 'node_modules/pretendard') } }, build: { target: 'es2022', outDir: dist, assetsInlineLimit: 0, chunkSizeWarningLimit: 9999 } });
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.wasm': 'application/wasm', '.json': 'application/json', '.woff2': 'font/woff2' };
const port = Number(process.env.PORT ?? 5268);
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
  await page.goto(`http://127.0.0.1:${port}/?quality=${process.env.QUAL ?? 'ultra'}&tc=${TC ?? ''}${process.env.X ?? ''}`);
  await page.waitForFunction(() => window.ready || window.err, null, { timeout: 250000, polling: 300 });
  const err = await page.evaluate(() => window.err); if (err) throw new Error(err);
  say('ready', JSON.stringify(await page.evaluate(() => window.T)));
  const boxes = new Set();
  for (const v of views) {
    if (fs.existsSync(`${OUT}/${v.n}.jpg`) && !process.env.AGAIN) continue;
    const { n, ...q } = v;
    const r = await page.evaluate((v) => window.view(v), q);
    if (!r) { say(n, 'none'); continue; }
    fs.writeFileSync(`${OUT}/${n}.jpg`, Buffer.from(r.url.split(',')[1], 'base64')); delete r.url;
    say(n, JSON.stringify(r));
    if (process.env.BOXES) for (const l of (await page.evaluate(() => window.set?.boxes() ?? '')).split('\n')) if (l) boxes.add(l);
  }
  if (process.env.BOXES) fs.writeFileSync(process.env.BOXES, [...boxes].join('\n'));
} finally { await b.close(); srv.close(); fs.rmSync(tmp, { recursive: true, force: true }); }
