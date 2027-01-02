// 구로·문래·양평: where its hand-built buildings stand (docs/districts/guro.md: photographs and measures).
import { boxAt, type HeroPlace } from '../../places';

export const HEROES: HeroPlace[] = [
  { id: 'guro_center', at: [[-2513, 5005], [-2482.7, 4980]], on: [-2493, 4985], show: 1100 },
  { id: 'guro_byuk', at: [[-3471, 4667], [-3485, 4680]], on: [-3488, 4692], show: 1500 },
  { id: 'guro_ns', at: [[-3504, 3975], [-3511, 3970], [-3510, 3957], [-3522, 3973], [-3489, 3986], [-3479, 3980], [-3470, 3965], [-3469, 3983], [-3499, 4000], [-3473, 3998]], on: [-3500, 3946], show: 1200 },
  { id: 'guro_sq', at: [[-3385, 4368], [-3400, 4350], [-3365, 4372]], on: [-3420, 4352], show: 1500 },
  { id: 'guro_beta', at: [[-3222, 3627], [-3235, 3625], [-3198, 3636]], on: [-3196, 3632], show: 1100 },
  { id: 'guro_queen3', at: [[-3010, 3525], [-3020, 3540]], on: [-3038, 3522], show: 1500 },
  { id: 'guro_inno', at: [[-3186, 3503]], on: [-3172, 3505], show: 1100 },
  { id: 'guro_ebig', at: [[-3310, 3483], [-3306, 3451.5], [-3308, 3446.5], [-3348.4, 3454]], on: [-3316, 3518], show: 1200 },
  { id: 'guro_post2', at: [[-2480, 7882]], on: [-2452, 7868], show: 1600 },
  { id: 'guro_post3', at: [[-2407, 7940]], on: [-2424, 7968], show: 1400 },
  { id: 'guro_post6', at: [[-2352, 7977], [-2330, 7975]], on: [-2378, 7962], show: 1400 },
  { id: 'guro_queen2', at: [[-3458, 4232]], on: [-3495, 4225], show: 1200 },
  { id: 'guro_ware', at: [[-2942, 3273]], on: [-2972, 3252] },
];
/** What of them stands outside the map's outlines at street level (../../places.ts boxAt). */
export const OUTSIDE: number[] = [
  // guro_center: the glass vault over the ramp
  ...boxAt([-2483.1, 5027.7], [-2510.9, 4958.9], 43.8, 61.8, 0.2, 4.8, 5),
  // guro_ns: the real block (the map has it in five pieces with gaps)
  ...boxAt([-3468.9, 3959.4], [-3530.4, 3948.6], 0, 62.4, -42, 0, 62),
  // guro_sq: the two beds of the garden in its arm
  ...boxAt([-3367.4, 4327.3], [-3346.6, 4330.8], 0, 21, 0, 9.3, 1), ...boxAt([-3363.6, 4342.3], [-3346, 4345.3], 0, 17.8, 0, 11.5, 1),
  // guro_ware: the white beds, the frames of the tents
  ...[[4, 20], [26, 36], [44, 54], [60, 69]].flatMap(([a, b]) => boxAt([-2945.6, 3229.9], [-2983.35, 3291.35], a, b, 9.4, 11.6, 1)),
  // guro_post2: the seven stone tubs round its yard
  ...Array.from({ length: 7 }, (_, i) => [-2524.2 + Math.cos(0.5 + i * 0.9) * 10.8, 7918 + Math.sin(0.5 + i * 0.9) * 10.8, 0, 1, 1, 0.6]).flat(),
];
