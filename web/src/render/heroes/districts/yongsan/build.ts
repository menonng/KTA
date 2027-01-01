// 용산·삼각지·남영: its hand-built buildings (docs/districts/yongsan.md).
import type { Kit } from '../../kit';
import { cube } from './cube';
import { beige, wave } from './flats';
import { blue, darkglass } from './glass';
import glyphs from './glyphs.json';
import { memorial } from './halls';
import { hotels } from './hotels';
import { mall } from './mall';
import { museum } from './museum';
import names from './names.json';
import { hotel, music } from './row';
import { spa } from './spa';
import { stepped } from './stepped';
import { pair } from './towers';
import { trackside } from './trackside';

export { glyphs, names };
export const BUILD: Record<string, (k: Kit) => void> = {
  yongsan_mall: mall,
  yongsan_cube: cube,
  yongsan_stepped: stepped,
  yongsan_pair: pair,
  yongsan_hotel: hotel,
  yongsan_darkglass: darkglass,
  yongsan_beige: beige,
  yongsan_blue: blue,
  yongsan_wave: wave,
  yongsan_music: music,
  yongsan_hotels: hotels,
  yongsan_memorial: memorial,
  yongsan_museum: museum,
  yongsan_spa: spa,
  yongsan_trackside: trackside,
};
