// 신길동: the middle school built like a village (2020; 서울시건축상, 한국건축문화대상 2022): houses with gables, one class to a house, in four rows that climb
// from a white shelf over the ground floor, gardens on the roofs between them, courts of red brick in the gaps; a black hall with sun panels behind the yard.
// After nine photographs by the architects' photographer, the plans of two floors, the site plan (AURUM record 9448), two street photographs, the satellite's.
// Plan: the map's outline, which holds these rows; grid 8.1 m.
import { Face, rgb, rng, shade, type Hole, type Kit, type Look, type V2 } from '../../kit';
import { camera, pipe, racks, tree } from '../itaewon/extras';
import { bed } from '../sangam/parts';
import { landFrom } from './land';
import { ON } from './pavements';
import { DARK, flight, grid, L, lay, pickets, Plan, pole, punched, roomy, sapling, solar, spread, STEEL } from './parts';

const BRICK = L(rgb(108, 62, 50), 0.2, 0.067, 2), WHITE = L(rgb(202, 202, 198), 0, 0), SLATE = L(rgb(92, 96, 98), 0.42, 0), LIGHT = L(rgb(176, 180, 180), 0.42, 0), RUBBLE = L(rgb(134, 124, 108), 0.5, 0.18, 2), BLACK = L(rgb(48, 50, 53), 0.5, 0), SLAB = L(rgb(206, 206, 202), 4.05, 0), PAVE = L(rgb(112, 66, 52), 0.2, 0.1, 2), GREEN = L(rgb(66, 76, 40)), PANE = rgb(52, 62, 66), MESH = L(rgb(112, 92, 70), 0.1, 0.1);

export function middle(k: Kit) {
  const P = new Plan(k, [-940.5, 6079], [-840.5, 6075.69]), land = landFrom(ON.middle), R = rng(77), F1 = 4.3;
  /** One house: gables to south and north, windows in a band over a panel of brown mesh, a roof of standing seam. */
  const house = (u0: number, u1: number, v0: number, v1: number, y: number, skin: Look, roof: Look, seed: number, low = false) => {
    const m: 'brick' | 'conc' = skin === BRICK ? 'brick' : 'conc', e = y + 3.5, r = y + 5.7, w = u1 - u0, [N, E, S, W] = P.walls(u0, u1, v0, v1);
    for (const f of [S, N]) {
      const h: Hole = { u0: 1.1, u1: w - 1.1, y0: y + 0.45, y1: y + 2.75 };
      f.wall(m, 0, w, y, e, [h], skin), f.reveal(m, h, 0.35, skin), f.rect('metal', h.u0, h.u1, h.y0, h.y0 + 0.85, -0.12, MESH), f.glass(h.u0, h.u1, h.y0 + 0.85, h.y1, -0.33, { nu: 6, nv: 1, col: PANE, line: 0.045 });
      k.tri(m, f.at(0, e, 0), f.at(w, e, 0), f.at(w / 2, r, 0), skin, [[0, e], [w, e], [w / 2, r]]);
      k.detail(() => { f.frame({ ...h, y0: h.y0 + 0.85 }, -0.33, 0.07, 0.12, L(rgb(58, 54, 52))); for (let i = 0; i < 2; i++) f.box('metal', h.u0 + 0.9 + i * 2.9, h.u0 + 2 + i * 2.9, h.y0 + 1.1, h.y1 - 0.15, -0.3, -0.22, L(rgb(46, 44, 44)), true); f.wire('metal', [[-0.05, e - 0.02, 0.06], [w / 2, r + 0.02, 0.06], [w + 0.05, e - 0.02, 0.06]], 0.13, L(rgb(84, 88, 90))); });
    }
    for (const f of [E, W]) { const o = grid(spread(1, f.len - 1, 2), 1.2, [[y + 1.3, y + 2.75]]); (seed + (f === E ? 1 : 0)) % 3 ? f.rect(m, 0, f.len, y, e, 0, skin) : punched(k, f, 0, f.len, y, e, o, m, skin, { deep: 0.25, pw: 1.2, ph: 1.5, col: PANE }); }
    // the roof, a hand's breadth over the walls
    const c = (u: number, v: number, h: number) => P.at(u, h, v), o = 0.12, mu = (u0 + u1) / 2;
    k.quad('metal', c(u0 - 0.02, v1 + o, e + 0.06), c(mu, v1 + o, r + 0.1), c(mu, v0 - o, r + 0.1), c(u0 - 0.02, v0 - o, e + 0.06), roof), k.quad('metal', c(mu, v1 + o, r + 0.1), c(u1 + 0.02, v1 + o, e + 0.06), c(u1 + 0.02, v0 - o, e + 0.06), c(mu, v0 - o, r + 0.1), roof);
    k.detail(() => { const n = Math.round((v1 - v0) / 0.85); for (let i = 0; i <= n; i++) { const v = v0 + ((v1 - v0) * i) / n; k.bar('metal', c(u0, v, e + 0.09), c(mu, v, r + 0.13), 0.035, 0.06, L(shade(roof.col, 0.82))), k.bar('metal', c(mu, v, r + 0.13), c(u1, v, e + 0.09), 0.035, 0.06, L(shade(roof.col, 0.82))); } k.bar('metal', c(mu, v0 - o, r + 0.14), c(mu, v1 + o, r + 0.14), 0.3, 0.06, L(shade(roof.col, 0.9))); if (!low) pipe(k, S, w - 0.25, y, e, { r: 0.05, col: rgb(150, 92, 60) }); });
  };
  /** A flat-roofed stretch of brick with a garden on it: lawn, a strip of red paving, rails. */
  const garden = (u0: number, u1: number, v0: number, v1: number, y: number, seed: number) => {
    const t = y + 3.9, n = Math.max(1, Math.round((u1 - u0) / 4.8));
    P.walls(u0, u1, v0, v1).forEach((f, i) => { const q = i % 2 ? 2 : n; const H = grid(spread(0.4, f.len - 0.4, q), 3.4, [[y + 0.45, y + 2.75]]); f.wall('brick', 0, f.len, y, t, H, BRICK); for (const h of H) f.reveal('brick', h, 0.3, BRICK), f.rect('metal', h.u0, h.u1, h.y0, h.y0 + 0.85, -0.12, MESH), f.glass(h.u0, h.u1, h.y0 + 0.85, h.y1, -0.28, { nu: 3, nv: 1, col: PANE, line: 0.045 }); f.box('metal', -0.06, f.len + 0.06, t - 0.02, t + 0.1, -0.35, 0.07, L(rgb(94, 98, 100)), true), pickets(k, f, 0.1, f.len - 0.1, t + 0.05, -0.16, 1.3, 0.24, L(rgb(108, 112, 114))); });
    P.cap('stone', u0, u1, v0, v1, t, PAVE); const a = u0 + (u1 - u0) * (seed % 2 ? 0.28 : 0), b = seed % 2 ? u1 - 0.9 : u1 - (u1 - u0) * 0.28; P.block('conc', a + 0.9, b, v0 + 0.9, v1 - 0.9, t, t + 0.18, GREEN);
    k.detail(() => { for (let i = 0; i < 11; i++) { const q = P.p(a + 1.2 + R() * (b - a - 1.6), v0 + 1.2 + R() * (v1 - v0 - 2.4)); k.shrub(q[0], t + 0.12, q[1], 0.16 + R() * 0.2, seed * 50 + i); } });
  };
  /** The white shelf: what stands on it is a storey up; its edge runs all round. */
  const shelf = (u0: number, u1: number, v0: number, v1: number, y: number, rails = '') => { P.block('conc', u0, u1, v0, v1, y - 0.75, y, SLAB, true, PAVE); const w = P.walls(u0, u1, v0, v1); [...'NESW'].forEach((c, i) => rails.includes(c) && pickets(k, w[i], 0.05, w[i].len - 0.05, y, -0.1, 1.3, 0.24, L(rgb(108, 112, 114)))); };
  /** A ground floor under it: piers of rubble stone and classrooms behind glass. */
  const under = (u0: number, u1: number, v0: number, v1: number, y: number, h: number, seed: number, sides = 'NESW') => {
    P.walls(u0, u1, v0, v1).forEach((f, j) => {
      if (!sides.includes('NESW'[j])) return;
      const n = Math.max(1, Math.round(f.len / 4.05)), w = f.len / n; f.rect('stone', 0, f.len, -5, y, 0, RUBBLE);
      for (let i = 0; i < n; i++) { const a = i * w, b = a + w, t = (i * 3 + seed + j) % 5; f.rect('stone', a, a + 0.5, y, y + h, 0, RUBBLE);
        if (t < 2) f.reveal('stone', { u0: a + 0.5, u1: b, y0: y + 0.3, y1: y + h }, 0.3, RUBBLE), f.rect('stone', a + 0.5, b, y, y + 0.3, 0, RUBBLE), i % 2 && f.len < 60 && j !== 0 ? roomy(k, f, a + 0.5, b, y + 0.3, y + h, -0.3, seed * 10 + i, { kind: 'class', deep: 6.5 }) : f.glass(a + 0.5, b, y + 0.3, y + h, -0.3, { nu: 3, nv: 2, col: PANE, line: 0.045 });
        else punched(k, f, a + 0.5, b, y, y + h, t === 2 ? [] : [{ u0: a + 1.1, u1: b - 0.5, y0: y + 1, y1: y + h - 0.5 }], 'stone', RUBBLE, { deep: 0.25, pw: 1, ph: 2, col: PANE }); }
      k.detail(() => { for (let i = 0; i < n; i++) if ((i * 3 + seed + j) % 5 < 2) for (const q of [1 / 3, 2 / 3]) { const u = i * w + 0.5 + (w - 0.5) * q; f.box('metal', u - 0.03, u + 0.03, y + 0.3, y + h, -0.3, -0.22, L(DARK)); } });
    });
  };
  // ---- the southern row: three stretches on the shelf, the school's name on the first white gable
  const A0 = 56.4, A1 = 67.7, B0 = 39.8, B1 = 50.4, C0 = 22.2, C1 = 33;
  shelf(-0.3, 83.2, A0 - 0.6, A1 + 1.1, F1, 'S'), under(28, 82.6, A0, A1 - 0.5, 0, F1 - 0.75, 1), under(6, 15, A0, A1 - 0.5, 0, F1 - 0.75, 2, 'NEW');
  house(0, 8.1, A0, A1, F1, WHITE, LIGHT, 1), house(8.1, 16.2, A0, A1, F1, BRICK, SLATE, 2), garden(16.2, 24.3, A0, A1, F1, 1), house(27.2, 35.3, A0, A1, F1, BRICK, SLATE, 3), house(35.3, 43.4, A0, A1, F1, WHITE, LIGHT, 4), house(43.4, 51.5, A0, A1, F1, WHITE, LIGHT, 5), house(55.6, 63.7, A0, A1, F1, BRICK, SLATE, 6), garden(63.7, 82.9, A0, A1, F1, 2);
  { const S = P.walls(0, 8.1, A0, A1)[2]; S.letters('boramae_middle', 4.05, F1 + 3.55, 0.5, { col: rgb(112, 88, 50), side: rgb(90, 72, 42), d: 0.05, t: 0.06, day: 0.08, night: 0.6, track: 0.12 }), S.plate('face', Array.from({ length: 14 }, (_, i): V2 => [4.05 + Math.cos(i * 0.4488) * 0.27, F1 + 4.62 + Math.sin(i * 0.4488) * 0.27]), 0.04, 0.09, { col: rgb(88, 92, 104), aux: [0.1, 0.4, 0] });
    // the way in under the shelf: round posts, glass doors deep inside, a hall
    const f = P.walls(15, 28, A0, A1 - 4)[2]; roomy(k, f, 0.2, f.len - 0.2, 0.05, F1 - 0.75, 0, 44, { kind: 'hall', deep: 9, wall: rgb(206, 204, 198) }); k.detail(() => { for (const u of spread(0.2, f.len - 0.2, 8)) f.box('metal', u - 0.03, u + 0.03, 0, F1 - 0.75, 0, 0.09, L(DARK)); f.box('metal', 0, f.len, 2.35, 2.43, 0, 0.1, L(DARK)); });
    for (const u of [0.8, 8.1, 16.2, 21, 26.4]) { const q = P.p(u, A1 - 0.2); k.tube('conc', q[0], q[1], 0.28, -4, F1 - 0.75, L(rgb(170, 168, 162), 0, 1.3), 14); }
    P.walls(0.6, 6, A0, A1 - 0.6).forEach((g, i) => i % 2 && g.rect('brick', 0, g.len, -3, F1 - 0.75, 0, BRICK)); flight(k, P.walls(51.6, 55.5, A0, A1 + 0.8)[2], 0.6, 3.4, 0, F1, 0, 2, L(rgb(156, 154, 148), 1, 0)); }
  // ---- the middle row stands a storey higher, glass under its houses; courts of brick before and behind it
  const F2 = 8.1; shelf(-1, 84, B0 - 0.4, B1 + 0.5, F1, ''), under(7, 84, B0, B1, 0, F1 - 0.75, 3), shelf(0, 84, B0 - 0.1, B1 + 0.3, F2, '');
  for (const [a, b] of [[0, 24.3], [27.2, 51.5], [55.6, 83.8]]) P.walls(a, b, B0 + 0.4, B1 - 0.3).forEach((f, i) => { f.glass(0, f.len, F1, F2 - 0.75, 0, { nu: Math.round(f.len / 1.35), nv: 2, col: rgb(62, 78, 82), line: 0.045 }); void i; });
  house(0, 8.1, B0, B1, F2, BRICK, SLATE, 11), house(8.1, 16.2, B0, B1, F2, WHITE, LIGHT, 12), garden(16.2, 24.3, B0, B1, F2, 3), house(27.2, 35.3, B0, B1, F2, WHITE, LIGHT, 13), house(35.3, 43.4, B0, B1, F2, WHITE, LIGHT, 14), house(43.4, 51.5, B0, B1, F2, BRICK, SLATE, 15), garden(55.6, 65, B0, B1, F2, 4), house(65, 74.4, B0, B1, F2, BRICK, SLATE, 16), house(74.4, 83.8, B0, B1, F2, WHITE, LIGHT, 17);
  for (const [v0, v1, y] of [[B1, A0, F1], [C1, B0, F1]] as const) for (const [a, b, g] of [[2, 11, 0], [11, 24, 1], [27, 40, 0], [40, 51, 1], [55, 69, 1], [69, 83, 0]] as const) { P.cap('stone', a, b, v0 + 0.5, v1 - 0.6, g ? 0.08 : y - 0.01, PAVE); if (!g) P.walls(a, b, v0, v1).forEach((f, i) => i % 2 && f.rect('conc', 0, f.len, y - 0.75, y, 0, SLAB)), P.cap('conc', a, b, v0 + 0.5, v1 - 0.6, y - 0.7, SLAB, true); else { const q = P.p((a + b) / 2, (v0 + v1) / 2); sapling(k, q[0], 0, q[1], 5.5, 400 + a + v0), k.detail(() => { for (let i = 0; i < 5; i++) { const s = P.p(a + 2 + i * 1.6, v1 - 1.4); k.shrub(s[0], 0.1, s[1], 0.5, 420 + i + a); } const s = P.p(a + 3, v0 + 1.6); k.box('metal', s[0], 0.1, s[1], 1.4, 0.42, 0.3, 0.033, L(rgb(118, 80, 56), 0.12, 0)); }); } }
  // ---- the northern rows, higher again: brick gables, a white pair, the flat roof with its panels
  const F3 = 11.8; under(8.3, 83, C0, C1, 0, F2 - 0.4, 5), shelf(8, 83.4, C0 - 0.2, C1 + 0.3, F2, ''), garden(8.5, 24.3, C0, C1, F2, 5);
  P.walls(27, 83, C0 + 0.2, C1 - 0.2).forEach((f) => { for (const [a, b] of [[0, f.len * 0.34], [f.len * 0.34, f.len * 0.7], [f.len * 0.7, f.len]] as const) punched(k, f, a, b, F2, F3, grid(spread(a, b, Math.max(1, Math.round((b - a) / 4.6))), 3, [[F2 + 0.9, F2 + 2.8]]), 'brick', BRICK, { deep: 0.25, pw: 1, ph: 1.9, col: PANE }); });
  house(27.2, 35.3, C0, C1, F3, BRICK, SLATE, 21), house(35.3, 43.4, C0, C1, F3, BRICK, SLATE, 22), house(57, 66, C0, C1, F3, WHITE, LIGHT, 23), house(66, 75, C0, C1, F3, WHITE, LIGHT, 24), garden(43.4, 57, C0, C1, F3 - 0.2, 6), garden(75, 83, C0, C1, F3 - 0.4, 7);
  { const t = F3 + 3.4; for (const [a, b, c, d, h] of [[36.2, 56.7, 14, C0, F3 + 1.6], [56.7, 77.3, 9, C0, t]] as const) P.walls(a, b, c, d).forEach((f, i) => { i !== 2 && (f.rect('stone', 0, f.len, -3, 0, 0, RUBBLE), punched(k, f, 0, f.len, 0, h, grid(spread(0, f.len, Math.round(f.len / 4.2)), 2.4, [[1, 3], [5.2, 7.2], [9.2, 11.2]]), 'brick', BRICK, { deep: 0.25, pw: 1.2, ph: 2, col: PANE })); }), k.roof('brick', P.ring(a, b, c, d), h, 0.5, 0.3, BRICK, L(rgb(140, 140, 134), 1, 1));
    solar(k, P, 58, 76, 10.4, 21, t - 0.4); P.block('brick', 76.5, 80.5, 23, 28, 0, F3 + 5.2, BRICK), flight(k, P.walls(80.5, 88, 23, 27)[2], 0, 5.6, F3 - 3.6, F2 - 3.6, 0, 1.6, L(rgb(176, 176, 172), 1, 0)); }
  // ---- the hall over its car deck: black sheet, slits, a field of panels
  { const [a, b, c, d] = [77.3, 114.6, -0.4, 22.9], y = 2.6, H = 14.6; for (const f of P.walls(a, b, c, d)) { f.rect('conc', 0, f.len, -7, -4.2, 0, SLAB); for (const u of spread(0, f.len, Math.round(f.len / 7.5))) f.box('conc', u - 0.4, u + 0.4, -7, y, -0.9, -0.1, L(rgb(150, 148, 142), 1.3, 1.3), true); f.rect('conc', 0, f.len, -7, y, -6, L(rgb(96, 96, 92), 2, 1.3)), f.box('brick', 0, f.len, y - 0.8, y + 0.2, -0.3, 0.05, BRICK, true); const n = Math.round(f.len / 3.7); punched(k, f, 0, f.len, y + 0.2, H, grid(spread(0, f.len, n), 0.7, [[y + 2.6, H - 1.5]]), 'metal', BLACK, { deep: 0.2, pw: 0.7, ph: 2, col: PANE }); }
    P.cap('conc', a, b, c, d, y - 0.8, L(rgb(110, 110, 106), 1.2, 1.2), true), k.roof('metal', P.ring(a, b, c, d), H, 0.5, 0.35, BLACK, L(rgb(96, 98, 98), 1, 1)), solar(k, P, a + 1.4, b - 1.4, c + 1.2, d - 1, H - 0.5, 2.1); }
  // ---- the yard's side: a long vault of white sheet over steps of seats
  { const u0 = 86.4, u1 = 91, v0 = 32, v1 = 68, n = 15, h = (v: number) => land(...P.p(u1, v)); for (let i = 0; i < n; i++) { const a = v0 + ((v1 - v0) * i) / n, b = v0 + ((v1 - v0) * (i + 1)) / n, g = i < 11 ? 3 : 2.4, arc = (t: number) => [u0 - 0.3 + (u1 - u0 + 0.6) * t, g + 1.15 * Math.sin(Math.PI * (0.12 + 0.76 * t))] as const; for (let j = 0; j < 7; j++) { const [p, y] = arc(j / 7), [q, z] = arc((j + 1) / 7); k.quad('metal', P.at(p, y, b), P.at(q, z, b), P.at(q, z, a), P.at(p, y, a), L(rgb(196, 200, 200), 0, 1.2)), k.quad('metal', P.at(p, y - 0.03, a), P.at(q, z - 0.03, a), P.at(q, z - 0.03, b), P.at(p, y - 0.03, b), L(rgb(150, 154, 156))); }
      for (const u of [u0, u1]) { const q = P.p(u, a); k.tube('metal', q[0], q[1], 0.06, h(a) - 0.3, g + 0.5, L(STEEL), 6); } k.detail(() => { for (let j = 0; j < 7; j++) { const [p, y] = arc(j / 7), [q, z] = arc((j + 1) / 7); k.bar('metal', P.at(p, y - 0.06, a), P.at(q, z - 0.06, a), 0.07, 0.07, L(STEEL)); } }); }
    for (let i = 0; i < 4; i++) P.block('conc', u0 + i, u1, v0, v1 - 6, -6, -0.6 - i * 0.45, L(rgb(160, 158, 152), 2, 0)); }
  // ---- before it: the white court, the gate of pierced brick, a black fence, three flags, trees of the linking green
  { const f = new Face(k, P.p(-3, 82.5), P.p(20, 82.5)), y = (u: number, d = 0) => land(...f.xz(u, d)); lay(k, 'stone', P.ring(-3, 27, A1, 82.4), 0.05, L(rgb(172, 171, 166), 1.2, 0.6), land); lay(k, 'stone', P.ring(27, 84, A1 + 1.2, A1 + 4.6), 0.05, L(rgb(158, 156, 150), 0.6, 0.3), land);
    for (const [a, b, h] of [[-3, -1, 2.1], [6.6, 10.6, 2.1]] as const) { const g = y((a + b) / 2); f.box('brick', a, b, g - 0.6, g + h, -0.35, 0, BRICK, true), f.box('stone', a - 0.03, b + 0.03, g + h, g + h + 0.06, -0.38, 0.03, L(rgb(120, 118, 112)), true); } k.detail(() => { const g = y(8.6); for (let i = 0; i < 9; i++) for (let j = 0; j < 7; j++) if ((i + j) % 2) f.box('brick', 6.9 + i * 0.38, 7.1 + i * 0.38, g + 0.3 + j * 0.2, g + 0.37 + j * 0.2, 0, 0.05, L(rgb(96, 52, 42)), true);
      for (let u = -0.9; u < 6.5; u += 0.16) f.box('metal', u - 0.015, u + 0.015, y(2) + 0.15, y(2) + 1.45, -0.2, -0.17, L(rgb(122, 126, 130)), true); for (const t of [0.15, 0.8, 1.45]) f.box('metal', -1, 6.6, y(2) + t, y(2) + t + 0.06, -0.22, -0.15, L(rgb(122, 126, 130)), true);
      for (let u = 10.8; u < 20; u += 0.2) f.box('metal', u - 0.045, u + 0.045, y(u) - 0.1, y(u) + 1.9, -0.25, -0.16, L(rgb(54, 52, 52)), true); });
    f.letters('boramae_middle', 8.6, y(8.6) + 1.72, 0.22, { col: rgb(56, 48, 44), side: rgb(40, 36, 34), d: 0.02, t: 0.04, day: 0.02, night: 0.1, track: 0.1 });
    for (let i = 0; i < 3; i++) { const q = P.p(14 + i * 2.1, 78.5); pole(k, q[0], land(...q), q[1], 8.5); }
    const S: [number, number, number][] = [[13, 74, 6], [19, 76, 5.4], [25, 74, 6.4], [33, 74.6, 5.6], [41, 75, 6.2], [49, 74.4, 5.6], [57, 75, 6.4], [65, 74.2, 5.8], [73, 75, 6], [81, 74.6, 5.6]]; S.forEach(([u, v, h], i) => { const q = P.p(u, v); i % 3 === 1 ? k.pine(q[0], land(...q), q[1], h + 1, 500 + i) : i % 3 ? sapling(k, q[0], land(...q), q[1], h, 520 + i) : tree(k, q[0], land(...q), q[1], h, 520 + i); });
    k.detail(() => { bed(k, P.ring(11, 26, 78.6, 81.4), land, 0.5, 0.7, 61), bed(k, P.ring(28, 83, 72.6, 74), land, 0.45, 0.6, 62); const g = P.walls(-2, 20, 60, A1 + 3)[2]; racks(k, g, 21, 0.4, 6, land(...g.xz(21, 0.4))); }); }
  { const w = P.walls(0, 83, A0, A1); camera(k, w[2], 27, 3.3), camera(k, w[1], 4, 3.3); }
}
