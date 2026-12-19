// How much the protagonist takes: one table for falls, the river, cars, blasts and crashes, so
// the feel can be tuned in one place (play/tumble.ts throws the body about; play/climb.ts,
// play/swim.ts and play/play.ts read the damage from here). Health is 0-100.
//
// The aim is the open-world feel: a man who is hard to kill by accident. A fall off a two-storey
// roof hurts, off a five-storey one leaves him limping on a third of his health, and only from
// about ten storeys is it the end; the river forgives much more; a car at city speed knocks him
// flat and he gets up again.

/** A curve: (x, value) points, linear between them, held flat beyond the ends. */
export type Curve = readonly (readonly [number, number])[];

export const DURABLE = {
  fall: {
    /** Drop (m, feet to feet) -> health lost. Nothing below the first point. */
    curve: [[4, 0], [6, 9], [10, 30], [20, 70], [30, 96]] as Curve,
    /** Over this drop (m): dead whatever the health. */
    fatal: 30,
    /** From this drop the body goes limp (a ragdoll); below it a roll or a heavy crouch (play/moves.ts). */
    ragFrom: 6,
    /** In the air: limp once this far down a long drop (m), or this close above what is below. */
    limpAfter: 1.6,
    limpNear: 1.4,
  },
  water: {
    /** Height above the water (m) -> health lost going in feet or head first. */
    curve: [[10, 0], [20, 8], [30, 24], [45, 55], [60, 90]] as Curve,
    fatal: 70,
  },
  car: {
    /** Struck on foot: vehicle speed (km/h) -> health lost. */
    curve: [[12, 3], [25, 10], [40, 24], [60, 45], [80, 68], [110, 95]] as Curve,
    /** Faster than this the legs are taken and the body is thrown (a ragdoll). */
    ragKmh: 32,
  },
  blast: {
    /** Reach (share of the blast radius) and the health lost at its centre (falling off with distance squared). */
    reach: 0.8,
    centre: 125,
    /** Closer than this (0 edge .. 1 centre) the body is thrown; further out only a stagger. */
    ragFrom: 0.12,
  },
  bike: {
    /** Thrown over the bars: crash speed (m/s, the bike's sudden loss) -> health lost. */
    curve: [[6.5, 6], [10, 14], [15, 28], [20, 42], [30, 66]] as Curve,
  },
  eject: {
    /** Out through the windscreen (no seat belt): only above this crash speed (km/h) ... */
    kmh: 70,
    /** ... and then with this chance by crash speed (km/h). */
    chance: [[70, 0.2], [90, 0.45], [120, 0.75]] as Curve,
    /** Health lost by crash speed (km/h) (the landing on top). */
    curve: [[70, 30], [100, 55], [140, 85]] as Curve,
  },
  fire: {
    /** Standing in a burning pool (play/throw.ts Fires): health lost per second while alight, ... */
    perSec: 9,
    /** ... and how long (s) he stays alight after stepping out of it. */
    burnS: 2.5,
  },
  /** Thrown things that strike the protagonist himself (a bottle back off a wall): health per hit. */
  struck: { bottle: 6, brick: 10 },
  rise: {
    /** The body lies still this long (s) before getting up. */
    after: 1.3,
    /** Up at the latest this long (s) after going down, still or not. */
    latest: 10,
    /** The pelvis staying within this distance (m) of where it was counts as still. */
    still: 0.3,
  },
};

/** Value of curve `c` at x. */
export function curveAt(c: Curve, x: number): number {
  if (x <= c[0][0]) return c[0][1];
  for (let i = 1; i < c.length; i++) {
    if (x <= c[i][0]) {
      const [x0, y0] = c[i - 1], [x1, y1] = c[i];
      return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
    }
  }
  return c[c.length - 1][1];
}

/** Health lost by a fall of `drop` m onto something hard (999: dead). */
export function fallDamage(drop: number): number {
  const f = DURABLE.fall;
  if (drop >= f.fatal) return 999;
  if (drop < f.curve[0][0]) return 0;
  return Math.round(curveAt(f.curve, drop));
}

/** Health lost going into the water from `h` m above it (999: dead). */
export function waterDamage(h: number): number {
  const w = DURABLE.water;
  if (h >= w.fatal) return 999;
  if (h < w.curve[0][0]) return 0;
  return Math.round(curveAt(w.curve, h));
}

/** Health lost struck by a vehicle at `kmh`. */
export function carDamage(kmh: number): number {
  if (kmh < DURABLE.car.curve[0][0]) return 0;
  return Math.round(curveAt(DURABLE.car.curve, kmh));
}

/** Health lost by a blast, `f` 0 at the edge of its reach to 1 at its centre. */
export function blastDamage(f: number): number {
  return Math.round(DURABLE.blast.centre * f * f);
}
