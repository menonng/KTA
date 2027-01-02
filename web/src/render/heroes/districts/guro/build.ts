// 구로·문래·양평, the south-west of the map: its hand-built buildings (docs/districts/guro.md).
import type { Kit } from '../../kit';
import { centerBlock } from './center';
import { postSix, postThree, postTwo, queenTwo, wholesale } from './digital';
import glyphs from './glyphs.json';
import { byukTower, nsTower, sqTower } from './mullae';
import names from './names.json';
import { betaplex, ebig, innoplus, queenThree } from './yangpyeong';

export { glyphs, names };
export const BUILD: Record<string, (k: Kit) => void> = {
  guro_center: centerBlock,
  guro_byuk: byukTower,
  guro_ns: nsTower,
  guro_sq: sqTower,
  guro_beta: betaplex,
  guro_queen3: queenThree,
  guro_inno: innoplus,
  guro_ebig: ebig,
  guro_post2: postTwo,
  guro_post3: postThree,
  guro_post6: postSix,
  guro_queen2: queenTwo,
  guro_ware: wholesale,
};
