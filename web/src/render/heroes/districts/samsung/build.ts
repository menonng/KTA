// 삼성역·테헤란로·봉은사, the south-east of the map: its hand-built buildings (docs/districts/samsung.md).
import type { Kit } from '../../kit';
import glyphs from './glyphs.json';
import names from './names.json';
import { coex, gate, plaza, south } from './coex';
import { artium } from './media';
import { asem, dv, gg, hotel, ipark, midEast, midWest, parnas, steelEast, steelWest } from './towers';
import { beopwang, buddha, daeung, panjeon } from './temple';
import { tradeTower } from './trade';

export { glyphs, names };
export const BUILD: Record<string, (k: Kit) => void> = {
  samsung_trade: tradeTower,
  samsung_coex: coex,
  samsung_south: south,
  samsung_gate: gate,
  samsung_plaza: plaza,
  samsung_artium: artium,
  samsung_asem: asem,
  samsung_upark: ipark,
  samsung_helikon: parnas,
  samsung_grand: hotel,
  samsung_steel_e: steelEast,
  samsung_steel_w: steelWest,
  samsung_dv: dv,
  samsung_mid_e: midEast,
  samsung_mid_w: midWest,
  samsung_gg: gg,
  samsung_bong_hall: daeung,
  samsung_bong_loft: beopwang,
  samsung_bong_panjeon: panjeon,
  samsung_bong_buddha: buddha,
};
