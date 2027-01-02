// The department store's storeys as numbers (no drawing here: the walker's first script reads it too, walk.ts): the curved mall round a
// boat-shaped island, six long voids and the great one before its bow, the banks of moving stairs, the bays of shops along both sides.
// From the architects' ground plan, the plans of the second and third floors as built and the store's own plan of the first
// (docs/districts/yeouido.md 10). Coordinates: o across from the middle (u = MID + o), v along, as in storeplan.ts.
import { uv, type P2 } from './storeplan';

export const MID = 53.5;
/** A point of the plan on the map. */
export const ov = (o: number, v: number): P2 => uv(MID + o, v);
/** Heights of the floors 1F to 6F (the first lies level over pavements that rise 0.3 m from the avenue to the other side). */
export const FL = [0.36, 8, 14.5, 21, 27.5, 33.3];
/** Undersides of the ceilings over them. */
export const CEIL = [6.5, 13, 19.5, 26, 32.2, 37.6];
/** Half the width of the mall at v: shop fronts stand on this line. */
export const S = (v: number) => 18.5 + 10 * Math.max(0, 1 - ((v - 52) / 56) ** 2);
/** How deep the shops are behind it (the store's low ends are narrower). */
export const deepAt = (v: number) => (v < -15 || v > 114 ? 5.8 : 8);
/** The edge of the sixth floor's balconies, its fronts, their backs; where the end decks begin and end. */
export const E6 = (v: number) => S(v) - 6.2, F6 = 27, B6 = 34.6, T6 = -6, H6 = 104.8;
export const A0 = -27.4, A5 = -16, Z0 = 120, ZB = 127.6;
/** Bays of shops along both sides (v), the two lift lobbies, the way through from door to door. */
export const BAYS: P2[] = [[A0, -15.4], [-15.4, -3.3], [0, 9], [9, 17.6], [17.6, 26.6], [26.6, 35.8], [35.8, 45.6], [58.6, 67.6], [67.6, 76.6], [76.6, 85.6], [85.6, 94.4], [94.4, 103], [106.2, 114.4]];
export const LIFTS: P2[] = [[-3.3, 0], [103, 106.2]], WAY: P2 = [45.6, 58.6];
/** Bays at the hotel's end (o). */
export const ENDS: P2[] = [[-18.4, -11], [-11, -3.7], [-3.7, 3.7], [3.7, 11], [11, 18.4]];
export const BAYS6: P2[] = [[-15.6, -4], [-4, 7], [7, 18], [18, 29], [29, 40], [40, 51], [51, 62], [62, 73], [73, 84], [84, 95], [95, 106], [106, 119.6]];

/** Corners cut round, three points each; `keep`: those left sharp. */
export function soften(p: P2[], r: number, keep: number[] = [], n = 2): P2[] {
  return p.flatMap((b, i) => {
    if (keep.includes(i)) return [b];
    const a = p[(i + p.length - 1) % p.length], c = p[(i + 1) % p.length], to = (q: P2): P2 => { const l = Math.hypot(q[0] - b[0], q[1] - b[1]), t = Math.min(0.45, r / l); return [b[0] + (q[0] - b[0]) * t, b[1] + (q[1] - b[1]) * t]; }, s = to(a), e = to(c);
    return Array.from({ length: n + 1 }, (_, k): P2 => { const t = k / n, w = 1 - t; return [w * w * s[0] + 2 * w * t * b[0] + t * t * e[0], w * w * s[1] + 2 * w * t * b[1] + t * t * e[1]]; });
  });
}
/** A void between the mall and the island, s the side. */
const side = (s: number, v0: number, v1: number): P2[] => {
  const vs = Array.from({ length: 4 }, (_, i) => v0 + ((v1 - v0) * i) / 3), p: P2[] = [...vs.map((v): P2 => [s * (S(v) - 4.2), v]), ...[...vs].reverse().map((v): P2 => [s * (S(v) - 9.4), v])];
  return soften(p, 2.4, [1, 2, 5, 6]);
};
/** The banks of moving stairs: each runs across, its foot at o = -8 and its head at o = 8; v0..v1 the opening, `lanes` their middles, floors served. */
export interface Bank { v0: number; v1: number; lanes: number[]; from: number; to: number; /** How many floors it goes down under the first. */ down: number }
export const BANKS: Bank[] = [
  { v0: 47.8, v1: 55.4, lanes: [48.8, 50.5, 52.7, 54.4], from: 0, to: 4, down: 2 },
  { v0: -18.8, v1: -15.2, lanes: [-17.85, -16.15], from: 0, to: 3, down: 1 },
  { v0: 105.4, v1: 109, lanes: [106.35, 108.05], from: 0, to: 5, down: 2 },
];
/** The two up to the café's deck from the garden: o, v of their feet and heads. */
export const CAFE = { o: [-7.3, -5.6], v0: 42.2, v1: 27.6, x0: -8.4, x1: -4.6 };
export const GREAT: P2[] = (() => {
  const inn: P2[] = [[17.4, 83.6], [15.6, 88.4], [7.6, 97], [2.6, 99.2]], far: P2[] = [[15.4, 104.8], [8, 104.8], [8, 109.6]], lat: P2[] = [[S(83.6) - 4.2, 83.6], [S(94) - 4.2, 94]];
  const half = [...inn.slice().reverse(), ...lat, ...far], m = half.map(([o, v]): P2 => [-o, v]).reverse(), all = [...half, ...m], n = half.length;
  return soften(all, 2, [n - 2, n - 1, n, n + 1]);
})();
export const VOIDS: P2[][] = [...[-1, 1].flatMap((s) => [side(s, -12, 4.5), side(s, 10.5, 43), side(s, 61, 78)]), GREAT];
const bankHole = (b: Bank): P2[] => [[-8, b.v0], [8, b.v0], [8, b.v1], [-8, b.v1]];
/** What is open in floor i (0 the first). */
export const holes = (i: number): P2[][] => (i === 5 ? [] : i === 0 ? BANKS.map(bankHole) : [...VOIDS, bankHole(BANKS[0]), ...(i < 4 ? [bankHole(BANKS[1])] : [])]);
/** The outline of floor i's mall alone, or with the shops. */
export function outline(i: number, shops: boolean): P2[] {
  const v0 = i === 4 ? A5 : A0, e = (v: number) => S(v) + (shops ? deepAt(v) : 0), vs = [v0, ...(shops && i < 4 ? [-15.4, -14.99] : []), ...[-4, 9, 22, 35, 45.6, 58.6, 71, 84, 97, 108], ...(shops ? [113.99, 114.01] : []), Z0].filter((v) => v >= v0);
  const r = vs.map((v): P2 => [e(v), v]);
  const end: P2[] = shops && i < 4 ? [[18.4, Z0], [18.4, ZB]] : [];
  return [...r, ...end, ...[...end].reverse().map(([o, v]): P2 => [-o, v]), ...[...r].reverse().map(([o, v]): P2 => [-o, v])];
}
/** The sixth floor: two balconies with what lies behind their fronts, a deck at each end, the way to the café and its deck. */
export const SIX = (() => {
  const vs = [T6, 6, 18, 30, 42, 52, 62, 74, 86, 96, H6], wing = (s: number): P2[] => [...vs.map((v): P2 => [s * E6(v), v]), [s * B6, H6], [s * B6, T6]];
  const towers: P2[] = [[-B6, A5], [B6, A5], [B6, T6], [-B6, T6]], hotel: P2[] = [[-B6, H6], [-8, H6], [-8, 109.6], [8, 109.6], [8, H6], [B6, H6], [B6, Z0], [-B6, Z0]];
  const bridge: P2[] = [[-5, T6], [5, T6], [5, 4.4], [-5, 4.4]], cafe: P2[] = soften([[-9.5, 4], [9.5, 4], [9.5, 27.6], [-9.5, 27.6]], 5, [3], 4);
  return { wings: [wing(-1), wing(1)], towers, hotel, bridge, cafe, edges: [...[-1, 1].map((s) => vs.map((v): P2 => [s * E6(v), v]))] };
})();
/** Piers of stone round the island, round posts beside the voids (o, v). */
export const PIERS: P2[] = [-1, 1].flatMap((s) => [[8.2, -6.5], [12.2, 7.4], [13.6, 16], [14, 24.6], [14, 33.2], [14, 41.4], [14, 63], [14, 71.6], [13.6, 80]].map(([o, v]): P2 => [s * o, v]));
export const POSTS: P2[] = [-1, 1].flatMap((s) => [-10, 3, 12, 27, 41.6, 62.4, 76.6].map((v): P2 => [s * (S(v) - 3.9), v]));
/** Cores of the island: stairs, lifts for goods, fitting rooms (o half, v0, v1), 1F to 4F. */
export const CORES: [number, number, number][] = [[5.4, 1, 14], [5.6, 22.5, 37], [5.4, 67, 79]];
/** The pool of the first floor and its smaller sister (o, v, half sizes). */
export const POOLS: [number, number, number, number][] = [[-7, 96.5, 7.6, 5.4], [8.8, 98.2, 4.4, 3.5]];

/** The islands of the makers of cosmetics on the first floor (o, v, half sizes). */
export const STANDS: [number, number, number, number][] = [
  ...[-8, -3.5, 17.5, 20, 40.5, 44].flatMap((v) => (v < -5 ? [-5, 0, 5] : v < 0 ? [-7, 0, 7] : v < 30 ? [-9.5, 9.5] : [-9, -3, 3, 9]).map((o): [number, number, number, number] => [o, v, 1.5, 0.55])),
  ...[4, 11, 26, 33].flatMap((v) => [-1, 1].map((s): [number, number, number, number] => [s * (v < 15 ? 9.3 : 10.6), v, 1.2, 0.6])), ...[59.4, 62.6].flatMap((v) => [-9.5, -3.2, 3.2, 9.5].map((o): [number, number, number, number] => [o, v, 1.5, 0.6])),
];
/** Round stands out in its hall (o, v, half width). */
export const CARTS: [number, number, number][] = [[-17.6, 6, 0.9], [17.6, 2, 0.8], [-17.6, 24.5, 0.8], [18, 33, 0.9], [-18, 37.4, 0.7], [18, 67.4, 0.9], [-17.8, 72, 0.9], [-9, -14.4, 0.8], [9, -14.4, 0.9]];
/** A shape with holes as four-cornered pieces without any (cut along v): floors for play/climb.ts. */
export function pieces(outer: P2[], holes: P2[][]): P2[][] {
  const rings = [outer, ...holes], cuts = [...new Set(rings.flat().map((p) => Math.round(p[1] * 10) / 10))].sort((a, b) => a - b), out: P2[][] = [];
  const at = (v: number, m: number) => { // (edges that cross the middle of the slice, by where they are at v)
    const l: [number, number][] = [];
    for (const r of rings) for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; if (a[1] > m !== b[1] > m) { const g = (q: number) => a[0] + ((b[0] - a[0]) * (q - a[1])) / (b[1] - a[1]); l.push([g(m), g(v)]); } }
    return l.sort((p, q) => p[0] - q[0]).map((p) => p[1]);
  };
  for (let i = 0; i + 1 < cuts.length; i++) {
    const a = cuts[i], b = cuts[i + 1], m = (a + b) / 2, p = at(a, m), q = at(b, m);
    for (let j = 0; j + 1 < p.length; j += 2) if (p[j + 1] - p[j] + q[j + 1] - q[j] > 0.02) out.push([[p[j], a], [p[j + 1], a], [q[j + 1], b], [q[j], b]]);
  }
  return out;
}
/** The first floor's ways in (o, v corners), and where they slope from the pavement up to the floor: front, towers' side, apartments', both corners by the hotel. */
export const LOBBY: P2[][] = [
  [[-44, 45.6], [-44, 58.6], [-S(58.6), 58.6], [-S(45.6), 45.6]], [[S(45.6), 45.6], [S(58.6), 58.6], [44, 58.6], [44, 45.6]],
  [[50.8, 42.4], [50.8, 61.6], [44, 61.6], [44, 42.4]],
  ...[-1, 1].map((s): P2[] => [[s * 18.4, 114.6], [s * 33.6, 129.6], [s * 24.4, 129.6], [s * 18.4, 122.4]]),
];
/** A slope: corners, the middle of its foot, which way it goes (o, v), how long, from what height. */
export const RAMPS: { p: P2[]; o: P2; to: P2; len: number; y: number }[] = [
  { p: [[-51.2, 42.4], [-44, 42.4], [-44, 61.6], [-51.2, 61.6]], o: [-50.6, 52], to: [1, 0], len: 6.6, y: 0 },
  ...[-1, 1].map((s) => ({ p: [[s * 24.4, 129.6], [s * 33.6, 129.6], [s * 35.4, 131.4], [s * 35.4, 136.4], [s * 24.6, 136.4]] as P2[], o: [s * 30, 136.2] as P2, to: [0, -1] as P2, len: 6.6, y: -0.08 })),
];
