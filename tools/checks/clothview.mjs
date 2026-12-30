// The crowd's clothes on their bodies without a browser: cut, skinned and drawn in Node by a small
// rasterizer (no light but one, no maps of the body), in a few seconds. For shapes: hems, collars,
// how a sleeve bends in a clip. The game's own picture is peoplepage.mjs.
//
//   node tools/checks/clothview.mjs <out.png> <body,body,…> <cloth+cloth,cloth,…>
// Clothes in the order they go on (trousers first: what comes later hides what is under it).
//   CLIP=idle U=0.3 YAW=0.5 ZOOM=0.9,2 (middle height, height shown; m) SIZE=1600x700
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url)), web = path.join(here, '../../web');
const [out, who, what] = process.argv.slice(2);
const req = createRequire(path.join(web, 'package.json'));
const vite = path.dirname(req.resolve('vite/package.json'));
const { build } = await import(pathToFileURL(path.join(vite, 'dist/node/index.js')));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'clothview-'));
await build({ root: web, configFile: false, publicDir: false, logLevel: 'error', resolve: { alias: { three: path.join(web, 'node_modules/three') } }, build: { target: 'es2022', outDir: tmp, emptyOutDir: false, minify: false, lib: { entry: path.join(here, 'clothview.entry.ts'), formats: ['es'], fileName: 'v' } } });
globalThis.window = globalThis;
globalThis.location = { search: '', href: 'http://x/', hostname: 'x' };
globalThis.localStorage = { getItem: () => null, setItem() {} };
globalThis.document = { createElement: () => ({ getContext: () => null, style: {} }), addEventListener() {} };
globalThis.addEventListener = () => {};
globalThis.fetch = async (u) => new Response(fs.readFileSync(path.join(web, 'public', String(u))));
const E = process.env, [W, H] = (E.SIZE ?? '1600x700').split('x').map(Number);
const f = fs.readdirSync(tmp).find((x) => /^v\.m?js$/.test(x));
if (E.SHELL_CUT) globalThis.SHELL = true;
globalThis.BIKE = process.env.BIKE;
const { view } = await import(pathToFileURL(path.join(tmp, f)));
const { img, tally } = await view(who.split(','), what.split(',').map((x) => x.split('+')), E.CLIP ?? 'idle', Number(E.U ?? 0.3), Number(E.YAW ?? 0), W, H, (E.ZOOM ?? '0.9,2').split(',').map(Number));
const chunk = (t, d) => {
  const b = Buffer.alloc(8 + d.length + 4);
  b.writeUInt32BE(d.length, 0);
  b.write(t, 4, 'latin1');
  d.copy(b, 8);
  b.writeUInt32BE(zlib.crc32(b.subarray(4, 8 + d.length)), 8 + d.length);
  return b;
};
const head = Buffer.alloc(13);
head.writeUInt32BE(W, 0);
head.writeUInt32BE(H, 4);
head.set([8, 2, 0, 0, 0], 8);
const raw = Buffer.alloc((W * 3 + 1) * H);
for (let y = 0; y < H; y++) Buffer.from(img.buffer, y * W * 3, W * 3).copy(raw, y * (W * 3 + 1) + 1);
fs.writeFileSync(out, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
console.log(out, 'triangles of cloth:', tally.join(', '));
process.exit(0);
