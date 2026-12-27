// What the taller buildings are made of beyond their outline pulled up to its height: stretches of
// wall that look unlike the rest, top storeys set back, blocks on the roof (kta_core::massing, one
// answer for the mesh, the façade shader world.ts fPt, the façade kit, the signs and the glass).
import type { Game } from '../wasm/kta_wasm.js';

/** Kinds of a stretch of wall (kta_core::massing::part). */
export const PART = { PLAIN: 0, SLAB: 1, STAIR: 2, SMALL: 3, GLASS: 4, CAP: 5, BLADES: 6, LATTICE: 7, FOLD: 8, FINS: 9, LOUVER: 10, SHOW: 11 } as const;

/**
 * Along wall `wall` (kit Wall.i) from `u0` to `u1` metres of it, over the ground floor; `tier`: only
 * in that block from the ground up (tiersOf, 1 the lowest), 0 in all of them.
 */
export interface Zone { wall: number; u0: number; u1: number; kind: number; tint: number; rise: number; tier: number }
/** Everything within `depth` of the wall ends at `above` (no depth: the walls only change there). */
export interface Step { wall: number; depth: number; above: number }
export interface Mass { zones: Zone[]; steps: Step[] }

/** The buildings of a streaming cell that have one, by index. */
export function massesOf(game: { masses(cx: number, cz: number): Float32Array | number[] }, cx: number, cz: number): Map<number, Mass> {
  const d = game.masses(cx, cz), out = new Map<number, Mass>();
  for (let o = 0; o < d.length; ) {
    const id = d[o++], m: Mass = { zones: [], steps: [] };
    for (let n = d[o++]; n > 0; n--, o += 7) m.zones.push({ wall: d[o], u0: d[o + 1], u1: d[o + 2], kind: d[o + 3], tint: d[o + 4], rise: d[o + 5], tier: d[o + 6] });
    for (let n = d[o++]; n > 0; n--, o += 3) m.steps.push({ wall: d[o], depth: d[o + 1], above: d[o + 2] });
    out.set(id, m);
  }
  return out;
}
export type MassGame = Pick<Game, 'masses'>;

/** The height a building of outline `pts` ends at over (x, z). */
export function topAt(m: Mass | undefined, pts: ArrayLike<number>, h: number, x: number, z: number) {
  let t = h;
  if (m)
    for (const s of m.steps) {
      const n = pts.length / 2, i = s.wall, j = (i + 1) % n;
      const ax = pts[i * 2], az = pts[i * 2 + 1], dx = pts[j * 2] - ax, dz = pts[j * 2 + 1] - az;
      const l = Math.hypot(dx, dz) || 1;
      if (-((x - ax) * dz - (z - az) * dx) / l < s.depth) t = Math.min(t, s.above);
    }
  return t;
}

/** Where the blocks of a building of height `h` begin and end, from the ground up. */
export function tiersOf(m: Mass, h: number): [number, number][] {
  const at = [...new Set(m.steps.map((s) => s.above).filter((y) => y < h - 1))].sort((a, b) => a - b).filter((y, i, v) => i === 0 || y - v[i - 1] >= 0.3);
  return [0, ...at].map((y, i) => [y, at[i] ?? h]);
}

/** How far wall `i` stands back at height `y`. */
export function backAt(m: Mass, i: number, y: number) {
  return m.steps.reduce((d, s) => (s.wall === i && s.above <= y + 0.05 ? Math.max(d, s.depth) : d), 0);
}

/** The stretch of wall `i` at `u` metres along it, `y` up a building of height `h` (undefined: the building's own windows). */
export function zoneAt(m: Mass | undefined, i: number, u: number, y = 0, h = 1e9): Zone | undefined {
  if (!m) return undefined;
  const t = m.zones.some((z) => z.tier > 1) ? tiersOf(m, h).findIndex((q) => y < q[1]) + 1 : 1;
  return m.zones.find((z) => z.wall === i && u >= z.u0 && u <= z.u1 && (z.tier === 0 || z.tier === t));
}

/** Is the run u0..u1 of wall `i` clear of every stretch of another kind? */
export function plainRun(m: Mass | undefined, i: number, u0: number, u1: number) {
  return !m || !m.zones.some((z) => z.wall === i && u1 > z.u0 + 0.02 && u0 < z.u1 - 0.02);
}
