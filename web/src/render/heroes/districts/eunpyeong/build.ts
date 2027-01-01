// 은평: its hand-built buildings (docs/districts/eunpyeong.md).
import type { Kit } from '../../kit';
import { brickHeads } from './brickheads';
import { carPark } from './carpark';
import glyphs from './glyphs.json';
import { arcTower, bluePlaza, finBlock, gridTower } from './gupabal';
import { guHall } from './guhall';
import { office } from './guoffice';
import { hillLibrary } from './hilllibrary';
import { hospital } from './hospital';
import { library } from './library';
import { mall } from './mall';
import { museum } from './museum';
import { village } from './village';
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
  eunpyeong_gu: office,
  eunpyeong_guhall: guHall,
  eunpyeong_museum: museum,
  eunpyeong_library: library,
  eunpyeong_village: village,
  eunpyeong_hill: hillLibrary,
};
