// 영등포·문래: the corner shop on the triangle between two lanes of 도림로: a great blue gutter under a white board, a window to buy
// through over an ice-cream chest, a coffee machine, a table and plastic chairs; a welder's shutter next door (docs/districts/ydp.md).
import { ball, shelves } from '../../indoors';
import { Face, inset, rgb, rng, shade, type Hole, type Kit, type V2 } from '../../kit';
import type { NameId } from '../../letters';
import { chamber, bicycle, boardLamp, BRIGHT, cables, camera, chair, condenser, cone, drain, gas, inside, IRON, meters, roll, RUST, shut, steel, ZINC } from './fittings';
import { DARK, G, L, lightbox } from './parts';

const N = (id: string) => id as NameId;

export function cornerShop(k: Kit) {
  const A: V2 = [-2580.5, 4804.05], B: V2 = [-2571.1, 4801], C: V2 = [-2569.75, 4788.85], D: V2 = [-2581.55, 4802.25];
  const f = new Face(k, A, B), W = f.len, H = 2.95, sky = rgb(70, 108, 122), BL = L(sky), pl = L(rgb(146, 138, 124), 1.8, 0), br = L(rgb(124, 74, 58), 0.19, 0.067, 0.5), wood = rgb(104, 68, 50), brown = L(rgb(62, 48, 42));
  // ---- the front from the left: post, counter window, open door, brick with a wooden window, the welder's shutter
  const win: Hole = { u0: 1.45, u1: 3.6, y0: 0.95, y1: 2.28 }, w2: Hole = { u0: 5.2, u1: 6.45, y0: 0.98, y1: 2.12 }, door: Hole = { u0: 3.72, u1: 4.72, y0: 0.06, y1: 2.28 };
  f.wall('conc', 0, 3.68, 0, H, [win], L(rgb(66, 96, 108), 0.62, 0)), f.wall('brick', 4.76, 7, 0, H, [w2], br), f.rect('conc', 3.68, 4.76, 2.28, H, 0, BL), f.rect('conc', 7, W, 2.42, H, 0, L(rgb(124, 104, 88), 0.9, 0));
  for (const u of [0.04, 3.62, 4.72, 7]) f.box('metal', u - 0.04, u + 0.05, 0, H - 0.3, 0, 0.06, brown);
  const q = inside(k, f, 0.08, -0.12, 12);
  chamber(k, f, 1.3, 6.95, 0.08, 2.62, -0.12, 2.9, { floor: rgb(128, 116, 102), wall: rgb(192, 184, 166), ceil: rgb(204, 200, 188), lamps: 'lines' });
  k.detail(() => {
    // a lit chiller with glass doors, shelves to the ceiling, sweets in jars, the keeper behind the counter and a customer inside
    shelves(k, f, 2.95, 5.2, 0.35, 2.35, -2.98, 5, 'g_game', 41, rgb(168, 150, 122), 0.25, 2.9), shelves(k, f, 5.3, 6.8, 0.35, 2.35, -2.98, 5, 'g_bakery', 43, rgb(168, 150, 122), 0.25, 2.9);
    q.box(1.5, 2.85, 0.05, 2.1, 2.3, 2.88, rgb(206, 208, 206)), q.box(1.56, 2.79, 0.35, 1.8, 2.29, 2.3, rgb(190, 212, 214), 0.9), q.box(1.5, 2.85, 1.84, 2.1, 2.27, 2.3, sky, 0.7), q.box(2.15, 2.19, 0.35, 1.8, 2.26, 2.3, IRON);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 12; i++) if (Math.abs(i - 5.5) > 0.6) q.box(1.6 + i * 0.1, 1.67 + i * 0.1, 0.4 + j * 0.36, 0.62 + j * 0.36, 2.27, 2.29, [rgb(150, 62, 48), rgb(74, 112, 72), rgb(180, 150, 84), rgb(70, 92, 130), rgb(206, 204, 196)][(i * 3 + j) % 5], 0.35);
    q.who(2.5, 1.15, false, 0.25), q.who(4.35, 1.5, false, 2.6);
    // at the window: crates of bottles, packs of water, a small warm case, crisps hung from a string
    for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) q.box(1.55 + i * 0.42, 1.93 + i * 0.42, 0.9 + j * 0.22, 1.1 + j * 0.22, 0.1, 0.36, [rgb(44, 62, 92), rgb(96, 76, 42), rgb(150, 156, 152), rgb(54, 84, 66)][i + j * 2]);
    for (let i = 0; i < 12; i++) q.rod([2.44 + (i % 6) * 0.075, 0.9, 0.16 + Math.floor(i / 6) * 0.09], [2.44 + (i % 6) * 0.075, 1.12, 0.16 + Math.floor(i / 6) * 0.09], 0.032, rgb(150, 182, 196), 7), q.rod([2.44 + (i % 6) * 0.075, 1.12, 0.16 + Math.floor(i / 6) * 0.09], [2.44 + (i % 6) * 0.075, 1.15, 0.16 + Math.floor(i / 6) * 0.09], 0.014, rgb(60, 96, 140), 6);
    q.box(2.98, 3.5, 0.9, 1.5, 0.08, 0.42, rgb(196, 198, 194)), q.box(3.03, 3.45, 0.97, 1.42, 0.07, 0.08, rgb(216, 196, 150), 0.9); for (let i = 0; i < 8; i++) q.box(3.06 + (i % 4) * 0.1, 3.14 + (i % 4) * 0.1, 1.0 + Math.floor(i / 4) * 0.2, 1.1 + Math.floor(i / 4) * 0.2, 0.062, 0.07, rgb(150, 106, 62), 0.3);
    q.bar([1.48, 2.17, 0.14], [3.56, 2.17, 0.14], 0.01, IRON); for (let i = 0; i < 15; i++) { const u = 1.5 + i * 0.138, h = 0.15 + ((i * 7) % 4) * 0.018, c = [rgb(128, 66, 52), rgb(150, 128, 78), rgb(80, 96, 118), rgb(98, 112, 84), rgb(158, 150, 132)][(i * 3) % 5]; q.box(u, u + 0.115, 2.16 - h, 2.16, 0.12, 0.155, c), q.box(u + 0.02, u + 0.095, 2.16 - h * 0.62, 2.16 - h * 0.34, 0.116, 0.12, rgb(196, 188, 168)); }
  });
  f.reveal('conc', win, 0.12, BL), f.pane(win.u0, win.u1, win.y0, win.y1, -0.1, 0.06, 0.9), f.frame(win, -0.12, 0.06, 0.1, L(rgb(140, 142, 140)), { u: [2.18, 2.9], y: [1.84] });
  // the chest of ice cream under it, sliding lids, its picture in red curls, a shelf with a phone card stand
  f.box('metal', 1.5, 3.56, 0.1, 0.86, 0, 0.62, L(rgb(190, 190, 184)), true), f.box('metal', 1.46, 3.6, 0.86, 0.94, 0, 0.66, L(rgb(168, 170, 168)), true), f.rect('metal', 1.52, 3.54, 0.12, 0.6, 0.625, L(rgb(108, 54, 48)));
  k.detail(() => {
    for (let i = 0; i < 8; i++) f.wire('metal', Array.from({ length: 9 }, (_, j) => [1.66 + i * 0.24 + Math.cos(j * 0.8) * (0.02 + j * 0.011), 0.36 + Math.sin(j * 0.8) * (0.02 + j * 0.012), 0.63] as [number, number, number]), 0.01, L(rgb(190, 160, 140)));
    for (const [a, b] of [[1.52, 2.5], [2.56, 3.54]]) k.quad('glass', f.at(a, 0.945, 0.62), f.at(b, 0.945, 0.62), f.at(b, 0.945, 0.06), f.at(a, 0.945, 0.06), { col: rgb(120, 138, 142), aux: [0.02, 0.02, -1] }), f.box('metal', a + 0.05, a + 0.09, 0.945, 0.965, 0.1, 0.58, L(BRIGHT));
    for (const u of [1.6, 3.4]) f.box('metal', u - 0.05, u + 0.05, 0, 0.1, 0.1, 0.5, L(DARK));
    f.box('metal', 3.1, 3.36, 0.96, 1.2, 0.2, 0.36, L(rgb(120, 58, 48)));
  });
  // the door standing open: one leaf turned out with blue check in its panes, the other let into the jamb
  f.box('metal', door.u0, door.u0 + 0.06, 0.04, 2.28, -0.12, 0.05, brown), f.box('metal', door.u1 - 0.06, door.u1, 0.04, 2.28, -0.12, 0.05, brown), f.box('stone', door.u0, door.u1, 0, 0.1, -0.2, 0.12, L(rgb(112, 108, 102), 0.5, 0));
  { const lf = new Face(k, f.xz(door.u1 - 0.02, 0.05), f.xz(door.u1 + 0.34, 0.92)), n = lf.len; lf.box('metal', 0, n, 0.08, 2.2, -0.025, 0.025, brown, true); for (const s of [lf, new Face(k, lf.b, lf.a)]) s.rect('metal', 0.1, n - 0.1, 0.16, 0.9, 0.03, L(rgb(108, 114, 120), 0, 0)), s.rect('glass', 0.1, n - 0.1, 1.0, 2.1, 0.03, { col: rgb(70, 88, 92), aux: [0.02, 0.02, -1] }), k.detail(() => { for (let i = 0; i < 48; i++) if ((i + Math.floor(i / 6)) % 2) s.rect('metal', 0.12 + (i % 6) * ((n - 0.24) / 6), 0.12 + ((i % 6) + 1) * ((n - 0.24) / 6), 1.0 + Math.floor(i / 6) * 0.07, 1.07 + Math.floor(i / 6) * 0.07, 0.034, L(rgb(88, 128, 138))); s.box('metal', n - 0.16, n - 0.12, 1, 1.24, 0.025, 0.07, L(BRIGHT)); }); }
  // the wooden window in the brick, film of the same check below, flowers painted round its foot
  f.reveal('brick', w2, 0.11, br), f.glass(w2.u0, w2.u1, w2.y0, w2.y1, -0.1, { nu: 2, nv: 1, col: rgb(66, 84, 86), line: 0.05, dark: true, use: 2 }), f.frame(w2, -0.1, 0.075, 0.12, L(wood), { u: [5.82] }), f.box('conc', 5.1, 6.55, 0.9, 0.98, -0.05, 0.08, L(wood));
  k.detail(() => {
    for (let i = 0; i < 84; i++) if ((i + Math.floor(i / 14)) % 2 && i % 14 !== 6) f.rect('metal', w2.u0 + 0.09 + (i % 14) * 0.077, w2.u0 + 0.09 + ((i % 14) + 1) * 0.077, 1.06 + Math.floor(i / 14) * 0.077, 1.137 + Math.floor(i / 14) * 0.077, -0.092, L(rgb(88, 128, 138)));
    f.pic('ydp_flower', 4.8, 6.98, 0.08, 1.36, 0.008, 0, 0, 'sign');
    // cards of dishes in a row under the gutter, the board of photographs, the soup board, a menu banner over the welder's
    f.box('metal', 1.0, 6.9, 2.3, 2.66, 0.0, 0.03, L(rgb(70, 42, 36))), f.pic('ydp_menu', 1.05, 6.35, 2.32, 2.64, 0.036, 0.12, 0, 'sign');
    f.box('metal', 0.5, 1.42, 1.72, 2.26, 0.02, 0.06, L(rgb(70, 130, 152))), f.pic('ydp_board', 0.54, 1.38, 1.75, 2.23, 0.064, 0.15, 0, 'sign');
    f.box('metal', 0.62, 1.42, 0.16, 1.68, 0.1, 0.15, L(rgb(66, 118, 142)), true), f.pic('ydp_ramen', 0.67, 1.37, 0.2, 1.64, 0.155, 0.15, 0, 'sign');
  });
  // ---- the welder's: a blue shutter half up, his room behind it, his board and the snack banner tied under it
  shut(f, 7.08, W - 0.04, 1.0, 2.42, -0.1, rgb(62, 104, 136), 5);
  chamber(k, f, 7.1, W - 0.05, 0.05, 2.42, -0.2, 3.4, { floor: rgb(84, 80, 76), wall: rgb(128, 124, 114), ceil: rgb(86, 84, 80), lamps: 'lines', lit: 0.6 });
  { const e = inside(k, f, 0.05, -0.2, 31, 0.8); k.detail(() => { for (let i = 0; i < 3; i++) e.rod([7.4 + i * 0.28, 0, 1], [7.4 + i * 0.28, 1.3 - (i % 2) * 0.25, 1], 0.11, [rgb(66, 104, 84), rgb(150, 122, 58), rgb(128, 134, 138)][i], 12); e.box(8.25, 9.2, 0.75, 0.82, 0.9, 1.6, rgb(110, 84, 62)), e.box(8.3, 8.38, 0, 0.75, 1, 1.5, IRON), e.box(9.05, 9.13, 0, 0.75, 1, 1.5, IRON); for (let i = 0; i < 8; i++) e.box(8.3 + i * 0.1, 8.36 + i * 0.1, 0.82, 0.9 + (i % 3) * 0.07, 1 + (i % 2) * 0.2, 1.1 + (i % 2) * 0.2, [RUST, IRON, ZINC][i % 3]); e.who(8.5, 2.2, false, 0.3); }); }
  lightbox(f, 7.12, W + 0.05, 2.62, 3.5, 0.1, 0.3, rgb(168, 156, 142), { rim: rgb(92, 70, 56), day: 0.02, night: 0.26 });
  f.letters(N('ydp_weld'), 8.95, 2.98, 0.27, { col: rgb(74, 58, 50), d: 0.3, t: 0.02, day: 0.05, night: 0.4, fit: 0.95 }), f.letters(N('ydp_weld_b'), 8.38, 2.72, 0.13, { col: rgb(112, 46, 40), d: 0.3, t: 0.02, day: 0.05, night: 0.4 });
  { const y = [3.3, 3.12, 2.94]; ['ydp_weld_1', 'ydp_weld_2', 'ydp_weld_3'].forEach((id, i) => f.letters(N(id), 7.25, y[i], 0.11, { col: rgb(74, 58, 50), d: 0.3, t: 0.01, day: 0.05, night: 0.4, align: 'left' })); }
  k.detail(() => { f.box('metal', 7.2, W, 2.02, 2.56, 0.34, 0.36, L(rgb(190, 188, 178)), true), f.pic('ydp_snack', 7.23, W - 0.03, 2.04, 2.54, 0.364, 0.15, 0, 'sign'); for (const u of [7.25, W - 0.05]) f.wire('metal', [[u, 2.56, 0.35], [u, 2.66, 0.3]], 0.012, L(DARK)); });
  f.letters(N('ydp_weld_v'), 7.0, 1.9, 0.2, { col: rgb(140, 50, 42), d: 0.07, t: 0.01, down: 1.25, day: 0.04, night: 0.1 });
  // ---- the gutter along the eaves with its hopper and crooked pipe, the board over it, its lamps
  const gut = (u0: number, u1: number, y: number, d: number) => { for (const [a, b, e, g] of [[0, 0.24, 0, 0.03], [0.24, 0.27, -0.03, 0.03], [0, 0.03, -0.62, 0]]) f.box('metal', u0, u1, y + a, y + b, d + e, d + g, BL, true); };
  gut(-0.35, 7.1, 2.66, 0.72), f.box('metal', -0.35, 7.1, 2.9, 2.93, 0.05, 0.72, L(shade(sky, 0.8)), true);
  f.box('metal', -0.62, -0.1, 2.56, 2.98, 0.34, 0.86, BL, true), f.box('metal', -0.66, -0.06, 2.98, 3.06, 0.3, 0.9, L(shade(sky, 1.15)), true), f.box('metal', -0.5, -0.22, 2.4, 2.56, 0.46, 0.74, BL, true);
  k.detail(() => { const P: [number, number, number][] = [[-0.36, 2.42, 0.6], [-0.34, 2.15, 0.58], [-0.2, 1.9, 0.3], [-0.07, 1.72, 0.14], [-0.07, 0.35, 0.14], [-0.1, 0.16, 0.24]]; for (let i = 0; i + 1 < P.length; i++) roll(k, 'metal', f.at(...P[i]), f.at(...P[i + 1]), 0.065, BL, 12), i && ball(k, 'metal', f.at(...P[i]), 0.068, BL, 10); for (let u = 0.3; u < 7; u += 0.9) f.box('metal', u, u + 0.03, 2.6, 2.95, 0.74, 0.77, L(shade(sky, 0.75))); });
  lightbox(f, 1, 6.9, 2.98, 3.86, 0.15, 0.34, rgb(190, 188, 178), { rim: rgb(70, 118, 148), day: 0.02, night: 0.42 });
  f.letters(N('ydp_shop'), 3.5, 3.13, 0.56, { col: rgb(44, 92, 140), d: 0.346, t: 0.02, day: 0.05, night: 0.45, track: 0.5 });
  f.letters(N('ydp_shop_a'), 6.25, 3.49, 0.22, { col: rgb(44, 92, 140), d: 0.346, t: 0.02, day: 0.05, night: 0.45, track: 0.15 }), f.letters(N('ydp_shop_b'), 6.25, 3.12, 0.22, { col: rgb(44, 92, 140), d: 0.346, t: 0.02, day: 0.05, night: 0.45, track: 0.15 });
  { const c: V2 = [0.98, 3.78], o = (r: number) => Array.from({ length: 24 }, (_, i) => [c[0] + Math.cos(i * 0.2618) * r, c[1] + Math.sin(i * 0.2618) * r * 0.72] as V2); f.box('metal', 0.5, 1.46, 3.48, 4.08, 0.33, 0.37, L(rgb(184, 184, 176)), true), f.plate('face', o(0.4), 0.37, 0.375, G(rgb(50, 72, 120), 0.04, 0.5)), f.plate('face', o(0.34), 0.375, 0.38, G(rgb(188, 186, 178), 0.04, 0.55)), f.letters(N('ydp_shop_a'), c[0], c[1] - 0.1, 0.2, { col: rgb(138, 48, 42), d: 0.38, t: 0.01, day: 0.05, night: 0.5 }); }
  for (const u of [2, 3.7, 5.4]) boardLamp(f, u, 3.9, 0.3, 0.5);
  // ---- before it: the coffee machine, the table on its steel drum, plastic chairs, the bench, bicycles, a cone
  f.box('metal', 0.0, 0.94, 0.06, 1.86, 0.74, 1.48, L(rgb(168, 170, 166)), true), f.box('metal', 0.02, 0.92, 0, 0.06, 0.8, 1.42, L(DARK)), f.box('metal', 0.72, 0.945, 0.08, 1.84, 1.48, 1.495, L(rgb(84, 126, 140))), f.box('metal', -0.02, 0.96, 1.86, 1.9, 0.72, 1.5, L(rgb(120, 110, 98)), true);
  k.detail(() => {
    f.box('metal', 0.06, 0.68, 0.82, 1.76, 1.48, 1.5, L(rgb(140, 142, 138))), f.pic('ydp_vend', 0.09, 0.65, 0.86, 1.72, 1.503, 1, 0, 'sign');
    f.box('metal', 0.16, 0.56, 0.38, 0.68, 1.48, 1.51, L(rgb(44, 46, 48))), f.box('metal', 0.22, 0.5, 0.43, 0.63, 1.51, 1.515, L(rgb(24, 25, 27))), f.box('metal', 0.78, 0.89, 1.3, 1.52, 1.495, 1.505, L(rgb(36, 38, 40))), f.box('face', 0.8, 0.87, 1.44, 1.49, 1.505, 1.507, G(rgb(150, 70, 50), 0.2, 1.2)), f.box('metal', 0.79, 0.88, 1.14, 1.2, 1.495, 1.51, L(BRIGHT)), f.box('metal', 0.05, 0.09, 0.95, 1.05, 1.5, 1.52, L(BRIGHT));
    f.box('metal', 0.05, 0.5, 1.9, 2.05, 0.85, 1.2, L(rgb(132, 104, 72)), true), f.box('metal', 0.55, 0.85, 1.9, 1.99, 0.9, 1.3, L(rgb(96, 100, 96)), true);
    const t = f.xz(6.75, 1.25), ring = (r: number): V2[] => Array.from({ length: 22 }, (_, i) => [t[0] + Math.cos(i * 0.2856) * r, t[1] + Math.sin(i * 0.2856) * r]);
    k.tube('metal', t[0], t[1], 0.27, 0.1, 0.66, L(rgb(150, 150, 144)), 16), k.tube('metal', t[0], t[1], 0.28, 0.36, 0.38, L(rgb(120, 120, 116)), 16); for (let i = 0; i < 3; i++) k.box('metal', t[0] + Math.cos(i * 2.1) * 0.22, 0, t[1] + Math.sin(i * 2.1) * 0.22, 0.02, 0.1, 0.02, 0, L(DARK));
    k.block('conc', ring(0.66), 0.67, 0.71, L(rgb(150, 100, 58), 0.13, 0), true), k.tube('metal', t[0] + 0.2, t[1] + 0.1, 0.035, 0.71, 0.82, L(rgb(170, 130, 80)), 8), k.tube('metal', t[0] - 0.15, t[1] - 0.2, 0.035, 0.71, 0.8, L(rgb(196, 200, 200)), 8);
    f.box('conc', 5.02, 6.35, 0, 0.44, 0.1, 0.58, L(rgb(104, 46, 38)), true), f.box('conc', 5.0, 6.37, 0.44, 0.48, 0.08, 0.62, L(rgb(120, 56, 46)), true);
    for (const [u, d, a] of [[7.75, 1.62, 1.35], [8.35, 0.95, 1.8], [6.1, 2.05, 2.9]]) { const c = f.xz(u, d), y = Math.atan2(f.t[1], f.t[0]); chair(k, c[0], c[1], y + a, rgb(48, 74, 112)); }
    const b = f.xz(5.75, 1.0); k.tube('metal', b[0], b[1], 0.15, 0, 0.3, L(rgb(168, 142, 56)), 14), k.tube('metal', b[0], b[1], 0.165, 0.28, 0.31, L(rgb(168, 142, 56)), 14);
    k.quad('conc', f.at(6.55, 0.5, 0.52), f.at(7.35, 0.5, 0.52), f.at(7.35, 1.28, 0.2), f.at(6.55, 1.28, 0.2), L(rgb(160, 122, 74), 0.2, 0)), f.box('metal', 7.1, 8.7, 0.36, 0.44, 0.5, 0.95, L(rgb(66, 104, 120)), true), f.box('metal', 7.1, 8.7, 0.44, 0.9, 0.46, 0.5, L(rgb(120, 140, 148), 0.1, 0)); for (const u of [7.2, 8.6]) f.box('metal', u, u + 0.05, 0, 0.36, 0.5, 0.9, L(IRON));
  });
  { const y = Math.atan2(f.t[1], f.t[0]); bicycle(k, ...f.xz(2.3, 1.25), y + 0.25, rgb(40, 42, 46)), bicycle(k, ...f.xz(2.5, 1.85), y - 0.3, rgb(112, 44, 42), -0.14), cone(k, ...f.xz(-0.55, 1.35)); }
  // ---- the sides: blue paint on the short end, patched plaster, units, meters, a shutter; the lean roof of tin with what lies on it
  const east = new Face(k, B, C), lane = new Face(k, C, D), w = new Face(k, D, A), lw: Hole = { u0: 9, u1: 10.3, y0: 1.2, y1: 2.15 };
  east.rect('conc', 0, east.len, 0, H, 0, pl), w.rect('conc', 0, w.len, 0, H, 0, L(rgb(66, 96, 108), 0.62, 0)), lane.wall('conc', 0, lane.len, 0, H, [lw], pl);
  lane.reveal('conc', lw, 0.14, pl), lane.glass(lw.u0, lw.u1, lw.y0, lw.y1, -0.12, { nu: 2, nv: 1, col: rgb(70, 84, 84), line: 0.05, dark: false, use: 2 }), lane.frame(lw, -0.12, 0.06, 0.1, L(rgb(158, 160, 156)), { u: [9.65] });
  for (const a of [0.14, 0.28, 0.42, 0.56, 0.7, 0.84, 0.98]) k.detail(() => lane.box('metal', lw.u0 + a * 1.18, lw.u0 + a * 1.18 + 0.02, lw.y0, lw.y1, 0.01, 0.03, L(DARK)));
  shut(lane, 5.6, 7.9, 0.05, 2.35, 0.02, rgb(108, 112, 110), 9), condenser(lane, 3, 0.12), condenser(lane, 4.2, 0.12), condenser(lane, 13, 1.7), meters(lane, 11.2, 1.35, 2), gas(lane, 12.1, 0.8, 2.6), camera(lane, 8.4, 2.6), cables(lane, 0.3, lane.len - 2, 2.72, 0, 3, 8), cables(east, 0.3, east.len - 0.3, 2.66, 0, 3, 6);
  k.detail(() => {
    const R = rng(61); for (const g of [east, lane]) for (let i = 0; i < 9; i++) { const u = 0.4 + R() * (g.len - 2), y = R() * 1.8; g.rect('conc', u, u + 0.3 + R() * 1.1, y, y + 0.2 + R() * 0.7, 0.006 + i * 0.0006, L(shade(rgb(146, 138, 124), 0.82 + R() * 0.26))); }
    east.box('metal', 7.3, 8.3, 0.06, 2.1, 0, 0.05, L(rgb(84, 98, 104), 0.5, 0)), east.box('metal', 8.1, 8.18, 1, 1.1, 0.05, 0.1, L(BRIGHT)), east.box('conc', 7.1, 8.5, 0, 0.12, 0, 0.5, L(rgb(122, 118, 112)));
    for (let i = 0; i < 4; i++) { const p = east.xz(1 + i * 0.75, 0.4); k.tube('conc', p[0], p[1], 0.24, 0, 0.36, L(rgb(118, 70, 54)), 12), k.shrub(p[0], 0.3, p[1], 0.34 + 0.05 * (i % 2), 700 + i); }
  });
  drain(lane, 8.5, 0, H, 0, rgb(146, 146, 140)), drain(east, 0.3, 0, H, 0, rgb(146, 146, 140)), steel(lane, 1, 3, 0.5, 14, { lean: 7, high: 2.4 });
  const o = inset([A, B, C, D], -0.12), top = L(rgb(104, 92, 82), 0.2, 0);
  k.block('metal', o, H, H + 0.12, L(rgb(92, 96, 98)), true, top);
  k.detail(() => { // tyres and bricks that hold the sheets down, a folded tarpaulin, an old unit, the frame behind the board
    for (const [u, d] of [[3, -1.2], [5.4, -2.6], [7.4, -4.4], [8, -8]]) { const c = f.at(u, H + 0.2, d); for (let i = 0; i < 14; i++) k.bar('metal', [c[0] + Math.cos(i * 0.4488) * 0.26, c[1], c[2] + Math.sin(i * 0.4488) * 0.26], [c[0] + Math.cos((i + 1) * 0.4488) * 0.26, c[1], c[2] + Math.sin((i + 1) * 0.4488) * 0.26], 0.14, 0.15, L(rgb(30, 31, 32))); }
    for (const u of [1.4, 3.9, 6.4]) f.wire('metal', [[u, H + 0.1, -0.9], [u, 3.7, 0.14]], 0.05, L(IRON)), f.wire('metal', [[u, H + 0.1, 0.1], [u, 3.86, 0.13]], 0.05, L(IRON));
    f.box('conc', 4.4, 5.6, H + 0.12, H + 0.3, -3.6, -2.9, L(rgb(54, 84, 112)), true);
  });
  condenser(f, 7.6, H + 0.15, -2.2);
  f.wash(1.2, 6.8, 2.6, 0.3, 0.02, rgb(36, 32, 24));
}
