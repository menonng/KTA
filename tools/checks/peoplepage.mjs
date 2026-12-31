// Close-up pictures of crowd bodies on a page of their own, with the game's material: half a minute
// in all on the software renderer. Look here before a body goes in: maps, hair cards, seams.
//
//   node tools/checks/peoplepage.mjs <out folder> [name,name,… | first | second]      (cd web && npm ci first)
//
// STREET=2 [TEMP=4] [BACK=1]: the named bodies dressed for the weather, with hair, glasses and bags.
// Rows of five: <out>/people_<n>.jpg, faces above, whole bodies below. YAW=0.6 turns them,
// GAIT=walk2,run,2.9: eight moments of a stride per body, by clip or by speed (m/s, blended as the
// protagonist's; body `hero` is him).
// ACT=sing gives an upper-body clip, PORT=5268. WEB=<folder>: another copy's web/ (its src and public).
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium, launch } from './pw.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const web = path.resolve(process.env.WEB ?? path.join(here, '../../web'));
const { build } = await import(pathToFileURL(path.join(path.dirname(createRequire(path.join(web, 'package.json')).resolve('vite/package.json')), 'dist/node/index.js')));
const [OUT = 'peoplepage', WHO = 'second'] = process.argv.slice(2);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'peoplepage-')), dist = path.join(tmp, 'dist'), pub = path.join(web, 'public');
fs.writeFileSync(path.join(tmp, 'index.html'), '<!doctype html><body style="margin:0"><canvas id="view"></canvas><script type="module" src="./page.ts"></script></body>');
fs.writeFileSync(path.join(tmp, 'page.ts'), fs.readFileSync(path.join(here, 'peoplepage.entry.ts'), 'utf8').replaceAll('../../web/src/', web + '/src/'));
await build({ root: tmp, configFile: false, base: './', publicDir: false, logLevel: 'error', resolve: { alias: { three: path.join(web, 'node_modules/three') } }, build: { target: 'es2022', outDir: dist, assetsInlineLimit: 0, chunkSizeWarningLimit: 9999 } });
if (process.env.DRY) process.exit(0); // (does it build)
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.wasm': 'application/wasm', '.json': 'application/json' };
const port = Number(process.env.PORT ?? 5268);
const srv = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]);
  const f = [dist, pub].map((d) => path.join(d, u === '/' ? 'index.html' : u)).find((x) => fs.existsSync(x));
  if (!f) return r.writeHead(404).end();
  r.writeHead(200, { 'content-type': mime[path.extname(f)] ?? 'application/octet-stream' });
  fs.createReadStream(f).pipe(r);
}).listen(port, '127.0.0.1');
fs.mkdirSync(OUT, { recursive: true });
const b = await chromium.launch(launch);
try {
  const page = await b.newPage({ viewport: { width: 1600, height: 1100 } });
  page.on('pageerror', (e) => console.log('ERR', String(e).slice(0, 500)));
  page.on('console', (m) => { if (m.type() === 'error') console.log('CON', m.text().slice(0, 700)); });
  await page.goto(`http://127.0.0.1:${port}/?quality=ultra`);
  await page.waitForFunction(() => window.ready || window.err, null, { timeout: 300000, polling: 300 });
  const err = await page.evaluate(() => window.err); if (err) throw new Error(err);
  const all = await page.evaluate(() => window.names), n1 = all.indexOf('f_long') < 0 ? all.length : all.indexOf('f_long');
  const who = WHO === 'first' ? all.slice(0, n1) : WHO === 'second' ? all.slice(n1) : WHO.split(',');
  if (process.env.STREET) {
    // STREET=<pictures>: people as the street has them, TEMP=4 (°C felt), BACK=1 from behind
    for (let k = 0; k < Number(process.env.STREET); k++) {
      const f = `${OUT}/street_${process.env.TAG ?? ''}${k}.jpg`;
      fs.writeFileSync(f, Buffer.from((await page.evaluate(([n, k, t, b]) => window.street(n, k, t, b), [who, k, Number(process.env.TEMP ?? 4), !!process.env.BACK])).split(',')[1], 'base64'));
      console.log(f);
    }
    who.length = 0;
  }
  if (process.env.GAIT) {
    for (const n of who) for (const g of process.env.GAIT.split(',')) {
      const f = `${OUT}/gait_${n}_${g}.jpg`;
      fs.writeFileSync(f, Buffer.from((await page.evaluate(([n, g]) => window.gait(n, g), [n, g])).split(',')[1], 'base64'));
      console.log(f);
    }
    who.length = 0;
  }
  for (let i = 0; i < who.length; i += 5) {
    const row = who.slice(i, i + 5), f = `${OUT}/people_${i / 5}.jpg`;
    fs.writeFileSync(f, Buffer.from((await page.evaluate(([r, y, a]) => window.row(r, y, a), [row, Number(process.env.YAW ?? 0), process.env.ACT])).split(',')[1], 'base64'));
    console.log(f, row.join(' '));
  }
} finally { await b.close(); srv.close(); fs.rmSync(tmp, { recursive: true, force: true }); }
