// 서울역·숭례문·남대문시장·회현: its hand-built buildings (docs/districts/seoulstn.md).
import type { Kit } from '../../kit';
import glyphs from './glyphs.json';
import names from './names.json';
import { twinOffices } from './offices';
import { frames } from './frames';
import { chamber } from './chamber';
import { gold, headOffice, piers } from './gate';
import { marketCorner } from './market';
import { whiteBow } from './bow';
import { cityTower } from './city';
import { folded, hospitalTower, square } from './plaza';
import { police } from './police';
import { shell, twin } from './south';

export { glyphs, names };
export const BUILD: Record<string, (k: Kit) => void> = {
  seoulstn_square: square,
  seoulstn_police: police,
  seoulstn_hospital: hospitalTower,
  seoulstn_folded: folded,
  seoulstn_city: cityTower,
  seoulstn_shell: shell,
  seoulstn_twin: twin,
  seoulstn_gold: gold,
  seoulstn_offices: twinOffices,
  seoulstn_frames: frames,
  seoulstn_chamber: chamber,
  seoulstn_bank: headOffice,
  seoulstn_piers: piers,
  seoulstn_bow: whiteBow,
  seoulstn_market: marketCorner,
};
