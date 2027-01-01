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
  { id: 'eunpyeong_museum', at: [[1108, -9182]], on: [1130.64, -9190.16] },
  { id: 'eunpyeong_library', at: [[248.9, -6824.8]], on: [226.3, -6815.83] },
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
  // library: the court on its wall, the five ivy posts, the cheeks of the stairs, the low walls of the forecourt
  209.103, -6813.809, -1.181, 8.8, 4.875, 3.2,
  211.403, -6819.465, -1.181, 0.7, 0.7, 7,
  212.619, -6816.505, -1.181, 0.7, 0.7, 7,
  213.835, -6813.545, -1.181, 0.7, 0.7, 7,
  215.051, -6810.585, -1.181, 0.7, 0.7, 7,
  216.267, -6807.625, -1.181, 0.7, 0.7, 7,
  204.275, -6825.232, -1.181, 0.14, 5.5, 1.3,
  213.699, -6802.292, -1.181, 0.14, 5.5, 1.3,
  212.482, -6826.894, -1.181, 5.0, 0.12, 1.3,
  224.806, -6800.052, -1.181, 5.5, 0.12, 1.3,
];
