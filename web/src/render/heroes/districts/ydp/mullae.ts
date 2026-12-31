// 영등포·문래·당산·대림: 문래동's ironworks street along 도림로: the bending works with painted shutters, the red-brick rows of
// steel dealers at the crossing, the brick bank and the corner shop before it (docs/districts/ydp.md).
import { I, room } from '../../indoors';
import { Face, inset, rgb, rng, shade, type Hole, type Kit, type Look, type RGB, type V2 } from '../../kit';
import type { NameId } from '../../letters';
import { blade, cooler, DARK, G, L, lightbox, PALE, ROOF, STEEL, type V3 } from './parts';

const N = (id: string) => id as NameId;
const RUST = rgb(104, 74, 58), IRON = rgb(92, 94, 98), ZINC = rgb(176, 180, 180);

/** A workshop open to the street: dark walls, racks of bar and pipe, a lathe or a press, one lamp. */
function works(k: Kit, f: Face, u0: number, u1: number, y1: number, d: number, seed: number, deep = 6) {
  const R = rng(seed), w = u1 - u0, y0 = 0.08, b = (a0: number, a1: number, h0: number, h1: number, v0: number, v1: number, c: RGB, g = 0) => f.box('inn', a0, a1, h0, h1, d - v1, d - v0, I(c, v0, g, 0.7));
  room(k, f, u0, u1, y0, y1, d, deep, { floor: rgb(92, 88, 84), wall: rgb(134, 130, 122), ceil: rgb(96, 94, 90), lamps: 'lines', lit: 0.55 });
  k.detail(() => {
    // the rack along one side, long stock lying in it
    const left = R() < 0.5, r0 = left ? u0 + 0.15 : u1 - 1.25;
    for (const v of [0.5, 2.4, 4.3]) for (const u of [r0, r0 + 1.05]) b(u, u + 0.07, y0, 2.1, v, v + 0.07, IRON);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) { const u = r0 + 0.1 + i * 0.16, h = 0.35 + j * 0.45, s = 0.05 + R() * 0.07; b(u, u + s, h, h + s, 0.3 + R() * 0.3, 4.6, shade([RUST, ZINC, IRON][Math.floor(R() * 3)], 0.8 + R() * 0.5)); }
    // a machine painted green, its table, a stack of plates
    const m = left ? u1 - Math.min(2.1, w * 0.5) : u0 + 0.3, mw = Math.min(1.7, w * 0.4);
    b(m, m + mw, y0, 0.95, 2, 2.9, rgb(78, 104, 92)), b(m + mw * 0.1, m + mw * 0.42, 0.95, 1.6, 2.1, 2.8, rgb(84, 112, 98)), b(m, m + mw, 0.95, 1.02, 1.8, 3, STEEL);
    b(m + mw * 0.6, m + mw * 0.9, 1.02, 1.3, 2.2, 2.6, rgb(150, 120, 60));
    for (let i = 0; i < 5; i++) b(m, m + mw * (0.7 + R() * 0.3), y0 + i * 0.09, y0 + i * 0.09 + 0.06, 0.4, 1.3, shade(RUST, 0.8 + R() * 0.7));
    // hoses and chains on the back wall
    for (let i = 0; i < 6; i++) { const u = u0 + 0.4 + (i * (w - 0.8)) / 6; b(u, u + 0.3 + R() * 0.3, 1.2 + R() * 0.4, 1.7 + R() * 0.4, deep - 0.12, deep - 0.05, [IRON, rgb(150, 66, 50), rgb(60, 88, 116)][i % 3]); }
  });
}
/** A roller shutter let down to y0 in its rails, its case above. */
function shutter(f: Face, u0: number, u1: number, y0: number, y1: number, d: number, col: RGB, pic?: string) {
  f.box('metal', u0, u0 + 0.08, 0, y1, d, d + 0.12, L(IRON)), f.box('metal', u1 - 0.08, u1, 0, y1, d, d + 0.12, L(IRON));
  if (pic) {
    const s = f.k.page.at(pic), v = (y: number) => s.v0 + ((s.v1 - s.v0) * (y - 0.06)) / (y1 - 0.06);
    f.k.quad('sign', f.at(u0 + 0.08, y0, d + 0.03), f.at(u1 - 0.08, y0, d + 0.03), f.at(u1 - 0.08, y1, d + 0.03), f.at(u0 + 0.08, y1, d + 0.03), { col: [0.8, 0.8, 0.8], aux: [0, 0, 0] }, [[s.u0, v(y0)], [s.u1, v(y0)], [s.u1, v(y1)], [s.u0, v(y1)]]);
  } else f.rect('metal', u0 + 0.08, u1 - 0.08, y0, y1, d + 0.03, L(col, 0, 0.09));
  f.box('metal', u0 + 0.06, u1 - 0.06, y0, y0 + 0.07, d, d + 0.06, L(shade(col, 0.7)));
  f.k.detail(() => { for (let y = y0 + 0.16; y < y1; y += 0.14) f.box('metal', u0 + 0.08, u1 - 0.08, y, y + 0.012, d + 0.03, d + 0.042, L(shade(col, 0.55))); });
}
/** Sheet metal in upright folds. */
function corrugated(k: Kit, f: Face, u0: number, u1: number, y0: number, y1: number, d: number, col: RGB) {
  f.rect('metal', u0, u1, y0, y1, d, L(col));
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
  if (o.cool) k.detail(() => (cooler(f, h.u1 - 0.5, h.y0 - 0.78, 0.02), f.box('metal', h.u1 - 1, h.u1, h.y0 - 0.84, h.y0 - 0.78, 0, 0.5, L(IRON), true)));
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
  for (const h of hs) slider(k, f, m, h, 2, l, rgb(190, 190, 184), { cool: R() < 0.25 });
  k.detail(() => { for (let u = 0.8; u < f.len; u += 9) { const p = f.xz(u, 0.08); k.tube('metal', p[0], p[1], 0.05, 0.1, H - 0.2, L(rgb(150, 150, 144)), 6); } });
}

/** A one-storey bending works open to the pavement: navy boards over four painted shutters, tin above them. */
export function bendingWorks(k: Kit) {
  const A: V2 = [-2616, 4788.95], B: V2 = [-2604.4, 4796.4], C: V2 = [-2600.95, 4792.6], D: V2 = [-2609.85, 4782.7];
  const f = new Face(k, A, B), e = new Face(k, B, C), W = f.len, H = 5.2, g = L(rgb(166, 170, 172)), navy = rgb(38, 43, 72), tin = rgb(178, 182, 178), bay = W / 4;
  for (let i = 0; i <= 4; i++) f.box('metal', Math.max(0, i * bay - 0.12), Math.min(W, i * bay + 0.12), 0, 2.9, -0.3, 0.02, g, true);
  f.box('metal', 0, W, 2.5, 2.9, -0.3, 0, g, true);
  for (let i = 0; i < 4; i++) {
    const u0 = i * bay + 0.12, u1 = (i + 1) * bay - 0.12;
    if (i < 2) shutter(f, u0, u1, 0.06, 2.5, -0.2, rgb(150, 152, 152), `ydp_g${i + 1}`);
    else shutter(f, u0, u1, i === 2 ? 2.15 : 1.75, 2.5, -0.2, rgb(150, 152, 152), `ydp_g${i + 1}`), works(k, f, u0, u1, 2.5, -0.32, 60 + i, 5.6);
  }
  // the two boards, lit by nothing but the street
  for (const [u0, u1] of [[0.08, 5.7], [5.78, W - 0.02]]) f.box('metal', u0, u1, 2.92, 3.8, -0.1, 0.12, L(navy), true), f.box('metal', u0, u1, 3.8, 3.84, -0.1, 0.14, L(STEEL)), f.box('metal', u0, u1, 2.88, 2.92, -0.1, 0.14, L(STEEL));
  f.letters(N('ydp_bend_do'), 2.9, 3.34, 0.32, { col: PALE, d: 0.12, t: 0.01, day: 0.05, night: 0.12, fit: 5 });
  f.letters(N('ydp_bend_tag'), 2.9, 3.03, 0.15, { col: rgb(186, 190, 206), d: 0.12, t: 0.01, day: 0.05, night: 0.12, track: 0.04 });
  f.letters(N('ydp_bend_a'), 7.95, 3.12, 0.56, { col: PALE, d: 0.12, t: 0.01, day: 0.05, night: 0.12, track: 0.9 });
  f.letters(N('ydp_bend_b'), 11.75, 3.12, 0.56, { col: rgb(196, 76, 88), side: PALE, d: 0.12, t: 0.01, day: 0.05, night: 0.12, track: 0.9 });
  corrugated(k, f, 0, W, 3.84, H, -0.06, tin);
  // drain pipes down the posts, with their bends
  k.detail(() => { for (const u of [bay + 0.02, bay * 2, bay * 3 - 0.1]) { const p = f.xz(u, 0.24); k.tube('metal', p[0], p[1], 0.06, 0.1, 4.3, L(rgb(188, 190, 188)), 8), f.wire('metal', [[u, 4.25, 0.24], [u, 4.35, 0.05]], 0.11, L(rgb(188, 190, 188))); } });
  // the short end: a white and blue board over a wide opening
  e.box('metal', 0, e.len, 2.55, 3.75, -0.2, 0.16, L(rgb(206, 208, 208)), true), e.box('face', 0.75, e.len, 2.85, 3.55, 0.16, 0.2, G(rgb(72, 128, 162), 0.03, 0.12));
  e.letters(N('ydp_bend'), 3.1, 3.03, 0.36, { col: PALE, d: 0.2, t: 0.03, day: 0.05, night: 0.2, fit: 2.6 });
  corrugated(k, e, 0, e.len, 3.75, H, -0.02, rgb(168, 176, 178));
  for (const u of [0, e.len - 0.2]) e.box('metal', u, u + 0.2, 0, 2.55, -0.3, 0.02, g, true);
  works(k, e, 0.2, e.len - 0.2, 2.55, -0.3, 66, 3.1);
  // steel leaning on the front and bent hoops, a rack at the end
  k.detail(() => {
    for (const [c, r, y] of [[1.6, 1.35, 1.75], [2.6, 1.3, 1.6]] as V3[]) f.wire('metal', Array.from({ length: 13 }, (_, i) => [c - Math.cos((Math.PI * i) / 12) * r, 0.02 + Math.sin((Math.PI * i) / 12) * y, 0.55 - (0.4 * Math.sin((Math.PI * i) / 12))] as V3), 0.05, L(c < 2 ? RUST : ZINC));
    for (let i = 0; i < 7; i++) f.wire('metal', [[bay * 2 + 0.3 + i * 0.13, 0.03, 0.55 + (i % 3) * 0.05], [bay * 2 + 0.2 + i * 0.1, 2.35, 0.02]], 0.05, L([RUST, ZINC, IRON][i % 3]));
    for (const u of [0.5, 1.7]) for (const d of [0.15, 0.7]) e.box('metal', u, u + 0.06, 0, 0.75, d, d + 0.06, L(ZINC), true);
    for (let i = 0; i < 6; i++) e.box('metal', 0.3 + i * 0.02, 2.5 + (i % 3) * 0.3, 0.62 + (i % 2) * 0.06, 0.67 + (i % 2) * 0.06, 0.18 + i * 0.08, 0.24 + i * 0.08, L([RUST, ZINC][i % 2]), true);
  });
  for (const q of [new Face(k, C, D), new Face(k, D, A)]) corrugated(k, q, 0, q.len, 0, H - 0.3, 0, rgb(160, 164, 160));
  k.roof('metal', [A, B, C, D], H, 0.5, 0.1, L(tin), L(rgb(132, 140, 142), 0, 0.5));
}

/** One bay of the curved row, from pier to pier. */
interface Bay { n: number; sign?: string; back?: RGB; ink?: RGB; film?: RGB; word?: string; shop: 'open' | 'shut' | 'glass'; top?: string }
/** The curved row at the crossing: three low storeys of dark red brick, a pale pier between every two shops, ribbon windows. */
export function brickCurve(k: Kit) {
  const line: V2[] = [[-2525.65, 4827.4], [-2520.55, 4827.5], [-2516.75, 4825.95], [-2513.15, 4824.9], [-2506.65, 4823.5], [-2502.65, 4823.25], [-2499.25, 4823.35], [-2495.75, 4823.7], [-2493.15, 4824.2], [-2490.3, 4824.9], [-2484.95, 4826.4], [-2482.5, 4827.45], [-2478.7, 4829.25], [-2471.2, 4828.9]];
  const seg = line.slice(1).map((p, i) => Math.hypot(p[0] - line[i][0], p[1] - line[i][1])), all = seg.reduce((a, b) => a + b, 0);
  const at = (s: number): V2 => { let i = 0; while (i < seg.length - 1 && s > seg[i]) s -= seg[i++]; const t = Math.min(1, s / seg[i]), a = line[i], b = line[i + 1]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; };
  const H = 10.1, col = rgb(104, 62, 56), BR = L(col), IN = L(shade(col, 0.6)), pier = L(rgb(168, 164, 155));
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
  const f = new Face(k, A, B), W = f.len, col = rgb(114, 71, 61), BR = L(col), IN = L(shade(col, 0.62)), white = rgb(214, 214, 208);
  const us = [0.7, 2.52, 4.2, 6, 7.75, 9.5, 11.25, 12.85].map((u, i): V2 => [u, u + (i === 7 ? 1.15 : 1.26)]), hs: Hole[] = us.flatMap(([u0, u1]) => [{ u0, u1, y0: 4.7, y1: 5.95 }, { u0, u1, y0: 7.15, y1: 8.5 }]);
  f.wall('brick', 0, W, 3.45, H, hs, BR);
  for (const h of hs) slider(k, f, 'brick', h, 2, IN, white, { film: rgb(94, 108, 106) });
  k.detail(() => { for (const y of [4.3, 6.75, 9.3]) f.box('brick', 0, W, y, y + 0.09, 0, 0.018, L(shade(col, 0.82))); });
  // three fronts between dark stone piers
  const st = L(rgb(84, 82, 82), 0.6, 0.6), parts: V2[] = [[0.5, 5.35], [6.15, 9.4], [10.1, 14]];
  for (const [u0, u1] of [[0, 0.5], [5.35, 6.15], [9.4, 10.1], [14, W]]) f.box('stone', u0, u1, 0, 3.45, -0.5, 0.04, st);
  shutter(f, parts[0][0], parts[0][1], 0.05, 3.2, -0.2, rgb(146, 144, 138)), f.rect('metal', parts[0][0], parts[0][1], 3.2, 3.45, -0.2, L(IRON));
  lightbox(f, 0.7, 5.3, 3.5, 4.15, 0, 0.2, rgb(108, 142, 164), { day: 0.03, night: 0.3 }), f.frame({ u0: 0.7, u1: 5.3, y0: 3.5, y1: 4.15 }, 0.2, 0.07, 0.03, L(rgb(206, 208, 206)));
  f.letters(N('ydp_s13'), 3, 3.66, 0.32, { col: rgb(224, 226, 222), side: rgb(54, 78, 102), d: 0.21, t: 0.03, day: 0.05, night: 0.6, track: 0.05 });
  f.pic('ydp_let', 1.9, 4, 1.35, 2.35, -0.1, 0, 0, 'sign');
  lightbox(f, 6.05, 9.5, 3.5, 4.2, 0, 0.16, rgb(40, 42, 44), { rim: DARK, day: 0.02, night: 0.1 });
  f.letters(N('ydp_s14'), 7.78, 3.86, 0.24, { col: PALE, d: 0.16, t: 0.03, day: 0.06, night: 1 }), f.letters(N('ydp_s14e'), 7.78, 3.58, 0.17, { col: PALE, d: 0.16, t: 0.03, day: 0.06, night: 1 });
  lightbox(f, 10, 14.1, 3.5, 4.2, 0, 0.2, rgb(196, 194, 186), { day: 0.03, night: 0.35 }), f.letters(N('ydp_s15'), 12.05, 3.7, 0.32, { col: rgb(120, 40, 36), d: 0.2, t: 0.03, day: 0.05, night: 0.5 });
  for (const [i, [u0, u1]] of parts.slice(1).entries()) {
    works(k, f, u0, u1, 3.2, -0.5, 420 + i, 6), f.pane(u0, u1, 0.1, 3.2, -0.35, 0.25, 1.2), f.rect('metal', u0, u1, 3.2, 3.45, -0.35, L(IRON));
    f.frame({ u0, u1, y0: 0.05, y1: 3.2 }, -0.37, 0.09, 0.1, L(rgb(58, 60, 62)), { u: [u0 + 1, u0 + 2, u1 - 0.7], y: [2.4] });
  }
  rear(k, new Face(k, B, C), 'brick', H, BR, 21), rear(k, new Face(k, C, D), 'conc', H, L(rgb(176, 170, 158)), 22), rear(k, new Face(k, D, A), 'conc', H, L(rgb(172, 168, 158)), 23);
  k.roof('brick', [A, B, C, D], H, 0.6, 0.25, BR, ROOF);
  k.box('conc', -2535, H - 0.6, 4817, 2.6, 2.9, 2.2, 0.04, L(rgb(186, 182, 172)));
  k.detail(() => { k.tube('metal', -2530.6, 4817, 0.9, H - 0.6, H + 1.3, L(rgb(112, 136, 150)), 12); const g = new Face(k, D, C); for (const u of [2, 3.2, 10]) cooler(g, u, H - 0.6, 7, true); });
}

/** The older brick row at the lane's mouth: piers of brick between paired windows under a heavy dark cornice. */
export function brickRow(k: Kit) {
  const D: V2 = [-2569.3, 4814.9], C: V2 = [-2544.5, 4829.7], E: V2 = [-2543.2, 4812.7], F: V2 = [-2566, 4810.9], H = 10;
  const f = new Face(k, D, C), W = f.len, n = 9, w = W / n, col = rgb(96, 63, 55), BR = L(col), back = L(shade(col, 0.72)), cap = L(rgb(84, 48, 42));
  const signs = ['ydp_s16', 'ydp_s2', 'ydp_s3', 'ydp_s11', 'ydp_s12'], tone: [RGB, RGB][] = [[rgb(188, 180, 168), rgb(138, 44, 40)], [rgb(206, 204, 196), rgb(40, 60, 110)], [rgb(70, 74, 78), PALE], [rgb(206, 206, 200), rgb(44, 88, 76)], [rgb(196, 196, 190), rgb(48, 48, 52)]];
  // the wall set back between the piers
  const hs: Hole[] = [];
  for (let i = 0; i < n; i++) for (const y of [4.75, 7.2]) hs.push({ u0: i * w + 0.5, u1: (i + 1) * w - 0.5, y0: y, y1: y + 1.4 });
  f.wall('brick', 0, W, 3.4, H - 0.9, hs, back, -0.22);
  hs.forEach((h, i) => {
    f.reveal('brick', h, 0.12, back, -0.22), f.glass(h.u0, h.u1, h.y0, h.y1, -0.34, { nu: 2, nv: 1, col: rgb(78, 88, 90), line: 0.05, dark: false, use: 0 });
    k.detail(() => f.frame(h, -0.34, 0.08, 0.1, L(rgb(200, 198, 190)), { u: [(h.u0 + h.u1) / 2] }));
    f.box('stone', h.u0 - 0.05, h.u1 + 0.05, h.y0 - 0.1, h.y0, -0.3, -0.12, L(rgb(150, 142, 130)));
    if (i === 0 || i === 5) k.detail(() => { for (let q = 0; q < 9; q++) f.box('metal', h.u0 + 0.05 + (q * (h.u1 - h.u0 - 0.1)) / 8, h.u0 + 0.08 + (q * (h.u1 - h.u0 - 0.1)) / 8, h.y0, h.y1, -0.14, -0.11, L(PALE)); });
    if (i % 7 === 4) k.detail(() => (cooler(f, h.u1 - 0.5, h.y0 - 0.8, -0.2), f.box('metal', h.u1 - 1, h.u1, h.y0 - 0.85, h.y0 - 0.8, -0.2, 0.3, L(IRON), true)));
  });
  for (let i = 0; i <= n; i++) f.box('brick', Math.max(0, i * w - 0.3), Math.min(W, i * w + 0.3), 3.4, H - 0.9, -0.25, 0, BR);
  f.box('brick', 0, W, 6.35, 6.95, -0.25, -0.06, BR), f.box('brick', 0, W, H - 0.9, H - 0.15, -0.3, 0.2, cap, true), f.box('conc', 0, W, H - 0.15, H, -0.3, 0.12, L(rgb(110, 92, 82)));
  // the ground floor: works and stores two bays wide under tin awnings
  for (let i = 0; i < 5; i++) {
    const a = i * 2 * w, z = Math.min(W, a + 2 * w), [bg, ink] = tone[i];
    f.box('brick', a, a + 0.32, 0, 3.4, -0.5, 0, BR);
    if (i === 4) f.box('brick', z - 0.32, z, 0, 3.4, -0.5, 0, BR);
    lightbox(f, a + 0.3, z - 0.3, 3.4, 4.25, -0.05, 0.26, bg, { day: 0.03, night: 0.24 }), f.letters(N(signs[i]), (a + z) / 2, 3.64, 0.4, { col: ink, d: 0.26, t: 0.02, day: 0.05, night: 0.4, track: 0.08, ...(z - a < 4 ? { fit: 2.2 } : {}) });
    const p = a + 0.32, q = z - (i === 4 ? 0.32 : 0);
    if (i === 1) for (let j = 0; j < 2; j++) shutter(f, p + ((q - p) / 2) * j, p + ((q - p) / 2) * (j + 1), 0.05, 3, -0.25, rgb(138, 144, 146));
    else shutter(f, p, q, 2.7, 3, -0.25, rgb(140, 142, 142)), works(k, f, p, q, 3, -0.4, 500 + i, 6);
    f.rect('metal', p, q, 3, 3.4, -0.25, L(IRON));
    if (i !== 1) awning(k, f, a + 0.2, z - 0.2, 3.35, 1.7, 0.6, [rgb(150, 156, 146), PALE, rgb(74, 96, 92), rgb(120, 124, 122), rgb(92, 116, 128)][i]);
    k.detail(() => { f.box('metal', p + 0.1, p + 0.34, 0.9, 2.2, 0, 0.12, L(rgb(120, 168, 180)), true); });
  }
  // bare plaster on the end towards the crossing, brick on the lane
  const end = new Face(k, C, E);
  end.rect('conc', 0, end.len, 0, H - 0.4, 0, L(rgb(168, 166, 158))), end.box('brick', 0, 1.3, H - 1, H, -0.2, 0.05, cap), end.rect('conc', 0.4, end.len, H - 0.4, H, -0.1, L(rgb(168, 166, 158)));
  awning(k, end, 0.6, 3.6, 2.9, 1.2, 0.4, rgb(62, 132, 102));
  k.detail(() => { const R = rng(4); for (let i = 0; i < 26; i++) { const u = 0.8 + R() * (end.len - 2), y = 1 + R() * 8; end.rect('conc', u, u + 0.4 + R() * 1.6, y, y + 0.3 + R() * 0.8, 0.008, L(shade(rgb(168, 166, 158), 0.84 + R() * 0.2))); } });
  blade(k, end, 0.35, 4.6, 6.6, 0.1, 1, rgb(196, 194, 184), (s) => s.letters(N('ydp_dang'), s.len / 2, 5.9, 0.6, { col: rgb(44, 110, 84), d: 0.01, t: 0.01, down: 1.25, night: 0.7 }));
  rear(k, new Face(k, E, F), 'brick', H - 0.3, BR, 31), rear(k, new Face(k, F, D), 'brick', H - 0.3, BR, 32);
  k.roof('conc', [D, C, E, F], H - 0.3, 0.5, 0.3, L(rgb(120, 100, 90)), ROOF);
  k.detail(() => { const g = new Face(k, F, E); for (const u of [4, 8, 15]) { const p = g.xz(u, 2.6); k.tube('metal', p[0], p[1], 0.8, H - 0.8, H + 1, L([rgb(112, 136, 150), rgb(184, 164, 96)][u % 2]), 10); } });
}

/** The brick bank: two solid blocks of dark red tile, tinted glass set back between them, the board across its head. */
export function brickBank(k: Kit) {
  const p: V2[] = [[-2598.65, 4777.55], [-2593.9, 4780.65], [-2594.25, 4781.2], [-2580.2, 4789.75], [-2580.65, 4790.35], [-2575.85, 4793.35], [-2566.25, 4777.9], [-2571, 4775], [-2567.85, 4769.9], [-2586.5, 4758.35]];
  const H = 12, H2 = 13.4, col = rgb(118, 68, 56), BR = L(col, 0.25, 0.12), IN = L(shade(col, 0.55)), blue = rgb(44, 84, 140), l = new Face(k, p[0], p[1]), m = new Face(k, p[2], p[3]), r = new Face(k, p[4], p[5]);
  const small = (f: Face, us: number[], ys: number[], top: number) => {
    const hs: Hole[] = us.flatMap((u) => ys.map((y) => ({ u0: u, u1: u + 0.72, y0: y, y1: y + 1 })));
    f.wall('stone', 0, f.len, 0, top, hs, BR);
    for (const h of hs) f.reveal('stone', h, 0.35, IN), f.glass(h.u0, h.u1, h.y0, h.y1, -0.35, { nu: 1, nv: 1, col: rgb(46, 52, 56), line: 0.05, dark: true, use: 0 });
  };
  small(l, [1.2, 3.5], [2.2, 5.5, 8.6], H), small(r, [1.2, 3.1], [5.8, 9.8], H2);
  // the inner sides of the two blocks, the glass a metre and a half back
  const back = -1.6;
  new Face(k, p[1], m.xz(0, back)).rect('stone', 0, 2.2, 0, H - 1.9, 0, L(shade(col, 0.8), 0.25, 0.12));
  new Face(k, m.xz(m.len, back), p[4]).rect('stone', 0, 2.2, 0, H2, 0, L(shade(col, 0.8), 0.25, 0.12));
  m.glass(0, m.len, 3.6, H - 1.9, back, { nu: 12, nv: 4, col: rgb(58, 52, 48), line: 0.035, dark: true, use: 0 });
  m.box('stone', 0, m.len, 3.1, 3.6, back - 0.1, back + 0.4, BR, true), m.box('metal', 0, m.len, H - 2.1, H - 1.9, back - 0.1, back + 0.5, L(rgb(60, 50, 46)), true);
  // the banking hall behind clear glass, its doors at the lane end
  room(k, m, 0, m.len, 0.15, 3.1, back - 0.1, 7, { floor: rgb(170, 170, 168), wall: rgb(214, 214, 208), ceil: rgb(224, 224, 220), lamps: 'grid' });
  k.detail(() => {
    m.box('inn', 3, m.len - 2, 0.15, 1.2, back - 5.2, back - 4.6, I(rgb(172, 146, 112), 4.6)), m.box('inn', 3, m.len - 2, 2.3, 2.75, back - 6.9, back - 6.8, I(blue, 6.7, 0.5));
    for (let i = 0; i < 7; i++) m.box('inn', 3.4 + i * 1.5, 4.2 + i * 1.5, 0.15, 0.62, back - 2.8, back - 2.2, I(rgb(70, 92, 120), 2.2));
    for (let i = 0; i < 3; i++) m.box('inn', 0.4 + i * 0.85, 1.1 + i * 0.85, 0.15, 1.75, back - 1.4, back - 0.7, I(rgb(190, 194, 198), 0.7, 0.1)), m.box('inn', 0.5 + i * 0.85, 1 + i * 0.85, 1.05, 1.4, back - 0.7, back - 0.68, I(blue, 0.7, 0.8));
  });
  m.pane(0, m.len, 0.15, 3.1, back, 0.22, 1.4), m.frame({ u0: 0, u1: m.len, y0: 0.1, y1: 3.1 }, back - 0.02, 0.07, 0.1, L(rgb(70, 62, 58)), { u: Array.from({ length: 11 }, (_, i) => ((i + 1) * m.len) / 12), y: [2.4] });
  for (const i of [1, 2, 3, 4]) { const q = m.xz((i * m.len) / 5, 0.1); k.tube('metal', q[0], q[1], 0.11, 0.1, H - 1.9, L(rgb(196, 194, 188)), 12); }
  m.box('stone', -0.6, m.len + 0.4, 0, 0.14, back, 0.5, L(rgb(150, 144, 136), 0.6, 0));
  // brick over the glass and the board on it, turning paler to the right
  const t = new Face(k, p[1], p[4]);
  t.wall('stone', 0, t.len, H - 1.9, H, [], BR), k.cap('stone', [p[1], p[4], m.xz(m.len, back), m.xz(0, back)], H - 1.9, IN, true);
  lightbox(t, 0.2, t.len * 0.64, H - 1.6, H - 0.35, 0, 0.3, blue, { day: 0.03, night: 0.5 }), lightbox(t, t.len * 0.64, t.len - 0.2, H - 1.6, H - 0.35, 0, 0.3, rgb(84, 128, 160), { day: 0.03, night: 0.5 });
  t.letters(N('ydp_bankold'), 3.4, H - 1.24, 0.58, { col: PALE, d: 0.3, t: 0.04, day: 0.06, night: 1.1 }), t.letters(N('ydp_bank_br'), 8.4, H - 1.12, 0.32, { col: PALE, d: 0.3, t: 0.03, day: 0.05, night: 0.8 }), t.letters(N('ydp_bank_en'), t.len * 0.82, H - 1.18, 0.42, { col: PALE, d: 0.3, t: 0.03, day: 0.06, night: 0.9 });
  blade(k, l, 0.25, 4.4, 9.4, 0.1, 1.05, blue, (s) => s.letters(N('ydp_bankold'), s.len / 2, 7.9, 0.62, { col: PALE, d: 0.01, t: 0.01, down: 1.3, night: 1 }));
  // the other sides; the front blocks end in a wall across the roof
  const ring = p, side = (a: V2, b: V2, h: number, us: number[]) => small(new Face(k, a, b), us, [5.8, 9], h);
  side(p[5], p[6], H, [6, 9, 12, 15]), side(p[6], p[7], H, []), side(p[7], p[8], H, []), side(p[8], p[9], H, [2, 5, 8, 11, 14, 17]), side(p[9], p[0], H, [2, 6, 10, 14, 18]);
  k.roof('stone', ring, H, 0.8, 0.3, BR, ROOF);
  const q1 = r.xz(0, -7), q2 = r.xz(r.len, -7);
  k.block('stone', [p[4], p[5], q2, q1], H - 0.1, H2, BR);
  k.box('conc', -2584, H - 0.8, 4769, 3.2, 3, 2.6, 0.55, L(rgb(196, 194, 188)));
  k.detail(() => { const g = new Face(k, p[9], p[0]); for (const u of [3, 4.3, 5.6, 9]) cooler(g, u, H - 0.8, -5, true); for (let i = 0; i < 6; i++) { const c = l.xz(0.6 + i * 0.85, 0.75); k.shrub(c[0], 0.3, c[1], 0.55, 70 + i); } });
  l.box('stone', 0.1, l.len - 0.2, 0, 0.35, 0.3, 1.25, L(rgb(156, 150, 142), 0.6, 0));
}

/** The corner shop on the triangle between two lanes: a blue gutter, a white board, a counter window; a welder's next door. */
export function cornerShop(k: Kit) {
  const A: V2 = [-2580.5, 4804.05], B: V2 = [-2571.1, 4801], C: V2 = [-2569.75, 4788.85], D: V2 = [-2581.55, 4802.25];
  const f = new Face(k, A, B), W = f.len, H = 2.95, sky = rgb(82, 134, 156), BL = L(sky), pl = L(rgb(170, 162, 148)), br = L(rgb(136, 84, 66), 0, 0), wood = rgb(120, 78, 58);
  // counter window, door, brick piece with its own window, the welder's shutter
  const win: Hole = { u0: 1.5, u1: 3.5, y0: 0.95, y1: 2.25 }, w2: Hole = { u0: 5.2, u1: 6.4, y0: 0.95, y1: 2.05 };
  f.wall('conc', 0, 3.7, 0, H, [win], BL), f.wall('brick', 4.75, 7, 0, H, [w2], br), f.rect('conc', 3.7, 4.75, 2.25, H, 0, BL), f.rect('conc', 7, W, 2.35, H, 0, L(rgb(146, 122, 102)));
  room(k, f, 0.2, 6.9, 0.1, 2.6, -0.15, 3.2, { floor: rgb(140, 128, 112), wall: rgb(206, 200, 184), ceil: rgb(216, 212, 200), lamps: 'lines' });
  k.detail(() => {
    const R = rng(12), C2 = [rgb(168, 66, 50), rgb(206, 178, 92), rgb(76, 110, 150), rgb(96, 134, 88), rgb(214, 208, 194)];
    for (let j = 0; j < 4; j++) { f.box('inn', 1.2, 6.6, 0.55 + j * 0.45, 0.58 + j * 0.45, -3.3, -3, I(wood, 3)); for (let i = 0; i < 26; i++) f.box('inn', 1.25 + i * 0.205, 1.4 + i * 0.205, 0.58 + j * 0.45, 0.76 + j * 0.45 + R() * 0.14, -3.25, -3.05, I(C2[Math.floor(R() * 5)], 3)); }
    for (let i = 0; i < 12; i++) f.box('inn', 1.6 + i * 0.15, 1.72 + i * 0.15, 0.95, 1.1 + R() * 0.3, -0.5, -0.32, I(C2[Math.floor(R() * 5)], 0.4));
  });
  f.reveal('conc', win, 0.12, BL), f.pane(win.u0, win.u1, win.y0, win.y1, -0.1, 0.12, 1), f.frame(win, -0.12, 0.06, 0.1, L(rgb(176, 178, 176)), { u: [2.5] });
  f.box('metal', 1.4, 3.6, 0.84, 0.94, 0, 0.5, L(rgb(186, 186, 180)), true), f.box('conc', 1.45, 3.55, 0, 0.84, 0, 0.42, L(rgb(140, 62, 52)), true);
  f.reveal('brick', w2, 0.1, br), f.glass(w2.u0, w2.u1, w2.y0, w2.y1, -0.1, { nu: 2, nv: 1, col: rgb(84, 128, 128), line: 0.05, dark: false, use: 2 }), f.frame(w2, -0.1, 0.06, 0.12, L(rgb(142, 104, 78)), { u: [5.8] });
  const door: Hole = { u0: 3.75, u1: 4.7, y0: 0.06, y1: 2.2 };
  f.pane(door.u0, door.u1, 0.8, 2.2, -0.1, 0.2, 1), f.rect('metal', door.u0, door.u1, 0.06, 0.8, -0.1, L(rgb(96, 104, 112))), f.frame(door, -0.12, 0.06, 0.1, L(rgb(58, 64, 70)), { y: [0.8] });
  shutter(f, 7.1, W - 0.05, 0.05, 2.35, -0.08, rgb(74, 124, 162));
  k.detail(() => {
    // painted flowers at the foot of the brick
    const R = rng(8), P = [rgb(196, 92, 110), rgb(214, 170, 92), rgb(196, 122, 150), rgb(92, 132, 70), rgb(76, 116, 62)];
    for (let i = 0; i < 90; i++) { const u = 4.85 + R() * 2.05, y = 0.1 + R() ** 1.6 * 0.95; f.rect('conc', u, u + 0.05 + R() * 0.07, y, y + 0.05 + R() * 0.07, 0.006 + i * 0.0001, L(P[Math.floor(R() * 5)])); }
    for (const u of [4.75, 5.55]) for (let y = 0.3; y < H; y += 0.075) f.box('brick', u - 0.001, u, y, y + 0.01, 0, 0.004, L(rgb(178, 170, 158)));
    // the row of menu cards and two posters
    f.pic('ydp_menu', 1.3, 6.3, 2.3, 2.62, 0.03, 0.15, 0, 'sign'), f.pic('ydp_ramen', 0.62, 1.34, 0.5, 2.1, 0.05, 0.15, 0, 'sign');
  });
  // the gutter along the eaves with its hopper, the board over it
  f.box('metal', -0.35, 7.1, 2.66, 2.9, -0.1, 0.75, BL, true), f.box('metal', -0.5, -0.1, 2.5, 3.02, 0.35, 0.85, BL, true);
  k.detail(() => f.wire('metal', [[-0.3, 2.5, 0.6], [-0.25, 2.1, 0.45], [-0.05, 1.8, 0.12], [-0.05, 0.1, 0.1]], 0.12, BL));
  lightbox(f, 1, 6.8, 2.98, 3.82, 0.15, 0.32, rgb(216, 214, 204), { rim: rgb(120, 126, 130), day: 0.03, night: 0.5 });
  f.letters(N('ydp_shop'), 3.55, 3.13, 0.54, { col: rgb(44, 100, 156), d: 0.32, t: 0.02, day: 0.05, night: 0.5, track: 0.45 });
  f.letters(N('ydp_shop_a'), 6.15, 3.46, 0.2, { col: rgb(44, 100, 156), d: 0.32, t: 0.02, day: 0.05, night: 0.5 }), f.letters(N('ydp_shop_b'), 6.15, 3.12, 0.2, { col: rgb(44, 100, 156), d: 0.32, t: 0.02, day: 0.05, night: 0.5 });
  { const c: V2 = [0.95, 3.72], o = Array.from({ length: 18 }, (_, i) => [c[0] + Math.cos(i * 0.349) * 0.36, c[1] + Math.sin(i * 0.349) * 0.25] as V2); f.plate('face', o, 0.34, 0.37, G(rgb(214, 212, 204), 0.05, 0.6)), f.letters(N('ydp_shop_a'), c[0], c[1] - 0.09, 0.17, { col: rgb(40, 66, 128), d: 0.37, t: 0.01, day: 0.05, night: 0.6 }); }
  lightbox(f, 7.15, W + 0.05, 2.45, 3.3, 0.05, 0.25, rgb(190, 176, 164), { rim: rgb(104, 78, 62), day: 0.03, night: 0.3 });
  f.letters(N('ydp_weld'), 8.6, 2.86, 0.27, { col: rgb(74, 58, 50), d: 0.25, t: 0.02, day: 0.05, night: 0.4 }), f.letters(N('ydp_weld_b'), 8.6, 2.58, 0.15, { col: rgb(120, 48, 42), d: 0.25, t: 0.02, day: 0.05, night: 0.4 });
  // out before it: a drinks machine, a round table on a drum, stools, a bench of planks
  f.box('metal', 0.02, 0.6 + 0.35, 0, 1.85, 0.75, 1.5, L(rgb(188, 190, 188)), true), f.box('metal', 0.72, 0.95, 0.05, 1.8, 1.5, 1.515, BL), f.box('face', 0.1, 0.66, 0.95, 1.7, 1.5, 1.515, G(rgb(206, 204, 176), 0.1, 0.9)), f.box('metal', 0.18, 0.5, 0.35, 0.62, 1.5, 1.52, L(DARK));
  k.detail(() => {
    for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) f.box('metal', 0.14 + i * 0.085, 0.2 + i * 0.085, 1.05 + j * 0.2, 1.17 + j * 0.2, 1.515, 1.53, L([rgb(150, 60, 48), rgb(70, 100, 140), rgb(190, 160, 90)][(i + j) % 3]));
    const t = f.xz(6.6, 1.25); k.tube('metal', t[0], t[1], 0.28, 0, 0.7, L(rgb(170, 168, 160)), 12), k.tube('conc', t[0], t[1], 0.62, 0.7, 0.76, L(rgb(178, 124, 72)), 18);
    f.box('conc', 5.05, 6.7, 0, 0.42, 0.1, 0.6, L(rgb(140, 62, 50)), true);
    for (const [u, d] of [[7.65, 1.35], [8.35, 1.0]]) { for (const [i, j] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) f.box('metal', u + i - 0.02, u + i + 0.02, 0, 0.42, d + j - 0.02, d + j + 0.02, L(rgb(40, 84, 150))); f.box('metal', u - 0.24, u + 0.24, 0.42, 0.46, d - 0.24, d + 0.24, L(rgb(44, 92, 160)), true), f.box('metal', u + 0.2, u + 0.24, 0.46, 0.85, d - 0.22, d + 0.22, L(rgb(44, 92, 160)), true); }
    const b = f.xz(5.6, 1.15); k.tube('metal', b[0], b[1], 0.15, 0, 0.32, L(rgb(206, 178, 62)), 10);
  });
  // sides and the lean roof of tin
  const east = new Face(k, B, C), lane = new Face(k, C, D), w = new Face(k, D, A);
  east.rect('conc', 0, east.len, 0, H, 0, pl), w.rect('conc', 0, w.len, 0, H, 0, BL), lane.wall('conc', 0, lane.len, 0, H, [{ u0: 9, u1: 10.2, y0: 1.2, y1: 2.1 }], pl);
  slider(k, lane, 'conc', { u0: 9, u1: 10.2, y0: 1.2, y1: 2.1 }, 2, pl, rgb(180, 182, 178)), k.detail(() => { for (const u of [3, 5, 13]) cooler(lane, u, 0.1, 0); shutter(lane, 5.8, 8, 0.05, 2.3, 0.02, rgb(128, 132, 132)); });
  const o = inset([A, B, C, D], -0.12);
  k.block('metal', o, H, H + 0.14, L(rgb(112, 118, 120)), true, L(rgb(124, 116, 106), 0, 0.3));
}
