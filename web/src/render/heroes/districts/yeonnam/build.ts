// 연남·연희·홍대 나머지: its hand-built buildings (docs/districts/yeonnam.md).
import type { Kit } from '../../kit';
import glyphs from './glyphs.json';
import names from './names.json';

export { glyphs, names };
export const BUILD: Record<string, (k: Kit) => void> = {};
