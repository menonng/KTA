// The station's frame and the lines of fences round the old depot: what both the builders and places.ts (read at the game's start) need.
import type { V2 } from '../../kit';
/** The station's frame (tools/world/stationplan/free/yongsan.py): s along the tracks to the north-east, t from platform 1 to the square. */
export const S: V2 = [0.7388, -0.674], T: V2 = [0.674, 0.7388];
export const P = (s: number, t: number): V2 => [3480 + S[0] * s + T[0] * t, 3050 + S[1] * s + T[1] * t];
/** Hoardings along the street in the north, along 이촌로's side, along the tracks; the panels of concrete by the station's yard of cars; round the lot east of the tracks. */
export const NORTH: V2[] = [[2640, 2975], [2700, 2937], [2790, 2880], [2852, 2838], [2882, 2826], [2950, 2809], [3003, 2798], [3060, 2799], [3150, 2824], [3258, 2854], [3325, 2870], [3364, 2875.4]];
export const SOUTHWEST: V2[] = [[2653, 3322], [2700, 3387], [2726, 3418], [2784, 3463], [2800, 3486], [2834, 3527]];
export const TRACKS: V2[] = [[3203, 3188], [3165, 3232], [3120, 3283], [3060, 3338], [3000, 3389], [2950, 3433], [2900, 3481], [2850, 3521]];
export const PANELS: V2[] = [[3123, 3101], [3203, 3187]];
export const LOT: V2[] = [[3290, 3255], [3318.4, 3277], [3248.6, 3375], [3186.6, 3459], [3131.6, 3532]];
/** Site cabins: front left, front right, depth, storeys. */
export const CABINS: [V2, V2, number, number][] = [[[3247, 3011.5], [3271, 2995.5], 8, 2], [[3274, 2993.5], [3291, 2982], 8, 2], [[3293.5, 2979.5], [3303, 2973], 7, 1], [[3165, 3063.5], [3172, 3058.5], 6, 1], [[2801, 3398], [2815, 3388], 6, 1], [[2806, 3406], [2821, 3395.4], 6, 1]];
/** White columns of the deck over the steps (s, t), granite ones under the drum (degrees from the square's side). */
export const COLS: V2[] = [[-51.6, 46], [-49.4, 56.5], [-47.6, 67], [-45.9, 77.5], [-44.3, 88], [-42.8, 98.6]], MORE: V2[] = [[-26.4, 98.6], [-22.9, 86]];
export const LEGS: number[] = [-74, -46, -20, 10, 40, 74];
