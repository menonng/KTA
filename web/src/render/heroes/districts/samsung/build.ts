// 삼성역·테헤란로·봉은사, the south-east of the map: its hand-built buildings (docs/districts/samsung.md).
import type { Kit } from '../../kit';
import glyphs from './glyphs.json';
import names from './names.json';
import { coex, gate, plaza, south } from './coex';
import { artium } from './media';
import { tradeTower } from './trade';

export { glyphs, names };
export const BUILD: Record<string, (k: Kit) => void> = {
  samsung_trade: tradeTower,
  samsung_coex: coex,
  samsung_south: south,
  samsung_gate: gate,
  samsung_plaza: plaza,
  samsung_artium: artium,
};
