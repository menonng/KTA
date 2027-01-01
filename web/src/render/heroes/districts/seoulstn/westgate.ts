// 서울역's western way in, from 청파로: the long stairs between two white walls, the moving stairs in their dark case beside them,
// the lift of frosted glass, the deck before the hall's western doors; at their foot the ramp for cars behind its fence, the
// railway's gate, the bed with the tall stone, the taxi stand. Plan and heights from five street photographs fitted together and a
// satellite picture (docs/districts/seoulstn.md 8). y 0 is the square in the east (`KTX_ON`), so that the deck meets the hall's
// floor; the street here lies 3.4 m under it.
//
// The frame: `a` metres up the stairs from their foot (north-east), `s` metres across them from the ramp towards the glass wing.
import { guest } from '../../indoors';
import { Face, rgb, rng, shade, type Kit, type Look, type V2, type V3 } from '../../kit';
import { ashtray, bench, bollard, camera, door, notice, pipe, planter, pot, tree } from '../itaewon/extras';
import { condenser } from '../ydp/fittings';
import { landFrom } from './land';
import { KTX_ON } from './pavements';
import { FLOOR, clear, escalator } from './station';
import { L, STEEL, every, rail } from './parts';

const WHITE = L(rgb(178, 180, 176), 3.2, 0), COPE = L(rgb(188, 189, 184), 3.2, 0), STEP = L(rgb(134, 125, 110), 1.5, 0), TILE = L(rgb(138, 138, 133), 0.6, 0.6), CASE = L(rgb(74, 74, 76), 1.6, 0), BLACK = L(rgb(38, 41, 44)), GREEN = L(rgb(112, 158, 72)), FENCE = L(rgb(38, 42, 47)), POST = L(rgb(198, 200, 197)), INOX = L(rgb(190, 194, 196)), BEAM = L(rgb(196, 198, 194));
const T = landFrom(KTX_ON);
/** A point of the plan. */
const P = (a: number, s: number): V2 => [3874 + 0.722 * a + 0.692 * s, 370.3 - 0.692 * a + 0.722 * s];
const at = (a: number, s: number, y: number): V3 => { const p = P(a, s); return [p[0], y, p[1]]; };
const ground = (a: number, s: number) => T(...P(a, s));
/** The middle of the ramp for cars (the map's road, 3 m wide) beside the stairs. */
const ramp = (a: number) => -3.64 + (a + 16.1) * 0.0527;

// ---- the flight: three of them with two landings, 55 steps
const TOP = 24, N = 55, REST = [18, 37], GO = (TOP - 0.4 - 2 * 1.5) / N;
const S0 = 2.1, S1 = 11, FOOT = T(...P(0, 6));
/** Where each step begins, and how high one stands on it. */
const steps = (() => { const o: V2[] = []; let a = 0.2; for (let i = 0; i < N; i++) { o.push([a, FOOT + ((FLOOR - FOOT) * (i + 1)) / N]); a += REST.includes(i + 1) ? 1.5 + GO : GO; } return o; })();
/** The line along the noses of the steps, with its bends. */
const bends: V2[] = [[0.2, FOOT + 0.16], ...REST.flatMap((r) => [[steps[r - 1][0], steps[r - 1][1]], [steps[r - 1][0] + 1.5, steps[r - 1][1]]] as V2[]), [TOP, FLOOR]];
const nose = (a: number) => { for (let i = 1; i < bends.length; i++) if (a <= bends[i][0]) { const [p, q] = [bends[i - 1], bends[i]]; return p[1] + ((q[1] - p[1]) * Math.max(0, a - p[0])) / (q[0] - p[0]); } return FLOOR; };

/** A wall along the stairs whose top follows `top`, from s0 to s1, its foot `y` under the ground. */
function cheek(k: Kit, s0: number, s1: number, pts: V2[], look: Look, cope: Look | null, foot = 0.4) {
  for (let i = 0; i + 1 < pts.length; i++) {
    const [p, y] = pts[i], [q, z] = pts[i + 1], g = (a: number) => ground(a, s0) - foot;
    k.quad('conc', at(q, s0, g(q)), at(p, s0, g(p)), at(p, s0, y), at(q, s0, z), look, [[-q, g(q)], [-p, g(p)], [-p, y], [-q, z]]), k.quad('conc', at(p, s1, g(p)), at(q, s1, g(q)), at(q, s1, z), at(p, s1, y), look, [[p, g(p)], [q, g(q)], [q, z], [p, y]]);
    const o = cope ? 0.06 : 0, c = cope ?? look, t = cope ? 0.14 : 0, Y = y + t, Z = z + t;
    k.quad('conc', at(p, s0 - o, Y), at(p, s1 + o, Y), at(q, s1 + o, Z), at(q, s0 - o, Z), c, [[p, 0], [p, 0.5], [q, 0.5], [q, 0]]);
    if (cope) k.quad('conc', at(q, s0 - o, z), at(p, s0 - o, y), at(p, s0 - o, Y), at(q, s0 - o, Z), c), k.quad('conc', at(p, s1 + o, y), at(q, s1 + o, z), at(q, s1 + o, Z), at(p, s1 + o, Y), c);
  }
  for (const [e, [a, y]] of [[0, pts[0]], [1, pts[pts.length - 1]]] as [number, V2][]) { const f = e ? new Face(k, P(a, s1), P(a, s0)) : new Face(k, P(a, s0), P(a, s1)); f.rect('conc', 0, s1 - s0, ground(a, s0) - foot, y + (cope ? 0.14 : 0), 0, look); }
}
/** Handrails of steel along the stairs at s: one or two pipes over the noses, posts under them when it stands free. */
function pipes(k: Kit, s: number, hs: number[], posts: 'free' | 'wall' | 'bars', lift = 0) {
  k.detail(() => {
    for (const h of hs) for (let i = 0; i + 1 < bends.length; i++) k.bar('metal', at(bends[i][0], s, bends[i][1] + h + lift), at(bends[i + 1][0], s, bends[i + 1][1] + h + lift), 0.05, 0.05, INOX);
    const gap = posts === 'bars' ? 0.3 : 1.5;
    for (let a = 0.3; a < TOP; a += gap) { const y = nose(a) + lift, w = posts === 'bars' ? 0.02 : 0.045; if (posts === 'wall') k.bar('metal', at(a, s, y + hs[0]), at(a, s + 0.1, y + hs[0] - 0.06), 0.03, 0.03, INOX); else k.bar('metal', at(a, s, y - 0.05), at(a, s, y + hs[0]), w, w, INOX); }
  });
}
/** A lamp as they stand about here: a white post with a cup on it. */
function lamp(k: Kit, p: V2, y: number, h: number) {
  k.tube('metal', p[0], p[1], 0.07, y, y + h, POST, 8);
  k.detail(() => { k.tube('metal', p[0], p[1], 0.13, y, y + 0.5, POST, 10), k.tube('lamp', p[0], p[1], 0.2, y + h, y + h + 0.36, { col: rgb(255, 242, 216) }, 12), k.tube('metal', p[0], p[1], 0.3, y + h + 0.36, y + h + 0.44, POST, 12); });
}
/** A board on posts seen from both sides. */
const both = (k: Kit, a: V2, b: V2, f: (g: Face, back: boolean) => void) => { f(new Face(k, a, b), false), f(new Face(k, b, a), true); };

/** The stairs, their walls, the moving stairs and the lift. */
function stairs(k: Kit) {
  const R = rng(915), f = new Face(k, P(0, 0), P(0, 19.5));
  steps.forEach(([a, y], i) => { // (treads with a darker strip on their noses)
    const h = (FLOOR - FOOT) / N, e = i + 1 < N ? steps[i + 1][0] : TOP;
    f.rect('stone', S0, S1, y - h, y, -a, shade2(STEP, 0.94 + 0.08 * R())), k.quad('stone', at(a, S0, y), at(a, S1, y), at(e, S1, y), at(e, S0, y), STEP, [[S0, a], [S1, a], [S1, e], [S0, e]]);
    k.detail(() => f.rect('metal', S0, S1, y - 0.032, y - 0.014, -a + 0.003, L(rgb(92, 88, 80))));
  });
  // the left wall is the tall one that shows from the street, its back to the ramp; the right one stands before the moving stairs
  const over = (h: number): V2[] => [[-0.5, FOOT + h], ...bends.slice(1).map(([a, y]) => [a, y + h] as V2)];
  cheek(k, S0 - 0.4, S0, over(0.72), WHITE, COPE), cheek(k, S1, S1 + 0.4, over(0.95), WHITE, COPE);
  pipes(k, S0 - 0.2, [0.42, 0.22], 'bars', 0.8), pipes(k, S0 + 0.1, [0.85, 0.65], 'free'), pipes(k, S1 - 0.1, [0.85, 0.65], 'wall'), pipes(k, 6.45, [0.9, 0.7], 'free'), pipes(k, 6.75, [0.9, 0.7], 'free');
  // small lamps in both walls, their light down the white and over the steps
  k.detail(() => {
    const l = new Face(k, P(0, S0), P(TOP, S0)), r = new Face(k, P(TOP, S1), P(0, S1)), w = rgb(150, 132, 100);
    for (let a = 1.6; a < TOP; a += 2.45) for (const [g, u] of [[l, a], [r, TOP - a]] as const) { const y = nose(a) + 0.5; g.box('lamp', u - 0.14, u + 0.14, y, y + 0.07, 0, 0.03, { col: rgb(255, 236, 200) }, true), g.wash(u - 0.9, u + 0.9, y, y - 0.75, 0.012, w), g.wash(u - 0.7, u + 0.7, y, y + 0.45, 0.012, w); }
  });
  // bare creepers on the tall wall
  k.detail(() => {
    const bark = [L(rgb(104, 92, 84)), L(rgb(128, 118, 108)), L(rgb(86, 78, 74))], g = new Face(k, P(TOP, S0 - 0.4), P(0, S0 - 0.4));
    for (let i = 0; i < 210; i++) {
      let a = 3.5 + R() * 20, lo = bank(a) + 0.1, y = lo + R() * R() * (nose(a) - lo), d = R() * 6.28; const l = bark[i % 3], w = 0.012 + R() * 0.012;
      for (let j = 0; j < 5; j++) {
        const b = a + Math.cos(d) * 0.34, z = y + Math.abs(Math.sin(d)) * 0.3, n = Math.hypot(b - a, z - y) || 1, x = ((z - y) / n) * w, v = ((b - a) / n) * w; d += (R() - 0.5) * 1.7;
        if (b < 2 || b > 23.8 || z > nose(b) + 0.5) break;
        const q = [[TOP - a + x, y + v], [TOP - a - x, y - v], [TOP - b - x, z - v], [TOP - b + x, z + v]] as V2[], A = q.map(([u, t]) => g.at(u, t, 0.012)); k.quad('conc', A[0], A[1], A[2], A[3], l), k.quad('conc', A[3], A[2], A[1], A[0], l);
        a = b, y = z;
      }
    }
  });
  lamp(k, P(bends[3][0] + 0.75, 6.6), bends[3][1], 4.6), lamp(k, P(3.5, 1.3), ground(3.5, 1.3), 4.4);
  // ---- two moving stairs in a case of dark sheet, its head rounded off
  const E0 = 2.4, E1 = TOP + 0.6, mid = (a: number) => { const u = [0.2, E0 + 1.2, E1 - 2.6, E1], p = FOOT + 0.05, q = FLOOR; return a < u[1] ? p : a > u[2] ? q : p + ((q - p) * (a - u[1])) / (u[2] - u[1]); };
  for (const s of [12.75, 14.6]) { const p = P(E0, s), q = P(E1, s), b = L(rgb(70, 72, 74), 0, 0.4); void b; escalator(k, [p[0], FOOT + 0.05, p[1]], [q[0], FLOOR + 0.02, q[1]], 1.05); }
  const line = Array.from({ length: 15 }, (_, i) => { const a = 1.6 + ((E1 - 1.9) * i) / 14, b = Math.min(1, (a - 1.6) / 0.9, (E1 - 0.1 - a) / 1.9); return [a, (mid(a - 0.4) + mid(a) + mid(a + 0.4)) / 3 + 0.25 + 1.0 * Math.sqrt(Math.max(0, b))] as V2; });
  for (const s of [11.75, 13.55, 15.35]) cheek(k, s, s + 0.26, line, CASE, null, 0.3);
  k.detail(() => {
    for (const s of [11.9, 13.7, 15.5]) for (let i = 0; i + 1 < line.length; i++) k.bar('metal', at(line[i][0], s, line[i][1] + 0.02), at(line[i + 1][0], s, line[i + 1][1] + 0.02), 0.3, 0.06, L(rgb(120, 121, 122)));
    both(k, P(1.2, 15.6), P(1.2, 11.7), (g, back) => { if (back) g.box('metal', 0, g.len, FOOT + 3.1, FOOT + 3.75, -0.1, 0.02, BLACK), g.rect('face', 0.1, 0.75, FOOT + 3.17, FOOT + 3.68, 0.03, { col: rgb(40, 92, 156), aux: [0.3, 1, 0] }), g.letters('seoulstn_wg_up', 2.1, FOOT + 3.25, 0.34, { col: rgb(226, 228, 230), d: 0.03, t: 0.02, day: 0.35, night: 1.2 }); else g.rect('metal', 0, g.len, FOOT + 3.1, FOOT + 3.75, 0.1, BLACK); });
    for (const s of [11.72, 15.66]) { const p = P(1.2, s); k.tube('metal', p[0], p[1], 0.05, FOOT, FOOT + 3.75, POST, 8); }
    for (const s of [12.2, 13.2, 14.1, 15.1]) { const p = P(0.9, s); bollard(k, p[0], FOOT + 0.03, p[1], { h: 0.95, col: rgb(176, 178, 180) }); }
  });
  // what fills the gap between the two and to the wing: sheet over the trusses; a slope of shrubs
  for (let i = 0; i + 1 < line.length; i++) { const [p, y] = line[i], [q, z] = line[i + 1]; k.quad('metal', at(p, S1 + 0.4, y - 0.55), at(p, 11.75, y - 0.55), at(q, 11.75, z - 0.55), at(q, S1 + 0.4, z - 0.55), CASE); }
  const slope = (a: number) => FOOT + 0.3 + Math.max(0, a - 2) * 0.13;
  k.quad('conc', at(2, 15.61, slope(2)), at(2, 19.3, slope(2)), at(21, 19.3, slope(21)), at(21, 15.61, slope(21)), L(rgb(74, 66, 50)));
  new Face(k, P(2, 15.6), P(2, 19.3)).box('stone', 0, 3.7, FOOT - 0.3, slope(2) + 0.12, -0.25, 0.05, TILE);
  k.detail(() => { for (let i = 0; i < 24; i++) { const a = 2.8 + (i % 12) * 1.5 + R() * 0.5, s = 16.3 + Math.floor(i / 12) * 1.7 + R() * 0.5; k.shrub(...at(a, s, slope(a) - 0.06), 0.42 + R() * 0.3, 900 + i); } });
  // ---- the lift: a tower of frosted glass in dark steel, a door to the plaza's side and one to the deck
  {
    const a0 = 21.2, a1 = TOP + 0.1, s0 = 16, s1 = 18.8, top = FLOOR + 4.3, ring: V2[] = [P(a0, s0), P(a0, s1), P(a1, s1), P(a1, s0)], dk = L(rgb(92, 90, 88)), rows = [FOOT - 0.3, FOOT + 2.9, FOOT + 5.8, FLOOR, FLOOR + 2.2, top];
    for (const [i, g] of k.faces(ring).entries()) {
      const w = g.len;
      for (let j = 0; j + 1 < rows.length; j++) g.glass(0, w, rows[j], rows[j + 1], 0, { nu: 2, nv: 1, col: rgb(116, 142, 140), line: 0, use: 4 });
      for (const u of [0, w / 2, w]) g.box('metal', u - 0.07, u + 0.07, rows[0], top, -0.07, 0.07, dk, true);
      for (const y of rows.slice(1)) g.box('metal', -0.07, w + 0.07, y - 0.07, y + 0.07, -0.06, 0.06, dk, true);
      void i;
    }
    k.cap('metal', ring, top + 0.07, L(rgb(132, 134, 132), 1, 1));
    const b = new Face(k, P(a1, s1), P(a1, s0)), c = new Face(k, P(a0, s0), P(a0, s1));
    door(k, b, 0.75, 2.05, FLOOR, FLOOR + 2.15, 0.09, { leaves: 2, col: rgb(160, 164, 166) }), door(k, c, 0.75, 2.05, slope(a0), slope(a0) + 2.15, 0.09, { leaves: 2, col: rgb(160, 164, 166) });
    // the dark pointed panel beside it over the head of the moving stairs, the small lit sign
    both(k, P(a1 - 0.6, 12), P(a1 - 0.6, s0), (g, back) => { const X = (u: number) => (back ? g.len - u : u), y = FLOOR + 2.6; g.plate('pane', [[X(1.4), y], [X(4), y], [X(4), y + 1.35], [X(1), y + 1.35], [X(1), y + 0.55]] as V2[], 0.01, 0.01, { col: [1, 1, 1], aux: [0.55, 1, 0] }); g.wire('metal', [[X(1.4), y, 0], [X(4), y, 0], [X(4), y + 1.35, 0], [X(1), y + 1.35, 0], [X(1), y + 0.55, 0]], 0.07, POST, true); });
    both(k, P(a1 - 0.8, 14.3), P(a1 - 0.8, 15.9), (g) => { g.box('face', 0.1, 1.5, FLOOR + 3.55, FLOOR + 4.05, -0.05, 0.05, { col: rgb(38, 84, 138), aux: [0.1, 1, 0] }), g.letters('seoulstn_wg_lift', 0.8, FLOOR + 3.68, 0.22, { col: rgb(228, 230, 232), d: 0.06, t: 0.01, day: 0.35, night: 1.3 }); });
  }
}
const shade2 = (l: Look, q: number): Look => ({ col: shade(l.col, q), aux: l.aux });

/** The top of the planted bank between the ramp and the stairs' wall. */
const bank = (a: number) => ground(a, 0) + 0.55 + Math.max(0, a) * 0.1;

// ---- the deck before the hall's western glass (its corner at [3908.5, 357.5], its far end at [3925, 320])
const G0: V2 = [3908.5, 357.5], GL = 40.97, gt: V2 = [0.4027, -0.9153], gn: V2 = [-0.9153, -0.4027];
/** A point `t` metres along that glass from its corner, `o` out of it. */
const Q = (t: number, o: number): V2 => [G0[0] + gt[0] * t + gn[0] * o, G0[1] + gt[1] * t + gn[1] * o];
function deck(k: Kit) {
  const A = P(TOP, S0 - 0.4), B: V2 = [3905.3, 343.1], C: V2 = [3908.5, 336], head: V2[] = [A, P(TOP, 19.3), [3906.6, 366], [3911.5, 368.5], [3911, 358.8], G0, [3925, 320], [3908.5, 320], C, B];
  k.cap('stone', head, FLOOR, TILE);
  k.cap('conc', head, FLOOR - 0.5, L(rgb(118, 118, 112), 1.2, 1.2), true);
  // its walls: over the ramp, and between the stairs and the wing
  const W: [V2, V2][] = [[B, A], [C, B]];
  for (const [i, [a, b]] of W.entries()) {
    const f = new Face(k, a, b), w = f.len, y = Math.min(T(...a), T(...b)) - 0.4;
    f.rect('conc', 0, w, y, FLOOR, 0, WHITE), f.box('conc', 0, w, FLOOR - 0.02, FLOOR + 0.95, -0.3, 0.06, WHITE, true), f.box('conc', -0.03, w + 0.03, FLOOR + 0.95, FLOOR + 1.07, -0.36, 0.12, COPE, true);
    k.detail(() => {
      for (const u of every(0, w, Math.round(w / 3.2)).slice(1, -1)) f.box('conc', u - 0.02, u + 0.02, y, FLOOR - 0.05, 0, 0.012, L(rgb(140, 142, 138)));
      if (!i) for (const u of [5.2, 6.45, 7.7, 8.95, 10.2]) f.box('metal', u - 0.55, u + 0.55, FLOOR - 1.15, FLOOR + 0.98, 0.07, 0.1, L(rgb(104, 32, 40)), true); // (long wine-red cloths)
      pipe(k, f, w - 0.7, y, FLOOR - 0.2);
    });
  }
  { // (behind the moving stairs; the lift stands before the rest)
    const f = new Face(k, P(TOP, S1), P(TOP, 19.3)); f.rect('conc', 0, f.len, FOOT - 0.4, FLOOR, -0.02, WHITE), rail(f, 0, 0.7, FLOOR, -0.1, 1.1, L(STEEL), 0.4), rail(f, 7.9, 8.3, FLOOR, -0.1, 1.1, L(STEEL), 0.4);
  }
  // where the cars' ramp goes in under it
  {
    const f = new Face(k, [3908.45, 330.9], [3908.45, 336.1]), y = T(3908, 334) - 0.2, h = y + 4.4;
    f.rect('conc', 0, f.len, y, h, 0.01, L(rgb(20, 20, 22))), f.box('conc', -0.5, 0, y, h + 0.6, -0.1, 0.35, WHITE, true), f.box('conc', f.len - 0.1, f.len + 0.4, y, h + 0.6, -0.1, 0.35, WHITE, true), f.box('conc', -0.5, f.len + 0.4, h, h + 0.7, -0.1, 0.4, WHITE, true);
    k.detail(() => { f.box('face', 0.1, f.len - 0.2, h - 0.35, h - 0.1, 0.3, 0.45, { col: rgb(196, 156, 58), aux: [0.1, 0.5, 0] }, true); for (const u of [1.6, 3.4]) f.box('lamp', u - 0.5, u + 0.5, h - 0.06, h - 0.01, 0.02, 0.2, { col: rgb(255, 244, 220) }, true); });
  }
  // along the edge north of the stairs: beds of azaleas and small trees, lamps, a bench
  const R = rng(77), e = new Face(k, Q(30, 5.4), Q(6, 5.4));
  planter(k, e, 0.5, 9.5, 1, 1.9, FLOOR, 0.5, L(rgb(150, 148, 142), 1.2, 0), 640, { r: 0.45 });
  for (const t of [22, 28]) { const p = Q(t, 6.9); k.detail(() => tree(k, p[0], FLOOR + 0.4, p[1], 3.4, Math.round(t) + 60, 1.1, 2)); }
  bench(k, e, 11, 13.4, 1.3, FLOOR), bench(k, e, 14.6, 17, 1.3, FLOOR);
  { const p = Q(2.6, 8.2), q = Q(19.5, 7.2); ashtray(k, p[0], FLOOR, p[1]); lamp(k, P(TOP + 1.1, 2.3), FLOOR, 4.2), lamp(k, q, FLOOR, 4.2); }
  // ---- the doors of the hall: two bays of steel and glass, a flat roof of pipes and glass held by slanting white posts
  {
    const f = new Face(k, Q(GL, 0), Q(0, 0)), u0 = GL - 18, u1 = GL - 7, y = FLOOR, c = (u0 + u1) / 2;
    f.box('metal', u0 + 1, u1 - 1, y, y + 3.5, -0.2, 1.3, L(rgb(96, 112, 114), 1.3, 0)), f.rect('glass', u0 + 1.2, u1 - 1.2, y + 2.6, y + 3.35, 1.32, { col: rgb(60, 84, 88), aux: [0.03, 0.03, -1] });
    k.detail(() => { for (const u of every(u0 + 1, u1 - 1, 4, true)) door(k, f, u - 0.95, u + 0.95, y, y + 2.45, 1.32, { leaves: 2, col: rgb(150, 154, 156) }); });
    f.box('face', c - 2.6, c + 2.6, y + 2.75, y + 3.25, 1.33, 1.45, { col: rgb(38, 66, 126), aux: [0.25, 1, 0] }), f.letters('seoulstn_st_in', c, y + 2.86, 0.28, { col: rgb(222, 224, 226), d: 1.46, t: 0.02, day: 0.3, night: 1.2 });
    const Y = y + 4.4;
    for (const u of [u0 + 1.4, u1 - 1.4]) for (const s of [-1, 1]) k.bar('metal', f.at(u + s * 0.12, y, 5.2), f.at(u + s * 0.7, Y, 2.9 + (s > 0 ? 1.1 : 0)), 0.2, 0.2, BEAM);
    for (const d of [0.5, 2.2, 3.9, 5.6]) k.bar('metal', f.at(u0, Y + 0.1 + d * 0.06, d), f.at(u1, Y + 0.1 + d * 0.06, d), 0.14, 0.2, BEAM);
    k.detail(() => { for (const u of every(u0, u1, 11)) k.bar('metal', f.at(u, Y + 0.15, 0.2), f.at(u, Y + 0.52, 6.1), 0.08, 0.14, BEAM); });
    for (const s of [1, -1]) { const q = [f.at(u0, Y + 0.6, 6.2), f.at(u1, Y + 0.6, 6.2), f.at(u1, Y + 0.25, 0.1), f.at(u0, Y + 0.25, 0.1)]; if (s < 0) q.reverse(); k.quad('pane', q[0], q[1], q[2], q[3], { col: [1, 1, 1], aux: [0.32, 1.2, 0] }); }
    f.wash(u0 + 1, u1 - 1, y + 3.4, y, 1.5, rgb(120, 110, 90)), camera(k, f, u1 + 0.5, y + 3.4), notice(k, f, u0 - 1.2, y + 1.2, 0.9, 1.2, 0.1);
  }
  k.detail(() => { // (people on the deck and the stairs)
    const C = [rgb(40, 44, 54), rgb(120, 104, 88), rgb(196, 190, 180), rgb(54, 72, 110), rgb(90, 100, 84)], who: V3[] = [[26, 4.6, 0], [26.5, 8.2, 0], [30, 7, 0], [bends[3][0] + 0.8, 4.2, 1], [bends[1][0] + 0.9, 8.6, 1], [25.4, 10.2, 0]];
    who.forEach(([a, s, on], i) => { const p = P(a, s); guest(k, p[0], on ? nose(a) : FLOOR, p[1], R() * 6.28, false, C[i % 5], rgb(28, 24, 22), 1.5); });
  });
}

/** The cars' ramp between its fences, and the planted bank under the tall wall. */
function rampSide(k: Kit) {
  const R = rng(31), edge = (a: number) => ramp(a) + 1.95;
  for (let a = 0; a < 24; a += 4) { // (the bank: a low wall, grass behind it)
    const b = a + 4, p = edge(a), q = edge(b), f = new Face(k, P(b, q), P(a, p)), w = f.len, y = bank(a), z = bank(b), g = ground(a, 0) - 0.3;
    k.quad('conc', f.at(0, g, 0), f.at(w, g, 0), f.at(w, y, 0), f.at(0, z, 0), WHITE, [[0, g], [w, g], [w, y], [0, z]]), k.bar('conc', f.at(0, z + 0.04, -0.1), f.at(w, y + 0.04, -0.1), 0.3, 0.12, COPE);
    k.quad('conc', at(a, p, y - 0.02), at(a, S0 - 0.38, y + 0.2), at(b, S0 - 0.38, z + 0.2), at(b, q, z - 0.02), L(rgb(92, 104, 58)));
  }
  { const f = new Face(k, P(0, edge(0)), P(0, S0 - 0.4)); f.rect('conc', 0, f.len, ground(0, 0) - 0.3, bank(0) + 0.2, 0, WHITE); }
  for (const [a, h, n] of [[7.5, 2.7, 2], [13.6, 3.6, 4], [18.6, 3.9, 3]] as const) tree(k, P(a, 0.8)[0], bank(a), P(a, 0.8)[1], h, Math.round(a * 7), 0.95, n);
  k.detail(() => k.pine(...at(21.8, 1.05, bank(21.8)), 3.6, 51));
  k.detail(() => { for (let i = 0; i < 34; i++) { const a = 0.8 + i * 0.68, s = edge(a) + 0.35 + R() * Math.max(0.1, S0 - 1 - edge(a)); k.shrub(...at(a, s, bank(a) - 0.05), 0.24 + R() * 0.3, 300 + i); } });
  // the outer side: a wall of pale panels that rises with the ramp, green mesh on it
  const out = (a: number) => ramp(a) - 2.15, hi = (a: number) => ground(a, -4) + 2 + a * 0.13, A = [0, 2.6, 5.2, 7.8, 10.4];
  for (let i = 0; i < 4; i++) {
    const a = A[i], b = A[i + 1], f = new Face(k, P(b, out(b)), P(a, out(a))), h = new Face(k, f.b, f.a), w = f.len, g = ground(a, -5) - 0.3;
    for (const [q, l, r] of [[f, hi(b), hi(a)], [h, hi(a), hi(b)]] as [Face, number, number][]) { q.k.quad('conc', q.at(0, g, 0.06), q.at(w, g, 0.06), q.at(w, r, 0.06), q.at(0, l, 0.06), L(rgb(172, 174, 168), 1.3, 0)), q.k.quad('metal', q.at(0, l, 0), q.at(w, r, 0), q.at(w, hi(5) + 2.1, 0), q.at(0, hi(5) + 2.1, 0), L(GREEN.col, 0.12, 0.12, 1)); }
    k.bar('conc', f.at(0, hi(b) + 0.05, 0), f.at(w, hi(a) + 0.05, 0), 0.24, 0.1, COPE);
    k.detail(() => { // (brown weeds and stains along the top)
      for (let j = 0; j < 9; j++) { const t = (j + R()) / 9, y = hi(b) + (hi(a) - hi(b)) * t; f.rect('conc', w * t - 0.05, w * t + 0.07, y - 0.25 - R() * 0.3, y, 0.065, L(rgb(132, 122, 98))); }
    });
  }
  for (const a of A) { const p = P(a, out(a)); k.tube('metal', p[0], p[1], 0.05, ground(a, -5), hi(5) + 2.15, GREEN, 8); }
  // the tall screen of green posts at its lower end
  const t0 = -6.6, H = ground(-3, -5) + 4.3;
  for (let i = 0; i <= 6; i++) { const a = t0 * (i / 6), p = P(a, out(a)); k.box('metal', p[0], ground(a, -5) - 0.1, p[1], 0.07, H - ground(a, -5) - i * 0.1, 0.07, 0.76, GREEN); }
  both(k, P(0, out(0)), P(t0, out(t0)), (g, back) => { const q: V2[] = back ? [[0, H - 0.75], [g.len, H - 0.15]] : [[0, H - 0.15], [g.len, H - 0.75]], y = ground(-3, -5) + 0.2; k.quad('metal', g.at(0, y, 0.02), g.at(g.len, y, 0.02), g.at(g.len, q[1][1], 0.02), g.at(0, q[0][1], 0.02), L(GREEN.col, 0.12, 0.12, 1)); });
  k.detail(() => both(k, P(0, out(0)), P(t0, out(t0)), (g) => { for (const y of every(0.5, 3.6, 5)) g.box('metal', 0, g.len, ground(-3, -5) + y, ground(-3, -5) + y + 0.05, 0.02, 0.06, GREEN, true); }));
  // the arm over the ramp's foot with the way to the cars
  {
    const a = -6.4, s0 = ramp(a) - 2.3, s1 = ramp(a) + 2.3, y = ground(a, 0), p = P(a, s1); k.tube('metal', p[0], p[1], 0.13, y, y + 6.1, POST, 12);
    both(k, P(a, s0), P(a, s1), (g, back) => { const w = g.len, m = back ? 0.75 : 0.75; g.box('metal', 0, w, y + 4.75, y + 5.65, -0.1, 0.1, L(rgb(206, 208, 206)), true), g.box('face', m - 0.34, m + 0.34, y + 4.86, y + 5.54, 0.1, 0.12, { col: rgb(40, 112, 76), aux: [0.2, 0.9, 0] }), g.letters('seoulstn_wg_p', m, y + 4.98, 0.44, { col: rgb(226, 230, 226), d: 0.125, t: 0.01, day: 0.35, night: 1.2 }), g.letters('seoulstn_wg_park', 2.7, y + 5.05, 0.34, { col: rgb(36, 74, 120), d: 0.105, t: 0.02, night: 0.5 }); });
  }
  // the blue post with the station's name, towards the plaza
  {
    const a = -3.4, s = 1, y = ground(a, s); both(k, P(a, s), P(a, s + 1.15), (g) => { g.box('face', 0, 1.15, y, y + 7, -0.16, 0.16, { col: rgb(36, 52, 92), aux: [0.12, 0.5, 0] }), g.letters('seoulstn_st_ko', 0.58, y + 5.2, 0.82, { col: rgb(214, 216, 220), d: 0.17, t: 0.04, down: 1.15, day: 0.3, night: 1.2 }), g.rect('face', 0.12, 1.03, y + 1.5, y + 1.56, 0.17, { col: rgb(190, 194, 202), aux: [0.2, 0.8, 0] }), g.letters('seoulstn_st_en', 0.58, y + 1.15, 0.17, { col: rgb(206, 210, 216), d: 0.17, t: 0.01, day: 0.3, night: 1, fit: 0.9 }), g.box('metal', -0.04, 1.19, y, y + 0.35, -0.2, 0.2, BLACK); });
  }
}

/** The railway's gate and its yard's fence, the bed with the tall stone. */
function gate(k: Kit) {
  const R = rng(58), X = 3857.9, pier = (z: number, ko: boolean) => { const y = T(X, z); k.box('conc', X, y - 0.2, z, 0.36, 2.75, 0.36, 0, L(rgb(190, 190, 184))), k.box('conc', X, y + 2.5, z, 0.42, 0.14, 0.42, 0, COPE); if (ko) { const f = new Face(k, [X - 0.36, z - 0.36], [X - 0.36, z + 0.36]); f.box('metal', 0.14, 0.58, y + 0.55, y + 2.2, 0, 0.05, L(rgb(44, 42, 38))), f.letters('seoulstn_st_rail', 0.36, y + 1.96, 0.17, { col: rgb(190, 166, 104), d: 0.05, t: 0.015, down: 1.12, night: 0.3 }); } };
  pier(360.4, true), pier(363.2, false), pier(352.9, false), pier(350.2, false);
  // iron lattice in the small gate, its leaf; the barrier and the board that says full
  const y = T(X, 361.8), iron = L(rgb(32, 33, 36)), lattice = (f: Face, u0: number, u1: number, h: number) => { f.box('metal', u0, u1, y + 0.08, y + 0.14, -0.03, 0.03, iron, true), f.box('metal', u0, u1, y + h - 0.06, y + h, -0.03, 0.03, iron, true); for (const u of every(u0, u1, Math.round((u1 - u0) / 0.28))) f.box('metal', u - 0.014, u + 0.014, y + 0.1, y + h, -0.014, 0.014, iron, true); for (let j = 0; j < 7; j++) for (const u of every(u0, u1, Math.round((u1 - u0) / 0.56), true)) f.box('metal', u - 0.2 + (j % 2) * 0.1, u + 0.12 + (j % 2) * 0.1, y + 0.3 + j * 0.27, y + 0.33 + j * 0.27, -0.014, 0.014, iron, true); };
  k.detail(() => {
    lattice(new Face(k, [X, 360.76], [X, 362.84]), 0, 2.08, 2.2), lattice(new Face(k, [X, 350.56], [X, 352.54]), 0, 1.98, 1.9);
    k.box('metal', 3860.4, T(3860, 353.8), 353.7, 0.16, 1, 0.16, 0, L(rgb(196, 140, 60))); for (let i = 0; i < 6; i++) k.bar('metal', [3860.4, T(3860, 353.8) + 0.9, 353.9 + i * 0.1 - 0.1], [3860.4, T(3860, 353.8) + 1.4 + i * 0.42, 353.9 + i * 0.1], 0.07, 0.07, L(i % 2 ? rgb(176, 48, 44) : rgb(206, 206, 200))); // (the arm up: cars of the game pass)
    both(k, [3861.4, 359.9], [3861.4, 360.5], (g) => { const w = T(3861, 360); g.box('metal', 0, 0.6, w, w + 1.05, -0.06, 0.06, L(rgb(196, 166, 66))), g.rect('face', 0.06, 0.54, w + 0.28, w + 0.98, 0.065, { col: rgb(212, 210, 202), aux: [0.05, 0.3, 0] }), g.letters('seoulstn_wg_full', 0.3, w + 0.5, 0.2, { col: rgb(44, 44, 48), d: 0.066, t: 0.01, night: 0.3 }); });
  });
  { // the guard's booth behind it
    const q: V2[] = [[3860.3, 361.3], [3863, 361.3], [3863, 363], [3860.3, 363]], h = y + 2.5; for (const f of k.faces(q)) f.rect('metal', 0, f.len, y - 0.1, y + 0.9, 0, L(rgb(176, 178, 174), 0.9, 0)), f.glass(0.06, f.len - 0.06, y + 0.9, y + 2.1, -0.03, { nu: 2, nv: 1, col: rgb(58, 70, 76), line: 0.04, use: 0 }), f.box('metal', 0, f.len, y + 2.1, h, -0.1, 0.25, BLACK, true);
    k.cap('metal', q.map(([x, z]) => [x + (x < 3861 ? -0.25 : 0.25), z + (z < 362 ? -0.25 : 0.25)] as V2), h, L(rgb(64, 66, 68), 0.6, 0));
    const f = new Face(k, q[0], q[3]); f.box('face', 0.1, 1.6, h - 0.05, h + 0.3, 0.2, 0.28, { col: rgb(38, 84, 138), aux: [0.08, 0.9, 0] }), f.letters('seoulstn_wg_guard', 0.85, h + 0.03, 0.2, { col: rgb(226, 228, 230), d: 0.285, t: 0.01, day: 0.3, night: 1 }), door(k, new Face(k, q[0], q[1]), 1.6, 2.4, y, y + 2.05, 0.02, { col: rgb(120, 124, 126) });
  }
  // the yard's low white wall with pipes on it, going on north, a hedge behind
  {
    const f = new Face(k, [X - 0.1, 336.5], [X - 0.1, 349.8]), g = new Face(k, f.b, f.a), w = f.len, b = T(X, 343); f.box('conc', 0, w, b - 0.3, b + 0.75, -0.24, 0, L(rgb(188, 188, 182), 2.5, 0), true); void g;
    k.detail(() => { for (const u of every(0, w, 78)) f.box('metal', u - 0.016, u + 0.016, b + 0.75, b + 2.05, -0.14, -0.108, INOX, true); for (const t of [0.95, 2]) f.box('metal', 0, w, b + t, b + t + 0.05, -0.15, -0.1, INOX, true); for (let i = 0; i < 17; i++) k.shrub(3859.1 + R() * 0.3, b - 0.1, 337.2 + i * 0.75, 0.75 + R() * 0.2, 130 + i); });
  }
  for (const [x, z, r] of [[3870.6, 351.6, 1.9], [3873.6, 350, 2.1], [3868.2, 350.3, 1.5]] as const) { const b = T(x, z); k.shrub(x, b - 0.1, z, r, Math.round(x)), k.detail(() => { for (let i = 0; i < 9; i++) k.shrub(x + Math.cos(i * 0.7) * r * 0.5, b - 0.1 + (i % 3) * r * 0.35, z + Math.sin(i * 0.7) * r * 0.5, r * 0.62, 180 + i + Math.round(z)); }); } // (round yews of the yard)
  // ---- the bed: its dark fence over blocks of stone, pines cut low, shrubs, the stone
  const bed: V2[] = [[3857.6, 364.2], [3857.6, 371], [3860.4, 372.8], [3871.4, 363.9], [3866, 363.9]], top = T(3862, 368) + 0.35;
  k.block('stone', bed, top - 0.9, top - 0.08, L(rgb(112, 110, 104), 1.1, 0.4), false, L(rgb(78, 72, 52))), k.cap('conc', bed, top - 0.06, L(rgb(86, 88, 54)));
  for (const f of k.faces(bed)) k.detail(() => {
    const w = f.len; for (let u = 0.45; u < w - 0.3; u += 0.95) { const q = f.xz(u, 0.02), h = 0.34 + R() * 0.3; k.box('stone', q[0], top - 0.62, q[1], 0.36 + R() * 0.16, h, 0.24, Math.atan2(-f.t[1], f.t[0]) + (R() - 0.5) * 0.4, L(shade(rgb(136, 133, 126), 0.8 + R() * 0.3))); }
    for (const u of every(0, w, Math.round(w / 1.9))) f.box('metal', u - 0.035, u + 0.035, top - 0.1, top + 1.05, -0.42, -0.35, FENCE, true);
    for (const t of [0.08, 1]) f.box('metal', 0, w, top + t, top + t + 0.05, -0.41, -0.36, FENCE, true);
    for (const u of every(0, w, Math.round(w / 0.14))) f.box('metal', u - 0.008, u + 0.008, top + 0.1, top + 1, -0.393, -0.377, FENCE, true);
  });
  {
    // (a slab set up on end: wide at the foot, its left shoulder cut away, seams running up it)
    const sx = 3864.4, sz = 368.2, st = L(rgb(150, 132, 104)), M = 18, J = 11, u0: V2 = [-0.5, 0.866], S = (i: number, j: number): V3 => {
      const t = j / J, q = ((i % M) + M) % M, c = (q / M) * 6.283, x = Math.cos(c), v = Math.sin(c), r = Math.sin(q * 12.9 + j * 78.2) * 43758.5, n = (r - Math.floor(r) - 0.5) * 0.16, rib = Math.sin(q * 2.9 + t * 2) * 0.07;
      const l = 1.55 - t * 0.35 - Math.max(0, t - 0.78) * 2.2, g = 1.35 - t * 0.45 - Math.max(0, t - 0.62) * 1.5, w = (x > 0 ? l : g) + n + rib, th = (0.72 - t * 0.26) * (j === J ? 0.5 : 1) + n + rib, a = Math.sign(x) * Math.pow(Math.abs(x), 0.7) * w + t * 0.3, e = Math.sign(v) * Math.pow(Math.abs(v), 0.7) * th;
      return [sx + u0[0] * a + u0[1] * e, top - 0.15 + t * 6.8 + (j === J ? x * 0.25 : n * 1.5), sz + u0[1] * a - u0[0] * e];
    };
    for (let j = 0; j < J; j++) for (let i = 0; i < M; i++) k.quad('conc', S(i + 1, j), S(i, j), S(i, j + 1), S(i + 1, j + 1), { col: shade(st.col, 0.8 + 0.3 * R() * (0.6 + 0.4 * Math.sin(i * 2.9))), aux: [0, 0, 0] });
    for (let i = 1; i + 1 < M; i++) k.tri('conc', S(0, J), S(i + 1, J), S(i, J), st);
    k.box('stone', sx, top - 0.15, sz, 1, 0.3, 1.9, -0.52, L(rgb(124, 121, 114), 1, 0));
    k.detail(() => { const q = new Face(k, [sx - 1.5, sz - 1.4], [sx - 2.3, sz + 0.5]); for (let i = 0; i < 2; i++) q.box('metal', 0.1 + i * 1.1, 0.8 + i * 1.1, top + 0.4, top + 0.85, 0.3, 0.34, L(rgb(120, 122, 124)), true), q.box('metal', 0.42 + i * 1.1, 0.48 + i * 1.1, top - 0.1, top + 0.4, 0.3, 0.34, FENCE, true); q.wash(0.2, 1.8, top, top + 4, -0.35, rgb(120, 104, 76)); });
  }
  for (const [x, z, h] of [[3859.6, 365.6, 3], [3861.3, 366.1, 3.3], [3863.2, 365.3, 3.1], [3860, 367.5, 2.7], [3866.4, 365.4, 2.9], [3860.8, 370.6, 2.9], [3859.2, 370, 2.5]] as const) { const put = () => k.pine(x, top - 0.1, z, h, Math.round(x * 3 + z)); if (h > 3.05) put(); else k.detail(put); } // (three of them seen from far)
  k.detail(() => { for (let i = 0; i < 30; i++) { const t = (i % 10) / 9, x = 3858.5 + t * 9.5, z = 364.9 + Math.floor(i / 10) * 2.6 * (1 - t * 0.75) + R() * 0.5; if (Math.hypot(x - 3864.4, z - 368.2) > 1.8) k.shrub(x, top - 0.1, z, 0.38 + R() * 0.25, 500 + i); } });
}

/** The plaza before the glass wing: tubs, round yews, winged lamps, the information stand, the taxis' shelter. */
function plaza(k: Kit) {
  const yy = (x: number, z: number) => T(x, z);
  k.cap('stone', [[3859.4, 383.4], [3867.4, 376.2], P(-2.4, 2.9), P(0.25, 2.1), P(0.25, 15.6), P(2, 15.6), P(2, 19.3), [3884.6, 388.2], [3883.1, 401.3], [3884.2, 414], [3868, 414], [3859.4, 408]], yy(3870, 395) + 0.06, L(rgb(108, 108, 107), 0.45, 0.22, 2));
  k.detail(() => { const f = new Face(k, [3859.9, 384], [3859.9, 400]), l = L(rgb(166, 134, 66), 0.3, 0.3), y = yy(3866, 390) + 0.075; for (const [a, b] of [[[3860.4, 385.6], [3881, 391.8]], [[3868, 388], [3874.6, 380.6]]] as [V2, V2][]) { const g = new Face(k, a, b); k.quad('stone', g.at(0, y, 0.15), g.at(g.len, y, 0.15), g.at(g.len, y, -0.15), g.at(0, y, -0.15), l); } for (let i = 0; i < 4; i++) { const p = f.xz(0.6 + i * 2.1, 0.1); bollard(k, p[0], yy(...p), p[1], { h: 0.95, r: 0.06, band: rgb(176, 120, 60) }); } });
  for (const [x, z] of [[3864.2, 392.6], [3866.4, 396]] as const) { pot(k, x, yy(x, z), z, 0.95, 0.62, Math.round(z), { col: rgb(74, 66, 60), green: 1 }); }
  for (const [x, z] of [[3863.4, 399.5], [3864.6, 410.5]] as const) { const y = yy(x, z); for (let j = 0; j < 4; j += 3) k.shrub(x, y - 0.1 + j * 0.62, z, 1.05 - j * 0.2, Math.round(z) + j), k.detail(() => k.shrub(x + 0.2, y + 0.2 + j * 0.6, z - 0.15, 0.95 - j * 0.2, 40 + Math.round(z) + j)); }
  for (const [x, z] of [[3872.6, 384.4], [3874.5, 406.5]] as const) { // lamps with a pair of wings
    const y = yy(x, z); k.tube('metal', x, z, 0.08, y, y + 5.4, L(rgb(150, 152, 152)), 10);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const a = i / 3, b = (i + 1) / 3, h = (t: number) => y + 5.3 + Math.sin(t * 2.4) * 0.42; k.bar('metal', [x, h(a), z + s * a * 1.25], [x, h(b), z + s * b * 1.25], 0.34 - b * 0.18, 0.05, POST); }
    k.box('lamp', x, y + 5.2, z, 0.13, 0.08, 0.3, 0, { col: rgb(255, 244, 222) }, true), k.detail(() => k.tube('metal', x, z, 0.14, y, y + 0.35, L(rgb(196, 198, 198)), 12));
  }
  { // the information stand: a dark post with a screen under a roof that reaches over one side
    const x = 3861.8, z = 387.2, y = yy(x, z), f = new Face(k, [x - 0.1, z - 0.35], [x - 0.1, z + 0.35]); k.box('metal', x, y, z, 0.12, 3.5, 0.34, 0, BLACK), k.box('metal', x, y + 3.5, z + 1, 0.75, 0.34, 1.9, 0, BLACK, true);
    k.detail(() => { f.rect('face', 0.06, 0.64, y + 1.4, y + 2.3, 0.03, { col: rgb(52, 92, 150), aux: [0.5, 0.9, 0] }), f.rect('face', 0.1, 0.6, y + 2.02, y + 2.2, 0.035, { col: rgb(196, 204, 214), aux: [0.5, 0.9, 0] }), notice(k, f, 0.1, y + 0.7, 0.5, 0.6, 0.03); const g = new Face(k, [x - 0.75, z - 0.9], [x - 0.75, z + 2.9]); g.letters('seoulstn_st_ko', 2.5, y + 3.57, 0.2, { col: rgb(206, 210, 212), d: 0.01, t: 0.02, day: 0.3, night: 1.1 }), k.box('lamp', x, y + 3.47, z + 1.4, 0.3, 0.03, 0.8, 0, { col: rgb(255, 246, 228) }, true); });
  }
  { // the taxis' shelter: a flat black roof on posts, glass behind, seats, a lit board and a post with its sign
    const f = new Face(k, [3860.9, 393.4], [3860.9, 407.4]), y = yy(3861, 400), w = f.len; f.box('metal', -0.4, w + 0.4, y + 2.65, y + 2.95, -0.3, 1.75, BLACK, true);
    for (const u of every(0.1, w - 0.1, 5)) f.box('metal', u - 0.06, u + 0.06, y, y + 2.65, -0.12, 0, BLACK, true);
    for (const [a, b] of [[0.2, 2.7], [5.8, 8.2], [11.3, 13.8]]) for (const g of [f.part(a, b, -0.06), new Face(k, f.xz(b, -0.07), f.xz(a, -0.07))]) g.pane(0, g.len, y + 0.35, y + 2.3, 0, 0.2, 1.2);
    k.detail(() => {
      for (const [a, b] of [[0.2, 2.7], [5.8, 8.2], [11.3, 13.8]]) { bench(k, f, a + 0.2, b - 0.2, 0.35, y, rgb(96, 82, 66)); for (const t of [0.35, 2.3]) f.box('metal', a, b, y + t - 0.03, y + t + 0.03, -0.09, -0.03, BLACK, true); }
      for (const u of every(0, w, 5, true)) f.box('lamp', u - 0.5, u + 0.5, y + 2.6, y + 2.65, 0.4, 0.55, { col: rgb(255, 246, 228) }, true);
      for (const g of [f.part(3.3, 4.7), new Face(k, f.xz(4.7, -0.2), f.xz(3.3, -0.2))]) g.box('metal', 0, 1.4, y + 0.1, y + 2.35, -0.1, 0.06, BLACK, true), g.rect('face', 0.1, 1.3, y + 0.3, y + 2.2, 0.07, { col: rgb(42, 74, 108), aux: [0.1, 0.85, 0] }), g.plate('face', [[0.1, 0.3 + y], [1.3, 0.3 + y], [1.3, y + 0.9], [0.6, y + 1.5], [0.1, y + 1.1]], 0.075, 0.075, { col: rgb(140, 128, 104), aux: [0.1, 0.8, 0] });
      f.letters('seoulstn_wg_taxi', 7, y + 2.7, 0.2, { col: rgb(214, 196, 130), d: 1.76, t: 0.02, day: 0.35, night: 1.2 });
    });
    const p = f.xz(-0.9, 0.7); k.box('metal', p[0], y, p[1], 0.3, 3.9, 0.3, 0, BLACK), k.detail(() => { for (const s of k.faces([[p[0] - 0.3, p[1] - 0.3], [p[0] + 0.3, p[1] - 0.3], [p[0] + 0.3, p[1] + 0.3], [p[0] - 0.3, p[1] + 0.3]])) s.box('face', 0.04, 0.56, y + 3.2, y + 3.75, 0, 0.03, { col: rgb(160, 132, 62), aux: [0.05, 1, 0] }), s.rect('face', 0.1, 0.5, y + 1.6, y + 2.9, 0.01, { col: rgb(50, 84, 112), aux: [0.08, 0.9, 0] }); });
  }
  k.detail(() => { // dark rails by the lane, coolers of the shops at the wing's side
    for (const [z0, z1] of [[388.4, 391.4]] as const) rail(new Face(k, [3859.6, z0], [3859.6, z1]), 0, z1 - z0, yy(3859.6, z0), 0, 1, FENCE, 1.5);
    const g = new Face(k, P(1.9, 15.7), P(1.9, 19.2)); condenser(g, 1, FOOT + 0.02, 0.1, true), condenser(g, 2.1, FOOT + 0.02, 0.1, true);
  });
  void clear;
}

/** All of it. */
export function westGate(k: Kit) {
  stairs(k), deck(k), rampSide(k), gate(k), plaza(k);
}
