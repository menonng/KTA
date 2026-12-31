// 은평: where its hand-built buildings stand (docs/districts/eunpyeong.md: photographs and measures).
import type { HeroPlace } from '../../places';

export const HEROES: HeroPlace[] = [
  { id: 'eunpyeong_heads', at: [[-566.5, -8864.6]], on: [-580, -8863] },
  { id: 'eunpyeong_carpark', at: [[-560, -8930]], on: [-586, -8912] },
  { id: 'eunpyeong_plaza', at: [[-575, -8995]], on: [-586, -8974] },
  { id: 'eunpyeong_arc', at: [[-535.8, -8681.5]], on: [-570, -8690] },
  { id: 'eunpyeong_grid', at: [[-524.4, -8636]], on: [-568, -8636] },
  { id: 'eunpyeong_fins', at: [[-514, -8576]], on: [-520, -8593] },
  { id: 'eunpyeong_mall', at: [[-672, -8850], [-678.2, -8955.6]], on: [-612, -8965] },
  { id: 'eunpyeong_hospital', at: [[-813, -8440], [-913.6, -8456]], on: [-762, -8508] },
  { id: 'eunpyeong_gu', at: [[330, -5030], [295.6, -4994]], on: [325, -5000] },
  { id: 'eunpyeong_guhall', at: [[390, -5014]], on: [385, -4992] },
  { id: 'eunpyeong_museum', at: [[1108, -9182]], on: [1096, -9212] },
  { id: 'eunpyeong_library', at: [[248.9, -6824.8]], on: [216, -6812] },
  { id: 'eunpyeong_village', at: [[-1096, -5769]], on: [-1113, -5765] },
  { id: 'eunpyeong_hill', at: [[-1538, -3803]], on: [-1547, -3783.5] },
];
/** What of them stands outside the map's outlines at street level (../../places.ts boxAt). */
export const OUTSIDE: number[] = [
  // hill: the long leg of the children's room, west of the map's outline
  -1529.04, -3798.18, 0.816, 3.8, 4.3, 5,
  // library: the five posts before its court
  216.33, -6821.43, 0.39, 0.34, 0.34, 5.6,
  217.54, -6818.47, 0.39, 0.34, 0.34, 5.6,
  218.76, -6815.51, 0.39, 0.34, 0.34, 5.6,
  219.97, -6812.55, 0.39, 0.34, 0.34, 5.6,
  221.19, -6809.59, 0.39, 0.34, 0.34, 5.6,
];
