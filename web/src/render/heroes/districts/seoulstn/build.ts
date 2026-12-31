// 서울역·숭례문·남대문시장·회현: its hand-built buildings (docs/districts/seoulstn.md).
import type { Kit } from '../../kit';
import glyphs from './glyphs.json';
import names from './names.json';

export { glyphs, names };
export const BUILD: Record<string, (k: Kit) => void> = {};
