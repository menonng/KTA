// Frame times on the real graphics card, full screen, in the running game (no synthetic frames).
//   KTA_GPU=1 node gpuperf.mjs <port> <tag> <quality|auto> <map: full | ix,iz> <scenes> [extra url args]
//   scenes (comma separated): still, walkline, stream (glide along the lanes at 14 m/s), night, rain, station
//   UNCAP=1   no vsync and no frame cap: what the machine can do; without it: what the player gets
//   SECS=12   seconds measured per scene;  VW=1920 VH=1080  a fixed page size (default: the whole screen);  AT=x,z  where to stand (default: the game's start)
// Per scene: fps, frame interval mean/p50/p95/p99/max, the cost ladder's step, GPU ms per pass
// (EXT_disjoint_timer_query), CPU ms per section (?prof), draws, triangles, and a screenshot.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { chromium, launch, outDir } from './pw.mjs';
const [PORT, TAG, Q = 'auto', MAP = 'full', SCENES = 'still,stream', EXTRA = ''] = process.argv.slice(2);
const UNCAP = process.env.UNCAP === '1', SECS = Number(process.env.SECS ?? 12);
const OUT = outDir('gpuperf');
const args = [...launch.args, '--disable-features=CalculateNativeWinOcclusion', ...(UNCAP ? ['--disable-frame-rate-limit', '--disable-gpu-vsync'] : [])];
// PROFILE=dir keeps the browser profile between runs (the shader cache: a returning player); without
// it every run starts empty, as a first visit does.
const profile = process.env.PROFILE ?? fs.mkdtempSync(path.join(os.tmpdir(), 'kta-prof-'));
const ctx = await chromium.launchPersistentContext(profile, { ...launch, args, viewport: process.env.VW ? { width: +process.env.VW, height: +process.env.VH } : null });
const results = { tag: TAG, quality: Q, map: MAP, uncapped: UNCAP, scenes: {} };
const errs = [];
try {
  const page = ctx.pages()[0] ?? (await ctx.newPage());
  // the whole screen, as the game is played (the --start-fullscreen switch is ignored here)
  const cdp = await ctx.newCDPSession(page);
  const { windowId } = await cdp.send('Browser.getWindowForTarget');
  await cdp.send('Browser.setWindowBounds', { windowId, bounds: { windowState: 'fullscreen' } });
  await page.waitForTimeout(1500);
  page.on('response', (r) => { if (r.status() >= 400) errs.push(`${r.status()} ${r.url().slice(0, 160)}`); });
  page.on('pageerror', (e) => errs.push(String(e).slice(0, 300)));
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 300)); });
  const url = (time, weather) => `http://127.0.0.1:${PORT}/?fresh&nosave&prof&date=11-28&time=${time}&weather=${weather}` +
    (Q === 'auto' ? '' : `&quality=${Q}`) + (MAP === 'full' ? '' : `&tiles=1&tc=${MAP}`) + (UNCAP ? '&fps=0' : '') + EXTRA;
  const open = async (time, weather) => {
    await page.goto(url(time, weather), { timeout: 120000 });
    await page.waitForFunction(() => window.__kta && document.getElementById('loading')?.classList.contains('hidden'), null, { timeout: 300000, polling: 200 });
    await page.bringToFront();
    if (process.env.AT) {
      const [x, z] = process.env.AT.split(',').map(Number);
      await page.evaluate(([x, z]) => window.__kta.teleport(x, z), [x, z]);
    }
    // the layers brought in after the first frame (HD textures, rooms, parks, shops, station halls)
    await page.waitForTimeout(Number(process.env.SETTLE ?? 45) * 1000);
  };
  const measure = (secs, stream) => page.evaluate(async ([secs, stream]) => {
    const k = window.__kta, iv = [], rungs = {}, scales = new Set(), slowest = [];
    let line = null, seg = 0;
    if (stream) {
      // the longest chain of lanes from near the player, nearly straight at each joint
      const L = k.lanes(), [px, pz] = k.player();
      let s = 0, bd = 1e9;
      L.forEach((l, i) => { const d = Math.hypot(l.pts[0] - px, l.pts[1] - pz); if (d < bd && !l.busOnly && l.next.length && l.vmax > 9) { bd = d; s = i; } });
      line = []; const seen = new Set();
      for (let len = 0; s !== undefined && !seen.has(s) && len < secs * 14 + 60;) {
        seen.add(s); const l = L[s];
        for (let i = 0; i < l.pts.length; i += 2) line.push([l.pts[i], l.pts[i + 1]]);
        len += l.len; s = l.next.filter((n) => !seen.has(n)).sort((a, b) => L[b].vmax - L[a].vmax || L[b].len - L[a].len)[0];
      }
      k.teleport(line[0][0], line[0][1]);
      await new Promise((r) => setTimeout(r, 4000));
    }
    let lastNo = k.frameNo(), lastT = performance.now(), cpu = 0;
    const [x0, z0] = k.player(), t0 = lastT;
    await new Promise((done) => {
      const f = (now) => {
        const n = k.frameNo();
        if (n !== lastNo) {
          const dt = now - lastT;
          iv.push(dt);
          if (dt > 33) slowest.push([+dt.toFixed(1), Object.entries(k.profLast).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([a, b]) => `${a} ${b.toFixed(1)}`).join(' ')]);
          cpu += Object.entries(k.profLast).filter(([n]) => !n.includes('.')).reduce((s, [, v]) => s + v, 0);
          lastNo = n; lastT = now;
          const r = k.rung(); rungs[r.rung] = (rungs[r.rung] ?? 0) + 1; scales.add(+k.renderScale().toFixed(2));
          if (line) {
            const [x, z] = k.player();
            while (seg < line.length - 1 && Math.hypot(line[seg][0] - x, line[seg][1] - z) < 3) seg++;
            const dx = line[seg][0] - x, dz = line[seg][1] - z, d = Math.hypot(dx, dz) || 1;
            k.glide((dx / d) * 14, (dz / d) * 14);
          }
        }
        if (now - t0 < secs * 1000) requestAnimationFrame(f); else done();
      };
      requestAnimationFrame(f);
    });
    if (line) k.glide(0, 0);
    iv.shift();
    const s = [...iv].sort((a, b) => a - b), q = (p) => +s[Math.min(s.length - 1, Math.floor(p * s.length))].toFixed(2), mean = iv.reduce((a, b) => a + b, 0) / iv.length;
    const [x1, z1] = k.player(), st = k.stats(), g = k.gpuMs();
    return {
      frames: iv.length, fps: +(1000 / mean).toFixed(1), mean: +mean.toFixed(2), p50: q(0.5), p95: q(0.95), p99: q(0.99), max: q(1), over33: slowest.length, slowest: slowest.sort((a, b) => b[0] - a[0]).slice(0, 6),
      rungs, scales: [...scales], gpuTotal: +Object.values(g).reduce((a, b) => a + b, 0).toFixed(2), gpu: Object.fromEntries(Object.entries(g).map(([a, b]) => [a, +b.toFixed(2)])),
      cpu: +(cpu / iv.length).toFixed(2), prof: Object.fromEntries(Object.entries(k.prof).filter(([n, v]) => !n.endsWith('.max') && v > 0.15).sort((a, b) => b[1] - a[1]).slice(0, 14).map(([a, b]) => [a, +b.toFixed(2)])),
      calls: st.calls, triangles: st.triangles, heapMB: st.jsHeapMB, wasmMB: st.wasmMB, moved: +Math.hypot(x1 - x0, z1 - z0).toFixed(0), at: [Math.round(x1), Math.round(z1)],
    };
  }, [secs, stream]);
  let env = '';
  for (const sc of SCENES.split(',')) {
    const [time, weather] = sc === 'night' ? [21, 'clear'] : sc === 'rain' ? [15, 'rain'] : [13, 'clear'];
    if (env !== `${time}${weather}`) { await open(time, weather); env = `${time}${weather}`; }
    if (!results.gpu) {
      results.gpu = await page.evaluate(() => {
        const c = document.createElement('canvas').getContext('webgl2'), e = c.getExtension('WEBGL_debug_renderer_info');
        const cv = document.querySelector('canvas'), k = window.__kta, s = k.stats();
        const r = { renderer: c.getParameter(e.UNMASKED_RENDERER_WEBGL), tier: k.Q.id, timer: Object.keys(k.gpuMs()).length > 0, css: [innerWidth, innerHeight], dpr: devicePixelRatio, drawn: [cv.width, cv.height], loadMs: s.loadMs, firstFrameMs: s.firstFrameMs, stationMs: s.stationMs };
        c.getExtension('WEBGL_lose_context')?.loseContext();
        return r;
      });
      console.log(JSON.stringify(results.gpu));
    }
    await page.bringToFront();
    if (sc === 'station') { await page.evaluate(() => window.__kta.station('platform')); await page.waitForTimeout(4000); }
    const r = await measure(SECS, sc === 'stream');
    results.scenes[sc] = r;
    await page.screenshot({ path: `${OUT}/${TAG}_${sc}.jpg`, type: 'jpeg', quality: 90 });
    console.log(sc, JSON.stringify(r));
  }
} finally {
  results.errors = errs;
  fs.writeFileSync(`${OUT}/${TAG}.json`, JSON.stringify(results, null, 1));
  console.log('errors', errs.length, [...new Set(errs)].slice(0, 4).join(' | '), '->', OUT);
  await ctx.close();
}
