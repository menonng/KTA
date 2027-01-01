// Apart from places.ts: the builders need these too, and a builder that imports places.ts (which goes round to every
// district's) does not load in the game's worker.
/** Where the ground is 0 for each part of 환구단: the sand before 황궁우, the street before its main gate. */
export const SHRINE_ON: [number, number] = [4797, -842], GATE_ON: [number, number] = [4712, -867];
/** 황궁우's middle, and the way to its front (towards the gate of three arches): the map's outline of it, the way the path runs on today's map. */
export const MID: [number, number] = [4788.4, -859.4], FRONT: [number, number] = [0.436, 0.9];
/** Before the hotel's way in. */
export const HOTEL_ON: [number, number] = [4772, -790];
/** The pavement of 서울광장 before the hotel on its south side. */
export const PLAZA_ON: [number, number] = [4645, -834];
/** Before the offices: 소공로 109, 116, the round corner, 94. */
export const CORNER_ON: [number, number] = [4698, -736], SLAB_ON: [number, number] = [4706, -832], ROUND_ON: [number, number] = [4722, -727], BRONZE_ON: [number, number] = [4833, -664];
export const BEHIND_ON: [number, number] = [4723, -898];
/** The low stone rails round the court of 황궁우. */
export const RAILS: [number, number][][] = [
  [[4780.2, -828.6], [4775.2, -840.3], [4777.0, -842.8], [4773.6, -846.4], [4774.6, -860.3], [4779.2, -869.7], [4785.1, -871.9], [4793.1, -872.6], [4797.9, -871.5], [4804.1, -868.0], [4806.6, -865.5]],
  [[4811.4, -860.8], [4818.9, -844.6], [4816.2, -838.0]],
];
