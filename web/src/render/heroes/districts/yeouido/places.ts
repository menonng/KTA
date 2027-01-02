// 여의도: where its hand-built buildings stand (docs/districts/yeouido.md: photographs and measures).
import type { HeroPlace } from '../../places';
import { CRANES, HOTEL_A, HOTEL_B, ubox, uv } from './storeplan';

const BD_ON: [number, number] = [318, 3690];
const TV_ON: [number, number] = [-728, 3652];
const EX_ON: [number, number] = [176, 3757];
const STORE_ON: [number, number] = [180, 3480];
/** Along both long sides of the store and at its ends, just outside. */
const BESIDE: [number, number][] = [uv(53, -34), ...[-20, 4, 26, 44, 60, 78, 100, 124].flatMap((v) => [uv(-1.5, v), uv(107, v)]), uv(53, 133.5)];

/** Points over the parts of the food hall (o, v of storebase.ts). */
const UNDER: [number, number][][] = [-32, 1, 33].flatMap((o) => (o > 9 ? [[-14, 8], [30, 54], [80, 116]] : [[-14, 24], [64, 92, 118]]).map((l) => l.map((v): [number, number] => [o, v])));
const YOUNGER: [number, number][][] = [-22, 1, 22].flatMap((o) => [[-4, 22], o < -9 ? [52, 90] : [58, 92]].map((l, i) => [...l.map((v): [number, number] => [o, v]), ...(o < -9 && i ? [[-56, 52] as [number, number]] : [])]));

export const HEROES: HeroPlace[] = [
  { id: 'yeouido_golden', at: [[1300, 4141], [1287.7, 4124.4], [1314.6, 4159.3]], on: [1236, 4084], show: 6000 },
  { id: 'yeouido_museum', at: [[1258, 4180], [1213.2, 4107]], on: [1218, 4093], show: 2500 },
  { id: 'yeouido_facets', at: [[-490.7, 3883.4]], on: [-520, 3918], show: 6000 },
  { id: 'yeouido_egg', at: [[-432, 3860.1]], on: [-398, 3895], show: 1500 },
  { id: 'yeouido_ifc3', at: [[35, 3569.5]], on: [22, 3545], show: 6000 },
  { id: 'yeouido_ifc1', at: [[54, 3462]], on: [28, 3440], show: 5000 },
  { id: 'yeouido_ifc2', at: [[-57.5, 3551.6]], on: [-72, 3518], show: 5000 },
  { id: 'yeouido_blackhotel', at: [[105, 3530]], on: [130, 3512], show: 5000 },
  { id: 'yeouido_gate_n', at: [[10, 3500]], on: [-14, 3503] },
  { id: 'yeouido_gate_s', at: [[-10, 3615]], on: [-8, 3642] },
  { id: 'yeouido_reda', at: [[154, 3387]], on: [110, 3355], show: 7000 },
  { id: 'yeouido_redb', at: [[211, 3341]], on: [172, 3310], show: 6000 },
  // the department store in eight parts (storeplan.ts): walls, roof, what one sees inside, both feet, the roof between the towers, garden, plaza
  { id: 'yeouido_store', at: [[256, 3464], [233.4, 3432.5], [278.6, 3494.2]], on: STORE_ON, show: 3000 },
  { id: 'yeouido_store_roof', at: [[262, 3468]], on: STORE_ON, show: 3000 },
  // (the points of what follows lie on the pavement beside the store: let go far off, a point inside would bring the map's own block back)
  { id: 'yeouido_store_in', at: [uv(-1.5, 52), uv(107, 52)], on: STORE_ON, show: 900 },
  // what stands in its storeys: only while one is in it or before its doors
  ...['f1', 'f2', 'f3', 'f4', 'f5', 'f6'].flatMap((f) => [{ id: `yeouido_store_${f}a`, at: BESIDE.slice(0, 9), on: STORE_ON, show: 72 }, { id: `yeouido_store_${f}b`, at: BESIDE.slice(9), on: STORE_ON, show: 72 }]),
  // and in the two under the street (storebase.ts): each part about its own middle
  ...['s', ...'abcdefg'].map((f, i) => ({ id: `yeouido_store_b1${f}`, at: i ? UNDER[i - 1].map(([o, v]) => uv(53.5 + o, v)) : [uv(53.5, -17), uv(53.5, 51.6), uv(53.5, 107)], on: STORE_ON, show: 105 })),
  ...['s', ...'abcdef'].map((f, i) => ({ id: `yeouido_store_b2${f}`, at: i ? YOUNGER[i - 1].map(([o, v]) => uv(53.5 + o, v)) : [uv(53.5, 51.6), uv(53.5, 107)], on: STORE_ON, show: 105 })),
  { id: 'yeouido_store_fall', at: BESIDE, on: STORE_ON, show: 160 },
  { id: 'yeouido_store_garden', at: BESIDE, on: STORE_ON, show: 250 },
  { id: 'yeouido_store_front', at: [uv(-1.5, 40)], on: STORE_ON, show: 1500 },
  // (#59 of the map, a shed 100 m long where the ramp for cars is, goes with this one)
  { id: 'yeouido_store_east', at: [uv(107, 40), [344.5, 3464.4]], on: STORE_ON, show: 1500 },
  { id: 'yeouido_store_link', at: [uv(54.5, -52)], on: STORE_ON },
  // (and the map's rows of little houses along the kerb, which are beds and hedges)
  { id: 'yeouido_store_yard', at: [uv(-9, 52), [227.5, 3513.2], [212, 3523.7], [204.6, 3513.5], [220, 3534.7], [174.6, 3473.2], [231.6, 3544.1], [228.1, 3545.1], [168.8, 3463.7], [164.8, 3466.4], [164.9, 3458.8], [161.2, 3461.6], [160.3, 3452.8], [156.5, 3455.5]], on: STORE_ON },
  { id: 'yeouido_store_plaza', at: [uv(95, 150), [265.3, 3595.3], [277.7, 3605.7], [294.3, 3603.8], [288.8, 3606.4]], on: STORE_ON },
  { id: 'yeouido_redhotel', at: [[317.6, 3547.2]], on: [345, 3575], show: 4000 },
  { id: 'yeouido_twin_w', at: [[264.8, 3278.9]], on: [250, 3240], show: 5000 },
  { id: 'yeouido_twin_e', at: [[392, 3206.1]], on: [372, 3170], show: 5000 },
  { id: 'yeouido_twin_hall', at: [[325, 3238]], on: [308, 3200] },
  { id: 'yeouido_church', at: [[-200.5, 2910.3], [-182.3, 2947.3]], on: [-262, 2885], show: 2500 },
  { id: 'yeouido_belltower', at: [[-280, 2851.8], [-274.6, 2854.3]], on: [-262, 2862], show: 2500 },
  // three towers of homes, the glass office beside them, their garden
  { id: 'yeouido_anchor', at: [[336, 3658]], on: BD_ON, show: 5500 },
  { id: 'yeouido_bitdeul_a', at: [[418, 3688]], on: BD_ON, show: 5500 },
  { id: 'yeouido_bitdeul_b', at: [[376, 3720]], on: BD_ON, show: 5500 },
  { id: 'yeouido_bitdeul_c', at: [[377, 3633]], on: BD_ON, show: 5500 },
  { id: 'yeouido_bitdeul_garden', at: [[374, 3684]], on: BD_ON },
  { id: 'yeouido_pension', at: [[-235, 3940], [-223.5, 3960.5]], on: [-212, 3926], show: 6000 },
  { id: 'yeouido_post', at: [[71.5, 3868]], on: [55, 3845], show: 5500 },
  { id: 'yeouido_teachers', at: [[13, 3921]], on: [-4, 3899], show: 5000 },
  // the broadcaster's four parts (the map has one outline for all but the main hall)
  { id: 'yeouido_tv_main', at: [[-770, 3611], [-787.5, 3560], [-787.5, 3548]], on: TV_ON, show: 3500 },
  { id: 'yeouido_tv_new', at: [[-745, 3487], [-733.5, 3505.5], [-774, 3463]], on: [-722, 3515], show: 3500 },
  { id: 'yeouido_tv_hall', at: [[-900, 3450], [-859.5, 3466]], on: [-880, 3512], show: 3000 },
  { id: 'yeouido_tv_square', at: [[-874, 3532]], on: [-880, 3512] },
  { id: 'yeouido_statebank', at: [[-410, 3330], [-469.5, 3388.5], [-483.5, 3370]], on: [-405, 3392], show: 3500 },
  { id: 'yeouido_green_n', at: [[-615, 3971]], on: [-594, 3975], show: 5000 },
  { id: 'yeouido_green_s', at: [[-601, 4018]], on: [-580, 4020], show: 5000 },
  { id: 'yeouido_phone', at: [[-562, 3942]], on: [-580, 3920], show: 4500 },
  { id: 'yeouido_sail', at: [[-293, 3900], [-280, 3892], [-257.5, 3874.5]], on: [-262, 3862], show: 4000 },
  // the exchange (one outline of the map, 104 m all over: a hall, two towers and the garden)
  { id: 'yeouido_krx', at: [[222.7, 3811.3]], on: EX_ON, show: 2500 },
  { id: 'yeouido_krx_tower', at: [[174, 3860]], on: EX_ON, show: 5000 },
  { id: 'yeouido_krx_north', at: [[262, 3738]], on: EX_ON, show: 4000 },
  { id: 'yeouido_krx_yard', at: [[180, 3762]], on: EX_ON },
];
type P2 = [number, number];
/** A box in the frame of a building (u from a towards b, v to the right of it). */
function box(a: P2, b: P2, u0: number, u1: number, v0: number, v1: number, h: number) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], u = (u0 + u1) / 2, v = (v0 + v1) / 2;
  return [a[0] + t[0] * u - t[1] * v, a[1] + t[1] * u + t[0] * v, Math.atan2(-t[1], t[0]), (u1 - u0) / 2, (v1 - v0) / 2, h];
}
const GOLD: [P2, P2] = [[1216.55, 4144.05], [1288.8, 4237.4]], HOTEL: [P2, P2] = [HOTEL_A, HOTEL_B];
const TWINS: [P2, P2] = [[258.35, 3288.4], [303, 3253.6]], PORCH: [P2, P2] = [[-236.35, 2884.85], [-242.85, 2903]], BELLS: [P2, P2] = [[-277.6, 2853.1], [-276.664, 2853.45]];
const REDA: [P2, P2] = [[109.95, 3374.2], [152.65, 3340.5]], REDB: [P2, P2] = [[165.7, 3330.2], [211.5, 3297]];
const YFC1: [P2, P2] = [[20.95, 3451.9], [42.9, 3434.9]], YFC2: [P2, P2] = [[-93.57, 3539.83], [-62.25, 3515.6]], YFC3: [P2, P2] = [[-0.25, 3568.75], [51.9, 3527.8]], GATE_N: [P2, P2] = [[-17.55, 3529.95], [2.45, 3475]], GATE_S: [P2, P2] = [[-21, 3636], [8.4, 3641.2]];
const EXCH: [P2, P2] = [[222.2, 3766.4], [179.8, 3799.5]], FUND: [P2, P2] = [[-200.7, 3950.6], [-237.1, 3904.8]], POST: [P2, P2] = [[42.5, 3869.3], [81, 3839.2]], TEACH: [P2, P2] = [[30.5, 3882.9], [-23.2, 3925.2]], WOVEN: [P2, P2] = [[355, 3682], [386.7, 3686.1]];
const TV: [P2, P2] = [[-791.5, 3683.7], [-692.3, 3605.5]], TVN: [P2, P2] = [[-763.3, 3515.1], [-713.4, 3476.2]], TVS: [P2, P2] = [[-845, 3512], [-905, 3513]], BANK: [P2, P2] = [[-427.5, 3398.9], [-329.1, 3322.7]], PHONE: [P2, P2] = [[-567, 3975.2], [-528.9, 3945.2]];
/** A point of a frame, and the kerbs of the beds before the wall from one to another (finance.ts apron). */
const at = ([a, b]: [P2, P2], u: number, v: number): P2 => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; return [a[0] + t[0] * u - t[1] * v, a[1] + t[1] * u + t[0] * v]; };
const beds = (a: P2, b: P2, l: P2[]) => l.flatMap(([u, w]) => box(a, b, u, w, 0.75, 2.3, 0.42));
/** What of them stands outside the map's outlines at street level (../../places.ts boxAt). */
export const OUTSIDE: number[] = [
  // golden: its foot spreads 8 m beyond the outline on both broad sides
  ...box(...GOLD, 61.5, 69.6, -95.6, -41, 30),
  ...box(...GOLD, 28.4, 36.5, -95.6, -41, 30),
  // and its beds, the posts and the pierced screen of both canopies
  ...([[70.9, 74, 1], [24, 27.1, -1]] as const).flatMap(([a, b, s]) => [[0.6, 11.7], [44.9, 54]].flatMap(([e, h]) => (s > 0 ? box(...GOLD, a, b, -41 - h, -41 - e, 0.45) : box(...GOLD, a, b, -95.6 + e, -95.6 + h, 0.45)))),
  ...[...box(...GOLD, 71.9, 75.3, -76.7, -76.5, 4), ...box(...GOLD, 22.7, 26.1, -60.1, -59.9, 4)],
  ...([[75.7, -59.6], [75.7, -77], [22.3, -77], [22.3, -59.6]] as P2[]).flatMap(([u, v]) => box(...GOLD, u - 0.17, u + 0.17, v - 0.17, v + 0.17, 4)),
  // YFC: the beds before the towers, the granite walls with their names; the doorways of both gates, seats, kerbs
  ...beds(at(YFC1, 31.4, 0), at(YFC1, 0, 0), [[1.5, 9], [22.4, 30]]), ...beds(at(YFC1, 0, 0), at(YFC1, 0, 53.6), [[2, 12], [14, 23], [35.4, 42], [44, 52]]), ...beds(at(YFC1, 31.4, 53.6), at(YFC1, 31.4, 0), [[2, 14], [38, 50]]),
  ...beds(at(YFC2, 39.6, 0), at(YFC2, 8, 0), [[1.5, 9], [22.6, 30.1]]), ...beds(at(YFC2, 39.6, 52), at(YFC2, 39.6, 0), [[2, 12], [14, 20.5], [32, 40], [42, 50]]),
  ...beds([51.9, 3527.8], [-0.25, 3568.75], [[3, 15], [17.5, 26.5], [43, 52], [54, 64]]), ...beds([27.3, 3596.65], [75.8, 3558.6], [[3, 13], [48.6, 58.6]]),
  ...box(...YFC1, -8.4, -3, 2.4, 3.5, 3.5), ...box(...YFC2, 42.2, 47.6, 3, 4.1, 3.5), ...box(...YFC3, -9.4, -4, 3, 4.1, 3.5),
  ...box(...GATE_N, 23.9, 24.3, -1.9, 0, 3.7), ...box(...GATE_N, 32.9, 33.3, -1.9, 0, 3.7), ...box(...GATE_N, 14.1, 22.2, -7.8, -7, 0.52), ...box(...GATE_N, 35, 43.1, -7.4, -6.6, 0.52),
  ...box(...GATE_S, 5.1, 5.5, 0, 1.4, 4), ...box(...GATE_S, 21.7, 22.1, 0, 1.4, 4), ...box(...GATE_S, 0.2, 2.1, -3.4, 1.2, 0.4), ...box(...GATE_S, 25.6, 31, -5.2, -3.1, 0.95), ...box(...GATE_S, 23.6, 26, 1, 1.6, 0.42),
  // the red towers: beds along the way between them, the wall with the name, the leaning poles
  ...box(...REDA, 54.9, 57, 9.2, 20.7, 0.42), ...box(...REDA, 54.9, 57, 33.2, 44.7, 0.42), ...box(...REDB, -1, 1.1, 14.7, 24.2, 0.42), ...box(...REDB, -1, 1.1, 35.2, 44.7, 0.42),
  ...box(...REDA, 61, 67, 6.9, 11.1, 1), ...box(...REDA, 57, 58.2, 4.1, 5.1, 4), ...box(...REDA, 70, 71.2, 4.1, 5.1, 4),
  // the black hotel's beds
  ...beds([103.8, 3490.05], [142.15, 3538.75], [[2, 21.99], [39.99, 59.98]]), ...beds([105.5, 3567.15], [67.5, 3518.9], [[2, 21.9], [39.8, 59.4]]),
  // the store (its walls are walk.ts's: one walks in): brackets, white houses, the posts of its canopies
  ...CRANES.flatMap((v) => [-1, 1].flatMap((g) => [...ubox(1, 3.2, v + g * 4.7 - 0.5, v + g * 4.7 + 0.5, 9), ...ubox(103.8, 106, v + g * 4.7 - 0.5, v + g * 4.7 + 0.5, 9)])),
  ...CRANES.flatMap((v, i) => { const o = i < 2 ? 1.1 : -1.1; return [...ubox(2, 3.2, v + o - 2.7, v + o + 2.7, 4), ...ubox(103.8, 105, v + o - 2.7, v + o + 2.7, 4)]; }),
  ...[45.2, 49.6, 54.4, 58.8].flatMap((v) => [...ubox(-1.5, -1.2, v - 0.14, v + 0.14, 4), ...ubox(108.2, 108.5, v - 0.14, v + 0.14, 4)]),
  ...[-6.8, -2.45, 2.45, 6.8].flatMap((o) => ubox(53.5 + o - 0.14, 53.5 + o + 0.14, -32.05, -31.77, 4)),
  // the roof between the towers: posts, boxes of glass, booth, the pavilion's walls (the slide in the middle stays open)
  ...[-50, -60.5].flatMap((v) => [51.4, 57.6].flatMap((u) => ubox(u - 0.42, u + 0.42, v - 0.42, v + 0.42, 4))), ...ubox(46.3, 49, -63, -52.5, 6), ...ubox(60, 62.6, -63, -52.5, 6), ...ubox(50.1, 52.1, -52.1, -50.5, 2.5),
  ...[-54, -68.6].flatMap((v) => [...ubox(49.3, 53.25, v - 0.15, v + 0.15, 8), ...ubox(55.75, 59.7, v - 0.15, v + 0.15, 8)]), ...[49.3, 59.7].flatMap((u) => ubox(u - 0.12, u + 0.12, -68.6, -54, 8)), ...[47.6, 61.4].flatMap((u) => [-45.4, -49.6].flatMap((v) => ubox(u - 0.12, u + 0.12, v - 0.12, v + 0.12, 2.7))),
  // the garden: the rail round the sunk square (its corner by the doors is open), the ways down, the lift, beds, hedges
  ...ubox(-3.9, -3.5, 44.8, 59.3, 1.5), ...ubox(-13.9, -4, 57.6, 58, 1.5), ...ubox(-14.1, -13.7, 47.5, 56.5, 1.5), ...ubox(-17.7, -12.9, 27.7, 37.8, 3.4), ...ubox(-17.7, -12.9, 69, 79.3, 3.4), ...ubox(-13.2, -9.9, 62.2, 65.6, 3.7),
  ...ubox(-12.6, -3.4, 15, 26.2, 0.9), ...ubox(-12.6, -3.4, 26.2, 35.6, 0.9), ...ubox(-12.6, -3.4, 69, 83, 0.9), ...ubox(-16.4, -3.6, 86, 120.6, 1.5), ...ubox(-15.4, -3.4, -12.5, 11.6, 0.9),
  ...[[-13.5, 14], [17, 43.5], [60.5, 84], [87, 104], [107, 121.5], [124, 141]].flatMap(([a, b]) => ubox(-22.9, -20.7, a, b, 1)),
  ...[[-8.2, 66.8], [-7.6, 37.8]].flatMap(([u, v]) => ubox(u - 1.2, u + 1.2, v - 1.2, v + 1.2, 6)),
  // the plaza: masts in their bed, the wall with the pine, beds, the silver drop, air pipes, the ramp for cars, trees
  ...ubox(-12.6, -5, 135.4, 139.8, 1), ...ubox(-1.5, 1.5, 126.2, 132.8, 0.6), ...ubox(2, 12, 142.2, 158, 1.3), ...ubox(-21, -14.4, 147, 158, 0.9), ...ubox(94.8, 105, 155.6, 161.4, 0.9), ...ubox(109, 114, 146.4, 155.6, 0.9), ...ubox(107.6, 116.4, 160.6, 166.6, 0.9), ...ubox(84.4, 94.6, 163.4, 167.8, 0.9), ...ubox(109.6, 116.4, 126, 137, 0.9), ...ubox(107.5, 112.5, 140, 144.2, 4), ...ubox(80.6, 88, 145, 148.4, 5),
  ...ubox(114.6, 115, 64, 104, 1.1), ...ubox(121, 121.4, 64, 104, 1.1), ...ubox(114.6, 121.4, 64, 72, 3.4), ...Array.from({ length: 12 }, (_, i) => -9 + i * 11.8).filter((v) => v < 60 || v > 108).flatMap((v) => ubox(120.3, 120.9, v - 0.3, v + 0.3, 3)),
  // the hotel: its end slabs with the red frames, the planters on its drive
  ...box(...HOTEL, -10.8, -4, 9.9, 32.6, 40), ...box(...HOTEL, 47, 53.7, 9.9, 32.6, 40), ...box(...HOTEL, -4, 47, 2.5, 29.4, 40),
  ...[6.4, 19.2, 32, 44.8].flatMap((u) => box(...HOTEL, -4.2 + u - 0.85, -4.2 + u + 0.85, 38.05, 39.75, 1.05)),
  // twins: the kerbs of the garden and of the beds before both, the egg's beds; the garden walls before the glass hall
  ...box(...TWINS, 56, 73.4, -15.3, -14.5, 2.7),
  ...box(...TWINS, 92.6, 110, -15.3, -14.5, 2.7),
  ...[63, 103].flatMap((u) => box(...TWINS, u - 5, u + 5, -21.4, -17.2, 0.9)), ...[78, 88].flatMap((u) => box(...TWINS, u - 2, u + 2, -22.6, -16.4, 0.16)),
  ...[[14, 24.4, -17.8, -16], [38.4, 48.8, -17.8, -16], [-1, 16.9, 21.8, 23.6], [30.9, 48.8, 21.8, 23.6], [-5.7, -3.9, 1.9, 6.9], [-5.7, -3.9, 13.9, 18.9], [117, 127.4, 3.2, 5], [141.4, 151.8, 3.2, 5], [117, 134.9, 42.8, 44.6], [148.9, 166.8, 42.8, 44.6], [169.7, 171.5, 22.9, 27.9], [169.7, 171.5, 34.9, 39.9]].flatMap(([a, b, c, d]) => box(...TWINS, a, b, c, d, 0.45)),
  -424.0, 3896.3, 2.67, 3.3, 1.2, 0.4, -429.5, 3893.2, 2.57, 3.0, 1.2, 0.4, -434.0, 3889.9, 2.43, 2.7, 1.2, 0.4, -437.7, 3886.6, 2.43, 2.3, 1.2, 0.4,
  -440.9, 3883.8, 2.40, 2.0, 1.2, 0.4, -448.2, 3875.9, 2.28, 1.6, 1.2, 0.4, -450.2, 3873.4, 2.27, 1.6, 1.2, 0.4, -452.2, 3871.0, 2.20, 1.6, 1.2, 0.4,
  -454.0, 3868.3, 2.15, 1.6, 1.2, 0.4, -455.8, 3865.6, 2.13, 1.7, 1.2, 0.4, -419.3, 3837.7, -0.84, 1.6, 1.2, 0.4, -417.2, 3840.0, -0.85, 1.5, 1.2, 0.4,
  -415.2, 3842.3, -0.86, 1.5, 1.2, 0.4, -413.3, 3844.6, -0.88, 1.5, 1.2, 0.4, -411.5, 3847.0, -1.01, 1.5, 1.2, 0.4, -406.3, 3855.6, -1.04, 1.9, 1.2, 0.4,
  -404.4, 3859.1, -1.09, 2.1, 1.2, 0.4, -402.3, 3863.2, -1.11, 2.5, 1.2, 0.4, -399.8, 3868.3, -1.12, 3.1, 1.2, 0.4, -397.6, 3874.3, -1.31, 3.3, 1.2, 0.4,
  // church: the steps (they cannot be climbed) with their side walls, the rolls beside the porch
  ...box(...PORCH, -1.4, 20.6, 0, 13, 4.2),
  // bellTower: two slabs with their lean-tos, the way between them free; the kerbs of its beds
  ...box(...BELLS, 2.45, 5.65, -4.05, 2.75, 32),
  ...box(...BELLS, -5.65, -2.45, -2.75, 2.75, 32),
  ...box(...BELLS, 7.6, 13.4, -7.6, -0.6, 0.45),
  ...box(...BELLS, -11.8, -7.2, 4, 10.2, 0.45),
  // the exchange's garden: beds, the bronze, walls with their hedges, fences, booth, the board, the tall sign
  ...[[-16, 3, 5, 24, 0.5], [-16, 3, 27, 41, 0.5], [51, 69, 5, 24, 0.5], [51, 69, 27, 41, 0.5], [34.1, 37.9, 20.5, 23.5, 3.5], [32, 44, 45.7, 49.6, 2.2], [7, 19, 45.7, 49.6, 2.2], [-16, 6, 46.9, 47.1, 1.75], [45, 69, 46.9, 47.1, 1.75], [16.6, 19, 42.6, 45, 2.8], [11.5, 14.5, 41.5, 41.7, 2.5], [54.4, 57.6, 43.6, 46.8, 11]].flatMap(([a, b, c, d, h]) => box(...EXCH, a, b, c, d, h)),
  // the towers by the station: their beds
  ...[[3, 17], [41.5, 55.5]].flatMap(([a, b]) => box(...FUND, a, b, 4.6, 8, 0.45)), ...[1, 7.4, 13.8, 32, 38.4, 44.6].flatMap((u) => box(...POST, u, u + 4, -14, -10.6, 0.4)), ...[[3, 23], [45, 65]].flatMap(([a, b]) => box(...TEACH, a, b, 7.4, 11, 0.5)),
  // the woven towers' garden: pond and beds
  ...[[18.6, 28.6, -4.8, 1.6, 0.34], [9.8, 18.2, 3.8, 9.4, 0.46], [25.2, 33.8, 6.8, 12, 0.46], [31.3, 35.9, -6.2, 1, 0.46], [13.4, 17.8, -9, -5, 0.46], [-1.2, 4, 4, 11.2, 0.46]].flatMap(([a, b, c, d, h]) => box(...WOVEN, a, b, c, d, h)),
  // the broadcaster: the terrace and its steps (they cannot be climbed), the posts of the porch, pond and beds of the square
  ...box(...TV, 2, 47, 0, 15, 2.4), ...box(...TV, 77, 124.3, 0, 15, 2.4), ...box(...TV, 47, 77, 0, 14.8, 2.4), ...[21, 37].flatMap((u) => [11, 20].flatMap((v) => box(...TVN, u - 0.4, u + 0.4, v - 0.4, v + 0.4, 4.6))), ...box(...TVS, 23.4, 32.6, -22.6, -13.4, 0.42), ...[[3, 15], [42, 56]].flatMap(([a, b]) => box(...TVS, a, b, -36.5, -33, 0.5)),
  // the state bank: rows of pines, the four discs; the drum and the bed of the two by the stream
  ...[[3.4, 28.4, 7, 11.5], [38.4, 60.4, 6, 10.5], [64.4, 90.4, 6, 10.5], [94.4, 120.4, 6, 10.5]].flatMap(([a, b, c, d]) => box(...BANK, a, b, c, d, 0.35)), ...[0, 1, 2, 3].flatMap((i) => box(...BANK, -9.4 - i * 0.2, -8.2 - i * 0.2, -32.2 + i * 6.2, -27.8 + i * 6.2, 4.4)),
  ...box(...PHONE, 4, 20, -52.6, -48.6, 0.45), -588.5, 3991, 0, 3.6, 4, 0.45,
];
