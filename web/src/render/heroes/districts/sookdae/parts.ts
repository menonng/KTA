// What the university's buildings share: the slope under them, walls of pale stone with deep windows under dark mansard roofs,
// ground laid over the slope, rails, lamps.
import { Face, inset, outward, rgb, shade, type Kit, type Look, type RGB, type V2, type V3 } from '../../kit';
import { tree } from '../itaewon/extras';

export const L = (col: RGB, x = 0, y = 0, z = 0): Look => ({ col, aux: [x, y, z] });
export type Land = (x: number, z: number) => number;
export const STONE = rgb(197, 195, 189), WHITE = rgb(198, 198, 194), GREY = rgb(158, 158, 154), SLATE = rgb(64, 68, 68), DARK = rgb(44, 47, 50), STEEL = rgb(150, 155, 157), PANE = rgb(92, 112, 122), SOIL = rgb(74, 62, 44);

/** The lowest ground along a wall, and the ground at u on it. */
export const foot = (f: Face, T: Land) => { let m = Infinity; for (let i = 0; i <= 8; i++) { const p = f.xz((i * f.len) / 8, 0.3); m = Math.min(m, T(p[0], p[1])); } return m; };
export const at = (f: Face, T: Land, u: number, d = 0.4) => { const p = f.xz(u, d); return T(p[0], p[1]); };

/** Ground laid over the slope between four corners (a to b along, a to d across), `up` over it, in squares of about `s`. */
export function drape(k: Kit, T: Land, a: V2, b: V2, c: V2, d: V2, l: Look, up = 0.05, s = 4, m: 'stone' | 'conc' | 'metal' = 'stone') {
  const nu = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / s)), nv = Math.max(1, Math.ceil(Math.hypot(d[0] - a[0], d[1] - a[1]) / s));
  const P = (i: number, j: number): V3 => { const u = i / nu, v = j / nv, x = (a[0] * (1 - u) + b[0] * u) * (1 - v) + (d[0] * (1 - u) + c[0] * u) * v, z = (a[1] * (1 - u) + b[1] * u) * (1 - v) + (d[1] * (1 - u) + c[1] * u) * v; return [x, T(x, z) + up, z]; };
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const q = [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)], n = (q[1][2] - q[0][2]) * (q[2][0] - q[0][0]) - (q[1][0] - q[0][0]) * (q[2][2] - q[0][2]), r = n > 0 ? q : [q[3], q[2], q[1], q[0]];
    k.quad(m, r[0], r[1], r[2], r[3], l);
  }
}
/** A wall whose foot follows the ground, its head level or sloping with it (`over` the ground). */
export function terraceWall(k: Kit, T: Land, a: V2, b: V2, over: number, t: number, l: Look, o: { level?: number; cap?: Look } = {}) {
  const w = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(w / 2.4));
  for (let i = 0; i < n; i++) {
    const p = (q: number): V2 => [a[0] + ((b[0] - a[0]) * q) / n, a[1] + ((b[1] - a[1]) * q) / n], A = p(i), B = p(i + 1), g0 = T(...A), g1 = T(...B), y0 = o.level ?? g0 + over, y1 = o.level ?? g1 + over, lo = Math.min(g0, g1) - 0.4;
    for (const [x, y, ya, yb] of [[A, B, y0, y1], [B, A, y1, y0]] as [V2, V2, number, number][]) { const f = new Face(k, x, y), e = t / 2; k.quad('stone', f.at(0, lo, e), f.at(f.len, lo, e), f.at(f.len, yb, e), f.at(0, ya, e), l); }
    const f = new Face(k, A, B), e = t / 2 + 0.03, c = o.cap ?? { col: shade(l.col, 1.08), aux: [0, 0, 0] as V3 };
    k.quad('stone', f.at(0, y0, e), f.at(f.len, y1, e), f.at(f.len, y1, -e), f.at(0, y0, -e), c);
    if (!i) k.quad('stone', f.at(0, lo, -t / 2), f.at(0, lo, t / 2), f.at(0, y0, t / 2), f.at(0, y0, -t / 2), l);
    if (i === n - 1) k.quad('stone', f.at(f.len, lo, t / 2), f.at(f.len, lo, -t / 2), f.at(f.len, y1, -t / 2), f.at(f.len, y1, t / 2), l);
  }
}
export interface Hall {
  /** Ground floor level (m over the frame's zero), storeys, their height. */
  y: number; n: number; fl: number;
  bay: number; w: number; h: number; sill?: number;
  /** The mansard: height, how far it leans in; a dormer in every so many bays (0 none). */
  roof?: number; lean?: number; dormer?: number;
  /** The top storey stands back behind posts. */
  loggia?: boolean;
  /** Joints of the stone (m). */
  joint?: [number, number]; col?: RGB; glass?: RGB;
  /** Walls left out (numbers of the ring, outward). */
  skip?: number[];
  /** Ground storey in bigger openings. */
  tall?: boolean;
  seed?: number;
}
/** A hall of pale stone: windows cut deep in rows, a string course, a cornice, a dark roof that leans in with dormers. Returns its walls. */
export function hall(k: Kit, T: Land, pts: V2[], o: Hall): Face[] {
  const ring = outward(pts), F = k.faces(ring), col = o.col ?? STONE, [jx, jy] = o.joint ?? [1.2, 0.6], s = L(col, jx, jy), top = o.y + o.n * o.fl, pal = L(shade(col, 1.06), 1.8, 0), g = o.glass ?? PANE, R = o.roof ?? 0, sill = o.sill ?? 0.95;
  F.forEach((f, q) => {
    if (o.skip?.includes(q)) return;
    const lo = foot(f, T) - 0.5, nb = Math.max(0, Math.floor((f.len - 0.8) / o.bay)), m = (f.len - nb * o.bay) / 2, rows = o.loggia ? o.n - 1 : o.n, holes: { u0: number; u1: number; y0: number; y1: number }[] = [], low = Math.floor((lo - o.y) / o.fl);
    for (let j = low; j < rows; j++) for (let i = 0; i < nb; i++) {
      const c = m + (i + 0.5) * o.bay, t = o.tall && j === 0, y0 = o.y + j * o.fl + (t ? 0.35 : sill), y1 = y0 + (t ? o.fl - 1 : o.h), w = (t ? o.w * 1.35 : o.w) / 2;
      if (y0 < at(f, T, c) + 0.35) continue;
      holes.push({ u0: c - w, u1: c + w, y0, y1 });
    }
    f.wall('stone', 0, f.len, lo, o.loggia ? top - o.fl : top, holes, s);
    for (const h of holes) {
      f.glass(h.u0, h.u1, h.y0, h.y1, -0.26, { nu: o.w > 1.3 ? 2 : 1, nv: 1, col: g, line: 0.045, use: 0 });
      k.detail(() => { f.reveal('stone', h, 0.28, L(shade(col, 0.86))), f.box('stone', h.u0 - 0.1, h.u1 + 0.1, h.y0 - 0.14, h.y0, 0, 0.09, pal); });
    }
    if (o.loggia) { // posts before a wall of windows
      const y = top - o.fl; f.rect('stone', 0, f.len, y, top, -1.5, s), k.quad('stone', f.at(0, y, 0), f.at(f.len, y, 0), f.at(f.len, y, -1.5), f.at(0, y, -1.5), pal);
      for (let i = 0; i < nb; i++) f.glass(m + (i + 0.18) * o.bay, m + (i + 0.82) * o.bay, y + 0.4, y + o.fl - 0.7, -1.47, { nu: 2, nv: 1, col: g, line: 0.045, use: 0 });
      for (let i = 0; i <= nb; i++) { const u = Math.min(f.len - 0.25, Math.max(0.25, m + i * o.bay)); f.box('stone', u - 0.24, u + 0.24, y, top, -0.5, 0, pal); }
      k.detail(() => { for (const h of [0.5, 1]) f.box('metal', 0, f.len, y + h - 0.025, y + h + 0.025, -0.28, -0.22, L(STEEL)); for (let u = 0.3; u < f.len; u += 0.5) f.box('metal', u - 0.012, u + 0.012, y, y + 1, -0.27, -0.24, L(STEEL)); });
    }
    const y1 = o.y + o.fl; if (y1 > at(f, T, f.len / 2)) f.box('stone', 0, f.len, y1 - 0.12, y1 + 0.16, 0, 0.14, pal);
    f.box('stone', -0.3, f.len + 0.3, top - 0.35, top, 0, 0.42, pal), f.box('stone', -0.16, f.len + 0.16, top - 0.62, top - 0.35, 0, 0.22, pal);
    f.box('stone', 0, f.len, lo, Math.min(o.y + 0.3, at(f, T, 0) + 0.8), 0, 0.1, L(shade(col, 0.78), jx, jy));
    k.detail(() => { // downpipes, a lamp here and there
      for (const u of f.len > 14 ? [0.45, f.len / 2 + o.bay / 2 - 0.0, f.len - 0.45] : [0.45]) { const b = at(f, T, u); f.box('metal', u - 0.06, u + 0.06, b, top - 0.6, 0.02, 0.14, L(rgb(96, 92, 86))), f.box('metal', u - 0.13, u + 0.13, top - 0.95, top - 0.6, 0.02, 0.22, L(rgb(96, 92, 86))); }
      for (let i = 1; i < nb; i += 3) { const u = m + i * o.bay, y = Math.max(o.y, at(f, T, u)) + 2.9; f.box('metal', u - 0.07, u + 0.07, y, y + 0.34, 0.14, 0.3, L(DARK)), f.box('lamp', u - 0.05, u + 0.05, y - 0.02, y, 0.17, 0.27, L(rgb(255, 232, 196)), true), f.wash(u - 1.1, u + 1.1, y, y - 2.6, 0.16, rgb(120, 104, 76)); }
    });
  });
  if (R) {
    const e = o.lean ?? 1.5, out = ring, inn = inset(out, e), dk = L(SLATE, 0.55, 0);
    for (let i = 0; i < out.length; i++) { const a = out[i], b = out[(i + 1) % out.length], c = inn[(i + 1) % out.length], d = inn[i]; k.quad('metal', [a[0], top, a[1]], [b[0], top, b[1]], [c[0], top + R, c[1]], [d[0], top + R, d[1]], dk); }
    k.ring('metal', inn, top + R, top + R + 0.22, L(shade(SLATE, 1.25))), k.cap('conc', inn, top + R + 0.2, L(rgb(108, 116, 104), 1.2, 1.2));
    if (o.dormer) F.forEach((f, q) => {
      if (o.skip?.includes(q)) return;
      const nb = Math.floor((f.len - 0.8) / o.bay), m = (f.len - nb * o.bay) / 2;
      for (let i = o.dormer! > 1 ? 1 : 0; i < nb; i += o.dormer!) {
        const u = m + (i + 0.5) * o.bay, w = 0.85, y = top + 0.35, h = R * 0.52;
        f.box('stone', u - w, u + w, y, y + h, -e, 0.12, L(shade(col, 1.02)));
        f.plate('stone', Array.from({ length: 9 }, (_, n) => [u - w * Math.cos((n * Math.PI) / 8), y + h + 0.62 * Math.sin((n * Math.PI) / 8)] as V2), -e, 0.12, L(shade(col, 1.02)), L(SLATE));
        f.glass(u - w * 0.62, u + w * 0.62, y + 0.2, y + h - 0.02, 0.14, { nu: 2, nv: 1, col: g, line: 0.04, use: 0 }), k.detail(() => f.plate('glass', Array.from({ length: 9 }, (_, n) => [u - w * 0.62 * Math.cos((n * Math.PI) / 8), y + h + 0.42 * Math.sin((n * Math.PI) / 8)] as V2), 0.13, 0.14, { col: g, aux: [0, 0, -1] }));
      }
    });
  } else { k.cap('conc', inset(ring, 0.3), top - 0.3, L(rgb(118, 120, 114), 1.2, 1.2)); F.forEach((f) => f.box('stone', 0, f.len, top, top + 0.7, -0.3, 0.02, pal)); }
  return F;
}
/** Gear on a flat roof: boxes, fans, a mast. */
export function gear(k: Kit, p: [number, number, number, number][], y: number, yaw: number) {
  p.forEach(([x, z, w, d], i) => { k.box('metal', x, y, z, w / 2, 1.5 + (i % 3) * 0.6, d / 2, yaw, L(rgb(172, 175, 172), 0.9, 0)); k.detail(() => { k.tube('metal', x, z, Math.min(w, d) * 0.3, y + 1.5 + (i % 3) * 0.6, y + 1.9 + (i % 3) * 0.6, L(DARK), 12), k.box('metal', x + w * 0.5 + 0.5, y, z, 0.12, 0.7, d / 2, yaw, L(STEEL)); }); });
}
/** A stone step-and-ball balustrade up a slope: posts with balls, a sloping rail on stubs. */
export function balustrade(k: Kit, T: Land, a: V2, b: V2, n: number, h = 0.95) {
  const c = L(rgb(170, 167, 158), 0, 0), P = (i: number): V2 => [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n];
  for (let i = 0; i <= n; i++) {
    const p = P(i), y = T(...p); k.box('stone', p[0], y - 0.3, p[1], 0.2, h + 0.5, 0.2, 0, c), k.box('stone', p[0], y + h + 0.2, p[1], 0.27, 0.1, 0.27, 0, c);
    k.detail(() => { for (let j = 0; j < 4; j++) { const w = (j - 1.5) * 0.5, r = 0.22 * Math.cos(w); k.tube('stone', p[0], p[1], r, y + h + 0.52 + 0.22 * Math.sin(w - 0.25), y + h + 0.52 + 0.22 * Math.sin(w + 0.25), c, 10); } });
    if (i === n) break;
    const q = P(i + 1), z = T(...q); k.bar('stone', [p[0], y + h - 0.05, p[1]], [q[0], z + h - 0.05, q[1]], 0.24, 0.16, c), k.bar('stone', [p[0], y + 0.14, p[1]], [q[0], z + 0.14, q[1]], 0.26, 0.2, c);
    k.detail(() => { for (let j = 1; j < 5; j++) { const t = j / 5, x = p[0] + (q[0] - p[0]) * t, w = p[1] + (q[1] - p[1]) * t, e = y + (z - y) * t; k.tube('stone', x, w, 0.075, e + 0.2, e + h - 0.1, c, 8); } });
  }
}
/** The campus's lamp: a green-grey post that bends over on both sides, two bells of glass, a blue cloth. */
export function lamp(k: Kit, T: Land, x: number, z: number, cloth = true) {
  const y = T(x, z), c = L(rgb(112, 122, 118));
  k.tube('metal', x, z, 0.07, y, y + 4, c, 8), k.tube('metal', x, z, 0.15, y, y + 0.55, c, 10);
  k.detail(() => {
    for (const s of [-1, 1]) { let o: V3 = [x, y + 4, z]; for (let i = 1; i <= 6; i++) { const w = (i / 6) * 2.7, q: V3 = [x + s * 0.42 * (1 - Math.cos(w)), y + 4 + 0.5 * Math.sin(w), z]; k.bar('metal', o, q, 0.045, 0.045, c), (o = q); } k.tube('metal', o[0], z, 0.2, o[1] - 0.06, o[1], c, 10), k.tube('lamp', o[0], z, 0.15, o[1] - 0.34, o[1] - 0.06, { col: rgb(255, 240, 214) }, 10); }
    if (cloth) for (const s of [-1, 1]) { const a: V2 = [x + 0.1, z + s * 0.012], b: V2 = [x + 0.72, z + s * 0.012], f = s > 0 ? new Face(k, a, b) : new Face(k, b, a); f.pic('sd_cloth', 0, 0.62, y + 1.9, y + 3.5, 0, 0.08, 0.1); }
  });
}
/** Trees over the slope. */
export const grow = (k: Kit, T: Land, p: [number, number, number][], seed: number, r = 0.3) => p.forEach(([x, z, h], i) => tree(k, x, T(x, z) - 0.05, z, h, seed + i, h * r));
