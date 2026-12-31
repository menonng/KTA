// 공덕·마포·애오개: where its hand-built buildings stand (docs/districts/gongdeok.md: photographs and measures).
import { boxAt, type HeroPlace } from '../../places';

export const HEROES: HeroPlace[] = [
  { id: 'gongdeok_soil', at: [[2297, 1549]], on: [2278, 1534], show: 900 },
  { id: 'gongdeok_mirror', at: [[2289, 1596]], on: [2262, 1578], show: 900 },
  { id: 'gongdeok_bands', at: [[2214, 1617]], on: [2201, 1610] },
];
/** What of them stands outside the map's outlines at street level (../../places.ts boxAt). */
export const OUTSIDE: number[] = [
  // gongdeok_soil: the two beds before its front on 마포대로
  ...boxAt([2290.2, 1525.35], [2271.35, 1554.65], 2, 15, 3.4, 5, 0.55),
  ...boxAt([2290.2, 1525.35], [2271.35, 1554.65], 19.5, 32, 3.4, 5, 0.55),
  // gongdeok_mirror: the stairs in the plaza (seen, not climbed)
  ...boxAt([2274.75, 1573.03], [2259.95, 1597.8], 3.4, 11.6, 0.2, 12, 5.6),
  // gongdeok_bands: the bed beside its canopy
  ...boxAt([2218.9, 1593.85], [2192.4, 1634.55], 12.6, 17.4, 1.6, 2.9, 0.5),
];
