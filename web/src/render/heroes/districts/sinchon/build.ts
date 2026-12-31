// 신촌·이대·충정로·독립문: its hand-built buildings (docs/districts/sinchon.md).
import type { Kit } from '../../kit';
import { greenHouse } from './chungjeong';
import { stoneGate } from './gate';
import { bankTower, blueSeam, hotel, longBrown } from './crossing';
import { newStation, oldStation, stationMall } from './railway';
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
};
