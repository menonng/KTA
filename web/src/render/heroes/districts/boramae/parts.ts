// What the buildings round 보라매 and 대방동 share: a ground plan's own frame, punched walls, picket rails, slabs, letters' looks,
// flagpoles, lamps of a forecourt.
import { Face, rgb, rng, shade, type Hole, type Kit, type Look, type Mat, type RGB, type V2, type V3 } from '../../kit';
import { I, room } from '../../indoors';
import type { Land } from './land';

export const L = (col: RGB, x = 0, y = 0, z = 0): Look => ({ col, aux: [x, y, z] });
export const DARK = rgb(44, 47, 51), STEEL = rgb(160, 165, 168), CONC = rgb(158, 155, 148), PALE = rgb(196, 195, 190), SOIL = rgb(70, 58, 44), GLASS = rgb(64, 84, 94);

/** A plan laid out from a corner: u along one wall, v square to it into the site. */
export class Plan {
  readonly t: V2;
  readonly n: V2;
  constructor(readonly k: Kit, readonly o: V2, to: V2) {
    const l = Math.hypot(to[0] - o[0], to[1] - o[1]);
    this.t = [(to[0] - o[0]) / l, (to[1] - o[1]) / l];
    this.n = [-this.t[1], this.t[0]];
  }
  p(u: number, v: number): V2 {
    return [this.o[0] + this.t[0] * u + this.n[0] * v, this.o[1] + this.t[1] * u + this.n[1] * v];
  }
  at(u: number, y: number, v: number): V3 {
    const q = this.p(u, v);
    return [q[0], y, q[1]];
  }
  ring(u0: number, u1: number, v0: number, v1: number): V2[] {
    return [this.p(u0, v0), this.p(u1, v0), this.p(u1, v1), this.p(u0, v1)];
  }
  /** Walls that look out at low v, high u, high v, low u (each from its own left, seen from outside). */
  walls(u0: number, u1: number, v0: number, v1: number): [Face, Face, Face, Face] {
    const f = (a: V2, b: V2) => new Face(this.k, a, b);
    return [f(this.p(u1, v0), this.p(u0, v0)), f(this.p(u1, v1), this.p(u1, v0)), f(this.p(u0, v1), this.p(u1, v1)), f(this.p(u0, v0), this.p(u0, v1))];
  }
  block(m: Mat, u0: number, u1: number, v0: number, v1: number, y0: number, y1: number, l: Look, bottom = false, top: Look = l) {
    this.k.block(m, this.ring(u0, u1, v0, v1), y0, y1, l, bottom, top);
  }
  cap(m: Mat, u0: number, u1: number, v0: number, v1: number, y: number, l: Look, down = false) {
    this.k.cap(m, this.ring(u0, u1, v0, v1), y, l, down);
  }
}

/** A wall with windows sunk into it: holes, reveals, glass, frames, sills. */
export function punched(k: Kit, f: Face, u0: number, u1: number, y0: number, y1: number, holes: Hole[], m: Mat, l: Look, o: { deep?: number; col?: RGB; pw?: number; ph?: number; use?: number; frame?: RGB; line?: number; sill?: Look; d?: number; side?: Look } = {}) {
  const r = o.deep ?? 0.25, d = o.d ?? 0;
  f.wall(m, u0, u1, y0, y1, holes, l, d);
  for (const h of holes) {
    f.reveal(m, h, r, o.side ?? l, d);
    const w = h.u1 - h.u0, t = h.y1 - h.y0, nu = Math.max(1, Math.round(w / (o.pw ?? 1.2))), nv = Math.max(1, Math.round(t / (o.ph ?? 2)));
    f.glass(h.u0, h.u1, h.y0, h.y1, d - r + 0.01, { nu, nv, col: o.col ?? GLASS, line: o.line ?? 0.03, dark: true, use: o.use ?? 0 });
    k.detail(() => {
      f.frame(h, d - r + 0.01, 0.05, 0.07, L(o.frame ?? DARK));
      if (o.sill) f.box('stone', h.u0 - 0.08, h.u1 + 0.08, h.y0 - 0.12, h.y0, d - 0.05, d + 0.08, o.sill, true);
    });
  }
}
/** Windows at each of `us`, w wide, in every one of `rows` (foot, head). */
export const grid = (us: number[], w: number, rows: [number, number][]): Hole[] => rows.flatMap(([y0, y1]) => us.map((u) => ({ u0: u - w / 2, u1: u + w / 2, y0, y1 })));
export const spread = (a: number, b: number, n: number) => Array.from({ length: n }, (_, i) => a + ((b - a) * (i + 0.5)) / n);

/** A rail of thin upright bars, as round every roof and gallery here: seen from both sides. */
export function pickets(k: Kit, f: Face, u0: number, u1: number, y: number, d = 0, h = 1.15, gap = 0.16, l: Look = L(rgb(128, 131, 132))) {
  const w = u1 - u0;
  if (w < 0.1) return;
  k.detail(() => {
    for (const q of [0.1, h - 0.05]) f.box('metal', u0, u1, y + q, y + q + 0.05, d - 0.03, d + 0.03, l, true);
    for (let i = 0, n = Math.max(1, Math.round(w / 2)); i <= n; i++) { const u = u0 + (w * i) / n; f.box('metal', u - 0.03, u + 0.03, y, y + h, d - 0.03, d + 0.03, l, true); }
    for (let i = 1, n = Math.round(w / gap); i < n; i++) { const u = u0 + (w * i) / n, a = f.at(u - 0.011, y + 0.12, d), b = f.at(u + 0.011, y + 0.12, d), c = f.at(u + 0.011, y + h - 0.04, d), e = f.at(u - 0.011, y + h - 0.04, d); k.quad('metal', a, b, c, e, l), k.quad('metal', b, a, e, c, l); }
  });
}
/** A flight between two heights along u at depth d0..d1 before a wall: treads, a slab under them, a rail on its outer side. */
export function flight(k: Kit, f: Face, u0: number, u1: number, y0: number, y1: number, d0: number, d1: number, l: Look, rl: Look = L(rgb(128, 131, 132))) {
  const n = Math.max(2, Math.round(Math.abs(y1 - y0) / 0.17)), s = (u1 - u0) / n, r = (y1 - y0) / n;
  for (let i = 0; i < n; i++) { const a = u0 + s * i, b = a + s, y = y0 + r * i + (r > 0 ? r : 0); f.box('conc', Math.min(a, b), Math.max(a, b), y - 0.3, y, d0, d1, l); }
  k.detail(() => {
    for (const d of [d0 + 0.04, d1 - 0.04]) for (const h of [1.05, 0.6, 0.2]) f.wire('metal', [[u0, y0 + h, d], [u1, y1 + h, d]], 0.045, rl);
    for (let i = 0; i <= n; i += 3) for (const d of [d0 + 0.04, d1 - 0.04]) f.box('metal', u0 + s * i - 0.02, u0 + s * i + 0.02, y0 + r * i, y0 + r * i + 1.05, d - 0.02, d + 0.02, rl);
  });
}
/** Ground laid over the land on an outline, `up` over it (walls and steps about it hide its edge). */
export function lay(k: Kit, m: Mat, ring: V2[], up: number, l: Look, land: Land, cell = 10) {
  const xs = ring.map((p) => p[0]), zs = ring.map((p) => p[1]);
  const cut = (r: V2[], i: 0 | 1, v: number, s: 1 | -1) => {
    const o: V2[] = [];
    r.forEach((p, j) => {
      const q = r[(j + 1) % r.length], a = (p[i] - v) * s, b = (q[i] - v) * s;
      if (a >= 0) o.push(p);
      if (a >= 0 !== b >= 0) { const t = a / (a - b); o.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
    });
    return o;
  };
  for (let x = Math.floor(Math.min(...xs) / cell) * cell; x < Math.max(...xs); x += cell)
    for (let z = Math.floor(Math.min(...zs) / cell) * cell; z < Math.max(...zs); z += cell) {
      const r = cut(cut(cut(cut(ring, 0, x, 1), 0, x + cell, -1), 1, z, 1), 1, z + cell, -1).filter((p, i, q) => Math.hypot(p[0] - q[(i + 1) % q.length][0], p[1] - q[(i + 1) % q.length][1]) > 1e-3);
      let A = 0;
      r.forEach((p, i) => { const q = r[(i + 1) % r.length]; A += p[0] * q[1] - q[0] * p[1]; });
      if (r.length < 3 || Math.abs(A) < 0.02) continue;
      const u = A > 0 ? [...r].reverse() : r, P = (p: V2): V3 => [p[0], land(p[0], p[1]) + up, p[1]];
      for (let i = 1; i + 1 < u.length; i++) k.tri(m, P(u[0]), P(u[i]), P(u[i + 1]), l, [u[0], u[i], u[i + 1]]);
    }
}
/** A plain room with its lamps behind clear glass, with what an office, a class or a shop has in it. */
export function roomy(k: Kit, f: Face, u0: number, u1: number, y0: number, y1: number, d: number, seed: number, o: { deep?: number; wall?: RGB; floor?: RGB; kind?: 'hall' | 'class' | 'office' | 'shop' } = {}) {
  const deep = o.deep ?? 6, R = rng(seed * 7 + 5), s = d - 0.06, kind = o.kind ?? 'office';
  room(k, f, u0, u1, y0, y1, s, deep, { floor: o.floor ?? rgb(148, 142, 130), wall: o.wall ?? rgb(190, 186, 176), ceil: rgb(204, 202, 196), lamps: kind === 'hall' ? 'spots' : 'lines' });
  f.pane(u0, u1, y0, y1, d, 0.12, 1.15);
  k.detail(() => {
    const box = (a: number, b: number, v0: number, v1: number, e0: number, e1: number, c: RGB, g = 0) => f.box('inn', a, b, y0 + v0, y0 + v1, s - e1, s - e0, I(c, e0, g));
    if (kind === 'hall') { const c = (u0 + u1) / 2; box(c - 1.8, c + 1.8, 0, 1.1, deep - 1.6, deep - 0.9, rgb(104, 84, 66)), box(c - 2.4, c + 2.4, 1.9, 2.9, deep - 0.1, deep - 0.03, rgb(120, 146, 154), 0.7); for (let u = u0 + 1.2; u < u1 - 2; u += 4.5) box(u, u + 1.7, 0, 0.44, 2, 2.7, rgb(78, 84, 92)); }
    else if (kind === 'class') for (let e = 1; e < deep - 1.5; e += 1.5) for (let u = u0 + 0.6; u < u1 - 0.9; u += 1.5) box(u, u + 0.7, 0.66, 0.72, e, e + 0.5, rgb(178, 168, 118)), box(u + 0.3, u + 0.4, 0, 0.66, e + 0.2, e + 0.3, DARK), box(u + 0.12, u + 0.56, 0.4, 0.78, e + 0.62, e + 0.7, rgb(126, 148, 84));
    else if (kind === 'shop') { for (let j = 0; j < 4; j++) { box(u0 + 0.3, u1 - 0.3, 0.5 + j * 0.55, 0.55 + j * 0.55, deep - 0.5, deep - 0.1, rgb(168, 146, 116)); for (let u = u0 + 0.4; u < u1 - 0.7; u += 0.5) R() < 0.8 && box(u, u + 0.34, 0.55 + j * 0.55, 0.72 + 0.2 * R() + j * 0.55, deep - 0.45, deep - 0.2, rgb(90 + 110 * R(), 80 + 90 * R(), 70 + 90 * R())); } box(u0 + 0.5, u0 + 2, 0, 1, 1.6, 2.3, rgb(140, 112, 82)), box((u0 + u1) / 2, (u0 + u1) / 2 + 1.3, 0.1, 0.85, 1.2, 2.2, rgb(178, 160, 132)); }
    else for (let u = u0 + 0.5; u < u1 - 1.4; u += 2) for (const e of [1.2, 3.2]) box(u, u + 1.4, 0.68, 0.73, e, e + 0.7, rgb(188, 182, 170)), box(u + 0.4, u + 0.95, 0.8, 1.15, e + 0.1, e + 0.14, rgb(40, 46, 54), 0.15), box(u + 0.45, u + 0.95, 0.35, 0.95, e + 0.9, e + 1, rgb(60, 66, 76));
  });
}
/** A flag's pole with a cord; the flag itself hangs from it still (pole only where the photograph shows none). */
export function pole(k: Kit, x: number, y: number, z: number, h: number) {
  k.tube('metal', x, z, 0.06, y, y + h, L(rgb(186, 190, 192)), 8), k.detail(() => (k.tube('metal', x, z, 0.1, y + h, y + h + 0.16, L(rgb(190, 164, 96)), 8), k.box('stone', x, y - 0.3, z, 0.4, 0.5, 0.4, 0, L(rgb(150, 148, 142), 0.8, 0)), k.box('metal', x + 0.1, y + 1.1, z, 0.03, 0.14, 0.03, 0, L(DARK))));
}
/** Gutter lamps along a wall's head throwing light down it. */
export function eaves(f: Face, u0: number, u1: number, y: number, drop: number, gap: number, d = 0.03, col: RGB = rgb(120, 92, 56)) {
  f.k.detail(() => { for (let u = u0 + gap / 2; u < u1; u += gap) f.box('lamp', u - 0.12, u + 0.12, y - 0.04, y, d + 0.05, d + 0.17, { col: rgb(255, 232, 190) }, true), f.wash(u - gap * 0.45, u + gap * 0.45, y - 0.05, y - drop, d, shade(col, 0.6)); });
}
/** Solar panels on a low frame over a flat roof, rows along u of a plan. */
export function solar(k: Kit, p: Plan, u0: number, u1: number, v0: number, v1: number, y: number, pitch = 2.3) {
  for (let v = v0; v + 1.8 <= v1 + 0.01; v += pitch) {
    const a = p.at(u0, y + 0.95, v), b = p.at(u1, y + 0.95, v), c = p.at(u1, y + 0.4, v + 1.7), d = p.at(u0, y + 0.4, v + 1.7), n = Math.round((u1 - u0) / 1.05);
    k.quad('glass', d, c, b, a, { col: rgb(28, 38, 60), aux: [0.02, 0.02, -1] }, [[0, 0], [n, 0], [n, 2], [0, 2]]), k.quad('metal', a, b, c, d, L(rgb(120, 124, 126)));
    k.detail(() => { for (let u = u0 + 0.5; u < u1; u += 3) for (const [e, h] of [[0.1, 0.9], [1.6, 0.42]] as const) { const q = p.p(u, v + e); k.box('metal', q[0], y, q[1], 0.03, h, 0.03, 0, L(STEEL)); } });
  }
}
/** A young tree in a trough: a thin stem and a few clumps of leaves (roof gardens have dozens of them). */
export function sapling(k: Kit, x: number, y: number, z: number, h: number, seed: number) {
  const R = rng(seed * 13 + 5), a = R() * 6.28, r = h * 0.3;
  k.bar('conc', [x, y - 0.1, z], [x + (R() - 0.5) * 0.2, y + h * 0.7, z], 0.05, 0.05, L(rgb(98, 88, 74)));
  k.shrub(x + Math.cos(a) * r * 0.25, y + h * 0.42, z + Math.sin(a) * r * 0.25, r * 1.05, seed), k.shrub(x - Math.cos(a) * r * 0.35, y + h * 0.62, z - Math.sin(a) * r * 0.35, r * 0.85, seed + 7);
  k.detail(() => { for (let i = 0; i < 2; i++) k.shrub(x + Math.cos(a + 2 + i * 2) * r * 0.7, y + h * (0.45 + 0.2 * i), z + Math.sin(a + 2 + i * 2) * r * 0.7, r * 0.6, seed + 11 + i); });
}
