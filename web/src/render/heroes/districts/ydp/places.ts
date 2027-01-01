// 영등포·문래·당산·대림: where its hand-built buildings stand (docs/districts/ydp.md: photographs and measures).
import type { HeroPlace } from '../../places';

/** A box on the wall a to b, as ../../places.ts has it (that file reads this one, so it cannot be asked for it). */
function boxAt(a: [number, number], b: [number, number], u0: number, u1: number, d0: number, d1: number, h: number) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], u = (u0 + u1) / 2, d = (d0 + d1) / 2;
  return [a[0] + t[0] * u - t[1] * d, a[1] + t[1] * u + t[0] * d, Math.atan2(-t[1], t[0]), (u1 - u0) / 2, (d1 - d0) / 2, h];
}

// The mall is one outline on the map (백화점, hotel, atrium, offices, cinema): its parts share these points, each first in its own, so
// they come and go together.
const MALL: [number, number][] = [[-1788, 4380], [-1890, 4400], [-1892, 4391], [-2006, 4410], [-1950, 4493], [-2010, 4470],
  // (small things of the forecourt the map draws two storeys high: stair heads, the hotel's canopy, glass tents)
  [-1922.8, 4377], [-1913, 4378.5], [-1917.3, 4377.9], [-1909, 4378.9], [-1911.3, 4368.2], [-1882, 4371], [-2026.5, 4377.8], [-2026.2, 4374.4], [-2025.6, 4367.3], [-2025.9, 4370.8], [-2024.5, 4362.3], [-2025.3, 4357.5],
  // (the canopy over the drive before the higher office tower)
  [-2034.5, 4412],
  // (the garden on its roof)
  [-1871, 4440]];
const part = (i: number): [number, number][] => [MALL[i], ...MALL.filter((_, j) => j !== i)];
export const HEROES: HeroPlace[] = [
  { id: 'ydp_dept', at: part(0), on: [-1757, 4368], show: 1500 },
  { id: 'ydp_mall', at: part(1), on: [-1888, 4368], show: 1500 },
  { id: 'ydp_mallGarden', at: part(MALL.length - 1), on: [-1888, 4368], show: 900 },
  { id: 'ydp_hotel', at: part(2), on: [-1888, 4368], show: 1500 },
  { id: 'ydp_office', at: part(3), on: [-1888, 4368], show: 1500 },
  { id: 'ydp_office2', at: part(4), on: [-1888, 4368], show: 1500 },
  { id: 'ydp_cinema', at: part(5), on: [-1888, 4368], show: 1500 },
  // (its two halves and the way between them are three buildings once the station's plan has cut the map's outline; the fourth is the older wing)
  { id: 'ydp_station', at: [[-1590, 4545], [-1646, 4580], [-1633, 4569], [-1495, 4557]], on: [-1600, 4500], show: 1500 },
  { id: 'ydp_fashion', at: [[-1755, 4430]], on: [-1721, 4420] },
  { id: 'ydp_bank', at: [[-1745, 4393]], on: [-1731, 4391] },
  { id: 'ydp_millOffice', at: [[-1861.9, 4469], [-1853.4, 4472.9], [-1866.9, 4478.4]], on: [-1860, 4481] },
  { id: 'ydp_bending', at: [[-2608, 4790]], on: [-2612, 4797], show: 700 },
  { id: 'ydp_curve', at: [[-2500, 4816]], on: [-2500, 4832] },
  { id: 'ydp_block', at: [[-2535, 4820]], on: [-2535, 4836], show: 900 },
  { id: 'ydp_row', at: [[-2553, 4818]], on: [-2560, 4826], show: 900 },
  { id: 'ydp_brickBank', at: [[-2583, 4775]], on: [-2590, 4789], show: 900 },
  { id: 'ydp_homeshop', at: [[-2890, 2200], [-2856.8, 2221]], on: [-2852, 2214], show: 1500 },
  { id: 'ydp_twin', at: [[-2397, 2928]], on: [-2415, 2950], show: 1500 },
  { id: 'ydp_drum', at: [[-3000, 3460]], on: [-3036, 3470], show: 1100 },
  { id: 'ydp_clock', at: [[-2602, 4314]], on: [-2676, 4320], show: 1100 },
  { id: 'ydp_golf', at: [[-2735, 4290], [-2740, 4318]], on: [-2712, 4300], show: 1100 },
  { id: 'ydp_loops', at: [[-3420, 4545], [-3401.5, 4566], [-3408.8, 4577.8], [-3455.5, 4539.5], [-3458.8, 4552.4], [-3419.4, 4594.3]], on: [-3432, 4600], show: 1200 },
  { id: 'ydp_corner', at: [[-2574, 4799.5]], on: [-2577, 4808], show: 600 },
];
/** What of them stands outside the map's outlines at street level (../../places.ts boxAt). */
export const OUTSIDE: number[] = [
  // ydp_homeshop: the trees and drums before its hall; ydp_twin: the beds on the street; ydp_clock: its beds; ydp_golf: the posts of its cage at the street
  ...[6, 16.4, 26.8, 37.2, 47.6].flatMap((u) => boxAt([-2868.1, 2234.9], [-2839.1, 2188.2], u - 0.2, u + 0.2, 5.2, 5.6, 3)), ...[10, 26, 74, 92].flatMap((u) => boxAt([-2459.35, 2913], [-2371.05, 2981.5], u, u + 7, 2.4, 4, 0.5)),
  ...[[2, 13], [24, 46]].flatMap(([a, b]) => boxAt([-2662.95, 4284.95], [-2672.15, 4361.3], a, b, 3.6, 5.6, 0.8)),
  // ydp_station: the posts of its two arcades and the shop under the glass
  ...Array.from({ length: 6 }, (_, i) => boxAt([-1588.1, 4516.7], [-1622.1, 4534.4], 1.4 + i * 7, 3.55 + i * 7, -1.7, -0.7, 6)).flat(),
  ...[0.4, 19.6, 27.6, 34.6].flatMap((u) => boxAt([-1629.9, 4545.2], [-1661.2, 4562.3], u, u + 1.1, -1.5, -0.4, 6)),
  // ydp_office: the posts of the canopy over the drive
  ...[12.7, 24.2].flatMap((u) => boxAt([-2026.35, 4393.9], [-2028.75, 4420.9], u - 0.5, u + 0.5, 5.9, 6.9, 5)), ...boxAt([-2026.35, 4393.9], [-2028.75, 4420.9], 10.6, 25.4, 7.5, 9.5, 0.6),
  // ydp_bank: the porch, its two beds, the tree, the bollards
  ...boxAt([-1734.7, 4399.7], [-1742.4, 4379.5], 9.4, 12.6, 0, 1.4, 3.9), ...boxAt([-1734.7, 4399.7], [-1742.4, 4379.5], 0.2, 4.1, 0.35, 1.5, 0.45),
  ...boxAt([-1734.7, 4399.7], [-1742.4, 4379.5], 17.7, 18.9, 0.35, 1.5, 0.45), ...boxAt([-1734.7, 4399.7], [-1742.4, 4379.5], 1.55, 1.85, 2.45, 2.75, 3),
  ...[0, 1, 2, 3, 4, 5].flatMap((i) => boxAt([-1734.7, 4399.7], [-1742.4, 4379.5], 3.8 + i * 2.5, 4 + i * 2.5, 3, 3.2, 0.78)),
  // ydp_corner: the drinks machine and the table before the shop
  ...boxAt([-2580.5, 4804.05], [-2571.1, 4801], 0, 0.95, 0.75, 1.5, 1.85),
  ...boxAt([-2580.5, 4804.05], [-2571.1, 4801], 6, 7.2, 0.65, 1.85, 0.76),
  ...boxAt([-2580.5, 4804.05], [-2571.1, 4801], 1.5, 3.56, 0, 0.62, 0.95),
  // ydp_bending: the sheaf of hoops, the frame of rails and the bin at its end
  ...boxAt([-2616, 4788.95], [-2604.4, 4796.4], 4.1, 6.6, 0.05, 1, 2.2),
  ...boxAt([-2604.4, 4796.4], [-2600.95, 4792.6], 0.45, 4.5, 0.1, 0.85, 0.85),
  // ydp_row: the bundle on trestles
  ...boxAt([-2569.3, 4814.9], [-2544.5, 4829.7], 14.2, 19, 0.1, 0.85, 0.6),
  ...boxAt([-1561, 4509.3], [-1585.3, 4521.6], 5.6, 27.2, -9, -3, 5),
];
