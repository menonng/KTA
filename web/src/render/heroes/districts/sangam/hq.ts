// 상암: the broadcaster's head office along 성암로: one long sheet of sky-blue glass bent like a bow, with a hole through it
// over the way in to the square; on its square side white floors with louvres, and a block of white sheet full of small windows.
import { inset, type Kit, rgb, rng, shade, type V2, type V3 } from '../../kit';
import { DARK, drape, every, face, FOOT, L, lobby, sheet, shops, skin, type Skin, STEEL, top, WHITE } from './parts';
import { bench, planter } from '../itaewon/extras';
import { landFrom } from './land';
import { ON } from './pavements';

/** Outlines from OpenStreetMap; heights read from street photographs (docs/districts/sangam.md). */
const F0: V2 = [-2910.23, -2568.03], F1: V2 = [-2941.3, -2595.2], F2: V2 = [-2981.9, -2628.9], F3: V2 = [-2990.8, -2636.3], F4: V2 = [-3017, -2654.9], F5: V2 = [-3044, -2673.2], F6: V2 = [-3067.3, -2687.45];
const B0: V2 = [-2926.22, -2551.97], B1: V2 = [-2964.6, -2582.7], B2: V2 = [-3006.2, -2615.9], B3: V2 = [-3077, -2672.7];
const H = 66.4, SOF = 9, HOLE = 46.6;
const sky: Skin = { fh: 4.1, band: 1, pane: 1.5, col: rgb(74, 116, 136), bandCol: rgb(92, 134, 150), mix: 0.2, line: 0.03 };
const deep: Skin = { fh: 4.1, band: 1.1, pane: 1.5, col: rgb(38, 72, 98), bandCol: rgb(44, 84, 112), mix: 0.22, line: 0.04 };
/** The square side: white floor slabs, a strip of blue windows over each, a thin white grating standing before them. */
const floors = (k: Kit, a: V2, b: V2, y0: number, y1: number, seed: number) => {
  const f = face(k, a, b), n = Math.round((y1 - y0) / 4.1), h = (y1 - y0) / n;
  for (let i = 0; i < n; i++) {
    const y = y0 + i * h;
    f.box('metal', 0, f.len, y, y + 1.5, 0, 0.25, L(WHITE, 2.4, 0)), sheet(f, 0, f.len, y + 1.5, y + h, 0, { nu: Math.round(f.len / 1.5), nv: 1, col: shade(rgb(60, 92, 118), 0.9 + ((i * 7 + seed) % 5) * 0.05), line: 0.05 });
    f.box('metal', 0, f.len, y + 1.35, y + 1.47, 0.25, 1.15, L(rgb(196, 198, 196), 1.5, 0), true);
    k.detail(() => { for (let u = 1.5; u < f.len; u += 3) f.box('metal', u - 0.05, u + 0.05, y + 1.47, y + h, 0.9, 1.05, L(rgb(192, 194, 192))); });
  }
  return f;
};
export function hq(k: Kit) {
  const R = rng(7), land = landFrom(ON.hq);
  // ---- the south-east block, standing on posts
  const front = face(k, F0, F1), end = face(k, B0, F0);
  skin(front, 0, front.len, SOF, H, 0, sky, 1), skin(end, 0, end.len, SOF, H, 0, deep, 2);
  const se = [F0, B0, B1, F1];
  k.cap('metal', se, SOF, L(rgb(104, 108, 110), 1.5, 1.5), true);
  floors(k, B1, B0, SOF, H, 1);
  { const w = face(k, F1, B1); skin(w, 0, w.len, SOF, HOLE, 0, sky, 4); }
  // thin white lines on the street glass, each only so long, at no storey's height in particular
  k.detail(() => { for (let i = 0; i < 26; i++) { const y = SOF + 3 + R() * (H - SOF - 5), a = R() * front.len * 0.7, b = Math.min(front.len, a + 4 + R() * 14); front.box('metal', a, b, y, y + 0.16, 0, 0.16, L(rgb(176, 188, 190))); } for (const [u, i, j] of [[4, 2, 3], [9, 5, 1], [14, 8, 2], [8, 9, 1]] as const) end.box('metal', u, u + 1.4 * j, SOF + i * 4.1 + 1.3, SOF + i * 4.1 + 2.2, 0, 0.3, L(rgb(34, 50, 60)), true); });
  for (const f of [front, end]) f.box('metal', f === front ? 0 : f.len - 0.3, f === front ? 0.3 : f.len, SOF, H + 0.6, 0, 0.3, L(rgb(188, 196, 198))), f.box('metal', 0, f.len, H - 0.1, H + 0.7, 0, 0.2, L(rgb(150, 164, 170)));
  // steel trays of louvres standing off the corner to the square, one to a storey, and the grating over the roof's edge
  for (let y = SOF + 14; y < H + 3; y += 4.1) {
    const f = face(k, B1, B0), e = f.len - 7.4; f.box('metal', e, f.len + 0.1, y, y + 0.16, 0.2, 3, L(rgb(96, 104, 108), 0.25, 0), true);
    k.detail(() => { for (const u of [e + 0.2, e + 3.6, e + 7]) f.box('metal', u, u + 0.12, y - 1.3, y, 0.2, 2.9, L(STEEL), true), f.box('metal', u, u + 0.12, y - 1.3, y + 1, 2.8, 2.95, L(STEEL), true); });
  }
  // ---- the span over the hole
  const hf = face(k, F1, F2), lo = (u: number) => HOLE - 1.4 + (u / hf.len) * 1.4, hb = face(k, B2, B1);
  skin(hf, 0, hf.len, HOLE, H, 0, sky, 5), floors(k, B2, B1, HOLE, H, 2);
  k.cap('metal', [F1, F2, B2, B1], HOLE, L(rgb(56, 62, 66), 1.5, 1.5), true);
  hf.box('metal', 0, hf.len, lo(0), HOLE + 0.7, -0.4, 0.25, L(rgb(40, 46, 52), 1.5, 0)), hb.box('metal', 0, hb.len, lo(0), HOLE, -0.4, 0.3, L(WHITE, 1.5, 0));
  // the black box hung on the beam where the hole begins
  hf.box('metal', 3.4, 9, 43.2, 52.4, 0.2, 3.3, L(rgb(28, 30, 34), 1.4, 1.5), true);
  k.detail(() => { for (const y of [44, 47.8, 51.6]) hf.box('metal', 3.35, 9.05, y, y + 0.1, 3.3, 3.36, L(rgb(64, 66, 70))); });
  // ---- the north-west block, its front bent
  const P = [F2, F3, F4, F5, F6];
  for (let i = 0; i + 1 < P.length; i++) { const f = face(k, P[i], P[i + 1]); skin(f, 0, f.len, SOF + 2, H, 0, sky, 10 + i), f.box('metal', 0, f.len, H - 0.1, H + 0.7, 0, 0.2, L(rgb(150, 164, 170))); shops(k, f, 0, f.len, SOF + 1.6, ['lobby', 'cafe', 'office'], 3 + i, { full: 13, door: 12, post: 2 }), f.box('metal', 0, f.len, SOF + 1.5, SOF + 2.1, 0, 0.35, L(rgb(120, 132, 138), 2, 0)); }
  { const f = face(k, B2, F2); skin(f, 0, f.len, 11, HOLE, 0, { ...sky, col: rgb(58, 88, 98), bandCol: rgb(96, 112, 116) }, 20), skin(f, 0, f.len, HOLE, HOLE + 0.01, 0, sky, 21), f.rect('stone', 0, f.len, -1.5, 11, 0, L(rgb(150, 150, 144), 1.2, 0.6)); }
  { const f = face(k, F6, B3); skin(f, 0, f.len, SOF + 2, H, 0, deep, 22), shops(k, f, 0, f.len, SOF + 1.6, ['office', 'lobby'], 8); }
  { const f = floors(k, B3, B2, 13, H, 3); f.rect('stone', 0, f.len, -1.5, 13, 0, L(rgb(168, 168, 162), 1.5, 0.75)); k.detail(() => { for (const u of every(3, f.len - 3, 14)) for (const y of [2.2, 6.4, 10]) f.glass(u - 1, u + 1, y, y + 2, 0.02, { nu: 2, nv: 1, col: rgb(64, 84, 96), line: 0.05 }); }); }
  // roofs: gravel and green decks, the white grating over the whole square edge
  top(k, [F0, B0, B1, B2, F2, F1], H, 3, { deck: rgb(86, 116, 84), plant: 9, col: rgb(150, 160, 164) }), top(k, [F2, B2, B3, F6, F5, F4, F3], H, 4, { deck: rgb(86, 116, 84), plant: 12, col: rgb(150, 160, 164) });
  { const f = face(k, B3, B0), g = L(rgb(198, 200, 198));
    for (const d of [0.4, 1.3, 2.2, 3.1]) f.box('metal', 0, f.len, H + 2.1, H + 2.3, d - 0.18, d + 0.18, g, true);
    for (const u of every(1, f.len - 1, 26)) f.box('metal', u - 0.1, u + 0.1, H - 0.4, H + 2.2, 0.2, 3.3, L(rgb(188, 190, 188)), true);
    k.box('metal', ...([-2946, H - 1.4, -2577] as V3), 11, 4, 4.5, -0.69, L(rgb(150, 155, 156), 0.24, 0)), k.box('metal', -3028, H - 1.4, -2647, 16, 4, 5, -0.67, L(rgb(150, 155, 156), 0.24, 0)); }
  // ---- posts and the hall under the south-east block
  for (const [u, d] of [[3, -2], [13, -2], [23, -2], [33, -2], [3, -12], [13, -12], [23, -12]] as const) { const p = front.xz(u, d); k.box('conc', p[0], -1.6, p[1], 0.75, SOF + 1.6, 0.75, 0.69, L(rgb(176, 175, 169), 1.5, 1.5)); }
  { const q = (u: number, d: number) => front.xz(u, d), r = [q(40, -4), q(7, -4), q(7, -19), q(40, -19)]; k.faces(r).forEach((f, i) => { f.rect('stone', 0, f.len, -1.5, 0.05, 0, L(FOOT, 1.2, 0)); lobby(k, f, 0, f.len, 0.05, SOF, 0, 50 + i, { deep: 5.5 }); }); }
  // ---- signs
  { const f = face(k, B2, B1); f.letters('sangam_hq', f.len / 2, HOLE + 9.7, 2.2, { col: rgb(206, 104, 62), side: rgb(120, 62, 40), d: 1.25, t: 0.22, day: 0.1, night: 1.1 }); }
  // ---- the slope of pines and maples to 성암로, its hedge, seats
  k.detail(() => {
    for (let i = 0; i < 10; i++) { const p = front.xz(3 + i * 3.8, 5 + (i % 3) * 2.6); k.pine(p[0], land(p[0], p[1]) - 0.1, p[1], 7 + R() * 2.5, 300 + i); }
    for (let i = 0; i < 40; i++) { const p = front.xz(1 + i, 12.2 + R()); k.shrub(p[0], land(p[0], p[1]) - 0.05, p[1], 0.55 + R() * 0.2, 900 + i); }
    for (let i = 0; i < 4; i++) bench(k, front, 6 + i * 8, 8 + i * 8, 2.2, land(-2920, -2580));
  });
  { const q = (u: number, d: number) => front.xz(u, d); drape(k, 'conc', [q(-1, 3.4), q(40, 3.4), q(40, 13), q(-1, 13)], 0.03, L(rgb(104, 92, 66)), land); }
}
/** What stands at its foot: two arms of glass with an alley between them. */
export function hqFoot(k: Kit) {
  // ---- the glazed arms at the foot: one to the hole, one to the square
  const arm = (r: V2[], h: number, seed: number) => {
    k.faces(r).forEach((f, i) => {
      if (f.len < 2) return void f.rect('glass', 0, f.len, -1.5, h, 0, L(rgb(70, 96, 104), 0, 0, -1));
      f.rect('stone', 0, f.len, -1.5, 0.1, 0, L(FOOT, 1.2, 0)), f.len > 8 ? shops(k, f, 0, f.len, 4.6, i % 2 ? ['cafe', 'bakery', 'books'] : ['lobby', 'cafe', 'market'], seed + i, { full: 13, door: 10, post: 1.9 }) : f.glass(0, f.len, 0.1, 4.6, 0, { nu: Math.ceil(f.len / 1.5), nv: 2, col: rgb(60, 84, 92), use: 2 });
      f.box('metal', 0, f.len, 4.6, 5.1, 0, 0.3, L(rgb(126, 138, 142), 2, 0)), sheet(f, 0, f.len, 5.1, h, 0, { nu: Math.ceil(f.len / 1.6), nv: 3, col: rgb(78, 108, 114), line: 0.035, use: 2 }), f.box('metal', 0, f.len, h, h + 0.35, -0.2, 0.25, L(rgb(168, 176, 178), 2, 0));
    });
    k.cap('metal', r, h + 0.3, L(rgb(118, 124, 124), 1.5, 1.5)), k.cap('glass', inset(r, 2.2), h + 0.36, L(rgb(70, 100, 108), 0.03, 0.03, -1));
  };
  arm([[-2944.3, -2618], [-2957.6, -2628.1], [-2968.5, -2634.6], [-2981.4, -2640.6], [-2989.6, -2636.4], [-2981.5, -2629.4], [-3004.5, -2617.2], [-3002.9, -2606.5], [-3004.3, -2599], [-3001.5, -2587.2]], 10.6, 60);
  arm([[-2963.6, -2582], [-2993.2, -2566.4], [-2996.8, -2573.7], [-2934.3, -2607], [-2926.7, -2599], [-2918.2, -2586], [-2923, -2580], [-2941.3, -2594.8]], 10.2, 70);
  // the two footbridges of glass over the alley between them
  for (const [a, b] of [[[-2941.5, -2602], [-2950, -2615.5]], [[-2967, -2589.5], [-2975, -2602.5]]] as [V2, V2][]) { const f = face(k, a, b), g = face(k, f.xz(f.len, -3.2), f.xz(0, -3.2)); for (const q of [f, g]) q.glass(0, q.len, 6, 9, 0, { nu: 9, nv: 1, col: rgb(84, 112, 118), line: 0.05 }), q.box('metal', 0, q.len, 5.5, 6, -0.1, 0.1, L(STEEL, 1.5, 0)); k.quad('metal', f.at(0, 9, 0), f.at(f.len, 9, 0), f.at(f.len, 9, -3.2), f.at(0, 9, -3.2), L(STEEL, 1.5, 1.5)), k.quad('metal', f.at(0, 5.5, -3.2), f.at(f.len, 5.5, -3.2), f.at(f.len, 5.5, 0), f.at(0, 5.5, 0), L(DARK, 1.5, 1.5)); }
}
/** The white block on the square. */
export function hqWhite(k: Kit) {
  // ---- green glass below, white sheet with small square windows above
  const C: V2[] = [[-2931.86, -2556.56], [-2953.07, -2530.94], [-2962.62, -2538.01], [-2970, -2540.6], [-2976.91, -2546.43], [-2982.82, -2551.89], [-2988, -2557.6], [-2991.39, -2563.39], [-2993.2, -2567], [-2964.3, -2582.3]], MID = 13.6, TOP = 20.4;
  const white = L(rgb(186, 189, 190), 1.6, 1.55);
  k.faces(C).forEach((f, i) => {
    if (i === 8 || f.len < 0.5) return;
    shops(k, f, 0, f.len, 4.4, ['cafe', 'books', 'bakery', 'clothes'], 80 + i, { full: 13, door: 11, post: 1.9, col: rgb(70, 84, 84) });
    f.box('metal', 0, f.len, 4.4, 5, -0.1, 0.35, L(rgb(120, 134, 132), 2, 0));
    skin(f, 0, f.len, 5, MID, 0, { fh: 3.8, band: 0.6, pane: 1.5, nv: 2, col: rgb(82, 112, 106), bandCol: rgb(104, 128, 122), line: 0.05, mix: 0.16 }, 90 + i);
    f.rect('metal', 0, f.len, MID, TOP, 0.12, white, i * 20), k.quad('metal', f.at(0, MID, 0), f.at(f.len, MID, 0), f.at(f.len, MID, 0.12), f.at(0, MID, 0.12), white);
    const n = Math.max(1, Math.round(f.len / 1.6)), w = f.len / n;
    for (let r = 0; r < 4; r++) for (let j = 0; j < n; j++) { const u = (j + 0.5) * w, y = MID + 1 + r * 1.55; if ((j * 7 + r * 5 + i) % 11 === 0) continue; sheet(f, u - 0.36, u + 0.36, y - 0.36, y + 0.36, 0.13, { nu: 1, nv: 1, col: rgb(46, 60, 72), line: 0 }); }
    k.detail(() => { f.wash(0.5, f.len - 0.5, MID + 0.2, MID + 7, 0.16, rgb(84, 92, 100)); });
  });
  top(k, C, TOP, 9, { deck: rgb(86, 116, 84), plant: 8, col: rgb(190, 191, 189) });
  k.detail(() => { for (let i = 0; i < 4; i++) planter(k, face(k, C[2], C[1]), 0.6 + i * 2.9, 2.6 + i * 2.9, 2.4, 3.4, landFrom(ON.hq)(-2957, -2532), 0.45, L(rgb(140, 138, 132), 1.2, 0), 950 + i * 9); });
}
