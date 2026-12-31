// 용산·삼각지·남영: its hand-built buildings (docs/districts/yongsan.md).
import type { Kit } from '../../kit';
import { cube } from './cube';
import glyphs from './glyphs.json';
import { mall } from './mall';
import names from './names.json';
import { pair, stepped } from './towers';

export { glyphs, names };
export const BUILD: Record<string, (k: Kit) => void> = {
  yongsan_mall: mall,
  yongsan_cube: cube,
  yongsan_stepped: stepped,
  yongsan_pair: pair,
};
