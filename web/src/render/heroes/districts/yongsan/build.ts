// 용산·삼각지·남영: its hand-built buildings (docs/districts/yongsan.md).
import type { Kit } from '../../kit';
import { cube } from './cube';
import { drum } from './drum';
import { beige, wave } from './flats';
import { blue, darkglass } from './glass';
import { longHall, maru, sunin21, sunin22 } from './electro';
import glyphs from './glyphs.json';
import { memorial } from './halls';
import { hangeul } from './hangeul';
import { oldClinic } from './oldclinic';
import { hotels } from './hotels';
import { mall } from './mall';
import { inside, overGround } from './mallin';
import { FLOORS } from './mallplan';
import { museum } from './museum';
import names from './names.json';
import { hotel, music } from './row';
import { gateLights, pavilion, teaHouse } from './pond';
import { spa } from './spa';
import { stepped } from './stepped';
import { steps } from './steps';
import { garden, north, south, west } from './roofs';
import { hallIn } from './hall';
import { squareOf } from './square';
import { pair } from './towers';
import { trackside } from './trackside';
import { lot, yardEdge, yardNorth, yardSouth, yardWest } from './yard';

export { glyphs, names };
export const BUILD: Record<string, (k: Kit) => void> = {
  yongsan_mall: mall,
  yongsan_drum: drum,
  yongsan_south: south,
  yongsan_garden: garden,
  yongsan_north: north,
  yongsan_west: west,
  yongsan_hall: hallIn,
  ...Object.fromEntries(FLOORS.map((f) => [`yongsan_in_${f.id}`, inside(f.id)])),
  yongsan_in_e1top: overGround,
  yongsan_square: squareOf,
  yongsan_yardnorth: yardNorth,
  yongsan_yardsouth: yardSouth,
  yongsan_yardwest: yardWest,
  yongsan_yardedge: yardEdge,
  yongsan_lot: lot,
  yongsan_steps: steps,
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
  yongsan_hangeul: hangeul,
  yongsan_clinic: oldClinic,
  yongsan_pavilion: pavilion,
  yongsan_gate: gateLights,
  yongsan_tea: teaHouse,
  yongsan_sunin: sunin21,
  yongsan_sunin22: sunin22,
  yongsan_longhall: longHall,
  yongsan_maru: maru,
};
