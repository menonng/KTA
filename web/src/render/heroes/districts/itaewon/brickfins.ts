// The office house over 한남대로: concrete shelves with slanted piers of long pale brick between them
// (docs/districts/itaewon.md 1-3). Plans, elevations and sections are the architects'.
import { Face, rgb, type Kit, type V2, type V3 } from '../../kit';
import { DARK, fitOut, flight, foot, L, rail } from './parts';

// plan metres of the drawings (x along the front from grid line X1, d towards the road from Y1) on the map;
// moved 1.2 m back from the road
const M = (x: number, d: number): V2 => [7457.02 + 0.64 * (x - 6.585) - 0.768 * (d + 11.8), 2874.73 + 0.768 * (x - 6.585) + 0.64 * (d + 11.8)];
const FL = [3.9, 7.1, 10.3, 13.5, 16.7];
const BR = L(rgb(176, 172, 165)), BR2 = L(rgb(158, 154, 147)), CON = L(rgb(168, 164, 156), 0.6, 0.6), RAIL = L(rgb(58, 58, 58)), FR = L(rgb(66, 68, 70));

export function brickFins(k: Kit) {
  const face = (a: V2, b: V2) => new Face(k, M(...a), M(...b));
  /** Long thin bricks between two points of the plan. */
  const wall = (a: V2, b: V2, y0: number, y1: number, l = BR) => {
    const f = face(a, b);
    k.quad('brick', f.at(0, y0, 0), f.at(f.len, y0, 0), f.at(f.len, y1, 0), f.at(0, y1, 0), l, [[0, y0 * 1.7], [f.len / 1.5, y0 * 1.7], [f.len / 1.5, y1 * 1.7], [0, y1 * 1.7]]);
  };
  const tilt = (a: V3, b: V3, c: V3, e: V3) => {
    const w = Math.hypot(b[0] - a[0], b[2] - a[2]), h = Math.hypot(e[0] - a[0], e[1] - a[1], e[2] - a[2]);
    k.quad('brick', a, b, c, e, BR, [[0, 0], [w / 1.5, 0], [w / 1.5, h * 1.7], [0, h * 1.7]]);
  };
  const v = (p: V2, y: number): V3 => { const q = M(...p); return [q[0], y, q[1]]; };
  const P0: V2 = [0.3, 0.71], P1: V2 = [5.08, 0.71], P2: V2 = [24.1, -1.9];
  const slope = (P2[1] - P1[1]) / (P2[0] - P1[0]), front = (x: number) => (x < P1[0] ? P1[1] : P1[1] + (x - P1[0]) * slope);
  const T4: V2[] = [[3.2, -2.24], [8.1, -3.9], [8.5, -8.3], [27.6, -9]], T6: V2[] = [[3.3, 0.6], [10.5, -2], [11.1, -6.4], [27.7, -6.9]];
  const mid = T4.map((p, i) => [p[0] + (T6[i][0] - p[0]) * 0.5, p[1] + (T6[i][1] - p[1]) * 0.5] as V2);
  const tower: V2[] = [[27.05, -4], [28.1, -4.9], [28.1, -7.05], [27.6, -7.05]];
  const rear: V2[] = [[27.55, -10.35], [18.2, -10.35], [6.5, -9.8], [6, -5.5], [-1.6, -2.95]];
  const edge: V2[] = [[5.08, 1.55], [24.75, -1.2], [24.75, -4]];

  foot(k, ([[-2.9, 1.5], [5.1, 1.5], [22.6, -0.9], [27.1, -3.4], [28.2, -5], [28.1, -10.4], [6.5, -9.8], [6, -5.5], [-2.9, -2.9]] as V2[]).map((p) => M(...p)));
  // the shelves: a thin concrete edge, deep underneath
  const shelf = (pts: V2[], top: number, t = 0.34) => k.block('conc', pts.map((p) => M(...p)), top - t, top, CON, true, L(rgb(150, 147, 140), 1.2, 1.2));
  shelf([[-1.6, 1.55], ...edge, [27.05, -4], ...tower.slice(1), ...rear], FL[0], 0.4);
  shelf([[-1.6, 1.55], ...edge, [24.1, -4], [24, -9], [7, -9], [6, -5.5], [-1.6, -2.95]], FL[1]);
  shelf([[-1.6, 1.55], ...edge, [24.1, -4], [24.1, -7], ...tower.slice(2), ...rear], FL[2]);
  shelf([[3.2, 1.55], ...edge, [24.1, -4], [24.1, -7], mid[2], mid[1], mid[0]], FL[3]);
  shelf([[3.2, 1.55], ...edge, [24.1, -4], [24.1, -7], T6[2], T6[1], T6[0]], FL[4], 0.42);
  k.quad('conc', v([24.1, -7], FL[4]), v([24.1, -4], FL[4]), v([27.05, -4], FL[4]), v([28.1, -7], FL[4]), CON);

  for (let s = 0; s < 4; s++) {
    const y0 = FL[s], y1 = FL[s + 1] - (s === 3 ? 0.42 : 0.34), up = s > 1, x0 = up ? 3.9 : P0[0];
    for (const [a, b] of [[[x0, 0.71], P1], [P1, P2]] as [V2, V2][]) {
      const f = face(a, b), n = Math.max(1, Math.round(f.len / 2.4));
      if (f.len < 0.4) continue;
      f.glass(0, f.len, y0, y1, -0.06, { nu: n, nv: 1, col: rgb(110, 122, 128), line: 0.05, use: 0 });
      k.detail(() => {
        for (let i = 0; i <= n; i++) { const u = Math.min(f.len - 0.03, Math.max(0.03, (i * f.len) / n)); f.box('metal', u - 0.03, u + 0.03, y0, y1, -0.08, 0.02, FR); }
        for (const y of [y0 + 0.03, y1 - 0.03]) f.box('metal', 0, f.len, y - 0.03, y + 0.03, -0.08, 0.02, FR);
      });
    }
    const e = face(P2, [24.1, -4]);
    e.glass(0, e.len, y0, y1, -0.05, { nu: 1, nv: 2, col: rgb(96, 108, 114), line: 0.05 });
    k.detail(() => e.frame({ u0: 0.2, u1: 1.5, y0, y1 }, 0, 0.06, 0.06, FR, { y: [y0 + 1.1] }));
    // the piers: a three-cornered pillar whose long side looks to the west
    for (let i = up ? 1 : 0; i < 10; i++) {
      const x = 1.93 + i * 2.4, w = (t: number, o = 0): V2 => [x + t, front(x + t) + o], a = w(-0.52), c = w(0.02, 0.7), b = w(0.76);
      wall(a, c, y0, y1);
      wall(c, b, y0, y1, BR2);
      k.detail(() => {
        const f = face(c, b);
        f.wash(0.1, f.len - 0.08, y0 + 0.04, y1 - 0.3, 0.012, rgb(150, 92, 40));
        const g = face(a, c);
        g.wash(0.08, g.len - 0.05, y0 + 0.04, y1 - 0.5, 0.012, rgb(110, 66, 28));
        const q = f.at(f.len * 0.55, y0 + 0.05, 0.12);
        k.box('metal', q[0], q[1], q[2], 0.05, 0.05, 0.05, 0, L(DARK));
      });
    }
    if (up) wall([3.2, s === 3 ? -0.4 : -0.8], [3.9, 0.71], y0, y1);
    else {
      const c: V2[] = [[-0.85, -0.55], [-1.4, 0.04], [-0.6, 1.4], [0.3, 0.71], [0.3, -0.55]];
      for (let i = 0; i + 1 < c.length; i++) wall(c[i], c[i + 1], y0, y1, i > 1 ? BR2 : BR);
    }
  }

  // the west end of the two lower floors: balconies in a brick frame
  for (const s of [0, 1]) {
    const y0 = FL[s], y1 = FL[s + 1] - 0.34, f = face([0.3, -3], [0.3, -0.5]);
    f.glass(0, f.len, y0, y1, 0, { nu: 2, nv: 1, col: rgb(100, 112, 118), line: 0.05 });
    const e = face([-1.5, -2.8], [-1.5, 0]);
    rail(k, e, [[0.1, y0, 0], [e.len, y0, 0]], 1.15, RAIL, 2, 0.13);
    wall([0.3, -3.6], [-1.6, -2.95], y0, y1, BR2);
  }
  // the brick back, its roof terrace and the leaning wall over it
  const back: V2[] = [[-1.6, -2.95], [6, -5.5], [6.5, -9.8], [18.2, -10.35], [27.55, -10.35]];
  const order = [...back].reverse();
  for (let i = 0; i + 1 < order.length; i++) {
    wall(order[i], order[i + 1], FL[0] - 0.42, FL[2] + 0.12);
    const f = face(order[i], order[i + 1]);
    rail(k, f, [[0.1, FL[2], -0.35], [f.len - 0.1, FL[2], -0.35]], 1.15, RAIL, 2, 0.14);
  }
  wall([27.55, -7], [27.55, -10.35], FL[0] - 0.42, FL[2] + 0.12);
  k.detail(() => {
    const f = face([6.5, -9.8], [6, -5.5]);
    for (const y of [FL[0] + 0.2, FL[1] + 0.2]) f.box('metal', 0.6, 2.2, y, y + 2.3, -0.05, 0.03, L(rgb(70, 72, 74), 0.2, 0.12));
  });
  for (let i = 0; i < 3; i++) tilt(v(T4[i + 1], FL[2]), v(T4[i], FL[2]), v(T6[i], FL[4]), v(T6[i + 1], FL[4]));
  k.tri('brick', v([27.6, -7], FL[2]), v(T4[3], FL[2]), v(T6[3], FL[4]), BR);
  // the glazed wedge at the west end of the two upper floors
  k.quad('glass', v(T4[0], FL[2]), v([3.2, -0.8], FL[2]), v([3.2, -0.1], FL[4] - 0.4), v([3.2, 0.4], FL[4] - 0.4), { col: rgb(120, 130, 130), aux: [0, 0, 0] });
  k.detail(() => {
    const a = face(T4[0], [3.2, -0.8]);
    a.frame({ u0: 0.4, u1: 1.35, y0: FL[2], y1: FL[2] + 2.2 }, 0.02, 0.07, 0.06, L(rgb(190, 190, 184)));
    for (const [p, q] of [[T4[1], T4[0]], [T4[2], T4[1]]] as [V2, V2][]) {
      const f = face(p, q);
      f.box('metal', f.len * 0.5 - 0.06, f.len * 0.5 + 0.06, FL[2] + 1.9, FL[2] + 2.1, -0.7, -0.5, L(DARK));
    }
    const r: V2[] = [[24.4, -2.2], [6.3, 0.2], [10.9, -2.3], [11.4, -6.2], [24.4, -6.8]];
    for (let i = 0; i + 1 < r.length; i++) { const f = face(r[i], r[i + 1]); rail(k, f, [[0, FL[4], 0], [f.len, FL[4], 0]], 1.2, RAIL, 2, 0.16); }
  });
  k.cap('stone', ([[11.6, -6], [11.2, -2.3], [23.9, -2.6], [23.9, -6.5]] as V2[]).map((p) => M(...p)), FL[4] + 0.12, L(rgb(120, 134, 78), 0, 0));

  // the stair tower: glass to the road, brick round the corner
  const t = face([24.1, -4], [27.05, -4]), H = FL[4] + 0.05;
  t.pane(0.05, t.len, FL[0], H - 0.35, 0, 0.42, 1.4);
  t.rect('conc', 0, t.len, 0, H, -2.9, L(rgb(206, 204, 198), 1.2, 1.2));
  for (const [q, r] of [[[24.1, -7], [24.1, -4]], [[27.6, -4], [27.6, -7]]] as [V2, V2][]) { const f = face(r, q); f.rect('conc', 0, f.len, FL[0], H, 0, L(rgb(190, 188, 182))); }
  for (let s = 0; s < 5; s++) {
    const y0 = s ? FL[s - 1] : 0, y1 = FL[s], m = (y0 + y1) / 2;
    k.detail(() => {
      flight(t, 0.7, 2.6, y0, m, -1.3, -0.2, 'conc', L(rgb(150, 160, 156)));
      flight(t, 2.6, 0.7, m, y1, -2.7, -1.5, 'conc', L(rgb(150, 160, 156)));
      if (s) for (const d of [-0.2]) t.wire('metal', [[0.7, y0 + 1, d], [2.6, m + 1, d]], 0.04, RAIL);
    });
    t.box('conc', 0, 0.75, y1 - 0.2, y1, -2.9, -0.06, CON);
    t.box('metal', 0, t.len, y1 - 0.12, y1 + 0.06, -0.06, 0.05, FR);
  }
  for (const u of [0.04, t.len / 2, t.len - 0.04]) t.box('metal', u - 0.035, u + 0.035, FL[0], H, -0.05, 0.05, FR);
  k.cap('conc', [M(24.1, -4), M(27.05, -4), ...tower.slice(1).map((p) => M(...p)), M(24.1, -7.05)], H, CON);
  for (let i = 0; i < 3; i++) wall(tower[i], tower[i + 1], 0, H);
  wall(tower[3], [24.1, -7.05], 0, 3.5), wall([27.6, -7.05], [27.6, -9], FL[2], FL[2] + 0.12);

  // the ground floor: offices behind glass over a low brick wall, the door at the lower end
  const g = face([9, 0.55], [21.2, -1.1]), w0 = 1.2, w1 = 3.5;
  wall([9, -9.8], [9, 0.55], 0, w1), wall([9, 0.55], [21.2, -1.1], 0, w0), wall([9, 0.7], [9.9, 0.58], 0, w1);
  wall([17.9, -10.2], [9, -9.8], 0, w1), wall([17.9, -6.9], [17.9, -10.2], 0, w1), wall([24.1, -6.95], [17.9, -6.9], 0, w1);
  fitOut(k, g, 1.1, g.len, w0, w1, -0.05, ['office'], 5, rgb(196, 192, 182));
  k.detail(() => {
    g.frame({ u0: 1, u1: g.len, y0: w0, y1: w1 }, 0, 0.05, 0.08, FR, { u: Array.from({ length: 9 }, (_, i) => 2.1 + i * 1.12) });
    const e = face([22.4, -1.26], [22.4, -3.6]), c = face([21.2, -1.1], [22.4, -1.26]);
    c.glass(0, c.len, 0, w1, 0, { nu: 1, nv: 1, col: rgb(96, 108, 110), line: 0.03, use: 2 });
    e.glass(0, e.len, 0, w1, 0, { nu: 1, nv: 1, col: rgb(96, 108, 110), line: 0, use: 2 });
    e.frame({ u0: 0.2, u1: 2.1, y0: 0, y1: 2.3 }, 0.02, 0.06, 0.06, FR, { u: [1.15] });
    e.box('metal', 1.02, 1.06, 0.7, 1.7, 0.05, 0.09, L(rgb(190, 190, 188)));
    const n = face([20.6, -0.98], [21.8, -1.14]);
    n.box('metal', 0.1, 0.55, 1.7, 2.15, 0.1, 0.13, L(rgb(40, 40, 42)));
    n.letters('itaewon_n6', 0.325, 1.82, 0.2, { col: rgb(200, 200, 194), d: 0.14, day: 0.1, night: 0.6 });
    const r = face([24.2, -2.5], [27, -3.4]);
    rail(k, r, [[0, 0, 0], [r.len, 0, 0]], 1.1, RAIL, 2, 0.13);
  });
  // the lift's brick core in the entrance
  wall([21.2, -3.9], [23.2, -3.9], 0, w1, BR2), wall([23.2, -3.9], [23.2, -6.9], 0, w1, BR2);
  k.detail(() => face([21.2, -3.9], [23.2, -3.9]).box('metal', 0.6, 1.5, 0, 2.15, 0, 0.03, L(rgb(120, 122, 124), 0.45, 0)));
  // the car floor on the west: two pillars, the low wall of the cellar stair
  for (const [x, d] of [[0, 0], [0, -3]]) { const b = face([x - 0.35, d - 0.6], [x - 0.35, d + 0.6]); b.box('brick', 0, b.len, 0, w1, -0.7, 0, BR, true); }
  const s = face([0.4, 0.5], [2.9, 0.5]);
  s.box('brick', 0, s.len, 0, 1.2, -0.25, 0, BR, true);
  k.detail(() => {
    s.box('metal', 0.3, 0.42, 0.75, 0.87, 0, 0.12, L(rgb(150, 44, 36)));
    for (const [x, d] of [[2, -1.5], [6, -1], [6, -4], [23, -2.6], [20, -8.7], [24.5, -8.7]]) { const q = M(x, d); k.box('lamp', q[0], 3.47, q[1], 0.14, 0.03, 0.14, 0, { col: rgb(255, 238, 212) }, true); }
    // a low planter at the west corner
    const p = face([-2.9, -2.8], [-2.9, 0.9]);
    p.box('brick', 0, p.len, 0, 0.75, -1, 0, BR, true);
    for (let i = 0; i < 6; i++) { const c = p.at(0.3 + i * 0.6, 0, -0.5); k.shrub(c[0], 0.75, c[2], 0.42, i * 7 + 3); }
  });
}
