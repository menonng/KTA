// 신촌·이대·충정로·독립문: its hand-built buildings (docs/districts/sinchon.md).
import type { Kit } from '../../kit';
import { greenHouse } from './chungjeong';
import { stoneGate } from './gate';
import glyphs from './glyphs.json';
import names from './names.json';

export { glyphs, names };
export const BUILD: Record<string, (k: Kit) => void> = {
  sinchon_green: greenHouse,
  sinchon_gate: stoneGate,
};
