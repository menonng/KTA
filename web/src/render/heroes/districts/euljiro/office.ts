// 삼일대로 363: the employment office on the avenue. Its tower was measured with cross.ts; the lower ten storeys, the way in and what
// stands before them read on street photographs of 2023 and 2025 (docs/districts/euljiro.md).
import { ball, room } from '../../indoors';
import { Face, rgb, type Hole, type Kit, type RGB, type V2, type V3 } from '../../kit';
import { camera, drain, inside, meters, roofUnit } from '../ydp/fittings';
import { landOf } from './land';
import { along, arc, column, cone, curtain, DARK, foyer, G, glassPlate, L, maple, put, quiet, roofGear, STEEL, sunk } from './parts';

/** The beds of green before it. */
export const BEDS: V2[][] = [[[5449.75, -1091.6], [5449.7, -1106.8], [5452.5, -1106.8], [5453.1, -1106], [5453.1, -1092.6], [5452.4, -1091.6]], [[5449.7, -1107.6], [5449.4, -1118.4], [5444.1, -1124.3], [5446.6, -1127.6], [5453.1, -1120.6], [5453.1, -1107.6]]];

/**
 * 삼일대로 363: a tall office tower of pale panels made of two slabs slipped along each other, a round shaft of green glass in the
 * joint at each end. Ribbons of windows run round the slanting corners; the lower ten storeys are broader (40 m), with small
 * single windows at their corners; the ground floor stands back under them behind stout dark columns.
 */
export function officeTower(k: Kit) {
  const H = landOf('office'), P0 = 0.45, LOWWIN: V2[] = [[2, 9], [11, 21]];
  const wall = L(rgb(129, 132, 131), 1.3, 0.855), cap = L(rgb(138, 139, 135), 1.7, 0), GL = rgb(66, 84, 98), GREEN = rgb(32, 58, 56), FH = 3.42, SLAB = 6.5, STEP = 40, TOP = 109, base = SLAB + 1.55;
  const floors = (y0: number, y1: number) => Array.from({ length: 26 }, (_, i) => base + i * FH).filter((y) => y >= y0 - 0.2 && y + 2 < y1);
  const ribbon = (f: Face, y0: number, y1: number, kind: 'round' | 'long' | 'edge' | 'low' | 'pair') => {
    const h: Hole[] = [];
    for (const y of floors(y0, y1)) {
      const a = y + 0.55, b = y + 2.25;
      if (kind === 'round') h.push({ u0: 0.35, u1: f.len - 0.12, y0: a, y1: b });
      else if (kind === 'edge') h.push({ u0: 0.5, u1: 1.9, y0: a, y1: b });
      else if (kind === 'pair') h.push({ u0: f.len / 2 - 0.9, u1: f.len / 2 - 0.06, y0: a, y1: b }, { u0: f.len / 2 + 0.06, u1: f.len / 2 + 0.9, y0: a, y1: b });
      else if (kind === 'low' && y > 24) h.push({ u0: 0.3, u1: f.len / 2 - 0.25, y0: a, y1: b }, { u0: f.len / 2 + 0.25, u1: f.len - 0.3, y0: a, y1: b });
      else if (kind === 'low') for (const u of [0.18, 0.5, 0.82]) h.push({ u0: f.len * u - (u === 0.5 ? 1 : 0.55), u1: f.len * u + (u === 0.5 ? 1 : 0.55), y0: a - 0.1, y1: b });
      else {
        const n = Math.max(1, Math.round(f.len / 6.2)), w = f.len / n;
        for (let i = 0; i < n; i++) h.push({ u0: i * w + 0.3, u1: (i + 1) * w - 0.3, y0: a, y1: b });
      }
    }
    return h;
  };
  const W = (f: Face, y0: number, y1: number, kind: Parameters<typeof ribbon>[3] | null, crown = false) => {
    const h = kind ? ribbon(f, y0, crown ? 99 : y1, kind) : [];
    if (crown) {
      // the plant floors: tall dark openings side by side
      const n = Math.max(2, Math.round((f.len - 0.6) / 1.25)), w = (f.len - 0.6) / n;
      for (let i = 0; i < n; i++) h.push({ u0: 0.3 + i * w + 0.12, u1: 0.3 + (i + 1) * w - 0.12, y0: 99.6, y1: 104.4 });
    }
    sunk(k, f, 'stone', y0, y1, h, wall, { col: GL, pw: 1.25, deep: 0.16, frame: null, flat: 37 });
  };
  // the two slabs, east and west of the shafts; `S` the end to 을지로 and `N` the one to 청계천 are the same turned round
  const up: V2[] = [[5441.3, -1069.4], [5443.4, -1070.3], [5448, -1075.8], [5447.7, -1117.5], [5443.1, -1122.4], [5434.3, -1122.4], [5433.2, -1119.6], [5431, -1119.6], [5430.9, -1118.15], [5428.3, -1118.2], [5422.75, -1112.25], [5423.3, -1068.75], [5428.9, -1063.15], [5438.2, -1063.5], [5438.3, -1066], [5440, -1068]];
  const F = (j: number, i: number) => new Face(k, up[i], up[j]);
  W(F(1, 0), STEP, TOP - 4, 'pair', false);
  W(F(2, 1), STEP, TOP - 4, 'round', true);
  W(F(3, 2), STEP, TOP - 4, 'long', true);
  W(F(4, 3), STEP, TOP - 4, 'round', true);
  W(F(5, 4), 0, TOP, null);
  W(F(9, 8), 0, TOP, null);
  W(F(10, 9), 0, TOP, 'round', false);
  W(F(11, 10), STEP, TOP, 'long', true);
  W(F(12, 11), 0, TOP, 'edge', true);
  W(F(13, 12), 0, TOP, null);
  for (const [i, j] of [[14, 13], [0, 15], [6, 5], [8, 7]] as const) F(i, j).rect('stone', 0, F(i, j).len, 0, i === 0 ? TOP - 4 : TOP, 0, wall);
  k.roof('stone', [up[0], up[1], up[2], up[3], up[4], [5434.3, -1122.4], [5434.3, -1069.4]], TOP - 4, 1.4, 0.5, cap);
  k.roof('stone', [up[5], up[6], up[7], up[8], up[9], up[10], up[11], up[12], up[13], up[14], up[15], [5438.2, -1069.4], [5434.3, -1069.4]], TOP, 1.4, 0.5, cap);
  new Face(k, [5434.3, -1069.4], [5434.3, -1122.4]).rect('stone', 0, 53, TOP - 4, TOP, 0, wall);
  k.box('stone', 5430, TOP - 1.4, -1092, 3.4, 5.2, 9, 0, wall);
  k.detail(() => {
    for (let i = 0; i < 6; i++) k.box('metal', 5440.5, TOP - 5.4, -1112 + i * 6.4, 2.2, 2.6, 2.4, 0, L(rgb(176, 178, 176), 0.2, 0)), column(k, [5440.5, -1112 + i * 6.4], 1.5, TOP - 2.8, TOP - 2.4, L(DARK));
    for (const [x, z] of [up[12], up[13], up[2]]) k.tube('metal', x, z, 0.05, TOP - 0.2, TOP + 2.2, L(STEEL), 6);
  });
  // the shafts of green glass: a white ring at every quarter of a storey
  for (const [c, a0] of [[[5439.75, -1066.9], 0.15], [[5432.7, -1120.6], 0.15 + Math.PI]] as [V2, number][]) {
    const p = arc(c, 1.5, a0 + 2.75, a0 - 1.25, 13);
    for (const g of along(k, p)) g.glass(0, g.len, 0.5, TOP - 1, 0, { nu: 1, nv: Math.round((TOP - 1.5) / 0.855), col: GREEN, line: 0.0118, dark: false, use: 0 });
    k.cap('stone', arc(c, 1.62, 0, Math.PI * 1.98, 16), TOP - 0.6, cap);
    for (const g of along(k, arc(c, 1.6, a0 + 2.75, a0 - 1.25, 13))) g.rect('stone', 0, g.len, TOP - 1, TOP - 0.6, 0, cap), g.rect('stone', 0, g.len, 0, 0.5, 0, cap);
    k.detail(() => {
      for (const g of along(k, p)) for (let y = 0.5 + 0.855; y < TOP - 1; y += 0.855) g.rect('metal', 0, g.len, y - 0.05, y + 0.05, 0.05, L(rgb(176, 182, 178)));
    });
  }
  // the broader foot to the east: windows each in a pale frame, a tall sheet of glass with a round head in the avenue's front, over
  // the steps of the way in; north of them the wall comes down to the ground
  const e: V2[] = [[5441.55, -1069.2], [5444, -1069.15], [5449.7, -1075], [5449.35, -1118.3], [5443.8, -1124.05], [5434.35, -1124.1]], E = along(k, e);
  const U0 = 17, U1 = 31, UM = 24, AR = 5.7, SPRING = 18.6, HEADY = 24.6, pal = L(rgb(140, 143, 142)), front = E[2];
  const windows = (f: Face, y0: number, h: Hole[]) => {
    f.wall('stone', 0, f.len, y0, STEP, h, wall);
    for (const q of h) {
      if (q.y0 === 0 || q.y1 === HEADY) continue;
      const n = Math.max(1, Math.round((q.u1 - q.u0) / 1.32)), w = (q.u1 - q.u0) / n;
      f.glass(q.u0, q.u1, q.y0, q.y1, -0.16, { nu: n, nv: 1, col: GL, line: 0.02, dark: false });
      k.detail(() => { f.reveal('stone', q, 0.16, pal); for (let i = 1; i < n; i++) f.box('metal', q.u0 + i * w - 0.09, q.u0 + i * w + 0.09, q.y0, q.y1, -0.16, 0.015, pal); f.frame(q, -0.16, 0.055, 0.1, L(rgb(118, 122, 122))); if ((n + Math.round(q.y0)) % 3 === 0) f.box('metal', q.u0 + w * 0.5 - 0.3, q.u0 + w * 0.5 + 0.3, q.y0 + 0.08, q.y0 + 0.5, -0.15, 0.06, L(rgb(60, 72, 80))); });
    }
  };
  const rowsOf = (spans: (i: number) => V2[]) => floors(SLAB, STEP).flatMap((y, i) => spans(i).map(([a, b]) => ({ u0: a, u1: b, y0: y + 0.55, y1: y + 2.25 })));
  windows(E[0], SLAB, rowsOf(() => [[0.35, E[0].len - 0.35]])), windows(E[1], SLAB, rowsOf((i) => (i > 4 ? [[0.5, E[1].len - 0.5]] : [[0.8, 2.5], [3.6, 7.4]])));
  windows(front, 0, [{ u0: 0, u1: U1, y0: 0, y1: SLAB }, { u0: U0, u1: U1, y0: SLAB, y1: HEADY }, ...rowsOf((i) => (i < 5 ? [[0.5, U0 - 0.45], [U1 + 0.5, U1 + 3.15]] : [[0.5, 15], [15.5, 30], [30.5, front.len - 8.6]]))]);
  windows(E[3], 0, rowsOf((i) => (i < 5 ? [[0.7, 5.6]] : i < 7 ? [[2, 7.2]] : []))), windows(E[4], 0, []);
  { // the round head: what is left of the wall over it, its glass, posts and the spokes of the fan
    const arcPt = (t: number): V2 => [UM - Math.cos(t * Math.PI) * AR, SPRING + Math.sin(t * Math.PI) * AR], N = 18, P = (p: V2, d = 0) => front.at(p[0], p[1], d);
    for (const [a, b] of [[U0, UM - AR], [UM + AR, U1]]) front.rect('stone', a, b, SPRING, HEADY, 0, wall);
    for (let i = 0; i < N; i++) {
      const a = arcPt(i / N), b = arcPt((i + 1) / N);
      k.quad('stone', P(a), P(b), P([b[0], HEADY]), P([a[0], HEADY]), wall, [a, b, [b[0], HEADY], [a[0], HEADY]]);
      k.detail(() => k.bar('metal', P(a, -0.02), P(b, -0.02), 0.16, 0.2, L(rgb(168, 172, 172)), [front.n[0], 0, front.n[1]]));
    }
    glassPlate(k, front, [[U0, SLAB], [U1, SLAB], [U1, SPRING], ...Array.from({ length: N + 1 }, (_, i) => arcPt(1 - i / N)), [U0, SPRING]], -0.18, 3.5, 1.71, rgb(46, 74, 96), { line: 0.05, y0: SLAB - 0.05 });
    front.box('metal', UM - 0.13, UM + 0.13, SLAB, SPRING + AR, -0.18, 0.04, L(rgb(178, 182, 182)));
    for (const [a, b] of [[U0, U0 + 0.14], [U1 - 0.14, U1]]) front.box('metal', a, b, SLAB, SPRING, -0.18, 0.03, L(rgb(168, 172, 172)));
    for (const [a, b] of [[U0, UM - AR], [UM + AR, U1]]) front.box('metal', a, b, SPRING - 0.14, SPRING, -0.18, 0.03, L(rgb(168, 172, 172)));
    k.detail(() => {
      const bar = L(rgb(52, 56, 58));
      for (let y = SLAB + 1.66; y < SPRING + 0.2; y += 1.71) front.box('metal', U0, U1, y - 0.05, y + 0.05, -0.18, -0.08, bar);
      for (const s of [-1, 1]) front.box('metal', UM + s * 3.5 - 0.05, UM + s * 3.5 + 0.05, SLAB, SPRING, -0.18, -0.08, bar);
      const In = (t: number): V2 => [UM - Math.cos(t * Math.PI) * 3.5, SPRING + Math.sin(t * Math.PI) * 3.5];
      for (let i = 0; i < 12; i++) k.bar('metal', P(In(i / 12), -0.13), P(In((i + 1) / 12), -0.13), 0.1, 0.1, bar, [front.n[0], 0, front.n[1]]);
      for (const t of [0.12, 0.3, 0.42, 0.58, 0.7, 0.88]) k.bar('metal', P(t > 0.25 && t < 0.35 || t > 0.65 && t < 0.75 ? [UM, SPRING] : In(t), -0.13), P(arcPt(t), -0.13), 0.1, 0.1, bar, [front.n[0], 0, front.n[1]]);
      for (const [u, y] of [[19, 10.9], [28.4, 14.3], [21.6, 16]]) front.box('metal', u, u + 1, y, y + 1.2, -0.17, 0.12, L(rgb(70, 84, 94))); // (panes tipped open)
      for (let y = SLAB + 2; y < SPRING; y += 3.42) for (const u of [18.5, 22, 25.4, 29]) front.box('face', u, u + 1.3, y + 0.9, y + 0.96, -0.175, -0.172, G(rgb(226, 232, 226), 0.05, 0.9));
    });
  }
  for (const [i, a, b] of [[0, 0, E[0].len], [1, 0, E[1].len], [2, 0, U1]] as const) { E[i].box('stone', a, b, SLAB - 0.35, SLAB + 0.25, -0.4, 0.22, cap); if (i) E[i].box('face', i === 1 ? 5.4 : 0, b, SLAB + 0.3, SLAB + 0.52, 0.2, 0.34, G(rgb(190, 194, 196), 0.06, 0.8)); }
  k.cap('stone', [...e, [5434.35, -1080]], STEP, L(rgb(150, 148, 142), 1, 1));
  const por: V2[] = [e[0], e[1], e[2], front.xz(U1), [5434.35, -1106], [5434.35, -1069.3]];
  k.cap('metal', por, SLAB - 0.33, L(rgb(112, 110, 105), 1.2, 1.2), true), k.cap('stone', por, P0, L(rgb(104, 103, 100), 0.9, 0.9));
  // ---- the way in, up three steps: the hall behind black round columns, its doors, a banner over them, printed panels to the right
  const dk = { bay: 1.85, col: rgb(50, 52, 54), dark: 0.06, mirror: 0.9 };
  const gIn = [new Face(k, [5438.4, -1072.6], [5441.5, -1072.6]), new Face(k, [5441.5, -1072.6], [5445.2, -1076.4]), new Face(k, [5445.2, -1076.4], [5445.1, -1091.2])], HH = SLAB - 0.4, TH = HH - P0;
  foyer(k, gIn[2], 0.05, gIn[2].len - 0.05, HH, 0, 8, { floor: rgb(140, 138, 132), wall: rgb(164, 160, 150), ceil: rgb(196, 194, 188), panel: rgb(146, 140, 128), desk: rgb(70, 84, 104), seat: rgb(72, 92, 124), name: 'labour', crowd: 0.7 }, 21);
  for (const [i, g] of gIn.entries()) { curtain(k, g, 0, g.len, HH, 0, { ...dk, gates: i === 2 ? [3.2, 6] : i === 1 ? [2.6] : [] }); g.box('metal', 0, g.len, 0, P0 + 0.02, -0.06, 0.1, L(rgb(70, 70, 68))); }
  for (const g of [gIn[0], gIn[1]]) g.rect('conc', 0, g.len, 0, HH, -2.5, L(rgb(92, 90, 84)));
  gIn[2].box('metal', 0.6, 7.6, 3.55, 4.5, 0.1, 0.16, L(rgb(166, 168, 166))), k.detail(() => put(gIn[2], 'jobs', 4.1, 3.8, 0.42, { d: 0.17, t: 0, col: rgb(52, 56, 62), day: 0.05, night: 0.2 }));
  const panelOf = (g: Face, a: number, b: number, id: string) => {
    g.box('metal', a, b, P0 + 0.05, 4.9, 0.06, 0.2, L(rgb(160, 164, 168)));
    k.detail(() => {
      const c = a + 0.28 * (b - a);
      for (const [x, y, r, q] of [[-0.55, 1.5, 0.95, rgb(132, 98, 66)], [0.55, 1.5, 0.95, rgb(84, 104, 120)], [0, 2.5, 0.95, rgb(140, 126, 88)]] as [number, number, number, RGB][]) for (let i = 0; i < 18; i++) { const t = (i * Math.PI) / 9, s = ((i + 1) * Math.PI) / 9, p = (w: number, m: number): V2 => [c + x + Math.cos(w) * m, P0 + y + Math.sin(w) * m]; g.plate('metal', [p(t, r), p(s, r), p(s, r - 0.3), p(t, r - 0.3)], 0.2, 0.206 + x * 0.002, L(q)); }
      put(g, id, a + 0.72 * (b - a), P0 + 2.3, 0.42, { d: 0.2, t: 0.01, col: rgb(46, 66, 104), day: 0.05, night: 0.15 }), put(g, 'labour', a + 0.72 * (b - a), P0 + 1.6, 0.3, { d: 0.214, t: 0, col: rgb(96, 100, 106), day: 0.05, night: 0.15 });
    });
  };
  panelOf(gIn[2], 8.4, 14.7, 'slogan');
  { const g = new Face(k, [5445.1, -1091.3], [5449.4, -1091.3]); g.rect('conc', 0, g.len, 0, HH + 0.1, 0, L(rgb(120, 118, 112))), g.box('metal', 0.25, g.len - 0.2, P0 + 0.05, 4.9, 0.02, 0.14, L(rgb(160, 164, 168))), k.detail(() => put(g, 'labour', g.len / 2, P0 + 2.4, 0.46, { d: 0.15, t: 0.01, col: rgb(46, 66, 104), day: 0.05, night: 0.15 })); }
  for (const p of [[5447.9, -1077.6], [5447.9, -1084], [5447.9, -1089.6], [5444.2, -1072.3]] as V2[]) { column(k, p, 0.58, P0, SLAB, L(rgb(34, 33, 33), 0.9, 1.3)); k.tube('metal', p[0], p[1], 0.66, P0, P0 + 0.14, L(rgb(70, 70, 68)), 16); }
  k.detail(() => {
    for (const [d, n] of [[-1.5, 6], [-3.4, 5]]) for (let i = 0; i < n; i++) { const p = front.xz(1.8 + i * 2.7, d); k.box('lamp', p[0], SLAB - 0.36, p[1], 0.14, 0.03, 0.14, 0, L(rgb(238, 240, 232)), true); }
    for (const u of [5, 12]) front.box('metal', u, u + 1.4, SLAB - 0.37, SLAB - 0.33, -3, -2.2, L(rgb(70, 72, 72), 0, 0.12)); // (vents)
    front.box('conc', 0.6, U0 - 0.9, P0, P0 + 0.012, -0.75, -0.45, L(rgb(146, 112, 48), 0.3, 0.3));
  });
  for (let i = 0; i < 3; i++) front.box('stone', 1.2, U0 - 0.6, -0.4, P0 - (i * P0) / 3 - (i ? 0 : 0.002), i * 0.42 - 0.02, (i + 1) * 0.42, L(rgb(116 - i * 4, 115 - i * 4, 110 - i * 4), 1.5, 0));
  front.rect('stone', 0, 1.2, -0.4, P0, 0.02, L(rgb(110, 108, 104), 1.2, 0)), E[1].rect('stone', 0, E[1].len, -0.3, P0, 0.02, L(rgb(110, 108, 104), 1.2, 0)), E[0].rect('stone', 0, E[0].len, -0.3, P0, 0.02, L(rgb(110, 108, 104), 1.2, 0));
  // the ramp to the corner, a wall and rails to either side
  { const g = E[1], R0 = 3.1, R1 = 4.9, D = 5.2, y = H(...g.xz(4, D)), rail = L(rgb(150, 154, 156));
    k.quad('conc', g.at(R0, y + 0.02, D), g.at(R1, y + 0.02, D), g.at(R1, P0 + 0.01, 0), g.at(R0, P0 + 0.01, 0), L(rgb(122, 121, 116), 0, 0.6));
    for (const [a, b] of [[R0 - 0.18, R0], [R1, R1 + 0.18]]) {
      for (let i = 0; i < 4; i++) { const d0 = (i * D) / 4, d1 = ((i + 1) * D) / 4; g.box('stone', a, b, -0.4, P0 + 0.2 - ((P0 - y) * i) / 4, d0, d1, L(rgb(120, 119, 114), 0, 0)); }
      k.detail(() => { const u = (a + b) / 2, h = (d: number) => P0 - ((P0 - y) * d) / D; for (const q of [0.62, 0.92]) g.wire('metal', [[u, h(0) + q + 0.12, 0.05], [u, h(D) + q + 0.12, D - 0.1], [u, h(D) + q - 0.12, D + 0.16], [u, h(D) + q - 0.24, D - 0.02]], 0.045, rail); for (let i = 0; i <= 4; i++) { const d = 0.1 + (i * (D - 0.3)) / 4; k.bar('metal', g.at(u, h(d) + 0.1, d), g.at(u, h(d) + 1.02, d), 0.045, 0.045, rail); } });
    } }
  // the counters of the job centre: a long window under the sheet of glass, polished brown stone below and above it
  { const g = front.part(U0 + 0.1, U1, -0.25), brown = L(rgb(56, 45, 36), 1.4, 0), q = inside(k, g, P0, 0, 31), D = 7;
    g.rect('stone', 0, g.len, -0.5, 1.45, 0.05, brown), g.rect('stone', 0, g.len, 4.9, SLAB - 0.3, 0.05, brown), g.box('stone', 0, g.len, 1.4, 1.5, -0.1, 0.16, L(rgb(84, 62, 48))), g.box('stone', 0, 0.45, 0, SLAB - 0.3, -0.1, 0.06, brown);
    room(k, g, 0, g.len, P0, 4.95, -0.05, D, { floor: rgb(134, 134, 130), wall: rgb(176, 172, 160), ceil: rgb(206, 206, 200), lamps: 'none' }), g.pane(0.45, g.len, 1.5, 4.9, 0, 0.1, 1.1);
    k.detail(() => {
      for (let i = 0; i <= 5; i++) { const u = 0.45 + (i * (g.len - 0.45)) / 5; g.box('metal', u - 0.03, u + 0.03, 1.5, 4.9, -0.04, 0.05, L(rgb(46, 46, 46))); }
      for (const v of [1.2, 3, 4.8, 6.4]) q.box(0.8, g.len - 0.6, TH - 1, TH - 0.95, v, v + 0.2, rgb(250, 250, 240), 2.2);
      for (let i = 0; i < 7; i++) {
        const u = 1.4 + i * 1.85;
        q.box(u - 0.85, u + 0.85, 0.72, 0.78, 3.6, 4.5, rgb(190, 180, 160)), q.box(u - 0.85, u + 0.85, 0, 0.72, 3.9, 4, rgb(92, 116, 140)), q.box(u + 0.86, u + 0.9, 0, 1.5, 3.5, 4.6, rgb(168, 184, 190), 0.08), q.box(u - 0.1, u + 0.45, 0.94, 1.28, 4.3, 4.33, DARK), q.box(u - 0.35, u + 0.35, 2.25, 2.55, 3.7, 3.76, DARK), q.box(u - 0.25, u + 0.25, 2.32, 2.48, 3.69, 3.7, rgb(206, 96, 60), 1.6);
        q.box(u - 0.24, u + 0.24, 0.4, 0.46, 2.7, 3.1, rgb(70, 86, 108)), q.box(u - 0.24, u + 0.24, 0.5, 0.86, 2.66, 2.7, rgb(70, 86, 108));
        if (i % 2 === 0) q.who(u, 5, true, 0); if (i === 1 || i === 4) q.who(u, 2.9, true, 3.14);
      }
      for (let i = 0; i < 9; i++) q.box(0.9 + i * 0.62, 1.4 + i * 0.62, 0.4, 0.46, 1.1, 1.55, rgb(80, 96, 116)), q.box(0.9 + i * 0.62, 1.4 + i * 0.62, 0.46, 0.86, 1.05, 1.1, rgb(80, 96, 116));
      q.who(2.4, 1.3, true, 3.14), q.who(9.4, 1.4, false, 2.6), q.box(9.9, 10.4, 0, 1.3, 1.6, 1.9, rgb(150, 156, 160)), q.box(9.96, 10.34, 0.9, 1.26, 1.58, 1.6, rgb(96, 142, 176), 1);
      q.box(0.3, g.len - 0.3, 2.4, 3.2, D - 0.14, D - 0.06, rgb(54, 84, 122), 0.3);
      // a navy poster on the stone, papers stuck to the glass
      g.box('metal', 0.1, 3.2, 1.75, 4.7, 0.07, 0.1, L(rgb(34, 42, 66))), put(g, 'jobs', 1.65, 3.7, 0.38, { d: 0.115, t: 0, col: rgb(206, 178, 84), day: 0.1, night: 0.2 }), put(g, 'slogan', 1.65, 3, 0.24, { d: 0.115, t: 0, day: 0.1, night: 0.2 });
      for (const u of [5.3, 7.1, 11.4]) g.rect('face', u, u + 0.3, 1.62, 2.02, 0.01, G(rgb(190, 190, 182), 0.03, 0.1));
    }); }
  for (const [g, u, y] of [[front, 2, SLAB - 0.8], [front, 34.4, 4.6], [E[3], 6, 5]] as [Face, number, number][]) camera(g, u, y, y > 5.5 ? -0.3 : 0.02);
  drain(E[3], 0.5, -0.4, 8, 0, rgb(150, 152, 148)), meters(E[4], 3, 1, 2);

  // ---- outside, on the land. Beds in kerbs of stone along the avenue: clipped azaleas, a hedge by the wall, small maples; a low wall with plaques
  const kerb = L(rgb(122, 121, 116), 1.6, 0), soil = L(rgb(46, 42, 32)), bed = (r: V2[], h: number) => {
    const t = Math.max(...r.map((p) => H(...p))) + h;
    for (const g of k.faces(r)) { g.rect('stone', 0, g.len, t - h - 0.7, t - 0.14, 0, kerb), k.quad('stone', g.at(0, t - 0.14, 0), g.at(g.len, t - 0.14, 0), g.at(g.len, t, -0.14), g.at(0, t, -0.14), kerb), g.rect('stone', 0, g.len, t - 0.3, t, -0.36, kerb); }
    const o = k.faces(r).map((g) => g.xz(0, 0)); k.cap('stone', o, t - 0.002, kerb), k.cap('conc', [0, 1, 2, 3, 4, 5].slice(0, r.length).map((i) => { const c: V2 = [r.reduce((s, p) => s + p[0], 0) / r.length, r.reduce((s, p) => s + p[1], 0) / r.length], p = r[i]; return [c[0] + (p[0] - c[0]) * 0.93, c[1] + (p[1] - c[1]) * 0.93] as V2; }), t + 0.01, soil);
    return t;
  };
  const A = bed(BEDS[0], 0.42), B = bed(BEDS[1], 0.45);
  k.detail(() => {
    for (let i = 0; i < 15; i++) for (const d of [0.9, 2.1]) k.shrub(5449.6 + d + (i % 2) * 0.1, A - 0.12, -1092.2 - i * 0.95, 0.66, 2000 + i * 2 + Math.round(d));
    for (let i = 0; i < 12; i++) { const t = i / 11, x = t < 0.68 ? 5450.3 : 5450.3 - ((t - 0.68) / 0.32) * 4.9, z = -1108.6 - t * 15.6; k.shrub(x, B, z, 0.95, 2100 + i); }
    for (let i = 0; i < 13; i++) { const t = i / 12, x = t < 0.7 ? 5452 : 5452 - ((t - 0.7) / 0.3) * 4.4, z = -1108.5 - t * 17.4; k.shrub(x, B - 0.1, z, 0.62, 2150 + i); }
    for (const [i, [x, z]] of ([[5451.1, -1110.4], [5451.2, -1114.6], [5450.9, -1118.8], [5448.6, -1123]] as V2[]).entries()) maple(k, x, B - 0.1, z, 3.5 + (i % 2) * 0.6, 60 + i, i === 3 ? rgb(96, 128, 60) : rgb(116, 84, 52));
    const w = new Face(k, [5452.55, -1113], [5452.55, -1119.4]); w.box('stone', 0, w.len, B - 0.1, B + 0.5, -0.16, 0.16, L(rgb(146, 144, 136), 1.6, 0), true);
    for (let i = 0; i < 6; i++) w.box('metal', 0.5 + i, 1.15 + i, B + 0.06, B + 0.38, 0.16, 0.175, L(rgb(108, 100, 78)));
  });
  // evergreens in black bowls: eight along the lane, three inside by the panels; posts; the stone with the office's name
  k.detail(() => {
    const pot = (x: number, y: number, z: number, h: number, s: number) => { const ring = (r: number, q: number): V3[] => Array.from({ length: 12 }, (_, i) => [x + Math.cos(i * 0.5236) * r, y + q, z + Math.sin(i * 0.5236) * r]), pr = [[0.24, 0], [0.5, 0.2], [0.62, 0.42]] as V2[]; for (let j = 0; j < 2; j++) { const a = ring(...pr[j]), b = ring(...pr[j + 1]); for (let i = 0; i < 12; i++) { const n = (i + 1) % 12; k.quad('conc', a[n], a[i], b[i], b[n], L(rgb(36, 36, 36))); } } k.cap('conc', ring(0.6, 0.38).map((p) => [p[0], p[2]] as V2), y + 0.38, soil), cone(k, x, y + 0.36, z, h, s); };
    for (let i = 0; i < 8; i++) { const x = 5440.9 + i * 1.28, z = -1062.1 - i * 0.28; pot(x, H(x, z), z, 1.5 + (i % 3) * 0.16, 2200 + i * 6); }
    for (const [x, z] of [[5447.2, -1080.8], [5447.3, -1086.8], [5446.6, -1089.8]]) pot(x, P0, z, 1.3, 2300 + Math.round(-z));
    for (let i = 0; i < 6; i++) { const x = 5440.2 + i * 2.1, z = -1060.9 - i * 0.3, y = H(x, z); k.tube('metal', x, z, 0.06, y - 0.1, y + 0.85, L(rgb(40, 41, 42)), 8), k.tube('metal', x, z, 0.065, y + 0.62, y + 0.72, L(rgb(168, 138, 56)), 8); }
    const p: V2 = [5443, -1066.6], y = H(...p); ball(k, 'conc', [p[0], y + 0.42, p[1]], 0.62, L(rgb(140, 136, 126)), 10, 0.9), ball(k, 'conc', [p[0] - 0.6, y + 0.36, p[1] - 0.2], 0.55, L(rgb(132, 128, 118)), 10, 0.8);
    { const g = new Face(k, [p[0] - 1, p[1] + 0.58], [p[0] + 0.9, p[1] + 0.58]); g.box('stone', 0.2, 1.7, y + 0.2, y + 0.75, -0.2, 0, L(rgb(150, 146, 136)), true), put(g, 'labour', 0.95, y + 0.4, 0.17, { d: 0, t: 0.01, col: rgb(60, 58, 54), day: 0, night: 0.05 }); }
    // gates of black and yellow slats folded up by the steps and at the north end
    for (const [x, z, a] of [[5452.1, -1076.6, 0], [5449.6, -1128.4, 0.5]] as const) { const g = new Face(k, [x - Math.cos(a), z + Math.sin(a)], [x + Math.cos(a), z - Math.sin(a)]), q = H(x, z); for (let i = 0; i < 9; i++) { const u = i * 0.24; g.box('metal', u, u + 0.07, q + 0.1, q + 1.35, -0.3, 0.3, L(rgb(34, 34, 35)), true), g.box('metal', u + 0.08, u + 0.16, q + 0.2, q + 1.25, -0.24, 0.24, L(rgb(128, 122, 84)), true), g.box('metal', u, u + 0.07, q, q + 0.1, -0.28, -0.2, L(rgb(120, 76, 44)), true), g.box('metal', u, u + 0.07, q, q + 0.1, 0.2, 0.28, L(rgb(120, 76, 44)), true); } }
  });
  // the office's own post by the pavement: white over blue
  { const g = new Face(k, [5455.2, -1115.8], [5455.2, -1116.7]), y = H(5455.2, -1116.2); for (const q of [g, new Face(k, g.b, g.a)]) { q.box('metal', 0, 0.9, y - 0.2, y + 4.6, -0.15, 0.14, L(rgb(176, 180, 182))), q.rect('face', 0, 0.9, y + 0.5, y + 1.7, 0.146, G(rgb(42, 70, 106), 0.1, 0.5)); k.detail(() => put(q, 'labour', 0.45, y + 4.05, 0.42, { down: 1.2, d: 0.145, t: 0.01, col: rgb(44, 66, 110), day: 0.02, night: 0.3 })); } }

  // the lower wing to the west
  const w: V2[] = [[5423.85, -1072.2], [5418.85, -1072.35], [5412.95, -1078.2], [5412.45, -1102.7], [5415.3, -1106], [5424.05, -1105.95]];
  const wing = along(k, [...w]).map((f) => new Face(k, f.b, f.a));
  for (const [i, g] of wing.entries()) {
    const h: Hole[] = i === 2 ? ribbon(g, 6, 34, 'long') : ribbon(g, 6, 34, i === 2 ? 'long' : i === 1 || i === 3 ? 'low' : 'pair');
    const n = Math.max(2, Math.round(g.len / 1.5));
    for (let q = 0; q < n; q++) h.push({ u0: (q + 0.18) * (g.len / n), u1: (q + 0.82) * (g.len / n), y0: 35.6, y1: 38.4 });
    g.wall('stone', 0, g.len, 0, 5.13, i === 2 ? LOWWIN.map(([a, c]) => ({ u0: a, u1: c, y0: 0, y1: 4.1 })) : [], wall);
    sunk(k, g, 'stone', 5.13, STEP, h, wall, { col: GL, pw: 1.25, deep: 0.16 });
    // (the canteen and the watchmen behind the wing's own windows, a door for goods; units and meters on its northern side)
    if (i === 2) { const b = g.part(0, g.len, -0.02); for (const [a, c] of LOWWIN) g.box('stone', a - 0.12, c + 0.12, 4.1, 4.3, 0, 0.5, cap); quiet(k, b, LOWWIN[0][0], LOWWIN[0][1], 4.1, ['desk'], 401), quiet(k, b, LOWWIN[1][0], LOWWIN[1][1], 4.1, ['eat'], 402); for (const [a, c] of LOWWIN) curtain(k, b, a, c, 4.1, 0, { bay: 1.5, bars: [3.2], col: rgb(70, 72, 74), dark: 0.03, mirror: 0.5, gates: [a + 2.4] }), g.reveal('stone', { u0: a, u1: c, y0: 0, y1: 4.1 }, 0.1, wall); }
    if (i === 1 || i === 3) k.detail(() => { g.box('metal', 1.2, 3.6, 0, 2.6, 0, 0.06, L(rgb(96, 102, 104), 0, 0.1)), g.box('metal', 1.1, 3.7, 2.6, 2.74, 0, 0.5, L(rgb(70, 74, 76))), g.box('metal', g.len - 1.5, g.len - 0.4, 2.4, 3.2, 0, 0.06, L(rgb(84, 88, 88), 0, 0.12)); }), drain(g, 0.5, 0, 6, 0, rgb(150, 152, 148));
    if (i === 4 || i === 0) meters(g, 2, 1.1, 4), k.detail(() => { for (let q = 0; q < 3; q++) roofUnit(g, 4.2 + q * 1.2, 0, 0.1); });
  }
  k.roof('stone', w, STEP, 1.1, 0.4, cap);
  F(11, 10).rect('stone', 0, F(11, 10).len, 0, STEP, 0, wall);
  // seven big letters down the wall to the crossing, the screen folded round its corner, the office's name over the columns
  roofGear(k, wing[2], STEP - 1.1, { units: [4, -3, 6], tank: [20, -4], vents: [[14, -3], [16, -4]], duct: [4, 12, -4.6] });
  roofGear(k, F(11, 10), TOP - 1.4, { units: [30, -3, 7], tank: [6, -4], house: [10, 15, -6, -2.4], vents: [[18, -3], [20, -3.4]], duct: [18, 28, -4.4] });
  const s = F(13, 12);
  put(s, 'labour', s.len * 0.42, 84.6, 3.05, { col: rgb(52, 48, 58), side: rgb(40, 38, 44), day: 0, night: 0.05, down: 1.42, d: 0.35, t: 0.3 });
  const c = F(12, 11);
  for (const [g, u0, u1, id] of [[c, c.len - 4.5, c.len, 'euljiro_led1'], [s, 0, 4.7, 'euljiro_led2']] as [Face, number, number, string][]) {
    const a = Math.min(u0, u1), b = Math.max(u0, u1);
    g.box('metal', a, b, 31.2, 39.2, 0, 0.55, L(rgb(40, 38, 40)), true);
    g.pic(id, a + 0.12, b - 0.12, 31.35, 39.05, 0.57, 0.5, 0, 'sign');
  }
  put(front, 'labour', 5.2, SLAB + 0.62, 0.78, { col: rgb(236, 238, 238), d: 0.3 }), put(front, 'jobs', 12.4, SLAB + 0.62, 0.66, { col: rgb(74, 110, 186), d: 0.3 });
  front.plate('face', Array.from({ length: 14 }, (_, i) => [1.9 + Math.cos(i * 0.4488) * 0.5, SLAB + 1.05 + Math.sin(i * 0.4488) * 0.5] as V2), 0.3, 0.38, G(rgb(60, 92, 142), 0.1, 0.9)), front.plate('face', Array.from({ length: 12 }, (_, i) => [1.98 + Math.cos(i * 0.5236) * 0.3, SLAB + 1.1 + Math.sin(i * 0.5236) * 0.3] as V2), 0.38, 0.4, G(rgb(206, 210, 212), 0.1, 0.9));
}
