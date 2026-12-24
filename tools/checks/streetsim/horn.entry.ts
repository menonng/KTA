// Standing in the way of the traffic (the real modules, no browser): does the car brake, wait and
// sound its horn, longer each time, and drive on when the way is free? Run by ../horn.mjs.
import { CAR_HALF, type Traffic } from '../../../web/src/render/traffic';
import { open } from './entry';

export { open };
const DT = 1 / 60;
const KIND = ['tap', 'two', 'long', 'longer'];

/** `how`: 'stand' in the lane, or 'step' out right before the car. */
export function block(S: ReturnType<typeof open>, x: number, z: number, how: 'stand' | 'step', bus: boolean, held = 24) {
  const { traffic, signals, game } = S as { traffic: Traffic; signals: { update(dt: number): void }; game: { spawn(x: number, z: number): void } };
  game.spawn(x, z);
  traffic.playerBox = [0.4, 0.4];
  const step = (px: number, pz: number) => {
    signals.update(DT);
    traffic.update(DT, px, pz, null, 0);
  };
  const clear = how === 'step' ? 9 : 34;
  for (let f = 0; f < 60 * 240; f++) {
    step(x, z);
    const c = traffic.cars.find((q) => q.lane >= 0 && (q.t === 5) === bus && q.t < 12 && Math.abs(q.y) < 1 && q.v > 7 && q.blockedBy === -1 && !q.held && !(q.dwell! > 0)
      && traffic.lanes[q.lane].len - q.s > clear + 25 && !traffic.lanes[q.lane].zebras?.some((h) => Math.abs(h.s - q.s - clear) < 9) && Math.hypot(q.x - x, q.z - z) < 220);
    if (!c) continue;
    const h = CAR_HALF[c.t];
    const L = traffic.lanes[c.lane], at = c.s + h[1] + clear;
    let k = 0;
    while (k + 2 < L.cum.length && L.cum[k + 1] < at) k++;
    const u = (at - L.cum[k]) / (L.cum[k + 1] - L.cum[k]);
    const px = L.pts[k * 2] + (L.pts[k * 2 + 2] - L.pts[k * 2]) * u, pz = L.pts[k * 2 + 1] + (L.pts[k * 2 + 3] - L.pts[k * 2 + 1]) * u;
    const v0 = c.v, honks: string[] = [];
    let near = 1e9, stop = 0, after = 0, away = 0;
    traffic.honks.length = 0;
    for (let g = 0; g < 60 * (held + 14); g++) {
      const t = g * DT, there = t < held;
      step(there ? px : px + 400, pz);
      if (there) {
        const cs = Math.cos(c.yaw), sn = Math.sin(c.yaw), dx = px - c.x, dz = pz - c.z;
        if (Math.abs(dx * cs - dz * sn) < h[0] + 0.4) near = Math.min(near, dx * sn + dz * cs - h[1]);
        if (!stop && c.v < 0.05) stop = t;
      } else if (!away && c.v > 3) away = t - held;
      for (const o of traffic.honks.splice(0)) if (Math.hypot(o.x - c.x, o.z - c.z) < 1) there ? honks.push(`${t.toFixed(1)} ${KIND[o.kind]}`) : after++;
    }
    return { how, vehicle: c.t, kmh: Math.round(v0 * 3.6), from: clear, stoppedAt: +stop.toFixed(1), nearest: +near.toFixed(1), honks, after, drivesOnAfter: +away.toFixed(1), ok: near > 0.2 && stop > 0 && honks.length > 3 && !after && away > 0 };
  }
  return { how, vehicle: bus ? 5 : -1, ok: false, why: 'no such vehicle came' };
}

/** The player in the traffic: his car queues in its lane for `minutes`, driven like the others (only when it stands across a junction may it be sounded at). */
export function queue(S: ReturnType<typeof open>, x: number, z: number, minutes: number) {
  const { traffic, signals } = S as { traffic: Traffic; signals: { update(dt: number): void } };
  let px = x, pz = z, horns = 0, stood = 0;
  let c: Traffic['cars'][number] | undefined;
  traffic.honks.length = 0;
  for (let f = 0; f < 60 * 60 * minutes; f++) {
    signals.update(DT);
    // One of the cars stands for the player's: the others see the player's box in its place.
    if (!c || !traffic.cars.includes(c) || Math.hypot(c.x - x, c.z - z) > 260) c = traffic.cars.find((q) => q.lane >= 0 && q.t < 4 && Math.abs(q.y) < 1 && Math.hypot(q.x - x, q.z - z) < 150);
    if (c) {
      traffic.rider = c;
      px = c.x, pz = c.z;
      traffic.playerYaw = c.yaw;
      traffic.playerBox = [...CAR_HALF[c.t]] as [number, number];
      if (c.v < 0.3) stood += DT;
    }
    traffic.update(DT, px, pz, null, 0);
    horns += traffic.honks.splice(0).length;
  }
  traffic.rider = null;
  return { how: 'queue', minutes, stood: Math.round(stood), horns };
}
