// 공덕·마포·애오개: where its hand-built buildings stand (docs/districts/gongdeok.md: photographs and measures).
import { boxAt, type HeroPlace } from '../../places';

/** One outline on the map, built in parts that come and go together: each has its own point first. */
const parts = (ids: string[], at: [number, number][], on: [number, number], show?: number): HeroPlace[] => ids.map((id, i) => ({ id, at: [at[i], ...at.filter((_, j) => j !== i)], on, show }));
export const HEROES: HeroPlace[] = [
  ...parts(['gongdeok_artwing', 'gongdeok_arthall', 'gongdeok_artfoyer', 'gongdeok_artwest'], [[1802, 815], [1775, 825], [1775, 806], [1740, 796], [1756, 777.5]], [1785, 786], 1100),
  { id: 'gongdeok_soil', at: [[2297, 1549]], on: [2278, 1534], show: 900 },
  { id: 'gongdeok_mirror', at: [[2289, 1596]], on: [2262, 1578], show: 900 },
  { id: 'gongdeok_bands', at: [[2214, 1617]], on: [2201, 1610] },
  { id: 'gongdeok_hub', at: [[2390, 1316]], on: [2373, 1305] },
  { id: 'gongdeok_post', at: [[2425, 1254]], on: [2412, 1246] },
  { id: 'gongdeok_noeul', at: [[2012, 1712]], on: [2024, 1726] },
  { id: 'gongdeok_greenhub', at: [[2072, 1648]], on: [2085, 1664] },
  { id: 'gongdeok_dawn', at: [[2110, 1587], [2133, 1613.5]], on: [2124, 1593] },
  { id: 'gongdeok_black', at: [[2137, 1708]], on: [2128, 1696] },
  { id: 'gongdeok_clinics', at: [[2074, 1764]], on: [2064, 1752] },
  { id: 'gongdeok_garden', at: [[2012, 1830]], on: [1995, 1812] },
  { id: 'gongdeok_court', at: [[2648, 902], [2625.6, 893.6]], on: [2618, 890] },
  { id: 'gongdeok_pros', at: [[2662, 843], [2688, 845]], on: [2638, 834] },
  { id: 'gongdeok_yeoul', at: [[1660, 2220], [1641.5, 2243], [1660, 2187]], on: [1630, 2212] },
  { id: 'gongdeok_bluebank', at: [[1865, 1974]], on: [1852, 1955] },
  { id: 'gongdeok_strips', at: [[1823, 1994]], on: [1815, 1985], show: 1100 },
  { id: 'gongdeok_obel_e', at: [[1780, 1889], [1806.7, 1905.6]], on: [1804, 1910], show: 1800 },
  { id: 'gongdeok_obel_w', at: [[1734, 1934]], on: [1750, 1957], show: 1800 },
  { id: 'gongdeok_finance', at: [[2449, 1207]], on: [2438, 1200], show: 1100 },
  { id: 'gongdeok_chemist', at: [[1761, 1186]], on: [1757, 1193] },
  { id: 'gongdeok_metro', at: [[2420, 1530]], on: [2397, 1511], show: 1600 },
  { id: 'gongdeok_renai', at: [[2415, 1470]], on: [2395, 1478], show: 1600 },
  { id: 'gongdeok_castle_w', at: [[2188, 1380]], on: [2205, 1398], show: 2600 },
  { id: 'gongdeok_castle_e', at: [[2240, 1349], [2260, 1358]], on: [2240, 1390], show: 2600 },
  { id: 'gongdeok_arches', at: [[1907, 1914]], on: [1892, 1903] },
];
/** What of them stands outside the map's outlines at street level (../../places.ts boxAt). */
export const OUTSIDE: number[] = [
  // gongdeok_finance: its steps' sides and troughs of hedges; gongdeok_strips: the racks
  ...[[0.2, 8.6], [16.4, 25.3], [33.1, 41.4]].flatMap(([a, b]) => boxAt([2452.6, 1185.1], [2431.35, 1220.95], a, b, 0.4, 2.5, 1.7)),
  // gongdeok_chemist: the café's deck, the ledge of machines
  ...boxAt([1751.1, 1187], [1769.9, 1197.2], 6.6, 10.6, 0.1, 2.3, 1.2),
  // gongdeok_metro, gongdeok_renai: the beds and racks before them
  ...boxAt([2409, 1494.6], [2389.8, 1527], 2, 11, 2, 3.4, 0.9), ...boxAt([2399.35, 1488.75], [2394.3, 1467.9], 1.5, 6, 2.1, 3.3, 0.9),
  // gongdeok_castle_e: the three beds of the garden
  2255, 1390.5, 0.25, 12, 7, 1, 2229, 1408, 0.25, 12.5, 7, 1, 2264, 1410, 0.25, 9, 6, 1,
  // gongdeok_artfoyer: the glass foyer, its plaza's seats, trees and beds, the posts of the roof over the ramp
  ...boxAt([1793.2, 790.2], [1752.2, 799.2], 0, 20.5, -14, 0.3, 9), ...boxAt([1793.2, 790.2], [1752.2, 799.2], 20.5, 41.8, -11, -3.9, 9), ...[0.3, 41.4].flatMap((u) => boxAt([1793.2, 790.2], [1752.2, 799.2], u + (u < 1 ? 20.2 : 0) - 0.35, u + (u < 1 ? 20.2 : 0) + 0.35, -3.9, 0.1, 3.2)),
  1759.5, 783.4, 0, 1.4, 1.4, 0.5, 1765.4, 781.6, 0, 1.4, 1.4, 0.5, 1771.6, 780.2, 0, 1.4, 1.4, 0.5, 1776.6, 777, 0.1, 2.5, 1, 0.9,
  // gongdeok_soil: the two beds before its front on 마포대로
  ...boxAt([2290.2, 1525.35], [2271.35, 1554.65], 2, 15, 3.4, 5, 0.55),
  ...boxAt([2290.2, 1525.35], [2271.35, 1554.65], 19.5, 32, 3.4, 5, 0.55),
  // gongdeok_bluebank: the bed of shrubs under the hall's window
  ...boxAt([1873.4, 1954.6], [1851, 1976.55], 0.2, 7.6, 0.15, 1.7, 1.25),
  // gongdeok_arches: the barrel over the stairs down at its south end
  ...boxAt([1910.95, 1901.44], [1888.6, 1921.6], 25.4, 30, 0, 1.55, 2.3),
  // gongdeok_court: gate piers, fence, flags, bed, booth
  ...[[3.8, 7.1, 26.5, 27.6, 4.3], [8.6, 10.6, 26.5, 27.6, 3.1], [10.5, 51.6, 26.8, 27.2, 2.1], [15.5, 25, 5.7, 7.7, 2.5], [15.6, 16.9, 27.5, 28.4, 2.1]].flatMap(([a, b, c, d, h]) => boxAt([2638.1, 870.75], [2620, 919.3], a, b, c, d, h)),
  // gongdeok_pros: gate piers, fence, beds, the public office's porch, the canopy's piers
  ...[[46, 50.3, 26.1, 27.6, 4.3], [42.4, 44.3, 26.6, 27.6, 3.1], [2, 42.4, 26.9, 27.3, 2.1], [7.5, 16.8, 2.5, 4.6, 1.2], [34.6, 43.2, 2.5, 4.6, 1.2], [44.6, 47.8, 0, 3, 3.2], [19, 20, 3.5, 4.6, 5.3], [31.5, 32.5, 3.5, 4.6, 5.3]].flatMap(([a, b, c, d, h]) => boxAt([2658.95, 814.25], [2640.15, 862.15], a, b, c, d, h)),
  // gongdeok_soil: the directory; gongdeok_noeul: the posts of its canopy
  ...boxAt([2290.2, 1525.35], [2271.35, 1554.65], 16.6, 17.5, 2.6, 2.9, 3.6),
  ...[47.7, 54.1].flatMap((u) => boxAt([1999.35, 1741.45], [2042.7, 1703.8], u - 0.15, u + 0.15, 4.15, 4.45, 4)),
  // gongdeok_mirror: the stairs in the plaza (seen, not climbed)
...boxAt([2276.8, 1569.6], [2259.95, 1597.8], 16.4, 25.6, 0.2, 12.4, 5.6),
  // gongdeok_bands: the bed before its café
  ...boxAt([2218.9, 1593.85], [2192.4, 1634.55], 1, 14.6, 3.4, 4.5, 1.1),
  // gongdeok_hub: the boxes of its doors, the beds
  ...[[6.2, 20.3, 0, 2.5, 4.2], [33, 40.5, 0, 1.9, 4], [21.4, 32.2, 1.2, 2.6, 1.2], [41.4, 52, 1.2, 2.6, 1.2], [0.4, 5.4, 2.6, 4.4, 1.3]].flatMap(([a, b, c, d, h]) => boxAt([2393.05, 1285.85], [2365.25, 1333.1], a, b, c, d, h)),
  // gongdeok_post: the beds, the letter box
  ...[[0.8, 13.9, 1.6, 2.9, 1.3], [30.2, 39.6, 1.6, 2.9, 1.3], [3.6, 4.8, 4, 4.8, 1.5]].flatMap(([a, b, c, d, h]) => boxAt([2427.45, 1232], [2406.85, 1266.1], a, b, c, d, h)),
  // gongdeok_black: hedges, the name stone
  ...[[1.2, 12.5, 2.2, 3.3, 1], [17.5, 26, 2.2, 3.3, 1], [38.3, 47.3, 2.2, 3.3, 1], [39.1, 41.4, 0.9, 1.2, 1.1]].flatMap(([a, b, c, d, h]) => boxAt([2149.55, 1683.55], [2114.8, 1716.3], a, b, c, d, h)),
  // gongdeok_garden: the porch's piers and the stone walls of its pines
  ...[6.8, 20.4, 34, 47.6, 61.2].flatMap((u) => boxAt([2027.85, 1796.75], [1977.25, 1842.65], u - 0.55, u + 0.55, 5.3, 6.4, 7)),
  ...boxAt([2027.85, 1796.75], [1977.25, 1842.65], 1, 28.5, 9.4, 10.9, 1.35),
  ...boxAt([2027.85, 1796.75], [1977.25, 1842.65], 36, 63, 9.4, 10.9, 1.35),
];
