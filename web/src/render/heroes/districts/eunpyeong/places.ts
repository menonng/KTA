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
  // hill: the brick wall west of its base, the three piers of the old gate, the leaf and the fence beside the lane
  -1556.107, -3790.571, 0.646, 1.363, 0.135, 2.8,
  -1553.172, -3790.36, -0.544, 2.008, 0.135, 2.8,
  -1548.789, -3787.846, -0.506, 3.05, 0.135, 2.8,
  -1557.487, -3789.83, -0.445, 0.25, 0.22, 2.8,
  -1562.813, -3792.37, -0.445, 0.25, 0.22, 2.8,
  -1564.934, -3793.382, -0.445, 0.25, 0.22, 2.8,
  -1563.851, -3792.865, -0.445, 0.8, 0.04, 1.8,
  -1561.63, -3793.745, 1.145, 1.25, 0.05, 2,
  -1557.163, -3791.614, 1.106, 1.25, 0.05, 2,
  // hill: the cheeks of the outside stairs (the flight itself lies on the land)
  -1534.393, -3786.11, 1.065, 5.15, 0.13, 1.1,
  -1530.517, -3783.964, 1.065, 5.15, 0.13, 1.1,
  // hill: the rough retaining wall over the path
  -1514.725, -3802.77, 0.816, 4.15, 0.275, 1.6,
  // hill: the garden behind, where it stands over the land
  -1541.939, -3816.502, 2.951, 13.035, 4.0, 3,
  // library: the five posts before its court
  216.33, -6821.43, 0.39, 0.34, 0.34, 5.6,
  217.54, -6818.47, 0.39, 0.34, 0.34, 5.6,
  218.76, -6815.51, 0.39, 0.34, 0.34, 5.6,
  219.97, -6812.55, 0.39, 0.34, 0.34, 5.6,
  221.19, -6809.59, 0.39, 0.34, 0.34, 5.6,
];
