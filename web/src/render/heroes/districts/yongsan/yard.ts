// The bare ground west of 용산역's tracks, where the rail workshops stood until 2012 and a new quarter is to rise: as a satellite
// picture of 2026-01-01 shows it (drawn by eye from that, colours and all), a month after the work was opened (docs/districts/
// yongsan.md 9). Brown weeds, a levelled field of pale soil, two green ponds, ditches, tracks of white gravel, a slab with a tarred heap,
// the row of site offices. The machines and heaps about the levelled field are the work's own kind, their places made up.
import { Face, rng, type Kit, type Look, type RGB, type V2, type V3 } from '../../kit';
import { landAt, landFrom } from './land';
import { CABINS, LOT, NORTH, PANELS, SOUTHWEST, TRACKS } from './lines';
import { DARK, L, rgb, STEEL } from './parts';

/** What the pieces stand on (places.ts). */
export const YARD_ON: V2 = [3040, 3010], LOT_ON: V2 = [3190, 3400];
type Land = (x: number, z: number) => number;
const inRing = (r: V2[], x: number, z: number) => { let q = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > z !== r[j][1] > z && x < ((r[j][0] - r[i][0]) * (z - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) q = !q; return q; };
const near = (r: V2[], x: number, z: number, closed = true) => { let d = 1e9; for (let i = 0; i + (closed ? 0 : 1) < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length], u = b[0] - a[0], v = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * u + (z - a[1]) * v) / (u * u + v * v || 1))); d = Math.min(d, Math.hypot(a[0] + u * t - x, a[1] + v * t - z)); } return d; };
const hash = (i: number, j: number) => { const q = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return q - Math.floor(q); };
const noise = (x: number, z: number) => { const i = Math.floor(x), j = Math.floor(z), a = x - i, b = z - j, s = a * a * (3 - 2 * a), t = b * b * (3 - 2 * b); return (hash(i, j) * (1 - s) + hash(i + 1, j) * s) * (1 - t) + (hash(i, j + 1) * (1 - s) + hash(i + 1, j + 1) * s) * t; };

/** The whole ground, clockwise from its north-west. */
export const SITE: V2[] = [[2612, 2990], [2700, 2937], [2790, 2880], [2852, 2838], [2882, 2826], [2950, 2809], [3003, 2798], [3060, 2799], [3150, 2824], [3258, 2854], [3325, 2870], [3369, 2876], [3382, 2892], [3368, 2918], [3330, 2943], [3296, 2962], [3236, 3001], [3190, 3039], [3148, 3070], [3121, 3098], [3203, 3188], [3165, 3232], [3120, 3283], [3060, 3338], [3000, 3389], [2950, 3433], [2900, 3481], [2850, 3521], [2834, 3527], [2800, 3486], [2784, 3463], [2726, 3418], [2700, 3387], [2653, 3322], [2640, 3290], [2602, 3200], [2578, 3100], [2580, 3020]];
/** The field levelled in late 2025. */
const FIELD: V2[] = [[2913, 3084], [2908, 3016], [2896, 3001], [2892, 2960], [2897, 2915], [2945, 2922], [2952, 2943], [3078, 2932], [3082, 2950], [3130, 2938], [3156, 3000], [3168, 3035], [3160, 3068], [3146, 3072], [3120, 3059], [3060, 3067], [2960, 3082]];
const SAND: V2[] = [[2812, 2920], [2850, 2898], [2896, 2894], [2893, 2960], [2896, 2990], [2860, 2988], [2842, 3014], [2826, 3004], [2814, 2985]];
const PONDS: V2[][] = [[[2600, 3048], [2600, 3018], [2640, 2992], [2720, 2956], [2782, 2934], [2800, 2944], [2794, 2976], [2744, 2984], [2712, 2996], [2660, 3024], [2622, 3044]], [[2606, 3168], [2628, 3150], [2676, 3138], [2684, 3126], [2726, 3132], [2734, 3150], [2730, 3186], [2716, 3216], [2690, 3224], [2664, 3206], [2622, 3198]]];
const WAYS: [V2[], number][] = [[[[2912, 3003], [2876, 3010], [2849, 3020], [2838, 3036], [2839, 3068], [2851, 3120], [2857, 3170], [2861, 3206]], 6.4], [[[2861, 3206], [2812, 3224], [2760, 3250], [2700, 3276], [2646, 3294]], 6], [[[2862, 3208], [2878, 3228], [2891, 3250], [2894, 3272], [2888, 3300], [2887, 3345], [2878, 3368], [2862, 3374], [2832, 3378]], 4.2], [[[2652, 3296], [2700, 3294], [2780, 3299], [2840, 3293], [2888, 3290]], 4]];
const DITCH: V2[][] = [[[2858, 3077], [2888, 3100], [2920, 3124], [2950, 3143], [2978, 3157], [3010, 3164], [3060, 3167], [3092, 3172], [3106, 3180]], [[2880, 2872], [2892, 2854], [2940, 2843], [3000, 2838], [3034, 2846], [3062, 2862], [3096, 2878], [3150, 2889], [3206, 2902]], [[3088, 3292], [3130, 3246], [3168, 3206], [3196, 3186]], [[3070, 3326], [3000, 3374], [2960, 3402]]];

/** What colour the ground has there: brown grass, rusty weeds to the north and east, pale soil where it was turned. */
function tint(x: number, z: number): RGB {
  const a = noise(x * 0.021, z * 0.021), b = noise(x * 0.09 + 7, z * 0.09), c = noise(x * 0.3, z * 0.3 + 3), mix = (p: RGB, q: RGB, t: number): RGB => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
  let v = mix([104, 86, 62], [124, 104, 76], b);
  const rust = Math.max(0, Math.min(1, (2945 - z) / 60 + (x > 3120 && z < 3080 ? 0.8 : 0) + (x < 2800 ? 0.25 : 0))) * (0.45 + 0.55 * a); v = mix(v, [134, 88, 58], rust);
  const pale = Math.max(0, a * 1.5 - 0.95) * 1.6 + (x > 3050 && x < 3120 && z > 3170 && z < 3300 ? 0.5 * b : 0) + (x > 2850 && x < 2940 && z > 3400 ? 0.55 * b : 0) + (x > 2960 && x < 3040 && z > 2878 && z < 2935 ? 0.5 : 0); v = mix(v, [166, 148, 116], Math.min(0.85, pale));
  const k = 0.58 + 0.2 * c, g = (v[0] + v[1] + v[2]) / 3; return [(v[0] + (g - v[0]) * 0.22) * k, (v[1] + (g - v[1]) * 0.22) * k, (v[2] + (g - v[2]) * 0.22) * k];
}
/** Cells of the land's own net inside a ring (the edge cells cut to it by their corners), colours by corner. */
function ground(k: Kit, G: Land, ring: V2[], clip: (x: number, z: number) => boolean, step: number, lift: number, col: (x: number, z: number) => RGB) {
  const xs = ring.map((p) => p[0]), zs = ring.map((p) => p[1]), b = k.buf('conc');
  const snap = (x: number, z: number): V2 | null => { if (inRing(ring, x, z)) return [x, z]; let d = step * 0.75, q: V2 | null = null; for (let i = 0; i < ring.length; i++) { const a = ring[i], e = ring[(i + 1) % ring.length], u = e[0] - a[0], v = e[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * u + (z - a[1]) * v) / (u * u + v * v))), p: V2 = [a[0] + u * t, a[1] + v * t], l = Math.hypot(p[0] - x, p[1] - z); if (l < d) (d = l), (q = p); } return q; };
  const put = (p: V2) => { const c = col(...p), y = G(...p), e = 1.5, n: V3 = [-(G(p[0] + e, p[1]) - y) / e, 1, -(G(p[0], p[1] + e) - y) / e], l = Math.hypot(...n); b.vert([p[0] - k.cx, y + lift, p[1] - k.cz], [n[0] / l, n[1] / l, n[2] / l], p, rgb(Math.min(214, c[0]), Math.min(206, c[1]), Math.min(190, c[2])), [0, 0, 0]); };
  for (let x = Math.floor(Math.min(...xs) / step) * step; x < Math.max(...xs); x += step) for (let z = Math.floor(Math.min(...zs) / step) * step; z < Math.max(...zs); z += step) {
    if (!clip(x + step / 2, z + step / 2)) continue;
    const q = [snap(x, z), snap(x + step, z), snap(x + step, z + step), snap(x, z + step)];
    for (const [i, j, l] of [[0, 2, 1], [0, 3, 2]]) { const A = q[i], B = q[j], C = q[l]; if (A && B && C && Math.abs((B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0])) > 0.05) put(A), put(B), put(C); }
  }
}
/** A strip along a line, w wide, a little over the ground. */
function strip(k: Kit, G: Land, q: V2[], w: number, lift: number, col: (x: number, z: number) => RGB, m: 'conc' | 'stone' = 'conc') {
  const side = (i: number): V2 => { const a = q[Math.max(0, i - 1)], b = q[Math.min(q.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; };
  const pt = (p: V2): V3 => [p[0], G(...p) + lift, p[1]];
  for (let i = 0; i + 1 < q.length; i++) { const a = q[i], b = q[i + 1], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 9)), s = side(i), t = side(i + 1); for (let j = 0; j < n; j++) { const at = (e: number, h: number): V2 => { const r = (0.5 + (noise(a[0] + e * 9, a[1] + h) - 0.5) * 0.12) * w * h, x = a[0] + (b[0] - a[0]) * e, z = a[1] + (b[1] - a[1]) * e; return [x + (s[0] + (t[0] - s[0]) * e) * r, z + (s[1] + (t[1] - s[1]) * e) * r]; }, A = at(j / n, 1), B = at((j + 1) / n, 1), C = at((j + 1) / n, -1), D = at(j / n, -1), l: Look = { col: rgb(...col((A[0] + C[0]) / 2, (A[1] + C[1]) / 2)), aux: [0, 0, 0] }; k.quad(m, pt(A), pt(B), pt(C), pt(D), l); } }
}
/** Clumps of dry weeds: crossed cards. */
function weeds(k: Kit, G: Land, n: number, seed: number, pick: (R: () => number) => V2 | null) {
  const R = rng(seed), s = k.page.at('yongsan_weed');
  k.detail(() => { for (let i = 0, m = 0; i < n && m < n * 8; m++) { const p = pick(R); if (!p) continue; i++; const w = 0.7 + R() * 1.1, h = w * (0.55 + R() * 0.5), y = G(...p) - 0.03, a = R() * 3.1, sh = 0.34 + R() * 0.26, l: Look = { col: [sh, sh, sh], aux: [0, -1, 0] };
    for (const e of [a, a + 1.5]) { const u = Math.cos(e) * w, v = Math.sin(e) * w, N: [V3, V3, V3] = [[0, 1, 0], [0, 1, 0], [0, 1, 0]], A: V3 = [p[0] - u, y, p[1] - v], B: V3 = [p[0] + u, y, p[1] + v], C: V3 = [p[0] + u, y + h, p[1] + v], D: V3 = [p[0] - u, y + h, p[1] - v]; k.tri('sign', A, B, C, l, [[s.u0, s.v0], [s.u1, s.v0], [s.u1, s.v1]], N), k.tri('sign', A, C, D, l, [[s.u0, s.v0], [s.u1, s.v1], [s.u0, s.v1]], N), k.tri('sign', B, A, D, l, [[s.u1, s.v0], [s.u0, s.v0], [s.u0, s.v1]], N), k.tri('sign', B, D, C, l, [[s.u1, s.v0], [s.u0, s.v1], [s.u1, s.v1]], N); } } });
}
/** A heap of soil, or one under a sheet. */
function heap(k: Kit, G: Land, x: number, z: number, rx: number, rz: number, h: number, yaw: number, l: Look, seed: number, m: 'conc' | 'metal' = 'conc') {
  const n = 14, R = [1, 0.72, 0.42, 0.12], H = [0, 0.48, 0.84, 1], c = Math.cos(yaw), s = Math.sin(yaw), P = (i: number, j: number): V3 => { const a = ((i % n) / n) * 6.2832, e = R[j] * (1 + (hash((i % n) + seed, j + 3) - 0.5) * 0.24), u = Math.cos(a) * rx * e, v = Math.sin(a) * rz * e, X = x + u * c + v * s, Z = z - u * s + v * c; return [X, (j ? G(x, z) : G(X, Z) - 0.1) + h * (H[j] + (j ? (hash(seed - i % n, j) - 0.5) * 0.12 : 0)), Z]; };
  for (let j = 0; j < 3; j++) for (let i = 0; i < n; i++) k.quad(m, P(i + 1, j), P(i, j), P(i, j + 1), P(i + 1, j + 1), { col: [l.col[0] * (0.9 + hash(i, j + seed) * 0.2), l.col[1] * (0.9 + hash(i, j + seed) * 0.2), l.col[2] * (0.9 + hash(i, j + seed) * 0.2)], aux: l.aux });
  for (let i = 1; i < n - 1; i++) k.tri(m, P(0, 3), P(i + 1, 3), P(i, 3), l);
}

/** A machine's own axes: forward f, left l, up. */
const axes = (G: Land, x: number, z: number, yaw: number) => { const c = Math.cos(yaw), s = Math.sin(yaw), y = G(x, z); return (f: number, l: number, u: number): V3 => [x + f * c + l * s, y + u, z - f * s + l * c]; };
const ORANGE = L(176, 106, 44), YELLOW = L(186, 148, 58), TYRE = L(34, 34, 35), GLASS: Look = { col: rgb(46, 58, 66), aux: [0, 0, -1] };
/** A tracked excavator: undercarriage, turned house, cab, boom, arm and bucket. */
function digger(k: Kit, G: Land, x: number, z: number, yaw: number, turn: number, c: Look, reach = 1) {
  const a = axes(G, x, z, yaw), b = axes(G, x, z, yaw + turn), box = (q: typeof a, f0: number, f1: number, l0: number, l1: number, u0: number, u1: number, l: Look, m: 'metal' | 'glass' = 'metal') => { const P = [q(f0, l0, u0), q(f1, l0, u0), q(f1, l1, u0), q(f0, l1, u0)].map((p): V2 => [p[0], p[2]]), y = q(0, 0, 0)[1]; k.block(m, P, y + u0, y + u1, l, true); };
  for (const s of [-1, 1]) box(a, -2.1, 2.1, s * 1.35 - 0.32, s * 1.35 + 0.32, 0, 0.92, TYRE);
  box(a, -1, 1, -1, 1, 0.5, 1.1, DARK), box(b, -2.6, 1.3, -1.4, 1.4, 1.12, 2.15, c), box(b, -2.7, -1.3, -1.35, 1.35, 2.15, 2.75, c), box(b, -0.5, 1.2, 0.35, 1.35, 2.15, 3.05, GLASS, 'glass'), box(b, -0.55, 1.25, 0.3, 1.4, 3.05, 3.16, c);
  const p = b(1.2, -0.25, 1.9), q = b(3.6, -0.25, 4.9), r = b(6.4 * reach, -0.25, 3.6), t = b(5.9 * reach, -0.25, 1);
  k.bar('metal', p, q, 0.42, 0.62, c), k.bar('metal', q, r, 0.36, 0.5, c), k.bar('metal', r, t, 0.3, 0.42, c);
  k.detail(() => { k.bar('metal', b(1.5, 0.05, 2), b(3.3, 0.05, 3.9), 0.16, 0.16, STEEL), k.bar('metal', b(3.9, -0.25, 5.3), b(6.2 * reach, -0.25, 4.1), 0.14, 0.14, STEEL); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const w = a(-1.8 + i * 0.72, s * 1.68, 0.4); k.box('metal', w[0], w[1] - 0.25, w[2], 0.22, 0.5, 0.05, yaw, L(58, 56, 54)); } });
  const y = t[1]; k.block('metal', [b(5.1 * reach, -0.8, 0), b(6.2 * reach, -0.8, 0), b(6.2 * reach, 0.3, 0), b(5.1 * reach, 0.3, 0)].map((v): V2 => [v[0], v[2]]), y - 0.75, y + 0.25, L(74, 70, 66), true);
}
/** A dump truck. */
function truck(k: Kit, G: Land, x: number, z: number, yaw: number, cab: Look, bed: Look, full = true) {
  const a = axes(G, x, z, yaw), y = G(x, z), box = (f0: number, f1: number, l0: number, l1: number, u0: number, u1: number, l: Look, m: 'metal' | 'glass' = 'metal') => k.block(m, [a(f0, l0, 0), a(f1, l0, 0), a(f1, l1, 0), a(f0, l1, 0)].map((p): V2 => [p[0], p[2]]), y + u0, y + u1, l, true);
  box(-4, 3.9, -0.5, 0.5, 0.7, 1.05, DARK), box(2.1, 4.1, -1.22, 1.22, 0.7, 3, cab), box(3.1, 4.13, -1.1, 1.1, 1.85, 2.75, GLASS, 'glass'), box(-4.2, 1.8, -1.24, 1.24, 1.1, 1.3, bed);
  for (const s of [-1.24, 1.14]) box(-4.2, 1.8, s, s + 0.1, 1.3, 2.55, bed); box(1.7, 1.85, -1.24, 1.24, 1.3, 2.9, bed), box(-4.25, -4.1, -1.24, 1.24, 1.3, 2.5, bed);
  if (full) heap(k, () => y + 1.3, ...([a(-1.2, 0, 0)[0], a(-1.2, 0, 0)[2]] as V2), 2.7, 1.1, 1.35, yaw, L(132, 108, 78), 5);
  k.detail(() => { for (const f of [3.1, -1.4, -2.8]) for (const s of [-1.05, 1.05]) { const p = a(f, s - 0.14, 0.5), q = a(f, s + 0.14, 0.5), n = 10; for (let i = 0; i < n; i++) { const e = (i / n) * 6.2832, g = ((i + 1) / n) * 6.2832, u = (c: V3, w: number): V3 => { const o = a(f + Math.cos(w) * 0.5, 0, 0.5 + Math.sin(w) * 0.5), m = a(f, 0, 0.5); return [c[0] + o[0] - m[0], c[1] + o[1] - m[1], c[2] + o[2] - m[2]]; }; k.quad('metal', u(p, e), u(q, e), u(q, g), u(p, g), TYRE), k.quad('metal', u(p, g), u(q, g), u(q, e), u(p, e), TYRE), k.tri('metal', q, u(q, e), u(q, g), L(70, 70, 70)), k.tri('metal', q, u(q, g), u(q, e), L(70, 70, 70)), k.tri('metal', p, u(p, e), u(p, g), L(70, 70, 70)), k.tri('metal', p, u(p, g), u(p, e), L(70, 70, 70)); } } });
}
/** A hoarding of steel sheets along a line: posts behind, a print on some lengths, a rail on top; both sides. */
export function hoarding(k: Kit, G: Land, q: V2[], h: number, c: Look, o: { prints?: string[]; every?: number; gaps?: [number, number][]; lamps?: boolean; flip?: boolean } = {}) {
  let s = 0, n = 0;
  for (let i = 0; i + 1 < q.length; i++) {
    const a = o.flip ? q[q.length - 1 - i] : q[i], b = o.flip ? q[q.length - 2 - i] : q[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.round(l / 8));
    for (let j = 0; j < m; j++, s += l / m) {
      if (o.gaps?.some(([x, y]) => s + l / m > x && s < y)) continue;
      const A: V2 = [a[0] + ((b[0] - a[0]) * j) / m, a[1] + ((b[1] - a[1]) * j) / m], B: V2 = [a[0] + ((b[0] - a[0]) * (j + 1)) / m, a[1] + ((b[1] - a[1]) * (j + 1)) / m], f = new Face(k, A, B), y = Math.min(G(...A), G(...B)) - 0.15, t = Math.max(G(...A), G(...B)) + h;
      f.rect('metal', 0, f.len, y, t, 0, c), new Face(k, B, A).rect('metal', 0, f.len, y, t, 0.02, { ...c, col: [c.col[0] * 0.85, c.col[1] * 0.85, c.col[2] * 0.85] });
      const pic = o.prints && n % (o.every ?? 2) === 0 ? o.prints[Math.floor(n / (o.every ?? 2)) % o.prints.length] : null; n++;
      k.detail(() => {
        f.box('metal', 0, f.len, t - 0.08, t + 0.04, -0.06, 0.05, STEEL, true); for (const u of [0.05, f.len / 2]) { f.box('metal', u - 0.05, u + 0.05, y, t, -0.12, -0.02, STEEL); const p = f.at(u, y + h * 0.7, -0.1), r = f.at(u, y + 0.1, -1.4); k.bar('metal', p, r, 0.06, 0.06, STEEL); }
        if (pic) { const e = k.page.at(pic), w = Math.min(f.len - 0.3, (h - 0.5) * e.w), u = (f.len - w) / 2, z0 = t - 0.2 - w / e.w; k.quad('sign', f.at(u, z0, 0.03), f.at(u + w, z0, 0.03), f.at(u + w, t - 0.2, 0.03), f.at(u, t - 0.2, 0.03), { col: [0.84, 0.84, 0.84], aux: [0.03, 0, 0] }, [[e.u0, e.v0], [e.u1, e.v0], [e.u1, e.v1], [e.u0, e.v1]]); }
        if (o.lamps && n % 3 === 0) { const p = f.at(0.1, t, 0); k.bar('metal', p, [p[0], t + 0.5, p[2]], 0.05, 0.05, DARK), k.box('lamp', p[0], t + 0.5, p[2], 0.1, 0.14, 0.1, 0, { col: rgb(214, 96, 60) }, true); }
      });
    }
  }
}
/** Two storeys of white site cabins: doors, windows lit at night, outside stairs, air units. */
function cabins(k: Kit, G: Land, a: V2, b: V2, deep: number, floors: number, seed: number, name = false) {
  const f = new Face(k, a, b), y = G(...f.xz(f.len / 2, -deep / 2)), W = f.len, wall = L(188, 191, 190, 3, 0), n = Math.round(W / 3), ring = [f.xz(0), f.xz(W), f.xz(W, -deep), f.xz(0, -deep)];
  k.ring('metal', ring, y - 0.3, y + floors * 2.75, wall); k.cap('metal', ring, y + floors * 2.75, L(150, 154, 154, 3, 0));
  for (let i = 0; i < floors; i++) for (const g of [f, new Face(k, ring[2], ring[3])]) { g.box('metal', 0, W, y + i * 2.75 + 2.62, y + i * 2.75 + 2.82, 0, 0.08, L(58, 88, 118)); for (let j = 0; j < n; j++) { const u = (W * (j + 0.5)) / n; if ((j + i + seed) % 4 === 1 && g === f) g.box('metal', u - 0.45, u + 0.45, y + i * 2.75 + 0.05, y + i * 2.75 + 2.1, 0, 0.05, L(126, 132, 136)); else g.glass(u - 0.8, u + 0.8, y + i * 2.75 + 0.95, y + i * 2.75 + 2, 0.03, { nu: 2, nv: 1, col: rgb(70, 88, 100), line: 0.04, use: 0, dark: false }); } }
  k.detail(() => {
    if (floors > 1) { const s = f.part(0.3, Math.min(W - 0.3, 6), 1.1), st = L(120, 124, 126); for (let i = 0; i < 12; i++) s.box('metal', i * 0.3, i * 0.3 + 0.3, y + i * 0.23, y + i * 0.23 + 0.05, -1, 0, st, true); k.bar('metal', s.at(0, y + 0.9, 0), s.at(3.6, y + 3.65, 0), 0.05, 0.05, st); f.box('metal', 3.6, W, y + 2.72, y + 2.8, 0, 1.1, st, true); for (let u = 3.8; u < W; u += 1.5) k.bar('metal', f.at(u, y + 2.8, 1.05), f.at(u, y + 3.8, 1.05), 0.04, 0.04, st); k.bar('metal', f.at(3.8, y + 3.8, 1.05), f.at(W, y + 3.8, 1.05), 0.05, 0.05, st); }
    for (let j = 1; j < n; j += 3) { const g = new Face(k, ring[2], ring[3]); g.box('metal', (W * j) / n - 0.4, (W * j) / n + 0.4, y + 0.3, y + 0.95, 0.1, 0.42, L(176, 178, 176), true); }
    if (name) { const e = k.page.at('yongsan_office'), w = 5.2; f.box('metal', W / 2 - w / 2 - 0.1, W / 2 + w / 2 + 0.1, y + floors * 2.75, y + floors * 2.75 + w / e.w + 0.15, -0.1, 0, STEEL, true); k.quad('sign', f.at(W / 2 - w / 2, y + floors * 2.75 + 0.06, 0.02), f.at(W / 2 + w / 2, y + floors * 2.75 + 0.06, 0.02), f.at(W / 2 + w / 2, y + floors * 2.75 + 0.06 + w / e.w, 0.02), f.at(W / 2 - w / 2, y + floors * 2.75 + 0.06 + w / e.w, 0.02), { col: [0.9, 0.9, 0.9], aux: [0.35, 0, 0] }, [[e.u0, e.v0], [e.u1, e.v0], [e.u1, e.v1], [e.u0, e.v1]]); }
  });
}
/** A parked car: a body on wheels, a cabin drawn in to its roof. */
function car(k: Kit, x: number, y: number, z: number, yaw: number, c: Look) {
  const C = Math.cos(yaw), S = Math.sin(yaw), at = (l: number, u: number, f: number): V3 => [x + l * C + f * S, y + u, z - l * S + f * C], box = (w: number, u0: number, u1: number, f0: number, f1: number, l: Look) => k.block('metal', [at(-w, 0, f0), at(w, 0, f0), at(w, 0, f1), at(-w, 0, f1)].map((p): V2 => [p[0], p[2]]), y + u0, y + u1, l, true);
  box(0.9, 0.28, 0.82, -2.2, 2.2, c), box(0.86, 0.82, 0.95, -2.1, 1.2, c), box(0.91, 0.28, 0.42, -2.28, 2.28, DARK);
  const b = [at(-0.84, 0.95, -1.7), at(0.84, 0.95, -1.7), at(0.84, 0.95, 1), at(-0.84, 0.95, 1)], t = [at(-0.66, 1.42, -1.1), at(0.66, 1.42, -1.1), at(0.66, 1.42, 0.25), at(-0.66, 1.42, 0.25)];
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; k.quad('glass', b[j], b[i], t[i], t[j], GLASS); } k.quad('metal', t[3], t[2], t[1], t[0], c);
  for (const f of [-1.4, 1.35]) for (const l of [-0.82, 0.82]) { const p = at(l, 0, f); k.box('metal', p[0], y, p[2], 0.1, 0.62, 0.31, yaw, TYRE); }
}
/** A tower of lamps on a trailer. */
function lights(k: Kit, G: Land, x: number, z: number, yaw: number) { const y = G(x, z); k.box('metal', x, y + 0.4, z, 1.1, 0.9, 0.6, yaw, YELLOW, true), k.tube('metal', x, z, 0.07, y + 1.3, y + 8, STEEL, 6); k.detail(() => { for (const e of [-0.6, 0.6]) for (const u of [7.4, 8]) k.box('metal', x + Math.cos(yaw) * e, y + u, z - Math.sin(yaw) * e, 0.28, 0.4, 0.14, yaw, DARK, true), k.box('lamp', x + Math.cos(yaw) * e, y + u - 0.04, z - Math.sin(yaw) * e, 0.24, 0.04, 0.12, yaw, { col: rgb(250, 246, 232) }, true); }); }
function pool(k: Kit, G: Land, x: number, z: number, rx: number, rz: number, seed: number, col: RGB = rgb(70, 66, 56)) { const n = 14, P = (i: number): V3 => { const a = ((i % n) / n) * 6.2832, e = 0.8 + hash(i % n, seed) * 0.4, X = x + Math.cos(a) * rx * e, Z = z + Math.sin(a) * rz * e; return [X, G(X, Z) + 0.1, Z]; }; for (let i = 0; i < n; i++) k.tri('glass', [x, G(x, z) + 0.1, z], P(i + 1), P(i), { col, aux: [0, 0, -1] }); }

const edgeFree = (x: number, z: number) => inRing(SITE, x, z) && !inRing(FIELD, x, z) && !PONDS.some((p) => inRing(p, x, z)) && !WAYS.some(([q, w]) => near(q, x, z, false) < w / 2 + 0.6);
function land3(k: Kit, clip: (x: number, z: number) => boolean) {
  const G = landFrom(YARD_ON); ground(k, G, SITE, clip, 10, 0.06, tint);
  for (const d of DITCH) { const q = d.filter((p, i) => clip(...p) || (d[i + 1] && clip(...d[i + 1])) || (d[i - 1] && clip(...d[i - 1]))); if (q.length > 1) strip(k, G, q, 2.2, 0.085, () => [64, 54, 42]), strip(k, G, q.map((p): V2 => [p[0] + 1.3, p[1] + 1.3]), 1.1, 0.09, () => [112, 100, 80]); }
  return G;
}

/** North of the line z 3090 and east of x 2890: the levelled field, the weeds round it, the slab, the covered heap, the machines. */
export function yardNorth(k: Kit) {
  const clip = (x: number, z: number) => z < 3090 && x > 2890, G = land3(k, clip), R = rng(41);
  ground(k, G, FIELD, () => true, 10, 0.12, (x, z) => { const a = noise(x * 0.03, z * 0.06), b = noise(x * 0.16, z * 0.3), m = 0.86 + 0.12 * a + 0.1 * b; return [130 * m, 122 * m, 105 * m]; });
  // ruts across it, damp patches, puddles
  for (let i = 0; i < 9; i++) { const z = 2955 + i * 13, q: V2[] = [0, 1, 2, 3, 4, 5].map((j): V2 => [2925 + j * 42 + i * 2, z + Math.sin(j * 1.3 + i) * 5]); for (const e of [-1, 1]) strip(k, G, q.map((p): V2 => [p[0], p[1] + e]), 0.5, 0.145, () => [112, 103, 86]); }
  for (const [x, z, a, b, i] of [[2984, 3046, 11, 3.4, 1], [3060, 3010, 5, 2.2, 2], [3120, 3030, 6, 3, 3], [2935, 2990, 4, 2, 4], [3090, 2962, 4.5, 1.6, 5], [3290, 2930, 4, 2, 6]]) pool(k, G, x, z, a, b, i);
  // the slab: two white halves and a grey end with bays painted, a kerb; beside it the long heap under its violet sheet
  const s: V2[] = [[3254, 2856], [3345, 2876], [3343, 2905], [3250, 2878]], F = new Face(k, s[3], s[2]); strip(k, G, [[3252, 2867], [3298, 2879], [3344, 2890.5]], 23, 0.16, () => [128, 126, 118]), strip(k, G, [[3254, 2861.5], [3281, 2868.5]], 11, 0.2, () => [176, 174, 166]), strip(k, G, [[3283, 2869], [3318, 2878]], 11, 0.2, () => [176, 174, 166]);
  k.detail(() => { for (let i = 0; i < 9; i++) { const p = F.xz(68 + i * 2.7, -2), q = F.xz(68 + i * 2.7, -8); strip(k, G, [p, q], 0.14, 0.2, () => [204, 202, 194]); } });
  heap(k, G, 3354, 2887, 8.5, 14, 3.4, 0.1, L(92, 90, 128, 1.6, 2.4), 9, 'metal');
  for (const [x, z, a, b, h, y, i] of [[2950, 2936, 9, 6, 3.2, 0.3, 1], [2972, 2934, 7, 5, 2.4, 0, 2], [3100, 2930, 8, 5, 2.6, 0.5, 3], [3142, 2962, 5, 9, 2.8, 0, 4], [3176, 3010, 6, 8, 2, 0.2, 5], [3038, 2982, 7, 3, 1, 0.1, 6], [3276, 2944, 7, 5, 2.2, 0.4, 7], [2906, 2952, 4, 9, 2, 0.1, 8]]) heap(k, G, x, z, a, b, h, y, L(122, 106, 82), i * 7);
  for (const [x, z, a, b, h, i] of [[3012, 2936, 8, 4.5, 2.6, 1], [3222, 2986, 9, 5, 2.4, 2]]) heap(k, G, x, z, a, b, h, 0.2, L(66, 88, 66, 0.8, 0.8), i * 11, 'metal');
  // the machines: five diggers, trucks in a row and at the heaps, a roller, a pile rig, a water cart; lamps
  digger(k, G, 2890, 2995, 0.7, 0.5, ORANGE), digger(k, G, 2963, 2945, 2.2, -0.6, YELLOW), digger(k, G, 3110, 2940, 1.4, 0.4, ORANGE, 0.95), digger(k, G, 3048, 2990, 0.2, 1.9, YELLOW), digger(k, G, 3150, 2975, -2.6, 0.3, ORANGE);
  const blue = L(54, 82, 116), white = L(190, 192, 188), rust = L(126, 64, 46);
  truck(k, G, 2975, 2956, 0.2, blue, blue), truck(k, G, 3060, 2999, 2.9, white, L(74, 104, 84)), truck(k, G, 3124, 2949, -0.4, rust, L(110, 112, 110)), truck(k, G, 3000, 3030, 0.05, blue, blue, false); for (let i = 0; i < 3; i++) truck(k, G, 3132 + i * 4.2, 3046 + i * 1.2, 1.2, [white, blue, rust][i], [L(74, 104, 84), blue, L(110, 112, 110)][i], i === 1);
  { const a = axes(G, 3020, 3050, 0.1), y = G(3020, 3050); for (const f of [-1.3, 1.3]) { const p = a(f, 0, 0); k.detail(() => k.bar('metal', a(f, -0.95, 0.62), a(f, 0.95, 0.62), 1.15, 1.15, L(92, 92, 90))); k.box('metal', p[0], y, p[2], 0.6, 1.2, 0.95, 0.1, L(92, 92, 90)); } k.box('metal', 3020, y + 1.1, 3050, 1.5, 0.8, 0.8, 0.1, YELLOW), k.box('metal', 3019.7, y + 2.7, 3050, 0.9, 0.08, 0.8, 0.1, YELLOW); for (const [f, l] of [[-1, -0.7], [-1, 0.7], [0.5, -0.7], [0.5, 0.7]]) k.bar('metal', a(f, l, 1.9), a(f, l, 2.7), 0.06, 0.06, DARK); }
  { const x = 3084, z = 3038, y = G(x, z), a = axes(G, x, z, 0.4); for (const s2 of [-1.7, 1.7]) { const p = a(0, s2, 0); k.box('metal', p[0], y, p[2], 2.6, 1, 0.4, 0.4, TYRE); } k.box('metal', x, y + 1, z, 2.6, 2, 1.5, 0.4, rust), k.bar('metal', a(2.9, 0, 0.6), a(2.9, 0, 21), 0.8, 0.8, L(150, 60, 48)), k.bar('metal', a(-1.6, 0, 3), a(2.6, 0, 15), 0.22, 0.22, STEEL), k.bar('metal', a(3.7, 0, 0), a(3.7, 0, 18), 0.6, 0.6, L(96, 98, 98)), k.detail(() => { for (let i = 0; i < 16; i++) k.bar('metal', a(2.9, -0.42, 1 + i * 1.25), a(2.9, 0.42, 2.2 + i * 1.25), 0.1, 0.9, L(120, 48, 40)); k.tube('metal', ...([a(2.9, 0, 0)[0], a(2.9, 0, 0)[2]] as V2), 0.55, y + 20.9, y + 21.6, YELLOW, 10); }); }
  for (const [x, z] of [[2930, 2960], [3030, 2945], [3110, 3010], [2950, 3060], [3146, 3050], [3246, 2940]]) lights(k, G, x, z, x * 0.37);
  // stacks: pipes, bundled bars, sheet piles, blocks, sacks; stakes with ribbons; water barriers; a pair of toilets
  k.detail(() => {
    for (let r = 0; r < 3; r++) for (let i = 0; i < 5 - r; i++) { const x = 2990, z = 3068 + i * 0.95 + r * 0.48, y = G(x, z) + 0.5 + r * 0.82; k.bar('conc', [x - 3.2, y, z], [x + 3.2, y, z], 0.88, 0.88, L(150, 148, 142)); k.bar('conc', [x - 3.22, y, z], [x + 3.22, y, z], 0.6, 0.6, L(36, 36, 36)); }
    for (let i = 0; i < 12; i++) k.bar('metal', [3026, G(3026, 3064) + 0.25 + (i % 3) * 0.16, 3061 + i * 0.2], [3037, G(3026, 3064) + 0.25 + (i % 3) * 0.16, 3061 + i * 0.2], 0.12, 0.12, L(112, 70, 50));
    for (let i = 0; i < 8; i++) k.box('metal', 3050, G(3050, 3060) + 0.15 + i * 0.13, 3060, 6, 0.1, 0.9, 0.05, L(92, 82, 76));
    for (let i = 0; i < 14; i++) { const x = 3122 + (i % 7) * 1.25, z = 3062 + Math.floor(i / 7) * 1.25; k.box('conc', x, G(x, z), z, 0.55, 0.95, 0.55, hash(i, 2), L(192, 190, 180)); }
    for (let i = 0; i < 40; i++) { const x = 2925 + (i % 10) * 23, z = 2962 + Math.floor(i / 10) * 27, y = G(x, z); if (!inRing(FIELD, x, z)) continue; k.bar('metal', [x, y, z], [x, y + 1.1, z], 0.05, 0.05, L(170, 150, 120)), k.box('metal', x, y + 0.95, z, 0.07, 0.16, 0.07, 0, L(190, 70, 54)); }
    for (let i = 0; i < 18; i++) { const x = 3093 - i * 2.02, z = 3061 + i * 0.16; k.box('metal', x, G(x, z) + 0.1, z, 0.95, 0.85, 0.24, 0.08, i % 2 ? L(178, 84, 52) : L(200, 202, 198)); }
    for (const x of [3158, 3160]) { k.box('metal', x, G(x, 3060), 3061, 0.6, 2.3, 0.6, 0.2, L(70, 110, 128)), k.box('metal', x, G(x, 3060) + 2.3, 3061, 0.64, 0.1, 0.64, 0.2, L(200, 202, 200)); }
  });
  weeds(k, G, 1500, 91, (r) => { const q: V2 = r() < 0.35 ? [3170 + r() * 150, 2885 + r() * 110] : [2895 + r() * 480, 2802 + r() * 285]; return clip(...q) && edgeFree(...q) && !inRing(s, ...q) && Math.hypot(q[0] - 3354, q[1] - 2887) > 15 && noise(q[0] * 0.09 + 7, q[1] * 0.09) > 0.28 ? q : null; });
  void R;
}

/** South of it: brown grass, ditches and pale scars, down to the tracks' fork. */
export function yardSouth(k: Kit) {
  const clip = (x: number, z: number) => z >= 3090 && x > 2890, G = land3(k, clip), R = rng(43);
  for (const [x, z, a, b, h, i] of [[3030, 3098, 8, 5, 2, 1], [3050, 3096, 6, 4, 1.4, 2], [3096, 3232, 9, 6, 1.8, 3], [2966, 3128, 7, 4, 1.2, 4], [2930, 3470, 7, 5, 1.6, 5]]) heap(k, G, x, z, a, b, h, 0.3, L(124, 112, 90), i * 5);
  for (const [x, z, a, b, i] of [[3078, 3262, 6, 2, 1], [2990, 3240, 5, 2.4, 2], [2925, 3424, 6, 2, 3], [3012, 3168, 4, 1.4, 4]]) pool(k, G, x, z, a, b, i);
  for (let i = 0; i < 7; i++) strip(k, G, [[2960 + i * 7, 3262 + i * 3], [2974 + i * 8, 3306 - i * 5], [2980 + i * 12, 3330]], 1.3, 0.1, () => [122, 112, 92]);
  for (let i = 0; i < 8; i++) strip(k, G, [[3058 + i * 7, 3180 + i * 5], [3070 + i * 7, 3222 + i * 4], [3066 + i * 5, 3276 - i * 4]], 1.8, 0.1, () => [126, 116, 96]);
  digger(k, G, 3088, 3222, 2.4, 0.9, YELLOW), truck(k, G, 3074, 3232, 0.9, L(54, 82, 116), L(54, 82, 116));
  lights(k, G, 3104, 3190, 1), lights(k, G, 2950, 3200, 2);
  weeds(k, G, 2000, 92, (r) => { const q: V2 = [2892 + r() * 315, 3092 + r() * 400]; return clip(...q) && edgeFree(...q) && noise(q[0] * 0.09 + 7, q[1] * 0.09) > 0.3 ? q : null; });
  void R;
}

/** West: the two green ponds, the gravel tracks, a pair of huts, pale soil by the ponds. */
export function yardWest(k: Kit) {
  const clip = (x: number) => x <= 2890, G = land3(k, clip), R = rng(47);
  ground(k, G, SAND, () => true, 10, 0.1, (x, z) => { const m = 0.84 + 0.24 * noise(x * 0.07, z * 0.12); return [148 * m, 136 * m, 114 * m]; });
  for (const [q, w] of WAYS) strip(k, G, q, w, 0.13, (x, z) => { const m = 0.9 + 0.18 * noise(x * 0.3, z * 0.3); return [140 * m, 136 * m, 124 * m]; }), k.detail(() => { for (const e of [-1, 1]) strip(k, G, q.map((p, i): V2 => { const a = q[Math.max(0, i - 1)], b = q[Math.min(q.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [p[0] - ((b[1] - a[1]) / l) * w * 0.17 * e, p[1] + ((b[0] - a[0]) / l) * w * 0.17 * e]; }), 0.55, 0.15, () => [140, 130, 110]); });
  for (const p of PONDS) {
    const n = p.length, c: V2 = [p.reduce((s, q) => s + q[0], 0) / n, p.reduce((s, q) => s + q[1], 0) / n], lo = Math.min(...p.map((q) => G(...q))) + 0.12, hi = Math.max(...p.map((q) => G(...q)), G(...c));
    void lo; k.cap('glass', p, hi + 0.14, { col: rgb(36, 58, 36), aux: [0, 0, -1] }); strip(k, (x, z) => Math.max(G(x, z), hi + 0.02), [...p, p[0]], 3.4, 0.1, () => [88, 80, 58]);
    weeds(k, G, 260, n * 7, (r) => { const i = Math.floor(r() * n), a = p[i], b = p[(i + 1) % n], t = r(), d = Math.hypot(a[0] - c[0], a[1] - c[1]), o = 1 + (1 + r() * 3) / d; return [c[0] + (a[0] + (b[0] - a[0]) * t - c[0]) * o, c[1] + (a[1] + (b[1] - a[1]) * t - c[1]) * o]; });
  }
  CABINS.slice(4).forEach(([a, b, d, n], i) => cabins(k, G, a, b, d, n, i + 1)); strip(k, G, [[2788, 3400], [2822, 3382], [2836, 3378]], 11, 0.12, () => [150, 148, 138]);
  for (const [x, z, a, b, h, i] of [[2724, 3070, 13, 8, 3, 1], [2836, 2966, 9, 6, 1.8, 2], [2690, 3346, 9, 7, 2, 3], [2642, 3250, 10, 7, 1.6, 4]]) heap(k, G, x, z, a, b, h, 0.4, L(132, 120, 98), i * 9);
  k.detail(() => { for (let i = 0; i < 9; i++) { const x = 2843 + (i % 3) * 2.6, z = 3232 + Math.floor(i / 3) * 3.2; k.box('conc', x, G(x, z), z, 1, 1, 0.7, hash(i, 1), L(190, 190, 184)); } });
  digger(k, G, 2858, 2976, 2, 0.6, YELLOW), lights(k, G, 2868, 3196, 1);
  weeds(k, G, 1500, 93, (r) => { const q: V2 = [2585 + r() * 304, 2870 + r() * 640]; return clip(q[0]) && edgeFree(...q) && !inRing(SAND, ...q) && noise(q[0] * 0.09 + 7, q[1] * 0.09) > 0.3 ? q : null; });
  void R;
}

/** Round it: hoardings with pictures on the street's side, plain sheets and green mesh by the tracks, a wall of concrete panels, gates, the row of site offices. */
export function yardEdge(k: Kit) {
  const G = landFrom(YARD_ON), white = L(190, 193, 192, 0.5, 0), grey = L(132, 138, 142, 0.5, 0), pr = ['yongsan_h1', 'yongsan_h3', 'yongsan_h2'];
  hoarding(k, G, NORTH, 3, white, { prints: pr, every: 2, lamps: true, flip: true });
  hoarding(k, G, SOUTHWEST, 3, white, { prints: pr, every: 2, lamps: true });
  hoarding(k, G, TRACKS, 2.6, grey, { flip: true });
  // green mesh before the sheets for a stretch, as seen from the trains
  k.detail(() => { for (let i = 0; i < 12; i++) { const a: V2 = [3200 - i * 6.5, 3195 + i * 7.5], b: V2 = [a[0] - 6.5, a[1] + 7.5], f = new Face(k, b, a), y = G(...a); for (let u = 0; u < f.len; u += 0.5) f.box('metal', u, u + 0.06, y, y + 1.9, 0.8, 0.84, L(76, 128, 92)); for (const v of [0.3, 1.8]) f.box('metal', 0, f.len, y + v, y + v + 0.05, 0.78, 0.86, L(76, 128, 92)); } });
  // concrete panels towards the station's yard of cars
  const [c0, c1] = PANELS, n = 48; for (let i = 0; i < n; i++) { const a: V2 = [c0[0] + ((c1[0] - c0[0]) * i) / n, c0[1] + ((c1[1] - c0[1]) * i) / n], b: V2 = [c0[0] + ((c1[0] - c0[0]) * (i + 1)) / n, c0[1] + ((c1[1] - c0[1]) * (i + 1)) / n], y = Math.min(G(...a), G(...b)); for (const f of [new Face(k, a, b), new Face(k, b, a)]) f.rect('conc', 0, f.len, y - 0.2, y + 2.05, 0.05, L(178, 174, 162, 0, 0.5)); k.detail(() => k.box('conc', a[0], y - 0.2, a[1], 0.11, 2.35, 0.11, 0.8, L(160, 156, 146))); }
  // --- gates: sliding sheets on a rail, a guard's box, a washing pan for wheels, cones
  const gate = (a: V2, b: V2) => { const f = new Face(k, a, b), y = G(...f.xz(f.len / 2)); f.box('metal', -0.3, 0, y, y + 4.6, -0.15, 0.15, L(60, 92, 124), true), f.box('metal', f.len, f.len + 0.3, y, y + 4.6, -0.15, 0.15, L(60, 92, 124), true), f.box('metal', -0.3, f.len + 0.3, y + 4.6, y + 5.1, -0.15, 0.15, L(60, 92, 124), true);
    for (const g of [f.part(0, f.len * 0.45, -0.2), f.part(f.len * 0.45, 0, 0.2)]) g.rect('metal', 0, g.len, y + 0.1, y + 3, 0, L(112, 128, 138, 0.3, 0)); const p = f.xz(-3, -3); k.box('metal', p[0], y, p[1], 1, 2.5, 1, 0.3, L(190, 193, 192)), k.box('glass', p[0], y + 1, p[1], 1.02, 1, 1.02, 0.3, { col: rgb(60, 78, 90), aux: [0, 0, -1] }), k.box('metal', p[0], y + 2.5, p[1], 1.2, 0.12, 1.2, 0.3, L(70, 98, 124)); k.detail(() => { f.letters('yongsan_gate', f.len / 2, y + 4.68, 0.3, { col: rgb(226, 228, 224), d: 0.16, t: 0.03 }); for (const u of [1, 3, 5, 7]) { const q = f.xz(u, 2.4); for (let j = 0; j < 3; j++) k.tube('metal', q[0], q[1], 0.16 - j * 0.045, G(...q) + j * 0.22, G(...q) + (j + 1) * 0.22, j === 1 ? L(200, 200, 194) : L(184, 80, 48), 8); } }); };
  gate([3366.5, 2877], [3378, 2887]), gate([2651, 3318], [2644, 3300]);
  // --- the site offices on the strip between the ground and the station's road: three white blocks, a shed under blue sheet, parked cars
  strip(k, G, [[3162, 3060], [3200, 3034], [3246, 3004], [3304, 2968]], 15, 0.14, () => [124, 124, 120]);
  CABINS.slice(0, 4).forEach(([a, b, d, n2], i) => cabins(k, G, a, b, d, n2, i + 3, i === 0));
  const sh = new Face(k, [3176, 3058], [3200, 3041]), y = G(3188, 3048), bl = L(48, 62, 124, 2.4, 0); k.quad('metal', sh.at(0, y + 3, 0.6), sh.at(sh.len, y + 3, 0.6), sh.at(sh.len, y + 4.4, -4.5), sh.at(0, y + 4.4, -4.5), bl), k.quad('metal', sh.at(sh.len, y + 3, -9.6), sh.at(0, y + 3, -9.6), sh.at(0, y + 4.4, -4.5), sh.at(sh.len, y + 4.4, -4.5), bl), k.quad('metal', sh.at(0, y + 4.35, -4.5), sh.at(sh.len, y + 4.35, -4.5), sh.at(sh.len, y + 2.95, 0.6), sh.at(0, y + 2.95, 0.6), DARK);
  for (let i = 0; i <= 5; i++) for (const d of [0.4, -9.4]) { const p = sh.xz((sh.len * i) / 5, d); k.bar('metal', [p[0], y, p[1]], [p[0], y + 3, p[1]], 0.14, 0.14, STEEL); } sh.part(0, sh.len, -9.3).rect('metal', 0, sh.len, y, y + 3, 0, grey);
  k.detail(() => {
    for (let i = 0; i < 6; i++) { const p = sh.xz(2 + i * 4.5, -4 - (i % 2) * 2); k.box('metal', p[0], y, p[1], 1, 1.2 + (i % 3) * 0.5, 0.8, 0.6, [L(140, 112, 76), L(110, 116, 120), L(170, 150, 110)][i % 3]); }
    const pk = new Face(k, [3203, 3038], [3244, 3011]); for (let i = 0; i < 16; i++) for (const d of [3.4, -7]) { const u = 1 + i * 2.8, a = pk.xz(u, d), b = pk.xz(u, d - 4.8); strip(k, G, [a, b], 0.12, 0.19, () => [202, 202, 194]); if ((i * 7 + (d > 0 ? 2 : 0)) % 5 < 3) { const q = pk.xz(u + 1.4, d - 2.4), yw = Math.atan2(pk.t[0], pk.t[1]), g = G(...q), c = [L(184, 186, 182), L(50, 52, 56), L(108, 114, 120), L(70, 84, 106)][(i + (d > 0 ? 1 : 0)) % 4]; void yw; car(k, q[0], g, q[1], 0.97, c); } }
    for (const [x, z, c] of [[3310, 2962, 0], [3318, 2957, 1], [3326, 2952, 2], [3334, 2946.5, 0]] as [number, number, number][]) k.box('metal', x, G(x, z), z, 3, 2.5, 1.2, 0.56, [L(58, 88, 118, 0.3, 0), L(124, 60, 46, 0.3, 0), L(150, 154, 152, 0.3, 0)][c]);
  });
  for (const [x, z] of [[3240, 3018], [3282, 2990], [3206, 3030], [3352, 2912]]) { const g = G(x, z); k.tube('metal', x, z, 0.08, g, g + 6.5, STEEL, 6), k.detail(() => { k.box('metal', x + 0.4, g + 6.3, z, 0.5, 0.14, 0.2, 0, DARK, true), k.box('lamp', x + 0.5, g + 6.26, z, 0.34, 0.04, 0.15, 0, { col: rgb(255, 238, 206) }, true); }); }
}

/** East of the tracks, before the houses of 한강대로21가길: a long empty lot of weeds behind sheets, the stump of a platform in it. */
export function lot(k: Kit) {
  const G = landFrom(LOT_ON), A: V2[] = [[3122.8, 3512.5], [3128.2, 3463.6], [3146.2, 3420.8], [3202, 3335.3], [3289.6, 3254.9], [3318, 3276], [3248, 3374], [3186, 3458], [3131, 3532]];
  ground(k, G, A, () => true, 10, 0.06, (x, z) => { const v = tint(x, z); return [v[0] * 0.95 + 8, v[1] * 0.86, v[2] * 0.84]; });
  strip(k, G, [[3130, 3500], [3134, 3466], [3152, 3424], [3206, 3340], [3288, 3262]], 3, 0.09, () => [126, 114, 92]);
  hoarding(k, G, LOT.slice(1), 3, L(178, 182, 182, 0.5, 0), { prints: ['yongsan_h2', 'yongsan_h3'], every: 3, lamps: true, flip: true }), hoarding(k, G, LOT.slice(0, 2), 3, L(178, 182, 182, 0.5, 0));
  const c = L(142, 138, 126, 2, 1); k.block('conc', [[3162, 3424], [3186, 3401], [3190, 3405], [3166, 3429]], G(3176, 3414) - 0.2, G(3176, 3414) + 2.6, c), k.block('conc', [[3176, 3420], [3182, 3414], [3198, 3430], [3191, 3437]], G(3186, 3426) - 0.2, G(3186, 3426) + 1.2, L(122, 104, 84, 2, 2)); for (const [x, z] of [[3143, 3459], [3150, 3450], [3156, 3454], [3161, 3457]]) k.box('conc', x, G(x, z), z, 1.5, 1.6, 1.2, 0.5, L(184, 182, 172));
  for (const [x, z, a, b, h, i] of [[3232, 3330, 7, 4, 1.6, 1], [3262, 3290, 6, 4, 1.8, 2]]) heap(k, G, x, z, a, b, h, 0.7, L(112, 96, 74), i * 3);
  weeds(k, G, 1300, 94, (r) => { const q: V2 = [3122 + r() * 196, 3255 + r() * 277]; return inRing(A, ...q) && near(A, ...q) > 1 && !(q[0] > 3160 && q[0] < 3200 && q[1] > 3400 && q[1] < 3438) ? q : null; });
  void landAt;
}
