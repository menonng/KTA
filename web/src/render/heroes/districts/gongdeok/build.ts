// 공덕·마포·애오개: its hand-built buildings (docs/districts/gongdeok.md).
import type { Kit } from '../../kit';
import { bands, mirror, soil } from './crossing';
import glyphs from './glyphs.json';
import names from './names.json';

export { glyphs, names };
export const BUILD: Record<string, (k: Kit) => void> = {
  gongdeok_soil: soil,
  gongdeok_mirror: mirror,
  gongdeok_bands: bands,
};
