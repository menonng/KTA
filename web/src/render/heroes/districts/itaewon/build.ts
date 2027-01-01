// 이태원·한남·녹사평: its hand-built buildings (docs/districts/itaewon.md).
import type { Kit } from '../../kit';
import glyphs from './glyphs.json';
import { whiteWave } from './hands';
import { brickFins } from './brickfins';
import { stairHelix } from './helix';
import { spiralHouse } from './spiral';
import { burrow } from './burrow';
import { goldHotel } from './goldhotel';
import { fold } from './fold';
import { drum } from './leeum';
import { rust } from './rust';
import { playhouse } from './playhouse';
import { junction } from './junction';
import { mosque } from './mosque';
import { dots, library } from './records';
import { vinyl } from './wax';
import { wardOffice } from './wardoffice';
import { coffeeWorks, craftHouse, diamondHall, pastryHouse } from './avenue';
import { hillCourt, hillHotel, hillPool } from './hill';
import names from './names.json';

export { glyphs, names };
export const BUILD: Record<string, (k: Kit) => void> = {
  itaewon_wave: whiteWave,
  itaewon_helix: stairHelix,
  itaewon_fins: brickFins,
  itaewon_spiral: spiralHouse,
  itaewon_burrow: burrow,
  itaewon_soyo: goldHotel,
  itaewon_drum: drum,
  itaewon_rust: rust,
  itaewon_fold: fold,
  itaewon_hall: playhouse,
  itaewon_yun: junction,
  itaewon_mosque: mosque,
  itaewon_ward: wardOffice,
  itaewon_music: library,
  itaewon_wax: vinyl,
  itaewon_punkt: dots,
  itaewon_hill: hillHotel,
  itaewon_craft: craftHouse,
  itaewon_pastry: pastryHouse,
  itaewon_works: coffeeWorks,
  itaewon_net: diamondHall,
  itaewon_hillcourt: hillCourt,
  itaewon_hillpool: hillPool,
};
