// 보라매·대방동: where its hand-built buildings stand (docs/districts/boramae.md: photographs and measures).
import { boxAt, type HeroPlace } from '../../places';
import { ON } from './pavements';

export const HEROES: HeroPlace[] = [
  { id: 'boramae_salim', at: [[150, 4938], [134.5, 4926.9]], on: ON.salim, show: 900 },
  { id: 'boramae_salimyard', at: [[150, 4980], [140, 4963], [131, 4979.5], [95, 4990]], on: ON.salim, show: 900 },
  { id: 'boramae_salimtower', at: [[205, 4960]], on: ON.salim, show: 1000 },
  { id: 'boramae_air', at: [[-150, 5208]], on: ON.air, show: 1100 },
  { id: 'boramae_noodle', at: [[-592, 6712], [-584.7, 6736.5], [-581.8, 6746.5], [-588, 6687.9]], on: ON.noodle, show: 1100 },
  { id: 'boramae_noodletower', at: [[-520, 6649], [-523, 6626.8]], on: ON.tower, show: 1200 },
  { id: 'boramae_square', at: [[-604, 6661]], on: ON.square, show: 500 },
  { id: 'boramae_middle', at: [[-885, 6122]], on: ON.middle, show: 900 },
  { id: 'boramae_school', at: [[-290, 6160], [-286.9, 6168.4], [-281, 6145.5]], on: ON.school, show: 900 },
  { id: 'boramae_navy', at: [[-846, 5913]], on: ON.navy, show: 900 },
  { id: 'boramae_navyoffice', at: [[-736, 5794], [-733, 5806]], on: ON.office, show: 1100 },
  { id: 'boramae_navychurch', at: [[-801, 5785]], on: ON.church2, show: 800 },
  { id: 'boramae_corner', at: [[-585, 6318]], on: ON.corner, show: 800 },
  { id: 'boramae_church', at: [[-925, 5848]], on: ON.church, show: 800 },
];
/** What of them stands outside the map's outlines at street level (../../places.ts boxAt). */
type P2 = [number, number];
const post = (a: P2, b: P2, u: number, d: number, r: number, h: number) => boxAt(a, b, u - r, u + r, d - r, d + r, h);
const AS: [P2, P2] = [[-150.2, 5244.6], [-142.7, 5221.9]], AN: [P2, P2] = [[-142.7, 5221.9], [-126.2, 5186.8]], NN: [P2, P2] = [[-560.4, 6682], [-634.5, 6704.1]], SQ: [P2, P2] = [[-644.2, 6658.5], [-571, 6637.5]], MS: [P2, P2] = [[-941.3, 6161.7], [-918.3, 6160.9]], MP: [P2, P2] = [[-940.5, 6079], [-840.5, 6075.69]], NE: [P2, P2] = [[-819.2, 5926], [-844.5, 5883.5]], NB: [P2, P2] = [[-889.5, 5969.6], [-845.5, 5943.4]], CW: [P2, P2] = [[-601.8, 6312.5], [-601.95, 6325]];
const PINES: [number, number][] = [[66, 4], [68.4, 6], [66.5, 12], [69, 14.6], [67, 21], [51.4, 4], [53.4, 6.6], [51.8, 11.6], [54, 14], [52, 16.4], [53.6, 20], [51.5, 24], [36, 4.2], [38.6, 6], [37, 12], [39.2, 15], [36, 21], [38.4, 24], [65.2, 25], [69.4, 23.6]];
export const OUTSIDE: number[] = [
  // the air force's hall: the feet of its ribs, the posts of its canopy, hedges, the big tree's ring
  ...[7.6, 15.2, 22.8, 30.4, 38].flatMap((u) => post(...AN, u, 2, 0.5, 4)), ...boxAt(...AN, 0, 38.8, 0, 1.4, 3), ...[15.3, 22.5].flatMap((u) => post(...AS, u, 5.4, 0.3, 4.4)), ...[[3, 12], [14, 24], [26, 33]].flatMap(([a, b]) => boxAt(...AN, a, b, 10.6, 11.6, 0.9)), ...boxAt(...AS, 1, 11, 10.6, 11.6, 0.9), ...post(...AN, 35.8, 8, 1.3, 0.35),
  // the head office: the posts of its canopy, hedges; the tower's street hedge; the square's pines, lamps and trees
  ...[23.1, 30.9].flatMap((u) => post(...NN, u, 6.05, 0.4, 4)), ...[3, 9.4, 34, 40.4, 46.8, 53.2, 59.6, 66].flatMap((u) => boxAt(...NN, u, u + 4, 0.7, 1.5, 0.9)),
  ...PINES.flatMap(([u, v]) => post(...SQ, u, v, 0.25, 5)), ...[[1, 0], [33, 0], [71, 0], [1, 27], [33, 27], [71, 27], [16, -2.2], [24, -2.2], [32, -2.2], [41, -2.2], [49, -2.2]].flatMap(([u, v]) => post(...SQ, u, v, 0.18, 5)), ...boxAt(...SQ, 2, 12, -4.6, -0.4, 0.7), ...boxAt(...SQ, 58, 70, -4.6, -0.4, 0.7),
  // the middle school: gate, wall, fence; the yard's canopy and its steps
  ...boxAt(...MS, -3.2, -1, -0.35, 0, 2.1), ...boxAt(...MS, -1, 6.6, -0.25, -0.12, 1.5), ...boxAt(...MS, 6.6, 10.6, -0.35, 0, 2.1), ...boxAt(...MS, 10.6, 20, -0.28, -0.12, 1.9), ...boxAt(...MP, 86.4, 91, 32, 62, 0.5),
  // the navy's hall: its pines and poles stand free; the brick hall's posts; the church's shell at its north end
  ...boxAt(...NE, 0, 49.5, 0, 0.9, 0.3), ...[34.7, 43.7].flatMap((u) => post(...NB, u, 5.7, 0.35, 4)), ...boxAt([-811.5, 5774.1], [-811.6, 5805.2], -2.4, 0, -10.5, 1, 6),
  // the corner block: the curved hood over its stair, the table under its awning
  ...boxAt(...CW, 0.6, 5.2, 0, 1.86, 1.1), ...boxAt(...CW, 8.3, 10.1, 1, 2.8, 0.75),
  // the church on the ramp: its retaining wall
  ...boxAt([-940.9, 5832.4], [-947, 5853.5], 0, 22, -0.5, 0, 1.4),
];
