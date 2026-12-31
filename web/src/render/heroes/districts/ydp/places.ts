// 영등포·문래·당산·대림: where its hand-built buildings stand (docs/districts/ydp.md: photographs and measures).
import type { HeroPlace } from '../../places';

// The mall is one outline on the map (백화점, hotel, atrium, offices, cinema): its parts share these points, each first in its own, so
// they come and go together.
const MALL: [number, number][] = [[-1788, 4380], [-1890, 4400], [-1892, 4391], [-2006, 4410], [-1950, 4493], [-2010, 4470],
  // (small things of the forecourt the map draws two storeys high: stair heads, the hotel's canopy, glass tents)
  [-1922.8, 4377], [-1913, 4378.5], [-1917.3, 4377.9], [-1909, 4378.9], [-1911.3, 4368.2], [-1882, 4371], [-2026.5, 4377.8], [-2026.2, 4374.4], [-2025.6, 4367.3], [-2025.9, 4370.8], [-2024.5, 4362.3], [-2025.3, 4357.5]];
const part = (i: number): [number, number][] => [MALL[i], ...MALL.filter((_, j) => j !== i)];
export const HEROES: HeroPlace[] = [
  { id: 'ydp_dept', at: part(0), on: [-1757, 4368], show: 1500 },
  { id: 'ydp_mall', at: part(1), on: [-1888, 4368], show: 1500 },
  { id: 'ydp_hotel', at: part(2), on: [-1888, 4368], show: 1500 },
  { id: 'ydp_office', at: part(3), on: [-1888, 4368], show: 1500 },
  { id: 'ydp_office2', at: part(4), on: [-1888, 4368], show: 1500 },
  { id: 'ydp_cinema', at: part(5), on: [-1888, 4368], show: 1500 },
  { id: 'ydp_fashion', at: [[-1755, 4430]], on: [-1721, 4420] },
  { id: 'ydp_bank', at: [[-1745, 4393]], on: [-1731, 4391] },
  { id: 'ydp_millOffice', at: [[-1861.9, 4469], [-1853.4, 4472.9], [-1866.9, 4478.4]], on: [-1860, 4481] },
];
/** What of them stands outside the map's outlines at street level (../../places.ts boxAt). */
export const OUTSIDE: number[] = [];
