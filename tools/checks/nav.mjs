// node nav.mjs <port> <tc> <tag> [shots]
import fs from 'node:fs';
import { chromium, launch, outDir } from './pw.mjs';
const [PORT, TC, TAG, SHOTS] = process.argv.slice(2);
const OUT = outDir('nav');
fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch(launch);
try {
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e).slice(0, 300)));
  const q = SHOTS ? 'ultra' : 'low';
  await page.goto(`http://127.0.0.1:${PORT}/?tiles=1&tc=${TC}&fresh&nosave&quality=${q}&time=13&date=11-28&weather=clear`, { timeout: 120000 });
  await page.waitForFunction(() => window.__kta && document.getElementById('loading')?.classList.contains('hidden'), null, { timeout: 300000, polling: 200 });
  await page.evaluate(() => window.__kta.stationNow?.());
  const r = SHOTS ? {} : await page.evaluate(async () => {
    const k = window.__kta, o = {};
    let t = performance.now();
    o.graph = k.nav.graph();
    o.graphMs = Math.round(performance.now() - t);
    o.stops = k.stationInfo().stops.map((s) => s.name + s.line).slice(0, 30);
    const run = (x, z, m) => { const t = performance.now(); const s = k.nav.go(x, z, m); s.how = s.sum; s.ms = Math.round(performance.now() - t); delete s.legs?.forEach; return s; };
    o.walk = run(600, 300, 'walk');
    o.car = run(600, 300, 'car');
    for (const [x, z] of [[-1100, 900], [1500, 1100], [-300, -1400]]) {
      for (const m of ['walk', 'car', 'transit', 'auto']) o[`${m}@${x},${z}`] = run(x, z, m);
    }
    const N = k.nav.raw();
    o.kerbStops = k.nav.raw()['d'].lanes().reduce((n, L) => n + (L.kerbHalts?.length ?? 0), 0);
    for (const [x, z] of [[1500, 1100], [-300, -1400], [-1100, 900]]) {
      const [px, pz] = k.player();
      const r = N.busRoute(px, pz, x, z);
      o[`bus@${x},${z}`] = r ? { how: r.how, secs: Math.round(r.secs), m: Math.round(r.cum[r.cum.length - 1]), legs: r.legs.map((l) => l.kind + ' ' + Math.round(l.secs)) } : null;
    }
    return o;
  });
  for (const [k, v] of Object.entries(r)) console.log(k, JSON.stringify(v && v.legs ? { ...v, legs: v.legs.map((l) => [l.kind, l.i0, l.i1, l.line, l.from, l.to, l.stops, l.toward, l.exit].filter((q) => q !== undefined).join(' ')) } : v));
  // follow: walk along the auto/walk route by teleports and read instructions
  const f = SHOTS ? {} : await page.evaluate(async () => {
    const k = window.__kta, out = [];
    k.nav.go(600, 300, 'walk');
    const st = k.nav.state();
    const wait = (n) => new Promise((res) => { let i = 0; const f = () => (++i >= n ? res() : requestAnimationFrame(f)); requestAnimationFrame(f); });
    for (let step = 0; step < 6; step++) {
      await wait(4);
      out.push({ ...k.nav.state(), legs: undefined });
      // jump 60 m further along: use the debug teleport to a point on the route
      const s = k.nav.state();
      if (!s.dest) break;
    }
    return { first: st.say, out };
  });
  console.log(JSON.stringify(f).slice(0, 2000));
  if (SHOTS) {
    const save = (name, url) => fs.writeFileSync(`${OUT}/${TAG}_${name}.jpg`, Buffer.from(url.split(',')[1], 'base64'));
    const info = await page.evaluate(async () => {
      const k = window.__kta;
      const [px, pz] = k.player();
      k.nav.go(px + 140, pz + 160, 'walk');
      const wait = (n) => new Promise((res) => { let i = 0; const f = () => (++i >= n ? res() : requestAnimationFrame(f)); requestAnimationFrame(f); });
      await wait(20);
      return { p: [px, pz], s: k.nav.state(), bar: document.querySelector('.nav-bar')?.innerText };
    });
    console.log('shot', JSON.stringify({ ...info, s: { ...info.s, legs: undefined } }));
    // camera 9 m behind and 6 m above the player, looking at the route 25 m ahead
    for (const [name, back, up, ahead] of [['near', 7, 4.5, 18], ['high', 22, 16, 40]]) {
      const url = await page.evaluate(async ([back, up, ahead]) => {
        const k = window.__kta;
        const [px, pz, py] = k.player();
        const st = k.nav.state();
        const dx = st.dest.x - px, dz = st.dest.z - pz, l = Math.hypot(dx, dz);
        const ux = dx / l, uz = dz / l;
        k.frame(px - ux * back, py + up, pz - uz * back, px + ux * ahead, py, pz + uz * ahead, 60, false);
        await new Promise((r) => setTimeout(r, 50));
        k.frame(px - ux * back, py + up, pz - uz * back, px + ux * ahead, py, pz + uz * ahead, 60, false);
        return document.querySelector('canvas').toDataURL('image/jpeg', 0.9);
      }, [back, up, ahead]);
      save(name, url);
    }
    await page.keyboard.press('KeyP');
    await page.waitForTimeout(8000);
    const murl = await page.evaluate(() => document.querySelector('.wmap canvas').toDataURL('image/jpeg', 0.9));
    save('map', murl);
  }
  console.log('errors', errs.length, errs.slice(0, 3));
} finally { await browser.close(); }
