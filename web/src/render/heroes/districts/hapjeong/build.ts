// 합정·상수·망원: its hand-built buildings (docs/districts/hapjeong.md).
import type { Kit } from '../../kit';
import glyphs from './glyphs.json';
import names from './names.json';
import { blackBrick, stuccoCorner, wedgeHouse } from './houses';
import { mallCourt, mallHall } from './court';
import { mallEast, mallNorth, mallWest, officeTower } from './mall';
import { bandedSlab, terraceHouse } from './offices';
import { shrine } from './shrine';
import { soundHouse, soundOld } from './sound';
import { flatsN1, flatsN2, flatsS1, flatsS2, squareNorth, squareSouth } from './square';
import { chapel, graves, memorialHall, shrineRock } from './yanghwajin';

export { glyphs, names };
export const BUILD: Record<string, (k: Kit) => void> = {
  hapjeong_sound: soundHouse,
  hapjeong_old: soundOld,
  hapjeong_stucco: stuccoCorner,
  hapjeong_brick: blackBrick,
  hapjeong_wedge: wedgeHouse,
  hapjeong_mall_e: mallEast,
  hapjeong_mall_w: mallWest,
  hapjeong_mall_n: mallNorth,
  hapjeong_mall_office: officeTower,
  hapjeong_mall_court: mallCourt,
  hapjeong_mall_hall: mallHall,
  hapjeong_square_n: squareNorth,
  hapjeong_square_s: squareSouth,
  hapjeong_flats_n1: flatsN1,
  hapjeong_flats_n2: flatsN2,
  hapjeong_flats_s1: flatsS1,
  hapjeong_flats_s2: flatsS2,
  hapjeong_shrine: shrine,
  hapjeong_rock: shrineRock,
  hapjeong_chapel: chapel,
  hapjeong_memorial: memorialHall,
  hapjeong_graves: graves,
  hapjeong_slab: bandedSlab,
  hapjeong_terrace: terraceHouse,
};
