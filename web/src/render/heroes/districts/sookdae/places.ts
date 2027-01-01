// 청파동, the women's university and the mouth of its lane: where its hand-built buildings stand (docs/districts/sookdae.md).
import { boxAt, type HeroPlace } from '../../places';
import { ADMIN_ON, ART_ON, CENT_ON, CORNER_ON, FOOD_ON, GATE_ON, INCU_ON, MAIN_ON, MUSIC_ON, OVAL_ON, UNION_ON, WEST_ON } from './spots';

export const HEROES: HeroPlace[] = [
  { id: 'sookdae_main', at: [[3463, 1197]], on: MAIN_ON, show: 1600 },
  { id: 'sookdae_glass', at: [[3382, 1205]], on: MAIN_ON },
  { id: 'sookdae_admin', at: [[3450, 1312]], on: ADMIN_ON },
  { id: 'sookdae_union', at: [[3493, 1308]], on: UNION_ON },
  { id: 'sookdae_west', at: [[3366, 1300], [3358, 1250], [3379.5, 1295], [3340.4, 1259.5], [3342.7, 1295.8]], on: WEST_ON },
  { id: 'sookdae_firms', at: [[3522, 1326]], on: INCU_ON },
  // (#516 and #517 of the map are beds by the gate)
  { id: 'sookdae_avenue', at: [[3468, 1280], [3458, 1326.5], [3427, 1324]], on: GATE_ON },
  { id: 'sookdae_oval', at: [[3408, 1390]], on: OVAL_ON, show: 1400 },
  { id: 'sookdae_music', at: [[3408, 1438]], on: MUSIC_ON, show: 1400 },
  { id: 'sookdae_art', at: [[3480, 1432]], on: ART_ON, show: 1600 },
  { id: 'sookdae_century', at: [[3560, 1428]], on: CENT_ON, show: 1400 },
  { id: 'sookdae_food', at: [[3530, 1380]], on: FOOD_ON },
  { id: 'sookdae_plaza', at: [[3440.5, 1371.5]], on: GATE_ON },
  { id: 'sookdae_corner', at: [[3946, 1338], [3953, 1348.5]], on: CORNER_ON },
  { id: 'sookdae_railrow', at: [[4008, 1393], [4010, 1411.7]], on: [3999, 1392] },
];
/** What of them stands outside the map's outlines at street level (../../places.ts boxAt). */
export const OUTSIDE: number[] = [
  // the slabs of both gates
  ...boxAt([3460.6, 1336.2], [3465.2, 1335.8], 0, 4.6, -1, 0, 3.6), ...boxAt([3479.4, 1334.6], [3483.2, 1334.3], 0, 3.8, -1, 0, 3.6), ...boxAt([3456.2, 1334.4], [3459.4, 1335.4], 0, 3.3, -1, 0, 2.6),
  ...boxAt([3429.4, 1356.8], [3424.5, 1357.4], 0, 4.9, -1, 0, 4), ...boxAt([3456.2, 1354], [3451.4, 1354.6], 0, 4.8, -1, 0, 4), ...boxAt([3423, 1357.6], [3419.2, 1357.2], 0, 3.8, -1, 0, 2.8), ...boxAt([3461, 1355.4], [3457.6, 1354.4], 0, 3.5, -1, 0, 2.8),
  // the stage of the round theatre's tiers, the round seat in the plaza, the café's drum by the gate
  3401, 1246, 0.3, 1.8, 6, 1.4, 3440.5, 1371.5, 0, 1.5, 1.5, 0.5, 3488.4, 1332, 0, 5.4, 2.6, 7,
  // the columns of the office hall's porch and of the long halls' doors stand within 2.3 m of their walls; the balustrades of the main stairs
  ...boxAt([3416.15, 1212.1], [3510.9, 1202.85], 36.2, 36.8, 14, 25, 1.2), ...boxAt([3416.15, 1212.1], [3510.9, 1202.85], 53.6, 54.2, 14, 25, 1.2),
];
