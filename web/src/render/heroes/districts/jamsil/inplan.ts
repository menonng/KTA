// The tower's two insides as numbers, for the drawing (inside.ts) and the walker (walk.ts) alike: the lobby on the pavement and the
// storey one looks out from, 466 m up, with the lift between them at the end of a passage into the core (the same spot on both).
import { rad, ring, uv as tuv, type P2, type Pt } from './towerplan';

// The insides stand square to the tower's sides, not to its seam: their own frame is the tower's turned an eighth.
const Q = Math.SQRT1_2;
/** A point of the insides' frame on the map. */
export const uv = (a: number, b: number): P2 => tuv((a + b) * Q, (b - a) * Q);
/** An outline of the tower in the insides' frame. */
export const turned = (R: Pt[]): Pt[] => R.map((p) => ({ a: (p.a - p.b) * Q, b: (p.a + p.b) * Q, k: p.k }));
/** How far the wall is from the middle at a height, in any direction of the insides' frame (degrees). */
export const reach = (y: number, d: number) => { const q = (((d - 45) % 360) + 360) % 360, i = Math.floor(q / 5), t = q / 5 - i; return rad(y, i % 72) * (1 - t) + rad(y, (i + 1) % 72) * t; };

/** The lobby's floor and ceiling, the look-out's floor and ceiling (over the pavement). */
export const F0 = 0.12, C0 = 13.4, F1 = 466, C1 = 473.4;
/** Half sizes of the core (along a, across) in the lobby and up there; the passage into it (half width, how far in it ends), the car at its end. */
export const CORE0: P2 = [14, 12], CORE1: P2 = [7, 6.5], PASS = 1.7, CAR: [number, number] = [3.4, 6.4];
/** Where one stands in the car (a, b), and how near it counts. */
export const LIFT: P2 = [0, 4.9], LIFT_R = 1.6;
/** The lobby's outline (at the height of a head) and the look-out's. */
export const R0 = turned(ring(1.2)), R1 = turned(ring(F1 + 0.5));
const ang = (p: Pt, q: Pt) => (Math.atan2((p.b + q.b) / 2, (p.a + q.a) / 2) * 180) / Math.PI;
/** The pieces of the lobby's outline that are doors: under the crescent roof, three pairs (77, 107 and 137 degrees of this frame). */
export const DOORS = new Set<number>(R0.flatMap((p, i) => { const q = R0[(i + 1) % R0.length]; return p.k === 0 && q.k === 0 && [77, 107, 137].some((d) => Math.abs(ang(p, q) - d) < 4.6) ? [i] : []; }));
/** The same asked of two points of the tower's own outline (tower.ts). */
export const isDoor = (p: Pt, q: Pt) => p.k === 0 && [32, 62, 92].some((d) => Math.abs(ang(p, q) - d) < 4.6);
/** The three blocks of a core with the passage cut into it from the side b above 0 (a0, a1, b0, b1 each). */
export const blocks = ([ha, hb]: P2): [number, number, number, number][] => [[-ha, -PASS, -hb, hb], [PASS, ha, -hb, hb], [-PASS, PASS, -hb, CAR[0] - 0.3]];
/** The glass floor up there: between these directions (degrees from the seam's axis), from this far inside the wall. */
export const GLASSFLOOR = { from: 250, to: 290, in: 4.2 };
/** Eight great columns of the lobby: direction (degrees) and how far inside the wall. */
export const COLS = Array.from({ length: 8 }, (_, i) => 22.5 + i * 45), COL_IN = 6, COL_R = 1.3;
