// The rooms one looks into from the street: a real floor, ceiling, back wall and things standing about,
// lit by their own lamps (mats.ts `inn`). What each shop holds is what its photographs show.
import { Face, inset, outward, rgb, rng, shade, type Kit, type Look, type RGB, type V2, type V3 } from './kit';

/** Something indoors: colour, its own glow, how far in from the glass, share of the light. */
export const I = (col: RGB, deep = 2, glow = 0, lit = 1): Look => ({ col, aux: [glow, deep, lit] });

export interface Room {
  floor: RGB;
  wall: RGB;
  ceil: RGB;
  /** Lamps: tubes across or into the room, round downlights, bright panels. */
  lamps?: 'lines' | 'spots' | 'grid' | 'discs' | 'none';
  lamp?: RGB;
  lit?: number;
}

/** An empty room behind the wall `f` from u0 to u1, its floor at y0, `deep` metres to the back. */
export function room(k: Kit, f: Face, u0: number, u1: number, y0: number, y1: number, d0: number, deep: number, r: Room) {
  const lit = r.lit ?? 1, P = (u: number, y: number, d: number) => f.at(u, y, d0 - d);
  // (floor and ceiling in strips: the daylight is only at the front)
  // What a face is of goes with its UVs in metres (mats.ts `indoors`): 1000 a floor, 2000 a wall, 3000 a ceiling.
  const T = (o: number, ...p: V2[]) => p.map(([a, b]) => [a + o, b]) as [V2, V2, V2, V2], H = y1 - y0;
  const cuts = [0, 1.1, 2.6, deep];
  for (let i = 0; i < 3; i++) {
    const a = cuts[i], b = cuts[i + 1], m = (a + b) / 2;
    k.quad('inn', P(u0, y0, a), P(u1, y0, a), P(u1, y0, b), P(u0, y0, b), I(r.floor, m, 0, lit), T(1000, [u0, a], [u1, a], [u1, b], [u0, b]));
    k.quad('inn', P(u0, y1, b), P(u1, y1, b), P(u1, y1, a), P(u0, y1, a), I(r.ceil, m + 1, 0, lit), T(3000, [u0, b], [u1, b], [u1, a], [u0, a]));
    // (each side wall faces into the room)
    for (const [u, p, q] of [[u0, a, b], [u1, b, a]]) k.quad('inn', P(u, y0, p), P(u, y0, q), P(u, y1, q), P(u, y1, p), I(shade(r.wall, 0.9), m, 0, -lit), T(2000, [p, 0], [q, 0], [q, H], [p, H]));
  }
  k.quad('inn', P(u0, y0, deep), P(u1, y0, deep), P(u1, y1, deep), P(u0, y1, deep), I(r.wall, deep, 0, -lit), T(2000, [u0, 0], [u1, 0], [u1, H], [u0, H]));
  const L = r.lamp ?? rgb(255, 246, 230), w = u1 - u0;
  if (r.lamps === 'lines') for (let d = 0.9; d < deep; d += 1.5) k.quad('inn', P(u0 + 0.4, y1 - 0.02, d + 0.05), P(u1 - 0.4, y1 - 0.02, d + 0.05), P(u1 - 0.4, y1 - 0.02, d), P(u0 + 0.4, y1 - 0.02, d), I(L, 9, 3));
  if (r.lamps === 'spots' || r.lamps === 'discs') {
    const s = r.lamps === 'discs' ? 1.9 : 1.5, R = r.lamps === 'discs' ? 0.55 : 0.07;
    for (let d = 1; d < deep; d += s) for (let u = u0 + s * 0.5; u < u1 - R; u += s) disc(k, P(u, y1 - 0.03, d), R, I(L, 9, r.lamps === 'discs' ? 1.6 : 4), r.lamps === 'discs' ? 14 : 6);
  }
  if (r.lamps === 'grid') {
    const n = Math.max(1, Math.round(w / 1.2));
    for (let d = 0.5; d < deep - 1; d += 1.2) for (let i = 0; i < n; i++) k.quad('inn', P(u0 + (w * (i + 0.05)) / n, y1 - 0.04, d + 1.1), P(u0 + (w * (i + 0.95)) / n, y1 - 0.04, d + 1.1), P(u0 + (w * (i + 0.95)) / n, y1 - 0.04, d), P(u0 + (w * (i + 0.05)) / n, y1 - 0.04, d), I(L, 9, 1.5));
  }
}

/** A round lamp in a ceiling. */
export function disc(k: Kit, c: V3, r: number, l: Look, n = 12) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.2832, b = ((i + 1) / n) * 6.2832;
    k.tri('inn', c, [c[0] + Math.cos(a) * r, c[1], c[2] + Math.sin(a) * r], [c[0] + Math.cos(b) * r, c[1], c[2] + Math.sin(b) * r], l);
  }
}

/** A ball (heads, balloons, lamps). */
export function ball(k: Kit, m: 'inn' | 'metal' | 'glass' | 'lamp' | 'face' | 'conc', c: V3, r: number, l: Look, n = 8, sy = 1) {
  const P = (i: number, j: number): V3 => {
    const a = (i / n) * 6.2832, b = (j / (n / 2)) * Math.PI;
    return [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)];
  };
  const at = (q: V3): V3 => [c[0] + q[0] * r, c[1] + q[1] * r * sy, c[2] + q[2] * r];
  for (let j = 0; j < n / 2; j++)
    for (let i = 0; i < n; i++) {
      const a = P(i, j), b = P(i + 1, j), d = P(i + 1, j + 1), e = P(i, j + 1);
      if (j > 0) k.tri(m, at(a), at(b), at(d), l, undefined, [a, b, d]);
      if (j < n / 2 - 1) k.tri(m, at(a), at(d), at(e), l, undefined, [a, d, e]);
    }
}

/** Shelves of small goods against a wall: boards that are there, on each a row of goods from the page of signs. */
export function shelves(k: Kit, f: Face, u0: number, u1: number, y0: number, y1: number, d: number, rows: number, goods: 'g_beauty' | 'g_game' | 'g_bakery', seed: number, back: RGB = rgb(236, 234, 228), glow = 0.5, deep = -d) {
  const R = rng(seed), h = (y1 - y0) / rows, s = k.page.at(goods), w = u1 - u0;
  f.rect('inn', u0, u1, y0, y1, d, I(back, deep, glow));
  for (const u of [u0, u1]) f.box('inn', u - 0.015, u + 0.015, y0, y1, d, d + 0.3, I(shade(back, 0.8), deep, 0.1));
  for (let i = 0; i <= rows; i++) f.box('inn', u0, u1, y0 + i * h - 0.012, y0 + i * h + 0.012, d, d + 0.3, I(shade(back, 0.9), deep, 0.1));
  // (a page row is four shelves of 2.4 m)
  for (let i = 0; i < rows; i++) {
    const v = Math.floor(R() * 4), t = Math.min(1, w / 2.4), a = R() * (1 - t), U = (q: number) => s.u0 + (s.u1 - s.u0) * q, V = (q: number) => s.v0 + (s.v1 - s.v0) * q;
    for (const [e, sh] of [[0.12, 0.6], [0.24, 1]] as const) {
      const b = sh < 1 ? (a + 0.13) % (1 - t + 0.0001) : a, y = y0 + i * h + 0.012, P = (u: number, q: number): V3 => f.at(u, q, d + e);
      k.quad('pic', P(u0 + 0.02, y), P(u1 - 0.02, y), P(u1 - 0.02, y + h * 0.82), P(u0 + 0.02, y + h * 0.82), { col: [sh, sh, sh], aux: [glow * 0.3, deep, 1] }, [[U(b), V(v / 4 + 0.004)], [U(b + t), V(v / 4 + 0.004)], [U(b + t), V((v + 1) / 4 - 0.004)], [U(b), V((v + 1) / 4 - 0.004)]]);
    }
  }
}

/** A table on one leg. */
export function table(k: Kit, x: number, y: number, z: number, r: number, h: number, top: RGB, deep: number) {
  const n = 12, ring: V2[] = Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * 6.2832) * r, z + Math.sin((i / n) * 6.2832) * r]);
  k.block('inn', ring, y + h - 0.035, y + h, I(top, deep), true);
  k.box('inn', x, y, z, 0.03, h - 0.03, 0.03, 0, I(rgb(30, 30, 32), deep));
  k.box('inn', x, y, z, 0.2, 0.02, 0.2, 0.6, I(rgb(30, 30, 32), deep));
}

/** The floor or ceiling of a storey all round a building, `edge` in from its wall. */
export function deckOf(k: Kit, ring: V2[], y: number, edge: number, l: (deep: number) => Look, down = false) {
  const o = inset(ring, edge), i = inset(ring, edge + 1.6), r = outward(o);
  k.cap('inn', r, y, l(0.9), down, [i]);
  k.cap('inn', i, y, l(4), down);
}
