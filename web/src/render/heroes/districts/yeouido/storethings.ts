// The department store's things, made once and stood about many times: clothes on rails, shoes, bags, folded stacks, tables of terrazzo,
// mannequins, plants, stands, signs. Most are two or three cut pictures (storewares.ts) on a few plain faces, so that a shop full of
// them costs about a thousand triangles.
import { rgb, shade, type Face, type Kit, type Look, type RGB, type V2, type V3 } from '../../kit';
import { CORES, holes, LOBBY, outline, pieces } from './storefloors';
import { P3, YAW } from './storein';
import { qd } from './storeparts';
import { WORN, type Worn } from './storewares';

export type R = () => number;
/** A thing's own frame: a across (to the right of one who looks out of it), h up, b forward. */
export type At = (a: number, h: number, b: number) => V3;
export const pick = <T,>(r: R, l: readonly T[]) => l[Math.floor(r() * l.length)];
/** A colour a little nearer to grey (the picture's own tone curve makes them stronger again). */
const mute = (c: RGB): RGB => { const m = (c[0] + c[1] + c[2]) / 3; return [m + (c[0] - m) * 0.72, m + (c[1] - m) * 0.72, m + (c[2] - m) * 0.72]; };
export const L2 = (c: RGB, g = 0.18): Look => ({ col: mute(c), aux: [g, 2, 1] });
export const atOf = (p: V3, yaw: number): At => { const C = Math.cos(yaw), s = Math.sin(yaw); return (a, h, b) => [p[0] + a * C + b * s, p[1] + h, p[2] - a * s + b * C]; };
export const yawOf = (f: Face) => Math.atan2(f.n[0], f.n[1]);
/** On a face (u along, d out of it), or in the plan (o, v: a runs along o, b along v; `t` turns it). */
export const onF = (f: Face, u: number, y: number, d: number, t = 0) => atOf(f.at(u, y, d), yawOf(f) + t);
export const onP = (o: number, y: number, v: number, t = 0) => atOf(P3(o, y, v), YAW + t);
const ONE: RGB = [1, 1, 1], ALL = [0, 0, 1, 1];
/** A picture of the page between four corners (from its lower left), `s` the part of it. */
export function card(k: Kit, id: string, a: V3, b: V3, c: V3, d: V3, tint: RGB = ONE, glow = 0.18, s = ALL) {
  const q = k.page.at(id), U = (t: number) => q.u0 + (q.u1 - q.u0) * t, V = (t: number) => q.v0 + (q.v1 - q.v0) * t;
  k.quad('pic', a, b, c, d, { col: mute(tint), aux: [glow, 2, 1] }, [[U(s[0]), V(s[1])], [U(s[2]), V(s[1])], [U(s[2]), V(s[3])], [U(s[0]), V(s[3])]]);
}
/** One upright in a frame: w wide, its foot at h, at b. */
export const upright = (k: Kit, at: At, id: string, w: number, h0: number, h1: number, b = 0, tint: RGB = ONE, glow = 0.18, s = ALL) => card(k, id, at(-w / 2, h0, b), at(w / 2, h0, b), at(w / 2, h1, b), at(-w / 2, h1, b), tint, glow, s);
/** A picture that repeats over a flat piece: `P` its points (u, y), one piece of it tw by th metres. */
export function tiled(k: Kit, P: (u: number, y: number) => V3, u0: number, u1: number, y0: number, y1: number, id: string, tw: number, th: number, tint: RGB, glow = 0.2) {
  for (let y = y0; y < y1 - 1e-3; y += th) for (let u = u0; u < u1 - 1e-3; u += tw) { const e = Math.min(u1, u + tw), g = Math.min(y1, y + th); card(k, id, P(u, y), P(e, y), P(e, g), P(u, g), tint, glow, [0, 0, (e - u) / tw, (g - y) / th]); }
}
export const clad = (f: Face, u0: number, u1: number, y0: number, y1: number, d: number, id: string, tw: number, th: number, tint: RGB, glow = 0.22) => tiled(f.k, (u, y) => f.at(u, y, d), u0, u1, y0, y1, id, tw, th, tint, glow);
/** A box in a frame: plain, its sides a little darker than its front, its top paler. */
export function bx(k: Kit, at: At, a0: number, a1: number, h0: number, h1: number, b0: number, b1: number, c: RGB, g = 0.18, top: RGB = shade(c, 1.1)) {
  const s = L2(shade(c, 0.84), g), l = L2(c, g);
  qd(k, at(a0, h0, b1), at(a1, h0, b1), at(a1, h1, b1), at(a0, h1, b1), l), qd(k, at(a1, h0, b0), at(a0, h0, b0), at(a0, h1, b0), at(a1, h1, b0), l);
  qd(k, at(a0, h0, b0), at(a0, h0, b1), at(a0, h1, b1), at(a0, h1, b0), s), qd(k, at(a1, h0, b1), at(a1, h0, b0), at(a1, h1, b0), at(a1, h1, b1), s), qd(k, at(a0, h1, b1), at(a1, h1, b1), at(a1, h1, b0), at(a0, h1, b0), L2(top, g));
}
/** The same in a stone or cloth of the page (a piece of it `m` metres). */
export function pb(k: Kit, at: At, a0: number, a1: number, h0: number, h1: number, b0: number, b1: number, id: string, m: number, c: RGB, g = 0.2) {
  const t = (P: (u: number, y: number) => V3, w: number, h: number, q: RGB) => tiled(k, P, 0, w, 0, h, id, m, m, q, g), A = a1 - a0, H = h1 - h0, B = b1 - b0;
  t((u, y) => at(a0 + u, h0 + y, b1), A, H, c), t((u, y) => at(a1 - u, h0 + y, b0), A, H, c), t((u, y) => at(a0, h0 + y, b0 + u), B, H, shade(c, 0.84)), t((u, y) => at(a1, h0 + y, b1 - u), B, H, shade(c, 0.84)), t((u, y) => at(a0 + u, h1, b1 - y), A, B, shade(c, 1.06));
}
/** A thin rod seen from all round: two crossed strips. */
export function stick(k: Kit, a: V3, b: V3, w: number, l: Look) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], up = Math.abs(d[1]) > Math.hypot(d[0], d[2]), m = Math.hypot(d[0], d[2]) || 1, e = w / 2;
  for (const s of (up ? [[e, 0, 0], [0, 0, e]] : [[0, e, 0], [(-d[2] / m) * e, 0, (d[0] / m) * e]]) as V3[]) qd(k, [a[0] - s[0], a[1] - s[1], a[2] - s[2]], [a[0] + s[0], a[1] + s[1], a[2] + s[2]], [b[0] + s[0], b[1] + s[1], b[2] + s[2]], [b[0] - s[0], b[1] - s[1], b[2] - s[2]], l);
}
/** A round body of rings (height, middle a and b, half widths): every corner has its own shade, so it looks round; `fold` the depth of its folds. */
export function loft(k: Kit, at: At, q: number[][], n: number, c: RGB, o: { fold?: number; g?: number; top?: boolean; sq?: boolean } = {}) {
  c = mute(c); const B = k.buf('inn'), aux: V3 = [o.g ?? 0.18, 2, 1], V = (e: number[], i: number): [V3, RGB] => { const w = (i / n) * 6.28319, z = (v: number) => (o.sq ? Math.sign(v) * Math.sqrt(Math.abs(v)) : v), p = at(e[1] + z(Math.cos(w)) * e[3], e[0], e[2] + z(Math.sin(w)) * e[4]); return [[p[0] - k.cx, p[1], p[2] - k.cz], shade(c, (0.66 + 0.3 * (0.5 + 0.5 * Math.sin(w + 0.5)) + 0.16 * Math.max(0, Math.cos(w + 2.2))) * (1 - (o.fold ?? 0) * (i % 2)))]; };
  for (let j = 0; j + 1 < q.length; j++) for (let i = 0; i < n; i++) { const a = V(q[j], i), b = V(q[j], (i + 1) % n), d = V(q[j + 1], (i + 1) % n), e = V(q[j + 1], i); for (const [p, l] of [b, a, e, b, e, d]) B.vert(p, [0, 0, 1], [0, 0], l, aux); }
  if (o.top) { const e = q[q.length - 1]; for (let i = 0; i < n; i++) { const a = V(e, i), b = V(e, (i + 1) % n), m = at(e[1], e[0], e[2]); for (const p of [b[0], a[0], [m[0] - k.cx, m[1], m[2] - k.cz] as V3]) B.vert(p, [0, 1, 0], [0, 0], shade(c, 1.05), aux); } }
}
/** A figure for clothes, of pale or dark plaster: trousers, a dress, a coat, a skirt or shorts. About 230 triangles. */
export function figure(k: Kit, p: V3, yaw: number, top: RGB, low: RGB, r: R, kind = Math.floor(r() * 5), plaster: RGB = rgb(198, 194, 188)) {
  const at = atOf(p, yaw), s = r() < 0.5 ? 1 : -1, bare = kind === 1 || kind === 3 || kind === 4, T = shade(top, 1);
  for (const e of [-1, 1]) { const b = e * s * 0.09, l = bare ? plaster : low, w = bare ? 1 : 1.3; loft(k, at, [[0.05, e * 0.1, b, 0.045 * w, 0.055 * w], [0.48, e * 0.1, b * 0.5 + 0.02, 0.058 * w, 0.062 * w], [0.92, e * 0.085, 0, 0.085 * w, 0.09 * w]], 4, l); loft(k, at, [[0, e * 0.1, b + 0.04, 0.045, 0.13], [0.08, e * 0.1, b + 0.01, 0.035, 0.06]], 5, kind === 4 ? rgb(190, 188, 182) : rgb(56, 48, 44)); }
  const body = kind === 1 ? [[0.42, 0, 0, 0.31, 0.27], [0.74, 0, 0, 0.2, 0.17], [1.04, 0, 0, 0.13, 0.1]] : kind === 2 ? [[0.5, 0, 0, 0.24, 0.19], [0.95, 0, 0, 0.185, 0.14]] : kind === 3 ? [[0.56, 0, 0, 0.25, 0.21], [1, 0, 0, 0.145, 0.11]] : kind === 4 ? [[0.66, 0, 0, 0.2, 0.15], [0.98, 0, 0, 0.16, 0.12]] : [[0.84, 0, 0, 0.18, 0.13], [1, 0, 0, 0.16, 0.115]];
  loft(k, at, body, 8, kind === 1 || kind === 2 ? T : low, { fold: kind === 4 ? 0.06 : 0.16 });
  loft(k, at, [[kind === 0 || kind === 4 ? 0.9 : 1, 0, 0, 0.17, 0.125], [1.1, 0, 0, 0.15, 0.11], [1.3, 0, 0.01, 0.185, 0.13], [1.42, 0, 0, 0.17, 0.095], [1.49, 0, 0, 0.065, 0.06]], 7, T);
  for (const e of [-1, 1]) loft(k, at, [[1.43, e * 0.185, 0, 0.05, 0.065], [1.14, e * 0.25, -0.03, 0.05, 0.058], [0.9, e * 0.245, 0.06 + 0.05 * e * s, 0.036, 0.042]], 4, T), loft(k, at, [[0.9, e * 0.245, 0.065 + 0.05 * e * s, 0.026, 0.03], [0.76, e * 0.24, 0.09 + 0.05 * e * s, 0.014, 0.03]], 4, plaster);
  loft(k, at, [[1.47, 0, 0, 0.05, 0.05], [1.56, 0, 0.01, 0.046, 0.052], [1.62, 0, 0.015, 0.072, 0.088], [1.72, 0, 0.005, 0.078, 0.1], [1.8, 0, 0, 0.03, 0.04]], 6, plaster, { top: true });
}
/** One garment hung from a point, its front turned by yaw: the front, and a sleeve's edge. */
export function worn(k: Kit, p: V3, yaw: number, kind: Worn, c: RGB, s = 1, edge = true) {
  const [w, h] = WORN[kind], at = atOf(p, yaw); upright(k, at, 'ga_' + kind, w * s, -h * s, 0.02, 0, c, 0.2);
  if (edge) card(k, 'ga_side', at(w * s * 0.34, -h * s, -0.05), at(w * s * 0.34, -h * s, 0.06), at(w * s * 0.34, -0.02, 0.06), at(w * s * 0.34, -0.02, -0.05), shade(c, 0.9), 0.18), card(k, 'ga_side', at(-w * s * 0.34, -h * s, -0.05), at(-w * s * 0.34, -h * s, 0.06), at(-w * s * 0.34, -0.02, 0.06), at(-w * s * 0.34, -0.02, -0.05), shade(c, 0.9), 0.18);
}
export const CLOTH: RGB[] = [rgb(58, 60, 66), rgb(214, 208, 196), rgb(182, 156, 122), rgb(96, 112, 138), rgb(122, 130, 112), rgb(160, 104, 88), rgb(204, 184, 152), rgb(118, 140, 156), rgb(190, 190, 186), rgb(206, 178, 98), rgb(196, 158, 154), rgb(74, 92, 78)];
/** A rail of clothes from a to b (`h` its height): `turn` how far each looks along the rail (1.57 straight down it), `up` rods from the ceiling in pairs, `tape` broad tapes instead. */
export function rail2(k: Kit, a: V3, b: V3, r: R, o: { h?: number; gap?: number; turn?: number; up?: number; tape?: RGB; post?: boolean; pal?: readonly RGB[]; kinds?: readonly Worn[]; s?: number; metal?: RGB } = {}) {
  const h = o.h ?? 1.62, d = [b[0] - a[0], b[2] - a[2]], l = Math.hypot(d[0], d[1]), t = [d[0] / l, d[1] / l], P = (u: number, e: number): V3 => [a[0] + t[0] * u, a[1] + e, a[2] + t[1] * u], M = L2(o.metal ?? rgb(70, 70, 72), 0.14), yaw = Math.atan2(-t[1], t[0]), kinds = o.kinds ?? (['shirt', 'jacket', 'knit', 'dress', 'coat', 'pants', 'tee'] as const), gap = o.gap ?? 0.12;
  stick(k, P(0, h), P(l, h), 0.035, M);
  if (o.up) for (const u of l > 4 ? [0.15, l / 2, l - 0.15] : [0.15, l - 0.15]) { if (o.tape) { const q = P(u, h), z = L2(o.tape, 0.3); for (const [i, j] of [[0.07, 0], [0, 0.07]]) qd(k, [q[0] - i * 0.5, q[1], q[2] - j * 0.5], [q[0] + i * 0.5, q[1], q[2] + j * 0.5], [q[0] + i, o.up - 0.5, q[2] + j], [q[0] - i, o.up - 0.5, q[2] - j], z); stick(k, [q[0], o.up - 0.5, q[2]], [q[0], o.up, q[2]], 0.05, M); } else for (const e of [-0.13, 0.13]) { const q = P(u + e, 0); stick(k, P(u, h), [q[0], o.up, q[2]], 0.026, M); } }
  else if (o.post !== false) for (const u of [0, l]) { stick(k, P(u, 0), P(u, h), 0.04, M); const q = P(u, 0.012); qd(k, [q[0] - t[1] * 0.28 - 0.03, q[1], q[2] + t[0] * 0.28], [q[0] - t[1] * 0.28 + 0.03, q[1], q[2] + t[0] * 0.28], [q[0] + t[1] * 0.28 + 0.03, q[1], q[2] - t[0] * 0.28], [q[0] + t[1] * 0.28 - 0.03, q[1], q[2] - t[0] * 0.28], M); }
  let c = pick(r, o.pal ?? CLOTH), g: Worn = pick(r, kinds), n = 0;
  for (let u = 0.12; u < l - 0.08; u += gap * (g === 'pants' ? 0.8 : 1)) { if (n-- <= 0) (c = pick(r, o.pal ?? CLOTH)), (g = pick(r, kinds)), (n = 2 + Math.floor(r() * 4)); worn(k, P(u, h + 0.02), yaw + (o.turn ?? 1.2) + (r() - 0.5) * 0.24, g, shade(c, 0.86 + 0.24 * r()), o.s ?? 1, gap > 0.2); }
}
/** A bag that stands on h: front and back cut out, sides and top between. */
export function bagOn(k: Kit, at: At, n: number, c: RGB, s = 1, back = false) {
  const w = 0.31 * s, H = 0.32 * s, z = L2(shade(c, 0.62), 0.16), t = [0.86, 0.9, 0.8, 0.74][n] * w * 0.5, y = [0.6, 0.64, 0.45, 0.58][n] * H; upright(k, at, 'bag' + n, w, 0, H, 0.065 * s, c, 0.22); if (back) upright(k, at, 'bag' + n, w, 0, H, -0.065 * s, c, 0.2);
  for (const e of [-1, 1]) qd(k, at(e * t, 0, -0.065 * s), at(e * t, 0, 0.065 * s), at(e * t * 0.94, y, 0.06 * s), at(e * t * 0.94, y, -0.06 * s), z); qd(k, at(-t * 0.94, y, 0.06 * s), at(t * 0.94, y, 0.06 * s), at(t * 0.94, y, -0.06 * s), at(-t * 0.94, y, -0.06 * s), z);
}
/** A pair of shoes that stands on h, toes to the right. */
export function pair(k: Kit, at: At, n: number, c: RGB) { const H = n === 3 ? 0.24 : 0.155; for (const e of [0, 1]) { const b = e * 0.12 - 0.06, a = e * 0.07; card(k, 'shoe' + n, at(-0.15 + a, 0, b - 0.03), at(0.14 + a, 0, b + 0.03), at(0.14 + a, H, b + 0.03), at(-0.15 + a, H, b - 0.03), c, 0.22); } qd(k, at(-0.14, 0.05, -0.09), at(0.15, 0.03, -0.03), at(0.2, 0.03, 0.09), at(-0.08, 0.05, 0.03), L2(shade(c, 0.5), 0.1)); }
/** Folded clothes: a stack seen from all sides, its topmost open to the eye. */
export function stack(k: Kit, at: At, c: RGB, h = 0.2, w = 0.3) { const s = w / 2, e = s * 1.15; for (const [a, b] of [[at(-s, 0, e), at(s, 0, e)], [at(s, 0, -e), at(-s, 0, -e)], [at(-s, 0, -e), at(-s, 0, e)], [at(s, 0, e), at(s, 0, -e)]]) card(k, 'ga_stack', a, b, [b[0], b[1] + h, b[2]], [a[0], a[1] + h, a[2]], c, 0.2, [0, 0, 1, Math.min(1, h / 0.22)]); card(k, 'ga_fold', at(-s, h, e), at(s, h, e), at(s, h, -e), at(-s, h, -e), c, 0.24); }
/** A row of the page's goods (`g_ware`, `g_small`, `g_cake`: 420 x 60 px a row, `m` metres it is long) on a board at y. */
export function goods(k: Kit, f: Face, u0: number, u1: number, y: number, h: number, d: number, id: string, rows: number, v: number, r: R, glow = 0.26) {
  const m = h * 7; for (let u = u0; u < u1 - 0.1; u += m) { const e = Math.min(u1, u + m), q = (e - u) / m, s = r() * (1 - q); card(k, id, f.at(u, y, d), f.at(e, y, d), f.at(e, y + h, d), f.at(u, y + h, d), ONE, glow, [s, 1 - (v + 1) / rows, s + q, 1 - v / rows]); }
}
/** A table of terrazzo on blocks. */
export function slab(k: Kit, at: At, w: number, d: number, h: number, c: RGB, legs = 2) {
  pb(k, at, -w / 2, w / 2, h - 0.08, h, -d / 2, d / 2, 'tx_terra', 1, c, 0.22); for (let i = 0; i < legs; i++) { const a = -w / 2 + 0.16 + ((w - 0.32) * i) / (legs - 1); for (const b of [-1, 1]) pb(k, at, a - 0.15, a + 0.15, 0, h - 0.08, b * (d / 2 - 0.17) - 0.15, b * (d / 2 - 0.17) + 0.15, 'tx_terra', 1, shade(c, 0.9), 0.18); }
}
/** What lies on a table w by d at height h: stacks, bags, a pair of shoes, a vase of twigs. */
export function laid(k: Kit, at: At, w: number, d: number, h: number, r: R, pal: readonly RGB[] = CLOTH, what: 'cloth' | 'mixed' | 'shoes' = 'mixed') {
  for (let a = -w / 2 + 0.26; a < w / 2 - 0.16; a += 0.44) for (const b of d > 0.75 ? [-d / 4, d / 4] : [0]) { const q = r(), o = at(a + (r() - 0.5) * 0.08, h, b), A: At = ((z) => (x, y, e) => { const i = at(x, y, e), j = at(0, 0, 0); return [i[0] - j[0] + z[0], i[1] - j[1] + z[1], i[2] - j[2] + z[2]]; })(o); if (what === 'shoes' ? q < 0.85 : q > 0.9) pair(k, A, Math.floor(r() * 3), pick(r, pal)); else if (what === 'cloth' ? q < 0.9 : q < 0.66) stack(k, A, pick(r, pal), 0.06 + 0.055 * Math.floor(r() * 3.4)); else if (q < 0.82) bagOn(k, A, Math.floor(r() * 4), pick(r, pal), 0.9, true); }
}
/** A plant of crossed cards, its foot at p. */
export function plant(k: Kit, p: V3, h: number, id: 'pl_tree' | 'pl_palm' | 'pl_broad' | 'pl_hang' = 'pl_tree', seed = 1, n = 3, tint: RGB = ONE) { const q = k.page.at(id).w * h; for (let i = 0; i < n; i++) upright(k, atOf(p, seed * 1.7 + (i * Math.PI) / n), id, q, 0, h, 0, shade(tint, 0.86 + 0.1 * i), 0.3); }
/** A round pot with it. */
export function potted(k: Kit, p: V3, h: number, id: 'pl_tree' | 'pl_palm' | 'pl_broad', c: RGB, seed: number, pot = 0.5) { loft(k, atOf(p, 0), [[0, 0, 0, pot * 0.5, pot * 0.5], [pot * 0.9, 0, 0, pot * 0.62, pot * 0.62], [pot * 0.94, 0, 0, pot * 0.55, pot * 0.55], [pot * 0.84, 0, 0, pot * 0.5, pot * 0.5]], 9, c, { g: 0.16 }), loft(k, atOf(p, 0), [[pot * 0.84, 0, 0, pot * 0.54, pot * 0.54]], 9, rgb(70, 58, 46), { top: true }), plant(k, [p[0], p[1] + pot * 0.8, p[2]], h - pot * 0.8, id, seed); }
/** A chair: seat, curved back, four legs. */
export function chair(k: Kit, at: At, c: RGB, leg: RGB = c, h = 0.45) { bx(k, at, -0.21, 0.21, h - 0.05, h, -0.2, 0.22, c); for (const [a, b] of [[-0.18, -0.17], [0.18, -0.17], [-0.18, 0.18], [0.18, 0.18]]) stick(k, at(a * 1.1, 0, b * 1.15), at(a, h - 0.04, b), 0.036, L2(leg, 0.12)); for (const [a0, b0, a1, b1] of [[-0.21, -0.14, -0.1, -0.22], [-0.1, -0.22, 0.1, -0.22], [0.1, -0.22, 0.21, -0.14]]) qd(k, at(a0, h + 0.14, b0), at(a1, h + 0.14, b1), at(a1, h + 0.38, b1 - 0.04), at(a0, h + 0.38, b0 - 0.04), L2(shade(c, 0.94))); }
/** A table laid for two (b: fore and aft), plates and glasses on it. */
export function laidTable(k: Kit, at: At, w: number, d: number, top: RGB, r: R, oak = true) {
  if (oak) pb(k, at, -w / 2, w / 2, 0.7, 0.74, -d / 2, d / 2, 'tx_oak', 1, top, 0.22); else bx(k, at, -w / 2, w / 2, 0.7, 0.74, -d / 2, d / 2, top);
  for (const a of w > 1 ? [-w / 2 + 0.12, w / 2 - 0.12] : [0]) stick(k, at(a, 0, 0), at(a, 0.7, 0), 0.08, L2(rgb(52, 46, 42), 0.1)), bx(k, at, a - 0.16, a + 0.16, 0, 0.03, -0.2, 0.2, rgb(52, 46, 42), 0.1);
  for (let a = -w / 2 + 0.24; a < w / 2; a += 0.52) for (const b of [-1, 1]) { const q = 0.11 + 0.03 * r(), z = b * d * 0.22; card(k, 'plate', at(a - q, 0.752, z + q), at(a + q, 0.752, z + q), at(a + q, 0.752, z - q), at(a - q, 0.752, z - q), ONE, 0.26); loft(k, at, [[0.742, a + 0.19, z, 0.028, 0.028], [0.85, a + 0.19, z, 0.034, 0.034]], 5, r() < 0.5 ? rgb(190, 200, 202) : rgb(132, 86, 54), { g: 0.3, top: true }); }
}
export const pendant2 = (k: Kit, c: V3, top: number, col: RGB, w = 0.22) => { stick(k, c, [c[0], top, c[2]], 0.014, L2(rgb(40, 38, 36))), loft(k, atOf(c, 0), [[-0.2, 0, 0, w, w], [-0.06, 0, 0, w * 0.72, w * 0.72], [0, 0, 0, 0.04, 0.04]], 8, shade(col, 0.8), { g: 0.9 }), loft(k, atOf(c, 0), [[-0.19, 0, 0, w * 0.94, w * 0.94]], 8, col, { g: 1.7, top: true }); };
/** Lamps that point down from a track under a dark ceiling. */
export function track(k: Kit, a: V3, b: V3, gap = 0.9, c: RGB = rgb(40, 42, 46)) { const l = Math.hypot(b[0] - a[0], b[2] - a[2]); stick(k, a, b, 0.05, L2(c, 0.1)); for (let u = gap / 2; u < l; u += gap) { const t = u / l, p: V3 = [a[0] + (b[0] - a[0]) * t, a[1] - 0.06, a[2] + (b[2] - a[2]) * t]; stick(k, p, [p[0] + 0.05, p[1] - 0.2, p[2] + 0.03], 0.09, L2(c, 0.1)); qd(k, [p[0], p[1] - 0.2, p[2] - 0.04], [p[0] + 0.1, p[1] - 0.2, p[2] - 0.04], [p[0] + 0.1, p[1] - 0.21, p[2] + 0.08], [p[0], p[1] - 0.21, p[2] + 0.08], L2(rgb(255, 244, 224), 3.2)); } }
/** A till: its screen, the card reader, a paper bag or two. */
export function till(k: Kit, at: At, h: number, r: R) { upright(k, at, 'st_till', 0.34, h + 0.1, h + 0.34, -0.04, ONE, 0.5), bx(k, at, -0.17, 0.17, h + 0.1, h + 0.34, -0.09, -0.05, rgb(44, 46, 50)), bx(k, at, -0.06, 0.06, h, h + 0.1, -0.12, 0, rgb(50, 52, 56)), bx(k, at, 0.3, 0.38, h, h + 0.05, 0, 0.14, rgb(40, 42, 46)); for (let i = 0; i < 2; i++) { const a = 0.62 + i * 0.3; bx(k, at, a - 0.1, a + 0.1, h, h + 0.22, -0.16, -0.05, rgb(190, 176, 150)), upright(k, (x, y, z) => at(x + a, y, z), 'bag_paper', 0.22, h, h + 0.31, -0.045, pick(r, [rgb(222, 214, 198), rgb(178, 148, 112), rgb(96, 104, 108)])); } }
/** A poster on a foot, a notice on a pole, a screen where one puts one's name down, posts with a belt between. */
export function poster(k: Kit, at: At, id: string, w = 0.62, h = 1.2) { bx(k, at, -w / 2 - 0.03, w / 2 + 0.03, 0.4, 0.46 + h, -0.03, 0, rgb(46, 46, 48), 0.12), upright(k, at, id, w, 0.43, 0.43 + h, 0.006, ONE, 0.42); for (const a of [-w / 2, w / 2]) stick(k, at(a, 0, 0), at(a, 0.42, 0), 0.05, L2(rgb(46, 46, 48), 0.1)); bx(k, at, -w / 2 - 0.06, w / 2 + 0.06, 0, 0.03, -0.2, 0.2, rgb(46, 46, 48), 0.1); }
export function notice(k: Kit, at: At, id = 'st_notice') { bx(k, at, -0.15, 0.15, 0, 0.025, -0.15, 0.15, rgb(44, 44, 46), 0.1), stick(k, at(0, 0, 0), at(0, 1.08, 0), 0.036, L2(rgb(60, 60, 62), 0.1)), card(k, id, at(-0.14, 1.02, 0.1), at(0.14, 1.02, 0.1), at(0.14, 1.4, -0.04), at(-0.14, 1.4, -0.04), ONE, 0.34), qd(k, at(-0.15, 1.01, 0.09), at(0.15, 1.01, 0.09), at(0.15, 1.41, -0.055), at(-0.15, 1.41, -0.055), L2(rgb(50, 50, 52), 0.1)); }
export function kiosk(k: Kit, at: At) { bx(k, at, -0.2, 0.2, 0, 0.04, -0.2, 0.2, rgb(34, 35, 38), 0.1), bx(k, at, -0.12, 0.12, 0.04, 1.06, -0.05, 0.05, rgb(34, 35, 38), 0.12), card(k, 'st_kiosk', at(-0.15, 1.02, 0.12), at(0.15, 1.02, 0.12), at(0.15, 1.5, -0.06), at(-0.15, 1.5, -0.06), ONE, 0.9), qd(k, at(-0.18, 0.99, 0.11), at(0.18, 0.99, 0.11), at(0.18, 1.53, -0.08), at(-0.18, 1.53, -0.08), L2(rgb(34, 35, 38), 0.1)); }
export function belts(k: Kit, q: V3[]) { const D = L2(rgb(38, 38, 40), 0.1); q.forEach((p, i) => { loft(k, atOf(p, 0), [[0.03, 0, 0, 0.16, 0.16]], 9, rgb(44, 44, 46), { top: true }), stick(k, p, [p[0], p[1] + 0.98, p[2]], 0.06, D), loft(k, atOf(p, 0), [[0.94, 0, 0, 0.04, 0.04], [1, 0, 0, 0.04, 0.04]], 6, rgb(54, 54, 56), { top: true }); const n = q[i + 1]; if (n) qd(k, [p[0], p[1] + 0.88, p[2]], [n[0], n[1] + 0.88, n[2]], [n[0], n[1] + 0.935, n[2]], [p[0], p[1] + 0.935, p[2]], D); }); }
/** A sign of ways hung from the ceiling at `top`, read from both sides. */
export function hung(k: Kit, at: At, h: number, top: number) { bx(k, at, -0.95, 0.95, h, h + 0.32, -0.04, 0.04, rgb(38, 40, 44), 0.14), upright(k, at, 'st_hang', 1.9, h, h + 0.32, 0.046, ONE, 0.5), card(k, 'st_hang', at(0.95, h, -0.046), at(-0.95, h, -0.046), at(-0.95, h + 0.32, -0.046), at(0.95, h + 0.32, -0.046), ONE, 0.5); for (const a of [-0.7, 0.7]) stick(k, at(a, h + 0.3, 0), at(a, top, 0), 0.022, L2(rgb(60, 60, 62))); }
/** A pram: two cut sides, the seat and hood between them. */
export function pram(k: Kit, at: At, c: RGB = ONE) { for (const a of [-0.23, 0.23]) card(k, 'st_pram', at(a, 0, 0.45), at(a, 0, -0.45), at(a, 0.98, -0.45), at(a, 0.98, 0.45), c, 0.2); const b = L2(rgb(64, 74, 86), 0.16), d = L2(rgb(40, 44, 50), 0.12); qd(k, at(-0.23, 0.6, 0.16), at(0.23, 0.6, 0.16), at(0.23, 0.86, 0.04), at(-0.23, 0.86, 0.04), b), qd(k, at(-0.23, 0.86, 0.04), at(0.23, 0.86, 0.04), at(0.23, 0.84, -0.18), at(-0.23, 0.84, -0.18), b), qd(k, at(-0.23, 0.45, 0.25), at(0.23, 0.45, 0.25), at(0.23, 0.45, -0.05), at(-0.23, 0.45, -0.05), d), qd(k, at(-0.23, 0.45, -0.05), at(0.23, 0.45, -0.05), at(0.23, 0.76, -0.2), at(-0.23, 0.76, -0.2), d), stick(k, at(-0.23, 0.83, -0.4), at(0.23, 0.83, -0.4), 0.03, d); }
/** A sofa with round shoulders: base, cushions, back, a cushion thrown on it. */
export function couch(k: Kit, at: At, w: number, c: RGB, r: R, id = 'tx_weave', arms = true) {
  pb(k, at, -w / 2, w / 2, 0.06, 0.28, -0.42, 0.42, id, 0.5, shade(c, 0.86)); const n = Math.max(1, Math.round(w / 0.85)); for (let i = 0; i < n; i++) { const a0 = -w / 2 + (w * i) / n + 0.01, a1 = -w / 2 + (w * (i + 1)) / n - 0.01; pb(k, at, a0, a1, 0.28, 0.44, -0.24, 0.46, id, 0.5, c), pb(k, at, a0, a1, 0.4, 0.78, -0.44, -0.24, id, 0.5, shade(c, 0.95)); }
  if (arms) for (const e of [-1, 1]) pb(k, at, e > 0 ? w / 2 : -w / 2 - 0.16, e > 0 ? w / 2 + 0.16 : -w / 2, 0.06, 0.58, -0.44, 0.44, id, 0.5, shade(c, 0.9)); const q = (r() - 0.5) * w * 0.6, z = pick(r, [rgb(196, 168, 116), rgb(146, 92, 72), rgb(188, 186, 178)]); card(k, 'tx_weave', at(q - 0.2, 0.44, -0.08), at(q + 0.2, 0.44, -0.08), at(q + 0.2, 0.8, -0.22), at(q - 0.2, 0.8, -0.22), z, 0.24);
}

// ---------------------------------------------------------------- floors
/** Keep what lies on the inner side of a line of constant o or v. */
const cut = (p: V2[], i: 0 | 1, at: number, s: number): V2[] => p.flatMap((a, j) => { const b = p[(j + 1) % p.length], da = (a[i] - at) * s, db = (b[i] - at) * s, out: V2[] = da >= 0 ? [a] : []; if (da >= 0 !== db >= 0) { const t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } return out; });
/** A storey's stone: one piece of the page `m` metres square laid edge to edge over its floor, cut at its edges and voids, now and then turned half round. */
export function stones(k: Kit, i: number, y: number, id: string, m: number, tint: RGB, glow = 0.24) {
  const hs: V2[][] = [...holes(i), ...(i < 4 ? CORES.map(([o, a, b]): V2[] => [[-o, a], [o, a], [o, b], [-o, b]]) : [])], all = [...pieces(outline(i, true), hs), ...(i ? [] : LOBBY.slice(0, 2).map((q) => q))], s = k.page.at(id), box = all.map((q) => [Math.min(...q.map((e) => e[0])), Math.max(...q.map((e) => e[0])), Math.min(...q.map((e) => e[1])), Math.max(...q.map((e) => e[1]))]);
  const inn = (q: V2[], o: number, v: number) => { let c = false; for (let e = 0, j = q.length - 1; e < q.length; j = e++) if (q[e][1] > v !== q[j][1] > v && o < ((q[j][0] - q[e][0]) * (v - q[e][1])) / (q[j][1] - q[e][1]) + q[e][0]) c = !c; return c; };
  for (let v = -30; v < 138; v += m) for (let o = -46 - (46 % m); o < 46; o += m) {
    const near = all.filter((_, j) => box[j][0] < o + m && box[j][1] > o && box[j][2] < v + m && box[j][3] > v); if (!near.length) continue;
    const h = Math.abs(Math.sin(o * 12.9 + v * 78.2) * 43758.5) % 1, turn = h > 0.5, c = shade(tint, 0.95 + 0.1 * ((h * 7) % 1)), U = (q: V2): V2 => { let a = (q[0] - o) / m, b = (q[1] - v) / m; if (turn) (a = 1 - a), (b = 1 - b); return [s.u0 + (s.u1 - s.u0) * a, s.v0 + (s.v1 - s.v0) * b]; }, put = (p: V2[]) => { for (let j = 1; j + 1 < p.length; j++) { const t = [p[0], p[j], p[j + 1]]; k.tri('pic', P3(t[0][0], y, t[0][1]), P3(t[2][0], y, t[2][1]), P3(t[1][0], y, t[1][1]), { col: c, aux: [glow, 1.6, 1] }, [U(t[0]), U(t[2]), U(t[1])]); } };
    let full = true; for (let a = 0.02; a < 1 && full; a += 0.24) for (let b = 0.02; b < 1; b += 0.24) if (!near.some((q) => inn(q, o + a * m, v + b * m))) { full = false; break; }
    if (full) put([[o, v], [o + m, v], [o + m, v + m], [o, v + m]]); else for (const q of near) { let p = q; for (const [e, at, g] of [[0, o, 1], [0, o + m, -1], [1, v, 1], [1, v + m, -1]] as const) p = cut(p, e, at, g); if (p.length > 2) put(p); }
  }
}
