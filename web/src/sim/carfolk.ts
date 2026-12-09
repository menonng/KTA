// What subway passengers do between stations (sim/metro.ts draws them through `Ride.riders`):
// most look at their phones, some doze with the head nodding, read, listen to music, talk to the
// person beside them; standing ones hold a strap or a pole and sway with the car, hitch a bag
// strap; near a stop a few glance up at the door display, and those getting off stand up before
// the train stops and wait at the door. Looking about is left to the rare glance.
//
// Pure choices from a passenger's seed and the time: a choice holds for a while (half a minute or
// more) and changes in hashed time slices, so nothing flickers and nothing needs extra state.
import { ACT, riderPose } from '../render/acts';

const hash = (a: number, b: number) => {
  let h = Math.imul(Math.floor(a * 1e6) + 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x632be5ab, 0xc2b2ae35);
  h ^= h >>> 15;
  h = Math.imul(h, 0x2c1b3c6d);
  h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
};

export interface CarMoment {
  /** Seconds of the ride so far (the clock the choices run on). */
  t: number;
  /** The train is coming into a station, or standing in one with the doors open. */
  nearStop: boolean;
  /** Hour of the day (late at night more people doze). */
  hour: number;
}

const slotOf = (seed: number, t: number) => {
  const period = 30 + 40 * hash(seed, 5);
  return Math.floor((t + period * hash(seed, 9)) / period);
};

/**
 * A seated passenger: act and glance. `mate`: the seed of the person in the seat beside them
 * that they might be talking with (0: none), `mateLeft`: that seat is to their left.
 */
export function seated(seed: number, m: CarMoment, mate = 0, mateLeft = false) {
  const slot = slotOf(seed, m.t);
  const r = hash(seed, slot);
  // Two seated together talk now and then (the same draw for both of the pair).
  if (mate > 0) {
    const pr = hash(Math.min(seed, mate) + Math.max(seed, mate) * 0.37, Math.floor(m.t / 50));
    if (pr < 0.22) {
      const talking = (Math.floor(m.t / 4) + (seed < mate ? 0 : 1)) % 2 === 0;
      return riderPose(1, talking ? ACT.talk : ACT.none, mateLeft ? 1 : 2);
    }
  }
  const late = m.hour >= 22 || m.hour < 6;
  let act: number;
  if (r < (late ? 0.3 : 0.14)) act = ACT.doze;
  else if (r < 0.7) act = ACT.text;
  else if (r < 0.76) act = ACT.read;
  else if (r < 0.86) act = ACT.buds;
  else act = ACT.none;
  // Near a stop some look up at the door display (not the sleepers).
  let look = 0;
  if (m.nearStop && act !== ACT.doze && hash(seed, Math.floor(m.t / 6)) < 0.3) look = 3;
  else if (act === ACT.none && hash(seed, Math.floor(m.t / 9)) < 0.18) look = hash(seed, 2) < 0.5 ? 1 : 2;
  return riderPose(1, act === ACT.buds ? ACT.buds : act, look);
}

/**
 * A standing passenger: act and glance. `vestibule`: by the doors (a pole within reach, the
 * partition to lean on); `getOff`: getting off at the coming stop (facing the doors, ready).
 */
export function standing(seed: number, m: CarMoment, vestibule: boolean, getOff: boolean, mate: boolean) {
  const slot = slotOf(seed, m.t);
  const r = hash(seed, slot);
  if (getOff) return riderPose(2, r < 0.5 ? ACT.text1 : r < 0.7 ? ACT.bag : ACT.none, hash(seed, Math.floor(m.t / 5)) < 0.4 ? 3 : 0);
  if (mate && r < 0.3) return riderPose(2, ACT.talk, 0);
  let act: number;
  if (vestibule) act = r < 0.45 ? ACT.text : r < 0.7 ? ACT.pole : r < 0.8 ? ACT.buds : r < 0.88 ? ACT.bag : ACT.none;
  else act = r < 0.42 ? ACT.strap : r < 0.8 ? ACT.text : r < 0.88 ? ACT.read : r < 0.95 ? ACT.buds : ACT.none;
  const look = m.nearStop && act !== ACT.read && hash(seed, Math.floor(m.t / 6)) < 0.3 ? 3 : 0;
  return riderPose(2, act, look);
}

/** Of the passengers aboard, the share getting off at a stop (seated / standing). */
export const OFF_SEATED = 0.26;
export const OFF_STANDING = 0.4;
