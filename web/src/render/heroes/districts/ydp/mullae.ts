// 영등포·문래·당산·대림: 문래동's ironworks street along 도림로: the bending works with painted shutters, the red-brick rows of
// steel dealers at the crossing, the brick bank and the corner shop before it (docs/districts/ydp.md).
import { Face, inset, rgb, rng, shade, type Hole, type Kit, type Look, type RGB, type V2 } from '../../kit';
import type { NameId } from '../../letters';
import { fitOut } from '../../trades';
import { bicycle, boardLamp, BRIGHT, cables, camera, condenser, cone, doors, drain, gas, IRON, meters, roll, RUST, shut, steel, workshop, ZINC, type Work } from './fittings';
import { blade, DARK, G, L, lightbox, PALE, ROOF, STEEL, type V3 } from './parts';

const N = (id: string) => id as NameId;

/** A workshop open to the street (fittings.ts), by default whatever its number says. */
const WORK: Work[] = ['lathe', 'press', 'stock', 'weld', 'parts'];
const works = (k: Kit, f: Face, u0: number, u1: number, y1: number, d: number, seed: number, deep = 6, kind: Work = WORK[seed % 5]) => workshop(k, f, u0, u1, 0.06, y1, d, deep, kind, seed);
const shutter = (f: Face, u0: number, u1: number, y0: number, y1: number, d: number, col: RGB, pic?: string) => shut(f, u0, u1, y0, y1, d, col, Math.round(u0 * 31 + y1 * 7), { pic, full: 0.06 });
/** Sheet metal in upright folds. */
function corrugated(k: Kit, f: Face, u0: number, u1: number, y0: number, y1: number, d: number, col: RGB) {
  f.rect('metal', u0, u1, y0, y1, d, L(col, 0.9, 0));
  const R = rng(Math.round(u1 * 100));
  k.detail(() => { for (let u = u0 + 0.08; u < u1 - 0.05; u += 0.2) f.box('metal', u, u + 0.09, y0, y1, d, d + 0.035, L(shade(col, 0.86 + R() * 0.2))); });
  f.box('metal', u0, u1, y1, y1 + 0.06, d - 0.15, d + 0.06, L(shade(col, 0.8)));
}
/** A sliding window of n sashes in a frame. */
function slider(k: Kit, f: Face, m: 'brick' | 'conc' | 'stone', h: Hole, n: number, side: Look, frame: RGB, o: { deep?: number; film?: RGB; use?: number; cool?: boolean } = {}) {
  const q = o.deep ?? 0.16, fr = L(frame);
  f.reveal(m, h, q, side);
  f.glass(h.u0, h.u1, h.y0, h.y1, -q, { nu: n, nv: 1, col: o.film ?? rgb(84, 98, 102), line: 0.05, dark: frame[0] < 0.2, use: o.use ?? 0 });
  k.detail(() => f.frame(h, -q, 0.07, 0.08, fr, { u: Array.from({ length: n - 1 }, (_, i) => h.u0 + ((i + 1) * (h.u1 - h.u0)) / n), y: h.y1 - h.y0 > 1.45 ? [h.y0 + (h.y1 - h.y0) * 0.7] : [] }));
  f.box('stone', h.u0 - 0.06, h.u1 + 0.06, h.y0 - 0.08, h.y0, -0.05, 0.06, L(rgb(168, 160, 148)));
  if (o.cool) k.detail(() => (condenser(f, h.u1 - 0.5, h.y0 - 0.78, 0.02), f.box('metal', h.u1 - 1, h.u1, h.y0 - 0.84, h.y0 - 0.78, 0, 0.5, L(IRON), true)));
}
/** An awning of canvas or tin on two arms. */
function awning(k: Kit, f: Face, u0: number, u1: number, y: number, out: number, drop: number, col: RGB) {
  const P = (u: number, h: number, d: number) => f.at(u, h, d), l = L(col), e = L(shade(col, 0.6));
  k.quad('metal', P(u0, y - drop, out), P(u1, y - drop, out), P(u1, y, 0.02), P(u0, y, 0.02), l), k.quad('metal', P(u1, y - drop - 0.04, out), P(u0, y - drop - 0.04, out), P(u0, y - 0.04, 0.02), P(u1, y - 0.04, 0.02), e);
  f.box('metal', u0, u1, y - drop - 0.2, y - drop, out - 0.03, out, e, true);
  k.detail(() => { for (const u of [u0 + 0.1, u1 - 0.1]) f.wire('metal', [[u, y - 0.7, 0], [u, y - drop - 0.05, out - 0.05]], 0.04, L(IRON)); });
}
/** The other sides of a row: plain wall, a few small windows and drains (not photographed). */
function rear(k: Kit, f: Face, m: 'brick' | 'conc', H: number, l: Look, seed: number, floors = [4.9, 7.4]) {
  const R = rng(seed), hs: Hole[] = [];
  for (const y of floors) for (let u = 1.6; u + 1.5 < f.len; u += 3.4 + R()) if (R() < 0.75) hs.push({ u0: u, u1: u + 1.3, y0: y, y1: y + 1.1 });
  f.wall(m, 0, f.len, 0, H, hs, l);
  for (const h of hs) slider(k, f, m, h, 2, l, rgb(168, 168, 162), { cool: R() < 0.25, use: 0 }), R() < 0.3 && k.detail(() => { for (let q = 0; q < 8; q++) f.box('metal', h.u0 + 0.05 + q * 0.167, h.u0 + 0.07 + q * 0.167, h.y0, h.y1, 0.01, 0.03, L(rgb(120, 122, 118))); });
  for (let u = 0.8; u < f.len; u += 9) drain(f, u, 0, H - 0.2, 0, rgb(134, 134, 126));
  cables(f, 0.4, f.len - 0.4, 3.9, 0, 3, seed), meters(f, f.len * 0.55, 1.4, 2), gas(f, f.len * 0.72, 0.9, 7), condenser(f, f.len * 0.3, 0.12), condenser(f, f.len * 0.3 + 1.1, 0.12);
  k.detail(() => { const u = f.len * 0.42; f.box('metal', u, u + 0.95, 0.06, 2.1, -0.02, 0.05, L(rgb(84, 94, 96), 0.48, 0)), f.box('metal', u + 0.78, u + 0.83, 0.95, 1.1, 0.05, 0.12, L(BRIGHT)), f.box('conc', u - 0.15, u + 1.1, 0, 0.12, 0, 0.5, L(rgb(118, 114, 106))), f.box('metal', u - 0.1, u + 1.05, 2.3, 2.36, 0, 0.7, L(rgb(110, 116, 116)), true); f.box('conc', 0, f.len, 0, 0.28, 0, 0.03, L(rgb(116, 112, 104), 1.2, 0)); });
}

/** A one-storey bending works open to the pavement: navy boards over four painted shutters, tin above them. */
export function bendingWorks(k: Kit) {
  const A: V2 = [-2616, 4788.95], B: V2 = [-2604.4, 4796.4], C: V2 = [-2600.95, 4792.6], D: V2 = [-2609.85, 4782.7];
  const f = new Face(k, A, B), e = new Face(k, B, C), W = f.len, H = 5.2, g = L(rgb(146, 151, 154)), navy = rgb(38, 42, 66), tin = rgb(158, 160, 148), bay = W / 4, grey = rgb(132, 134, 134);
  for (let i = 0; i <= 4; i++) { const a = Math.max(0, i * bay - 0.12), b = Math.min(W, i * bay + 0.12); f.box('metal', a, b, 0, 2.9, -0.3, 0.02, g, true), f.box('metal', a - 0.03, b + 0.03, 0, 0.16, -0.3, 0.05, L(rgb(110, 112, 112)), true); }
  f.box('metal', 0, W, 2.5, 2.9, -0.3, 0, g, true), f.box('conc', 0, W, 0, 0.06, -0.4, 0.14, L(rgb(118, 114, 108), 1.2, 0));
  const U = (i: number): V2 => [i * bay + 0.12, (i + 1) * bay - 0.12];
  shutter(f, ...U(0), 0.06, 2.5, -0.2, grey, 'ydp_g1'), shutter(f, ...U(1), 0.06, 2.5, -0.2, grey, 'ydp_g2'), shutter(f, ...U(2), 2.15, 2.5, -0.2, grey, 'ydp_g3'), shutter(f, ...U(3), 1.55, 2.5, -0.2, grey, 'ydp_g4');
  workshop(k, f, ...U(2), 0.06, 2.5, -0.32, 5.6, 'stock', 62);
  // the corner is one room, open on both sides: a press brake at its back, a table of rollers, a low panel and a rail to the street
  workshop(k, e, 0.2, e.len - 0.2, 0.06, 2.55, -0.3, 3.35, 'press', 66);
  { const [a, b] = U(3); f.box('metal', a, b, 0.06, 0.4, -0.2, -0.14, L(rgb(148, 152, 152), 0.8, 0), true), f.box('metal', a, a + 0.5, 0.4, 1.55, -0.2, -0.14, L(rgb(148, 152, 152)), true); for (const y of [0.72, 1.02]) f.box('metal', a + 0.5, b, y, y + 0.05, -0.2, -0.15, g, true); k.detail(() => { for (let i = 0; i < 12; i++) roll(k, 'metal', f.at(a + 0.6 + (i % 3) * 0.1, 0.78 + Math.floor(i / 3) * 0.05, -0.35 - (i % 4) * 0.06), f.at(b - 0.1 - (i % 2) * 0.2, 0.78 + Math.floor(i / 3) * 0.05, -0.35 - (i % 4) * 0.06), 0.022, L([RUST, ZINC, IRON][i % 3]), 7); }); }
  // the two boards, lit by lamps on arms
  for (const [u0, u1] of [[0.08, 5.7], [5.78, W - 0.16]]) { f.box('metal', u0, u1, 2.92, 3.8, -0.1, 0.12, L(navy), true), f.box('metal', u0, u1, 3.8, 3.84, -0.1, 0.14, L(STEEL)), f.box('metal', u0, u1, 2.88, 2.92, -0.1, 0.14, L(STEEL)), f.box('metal', u1 - 0.1, u1, 2.92, 3.8, 0.12, 0.135, L(rgb(190, 192, 190))); for (let u = u0 + 1.1; u < u1; u += 2.3) boardLamp(f, u, 3.86, 0.05, 0.6); }
  f.letters(N('ydp_bend_do'), 2.9, 3.34, 0.32, { col: PALE, d: 0.12, t: 0.02, day: 0.05, night: 0.16, fit: 5 });
  f.letters(N('ydp_bend_tag'), 2.9, 3.03, 0.15, { col: rgb(186, 190, 206), d: 0.12, t: 0.01, day: 0.05, night: 0.14, track: 0.04 });
  f.letters(N('ydp_bend_a'), 7.95, 3.18, 0.5, { col: PALE, d: 0.12, t: 0.02, day: 0.05, night: 0.16, track: 0.9 }), f.letters(N('ydp_bend_b'), 11.5, 3.18, 0.5, { col: rgb(168, 78, 84), side: PALE, d: 0.12, t: 0.02, day: 0.05, night: 0.16, track: 0.9 });
  f.letters(N('ydp_bend_tag'), 9.7, 2.97, 0.12, { col: PALE, d: 0.12, t: 0.01, day: 0.05, night: 0.14, track: 0.04 });
  corrugated(k, f, 0, W, 3.84, H, -0.06, tin);
  // drain pipes down the posts to above the boards, a hood on each; the black pole at the corner, a camera and a lamp by it
  k.detail(() => { for (const u of [bay + 0.02, bay * 2, bay * 3 - 0.1]) { const p = f.xz(u, 0.26), c = L(rgb(164, 166, 162)); k.tube('metal', p[0], p[1], 0.06, 0.1, 4.25, c, 12), k.tube('metal', p[0], p[1], 0.1, 4.25, 4.36, c, 12), k.tube('metal', p[0], p[1], 0.075, 4.36, 4.46, L(rgb(140, 142, 138)), 12); for (const y of [0.9, 2.3]) f.box('metal', u - 0.09, u + 0.09, y, y + 0.05, 0, 0.33, L(rgb(120, 122, 118))); } f.box('metal', W - 0.13, W + 0.02, 2.5, 4.4, 0.02, 0.18, L(DARK)); });
  camera(f, W - 0.05, 2.75, 0.14), cables(f, 0.2, W - 0.3, 2.62, 0.0, 3, 5), meters(f, 3 * bay - 0.5, 1.35, 1, 0.02);
  // ---- the short end: a white board with a blue field round at its left, over the whole opening
  e.box('metal', 0, e.len, 2.55, 3.75, -0.2, 0.16, L(rgb(178, 180, 178), 1.25, 0), true), e.box('metal', 0, e.len, 3.75, 3.79, -0.2, 0.19, L(rgb(190, 192, 192)), true);
  { const r = 0.3, x = 0.85, o: V2[] = [[e.len, 2.86], [e.len, 3.56], ...Array.from({ length: 7 }, (_, i) => [x + r - Math.sin((i / 6) * 1.5708) * r, 3.56 - r + Math.cos((i / 6) * 1.5708) * r] as V2), [x, 2.86]]; e.plate('face', o, 0.16, 0.2, G(rgb(66, 110, 138), 0.02, 0.14), L(rgb(44, 82, 106))), e.box('metal', x - 0.12, e.len, 2.82, 2.86, 0.16, 0.26, L(rgb(190, 192, 192)), true); }
  e.letters(N('ydp_bend'), 3.55, 3.05, 0.34, { col: PALE, d: 0.2, t: 0.07, day: 0.05, night: 0.3, fit: 2.1 }), e.box('metal', 1.35, 2.35, 3.04, 3.34, 0.2, 0.23, L(rgb(176, 180, 182))), e.letters(N('ydp_bend_tag'), 1.85, 3.15, 0.09, { col: rgb(60, 66, 72), d: 0.23, t: 0.005, day: 0.05, night: 0.1, fit: 0.9 });
  k.detail(() => { e.box('metal', 0.18, 0.5, 2.68, 2.98, 0.16, 0.2, L(rgb(196, 198, 196))), e.wire('metal', [[0.34, 2.9, 0.2], [0.34, 3.0, 0.34]], 0.03, L(IRON)), e.box('metal', 0.26, 0.42, 2.98, 3.1, 0.24, 0.42, L(DARK), true); });
  corrugated(k, e, 0, e.len, 3.79, H, -0.02, rgb(140, 148, 152));
  for (const u of [0, e.len - 0.2]) e.box('metal', u, u + 0.2, 0, 2.55, -0.3, 0.02, g, true);
  // ---- steel on the pavement: a sheaf of great hoops, lengths leaning by the open bay, a frame of rails with its rollers at the end
  k.detail(() => {
    for (let j = 0; j < 7; j++) { const c: V2 = [bay * 1.52 + j * 0.05, 1.12 - j * 0.01], r = 1.1 - (j % 3) * 0.015, l = L(shade(j % 3 ? rgb(70, 72, 76) : IRON, 0.8 + (j % 2) * 0.25)), P = (i: number): [number, number, number] => [c[0] + Math.cos(i * 0.2094) * r, Math.max(0.03, c[1] + Math.sin(i * 0.2094) * r), 0.62 - 0.2 * (Math.sin(i * 0.2094) + 1) + j * 0.055]; for (let i = 0; i < 30; i++) k.bar('metal', f.at(...P(i)), f.at(...P(i + 1)), 0.05, 0.05, l); }
    for (const [c, r, y] of [[1.9, 1.3, 1.8]] as V3[]) f.wire('metal', Array.from({ length: 19 }, (_, i) => [c - Math.cos((Math.PI * i) / 18) * r, 0.03 + Math.sin((Math.PI * i) / 18) * y, 0.5 - 0.38 * Math.sin((Math.PI * i) / 18)] as V3), 0.05, L(rgb(140, 128, 84)));
    for (const u of [0.45, 1.5, 2.55]) { for (const d of [0.12, 0.72]) e.box('metal', u, u + 0.06, 0, 0.82, d, d + 0.06, g, true); e.box('metal', u, u + 0.06, 0.76, 0.82, 0.12, 0.78, g, true); } for (const y of [0.3, 0.82]) for (const d of [0.12, 0.72]) e.box('metal', 0.45, 2.61, y, y + 0.05, d, d + 0.06, g, true);
    for (let i = 0; i < 6; i++) roll(k, 'metal', e.at(0.7 + i * 0.34, 0.9, 0.16), e.at(0.7 + i * 0.34, 0.9, 0.74), 0.035, L(BRIGHT), 8);
    for (let i = 0; i < 9; i++) roll(k, 'metal', e.at(0.3 + (i % 3) * 0.1, 0.36 + Math.floor(i / 3) * 0.05, 0.22 + (i % 3) * 0.15), e.at(2.6 + (i % 2) * 0.2, 0.36 + Math.floor(i / 3) * 0.05, 0.22 + (i % 3) * 0.15), 0.022, L([RUST, ZINC, IRON][i % 3]), 7);
    e.box('metal', 3.1, 4.5, 0.12, 0.78, 0.1, 0.85, L(rgb(58, 82, 72), 0.7, 0), true), e.box('metal', 3.05, 4.55, 0.78, 0.84, 0.05, 0.9, L(rgb(50, 72, 64)), true); for (const u of [3.2, 4.2]) e.box('metal', u, u + 0.16, 0, 0.12, 0.2, 0.75, L(DARK)); for (let i = 0; i < 10; i++) e.box('metal', 3.15 + (i % 5) * 0.27, 3.38 + (i % 5) * 0.27, 0.84, 0.95 + (i % 3) * 0.08, 0.14 + Math.floor(i / 5) * 0.36, 0.42 + Math.floor(i / 5) * 0.36, L(shade([RUST, IRON, ZINC][i % 3], 0.8)));
  });
  steel(f, bay * 2 + 0.1, bay * 2 + 1.1, 0.02, 21, { lean: 13, high: 2.5 }), steel(f, 0.3, 2.9, 0.02, 23, { lean: 4, high: 2.3 }), cone(k, ...e.xz(4.8, 0.35));
  // ---- the back of tin, an old unit and pipes on it, the roof of ribbed sheet with two turning vents and strips of light
  for (const [i, q] of [new Face(k, C, D), new Face(k, D, A)].entries()) { corrugated(k, q, 0, q.len, 0.3, H - 0.3, 0, rgb(138, 142, 138)), q.box('conc', 0, q.len, 0, 0.3, -0.1, 0.06, L(rgb(122, 118, 110), 1.2, 0)); drain(q, 0.6, 0, H - 0.4, 0.03, rgb(146, 146, 140)), condenser(q, 3 + i, 0.15, 0.04), cables(q, 0.4, q.len - 0.4, 3.4, 0.03, 2, 40 + i), i ? gas(q, 6, 0.9, 3, 0.04) : meters(q, 6.2, 1.4, 2, 0.04); k.detail(() => { q.box('metal', 1.3, 2.3, 0.3, 2.3, 0.03, 0.09, L(rgb(92, 104, 108), 0.5, 0)), q.box('metal', 2.1, 2.18, 1.2, 1.3, 0.09, 0.14, L(BRIGHT)); }); }
  k.roof('metal', [A, B, C, D], H, 0.5, 0.1, L(rgb(120, 122, 116)), L(rgb(120, 126, 126), 0.3, 0));
  k.detail(() => {
    for (let u = 0.6; u < W - 1; u += 0.6) { const q = f.at(u, H - 0.47, -0.2), z = Math.min(5, 2 + u * 0.6), p = f.at(u, H - 0.47, -z); k.bar('metal', q, p, 0.07, 0.05, L(rgb(142, 148, 148))); }
    for (const [u, d] of [[5, -2], [9, -3]]) { const p = f.xz(u, d); k.tube('metal', p[0], p[1], 0.2, H - 0.5, H + 0.05, L(STEEL), 12); for (let i = 0; i < 10; i++) { const a = i * 0.6283; k.bar('metal', [p[0] + Math.cos(a) * 0.16, H + 0.05, p[1] + Math.sin(a) * 0.16], [p[0] + Math.cos(a + 0.5) * 0.3, H + 0.28, p[1] + Math.sin(a + 0.5) * 0.3], 0.1, 0.02, L(STEEL)), k.bar('metal', [p[0] + Math.cos(a + 0.5) * 0.3, H + 0.28, p[1] + Math.sin(a + 0.5) * 0.3], [p[0] + Math.cos(a + 1) * 0.08, H + 0.48, p[1] + Math.sin(a + 1) * 0.08], 0.1, 0.02, L(STEEL)); } }
    for (const u of [3.2, 7.2]) f.box('glass', u, u + 1, H - 0.49, H - 0.43, -3.2, -0.6, { col: rgb(120, 132, 128), aux: [0.02, 0.02, -1] });
  });
  f.wash(0.1, W - 0.2, 3.84, 2.9, 0.13, rgb(40, 38, 32)), e.wash(0.1, e.len, 3.7, 2.6, 0.165, rgb(30, 29, 26));
}

/** One bay of the curved row, from pier to pier. */
interface Bay { n: number; sign?: string; back?: RGB; ink?: RGB; film?: RGB; word?: string; shop: 'open' | 'shut' | 'glass'; top?: string }
/** The curved row at the crossing: three low storeys of dark red brick, a pale pier between every two shops, ribbon windows. */
export function brickCurve(k: Kit) {
  const line: V2[] = [[-2525.65, 4827.4], [-2520.55, 4827.5], [-2516.75, 4825.95], [-2513.15, 4824.9], [-2506.65, 4823.5], [-2502.65, 4823.25], [-2499.25, 4823.35], [-2495.75, 4823.7], [-2493.15, 4824.2], [-2490.3, 4824.9], [-2484.95, 4826.4], [-2482.5, 4827.45], [-2478.7, 4829.25], [-2471.2, 4828.9]];
  const seg = line.slice(1).map((p, i) => Math.hypot(p[0] - line[i][0], p[1] - line[i][1])), all = seg.reduce((a, b) => a + b, 0);
  const at = (s: number): V2 => { let i = 0; while (i < seg.length - 1 && s > seg[i]) s -= seg[i++]; const t = Math.min(1, s / seg[i]), a = line[i], b = line[i + 1]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; };
  const H = 10.1, col = rgb(104, 62, 56), BR = L(col, 0.19, 0.067, 0.5), IN = L(shade(col, 0.6), 0.19, 0.067, 0.5), pier = L(rgb(158, 154, 145), 0, 1.5);
  const green = rgb(74, 104, 94), dark = rgb(64, 78, 84);
  const bays: Bay[] = [
    { n: 4, film: green, sign: 'ydp_s1', back: rgb(188, 128, 50), ink: rgb(48, 34, 24), shop: 'shut' },
    { n: 2, sign: 'ydp_s2', back: rgb(200, 192, 176), ink: rgb(70, 54, 40), shop: 'shut' },
    { n: 4, sign: 'ydp_s3', back: rgb(204, 206, 206), ink: rgb(44, 72, 140), top: 'ydp_s8', word: 'ydp_s6', shop: 'glass' },
    { n: 5, film: dark, sign: 'ydp_s4', back: rgb(66, 116, 160), ink: PALE, top: 'ydp_s9', shop: 'open' },
    { n: 5, film: dark, sign: 'ydp_s7', back: rgb(52, 56, 62), ink: PALE, shop: 'open' },
    { n: 5, film: green, sign: 'ydp_s6', back: rgb(168, 150, 124), ink: rgb(250, 246, 236), shop: 'open' },
    { n: 5, film: green, sign: 'ydp_s5', back: rgb(140, 118, 96), ink: rgb(240, 232, 214), word: 'ydp_s10', top: 'ydp_s10', shop: 'open' },
    { n: 5, film: dark, sign: 'ydp_s11', back: rgb(38, 40, 44), ink: PALE, shop: 'glass' },
    { n: 5, sign: 'ydp_s12', back: rgb(62, 104, 142), ink: PALE, shop: 'shut' },
    { n: 5, sign: 'ydp_s8', back: rgb(46, 48, 52), ink: rgb(214, 188, 120), shop: 'glass' },
  ];
  const w0 = 4.1, w1 = 2.5, w = (all - w0 - w1) / (bays.length - 2), cut = bays.map((_, i) => (i === 0 ? 0 : i === 1 ? w0 : w0 + w1 + (i - 2) * w)).concat(all), P = cut.map(at);
  bays.forEach((b, i) => {
    const f = new Face(k, P[i], P[i + 1]), W = f.len, m = 0.42, seed = 300 + i * 17, hs: Hole[] = [{ u0: m, u1: W - m, y0: 4.65, y1: 6.15 }, { u0: m, u1: W - m, y0: 7.2, y1: 8.7 }];
    f.wall('brick', 0, W, 3.35, H, hs, BR);
    hs.forEach((h) => slider(k, f, 'brick', h, b.n, IN, b.film === green ? rgb(150, 168, 156) : rgb(196, 194, 188), { film: b.film, deep: 0.2 }));
    // a course of soldier bricks over each window
    k.detail(() => { for (const h of hs) f.box('brick', h.u0 - 0.1, h.u1 + 0.1, h.y1, h.y1 + 0.2, -0.05, 0.03, L(shade(col, 0.8), 0.1, 0)); });
    if (b.word) f.letters(N(b.word), W / 2, 5.2, 0.42, { col: rgb(206, 214, 208), d: -0.1, t: 0.02, day: 0.06, night: 0.1, track: 0.25 });
    if (b.top) f.letters(N(b.top), W / 2, 9.1, 0.46, { col: rgb(186, 178, 164), d: 0.03, t: 0.05, day: 0.03, night: 0.12, track: 0.15 });
    else if (i > 2 && i % 2) f.letters(N(b.sign!), W / 2, 6.45, 0.34, { col: rgb(190, 184, 174), d: 0.03, t: 0.05, day: 0.03, night: 0.12, track: 0.2 });
    // the shop's board and its front
    lightbox(f, 0.3, W - 0.3, 3.42, 4.3, 0, 0.24, b.back!, { day: 0.03, night: b.back![0] > 0.35 ? 0.34 : 0.2 });
    f.letters(N(b.sign!), W / 2, 3.66, 0.42, { col: b.ink!, d: 0.24, t: 0.02, day: 0.05, night: 0.8, ...(W < 3 ? { fit: 1.7 } : {}) });
    f.box('brick', 0, 0.32, 0, 3.35, -0.5, 0, BR), f.box('brick', W - 0.32, W, 0, 3.35, -0.5, 0, BR);
    const a = 0.32, z = W - 0.32;
    if (b.shop === 'shut') {
      const n = Math.max(1, Math.round((z - a) / 2.8)), q = (z - a) / n;
      for (let j = 0; j < n; j++) shutter(f, a + j * q, a + (j + 1) * q, 0.05, 3.1, -0.25, j % 2 ? rgb(142, 146, 146) : rgb(156, 154, 146));
      f.rect('metal', a, z, 3.1, 3.35, -0.25, L(IRON));
    } else if (b.shop === 'open') {
      shutter(f, a, z, 2.75, 3.1, -0.25, rgb(140, 142, 142)), f.rect('metal', a, z, 3.1, 3.35, -0.25, L(IRON)), works(k, f, a, z, 3.1, -0.4, seed, 7);
      if (i % 2) awning(k, f, a, z, 3.4, 1.5, 0.55, rgb(86, 104, 98));
    } else {
      // glazed office: a door in the middle, papers on the panes
      f.box('stone', a, z, 0, 0.5, -0.4, -0.2, L(rgb(120, 116, 110), 0.6, 0)), f.rect('metal', a, z, 3.05, 3.35, -0.25, L(IRON));
      const d0 = W / 2 - 0.9, h: Hole = { u0: a, u1: z, y0: 0.5, y1: 3.05 };
      works(k, f, a, z, 3.05, -0.45, seed, 5), f.pane(a, z, 0.5, 3.05, -0.3, 0.3, 1.2);
      f.frame(h, -0.32, 0.08, 0.1, L(rgb(170, 172, 172)), { u: [a + (z - a) * 0.22, d0, d0 + 0.9, d0 + 1.8, a + (z - a) * 0.8], y: [2.35] });
      f.box('metal', d0, d0 + 1.8, 0.02, 0.5, -0.35, -0.19, L(rgb(170, 172, 172)));
    }
    k.detail(() => { if (i % 3 === 0) f.box('metal', W - 1.6, W - 0.7, 0.1, 0.72, 0.1, 0.5, L(rgb(198, 196, 188)), true); });
  });
  // the piers between them, wider than deep, with a drain on each
  for (let i = 1; i < P.length - 1; i++) {
    const f = new Face(k, P[i - 1], P[i + 1] ?? P[i]), dx = P[i][0] - f.a[0], dz = P[i][1] - f.a[1], u = dx * f.t[0] + dz * f.t[1], d = dx * f.n[0] + dz * f.n[1];
    f.box('conc', u - 0.19, u + 0.19, 0, H + 0.12, d - 0.2, d + 0.36, pier);
    k.detail(() => { const p = f.xz(u + 0.36, d + 0.12); k.tube('metal', p[0], p[1], 0.055, 0.1, H - 0.2, L(rgb(164, 160, 152)), 6); });
  }
  const E: V2 = [-2475.15, 4808.85], F: V2 = [-2525.3, 4808.4], ring = [...line, E, F], l: Look = L(rgb(178, 172, 160));
  rear(k, new Face(k, line[line.length - 1], E), 'brick', H, BR, 9), rear(k, new Face(k, E, F), 'conc', H, l, 10), rear(k, new Face(k, F, line[0]), 'conc', H, l, 11);
  k.roof('brick', ring, H, 0.6, 0.25, BR, ROOF);
  for (const f of ring.map((p, i) => new Face(k, p, ring[(i + 1) % ring.length]))) f.box('conc', 0, f.len, H, H + 0.12, -0.3, 0.06, L(rgb(150, 144, 134)));
  // a white stair head with a wide flat lid, tanks
  for (const [x, z, a] of [[-2501, 4813.5, 3.4], [-2482, 4815, 2.6], [-2517, 4814, 2.4]] as V3[]) {
    k.box('conc', x, H - 0.6, z, a, 2.8, 2.4, 0, L(rgb(204, 202, 196))), k.box('conc', x, H + 2.2, z, a + 0.6, 0.25, 3, 0, L(rgb(186, 184, 178)), true);
    k.detail(() => (k.tube('metal', x + a + 1.6, z, 0.9, H - 0.6, H + 1.4, L(rgb(170, 150, 90)), 12), k.box('metal', x - a - 1.8, H - 0.5, z, 0.5, 1.2, 0.4, 0, L(rgb(196, 196, 190)))));
  }
}

/** The brick block next to it: two rows of white windows, one shop shut and to let. */
export function brickBlock(k: Kit) {
  const A: V2 = [-2542.4, 4830.1], B: V2 = [-2527.9, 4830.7], C: V2 = [-2527.1, 4811.9], D: V2 = [-2541.65, 4811.35], H = 9.8;
  const f = new Face(k, A, B), W = f.len, col = rgb(98, 56, 46), BR = L(col, 0.19, 0.067, 0.5), IN = L(shade(col, 0.62), 0.19, 0.067, 0.5), white = rgb(188, 188, 182);
  const us = [0.7, 2.52, 4.2, 6, 7.75, 9.5, 11.25, 12.85].map((u, i): V2 => [u, u + (i === 7 ? 1.15 : 1.26)]), hs: Hole[] = us.flatMap(([u0, u1]) => [{ u0, u1, y0: 4.7, y1: 5.95 }, { u0, u1, y0: 7.15, y1: 8.5 }]);
  f.wall('brick', 0, W, 3.45, H - 0.14, hs, BR), f.box('stone', -0.04, W + 0.04, H - 0.14, H, -0.3, 0.07, L(rgb(128, 120, 110), 1.2, 0));
  // every window with a head of upright bricks, two sashes of green film (one or two pushed open), a pale sill with its runs of rain
  hs.forEach((h, i) => {
    slider(k, f, 'brick', h, 2, IN, white, { film: [rgb(64, 82, 76), rgb(58, 70, 68), rgb(76, 92, 84)][i % 3] });
    k.detail(() => {
      const m = (h.u0 + h.u1) / 2;
      f.box('brick', h.u0 - 0.06, h.u1 + 0.06, h.y1, h.y1 + 0.19, -0.02, 0.016, L(shade(col, 0.82), 0.067, 0.19)), f.box('metal', m - 0.06, m - 0.035, h.y0 + 0.5, h.y0 + 0.66, -0.08, -0.05, L(IRON));
      if (i % 5 === 2) f.box('metal', h.u0 + 0.06, h.u1 - 0.06, h.y0 + 0.02, h.y1 - 0.06, -0.06, -0.05, L(rgb(108, 116, 114), 0, 0, 1));
      for (const u of [h.u0 - 0.03, h.u1 - 0.08]) f.rect('conc', u, u + 0.1, h.y0 - 0.1 - 0.3 - (i % 3) * 0.16, h.y0 - 0.08, 0.005, L(shade(col, 0.62)));
    });
  });
  k.detail(() => { for (const y of [4.3, 6.75, 9.3]) f.box('brick', 0, W, y, y + 0.075, 0, 0.022, L(shade(col, 0.82), 0.19, 0)); for (let i = 0; i < 26; i++) f.box('metal', 5.2 + i * 0.16, 5.215 + i * 0.16, H, H + 0.22, -0.12, -0.105, L(rgb(150, 142, 128))); });
  // ---- three fronts between dark stone piers
  const st = L(rgb(70, 68, 68), 0.6, 0.6), parts: V2[] = [[0.5, 5.35], [6.15, 9.4], [10.1, 14]];
  for (const [u0, u1] of [[0, 0.5], [5.35, 6.15], [9.4, 10.1], [14, W]]) f.box('stone', u0, u1, 0, 3.45, -0.5, 0.04, st), f.box('stone', u0, u1, 0, 0.18, -0.5, 0.08, L(rgb(54, 52, 52), 0.6, 0));
  // shut and to let: two shutters, a banner tied over them, letters through the slot
  const [s0, s1] = parts[0], sm = (s0 + s1) / 2;
  shutter(f, s0, sm, 0.05, 3.2, -0.2, rgb(118, 117, 112)), shutter(f, sm, s1, 0.05, 3.2, -0.2, rgb(122, 120, 114)), f.rect('metal', s0, s1, 3.2, 3.45, -0.2, L(IRON, 0.9, 0)), awning(k, f, s0 - 0.1, s1 + 0.1, 3.5, 0.7, 0.22, rgb(104, 106, 102));
  lightbox(f, 0.5, 5.3, 3.56, 4.24, 0, 0.2, rgb(84, 116, 136), { day: 0.02, night: 0.22 }), f.frame({ u0: 0.5, u1: 5.3, y0: 3.56, y1: 4.24 }, 0.2, 0.07, 0.04, L(rgb(184, 186, 184)));
  f.plate('metal', Array.from({ length: 16 }, (_, i) => [1.25 + Math.cos(i * 0.3927) * 0.19, 3.9 + Math.sin(i * 0.3927) * 0.19] as V2), 0.2, 0.25, L(PALE)), f.letters(N('ydp_s13'), 3.05, 3.73, 0.33, { col: rgb(196, 200, 198), side: rgb(54, 78, 102), d: 0.21, t: 0.06, day: 0.05, night: 0.5, track: 0.05 });
  k.detail(() => { f.box('metal', 1.86, 4.04, 1.32, 2.38, -0.09, -0.08, L(rgb(170, 148, 56))), f.pic('ydp_let', 1.9, 4, 1.35, 2.35, -0.075, 0, 0, 'sign'); for (const [u, y, a, b] of [[1.86, 2.38, 1.4, 2.7], [4.04, 2.38, 4.5, 2.75], [1.86, 1.32, 1.4, 1.1], [4.04, 1.32, 4.5, 1.05]]) f.wire('metal', [[u, y, -0.08], [a, b, -0.1]], 0.012, L(PALE)); for (let i = 0; i < 4; i++) f.box('conc', 2.2 + i * 0.5, 2.42 + i * 0.5, 0.05, 0.06, -0.08 + (i % 2) * 0.12, 0.1 + (i % 2) * 0.1, L(rgb(170, 164, 150))); });
  // the studio of somebody who makes things: dark steel front, a room of tables and shelves; the ironmonger: everything out
  lightbox(f, 6.05, 9.5, 3.5, 4.24, 0, 0.16, rgb(40, 42, 44), { rim: DARK, day: 0.02, night: 0.1 });
  f.letters(N('ydp_s14'), 7.78, 3.88, 0.25, { col: PALE, d: 0.16, t: 0.05, day: 0.06, night: 1 }), f.letters(N('ydp_s14e'), 7.78, 3.59, 0.18, { col: PALE, d: 0.16, t: 0.05, day: 0.06, night: 1 });
  { const [a, b] = parts[1], h: Hole = { u0: a, u1: b, y0: 0.05, y1: 3.2 }, d = -0.34, fr = L(rgb(46, 48, 50));
    fitOut(k, f, a, b, 0.1, 3.2, d, ['books'], 7, rgb(116, 110, 100)), f.rect('metal', a, b, 3.2, 3.45, d, L(DARK, 0.8, 0)), f.frame(h, d - 0.02, 0.08, 0.1, fr, { u: [a + 0.55, a + 2.35], y: [2.45] }), f.box('metal', a, a + 0.55, 0.1, 0.75, d, d + 0.06, fr), f.box('metal', a + 2.35, b, 0.1, 0.75, d, d + 0.06, fr), doors(f, a + 0.6, a + 2.3, 0.1, 2.42, d + 0.01, fr);
    k.detail(() => { f.letters(N('ydp_s14e'), a + 2.8, 1.5, 0.1, { col: PALE, d: d + 0.005, t: 0.002, day: 0.1, night: 0.4, fit: 0.7 }), f.box('conc', a + 2.5, b - 0.15, 0.06, 0.46, -0.1, 0.25, L(rgb(96, 74, 56), 0.13, 0)), k.shrub(...f.at(a + 2.85, 0.4, 0.08), 0.32, 31); }); }
  lightbox(f, 10, 14.1, 3.5, 4.24, 0, 0.2, rgb(170, 166, 154), { day: 0.02, night: 0.28 }), f.letters(N('ydp_s15'), 12.05, 3.7, 0.36, { col: rgb(120, 44, 38), d: 0.2, t: 0.05, day: 0.05, night: 0.4, track: 0.1 });
  { const [a, b] = parts[2]; workshop(k, f, a, b, 0.06, 3.2, -0.5, 6, 'parts', 424), shutter(f, a, b, 2.72, 3.2, -0.3, rgb(118, 120, 118)), f.rect('metal', a, b, 3.2, 3.45, -0.3, L(IRON, 0.9, 0)), awning(k, f, a - 0.1, b + 0.1, 3.5, 1.1, 0.35, rgb(64, 84, 100));
    k.detail(() => { // brooms, pipes of plastic, buckets one in another, ladders, hoses on a hook
      for (let i = 0; i < 6; i++) { const u = a + 0.15 + i * 0.09; roll(k, 'metal', f.at(u, 0.35, 0.35), f.at(u - 0.02, 1.75, 0.02), 0.014, L(rgb(150, 112, 70)), 6), f.box('metal', u - 0.04, u + 0.04, 0.03, 0.36, 0.28, 0.44, L([rgb(128, 64, 52), rgb(70, 92, 112), rgb(146, 134, 92)][i % 3]), true); }
      for (const s of [0, 0.42]) roll(k, 'metal', f.at(b - 0.65 + s, 0, 0.5), f.at(b - 0.6 + s * 0.8, 2.5, 0.05), 0.025, L(BRIGHT), 7); for (let i = 1; i < 8; i++) { const y = i * 0.31, q = y / 2.5; f.box('metal', b - 0.64 + q * 0.05, b - 0.24 - q * 0.03, y, y + 0.03, 0.46 - q * 0.42, 0.5 - q * 0.42, L(BRIGHT), true); }
      for (let i = 0; i < 3; i++) { const p = f.xz(a + 1.05 + i * 0.42, 0.35); for (let j = 0; j < 3; j++) k.tube('metal', p[0], p[1], 0.16 + j * 0.004, 0.02 + j * 0.09, 0.3 + j * 0.09, L([rgb(104, 58, 48), rgb(66, 88, 110), rgb(74, 78, 80)][i]), 14); }
      f.wire('metal', Array.from({ length: 16 }, (_, i) => [a - 0.35 + Math.cos(i * 0.3927) * 0.2, 1.6 + Math.sin(i * 0.3927) * 0.26, 0.1] as V3), 0.06, L(rgb(70, 98, 78)), true);
    }); }
  // ---- what has been hung on it: units on brackets, drains, cables from the pole that sag across, meters, lamps over the boards
  condenser(f, 4.05, 6.3, 0.02), condenser(f, 9.28, 3.98 + 0.45, 0.02), drain(f, 5.72, 0, H - 0.2, 0.03, rgb(118, 92, 80)), drain(f, W - 0.18, 3.5, H - 0.2, 0, rgb(118, 92, 80)), cables(f, 0.2, W - 0.2, 4.42, 0.02, 3, 11), meters(f, 9.5, 1.3, 1, 0.04), camera(f, 5.75, 3.2, 0.04), gas(f, 14.1, 0.9, 3.3, 0.04);
  for (const u of [1.6, 3, 4.4, 11, 13]) boardLamp(f, u, 4.3, 0.02, 0.55);
  // ---- the other sides, the roof
  rear(k, new Face(k, B, C), 'brick', H, BR, 21), rear(k, new Face(k, C, D), 'conc', H, L(rgb(150, 144, 133), 2.9, 3.1), 22), rear(k, new Face(k, D, A), 'conc', H, L(rgb(148, 144, 135), 2.9, 3.1), 23);
  k.roof('brick', [A, B, C, D], H - 0.01, 0.6, 0.25, BR, ROOF);
  roofTop(k, new Face(k, D, C), H - 0.6, [7, -11, 3.1], [3, -8], 77);
  f.wash(0.5, 5.3, 4.24, 3.5, 0.23, rgb(30, 29, 26)), f.wash(10, 14.1, 4.24, 3.5, 0.23, rgb(30, 29, 26));
}
/** What stands on such roofs (not photographed): the stair's head with its door, a blue tank on blocks, units, pots of peppers, a line of washing. */
function roofTop(k: Kit, g: Face, y: number, [u, d, w]: V3, tank: V2, seed: number) {
  const R = rng(seed);
  g.box('conc', u - w / 2, u + w / 2, y, y + 2.7, d - 1.6, d + 1.6, L(rgb(160, 156, 146), 1.6, 1.35), true), g.box('conc', u - w / 2 - 0.15, u + w / 2 + 0.15, y + 2.7, y + 2.84, d - 1.75, d + 1.75, L(rgb(136, 132, 124)), true);
  k.detail(() => {
    g.box('metal', u - 0.45, u + 0.45, y + 0.05, y + 2.05, d + 1.6, d + 1.66, L(rgb(88, 100, 104), 0.45, 0)), g.box('metal', u + 0.3, u + 0.36, y + 0.95, y + 1.08, d + 1.66, d + 1.72, L(BRIGHT));
    const p = g.xz(...tank); k.tube('metal', p[0], p[1], 0.85, y + 0.25, y + 1.75, L(rgb(84, 108, 124), 0, 0.3), 16), k.tube('metal', p[0], p[1], 0.3, y + 1.75, y + 1.86, L(rgb(66, 88, 104)), 12); for (const s of [-0.5, 0.5]) g.box('conc', tank[0] + s - 0.15, tank[0] + s + 0.15, y, y + 0.25, tank[1] - 0.7, tank[1] + 0.7, L(rgb(140, 138, 130)), true);
    for (let i = 0; i < 6; i++) { const q = g.xz(u + w / 2 + 0.8 + (i % 3) * 0.62, d + 0.4 + Math.floor(i / 3) * 0.6); k.box('metal', q[0], y, q[1], 0.26, 0.24, 0.2, 0.05, L(rgb(122, 74, 58))), k.shrub(q[0], y + 0.2, q[1], 0.26 + R() * 0.1, seed + i); }
    for (const s of [0, 3.4]) { const q = g.xz(u - 1.5 + s, d + 3.6); k.tube('metal', q[0], q[1], 0.03, y, y + 1.9, L(STEEL), 7); } g.wire('metal', [[u - 1.5, y + 1.85, d + 3.6], [u + 1.9, y + 1.85, d + 3.6]], 0.012, L(PALE)); for (let i = 0; i < 4; i++) g.box('conc', u - 1.2 + i * 0.75, u - 0.65 + i * 0.75, y + 1.05 + R() * 0.2, y + 1.85, d + 3.59, d + 3.61, L([rgb(150, 150, 142), rgb(86, 100, 118), rgb(142, 116, 96), rgb(160, 156, 140)][i]), true);
  });
  for (let i = 0; i < 3; i++) condenser(g, u - w / 2 - 1.2 - i * 1.15, y + 0.06, d + R() * 0.5, i === 0);
}

/** The older brick row at the lane's mouth: piers of brick between paired windows under a heavy dark cornice. */
export function brickRow(k: Kit) {
  const D: V2 = [-2569.3, 4814.9], C: V2 = [-2544.5, 4829.7], E: V2 = [-2543.2, 4812.7], F: V2 = [-2566, 4810.9], H = 10;
  const f = new Face(k, D, C), W = f.len, n = 9, w = W / n, col = rgb(84, 50, 42), BR = L(col, 0.19, 0.067, 0.5), dim = shade(col, 0.72), back = L(dim, 0.19, 0.067, 0.5), cap = L(rgb(70, 40, 35), 0.19, 0.067, 0.5);
  const signs = ['ydp_s16', 'ydp_s2', 'ydp_s3', 'ydp_s11', 'ydp_s12'], tone: [RGB, RGB][] = [[rgb(162, 155, 143), rgb(124, 46, 42)], [rgb(174, 172, 164), rgb(44, 60, 98)], [rgb(70, 74, 78), PALE], [rgb(52, 50, 50), rgb(190, 178, 150)], [rgb(168, 168, 162), rgb(48, 48, 52)]];
  // ---- the wall set back between the piers
  const hs: Hole[] = [];
  for (let i = 0; i < n; i++) for (const y of [4.75, 7.2]) hs.push({ u0: i * w + 0.5, u1: (i + 1) * w - 0.5, y0: y, y1: y + 1.4 });
  f.wall('brick', 0, W, 3.4, H - 0.9, hs, back, -0.22);
  hs.forEach((h, i) => {
    f.reveal('brick', h, 0.14, back, -0.22), f.glass(h.u0, h.u1, h.y0, h.y1, -0.34, { nu: 2, nv: 1, col: [rgb(56, 66, 66), rgb(66, 78, 74), rgb(50, 54, 56)][i % 3], line: 0.05, dark: false, use: 0 });
    f.box('stone', h.u0 - 0.05, h.u1 + 0.05, h.y0 - 0.1, h.y0, -0.3, -0.12, L(rgb(132, 125, 114), 0.9, 0));
    k.detail(() => {
      f.frame(h, -0.34, 0.07, 0.1, L(rgb(172, 170, 162)), { u: [(h.u0 + h.u1) / 2], y: [h.y0 + 0.95] }), f.box('brick', h.u0 - 0.05, h.u1 + 0.05, h.y1, h.y1 + 0.19, -0.23, -0.205, L(shade(dim, 0.86), 0.067, 0.19));
      if (i === 0 || i === 5 || i === 11) { for (let q = 0; q < 9; q++) f.box('metal', h.u0 + 0.05 + (q * (h.u1 - h.u0 - 0.1)) / 8, h.u0 + 0.07 + (q * (h.u1 - h.u0 - 0.1)) / 8, h.y0, h.y1, -0.14, -0.12, L(rgb(150, 150, 144))); for (const y of [h.y0 + 0.1, h.y1 - 0.12]) f.box('metal', h.u0, h.u1, y, y + 0.03, -0.14, -0.11, L(rgb(150, 150, 144))); }
      if (i % 6 === 3) f.pic('ydp_notice', h.u0 + 0.12, h.u0 + 0.7, h.y0 + 0.2, h.y0 + 0.95, -0.325, 0.05, 0, 'sign');
      f.rect('conc', h.u0, h.u0 + 0.12, h.y0 - 0.55, h.y0 - 0.1, -0.214, L(shade(dim, 0.7)));
    });
    if (i % 7 === 4) condenser(f, h.u1 - 0.55, h.y0 - 0.78, -0.2), k.detail(() => f.box('metal', h.u1 - 1, h.u1 - 0.05, h.y0 - 0.85, h.y0 - 0.8, -0.2, 0.3, L(IRON), true));
  });
  for (let i = 0; i <= n; i++) f.box('brick', Math.max(0, i * w - 0.3), Math.min(W, i * w + 0.3), 3.4, H - 0.9, -0.25, 0, BR);
  f.box('brick', 0, W, 6.35, 6.95, -0.25, -0.06, BR), f.box('brick', 0, W, 6.9, 6.97, -0.25, 0.02, cap);
  for (const [a, b, o] of [[H - 0.9, H - 0.75, 0.08], [H - 0.75, H - 0.3, 0.2], [H - 0.3, H - 0.15, 0.27]]) f.box('brick', -0.02, W + 0.02, a, b, -0.3, o, cap, true); f.box('conc', 0, W, H - 0.15, H, -0.3, 0.2, L(rgb(94, 78, 70), 1.8, 0));
  k.detail(() => { for (let i = 0; i * 0.3 < W - 0.2; i++) f.box('brick', 0.06 + i * 0.3, 0.2 + i * 0.3, H - 1.0, H - 0.9, 0, 0.09, cap); });
  // ---- the ground floor: works and stores two bays wide under tin awnings
  const kind: (Work | 'shut' | 'music')[] = ['press', 'parts', 'stock', 'music', 'shut'];
  for (let i = 0; i < 5; i++) {
    const a = i * 2 * w, z = Math.min(W, a + 2 * w), [bg, ink] = tone[i], p = a + (i ? 0.32 : 0.95), q = z - (i === 4 ? 0.32 : 0), what = kind[i];
    f.box('brick', a, p, 0, 3.4, -0.5, 0, BR), f.box('stone', a - (i ? 0.02 : 0), p + 0.02, 0, 0.3, -0.5, 0.05, L(rgb(108, 102, 94), 0.4, 0));
    if (i === 4) f.box('brick', z - 0.32, z, 0, 3.4, -0.5, 0, BR);
    lightbox(f, a + 0.3, z - 0.3, 3.44, 4.27, -0.05, 0.26, bg, { day: 0.02, night: 0.2 }), f.letters(N(signs[i]), (a + z) / 2, 3.68, 0.4, { col: ink, d: 0.26, t: 0.05, day: 0.05, night: 0.4, track: 0.08, ...(z - a < 4 ? { fit: 2.2 } : {}) });
    if (z - a > 4) for (const u of [a + 1.4, z - 1.4]) boardLamp(f, u, 4.3, 0, 0.6);
    f.rect('metal', p, q, 3, 3.44, -0.25, L(IRON, 0.9, 0));
    if (what === 'shut') for (let j = 0; j < 1; j++) shutter(f, p + (q - p) * j, p + (q - p) * (j + 1), 0.05, 3, -0.25, j ? rgb(112, 118, 118) : rgb(118, 114, 106));
    else if (what === 'music') {
      // a workroom for playing and recording: a dark timber front with a door of small panes
      const d = -0.34, fr = L(rgb(74, 52, 40)), m = (p + q) / 2; fitOut(k, f, p, q, 0.1, 3, d, ['music'], 3);
      f.box('conc', p, m - 0.55, 0.05, 0.7, d, d + 0.1, L(rgb(74, 52, 40), 0.13, 0), true), f.box('conc', m + 0.55, q, 0.05, 0.7, d, d + 0.1, L(rgb(74, 52, 40), 0.13, 0), true), f.frame({ u0: p, u1: q, y0: 0.05, y1: 3 }, d - 0.02, 0.09, 0.12, fr, { u: [p + 1.1, m - 0.55, m + 0.55, q - 1.1], y: [2.35] });
      k.detail(() => { for (const y of [1.0, 1.45, 1.9]) f.box('metal', m - 0.5, m + 0.5, y, y + 0.04, d, d + 0.05, fr); f.box('metal', m - 0.02, m + 0.02, 0.7, 2.35, d, d + 0.05, fr), f.box('metal', m + 0.38, m + 0.42, 0.95, 1.25, d + 0.05, d + 0.1, L(BRIGHT)), f.pic('ydp_notice', p + 0.2, p + 0.75, 1.1, 1.82, d + 0.006, 0.1, 0, 'sign'); });
    } else shutter(f, p, q, 2.62, 3, -0.25, rgb(114, 116, 116)), workshop(k, f, p, q, 0.06, 3, -0.4, i ? 6 : 3.35, what, 500 + i);
    awning(k, f, a + 0.2, z - 0.2, 3.4, i === 3 ? 1.1 : 1.7, i === 3 ? 0.35 : 0.6, [rgb(126, 132, 122), PALE, rgb(66, 84, 80), rgb(96, 58, 52), rgb(82, 100, 108)][i]);
  }
  steel(f, 0.1, 0.9, 0.02, 51, { lean: 9, high: 2.6 }), steel(f, 4 * w + 1.3, 6 * w - 0.3, 0.02, 53, { bundle: true, lean: 6 }), steel(f, 8 * w, 9 * w, 0.02, 57, { pallet: 8 * w + 0.5 }), steel(f, 2 * w, 3 * w, 0.02, 59, { pallet: 2 * w + 0.6 });
  for (const [u, y] of [[2 * w - 0.2, 1.35], [6 * w, 1.35]]) meters(f, u, y, 1, 0.02); drain(f, 4 * w, 0, H - 1, 0.02, rgb(112, 96, 86)), drain(f, 8 * w, 0, H - 1, 0.02, rgb(112, 96, 86)), cables(f, 0.3, W - 0.3, 4.52, 0.02, 3, 19), cables(f, 0.3, W - 0.3, 6.62, 0.02, 2, 27), camera(f, 2 * w, 4.5, 0.02), gas(f, 5.95 * w, 0.9, 3.2, 0.02);
  bicycle(k, ...f.xz(3.05 * w, 0.72), Math.atan2(f.t[1], f.t[0]) + 0.05, rgb(52, 66, 82));
  // ---- bare plaster on the end towards the crossing, patched; a green awning over its side door, a sign for the billiard room
  const end = new Face(k, C, E), pl = rgb(148, 145, 136);
  end.rect('conc', 0, end.len, 0, H - 0.4, 0, L(pl, 2.9, 3.1)), end.box('brick', 0, 1.3, H - 1, H, -0.2, 0.05, cap), end.rect('conc', 0.4, end.len, H - 0.4, H, -0.1, L(pl, 2.9, 0)), end.box('conc', 1.3, end.len, H - 0.42, H - 0.34, -0.1, 0.05, L(shade(pl, 0.85)));
  awning(k, end, 0.6, 3.6, 2.9, 1.2, 0.4, rgb(58, 104, 84));
  k.detail(() => {
    const R = rng(4); for (let i = 0; i < 34; i++) { const u = 0.8 + R() * (end.len - 2.4), y = 0.5 + R() * 8.2; end.rect('conc', u, u + 0.4 + R() * 1.6, y, y + 0.3 + R() * 0.8, 0.006 + i * 0.0003, L(shade(pl, 0.84 + R() * 0.2))); }
    end.box('metal', 1, 1.95, 0.05, 2.15, -0.02, 0.05, L(rgb(70, 84, 80), 0.48, 0)), end.box('metal', 1.78, 1.83, 0.95, 1.1, 0.05, 0.12, L(BRIGHT)), end.box('conc', 0.85, 2.1, 0, 0.14, 0, 0.45, L(rgb(118, 114, 106))), end.box('metal', 2.3, 3.3, 1.0, 2.1, -0.02, 0.05, L(rgb(140, 142, 136))), end.rect('glass', 2.36, 3.24, 1.06, 2.04, 0.055, { col: rgb(64, 76, 74), aux: [0.02, 0.02, -1] });
    for (const [u, y] of [[6, 4.9], [9.5, 7.4]]) end.box('metal', u, u + 1.3, y, y + 1, -0.02, 0.05, L(rgb(140, 142, 136))), end.rect('glass', u + 0.06, u + 1.24, y + 0.06, y + 0.94, 0.055, { col: rgb(56, 68, 68), aux: [0.05, 0.02, -1] });
  });
  condenser(end, 8.1, 4.9), condenser(end, 5, 0.1), cables(end, 0.5, end.len - 1, 4.4, 0, 3, 33), drain(end, 4.4, 0, H - 0.5, 0, rgb(140, 138, 130)), meters(end, 11, 1.4, 3), gas(end, 13, 0.9, 7);
  blade(k, end, 0.35, 4.6, 6.6, 0.1, 1, rgb(168, 166, 156), (s) => s.letters(N('ydp_dang'), s.len / 2, 5.9, 0.6, { col: rgb(44, 92, 74), d: 0.01, t: 0.01, down: 1.25, night: 0.7 }));
  rear(k, new Face(k, E, F), 'brick', H - 0.3, BR, 31), rear(k, new Face(k, F, D), 'brick', H - 0.3, BR, 32);
  k.roof('conc', [D, C, E, F], H - 0.3, 0.5, 0.3, L(rgb(104, 88, 80), 1.8, 0), ROOF);
  roofTop(k, new Face(k, F, E), H - 0.8, [14, 5 - 8, 3.4], [6, -2.2], 99);
  f.wash(0.3, W - 0.3, 4.27, 3.5, 0.28, rgb(28, 27, 24));
}

