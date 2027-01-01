// The production build started in a real browser (Chromium, software graphics), about a minute:
//   node tools/checks/browserstart.mjs <web/dist> <out folder> [more of the query]
// Prints every WebGL error (tools/softgl does not know the browser's own rules: the walls were missing for a
// day for one it let through), how long the cover stayed, the steps of the start, and saves the first picture, the
// first frame's and CPU profiles. env: RUNS=first,again (again: files from the browser's cache) · Q=high|ultra · PAR=300 how long the
// driver takes for a program (ms; the extension that says so is made up here, software graphics lack it; 0: without).
// DRAW=0: what is drawn is left out (programs are still made): the time of the start without software graphics in it,
// the nearest to a real graphics card here.
// LATER=20: one more picture so many seconds on.
// Exit code 1: a WebGL error, an exception, or the game did not come up.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
const { chromium } = createRequire('/usr/lib/node_modules/')('playwright');
const [dist, out, more = ''] = process.argv.slice(2), PAR = Number(process.env.PAR ?? 300);
fs.mkdirSync(out, { recursive: true });
const TYPE = { '.js': 'text/javascript', '.html': 'text/html', '.wasm': 'application/wasm', '.json': 'application/json', '.css': 'text/css' };
const server = http.createServer((q, r) => {
  const f = path.join(dist, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
  fs.stat(f, (e, s) => {
    if (e || !s.isFile()) return void (r.writeHead(404), r.end());
    r.writeHead(200, { 'content-type': TYPE[path.extname(f)] ?? 'application/octet-stream', 'content-length': s.size, 'cache-control': f.includes('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache', 'cross-origin-opener-policy': 'same-origin', 'cross-origin-embedder-policy': 'require-corp' });
    fs.createReadStream(f).pipe(r);
  });
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const home = fs.mkdtempSync(path.join(out, 'browser-'));
const b = await chromium.launchPersistentContext(home, { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--js-flags=--max-old-space-size=6000'], viewport: { width: 640, height: 360 } });
const p = b.pages()[0] ?? (await b.newPage());
const faults = new Map();
p.on('console', (m) => { const t = m.text(); if (/INVALID_|GL_INVALID|WebGL: too many|Shader Error/.test(t)) faults.set(t.slice(0, 200), (faults.get(t.slice(0, 200)) ?? 0) + 1); });
p.on('pageerror', (e) => faults.set(`exception ${e.message}`.slice(0, 200), 1));
if (PAR)
  await p.addInitScript((ms) => {
    const G = WebGL2RenderingContext.prototype, ext = G.getExtension, par = G.getProgramParameter, link = G.linkProgram, src = G.shaderSource, att = G.attachShader, at = new WeakMap(), name = new WeakMap();
    globalThis.__waited = [];
    globalThis.__nameOf = (q) => name.get(q);
    G.shaderSource = function (s, t) { name.set(s, `${/#define SHADER_NAME (.*)/.exec(t)?.[1] ?? ''}/${/#define SHADER_TYPE (.*)/.exec(t)?.[1] ?? ''} ${[...t.matchAll(/^uniform \w+ (\w+)/gm)].slice(-5).map((m) => m[1]).join()} ${t.length}`); src.call(this, s, t); };
    G.attachShader = function (q, s) { name.set(q, name.get(s)); att.call(this, q, s); };
    G.getExtension = function (n) { return n === 'KHR_parallel_shader_compile' ? { COMPLETION_STATUS_KHR: 0x91b1 } : ext.call(this, n); };
    G.linkProgram = function (q) { at.set(q, performance.now()); link.call(this, q); };
    G.getProgramParameter = function (q, k) {
      const a = performance.now(), age = a - (at.get(q) ?? 0);
      if (k === 0x91b1) return age > ms;
      // (a driver not done with it makes the page wait)
      if (age < ms) { while (performance.now() - (at.get(q) ?? 0) < ms); globalThis.__waited.push([name.get(q), Math.round(a), Math.round(ms - age)]); }
      return par.call(this, q, k);
    };
  }, PAR);
if (process.env.DRAW === '0')
  await p.addInitScript(() => {
    const G = WebGL2RenderingContext.prototype;
    for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements', 'clear', 'clearBufferfv', 'blitFramebuffer', 'generateMipmap', 'finish', 'flush', 'readPixels']) G[k] = () => undefined;
  });
// (which calls the page waited in: all of WebGL is timed)
await p.addInitScript(() => {
  const G = WebGL2RenderingContext.prototype, out = (globalThis.__slow = []);
  for (const k of Object.getOwnPropertyNames(G)) {
    const f = Object.getOwnPropertyDescriptor(G, k)?.value;
    if (typeof f !== 'function') continue;
    G[k] = function (...a) { const t = performance.now(), r = f.apply(this, a), d = performance.now() - t; if (d > 12) out.push([k + (k === 'getProgramParameter' ? ' ' + globalThis.__nameOf?.(a[0]) : ''), Math.round(t), Math.round(d), (new Error().stack ?? '').split('\n').slice(2, 7).map((l) => /at (\S+)/.exec(l)?.[1]).join('<')]); return r; };
  }
});
const c = await b.newCDPSession(p);
await c.send('Profiler.enable');
await c.send('Profiler.setSamplingInterval', { interval: 1000 });
let bad = false;
for (const run of (process.env.RUNS ?? 'first,again').split(',')) {
  await c.send('Profiler.start');
  const t = Date.now();
  await p.goto(`http://127.0.0.1:${server.address().port}/?fresh&nosave&quality=${process.env.Q ?? 'high'}&time=13&date=11-05&weather=clear&nowarm${more}`, { waitUntil: 'commit' });
  const off = await p.waitForFunction(() => document.getElementById('loading')?.classList.contains('hidden'), null, { timeout: 90000, polling: 50 }).then(() => Date.now() - t, () => -1);
  await p.screenshot({ path: `${out}/${run}-first-picture.png` }).catch(() => undefined);
  const up = await p.waitForFunction(() => globalThis.__kta?.stats?.().firstFrameMs > 0, null, { timeout: 60000, polling: 200 }).then(() => true, () => false);
  const r = await p.evaluate(() => ({ steps: globalThis.__bootTimes, loadMs: globalThis.__kta?.stats().loadMs, firstFrameMs: globalThis.__kta?.stats().firstFrameMs })).catch((e) => ({ e: String(e) }));
  const waited = await p.evaluate(() => globalThis.__waited ?? []).catch(() => []);
  console.log(run, 'waited for programs:', waited.reduce((n, w) => n + w[2], 0), 'ms', JSON.stringify(waited.slice(0, 60)));
  const slow = await p.evaluate(() => globalThis.__slow ?? []).catch(() => []);
  console.log(run, 'calls over 12 ms:', slow.reduce((n, w) => n + w[2], 0), 'ms', JSON.stringify(slow.slice(0, 40)));
  console.log(run, up ? 'up' : 'NOT UP', `cover off after ${off} ms`, JSON.stringify(r));
  const { profile } = await c.send('Profiler.stop');
  fs.writeFileSync(`${out}/${run}.cpuprofile`, JSON.stringify(profile));
  await p.screenshot({ path: `${out}/${run}-game.png` }).catch(() => undefined);
  if (process.env.LATER) (await p.waitForTimeout(1000 * +process.env.LATER), await p.screenshot({ path: `${out}/${run}-later.png`, timeout: 90000 }).catch(() => undefined), console.log(run, 'later: programs', JSON.stringify(await p.evaluate(() => globalThis.__kta.stats().programs))));
  bad ||= !up || off < 0;
}
await b.close();
server.close();
fs.rmSync(home, { recursive: true, force: true });
for (const [t, n] of faults) console.log(`${n} x ${t}`);
console.log(faults.size ? 'WebGL errors or exceptions' : 'no WebGL errors');
process.exit(bad || faults.size ? 1 : 0);
