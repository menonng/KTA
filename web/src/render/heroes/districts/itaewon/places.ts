// 이태원·한남·녹사평: where its hand-built buildings stand (docs/districts/itaewon.md: photographs and measures).
import type { HeroPlace } from '../../places';

export const HEROES: HeroPlace[] = [
  { id: 'itaewon_wave', at: [[7016.8, 2160.5]], on: [7009, 2164.5] },
  { id: 'itaewon_helix', at: [[6511.5, 2356.5]], on: [6516.5, 2362] },
  { id: 'itaewon_fins', at: [[7460.7, 2887]], on: [7455.5, 2896.7] },
  { id: 'itaewon_spiral', at: [[5112, 1410]], on: [5106.8, 1406.5] },
  { id: 'itaewon_burrow', at: [[5194.6, 1499.9]], on: [5188.9, 1498.5] },
  { id: 'itaewon_soyo', at: [[5966.1, 3176.9]], on: [5944.6, 3186.1] },
  { id: 'itaewon_drum', at: [[6473, 2076]], on: [6470, 2089] },
  { id: 'itaewon_rust', at: [[6520, 2085]], on: [6508, 2103] },
  { id: 'itaewon_fold', at: [[6451, 2110]], on: [6488, 2112] },
  { id: 'itaewon_hall', at: [[6796, 1815]], on: [6775, 1846] },
  { id: 'itaewon_yun', at: [[6010, 2509.5], [6010, 2474]], on: [6015.4, 2513.7] },
  { id: 'itaewon_mosque', at: [[6242, 2735], [6228, 2735], [6250, 2765]], on: [6246.5, 2761.5] },
  { id: 'itaewon_music', at: [[6637.4, 2283]], on: [6627, 2275.5] },
  { id: 'itaewon_wax', at: [[6649, 2264]], on: [6643.2, 2256.2] },
  { id: 'itaewon_punkt', at: [[6684.5, 2118]], on: [6692.7, 2119.2] },
  { id: 'itaewon_ward', at: [[5735, 2739]], on: [5669.6, 2747.7], show: 900 },
  { id: 'itaewon_craft', at: [[6757.6, 2022.1]], on: [6738, 2022], show: 800 },
  { id: 'itaewon_pastry', at: [[6758.8, 2053.7]], on: [6737, 2052], show: 900 },
  { id: 'itaewon_works', at: [[6664, 2242], [6668.9, 2228.5], [6675, 2234.3]], on: [6653, 2231], show: 800 },
  { id: 'itaewon_net', at: [[7062, 2228]], on: [7042, 2236], show: 1200 },
  { id: 'itaewon_hill', at: [[6328.5, 1985.4]], on: [6345, 1926], show: 2600 },
  { id: 'itaewon_hillcourt', at: [[6331, 1893]], on: [6345, 1926], show: 700 },
  { id: 'itaewon_hillpool', at: [[6401, 2008], [6388.8, 1995], [6419.3, 1985.4], [6416.4, 2033.9], [6421.1, 2030.9], [6424.2, 2035.3]], on: [6345, 1926], show: 900 },
];
/** What of them stands outside the map's outlines at street level (../../places.ts boxAt). */
export const OUTSIDE: number[] = [
  // the stair block: deeper than the building that stood there before it
  ...box([6494.7, 2356.2], [6505.9, 2344.7], 0, 16, -5.7, 0, 18.9),
  // the brick-pier offices: the rooms at street level, the stair tower, the two pillars (the map has the old house)
  ...box([7443.7, 2877.2], [7450.1, 2884.9], 9, 21.8, -9.9, -0.9, 16.7),
  ...box([7443.7, 2877.2], [7450.1, 2884.9], 21.2, 28.1, -7, -4, 16.7),
  ...box([7443.7, 2877.2], [7450.1, 2884.9], -0.4, 0.4, -3.6, 0.6, 3.5),
  // the red house: its wall on the lane, the block and steps under the spiral stair
  ...box([5108.35, 1405.6], [5113.33, 1406.07], -0.5, 0.7, -0.2, 5.2, 1),
  ...box([5108.35, 1405.6], [5113.33, 1406.07], 1.3, 3.2, 5.7, 8.6, 4),
  ...box([5108.35, 1405.6], [5113.33, 1406.07], 1.0, 5.2, -0.95, 0, 2.1),
  // the rusted wing's rails with the birches behind them, its entrance kept free; the burrow's trough; the record shop's bench
  ...box([6495.6, 2094.5], [6524.7, 2107.8], -0.9, 8.4, 0, 1.42, 0.9),
  ...box([6495.6, 2094.5], [6524.7, 2107.8], 13.1, 31.6, 0, 1.42, 0.9),
  ...box([5192.4, 1492.4], [5190.7, 1503.7], 6.35, 7.9, 0.2, 0.55, 0.7),
  ...box([6652.1, 2248.45], [6638.25, 2266.7], 1.6, 3.6, -0.15, 0.35, 0.45),
  ...[0.9, 4.4, 9.3, 12.9, 13.5].flatMap((u) => box([6652.1, 2248.45], [6638.25, 2266.7], u - 0.22, u + 0.22, -0.12, 0.35, 0.7)),
  ...[[3.2, 1.5, 0.62, 2.3], [5.1, 1.35, 0.5, 1.7]].flatMap(([u, d, r, h]) => box([6446.2, 2083.4], [6467, 2077.2], u - r, u + r, d - r, d + r, h)),
  // the posts round the drum, the two pots at the helix's shop
  ...[4, 10, 46, 52].map((j) => [6477 + Math.cos((-j / 56) * 6.2832) * 13.3, 2073 + Math.sin((-j / 56) * 6.2832) * 13.3, 0, 0.06, 0.06, 0.7]).flat(),
  ...[16.2, 18.3].flatMap((u) => box([6506.7, 2367.9], [6521.7, 2352.5], u - 0.22, u + 0.22, 0.2, 0.64, 0.8)),
  // the brick hotel: the posts of its canopy, the planted wall beside it
  ...box([6031.38, 2490.8], [6061.88, 2488.27], 0.6, 1, 4.3, 4.7, 3.3),
  ...box([6031.38, 2490.8], [6061.88, 2488.27], 8.7, 9.1, 4.3, 4.7, 3.3),
  ...box([6031.38, 2490.8], [6061.88, 2488.27], 10, 30.4, 0.4, 2.4, 0.9),
  // the steel museum's planters
  ...box([6495.6, 2094.5], [6524.7, 2107.8], 0.2, 4.7, 0, 1.3, 0.6),
  ...box([6495.6, 2094.5], [6524.7, 2107.8], 22.3, 30.8, 0, 1.3, 0.6),
  // the hill hotel: the gate's pillars, the boulder with the name, boxes of green; the pool's terrace, the round basin below it
  ...[[6296, 1871], [6299, 1874.4], [6310.5, 1857], [6313.4, 1860]].flatMap(([x, z]) => [x, z, 0.7, 0.6, 0.6, 5.4]), ...box([6327.6, 1872.6], [6324, 1875.2], 0, 4.4, -0.8, 0, 1.7), 6293, 1874.5, 0.7, 0.75, 0.75, 1.2, 6316, 1855.4, 0.7, 0.75, 0.75, 1.2,
  ...box([6418.7, 2001], [6383.4, 2015], -1, 38, -23, 0, 3), 6426, 2015.5, 0.37, 13, 7, 2.6,
  // the craft centre: its pylon, the bench of rings, the tiled wall; the pastry house: three boxes of green; the long hall: the portal's cheeks, the wall of green glass
  ...box([6743.35, 2013.5], [6742.5, 2029.1], -2.3, -0.9, 3.2, 3.6, 4.5), ...box([6743.35, 2013.5], [6742.5, 2029.1], 0, 2.8, 4.3, 4.9, 0.6), ...box([6741.2, 2000.6], [6740.6, 2010.4], 0, 9.8, -0.4, 0.2, 2.4),
  ...[[16, 4.6], [21, 4.8], [4, 4.6]].flatMap(([u, d]) => box([6744.7, 2039.8], [6741.95, 2064.25], u - 1.4, u + 1.4, d - 0.75, d + 0.75, 1.1)),
  ...[36.45, 67.55].flatMap((u) => box([7025.35, 2190.8], [7067.75, 2274.8], u - 0.55, u + 0.55, 0, 2.6, 8)), ...box([7025.35, 2190.8], [7067.75, 2274.8], 66, 90, 4.1, 4.5, 1.4),
  // the ward office: the hall and the council's wedge on the slope, the porch posts, the hoarding of the emptied hotel plot
  ...box([5698.05, 2700.85], [5740.6, 2789.4], 60, 87, 6, 41, 8),
  ...box([5698.05, 2700.85], [5740.6, 2789.4], 80, 88, 41, 45, 8),
  ...box([5750, 2810.5], [5708, 2818], 0, 42.7, -0.2, 0.2, 4.2),
  ...box([5708, 2818], [5743, 2888], 0, 78.3, -0.2, 0.2, 4.2),
  ...box([5743, 2888], [5756, 2885], 0, 13.3, -0.2, 0.2, 4.2),
];

/** As places.ts `boxAt` (which this file cannot use: it is read first). */
function box(a: [number, number], b: [number, number], u0: number, u1: number, d0: number, d1: number, h: number) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], u = (u0 + u1) / 2, d = (d0 + d1) / 2;
  return [a[0] + t[0] * u - t[1] * d, a[1] + t[1] * u + t[0] * d, Math.atan2(-t[1], t[0]), (u1 - u0) / 2, (d1 - d0) / 2, h];
}
