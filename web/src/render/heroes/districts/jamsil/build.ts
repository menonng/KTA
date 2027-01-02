// 잠실: its hand-built buildings (docs/districts/jamsil.md).
import type { Kit } from '../../kit';
import glyphs from './glyphs.json';
import names from './names.json';
import { deck, lobby } from './inside';
import { mallEast, mallWest } from './malls';
import { crown, tower } from './tower';

export { glyphs, names };
export const BUILD: Record<string, (k: Kit) => void> = {
  jamsil_tower: tower,
  jamsil_crown: crown,
  jamsil_lobby: lobby,
  jamsil_deck: deck,
  jamsil_mall_w: mallWest,
  jamsil_mall_e: mallEast,
};
