// 상암: the ground between the broadcasters. `square`: its paving in rings about a round place, the low plinth where the real
// square has its red sculpture (only the plinth: no work of art is copied), lamps, seats, booths, trees. `streets`: the paving
// and the three streets round it, which the map does not have. `trees`, `garden`: the metasequoias, the tented place by the prism.
import * as THREE from 'three';
import { type Kit, rgb, rng, type Look, type Mat, type V2, type V3 } from '../../kit';
import { bed, CONC, DARK, drape, every, face, lamp, L, lobby, notice, posts, redwood, STEEL, strip, WHITE } from './parts';
import { bench, tree } from '../itaewon/extras';
import { landFrom } from './land';
import { ON } from './pavements';

type Land = (x: number, z: number) => number;
/** Paving over any outline. */
function pave(k: Kit, m: Mat, r: V2[], y: number, l: Look, land: Land, cell = 10) {
  for (const t of THREE.ShapeUtils.triangulateShape(r.map(([x, z]) => new THREE.Vector2(x, z)), [])) drape(k, m, t.map((i) => r[i]) as V2[], y, l, land, cell);
}
const PAVE = L(rgb(116, 117, 116), 0.6, 0.3, 2), PALE = L(rgb(146, 146, 143), 0.6, 0.6), DK = L(rgb(82, 83, 83), 0.6, 0.6);
const ring = (k: Kit, c: V2, r0: number, r1: number, y: number, l: Look, land: Land, a0 = 0, a1 = Math.PI * 2, n = 40) => {
  for (let i = 0; i < n; i++) { const p = (r: number, j: number): V3 => { const a = a0 + ((a1 - a0) * j) / n, x = c[0] + Math.cos(a) * r, z = c[1] + Math.sin(a) * r; return [x, land(x, z) + y, z]; }; k.quad('conc', p(r0, i), p(r0, i + 1), p(r1, i + 1), p(r1, i), l, [p(r0, i), p(r0, i + 1), p(r1, i + 1), p(r1, i)].map((q) => [q[0], q[2]]) as [V2, V2, V2, V2]); }
};
export function square(k: Kit) {
  const land = landFrom(ON.square), R = rng(9), O: V2 = [-3022, -2564];
  const M: V2[] = [[-3001.5, -2587], [-2991.4, -2563.4], [-2976.9, -2546.4], [-2962.6, -2538], [-2953, -2531], [-2975, -2498], [-2972, -2470], [-3004, -2436], [-3050, -2498], [-3085.2, -2504], [-3096, -2520], [-3117, -2523], [-3103, -2533], [-3109.3, -2548.3], [-3144, -2599], [-3168, -2650], [-3156, -2651], [-3061.4, -2575.4], [-3030.9, -2616], [-3006, -2616]];
  pave(k, 'conc', M, 0.06, PAVE, land);
  // ---- the round place: rings of pale and dark granite, rays towards the egg
  for (const [a, b, l] of [[0, 2.2, DK], [3.6, 5.4, PALE], [7.4, 8.1, DK], [10.2, 12.8, PALE], [15, 15.8, DK], [18.6, 20.6, PALE]] as const) ring(k, O, a, b, 0.085, l, land);
  for (let i = 0; i < 9; i++) { const a = 0.15 + i * 0.17, c = Math.cos(a), s = Math.sin(a); strip(k, 'conc', [[O[0] + c * 21, O[1] + s * 21], [O[0] + c * 44, O[1] + s * 44]], 1.1, 0.085, i % 2 ? PALE : DK, land); }
  // a broad walk from street to street: dark bands across it every 9 m, thin lights let into the stone
  { const f = face(k, [-3072, -2536], [-2992, -2436]); for (let u = 4; u < f.len; u += 9) strip(k, 'conc', [f.xz(u, -7), f.xz(u, 7)], 0.6, 0.085, DK, land);
    k.detail(() => { for (let i = 0; i < 22; i++) { const u = 3 + R() * (f.len - 6), d = (R() - 0.5) * 13, p = f.xz(u, d), a = R() * 3.1; strip(k, 'lamp', [p, [p[0] + Math.cos(a) * 1.5, p[1] + Math.sin(a) * 1.5]], 0.1, 0.095, { col: rgb(150, 206, 196) }, land); } }); }
  // ---- the plinth, and the inlaid outline of a frame across it
  { const c: V2 = [-3017, -2548], y = land(...c); k.tube('stone', c[0], c[1], 4.6, y - 0.3, y + 0.2, L(rgb(126, 126, 122), 0.9, 0.3), 40), k.tube('stone', c[0], c[1], 4, y + 0.2, y + 0.34, L(rgb(150, 149, 144), 0.9, 0.3), 40);
    k.box('metal', c[0], y + 0.34, c[1], 1.9, 0.02, 0.17, 0.9, L(rgb(142, 52, 44))); k.detail(() => { for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283; k.tube('lamp', c[0] + Math.cos(a) * 4.3, c[1] + Math.sin(a) * 4.3, 0.09, y + 0.2, y + 0.215, { col: rgb(255, 236, 204) }, 8); } notice(k, face(k, [c[0] + 3.6, c[1] + 3.2], [c[0] + 2.8, c[1] + 3.8]), 0.5, y + 0.75, 0.5, 0.3, 0.02); }); }
  // ---- tall posts that carry dark bowls of light at three heights
  for (const [x, z] of [[-3074.5, -2568.2], [-3034, -2530], [-3012, -2588], [-2996, -2455]] as V2[]) { const y = land(x, z); k.tube('metal', x, z, 0.17, y - 0.2, y + 3.4, L(rgb(54, 58, 62)), 12), k.tube('metal', x, z, 0.1, y + 3.4, y + 9.4, L(rgb(64, 68, 72)), 10); for (const [h, a, e] of [[8.1, 0.4, 0.9], [6.9, 2.6, 1], [6.9, 5.2, 1], [5.9, 1.4, 0.7]] as const) { const q: V3 = [x + Math.cos(a) * e, y + h, z + Math.sin(a) * e]; k.bar('metal', [x, y + h + 0.3, z], [q[0], q[1] + 0.3, q[2]], 0.05, 0.05, L(DARK)), k.tube('metal', q[0], q[2], 0.56, q[1] + 0.12, q[1] + 0.2, L(rgb(70, 74, 78)), 16), k.tube('metal', q[0], q[2], 0.27, q[1] - 0.22, q[1] + 0.12, L(rgb(54, 58, 62)), 12), k.box('lamp', q[0], q[1] - 0.25, q[2], 0.17, 0.02, 0.17, 0, { col: rgb(255, 240, 212) }, true); } }
  // ---- the grey slab with its winged head and posters
  { const f = face(k, [-3073.5, -2562.3], [-3079.5, -2557.4]), y = land(-3077, -2559), g = L(rgb(146, 148, 148), 1.5, 1.5); f.box('metal', 0, f.len, y - 0.3, y + 6.4, -2.2, 0, g, true); for (const e of [-0.3, f.len + 0.3]) k.bar('metal', f.at(e, y + 5.8, -2.4), f.at(e, y + 8.2, 1.6), 0.5, 0.35, g); k.quad('metal', f.at(-0.3, y + 8.3, 1.7), f.at(f.len + 0.3, y + 8.3, 1.7), f.at(f.len + 0.3, y + 7.2, -3.4), f.at(-0.3, y + 7.2, -3.4), g), k.quad('metal', f.at(-0.3, y + 7, -3.4), f.at(f.len + 0.3, y + 7, -3.4), f.at(f.len + 0.3, y + 8.1, 1.7), f.at(-0.3, y + 8.1, 1.7), L(rgb(96, 100, 102), 1.5, 0.3)); for (const d of [1.7, -3.4]) k.bar('metal', f.at(-0.3, d > 0 ? y + 8.2 : y + 7.1, d), f.at(f.len + 0.3, d > 0 ? y + 8.2 : y + 7.1, d), 0.3, 0.3, g);
    f.pic('sangam_poster', 0.5, 3.1, y + 2.9, y + 6.6, 0.03, 0.3, 2, 'sign'), f.pic('sangam_led', 3.7, f.len - 0.5, y + 3.6, y + 6.1, 0.03, 0.5, 2, 'sign'); k.detail(() => f.box('metal', f.len - 2, f.len - 0.8, y + 0.4, y + 1.6, 0, 0.05, L(rgb(92, 96, 98), 0.12, 0))); }
  // ---- the black booth in a steel frame, a dark pillar with the town's map, the way down to the cars
  { const f = face(k, [-2998, -2545], [-3006, -2550.8]), y = land(-3002, -2548); f.box('metal', 0, f.len, y - 0.2, y + 0.25, -4, 0, L(rgb(70, 72, 74), 1, 1)), lobby(k, f, 0.3, f.len - 0.3, y + 0.25, y + 3.3, -0.3, 44, { deep: 3.4, people: 2, wall: rgb(70, 72, 78) }), f.box('metal', 0, f.len, y + 3.3, y + 3.8, -4, 0.1, L(DARK, 1.5, 0), true); for (const [a, b] of [[f.xz(f.len - 0.3, -0.3), f.xz(f.len - 0.3, -4)], [f.xz(f.len, -4), f.xz(0, -4)], [f.xz(0.3, -4), f.xz(0.3, -0.3)]] as [V2, V2][]) face(k, a, b).glass(0, Math.hypot(a[0] - b[0], a[1] - b[1]), y + 0.25, y + 3.3, 0, { nu: 3, nv: 2, col: rgb(40, 48, 54), line: 0.05, use: 2 }); for (const u of every(0, f.len, 4)) for (const d of [0.9, -4.6]) f.box('metal', u - 0.06, u + 0.06, y, y + 4.6, d, d + 0.12, L(STEEL), true); for (const d of [0.9, -4.6]) f.box('metal', 0, f.len, y + 4.5, y + 4.66, d, d + 0.14, L(STEEL), true); }
  for (const [x, z] of [[-3073.2, -2564.4], [-3000, -2462]] as V2[]) { const y = land(x, z); k.box('metal', x, y, z, 0.62, 0.9, 0.2, 0.9, L(rgb(150, 48, 42))), k.box('metal', x, y + 0.9, z, 0.62, 1.7, 0.2, 0.9, L(rgb(36, 38, 42))), k.detail(() => notice(k, face(k, [x - 0.5, z + 0.1], [x + 0.14, z + 0.8]), 0.45, y + 1.8, 0.7, 1, 0.22)); }
  // ---- orange-roofed seats by the long bed of grasses on the egg's south side
  { const f = face(k, [-2983, -2466], [-2999, -2446]), y = land(-2990, -2458); f.box('stone', 0, 20, y - 0.2, y + 0.55, -3, 0, L(rgb(168, 167, 160), 1.2, 0), true), k.cap('conc', [f.xz(0.3, -0.3), f.xz(19.7, -0.3), f.xz(19.7, -2.7), f.xz(0.3, -2.7)], y + 0.57, L(rgb(70, 62, 48)));
    k.detail(() => { for (let i = 0; i < 26; i++) k.shrub(...f.at(0.8 + i * 0.73, y + 0.5, -0.9 - (i % 3) * 0.6), 0.42 + R() * 0.2, 800 + i); });
    for (const u of [3, 11]) { f.box('stone', u, u + 0.5, y, y + 3.3, 1.6, 2.2, L(rgb(168, 160, 146), 0, 0.8), true); k.quad('metal', f.at(u - 2.6, y + 3, 0.6), f.at(u + 3.6, y + 2.7, 0.6), f.at(u + 3.6, y + 2.7, 3.4), f.at(u - 2.6, y + 3, 3.4), L(rgb(176, 88, 52), 0.5, 0)), k.quad('metal', f.at(u - 2.6, y + 2.9, 3.4), f.at(u + 3.6, y + 2.6, 3.4), f.at(u + 3.6, y + 2.6, 0.6), f.at(u - 2.6, y + 2.9, 0.6), L(rgb(140, 70, 44), 0.5, 0)); for (const d of [0.7, 3.3]) k.bar('metal', f.at(u + 0.2, y + 4, 1.9), f.at(u - 2.4, y + 3, d), 0.03, 0.03, L(STEEL)), k.bar('metal', f.at(u + 0.2, y + 4, 1.9), f.at(u + 3.4, y + 2.7, d), 0.03, 0.03, L(STEEL)); k.box('metal', f.xz(u + 0.25, 1.9)[0], y + 3.3, f.xz(u + 0.25, 1.9)[1], 0.12, 0.8, 0.12, 0, L(rgb(176, 88, 52))); k.detail(() => { bench(k, f, u - 2.2, u - 0.3, 2, y), bench(k, f, u + 0.9, u + 2.9, 2, y); }); } }
  // ---- trees in square openings, seats about them, posts where cars may not come
  const T: V2[] = [[-2999, -2532], [-2992, -2538], [-2984, -2533], [-3043, -2590], [-3036, -2600], [-3050, -2581], [-3003, -2579], [-3000, -2570], [-2966, -2524], [-2972, -2516], [-3066, -2545], [-3072, -2536], [-3040, -2506], [-3046, -2512]];
  T.forEach(([x, z], i) => { const y = land(x, z); tree(k, x, y, z, 7 + R() * 2, 500 + i); k.box('conc', x, y + 0.02, z, 0.9, 0.09, 0.9, 0.9, L(rgb(84, 72, 58))); if (i % 3 === 0) k.detail(() => { for (const s of [1, -1]) k.box('metal', x + s * 1.25, y + 0.38, z, 0.22, 0.07, 1, 0, L(rgb(118, 84, 58), 0.1, 0), true), k.box('conc', x + s * 1.25, y, z, 0.16, 0.38, 0.8, 0, L(CONC)); }); });
  k.detail(() => { posts(k, [-2966, -2484], [-2996, -2448], 2.2, land), posts(k, [-3100, -2530], [-3088, -2512], 2.2, land), posts(k, [-3003, -2590], [-3005, -2612], 2.4, land); for (let i = 0; i < 6; i++) { const f = face(k, [-3032, -2538], [-3046, -2520]); bench(k, f, i * 3.6, i * 3.6 + 1.9, 0, land(-3040, -2530), rgb(112, 80, 56)); } });
}

/** The streets' middles, kerb to kerb, from OpenStreetMap; the ends stop at the map's own 성암로 and 매봉산로. */
const WORLD: V2[] = [[-2915, -2186], [-2960, -2221.5], [-3007, -2259], [-3080, -2313], [-3152, -2368], [-3226, -2421.5]], SANG: V2[] = [[-3094, -2295], [-3080, -2313], [-3030, -2376], [-2985, -2432], [-2928, -2501.5], [-2873.5, -2568.5]], MAE: V2[] = [[-2921, -2200], [-2882, -2247], [-2855, -2281], [-2823, -2319], [-2744, -2418]];
/** The line d to the side of another (positive: on its right hand, to where its walls would look). */
const aside = (p: V2[], d: number): V2[] => p.map((q, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [q[0] - ((b[1] - a[1]) / l) * d, q[1] + ((b[0] - a[0]) / l) * d]; });
const along = (p: V2[], u: number): { at: V2; t: V2 } => { for (let i = 0; i + 1 < p.length; i++) { const a = p[i], b = p[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (u <= l || i === p.length - 2) return { at: [a[0] + ((b[0] - a[0]) * u) / l, a[1] + ((b[1] - a[1]) * u) / l], t: [(b[0] - a[0]) / l, (b[1] - a[1]) / l] }; u -= l; } return { at: p[0], t: [1, 0] }; };
const lenOf = (p: V2[]) => p.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0);
export function streets(k: Kit) {
  const land = landFrom(ON.square), tar = L(rgb(74, 75, 77)), red = L(rgb(116, 62, 54)), brick = L(rgb(132, 104, 90), 0.2, 0.1, 2), slab = L(rgb(122, 122, 119), 0.9, 0.45), kerb = L(rgb(158, 157, 151), 1, 0);
  const BLOCK: V2[] = [[-2744, -2447], [-2806, -2509], [-2873, -2568], [-2928, -2612], [-3020, -2681], [-3116, -2739], [-3172, -2664], [-3112, -2560], [-3190, -2490], [-3222, -2442], [-3141, -2383], [-3069, -2328], [-2996, -2272], [-2912, -2207], [-2890, -2236], [-2855, -2281], [-2823, -2319], [-2744, -2418]];
  pave(k, 'conc', BLOCK, 0.03, slab, land, 20);
  const white = L(rgb(190, 191, 187)), yellow = L(rgb(188, 150, 62));
  const road = (p: V2[], w: number, lanes: number, o: { bus?: boolean; gap?: [number, number][] }) => {
    strip(k, 'conc', p, w, 0.09, tar, land);
    if (o.bus) for (const s of [1, -1]) strip(k, 'conc', aside(p, s * (w / 2 - 5.2)), 9.6, 0.1, red, land);
    const n = lenOf(p), lw = (w - 1) / lanes, shut = (u: number) => (o.gap ?? []).some(([a, b]) => u > a && u < b);
    for (const s of [1, -1]) {
      for (const [d, l, y] of [[w / 2 + 0.15, kerb, 0.16], [w / 2 + 3.1, brick, 0.13]] as const) for (let u = 0; u < n - 0.1; u += 10) { if (shut(u + 5)) continue; const a = along(aside(p, s * d), u).at, b = along(aside(p, s * d), Math.min(n, u + 10)).at; strip(k, 'conc', [a, b], l === kerb ? 0.3 : 5.6, y, l, land); }
      for (const d of [0.16]) for (let u = 0; u < n - 1; u += 10) if (!shut(u + 5)) strip(k, 'conc', [along(aside(p, s * d), u).at, along(aside(p, s * d), Math.min(n, u + 10)).at], 0.14, 0.115, yellow, land);
    }
    k.detail(() => { for (let i = 1 - lanes / 2; i < lanes / 2; i++) { if (i === 0) continue; const q = aside(p, i * lw); for (let u = 3; u < n - 6; u += 8) if (!shut(u)) strip(k, 'conc', [along(q, u).at, along(q, u + 3).at], 0.14, 0.115, white, land); } });
  };
  const wx = lenOf(WORLD.slice(0, 4)), sx = lenOf(SANG.slice(0, 2));
  road(WORLD, 33, 10, { bus: true, gap: [[0, 22], [wx - 20, wx + 20]] }), road(SANG, 22, 6, { gap: [[0, sx + 24]] }), road(MAE, 23, 6, { gap: [[0, 26]] });
  // crossings: pale bars over the lanes
  const zebra = (p: V2[], u: number, w: number) => { const { at, t } = along(p, u), a: V2 = [-t[1], t[0]]; for (let d = -w / 2 + 0.6; d < w / 2 - 0.3; d += 1) strip(k, 'conc', [[at[0] + a[0] * d - t[0] * 2, at[1] + a[1] * d - t[1] * 2], [at[0] + a[0] * d + t[0] * 2, at[1] + a[1] * d + t[1] * 2]], 0.5, 0.12, white, land); };
  k.detail(() => { zebra(WORLD, wx - 23, 33), zebra(WORLD, wx + 23, 33), zebra(SANG, sx + 27, 22), zebra(SANG, lenOf(SANG) - 6, 22), zebra(MAE, 30, 23), zebra(MAE, lenOf(MAE) - 5, 23); });
  // ---- lamps, rails, stops, bikes
  for (const [p, w, s0, two] of [[WORLD, 33, 30, true], [SANG, 22, 46, false], [MAE, 23, 40, false]] as const) for (let u = s0 as number, i = 0; u < lenOf(p) - 10; u += 32, i++) { const s = i % 2 ? 1 : -1, { at, t } = along(aside(p, s * (w / 2 + 0.9)), u); if (p === WORLD && Math.abs(u - wx) < 24) continue; lamp(k, at[0], land(...at) + 0.1, at[1], Math.atan2(-s * t[0], -s * t[1]) + (s > 0 ? Math.PI : Math.PI), two, 9); }
  k.detail(() => {
    const fence = (p: V2[], a: number, b: number) => { for (let u = a; u < b; u += 2.4) { const q = along(p, u).at, r = along(p, u + 2.2).at, y = land(...q) + 0.13; for (const e of [q, r]) k.bar('metal', [e[0], y, e[1]], [e[0], y + 0.85, e[1]], 0.06, 0.06, L(STEEL)); for (const h of [0.45, 0.83]) k.bar('metal', [q[0], y + h, q[1]], [r[0], y + h, r[1]], 0.05, 0.05, L(STEEL)); } };
    fence(aside(SANG, 11.8), 70, 130), fence(aside(SANG, -11.8), 80, 150), fence(aside(MAE, -12.3), 130, 215), fence(aside(MAE, 12.3), 60, 112);
    // two shelters on the wide street: a dark roof, glass back, a lit panel
    for (const u of [38, 150, 245]) { const s = aside(WORLD, 33 / 2 + 2), a = along(s, u).at, b = along(s, u + 9).at, f = face(k, b, a), y = land(...a) + 0.13; f.box('metal', 0, f.len, y + 2.6, y + 2.8, -0.9, 1, L(rgb(58, 62, 66), 1.5, 0), true); for (const v of [0.2, 3, 6, f.len - 0.2]) f.box('metal', v - 0.05, v + 0.05, y, y + 2.6, 0.7, 0.8, L(DARK), true); f.rect('glass', 0.2, 6, y + 0.3, y + 2.4, 0.74, L(rgb(120, 140, 142), 0, 0, 4)); const g = face(k, f.xz(6, 0.74), f.xz(0.2, 0.74)); g.rect('glass', 0, 5.8, y + 0.3, y + 2.4, 0, L(rgb(120, 140, 142), 0, 0, 4)); g.pic('sangam_poster', -2.9, -0.6, y + 0.3, y + 2.4, 0.1, 0.5, 2, 'sign'), g.box('metal', -3, -0.5, y + 0.2, y + 2.5, -0.1, 0.08, L(DARK), true), g.box('metal', 1, 4.6, y + 0.42, y + 0.48, 0.2, 0.55, L(rgb(122, 88, 62)), true); }
  });
}
/** The rows of metasequoias; each a little off its line. */
const ROWS = (): { x: number; z: number; h: number }[] => {
  const R = rng(21), o: { x: number; z: number; h: number }[] = [], wx = lenOf(WORLD.slice(0, 4)), add = (p: V2[], a: number, b: number, g: number, h: number) => { for (let u = a; u < b; u += g) { if (p.length > 5 && Math.abs(u - wx) < 26) continue; const q = along(p, u).at; o.push({ x: q[0] + (R() - 0.5) * 0.8, z: q[1] + (R() - 0.5) * 0.8, h: h * (0.85 + R() * 0.3) }); } };
  add(aside(WORLD, 33 / 2 + 7.4), 34, 360, 11, 15), add(aside(WORLD, -(33 / 2 + 7.4)), 30, 360, 15, 14), add(aside(MAE, -14.6), 150, 232, 8.5, 13), add(aside(MAE, 14.6), 62, 118, 14, 12);
  return o;
};
export function trees(k: Kit) {
  const land = landFrom(ON.square);
  ROWS().forEach((t, i) => redwood(k, t.x, land(t.x, t.z), t.z, t.h, 60 + i));
}
export function garden(k: Kit) {
  // the corner of 성암로 and 상암산로 by the prism: a grove on stone, a white tent on leaning masts, a low wall to the lane below
  const land = landFrom(ON.garden), R = rng(31), r: V2[] = [[-2836, -2484], [-2812, -2506], [-2862, -2550], [-2880, -2545], [-2888, -2519]];
  pave(k, 'conc', r, 0.07, L(rgb(128, 128, 124), 0.6, 0.6), land);
  for (let i = 0; i < 15; i++) { const u = (i % 5) / 4, v = Math.floor(i / 5) / 2, x = -2843 + (-2822 + 2843) * v - 32 * u * 0.9 + (R() - 0.5) * 2, z = -2492 - 11 * v - 26 * u * 0.9 + (R() - 0.5) * 2; if (Math.hypot(x + 2868, z + 2538) < 12) continue; redwood(k, x, land(x, z), z, 12 + R() * 3, 300 + i), k.box('conc', x, land(x, z) + 0.05, z, 1, 0.08, 1, 0.69, L(rgb(84, 76, 58))); }
  { const c: V2 = [-2868, -2537], y = land(...c), e: V2[] = [[-2878, -2530.5], [-2870.5, -2525], [-2858, -2539], [-2867, -2548.5]], cloth = L(rgb(198, 198, 192), 0, 0), top: V3[] = [[-2871, y + 6.6, -2534], [-2864.5, y + 6.2, -2540]];
    for (const p of e) k.bar('metal', [p[0], y - 0.2, p[1]], [p[0] + (c[0] - p[0]) * 0.1, y + 3.4, p[1] + (c[1] - p[1]) * 0.1], 0.18, 0.18, L(WHITE));
    const E = e.map((p): V3 => [p[0] + (c[0] - p[0]) * 0.1, y + 3.3, p[1] + (c[1] - p[1]) * 0.1]), both = (a: V3, b: V3, d: V3) => (k.tri('metal', a, b, d, cloth), k.tri('metal', a, d, b, L(rgb(150, 142, 118))));
    both(E[0], E[1], top[0]), both(E[1], E[2], top[1]), both(E[1], top[1], top[0]), both(E[2], E[3], top[1]), both(E[3], E[0], top[0]), both(E[3], top[0], top[1]);
    for (const t of top) k.bar('metal', [t[0], y, t[2]], [t[0], t[1] + 0.5, t[2]], 0.16, 0.16, L(WHITE)); }
  k.detail(() => {
    bed(k, [[-2884, -2518], [-2878, -2525], [-2846, -2499], [-2850, -2494]], land, 0.6, 0.5, 6), posts(k, [-2812.5, -2507], [-2861, -2550], 2.4, land), posts(k, [-2880, -2546], [-2888, -2536], 2, land);
    for (let i = 0; i < 6; i++) { const f = face(k, [-2822, -2506], [-2862, -2541]); bench(k, f, 3 + i * 8.4, 5 + i * 8.4, -2, land(-2840, -2520)); }
    // the brown post with the place's name, a rack of bicycles
    k.box('metal', -2884.5, land(-2884, -2534), -2534, 0.26, 4.2, 0.14, 0.7, L(rgb(70, 50, 42))), face(k, [-2884.9, -2534.5], [-2884.5, -2534.9]).letters('sangam_place', 0.14, land(-2884, -2534) + 3.5, 0.3, { col: rgb(200, 196, 184), d: 0.02, t: 0.02, night: 0.3, down: 1.25 });
  });
}
