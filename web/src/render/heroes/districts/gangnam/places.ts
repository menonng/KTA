// 강남역·신논현: where its hand-built buildings stand (docs/districts/gangnam.md: photographs and measures).
import { boxAt, type HeroPlace } from '../../places';

export const HEROES: HeroPlace[] = [
  { id: 'gangnam_elec', at: [[8962, 6742], [8950, 6712]], on: [8921, 6646], show: 2600 },
  { id: 'gangnam_elecpod', at: [[8934, 6672]], on: [8921, 6646], show: 900 },
  { id: 'gangnam_life', at: [[8850, 6692], [8866, 6693]], on: [8836, 6658], show: 2200 },
  { id: 'gangnam_trade', at: [[8884, 6786]], on: [8876, 6762], show: 2200 },
  { id: 'gangnam_wave', at: [[8865, 6549]], on: [8876, 6582], show: 1800 },
  { id: 'gangnam_monaca', at: [[8745, 6616], [8749, 6632.1], [8770.4, 6621.7], [8764.7, 6599.2], [8726.6, 6633.3], [8716.6, 6608.4], [8710.3, 6616.1]], on: [8752, 6645], show: 1600 },
  { id: 'gangnam_lifebrick', at: [[8711, 5935], [8703.5, 5916.2], [8718.8, 5910.6], [8688.5, 5921.8]], on: [8700, 5898], show: 1600 },
  { id: 'gangnam_hive', at: [[8760, 5797]], on: [8766, 5816], show: 1200 },
  { id: 'gangnam_finance', at: [[9803, 6340]], on: [9790, 6296], show: 2600 },
];
/** What of them stands outside the map's outlines at street level (../../places.ts boxAt). */
export const OUTSIDE: number[] = [];
void boxAt;
