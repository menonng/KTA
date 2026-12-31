// 여의도: where its hand-built buildings stand (docs/districts/yeouido.md: photographs and measures).
import type { HeroPlace } from '../../places';

export const HEROES: HeroPlace[] = [
  { id: 'yeouido_golden', at: [[1300, 4141], [1287.7, 4124.4], [1314.6, 4159.3]], on: [1236, 4084], show: 6000 },
  { id: 'yeouido_museum', at: [[1258, 4180], [1213.2, 4107]], on: [1218, 4093], show: 2500 },
  { id: 'yeouido_facets', at: [[-490.7, 3883.4]], on: [-520, 3918], show: 6000 },
  { id: 'yeouido_egg', at: [[-432, 3860.1]], on: [-398, 3895], show: 1500 },
  { id: 'yeouido_ifc3', at: [[35, 3569.5]], on: [22, 3545], show: 6000 },
  { id: 'yeouido_ifc1', at: [[54, 3462]], on: [28, 3440], show: 5000 },
  { id: 'yeouido_ifc2', at: [[-57.5, 3551.6]], on: [-72, 3518], show: 5000 },
  { id: 'yeouido_blackhotel', at: [[105, 3530]], on: [130, 3512], show: 5000 },
  { id: 'yeouido_gate_n', at: [[10, 3500]], on: [-14, 3503] },
  { id: 'yeouido_gate_s', at: [[-10, 3615]], on: [-8, 3642] },
  { id: 'yeouido_reda', at: [[154, 3387]], on: [110, 3355], show: 7000 },
  { id: 'yeouido_redb', at: [[211, 3341]], on: [172, 3310], show: 6000 },
  { id: 'yeouido_store', at: [[256, 3464], [233.4, 3432.5], [278.6, 3494.2]], on: [180, 3480], show: 3000 },
  { id: 'yeouido_redhotel', at: [[317.6, 3547.2]], on: [345, 3575], show: 4000 },
  { id: 'yeouido_twin_w', at: [[264.8, 3278.9]], on: [250, 3240], show: 5000 },
  { id: 'yeouido_twin_e', at: [[392, 3206.1]], on: [372, 3170], show: 5000 },
  { id: 'yeouido_twin_hall', at: [[325, 3238]], on: [308, 3200] },
  { id: 'yeouido_church', at: [[-200.5, 2910.3], [-182.3, 2947.3]], on: [-262, 2885], show: 2500 },
  { id: 'yeouido_belltower', at: [[-280, 2851.8], [-274.6, 2854.3]], on: [-262, 2862], show: 2500 },
];
/** What of them stands outside the map's outlines at street level (../../places.ts boxAt). */
export const OUTSIDE: number[] = [];
