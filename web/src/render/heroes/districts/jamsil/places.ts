// 잠실: where its hand-built buildings stand (docs/districts/jamsil.md: photographs and measures).
import type { HeroPlace } from '../../places';
import { ON } from './pavements';

export const HEROES: HeroPlace[] = [
  // (555 m: it stands over the whole east of the map)
  { id: 'jamsil_tower', at: [[15636, 4947]], on: ON.tower, show: 7000 },
  { id: 'jamsil_crown', at: [[15636, 4947]], on: ON.tower, show: 7000 },
  // (the mall at its foot: the two blocks the map has)
  { id: 'jamsil_mall_w', at: [[15570, 4925]], on: ON.tower, show: 3000 },
  { id: 'jamsil_mall_e', at: [[15780, 4815]], on: ON.tower, show: 3000 },
  // (its two insides: only while one is in the tower or at its doors, each at its own height)
  { id: 'jamsil_lobby', at: [[15636, 4947]], on: ON.tower, show: 110 },
  { id: 'jamsil_deck', at: [[15636, 4947]], on: ON.tower, show: 110 },
];
export const OUTSIDE: number[] = [];
