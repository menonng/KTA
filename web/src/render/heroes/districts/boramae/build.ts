// 보라매·대방동: its hand-built buildings (docs/districts/boramae.md).
import type { Kit } from '../../kit';
import glyphs from './glyphs.json';
import names from './names.json';
import { air } from './air';
import { middle } from './middle';
import { navyChurch, navyHall, navyOffice } from './navy';
import { noodle, noodleSquare, noodleTower } from './noodle';
import { salim, salimTower, salimYard } from './salim';
import { school } from './school';
import { church, corner } from './street';

export { glyphs, names };
export const BUILD: Record<string, (k: Kit) => void> = {
  boramae_salim: salim,
  boramae_salimyard: salimYard,
  boramae_salimtower: salimTower,
  boramae_air: air,
  boramae_noodle: noodle,
  boramae_noodletower: noodleTower,
  boramae_square: noodleSquare,
  boramae_middle: middle,
  boramae_school: school,
  boramae_navy: navyHall,
  boramae_navyoffice: navyOffice,
  boramae_navychurch: navyChurch,
  boramae_corner: corner,
  boramae_church: church,
};
