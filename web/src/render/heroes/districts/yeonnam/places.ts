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
/** What of them stands outside the map's outlines at street level (../../places.ts boxAt). */
export const OUTSIDE: number[] = [];
