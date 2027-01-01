// Phenology: what the trees and the grass of Seoul look like on a day of the year.
//
// Pure TypeScript (no rendering): render/seasonveg.ts turns the state into shader uniforms for the
// street-tree cards, the tree-pit grass, the park woods and lawns, the complexes' grass and the
// Han's willows. One state per tree kind (the street-tree card atlas cells of
// tools/asset-pipeline/build_species.mjs, plus the park woods' oak), and one for the grass.
//
// Sources (Korea Meteorological Administration normals, read by the research agent):
//   - Seoul cherry (왕벚나무) flowering: opening 8 April, full bloom 10 April on average
//     (여의도 윤중로 opening 6 April);
//   - autumn colour: starts about 27 October on average (a fifth of the leaves turned; four
//     fifths is the peak);
//   - first frost 28 October, last frost 26 March, first snow 20 November.
// Street trees of Seoul: ginkgo is the most common (about 35% in 2022), then London plane and
// zelkova. ESTIMATES (no source found): every leaf-out date and how long the leaves take to grow,
// 개나리/이팝 flowering, the ginkgo's colour peak, when each kind drops its leaves and how long
// litter lies, how many dry leaves the planes and oaks keep through the winter, and the grass's
// greening and browning dates. They are put in order round the dates above (leaf-out after the
// last frost; leaf fall after the first frost; ginkgo and maple turning a little after the
// zelkova; cherries turning first).
//
// The state on 28 November (the game's reference picture until now) is what the baked card atlas
// shows: no grown leaves (`leaf` 0), the baked late-November leaves in full (`nov` 1), no
// flowers, and next to no litter, so that day looks as it did before seasons came.

import { doyOf, YEAR } from './climate';

/** sRGB colour, 0..1 each. */
export type RGB = [number, number, number];

/** One tree kind on one day. */
export interface TreeState {
  /** Share of the season's leaves on the tree 0..1 (buds in spring, falling in autumn). */
  leaf: number;
  /** Size of those leaves 0..1 (bud to full). */
  size: number;
  /** Share of them that have turned their autumn colour 0..1. */
  turn: number;
  /** Share of the baked late-November leaves of the card atlas shown 0..1. */
  nov: number;
  /** Share of blossom 0..1 (cherry, 이팝). */
  flower: number;
  /** Fallen leaves or petals on the ground round the trunk 0..1. */
  litter: number;
  leafCol: RGB;
  autumnCol: RGB;
  flowerCol: RGB;
  litterCol: RGB;
}

export interface VegState {
  /** By kind: the street-tree card cells 0..7, then 8 the park woods' oak. */
  trees: TreeState[];
  /**
   * Grass greenness against the reference day: 0 on 28 November, up to 1 in full summer green,
   * down to -1 fully dormant (straw) in midwinter.
   */
  grass: number;
  /** Fresh spring green (1) against the deep summer green (0), for the grass tone. */
  grassFresh: number;
  /** Han riverside willows: leafiness 0..1 and their colour (multiplies their texture). */
  willow: number;
  willowCol: RGB;
}

/** The kinds, in card atlas order (kta_core species: ginkgo first). */
export const KINDS = ['ginkgo', 'plane', 'zelkova', 'fringe', 'cherry', 'pine', 'maple', 'other', 'oak'] as const;
export const N_KINDS = KINDS.length;

const hex = (h: number): RGB => [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255];
const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const sstep = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const mix = (a: RGB, b: RGB, k: number): RGB => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

/**
 * Dates on the "growing year" axis, which starts at day 200 (19 July) so that autumn, winter and
 * the next spring run on without a break: a day before 200 counts as day + 365.
 */
const SPLIT = 200;
const at = (month: number, day: number) => {
  const d = doyOf(month, day);
  return d < SPLIT ? d + YEAR : d;
};

interface Kind {
  /** Leaf-out begins, leaves full grown (estimates). */
  bud: number;
  full: number;
  /** A fifth turned, four fifths turned. */
  turnA: number;
  turnB: number;
  /** Leaf fall from the full crown to the last of the grown leaves. */
  fallA: number;
  fallB: number;
  /** The baked late-November leaves come in (as the grown ones go), go again, and the share kept over winter until spring. */
  novIn: [number, number];
  novOut: [number, number];
  novWinter: number;
  novGone: [number, number];
  /** Blossom: opening, full, petals falling from .. to (0 for none). */
  bloom?: [number, number, number, number];
  fresh: number;
  summer: number;
  dull: number;
  autumn: number;
  flowerCol?: number;
}

// Shared late-autumn timing: the grown leaves fall until about 25 November while the baked
// late-November leaves of the atlas come in, so that on the 28th only those are left.
const NOV_IN: [number, number] = [at(11, 16), at(11, 26)];

const K: Kind[] = [
  // 은행나무: late leaf-out; golden yellow, peaking early November (estimate); drops quickly after frost.
  { bud: at(4, 12), full: at(5, 8), turnA: at(10, 28), turnB: at(11, 8), fallA: at(11, 8), fallB: at(11, 25), novIn: NOV_IN, novOut: [at(11, 30), at(12, 10)], novWinter: 0, novGone: [0, 0], fresh: 0x9fbf4a, summer: 0x5f8a2e, dull: 0x6c8636, autumn: 0xe3ba2a },
  // 양버즘나무: latest leaf-out; dull ochre-brown; dry leaves and seed balls hang on through winter.
  { bud: at(4, 18), full: at(5, 18), turnA: at(10, 22), turnB: at(11, 15), fallA: at(11, 5), fallB: at(11, 26), novIn: NOV_IN, novOut: [at(12, 5), at(1, 10)], novWinter: 0.35, novGone: [at(4, 1), at(4, 25)], fresh: 0x94b552, summer: 0x4f7a2e, dull: 0x667a36, autumn: 0xa9803e },
  // 느티나무: early leaf-out; orange-russet from the KMA start date.
  { bud: at(4, 8), full: at(5, 2), turnA: at(10, 27), turnB: at(11, 6), fallA: at(11, 4), fallB: at(11, 24), novIn: NOV_IN, novOut: [at(11, 30), at(12, 12)], novWinter: 0, novGone: [0, 0], fresh: 0x9cbc54, summer: 0x4e7a2c, dull: 0x62783a, autumn: 0xb4642a },
  // 이팝나무: white blossom in mid-May (estimate).
  { bud: at(4, 14), full: at(5, 6), turnA: at(10, 26), turnB: at(11, 12), fallA: at(11, 6), fallB: at(11, 25), novIn: NOV_IN, novOut: [at(12, 1), at(12, 12)], novWinter: 0, novGone: [0, 0], bloom: [at(5, 6), at(5, 14), at(5, 20), at(5, 28)], fresh: 0xa0be56, summer: 0x557e34, dull: 0x667a3e, autumn: 0xb49a42, flowerCol: 0xf0efe4 },
  // 왕벚나무: blossom before the leaves (KMA: opens 8 April, full 10 April); turns first, bare by late November.
  { bud: at(4, 11), full: at(5, 5), turnA: at(10, 5), turnB: at(10, 25), fallA: at(10, 22), fallB: at(11, 15), novIn: NOV_IN, novOut: [at(11, 30), at(12, 10)], novWinter: 0, novGone: [0, 0], bloom: [at(4, 8), at(4, 10), at(4, 13), at(4, 21)], fresh: 0x9aa448, summer: 0x4a7432, dull: 0x5e6e34, autumn: 0xc4562c, flowerCol: 0xf4e1e7 },
  // 소나무: evergreen, the baked needles all year.
  { bud: 0, full: 0, turnA: 0, turnB: 1, fallA: 0, fallB: 0, novIn: [0, 0], novOut: [0, 0], novWinter: 1, novGone: [0, 0], fresh: 0, summer: 0, dull: 0, autumn: 0 },
  // 단풍나무: early leaf-out; red, peaking about 10 November (estimate).
  { bud: at(4, 6), full: at(4, 30), turnA: at(10, 28), turnB: at(11, 10), fallA: at(11, 10), fallB: at(11, 25), novIn: NOV_IN, novOut: [at(11, 30), at(12, 10)], novWinter: 0, novGone: [0, 0], fresh: 0xa8b850, summer: 0x4f8030, dull: 0x5a7a34, autumn: 0xbb2e1e },
  // 회화나무 and the rest: late leaf-out; yellow.
  { bud: at(4, 20), full: at(5, 18), turnA: at(10, 26), turnB: at(11, 10), fallA: at(11, 8), fallB: at(11, 25), novIn: NOV_IN, novOut: [at(12, 1), at(12, 12)], novWinter: 0, novGone: [0, 0], fresh: 0xa4c058, summer: 0x5a8434, dull: 0x6a8040, autumn: 0xc2b048 },
  // 참나무 of the park woods: brown; dry leaves stay on the young oaks through winter.
  { bud: at(4, 18), full: at(5, 15), turnA: at(10, 25), turnB: at(11, 12), fallA: at(11, 8), fallB: at(11, 26), novIn: NOV_IN, novOut: [at(12, 10), at(1, 20)], novWinter: 0.55, novGone: [at(4, 10), at(4, 30)], fresh: 0xa2b850, summer: 0x4a7030, dull: 0x5c6c34, autumn: 0x94683a },
];

/** Litter lies from the first falling leaves until it is swept, kept off by 28 November (see the header). */
const LITTER_END: [number, number] = [at(11, 20), at(11, 27)];

function tree(k: Kind, i: number, t: number): TreeState {
  const evergreen = i === 5;
  if (evergreen) {
    // (needles the year round, a tenth of them the browned ones of two summers ago: render/seasonveg.ts draws them in tufts)
    return { leaf: 1, size: 1, turn: 0.1, nov: 1, flower: 0, litter: 0, leafCol: hex(0x34512a), autumnCol: hex(0x7d7840), flowerCol: [1, 1, 1], litterCol: [0.4, 0.3, 0.2] };
  }
  const spring = t >= 400;
  // Leaves: the buds break out over about eight days and grow to full size by `full`.
  const leaf = spring ? sstep(k.bud, k.bud + 8, t) : 1 - sstep(k.fallA, k.fallB, t);
  const size = spring ? 0.15 + 0.85 * sstep(k.bud, k.full, t) : 1;
  const turn = spring ? 0 : clamp01(0.2 + (0.6 * (t - k.turnA)) / (k.turnB - k.turnA));
  // The baked late-November leaves: in as the grown ones go, out again in December, a share kept
  // over the winter by planes and oaks until the new leaves come.
  let nov: number;
  if (!spring) nov = sstep(k.novIn[0], k.novIn[1], t) * (1 - (1 - k.novWinter) * sstep(k.novOut[0], k.novOut[1], t));
  else nov = k.novWinter * (k.novGone[1] > 0 ? 1 - sstep(k.novGone[0], k.novGone[1], t) : 1);
  // Colour of the grown leaves: fresh in spring, deep in summer, duller by late summer.
  const leafCol = spring ? mix(hex(k.fresh), hex(k.summer), sstep(k.bud + 10, k.bud + 50, t)) : mix(hex(k.summer), hex(k.dull), 0.6 * sstep(at(8, 10), at(10, 5), t));
  const autumnCol = hex(k.autumn);
  let flower = 0;
  let petals = 0;
  if (k.bloom) {
    const [o, f, a, b] = k.bloom;
    // buds swell for a few days before they open
    flower = spring ? sstep(o - 4, f, t) * (1 - sstep(a, b, t)) : 0;
    petals = spring ? sstep(a, a + 3, t) * (1 - sstep(b, b + 4, t)) : 0;
  }
  // Leaf litter: from the first falling leaves, swept by the end of November.
  const leafLitter = spring ? 0 : sstep(k.fallA - 2, (k.fallA + k.fallB) / 2, t) * (1 - sstep(LITTER_END[0], LITTER_END[1], t));
  const litter = Math.max(leafLitter, petals * 0.9);
  const flowerCol = k.flowerCol ? hex(k.flowerCol) : ([1, 1, 1] as RGB);
  const dry = mix(autumnCol, hex(0x6e5236), 0.35);
  const litterCol = petals > leafLitter ? flowerCol : dry;
  return { leaf, size, turn, nov, flower, litter, leafCol, autumnCol, flowerCol, litterCol };
}

/**
 * Grass greenness 0..1 through the year (estimate): dormant straw through the winter, greening
 * from late March (cool-season grass first, zoysia from late April), deep green June to
 * September, browning from mid-October, straw again by December.
 */
function greenness(t: number): number {
  if (t >= 400) return 0.3 * sstep(at(3, 20), at(4, 10), t) + 0.7 * sstep(at(4, 10), at(5, 25), t);
  return 1 - 0.55 * sstep(at(9, 25), at(11, 1), t) - 0.45 * sstep(at(11, 1), at(12, 15), t);
}
const G0 = greenness(at(11, 28));

/** Willows: the first trees green (yellow-green late March), yellow in November, bare in winter. */
function willowOf(t: number): { leafy: number; col: RGB } {
  const wl = t >= 400 ? sstep(at(3, 20), at(4, 15), t) : 1 - sstep(at(11, 25), at(12, 25), t);
  const wy = t >= 400 ? 1 - sstep(at(4, 10), at(5, 10), t) : sstep(at(10, 25), at(11, 25), t);
  const leafy = mix(hex(0xa8cc80), hex(0xd8d09a), wy);
  return { leafy: wl, col: mix(hex(0xa89a84), leafy, wl) };
}
// Scaled so that 28 November gives the tint the willows had before (0xc8d6b0).
const W0 = willowOf(at(11, 28)).col;
const W_REF = hex(0xc8d6b0);

/** The state of the vegetation on (fractional) day of the year `doy`. */
export function phenology(doy: number): VegState {
  const d = ((doy % YEAR) + YEAR) % YEAR;
  const t = d < SPLIT ? d + YEAR : d;
  const g = greenness(t);
  const grass = g >= G0 ? (g - G0) / (1 - G0) : (g - G0) / G0;
  const grassFresh = t >= 400 ? 1 - sstep(at(5, 20), at(6, 20), t) : 0;
  const w = willowOf(t);
  const willowCol: RGB = [w.col[0] * (W_REF[0] / W0[0]), w.col[1] * (W_REF[1] / W0[1]), w.col[2] * (W_REF[2] / W0[2])];
  return { trees: K.map((k, i) => tree(k, i, t)), grass, grassFresh, willow: w.leafy, willowCol };
}
