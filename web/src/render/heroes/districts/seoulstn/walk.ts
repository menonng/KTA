// What one can walk on and not through in 서울역 (play/herowalk.ts): its two decks, the stairs and moving stairs up to them, the hall
// between them. The shapes are those the builders draw (station.ts, westgate.ts: kept in step by hand; this file is in the game's first
// script and they are not). Heights over the square at KTX_ON.
import { boxAt } from '../../places';
import type { HeroWalk, Plan } from '../../walk';
import { landAt } from './land';
import { KTX_ON } from './pavements';

const DECK = 4.75, FLOOR = 5.35, H0 = landAt(...KTX_ON), T = (x: number, z: number) => landAt(x, z) - H0;
type V = [number, number];
const mix = (a: V, b: V, t: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
/** A point `u` along a..b and `d` to its front (places.ts boxAt: the same way round). */
const at = (a: V, b: V, u: number, d: number): V => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; return [a[0] + t[0] * u - t[1] * d, a[1] + t[1] * u + t[0] * d]; };
const len = (a: V, b: V) => Math.hypot(b[0] - a[0], b[1] - a[1]);
function arc(a: V, m: V, b: V, n: number): V[] { // (station.ts arc3)
  const d = 2 * (a[0] * (m[1] - b[1]) + m[0] * (b[1] - a[1]) + b[0] * (a[1] - m[1])), s = (p: V) => p[0] * p[0] + p[1] * p[1];
  const cx = (s(a) * (m[1] - b[1]) + s(m) * (b[1] - a[1]) + s(b) * (a[1] - m[1])) / d, cz = (s(a) * (b[0] - m[0]) + s(m) * (a[0] - b[0]) + s(b) * (m[0] - a[0])) / d, r = Math.hypot(a[0] - cx, a[1] - cz);
  const g = (p: V) => Math.atan2(p[1] - cz, p[0] - cx), t0 = g(a), w = (v: number) => ((v % 6.283185) + 6.283185) % 6.283185;
  let t = w(g(b) - t0);
  if (w(g(m) - t0) > t) t -= 6.283185;
  return Array.from({ length: n + 1 }, (_, i) => [cx + Math.cos(t0 + (t * i) / n) * r, cz + Math.sin(t0 + (t * i) / n) * r] as V);
}

const plans: Plan[] = [], walls: number[] = [];
/** A wall from a to b with openings [u0, u1]; `h` over the pavement there. */
function wall(a: V, b: V, h: number, gaps: [number, number][] = [], thick = 0.12) {
  let u = 0;
  for (const [p, q] of [...gaps, [len(a, b), 0]] as [number, number][]) { if (p - u > 0.05) walls.push(...boxAt(a, b, u, p, -thick, thick, h)); u = q; }
}
/** A flight from the line a..b (left to right as one goes up), rising along `line` ([metres up, height]), with its side walls. */
function flight(a: V, b: V, line: V[], u0: number, u1: number, sides = 0.95) {
  for (let i = 0; i + 1 < line.length; i++) {
    const [p, y] = line[i], [q, z] = line[i + 1], A = at(a, b, u0, -p), B = at(a, b, u1, -p), C = at(a, b, u1, -q), D = at(a, b, u0, -q), m = mix(A, B, 0.5), e = mix(D, C, 0.5), l = len(m, e);
    plans.push({ poly: [A, B, C, D], y, slope: { o: m, u: [(e[0] - m[0]) / l, (e[1] - m[1]) / l], len: l, rise: z - y } });
    for (const u of sides ? [u0 - 0.15, u1 + 0.15] : []) for (let k = 0; k < 2; k++) { const d0 = p + ((q - p) * k) / 2, d1 = p + ((q - p) * (k + 1)) / 2, w = at(a, b, u, -(d0 + d1) / 2); walls.push(...boxAt(a, b, u - 0.12, u + 0.12, -d1, -d0, y + ((z - y) * (k + 1)) / 2 + sides - T(...w))); }
  }
}
const up = (x: number, z: number, y: number) => y - T(x, z); // (a wall's top is counted from the pavement under it)
/** The steps of station.ts `stairway`: a landing half way. */
const eastLine = (run: number, y0: number): V[] => { const n = Math.round((DECK - y0) / 0.158), s = run / (n + 4), h = (DECK - y0) / n, m = Math.floor(n / 2); return [[-0.3, y0], [m * s, y0 + m * h], [(m + 5) * s, y0 + (m + 1) * h], [run + 0.3, DECK]]; };

// ---- the eastern deck and its three stairs, two pairs of moving stairs
const deck: V[] = [[4029, 205], [4066, 205], [4066, 238], [4062.5, 243], [4064, 262], [4072, 267.1], [4083, 267.1], [4083, 281], [4083.6, 300], [4091, 303.6], [4095.2, 313.5], [4090.3, 318], [4086.6, 321], [4092.7, 328.9], [4091, 334.3], [4098, 335.6], [4118, 334.8], [4117.8, 339.4], [4083.3, 364.6], [4069.5, 373.7], [4052, 372], [4060, 315], [4050, 309], [4050, 282], [4036, 258], [4029, 241]];
plans.push({ poly: deck, y: DECK });
const S1: [V, V] = [[4096, 280.5], [4096, 267.5]], S2: [V, V] = [[4106.4, 311.2], [4102.4, 302.2]], S3: [V, V] = [[4079, 233], [4079, 222]];
for (const [[a, b], run] of [[S1, 13], [S2, 11.8], [S3, 13]] as [[V, V], number][]) { const m = mix(a, b, 0.5); flight(a, b, eastLine(run, T(...m)), 0.2, len(a, b) - 0.2); }
/** A moving stair from foot to head, a metre wide: a flight with its two balustrades. */
const mover = (p: V, yp: number, q: V, yq: number, w = 1.05) => { const l = len(p, q), t: V = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], a: V = [p[0] + (t[1] * w) / 2, p[1] - (t[0] * w) / 2], b: V = [p[0] - (t[1] * w) / 2, p[1] + (t[0] * w) / 2]; flight(a, b, [[-0.2, yp], [1.2, yp], [l - 1.4, yq], [l + 0.4, yq]], 0, w, 0.95); };
for (const e of [0, 1.7]) mover([4100.9 - e * 0.42, 299.6 - e * 0.9], T(4101, 299), [4088 - e * 0.42, 305.6 - e * 0.9], DECK), mover([4077 - e * 0.42, 250.2 + e * 0.9], T(4077, 250), [4063.6 - e * 0.42, 256.4 + e * 0.9], DECK);
// its rails: open at the heads of the stairs
const GAPS: Record<number, [number, number][]> = { 1: [[17.2, 27.8]], 3: [[12.2, 16.2]], 6: [[0.6, 13.2]], 8: [[5.6, 9]], 9: [[0, 12]] };
for (let i = 0; i < 20; i++) { const a = deck[i], b = deck[i + 1], m = mix(a, b, 0.5); if (i !== 9) wall(a, b, up(m[0], m[1], DECK + 1.15), GAPS[i]); }

// ---- the hall: its floor, its glass with the two ways in, the shops along the block
const N = 16, gO = arc([3908.5, 357.5], [3991, 380.5], [4081, 349], N), gI = arc([3925, 320], [3991, 340.5], [4060.3, 315.2], N), HIGH = 30;
plans.push({ poly: [...gO, ...[...gI].reverse()], y: FLOOR });
for (let i = 0; i < N; i++) wall(gO[i], gO[i + 1], HIGH), wall(gI[i], gI[i + 1], HIGH, [], 0.35);
wall(gO[N], gI[N], HIGH, [[14.6, 21.4], [22.6, 29.4]]), wall(gI[0], gO[0], HIGH, [[24.2, 32.8]]);
{ // (the landing before its eastern doors and the three steps down to the deck)
  const a = gO[N], b = gI[N], w = len(a, b);
  for (const [d, y] of [[5.42, FLOOR], [5.78, FLOOR - 0.2], [6.14, FLOOR - 0.4]]) plans.push({ poly: [at(a, b, 2, -0.3), at(a, b, w - 1, -0.3), at(a, b, w - 1, d), at(a, b, 2, d)], y });
}
// the open storey under the shops: their fronts, the end of the block, the way through to the yard in the north
const back: V[] = [gI[N], [4053.5, 311], [4051.6, 306], [4051.6, 281], [4055.2, 274], [4056.4, 264], [4052, 256], [4044, 253.4], [4035.4, 257.6], [4029, 241], [4029, 190]];
for (let i = 0; i + 1 < back.length; i++) wall(back[i], back[i + 1], HIGH);

// ---- the western deck: 55 steps with two landings (westgate.ts), the moving stairs beside them, the lift
const P = (a: number, s: number): V => [3874 + 0.722 * a + 0.692 * s, 370.3 - 0.692 * a + 0.722 * s], TOP = 24, FOOT = T(...P(0, 6)), GO = (TOP - 0.4 - 3) / 55, rise = (FLOOR - FOOT) / 55;
const line: V[] = [[-0.3, FOOT]]; { let a = 0.2; for (const [k, r] of [18, 37, 55].entries()) { const n = r - [0, 18, 37][k]; a += n * GO; line.push([a, FOOT + rise * r]); if (k < 2) a += 1.5, line.push([a, FOOT + rise * r]); } line[line.length - 1] = [TOP + 0.3, FLOOR]; }
flight(P(0, 0), P(0, 20), line, 2.1, 11);
for (const s of [12.75, 14.6]) mover(P(2.4, s), FOOT, P(TOP + 0.6, s), FLOOR);
for (const [a, b] of [[11.1, 12.1], [13.35, 14], [15.25, 16]]) wall(P(0.4, a), P(0.4, b), 1.6); // (between them and the walls)
const west: V[] = [P(TOP, 1.7), P(TOP, 19.3), [3906.6, 366], [3911.5, 368.5], [3911, 358.8], [3908.5, 357.5], [3925, 320], [3908.5, 320], [3908.5, 336], [3905.3, 343.1]];
plans.push({ poly: west, y: FLOOR });
wall(west[0], west[1], FLOOR + 1.1 - FOOT, [[0.4, 9.5], [10.4, 13.6]]);
for (const i of [1, 2, 3, 4, 6, 7, 8, 9]) { const a = west[i], b = west[(i + 1) % west.length], m = mix(a, b, 0.5); wall(a, b, up(m[0], m[1], FLOOR + 1.1)); }

export const WALK: HeroWalk = { box: [3850, 170, 4130, 400], open: [[4034, 313]], base: KTX_ON, plans, walls };
