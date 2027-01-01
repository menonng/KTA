// 상암 DMC: its hand-built buildings (docs/districts/sangam.md).
import type { Kit } from '../../kit';
import glyphs from './glyphs.json';
import names from './names.json';
import { gallery } from './gallery';
import { hq, hqFoot, hqWhite } from './hq';
import { news } from './news';
import { cube, sail } from './nuri';
import { park, plot } from './park';
import { press } from './press';
import { prism } from './prism';
import { screen } from './screen';
import { shell } from './shell';
import { garden, square, streets, trees } from './square';
import { studios } from './studios';

export { glyphs, names };
export const BUILD: Record<string, (k: Kit) => void> = {
  sangam_hq: hq,
  sangam_hqfoot: hqFoot,
  sangam_hqwhite: hqWhite,
  sangam_studios: studios,
  sangam_shell: shell,
  sangam_square: square,
  sangam_prism: prism,
  sangam_news: news,
  sangam_cube: cube,
  sangam_sail: sail,
  sangam_screen: screen,
  sangam_press: press,
  sangam_gallery: gallery,
  sangam_garden: garden,
  sangam_park: park,
  sangam_plot: plot,
  sangam_streets: streets,
  sangam_trees: trees,
};
