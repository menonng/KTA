// 여의도: its hand-built buildings (docs/districts/yeouido.md).
import type { Kit } from '../../kit';
import glyphs from './glyphs.json';
import names from './names.json';
import { bitdeulGarden, dotTower, homesA, homesB, homesC } from './bitdeul';
import { bellTower } from './belltower';
import { tvHall, tvMain, tvNew, tvSquare } from './broadcast';
import { stateBank } from './bankhq';
import { greenNorth, greenSouth, phoneTower, sailTower } from './southside';
import { church } from './church';
import { egg, facets } from './facets';
import { blackHotel, ifc1, ifc2, ifc3 } from './finance';
import { gateNorth, gateSouth } from './gates';
import { twinEast, twinHall, twinWest } from './twins';
import { pension, postTower, teachers } from './offices';
import { redA, redB, redHotel } from './redframe';
import { storeEast, storeFront } from './storefoot';
import { foodHall, PARTS1, stairs1 } from './storefood';
import { storeFall } from './storefall';
import { storeGarden } from './storegarden';
import { floor1, floor2, floor3, floor4, floor5, floor6, half } from './storegoods';
import { storeInside } from './storein';
import { storeLink } from './storelink';
import { storeRoof } from './storeroof';
import { storeShell } from './storeshell';
import { PARTS2, stairs2, youngFloor } from './storeyoung';
import { storePlaza, storeYard } from './storeyard';
import { exchange, exchangeNorth, exchangeTower, exchangeYard } from './exchange';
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
  ...Object.fromEntries([floor1, floor2, floor3, floor4, floor5, floor6].flatMap((f, i) => [[`yeouido_store_f${i + 1}a`, half(f, false)], [`yeouido_store_f${i + 1}b`, half(f, true)]])),
  yeouido_store_b1s: stairs1,
  ...Object.fromEntries(PARTS1.map((_, i) => [`yeouido_store_b1${'abcdefg'[i]}`, foodHall(i)])),
  yeouido_store_b2s: stairs2,
  ...Object.fromEntries(PARTS2.map((_, i) => [`yeouido_store_b2${'abcdef'[i]}`, youngFloor(i)])),
  yeouido_store_fall: storeFall,
  yeouido_store_garden: storeGarden,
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
  yeouido_anchor: dotTower,
  yeouido_bitdeul_a: homesA,
  yeouido_bitdeul_b: homesB,
  yeouido_bitdeul_c: homesC,
  yeouido_bitdeul_garden: bitdeulGarden,
  yeouido_pension: pension,
  yeouido_post: postTower,
  yeouido_teachers: teachers,
  yeouido_tv_main: tvMain,
  yeouido_tv_new: tvNew,
  yeouido_tv_hall: tvHall,
  yeouido_tv_square: tvSquare,
  yeouido_statebank: stateBank,
  yeouido_green_n: greenNorth,
  yeouido_green_s: greenSouth,
  yeouido_phone: phoneTower,
  yeouido_sail: sailTower,
  yeouido_krx: exchange,
  yeouido_krx_tower: exchangeTower,
  yeouido_krx_north: exchangeNorth,
  yeouido_krx_yard: exchangeYard,
};
