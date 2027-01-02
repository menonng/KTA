// 보라매·대방동: where its hand-built buildings stand (docs/districts/boramae.md: photographs and measures).
import { boxAt, type HeroPlace } from '../../places';
import { ON } from './pavements';

export const HEROES: HeroPlace[] = [
  { id: 'boramae_salim', at: [[150, 4938], [134.5, 4926.9]], on: ON.salim, show: 900 },
  { id: 'boramae_salimyard', at: [[150, 4980], [140, 4963], [131, 4979.5], [98.3, 4993]], on: ON.salim, show: 900 },
  { id: 'boramae_salimtower', at: [[205, 4960]], on: ON.salim, show: 1000 },
  { id: 'boramae_air', at: [[-150, 5208]], on: ON.air, show: 1100 },
  { id: 'boramae_noodle', at: [[-592, 6712], [-584.7, 6736.5], [-581.8, 6746.5], [-588, 6687.9]], on: ON.noodle, show: 1100 },
  { id: 'boramae_noodletower', at: [[-520, 6649], [-523, 6626.8]], on: ON.tower, show: 1200 },
  { id: 'boramae_square', at: [[-604, 6661]], on: ON.square, show: 500 },
  { id: 'boramae_middle', at: [[-885, 6122]], on: ON.middle, show: 900 },
  { id: 'boramae_school', at: [[-290, 6160], [-286.9, 6168.4], [-281, 6145.5]], on: ON.school, show: 900 },
  { id: 'boramae_navy', at: [[-846, 5913], [-880, 5950]], on: ON.navy, show: 900 },
  { id: 'boramae_navyoffice', at: [[-736, 5794], [-733, 5806]], on: ON.office, show: 1100 },
  { id: 'boramae_navychurch', at: [[-801, 5785]], on: ON.church2, show: 800 },
  { id: 'boramae_corner', at: [[-585, 6318]], on: ON.corner, show: 800 },
  { id: 'boramae_church', at: [[-925, 5848]], on: ON.church, show: 800 },
];
/** What of them stands outside the map's outlines at street level (../../places.ts boxAt). */
export const OUTSIDE: number[] = [];
void boxAt;
