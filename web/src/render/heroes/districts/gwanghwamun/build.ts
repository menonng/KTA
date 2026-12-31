// 광화문·세종대로·서촌·북촌: its hand-built buildings (docs/districts/gwanghwamun.md).
import type { Kit } from '../../kit';
import glyphs from './glyphs.json';
import names from './names.json';

export { glyphs, names };
export const BUILD: Record<string, (k: Kit) => void> = {};
