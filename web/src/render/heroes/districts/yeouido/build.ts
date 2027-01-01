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
import { redA, redB, redHotel } from './redframe';
import { storeEast, storeFront } from './storefoot';
import { storeInside } from './storein';
import { storeLink } from './storelink';
import { storeRoof } from './storeroof';
import { storeShell } from './storeshell';
import { storePlaza, storeYard } from './storeyard';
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
  yeouido_store: storeShell,
  yeouido_store_roof: storeRoof,
  yeouido_store_in: storeInside,
  yeouido_store_front: storeFront,
  yeouido_store_east: storeEast,
  yeouido_store_link: storeLink,
  yeouido_store_yard: storeYard,
  yeouido_store_plaza: storePlaza,
  yeouido_redhotel: redHotel,
  yeouido_twin_w: twinWest,
  yeouido_twin_e: twinEast,
  yeouido_twin_hall: twinHall,
  yeouido_church: church,
  yeouido_belltower: bellTower,
};
