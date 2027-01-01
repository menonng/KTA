// 상암 DMC: where its hand-built buildings stand (docs/districts/sangam.md: photographs and measures).
// The map's own buildings and streets stop short of this place (x -2880 in the north, -2540 in the south): none of these has an outline of the map's.
import { boxAt, type HeroPlace } from '../../places';
import { WALLS } from './outlines';
import { ON } from './pavements';

export const HEROES: HeroPlace[] = [
  { id: 'sangam_square', at: [[-3022, -2564]], on: ON.square, show: 700 },
  { id: 'sangam_streets', at: [[-2990, -2420]], on: ON.square, show: 1000 },
  { id: 'sangam_hq', at: [[-2975, -2595]], on: ON.hq, show: 1100 },
  { id: 'sangam_hqfoot', at: [[-2975, -2618]], on: ON.hq, show: 900 },
  { id: 'sangam_hqwhite', at: [[-2962, -2560]], on: ON.hq, show: 1000 },
  { id: 'sangam_prism', at: [[-2884, -2477]], on: ON.prism, show: 1100 },
  { id: 'sangam_shell', at: [[-3005, -2505]], on: ON.shell, show: 900 },
  { id: 'sangam_news', at: [[-2940, -2415]], on: ON.news, show: 1100 },
  { id: 'sangam_studios', at: [[-3093, -2634]], on: ON.studios, show: 1100 },
  { id: 'sangam_cube', at: [[-3062, -2400]], on: ON.cube, show: 1100 },
  { id: 'sangam_sail', at: [[-3150, -2445]], on: ON.sail, show: 1100 },
  { id: 'sangam_screen', at: [[-2989, -2335]], on: ON.screen, show: 1100 },
  { id: 'sangam_press', at: [[-2872, -2345]], on: ON.press, show: 1100 },
  { id: 'sangam_gallery', at: [[-2944, -2256]], on: ON.gallery, show: 800 },
  { id: 'sangam_park', at: [[-2912, -2292]], on: ON.press, show: 700 },
  { id: 'sangam_plot', at: [[-2825, -2412]], on: ON.garden, show: 700 },
  { id: 'sangam_garden', at: [[-2850, -2518]], on: ON.garden, show: 700 },
  { id: 'sangam_trees', at: [[-3000, -2300]], on: ON.square, show: 800 },
];
/** A building's walls as boxes 0.9 m thick, on the inside of its outline. */
const walls = (h: number, r: [number, number][]) => {
  const turn = r.reduce((s, p, i) => s + p[0] * r[(i + 1) % r.length][1] - r[(i + 1) % r.length][0] * p[1], 0) > 0;
  return r.flatMap((p, i) => { const q = r[(i + 1) % r.length], [a, b] = turn ? [q, p] : [p, q]; return boxAt(a, b, 0, Math.hypot(b[0] - a[0], b[1] - a[1]), -0.9, 0, h); });
};
const A: [number, number] = [-3007.8, -2474.05], B: [number, number] = [-3030.8, -2517.27];
/** What of them stands outside the map's outlines at street level (../../places.ts boxAt): here, all of it. */
export const OUTSIDE: number[] = [
  ...WALLS.flatMap(([h, r]) => walls(h, r)),
  // the posts under the head office, the cube and the showroom; the lattice and the posts of the prism
  ...[[3, -2], [13, -2], [23, -2], [33, -2], [3, -12]].flatMap(([u, d]) => boxAt([-2910.23, -2568.03], [-2941.3, -2595.2], u - 0.75, u + 0.75, d - 0.75, d + 0.75, 9)),
  ...[5, 14, 23, 32].flatMap((u) => [-4.5, -20].flatMap((d) => boxAt([-3073.93, -2357.96], [-3103.6, -2379.61], 36.7 - u - 1.2, 36.7 - u + 1.2, d - 1, d + 1, 6))),
  // the walls of the long garden before the studios
  ...[0, 1, 2, 3, 4, 5].flatMap((i) => boxAt([-3156.46, -2651.76], [-3061.4, -2575.4], 14 + i * 17, 26 + i * 17, 6, 11.5, 0.6)),
  // the egg: its glazed cut, and the shell down to where it leaves the ground
  ...boxAt(B, A, 1, 48, -3, -1.3, 8), ...boxAt(B, A, -1, 1.6, -14, 0, 5), ...boxAt(B, A, 47.4, 50, -14, 0, 5),
  // on the square: the plinth, the slab with posters, the booth, the long bed, the four tall posts
  -3017, -2548, 0, 3.6, 3.6, 0.34, ...boxAt([-3073.5, -2562.3], [-3079.5, -2557.4], 0, 8.3, -2.2, 0, 6.4), -3003.3, -2546.3, -0.63, 5, 2.2, 3.6, ...boxAt([-2983, -2466], [-2999, -2446], 0, 20, -3, 0, 0.6), ...[[-3074.5, -2568.2], [-3034, -2530], [-3012, -2588], [-2996, -2455]].flatMap(([x, z]) => [x, z, 0, 0.18, 0.18, 6]),
];
