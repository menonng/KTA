// 환구단·소공동: where its hand-built places stand (docs/districts/sogong.md: photographs and measures).
import { boxAt, type HeroPlace } from '../../places';
import { BEHIND_ON, BRONZE_ON, CORNER_ON, FRONT, GATE_ON, HOTEL_ON, MID, PLAZA_ON, RAILS, ROUND_ON, SHRINE_ON, SLAB_ON } from './pavements';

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
];
/** What of them stands outside the map's outlines at street level (../../places.ts boxAt). */
export const OUTSIDE: number[] = [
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
  4769.06, -786.77, 0.1, 0.42, 0.42, 4, 4768.43, -792.73, 0.1, 0.42, 0.42, 4, 4767.8, -798.7, 0.1, 0.42, 0.42, 4, ...[0, 1, 2].flatMap((i) => [4774.6 + i * 0.5, -782.2 + i * 2.2, 0, 0.1, 0.1, 8]),
];
/** A box in the court's own frame (court.ts): `a` east of the hall's middle, `b` towards the gate. */
function at(a: number, b: number, ha: number, hb: number, h: number) { return [MID[0] + a * FRONT[1] + b * FRONT[0], MID[1] - a * FRONT[0] + b * FRONT[1], Math.atan2(FRONT[0], FRONT[1]), ha, hb, h]; }
/** A box in the main gate's (gate.ts): `u` along it to the south, `v` out to the square. */
function gate(u: number, v: number, hu: number, hv: number, h: number) { return [4724.3 - 0.379 * u - 0.925 * v, -861.3 + 0.925 * u - 0.379 * v, Math.atan2(-0.925, -0.379), hu, hv, h]; }
