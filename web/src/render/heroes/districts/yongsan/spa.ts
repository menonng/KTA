// The bath house beside the station (한강대로21나길 40): a cream wedding-cake block with low tiled-roof houses at its feet
// and a painted gate; and the flats on a white podium that every train passes north of 용산역 (한강대로 서쪽, 선로 옆).
import { Face, type Kit, type V2, type V3 } from '../../kit';
import { DARK, dir, hedge, L, louvres, off, plant, rgb, shops } from './parts';
import { punched } from './row';

type Lk = ReturnType<typeof L>;
/** A hipped tile roof with lifted corners over a four-cornered ring; the slope steepens towards the ridge. */
function tiled(k: Kit, ring: V2[], y: number, rise: number, out: number, l: Lk) {
  const F = k.faces(ring), half = Math.min(...F.map((f) => f.len)) / 2;
  for (const f of F) {
    const n = 6, row = (t: number): V3[] => Array.from({ length: n + 1 }, (_, i) => {
      const s = i / n, in0 = -out + (half + out) * t, u = in0 + (f.len - 2 * in0) * s, lift = 0.75 * (2 * s - 1) ** 4 * (1 - t) ** 2;
      return f.at(u, y + rise * t ** 1.35 + lift, out - (half + out) * t);
    });
    const R = [0, 0.33, 0.66, 1].map(row);
    for (let j = 0; j < 3; j++) for (let i = 0; i < n; i++) k.quad('conc', R[j][i], R[j][i + 1], R[j + 1][i + 1], R[j + 1][i], { col: l.col, aux: [0.28, 0.5, 0] });
    // the eave's edge and its boards
    for (let i = 0; i < n; i++) {
      const a = R[0][i], b = R[0][i + 1];
      k.quad('conc', [a[0], a[1] - 0.22, a[2]], [b[0], b[1] - 0.22, b[2]], b, a, l);
      k.quad('metal', f.at((f.len * (i + 1)) / n, y - 0.1, 0), f.at((f.len * i) / n, y - 0.1, 0), [a[0], a[1] - 0.22, a[2]], [b[0], b[1] - 0.22, b[2]], L(104, 62, 50));
    }
    k.bar('conc', R[3][0], R[0][0], 0.3, 0.3, l);
    if (R[3][0][0] !== R[3][n][0] || R[3][0][2] !== R[3][n][2]) k.bar('conc', R[3][0], R[3][n], 0.42, 0.5, l);
  }
}

const BATH: V2[] = [[3398.85, 3293.55], [3435.25, 3319.35], [3429.8, 3327.25], [3408.35, 3312.5], [3392.25, 3334.4], [3378.15, 3324.55], [3397.6, 3296.75]];
export function spa(k: Kit) {
  const cream = L(200, 193, 180, 1.2, 0.6), trim = L(206, 201, 190), glass = rgb(58, 66, 70), top = 21.5, tile = L(96, 97, 93);
  for (const f of k.faces(BATH)) {
    if (f.len < 1.5) { f.rect('stone', 0, f.len, 0, top, 0, cream); continue; }
    const m = Math.max(1, Math.round(f.len / 4.4)), w = f.len / m;
    f.rect('stone', 0, f.len, 0, top, 0, cream);
    // cornices: over the ground floor, under the attic, at the top; pilasters between the bays
    for (const [y, h, d] of [[4.6, 0.5, 0.3], [15, 0.55, 0.4], [20.2, 0.5, 0.45], [20.7, 0.8, 0.75]]) f.box('stone', 0, f.len, y, y + h, 0, d, trim, true);
    for (let i = 0; i <= m; i++) {
      const u = Math.min(f.len - 0.35, Math.max(0.35, i * w));
      f.box('stone', u - 0.35, u + 0.35, 5.1, 15, 0, 0.25, trim);
      f.box('stone', u - 0.5, u + 0.5, 14.2, 15, 0, 0.42, trim, true);
      f.box('stone', u - 0.35, u + 0.35, 15.55, 20.2, 0, 0.2, trim);
    }
    for (let i = 0; i < m; i++) {
      const u = (i + 0.5) * w;
      // two windows one above the other under a round head, the long dark window of the attic
      for (const [a, b] of [[6, 8.6], [9.6, 12.2]]) {
        f.glass(u - 0.95, u + 0.95, a, b, 0.04, { nu: 2, nv: 1, col: glass, line: 0.06, dark: false, use: 1 });
        k.detail(() => f.frame({ u0: u - 0.95, u1: u + 0.95, y0: a, y1: b } as never, 0.1, 0.18, 0.14, trim, {}, 'stone'));
      }
      k.detail(() => {
        for (let j = 0; j < 8; j++) {
          const p = (Math.PI * j) / 8, q = (Math.PI * (j + 1)) / 8;
          k.bar('stone', f.at(u - Math.cos(p) * 1.35, 12.5 + Math.sin(p) * 1.35, 0.1), f.at(u - Math.cos(q) * 1.35, 12.5 + Math.sin(q) * 1.35, 0.1), 0.24, 0.24, trim);
        }
        // a swag under the top cornice
        for (let j = 0; j < 6; j++) { const g = (t: number): V3 => f.at(u - 1.1 + 2.2 * t, 19.9 - 0.55 * Math.sin(Math.PI * t), 0.1); k.bar('stone', g(j / 6), g((j + 1) / 6), 0.16, 0.14, trim); }
      });
      f.glass(u - w / 2 + 0.6, u + w / 2 - 0.6, 16.2, 18.6, 0.04, { nu: 3, nv: 1, col: rgb(66, 48, 42), line: 0.05, use: 1 });
      if (i % 2) f.glass(u - 1.5, u + 1.5, 0.4, 4, 0.04, { nu: 3, nv: 1, col: glass, line: 0.05, use: 2 });
      else f.rect('stone', u - 1.6, u + 1.6, 0.2, 4.2, 0.05, L(168, 158, 142, 0.8, 0.8));
    }
    // a gable over the middle of the front that looks at the station's square
    if (f.len > 30 && f.a[0] < 3399 && f.b[0] < 3399) {
      f.plate('stone', [[f.len * 0.3, top], [f.len * 0.7, top], [f.len * 0.5, top + 3.4]], -0.3, 0.5, trim);
      f.letters('yongsan_spa1', f.len * 0.8, top + 0.4, 1.5, { col: rgb(38, 64, 118), d: 0.2, t: 0.2, day: 0.1, night: 1.1 });
      f.letters('yongsan_spa24', f.len * 0.14, top + 0.4, 1.7, { col: rgb(172, 44, 42), d: 0.2, t: 0.2, day: 0.12, night: 1.1 });
    }
    if (f.len < 11) f.letters('yongsan_spa1', f.len / 2, 18.9, 1.1, { col: rgb(40, 92, 150), d: 0.5, t: 0.2, day: 0.1, night: 1.1 });
  }
  k.cap('conc', BATH, top - 0.6, L(150, 146, 136));
  plant(k, BATH, top - 0.6, 91, 8);
  // --- the low houses at its feet, each with another plaster and a tiled roof
  const tealP = L(140, 158, 160), ochre = L(190, 142, 96), red = L(134, 58, 60), back: V2[] = [[3402.25, 3321.65], [3406.25, 3324.65], [3400.5, 3332.4], [3396.5, 3329.4]];
  const gate: V2[] = [[3418.8, 3338.75], [3411.85, 3348.15], [3404, 3342.3], [3410.9, 3332.9]], side: V2[] = [[3404, 3342.3], [3392.95, 3334.15], [3396.5, 3329.4], [3407.5, 3337.6]], front: V2[] = [[3423.5, 3339.4], [3416.15, 3350.45], [3412.3, 3348.1], [3420.1, 3336.95]];
  const [g1, g2] = [k.faces(gate), k.faces(side)];
  for (const [F, l, h] of [[g1, ochre, 5], [g2, L(186, 180, 168), 7.6], [k.faces(back), tealP, 4.6]] as [Face[], Lk, number][]) for (const f of F) {
    f.rect('stone', 0, f.len, 0, h, 0, l);
    f.rect('stone', 0, f.len, 0, 0.8, 0.04, L(120, 114, 106, 0.5, 0.25));
    for (let i = 0; i < Math.floor(f.len / 2.2); i++) f.glass(1 + i * 2.2, 1.9 + i * 2.2, h - 2.3, h - 0.9, 0.05, { nu: 1, nv: 2, col: rgb(60, 50, 44), line: 0.12, use: 2 });
  }
  tiled(k, gate, 5, 2.6, 1, tile);
  tiled(k, side, 7.6, 2.6, 0.9, tile);
  tiled(k, back, 4.6, 1.6, 0.5, tile);
  const f = k.faces(front).find((q) => q.len > 12 && (q.a[0] + q.b[0]) / 2 > 3418)!;
  const brick = L(142, 118, 98, 0.3, 0.08, 0.5);
  for (const q of k.faces(front)) if (q.a[0] !== f.a[0] || q.a[1] !== f.a[1]) q.rect('brick', 0, q.len, 0, 5.4, 0, brick);
  // plaster by the door, brick round the shop window, ochre round the moon door
  f.rect('stone', 0, 3.2, 0, 5.4, 0, tealP);
  for (const [a, b, c, d] of [[3.2, 3.4, 0, 5.4], [8, 8.3, 0, 5.4], [3.4, 8, 0, 0.7], [3.4, 8, 3.2, 5.4]]) f.rect('brick', a, b, c, d, 0, brick);
  f.rect('stone', 8.3, f.len, 0, 5.4, 0, ochre);
  tiled(k, front, 5.4, 1.5, 0.7, tile);
  // the way in: a red half-round awning, windows between white posts, a round moon door with a red grille
  f.glass(0.8, 2.7, 0.1, 2.9, 0.05, { nu: 2, nv: 1, col: rgb(70, 60, 52), line: 0.06, use: 3 });
  for (let i = 0; i < 6; i++) {
    const p = (Math.PI * i) / 6, q = (Math.PI * (i + 1)) / 6, P = (a: number, d: number): V3 => f.at(1.75 - Math.cos(a) * 1.2, 2.9 + Math.sin(a) * 0.9, d);
    k.quad('metal', P(q, 0.05), P(p, 0.05), P(p, 0.95), P(q, 0.95), L(156, 40, 44));
    k.quad('metal', P(p, 0.95), P(p, 0.05), P(q, 0.05), P(q, 0.95), L(120, 34, 38));
  }
  shops(k, f, 3.4, 8, 0.7, 3.2, 0.04, ['cafe'], 701, L(196, 190, 178));
  const c = 10.6, N = 20, C = (i: number, r: number, d: number): V3 => f.at(c + Math.cos((i * 2 * Math.PI) / N) * r, 2 + Math.sin((i * 2 * Math.PI) / N) * r, d);
  for (let i = 0; i < N; i++) {
    k.quad('stone', C(i, 1.5, 0.22), C(i, 1.95, 0.22), C(i + 1, 1.95, 0.22), C(i + 1, 1.5, 0.22), L(176, 170, 158));
    k.tri('metal', C(0, 0, 0.06), C(i, 1.5, 0.06), C(i + 1, 1.5, 0.06), L(62, 48, 44));
    k.quad('stone', C(i, 1.95, 0.22), C(i, 1.95, 0), C(i + 1, 1.95, 0), C(i + 1, 1.95, 0.22), L(150, 144, 132));
  }
  k.detail(() => { for (const u of [-1, -0.5, 0, 0.5, 1]) { const h = Math.sqrt(2.2 - u * u); f.box('metal', c + u - 0.04, c + u + 0.04, 2 - h, 2 + h, 0.06, 0.16, red); f.box('metal', c - h, c + h, 2 + u - 0.04, 2 + u + 0.04, 0.06, 0.16, red); } });
  // the gate: two gilt poles, a red lattice with a bowed top between them, the name across it
  const gold = L(158, 130, 76), l = f.len, B = (u: number, y: number): V3 => f.at(u, y, 1.1), rail = (u: number) => 10.2 + 1.3 * Math.sin((Math.PI * u) / l);
  for (const u of [0.2, l - 0.2]) {
    const p = f.xz(u, 1.1);
    k.tube('metal', p[0], p[1], 0.22, 0, 11.4, gold, 12);
    for (const [r, y, h] of [[0.34, 11.4, 0.2], [0.44, 11.6, 0.42], [0.28, 12.02, 0.25]]) k.tube('metal', p[0], p[1], r, y, y + h, gold, 12);
  }
  for (let i = 0; i < 12; i++) {
    const a = 0.2 + ((l - 0.4) * i) / 12, b = 0.2 + ((l - 0.4) * (i + 1)) / 12;
    k.bar('metal', B(a, rail(a)), B(b, rail(b)), 0.22, 0.22, red);
    k.bar('metal', B(a, rail(a) - 2.9), B(b, rail(b) - 2.9), 0.22, 0.22, red);
    k.detail(() => { k.bar('metal', B(a, rail(a) - 2.9), B(b, rail(b)), 0.08, 0.08, red); k.bar('metal', B(a, rail(a)), B(b, rail(b) - 2.9), 0.08, 0.08, red); });
  }
  const s = f.part(0, l, 1.3);
  s.letters('yongsan_spa1', l / 2, 8.5, 1.75, { col: rgb(206, 208, 200), side: rgb(46, 84, 120), t: 0.25, day: 0.12, night: 1.2 });
  s.letters('yongsan_spa24', l / 2, 11.9, 0.95, { col: rgb(172, 44, 42), t: 0.2, day: 0.12, night: 1.2 });
}

const PLOT: V2[] = [[3719.75, 2621.7], [3720.7, 2625.95], [3734, 2623.25], [3734.45, 2624.3], [3741.5, 2623.15], [3742.65, 2630.2], [3736.15, 2631.85], [3736.55, 2634.25], [3727, 2636.9], [3727.85, 2642.75], [3719.75, 2644.35], [3683.3, 2672.1], [3682.85, 2668.4], [3678.75, 2672.05], [3669.95, 2659.5], [3676, 2654.1], [3674.85, 2646.1], [3667.8, 2647.3], [3666.05, 2636.1], [3672, 2634.7], [3671.3, 2631.1]];
export function trackside(k: Kit) {
  const white = L(192, 194, 194, 1.5, 1.5), dark = L(84, 87, 91, 1.2, 0.6), y0 = 23, top = 59.4, glass = rgb(120, 148, 146);
  for (const f of k.faces(PLOT)) {
    const west = f.b[0] < 3684 && f.a[0] < 3684, long = f.len > 30;
    f.rect('metal', 0, f.len, 0, y0, 0, west ? dark : white);
    f.box('metal', 0, f.len, y0 - 0.4, y0 + 0.5, -0.4, 0.12, DARK, true);
    if (west && f.len > 8) for (const y of [6, 11, 16]) louvres(f, 1, f.len - 1, y, y + 2.6, 0.05, 0.5, L(120, 123, 126), 3);
    if (long) for (const [u, y] of [[6, 17.5], [6, 13], [15, 17.5], [15, 13], [26, 17.5], [26, 13]]) f.glass(u, u + 6, y, y + 1.8, 0.04, { nu: 5, nv: 1, col: glass, line: 0.05, use: 0 });
    if (long) f.glass(f.len - 5, f.len - 3.6, 1, y0 - 1, 0.04, { nu: 1, nv: 8, col: rgb(74, 92, 98), line: 0.06, use: 3 });
    if (!west && !long && f.len > 6) f.glass(1, f.len - 1, 0.3, 4, 0.04, { nu: Math.round(f.len / 1.8), nv: 1, col: rgb(54, 62, 66), line: 0.05, use: 2 });
  }
  k.cap('conc', PLOT, y0, L(150, 150, 144));
  hedge(k, [3679, 2664], [3716, 2642.5], y0, 1.5, 720, 2.2);
  // --- the flats: a long slab over the podium's north side, split near its western end by a slot of balconies
  const o: V2 = [3666.4, 2637.2], t = dir([3666.05, 2636.1], [3741.5, 2623.15]), at = (s: number, v: number) => off(o, t, s, v);
  const slab = (s0: number, s1: number, h: number) => {
    const r = [at(s0, 0), at(s1, 0), at(s1, 9.6), at(s0, 9.6)];
    for (const f of k.faces(r)) {
      if (f.len < 11) { f.rect('metal', 0, f.len, y0, h, 0, white); f.glass(f.len / 2 - 0.6, f.len / 2 + 0.6, y0 + 1, h - 2, 0.04, { nu: 1, nv: 12, col: rgb(74, 92, 98), line: 0.06, use: 3 }); continue; }
      punched(f, y0, h, 2.8, 3.6, L(196, 198, 197), glass, { win: 0.58, pier: 0.2, mat: 'metal' });
      f.box('metal', 0, f.len, h - 0.2, h + 0.9, -0.3, 0.1, white, true);
    }
    k.cap('conc', r, h, L(150, 150, 146));
    k.block('metal', [at(s0 + 4, 3), at(s0 + 11, 3), at(s0 + 11, 7.5), at(s0 + 4, 7.5)], h, h + 3.6, white);
  };
  slab(0, 15, top - 5.6);
  slab(19, 74, top);
  const r = [at(15, 2.5), at(19, 2.5), at(19, 7), at(15, 7)];
  k.block('metal', r, y0, top - 5.6, dark);
  k.detail(() => { for (let y = y0 + 2.8; y < top - 6; y += 2.8) k.block('metal', [at(15, 0.4), at(19, 0.4), at(19, 9.2), at(15, 9.2)], y, y + 0.9, white, true); });
  // (an open storey under the tall end)
  const e = k.faces([at(19, 0), at(74, 0), at(74, 9.6), at(19, 9.6)]);
  for (const f of e) if (f.len > 40) f.rect('metal', f.b[0] > f.a[0] ? f.len - 14 : 1, f.b[0] > f.a[0] ? f.len - 1 : 14, y0 + 0.4, y0 + 4, 0.05, L(34, 37, 40));
}
