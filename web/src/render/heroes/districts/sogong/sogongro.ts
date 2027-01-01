// The east side of 소공로 between the hotel and 새결소재 (numbers 96 to 104): a house of beige tiles with a clinic (#27), a brown one that steps up behind it (#26),
// a plain grey shaft of concrete (#24), a tall slab in scales of beige metal behind them (#22), and before them on the pavement the white house of a
// shared studio (#25) and a shop under a steep roof of slates (#28). Street photographs of 2025-03 (docs/districts/sogong.md).
import { Face, inset, rgb, rng, shade, type Kit, type RGB, type V2, type V3 } from '../../kit';
import { fitOut } from '../../trades';
import { groundFrom } from './ground';
import { RO_ON } from './pavements';
import { backs, camera, condenserOf, door, glass, pipe, planter, roofKit, roofPlant, roofTop } from './street';
import { win } from '../itaewon/extras';
import { L } from './timber';

const PANE = rgb(74, 100, 102);
/** A walled house of small windows: storeys of them on every side that has any. */
function house(k: Kit, R: V2[], o: { h: number; y: number; fh: number; n: number; wall: RGB; joint: [number, number]; gap: number; w: number; wh: number; blank?: (f: Face) => boolean; band?: RGB; seed: number; open: (f: Face) => boolean; trades: ('cafe' | 'market' | 'office' | 'bakery' | 'bank')[] }) {
  const T = groundFrom(RO_ON), r = rng(o.seed), l = L(o.wall, ...o.joint), dk = L(shade(o.wall, 0.8));
  for (const f of k.faces(R)) {
    const w = f.len, n = Math.floor((w - 1) / o.gap), lo = Math.min(T(...f.a), T(...f.b)) - 1, g = Math.max(T(...f.a), T(...f.b)), hs = o.blank?.(f) || n < 1 ? [] : Array.from({ length: n * o.n }, (_, i) => { const c = ((i % n) + 0.5) * (w / n), y = o.y + Math.floor(i / n) * o.fh + 1; return { u0: c - o.w / 2, u1: c + o.w / 2, y0: y, y1: y + o.wh }; }).filter(() => r() > 0.08);
    f.wall('stone', 0, w, o.y, o.h, hs, l), f.rect('stone', 0, w, lo, g + 0.04, 0.03, dk);
    for (const h of hs) { f.glass(h.u0, h.u1, h.y0, h.y1, -0.18, { nu: 2, nv: 1, col: shade(PANE, 0.8 + 0.5 * r()), line: 0.04, use: 0 }); k.detail(() => { f.reveal('stone', h, 0.2, l), f.box('stone', h.u0 - 0.08, h.u1 + 0.08, h.y0 - 0.1, h.y0, -0.1, 0.07, l); }); }
    if (o.band) for (let j = 0; j <= o.n; j += 2) f.box('stone', 0, w, o.y + j * o.fh - 0.2, o.y + j * o.fh + 0.1, 0, 0.12, L(o.band));
    if (o.open(f)) { const m = Math.max(1, Math.round(w / 5)); for (let i = 0; i < m; i++) { const a = (i * w) / m + 0.35, b = ((i + 1) * w) / m - 0.35; fitOut(k, f, a, b, g + 0.05, o.y - 0.9, -0.5, [o.trades[i % o.trades.length]], o.seed + i); f.box('stone', a - 0.35, a, g, o.y, -0.6, 0.05, dk), f.box('stone', b, b + 0.35, g, o.y, -0.6, 0.05, dk); k.detail(() => { f.frame({ u0: a, u1: b, y0: g + 0.05, y1: o.y - 0.9 }, -0.5, 0.07, 0.1, L(rgb(52, 50, 48)), { u: [(a + b) / 2], y: [g + 2.7] }); if (i % 2 === 0) door(k, f, a + 0.3, a + 1.3, g + 0.05, g + 2.4, -0.46, {}); f.box('face', a, b, o.y - 0.85, o.y - 0.15, 0.05, 0.18, { col: [rgb(56, 58, 66), rgb(120, 70, 60), rgb(70, 96, 84)][i % 3], aux: [0.05, 0.7, 0] }); }); } f.box('stone', 0, w, o.y - 0.9, o.y, -0.6, 0.04, l); }
    else f.rect('stone', 0, w, g, o.y, 0, l), backs(f, 0, w, g, Math.min(o.y, g + 3.6), Math.max(1, Math.round(w / 4.4)), 0.8, l);
    k.detail(() => { for (let i = 0; i < 4; i++) if (!o.blank?.(f) && !o.open(f) && w > 6) condenserOf(f, 1.4 + ((i * 2.9) % (w - 2)), o.y + o.fh * (i % o.n) + 0.1, 0.02); });
    if (w > 7) pipe(k, f, w - 0.5, g, o.h - 0.3);
  }
  k.cap('conc', inset(R, 0.7), o.y - 0.92, L(rgb(120, 118, 112)), true), k.roof('conc', R, o.h, 1, 0.25, l), roofTop(k, R, o.h, o.h - 1, o.seed, {});
}

export const rowhouses = (k: Kit) => row(k, 0), rowtower = (k: Kit) => row(k, 1);
function row(k: Kit, part: number) {
  const west = (f: Face) => f.n[0] < -0.5 || (f.n[1] < -0.8 && f.len > 8);
  if (!part) {
  // the clinic's: beige tiles, windows one by one, its dark board; on its roof two tanks and a stair house
  const A: V2[] = [[4820.9, -707.8], [4810.9, -708.4], [4810.6, -717.4], [4808.1, -717.4], [4808.1, -719.7], [4799.6, -719.6], [4799.4, -727], [4810.6, -729], [4820.5, -730]];
  house(k, A, { h: 24.6, y: 4.3, fh: 3.3, n: 6, wall: rgb(158, 136, 116), joint: [1.2, 0.6], gap: 3.6, w: 1.15, wh: 1.5, seed: 27, open: west, trades: ['cafe', 'office'], blank: (f) => f.n[1] > 0.8 });
  const f = k.faces(A).find((q) => q.n[0] < -0.8 && q.len > 7)!; f.box('metal', 0.3, 7, 7.5, 8.9, 0.05, 0.3, L(rgb(40, 42, 52))), f.letters('sogong_clinic', 3.7, 7.9, 0.6, { col: rgb(206, 204, 198), d: 0.3, t: 0.05, day: 0.1, night: 1.2 });
  k.box('conc', 4814, 23.6, -724, 3, 3.4, 2.6, 0, L(rgb(158, 136, 116), 1.2, 0.6)), k.tube('metal', 4806, -724.5, 1, 23.6, 26.2, L(rgb(150, 158, 160)), 14);
  // the brown one: two blocks, bands of the same plaster, cables down its side
  const B: V2[] = [[4833.2, -704.8], [4822.3, -706.8], [4822.2, -710.9], [4821.1, -710.9], [4821.4, -730.2], [4835.1, -731.8], [4834.3, -707.5]];
  house(k, B, { h: 30.3, y: 4.2, fh: 3.25, n: 8, wall: rgb(134, 98, 80), joint: [0, 3.25], gap: 4, w: 1.3, wh: 1.45, seed: 26, open: (q) => q.n[1] < -0.8 && q.len > 8, trades: ['bakery', 'market'], band: rgb(118, 84, 68) });
  k.box('conc', 4828, 29.3, -718, 4, 4.4, 5, 0, L(rgb(134, 98, 80), 0, 3.2)), roofKit(k, new Face(k, [4822.5, -708], [4833, -706]), 1, 9, -2, -8, 29.3, 26, 4);
  }
  // the grey shaft: bare walls, one file of small lights to the lane
  if (!part) return;
  const C: V2[] = [[4854.5, -731.6], [4855.7, -724.9], [4853, -705], [4838.4, -707.1], [4840, -720], [4838.9, -720.2], [4840, -727.2], [4839.6, -729.4]];
  house(k, C, { h: 54.1, y: 4.6, fh: 3.3, n: 15, wall: rgb(160, 156, 146), joint: [3.1, 1.65], gap: 4.4, w: 1.5, wh: 1.5, seed: 24, open: (q) => q.n[1] < -0.8 && q.len > 8, trades: ['cafe', 'office', 'market'], blank: (q) => q.n[1] > 0.8 || q.n[0] < -0.9 });
  roofPlant(k, 4847, -718, 53.1, 8, 9, 3.6, 0.1, 24);
}

/** The slab behind (#22, 1971, 15 storeys): its end a shield of beige metal scales, a dark seam across it, ribbons of windows on its long sides. */
export function scales(k: Kit) {
  const T = groundFrom(RO_ON), R: V2[] = [[4884.5, -698], [4866.2, -703.5], [4868.6, -711.3], [4870.1, -725], [4873.1, -734.9], [4893.1, -728.8]], H = 58.5, Y = 5, FH = 3.5, N = 15, r = rng(22);
  for (const f of k.faces(R)) {
    const w = f.len, lo = Math.min(T(...f.a), T(...f.b)) - 1, end = f.n[1] > 0.8, g = Math.max(T(...f.a), T(...f.b)), S = L(rgb(152, 140, 124), 1.2, 0.6);
    f.rect('stone', 0, w, lo, g + 0.04, 0.03, L(rgb(110, 104, 96))), backs(f, 0, w, g + 0.02, g + 4, Math.max(1, Math.round(w / 5)), 1, S), f.rect('stone', 0, w, g + 4, Y + 2, 0, S);
    if (end) {
      f.rect('metal', 0, w, Y + 2, H, 0, L(rgb(142, 132, 118), 1.3, 1.1, 2));
      k.detail(() => { const n = Math.round(w / 1.3); for (let j = 0; j < 46; j++) for (let i = 0; i < n; i++) if (r() < 0.5) f.rect('metal', ((i + (j % 2) * 0.5) * w) / n, Math.min(w, ((i + 1 + (j % 2) * 0.5) * w) / n) - 0.03, Y + 2 + j * 1.12, Y + 3.08 + j * 1.12, 0.02, L(shade(rgb(150, 138, 120), 0.78 + 0.45 * r()))); });
      f.box('metal', 0, w, 31.4, 32.1, 0, 0.16, L(rgb(64, 58, 52))), f.box('metal', w - 0.5, w, Y + 2, H, 0, 0.14, L(rgb(84, 76, 68)));
    } else for (let j = 0; j < N - 1; j++) { const y = Y + 2 + j * FH; f.rect('metal', 0, w, y, y + 1.5, 0.05, L(rgb(142, 132, 118), 1.6, 0)), k.quad('metal', f.at(0, y + 1.5, 0.05), f.at(w, y + 1.5, 0.05), f.at(w, y + 1.5, -0.2), f.at(0, y + 1.5, -0.2), S), glass(f, 0, w, y + 1.5, y + FH, -0.18, { nu: Math.max(1, Math.round(w / 1.6)), nv: 1, col: shade(rgb(66, 80, 86), 0.8 + 0.5 * r()), line: 0.04, use: 0 }); }
    f.rect('metal', 0, w, Y + 2 + (N - 1) * FH, H, 0.06, L(rgb(132, 122, 108), 1.6, 0));
  }
  k.roof('conc', R, H, 1.1, 0.3, L(rgb(142, 132, 118))), roofTop(k, R, H, H - 1.1, 22, { rail: true }), roofPlant(k, 4880, -716, H - 1.1, 9, 12, 4, 0.25, 23);
}

/** On the pavement before them: the white house of the studio and the shop with the steep roof. */
export function studio(k: Kit) {
  const T = groundFrom(RO_ON), R: V2[] = [[4807.7, -697.55], [4811.6, -700.6], [4813.4, -698.25], [4821.3, -704.45], [4825.75, -698.15], [4811.8, -687.9]], H = 18, W = L(rgb(194, 194, 190), 0.62, 2.6, 0.5), r = rng(25);
  for (const f of k.faces(R)) {
    const w = f.len, road = f.n[0] < -0.5 && f.n[1] > 0 || (f.n[0] < 0 && w > 9), south = f.n[1] > 0.4 && w > 12, lo = Math.min(T(...f.a), T(...f.b)) - 1, g = Math.max(T(...f.a), T(...f.b));
    f.rect('stone', 0, w, lo, g + 0.04, 0.03, L(rgb(120, 118, 114)));
    if (south || (road && w > 8)) {
      const dark = road ? 2.4 : 0, x0 = road ? w - 3.4 : 0, x1 = road ? w : 7.5; // a strip of black boards, white scales with windows strewn over them, a corner of brown glass
      if (dark) f.rect('conc', 0, dark, g + 4.6, H, 0.12, L(rgb(46, 38, 34), 0, 0.16)), f.box('metal', 0.5, 1.5, 9, H + 1.6, 0.14, 0.5, L(rgb(44, 48, 54)));
      const hs = Array.from({ length: 12 }, (_, i) => { const a = (road ? dark + 0.9 : x1 + 1) + ((i % 4) * (w - dark - 5 - (road ? 0 : 4))) / 4 + r() * 0.7, y = g + 6 + Math.floor(i / 4) * 3.9 + (i % 2) * 0.1, e = r() < 0.4 ? 0.5 : 0.95; return { u0: a, u1: a + e, y0: y, y1: y + 1.9 }; }).filter((h) => h.u1 < (road ? x0 : w) - 0.3);
      f.wall('stone', dark, w, g + 4.6, H, [...hs, { u0: x0, u1: x1, y0: g + 6, y1: g + 13 }], W); for (const h of hs) win(k, f, h, { deep: 0.14, wall: W, col: rgb(74, 66, 58), nu: 1, nv: 2, use: 0 });
      f.glass(x0, x1, g + 6, g + 13, 0.03, { nu: 3, nv: 3, col: rgb(84, 74, 64), line: 0.05, use: 0 });
      fitOut(k, f, 1.6, w - 0.4, g + 0.05, g + 3.4, -0.3, ['cafe', 'office'], 25), f.box('metal', 0, w, g + 3.4, g + 4.6, -0.3, 0.04, L(rgb(92, 88, 82), 1.6, 0)), f.box('stone', 0, 1.6, g, g + 3.4, -0.3, 0.1, L(rgb(70, 72, 76), 0.8, 0.8)), f.box('stone', w - 0.4, w, g, g + 3.4, -0.3, 0.05, W);
      k.detail(() => { f.frame({ u0: 1.6, u1: w - 0.4, y0: g + 0.05, y1: g + 3.4 }, -0.3, 0.09, 0.12, L(rgb(196, 198, 196)), { u: [w * 0.35, w * 0.62], y: [g + 2.6] }); door(k, f, w * 0.42, w * 0.42 + 1.9, g + 0.05, g + 2.5, -0.26, { leaves: 2, col: rgb(196, 198, 196) }); if (road) f.letters('sogong_studio', w * 0.6, g + 3.75, 0.42, { col: rgb(206, 204, 198), d: 0.05, t: 0.08, day: 0.1, night: 1.2 }); });
    } else f.rect('stone', 0, w, g, H, 0, W), backs(f, 0, w, g, g + 3.4, Math.max(1, Math.round(w / 4)), 0.7, L(rgb(170, 168, 162), 1, 0.8));
    f.box('metal', 0, w, H, H + 0.14, -0.3, 0.06, L(rgb(120, 122, 122)));
  }
  k.roof('conc', R, H, 1, 0.25, W), k.detail(() => { const f = new Face(k, [4811.8, -687.9], [4825.75, -698.15]); for (let i = 0; i < 9; i++) { const a = f.at(1 + i * 1.8, H + 2.5, -0.6), b = f.at(1 + i * 1.8, H + 2.5, -7); k.bar('conc', a, b, 0.14, 0.24, L(rgb(64, 48, 40))); } for (const d of [-0.6, -6.6]) k.bar('conc', f.at(0.6, H + 2.3, d), f.at(16.4, H + 2.3, d), 0.2, 0.26, L(rgb(64, 48, 40))); for (const u of [1, 8, 16]) for (const d of [-0.6, -6.6]) k.bar('conc', f.at(u, H - 1, d), f.at(u, H + 2.3, d), 0.2, 0.2, L(rgb(64, 48, 40))); }), roofKit(k, new Face(k, [4809, -697], [4816, -689]), 1, 6, -2, -6, H - 1, 25, 3);
  // ---- the shop: walls of rough pale blocks, red hoods over its upper windows, a roof of slates on four sides
  const S: V2[] = [[4806.95, -699], [4800.7, -700.1], [4795.9, -706.8], [4798.9, -709.7], [4808.7, -707.35]], y1 = 5.4, yr = 8.7, B = L(rgb(164, 158, 146), 0.75, 0.4, 2), top = inset(S, 1.5);
  for (const f of k.faces(S)) {
    const w = f.len, lo = Math.min(T(...f.a), T(...f.b)) - 1, g = Math.max(T(...f.a), T(...f.b)), road = f.n[0] < -0.4 && w > 5;
    f.rect('brick', 0, w, lo, g + 0.5, 0.06, L(rgb(118, 62, 48), 0.2, 0.065, 2));
    if (road) {
      const u0 = w > 7 ? 2.1 : 0.9; f.box('stone', 0, u0, g + 0.5, 3.4, -0.3, 0, B), f.box('stone', w - 0.5, w, g + 0.5, 3.4, -0.3, 0, B), fitOut(k, f, u0, w - 0.5, g + 0.5, 3.1, -0.25, ['bakery'], 28), f.rect('stone', 0, w, 3.1, y1, 0, B);
      k.detail(() => { f.frame({ u0, u1: w - 0.5, y0: g + 0.5, y1: 3.1 }, -0.22, 0.1, 0.1, L(rgb(150, 118, 48)), { u: [1, 2, 3].map((i) => u0 + ((w - 0.5 - u0) * i) / 4) }); if (w > 7) door(k, f, 0.6, 1.7, g + 0.05, g + 2.4, 0.03, { col: rgb(110, 68, 40) }), f.letters('sogong_maison', w * 0.52, 3.3, 0.42, { col: rgb(136, 52, 92), d: 0.05, t: 0.1, day: 0.1, night: 1.4 });
        for (let i = 0; i < 3; i++) { const c = w * (0.25 + i * 0.25); f.box('metal', c - 0.5, c + 0.5, 3.95, 4.9, 0, 0.05, L(rgb(206, 204, 198))), f.glass(c - 0.42, c + 0.42, 4.02, 4.84, 0.06, { nu: 1, nv: 1, col: PANE, line: 0.03, use: 1 }); for (let j = 0; j < 5; j++) { const a = (j / 5) * 1.5708, b = ((j + 1) / 5) * 1.5708, p = (t: number, u: number): V3 => f.at(c + u, 4.72 + Math.sin(t) * 0.55, 0.06 + Math.cos(t) * 0.7); k.quad('conc', p(a, -0.62), p(a, 0.62), p(b, 0.62), p(b, -0.62), L(rgb(140, 54, 46))), k.quad('conc', p(b, -0.6), p(b, 0.6), p(a, 0.6), p(a, -0.6), L(rgb(96, 38, 34))); } } });
    } else f.rect('stone', 0, w, g + 0.5, y1, 0, B), camera(k, f, 1, 3.6);
    f.box('conc', -0.3, w + 0.3, y1, y1 + 0.16, -0.2, 0.42, L(rgb(54, 50, 48)));
  }
  const o = inset(S, -0.4); o.forEach((a, i) => { const b = o[(i + 1) % o.length], c = top[(i + 1) % top.length], d = top[i]; k.quad('conc', [a[0], y1 + 0.14, a[1]], [b[0], y1 + 0.14, b[1]], [c[0], yr, c[1]], [d[0], yr, d[1]], L(rgb(60, 54, 50), 0.32, 0.24, 2)); }), k.cap('conc', top, yr, L(rgb(80, 76, 72)));
  // the low white shed at the corner with two small counters (#29)
  const D: V2[] = [[4801.8, -716.35], [4806, -716.1], [4805.45, -709.1], [4799.25, -709.45], [4796.1, -712.35]]; for (const f of k.faces(D)) { const w = f.len, lo = Math.min(T(...f.a), T(...f.b)) - 1, g = Math.max(T(...f.a), T(...f.b)), rd = f.n[0] < -0.5; f.rect('stone', 0, w, lo, 5, 0, L(rgb(186, 182, 166), 0, 0)); if (rd) { fitOut(k, f, 0.4, w - 0.4, g + 0.05, 2.5, 0.06, ['market'], 29), f.box('face', 0.2, w - 0.2, 2.55, 3.3, 0.05, 0.25, { col: f.n[1] > 0 ? rgb(176, 84, 108) : rgb(204, 200, 192), aux: [0.08, 0.9, 0] }), k.detail(() => f.frame({ u0: 0.3, u1: w - 0.3, y0: g + 0.05, y1: 2.5 }, 0.06, 0.1, 0.12, L(rgb(60, 60, 60)), { u: [w / 2] })); } } k.roof('conc', D, 5, 0.3, 0.2, L(rgb(150, 146, 134)));
  void planter; void glass;
}
