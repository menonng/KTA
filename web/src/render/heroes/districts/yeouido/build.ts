// 여의도: its hand-built buildings (docs/districts/yeouido.md).
import type { Kit } from '../../kit';
import glyphs from './glyphs.json';
import names from './names.json';

export { glyphs, names };
export const BUILD: Record<string, (k: Kit) => void> = {};
