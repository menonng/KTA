// 서울역·숭례문·남대문시장·회현: its hand-built buildings (docs/districts/seoulstn.md).
import type { Kit } from '../../kit';
import { farmNorth, farmSouth, nuriTower, pitSite, sawHouse, seaTower } from './tongil';
import glyphs from './glyphs.json';
import names from './names.json';
import { twinOffices } from './offices';
import { frames } from './frames';
import { chamber } from './chamber';
import { gold, headOffice, piers } from './gate';
import { marketCorner } from './market';
import { whiteBow } from './bow';
import { cityTower } from './city';
import { busStation, square as stationSquare, taxiIslands } from './square';
import { folded, hospitalTower, square } from './plaza';
import { police } from './police';
import { eastWing, mart, railOffice, tracks, westWing } from './complex';
import { deckOf, ktx, mall, north } from './station';
import { shell, twin } from './south';
import { westGate } from './westgate';
import { hallNorth, hallSouth, outlet } from './hallin';
import { gallery, restaurants } from './upstairs';
import { overTracks, platforms } from './trackside';

export { glyphs, names };
export const BUILD: Record<string, (k: Kit) => void> = {
  seoulstn_square: square,
  seoulstn_police: police,
  seoulstn_hospital: hospitalTower,
  seoulstn_folded: folded,
  seoulstn_city: cityTower,
  seoulstn_shell: shell,
  seoulstn_twin: twin,
  seoulstn_gold: gold,
  seoulstn_offices: twinOffices,
  seoulstn_frames: frames,
  seoulstn_chamber: chamber,
  seoulstn_bank: headOffice,
  seoulstn_piers: piers,
  seoulstn_bow: whiteBow,
  seoulstn_market: marketCorner,
  seoulstn_ktx: ktx,
  seoulstn_ktx_mall: mall,
  seoulstn_ktx_north: north,
  seoulstn_ktx_deck: deckOf,
  seoulstn_plaza: stationSquare,
  seoulstn_tracks: tracks,
  seoulstn_ktx_east: eastWing,
  seoulstn_ktx_west: westWing,
  seoulstn_westgate: westGate,
  seoulstn_mart: mart,
  seoulstn_railoffice: railOffice,
  seoulstn_busisland: busStation,
  seoulstn_taxiisland: taxiIslands,
  seoulstn_nuri: nuriTower,
  seoulstn_farmS: farmSouth,
  seoulstn_farmN: farmNorth,
  seoulstn_saw: sawHouse,
  seoulstn_sea: seaTower,
  seoulstn_pit: pitSite,
  seoulstn_in_south: hallSouth,
  seoulstn_in_north: hallNorth,
  seoulstn_in_outlet: outlet,
  seoulstn_in_gallery: gallery,
  seoulstn_in_food: restaurants,
  seoulstn_in_bridge: overTracks,
  seoulstn_in_platforms: platforms,
};
