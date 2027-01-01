// 광화문·세종대로·서촌·북촌: its hand-built buildings (docs/districts/gwanghwamun.md).
import type { Kit } from '../../kit';
import glyphs from './glyphs.json';
import names from './names.json';
import { cornerBlock } from './corner';
import { media } from './media';
import { dutyFree } from './dutyfree';
import { concord } from './concord';
import { hammer, hammerSquare } from './hammer';
import { historyCourt, historyMuseum } from './history';
import { heunghwamun } from './heunghwa';
import { hotel } from './hotel';
import { post, press } from './halls';
import { insurer } from './insurer';
import { stacks } from './stacks';
import { annex, bridge, court, wall } from './mofa';
import { church, doryeomHouse, pointTower } from './doryeom';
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
  gwanghwamun_doryeom: doryeomHouse,
  gwanghwamun_point: pointTower,
  gwanghwamun_church: church,
  gwanghwamun_annex: annex,
  gwanghwamun_bridge: bridge,
  gwanghwamun_court: court,
  gwanghwamun_wall: wall,
  gwanghwamun_hammer: hammer,
  gwanghwamun_hammeryard: hammerSquare,
  gwanghwamun_concord: concord,
  gwanghwamun_history: historyMuseum,
  gwanghwamun_heunghwa: heunghwamun,
  gwanghwamun_historycourt: historyCourt,
};
