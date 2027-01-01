// 은평: the district office on 은평로: the long glass house, the stone wing before it, the yard with its pines between them.
import { ball } from '../../indoors';
import { Face, rgb, rng, shade, type Hole, type Kit, type Look, type V2, type V3 } from '../../kit';
import { fitOut } from '../../trades';
import { bench, cctv, chair, chamber, cooler, DARK, flag, In, L, landOf, louvre, notice, pipe, plant, rack, rail, roofGear, row, strip, who, windows } from './parts';

/** The ground of the yard over the floor point (the game's land). */
const land = landOf(300, -5040, [[-0.18, 0.33, 0.79, 1.19, 1.51], [-0.34, 0.05, 0.45, 0.77, 1.03], [-0.44, -0.08, 0.25, 0.53, 0.75], [-0.46, -0.12, 0.17, 0.43, 0.65], [-0.36, -0.06, 0.17, 0.41, 0.63]]);

const white = rgb(158, 160, 160), W = L(white, 1.2, 0.6), WI = L(shade(white, 0.65)), green = rgb(112, 140, 134), roofG = L(rgb(50, 86, 72));

const slab = (k: Kit, p: V3[], l: Look) => k.quad('metal', p[0], p[1], p[2], p[3], l);

/** Outlines from the map; storeys counted and heights shared out from a photograph from the air and one from the hall's upper floor. */
export function office(k: Kit) {
  // ---- the long house: pale green glass in a white frame
  const s = new Face(k, [312.2, -5021.75], [361.75, -5016.35]), Ls = s.len, H = 30.6, P = 7.6, FL = (H - 1.1 - P) / 6;
  const fr = { u0: 0.8, u1: Ls - 6.4, y0: P, y1: H - 1.1 }, boxes: Hole[] = Array.from({ length: 6 }, (_, i) => ({ u0: Ls - 4.9, u1: Ls - 1.3, y0: P + i * FL + 0.75, y1: P + (i + 1) * FL - 0.35 }));
  const F = 0.95, lobby: Hole[] = [{ u0: 6, u1: 22, y0: F, y1: 5.6 }, ...row(23.2, Ls - 7, 6, 2.9, F + 0.45, 5.6)];
  s.wall('metal', 0, Ls, -0.6, H, [fr, ...boxes, ...lobby], W);
  for (const h of [fr, ...boxes, ...lobby]) s.reveal('metal', h, 0.45, WI);
  for (const h of boxes) s.glass(h.u0, h.u1, h.y0, h.y1, -0.4, { nu: 3, nv: 2, col: green, line: 0.05, use: 0 });
  const n = 36;
  for (let i = 0; i < 5; i++) {
    const y = P + i * FL;
    s.glass(fr.u0, fr.u1, y, y + FL * 0.38, -0.4, { nu: n, nv: 1, col: shade(green, 1.55), line: 0.03, dark: false, use: -1 });
    s.glass(fr.u0, fr.u1, y + FL * 0.38, y + FL, -0.4, { nu: n, nv: 1, col: shade(green, 0.55), line: 0.03, dark: false, use: 0 });
    k.detail(() => s.box('metal', fr.u0, fr.u1, y - 0.06, y + 0.06, -0.4, -0.22, L(rgb(152, 160, 156))));
  }
  // the top storey stands back between piers, under the eaves
  const y5 = P + 5 * FL;
  s.glass(fr.u0, fr.u1, y5, fr.y1, -1.6, { nu: n, nv: 2, col: shade(green, 0.7), line: 0.04, use: 0 });
  k.quad('metal', s.at(fr.u0, y5, -0.4), s.at(fr.u1, y5, -0.4), s.at(fr.u1, y5, -1.6), s.at(fr.u0, y5, -1.6), W);
  k.quad('metal', s.at(fr.u0, fr.y1, -1.6), s.at(fr.u1, fr.y1, -1.6), s.at(fr.u1, fr.y1, 0), s.at(fr.u0, fr.y1, 0), WI);
  for (let i = 1; i < 9; i++) { const u = fr.u0 + ((fr.u1 - fr.u0) * i) / 9; s.box('metal', u - 0.25, u + 0.25, y5, fr.y1, -0.7, -0.05, W); }
  s.box('metal', -0.2, Ls + 0.2, H - 0.35, H, 0, 0.7, W);
  k.detail(() => { // vents that stand ajar, here and there
    const R = rng(52), w = (fr.u1 - fr.u0) / n;
    for (let i = 0; i < 26; i++) { const u = fr.u0 + w * Math.floor(R() * n), y = P + Math.floor(R() * 5) * FL + FL * 0.44, a = s.at(u + 0.04, y + 1.15, -0.36), b = s.at(u + w - 0.04, y + 1.15, -0.36), c = s.at(u + w - 0.04, y, 0.05), e = s.at(u + 0.04, y, 0.05); k.quad('glass', e, c, b, a, { col: shade(green, 0.9), aux: [0, 0, 0] }), k.bar('metal', e, c, 0.05, 0.05, L(rgb(150, 158, 154))); }
  });
  // ---- the ground floor is one long hall of counters, seen through the whole front
  for (const h of lobby) s.pane(h.u0, h.u1, h.y0, h.y1, -0.42, 0.12, 1.15);
  k.detail(() => {
    const fr2 = L(rgb(96, 102, 102)), cream = rgb(212, 196, 164), oak = rgb(176, 138, 94), D0 = -0.5, D1 = -10.5, C = 5.9, U0 = 3.2, U1 = Ls - 6.2;
    for (const h of lobby) { const m = h === lobby[0] ? 10 : 2; for (let i = 0; i <= m; i++) { const u = h.u0 + ((h.u1 - h.u0) * i) / m; s.box('metal', u - 0.035, u + 0.035, h.y0, h.y1, -0.48, -0.34, fr2); } for (const y of [h.y0 + 0.03, F + 2.5, h.y1 - 0.03]) s.box('metal', h.u0, h.u1, y - 0.035, y + 0.035, -0.48, -0.34, fr2); }
    for (const u of [12.4, 14]) { for (const e of [-0.1, 0.1]) s.box('metal', u + e - 0.015, u + e + 0.015, F + 0.75, F + 1.6, -0.34, -0.28, L(rgb(176, 178, 178))); s.box('metal', u - 0.8, u + 0.8, F + 2.4, F + 2.62, -0.34, -0.2, L(rgb(70, 74, 76))); }
    chamber(k, s, U0, U1, F, C, D0, D1, cream, rgb(168, 152, 122), rgb(226, 218, 202));
    // ceiling: sunk fields of wood with lamps in them
    for (let i = 0; i < 6; i++) { const u = U0 + 2.2 + i * 6.6, y = C - 0.012, q = (a: number, b: number, c: number, d: number, l: Look, v = y) => k.quad('inn', s.at(a, v, d), s.at(b, v, d), s.at(b, v, c), s.at(a, v, c), l); q(u, u + 4.4, -1.6, -4.8, In(rgb(150, 110, 70), 2)); for (const e of [0.8, 2.2, 3.6]) for (const d of [-2.4, -4]) q(u + e - 0.11, u + e + 0.11, d + 0.11, d - 0.11, In(rgb(255, 236, 204), 2, 2.6), y - 0.01); strip(k, s.at(u, C - 0.05, -6.9), s.at(u + 5, C - 0.05, -6.9), 0.14), strip(k, s.at(u, C - 0.05, -8.8), s.at(u + 5, C - 0.05, -8.8), 0.14); }
    // the long counter of slats, its white band of window names above, square posts, clerks behind and people before
    const A = 6.2, B = 40.2, K = -6;
    s.box('inn', A, B, F, F + 1.02, K - 0.6, K, In(shade(oak, 0.82), 4)); for (let i = 0; i < 6; i++) s.box('inn', A, B, F + 0.12 + i * 0.15, F + 0.2 + i * 0.15, K, K + 0.03, In(oak, 4));
    s.box('inn', A - 0.05, B + 0.05, F + 1.02, F + 1.08, K - 0.7, K + 0.12, In(rgb(226, 222, 212), 4)), s.box('inn', A, B, F + 2.7, F + 3.32, K - 0.15, K, In(rgb(226, 230, 226), 4)), s.rect('inn', A, B, F + 3.32, C, K - 0.05, In(rgb(222, 212, 192), 4));
    for (let i = 0; i < 8; i++) s.pic('eunpyeong_desk', A + 0.15 + i * 4.24, A + 4.1 + i * 4.24, F + 2.76, F + 3.26, K + 0.01, 0.55, 4);
    for (let i = 0; i <= 5; i++) { const u = A + ((B - A) * i) / 5; s.box('inn', u - 0.3, u + 0.3, F, C, K - 1.2, K - 0.6, In(rgb(206, 182, 140), 4)); }
    for (let i = 0; i < 11; i++) { const u = 7.6 + i * 3.05; s.box('inn', u + 0.35, u + 0.85, F + 1.15, F + 1.5, K - 0.5, K - 0.46, In(rgb(46, 48, 52), 4)), s.box('inn', u - 0.3, u + 0.1, F + 1.08, F + 1.12, K - 0.3, K - 0.05, In(rgb(240, 240, 236), 4)); if (i % 3 !== 2) who(k, s, u, F, K - 1.05 - 0.5 * (i % 2), 0.1 * (i % 3) - 0.1, i % 3 === 0, 5); if (i % 4 === 1) plant(k, s.at(u + 1.3, F + 1.08, K - 0.3), 0.5, 800 + i, 7, 2); }
    for (const [u, sit] of [[7.4, 1], [16.9, 0], [26, 1], [32.1, 0]] as const) { if (sit) chair(k, s, u, F, K + 0.85, Math.PI, rgb(206, 166, 78), 4); who(k, s, u, F, K + (sit ? 0.85 : 0.5), Math.PI, !!sit, 4); }
    for (const u of [13.6, 29.4]) s.pic('eunpyeong_call', u - 0.55, u + 0.55, F + 1.75, F + 1.75 + 1.1 / k.page.at('eunpyeong_call').w, K - 0.1, 0.9, 4);
    s.box('inn', 11.1, 11.6, F, F + 1.25, -3.4, -3, In(rgb(70, 92, 110), 2)), s.box('inn', 11.14, 11.56, F + 0.85, F + 1.15, -3, -2.97, In(rgb(206, 226, 232), 2, 0.9));
    // a tub of flowers in the middle, planting and a long seat below the windows with people waiting
    { const p = s.at(17.4, F, -3.3); k.tube('inn', p[0], p[2], 0.42, p[1], p[1] + 0.62, In(rgb(196, 176, 138), 2), 14), ball(k, 'inn', [p[0], p[1] + 0.62, p[2]], 0.5, In(rgb(84, 108, 66), 2), 10, 0.45); for (let i = 0; i < 16; i++) { const a = i * 2.4, q = 0.12 + 0.34 * ((i % 4) / 4); ball(k, 'inn', [p[0] + Math.cos(a) * q, p[1] + 0.87 - q * 0.22, p[2] + Math.sin(a) * q], 0.07, In([rgb(172, 118, 142), rgb(206, 178, 188), rgb(150, 92, 120)][i % 3], 2), 5); } }
    s.box('inn', 23.4, U1 - 0.3, F, F + 0.44, -1.75, -1.3, In(oak, 1)), s.box('inn', 23.4, U1 - 0.3, F, F + 0.62, -1.3, -0.75, In(rgb(190, 166, 122), 1)); for (let i = 0; i < 11; i++) plant(k, s.at(24.2 + i * 1.75, F + 0.6, -1), 0.75 + 0.3 * (i % 3), 830 + i, 9, 2);
    for (const u of [25.4, 28.2, 35.4]) who(k, s, u, F, -1.55, Math.PI, true, 1.4); who(k, s, 20.6, F, -2.6, -1.2, false, 2);
    for (const [id, u, w] of [['eunpyeong_hours', 7.2, 0.7], ['eunpyeong_event', 20.9, 0.7]] as const) { const q = k.page.at(id); s.pic(id, u - w / 2, u + w / 2, F + 1, F + 1 + w / q.w, -0.33, 0.05, 0.1, 'sign'); }
  });
  // the fan of a glass canopy on thin masts, broad steps, a ramp along the wall with its rails
  const c = [7.5, 11, 14.5, 18, 21.5].map((u, i) => ({ u, y: 4.9 + [0, 0.5, 0.7, 0.5, 0][i] }));
  for (let i = 0; i < 4; i++) k.quad('pane', s.at(c[i].u, c[i].y - 0.5, 5), s.at(c[i + 1].u, c[i + 1].y - 0.5, 5), s.at(c[i + 1].u, c[i + 1].y, 0), s.at(c[i].u, c[i].y, 0), { col: [1, 1, 1], aux: [0.3, 1, 0] });
  const gr = L(rgb(142, 140, 134), 1.2, 0), R0 = 23, R1 = 36, yr = (u: number) => { const t = (u - R0) / (R1 - R0), p = s.xz(R1, 1); return F + (land(p[0], p[1]) + 0.05 - F) * t; };
  for (let i = 0; i < 5; i++) s.box('stone', 5.4, 23, -0.6, F - 0.02 - i * 0.18, i ? 1.5 + i * 0.34 : -0.45, 1.84 + i * 0.34, gr, true);
  k.quad('conc', s.at(R0, yr(R0), 1.6), s.at(R1, yr(R1), 1.6), s.at(R1, yr(R1), 0), s.at(R0, yr(R0), 0), L(rgb(136, 134, 128), 0.6, 0.6)), k.quad('stone', s.at(R0, -0.6, 1.6), s.at(R1, -0.6, 1.6), s.at(R1, yr(R1), 1.6), s.at(R0, yr(R0), 1.6), gr);
  k.detail(() => {
    const st = L(rgb(150, 154, 154));
    for (const p of c) k.bar('metal', s.at(p.u, p.y - 0.55, 5), s.at(p.u, p.y - 0.05, 0), 0.1, 0.22, st);
    for (let i = 0; i < 4; i++) for (const t of [0.02, 0.5, 0.98]) k.bar('metal', s.at(c[i].u, c[i].y - 0.52 * t, 5 * t), s.at(c[i + 1].u, c[i + 1].y - 0.52 * t, 5 * t), 0.06, 0.06, st);
    for (const u of [9, 14.5, 20]) { const p = s.xz(u, 4.2); k.tube('metal', p[0], p[1], 0.09, land(p[0], p[1]) - 0.1, 4.9 + (u === 14.5 ? 0.25 : -0.15), st, 10); }
    for (const u of [10, 14.5, 19]) k.box('lamp', ...s.at(u, 4.62, 1.2), 0.18, 0.06, 0.18, 0, { col: rgb(255, 238, 210), aux: [0.2, 1.8, 0] });
    k.bar('metal', s.at(38, 0.2, 1.2), s.at(42.5, 7.2, 0.4), 0.45, 0.35, W);
    rail(k, s, [[R0 + 0.1, yr(R0), 1.5], [R1, yr(R1), 1.5]], 0.95, st, 3, 1.3), rail(k, s, [[5.5, F, 0.2], [5.5, F, 1.5], [5.5, 0, 3.1]], 0.95, st, 2, 1.3);
    for (const u of [11, 17]) { k.bar('metal', s.at(u, F + 0.9, 1.3), s.at(u, 0.95, 3.2), 0.05, 0.05, st); for (const [d, y] of [[1.35, F], [3.15, 0.05]]) k.bar('metal', s.at(u, y, d), s.at(u, y + 0.9, d), 0.045, 0.045, st); }
    for (let i = 0; i < 16; i++) for (let j = 0; j < 2; j++) s.box('conc', 11.6 + i * 0.18, 11.7 + i * 0.18, F - 0.01, F, 0.95 + j * 0.16, 1.05 + j * 0.16, L(rgb(168, 138, 62)));
  });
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
      windows(k, f, 'metal', 0, f.len, -0.6, 15, [...g, ...q], W, { r: 0.4, nu: 2, nv: 3, col: rgb(62, 92, 86), inner: WI });
      if (E) k.detail(() => { f.box('metal', 0.4, f.len - 0.4, 7.9, 8.1, 0, 0.35, W), pipe(k, f, 0.35, -0.5, 15, L(rgb(150, 152, 150))); for (const h of g) for (let i = 1; i < 4; i++) f.box('metal', h.u0, h.u1, h.y0 + i * 1.5 - 0.04, h.y0 + i * 1.5 + 0.04, -0.4, -0.25, L(rgb(140, 150, 146))); });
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
    const front = f === f1 || f === f0, m = 6, tall = row(1, f.len - 5, m, (f.len - 6) / m - 0.9, 0.12, 4.9);
    const all = [...hs, ...(front ? [] : row(1, f.len - 1, c, 2, 1.4, 3.6))];
    f.wall('stone', 0, f.len, -1, T, [...all, ...(front ? tall : [])], S);
    for (const h of all) f.reveal('stone', h, 0.3, SI), f.glass(h.u0, h.u1, h.y0, h.y1, -0.3, { nu: h.u1 - h.u0 > 1.2 ? 3 : 1, nv: 1, col: pn, line: 0.05, use: 0 }), k.detail(() => f.box('stone', h.u0 - 0.05, h.u1 + 0.05, h.y0 - 0.09, h.y0, -0.02, 0.07, SI));
    if (front) { for (const h of tall) f.reveal('stone', h, 0.35, SI), f.pane(h.u0, h.u1, h.y0, h.y1, -0.35, 0.12, 1.1); k.detail(() => { for (const h of tall) { for (const u of [h.u0 + 0.03, (h.u0 + h.u1) / 2, h.u1 - 0.03]) f.box('metal', u - 0.03, u + 0.03, h.y0, h.y1, -0.41, -0.29, L(rgb(86, 92, 92))); for (const y of [h.y0 + 0.03, 1.1, 2.6, h.y1 - 0.03]) f.box('metal', h.u0, h.u1, y - 0.03, y + 0.03, -0.41, -0.29, L(rgb(86, 92, 92))); } }); }
    if (front) k.detail(() => { for (let i = 0; i <= tall.length; i++) { const u = i ? tall[i - 1].u1 + 0.45 : tall[0].u0 - 0.45; f.box('stone', u - 0.3, u + 0.3, -1, 5.4, 0, 0.5, S); } f.box('stone', 0.2, f.len - 4.6, 5.4, 5.62, 0, 0.6, S, true); });
  }
  k.detail(() => {
    // its ground floor: a green lounge toward the yard, offices toward the road
    fitOut(k, f0, 0.8, f0.len - 5.4, 0.05, 5.2, -0.42, ['bank', 'office'], 61);
    const f = f1, N = f.len - 4.8, y = 0.08, Q = -5.1, terra = rgb(150, 72, 48), teal = rgb(62, 108, 110), R = rng(314);
    chamber(k, f, 0.7, N, y, 5.3, -0.45, Q, rgb(204, 198, 186), rgb(150, 144, 134), rgb(122, 116, 106));
    for (let i = 0; i < 46; i++) f.box('inn', 0.9 + i * 0.16, 0.98 + i * 0.16, y, 4.2, Q + 0.02, Q + 0.07, In(rgb(132, 88, 56), 4));
    f.letters('eunpyeong_lounge', 4.6, 2.9, 0.62, { col: rgb(250, 248, 240), d: Q + 0.09, t: 0.05, day: 0.6, night: 0.9 });
    f.box('inn', 1, 7.8, y, y + 0.42, Q + 0.1, Q + 1.5, In(terra, 3)), f.box('inn', 9.2, 12, y, y + 0.42, -1.5, -0.7, In(terra, 1)); for (let i = 0; i < 15; i++) plant(k, f.at(1.4 + i * 0.43, y + 0.38, Q + 0.4 + R() * 0.9), 0.9 + R() * 0.9, 900 + i, 9, 2.4); for (let i = 0; i < 6; i++) plant(k, f.at(9.5 + i * 0.44, y + 0.38, -1.1), 0.7 + R() * 0.3, 920 + i, 9, 1.8);
    // umbrellas of pale cloth under the ceiling, a line of light between them
    for (let i = 0; i < 22; i++) { const u = 1.4 + (i % 11) * 1.8 + R() * 0.3, d = i < 11 ? -1.5 : -3.5, h = 4.3 + R() * 0.25, c = [rgb(188, 196, 138), rgb(150, 184, 182), rgb(206, 196, 128), rgb(176, 200, 196)][i % 4], P2 = (a: number, rr: number, yy: number) => f.at(u + Math.cos(a) * rr, yy, d + Math.sin(a) * rr); if (u > N - 0.8) continue; for (let j = 0; j < 8; j++) { const a = (j * 6.2832) / 8, b = a + 0.7854; k.tri('inn', P2(a, 0.55, h), P2(b, 0.55, h), f.at(u, h + 0.3, d), In(shade(c, 0.86 + 0.14 * (j % 2)), 2, 0.15)), k.tri('inn', P2(b, 0.55, h), P2(a, 0.55, h), f.at(u, h + 0.28, d), In(shade(c, 0.8 + 0.14 * (j % 2)), 2, 0.15)); } }
    strip(k, f.at(1, 5.1, -2.5), f.at(N - 0.4, 5.1, -2.5), 0.12);
    // a corner framed in blue-green steel, tables, people
    for (const u of [14.2, 17.6, N - 0.3]) f.box('inn', u - 0.05, u + 0.05, y, 3.1, -3.2, -3.1, In(teal, 2)); f.box('inn', 14.2, N - 0.3, 3, 3.1, -3.2, -3.1, In(teal, 2)), f.rect('inn', 14.2, N - 0.1, y, 3, Q + 0.03, In(rgb(170, 112, 68), 4)), f.letters('eunpyeong_rest', 15.9, 2.55, 0.34, { col: rgb(250, 248, 240), d: -3.08, t: 0.03, day: 0.5, night: 0.9 });
    for (const [u, d] of [[14.9, -4.2], [18.6, -4.2], [13.2, -2], [16.6, -1.7], [19.8, -1.8]]) { f.box('inn', u - 0.45, u + 0.45, y + 0.7, y + 0.74, d - 0.35, d + 0.35, In(rgb(214, 196, 150), 2)), f.box('inn', u - 0.04, u + 0.04, y, y + 0.7, d - 0.04, d + 0.04, In(rgb(80, 82, 84), 2)); for (const q of [-0.75, 0.75]) chair(k, f, u + q, y, d, q < 0 ? 1.57 : -1.57, rgb(196, 158, 62), 2); if (u !== 13.2 && u !== 19.8) who(k, f, u - 0.75, y, d, 1.57, true, 2); }
    who(k, f, 8.6, y, -2.9, 1.2, false, 2);
    for (const q of [f0, f1]) pipe(k, q, q.len - 0.5, -0.5, T, L(rgb(146, 146, 140))), cctv(q, q.len - 1.4, 4.6);
    louvre(f1, f1.len - 4.2, f1.len - 2.6, 3.6, 4.5, L(rgb(120, 120, 114)));
    { const a = f1.len - 3.4; f1.box('metal', a - 0.55, a + 0.55, 0, 2.3, 0, 0.04, L(rgb(92, 98, 98))), f1.box('metal', a + 0.35, a + 0.42, 0.95, 1.1, 0.04, 0.1, L(rgb(176, 178, 178))), f1.box('stone', a - 0.8, a + 0.8, 2.5, 2.62, 0, 0.8, S, true); }
    notice(k, f1, 'eunpyeong_plan', f1.len - 1.6, 1.1, 0.9, 0.05, 0.2), notice(k, f0, 'eunpyeong_hours', f0.len - 3, 1.2, 0.9, 0.05, 0.1);
  });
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
    { const p = f1.xz(10.5, -2.6); k.pine(p[0], T2 - 0.5, p[1], 3.4, 12); for (let i = 0; i < 7; i++) { const q = f1.xz(1.2 + (i % 2) * 1.1, -2 - i * 2.5); k.shrub(q[0], T - 0.5, q[1], 0.8, 40 + i); } }
  });
  // names on the wing and over the canopy
  k.detail(() => {
    f0.letters('eunpyeong_gu', f0.len * 0.4, T - 1.25, 0.8, { col: rgb(62, 70, 78), d: 0.015, t: 0.06, day: 0.02, night: 0.6 });
    s.letters('eunpyeong_gu', 14, 6.2, 0.95, { col: rgb(62, 70, 78), d: 0.015, t: 0.06, day: 0.02, night: 0.6 }), s.letters('eunpyeong_civil', 19.6, 6.3, 0.34, { col: rgb(62, 70, 78), d: 0.015, t: 0.03, day: 0.02, night: 0.6 });
    s.wash(4, 24, 5.65, 7.5, 0.02, rgb(70, 66, 56));
    for (const u of [2.2, Ls - 5.8]) cctv(s, u, 5.2); pipe(k, e, 0.5, -0.4, H - 0.5, L(rgb(150, 152, 150))); louvre(e, 3, 5.4, 1.2, 2.6, L(rgb(140, 144, 142)));
  });
  roofGear(k, f3, 16, -8, HB, 3);
  yard(k, s);
}

/** Between the houses: paving before the steps, pines in round beds, flags, lamps, stalls, seats. Its plan is 어림 but for the pines and the parked rows. */
function yard(k: Kit, s: Face) {
  const at = (x: number, z: number, up = 0): V3 => [x, land(x, z) + up, z], g = (u: number, d: number, up = 0): V3 => { const p = s.xz(u, d); return at(p[0], p[1], up); }, pv = L(rgb(134, 131, 124), 0.6, 0.3), line = L(rgb(178, 178, 172)), gr = L(rgb(146, 143, 136), 1, 0);
  for (let i = 0; i < 12; i++) for (let j = 0; j < 2; j++) { const a = 1 + i * 3.9, b = a + 3.9, d = 7.4 - j * 2.6, c = d - 2.6; k.quad('conc', g(a, d, 0.05), g(b, d, 0.05), g(b, c, 0.05), g(a, c, 0.05), pv); }
  for (let i = 0; i < 12; i++) { const a = 1 + i * 3.9; k.bar('stone', g(a, 7.48, 0.02), g(a + 3.9, 7.48, 0.02), 0.16, 0.14, gr); }
  k.detail(() => {
    const beds: [number, number, number, number, number][] = [[352, -4998.5, 8.6, 1.7, 21], [340.5, -4993, 8, 1.6, 22], [357.5, -4987, 9, 1.8, 23], [329, -4990, 7.4, 1.5, 24], [349, -4980.5, 7.6, 1.5, 25]];
    for (const [x, z, h, r, seed] of beds) {
      const y = land(x, z), ring = Array.from({ length: 18 }, (_, i): V2 => [x + Math.cos((i * 6.2832) / 18) * (r - 0.18), z + Math.sin((i * 6.2832) / 18) * (r - 0.18)]);
      k.tube('stone', x, z, r, y - 0.3, y + 0.4, gr, 18), k.cap('conc', ring, y + 0.42, L(rgb(84, 74, 58), 0, 0)), k.pine(x, y + 0.4, z, h, seed), seed % 2 && k.pine(x + 0.5, y + 0.4, z - 0.6, h * 0.72, seed + 40);
      for (let i = 0; i < 7; i++) { const a = i * 0.9 + seed; k.shrub(x + Math.cos(a) * r * 0.62, y + 0.35, z + Math.sin(a) * r * 0.62, 0.34 + 0.1 * (i % 3), seed * 9 + i); }
    }
    // rows of stalls, painted
    for (const [x0, z0, n] of [[316, -5003, 9], [316, -4984, 4]] as const) { for (let i = 0; i <= n; i++) { const x = x0 + i * 2.5; k.quad('conc', at(x - 0.06, z0 + 5, 0.05), at(x + 0.06, z0 + 5, 0.05), at(x + 0.06, z0, 0.05), at(x - 0.06, z0, 0.05), line); if (i < n) for (const q of [0.75, 1.75]) k.bar('conc', at(x + q - 0.3, z0 + 0.7, 0.08), at(x + q + 0.3, z0 + 0.7, 0.08), 0.14, 0.12, L(rgb(136, 126, 92))); } k.quad('conc', at(x0, z0 + 0.06, 0.05), at(x0 + n * 2.5, z0 + 0.06, 0.05), at(x0 + n * 2.5, z0 - 0.06, 0.05), at(x0, z0 - 0.06, 0.05), line); }
    // three flags by the steps; pots of flowers along the ramp, as in the photograph
    for (const [i, u] of [26, 28, 30].entries()) { const p = g(u, 6.4); flag(k, p[0], p[2], i === 1 ? 9.6 : 9, [rgb(206, 208, 206), rgb(214, 214, 210), rgb(196, 204, 206)][i], [rgb(56, 92, 74), rgb(150, 48, 52), rgb(54, 76, 120)][i], 0.5, p[1]); }
    for (let i = 0; i < 9; i++) { const p = g(24 + i * 1.35, 2.3), c = [rgb(112, 58, 50), rgb(134, 114, 66), rgb(122, 80, 58)][i % 3]; k.tube('conc', p[0], p[2], 0.34, p[1] - 0.05, p[1] + 0.48, L(c), 12), k.shrub(p[0], p[1] + 0.38, p[2], 0.36, 300 + i); for (let j = 0; j < 4; j++) ball(k, 'conc', [p[0] + Math.cos(j * 2.4) * 0.22, p[1] + 0.68 + 0.05 * (j % 3), p[2] + Math.sin(j * 2.4) * 0.22], 0.05, L(shade(c, 1.25)), 5); }
    for (const [u, d] of [[3, 6.9], [22.5, 6.9], [42, 6.9]]) { const p = g(u, d); k.tube('metal', p[0], p[2], 0.07, p[1], p[1] + 4.2, L(DARK), 9), k.tube('lamp', p[0], p[2], 0.2, p[1] + 4.2, p[1] + 4.55, { col: rgb(255, 232, 196), aux: [0.15, 1.9, 0] }, 12), k.tube('metal', p[0], p[2], 0.26, p[1] + 4.55, p[1] + 4.62, L(DARK), 12); }
    for (const u of [38, 41]) bench(k, s, u, 3.2, g(u, 3.2)[1], 1.8);
    { const p = g(43.6, 3.1); k.tube('metal', p[0], p[2], 0.2, p[1], p[1] + 0.8, L(rgb(120, 124, 122)), 12), k.tube('metal', p[0], p[2], 0.14, p[1] + 0.8, p[1] + 0.82, L(DARK), 12); }
    rack(k, s, 1.6, 2, 6, g(3, 2)[1], 0.35, 8);
    { const p = g(4, 5.4), f = new Face(k, s.xz(3.4, 5.4), s.xz(4.6, 5.4)); f.box('metal', 0, 1.2, p[1], p[1] + 2.3, -0.2, 0, L(rgb(58, 66, 68)), true); const q = k.page.at('eunpyeong_plan'), w = 1, h = Math.min(1.9, w / q.w); f.pic('eunpyeong_plan', 0.1, 1.1, p[1] + 2.15 - h, p[1] + 2.15, 0.012, 0.35, 0.1, 'sign'); }
    for (let i = 0; i < 8; i++) { const p = g(6 + i * 2.1, 7.2); k.tube('stone', p[0], p[2], 0.11, p[1] - 0.1, p[1] + 0.75, L(rgb(150, 148, 142), 0, 0), 10); }
  });
}
