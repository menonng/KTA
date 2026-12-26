// node game.mjs <views.json> <outdir>: the whole game (web/src/main.ts) in Node. env as shoot.mjs + HTML, FRAMES (loop frames with drawing off before a picture)
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
import './domj.mjs'; import { renderer, stats } from './gl.mjs';
const [VIEWS, OUT] = process.argv.slice(2); fs.mkdirSync(OUT, { recursive: true });
const t0 = Date.now(), say = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(0) + 's', ...a);
process.on('unhandledRejection', (e) => say('REJ', String(e?.stack ?? e).slice(0, 700))); process.on('uncaughtException', (e) => say('EXC', String(e?.stack ?? e).slice(0, 900)));
say(renderer()); stats.skip = true;
// (what the page loads seconds after the start comes at once)
const later = globalThis.setTimeout; globalThis.setTimeout = window.setTimeout = (f, t, ...a) => later(f, t >= 1000 ? t / 20 : t, ...a);
await import(pathToFileURL(path.join(process.env.DIST, 'page.mjs')));
const nap = (ms) => new Promise((r) => later(r, ms));
const done = () => document.getElementById('loading')?.classList.contains('hidden');
let n = 0; while (!(globalThis.__kta && done())) { globalThis.__pump(); await nap(5); if (Date.now() - t0 > 1000 * (process.env.BOOT ?? 200)) { say('boot stuck', document.getElementById('loading')?.textContent); process.exit(1); } if (++n % 2000 === 0) say(document.getElementById('loading')?.textContent); }
say('game up');
const run = async (k) => { for (let i = 0; i < k; i++) { globalThis.__pump(); await nap(4); } };
let V = JSON.parse(fs.readFileSync(VIEWS)); V = V.views ?? V; if (process.env.ONLY) V = V.filter((v) => process.env.ONLY.split(',').includes(v.name));
const deck = (x, z) => { const h = K.rayDown(x, z); console.log('deck', JSON.stringify(h).slice(0, 200)); const y = (Array.isArray(h) ? h[0] : h); return typeof y === 'number' ? y : y?.y ?? y?.point?.y ?? 10; };
const K = globalThis.__kta; let last = null;
const LATE = ['alley', 'frontage', 'streetSet', 'surfDecals'];
if (!/quality=(low|basic)/.test(process.env.QS)) for (let i = 0; i < 400 && LATE.some((k) => !K[k]); i++) await run(1);
say('late parts', LATE.filter((k) => K[k]).join(' '));
const flush = () => { for (const k of LATE) try { K[k]?.flush?.(); } catch (e) { say(k, String(e)); } };
for (const v of V) {
  if (v.h != null) { K.setTime(v.h); }
  const at = v.at ?? [v.eye[0], v.eye[2]]; if (String(at) !== last) { K.teleport(...at); await run(+(process.env.FRAMES ?? 260)); last = String(at); } else await run(30);
  if (process.env.EVAL) say('eval', JSON.stringify(await eval(process.env.EVAL)));
  if (v.eye[1] === 'deck') v.eye[1] = deck(v.eye[0], v.eye[2]) + 1.65;
  stats.skip = true; const a = [...v.eye, ...v.to, v.fov ?? 60, false];
  K.frame(...a); K.crowdFor?.(...a.slice(0, 7)); flush(); await run(12); K.frame(...a); K.crowdFor?.(...a.slice(0, 7)); await nap(5);
  if (v.set) { const env = K.env, d = env.grade.day, sc = env.scene; eval(v.set); }
  stats.skip = false; stats.draws = 0; const f0 = Date.now(); for (let i = 0; i < +(process.env.N ?? 3); i++) K.frame(...a);
  fs.writeFileSync(`${OUT}/${v.name}${v.h != null ? '_' + v.h : ''}.jpg`, Buffer.from(document.querySelector('canvas').toDataURL('image/jpeg').split(',')[1], 'base64'));
  if (process.env.AFTER) say('after', JSON.stringify(await eval(process.env.AFTER)));
  stats.skip = true; const s = K.stats(); say(v.name, `${Date.now() - f0} ms`, 'draws', stats.draws, 'tris', s.triangles, 'calls', s.calls);
}
process.exit(0);
