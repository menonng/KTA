// 대방동: 스페이스살림, the city's place for women who start a business, before 대방역: three long bars of two storeys side by side with
// open lanes between them, bridges across at each floor, gardens all over the roofs, a seven-storey block across their east end.
// After a press view from the air (2022), one of its street front, one of its roofs at dusk, the lanes from eye level (내 손안에 서울), the
// satellite's. Plan: the map's outline; 4 m bays (the architects' module).
import { rgb, rng, shade, type Hole, type Kit } from '../../kit';
import { shops, type Trade } from '../sangam/parts';
import { camera, pipe, planter } from '../itaewon/extras';
import { landFrom } from './land';
import { ON } from './pavements';
import { CONC, DARK, eaves, flight, GLASS, grid, L, lay, pickets, Plan, punched, roomy, sapling, SOIL, solar, spread, STEEL } from './parts';

const TAN = L(rgb(156, 145, 126), 0.5, 1.05), GREY = L(rgb(138, 141, 142), 1.2, 0.6), CON = L(CONC, 2.05, 1.3), PAVE = L(rgb(150, 148, 142), 0.4, 0.2, 2), RED = L(rgb(122, 66, 50), 0.2, 0.1, 2), DECK = L(rgb(124, 82, 56), 0.14, 0), WOOD = L(rgb(112, 84, 60), 0.16, 0);
const F2 = 4.2, RF = 8.4, BAY = 98.05 / 24;
type Box4 = [number, number, number, number];

/** What its three parts have in common: the plan, walls of tan panels, floors carried over the open. */
function means(k: Kit) {
  const P = new Plan(k, [107.2, 4940.3], [202.8, 4918.5]), land = landFrom(ON.salim), g = (u: number, v: number) => land(...P.p(u, v));
  /** A storey of tan panels with tall narrow windows in threes and pairs, a band of bare concrete at the floor over it. */
  const tan = (f: ReturnType<Plan['walls']>[0], u0: number, u1: number, y: number, seed: number, low = -2) => {
    const R = rng(seed), H: Hole[] = [], n = Math.max(1, Math.round((u1 - u0) / 4.1)), w = (u1 - u0) / n;
    for (let i = 0; i < n; i++) {
      const c = u0 + w * (i + 0.5), q = R(), y0 = y + 0.35, y1 = y + 3.45;
      if (low > y + 1 && i * w + u0 > -1) { const p = f.xz(c, 0.3); if (land(...p) > y + 0.3) continue; }
      if (w < 2) continue;
      if (q < 0.4) H.push({ u0: c - 1.35, u1: c - 0.55, y0, y1 }, { u0: c + 0.5, u1: c + 1.3, y0, y1 });
      else if (q < 0.72) H.push({ u0: c - 0.45, u1: c + 0.45, y0, y1 });
      else if (q < 0.88) H.push({ u0: c - 1.5, u1: c + 1.4, y0: y + 0.9, y1 });
    }
    punched(k, f, u0, u1, y, y + F2 - 0.5, H, 'stone', TAN, { deep: 0.22, pw: 0.95, ph: 1.55, col: rgb(52, 62, 68) });
    f.rect('conc', u0, u1, y + F2 - 0.5, y + F2, 0.02, CON);
    k.detail(() => { for (const h of H) if (R() < 0.3) f.box('glass', h.u0 + 0.06, h.u1 - 0.06, h.y0 + 0.95, h.y0 + 1.5, -0.1, 0.16, { col: rgb(70, 84, 90), aux: [0, 0, -1] }, true); });
  };
  const bar = (u0: number, u1: number, v0: number, v1: number, seed: number, skip: number[] = []) => {
    P.walls(u0, u1, v0, v1).forEach((f, i) => { if (skip.includes(i)) return; f.rect('conc', 0, f.len, -1.5, 0, 0, CON); tan(f, 0, f.len, 0, seed + i, 9), tan(f, 0, f.len, F2, seed + i + 9); });
  };
  /** A floor carried over the open: its edge, its underside, rails on the sides named. */
  const slab = ([u0, u1, v0, v1]: Box4, y: number, t = 0.5, rails = '') => {
    P.block('conc', u0, u1, v0, v1, y - t, y, CON, true, PAVE);
    const W = P.walls(u0, u1, v0, v1);
    [...'NESW'].forEach((c, i) => rails.includes(c) && pickets(k, W[i], 0, W[i].len, y, -0.08));
  };
  return { P, land, g, tan, bar, slab };
}
/** The first bar, to the station's street. */
export function salim(k: Kit) {
  const { P, tan, slab } = means(k);
  // ---- first bar: an arcade two storeys high to the street
  const n = 24, N = P.walls(0, 98.05, 3.2, 20)[0], A = P.walls(0, 98.05, 0, 20)[0], U = (i: number) => 98.05 - i * BAY; // (u of the wall runs west)
  slab([0, 98.05, 0, 3.3], F2, 0.5, 'N');
  lay(k, 'stone', P.ring(0, 98.05, 0, 3.2), 0.06, L(rgb(142, 140, 134), 0.6, 0.6), () => 0);
  for (let i = 0; i <= n; i++) { const u = Math.min(97.8, Math.max(0.25, i * BAY)); P.block('conc', u - 0.2, u + 0.2, 0.08, 0.5, -1.2, RF - 0.5, CON); k.detail(() => { const q = P.at(u, 3.9, 1.7); k.box('metal', q[0], RF - 0.62, q[2], 0.14, 0.12, 0.14, 0, L(DARK)); k.box('lamp', q[0], F2 - 0.55, q[2], 0.11, 0.05, 0.11, 0, { col: rgb(255, 236, 204) }, true); }); }
  const T: Trade[][] = [['cafe'], ['clothes'], ['books'], ['bakery'], ['market'], ['lobby']];
  const R = rng(41);
  for (let i = 0; i < n; i++) {
    const a = i * BAY, b = a + BAY, open = i > 19; // (the west end: an open hall under the gallery, its doors deep inside)
    if (i < n - 4) {
      const wide = i % 3 !== 2;
      if (wide) { shops(k, N, a + 0.25, b - 0.25, 3.4, T[i % 6], 30 + i, { full: i % 2 ? 1 : 9, post: 1.25, door: 3.4, d: -0.02 }); N.rect('conc', a, b, 3.4, F2 - 0.5, 0, CON); N.rect('stone', a, a + 0.25, 0, 3.4, 0, TAN), N.rect('stone', b - 0.25, b, 0, 3.4, 0, TAN); }
      else punched(k, N, a, b, 0, F2 - 0.5, [{ u0: a + 2.4, u1: a + 3.3, y0: 0.3, y1: 3.3 }], 'stone', TAN, { deep: 0.2, pw: 0.9, ph: 1.5, col: rgb(52, 62, 68) });
    }
    // the gallery's wall over it: glass from floor to ceiling, tan panels, by turns
    if (i % 4 === 1 || i % 4 === 2) roomy(k, N, a + 0.1, b - 0.1, F2, RF - 0.9, -0.02, 60 + i, { kind: i % 8 < 4 ? 'office' : 'class', deep: 5 }), k.detail(() => { for (const u of [a + 0.1, a + 1.4, a + 2.7, b - 0.1]) N.box('metal', u - 0.03, u + 0.03, F2, RF - 0.9, -0.04, 0.06, L(DARK)); N.box('metal', a, b, F2 + 2.3, F2 + 2.36, -0.04, 0.05, L(DARK)); }), N.rect('conc', a, b, RF - 0.9, RF - 0.4, 0, CON);
    else if (open && i % 2) N.rect('stone', a, b, F2, RF - 0.4, 0, TAN);
    else punched(k, N, a, b, F2, RF - 0.4, i % 4 ? [{ u0: a + 0.5, u1: a + 1.4, y0: F2 + 0.3, y1: RF - 0.9 }, { u0: b - 1.4, u1: b - 0.5, y0: F2 + 0.3, y1: RF - 0.9 }] : [{ u0: b - 1.5, u1: b - 0.5, y0: F2 + 0.05, y1: F2 + 2.3 }], 'stone', TAN, { deep: 0.2, pw: 0.95, ph: 1.6, col: rgb(52, 62, 68) });
    R();
  }
  { // the open hall at the west end: its glass doors 6 m in, the name on the beam before it, steps up to the gallery
    const a = 20 * BAY, b = n * BAY, f = N.part(a, b, -5), w = f.len;
    roomy(k, f, 0, w, 0.05, 3.5, 0, 91, { kind: 'hall', deep: 6, wall: rgb(178, 160, 132) }), k.detail(() => { for (const u of spread(-0.9, w + 0.9, 9)) f.box('metal', u - 0.04, u + 0.04, 0, 3.5, 0, 0.1, L(DARK)); f.box('metal', 0, w, 2.5, 2.58, 0, 0.1, L(DARK)); });
    f.rect('conc', 0, w, 3.5, F2, 0, CON), lay(k, 'stone', P.ring(0, 98.05 - a, 3.2, 8.2), 0.05, PAVE, () => 0), P.cap('conc', 0, 98.05 - a, 3.2, 8.2, F2 - 0.5, L(rgb(132, 130, 124), 2, 1.3), true);
    const e = P.walls(98.05 - a, 99, 3.2, 8.2)[3]; e.rect('stone', 0, e.len, 0, F2, 0, TAN);
    A.letters('boramae_salim', 89.5, F2 - 0.42, 0.62, { col: rgb(214, 216, 214), side: rgb(90, 94, 96), d: 0.02, t: 0.08, day: 0.16, night: 1.2 }), A.letters('boramae_salim_en', 83.6, F2 - 0.34, 0.4, { col: rgb(214, 216, 214), side: rgb(90, 94, 96), d: 0.02, t: 0.06, day: 0.16, night: 1.2 });
    flight(k, A, 33.6, 39.6, 0, 2.1, -2.9, -1.5, CON), flight(k, A, 39.6, 33.6, 2.1, F2, -1.5, -0.4, CON), P.block('conc', 98.05 - 40.9, 98.05 - 39.5, 0.4, 2.9, 1.8, 2.1, CON, true);
  }
  // its south and side walls, the notch at the east end
  { const [, E, , W] = P.walls(0, 98.05, 3.2, 7.9); E.rect('conc', 0, E.len, -1.5, 0, 0, CON), tan(E, 0, E.len, 0, 71), tan(E, 0, E.len, F2, 72);
    const w = P.walls(0, 84.3, 0, 20.4), s = w[2], nE = P.walls(0, 84.3, 7.9, 20.4)[1], sN = P.walls(84.3, 98.05, 3.2, 7.9)[2];
    for (const f of [s, nE, sN]) f.rect('conc', 0, f.len, -1.5, 0, 0, CON), tan(f, 0, f.len, 0, 73 + f.len, 9), tan(f, 0, f.len, F2, 75 + f.len);
    const x = P.walls(0, 84, 8.2, 20.4)[3]; x.rect('conc', 0, x.len, -1.5, 0, 0, CON), tan(x, 0, x.len, 0, 77), tan(x, 0, x.len, F2, 78), tan(W, 0, W.len, F2, 79); void W; }
  slab([0, 98.05, 0, 7.9], RF, 0.5, 'N'), slab([0, 84.3, 7.9, 20.4], RF, 0.5, 'S');
  { const [, E, , W] = P.walls(0, 98.05, 0, 7.9); pickets(k, E, 0, E.len, RF, -0.08), pickets(k, W, 0, W.len, RF, -0.08), pickets(k, P.walls(0, 84.3, 7.9, 20.4)[3], 0, 12.5, RF, -0.08), eaves(A, 1, 97, F2 - 0.5, 3, BAY, -3.1); }
  // ---- what stands on the first bar: grey boxes set back, sun panels, a hedge of small trees along the street's edge
  const house = (u0: number, u1: number, v0: number, v1: number, h: number, seed: number, l = GREY) => {
    P.walls(u0, u1, v0, v1).forEach((f, i) => { const c = Math.max(1, Math.round(f.len / 5)); punched(k, f, 0, f.len, RF, RF + h, grid(spread(0, f.len, c).filter((_, j) => (j + i + seed) % 3), i % 2 ? 0.9 : 1.6, [[RF + 0.4 + (i % 2), RF + h - 1.3]]), 'stone', l, { deep: 0.18, pw: 0.9, ph: 1.4, col: rgb(56, 66, 72) }); });
    k.roof('stone', P.ring(u0, u1, v0, v1), RF + h, 0.5, 0.3, l, L(rgb(126, 126, 120), 1.2, 1.2));
  };
  house(5, 27, 7, 18, 4.3, 1), solar(k, P, 6.5, 25.5, 8.2, 16.6, RF + 3.8), house(40, 66, 7.5, 18.5, 4, 2), house(70, 83, 8.2, 19, 4.3, 5);
  for (const [a, b] of [[1.5, 30], [34, 62], [65, 82], [86, 97]]) for (let u = a; u < b - 3; u += 8) { const f = A.part(98.05 - u - 7, 98.05 - u); planter(k, f, 0.2, 6.4, -2.3, -1.1, RF, 0.5, L(rgb(70, 66, 60), 0.3, 0), 300 + u, { m: 'metal', r: 0.42 }); for (const e of [1.4, 4.9]) { const q = f.xz(e, -1.7); sapling(k, q[0], RF + 0.4, q[1], 2.3 + R(), 320 + u + e); } }
}
/** The second and third bars, the lanes and bridges between them, their roofs. */
export function salimYard(k: Kit) {
  const { P, land, g, tan, bar, slab } = means(k), R = rng(43);
  // ---- the ground: lanes paved in grey setts that climb with the land, a red course along their edges
  const lanes: Box4[] = [[0, 84.4, 20.4, 25.5], [-20.3, 84.4, 36, 47], [-7.8, 0, 20.4, 25.5], [84.3, 98.1, 7.9, 24.7]];
  for (const [a, b, c, d] of lanes) lay(k, 'stone', P.ring(a, b, c, d), 0.07, PAVE, land), lay(k, 'stone', P.ring(a, b, c, c + 0.5), 0.085, RED, land), lay(k, 'stone', P.ring(a, b, d - 0.5, d), 0.085, RED, land);
  // ---- second and third bars
  bar(-7.8, 84.4, 25.5, 36, 101), slab([-7.8, 84.4, 25.5, 36], RF, 0.5, 'NSW');
  bar(-20.3, 84.4, 47, 58.8, 131), slab([-20.3, 84.4, 47, 58.8], RF, 0.5, 'NSW');
  // galleries along the lanes at the first floor, bridges over them at both heights
  slab([10, 84.4, 36, 37.6], F2, 0.35, 'S'), slab([-10, 84.4, 45.2, 47], F2, 0.35, 'N'), slab([10, 84, 45.2, 47], RF, 0.35, '');
  for (const i of [2, 5, 9, 12, 16, 19]) { const u = i * BAY; P.block('conc', u - 0.2, u + 0.2, 45.3, 45.75, -1, RF - 0.35, CON); if (i > 2) P.block('conc', u - 0.2, u + 0.2, 37.2, 37.6, -1, F2, CON); }
  for (const [a, b, v0, v1, ys] of [[14, 17, 20.4, 25.5, [F2, RF]], [34, 38, 20.4, 25.5, [RF]], [58, 61, 20.4, 25.5, [F2, RF]], [76, 80, 20.4, 25.5, [RF]], [30, 33, 36, 47, [F2, RF]], [56, 60, 36, 47, [F2, RF]], [78, 84.4, 36, 47, [F2, RF]]] as [number, number, number, number, number[]][]) for (const y of ys) slab([a, b, v0, v1], y, 0.45, 'EW');
  // the lane's west mouth, as one comes up to it: a broad bridge low overhead, its stair on a fin of concrete, rails to both sides, steps along the third bar
  { slab([6, 9.5, 36, 47], F2, 0.6, 'EW'), slab([6, 9.5, 36, 47], RF, 0.5, 'EW'); const s = P.walls(-20, 20, 36, 43.6)[2]; P.block('conc', 11.6, 12, 39.2, 42.6, -1, RF + 1.6, CON); flight(k, s, 34.2, 29.6, F2, F2 + 2.1, -2, -0.7, CON), flight(k, s, 29.6, 34.2, F2 + 2.1, RF, -3.4, -2.1, CON), P.block('conc', 14.1, 15.6, 40.2, 43, F2 + 1.8, F2 + 2.1, CON, true);
    const a = P.walls(-7.6, 5, 30, 37.9)[2], b = P.walls(-19, 5, 44.6, 50)[0], y = (u: number, v: number) => g(u, v) + 0.07; for (const [f, l, v] of [[a, 12.6, 37.9], [b, 24, 44.6]] as const) for (let i = 0; i < 3; i++) { const q = (l * i) / 3, e = (l * (i + 1)) / 3, u = f === a ? -7.6 + q : 5 - q; pickets(k, f, q, e, y(u, v), 0, 1.15, 0.16); f.box('conc', q, e, y(u, v) - 0.5, y(u, v) + 0.12, -0.12, 0.12, CON, true); }
    flight(k, b, 7, 16.5, y(-3, 46), F2, -2.2, -0.5, CON); k.detail(() => { const B = P.walls(6, 9.5, 36.2, 47)[3]; B.pic('boramae_way', 6.2, 10, F2 - 1.75, F2 - 0.75, 0.15, 0.08, 0, 'sign'), B.box('metal', 6.15, 10.05, F2 - 1.8, F2 - 0.7, 0, 0.14, L(rgb(96, 100, 40)), true); }); }
  for (const f of [P.walls(10, 84, 26, 36)[2], P.walls(-20, 84, 47, 58)[0], P.walls(0, 84, 8, 20.4)[2], P.walls(-7, 84, 25.5, 36)[0]]) eaves(f, 1, f.len - 1, F2 - 0.55, 3.3, 8.2, 0.03), eaves(f, 1, f.len - 1, RF - 0.55, 3.3, 8.2, 0.03);
  // stairs in the lanes, boards hung under the bridges, the list of floors
  { const s = P.walls(10, 84, 26, 36)[2], t = P.walls(10, 84, 15, 20.4)[2];
    for (const [f, a, d] of [[s, 9, 1.8], [s, 50, 1.8], [t, 24, 0.3]] as const) flight(k, f, a, a + 5.6, 0.2, 2.3, d + 1.6, d + 3, CON), flight(k, f, a + 5.6, a, 2.3, F2, d, d + 1.4, CON), f.box('conc', a + 5.6, a + 7, 2, 2.3, d, d + 3, CON, true), f.box('conc', a + 6.9, a + 7.1, -0.5, 6, d + 1.3, d + 1.7, CON);
    k.detail(() => { const w = P.walls(-20, 30, 36, 47)[3], B = P.walls(30, 33, 36.2, 47)[3]; B.pic('boramae_way', 2.4, 5.6, F2 - 1.45, F2 - 0.55, 0.15, 0.08, 0, 'sign'), B.box('metal', 2.35, 5.65, F2 - 1.5, F2 - 0.5, 0, 0.14, L(rgb(96, 100, 40)), true); void w;
      const e = P.walls(-20.3, 10, 47, 58)[3]; void e; const q = P.walls(5 * BAY - 0.24, 5 * BAY + 0.24, 45.26, 45.8)[3]; q.pic('boramae_list', 0.02, 0.52, 1, 2.1, 0.03, 0.25, 0, 'sign'); }); }
  // ---- second bar's roof: pale setts, beds of earth in timber frames in two rows, a lift of green glass, the tan stair tower
  for (let i = 0; i < 19; i++) for (const v of [27.4, 31.2]) { const u = -5.6 + i * 4.05 + (i > 5 ? 9 : 0); if (u > 81 || (u > 46 && v > 30 && i % 3 === 2)) continue; P.block('metal', u, u + 2.9, v, v + 2.1, RF, RF + 0.42, WOOD), P.cap('conc', u + 0.1, u + 2.8, v + 0.1, v + 2, RF + 0.43, L(SOIL, 0, 0)); k.detail(() => { const r = rng(700 + i + v); for (let j = 0; j < 7; j++) { const q = P.p(u + 0.35 + 2.2 * r(), v + 0.3 + 1.5 * r()); k.shrub(q[0], RF + 0.38, q[1], 0.16 + 0.2 * r(), 720 + j + i * 9); } }); }
  { const q = P.ring(19, 24.5, 29, 35.9), t = RF + 5.4; k.ring('stone', q, RF, t, TAN), k.roof('stone', q, t + 0.01, 0.4, 0.3, TAN), P.walls(19, 24.5, 29, 35.9).forEach((f, i) => i === 1 && k.detail(() => f.box('metal', 1, 2.1, RF, RF + 2.2, 0, 0.06, L(DARK))));
    const c = P.ring(28.5, 31, 33, 35.8); k.ring('glass', c, 0, RF + 3.4, { col: rgb(54, 88, 84), aux: [-0.03, 0.03, -1] }), k.cap('metal', c, RF + 3.4, L(STEEL)); for (const [u, v] of [[28.5, 33], [31, 33], [28.5, 35.8], [31, 35.8]]) P.block('metal', u - 0.08, u + 0.08, v - 0.08, v + 0.08, 0, RF + 3.5, L(rgb(84, 92, 92))); k.detail(() => { for (let y = 1.4; y < RF + 3.4; y += 1.4) for (const f of P.walls(28.5, 31, 33, 35.8)) f.box('metal', 0, f.len, y, y + 0.05, 0, 0.05, L(rgb(84, 92, 92))); }); }
  k.detail(() => { for (let u = 36; u < 82; u += 7.5) { const q = P.p(u, 34.6), y = RF; k.box('conc', q[0], y, q[1], 0.45, 0.5, 0.45, 0.22, L(rgb(84, 62, 46), 0.2, 0)), sapling(k, q[0], y + 0.4, q[1], 1.9 + R() * 0.5, 900 + u); const p = P.p(u + 3.6, 26.1); k.box('metal', p[0], y, p[1], 0.07, 0.8, 0.07, 0, L(DARK)), k.box('lamp', p[0], y + 0.8, p[1], 0.06, 0.06, 0.06, 0, { col: rgb(255, 224, 170) }); }
    for (const [u, v] of [[4, 34.6], [9, 34.6], [40, 30.2], [62, 30.2]]) { const q = P.p(u, v); k.box('conc', q[0], RF, q[1], 0.9, 0.42, 0.24, Math.atan2(-P.t[1], P.t[0]), L(rgb(136, 62, 52), 0.1, 0)), k.box('conc', q[0], RF + 0.42, q[1] + 0.2, 0.9, 0.4, 0.04, Math.atan2(-P.t[1], P.t[0]), L(rgb(136, 62, 52), 0.1, 0)); }
    for (const u of [11, 14.5]) { const q = P.p(u, 33); k.tube('metal', q[0], q[1], 0.04, RF, RF + 2.5, L(STEEL), 6); for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4, b = a + Math.PI / 4, r = 1.4, e = (t: number) => [q[0] + Math.cos(t) * r, RF + 2.15, q[1] + Math.sin(t) * r] as [number, number, number]; k.tri('metal', [q[0], RF + 2.75, q[1]], e(b), e(a), L(rgb(38, 96, 72))), k.tri('metal', [q[0], RF + 2.74, q[1]], e(a), e(b), L(rgb(26, 66, 50))); } for (let i = 0; i < 4; i++) { const a = i * 1.57; k.box('metal', q[0] + Math.cos(a) * 0.9, RF, q[1] + Math.sin(a) * 0.9, 0.22, 0.45, 0.22, a, L(rgb(44, 100, 78))); } k.box('metal', q[0], RF + 0.68, q[1], 0.5, 0.04, 0.5, 0, L(rgb(190, 192, 188))); } });
  // ---- third bar's roof: a deck of red timber, a theatre of bare concrete with its steps, troughs with small trees
  P.cap('metal', -20, 12, 47.3, 58.6, RF + 0.03, DECK);
  { const [u0, u1, v0, v1] = [-13, 11, 49.5, 57], t = RF + 2.9, ring = P.ring(u0, u1, v0, v1), inn = P.ring(u0 + 0.35, u1 - 0.35, v0 + 0.35, v1 - 0.35);
    k.ring('conc', ring, RF, t, CON), k.cap('conc', ring, t, CON, false, [inn]), P.walls(u0 + 0.35, u1 - 0.35, v0 + 0.35, v1 - 0.35).forEach((f) => k.quad('conc', f.at(f.len, RF, 0), f.at(0, RF, 0), f.at(0, t, 0), f.at(f.len, t, 0), CON));
    for (let i = 0; i < 7; i++) P.block('conc', 1.5 + i * 1.3, u1 - 0.35, v0 + 0.35, v1 - 0.35, RF, RF + 0.38 * (i + 1), L(shade(CONC, 1.04), 1.3, 0)); P.cap('stone', u0 + 0.35, 1.5, v0 + 0.35, v1 - 0.35, RF + 0.04, L(rgb(164, 162, 154), 1, 1));
    const w = P.walls(-15.4, -13.1, 49.8, 56.8)[3]; planter(k, w, 0, w.len, -1.6, 0, RF, 0.6, L(rgb(64, 66, 66), 1, 0), 480, { r: 0.55, m: 'metal' }); for (let i = 0; i < 5; i++) { const q = w.xz(0.8 + i * 1.35, -0.8); sapling(k, q[0], RF + 0.3, q[1], 1.9, 490 + i); }
    k.detail(() => { const b = P.walls(-17.4, -13, 49, 57)[3]; for (let i = 0; i < 4; i++) b.box('metal', 0.4 + i * 1.9, 1.9 + i * 1.9, RF + 0.38, RF + 0.44, -0.5, 0, L(rgb(146, 96, 64), 0.1, 0), true), b.box('metal', 0.5 + i * 1.9, 1.8 + i * 1.9, RF, RF + 0.38, -0.34, -0.16, L(DARK)); }); }
  for (let u = 17; u < 80; u += 7.4) for (const v of [48.9, 55.4]) { const f = P.walls(u, u + 6.2, v, v + 1.4)[2]; planter(k, f, 0, 6.2, -1.4, 0, RF, 0.5, L(rgb(70, 66, 60), 0.3, 0), 520 + u, { m: 'metal', r: 0.4 }); for (const e of [1.3, 4.6]) { const q = f.xz(e, -0.7); sapling(k, q[0], RF + 0.4, q[1], 2.1 + R(), 560 + u + e); } }
  // ---- to the south road: a low rail on its wall, entrances where the land meets the first floor
  { const f = P.walls(-20.3, 98.6, 47, 58.8)[2]; for (const u of [66, 92]) { const y = F2; k.detail(() => { f.box('metal', u, u + 3, y, y + 2.5, 0.02, 0.1, L(DARK)), f.box('glass', u + 0.12, u + 2.88, y + 0.1, y + 2.4, 0.1, 0.12, { col: GLASS, aux: [0, 0, -1] }); f.box('metal', u - 0.3, u + 3.3, y + 2.7, y + 2.85, 0, 1.4, L(rgb(70, 74, 78)), true); }); } camera(k, f, 30, 3.5), camera(k, f, 80, 7.6); }
  k.detail(() => { for (let i = 0; i < 9; i++) { const u = 22 + i * 7.1, q = P.p(u, 46.2), y = g(u, 46.2) + 0.07; if (i % 3 === 1) k.box('metal', q[0], y + 0.4, q[1], 0.8, 0.06, 0.24, 0.22, WOOD, true), k.box('metal', q[0], y, q[1], 0.7, 0.4, 0.05, 0.22, L(DARK)); } });
}
/** The seven storeys across the east end: pale grey panels, narrow windows that shift from floor to floor, an open loggia on top. */
export function salimTower(k: Kit) {
  const { P, tan } = means(k);
  { const [u0, u1, v0, v1] = [84.4, 98.6, 24.7, 58.8], top = 24.2, H = 28.2, PAN = L(rgb(172, 175, 176), 1.2, 0.6), ring = P.ring(u0, u1, v0, v1);
    P.walls(u0, u1, v0, v1).forEach((f, j) => {
      const n = Math.max(3, Math.round(f.len / 2.85)), w = f.len / n, H2: Hole[] = [];
      for (let r = 0; r < 4; r++) { const y = RF + 0.3 + r * 3.9; for (let i = 0; i < n; i++) { const c = (i + 0.5) * w + ((r + i) % 2 ? 0.25 : -0.25), big = (i + r * 2) % 5 === 0; H2.push({ u0: c - (big ? 0.95 : 0.42), u1: c + (big ? 0.95 : 0.42), y0: y + (big ? 1 : 0.55), y1: y + 2.95 }); } }
      f.rect('conc', 0, f.len, -1.5, 0.1, 0, CON), tan(f, 0, f.len, 0, 161 + j, 9), tan(f, 0, f.len, F2, 171 + j);
      punched(k, f, 0, f.len, RF, top, H2, 'stone', PAN, { deep: 0.2, pw: 0.9, ph: 1.3, col: rgb(50, 64, 76) });
      // the loggia: posts, a deep beam, a wall set back behind them
      for (let i = 0, m = Math.round(f.len / 3.4); i <= m; i++) { const u = Math.min(f.len - 0.25, Math.max(0.25, (f.len * i) / m)); f.box('conc', u - 0.22, u + 0.22, top, H - 0.9, -0.45, 0, L(rgb(166, 164, 158), 1.3, 1.3), true); }
      pickets(k, f, 0.3, f.len - 0.3, top + 0.05, -0.3);
      const b = P.walls(u0 + 2.2, u1 - 2.2, v0 + 2.2, v1 - 2.2)[j]; punched(k, b, 0, b.len, top, H - 0.9, grid(spread(0, b.len, Math.max(2, Math.round(b.len / 4))), 2.4, [[top + 0.1, top + 2.5]]), 'stone', TAN, { deep: 0.12, pw: 1.2, ph: 2.4 });
    });
    k.cap('stone', ring, top + 0.02, PAVE), k.block('conc', ring, H - 0.9, H, L(rgb(166, 164, 158), 1.3, 0.9), true, L(rgb(132, 132, 126), 1.2, 1.2));
    const m = P.ring(88, 95, 34, 46); k.ring('metal', m, H, H + 2.2, L(rgb(150, 154, 156), 0.16, 0)), k.cap('metal', m, H + 2.2, L(rgb(140, 142, 142), 1, 1)); k.detail(() => { for (let i = 0; i < 6; i++) { const q = P.p(89.5 + (i % 2) * 4, 27 + i * 1.2 + (i > 2 ? 21 : 0)); k.box('metal', q[0], H, q[1], 0.6, 1.1, 0.5, 0.22, L(rgb(178, 180, 176), 0.1, 0)); } });
    const f = P.walls(u0, u1, v0, v1); pipe(k, f[0], 0.4, 0, top), camera(k, f[3], 1, 3.4), camera(k, f[1], 2, 3.4); }
}
