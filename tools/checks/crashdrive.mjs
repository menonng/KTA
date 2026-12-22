// Drives the player's car along lane chains with synthetic 30 Hz frames and logs every knock
// (?crashlog) with what the core says is there and which client layer added the box.
// node crashdrive.mjs <port> <tag> <quality> <tc> <routes: straight,turns,...> <seconds per route>
import fs from 'node:fs';
import { chromium, launch, outDir } from './pw.mjs';
const [PORT, TAG, QUAL = 'high', TC = '0,0', ROUTES = 'straight,turns', SECS = '50', EXTRA = ''] = process.argv.slice(2);
const OUT = outDir('crash');
fs.mkdirSync(OUT, { recursive: true });
const t0 = Date.now();
const log = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1).padStart(6), ...a);
const b = await chromium.launch(launch);
const errs = [];
try {
  const p = await b.newPage({ viewport: { width: 400, height: 225 }, deviceScaleFactor: 1 });
  p.on('pageerror', (e) => errs.push(String(e)));
  p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await p.addInitScript(() => {
    const real = window.requestAnimationFrame.bind(window);
    let manual = false, q = [];
    window.requestAnimationFrame = (cb) => (manual ? (q.push(cb), q.length) : real(cb));
    window.__man = { start() { manual = true; }, stop() { manual = false; const cbs = q; q = []; for (const cb of cbs) real(cb); }, tick(ts) { const cbs = q; q = []; for (const cb of cbs) cb(ts); } };
    window.__obs = [];
    // while driving, the GL draws do nothing (swiftshader's cost); the game's update still runs
    window.__nodraw = false;
    const G = WebGL2RenderingContext.prototype;
    for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) {
      const f = G[n];
      G[n] = function () { if (window.__nodraw) return; return f.apply(this, arguments); };
    }
  });
  await p.goto(`http://127.0.0.1:${PORT}/?tiles=1&tc=${TC}&fresh&nosave&quality=${QUAL}&time=13&date=11-28&weather=clear&crashlog${EXTRA}`, { timeout: 120000 });
  // wrap add_obstacles as soon as the game exists: who adds which boxes
  await p.waitForFunction(() => window.__kta && window.__kta.game, null, { timeout: 300000, polling: 50 });
  await p.evaluate(() => {
    const g = window.__kta.game, f = g.add_obstacles.bind(g);
    g.add_obstacles = (arr) => {
      const st = (new Error().stack || '').split('\n').slice(2, 5).map((l) => (l.match(/\/([\w.-]+?)(?:-[\w]{8})?\.(?:js|ts)/) || [, '?'])[1]).join('<');
      window.__obs.push({ src: st, a: Array.from(arr) });
      return f(arr);
    };
  });
  await p.waitForFunction(() => document.getElementById('loading')?.classList.contains('hidden'), null, { timeout: 300000, polling: 500 });
  log('loaded');
  // wait for the late layers (alley props, parks, uses) to have added their boxes: no new boxes for 25 s
  let last = -1, same = 0;
  for (let i = 0; i < 60 && same < 3; i++) {
    await p.waitForTimeout(5000);
    const n = await p.evaluate(() => window.__obs.reduce((s, o) => s + o.a.length / 6, 0));
    same = n === last ? same + 1 : 0;
    last = n;
  }
  const bySrc = await p.evaluate(() => { const m = {}; for (const o of window.__obs) m[o.src] = (m[o.src] || 0) + o.a.length / 6; return m; });
  log('boxes by source', JSON.stringify(bySrc));
  log('alley', JSON.stringify(await p.evaluate(() => window.__kta.alley?.stats?.() ?? null)));
  const all = [];
  for (const mode of ROUTES.split(',')) {
    const route = await p.evaluate((mode) => {
      const L = window.__kta.lanes();
      const head = (l, end) => { const n = l.pts.length / 2; const i = end ? n - 2 : 0; return Math.atan2(l.pts[2 * i + 2] - l.pts[2 * i], l.pts[2 * i + 3] - l.pts[2 * i + 1]); };
      const inside = (l) => { for (let i = 0; i < l.pts.length; i += 2) if (Math.abs(l.pts[i] - window.__tcx) > 1100 || Math.abs(l.pts[i + 1] - window.__tcz) > 1100) return false; return true; };
      const me = window.__kta.play.pos?.() ?? null;
      let best = null;
      const minV = mode === 'alley' ? 0 : 11, maxV = mode === 'alley' ? 9 : 99;
      for (let s = 0; s < L.length; s++) {
        const l0 = L[s];
        if (l0.busOnly || l0.vmax < minV || l0.vmax > maxV || !inside(l0)) continue;
        const chain = [s];
        let len = l0.len, cur = l0, turns = 0;
        const seen = new Set([s]);
        while (len < 1600) {
          const h = head(cur, true);
          let pick = -1, pd = mode === 'turns' && chain.length % 2 === 0 ? -1 : 9;
          for (const nx of cur.next) {
            const n = L[nx];
            if (seen.has(nx) || n.busOnly || !inside(n)) continue;
            let d = head(n, false) - h; d = Math.abs(Math.atan2(Math.sin(d), Math.cos(d)));
            if (mode === 'turns' && chain.length % 2 === 0) { if (d < 2 && d > pd) { pd = d; pick = nx; } }
            else if (d < pd) { pd = d; pick = nx; }
          }
          if (pick < 0 || (mode !== 'turns' && pd > 0.5)) break;
          if (pd > 0.6) turns++;
          seen.add(pick); chain.push(pick); cur = L[pick]; len += cur.len;
        }
        const score = mode === 'turns' ? len * (1 + Math.min(turns, 6)) : len;
        if (!best || score > best.score) best = { score, chain, len, turns };
      }
      if (!best) return null;
      const pts = [];
      for (const i of best.chain) { const l = L[i]; for (let k = 0; k < l.pts.length; k += 2) { const x = l.pts[k], z = l.pts[k + 1]; const q = pts[pts.length - 1]; if (!q || Math.hypot(x - q[0], z - q[1]) > 0.5) pts.push([x, z]); } }
      return { pts, len: best.len, turns: best.turns, lanes: best.chain.length };
    }, mode);
    if (!route) { log(mode, 'no route'); continue; }
    log(`route ${mode}: ${route.lanes} lanes, ${route.len.toFixed(0)} m, ${route.turns} turns, from ${route.pts[0].map(Math.round)} to ${route.pts[route.pts.length - 1].map(Math.round)}`);
    const yaw0 = Math.atan2(route.pts[1][0] - route.pts[0][0], route.pts[1][1] - route.pts[0][1]);
    await p.evaluate(([x, z, yaw]) => { const k = window.__kta; k.teleport(x, z); k.play.give(0, x, z, yaw); }, [route.pts[0][0], route.pts[0][1], yaw0]);
    await p.waitForTimeout(3000);
    const res = await p.evaluate(async ([pts, secs, vmaxDrive]) => {
      const k = window.__kta, man = window.__man, keys = k.input.keys;
      const n0 = (k.crashlog || []).length;
      man.start();
      window.__nodraw = true;
      await new Promise((r) => setTimeout(r, 100));
      const hz = 30, period = 1000 / hz;
      let ts = performance.now(), seg = 0, dist = 0, drops = [];
      const set = (code, on) => (on ? keys.add(code) : keys.delete(code));
      let px = k.play.car.x, pz = k.play.car.z, pv = 0;
      for (let i = 0; i < secs * hz; i++) {
        const c = k.play.car;
        if (!c) break;
        while (seg < pts.length - 2 && Math.hypot(pts[seg + 1][0] - c.x, pts[seg + 1][1] - c.z) < 10) seg++;
        const tg = pts[Math.min(seg + 1, pts.length - 1)];
        let e = Math.atan2(tg[0] - c.x, tg[1] - c.z) - c.yaw; e = Math.atan2(Math.sin(e), Math.cos(e));
        set('KeyA', e > 0.05); set('KeyD', e < -0.05);
        const sharp = Math.abs(e) > 0.45;
        set('KeyW', Math.abs(c.v) < vmaxDrive && !(sharp && Math.abs(c.v) > 9));
        set('KeyS', sharp && Math.abs(c.v) > 12);
        ts += period;
        man.tick(ts);
        await new Promise((r) => setTimeout(r, 0));
        const cc = k.play.car;
        if (!cc) break;
        dist += Math.hypot(cc.x - px, cc.z - pz);
        // a sudden loss of speed (more than 2.5 m/s in one 33 ms frame) without the brake held
        if (pv - Math.abs(cc.v) > 2.5 && !keys.has('KeyS')) drops.push({ x: +cc.x.toFixed(1), z: +cc.z.toFixed(1), y: +(cc.y ?? 0).toFixed(2), from: +pv.toFixed(1), to: +Math.abs(cc.v).toFixed(1), under: !!cc.under });
        px = cc.x; pz = cc.z; pv = Math.abs(cc.v);
        if (seg >= pts.length - 2) break;
      }
      for (const c of ['KeyA', 'KeyD', 'KeyW', 'KeyS']) keys.delete(c);
      man.stop();
      window.__nodraw = false;
      const g = k.game, knocks = (k.crashlog || []).slice(n0);
      // for each knock: the core's contact there, and the client boxes within 3 m
      const near = (x, z) => {
        const o = [];
        for (const ob of window.__obs) for (let i = 0; i < ob.a.length; i += 6) if (Math.hypot(ob.a[i] - x, ob.a[i + 1] - z) < 3 + Math.max(ob.a[i + 3], ob.a[i + 4])) o.push({ src: ob.src, box: ob.a.slice(i, i + 6).map((v) => +v.toFixed(2)) });
        return o.slice(0, 4);
      };
      const info = (x, z) => ({ contact: Array.from(g.contact_at(x, z, 1.0)).map((v) => +v.toFixed(2)), added: near(x, z) });
      return { seg, n: pts.length, dist, knocks: knocks.map((q) => ({ ...q, ...info(q.x, q.z) })), drops: drops.map((d) => ({ ...d, ...info(d.x, d.z) })) };
    }, [route.pts, +SECS, 20]);
    log(`${mode}: ${res.dist.toFixed(0)} m, point ${res.seg}/${res.n}, knocks ${res.knocks.length} (crash ${res.knocks.filter((q) => q.crash).length}), sudden drops ${res.drops.length}`);
    for (const q of res.knocks) log('  knock', JSON.stringify(q));
    for (const q of res.drops) log('  drop', JSON.stringify(q));
    all.push({ mode, ...res });
  }
  fs.writeFileSync(`${OUT}/${TAG}.json`, JSON.stringify({ bySrc, all, errs }, null, 1));
  log('errors', errs.length, errs.slice(0, 3).join(' | '));
} finally {
  await b.close();
}
