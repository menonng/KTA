// The street without a browser: the core's crowd and the client's own traffic and signal clock
// (the real modules), stepped at 60 Hz. Bundled and run by ../streetsim.mjs.
import { initSync, Game } from '../../../web/src/wasm/kta_wasm';
import { Traffic, buildLanes, CAR_HALF } from '../../../web/src/render/traffic';
import { Signals } from '../../../web/src/render/signals';
import { Crossings } from '../../../web/src/sim/crossings';

const PARKED = 1e5, CROSSING = 64;

export function open(wasm: BufferSource, tiles: Uint8Array, crowd: number, parks: { o: number[] }[]) {
  const ex = initSync({ module: wasm });
  const game = new Game(tiles, 20261127, crowd);
  game.release_boot?.();
  const roads = new Float32Array(game.minimap_roads());
  const traffic = new Traffic(buildLanes(roads, new Float32Array(game.lane_plan()), game.road_ext(), new Float32Array(game.road_levels()), new Float32Array(game.tunnels())));
  // (no lamp heads: nothing to draw)
  const signals = new Signals(new Float32Array(game.signal_sites()), new Float32Array(game.signal_points()), new Float32Array(0), new Float32Array(0), () => 0);
  traffic.setSignals(signals);
  const st = game.stops(), med: [number, number][] = [];
  for (let i = 0; i < st.length; i += 4) if (st[i + 3] === 3 || st[i + 3] === 4 || st[i + 3] === 6) med.push([st[i], st[i + 1]]);
  traffic.setBusStops(med);
  const crossings = new Crossings(game, ex.memory, signals, traffic, { car: null, police: [], wrecks: [] });
  // benches of the parks (as sim/seats.ts), and every sixteenth person a child out with somebody
  const seats: number[] = [];
  for (const b of parks) for (let k = 0; k + 5 < b.o.length; k += 6) if (b.o[k] === 1) for (const u of [-0.4, 0.4]) seats.push(b.o[k + 1] + Math.cos(b.o[k + 3]) * u + Math.sin(b.o[k + 3]) * 0.03, b.o[k + 2] - Math.sin(b.o[k + 3]) * u + Math.cos(b.o[k + 3]) * 0.03, b.o[k + 3]);
  game.set_seats(new Float32Array(seats));
  game.set_crowd_rest(1);
  const kids: [number, number][] = [];
  for (let i = 40; i < crowd; i += 12) for (let l = i - 1; l > i - 12; l--) if (game.pair_child(i, l)) {
    kids.push([i, l]);
    break;
  }
  return { kids, seats: seats.length / 3, game, memory: ex.memory as WebAssembly.Memory, traffic, signals, crossings };
}

export interface Report {
  [k: string]: unknown;
}

/** Stand at (x, z) for `minutes` and count (after a minute to settle). */
export function run(S: ReturnType<typeof open>, x: number, z: number, minutes: number, cars: number, trace?: (o: object) => void): Report {
  const { game, memory, traffic, signals, crossings, kids } = S;
  const dt = 1 / 60;
  game.spawn(x, z);
  traffic.cars.length = 0;
  traffic.target = cars;
  let t0 = crossings.tally();
  const sat0 = game.crowd_sat();
  const r = { childOut: 0, grownUpOut: 0, together: 0, skipping: 0, sitting: 0, satDown: 0, waiting: 0, mostWaiting: 0, onCrossing: 0, people: 0, hitMoving: 0, hitCrossing: 0, hitStanding: 0, worst: [] as unknown[], carV: 0, carN: 0, stuck: 0, coreMs: 0, trafficMs: 0, frames: 0, starts: {} as object, bandHold: 0 };
  const touching = new Set<number>();
  const all = Math.round(((minutes + 1) * 60) / dt);
  for (let f = 0; f < all; f++) {
    crossings.pre();
    const a = performance.now();
    game.step(dt, 0, 0, 1);
    const b = performance.now();
    crossings.post();
    const cv = new Float32Array(memory.buffer, game.crowd_ptr(), game.crowd_count() * 4);
    signals.update(dt);
    const c = performance.now();
    traffic.update(dt, x, z, cv);
    const d = performance.now();
    if (f * dt < 60) {
      t0 = crossings.tally();
      continue;
    }
    r.frames++;
    r.coreMs += b - a;
    r.trafficMs += d - c;
    const info = new Uint8Array(memory.buffer, game.crowd_info_ptr(), game.crowd_count());
    let w = 0;
    for (let i = 0; i < info.length; i++) {
      const px = cv[i * 4], pz = cv[i * 4 + 1];
      if (!(px < PARKED)) continue;
      r.people++;
      if ((info[i] & 7) === 6) w++;
      if ((info[i] & 7) === 7) r.sitting++;
      const on = (info[i] & CROSSING) !== 0;
      if (on) r.onCrossing++;
      for (let k = 0; k < traffic.cars.length; k++) {
        const q = traffic.cars[k];
        const dx = px - q.x, dz = pz - q.z;
        if (Math.abs(dx) > 7 || Math.abs(dz) > 7) continue;
        const cs = Math.cos(q.yaw), sn = Math.sin(q.yaw), h = CAR_HALF[q.t];
        // body to body: the person's middle inside the car's outline and a hand's breadth
        const key = i * 1000 + k;
        const lat = Math.abs(dx * cs - dz * sn), lon = Math.abs(dx * sn + dz * cs);
        if (lat < h[0] + 0.1 && lon < h[1] + 0.1) {
          if (touching.has(key)) continue;
          touching.add(key);
          if (q.v > 0.3) {
            r.hitMoving++;
            if (on) r.hitCrossing++;
            if (r.worst.length < 12) r.worst.push({ t: +(f * dt).toFixed(1), i, info: info[i], p: [+px.toFixed(1), +pz.toFixed(1)], y: +q.y.toFixed(1), car: q.t, tunnel: q.lane >= 0 && !!traffic.lanes[q.lane].tunnel, lat: +lat.toFixed(2), lon: +lon.toFixed(2), v: +q.v.toFixed(1), lane: q.lane, s: +q.s.toFixed(1), ghost: +q.ghost.toFixed(1), yield: q.yielding });
          } else r.hitStanding++;
        } else touching.delete(key);
      }
    }
    for (const [c, l] of kids) {
      const co = cv[c * 4] < PARKED, lo = cv[l * 4] < PARKED;
      if (co) r.childOut++;
      if (lo) r.grownUpOut++;
      if (co && lo && Math.hypot(cv[c * 4] - cv[l * 4], cv[c * 4 + 1] - cv[l * 4 + 1]) < 1.6) r.together++;
      if (co && info[c] & 128) r.skipping++;
    }
    r.waiting += w;
    r.mostWaiting = Math.max(r.mostWaiting, w);
    for (const q of traffic.cars) (r.carV += q.v), r.carN++, (r.stuck += q.v < 0.2 ? 1 : 0), (r.bandHold += q.yielding && q.v < 0.3 ? 1 : 0);
    if (trace && f % 6 === 0) trace({ f, cv, info, cars: traffic.cars });
  }
  const t1 = crossings.tally() as Record<string, number>, s0 = t0 as Record<string, number>;
  r.starts = Object.fromEntries(Object.keys(t1).map((k) => [k, k === 'meanWait' ? t1[k] : t1[k] - s0[k]]));
  const n = r.frames;
  r.satDown = game.crowd_sat() - sat0;
  const avg = (v: number) => +(v / n).toFixed(3);
  return { at: [x, z], minutes, ...r, kids: kids.length, childOut: avg(r.childOut), grownUpOut: avg(r.grownUpOut), together: avg(r.together), skipping: avg(r.skipping), sitting: avg(r.sitting), waiting: avg(r.waiting), onCrossing: avg(r.onCrossing), people: avg(r.people), carV: +(r.carV / Math.max(1, r.carN)).toFixed(2), cars: avg(r.carN), carN: undefined, stuck: +(r.stuck / Math.max(1, r.carN)).toFixed(3), bandHold: avg(r.bandHold), coreMs: avg(r.coreMs), trafficMs: avg(r.trafficMs), clockDiff: crossings.clock() };
}
