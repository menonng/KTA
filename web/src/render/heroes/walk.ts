// The ground a hand-built place has above the map's: decks, stairs, floors (districts/<id>/walk.ts), as data. play/herowalk.ts puts the player on it.
export interface Plan {
  /** Its outline (x, z). */
  poly: [number, number][];
  /** How high, over the pavement at `HeroWalk.base`; for a slope, at its foot. */
  y: number;
  /** A flight: from o along u (unit), so long, so much higher at the end. */
  slope?: { o: [number, number]; u: [number, number]; len: number; rise: number };
}
export interface HeroWalk {
  /** Nowhere else (x0, z0, x1, z1). */
  box: [number, number, number, number];
  /** A point in each of the map's buildings whose walls the player passes. */
  open: [number, number][];
  base: readonly [number, number];
  plans: Plan[];
  /** Walls and rails (boxAt's six numbers each). */
  walls: number[];
}

/** A box on the wall a to b (seen from outside, a on the left): u0..u1 along it, d0..d1 out of it. */
export function boxAt(a: [number, number], b: [number, number], u0: number, u1: number, d0: number, d1: number, h: number) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], u = (u0 + u1) / 2, d = (d0 + d1) / 2;
  return [a[0] + t[0] * u - t[1] * d, a[1] + t[1] * u + t[0] * d, Math.atan2(-t[1], t[0]), (u1 - u0) / 2, (d1 - d0) / 2, h];
}
