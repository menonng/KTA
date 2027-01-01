// 을지로·명동·시청: where its hand-built buildings stand (docs/districts/euljiro.md: photographs and measures).
import type { HeroPlace } from '../../places';
import { CENTRE_ON, DUNA_ON, MUSOE_ON } from './pavements';

export const HEROES: HeroPlace[] = [
  { id: 'euljiro_bankHead', at: [[5391, -1018]], on: [5395, -996], show: 1500 },
  { id: 'euljiro_office', at: [[5436, -1094], [5418, -1088]], on: [5452, -1090], show: 1500 },
  { id: 'euljiro_silver', at: [[5445, -934], [5432, -917], [5443, -902]], on: [5466, -935], show: 1500 },
  { id: 'euljiro_net', at: [[5430, -859.5]], on: [5463, -861], show: 1500 },
  { id: 'euljiro_lines', at: [[5536, -920], [5584, -935]], on: [5514, -920], show: 1500 },
  { id: 'euljiro_fold', at: [[5520, -1018]], on: [5492, -1015], show: 1500 },
  { id: 'euljiro_hotel', at: [[5525, -1066]], on: [5507, -1062], show: 1500 },
  { id: 'euljiro_bone', at: [[5530, -1125]], on: [5504, -1125], show: 1500 },
  { id: 'euljiro_theatre', at: [[5184, -745]], on: [5190, -722] },
  { id: 'euljiro_drum', at: [[5228, -740]], on: [5222, -722] },
  { id: 'euljiro_curtain', at: [[5229, -703]], on: [5213, -707] },
  { id: 'euljiro_brick', at: [[5305, -778]], on: [5312, -750], show: 1200 },
  { id: 'euljiro_band', at: [[5333, -763]], on: [5337, -748] },
  { id: 'euljiro_tilt', at: [[5261, -1014]], on: [5240, -1000], show: 1500 },
  { id: 'euljiro_nethouse', at: [[5387, -1133]], on: [5384, -1110], show: 1500 },
  // 을지로입구 (section 10): the bank's head house, the pair over 청계천 and the hall between them, the steel maker's tower
  { id: 'euljiro_duna', at: [[4978, -1012], [5000, -1008]], on: DUNA_ON, show: 1800 },
  { id: 'euljiro_centreW', at: [[5240, -1104]], on: CENTRE_ON, show: 2000 },
  { id: 'euljiro_centreE', at: [[5291, -1090]], on: CENTRE_ON, show: 2000 },
  { id: 'euljiro_centreHall', at: [[5275, -1140]], on: CENTRE_ON, show: 1000 },
  { id: 'euljiro_musoe', at: [[5160, -1067], [5170, -1100], [5141, -1088]], on: MUSOE_ON, show: 1800 },
];
/** What of them stands outside the map's outlines at street level (../../places.ts boxAt). */
export const OUTSIDE: number[] = [
  // duna: troughs of box before its glass, the board, the piers of the white roof at the crossing (x, z, turn, half sizes, height)
  ...[[2.6, 8.6], [24.4, 29.2], [33.4, 37]].flatMap(([a, b]) => [4955 + (a + b) / 2, -990.2, 0, (b - a) / 2, 0.5, 0.9]), 4993.4, -989.2, 0.5, 0.55, 0.14, 3.9, 5008, -1012, 0.8, 0.3, 0.9, 4.6, 5002.6, -1004.6, 0.8, 0.3, 0.9, 4.6,
  // musoe: the bed of pines in the angle of its west side
  5134, -1083.2, 0, 3, 4.6, 1,
  // hotel: the round columns under its belt of glass, hedges along the avenue, the stack of slabs, cabinet, lamp and tub; at its back the
  // pier and column of the car park's way in, its boards
  ...[[5510.6, -1046.6], [5510.6, -1055], [5522, -1046.6], [5533.6, -1046.6], [5510.6, -1064], [5510.6, -1073], [5540.3, -1062.7]].flatMap(([x, z]) => [x, z, 0, 0.54, 0.54, 10]),
  ...[[5500.2, -1077, 1, 5, 0.7], [5500.2, -1063, 1, 5.6, 0.7], [5505.2, -1050.6, 0.75, 0.75, 3.5], [5529.4, -1047.4, 1, 0.5, 1.4], [5526.6, -1047.4, 1.3, 0.45, 0.9], [5539.65, -1053.7, 1.45, 0.6, 4], [5542.6, -1053.6, 0.1, 0.45, 2.3], [5542, -1063.5, 0.15, 0.4, 1.3]].flatMap(([x, z, a, b, h]) => [x, z, 0, a, b, h]),
  // boneTowers: the mounds of turf along the avenue, the house over the steps to the shops under it, the cobbler's box, the tower's board
  ...[[5503.7, -1139.5, 2.9, 4.9, 0.6], [5503.7, -1125.8, 2.9, 4.2, 0.6], [5503.7, -1109.7, 2.9, 8.1, 0.6], [5502.8, -1153, 2.4, 6, 2.6], [5496.6, -1096.2, 1.05, 1.9, 2.5], [5498.6, -1119, 0.1, 0.6, 2.3]].flatMap(([x, z, a, b, h]) => [x, z, 0, a, b, h]),
  // officeTower: its beds, the ramp, the bowls along the lane, gates folded up, its post and stone
  ...[[5451.4, -1099.2, 0, 1.7, 7.6, 0.9], [5451.4, -1114, 0, 1.7, 6.5, 0.9], [5448.2, -1124.2, 0, 2.6, 2.4, 0.9], [5448.65, -1070.2, 0.798, 1.1, 2.6, 0.9], [5445.4, -1063.1, 0.215, 5.1, 0.6, 1.9], [5452.1, -1076.6, 0, 1.05, 0.3, 1.35], [5449.6, -1128.4, 0.5, 1.05, 0.3, 1.35], [5455.2, -1116.25, 0, 0.15, 0.45, 4.6], [5442.8, -1066.7, 0, 1.1, 0.6, 1]].flat(),
  // tiltTower: walls of green before the avenue's front, the company's stone at its corner
  ...[[11, 18.6], [22.4, 28.2], [33.4, 42.4], [47.6, 61]].flatMap(([a, b]) => [5228.9 + (a + b) / 2, -999.55, 0, (b - a) / 2, 0.65, 0.62]), 5226.2, -1001.7, -0.13, 1.5, 0.2, 0.95,
  // netHouse: the walls of its ramp and the lid over them, the islands of green on its square
  5350.8 + 9, -1116 + 18.4, 0, 11, 0.2, 1.1, 5350.8 + 9, -1116 + 12.8, 0, 11, 0.2, 1.1, 5350.8 + 19.8, -1116 + 15.6, 0, 0.2, 3, 1.1, 5350.8 + 5.5, -1116 + 15.6, 0, 7.5, 3, 1.1,
  ...[[24.5, 8.6, 2, 1.5], [56.5, 7, 1.5, 1.2], [53.5, 15.5, 3, 1.7], [42.5, 17, 3.8, 1.9]].flatMap(([u, d, a, b]) => [5350.8 + u, -1116 + d, 0, a, b, 0.42]),
  // twinLines: the strip of green along its lobby
  5516.5, -941.9, 0, 0.6, 5, 0.8, 5516.5, -918.9, 0, 0.6, 13.5, 0.8,
  // bankHead: the rails of the court before its prow
  5442.5, -1015.5, 0, 6, 7.5, 1.15,
  // brickHotel: the part of its low front east of the map's outline, which is the tower's alone
  5318.6, -774.5, 0.237, 4.1, 12, 16,
  // its two long pots of bamboo by the drive; bandOffice: the board of lit panes by its steps
  5300.3, -750.1, 0.305, 0.65, 1.3, 0.55, 5325.4, -758, 0.305, 0.65, 1.3, 0.55, 5329.05, -748, 0.42, 0.4, 0.15, 2.5,
];
