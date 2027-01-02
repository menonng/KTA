// 강남역·신논현: where its hand-built buildings stand (docs/districts/gangnam.md: photographs and measures).
import type { HeroPlace } from '../../places';
import { BEDS, BINS, POLES, STOPS, TUBS } from './spots';

export const HEROES: HeroPlace[] = [
  { id: 'gangnam_elec', at: [[8962, 6742]], on: [8921, 6646], show: 2600 },
  { id: 'gangnam_elecpod', at: [[8934, 6672]], on: [8921, 6646], show: 900 },
  { id: 'gangnam_life', at: [[8850, 6692], [8866, 6693]], on: [8836, 6658], show: 2200 },
  { id: 'gangnam_trade', at: [[8884, 6786]], on: [8876, 6762], show: 2200 },
  { id: 'gangnam_wave', at: [[8865, 6549]], on: [8876, 6582], show: 1800 },
  { id: 'gangnam_monaca', at: [[8745, 6616], [8749, 6632.1], [8770.4, 6621.7], [8764.7, 6599.2], [8726.6, 6633.3], [8716.6, 6608.4], [8710.3, 6616.1]], on: [8752, 6645], show: 1600 },
  { id: 'gangnam_lifebrick', at: [[8711, 5935], [8703.5, 5916.2], [8718.8, 5910.6], [8688.5, 5921.8]], on: [8700, 5898], show: 1600 },
  { id: 'gangnam_hive', at: [[8760, 5797]], on: [8766, 5816], show: 1200 },
  { id: 'gangnam_finance', at: [[9803, 6340]], on: [9790, 6296], show: 2600 },
  // (what stands along 강남대로's kerbs: no outline of the map is replaced)
  { id: 'gangnam_street', at: POLES.map(([x, z]) => [x, z] as [number, number]), on: [POLES[0][0], POLES[0][1]], show: 420 },
];
/** What of them stands outside the map's outlines at street level (../../places.ts boxAt). */
/** A point in a site's own axes (parts.ts frame, with the streets' direction here). */
const at = (o: [number, number], s: number, t: number): [number, number] => [o[0] + 0.3545 * s + 0.935 * t, o[1] + 0.935 * s - 0.3545 * t];
const YAW = Math.atan2(-0.935, 0.3545);
export const OUTSIDE: number[] = [
  // gangnam_elecpod: the lanterns of the square (town.ts LANTERNS)
  ...([[-31, 8], [-31, 16], [-31, 24], [-31, 32], [-31, 40], [-22, 12], [-22, 36], [-13, 22], [-13, 32]] as [number, number][]).flatMap(([s, t]) => [...at([8906.05, 6665.65], s, t), YAW, 0.55, 0.55, 6.5]),
  // gangnam_finance: the glass pyramid on its square (gfc.ts PYRAMID)
  ...at([9755.6, 6321.6], -10, 60), YAW, 4, 4, 5,
  // the street: media poles, beds, tubs, bins, the shelters' boards
  ...POLES.flatMap(([x, z, yaw]) => [x, z, yaw, 0.78, 0.27, 11]), ...BEDS.flatMap(([x, z, yaw]) => [x, z, yaw, 3.7, 0.62, 0.8]), ...TUBS.flatMap(([x, z, yaw]) => [x, z, yaw, 0.62, 0.62, 0.6]),
  ...BINS.flatMap(([x, z, yaw]) => [x + 0.35, z, yaw, 0.65, 0.3, 0.95]), ...STOPS.flatMap(([x, z, yaw]) => [x, z, yaw, 3.2, 0.12, 2.5]),
];
