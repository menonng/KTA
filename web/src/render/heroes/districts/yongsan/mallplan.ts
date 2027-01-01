// The inside of the mall over 용산역, as numbers in the station's frame (lines.ts: s along the tracks, t towards the square): its storeys,
// the holes in them, the moving stairs, walls, shops and what stands in them. Both the builders (mallin.ts) and the walker's floors
// (walk.ts, in the game's first script: so nothing but numbers here) are made from this. Storeys from the published guide of the floors;
// heights from the shell (docs/districts/yongsan.md 11).
export type R4 = [number, number, number, number]; // s0, t0, s1, t1
export type Q = [number, number];
/** Which way a thing looks: out of its front. */
export type Way = 't+' | 't-' | 's+' | 's-';
export type Trade = 'cloth' | 'shoe' | 'beauty' | 'toy' | 'book' | 'food' | 'cafe' | 'home' | 'game' | 'claw' | 'model';
export type Kind = 'rail' | 'shelf' | 'gond' | 'table' | 'case' | 'counter' | 'pod' | 'bed' | 'sofa' | 'claw' | 'seats' | 'books' | 'ring' | 'plant' | 'desk' | 'screen' | 'bench' | 'board' | 'house';
export interface Thing { k: Kind; r: R4; o: Way; h: number; g?: number }
export interface Unit { r: R4; o: Way; k: Trade; n?: string; c: [number, number, number] }
export interface Flight { r: R4; y0: number; y1: number; /** It climbs towards lower s. */ back: boolean }
export interface Wall { a: Q; b: Q; gaps?: Q[]; h?: number; glass?: boolean }
export interface Floor {
  id: string; y: number; h: number; look: 'white' | 'wood' | 'dark' | 'bright';
  /** Convex pieces of floor; the holes cut out of them (with a rail all round but where a flight lands). */
  polys: Q[][]; holes: R4[]; walls: Wall[]; units: Unit[]; things: Thing[]; pillars: Q[];
  /** Open above: no ceiling here (a higher hole or a tall hall). */
  open?: R4[];
}
/** Storeys over the pavement before the steps: the ground floor, the station's hall, the garden's. */
export const F1 = 0.95, F2 = 5.2, F3 = 9.592, F4 = 23.5, F5 = 28.4, F6 = 33.4;
const box = (r: R4): Q[] => [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]];
/** The drum's floor: a circle cut off where the long hall behind it begins. */
export const DRUM: Q = [-10.45, 62.35];
const SPINE = 46.2, ring = (r: number, t0: number): Q[] => { const e = Math.acos((t0 - DRUM[1]) / r); return Array.from({ length: 29 }, (_, i) => { const a = -e + (2 * e * i) / 28; return [DRUM[0] + Math.sin(a) * r, DRUM[1] + Math.cos(a) * r] as Q; }); };
export const DISC = ring(20.5, SPINE), FOOT = ring(11.05, 58.2);
/** The four sides of a rectangle as walls, gaps given per side as [from, to] in s or t: front (t1), right (s1), back (t0), left (s0). */
const sides = (r: R4, g: Partial<Record<'t1' | 's1' | 't0' | 's0', Q[] | null>> = {}): Wall[] => ([['t1', [r[0], r[3]], [r[2], r[3]], r[0]], ['s1', [r[2], r[1]], [r[2], r[3]], r[1]], ['t0', [r[0], r[1]], [r[2], r[1]], r[0]], ['s0', [r[0], r[1]], [r[0], r[3]], r[1]]] as ['t1', Q, Q, number][]).flatMap(([k, a, b, o]) => (g[k] === null ? [] : [{ a, b, gaps: g[k]?.map(([p, q]) => [p - o, q - o] as Q) }]));
const row = (o: Way, t0: number, t1: number, list: [number, number, Trade, string | undefined, [number, number, number]][]): Unit[] => list.map(([a, b, k, n, c]) => ({ r: o[0] === 't' ? [a, t0, b, t1] : [t0, a, t1, b], o, k, n, c }));

// ---- the moving stairs: two lanes each, one up and one down
export const FLIGHTS: Flight[] = [
  // the drum's foot, from the door up to the hall, then the long one up to the garden's storey
  { r: [-14.6, 47.4, -4.4, 50.4], y0: F1, y1: F2, back: true }, { r: [-14.6, 51.7, -4.4, 54.7], y0: F2, y1: F3, back: false }, { r: [-15.6, 39.3, 12.6, 42.3], y0: F3, y1: F4, back: true },
  { r: [-16, 58, -4.9, 61], y0: F4, y1: F5, back: true }, { r: [-16, 64, -4.9, 67], y0: F5, y1: F6, back: false },
  // the eastern block
  { r: [34, 62.7, 45.2, 65.7], y0: F1, y1: F2, back: true }, { r: [34, 68.6, 45.2, 71.6], y0: F2, y1: F3, back: false },
  { r: [34, 62.7, 45.2, 65.7], y0: F4, y1: F5, back: true }, { r: [34, 68.6, 45.2, 71.6], y0: F5, y1: F6, back: false },
  // the western block
  { r: [-90, 57.3, -62, 60.3], y0: F3, y1: F4, back: true }, { r: [-96, 45.3, -84.8, 48.3], y0: F4, y1: F5, back: true }, { r: [-96, 51.7, -84.8, 54.7], y0: F5, y1: F6, back: false },
];
const HC: R4 = [-16, 57.6, -4.9, 67.4], HE: R4 = [34, 62.3, 45.2, 72], HW: R4 = [-96, 44.9, -84.8, 55.1], LONG: R4 = [-15.6, 38.9, 3, 42.7], LONGW: R4 = [-90, 56.9, -72, 60.7];
export const C: R4 = [-20, 38.4, 15, 58.2], E: R4 = [18, 40, 66, 79], W: R4 = [-112, 34.6, -70, 61], W2: R4 = [-70, 43, -57, 61], LINK: R4 = [-54, 38.4, 18.1, SPINE];
/** The way from the hall's head of the moving stairs outside: a landing, a lobby between hall and western block. */
export const LAND3: R4 = [-53.5, 40.9, -49.7, 57.8], LOBBY: R4 = [-57.2, 33.5, -48.2, 41.1];
export const MOVER: { r: R4; up: boolean }[] = [{ r: [-53.4, 60.2, -51.75, 75.2], up: true }, { r: [-51.45, 60.2, -49.8, 75.2], up: false }];
/** Doors of the hall: seen from it, left and right (s, t) a little before its wall. */
export const DOORS: [Q, Q][] = [[[-7.3, 37.2], [-13.7, 37.2]], [[-47.2, 37.2], [-47.2, 34]]];
/** The way in through the eastern arcade. */
export const PORCH: R4 = [42.9, 75.8, 47.1, 83.3], PORCH_Y: Q = [F1, 0.13];
/** From the garden's storey down to the deck over the great steps. */
export const DECKSTAIR: R4 = [-41.6, 47.8, -37.4, 54.4], DECK_Y = 19.9;
/** The lobby of glass between the long hall, the eastern roof and the cinema; the cinema's hall. */
export const GLASSBOX: R4 = [17.8, 33, 30.6, 46.2], CINE: R4 = [18.6, -9, 60, 32.9];

const K: Record<string, [number, number, number]> = { ink: [34, 36, 40], white: [206, 206, 200], red: [150, 44, 42], blue: [36, 74, 126], green: [48, 84, 66], sand: [176, 156, 126], rust: [146, 84, 54], teal: [40, 110, 118], plum: [96, 58, 92], grey: [96, 100, 104], gold: [150, 120, 66] };
const grid = (s: number[], t: number[]): Q[] => s.flatMap((a) => t.map((b) => [a, b] as Q));
const T = (k: Kind, s0: number, t0: number, s1: number, t1: number, o: Way, h: number, g?: number): Thing => ({ k, r: [s0, t0, s1, t1], o, h, g });
/** The drum's glass round its floors, the long hall's front beside it. */
const RIM: Wall[] = [...DISC.slice(1).map((b, i): Wall => ({ a: DISC[i], b, glass: true })), { a: [2.1, SPINE], b: [17.8, SPINE], glass: true }, { a: [-24, SPINE], b: [-23, SPINE], glass: true }];
const PE = grid([25, 33, 46.6, 58.8], [47.2, 60.6]), PW = grid([-104, -97, -83.5], [41.4, 56]);

export const FLOORS: Floor[] = [
  // ======== the drum's foot: ground floor, first floor, the hall's level
  { id: 'c1', y: F1, h: 3.5, look: 'white', polys: [box(C), FOOT], holes: [], walls: [...sides(C, { t1: [[-19.9, -0.1]], s1: [[44.4, 50.6]] })], open: [[-14.6, 47.2, -4.4, 50.6], [-20, 58.2, 0, 73.5]],
    units: [...row('t+', 38.6, 43.4, [[-19.8, -8.2, 'cloth', 'yongsan_i_holm', K.red], [-8, 3.2, 'cloth', undefined, K.red], [3.4, 14.8, 'home', 'yongsan_i_holmhome', K.white]]), ...row('t-', 52, 58, [[3, 14.8, 'beauty', 'yongsan_i_lush', K.ink]])],
    things: [T('ring', -13.05, 59.8, -7.85, 65, 't+', 1.1), T('plant', -19.4, 46, -18.2, 47.2, 't+', 1), T('board', -1.2, 57, 0.9, 57.4, 't+', 2.3), T('table', -19.3, 49, -17, 51.4, 's+', 0.9), T('bench', -19.4, 53, -18.4, 56.4, 's+', 0.45), T('case', 4, 48.9, 7, 49.8, 't-', 1.1), T('rail', -12, 44.8, -7, 45.9, 't+', 1.5), T('pod', 8, 44.7, 10.4, 45.8, 't+', 0.3), T('gond', -15, 54.4, -10.4, 55.4, 't-', 1.45)], pillars: [[-16.6, 45.2], [-3, 45.2], [-16.6, 56.8], [0.6, 51.2]] },
  { id: 'c2', y: F2, h: 3.5, look: 'white', polys: [box(C)], holes: [[-14.6, 47.2, -4.4, 50.6]], walls: [...sides(C, { t1: [[-19.9, -0.1]], s1: [[44.4, 50.6]] }), { a: [-20, 58.05], b: [0, 58.05], h: 1.1, glass: true }], open: [[-14.6, 51.5, -4.4, 54.9]],
    units: [...row('t+', 38.6, 43.4, [[-19.8, -8.2, 'cloth', 'yongsan_i_yuni', K.red], [-8, 3.2, 'cloth', undefined, K.white], [3.4, 14.8, 'cloth', 'yongsan_i_basic', K.white]]), ...row('t-', 52, 58, [[3, 14.8, 'shoe', 'yongsan_i_walk', K.ink]])],
    things: [T('rail', -19.4, 45.6, -18.5, 50, 's+', 1.5), T('table', -19.2, 51.6, -17.2, 54, 's+', 0.85), T('pod', -2, 55.6, 0.4, 56.8, 't+', 0.3), T('rail', -12.5, 44.8, -7, 45.9, 't+', 1.5), T('table', 4, 48.9, 7, 50, 't-', 0.85), T('rail', -14, 55.9, -6, 57, 't-', 1.5)], pillars: [[-16.6, 45.2], [-3, 45.2], [-16.6, 56.8], [0.6, 51.2]] },
  { id: 'c3', y: F3, h: 6.6, look: 'wood', polys: [box(C), [[-14.4, 36.5], [-6.6, 36.5], [-6.6, 38.5], [-14.4, 38.5]]], holes: [[-14.6, 51.5, -4.4, 54.9]], walls: [...sides(C, { t0: [[-13.8, -7.2]], s1: [[44.4, 50.6]] }), { a: [-13.8, 36.5], b: [-13.8, 38.4] }, { a: [-7.2, 36.5], b: [-7.2, 38.4] }], open: [[-20, 38.4, 15, 43]],
    units: [...row('t-', 55.6, 58, [[-19.8, -12, 'beauty', 'yongsan_i_seekor', K.ink], [-11.8, -4, 'beauty', undefined, K.ink], [-3.8, 3, 'shoe', 'yongsan_i_ssol', K.sand]]), ...row('t-', 52, 58, [[3.2, 14.8, 'cafe', 'yongsan_i_arche', K.green]])],
    things: [T('case', -19.5, 44.6, -18.6, 48.4, 's+', 1.15), T('case', -19.5, 49.4, -18.6, 53, 's+', 1.15), T('board', -5.2, 44.4, -3.2, 44.8, 't-', 2.3), T('case', -2.6, 46.6, 1.4, 47.6, 't+', 1.1), T('case', 3.2, 46.6, 7.2, 47.6, 't+', 1.1), T('plant', 10.6, 46.4, 11.8, 47.6, 't+', 1), T('case', -14.4, 47.4, -9.8, 48.4, 't+', 1.15), T('bench', 7.6, 49.7, 11.4, 50.6, 't+', 0.45), T('pod', -8.2, 46.8, -5.6, 48, 't-', 0.3)], pillars: [[-16.6, 44], [1.8, 44], [-16.6, 50], [1.8, 50]] },
  // ======== the eastern block: clothes, sport
  { id: 'e1', y: F1, h: 3.45, look: 'white', polys: [box([E[0], E[1], E[2], 76]), [[15, 44.4], [18, 44.4], [18, 50.6], [15, 50.6]]], holes: [], walls: [...sides([E[0], E[1], E[2], 76], { t1: [[42.9, 47.1]], s0: [[44.4, 50.6]] }), { a: [15, 44.4], b: [18, 44.4] }, { a: [15, 50.6], b: [18, 50.6] }, { a: [42.9, 76], b: [42.9, 83.3] }, { a: [47.1, 76], b: [47.1, 83.3] }], open: [HE],
    units: [...row('t+', 40.2, 45.6, [[24, 36, 'cloth', 'yongsan_i_saro', K.ink], [36.2, 48, 'cloth', undefined, K.ink], [48.2, 59.8, 'cloth', undefined, K.ink]]), ...row('s-', 60, 65.8, [[46, 57, 'food', 'yongsan_i_shake', K.green], [57.2, 66, 'cafe', 'yongsan_i_bread', K.rust], [66.2, 75.8, 'food', 'yongsan_i_dimsum', K.red]]), ...row('s+', 18.2, 23, [[53, 62, 'shoe', undefined, K.grey], [62.2, 75.8, 'beauty', undefined, K.white]])],
    things: [T('rail', 26, 50, 32, 51.2, 't+', 1.5), T('table', 26.4, 53.4, 31.6, 55, 't+', 0.85), T('rail', 26, 57.4, 32, 58.6, 't+', 1.5), T('table', 35, 50.2, 39.6, 51.8, 't+', 0.85), T('rail', 35, 54, 41, 55.2, 't+', 1.5), T('pod', 42.4, 50.4, 44.8, 51.6, 't+', 0.3), T('seats', 48, 50, 56.6, 53.2, 't+', 0.74), T('seats', 48, 56, 56.6, 59.2, 't+', 0.74), T('board', 48.6, 74.2, 50.6, 74.6, 't-', 2.3)], pillars: PE },
  { id: 'e2', y: F2, h: 3.5, look: 'bright', polys: [box(E), [[15, 44.4], [18, 44.4], [18, 50.6], [15, 50.6]]], holes: [HE], walls: [...sides(E, { s0: [[44.4, 50.6]] }), { a: [15, 44.4], b: [18, 44.4] }, { a: [15, 50.6], b: [18, 50.6] }], open: [HE],
    units: [...row('t+', 40.2, 45.6, [[24, 36, 'cloth', 'yongsan_i_musin', K.ink], [36.2, 48, 'cloth', undefined, K.ink], [48.2, 59.8, 'shoe', undefined, K.ink]]), ...row('s-', 60, 65.8, [[46, 57, 'cloth', undefined, K.ink], [57.2, 68, 'cloth', undefined, K.grey], [68.2, 78.8, 'shoe', undefined, K.ink]]), ...row('t-', 74.4, 78.8, [[24, 41, 'cloth', undefined, K.ink], [41.2, 59.8, 'cloth', undefined, K.grey]]), ...row('s+', 18.2, 23, [[53, 66, 'cloth', undefined, K.grey]])],
    things: [T('rail', 26, 50, 32, 51.2, 't+', 1.5), T('rail', 26, 53.6, 32, 54.8, 't+', 1.5), T('table', 26.4, 57.2, 31.6, 58.8, 't+', 0.85), T('rail', 35.4, 50, 41.4, 51.2, 't+', 1.5), T('table', 35.8, 53.6, 41, 55.2, 't+', 0.85), T('pod', 42.6, 53.4, 45, 54.8, 't+', 0.3), T('rail', 48.4, 50, 56.4, 51.2, 't+', 1.5), T('table', 49, 53.8, 55.6, 55.4, 't+', 0.85), T('case', 49, 57.6, 55.6, 58.6, 't-', 1.05)], pillars: PE },
  { id: 'e3', y: F3, h: 5.2, look: 'white', polys: [box(E), [[15, 44.4], [18, 44.4], [18, 50.6], [15, 50.6]]], holes: [HE], walls: [...sides(E, { s0: [[44.4, 50.6]] }), { a: [15, 44.4], b: [18, 44.4] }, { a: [15, 50.6], b: [18, 50.6] }],
    units: [...row('t+', 40.2, 45.6, [[24, 36, 'cloth', 'yongsan_i_masi', K.ink], [36.2, 48, 'cloth', 'yongsan_i_allsae', K.grey], [48.2, 59.8, 'beauty', 'yongsan_i_rush', K.ink]]), ...row('s-', 60, 65.8, [[46, 57, 'shoe', 'yongsan_i_kuer', K.sand], [57.2, 68, 'cloth', 'yongsan_i_drow', K.white], [68.2, 78.8, 'beauty', undefined, K.white]]), ...row('t-', 74.4, 78.8, [[24, 41, 'beauty', 'yongsan_i_garden', K.green], [41.2, 59.8, 'cafe', undefined, K.rust]]), ...row('s+', 18.2, 23, [[53, 66, 'shoe', undefined, K.grey]])],
    things: [T('case', 26, 50, 31.6, 51, 't+', 1.1), T('case', 26, 54, 31.6, 55, 't-', 1.1), T('case', 35.4, 50, 41, 51, 't+', 1.1), T('case', 35.4, 54, 41, 55, 't-', 1.1), T('case', 48.6, 50, 55.6, 51, 't+', 1.1), T('case', 48.6, 54, 55.6, 55, 't-', 1.1), T('bench', 43.4, 51, 46.4, 52, 't+', 0.45), T('plant', 26.4, 57.6, 27.6, 58.8, 't+', 1), T('bench', 29, 57.8, 32, 58.8, 't+', 0.45)], pillars: PE },
  { id: 'e4', y: F4, h: 3.7, look: 'white', polys: [box(E)], holes: [], walls: sides(E, { s0: [[40.3, 46]] }), open: [HE],
    units: [...row('t+', 40.2, 45.6, [[26, 37, 'cloth', 'yongsan_i_tomi', K.white], [37.2, 48, 'cloth', 'yongsan_i_codes', K.ink], [48.2, 59.8, 'cloth', 'yongsan_i_onon', K.white]]), ...row('s-', 60, 65.8, [[46, 57, 'cloth', 'yongsan_i_roem', K.plum], [57.2, 68, 'shoe', 'yongsan_i_stone', K.gold], [68.2, 78.8, 'beauty', 'yongsan_i_olive', K.green]]), ...row('t-', 74.4, 78.8, [[24, 41, 'cloth', 'yongsan_i_lora', K.sand], [41.2, 59.8, 'cafe', 'yongsan_i_oursbake', K.rust]]), ...row('s+', 18.2, 23, [[53, 66, 'cloth', undefined, K.grey]])],
    things: [T('rail', 26, 50, 32, 51.2, 't+', 1.5), T('rail', 26, 54, 32, 55.2, 't-', 1.5), T('table', 35.8, 50.2, 41, 51.8, 't+', 0.85), T('rail', 35.4, 54.4, 41.4, 55.6, 't+', 1.5), T('case', 49, 50, 55.6, 51, 't+', 1.1), T('rail', 48.4, 54.4, 56.4, 55.6, 't+', 1.5), T('pod', 42.8, 50.4, 45, 51.8, 't+', 0.3), T('bench', 28, 58, 32, 59, 't+', 0.45)], pillars: PE },
  { id: 'e5', y: F5, h: 3.7, look: 'white', polys: [box(E)], holes: [HE], walls: sides(E, { s0: [[40.3, 46]] }), open: [HE],
    units: [...row('t+', 40.2, 45.6, [[26, 37, 'cloth', 'yongsan_i_northwall', K.ink], [37.2, 48, 'cloth', 'yongsan_i_discov', K.rust], [48.2, 59.8, 'shoe', 'yongsan_i_abz', K.red]]), ...row('s-', 60, 65.8, [[46, 57, 'cloth', 'yongsan_i_golf', K.green], [57.2, 68, 'cloth', undefined, K.blue], [68.2, 78.8, 'shoe', 'yongsan_i_samso', K.grey]]), ...row('t-', 74.4, 78.8, [[24, 41, 'cloth', 'yongsan_i_hedgie', K.blue], [41.2, 59.8, 'cloth', 'yongsan_i_lacos', K.green]]), ...row('s+', 18.2, 23, [[53, 66, 'shoe', undefined, K.sand]])],
    things: [T('rail', 26, 50, 32, 51.2, 't+', 1.5), T('table', 26.4, 54, 31.6, 55.6, 't+', 0.85), T('rail', 35.4, 50, 41.4, 51.2, 't+', 1.5), T('table', 35.8, 54, 41, 55.6, 't+', 0.85), T('rail', 48.4, 50, 56.4, 51.2, 't+', 1.5), T('shelf', 48.8, 54.4, 56, 55.2, 't+', 1.5, 1), T('pod', 42.8, 53.8, 45, 55.2, 't+', 0.3), T('bench', 28, 58.4, 32, 59.4, 't+', 0.45)], pillars: PE },
  { id: 'e6', y: F6, h: 4.2, look: 'bright', polys: [box([18, 62, 66, 79])], holes: [HE], walls: [...sides([18, 61.8, 66, 79], { t0: [[49.6, 54.4]] })],
    units: [...row('t-', 74.4, 78.8, [[24, 41, 'shoe', 'yongsan_i_naiki', K.ink], [41.2, 59.8, 'cloth', 'yongsan_i_adios', K.blue]]), ...row('s-', 60, 65.8, [[62.2, 78.8, 'cloth', 'yongsan_i_kovern', K.red]]), ...row('s+', 18.2, 23, [[62.2, 78.8, 'shoe', 'yongsan_i_konvers', K.white]])],
    things: [T('rail', 47.4, 63, 48.6, 70, 's+', 1.5), T('table', 51, 66, 56.6, 68, 't-', 0.85), T('bench', 51, 70.4, 56, 71.4, 't+', 0.45), T('rail', 25.6, 64, 31.6, 65.2, 't+', 1.5), T('table', 26, 68, 31.2, 69.6, 't+', 0.85)], pillars: [[25, 72.8], [47, 72.8], [58.8, 72.8]] },
  // ======== the drum and the long hall behind it: cafés round the garden, a bridge to both blocks
  { id: 'c4', y: F4, h: 3.9, look: 'wood', polys: [box(LINK), DISC], holes: [LONG], walls: [...RIM, { a: [-54, 38.4], b: [17.8, 38.4], gaps: [[2, 10]] }, { a: [-54, SPINE], b: [-24, SPINE], gaps: [[12.4, 16.6]], glass: true }, { a: [-54, 38.4], b: [-54, SPINE], gaps: [[4.8, 7.6]] }], open: [HC],
    units: [], things: [T('plant', -42.6, 44.6, -41.9, 45.7, 't-', 1), T('plant', -35.8, 44.6, -34.6, 45.7, 't-', 1), T('table', -33.6, 44.3, -29.6, 45.7, 't-', 0.8, 2), T('case', 4.6, 39, 10.6, 39.9, 't+', 1.2), T('house', -3.4, 70, 3.2, 74.6, 't-', 4), T('counter', -19, 71.6, -11.6, 73, 't-', 1.1), T('seats', -27.4, 53.4, -19.4, 56.6, 's+', 0.74), T('seats', -27.6, 59.4, -19.6, 62.6, 's+', 0.74), T('seats', -26.4, 65.4, -20, 68.4, 's+', 0.74), T('seats', -1.4, 56, 6.4, 59, 's+', 0.74), T('seats', -1, 62.6, 7, 65.6, 's+', 0.74), T('table', -15.6, 48.4, -11, 50, 't+', 0.85, 2), T('case', -9, 48.6, -4.4, 49.6, 't+', 1.15), T('table', -15, 52.4, -9, 53.8, 't+', 0.8, 3), T('seats', -15.4, 75.6, -5.4, 78.6, 't+', 0.74), T('bench', -26.8, 57.4, -24.8, 58.2, 't+', 0.45), T('sofa', 3, 60.4, 6.4, 61.6, 't-', 0.8), T('plant', -18.2, 56, -17, 57.2, 't+', 1), T('plant', -3.8, 67.9, -2.6, 69.1, 't+', 1), T('board', -22.4, 47.2, -20.4, 47.6, 't-', 2.3)], pillars: [[-22, 52], [1.4, 52], [-19.5, 75.4], [-1.4, 76.4], [-38.6, 39.4], [14, 39.4]] },
  { id: 'c5', y: F5, h: 3.9, look: 'dark', polys: [box(LINK), DISC], holes: [HC], walls: [...RIM, { a: [-54, 38.4], b: [17.8, 38.4] }, { a: [-54, SPINE], b: [-24, SPINE], glass: true }, { a: [-54, 38.4], b: [-54, SPINE], gaps: [[4.8, 7.6]] }], open: [HC],
    units: row('t+', 38.6, 41.6, [[-46, -36, 'beauty', 'yongsan_i_epig', K.ink], [-35.8, -25, 'cloth', undefined, K.grey], [-20, -9, 'cloth', 'yongsan_i_doks', K.sand], [-8.8, 3, 'cloth', undefined, K.ink]]), things: [T('seats', -27.4, 55, -19.4, 58, 's+', 0.74), T('seats', -27.6, 61, -19.6, 64, 's+', 0.74), T('counter', -18, 72, -8, 73.4, 't-', 1.1), T('seats', -1, 56, 6.8, 59, 's+', 0.74), T('sofa', -1, 62.6, 2.4, 63.8, 't+', 0.8), T('sofa', -1, 66.4, 2.4, 67.6, 't-', 0.8), T('table', 0, 64.6, 1.4, 65.6, 't+', 0.45), T('sofa', -26, 67.6, -22.6, 68.8, 't-', 0.8), T('rail', -15, 48.6, -9.4, 49.8, 't-', 1.5), T('table', -7.6, 48.8, -3, 50.4, 't-', 0.85), T('pod', -14.6, 52.8, -12, 54.2, 't-', 0.3), T('seats', -15.4, 75.6, -5.4, 78.6, 't+', 0.74), T('plant', -3.8, 68.6, -2.6, 69.8, 't+', 1), T('case', -9.6, 52.8, -5.4, 53.7, 't-', 1.1)], pillars: [[-22, 52], [1.4, 52], [-19.5, 75.4], [-1.4, 76.4]] },
  { id: 'c6', y: F6, h: 4.6, look: 'dark', polys: [box(LINK), DISC, [[17.8, 33], [30.6, 33], [30.6, 46.2], [17.8, 46.2]]], holes: [HC], walls: [...RIM, { a: [-54, 38.4], b: [17.8, 38.4] }, { a: [-54, SPINE], b: [-24, SPINE], glass: true }, { a: [-54, 38.4], b: [-54, SPINE], gaps: [[4.8, 7.6]] }, { a: [17.8, 33], b: [17.8, 38.4] }, { a: [30.6, 33], b: [30.6, 46.2], glass: true }, { a: [17.8, 46.2], b: [30.6, 46.2], gaps: [[5, 9]], glass: true }],
    units: row('t+', 38.6, 41.6, [[-46, -36, 'food', 'yongsan_i_tea', K.red], [-35.8, -25, 'food', 'yongsan_i_crepe', K.sand], [-20, -9, 'food', 'yongsan_i_pretz', K.blue], [-8.8, 3, 'food', 'yongsan_i_oden', K.rust]]), things: [T('seats', -27.4, 55, -19.4, 58, 's+', 0.74), T('seats', -27.6, 61, -19.6, 64, 's+', 0.74), T('seats', -1, 56, 7, 59, 's+', 0.74), T('seats', -1, 62.4, 7.2, 65.4, 's+', 0.74), T('seats', -15, 71, -5, 74.2, 't+', 0.74), T('board', 19, 44.4, 21, 44.8, 't-', 2.3), T('seats', -15.6, 48.6, -5.6, 51.6, 't-', 0.74), T('claw', -14.6, 77.4, -6.2, 78.5, 't-', 1.9), T('plant', -3.8, 68.4, -2.6, 69.6, 't+', 1), T('plant', -18.6, 55.6, -17.4, 56.8, 't+', 1), T('bench', -26, 66, -25, 69, 's+', 0.45)], pillars: [[-22, 52], [1.4, 52], [-19.5, 75.4], [-1.4, 76.4]] },
  // ======== the western block: the joyful station, beds and sofas, books, toys
  { id: 'w3', y: F3, h: 6.2, look: 'bright', polys: [box([W[0], W[1], W[2], 61]), box(W2), [[-70, 34.6], [-57, 34.6], [-57, 43], [-70, 43]], [[-57, 33.5], [-46.5, 33.5], [-46.5, 37.8], [-57, 37.8]], [[-57, 37.8], [-48.2, 37.8], [-48.2, 41.1], [-57, 41.1]]], holes: [], open: [LONGW],
    walls: [{ a: [-112, 61], b: [-57, 61] }, { a: [-112, 34.6], b: [-112, 61] }, { a: [-112, 34.6], b: [-57, 34.6] }, { a: [-57, 41.1], b: [-57, 61] }, { a: [-57, 33.5], b: [-57, 34.8] }, { a: [-57, 33.5], b: [-46.5, 33.5] }, { a: [-48.2, 37.4], b: [-46.5, 37.4] }, { a: [-48.2, 37.4], b: [-48.2, 41.1] }, { a: [-57, 41.1], b: [-48.2, 41.1], gaps: [[4, 7]] }],
    units: [...row('t+', 34.8, 40.6, [[-111.8, -101, 'game', 'yongsan_i_ninten', K.red], [-100.8, -90, 'game', 'yongsan_i_plays', K.blue], [-89.8, -79, 'model', 'yongsan_i_koto', K.ink], [-78.8, -68, 'toy', 'yongsan_i_ichi', K.red]]), ...row('s+', -111.8, -106.4, [[43, 52, 'food', 'yongsan_i_fivef', K.red], [52.2, 60.8, 'cafe', 'yongsan_i_amor', K.green]])],
    things: [T('gond', -102, 44, -96, 45.2, 't+', 1.45), T('gond', -102, 47.6, -96, 48.8, 't+', 1.45), T('table', -102, 52, -97, 54, 't+', 0.85, 1), T('ring', -92.6, 43.4, -87.4, 48.6, 't+', 1.1, 1), T('claw', -92, 52.4, -86.4, 53.6, 't+', 1.9), T('claw', -92, 54.2, -86.4, 55.4, 't-', 1.9), T('gond', -83.4, 44, -77.4, 45.2, 't+', 1.45), T('gond', -83.4, 47.6, -77.4, 48.8, 't-', 1.45), T('pod', -82.6, 51.6, -79.4, 53.8, 't-', 0.35), T('table', -73.4, 45, -68.6, 47.4, 't+', 0.85, 2), T('counter', -73.4, 50, -67.6, 51.2, 't-', 1.1), T('claw', -58.6, 47.4, -57.3, 53.6, 's-', 1.9)], pillars: [[-94.5, 50.4], [-85, 50.4], [-75.4, 42.4], [-75.4, 54.6], [-64.6, 42.4], [-64.6, 54.6], [-104.4, 50.4]] },
  { id: 'w4', y: F4, h: 3.9, look: 'wood', polys: [box(W), box(W2), [[-57, 43], [-54, 43], [-54, 46.1], [-57, 46.1]]], holes: [LONGW], walls: [{ a: [-112, 61], b: [-57, 61] }, { a: [-112, 34.6], b: [-112, 61] }, { a: [-112, 34.6], b: [-70, 34.6] }, { a: [-70, 34.6], b: [-70, 43], gaps: [[1.2, 4.4]] }, { a: [-70, 43], b: [-54, 43] }, { a: [-57, 46.1], b: [-57, 61] }, { a: [-57, 46.1], b: [-54, 46.1] }], open: [HW],
    units: [...row('t+', 34.8, 41, [[-111.8, -100, 'home', 'yongsan_i_simon', K.blue], [-99.8, -88, 'home', 'yongsan_i_natu', K.sand], [-87.8, -76, 'home', 'yongsan_i_lazy', K.rust]]), ...row('s+', -111.8, -106, [[44, 60.8, 'home', 'yongsan_i_himart', K.red]])],
    things: [T('bed', -103.4, 44, -99, 47, 't+', 0.6), T('bed', -103.4, 50, -99, 53, 't+', 0.6), T('sofa', -82, 45, -78, 46.4, 't+', 0.8), T('table', -81.4, 47.4, -78.6, 48.6, 't+', 0.42), T('sofa', -82, 50, -78, 51.4, 't-', 0.8), T('desk', -74, 46, -70.6, 47.6, 't+', 0.75), T('desk', -74, 50.6, -70.6, 52.2, 't+', 0.75), T('sofa', -66.6, 48.6, -62.6, 50, 't+', 0.8), T('table', -66, 51.2, -63.4, 52.4, 't+', 0.42), T('plant', -61, 58.6, -59.8, 59.8, 't+', 1), T('bed', -82.4, 53, -78.2, 55.8, 't+', 0.6), T('sofa', -66.6, 54.6, -62.6, 55.8, 't-', 0.8), T('desk', -74, 54.4, -70.6, 55.8, 't+', 0.75), T('shelf', -76.8, 45, -76.1, 51.6, 's+', 2, 1), T('plant', -104.4, 54.8, -103.2, 56, 't+', 1), T('bed', -103.4, 57, -99, 60, 't-', 0.6), T('table', -98.4, 41.9, -96.9, 43.4, 't+', 0.75), T('plant', -84.2, 41.6, -83, 42.8, 't+', 1)], pillars: PW.concat([[-68.4, 44.4], [-68.4, 55.6]]) },
  { id: 'w5', y: F5, h: 3.9, look: 'dark', polys: [box(W), box(W2), [[-57, 43], [-54, 43], [-54, 46.1], [-57, 46.1]]], holes: [HW], walls: [{ a: [-112, 61], b: [-57, 61] }, { a: [-112, 34.6], b: [-112, 61] }, { a: [-112, 34.6], b: [-70, 34.6] }, { a: [-70, 34.6], b: [-70, 43] }, { a: [-70, 43], b: [-54, 43] }, { a: [-57, 46.1], b: [-57, 61] }, { a: [-57, 46.1], b: [-54, 46.1] }], open: [HW],
    units: [...row('t+', 34.8, 41, [[-111.8, -98, 'book', 'yongsan_i_books', K.rust], [-97.8, -84, 'book', undefined, K.rust], [-83.8, -70.2, 'book', undefined, K.rust]]), ...row('s+', -111.8, -106, [[43.4, 60.8, 'book', undefined, K.green]]), ...row('t-', 57, 60.8, [[-98, -80, 'home', 'yongsan_i_hansem', K.grey], [-79.8, -62, 'home', 'yongsan_i_ilroom', K.white]])],
    things: [T('books', -103.6, 44.4, -99, 45.6, 't+', 1.5), T('books', -103.6, 48.2, -99, 49.4, 't-', 1.5), T('table', -103.6, 52, -99, 54, 't+', 0.8, 3), T('table', -81.6, 44.6, -77, 46.6, 't+', 0.8, 3), T('books', -81.6, 49.4, -77, 50.6, 't+', 1.5), T('counter', -74, 50, -68, 51.2, 't-', 1.1), T('table', -73.6, 45.6, -69.4, 47.4, 't+', 0.8, 3), T('bench', -66, 48, -65, 53, 's+', 0.45), T('sofa', -62.6, 50, -61.2, 54, 's-', 0.8)], pillars: PW.slice(0, 1).concat([[-97, 41.4], [-97, 56], [-83.6, 56], [-68.4, 55.6]]) },
  { id: 'w6', y: F6, h: 4.4, look: 'dark', polys: [box(W), box(W2), [[-57, 43], [-54, 43], [-54, 46.1], [-57, 46.1]]], holes: [HW], walls: [{ a: [-112, 61], b: [-57, 61] }, { a: [-112, 34.6], b: [-112, 61] }, { a: [-112, 34.6], b: [-70, 34.6] }, { a: [-70, 34.6], b: [-70, 43] }, { a: [-70, 43], b: [-54, 43] }, { a: [-57, 46.1], b: [-57, 61] }, { a: [-57, 46.1], b: [-54, 46.1] }],
    units: [...row('t+', 34.8, 41, [[-111.8, -98, 'model', 'yongsan_i_robot', K.blue], [-97.8, -84, 'toy', 'yongsan_i_brick', K.gold], [-83.8, -70.2, 'model', 'yongsan_i_tami', K.red]]), ...row('s+', -111.8, -106, [[43.4, 60.8, 'model', undefined, K.blue]]), ...row('t-', 57, 60.8, [[-98, -80, 'toy', 'yongsan_i_acorn', K.green], [-79.8, -62, 'toy', 'yongsan_i_pong', K.red]])],
    things: [T('ring', -103.8, 46.6, -98.6, 51.8, 't+', 1.1, 1), T('case', -81.6, 44.4, -75.6, 45.6, 't+', 1.3, 1), T('case', -81.6, 48.4, -75.6, 49.6, 't-', 1.3, 1), T('gond', -72.6, 45.6, -66.6, 46.8, 't+', 1.45), T('gond', -72.6, 50, -66.6, 51.2, 't-', 1.45), T('claw', -59, 48, -57.4, 55.4, 's-', 1.9), T('pod', -81, 52, -78, 54, 't-', 0.35)], pillars: PW.slice(0, 1).concat([[-97, 41.4], [-97, 56], [-83.6, 56], [-68.4, 55.6]]) },
  // ======== the cinema's hall
  { id: 'cine', y: F6, h: 9.6, look: 'dark', polys: [box(CINE)], holes: [], walls: [...sides([CINE[0], CINE[1], CINE[2], 33], { t1: [[18.7, 30.5]] })], units: [],
    things: [T('counter', 20, -7.6, 42, -6.2, 't+', 1.15), T('seats', 46, 22, 57, 25, 's+', 0.74), T('seats', 46, 15, 57, 18, 's+', 0.74), T('desk', 33, 8, 34.2, 9.2, 't+', 1.3, 1), T('desk', 36, 8, 37.2, 9.2, 't+', 1.3, 1), T('desk', 39, 8, 40.2, 9.2, 't+', 1.3, 1), T('bench', 24, 12, 25, 18, 's+', 0.45), T('board', 33, 21, 35.4, 21.4, 't+', 2.5), T('claw', 21, 22, 22.2, 27.6, 's+', 1.9), T('sofa', 36, 15, 39.6, 16.2, 't+', 0.8), T('sofa', 36, 18, 39.6, 19.2, 't-', 0.8), T('plant', 46, 8, 47.2, 9.2, 't+', 1), T('case', 46, 11, 52, 12, 't+', 1.3, 1)], pillars: [[28, 2], [43.6, 2], [28, 24], [43.6, 24]] },
];

/** What stands in a shop (its own place along and into it turned to the map's): goods on the back wall, tables and rails before them. */
export function fixtures(q: Unit): Thing[] {
  const [s0, t0, s1, t1] = q.r, w = q.o[0] === 't' ? s1 - s0 : t1 - t0, d = q.o[0] === 't' ? t1 - t0 : s1 - s0, out: Thing[] = [];
  const at = (k: Kind, u0: number, u1: number, v0: number, v1: number, h: number, g?: number, o: Way = q.o) => {
    const r: R4 = q.o === 't+' ? [s0 + u0, t1 - v1, s0 + u1, t1 - v0] : q.o === 't-' ? [s1 - u1, t0 + v0, s1 - u0, t0 + v1] : q.o === 's-' ? [s0 + v0, t0 + u0, s0 + v1, t0 + u1] : [s1 - v1, t1 - u1, s1 - v0, t1 - u0];
    out.push({ k, r, o, h, g });
  };
  const deep = d > 4, m = w / 2;
  switch (q.k) {
    case 'cloth': at('rail', 0.4, w - 0.4, d - 0.9, d - 0.15, 1.6); if (deep) { at('table', 1.2, Math.min(m - 0.8, 4), 1.2, 2.3, 0.85), at('rail', m + 0.8, w - 1.2, 1.3, 2.1, 1.45); } break;
    case 'shoe': at('shelf', 0.3, w - 0.3, d - 0.55, d - 0.1, 2.2, 1); if (deep) at('table', 1.2, m - 0.6, 1.2, 2.4, 0.7, 4), at('bench', m + 0.8, w - 1.4, 1.5, 2.2, 0.42); break;
    case 'beauty': at('shelf', 0.3, w - 0.3, d - 0.55, d - 0.1, 2.2, 0); if (deep) at('case', 1, m - 0.7, 1, 1.7, 1.05), at('case', m + 0.7, w - 1, 1, 1.7, 1.05); break;
    case 'toy': at('shelf', 0.3, w - 0.3, d - 0.55, d - 0.1, 2.2, 2); if (deep) at('gond', 1.2, m - 0.8, 1.6, 2.6, 1.4), at('gond', m + 0.8, w - 1.2, 1.6, 2.6, 1.4); break;
    case 'model': at('shelf', 0.3, w - 0.3, d - 0.55, d - 0.1, 2.5, 2); if (deep) at('case', 1, m - 0.9, 1, 1.9, 1.3, 1), at('gond', m + 0.9, w - 1, 1.4, 2.4, 1.4); break;
    case 'book': at('books', 0.2, w - 0.2, d - 0.5, d - 0.1, 2.6); if (deep) at('table', 1.4, m - 1, 1.3, 2.6, 0.8, 3), at('table', m + 1, w - 1.4, 1.3, 2.6, 0.8, 3); break;
    case 'food': at('counter', 0.5, w - 0.5, Math.min(1.4, d - 2), Math.min(2.1, d - 1.3), 1.1); break;
    case 'cafe': at('counter', m + 0.3, w - 0.4, d - 2.1, d - 1.4, 1.1), deep && at('seats', 0.8, m - 0.4, 1.1, d - 1.2, 0.74); break;
    case 'home': if (deep) at('bed', 0.9, m - 0.9, d - 3.2, d - 0.3, 0.6), at('sofa', m + 0.7, w - 0.8, d - 1.6, d - 0.4, 0.8), at('table', m + 1.4, w - 1.5, d - 3, d - 2.2, 0.42); else at('desk', 1, m - 1, d - 1.3, d - 0.3, 0.75), at('sofa', m + 1, w - 1.4, d - 1.5, d - 0.3, 0.8); break;
    case 'game': at('screen', 0.4, w - 0.4, d - 0.4, d - 0.1, 2.4), at('desk', 1.2, m - 0.9, 1.4, 2.1, 1.05, 1), at('gond', m + 0.9, w - 1.1, 1.4, 2.4, 1.4); break;
    case 'claw': at('claw', 0.5, w - 0.5, d - 1.3, d - 0.2, 1.9); break;
  }
  return out;
}
/** A convex piece less a rectangle: what is left of it, in convex pieces. */
export function less(p: Q[], r: R4): Q[][] {
  const cut = (q: Q[], k: 0 | 1, v: number, sign: 1 | -1): Q[] => q.flatMap((a, i) => { const b = q[(i + 1) % q.length], da = (a[k] - v) * sign, db = (b[k] - v) * sign, o: Q[] = da <= 0 ? [a] : []; if (da < 0 !== db < 0 && da !== db) { const e = da / (da - db); o.push([a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e]); } return o; });
  const mid = cut(cut(p, 0, r[0], -1), 0, r[2], 1), size = (q: Q[]) => Math.abs(q.reduce((s, a, i) => s + a[0] * q[(i + 1) % q.length][1] - q[(i + 1) % q.length][0] * a[1], 0)) / 2;
  return [cut(p, 0, r[0], 1), cut(p, 0, r[2], -1), cut(mid, 1, r[1], 1), cut(mid, 1, r[3], -1)].filter((q) => q.length > 2 && size(q) > 0.01);
}
/** The floor of a storey in convex pieces. */
export const pieces = (f: Floor, holes = f.holes): Q[][] => holes.reduce((l, h) => l.flatMap((p) => less(p, h)), f.polys);
/** The rails round a hole: its sides less the ends of the flights that land there. */
export function rails(f: Floor, h: R4): [Q, Q][] {
  const out: [Q, Q][] = [[[h[0], h[1]], [h[2], h[1]]], [[h[0], h[3]], [h[2], h[3]]]], low = f.y;
  for (const s of [h[0], h[2]]) {
    let t = h[1];
    const ends = FLIGHTS.filter((q) => q.r[1] >= h[1] - 0.5 && q.r[3] <= h[3] + 0.5 && q.r[0] < h[2] && q.r[2] > h[0] && ((Math.abs(q.y1 - low) < 0.01 && Math.abs((q.back ? q.r[0] : q.r[2]) - s) < 0.1) || (Math.abs(q.y0 - low) < 0.01 && Math.abs((q.back ? q.r[2] : q.r[0]) - s) < 0.1))).sort((a, b) => a.r[1] - b.r[1]);
    for (const e of [...ends.map((q) => [q.r[1], q.r[3]]), [h[3], 0]]) { if (e[0] - t > 0.12) out.push([[s, t], [s, e[0]]]); t = e[1]; }
  }
  return out;
}
/** The lanes of a flight: its strip, and whether it goes up. Each is a metre wide between its cheeks. */
export const lanes = (q: Flight) => [{ t0: q.r[1] + 0.2, t1: q.r[1] + 1.35, up: true }, { t0: q.r[3] - 1.35, t1: q.r[3] - 0.2, up: false }];
