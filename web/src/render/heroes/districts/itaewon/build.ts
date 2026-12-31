// 이태원·한남·녹사평: its hand-built buildings (docs/districts/itaewon.md).
import type { Kit } from '../../kit';
import glyphs from './glyphs.json';
import names from './names.json';

export { glyphs, names };
export const BUILD: Record<string, (k: Kit) => void> = {};
