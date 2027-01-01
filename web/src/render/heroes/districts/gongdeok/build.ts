// 공덕·마포·애오개: its hand-built buildings (docs/districts/gongdeok.md).
import type { Kit } from '../../kit';
import { archClinics } from './arches';
import { artFoyer, artHall, artWest, artWing } from './artcentre';
import { blueBank } from './bluebank';
import { bands } from './bands';
import { soil } from './crossing';
import { court, prosecutors } from './courts';
import { blackBlock, clinics, gardenHotel } from './east';
import glyphs from './glyphs.json';
import names from './names.json';
import { mirror } from './mirror';
import { hub, whitePost } from './north';
import { chemist, financeHouse, obeliskEast, obeliskWest, stripTower } from './road';
import { riverHotel } from './river';
import { castleEast, castleWest, metroTower, renaiTower } from './towers';
import { dawnStay, greenHub, noeul } from './west';

export { glyphs, names };
export const BUILD: Record<string, (k: Kit) => void> = {
  gongdeok_soil: soil,
  gongdeok_mirror: mirror,
  gongdeok_bands: bands,
  gongdeok_hub: hub,
  gongdeok_post: whitePost,
  gongdeok_noeul: noeul,
  gongdeok_greenhub: greenHub,
  gongdeok_dawn: dawnStay,
  gongdeok_black: blackBlock,
  gongdeok_clinics: clinics,
  gongdeok_garden: gardenHotel,
  gongdeok_court: court,
  gongdeok_pros: prosecutors,
  gongdeok_yeoul: riverHotel,
  gongdeok_bluebank: blueBank,
  gongdeok_arches: archClinics,
  gongdeok_strips: stripTower,
  gongdeok_obel_e: obeliskEast,
  gongdeok_obel_w: obeliskWest,
  gongdeok_finance: financeHouse,
  gongdeok_chemist: chemist,
  gongdeok_metro: metroTower,
  gongdeok_renai: renaiTower,
  gongdeok_castle_w: castleWest,
  gongdeok_castle_e: castleEast,
  gongdeok_artwing: artWing,
  gongdeok_arthall: artHall,
  gongdeok_artfoyer: artFoyer,
  gongdeok_artwest: artWest,
};
