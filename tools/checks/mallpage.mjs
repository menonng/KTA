// Pictures of 애겸타워's mall and its outside from a page with nothing else on it (no city round it): some
// seconds a picture on the software renderer. For seeing how full a floor is, not for the final look.
//
//   node tools/checks/mallpage.mjs <out folder> <views.json>      (cd web && npm ci first)
//
// views.json: [{ n: name, f: floor 0..4 | 9, e: [u, y over the floor, v], t: [...], fov, time, out: 1 with the tower, bare: 1 without the bark shades }],
// u and v along and across the tower (web/src/render/aqsite.ts). QUAL, AGAIN=1, PORT=5267, W=1600.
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
const [OUT = 'mallpage', VIEWS] = process.argv.slice(2);
const views = JSON.parse(fs.readFileSync(VIEWS));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mallpage-')), dist = path.join(tmp, 'dist'), pub = path.join(web, 'public');
fs.writeFileSync(path.join(tmp, 'index.html'), `<!doctype html><html><head><style>body{margin:0}canvas{display:block}</style></head><body><canvas id="view"></canvas><div id="hud"></div><script type="module" src="./page.ts"></script></body></html>`);
fs.writeFileSync(path.join(tmp, 'page.ts'), `import ${JSON.stringify(path.join(here, 'mallpage.entry.ts'))};`);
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
  const page = await b.newPage({ viewport: { width: Number(process.env.W ?? 1600), height: Math.round(Number(process.env.W ?? 1600) * 0.5625) } });
  page.on('pageerror', (e) => say('ERR', String(e).slice(0, 500)));
  page.on('console', (m) => { if (m.type() === 'error') say('CON', m.text().slice(0, 700)); });
  await page.goto(`http://127.0.0.1:${port}/?quality=${process.env.QUAL ?? 'ultra'}`);
  await page.waitForFunction(() => window.ready || window.err, null, { timeout: 250000, polling: 300 });
  const err = await page.evaluate(() => window.err); if (err) throw new Error(err);
  say('ready', '');
  for (const v of views) {
    if (fs.existsSync(`${OUT}/${v.n}.jpg`) && !process.env.AGAIN) continue;
    const { n, ...q } = v;
    const r = await page.evaluate((v) => window.view(v), q);
    if (!r) { say(n, 'none'); continue; }
    fs.writeFileSync(`${OUT}/${n}.jpg`, Buffer.from(r.url.split(',')[1], 'base64')); delete r.url;
    say(n, JSON.stringify(r));
  }
} finally { await b.close(); srv.close(); fs.rmSync(tmp, { recursive: true, force: true }); }
