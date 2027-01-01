// The department store's own plan, read by its builders and by places.ts (nothing heavy here): u runs from its front on
// 국제금융로 (0) to the apartments' side (107), v from the two red towers (-32) to the hotel (136). Lengths and the places of the
// eight trusses are from a picture looking straight down and the architects' ground plan (docs/districts/yeouido.md 8).
export type P2 = [number, number];
/** Where u = v = 0 is on the map, and a point on along u. */
export const O: P2 = [187.65, 3459.25], E: P2 = [262, 3400.5];
const l = Math.hypot(E[0] - O[0], E[1] - O[1]), t = [(E[0] - O[0]) / l, (E[1] - O[1]) / l];
export const uv = (u: number, v: number): P2 => [O[0] + t[0] * u - t[1] * v, O[1] + t[1] * u + t[0] * v];
/** A box of places.ts OUTSIDE in this plan. */
export const ubox = (u0: number, u1: number, v0: number, v1: number, h: number) => [...uv((u0 + u1) / 2, (v0 + v1) / 2), Math.atan2(-t[1], t[0]), (u1 - u0) / 2, (v1 - v0) / 2, h];
/** The two long wings (u), their length (v), the trusses (v), the glass court between the wings (v). */
export const W0 = 3, W1 = 29, X0 = 78, X1 = 104, V0 = -32, V1 = 136, CRANES = [-11.9, 30.7, 73.3, 115.9], C0 = -16, C1 = 120;
/** Heights: glass at the pavement, screens, glass of the terrace, recess, grey box. */
export const Y1 = 10.3, Y2 = 27.7, Y3 = 34.9, Y4 = 37.8, H = 47;
/** The hotel: where its own plan begins (its rear glass is 2.5 m on), 13 m off the map's corner so that its end slabs stand on the map's outline. */
export const HOTEL_A = uv(24.6, 138), HOTEL_B = uv(74.6, 138);
