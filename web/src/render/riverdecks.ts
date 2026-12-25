// The bridges across the Han as the core lays them (kta_core::riverdeck): a height profile over the
// land from bank to bank, over the riverside parks as over the water. The decks themselves are drawn
// by render/hanriver.ts; the traffic (render/lanenet.ts) and render/overpass.ts ask here which roads
// they are and how the deck lies.
import { terrainT } from './terrain';

/** From this height on a deck is level across (kta_core::roadlevel::LEAN_IN, m). */
const LEAN_IN = 1.5;

/** What to add at (x, z) to the height `h` (over the land) of a deck's middle at (cx, cz): the deck
 *  is level across though the land under it falls at a slant (kta_core::roadlevel, `lean`). */
export function leanAt(cx: number, cz: number, x: number, z: number, h: number) {
  if (h <= 0) return 0;
  return Math.max(-h, (terrainT(cx, cz) - terrainT(x, z)) * Math.min(1, h / LEAN_IN));
}

export interface RiverDecks {
  /** By road index: the points and heights of its profile. */
  ways: Map<number, { pts: [number, number][]; y: number[] }>;
  /** The same for the other roads off the ground (approach viaducts, drawn by overpass.ts). */
  others: RiverDecks['ways'];
  /** Game.river_piers(): x, z, direction x, z, deck half width, deck height. */
  piers: Float32Array;
}

/** `levels` Game.road_levels(), `ids` Game.river_decks(), `piers` Game.river_piers(). */
export function riverDecks(levels: Float32Array, ids: ArrayLike<number>, piers: Float32Array): RiverDecks {
  const want = new Set(Array.from(ids)), ways: RiverDecks['ways'] = new Map(), others: RiverDecks['ways'] = new Map();
  for (let i = 0; i < levels.length; ) {
    const n = levels[i + 2];
    const pts: [number, number][] = [], y: number[] = [];
    for (let k = 0; k < n; k++) {
      pts.push([levels[i + 3 + k * 3], levels[i + 5 + k * 3]]);
      y.push(levels[i + 4 + k * 3]);
    }
    (want.has(levels[i]) ? ways : others).set(levels[i], { pts, y });
    i += 3 + n * 3;
  }
  return { ways, others, piers };
}
