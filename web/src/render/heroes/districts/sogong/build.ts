// 소공동: its hand-built places (docs/districts/sogong.md).
import type { Kit } from '../../kit';
import { behind } from './behind';
import { court } from './court';
import { eastin, eastinLow } from './eastin';
import { mainGate } from './gate';
import { gwangjang } from './gwangjang';
import { shrine } from './shrine';
import { bronze, corner, round, slab } from './towers';
import glyphs from './glyphs.json';
import names from './names.json';

export { glyphs, names };
export const BUILD: Record<string, (k: Kit) => void> = {
  sogong_shrine: shrine,
  sogong_court: court,
  sogong_gate: mainGate,
  sogong_eastin: eastin,
  sogong_eastin_low: eastinLow,
  sogong_gwangjang: gwangjang,
  sogong_corner: corner,
  sogong_slab: slab,
  sogong_round: round,
  sogong_bronze: bronze,
  sogong_behind: behind,
};
