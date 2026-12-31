// 은평: the district office on 은평로: the long glass house, the stone wing before it, the hall of black glass across the yard.
import { Face, rgb, shade, type Hole, type Kit, type Look, type V2, type V3 } from '../../kit';
import { cooler, cutWall, L, rail, roofGear, row, windows } from './parts';

const white = rgb(158, 160, 160), W = L(white, 1.2, 0.6), WI = L(shade(white, 0.65)), green = rgb(112, 140, 134), black = rgb(34, 58, 58), roofG = L(rgb(50, 86, 72));

const slab = (k: Kit, p: V3[], l: Look) => k.quad('metal', p[0], p[1], p[2], p[3], l);

/** Outlines from the map; storeys counted and heights shared out from a photograph from the air and one from the hall's upper floor. */
export function office(k: Kit) {
  // ---- the long house: pale green glass in a white frame
  const s = new Face(k, [312.2, -5021.75], [361.75, -5016.35]), Ls = s.len, H = 30.6, P = 7.6, FL = (H - 1.1 - P) / 6;
  const fr = { u0: 0.8, u1: Ls - 6.4, y0: P, y1: H - 1.1 }, boxes: Hole[] = Array.from({ length: 6 }, (_, i) => ({ u0: Ls - 4.9, u1: Ls - 1.3, y0: P + i * FL + 0.75, y1: P + (i + 1) * FL - 0.35 }));
  const lobby: Hole[] = [{ u0: 6, u1: 22, y0: 0.1, y1: 5.6 }, ...row(23.2, Ls - 7, 6, 2.9, 0.6, 5.6)];
  s.wall('metal', 0, Ls, 0, H, [fr, ...boxes, ...lobby], W);
  for (const h of [fr, ...boxes, ...lobby]) s.reveal('metal', h, 0.45, WI);
  for (const h of boxes) s.glass(h.u0, h.u1, h.y0, h.y1, -0.4, { nu: 3, nv: 2, col: green, line: 0.05, use: 0 });
  const n = 36;
  for (let i = 0; i < 5; i++) {
    const y = P + i * FL;
    s.glass(fr.u0, fr.u1, y, y + FL * 0.38, -0.4, { nu: n, nv: 1, col: shade(green, 1.25), line: 0.03, dark: false, use: -1 });
    s.glass(fr.u0, fr.u1, y + FL * 0.38, y + FL, -0.4, { nu: n, nv: 1, col: shade(green, 0.72), line: 0.03, dark: false, use: 0 });
    k.detail(() => s.box('metal', fr.u0, fr.u1, y - 0.06, y + 0.06, -0.4, -0.22, L(rgb(152, 160, 156))));
  }
  // the top storey stands back between piers, under the eaves
  const y5 = P + 5 * FL;
  s.glass(fr.u0, fr.u1, y5, fr.y1, -1.6, { nu: n, nv: 2, col: shade(green, 0.7), line: 0.04, use: 0 });
  k.quad('metal', s.at(fr.u0, y5, -0.4), s.at(fr.u1, y5, -0.4), s.at(fr.u1, y5, -1.6), s.at(fr.u0, y5, -1.6), W);
  k.quad('metal', s.at(fr.u0, fr.y1, -1.6), s.at(fr.u1, fr.y1, -1.6), s.at(fr.u1, fr.y1, 0), s.at(fr.u0, fr.y1, 0), WI);
  for (let i = 1; i < 9; i++) { const u = fr.u0 + ((fr.u1 - fr.u0) * i) / 9; s.box('metal', u - 0.25, u + 0.25, y5, fr.y1, -0.7, -0.05, W); }
  s.box('metal', -0.2, Ls + 0.2, H - 0.35, H, 0, 0.7, W);
  // the lobby, its fan of a glass canopy on thin masts, steps and ramp walls
  s.glass(6, 22, 0.1, 5.6, -0.42, { nu: 10, nv: 3, col: green, line: 0.05, use: 3 });
  for (const h of lobby.slice(1)) s.glass(h.u0, h.u1, h.y0, h.y1, -0.42, { nu: 2, nv: 3, col: green, line: 0.05, use: 0 });
  const c = [7.5, 11, 14.5, 18, 21.5].map((u, i) => ({ u, y: 4.7 + [0, 0.5, 0.7, 0.5, 0][i] }));
  for (let i = 0; i < 4; i++) k.quad('pane', s.at(c[i].u, c[i].y - 0.5, 5), s.at(c[i + 1].u, c[i + 1].y - 0.5, 5), s.at(c[i + 1].u, c[i + 1].y, 0), s.at(c[i].u, c[i].y, 0), { col: [1, 1, 1], aux: [0.3, 1, 0] });
  k.detail(() => {
    for (const p of c) k.bar('metal', s.at(p.u, p.y - 0.55, 5), s.at(p.u, p.y - 0.05, 0), 0.1, 0.22, L(rgb(150, 154, 154)));
    for (const u of [9, 14.5, 20]) { const p = s.xz(u, 4.2); k.tube('metal', p[0], p[1], 0.09, 0, 4.5, L(rgb(150, 154, 154)), 8); }
    k.bar('metal', s.at(38, 0.2, 1.2), s.at(42.5, 7.2, 0.4), 0.45, 0.35, W);
  });
  for (let i = 0; i < 3; i++) s.box('stone', 7, 21, i * 0.15, i * 0.15 + 0.15, 0, 1.3 - i * 0.35, L(rgb(132, 130, 124), 1.2, 0));
  // the east end: blank panels, a column of windows in frames
  const e = new Face(k, [361.75, -5016.35], [364.45, -5040.9]);
  const col = Array.from({ length: 7 }, (_, i): Hole => ({ u0: e.len - 8.2, u1: e.len - 4.6, y0: 2.4 + i * 3.7, y1: 4.7 + i * 3.7 }));
  windows(k, e, 'metal', 0, e.len, 0, H, col, W, { r: 0.35, nu: 2, nv: 2, col: rgb(60, 82, 82), inner: WI });
  for (const h of col) e.frame({ u0: h.u0 - 0.2, u1: h.u1 + 0.2, y0: h.y0 - 0.2, y1: h.y1 + 0.2 }, 0, 0.55, 0.2, W);
  const ring: V2[] = [[361.75, -5016.35], [364.45, -5040.9], [312.3, -5045.45], [308.9, -5040.7], [308.2, -5034.8], [312.2, -5021.75]];
  const nb: V2[] = [[364.45, -5040.9], [362.05, -5040.1], [327.8, -5043.9], [312.3, -5045.45], [310.9, -5041.5], [308.9, -5040.7], [308.2, -5034.8]];
  for (let i = 0; i + 1 < nb.length; i++) {
    const f = new Face(k, nb[i], nb[i + 1]), c = Math.floor(f.len / 3.6), hs = Array.from({ length: 7 }, (_, j) => row(0.6, f.len - 0.6, c, 2.4, 1.5 + j * 4, 3.6 + j * 4)).flat();
    windows(k, f, 'metal', 0, f.len, 0, H, c ? hs : [], W, { r: 0.2, nu: 2, nv: 1, col: rgb(66, 88, 86), inner: WI });
  }
  const back = new Face(k, [308.2, -5034.8], [312.2, -5021.75]);
  back.rect('metal', 0, back.len, 20, H, 0, W);
  k.roof('metal', ring, H, 0.6, 0.35, W, L(rgb(112, 96, 82)));
  // on the roof: a white pergola, plant, a rounded hood with solar panels at the east end
  for (const [a, b, d0, d1] of [[4, 33, -6.5, -5.9], [4, 33, -17, -16.4]] as const) s.box('metal', a, b, H + 2.9, H + 3.6, d0, d1, W, true);
  for (let i = 0; i <= 9; i++) { const u = 4 + i * 3.18; s.box('metal', u, u + 0.4, H - 0.6, H + 2.9, -6.4, -6, W), s.box('metal', u, u + 0.4, H + 2.9, H + 3.3, -16.4, -6.5, W, true); }
  s.box('metal', 12, 33, H - 0.6, H + 2.9, -19, -11, W), k.cap('metal', [s.xz(12, -11), s.xz(33, -11), s.xz(33, -19), s.xz(12, -19)], H + 2.92, roofG);
  slab(k, [s.at(Ls - 11, H - 0.4, -5), s.at(Ls, H - 0.4, -5), s.at(Ls, H + 3.4, -9), s.at(Ls - 11, H + 3.4, -9)], W);
  s.box('metal', Ls - 11, Ls - 0.05, H - 0.4, H + 3.4, -21, -9, W);
  k.detail(() => { for (let i = 0; i < 4; i++) slab(k, [s.at(Ls - 10.6, H + 3.6, -10 - i * 2.6), s.at(Ls - 0.6, H + 3.6, -10 - i * 2.6), s.at(Ls - 0.6, H + 4.3, -12.3 - i * 2.6), s.at(Ls - 10.6, H + 4.3, -12.3 - i * 2.6)], L(rgb(30, 42, 66), 1, 0.6)); });
  // ---- the ochre box over dark glass between the two houses
  const HB = 22.6, br = L(rgb(124, 97, 68), 1, 0.7), bx: V2[] = [[310.85, -5008.75], [312.2, -5021.75], [308.2, -5034.8], [282.35, -5037.7], [279.95, -5012.2]];
  for (const f of k.faces(bx)) {
    const E = f.n[0] > 0.9 && f.a[1] + f.b[1] > -10032, S = f.n[1] > 0.9;
    if (E || S) {
      const hs = S ? [] : [...row(2.5, f.len - 3, 2, 1.1, 17.2, 18.6), ...row(2.5, f.len - 3, 2, 1.1, 18.8, 20.3)];
      windows(k, f, 'metal', 0, f.len, 15, HB, hs, br, { r: 0.3, nu: 1, nv: 1, col: rgb(62, 88, 80), inner: br });
      const g = row(0.8, f.len - 0.6, 3, f.len / 3 - 1, 8.4, 14.4), q = [0, 1].map((j) => row(0.8, f.len - 0.6, 3, f.len / 3 - 1.6, 1 + j * 3.7, 3.2 + j * 3.7)).flat();
      windows(k, f, 'metal', 0, f.len, 0, 15, [...g, ...q], W, { r: 0.4, nu: 2, nv: 3, col: rgb(62, 92, 86), inner: WI });
    } else { const c = Math.floor(f.len / 4), hs = [0, 1, 2, 3, 4].map((j) => row(1, f.len - 1, c, 1.8, 2 + j * 4, 4 + j * 4)).flat(); windows(k, f, 'metal', 0, f.len, 0, HB, hs, W, { r: 0.2, nu: 2, nv: 1, col: rgb(66, 88, 86), inner: WI }); }
  }
  k.roof('metal', bx, HB, 0.5, 0.3, br, roofG);
  // ---- the stone wing: four storeys over tall posts, two terraces stepping back from the street
  const st = rgb(142, 140, 132), S = L(st, 1.1, 0.75), SI = L(shade(st, 0.7)), pn = rgb(62, 90, 86);
  const A: V2 = [305, -4979.3], B: V2 = [307.85, -5006.35], C: V2 = [286.35, -5008.7], D: V2 = [283.35, -4981.5], f0 = new Face(k, D, A), f1 = new Face(k, A, B), f2 = new Face(k, B, C), f3 = new Face(k, C, D);
  const Y = [5.6, 9.2, 12.8, 16.4], T = 16.9, T2 = 20.6;
  for (const f of [f0, f1, f3, f2]) {
    const c = Math.max(3, Math.round(f.len / 3.7)), hs: Hole[] = [];
    for (let j = 0; j < 3; j++) hs.push(...row(1, f.len - (f === f1 ? 6 : 1), c, 2.5, Y[j] + 1.2, Y[j] + 2.9));
    if (f === f1) for (let j = 0; j < 3; j++) hs.push(...row(f.len - 5, f.len - 1, 2, 0.9, Y[j] + 1.3, Y[j] + 2.3));
    const front = f === f1 || f === f0, m = 6, tall = row(1, f.len - 5, m, (f.len - 6) / m - 0.9, 0.5, 4.9);
    windows(k, f, 'stone', 0, f.len, 0, T, [...hs, ...(front ? tall : row(1, f.len - 1, c, 2, 1.4, 3.6))], S, { r: 0.3, nu: 2, nv: 1, col: pn, inner: SI });
    if (front) k.detail(() => { for (const h of [tall[0], ...tall]) { const u = h === tall[0] ? h.u0 - 0.45 : h.u1 + 0.45; f.box('stone', u - 0.3, u + 0.3, 0, 5.4, 0, 0.5, S); } });
  }
  k.roof('stone', [A, B, C, D], T, 0.9, 0.35, S, L(rgb(128, 92, 78)));
  // the fifth storey keeps back 6 m from the south and 3 m from the west; a planted roof with a stair house over it
  const u5: V2[] = [f1.xz(6, 0), B, C, f3.xz(f3.len - 6, 0)].map((p, i) => (i > 1 ? [p[0] + 3, p[1] + (i === 2 ? 0 : 0.3)] : p) as V2);
  for (const f of k.faces(u5)) { const c = Math.round(f.len / 3.4); windows(k, f, 'stone', 0, f.len, T - 0.9, T2, row(0.8, f.len - 0.8, c, 2.6, T + 0.4, T + 2.4), S, { r: 0.3, nu: 2, nv: 1, col: pn, inner: SI }); }
  k.roof('stone', u5, T2, 0.7, 0.35, S, L(rgb(112, 98, 76)));
  f1.box('stone', f1.len - 9, f1.len - 0.05, T2 - 0.7, 25.2, -11, -0.05, S);
  k.cap('stone', [f1.xz(f1.len - 9, -0.05), f1.xz(f1.len, -0.05), f1.xz(f1.len, -11), f1.xz(f1.len - 9, -11)], 25.22, roofG);
  k.detail(() => {
    rail(k, f1, [[8, T2, -0.3], [f1.len - 9, T2, -0.3]], 0.9, L(rgb(110, 84, 62)), 3, 1.6);
    for (let i = 0; i < 9; i++) { const p = f1.xz(8 + i * 1.1, -1.1 - (i % 3) * 0.3); k.shrub(p[0], T2 + (i % 4) * 0.1, p[1], 0.75, i); }
    for (let i = 0; i < 4; i++) cooler(f1, 11 + i * 1.3, T2 - 0.7, -3.4, true);
  });
  // names on the wing and over the canopy
  k.detail(() => {
    f0.letters('eunpyeong_gu', f0.len * 0.4, T - 1.25, 0.8, { col: rgb(62, 70, 78), d: 0.05, t: 0.1, day: 0.02, night: 0.6 });
    s.letters('eunpyeong_gu', 14, 6.1, 0.95, { col: rgb(62, 70, 78), d: 0.05, t: 0.1, day: 0.02, night: 0.6 });
  });
  roofGear(k, f3, 16, -8, HB, 3);
}

/** The council's hall: a white sheet folded over a box of black glass on posts, a glass shaft beside it with balconies between. */
export function guHall(k: Kit) {
  const H = 32.6, Y0 = 4.6, HG = 27.4, a: V2 = [377.55, -5004.85], b: V2 = [399.1, -5001.25], c: V2 = [401.65, -5023.3], d: V2 = [379.85, -5025.85], s = new Face(k, a, b), e = new Face(k, b, c), n = new Face(k, c, d), w = new Face(k, d, a), Ls = s.len;
  const metal = L(rgb(146, 150, 150)), sheet = [[0, 0], [2.6, 0], [2.6, Y0], [4.8, Y0], [4.8, 10.6], [0, 10.6]] as V2[];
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
  // posts, the soffit and the dark lobby behind
  for (const u of [Ls - 1, Ls - 7, Ls - 13]) { const p = s.xz(u, -0.8); k.tube('metal', p[0], p[1], 0.35, 0, Y0, W, 12); }
  k.quad('metal', s.at(2.6, Y0, -5), s.at(Ls, Y0, -5), s.at(Ls, Y0, 0), s.at(2.6, Y0, 0), W);
  s.glass(2.6, Ls, 0.1, Y0, -5, { nu: 10, nv: 2, col: rgb(48, 60, 60), line: 0.05, use: 3 });
  // east, north
  e.rect('metal', 0, e.len, HG, H, 0, W), e.glass(0, e.len, Y0, HG, 0, { nu: 15, nv: 14, col: black, line: 0.03, use: 0 }), e.wall('metal', 5, e.len, 0, Y0, row(6, e.len - 1, 4, 2.6, 1, 3.4), W);
  for (const h of row(6, e.len - 1, 4, 2.6, 1, 3.4)) e.reveal('metal', h, 0.2, WI), e.glass(h.u0, h.u1, h.y0, h.y1, -0.2, { nu: 2, nv: 1, col: rgb(60, 80, 78), use: 0 });
  windows(k, n, 'metal', 0, n.len, 0, H, [0, 1, 2, 3, 4, 5, 6].map((j) => row(0.8, n.len - 0.8, 6, 2, 1.4 + j * 4.1, 3.4 + j * 4.1)).flat(), W, { r: 0.2, nu: 2, nv: 1, col: rgb(60, 82, 80), inner: WI });
  // west, toward the yard: glass between white floors with balconies
  w.glass(0, w.len, 0.2, H - 4, 0, { nu: 14, nv: 14, col: rgb(54, 80, 80), line: 0.03, use: 0 }), w.rect('metal', 0, w.len, H - 4, H, 0, W);
  cutWall(k, w, 'metal', w.len - 3, w.len, 0, 10.6, [], W, 0.1, W, 0.05);
  k.roof('metal', [a, b, c, d], H, 0.7, 0.35, W, roofG);
  k.detail(() => { for (let i = 0; i < 3; i++) for (const u of [2, 12]) slab(k, [s.at(u, H - 0.2, -4 - i * 4), s.at(u + 8.4, H - 0.2, -4 - i * 4), s.at(u + 8.4, H + 1, -7.4 - i * 4), s.at(u, H + 1, -7.4 - i * 4)], L(rgb(30, 42, 66), 1, 0.6)); });
  // the shaft of dark glass in fine white lines
  const HS = 29.4, sh: V2[] = [[369.3, -5009.2], [374.35, -5009.45], [376.6, -5017], [377.7, -5028.5], [371.25, -5029.05], [369.4, -5017.1]];
  for (const f of k.faces(sh)) {
    f.glass(0, f.len, 3.6, HS, 0, { nu: Math.max(1, Math.round(f.len / 1.3)), nv: 20, col: rgb(40, 68, 74), line: 0.02, use: 0 });
    f.glass(0, f.len, 0.1, 3.6, -0.1, { nu: Math.max(1, Math.round(f.len / 1.5)), nv: 1, col: rgb(60, 78, 78), line: 0.06, use: 3 });
    k.detail(() => { for (let i = 1; i < 20; i++) { const y = 3.6 + ((HS - 3.6) * i) / 20; f.rect('metal', 0, f.len, y - 0.045, y + 0.045, 0.05, L(rgb(148, 156, 156))); } });
  }
  k.roof('metal', sh, HS, 0.6, 0.3, W, roofG);
  const q = new Face(k, [374.2, -5007.9], [377.9, -5007.6]);
  for (const y of [3.6, 8.2, 12.4, 20.6, 25]) { q.box('metal', y > 8 && y < 13 ? -4.6 : -0.6, q.len, y - 0.35, y, -2, y > 8 && y < 13 ? 2.6 : 0.6, W, true); if (y < 13 && y > 8) k.detail(() => rail(k, q, [[-4.6, y, 2.5], [q.len, y, 2.5]], 1.05, metal, 4, 1.3)); }
}
