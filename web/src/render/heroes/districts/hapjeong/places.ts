// 합정·상수·망원: where its hand-built buildings stand (docs/districts/hapjeong.md: photographs and measures).
import type { HeroPlace } from '../../places';

type P2 = [number, number];
/** A box on the wall a to b (../../places.ts boxAt; here because that file reads this one while it starts). */
function boxAt(a: P2, b: P2, u0: number, u1: number, d0: number, d1: number, h: number) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], u = (u0 + u1) / 2, d = (d0 + d1) / 2;
  return [a[0] + t[0] * u - t[1] * d, a[1] + t[1] * u + t[0] * d, Math.atan2(-t[1], t[0]), (u1 - u0) / 2, (d1 - d0) / 2, h];
}

export const HEROES: HeroPlace[] = [
  { id: 'hapjeong_sound', at: [[-1562, 949]], on: [-1566, 896], show: 1500 },
  { id: 'hapjeong_old', at: [[-1525, 933], [-1527, 951]], on: [-1524, 912] },
  { id: 'hapjeong_stucco', at: [[-730.2, 1167]], on: [-737.6, 1164.5] },
  { id: 'hapjeong_brick', at: [[-902.5, 638.5]], on: [-896, 646] },
  { id: 'hapjeong_wedge', at: [[-963.5, 1445]], on: [-955, 1450.5] },
  { id: 'hapjeong_mall_e', at: [[-1004, 714.5]], on: [-984, 764], show: 2600 },
  { id: 'hapjeong_mall_w', at: [[-1078.7, 692.5], [-1080, 660]], on: [-1112, 690], show: 2600 },
  { id: 'hapjeong_mall_n', at: [[-1019, 632.7]], on: [-1045, 635], show: 2600 },
  { id: 'hapjeong_mall_office', at: [[-1050, 785]], on: [-1015, 818], show: 2600 },
  { id: 'hapjeong_mall_court', at: [[-1033, 680], [-1055, 730]], on: [-1040, 720] },
  { id: 'hapjeong_mall_hall', at: [[-985, 680]], on: [-958, 690] },
  { id: 'hapjeong_square_n', at: [[-1172, 680]], on: [-1150, 680], show: 2300 },
  { id: 'hapjeong_square_s', at: [[-1168, 804]], on: [-1125, 830], show: 2300 },
  { id: 'hapjeong_flats_n1', at: [[-1235.3, 724.8]], on: [-1150, 725], show: 2200 },
  { id: 'hapjeong_flats_n2', at: [[-1228.2, 644.6]], on: [-1190, 612], show: 2200 },
  { id: 'hapjeong_flats_s1', at: [[-1129, 790]], on: [-1118, 800], show: 2200 },
  { id: 'hapjeong_flats_s2', at: [[-1190, 796]], on: [-1190, 765], show: 2200 },
  { id: 'hapjeong_shrine', at: [[-1225, 1470]], on: [-1172, 1450], show: 1500 },
];
/** What of them stands outside the map's outlines at street level (../../places.ts boxAt). */
const SOUND: [P2, P2] = [[-1534.1, 907.8], [-1601.2, 901.8]];
export const OUTSIDE: number[] = [
  // soundHouse (the map has no building there): its glazed hall, columns, two beds of pines, the gate house
  ...boxAt(...SOUND, 4, 58, -34, -9, 7),
  ...[[41, -3], [51.5, -3], [62, -3], [62, -14], [62, -25], [62, -37], [25, -7]].flatMap(([u, d]) => boxAt(...SOUND, u - 0.6, u + 0.6, d - 0.6, d + 0.6, 7)),
  ...boxAt(...SOUND, 25, 62, 2.2, 6, 0.75),
  ...boxAt(...SOUND, -1, 5, 2.6, 6, 0.75),
  ...boxAt(...SOUND, 6.9, 9.9, 0.1, 2.3, 2.5),
  // mallEast: the curved terrace of shops before the south-east tower
  ...boxAt([-1002, 757], [-971, 736], 2, 35, -11, 2.6, 12),
];
