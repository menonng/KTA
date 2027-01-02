// The ground a hand-built place has above the map's: decks, stairs, floors (districts/<id>/walk.ts), as data. play/herowalk.ts puts the player on it.
export interface Plan {
  /** Its outline (x, z). */
  poly: [number, number][];
  /** How high, over the pavement at `HeroWalk.base`; for a slope, at its foot. */
  y: number;
  /** A flight: from o along u (unit), so long, so much higher at the end. */
  slope?: { o: [number, number]; u: [number, number]; len: number; rise: number };
  /** A moving stair (or walk): it carries one so many metres a second along u (against it: under 0). */
  move?: number;
  /** A flat floor the camera may look through (glass). */
  thin?: boolean;
  /** Only a ceiling or roof: nobody walks on it, the camera stays under it. */
  roof?: boolean;
  /** A polished floor indoors: it mirrors what stands on it (render/post.ts uPolish), no rain falls there. */
  shiny?: boolean;
}
export interface HeroWalk {
  /** Nowhere else (x0, z0, x1, z1). */
  box: [number, number, number, number];
  /** A point in each of the map's buildings whose walls the player passes. */
  open: [number, number][];
  base: readonly [number, number];
  /**
   * Floors under the street (their `y` below 0): the wells one goes down by, each a rectangle (boxAt's first five numbers: middle, heading,
   * half sizes). The map's ground is open there; everywhere else it lies over the lower floors, which have a ceiling of their own.
   */
  pits?: [x: number, z: number, yaw: number, hx: number, hz: number][];
  plans: Plan[];
  /** Walls and rails (boxAt's six numbers each). */
  walls: number[];
  /**
   * Walls and rails of the storeys above (or of one storey only): boxAt's first five numbers, then from and to what height over the
   * pavement at `base` (`levelBox`). Below and above them one passes, unlike `walls`, which stand on the ground.
   */
  upper?: number[];
  /**
   * Doorways between this place's floors and a station's own (the core's: halls, platforms). Seen from the station's side `a` is on the
   * left, `b` on the right; he changes over 0.3 m past the line. The core's wall there has no opening: the line lies at least 0.6 m before
   * it (the walker is stopped 0.27 m from a wall), with a plan from 0.4 m before the line on, and a gap in `upper`.
   */
  doors?: Door[];
  /** Lifts: where one stands in the car (the same spot on both floors), how near, the two floors' heights over the pavement at `base`, what is said going up and down. */
  lifts?: { at: [number, number]; r: number; y: [number, number]; say: [string, string] }[];
}
export interface Door {
  a: [number, number];
  b: [number, number];
  /** The station's floor there (the core's height, as in its plan). */
  y0: number;
  /** The place's floor there, over the pavement at `base`. */
  y: number;
}

/** A box on the wall a to b (seen from outside, a on the left): u0..u1 along it, d0..d1 out of it. */
export function boxAt(a: [number, number], b: [number, number], u0: number, u1: number, d0: number, d1: number, h: number) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], u = (u0 + u1) / 2, d = (d0 + d1) / 2;
  return [a[0] + t[0] * u - t[1] * d, a[1] + t[1] * u + t[0] * d, Math.atan2(-t[1], t[0]), (u1 - u0) / 2, (d1 - d0) / 2, h];
}
/** A wall of `HeroWalk.upper`: boxAt's box, standing from y0 to y1. */
export const levelBox = (a: [number, number], b: [number, number], u0: number, u1: number, d0: number, d1: number, y0: number, y1: number) => [...boxAt(a, b, u0, u1, d0, d1, 0).slice(0, 5), y0, y1];
/** The player is indoors in such a place (0..1; render/heroes/mats.ts): no rain on its floors, and they get a room's light, not the open sky's. */
export const HERO_IN = { value: 0 };
