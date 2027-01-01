// 은평: the district council's hall across the yard of the district office: a white sheet folded over black glass.
import { Face, rgb, shade, type Kit, type Look, type V2, type V3 } from '../../kit';
import { cctv, chair, chamber, cutWall, In, L, landOf, louvre, notice, pipe, plant, rail, row, strip, who, windows } from './parts';

const white = rgb(158, 160, 160), W = L(white, 1.2, 0.6), WI = L(shade(white, 0.65)), black = rgb(34, 54, 58), roofG = L(rgb(50, 86, 72)), blue = rgb(44, 72, 92);
/** The ground before it over its floor point (the game's land). */
const land = landOf(360, -5020, [[0.02, 0.28, 0.4, 0.44], [-0.22, -0, 0.16, 0.28], [-0.32, -0.1, 0.06, 0.2]]);
const slab = (k: Kit, p: V3[], l: Look) => k.quad('metal', p[0], p[1], p[2], p[3], l);

/** The council's hall: a white sheet folded over a box of black glass on posts, a glass shaft beside it with balconies between. */
export function guHall(k: Kit) {
  const H = 32.6, Y0 = 4.6, HG = 27.4, a: V2 = [377.55, -5004.85], b: V2 = [399.1, -5001.25], c: V2 = [401.65, -5023.3], d: V2 = [379.85, -5025.85], s = new Face(k, a, b), e = new Face(k, b, c), n = new Face(k, c, d), w = new Face(k, d, a), Ls = s.len;
  const metal = L(rgb(170, 174, 174)), sheet = [[0, 0], [2.6, 0], [2.6, Y0], [4.8, Y0], [4.8, 10.6], [0, 10.6]] as V2[];
  // south: white sheet at the left foot and over the top, its lower edge folding down to the left
  s.plate('metal', sheet, -0.6, 0.12, W), s.plate('metal', [[0, 25.2], [6.4, 24.6], [9.2, HG + 0.4], [Ls, HG + 0.4], [Ls, H], [0, H]], -0.6, 0.12, W);
  k.detail(() => { for (let i = 0; i < 6; i++) { const u = 2.2 + i * 3.1; s.box('metal', u, u + 0.6, 29, 31, 0.1, 0.14, L(rgb(44, 58, 58))); } });
  s.glass(0, Ls, Y0, HG + 0.6, -0.1, { nu: 15, nv: 14, col: black, line: 0.025, use: 0 });
  k.detail(() => {
    for (let i = 1; i < 15; i++) { const u = (Ls * i) / 15; if (u > 5) s.box('metal', u - 0.05, u + 0.05, Y0, u < 9 ? 24.8 : HG + 0.4, -0.1, 0.22, L(rgb(118, 134, 130))); }
  });
  // three white boxes that break out of the glass
  for (const [u0, u1, y0, y1] of [[14.2, 18.4, 22.6, 26], [14.2, 18.4, 17.6, 18.6], [1.8, 5.4, 9.6, 11]]) s.box('metal', u0, u1, y0, y1, -0.1, 1.1, W, true);
  s.glass(14.6, 18, 18.6, 21.4, 0.15, { nu: 2, nv: 1, col: rgb(112, 134, 132), line: 0.08, use: 0 });
  k.detail(() => rail(k, s, [[14.2, 18.6, 1], [18.4, 18.6, 1]], 1, metal, 3, 1.4));
  const F0 = 0.4;
  // posts, the soffit and the dark lobby behind
  for (const u of [Ls - 1, Ls - 7, Ls - 13]) { const p = s.xz(u, -0.8); k.tube('metal', p[0], p[1], 0.35, 0, Y0, L(white), 20), k.detail(() => k.tube('metal', p[0], p[1], 0.37, F0, F0 + 0.2, L(rgb(96, 98, 98)), 20)); }
  k.quad('metal', s.at(2.6, Y0, -5), s.at(Ls, Y0, -5), s.at(Ls, Y0, 0), s.at(2.6, Y0, 0), W);
  // the way in under the glass: a floor of stone on two steps, doors, the lobby with its desk
  const F = 0.42;
  for (let i = 0; i < 2; i++) s.box('stone', 2.6, Ls, -0.6, F - 0.02 - i * 0.18, i ? 0.3 : -5, 0.3 + i * 0.36, L(rgb(140, 138, 132), 1.2, 0), true);
  s.rect('metal', 2.6, Ls, 4.1, Y0, -4.98, L(rgb(60, 66, 68))), s.pane(2.6, Ls, F, 4.1, -5, 0.13, 1.15);
  { const f = new Face(k, s.xz(2.6, -5), s.xz(2.6, 0)); f.rect('metal', 0, 5, 0, Y0, 0, W); }
  k.detail(() => {
    const fr = L(rgb(66, 72, 74)), oak = rgb(150, 112, 74), D = -11;
    for (let i = 0; i <= 13; i++) { const u = 2.6 + ((Ls - 2.6) * i) / 13; s.box('metal', u - 0.035, u + 0.035, F, 4.1, -5.06, -4.92, fr); }
    for (const y of [F + 0.03, 2.9, 4.07]) s.box('metal', 2.6, Ls, y - 0.035, y + 0.035, -5.06, -4.92, fr);
    for (const u of [9.9, 10.15, 12.8, 13.05]) s.box('metal', u - 0.015, u + 0.015, F + 0.75, F + 1.6, -4.92, -4.86, L(rgb(178, 180, 180)));
    chamber(k, s, 2.9, Ls - 0.4, F, 4.4, -5.1, D, rgb(198, 190, 174), rgb(140, 134, 124), rgb(222, 220, 212));
    for (let i = 0; i < 44; i++) s.box('inn', 7.6 + i * 0.16, 7.69 + i * 0.16, F, 3.9, D + 0.02, D + 0.08, In(oak, 6));
    s.letters('eunpyeong_council', 12.2, 2.75, 0.5, { col: rgb(232, 226, 210), d: D + 0.1, t: 0.05, day: 0.4, night: 0.9 });
    s.box('inn', 9.2, 13, F, F + 1.05, D + 1.5, D + 2, In(rgb(112, 82, 56), 5)), s.box('inn', 9.1, 13.1, F + 1.05, F + 1.1, D + 1.4, D + 2.1, In(rgb(220, 216, 206), 5)), who(k, s, 10.3, F, D + 1.1, 0.1, false, 5), who(k, s, 12, F, D + 1.1, -0.2, false, 5), who(k, s, 11.2, F, D + 2.7, Math.PI, false, 4);
    for (const u of [16, 17.9]) s.box('inn', u - 0.75, u + 0.75, F, F + 2.4, D + 0.02, D + 0.06, In(rgb(84, 86, 88), 6)), s.box('inn', u - 0.6, u - 0.01, F, F + 2.2, D + 0.06, D + 0.08, In(rgb(160, 162, 162), 6)), s.box('inn', u + 0.01, u + 0.6, F, F + 2.2, D + 0.06, D + 0.08, In(rgb(160, 162, 162), 6));
    for (const [u, t] of [[4.2, 1], [5.2, 1], [6.2, 0], [18.4, 1], [19.4, 0]] as const) { chair(k, s, u, F, -6.6, 0.1, rgb(74, 86, 104), 2); if (t) who(k, s, u, F, -6.6, 0.1, true, 2); }
    for (const u of [3.4, 7.2, 15, 20.6]) { const p = s.at(u, F, -6.1); k.tube('inn', p[0], p[2], 0.24, p[1], p[1] + 0.5, In(rgb(186, 180, 168), 1), 12), plant(k, [p[0], p[1] + 0.45, p[2]], 1.3, 400 + u * 3, 11, 2); }
    for (let i = 0; i < 5; i++) strip(k, s.at(3.6 + i * 4, 4.35, -5.6), s.at(3.6 + i * 4, 4.35, D + 0.4), 0.12);
    for (const u of [5, 9, 13, 17, 20.5]) for (const d of [-1.4, -3.6]) k.quad('inn', s.at(u - 0.12, Y0 - 0.012, d - 0.12), s.at(u + 0.12, Y0 - 0.012, d - 0.12), s.at(u + 0.12, Y0 - 0.012, d + 0.12), s.at(u - 0.12, Y0 - 0.012, d + 0.12), In(rgb(255, 240, 214), 1, 2.4));
    { const h = k.page.at('eunpyeong_rules'); s.pic('eunpyeong_rules', 7.8, 8.4, F + 1, F + 1 + 0.6 / h.w, -4.9, 0.05, 0.1, 'sign'); }
    cctv(s, 1.4, 4), notice(k, s, 'eunpyeong_plan', 1.3, 1.3, 1, 0.16, 0.2);
  });
  // east, north
  e.rect('metal', 0, e.len, HG, H, 0, W), e.glass(0, e.len, Y0, HG, 0, { nu: 15, nv: 14, col: black, line: 0.03, use: 0 }), e.wall('metal', 5, e.len, -0.6, Y0, row(6, e.len - 1, 4, 2.6, 1, 3.4), W);
  for (const h of row(6, e.len - 1, 4, 2.6, 1, 3.4)) e.reveal('metal', h, 0.2, WI), e.glass(h.u0, h.u1, h.y0, h.y1, -0.2, { nu: 2, nv: 1, col: rgb(60, 80, 78), use: 0 });
  windows(k, n, 'metal', 0, n.len, -0.6, H, [0, 1, 2, 3, 4, 5, 6].map((j) => row(0.8, n.len - 0.8, 6, 2, 1.4 + j * 4.1, 3.4 + j * 4.1)).flat(), W, { r: 0.2, nu: 2, nv: 1, col: rgb(60, 82, 80), inner: WI });
  // west, toward the yard: glass between white floors with balconies
  w.glass(0, w.len, 0.2, H - 4, 0, { nu: 14, nv: 14, col: rgb(54, 80, 80), line: 0.03, use: 0 }), w.rect('metal', 0, w.len, H - 4, H, 0, W);
  cutWall(k, w, 'metal', w.len - 3, w.len, 0, 10.6, [], W, 0.1, W, 0.05);
  k.roof('metal', [a, b, c, d], H, 0.7, 0.35, W, roofG);
  k.detail(() => { for (let i = 0; i < 3; i++) for (const u of [2, 12]) slab(k, [s.at(u, H - 0.2, -4 - i * 4), s.at(u + 8.4, H - 0.2, -4 - i * 4), s.at(u + 8.4, H + 1, -7.4 - i * 4), s.at(u, H + 1, -7.4 - i * 4)], L(rgb(30, 42, 66), 1, 0.6)); });
  // ---- the shaft of blue glass in fine white lines: it starts over the third floor; below it stands back behind pale posts
  const HS = 29.4, HB = 12.6, sh: V2[] = [[369.3, -5009.2], [374.35, -5009.45], [376.6, -5017], [377.7, -5028.5], [371.25, -5029.05], [369.4, -5017.1]], m = new Face(k, sh[0], sh[1]), G = 0.3;
  const lo = [m.xz(0.5, -0.9), m.xz(m.len - 0.2, -0.9), sh[2], sh[3], sh[4], [sh[5][0] + 0.7, sh[5][1]] as V2];
  for (const f of k.faces(sh)) {
    f.glass(0, f.len, HB, HS, 0, { nu: Math.max(1, Math.round(f.len / 1.3)), nv: 13, col: blue, line: 0.02, use: 0 });
    k.detail(() => { for (let i = 0; i <= 13; i++) { const y = HB + ((HS - HB) * i) / 13; f.box('metal', 0, f.len, y - 0.05, y + 0.05, 0.02, 0.1, L(rgb(168, 174, 174))); } });
  }
  k.cap('metal', sh, HB, W, true);
  for (const [i, f] of k.faces(lo as V2[]).entries()) {
    f.glass(0, f.len, 3.9, HB, 0, { nu: Math.max(1, Math.round(f.len / 1.4)), nv: 6, col: rgb(46, 74, 78), line: 0.03, use: 0 });
    k.detail(() => { for (let j = 1; j < 6; j++) { const y = 3.9 + ((HB - 3.9) * j) / 6; f.box('metal', 0, f.len, y - 0.04, y + 0.04, 0.02, 0.08, L(rgb(158, 164, 164))); } });
    if (i) f.glass(0, f.len, G, 3.9, -0.02, { nu: Math.max(1, Math.round(f.len / 1.5)), nv: 2, col: rgb(54, 72, 74), line: 0.06, use: 3 }), f.rect('stone', 0, f.len, -0.6, G, 0, L(rgb(120, 118, 112), 1, 0));
  }
  k.roof('metal', sh, HS, 0.6, 0.3, W, roofG);
  for (const p of [m.xz(0.3, -0.35), m.xz(m.len - 0.6, -0.35)]) k.tube('metal', p[0], p[1], 0.32, -0.3, HB, L(white), 20);
  // decks between the two: two broad ones with rails and pots, narrow ones above
  const qf = new Face(k, [374.2, -5007.9], [377.9, -5007.6]), metal2 = L(rgb(176, 180, 180));
  for (const [y, u0, d1] of [[8.1, -6.2, 2.4], [12.6, -7, 3.2], [17.4, -0.6, 0.6], [21.4, -0.6, 0.6], [25.4, -0.6, 0.6]]) {
    qf.box('metal', u0, qf.len, y - 0.5, y, -2.2, d1, W, true), qf.box('metal', u0, qf.len, y - 0.62, y - 0.5, -2, d1 - 0.35, WI, true);
    if (y < 13) k.detail(() => { rail(k, qf, [[u0 + 0.08, y, -1], [u0 + 0.08, y, d1 - 0.1], [qf.len - 0.1, y, d1 - 0.1]], 1.1, metal2, 4, 1.3); for (let i = 0; i < 5; i++) { const p = qf.at(u0 + 1 + i * 1.3, y, d1 - 0.6); k.box('conc', p[0], p[1], p[2], 0.5, 0.35, 0.2, 0, L(rgb(132, 84, 62))), plant(k, [p[0], p[1] + 0.3, p[2]], 0.6, 500 + i + y, 7); } });
  }
  for (let i = 0; i < 6; i++) qf.glass(-0.2, qf.len, 4.6 + i * 4, 7.4 + i * 4, -2.3, { nu: 2, nv: 2, col: rgb(46, 70, 84), line: 0.05, use: 0 });
  // ---- its own door at the foot, under a wedge of white that thickens toward the hall, the council's name on its edge
  const cv = new Face(k, m.xz(-1.6, 0), m.xz(7.4, 0));
  cv.plate('metal', [[0, 3.95], [3.4, 3.85], [6, 3.55], [7.6, 3.1], [9, 3.02], [9, 4.35], [0, 4.35]], -0.9, 2.9, W);
  const dr = new Face(k, lo[0] as V2, lo[1] as V2);
  dr.pane(0, dr.len, G, 3.9, 0, 0.12, 1.15);
  { const p = [m.xz(-0.6, 1.6), m.xz(m.len + 1, 1.6), m.xz(m.len + 1, -0.9), m.xz(-0.6, -0.9)] as V2[]; k.block('stone', p, -0.5, G - 0.02, L(rgb(140, 138, 132), 1.2, 0)); }
  k.detail(() => {
    cv.letters('eunpyeong_council', 4.4, 4.02, 0.3, { col: rgb(58, 66, 74), d: 2.94, t: 0.04, day: 0.02, night: 0.5 });
    const fr = L(rgb(150, 156, 156));
    for (let i = 0; i <= 4; i++) { const u = (dr.len * i) / 4; dr.box('metal', u - 0.03, u + 0.03, G, 3.9, -0.05, 0.06, fr); } for (const y of [G + 0.03, 2.6, 3.87]) dr.box('metal', 0, dr.len, y - 0.03, y + 0.03, -0.05, 0.06, fr);
    for (const u of [dr.len / 2 - 0.12, dr.len / 2 + 0.12]) dr.box('metal', u - 0.014, u + 0.014, G + 0.7, G + 1.6, 0.06, 0.11, L(rgb(180, 182, 182)));
    chamber(k, dr, 0.1, dr.len - 0.1, G, 3.9, -0.1, -5.4, rgb(196, 190, 178), rgb(126, 122, 114), rgb(220, 218, 212)), strip(k, dr.at(1, 3.85, -0.8), dr.at(1, 3.85, -5), 0.1), strip(k, dr.at(dr.len - 1, 3.85, -0.8), dr.at(dr.len - 1, 3.85, -5), 0.1);
    dr.box('inn', 0.5, 2, G, G + 2.3, -5.38, -5.3, In(rgb(150, 152, 152), 4)), dr.pic('eunpyeong_plan', 2.5, 3.5, G + 1, G + 1 + 1 / k.page.at('eunpyeong_plan').w, -5.36, 0.3, 4), who(k, dr, 1.3, G, -3.4, 0.3, false, 3), who(k, dr, 3.2, G, -2.2, 2.9, false, 2);
    for (const u of [1.6, 4.2, 6.6]) { const p = cv.at(u, u > 6 ? 3.35 : 3.8, 1.2); k.box('lamp', p[0], p[1], p[2], 0.2, 0.05, 0.2, 0, { col: rgb(255, 236, 206), aux: [0.2, 1.8, 0] }); }
    for (const u of [-1.3, m.len + 1.6]) { const p = m.xz(u, 1.5), y = land(p[0], p[1]); k.box('metal', p[0], y - 0.1, p[1], 0.8, 0.65, 0.8, 0, L(rgb(96, 84, 70))), plant(k, [p[0], y + 0.5, p[1]], 1.2, 540 + u, 12); }
    // the yard before it: paving, a low bed with shrubs and two pines, a lamp, seats
    const gy = (x: number, z: number, up = 0.05): V3 => [x, land(x, z) + up, z], pv = L(rgb(134, 131, 124), 0.6, 0.3);
    for (let i = 0; i < 9; i++) for (let j = 0; j < 2; j++) { const a = s.xz(-9 + i * 3.45, 0.66 + j * 2.6), b = s.xz(-5.55 + i * 3.45, 0.66 + j * 2.6), c2 = s.xz(-5.55 + i * 3.45, 3.26 + j * 2.6), e2 = s.xz(-9 + i * 3.45, 3.26 + j * 2.6); k.quad('conc', gy(...e2), gy(...c2), gy(...b), gy(...a), pv); }
    for (const [u, d, hh, sd] of [[1.5, 7.4, 8.4, 61], [14, 7.6, 7.6, 62]] as const) {
      const p = s.xz(u, d), y = land(p[0], p[1]), f = new Face(k, s.xz(u - 2.4, d + 0.9), s.xz(u + 2.4, d + 0.9));
      for (const g of k.faces([s.xz(u - 2.4, d + 0.9), s.xz(u + 2.4, d + 0.9), s.xz(u + 2.4, d - 0.9), s.xz(u - 2.4, d - 0.9)])) g.box('stone', 0, g.len, y - 0.3, y + 0.4, -0.18, 0, L(rgb(146, 143, 136), 1, 0), true);
      f.box('conc', 0.1, 4.7, y, y + 0.3, -1.7, -0.1, L(rgb(84, 74, 58))), k.pine(p[0], y + 0.25, p[1], hh, sd); for (let i = 0; i < 8; i++) { const r = s.xz(u - 2 + i * 0.56, d + (i % 2 ? 0.45 : -0.45)); k.shrub(r[0], y + 0.25, r[1], 0.36, 620 + i + sd); }
    }
    { const p = s.xz(7.8, 6.6), y = land(p[0], p[1]); k.tube('metal', p[0], p[1], 0.07, y, y + 4.2, L(rgb(34, 35, 38)), 9), k.tube('lamp', p[0], p[1], 0.2, y + 4.2, y + 4.55, { col: rgb(255, 232, 196), aux: [0.15, 1.9, 0] }, 12), k.tube('metal', p[0], p[1], 0.26, y + 4.55, y + 4.62, L(rgb(34, 35, 38)), 12); }
    pipe(k, n, 0.5, -0.4, H - 0.6, L(rgb(150, 152, 150))), pipe(k, n, n.len - 0.5, -0.4, H - 0.6, L(rgb(150, 152, 150))), louvre(n, 9, 11.4, 30.2, 31.6, L(rgb(140, 144, 142))), cctv(n, 4, 4.4);
  });
}
