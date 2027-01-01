// What the buildings of this district share: looks, walls of punched windows, storeys of band and glass, roofs.
import { room, shelves } from '../../indoors';
import { Face, inset, rgb, rng, shade, type Kit, type Look, type Mat, type RGB, type V2, type V3 } from '../../kit';
import { chair, inside } from '../itaewon/rooms';
import { doors as leaves } from '../ydp/fittings';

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
  /** Half width of the frames' lines (under 0.012: painted only). */
  line?: number;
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
      f.glass(c, e, a, b, -p.depth, { nu: p.nu ?? 1, nv: p.nv ?? 1, col: p.glass, line: p.line ?? 0.035, use: p.use ?? 0 });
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

// ---- what every ground floor here is finished with

export interface Front {
  /** Panes' width; the height of a transom over y0 (0 none). */
  step?: number;
  transom?: number;
  col?: RGB;
  /** Pairs of doors: their left edges, and how wide a pair is. */
  doors?: number[];
  dw?: number;
  /** Height of a stone plinth under the glass. */
  sill?: number;
  bar?: number;
}
/** The bars of a shop's glazing before a room that is there: posts, head, transom, sill, doors with rails, pulls and mats. */
export function front(f: Face, u0: number, u1: number, y0: number, y1: number, d: number, o: Front = {}) {
  const l = L(o.col ?? DARK), w = (o.bar ?? 0.06) / 2, D = o.doors ?? [], dw = o.dw ?? 1.9, n = Math.max(1, Math.round((u1 - u0) / (o.step ?? 1.5))), tr = o.transom ?? 2.35, k = f.k;
  const shut = (u: number) => D.some((a) => u > a + 0.05 && u < a + dw - 0.05);
  k.detail(() => {
    for (let i = 0; i <= n; i++) { const u = Math.min(Math.max(u0 + ((u1 - u0) * i) / n, u0 + w), u1 - w); f.box('metal', u - w, u + w, shut(u) ? y0 + tr : y0, y1, d - 0.02, d + 0.1, l); }
    for (const a of D) for (const u of [a, a + dw]) f.box('metal', u - w, u + w, y0, y1, d - 0.02, d + 0.1, l);
    f.box('metal', u0, u1, y1 - 0.08, y1, d - 0.02, d + 0.1, l);
    if (tr && y0 + tr < y1 - 0.3) f.box('metal', u0, u1, y0 + tr, y0 + tr + 0.06, d - 0.02, d + 0.09, l);
    let u = u0;
    for (const a of [...D, u1]) { if (a > u) f.box(o.sill ? 'stone' : 'metal', u, a, y0, y0 + (o.sill ?? 0.1), d - 0.05, d + (o.sill ? 0.16 : 0.1), o.sill ? L(rgb(120, 118, 112), 0.9, 0) : l); u = a + dw; }
  });
  for (const a of D) leaves(f, a + 0.03, a + dw - 0.03, y0, y0 + tr, d, l);
}

/** A card, hours or a menu stuck inside the glass: pale paper with lines of print. */
export function notice(f: Face, u: number, y: number, w: number, h: number, d: number, col: RGB = rgb(196, 192, 182), ink: RGB = rgb(70, 72, 76)) {
  f.k.detail(() => {
    f.rect('face', u, u + w, y, y + h, d + 0.012, { col, aux: [0.03, 0.12, 0] });
    for (let i = 0; i < Math.floor(h / 0.055) - 1; i++) f.rect('metal', u + w * 0.1, u + w * (0.55 + 0.35 * (((i * 37 + Math.floor(u * 10)) % 10) / 10)), y + h - 0.05 - i * 0.055, y + h - 0.032 - i * 0.055, d + 0.016, L(i ? ink : shade(ink, 0.6)));
  });
}

/** Round lamps in a soffit at height y, and the light they throw down the wall behind them. */
export function soffit(f: Face, u0: number, u1: number, y: number, d: number, n: number, o: { wall?: number; fall?: number; col?: RGB; r?: number } = {}) {
  const k = f.k, c = o.col ?? rgb(255, 236, 204), r = o.r ?? 0.09;
  k.detail(() => {
    for (let i = 0; i < n; i++) {
      const u = u0 + ((i + 0.5) * (u1 - u0)) / n, P = (a: number): V3 => f.at(u + Math.cos(a) * r, y - 0.012, d + Math.sin(a) * r);
      for (let j = 0; j < 8; j++) { const a = j * 0.7854, q: [V3, V3, V3] = [f.at(u, y - 0.012, d), P(a), P(a + 0.7854)]; k.tri('lamp', q[0], q[1], q[2], L(c)), k.tri('lamp', q[0], q[2], q[1], L(c)); }
      f.wash(u - 0.75, u + 0.75, y, y - (o.fall ?? 2.6), o.wall ?? 0.02, shade(c, 0.16));
    }
  });
}

/** A lit directory of who is in the house: a pale board, a row for each storey. */
export function directory(f: Face, u0: number, u1: number, y0: number, y1: number, d: number, n: number, glow = 0.5) {
  f.box('metal', u0 - 0.05, u1 + 0.05, y0 - 0.05, y1 + 0.05, d, d + 0.08, L(rgb(96, 98, 100)), true);
  f.rect('face', u0, u1, y0, y1, d + 0.085, G(rgb(150, 152, 148), 0.05, glow));
  const h = (y1 - y0) / n, ink = [rgb(52, 70, 96), rgb(96, 52, 48), rgb(52, 56, 60), rgb(60, 84, 70)];
  f.k.detail(() => {
    for (let i = 0; i < n; i++) {
      const y = y0 + i * h;
      f.rect('metal', u0, u1, y - 0.008, y + 0.008, d + 0.09, L(rgb(110, 112, 110)));
      f.rect('metal', u0 + 0.06, u0 + 0.06 + h * 0.5, y + h * 0.28, y + h * 0.74, d + 0.09, L(ink[i % 4]));
      // (names too small to read from the pavement: short bars)
      for (let u = u0 + 0.14 + h * 0.5, j = 0; u < u1 - 0.14 - ((i * 5) % 4) * 0.13; u += h * 0.36, j++) f.rect('metal', u, u + h * 0.26, y + h * 0.34, y + h * 0.68, d + 0.09, L(shade(ink[2], 0.9 + (j % 3) * 0.3)));
    }
  });
}

/** A steel post with two bands, as they stand along these pavements. */
export function bollards(f: Face, U: number[], d: number, col: RGB = rgb(120, 124, 126)) {
  f.k.detail(() => { for (const u of U) { const p = f.xz(u, d); f.k.tube('metal', p[0], p[1], 0.075, 0, 0.82, L(col), 10), f.k.tube('metal', p[0], p[1], 0.08, 0.6, 0.68, L(rgb(190, 184, 160)), 10), f.k.tube('stone', p[0], p[1], 0.13, 0, 0.05, L(rgb(110, 110, 106)), 10); } });
}

/** A bench of slats on two stone blocks. */
export function bench(f: Face, u0: number, u1: number, d: number, wood: RGB = rgb(98, 82, 68)) {
  f.k.detail(() => {
    for (let i = 0; i < 4; i++) f.box('conc', u0, u1, 0.4, 0.45, d + i * 0.12, d + i * 0.12 + 0.1, L(shade(wood, 0.92 + (i % 2) * 0.12)), true);
    for (const u of [u0 + 0.25, u1 - 0.5]) f.box('stone', u, u + 0.25, 0, 0.4, d + 0.03, d + 0.43, L(rgb(140, 138, 132), 0.5, 0), true);
  });
}

/** A stand with a poster on the pavement, leaning, both sides printed. */
export function easel(f: Face, u: number, d: number, pic: string, w = 0.62, h = 1.15) {
  f.k.detail(() => {
    const k = f.k;
    for (const s of [1, -1]) {
      const g = s > 0 ? new Face(k, f.xz(u - w / 2, d), f.xz(u + w / 2, d)) : new Face(k, f.xz(u + w / 2, d), f.xz(u - w / 2, d)), P = (a: number, y: number, e = 0): V3 => g.at(a, y, 0.26 - y * 0.2 + e);
      k.quad('metal', P(-0.03, 0), P(w + 0.03, 0), P(w + 0.03, h), P(-0.03, h), L(DARK));
      const q = k.page.at(pic);
      k.quad('sign', P(0.01, 0.12, 0.008), P(w - 0.01, 0.12, 0.008), P(w - 0.01, h - 0.03, 0.008), P(0.01, h - 0.03, 0.008), { col: [1, 1, 1], aux: [0, 0, 0] }, [[q.u0, q.v0], [q.u1, q.v0], [q.u1, q.v1], [q.u0, q.v1]]);
    }
  });
}

export type Parlour = 'soap' | 'cakes' | 'choc' | 'lobby' | 'desk';
/** A room no deeper than the house allows, for walls that run to a point: soap and scent, cakes and tea, chocolates, a lift hall, one desk. */
export function parlour(k: Kit, f: Face, R4: [number, number, number, number], d: number, deep: number, kind: Parlour, seed: number) {
  const [u0, u1, y0, y1] = R4, R = rng(seed), q = inside(k, f, y0, d), H = y1 - y0, w = u1 - u0, top = Math.min(2.5, H - 0.25), z = d - 0.06 - deep + 0.03;
  const look = { soap: [rgb(150, 142, 128), rgb(96, 108, 94), rgb(206, 202, 192), 'spots'], cakes: [rgb(130, 112, 92), rgb(176, 160, 136), rgb(92, 84, 76), 'spots'], choc: [rgb(96, 74, 58), rgb(84, 60, 46), rgb(66, 54, 46), 'spots'], lobby: [rgb(150, 146, 138), rgb(168, 160, 146), rgb(206, 202, 194), 'discs'], desk: [rgb(128, 124, 116), rgb(190, 186, 176), rgb(206, 204, 198), 'lines'] }[kind] as [RGB, RGB, RGB, 'spots' | 'discs' | 'lines'];
  room(k, f, u0, u1, y0, y1, d - 0.06, deep, { floor: look[0], wall: look[1], ceil: look[2], lamps: look[3] });
  k.detail(() => {
    if (kind === 'soap') {
      shelves(k, f, u0 + 0.15, u1 - 0.15, y0 + 0.25, y0 + top, z, 6, 'g_beauty', seed, rgb(120, 128, 112), 0.4, deep);
      for (let u = u0 + 0.5, i = 0; u < u1 - 1.1; u += 1.9, i++) { const v = Math.min(1.1 + (i % 2) * 0.7, deep - 1.6); q.box(u, u + 1.1, 0, 0.82, v, v + 0.6, rgb(124, 98, 74)); for (let j = 0; j < 20; j++) q.box(u + 0.05 + (j % 10) * 0.105, u + 0.12 + (j % 10) * 0.105, 0.82, 0.95 + R() * 0.14, v + 0.06 + Math.floor(j / 10) * 0.26, v + 0.16 + Math.floor(j / 10) * 0.26, [rgb(150, 164, 120), rgb(190, 150, 130), rgb(206, 196, 170), rgb(110, 130, 138), rgb(170, 110, 96)][Math.floor(R() * 5)]); }
      q.who(u1 - 0.9, deep - 0.9, 0.2), q.who(u0 + w * 0.35, Math.min(2.5, deep - 1), 2.7);
    } else if (kind === 'cakes' || kind === 'choc') {
      const dark = kind === 'choc', c0 = u0 + w * 0.25, V = deep - 1.7, gold = rgb(176, 146, 92);
      q.box(c0, u1 - 0.2, 0, 0.55, V, V + 0.65, dark ? rgb(58, 42, 34) : rgb(150, 122, 92)), q.box(c0, u1 - 0.2, 1.12, 1.18, V, V + 0.65, dark ? gold : rgb(200, 194, 182)), q.flat(c0 + 0.03, u1 - 0.23, 0.55, 1.12, V + 0.62, dark ? rgb(150, 116, 74) : rgb(222, 204, 170), 0.5);
      for (const y of [0.55, 0.82]) for (let u = c0 + 0.08; u < u1 - 0.4; u += 0.15) q.box(u, u + 0.11, y, y + 0.05 + R() * 0.06, V + 0.12, V + 0.4, dark ? [rgb(64, 38, 26), rgb(94, 58, 38), rgb(190, 166, 130), rgb(130, 82, 50)][Math.floor(R() * 4)] : [rgb(206, 190, 160), rgb(140, 158, 112), rgb(190, 130, 124), rgb(120, 88, 62)][Math.floor(R() * 4)]);
      for (let j = 0; j < 4; j++) { const y = 0.95 + j * 0.42; if (y > top - 0.2) break; q.box(u0 + 0.2, u1 - 0.2, y, y + 0.03, deep - 0.32, deep - 0.04, dark ? gold : rgb(120, 92, 66)); for (let u = u0 + 0.25; u < u1 - 0.45; u += 0.2 + R() * 0.16) q.box(u, u + 0.16, y + 0.03, y + 0.12 + R() * 0.2, deep - 0.26, deep - 0.08, dark ? [gold, rgb(112, 42, 40), rgb(66, 46, 36), rgb(196, 180, 150)][Math.floor(R() * 4)] : [rgb(206, 198, 180), rgb(150, 110, 84), rgb(110, 128, 110), rgb(186, 150, 130)][Math.floor(R() * 4)], 0.06); }
      q.who((c0 + u1) / 2, deep - 0.75, 0), R() < 0.9 && q.who(c0 + 0.7, V - 0.5, 3.0);
      if (deep > 3.4) for (let u = u0 + 0.9; u < u1 - 0.8; u += 2.1) { q.table(u, 1.1, 0.32, 0.73, dark ? rgb(96, 70, 52) : rgb(176, 146, 108)); for (const s of [-1, 1]) { chair(q, u + s * 0.58, 1.1, s < 0 ? 2 : 3, rgb(60, 50, 44)); if (R() < 0.5) q.who(u + s * 0.56, 1.1, -s * 1.57, true); } }
      for (let u = c0 + 0.4; u < u1 - 0.3; u += 0.9) q.drop(u, Math.min(2.1, H - 0.5), V + 0.3, H, 0.09, dark ? rgb(255, 206, 140) : undefined, 2.6);
    } else if (kind === 'lobby') {
      // lift doors in a stone wall, the guard's desk, a plant, somebody on the way out
      const n = Math.max(1, Math.floor(w / 1.9));
      q.flat(u0 + 0.05, u1 - 0.05, 0, top + 0.15, deep - 0.02, rgb(118, 108, 96), 0.03);
      for (let i = 0; i < n; i++) { const u = u0 + ((i + 0.5) * w) / n; q.box(u - 0.6, u + 0.6, 0, 2.2, deep - 0.1, deep - 0.03, rgb(96, 98, 100)), q.box(u - 0.52, u - 0.01, 0, 2.12, deep - 0.13, deep - 0.1, rgb(160, 162, 164), 0.06), q.box(u + 0.01, u + 0.52, 0, 2.12, deep - 0.13, deep - 0.1, rgb(160, 162, 164), 0.06), q.box(u - 0.14, u + 0.14, 2.26, 2.36, deep - 0.12, deep - 0.1, rgb(190, 110, 60), 1.4), q.box(u + 0.68, u + 0.76, 1.0, 1.2, deep - 0.1, deep - 0.05, rgb(190, 190, 186), 0.2); }
      if (deep > 3.4) { q.box(u0 + 0.3, u0 + Math.min(1.9, w * 0.45), 0, 1.05, deep * 0.5, deep * 0.5 + 0.6, rgb(92, 78, 66)), q.box(u0 + 0.25, u0 + Math.min(1.95, w * 0.45 + 0.05), 1.05, 1.1, deep * 0.5 - 0.05, deep * 0.5 + 0.65, rgb(196, 190, 180)), q.who(u0 + 1, deep * 0.5 + 0.9, 0.1); }
      q.who(u0 + w * 0.66, deep * 0.55, 0.3);
    } else {
      q.box(u0 + 0.5, u1 - 0.5, 0.7, 0.75, deep - 2.1, deep - 1.3, rgb(176, 168, 152)), q.box(u0 + 0.5, u1 - 0.5, 0, 0.7, deep - 2.1, deep - 2.05, rgb(140, 134, 122)), q.box(u0 + 0.9, u0 + 1.45, 0.86, 1.2, deep - 1.6, deep - 1.57, rgb(30, 32, 36)), q.who(u0 + 1.3, deep - 0.9, 0, true);
      q.box(u1 - 0.9, u1 - 0.2, 0, 1.9, deep - 0.5, deep - 0.08, rgb(150, 152, 150));
    }
  });
}

/** A stone ground floor a..b up to y1 with windows deep in it: reveals, frames, sills, a darker plinth. */
export function stoneFloor(f: Face, a: number, b: number, y1: number, wall: Look, o: { d?: number; step?: number; w?: number; sill?: number; head?: number; glass?: RGB; use?: number; deep?: number; not?: (i: number) => boolean } = {}) {
  const k = f.k, d = o.d ?? 0, n = Math.max(1, Math.floor((b - a) / (o.step ?? 3.875))), q = (b - a) / n, w = Math.min(o.w ?? 2.5, q - 0.5) / 2, r = o.deep ?? 0.38, dark = (c: number): Look => ({ col: shade(wall.col, c), aux: wall.aux });
  const H = Array.from({ length: n }, (_, i) => ({ u0: a + (i + 0.5) * q - w, u1: a + (i + 0.5) * q + w, y0: o.sill ?? 1.15, y1: o.head ?? y1 - 1.2 })).filter((_, i) => !o.not?.(i));
  f.wall('stone', a, b, 0, y1, H, wall, d);
  f.box('stone', a, b, 0, 0.5, d, d + 0.1, dark(0.6));
  for (const h of H) {
    f.reveal('stone', h, r, dark(0.72), d);
    f.glass(h.u0, h.u1, h.y0, h.y1, d - r, { nu: Math.max(1, Math.round((h.u1 - h.u0) / 1.3)), nv: h.y1 - h.y0 > 2.6 ? 2 : 1, col: o.glass ?? rgb(50, 60, 68), line: 0.04, use: o.use ?? 0 });
    k.detail(() => { f.box('stone', h.u0 - 0.08, h.u1 + 0.08, h.y0 - 0.12, h.y0, d, d + 0.1, dark(1.15), true), f.frame(h, d - r, 0.07, 0.1, L(rgb(66, 68, 70))); });
  }
}

/** A revolving door: a drum of curved glass r across from its middle (u, d), four leaves in it, a lid with a lamp. */
export function revolver(f: Face, u: number, y0: number, h: number, d: number, r: number, col: RGB) {
  const k = f.k, l = L(col), n = 16, P = (a: number, y: number, q = r): V3 => f.at(u + Math.cos(a) * q, y, d + Math.sin(a) * q), c = f.xz(u, d);
  k.detail(() => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.2832, b = ((i + 1) / n) * 6.2832, m = ((a + b) / 2) % Math.PI;
      if (m > 1.05 && m < 2.1) continue; // (open to the street and to the hall)
      for (const [p, q] of [[a, b], [b, a]]) k.quad('pane', P(p, y0), P(q, y0), P(q, y0 + h), P(p, y0 + h), { col: [1, 1, 1], aux: [0.1, 1, 0] });
      k.bar('metal', P(a, y0 + 0.05), P(b, y0 + 0.05), 0.05, 0.1, l);
    }
    for (const a of [-1.05, 1.05, 2.09, 4.19, 0, Math.PI]) k.bar('metal', P(a, y0), P(a, y0 + h), 0.06, 0.06, l);
    for (const a of [0.5, 2.07, 3.64, 5.21]) { for (const [p, q] of [[0.05, r - 0.06], [r - 0.06, 0.05]]) k.quad('pane', P(a, y0 + 0.1, p), P(a, y0 + 0.1, q), P(a, y0 + h, q), P(a, y0 + h, p), { col: [1, 1, 1], aux: [0.08, 1, 0] }); k.bar('metal', P(a, y0 + 1.05, 0.1), P(a, y0 + 1.05, r - 0.1), 0.04, 0.05, l), k.bar('metal', P(a, y0, r - 0.08), P(a, y0 + h, r - 0.08), 0.04, 0.04, l); }
    k.tube('metal', c[0], c[1], r + 0.06, y0 + h, y0 + h + 0.35, l, 20), k.tube('metal', c[0], c[1], 0.05, y0, y0 + h, l, 8);
  });
}

/** A turned thing standing at x, z: rings of (radius, height) from its foot up, smooth between. */
export function lathe(k: Kit, m: Mat, x: number, z: number, P: V2[], l: Look, seg = 18) {
  const at = (i: number, j: number): V3 => [x + Math.cos((j / seg) * 6.2832) * P[i][0], P[i][1], z + Math.sin((j / seg) * 6.2832) * P[i][0]];
  const nrm = (i: number, j: number): V3 => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], dy = b[1] - a[1], dr = b[0] - a[0], q = Math.hypot(dy, dr) || 1; return [(Math.cos((j / seg) * 6.2832) * dy) / q, -dr / q, (Math.sin((j / seg) * 6.2832) * dy) / q]; };
  for (let i = 0; i + 1 < P.length; i++) for (let j = 0; j < seg; j++) {
    k.tri(m, at(i, j + 1), at(i, j), at(i + 1, j), l, undefined, [nrm(i, j + 1), nrm(i, j), nrm(i + 1, j)]);
    k.tri(m, at(i, j + 1), at(i + 1, j), at(i + 1, j + 1), l, undefined, [nrm(i, j + 1), nrm(i + 1, j), nrm(i + 1, j + 1)]);
  }
}
/** A great white bowl of concrete with a bush in it. */
export function bowl(k: Kit, p: V2, r: number, seed: number) {
  k.detail(() => {
    lathe(k, 'conc', p[0], p[1], [[r * 0.55, 0], [r * 0.8, r * 0.16], [r, r * 0.42], [r * 0.98, r * 0.62], [r * 0.82, r * 0.86], [r * 0.76, r * 0.86], [r * 0.74, r * 0.74]], L(rgb(176, 174, 166)));
    k.cap('conc', Array.from({ length: 14 }, (_, i) => [p[0] + Math.cos(i * 0.4488) * r * 0.76, p[1] + Math.sin(i * 0.4488) * r * 0.76] as V2), r * 0.76, L(rgb(88, 74, 58)));
    for (let i = 0; i < 3; i++) k.shrub(p[0] + Math.cos(i * 2.1) * r * 0.34, r * 0.7, p[1] + Math.sin(i * 2.1) * r * 0.34, r * 0.5, seed + i);
  });
}
/** Three clipped conical evergreens in a white box, along the wall from u. */
export function cones(f: Face, u: number, d: number, seed: number) {
  f.k.detail(() => {
    f.box('conc', u, u + 2, 0, 0.5, d, d + 0.66, L(rgb(178, 177, 172)), true);
    for (let i = 0; i < 3; i++) { const p = f.xz(u + 0.36 + i * 0.64, d + 0.33); for (const [y, r] of [[0.46, 0.34], [0.8, 0.27], [1.12, 0.19]]) f.k.shrub(p[0], y, p[1], r, seed + i * 5 + Math.round(y * 3)); }
  });
}
