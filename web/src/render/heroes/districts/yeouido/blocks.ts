// What the blocks of the finance quarter and the broadcaster's share: walls of windows with real depth that cost next to
// nothing far off, a landing ring, leafy trees, letters on a roof, a wall with a name.
import { ball } from '../../indoors';
import { Face, rgb, rng, shade, type Kit, type Look, type Mat, type RGB, type V2, type V3 } from '../../kit';
import { DARK, L, Plan, STEEL } from './parts';

export interface Punch {
  /** Width of a bay, height of a storey (rounded to fit). */
  w: number;
  h: number;
  /** Width of the piers, height of the bands between windows. */
  pier: number;
  band: number;
  deep?: number;
  mat?: Mat;
  col: RGB;
  /** Joints of the stone. */
  joint?: V2;
  glass: RGB;
  use?: number;
  /** Panes across a bay, up a storey. */
  nu?: number;
  nv?: number;
  line?: number;
  /** Bands stand this far behind the piers (below 0: before them). */
  back?: number;
  bandCol?: RGB;
}
/** A wall of windows between piers and bands: glass behind all of it, the stone laid over it with its flanks, so the depth is there from any distance. */
export function punch(f: Face, u0: number, u1: number, y0: number, y1: number, o: Punch) {
  const k = f.k, n = Math.max(1, Math.round((u1 - u0) / o.w)), m = Math.max(1, Math.round((y1 - y0) / o.h)), W = (u1 - u0) / n, H = (y1 - y0) / m, e = o.deep ?? 0.35, M = o.mat ?? 'stone', b = o.back ?? 0.012, [jx, jy] = o.joint ?? [1.2, 0.6];
  const l = L(o.col, jx, jy), lb = L(o.bandCol ?? o.col, jx, jy);
  f.glass(u0, u1, y0, y1, -e, { nu: n * (o.nu ?? 1), nv: m * (o.nv ?? 1), col: o.glass, line: o.line ?? 0.03, use: o.use ?? 0 });
  const P = (u: number, y: number, d: number) => f.at(u, y, d);
  for (let i = 0; i <= n; i++) {
    const a = Math.max(u0, u0 + i * W - o.pier / 2), c = Math.min(u1, u0 + i * W + o.pier / 2);
    f.rect(M, a, c, y0, y1, 0, l);
    if (i) k.quad(M, P(a, y0, -e), P(a, y0, 0), P(a, y1, 0), P(a, y1, -e), l);
    if (i < n) k.quad(M, P(c, y0, 0), P(c, y0, -e), P(c, y1, -e), P(c, y1, 0), l);
  }
  for (let j = 0; j <= m; j++) {
    const a = Math.max(y0, y0 + j * H - o.band / 2), c = Math.min(y1, y0 + j * H + o.band / 2);
    f.rect(M, u0, u1, a, c, -b, lb);
    if (j < m) k.quad(M, P(u0, c, -b), P(u1, c, -b), P(u1, c, -e), P(u0, c, -e), lb);
    if (j) k.quad(M, P(u0, a, -e), P(u1, a, -e), P(u1, a, -b), P(u0, a, -b), lb);
  }
}
/** Curtain wall: glass in one sheet, near by its posts and floors standing out of it. */
export function curtain(f: Face, u0: number, u1: number, y0: number, y1: number, d: number, o: { w: number; h: number; col: RGB; fin?: [number, number]; rail?: [number, number]; finCol?: RGB; railCol?: RGB; use?: number; line?: number; rows?: number }) {
  const nu = Math.max(1, Math.round((u1 - u0) / o.w)), nv = Math.max(1, Math.round((y1 - y0) / o.h)), W = (u1 - u0) / nu, H = (y1 - y0) / nv;
  f.glass(u0, u1, y0, y1, d, { nu, nv, col: o.col, line: o.line ?? 0.03, use: o.use ?? 0, dark: o.finCol ? false : undefined });
  f.k.detail(() => {
    const posts = (w: number, t: number, l: Look) => { for (let i = 0; i <= nu; i++) { const u = u0 + i * W; f.rect('metal', u - w / 2, u + w / 2, y0, y1, d + t, l); for (const s of [-1, 1]) { const q = [f.at(u + (s * w) / 2, y0, s < 0 ? d : d + t), f.at(u + (s * w) / 2, y0, s < 0 ? d + t : d), f.at(u + (s * w) / 2, y1, s < 0 ? d + t : d), f.at(u + (s * w) / 2, y1, s < 0 ? d : d + t)] as const; f.k.quad('metal', ...q, l); } } };
    if (o.fin) posts(o.fin[0], o.fin[1], L(o.finCol ?? STEEL));
    if (o.rail) for (let j = 0; j <= nv; j += o.rows ?? 1) f.box('metal', u0, u1, y0 + j * H - o.rail[0] / 2, y0 + j * H + o.rail[0] / 2, d, d + o.rail[1], L(o.railCol ?? o.finCol ?? STEEL));
  });
}
/** A parapet, the deck behind it, a rail; its top at y. */
export function top(k: Kit, ring: V2[], y: number, drop: number, col: RGB, deck: RGB = rgb(118, 120, 116), rail = true) {
  k.roof('stone', ring, y, drop, 0.4, L(col, 1.2, 0), { col: deck });
  if (rail) k.detail(() => { for (const f of k.faces(ring)) { for (const q of [0.35, 0.7]) f.box('metal', 0.3, f.len - 0.3, y + q, y + q + 0.05, -0.3, -0.25, L(STEEL)); for (let u = 0.4; u < f.len; u += 2.4) f.box('metal', u - 0.03, u + 0.03, y, y + 0.72, -0.3, -0.25, L(STEEL)); } });
}
/** A ring and an H on a landing deck at y. */
export function pad(k: Kit, c: V2, r: number, y: number, yaw: number, deck = true, col: RGB = rgb(84, 104, 92)) {
  const N = 24, at = (q: number, i: number): V3 => [c[0] + q * Math.cos((i / N) * 6.2832), y + 0.03, c[1] + q * Math.sin((i / N) * 6.2832)], w = L(rgb(206, 206, 198)), C = Math.cos(yaw), S = Math.sin(yaw), p = (a: number, b: number): V3 => [c[0] + a * C + b * S, y + 0.035, c[1] - a * S + b * C];
  if (deck) k.box('conc', c[0], y - 0.5, c[1], r * 1.25, 0.5, r * 1.25, yaw, L(col));
  for (let i = 0; i < N; i++) k.quad('conc', at(r * 0.9, i), at(r * 0.9, i + 1), at(r, i + 1), at(r, i), w);
  for (const e of [-0.28, 0.28]) k.bar('conc', p(e * r, -0.42 * r), p(e * r, 0.42 * r), 0.1 * r, 0.02, w);
  k.bar('conc', p(-0.28 * r, 0), p(0.28 * r, 0), 0.1 * r, 0.02, w);
}
/** A tree with leaves, h high, its crown in clumps on forked boughs; three props of wood if it is new. */
export function tree(k: Kit, x: number, z: number, h: number, seed: number, o: { props?: boolean; y?: number } = {}) {
  const R = rng(seed * 31 + 5), b = L(rgb(88, 76, 66)), y = o.y ?? 0, fork = h * 0.38, t: V3 = [x + (R() - 0.5) * 0.3, y + fork, z + (R() - 0.5) * 0.3];
  k.bar('conc', [x, y - 0.1, z], t, h * 0.03, h * 0.03, b);
  const n = 6, a0 = R() * 6.28;
  for (let i = 0; i < n; i++) {
    const a = a0 + (i * 6.2832) / (n - 1), q = i === n - 1 ? 0 : h * (0.17 + 0.06 * R()), e: V3 = [x + Math.cos(a) * q, y + h * (i === n - 1 ? 0.7 : 0.48 + 0.12 * R()), z + Math.sin(a) * q];
    k.bar('conc', t, e, h * 0.014, h * 0.014, b), k.shrub(e[0], e[1] - h * 0.05, e[2], h * (0.2 + 0.04 * R()), seed * 13 + i);
  }
  if (o.props) k.detail(() => { for (let i = 0; i < 3; i++) { const a = a0 + i * 2.094; k.bar('metal', [x + Math.cos(a) * h * 0.2, y, z + Math.sin(a) * h * 0.2], [x, y + h * 0.3, z], 0.06, 0.06, L(rgb(158, 124, 88))); } });
}
/** Steps the breadth of a front, `n` of them, going up towards the wall (they are low enough to walk over as a slab). */
export function steps(f: Face, u0: number, u1: number, n: number, rise: number, tread: number, d: number, col: RGB) {
  for (let i = 0; i < n; i++) f.box('stone', u0, u1, i * rise, (i + 1) * rise, d, d + (n - i) * tread, L(shade(col, i % 2 ? 1.03 : 0.97), 1.8, 0));
}
/** A wall of granite courses with a name on it, both sides finished. */
export function nameWall(k: Kit, a: V2, b: V2, h: number, t: number, col: RGB, write: (f: Face) => void, cap?: RGB) {
  const f = new Face(k, a, b); f.box('stone', 0, f.len, 0, h, -t, 0, L(col, 1.2, 0.5), true); f.box('stone', -0.05, f.len + 0.05, h, h + 0.1, -t - 0.05, 0.05, L(cap ?? shade(col, 0.85), 1.2, 0), true); write(f);
}
/** A dish on a stand, looking up towards `to`. */
export function dish(k: Kit, x: number, y: number, z: number, r: number, to: number, col: RGB = rgb(206, 208, 206)) {
  const N = 16, C = Math.cos(to), S = Math.sin(to), up: V3 = [C * 0.72, 0.7, S * 0.72], s: V3 = [-S, 0, C], v: V3 = [-C * 0.7, 0.72, -S * 0.7], c: V3 = [x, y + r * 1.15, z];
  const at = (q: number, i: number, e: number): V3 => { const a = (i / N) * 6.2832, p = Math.cos(a) * q, w = Math.sin(a) * q; return [c[0] + s[0] * p + v[0] * w + up[0] * e, c[1] + v[1] * w + up[1] * e, c[2] + s[2] * p + v[2] * w + up[2] * e]; };
  k.bar('metal', [x, y, z], c, 0.16 * r, 0.16 * r, L(shade(col, 0.7)));
  for (const [a, b, e, g] of [[0, 0.55, 0, 0.1], [0.55, 1, 0.1, 0.34]] as const) for (let i = 0; i < N; i++) { const q = [at(a * r, i, e * r), at(b * r, i, g * r), at(b * r, i + 1, g * r), at(a * r, i + 1, e * r)] as const; k.quad('metal', ...q, L(col)), k.quad('metal', q[3], q[2], q[1], q[0], L(shade(col, 0.8))); }
  k.detail(() => { const t = at(0, 0, r * 0.8); for (const i of [0, 5, 11]) k.bar('metal', at(r * 0.95, i, r * 0.33), t, 0.03, 0.03, L(DARK)); ball(k, 'metal', t, r * 0.07, L(rgb(190, 190, 186)), 6); });
}
/** A lattice mast, four legs leaning in, rings of red and white. */
export function lattice4(k: Kit, x: number, z: number, y0: number, y1: number, r0: number, r1: number, n: number, red: RGB = rgb(166, 62, 46), white: RGB = rgb(208, 206, 200), yaw = 0.66) {
  const p = (i: number, t: number): V3 => { const r = r0 + (r1 - r0) * Math.min(1, t * 1.25), a = yaw + (i * Math.PI) / 2; return [x + Math.cos(a) * r, y0 + (y1 - y0) * t, z + Math.sin(a) * r]; };
  for (let j = 0; j < n; j++) { const a = j / n, b = (j + 1) / n, c = L(Math.floor(j / 2) % 2 ? white : red), w = Math.max(0.1, r0 * 0.06 * (1.3 - a)); for (let i = 0; i < 4; i++) { k.bar('metal', p(i, a), p(i, b), w, w, c); k.detail(() => { k.bar('metal', p(i, b), p(i + 1, b), w * 0.6, w * 0.6, c), k.bar('metal', p(i, a), p(i + 1, b), w * 0.5, w * 0.5, c), k.bar('metal', p(i + 1, a), p(i, b), w * 0.5, w * 0.5, c); }); } }
}
/** The face of a list that looks most along (x, z). */
export const facing = (F: Face[], x: number, z: number, min = 6) => F.filter((f) => f.len > min).sort((a, b) => b.n[0] * x + b.n[1] * z - a.n[0] * x - a.n[1] * z)[0];
/** Ring of a plan's box with its corners stepped in by c. */
export const notched = (p: Plan, u0: number, u1: number, v0: number, v1: number, c: number): V2[] => [[u0 + c, v0], [u1 - c, v0], [u1 - c, v0 + c], [u1, v0 + c], [u1, v1 - c], [u1 - c, v1 - c], [u1 - c, v1], [u0 + c, v1], [u0 + c, v1 - c], [u0, v1 - c], [u0, v0 + c], [u0 + c, v0 + c]].map(([u, v]) => p.xz(u, v));
