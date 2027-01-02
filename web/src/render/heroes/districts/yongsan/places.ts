// 용산·삼각지·남영: where its hand-built buildings stand (docs/districts/yongsan.md: photographs and measures).
import type { HeroPlace } from '../../places';
import { boxAt } from '../../places';
import { CABINS, COLS, LEGS, LOT, MORE, NORTH, P, PANELS, SOUTHWEST, TRACKS } from './lines';

type V2 = [number, number];
/** Boxes along a line of fence, and one of the station's own frame (s, t), all from the street up. */
const fence = (q: V2[], h: number) => q.slice(1).flatMap((b, i) => boxAt(q[i], b, 0, Math.hypot(b[0] - q[i][0], b[1] - q[i][1]), -0.12, 0.12, h));
const block = (s0: number, t0: number, s1: number, t1: number, h: number) => { const [x, z] = P((s0 + s1) / 2, (t0 + t1) / 2); return [x, z, Math.atan2(0.674, 0.7388), (s1 - s0) / 2, (t1 - t0) / 2, h]; };
/** Walls along points of that frame; a point of the glass drum at the mall's door, degrees from the square. */
const lines = (q: V2[], h: number) => fence(q.map(([s, t]) => P(s, t)), h), foot = (a: number): V2 => [-10.45 + Math.sin((a * Math.PI) / 180) * 11.2, 62.35 + Math.cos((a * Math.PI) / 180) * 11.2];

export const HEROES: HeroPlace[] = [
  // (the core splits the map's one outline round the station's halls: a point in its middle, one in each strip before the
  // fronts, the strip at the steps' head, the two car ramps the map makes 63 m high)
  { id: 'yongsan_mall', at: [[3463, 3157.5], [3492, 3085], [3570, 3079.5], [3476, 3162]], on: [3478, 3160], show: 1500 },
  { id: 'yongsan_drum', at: [[3514.3, 3103.1], [3495.2, 3116.3]], on: [3478, 3160], show: 1500 },
  { id: 'yongsan_steps', at: [[3492, 3112], [3475.5, 3103.5], [3489.3, 3135]], on: [3478, 3160], show: 1500 },
  // (the blocks over the tracks: the parts the station's plan cuts the map's outline into, stations/yongsan.json)
  { id: 'yongsan_south', at: [[3351, 3137.3], [3367.8, 3189.8]], on: [3478, 3160], show: 1800 },
  { id: 'yongsan_garden', at: [[3418.6, 3105.9], [3391, 3105]], on: [3478, 3160], show: 1500 },
  { id: 'yongsan_north', at: [[3504, 2990.7], [3546.9, 3037.5], [3516, 2940.7]], on: [3478, 3160], show: 1800 },
  { id: 'yongsan_west', at: [[3377.7, 3061]], on: [3478, 3160], show: 1200 },
  { id: 'yongsan_hall', at: [[3451.8, 3041.8]], on: [3478, 3160], show: 420 },
  // (its inside: each storey of the drum, the eastern and the western block by itself, and the cinema's hall; drawn from near only)
  ...[['c1', 'c2', 'c3', 'c4', 'c5', 'c6'], ['e1', 'e1top', 'e2', 'e3', 'e4', 'e5', 'e6'], ['w3', 'w4', 'w5', 'w6'], ['cine']].flatMap((l, i) => l.map((f): HeroPlace => ({ id: `yongsan_in_${f}`, at: ([[[-10, 52], [-36, 42]], [[42, 58], [56, 66]], [[-86, 48], [-66, 48]], [[39, 12]]][i] as V2[]).map(([s, t]) => P(s, t)), on: [3478, 3160], show: i === 3 ? 60 : 48 }))),
  { id: 'yongsan_square', at: [[3508, 3166], [3540.9, 3134.2], [3556.6, 3104.8], [3474, 3196], [3426.1, 3174.3], [3419.1, 3176.1]], on: [3478, 3160], show: 900 },
  // the old depot's ground west of the tracks, in four pieces (several points each: the weeds are drawn near any of them), and the lot east of them
  { id: 'yongsan_yardnorth', at: [[3040, 3010], [3160, 2900], [2950, 2880], [3290, 2872], [3130, 3060]], on: [3040, 3010], show: 1200 },
  { id: 'yongsan_yardsouth', at: [[3020, 3220], [3120, 3180], [2950, 3380], [2950, 3150]], on: [3040, 3010], show: 1000 },
  { id: 'yongsan_yardwest', at: [[2780, 3150], [2700, 3000], [2700, 3280], [2820, 3420], [2860, 2960]], on: [3040, 3010], show: 1000 },
  { id: 'yongsan_yardedge', at: [[3240, 3005], [3060, 2800], [2850, 2840], [2720, 3410], [3060, 3336], [3180, 3150], [3272.2, 3074.9]], on: [3040, 3010], show: 1000 },
  { id: 'yongsan_lot', at: [[3189.9, 3401.4], [3270, 3290], [3140, 3490]], on: [3190, 3400], show: 800 },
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
  { id: 'yongsan_hangeul', at: [[4897.9, 4015]], on: [4862, 3952], show: 900 },
  { id: 'yongsan_clinic', at: [[3553, 3491], [3528, 3486], [3587, 3518], [3535, 3482]], on: [3545, 3471.5], show: 700 },
  { id: 'yongsan_sunin', at: [[3475, 2735], [3488, 2716], [3530.1, 2730.5], [3543.7, 2717.6], [3542.8, 2721.1], [3600, 2640], [3530, 2760], [3434.5, 2713.9]], on: [3466, 2745], show: 1000 },
  { id: 'yongsan_sunin22', at: [[3580, 2733], [3602, 2727.5], [3543, 2766]], on: [3466, 2745], show: 1000 },
  { id: 'yongsan_longhall', at: [[3520, 2592]], on: [3520, 2607], show: 900 },
  { id: 'yongsan_maru', at: [[3060, 2700], [2915, 2730], [3137, 2707], [3150.8, 2679.6]], on: [3090, 2669], show: 1200 },
  { id: 'yongsan_pavilion', at: [[4766.3, 3849.2]], on: [4772, 3866], show: 700 },
  { id: 'yongsan_gate', at: [[4718, 3940]], on: [4718, 3990], show: 900 },
  { id: 'yongsan_tea', at: [[4845, 3786], [4830.5, 3791.5], [4843, 3783], [4846, 3790]], on: [4822, 3806], show: 600 },
  { id: 'yongsan_trackside', at: [[3700, 2640]], on: [3701, 2658.5], show: 900 },
];
/** What of them stands outside the map's outlines at street level (../../places.ts boxAt). */
export const OUTSIDE: number[] = [
  // yongsan_mall: the map's outline is taken away round the station (kta-core station_surface.rs): the two blocks' feet with
  // their arcades, the lower parts behind, the round corner, the deck's columns and its tower
  // (the blocks are walked in: of the western one the foot, over which one passes on the hall's level; of the eastern one its walls, open at the door)
  ...boxAt([3439.02, 3182.11], [3481.81, 3130.75], 5, 66.85, -22.5, -4, 8), ...boxAt([3439.02, 3182.11], [3481.81, 3130.75], 13.2, 57.2, -4, 4.4, 8), ...boxAt([3421.8, 3167.6], [3464.6, 3116.2], 8, 64, -6, 0, 8),
  ...lines([[42.8, 83.6], [25.6, 83.2], [25.6, 77.2], [13.6, 76.8], [13.6, 59], [17.5, 59], [17.5, 51]], 16), ...lines([[17.5, 44], [17.5, 39.3], [96, 39.3]], 16), ...lines([[47.2, 83.7], [69.8, 84.3], [69.8, 78]], 16),
  3588.8, 3048.4, 0.7, 8.6, 8.6, 41,
  // yongsan_steps: columns on the square, the tower; beside the flight one walks (stations/yongsan.json exit 1): boxes of bamboo and the
  // moving stairs on the left, the steps under the drum and the wall on the right
  ...[...COLS.slice(3), ...MORE].flatMap(([s, t]) => block(s - 0.6, t - 0.6, s + 0.6, t + 0.6, 18)),
  ...block(-42.8, 101.8, -38, 106.6, 29), ...block(-49.4, 41, -47.5, 77, 8), ...block(-32.1, 42, -20.4, 71.4, 9), ...block(-24.4, 70.2, -20.6, 73, 1),
  // yongsan_drum: its columns, the glass drum of the way in
  ...LEGS.flatMap((a) => { const e = (a * Math.PI) / 180, s = -10.45 + Math.sin(e) * 19, t = 62.35 + Math.cos(e) * 19; return block(s - 1, t - 1, s + 1, t + 1, 18); }),
  ...lines([[-20.3, 38.3], [-20.3, 58.2], ...[-111, -96, -81, -66, -51, -36, -21, -13].map(foot)], 16), ...lines([...[13, 21, 36, 51, 66, 81, 96, 111].map(foot), [15.2, 58.2], [15.2, 50.8]], 16), ...lines([[15.2, 44.2], [15.2, 38.3], [-20.3, 38.3]], 8),
  // yongsan_square: the ring's foot, kiosk, vents, the back of the bus stop, the cars' cheeks; yongsan_south: its stair tower
  ...boxAt([3472.4, 3179.4], [3493.4, 3156.6], 11.6, 15.4, -1, 1, 7), ...block(-12.6, 101.1, -6, 104.7, 3), ...block(16.8, 97.7, 25.4, 100.1, 2.3),
  ...boxAt([3541.2, 3147.6], [3551.2, 3135.8], 0, 15.4, -0.75, -0.65, 2.4), ...boxAt([3436.75, 3184.6], [3417.5, 3169], 0, 24.7, -0.15, 0.15, 1.1), ...boxAt([3434.45, 3188.4], [3410.75, 3172.15], 0, 28.7, -0.15, 0.15, 1.1),
  ...block(-189, 33.4, -181, 42, 27),
  // the old depot: its fences (open at the gates), cabins, the covered heap, the shed
  ...fence(NORTH, 3), ...fence(SOUTHWEST, 3), ...fence(TRACKS, 2.6), ...fence(PANELS, 2.2), ...fence(LOT, 3),
  ...CABINS.flatMap(([a, b, d, n]) => boxAt(a, b, 0, Math.hypot(b[0] - a[0], b[1] - a[1]), -d, 0, n * 2.75)),
  3354, 2887, 0.1, 6.4, 10.5, 3.2, ...boxAt([3176, 3058], [3200, 3041], 0, 29.4, -9.5, -9.2, 3),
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
  // yongsan_hangeul: the steps with the columns and the moving stair (outside the map's wall), the old post, the name wall
  ...boxAt([4876.6, 3959.2], [4857.1, 3956.2], -3.5, 20.2, -24, 0.4, 5), 4834, 3938, 0.3, 1.25, 1.05, 11, ...boxAt([4848, 3979], [4845.4, 3993], 0, 14, -0.2, 0.2, 0.6),
  // yongsan_clinic: the steps and the ramp at its corner, the black cube with the name
  ...boxAt([3538.4, 3476.95], [3534.25, 3474.55], -0.2, 4.6, 0, 3.8, 1.4), ...boxAt([3534.25, 3474.55], [3529.35, 3480.7], 0, 7.9, 0, 1.7, 1.4), 3537.2, 3471.9, -0.15, 1.2, 1.1, 2.5,
  // yongsan_sunin: the café's deck; yongsan_maru: the footbridge's columns and its stair
  ...boxAt([3437.65, 2691.05], [3442.4, 2720.35], 8, 28, 0, 7.2, 3), ...[2.4, 27.8, 39.2].flatMap((u) => [-1.4, -6.8].flatMap((e) => boxAt([3141, 2651.6], [3145.2, 2692.6], u - 0.5, u + 0.5, e - 0.5, e + 0.5, 6))), ...boxAt([3141, 2651.6], [3145.2, 2692.6], 27.5, 40, 3.4, 5.4, 6),
  // yongsan_gate: the shafts of light, the pillars of stone and the lanterns by the way; yongsan_tea: the terrace on the water
  ...[[4734.6, 3994.4], [4700, 3980.4], [4735, 3896.6], [4762, 3899.6]].flatMap(([x, z]) => [[-1.25, -1], [1.25, -1], [-1.05, 1.1], [1.4, 1.1]].flatMap(([a, b]) => [x + a, z + b, 0.4, 0.62, 0.62, 16])),
  ...[[4645, 3861.5], [4655, 3865.5], [4665, 3869.5], [4675, 3873.5], [4697, 3882.5], [4708, 3887], [4722, 3892], [4714, 3867], [4704, 3850], [4696, 3834], [4688, 3820]].flatMap(([x, z]) => [x, z, 0.4, 0.6, 0.5, 5]), 4712, 3972, 2.7, 1.1, 0.15, 2.3,
  ...boxAt([4803.4, 3789.4], [4819.4, 3814.6], 0, 29.8, -12, 0, 2),
  // yongsan_memorial: the two piers of the porch
  ...boxAt([4495.25, 2294.75], [4620.65, 2288.6], 47, 51.8, 0, 9.6, 19),
  ...boxAt([4495.25, 2294.75], [4620.65, 2288.6], 73.8, 78.6, 0, 9.6, 19),
];
