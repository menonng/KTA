// 용산·삼각지·남영: where its hand-built buildings stand (docs/districts/yongsan.md: photographs and measures).
import type { HeroPlace } from '../../places';
import { boxAt } from '../../places';

export const HEROES: HeroPlace[] = [
  // (the core splits the map's one outline round the station's halls: a point in its middle, one in each strip before the
  // fronts, the strip at the steps' head, the two car ramps the map makes 63 m high)
  { id: 'yongsan_mall', at: [[3492, 3085], [3391, 3105], [3463, 3157.5], [3570, 3079.5], [3475.5, 3103.5], [3490, 3135], [3476, 3162]], on: [3478, 3160], show: 1500 },
];
/** What of them stands outside the map's outlines at street level (../../places.ts boxAt). */
export const OUTSIDE: number[] = [
  // yongsan_mall: the map's outline is taken away round the station (kta-core station_surface.rs): the two blocks' feet with
  // their arcades, the lower parts behind, the round corner, the deck's columns and its tower
  ...boxAt([3439.02, 3182.11], [3481.81, 3130.75], 5, 66.85, -22.5, -4, 50),
  ...boxAt([3439.02, 3182.11], [3481.81, 3130.75], 13.2, 57.2, -4, 4.4, 18),
  ...boxAt([3421.8, 3167.6], [3464.6, 3116.2], 8, 64, -6, 0, 40),
  ...boxAt([3543.89, 3100.06], [3586.55, 3063.01], 0, 56.5, -20, -3, 41),
  ...boxAt([3543.89, 3100.06], [3586.55, 3063.01], 12.2, 56.4, -3, 3.2, 15),
  ...boxAt([3530.8, 3084.97], [3573.4, 3047.9], 0, 56.5, -22, 0, 33),
  3588.8, 3048.4, 0.7, 8.6, 8.6, 41,
  ...[[3534, 3141.2], [3526, 3134.3], [3510.6, 3143.4], [3502.4, 3136.8]].flatMap(([x, z]) => [x, z, 0, 0.6, 0.6, 18]),
  3520.4, 3154.2, 0.7, 2.4, 2.4, 29,
];
