// 구로·문래·양평: what its work blocks share — skins of glass in storeys with bands between them, shops behind piers, yards, roofs
// (docs/districts/guro.md).
import { Face, rgb, rng, shade, type Kit, type Look, type Mat, type RGB, type V2 } from '../../kit';
import { cut, setText } from '../../letters';
import type { Trade } from '../../trades';
import { bed, bench, bollards, camera, hall, paving, post, racks } from '../yeouido/street';
import { pad } from '../yeouido/blocks';
import { bicycle, drain, meters } from '../ydp/fittings';
import { awning, coping, DARK, fin, front, L, parapet, roofRow, service, slat, STEEL, topGear, WARM } from '../gongdeok/parts';
import type names from './names.json';

export { awning, bed, bench, bicycle, bollards, camera, coping, DARK, drain, fin, front, hall, L, meters, pad, parapet, paving, post, racks, roofRow, service, slat, STEEL, topGear, WARM };
export type Name = keyof typeof names;

export interface Skin {
  /** Storeys, and how wide a pane is. */
  n: number;
  w?: number;
  glass: RGB;
  /** The band at every floor: how high, how far out, its colour and what it is made of. */
  band?: number;
  out?: number;
  col?: RGB;
  mat?: Mat;
  /** Level lines in a storey besides the floors. */
  rows?: number;
  /** Uprights near by: width, depth, colour. */
  post?: [number, number];
  postCol?: RGB;
  d?: number;
  /** One pane in so many stands open, one in so many is a louvre in the band. */
  open?: number;
  vent?: number;
  seed?: number;
  use?: number;
}
/** Storeys of glass with a band across every floor; near by its uprights, the lights that stand open, the louvres. */
export function skin(f: Face, u0: number, u1: number, y0: number, y1: number, o: Skin) {
  const k = f.k, w = o.w ?? 1.5, n = o.n, h = (y1 - y0) / n, m = Math.max(1, Math.round((u1 - u0) / w)), W = (u1 - u0) / m, r = o.rows ?? 2, d = o.d ?? 0, b = o.band ?? 0.9, e = o.out ?? 0.1, c = o.col ?? rgb(176, 180, 180), R = rng((o.seed ?? 1) * 7 + 3);
  f.glass(u0, u1, y0, y1, d, { nu: m, nv: n * r, col: o.glass, line: 0.03, use: o.use ?? 0 });
  const bl = L(c, W * 2, 0), bm = o.mat ?? 'metal';
  if (b > 0) for (let j = 0; j < n; j++) f.rect(bm, u0, u1, y0 + j * h, y0 + j * h + b, d + e, bl);
  if (b > 0) k.detail(() => { for (let j = 0; j < n; j++) for (const [y, t] of [[y0 + j * h, 0], [y0 + j * h + b, 1]]) k.quad(bm, f.at(u0, y, t ? d + e : d), f.at(u1, y, t ? d + e : d), f.at(u1, y, t ? d : d + e), f.at(u0, y, t ? d : d + e), bl); });
  k.detail(() => {
    const p = o.post ?? [0.06, 0.07], pc = L(o.postCol ?? shade(c, 0.8)), dk = L(rgb(26, 32, 36));
    for (let i = 0; i <= m; i++) f.rect('metal', u0 + i * W - p[0] / 2, u0 + i * W + p[0] / 2, y0, y1, d + p[1], pc);
    for (let j = 0; j < n; j++) {
      const y = y0 + j * h;
      f.box('metal', u0, u1, y + b + (h - b) * 0.36, y + b + (h - b) * 0.36 + 0.06, d, d + p[1], pc);
      for (let i = 0; i < m; i++) {
        const q = R(), a = u0 + i * W;
        if (q < (o.open ?? 0.05)) {
          // a light pushed out at its foot
          const t = y + b + (h - b) * 0.36, v = y + b + 0.04; k.quad('conc', f.at(a + 0.05, v, d + 0.42), f.at(a + W - 0.05, v, d + 0.42), f.at(a + W - 0.05, t, d + 0.08), f.at(a + 0.05, t, d + 0.08), dk);
          k.quad('conc', f.at(a + W - 0.05, v, d + 0.42), f.at(a + 0.05, v, d + 0.42), f.at(a + 0.05, t, d + 0.07), f.at(a + W - 0.05, t, d + 0.07), dk);
        } else if (b > 0.4 && q > 1 - (o.vent ?? 0.06)) { f.box('metal', a + 0.1, a + W - 0.1, y + b * 0.25, y + b * 0.8, d, d + e + 0.03, L(shade(c, 0.72), 0, 0.09)); }
      }
    }
  });
}

/** Shops between piers with a lit board over each: `t` the glass's top, `y1` the piers' top. */
export function shops(k: Kit, f: Face, u0: number, u1: number, y1: number, n: number, trades: readonly Trade[], names: (Name | null)[], seed: number, o: { look: Look; pier?: number; board?: RGB[]; top?: number; out?: number; d?: number; deep?: number; m?: Mat; letter?: RGB }) {
  const t = o.top ?? 3.3, w = (u1 - u0) / n, p = o.pier ?? 0.8, B = o.board ?? [rgb(56, 58, 62), rgb(120, 52, 46), rgb(50, 78, 72), rgb(150, 146, 138)], d = o.d ?? 0, r = o.deep ?? 0.5;
  front(k, f, u0, u1, 0, t, n, p, trades, seed, { look: o.look, door: 1, deep: r, d, m: o.m, out: o.out });
  for (let i = 0; i < n; i++) {
    const a = u0 + i * w + p / 2, b = u0 + (i + 1) * w - p / 2, id = names[i % names.length], c = B[(seed + i) % B.length];
    f.box('metal', a, b, t, Math.min(y1, t + 0.95), d - r - 0.05, d - r + 0.45, L(c, 2.4, 0)); if (y1 > t + 1) f.glass(a, b, t + 0.95, y1, d - r, { nu: Math.max(2, Math.round((b - a) / 1.5)), nv: 1, col: rgb(50, 62, 66), use: 2 });
    f.rect(o.m ?? 'stone', a - p, a, t, y1, d + (o.out ?? 0), o.look); if (i === n - 1) f.rect(o.m ?? 'stone', b, b + p / 2, t, y1, d + (o.out ?? 0), o.look);
    k.detail(() => {
      if (id) f.letters(id as never, (a + b) / 2, t + 0.24, 0.48, { col: o.letter ?? (c[0] > 0.25 ? rgb(52, 50, 48) : rgb(226, 222, 210)), d: d - r + 0.47, t: 0.07, day: 0.15, night: 1.5, fit: undefined });
      f.wash(a + 0.1, b - 0.1, t - 0.05, 0.4, d - r + 0.06, rgb(86, 80, 66));
      // a poster on the glass, a menu board, a tub
      const R = rng(seed * 5 + i); if (R() < 0.6) f.box('metal', a + 0.15, a + 0.2, 0, 1.15, d - r + 0.3, d - r + 0.8, L(rgb(60, 52, 46))), f.rect('face', a + 0.14, a + 0.7, 0.2, 1.1, d - r + 0.03, L([rgb(176, 92, 66), rgb(206, 196, 170), rgb(92, 116, 128)][i % 3], 0.03, 0.2));
      if (R() < 0.5) { const q = f.xz(b - 0.45, d + 0.35); k.tube('stone', q[0], q[1], 0.28, 0, 0.5, L(rgb(120, 112, 102)), 10), k.shrub(q[0], 0.48, q[1], 0.42, seed * 11 + i); }
    });
  }
}
/** A tree with leaves, h high: the crown's main clumps seen from afar, the rest of them and the forks near by. */
export function tree(k: Kit, x: number, z: number, h: number, seed: number, o: { y?: number } = {}) {
  const R = rng(seed * 31 + 5), b = L(rgb(88, 76, 66)), y = o.y ?? 0, t: [number, number, number] = [x + (R() - 0.5) * 0.3, y + h * 0.4, z + (R() - 0.5) * 0.3], a0 = R() * 6.28;
  k.bar('conc', [x, y - 0.1, z], t, h * 0.03, h * 0.03, b);
  const clump = (i: number, n: number, q: number, v: number, r: number) => { const a = a0 + (i * 6.2832) / n, e: [number, number, number] = [x + Math.cos(a) * h * q, y + h * v, z + Math.sin(a) * h * q]; k.detail(() => k.bar('conc', t, e, h * 0.014, h * 0.014, b)), k.shrub(e[0], e[1] - h * 0.05, e[2], h * r, seed * 13 + i); };
  for (let i = 0; i < 3; i++) clump(i, 3, i ? 0.17 : 0.05, i ? 0.54 : 0.7, 0.25);
  k.detail(() => { for (let i = 0; i < 4; i++) clump(i + 0.5, 4, 0.2 + 0.04 * R(), 0.46 + 0.12 * R(), 0.2); });
}
/** A bed of hedge and young trees along a front, with its stone edge. */
export function strip(k: Kit, f: Face, u0: number, u1: number, d0: number, d1: number, seed: number, o: { trees?: number; h?: number; th?: number; pines?: number[]; col?: RGB } = {}) {
  bed(k, [f.xz(u0, d0), f.xz(u1, d0), f.xz(u1, d1), f.xz(u0, d1)], { seed, h: o.h ?? 0.4, dense: 1.3, col: o.col ?? rgb(132, 130, 124), pines: o.pines });
  for (let i = 0; i < (o.trees ?? 0); i++) { const p = f.xz(u0 + ((i + 0.5) * (u1 - u0)) / (o.trees ?? 1), (d0 + d1) / 2); tree(k, p[0], p[1], (o.th ?? 6) * (0.9 + 0.06 * (i % 4)), seed * 3 + i); }
}
/** Slabs before a front. */
export const apron = (k: Kit, f: Face, d: number, col: RGB, slab = 0.6, u0 = 0, u1 = f.len) => paving(k, [f.xz(u0, 0.1), f.xz(u1, 0.1), f.xz(u1, d), f.xz(u0, d)], col, slab);
/** A house over the stairs of a roof, in the turn of `f`: middle (u, d) on it, half sizes. */
export const hut = (k: Kit, f: Face, u: number, d: number, hx: number, hz: number, y: number, h: number, l: Look, m: Mat = 'conc') => { const p = f.xz(u, d); k.box(m, p[0], y, p[1], hx, h, hz, Math.atan2(-f.t[1], f.t[0]), l); };
/** The box of a plan: its middle, half sizes and turn, as corners. */
export const turned = (c: V2, hx: number, hz: number, yaw: number): V2[] => { const C = Math.cos(yaw), S = Math.sin(yaw); return ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as V2[]).map(([a, b]) => [c[0] + a * hx * C - b * hz * S, c[1] + a * hx * S + b * hz * C]); };
/** Points of a quad (p0 p1 p2 p3) by its two ways, 0..1 each. */
export const on = (q: V2[], s: number, t: number): V2 => { const m = (a: V2, b: V2, r: number): V2 => [a[0] + (b[0] - a[0]) * r, a[1] + (b[1] - a[1]) * r]; return m(m(q[0], q[1], s), m(q[3], q[2], s), t); };
/** A sub-box of a quad. */
export const cell = (q: V2[], s0: number, s1: number, t0: number, t1: number): V2[] => [on(q, s0, t0), on(q, s1, t0), on(q, s1, t1), on(q, s0, t1)];
/** Low posts with a chain of rails, as along the roads here. */
export function rail(k: Kit, a: V2, b: V2) {
  const f = new Face(k, a, b), n = Math.max(1, Math.round(f.len / 2));
  k.detail(() => { for (let i = 0; i <= n; i++) { const p = f.xz((i * f.len) / n); k.tube('metal', p[0], p[1], 0.045, 0, 0.95, L(STEEL), 6); } for (const y of [0.45, 0.88]) k.bar('metal', f.at(0, y), f.at(f.len, y), 0.05, 0.05, L(STEEL)); });
}
/** Solid letters turned a quarter, running down a wall: their feet at u, the first at y, `size` high. */
export function down(k: Kit, f: Face, id: Name, u: number, y: number, size: number, col: RGB, d = 0.06, t = 0.14, night = 1.4) {
  const s = setText(id), q = size / (s.hi - s.lo), P = (x: number, v: number, e: number) => f.at(u + (v - s.lo) * q, y - x * q, e), face: Look = { col, aux: [0.12, night, 0] }, side = L(shade(col, 0.5));
  for (const { ch, x } of s.at) for (const c of cut(s.font, ch)) {
    for (let i = 0; i < c.tris.length; i += 3) { const v = [0, 1, 2].map((j) => c.tris[i + j] * 2).map((j) => P(x + c.pts[j], c.pts[j + 1], d + t)); k.tri('face', v[0], v[1], v[2], face); }
    k.detail(() => { for (const r of c.rings) for (let n = r.p.length / 2, i = 0; i < n; i++) { const a = i * 2, b = ((i + 1) % n) * 2; k.quad('metal', P(x + r.p[a], r.p[a + 1], d), P(x + r.p[b], r.p[b + 1], d), P(x + r.p[b], r.p[b + 1], d + t), P(x + r.p[a], r.p[a + 1], d + t), side); } });
  }
  return s.w * q;
}
