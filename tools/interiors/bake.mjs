// Bake the rooms of rooms.js (bake.html in a headless browser) and encode them for the game.
//   node tools/interiors/bake.mjs <work_dir> [--port 5196] [--samples 64] [--only id,id] [--encode-only]
// Writes <work_dir>/<id>.rgba (1024x512 RGBA, rows bottom to top) and <id>.jpg (preview), then
// web/public/textures/interiors/<id>.ktx2 (UASTC RGBA, sRGB colour with linear depth in alpha,
// mipmapped, RDO + Zstd) and index.json (layer order, room kinds and sizes, the projection K).
// Run from the repository root. Needs Playwright (global) and tools/asset-pipeline's node_modules.
import http from 'node:http';
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, mkdirSync, existsSync, statSync } from 'node:fs';
import { join, extname, resolve } from 'node:path';

const args = process.argv.slice(2);
const work = resolve(args[0] ?? 'interiors-work');
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const port = Number(opt('--port', '5196'));
const samples = Number(opt('--samples', '64'));
const only = opt('--only', null)?.split(',');
const root = resolve('.');
const outDir = join(root, 'web/public/textures/interiors');
mkdirSync(work, { recursive: true });
mkdirSync(outDir, { recursive: true });
const IW = 1024, IH = 512, K = 1.0;

let meta = existsSync(join(work, 'meta.json')) ? JSON.parse(readFileSync(join(work, 'meta.json'), 'utf8')) : {};

if (!args.includes('--encode-only')) {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript' };
  const server = http.createServer((req, res) => {
    const p = join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
    if (!p.startsWith(root) || !existsSync(p) || statSync(p).isDirectory()) {
      res.writeHead(404);
      return res.end();
    }
    res.writeHead(200, { 'content-type': types[extname(p)] ?? 'application/octet-stream' });
    res.end(readFileSync(p));
  });
  await new Promise((r) => server.listen(port, '127.0.0.1', r));
  const { chromium } = createRequire('/usr/lib/node_modules/')('playwright');
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage();
    page.on('console', (m) => console.log('[page]', m.text()));
    page.on('pageerror', (e) => console.log('[pageerror]', e.message));
    await page.goto(`http://127.0.0.1:${port}/tools/interiors/bake.html`);
    await page.waitForFunction(() => window.ready === true, null, { timeout: 60000 });
    const ids = await page.evaluate(() => window.roomIds);
    for (let i = 0; i < ids.length; i++) {
      if (only && !only.includes(ids[i])) continue;
      const r = await page.evaluate(([i, s]) => window.bake(i, s), [i, samples]);
      writeFileSync(join(work, `${r.id}.rgba`), Buffer.from(r.rgba, 'base64'));
      writeFileSync(join(work, `${r.id}.jpg`), Buffer.from(r.preview.split(',')[1], 'base64'));
      meta[r.id] = { kind: r.kind, size: r.size, order: i };
      console.log(`${r.id}: ${r.ms} ms, exposure ${r.exposure.toFixed(3)}`);
      writeFileSync(join(work, 'meta.json'), JSON.stringify(meta, null, 1));
    }
    meta.__ids = ids;
    writeFileSync(join(work, 'meta.json'), JSON.stringify(meta, null, 1));
  } finally {
    await browser.close();
    server.close();
  }
}

// ---- encode
if (args.includes('--bake-only')) process.exit(0);
const { NodeBasisEncoder } = await import(join(root, 'tools/asset-pipeline/node_modules/ktx2-encoder/dist/node/index.js')).catch(() =>
  createRequire(join(root, 'tools/asset-pipeline/package.json'))('ktx2-encoder'),
);
const mod = await new NodeBasisEncoder().init();
const ids = meta.__ids ?? Object.keys(meta).filter((k) => !k.startsWith('__'));
let total = 0;
for (const id of ids) {
  if (only && !only.includes(id)) continue;
  if (!existsSync(join(work, `${id}.rgba`))) throw new Error(`missing bake: ${id}`);
  const enc = new mod.BasisEncoder();
  enc.setTexType(0);
  enc.setSliceSourceImage(0, new Uint8Array(readFileSync(join(work, `${id}.rgba`))), IW, IH, 0);
  enc.setCreateKTX2File(true);
  enc.setMipGen(true);
  enc.setUASTC(true);
  enc.setPerceptual(true);
  (enc.setKTX2AndBasisSRGBTransferFunc ?? enc.setKTX2SRGBTransferFunc).call(enc, true);
  enc.setKTX2UASTCSupercompression(true);
  enc.setRDOUASTC(true);
  enc.setRDOUASTCQualityScalar(1.0);
  const out = new Uint8Array(IW * IH * 2 + 65536);
  const n = enc.encode(out);
  enc.delete();
  if (!n) throw new Error(`encode failed: ${id}`);
  writeFileSync(join(outDir, `${id}.ktx2`), out.slice(0, n));
  total += n;
  console.log(`${id}.ktx2 ${(n / 1024).toFixed(0)} KiB`);
}
const layers = ids.filter((id) => meta[id]).map((id) => ({ id, kind: meta[id].kind, size: meta[id].size }));
writeFileSync(join(outDir, 'index.json'), JSON.stringify({ size: [IW, IH], k: K, layers }, null, 1) + '\n');
console.log(`total ${(total / 1048576).toFixed(2)} MiB in ${ids.length} layers`);
