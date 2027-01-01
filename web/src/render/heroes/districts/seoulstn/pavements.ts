// Apart from places.ts: the builders need these too, and a builder that imports places.ts (which goes round to every
// district's) does not load in the game's worker.
/** The pavements the parts of 서울역 stand on. */
export const KTX_ON: [number, number] = [4099, 262];
export const TAXI_ON: [number, number] = [4119, 255], BUS_ON: [number, number] = [4161, 205];
