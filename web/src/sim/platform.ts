// Platform forms. An island platform's space is the platform itself: screen doors along both
// long edges, the tracks outside. A station with side platforms (상대식) has one wide space, the
// two tracks down its middle and the doors SIDE_EDGE either side of the axis, each platform
// between its doors and the outer wall (kta-core subway.rs).

export const SIDE_EDGE = 3.8;

/** Side platforms (the space is the whole hall). */
export const sidePlat = (s: { hx: number }) => s.hx > 7;
/** Distance from the axis to the screen doors. */
export const edgeOf = (s: { hx: number }) => (sidePlat(s) ? SIDE_EDGE : s.hx);
/** +1 where the platform lies inside the doors (island), -1 where it lies outside them. */
export const inOf = (s: { hx: number }) => (sidePlat(s) ? -1 : 1);

/**
 * Seoul Metro's own lines and AREX keep right; Line 1 and Korail's lines (경의중앙선) keep left,
 * as the railways did from the start. Track 0 is the one on the +x side of a platform box.
 */
export const keepsRight = (line: number) => line !== 1 && line !== 30;
/** Way (+1: towards the box's local +z) the trains on track `i` run. */
export const runDir = (i: number, line: number) => (i === 0 ? 1 : -1) * (keepsRight(line) ? -1 : 1);
