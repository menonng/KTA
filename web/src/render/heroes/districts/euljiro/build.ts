// 을지로·명동·시청: its hand-built buildings (docs/districts/euljiro.md).
import type { Kit } from '../../kit';
import { bankHead } from './cross';
import glyphs from './glyphs.json';
import names from './names.json';

export { glyphs, names };
export const BUILD: Record<string, (k: Kit) => void> = {
  euljiro_bankHead: bankHead,
};
