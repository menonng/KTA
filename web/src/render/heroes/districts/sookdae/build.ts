// 청파동, the women's university and the mouth of its lane: its hand-built buildings (docs/districts/sookdae.md).
import type { Kit } from '../../kit';
import { cornerHouse, railRow } from './corner';
import glyphs from './glyphs.json';
import { glassHall, mainHall } from './main';
import names from './names.json';
import { adminHall, firmsHall, unionHall, westHalls } from './north';
import { artHall, centuryHall, foodHall, musicHall, ovalHall } from './south';
import { avenue, plaza } from './yards';

export { glyphs, names };
export const BUILD: Record<string, (k: Kit) => void> = {
  sookdae_main: mainHall,
  sookdae_glass: glassHall,
  sookdae_admin: adminHall,
  sookdae_union: unionHall,
  sookdae_west: westHalls,
  sookdae_firms: firmsHall,
  sookdae_avenue: avenue,
  sookdae_oval: ovalHall,
  sookdae_music: musicHall,
  sookdae_art: artHall,
  sookdae_century: centuryHall,
  sookdae_food: foodHall,
  sookdae_plaza: plaza,
  sookdae_corner: cornerHouse,
  sookdae_railrow: railRow,
};
