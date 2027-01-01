// 종로·인사동·익선동: where its hand-built buildings stand (docs/districts/jongno.md: photographs and measures).
import type { HeroPlace } from '../../places';
import { EIGHT_ON, SEORIN_ON, TOWN_ON } from './pavements';

export const HEROES: HeroPlace[] = [
  { id: 'jongno_samil', at: [[5441, -1253]], on: [5441, -1237], show: 1800 },
  { id: 'jongno_louvre', at: [[5514, -1238], [5534, -1244], [5536, -1229], [5525, -1225.5]], on: [5505, -1225], show: 1400 },
  { id: 'jongno_bosingak', at: [[5135, -1381]], on: [5121, -1392], show: 700 },
  { id: 'jongno_pagoda', at: [[5534.6, -1576.8]], on: [5542, -1569], show: 600 },
  { id: 'jongno_palgak', at: [[5541.5, -1550]], on: [5545, -1540], show: 600 },
  { id: 'jongno_samilmun', at: [[5570, -1463.8]], on: [5570, -1456], show: 600 },
  { id: 'jongno_church', at: [[5320, -1980]], on: [5323, -1955], show: 1000 },
  { id: 'jongno_slab', at: [[5354, -1997]], on: [5358, -1978], show: 1400 },
  { id: 'jongno_arcade', at: [[5490, -1700], [5479, -1645], [5504, -1645], [5530, -1715]], on: [5490, -1615], show: 1500 },
  { id: 'jongno_ssamji', at: [[5250, -1888], [5244, -1869], [5238, -1864], [5218, -1881]], on: [5224, -1870], show: 600 },
  { id: 'jongno_letter', at: [[5632, -1238]], on: [5632, -1218], show: 700 },
  { id: 'jongno_mast', at: [[5460, -1738]], on: [5440, -1736], show: 1600 },
  { id: 'jongno_youth', at: [[5276, -1455], [5300, -1480]], on: [5276, -1442], show: 800 },
  { id: 'jongno_ribbon', at: [[5448, -1614]], on: [5466, -1626], show: 1200 },
  // 종각 (section 7): the tower over 청계천 and its garden, the two of 청진동
  { id: 'jongno_seorin', at: [[4837, -1383]], on: SEORIN_ON, show: 2200 },
  { id: 'jongno_garden', at: [[4838, -1343]], on: SEORIN_ON },
  { id: 'jongno_eight', at: [[4855, -1480]], on: EIGHT_ON, show: 1800 },
  { id: 'jongno_well', at: [[4886, -1470]], on: EIGHT_ON },
  { id: 'jongno_town', at: [[4795, -1500]], on: TOWN_ON, show: 1600 },
];
/** A box on the wall a to b (seen from outside, a on the left), as ../../places.ts `boxAt`, which this file is read before. */
function boxAt(a: [number, number], b: [number, number], u0: number, u1: number, d0: number, d1: number, h: number) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], u = (u0 + u1) / 2, d = (d0 + d1) / 2;
  return [a[0] + t[0] * u - t[1] * d, a[1] + t[1] * u + t[0] * d, Math.atan2(-t[1], t[0]), (u1 - u0) / 2, (d1 - d0) / 2, h];
}
/** What of them stands outside the map's outlines at street level (../../places.ts boxAt). */
export const OUTSIDE: number[] = [
  // seorin: the boxes of trees towards 종로, its garden (the little theatre's wall, the kiosk, the flagstaffs' bed)
  ...[3, 15, 27, 39, 50].flatMap((u) => boxAt([4811.4, -1366.7], [4862.7, -1366.3], u - 0.9, u + 0.9, -40.2, -38.4, 1)),
  ...Array.from({ length: 9 }, (_, i) => 3 + (i + 0.5) * 0.389).flatMap((a) => boxAt([4811.4, -1366.7], [4862.7, -1366.3], 11 + Math.cos(a) * 8.9 - 0.9, 11 + Math.cos(a) * 8.9 + 0.9, 20 + Math.sin(a) * 8.9 - 0.9, 20 + Math.sin(a) * 8.9 + 0.9, 3)),
  ...boxAt([4811.4, -1366.7], [4862.7, -1366.3], 36, 46, 27, 31, 3.2), ...boxAt([4811.4, -1366.7], [4862.7, -1366.3], 50, 55, 13.2, 16, 0.9),
  // eight's square: the hut over the well, the round beds
  ...boxAt([4831.9, -1451.3], [4880.8, -1451.3], 52.9, 57.1, -7.6, -3.4, 2.7), ...[[54, -15.5], [57.5, -20], [53, -24], [57.6, -29], [53.4, -34], [57.4, -39.5], [52.6, -44], [58, -46.5]].flatMap(([u, v]) => boxAt([4831.9, -1451.3], [4880.8, -1451.3], u - 1.5, u + 1.5, v - 1.3, v + 1.3, 1)),
  // town: trees in boxes, the racks
  ...[4, 15, 25, 38, 50, 60].flatMap((u) => boxAt([4764.9, -1466.4], [4825.2, -1466.2], u - 1, u + 1, 8.4, 10, 1)), ...boxAt([4764.9, -1466.4], [4825.2, -1466.2], 42.8, 46.8, 6.4, 7.6, 1),
  // samil: the wall and the bed of grass before its hall, the cheek of its steps
  ...boxAt([5421.6, -1242.3], [5461.3, -1241.6], 1.2, 33.8, 0, 2.95, 1),
  ...boxAt([5421.6, -1242.3], [5461.3, -1241.6], 33.8, 39.3, 0, 2.4, 1.3),
  // the church's pylons, steps and lantern stands
  ...boxAt([5312.3, -1960.95], [5332.85, -1964.3], 5.9, 14.9, 0, 3, 1.2),
  // the slab hall: its steps and the two beds
  ...boxAt([5342, -1982.7], [5371.9, -1989.5], 11.3, 19.3, 0, 2.6, 0.3), ...boxAt([5342, -1982.7], [5371.9, -1989.5], 1.2, 5.4, 1.5, 3, 1.2), ...boxAt([5342, -1982.7], [5371.9, -1989.5], 25, 29.4, 1.5, 3, 1.2),
  // bosingak: the steps of its terrace
  ...boxAt([5119.5, -1377.7], [5135.3, -1397.75], 10.2, 15.3, 0, 1.9, 0.8),
  // the arcade's west stairs: the posts under the landing, the lower half of each flight
  ...boxAt([5483.75, -1712.45], [5481.65, -1684.1], 9.2, 10, 2.2, 2.9, 5.2),
  ...boxAt([5483.75, -1712.45], [5481.65, -1684.1], 24.3, 25.1, 2.2, 2.9, 5.2),
  ...boxAt([5483.75, -1712.45], [5481.65, -1684.1], -1.1, 3.4, 1.5, 3.42, 2.4),
  ...boxAt([5483.75, -1712.45], [5481.65, -1684.1], 30.9, 35.4, 1.5, 3.42, 2.4),
];
