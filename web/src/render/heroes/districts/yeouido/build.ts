// 여의도: its hand-built buildings (docs/districts/yeouido.md).
import type { Kit } from '../../kit';
import glyphs from './glyphs.json';
import names from './names.json';
import { bellTower } from './belltower';
import { church } from './church';
import { egg, facets } from './facets';
import { blackHotel, ifc1, ifc2, ifc3 } from './finance';
import { gateNorth, gateSouth } from './gates';
import { twinEast, twinHall, twinWest } from './twins';
import { redA, redB, redHotel, store } from './redframe';
import { golden, museum } from './golden';

export { glyphs, names };
export const BUILD: Record<string, (k: Kit) => void> = {
  yeouido_golden: golden,
  yeouido_museum: museum,
  yeouido_facets: facets,
  yeouido_egg: egg,
  yeouido_ifc3: ifc3,
  yeouido_ifc1: ifc1,
  yeouido_ifc2: ifc2,
  yeouido_blackhotel: blackHotel,
  yeouido_gate_n: gateNorth,
  yeouido_gate_s: gateSouth,
  yeouido_reda: redA,
  yeouido_redb: redB,
  yeouido_store: store,
  yeouido_redhotel: redHotel,
  yeouido_twin_w: twinWest,
  yeouido_twin_e: twinEast,
  yeouido_twin_hall: twinHall,
  yeouido_church: church,
  yeouido_belltower: bellTower,
};
