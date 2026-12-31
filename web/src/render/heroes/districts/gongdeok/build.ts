// 공덕·마포·애오개: its hand-built buildings (docs/districts/gongdeok.md).
import type { Kit } from '../../kit';
import { bands, mirror, soil } from './crossing';
import { blackBlock, clinics, gardenHotel } from './east';
import glyphs from './glyphs.json';
import names from './names.json';
import { hub, whitePost } from './north';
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
};
