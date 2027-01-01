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
  // (its floor is the top of the rock: land.ts ROCK_ON)
  { id: 'hapjeong_shrine', at: [[-1225, 1470], [-1221.9, 1437.5]], on: [-1220, 1448.7], show: 1500 },
  { id: 'hapjeong_rock', at: [[-1218, 1466], [-1221.9, 1437.5], [-1177.5, 1472.5], [-1173.5, 1429.6]], on: [-1220, 1448.7], show: 1500 },
  { id: 'hapjeong_chapel', at: [[-1246, 1194]], on: [-1246, 1211] },
  { id: 'hapjeong_memorial', at: [[-1305, 1362], [-1293, 1373], [-1289.4, 1377.4], [-1296.3, 1387.8], [-1286.3, 1369.5]], on: [-1297, 1374] },
  { id: 'hapjeong_graves', at: [[-1296, 1180]], on: [-1290, 1196], show: 700 },
  { id: 'hapjeong_slab', at: [[-1261, 901]], on: [-1254, 917], show: 2200 },
  { id: 'hapjeong_terrace', at: [[-151, 1382]], on: [-150, 1374], show: 1200 },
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
  // soundOld: the fenced bed before its tower, the small one by its door
  ...boxAt([-1516.65, 918.15], [-1531.05, 917.0], 9.8, 14.5, 0.9, 2.5, 1.1),
  ...boxAt([-1516.65, 918.15], [-1531.05, 917.0], 0.2, 3, 0.95, 1.7, 0.45),
  // shrine: what stands round it stands on the rock's terrace, which one cannot climb: the wall of the terrace, the rock
  ...boxAt([-1195.6, 1470.6], [-1176.6, 1436.6], 0, 39, -6, 0, 12), ...boxAt([-1226, 1479], [-1205.5, 1478.4], 0, 20.5, -8, 1, 14), -1226.7, 1473, 0, 12, 10, 16,
  // memorial: its terrace; slab: the beds of its forecourt
  ...boxAt([-1294.55, 1379.65], [-1287.6, 1374.4], -1, 9.5, 0.1, 6.4, 1), ...[[3, 18], [46, 61]].flatMap(([u, v]) => boxAt([-1284.45, 924], [-1222.35, 907], u, v, 2.6, 4.6, 0.6)),
  // mallCourt: its moving stairs and their landing's column, the leaf of water, two beds
  -1029.4, 699.55, 0, 5.2, 1.5, 4,
  -1037.4, 713.6, 0, 2.3, 9.3, 0.45,
  ...boxAt([-1049.3, 704], [-1047.9, 712.6], 0.3, 8.4, -0.55, 0.55, 0.6),
  ...boxAt([-1030.8, 726.9], [-1039.8, 726.9], 0.3, 8.7, -0.55, 0.55, 0.6),
  // mallHall: two beds at the lane
  ...boxAt([-965.1, 681.1], [-967.05, 674.8], 0.4, 5.4, 1.2, 2.1, 0.5),
  ...boxAt([-982.1, 695.45], [-975, 692.9], 0.6, 6.9, 1.2, 2.1, 0.5),
  // squareNorth: four beds along the avenue; squareSouth: three under its bands
  ...[5, 12, 19, 26].flatMap((u) => boxAt([-1157.4, 697.75], [-1166.4, 660.95], u - 1.3, u + 1.3, 2, 3.1, 0.5)),
  ...([[[-1208.15, 779.8], [-1224.95, 783.85]], [[-1149.1, 775.85], [-1156.65, 769.45]], [[-1166.6, 845.95], [-1156.4, 841.2]]] as [P2, P2][]).flatMap(([a, b]) => { const m = Math.hypot(b[0] - a[0], b[1] - a[1]) / 2; return boxAt(a, b, m - 1.5, m + 1.5, 1.5, 2.4, 0.5); }),
  // mallEast: the curved terrace of shops before the south-east tower
  ...boxAt([-1002, 757], [-971, 736], 2, 35, -11, 2.6, 12),
];
