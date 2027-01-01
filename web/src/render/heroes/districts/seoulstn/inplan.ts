// The inside of 서울역 as numbers: floors, rooms, what stands in them, its moving stairs. Read by walk.ts (what one walks on and not
// through) and by the builders (hallin.ts, upstairs.ts, trackside.ts), so that what is drawn is what one meets. No drawing code here:
// it is in the game's first script. Heights over the square at KTX_ON; sources in docs/districts/seoulstn.md 9.
import { landAt } from './land';
import { KTX_ON } from './pavements';

export type V = [number, number];
export const DECK = 4.75, FLOOR = 5.35, F3 = 10.95, F4 = 16.15, N = 16, H0 = landAt(...KTX_ON);
export const T = (x: number, z: number) => landAt(x, z) - H0;
export const mix = (a: V, b: V, t: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
export const len = (a: V, b: V) => Math.hypot(b[0] - a[0], b[1] - a[1]);
/** A point `u` along a..b and `d` to its front (places.ts boxAt: the same way round). */
export const at = (a: V, b: V, u: number, d: number): V => { const l = len(a, b), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; return [a[0] + t[0] * u - t[1] * d, a[1] + t[1] * u + t[0] * d]; };
export function arc(a: V, m: V, b: V, n: number): V[] { // (station.ts arc3)
  const d = 2 * (a[0] * (m[1] - b[1]) + m[0] * (b[1] - a[1]) + b[0] * (a[1] - m[1])), s = (p: V) => p[0] * p[0] + p[1] * p[1];
  const cx = (s(a) * (m[1] - b[1]) + s(m) * (b[1] - a[1]) + s(b) * (a[1] - m[1])) / d, cz = (s(a) * (b[0] - m[0]) + s(m) * (a[0] - b[0]) + s(b) * (m[0] - a[0])) / d, r = Math.hypot(a[0] - cx, a[1] - cz);
  const g = (p: V) => Math.atan2(p[1] - cz, p[0] - cx), t0 = g(a), w = (v: number) => ((v % 6.283185) + 6.283185) % 6.283185;
  let t = w(g(b) - t0);
  if (w(g(m) - t0) > t) t -= 6.283185;
  return Array.from({ length: n + 1 }, (_, i) => [cx + Math.cos(t0 + (t * i) / n) * r, cz + Math.sin(t0 + (t * i) / n) * r] as V);
}
/** The hall's outer and inner curves, sixteen bays from west to east. */
export const gO = arc([3908.5, 357.5], [3991, 380.5], [4081, 349], N), gI = arc([3925, 320], [3991, 340.5], [4060.3, 315.2], N);
/** The hall's own grid: bay (0 west .. 16 east), share of the way from the shops (0) to the tracks (1, some 40 m); below 0 in under the block. */
export function P(i: number, t: number): V { const j = Math.max(0, Math.min(N - 1, Math.floor(i))), e = i - j; return mix(mix(gI[j], gI[j + 1], e), mix(gO[j], gO[j + 1], e), t); }
/** A piece of floor in that grid, its long sides following the curve. */
export function quad(i0: number, i1: number, t0: number, t1: number): V[] {
  const is = [i0]; for (let i = Math.floor(i0) + 1; i < i1 - 1e-3; i++) is.push(i); is.push(i1);
  return [...is.map((i) => P(i, t0)), ...[...is].reverse().map((i) => P(i, t1))];
}

// ---- the rooms: [storey floor, bay from, bay to, front (share), depth (m), what, its name in names.json, front: 0 glass with a wide doorway, 1 open]
export type Kind = 'conv' | 'gift' | 'toys' | 'pharm' | 'books' | 'cafe' | 'bakery' | 'burger' | 'noodle' | 'dine' | 'court' | 'goods' | 'travel' | 'forces' | 'ticket' | 'machine' | 'toilet' | 'police' | 'wait' | 'beauty';
export type Room = { y: number; i0: number; i1: number; t: number; d: number; kind: Kind; name: string; open?: boolean; a: V; b: V; w: number; /** how much narrower (north) or wider (south) a metre further in */ q: number };
const R = (y: number, i0: number, i1: number, t: number, d: number, kind: Kind, name: string, open = false): Room => { const s = t > 0.5, a = P(s ? i1 : i0, t), b = P(s ? i0 : i1, t); return { y, i0, i1, t, d, kind, name, open, a, b, w: len(a, b), q: s ? -1 / 111 : 1 / 111 }; };
export const SOUTH = 0.83;
export const ROOMS: Room[] = [
  // the hall's northern side, under the gallery (map data of 2026 and photographs: the order of the trades)
  R(FLOOR, 1, 2.2, 0, 9.6, 'conv', 'seoulstn_st_cvs', true), R(FLOOR, 2.2, 3.4, 0, 9.6, 'gift', 'seoulstn_in_gift'), R(FLOOR, 3.4, 4.8, 0, 9.6, 'cafe', 'seoulstn_st_cafe'), R(FLOOR, 4.8, 6, 0, 9.6, 'bakery', 'seoulstn_st_pastry'),
  R(FLOOR, 6, 7.2, 0, 9.6, 'toys', 'seoulstn_in_toys'), R(FLOOR, 7.2, 8.4, 0, 9.6, 'burger', 'seoulstn_st_food'), R(FLOOR, 8.4, 9.6, 0, 9.6, 'burger', 'seoulstn_st_burger'),
  R(FLOOR, 11.6, 12.6, 0, 8.6, 'pharm', 'seoulstn_in_pharm'), R(FLOOR, 12.6, 13.8, 0, 7, 'books', 'seoulstn_in_books'), R(FLOOR, 13.8, 15, 0, 5.4, 'noodle', 'seoulstn_st_noodle'),
  // its southern side, between it and the tracks
  R(FLOOR, 1.7, 3.4, SOUTH, 6.2, 'forces', 'seoulstn_in_forces'), R(FLOOR, 3.4, 5, SOUTH, 6.2, 'goods', 'seoulstn_in_goods', true), R(FLOOR, 6, 6.95, SOUTH, 6.2, 'travel', 'seoulstn_in_travel'),
  R(FLOOR, 6.95, 9.5, SOUTH, 6.2, 'ticket', 'seoulstn_in_ticket', true), R(FLOOR, 9.5, 11, SOUTH, 6.2, 'machine', 'seoulstn_in_buy', true), R(FLOOR, 12, 13.2, SOUTH, 6.2, 'toilet', 'seoulstn_in_wc', true), R(FLOOR, 13.2, 14.4, SOUTH, 6.2, 'police', 'seoulstn_in_police', true),
  // the third floor
  R(F3, 1, 3.2, 0, 10.6, 'wait', 'seoulstn_in_wait', true), R(F3, 3.2, 5.4, -0.02, 10.4, 'bakery', 'seoulstn_in_bread'), R(F3, 5.4, 8.3, -0.11, 7, 'cafe', 'seoulstn_in_hollos'), R(F3, 10.7, 12.2, -0.02, 10.4, 'burger', 'seoulstn_in_queen'), R(F3, 12.2, 15, 0, 10.6, 'court', 'seoulstn_in_court', true),
  // the fourth: the restaurants' street
  R(F4, 1, 3.3, -0.22, 5.6, 'dine', 'seoulstn_in_mill'), R(F4, 3.3, 5.6, -0.22, 5.6, 'dine', 'seoulstn_in_naeng'), R(F4, 5.6, 7.9, -0.22, 5.6, 'dine', 'seoulstn_in_sushi'), R(F4, 7.9, 10.2, -0.22, 5.6, 'dine', 'seoulstn_in_beef'), R(F4, 10.2, 12.6, -0.22, 5.6, 'dine', 'seoulstn_in_peach'), R(F4, 12.6, 15, -0.22, 5.6, 'cafe', 'seoulstn_in_middle', true),
];
/** A point of a room: u along its front, v metres in. */
export const inRoom = (r: Room, u: number, v: number): V => at(r.a, r.b, r.w / 2 + (u - r.w / 2) * (1 - v * r.q), -v);

/** What stands in a room: kind, from and to along the front, from and to inwards, height. Those under 0.5 m high are stepped over. */
export type Item = ['gond' | 'wall' | 'side' | 'tab' | 'till' | 'bar' | 'table' | 'sofa' | 'desk' | 'box', number, number, number, number, number];
export function fit(r: Room): Item[] {
  const { w, d, kind } = r, o: Item[] = [], grid = (s: number, u0: number, v0: number, v1: number, du: number, dv: number, put: (u: number, v: number) => void) => { for (let v = v0; v <= v1; v += dv) for (let u = u0; u <= w - u0 + 0.01; u += du) if (Math.abs(u - w / 2) > s) put(u, v); };
  if (kind === 'conv') {
    o.push(['wall', 0.3, w - 0.3, d - 0.75, d - 0.08, 2.1], ['till', w - 2.7, w - 0.5, 1.5, 2.2, 1]);
    for (let u = 1.6; u < w - 3.4; u += 2.5) o.push(['gond', u, u + 0.9, 1.6, d - 2.6, 1.45]);
  } else if (kind === 'gift' || kind === 'toys' || kind === 'books' || kind === 'goods' || kind === 'pharm' || kind === 'beauty') {
    o.push(['wall', 0.5, w - 0.5, d - 0.5, d - 0.06, 2.3], ['side', 0.06, 0.48, 1, d - 0.8, 2.2], ['side', w - 0.48, w - 0.06, 1, d - 0.8, 2.2]);
    if (kind === 'pharm') o.push(['till', 1.9, w - 1.9, d - 2.3, d - 1.7, 1]);
    else o.push(['till', w - 3.1, w - 1.2, d - 2.5, d - 1.9, 1]);
    for (let v = 1.8; v < d - 3.2; v += 2.6) for (const e of [-1, 1]) for (let j = 0, u = w / 2 + e * 1.1 - (e < 0 ? 1.5 : 0); u > 1.3 && u < w - 2.7; u += e * 2.6, j++) o.push(['tab', u, u + 1.5, v, v + 1.05, 0.85]);
  } else if (kind === 'cafe' || kind === 'bakery' || kind === 'burger' || kind === 'noodle' || kind === 'dine') {
    o.push(['bar', w * 0.28, w - 0.5, d - 2.5, d - 1.85, 1.08]);
    let v0 = 1.5;
    if (kind === 'bakery') { o.push(['side', 0.06, 0.48, 1, d - 1, 2]); for (let u = 1.8; u < w - 2; u += 3) if (Math.abs(u + 0.9 - w / 2) > 1.5) o.push(['tab', u, u + 1.8, 1.3, 2.4, 0.85]); v0 = 4; }
    grid(1.1, 1.3, v0, d - 3.5, 2.3, 2, (u, v) => o.push(['table', u - 0.35, u + 0.35, v - 0.35, v + 0.35, 0.74]));
  } else if (kind === 'court') {
    for (const e of [0, 1, 2, 3, 4]) { const s = (w - 1.6) / 5; o.push(['bar', 0.8 + e * s + 0.25, 0.8 + (e + 1) * s - 0.25, d - 2.5, d - 1.85, 1.08]); }
    grid(1.2, 2, 2, d - 4.4, 2.6, 2.2, (u, v) => o.push(['table', u - 0.5, u + 0.5, v - 0.35, v + 0.35, 0.74]));
  } else if (kind === 'wait') {
    for (let v = 1.9; v < d - 1.5; v += 2.7) for (let u = 1.2; u < w - 2.6; u += 2.9) if (Math.abs(u + 0.9 - w / 2) > 0.6) o.push(['sofa', u, u + 1.8, v, v + 0.85, 0.72]);
    o.push(['wall', 1, w - 1, d - 0.5, d - 0.06, 2]);
  } else if (kind === 'forces') {
    o.push(['desk', 1, w / 2 - 1.9, 1, 1.5, 0.95], ['desk', w / 2 + 1.9, w - 1, 1, 1.5, 0.95], ['wall', 1, w * 0.5, d - 0.5, d - 0.06, 1.6], ['till', w * 0.66, w - 1, d - 2.2, d - 1.6, 1.05]);
    for (let u = 1.6; u < w / 2 - 2; u += 2.6) o.push(['table', u, u + 1.1, 3, 3.8, 0.74]);
  } else if (kind === 'travel') o.push(['till', 1, w - 1, d - 2.3, d - 1.6, 1], ['tab', 1.2, 2.4, 1.6, 2.2, 1.05], ['side', w - 0.48, w - 0.06, 1, d - 2.6, 2]);
  else if (kind === 'ticket') o.push(['till', 0.5, w - 0.5, 0.15, 0.95, 1.1], ['box', 0, w, 0.95, 1.05, 2.6]);
  else if (kind === 'machine') o.push(['box', 0.5, w - 0.5, 0, 0.7, 2.1], ['box', 0, w, 0.7, 0.8, 3]);
  else if (kind === 'toilet') o.push(['box', 0, w * 0.55, 0, 0.75, 2.05], ['box', w * 0.55, w * 0.62, 0, d - 0.1, 2.6], ['box', w * 0.62, w, d - 1.9, d - 1.8, 2.6]);
  else if (kind === 'police') o.push(['box', 0, w * 0.5, 0, 0.75, 2.05], ['box', 0, w * 0.5, 0.75, 0.85, 2.6], ['till', w * 0.55, w - 0.6, 2.6, 3.3, 1.05]);
  return o;
}
/** A wall: from, to, foot, top, half its thickness. */
export type Seg = [V, V, number, number, number];
/** The walls of the rooms: both sides, the back, glass before those not open. */
export function roomWalls(): Seg[] {
  const o: Seg[] = [];
  for (const r of ROOMS) {
    const y1 = r.y + 3.2, A = inRoom(r, 0, 0), B = inRoom(r, r.w, 0), C = inRoom(r, r.w, r.d), D = inRoom(r, 0, r.d);
    o.push([A, D, r.y, y1, 0.07], [B, C, r.y, y1, 0.07], [D, C, r.y, y1, 0.07]);
    if (!r.open) o.push([A, inRoom(r, r.w / 2 - DOOR, 0), r.y, y1, 0.06], [inRoom(r, r.w / 2 + DOOR, 0), B, r.y, y1, 0.06]);
  }
  return o;
}
/** Half the doorway of a room with a glass front. */
export const DOOR = 1.6;

// ---- the members' lounge in its copper frame, over the hall on the third floor: its glass, its door on the passage behind
export const LOUNGE = { i0: 5.85, i1: 8.2, t0: -0.005, t1: 0.132 };
// ---- the outlet behind the shops: the passage from the hall, its floor, the way out under the round corner
export const OUTLET = { x0: 3994, x1: 4044, z0: 264, z1: 315, out: [267.4, 270.8] as V, way: [9.6, 11.6] as V };
/** Its racks and tables: middle, half sizes, kind (0 rails, 1 table, 2 pillar, 3 the till). */
export const RACKS: [number, number, number, number, number][] = (() => {
  const o: [number, number, number, number, number][] = [];
  for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) {
    const x = 3999.5 + a * 12.4, z = 270 + b * 12;
    if (a === 3 && b === 0) { o.push([x - 3, z + 3, 1.6, 0.6, 0]); continue; }
    o.push([x - 2, z - 1.6, 1.7, 0.45, 0], [x - 2, z + 1.8, 1.7, 0.45, 0], [x + 2.4, z - 1.6, 1.1, 0.55, 1], [x + 2.4, z + 1.8, 0.9, 0.45, 0]);
  }
  for (const x of [4005.8, 4030.6]) for (const z of [276, 288, 300]) o.push([x, z, 0.45, 0.45, 2]);
  o.push([4018.2, 288, 1.6, 0.5, 3]);
  for (const z of [318.4, 321.6, 324.8]) o.push([4009.6, z, 1.5, 0.45, 0], [4020, z, 1.5, 0.45, 0]); // (in the way to it)
  return o;
})();

/** Where the white pipes stand on the gallery's edge (bays; station.ts draws them, walk.ts keeps one off). */
export const TREES = [2, 4, 9, 11, 13];
// ---- moving stairs of the hall: foot, head, how they run (`up` the lane that goes up)
export type Lane = { p: V; yp: number; q: V; yq: number; move: number };
const pair = (i0: number, i1: number, t: number, s: number, yp: number, yq: number): Lane[] => [0, 1].map((e) => { const k = t + (e * 1.7 * s) / 40.6; return { p: P(i0, k), yp, q: P(i1, k), yq, move: e ? -0.5 : 0.5 }; });
export const LANES: Lane[] = [...pair(3.2, 4.62, 0.155, 1, FLOOR, F3), ...pair(13.6, 12.18, 0.155, 1, FLOOR, F3), ...pair(8.8, 10.15, -0.05, -1, F3, F4)];
// ---- over and beside the tracks
/** Platforms (edges where the map has them at the middle of the hall), the numbers of their tracks. */
export const PF: [number, number, string][] = [[3941.6, 3950.9, '13·14'], [3959.2, 3967.8, '11·12'], [3975.5, 3984.8, '9·10'], [3993, 4004.5, '7·8'], [4017.5, 4027, '5·6'], [4042.2, 4052.5, '3·4']];
/** Where each ends in the south (the map's track comes across the last one's end). */
export const PFEND = [632, 632, 632, 632, 632, 569];
/** Their top; the floor over the tracks' southern edge; the stairs' feet; the ends of the platforms one walks. */
export const PFY = landAt(4066, 470) - H0 + 1.1, EDGE = 418.6, FOOT = 433.4, PZ0 = 387, BX0 = 3938, BX1 = 4058;
/** Stairs to platform `m` (its middle): the flight of steps (half width), moving stairs `LX` to each side. */
export const STEPW = 1.45, LX = 2.45;
export const DOWN: Lane[] = PF.flatMap(([a, b]) => { const m = (a + b) / 2; return [-1, 1].map((s) => ({ p: [m + s * LX, FOOT] as V, yp: PFY, q: [m + s * LX, EDGE - 0.5] as V, yq: FLOOR, move: s > 0 ? 0.5 : -0.5 })); });
/** The floor over the tracks: from the hall's glass to the head of the stairs. */
export const BRIDGE: V[] = (() => { const o: V[] = [[BX0, EDGE]]; for (let i = 2.5; i < 14.6; i += 0.25) { const p = P(i, 0.998); if (p[0] > BX0 && p[0] < BX1) { if (o.length === 1) o.push([BX0, p[1]]); o.push(p); } } o.push([BX1, o[o.length - 1][1]], [BX1, EDGE]); return o; })();
/** What stands on it: x, z, half sizes, height, kind (0 kiosk, 1 information, 2 lift, 3 tiers of seats, 4 bench, 5 pillar with numbers). */
export const ONBRIDGE: [number, number, number, number, number, number][] = [
  ...[3955, 3989, 4010.8, 4034.6].map((x): [number, number, number, number, number, number] => [x, 407, 4.4, 2, 2.9, 0]), [3971.6, 407, 2, 1.6, 2.7, 1],
  ...PF.map(([a, b]): [number, number, number, number, number, number] => [(a + b) / 2, 401.5, 1.25, 1.35, 3.1, 2]), [4022, 391, 3.6, 1.5, 1.3, 3], [3980, 391, 3.6, 1.5, 1.3, 3],
  ...[3943.5, 3986.5, 3999, 4052.5].map((x): [number, number, number, number, number, number] => [x, 391, 1.5, 0.5, 0.8, 4]), ...PF.map(([a, b]): [number, number, number, number, number, number] => [(a + b) / 2 - 3.9, 416.6, 0.45, 0.25, 3.2, 5]),
];
/** Trains standing at the platforms: middle line, from, to, livery. Nothing of the map's runs here. */
export const TRAINS: [number, number, number, number][] = [[3991.35, 441, 628, 0], [3969.5, 441, 590, 1]];
/** In the hall: seats, tubs of green, stands: x, z by the grid (bay, share), half sizes, heading along the curve, height, kind (0 seats, 1 tub, 2 board, 3 trolleys, 4 round information desk). */
export const INHALL: [number, number, number, number, number, number][] = [
  ...[6, 7.2, 8.4, 9.6].flatMap((i): [number, number, number, number, number, number][] => [[i, 0.26, 1.9, 0.32, 0.85, 0], [i, 0.285, 1.9, 0.32, 0.85, 0]]), ...[5.7, 11.2, 2.4, 14.2].map((i): [number, number, number, number, number, number] => [i, 0.27, 0.75, 0.75, 1, 1]),
  ...[7.6, 8.2, 8.8].map((i): [number, number, number, number, number, number] => [i, 0.755, 0.45, 0.16, 1.9, 2]), [4.75, 0.795, 1.6, 0.35, 1, 3], [12.15, 0.79, 1.6, 0.35, 1, 3], [11.8, 0.31, 1.5, 1.5, 1.1, 4],
];
/** On the upper floors, by the grid: bay, share, half sizes, height, kind (0 a table of the terrace, 1 a trough of green, 2 a sofa). */
export const UP: [number, number, number, number, number, number, number][] = [
  ...[1.8, 2.7, 3.6, 4.5, 5.4, 6.3, 7.2, 8.1, 11.7, 12.6, 13.5, 14.4].map((i): [number, number, number, number, number, number, number] => [i, -0.065, 0.45, 0.35, 0.74, 0, F4]), ...[2.25, 4.05, 5.85, 7.65, 12.15, 13.95].map((i): [number, number, number, number, number, number, number] => [i, -0.105, 1.3, 0.32, 0.9, 1, F4]),
  ...[8.9, 9.5, 10.1].flatMap((i): [number, number, number, number, number, number, number][] => [[i, -0.18, 0.9, 0.42, 0.72, 2, F3], [i, -0.25, 0.9, 0.42, 0.72, 2, F3]]), [8.55, -0.2, 0.4, 1.2, 0.9, 1, F3],
];
