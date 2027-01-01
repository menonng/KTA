// 영등포·문래·당산·대림: its hand-built buildings (docs/districts/ydp.md).
import type { Kit } from '../../kit';
import { fashionBlock, millOffice } from './crossing';
import { railStore } from './railstore';
import glyphs from './glyphs.json';
import names from './names.json';
import { oldBank } from './oldbank';
import { cinemaBlock, mallHotel, mallPodium, officeSouth } from './mall';
import { officeNorth } from './tower';
import { mallGarden } from './roofgarden';
import { brickBank } from './brickbank';
import { bendingWorks, brickBlock, brickCurve, brickRow } from './mullae';
import { cornerShop } from './cornershop';
import { departmentStore } from './store';
import { homeShop, twinWorks } from './broadcast';
import { clockMart, drumMart, golfNet, loopWorks } from './marts';

export { glyphs, names };
export const BUILD: Record<string, (k: Kit) => void> = {
  ydp_dept: departmentStore,
  ydp_mall: mallPodium,
  ydp_mallGarden: mallGarden,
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
  ydp_homeshop: homeShop,
  ydp_twin: twinWorks,
  ydp_drum: drumMart,
  ydp_clock: clockMart,
  ydp_golf: golfNet,
  ydp_loops: loopWorks,
};
