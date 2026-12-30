// Timeline of the start, from opening the page to the first frames: every file (size, when asked
// for, when in), every main-thread block over 50 ms, the boot steps, and (PROF=1) what the main
// thread was doing, by function.
//   node loadline.mjs <port> <quality> [map: full | ix,iz] [tag] [extra url args]
//   NET=<Mbit/s>,<latency ms>  slow the network down (default: as fast as the machine)
//   REPEAT=1                   a second visit with the first one's cache, too (not with H2: Chrome stores nothing from a
//                              server whose certificate it does not trust)
//   H2=1                       the server is pages.mjs with H2=1
//   PROF=1                     CPU profile up to the first frame
//   MORE=<s>                   go on for this long after the first frame
// Serve the build with pages.mjs, not vite preview (compression and cache rules as deployed).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { chromium, launch, outDir } from './pw.mjs';

const [PORT, Q = 'low', MAP = '0,0', TAG = 't', EXTRA = ''] = process.argv.slice(2);
const out = outDir('loadline');
// (a profile on disk: the memory-only cache of a private context drops the big files, and a second
// visit measured in one downloads nearly everything again)
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'kta-visit-'));
const ctx = await chromium.launchPersistentContext(profile, { ...launch, ignoreHTTPSErrors: true, viewport: { width: 960, height: 540 } });
try {
  for (const visit of process.env.REPEAT ? ['first', 'again'] : ['first']) {
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
    page.on('requestfailed', (r) => errs.push(`failed ${r.url().slice(-60)}`));
    const cdp = await ctx.newCDPSession(page);
    await cdp.send('Network.enable');
    if (process.env.NET) {
      const [mbit, ms] = process.env.NET.split(',').map(Number);
      await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: ms || 0, downloadThroughput: (mbit * 1e6) / 8, uploadThroughput: 1e6 });
    }
    if (process.env.PROF) {
      await cdp.send('Profiler.enable');
      await cdp.send('Profiler.setSamplingInterval', { interval: 1000 });
      await cdp.send('Profiler.start');
    }
    await page.addInitScript(() => {
      performance.setResourceTimingBufferSize(4000);
      window.__long = [];
      new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__long.push([Math.round(e.startTime), Math.round(e.duration)]))).observe({ type: 'longtask', buffered: true });
      new MutationObserver(() => {
        const el = document.getElementById('loading');
        if (el?.classList.contains('hidden')) window.__shown ??= performance.now();
      }).observe(document, { subtree: true, attributes: true, childList: true });
    });
    await page.goto(`${process.env.H2 ? 'https' : 'http'}://127.0.0.1:${PORT}/?fresh&nosave&quality=${Q}&time=13&date=11-28&weather=clear${MAP === 'full' ? '' : `&tiles=1&tc=${MAP}`}${EXTRA}`);
    await page.waitForFunction(() => window.__kta?.stats().firstFrameMs > 0, null, { timeout: 400000, polling: 100 });
    if (process.env.PROF) {
      const { profile: cpu } = await cdp.send('Profiler.stop');
      fs.writeFileSync(path.join(out, `${TAG}-${visit}.cpuprofile`), JSON.stringify(cpu));
    }
    if (process.env.MORE) await page.waitForTimeout(Number(process.env.MORE) * 1000);
    const r = await page.evaluate(() => {
      const s = window.__kta.stats();
      const res = performance.getEntriesByType('resource').map((e) => [e.name.replace(location.origin, ''), Math.round(e.startTime), Math.round(e.responseEnd), e.transferSize, e.decodedBodySize]);
      return { loadMs: s.loadMs, firstFrameMs: s.firstFrameMs, shownMs: Math.round(window.__shown), programs: window.__kta.programs().length, loadPrograms: s.loadPrograms, calls: s.calls, triangles: s.triangles, boot: window.__bootTimes, long: window.__long, res };
    });
    fs.writeFileSync(path.join(out, `${TAG}-${visit}.json`), JSON.stringify(r));
    const before = r.res.filter((e) => e[2] <= r.shownMs);
    const sum = (l, i) => +(l.reduce((a, e) => a + e[i], 0) / 1048576).toFixed(2);
    const asked = r.res.filter((e) => e[1] <= r.shownMs);
    console.log(JSON.stringify({ tag: TAG, visit, shownMs: r.shownMs, loadMs: r.loadMs, firstFrameMs: r.firstFrameMs, files: before.length, sentMB: sum(before, 3), asked: asked.length, askedMB: sum(asked, 3), programs: r.programs, loadPrograms: r.loadPrograms, longMs: r.long.filter((l) => l[0] < r.shownMs).reduce((a, l) => a + l[1], 0), boot: r.boot?.map((b) => b.join(' ')).join(', '), errors: errs }));
    await page.close();
  }
} finally {
  await ctx.close();
  fs.rmSync(profile, { recursive: true, force: true });
}
