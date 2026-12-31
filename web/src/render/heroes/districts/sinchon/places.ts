// 신촌·이대·충정로·독립문: where its hand-built buildings stand (docs/districts/sinchon.md: photographs and measures).
import { boxAt, type HeroPlace } from '../../places';

export const HEROES: HeroPlace[] = [
  { id: 'sinchon_green', at: [[3407, -466]], on: [3399.2, -479.6] },
  { id: 'sinchon_gate', at: [[2999.4, -1684.9]], on: [2988, -1692] },
];
/** What of them stands outside the map's outlines at street level (../../places.ts boxAt). */
export const OUTSIDE: number[] = [
  // the steps before the green house's shops
  ...boxAt([3408.3, -491.65], [3394.65, -464.75], 0, 26.8, 0, 0.6, 0.5),
  // the gate's two piers and the stumps before it (nothing in the map there)
  ...boxAt([3002.17, -1689.71], [2996.63, -1680.09], 0, 3.1, -6.4, 0, 11),
  ...boxAt([3002.17, -1689.71], [2996.63, -1680.09], 8.0, 11.1, -6.4, 0, 11),
  ...boxAt([3002.17, -1689.71], [2996.63, -1680.09], 2.25, 3.65, -13.1, -11.7, 4.3),
  ...boxAt([3002.17, -1689.71], [2996.63, -1680.09], 7.45, 8.85, -13.1, -11.7, 4.3),
];
