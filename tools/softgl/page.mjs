// node page.mjs <outdir> "<js with w = window, save(name, dataUrl)>" : a page that sets window.ready (tools/checks/*.entry.ts), and pictures of it
import './domj.mjs'; import { renderer } from './gl.mjs'; import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const [OUT, JS] = process.argv.slice(2); fs.mkdirSync(OUT, { recursive: true }); console.log(renderer());
process.on('unhandledRejection', (e) => { console.log('REJ', String(e?.stack ?? e).slice(0, 900)); process.exit(1); });
await import(pathToFileURL(path.join(process.env.DIST, 'page.mjs')));
for (let i = 0; !window.ready && !window.err && i < 4000; i++) { globalThis.__pump?.(); await new Promise((r) => setTimeout(r, 20)); }
if (window.err || !window.ready) { console.log('page:', window.err ?? 'not ready'); process.exit(1); }
const save = (n, u) => fs.writeFileSync(`${OUT}/${n}.jpg`, Buffer.from(u.split(',')[1], 'base64'));
await new (Object.getPrototypeOf(async function () {}).constructor)('w', 'save', JS)(window, save); process.exit(0);
