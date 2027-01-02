// What one walks on and not through in the department store (play/herowalk.ts): six storeys, three banks of moving stairs and the two
// up to the café, its five ways in. All of it from storefloors.ts, as the builders draw it.
import { boxAt, levelBox, type HeroWalk, type Plan } from '../../walk';
import { A0, A5, B6, BANKS, BAYS, BAYS6, CAFE, CARTS, CORES, deepAt, ENDS, F6, FL, GREAT, holes, LIFTS, LOBBY, MID, outline, ov, pieces, PIERS, POOLS, RAMPS, S, SIX, STANDS, VOIDS, WAY, Z0, ZB } from './storefloors';
import { BEDS, CARTS1, COLD, DECK, DEEP, DELI, DESK, EDGE, FOOD, FRESH, GATE, GREEN, LONG, LOW, MARKET, PASS, PILLARS, POPS, RACKS, SCREENS, SHAFTS, SHELF, SLAB, STAND, THINGS, TILLS, TRUCKS, WC, WELLS, WINE, YB, YOUNG, type Front } from './storebase';
import { uv, V0, V1, W0, W1, X0, X1, type P2 } from './storeplan';

const plans: Plan[] = [], walls: number[] = [], upper: number[] = [], M = (p: P2[]) => p.map(([o, v]) => ov(o, v));
const len = (a: P2, b: P2) => Math.hypot(b[0] - a[0], b[1] - a[1]), dir = (o: number, v: number): P2 => { const a = ov(0, 0), b = ov(o, v), l = len(a, b); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
/** A wall of one storey from a to b (o, v) between two heights. */
const wall = (a: P2, b: P2, y0: number, y1: number, t = 0.1) => { const p = ov(...a), q = ov(...b), l = len(p, q); if (l > 0.05) upper.push(...levelBox(p, q, 0, l, -t, t, y0, y1)); };
const rails = (r: P2[], y: number, skip: (m: P2, a: P2, b: P2) => boolean = () => false, closed = true) => { for (let i = 0; i + (closed ? 0 : 1) < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; if (!skip([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], a, b)) wall(a, b, y - 0.3, y + 1.12, 0.07); } };
const flat = (p: P2[], y: number) => plans.push({ poly: M(p), y, shiny: true });
/** A box (o0, o1, v0, v1) of one storey. */
const block = (o0: number, o1: number, v0: number, v1: number, y0: number, y1: number) => wall([o0, (v0 + v1) / 2], [o1, (v0 + v1) / 2], y0, y1, (v1 - v0) / 2);

// ---- the floors: 1F to 5F with their shops
for (let i = 0; i < 5; i++) for (const p of pieces(outline(i, true), holes(i))) flat(p, FL[i]);
for (const p of LOBBY) flat(p, FL[0]);
flat([[-16, -28.2], [16, -28.2], [16, A0], [-16, A0]], FL[0]); // (the towers' door)
for (const r of RAMPS) plans.push({ poly: M(r.p), y: r.y, slope: { o: ov(...r.o), u: dir(...r.to), len: r.len, rise: FL[0] - r.y } });
{ const o = ov(0, -33); plans.push({ poly: M([[-7.5, -33.2], [7.5, -33.2], [7.5, -28.2], [-7.5, -28.2]]), y: 0.16, slope: { o, u: dir(0, 1), len: 4.6, rise: 0.2 } }); }
for (const p of [...SIX.wings, SIX.towers, SIX.hotel, SIX.bridge, SIX.cafe]) flat(p, FL[5]);
// (over the wings' sixth floor and the café: the camera stays under)
for (const s of [-1, 1]) plans.push({ poly: M([[s * 24.5, A5], [s * B6, A5], [s * B6, Z0], [s * 24.5, Z0]]), y: 38.2, roof: true });

// ---- moving stairs: each lane with its two sides
function lane(a: P2, b: P2, y0: number, y1: number, speed: number, w = 1.1) {
  const l = len(a, b), t: P2 = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], at = (u: number, e: number): P2 => [a[0] + t[0] * u - t[1] * e, a[1] + t[1] * u + t[0] * e], line: P2[] = [[-0.25, y0], [1.2, y0], [l - 1.4, y1], [l + 0.25, y1]];
  for (let i = 0; i < 3; i++) {
    const [p, y] = line[i], [q, z] = line[i + 1], e = w / 2;
    plans.push({ poly: M([at(p, -e), at(p, e), at(q, e), at(q, -e)]), y, move: speed, slope: { o: ov(...at(p, 0)), u: dir(...t), len: q - p, rise: z - y } });
    const n = i === 1 ? 7 : 1;
    for (let k = 0; k < n; k++) for (const g of [-1, 1]) { const h0 = y + ((z - y) * k) / n, h1 = y + ((z - y) * (k + 1)) / n; wall(at(Math.max(0.1, p + ((q - p) * k) / n), g * (e + 0.16)), at(Math.min(l - 0.1, p + ((q - p) * (k + 1)) / n), g * (e + 0.16)), h0 - 0.25, h1 + 0.95, 0.06); }
  }
}
for (const b of BANKS) for (let f = b.from; f < b.to; f++) b.lanes.forEach((v, i) => lane([-8, v], [8, v], FL[f], FL[f + 1], i % 2 ? -0.5 : 0.5));
// (down under the street the same way: from the floor below up to this one)
const FY = (f: number) => (f < 0 ? YB[-f - 1] : FL[f]);
for (const b of BANKS) for (let f = -b.down; f < 0; f++) b.lanes.forEach((v, i) => lane([-8, v], [8, v], FY(f), FY(f + 1), i % 2 ? -0.5 : 0.5));
CAFE.o.forEach((o, i) => lane([o, CAFE.v0], [o, CAFE.v1], FL[4], FL[5], i ? -0.5 : 0.5));

// ---- rails round what is open: none where a stair comes up or goes down
for (let i = 1; i < 5; i++) {
  for (const r of VOIDS) if (r !== GREAT) rails(r, FL[i]);
  rails(GREAT, FL[i], (m) => m[1] > 105 && m[1] < 109.4);
  for (const b of [BANKS[0], ...(i < 4 ? [BANKS[1]] : [])]) for (const v of [b.v0, b.v1]) wall([-8, v], [8, v], FL[i] - 0.3, FL[i] + 1.12, 0.07);
}
{
  const y = FL[5];
  for (const e of SIX.edges) rails(e, y, undefined, false);
  for (const s of [-1, 1]) {
    wall([s * 5, -6], [s * SIX.edges[1][0][0], -6], y - 0.3, y + 1.12, 0.07), wall([s * 5, -6], [s * 5, 4], y - 0.3, y + 1.12, 0.07);
    wall([s * 8, 104.8], [s * SIX.edges[1][SIX.edges[1].length - 1][0], 104.8], y - 0.3, y + 1.12, 0.07);
  }
  wall([-8, 109.6], [8, 109.6], y - 0.3, y + 1.12, 0.07);
  rails(SIX.cafe, y, (m) => (Math.abs(m[0]) < 4.9 && m[1] < 5) || m[1] > 27.5, true), wall([-9.5, 27.6], [-8.4, 27.6], y - 0.3, y + 1.12, 0.07), wall([-4.6, 27.6], [4.5, 27.6], y - 0.3, y + 1.12, 0.07);
  for (const s of [-1, 1]) wall([s * 5, 4.05], [s * 4.5, 4.05], y - 0.3, y + 1.12, 0.07);
}

// ---- shops: their backs, the walls between them, fronts of the first floor's
for (let i = 0; i < 5; i++) {
  const y = FL[i], h = y + 4.6, bays = i ? [...BAYS, WAY] : BAYS;
  for (const s of [-1, 1]) {
    for (const [a, b] of [...bays, ...LIFTS]) {
      if (i === 4 && b <= A5 + 1) continue;
      const v0 = i === 4 ? Math.max(a, A5) : a, e = deepAt((v0 + b) / 2) - 0.25;
      wall([s * (S(v0) + e), v0], [s * (S(b) + e), b], y - 0.2, h);
      for (const v of [v0, b]) wall([s * (S(v) + 0.25), v], [s * (S(v) + e), v], y - 0.2, h);
      // show windows of the first floor on both sides of an open door of 3 m and more
      if (!i && b - a > 4) for (const [p, q] of [[0, 0.3], [0.7, 1]]) { const A = a + (b - a) * p, B = a + (b - a) * q; wall([s * S(A), A], [s * S(B), B], y - 0.2, h); }
    }
    // the corner by the hotel: open to its door below, closed above
    if (i) wall([s * 18.5, 114.4], [s * 18.5, Z0], y - 0.2, h);
  }
  if (i < 4) { for (const [a, b] of ENDS) { wall([a, ZB - 0.2], [b, ZB - 0.2], y - 0.2, h); for (const o of [a, b]) wall([o, Z0 + 0.25], [o, ZB - 0.2], y - 0.2, h); } for (const s of [-1, 1]) wall([s * 18.4, A0 + 0.1], [s * 24.2, A0 + 0.1], y - 0.2, h); }
  else wall([-18.5, Z0 - 0.1], [18.5, Z0 - 0.1], y - 0.2, h);
  if (i) wall([-24.2, i === 4 ? A5 + 0.1 : A0 + 0.1], [24.2, i === 4 ? A5 + 0.1 : A0 + 0.1], y - 0.2, h);
  if (i < 4) for (const [o, a, b] of CORES) block(-o, o, a, b, y - 0.2, h);
}
// piers, round posts, the pools of the first floor, its desk and the shop behind the stairs
for (const [o, v] of PIERS) block(o - 0.55, o + 0.55, v - 0.55, v + 0.55, 0, 26);
for (const [o, v, a, b] of POOLS) for (const q of [0, 1, 2]) { const k = [[1, 0.42], [0.8, 0.72], [0.45, 0.96]][q]; block(o - a * k[0], o + a * k[0], v - b * k[1], v + b * k[1], 0, FL[0] + 0.95); }
block(-12.6, -8.9, 50.4, 53.4, 0, FL[0] + 1.1), block(-6.5, 6.5, 112.6, 117.2, 0, 4.9);
for (const [o, v, a, b] of STANDS) block(o - a, o + a, v - b, v + b, 0, FL[0] + 1);
for (const [o, v, a] of CARTS) block(o - a, o + a, v - a, v + a, 0, FL[0] + 1.1);
for (const i of [1, 2, 3]) block(-4, 4, 85.6, 86.4, FL[i] - 0.1, FL[i] + 1.1);
// the café's house in the garden and the one on its deck
block(-4.6, 4.6, 10, 22, FL[4], FL[4] + 4.3), block(-4, 4, 11.6, 20.4, FL[5], FL[5] + 3);

// ---- the sixth floor: backs and sides of its rooms
for (const s of [-1, 1]) {
  wall([s * (B6 - 0.2), A5], [s * (B6 - 0.2), Z0], FL[5] - 0.2, 38);
  for (const v of new Set(BAYS6.flat())) wall([s * (F6 + 0.3), v], [s * (B6 - 0.2), v], FL[5] - 0.2, 38);
  for (const v of [A5 + 0.1, Z0 - 0.1]) wall([0, v], [s * B6, v], FL[5] - 0.2, 38);
}

// ---- the building's own walls with its five doors, the walls of the ways in
/** From a to b (u, v) with gaps (metres along). */
function outside(a: P2, b: P2, gaps: P2[] = [], t = 0.15, h = 47) { const p = uv(...a), q = uv(...b), l = len(p, q); let u = 0; for (const [g, e] of [...gaps, [l, 0]] as P2[]) { if (g - u > 0.05) walls.push(...boxAt(p, q, u, g, -t, t, h)); u = e; } }
outside([W0 - 0.6, V0], [W0 - 0.6, V1], [[52 - V0 - 1.7, 52 - V0 + 1.7]]), outside([X1 + 0.6, V0], [X1 + 0.6, V1], [[52 - V0 - 1.7, 52 - V0 + 1.7]]);
outside([W0 - 0.6, V0], [W1, V0]), outside([X0, V0], [X1 + 0.6, V0]), outside([W1, V0], [W1, V0 + 4]), outside([X0, V0], [X0, V0 + 4]), outside([W1, V0 + 4], [X0, V0 + 4], [[MID - W1 - 1.7, MID - W1 + 1.7]]);
outside([W0 - 0.6, V1], [W1, V1], [[19.7, 22.6]]), outside([X0, V1], [X1 + 0.6, V1], [[83.5 - X0 - 1.4, 83.5 - X0 + 1.4]]), outside([W1, V1 - 4.3], [X0, V1 - 4.3]), outside([W1, V1 - 4.3], [W1, V1]), outside([X0, V1 - 4.3], [X0, V1]);
for (const s of [-1, 1]) {
  for (const v of [42.3, 61.7]) block(Math.min(s * 51, s * 44), Math.max(s * 51, s * 44), v - 0.1, v + 0.1, 0, 7);
  for (const [v, w] of [[42.3, 45.5], [61.7, 58.7]]) wall([s * 44, v], [s * 44, w], 0, 7), wall([s * 44, w], [s * (S(w) + 7.9), w], 0, 7);
  wall([s * 18.4, 122.4], [s * 24.3, 129.4], 0, 7), wall([s * 24.3, 129.4], [s * 24.3, V1], 0, 7), wall([s * 18.5, 114.5], [s * 33.7, 129.5], 0, 7), wall([s * 33.7, 129.5], [s * 35.5, 131.3], 0, 7), wall([s * 35.5, 131.3], [s * 35.5, V1], 0, 7);
}

// ---- under the street: B1 and B2 (storebase.ts): floors with their wells, rails, outer walls, shops' backs and sides, what stands about
const box4 = ([a, b, c, d]: readonly number[]): P2[] => [[a, c], [b, c], [b, d], [a, d]];
for (const i of [0, 1]) {
  const y = YB[i], top = SLAB[i], [o0, o1, v0, v1] = EDGE[i], low = WELLS[i + 1] ?? [];
  for (const p of pieces(box4(EDGE[i]), low.map(box4))) flat(p, y);
  // (its ceiling: the floor over it, and where that has none)
  for (const p of pieces(box4(EDGE[i]), WELLS[i].map(box4))) plans.push({ poly: M(p), y: top + 0.6, roof: true });
  for (const w of WELLS[i]) for (const v of [w[2], w[3]]) wall([w[0], v], [w[1], v], top - 0.6, (i ? YB[0] : FL[0]) + 1.12, 0.07);
  const gate: P2[] = i ? [[PASS.v0, PASS.v1]] : [];
  let v = v0; for (const [a, b] of [...gate, [v1, v1]]) { wall([o0, v], [o0, a], y, top, 0.2); v = b; }
  wall([o1, v0], [o1, v1], y, top, 0.2), wall([o0, v0], [o1, v0], y, top, 0.2), wall([o0, v1], [o1, v1], y, top, 0.2);
  for (const f of i ? YOUNG : [...FOOD, WINE]) front(f, y);
  for (const [o, a, b] of DEEP) block(-o, o, a, b, y, top);
  for (const [a, b, c, d] of SHAFTS[i]) block(a, b, c, d, y, top);
  for (const [o, p] of PILLARS[i]) block(o - 0.5, o + 0.5, p - 0.5, p + 0.5, y, top);
}
/** A shop's back (or its counter) and its two sides. */
function front([ax, pos, dir, q0, q1, deep, back]: Front, y: number) {
  const P = (q: number, d: number): P2 => (ax ? [q, pos - dir * d] : [pos - dir * d, q]);
  wall(P(q0, deep - back), P(q1, deep - back), y, y + (back > 1 ? 1.1 : 4), 0.12), wall(P(q0, 0.2), P(q0, deep), y, y + 4, 0.08), wall(P(q1, 0.2), P(q1, deep), y, y + 4, 0.08);
}
{
  const y = YB[0], put = (l: readonly (readonly number[])[], h: number) => { for (const [o, v, a, b] of l) block(o - a, o + a, v - b, v + b, y, y + h); };
  put(DELI, 1.3), put(GATE, 1.2), put(LONG, 0.76), put(SHELF, 1.75), put(COLD, 2.3), put(FRESH, 1.3), put(STAND, 1.2), put(TILLS, 1), put(RACKS, 2.1), put([DESK], 1.1);
  for (const [o, v, t] of TRUCKS) { const s = t % 2 ? [1.1, 2.7] : [2.7, 1.1]; block(o - s[0], o + s[0], v - s[1], v + s[1], y, y + 2.6); }
  for (const [o, v, a, b, h] of BEDS) block(o - a, o + a, v - b, v + b, y, y + h);
  for (const [a, b] of MARKET) wall([-18, a], [-18, b], y, y + 1.1, 0.3);
  for (const [o, v] of GREEN) block(o - 0.75, o + 0.75, v - 0.75, v + 0.75, y, SLAB[0]);
  put(CARTS1.map(([o, v]) => [o, v, 1, 0.6]), 1.1);
  block(...WC, y, SLAB[0]), flat(box4(DECK), y + 0.3);
}
{
  const y = YB[1];
  for (const [, o, v, a, b, h] of THINGS) if (h) block(o - a, o + a, v - b, v + b, y, y + h);
  for (const [o, v, p, q, h] of SCREENS) wall([o, v], [p, q], y, y + h, 0.12);
  for (const [o, v, a, b, h] of LOW) block(o - a, o + a, v - b, v + b, y, y + h);
  for (const [o, v] of POPS) block(o - 0.5, o + 0.5, v - 0.95, v + 0.95, y, y + 1.2);
  // the passage to the station as far as its closed doors, its two moving walks
  const { o0, o1, v0, v1, walks, w0, w1, h } = PASS;
  const cuts = walks.map((v): P2[] => [[w0, v - 0.55], [w1, v - 0.55], [w1, v + 0.55], [w0, v + 0.55]]);
  for (const p of pieces([[o0, v0], [o1, v0], [o1, v1], [o0, v1]], cuts)) flat(p, y);
  walks.forEach((v, i) => { plans.push({ poly: M(cuts[i]), y, move: i ? 0.6 : -0.6, slope: { o: ov(w0, v), u: dir(1, 0), len: w1 - w0, rise: 0 } }); for (const g of [-0.7, 0.7]) wall([w0 + 0.3, v + g], [w1 - 0.3, v + g], y, y + 1, 0.1); });
  plans.push({ poly: M([[o0, v0], [o1, v0], [o1, v1], [o0, v1]]), y: y + h + 0.5, roof: true });
  wall([o0, v0], [o1, v0], y, y + 4, 0.2), wall([o0, v1], [o1, v1], y, y + 4, 0.2), wall([o0, v0], [o0, v1], y, y + 4, 0.2);
}
// (between two pairs of lanes one cannot step off into the well)
for (const f of [0, 1, 2, 3, 4, -1]) for (const o of [-7.9, 7.9]) wall([o, 51.15], [o, 52.05], FY(f) - 0.3, FY(f) + 1.12, 0.07);
/** The wells through the map's ground. */
const pits = WELLS[0].map(([a, b, c, d]): [number, number, number, number, number] => boxAt(ov(a, (c + d) / 2), ov(b, (c + d) / 2), 0, b - a, -(d - c) / 2, (d - c) / 2, 0).slice(0, 5) as [number, number, number, number, number]);

// (open: the store's block, what the map still has of its second half, the hotel whose corner lies over the way out: its own boxes stand)
export const WALK: HeroWalk = { box: [140, 3350, 380, 3590], open: [uv(MID, 0), [349, 3491.5], [317.6, 3547.2]], base: [180, 3480], pits, plans, walls, upper };
