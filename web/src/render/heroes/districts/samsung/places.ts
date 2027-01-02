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
  // (with the sliver the map has along its south edge, 11_5#1177)
  { id: 'samsung_grand', at: [[11933.6, 5332.2], [11949, 5371.3]], on: [11950, 5372], show: 2400 },
  { id: 'samsung_steel_e', at: [[11571, 5690]], on: [11556, 5652], show: 2600 },
  { id: 'samsung_steel_w', at: [[11508, 5705]], on: [11490, 5656], show: 2200 },
  { id: 'samsung_dv', at: [[11409.5, 5686]], on: [11402, 5668], show: 2800 },
  { id: 'samsung_mid_e', at: [[10245.4, 5941.5]], on: [10284, 5930], show: 2800 },
  { id: 'samsung_mid_w', at: [[10224, 6020]], on: [10190, 6030], show: 2800 },
  { id: 'samsung_bong_hall', at: [[11633.1, 4614.8]], on: [11641, 4630] },
  { id: 'samsung_bong_loft', at: [[11659.1, 4663]], on: [11667, 4680] },
  { id: 'samsung_bong_panjeon', at: [[11584, 4654.9]], on: [11591, 4662] },
  // (the Buddha's square is outside the map's outlines)
  { id: 'samsung_bong_buddha', at: [[11544, 4618]], on: [11560, 4636], show: 900 },
  { id: 'samsung_gg', at: [[9891, 6094]], on: [9922, 6080], show: 3000 },
];
/** What of them stands outside the map's outlines at street level (../../places.ts boxAt). */
type P = [number, number];
const A: P = [11678.9, 4884.9], B: P = [11770.5, 4844.78], T0: P = [11923.9, 5185.85], T1: P = [12016.07, 5147.06];
/** The two beds before a tower's doors (parts.ts `foot`): 4 to 5.4 m out of the wall a to b, left and right of a hall `hw` wide. */
const bedsOf = (a: P, b: P, hw: number) => { const e = Math.hypot(b[0] - a[0], b[1] - a[1]), c = e / 2; return [...boxAt(a, b, 1.5, c - hw / 2 - 1.5, 4, 5.4, 0.5), ...boxAt(a, b, c + hw / 2 + 1.5, e - 1.5, 4, 5.4, 0.5)]; };
export const OUTSIDE: number[] = [
  // samsung_plaza: the canopy's columns, the pavilion, the bowls, the beds along the pavement
  ...[[152, 318], [170, 318], [170, 334], [170, 355], [152, 370], [170, 370]].flatMap(([u, v]) => boxAt(A, B, u - 0.35, u + 0.35, v - 0.35, v + 0.35, 6.6)),
  ...boxAt(A, B, 180, 192, 320, 332, 12),
  ...[[176, 250], [190, 262], [178, 276], [191, 290], [177, 302], [188, 340], [176, 356], [190, 362]].flatMap(([u, v]) => boxAt(A, B, u - 1.3, u + 1.3, v - 1.3, v + 1.3, 0.7)),
  ...[[238, 262], [270, 296], [322, 340], [352, 370]].flatMap(([a, b]) => boxAt(A, B, 194.5, 198.5, a, b, 0.8)),
  // samsung_bong_buddha: its base, the wall of niches behind it (in six straight pieces), the stand for offerings
  11541, 4615, 0, 6.4, 6.4, 23,
  ...Array.from({ length: 6 }, (_, i) => { const a = 2.55 + ((5.2 - 2.55) * (i + 0.5)) / 6; return [11553 + Math.cos(a) * 23.7, 4630 + Math.sin(a) * 23.7, Math.PI / 2 - a, 5.6, 0.5, 4.6]; }).flat(),
  // samsung_gate: the columns under the drum's ring (a band 4.2 m out of its glass, walked under); samsung_coex: the posts of the north canopy
  ...Array.from({ length: 20 }, (_, i): number[] => { const a = ((i * 2 + 0.5) / 40) * 6.2832, x = 11920 + Math.cos(a) * 44.4, z = 5089 + Math.sin(a) * 44.4; return (x - 11920) * 0.916 + (z - 5089) * -0.4012 > 6 ? [x, z, 0, 0.45, 0.45, 7] : []; }).flat(),
  ...boxAt(B, A, 100 - 79.7, 100 - 79.3, 3.9, 4.3, 4.4), ...boxAt(B, A, 100 - 40.7, 100 - 40.3, 3.9, 4.3, 4.4),
  // samsung_trade: the round beds with pines before its doors
  ...[[57, 7, 3.6], [57, 34.9, 3.6], [63.5, 9.5, 2.2], [63.5, 32.4, 2.2]].flatMap(([u, v, r]) => boxAt(T0, T1, u - r, u + r, v - r, v + r, 0.5)),
  // the beds before the doors of the towers whose walls are the map's outlines, and the foot of the leaning pole
  ...bedsOf([11960.65, 4806.45], [11986.1, 4864.35], 12), ...boxAt([11960.65, 4806.45], [11986.1, 4864.35], -10.6, -7.4, 4.4, 7.6, 12),
  ...bedsOf([12011.6, 5304], [11991.7, 5260.65], 16), ...bedsOf([11893.92, 4932.09], [11865.86, 4867.96], 18), ...bedsOf([11923.05, 5375.35], [11969.7, 5355.8], 16),
  // 봉은사: the halls' terraces, the pagoda
  11633.1, 4614.8, 0.4995, 11.3, 8.1, 1.7, 11659.1, 4663, 0.4995, 16.9, 10.3, 0.5, 11584, 4654.9, 0.79, 9.3, 5.9, 1.1, 11639.5, 4626.6, 0.4995, 1.5, 1.5, 6,
];
