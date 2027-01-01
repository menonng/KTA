// 연남·연희·홍대 나머지: its hand-built buildings (docs/districts/yeonnam.md).
import type { Kit } from '../../kit';
import { blueCorner, darkArcade } from './arcade';
import { slantBank } from './bank';
import { brickBlock } from './brick';
import { boardHouse } from './board';
import { gridGrey, orangeBrick, upholstery } from './crossings';
import { graniteCafe } from './granite';
import { zincFold } from './zinc';
import glyphs from './glyphs.json';
import names from './names.json';

export { glyphs, names };
export const BUILD: Record<string, (k: Kit) => void> = {
  yeonnam_arcade: darkArcade,
  yeonnam_blue: blueCorner,
  yeonnam_bank: slantBank,
  yeonnam_brick: brickBlock,
  yeonnam_zinc: zincFold,
  yeonnam_granite: graniteCafe,
  yeonnam_estate: orangeBrick,
  yeonnam_grid: gridGrey,
  yeonnam_board: boardHouse,
  yeonnam_cloth: upholstery,
};
