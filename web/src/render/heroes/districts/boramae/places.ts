// 보라매·대방동: where its hand-built buildings stand (docs/districts/boramae.md: photographs and measures).
import { boxAt, type HeroPlace } from '../../places';
import { ON } from './pavements';

export const HEROES: HeroPlace[] = [
  { id: 'boramae_salim', at: [[150, 4938], [134.5, 4926.9]], on: ON.salim, show: 900 },
  { id: 'boramae_salimyard', at: [[150, 4980], [140, 4963], [131, 4979.5], [98.3, 4993]], on: ON.salim, show: 900 },
  { id: 'boramae_salimtower', at: [[205, 4960]], on: ON.salim, show: 1000 },
  { id: 'boramae_air', at: [[-150, 5208]], on: ON.air, show: 1100 },
];
/** What of them stands outside the map's outlines at street level (../../places.ts boxAt). */
export const OUTSIDE: number[] = [];
void boxAt;
