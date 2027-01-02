// 삼성역·테헤란로·봉은사: where its hand-built buildings stand (docs/districts/samsung.md: photographs and measures).
import { boxAt, type HeroPlace } from '../../places';

export const HEROES: HeroPlace[] = [
  { id: 'samsung_trade', at: [[11960, 5193]], on: [11996, 5181], show: 3200 },
  { id: 'samsung_coex', at: [[11830, 5035]], on: [11985, 5080], show: 1500 },
  // (the map has one outline for all of it: the gate's and the square's points are just outside it)
  { id: 'samsung_south', at: [[11768, 5215.5]], on: [11985, 5080], show: 1500 },
  { id: 'samsung_gate', at: [[11964, 5072]], on: [11985, 5080], show: 1500 },
  { id: 'samsung_plaza', at: [[11978, 5085]], on: [11985, 5080], show: 700 },
  { id: 'samsung_artium', at: [[11884.6, 5222.7]], on: [11915, 5262], show: 1500 },
  { id: 'samsung_asem', at: [[11859.2, 4903.6]], on: [11905, 4880], show: 3000 },
  { id: 'samsung_upark', at: [[11977.3, 4831.4]], on: [11958, 4840], show: 1800 },
  { id: 'samsung_helikon', at: [[11989.1, 5295.9]], on: [12018, 5280], show: 3000 },
  { id: 'samsung_grand', at: [[11933.6, 5332.2]], on: [11950, 5372], show: 2400 },
  { id: 'samsung_steel_e', at: [[11571, 5690]], on: [11556, 5652], show: 2600 },
  { id: 'samsung_steel_w', at: [[11508, 5705]], on: [11490, 5656], show: 2200 },
  { id: 'samsung_dv', at: [[11409.5, 5686]], on: [11402, 5668], show: 2800 },
  { id: 'samsung_mid_e', at: [[10245.4, 5941.5]], on: [10284, 5930], show: 2800 },
  { id: 'samsung_mid_w', at: [[10224, 6020]], on: [10190, 6030], show: 2800 },
  { id: 'samsung_gg', at: [[9891, 6094]], on: [9922, 6080], show: 3000 },
];
/** What of them stands outside the map's outlines at street level (../../places.ts boxAt). */
const A: [number, number] = [11678.9, 4884.9], B: [number, number] = [11770.5, 4844.78];
export const OUTSIDE: number[] = [
  // samsung_plaza: the canopy's columns, the pavilion, the bowls, the beds along the pavement
  ...[[152, 318], [170, 318], [170, 334], [170, 355], [152, 370], [170, 370]].flatMap(([u, v]) => boxAt(A, B, u - 0.35, u + 0.35, v - 0.35, v + 0.35, 6.6)),
  ...boxAt(A, B, 180, 192, 320, 332, 12),
  ...[[176, 250], [190, 262], [178, 276], [191, 290], [177, 302], [188, 340], [176, 356], [190, 362]].flatMap(([u, v]) => boxAt(A, B, u - 1.3, u + 1.3, v - 1.3, v + 1.3, 0.7)),
  ...[[238, 262], [270, 296], [322, 340], [352, 370]].flatMap(([a, b]) => boxAt(A, B, 194.5, 198.5, a, b, 0.8)),
  // samsung_coex: the columns under the drum's ring (a band 4.2 m out of its glass, walked under)
];
