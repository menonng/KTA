// 상암: the culture park between the newspaper's centre, the showroom and the music company: a lawn with two rows of trees, low stone
// terraces that climb from 매봉산로, a green glass shop under a bent roof. `plot`: the empty plot behind its white hoarding by the prism.
import * as THREE from 'three';
import { type Kit, rgb, rng, type V2, type V3 } from '../../kit';
import { bed, DARK, drape, every, face, L, lobby, STEEL, strip, within } from './parts';
import { bench, tree } from '../itaewon/extras';
import { landFrom } from './land';
import { ON } from './pavements';

export function park(k: Kit) {
  const land = landFrom(ON.press), R = rng(51), lawn = L(rgb(84, 94, 50)), walk = L(rgb(132, 130, 122), 0.6, 0.3, 2);
  const pave = (r: V2[], y: number, l: ReturnType<typeof L>) => THREE.ShapeUtils.triangulateShape(r.map(([x, z]) => new THREE.Vector2(x, z)), []).forEach((t) => drape(k, 'conc', t.map((i) => r[i]) as V2[], y, l, land));
  const G: V2[] = [[-2962, -2295], [-2930, -2335], [-2912, -2318], [-2900, -2285], [-2912, -2262]];
  pave(G, 0.1, lawn), strip(k, 'conc', [[-2956, -2290], [-2921, -2322], [-2912, -2348]], 2.6, 0.13, walk, land), strip(k, 'conc', [[-2938, -2278], [-2898, -2306]], 2.2, 0.13, walk, land);
  // the rows of trees, where OpenStreetMap has them
  ([[-2940, -2335], [-2937, -2327], [-2933, -2320], [-2929, -2312], [-2928, -2341], [-2925, -2334], [-2921, -2325], [-2918, -2316], [-2915, -2309], [-2912, -2303], [-2909, -2296], [-2906, -2289], [-2903, -2283]] as V2[]).forEach(([x, z], i) => tree(k, x, land(x, z), z, 6.5 + R() * 2, 900 + i));
  // ---- the terraces: five low stone walls with shrubs, the stairs beside them
  const T = face(k, [-2889, -2268], [-2899, -2296]), st = L(rgb(142, 140, 132), 1.2, 0.35);
  for (let i = 0; i < 5; i++) { const d = -i * 3, y = land(...T.xz(14, d)) + 0.1; T.box('stone', 15, 29, y - 0.5, y + 0.55 + i * 0.16, d - 0.5, d, st, true); k.detail(() => { for (let j = 0; j < 17; j++) { const p = T.xz(15.5 + j * 0.8, d - 1.5 - (j % 2) * 0.6); k.shrub(p[0], y + 0.05, p[1], 0.5 + R() * 0.2, 1200 + i * 20 + j); } }); }
  for (let i = 0; i < 12; i++) { const y = land(...T.xz(12.6, 0)); T.box('stone', 11, 14.4, y - 0.4, y + 0.1 + i * 0.07, -1 - (i + 1) * 1.2, -1 - i * 1.2, L(rgb(150, 149, 143), 1, 0.6)); }
  for (const u of [10.9, 14.5]) { const a = T.at(u, land(...T.xz(u, 0)) + 1, -0.9), b = T.at(u, land(...T.xz(u, -15)) + 1.8, -15); k.bar('metal', a, b, 0.06, 0.06, L(STEEL)); k.detail(() => { for (const t of every(0, 1, 6)) { const p: V3 = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; k.bar('metal', [p[0], p[1] - 1, p[2]], p, 0.05, 0.05, L(STEEL)); } }); }
  // ---- the green glass shop: its roof a sheet that comes down to the ground at the far end
  { const f = face(k, [-2893.5, -2249.5], [-2889.6, -2266.5]), D = 11, y0 = land(-2892, -2258), h = (u: number) => 7.2 - 5.6 * Math.max(0, (u - 7) / (f.len - 7)) ** 2, N = 12, gl = L(rgb(44, 86, 74), -0.03, 0.02, 2), rim = L(rgb(112, 120, 116));
    for (let i = 0; i < N; i++) { const a = (i / N) * f.len, b = ((i + 1) / N) * f.len, A = y0 + h(a), B = y0 + h(b), uv: [V2, V2, V2, V2] = [[i, 0], [i + 1, 0], [i + 1, h(b) / 2], [i, h(a) / 2]];
      if (a > 6.5 || a < -1) k.quad('glass', f.at(a, y0 - 0.6, 0), f.at(b, y0 - 0.6, 0), f.at(b, B, 0), f.at(a, A, 0), gl, uv); else k.quad('glass', f.at(a, y0 + 3.3, 0), f.at(b, y0 + 3.3, 0), f.at(b, B, 0), f.at(a, A, 0), gl, uv);
      k.quad('glass', f.at(b, y0 - 0.6, -D), f.at(a, y0 - 0.6, -D), f.at(a, A, -D), f.at(b, B, -D), gl, uv), k.quad('metal', f.at(a, A, 0.5), f.at(b, B, 0.5), f.at(b, B, -D - 0.3), f.at(a, A, -D - 0.3), L(rgb(74, 96, 88), 1.5, 1.5)), k.bar('metal', f.at(a, A, 0.5), f.at(b, B, 0.5), 0.2, 0.3, rim), k.bar('metal', f.at(a, y0, 0.05), f.at(a, A, 0.05), 0.09, 0.14, rim); }
    lobby(k, f, 0.1, 6.9, y0 + 0.05, y0 + 3.3, -0.05, 91, { deep: 6, wall: rgb(190, 184, 170), people: 2 }), f.letters('sangam_market', 3.6, y0 + 3.6, 0.8, { col: rgb(206, 208, 202), side: rgb(60, 80, 74), d: 0.2, t: 0.14, night: 1.3 });
    const e = face(k, f.xz(0, -D), f.xz(0, 0)); e.glass(0, D, y0 - 0.6, y0 + 7.2, 0, { nu: 7, nv: 4, col: rgb(50, 88, 78), line: 0.05, use: 2 });
    f.pic('sangam_poster', 8.2, 11, y0 + 2, y0 + 6, 0.08, 0.3, 2, 'sign'), f.box('metal', 8.1, 11.1, y0 + 1.9, y0 + 6.1, 0, 0.06, L(DARK)); }
  // ---- tall pines by the street, clipped beds at their feet, seats, two signposts
  const P: V2[] = [[-2884, -2262], [-2887.5, -2270], [-2886, -2278], [-2889, -2287], [-2883.5, -2292]];
  P.forEach(([x, z], i) => k.pine(x, land(x, z) - 0.1, z, 10 + R() * 2.5, 620 + i));
  k.detail(() => {
    bed(k, [[-2885, -2253], [-2880, -2262], [-2884.5, -2282], [-2888, -2280]], land, 0.5, 0.8, 12);
    for (let i = 0; i < 4; i++) { const f = face(k, [-2924, -2330], [-2902, -2280]); bench(k, f, 8 + i * 11, 10 + i * 11, 1.2, land(-2912, -2305) + 0.1); }
    for (const [x, z] of [[-2882, -2298], [-2881, -2301]] as V2[]) { const y = land(x, z); k.box('metal', x, y, z, 0.5, 2.3, 0.14, 1, L(rgb(178, 180, 172), 0, 1.1)), k.box('metal', x, y + 1.7, z, 0.51, 0.3, 0.15, 1, L(rgb(88, 116, 84))); }
  });
}

/** The plot's corners; the gate is on the street side by the first. */
const PLOT: V2[] = [[-2829.5, -2352], [-2770, -2425.5], [-2826, -2470.5], [-2876, -2414.5]];
export function plot(k: Kit) {
  const land = landFrom(ON.garden), R = rng(71), white = L(rgb(176, 177, 173), 3, 5.4);
  for (const t of [[0, 1, 2], [0, 2, 3]]) drape(k, 'conc', t.map((i) => PLOT[i]) as V2[], 0.06, L(rgb(108, 98, 80)), land);
  PLOT.forEach((a, i) => {
    const b = PLOT[(i + 1) % 4], f = face(k, a, b), n = Math.round(f.len / 6);
    for (let j = 0; j < n; j++) { const u = (j * f.len) / n, v = u + f.len / n, y = land(...f.xz((u + v) / 2)), gate = i === 0 && j === 1; f.box('metal', u, v, y - 0.8, y + (gate ? 5 : 5.4), -0.2, 0, gate ? L(rgb(112, 116, 118), 0.3, 0) : white, true); if (!gate && i < 2) k.detail(() => { f.box('metal', v - 0.06, v, y - 0.5, y + 5.45, 0, 0.07, L(rgb(146, 148, 146)), true); for (let q = 0; q < 2; q++) { const p = f.at(u + 1.4 + q * 3, y + 3.1 + (q % 2) * 0.9, 0); k.box('metal', p[0], p[1], p[2], 0.14, 0.14, 0.14, 0, L(DARK), true); } }); }
  });
  // (weeds and heaps of earth inside, seen from the towers)
  k.detail(() => { for (let i = 0; i < 46; i++) { const x = -2876 + R() * 106, z = -2470 + R() * 118; if (within(PLOT, x, z)) k.shrub(x, land(x, z) - 0.05, z, 0.5 + R() * 0.7, 1500 + i); } });
  // the pale stone wall of the neighbour's yard with its pine, at the corner to the newspaper's centre
  { const f = face(k, [-2848, -2367], [-2831, -2352.8]), y = land(-2838, -2358); f.box('stone', 0, f.len, y - 0.5, y + 3.4, -0.5, 0, L(rgb(160, 152, 132), 1.5, 0.5), true); k.detail(() => { f.box('metal', 3, 4, y + 0.1, y + 2.1, 0, 0.05, L(rgb(120, 116, 104))); }); k.pine(-2831.5, land(-2831, -2350), -2349.5, 5.5, 655); }
}
