// 구로·문래·양평: where its hand-built buildings stand (docs/districts/guro.md: photographs and measures).
import { boxAt, type HeroPlace } from '../../places';

export const HEROES: HeroPlace[] = [
  { id: 'guro_center', at: [[-2513, 5005]], on: [-2493, 4985], show: 1100 },
  { id: 'guro_byuk', at: [[-3471, 4667], [-3485, 4680]], on: [-3488, 4692], show: 1500 },
  { id: 'guro_ns', at: [[-3504, 3975], [-3511, 3970], [-3510, 3957], [-3522, 3973], [-3489, 3986], [-3479, 3980]], on: [-3500, 3946], show: 1200 },
  { id: 'guro_sq', at: [[-3385, 4368], [-3400, 4350], [-3365, 4372]], on: [-3420, 4352], show: 1500 },
  { id: 'guro_beta', at: [[-3222, 3627], [-3235, 3625]], on: [-3196, 3632], show: 1100 },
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
  // guro_center: the tower of its name by the gate, the vault over the ramp
  ...boxAt([-2483.1, 5027.7], [-2510.9, 4958.9], 66.2, 74.2, 12, 17, 57),
  ...boxAt([-2483.1, 5027.7], [-2510.9, 4958.9], 43.8, 61.8, 0.2, 4.8, 5),
];
