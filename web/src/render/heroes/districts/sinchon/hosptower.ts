// The hospital's ward tower: a leaf of thirteen storeys bent towards the city, banded in cream metal and glass, a field of sun
// screens on its flat half, a deep eave with the name over it, open balconies at its point; it stands on round columns over the podium.
import { Face, inset, rgb, rng, type Kit, type V2 } from '../../kit';
import { bend, column, CREAM, DARK, FL, L, louvres, P, PANEL, POD, ribbon, run, SHADE, STEEL, TOP, WARD, WARDS } from './hosp';

/** Its front, seen from the south-west: straight for 50 m, then round to the point. */
const F0: V2 = [1307, -548], FLAT = 50;
export const FRONT: V2[] = [F0, ...bend([1346.4, -517.2], 36, 10, 53.5, 11)];
const TIP: V2 = [1408.6, -508.4], NW: V2 = [1312.8, -562.4];
/** Its back from the point to the western corner. */
const BACK: V2[] = [TIP, [1400.4, -517.6], [1391.6, -525.9], [1377, -537], [1363, -545], [1345, -550.6], [1319, -556.4], NW];
export const TOWER: V2[] = [...FRONT, ...BACK];
const winY = (j: number) => WARD + j * FL + 1.75, WH = 1.7, EAVE = WARD + WARDS * FL + 0.5;

export function wardTower(k: Kit) {
  const south = FRONT[FRONT.length - 1], W = PANEL, pale = L(CREAM, 1.5, 0), R = rng(5);
  // ---- the front: a band of panels and a band of glass to each storey
  const fr = run(k, FRONT);
  fr.forEach(([f, s], i) => {
    const flat = i === 0, a = flat ? 9 : 0; // (its first 9 m are a blank wall)
    for (let j = 0; j <= WARDS; j++) f.rect('metal', a, f.len, j ? winY(j - 1) + WH : WARD, j < WARDS ? winY(j) : EAVE, 0, W, s);
    for (let j = 0; j < WARDS; j++) ribbon(k, f, a + (flat ? (j > 1 && j < 12 ? 5 : 0) : 0), f.len, winY(j), winY(j) + WH, { deep: 0.2 });
    if (flat) {
      // the blank wall, the open balconies beside it
      f.box('metal', 0, a, WARD, TOP, -0.2, 0.25, L(CREAM, 1.5, 1.5));
      for (let j = 2; j < 12; j++) { const y = winY(j) - 0.55; f.rect('metal', a, a + 5, y, winY(j) + WH, -1.4, L(rgb(58, 66, 72), 1.25, 0)); k.quad('metal', f.at(a, y, 0), f.at(a + 5, y, 0), f.at(a + 5, y, -1.4), f.at(a, y, -1.4), L(SHADE)); k.detail(() => { f.box('metal', a, a + 5, y + 1.05, y + 1.1, -0.08, 0, L(STEEL)); for (let u = a + 0.5; u < a + 5; u += 0.55) f.box('metal', u - 0.015, u + 0.015, y, y + 1.05, -0.06, -0.03, L(STEEL)); }); }
      // ---- the sun screens: ten storeys of frames before the glass, two sloping blades in each
      const u0 = a + 5, n = 12, w = (f.len - u0 - 0.6) / n, y0 = WARD + 2 * FL - 0.35, y1 = WARD + 12 * FL + 0.35, d = 1.5;
      for (let i = 0; i <= n; i++) f.box('metal', u0 + i * w - 0.07, u0 + i * w + 0.07, y0, y1, 0.05, d, L(rgb(176, 176, 168)));
      for (let j = 0; j <= 10; j++) { const y = y0 + j * FL; f.box('metal', u0, u0 + n * w, y, y + 0.3, 0.02, d + 0.12, L(rgb(182, 182, 174))); if (j < 10) k.quad('metal', f.at(u0, y + 2.55, d + 0.1), f.at(u0 + n * w, y + 2.55, d + 0.1), f.at(u0 + n * w, y + 3.45, d - 0.5), f.at(u0, y + 3.45, d - 0.5), L(rgb(170, 166, 156), 0, 0.14)); }
      k.detail(() => { for (let j = 0; j < 10; j++) { const y = y0 + j * FL; for (const e of [2.6, 2.85, 3.1, 3.35]) f.box('metal', u0, u0 + n * w, y + e, y + e + 0.05, d - 0.5 + (3.4 - e) * 0.6, d - 0.3 + (3.4 - e) * 0.6, L(rgb(188, 186, 178))); for (let i = 0; i < n * 2; i++) f.box('metal', u0 + (i * w) / 2 + w / 4 - 0.03, u0 + (i * w) / 2 + w / 4 + 0.03, y + 0.3, y + FL, d - 0.15, d - 0.07, L(rgb(168, 168, 162))); } });
      f.box('metal', f.len - 0.6, f.len - 0.2, y0, y1, 0, 0.9, L(DARK));
    }
    // the eave: dark under a deep lip, the parapet over it
    const e0 = flat ? a : -0.2;
    louvres(k, f, e0, f.len, EAVE, EAVE + 1.3, -0.1, 1.6);
    f.box('metal', e0, f.len + 0.35, EAVE + 1.3, EAVE + 2.5, -0.4, 2.1, L(rgb(96, 100, 102), 2, 0)), f.rect('metal', e0, f.len, EAVE + 2.5, TOP, 0.3, W, s), f.box('metal', e0 - 0.05, f.len + 0.05, TOP, TOP + 0.25, -0.5, 0.42, pale);
    k.detail(() => { if (i % 2) f.box('lamp', f.len / 2 - 0.5, f.len / 2 + 0.5, EAVE + 1.28, EAVE + 1.3, 1.2, 1.35, L(rgb(232, 240, 250)), true); });
    f.wash(e0, f.len, EAVE + 2.6, TOP, 0.34, rgb(64, 70, 78));
  });
  // the name on the parapet: 한글 on the flat part, the English letters round the bend
  const nm = fr[0][0], ly = EAVE + 3.9;
  nm.letters('hs_name', 21, ly, 2.9, { col: rgb(52, 62, 96), d: 0.38, t: 0.35, day: 0.06, night: 1.1 }), nm.letters('hs_en1', 39, ly + 0.2, 2.1, { col: rgb(146, 138, 124), d: 0.4, t: 0.25, day: 0.05, night: 0.9 });
  fr[3][0].letters('hs_en2', 2.2, ly + 0.2, 2.1, { col: rgb(146, 138, 124), d: 0.46, t: 0.25, day: 0.05, night: 0.9 });
  // ---- the point: a stack of balconies, a strip of windows, the blank wall that ends it, lower than the rest
  const E = new Face(k, south, TIP), l = E.len, et = TOP - 5.5;
  for (let j = 0; j < WARDS; j++) { const y = WARD + j * FL; E.rect('metal', 0, 4.4, y, y + FL, -3, L(rgb(70, 76, 80), 1.1, 0)), E.glass(0.4, 4, y + 0.3, y + 3.3, -2.96, { nu: 3, nv: 1, col: rgb(66, 82, 92), line: 0.05, use: 1 }); E.box('metal', -0.25, 5.2, y - 0.25, y + 0.95, -3, 0.9, L(CREAM, 1.6, 0), true), E.box('metal', 4.4, 9.6, y - 0.2, winY(j), 0, 0.5, W), ribbon(k, E, 4.4, 9.6, winY(j), winY(j) + WH, { d: 0.5, deep: 0.16 }), E.box('metal', 4.4, 9.6, winY(j) + WH, y + FL - 0.2, 0, 0.5, W); k.detail(() => { E.box('metal', -0.2, 5, y + 1.3, y + 1.36, 0.78, 0.84, L(STEEL)); for (let u = 0; u < 5; u += 1.2) E.box('metal', u - 0.02, u + 0.02, y + 0.95, y + 1.3, 0.79, 0.83, L(STEEL)); }); }
  E.box('metal', 9.6, l + 0.8, WARD - 7, et, -4, 1, L(CREAM, 1.5, 1.5)), E.box('metal', 0, 9.6, WARD + WARDS * FL, TOP, -3, 0.2, W);
  // ---- the back: the same bands, two dark slots of stairs, the dark band high up under the parapet, which drops to the west
  const bk = run(k, BACK), total = bk.reduce((s, [f]) => s + f.len, 0), slots = [[47, 50.4], [76, 79]];
  for (const [f, s] of bk) {
    const inS = slots.filter(([a, b]) => a < s + f.len && b > s).map(([a, b]) => [Math.max(0, a - s), Math.min(f.len, b - s)]), cut: [number, number][] = []; let u = 0;
    for (const [a, b] of inS) cut.push([u, a]), (u = b); cut.push([u, f.len]);
    const last = s + f.len > total - 17, hi = s < 52 ? TOP : TOP - 4.6;
    for (const [a, b] of cut) if (b - a > 0.3) {
      if (last) { f.rect('metal', a, b, WARD, hi, 0, L(CREAM, 1.5, 1.5)); continue; }
      for (let j = 0; j <= WARDS; j++) f.rect('metal', a, b, j ? winY(j - 1) + WH : WARD, j < WARDS ? winY(j) : EAVE, 0, W, s);
      for (let j = 0; j < WARDS; j++) ribbon(k, f, a, b, winY(j), winY(j) + WH, { deep: 0.2 });
      if (hi > EAVE + 2) louvres(k, f, a, b, EAVE, EAVE + 1.5, -0.1), f.rect('metal', a, b, EAVE + 1.5, hi, 0, W, s);
    }
    for (const [a, b] of inS) { f.glass(a, b, WARD, EAVE, -2.2, { nu: 2, nv: WARDS * 2, col: rgb(58, 74, 82), line: 0.06, use: 0 }), f.rect('metal', a, b, EAVE, hi, 0, W); for (const [p, q, x] of [[0, -2.2, a], [-2.2, 0, b]]) k.quad('metal', f.at(x, WARD, p), f.at(x, WARD, q), f.at(x, EAVE, q), f.at(x, EAVE, p), L(SHADE, 1.5, 0.75)); for (let j = 0; j < WARDS; j++) f.box('metal', a, b, WARD + j * FL - 0.15, WARD + j * FL + 0.5, -2.2, -0.9, L(SHADE)); }
    f.box('metal', -0.05, f.len + 0.05, hi, hi + 0.2, -0.45, 0.1, pale);
    if (s + f.len < total) k.detail(() => { f.box('metal', f.len - 0.1, f.len + 0.05, WARD, hi, 0, 0.1, L(SHADE)); });
  }
  const w = new Face(k, NW, F0); w.rect('metal', 0, w.len, WARD, TOP, 0, L(CREAM, 1.5, 1.5)), w.box('metal', 0, w.len, TOP, TOP + 0.25, -0.5, 0.1, pale);
  // ---- roof and underside; the landing place's square, the lift house, tanks, rails
  const inn = inset(TOWER, 0.9); k.cap('conc', inn, TOP - 1.4, L(rgb(116, 112, 102), 3, 3)), k.cap('metal', TOWER, WARD, L(rgb(70, 72, 74), 1.5, 1.5), true); k.ring('metal', [...inn].reverse(), TOP - 1.4, TOP + 0.1, L(SHADE));
  { const c: V2 = [1353.5, -527.5], y = TOP - 1.38, q = (a: number, b: number): V2 => [c[0] + 0.7375 * a + 0.675 * b, c[1] - 0.675 * a + 0.7375 * b], ln = L(rgb(176, 174, 166));
    k.cap('conc', [q(-8.6, -11), q(8.6, -11), q(8.6, 9), q(-8.6, 9)], y + 0.03, L(rgb(128, 124, 114), 4, 4)); for (const [a, b, e, g] of [[-8.6, -11, 8.6, -11], [8.6, -11, 8.6, 9], [8.6, 9, -8.6, 9], [-8.6, 9, -8.6, -11]]) k.bar('conc', [q(a, b)[0], y + 0.05, q(a, b)[1]], [q(e, g)[0], y + 0.05, q(e, g)[1]], 0.3, 0.06, ln);
    for (let i = 0; i < 28; i++) { const p = (r: number, j: number) => q(Math.cos((j * 6.2832) / 28) * r, Math.sin((j * 6.2832) / 28) * r), a = p(4.5, i), b = p(4.5, i + 1), e = p(4, i + 1), g = p(4, i); k.quad('conc', [g[0], y + 0.06, g[1]], [e[0], y + 0.06, e[1]], [b[0], y + 0.06, b[1]], [a[0], y + 0.06, a[1]], ln); }
    for (const [a, b, e, g] of [[-1.3, -2, -1.3, 2], [1.3, -2, 1.3, 2], [-1.3, 0, 1.3, 0]]) k.bar('conc', [q(a, b)[0], y + 0.07, q(a, b)[1]], [q(e, g)[0], y + 0.07, q(e, g)[1]], 0.55, 0.05, ln);
    const s = (a: number, b: number, hw: number, hd: number, h: number, col = CREAM) => { const p = q(a, b); k.box('metal', p[0], TOP - 1.4, p[1], hw, h, hd, 0.741, L(col, 1.5, 0.75)); };
    s(-1, 17, 7.2, 5, 6.2), s(5, 27, 2.2, 2, 2.6, rgb(168, 172, 172)), s(-8, 29, 3, 1.6, 2, rgb(160, 164, 164)), s(8, -19, 4, 2.6, 2.8); k.detail(() => { for (let i = 0; i < 5; i++) { const p = q(5 + (i % 3) * 2.4, 31 + Math.floor(i / 3) * 3); k.tube('metal', p[0], p[1], 1.05, TOP - 1.4, TOP + 0.6, L(rgb(190, 192, 190)), 14); } for (let i = 0; i < 6; i++) { const p = q(-7 + i * 2.6, 23.4); k.box('metal', p[0], TOP - 1.4, p[1], 0.9, 1.5, 0.6, 0.741, L(rgb(168, 172, 170))), k.tube('metal', p[0], p[1], 0.45, TOP + 0.1, TOP + 0.3, L(DARK), 12); } const m = q(-1, 17); k.tube('metal', m[0], m[1], 0.07, TOP + 4.8, TOP + 12, L(rgb(196, 90, 70)), 8); });
    k.detail(() => { const r = inset(TOWER, 1.2); for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; for (const h of [0.5, 0.95]) k.bar('metal', [a[0], TOP + h, a[1]], [b[0], TOP + h, b[1]], 0.05, 0.05, L(STEEL)); } }); }
  // ---- the open storey under the wards: a dark core set back, round columns under the edge, lamps in the soffit
  const core: V2[] = [P(30, 58), P(46, 50), P(60, 84), P(58, 112), P(44, 108)]; k.ring('metal', core, POD - 1, WARD, L(LOUV, 0, 0.16));
  for (const [f] of fr) { const q = f.xz(f.len * 0.5, -1.6); if (f.len < 20) column(k, q[0], q[1], 0.75, POD - 1, WARD); }
  for (const v of BACK.slice(1, -2)) { const d = Math.hypot(v[0] - 1358, v[1] + 530); column(k, v[0] - ((v[0] - 1358) / d) * 1.8, v[1] - ((v[1] + 530) / d) * 1.8, 0.75, POD - 1, WARD); }
  k.detail(() => { for (const [f] of fr) for (let u = 2; u < f.len; u += 4) { const p = f.at(u, WARD - 0.02, -2.6 - R()); k.box('lamp', p[0], p[1], p[2], 0.14, 0.02, 0.14, 0, L(rgb(255, 238, 210)), true); } });
}
const LOUV = rgb(52, 56, 60);
