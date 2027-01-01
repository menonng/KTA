// Who builds the first district, the streets round 홍대입구역 (places.ts HONGDAE).
import * as C from './corner';
import * as B from './hongik';
import { archTop } from './hongdae/archtop';
import { dottedBox } from './hongdae/dotted';
import { cinemaMall } from './hongdae/mall';
import { redCorner } from './hongdae/books';
import { squareGrid } from './hongdae/clinics';
import { palace156 } from './hongdae/palace';
import { oliveCorner } from './hongdae/olive';
import { stripeTower } from './hongdae/stripes';
import { leaningSpa } from './hongdae/spa';
import type { Kit } from './kit';
import * as A from './station';

export const BUILD: Record<string, (k: Kit) => void> = {
  waveHotel: A.waveHotel, yanghwa140: A.yanghwa140, redWrap: A.redWrap, palace156, ilex: C.ilex, oliveCorner,
  dottedBox, hoodTower: A.hoodTower, pierTower: C.pierTower, coffeeHall: C.coffeeHall, cinemaMall, squareGrid, stripeTower,
  coralBank: B.coralBank, gate: B.gate, beigeHotel: B.beigeHotel, brickHotel: B.brickHotel, foldedNet: B.foldedNet, archTop,
  braceTower: B.braceTower, redCorner, leaningSpa,
};
