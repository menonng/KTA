// The three-tower hotel behind the electronics market (청파로20길 95): a glass tower alone, a dark low block, and two
// pale striped towers with a bridge between their heads. Read off one high picture of 2017 and the aerial of 2026.
import { Face, type Kit, type V2 } from '../../kit';
import { DARK, L, plant, rgb, shops, STEEL } from './parts';

const EAST: V2[] = [[3361.75, 2811.7], [3354.35, 2844.35], [3289.6, 2829.8], [3297, 2797.15]];
const LOW: V2[] = [[3233.05, 2782.7], [3297, 2797.15], [3289.6, 2829.8], [3220.95, 2814.4], [3228.3, 2781.6]];
const MID: V2[] = [[3227.65, 2785.05], [3220.95, 2814.4], [3191.6, 2807.75], [3198.3, 2778.4]];
const SPAN: V2[] = [[3196.75, 2785.35], [3191.6, 2807.75], [3149.25, 2798.2], [3154.4, 2775.8]];
const WEST: V2[] = [[3155.9, 2769.25], [3149.25, 2798.2], [3109.6, 2789.25], [3116.2, 2760.25]];

export function hotels(k: Kit) {
  const pale = L(196, 199, 203), mirror = rgb(150, 164, 188), black = L(30, 33, 38), y0 = 14;
  // --- the lone tower: mirror glass with dark lines that stop short at one end or the other, a row of dark openings
  k.faces(EAST).forEach((f) => {
    const n = 38, h = (150 - y0) / n;
    if (f.len > 50) {
      f.glass(0, f.len, y0, 150, 0, { nu: Math.round(f.len / 1.6), nv: n * 2, col: mirror, line: 0.02, use: 1 });
      for (let i = 0; i < n; i += 1 + (i % 3 ? 1 : 0)) {
        const cut = i % 4, a = cut === 1 ? f.len * 0.36 : 0, b = cut === 2 ? f.len * 0.7 : f.len;
        f.rect('metal', a, b, y0 + i * h - 0.35, y0 + i * h + 0.35, 0.06, L(48, 58, 74));
      }
      for (const [u, w] of [[1, 3], [9, 5.5], [18, 5.5], [30, 3], [36, 5.5], [45, 5.5], [58, 3]]) f.rect('metal', u, Math.min(f.len, u + w), y0 + 22 * h + 0.5, y0 + 23 * h, 0.07, black);
    } else {
      // the ends: a dark wall with small pale-framed windows, open at the top
      f.rect('metal', 0, f.len, y0, 150, 0, L(66, 74, 90, 1.6, 0));
      for (let c = 0; c < 9; c++) f.glass(f.len * (0.06 + c * 0.1), f.len * (0.06 + c * 0.1) + 1.7, y0, 146, 0.03, { nu: 1, nv: n, col: rgb(120, 134, 150), line: 0.3, dark: true, use: 1 });
      f.box('metal', 0, f.len, 149.2, 150.4, -0.4, 0.2, pale, true);
    }
  });
  k.cap('conc', EAST, 149, L(140, 142, 144));
  k.block('metal', [[3345, 2814], [3341, 2832], [3305, 2824], [3309, 2806]], 149, 152.6, L(64, 68, 74, 1.2, 1.2));
  // --- the low block, dark and close-ribbed
  for (const f of k.faces(LOW)) {
    f.rect('metal', 0, f.len, y0, 36, 0, L(62, 60, 64, 1.1, 0.5));
    f.rect('metal', 0, f.len, 36, 40, -1.2, L(40, 40, 44, 2.6, 0));
    f.box('metal', 0, f.len, 39.5, 40, -1.4, -0.9, DARK, true);
  }
  k.cap('conc', LOW, 39.6, L(130, 132, 130));
  plant(k, LOW, 39.6, 83, 9);
  // --- the pair: pale mirror glass under close white uprights, darker between them in the lowest quarter
  for (const [r, top] of [[MID, 140], [WEST, 137]] as const) for (const f of k.faces([...r])) {
    const n = Math.round((top - y0) / 3.6), side = Math.abs(f.b[1] - f.a[1]) > Math.abs(f.b[0] - f.a[0]);
    f.glass(0, f.len, y0, 48, 0, { nu: Math.round(f.len / 1.25), nv: 9, col: rgb(48, 56, 66), line: 0.03, use: 1 });
    f.glass(0, f.len, 48, top, 0, { nu: Math.round(f.len / 1.25), nv: n * 2 - 18, col: rgb(150, 160, 174), line: 0.03, use: 1 });
    if (side) f.rect('metal', f.len * 0.12, f.len * 0.88, y0, top, 0.12, L(190, 192, 194, 1.5, 3.6));
    else {
      const m = Math.round(f.len / 2.5);
      for (let i = 0; i <= m; i++) {
        const u = (f.len * i) / m;
        f.box('metal', Math.max(0, u - 0.16), Math.min(f.len, u + 0.16), 48, top, 0, 0.3, pale);
        f.box('metal', Math.max(0, u - 0.62), Math.min(f.len, u + 0.62), y0, 48, 0, 0.3, pale);
      }
      for (const [y, h] of [[84, 4], [122, 5]] as const) for (const c of [3, 4, 7, 8]) if (c < m) f.rect('metal', (f.len * c) / m + 0.3, (f.len * c) / m + 1.9, y, y + h, 0.1, black);
    }
    f.box('metal', 0, f.len, top - 0.6, top + 0.2, -0.4, 0.35, pale, true);
  }
  k.cap('conc', MID, 139, L(140, 142, 144));
  k.cap('conc', WEST, 136, L(140, 142, 144));
  k.block('metal', [[3221, 2786.5], [3215.6, 2810], [3197, 2805.8], [3202.3, 2782]], 139, 143.5, L(70, 74, 80, 1.2, 1.2));
  plant(k, WEST, 136, 87, 6);
  // --- the bridge: 18.7 m deep, 22 m wide, 40 m long
  for (const f of k.faces(SPAN)) if (f.len > 30) {
    f.glass(0, f.len, 113, 131, 0.1, { nu: Math.round(f.len / 1.3), nv: 8, col: rgb(100, 122, 146), line: 0.035, use: 3 });
    f.box('metal', 0, f.len, 112, 113, -0.5, 0.35, L(60, 66, 76), true);
    f.box('metal', 0, f.len, 131, 132, -0.4, 0.35, pale, true);
    for (let u = 0; u <= f.len; u += f.len / 16) f.box('metal', Math.max(0, u - 0.1), Math.min(f.len, u + 0.1), 113, 131, 0, 0.4, pale);
  }
  k.cap('metal', SPAN, 112, L(66, 70, 78, 2, 2), true);
  k.cap('conc', SPAN, 131.4, L(140, 142, 144));
  // --- the foot: a deck on pairs of leaning white posts, glass behind
  const base: V2[] = [[3361.75, 2811.7], [3354.35, 2844.35], [3191.6, 2807.75], [3198.3, 2778.4]];
  for (const [r, w] of [[base, 0], [WEST, 1]] as const) {
    const q = [...r] as V2[];
    k.cap('conc', q, 11, L(168, 170, 168, 2.4, 2.4), true);
    k.cap('conc', q, y0, L(150, 150, 146));
    k.faces(q).forEach((f, i) => {
      f.box('metal', 0, f.len, 11, y0, -0.6, 0, L(182, 185, 187), true);
      for (let u = 0.8; u < f.len; u += 1.6) f.rect('metal', u - 0.2, u + 0.2, 11.4, y0 - 0.3, 0.03, black);
      const g = f.part(0, f.len, -3.6);
      if (f.len > 60 && i === 3) shops(k, g, 30, 80, 0.1, 5.4, 0, ['lobby', 'cafe', 'lobby'], 660, DARK);
      g.glass(0, i === 3 && f.len > 60 ? 30 : g.len, 0.1, 5.4, 0, { nu: Math.max(1, Math.round((i === 3 && f.len > 60 ? 30 : g.len) / 2)), nv: 2, col: rgb(54, 62, 68), line: 0.05, use: 3 });
      if (f.len > 60 && i === 3) g.glass(80, g.len, 0.1, 5.4, 0, { nu: Math.round((g.len - 80) / 2), nv: 2, col: rgb(54, 62, 68), line: 0.05, use: 3 });
      g.rect('metal', 0, g.len, 5.4, 11, 0, L(70, 74, 78, 2, 0));
      const c = Math.max(1, Math.round(f.len / 12));
      for (let j = 0; j < c; j++) {
        const u = (f.len * (j + 0.5)) / c;
        for (const s of [-1, 1]) k.bar('metal', f.at(u + s * 0.35, 0, -1.2), f.at(u + s * 3.2, 11, -1.2), 0.55, 0.55, L(200, 202, 202));
      }
      if (f.len > 60 && i === 3) k.detail(() => g.letters('yongsan_mir', 55, 6.4, 1.5, { col: rgb(214, 214, 210), side: STEEL.col, d: 0.2, t: 0.15, day: 0.12, night: 1 }));
      void w;
    });
  }
  const e = new Face(k, EAST[3], EAST[0]);
  void e;
}
