// node [--expose-gc] perf.mjs <outdir> [first+later seconds]: the main thread's work in the game with nothing drawn (the
// GL draws are skipped): boots with $QS, runs frames in real time, and writes each frame's length,
// its sections (?prof in $QS) and CPU profiles of the first seconds and of the settled street.
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url'; import inspector from 'node:inspector'; import { PerformanceObserver } from 'node:perf_hooks';
import './domj.mjs'; import { stats } from './gl.mjs';
const [OUT, SECS = '60+30'] = process.argv.slice(2); fs.mkdirSync(OUT, { recursive: true });
const t0 = Date.now(), say = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1) + 's', ...a);
process.on('unhandledRejection', (e) => say('REJ', String(e?.stack ?? e).slice(0, 500))); process.on('uncaughtException', (e) => say('EXC', String(e?.stack ?? e).slice(0, 700)));
stats.skip = true;
const gcs = []; new PerformanceObserver((l) => { for (const e of l.getEntries()) gcs.push([e.startTime, e.duration, e.detail?.kind]); }).observe({ entryTypes: ['gc'] });
const ses = new inspector.Session(); ses.connect(); const post = (m, p) => new Promise((r, j) => ses.post(m, p, (e, v) => (e ? j(e) : r(v))));
await post('Profiler.enable'); await post('Profiler.setSamplingInterval', { interval: 500 });
const nap = (ms) => new Promise((r) => setTimeout(r, ms));
const save = async (n) => { const { profile } = await post('Profiler.stop'); fs.writeFileSync(`${OUT}/${n}.cpuprofile`, JSON.stringify(profile)); };
await post('Profiler.start');
await import(pathToFileURL(path.join(process.env.DIST, 'page.mjs')));
while (!(globalThis.__kta && document.getElementById('loading')?.classList.contains('hidden'))) { globalThis.__pump(); await nap(1); if (Date.now() - t0 > 900000) { say('boot stuck'); process.exit(1); } }
await save('boot');
// (from here the graphics calls cost nothing: what is left is the page's own work)
if (!process.env.GL) {
  const g = globalThis.__gl, none = () => {};
  for (const k of Object.keys(g)) {
    if (typeof g[k] !== 'function' || /^(create|get|shader|compile|link|attach|check|is|fence|client|read|make|begin|end)/.test(k)) continue;
    g[k] = /^draw(Arrays|Elements|Range)/.test(k) ? () => { stats.draws++; } : none;
  }
}
say('up', 'heap', (process.memoryUsage().heapUsed / 1e6).toFixed(0), 'rss', (process.memoryUsage().rss / 1e6).toFixed(0));
const K = globalThis.__kta; if (process.env.AT) { const [x, z] = process.env.AT.split(',').map(Number); K.teleport(x, z); }
const frames = [], run = async (secs) => { const e = performance.now() + secs * 1000; while (performance.now() < e) { const a = performance.now(); globalThis.__pump(); const ms = performance.now() - a; frames.push([a, ms, K.profLast ? { ...K.profLast } : null]); await nap(Math.max(0, 1000 / 60 - ms)); } };
const sum = (n, from) => {
  const f = frames.slice(from).map((q) => q[1]).sort((a, b) => a - b), at = (k) => f[Math.min(f.length - 1, Math.floor(f.length * k))].toFixed(1);
  const g = gcs.filter((q) => q[0] >= frames[from][0]), total = g.reduce((a, q) => a + q[1], 0);
  say(n, 'frames', f.length, 'draws/frame', (stats.draws / f.length).toFixed(0), 'median', at(0.5), 'p90', at(0.9), 'p99', at(0.99), 'worst', at(1), '| gc', g.length, total.toFixed(0) + 'ms worst', Math.max(0, ...g.map((q) => q[1])).toFixed(0), '| heap', (process.memoryUsage().heapUsed / 1e6).toFixed(0));
};
const [A, B] = SECS.split('+').map(Number);
for (const [n, half] of [['first', A], ['later', B ?? A]]) { const from = frames.length; stats.draws = 0; await post('Profiler.start'); await run(half); await save(n); sum(n, from); }
if (process.env.EVAL) say('eval', JSON.stringify(await eval(process.env.EVAL), null, 1));
fs.writeFileSync(`${OUT}/frames.json`, JSON.stringify(frames));
const slow = frames.filter((f) => f[1] > 40).sort((a, b) => b[1] - a[1]).slice(0, 40);
for (const f of slow.slice(0, 25)) say('slow', ((f[0] - frames[0][0]) / 1000).toFixed(1) + 's', f[1].toFixed(0) + 'ms', f[2] ? Object.entries(f[2]).filter((q) => q[1] > 4).sort((a, b) => b[1] - a[1]).slice(0, 7).map(([k, v]) => k + ' ' + v.toFixed(0)).join(', ') : '');
if (globalThis.gc) { globalThis.gc(); say('after gc heap', (process.memoryUsage().heapUsed / 1e6).toFixed(0), 'external', (process.memoryUsage().external / 1e6).toFixed(0), 'buffers', (process.memoryUsage().arrayBuffers / 1e6).toFixed(0)); }
if (process.env.SNAP) { const w = fs.createWriteStream(process.env.SNAP); ses.on('HeapProfiler.addHeapSnapshotChunk', (m) => w.write(m.params.chunk)); await post('HeapProfiler.takeHeapSnapshot', { reportProgress: false }); w.end(); await new Promise((r) => w.on('finish', r)); }
process.exit(0);
