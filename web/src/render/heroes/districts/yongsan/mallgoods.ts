// The goods of the mall over 용산역 in their own shapes, out of the printed sheet (mallprints.ts CELLS) and a few boxes: rows on boards,
// folded clothes, garments on hangers, shoes, books, dishes, figures of a window, and the furniture a photograph is full of.
import { ball, disc, I } from '../../indoors';
import { Face, rgb, rng, shade, type Kit, type RGB, type V2, type V3 } from '../../kit';
import { CELLS, SHEET, type Cell } from './mallprints';

const In = (c: RGB, glow = 0) => I(c, 6, glow);
export const DYE: RGB[] = [rgb(46, 48, 54), rgb(184, 181, 174), rgb(138, 126, 110), rgb(80, 90, 106), rgb(112, 114, 106), rgb(122, 80, 74), rgb(168, 158, 142), rgb(98, 106, 98), rgb(170, 171, 172), rgb(96, 84, 76), rgb(142, 150, 158), rgb(146, 130, 98)];
const WHITE = rgb(190, 189, 184), BLACK = rgb(32, 33, 36), WOOD = rgb(136, 119, 98), STEEL = rgb(150, 153, 155), WARM = rgb(255, 232, 196), ONE: RGB = [1, 1, 1];

type UV = [V2, V2, V2, V2];
/** A part of a picture of the sheet, from a to b of its width (0..1), its lower `lo` cut off. */
export function uvOf(k: Kit, c: Cell, i = 0, a = 0, b = 1, lo = 0): UV {
  const s = k.page.at('yongsan_i_sheet'), [x, y, w, h] = CELLS[c][i % CELLS[c].length], U = (q: number) => s.u0 + ((s.u1 - s.u0) * (x + 0.6 + q * (w - 1.2))) / SHEET[0], W = (q: number) => s.v1 - ((s.v1 - s.v0) * (y + 0.6 + q * (h - 1.2))) / SHEET[1];
  return [[U(a), W(1 - lo)], [U(b), W(1 - lo)], [U(b), W(0)], [U(a), W(0)]];
}
/** A picture of the sheet on four corners (foot left, foot right, head right, head left). */
export const card = (k: Kit, p: [V3, V3, V3, V3], c: Cell, i = 0, glow = 0, col: RGB = ONE, a = 0, b = 1) => k.quad('pic', p[0], p[1], p[2], p[3], { col, aux: [glow, 6, 1] }, uvOf(k, c, i, a, b));
/** The same flat on a wall. */
export const flat = (f: Face, c: Cell, i: number, u0: number, u1: number, y0: number, y1: number, d: number, glow = 0, col: RGB = ONE, a = 0, b = 1) => card(f.k, [f.at(u0, y0, d), f.at(u1, y0, d), f.at(u1, y1, d), f.at(u0, y1, d)], c, i, glow, col, a, b);
/** A picture set side by side along a wall, `span` metres each. */
export function along(f: Face, c: Cell, i: number, u0: number, u1: number, y0: number, y1: number, d: number, span: number, from = 0, glow = 0, col: RGB = ONE) {
  let u = u0, a = from % 1;
  while (u < u1 - 0.01) { const w = Math.min((1 - a) * span, u1 - u); flat(f, c, i, u, u + w, y0, y1, d, glow, col, a, a + w / span); u += w; a = 0; }
}
/** A wall covered with a picture, tiles of w by h. */
export function tiles(f: Face, c: Cell, u0: number, u1: number, y0: number, y1: number, d: number, w: number, h: number, glow = 0, col: RGB = ONE) {
  for (let y = y0; y < y1 - 0.01; y += h) for (let u = u0; u < u1 - 0.01; u += w) { const a = Math.min(1, (u1 - u) / w), b = Math.min(1, (y1 - y) / h), q = uvOf(f.k, c, 0, 0, a, 1 - b); f.k.quad('pic', f.at(u, y, d), f.at(u + a * w, y, d), f.at(u + a * w, y + b * h, d), f.at(u, y + b * h, d), { col, aux: [glow, 6, 1] }, [q[0], q[1], q[2], q[3]]); }
}

/** A box of five sides from v0 (front) to v1 behind the wall's line. */
export const slab = (f: Face, u0: number, u1: number, y0: number, y1: number, v0: number, v1: number, c: RGB, glow = 0, back = false) => f.box('inn', u0, u1, y0, y1, -v1, -v0, In(c, glow), back);
const top = (f: Face, u0: number, u1: number, y: number, v0: number, v1: number, c: RGB, glow = 0) => f.k.quad('inn', f.at(u0, y, -v0), f.at(u1, y, -v0), f.at(u1, y, -v1), f.at(u0, y, -v1), In(c, glow));

export type Ware = 'boxes' | 'figs' | 'plush' | 'spine' | 'cover' | 'packs' | 'fold' | 'mix';
/** One board of goods: the board's edge and top, what stands on it (front at v, `dp` deep), prices along the edge. */
export function board(f: Face, u0: number, u1: number, y: number, h: number, v: number, dp: number, w: Ware, seed: number, glow = 0.1, plank: RGB = WHITE, price = true) {
  const R = rng(seed), k = f.k, W = u1 - u0;
  f.rect('inn', u0, u1, y - 0.03, y, -v, In(plank, 0.1)), top(f, u0, u1, y, v, v + dp, shade(plank, 0.92));
  if (price) for (let u = u0 + 0.06; u < u1 - 0.1; u += 0.42) f.rect('inn', u, u + 0.07, y - 0.028, y - 0.002, -v + 0.004, In(rgb(206, 204, 196), 0.2));
  const from = Math.floor(R() * 5) / 5;
  if (w === 'boxes' || w === 'mix') { const t = Math.min(h * 0.88, 0.3), i = R() < 0.5 ? 0 : 1, n = h > 0.5 ? 2 : 1; along(f, 'boxes', i, u0 + 0.02, u1 - 0.02, y, y + t, -v - 0.03, t * 7.2, from, glow), top(f, u0 + 0.02, u1 - 0.02, y + t, v + 0.03, v + dp, rgb(120, 126, 134), 0.03); if (n > 1) along(f, 'boxes', 1 - i, u0 + 0.1, u1 - 0.1, y + t, y + t * 1.8, -v - 0.1, t * 5.8, from + 0.2, glow), top(f, u0 + 0.1, u1 - 0.1, y + t * 1.8, v + 0.1, v + dp, rgb(120, 126, 134), 0.03); }
  else if (w === 'figs') { for (const e of [0.75, 0.3]) along(f, 'figs', Math.floor(R() * 2), u0 + 0.02, u1 - 0.02, y, y + h * (e > 0.5 ? 0.92 : 0.8), -v - dp * e, h * 6.6, Math.floor(R() * 10) / 11, glow, e > 0.5 ? [0.72, 0.72, 0.74] : ONE); }
  else if (w === 'plush') { for (const e of [0.7, 0.25]) along(f, 'plush', 0, u0 + 0.03, u1 - 0.03, y, y + h * 0.84, -v - dp * e, h * 4.7, Math.floor(R() * 6) / 6, glow, e > 0.5 ? [0.66, 0.66, 0.66] : ONE); }
  else if (w === 'spine') along(f, 'spine', R() < 0.5 ? 0 : 1, u0 + 0.01, u1 - 0.01, y, y + h * 0.86, -v - 0.05, h * 8.4, R(), glow);
  else if (w === 'cover') { const q = h * 0.62; let u = u0 + 0.04; while (u < u1 - q) { const c = Math.floor(R() * 8), n = R() < 0.4 ? 2 : 1; for (let i = 0; i < n && u < u1 - q; i++) { const a = y + 0.005; card(k, [f.at(u, a, -v - 0.03), f.at(u + q, a, -v - 0.03), f.at(u + q, a + h * 0.84, -v - 0.1), f.at(u, a + h * 0.84, -v - 0.1)], 'cover', c, glow); u += q + 0.03; } } }
  else if (w === 'packs') along(f, 'packs', 0, u0 + 0.02, u1 - 0.02, y + 0.01, y + h * 0.95, -v - 0.06, h * 2.5, R(), glow);
  else for (let u = u0 + 0.05; u < u1 - 0.3; u += 0.37) pile(f, u, v + 0.03, y, Math.min(h * 0.75, 0.1 + R() * 0.2), DYE[Math.floor(R() * 12)], 0.32, Math.min(0.3, dp - 0.04));
  void W;
}
/** Folded clothes one on the other: their folds to the front and the sides. */
export function pile(f: Face, u: number, v: number, y: number, h: number, c: RGB, w = 0.32, d = 0.27) {
  const k = f.k, col = shade(c, 1.12);
  flat(f, 'fold', 0, u, u + w, y, y + h, -v, 0.03, col), card(k, [f.at(u, y, -v - d), f.at(u, y, -v), f.at(u, y + h, -v), f.at(u, y + h, -v - d)], 'fold', 0, 0.02, col), card(k, [f.at(u + w, y, -v), f.at(u + w, y, -v - d), f.at(u + w, y + h, -v - d), f.at(u + w, y + h, -v)], 'fold', 0, 0.02, col);
  top(f, u, u + w, y + h, v, v + d, c), top(f, u + w * 0.34, u + w * 0.66, y + h + 0.006, v, v + d * 0.45, shade(c, 1.2));
}
/** What of the sheet hangs how long (share of its card's height), its width over the height. */
const LONG = [0.72, 0.8, 1, 0.75, 0.75, 1, 0.7, 0.77];
/** Clothes close together on a rail at y along u: each its two edges and its broad side, which one sees from the end. */
export function hung(f: Face, u0: number, u1: number, y: number, v: number, seed: number, len = 1.08, glow = 0.02, wall = false) {
  const R = rng(seed), k = f.k; let c = DYE[Math.floor(R() * 12)], i = Math.floor(R() * 8), n = 4 + R() * 6;
  for (let u = u0; u < u1; u += (wall ? 0.19 : 0.135) + R() * 0.034) {
    if (--n < 0) { (c = DYE[Math.floor(R() * 12)]), (i = Math.floor(R() * 8)), (n = 3 + R() * 7); if (R() < 0.25) { u += 0.22; continue; } }
    const H = len * (0.94 + R() * 0.1), L = H * LONG[i], t = y - 0.05, q = 0.26, col = shade(c, 0.9 + R() * 0.25), l = In(col, glow), w = wall ? 0.12 : 0.09;
    card(k, [f.at(u + 0.04, t - H, -v - q), f.at(u + 0.04, t - H, -v + q), f.at(u + 0.04, t, -v + q), f.at(u + 0.04, t, -v - q)], 'wear', i, glow, col);
    for (const e of wall ? [-1] : [-1, 1]) { const s = 0.155 * e; k.quad('inn', f.at(u, t - L, -v - s), f.at(u + w, t - L, -v - s), f.at(u + w, t - 0.1, -v - s * 1.02), f.at(u, t - 0.1, -v - s * 1.02), l), k.quad('inn', f.at(u, t - 0.1, -v - s * 1.02), f.at(u + w, t - 0.1, -v - s * 1.02), f.at(u + w * 0.7, t - 0.02, -v), f.at(u + w * 0.3, t - 0.02, -v), In(shade(col, 1.1), glow)); }
  }
}
/** One piece shown broad on a hanger from a hook, facing out. */
export function shown(f: Face, u: number, y: number, v: number, c: RGB, i: number, h = 1.1) {
  const w = h * 0.26; flat(f, 'wear', i, u - w, u + w, y - h, y, -v, 0.06, c), f.wire('inn', [[u - 0.17, y - 0.09, -v - 0.01], [u, y - 0.01, -v - 0.01], [u + 0.17, y - 0.09, -v - 0.01]], 0.014, In(WOOD));
}
/** A shoe, its toe to the front. */
export function shoe(f: Face, u: number, v: number, y: number, c: RGB) {
  const k = f.k, l = In(c), s = In(rgb(192, 190, 184)), a = 0.045, P = (x: number, h: number, d: number) => f.at(u + x, y + h, -v - d);
  for (const e of [-1, 1]) k.quad('inn', P(e * a, 0, 0), P(e * a, 0, 0.27), P(e * a, 0.03, 0.27), P(e * a, 0.03, 0), s), k.quad('inn', P(e * a, 0.03, 0), P(e * a, 0.03, 0.27), P(e * a * 0.8, 0.11, 0.26), P(e * a * 0.8, 0.055, 0.06), l);
  k.quad('inn', P(-a, 0, 0), P(a, 0, 0), P(a * 0.9, 0.055, 0.03), P(-a * 0.9, 0.055, 0.03), s), k.quad('inn', P(-a * 0.9, 0.055, 0.02), P(a * 0.9, 0.055, 0.02), P(a * 0.8, 0.11, 0.17), P(-a * 0.8, 0.11, 0.17), l), k.quad('inn', P(-a * 0.8, 0.11, 0.17), P(a * 0.8, 0.11, 0.17), P(a * 0.8, 0.12, 0.26), P(-a * 0.8, 0.12, 0.26), In(shade(c, 0.5)));
}
export const pair = (f: Face, u: number, v: number, y: number, c: RGB) => (shoe(f, u, v, y, c), shoe(f, u + 0.12, v + 0.02, y, c));
/** A book lying, its cover up: n of them. */
export function lying(f: Face, u: number, v: number, y: number, n: number, i: number, w = 0.15) {
  const k = f.k, h = n * 0.022, d = w * 1.42; slab(f, u, u + w, y, y + h, v, v + d, rgb(172, 166, 152)), card(k, [f.at(u, y + h + 0.004, -v), f.at(u + w, y + h + 0.004, -v), f.at(u + w, y + h + 0.004, -v - d), f.at(u, y + h + 0.004, -v - d)], 'cover', i, 0.06);
}
/** A book standing on a little stand, leaning back. */
export const leaning = (f: Face, u: number, v: number, y: number, i: number, w = 0.16) => { card(f.k, [f.at(u, y, -v), f.at(u + w, y, -v), f.at(u + w, y + w * 1.42, -v - 0.07), f.at(u, y + w * 1.42, -v - 0.07)], 'cover', i, 0.1), f.k.quad('inn', f.at(u + w, y, -v - 0.1), f.at(u, y, -v - 0.1), f.at(u, y + w * 1.4, -v - 0.08), f.at(u + w, y + w * 1.4, -v - 0.08), In(rgb(196, 194, 186))); };
/** A tray with a dish seen from above, a small bowl, a cup. */
export function meal(f: Face, u: number, v: number, y: number, i: number, turn = 1) {
  const p = (a: number, b: number, h: number): V3 => f.at(u + a, y + h, -v - b * turn), c = [rgb(150, 52, 48), rgb(70, 54, 44), rgb(52, 56, 60)][i % 3];
  f.k.box('inn', ...p(0, 0, 0), 0.21, 0.015, 0.15, Math.atan2(f.n[0], f.n[1]), In(c)); const q = 0.115, m = p(-0.06, 0, 0.055);
  disc(f.k, [m[0], m[1] - 0.006, m[2]], q, In(rgb(190, 186, 176)), 8), card(f.k, [p(-0.06 - q, -q, 0.06), p(-0.06 + q, -q, 0.06), p(-0.06 + q, q, 0.06), p(-0.06 - q, q, 0.06)], 'dish', i, 0.12); const s = p(0.13, 0.05, 0.03); f.k.tube('inn', s[0], s[2], 0.035, s[1] - 0.015, s[1] + 0.07, In(i % 2 ? rgb(176, 120, 80) : rgb(186, 190, 188)), 5);
}
/** A figure of a shop window: an egg for a head, no face, a skirt or trousers, standing on a plate. */
export function manne(k: Kit, p: V2, y: number, yaw: number, seed: number, glow = 0.06) {
  const R = rng(seed), C = Math.cos(yaw), S = Math.sin(yaw), a = DYE[Math.floor(R() * 12)], b = DYE[Math.floor(R() * 12)], skin = In(rgb(188, 186, 180), glow), up = In(a, glow), dn = In(b, glow), skirt = R() < 0.4, at = (x: number, h: number, z: number): V3 => [p[0] + x * C + z * S, y + h, p[1] - x * S + z * C];
  const ring = (cx: number, r: [number, number, number][], l: ReturnType<typeof In>, n = 8) => { for (let j = 0; j + 1 < r.length; j++) for (let i = 0; i < n; i++) { const q = (e: number, m: number): V3 => { const t = (e / n) * 6.2832; return at(cx + Math.cos(t) * r[m][1], r[m][0], Math.sin(t) * r[m][2]); }; k.quad('inn', q(i + 1, j), q(i, j), q(i, j + 1), q(i + 1, j + 1), l); } };
  const z = at(0, 0, 0); k.tube('inn', z[0], z[2], 0.17, y, y + 0.02, In(STEEL), 10);
  for (const e of [-0.085, 0.085]) ring(e, [[0.02, 0.05, 0.07], [0.1, 0.045, 0.05], [0.5, 0.062, 0.065], [0.92, 0.085, 0.095]], skirt ? skin : dn, 6);
  if (skirt) ring(0, [[0.46, 0.24, 0.2], [0.98, 0.13, 0.11]], dn); ring(0, [[0.86, 0.165, 0.12], [1.06, 0.13, 0.1], [1.3, 0.175, 0.12], [1.43, 0.17, 0.09], [1.48, 0.06, 0.055]], up), ring(0, [[1.46, 0.05, 0.05], [1.58, 0.045, 0.05]], skin, 6);
  ball(k, 'inn', at(0, 1.67, 0.01), 0.088, skin, 8, 1.3); const bend = R() < 0.5 ? 0.1 : 0; for (const e of [-1, 1]) k.bar('inn', at(e * 0.2, 1.4, 0), at(e * 0.25, 1.12, -0.03), 0.085, 0.085, up), k.bar('inn', at(e * 0.25, 1.12, -0.03), at(e * (0.22 - bend), 0.86 + bend, 0.1 + bend * 0.5), 0.06, 0.06, R() < 0.6 ? up : skin);
  if (R() < 0.5) { const m = at(0.27, 0.72, 0.1); k.box('inn', m[0], y + 0.5, m[2], 0.13, 0.24, 0.05, yaw, In(shade(DYE[Math.floor(R() * 12)], 0.9))), k.bar('inn', at(0.18, 0.74, 0.1), at(0.22, 0.88, 0.1), 0.012, 0.012, In(BLACK)), k.bar('inn', at(0.36, 0.74, 0.1), at(0.24, 0.88, 0.1), 0.012, 0.012, In(BLACK)); }
}
/** Leaves indoors: the page's shrub on crossed cards, lit by the room (the kit's own are lit by the sky). */
export function bush(k: Kit, x: number, y: number, z: number, r: number, seed: number) {
  const s = k.page.at('shrub'), R = rng(seed), n = r > 0.5 ? 6 : 4; for (let i = 0; i < n; i++) { const a = (i * Math.PI) / n + R() * 0.6, o = i < 3 ? 0 : r * 0.3, w = r * (i < 3 ? 1 : 0.7), h = r * (i < 3 ? 1.55 : 1.2), C = Math.cos(a), S = Math.sin(a), cx = x + Math.cos(i * 2.4) * o, cz = z + Math.sin(i * 2.4) * o, q = 1.9 + R() * 0.9, b = y + (i < 3 ? 0 : r * 0.25 * R()); k.quad('pic', [cx - C * w, b, cz - S * w], [cx + C * w, b, cz + S * w], [cx + C * w, b + h, cz + S * w], [cx - C * w, b + h, cz - S * w], { col: [q * 0.92, q, q * 0.85], aux: [0.08, 6, 1] }, [[s.u0, s.v0], [s.u1, s.v0], [s.u1, s.v1], [s.u0, s.v1]]); }
}
/** A frame with a picture of the sheet, lit from within. */
export function poster(f: Face, u: number, y: number, w: number, i: number, d = 0, glow = 0.7, rim: RGB = BLACK) { const h = w * 1.476; f.box('inn', u - w / 2 - 0.05, u + w / 2 + 0.05, y - 0.05, y + h + 0.05, d, d + 0.05, In(rim)), flat(f, 'post', i, u - w / 2, u + w / 2, y, y + h, d + 0.056, glow); }

/** The further furniture of the floors (mallplan.ts Kind), each on its rectangle: f its front, W by D, h high, y the floor, g its variety. */
export function furnish(kind: string, f: Face, W: number, D: number, h: number, y: number, g: number, seed: number, who: (u: number, v: number, turn: number, sits?: boolean, up?: number) => void): boolean {
  const k = f.k, R = rng(seed * 31 + 7), back = new Face(k, f.xz(W, -D), f.xz(0, -D)), box = (u0: number, u1: number, y0: number, y1: number, v0: number, v1: number, c: RGB, glow = 0, b = true) => slab(f, u0, u1, y + y0, y + y1, v0, v1, c, glow, b), yaw = Math.atan2(f.n[0], f.n[1]), at = (u: number, v: number, q: number): V3 => f.at(u, y + q, -v);
  const ends = [f, new Face(k, f.xz(W, 0), f.xz(W, -D)), back, new Face(k, f.xz(0, -D), f.xz(0, 0))];
  switch (kind) {
    case 'clad': { // a pillar boxed in, as makers of goods have them: its name's board above, pictures in frames; red: a curved one with a screen
      const c = [rgb(192, 191, 187), rgb(142, 46, 46), rgb(58, 82, 128), rgb(168, 138, 74), rgb(80, 72, 63)][g % 5];
      if (g === 4) { for (const e of ends) { for (let u = 0; u < e.len - 0.05; u += e.len / 5) e.box('inn', u + 0.01, u + e.len / 5 - 0.01, y, y + 9.4, 0, 0.03 + 0.03 * R(), In(shade(c, 0.75 + R() * 0.4))); const m = e.len / 2; e.box('inn', m - 0.05, m + 0.05, y + 2.1, y + 2.2, 0, 0.16, In(BLACK)), e.box('inn', m - 0.04, m + 0.04, y + 2.2, y + 2.42, 0.06, 0.14, In(WARM, 3)); } break; }
      for (const [i, e] of ends.entries()) { e.rect('inn', 0, e.len, y, y + h, 0, In(c, 0.05)), e.box('inn', 0, e.len, y, y + 0.12, 0, 0.02, In(shade(c, 0.5))); const m = e.len / 2, w = Math.min(0.8, e.len - 0.3); if (g === 1 && i % 2 === 0) e.box('inn', 0.08, e.len - 0.08, y + 1.05, y + 2.35, 0, 0.05, In(BLACK)), flat(e, 'folk', 0, 0.12, e.len - 0.12, y + 1.1, y + 2.3, 0.056, 1); else poster(e, m, y + 0.8, w, (i * 2 + seed) % 6, 0, 0.8); e.box('inn', m - 0.34, m + 0.34, y + 2.6, y + 2.84, 0, 0.03, In(g ? rgb(206, 202, 192) : BLACK, 0.3)), flat(e, g === 1 ? 'way' : 'name', g === 1 ? 1 : 0, m - 0.32, m + 0.32, y + 2.62, y + 2.82, 0.035, 0.5); }
      for (const e of ends) e.box('inn', 0, e.len, y + h - 0.05, y + h, 0, 0.04, In(WARM, 1.5)); break;
    }
    case 'totem': box(0, W, 0, 0.06, -0.06, D + 0.06, BLACK), box(0, W, 0.06, h, 0, D, BLACK); for (const e of [f, back]) flat(e, 'post', g >= 10 ? g - 10 : (seed + g) % 6, 0.06, W - 0.06, y + 0.42, y + h - 0.12, 0.006, 1), flat(e, 'way', seed % 3, 0.06, W - 0.06, y + 0.2, y + 0.36, 0.006, 0.6); break;
    case 'stand': // a board on a foot, a notice in an easel
      box(W * 0.1, W * 0.9, 0, 0.03, 0, D, BLACK), box(W / 2 - 0.015, W / 2 + 0.015, 0, h * 0.5, D / 2 - 0.01, D / 2 + 0.01, STEEL), box(0, W, h * 0.36, h, D / 2 - 0.02, D / 2 + 0.02, rgb(70, 70, 72)); for (const e of [f, back]) flat(e, 'post', (seed + g) % 6, 0.02, W - 0.02, y + h * 0.37, y + h - 0.02, -D / 2 + 0.03, 0.25); break;
    case 'rope': { // posts with a belt between them
      const n = Math.max(1, Math.round(W / 1.5)), c = g === 1 ? rgb(182, 180, 174) : g === 2 ? rgb(176, 142, 70) : BLACK, b = [rgb(52, 76, 126), rgb(146, 48, 50), rgb(46, 47, 50)][g % 3];
      for (let i = 0; i <= n; i++) { const p = f.xz((W * i) / n, -D / 2); k.tube('inn', p[0], p[1], 0.15, y, y + 0.025, In(BLACK), 10), k.tube('inn', p[0], p[1], 0.028, y + 0.02, y + h, In(c), 6); if (i < n) { const a = (W * i) / n, e = (W * (i + 1)) / n, m = (a + e) / 2; for (const [p0, p1, q0, q1] of [[a, m, h - 0.05, h - 0.11], [m, e, h - 0.11, h - 0.05]]) k.quad('inn', at(p0, D / 2, q0 - 0.05), at(p1, D / 2, q1 - 0.05), at(p1, D / 2, q1), at(p0, D / 2, q0), In(b, 0.05)); } } break;
    }
    case 'gate': for (const u of [0.03, W - 0.03]) box(u - 0.03, u + 0.03, 0, h, 0, D, g ? rgb(88, 92, 158) : rgb(190, 190, 186), g ? 0.5 : 0.1); box(0, W, h - 0.06, h, 0, D, rgb(190, 190, 186)), box(0, W, 0, 0.08, 0, D, rgb(120, 122, 124)), box(0, W, 0.72, 0.76, 0.02, D - 0.02, rgb(190, 190, 186)), f.pane(0.05, W - 0.05, y + 0.1, y + h - 0.08, -D / 2, 0.05, 0.6); break;
    case 'bin': { const n = Math.max(1, Math.round(W / 0.5)), w = W / n; for (let i = 0; i < n; i++) box(i * w + 0.01, (i + 1) * w - 0.01, 0, h, 0, D, rgb(70, 72, 76)), box(i * w + 0.08, (i + 1) * w - 0.08, h * 0.66, h * 0.86, -0.005, 0.01, rgb(20, 20, 22)), box(i * w + 0.1, (i + 1) * w - 0.1, h * 0.9, h * 0.96, -0.008, 0.01, [rgb(90, 130, 96), rgb(76, 110, 150), rgb(170, 130, 70)][i % 3], 0.4); break; }
    case 'isle': case 'tower': { // a round table in tiers with boxes and cards; a narrow tower of goods in tiers on a coloured foot
      if (kind === 'tower') {
        const c = [rgb(184, 138, 66), rgb(70, 132, 136), rgb(178, 168, 74), rgb(146, 50, 50)][g % 4], n = 4, w0 = Math.min(W, D); box(0, W, 0, 0.42, 0, D, c), box(W * 0.36, W * 0.38, 0.05, 0.38, -0.004, 0, shade(c, 0.6));
        for (let i = 0; i < n; i++) { const e = (i * w0 * 0.3) / n, a = y + 0.44 + i * ((h - 0.44) / n), t = (h - 0.44) / n; slab(f, e, W - e, a - 0.02, a + 0.02, e, D - e, WHITE, 0.1, true); for (const [j, q] of [[0, f], [2, back], [1, ends[1]], [3, ends[3]]] as [number, Face][]) along(q, i === 3 ? 'cover' : (i + j) % 3 === 1 ? 'packs' : 'boxes', (i + j + seed) % 2, e + 0.03, q.len - e - 0.03, a + 0.02, a + t * 0.84, -e - 0.05, i === 3 ? 0.22 : (i + j) % 3 === 1 ? t * 2.4 : t * 6, 0.2 * ((i + seed) % 5), 0.12); }
        slab(f, W * 0.3, W * 0.7, y + h - 0.02, y + h, D * 0.3, D * 0.7, WHITE, 0.1); flat(f, 'sale', 0, W / 2 - 0.13, W / 2 + 0.13, y + h, y + h + 0.28, -D / 2, 0.5), flat(back, 'sale', 0, W / 2 - 0.13, W / 2 + 0.13, y + h, y + h + 0.28, -D / 2 + 0.01, 0.5); break;
      }
      const c = f.xz(W / 2, -D / 2), rx = W / 2, rz = D / 2, n = 20, P = (i: number, e: number, q: number): V3 => at(W / 2 + Math.cos((i / n) * 6.2832) * (rx - e), D / 2 + Math.sin((i / n) * 6.2832) * (rz - e), q), turn = (e: number, a: number, b: number, l: RGB, gl = 0) => { for (let i = 0; i < n; i++) k.quad('inn', P(i, e, a), P(i + 1, e, a), P(i + 1, e, b), P(i, e, b), In(l, gl)); }, lid = (e: number, d: number, q: number, l: RGB) => { for (let i = 0; i < n; i++) k.quad('inn', P(i, e, q), P(i + 1, e, q), P(i + 1, d, q), P(i, d, q), In(l, 0.05)); }; void c;
      const cart = rgb(158, 124, 90); turn(0.1, 0, 0.1, rgb(120, 120, 118)), turn(0, 0.1, 0.16, WHITE), lid(0, 0.7, 0.16, WHITE), turn(0, 0.52, 0.58, WHITE), lid(0, 0.9, 0.58, WHITE), turn(0.62, 0.16, 0.52, rgb(140, 138, 134)), turn(0.75, 0.9, 0.95, WHITE), lid(0.75, rx, 0.95, WHITE);
      for (let i = 0; i < n; i++) for (const [q, e, t] of [[0.16, 0.06, 0.28], [0.58, 0.1, 0.26]]) { if (R() < 0.12) continue; const a = i + 0.1, b = i + 0.86, H = t + R() * 0.06, l = shade(cart, 0.85 + R() * 0.3); const m = (j: number, s: number, z: number) => P(j, s, z); if ((i + seed) % 5 < 2) card(k, [m(a, e, q), m(b, e, q), m(b, e, q + H), m(a, e, q + H)], 'boxes', i % 2, 0.1, ONE, (i % 5) / 5, (i % 5) / 5 + 0.2); else k.quad('inn', m(a, e, q), m(b, e, q), m(b, e, q + H), m(a, e, q + H), In(l)), k.quad('inn', m(a + 0.3, e - 0.004, q + H * 0.3), m(b - 0.2, e - 0.004, q + H * 0.3), m(b - 0.2, e - 0.004, q + H * 0.55), m(a + 0.3, e - 0.004, q + H * 0.55), In(rgb(198, 194, 184))); k.quad('inn', m(a, e, q + H), m(b, e, q + H), m(b, e + 0.36, q + H), m(a, e + 0.36, q + H), In(shade(l, 1.08))); for (const j of [a, b]) k.quad('inn', m(j, e, q), m(j, e + 0.36, q), m(j, e + 0.36, q + H), m(j, e, q + H), In(shade(l, 0.8))); }
      for (let i = 0; i < 4; i++) { const u = W / 2 + (i - 1.5) * 0.44, w = W - u; flat(f, 'sale', 0, u - 0.17, u + 0.17, y + 1.12, y + 1.5, -D / 2 + 0.015, 0.6), flat(back, 'sale', 0, w - 0.17, w + 0.17, y + 1.12, y + 1.5, -D / 2 + 0.015, 0.6), box(u - 0.012, u + 0.012, 0.95, 1.14, D / 2 - 0.012, D / 2 + 0.012, rgb(184, 148, 70)); } for (let i = 0; i < 7; i++) { const q = P(i * 2.9, 1.05, 0.95); ball(k, 'inn', [q[0], q[1] + 0.1, q[2]], 0.11, In(DYE[(i * 5) % 12]), 6, 0.9); } break;
    }
    case 'tiers': { // two boards in a lozenge lit from under, books on little stands all round, a screen or a poster on the third
      const P = (a: number, e: number, q: number): V3 => { const t = (a * Math.PI) / 2, s = 1 - e; return at(W / 2 + Math.sin(t) * (W / 2) * s, D / 2 - Math.cos(t) * (D / 2) * s, q); }, wd = rgb(140, 122, 98);
      for (const [e, a, b] of [[0, 0.02, 0.1], [0.06, 0.48, 0.54], [0.12, 0.88, 0.95]]) for (let i = 0; i < 4; i++) k.quad('inn', P(i, e, a), P(i + 1, e, a), P(i + 1, e, b), P(i, e, b), In(wd)), k.tri('inn', P(i, e, b), P(i + 1, e, b), at(W / 2, D / 2, b), In(shade(wd, 1.06))), i % 1 || k.quad('inn', P(i, e + 0.4, b), P(i + 1, e + 0.4, b), P(i + 1, e + 0.4, b + 0.36), P(i, e + 0.4, b + 0.36), In(rgb(196, 182, 150), a < 0.8 ? 0.45 : 0));
      for (let i = 0; i < 4; i++) for (const [e, q] of [[0.08, 0.1], [0.14, 0.54]]) for (let j = 0; j < 4; j++) { const s = P(i, e, q), m = P(i + 1, e, q), t = 0.1 + j * 0.215, A: V2 = [s[0] + (m[0] - s[0]) * t, s[2] + (m[2] - s[2]) * t], l = Math.hypot(m[0] - s[0], m[2] - s[2]), x: V2 = [(m[0] - s[0]) / l, (m[2] - s[2]) / l], F = new Face(k, A, [A[0] + x[0], A[1] + x[1]]); leaning(F, 0, 0.02, s[1], (i * 3 + j * 2 + seed + (q > 0.3 ? 3 : 0)) % 8, 0.17); }
      for (let i = 0; i < 6; i++) lying(f, W / 2 - 0.42 + (i % 3) * 0.3, D / 2 - 0.25 + Math.floor(i / 3) * 0.28, y + 0.95, 3 + Math.floor(R() * 7), (i + seed) % 8);
      if (g) box(W / 2 - 0.02, W / 2 + 0.02, 0.95, 1.3, D / 2 - 0.02, D / 2 + 0.02, BLACK), box(W / 2 - 0.5, W / 2 + 0.5, 1.28, 1.6, D / 2 - 0.02, D / 2 + 0.03, BLACK), flat(f, 'name', 2, W / 2 - 0.42, W / 2 + 0.42, y + 1.3, y + 1.58, -D / 2 + 0.025, 1), flat(back, 'name', 2, W / 2 - 0.42, W / 2 + 0.42, y + 1.3, y + 1.58, -D / 2 + 0.035, 1);
      else for (const e of [f, back]) flat(e, 'post', (seed + 2) % 6, W / 2 - 0.25, W / 2 + 0.25, y + 1.2, y + 1.94, -D / 2 + (e === f ? 0.01 : 0.02), 0.4); break;
    }
    case 'mascot': { // a cat in a stationmaster's cap looks out of a great pot on a red platform, boxes round it
      const c = f.xz(W / 2, -D / 2), T = (r: number, a: number, b: number, l: RGB, n = 20, gl = 0.06) => k.tube('inn', c[0], c[1], r, y + a, y + b, In(l, gl), n), O = rgb(184, 122, 68), J = rgb(48, 66, 104), CR = rgb(202, 190, 168), p = (u: number, v: number, q: number): V3 => at(W / 2 + u, D / 2 + v, q);
      box(0, W, 0, 0.12, 0, D, rgb(154, 52, 46)), box(0.1, W - 0.1, 0.12, 0.2, 0.1, D - 0.1, rgb(170, 62, 54)), T(0.66, 0.2, 1.02, rgb(44, 108, 84)), T(0.8, 1, 1.32, rgb(54, 124, 96)), T(0.64, 1.321, 1.322, rgb(20, 42, 36), 20, 0);
      ball(k, 'inn', p(0, 0, 1.5), 0.46, In(J, 0.06), 12, 1.05), ball(k, 'inn', p(0, 0, 2.2), 0.5, In(O, 0.06), 14, 0.9), ball(k, 'inn', p(0, -0.34, 2.08), 0.25, In(CR, 0.06), 10, 0.72), ball(k, 'inn', p(0, -0.59, 2.15), 0.05, In(rgb(120, 62, 58)), 6);
      for (const e of [-1, 1]) { ball(k, 'inn', p(e * 0.2, -0.43, 2.3), 0.085, In(rgb(206, 204, 196), 0.1), 8, 1.3), ball(k, 'inn', p(e * 0.19, -0.5, 2.3), 0.045, In(rgb(28, 30, 36)), 6, 1.3), k.tri('inn', p(e * 0.16, 0, 2.58), p(e * 0.47, 0, 2.42), p(e * 0.44, 0, 2.86), In(O)), k.bar('inn', p(e * 0.46, -0.1, 1.72), p(e * 0.52, -0.62, 1.4), 0.2, 0.2, In(J)), ball(k, 'inn', p(e * 0.5, -0.66, 1.42), 0.14, In(rgb(202, 200, 194)), 8); for (const q of [2.06, 2.13]) k.bar('inn', p(e * 0.2, -0.52, q), p(e * 0.56, -0.42, q + 0.03), 0.012, 0.012, In(rgb(70, 54, 44))); }
      { const q = p(0, 0.02, 2.55); k.tube('inn', q[0], q[2], 0.4, q[1], q[1] + 0.13, In(rgb(150, 46, 44), 0.06), 14), k.tube('inn', q[0], q[2], 0.47, q[1] + 0.13, q[1] + 0.26, In(J, 0.06), 14), ball(k, 'inn', p(0, -0.44, 2.68), 0.07, In(rgb(190, 156, 74), 0.2), 8), k.quad('inn', p(-0.3, -0.28, 2.55), p(0.3, -0.28, 2.55), p(0.2, -0.6, 2.5), p(-0.2, -0.6, 2.5), In(BLACK)); }
      for (const [u, v, w, i] of [[0.25, 0.2, 0.5, 0], [W - 0.8, 0.16, 0.56, 1], [0.2, D - 0.5, 0.46, 1]]) slab(f, u, u + w, y + 0.2, y + 0.2 + w * 0.7, v, v + 0.24, rgb(188, 186, 180)), flat(f, 'boxes', i, u, u + w, y + 0.2, y + 0.2 + w * 0.7, -v + 0.005, 0.15, ONE, 0.2 * i, 0.2 * i + 0.2);
      break;
    }
    case 'kart': { // a red counter on wheels with consoles to try, its sign
      const c = [rgb(158, 48, 42), rgb(52, 80, 132), rgb(190, 188, 182)][g % 3]; for (const u of [0.12, W - 0.12]) box(u - 0.04, u + 0.04, 0, 0.08, 0.1, D - 0.1, BLACK, 0, false); box(0, W, 0.08, h, 0, D, c, 0.05), slab(f, 0.06, W - 0.06, y + 0.38, y + 0.6, -0.004, 0.02, rgb(60, 24, 24)), along(f, 'boxes', seed % 2, 0.1, W - 0.1, y + 0.39, y + 0.58, 0.008, 1.3, 0.4, 0.4), flat(f, 'name', 0, W / 2 - 0.17, W / 2 + 0.17, y + 0.68, y + 0.8, 0.006, 0.5);
      for (let u = 0.25; u < W - 0.3; u += 0.62) slab(f, u, u + 0.34, y + h, y + h + 0.03, D * 0.35, D * 0.6, BLACK), card(k, [at(u, D * 0.5, h + 0.06), at(u + 0.34, D * 0.5, h + 0.06), at(u + 0.34, D * 0.68, h + 0.28), at(u, D * 0.68, h + 0.28)], 'folk', 0, 1, ONE, R() * 0.5, 0.5 + R() * 0.4), box(u - 0.05, u - 0.01, h, h + 0.05, D * 0.35, D * 0.55, rgb(70, 120, 140)), box(u + 0.35, u + 0.39, h, h + 0.05, D * 0.35, D * 0.55, rgb(150, 70, 62));
      slab(f, W / 2 - 0.35, W / 2 + 0.35, y + h + 0.3, y + h + 0.62, D * 0.8, D * 0.84, c, 0.1, true), flat(f, 'name', 0, W / 2 - 0.26, W / 2 + 0.26, y + h + 0.36, y + h + 0.55, -D * 0.8 + 0.006, 0.7); if (R() < 0.7) who(W * 0.4, -0.5, Math.PI); break;
    }
    case 'gacha': { // capsule machines, three to a stack
      const w = W / Math.max(1, Math.round(W / 0.5)), n = Math.round(W / w); for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { const a = i * w + 0.02, b = (i + 1) * w - 0.02, y0 = 0.1 + j * 0.56, c = [rgb(178, 174, 166), rgb(150, 64, 60), rgb(70, 108, 142)][(i + j) % 3]; box(a, b, y0, y0 + 0.54, 0, D, c), flat(f, 'post', (i * 2 + j) % 6, a + 0.05, b - 0.05, y + y0 + 0.24, y + y0 + 0.51, 0.006, 0.35), box(a + 0.05, a + 0.2, y0 + 0.04, y0 + 0.18, -0.01, 0.005, rgb(24, 25, 28)), box(b - 0.18, b - 0.08, y0 + 0.07, y0 + 0.17, -0.04, 0, rgb(200, 198, 190)); } box(0, W, 0, 0.1, 0, D, BLACK), box(0, W, 1.78, h, 0, D * 0.6, rgb(150, 64, 60), 0.3); break;
    }
    case 'folk': // a printed hoarding with big animals, cut-outs before it
      box(0, W, 0, h, D - 0.06, D, rgb(70, 112, 146), 0.05); along(f, 'folk', 0, 0, W, y + 0.3, y + h - 0.1, -D + 0.066, (h - 0.4) * 2.75, 0, 0.35); box(0, W, h - 0.1, h, D - 0.1, D, WARM, 1.2); break;
    case 'stage': { // a robot twice a man's height in a red box that was a present, a green one with its bow beside it, firs with lamps, parcels, grass
      const G = rgb(40, 72, 54), RD = rgb(150, 40, 42); k.quad('inn', at(0, 0, 0.03), at(W, 0, 0.03), at(W, D, 0.03), at(0, D, 0.03), In(rgb(82, 108, 56))); const m = W * 0.62;
      box(m - 0.95, m + 0.95, 0.03, 0.28, D * 0.25, D - 0.1, RD, 0.05), box(m - 1, m + 1, 0.28, h, D - 0.16, D - 0.06, RD, 0.12), box(m - 1, m - 0.94, 0.28, h, D * 0.45, D - 0.1, shade(RD, 0.8)), box(m + 0.94, m + 1, 0.28, h, D * 0.45, D - 0.1, shade(RD, 0.8));
      box(m - 2.15, m - 1.12, 0.03, h + 0.3, D * 0.45, D - 0.1, G), box(m - 1.74, m - 1.54, 0.03, h + 0.31, D * 0.45 - 0.012, D - 0.1, rgb(158, 50, 62), 0.1), box(m - 2.16, m - 1.11, h * 0.6, h * 0.6 + 0.2, D * 0.45 - 0.014, D - 0.1, rgb(158, 50, 62), 0.1); for (const e of [-1, 1]) k.quad('inn', at(m - 1.64, D * 0.45 - 0.06, h * 0.6 + 0.1), at(m - 1.64 + e * 0.42, D * 0.45 - 0.16, h * 0.6 - 0.05), at(m - 1.64 + e * 0.46, D * 0.45 - 0.2, h * 0.6 + 0.36), at(m - 1.64 + e * 0.1, D * 0.45 - 0.1, h * 0.6 + 0.2), In(rgb(170, 58, 70), 0.1));
      for (const [u, v, w, c] of [[m + 1.1, 0.3, 0.5, 0], [m + 1.3, 0.8, 0.42, 1], [m - 1.2, 0.2, 0.44, 0], [m - 1.9, 0.5, 0.56, 1], [m - 0.5, 0.15, 0.36, 2]]) { const q = [RD, G, rgb(182, 178, 168)][c]; box(u, u + w, 0.03, w * 0.8, v, v + w, q), box(u + w * 0.42, u + w * 0.58, 0.03, w * 0.81, v - 0.006, v + w, rgb(182, 152, 84), 0.1), flat(f, 'boxes', c % 2, u + 0.02, u + w - 0.02, y + w * 0.8, y + w * 1.42, -v - w * 0.5, 0.15, ONE, c * 0.2, c * 0.2 + 0.2); }
      for (const u of [0.55, W - 0.5]) { const p = f.xz(u, -D * 0.7); for (let i = 0; i < 4; i++) bush(k, p[0], y + 0.1 + i * 0.5, p[1], 0.62 - i * 0.13, seed + i); for (let i = 0; i < 26; i++) { const t = i * 2.4, z = i / 26, r = 0.62 * (1 - z * 0.8); ball(k, 'inn', [p[0] + Math.cos(t) * r, y + 0.3 + z * 1.9, p[1] + Math.sin(t) * r], 0.022, In(WARM, 3), 4); } } break;
    }
    case 'long': { // a long table with stools both sides, trays on it
      box(0, W, h - 0.05, h, 0, D, rgb(164, 134, 98)); for (const u of [0.25, W - 0.25]) box(u - 0.04, u + 0.04, 0, h - 0.05, 0.1, D - 0.1, BLACK); const n = Math.floor((W - 0.3) / 0.66);
      for (let i = 0; i < n; i++) for (const e of [0, 1]) { const u = 0.4 + i * ((W - 0.8) / Math.max(1, n - 1)), v = e ? D + 0.32 : -0.32, c = [rgb(150, 72, 54), rgb(92, 110, 96), rgb(168, 140, 86)][(i + e) % 3], p = f.xz(u, -v); k.tube('inn', p[0], p[1], 0.17, y + 0.42, y + 0.47, In(c), 8), k.bar('inn', [p[0], y, p[1]], [p[0], y + 0.42, p[1]], 0.045, 0.045, In(BLACK)), disc(k, [p[0], y + 0.025, p[1]], 0.15, In(BLACK), 7); if (R() < 0.11) who(u, v, e ? 0 : Math.PI, true, 0.47), meal(f, u, e ? D - 0.18 : 0.18, y + h, i + e, e ? -1 : 1); else if (R() < 0.4) meal(f, u, e ? D - 0.18 : 0.18, y + h, i + e, e ? -1 : 1); }
      for (let u = 0.8; u < W - 0.4; u += 1.7) box(u, u + 0.16, h, h + 0.13, D / 2 - 0.06, D / 2 + 0.06, BLACK), box(u + 0.22, u + 0.28, h, h + 0.17, D / 2 - 0.03, D / 2 + 0.03, rgb(150, 50, 44)); break;
    }
    case 'booth': { // a bench with a high back, tables and chairs before it, plants on the back
      const c = [rgb(122, 74, 52), rgb(74, 96, 84)][g % 2]; box(0, W, 0.06, 0.44, D - 0.5, D - 0.12, c), box(0, W, 0.44, 0.98, D - 0.14, D, shade(c, 0.9)); for (let u = 0.6; u < W; u += 0.6) box(u - 0.008, u + 0.008, 0.46, 0.96, D - 0.146, D - 0.13, shade(c, 0.55), 0, false); box(0, W, 0.98, 1.1, D - 0.24, D, WOOD); for (let i = 0; i < W / 0.55; i++) { const p = f.xz(0.3 + i * 0.55, -D + 0.12); bush(k, p[0], y + 1.08, p[1], 0.22 + R() * 0.08, seed + i); }
      for (let u = 0.75; u < W - 0.4; u += 1.45) { box(u - 0.4, u + 0.4, 0.7, 0.74, D - 1.25, D - 0.6, rgb(172, 142, 104)), box(u - 0.03, u + 0.03, 0.02, 0.7, D - 0.95, D - 0.89, BLACK), box(u - 0.2, u + 0.2, 0, 0.02, D - 1.1, D - 0.74, BLACK); box(u - 0.2, u + 0.2, 0.42, 0.46, D - 1.75, D - 1.36, WOOD), box(u - 0.2, u + 0.2, 0.46, 0.84, D - 1.78, D - 1.74, WOOD); for (const a of [-0.18, 0.18]) for (const b of [1.72, 1.4]) box(u + a - 0.014, u + a + 0.014, 0, 0.42, D - b - 0.014, D - b + 0.014, BLACK, 0, false); meal(f, u - 0.05, D - 0.78, y + 0.74, Math.floor(R() * 5), -1); if (R() < 0.5) meal(f, u, D - 1.08, y + 0.74, Math.floor(R() * 5)); if (R() < 0.2) who(u, D - 0.3, 0, true, 0.44); if (R() < 0.16) who(u, D - 1.52, Math.PI, true, 0.46); } break;
    }
    case 'stall': { // a little shop that stands free: counter, a lit bill of fare over it, a sign on top, dishes in a case, pots, bottles, lamps
      const c = [rgb(150, 60, 48), rgb(124, 148, 58), rgb(58, 92, 104), rgb(176, 140, 76)][g % 4], n = Math.floor(W / 1.05); box(0, W, 0, 0.12, 0, D, BLACK), box(0, W, 0.12, 1.02, 0.02, 0.7, rgb(176, 168, 150)), box(-0.02, W + 0.02, 1.02, 1.08, -0.03, 0.74, WOOD); for (let u = 0.1; u < W - 0.06; u += 0.14) box(u, u + 0.07, 0.16, 0.98, 0, 0.025, shade(WOOD, 0.8), 0, false);
      box(0, W, 0.12, h, D - 0.12, D, rgb(108, 88, 72)), box(0, 0.1, 0.12, h, 0.1, D, rgb(84, 70, 58)), box(W - 0.1, W, 0.12, h, 0.1, D, rgb(84, 70, 58)), box(-0.05, W + 0.05, h - 0.72, h, -0.1, 0.5, c, 0.35), flat(f, 'name', 1, W / 2 - 0.57, W / 2 + 0.57, y + h - 0.62, y + h - 0.2, 0.11, 0.9), W > 5 || [-1, 1].forEach((e) => flat(f, 'dish', seed % 5, W / 2 + e * 1.1 - 0.24, W / 2 + e * 1.1 + 0.24, y + h - 0.65, y + h - 0.17, 0.11, 0.8)), box(-0.05, W + 0.05, h - 0.76, h - 0.72, -0.1, 0.5, WARM, 1.6);
      for (let i = 0; i < n; i++) { const u = (W * (i + 0.5)) / n; flat(f, 'dish', (i + seed) % 5, u - 0.42, u + 0.42, y + 1.84, y + 2.42, -0.72, 1), flat(f, 'dish', (i + seed + 2) % 5, u - 0.36, u + 0.36, y + 0.34, y + 0.86, 0.006, 0.4); const p = f.at(u, y + 1.72, -0.2); k.tube('inn', p[0], p[2], 0.11, p[1], p[1] + 0.13, In(WARM, 1.8), 8), k.bar('inn', [p[0], p[1] + 0.13, p[2]], [p[0], y + h - 0.76, p[2]], 0.012, 0.012, In(BLACK)); }
      slab(f, 0.3, W * 0.55, y + 1.08, y + 1.1, 0.1, 0.6, STEEL); for (let u = 0.42; u < W * 0.52; u += 0.24) { const p = at(u, 0.3, 1.14); ball(k, 'inn', p, 0.08, In([rgb(186, 138, 84), rgb(150, 84, 54), rgb(196, 168, 110)][Math.floor(R() * 3)], 0.1), 6, 0.7); } f.pane(0.3, W * 0.55, y + 1.1, y + 1.42, -0.1, 0.05, 1), slab(f, 0.3, W * 0.55, y + 1.42, y + 1.44, 0.1, 0.6, rgb(150, 156, 158));
      slab(f, W * 0.68, W * 0.68 + 0.36, y + 1.16, y + 1.42, 0.36, 0.39, BLACK, 0, true), flat(f, 'tap', 0, W * 0.68 + 0.02, W * 0.68 + 0.34, y + 1.18, y + 1.4, -0.35, 0.8); for (let i = 0; i < 3; i++) leaning(f, W * 0.8 + i * 0.17, 0.3, y + 1.08, i + 1, 0.13); slab(f, 0.3, W - 0.3, y + 0.12, y + 0.95, D - 0.6, D - 0.14, STEEL); for (let u = 0.5; u < W - 0.5; u += 0.42) { const p = f.xz(u, -D + 0.36); k.tube('inn', p[0], p[1], 0.13, y + 0.95, y + 1.1 + R() * 0.16, In(R() < 0.5 ? STEEL : rgb(66, 60, 56)), 9); } f.box('inn', 0.3, W - 0.3, y + 1.55, y + 1.58, -D + 0.12, -D + 0.34, In(WOOD)), along(f, 'packs', 0, 0.32, W - 0.32, y + 1.58, y + 1.8, -D + 0.3, 0.5, 0.2, 0.1); who(W * 0.3, 1.02, 0); break;
    }
    case 'tray': box(0, W, 0, 0.9, 0, D, rgb(120, 104, 86)), box(-0.02, W + 0.02, 0.9, 0.94, -0.02, D, STEEL), box(0.1, W - 0.1, 0.94, h, D - 0.06, D, rgb(120, 104, 86)), flat(f, 'tag', 5, W / 2 - 0.3, W / 2 + 0.3, y + h - 0.3, y + h - 0.1, -D + 0.07, 0.6); for (let i = 0; i < 8; i++) slab(f, 0.15, 0.6, y + 0.94 + i * 0.03, y + 0.96 + i * 0.03, 0.1, 0.45, i % 2 ? rgb(150, 52, 48) : rgb(70, 54, 44)); for (const u of [0.85, 1.2]) if (u < W - 0.2) { const p = f.xz(u, -0.3); k.tube('inn', p[0], p[1], 0.11, y + 0.94, y + 1.2, In(STEEL), 9); for (let i = 0; i < 6; i++) k.bar('inn', [p[0] + (i % 3) * 0.04 - 0.04, y + 1.18, p[1] + (i % 2) * 0.05], [p[0] + (i % 3) * 0.05 - 0.05, y + 1.34, p[1] + (i % 2) * 0.06], 0.012, 0.012, In(rgb(190, 176, 150))); } for (let u = 0.3; u < W - 0.3; u += 0.6) box(u, u + 0.36, 0.3, 0.55, -0.006, 0.01, rgb(24, 24, 26)); break;
    case 'taps': { const n = Math.round(W / 0.9), w = W / n; for (let i = 0; i < n; i++) { const a = i * w + 0.03, b = (i + 1) * w - 0.03; box(a, b, 0, 0.92, 0, D, rgb(58, 60, 64)), box(a, b, 0.92, 1.12, 0.3, D, rgb(40, 41, 44)), box(a, b, 1.12, h, 0.12, D, rgb(52, 54, 58)), flat(f, 'tap', 0, a + 0.1, b - 0.1, y + 1.3, y + h - 0.12, -0.114, 1), box(a + 0.1, b - 0.1, 0.92, 0.95, 0.04, 0.28, STEEL); for (const u of [a + 0.16, (a + b) / 2, b - 0.16]) { const p = f.xz(u, -0.2); k.tube('inn', p[0], p[1], 0.035, y + 0.95, y + 1.07, In(rgb(186, 176, 160)), 7), box(u - 0.02, u + 0.02, 1.08, 1.16, 0.16, 0.3, STEEL, 0, false); } } break; }
    case 'bar': { // the refuelling bar of popcorn: glass boxes heaped with it, tills, cups, clerks
      box(0, W, 0, 1, 0, D, rgb(92, 86, 80)), box(-0.02, W + 0.02, 1, 1.06, -0.05, D, rgb(150, 146, 138)), box(0, W, 0.06, 0.1, -0.02, 0, WARM, 1.6); for (let u = 0.12; u < W - 0.1; u += 0.5) box(u, u + 0.02, 0.14, 0.96, -0.006, 0.01, rgb(140, 116, 72), 0.1, false);
      for (let u = 0.6, i = 0; u < W - 1.2; u += 2.1, i++) { if (i % 3 === 2) { box(u, u + 0.4, 1.12, 1.44, D * 0.4, D * 0.44, BLACK), flat(f, 'tap', 0, u + 0.02, u + 0.38, y + 1.14, y + 1.42, -D * 0.4 + 0.006, 0.6), who(u + 0.3, D + 0.5, 0); for (let j = 0; j < 4; j++) { const p = f.xz(u + 0.7 + j * 0.15, -D * 0.5); k.tube('inn', p[0], p[1], 0.055, y + 1.06, y + 1.24 + (j % 2) * 0.07, In(j % 2 ? rgb(158, 52, 48) : rgb(196, 190, 178)), 7); } continue; } box(u, u + 1.5, 1.06, 1.14, 0.12, D - 0.08, rgb(150, 50, 46), 0.1), box(u, u + 1.5, 1.72, 1.86, 0.12, D - 0.08, rgb(150, 50, 46), 0.3), box(u + 0.05, u + 1.45, 1.69, 1.72, 0.18, D - 0.12, WARM, 2), f.pane(u, u + 1.5, y + 1.14, y + 1.7, -0.12, 0.05, 1); for (let j = 0; j < 22; j++) ball(k, 'inn', at(u + 0.12 + R() * 1.26, 0.24 + R() * 0.3, 1.2 + R() * 0.16), 0.075, In(shade(rgb(206, 178, 110), 0.85 + R() * 0.25), 0.3), 5); } break;
    }
    case 'tree': { // a tree of a shop's own wood: trunk, boughs, leaves under the ceiling, a sign on it, mushrooms at the foot
      const c = f.xz(W / 2, -D / 2), B = rgb(98, 76, 58); k.tube('inn', c[0], c[1], W * 0.3, y, y + h * 0.55, In(B), 9), k.tube('inn', c[0], c[1], W * 0.44, y, y + 0.3, In(shade(B, 0.85)), 9); for (let i = 0; i < 6; i++) { const t = i * 1.05, e: V3 = [c[0] + Math.cos(t) * 1.3, y + h * 0.86, c[1] + Math.sin(t) * 1.3]; k.bar('inn', [c[0], y + h * 0.5, c[1]], e, 0.12, 0.12, In(B)), bush(k, e[0], e[1] - 0.45, e[2], 0.95, seed + i); } bush(k, c[0], y + h * 0.72, c[1], 1.1, seed + 9); for (let i = 0; i < 5; i++) { const t = i * 1.3 + 0.4, q: V3 = [c[0] + Math.cos(t) * W * 0.5, y + 0.1, c[1] + Math.sin(t) * W * 0.5]; k.tube('inn', q[0], q[2], 0.03, y, y + 0.12, In(rgb(190, 184, 168)), 6), ball(k, 'inn', [q[0], y + 0.15, q[2]], 0.075, In(i % 2 ? rgb(156, 66, 52) : rgb(178, 132, 70)), 6, 0.7); } break;
    }
    case 'acorn': { // the wood's keeper: an acorn as tall as a man, with a face, arms and a leaf
      const p = (u: number, v: number, q: number): V3 => at(W / 2 + u, D / 2 + v, q), A = rgb(170, 128, 80); ball(k, 'inn', p(0, 0, 0.85), 0.62, In(A, 0.06), 14, 1.3), ball(k, 'inn', p(0, -0.2, 0.62), 0.46, In(rgb(198, 180, 144), 0.06), 12, 1.1); for (const e of [-1, 1]) ball(k, 'inn', p(e * 0.22, -0.52, 1.18), 0.085, In(rgb(204, 202, 194)), 8), ball(k, 'inn', p(e * 0.21, -0.59, 1.18), 0.042, In(BLACK), 6), ball(k, 'inn', p(e * 0.62, -0.2, 0.75), 0.16, In(A), 7, 1.5), ball(k, 'inn', p(e * 0.28, -0.35, 0.08), 0.18, In(shade(A, 0.8)), 7, 0.6); ball(k, 'inn', p(0, -0.64, 1.06), 0.04, In(rgb(90, 56, 44)), 6), ball(k, 'inn', p(0, 0, 1.45), 0.68, In(rgb(104, 80, 54)), 14, 0.5), k.bar('inn', p(0, 0, 1.7), p(0.08, 0, 2), 0.08, 0.08, In(rgb(96, 74, 52))), bush(k, ...p(0.1, 0, 1.85), 0.22, seed); break;
    }
    case 'upstair': { // the moving stairs up to the screens, which only those with a ticket take: dark flanks, a belt across their foot
      const a = 0.9, L = D - 1, m = W / 2, Y = (v: number) => (Math.max(0, v - a) / (L - a)) * (h - 0.2), N = 26; for (const [u0, u1] of [[0.25, m - 0.2], [m + 0.2, W - 0.25]]) for (let i = 0; i < N; i++) { const v0 = a + ((L - a) * i) / N, v1 = a + ((L - a) * (i + 1)) / N, q = Y(v1); k.quad('inn', at(u0, v0, Y(v0)), at(u1, v0, Y(v0)), at(u1, v0, q), at(u0, v0, q), In(rgb(54, 56, 60))), k.quad('inn', at(u0, v0, q), at(u1, v0, q), at(u1, v1, q), at(u0, v1, q), In(rgb(96, 98, 100))); i % 2 || k.quad('inn', at(u0, v0 - 0.002, q - 0.03), at(u1, v0 - 0.002, q - 0.03), at(u1, v0 - 0.002, q), at(u0, v0 - 0.002, q), In(rgb(170, 138, 70), 0.3)); }
      for (const u of [0.12, m, W - 0.12]) { k.quad('inn', at(u, a, 0), at(u, L, 0), at(u, L, Y(L) + 0.2), at(u, a, 0.2), In(rgb(48, 48, 52))); k.bar('inn', at(u, 0.3, 1), at(u, a, 1), 0.1, 0.08, In(BLACK)), k.bar('inn', at(u, a, 1), at(u, L, Y(L) + 1), 0.1, 0.08, In(BLACK)), k.quad('pane', at(u, a, 0.2), at(u, L, Y(L) + 0.2), at(u, L, Y(L) + 0.95), at(u, a, 0.95), { col: [1, 1, 1], aux: [0.12, 0.8, 0] }), k.bar('inn', at(u, a, 0.24), at(u, L, Y(L) + 0.24), 0.03, 0.04, In(WARM, 1.5)); }
      for (const [q, a] of [[ends[1], 1], [ends[3], -1]] as [Face, number][]) for (let i = 0; i < 4; i++) { const v = a > 0 ? L * 0.5 + i * 1.3 : D - L * 0.5 - i * 1.3; if (Y(L * 0.5 + i * 1.3) > 2.2) poster(q, v, y + 0.5, 0.95, (i + (a > 0 ? 0 : 3)) % 6, -0.11, 0.8); }
      furnish('rope', f.part(0.1, W - 0.1, 0.1), W - 0.2, 0.2, 0.95, y, 1, seed, who); break;
    }
    default: return false;
  }
  return true;
}
