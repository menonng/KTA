// Apart from places.ts: the builders need these too, and a builder that imports places.ts (which goes round to every
// district's) does not load in the game's worker.
/** The pavements the parts of 서울역 stand on. */
export const KTX_ON: [number, number] = [4099, 262];
export const TAXI_ON: [number, number] = [4119, 255], BUS_ON: [number, number] = [4161, 205];
// 통일로 and 서소문 (section 9): the pavement whose height is the floor of each
export const NURI_ON: [number, number] = [3843, -681], FARM_ON: [number, number] = [3826, -577], TEAL_ON: [number, number] = [3783, -768], SEA_ON: [number, number] = [4205, -430], PIT_ON: [number, number] = [3983, -484];
