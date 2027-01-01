// The mouth of the university's lane at 청파로: the corner house in grey bands and yellow stone with its boards of doctors and study
// rooms, the low hairdresser's beside it, and across the avenue the row of one-storey eating houses before the railway.
import { fitOut, type Trade } from '../../trades';
import { Face, rgb, rng, shade, type Kit, type RGB, type V2 } from '../../kit';
import { cable, pot, unit } from '../itaewon/extras';
import { landFrom } from './land';
import { CORNER_ON } from './spots';
import { at, DARK, foot, L, STEEL } from './parts';

const GOLD = rgb(158, 138, 102), BAND = L(rgb(84, 88, 92), 2.4, 0);
export function cornerHouse(k: Kit) {
  const T = landFrom(CORNER_ON), ring: V2[] = [[3953.35, 1333.6], [3954.35, 1340.95], [3955.2, 1346.2], [3946.9, 1347.6], [3937, 1346], [3935.85, 1337.5], [3936.9, 1335.85]], F = k.faces(ring), y0 = 0.1, fl = 3.35, n = 7, top = y0 + n * fl, R = rng(4);
  F.forEach((f) => {
    const l = f.len, lo = foot(f, T) - 0.5, street = f.n[0] > 0.7 || f.n[1] > 0.7, gy = Math.max(at(f, T, l / 2), 0) + 0.08;
    if (l < 2.5) { f.rect('stone', 0, l, lo, top, 0, L(GOLD, 0.9, 1.1)); return; }
    // storeys 2 to 6: yellow stone with narrow windows, a grey band at each floor; the top one in tall panels of two colours
    for (let j = 1; j < n; j++) {
      const y = y0 + j * fl, nb = Math.max(1, Math.round(l / 1.25)), w = l / nb, h = j === n - 1 ? [] : Array.from({ length: nb }, (_, i) => ({ u0: i * w + w * 0.3, u1: i * w + w * 0.74, y0: y + 0.55, y1: y + fl - 0.15 })).filter((_, i) => !(street && j > 2 && i < 2));
      f.wall('stone', 0, l, y, y + fl, h, L(shade(GOLD, 0.94 + 0.1 * R()), 0.95, 1.1)); for (const v of h) f.reveal('stone', v, 0.22, L(shade(GOLD, 0.7))), f.glass(v.u0, v.u1, v.y0, v.y1, -0.2, { nu: 1, nv: 3, col: rgb(84, 104, 118), line: 0.045 });
      if (j === n - 1) for (let i = 0; i < nb; i++) if (i % 2) f.box('metal', i * w, (i + 1) * w, y + 0.4, top + 0.5, 0, 0.05, L(rgb(92, 96, 102)));
      f.box('metal', -0.1, l + 0.1, y - 0.28, y + 0.46, -0.1, 0.26, BAND);
    }
    f.box('metal', -0.1, l + 0.1, top + 0.3, top + 1, -0.2, 0.2, BAND);
    // the ground floor: a chemist's and a café behind glass
    f.rect('stone', 0, l, lo, gy, 0, L(rgb(98, 98, 96), 0.9, 0.45));
    if (street) { fitOut(k, f, 0.3, l - 0.3, gy, y0 + fl - 0.7, -0.1, f.n[0] > 0.7 ? ['beauty', 'cafe'] : ['cafe'], 7); f.box('metal', 0, l, y0 + fl - 0.7, y0 + fl - 0.28, -0.2, 0.12, L(DARK)), k.detail(() => { for (let u = 0.3; u < l; u += 1.45) f.box('metal', u - 0.045, u + 0.045, gy, y0 + fl - 0.7, -0.16, 0, L(rgb(96, 100, 104))); for (const q of [0, l]) f.box('metal', Math.max(0, q - 0.3), Math.min(l, q + 0.3), gy, y0 + fl - 0.7, -0.1, 0.1, BAND); }); } else { f.rect('stone', 0, l, gy, y0 + fl, 0, L(shade(GOLD, 0.9), 0.95, 1.1)); unit(k, f, l * 0.3, gy + 0.2), unit(k, f, l * 0.3, gy + 1.4); }
  });
  k.cap('conc', ring, top + 0.6, L(rgb(112, 114, 110), 1.2, 1.2)); k.block('metal', [[3940, 1338], [3946, 1337.2], [3946.8, 1342.6], [3940.8, 1343.4]], top + 0.6, top + 3, L(rgb(120, 124, 128), 1.2, 0));
  // boards: along the avenue and round the corner, each a lit panel with letters
  const e = F.find((f) => f.n[0] > 0.7 && f.len > 6)!, s = F.find((f) => f.n[1] > 0.7 && f.len > 6) ?? e, board = (f: Face, u0: number, u1: number, y: number, h: number, c: RGB, id: 'sd_b1' | 'sd_b2' | 'sd_b3' | 'sd_b4', ink: RGB = rgb(232, 232, 226)) => { f.box('metal', u0, u1, y, y + h, 0.04, 0.34, L(c)), f.rect('face', u0 + 0.06, u1 - 0.06, y + 0.06, y + h - 0.06, 0.345, { col: c, aux: [0.04, 0.8, 0] }), f.letters(id, (u0 + u1) / 2, y + h * 0.26, h * 0.5, { col: ink, d: 0.35, t: 0.02, day: 0.15, night: 1.5, fit: Math.min(u1 - u0 - 0.5, h * 4) }); };
  board(e, 0.3, e.len - 0.3, y0 + 4 * fl + 0.6, 2.2, rgb(44, 56, 104), 'sd_b1'), board(e, 0.6, e.len - 0.4, y0 + 2 * fl - 0.24, 0.84, rgb(52, 84, 132), 'sd_b2'), board(s, 0.4, s.len - 1, y0 + 5 * fl + 0.7, 1.7, rgb(86, 62, 86), 'sd_b3'), board(s, 0.4, s.len - 0.6, y0 + 3 * fl - 0.24, 0.84, rgb(206, 208, 202), 'sd_b2', rgb(44, 70, 120));
  // ---- the hairdresser's: two low storeys in grey plaster, a white board with red and blue letters, a red awning
  const r2: V2[] = [[3958.4, 1351.4], [3949.2, 1353.4], [3947.8, 1347.8], [3957.4, 1346.2]], G = k.faces(r2); G.forEach((f) => {
    const l = f.len, lo = foot(f, T) - 0.5, st = f.n[0] > 0.7 || f.n[1] > 0.7, y = Math.max(0, at(f, T, l / 2)) + 0.06; f.wall('conc', 0, l, lo, 6.9, st ? [{ u0: 0.4, u1: l - 0.4, y0: y, y1: 2.7 }] : [], L(rgb(150, 150, 148), 1.8, 0)); f.box('conc', -0.06, l + 0.06, 6.9, 7.1, -0.25, 0.1, L(rgb(122, 122, 120)));
    if (st) { f.box('metal', 0.2, l - 0.2, 5.3, 6.5, 0.02, 0.26, L(rgb(206, 206, 200))), f.letters('sd_b4', l / 2, 5.6, 0.6, { col: rgb(158, 52, 48), d: 0.27, t: 0.03, day: 0.05, night: 1.2, fit: Math.min(3.6, l - 1) }); fitOut(k, f, 0.4, l - 0.4, y, 2.7, -0.08, ['beauty'], 5); f.glass(0.8, l - 0.8, 3.6, 4.8, 0.03, { nu: 4, nv: 1, col: rgb(90, 106, 114), line: 0.05, use: 1 }); k.detail(() => { k.quad('metal', f.at(0.1, 2.85, 1.2), f.at(l - 0.1, 2.85, 1.2), f.at(l - 0.1, 3.4, 0.06), f.at(0.1, 3.4, 0.06), L(rgb(146, 58, 62), 0.3, 0)), k.quad('metal', f.at(l - 0.1, 2.84, 1.2), f.at(0.1, 2.84, 1.2), f.at(0.1, 3.39, 0.06), f.at(l - 0.1, 3.39, 0.06), L(rgb(112, 48, 52))); for (let u = 0.4; u < l; u += 1.4) f.box('metal', u - 0.04, u + 0.04, y, 2.7, -0.12, 0.04, L(STEEL)); }); }
  }); k.cap('conc', r2, 6.95, L(rgb(96, 128, 106), 0, 0)); k.detail(() => { k.box('metal', 3953, 6.95, 1350, 0.7, 1.2, 0.6, 0.2, L(rgb(176, 158, 92))), pot(k, 3958.8, T(3958.8, 1347), 1347, 0.22, 0.34, 3, { col: rgb(128, 86, 70) }); cable(k, [3956, 7.1, 1350], [3953, 14, 1341], 0.6); });
}
/** The row of eating houses across 청파로, one storey each, under striped and plain awnings. */
export function railRow(k: Kit) {
  const on: V2 = [3999, 1392], T = landFrom(on), pts: V2[] = [[4001, 1377.2], [4001.6, 1384], [4002.2, 1392], [4002.75, 1400], [4003.9, 1407], [4005, 1417.6]], R = rng(6), KIND: [RGB, RGB, Trade, 'sd_r1' | 'sd_r2' | 'sd_r3' | 'sd_r4' | 'sd_r5', number][] = [[rgb(96, 100, 102), rgb(96, 92, 86), 'market', 'sd_r1', 4.9], [rgb(112, 78, 68), rgb(110, 56, 48), 'cafe', 'sd_r2', 4.6], [rgb(118, 86, 74), rgb(58, 76, 102), 'market', 'sd_r3', 4.4], [rgb(186, 168, 132), rgb(146, 120, 72), 'bakery', 'sd_r4', 4.2], [rgb(160, 156, 146), rgb(64, 96, 80), 'cafe', 'sd_r5', 4.3]];
  KIND.forEach(([wall, sign, trade, id, h], i) => {
    const f = new Face(k, pts[i], pts[i + 1]), l = f.len, y = at(f, T, l / 2) + 0.05, lo = y - 0.8, back = 10.5, ring = [f.xz(0, 0), f.xz(l, 0), f.xz(l, -back), f.xz(0, -back)];
    for (const g of k.faces(ring)) if (g.n[0] * f.n[0] + g.n[1] * f.n[1] < 0.9) g.rect(i ? 'brick' : 'metal', 0, g.len, lo, y + h, 0, L(wall, i ? 0.22 : 0.3, i ? 0.07 : 0, i ? 2 : 0));
    f.rect('conc', 0, l, lo, y, 0, L(rgb(110, 108, 104))), f.rect(i ? 'brick' : 'metal', 0, l, y + 2.75, y + h, 0, L(wall, i ? 0.22 : 0.3, i ? 0.07 : 0, i ? 2 : 0)); for (const u of [0.18, l - 0.18]) f.box('conc', u - 0.18, u + 0.18, y, y + 2.75, -0.2, 0.06, L(shade(wall, 0.8)));
    fitOut(k, f, 0.36, l - 0.36, y, y + 2.7, -0.08, [trade], 31 + i, rgb(206, 190, 160)); k.cap('conc', ring, y + h - 0.05, L(rgb(104, 108, 104), 0.5, 0)), f.box('metal', -0.05, l + 0.05, y + h - 0.05, y + h + 0.1, -0.2, 0.12, L(rgb(120, 122, 120)));
    f.box('metal', 0.3, l - 0.3, y + 3.15, y + 4.05, 0.02, 0.26, L(sign)), f.rect('face', 0.36, l - 0.36, y + 3.2, y + 4, 0.265, { col: sign, aux: [0.05, 0.9, 0] }), f.letters(id, l / 2, y + 3.36, 0.46, { col: rgb(236, 230, 214), d: 0.27, t: 0.02, day: 0.15, night: 1.6, fit: Math.min(l - 1.4, 3.6) });
    k.detail(() => { const c = [rgb(128, 120, 110), rgb(108, 70, 60), rgb(146, 142, 132), rgb(128, 108, 68), rgb(68, 98, 82)][i]; k.quad('metal', f.at(0.1, y + 2.5, 1.5), f.at(l - 0.1, y + 2.5, 1.5), f.at(l - 0.1, y + 3.08, 0.05), f.at(0.1, y + 3.08, 0.05), L(c, 0.35, 0)), k.quad('metal', f.at(l - 0.1, y + 2.49, 1.5), f.at(0.1, y + 2.49, 1.5), f.at(0.1, y + 3.07, 0.05), f.at(l - 0.1, y + 3.07, 0.05), L(shade(c, 0.7))), f.rect('metal', 0.1, l - 0.1, y + 2.28, y + 2.5, 1.5, L(shade(c, 0.9), 0.35, 0)); for (let u = 0.36; u < l; u += (l - 0.72) / 4) f.box('metal', u - 0.04, u + 0.04, y, y + 2.7, -0.12, 0.02, L(rgb(150, 152, 150))); unit(k, f, l - 0.9, y + h - 1.25 + 0.9, 0.02, 0), pot(k, ...([f.xz(0.7, 0.6)[0], y - 0.02, f.xz(0.7, 0.6)[1]] as [number, number, number]), 0.2, 0.3, 40 + i, { col: rgb(122, 80, 64) }); k.tube('metal', f.xz(l * 0.6, -6)[0], f.xz(l * 0.6, -6)[1], 0.14, y + h, y + h + 1.2 + R() * 0.6, L(STEEL), 10), f.box('lamp', l / 2 - 0.5, l / 2 + 0.5, y + 2.66, y + 2.7, 0.5, 0.6, L(rgb(255, 236, 200)), true); });
  });
}
