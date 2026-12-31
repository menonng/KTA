// 합정·상수·망원: where its hand-built buildings stand (docs/districts/hapjeong.md: photographs and measures).
import type { HeroPlace } from '../../places';

export const HEROES: HeroPlace[] = [
  { id: 'hapjeong_sound', at: [[-1562, 949]], on: [-1566, 896], show: 1500 },
  { id: 'hapjeong_old', at: [[-1525, 933], [-1527, 951]], on: [-1524, 912] },
  { id: 'hapjeong_stucco', at: [[-730.2, 1167]], on: [-737.6, 1164.5] },
  { id: 'hapjeong_brick', at: [[-902.5, 638.5]], on: [-896, 646] },
  { id: 'hapjeong_wedge', at: [[-963.5, 1445]], on: [-955, 1450.5] },
];
/** What of them stands outside the map's outlines at street level (../../places.ts boxAt). */
export const OUTSIDE: number[] = [];
