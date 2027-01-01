// 용산·삼각지·남영: where its hand-built buildings stand (docs/districts/yongsan.md: photographs and measures).
import type { HeroPlace } from '../../places';
import { boxAt } from '../../places';

export const HEROES: HeroPlace[] = [
  // (the core splits the map's one outline round the station's halls: a point in its middle, one in each strip before the
  // fronts, the strip at the steps' head, the two car ramps the map makes 63 m high)
  { id: 'yongsan_mall', at: [[3492, 3085], [3391, 3105], [3463, 3157.5], [3570, 3079.5], [3475.5, 3103.5], [3490, 3135], [3476, 3162]], on: [3478, 3160], show: 1500 },
  { id: 'yongsan_cube', at: [[3806.4, 3151]], on: [3762, 3120], show: 1500 },
  { id: 'yongsan_stepped', at: [[3736, 3240]], on: [3690, 3232], show: 1600 },
  { id: 'yongsan_pair', at: [[3664, 3115]], on: [3698, 3137], show: 2000 },
  { id: 'yongsan_hotel', at: [[3426, 3293], [3434, 3275], [3436.4, 3278.6], [3431.6, 3274]], on: [3436, 3279], show: 1800 },
  { id: 'yongsan_darkglass', at: [[3519.6, 3301.3]], on: [3538, 3315], show: 1800 },
  { id: 'yongsan_beige', at: [[3478, 3345]], on: [3504, 3345], show: 1600 },
  { id: 'yongsan_blue', at: [[3622, 3361]], on: [3604, 3360], show: 1800 },
  { id: 'yongsan_wave', at: [[3825, 3335]], on: [3800, 3336], show: 1300 },
  { id: 'yongsan_music', at: [[3410, 3630]], on: [3388, 3614], show: 1600 },
  { id: 'yongsan_hotels', at: [[3325.5, 2820.8], [3260, 2805], [3208, 2796], [3172.8, 2791.8], [3132.7, 2779.3]], on: [3250, 2784], show: 2000 },
  { id: 'yongsan_memorial', at: [[4557, 2250]], on: [4557, 2304], show: 1000 },
  { id: 'yongsan_museum', at: [[4850, 3690]], on: [4850, 3724], show: 1500 },
  { id: 'yongsan_spa', at: [[3405, 3303], [3409.5, 3316.5], [3405, 3335], [3417.5, 3344]], on: [3419, 3345], show: 700 },
  { id: 'yongsan_trackside', at: [[3700, 2640]], on: [3701, 2658.5], show: 900 },
];
/** What of them stands outside the map's outlines at street level (../../places.ts boxAt). */
export const OUTSIDE: number[] = [
  // yongsan_mall: the map's outline is taken away round the station (kta-core station_surface.rs): the two blocks' feet with
  // their arcades, the lower parts behind, the round corner, the deck's columns and its tower
  ...boxAt([3439.02, 3182.11], [3481.81, 3130.75], 5, 66.85, -22.5, -4, 50),
  ...boxAt([3439.02, 3182.11], [3481.81, 3130.75], 13.2, 57.2, -4, 4.4, 18),
  ...boxAt([3421.8, 3167.6], [3464.6, 3116.2], 8, 64, -6, 0, 40),
  ...boxAt([3543.89, 3100.06], [3586.55, 3063.01], 0, 56.5, -20, -3, 41),
  ...boxAt([3543.89, 3100.06], [3586.55, 3063.01], 12.2, 56.4, -3, 3.2, 15),
  ...boxAt([3530.8, 3084.97], [3573.4, 3047.9], 0, 56.5, -22, 0, 33),
  3588.8, 3048.4, 0.7, 8.6, 8.6, 41,
  ...[[3534, 3141.2], [3526, 3134.3], [3510.6, 3143.4], [3502.4, 3136.8]].flatMap(([x, z]) => [x, z, 0, 0.6, 0.6, 18]),
  3520.4, 3154.2, 0.7, 2.4, 2.4, 29,
  // yongsan_spa: the gate's two poles
  3424.3, 3340.2, 0, 0.25, 0.25, 11, 3417.2, 3350.9, 0, 0.25, 0.25, 11,
  // yongsan_trackside: the sheet fence towards the tracks, the site office behind it
  ...boxAt([3683.3, 2672.1], [3719.75, 2644.35], -11, 47.2, 4.3, 4.5, 2.7),
  ...boxAt([3683.3, 2672.1], [3719.75, 2644.35], -10.4, -1, 0.9, 3.5, 3.1),
  // yongsan_stepped: the island of the drive, the beds along the pavement, the fence
  3689, 3229, 0, 4.2, 6.6, 1.2, ...boxAt([3678.9, 3217.4], [3672.2, 3226.6], 0, 11.4, -2.7, 0, 1.2), ...boxAt([3671.4, 3236.4], [3679.6, 3247.2], 0, 13.6, -2.9, 0, 1.2), ...boxAt([3681.4, 3248.6], [3690.2, 3260.4], 0, 14.7, -0.1, 0.1, 1.9),
  // yongsan_beige, yongsan_wave: the beds before their doors
  ...boxAt([3501.7, 3352.6], [3503.3, 3337.85], 0.2, 5.6, 4.6, 7, 1.3), ...boxAt([3501.7, 3352.6], [3503.3, 3337.85], 9.2, 14.6, 4.6, 7, 1.3),
  ...boxAt([3812.9, 3317.25], [3804.9, 3327.1], 0.3, 2, 0.4, 1.6, 0.9), ...boxAt([3812.9, 3317.25], [3804.9, 3327.1], 10.7, 12.4, 0.4, 1.6, 0.9),
  // yongsan_blue, yongsan_darkglass: the posts of their roofs, the beds
  ...[[0.6, 1], [0.6, 4.7], [9, 1], [9, 4.7]].flatMap(([u, d]) => boxAt([3603.95, 3377.55], [3627.75, 3394.6], u - 0.1, u + 0.1, d - 0.1, d + 0.1, 3)),
  ...boxAt([3606.05, 3342.45], [3603.95, 3377.55], 11, 15.6, 2.2, 3.9, 1.3), ...boxAt([3606.05, 3342.45], [3603.95, 3377.55], 16.6, 20.4, 2.2, 3.9, 1.3),
  ...[17.9, 25.3].flatMap((u) => boxAt([3546.75, 3300.95], [3511.85, 3275.4], u - 0.15, u + 0.15, 2.95, 3.25, 3.9)),
  ...boxAt([3546.75, 3300.95], [3511.85, 3275.4], 10, 16.4, 2, 3.4, 1.2), ...boxAt([3546.75, 3300.95], [3511.85, 3275.4], 26.8, 32, 2, 3.4, 1.2),
  // yongsan_memorial: the two piers of the porch
  ...boxAt([4495.25, 2294.75], [4620.65, 2288.6], 47, 51.8, 0, 9.6, 19),
  ...boxAt([4495.25, 2294.75], [4620.65, 2288.6], 73.8, 78.6, 0, 9.6, 19),
];
