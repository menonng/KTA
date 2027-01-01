// What 용산's buildings share: shop fronts, louvres, railings, posters, planted edges.
import { inset, outward, rgb, rng, type Face, type Kit, type Look, type Pane, type RGB, type V2, type V3 } from '../../kit';
import { guest } from '../../indoors';
import { fitOut } from '../../trades';
import type { Trade } from '../../trades';

export const L = (r: number, g: number, b: number, ju = 0, jv = 0, bond = 0): Look => ({ col: rgb(r, g, b), aux: [ju, jv, bond] });
export const DARK = L(44, 46, 49), STEEL = L(150, 153, 155), WHITE = L(208, 209, 206), SOOT = L(24, 25, 27);

export { shade as shade3 } from '../../kit';
/** From a along the unit t by u, and to its left (out of a Face on that line) by d. */
export const off = (a: V2, t: V2, u: number, d = 0): V2 => [a[0] + t[0] * u - t[1] * d, a[1] + t[1] * u + t[0] * d];
export const dir = (a: V2, b: V2): V2 => {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
};

/** Level blades across an opening, a dark back behind them. */
export function louvres(f: Face, u0: number, u1: number, y0: number, y1: number, d: number, step: number, l: Look, posts = 0, back: Look = SOOT) {
  f.rect('metal', u0, u1, y0, y1, d - 0.4, back);
  for (let y = y0 + step / 2; y < y1; y += step) f.box('metal', u0, u1, y - step * 0.16, y + step * 0.16, d - 0.3, d, l);
  for (let i = 0; i <= posts; i++) {
    const u = u0 + ((u1 - u0) * i) / Math.max(1, posts);
    f.box('metal', Math.max(u0, u - 0.09), Math.min(u1, u + 0.09), y0, y1, d - 0.3, d + 0.03, l);
  }
}
/** Shops behind clear glass between u0 and u1: a floor, their goods (trades.ts), the frames and doors of the front. */
export function shops(k: Kit, f: Face, u0: number, u1: number, y0: number, y1: number, d: number, trades: Trade[], seed: number, frame: Look = DARK) {
  k.detail(() => fitOut(k, f, u0, u1, y0, y1, d, trades, seed));
  const n = Math.max(1, Math.round((u1 - u0) / 1.6)), w = (u1 - u0) / n;
  for (let i = 0; i <= n; i++) f.box('metal', u0 + w * i - 0.035, u0 + w * i + 0.035, y0, y1, d - 0.05, d + 0.06, frame);
  f.box('metal', u0, u1, y1 - 0.1, y1, d - 0.05, d + 0.08, frame);
  f.box('metal', u0, u1, y0, y0 + 0.12, d - 0.05, d + 0.08, frame);
  if (y1 - y0 > 3.4) f.box('metal', u0, u1, y0 + 2.5, y0 + 2.58, d - 0.05, d + 0.07, frame);
}
/** A glass railing along points at height y. */
export function railing(k: Kit, pts: V2[], y: number, h = 1.1, closed = false) {
  k.detail(() => {
    for (let i = 0; i + (closed ? 0 : 1) < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.8));
      k.bar('metal', [a[0], y + h, a[1]], [b[0], y + h, b[1]], 0.06, 0.05, STEEL);
      for (let j = 0; j < n; j++) k.bar('metal', [a[0] + ((b[0] - a[0]) * j) / n, y, a[1] + ((b[1] - a[1]) * j) / n], [a[0] + ((b[0] - a[0]) * j) / n, y + h, a[1] + ((b[1] - a[1]) * j) / n], 0.04, 0.04, STEEL);
      for (const [p, q] of [[a, b], [b, a]]) k.quad('pane', [p[0], y + 0.08, p[1]], [q[0], y + 0.08, q[1]], [q[0], y + h - 0.04, q[1]], [p[0], y + h - 0.04, p[1]], { col: [1, 1, 1], aux: [0.1, 0.7, 0] });
    }
  });
}
/** Shrubs along a line, in a low trough. */
export function hedge(k: Kit, a: V2, b: V2, y: number, r: number, seed: number, gap = r * 1.5) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / gap)), R = rng(seed);
  k.detail(() => {
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      k.shrub(a[0] + (b[0] - a[0]) * t + (R() - 0.5) * r * 0.5, y, a[1] + (b[1] - a[1]) * t + (R() - 0.5) * r * 0.5, r * (0.8 + R() * 0.5), seed + i);
    }
  });
}
/** Plant on a roof: boxes with grilles, fans, ducts between them, inside a ring. */
export function plant(k: Kit, ring: V2[], y: number, seed: number, n = 8, c: Look = L(168, 170, 168, 1.2, 0.8)) {
  const R = rng(seed), xs = ring.map((p) => p[0]), zs = ring.map((p) => p[1]), yaw = Math.atan2(-(ring[1][1] - ring[0][1]), ring[1][0] - ring[0][0]);
  const inside = (x: number, z: number) => {
    let q = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) if (ring[i][1] > z !== ring[j][1] > z && x < ((ring[j][0] - ring[i][0]) * (z - ring[i][1])) / (ring[j][1] - ring[i][1]) + ring[i][0]) q = !q;
    return q;
  };
  const done: [number, number, number][] = [];
  for (let i = 0, tries = 0; i < n && tries < n * 14; tries++) {
    const x = Math.min(...xs) + R() * (Math.max(...xs) - Math.min(...xs)), z = Math.min(...zs) + R() * (Math.max(...zs) - Math.min(...zs));
    const w = 1.1 + R() * 1.8, d = 0.9 + R() * 1.2, h = 1.3 + R() * 1.5, r = Math.hypot(w, d) + 0.3;
    if (![[r, 0], [-r, 0], [0, r], [0, -r]].every(([a, b]) => inside(x + a, z + b)) || done.some((q) => Math.hypot(q[0] - x, q[1] - z) < q[2] + r)) continue;
    done.push([x, z, r]);
    i++;
    k.box('metal', x, y + 0.25, z, w, h, d, yaw, c);
    k.detail(() => {
      k.tube('metal', x, z, Math.min(w, d) * 0.62, y + 0.25 + h, y + 0.6 + h, L(96, 99, 101), 12);
      k.box('metal', x, y, z, w * 0.9, 0.25, d * 0.9, yaw, DARK);
    });
  }
}
/** A printed sheet or a screen in a frame. */
export function poster(f: Face, id: string, u0: number, u1: number, y0: number, y1: number, d: number, o: { night?: number; frame?: Look } = {}) {
  f.box('metal', u0 - 0.2, u1 + 0.2, y0 - 0.2, y1 + 0.2, d - 0.25, d, o.frame ?? DARK);
  const s = f.k.page.at(id);
  f.k.quad('sign', f.at(u0, y0, d + 0.02), f.at(u1, y0, d + 0.02), f.at(u1, y1, d + 0.02), f.at(u0, y1, d + 0.02), { col: [0.86, 0.86, 0.86], aux: [o.night ?? 0.55, 0, 0] }, [[s.u0, s.v0], [s.u1, s.v0], [s.u1, s.v1], [s.u0, s.v1]]);
}
/** Glass storeys: bands of vision glass with spandrels between, as one curtain wall. */
export function curtain(f: Face, u0: number, u1: number, y0: number, y1: number, d: number, o: { storeys: number; bay: number; glass: RGB; band?: number; bandLook?: Look; use?: number; line?: number; dark?: boolean; nv?: number }) {
  const h = (y1 - y0) / o.storeys, b = o.band ?? 0, p: Pane = { nu: Math.max(1, Math.round((u1 - u0) / o.bay)), nv: (o.nv ?? 1) * (b ? 1 : o.storeys), col: o.glass, line: o.line ?? 0.035, dark: o.dark, use: o.use ?? 0 };
  if (!b) return f.glass(u0, u1, y0, y1, d, p);
  for (let i = 0; i < o.storeys; i++) {
    f.rect('metal', u0, u1, y0 + i * h, y0 + i * h + b, d, o.bandLook ?? STEEL);
    f.glass(u0, u1, y0 + i * h + b, y0 + (i + 1) * h, d, p);
  }
}
/** A hinged leaf pair with long handles and a sill plate, its middle at u, each leaf w wide. */
export function doors(f: Face, u: number, w: number, y: number, h: number, d: number, frame: Look = DARK) {
  for (const e of [u - w, u, u + w]) f.box('metal', e - 0.05, e + 0.05, y, y + h, d - 0.04, d + 0.07, frame);
  f.box('metal', u - w, u + w, y + h - 0.05, y + h + 0.06, d - 0.04, d + 0.08, frame);
  for (const e of [u - 0.16, u + 0.16]) f.box('metal', e - 0.02, e + 0.02, y + 0.75, y + 1.75, d + 0.07, d + 0.11, L(188, 190, 190), true);
  f.box('metal', u - w, u + w, y, y + 0.03, d - 0.2, d + 0.3, L(96, 98, 98));
}
export interface Front {
  /** The name on its fascia (names.json), the fascia's and the letters' colour. */
  name?: string;
  fascia?: Look;
  ink?: RGB;
  /** Where its doors stand: 0 the left end, 1 the right, -1 none. */
  door?: number;
  frame?: Look;
  /** How far its fascia stands out, and a cloth awning's reach. */
  out?: number;
  awning?: Look;
  lights?: number;
}
/** One room with its shop front in an opening of a wall: glass, frames, doors, fascia, letters, awning. */
export function front(k: Kit, f: Face, u0: number, u1: number, y0: number, y1: number, d: number, trades: Trade[], seed: number, o: Front = {}) {
  const fr = o.frame ?? DARK, t = y1 - (o.name ? 0.7 : 0), n = o.lights ?? Math.max(2, Math.round((u1 - u0) / 1.5)), w = (u1 - u0) / n;
  k.detail(() => {
    fitOut(k, f, u0, u1, y0, t, d, trades, seed);
    for (let i = 0; i <= n; i++) f.box('metal', u0 + w * i - 0.03, u0 + w * i + 0.03, y0, t, d - 0.04, d + 0.06, fr);
    f.box('metal', u0, u1, t - 0.08, t, d - 0.04, d + 0.07, fr), f.box('metal', u0, u1, y0, y0 + 0.1, d - 0.04, d + 0.07, fr);
    if (t - y0 > 2.9) f.box('metal', u0, u1, y0 + 2.42, y0 + 2.49, d - 0.04, d + 0.07, fr);
    if ((o.door ?? 0) >= 0) doors(f, u0 + 1 + (u1 - u0 - 2) * (o.door ?? 0), 0.86, y0, 2.42, d + 0.01, fr);
    if (o.name) f.letters(o.name, (u0 + u1) / 2, t + 0.17, 0.38, { col: o.ink ?? rgb(208, 206, 198), d: (o.out ?? 0.12) + 0.01, t: 0.05, day: 0.12, night: 1 });
    if (o.awning) {
      const a = (y: number, e: number) => [f.at(u0 + 0.1, y, e), f.at(u1 - 0.1, y, e)] as const, [p, q] = a(t - 0.05, 0.02), [r, s] = a(t - 0.55, 1.05), [v, x] = a(t - 0.78, 1.05);
      k.quad('metal', r, s, q, p, o.awning), k.quad('metal', p, q, s, r, o.awning), k.quad('metal', v, x, s, r, o.awning);
    }
  });
  if (o.name) f.box('metal', u0, u1, t, y1, d, o.out ?? 0.12, o.fascia ?? DARK, true);
}
/** People standing about: x, z, the way they look, their coats. */
export function people(k: Kit, at: [number, number, number][], y = 0.02) {
  const C = [rgb(58, 64, 76), rgb(112, 98, 82), rgb(74, 82, 74), rgb(128, 124, 118), rgb(86, 58, 56)];
  k.detail(() => at.forEach(([x, z, t], i) => guest(k, x, y, z, t, false, C[(i * 3 + Math.round(x)) % 5], rgb(26, 22, 20), 0.4)));
}
/** A raised bed: kerb, soil, shrubs along its middle. */
export function bed(k: Kit, r: V2[], h: number, seed: number, size = 0.5, c: Look = L(126, 125, 121, 1, 0)) {
  k.block('stone', r, 0, h, c, false, c), k.cap('pic', inset(r, 0.14), h + 0.01, L(70, 62, 50));
  const m = (a: V2, b: V2): V2 => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const l = Math.hypot(r[1][0] - r[0][0], r[1][1] - r[0][1]), w = Math.hypot(r[2][0] - r[1][0], r[2][1] - r[1][1]);
  const [a, b] = l > w ? [m(r[3], r[0]), m(r[1], r[2])] : [m(r[0], r[1]), m(r[2], r[3])], e = (size * 0.9) / Math.max(l, w);
  hedge(k, [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e], [b[0] - (b[0] - a[0]) * e, b[1] - (b[1] - a[1]) * e], h - 0.05, size, seed, size * 2.2);
}
export { inset, outward, rgb };
export type { V2, V3 };
