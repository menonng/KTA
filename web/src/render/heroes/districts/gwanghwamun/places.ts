// 광화문·세종대로·서촌·북촌: where its hand-built buildings stand (docs/districts/gwanghwamun.md: photographs and measures).
import type { HeroPlace } from '../../places';
import { boxAt } from './lib';

export const HEROES: HeroPlace[] = [
  { id: 'gwanghwamun_gov', at: [[4383, -1950]], on: [4404, -1950], show: 1600 },
  { id: 'gwanghwamun_gov2', at: [[4369, -1796]], on: [4396, -1796], show: 1600 },
  { id: 'gwanghwamun_museum', at: [[4617, -1840]], on: [4601, -1840] },
  { id: 'gwanghwamun_mission', at: [[4619, -1759]], on: [4603, -1759] },
  { id: 'gwanghwamun_phoneW', at: [[4621.5, -1644]], on: [4599, -1644], show: 1600 },
  { id: 'gwanghwamun_phoneE', at: [[4711, -1626]], on: [4688, -1606], show: 1600 },
  { id: 'gwanghwamun_press', at: [[4606, -1392]], on: [4592, -1390] },
  { id: 'gwanghwamun_post', at: [[4643, -1388]], on: [4643, -1412] },
  { id: 'gwanghwamun_media', at: [[4630, -1357]], on: [4630, -1343], show: 1600 },
  { id: 'gwanghwamun_duty', at: [[4470, -1359]], on: [4489, -1359], show: 1600 },
  { id: 'gwanghwamun_insurer', at: [[4474, -1512]], on: [4495, -1512], show: 1600 },
  { id: 'gwanghwamun_corner', at: [[4487, -1473]], on: [4495, -1473] },
  // (seven scraps of vanished houses, all marked 101 m)
  { id: 'gwanghwamun_hotel', at: [[4405.7, -1500.6], [4409.2, -1494.7], [4397.5, -1491], [4428.5, -1472], [4391, -1457], [4384, -1466], [4383, -1456.5]], on: [4415, -1450], show: 1600 },
  { id: 'gwanghwamun_stacks', at: [[4717, -1490], [4715, -1543]], on: [4695, -1500], show: 1600 },
];
/** What of them stands outside the map's outlines at street level (../../places.ts boxAt). */
export const OUTSIDE: number[] = [
  // museum: the bed before its posters, the bollards, the pole
  ...boxAt([4604.65, -1870.35], [4606.05, -1810.35], 13.8, 24.5, 0.1, 1.2, 1),
  ...boxAt([4604.65, -1870.35], [4606.05, -1810.35], 29.75, 30.05, 5.35, 5.65, 4),
  // phoneW: the plinth, which stands a metre out of the old wall, and its beds
  ...boxAt([4602.45, -1687.2], [4603.65, -1600.6], 0, 86.6, -0.6, 0.6, 5),
  ...boxAt([4602.45, -1687.2], [4603.65, -1600.6], 48.2, 55.5, 2.2, 3.2, 1),
  ...boxAt([4602.45, -1687.2], [4603.65, -1600.6], 60.8, 73.3, 2.2, 3.2, 1),
  // gov2: the two posts of the porch on the square
  ...boxAt([4389.5, -1816.95], [4391, -1775.15], 13, 13.8, 3.4, 4.2, 4.9),
  ...boxAt([4389.5, -1816.95], [4391, -1775.15], 28, 28.8, 3.4, 4.2, 4.9),
  // duty: the bed at its corner
  ...boxAt([4486, -1336.9], [4485, -1381.2], 1.5, 8.5, 1.2, 2.3, 1),
  // hotel: all of it (the map has seven scraps of old houses here)
  ...boxAt([4395.6, -1453.9], [4433.8, -1453.9], 2.2, 36, -43.9, -2.2, 24),
];
