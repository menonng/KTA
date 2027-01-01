// 영등포·문래·당산·대림: its hand-built buildings (docs/districts/ydp.md).
import type { Kit } from '../../kit';
import { fashionBlock, millOffice, oldBank } from './crossing';
import { railStore } from './railstore';
import glyphs from './glyphs.json';
import names from './names.json';
import { cinemaBlock, mallHotel, mallPodium, officeNorth, officeSouth } from './mall';
import { brickBank } from './brickbank';
import { bendingWorks, brickBlock, brickCurve, brickRow } from './mullae';
import { cornerShop } from './cornershop';
import { departmentStore } from './store';

export { glyphs, names };
export const BUILD: Record<string, (k: Kit) => void> = {
  ydp_dept: departmentStore,
  ydp_mall: mallPodium,
  ydp_hotel: mallHotel,
  ydp_office: officeNorth,
  ydp_office2: officeSouth,
  ydp_cinema: cinemaBlock,
  ydp_station: railStore,
  ydp_fashion: fashionBlock,
  ydp_bank: oldBank,
  ydp_millOffice: millOffice,
  ydp_bending: bendingWorks,
  ydp_curve: brickCurve,
  ydp_block: brickBlock,
  ydp_row: brickRow,
  ydp_brickBank: brickBank,
  ydp_corner: cornerShop,
};
