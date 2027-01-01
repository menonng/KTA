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
