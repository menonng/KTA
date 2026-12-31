// 합정·상수·망원: its hand-built buildings (docs/districts/hapjeong.md).
import type { Kit } from '../../kit';
import glyphs from './glyphs.json';
import names from './names.json';
import { blackBrick, stuccoCorner, wedgeHouse } from './houses';
import { soundHouse, soundOld } from './sound';

export { glyphs, names };
export const BUILD: Record<string, (k: Kit) => void> = {
  hapjeong_sound: soundHouse,
  hapjeong_old: soundOld,
  hapjeong_stucco: stuccoCorner,
  hapjeong_brick: blackBrick,
  hapjeong_wedge: wedgeHouse,
};
