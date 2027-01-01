// 신촌·이대·충정로·독립문: where its hand-built buildings stand (docs/districts/sinchon.md: photographs and measures).
import { boxAt, type HeroPlace } from '../../places';

export const HEROES: HeroPlace[] = [
  { id: 'sinchon_green', at: [[3407, -466]], on: [3399.2, -479.6] },
  { id: 'sinchon_gate', at: [[2999.4, -1684.9]], on: [2988, -1692] },
  { id: 'sinchon_oldstation', at: [[1532.5, -247.9]], on: [1527, -234] },
  { id: 'sinchon_mall', at: [[1477.5, -280]], on: [1490, -236] },
  { id: 'sinchon_station', at: [[1550, -284]], on: [1548, -254] },
  { id: 'sinchon_hotel', at: [[3640, -869]], on: [3636, -884] },
  { id: 'sinchon_bank', at: [[3712, -948]], on: [3680, -945] },
  { id: 'sinchon_seam', at: [[3528.5, -1010.5]], on: [3548, -1025] },
  { id: 'sinchon_long', at: [[3600, -1055]], on: [3568, -1048] },
  { id: 'sinchon_pension', at: [[3442, -518]], on: [3418, -530] },
  { id: 'sinchon_white', at: [[3585, -786], [3567, -780]], on: [3552, -790] },
  { id: 'sinchon_glass', at: [[3575, -730]], on: [3535, -742] },
  { id: 'sinchon_terra', at: [[3327, -268]], on: [3292, -280] },
  { id: 'sinchon_annexe', at: [[977, 60]], on: [975, 30] },
  // the university hospital: one zero for the main building (hospland.ts HOSP_ON), one for what stands on 성산로 (ROAD_ON)
  { id: 'sinchon_hosp', at: [[1385, -570]], on: [1429, -507.6], show: 1600 },
  { id: 'sinchon_hosp_tower', at: [[1358, -530]], on: [1429, -507.6], show: 3200 },
  // (#685 of the map is a bed of trees)
  { id: 'sinchon_hosp_court', at: [[1318, -512], [1294.8, -519.8]], on: [1429, -507.6] },
  { id: 'sinchon_hosp_child', at: [[1348, -450], [1305.3, -453.8], [1344, -479.7], [1376.5, -444.7]], on: [1426, -478], show: 1400 },
  // (the map has its basement's roof and two lift shafts here)
  { id: 'sinchon_hosp_cancer', at: [[1160, -410], [1149, -408.2], [1203.5, -426.7], [1120, -390]], on: [1128, -384], show: 2200 },
  { id: 'sinchon_hosp_medical', at: [[1295, -387]], on: [1426, -478] },
  { id: 'sinchon_hosp_round', at: [[1228, -357]], on: [1426, -478] },
  { id: 'sinchon_hosp_dental', at: [[1433, -634]], on: [1427, -598] },
  { id: 'sinchon_hosp_alumni', at: [[1508, -600], [1482, -622]], on: [1494, -571] },
  // the department store on 신촌로터리, the round hall and the bridge behind it, the red pipe's square
  { id: 'sinchon_store', at: [[912, 130]], on: [905, 168], show: 2000 },
  { id: 'sinchon_store_hall', at: [[930, 88], [955.4, 77.1]], on: [925, 70] },
  { id: 'sinchon_pipe', at: [[992.2, 32.4], [983, 37]], on: [992, 36] },
  // 통일로 in 미근동: the police, two office towers, the bent apartment house
  { id: 'sinchon_police', at: [[3710, -669], [3726.5, -680]], on: [3742, -690], show: 1800 },
  { id: 'sinchon_police_annexe', at: [[3710, -741], [3733.9, -754], [3718, -726.5]], on: [3738, -752] },
  { id: 'sinchon_rib_north', at: [[3800, -607], [3815.4, -616.5]], on: [3818, -624], show: 1600 },
  { id: 'sinchon_rib_south', at: [[3806, -561]], on: [3824, -574], show: 1600 },
  { id: 'sinchon_bent', at: [[3765, -620]], on: [3782, -636] },
];
/** What of them stands outside the map's outlines at street level (../../places.ts boxAt). */
export const OUTSIDE: number[] = [
  // the steps before the green house's shops
  ...boxAt([3408.3, -491.65], [3394.65, -464.75], 0, 26.8, 0, 0.6, 0.5),
  // the gate's two piers and the stumps before it (nothing in the map there)
  ...boxAt([3002.17, -1689.71], [2996.63, -1680.09], 0, 3.1, -6.4, 0, 11),
  ...boxAt([3002.17, -1689.71], [2996.63, -1680.09], 8.0, 11.1, -6.4, 0, 11),
  ...boxAt([3002.17, -1689.71], [2996.63, -1680.09], 2.25, 3.65, -13.1, -11.7, 4.3),
  ...boxAt([3002.17, -1689.71], [2996.63, -1680.09], 7.45, 8.85, -13.1, -11.7, 4.3),
  // sinchon_bank: hedges, pines, benches, the flags' posts, the pylon, the low wall
  ...boxAt([3694.05, -948.55], [3699.6, -934.75], 0.3, 4.7, 3.55, 4.9, 1), ...boxAt([3694.05, -948.55], [3699.6, -934.75], 10.5, 14.1, 3.55, 4.9, 1), ...boxAt([3692.75, -958.25], [3694.05, -948.55], 0.7, 4.3, 3.55, 4.9, 1),
  ...[5.6, 8.8].flatMap((u) => boxAt([3694.05, -948.55], [3699.6, -934.75], u, u + 1.6, 3.1, 3.55, 0.47)), ...[6.6, 8.3].flatMap((u) => boxAt([3694.05, -948.55], [3699.6, -934.75], u - 0.3, u + 0.3, 5.1, 5.7, 9)),
  ...[[14.93, 4.6], [18.53, 2.4], [20.93, 4.4]].flatMap(([u, d]) => boxAt([3699.6, -934.75], [3709.85, -922.55], u - 0.25, u + 0.25, d - 0.25, d + 0.25, 8)), ...boxAt([3699.6, -934.75], [3709.85, -922.55], 7.4, 8.6, 5.44, 5.76, 3.3),
  ...boxAt([3699.6, -934.75], [3709.85, -922.55], 16.93, 23.93, 0.2, 1.2, 1.75),
  // the mall's square: lamps, young trees, benches, the bicycle rack, the table
  ...[60, 46, 31, 18.5].flatMap((m) => boxAt([1440.75, -244.5], [1509.65, -246.5], 68.93 - m - 0.15, 68.93 - m + 0.15, 4.55, 4.85, 4.8)),
  ...[55, 49.5, 42, 36, 28.5, 23].flatMap((m) => boxAt([1440.75, -244.5], [1509.65, -246.5], 68.93 - m - 0.15, 68.93 - m + 0.15, 3.75, 4.05, 5)),
  ...[39, 25.5].flatMap((m) => boxAt([1440.75, -244.5], [1509.65, -246.5], 68.93 - m, 68.93 - m + 1.7, 3.3, 3.75, 0.46)),
  ...boxAt([1440.75, -244.5], [1509.65, -246.5], 68.93 - 6.4, 68.93 - 2.6, 0.3, 2, 1), ...boxAt([1440.75, -244.5], [1509.65, -246.5], 68.93 - 34.8, 68.93 - 32.2, 1.1, 1.9, 0.75), ...boxAt([1440.75, -244.5], [1509.65, -246.5], 68.93 - 16.2, 68.93 - 15.5, 1.2, 1.7, 1),
  // the stair hall between the mall and the new station, with its two canopy posts
  ...boxAt([1509.9, -236.4], [1521.4, -236.4], 0, 11.5, -80, -2.3, 12),
  ...boxAt([1509.9, -236.4], [1521.4, -236.4], 0.5, 1.1, -1.3, -0.7, 6),
  ...boxAt([1509.9, -236.4], [1521.4, -236.4], 10.4, 11, -1.3, -0.7, 6),
  // the new station: tubs, benches, bicycles before its long wall
  ...[4.2, 14.2, 25.6, 31.6].flatMap((u) => boxAt([1531.85, -258.8], [1572.25, -260.15], u, u + 1.5, 3.2, 3.9, 1)), ...[7, 20].flatMap((u) => boxAt([1531.85, -258.8], [1572.25, -260.15], u, u + 1.8, 3.25, 3.7, 0.46)), ...boxAt([1531.85, -258.8], [1572.25, -260.15], 34.4, 37.6, 1.8, 3.5, 1),
  // the green glass office: brick beds, the vents, the pylon, benches
  ...boxAt([3558, -753.7], [3546.45, -726.05], 4.8, 9.6, 5.2, 6.6, 0.5), ...boxAt([3558, -753.7], [3546.45, -726.05], 13.4, 18.4, 5.2, 6.6, 0.5), ...boxAt([3558, -753.7], [3546.45, -726.05], 21.6, 27.4, 5.2, 6.6, 0.5),
  ...boxAt([3558, -753.7], [3546.45, -726.05], 0.8, 2.0, 4.6, 5.5, 1.5), ...boxAt([3558, -753.7], [3546.45, -726.05], 2.4, 3.6, 4.6, 5.5, 1.5), ...boxAt([3558, -753.7], [3546.45, -726.05], 10.95, 11.85, 5.7, 5.95, 3.4), ...boxAt([3558, -753.7], [3546.45, -726.05], 9.1, 10.9, 3.6, 4.05, 0.47), ...boxAt([3558, -753.7], [3546.45, -726.05], 18.1, 19.9, 3.6, 4.05, 0.47),
  // the two piers of the pension office's gateway
  ...boxAt([3437.65, -540.35], [3422.5, -509.6], 12.6, 15.4, 0, 1, 16),
  ...boxAt([3437.65, -540.35], [3422.5, -509.6], 19, 21.8, 0, 1, 16),
  // the strip of dotted glass on the annexe
  ...boxAt([994.2, 42.7], [974.35, 42.45], 0, 3.1, 0, 0.97, 20),
  // the old station house: the hooped rail along the way, the three posts of its lean-to
  ...boxAt([1522.65, -239.5], [1531.5, -239.5], -2.2, 16.8, 2.5, 2.75, 0.75),
  ...boxAt([1531.5, -242.9], [1539.7, -242.9], 2.5, 2.7, -0.1, 0.1, 2.8),
  ...boxAt([1531.5, -242.9], [1539.7, -242.9], 5.2, 5.4, -0.1, 0.1, 2.8),
  ...boxAt([1531.5, -242.9], [1539.7, -242.9], 8.1, 8.3, -0.1, 0.1, 2.8),
  // the hospital: the floor of its arcade; the halls and posts of its forecourt
  ...boxAt([1403, -489], [1449.95, -531.75], 7.4, 63.5, 0, 0.8, 1.5),
  1343.5, -491, 0, 14, 8.5, 6, ...[[1301, -515.6], [1314.4, -523.8], [1317.6, -514.6], [1309.6, -508]].flatMap(([x, z]) => [x, z, 0, 0.35, 0.35, 5]),
  ...[4, 12.5, 21, 29].flatMap((u) => boxAt([1339.8, -507.7], [1403, -489], u - 0.4, u + 0.4, 6.1, 6.9, 4.4)),
  // the cancer hospital (the map has only its basement): the glass hall, the ground floor of the long front, the posts of the wing and of the drive
  ...boxAt([1101.8, -401], [1108.36, -393.45], 3, 17.5, -34, -1, 27), ...boxAt([1101.8, -401], [1108.36, -393.45], 17.5, 23.4, -60, -23, 24), ...boxAt([1101.8, -401], [1108.36, -393.45], 23.4, 55, -68, -24.5, 24),
  ...[24, 36, 48, 62].flatMap((b) => boxAt([1101.8, -401], [1108.36, -393.45], 65.6, 66.4, -b - 0.4, -b + 0.4, 5)), ...[6, 12, 18].flatMap((a) => boxAt([1101.8, -401], [1108.36, -393.45], a - 0.26, a + 0.26, 4.4, 5, 5.6)),
  ...boxAt([1101.8, -401], [1108.36, -393.45], 41, 56.2, -20.5, -15, 0.8),
  // the bed before the dental hospital; planters before the store, the bridge's two legs, the pipe and its seats
  ...boxAt([1421.5, -595.4], [1445, -618], 0, 32.6, 0.2, 7, 0.8),
  ...[30, 33, 36, 39, 42].flatMap((u) => boxAt([877.5, 152.9], [925.2, 175.55], u - 0.8, u + 0.8, 2.3, 3.1, 0.8)), 950.6, 89, 0, 0.42, 0.42, 15, 956.4, 76, 0, 0.42, 0.42, 15,
  992.2, 32.4, 0.8, 1.45, 1.45, 5, 996.2, 29.4, 1.5, 1, 0.26, 0.5, 996.4, 36.8, 1.5, 1, 0.26, 0.5, 987, 39.6, 0.1, 1, 0.26, 0.5,
  // the police: the porch's posts, the flags, the clipped garden; the low walls before the two towers
  ...[29, 34.4, 40.8, 46.2].flatMap((u) => boxAt([3738.65, -643], [3701.35, -708.35], u - 0.22, u + 0.22, 7.2, 7.6, 5)), ...[14, 17, 20].flatMap((u) => boxAt([3738.65, -643], [3701.35, -708.35], u - 0.12, u + 0.12, 14.9, 15.1, 12)), ...boxAt([3738.65, -643], [3701.35, -708.35], 51, 73.6, 10.6, 14.4, 0.9),
  ...boxAt([3822.6, -600.3], [3805.95, -630.45], 2, 13.2, 2.5, 3, 1.25), ...boxAt([3829.6, -552.6], [3810.2, -586.2], 2, 15.4, 2.5, 3, 1.25),
];
