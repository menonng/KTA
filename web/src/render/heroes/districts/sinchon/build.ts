// 신촌·이대·충정로·독립문: its hand-built buildings (docs/districts/sinchon.md).
import type { Kit } from '../../kit';
import { greenHouse } from './chungjeong';
import { stoneGate } from './gate';
import { annexe, pensionHouse, terracotta, whiteBlock } from './avenue';
import { greenGlass } from './greenglass';
import { blueSeam, hotel, longBrown } from './crossing';
import { bankTower } from './bank';
import { stationMall } from './mall';
import { oldStation } from './railway';
import { newStation } from './newstation';
import { wardTower } from './hosptower';
import { forecourt } from './hospcourt';
import { cancer } from './hospcancer';
import { childrens } from './hospchild';
import { alumni, dental, medical, roundHall } from './hosphalls';
import { podium } from './hosppod';
import { bigStore, glassHall, redPipe } from './store';
import { bentHouse, policeAnnexe, policeMain, ribNorth, ribSouth } from './tongil';
import glyphs from './glyphs.json';
import names from './names.json';

export { glyphs, names };
export const BUILD: Record<string, (k: Kit) => void> = {
  sinchon_green: greenHouse,
  sinchon_gate: stoneGate,
  sinchon_oldstation: oldStation,
  sinchon_mall: stationMall,
  sinchon_station: newStation,
  sinchon_hotel: hotel,
  sinchon_bank: bankTower,
  sinchon_seam: blueSeam,
  sinchon_long: longBrown,
  sinchon_pension: pensionHouse,
  sinchon_white: whiteBlock,
  sinchon_glass: greenGlass,
  sinchon_terra: terracotta,
  sinchon_annexe: annexe,
  sinchon_hosp: podium,
  sinchon_hosp_tower: wardTower,
  sinchon_hosp_court: forecourt,
  sinchon_hosp_child: childrens,
  sinchon_hosp_cancer: cancer,
  sinchon_hosp_medical: medical,
  sinchon_hosp_round: roundHall,
  sinchon_hosp_dental: dental,
  sinchon_hosp_alumni: alumni,
  sinchon_store: bigStore,
  sinchon_store_hall: glassHall,
  sinchon_pipe: redPipe,
  sinchon_police: policeMain,
  sinchon_police_annexe: policeAnnexe,
  sinchon_rib_north: ribNorth,
  sinchon_rib_south: ribSouth,
  sinchon_bent: bentHouse,
};
