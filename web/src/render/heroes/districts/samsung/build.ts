// 삼성역·테헤란로·봉은사, the south-east of the map: its hand-built buildings (docs/districts/samsung.md).
import type { Kit } from '../../kit';
import glyphs from './glyphs.json';
import names from './names.json';
import { tradeTower } from './trade';

export { glyphs, names };
export const BUILD: Record<string, (k: Kit) => void> = {
  samsung_trade: tradeTower,
};
