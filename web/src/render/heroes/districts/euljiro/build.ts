// 을지로·명동·시청: its hand-built buildings (docs/districts/euljiro.md).
import type { Kit } from '../../kit';
import { bankHead } from './cross';
import { officeTower } from './office';
import { boneTowers } from './bone';
import { hotel } from './hotel';
import { foldedTower, netTower, twinLines } from './towers';
import { silverSlab } from './silver';
import { netHouse } from './slabs';
import { tiltTower } from './tilt';
import { bandOffice, brickHotel } from './royal';
import { curtainBank } from './curtain';
import { drumBank, theatre } from './myeong';
import { dunaHead } from './duna';
import { centreEast, centreHall, centreWest } from './centre';
import { musoe } from './musoe';
import glyphs from './glyphs.json';
import names from './names.json';

export { glyphs, names };
export const BUILD: Record<string, (k: Kit) => void> = {
  euljiro_bankHead: bankHead,
  euljiro_office: officeTower,
  euljiro_silver: silverSlab,
  euljiro_net: netTower,
  euljiro_lines: twinLines,
  euljiro_fold: foldedTower,
  euljiro_hotel: hotel,
  euljiro_bone: boneTowers,
  euljiro_theatre: theatre,
  euljiro_drum: drumBank,
  euljiro_curtain: curtainBank,
  euljiro_tilt: tiltTower,
  euljiro_brick: brickHotel,
  euljiro_band: bandOffice,
  euljiro_nethouse: netHouse,
  euljiro_duna: dunaHead,
  euljiro_centreW: centreWest,
  euljiro_centreE: centreEast,
  euljiro_centreHall: centreHall,
  euljiro_musoe: musoe,
};
