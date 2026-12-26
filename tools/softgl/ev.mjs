// node ev.mjs "<js using K>" : boot (no drawing) and print
process.env.EV = process.argv[2]; import './domj.mjs'; import { stats } from './gl.mjs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
process.on('unhandledRejection', () => {}); process.on('uncaughtException', () => {}); stats.skip = true; const L = console.log; console.log = console.warn = () => {};
await import(pathToFileURL(path.join(process.env.DIST, 'page.mjs'))); const nap = (m) => new Promise((r) => setTimeout(r, m));
while (!(globalThis.__kta && document.getElementById('loading')?.classList.contains('hidden'))) { globalThis.__pump(); await nap(5); }
const K = globalThis.__kta; const run = async (k) => { for (let i = 0; i < k; i++) { globalThis.__pump(); await nap(4); } };
try { L(JSON.stringify(await eval(`(async()=>{${process.env.EV}})()`))); } catch (e) { L(e.stack); } process.exit(0);
