// What one walks on and not through in the tower (play/herowalk.ts): the lobby, the storey one looks out from and the lift between
// them. All of it from inplan.ts, as inside.ts draws it.
import { boxAt, levelBox, type HeroWalk, type Plan } from '../../walk';
import { blocks, C0, C1, CORE0, CORE1, COL_IN, COL_R, COLS, DOORS, F0, F1, GLASSFLOOR, LIFT, LIFT_R, R0, R1, reach, uv } from './inplan';
import { ON } from './pavements';
import type { P2, Pt } from './towerplan';

const plans: Plan[] = [], walls: number[] = [], upper: number[] = [];
const inner = (R: Pt[], d: number): P2[] => R.filter((p) => p.k === 0).map((p) => { const l = Math.hypot(p.a, p.b); return uv(p.a * (1 - d / l), p.b * (1 - d / l)); });
const len = (p: P2, q: P2) => Math.hypot(q[0] - p[0], q[1] - p[1]);
/** A box a0..a1, b0..b1 of the tower's own frame. */
const box = (a0: number, a1: number, b0: number, b1: number): [P2, P2, number, number] => { const m = (b0 + b1) / 2, p = uv(a0, m), q = uv(a1, m); return [p, q, len(p, q), (b1 - b0) / 2]; };

// ---- the lobby: its floor (out to under the doors), the wall of glass but for the doors, the core, the eight columns
plans.push({ poly: inner(R0, -0.6), y: F0, shiny: true });
plans.push({ poly: inner(R0, 0.3), y: C0 + 0.6, roof: true });
R0.forEach((p, i) => { if (DOORS.has(i)) return; const q = R0[(i + 1) % R0.length], a = uv(p.a, p.b), b = uv(q.a, q.b), l = len(a, b); if (l > 0.05) walls.push(...boxAt(a, b, 0, l, -0.2, 0.2, 14)); });
for (const [a0, a1, b0, b1] of blocks(CORE0)) { const [p, q, l, h] = box(a0, a1, b0, b1); walls.push(...boxAt(p, q, 0, l, -h, h, 14)); }
for (const d of COLS) { const t = (d * Math.PI) / 180, r = reach(1, d) - COL_IN, p = uv(r * Math.cos(t) - COL_R, r * Math.sin(t)), q = uv(r * Math.cos(t) + COL_R, r * Math.sin(t)); walls.push(...boxAt(p, q, 0, len(p, q), -COL_R, COL_R, 14)); }

// ---- up there: the floor (glass where one looks down), the wall of glass, the core
const gf = (d: number) => d >= GLASSFLOOR.from && d <= GLASSFLOOR.to;
{
  const at = (d: number, inn: number): P2 => { const t = (d * Math.PI) / 180, r = reach(F1, d) - inn; return uv(r * Math.cos(t), r * Math.sin(t)); };
  const ds = Array.from({ length: (GLASSFLOOR.to - GLASSFLOOR.from) / 5 + 1 }, (_, i) => GLASSFLOOR.from + i * 5);
  plans.push({ poly: inner(R1, 0.1), y: F1, shiny: true });
  // (the glass lies a finger over the floor round it: the camera looks through it)
  plans.push({ poly: [...ds.map((d) => at(d, 0.5)), ...ds.reverse().map((d) => at(d, GLASSFLOOR.in))], y: F1 + 0.02, thin: true, shiny: true });
  plans.push({ poly: inner(R1, 0.1), y: C1 + 0.6, roof: true });
}
R1.forEach((p, i) => { const q = R1[(i + 1) % R1.length], a = uv(p.a, p.b), b = uv(q.a, q.b); upper.push(...levelBox(a, b, 0, len(a, b), -0.45, 0.25, F1 - 0.3, C1)); });
for (const [a0, a1, b0, b1] of blocks(CORE1)) { const [p, q, l, h] = box(a0, a1, b0, b1); upper.push(...levelBox(p, q, 0, l, -h, h, F1 - 0.3, C1)); }

// ---- the land under the lobby falls a metre and a half from one corner to the other: the map's ground is cut away inside (rectangles
// that stay within the wall), and the floor carries him there
const inside = (() => { const P = R0.filter((p) => p.k === 0); return (a: number, b: number) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i].b > b !== P[j].b > b && a < ((P[j].a - P[i].a) * (b - P[i].b)) / (P[j].b - P[i].b) + P[i].a) c = !c; return c; }; })();
const pits: NonNullable<HeroWalk['pits']> = [];
for (const [ha, hb] of [[34.2, 14], [14, 34.2], [33, 18], [18, 33], [31, 22], [22, 31], [27.5, 27.5]]) {
  if (![[1, 1], [1, -1], [-1, 1], [-1, -1]].every(([i, j]) => inside(i * (ha + 0.3), j * (hb + 0.3)))) throw new Error(`jamsil lobby: a cut of the ground ${ha} x ${hb} reaches outside the wall`);
  const o = uv(0, 0), e = uv(1, 0); pits.push([o[0], o[1], Math.atan2(-(e[1] - o[1]), e[0] - o[0]), ha, hb]);
}
export const WALK: HeroWalk = {
  box: [15635 - 60, 4948 - 60, 15635 + 60, 4948 + 60],
  open: [[15636, 4947]],
  base: ON.tower,
  plans, walls, upper, pits,
  lifts: [{ at: uv(...LIFT), r: LIFT_R, y: [F0, F1], say: ['전망대로 올라갑니다 (지상 466 m)', '1층 로비로 내려갑니다'] }],
};
