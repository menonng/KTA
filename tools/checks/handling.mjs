// As crashdrive.mjs, with the car-handling scenes of docs (82) (light taps, rams, parked cars).
// Drives the player's car along lane chains with synthetic 30 Hz frames and logs every knock
// (?crashlog) with what the core says is there and which client layer added the box.
// node handling.mjs <port> <tag> <quality> <tc> <routes: straight,turns,...> <seconds per route>
import fs from 'node:fs';
import { chromium, launch, outDir } from './pw.mjs';
const [PORT, TAG, QUAL = 'high', TC = '0,0', ROUTES = 'straight,turns', SECS = '50', EXTRA = ''] = process.argv.slice(2);
const OUT = outDir('handling');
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
  const first = await p.evaluate(() => ({ programs: window.__kta.programs().length, loadMs: window.__kta.stats().loadMs }));
  log('first', JSON.stringify(first));
  const report = await p.evaluate(() => window.__kta.handling?.report?.() ?? null);
  if (report) log('handling', JSON.stringify(report.sedan), JSON.stringify(report.knocks));
  // wait for the late layers (alley props, parks, uses) to have added their boxes: no new boxes for 25 s
  let last = -1, same = 0;
  for (let i = 0; i < 24 && same < 2; i++) {
    await p.waitForTimeout(5000);
    const n = await p.evaluate(() => window.__obs.reduce((s, o) => s + o.a.length / 6, 0));
    same = n === last ? same + 1 : 0;
    last = n;
  }
  const bySrc = await p.evaluate(() => { const m = {}; for (const o of window.__obs) m[o.src] = (m[o.src] || 0) + o.a.length / 6; return m; });
  log('boxes by source', JSON.stringify(bySrc));
  log('alley', JSON.stringify(await p.evaluate(() => window.__kta.alley?.stats?.() ?? null)));
  const all = [];
  for (const mode of ROUTES === 'none' ? [] : ROUTES.split(',')) {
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
  // ---- knock scenarios: tap a traffic car from behind, ram one, ram a parked car
  const scen = [];
  for (const [what, kmhWant] of [['traffic', 12], ['traffic', 35], ['parked', 18], ['parked', 40]]) {
    const r = await p.evaluate(async ([what, kmhWant]) => {
      const k = window.__kta, man = window.__man, keys = k.input.keys, play = k.play;
      const me = [play.pv[0], play.pv[2]];
      // (a ram earlier may have raised stars or ended the run: start clean)
      Object.assign(play, { state: 'play', stars: 0, hp: 100 });
      for (const q of play.police) q.v = 0;
      let tgt = null;
      // a clear run up behind it: the centre line from 12 m to 3.6 m back clear of the grid
      const clearBehind = (c) => {
        for (let d = 3.6; d <= 12; d += 1.2) {
          const bx = c.x - Math.sin(c.yaw) * d, bz = c.z - Math.cos(c.yaw) * d;
          const q = k.game.resolve_circle(bx, bz, 1.0);
          if (Math.abs(q[0] - bx) + Math.abs(q[1] - bz) > 0.01) return false;
        }
        return true;
      };
      const pool = what === 'traffic' ? play.d.traffic.cars.filter((c) => Math.abs(c.v) < 0.2 && c.t !== 5 && c.t < 10) : play.d.cars.parkedCars.filter((c) => c.t < 10 && c.t !== 5 && !play.left.includes(c));
      let bd = 1e9;
      for (const c of pool) {
        const d = Math.hypot(c.x - me[0], c.z - me[1]);
        if (d < bd && d > 30 && clearBehind(c)) { bd = d; tgt = c; }
      }
      if (!tgt) return { what, none: true };
      const back = what === 'traffic' ? 9 : 9;
      const sx = tgt.x - Math.sin(tgt.yaw) * back, sz = tgt.z - Math.cos(tgt.yaw) * back;
      k.teleport(sx, sz);
      play.give(0, sx, sz, tgt.yaw);
      await new Promise((r) => setTimeout(r, 2500));
      const c = play.car;
      if (!c) return { what, nocar: true };
      // start at the speed wanted, square behind it (where it is now)
      const sx2 = tgt.x - Math.sin(tgt.yaw) * back, sz2 = tgt.z - Math.cos(tgt.yaw) * back;
      Object.assign(c, { x: sx2, z: sz2, yaw: tgt.yaw, w: 0, steer: 0 });
      c.v = kmhWant / 3.6; c.vx = undefined; c.vz = undefined; c.vf = undefined;
      const n0 = (k.crashlog || []).length;
      man.start();
      window.__nodraw = true;
      await new Promise((r) => setTimeout(r, 50));
      let ts = performance.now();
      const tr = [];
      let hit = -1;
      for (let i = 0; i < 90; i++) {
        const cc = play.car;
        if (!cc) break;
        // hold the speed until the knock, then let go
        if (hit < 0) { if (Math.abs(cc.v) < kmhWant / 3.6) keys.add('KeyW'); else keys.delete('KeyW'); } else keys.delete('KeyW');
        const before = Math.hypot(cc.vx ?? 0, cc.vz ?? 0);
        ts += 1000 / 30; man.tick(ts);
        await new Promise((r) => setTimeout(r, 0));
        const c2 = play.car;
        if (!c2) break;
        const sp = Math.hypot(c2.vx ?? 0, c2.vz ?? 0);
        const td = Math.hypot(tgt.x - (tr[0]?.tx ?? tgt.x), tgt.z - (tr[0]?.tz ?? tgt.z));
        tr.push({ i, sp: +(sp * 3.6).toFixed(1), w: +(c2.w ?? 0).toFixed(2), yaw: +c2.yaw.toFixed(3), tx: tgt.x, tz: tgt.z, tv: +(Math.hypot(tgt.vx ?? 0, tgt.vz ?? 0) * 3.6).toFixed(1) });
        if (hit < 0 && before - sp > 0.8) hit = i;
      }
      keys.delete('KeyW');
      man.stop();
      window.__nodraw = false;
      const knocks = (k.crashlog || []).slice(n0);
      const h = hit < 0 ? null : tr[hit];
      const pre = hit > 0 ? tr[hit - 1] : null;
      const end = tr[tr.length - 1];
      let maxW = 0; for (const q of tr) maxW = Math.max(maxW, Math.abs(q.w));
      const yawTurn = hit < 0 ? 0 : Math.abs(Math.atan2(Math.sin(end.yaw - tr[hit].yaw), Math.cos(end.yaw - tr[hit].yaw))) * 57.3;
      const moved = tr.length ? Math.hypot(end.tx - tr[0].tx, end.tz - tr[0].tz) : 0;
      return { what, kmhWant, hit: hit >= 0, before: pre?.sp ?? null, after: h?.sp ?? null, end: end?.sp, maxYawRate: maxW, yawTurnDeg: +yawTurn.toFixed(1), targetMoved: +moved.toFixed(2), targetMaxKmh: Math.max(...tr.map((q) => q.tv)), wrecked: play.wrecks.includes(tgt), knocks: knocks.map((q) => ({ what: q.what, v: +q.v.toFixed(1), crash: q.crash })) };
    }, [what, kmhWant]);
    log('scenario', JSON.stringify(r));
    scen.push(r);
    await p.waitForTimeout(1500);
  }
  fs.writeFileSync(`${OUT}/${TAG}.json`, JSON.stringify({ first, report, bySrc, all, scen, errs }, null, 1));
  log('errors', errs.length, errs.slice(0, 3).join(' | '));
} finally {
  await b.close();
}
