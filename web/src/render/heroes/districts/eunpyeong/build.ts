// 은평: its hand-built buildings (docs/districts/eunpyeong.md).
import type { Kit } from '../../kit';
import { brickHeads } from './brickheads';
import glyphs from './glyphs.json';
import names from './names.json';

export { glyphs, names };
export const BUILD: Record<string, (k: Kit) => void> = {
  eunpyeong_heads: brickHeads,
};
