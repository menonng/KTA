// What stands in the department store's shops, by trade, and who sells it: one builder a storey (shown from inside only). Made of few
// plain shapes that come again and again, so that six storeys of them stay near 200,000 triangles.
import { guest, shelves, table } from '../../indoors';
import { Face, rgb, rng, shade, type Kit, type Look, type RGB, type V2, type V3 } from '../../kit';
import { A0, BAYS6, CEIL, CORES, FL, ov, POOLS, S } from './storefloors';
import { lit, OAK, P3, paved, ring, STEEL, WHITE, YAW } from './storein';
import { drum, qd } from './storeparts';
import { bays, toward, type Bay, type Kind } from './storeshops';

type R = () => number;
const WEAR: RGB[] = [rgb(40, 42, 48), rgb(206, 198, 184), rgb(150, 130, 104), rgb(72, 84, 104), rgb(112, 118, 104), rgb(132, 86, 78), rgb(186, 166, 138), rgb(92, 110, 126), rgb(176, 176, 174)];
const SKINS = [rgb(30, 25, 22), rgb(44, 33, 28), rgb(74, 52, 38)], COAT = [rgb(38, 40, 46), rgb(196, 190, 180), rgb(120, 104, 88), rgb(70, 86, 110)];
const pick = <T,>(r: R, l: readonly T[]) => l[Math.floor(r() * l.length)];
const up3: V3 = [0, 1, 0];
/** Somebody at u, d of a face (d in from it below 0), turned from looking out by `turn`. */
const seller = (k: Kit, f: Face, u: number, y: number, d: number, turn: number, r: R, sits = false) => guest(k, ...f.at(u, y, d), Math.atan2(f.n[0], f.n[1]) + turn, sits, pick(r, COAT), pick(r, SKINS), 1.4);
/** A box seen from all sides but below, its top another colour. */
const box = (f: Face, u0: number, u1: number, y0: number, y1: number, d0: number, d1: number, c: RGB, g = 0.16) => f.box('inn', u0, u1, y0, y1, Math.min(d0, d1), Math.max(d0, d1), lit(c, 2, g));
/** A figure of white plaster in clothes: about a hundred triangles. */
export function doll(k: Kit, p: V3, yaw: number, top: RGB, low: RGB, r: R) {
  const C = Math.cos(yaw), s = Math.sin(yaw), at = (a: number, h: number, b: number): V3 => [p[0] + a * C + b * s, p[1] + h, p[2] - a * s + b * C], skirt = r() < 0.4, pale = lit(rgb(206, 202, 194), 1.5, 0.22), L = [lit(low, 1.5, 0.16), lit(top, 1.5, 0.16)];
  const loft = (q: [number, number, number][], l: Look) => { for (let i = 0; i + 1 < q.length; i++) for (let j = 0; j < 5; j++) { const P = (e: [number, number, number], n: number) => at(Math.cos(n * 1.2566) * e[1], e[0], Math.sin(n * 1.2566) * e[2]); qd(k, P(q[i], j + 1), P(q[i], j), P(q[i + 1], j), P(q[i + 1], j + 1), l); } };
  for (const e of [-0.09, 0.09]) k.bar('inn', at(e, 0.02, e * 0.6), at(e, 0.95, 0), 0.1, 0.11, skirt ? pale : L[0]);
  loft(skirt ? [[0.42, 0.3, 0.26], [1.02, 0.15, 0.11]] : [[0.84, 0.17, 0.12], [1.02, 0.15, 0.11]], L[0]), loft([[1, 0.16, 0.12], [1.3, 0.19, 0.13], [1.47, 0.1, 0.08]], L[1]), loft([[1.45, 0.05, 0.05], [1.58, 0.08, 0.1], [1.74, 0.065, 0.08], [1.79, 0.01, 0.01]], pale);
  for (const e of [-1, 1]) k.bar('inn', at(e * 0.2, 1.42, 0), at(e * 0.26, 0.9, 0.06), 0.08, 0.09, L[1]);
}
/** Clothes on a rail along the face at depth d, from wires or on two posts. */
export function hang(k: Kit, f: Face, u0: number, u1: number, y: number, d: number, r: R, o: { up?: number; post?: boolean; pal?: RGB[] } = {}) {
  const dk = lit(o.up ? rgb(34, 34, 36) : STEEL, 2, 0.12), h = y + 1.55, pal = o.pal ?? WEAR; let c = pick(r, pal), l = 0.8;
  k.bar('inn', f.at(u0, h, d), f.at(u1, h, d), 0.035, 0.035, dk);
  if (o.up) for (const u of [u0 + 0.1, u1 - 0.1]) for (const e of [-0.14, 0.14]) k.bar('inn', f.at(u, h, d), f.at(u + e, o.up, d), 0.025, 0.025, dk);
  else if (o.post !== false) for (const u of [u0, u1]) k.bar('inn', f.at(u, y, d), f.at(u, h, d), 0.035, 0.035, dk);
  for (let u = u0 + 0.12; u < u1 - 0.08; u += 0.17) {
    if (r() < 0.25) (c = pick(r, pal)), (l = 0.66 + r() * 0.5);
    const q = lit(shade(c, 0.85 + r() * 0.3), 2, 0.2), a = h - 0.06, b = a - l, P = (e: number, t: number, z: number): V3 => f.at(u + e, t, d + z);
qd(k, P(0, b, -0.22), P(0, b, 0.22), P(0, a, 0.18), P(0, a, -0.18), q), qd(k, P(-0.03, b, 0.2), P(0.09, b, 0.24), P(0.07, a, 0.18), P(0, a, 0.16), q);
  }
}
/** A small thing: front, sides and top alone. */
const thing = (k: Kit, f: Face, u0: number, u1: number, y0: number, y1: number, d0: number, d1: number, c: RGB, g = 0.18) => { const P = (u: number, y: number, d: number) => f.at(u, y, d), l = lit(c, 2, g); qd(k, P(u0, y0, d1), P(u1, y0, d1), P(u1, y1, d1), P(u0, y1, d1), l), qd(k, P(u0, y0, d0), P(u0, y0, d1), P(u0, y1, d1), P(u0, y1, d0), l), qd(k, P(u1, y0, d1), P(u1, y0, d0), P(u1, y1, d0), P(u1, y1, d1), l), qd(k, P(u0, y1, d1), P(u1, y1, d1), P(u1, y1, d0), P(u0, y1, d0), l); };
/** Boards on a wall with bags (or shoes) under their lamps. */
function boards(k: Kit, f: Face, u0: number, u1: number, y: number, rows: number, d: number, r: R, what: 'bag' | 'shoe' | 'pot', back?: RGB) {
  if (back) f.rect('inn', u0, u1, y + 0.4, y + 0.72 + Math.min(rows, 3) * 0.66, d + 0.02, lit(back, 2, 0.5));
  rows = Math.min(rows, 3);
  for (let i = 0; i < rows; i++) {
    const h = y + 0.6 + i * 0.68, bd = lit(rgb(200, 196, 188), 2, 0.3); qd(k, f.at(u0, h, d + 0.36), f.at(u1, h, d + 0.36), f.at(u1, h, d), f.at(u0, h, d), bd), f.rect('inn', u0, u1, h - 0.04, h, d + 0.36, bd);
    f.rect('inn', u0 + 0.05, u1 - 0.05, h - 0.06, h - 0.03, d + 0.3, lit(rgb(255, 240, 214), 2, 1.3));
    for (let u = u0 + 0.3; u < u1 - 0.25; u += what === 'shoe' ? 0.46 : 0.72 + r() * 0.24) {
      const c = pick(r, WEAR), q = d + 0.18;
      if (what === 'shoe') thing(k, f, u - 0.11, u + 0.11, h, h + 0.09 + 0.05 * r(), q - 0.13, q + 0.13, c);
      else if (what === 'pot') { const p = f.at(u, h, q); drum(k, p[0], p[2], 0.1 + 0.05 * r(), h, h + 0.14 + 0.18 * r(), lit(shade(pick(r, [rgb(196, 188, 172), rgb(92, 106, 112), rgb(150, 100, 76), rgb(210, 206, 196)]), 1), 2, 0.2), 5); }
      else { const w = 0.14 + 0.05 * r(), t = 0.2 + 0.08 * r(); const H = lit(shade(c, 0.7), 2, 0.1), P = (e: number, v: number): V3 => f.at(u + e, h + v, q); thing(k, f, u - w, u + w, h, h + t, q - 0.07, q + 0.07, c), qd(k, P(-w * 0.6, t), P(-w * 0.6 + 0.03, t), P(0.01, t + 0.13), P(-0.01, t + 0.13), H), qd(k, P(w * 0.6 - 0.03, t), P(w * 0.6, t), P(0.01, t + 0.13), P(-0.01, t + 0.13), H); }
    }
  }
}
/** A counter of glass with a lit inside. */
function glassCase(k: Kit, f: Face, u0: number, u1: number, y: number, d0: number, d1: number, c: RGB, r: R) {
  box(f, u0, u1, y, y + 0.72, d0, d1, c, 0.2), f.box('inn', u0 + 0.04, u1 - 0.04, y + 0.72, y + 0.76, d0 + 0.04, d1 - 0.04, lit(rgb(232, 224, 208), 2, 0.9));
  for (let u = u0 + 0.2; u < u1 - 0.1; u += 0.26) box(f, u - 0.05, u + 0.05, y + 0.76, y + 0.82 + 0.06 * r(), (d0 + d1) / 2 - 0.06, (d0 + d1) / 2 + 0.06, pick(r, [rgb(206, 176, 110), rgb(190, 192, 196), rgb(40, 40, 44)]), 0.5);
  f.box('pane', u0, u1, y + 0.76, y + 1.02, d0, d1, { col: [1, 1, 1], aux: [0.06, 1, 0] });
}
const seatOf = (k: Kit, p: V3, yaw: number, c: RGB, back = true) => { const C = Math.cos(yaw), s = Math.sin(yaw), at = (a: number, b: number): V2 => [p[0] + a * C + b * s, p[2] - a * s + b * C], l = lit(c, 2, 0.14); k.box('inn', p[0], p[1] + 0.4, p[2], 0.21, 0.07, 0.21, yaw, l); if (back) { const q = at(0, -0.2); k.box('inn', q[0], p[1] + 0.47, q[1], 0.2, 0.36, 0.025, yaw, l); } k.box('inn', p[0], p[1], p[2], 0.025, 0.4, 0.025, yaw, lit(rgb(60, 52, 44), 2, 0.1)); };
/** A table for two to four at (u, d), people at it or not. */
function dine(k: Kit, f: Face, u: number, y: number, d: number, r: R, seats: RGB, top: RGB, full = 0.3) {
  const c = f.at(u, y, d), yaw = Math.atan2(f.n[0], f.n[1]);
  k.box('inn', c[0], y + 0.7, c[2], 0.42, 0.04, 0.36, yaw, lit(top, 2, 0.24)), k.box('inn', c[0], y, c[2], 0.04, 0.7, 0.04, yaw, lit(rgb(50, 46, 42), 2, 0.1));
  for (const e of [-1, 1]) { const q = f.at(u + e * 0.68, y, d); seatOf(k, q, yaw - e * 1.5708, seats); if (r() < full) guest(k, q[0], y + 0.47, q[2], yaw - e * 1.5708, true, pick(r, COAT), pick(r, SKINS), 1.4), box(f, u + e * 0.2 - 0.11, u + e * 0.2 + 0.11, y + 0.74, y + 0.78, d - 0.11, d + 0.11, rgb(212, 206, 194), 0.3); }
}
const pendant = (k: Kit, c: V3, top: number, col: RGB) => { k.bar('inn', c, [c[0], top, c[2]], 0.012, 0.012, lit(rgb(40, 38, 36), 2)), drum(k, c[0], c[2], 0.2, c[1] - 0.16, c[1], lit(col, 2, 1.3), 8); };

/** One shop, by its trade. */
function shop(k: Kit, b: Bay) {
  const { f, w, deep: D, y, top, floor: i } = b, here = (b.n * 7 + i * 3) % (i > 3 ? 3 : 4) === 0, who = (...q: Parameters<typeof seller>) => { if (here) seller(...q); }, kind = b.shop[1], r = rng(900 + i * 97 + b.n * 13), B = -D + 0.03, m = w / 2, T = i === 2 ? top - 0.1 : top - 0.05;
  const counter = (u0: number, u1: number, d: number, c: RGB, clerk = true) => { box(f, u0, u1, y, y + 1, d - 0.3, d + 0.3, c), box(f, u0 - 0.05, u1 + 0.05, y + 1, y + 1.05, d - 0.35, d + 0.35, rgb(206, 200, 190), 0.3), box(f, u0 + 0.3, u0 + 0.62, y + 1.05, y + 1.32, d - 0.02, d + 0.02, rgb(32, 34, 38)); if (clerk) who(k, f, (u0 + u1) / 2, y, d - 0.75, 0, r); };
  const rug = (u0: number, u1: number, d0: number, d1: number, c: RGB) => q(u0, u1, d0, d1, 0.015, c), q = (u0: number, u1: number, d0: number, d1: number, h: number, c: RGB) => qd(k, f.at(u0, y + h, d1), f.at(u1, y + h, d1), f.at(u1, y + h, d0), f.at(u0, y + h, d0), lit(c, 2, 0.2));
  const isle = (u0: number, u1: number, d: number, pal: RGB[] = WEAR) => { box(f, u0, u1, y + 0.72, y + 0.78, d - 0.45, d + 0.45, rgb(180, 172, 158), 0.24); for (const u of [u0 + 0.15, u1 - 0.15]) box(f, u - 0.08, u + 0.08, y, y + 0.72, d - 0.35, d + 0.35, rgb(140, 132, 120)); for (let u = u0 + 0.25; u < u1 - 0.2; u += 0.42) thing(k, f, u - 0.15, u + 0.15, y + 0.78, y + 0.84 + 0.1 * r(), d - 0.18, d + 0.18, pick(r, pal), 0.22); };
  const two = (c?: RGB) => { if (b.n % 3 === 2) return; box(f, m * 0.18, m * 0.7, y, y + 0.16, -1.5, -0.7, rgb(206, 202, 194), 0.3); for (const t of b.n % 2 ? [0.3, 0.55] : [0.44]) doll(k, f.at(m * t, y + 0.16, -1.1), Math.atan2(f.n[0], f.n[1]) + (r() - 0.5), c ?? pick(r, WEAR), pick(r, WEAR), r); };
  if (i === 0) {
    // (the first floor's: panes on both sides of the door, show blocks behind them)
    for (const [p0, p1] of [[0.35, w * 0.3], [w * 0.7, w - 0.35]]) { f.pane(p0, p1, y + 0.1, y + 4.3, -0.1, 0.05, 1); for (const u of [p0, p1]) f.box('inn', u - 0.03, u + 0.03, y, y + 4.3, -0.14, -0.06, lit(rgb(170, 140, 92), 1.4, 0.2)); f.box('inn', p0, p1, y, y + 0.1, -0.16, -0.02, lit(rgb(60, 54, 48), 1.4, 0.1)); box(f, p0 + 0.25, p1 - 0.25, y, y + 0.4, -1.2, -0.45, rgb(200, 190, 174), 0.34); }
    const u = w * 0.15; if (kind === 'lux') doll(k, f.at(u, y + 0.4, -0.8), Math.atan2(f.n[0], f.n[1]), pick(r, WEAR), pick(r, WEAR), r), doll(k, f.at(w - u, y + 0.4, -0.8), Math.atan2(f.n[0], f.n[1]), pick(r, WEAR), pick(r, WEAR), r);
    else for (const e of [u, w - u]) { box(f, e - 0.16, e + 0.16, y + 0.4, y + 1.15, -0.95, -0.65, rgb(150, 140, 126), 0.3), box(f, e - 0.14, e + 0.14, y + 1.15, y + 1.42, -0.86, -0.74, pick(r, WEAR), 0.3); }
    if (b.n % 3 === 0) f.box('inn', w * 0.7 + 0.5, w - 0.6, y + 0.6, y + 3.6, -1.35, -1.25, lit(rgb(30, 30, 32), 2)), f.pic(b.n % 2 ? 'store_led1' : 'store_led2', w * 0.7 + 0.55, w - 0.65, y + 0.65, y + 3.55, -1.24, 1.2, 1.5);
  }
  switch (kind) {
    case 'bag': boards(k, f, 0.5, m - 0.3, y, 4, B, r, 'bag', rgb(190, 178, 158)), boards(k, f, m + 0.3, w - 0.5, y, 4, B, r, 'bag', rgb(190, 178, 158)), glassCase(k, f, m - 1.3, m + 1.3, y, -4.3, -3.6, rgb(96, 82, 68), r), who(k, f, m + 0.5, y, -5, 0, r); if (i) two(); break;
    case 'jewel': case 'watch': {
      const c = kind === 'watch' ? rgb(70, 62, 56) : rgb(168, 158, 148);
      for (const [a, e, d] of [[0.7, m - 0.6, -2.6], [m + 0.6, w - 0.7, -2.6], [m - 1.6, m + 1.6, -5]] as const) glassCase(k, f, a, e, y, d - 0.35, d + 0.35, c, r);
      f.rect('inn', 0.5, w - 0.5, y + 0.3, y + 3.6, B, lit(kind === 'watch' ? rgb(66, 54, 46) : rgb(176, 160, 146), 2, 0.34)); for (let u = 1; u < w - 1; u += 1.5) f.box('inn', u, u + 0.9, y + 1.2, y + 2, B, B + 0.14, lit(rgb(228, 210, 176), 2, 0.9)), box(f, u + 0.3, u + 0.6, y + 1.25, y + 1.6, B + 0.14, B + 0.2, pick(r, [rgb(190, 160, 96), rgb(60, 62, 68)]), 0.3);
      who(k, f, m, y, -5.8, 0, r); break;
    }
    case 'lux': hang(k, f, 0.6, m - 0.8, y, B + 0.35, r), hang(k, f, m + 0.8, w - 0.6, y, B + 0.35, r), f.rect('inn', 0.5, w - 0.5, y + 1.75, y + 1.82, B + 0.05, lit(rgb(255, 238, 208), 2, 1.5)), isle(m - 1.1, m + 1.1, -4, [rgb(120, 84, 58), rgb(40, 38, 40), rgb(196, 184, 166)]), boards(k, f, m - 0.6, m + 0.6, y, 4, B, r, 'bag', rgb(120, 98, 76)), rug(1, w - 1, -6.2, -2.4, rgb(168, 156, 138)); break;
    case 'wear': case 'men': {
      const pal = kind === 'men' ? [rgb(38, 42, 52), rgb(84, 88, 96), rgb(132, 120, 102), rgb(186, 184, 178), rgb(60, 74, 92), rgb(92, 78, 62)] : b.n % 3 ? WEAR : [rgb(206, 196, 180), rgb(178, 150, 124), rgb(160, 120, 104), rgb(216, 212, 204)];
      hang(k, f, 0.6, w - 0.6, y, B + 0.35, r, { pal, post: false }), f.rect('inn', 0.5, w - 0.5, y + 1.8, y + 1.87, B + 0.04, lit(rgb(255, 242, 220), 2, 1.5));
      if (i === 2 && b.n % 4 === 1) f.rect('inn', 0.4, w - 0.4, y + 0.1, y + 3.4, B + 0.01, lit(rgb(182, 152, 78), 2, 0.4)); else if (i === 1 && b.n % 4 === 2) f.rect('inn', 0.4, w - 0.4, y + 0.1, y + 3.4, B + 0.01, lit(rgb(156, 112, 98), 2, 0.4));
      hang(k, f, m + 0.6, w - 1, y, -2.4, r, { pal, up: T }), isle(m - 1, m + 1, -4.6, pal), two(), counter(w - 1.9, w - 0.5, -5, rgb(150, 144, 134), b.n % 2 === 0); break;
    }
    case 'shoes': boards(k, f, 0.5, w - 0.5, y, 4, B, r, 'shoe', rgb(184, 178, 168)), boards(k, f, 0.8, m - 0.6, y - 0.1, 1, -3.4, r, 'shoe'), box(f, m - 1.2, m + 1.2, y, y + 0.42, -4.2, -3.5, rgb(170, 122, 110), 0.2), who(k, f, m + 1.9, y, -3.4, 2, r), isle(m + 0.8, w - 0.9, -1.8, [rgb(60, 52, 46), rgb(150, 120, 92)]); break;
    case 'sport': boards(k, f, m, w - 0.5, y, 4, B, r, 'shoe', rgb(168, 172, 176)), hang(k, f, 0.6, m - 0.4, y, B + 0.35, r, { pal: [rgb(44, 46, 52), rgb(206, 206, 204), rgb(70, 104, 128), rgb(168, 92, 66)], post: false }), two(rgb(200, 200, 198)), isle(m + 0.5, w - 0.8, -2.6, [rgb(200, 200, 196), rgb(70, 104, 128), rgb(44, 46, 52)]), f.pic('store_tv', m * 0.4, m * 1.5, y + 2, y + 3.2, B + 0.05, 0.9, 2), hang(k, f, m - 1.6, m + 0.2, y, -4, r, { pal: [rgb(206, 206, 204), rgb(44, 46, 52), rgb(120, 130, 90)] }), who(k, f, m + 1.6, y, -4.4, 0.4, r); break;
    case 'golf': rug(1, w - 1, -5.6, -1.6, rgb(74, 104, 66)), two(rgb(206, 204, 198)), hang(k, f, 0.6, m, y, B + 0.35, r, { pal: [rgb(206, 204, 198), rgb(92, 122, 100), rgb(170, 128, 122), rgb(54, 62, 84)], post: false }); for (let u = m + 0.5; u < w - 0.5; u += 0.55) { const p = f.at(u, y, B + 0.35); drum(k, p[0], p[2], 0.14, y, y + 0.85, lit(pick(r, [rgb(206, 202, 194), rgb(44, 46, 50), rgb(120, 60, 52)]), 2, 0.2), 7); for (const e of [-0.05, 0.05]) k.bar('inn', f.at(u + e, y + 0.8, B + 0.35), f.at(u + e * 2, y + 1.15, B + 0.35), 0.025, 0.025, lit(STEEL, 2, 0.2)); } counter(w - 2, w - 0.6, -3.6, rgb(150, 132, 106)); break;
    case 'camp': { const a = f.at(m * 0.7, y, -3.4), h = 1.9, c = lit(rgb(178, 162, 126), 2, 0.24), P = (e: number, z: number): V3 => f.at(m * 0.7 + e, y, -3.4 + z), t0: V3 = [f.at(m * 0.7, 0, -4.4)[0], y + h, f.at(m * 0.7, 0, -4.4)[2]], t1: V3 = [f.at(m * 0.7, 0, -2.4)[0], y + h, f.at(m * 0.7, 0, -2.4)[2]]; void a; for (const e of [-1.3, 1.3]) qd(k, P(e, -1), P(e, 1), t1, t0, c); k.tri('inn', P(-1.3, -1), P(1.3, -1), t0, c); rug(0.6, m * 1.2, -5, -1.8, rgb(104, 112, 84)); dine(k, f, m * 1.5, y, -3, r, rgb(92, 104, 78), rgb(150, 116, 82), 0), boards(k, f, m, w - 0.5, y, 4, B, r, 'pot', rgb(130, 118, 98)), hang(k, f, 0.6, m - 0.4, y, B + 0.35, r, { pal: [rgb(86, 96, 76), rgb(150, 84, 60), rgb(50, 56, 66)], post: false }), counter(w - 1.9, w - 0.6, -4.6, rgb(128, 100, 72)); break; }
    case 'sofa': { const c = pick(r, [rgb(150, 142, 128), rgb(108, 120, 112), rgb(150, 100, 76), rgb(92, 100, 112)]); for (const [u, d, s] of [[m * 0.9, -2.2, 1], [m * 1.1, -5.6, -1]] as const) box(f, u - 1.2, u + 1.2, y + 0.12, y + 0.44, d - 0.45, d + 0.45, c, 0.2), box(f, u - 1.2, u + 1.2, y + 0.44, y + 0.84, s > 0 ? d - 0.45 : d + 0.22, s > 0 ? d - 0.22 : d + 0.45, shade(c, 0.92), 0.2), box(f, u - 0.9, u - 0.5, y + 0.44, y + 0.76, d - 0.16, d + 0.02, rgb(190, 170, 130), 0.2); rug(0.8, w - 0.8, -6, -1.4, rgb(176, 166, 148)); table(k, ...f.at(m, y, -3.9), 0.5, 0.38, rgb(160, 122, 84), 2); pendant(k, f.at(m, y + 2.3, -3.9), T, rgb(244, 214, 164)); f.pic('store_art2', w - 1.6, w - 0.7, y + 0.9, y + 2.5, B + 0.03, 0.3, 2), boards(k, f, 0.5, m, y, 3, B, r, 'pot'); break; }
    case 'bed': for (const u of [w * 0.3, w * 0.72]) box(f, u - 0.9, u + 0.9, y + 0.1, y + 0.5, -4.6, -2.5, rgb(206, 200, 190), 0.3), box(f, u - 0.92, u + 0.92, y + 0.5, y + 0.56, -3.7, -2.45, pick(r, [rgb(126, 140, 150), rgb(176, 150, 132), rgb(132, 142, 120)]), 0.24), box(f, u - 0.95, u + 0.95, y, y + 1.2, -4.75, -4.62, rgb(150, 116, 84), 0.2), box(f, u - 0.75, u - 0.1, y + 0.5, y + 0.64, -4.55, -4.15, rgb(214, 210, 202), 0.3), box(f, u + 0.1, u + 0.75, y + 0.5, y + 0.64, -4.55, -4.15, rgb(214, 210, 202), 0.3); boards(k, f, 0.5, w - 0.5, y, 4, B, r, 'pot', rgb(180, 168, 148)), counter(w - 1.8, w - 0.5, -1.5, rgb(170, 140, 106)); break;
    case 'kitchen': boards(k, f, 0.5, w - 0.5, y, 5, B, r, 'pot', rgb(184, 172, 152)), boards(k, f, 0.7, m - 0.7, y - 0.1, 2, -4, r, 'pot'), boards(k, f, 0.9, m - 0.7, y - 0.1, 2, -2, r, 'pot'), isle(m + 0.3, w - 0.9, -2.2, [rgb(200, 192, 178), rgb(110, 122, 128)]), counter(w - 2, w - 0.6, -4.8, rgb(160, 130, 96)); break;
    case 'lamp': for (let n = 0; n < 9; n++) pendant(k, f.at(1 + ((n * 2.7) % (w - 2)), y + 2 + r() * 0.9, -1.4 - (n % 4) * 1.5), T, pick(r, [rgb(250, 214, 150), rgb(238, 196, 132), rgb(244, 226, 190)])); boards(k, f, 0.5, w - 0.5, y, 4, B, r, 'pot', rgb(140, 120, 96)), isle(m - 1.3, m + 1.3, -3.4, [rgb(206, 190, 160)]), counter(w - 1.9, w - 0.6, -5, rgb(120, 94, 70)); break;
    case 'kids': hang(k, f, 0.6, m, y - 0.35, B + 0.3, r, { pal: [rgb(196, 150, 142), rgb(132, 168, 176), rgb(206, 190, 138), rgb(206, 204, 198)], post: false }), boards(k, f, m + 0.3, w - 0.5, y, 4, B, r, 'bag', rgb(196, 208, 204)); for (const [u, d, a, h] of [[m, -3.6, 0.95, 0.3], [m, -3.6, 0.6, 0.6], [m + 1.7, -2.4, 0.45, 0.4], [m - 1.6, -2.2, 0.5, 0.34]]) { const p = f.at(u, y, d); drum(k, p[0], p[2], a, y, y + h, lit(h === 0.6 || a === 0.45 ? rgb(196, 152, 136) : rgb(138, 170, 164), 2, 0.24), 14); } k.bar('inn', f.at(m, y + 0.6, -3.6), f.at(m, T, -3.6), 0.5, 0.5, lit(rgb(196, 176, 150), 2, 0.24)), counter(w - 1.9, w - 0.6, -5.4, rgb(196, 168, 130)); break;
    case 'toy': shelves(k, f, 0.4, w - 0.4, y + 0.2, y + 3, B + 0.02, 6, 'g_game', b.n + 3, rgb(196, 190, 176), 0.5, 2); for (const d of [-2.6, -4.6]) shelves(k, f, 0.8, m - 0.7, y + 0.05, y + 1.4, d, 3, 'g_game', b.n + d * 3, rgb(190, 184, 170), 0.3, 2); for (let n = 0; n < 12; n++) box(f, m + 0.6 + (n % 4) * 0.42, m + 0.98 + (n % 4) * 0.42, y + Math.floor(n / 4) * 0.36, y + 0.33 + Math.floor(n / 4) * 0.36, -2.6, -2.2, [rgb(176, 74, 58), rgb(196, 160, 70), rgb(70, 104, 140), rgb(92, 130, 92)][(n * 7) % 4], 0.24); counter(w - 1.9, w - 0.6, -4.6, rgb(206, 180, 130)); break;
    case 'tech': for (let u = 0.5, n = 0; u < w - 2; u += 2.4, n++) f.box('inn', u, u + 2.2, y + 1, y + 2.3, B, B + 0.06, lit(rgb(24, 25, 28), 2)), f.pic('store_tv', u + 0.05, u + 2.15, y + 1.05, y + 2.25, B + 0.07, 1.1, 2); for (const [u, d] of [[m * 0.55, -2], [m * 1.45, -2], [m * 0.55, -4.4], [m * 1.45, -4.4]]) { box(f, u - 1, u + 1, y + 0.84, y + 0.9, d - 0.4, d + 0.4, OAK, 0.24); for (const e of [-0.85, 0.85]) box(f, u + e - 0.05, u + e + 0.05, y, y + 0.84, d - 0.35, d + 0.35, rgb(170, 128, 84)); for (let e = -0.75; e < 0.8; e += 0.5) box(f, u + e - 0.11, u + e + 0.11, y + 0.9, y + 1.1, d - 0.02, d + 0.02, rgb(28, 30, 34), 0.3); } who(k, f, m, y, -3.2, 0, r), who(k, f, m * 1.4, y, -3.3, 3, r); break;
    case 'audio': f.rect('inn', 0.4, w - 0.4, y + 0.2, y + 3.3, B + 0.01, lit(rgb(104, 80, 60), 2, 0.3)); for (let u = 1; u < w - 0.8; u += 1.3) box(f, u - 0.22, u + 0.22, y, y + 1.1, B + 0.1, B + 0.5, rgb(58, 50, 46)), f.rect('inn', u - 0.14, u + 0.14, y + 0.62, y + 0.96, B + 0.51, lit(rgb(30, 30, 32), 2, 0.1)), f.rect('inn', u - 0.1, u + 0.1, y + 0.2, y + 0.46, B + 0.51, lit(rgb(150, 130, 96), 2, 0.2)); isle(0.8, m - 0.3, -3, [rgb(34, 34, 38), rgb(196, 192, 184)]), box(f, m + 0.5, m + 2.2, y + 0.12, y + 0.46, -3.6, -2.8, rgb(120, 76, 56)), counter(w - 1.9, w - 0.6, -5, rgb(80, 66, 54)); break;
    case 'books': case 'hall': case 'art': case 'desk':
      if (kind === 'art') { for (let u = 0.9, n = 0; u < w - 1.2; u += 2.1, n++) f.box('inn', u - 0.05, u + 1.25, y + 0.55, y + 2.75, B, B + 0.05, lit(rgb(40, 38, 38), 2)), f.pic(n % 2 ? 'store_art1' : 'store_art2', u, u + 1.2, y + 0.6, y + 2.7, B + 0.06, 0.5, 2); box(f, m - 1, m + 1, y, y + 0.42, -4, -3.5, rgb(90, 84, 78)), box(f, m - 2.4, m - 1.8, y, y + 1.1, -2.6, -2, rgb(200, 194, 184), 0.3), drum(k, f.at(m - 2.1, 0, -2.3)[0], f.at(m - 2.1, 0, -2.3)[2], 0.2, y + 1.1, y + 1.7, lit(rgb(150, 92, 66), 2, 0.2), 8); }
      else if (kind === 'books') { for (let n = 0; n < 2; n++) shelves(k, f, 0.4 + n * m, m - 0.1 + n * m, y + 0.1, y + 2.9, B + 0.02, 6, 'g_game', b.n + n, rgb(140, 108, 76), 0.3, 2); dine(k, f, m * 0.6, y, -3, r, rgb(110, 96, 78), OAK, 0.5), dine(k, f, m * 1.4, y, -3, r, rgb(110, 96, 78), OAK, 0.5), who(k, f, m, y, -4.6, 1, r); }
      else { counter(1, w - 1, B + 1.3, kind === 'hall' ? rgb(70, 60, 58) : rgb(190, 160, 124)), who(k, f, w * 0.3, y, B + 0.55, 0, r); f.rect('inn', 0.6, w - 0.6, y + 0.1, y + 3.4, B + 0.01, lit(kind === 'hall' ? rgb(96, 46, 44) : rgb(180, 150, 120), 2, 0.34)); f.pic('store_tv', m - 1, m + 1, y + 2.2, y + 3.3, B + 0.05, 1, 2); for (const u of [m - 2, m + 0.3]) box(f, u, u + 1.8, y, y + 0.44, -2.4, -1.8, rgb(96, 110, 106)); }
      break;
    case 'cafe': case 'burger': case 'rice': case 'grill': case 'noodle': case 'sushi': {
      const c = { cafe: rgb(164, 132, 96), burger: rgb(150, 62, 48), rice: rgb(140, 104, 70), grill: rgb(66, 56, 52), noodle: rgb(108, 124, 108), sushi: rgb(186, 156, 112) }[kind], s = { cafe: rgb(96, 104, 92), burger: rgb(196, 190, 176), rice: rgb(92, 70, 52), grill: rgb(130, 70, 52), noodle: rgb(170, 132, 88), sushi: rgb(54, 62, 74) }[kind];
      f.rect('inn', 0.4, w - 0.4, y + 0.1, y + 3.3, B + 0.01, lit(shade(c, 0.9), 2, 0.3)), f.pic('menu', m + 0.3, w - 0.7, y + 2.1, y + 3, B + 0.06, 0.9, 2), counter(m + 0.2, w - 0.6, B + 1.3, shade(c, 0.8));
      const full = i === 5 ? 0.1 : 0.08; for (let n = 0; n < (i === 5 ? 6 : 4); n++) { const u = 1.3 + (n % 3) * ((w - 2.6) / 2), d = -1.4 - Math.floor(n / 3) * 2; if (u > m - 0.3 && d < -4) continue; dine(k, f, u, y, d, r, s, kind === 'grill' ? rgb(80, 72, 66) : OAK, full); if (n < 3) pendant(k, f.at(u, y + 2.1, d - 0.5), T, rgb(250, 212, 150)); }
      for (let n = 0; n < 2; n++) k.shrub(...f.at(0.7 + n * (m - 0.9), y + 3, B + 0.35), 0.42, 7000 + b.n * 7 + n + i * 50);
      break;
    }
  }
}
/** A tub with a slim tree or a bush in it. */
export const tub = (k: Kit, p: V3, h: number, seed: number, c: RGB = rgb(120, 118, 114)) => { drum(k, p[0], p[2], 0.32, p[1], p[1] + 0.5, lit(c, 1, 0.14), 9); for (let j = 0; j < (h > 1.5 ? 3 : 1); j++) k.shrub(p[0], p[1] + 0.4 + (h - 0.9) * (j / 3), p[2], h > 1.5 ? 0.62 - j * 0.1 : h * 0.5, seed + j); };
/** Loungers on the malls: benches by the voids, tubs, people who walk or wait. */
function malls(k: Kit, i: number, n: number) {
  const r = rng(4100 + i), y = FL[i];
  for (const s of [-1, 1]) for (const v of [-7, 7.4, 30, 45.2, 70, 81]) { const o = s * (S(v) - (i ? 3.4 : 6)); if (i === 0 && v > 60) continue; const q = P3(o, y, v); k.box('inn', q[0], y, q[2], 0.3, 0.42, 1.1, YAW, lit(i === 2 ? rgb(96, 98, 102) : rgb(168, 150, 126), 1.6, 0.16)); if (r() < 0.25) guest(k, q[0], y + 0.43, q[2], YAW + (s > 0 ? 1.57 : -1.57), true, pick(r, COAT), pick(r, SKINS), 1.4); tub(k, P3(o, y, v + 1.7), 1.9, 5200 + i * 60 + Math.round(v) + (s > 0 ? 30 : 0), rgb(150, 146, 140)); }
  for (let j = 0; j < n; j++) { const s = j % 2 ? 1 : -1, v = A0 + 8 + ((j * 37.7) % 130), o = s * (S(v) - 1.6 - r() * 0.8); guest(k, ...P3(o, y, v), r() * 6.28, false, pick(r, COAT), pick(r, SKINS), 1.4); }
}
/** The name over a stretch of shelves, a back wall lit, a counter with two sellers' things: the makers of cosmetics on the first floor. */
function cosmetics(k: Kit) {
  const r = rng(88), y = FL[0], mark = (f: Face, n: number, u: number, h: number, t: number, d: number) => { const e = (t * k.page.at(`store_c${n}`).w) / 2; f.pic(`store_c${n}`, u - e, u + e, h, h + t, d, 0.5, 1.5); };
  const stand = (o: number, v: number, w: number, d: number, n: number) => {
    // (a low island of its own: a dark or pale body, a lit top with bottles, a tall panel with a picture)
    const a = P3(o, y, v), dark = n % 3 === 0, c = dark ? rgb(38, 36, 38) : n % 3 === 1 ? rgb(196, 186, 172) : rgb(176, 150, 128), f = toward(k, [o + w, v + d], [o - w, v + d], [o, v + 20]);
    k.box('inn', a[0], y, a[2], w, 0.92, d, YAW, lit(c, 2, 0.24)), k.box('inn', a[0], y + 0.92, a[2], w + 0.05, 0.05, d + 0.05, YAW, lit(rgb(214, 206, 194), 2, 0.6));
    for (const s of [0, 1]) { const g = s ? f : toward(k, [o + w, v - d], [o - w, v - d], [o, v - 20]); g.pic('g_beauty', 0.1, g.len - 0.1, y + 0.98, y + 1.3, -0.3, 0.3, 1.5), g.rect('inn', 0.1, g.len - 0.1, y + 0.3, y + 0.8, 0.01, lit(dark ? rgb(170, 138, 90) : rgb(206, 190, 168), 2, 0.4)); }
    k.box('inn', a[0], y + 0.97, a[2], 0.75, 1.5, 0.09, YAW, lit(c, 2, 0.2)); for (const s of [-1, 1]) { const g = toward(k, [o + 0.7, v + s * 0.1], [o - 0.7, v + s * 0.1], [o, v + s * 20]); g.pic('store_cos', 0.06, g.len - 0.06, y + 1.5, y + 2.4, 0.01, 0.9, 1.5), mark(g, n % 8, g.len / 2, y + 1.08, 0.3, 0.012); }
  };
  let n = 0;
  for (const v of [-8, -3.5, 17.5, 20, 40.5, 44]) for (const o of v < -5 ? [-5, 0, 5] : v < 0 ? [-7, 0, 7] : v < 30 ? [-9.5, 9.5] : [-9, -3, 3, 9]) stand(o, v, 1.5, 0.55, n++);
  for (const v of [4, 11, 26, 33]) for (const s of [-1, 1]) stand(s * (v < 15 ? 9.3 : 10.6), v, 1.2, 0.6, n++);
  for (const v of [59.4, 62.6]) for (const o of [-9.5, -3.2, 3.2, 9.5]) stand(o, v, 1.5, 0.6, n++);
  // what stands against the cores: lit shelves all round
  for (const [o, a, b] of CORES.slice(0, 2)) for (const [p, q, to] of [[[-o, a], [-o, b], [-20, 9]], [[o, a], [o, b], [20, 9]], [[-o, a], [o, a], [0, a - 9]], [[-o, b], [o, b], [0, b + 9]]] as [V2, V2, V2][]) { const f = toward(k, p, q, to), m = Math.max(1, Math.round(f.len / 4)); for (let j = 0; j < m; j++) { const u0 = (f.len * j) / m + 0.25, u1 = (f.len * (j + 1)) / m - 0.25; shelves(k, f, u0, u1, y + 0.5, y + 2.5, 0.03, 4, 'g_beauty', n + j, rgb(210, 200, 186), 0.6, 1.6), f.box('inn', u0 - 0.15, u1 + 0.15, y + 2.6, y + 3.3, 0, 0.3, lit((j + n) % 2 ? rgb(44, 40, 42) : rgb(190, 176, 158), 2, 0.3)), mark(f, (j + n) % 8, (u0 + u1) / 2, y + 2.72, 0.46, 0.312); } n += 3; }
  for (const [o, v] of [[-7, 18.8], [8, 42.2], [-2, 42.2], [7.4, -5.6], [6, 61], [-6, 61], [-10.8, 29.5]]) guest(k, ...P3(o, y, v), r() * 6.28, false, rgb(40, 40, 44), SKINS[0], 1.6);
}
/** 1F: luxury, cosmetics, the desk. (The water garden: storefall.ts.) */
export function floor1(k: Kit) {
  k.detail(() => {
    for (const b of bays(k, 0)) shop(k, b);
    malls(k, 0, 4), cosmetics(k);
    const y = FL[0], r = rng(5);
    // the desk before the doors on the avenue: stone, a screen of gilded reeds before it, three at it
    { const f = toward(k, [-12.4, 50.4], [-12.4, 53.4], [-30, 52]), w = f.len; box(f, 0, w, y, y + 1.05, -0.8, 0, rgb(190, 166, 124), 0.34), box(f, -0.1, w + 0.1, y + 1.05, y + 1.1, -0.9, 0.1, rgb(212, 202, 184), 0.4); for (let u = 0.05; u < w; u += 0.3) k.bar('inn', f.at(u, y, 0.04), f.at(u, y + 1.03, 0.04), 0.05, 0.04, lit(rgb(196, 160, 96), 1.4, 0.3)); for (const u of [0.7, 2.2]) seller(k, f, u, y, -1.3, 0, r); f.letters('yeouido_s_info', w / 2, y + 0.5, 0.2, { col: rgb(60, 44, 32), d: 0.1, t: 0.02, day: 0.1, night: 0.2 });
      for (const [e, h, a] of [[1.6, 0.42, 0.8], [0.3, 0.55, 0.6], [2.9, 0.7, 0.5]]) { const q = f.at(e, y, 1.7); drum(k, q[0], q[2], a, y + h - 0.05, y + h, lit(rgb(140, 116, 78), 1.4, 0.2), 14); for (let j = 0; j < 10; j++) { const t = j * 0.63; k.bar('inn', [q[0] + Math.cos(t) * a * 0.9, y, q[2] + Math.sin(t) * a * 0.9], [q[0] + Math.cos(t) * a * 0.9, y + h + 0.5 * r(), q[2] + Math.sin(t) * a * 0.9], 0.02, 0.02, lit(rgb(206, 172, 104), 1.4, 0.4)); } } }
    // the dark shop that turns its back to the water: a round mark on its wall, its name, lit windows
    { const [o, a, b] = CORES[2]; for (const [p, q, to] of [[[-o, b], [o, b], [0, 100]], [[-o, a], [-o, b], [-20, 70]], [[o, a], [o, b], [20, 70]]] as [V2, V2, V2][]) { const f = toward(k, p, q, to), w = f.len; for (const u0 of [0.6, w - 3.4]) { f.box('inn', u0, u0 + 2.8, y + 0.5, y + 3.4, 0, 0.08, lit(rgb(170, 138, 90), 1.6, 0.3)), f.rect('inn', u0 + 0.1, u0 + 2.7, y + 0.6, y + 3.3, 0.09, lit(rgb(214, 190, 150), 1.6, 0.7)); for (const e of [0.7, 1.9]) doll(k, f.at(u0 + e, y + 0.02, 0.5), Math.atan2(f.n[0], f.n[1]), pick(r, WEAR), pick(r, WEAR), r); } f.letters('yeouido_s_pop', w / 2, y + 3.9, 0.62, { col: rgb(222, 214, 200), d: 0.04, t: 0, day: 0.5, night: 1 }); } }
    // belts on posts where people wait for the two great shops by the avenue's doors
    for (const v0 of [37.4, 60]) { const q = [0, 1.9, 3.8, 5.7].map((e) => P3(-(S(v0 + e) - 1.3), y, v0 + e)); q.forEach((p, i) => { k.box('inn', p[0], y, p[2], 0.15, 0.03, 0.15, YAW, lit(rgb(40, 40, 42), 2, 0.1)), k.bar('inn', p, [p[0], y + 0.98, p[2]], 0.055, 0.055, lit(rgb(40, 40, 42), 2, 0.1)); const n = q[i + 1]; if (n) k.bar('inn', [p[0], y + 0.9, p[2]], [n[0], y + 0.9, n[2]], 0.012, 0.055, lit(rgb(56, 54, 54), 2, 0.1)); }); }
    // behind the stairs at the far end: a shop that stands free
    { const r4 = ring([[-6.4, 112.7], [6.4, 112.7], [6.4, 117.1], [-6.4, 117.1]]); k.ring('inn', r4, y, y + 3.6, lit(rgb(188, 176, 156), 2, 0.34)), k.cap('inn', r4, y + 3.6, lit(rgb(60, 56, 52), 2, 0.1)); for (const [v, to] of [[112.7, 90], [117.1, 130]]) { const f = toward(k, [-6.4, v], [6.4, v], [0, to]); for (const u of [0.5, 4.6, 8.7]) f.box('inn', u, u + 3.6, y + 0.4, y + 3, 0, 0.05, lit(rgb(60, 52, 46), 2, 0.1)), boards(k, f, u + 0.1, u + 3.5, y + 0.1, 4, 0.06, r, 'bag', rgb(206, 186, 150)); f.letters('yeouido_s_0_2', f.len / 2, y + 3.12, 0.34, { col: rgb(60, 46, 36), d: 0.02, t: 0, day: 0.2, night: 0.4 }); } }
    for (const [o, v, a] of [[-47, 46, 1], [47, 58, 2], [-38, 56.5, 3], [38, 48, 4], [0, -22, 5]]) guest(k, ...P3(o, y, v), a * 1.7, false, pick(r, COAT), pick(r, SKINS), 1.4);
  });
  void POOLS;
}
/** The open storeys of the island, 2F to 4F: racks hung from the ceiling, tables, seats, cabins at the cores, a café at its bow. */
function island(k: Kit, i: number) {
  const r = rng(660 + i), y = FL[i], T = CEIL[i], hue = i === 2 ? [rgb(58, 74, 112), rgb(206, 202, 194), rgb(44, 44, 48), rgb(170, 144, 88), rgb(120, 124, 130)] : WEAR;
  const F0 = (o: number, v: number, len: number, along = true) => toward(k, along ? [o, v - len / 2] : [o - len / 2, v], along ? [o, v + len / 2] : [o + len / 2, v], along ? [o * 3, v] : [o, v + 20]);
  // the cores' dress: folds of bright steel on 3F with yellow niches, pale cloth with clay-red doors on 2F, oak on 4F
  for (const [o, a, b] of CORES) for (const [p, q, to] of [[[-o, a], [-o, b], [-20, a]], [[o, a], [o, b], [20, a]], [[-o, a], [o, a], [0, a - 9]], [[-o, b], [o, b], [0, b + 9]]] as [V2, V2, V2][]) {
    const f = toward(k, p, q, to), w = f.len, n = Math.round(w / 0.5), h = Math.min(4.3, T - y);
    if (i === 2) for (let j = 0; j < n; j++) { const u = (w * j) / n, e = w / n, c = 0.62 + 0.38 * r(); qd(k, f.at(u, y, 0), f.at(u + e / 2, y, 0.16), f.at(u + e / 2, y + h, 0.16), f.at(u, y + h, 0), lit(shade(rgb(196, 200, 206), c), 1.2, 0.3)), qd(k, f.at(u + e / 2, y, 0.16), f.at(u + e, y, 0), f.at(u + e, y + h, 0), f.at(u + e / 2, y + h, 0.16), lit(shade(rgb(120, 126, 136), c), 1.2, 0.2)); }
    if (i === 1) for (const t of [0.24, 0.74]) f.rect('inn', w * t - 0.7, w * t + 0.7, y, y + 3, 0.03, lit(rgb(150, 104, 90), 1.6, 0.34)), f.box('inn', w * t + 0.4, w * t + 0.5, y + 1, y + 1.2, 0.03, 0.08, lit(rgb(60, 50, 44), 1.6));
    if (i === 3) for (let u = 0.3; u < w; u += 0.6) f.box('inn', u - 0.04, u + 0.04, y, y + h, 0, 0.06, lit(rgb(140, 108, 76), 1.6, 0.16));
    if (i === 2) f.box('inn', w * 0.3, w * 0.7, y + 0.7, y + 2.5, 0.1, 0.2, lit(rgb(184, 150, 72), 1.6, 0.5)), boards(k, f, w * 0.3 + 0.05, w * 0.7 - 0.05, y + 0.25, 3, 0.2, r, 'bag'); else boards(k, f, w * 0.36, w * 0.64, y, i === 1 ? 3 : 4, 0.04, r, i === 1 ? 'bag' : 'pot', i === 1 ? undefined : rgb(190, 166, 130));
  }
  // rails hung from above, tables, figures on low stages
  const R1: [number, number, number, boolean][] = [[-8.6, -6, 3.4, false], [5, -6, 3.4, false], [-9.6, 18, 3.4, true], [9.6, 18, 3.4, true], [-3.4, 18.4, 3.6, false], [3.6, 18.4, 3.6, false], [-10.4, 29, 4, true], [10.4, 29, 4, true], [-10.2, 7, 4, true], [9.4, 9, 3, true], [-8, 63, 3.4, false], [3, 63, 3.4, false], [-10, 75, 4, true], [10, 75, 4, true], [-3.6, 41, 3.4, false], [6.6, 41, 3.4, false]];
  // (4F: rooms laid out on carpets, a bed or a sofa with its table and lamp each)
  if (i === 3) for (const [n, [o, v]] of ([[-9.6, 18], [9.6, 18], [-10.4, 29], [10.4, 29], [-3.6, 18.6], [-10.2, 6], [10.2, 8], [-9, 63.4], [9, 63.4], [-10.4, 74], [10.4, 74], [5.4, 41.4], [-6, 82], [6, 82]] as V2[]).entries()) {
    const c = [rgb(150, 140, 122), rgb(100, 114, 108), rgb(146, 108, 86), rgb(112, 118, 128)][n % 4], at = (a: number, h: number, b: number) => P3(o + a, y + h, v + b), B = (a: number, h: number, b: number, x: number, t: number, z: number, q: RGB) => { const p = at(a, h, b); k.box('inn', p[0], p[1], p[2], x, t, z, YAW, lit(q, 1.6, 0.2)); };
    paved(k, [[o - 1.9, v - 2], [o + 1.9, v - 2], [o + 1.9, v + 2], [o - 1.9, v + 2]], y + 0.02, lit([rgb(176, 168, 152), rgb(132, 136, 128), rgb(166, 148, 128)][n % 3], 1.6, 0.18), [], 9);
    if (n % 3 === 2) { B(0, 0.1, 0.1, 0.85, 0.42, 1.02, rgb(204, 198, 188)), B(0, 0.52, 0.5, 0.87, 0.06, 0.62, c), B(0, 0, -1, 0.9, 1.1, 0.06, rgb(146, 112, 80)); for (const e of [-0.42, 0.42]) B(e, 0.52, -0.66, 0.32, 0.14, 0.2, rgb(212, 208, 200)); }
    else { B(0, 0.1, -1.1, 1.15, 0.34, 0.46, c), B(0, 0.44, -1.46, 1.15, 0.4, 0.12, shade(c, 0.92)); for (const e of [-1.05, 1.05]) B(e, 0.44, -1.1, 0.1, 0.18, 0.46, shade(c, 0.92)); B(-0.6, 0.44, -1.2, 0.2, 0.3, 0.07, rgb(184, 160, 120)), B(0, 0.34, 0.3, 0.6, 0.05, 0.36, rgb(150, 116, 82)), B(0, 0, 0.3, 0.12, 0.34, 0.12, rgb(70, 62, 54)), B(0.2, 0.39, 0.3, 0.09, 0.16, 0.09, rgb(190, 184, 172)), B(0.9, 0.1, 1.3, 0.36, 0.34, 0.36, shade(c, 1.15)), B(0.9, 0.44, 1.6, 0.36, 0.36, 0.07, shade(c, 1.1)); }
    pendant(k, at(0.1, 2.2, n % 3 === 2 ? -0.9 : 0.3), T, rgb(246, 218, 168));
  }
  if (i < 3) for (const [o, v, l, al] of R1) hang(k, F0(o, v, l, al), 0, l, y, 0, r, { up: T - 0.03, pal: hue });
  const S1: [number, number][] = [[0, -6], [-7.4, 41.4], [0, 63.4], [10.5, 22], [-10.6, 36], [-10.4, 68.6]];
  for (const [n, [o, v]] of S1.entries()) { const q = P3(o, y, v); k.box('inn', q[0], y, q[2], 1.1, 0.14, 0.8, YAW, lit(i === 2 ? rgb(150, 150, 150) : rgb(206, 202, 194), 1.6, 0.3)); if (i < 3) for (const e of [-0.55, 0.55]) doll(k, P3(o + e, y + 0.14, v), YAW + r() * 6, pick(r, hue), pick(r, hue), r); else tub(k, P3(o, y + 0.14, v), 2.1, 6100 + n); }
  for (const [o, v] of [[-3.2, 20.4], [3.4, -10], [3.6, 64.8], [-9.4, 40]]) { const f = F0(o, v, 2.6, false); box(f, 0, 2.6, y + 0.74, y + 0.84, -0.5, 0.5, i === 2 ? rgb(150, 148, 144) : rgb(190, 184, 174), 0.24); for (const u of [0.25, 2.35]) box(f, u - 0.16, u + 0.16, y, y + 0.74, -0.4, 0.4, i === 2 ? rgb(128, 126, 122) : rgb(104, 98, 92)); for (let u = 0.4; u < 2.3; u += 0.44) box(f, u - 0.15, u + 0.15, y + 0.84, y + 0.92, -0.16, 0.18, pick(r, hue), 0.2); }
  // seats: a great one of old rose on a carpet of moss (2F), blocks of stone (3F), sofas of the makers (4F)
  for (const [n, [o, v]] of ([[0, 41.6], [-9.2, 12.6], [9.8, 13], [0, 83.4]] as V2[]).entries()) {
    const c = i === 1 ? rgb(176, 124, 120) : i === 2 ? rgb(118, 120, 124) : [rgb(136, 128, 112), rgb(94, 110, 104), rgb(152, 104, 78), rgb(110, 116, 126)][n], g = i === 1 ? rgb(84, 88, 50) : i === 2 ? rgb(104, 106, 110) : rgb(172, 160, 140), q = P3(o, y, v);
    paved(k, [[o - 2.2, v - 1.5], [o + 2.2, v - 1.5], [o + 2.2, v + 1.5], [o - 2.2, v + 1.5]], y + 0.02, lit(g, 1.6, 0.16), [], 9), k.box('inn', q[0], y + 0.06, q[2], 1.4, 0.36, 0.5, YAW, lit(c, 1.6, 0.2)); const e = P3(o, y, v - 0.38); k.box('inn', e[0], y + 0.42, e[2], 1.2, 0.34, 0.16, YAW, lit(shade(c, 0.94), 1.6, 0.2)); if (n % 2) guest(k, ...P3(o + 0.5, y + 0.43, v + 0.1), YAW, true, pick(r, COAT), pick(r, SKINS), 1.4);
  }
  // 3F: the ceiling of the island left open and dark, air ducts and rows of lamps under it; 2F: cases of frosted glass with a dress in each
  if (i === 2) for (const [a, b] of [[2, 44], [60.6, 81]]) { k.cap('inn', ring([[-12.6, a], [12.6, a], [12.6, b], [-12.6, b]]), T - 0.012, lit(rgb(52, 55, 60), 2, 0.1), true); for (const o of [-9.6, -7.2, 7.6, 10.2]) k.bar('inn', P3(o, T - 0.3, a + 0.4), P3(o, T - 0.3, b - 0.4), 0.55, 0.4, lit(rgb(82, 86, 92), 2, 0.12)); for (const o of [-11.4, -8.4, 8.9, 11.6]) k.bar('inn', P3(o, T - 0.62, a + 1), P3(o, T - 0.62, b - 1), 0.07, 0.05, lit(rgb(250, 246, 236), 2, 2)); for (let v = a + 3; v < b; v += 6) k.bar('inn', P3(-12.4, T - 0.14, v), P3(12.4, T - 0.14, v), 0.3, 0.2, lit(rgb(66, 70, 76), 2, 0.1)); }
  if (i === 1) for (const [o, v] of [[-12, 20.6], [12, 24], [-11.6, 66], [11.6, 73]]) { const f = F0(o, v, 1.5, false); box(f, 0, 1.5, y, y + 0.14, -0.4, 0.4, rgb(200, 198, 192), 0.3); f.box('pane', 0.04, 1.46, y + 0.14, y + 2.3, -0.38, 0.38, { col: [1, 1, 1], aux: [0.1, 0.4, 0] }); doll(k, f.at(0.75, y + 0.14, 0), YAW + v, pick(r, hue), pick(r, hue), r); }
  // the café at the bow: a counter with its back to the shops, tables along the glass over the water
  { const f = toward(k, [-4, 86], [4, 86], [0, 99]); box(f, 0, 8, y, y + 1.05, -0.35, 0.35, i === 1 ? rgb(196, 190, 180) : i === 2 ? rgb(92, 94, 98) : rgb(150, 112, 76), 0.26), box(f, -0.1, 8.1, y + 1.05, y + 1.1, -0.42, 0.42, rgb(206, 198, 184), 0.3), shelves(k, f, 0.4, 7.6, y + 1.3, y + 2.4, -1.1, 2, 'g_bakery', 40 + i, rgb(160, 130, 98), 0.4, 1.4), f.pic('menu', 1.4, 6.6, y + 2.6, y + 3.5, -0.9, 0.9, 1.4), seller(k, f, 2.5, y, -0.75, 0, r);
    for (const [o, v] of [[-9, 90.6], [-4.8, 94], [0, 92.6], [4.8, 94], [9, 90.6], [0, 96.2], [-12.6, 86.6], [12.6, 86.6]]) { const g = F0(o, v, 2, false); dine(k, g, 1, y, 0, r, i === 1 ? rgb(56, 80, 74) : i === 2 ? rgb(70, 72, 78) : rgb(178, 140, 92), i === 1 ? rgb(206, 190, 166) : OAK, 0.14); } for (const s of [-1, 1]) tub(k, P3(s * 7, y, 92.4), 1.2, 6300 + i * 9 + s), tub(k, P3(s * 2.6, y, 97.2), 0.9, 6330 + i * 9 + s); }
  for (const [o, v, a] of [[-7.4, 16.2, 1], [7.6, 42.8, 4], [-11.6, 72, 2]]) guest(k, ...P3(o, y, v), a, false, pick(r, COAT), pick(r, SKINS), 1.5);
}
/** Half of a storey: what lies on the towers' side of the middle, or on the hotel's (two draws, so that what is behind one is not drawn). */
export const half = (build: (k: Kit) => void, far: boolean) => (k: Kit) => {
  build(k);
  const a = ov(0, 52), b = ov(0, 53), t = [b[0] - a[0], b[1] - a[1]];
  for (const q of k.fine.values()) {
    const keep: number[] = [];
    for (let i = 0; i < q.p.length; i += 9) { const x = (q.p[i] + q.p[i + 3] + q.p[i + 6]) / 3 + k.cx - a[0], z = (q.p[i + 2] + q.p[i + 5] + q.p[i + 8]) / 3 + k.cz - a[1]; if (x * t[0] + z * t[1] > 0 === far) keep.push(i / 9); }
    const pick = (l: number[], n: number) => keep.flatMap((i) => l.slice(i * n, i * n + n));
    (q.p = pick(q.p, 9)), (q.n = pick(q.n, 9)), (q.t = pick(q.t, 6)), (q.c = pick(q.c, 9)), (q.x = pick(q.x, 9));
  }
};
const storey = (i: number, n: number) => (k: Kit) => k.detail(() => { for (const b of bays(k, i)) shop(k, b); malls(k, i, n), island(k, i); });
export const floor2 = storey(1, 3), floor3 = storey(2, 2), floor4 = storey(3, 2);
/** 6F: restaurants on one side, the gallery, the hall and classrooms on the other, seats and plants along the rail. */
export function floor6(k: Kit) {
  k.detail(() => {
    for (const b of bays(k, 5)) shop(k, b);
    const y = FL[5], r = rng(606);
    for (const s of [-1, 1]) for (const [n, [a, b]] of BAYS6.entries()) { const v = (a + b) / 2, o = s * (S(v) - 4.9); if (v < -6 || v > 104) continue; tub(k, P3(o, y, v - 2.4), 1.5, 8000 + n * 7 + (s > 0 ? 100 : 0), rgb(150, 104, 78)), tub(k, P3(o, y, v - 1.5), 1, 8300 + n * 7 + (s > 0 ? 100 : 0), rgb(170, 128, 96)); const f = toward(k, [o + s * 0.5, v - 0.4], [o + s * 0.5, v + 2.6], [0, v]); if (n % 2) dine(k, f, 1.5, y, 0, r, rgb(196, 190, 176), rgb(190, 184, 172), 0.15); }
    for (const [o, v, a] of [[-20, -10, 1], [14, -11, 3], [20, 112, 2], [-14, 114, 5], [24, 30, 1.6], [-24, 70, 4.5], [0, -9, 0.5]]) guest(k, ...P3(o, y, v), a, false, pick(r, COAT), pick(r, SKINS), 1.3);
    // the deck by the towers: soft seats under plants that hang, white frames
    for (const s of [-1, 1]) for (let j = 0; j < 3; j++) { const o = s * (8 + j * 5), f = toward(k, [o - 1.6, -13.4], [o + 1.6, -13.4], [o, 0]); box(f, 0, 3.2, y, y + 0.44, -0.6, 0, rgb(156, 92, 66), 0.2), box(f, 0, 3.2, y + 0.44, y + 0.95, -0.75, -0.55, rgb(146, 84, 60), 0.2); dine(k, f, 1.6, y, 1.3, r, rgb(56, 80, 74), rgb(150, 104, 74), 0.2); for (const e of [0, 3.2]) k.bar('inn', f.at(e, y, -0.9), f.at(e, y + 2.9, -0.9), 0.06, 0.06, lit(rgb(70, 66, 62), 1, 0.1)); k.bar('inn', f.at(0, y + 2.9, -0.9), f.at(3.2, y + 2.9, -0.9), 0.06, 0.06, lit(rgb(70, 66, 62), 1, 0.1)); for (const e of [0.4, 1.6, 2.8]) k.shrub(...f.at(e, y + 2.5, -0.9), 0.42, 8600 + j * 9 + Math.round(e * 3) + s); }
  });
}
/** 5F's shops (its garden: storegarden.ts). */
export function floor5(k: Kit) { k.detail(() => { for (const b of bays(k, 4)) shop(k, b); malls(k, 4, 3); }); }
export type { Kind };
void WHITE, void up3, void ov;
