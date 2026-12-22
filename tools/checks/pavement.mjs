// People on the pavement in the browser: signals, crossings, children, benches.
//   node pavement.mjs <port> <tag> [quality=high] [tc=5,-1] [x,z=5500,-900] [seconds=120]
// Prints the tallies (__kta.crossings, families, seats) and the frame time, and photographs people
// waiting at a red figure, crossing on green, a child with a grown-up, somebody on a bench.
import fs from 'node:fs';
import { chromium, launch, outDir } from './pw.mjs';
const [PORT, TAG, Q = 'high', TC = '5,-1', AT = '5500,-900', SEC = '120'] = process.argv.slice(2);
const OUT = outDir('pavement');
const browser = await chromium.launch(launch);
try {
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e).slice(0, 300)));
  await page.goto(`http://127.0.0.1:${PORT}/?tiles=1&tc=${TC}&fresh&nosave&quality=${Q}&time=${process.env.T ?? 13}&date=${process.env.DATE ?? '11-28'}&weather=clear&crowd=320&prof`, { timeout: 120000 });
  await page.waitForFunction(() => window.__kta && document.getElementById('loading')?.classList.contains('hidden'), null, { timeout: 300000, polling: 200 });
  const [x, z] = AT.split(',').map(Number);
  await page.evaluate(([x, z]) => window.__kta.teleport(x, z), [x, z]);
  await page.waitForTimeout(12000);
  // `eye` and `at`: x, height over the ground, z.
  const snap = async (name, eye, at, fov = 50) => {
    const url = await page.evaluate(async ([e, a, fov]) => {
      const k = window.__kta;
      const g = k.groundY(a[0], a[2]);
      k.crowdFor(e[0], g + e[1], e[2], a[0], g + a[1], a[2], fov);
      k.frame(e[0], g + e[1], e[2], a[0], g + a[1], a[2], fov, false);
      return document.querySelector('canvas').toDataURL('image/jpeg', 0.9);
    }, [eye, at, fov]);
    fs.writeFileSync(`${OUT}/${TAG}_${name}.jpg`, Buffer.from(url.split(',')[1], 'base64'));
  };
  const shots = {};
  const t0 = Date.now();
  const dts = [], fam = { n: 0, together: 0, skipping: 0, crossing: 0, waiting: 0 };
  while (Date.now() - t0 < +SEC * 1000) {
    const s = await page.evaluate(([x, z]) => {
      const k = window.__kta, w = k.crossings.waiting(), by = {};
      for (const [e, px, pz] of w) (by[e] ??= []).push([px, pz]);
      const near = k.crossings.near(x, z, 160);
      return { by, near, fam: k.families(), seats: k.seats().who, crossers: [...(k.crossings.traffic.crossers ?? [])].slice(0, k.crossings.traffic.crosserCount * 5) };
    }, [x, z]);
    // the fullest kerb
    const [e, ps] = Object.entries(s.by).sort((a, b) => b[1].length - a[1].length)[0] ?? [];
    if (ps && ps.length >= 3 && (shots.wait ?? 0) < Math.min(3, ps.length - 2)) {
      const c = s.near.find((n) => n.i === +e >> 1);
      if (c) {
        shots.wait = (shots.wait ?? 0) + 1;
        const a = +e & 1 ? c.b : c.a, b = +e & 1 ? c.a : c.b, l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
        await snap(`wait${shots.wait}`, [a[0] + u[0] * 5 - u[1] * 3.5, 1.7, a[1] + u[1] * 5 + u[0] * 3.5], [a[0] - u[0] * 0.8, 1.1, a[1] - u[1] * 0.8]);
        await snap(`waitback${shots.wait}`, [a[0] - u[0] * 6 - u[1] * 2, 2.2, a[1] - u[1] * 6 + u[0] * 2], [a[0] + u[0] * 6, 1.2, a[1] + u[1] * 6]);
      }
    }
    const n = {};
    for (let i = 0; i < s.crossers.length; i += 5) (n[s.crossers[i]] ??= []).push([s.crossers[i + 1], s.crossers[i + 2]]);
    const [ci, cp] = Object.entries(n).sort((a, b) => b[1].length - a[1].length)[0] ?? [];
    if (cp && cp.length >= 2 && (shots.cross ?? 0) < 2) {
      const c = s.near.find((q) => q.i === +ci);
      if (c) {
        shots.cross = (shots.cross ?? 0) + 1;
        const l = Math.hypot(c.b[0] - c.a[0], c.b[1] - c.a[1]), u = [(c.b[0] - c.a[0]) / l, (c.b[1] - c.a[1]) / l];
        await snap(`cross${shots.cross}`, [c.a[0] - u[0] * 4 + u[1] * 5, 2.4, c.a[1] - u[1] * 4 - u[0] * 5], [(c.a[0] + c.b[0]) / 2, 0.9, (c.a[1] + c.b[1]) / 2], 55);
      }
    }
    for (const q of s.fam) fam.n++, q.apart < 1.6 && fam.together++, q.skipping && fam.skipping++, q.crossing && fam.crossing++, q.waiting && fam.waiting++;
    const f = s.fam.filter((q) => q.apart < 1.6 && Math.hypot(q.x - x, q.z - z) < 110).sort((a, b) => +b.skipping - +a.skipping)[0];
    if (f && (shots.child ?? 0) < 4 && Math.random() < 0.3) {
      shots.child = (shots.child ?? 0) + 1;
      await snap(`child${shots.child}${f.skipping ? 'skip' : ''}`, [f.x + 2.6, 1.4, f.z + 2.6], [f.x, 0.85, f.z], 45);
    }
    const down = s.seats.filter((q) => q.down === 1);
    if (down.length && (shots.seat ?? 0) < 4 && Math.random() < 0.3) {
      shots.seat = (shots.seat ?? 0) + 1;
      const v = down[Math.floor(Math.random() * down.length)];
      const yaw = v.yaw;
      await snap(`seat${shots.seat}`, [v.x + Math.sin(yaw + 0.5) * 3, 1.3, v.z + Math.cos(yaw + 0.5) * 3], [v.x, 0.65, v.z], 45);
    }
    const ms = await page.evaluate(() => new Promise((r) => { let n = 0, t = performance.now(); const f = () => (++n < 30 ? requestAnimationFrame(f) : r((performance.now() - t) / 30)); requestAnimationFrame(f); }));
    dts.push(ms);
    await page.waitForTimeout(700);
  }
  // Standing before somebody who stands: they look back. Then a run along the pavement.
  const heeded = [];
  for (let n = 0; n < 4; n++) {
    const who = await page.evaluate(() => {
      const k = window.__kta, on = k.density().active, c = k.nearestPeds(200).filter((p) => p.i < on && p.still && p.d < 90 && p.d > 2).sort((a, b) => a.d - b.d)[0];
      if (!c) return null;
      k.teleport(c.x + Math.sin(c.yaw + 0.9) * 1.1, c.z + Math.cos(c.yaw + 0.9) * 1.1);
      k.setView(c.yaw + 0.9, 0.12, 3.2);
      return c;
    });
    if (!who) break;
    await page.waitForTimeout(3200);
    heeded.push(await page.evaluate((i) => window.__kta.regard.d.people.heed[i], who.i));
    // over his shoulder
    const a = who.yaw + 1.25;
    if (n < 2) fs.writeFileSync(`${OUT}/${TAG}_view${n}.jpg`, await page.screenshot({ type: 'jpeg', quality: 90 }));
    if (n < 3) await snap(`look${n}`, [who.x + Math.sin(a) * 2, 1.6, who.z + Math.cos(a) * 2], [who.x, 1.35, who.z], 45);
  }
  await page.evaluate(([x, z]) => window.__kta.teleport(x, z), [x, z]);
  await page.keyboard.down('ShiftLeft');
  await page.keyboard.down('KeyW');
  for (let n = 0; n < 30; n++) {
    // (towards whoever is nearest ahead)
    await page.evaluate(() => {
      const k = window.__kta, c = k.nearestPeds(200).filter((p) => p.d > 5 && p.d < 60).sort((a, b) => a.d - b.d)[0];
      if (c) k.setView(Math.atan2(k.playerAt()[0] - c.x, k.playerAt()[2] - c.z), 0.2, 4);
    });
    await page.waitForTimeout(700);
  }
  await page.keyboard.up('KeyW');
  await page.keyboard.up('ShiftLeft');
  const end = await page.evaluate(() => {
    const k = window.__kta;
    return { tally: k.crossings.tally(), clock: k.crossings.clock(), seats: { ...k.seats(), who: k.seats().who.length }, families: k.families().length, kids: k.kids, regard: k.regard.count, active: k.density().active, out: k.nearestPeds(400).filter((p) => p.d < 1e4).length, npc: k.npcTally?.() && { states: k.npcTally().states, acts: k.npcTally().acts }, prof: k.prof };
  });
  dts.sort((a, b) => a - b);
  console.log(JSON.stringify({ tag: TAG, shots, frameMs: +dts[dts.length >> 1].toFixed(2), fam, heeded, ...end, errs }));
} finally {
  await browser.close();
}
