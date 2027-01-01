// 여의도: where its hand-built buildings stand (docs/districts/yeouido.md: photographs and measures).
import type { HeroPlace } from '../../places';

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
  { id: 'yeouido_store', at: [[256, 3464], [233.4, 3432.5], [278.6, 3494.2]], on: [180, 3480], show: 3000 },
  { id: 'yeouido_redhotel', at: [[317.6, 3547.2]], on: [345, 3575], show: 4000 },
  { id: 'yeouido_twin_w', at: [[264.8, 3278.9]], on: [250, 3240], show: 5000 },
  { id: 'yeouido_twin_e', at: [[392, 3206.1]], on: [372, 3170], show: 5000 },
  { id: 'yeouido_twin_hall', at: [[325, 3238]], on: [308, 3200] },
  { id: 'yeouido_church', at: [[-200.5, 2910.3], [-182.3, 2947.3]], on: [-262, 2885], show: 2500 },
  { id: 'yeouido_belltower', at: [[-280, 2851.8], [-274.6, 2854.3]], on: [-262, 2862], show: 2500 },
];
type P2 = [number, number];
/** A box in the frame of a building (u from a towards b, v to the right of it). */
function box(a: P2, b: P2, u0: number, u1: number, v0: number, v1: number, h: number) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], u = (u0 + u1) / 2, v = (v0 + v1) / 2;
  return [a[0] + t[0] * u - t[1] * v, a[1] + t[1] * u + t[0] * v, Math.atan2(-t[1], t[0]), (u1 - u0) / 2, (v1 - v0) / 2, h];
}
const GOLD: [P2, P2] = [[1216.55, 4144.05], [1288.8, 4237.4]], STORE: [P2, P2] = [[187.65, 3459.25], [262, 3400.5]], HOTEL: [P2, P2] = [[286.5, 3546.65], [336.65, 3508.7]];
const TWINS: [P2, P2] = [[258.35, 3288.4], [303, 3253.6]], PORCH: [P2, P2] = [[-236.35, 2884.85], [-242.85, 2903]], BELLS: [P2, P2] = [[-277.6, 2853.1], [-276.664, 2853.45]];
/** What of them stands outside the map's outlines at street level (../../places.ts boxAt). */
export const OUTSIDE: number[] = [
  // golden: its foot spreads 8 m beyond the outline on both broad sides
  ...box(...GOLD, 61.5, 69.6, -95.6, -41, 30),
  ...box(...GOLD, 28.4, 36.5, -95.6, -41, 30),
  // and its beds, the posts and the pierced screen of both canopies
  ...([[70.9, 74, 1], [24, 27.1, -1]] as const).flatMap(([a, b, s]) => [[0.6, 11.7], [44.9, 54]].flatMap(([e, h]) => (s > 0 ? box(...GOLD, a, b, -41 - h, -41 - e, 0.45) : box(...GOLD, a, b, -95.6 + e, -95.6 + h, 0.45)))),
  ...[...box(...GOLD, 71.9, 75.3, -76.7, -76.5, 4), ...box(...GOLD, 22.7, 26.1, -60.1, -59.9, 4)],
  ...([[75.7, -59.6], [75.7, -77], [22.3, -77], [22.3, -59.6]] as P2[]).flatMap(([u, v]) => box(...GOLD, u - 0.17, u + 0.17, v - 0.17, v + 0.17, 4)),
  // store: the hall between the map's two halves, the arms its ropes pull on, the posts of the yellow roof
  ...box(...STORE, 1, 108.4, 40, 66, 39),
  ...[2, 38, 73, 108].flatMap((v) => [...box(...STORE, -3.4, 1, v - 1.6, v + 1.6, 7), ...box(...STORE, 108.4, 112.8, v - 1.6, v + 1.6, 7)]),
  ...[49, 59].flatMap((u) => box(...STORE, u - 0.5, u + 0.5, -22.5, -21.5, 3.4)),
  // redHotel: the ends of its white slabs and the south-east corner
  ...box(...HOTEL, -10.6, -4.2, 8, 18.5, 40),
  ...box(...HOTEL, 38, 53.5, 24, 33.8, 40),
  // twins: the garden walls before the glass hall
  ...box(...TWINS, 56, 73.4, -15.3, -14.5, 2.7),
  ...box(...TWINS, 92.6, 110, -15.3, -14.5, 2.7),
  // church: the steps (they cannot be climbed) with their side walls, the rolls beside the porch
  ...box(...PORCH, -1.4, 20.6, 0, 13, 4.2),
  // bellTower: two slabs with their lean-tos, the way between them free; the kerbs of its beds
  ...box(...BELLS, 2.45, 5.65, -4.05, 2.75, 32),
  ...box(...BELLS, -5.65, -2.45, -2.75, 2.75, 32),
  ...box(...BELLS, 7.6, 13.4, -7.6, -0.6, 0.45),
  ...box(...BELLS, -11.8, -7.2, 4, 10.2, 0.45),
];
