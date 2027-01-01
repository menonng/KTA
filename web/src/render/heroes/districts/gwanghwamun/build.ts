// 광화문·세종대로·서촌·북촌: its hand-built buildings (docs/districts/gwanghwamun.md).
import type { Kit } from '../../kit';
import glyphs from './glyphs.json';
import names from './names.json';
import { cornerBlock } from './corner';
import { media } from './cross';
import { dutyFree } from './dutyfree';
import { hotel } from './hotel';
import { post, press } from './halls';
import { insurer } from './insurer';
import { stacks } from './stacks';
import { govSlab, govTower, mission, museum, phoneEast, phoneWest } from './plaza';

export { glyphs, names };
export const BUILD: Record<string, (k: Kit) => void> = {
  gwanghwamun_gov: govSlab,
  gwanghwamun_gov2: govTower,
  gwanghwamun_museum: museum,
  gwanghwamun_mission: mission,
  gwanghwamun_phoneW: phoneWest,
  gwanghwamun_phoneE: phoneEast,
  gwanghwamun_press: press,
  gwanghwamun_post: post,
  gwanghwamun_media: media,
  gwanghwamun_duty: dutyFree,
  gwanghwamun_insurer: insurer,
  gwanghwamun_corner: cornerBlock,
  gwanghwamun_hotel: hotel,
  gwanghwamun_stacks: stacks,
};
