// 은평: its hand-built buildings (docs/districts/eunpyeong.md).
import type { Kit } from '../../kit';
import { brickHeads } from './brickheads';
import { carPark } from './carpark';
import glyphs from './glyphs.json';
import { arcTower, bluePlaza, finBlock, gridTower } from './gupabal';
import { hospital } from './hospital';
import { mall } from './mall';
import names from './names.json';

export { glyphs, names };
export const BUILD: Record<string, (k: Kit) => void> = {
  eunpyeong_heads: brickHeads,
  eunpyeong_carpark: carPark,
  eunpyeong_plaza: bluePlaza,
  eunpyeong_arc: arcTower,
  eunpyeong_grid: gridTower,
  eunpyeong_fins: finBlock,
  eunpyeong_mall: mall,
  eunpyeong_hospital: hospital,
};
