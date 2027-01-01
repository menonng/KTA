// 을지로 87: the slab of silver glass by the crossing (docs/districts/euljiro.md). On seven 360° photographs of June 2025.
import { disc, I, room } from '../../indoors';
import { Face, rgb, rng, type Kit, type RGB, type V2, type V3 } from '../../kit';
import { camera, doors, inside, roofUnit } from '../ydp/fittings';
import { along, DARK, G, glassPlate, L, oblong, put, ringOf, roofGear } from './parts';

/**
 * Dark mirroring glass with a light rail at every storey (3.95 m); its foot is cut on a slant, high at the crossing and low at the far end, and
 * hangs over a smaller house of green glass and green stone. A slab of pale tiles with a strip of louvres at its north-west, taller than the
 * glass; an open frame of steel on the roof. Before it a hedge behind a white fence, a porter's box of the same green glass, black mushrooms
 * of sheet on round posts along the north side.
 */
export function silverSlab(k: Kit) {
  const W = 5427.4, E = 5453.2, S = -903.2, N = -957, B = 19.5, FH = 3.95, TOP = B + 22 * FH, glass = rgb(46, 55, 65), stone = L(rgb(134, 132, 132), 2.2, 1.1), rail = L(rgb(134, 137, 138)), R = rng(87);
  const [s, e, n, w] = oblong(k, W, E, S, N), core = 7.4, HI = 16.9, LO = 8.6, P = 1.32, under = L(rgb(70, 76, 78), 1.32, 1.32);
  /** The slanting foot of the glass at z. */
  const foot = (z: number) => LO + ((HI - LO) * (z - S)) / (N - S);
  for (const [f, u0, u1] of [[s, 0, s.len], [e, 0, e.len], [n, 0, n.len - core], [w, 7.2, w.len]] as [Face, number, number][]) {
    const nu = Math.round((u1 - u0) / P), pw = (u1 - u0) / nu, lowAt = (u: number) => (f === s ? LO : f === n ? HI : f === e ? foot(S - u) : foot(N + u));
    // storey by storey, each bay of six panes a shade of its own
    for (let j = 0; j < 22; j++) for (let i = 0; i < nu; i += 6) {
      const a = u0 + i * pw, b = u0 + Math.min(nu, i + 6) * pw, v = 0.92 + R() * 0.14;
      f.glass(a, b, B + j * FH, B + (j + 1) * FH, 0, { nu: Math.min(6, nu - i), nv: 1, col: [glass[0] * v, glass[1] * v, glass[2] * v], line: 0.011, use: 0 });
    }
    glassPlate(k, f, [[u0, lowAt(u0)], [u1, lowAt(u1)], [u1, B], [u0, B]], 0, pw, FH, glass, { line: 0.011, use: 0, y0: B });
    for (let i = -3; i <= 22; i++) {
      const y = B + i * FH;
      // (below the glass's level part only as far as the slant lets them)
      let a = u0 - (f === w ? 0 : 0.3), b = u1 + (f === n ? 0 : 0.3);
      if (y < HI) { if (f === s || f === n) { if (y < lowAt(0)) continue; } else if (f === e) b = Math.min(b, ((y - LO) / (HI - LO)) * e.len); else a = Math.max(a, (1 - (y - LO) / (HI - LO)) * w.len); }
      if (b - a > 0.5) f.box('metal', a, b, y - 0.085, y + 0.085, 0, 0.3, rail);
    }
    k.detail(() => {
      for (let i = 0; i < 22; i++) { const y = B + i * FH; f.rect('metal', u0, u1, y + 3.02, y + 3.05, 0.012, L(rgb(84, 92, 100))), f.rect('metal', u0, u1, y + 0.9, y + 0.915, 0.012, L(rgb(40, 46, 52))); }
      for (let i = 0; i <= nu; i++) f.box('metal', u0 + i * pw - 0.012, u0 + i * pw + 0.012, lowAt(u0 + i * pw), TOP, 0, 0.035, L(rgb(44, 50, 56)));
    });
    // its hem of pale sheet along the slant
    const q = [[u0, lowAt(u0)], [u1, lowAt(u1)]] as V2[];
    k.quad('metal', f.at(q[0][0], q[0][1] - 0.5, 0.05), f.at(q[1][0], q[1][1] - 0.5, 0.05), f.at(q[1][0], q[1][1], 0.05), f.at(q[0][0], q[0][1], 0.05), L(rgb(122, 126, 127), 1.32, 0));
  }
  // ---- the slab of tiles, its strip of louvres
  const c0 = n.len - core, H = TOP + 13.4;
  n.box('stone', c0, n.len, 0, H, -9, 1.1, stone, true), n.rect('metal', c0 + 2.6, n.len - 0.35, 18, H - 3.4, 1.12, L(rgb(84, 86, 92), 0, 0.24)), w.box('stone', 0, 7.2, 0, H, -5, 0.12, stone);
  k.detail(() => {
    for (let i = 0; i < 27; i++) n.rect('metal', c0 + 2.6, n.len - 0.35, 18 + i * FH, 18.35 + i * FH, 1.14, stone);
    for (let i = 0; i < 4; i++) n.box('metal', c0 + 2.6 + i * 1.47, c0 + 2.68 + i * 1.47, 18, H - 3.4, 1.12, 1.18, L(rgb(112, 114, 118)));
    for (const [a, b] of [[c0 + 0.9, c0 + 2.1], [c0 + 4, c0 + 5.2]]) n.box('metal', a, b, 0.02, 2.2, 1.1, 1.16, L(rgb(90, 96, 100))), n.box('metal', b - 0.18, b - 0.13, 1, 1.14, 1.16, 1.22, L(rgb(180, 182, 182)));
    n.box('metal', c0 + 2.3, c0 + 3.7, 3, 4.1, 1.1, 1.18, L(rgb(84, 88, 92), 0, 0.1));
  });
  // ---- the roof
  k.roof('metal', ringOf(W, E, S, N), TOP + 0.9, 0.9, 0.4, rail);
  for (const f of [e, n]) {
    const a = f === n ? 0 : 20, b = f === n ? c0 : f.len, m = Math.round((b - a) / 2.1);
    for (const y of [TOP + 4.1, TOP + 8]) f.box('metal', a, b, y, y + 0.32, -0.35, 0, rail, true);
    for (let i = 0; i <= m; i++) f.box('metal', a + ((b - a) * i) / m - 0.09, a + ((b - a) * i) / m + 0.09, TOP, TOP + 8, -0.3, -0.08, rail, true);
    k.detail(() => { for (let i = 0; i < m; i += 2) f.wire('metal', [[a + ((b - a) * i) / m, TOP + 0.9, -0.2], [a + ((b - a) * (i + 1)) / m, TOP + 4.1, -0.2]], 0.06, rail); });
  }
  const rf = e, deck = TOP;
  rf.box('metal', 10, 34, deck, deck + 5.5, -19.5, -7.5, L(rgb(140, 145, 148), 1.6, 0), true), rf.box('metal', 9.8, 34.2, deck + 5.5, deck + 5.68, -19.7, -7.3, L(rgb(120, 125, 128), 2, 2), true);
  k.detail(() => {
    for (let i = 0; i < 3; i++) { const p = rf.xz(15 + i * 7, -13.5); k.tube('metal', p[0], p[1], 1.9, deck + 5.68, deck + 6.5, L(rgb(150, 154, 156)), 18), k.tube('metal', p[0], p[1], 1.65, deck + 6.46, deck + 6.52, L(DARK), 18); }
    for (let i = 0; i < 4; i++) rf.rect('metal', 11 + i * 6, 15.5 + i * 6, deck + 0.8, deck + 3.6, -7.48, L(rgb(78, 84, 88), 0, 0.14));
  });
  roofGear(k, rf, deck, { units: [36.5, -14, 6], house: [2, 6.5, -13, -7], tank: [47, -6], vents: [[8, -3], [8, -22], [45, -20]], duct: [36, 46, -18.5] });
  put(e, 'erp', e.len - 7, TOP - 3.1, 2.1, { col: rgb(226, 230, 234), d: 0.34, t: 0.14, night: 0.9 });

  // ---- the green house under it, two and a half metres in from the glass: a tall hall to 8.2 m, panes of green over it up to the slant
  const X = E - 2.6, Z = N + 2.6, HALL = 8.2, ge: RGB = rgb(25, 39, 37), g = new Face(k, [X, S - 0.3], [X, Z]), h = new Face(k, [X, Z], [W + core, Z]), D = g.len, top = (z: number) => foot(z) + 0.4;
  const u0 = 1.6, room0 = { floor: rgb(128, 128, 122), wall: rgb(132, 138, 128), ceil: rgb(150, 152, 146), lamps: 'none' as const };
  glassPlate(k, g, [[0, HALL + 0.3], [D, HALL + 0.3], [D, top(Z)], [0, top(S)]], 0, 1.45, 1.9, ge, { line: 0.03, y0: HALL + 0.3 });
  h.glass(0, h.len, HALL + 0.3, 17.3, 0, { nu: Math.round(h.len / 1.45), nv: 5, col: ge, line: 0.03 });
  // the sloping underside between the glass's hem and the green walls
  const V = (x: number, z: number, y: number): V3 => [x, y, z];
  k.quad('metal', V(E, N, HI - 0.5), V(E, S, LO - 0.5), V(X, S, LO + 0.3), V(X, Z, HI + 0.3), under, [[0, 0], [54, 0], [54, 2.7], [0, 2.7]]), k.quad('metal', V(W + core, N, HI - 0.5), V(E, N, HI - 0.5), V(X, Z, HI + 0.3), V(W + core, Z, HI + 0.3), under, [[0, 0], [18, 0], [18, 2.7], [0, 2.7]]);
  k.quad('metal', V(E, S, LO - 0.5), V(W, S, LO - 0.5), V(W, S - 0.5, LO), V(E, S - 0.5, LO), under);
  new Face(k, [W, S - 0.4], [X, S - 0.4]).glass(0, X - W, 0.5, LO, 0, { nu: 16, nv: 4, col: ge, line: 0.03 }), new Face(k, [W, S - 0.4], [X, S - 0.4]).rect('stone', 0, X - W, 0, 0.5, 0.02, L(rgb(64, 84, 78), 1.2, 0));
  room(k, g, u0, D - 0.06, 0.06, HALL, -0.05, 12, room0);
  g.pane(0, D, 0.06, HALL, 0, 0.34, 1.5), h.pane(0, 12, 0.06, HALL, 0, 0.34, 1.5), h.glass(12, h.len, 0.06, HALL, 0, { nu: 4, nv: 4, col: ge, line: 0.03 });
  for (const f of [g, h]) f.box('metal', 0, f.len, HALL, HALL + 0.34, -0.3, 0.1, L(rgb(44, 58, 55)));
  const q = inside(k, g, 0.06, 0, 870), green = rgb(50, 66, 60);
  k.detail(() => {
    const fr = L(rgb(42, 54, 51));
    for (const [f, m] of [[g, Math.round(D / 2.9)], [h, 6]] as [Face, number][]) { const l = f === h ? 12 : D; for (let i = 0; i <= m; i++) f.box('metal', (i * l) / m - 0.035, (i * l) / m + 0.035, 0.06, HALL, -0.12, 0.06, fr); for (const y of [0.1, 2.75, 5.4]) f.box('metal', 0, l, y - 0.03, y + 0.03, -0.1, 0.06, fr); for (let i = 0; i < m; i++) f.box('metal', ((i + 0.5) * l) / m - 0.01, ((i + 0.5) * l) / m + 0.01, 0.06, HALL, 0, 0.02, fr); }
    // pillars of green stone just behind the glass, beams on them; lamps in rows, a bright desk before a wall of wood, gates, seats, people
    for (let u = 4; u < D; u += 7.8) q.box(u - 0.55, u + 0.55, 0, HALL - 0.1, 0.8, 1.9, green), q.box(u - 0.57, u + 0.57, 0, 0.3, 0.78, 1.92, rgb(40, 52, 48));
    q.box(u0, D - 0.1, HALL - 0.5, HALL - 0.1, 0.9, 1.8, rgb(96, 112, 104));
    for (let u = 3; u < D; u += 2.6) for (const v of [3, 5.6, 8.4]) disc(k, g.at(u, HALL - 0.03, -v), 0.16, I(rgb(255, 242, 214), 9, 2.8), 8);
    q.box(20, 31, 0, 5.4, 11.6, 11.9, rgb(104, 76, 54)); for (let u = 20.5; u < 31; u += 1) q.box(u, u + 0.03, 0, 5.4, 11.56, 11.6, rgb(64, 46, 34));
    q.box(22.5, 28.5, 0, 1.06, 8.6, 9.4, rgb(92, 104, 98)), q.box(22.4, 28.6, 1.06, 1.12, 8.5, 9.5, rgb(206, 204, 196), 0.2), q.who(24, 10), q.who(26.8, 10), q.who(25.4, 7.8, false, 3.14);
    for (const u of [34, 37.4, 40.8]) q.box(u - 0.75, u + 0.75, 0, 2.5, 11.78, 11.95, rgb(164, 168, 168), 0.15), q.box(u - 0.01, u + 0.01, 0, 2.5, 11.76, 11.78, DARK), q.box(u - 0.2, u + 0.2, 2.6, 2.72, 11.8, 11.95, rgb(206, 104, 62), 1.6);
    for (let i = 0; i < 7; i++) q.box(33 + i * 1.3, 33.25 + i * 1.3, 0, 1, 8.2, 9.7, rgb(150, 154, 154)), q.box(33.04 + i * 1.3, 33.21 + i * 1.3, 1, 1.02, 8.3, 9.6, rgb(96, 176, 130), 0.9);
    for (const [u, v] of [[6, 4.6], [10.4, 5.4], [14.6, 4.6], [45, 5], [48.6, 6]]) { q.box(u - 1, u + 1, 0.12, 0.44, v, v + 0.75, rgb(62, 66, 70)), q.box(u - 1, u + 1, 0.44, 0.82, v + 0.62, v + 0.75, rgb(62, 66, 70)), q.box(u - 0.45, u + 0.45, 0.32, 0.37, v - 1.1, v - 0.5, rgb(150, 150, 144)); if (R() < 0.75) q.who(u - 0.4, v + 0.3, true, 0); if (R() < 0.4) q.who(u + 0.5, v + 0.3, true, 0.2); }
    for (const [u, v, t] of [[17.6, 3.4, 0.4], [18.4, 3.7, 3.6], [30, 4.2, 1.4], [35.2, 7.2, 3], [43, 3.1, 0]]) q.who(u, v, false, t);
    for (const [u, v] of [[8.4, 2.6], [32, 2.6], [46.8, 2.6]]) { const p = q.at(u, 0, v); k.tube('inn', p[0], p[2], 0.32, 0.06, 0.66, I(rgb(170, 168, 158), v), 12), k.shrub(p[0], 0.62, p[2], 0.62, 870 + Math.round(u)); }
    q.box(12, 16.5, 2.4, 4.9, 11.8, 11.9, rgb(24, 26, 28)), q.box(12.1, 16.4, 2.5, 4.8, 11.76, 11.8, rgb(120, 148, 156), 0.8);
  });
  for (const u of [18, 26.5]) { g.box('metal', u - 1.9, u + 1.9, 2.7, 2.92, -0.1, 1.9, L(rgb(52, 64, 61), 0.95, 0), true); doors(g, u - 1.1, u + 1.1, 0.08, 2.66, 0.02, L(rgb(160, 166, 164))); k.detail(() => { for (const o of [-1.2, 0, 1.2]) k.box('lamp', ...g.at(u + o, 2.66, 1), 0.09, 0.05, 0.09, 0, L(rgb(255, 240, 210)), true); }); }
  camera(g, 22, 4.4), camera(g, 44, 4.4), camera(h, 3, 4.4);
  // letters of light low on the glass as the photograph has them in red, the house's name at the corner
  put(g, 'erpLong', 9.2, 3.4, 0.5, { d: 0.06, t: 0.05, col: rgb(176, 74, 58), night: 1.1 }), put(g, 'erpLong', D - 7.5, HALL + 1.2, 1, { d: 0.06, t: 0.08, night: 1 });

  // ---- before it, from the south: a bed with a ring of stone, the black board, the porter's box, a stair's rail of glass, lawn, hedge and fence
  const A = new Face(k, [EDGE, S - 1], [EDGE, N - 7.6]), M = A.len;
  k.cap('stone', [[X, S - 0.3], [X, Z], [W + core, Z], [W + core, N - 7.4], [EDGE, N - 7.4], [EDGE, S - 1]], 0.045, L(rgb(132, 130, 126), 0.9, 0.45, 2));
  // (the lawn by the crossing, round the corner)
  const turf: V2[] = [A.xz(36, -0.25), A.xz(M - 0.25, -0.25), [5444, N - 7.35], [5444, N - 5.6], [EDGE - 3.4, N - 5.6], A.xz(36, -3.4)];
  k.ring('conc', turf, 0, 0.16, L(rgb(140, 138, 132), 1, 0)), k.cap('conc', turf, 0.16, L(rgb(70, 84, 42)));
  const fence = (f: Face, a: number, b: number) => k.detail(() => {
    const l = L(rgb(176, 178, 176)), m = Math.round((b - a) / 1.5);
    for (let i = 0; i <= m; i++) { const u = a + ((b - a) * i) / m; f.box('metal', u - 0.05, u + 0.05, 0, 0.62, -0.05, 0.05, l, true), f.box('metal', u - 0.07, u + 0.07, 0.62, 0.68, -0.07, 0.07, l, true); if (i === m) break; const w1 = (b - a) / m; f.box('metal', u, u + w1, 0.12, 0.15, -0.012, 0.012, l, true); for (let j = 1; j < 9; j++) { const v = u + (w1 * j) / 9; f.rect('metal', v - 0.015, v + 0.015, 0.08, 0.46, 0.01, l); f.wire('metal', [[v, 0.44, 0], [v + w1 / 18, 0.52, 0], [v + w1 / 9, 0.44, 0]], 0.02, l); } }
  });
  fence(A, 36, M - 0.1);
  const NF = new Face(k, [EDGE, N - 7.6], [5436, N - 7.6]);
  fence(NF, 0.1, NF.len);
  k.detail(() => {
    for (let u = 36.6, i = 0; u < M - 0.5; u += 0.85, i++) { const p = A.xz(u, -0.95); k.shrub(p[0], 0.12, p[1], 0.48, 1870 + i); }
    for (let u = 1.2, i = 0; u < 17; u += 0.85, i++) { const p = NF.xz(u, -0.85); k.shrub(p[0], 0.12, p[1], 0.48, 1910 + i); }
  });
  // the porter's box, green panes with a pale cap of louvres; a plate of stone over its door
  { const o: V2[] = [A.xz(31, -3.1), A.xz(33.8, -3.1), A.xz(33.8, -6), A.xz(31, -6)], F = k.faces(o);
    for (const f of F) { f.glass(0, f.len, 0.35, 3.3, 0, { nu: 2, nv: 3, col: rgb(46, 64, 59), line: 0.03, use: 3 }), f.rect('stone', 0, f.len, 0, 0.35, 0.01, L(rgb(64, 84, 78), 1, 0)), f.box('metal', -0.12, f.len + 0.12, 3.3, 3.42, -0.2, 0.14, L(rgb(150, 150, 144))), f.box('metal', -0.06, f.len + 0.06, 3.42, 3.8, -0.2, 0.07, L(rgb(140, 140, 134), 0, 0.09)), f.box('stone', -0.2, f.len + 0.2, 3.8, 3.95, -0.2, 0.22, L(rgb(160, 158, 150))); }
    k.cap('stone', o, 3.95, L(rgb(140, 138, 132)));
    const d = A.part(31, 33.8, -3.1); d.box('stone', 0.5, 1.9, 2.35, 2.5, 0, 0.9, L(rgb(150, 150, 144)), true), k.detail(() => { d.box('metal', 0.75, 1.65, 0.05, 2.3, 0, 0.05, L(rgb(40, 54, 50))), d.box('metal', 1.5, 1.54, 0.95, 1.2, 0.05, 0.1, L(rgb(190, 192, 190))), d.box('metal', 2.05, 2.5, 1.3, 1.7, 0, 0.06, L(rgb(206, 206, 200))); }); camera(d, 0.3, 3, 0); }
  // a stair down beside it behind glass and a steel rail
  { const f = A.part(35, 47, -4.4); k.cap('conc', [f.xz(0, 0), f.xz(12, 0), f.xz(12, -1.9), f.xz(0, -1.9)], 0.06, L(rgb(34, 36, 36)));
    for (const d of [0, -1.9]) { f.pane(0, 12, 0.2, 1.05, d, 0.2, 1), k.quad('pane', f.at(12, 0.2, d), f.at(0, 0.2, d), f.at(0, 1.05, d), f.at(12, 1.05, d), { col: [1, 1, 1], aux: [0.2, 1, 0] }), f.box('stone', 0, 12, 0, 0.2, d - 0.1, d + 0.1, L(rgb(120, 122, 118), 1.2, 0), true); k.detail(() => { f.wire('metal', [[0, 1.08, d], [12, 1.08, d]], 0.06, L(rgb(170, 174, 174))); for (let u = 0; u <= 12; u += 1.5) f.box('metal', u - 0.02, u + 0.02, 0.2, 1.06, d - 0.03, d + 0.03, L(rgb(150, 154, 154))); }); }
  }
  // the bed to the south with its ring of stone and two pines, a board of names, bollards along the walk, a hoop for bicycles
  { const o: V2[] = [A.xz(3, -0.5), A.xz(18, -0.5), A.xz(18, -4.2), A.xz(3, -4.2)]; k.ring('stone', o, 0, 0.5, L(rgb(118, 120, 114), 1.2, 0)), k.cap('conc', o, 0.44, L(rgb(64, 74, 42))), k.cap('stone', o, 0.5, L(rgb(134, 134, 128)), false, [[A.xz(3.3, -0.8), A.xz(17.7, -0.8), A.xz(17.7, -3.9), A.xz(3.3, -3.9)]]);
    const m = A.xz(14.5, -2.3), rg = L(rgb(150, 148, 140)); k.box('stone', m[0], 0.4, m[1], 0.55, 0.5, 0.35, 0, L(rgb(96, 98, 94), 0.6, 0)); k.detail(() => { for (let i = 0; i < 36; i++) { const a = (i / 36) * 6.2832, b = ((i + 1.15) / 36) * 6.2832, r = 0.72; k.bar('stone', [m[0], 1.75 + Math.sin(a) * r, m[1] + Math.cos(a) * r], [m[0], 1.75 + Math.sin(b) * r, m[1] + Math.cos(b) * r], 0.34, 0.26, rg, [1, 0, 0]); } for (let i = 0; i < 24; i++) { const p = A.xz(4 + i * 0.57, -1.1 - (i % 3) * 0.95); if (Math.abs(4 + i * 0.57 - 14.5) < 0.9) continue; k.shrub(p[0], 0.4, p[1], 0.42, 1950 + i); } });
    for (const u of [5.4, 10]) { const p = A.xz(u, -2.6); k.pine(p[0], 0.4, p[1], 6.6 - u * 0.1, 88 + u); } }
  { const f = A.part(24, 25, -0.8); f.box('metal', 0, 0.95, 0, 3.1, -0.3, 0, L(rgb(26, 27, 29)), true), k.detail(() => { for (let i = 0; i < 9; i++) f.rect('face', 0.12, 0.12 + 0.3 + ((i * 37) % 30) / 90, 2.3 - i * 0.2, 2.38 - i * 0.2, 0.01, G(rgb(190, 192, 190), 0.05, 0.6)); put(f, 'erp', 0.48, 2.65, 0.19, { d: 0.005, t: 0.02 }); }); }
  k.detail(() => { for (let u = 19.5; u < 31; u += 1.9) { const p = A.xz(u, -0.15); k.tube('metal', p[0], p[1], 0.08, 0, 0.85, L(rgb(44, 46, 48)), 10), k.tube('metal', p[0], p[1], 0.085, 0.62, 0.72, L(rgb(168, 120, 62)), 10); } });
  // ---- along the north side: mushrooms of black sheet on pale posts over the steps
  for (const [x, z, r] of MUSH) {
    k.tube('conc', x, z, 0.42, 0, 3.5, L(rgb(146, 142, 134), 0, 1.15), 18);
    const ring = (q: number, y: number, m = 20): V3[] => Array.from({ length: m }, (_, i) => [x + Math.cos((i / m) * 6.2832) * q, y, z + Math.sin((i / m) * 6.2832) * q]), a = ring(0.42, 3.4), b = ring(r, 4.15), c = ring(r, 4.3), dk = L(rgb(40, 42, 42), 0.5, 0);
    for (let i = 0; i < 20; i++) { const j = (i + 1) % 20; k.quad('metal', a[i], a[j], b[j], b[i], dk), k.quad('metal', b[j], b[i], c[i], c[j], L(rgb(74, 78, 78))); }
    k.cap('metal', c.map((p) => [p[0], p[2]] as V2), 4.3, L(rgb(58, 62, 62), 0.8, 0.8));
    k.detail(() => { for (let i = 0; i < 20; i += 2) k.bar('metal', a[i], b[i], 0.05, 0.1, L(rgb(70, 74, 74))); for (let i = 0; i < 5; i++) { const t = i * 1.2566; k.box('lamp', x + Math.cos(t) * 0.5, 3.36, z + Math.sin(t) * 0.5, 0.06, 0.04, 0.06, t, L(rgb(255, 236, 200)), true); } });
  }
  for (let i = 0; i < 3; i++) h.box('stone', 12.2, h.len, 0, 0.48 - i * 0.16, 0, 0.9 + i * 0.35, L(rgb(140, 138, 132), 1.2, 0));
  for (let u = 4; u < D; u += 7.8) g.wash(u - 1.2, u + 1.2, 0.3, 5, 0.05, rgb(44, 60, 50));
  for (const f of along(k, [[X, Z], [W + core, Z]])) f.wash(0, f.len, 0.2, 4, 0.04, rgb(40, 52, 46));
  // two low houses of the map that stand half in its foot, built again as far as they stick out (places.ts takes the map's own away)
  k.block('stone', [[5415.8, -907], [5411.2, -912.85], [5427.2, -922.7], [5427.2, -904]], 0, 15.2, L(rgb(128, 126, 122), 1.6, 0.8));
  { const o: V2[] = [[5447.4, -899.95], [5446.65, -897.55], [5443.4, -897.1], [5436, -903.3], [5447.6, -903.3]]; for (const f of k.faces(o)) f.glass(0, f.len, 0.4, 7.7, 0, { nu: Math.max(1, Math.round(f.len / 1.45)), nv: 4, col: ge, line: 0.03 }), f.rect('stone', 0, f.len, 0, 0.4, 0.01, L(rgb(64, 84, 78), 1.2, 0)), f.box('metal', 0, f.len, 7.7, 8, -0.2, 0.1, L(rgb(120, 124, 124))); k.cap('metal', o, 7.9, L(rgb(110, 114, 114), 1.5, 1.5)); }
  // the map's annexe on the west
  const annex: V2[] = [[5427.3, -937.05], [5437, -937.05], [5437, -919.9], [5426.4, -919.8], [5426.8, -936.6]];
  k.block('stone', annex, 0, 12, stone); k.detail(() => roofUnit(new Face(k, [5428, -935], [5436, -935]), 1, 12, 2));
}
/** Where the walk ends and its garden begins: the map's own edge. */
export const EDGE = 5462.6;
export const MUSH: [number, number, number][] = [[5449.6, -960.3, 1.9], [5445.6, -961.2, 2.2], [5441.6, -960.3, 1.9], [5438, -961, 1.7]];
