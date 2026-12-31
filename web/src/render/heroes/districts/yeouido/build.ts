// 여의도: its hand-built buildings (docs/districts/yeouido.md).
import type { Kit } from '../../kit';
import glyphs from './glyphs.json';
import names from './names.json';
import { egg, facets } from './facets';
import { golden, museum } from './golden';

export { glyphs, names };
export const BUILD: Record<string, (k: Kit) => void> = {
  yeouido_golden: golden,
  yeouido_museum: museum,
  yeouido_facets: facets,
  yeouido_egg: egg,
};
