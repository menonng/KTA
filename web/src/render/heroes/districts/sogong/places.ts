// 환구단·소공동: where its hand-built places stand (docs/districts/sogong.md: photographs and measures).
import { boxAt, type HeroPlace } from '../../places';
import { ANNEXE_ON, ANNEX_ON, BANK, BANK_ON, BEHIND_ON, BRONZE_ON, CORNER_ON, CURVE_ON, FRONT, GATE_ON, GRAIN_ON, HERITAGE_ON, HOTEL_ON, HQ_ON, KAL2_ON, KAL_ON, LATTE_ON, LUXE_ON, MAIN_ON, MID, OFFICE_ON, PARK_ON, PLAZA_ON, POST_ON, RAILS, RESIDENT_ON, ROUND_ON, RO_ON, SHRINE_ON, SLAB_ON, STORE_ON, YOUNG_ON } from './pavements';

export const HEROES: HeroPlace[] = [
  { id: 'sogong_shrine', at: [MID], on: SHRINE_ON, show: 700 },
  // (the map has no outline for the gate of three arches, one each for two things that are no longer there)
  { id: 'sogong_court', at: [[4802.5, -831], [4769.7, -822.2], [4782.8, -886.6]], on: SHRINE_ON },
  // (the second: a gatehouse the map has where there are only bushes)
  { id: 'sogong_gate', at: [[4724.5, -861.4], [4739.2, -839.3]], on: GATE_ON },
  // (tower; the map's outline of its garden, 13.8 m high; the two small parts)
  { id: 'sogong_eastin', at: [[4812, -789]], on: HOTEL_ON, show: 1200 },
  { id: 'sogong_eastin_low', at: [[4797, -766], [4774, -792.5], [4777.5, -796], [4829, -758.5], [4846, -786]], on: HOTEL_ON },
  { id: 'sogong_gwangjang', at: [[4643, -814]], on: PLAZA_ON, show: 1500 },
  { id: 'sogong_corner', at: [[4685, -763]], on: CORNER_ON, show: 1200 },
  { id: 'sogong_slab', at: [[4718, -834]], on: SLAB_ON, show: 1000 },
  { id: 'sogong_round', at: [[4722, -712], [4738, -716], [4700.2, -710.2]], on: ROUND_ON, show: 1000 },
  { id: 'sogong_bronze', at: [[4853, -670]], on: BRONZE_ON, show: 1000 },
  { id: 'sogong_behind', at: [[4742, -893]], on: BEHIND_ON, show: 1000 },
  // (no outline of the map's: a landmark stood there)
  { id: 'sogong_bank', at: [[4856.4, -519.4]], on: BANK_ON, show: 1200 },
  { id: 'sogong_banktop', at: [[4857, -518.6]], on: BANK_ON, show: 1200 },
  { id: 'sogong_bankfront', at: [[4870.2, -500.9]], on: BANK_ON },
  { id: 'sogong_bankhq', at: [[4790, -580]], on: HQ_ON, show: 1500 },
  // (built in 2023: not on the map)
  { id: 'sogong_bankannex', at: [[4740, -553]], on: ANNEX_ON, show: 1500 },
  // (the map has one outline for both towers, the hall and the store)
  { id: 'sogong_lattehotel', at: [[4864, -885]], on: LATTE_ON, show: 1500 },
  { id: 'sogong_lattestore', at: [[4966, -884]], on: STORE_ON, show: 1500 },
  { id: 'sogong_storefront', at: [[4978, -921]], on: STORE_ON },
  { id: 'sogong_latteoffice', at: [[4965, -822]], on: OFFICE_ON, show: 1500 },
  { id: 'sogong_luxe', at: [[4958, -766]], on: LUXE_ON, show: 1500 },
  { id: 'sogong_young', at: [[4948, -690]], on: YOUNG_ON, show: 1200 },
  { id: 'sogong_resident', at: [[4760, -922]], on: RESIDENT_ON, show: 1500 },
  { id: 'sogong_kal', at: [[4934, -636]], on: KAL_ON, show: 1500 },
  { id: 'sogong_kalwest', at: [[4893, -648]], on: KAL2_ON, show: 1200 },
  { id: 'sogong_carpark', at: [[4907.5, -610]], on: PARK_ON },
  { id: 'sogong_main', at: [[4914, -404]], on: MAIN_ON, show: 1000 },
  { id: 'sogong_annexe', at: [[4880, -336]], on: ANNEXE_ON, show: 1500 },
  { id: 'sogong_heritage', at: [[4855, -415]], on: HERITAGE_ON, show: 1000 },
  { id: 'sogong_row', at: [[4828, -718], [4815, -720]], on: RO_ON },
  { id: 'sogong_shaft', at: [[4847, -717]], on: RO_ON, show: 1000 },
  { id: 'sogong_scales', at: [[4879, -716]], on: RO_ON, show: 1000 },
  // (section 8: 중앙우체국, the bank's old house at the crossing)
  { id: 'sogong_post', at: [[5003, -478]], on: POST_ON, show: 1500 },
  { id: 'sogong_curve', at: [[4904, -575]], on: CURVE_ON, show: 1200 },
  { id: 'sogong_grain', at: [[5070, -322]], on: GRAIN_ON, show: 1600 },
  { id: 'sogong_studio', at: [[4816, -696], [4802.5, -704.5], [4802, -713]], on: RO_ON },
];
/** What of them stands outside the map's outlines at street level (../../places.ts boxAt). */
export const OUTSIDE: number[] = [
  // post: its two beds of pines, two trees in boxes, the red box; grain: the zinc porch's walls, its bed, the strip of pines along 퇴계로
  ...[[3, 12, 6, 10.4, 1], [63, 74, 3, 7, 1], [16.1, 17.9, 8.6, 10.4, 1], [55.1, 56.9, 8.9, 10.7, 1], [23.7, 24.3, 8.3, 8.9, 1.4]].flatMap(([a, b, c, d, h]) => boxAt([4984, -517], [4984, -437], a, b, c, d, h)),
  ...[[-6.3, -5.9, -7, -1, 3.5], [-2.6, -2.2, -7, -1, 3.5], [-9.6, -7, -12, -2, 1], [-2.6, 41.6, 6.4, 7.7, 0.9]].flatMap(([a, b, c, d, h]) => boxAt([5093.2, -342.1], [5045.8, -338], a, b, c, d, h)),
  // the terrace of 황궁우 (over the map's own eight sides), its four stairs
  ...[0, 1].flatMap((i) => [...MID, (i * Math.PI) / 4 + Math.atan2(FRONT[0], FRONT[1]), 10.1, 4.5, 1.34]), ...[0, 1].flatMap((i) => [...MID, (i * Math.PI) / 4 + Math.atan2(FRONT[0], FRONT[1]), 4.5, 10.1, 1.34]),
  ...[[0, 11], [0, -11], [11, 0], [-11, 0]].flatMap(([a, b]) => at(a, b, a ? 1.1 : 1.5, a ? 1.5 : 1.1, 0.6)),
  // the gate of three arches: its four piers (one walks through between them), its floor and landing, the walls on both sides
  ...[[-3.58, 0.28], [-1.27, 0.28], [1.27, 0.28], [3.58, 0.28]].flatMap(([a, w]) => at(a, 31.8, w, 0.95, 4)), ...at(0, 31.8, 3.8, 1.6, 0.5), ...at(0, 34.3, 3.9, 1.5, 0.45), ...at(8.75, 31.9, 4.85, 0.3, 1.6), ...at(-12.25, 31.9, 8.35, 0.3, 1.6),
  // the low rails round the court
  ...RAILS.flatMap((l) => l.slice(1).flatMap((b, i) => boxAt(l[i], b, 0, Math.hypot(b[0] - l[i][0], b[1] - l[i][1]), -0.12, 0.12, 0.8))),
  // the plot of the three drums and the drums, the hearth of brick
  ...[[0, 0, 7.4, 4.6, 0.45], [0, 0, 4.2, 0.7, 2.6]].flatMap(([u, v, a, b, h]) => [4756.9 - 0.24 * u + 0.971 * v, -827.3 + 0.971 * u + 0.24 * v, Math.atan2(-0.971, -0.24), a, b, h]), 4808.9, -862.9, Math.atan2(0.9075, -0.42), 0.95, 0.66, 2.6,
  // the main gate: posts, end walls, platform; the walls beside it; the beds of the square
  ...[-5.4, -1.85, 1.85, 5.4].flatMap((u) => [2.15, 0, -2.15].flatMap((v) => gate(u, v, 0.18, 0.18, 4))), ...gate(5.4, 0, 0.15, 2.15, 4), ...gate(-5.4, 0, 0.15, 2.15, 4), ...gate(0, 0.1, 6.3, 3.1, 0.45), ...gate(7.7, 0.2, 2.1, 0.26, 2), ...gate(-7.8, 0.2, 2.2, 0.26, 2), ...gate(9.8, -3.7, 0.26, 3.9, 2),
  ...gate(6.3, 8, 2.9, 1.4, 0.4), ...gate(-7.3, 9.9, 1.9, 1.5, 0.4), ...gate(8.15, 4.05, 1.45, 1.5, 0.6), ...gate(-8.1, 4.8, 1.5, 2.45, 0.6),
  // the big hotel's tubs along its drive, those before the brown offices
  ...Array.from({ length: 9 }, (_, i) => boxAt([4670, -830.6], [4618, -831.6], 3 + i * 5.2, 5.4 + i * 5.2, -0.4, 0.3, 0.6)).flat(), ...[[4, 11], [15, 22], [30, 38]].flatMap(([a, b]) => boxAt([4828.6, -681.2], [4854.6, -645.6], a, b, 1.4, 2.3, 0.7)),
  // the hotel: the posts of the roof over its drive, its staffs
  // the old bank house (no outline of the map's): wings and hall, towers, lodge, porch, beds, the curved walls, posts with chains; its dark neighbour
  ...[[-26, -14.2, -41.8, 7.5, 14], [14.3, 25.8, -41.8, 7.5, 14], [-14.2, 14.3, -33, 0.3, 14], [25, 31.9, -40.9, -32.9, 15], [-45.5, -25.6, -48.9, -31.2, 12], [-4.65, 4.65, 0.3, 6.9, 1.1], [-3.4, 3.4, 6.9, 9.4, 0.5], [5, 13.9, 0.3, 5, 1], [-13.9, -5, 0.3, 5, 1], [25, 32, -2.9, 4.1, 16], [-32.1, -25.1, -2.9, 4.1, 16], [9.5, 13.9, 5, 6.3, 1], [-13.9, -9.5, 5, 6.3, 1]].flatMap(([a, b, c, d, h]) => bank([a, 0], [b, 0], c, d, h)),
  ...[1, -1].flatMap((s) => [[[4.9, 9.4], [9.2, 9]], [[9.2, 9], [13.5, 10.8]], [[14.6, 11.3], [20, 11.4]], [[20, 11.4], [25.3, 10.5]], [[25.3, 10.5], [30.2, 8.3]], [[30.2, 8.3], [33.6, 4.2]]].flatMap(([a, b]) => bank([s * a[0], a[1]], [s * b[0], b[1]], -0.2, 0.2, 0.6))), ...boxAt([4747.4, -526], [4747.4, -580], 0, 54, -15.4, 0, 65),
  // the beds along the hotel's blank wall
  ...boxAt([4850.8, -942], [4794.2, -942], 2, 54.6, 0, 2.5, 0.9),
  // the store's mound and its pines; the beds before the office tower's store and the air company
  4978, -921, 0, 9, 5.2, 0.8, ...[[4963, -917], [4991, -915], [4994, -924], [4956, -924]].flatMap(([x, z]) => [x, z, 0, 1.4, 1.4, 0.7]), ...[[3, 15], [20, 31], [35, 44]].flatMap(([a, b]) => boxAt([5003, -835.5], [4991.1, -790.4], 46.6 - b, 46.6 - a, -8, -6.4, 0.5)), ...[[3, 15], [39.5, 44]].flatMap(([a, b]) => boxAt([4945.4, -612.1], [4960.2, -654.3], a, b, 5.6, 6.9, 0.5)),
  4769.06, -786.77, 0.1, 0.42, 0.42, 4, 4768.43, -792.73, 0.1, 0.42, 0.42, 4, 4767.8, -798.7, 0.1, 0.42, 0.42, 4, ...[0, 1, 2].flatMap((i) => [4774.6 + i * 0.5, -782.2 + i * 2.2, 0, 0.1, 0.1, 8]),
];
/** A box in the court's own frame (court.ts): `a` east of the hall's middle, `b` towards the gate. */
function at(a: number, b: number, ha: number, hb: number, h: number) { return [MID[0] + a * FRONT[1] + b * FRONT[0], MID[1] - a * FRONT[0] + b * FRONT[1], Math.atan2(FRONT[0], FRONT[1]), ha, hb, h]; }
/** A box in the main gate's (gate.ts): `u` along it to the south, `v` out to the square. */
function gate(u: number, v: number, hu: number, hv: number, h: number) { return [4724.3 - 0.379 * u - 0.925 * v, -861.3 + 0.925 * u - 0.379 * v, Math.atan2(-0.925, -0.379), hu, hv, h]; }
/** A box in the old bank's frame (bank.ts): on the line a to b (`u` along its front, `v` out to the square), from c to d out of it. */
function bank(a: number[], b: number[], c: number, d: number, h: number) { const P = (u: number, v: number): [number, number] => [BANK[0] + 0.8012 * u + 0.5983 * v, BANK[1] - 0.5983 * u + 0.8012 * v], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return boxAt(P(a[0], a[1]), P(b[0], b[1]), 0, l, c, d, h); }
