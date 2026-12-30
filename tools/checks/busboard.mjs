// Walks on and off a city bus in the light map: in at the front door (the card taps), down the
// aisle, out at the middle door; then one of its windows is shot. Slow by software (1-3 frames/s).
//   node tools/checks/busboard.mjs <port> <out folder> [quality]
// `aboard`, `paid` and `off` must be true, the camera's picture from the aisle is saved.
import fs from 'node:fs';
import { chromium, launch } from './pw.mjs';
const [PORT, OUT, Q = 'low'] = process.argv.slice(2);
fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch(launch);
let bad = 1;
try {
  const page = await browser.newPage({ viewport: { width: 1000, height: 562 } }), errs = [], t0 = Date.now();
  const say = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(0) + 's', ...a);
  page.on('pageerror', (e) => errs.push(String(e).slice(0, 300)));
  await page.goto(`http://127.0.0.1:${PORT}/?tiles=1&tc=0,0&fresh&nosave&quality=${Q}&time=13&date=11-28&weather=clear`, { timeout: 120000 });
  await page.waitForFunction(() => window.__kta && document.getElementById('loading')?.classList.contains('hidden'), null, { timeout: 300000, polling: 300 });
  say('ready');
  const st = () => page.evaluate(() => window.__kta.bus.state());
  const pic = async (n) => fs.writeFileSync(`${OUT}/${n}.jpg`, await page.screenshot({ type: 'jpeg', quality: 88 }));
  // a bus on a lane, stood still
  const i = await page.evaluate(async () => {
    const k = window.__kta;
    for (let n = 0; n < 200; n++) {
      const b = k.bus.nearest(20).find((q) => q.lane >= 0 && !q.way);
      if (b && k.bus.stop(b.i, 400)) { await new Promise((r) => setTimeout(r, 4000)); return b.i; }
      await new Promise((r) => setTimeout(r, 400));
    }
    return -1;
  });
  if (i < 0) throw new Error('no bus');
  say('boards', JSON.stringify(await page.evaluate((i) => window.__kta.bus.board(i, 0, 1.5, 400), i)));
  await page.waitForFunction(() => window.__kta.bus.state().door[0] > 0.9, null, { timeout: 60000, polling: 200 }).catch(() => {});
  await pic('door');
  const walk = async (test, ms, aim) => {
    await page.keyboard.down('KeyW');
    let ok = false;
    for (const end = Date.now() + ms; Date.now() < end && !ok; ) {
      if (aim) await page.evaluate(([x, z]) => window.__kta.bus.faceModel(x, z), aim);
      await page.waitForTimeout(150);
      ok = test(await st());
    }
    await page.keyboard.up('KeyW');
    await page.waitForTimeout(500);
    return ok;
  };
  const aboard = await walk((s) => s.aboard && s.local[0] > -0.75, 60000, [0.2, 4.01]);
  let s = await st();
  say('aboard', aboard, JSON.stringify({ local: s.local, paid: s.paid, door: s.door, lift: s.lift }));
  await pic('in');
  const down = await walk((q) => q.local[1] < -1.2, 90000, [0, -1.6]);
  await pic('aisle');
  say('middle door', down, JSON.stringify((await st()).local));
  const off = await walk((q) => !q.aboard, 60000, [-4, -1.79]);
  s = await st();
  say('off', off, JSON.stringify({ local: s.local, tappedOut: s.tappedOut }), JSON.stringify(await page.evaluate(() => window.__kta.bus.log().slice(-6))));
  await pic('off');
  bad = aboard && s.paid !== false && down && off && !errs.length ? 0 : 1;
  say(bad ? 'BAD' : 'ok', 'errors', errs.length, errs.slice(0, 3).join(' | '));
} catch (e) {
  console.log('BAD', String(e).slice(0, 400));
} finally {
  await browser.close();
}
process.exit(bad);
