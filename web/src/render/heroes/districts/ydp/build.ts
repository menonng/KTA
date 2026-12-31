// 영등포·문래·당산·신도림·대림: its hand-built buildings (docs/districts/ydp.md).
import type { Kit } from '../../kit';
import glyphs from './glyphs.json';
import names from './names.json';

export { glyphs, names };
export const BUILD: Record<string, (k: Kit) => void> = {};
