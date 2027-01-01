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
/** 한국은행: the middle of the old house's front (moved with the landmark before it: ./bank.ts), the pavement before its steps. */
export const BANK: [number, number] = [4865.4, -507.4], BANK_ON: [number, number] = [4874, -496.5];
/** The bank's white tower, its dark neighbour. */
export const HQ_ON: [number, number] = [4809, -564], ANNEX_ON: [number, number] = [4752, -540];
/** 라떼: before the hotel's drive, before the store on 남대문로. */
export const LATTE_ON: [number, number] = [4886, -915], STORE_ON: [number, number] = [5010, -878];
/** The office tower and the store's south half; the house of fine brands; the one for the young. */
export const OFFICE_ON: [number, number] = [5002, -812], LUXE_ON: [number, number] = [4988, -757], YOUNG_ON: [number, number] = [4974, -686];
/** 호텔 레지던트; 대한하늘항공's tower, its lower house, its car park. */
export const RESIDENT_ON: [number, number] = [4733, -937], KAL_ON: [number, number] = [4958, -636], KAL2_ON: [number, number] = [4876, -654], PARK_ON: [number, number] = [4919, -606];
/** 신세기: the old house, the annexe, the old bank beside it; the pavement of 소공로 before its eastern row. */
export const MAIN_ON: [number, number] = [4932, -421], ANNEXE_ON: [number, number] = [4936, -350], HERITAGE_ON: [number, number] = [4860, -436], RO_ON: [number, number] = [4798, -700];
/** The pavement before 중앙우체국's vault, before the glass house with the round end. */
export const POST_ON: [number, number] = [4977, -476], CURVE_ON: [number, number] = [4902, -563];
/** The crossing's side of 회현동's tower. */
export const GRAIN_ON: [number, number] = [5060, -343];
