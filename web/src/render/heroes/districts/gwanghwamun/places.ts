// 광화문·세종대로·서촌·북촌: where its hand-built buildings stand (docs/districts/gwanghwamun.md: photographs and measures).
import { boxAt, type HeroPlace } from '../../places';
import { ANNEX_ON, BRIDGE_ON, CHURCH_ON, CONCORD_ON, COURT_ON, DORY_ON, GATE_ON, HAMMER_ON, HISTORY_ON, POINT_ON, WALL_ON } from './pavements';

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
  // round the foreign ministry: over 새문안로5길 and 사직로8길 from it, and its own court
  { id: 'gwanghwamun_doryeom', at: [[4299.5, -1810.2]], on: DORY_ON, show: 1600 },
  // (five scraps of houses that went for it; its own middle is in none of them)
  { id: 'gwanghwamun_point', at: [[4310, -1742], [4321.5, -1762], [4324.8, -1752], [4321.5, -1736], [4323, -1716], [4322, -1703]], on: POINT_ON, show: 1600 },
  { id: 'gwanghwamun_church', at: [[4268, -1825]], on: CHURCH_ON, show: 1600 },
  { id: 'gwanghwamun_annex', at: [[4365, -1833]], on: ANNEX_ON, show: 1000 },
  { id: 'gwanghwamun_bridge', at: [[4393, -1872]], on: BRIDGE_ON, show: 1000 },
  { id: 'gwanghwamun_court', at: [[4410, -1800], [4361.5, -1760], [4396, -1758]], on: COURT_ON },
  { id: 'gwanghwamun_wall', at: [[4480, -1915]], on: WALL_ON },
  // 신문로 (section 9): the insurer's tower and its square, the glass one, the museum of the city and its court
  { id: 'gwanghwamun_hammer', at: [[4115, -1368]], on: HAMMER_ON, show: 1800 },
  { id: 'gwanghwamun_hammeryard', at: [[4106, -1394]], on: HAMMER_ON, show: 900 },
  { id: 'gwanghwamun_concord', at: [[4203, -1380]], on: CONCORD_ON, show: 1800 },
  { id: 'gwanghwamun_history', at: [[3980, -1460]], on: HISTORY_ON, show: 1000 },
  { id: 'gwanghwamun_heunghwa', at: [[3896, -1352]], on: GATE_ON, show: 800 },
  { id: 'gwanghwamun_historycourt', at: [[4022, -1450]], on: HISTORY_ON },
];
/** The wall round the annex's corner, from 사직로8길 down 새문안로5길. */
const RAIL: [number, number][] = [[4358, -1850.1], [4346.5, -1849.6], [4343.5, -1848.6], [4341.8, -1846.6], [4341.3, -1844], [4343, -1808], [4344.6, -1773]];
/** What of them stands outside the map's outlines at street level (../../places.ts boxAt). */
export const OUTSIDE: number[] = [
  // heunghwa: the closed side bays and the end walls (x, z, turn 0.608); one walks through the middle
  ...[[-4.7, 0, 2.2, 0.2], [4.7, 0, 2.2, 0.2], [-6.9, 0, 0.3, 3.3], [6.9, 0, 0.3, 3.3], [-2.5, 3.1, 0.35, 0.35], [2.5, 3.1, 0.35, 0.35], [-2.5, -3.1, 0.35, 0.35], [2.5, -3.1, 0.35, 0.35]].flatMap(([a, b, c, d]) => [3895 + a * 0.8208 + b * 0.5712, -1351.9 - a * 0.5712 + b * 0.8208, 0.608, c, d, 6]),
  // hammer's square: the tall figure's boots, the glass pyramid, three beds, the cinema's drum, trees in boxes
  ...[[-6, -1.4, 4, 6.6, 20], [8.4, 14.1, 1.1, 5.7, 0.9], [15.4, 25.6, 0.8, 4.6, 1.2], [46, 51, 1, 5.4, 1.2], [55.2, 62.2, 4, 10, 1.2], [56.1, 61.3, -1.2, 4, 7], [-7.9, -5.7, 12.7, 14.5, 1], [12.9, 15.1, 12.5, 14.3, 1], [25.9, 28.1, 12.1, 13.9, 1], [42.9, 45.1, 10.9, 12.7, 1]].flatMap(([a, b, c, d, h]) => boxAt([4129.8, -1394.3], [4083.4, -1372.6], a, b, c, d, h)),
  // concord: the louvred stair, the glass porch, the long hedges, the name stone
  ...[[-13.5, -3.5, -11.6, -3, 21], [46, 54.5, 0.4, 4, 12], [-3.5, 11.5, 18.4, 20, 1], [45.5, 56.5, 18.4, 20, 1], [53, 54.6, 6.5, 7, 6.4]].flatMap(([a, b, c, d, h]) => boxAt([4232.1, -1394.4], [4174.6, -1394.1], a, b, c, d, h)),
  // the museum's court: the clock pillar's bed, the tram, the bridge's rails, the pagoda, steles and stones, the lantern
  ...[[25.5, 36.5, -32, -24, 1.2], [59, 63.4, -35, -22, 3.5], [8.4, 9, -33, -15, 1.8], [13, 13.6, -33, -15, 1.8], [-9.4, -4.6, -12.4, -7.6, 3], [53, 63.4, -4.2, -2.6, 2.8], [18, 25.6, -10, -7.2, 1], [57.2, 58.8, -11.8, -10.2, 3], [65, 67, -15, -13, 0.8]].flatMap(([a, b, c, d, h]) => boxAt([4003.2, -1478], [4003.2, -1408], a, b, c, d, h)),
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
  // gov2: the four posts of its roof over the drive
  ...[12.9, 28.9].flatMap((u) => [3.8, 14.7].flatMap((d) => boxAt([4391, -1775.15], [4389.5, -1816.95], u - 0.35, u + 0.35, d - 0.35, d + 0.35, 4.9))),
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
  // doryeomHouse: the hedges of its court, the cheeks of the stairs under the arched roof
  ...[[5, 13], [15, 26], [47.5, 57.5]].flatMap(([u, v]) => boxAt([4310.8, -1778], [4307.4, -1843], u, v, 7.2, 8.2, 1.4)),
  ...boxAt([4310.8, -1778], [4307.4, -1843], 59.5, 63.5, 3.4, 6.2, 3.2),
  ...boxAt([4307.4, -1843], [4288.2, -1842.05], 2, 18.7, 2.6, 3.6, 1.7),
  // point: the map has no outline of it. Its body behind the piers, in strips from the south; the low part; the lid over the stairs; its hedges
  ...[[3, 14, -14], [14, 26, -19], [26, 37, -24], [37, 47, -29]].flatMap(([u, v, d]) => boxAt([4327.9, -1716.8], [4321.8, -1766.2], u, v, d, -3, 60)),
  ...boxAt([4319.4, -1701.2], [4329.3, -1701.2], 0.3, 9.6, -10.5, -0.3, 12),
  ...boxAt([4319.4, -1701.2], [4329.3, -1701.2], 0.9, 8.1, 2.3, 7.75, 3.2),
  ...[[4, 13], [33.5, 46]].flatMap(([u, v]) => boxAt([4327.9, -1716.8], [4321.8, -1766.2], u, v, 0.5, 1.5, 1.3)),
  // church: the raised beds, the name's stone and the plinth
  ...[[0.4, 9.4], [21.6, 29.6]].flatMap(([u, v]) => boxAt([4282.75, -1842.6], [4252.6, -1842.6], u, v, 1.1, 2.8, 1.2)),
  ...boxAt([4282.75, -1842.6], [4252.6, -1842.6], 26.8, 32, 2.7, 3.75, 1.8),
  // annex: the railing on 사직로8길 (open at the doors), the wall round the corner and down 새문안로5길
  ...boxAt([4398, -1851.7], [4358, -1850.1], 0, 11.9, -0.2, 0.2, 2.2),
  ...boxAt([4398, -1851.7], [4358, -1850.1], 14.6, 40, -0.2, 0.2, 2.2),
  ...RAIL.slice(1).flatMap((b, i) => boxAt(RAIL[i], b, 0, Math.hypot(b[0] - RAIL[i][0], b[1] - RAIL[i][1]), -0.2, 0.2, 3)),
  // bridge: its piers and the foot of its stair tower
  ...[26.4, 39].flatMap((u) => [-0.7, -4.7].flatMap((d) => boxAt([4395.7, -1849.3], [4395.7, -1899.6], u - 0.42, u + 0.42, d - 0.42, d + 0.42, 7))),
  ...boxAt([4395.7, -1849.3], [4395.7, -1899.6], 40.5, 44.5, -6.3, 0.9, 7),
  // court: the gate's walls and boxes, the garden's kerb and hedge, the park's railing and hedge, the plinth, the substation
  ...boxAt([4405.6, -1852.3], [4400.5, -1852.2], 0, 5.1, -0.9, 0.5, 2.6),
  ...boxAt([4416.3, -1852.6], [4411.3, -1852.5], 0, 5, -0.9, 0.5, 2.7),
  ...boxAt([4405.5, -1802.5], [4405.5, -1847.5], 0, 45, -1.4, 0, 1.1),
  ...boxAt([4412.6, -1772], [4412.6, -1850.8], 0, 78.8, -0.2, 0.2, 2.2),
  ...boxAt([4427.7, -1797], [4423.3, -1797], 0, 4.4, -2.2, 2.2, 0.5),
  ...boxAt([4363, -1738.4], [4404.5, -1736.7], 0, 41.5, -8.4, 0, 5.7),
  // wall: the white wall to the ramp and to the square, the guards' rooms and pillars (the two gates stay open to walk through)
  ...boxAt([4410, -1881], [4483, -1887.2], 0, 73.2, -0.2, 0.2, 2.9),
  ...[[0, 12.4, 0.2], [12.7, 18.4, 2.6], [18.8, 21.6, 0.2], [21.9, 26.6, 0.5], [27.4, 28.6, 0.6], [37, 41, 0.6], [45.8, 51.4, 2.6], [51.8, 58.8, 0.2]].flatMap(([u, v, d]) => boxAt([4483, -1891.2], [4482.4, -1950], u, v, -d, u > 21 && u < 23 ? 1.1 : 0.2, 2.9)),
];
