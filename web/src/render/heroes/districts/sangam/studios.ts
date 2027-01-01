// 상암: the broadcaster's studio building on the square's north side: a wide block under a folded grey frame, dishes on its
// green roof, shops along its foot, a long garden before them. Its walls stand in no street photograph found; the roof is after the satellite's.
import { type Kit, rgb, rng, shade, type V2 } from '../../kit';
import { ball } from '../../indoors';
import { bed, face, L, shops, skin, type Skin, STEEL, top } from './parts';
import { planter, tree } from '../itaewon/extras';
import { landFrom } from './land';
import { ON } from './pavements';

const S0: V2 = [-3030.9, -2616], S1: V2 = [-3061.4, -2575.4], S2: V2 = [-3156.46, -2651.76], S3: V2 = [-3124.19, -2691.29];
export function studios(k: Kit) {
  const land = landFrom(ON.studios), H = 58, ring = [S0, S1, S2, S3], glass: Skin = { fh: 4.2, band: 1.2, pane: 1.5, col: rgb(66, 96, 110), bandCol: rgb(96, 116, 122), mix: 0.18 }, grey = L(rgb(132, 136, 138), 1.5, 0.75);
  const E = face(k, S1, S0), S = face(k, S2, S1), W = face(k, S3, S2), N = face(k, S0, S3);
  // ---- to the square: glass in storeys within a deep grey frame
  for (const [f, seed] of [[E, 1], [S, 2], [W, 3], [N, 4]] as const) {
    skin(f, 3, f.len - 3, 17, H - 5, 0, glass, seed);
    for (const [a, b, c, d] of [[0, 3, 0, H], [f.len - 3, f.len, 0, H], [3, f.len - 3, H - 5, H], [3, f.len - 3, 15.4, 17]]) f.box('metal', a, b, c, d, -0.3, 1.1, grey);
    for (let u = 9; u < f.len - 4; u += 6) f.box('metal', u - 0.14, u + 0.14, 17, H - 5, 0, 0.55, L(rgb(168, 172, 172)));
    k.detail(() => { for (let y = 21.2; y < H - 6; y += 4.2) f.box('metal', 3, f.len - 3, y, y + 0.1, 0, 0.8, L(STEEL), true); });
  }
  // ---- two lower storeys: studio walls of ribbed sheet, glass where there are ways in
  for (const f of [N, W]) { f.rect('metal', 0, f.len, -1.5, 15.4, 0, L(rgb(146, 149, 149), 0.5, 3)); k.detail(() => { for (let u = 6; u + 5 < f.len; u += 11) f.box('metal', u, u + 4.4, 0, 4.6, 0, 0.1, L(rgb(98, 104, 108), 0.2, 0)), f.box('metal', u - 0.3, u + 4.7, 4.9, 5.1, 0, 1.4, L(rgb(70, 74, 78)), true), f.box('metal', u + 6, u + 9, 9, 11.4, 0, 0.1, L(rgb(90, 95, 98), 0.16, 0)); }); }
  shops(k, E, 0, E.len, 7, ['lobby', 'books', 'lobby', 'clothes'], 5, { full: 9, post: 2, door: 12 }), skin(E, 0, E.len, 7, 15.4, 0, { ...glass, band: 0.5, nv: 2 }, 6);
  // ---- shops along its foot to the square, and before them the long garden let into the paving: low walls, beds, steps, seats
  shops(k, S, 0, S.len, 7, ['cafe', 'bakery', 'market', 'cafe', 'beauty', 'lobby'], 10, { full: 9, door: 10, post: 2 }), skin(S, 0, S.len, 7, 15.4, 0, { ...glass, band: 0.5, nv: 2 }, 8);
  k.detail(() => { const t = ['sangam_cafe', 'sangam_bakery', 'sangam_burger', 'sangam_noodle', 'sangam_store'], c = [rgb(206, 200, 184), rgb(196, 152, 96), rgb(190, 84, 60), rgb(208, 204, 196), rgb(120, 168, 140)]; for (let j = 0; j < 9; j++) S.letters(t[j % 5] as never, 8 + j * 12.5, 7.1, 0.6, { col: c[j % 5], d: 0.12, t: 0.08, night: 1.1 }); });
  S.box('metal', 0, S.len, 6.6, 7, 0, 2.4, L(rgb(118, 122, 122), 2, 0), true);
  { const R = rng(17), st = L(rgb(138, 137, 131), 1.2, 0.5), deck = L(rgb(104, 82, 62), 0.14, 0);
    for (let i = 0; i < 6; i++) { const u = 14 + i * 17, q = (a: number, d: number) => S.xz(u + a, d), y = land(...q(6, 8)) + 0.02, bedAt: V2[] = [q(0.4, 6.4), q(11.6, 6.4), q(11.6, 11.1), q(0.4, 11.1)];
      for (const [a, b, c, e] of [[0, 12, 6, 6.4], [0, 12, 11.1, 11.5], [0, 0.4, 6.4, 11.1], [11.6, 12, 6.4, 11.1]]) S.box('stone', u + a, u + b, y - 0.4, y + 0.6, c, e, st, true);
      k.cap('conc', bedAt, y + 0.45, L(rgb(74, 78, 44))), S.box('metal', u + 1, u + 11, y + 0.6, y + 0.68, 11, 11.6, deck, true);
      tree(k, q(3, 8.8)[0], y + 0.45, q(3, 8.8)[1], 4.6 + R(), 700 + i), i % 2 && k.pine(q(9, 8.6)[0], y + 0.4, q(9, 8.6)[1], 5.5 + R(), 720 + i);
      k.detail(() => bed(k, bedAt, () => y + 0.45, 0.45, 0.9, 740 + i)); } }
  // ---- roof: a green deck, the court cut into it, eight dishes, the folded frame round two sides
  top(k, ring, H, 11, { deck: rgb(84, 114, 82), plant: 14, col: rgb(128, 132, 134), drop: 1.8 });
  for (const [u, d] of [[18, -14], [24, -19], [31, -15], [37, -21], [44, -17], [50, -23], [57, -19], [30, -25]] as const) {
    const p = S.xz(u + 8, d), y = H - 1.8;
    k.tube('metal', p[0], p[1], 0.22, y, y + 2, L(STEEL), 8), ball(k, 'metal', [p[0] - 0.5, y + 3.1, p[1] + 0.6], 1.9, L(rgb(206, 207, 204)), 12, 0.95);
    k.detail(() => k.bar('metal', [p[0] - 0.5, y + 3.1, p[1] + 0.6], [p[0] - 2.2, y + 4.2, p[1] + 3], 0.07, 0.07, L(STEEL)));
  }
  for (const [f, a, b] of [[W, 0, W.len], [N, N.len - 62, N.len]] as const) k.quad('metal', f.at(a, H, 1.1), f.at(b, H, 1.1), f.at(b, H + 5, -7), f.at(a, H + 5, -7), L(rgb(140, 143, 143), 1.5, 1.5)), k.quad('metal', f.at(b, H - 1.8, -7.4), f.at(a, H - 1.8, -7.4), f.at(a, H + 5, -7), f.at(b, H + 5, -7), L(shade(rgb(140, 143, 143), 0.8), 1.5, 1.5)), [a, b].forEach((u, i) => { const P = [f.at(u, H, 1.1), f.at(u, H + 5, -7), f.at(u, H, -7.2)] as const; i ? k.tri('metal', P[0], P[2], P[1], grey) : k.tri('metal', P[0], P[1], P[2], grey); });
  E.letters('sangam_studio', E.len / 2, H - 3.9, 2.4, { col: rgb(206, 208, 206), side: rgb(70, 78, 82), d: 1.15, t: 0.22, day: 0.12, night: 1.1 });
  k.detail(() => { for (let i = 0; i < 5; i++) planter(k, E, 4 + i * 9, 9 + i * 9, 3.4, 4.6, 0, 0.5, L(rgb(142, 140, 134), 1.2, 0), 60 + i * 11); E.wash(0, 3, 0.3, 14, 1.13, rgb(100, 96, 84)), E.wash(E.len - 3, E.len, 0.3, 14, 1.13, rgb(100, 96, 84)); });
}
