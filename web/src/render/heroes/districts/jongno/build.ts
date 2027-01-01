// 종로·인사동·익선동: its hand-built buildings (docs/districts/jongno.md).
import type { Kit } from '../../kit';
import glyphs from './glyphs.json';
import names from './names.json';
import { brickChurch, slabHall } from './cheondo';
import { ribbonSlab, youthHall } from './blocks';
import { letterHall, mastTower } from './mids';
import { arcade } from './nakwon';
import { eightSquare, towerEight } from './eight';
import { bosingak, palgak, samilmun } from './old';
import { pagodaCase } from './pagoda';
import { seorin, seorinGarden } from './seorin';
import { rampCourt } from './ssamji';
import { jongnoTown } from './town';
import { louvreTower, samil } from './towers';

export { glyphs, names };
export const BUILD: Record<string, (k: Kit) => void> = {
  jongno_samil: samil,
  jongno_louvre: louvreTower,
  jongno_bosingak: bosingak,
  jongno_pagoda: pagodaCase,
  jongno_palgak: palgak,
  jongno_samilmun: samilmun,
  jongno_church: brickChurch,
  jongno_slab: slabHall,
  jongno_arcade: arcade,
  jongno_ssamji: rampCourt,
  jongno_letter: letterHall,
  jongno_mast: mastTower,
  jongno_youth: youthHall,
  jongno_ribbon: ribbonSlab,
  jongno_seorin: seorin,
  jongno_garden: seorinGarden,
  jongno_eight: towerEight,
  jongno_well: eightSquare,
  jongno_town: jongnoTown,
};
