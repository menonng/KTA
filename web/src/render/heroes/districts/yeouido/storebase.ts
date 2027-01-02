// The department store's two floors under the street as numbers (walk.ts and the builders read them): B1 the food hall, B2 the young
// floor. Zones, sizes and what stands beside what: docs/districts/yeouido.md 12. Coordinates o, v as in storefloors.ts.
import type { P2 } from './storeplan';

/** Heights of B1 and B2, of the slabs over them, of the ceilings in their shops. */
export const YB = [-5.6, -11.6], SLAB = [-0.35, -6.3], ROOM = [-1.7, -7.7];
/** Their outer walls (o0, o1, v0, v1). */
export const EDGE: [number, number, number, number][] = [[-48, 48, -30, 132], [-37, 37, -24, 114]];
/** The wells of the moving stairs (o0, o1, v0, v1) in the first floor and in B1. */
export const WELLS: [number, number, number, number][][] = [[[-8, 8, 47.8, 55.4], [-8, 8, -18.8, -15.2], [-8, 8, 105.4, 109]], [[-8, 8, 47.8, 55.4], [-8, 8, 105.4, 109]]];
/** A shop with a front: 0 the front is a line of constant o, 1 of constant v; where; which way it looks; from, to along it; depth; how deep what is behind its counter. */
export type Front = [axis: 0 | 1, pos: number, dir: 1 | -1, q0: number, q1: number, deep: number, back: number];
const row = (axis: 0 | 1, pos: number, dir: 1 | -1, cuts: number[], deep: number, back: number): Front[] => cuts.slice(1).map((q, i) => [axis, pos, dir, cuts[i], q, deep, back]);

// ---- B1: the market and the trucks towards the avenue, islands of bakers and delis in the middle, the street of restaurants towards the flats
/** Restaurants of the street (15), the two rows back to back (12 + 12), the towers' end (6), beside the cores (10), the wine shop (1). */
export const FOOD: Front[] = [
  ...row(0, 37, -1, [-22, -12, -2, 8, 18, 28, 38, 48, 58, 68, 78, 88, 98, 108, 118, 131.6], 10.6, 3.2),
  ...[-1, 1].flatMap((d) => [...row(0, d < 0 ? 18.6 : 29.6, d as 1 | -1, [-19, -11.8, -4.6], 5.4, 1.9), ...row(0, d < 0 ? 18.6 : 29.6, d as 1 | -1, [1, 10, 19, 28, 36.5, 45], 5.4, 1.9), ...row(0, d < 0 ? 18.6 : 29.6, d as 1 | -1, [58, 67, 76, 85, 93.5, 101.5], 5.4, 1.9)]),
  ...row(1, -23.4, 1, [-16, -5.4, 5.2, 15.8, 26.4, 37, 47.6], 6.3, 2),
  ...[-1, 1].flatMap((d) => [...row(0, d * 9.4, d as 1 | -1, [1.4, 13.6], 3.9, 1.5), ...row(0, d * 9.4, d as 1 | -1, [22.9, 29.8, 36.6], 3.9, 1.5), ...row(0, d * 9.4, d as 1 | -1, [67.4, 73, 78.6], 3.9, 1.5)]),
];
/** Islands with counters all round (o, v, half sizes). */
export const DELI: [number, number, number, number][] = [[-7, -5.2, 5, 2.9], [7, -5.2, 5, 2.9], [0, 18.3, 7.5, 2.3], [-6.8, 62.2, 4.8, 2.7], [6.8, 62.2, 4.8, 2.7], [-7, 85, 5, 2.8], [7, 85, 5, 2.8], [-7, 95, 5, 2.8], [7, 95, 5, 2.8]];
/** The eight trucks (o, v, which way the hatch looks in quarter turns: 1 towards +o, 0 towards +v, 2 towards -v). */
export const TRUCKS: [number, number, number][] = [[-45.4, 66.5, 1], [-45.4, 74.5, 1], [-45.4, 82.5, 1], [-45.4, 90.5, 1], [-36.5, 60.4, 0], [-26.5, 60.4, 0], [-37.5, 99.2, 2], [-28, 99.2, 2]];
/** Tables of the piazza. */
export const PIAZZA: P2[] = [67, 70.6, 74.2, 77.8, 81.4, 85, 88.6, 92.2].flatMap((v, i) => [-40, -36.8, -33.6, -30.4, -27.2, -24].map((o): P2 => [o + (i % 2 ? 0.7 : 0), v]));
/** Planters and decks: o, v, half sizes, height of the kerb; the raised deck one steps up on. */
export const BEDS: [number, number, number, number, number][] = [[0, 41.8, 6.6, 1.9, 0.5], [-45.8, 50, 1.6, 6, 0.75], [-38, 45.4, 4.4, 0.7, 0.75], [-38, 54.6, 4.4, 0.7, 0.75], [-26.5, 49.8, 3.6, 2, 0.5], [0, 90, 1.7, 1, 0.5], [33.3, 51.5, 1.1, 5, 0.5]];
export const DECK: [number, number, number, number] = [-44, -34, 46.1, 53.9];
/** The long tables with their benches (o, v, half sizes). */
export const LONG: [number, number, number, number][] = [[-11.4, 41.8, 0.5, 2.6], [11.4, 41.8, 0.5, 2.6], [-22, 54.6, 1.9, 0.5]];
/** The market's shelves (o, v, half sizes), its counters on the walls (front o or v), its stands of fruit, tills. */
export const SHELF: [number, number, number, number][] = [...[-24, -20, -16, -12].map((v): [number, number, number, number] => [-31.5, v, 6, 0.55]), ...[3, 7, 11, 15, 19].map((v): [number, number, number, number] => [-39, v, 4, 0.55]), ...[-24, -17].map((v): [number, number, number, number] => [-21, v, 0.55, 2.6])];
export const COLD: [number, number, number, number][] = [[-47.3, -14, 0.6, 15], [-47.3, 11, 0.6, 8], [-47.3, 30, 0.6, 8.6]];
export const FRESH: [number, number, number, number][] = [[-42, 28.5, 0.7, 5.4], [-36, 28.5, 0.7, 5.4], [-34, -7.4, 6, 0.8]];
export const STAND: [number, number, number, number][] = [[-22.6, 13.4, 1.3, 0.75], [-22.6, 26.6, 1.3, 0.75], [-26.4, 20, 1.5, 1.2], [-30.4, 24.4, 1.5, 0.9], [-30.4, 15.4, 1.5, 0.9], [-26.4, 28.4, 1.5, 0.9], [-26.4, 11, 1.5, 0.9], [-30.4, 31.2, 1.5, 0.9], [-20.8, 16.4, 0.9, 0.7], [-20.8, 23.6, 0.9, 0.7]];
export const TILLS: [number, number, number, number][] = [-32, -28.4, -24.8, -21.2].map((o) => [o, 37.4, 0.45, 1.5]);
/** The market's side towards the aisle: low walls of crates with gaps (v0, v1) at o = -18. */
export const MARKET: P2[] = [[-29.8, -10], [-5, -3.4], [0.2, 8], [14, 16.4], [23.6, 26], [33, 35.6]];
/** What stands before its gate: the tricycle and the pails, the barrels, two racks of crates (o, v, half sizes). */
export const GATE: [number, number, number, number][] = [[-17.1, 16.9, 0.5, 1.5], [-17, 23.4, 0.5, 1.1], [-17.1, 26, 0.4, 0.7], [-17.1, 13.6, 0.4, 0.7]];
/** Pillars of B1 and B2. */
export const PILLARS: P2[][] = [
  [...[-1, 1].flatMap((s) => [-10.2, 10, 28, 57, 76, 93.5].map((v): P2 => [s * 17.9, v])), ...[-13, 6, 33, 66, 84].map((v): P2 => [-33.4, v]), [-33.4, 112.6], [-18, 112.6], [18, 112.6], [18, 120], [30, 112.6]],
  [...[-1, 1].flatMap((s) => [-14, 5.4, 22, 40, 62, 80, 98].map((v): P2 => [s * 23, v])), [-11.4, 40], [-11.4, 63.4], [12, 40.6], [12, 62.8]],
];
/** Pillars of green glass round the stairs. */
export const GREEN: P2[] = [[-11.2, 46.4], [11.2, 46.4], [-11.2, 56.8], [11.2, 56.8]];
/** Cores that go down (o half, v0, v1), the lifts' (o0, o1, v0, v1, which way their doors look). */
export const DEEP: [number, number, number][] = [[5.4, 1, 14], [5.6, 22.5, 37], [5.4, 67, 79]];
export const SHAFTS: [number, number, number, number, 1 | -1][][] = [[[19.6, 27.6, -3.4, 0.2, -1], [19.6, 27.6, 102.8, 106.4, -1], [-27.6, -19.6, -3.4, 0.2, 1], [-27.6, -19.6, 102.8, 106.4, 1]], [[-27.6, -23.6, 108.4, 113.9, 1]]];
/** The end by the hotel: the desk, lockers, the wine shop's racks. */
export const DESK: [number, number, number, number] = [20, 126, 5, 0.5];
export const WINE: Front = [1, 114.6, -1, -47.6, -11, 17, 2.4];
export const RACKS: [number, number, number, number][] = [[-40, 120, 0.5, 2.8], [-34, 120, 0.5, 2.8], [-28, 120, 0.5, 2.8], [-22, 120, 0.5, 2.8]];
export const WC: [number, number, number, number] = [-11, 11, 115.4, 131.8];

// ---- B2: the gate from the station's passage and the black and white square behind it, shops all round, things that stand free
export const YOUNG: Front[] = [
  ...row(0, -27.5, 1, [-23.6, -13.6, -4, 6, 16, 26, 36], 9.2, 0.8), ...row(0, -27.5, 1, [68, 78, 88, 98, 108], 9.2, 0.8),
  ...row(0, 27.5, -1, [-23.6, -14, -4, 6, 16, 26, 36, 46, 56, 66, 76, 86, 96, 105, 113.6], 9.2, 0.8),
  ...row(1, -15, 1, [-27, -16, -5.4, 5.4, 16, 27], 8.7, 0.8),
  [0, -30.4, 1, 38, 46.4, 6.3, 2.2], [0, -30.4, 1, 57.6, 66.4, 6.3, 2.2],
  ...[-1, 1].flatMap((d) => DEEP.map(([, a, b]): Front => [0, d * 9.2, d as 1 | -1, a + 0.3, b - 0.3, 3.7, 0.5])),
];
/** What stands free: its kind, o, v, half sizes; how high one is stopped by it (0: one walks in, its walls are in `SCREENS`). */
export type Thing = 'hexagon' | 'vintage' | 'blocks' | 'cage' | 'corner' | 'porch' | 'granite' | 'amber' | 'pink' | 'toys' | 'white' | 'booths';
export const THINGS: [Thing, number, number, number, number, number][] = [
  ['hexagon', 0, -6.4, 2.4, 2.4, 1.2], ['vintage', -17, -6, 4.2, 4.6, 0], ['blocks', -17, 13, 4.6, 8.6, 0], ['cage', -17, 30, 4, 3, 2.3], ['corner', 17, -5, 4.4, 4.4, 0], ['porch', 17, 13, 4.6, 5.6, 0], ['granite', 17, 30.4, 4.8, 4.6, 0],
  ['amber', -17, 74, 4.2, 2.6, 2.4], ['pink', 17, 73, 4.6, 4.4, 0], ['toys', 0, 88, 5.6, 3.4, 0], ['white', -17, 90, 4.4, 4, 0], ['booths', 17, 90, 4.4, 1.2, 2.2],
];
/** Walls inside those (o0, v0, o1, v1, height). */
export const SCREENS: [number, number, number, number, number][] = [
  [-21.6, 4.4, -21.6, 21.6, 4], [-12.4, 4.4, -12.4, 21.6, 3.4], [12.7, -9.4, 21.4, -9.4, 2.8], [12.7, -9.4, 12.7, -3.4, 2.8], [21.4, -9.4, 21.4, -3, 2.8],
  [14, 27.4, 17.6, 26.2, 3], [12.4, 31, 13.4, 34.6, 3], [20.8, 27, 21.6, 31, 3], [12.4, 77.2, 21.6, 77.2, 3.2], [21.5, 69, 21.5, 77.2, 3.2], [-21.3, 93.9, -12.7, 93.9, 2.6],
];
/** Tables, plinths, seats one walks round (o, v, half sizes, height). */
export const LOW: [number, number, number, number, number][] = [
  [-17, 9, 0.6, 1.5, 0.9], [-17, 17, 0.6, 1.5, 0.9], [-17, 13, 1, 0.5, 0.5], [17, 13, 1.3, 2.2, 1], [17, 73, 1.4, 1.4, 0.9], [0, 88, 1.6, 1.6, 1.5], [-17, 90, 0.9, 1.6, 0.9], [17, -5.4, 0.6, 1.6, 1.4],
  [-15, 43, 1.3, 0.6, 0.9], [-25, 44, 0.7, 0.7, 2.2], [-24, 52, 1, 2.2, 2.4], [-16, 58.6, 1.3, 0.6, 0.9], [-25, 60, 1, 1, 1.2], [-15, 51.6, 0.8, 0.8, 1.1], [17, 46, 2, 0.35, 0.5], [17, 57, 2, 0.35, 0.5], [17, 51.5, 0.5, 2.6, 1.5], [0, 98.6, 3, 0.35, 0.5], [-10.6, 41.8, 0.4, 1, 0.5], [10.6, 59.6, 0.4, 1.3, 0.5],
];
/** The passage towards the subway: o from the gate to its closed doors, v; its two moving walks (v of their middles, o0, o1). */
export const PASS = { o0: -76, o1: -37, v0: 46.8, v1: 57.2, walks: [50.6, 53.4], w0: -71, w1: -45, h: 3.5 };
/** Small things for sale in the aisles: carts on B1, rails, tables, machines on B2 (o, v; half sizes 1 by 0.6 along v on B2, along o on B1). */
export const CARTS1: P2[] = [[-13.6, -16.2], [14.6, -16], [13, 106.4], [-13, 106.4], [24, 113.6], [-22.6, 104.4]];
export const POPS: P2[] = [[22.2, -7], [22.2, 1], [22.2, 12], [22.2, 30], [22.2, 46.4], [22.2, 71], [22.2, 86], [-22.3, -6.6], [-22.3, 11.6], [-22.3, 18], [-22.3, 29], [-22.3, 74], [-22.3, 91]];
/** Which fronts of a list lie in a part of the floor. */
export const midOf = (f: Front): P2 => { const d = f[1] - f[2] * f[5] * 0.5, q = (f[3] + f[4]) / 2; return f[0] ? [q, d] : [d, q]; };
