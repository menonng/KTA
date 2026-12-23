// Is the player judged to be on the level he is on? Stands him in a station and on a deck, puts things
// at the same x and z on the street over or under him, and asks the parts of the game that act on what
// is near him (F, shots, police, witnesses, blasts, armour, a shop's door, a route's end, a reload).
// The core's own walk down and up the exits is crates/kta-core/examples/levelwalk.rs.
//   node levels.mjs <port> <tag> [extra query] [tc]
// Prints ok / WRONG per question, pictures to the output folder; exits 1 when any is wrong.
import fs from 'node:fs';
import { chromium, launch, outDir } from './pw.mjs';
const [PORT, TAG = 'new', EXTRA = '', TC = '0,0'] = process.argv.slice(2);
const OUT = outDir('levels');
const t0 = Date.now();
const log = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1).padStart(6), ...a);
let wrong = 0;
const say = (name, ok, note = '') => {
  if (!ok) wrong++;
  log(ok ? 'ok   ' : 'WRONG', name, note);
};
// Which build answers on that port (DIST: the folder it should be; another server may have the port).
const asset = (s) => s.match(/assets\/index-[^"]*\.js/)?.[0] ?? '?';
const served = asset(await (await fetch(`http://127.0.0.1:${PORT}/`)).text());
log('build', served);
if (process.env.DIST) {
  const own = asset(fs.readFileSync(`${process.env.DIST}/index.html`, 'utf8'));
  if (own !== served) (console.error(`port ${PORT} serves ${served}, not ${own} of ${process.env.DIST}`), process.exit(2));
}
const b = await chromium.launch(launch);
const errs = [];
try {
  const p = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  p.on('pageerror', (e) => errs.push(String(e.stack ?? e).slice(0, 400)));
  await p.addInitScript(() => {
    window.__nodraw = false;
    const G = WebGL2RenderingContext.prototype;
    for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) {
      const f = G[n];
      G[n] = function () { if (!window.__nodraw) return f.apply(this, arguments); };
    }
  });
  const ready = async () => {
    await p.waitForFunction(() => window.__kta && document.getElementById('loading')?.classList.contains('hidden'), null, { timeout: 200000, polling: 300 });
    await p.evaluate(() => {
      const k = window.__kta;
      window.__nodraw = true;
      window.T = {
        frames: async (n) => { for (let i = 0; i < n; i++) await new Promise((r) => requestAnimationFrame(r)); },
        // the player as the play layer had him last (x, y, z, heading, speed)
        pv: () => k.play.pv,
        /** A parked car moved to (x, z), on the street. */
        park: (x, z) => {
          const c = k.play.d.cars.parkedCars.find((q) => q.t !== 5 && q.t < 6 && !q.route);
          Object.assign(c, { x, z });
          return c;
        },
      };
    });
  };
  await p.goto(`http://127.0.0.1:${PORT}/?fresh&nosave&tiles=1&tc=${TC}&time=13&date=11-28&weather=clear${EXTRA}`, { timeout: 120000 });
  await ready();
  log('loaded');

  // ---- under the street
  const under = await p.evaluate(async () => {
    const k = window.__kta, T = window.T, { play } = k, out = [];
    const ask = (name, ok, note = '') => out.push([name, !!ok, String(note)]);
    k.station('concourse', 6, 0);
    await T.frames(4);
    let [x, y, z] = T.pv();
    ask('station: he stands in the hall', y < -3, `y ${y.toFixed(2)}`);
    // F with a parked car on the street right over him
    const car = T.park(x + 1, z);
    k.input.onKey('KeyF');
    await T.frames(2);
    ask('station: F does not take the car over his head', !play.boarding && !play.driving);
    if (play.boarding || play.driving) {
      play.anim = null;
      play.d.people.heroAct = null;
      if (play.car) play.exit(true);
      k.station('concourse', 6, 0);
      await T.frames(3);
      [x, y, z] = T.pv();
    }
    // a round into the floor
    const ends = [], on = play.onRound;
    play.onRound = (f, t, h) => (ends.push(t.y), on(f, t, h));
    k.arm('pistol');
    k.setView(0, 0.9, 3);
    k.input.mouseR = true;
    await T.frames(12);
    k.fire();
    await T.frames(2);
    k.input.mouseR = false;
    play.onRound = on;
    ask('station: a round at the floor ends at the floor', ends.length && Math.abs(ends[0] - y) < 0.6, `ends at ${ends[0]?.toFixed(2)}, floor ${y.toFixed(2)}`);
    // armour lying in the street over him
    play.armor = 0;
    Object.assign(play.vests[0], { x, z, y: 0.1, back: 0 });
    await T.frames(3);
    ask('station: no armour through the ceiling', play.armor === 0, `armour ${play.armor}`);
    // who sees it: the people of the street over the station
    const cv = play.cv;
    let ped = -1;
    for (let i = 0; i < cv.length; i += 4) if (cv[i] < 1e5) { ped = i; break; }
    const n = play.witnesses(cv[ped], cv[ped + 1], cv, 6);
    ask('station: nobody in the street witnesses it', n === 0, `${n} seen`);
    // a blast down here and the car over it
    Object.assign(car, { x: x + 20, z });
    const had = play.d.cars.parkedCars.includes(car), w0 = play.wrecks.length;
    play.explode(x + 20, y, z, 1, false);
    ask('station: a blast below leaves the parked car above', had && play.wrecks.length === w0, `${play.wrecks.length - w0} wrecked`);
    play.stars = 0;
    // a shop's room in the street over him
    for (let i = 0; i < 40 && !k.store.stores; i++) await new Promise((r) => setTimeout(r, 500));
    const st = k.store.stores;
    if (st) {
      st.fronts.sites.push(Object.assign(Object.create(Object.getPrototypeOf(st.fronts.sites[0] ?? {})), st.fronts.sites[0] ?? { x, z, tx: 1, tz: 0, nx: 0, nz: 1, hw: 3, d: 4 }, { x, z: z - 1, group: st.fronts.sites[0]?.group ?? {} }));
      const s = st.fronts.at(x, z, -3);
      ask('station: not in the shop over his head', !s);
      st.fronts.sites.pop();
    }
    // a place picked on the map, passed under
    if (k.nav?.nav || k.nav?.go) {
      try { k.nav.go(x, z, 'walk'); } catch {}
      await T.frames(6);
      const s = k.nav.state?.();
      ask('station: passing under the place picked is not arriving', !!s && !s.arrived && JSON.stringify(s).includes('dest'), JSON.stringify(s)?.slice(0, 90));
      k.nav.clear?.();
    }
    play.hp = 100;
    window.__nodraw = false;
    return out;
  });
  for (const q of under) say(...q);
  await p.waitForTimeout(1500);
  await p.screenshot({ path: `${OUT}/${TAG}-station.png` });

  // ---- on a deck over the street
  const deck = await p.evaluate(async () => {
    const k = window.__kta, T = window.T, { play } = k, out = [];
    if (!k.level) return null;
    window.__nodraw = true;
    const ask = (name, ok, note = '') => out.push([name, !!ok, String(note)]);
    let at = null;
    for (const L of k.lanes()) {
      if (L.tunnel || L.len < 60) continue;
      for (let i = 2; i + 3 < L.pts.length && !at; i += 2) {
        const x = L.pts[i], z = L.pts[i + 1], f = k.level.floorAt(x, z, 40);
        if (f > 4 && k.level.floorAt(x, z, 1) < 0.5 && !k.level.isStation(x, z, f)) at = { x, z, f, yaw: Math.atan2(L.pts[i + 2] - x, L.pts[i + 3] - z) };
      }
      if (at) break;
    }
    if (!at) return [['deck: one on this map', false, 'none found']];
    k.teleport(at.x, at.z);
    k.putAt(at.x, at.z, at.f);
    await T.frames(6);
    let [x, y, z] = T.pv();
    ask('deck: he stands on it', Math.abs(y - at.f) < 0.5 && k.level.place === 'deck', `y ${y.toFixed(2)} of ${at.f.toFixed(2)}, ${k.level.place} at (${x.toFixed(0)}, ${z.toFixed(0)})`);
    T.park(x + 1, z);
    k.input.onKey('KeyF');
    await T.frames(2);
    ask('deck: F does not take the car under it', !play.boarding && !play.driving);
    // out of a car up there
    play.give(0, at.x, at.z, at.yaw);
    play.car.y = at.f;
    await T.frames(6);
    const cy = play.car?.y ?? NaN;
    ask('deck: the driver is at his car\'s height', Math.abs(T.pv()[1] - cy) < 0.4, `him ${T.pv()[1].toFixed(2)}, car ${cy.toFixed(2)}`);
    play.exit(true);
    await T.frames(6);
    ask('deck: he gets out on the deck', Math.abs(T.pv()[1] - at.f) < 0.8, `y ${T.pv()[1].toFixed(2)}`);
    // an officer in the street below cannot take him
    [x, y, z] = T.pv();
    play.stars = 1;
    play.arrestT = 0;
    const cop = { t: 0, x, z, yaw: 0, color: 0xffffff, seed: 0.5, v: 0, steer: 0, stuck: 0, back: 0, roll: 0, y: 0 };
    play.police.push(cop);
    let a = 0;
    for (let i = 0; i < 10; i++) {
      Object.assign(cop, { x, z, v: 0, vx: 0, vz: 0, y: 0 });
      await T.frames(1);
      a = Math.max(a, play.arrestT);
    }
    play.police.length = 0;
    play.officers.length = 0;
    play.stars = 0;
    ask('deck: not arrested from the street under it', a === 0, `arrest ${a.toFixed(2)} s`);
    window.__nodraw = false;
    return out;
  });
  if (deck) for (const q of deck) say(...q);
  await p.waitForTimeout(1500);
  if (deck) await p.screenshot({ path: `${OUT}/${TAG}-deck.png` });

  // ---- the page loaded anew (a change of quality) while he is in the station
  const was = await p.evaluate(async () => {
    const k = window.__kta, T = window.T;
    window.__nodraw = true;
    k.station('concourse', 6, 0);
    await T.frames(4);
    return [...T.pv()].slice(0, 3);
  });
  await p.keyboard.press('Escape');
  await p.waitForTimeout(800);
  const applied = await p.evaluate(() => {
    const cards = [...document.querySelectorAll('.opt-q')];
    (cards.find((e) => !e.classList.contains('cur')) ?? cards[0])?.click();
    const a = document.querySelector('.opt-apply');
    if (!a || a.disabled) return 0;
    a.click();
    return 1;
  });
  if (applied) {
    await p.waitForTimeout(4000);
    await ready();
    const now = await p.evaluate(async () => {
      const k = window.__kta, T = window.T;
      k.stationNow();
      await T.frames(5);
      return [...T.pv()].slice(0, 3);
    });
    say('reload: back where he was in the station', Math.hypot(now[0] - was[0], now[2] - was[2]) < 2 && Math.abs(now[1] - was[1]) < 0.5, `${was.map((v) => v.toFixed(1))} -> ${now.map((v) => v.toFixed(1))}`);
  } else log('  -   reload: no apply button found, not tried');
} catch (e) {
  wrong++;
  log('FAILED', String(e).slice(0, 600));
}
for (const e of [...new Set(errs)]) (wrong++, log('page error', e));
await b.close();
log(wrong ? `${wrong} wrong` : 'all right', OUT);
process.exit(wrong ? 1 : 0);
