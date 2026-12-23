// The side activities end to end (play/sidejobs.ts), stepped by script with synthetic 30 Hz frames.
// The player's car is not steered: it is SET DOWN along the lanes point by point (T.glide), traffic in
// its way is taken off, and the game's own code steps in between (pick-up, meter, gates, prizes).
// It says nothing about how the driving feels. KEY=1 takes only the last picture of a scene.
//   node sidejobs.mjs <port> <tag> <quality> <scenes: taxi,dodge,race,day,shop,phone,front,edge,nav> [extra query] [time] [tc]
// Prints what happened (money before and after, states) and writes screenshots to the output folder.
import fs from 'node:fs';
import { chromium, launch, outDir } from './pw.mjs';
const [PORT, TAG = 'side', QUAL = 'high', SCENES = 'taxi', EXTRA = '', TIME = '14', TC = '0,0'] = process.argv.slice(2);
const OUT = outDir('sidejobs');
const t0 = Date.now();
const log = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1).padStart(6), ...a);
const b = await chromium.launch(launch);
const errs = [];
try {
  const p = await b.newPage({ viewport: { width: Number(process.env.VW ?? 1600), height: Number(process.env.VH ?? 900) }, deviceScaleFactor: 1 });
  p.on('pageerror', (e) => errs.push(String(e.stack ?? e).slice(0, 500)));
  p.on('response', (r) => r.status() >= 400 && errs.push(`${r.status()} ${r.url()}`));
  p.on('console', (m) => m.type() === 'error' && errs.push(m.text().slice(0, 300)));
  await p.addInitScript(() => {
    const real = window.requestAnimationFrame.bind(window);
    let manual = false, q = [];
    window.requestAnimationFrame = (cb) => (manual ? (q.push(cb), q.length) : real(cb));
    window.__man = { start() { manual = true; }, stop() { manual = false; const cbs = q; q = []; for (const cb of cbs) real(cb); }, tick(ts) { const cbs = q; q = []; for (const cb of cbs) cb(ts); } };
    // while stepped by hand, timers of a second and more (toasts) run on game time: a slow picture must not outlast them
    const st = window.setTimeout.bind(window), ct = window.clearTimeout.bind(window), held = new Map();
    let gt = 0, tid = -1;
    window.setTimeout = (f, ms = 0, ...a) => (manual && ms >= 1000 && typeof f === 'function' ? (held.set(--tid, { at: gt + ms, f: () => f(...a) }), tid) : st(f, ms, ...a));
    window.clearTimeout = (i) => (held.delete(i) ? undefined : ct(i));
    window.__man.pass = (ms) => { gt += ms; for (const [i, h] of [...held]) if (h.at <= gt) { held.delete(i); h.f(); } };
    window.__man.flush = () => { for (const [i, h] of [...held]) { held.delete(i); h.f(); } };
    window.__nodraw = false;
    const G = WebGL2RenderingContext.prototype;
    for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) {
      const f = G[n];
      G[n] = function () { if (!window.__nodraw) return f.apply(this, arguments); };
    }
  });
  const map = TC === 'full' ? '' : `&tiles=1&tc=${TC}`;
  await p.goto(`http://127.0.0.1:${PORT}/?fresh&nosave${map}&quality=${QUAL}&time=${TIME}&date=11-28&weather=clear&crashlog&dynres=0${EXTRA}`, { timeout: 120000 });
  await p.waitForFunction(() => window.__kta && document.getElementById('loading')?.classList.contains('hidden'), null, { timeout: 300000, polling: 300 });
  log('loaded');
  await p.evaluate(() => window.__kta.acts.load());
  await p.waitForFunction(() => window.__kta.acts.side && window.__kta.nav, null, { timeout: 300000, polling: 300 });
  log('side jobs in');
  await p.evaluate(() => {
    const k = window.__kta, man = window.__man, keys = k.input.keys;
    const L = k.lanes();
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const near = (x, z, yaw, maxD = 14, only = -1) => {
      let b = null;
      for (let li = 0; li < L.length; li++) {
        const l = L[li], q = l.pts;
        if ((only >= 0 && li !== only) || l.busOnly || l.tunnel || Math.abs(q[0] - x) > l.len + maxD || Math.abs(q[1] - z) > l.len + maxD) continue;
        let at = 0;
        for (let i = 0; i + 3 < q.length; i += 2) {
          const dx = q[i + 2] - q[i], dz = q[i + 3] - q[i + 1], ll = Math.hypot(dx, dz) || 1;
          if (yaw === undefined || (dx * Math.sin(yaw) + dz * Math.cos(yaw)) / ll > 0.4) {
            const u = Math.max(0, Math.min(1, ((x - q[i]) * dx + (z - q[i + 1]) * dz) / (ll * ll)));
            const d = Math.hypot(q[i] + dx * u - x, q[i + 1] + dz * u - z);
            if (!b || d < b.d) b = { li, s: at + u * ll, d };
          }
          at += ll;
        }
      }
      return b;
    };
    const astar = (from, to) => {
      const g = new Map([[from, 0]]), prev = new Map(), open = [[0, from]], T = L[to].pts;
      while (open.length) {
        let m = 0;
        for (let i = 1; i < open.length; i++) if (open[i][0] < open[m][0]) m = i;
        const [, c] = open.splice(m, 1)[0];
        if (c === to && c !== from) break;
        for (const n of L[c].next) {
          if (L[n].busOnly) continue;
          const ng = g.get(c) + L[c].len;
          if (ng >= (g.get(n) ?? 1e12)) continue;
          g.set(n, ng);
          prev.set(n, c);
          open.push([ng + Math.hypot(L[n].pts[0] - T[0], L[n].pts[1] - T[1]), n]);
        }
      }
      if (!prev.has(to)) return null;
      const out = [to];
      for (let c = to; prev.get(c) !== from; ) out.push((c = prev.get(c)));
      return [from, ...out.reverse()];
    };
    /** Lane points from the car to a place, the last one at the lane's nearest point to it. */
    const path = (x0, z0, yaw, x1, z1) => {
      const a = near(x0, z0, yaw), e = near(x1, z1, undefined, 20);
      if (!a || !e) return null;
      // the same road, a lane or two over: change lanes, do not go round the block
      const b = near(x0, z0, yaw, 14, e.li);
      if (b && e.s > b.s + 6) Object.assign(a, b, { s: Math.min(b.s + 7, e.s - 4) });
      const r = a.li === e.li && e.s > a.s ? [a.li] : astar(a.li, e.li);
      if (!r) return null;
      const pts = [];
      r.forEach((li, n) => {
        const q = L[li].pts;
        let at = 0;
        for (let i = 0; i < q.length; i += 2) {
          if (i) at += Math.hypot(q[i] - q[i - 2], q[i + 1] - q[i - 1]);
          if (n === 0 && at < a.s + 3) continue;
          if (n === r.length - 1 && at > e.s - 1) break;
          pts.push([q[i], q[i + 1]]);
        }
      });
      const q = L[e.li].pts;
      let at = 0;
      for (let i = 2; i < q.length; i += 2) {
        const d = Math.hypot(q[i] - q[i - 2], q[i + 1] - q[i - 1]);
        if (at + d >= e.s) { const u = (e.s - at) / (d || 1); pts.push([q[i - 2] + (q[i] - q[i - 2]) * u, q[i - 1] + (q[i + 1] - q[i - 1]) * u]); break; }
        at += d;
      }
      return pts;
    };
    let ts = 0;
    const T = (window.__T = {
      L, near, path, sleep, hz: 30, log: [], frames: 0,
      begin() { man.start(); ts = performance.now(); },
      end() { man.stop(); man.flush(); for (const c of ['KeyA', 'KeyD', 'KeyW', 'KeyS', 'Space']) keys.delete(c); },
      async tick(n = 1, draw = false) {
        // (an undrawn frame hides the whole scene: the game goes on, the renderer has nothing to do)
        window.__nodraw = !draw;
        k.scene.visible = draw;
        for (let i = 0; i < n; i++) { ts += 1000 / this.hz; man.pass(1000 / this.hz); man.tick(ts); this.frames++; if (i % 6 === 5) await sleep(0); }
        window.__nodraw = false;
        k.scene.visible = true;
        await sleep(0);
      },
      /**
       * Set the player's car down along `pts` step by step: position, heading and velocity each frame,
       * the game stepping in between. Speed by bends and braking distance; it waits for people in the way
       * (as a run-down pedestrian rightly ends a trip), goes round race rivals, and takes traffic off.
       */
      async glide(pts, { vmax = 14, side = 3, brake = 2.4, acc = 2.2, secs = 300, stop = true, rivals = false, until = () => false } = {}) {
        // a metre apart, corners rounded over some 12 m
        let P = [];
        for (let i = 0; i + 1 < pts.length; i++) {
          const [ax, az] = pts[i], [bx, bz] = pts[i + 1], d = Math.hypot(bx - ax, bz - az);
          for (let s = 0; s < d; s += 1) P.push([ax + ((bx - ax) * s) / d, az + ((bz - az) * s) / d]);
        }
        P.push(pts[pts.length - 1]);
        for (let r = 0; r < 3; r++) P = P.map((_, i) => { const w = Math.min(5, i, P.length - 1 - i); let x = 0, z = 0; for (let k = -w; k <= w; k++) { x += P[i + k][0]; z += P[i + k][1]; } return [x / (2 * w + 1), z / (2 * w + 1)]; });
        const cum = [0];
        for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
        const yaw = P.map((_, i) => { const a = P[Math.max(0, i - 2)], b = P[Math.min(P.length - 1, i + 2)]; return Math.atan2(b[0] - a[0], b[1] - a[1]); });
        const lim = P.map((_, i) => { const a = Math.max(0, i - 3), b = Math.min(P.length - 1, i + 3), d = yaw[b] - yaw[a]; return Math.min(vmax, Math.sqrt(side / Math.max(1e-4, Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) / Math.max(1, cum[b] - cum[a])))); });
        if (stop) lim[lim.length - 1] = 0;
        for (let i = lim.length - 2; i >= 0; i--) lim[i] = Math.min(lim[i], Math.sqrt(lim[i + 1] ** 2 + 2 * brake * (cum[i + 1] - cum[i])));
        const n0 = (k.crashlog || []).length, t1 = this.frames, dt = 1 / this.hz, end = cum[cum.length - 1];
        let s = 0, i = 0, v = Math.max(0, k.play.car?.v ?? 0), off = 0, want = 0, taken = 0, waited = 0, held = 0, max = 0;
        const trace = []; // metres, health, engine damage, seconds on fire, stars: said when it ends early
        for (let f = 0; f < secs * this.hz && s < end - 0.3 && !until(); f++) {
          const c = k.play.car;
          if (!c || k.play.state !== 'play') return { ok: false, why: c ? k.play.state : 'no car', at: Math.round(s), was: trace.slice(-12), knocks: (k.crashlog || []).slice(n0).map((q) => `${q.what} ${q.v.toFixed(1)}${q.crash ? '!' : ''}`), toasts: this.toasts.slice(-4) };
          if (f % 3 === 0) trace.push([Math.round(s), Math.round(k.play.hp), +(c.eng ?? 0).toFixed(2), +(c.fireT ?? 0).toFixed(1), k.play.stars]);
          while (i < P.length - 2 && cum[i + 1] < s) i++;
          const u = Math.min(1, (s - cum[i]) / Math.max(1e-6, cum[i + 1] - cum[i])), h = yaw[i], fx = Math.sin(h), fz = Math.cos(h);
          const x = P[i][0] + (P[i + 1][0] - P[i][0]) * u, z = P[i][1] + (P[i + 1][1] - P[i][1]) * u;
          for (const o of [...k.play.d.traffic.cars]) {
            const dx = o.x - x, dz = o.z - z, al = dx * fx + dz * fz;
            if (al > -6 && al < 12 + v * 1.6 && Math.abs(dx * fz - dz * fx) < (rivals ? 6 : 3)) { k.play.d.traffic.take(o); taken++; }
          }
          let vt = Math.min(vmax, lim[Math.min(lim.length - 1, i + 1)]);
          if (rivals) {
            // (cars the rivals have knocked about lie on the road: round them too, or away with them after a wait)
            if (v < 0.5 && f > this.hz * 2 && ++held > this.hz * 5) { const W = k.play.wrecks, n = W.length; k.play.wrecks = W.filter((o) => Math.hypot(o.x - x, o.z - z) > 18); taken += n - k.play.wrecks.length; held = 0; }
            const R = [...k.acts.side.races.runners, ...k.play.wrecks.map((car) => ({ car }))].map((r) => ({ al: (r.car.x - x) * fx + (r.car.z - z) * fz, si: (r.car.x - x) * fz - (r.car.z - z) * fx, v: r.car.v }));
            const gap = (o) => R.reduce((m, r) => (r.al > -5 && r.al < m && Math.abs(r.si - o) < 2.7 ? r.al : m), 99);
            // (a lane beside only where the whole car stays on the carriageway for the next 45 m)
            const road = (o) => { for (let j = i; j < Math.min(P.length, i + 45); j += 3) for (const e of [-1.2, 0, 1.2]) { const q = Math.fround(P[j][0] + Math.cos(yaw[j]) * (o + e)), w = Math.fround(P[j][1] - Math.sin(yaw[j]) * (o + e)), r = k.game.resolve_circle(q, w, 0.4); if (k.game.ground_y(q, w) > 0.09 || Math.hypot(r[0] - q, r[1] - w) > 0.02) return false; } return true; };
            if (want && !road(want)) want = 0;
            if (gap(want) < 8 + v) want = [0, 3.2, -3.2].reduce((b, o) => (gap(o) > gap(b) + 4 && (!o || road(o)) ? o : b), want);
            else if (want && gap(0) > 60) want = 0;
            const g = gap(want);
            if (g < 8 + v * 0.8) vt = Math.min(vt, Math.max(0, (R.find((r) => r.al === g)?.v ?? 0) + (g - 8) * 0.5));
          }
          off += Math.max(-dt * 3, Math.min(dt * 3, want - off));
          const { cv } = k.play.crowdNow;
          let block = false;
          for (let q = 0; q < cv.length; q += 4) {
            const dx = cv[q] - x, dz = cv[q + 1] - z, al = dx * fx + dz * fz;
            if (waited < this.hz * 8 && al > 0 && al < 6 + (v * v) / 6 && Math.abs(dx * fz - dz * fx - off) < 2) { vt = Math.min(vt, Math.sqrt(Math.max(0, 2 * brake * (al - 5)))); block = true; }
          }
          if (block && v < 0.5) waited++;
          v = Math.max(0, vt > v ? Math.min(vt, v + acc * dt) : Math.max(vt, v - brake * 1.6 * dt));
          max = Math.max(max, v);
          Object.assign(c, { x: x + fz * off, z: z - fx * off, yaw: h, v, vf: v, vx: fx * v, vz: fz * v, w: 0, steer: 0 });
          await this.tick(1);
          s += v * dt;
          if (stop && v < 0.05 && !block && s > end - 1.5) break;
        }
        const c = k.play.car;
        if (c && stop) { Object.assign(c, { v: 0, vf: 0, vx: 0, vz: 0, w: 0 }); }
        return { ok: true, placed: true, secs: +((this.frames - t1) / this.hz).toFixed(1), m: Math.round(s), of: Math.round(end), max: +max.toFixed(1), taken, waited: +(waited / this.hz).toFixed(1), knocks: (k.crashlog || []).slice(n0).map((q) => `${q.what} ${q.v.toFixed(1)}${q.crash ? '!' : ''}`), at: c ? [+c.x.toFixed(1), +c.z.toFixed(1)] : null };
      },
      /** Along the lanes to (x, z). */
      async drive(x, z, opts = {}) {
        const c = k.play.car, pts = path(c.x, c.z, c.yaw, x, z);
        if (!pts) return { ok: false, why: 'no path' };
        const r = await this.glide([[c.x, c.z], ...pts], opts), q = k.play.car;
        return { ...r, off: q ? +Math.hypot(x - q.x, z - q.z).toFixed(1) : null };
      },
      /** Along a race course from where the car stands. */
      async follow(l, opts = {}) {
        const c = k.play.car;
        let b = 0, bd = 1e9;
        for (let j = 0; j < l.n; j++) { const d = Math.hypot(l.x[j] - c.x, l.z[j] - c.z); if (d < bd - 0.5 && Math.abs(j * 4 - k.acts.side.races.report().s) < 200) { bd = d; b = j; } }
        const pts = [[c.x, c.z]];
        for (let j = b + 2; j < l.n; j++) pts.push([l.x[j], l.z[j]]);
        // (over the line, not up to it)
        const y = l.yaw[l.n - 1];
        pts.push([l.x[l.n - 1] + Math.sin(y) * 25, l.z[l.n - 1] + Math.cos(y) * 25]);
        return this.glide(pts, { vmax: 28, side: 7, brake: 6, acc: 4.5, stop: false, rivals: true, ...opts });
      },
      key(code) { k.input.onKey(code); },
      toasts: [],
    });
    const el = document.querySelector('.hud-toast');
    if (el) new MutationObserver(() => el.textContent && T.toasts[T.toasts.length - 1] !== el.textContent && T.toasts.push(el.textContent)).observe(el, { childList: true, characterData: true, subtree: true });
  });
  const KEY = !!process.env.KEY;
  const shot = async (name, key = false) => {
    if (KEY && !key) return;
    await p.evaluate((n) => window.__T.tick(n, true), QUAL === 'ultra' ? 6 : 3);
    await p.screenshot({ path: `${OUT}/${TAG}_${name}.jpg`, quality: 88, type: 'jpeg' });
    log('shot', `${OUT}/${TAG}_${name}.jpg`);
  };
  const ev = (f, a) => p.evaluate(f, a);
  /** A car of type t on an open lane, facing along it. */
  const seatIn = (t, minV = 9) =>
    ev(async ([t, minV]) => {
      const k = window.__kta, T = window.__T;
      const [px, pz] = k.player();
      let best = null;
      T.L.forEach((l) => {
        if (l.busOnly || l.tunnel || l.vmax < minV || l.len < 90) return;
        const i = Math.min(l.pts.length - 4, 4), d = Math.hypot(l.pts[i] - px, l.pts[i + 1] - pz);
        if (!best || d < best.d) best = { d, x: l.pts[i], z: l.pts[i + 1], yaw: Math.atan2(l.pts[i + 2] - l.pts[i], l.pts[i + 3] - l.pts[i + 1]) };
      });
      k.teleport(best.x, best.z);
      k.play.give(t, best.x, best.z, best.yaw);
      // (the car of the trip before may stand right ahead, and placement would push through it)
      for (const list of [k.play.left, k.play.wrecks]) for (let i = list.length - 1; i >= 0; i--) if (Math.hypot(list[i].x - best.x, list[i].z - best.z) < 60) list.splice(i, 1);
      await T.sleep(1500);
      T.begin();
      await T.tick(20);
      return best;
    }, [t, minV]);

  for (const [scene, course] of SCENES.split(',').map((q) => q.split(':'))) {
    if (scene === 'taxi' || scene === 'dodge') {
      log('---', scene, JSON.stringify(await seatIn(3)));
      const r = await ev(async (scene) => {
        const k = window.__kta, T = window.__T, J = k.acts.side.taxi;
        J.force.dodge = scene === 'dodge';
        // a short trip: some 500 m on along the lanes
        const c0 = k.play.car, a0 = T.near(c0.x, c0.z, c0.yaw);
        // (whichever kerb ahead the game itself accepts as a destination, 350 to 900 m by road)
        const from = a0.li, all = [];
        for (const l of T.L) { const h = 2 * Math.floor(l.pts.length / 4), d = Math.hypot(l.pts[h] - c0.x, l.pts[h + 1] - c0.z); if (!l.busOnly && !l.tunnel && l.len > 40 && d > 250 && d < 700) all.push([l.pts[h], l.pts[h + 1]]); }
        for (let i = 0; i < 60 && from >= 0; i++) {
          const q = all[Math.floor(Math.random() * all.length)];
          J.force.dest = { x: q[0], z: q[1], name: '시험 목적지' };
          const r = J.destination(c0);
          if (r?.name.includes('시험') && r.m > 350 && r.m < 900) break;
        }
        for (let i = 0; i < 60 && J.fares.some((f) => f.st === 'out'); i++) await T.tick(5);
        if (!J.on) T.key('KeyR');
        await T.tick(10);
        const out = { money0: k.play.money, on: J.on };
        // someone puts a hand up ahead
        for (let i = 0; i < 40 && !J.fares.length; i++) await T.tick(15);
        if (!J.fares.length) J.callHere(40, 160);
        out.hailer = J.state().fares[0];
        return out;
      }, scene);
      log('shift', JSON.stringify(r));
      if (!r.hailer) continue;
      log('to them', JSON.stringify(await ev(async (h) => window.__T.drive(h.spot.x, h.spot.z, { until: () => { const J = window.__kta.acts.side.taxi, f = J.fares.find((q) => q.st === 'wait'); const c = window.__kta.play.car; return f && Math.hypot(f.w.x - c.x, f.w.z - c.z) < 24 && f.arm > 0.9; } }), r.hailer)));
      log('state', JSON.stringify(await ev(() => window.__kta.acts.side.taxi.state())));
      await shot(`${scene}_hail`);
      await ev(async () => {
        const J = window.__kta.acts.side.taxi, k = window.__kta, f = J.nearest();
        if (!f) return;
        const c = k.play.car, dx = f.w.x - c.x, dz = f.w.z - c.z, d = Math.hypot(dx, dz);
        const [ex, ez] = [f.w.x + dx / d * 9, f.w.z + dz / d * 9], s = k.game.ground_y(ex, ez);
        window.__side = [f.w.x + Math.sin(f.w.yaw) * 4 + Math.cos(f.w.yaw) * 1.5, s + 1.7, f.w.z + Math.cos(f.w.yaw) * 4 - Math.sin(f.w.yaw) * 1.5, f.w.x, s + 1.2, f.w.z];
      });
      const view = async (name, v, fov = 45) => {
        if (KEY) return;
        const url = await ev(([v, fov]) => { const k = window.__kta; for (let i = 0; i < 6; i++) k.frame(...v, fov, false); return document.getElementById('view').toDataURL('image/jpeg', 0.9); }, [v, fov]);
        fs.writeFileSync(`${OUT}/${TAG}_${name}.jpg`, Buffer.from(url.split(',')[1], 'base64'));
        log('view', name);
      };
      const side = await ev(() => window.__side);
      if (side) await view(`${scene}_person`, side);
      const again = await ev(async () => {
        const T = window.__T, J = window.__kta.acts.side.taxi, f = J.nearest();
        return f ? T.drive(f.spot.x, f.spot.z) : null;
      });
      log('stopped', JSON.stringify(again), JSON.stringify(await ev(() => [window.__kta.acts.side.taxi.state().line, window.__kta.acts.side.taxi.signAt])));
      log('held', JSON.stringify(await ev(async () => { const T = window.__T, k = window.__kta, J = k.acts.side.taxi, tr = []; for (let i = 0; i < 60 && !J.fares.some((f) => f.st === 'come' && f.t > 0.8); i++) { await T.tick(3); const c = k.play.car; if (i % 4 === 0) tr.push([+c.x.toFixed(1), +c.z.toFixed(1), +c.v.toFixed(2), J.holdT.toFixed(2), J.nearest()?.st]); } return { tr, log: (k.crashlog || []).slice(-3), keys: [...k.input.keys] }; })));
      await shot(`${scene}_board`);
      await ev(async () => { const T = window.__T, J = window.__kta.acts.side.taxi; for (let i = 0; i < 80 && !J.aboard; i++) await T.tick(5); await T.tick(35); });
      const trip = await ev(() => window.__kta.acts.side.taxi.state());
      log('aboard', JSON.stringify(trip));
      await shot(`${scene}_go`);
      const cv = await ev(() => { const c = window.__kta.play.car, cs = Math.cos(c.yaw), sn = Math.sin(c.yaw), y = window.__kta.game.ground_y(c.x, c.z); const at = (lx, lz) => [c.x + lx * cs + lz * sn, c.z - lx * sn + lz * cs]; const a = at(-3.4, 2.6), b = at(0, -0.4); return [a[0], y + 1.7, a[1], b[0], y + 1.0, b[1]]; });
      await view(`${scene}_inside`, cv, 50);
      if (!trip.dest) continue;
      const run = await ev(async (d) => window.__T.drive(d.x, d.z, { vmax: 14, secs: 700, until: () => !window.__kta.acts.side.taxi.aboard }), trip.dest);
      log('driven', JSON.stringify(run));
      const end = await ev(async () => { const T = window.__T, k = window.__kta, J = k.acts.side.taxi; const before = J.state(); for (let i = 0; i < 40 && J.aboard; i++) await T.tick(3); await T.tick(24); return { before, after: J.state(), money: k.play.money, toasts: T.toasts.slice(-6), said: k.acts.side.bubbles.log.slice(-8), rec: k.acts.side.records.taxi, stars: k.play.stars }; });
      log('paid', JSON.stringify(end));
      await shot(`${scene}_paid`, true);
      if (scene === 'dodge') {
        const ch = await ev(async () => {
          const T = window.__T, k = window.__kta, J = k.acts.side.taxi, m0 = k.play.money;
          k.input.onKey('KeyF');
          k.play.use(k.play.pv[0], k.play.pv[2], k.play.cv);
          await T.tick(70);
          const f = J.fares.find((q) => q.st === 'run');
          const seen = f ? { x: f.w.x, z: f.w.z, t: f.t, far: Math.hypot(f.w.x - k.play.pv[0], f.w.z - k.play.pv[2]) } : null;
          for (let i = 0; i < 6 && f && f.st === 'run'; i++) { k.teleport(f.w.x + 0.6, f.w.z); await T.tick(4); }
          return { seen, st: f?.st, driving: k.play.driving, got: k.play.money - m0, rec: k.acts.side.records.taxi, said: k.acts.side.bubbles.log.slice(-2) };
        });
        log('caught', JSON.stringify(ch));
      }
      await ev(() => window.__T.end());
    }
    if (scene === 'race' || scene === 'day') {
      // race:<course id>; `day` only looks at a closed start
      const id = course ?? 'yanghwa';
      const at = await ev(async (id) => {
        const k = window.__kta, T = window.__T, R = k.acts.side.races;
        for (let i = 0; i < 40 && !R.courses.length; i++) await T.sleep(250);
        const l = R.courses.find((q) => q.c.id === id);
        if (!l) return { none: R.courses.map((q) => q.c.id) };
        const y = l.yaw[0], x = l.x[0] - Math.sin(y) * 16, z = l.z[0] - Math.cos(y) * 16;
        k.teleport(x, z);
        k.play.give(6, x, z, y);
        k.play.stars = 0;
        k.play.money = 100000;
        await T.sleep(2500);
        T.begin();
        await T.tick(25);
        return { id, m: l.c.m, gates: l.gates.length, open: R.open() };
      }, id);
      log('---', scene, id, JSON.stringify(at));
      if (at.none) continue;
      await shot(`${scene}_${id}_start`);
      log('at the start', JSON.stringify(await ev(async () => {
        const k = window.__kta, T = window.__T, R = k.acts.side.races, l = R.near;
        k.input.keys.add('KeyW');
        for (let i = 0; i < 90 && !R.at; i++) await T.tick(1);
        k.input.keys.delete('KeyW');
        k.input.keys.add('Space');
        await T.tick(20);
        k.input.keys.delete('Space');
        return { line: R.report().line, toasts: T.toasts.slice(-2), at: R.at?.c.id };
      })));
      await shot(`${scene}_${id}_line`);
      const g = await ev(async () => { const k = window.__kta, T = window.__T, R = k.acts.side.races, m0 = k.play.money; T.key('KeyG'); await T.tick(40); return { m0, m1: k.play.money, r: R.report() }; });
      log('grid', JSON.stringify(g));
      if (scene === 'race' && g.r.state !== 'grid') { await ev(() => window.__T.end()); continue; }
      if (scene === 'day') { await ev(() => window.__T.end()); continue; }
      await shot(`race_${id}_grid`);
      const part = await ev(async () => { const T = window.__T, R = window.__kta.acts.side.races; T.hz = 20; for (let i = 0; i < 80 && R.state !== 'race'; i++) await T.tick(1); return T.follow(R.cur, { secs: 14, until: () => R.state !== 'race' }); });
      log('off', JSON.stringify(part), JSON.stringify(await ev(() => window.__kta.acts.side.races.report().runners)));
      await shot(`race_${id}_go`);
      const mid = await ev(async () => { const T = window.__T, R = window.__kta.acts.side.races; const g = Math.floor(R.cur.gates.length / 2); return T.follow(R.cur, { secs: 120, until: () => R.gate >= g || R.state !== 'race' }); });
      log('half', JSON.stringify(mid), JSON.stringify(await ev(() => window.__kta.acts.side.races.report())));
      await shot(`race_${id}_half`);
      const end = await ev(async () => { const T = window.__T, k = window.__kta, R = k.acts.side.races; const run = await T.follow(R.cur, { secs: 200, until: () => R.state !== 'race' }); await T.tick(8); return { run, money: k.play.money, stars: k.play.stars, r: R.report(), rec: k.acts.side.records.race, toasts: T.toasts.slice(-5) }; });
      log('finish', JSON.stringify(end));
      await shot(`race_${id}_end`, true);
      await ev(async () => { window.__T.hz = 30; window.__T.end(); });
    }
    if (scene === 'phone') {
      // the records page: open it by hand, then ask the way to the first race
      const r = await ev(async () => {
        const T = window.__T, wait = () => T.sleep(400);
        // (stepped by hand: a free-running slow renderer leaves no time for the screenshot)
        T.begin();
        T.key('ArrowUp');
        await T.tick(20);
        await wait();
        const app = [...document.querySelectorAll('.ph-app')].find((q) => q.textContent.includes('내 기록'));
        app?.click();
        await T.tick(20);
        await wait();
        return { app: !!app, text: document.querySelector('.rec')?.innerText.replace(/\n+/g, ' | ') };
      });
      log('phone', JSON.stringify(r));
      await shot('phone', true);
      await ev(() => window.__T.end());
      log('way', JSON.stringify(await ev(async () => { document.querySelector('.rec button').click(); await window.__T.sleep(1500); return { toast: window.__T.toasts.slice(-1), open: !!document.querySelector('.phone.on'), nav: window.__kta.nav.state?.() }; })).slice(0, 400));
    }
    if (scene === 'front') {
      // A car standing before a walk-in shop's glass: does the shop's inside paint over it?
      const f = await ev(async () => {
        const k = window.__kta, T = window.__T, S = k.acts.side.shop;
        const scene = S.d.scene, masks = [];
        const look = () => { masks.length = 0;
        scene.traverse((o) => { if (o.isMesh && o.material.colorWrite === false && o.material.depthWrite && o.geometry.parameters?.width > 3) masks.push(o); }); return masks.length; };
        for (let i = 0; i < 60 && look() < 6; i++) await T.sleep(500);
        const [px, pz] = k.player();
        const all = masks.map((m) => { const n = { x: -Math.sin(m.rotation.y), z: -Math.cos(m.rotation.y) }; return { m, n, d: Math.hypot(m.position.x - px, m.position.z - pz) }; }).sort((a, b) => a.d - b.d);
        const out = [];
        for (const q of all) {
          const c = [q.m.position.x + -q.n.x * 0, q.m.position.z];
          for (const sg of [1, -1]) {
            const at = (d) => [c[0] + q.n.x * sg * d, c[1] + q.n.z * sg * d];
            const free = [2.6, 5, 9].every((d) => { const [x, z] = at(d), r = k.game.resolve_circle(x, z, 0.9); return Math.hypot(r[0] - x, r[1] - z) < 0.01; });
            if (free) out.push({ i: masks.indexOf(q.m), p: at(2.6), e: at(9), c, y: q.m.position.y, yaw: q.m.rotation.y, d: q.d });
          }
        }
        window.__masks = masks;
        return out.slice(0, 3);
      }).catch((e) => String(e));
      log('--- front', JSON.stringify(f));
      if (Array.isArray(f)) for (const [i, q] of f.entries()) {
        const url = await ev(async (q) => {
          const k = window.__kta, T = window.__T;
          k.teleport(q.e[0], q.e[1]);
          k.play.give(0, q.p[0], q.p[1], q.yaw + Math.PI / 2);
          k.play.car.color = 0x8c2a2a;
          await T.sleep(1500);
          const vis = window.__masks[q.i].visible;
          for (let n = 0; n < 6; n++) k.frame(q.e[0], q.y + 0.4, q.e[1], q.c[0], q.y - 0.4, q.c[1], 50, false);
          const jpg = () => document.getElementById('view').toDataURL('image/jpeg', 0.9), was = jpg();
          // the same with the shops drawn right after the buildings
          const undo = [];
          for (const o of k.acts.side.shop.d.scene.children) {
            if (o.isGroup && o.renderOrder === 5) { undo.push([o, 5]); o.renderOrder = 0; o.traverse((m) => { if (m.isMesh) { undo.push([m, m.renderOrder]); m.renderOrder = -8; } }); }
            else if (window.__masks.includes(o)) { undo.push([o, o.renderOrder]); o.renderOrder = -9; }
          }
          for (let n = 0; n < 6; n++) k.frame(q.e[0], q.y + 0.4, q.e[1], q.c[0], q.y - 0.4, q.c[1], 50, false);
          const now = jpg();
          for (const [o, v] of undo) o.renderOrder = v;
          return [vis, undo.length, was, now];
        }, q);
        for (const [n, u] of [['a', url[2]], ['b', url[3]]]) fs.writeFileSync(`${OUT}/${TAG}_front${i}${n}.jpg`, Buffer.from(u.split(',')[1], 'base64'));
        log('front', i, url[0], url[1]);
      }
    }
    if (scene === 'nav') {
      // how long one route search holds a frame: random places on the loaded map, all modes
      log('nav', JSON.stringify(await ev(async () => {
        const k = window.__kta, T = window.__T, n = k.nav.raw(), J = k.acts.side.taxi, L = T.L.filter((l) => !l.busOnly && !l.tunnel && l.len > 30), out = {};
        const at = () => { const l = L[Math.floor(Math.random() * L.length)]; return { x: l.pts[0], z: l.pts[1], h: Math.atan2(l.pts[2] - l.pts[0], l.pts[3] - l.pts[1]) }; };
        const time = async (name, f) => { const a = []; for (let i = 0; i < 200; i++) { const p = at(), q = at(), t = performance.now(); f(p, q); a.push(performance.now() - t); if (i % 10 === 9) await T.sleep(0); } a.sort((x, y) => x - y); out[name] = { mean: +(a.reduce((x, y) => x + y) / 200).toFixed(1), p50: +a[100].toFixed(1), p99: +a[197].toFixed(1), max: +a[199].toFixed(1) }; };
        for (const m of ['car', 'auto']) for (const dr of [true, false]) await time(`${m}${dr ? ' driving' : ' on foot'}`, (p, q) => { n.mode = m; n.dest = { x: q.x, z: q.z, label: '' }; n.find(p.x, p.z, dr, Math.sin(p.h), Math.cos(p.h)); });
        n.mode = 'auto';
        n.clear();
        await time('taxi destination', (p) => J.destination(p));
        return { lanes: T.L.length, ...out };
      })));
    }
    if (scene === 'edge') {
      // What must not happen: undrawn, by state alone.
      const id = course ?? 'yanghwa';
      const out = await ev(async (id) => {
        const k = window.__kta, T = window.__T, A = k.acts.side, R = A.races, J = A.taxi, P = k.play, bad = [], bonus = [], ok = (name, v) => v || bad.push(name);
        for (let i = 0; i < 40 && !R.courses.length; i++) await T.sleep(250);
        const l = R.courses.find((q) => q.c.id === id), x = l.x[0], z = l.z[0];
        const seat = async (t) => { P.stars = 0; k.teleport(x, z); P.give(t, x, z, l.yaw[0]); await T.tick(8); };
        T.begin();
        P.money = 500000;
        await seat(3);
        // a taxi at a start: G enters, R in the race opens no shift, F is held on the grid, G gives up
        for (let i = 0; i < 40 && !R.at; i++) await T.tick(2);
        ok('at the start', !!R.at);
        T.key('KeyG');
        ok('entered', R.state === 'grid' && P.money === 480000);
        T.key('KeyR');
        ok('no shift in a race', !J.on);
        for (let i = 0; i < 200 && R.state !== 'race'; i++) await T.tick(1);
        T.key('KeyG');
        ok('gave up', R.state === 'after');
        // G again far from any start: neither back to the grid nor another fee
        const c = P.car;
        Object.assign(c, { x: l.x[120], z: l.z[120] });
        await T.tick(3);
        const m = P.money;
        T.key('KeyG');
        ok('no way back in from afar', !R.racing && P.money === m && Math.hypot(P.car.x - x, P.car.z - z) > 100);
        // back at the start while the others still roll home: open again
        await seat(3);
        for (let i = 0; i < 40 && !R.at; i++) await T.tick(2);
        ok('open again', !!R.at);
        T.key('KeyR');
        ok('time trial is free', R.racing && R.trial && P.money === m && !R.runners.length && P.guests.length === 0);
        P.bust('시험');
        T.key('KeyG');
        ok('no keys on the arrest screen', R.state === 'grid');
        await T.tick(3);
        ok('arrest ends the race', !R.racing);
        for (let i = 0; i < 300 && P.state !== 'play'; i++) await T.tick(2);
        ok('released', P.state === 'play');
        // a new best time pays its bonus in a staked race only (set down at the last gate each time)
        const over = async (key) => {
          if (R.racing) T.key('KeyG');
          R.state === 'after' && ((R.runners = []), (P.guests = []), (R.state = 'idle'));
          A.records.race[id] = { best: 9999, runs: 1, wins: 0, prize: 0 };
          await seat(3);
          for (let i = 0; i < 40 && !R.at; i++) await T.tick(2);
          T.key(key);
          for (let i = 0; i < 200 && R.state !== 'race'; i++) await T.tick(1);
          await T.tick(3);
          const g = l.gates[l.gates.length - 1], c = P.car, m0 = P.money;
          R.gate = l.gates.length - 1;
          Object.assign(c, { x: l.x[g], z: l.z[g], yaw: l.yaw[g], v: 0, vf: 0, vx: 0, vz: 0 });
          await T.tick(2);
          return { got: P.money - m0, last: R.last };
        };
        const free = await over('KeyR'), staked = await over('KeyG');
        ok(`no bonus alone ${JSON.stringify(free)}`, free.last?.trial && free.last.best && free.got === 0);
        ok(`bonus in a staked race ${JSON.stringify(staked)}`, staked.last && !staked.last.trial && staked.last.best && staked.got === R.prize(l) + 20000);
        bonus.push(free.got, staked.got);
        if (R.racing) T.key('KeyG');
        R.runners = [];
        P.guests = [];
        R.state = 'idle';
        delete A.records.race[id];
        // a shift: a passenger aboard, then death; nobody and no sign left
        await seat(3);
        R.at && T.key('KeyR');
        if (R.racing) T.key('KeyG');
        Object.assign(P.car, { x: l.x[30], z: l.z[30], yaw: l.yaw[30] });
        await T.tick(4);
        T.key('KeyR');
        ok('shift', J.on);
        J.force.dodge = false;
        const board = async () => { let h = null; for (let i = 0; i < 20 && !h; i++) h = J.callHere(30, 160); if (!h) return false; J.fares = J.fares.slice(-1); const f = J.fares[0]; f.dodger = false; f.w.x = f.spot.x; f.w.z = f.spot.z; J.boardIn(f, P.car); await T.tick(40); return J.aboard === f; };
        ok('boarded', await board());
        T.key('KeyR');
        ok('no end with a passenger', J.on);
        const m2 = P.money;
        P.execute();
        await T.tick(4);
        ok('death ends the shift', !J.on && !J.aboard && !J.fares.length && P.money >= m2 - 30000 && P.money < m2 + 1);
        for (let i = 0; i < 300 && P.state !== 'play'; i++) await T.tick(2);
        // another taxi: the passenger is not in it
        await seat(3);
        Object.assign(P.car, { x: l.x[30], z: l.z[30], yaw: l.yaw[30] });
        await T.tick(4);
        J.on || T.key('KeyR');
        ok('boarded again', await board());
        P.exit(true);
        await T.tick(4);
        k.teleport(l.x[60], l.z[60]);
        P.give(3, l.x[60], l.z[60], l.yaw[60]);
        await T.tick(4);
        ok('not in another taxi', !J.aboard && !J.on);
        // round and round: the meter does not pay for ever
        T.key('KeyR');
        ok('boarded a third time', await board());
        const J0 = J.comfort;
        J.tripT = 5000;
        await T.tick(60);
        ok('bored', J.comfort < J0);
        J.comfort = 0;
        for (let i = 0; i < 40 && J.aboard; i++) await T.tick(5);
        ok('left in anger', !J.aboard && A.records.taxi.angry > 0);
        T.key('KeyR');
        // the booth: two stars that come while it is dark are paid for, or stay
        for (const [name, money, want] of [['paid', 600000, 0], ['not paid', 90000, 2]]) {
          const S = A.shop, s = [...S.sites].sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z))[0];
          k.teleport(s.x, s.z);
          P.give(0, s.x, s.z, s.yaw);
          for (let i = 0; i < 60 && !S.near; i++) { P.car.v = 0; Object.assign(P.car, { x: s.x, z: s.z }); await T.tick(2); }
          ok('in the booth', !!S.near);
          P.money = money;
          T.key('KeyG');
          ok('at work', S.busy);
          P.stars = 2;
          for (let i = 0; i < 60 && S.busy; i++) await T.tick(3);
          ok('stars ' + name, P.stars === want && P.money >= 0 && (want ? money - P.money === 80000 : money - P.money === 200000));
          P.stars = 0;
        }
        T.end();
        return { bad, bonus, money: P.money, toasts: T.toasts.slice(-8) };
      }, id);
      log('--- edge', out.bad.length ? 'FAILED' : 'ok', JSON.stringify(out));
    }
    if (scene === 'shop') {
      const at = await ev(async () => {
        const k = window.__kta, T = window.__T, S = k.acts.side.shop;
        for (let i = 0; i < 40 && !S.sites.length; i++) await T.sleep(250);
        const [px, pz] = k.player();
        const s = [...S.sites].sort((a, b) => Math.hypot(a.x - px, a.z - pz) - Math.hypot(b.x - px, b.z - pz))[Number(new URLSearchParams(location.search).get('shop') ?? 0)];
        const x = s.x + Math.sin(s.yaw) * 10.5, z = s.z + Math.cos(s.yaw) * 10.5;
        k.teleport(x, z);
        k.play.give(0, x, z, s.yaw + Math.PI);
        k.play.money = 600000;
        const c = k.play.car;
        c.color = 0x8c2a2a;
        await T.sleep(3000);
        T.begin();
        await T.tick(50);
        window.__site = s;
        return { x: s.x, z: s.z, yaw: s.yaw, r: S.report().built, bad: s.bad, car: [c.x, c.z] };
      });
      log('--- shop', JSON.stringify(at));
      // dents, a cracked screen, two stars and no police yet
      await ev(async () => { const k = window.__kta, c = k.play.car; c.dmg = new Float32Array(8); c.dmg.set([0.3, 0.12, 0.2, 0.1]); c.glassWeb = 3.4; c.eng = 8; k.play.stars = 2; await window.__T.tick(2); });
      const view = async (name, v, fov = 50) => {
        const url = await ev(([v, fov]) => { const k = window.__kta; for (let i = 0; i < 6; i++) k.frame(...v, fov, false); return document.getElementById('view').toDataURL('image/jpeg', 0.9); }, [v, fov]);
        fs.writeFileSync(`${OUT}/${TAG}_${name}.jpg`, Buffer.from(url.split(',')[1], 'base64'));
        log('view', name);
      };
      const w = (lx, lz) => [at.x + Math.cos(at.yaw) * lx + Math.sin(at.yaw) * lz, at.z - Math.sin(at.yaw) * lx + Math.cos(at.yaw) * lz];
      const V = (a, y, b, y2) => [w(...a)[0], y, w(...a)[1], w(...b)[0], y2, w(...b)[1]];
      await shot('shop_outside');
      await view('shop_front', V([6.5, 13], 2.4, [0, 0], 1.9));
      await view('shop_side', V([-10, 7], 3.2, [0, 0], 1.8));
      const inn = await ev(async () => {
        const k = window.__kta, T = window.__T, S = k.acts.side.shop, s = window.__site, keys = k.input.keys;
        for (let i = 0; i < 300; i++) {
          const c = k.play.car, dx = s.x - c.x, dz = s.z - c.z, d = dx * Math.sin(c.yaw) + dz * Math.cos(c.yaw);
          let e = Math.atan2(dx, dz) - c.yaw;
          e = Math.atan2(Math.sin(e), Math.cos(e));
          const want = Math.min(3, Math.max(0, d * 0.6));
          for (const [q, on] of [['KeyA', d > 2 && e > 0.03], ['KeyD', d > 2 && e < -0.03], ['KeyW', c.v < want - 0.2], ['KeyS', c.v > want + 0.4 && c.v > 0.2]]) on ? keys.add(q) : keys.delete(q);
          if (d < 0.4) break;
          await T.tick(1);
        }
        for (const q of ['KeyA', 'KeyD', 'KeyW', 'KeyS']) keys.delete(q);
        keys.add('Space');
        await T.tick(20);
        keys.delete('Space');
        const c = k.play.car;
        return { at: [c.x, c.z], v: c.v, stars: k.play.stars, r: S.report() };
      });
      log('inside', JSON.stringify(inn));
      await ev(async () => { window.__T.key('Digit4'); await window.__T.tick(2); });
      await shot('shop_inside');
      log('picked', JSON.stringify(await ev(() => { const S = window.__kta.acts.side.shop; return S.shades.map((h, i) => (i === S.pick ? '*' : '') + h.toString(16)); })));
      await view('shop_in', V([0.9, 8.6], 1.9, [0, -2], 1.3), 55);
      const mid = await ev(async () => { const k = window.__kta, T = window.__T, c = k.play.car, was = { color: c.color, money: k.play.money, stars: k.play.stars }; T.key('KeyG'); await T.tick(45); return was; });
      await shot('shop_dark');
      const done = await ev(async () => { const k = window.__kta, T = window.__T, S = k.acts.side.shop; for (let i = 0; i < 40 && S.busy; i++) await T.tick(5); await T.tick(6); const c = k.play.car; return { color: c.color, dmg: !!c.dmg, eng: c.eng, web: c.glassWeb, money: k.play.money, stars: k.play.stars, yaw: c.yaw, last: S.last, rec: k.acts.side.records.shop, toasts: T.toasts.slice(-3) }; });
      log('done', JSON.stringify(mid), JSON.stringify(done));
      await shot('shop_out');
      await view('shop_painted', V([4.5, 10], 2, [0, 0.5], 1));
      // the same again with a policeman looking on: the stars stay
      const watched = await ev(async () => {
        const k = window.__kta, T = window.__T, S = k.acts.side.shop, s = window.__site;
        k.play.stars = 1;
        k.play.police.push({ t: 0, x: s.x + Math.sin(s.yaw) * 13, z: s.z + Math.cos(s.yaw) * 13, yaw: s.yaw + Math.PI, color: 0xf2f2f0, route: 1, v: 0, steer: 0, stuck: 0, back: 0, seen: 0, seed: 0.4 });
        await T.tick(3);
        const line = S.report().line, sighted = k.play.sighted;
        T.key('KeyG');
        for (let i = 0; i < 40 && S.busy; i++) await T.tick(5);
        return { line, sighted, stars: k.play.stars, state: k.play.state, last: S.last };
      });
      log('watched', JSON.stringify(watched));
      // and out again onto the road
      log('leaves', JSON.stringify(await ev(async () => { const k = window.__kta, T = window.__T; k.play.stars = 0; k.play.police.length = 0; k.play.officers.length = 0; const c = k.play.car, x = c.x, z = c.z; k.input.keys.add('KeyW'); await T.tick(50); k.input.keys.delete('KeyW'); return { moved: Math.hypot(k.play.car.x - x, k.play.car.z - z) }; })));
      await ev(() => window.__T.end());
    }
  }
  log('errors', errs.length, errs.slice(0, 5).join('\n'));
} finally {
  await b.close();
}
