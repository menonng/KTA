// 서울역·숭례문·남대문시장·회현: where its hand-built buildings stand (docs/districts/seoulstn.md: photographs and measures).
import { boxAt, type HeroPlace } from '../../places';
import { BUS_ON, KTX_ON, TAXI_ON, FARM_ON, NURI_ON, PIT_ON, SEA_ON, TEAL_ON } from './pavements';

export const HEROES: HeroPlace[] = [
  { id: 'seoulstn_square', at: [[4255, 200]], on: [4218, 198], show: 700 },
  { id: 'seoulstn_police', at: [[4240, 280], [4224, 280]], on: [4216, 278] },
  { id: 'seoulstn_hospital', at: [[4250, 22]], on: [4226, 44], show: 700 },
  { id: 'seoulstn_folded', at: [[4248, 420]], on: [4222, 424], show: 700 },
  { id: 'seoulstn_city', at: [[4290, 328]], on: [4275, 303], show: 700 },
  { id: 'seoulstn_shell', at: [[4186, 624]], on: [4163, 650], show: 700 },
  { id: 'seoulstn_twin', at: [[4180, 692]], on: [4140, 750], show: 700 },
  { id: 'seoulstn_gold', at: [[4218, -146]], on: [4212, -122], show: 700 },
  {
    id: 'seoulstn_offices',
    at: [[4311.9, -56.8], [4304, -51.9], [4307.6, -81.6], [4302.2, -46], [4293.9, -58.8], [4313.2, -34], [4311.8, -92.2], [4305.4, -35.1], [4321.3, -29.8], [4328, -25.5], [4299.1, -40], [4292.4, -92], [4341.6, -30.3], [4348.4, -38.1]],
    on: [4306, -38],
    show: 700,
  },
  { id: 'seoulstn_frames', at: [[4329, 30], [4324, 21]], on: [4318, 40] },
  { id: 'seoulstn_chamber', at: [[4240, -390]], on: [4290, -360], show: 700 },
  { id: 'seoulstn_bank', at: [[4333, -423]], on: [4330, -403], show: 700 },
  { id: 'seoulstn_piers', at: [[4477, -230]], on: [4480, -264], show: 700 },
  { id: 'seoulstn_bow', at: [[4480, -400]], on: [4460, -412] },
  { id: 'seoulstn_market', at: [[4475.3, -303.7], [4468.2, -298.2], [4479.3, -312.1], [4488.3, -309.1]], on: [4464, -306] },
  { id: 'seoulstn_ktx', at: [[4034, 313]], on: KTX_ON, show: 900 },
  // (the map has one outline for the hall, the shops and the deck: the others have their points just outside it)
  { id: 'seoulstn_ktx_mall', at: [[4067, 232]], on: KTX_ON, show: 900 },
  { id: 'seoulstn_ktx_north', at: [[4064, 210]], on: KTX_ON, show: 900 },
  { id: 'seoulstn_ktx_deck', at: [[4089, 292]], on: KTX_ON, show: 900 },
  { id: 'seoulstn_plaza', at: [[4077, 249.5]], on: KTX_ON },
  { id: 'seoulstn_tracks', at: [[3999, 466]], on: [4066, 470], show: 800 },
  { id: 'seoulstn_ktx_east', at: [[4109, 346]], on: KTX_ON },
  { id: 'seoulstn_ktx_west', at: [[3899, 400]], on: [3880, 405] },
  // (stairs, deck, ramp and plaza: no outline of the map's)
  { id: 'seoulstn_westgate', at: [[3884, 366]], on: KTX_ON },
  { id: 'seoulstn_mart', at: [[3951, 155], [3879, 157], [3879, 204]], on: [3868, 150], show: 800 },
  { id: 'seoulstn_railoffice', at: [[3886, 300]], on: [3864, 290], show: 800 },
  { id: 'seoulstn_busisland', at: [[4161, 205]], on: BUS_ON },
  { id: 'seoulstn_taxiisland', at: [[4135.4, 258], [4135.3, 219.7], [4133.7, 204.2], [4133.7, 194.3]], on: TAXI_ON },
  // 통일로, 서소문 (section 9)
  { id: 'seoulstn_nuri', at: [[3860, -698]], on: NURI_ON, show: 1600 },
  { id: 'seoulstn_farmS', at: [[3806, -561]], on: FARM_ON, show: 1600 },
  { id: 'seoulstn_farmN', at: [[3801, -607], [3815.4, -616.5]], on: FARM_ON, show: 1600 },
  { id: 'seoulstn_saw', at: [[3796, -778]], on: TEAL_ON, show: 1400 },
  { id: 'seoulstn_sea', at: [[4194, -449]], on: SEA_ON, show: 1600 },
  { id: 'seoulstn_pit', at: [[4015, -470]], on: PIT_ON, show: 1000 },
  // the inside of 서울역, drawn from near only (inplan.ts): the hall's two sides, the outlet, the gallery, the restaurants, the floor over the tracks, the platforms
  { id: 'seoulstn_in_south', at: [[3996, 362], [3930, 352], [3960, 362], [4030, 356], [4062, 338]], on: KTX_ON, show: 62 },
  { id: 'seoulstn_in_north', at: [[3992, 338], [3940, 330], [3966, 338], [4020, 334], [4048, 322]], on: KTX_ON, show: 62 },
  { id: 'seoulstn_in_outlet', at: [[4018, 292], [4014, 325], [4050, 269]], on: KTX_ON, show: 40 },
  { id: 'seoulstn_in_gallery', at: [[3994, 341], [3942, 333], [3968, 340], [4022, 337], [4048, 325]], on: KTX_ON, show: 62 },
  { id: 'seoulstn_in_food', at: [[3990, 333], [3944, 326], [4024, 330], [4044, 320]], on: KTX_ON, show: 50 },
  { id: 'seoulstn_in_bridge', at: [[4000, 402], [3950, 402], [4050, 402]], on: KTX_ON, show: 75 },
  { id: 'seoulstn_in_platforms', at: [[4000, 470], [3950, 440], [4050, 440], [3950, 530], [4050, 530], [4000, 600]], on: KTX_ON, show: 90 },
];
/** What of them stands outside the map's outlines at street level (../../places.ts boxAt). */
export const OUTSIDE: number[] = [
  // 통일로: nuri's beds, the farm bank's (both houses), sea's two
  ...[[14.5, 20, 5.4, 7], [31, 38, 3, 5]].flatMap(([a, b, c, d]) => boxAt([3836, -702.5], [3856.6, -666.9], a, b, c, d, 1)),
  ...[[1, 10.8], [28, 37.8]].flatMap(([a, b]) => boxAt([3809.9, -586.2], [3829.6, -552.7], a, b, 2, 4, 1)), ...[[1, 9.6], [24.8, 33.5]].flatMap(([a, b]) => boxAt([3805.9, -630.5], [3822.6, -600.3], a, b, 2, 4, 1)),
  ...[[1, 15], [31, 45]].flatMap(([a, b]) => boxAt([4182.7, -421.9], [4223.6, -443.6], a, b, 1.4, 3.9, 1.2)),
  // the police station: the second glass box, east of the map's outlines
  ...boxAt([4249.5, 296.6], [4258, 296.6], 0, 8.5, -28.5, 0, 8),
  // the shell: its two round posts before the entrance
  ...boxAt([4164.05, 641.05], [4173.7, 646.8], -0.15, 1.35, -0.55, 0.95, 12.2),
  ...boxAt([4164.05, 641.05], [4173.7, 646.8], 7.85, 9.35, -0.15, 1.35, 12.2),
  // the hospital foundation's tower: the steel wall of the arcade's terrace
  ...boxAt([4219.7, 15.15], [4251.05, 53.05], 3, 19, 5.1, 7.1, 1.5),
  // the twin offices: the map has only slivers of them
  ...boxAt([4278.6, -62.5], [4334.7, -22.4], -0.5, 68, -44, 0, 13.4),
  // (height -1: crowd and cars keep off, the player walks up: walk.ts)
  // 서울역: the three stairs of the deck, the moving stairs, the bed of pines between them, the clock
  ...boxAt([4096, 280.5], [4096, 267.5], -0.5, 13.5, -13, 0, -1), ...boxAt([4106.4, 311.2], [4102.4, 302.2], -0.5, 10.3, -11.8, 0, -1), ...boxAt([4079, 233], [4079, 222], -0.5, 11.5, -13, 0, -1),
  ...boxAt([4101.5, 300.4], [4099.9, 297.1], -0.3, 3.6, -13.6, 0, -1), ...boxAt([4077.4, 249.3], [4076, 252.9], -0.3, 3.6, -13, 0, -1), 4090, 290.8, 0, 6.6, 9.1, 2.5, 4099.6, 284.5, 0, 1.2, 1.2, 10,
  // its western way in: stairs, moving stairs and lift in one, the deck's walls, the bank and fences of the ramp, the arm and the blue post,
  // the gate with its booth and wall, the bed with the stone, tubs, yews, lamps, the shelter, the wing's steps and slope
  ...boxAt([3874.0, 370.3], [3887.49, 384.38], 1.7, 15.7, -24, -0.1, -1), ...boxAt([3874.0, 370.3], [3887.49, 384.38], 15.7, 19.3, -24, -2, 3), ...boxAt([3905.3, 343.1], [3892.5, 354.92], 0, 17.42, -0.4, 0.05, 6), ...boxAt([3908.5, 336], [3905.3, 343.1], 0, 7.79, -0.4, 0.05, 6), ...boxAt([3891.62, 354.0], [3873.42, 369.69], 0, 24.03, -1.5, 0, 1.2), ...boxAt([3878.47, 359.93], [3870.58, 366.73], 0, 10.42, -0.1, 0.1, 4), ...boxAt([3870.58, 366.73], [3865.57, 371.05], 0, 6.62, -0.1, 0.1, 4), ...boxAt([3872.24, 373.37], [3873.03, 374.21], 0, 1.15, -0.16, 0.16, 6), ...boxAt([3860.9, 393.4], [3860.9, 407.4], 0.1, 2.8, -0.12, 0.5, 2.3), ...boxAt([3860.9, 393.4], [3860.9, 407.4], 3.3, 4.7, -0.25, 0.06, 2.3), ...boxAt([3860.9, 393.4], [3860.9, 407.4], 5.7, 8.3, -0.12, 0.5, 2.3), ...boxAt([3860.9, 393.4], [3860.9, 407.4], 11.2, 13.9, -0.12, 0.5, 2.3), ...boxAt([3860.9, 393.4], [3860.9, 407.4], -1.2, -0.6, 0.4, 1, 3.9), ...boxAt([3884.4, 388.4], [3882.6, 401.2], 0, 12.93, -3, 2.3, 1.15), ...boxAt([3883.1, 401.4], [3884.2, 414.8], 0, 13.4, -2.3, 0, 0.9),
  3868.81, 374.13, 0, 0.15, 0.15, 5, 3857.9, 361.8, 0, 0.4, 1.8, 2.6, 3857.9, 351.55, 0, 0.4, 1.75, 2.6, 3861.65, 362.15, 0, 1.35, 0.85, 2.6, 3857.9, 343.1, 0, 0.15, 6.7, 2, 3860.4, 353.7, 0, 0.2, 0.3, 1.2, 3859.8, 367.9, 0, 2.2, 3.7, 1.6, 3864, 366.3, 0, 2, 2.5, 1.6, 3867.8, 364.9, 0, 1.8, 1, 1.4, 3864.2, 392.6, 0, 0.95, 0.95, 0.7, 3866.4, 396, 0, 0.95, 0.95, 0.7, 3863.4, 399.5, 0, 0.9, 0.9, 2, 3864.6, 410.5, 0, 0.9, 0.9, 2, 3872.6, 384.4, 0, 0.12, 0.12, 5, 3874.5, 406.5, 0, 0.12, 0.12, 5, 3861.8, 387.2, 0, 0.15, 0.36, 3.5, 3871.6, 350.7, 0, 2.8, 1.6, 2.5,
  // the posts of the round roof, the trees in boxes, the two posts with signs
  ...[0, 1, 2, 2.42, 4, 5, 6, 7].flatMap((i) => [4077.3 + Math.cos((i * Math.PI) / 4) * 9.8, 247.1 + Math.sin((i * Math.PI) / 4) * 9.8, (-i * Math.PI) / 4, 0.6, 0.6, 3]), ...[206, 219, 242, 253, 288].flatMap((z) => [4101.2, z, 0, 1, 1, 0.7]), 4092.3, 257.6, 0, 0.4, 0.25, 4, 4104.6, 296, 0, 0.4, 0.25, 4,
  // the backs of the stops' roofs: taxis and platform 3, then 4 to 7 (three on each: metres from the south end of the platform)
  ...[[4109.9, 262, 272], [4119.6, 262, 272], [4119.6, 242, 252], [4126.15, 260, 272], [4126.15, 238, 250]].flatMap(([x, a, b]) => boxAt([x, b], [x, a], 0, b - a, -1.25, -1.05, 2.9)),
  ...([[[4153.6, 256.5], [4152.9, 160], 16, 0.7], [[4160.6, 243], [4159.7, 161], 4, 0.7], [[4169.3, 243], [4168.3, 160], 4, 0.85], [[4189.6, 259.5], [4188.6, 171], 6, -0.75]] as [[number, number], [number, number], number, number][]).flatMap(([a, b, u, d]) => [0, 1, 2].flatMap((i) => { const s = Math.sign(d), e = d - 1.35 * s, v = u + i * (u === 16 ? 23 : 24.5); return boxAt(a, b, v, v + 14, Math.min(e - 0.1, e + 0.1), e + 0.1, 2.9); })),
];
