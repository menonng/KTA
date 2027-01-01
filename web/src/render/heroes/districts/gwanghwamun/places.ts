// 광화문·세종대로·서촌·북촌: where its hand-built buildings stand (docs/districts/gwanghwamun.md: photographs and measures).
import { boxAt, type HeroPlace } from '../../places';

export const HEROES: HeroPlace[] = [
  { id: 'gwanghwamun_gov', at: [[4383, -1950]], on: [4404, -1950], show: 1600 },
  { id: 'gwanghwamun_gov2', at: [[4369, -1796]], on: [4396, -1796], show: 1600 },
  { id: 'gwanghwamun_museum', at: [[4617, -1840]], on: [4601, -1840] },
  { id: 'gwanghwamun_mission', at: [[4619, -1759]], on: [4603, -1759] },
  { id: 'gwanghwamun_phoneW', at: [[4621.5, -1644]], on: [4599, -1644], show: 1600 },
  { id: 'gwanghwamun_phoneE', at: [[4711, -1626]], on: [4688, -1606], show: 1600 },
  { id: 'gwanghwamun_press', at: [[4606, -1392]], on: [4592, -1390] },
  { id: 'gwanghwamun_post', at: [[4643, -1388]], on: [4643, -1412] },
  { id: 'gwanghwamun_media', at: [[4630, -1357]], on: [4630, -1343], show: 1600 },
  { id: 'gwanghwamun_duty', at: [[4470, -1359]], on: [4489, -1359], show: 1600 },
  { id: 'gwanghwamun_insurer', at: [[4474, -1512]], on: [4495, -1512], show: 1600 },
  { id: 'gwanghwamun_corner', at: [[4487, -1473]], on: [4495, -1473] },
  // (seven scraps of vanished houses, all marked 101 m)
  { id: 'gwanghwamun_hotel', at: [[4405.7, -1500.6], [4409.2, -1494.7], [4397.5, -1491], [4428.5, -1472], [4391, -1457], [4384, -1466], [4383, -1456.5]], on: [4415, -1450], show: 1600 },
  { id: 'gwanghwamun_stacks', at: [[4717, -1490], [4715, -1543]], on: [4695, -1500], show: 1600 },
];
/** What of them stands outside the map's outlines at street level (../../places.ts boxAt). */
export const OUTSIDE: number[] = [
  // gov: the posts of the porch, the beds of hedge on both sides of it, the bollards, the two flagpoles
  ...[33.75, 38.85, 44.25, 49.35].flatMap((u) => boxAt([4399.25, -1900.2], [4396.6, -2001], u, u + 0.7, 3.5, 4.2, 5)),
  ...boxAt([4399.25, -1900.2], [4396.6, -2001], 0.5, 31.7, 1.6, 2.9, 1),
  ...boxAt([4399.25, -1900.2], [4396.6, -2001], 53.8, 100.3, 1.6, 2.9, 1),
  ...[38.5, 53].flatMap((u) => boxAt([4399.25, -1900.2], [4396.6, -2001], u - 0.1, u + 0.1, 5.5, 5.7, 20)),
  // museum: the bed before its posters, the benches, the white posts, the pole
  ...boxAt([4604.65, -1870.35], [4606.05, -1810.35], 13.8, 24.5, 0.1, 1.2, 1),
  ...boxAt([4604.65, -1870.35], [4606.05, -1810.35], 29.75, 30.05, 5.35, 5.65, 4),
  // mission: its wall of blocks, the gate, the booth, the posts of the roof over them
  ...boxAt([4606.65, -1788.4], [4608.05, -1728.8], -0.8, 36.2, 4.85, 5.2, 4),
  ...boxAt([4606.65, -1788.4], [4608.05, -1728.8], 36.2, 47, 2.9, 5.3, 3.2),
  ...boxAt([4606.65, -1788.4], [4608.05, -1728.8], 47, 60.4, 4.85, 5.2, 4),
  ...boxAt([4606.65, -1788.4], [4608.05, -1728.8], -0.8, -0.45, 0, 5.2, 4),
  ...boxAt([4606.65, -1788.4], [4608.05, -1728.8], 60.05, 60.4, 0, 5.2, 4),
  ...[35.7, 46.6, 59.5].flatMap((u) => boxAt([4606.65, -1788.4], [4608.05, -1728.8], u - 0.14, u + 0.14, 6.46, 6.74, 6.6)),
  // phoneW: the plinth, which stands a metre out of the old wall, and its beds
  ...boxAt([4602.45, -1687.2], [4603.65, -1600.6], 0, 86.6, -0.6, 0.6, 5),
  ...boxAt([4602.45, -1687.2], [4603.65, -1600.6], 48.2, 55.5, 2.2, 3.2, 1),
  ...boxAt([4602.45, -1687.2], [4603.65, -1600.6], 60.8, 73.3, 2.2, 3.2, 1),
  // gov2: the two posts of the porch on the square
  ...boxAt([4389.5, -1816.95], [4391, -1775.15], 13, 13.8, 3.4, 4.2, 4.9),
  ...boxAt([4389.5, -1816.95], [4391, -1775.15], 28, 28.8, 3.4, 4.2, 4.9),
  // duty: the white tubs, the troughs and the bunches of lamps before its steps, the bed and the porch to the south, the navy column
  ...[3, 8, 13, 17.5, 22.5, 30, 35, 40].flatMap((u, i) => boxAt([4486, -1336.9], [4485, -1381.2], u - 0.55, u + 0.55, 4.65 + (i % 2) * 0.3, 5.75 + (i % 2) * 0.3, 1.2)),
  ...[[15.2, 17], [20, 21.8], [32, 33.8]].flatMap(([u, v]) => boxAt([4486, -1336.9], [4485, -1381.2], u, v, 3.9, 4.5, 1)),
  ...[12, 26].flatMap((u) => boxAt([4486, -1336.9], [4485, -1381.2], u - 0.45, u + 0.45, 2.95, 3.85, 3)),
  ...boxAt([4457.8, -1333.2], [4483, -1333.9], 2.6, 13.2, 0.9, 1.9, 1),
  ...[14.4, 20.1].flatMap((u) => boxAt([4457.8, -1333.2], [4483, -1333.9], u - 0.1, u + 0.1, 2.8, 3, 3.3)),
  ...boxAt([4457.8, -1333.2], [4483, -1333.9], -3.7, -1.1, 3.7, 4.8, 9),
  // insurer: the beds before its piers, the posts of the low roof to the north
  ...[[1.5, 9], [25.5, 33.8]].flatMap(([u, v]) => boxAt([4491.55, -1494.45], [4490.1, -1530.25], u, v, 2.2, 3.3, 1)),
  ...boxAt([4490.1, -1530.25], [4450.95, -1528.9], 21, 28, 2, 3.1, 1),
  ...[5.5, 15.5].flatMap((u) => boxAt([4490.1, -1530.25], [4450.95, -1528.9], u - 0.1, u + 0.1, 3, 3.2, 4.3)),
  // stacks: the granite walls with green behind them along the lane (the wall runs from the north)
  ...[[3, 14], [17, 30], [58, 69], [73, 88]].flatMap(([u, v]) => boxAt([4699.1, -1567.5], [4699.1, -1463.8], u, v, 2.3, 4.1, 0.9)),
  // media: the low walls of its terrace
  ...[[4, 9.8], [17, 36]].flatMap(([u, v]) => boxAt([4613.8, -1349.05], [4658.2, -1344.6], u, v, 3.2, 3.45, 1.2)),
  // phoneE: the bowls, the boxes of evergreens and the boulders of its garden (the wall runs from the north)
  ...[[3.2, 1.6, 1.3], [6.6, 3.4, 1.05], [9.6, 1.4, 1.2], [33.6, 2, 1.25], [37, 3.6, 1], [45.5, 2.4, 1.3]].flatMap(([u, d, q]) => boxAt([4691.95, -1650.6], [4692.65, -1600], u - q * 0.8, u + q * 0.8, d - q * 0.8, d + q * 0.8, 1.1)),
  ...[11.6, 14, 40, 42.4].flatMap((u) => boxAt([4691.95, -1650.6], [4692.65, -1600], u, u + 2, 4.6, 5.26, 1.4)),
  // hotel: all of it (the map has seven scraps of old houses here)
  ...boxAt([4395.6, -1453.9], [4433.8, -1453.9], 2.2, 36, -11.9, -2.2, 24),
  ...boxAt([4395.6, -1453.9], [4433.8, -1453.9], 0, 38.2, -46.1, -11.9, 24),
  ...[[13.2, 1.6], [13.2, 5.2], [26.6, 1.6], [26.6, 5.2]].flatMap(([u, d]) => boxAt([4395.6, -1453.9], [4433.8, -1453.9], u - 0.2, u + 0.2, d - 0.2, d + 0.2, 4.9)),
];
