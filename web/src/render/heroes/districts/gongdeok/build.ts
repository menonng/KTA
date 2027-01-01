// 공덕·마포·애오개: its hand-built buildings (docs/districts/gongdeok.md).
import type { Kit } from '../../kit';
import { archClinics } from './arches';
import { blueBank } from './bluebank';
import { bands } from './bands';
import { soil } from './crossing';
import { court, prosecutors } from './courts';
import { blackBlock, clinics, gardenHotel } from './east';
import glyphs from './glyphs.json';
import names from './names.json';
import { mirror } from './mirror';
import { hub, whitePost } from './north';
import { riverHotel } from './river';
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
};
