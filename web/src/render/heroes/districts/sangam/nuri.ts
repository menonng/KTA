// 상암: the twin of the media square. `cube`: a block of blue glass held up on leaning round posts over its terrace, with the
// glass exhibition hall behind. `sail`: the tall curved sheet with its back slab of white bands, its foot, and the bridge.
import { type Kit, rgb, rng, type V2, type V3 } from '../../kit';
import { bed, CONC, DARK, edge, every, face, FOOT, L, lobby, sheet, shops, skin, type Skin, STEEL, top, WHITE } from './parts';
import { planter } from '../itaewon/extras';
import { rail } from '../seoulstn/parts';
import { landFrom } from './land';
import { ON } from './pavements';

const Q: V2[] = [[-3073.93, -2357.96], [-3103.6, -2379.61], [-3069.15, -2425.72], [-3044, -2438.8], [-3030.5, -2447], [-3018.04, -2428.77], [-3045, -2388.9], [-3054.2, -2378]];
const HALL: V2[] = [[-3016.22, -2426.29], [-3030.54, -2446.88], [-3044.02, -2438.75], [-3046.28, -2444.24], [-3044.08, -2445.38], [-3059.87, -2473.65], [-3054.14, -2482.46], [-3057.44, -2488.98], [-3050.29, -2497.96], [-3039.07, -2483.82], [-3024.89, -2465.4], [-3008.21, -2442.26]];
const blue: Skin = { fh: 4.1, band: 1, pane: 1.5, col: rgb(38, 92, 120), bandCol: rgb(52, 106, 132), mix: 0.24, line: 0.04 };
/** A round post between two points. */
const limb = (k: Kit, a: V3, b: V3, r: number, l = L(rgb(112, 111, 107))) => {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], n = Math.hypot(d[0], d[1], d[2]), t = d.map((v) => v / n), q = Math.hypot(t[0], t[2]) > 0.01 ? [-t[2], 0, t[0]] : [1, 0, 0], m = Math.hypot(q[0], q[2]), u = q.map((v) => v / m), w = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]];
  const N = (i: number): V3 => { const c = Math.cos((i / 12) * 6.28319), s = Math.sin((i / 12) * 6.28319); return [u[0] * c + w[0] * s, u[1] * c + w[1] * s, u[2] * c + w[2] * s]; }, P = (o: V3, i: number): V3 => { const q = N(i); return [o[0] + q[0] * r, o[1] + q[1] * r, o[2] + q[2] * r]; };
  for (let i = 0; i < 12; i++) k.tri('conc', P(a, i), P(a, i + 1), P(b, i + 1), l, undefined, [N(i), N(i + 1), N(i + 1)]), k.tri('conc', P(a, i), P(b, i + 1), P(b, i), l, undefined, [N(i), N(i + 1), N(i)]), k.tri('conc', P(a, i + 1), P(a, i), P(b, i + 1), l, undefined, [N(i + 1), N(i), N(i + 1)]), k.tri('conc', P(b, i + 1), P(a, i), P(b, i), l, undefined, [N(i + 1), N(i), N(i)]);
};
export function cube(k: Kit) {
  const B = 22, H = 71, H2 = 66, main = [Q[0], Q[1], Q[2], Q[3], Q[6], Q[7]], F = edge(k, Q, 0), E = edge(k, Q, 7), NW = edge(k, Q, 1);
  // ---- the block: the street's front, the corner, the long north-west side with its open slots
  for (const f of [F, E, NW]) { skin(f, 0, f.len, B + 2, H, 0, blue, Math.round(f.len)), f.box('metal', -0.02, f.len + 0.02, B, B + 2, -0.1, 0.25, L(WHITE, 3, 1)), f.box('metal', 0, f.len, H, H + 0.5, -0.1, 0.15, L(rgb(96, 128, 142))); }
  k.detail(() => { for (let i = 0; i < 11; i++) NW.box('metal', 1.5, 7.5 + (i % 3) * 1.4, B + 4.6 + i * 4.1, B + 6.6 + i * 4.1, 0, 0.35, L(rgb(30, 42, 52), 0.5, 0.4), true); for (const [u, i] of [[9, 4], [24, 8]] as const) F.box('metal', u, u + 2.8, B + 3.1 + i * 4.1, B + 5.6 + i * 4.1, 0, 0.1, L(rgb(84, 116, 132)), true); });
  // a white line down the corner, a white-edged dark cleft leaning across the south side, the lower part beyond it
  E.box('metal', E.len - 0.3, E.len, B, H + 0.5, 0, 0.3, L(WHITE));
  { const f = edge(k, Q, 6), g = edge(k, Q, 5), b2: Skin = { ...blue, col: rgb(32, 74, 98), bandCol: rgb(44, 88, 110) }; skin(f, 0, f.len, B + 2, H, 0, b2, 5), skin(g, 0, g.len, B - 6, H2, 0, b2, 6);
    const P = (u: number, y: number, d: number) => g.at(u, y, d), u0 = 0.2, s = 11; // (g runs from Q5's end to Q6 or back: the cleft stands by Q6)
    const near = Math.hypot(g.at(0, 0)[0] - Q[6][0], g.at(0, 0)[2] - Q[6][1]) < 1, U = (u: number) => (near ? u : g.len - u), quad = (m: 'metal' | 'glass', a: V3, b: V3, c: V3, d: V3, l: ReturnType<typeof L>) => (near ? k.quad(m, a, b, c, d, l) : k.quad(m, b, a, d, c, l));
    quad('metal', P(U(u0 + s), B - 6, 0.06), P(U(u0 + s + 2.2), B - 6, 0.06), P(U(u0 + 2.2), H2 + 1, 0.06), P(U(u0), H2 + 1, 0.06), L(rgb(26, 32, 38)));
    for (const o of [-0.25, 2.2]) k.bar('metal', P(U(u0 + s + o), B - 6, 0.3), P(U(u0 + o), H2 + 2.5, 0.3), 0.4, 0.4, L(WHITE));
    k.cap('metal', [Q[3], Q[4], Q[5], Q[6]], B - 6, L(rgb(84, 88, 90), 1.5, 1.5), true); }
  for (const [i, b, h] of [[2, B, H], [3, B - 6, H2], [4, B - 6, H2]] as const) { const f = edge(k, Q, i); skin(f, 0, f.len, b, h, 0, { ...blue, band: 1.5, bandCol: rgb(190, 192, 189), out: 0.3, bars: 0, col: rgb(40, 66, 88) }, 30 + i); }
  k.cap('metal', main, B, L(rgb(118, 116, 110), 1.5, 1.5), true), top(k, main, H + 0.4, 21, { plant: 8, col: rgb(90, 122, 136) }), top(k, [Q[3], Q[4], Q[5], Q[6]], H2, 22, { plant: 3, col: rgb(90, 122, 136) });
  // ---- posts: pairs leaning apart from one foot, in two rows, and straight ones down the far side
  for (const [d, r] of [[-3.5, 0.95], [-20, 0.8]]) for (let i = 0; i < 4; i++) { const u = 5 + i * 9, a = F.at(u, -1.2, d - 1), y = B + 0.3; limb(k, a, F.at(u - 4.2, y, d), r), limb(k, a, F.at(u + 4.2, y, d), r); }
  for (let i = 1; i < 5; i += 2) { const a = NW.at(NW.len - 8 - i * 9, -1.2, -4), b = NW.at(NW.len - 5 - i * 9, B + 0.3, -3); limb(k, a, b, 0.7); }
  for (let i = 0; i < 3; i++) limb(k, E.at(5 + i * 9, -1.2, -3.5), E.at(5 + i * 9, B + 0.3, -3.5), 0.8);
  // ---- under it: a raised stone terrace with steps to the street, the glazed hall, lamps in the soffit
  { const r: V2[] = [F.xz(2, -1), F.xz(F.len - 2, -1), F.xz(F.len - 2, -38), F.xz(2, -38)], st = L(rgb(140, 138, 131), 1.2, 0.6); k.block('stone', r, -1.5, 1.6, st);
    for (let i = 0; i < 8; i++) F.box('stone', 9, 27, -1.5, 1.6 - 0.2 * (i + 1), -1.02, -1 + 0.36 * (i + 1), st); rail(face(k, F.xz(2, -1.2), F.xz(9, -1.2)), 0, 7, 1.6, 0), rail(face(k, F.xz(27, -1.2), F.xz(F.len - 2, -1.2)), 0, F.len - 29, 1.6, 0);
    const h: V2[] = [F.xz(7, -23), F.xz(F.len - 4, -23), F.xz(F.len - 4, -44), F.xz(7, -44)]; k.faces(h).forEach((f, i) => { f.rect('stone', 0, f.len, -1.5, 1.7, 0, st), lobby(k, f, 0, f.len, 1.7, 8.6, 0, 60 + i, { deep: 7 }), f.box('metal', 0, f.len, 8.6, 9.3, -0.1, 0.8, L(WHITE, 1.5, 0), true); }), k.cap('metal', h, 9.25, L(rgb(110, 114, 112), 1.5, 1.5)), k.cap('metal', h, 8.7, L(DARK), true);
    k.box('conc', F.xz(18, -31)[0], 9, F.xz(18, -31)[1], 5, B - 9, 5, 0.63, L(CONC, 1.8, 0.9));
    k.detail(() => { for (let u = 4; u < F.len - 3; u += 4) for (const d of [-7, -13, -19]) F.box('lamp', u, u + 1.2, B - 0.06, B - 0.02, d, d + 0.3, { col: rgb(255, 240, 212) }, true); bed(k, [F.xz(0, 4), F.xz(F.len, 4), F.xz(F.len, 11), F.xz(0, 11)], landFrom(ON.cube), 1.5, 0.22, 3); for (let i = 0; i < 5; i++) planter(k, F, 3 + i * 6.6, 8 + i * 6.6, 1.2, 3, -0.3, 0.9, L(rgb(132, 128, 120), 0.6, 0.3), 200 + i * 14, { r: 0.6 }); }); }
  // ---- the hall behind: dark glass folded in facets, a bright frame round its mouth on the square
  { const h = 15; HALL.forEach((_, i) => { const f = edge(k, HALL, i); if (i === 1 || i === 2) return; if (f.len < 9) return void (f.glass(0, f.len, 0, h, 0, { nu: Math.max(1, Math.round(f.len / 1.5)), nv: 4, col: rgb(54, 84, 100), line: 0.04, use: 2 }), f.rect('stone', 0, f.len, -1.5, 0, 0, L(FOOT, 1.2, 0))); shops(k, f, 0, f.len, 4.4, ['lobby', 'cafe', 'books', 'market'], 70 + i, { full: 13, door: 11, post: 1.9 }), f.box('metal', 0, f.len, 4.4, 5, -0.05, 0.4, L(WHITE, 2, 0)), skin(f, 0, f.len, 5, h, 0, { ...blue, fh: 5, band: 0.5, nv: 2, use: 2 }, 80 + i); });
    k.roof('metal', HALL, h, 0.8, 0.4, L(rgb(150, 156, 158), 1.5, 0), L(rgb(104, 108, 104), 1.2, 1.2));
    const f = edge(k, HALL, 8); f.box('metal', 0.5, f.len - 0.5, 0.5, 11, 0.1, 0.5, L(WHITE, 1.5, 0)), f.pic('sangam_expo', 1.2, f.len - 1.2, 1.2, 10.3, 0.52, 0.5, 2, 'sign'), edge(k, HALL, 9).letters('sangam_expo', 11, 11.6, 1.3, { col: rgb(206, 208, 206), d: 0.1, t: 0.14, night: 1.1 }); }
  E.letters('sangam_nuri', E.len / 2, H - 3.4, 1.7, { col: rgb(206, 212, 212), side: rgb(50, 80, 96), d: 0.1, t: 0.16, night: 1.2 });
}

const S: V2[] = [[-3130.43, -2424.95], [-3144.29, -2423.44], [-3160.6, -2435.2], [-3176.37, -2447.48], [-3192.73, -2459.15], [-3170.04, -2470.05], [-3142.18, -2448.1], [-3131.97, -2427.99]];
const BACK: V2[] = [[-3127.63, -2451.82], [-3123.11, -2446.45], [-3110.42, -2436.8], [-3114.75, -2427], [-3128.94, -2433.46], [-3142.18, -2448.1], [-3167.26, -2467.85], [-3151.86, -2486.8]];
const BASE: V2[] = [[-3170.04, -2470.05], [-3177.26, -2475.7], [-3095.83, -2519.77], [-3085.18, -2504.05], [-3096.75, -2498.12], [-3084.74, -2476.51], [-3127.56, -2452.73], [-3151.86, -2486.8], [-3167.26, -2467.85]];
export function sail(k: Kit) {
  const teal: Skin = { fh: 4.1, band: 1, pane: 1.5, col: rgb(50, 98, 120), bandCol: rgb(66, 112, 130), mix: 0.22, line: 0.035 }, R = rng(6);
  // ---- the sheet: three flats of a slow curve, its far end running out as a blade that widens with its height
  const W = [edge(k, S, 1), edge(k, S, 2), edge(k, S, 3)], T = [93, 93.8, 94.6];
  W.forEach((f, i) => skin(f, 0, f.len, 26, T[i], 0, teal, i + 1));
  { const f = W[2], far = Math.hypot(f.at(0, 0)[0] - S[4][0], f.at(0, 0)[2] - S[4][1]) < 1, out = (y: number) => 0.4 + 6 * (Math.max(0, y - 20) / 75) ** 2, U = (u: number) => (far ? -u : f.len + u);
    for (let i = 0, y = 26; i < 17; i++, y += 4.035) { const y1 = y + 4.035, a = out(y), b = out(y1), q = (u: number, yy: number, d: number): V3 => f.at(U(u), yy, d), o = far ? 1 : 0, uv: [V2, V2, V2, V2] = [[0, i * 2], [a / 1.5, i * 2], [b / 1.5, i * 2 + 2], [0, i * 2 + 2]], l = L(rgb(44, 100, 118), -0.03, 0.03, -1);
      if (o) k.quad('glass', q(a, y, 0), q(0, y, 0), q(0, y1, 0), q(b, y1, 0), l, [uv[1], uv[0], uv[3], uv[2]]), k.quad('glass', q(0, y, -0.5), q(a, y, -0.5), q(b, y1, -0.5), q(0, y1, -0.5), l, uv), k.quad('metal', q(a, y, -0.5), q(a, y, 0), q(b, y1, 0), q(b, y1, -0.5), L(WHITE)); else k.quad('glass', q(0, y, 0), q(a, y, 0), q(b, y1, 0), q(0, y1, 0), l, uv), k.quad('glass', q(a, y, -0.5), q(0, y, -0.5), q(0, y1, -0.5), q(b, y1, -0.5), l, [uv[1], uv[0], uv[3], uv[2]]), k.quad('metal', q(a, y, 0), q(a, y, -0.5), q(b, y1, -0.5), q(b, y1, 0), L(WHITE)); } }
  // the dark cut that climbs across its head, the white seam by its near corner, the mast
  const line = (u: number): { f: (typeof W)[0]; v: number } => { let r = u; for (const f of W) { if (r <= f.len || f === W[2]) return { f, v: Math.hypot(f.at(0, 0)[0] - S[1 + W.indexOf(f)][0], f.at(0, 0)[2] - S[1 + W.indexOf(f)][1]) < 1 ? r : f.len - r }; r -= f.len; } return { f: W[2], v: 0 }; };
  const on = (u: number, y: number, d: number) => { const { f, v } = line(u); return f.at(v, y, d); };
  for (let i = 0; i < 14; i++) { const a = 17 + i * 3.1, b = a + 3.12, y = (u: number) => 73 + ((u - 17) / 45) * 10; k.bar('metal', on(a, y(a), 0.1), on(b, y(b), 0.1), 0.35 + i * 0.09, 0.5, L(rgb(24, 34, 40))); k.bar('metal', on(a, y(a) + 0.5 + i * 0.05, 0.2), on(b, y(b) + 0.5 + i * 0.05, 0.2), 0.14, 0.4, L(rgb(150, 170, 176))); }
  for (let i = 0; i < 12; i++) { const y = (t: number) => 28 + t * 65, u = (t: number) => 5.2 - 2.4 * t * t; k.bar('metal', on(u(i / 12), y(i / 12), 0.15), on(u((i + 1) / 12), y((i + 1) / 12), 0.15), 0.5, 0.4, L(WHITE)); }
  { const p = on(8, 93, -2); k.bar('metal', p, [p[0] - 2, p[1] + 8.5, p[2]], 0.3, 0.3, L(STEEL)), k.bar('metal', [p[0] + 1.6, p[1], p[2] + 1], [p[0] - 1, p[1] + 6, p[2]], 0.22, 0.22, L(STEEL)); }
  // near end: steps down with the roof; the back of the sheet
  for (const i of [0, 7]) { const f = edge(k, S, i); skin(f, 0, f.len, 26, 84, 0, { ...teal, col: rgb(36, 94, 104) }, 10 + i); }
  { const a = edge(k, S, 0), hi = Math.hypot(a.at(0, 0)[0] - S[1][0], a.at(0, 0)[2] - S[1][1]) < 1; const P = (u: number, y: number) => a.at(hi ? u : a.len - u, y, 0); const t = [P(0, 84), P(a.len, 84), P(0, 93)] as const; hi ? k.tri('glass', t[0], t[1], t[2], L(rgb(40, 96, 110), 0, 0, -1)) : k.tri('glass', t[1], t[0], t[2], L(rgb(40, 96, 110), 0, 0, -1)); }
  for (const i of [4, 5, 6]) { const f = edge(k, S, i); skin(f, 0, f.len, 60, i === 4 ? 94 : 92, 0, { ...teal, col: rgb(52, 92, 104) }, 14 + i); }
  k.cap('conc', [S[1], S[2], S[3], S[4], S[5], S[6], S[7], S[0]], 84, L(rgb(108, 112, 110), 1.2, 1.2)), k.cap('metal', [S[1], S[2], S[3], S[4], S[5], S[6]], 92, L(rgb(112, 122, 124), 1.5, 1.5));
  // ---- the back slab: white bands and blue windows
  BACK.forEach((_, i) => { const f = edge(k, BACK, i); skin(f, 0, f.len, 24, 68, 0, { fh: 4, band: 1.5, pane: 1.5, bars: 0, col: rgb(46, 74, 96), bandCol: rgb(164, 168, 169), out: 0.3, line: 0.04 }, 20 + i); });
  top(k, BACK, 68, 25, { plant: 7, col: rgb(184, 186, 182) });
  // ---- the foot: glass behind level white tubes to the street, shops towards the square
  const P0: V2[] = [[-3127, -2420], [-3146.5, -2418.6], [-3196.5, -2455], [-3176, -2476], [-3166, -2470], [-3130, -2434]];
  P0.forEach((_, i) => { const f = edge(k, P0, i); f.rect('stone', 0, f.len, -1.5, 0.1, 0, L(FOOT, 1.2, 0)); if (i === 3 || i === 4) return void f.rect('metal', 0, f.len, 0, 26, 0, L(rgb(120, 130, 132), 1.5, 3)); f.len > 20 ? shops(k, f, 0, f.len, 6, ['lobby', 'bank', 'cafe', 'lobby', 'office'], 30 + i, { full: 13, door: 12, post: 2 }) : lobby(k, f, 0, f.len, 0.1, 6, 0, 33 + i); sheet(f, 0, f.len, 6, 26, 0, { nu: Math.round(f.len / 1.6), nv: 5, col: rgb(52, 84, 96), line: 0.03, use: 2 }); for (let y = 6.4; y < 26; y += 1.5) f.box('metal', 0, f.len, y, y + 0.16, 0.35, 0.55, L(rgb(128, 140, 144)), true); k.detail(() => { for (const u of every(1, f.len - 1, Math.max(1, Math.round(f.len / 5)))) f.box('metal', u - 0.05, u + 0.05, 6, 26, 0, 0.4, L(rgb(84, 94, 98))); }); });
  k.cap('metal', P0, 26, L(rgb(112, 120, 120), 1.5, 1.5));
  { const f = edge(k, P0, 1); f.letters('sangam_nuri', f.len * 0.72, 19.6, 2.4, { col: rgb(212, 206, 190), side: rgb(90, 92, 88), d: 0.65, t: 0.25, day: 0.1, night: 1.3 }); }
  BASE.forEach((_, i) => { if (i > 5) return; const f = edge(k, BASE, i); if (f.len < 3) return; shops(k, f, 0, f.len, 4.6, ['market', 'cafe', 'bank', 'beauty', 'bakery', 'cafe'], 50 + i, { full: 13, door: 9 }), f.box('metal', 0, f.len, 4.6, 5.4, -0.1, 0.7, L(rgb(168, 170, 168), 2, 0), true), skin(f, 0, f.len, 5.4, 23, 0, { fh: 4.4, band: 1.6, pane: 1.5, col: rgb(54, 82, 98), bandCol: rgb(176, 178, 174), out: 0.25 }, 60 + i);
    k.detail(() => { const t = ['sangam_store', 'sangam_noodle', 'sangam_bank', 'sangam_hair', 'sangam_burger', 'sangam_cafe'], c = [rgb(120, 168, 140), rgb(206, 202, 194), rgb(120, 150, 188), rgb(204, 176, 168), rgb(190, 84, 60), rgb(206, 200, 184)]; if (f.len > 18) for (let j = 0; j * 9 + 7 < f.len - 2; j++) f.letters(t[(j + i) % 6] as never, j * 9 + 5, 4.76, 0.46, { col: c[(j + i) % 6], d: 0.72, t: 0.07, night: 1.1 }); for (let u = 6; u < f.len - 4; u += 12) planter(k, f, u, u + 3.4, 2.6, 3.6, 0, 0.45, L(rgb(140, 138, 132), 1.2, 0), 300 + i * 20 + u); }); });
  top(k, BASE, 23, 26, { plant: 8, col: rgb(176, 178, 174), deck: rgb(96, 112, 92) });
  // ---- the bridge: a faceted tube of glass and pale sheet between the two at 50 m
  { const a: V3 = [-3124, 0, -2429], b: V3 = [-3091, 0, -2397], d = face(k, [a[0], a[2]], [b[0], b[2]]), n = 6, w = 4.2;
    const sec = (i: number): V3[] => { const t = (i / n) * d.len, m = i % 2, lo = 50.5 - (i === 3 ? 2.2 : i === 2 || i === 4 ? 1.2 : 0), hi = 60 + (m ? 3.2 : 0.4) - Math.abs(i - 3) * 0.3; return [d.at(t, lo, w / 2), d.at(t, lo + 1.3, w / 2 + 0.9), d.at(t, hi - 2, w / 2 + (m ? 1 : 0.3)), d.at(t, hi, 0), d.at(t, hi - 2, -w / 2 - (m ? 1 : 0.3)), d.at(t, lo + 1.3, -w / 2 - 0.9), d.at(t, lo, -w / 2)]; };
    for (let i = 0; i < n; i++) { const A = sec(i), B = sec(i + 1); for (let j = 0; j < 7; j++) { const j1 = (j + 1) % 7, g = j === 1 || j === 4, gl = L(rgb(62, 92, 102), -0.02, 0.02, -1), sh = L(rgb(j === 6 ? 62 : 146, j === 6 ? 66 : 150, j === 6 ? 68 : 150), 1.4, 1.4);
      for (const [p, q, r, s] of [[A[j], B[j], B[j1], i % 2]] as [V3, V3, V3, number][]) { void s; const l1 = g || (j === 2 || j === 3) && (i + j) % 2 ? gl : sh, l2 = g || (j === 2 || j === 3) && (i + j) % 2 === 0 ? gl : sh, m1 = l1 === gl ? 'glass' : 'metal', m2 = l2 === gl ? 'glass' : 'metal'; k.tri(m1, p, q, r, l1), k.tri(m2, p, r, A[j1], l2); } } }
    k.detail(() => { for (let i = 0; i < n; i++) { const A = sec(i), B = sec(i + 1); for (const j of [1, 2, 3, 4, 5]) k.bar('metal', A[j], B[j], 0.22, 0.22, L(STEEL)); for (let j = 0; j < 6; j++) k.bar('metal', A[j], A[j + 1], 0.18, 0.18, L(STEEL)); } }); }
  void R;
}
