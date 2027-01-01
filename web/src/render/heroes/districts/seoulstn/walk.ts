// What one can walk on and not through in 서울역 (play/herowalk.ts): its two decks, the stairs and moving stairs up to them, the hall
// between them with its three storeys, the floor over the tracks, the platforms. The shapes are those the builders draw (station.ts,
// westgate.ts: kept in step by hand; the inside: inplan.ts, read by both). Heights over the square at KTX_ON.
import { boxAt, levelBox, type HeroWalk, type Plan } from '../../walk';
import * as I from './inplan';
import { DECK, F3, F4, FLOOR, N, P as G, T, at, gI, gO, len, mix, quad, type V } from './inplan';
import { KTX_ON } from './pavements';

const plans: Plan[] = [], walls: number[] = [], upper: number[] = [];
/** A wall from a to b with openings [u0, u1]; `h` over the pavement there. */
function wall(a: V, b: V, h: number, gaps: [number, number][] = [], thick = 0.12) {
  let u = 0;
  for (const [p, q] of [...gaps, [len(a, b), 0]] as [number, number][]) { if (p - u > 0.05) walls.push(...boxAt(a, b, u, p, -thick, thick, h)); u = q; }
}
/** A wall or rail of one storey. */
const part = (a: V, b: V, y0: number, y1: number, thick = 0.07) => { const l = len(a, b); if (l > 0.05) upper.push(...levelBox(a, b, 0, l, -thick, thick, y0, y1)); };
/** A flight from the line a..b (left to right as one goes up), rising along `line` ([metres up, height]), with its side walls: from the ground, or (`over`, the storey's floor) only as thick as it is, closed below where nobody can stand under it. */
function flight(a: V, b: V, line: V[], u0: number, u1: number, sides = 0.95, move?: number, over?: number) {
  for (let i = 0; i + 1 < line.length; i++) {
    const [p, y] = line[i], [q, z] = line[i + 1], A = at(a, b, u0, -p), B = at(a, b, u1, -p), C = at(a, b, u1, -q), D = at(a, b, u0, -q), m = mix(A, B, 0.5), e = mix(D, C, 0.5), l = len(m, e), n = over === undefined ? 2 : Math.max(1, Math.ceil((z - y) / 1.1));
    plans.push({ poly: [A, B, C, D], y, move, slope: { o: m, u: [(e[0] - m[0]) / l, (e[1] - m[1]) / l], len: l, rise: z - y } });
    for (const u of sides ? [u0 - 0.15, u1 + 0.15] : []) for (let k = 0; k < n; k++) {
      const d0 = p + ((q - p) * k) / n, d1 = p + ((q - p) * (k + 1)) / n, w = at(a, b, u, -(d0 + d1) / 2), y0 = y + ((z - y) * k) / n, y1 = y + ((z - y) * (k + 1)) / n;
      if (over === undefined) walls.push(...boxAt(a, b, u - 0.12, u + 0.12, -d1, -d0, y1 + sides - T(...w)));
      else upper.push(...levelBox(a, b, u - 0.12, u + 0.12, -d1, -d0, y0 - over < 2.3 ? over : y0 - 0.5, y1 + sides));
    }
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
const mover = (p: V, yp: number, q: V, yq: number, move: number, over?: number, w = 1.05) => { const l = len(p, q), t: V = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], a: V = [p[0] + (t[1] * w) / 2, p[1] - (t[0] * w) / 2], b: V = [p[0] - (t[1] * w) / 2, p[1] + (t[0] * w) / 2]; flight(a, b, [[-0.2, yp], [1.2, yp], [l - 1.4, yq], [l + 0.4, yq]], 0, w, 0.95, move, over); };
// (of each pair the near one goes up, the other down)
for (const e of [0, 1.7]) { const v = e ? -0.5 : 0.5; mover([4100.9 - e * 0.42, 299.6 - e * 0.9], T(4101, 299), [4088 - e * 0.42, 305.6 - e * 0.9], DECK, v), mover([4077 - e * 0.42, 250.2 + e * 0.9], T(4077, 250), [4063.6 - e * 0.42, 256.4 + e * 0.9], DECK, v); }
// its rails: open at the heads of the stairs
const GAPS: Record<number, [number, number][]> = { 1: [[17.2, 27.8]], 3: [[12.2, 16.2]], 6: [[0.6, 13.2]], 8: [[5.6, 9]], 9: [[0, 12]] };
for (let i = 0; i < 20; i++) { const a = deck[i], b = deck[i + 1], m = mix(a, b, 0.5); if (i !== 9) wall(a, b, up(m[0], m[1], DECK + 1.15), GAPS[i]); }

// ---- the hall: its floor, its glass with the ways in, the two doorways to the tracks
const HIGH = 30;
plans.push({ poly: [...gO, ...[...gI].reverse()], y: FLOOR, shiny: true }, { poly: quad(1, 15, -0.26, 0), y: FLOOR, shiny: true });
for (let i = 0; i < N; i++) wall(gO[i], gO[i + 1], HIGH, i === 5 || i === 11 ? [[0.9, 5.3], [6.3, len(gO[i], gO[i + 1]) - 0.9]] : []);
for (const i of [0, N - 1]) wall(gI[i], gI[i + 1], HIGH, [], 0.35);
wall(gO[N], gI[N], HIGH, [[14.6, 21.4], [22.6, 29.4]]), wall(gI[0], gO[0], HIGH, [[24.2, 32.8]]);
{ // (the landing before its eastern doors and the three steps down to the deck)
  const a = gO[N], b = gI[N], w = len(a, b);
  for (const [d, y] of [[5.42, FLOOR], [5.78, FLOOR - 0.2], [6.14, FLOOR - 0.4]]) plans.push({ poly: [at(a, b, 2, -0.3), at(a, b, w - 1, -0.3), at(a, b, w - 1, d), at(a, b, 2, d)], y });
}
// ---- its rooms and what stands in them, on three storeys
for (const [a, b, y0, y1, t] of I.roomWalls()) part(a, b, y0, y1, t);
for (const r of I.ROOMS) for (const [, u0, u1, v0, v1, h] of I.fit(r)) { const m = (v0 + v1) / 2, a = I.inRoom(r, u0, m), b = I.inRoom(r, u1, m); if (len(a, b) > 0.05) part(a, b, r.y, r.y + h, (v1 - v0) / 2); }
// (the walls beside the two doorways, between the rooms' front and the glass)
for (const i of [5, 6, 11, 12]) part(G(i, I.SOUTH), G(i, 0.99), FLOOR, FLOOR + 3.5, 0.1);
for (const [i, t, hx, hz, h] of I.INHALL) { const a = G(i - 0.05, t), b = G(i + 0.05, t), m = len(a, b) / 2; upper.push(...levelBox(a, b, m - hx, m + hx, -hz, hz, FLOOR, FLOOR + h)); }
for (const [i, t, hx, hz, h, , y] of I.UP) { const a = G(i - 0.05, t), b = G(i + 0.05, t), m = len(a, b) / 2; upper.push(...levelBox(a, b, m - hx, m + hx, -hz, hz, y, y + h)); }
for (const i of I.TREES) { const c = G(i, 0.1); part([c[0] - 0.5, c[1]], [c[0] + 0.5, c[1]], F3, F4, 0.5); }
// the gallery, the landings of its moving stairs, the street of restaurants and the well in it
plans.push({ poly: quad(1, 15, -0.3, 0.13), y: F3, shiny: true }, { poly: quad(4.58, 5.4, 0.13, 0.216), y: F3, shiny: true }, { poly: quad(11.4, 12.22, 0.13, 0.216), y: F3, shiny: true });
plans.push({ poly: quad(1, 15, -0.37, -0.13), y: F4, shiny: true }, { poly: quad(1, 8.7, -0.13, -0.02), y: F4, shiny: true }, { poly: quad(10.1, 15, -0.13, -0.02), y: F4, shiny: true }, { poly: quad(1, 15, -0.37, 0.02), y: 20.6, roof: true });
/** A rail (or wall) along the curve. */
const along = (i0: number, i1: number, t: number, y: number, h = 1.1) => { const q = quad(i0, i1, t, t), n = q.length / 2; for (let j = 0; j + 1 < n; j++) part(q[j], q[j + 1], y, y + h); };
along(1, 4.58, 0.13, F3), along(4.58, 5.4, 0.216, F3), part(G(5.4, 0.13), G(5.4, 0.216), F3, F3 + 1.1), along(5.4, 11.4, 0.13, F3), along(11.4, 12.22, 0.216, F3), part(G(11.4, 0.13), G(11.4, 0.216), F3, F3 + 1.1), along(12.22, 15, 0.13, F3);
along(1, 8.7, -0.02, F4), along(10.1, 15, -0.02, F4), along(8.7, 10.1, -0.13, F4), part(G(8.7, -0.13), G(8.7, -0.02), F4, F4 + 1.1);
along(1, 15, -0.3, F3, 3.5), along(1, 15, -0.37, F4, 3.5);
for (const i of [1, 15]) part(G(i, -0.3), G(i, 0.13), F3, F3 + 3.5), part(G(i, -0.37), G(i, -0.02), F4, F4 + 3.5);
{ const L = I.LOUNGE, d0 = L.i0 + 0.48, d1 = d0 + 0.3; for (const i of [L.i0, L.i1]) part(G(i, L.t0), G(i, L.t1), F3, F3 + 3.4); along(L.i0, d0, L.t0, F3, 3.4), along(d1, L.i1, L.t0, F3, 3.4), along(L.i0, L.i1, L.t1, F3, 3.4); for (const i of [6.9, 7.3, 7.7]) part(G(i - 0.1, 0.085), G(i + 0.1, 0.085), F3, F3 + 0.72, 0.4); }
for (const l of I.LANES) mover(l.p, l.yp, l.q, l.yq, l.move, l.yp);
// the outlet: the passage to it, its floor, the way out under the round corner
{
  const o = I.OUTLET, [i0, i1] = o.way, a = G(i0, -0.26), b = G(i1, -0.26), w0: V = [4006.5, o.z1], w1: V = [4023, o.z1], f = [FLOOR, FLOOR + 3.6] as const;
  // (the passage's floor reaches well in under the hall's: met along a curve, a sliver between the two let one fall through)
  plans.push({ poly: [G(i0, -0.18), G(i1, -0.18), w1, w0], y: FLOOR, shiny: true }, { poly: [[o.x0, o.z0], [o.x1, o.z0], [o.x1, o.z1 + 0.1], [o.x0, o.z1 + 0.1]], y: FLOOR, shiny: true }, { poly: [[o.x1 - 0.1, o.out[0]], [4054.6, o.out[0]], [4054.6, o.out[1]], [o.x1 - 0.1, o.out[1]]], y: FLOOR }, { poly: [[4054.5, o.out[0]], [4055.2, o.out[0]], [4055.2, o.out[1]], [4054.5, o.out[1]]], y: FLOOR - 0.3 });
  for (const [p, q] of [[a, w0], [b, w1], [w0, [o.x0, o.z1]], [w1, [o.x1, o.z1]], [[o.x0, o.z1], [o.x0, o.z0]], [[o.x0, o.z0], [o.x1, o.z0]], [[o.x1, o.z0], [o.x1, o.out[0]]], [[o.x1, o.out[1]], [o.x1, o.z1]], [[o.x1, o.out[0]], [4055.9, o.out[0]]], [[o.x1, o.out[1]], [4055.5, o.out[1]]]] as [V, V][]) part(p, q, ...f);
  for (const [x, z, hx, hz, k] of I.RACKS) upper.push(...levelBox([x - hx, z], [x + hx, z], 0, hx * 2, -hz, hz, FLOOR, FLOOR + [1.5, 0.85, 3.6, 1.1][k]));
}

// ---- the floor over the tracks, six stairs, the platforms
plans.push({ poly: I.BRIDGE, y: FLOOR, shiny: true });
for (const [x, z, hx, hz, h] of I.ONBRIDGE) upper.push(...levelBox([x - hx, z], [x + hx, z], 0, hx * 2, -hz, hz, FLOOR, FLOOR + h));
{
  const b = I.BRIDGE, e = I.EDGE - 0.25;
  part(b[0], b[1], FLOOR, FLOOR + 2.6), part(b[b.length - 2], b[b.length - 1], FLOOR, FLOOR + 2.6);
  let x = I.BX0;
  for (const [p, q] of I.PF) { const m = (p + q) / 2, s = I.LX + 0.8; part([x, e], [m - s, e], FLOOR, FLOOR + 1.1), (x = m + s); }
  part([x, e], [I.BX1, e], FLOOR, FLOOR + 1.1);
  for (const [n, [p, q]] of I.PF.entries()) {
    const m = (p + q) / 2, end = I.PFEND[n];
    plans.push({ poly: [[p, I.PZ0], [q, I.PZ0], [q, end], [p, end]], y: I.PFY });
    flight([m - I.STEPW, I.FOOT], [m + I.STEPW, I.FOOT], [[-0.2, I.PFY], [6.7, (I.PFY + FLOOR) / 2], [8.1, (I.PFY + FLOOR) / 2], [I.FOOT - I.EDGE + 0.4, FLOOR]], 0, I.STEPW * 2, 0.95, undefined, I.PFY);
    part([m - 1.2, 401.5], [m + 1.2, 401.5], I.PFY, I.PFY + 5, 1.3); // (the lift goes down to it)
    for (let j = 0; j < 16; j++) if (j !== 1) { const z = 393 + j * 15; if (z > end - 2) break; if (z > I.EDGE + 18 || j === 0) part([m - 0.34, z], [m + 0.34, z], I.PFY, I.PFY + 4, 0.34); }
  }
  for (const l of I.DOWN) mover(l.p, l.yp, l.q, l.yq, l.move, I.PFY);
  part([I.BX0 - 1, I.PZ0], [4061, I.PZ0], I.PFY - 1.2, FLOOR - 0.2, 0.2); // (the wall under the floor, north of the platforms)
  for (const x of [3937, 4061.4]) part([x, 384], [x, 546], I.PFY - 1.2, I.PFY + 1.4, 0.15);
  for (const [x, z0, z1] of I.TRAINS) part([x, z0], [x, z1], I.PFY - 1, I.PFY + 2.9, 1.45);
}

// the open storey under the shops: their fronts, the end of the block, the way through to the yard in the north
const back: V[] = [gI[N], [4053.5, 311], [4051.6, 306], [4051.6, 281], [4055.2, 274], [4056.4, 264], [4052, 256], [4044, 253.4], [4035.4, 257.6], [4029, 241], [4029, 190]];
for (let i = 0; i + 1 < back.length; i++) if (i < 1 || i === 9 || i === 8) wall(back[i], back[i + 1], HIGH); else if (i === 4) { const l = len(back[i], back[i + 1]), u = (z: number) => ((274 - z) / 10) * l; part(back[i], at(back[i], back[i + 1], u(I.OUTLET.out[1]), 0), DECK, FLOOR + 4, 0.12), part(at(back[i], back[i + 1], u(I.OUTLET.out[0]), 0), back[i + 1], DECK, FLOOR + 4, 0.12); } else part(back[i], back[i + 1], DECK, FLOOR + 4, 0.12);

// ---- the western deck: 55 steps with two landings (westgate.ts), the moving stairs beside them, the lift
const P = (a: number, s: number): V => [3874 + 0.722 * a + 0.692 * s, 370.3 - 0.692 * a + 0.722 * s], TOP = 24, FOOT = T(...P(0, 6)), GO = (TOP - 0.4 - 3) / 55, rise = (FLOOR - FOOT) / 55;
const line: V[] = [[-0.3, FOOT]]; { let a = 0.2; for (const [k, r] of [18, 37, 55].entries()) { const n = r - [0, 18, 37][k]; a += n * GO; line.push([a, FOOT + rise * r]); if (k < 2) a += 1.5, line.push([a, FOOT + rise * r]); } line[line.length - 1] = [TOP + 0.3, FLOOR]; }
flight(P(0, 0), P(0, 20), line, 2.1, 11);
for (const [s, v] of [[12.75, 0.5], [14.6, -0.5]]) mover(P(2.4, s), FOOT, P(TOP + 0.6, s), FLOOR, v);
for (const [a, b] of [[11.1, 12.1], [13.35, 14], [15.25, 16]]) wall(P(0.4, a), P(0.4, b), 1.6); // (between them and the walls)
const west: V[] = [P(TOP, 1.7), P(TOP, 19.3), [3906.6, 366], [3911.5, 368.5], [3911, 358.8], [3908.5, 357.5], [3925, 320], [3908.5, 320], [3908.5, 336], [3905.3, 343.1]];
plans.push({ poly: west, y: FLOOR });
wall(west[0], west[1], FLOOR + 1.1 - FOOT, [[0.4, 9.5], [10.4, 13.6]]);
for (const i of [1, 2, 3, 4, 6, 7, 8, 9]) { const a = west[i], b = west[(i + 1) % west.length], m = mix(a, b, 0.5); wall(a, b, up(m[0], m[1], FLOOR + 1.1)); }

// A doorway to the core's station below (HeroWalk `doors`, when it is there) would go at the foot of the pair of moving stairs by exit 1,
// between the line (4079.6, 249.0) - (4078.2, 252.0) here (the square, height about 0) and the head of the metro's own exit 1 stairs at
// (4084.5, 244.9); a second one under the western wing (3891, 392) for the airport railway's hall. None is made yet.
export const WALK: HeroWalk = { box: [3850, 170, 4130, 640], open: [[4034, 313], [3999, 466]], base: KTX_ON, plans, walls, upper };
