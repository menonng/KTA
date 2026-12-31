// What the buildings of this district share: looks, walls of punched windows, storeys of band and glass, roofs.
import { Face, inset, rgb, rng, shade, type Kit, type Look, type Mat, type RGB, type V2, type V3 } from '../../kit';

export const L = (col: RGB, x = 0, y = 0, z = 0): Look => ({ col, aux: [x, y, z] });
export const G = (col: RGB, day = 0.12, night = 1): Look => ({ col, aux: [day, night, 0] });
export const DARK = rgb(40, 43, 47), BLACK = rgb(24, 25, 27), STEEL = rgb(150, 153, 154), PALE = rgb(206, 206, 200);
export const DECK = L(rgb(120, 120, 114));

/** The wall of a ring whose outside looks most towards (x, z). */
export function facing(k: Kit, ring: V2[], x: number, z: number): Face {
  return [...k.faces(ring)].filter((f) => f.len > 3).sort((a, b) => b.n[0] * x + b.n[1] * z - (a.n[0] * x + a.n[1] * z))[0];
}
/** A flat rectangle set off from the wall f: u0..u1 along it, d0 (back) to d1 (front). */
export const strip = (f: Face, u0: number, u1: number, d0: number, d1: number): V2[] => [f.xz(u0, d1), f.xz(u1, d1), f.xz(u1, d0), f.xz(u0, d0)];

export interface Punch {
  /** Windows along, their pitch and width; the first one's left edge. */
  n: number;
  u: number;
  pitch: number;
  w: number;
  /** Storeys, their height, the first sill, the height of a window. */
  rows: number;
  y: number;
  fh: number;
  h: number;
  depth: number;
  wall: Look;
  glass: RGB;
  m?: Mat;
  use?: number;
  nu?: number;
  nv?: number;
  frame?: RGB;
  /** Leave these windows out (the wall runs on over them). */
  not?: (i: number, j: number) => boolean;
}
/** A wall u0..u1, y0..y1 with rows of like windows set `depth` deep in it. */
export function punched(k: Kit, f: Face, u0: number, u1: number, y0: number, y1: number, p: Punch) {
  const m = p.m ?? 'stone', side: Look = { col: shade(p.wall.col, 0.8), aux: p.wall.aux };
  let y = y0;
  for (let j = 0; j < p.rows; j++) {
    const a = p.y + j * p.fh, b = a + p.h;
    f.rect(m, u0, u1, y, a, 0, p.wall);
    let u = u0;
    for (let i = 0; i < p.n; i++) {
      if (p.not?.(i, j)) continue;
      const c = p.u + i * p.pitch, e = c + p.w, h = { u0: c, u1: e, y0: a, y1: b };
      f.rect(m, u, c, a, b, 0, p.wall);
      u = e;
      f.reveal(m, h, p.depth, side);
      f.glass(c, e, a, b, -p.depth, { nu: p.nu ?? 1, nv: p.nv ?? 1, col: p.glass, line: 0.035, use: p.use ?? 0 });
      if (p.frame) k.detail(() => f.frame(h, -p.depth, 0.07, 0.06, L(p.frame!)));
    }
    f.rect(m, u, u1, a, b, 0, p.wall);
    y = b;
  }
  f.rect(m, u0, u1, y, y1, 0, p.wall);
}

/** Storeys of a band and a row of glass over it. */
export function storeys(f: Face, u0: number, u1: number, y0: number, n: number, fh: number, band: number, glass: RGB, wall: Look, o: { pane?: number; out?: number; use?: number; m?: Mat; line?: number; nv?: number; d?: number } = {}) {
  const c = Math.max(1, Math.round((u1 - u0) / (o.pane ?? 1.5))), d = o.d ?? 0;
  for (let i = 0; i < n; i++) {
    const y = y0 + i * fh;
    if (o.out) f.box(o.m ?? 'metal', u0, u1, y, y + band, d, d + o.out, wall);
    else f.rect(o.m ?? 'metal', u0, u1, y, y + band, d, wall);
    f.glass(u0, u1, y + band, y + fh, d, { nu: c, nv: o.nv ?? 1, col: glass, line: o.line ?? 0.03, use: o.use ?? 0 });
  }
}

/** Upright fins: `n` of them from u0, `pitch` apart, w wide, from d0 out to d1. */
export function fins(f: Face, m: Mat, u0: number, n: number, pitch: number, w: number, y0: number, y1: number, d0: number, d1: number, l: Look) {
  const k = f.k;
  for (let i = 0; i < n; i++) {
    const a = u0 + i * pitch, b = a + w;
    f.rect(m, a, b, y0, y1, d1, l);
    k.quad(m, f.at(a, y0, d0), f.at(a, y0, d1), f.at(a, y1, d1), f.at(a, y1, d0), l);
    k.quad(m, f.at(b, y0, d1), f.at(b, y0, d0), f.at(b, y1, d0), f.at(b, y1, d1), l);
  }
}

/** Chillers, ducts, a tank and a stair head on a flat roof, set along the wall f, within u0..u1 and d0..d1 (below 0: inwards). */
export function roofPlant(k: Kit, f: Face, u0: number, u1: number, d0: number, d1: number, y: number, seed: number, house = 3.4) {
  const r = rng(seed), w = u1 - u0, dm = (d0 + d1) / 2;
  f.box('metal', u0 + w * 0.12, u0 + w * 0.42, y, y + house, d0 + 1, d1 - 1, L(rgb(168, 170, 167), 1.2, 0), true);
  k.detail(() => {
    const n = Math.max(2, Math.floor((w * 0.5) / 3));
    for (let i = 0; i < n; i++)
      for (const s of [-1, 1]) {
        const u = u0 + w * 0.48 + i * 3, d = dm + s * Math.min(2.4, (d1 - d0) / 4), h = 1.6 + r() * 0.6, p = f.xz(u + 1, d);
        f.box('metal', u, u + 2.1, y + 0.3, y + 0.3 + h, d - 0.9, d + 0.9, L(rgb(188, 190, 187), 0.16, 0), true);
        k.tube('metal', p[0], p[1], 0.62, y + 0.3 + h, y + 0.62 + h, L(DARK), 10);
      }
    f.box('metal', u0 + w * 0.46, u1 - 1, y + 0.6, y + 1.1, dm - 0.25, dm + 0.25, L(rgb(176, 178, 178), 1.5, 0), true);
    const t = f.xz(u0 + w * 0.06, dm);
    k.tube('metal', t[0], t[1], 1.1, y + 0.4, y + 2.8, L(rgb(160, 166, 170)), 14);
    const a = f.xz(u0 + w * 0.3, dm);
    k.tube('metal', a[0], a[1], 0.05, y + house, y + house + 6, L(rgb(170, 172, 172)), 6);
  });
}

/** Revolving and swing doors in a glass front: pairs of leaves from u, `n` pairs. */
export function doors(k: Kit, f: Face, u: number, n: number, y: number, d: number, col: RGB = rgb(70, 72, 74), h = 2.5) {
  k.detail(() => {
    for (let i = 0; i < n; i++) {
      const a = u + i * 2.1;
      for (const s of [0, 0.98]) {
        f.frame({ u0: a + s, u1: a + s + 0.96, y0: y, y1: y + h }, d, 0.06, 0.07, L(col));
        f.box('metal', a + s + (s ? 0.12 : 0.8), a + s + (s ? 0.16 : 0.84), y + 0.8, y + 1.4, d + 0.07, d + 0.12, L(rgb(190, 192, 192)));
      }
    }
    f.box('metal', u - 0.1, u + n * 2.1, y + h, y + h + 0.14, d, d + 0.12, L(col));
  });
}

/** A lawn or bed of clipped shrubs before a wall, and its kerb. */
export function bed(k: Kit, f: Face, u0: number, u1: number, d0: number, d1: number, seed: number, stone: Look = L(rgb(172, 168, 160), 1, 0)) {
  k.detail(() => {
    f.box('stone', u0, u1, 0, 0.42, d0, d1, stone);
    f.rect('conc', u0, u1, 0, 0, d0, stone);
    const r = rng(seed);
    for (let u = u0 + 0.5; u < u1 - 0.3; u += 0.75) {
      const p = f.xz(u, (d0 + d1) / 2 + (r() - 0.5) * 0.3);
      k.shrub(p[0], 0.4, p[1], 0.42 + r() * 0.14, seed + Math.round(u * 10));
    }
  });
}

/** A roof behind a parapet. */
export const flat = (k: Kit, ring: V2[], top: number, drop: number, w: number, l: Look, m: Mat = 'stone') => k.roof(m, ring, top, drop, w, l, DECK);
/** The ring moved in on all sides, for what stands on a roof. */
export const back = (ring: V2[], d: number) => inset(ring, d);
/** A quad between two wall points a and b at depths: the return of a wall from d0 to d1 at u, seen from the left (s 1) or right (-1). */
export function cheek(f: Face, m: Mat, u: number, y0: number, y1: number, d0: number, d1: number, s: 1 | -1, l: Look) {
  const P: V3[] = [f.at(u, y0, d0), f.at(u, y0, d1), f.at(u, y1, d1), f.at(u, y1, d0)];
  if (s > 0) f.k.quad(m, P[0], P[1], P[2], P[3], l);
  else f.k.quad(m, P[1], P[0], P[3], P[2], l);
}
/** As ../../places.ts boxAt, which a list that file itself reads cannot call while it loads. */
export function boxAt(a: V2, b: V2, u0: number, u1: number, d0: number, d1: number, h: number) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], u = (u0 + u1) / 2, d = (d0 + d1) / 2;
  return [a[0] + t[0] * u - t[1] * d, a[1] + t[1] * u + t[0] * d, Math.atan2(-t[1], t[0]), (u1 - u0) / 2, (d1 - d0) / 2, h];
}
