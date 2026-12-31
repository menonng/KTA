// 은평(불광·연신내·응암)·상암·수색: its hand-built buildings (docs/districts/eunpyeong.md).
import type { Kit } from '../../kit';
import glyphs from './glyphs.json';
import names from './names.json';

export { glyphs, names };
export const BUILD: Record<string, (k: Kit) => void> = {};
