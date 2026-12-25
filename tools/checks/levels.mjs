// Is the player judged to be on the level he is on? Walks him down into a station and through a
// transfer passage, rides a train, stands him on an elevated platform and on a deck, puts things at the
// same x and z on the street over or under him, and asks the parts of the game that act on what is near
// him (F, shots, police, witnesses, blasts, armour, a shop's door, a route's end), and loads the page
// anew while he is below. The core's own walk of every exit is crates/kta-core/examples/levelwalk.rs.
//   node levels.mjs <port> <tag> [scenes: walk,transfer,station,train,above,nav,deck,reload,save] [tc]
//   (above needs tc -2,3; reload changes the quality while in a station, save reloads a saved game)
// Prints ok / WRONG / not tried per question, pictures to the output folder; exits 1 when any is wrong.
import fs from 'node:fs';
import { chromium, launch, outDir } from './pw.mjs';
const [PORT, TAG = 'new', SCENES = 'station,deck', TC = '0,0'] = process.argv.slice(2);
const OUT = outDir('levels');
const t0 = Date.now();
const log = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1).padStart(6), ...a);
let wrong = 0, untried = 0;
const say = (name, ok, note = '') => {
  if (ok === null) untried++;
  else if (!ok) wrong++;
  log(ok === null ? '  -  ' : ok ? 'ok   ' : 'WRONG', name, ok === null ? `not tried: ${note}` : note);
};
// Which build answers on that port (DIST: the folder it should be; another server may have the port).
const asset = (s) => s.match(/assets\/index-[^"]*\.js/)?.[0] ?? '?';
const served = asset(await (await fetch(`http://127.0.0.1:${PORT}/`)).text());
log('build', served);
if (process.env.DIST) {
  const own = asset(fs.readFileSync(`${process.env.DIST}/index.html`, 'utf8'));
  if (own !== served) (console.error(`port ${PORT} serves ${served}, not ${own} of ${process.env.DIST}`), process.exit(2));
}

/** In the page: small tools for the scenes. */
function tools() {
  const k = window.__kta, { play } = k, game = play.d.game;
  window.__nodraw = true;
  const T = (window.T = {
    frames: async (n) => { for (let i = 0; i < n; i++) await new Promise((r) => requestAnimationFrame(r)); },
    // the player as the play layer had him last (x, y, z, heading, speed)
    pv: () => play.pv,
    label: () => document.querySelector('.hud-place')?.textContent ?? '',
    place: () => k.level?.place ?? (game.underground() ? 'under' : 'street'),
    /** A parked car moved to (x, z), on the street. */
    park: (x, z) => Object.assign(play.d.cars.parkedCars.find((q) => q.t < 5 && !q.route), { x, z, y: undefined }),
    /** Into a hall ('concourse') or platform of station `name`: the first spot along it with a floor. */
    station: async (where, name) => {
      const s = k.station;
      for (const dx of [0, 1.5, -1.5]) for (const dz of [0, 4, -4, 9, -9, 15, -15]) if (s(where, dz, dx, name)) {
        await T.frames(4);
        return true;
      }
      return false;
    },
    /** What F would do here: true when he got or is getting into something. */
    pressF: async () => {
      k.input.onKey('KeyF');
      await T.frames(2);
      const took = !!(play.boarding || play.driving);
      if (took) {
        play.anim = null;
        play.d.people.heroAct = null;
        if (play.car) play.exit(true);
        await T.frames(2);
      }
      return took;
    },
    /** One round aimed down at the floor in front of him: how high it ended. */
    shootFloor: async () => {
      const ends = [], on = play.onRound;
      play.onRound = (f, t, h) => (ends.push(t.y), on?.(f, t, h));
      k.arm('pistol');
      k.setView(0, 0.9, 3);
      k.input.mouseR = true;
      await T.frames(12);
      k.fire();
      await T.frames(2);
      k.input.mouseR = false;
      play.onRound = on;
      play.stars = 0;
      return ends[0];
    },
    /** The floor a waypoint is on (its space's, sloped along its flight). */
    floorOf: (q) => {
      const s = k.commuters.sp[q.s], lz = (q.x - s.cx) * Math.sin(s.yaw) + (q.z - s.cz) * Math.cos(s.yaw);
      return s.y0 + (s.y1 - s.y0) * Math.min(1, Math.max(0, (lz + s.hz) / (2 * s.hz)));
    },
    /** Round the corners of a hall from where he stands to `q` (a lattice over the core's floors and walls): points a metre or so apart. */
    round: (q) => {
      const G = 0.3, [x0, y0, z0] = T.pv(), key = (i, j, y) => `${i},${j},${Math.round(y / 2)}`, h = T.floorOf(q);
      const seen = new Map([[key(0, 0, y0), null]]);
      let line = [{ i: 0, j: 0, y: y0, from: null }], near = Infinity, end = null;
      for (let n = 0; line.length && n < 90000; ) {
        const next = [];
        for (const c of line) {
          n++;
          const d = Math.hypot(x0 + c.i * G - q.x, z0 + c.j * G - q.z) + Math.max(0, Math.abs(c.y - h) - 0.6) * 5;
          if (d < near) (near = d), (end = c);
          if (d < 0.6) break;
          for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const i = c.i + a, j = c.j + b, x = x0 + i * G, z = z0 + j * G;
            if (seen.has(key(i, j, c.y))) continue;
            const r = game.under_point(x, z, c.y, 0.29);
            if (!(Math.abs(r[2] - c.y) < 0.5) || Math.hypot(r[0] - x, r[1] - z) > 0.03) continue;
            seen.set(key(i, j, c.y), 1);
            next.push({ i, j, y: r[2], from: c });
          }
        }
        line = near < 0.6 ? [] : next;
      }
      const out = [];
      for (let k = end, m = 0; k; k = k.from, m++) if (m % 3 === 0) out.push({ x: x0 + k.i * G, z: z0 + k.j * G });
      T.gap = `${seen.size} cells, ${near.toFixed(1)} m short`;
      return out.reverse().slice(1);
    },
    /** Walks waypoints as the forward key would (running); what his height did. `ms`: at most so long. */
    walk: async (pts, ms) => {
      const C = k.commuters, end = performance.now() + ms, r = { reached: 0, of: pts.length, m: 0, up: 0, jump: 0, off: [], frames: 0, done: false };
      let [ox, oy, oz] = T.pv(), below = false;
      k.input.keys.add('ShiftLeft');
      for (const goal of pts) {
        const via = T.pv()[1] < -1.2 ? T.round(goal) : [];
        for (const q of [...via, goal]) {
          let still = 0, tries = 0;
          for (;;) {
            const v = T.pv(), d = Math.hypot(q.x - v[0], q.z - v[2]);
            if (d < (q === goal ? 0.9 : 0.5) && (q !== goal || Math.abs(v[1] - T.floorOf(goal)) < 1 || d < 0.2)) break;
            // (held up by a bin or a cabinet: a few steps to one side, then further to the other)
            if (still > 5) {
              still = 0;
              const side = (++tries % 2 ? 1 : -1) * Math.ceil(tries / 2), gx = v[0] - ((q.z - v[2]) / d) * side, gz = v[2] + ((q.x - v[0]) / d) * side;
              for (let i = 0; i < 4 * Math.abs(side); i++) (k.ride.walk(gx, gz, 0.3), await T.frames(1));
              r.round = (r.round ?? 0) + 1;
            }
            k.ride.walk(q.x, q.z, 0.3);
            await T.frames(1);
            r.frames++;
            const n = T.pv(), step = Math.hypot(n[0] - ox, n[2] - oz);
            r.m += step;
            r.jump = Math.max(r.jump, Math.abs(n[1] - oy));
            if (n[1] < -1.2) below = true;
            // once down: back at street height, or taken for the street's
            if (k.ride.state().inside) return Object.assign(r, { why: 'on a train', at: `${v[0].toFixed(1)}, ${v[2].toFixed(1)}` });
            if (below && (n[1] > -0.6 || !game.underground())) r.up++;
            still = step < 0.02 ? still + 1 : 0;
            [ox, oy, oz] = n;
            if (tries > 8 || performance.now() > end) {
              r.at = `${[n[0], n[1], n[2]].map((a) => a.toFixed(1))}, making for ${goal.x.toFixed(1)}, ${goal.z.toFixed(1)} (${T.gap})`;
              k.input.keys.delete('ShiftLeft');
              r.why = tries > 8 ? 'stuck' : 'out of time';
              return r;
            }
          }
        }
        r.reached++;
        const s = C.sp[goal.s], y = T.pv()[1], lo = Math.min(s.y0, s.y1), hi = Math.max(s.y0, s.y1);
        if (y < lo - 0.5 || y > hi + 0.5) r.off.push(`${y.toFixed(1)} not in ${lo.toFixed(1)}..${hi.toFixed(1)}`);
      }
      k.input.keys.delete('ShiftLeft');
      r.done = true;
      return r;
    },
  });
}

const scenes = {
  // down an exit's stairs to a platform, on the way everybody takes
  walk: async () => {
    const k = window.__kta, T = window.T, C = k.commuters, out = [];
    k.stationNow();
    await T.frames(2); // (the gate lines are known from the next frame on)
    let best = null;
    for (const [p, own] of C.byPlat) for (const s of own) {
      const [sx, sz] = C.streetTop(s), P = C.sp[p];
      if (P.y0 > -3) continue;
      const r = C.route(s, sx, sz, p, P.cx, P.cz);
      if (!r) continue;
      let m = 0, a = sx, b = sz;
      for (const q of r) (m += Math.hypot(q.x - a, q.z - b)), (a = q.x), (b = q.z);
      if (m > 45 && (!best || m < best.m)) best = { r, m, sx, sz };
    }
    if (!best) return [['walk: down an exit', null, 'no route on this map']];
    // (to the foot of the platform's stair: the platform's middle may be the tracks)
    best.r.pop();
    k.teleport(best.sx, best.sz);
    await T.frames(3);
    const y = T.pv()[1], w = await T.walk(best.r, 100000);
    const note = `${w.reached}/${w.of} points, ${w.m.toFixed(0)} of ${best.m.toFixed(0)} m, y ${y.toFixed(1)} -> ${T.pv()[1].toFixed(1)}, largest step ${w.jump.toFixed(2)} m, ${w.frames} frames${w.why ? `, ${w.why} at ${w.at}` : ''}`;
    out.push(['walk: down from the street to the platform', w.done ? true : w.why === 'stuck' ? false : null, note]);
    out.push(['walk: never back on the street on the way', w.up === 0, `${w.up} frames`]);
    out.push(['walk: at each point as high as its floor', !w.off.length, w.off.join('; ')]);
    if (w.done) out.push(['walk: he is in the station', T.place() === 'station' || T.place() === 'under', T.place()]);
    return out;
  },
  // from one line's platform to another's
  transfer: async () => {
    const k = window.__kta, T = window.T, C = k.commuters;
    k.stationNow();
    await T.frames(2); // (the gate lines are known from the next frame on)
    let best = null;
    for (const a of C.plats) for (const b of C.plats) {
      const A = C.sp[a], B = C.sp[b];
      if (a === b || A.y0 > -3 || B.y0 > -3 || Math.hypot(A.cx - B.cx, A.cz - B.cz) > 600 || Math.abs(A.y0 - B.y0) + Math.hypot(A.cx - B.cx, A.cz - B.cz) < 25) continue;
      const r = C.route(a, A.cx, A.cz, b, B.cx, B.cz);
      if (!r) continue;
      let m = 0, x = A.cx, z = A.cz;
      for (const q of r) (m += Math.hypot(q.x - x, q.z - z)), (x = q.x), (z = q.z);
      if (!best || m < best.m) best = { r, m, A };
    }
    if (!best) return [['transfer: platform to platform', null, 'none joined on this map']];
    // (from the end of the first platform's stair to the last one's: on a platform a straight line
    // meets benches, and a sidestep a train; examples/linkwalk walks all of it)
    const PLATFORM = C.sp[C.plats[0]].kind;
    while (best.r.length > 2 && C.sp[best.r[0].s].kind === PLATFORM) best.r.shift();
    while (best.r.length > 2 && C.sp[best.r[best.r.length - 1].s].kind === PLATFORM) best.r.pop();
    const from = best.r.shift(), F = C.sp[from.s], t = Math.min(1, Math.max(0, ((from.x - F.cx) * Math.sin(F.yaw) + (from.z - F.cz) * Math.cos(F.yaw) + F.hz) / (2 * F.hz)));
    if (!k.placeUnder(from.x, from.z, F.y0 + (F.y1 - F.y0) * t)) return [['transfer: platform to platform', null, 'no floor at the start of the passage']];
    await T.frames(3);
    const w = await T.walk(best.r, 130000);
    return [
      ['transfer: platform to platform', w.done ? true : w.why === 'stuck' ? false : null, `${w.reached}/${w.of} points, ${w.m.toFixed(0)} of ${best.m.toFixed(0)} m${w.why ? `, ${w.why} at ${w.at}; the way: ${[from, ...best.r].map((q) => `${q.x.toFixed(1)},${q.z.toFixed(1)} in ${C.sp[q.s].kind} ${C.sp[q.s].y0.toFixed(1)}..${C.sp[q.s].y1.toFixed(1)}`).join(' > ')}` : ''}`],
      ['transfer: never on the street on the way', w.up === 0, `${w.up} frames`],
      ['transfer: at each point as high as its floor', !w.off.length, w.off.join('; ')],
    ];
  },
  // under a busy street
  station: async () => {
    const k = window.__kta, T = window.T, { play } = k, out = [];
    const ask = (name, ok, note = '') => out.push([name, ok === null ? null : !!ok, String(note)]);
    k.stationNow();
    if (window.__spot) {
      // (SPOT=dz,dx: is there a floor to stand on at that spot of the hall, and where is he after asking?)
      const [dz, dx] = window.__spot, got = k.station('concourse', dz, dx);
      await T.frames(4);
      out.push([`station: spot ${dz}, ${dx}`, null, `placed ${got}, y ${T.pv()[1].toFixed(2)}`]);
    }
    if (!(await T.station('concourse'))) return [['station: in the hall', null, 'no floor found there']];
    let [x, y, z] = T.pv();
    ask('station: he stands in the hall', y < -3 && play.d.game.underground(), `y ${y.toFixed(2)} at (${x.toFixed(0)}, ${z.toFixed(0)})`);
    if (y > -3) return out;
    const car = T.park(x + 1, z);
    ask('station: F leaves the parked car over his head', !(await T.pressF()));
    // (a car taken on the old build moved him: down again)
    await T.station('concourse');
    [x, y, z] = T.pv();
    const e = await T.shootFloor();
    ask('station: a round at the floor ends at the floor', e === undefined ? null : Math.abs(e - y) < 0.6, e === undefined ? 'no round' : `ends at ${e.toFixed(2)}, floor ${y.toFixed(2)}`);
    play.armor = 0;
    Object.assign(play.vests[0], { x, z, y: 0.1, back: 0 });
    await T.frames(3);
    ask('station: no armour through the ceiling', play.armor === 0, `armour ${play.armor}`);
    // a patrol car stopped right over him
    play.stars = 1;
    play.arrestT = 0;
    const cop = { t: 0, x, z, yaw: 0, color: 0xffffff, seed: 0.5, v: 0, steer: 0, stuck: 0, back: 0, roll: 0, y: 0 };
    play.police.push(cop);
    let a = 0, seen = 0;
    for (let i = 0; i < 8; i++) {
      Object.assign(cop, { x, z, v: 0, vx: 0, vz: 0, y: 0 });
      await T.frames(1);
      a = Math.max(a, play.arrestT);
      if (play.sighted) seen++;
    }
    play.police.length = play.officers.length = play.stars = 0;
    ask('station: police overhead neither see nor hold him', a === 0 && !seen, `arrest ${a.toFixed(2)} s, seen ${seen} frames`);
    const cv = play.cv;
    let ped = -1, d = 1e9;
    for (let i = 0; i < cv.length; i += 4) if (cv[i] < 1e5 && Math.hypot(cv[i] - x, cv[i + 1] - z) < d) (ped = i), (d = Math.hypot(cv[i] - x, cv[i + 1] - z));
    if (ped >= 0) {
      const at = [cv[ped], cv[ped + 1]];
      const n = play.witnesses(at[0], at[1], cv, 2), below = (play.commuters?.list ?? []).filter((c) => Math.abs(c.y - y) < 2.5 && Math.hypot(c.x - at[0], c.z - at[1]) < 2).length;
      ask('station: nobody in the street witnesses it', n === below, `${n} seen, ${below} of them down here`);
    } else ask('station: nobody in the street witnesses it', null, 'the street is empty');
    Object.assign(car, { x: x + 20, z });
    const w0 = play.wrecks.length;
    play.explode(x + 20, y, z, 1, false);
    ask('station: a blast below leaves the parked car above', play.wrecks.length === w0, `${play.wrecks.length - w0} wrecked`);
    play.stars = 0;
    play.hp = 100;
    for (let i = 0; i < 30 && !k.store.stores; i++) await new Promise((r) => setTimeout(r, 300));
    const st = k.store.stores, site = st?.fronts.sites[0];
    if (site) {
      // the nearest store's room set over his head
      const o = { x: site.x, z: site.z, group: site.group };
      const [u, v] = st.fronts.local(site, x, z);
      const c = [x - (site.x + site.tx * u + site.nx * v), z - (site.z + site.tz * u + site.nz * v)];
      Object.assign(site, { x: x - site.nx * site.d * 0.5 + c[0], z: z - site.nz * site.d * 0.5 + c[1], group: site.group ?? { visible: false } });
      const inRoom = st.fronts.inside(site, x, z, 0);
      ask('station: not in the shop over his head', inRoom ? !st.fronts.at(x, z, 0) : null, inRoom ? '' : 'the room was not over him');
      Object.assign(site, o);
    } else ask('station: not in the shop over his head', null, 'no store near');
    if (k.nav?.go) {
      k.nav.go(x, z, 'walk');
      await T.frames(8);
      const s = k.nav.state();
      ask('station: passing under the place picked is not arriving', !s.arrived, `${s.say}`);
      k.nav.clear();
    }
    await T.station('concourse');
    await new Promise((r) => setTimeout(r, 1500));
    const label = T.label();
    ask('station: the place named over the map is the station', /역 (대합실|안|.*승강장)$/.test(label), label);
    return out;
  },
  // on and off a train
  train: async () => {
    const k = window.__kta, T = window.T, out = [], R = k.ride;
    const ask = (name, ok, note = '') => out.push([name, ok === null ? null : !!ok, String(note)]);
    k.stationNow();
    const b = R.boxes()[0];
    const to = R.board(b.name, b.line);
    const until = async (f, ms) => { const e = performance.now() + ms; while (!f() && performance.now() < e) await T.frames(1); return f(); };
    const [, y0] = (await T.frames(1), T.pv());
    if (!(await until(() => R.state().inside, 25000))) return [['train: he walks in', null, `not in after 25 s (${b.name}, ${to}, y ${T.pv()[1].toFixed(1)})`]];
    await T.frames(2);
    ask('train: he is judged to be in it', k.level ? k.level.place === 'train' && !k.level.with(0) : null, k.level ? k.level.place : 'the old build has no such answer');
    const F = await T.pressF();
    ask('train: F takes no street car', !F && R.state().inside);
    R.jump('leave');
    await until(() => R.state().phase === 'run', 20000);
    await T.frames(3);
    ask('train: the place named over the map is the train', /열차 안$/.test(T.label()), T.label());
    const m = R.where();
    ask('train: on the map he is where the train is', Math.abs(m[0]) < 8000 && Math.hypot(m[0] - b.x, m[1] - b.z) < 1500, `(${m[0].toFixed(0)}, ${m[1].toFixed(0)}), ${R.state().phase}`);
    R.jump('arrive');
    await until(() => R.state().phase === 'station', 30000);
    R.jump('open');
    await T.frames(3);
    const s = R.state();
    for (let i = 0; i < 60 && R.state().inside; i++) {
      const v = R.player(), t = R.faceDoor();
      if (t) k.input.keys.add('KeyW');
      if (!v) break;
      await T.frames(1);
    }
    k.input.keys.delete('KeyW');
    if (R.state().inside) ask('train: off at the next station', null, `still in, ${R.state().phase} at ${s.name}`);
    else {
      await T.frames(3);
      const B = k.play.d.game.underground(), y = T.pv()[1];
      ask('train: off on the next platform, not in the street', B && y < -2 && Math.abs(T.pv()[0]) < 8000, `${b.name} y ${y0.toFixed(1)} -> ${s.name} y ${y.toFixed(1)}, ${T.place()}`);
      ask('train: F takes no street car on that platform', (T.park(T.pv()[0] + 1, T.pv()[2]), !(await T.pressF())));
    }
    return out;
  },
  // an elevated station (line 2's 당산, 대림, 구로디지털단지)
  above: async () => {
    const k = window.__kta, T = window.T, out = [];
    const ask = (name, ok, note = '') => out.push([name, ok === null ? null : !!ok, String(note)]);
    k.stationNow();
    let name = null;
    for (const n of ['당산', '대림', '구로디지털단지']) if (await T.station('platform', n)) { name = n; break; }
    if (!name) return [['above: on an elevated platform', null, 'none on this map']];
    const [x, y, z] = T.pv();
    ask('above: he stands on the platform', y > 3 && k.play.d.game.underground(), `${name} y ${y.toFixed(1)}, ${T.place()}`);
    T.park(x + 1, z);
    ask('above: F leaves the car in the street under it', !(await T.pressF()));
    await T.station('platform', name);
    const e = await T.shootFloor(), f = T.pv()[1];
    ask('above: a round at the floor ends at the floor', e === undefined ? null : Math.abs(e - f) < 0.6, e === undefined ? 'no round' : `ends at ${e.toFixed(2)}, floor ${f.toFixed(2)}`);
    k.play.armor = 0;
    Object.assign(k.play.vests[0], { x: T.pv()[0], z: T.pv()[2], y: 0.1, back: 0 });
    await T.frames(3);
    ask('above: no armour from the street', k.play.armor === 0, `armour ${k.play.armor}`);
    await T.frames(6);
    ask('above: he stays up there', Math.abs(T.pv()[1] - f) < 0.3, `y ${T.pv()[1].toFixed(2)}`);
    return out;
  },
  // the way somewhere from inside a station: from the exit he leaves by
  nav: async () => {
    const k = window.__kta, T = window.T;
    if (!(await T.station('concourse'))) return [['nav: from a station', null, 'no hall']];
    const [x, , z] = T.pv();
    k.nav.go(x + 400, z + 150, 'walk');
    await T.frames(6);
    const r = k.nav.raw(), p = r.route?.pts, no = r.exitNo, bar = document.querySelector('.nav-bar')?.textContent ?? '';
    const e = p && Math.min(...r.d.entrances.map((q) => Math.hypot(q.x - p[0], q.z - p[1])));
    k.nav.clear();
    return [['nav: from a station the way starts at an exit', no > 0 && e < 30, `exit ${no}, ${e?.toFixed(1)} m from one, "${bar}"`]];
  },
  // on a road deck over the street (this build only: the old one cannot be asked where one is)
  deck: async () => {
    const k = window.__kta, T = window.T, { play } = k, out = [];
    if (!k.level) return [['deck', null, 'the old build cannot be put on one']];
    const ask = (name, ok, note = '') => out.push([name, ok === null ? null : !!ok, String(note)]);
    let at = null;
    for (const L of k.lanes()) {
      if (L.tunnel || L.len < 60) continue;
      for (let i = 2; i + 3 < L.pts.length && !at; i += 2) {
        const x = L.pts[i], z = L.pts[i + 1], f = k.level.floorAt(x, z, 40);
        if (f > 4 && k.level.floorAt(x, z, 1) < 0.5 && !k.level.isStation(x, z, f)) at = { x, z, f, yaw: Math.atan2(L.pts[i + 2] - x, L.pts[i + 3] - z) };
      }
      if (at) break;
    }
    if (!at) return [['deck', null, 'none on this map']];
    k.teleport(at.x, at.z);
    k.putAt(at.x, at.z, at.f);
    await T.frames(6);
    let [x, y, z] = T.pv();
    ask('deck: he stands on it', Math.abs(y - at.f) < 0.5 && k.level.place === 'deck', `y ${y.toFixed(2)} of ${at.f.toFixed(2)}, ${k.level.place} at (${x.toFixed(0)}, ${z.toFixed(0)})`);
    T.park(x + 1, z);
    ask('deck: F leaves the car under it', !(await T.pressF()));
    const e = await T.shootFloor();
    ask('deck: a round at the deck ends at the deck', e === undefined ? null : Math.abs(e - T.pv()[1]) < 0.6, `ends at ${e?.toFixed(2)}`);
    play.give(0, at.x, at.z, at.yaw);
    play.car.y = at.f;
    await T.frames(6);
    const cy = play.car?.y ?? NaN;
    ask('deck: the driver is at his car\'s height', Math.abs(T.pv()[1] - cy) < 0.4, `him ${T.pv()[1].toFixed(2)}, car ${cy.toFixed(2)}`);
    play.exit(true);
    await T.frames(6);
    ask('deck: he gets out on the deck', Math.abs(T.pv()[1] - at.f) < 0.8, `y ${T.pv()[1].toFixed(2)}`);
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
    play.police.length = play.officers.length = play.stars = 0;
    ask('deck: not arrested from the street under it', a === 0, `arrest ${a.toFixed(2)} s`);
    // the police sent after him come on his road, and stay on it
    let up = 0, on = 0;
    for (let i = 0; i < 6; i++) {
      play.spawnPolice(x, z);
      const p = play.police.pop();
      if (!p) continue;
      on++;
      const y0 = p.y;
      Object.assign(p, { x: p.x, v: 6 });
      for (let n = 0; n < 20; n++) play.policeAI(p, 0.05, x, z);
      if (Math.abs(y0 - y) <= 2.5 && Math.abs(p.y) > 1) up++;
      else ask('deck: a police car', false, `y ${y0} at first, ${p.y} after a second at (${p.x.toFixed(0)}, ${p.z.toFixed(0)})`);
    }
    ask('deck: police cars come along the deck', on ? up === on : null, `${up} of ${on}`);
    const st = play.footing(x, z, y);
    ask('deck: an officer out of his car stands on it', Math.abs(st[2] - y) < 0.6, `y ${st[2].toFixed(2)}`);
    ask('deck: open sky over it, none under it', !k.level.covered && k.level.floorAt(x, z, 40) > 2.2);
    // the saved game: up here again
    dispatchEvent(new Event('pagehide'));
    const kept = localStorage.getItem('kta.save.v1');
    if (kept) ask('deck: saved with its height', Math.abs((JSON.parse(kept).y ?? 0) - y) < 0.5, `y ${JSON.parse(kept).y}`);
    return out;
  },
};

const b = await chromium.launch(launch);
const errs = [];
try {
  const p = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  p.on('pageerror', (e) => errs.push(String(e.stack ?? e).slice(0, 400)));
  await p.addInitScript((spot) => (window.__spot = spot), process.env.SPOT?.split(',').map(Number) ?? null);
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
    await p.evaluate(tools);
  };
  const list = SCENES.split(',');
  // (a saved game is wanted for `save` only)
  const keep = list.includes('save');
  await p.goto(`http://127.0.0.1:${PORT}/?${keep ? '' : 'fresh&nosave&'}tiles=1&tc=${TC}&time=13&date=11-28&weather=clear`, { timeout: 120000 });
  await ready();
  log('loaded');
  for (const s of list) {
    if (scenes[s]) {
      for (const q of await p.evaluate(scenes[s])) say(...q);
      await p.evaluate(() => (window.__nodraw = false));
      await p.waitForTimeout(2500);
      // (a busy machine can take a minute over a picture: that is no answer about levels)
      await p.screenshot({ path: `${OUT}/${TAG}-${s}.png`, timeout: 60000 }).catch(() => log('  -  ', `${s}: no picture in time`));
      await p.evaluate(() => (window.__nodraw = true));
    } else if (s === 'reload' || s === 'save') {
      // where he stands in the street, then down in the station, then the page anew
      const was = await p.evaluate(async (save) => {
        const k = window.__kta, T = window.T;
        await T.frames(3);
        if (save) await new Promise((r) => setTimeout(r, 6000));
        const up = [...T.pv()].slice(0, 3);
        k.stationNow();
        const ok = await T.station('concourse');
        const v = [...T.pv()].slice(0, 3);
        if (save) await new Promise((r) => setTimeout(r, 7000));
        return { up, v, ok: ok && v[1] < -3 };
      }, s === 'save');
      if (!was.ok) { say(s, null, 'he could not be put in the station'); continue; }
      let went = true;
      if (s === 'reload') {
        await p.keyboard.press('Escape');
        await p.waitForTimeout(800);
        went = await p.evaluate(() => {
          const cards = [...document.querySelectorAll('.opt-q')];
          (cards.find((e) => !e.classList.contains('cur')) ?? cards[0])?.click();
          const a = document.querySelector('.opt-apply');
          if (!a || a.disabled) return false;
          a.click();
          return true;
        });
        await p.waitForTimeout(4000);
      } else await p.reload({ timeout: 120000 });
      if (!went) { say(s, null, 'no quality to change to'); continue; }
      await ready();
      const now = await p.evaluate(async () => {
        window.__kta.stationNow();
        await window.T.frames(6);
        return { v: [...window.T.pv()].slice(0, 3), place: window.T.place() };
      });
      const f = (v) => v.map((q) => q.toFixed(1)).join(', ');
      if (s === 'reload') say('reload: back where he was in the station', Math.hypot(now.v[0] - was.v[0], now.v[2] - was.v[2]) < 2 && Math.abs(now.v[1] - was.v[1]) < 0.5, `${f(was.v)} -> ${f(now.v)}, ${now.place}`);
      else say('save: a game saved below opens where he last stood in the street', Math.hypot(now.v[0] - was.up[0], now.v[2] - was.up[2]) < 2 && Math.abs(now.v[1]) < 0.6, `street ${f(was.up)}, station ${f(was.v)} -> ${f(now.v)}, ${now.place}`);
    } else say(s, null, 'no such scene');
  }
} catch (e) {
  wrong++;
  log('FAILED', String(e).slice(0, 600));
}
for (const e of [...new Set(errs)]) (wrong++, log('page error', e));
await b.close();
log(wrong ? `${wrong} wrong` : 'none wrong', untried ? `${untried} not tried` : '', OUT);
process.exit(wrong ? 1 : 0);
