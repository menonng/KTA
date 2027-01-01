// What the buildings round 홍대입구역 share: windows with their depth and frames, and the small things standing before their doors.
// Rooms, pipes, doors and roof gear come from the districts that first built them (districts/ydp/fittings.ts, districts/itaewon).
import * as THREE from 'three';
import { disc, I } from '../indoors';
import { Face, rgb, shade, type Hole, type Kit, type Look, type Mat, type RGB, type V2, type V3 } from '../kit';

export { bicycle, boardLamp, cables, camera, condenser, cone, doors, drain, gas, inside, meters, roofUnit } from '../districts/ydp/fittings';
export { flight, glassRail, rail, skin, unit } from '../districts/itaewon/parts';
export { chair as seatIn, coffee, gallery, records, salon } from '../districts/itaewon/rooms';
import { inside as within } from '../districts/itaewon/rooms';

export const L = (col: RGB, x = 0, y = 0, z = 0): Look => ({ col, aux: [x, y, z] });
export const G = (col: RGB, day = 0.1, night = 0.9): Look => ({ col, aux: [day, night, 0] });
export const BLACK = rgb(28, 29, 31), DARK = rgb(44, 46, 50), STEEL = rgb(158, 161, 162), FRAME = rgb(200, 201, 198);

/** A flat shape (x along the wall, y up) with holes, on a face at depth d. */
export function flat(k: Kit, f: Face, m: 'brick' | 'stone' | 'conc' | 'metal', shape: THREE.Shape, d: number, l: Look, bend: (u: number, y: number) => number = () => 0) {
  const { shape: c, holes } = shape.extractPoints(1);
  if (THREE.ShapeUtils.isClockWise(c)) c.reverse();
  for (const h of holes) if (!THREE.ShapeUtils.isClockWise(h)) h.reverse();
  const all = [...c, ...holes.flat()];
  for (const [i, j, q] of THREE.ShapeUtils.triangulateShape(c, holes)) {
    const P = [i, j, q].map((s) => f.at(all[s].x, all[s].y, d + bend(all[s].x, all[s].y)));
    k.tri(m, P[0], P[1], P[2], l, [i, j, q].map((s) => [all[s].x, all[s].y] as V2) as [V2, V2, V2]);
  }
}

/** A window in its hole: reveals, glass with a room of its size behind, a frame, a sill that throws the water off. */
export function sash(f: Face, h: Hole, o: { m?: Mat; wall: Look; r?: number; nu?: number; nv?: number; col?: RGB; use?: number; frame?: RGB; w?: number; sill?: Look; d?: number; open?: number }) {
  const d = o.d ?? 0, r = o.r ?? 0.2, nu = o.nu ?? 2, nv = o.nv ?? 1, W = h.u1 - h.u0, H = h.y1 - h.y0, w = o.w ?? 0.05, fr = L(o.frame ?? FRAME), k = f.k;
  f.reveal(o.m ?? 'stone', h, r, L(shade(o.wall.col, 0.8)), d);
  f.glass(h.u0, h.u1, h.y0, h.y1, d - r, { nu, nv, col: o.col ?? rgb(88, 104, 108), line: 0.01, use: o.use ?? 0 });
  k.detail(() => {
    f.frame(h, d - r, w, 0.07, fr, { u: Array.from({ length: nu - 1 }, (_, i) => h.u0 + (W * (i + 1)) / nu), y: Array.from({ length: nv - 1 }, (_, i) => h.y0 + (H * (i + 1)) / nv) });
    if (o.sill) f.box(o.m ?? 'stone', h.u0 - 0.06, h.u1 + 0.06, h.y0 - 0.07, h.y0, d - r, d + 0.06, o.sill);
    // a light standing open on its stay, its rubber seal dark
    if (o.open !== undefined) { const a = h.u0 + (W * o.open) / nu + 0.05, b = h.u0 + (W * (o.open + 1)) / nu - 0.05, y = h.y0 + 0.05, e = 0.3, P = (u: number, q: number, z: number) => f.at(u, q, d - r + 0.08 + z); k.quad('glass', P(a, y, e), P(b, y, e), P(b, h.y1 - 0.06, 0), P(a, h.y1 - 0.06, 0), { col: rgb(74, 88, 92), aux: [0.03, 0.03, -1] }, [[0, 0], [1, 0], [1, 1], [0, 1]]); k.bar('metal', P(a, y, e), P(b, y, e), 0.05, 0.05, fr), k.bar('metal', P(a, y, e), P(a, h.y1 - 0.06, 0), 0.05, 0.05, fr), k.bar('metal', P(b, y, e), P(b, h.y1 - 0.06, 0), 0.05, 0.05, fr); }
  });
}
/** What one puts into a room with (districts/itaewon/rooms.ts), and bars between two points (along, up, in). */
export function put(k: Kit, f: Face, y0: number, d: number) {
  const q = within(k, f, y0, d);
  return { ...q, bar: (a: V3, b: V3, w: number, c: RGB, glow = 0) => k.bar('inn', q.at(...a), q.at(...b), w, w, I(c, a[2], glow)) };
}
/** A tub of greenery: what it stands in, and a shrub or two. */
export function tub(k: Kit, x: number, y: number, z: number, r: number, seed: number, col: RGB = rgb(118, 112, 104), h = 0.45) {
  k.detail(() => (k.tube('conc', x, z, r, y, y + h, L(col), 12), k.tube('conc', x, z, r * 0.86, y + h, y + h + 0.01, L(rgb(58, 48, 40)), 12), k.shrub(x, y + h - 0.02, z, r * 1.5, seed)));
}
/** A wooden café table out of doors with two or four chairs round it; `base` the floor. */
export function outTable(f: Face, u: number, d: number, base: number, n: 2 | 4, wood: RGB, seat: RGB, turn = 0) {
  const k = f.k, p = f.xz(u, d), C = Math.cos(turn), S = Math.sin(turn), at = (a: number, h: number, b: number): V3 => f.at(u + a * C - b * S, base + h, d + a * S + b * C), b = (p: V3, q: V3, w: number, t: number, c: RGB) => k.bar('metal', p, q, w, t, L(c));
  k.detail(() => {
    k.tube('metal', p[0], p[1], 0.33, base + 0.7, base + 0.735, L(wood), 16), k.tube('metal', p[0], p[1], 0.028, base, base + 0.7, L(BLACK), 8), k.tube('metal', p[0], p[1], 0.2, base, base + 0.02, L(BLACK), 12);
    for (let i = 0; i < n; i++) {
      const q = (i * 6.2832) / n, e = (r: number, h: number, s: number): V3 => at(Math.cos(q) * r - Math.sin(q) * s, h, Math.sin(q) * r + Math.cos(q) * s);
      b(e(0.45, 0.45, 0), e(0.85, 0.45, 0), 0.4, 0.03, seat);
      for (const s of [-0.17, 0.17]) b(e(0.48, 0, s), e(0.5, 0.45, s), 0.022, 0.022, BLACK), b(e(0.88, 0, s), e(0.84, 0.45, s), 0.022, 0.022, BLACK), b(e(0.84, 0.45, s), e(0.9, 0.84, s), 0.022, 0.022, BLACK);
      for (const h of [0.62, 0.72, 0.82]) b(e(0.865 + (h - 0.6) * 0.13, h, -0.19), e(0.865 + (h - 0.6) * 0.13, h, 0.19), 0.06, 0.018, seat);
    }
  });
}
/** A folding board before a shop: black with a frame of wood, chalk lines on it. */
export function aBoard(f: Face, u: number, d: number, y: number, pic?: string) {
  const k = f.k, W = L(rgb(122, 88, 60));
  k.detail(() => {
    for (const s of [1, -1]) {
      const P = (a: number, h: number): V3 => f.at(u + a, y + h, d + s * (0.26 - h * 0.24));
      const q: [V3, V3, V3, V3] = s > 0 ? [P(-0.27, 0.12), P(0.27, 0.12), P(0.27, 0.98), P(-0.27, 0.98)] : [P(0.27, 0.12), P(-0.27, 0.12), P(-0.27, 0.98), P(0.27, 0.98)];
      if (pic && s > 0) { const r = k.page.at(pic); k.quad('sign', ...q, { col: [0.7, 0.7, 0.7], aux: [0.05, 0, 0] }, [[r.u0, r.v0], [r.u1, r.v0], [r.u1, r.v1], [r.u0, r.v1]]); } else k.quad('metal', ...q, L(rgb(36, 38, 38)));
      for (const a of [-0.29, 0.29]) k.bar('metal', P(a, 0), P(a, 1.03), 0.045, 0.03, W);
      for (const h of [0.1, 1.0]) k.bar('metal', P(-0.29, h), P(0.29, h), 0.045, 0.03, W);
    }
  });
}
/** A striped awning on its two arms: cloth, valance, the roll behind it; `cols` each with where it ends. */
export function awning(f: Face, u0: number, cols: [number, RGB][], y0: number, y1: number, d0: number, d1: number, drop = 0.22) {
  const k = f.k; let a = u0;
  for (const [b, c] of cols) {
    const q = [f.at(a, y0, d1), f.at(b, y0, d1), f.at(b, y1, d0), f.at(a, y1, d0)] as [V3, V3, V3, V3];
    k.quad('metal', ...q, L(c)), k.quad('metal', q[1], q[0], q[3], q[2], L(shade(c, 0.5)));
    // (the valance scalloped, seen from both sides)
    k.detail(() => { const n = Math.max(1, Math.round((b - a) / 0.3)), s = (b - a) / n; for (let i = 0; i < n; i++) f.plate('metal', [[a + i * s, y0], [a + i * s, y0 - drop * 0.75], [a + (i + 0.25) * s, y0 - drop * 0.96], [a + (i + 0.5) * s, y0 - drop], [a + (i + 0.75) * s, y0 - drop * 0.96], [a + (i + 1) * s, y0 - drop * 0.75], [a + (i + 1) * s, y0]], d1, d1 + 0.008, L(shade(c, 0.94))), f.rect('metal', a + i * s, a + (i + 1) * s, y0 - drop, y0, d1, L(c)); });
    a = b;
  }
  k.detail(() => {
    f.box('metal', u0 - 0.04, a + 0.04, y1 - 0.03, y1 + 0.13, d0 - 0.06, d0 + 0.1, L(FRAME), true), k.bar('metal', f.at(u0, y0, d1), f.at(a, y0, d1), 0.045, 0.045, L(FRAME));
    for (const u of [u0 + 0.3, a - 0.3]) { const e = (d0 + d1) / 2; f.wire('metal', [[u, y1 - 0.02, d0], [u + 0.2, (y0 + y1) / 2 - 0.05, e], [u, y0 + 0.02, d1]], 0.04, L(FRAME)); }
  });
}
/** Round spots under a ceiling or a brow, lit. */
export function spots(f: Face, us: number[], y: number, d: number, r = 0.06) {
  f.k.detail(() => { for (const u of us) disc(f.k, f.at(u, y, d), r, I(rgb(255, 240, 214), 0, 2.2), 10); });
}
