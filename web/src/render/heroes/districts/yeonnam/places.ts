// 연남·연희·홍대 나머지: where its hand-built buildings stand (docs/districts/yeonnam.md: photographs and measures).
import type { HeroPlace } from '../../places';

export const HEROES: HeroPlace[] = [
  { id: 'yeonnam_arcade', at: [[-643.2, -147.9]], on: [-654.5, -139.5] },
  { id: 'yeonnam_blue', at: [[-781.5, -331.8]], on: [-790, -334] },
  { id: 'yeonnam_bank', at: [[-765.2, -317.2]], on: [-774, -310.5] },
  { id: 'yeonnam_brick', at: [[-399, -316.5]], on: [-382.5, -309] },
  { id: 'yeonnam_zinc', at: [[-791, -465.5]], on: [-803.5, -463.5] },
  { id: 'yeonnam_granite', at: [[-209.5, -52]], on: [-217.5, -57] },
  { id: 'yeonnam_estate', at: [[-466.5, -447]], on: [-473.5, -449] },
  { id: 'yeonnam_grid', at: [[-434, -368]], on: [-429.5, -374.5] },
  { id: 'yeonnam_board', at: [[-690, -202]], on: [-695.5, -196.5] },
  { id: 'yeonnam_cloth', at: [[-481, -434]], on: [-482.5, -442.5] },
];
/** As places.ts `boxAt` (which this file cannot use: it is read first). */
function box(a: [number, number], b: [number, number], u0: number, u1: number, d0: number, d1: number, h: number) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], u = (u0 + u1) / 2, d = (d0 + d1) / 2;
  return [a[0] + t[0] * u - t[1] * d, a[1] + t[1] * u + t[0] * d, Math.atan2(-t[1], t[0]), (u1 - u0) / 2, (d1 - d0) / 2, h];
}

/** What of them stands outside the map's outlines at street level (../../places.ts boxAt). */
export const OUTSIDE: number[] = [
  // the bank: its bed and ramp, the landing with the steps, the pier and the cash machines' step
  ...box([-778.8, -321.05], [-765.45, -303.1], 0.1, 11.4, 0, 2.0, 1.1),
  ...box([-778.8, -321.05], [-765.45, -303.1], 11.4, 15.3, 0, 1.5, 0.8),
  ...box([-778.8, -321.05], [-765.45, -303.1], 15.0, 15.75, 0.9, 1.65, 4.3),
  ...box([-778.8, -321.05], [-765.45, -303.1], 16.3, 18.9, 0, 1.2, 0.42),
  // the granite café: its steps on three sides, pots and the board on legs in front of them, the two posts at the corner
  ...box([-214.05, -59.25], [-218.4, -52.9], 0, 4.75, 0, 0.67, 0.36),
  ...box([-209.4, -59.1], [-214.05, -59.25], 0, 4.65, 0, 0.67, 0.36),
  ...box([-201.15, -49.8], [-209.4, -59.1], 0, 12.4, 0, 0.67, 0.36),
  ...[1.45, 2.0, 4.35].flatMap((u) => box([-214.05, -59.25], [-218.4, -52.9], u - 0.27, u + 0.27, 0.68, 1.22, 0.7)),
  ...[0.55, 4.15].flatMap((u) => box([-209.4, -59.1], [-214.05, -59.25], u - 0.25, u + 0.25, 0.7, 1.2, 0.6)),
  ...[1.4, 3.1].flatMap((u) => box([-209.4, -59.1], [-214.05, -59.25], u - 0.08, u + 0.08, 2.12, 2.28, 0.85)),
  ...[0.4, 4.4, 8.4, 12].flatMap((u) => box([-201.15, -49.8], [-209.4, -59.1], u - 0.2, u + 0.2, 0.75, 1.15, 0.55)),
  // the board house: four pots at its piers, two posts at the sharp corner
  ...[3.95, 6.55, 9.4, 13.25].flatMap((u) => box([-697.9, -202.8], [-688.85, -192.6], 13.64 - u - 0.2, 13.64 - u + 0.2, 0.28, 0.68, 0.6)),
  ...[0.7, 2.1].flatMap((u) => box([-697.9, -202.8], [-688.85, -192.6], 13.64 - u - 0.08, 13.64 - u + 0.08, 1.42, 1.58, 0.8)),
];
