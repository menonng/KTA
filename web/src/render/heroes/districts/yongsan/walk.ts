// What one can walk on and not through in the mall over 용산역 (play/herowalk.ts): its storeys, moving stairs, shops, the garden and the
// deck before it, and the doors between it and the station's own hall. Made from the same numbers as what is drawn (mallplan.ts).
import { levelBox, type HeroWalk, type Plan } from '../../walk';
import { DECKSTAIR, DECK_Y, DOORS, DRUM, F1, F3, F4, F6, fixtures, FLIGHTS, FLOORS, LAND3, lanes, MOVER, pieces, PORCH, PORCH_Y, rails, type Q, type R4 } from './mallplan';
import { P } from './lines';

const plans: Plan[] = [], walls: number[] = [], upper: number[] = [];
const poly = (q: Q[]): Q[] => q.map(([s, t]) => P(s, t));
const rect = (r: R4): Q[] => poly([[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]]);
/** A standing box over a rectangle; a wall from a to b (with gaps along it). */
const solid = ([s0, t0, s1, t1]: R4, y0: number, y1: number) => void upper.push(...levelBox(P(s0, (t0 + t1) / 2), P(s1, (t0 + t1) / 2), 0, s1 - s0, (t0 - t1) / 2, (t1 - t0) / 2, y0, y1));
function wall(a: Q, b: Q, y0: number, y1: number, gaps: Q[] = [], thick = 0.14) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), A = P(...a), B = P(...b);
  let u = 0;
  for (const [p, q] of [...gaps, [l, 0]] as Q[]) { if (p - u > 0.05) upper.push(...levelBox(A, B, u, p, -thick, thick, y0, y1)); u = q; }
}
/** A strip that rises from (s, t) a to b: flat for `f0` at its foot and `f1` at its head. */
function slope(a: Q, b: Q, half: number, ya: number, yb: number, f0: number, f1: number, move?: number) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), u: Q = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], at = (d: number, e: number): Q => P(a[0] + u[0] * d - u[1] * e, a[1] + u[1] * d + u[0] * e);
  const line: [number, number][] = [[-0.3, ya], [f0, ya], [l - f1, yb], [l + 0.3, yb]];
  for (let i = 0; i < 3; i++) {
    const [p, y] = line[i], [q, z] = line[i + 1], o = at(p, 0), e = at(q, 0), m = q - p;
    plans.push({ poly: [at(p, -half), at(p, half), at(q, half), at(q, -half)], y, move, slope: { o, u: [(e[0] - o[0]) / m, (e[1] - o[1]) / m], len: m, rise: z - y } });
  }
}
for (const f of FLOORS) {
  for (const p of pieces(f)) plans.push({ poly: poly(p), y: f.y, shiny: !f.open });
  for (const w of f.walls) wall(w.a, w.b, f.y, f.y + (w.h ?? f.h), w.gaps);
  for (const h of f.holes) for (const [a, b] of rails(f, h)) wall(a, b, f.y, f.y + 1.1, [], 0.08);
  for (const [s, t] of f.pillars) solid([s - 0.38, t - 0.38, s + 0.38, t + 0.38], f.y, f.y + f.h);
  for (const q of f.things) solid(q.r, f.y, f.y + q.h);
  for (const u of f.units) {
    const [s0, t0, s1, t1] = u.r, d = 0.5;
    for (const r of (u.o[0] === 't' ? [[s0 - 0.05, t0, s0 + 0.05, t1], [s1 - 0.05, t0, s1 + 0.05, t1]] : [[s0, t0 - 0.05, s1, t0 + 0.05], [s0, t1 - 0.05, s1, t1 + 0.05]]) as R4[]) solid(u.o === 't+' ? [r[0], r[1], r[2], r[3] - d] : u.o === 't-' ? [r[0], r[1] + d, r[2], r[3]] : u.o === 's+' ? [r[0], r[1], r[2] - d, r[3]] : [r[0] + d, r[1], r[2], r[3]], f.y, f.y + 2.6);
    for (const q of fixtures(u)) solid(q.r, f.y, f.y + q.h);
  }
}
// the ramps in at the doors of the ground floor: the arcade's, the drum's
slope([(PORCH[0] + PORCH[2]) / 2, PORCH[3]], [(PORCH[0] + PORCH[2]) / 2, PORCH[1]], 2.1, PORCH_Y[1], PORCH_Y[0], 0.4, 0.4);
slope([DRUM[0], 75.4], [DRUM[0], 71.5], 2.6, 0.35, F1, 0.6, 0.5);
// ---- the moving stairs: each lane with its two cheeks, closed off below where one cannot stand
for (const q of FLIGHTS) {
  const [s0, , s1] = q.r, foot = q.back ? s1 : s0, head = q.back ? s0 : s1, dir = Math.sign(head - foot), l = Math.abs(head - foot);
  for (const n of lanes(q)) {
    const t = (n.t0 + n.t1) / 2; slope([foot, t], [head, t], (n.t1 - n.t0) / 2, q.y0, q.y1, 1.3, 1.3, n.up ? 0.5 : -0.5);
    const N = Math.max(4, Math.round(l / 2.4));
    for (let i = 0; i < N; i++) {
      const a = (l * i) / N, b = (l * (i + 1)) / N, y = (d: number) => q.y0 + (q.y1 - q.y0) * Math.max(0, Math.min(1, (d - 1.3) / (l - 2.6))), S: Q = [foot + dir * a, foot + dir * b].sort((m, k) => m - k) as Q;
      for (const e of [n.t0 - 0.1, n.t1 + 0.1]) solid([S[0], e - 0.08, S[1], e + 0.08], y(a) - 0.4, y(b) + 0.95);
    }
  }
  const d = 1.3 + (2.2 * (l - 2.6)) / (q.y1 - q.y0), s = foot + dir * d; solid([s - 0.1, q.r[1], s + 0.1, q.r[3]], q.y0, q.y0 + 1.5);
}
// ---- outside: the moving stairs beside the great steps up to a landing, the lobby behind it
for (const m of MOVER) { const s = (m.r[0] + m.r[2]) / 2, hw = (m.r[2] - m.r[0]) / 2; slope([s, m.r[3] + 2.6], [s, m.r[1] - 2.4], hw, 0.12, F3, 2.6, 2.4, m.up ? 0.5 : -0.5); }
for (const s of [-53.55, -51.6, -49.65]) for (let i = 0; i < 8; i++) { const a = 77.8 - i * 2.5, b = a - 2.5, y = (t: number) => 0.12 + (F3 - 0.12) * Math.max(0, Math.min(1, (75.2 - t) / 15)); solid([s - 0.07, b, s + 0.07, a], i ? y(a) - 0.5 : -0.5, y(b) + 0.95); }
plans.push({ poly: rect(LAND3), y: F3 }), solid([LAND3[0] - 0.15, LAND3[1], LAND3[0] + 0.05, LAND3[3]], F3, F3 + 3), solid([LAND3[2] - 0.05, LAND3[1], LAND3[2] + 0.15, LAND3[3]], F3, F3 + 1.1);
// ---- the garden on the hall's storey: its court, beds, the timber steps, the curved wall of glass
const A: Q[] = Array.from({ length: 17 }, (_, i) => { const a = ((118 + (124 * i) / 16) * Math.PI) / 180; return [-52 + Math.cos(a) * 36, -15 + Math.sin(a) * 36]; });
plans.push({ poly: poly([[-69, 41], ...A, [-69, -62], [-42.4, -62], [-42.4, 38.5], [-54, 38.5], [-54, 41]]), y: F4 }), plans.push({ poly: rect([-42.5, 34, -38.2, 38.5]), y: F4 }, { poly: rect([-42.5, -62, -38.2, -28]), y: F4 }, { poly: rect([-70.2, 35.6, -68.8, 39.2]), y: F4 });
{ const ring: Q[] = [[-69, 30], ...A, [-69, -62], [-38.2, -62], [-38.2, 38.4]]; ring.slice(1).forEach((b, i) => wall(ring[i], b, F4, F4 + 3)); wall([-69, 30], [-69, 41], F4, F4 + 3, [[5.8, 9]]), wall([-69, 41], [-54, 41], F4, F4 + 1.2); solid([-42.5, -28, -38.2, 34], F4, F4 + 0.9); }
for (const [s, t, r, l] of [[-52.5, 17, 6.4, 1.25], [-61.5, -6, 3.9, 1], [-57, -34, 4.6, 1.2]]) solid([s - r * 0.85, t - r * l * 0.6, s + r * 0.85, t + r * l * 0.6], F4, F4 + 0.75), solid([s - r * 0.5, t - r * l * 0.95, s + r * 0.5, t + r * l * 0.95], F4, F4 + 0.75);
for (let i = 0; i < 6; i++) plans.push({ poly: rect([-52 + i * 1.5, -50 + i * 0.4, -39.4, -30 - i * 0.6]), y: F4 + (i + 1) * 0.38 });
// ---- the deck over the great steps, its stair down from the garden's storey
const deck: Q[] = [[-53.4, 46.3], [-43.4, 107.2], [-23.9, 106.2], ...Array.from({ length: 9 }, (_, i): Q => { const a = ((-18 - i * 8.6) * Math.PI) / 180; return [DRUM[0] + Math.sin(a) * 23.3, DRUM[1] + Math.cos(a) * 23.3]; }), [-32.6, 46.3]];
plans.push({ poly: poly(deck), y: DECK_Y }, { poly: rect([DECKSTAIR[0], 46, DECKSTAIR[2], DECKSTAIR[1] + 0.2]), y: F4 });
slope([(DECKSTAIR[0] + DECKSTAIR[2]) / 2, DECKSTAIR[3]], [(DECKSTAIR[0] + DECKSTAIR[2]) / 2, DECKSTAIR[1]], 2.1, DECK_Y, F4, 0.1, 0.1);
deck.forEach((a, i) => { const b = deck[(i + 1) % deck.length]; if (i < deck.length - 1) wall(a, b, DECK_Y, DECK_Y + (i > 2 ? 4 : 1.2)); });
for (const s of [DECKSTAIR[0] - 0.1, DECKSTAIR[2] + 0.1]) wall([s, 46.3], [s, DECKSTAIR[3]], DECK_Y, F4 + 1.05);
wall([-53.4, 46.4], [-32.6, 46.4], DECK_Y, F4 - 0.4);
for (const [a, b] of [[[-51.2, 44], [-43.6, 92]], [[-33.9, 50], [-30.4, 72]], [[-29.4, 76], [-20.6, 85.6]]] as [Q, Q][]) upper.push(...levelBox(P(...a), P(...b), 0, Math.hypot(b[0] - a[0], b[1] - a[1]), -1.5, 0, DECK_Y, DECK_Y + 0.55));
solid([-43, 101.6, -37.8, 106.8], DECK_Y, DECK_Y + 6);
// ---- the roof over the eastern block: terrace between its upper shops and the glass lobby
plans.push({ poly: rect([18, 46.2, 66, 62.2]), y: F6 }, { poly: rect([30.6, 40, 66, 46.3]), y: F6 }), wall([66, 40], [66, 62], F6, F6 + 1.3), wall([30.6, 40], [66, 40], F6, F6 + 1.3), wall([18, 46.2], [18, 62], F6, F6 + 1.3);
solid([21, 56.9, 47.6, 59.5], F6, F6 + 0.8), solid([33, 46.6, 47, 49], F6, F6 + 0.8);
// (ceilings that only keep the camera in)
for (const f of FLOORS) if (!f.open || f.id.endsWith('6')) plans.push(...f.polys.map((p) => ({ poly: poly(p), y: f.y + f.h + 0.5, roof: true })));

export const WALK: HeroWalk = {
  box: [3325, 2990, 3640, 3215],
  open: [[3463, 3157.5], [3492, 3085], [3570, 3079.5], [3476, 3162], [3514.3, 3103.1], [3495.2, 3116.3], [3492, 3112], [3475.5, 3103.5], [3489.3, 3135]],
  base: [3478, 3160], plans, walls, upper,
  doors: DOORS.map(([a, b]) => ({ a: P(...a), b: P(...b), y0: 8.7, y: F3 })),
};
