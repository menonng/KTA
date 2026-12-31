// 을지로·명동·시청: where its hand-built buildings stand (docs/districts/euljiro.md: photographs and measures).
import type { HeroPlace } from '../../places';

export const HEROES: HeroPlace[] = [
  { id: 'euljiro_bankHead', at: [[5391, -1018]], on: [5395, -996], show: 1500 },
  { id: 'euljiro_office', at: [[5436, -1094], [5418, -1088]], on: [5452, -1090], show: 1500 },
  { id: 'euljiro_silver', at: [[5445, -934]], on: [5466, -935], show: 1500 },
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
];
/** What of them stands outside the map's outlines at street level (../../places.ts boxAt). */
export const OUTSIDE: number[] = [
  // hotel: the round columns under its belt of glass
  ...[[5510.6, -1046.6], [5510.6, -1055], [5522, -1046.6], [5533.6, -1046.6], [5510.6, -1064], [5510.6, -1073]].flatMap(([x, z]) => [x, z, 0, 0.4, 0.4, 10]),
  // twinLines: the strip of green along its lobby
  5516.5, -917.7, 0, 0.6, 25, 0.8,
  // brickHotel: the part of its low front east of the map's outline, which is the tower's alone
  5318.6, -774.5, 0.237, 4.1, 12, 16,
];
