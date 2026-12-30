// Where the lines' tunnels keep out of each other's way and of the stations' rooms: made by
// tools/checks/planclash.mjs (FIX=1), which looks for the places. The depths between two stations
// are not mapped, so sim/metroroute.ts eases a tunnel from one platform's floor to the next; here it
// has to be lower, or higher, than that for a while.

/** Stations whose platform, or a passage from its end between the two tracks, goes on past the train:
 *  line, name, the box's end (its local z), how far the tracks keep straight past it (m). */
export const RAIL_STRAIGHT: [number, string, number, number][] = [
  [0, '대방', 1, 24],
  [3, '종로3가', 1, 108],
  [5, '공덕', -1, 46],
];

/** Rows as in RAIL_CLEAR, by hand. */
export const BY_HAND: number[][] = [
  // 홍대입구: past the platforms the 경의중앙 line goes under Line 2's passage, Line 2 under that, the 공항철도 lowest
  [30, 34, -107, 16, -1, -12.5],
  [2, 28, -116, 18, -1, -18.7],
  [31, 24, -112, 24, -1, -25],
];
/** Line, x, z, reach (m), -1 at most / 1 at least, the car floor's height (m). */
export const RAIL_CLEAR: number[][] = [
  ...BY_HAND,
  [1, 4574, -1405, 12, -1, -11.5],
  [1, 4109, 285, 21, -1, -12.1],
  [31, 1197, 964, 14, -1, -26.4],
];
