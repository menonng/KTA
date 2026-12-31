// node act.mjs <scene.mjs> <outdir>: boot the game and act a scene, a picture every few loop frames.
// The scene's default export gets { K, run(frames), shot(name, eye, to, fov), say, nap }. env as game.mjs.
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
import './domj.mjs'; import { stats } from './gl.mjs';
const [SCENE, OUT] = process.argv.slice(2); fs.mkdirSync(OUT, { recursive: true });
const t0 = Date.now(), say = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(0) + 's', ...a);
process.on('unhandledRejection', (e) => say('REJ', String(e?.stack ?? e).slice(0, 700))); process.on('uncaughtException', (e) => say('EXC', String(e?.stack ?? e).slice(0, 900)));
stats.skip = true;
const later = globalThis.setTimeout; globalThis.setTimeout = window.setTimeout = (f, t, ...a) => later(f, t >= 1000 ? t / 20 : t, ...a);
await import(pathToFileURL(path.join(process.env.DIST, 'page.mjs')));
const nap = (ms) => new Promise((r) => later(r, ms));
while (!(globalThis.__kta && document.getElementById('loading')?.classList.contains('hidden'))) { globalThis.__pump(); await nap(5); if (Date.now() - t0 > 200000) { say('boot stuck'); process.exit(1); } }
// (a clock of its own: 30 frames a second however long one takes)
let clock = performance.now() + 1000;
const K = globalThis.__kta, run = async (k) => { for (let i = 0; i < k; i++) { globalThis.__pump((clock += 1000 / 30)); await nap(1); } };
const shot = (name, eye, to, fov = 50, n = 1) => {
  stats.skip = false; for (let i = 0; i < n; i++) K.frame(...eye, ...to, fov, false); stats.skip = true;
  fs.writeFileSync(`${OUT}/${name}.jpg`, Buffer.from(document.querySelector('canvas').toDataURL('image/jpeg').split(',')[1], 'base64'));
};
// (the game's own camera and frame)
const view = async (name, n = 2) => {
  stats.skip = false; for (let i = 0; i < n; i++) { globalThis.__pump((clock += 1000 / 30)); if (i < n - 1) await nap(1); } stats.skip = true;
  fs.writeFileSync(`${OUT}/${name}.jpg`, Buffer.from(document.querySelector('canvas').toDataURL('image/jpeg').split(',')[1], 'base64'));
};
const key = async (code, frames = 0) => { window.dispatchEvent(new KeyboardEvent('keydown', { code, key: code })); if (frames) await run(frames); window.dispatchEvent(new KeyboardEvent('keyup', { code })); };
say('game up');
try { await (await import(pathToFileURL(path.resolve(SCENE)))).default({ K, run, shot, view, key, say, nap }); } catch (e) { say('ERR', e.stack); }
process.exit(0);
