// 소공동: its hand-built places (docs/districts/sogong.md).
import type { Kit } from '../../kit';
import { bank, bankFront, bankTop } from './bank';
import { bankannex, bankhq } from './bankhq';
import { behind } from './behind';
import { court } from './court';
import { eastin, eastinLow } from './eastin';
import { financeCurve } from './fincurve';
import { grainTower } from './grain';
import { mainGate } from './gate';
import { gwangjang } from './gwangjang';
import { carpark, kal, kalwest } from './kal';
import { lattehotel, lattestore, storefront } from './latte';
import { latteoffice, luxe, young } from './luxe';
import { postTower } from './posttower';
import { resident } from './president';
import { annexe, heritage, mainstore } from './shinsegi';
import { rowhouses, rowtower, scales, studio } from './sogongro';
import { shrine } from './shrine';
import { bronze, corner, round, slab } from './towers';
import glyphs from './glyphs.json';
import names from './names.json';

export { glyphs, names };
export const BUILD: Record<string, (k: Kit) => void> = {
  sogong_shrine: shrine,
  sogong_court: court,
  sogong_gate: mainGate,
  sogong_eastin: eastin,
  sogong_eastin_low: eastinLow,
  sogong_gwangjang: gwangjang,
  sogong_corner: corner,
  sogong_slab: slab,
  sogong_round: round,
  sogong_bronze: bronze,
  sogong_behind: behind,
  sogong_bank: bank,
  sogong_banktop: bankTop,
  sogong_bankfront: bankFront,
  sogong_bankhq: bankhq,
  sogong_bankannex: bankannex,
  sogong_lattehotel: lattehotel,
  sogong_lattestore: lattestore,
  sogong_storefront: storefront,
  sogong_latteoffice: latteoffice,
  sogong_luxe: luxe,
  sogong_young: young,
  sogong_resident: resident,
  sogong_kal: kal,
  sogong_kalwest: kalwest,
  sogong_carpark: carpark,
  sogong_main: mainstore,
  sogong_annexe: annexe,
  sogong_heritage: heritage,
  sogong_row: rowhouses,
  sogong_shaft: rowtower,
  sogong_scales: scales,
  sogong_post: postTower,
  sogong_curve: financeCurve,
  sogong_grain: grainTower,
  sogong_studio: studio,
};
