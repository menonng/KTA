// What a first visitor sees: an empty browser profile (no shader cache), and every stop of the
// picture longer than 150 ms in the first seconds of play.
//   KTA_GPU=1 node firstvisit.mjs <port> <quality> [map: full | ix,iz] [seconds] [extra url args]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { chromium, launch } from './pw.mjs';
const [PORT, Q = 'high', MAP = '0,0', SECS = '90', EXTRA = ''] = process.argv.slice(2);
const ctx = await chromium.launchPersistentContext(fs.mkdtempSync(path.join(os.tmpdir(), 'kta-prof-')), { ...launch, args: [...launch.args, '--disable-features=CalculateNativeWinOcclusion'], viewport: { width: 1600, height: 900 } });
try {
  const p = ctx.pages()[0] ?? (await ctx.newPage());
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
  const t0 = Date.now();
  await p.goto(`http://127.0.0.1:${PORT}/?fresh&nosave&quality=${Q}&time=13&date=11-28&weather=clear${MAP === 'full' ? '' : `&tiles=1&tc=${MAP}`}${EXTRA}`);
  await p.waitForFunction(() => window.__kta && document.getElementById('loading')?.classList.contains('hidden'), null, { timeout: 400000, polling: 100 });
  const load = (Date.now() - t0) / 1000;
  const r = await p.evaluate((secs) => new Promise((done) => {
    const k = window.__kta, t0 = performance.now(), stops = [], layers = {};
    let last = k.frameNo(), lt = t0, n = 0;
    const f = () => {
      const now = performance.now();
      for (const n of ['complexes', 'fuel', 'uses', 'campus', 'parks', 'hill']) if (k[n] && !(n in layers)) layers[n] = +((now - t0) / 1000).toFixed(1);
      if (k.frameNo() !== last) {
        if (now - lt > 150) stops.push([+((lt - t0) / 1000).toFixed(1), Math.round(now - lt)]);
        last = k.frameNo();
        lt = now;
        n++;
      }
      if (now - t0 < secs * 1000) requestAnimationFrame(f);
      else done({ frames: n, longest: Math.max(0, ...stops.map((s) => s[1])), stoppedMs: stops.reduce((a, s) => a + s[1], 0), layers, stops, warm: k.warm });
    };
    f();
  }), Number(SECS));
  console.log(JSON.stringify({ port: PORT, quality: Q, map: MAP, loadS: +load.toFixed(1), ...r, errors: errs }));
} finally {
  await ctx.close();
}
