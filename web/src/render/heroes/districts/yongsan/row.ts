// Towers along 한강대로 south of the station: the hotel slab and the music company's (docs/districts/yongsan.md says which measures are read and which are guessed).
import { Face, type Kit, type RGB, type V2 } from '../../kit';
import { curtain, DARK, dir, hedge, inset, L, louvres, off, plant, rgb, shops, STEEL } from './parts';

type Lk = ReturnType<typeof L>;
/** Uprights down a wall, `gap` apart: near and far alike when `far`. */
function fins(k: Kit, f: Face, y0: number, y1: number, gap: number, w: number, d: number, l: Lk, far = true) {
  const n = Math.max(1, Math.round(f.len / gap)), go = () => { for (let i = 0; i <= n; i++) { const u = (f.len * i) / n; f.box('metal', Math.max(0, u - w / 2), Math.min(f.len, u + w / 2), y0, y1, 0, d, l, true); } };
  if (far) go(); else k.detail(go);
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
