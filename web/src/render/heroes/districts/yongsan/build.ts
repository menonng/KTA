// 용산·삼각지·남영: its hand-built buildings (docs/districts/yongsan.md).
import type { Kit } from '../../kit';
import glyphs from './glyphs.json';
import { mall } from './mall';
import names from './names.json';

export { glyphs, names };
export const BUILD: Record<string, (k: Kit) => void> = {
  yongsan_mall: mall,
};
