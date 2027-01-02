// 강남역 사거리·강남대로·신논현: its hand-built buildings (docs/districts/gangnam.md).
import type { Kit } from '../../kit';
import glyphs from './glyphs.json';
import names from './names.json';
import { monaca } from './monaco';
import { waveTower } from './wave';
import { hive, lifeBrick } from './north';
import { financeTower } from './gfc';
import { street } from './street';
import { elecPodium, elecTower, lifeTower, tradeTower } from './town';

export { glyphs, names };
export const BUILD: Record<string, (k: Kit) => void> = {
  gangnam_elec: elecTower,
  gangnam_elecpod: elecPodium,
  gangnam_life: lifeTower,
  gangnam_trade: tradeTower,
  gangnam_wave: waveTower,
  gangnam_monaca: monaca,
  gangnam_lifebrick: lifeBrick,
  gangnam_hive: hive,
  gangnam_finance: financeTower,
  gangnam_street: street,
};
