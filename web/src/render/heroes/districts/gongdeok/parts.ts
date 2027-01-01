// 공덕·마포·애오개: what several of its towers have in common (office blocks in stone and glass, their feet and heads).
import { Face, inset, rgb, rng, shade, type Kit, type Look, type Mat, type Pane, type RGB, type V2, type V3 } from '../../kit';
import { fitOut, type Trade } from '../../trades';
import { camera, doors, drain, meters, roofUnit } from '../ydp/fittings';

export const L = (col: RGB, x = 0, y = 0, z = 0): Look => ({ col, aux: [x, y, z] });
export const DARK = rgb(36, 37, 40), STEEL = rgb(150, 152, 154), DECK = rgb(116, 118, 112), WARM = rgb(255, 214, 160), WHITE = rgb(248, 248, 244);
export type Span = [number, number];

/** `n` even spans of width `w` between u0 and u1, half a gap at each end. */
export const spans = (u0: number, u1: number, n: number, w: number): Span[] => Array.from({ length: n }, (_, i) => {
  const p = (u1 - u0) / n, c = u0 + (i + 0.5) * p;
  return [c - w / 2, c + w / 2];
});
/** Floors from y0, `h` apart, their glass from `sill` to `head` over each. */
export const floors = (y0: number, n: number, h: number, sill: number, head: number): Span[] => Array.from({ length: n }, (_, i) => [y0 + i * h + sill, y0 + i * h + head]);

export interface Grid {
  /** How deep the glass sits, and how far the bands between the floors stand off the piers. */
  r?: number;
  out?: number;
  m?: Mat;
  look: Look;
  /** The bands' own stone, if it is another. */
  band?: Look;
  bm?: Mat;
  glass: (i: number, j: number) => Pane;
  /** The bands run in front of the piers (default), or behind them. */
  up?: boolean;
  d?: number;
}
/** A regular front: piers all the way up, bands all the way across, a pane in every opening. Cheap enough for thirty floors. */
export function grid(k: Kit, f: Face, u0: number, u1: number, y0: number, y1: number, cols: Span[], rows: Span[], o: Grid) {
  const d = o.d ?? 0, r = o.r ?? 0.3, e = o.out ?? 0.02, m = o.m ?? 'stone', bm = o.bm ?? m, B = o.band ?? o.look;
  const pd = o.up ? d + e : d, bd = o.up ? d : d + e, P = (u: number, y: number, q: number): V3 => f.at(u, y, q);
  const us = [u0, ...cols.flat(), u1], ys = [y0, ...rows.flat(), y1];
  for (let i = 0; i < us.length; i += 2) {
    const a = us[i], b = us[i + 1];
    if (b - a < 0.005) continue;
    f.rect(m, a, b, y0, y1, pd, o.look);
    if (i) k.quad(m, P(a, y0, d - r), P(a, y0, pd), P(a, y1, pd), P(a, y1, d - r), o.look);
    if (i + 2 < us.length) k.quad(m, P(b, y0, pd), P(b, y0, d - r), P(b, y1, d - r), P(b, y1, pd), o.look);
  }
  for (let i = 0; i < ys.length; i += 2) {
    const a = ys[i], b = ys[i + 1];
    if (b - a < 0.005) continue;
    f.rect(bm, u0, u1, a, b, bd, B);
    if (i + 2 < ys.length) k.quad(bm, P(u0, b, bd), P(u1, b, bd), P(u1, b, d - r), P(u0, b, d - r), B);
    if (i) k.quad(bm, P(u0, a, d - r), P(u1, a, d - r), P(u1, a, bd), P(u0, a, bd), B);
  }
  cols.forEach(([a, b], i) => rows.forEach(([p, q], j) => f.glass(a, b, p, q, d - r, o.glass(i, j))));
}

/** A glass skin: one sheet in panes, lines drawn in it. */
export function skin(f: Face, u0: number, u1: number, y0: number, y1: number, w: number, h: number, col: RGB, o: { d?: number; use?: number; line?: number; dark?: boolean } = {}) {
  f.glass(u0, u1, y0, y1, o.d ?? 0, { nu: Math.max(1, Math.round((u1 - u0) / w)), nv: Math.max(1, Math.round((y1 - y0) / h)), col, line: o.line ?? 0.035, use: o.use ?? 0, dark: o.dark });
}

/** Glass on any four points of a wall (u, y, d), its panes `w` by `h` metres. */
export function sheet(k: Kit, f: Face, p: [V3, V3, V3, V3], w: number, h: number, col: RGB, o: { use?: number; line?: number; dark?: boolean; n?: [V3, V3] } = {}) {
  const s = o.dark === false ? 1 : -1, l = o.line ?? 0.035, at = Math.floor(Math.abs(f.a[0] * 7.3 + f.a[1] * 3.1)) % 900;
  const V = p.map((q) => f.at(...q)), uv = p.map((q) => [at + q[0] / w, q[1] / h] as V2), look: Look = { col, aux: [(s * l) / w, l / h, o.use ?? 0] }, n = o.n;
  k.tri('glass', V[0], V[1], V[2], look, [uv[0], uv[1], uv[2]], n && [n[0], n[1], n[1]]);
  k.tri('glass', V[0], V[2], V[3], look, [uv[0], uv[2], uv[3]], n && [n[0], n[1], n[0]]);
}

/** Blades across a wall: `step` apart from y0 to y1, `h` high, `out` deep; `every` one in so many is `big`. */
export function louvres(f: Face, u0: number, u1: number, y0: number, y1: number, step: number, h: number, out: number, l: Look, d = 0) {
  for (let y = y0; y < y1 - h; y += step) slat(f, u0, u1, y, y + h, d, d + out, l);
}
/** A long bar on a wall without its back: front, top and underside. */
export function slat(f: Face, u0: number, u1: number, y0: number, y1: number, d0: number, d1: number, l: Look, m: Mat = 'metal') {
  const k = f.k, P = (u: number, y: number, d: number) => f.at(u, y, d);
  f.rect(m, u0, u1, y0, y1, d1, l);
  k.quad(m, P(u0, y1, d1), P(u1, y1, d1), P(u1, y1, d0), P(u0, y1, d0), l);
  k.quad(m, P(u0, y0, d0), P(u1, y0, d0), P(u1, y0, d1), P(u0, y0, d1), l);
}
/** An upright blade: front and both sides. */
export function fin(f: Face, u: number, w: number, y0: number, y1: number, d0: number, d1: number, l: Look, m: Mat = 'metal') {
  const k = f.k, a = u - w / 2, b = u + w / 2, P = (x: number, y: number, d: number) => f.at(x, y, d);
  f.rect(m, a, b, y0, y1, d1, l);
  k.quad(m, P(a, y0, d0), P(a, y0, d1), P(a, y1, d1), P(a, y1, d0), l);
  k.quad(m, P(b, y0, d1), P(b, y0, d0), P(b, y1, d0), P(b, y1, d1), l);
}

/** Shop or lobby glazing between piers: the rooms behind it, frames, a door in every `door`-th bay. */
export function front(k: Kit, f: Face, u0: number, u1: number, y0: number, y1: number, n: number, pier: number, trades: readonly Trade[], seed: number, o: { d?: number; m?: Mat; look: Look; frame?: RGB; door?: number; deep?: number; out?: number; base?: Look }) {
  const d = o.d ?? 0, r = o.deep ?? 0.5, w = (u1 - u0) / n, fr = L(o.frame ?? DARK);
  for (let i = 0; i <= n; i++) {
    const c = u0 + i * w, a = Math.max(u0, c - pier / 2), b = Math.min(u1, c + pier / 2);
    f.box(o.m ?? 'stone', a, b, y0, y1, d - r - 0.1, d + (o.out ?? 0), o.look);
    if (o.base) f.box('stone', a - 0.02, b + 0.02, y0, y0 + 0.6, d, d + (o.out ?? 0) + 0.04, o.base);
  }
  for (let i = 0; i < n; i++) {
    const a = u0 + i * w + (i ? pier / 2 : Math.min(pier / 2, w)), b = u0 + (i + 1) * w - pier / 2, g = d - r;
    fitOut(k, f, a, b, y0 + 0.12, y1, g, [trades[(i + seed) % trades.length]], seed * 7 + i);
    k.quad(o.m ?? 'stone', f.at(a, y1, g), f.at(b, y1, g), f.at(b, y1, d + 0.02), f.at(a, y1, d + 0.02), o.look);
    f.box('metal', a, b, y0, y0 + 0.14, g - 0.05, g + 0.06, fr);
    k.detail(() => {
      const h = y1 - y0, t = Math.min(2.6, h * 0.62), q = Math.max(2, Math.round((b - a) / 1.5));
      f.box('metal', a, b, y0 + t, y0 + t + 0.07, g, g + 0.07, fr);
      for (let j = 0; j <= q; j++) {
        const x = a + ((b - a) * j) / q;
        f.box('metal', x - 0.03, x + 0.03, y0 + 0.12, y1, g, g + 0.07, fr);
      }
      if (o.door && i % o.door === 0) {
        // two leaves with their pulls in the middle lights, a step, opening hours on the glass
        const w0 = (b - a) / q, j = Math.max(0, Math.floor((q - 2) / 2)), x0 = a + j * w0, x1 = a + Math.min(q, j + 2) * w0;
        doors(f, x0, x1, y0 + 0.14, y0 + t, g + 0.05), f.box('stone', x0 - 0.2, x1 + 0.2, y0, y0 + 0.12, g - 0.05, d + 0.25, L(rgb(132, 128, 120), 0.9, 0));
        f.rect('face', x1 + 0.12, x1 + 0.4, y0 + 1.25, y0 + 1.62, g + 0.012, { col: rgb(182, 180, 172), aux: [0.03, 0.2, 0] });
      }
    });
  }
}

/** A slab over a door on the wall, lights set in its underside. */
export function awning(k: Kit, f: Face, u0: number, u1: number, y: number, h: number, out: number, l: Look, lamps = 0, d = 0, m: Mat = 'metal') {
  f.box(m, u0, u1, y, y + h, d, d + out, l);
  if (lamps)
    k.detail(() => {
      const n = Math.max(1, Math.round((u1 - u0) / 2));
      for (let i = 0; i < n; i++) {
        const u = u0 + ((i + 0.5) * (u1 - u0)) / n;
        k.quad('lamp', f.at(u - 0.12, y - 0.01, d + out / 2 - 0.12), f.at(u + 0.12, y - 0.01, d + out / 2 - 0.12), f.at(u + 0.12, y - 0.01, d + out / 2 + 0.12), f.at(u - 0.12, y - 0.01, d + out / 2 + 0.12), L(shade(WARM, lamps)));
      }
    });
}

/** What stands on a flat roof: the lift house, a screen round the coolers, their fans, a mast. */
export function topGear(k: Kit, ring: V2[], y: number, seed: number, o: { col?: RGB; h?: number; mast?: number; screen?: RGB } = {}) {
  const r = rng(seed), f = [...k.faces(ring)].sort((a, b) => b.len - a.len)[0], c: V2 = [ring.reduce((a, p) => a + p[0], 0) / ring.length, ring.reduce((a, p) => a + p[1], 0) / ring.length];
  const yaw = Math.atan2(-f.t[1], f.t[0]), at = (i: number, j: number): V2 => [c[0] + f.t[0] * i - f.n[0] * j, c[1] + f.t[1] * i - f.n[1] * j], w = f.len;
  const a = at(-w * 0.14, 0.5), h = o.h ?? 4.2;
  k.box('conc', a[0], y, a[1], w * 0.13, h, w * 0.1, yaw, L(o.col ?? rgb(176, 174, 168), 3, 0));
  for (const s of [-1, 1]) {
    const p = at(w * 0.17, s * w * 0.1), q = at(w * 0.17 + s * w * 0.13, 0);
    k.box('metal', p[0], y + 0.4, p[1], w * 0.13, 2.6, 0.05, yaw, L(o.screen ?? rgb(142, 146, 146), 0.18, 0));
    k.box('metal', q[0], y + 0.4, q[1], 0.05, 2.6, w * 0.1, yaw, L(o.screen ?? rgb(142, 146, 146), 0.18, 0));
  }
  k.detail(() => {
    for (let i = -1; i <= 1; i++) {
      const q = at(w * 0.17 + i * w * 0.08, 0);
      k.box('metal', q[0], y, q[1], w * 0.032, 2.1, w * 0.05, yaw, L(rgb(186, 188, 186), 0.2, 0));
      k.tube('metal', q[0], q[1], w * 0.026, y + 2.1, y + 2.4 + r() * 0.2, L(DARK));
    }
    if (o.mast) k.tube('metal', a[0], a[1], 0.07, y + h, y + h + o.mast, L(rgb(178, 84, 66)), 6);
    // the ladder up the lift house and its door
    const g = k.faces([at(-w * 0.27, -w * 0.1 + 0.5), at(-w * 0.01, -w * 0.1 + 0.5), at(-w * 0.01, w * 0.1 + 0.5), at(-w * 0.27, w * 0.1 + 0.5)])[0];
    g.box('metal', g.len * 0.4, g.len * 0.4 + 1, y, y + 2.1, 0, 0.05, L(rgb(92, 104, 110)));
  });
}

/** Clipped pines and shrubs in a raised bed before a building: stone kerb, soil, a row of plants. */
export function bed(k: Kit, f: Face, u0: number, u1: number, d0: number, d1: number, h: number, stone: Look, seed: number, m: Mat = 'stone') {
  f.box(m, u0, u1, 0, h, d0, d1, stone);
  k.quad('conc', f.at(u0 + 0.2, h + 0.01, d1 - 0.2), f.at(u1 - 0.2, h + 0.01, d1 - 0.2), f.at(u1 - 0.2, h + 0.01, d0 + 0.2), f.at(u0 + 0.2, h + 0.01, d0 + 0.2), L(rgb(74, 62, 50)));
  k.detail(() => {
    const r = rng(seed), n = Math.max(1, Math.round((u1 - u0) / 1.3));
    for (let i = 0; i < n; i++) {
      const p = f.xz(u0 + ((i + 0.5) * (u1 - u0)) / n, (d0 + d1) / 2 + (r() - 0.5) * 0.2);
      k.shrub(p[0], h, p[1], 0.5 + r() * 0.25, seed + i);
    }
  });
}

/** Walls of a tower with nothing on them but their stone and a few small windows (backs no photograph shows). */
export function back(k: Kit, f: Face, y0: number, y1: number, n: number, col: Look, glass: RGB, use = 0, m: Mat = 'stone') {
  const c = Math.max(1, Math.round(f.len / 5));
  grid(k, f, 0, f.len, y0, y1, spans(0.8, f.len - 0.8, c, 2.2), floors(y0, n, (y1 - y0) / n, 1, 2.6), { m, look: col, r: 0.2, out: 0.005, glass: () => ({ nu: 2, nv: 1, col: glass, use }) });
}
export const parapet = (k: Kit, m: Mat, ring: V2[], y: number, drop: number, w: number, l: Look) => {
  k.roof(m, ring, y, drop, w, l, L(DECK));
  return inset(ring, w);
};
/** Rows of steps up to a door, outside the wall. */
export function steps(f: Face, u0: number, u1: number, n: number, d0: number, l: Look, rise = 0.15, go = 0.32) {
  for (let i = 0; i < n; i++) f.box('stone', u0, u1, 0, rise * (n - i), d0, d0 + go * (i + 1), l);
}
/** A flagpole or a row of them. */
export function poles(k: Kit, f: Face, us: number[], d: number, h: number) {
  k.detail(() => {
    for (const u of us) {
      const p = f.xz(u, d);
      k.tube('metal', p[0], p[1], 0.06, 0, h, L(rgb(196, 198, 200)), 8);
      k.tube('stone', p[0], p[1], 0.3, 0, 0.25, L(rgb(170, 168, 162)), 10);
    }
  });
}
/** More of what stands on a big flat roof, in a row behind the parapet of `f` (d below 0: in from the wall): outdoor units on their rails,
 * a water tank on legs with its ladder, mushroom vents, a duct, a tray of cables. Near by only. */
export function roofRow(k: Kit, f: Face, u0: number, u1: number, y: number, d: number, seed: number, o: { units?: number; tank?: number; vents?: number } = {}) {
  const r = rng(seed), g = L(rgb(150, 154, 154)), n = o.units ?? Math.min(7, Math.floor((u1 - u0 - 5) / 1.5));
  k.detail(() => {
    for (const e of [0.12, 0.62]) f.box('metal', u0, u0 + n * 1.35, y, y + 0.12, d + e, d + e + 0.08, L(DARK));
    for (let i = 0; i < n; i++) roofUnit(f, u0 + 0.1 + i * 1.35, y + 0.08, d);
    f.box('metal', u0, u1, y + 0.16, y + 0.26, d - 0.5, d - 0.2, g);
    if (o.tank !== 0) {
      const p = f.xz(u1 - 1.5, d - 0.6), t = o.tank ?? 1.15;
      k.tube('metal', p[0], p[1], t, y + 0.5, y + 2.9, L(rgb(128, 142, 146), 1.2, 0.6), 18), k.tube('metal', p[0], p[1], t * 0.35, y + 2.9, y + 3.1, g, 10);
      for (let i = 0; i < 4; i++) k.box('metal', p[0] + Math.cos(i * 1.571 + 0.4) * t * 0.8, y, p[1] + Math.sin(i * 1.571 + 0.4) * t * 0.8, 0.07, 0.5, 0.07, 0, L(DARK));
      for (const s of [-0.2, 0.2]) f.box('metal', u1 - 1.5 + s - 0.02, u1 - 1.5 + s + 0.02, y, y + 3.1, d - 0.6 + t + 0.06, d - 0.6 + t + 0.1, g);
      for (let h = 0.4; h < 3; h += 0.4) f.box('metal', u1 - 1.7, u1 - 1.3, y + h, y + h + 0.03, d - 0.6 + t + 0.06, d - 0.6 + t + 0.1, g);
    }
    for (let i = 0; i < (o.vents ?? 4); i++) { const p = f.xz(u0 + (i + 0.3 + r() * 0.4) * ((u1 - u0) / (o.vents ?? 4)), d - 1.8 - r() * 1.6); k.tube('metal', p[0], p[1], 0.13, y, y + 0.7, g, 8), k.tube('metal', p[0], p[1], 0.27, y + 0.7, y + 0.86, g, 10); }
  });
}
/** A metal coping on a parapet, lapping both ways, with its butt straps near by. */
export function coping(f: Face, y: number, l: Look, w = 0.5) {
  f.box('metal', -0.06, f.len + 0.06, y, y + 0.1, -w, 0.07, l);
  f.k.detail(() => { for (let u = 2.4; u < f.len; u += 2.4) f.box('metal', u - 0.05, u + 0.05, y - 0.005, y + 0.108, -w - 0.005, 0.078, L(shade(l.col, 0.86))); });
}
/** A low clipped hedge along a wall in a stone-edged bed. */
export function hedge(k: Kit, f: Face, u0: number, u1: number, d0: number, d1: number, stone: Look, seed: number, y = 0.35, r = 0.62) {
  f.box('stone', u0, u1, 0, y, d0, d1, stone), k.quad('conc', f.at(u0 + 0.12, y + 0.01, d1 - 0.12), f.at(u1 - 0.12, y + 0.01, d1 - 0.12), f.at(u1 - 0.12, y + 0.01, d0 + 0.05), f.at(u0 + 0.12, y + 0.01, d0 + 0.05), L(rgb(70, 60, 50)));
  const R = rng(seed), n = Math.max(1, Math.round((u1 - u0) / (r * 1.15)));
  k.detail(() => { for (let i = 0; i < n; i++) { const p = f.xz(u0 + ((i + 0.5) * (u1 - u0)) / n, (d0 + d1) / 2 + (R() - 0.5) * 0.15); k.shrub(p[0], y - 0.04, p[1], r * (0.9 + 0.25 * R()), seed * 13 + i); } });
}
/** What the back of a big house has (no photograph shows one here): a staff door under a hood with its lamp, a shutter to the ramp,
 * louvres of the plant room, units on a rail, meters, pipes down both ends, a camera. */
export function service(k: Kit, f: Face, h: number, o: { ramp?: boolean; at?: number; col?: RGB } = {}) {
  const u = o.at ?? 1, pipe = o.col ?? rgb(138, 138, 132), dk = L(rgb(54, 56, 60)), ln = f.len;
  for (const e of [0.25, ln - 0.25]) drain(f, e, 0, h, 0, pipe);
  meters(f, u + 2.2, 1.2, 3), camera(f, u + 1.9, 3.4);
  k.detail(() => {
    f.box('metal', u, u + 1.1, 0.06, 2.2, 0, 0.06, L(rgb(98, 104, 106), 0.55, 0)), f.box('metal', u + 0.92, u + 0.98, 1, 1.14, 0.06, 0.13, L(STEEL)), f.box('metal', u - 0.25, u + 1.35, 2.45, 2.53, 0, 0.8, dk), f.box('stone', u - 0.15, u + 1.25, 0, 0.12, 0, 0.7, L(rgb(132, 128, 122), 0.7, 0));
    f.box('metal', u + 0.45, u + 0.65, 2.6, 2.75, 0, 0.12, dk), k.quad('lamp', f.at(u + 0.47, 2.59, 0.02), f.at(u + 0.63, 2.59, 0.02), f.at(u + 0.63, 2.59, 0.11), f.at(u + 0.47, 2.59, 0.11), L(WARM));
    if (o.ramp !== false && ln > 16) { const r = u + 4; f.box('metal', r, r + 4.8, 0.05, 3, 0.02, 0.07, L(rgb(120, 124, 124), 0, 0.12)); for (const e of [r - 0.1, r + 4.8]) f.box('metal', e, e + 0.12, 0, 3.05, 0, 0.16, dk); f.box('metal', r - 0.1, r + 4.92, 3.05, 3.4, 0, 0.3, dk), f.box('metal', r + 0.1, r + 4.7, 0.42, 0.56, 0.07, 0.09, L(rgb(170, 146, 70), 0.4, 0)); }
    const v = ln > 16 ? u + 10 : u + 4.5; for (let i = 0; i < 2 && v + i * 2.6 + 2 < ln - 0.5; i++) f.box('metal', v + i * 2.6, v + i * 2.6 + 2, 2.3, 3.5, 0, 0.06, L(rgb(92, 96, 98), 0, 0.1));
    for (let i = 0; i < 3 && v + i * 1.3 + 1 < ln - 0.5; i++) roofUnit(f, v + i * 1.3, 0.02, 0.12);
  });
}
