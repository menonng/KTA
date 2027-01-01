// 상암: the broadcaster's prism by 성암로, a glass block whose corners change colour: blue above a black groove, lilac below,
// silver on its long sides; a stone-scaled studio box with a screen stands out of its front.
import { type Kit, rgb, rng, shade, type V2 } from '../../kit';
import { face, FOOT, L, DARK, lobby, skin, type Skin, STEEL, top } from './parts';
import { bench, planter } from '../itaewon/extras';

/** Outline from OpenStreetMap; heights from five street photographs fitted together (docs/districts/sangam.md). */
export const PRISM: V2[] = [[-2849.2, -2481.15], [-2887.44, -2511.82], [-2918.48, -2473.7], [-2880.06, -2442.71]];
export function prism(k: Kit) {
  const [E, N, W, S] = PRISM, H = 76.5, G = 7, B0 = 40.6, B1 = 42.4;
  const F = face(k, E, N), A = face(k, N, W), C = face(k, W, S), D = face(k, S, E);
  // panes of 1.4 m, each a tinted square in a pale printed border
  const q = (r: number, g: number, b: number, line = 0.09): Skin => ({ fh: 4.2, band: 0, pane: 1.4, nv: 3, col: rgb(r, g, b), line, dark: false, mix: 0.12 });
  const blue = q(46, 98, 150, 0.045), lilac = q(138, 144, 172, 0.045), silver = q(142, 149, 158, 0.05), rose = q(152, 147, 157, 0.05);
  // ---- front, to 성암로
  skin(F, 0, F.len, B1, H, 0, blue, 1), skin(F, 0, F.len, G, B0, 0, lilac, 2);
  // a great shallow frame let into its head
  { const u0 = 8, u1 = 42.5, y0 = 69.5; for (const [a, b, c, d] of [[u0, u1, y0 - 0.18, y0 + 0.18], [u0 - 0.18, u0 + 0.18, y0, H], [u1 - 0.18, u1 + 0.18, y0, H]]) F.box('metal', a, b, c, d, -0.02, 0.35, L(rgb(34, 52, 72))); }
  // ---- the long side to 상암산로: blue only round the corner, silver beyond, silver all the way down
  skin(A, 0, 16.5, B1, H, 0, silver, 3), skin(A, 0, 16.5, G, B0, 0, silver, 4), skin(A, 16.5, 45, G, H, 0, silver, 5);
  skin(D, 30, D.len, B1, H, 0, blue, 6), skin(D, 22, D.len, G, B0, 0, silver, 7), skin(D, 22, 30, B1, H, 0, rose, 8), skin(D, 4.2, 22, 24, H, 0, rose, 9);
  skin(D, 4.2, 22, G, 22, 0, { ...q(70, 104, 128, 0.05), pane: 1.8 }, 10), D.box('metal', 4.2, 34, 22, 23.7, -0.3, 0.2, L(rgb(36, 40, 46), 1.4, 0));
  // the black groove round the two front corners
  for (const [f, a, b] of [[F, 0, F.len], [A, 0, 16.5], [D, 22, D.len]] as const) {
    f.rect('metal', a, b, B0, B1, -0.5, L(rgb(26, 32, 40), 1.4, 0));
    f.glass(a, b, B0 + 0.45, B1 - 0.35, -0.42, { nu: Math.round((b - a) / 2.8), nv: 1, col: rgb(56, 92, 124), line: 0.03 });
    k.quad('metal', f.at(a, B0, -0.5), f.at(b, B0, -0.5), f.at(b, B0, 0), f.at(a, B0, 0), L(DARK)), k.quad('metal', f.at(a, B1, 0), f.at(b, B1, 0), f.at(b, B1, -0.5), f.at(a, B1, -0.5), L(DARK));
    f.box('metal', a, b, B0 - 0.12, B0 + 0.06, 0, 0.3, L(rgb(30, 36, 44))), f.box('metal', a, b, B1 - 0.06, B1 + 0.1, 0, 0.3, L(rgb(30, 36, 44)));
  }
  // four by three open vents by both ends of the groove
  k.detail(() => { for (const [f, u] of [[F, 1.6], [F, 41.6], [A, 9.5]] as const) for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) f.box('metal', u + i * 1.4 + 0.2, u + i * 1.4 + 1.2, 37.4 + j * 1.4, 38.4 + j * 1.4, 0, 0.05, L(rgb(54, 58, 68), 0.1, 0.1)); });
  // ---- balconies cut out of both back corners, one to a storey
  for (const [f, a, b] of [[A, 45, A.len], [D, 0, 4.2]] as const) {
    for (let y = G; y < H - 1; y += 4.1) {
      const t = Math.min(H, y + 4.1), h = { u0: a + (a ? 0.3 : 0), u1: b - (a ? 0 : 0.3), y0: y + 1.5, y1: Math.min(y + 3.9, H - 0.4) };
      if (y > H - 4.5) { skin(f, a, b, y, H, 0, silver, 11); continue; }
      f.wall('metal', a, b, y, t, [h], L(rgb(150, 155, 162), 1.4, 1.4)), f.reveal('metal', h, 1.5, L(rgb(110, 115, 120), 1.4, 0));
      f.glass(h.u0, h.u1, h.y0, h.y1, -1.5, { nu: 2, nv: 1, col: rgb(62, 82, 90), line: 0.05 });
      k.detail(() => f.box('metal', h.u0, h.u1, h.y0 + 0.95, h.y0 + 1.02, -0.2, -0.12, L(STEEL)));
    }
  }
  // ---- the back: not seen in any photograph near by (silver as its neighbour, windows in the same squares)
  skin(C, 0, C.len, G, H, 0, q(118, 130, 142), 12);
  // ---- the box of scaled stone with its screen
  const P0 = 7.2, P1 = 41.4, T = 28, O = 3.1, scale = L(rgb(126, 119, 107), 0.62, 0.34, 2), R = rng(81);
  F.wall('stone', P0, P1, G - 0.3, T, [{ u0: 12.4, u1: 31.8, y0: 13.7, y1: 23 }], scale, O);
  for (const [u, s] of [[P0, 1], [P1, -1]] as const) {
    const f = s > 0 ? face(k, F.xz(P0, 0), F.xz(P0, O)) : face(k, F.xz(P1, O), F.xz(P1, 0));
    f.glass(0, O, G, T, 0, { nu: 2, nv: 10, col: rgb(38, 62, 88), line: 0.05 }), f.box('metal', -0.05, 0.22, G, T, 0, 0.16, L(DARK)), f.box('metal', O - 0.22, O, G, T, 0, 0.16, L(DARK));
    void u;
    k.detail(() => { for (let y = G + 2; y < T - 1; y += 2.3) f.box('metal', O - 0.5, O + 0.05, y, y + 0.5, 0.02, 0.7, L(DARK), true); });
  }
  k.quad('stone', F.at(P0, T, O), F.at(P1, T, O), F.at(P1, T, 0), F.at(P0, T, 0), L(rgb(120, 116, 108), 1.2, 1.2)), k.quad('metal', F.at(P0, G - 0.3, 0), F.at(P1, G - 0.3, 0), F.at(P1, G - 0.3, O), F.at(P0, G - 0.3, O), L(rgb(60, 62, 64), 1.5, 1.5));
  const sh = { u0: 12.4, u1: 31.8, y0: 13.7, y1: 23 };
  F.reveal('metal', sh, 0.35, L(rgb(30, 31, 34)), O), F.pic('sangam_led', sh.u0, sh.u1, sh.y0, sh.y1, O - 0.34, 0.55, 2, 'sign');
  F.frame(sh, O - 0.1, 0.16, 0.2, L(rgb(30, 31, 34)));
  // (the scales: every few pieces stand a little out)
  k.detail(() => { for (let i = 0; i < 520; i++) { const u = P0 + 0.2 + Math.floor(R() * 54) * 0.62, y = G + Math.floor(R() * 60) * 0.34 + 0.02; if (u > P1 - 0.7 || (u > 11.6 && u < 32 && y > 13.2 && y < 23.2)) continue; F.box('stone', u, u + 0.58, y, y + 0.3, O, O + 0.1, L(shade(rgb(132, 125, 112), 0.85 + R() * 0.3))); } });
  // ---- the slanting lattice before the foot of the long side
  { const rust = L(rgb(74, 64, 57)), u0 = 11, u1 = 40; A.glass(u0, u1, G, 21.5, 0.04, { nu: 15, nv: 4, col: rgb(48, 74, 86), line: 0.05 });
    for (const [a, b, d0, y1] of [[11, 20.6, 1.7, 22.6], [20.8, 30.4, 1.3, 21], [30.6, 40, 1.5, 19.6]] as const) {
      for (let u = a; u <= b + 0.01; u += 1.2) k.bar('metal', A.at(u, G - 1.5, d0 - 0.9), A.at(u + 0.55, y1 - (u % 2), d0), 0.3, 0.22, rust);
      k.detail(() => { for (let y = G; y < y1 - 0.6; y += 1.35) k.bar('metal', A.at(a - 0.3, y, d0 - 0.85 + ((y - G) / 15) * 0.8), A.at(b + 0.6, y + 0.25, d0 - 0.85 + ((y - G) / 15) * 0.8), 0.24, 0.2, rust); });
      for (const y of [G, y1 - 2]) for (const u of [a + 1, b - 1]) A.box('metal', u, u + 0.14, y, y + 0.14, 0, d0, rust);
    } void u0; }
  // ---- ground floor: a hall behind glass under the overhang, posts at the corners
  const P = [face(k, F.xz(1.2, -1.6), F.xz(F.len - 1.2, -1.6)), face(k, A.xz(1.2, -1.6), A.xz(A.len - 1.2, -1.6)), face(k, D.xz(1.2, -1.6), D.xz(D.len - 1.2, -1.6))];
  P.forEach((f, i) => { f.rect('stone', 0, f.len, -1.5, 0.1, 0.02, L(FOOT, 1.2, 0)); lobby(k, f, 0, f.len / 2, 0.1, G, 0, 20 + i), lobby(k, f, f.len / 2, f.len, 0.1, G, 0, 30 + i, { wall: rgb(150, 158, 164) }); });
  for (const f of [F, A, D]) for (let u = 0.6; u < f.len; u += (f.len - 1.2) / 6) f.box('stone', u - 0.45, u + 0.45, -1.5, G, -0.95, -0.05, L(rgb(122, 124, 124), 0.9, 1.5));
  k.cap('metal', PRISM, G, L(rgb(120, 124, 126), 1.5, 1.5), true);
  C.rect('stone', 0, C.len, -1.5, G, 0, L(rgb(132, 132, 128), 1.2, 0.6));
  k.detail(() => {
    C.box('metal', 8, 12.5, 0, 4.2, 0, 0.1, L(rgb(96, 102, 106), 0.2, 0)), C.box('metal', 14.5, 19, 0, 4.2, 0, 0.1, L(rgb(96, 102, 106), 0.2, 0)), C.box('metal', 7.4, 19.6, 4.5, 4.7, 0, 1.6, L(DARK), true);
    for (const u of [23, 30, 37, 44]) C.box('metal', u, u + 3, 3.6, 5.4, 0, 0.08, L(rgb(84, 90, 94), 0.14, 0));
    for (const f of [F, A]) for (let u = 3; u < f.len - 2; u += 6) f.box('lamp', u, u + 0.8, G - 0.08, G - 0.05, -1.2, -0.9, { col: rgb(255, 238, 206) }, true);
    for (let i = 0; i < 5; i++) planter(k, F, 2 + i * 9.4, 8.6 + i * 9.4, 4.6, 5.8, 0, 0.45, L(rgb(140, 138, 132), 1.2, 0), 700 + i * 20), i < 4 && bench(k, F, 9 + i * 9.4, 10.8 + i * 9.4, 5.2);
    F.wash(P0, P1, G + 0.2, 13, O + 0.02, rgb(120, 100, 72)), A.wash(0, 10, G, 20, 0.03, rgb(74, 82, 110));
  });
  // ---- letters high on the long side, and by the door
  A.letters('sangam_prism', 36, 70.3, 2.3, { col: rgb(206, 208, 210), side: rgb(70, 76, 90), d: 0.1, t: 0.2, day: 0.15, night: 1.2 });
  F.letters('sangam_prism_f', 24.3, 9.1, 0.8, { col: rgb(206, 202, 192), side: rgb(70, 66, 60), d: O + 0.05, t: 0.1, night: 1 });
  top(k, PRISM, H, 5, { drop: 2.4, col: rgb(104, 120, 136), plant: 9 });
  k.box('metal', -2884, H - 2.4, -2477, 9, 4.6, 6.5, 0.69, L(rgb(140, 146, 150), 0.24, 0));
}
