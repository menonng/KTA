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
import { village as hanok } from './hanok';
import { GROUPS } from './hanokplan';
import { archive, bridge, gongyu, mirae, sangsang, yeonsu } from './innov';
import { bigStore, deptStore, yeonseo } from './shopsouth';
import { templeGate } from './templegate';
import { hospitalFront, mallFront, twintop } from './foothold';
import { landFrom } from './land';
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
  eunpyeong_mirae: mirae,
  eunpyeong_sangsang: sangsang,
  eunpyeong_yeonsu: yeonsu,
  eunpyeong_bridge: bridge,
  eunpyeong_gongyu: gongyu,
  eunpyeong_archive: archive,
  eunpyeong_gate: templeGate,
  eunpyeong_twintop: twintop,
  eunpyeong_hospfront: hospitalFront,
  eunpyeong_mallfront: (k) => mallFront(k, landFrom([-620, -9004])),
  eunpyeong_bigstore: bigStore,
  eunpyeong_nuri: deptStore,
  eunpyeong_yeonseo: (k) => yeonseo(k, 0),
  eunpyeong_yeonseohall: (k) => yeonseo(k, 1),
  ...Object.fromEntries(GROUPS.map((_, i) => [`eunpyeong_hanok${i}`, hanok(i)])),
};
