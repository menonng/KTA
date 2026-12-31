// Towers along 한강대로 south of the station: the hotel slab, the dark glass one, the beige flats, the blue hexagon, the
// waving flats and the music company's (docs/districts/yongsan.md says which measures are read and which are guessed).
import { Face, type Kit, type RGB, type V2 } from '../../kit';
import { curtain, DARK, dir, hedge, inset, L, louvres, off, plant, rgb, shops, STEEL } from './parts';

type Lk = ReturnType<typeof L>;
/** Uprights down a wall, `gap` apart: near and far alike when `far`. */
function fins(k: Kit, f: Face, y0: number, y1: number, gap: number, w: number, d: number, l: Lk, far = true) {
  const n = Math.max(1, Math.round(f.len / gap)), go = () => { for (let i = 0; i <= n; i++) { const u = (f.len * i) / n; f.box('metal', Math.max(0, u - w / 2), Math.min(f.len, u + w / 2), y0, y1, 0, d, l, true); } };
  if (far) go(); else k.detail(go);
}
/** Stone with a window in every bay of every storey: glass behind, piers and spandrels before it. */
export function punched(f: Face, y0: number, y1: number, storey: number, bay: number, wall: Lk, glass: RGB, o: { win?: number; pier?: number; blank?: number[]; mat?: 'stone' | 'metal' | 'conc' } = {}) {
  const n = Math.max(1, Math.round((y1 - y0) / storey)), h = (y1 - y0) / n, m = Math.round(f.len / bay), mat = o.mat ?? 'stone', win = o.win ?? 0.55, p = o.pier ?? 0.42;
  if (m < 1) return f.rect(mat, 0, f.len, y0, y1, 0, wall);
  const w = f.len / m;
  f.glass(0, f.len, y0, y1, -0.18, { nu: m * 2, nv: n, col: glass, line: 0.05, use: 1 });
  for (let i = 0; i <= m; i++) f.box(mat, Math.max(0, i * w - (w * p) / 2), Math.min(f.len, i * w + (w * p) / 2), y0, y1, -0.18, 0, wall);
  for (let i = 0; i < n; i++) f.rect(mat, 0, f.len, y0 + i * h, y0 + i * h + h * (o.blank?.includes(i) ? 1 : 1 - win), 0.01, wall);
}

const HOTEL: V2[] = [[3418.6, 3269.85], [3451.1, 3292.7], [3448.95, 3296.1], [3452.25, 3298.25], [3445.3, 3307.65], [3442.15, 3305.3], [3434.35, 3315.8], [3402.05, 3293.65], [3404.1, 3291.0], [3400.9, 3288.5], [3406.1, 3281.7], [3409.4, 3283.85]];
export function hotel(k: Kit) {
  const white = L(200, 203, 206), blue = rgb(76, 112, 146), slate = L(58, 62, 68, 1.2, 0.6), top = 143;
  const parts: [number, number, number][] = [[24, 51.5, 8], [54, 78.5, 7], [81.5, top - 1.2, 18]];
  for (const f of k.faces(HOTEL)) {
    // the foot: tall blue glass in a dark frame
    f.glass(0, f.len, 9.6, 21.5, 0, { nu: Math.max(1, Math.round(f.len / 2.3)), nv: 5, col: rgb(62, 108, 146), line: 0.045, use: 3 });
    f.box('stone', 0, f.len, 21.5, 24, -0.3, 0.35, slate);
    f.box('stone', 0, f.len, 7, 9.6, -0.3, 0.35, slate);
    if (f.len > 25) {
      shops(k, f, 6, f.len - 6, 0.1, 7, 0, ['lobby'], 610 + Math.round(f.len), DARK);
      for (const [a, b] of [[0, 6], [f.len - 6, f.len]]) f.glass(a, b, 0.1, 7, 0, { nu: 3, nv: 2, col: rgb(66, 84, 96), line: 0.05, use: 3 });
    } else f.glass(0, f.len, 0.1, 7, 0, { nu: Math.max(1, Math.round(f.len / 2)), nv: 2, col: rgb(52, 62, 70), line: 0.05, use: 3 });
    for (let u = 0; u <= f.len + 0.1; u += f.len / Math.max(1, Math.round(f.len / 8))) f.box('stone', Math.max(0, u - 0.35), Math.min(f.len, u + 0.35), 0, 21.5, 0, 0.3, slate);
    for (const [a, b, n] of parts) {
      curtain(f, 0, f.len, a, b, 0, { storeys: n, bay: 1.35, glass: blue, use: 1, line: 0.03 });
      if (f.len > 3) fins(k, f, a, b, 2.7, 1.05, 0.28, white);
      else f.rect('metal', 0, f.len, a, b, 0.05, white);
      f.box('metal', 0, f.len, b, b + 0.7, 0, 0.32, white, true);
    }
    for (const y of [52.2, 79.2]) f.rect('metal', 0, f.len, y, y + 2.3, -0.25, L(40, 58, 78, 1.3, 0));
    f.box('metal', 0, f.len, top - 0.5, top, -0.4, 0.3, white, true);
  }
  k.cap('conc', HOTEL, top - 1.4, L(140, 142, 142));
  plant(k, HOTEL, top - 1.4, 31, 9);
  // two pieces the map gives the tower's height: the porch and the wall of the car ramp beside it
  for (const [r, h] of [[[[3442.6, 3279.25], [3438.9, 3284.15], [3430.1, 3277.95], [3433.9, 3272.95]], 6.4], [[[3432, 3270.9], [3433.4, 3272.65], [3430, 3277.55], [3419.8, 3270.35], [3421.85, 3267.25], [3428.25, 3271.65], [3445.8, 3247.55], [3447.85, 3249.5]], 4.2]] as [V2[], number][]) k.block('stone', r, 0, h, slate);
  const n = new Face(k, HOTEL[1], HOTEL[0]), e = new Face(k, HOTEL[6], HOTEL[4]);
  for (const [f, a] of [[n, 0.5], [e, 0.5]] as const) f.letters('yongsan_saebit', f.len * a, 137.2, 3.1, { col: rgb(214, 216, 216), side: rgb(120, 124, 130), d: 0.35, t: 0.25, day: 0.1, night: 1 });
  k.detail(() => n.letters('yongsan_saebit', n.len / 2, 7.7, 1.15, { col: rgb(216, 216, 212), d: 0.38, t: 0.08, day: 0.12, night: 1 }));
}

const GLASS: V2[] = [[3546.75, 3300.95], [3527.35, 3327.15], [3492.45, 3301.6], [3511.85, 3275.4]];
export function darkglass(k: Kit) {
  const top = 155, sky = rgb(58, 74, 88), frame = L(176, 181, 185), sill = L(150, 157, 163);
  k.faces(GLASS).forEach((f) => {
    const o = (f.b[0] - f.a[0]) * 0.79 + (f.b[1] - f.a[1]) * 0.6, avenue = Math.abs(o) < 8 && (f.a[0] + f.b[0]) / 2 > 3530;
    f.glass(0, f.len, 0.2, 9, -0.4, { nu: Math.round(f.len / 1.8), nv: 3, col: rgb(60, 70, 76), line: 0.05, use: 3 });
    f.box('metal', 0, f.len, 9, 10.2, -0.6, 0.1, DARK, true);
    // the lower part draws back by half a metre under a dark line; a slit splits the upper part
    curtain(f, 0, f.len, 10.2, 34, -0.35, { storeys: 6, bay: 1.5, glass: rgb(44, 56, 66), band: 1.1, bandLook: L(48, 58, 68, 1.5, 0), use: 1 });
    f.rect('metal', 0, f.len, 34, 36, -0.7, L(26, 29, 33));
    const mid = f.len * 0.5;
    for (const [a, b] of [[0, mid - 0.9], [mid + 0.9, f.len]]) curtain(f, a, b, 36, top - 5, 0, { storeys: 31, bay: 1.5, glass: sky, band: 0.95, bandLook: L(74, 88, 100, 1.5, 0), use: 1, line: 0.03 });
    f.rect('metal', mid - 0.9, mid + 0.9, 36, top - 5, -0.6, L(30, 34, 38, 0, 3.7));
    if (avenue) for (let i = 0; i <= 31; i++) f.box('metal', 0, f.len, 36 + (i * (top - 41)) / 31 - 0.12, 36 + (i * (top - 41)) / 31 + 0.12, 0, 0.5, sill, true);
    f.glass(0, f.len, top - 5, top, 0.05, { nu: Math.round(f.len / 1.5), nv: 2, col: rgb(78, 94, 108), line: 0.03, use: -1 });
    f.box('metal', 0, f.len, top - 0.35, top + 0.1, -0.3, 0.2, frame, true);
    for (const u of [0, f.len]) f.box('metal', Math.max(0, u - 0.35), Math.min(f.len, u + 0.35), 36, top, -0.1, 0.3, frame);
  });
  k.cap('metal', GLASS, 36, DARK, true);
  k.cap('conc', GLASS, top - 3.6, L(140, 142, 142));
  plant(k, GLASS, top - 3.6, 41, 9);
}

const BEIGE: V2[] = [[3482.4, 3322.2], [3482.85, 3331], [3489.45, 3336.35], [3503.3, 3337.85], [3501.7, 3352.6], [3492.15, 3351.6], [3487.5, 3356.9], [3486.7, 3369.15], [3473.15, 3368.25], [3473.85, 3357.7], [3466.8, 3352.25], [3456.45, 3353.9], [3454.3, 3340.45], [3464.55, 3338.85], [3469.5, 3331.15], [3469.05, 3322.9]];
export function beige(k: Kit) {
  const stone = L(196, 187, 172, 1.2, 0.8), pale = L(204, 197, 184, 1.4, 1), g = rgb(74, 104, 104), top = 147;
  for (const f of k.faces(BEIGE)) {
    f.rect('stone', 0, f.len, 0, 5.6, 0, L(150, 142, 130, 1, 0.8));
    if (f.len > 9) f.glass(1, f.len - 1, 0.3, 4.6, 0.04, { nu: Math.round(f.len / 1.6), nv: 2, col: rgb(54, 62, 66), line: 0.05, use: 2 });
    f.box('stone', 0, f.len, 5.6, 6.3, 0, 0.35, pale, true);
    // one blank storey, a little above the middle (the refuge floor), and two under a cornice at the top
    punched(f, 6.3, 135.5, 3.02, 2.85, stone, g, { blank: [28], win: 0.6, pier: 0.34 });
    f.box('stone', 0, f.len, 135.5, 136.1, 0, 0.45, pale, true);
    punched(f, 136.1, 142.4, 3.15, 2.85, pale, g, { win: 0.6, pier: 0.34 });
    f.box('stone', 0, f.len, 142.4, 143, 0, 0.45, pale, true);
    f.rect('stone', 0, f.len, 143, top, 0, pale);
  }
  k.cap('conc', BEIGE, top - 1.2, L(150, 146, 138));
  const core: V2[] = [[3470, 3336], [3484, 3337.5], [3482.6, 3352], [3468.6, 3350.5]];
  k.block('stone', core, top - 1.2, top + 7, pale);
  plant(k, BEIGE, top - 1.2, 51, 8);
}

const HEX: V2[] = [[3641.6, 3344.75], [3638.5, 3379.75], [3627.75, 3394.6], [3603.95, 3377.55], [3606.05, 3342.45], [3616.3, 3327.55]];
export function blue(k: Kit) {
  const top = 150, white = L(202, 206, 209), dark = rgb(44, 56, 68), sky = rgb(88, 134, 162), panel = L(198, 201, 203, 1.5, 1.2);
  k.faces(HEX).forEach((f) => {
    const m: V2 = [(f.a[0] + f.b[0]) / 2, (f.a[1] + f.b[1]) / 2], bright = m[1] > 3384 || m[0] > 3638;
    // where the bright side meets the avenue: a white wall with a few small windows
    const w = bright && m[0] < 3620 ? 9 : 0;
    f.glass(0, f.len, 0.2, 11.5, -0.3, { nu: Math.round(f.len / 2), nv: 4, col: rgb(74, 98, 108), line: 0.05, use: 3 });
    f.box('metal', 0, f.len, 11.5, 12.3, -0.4, 0.3, white, true);
    curtain(f, w, f.len, 12.3, top - 6, 0, { storeys: 34, bay: 1.5, glass: bright ? sky : dark, band: 0.85, bandLook: bright ? L(110, 144, 164, 1.5, 0) : L(58, 68, 78, 1.5, 0), use: 0, line: 0.03 });
    if (w) {
      f.rect('metal', 0, w, 0.2, top, 0.12, panel);
      for (let i = 0; i < 34; i++) for (let j = 0; j < 2; j++) if ((i * 7 + j * 5) % 3) f.rect('glass', 2.2 + j * 4, 2.9 + j * 4, 13.6 + i * 3.9, 15.2 + i * 3.9, 0.14, { col: rgb(52, 62, 70), aux: [0, 0, 0] });
    }
    const n = Math.round((f.len - w) / 1.5);
    for (let i = 0; i <= n; i++) if (bright ? (i * 5) % 7 !== 3 : i % 2 === 0) { const u = w + ((f.len - w) * i) / n; f.box('metal', Math.max(0, u - 0.09), Math.min(f.len, u + 0.09), 12.3, top - 6, 0, 0.32, bright ? white : L(96, 104, 112)); }
    louvres(f, 0, f.len, top - 6, top - 0.6, 0, 0.9, bright ? white : L(120, 126, 132), Math.round(f.len / 6), L(60, 64, 68));
    f.box('metal', 0, f.len, top - 0.6, top + 0.1, -0.5, 0.35, white, true);
  });
  k.cap('conc', HEX, top - 5, L(140, 142, 142));
  plant(k, HEX, top - 5, 61, 8);
  // (the folded white roof over the way in from the avenue)
  const f = k.faces(HEX).find((q) => q.a[1] > 3376 && q.b[1] > 3376 && q.a[0] < 3630)!;
  k.quad('metal', f.at(10, 3.6, 0.1), f.at(10, 3.6, 3.2), f.at(14, 6.8, 3.2), f.at(14, 6.8, 0.1), white);
  k.quad('metal', f.at(14, 6.8, 0.1), f.at(14, 6.8, 3.2), f.at(18, 3.6, 3.2), f.at(18, 3.6, 0.1), white);
  k.quad('metal', f.at(14, 6.7, 0.1), f.at(14, 6.7, 3.2), f.at(10, 3.5, 3.2), f.at(10, 3.5, 0.1), STEEL);
  k.quad('metal', f.at(18, 3.5, 0.1), f.at(18, 3.5, 3.2), f.at(14, 6.7, 3.2), f.at(14, 6.7, 0.1), STEEL);
}

const WAVE: V2[] = [[3841.5, 3321], [3842.6, 3323.8], [3838.2, 3330.4], [3838.45, 3333.45], [3839.6, 3335.75], [3845.25, 3340.05], [3845.7, 3341.4], [3842.5, 3346.85], [3836.45, 3353.8], [3829.3, 3349.3], [3823.35, 3349.35], [3819.35, 3354.85], [3816.8, 3355.6], [3811.3, 3352.8], [3806.5, 3348.35], [3806.3, 3346.1], [3811.1, 3338.8], [3810.6, 3333.95], [3804.8, 3329], [3804.9, 3327.1], [3812.9, 3317.25], [3818.6, 3320.95], [3824.85, 3320.7], [3829.85, 3315.35], [3832.8, 3314.6], [3837.4, 3317.1]];
export function wave(k: Kit) {
  const slab = L(150, 156, 160), grey = L(118, 126, 132), glass = rgb(66, 84, 98), top = 118;
  for (const f of k.faces(WAVE)) {
    f.glass(0, f.len, 0.2, 40, 0, { nu: Math.max(1, Math.round(f.len / 1.6)), nv: 12, col: rgb(62, 86, 112), line: 0.05, use: 1 });
    f.glass(0, f.len, 40, top, 0, { nu: Math.max(1, Math.round(f.len / 1.6)), nv: 25, col: glass, line: 0.04, use: 1 });
    for (let i = 0; i < 25; i++) f.rect('metal', 0, f.len, 40 + i * 3.12, 40 + i * 3.12 + 1, 0.16, slab);
    f.box('metal', 0, 0.35, 0, top + 1, 0, 0.3, grey);
    if (f.len > 5) f.box('metal', f.len / 2 - 0.25, f.len / 2 + 0.25, 40, top + 1, 0, 0.35, grey);
    f.rect('metal', 0, f.len, top, top + 1.2, 0.05, grey);
  }
  k.cap('conc', WAVE, top, L(136, 140, 142));
  // four round heads over the lobes, the tallest to the south
  for (const [x, z, r, h] of [[3835, 3325, 7.5, 7], [3837, 3342, 7.5, 10], [3816, 3345, 7, 12], [3815, 3327, 7, 8]]) {
    k.tube('metal', x, z, r, top, top + h, L(112, 122, 130, 2, 1.6), 20);
    k.tube('metal', x, z, r * 0.55, top + h, top + h + 2.6, grey, 14);
  }
}

/** The music company's (한강대로 42): two slabs slipped along each other, on a lighter block over an open foot. */
export function music(k: Kit) {
  const a: V2 = [3399.4, 3602.6], t = dir([3398.75, 3601.9], [3440.15, 3632.1]), at = (s: number, v: number) => off(a, t, s, v);
  const rect = (s0: number, s1: number, v0: number, v1: number): V2[] => [at(s0, v0), at(s1, v0), at(s1, v1), at(s0, v1)];
  const glass = rgb(56, 66, 76), fin = L(74, 80, 88), rail = L(92, 99, 107), top = 96.5;
  // off() goes to the left of t, which is the outline's inner side when v is positive
  const L1 = rect(7, 50, 0, 18), L2 = rect(0, 43.5, 18, 33.4), all = rect(0, 50, 0, 33.4);
  for (const r of [L1, L2]) for (const f of k.faces(r)) {
    f.glass(0, f.len, 27, top, 0, { nu: Math.round(f.len / 1.35), nv: 34, col: glass, line: 0.03, use: 0 });
    fins(k, f, 27, top, 1.35, 0.1, 0.3, fin, false);
    for (let i = 0; i <= 17; i++) f.box('metal', 0, f.len, 27 + i * 4.09 - 0.1, 27 + i * 4.09 + 0.1, 0, 0.16, rail);
  }
  k.cap('conc', L1, 88, L(120, 122, 122));
  k.cap('conc', L2, 78 + 10, L(110, 120, 96));
  hedge(k, at(4, 24), at(40, 24), 88, 1.1, 71, 2.6);
  k.block('metal', rect(12, 40, 10, 22), 88, 101, L(96, 102, 108, 1.4, 1.4));
  // the wider block under them
  for (const f of k.faces(all)) {
    f.glass(0, f.len, 8.4, 27, 0, { nu: Math.round(f.len / 1.35), nv: 5, col: rgb(74, 88, 98), line: 0.035, use: 0 });
    fins(k, f, 8.4, 27, 2.7, 0.12, 0.3, fin, false);
    f.box('metal', 0, f.len, 7, 8.4, -0.5, 0.5, L(190, 193, 195), true);
    f.box('metal', 0, f.len, 26.6, 27.2, -0.3, 0.35, rail, true);
  }
  k.cap('metal', all, 27, L(120, 124, 126, 1, 1));
  // an amber ceiling over the open edge, grey stone behind tall glass
  k.cap('metal', inset(all, 0.2), 7, L(178, 118, 58, 1.4, 1.4), true);
  k.faces(inset(all, 3.2)).forEach((f, i) => {
    if (f.len > 24) shops(k, f, 0, f.len, 0.1, 6.9, 0, ['lobby'], 640 + i, DARK);
    else f.glass(0, f.len, 0.1, 6.9, 0, { nu: Math.round(f.len / 1.8), nv: 2, col: rgb(70, 74, 76), line: 0.05, use: 3 });
    for (let u = 0.6; u < f.len; u += (f.len - 1.2) / Math.round(f.len / 7.5)) f.box('stone', u - 0.5, u + 0.5, 0, 7, -0.6, 0.12, L(74, 76, 78, 1, 0.6));
  });
  for (const f of k.faces(inset(all, 0.9))) for (let i = 0; i < Math.round(f.len / 8); i++) { const p = f.xz((f.len * i) / Math.round(f.len / 8)); k.tube('conc', p[0], p[1], 0.42, 0, 7, L(196, 194, 188), 14); }
  // (on the side street's face, at the end towards the river bridge: its other long side stands a metre from a neighbour)
  const n = k.faces(L2).find((f) => Math.abs(f.len - 43.5) < 0.5 && (f.a[1] + f.b[1]) / 2 > 3638)!;
  n.letters('yongsan_oneum', n.len - 11, 88.5, 4.6, { col: rgb(214, 216, 216), side: rgb(110, 114, 120), d: 0.35, t: 0.5, day: 0.1, night: 1 });
  k.detail(() => { const g = k.faces(inset(all, 3.2))[0]; g.letters('yongsan_oneum', g.len / 2, 5.4, 0.6, { col: rgb(216, 216, 212), d: 0.25, t: 0.06, day: 0.12, night: 1 }); });
}
