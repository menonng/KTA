// What both lower floors of the department store are made of: floors with their wells, outer walls, the open ceilings with ducts, pipes
// and trays, pillars, moving stairs, lifts, signs, meshes, tables, planters. Numbers: storebase.ts; pictures: storeprints.ts.
import { disc } from '../../indoors';
import { Face, rgb, rng, shade, type Kit, type Look, type RGB, type V2, type V3 } from '../../kit';
import { escalator } from '../seoulstn/station';
import { DEEP, EDGE, PILLARS, SHAFTS, SLAB, WELLS, YB, type Front } from './storebase';
import { BANKS, FL, ov, pieces } from './storefloors';
import { P3, ring } from './storein';
import { fbox, q3, qd } from './storeparts';
import { toward, type Bay } from './storeshops';
import { atOf, bx, card, clad, L2, loft, onF, onP, pb, pick, stick, upright, type At, type R } from './storethings';
import type { P2 } from './storeplan';

export const ONE: RGB = [1, 1, 1], LAMP = rgb(255, 240, 214), COLD = rgb(236, 244, 250), INK = rgb(34, 34, 37), OAK = rgb(188, 150, 104), STEEL = rgb(160, 164, 168), BONE = rgb(200, 195, 186);
/** A part of a floor: o0, o1, v0, v1. */
export type Part = readonly [number, number, number, number];
export const inPart = (z: Part, o: number, v: number) => o >= z[0] && o < z[1] && v >= z[2] && v < z[3];
const rect = (o0: number, o1: number, v0: number, v1: number): V2[] => [[o0, v0], [o1, v0], [o1, v1], [o0, v1]];
/** For floors: a normal that leans a little, so that the gloss a room's floor gets towards its far end (mats.ts indoors) does not bleach dark stones. */
const LEAN: V3 = [0, 0.39, 0.92];
const lay = (k: Kit, m: 'inn' | 'pic', a: V3, b: V3, c: V3, d: V3, l: Look, uv: [V2, V2, V2, V2]) => { const N: [V3, V3, V3] = [LEAN, LEAN, LEAN]; k.tri(m, a, b, c, l, [uv[0], uv[1], uv[2]], N), k.tri(m, a, c, d, l, [uv[0], uv[2], uv[3]], N); };
const dull = (c: RGB): RGB => { const m = (c[0] + c[1] + c[2]) / 3; return [m + (c[0] - m) * 0.72, m + (c[1] - m) * 0.72, m + (c[2] - m) * 0.72]; };
/** Flat, four corners in the plan. */
export const flatQ = (k: Kit, o0: number, o1: number, v0: number, v1: number, y: number, l: Look) => lay(k, 'inn', P3(o0, y, v0), P3(o0, y, v1), P3(o1, y, v1), P3(o1, y, v0), l, [[0, 0], [0, 0], [0, 0], [0, 0]]);
/** One picture of the page laid edge to edge on the floor (or under a ceiling), `m` metres a piece. */
export function carpet(k: Kit, o0: number, o1: number, v0: number, v1: number, y: number, id: string, m: number, c: RGB, g = 0.22) {
  for (let v = v0; v < v1 - 1e-3; v += m) for (let o = o0; o < o1 - 1e-3; o += m) { const a = Math.min(o1, o + m), b = Math.min(v1, v + m), h = Math.abs(Math.sin(o * 12.9 + v * 78.2) * 43758.5) % 1; const s = k.page.at(id), U = s.u0 + ((s.u1 - s.u0) * (a - o)) / m, V = s.v0 + ((s.v1 - s.v0) * (b - v)) / m; lay(k, 'pic', P3(o, y, v), P3(o, y, b), P3(a, y, b), P3(a, y, v), { col: dull(shade(c, 0.95 + 0.1 * h)), aux: [g, 4, 1] }, [[s.u0, s.v0], [s.u0, V], [U, V], [U, s.v0]]); }
}
/** The base of a part of a floor: its stone with the wells left open, the slab over it, the outer walls it touches. */
export function shellOf(k: Kit, i: 0 | 1, z: Part, floor: RGB, big: number, slab: RGB, wall: (v: number, o: number) => RGB) {
  const y = YB[i], e = EDGE[i], a = Math.max(z[0], e[0]), b = Math.min(z[1], e[1]), c = Math.max(z[2], e[2]), d = Math.min(z[3], e[3]), W = (l: Part[]) => l.map((w): P2[] => rect(Math.max(a, w[0]), Math.min(b, w[1]), Math.max(c, w[2]), Math.min(d, w[3])) as P2[]).filter((r) => r[1][0] > r[0][0] && r[2][1] > r[0][1]);
  for (const p of pieces(rect(a, b, c, d) as P2[], W(WELLS[i + 1] ?? []))) { const u = (q: P2): V2 => [1000 + (q[0] + 90) / big, (q[1] + 60) / big], q = p.map(([o, v]) => P3(o, y, v)) as [V3, V3, V3, V3]; lay(k, 'inn', q[0], q[3], q[2], q[1], { col: dull(floor), aux: [0.12, 5, 1] }, [u(p[0]), u(p[3]), u(p[2]), u(p[1])]); }
  for (const p of pieces(rect(a, b, c, d) as P2[], W(WELLS[i]))) k.cap('inn', ring(p), SLAB[i], L2(slab, 0.1), true);
  const put = (p: V2, q: V2, to: V2) => { const f = toward(k, p, q, to), c0 = wall(p[1], p[0]); k.quad('inn', f.at(0, y, 0), f.at(f.len, y, 0), f.at(f.len, SLAB[i], 0), f.at(0, SLAB[i], 0), L2(c0, 0.2), [[2001, 0], [2001 + f.len, 0], [2001 + f.len, 5], [2001, 5]]); };
  if (z[0] <= e[0]) put([e[0], c], [e[0], d], [0, (c + d) / 2]); if (z[1] >= e[1]) put([e[1], c], [e[1], d], [0, (c + d) / 2]); if (z[2] <= e[2]) put([a, e[2]], [b, e[2]], [(a + b) / 2, 50]); if (z[3] >= e[3]) put([a, e[3]], [b, e[3]], [(a + b) / 2, 50]);
}
/** An open ceiling: beams of the slab, ducts of foil, pipes, trays, blowers, sprinklers and rows of light; `skip`: a part with a ceiling of its own. */
export function works(k: Kit, i: 0 | 1, z: Part, r: R, o: { c: RGB; duct: RGB; light?: 'tube' | 'cell' | 'led' | 'spot' | 'none'; skip?: (o: number, v: number) => boolean }) {
  const T = SLAB[i], e = EDGE[i], a = Math.max(z[0], e[0]), b = Math.min(z[1], e[1]), c = Math.max(z[2], e[2]), d = Math.min(z[3], e[3]), well = (x: number, v: number) => WELLS[i].some((w) => x > w[0] - 0.6 && x < w[1] + 0.6 && v > w[2] - 0.6 && v < w[3] + 0.6), no = (x: number, v: number) => well(x, v) || !!o.skip?.(x, v), C = L2(o.c, 0.1), D = L2(shade(o.c, 0.8), 0.08);
  // (something that runs along v at x, in pieces where nothing is in its way)
  const along = (x: number, f: (v0: number, v1: number) => void) => { let s: number | null = null; for (let v = c; v <= d + 0.01; v += 1) { const ok = !no(x, v) && v < d - 0.4; if (ok && s === null) s = v; if (!ok && s !== null) { if (v - s > 2) f(s, v - 0.5); s = null; } } };
  for (let x = Math.ceil(a / 8) * 8 + 3; x < b; x += 8) along(x, (v0, v1) => { const at = onP(x, T, 0); qd(k, at(-0.3, -0.6, v0), at(0.3, -0.6, v0), at(0.3, -0.6, v1), at(-0.3, -0.6, v1), D); for (const s of [-0.3, 0.3]) qd(k, at(s, -0.6, v0), at(s, -0.6, v1), at(s, 0, v1), at(s, 0, v0), C); });
  for (let x = Math.ceil(a / 7.3) * 7.3 + 1.2; x < b - 0.8; x += 7.3) along(x, (v0, v1) => { // (a duct: its foil in pieces of two metres, hangers, a round mouth now and then)
    const w = 0.42 + 0.3 * r(), h = 0.34 + 0.2 * r(), at = onP(x, T - 0.75 - h, 0); for (let v = v0; v < v1; v += 2.4) { const u = Math.min(v1, v + 2.4), s = (u - v) / 2.4; card(k, 'b_duct', at(-w, 0, v), at(-w, 0, u), at(w, 0, u), at(w, 0, v), o.duct, 0.14, [0, 0, s, 1]); for (const q of [-w, w]) card(k, 'b_duct', at(q, 0, v), at(q, 0, u), at(q, h * 2, u), at(q, h * 2, v), shade(o.duct, 0.86), 0.12, [0, 0, s, 0.6]); }
    for (let v = v0 + 1.6; v < v1; v += 4.8) { for (const q of [-w - 0.03, w + 0.03]) stick(k, at(q, -0.02, v), at(q, h * 2 + 0.6, v), 0.03, D); stick(k, at(-w - 0.05, -0.02, v), at(w + 0.05, -0.02, v), 0.05, D); if (r() < 0.55) loft(k, (p, q, s) => at(p, q - 0.34, s + v + 1.4), [[0.34, 0, 0, 0.2, 0.2], [0.1, 0, 0, 0.2, 0.2], [0, 0, 0, 0.36, 0.36]], 9, shade(o.duct, 0.94), { g: 0.14 }); }
  });
  for (let x = Math.ceil(a / 5.1) * 5.1 + 2.1; x < b; x += 5.1) along(x, (v0, v1) => { const n = 1 + Math.floor(r() * 3), y = T - 0.95 - 0.3 * r(); for (let j = 0; j < n; j++) stick(k, P3(x + j * 0.16, y, v0), P3(x + j * 0.16, y, v1), 0.07, L2(j ? shade(o.c, 1.04) : rgb(150, 74, 58), 0.1)); });
  for (let v = Math.ceil(c / 6) * 6; v < d; v += 6) for (let x = a + 2; x < b; x += 4.2) { if (no(x, v)) continue; stick(k, P3(x, T, v), P3(x, T - 1.5, v), 0.022, C); const q = P3(x, T - 1.52, v); loft(k, atOf(q, 0), [[0, 0, 0, 0.05, 0.05], [0.05, 0, 0, 0.02, 0.02]], 5, rgb(176, 178, 180)); }
  const H = T - 1.75;
  if (o.light === 'tube' || o.light === 'led') for (let x = Math.ceil(a / 4.6) * 4.6 + 0.8; x < b; x += 4.6) along(x, (v0, v1) => { if (o.light === 'tube') { const at = onP(x, H, 0); qd(k, at(-0.05, 0, v0), at(0.05, 0, v0), at(0.05, 0, v1), at(-0.05, 0, v1), L2(COLD, 2.6)), qd(k, at(-0.06, 0.08, v0), at(0.06, 0.08, v0), at(0.06, 0.08, v1), at(-0.06, 0.08, v1), D); for (let v = v0; v < v1; v += 6) stick(k, at(0, 0.08, v), at(0, T - H, v), 0.02, D); } else for (let v = v0 + 1; v < v1 - 1; v += 4.4) { const at = onP(x, H, v); bx(k, at, -0.28, 0.28, 0, 0.07, -0.62, 0.62, rgb(150, 152, 154), 0.1); for (let p = 0; p < 3; p++) for (let q = 0; q < 6; q++) { const X = -0.18 + p * 0.18, Z = -0.5 + q * 0.2; qd(k, at(X - 0.05, -0.004, Z - 0.06), at(X + 0.05, -0.004, Z - 0.06), at(X + 0.05, -0.004, Z + 0.06), at(X - 0.05, -0.004, Z + 0.06), L2(COLD, 3)); } for (const q of [-0.5, 0.5]) stick(k, at(0, 0.06, q), at(0, T - H, q), 0.02, D); } });
  if (o.light === 'spot') for (let x = Math.ceil(a / 3.4) * 3.4; x < b; x += 3.4) along(x, (v0, v1) => { const at = onP(x, H, 0), B = L2(rgb(40, 41, 44), 0.1); stick(k, at(0, 0, v0), at(0, 0, v1), 0.05, B); for (let v = v0 + 0.8; v < v1; v += 2.3) { const s = v % 4.6 < 2.3 ? 1 : -1; stick(k, at(0, 0, v), at(s * 0.1, -0.24, v), 0.1, B), qd(k, at(s * 0.1 - 0.06, -0.25, v - 0.06), at(s * 0.1 + 0.06, -0.25, v - 0.06), at(s * 0.1 + 0.06, -0.25, v + 0.06), at(s * 0.1 - 0.06, -0.25, v + 0.06), L2(LAMP, 3.4)); } for (let v = v0; v < v1; v += 7) stick(k, at(0, 0, v), at(0, T - H, v), 0.02, D); });
}
/** A band of white cells with light behind, hung under the ducts (o across, from v0 to v1, or the other way). */
export function cells(k: Kit, o0: number, o1: number, v0: number, v1: number, y: number) { carpet(k, o0, o1, v0, v1, y, 'b_cell', 1.5, rgb(222, 224, 222), 0.72); for (const o of [o0, o1]) { const f = toward(k, [o, v0], [o, v1], [o + (o === o0 ? -3 : 3), v0]); f.rect('inn', 0, f.len, y - 0.05, y + 0.16, 0, L2(rgb(168, 172, 174), 0.2)); } for (let v = v0 + 1; v < v1; v += 5) for (const o of [o0 + 0.1, o1 - 0.1]) stick(k, P3(o, y, v), P3(o, y + 1.4, v), 0.02, L2(STEEL)); }
/** A pillar: stone with a dark groove on each side, a plain one of concrete, black gloss. */
export function pillar(k: Kit, i: 0 | 1, o: number, v: number, id = 'b_granite', c: RGB = rgb(190, 184, 174), groove = true) { const at = onP(o, YB[i], v), h = SLAB[i] - YB[i]; pb(k, at, -0.45, 0.45, 0, h, -0.45, 0.45, id, 1.1, c, 0.18); if (groove) for (const [a, b, e, d] of [[-0.03, 0.03, -0.455, 0.455], [-0.455, 0.455, -0.03, 0.03]]) bx(k, at, a, b, 0, h, e, d, rgb(36, 34, 34), 0.08); bx(k, at, -0.47, 0.47, 0, 0.12, -0.47, 0.47, rgb(70, 68, 66), 0.1); }
export function pillars(k: Kit, i: 0 | 1, z: Part, f: (o: number, v: number) => Parameters<typeof pillar>[4] | [string, RGB, boolean] | null = () => null) { for (const [o, v] of PILLARS[i]) if (inPart(z, o, v)) { const q = f(o, v) as [string, RGB, boolean] | null; if (q) pillar(k, i, o, v, ...q); else pillar(k, i, o, v); } }
/** The moving stairs of a floor up to the next, their skirts, the walls of the well over them, its rails below. */
export function stairs(k: Kit, i: 0 | 1, skirt: (u: number) => Look, glass: (r: V2[], y: number) => void) {
  const y = YB[i], up = i ? YB[0] : FL[0];
  for (const b of BANKS) if (b.down > i) {
    for (const v of b.lanes) {
      const a = P3(-8, y, v), c = P3(8, up, v); escalator(k, a, c, 1.05);
      const at = onP(-8, 0, v), L: V2[] = [[0, y], [1.2, y], [14.6, up], [16, up]];
      for (let j = 0; j < 3; j++) { const [u, h] = L[j], [w, g] = L[j + 1], n = j === 1 ? 6 : 1; for (let q = 0; q < n; q++) { const u0 = u + ((w - u) * q) / n, u1 = u + ((w - u) * (q + 1)) / n, h0 = h + ((g - h) * q) / n, h1 = h + ((g - h) * (q + 1)) / n, s = skirt(u0); for (const e of [-0.72, 0.72]) q3(k, 'inn', at(u0, Math.max(y, h0 - 1.15), e), at(u1, Math.max(y, h1 - 1.15), e), at(u1, h1 + 0.14, e), at(u0, h0 + 0.14, e), [0, 0, 1], s); if (j) q3(k, 'inn', at(u0, Math.max(y, h0 - 1.15), -0.72), at(u0, Math.max(y, h0 - 1.15), 0.72), at(u1, Math.max(y, h1 - 1.15), 0.72), at(u1, Math.max(y, h1 - 1.15), -0.72), [0, -1, 0], s); } }
    }
    // the well: white walls down from the floor over it, a line of light along both
    const low = SLAB[i] - 1.5, W = L2(rgb(206, 203, 198), 0.3); for (const v of [b.v0, b.v1]) for (const s of [-1, 1]) { const f = toward(k, [-8, v], [8, v], [0, v + s]); f.rect('inn', 0, 16, low, up - 0.05, 0.02, W), f.rect('inn', 0, 16, low, low + 0.06, 0.03, L2(LAMP, 1.5)); }
    for (const o of [-8, 8]) for (const s of [-1, 1]) { const f = toward(k, [o, b.v0], [o, b.v1], [o + s, b.v0]); f.rect('inn', 0, f.len, low, up - 0.05, 0.02, W); }
    glass([[-8, b.v0], [8, b.v0]], up), glass([[-8, b.v1], [8, b.v1]], up);
    if (b.lanes.length > 2) for (const o of [-7.9, 7.9]) { const at = onP(o, up, 51.6); k.quad('pane', at(0, 0.05, -0.44), at(0, 0.05, 0.44), at(0, 1, 0.44), at(0, 1, -0.44), { col: ONE, aux: [0.1, 0.8, 0] }); for (const e of [-0.44, 0.44]) stick(k, at(0, 0, e), at(0, 1.04, e), 0.04, L2(STEEL, 0.3)); stick(k, at(0, 1.03, -0.46), at(0, 1.03, 0.46), 0.05, L2(STEEL, 0.3)); }
  }
}
/** The cores (stairs, goods' lifts) and the lifts for visitors. */
export function cores(k: Kit, i: 0 | 1, z: Part, face: (f: Face) => void, shaft: RGB) {
  const y = YB[i], T = SLAB[i];
  for (const [o, a, b] of DEEP) for (const [p, q, to] of [[[-o, a], [-o, b], [-20, a]], [[o, a], [o, b], [20, a]], [[-o, a], [o, a], [0, a - 9]], [[-o, b], [o, b], [0, b + 9]]] as [V2, V2, V2][]) if (inPart(z, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2)) face(toward(k, p, q, to));
  for (const [o0, o1, a, b, dir] of SHAFTS[i]) if (inPart(z, (o0 + o1) / 2, (a + b) / 2)) {
    const r = [[o0, a], [o1, a], [o1, b], [o0, b]] as V2[], m: V2 = [(o0 + o1) / 2, (a + b) / 2]; for (let j = 0; j < 4; j++) { const p = r[j], q = r[(j + 1) % 4], c: V2 = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], f = toward(k, p, q, [c[0] * 2 - m[0], c[1] * 2 - m[1]]); clad(f, 0, f.len, y, T, 0, 'b_granite', 1.3, 1.3, shaft, 0.22); }
    const o = dir < 0 ? o0 : o1, f = toward(k, [o, a], [o, b], [o + dir * 5, a]), w = f.len; for (const u of [w * 0.28, w * 0.72]) { fbox(f, u - 0.66, u + 0.66, y, y + 2.5, 0, 0.06, L2(rgb(92, 94, 96), 0.1)), clad(f, u - 0.55, u - 0.01, y + 0.02, y + 2.32, 0.07, 'b_ribs', 1, 2.4, rgb(190, 194, 196), 0.24), clad(f, u + 0.01, u + 0.55, y + 0.02, y + 2.32, 0.07, 'b_ribs', 1, 2.4, rgb(182, 186, 188), 0.24), fbox(f, u - 0.2, u + 0.2, y + 2.6, y + 2.76, 0, 0.05, L2(rgb(255, 170, 90), 0.9)); }
    sign(f, 'b_lift', w / 2, y + 3, 0.24, 0.05, 0.5), f.pic('st_hang', w / 2 - 0.6, w / 2 + 0.6, y + 3.35, y + 3.6, 0.04, 0.5, 2);
  }
}
/** A name of the page on a face, its middle at u, its foot at h, so high. */
export function sign(f: Face, id: string, u: number, y: number, h: number, d = 0.06, g = 1.1) { const q = f.k.page.at(id).w * h * 0.5; f.pic(id, u - q, u + q, y, y + h, d, g, 2); }
/** The same in a frame that stands free (or hangs), to be read from both sides if `back`. */
export function signAt(k: Kit, at: At, id: string, y: number, h: number, b = 0, g = 1.1, back = false) { const q = k.page.at(id).w * h * 0.5; card(k, id, at(-q, y, b), at(q, y, b), at(q, y + h, b), at(-q, y + h, b), ONE, g); if (back) card(k, id, at(q, y, b - 0.02), at(-q, y, b - 0.02), at(-q, y + h, b - 0.02), at(q, y + h, b - 0.02), ONE, g); }
/** A shop of storebase.ts as a bay (storeshops.ts): its front, its depth, its ceiling. */
export function bayOf(k: Kit, f: Front, i: 0 | 1, n: number, shop: Bay['shop'], top: number): Bay { const [ax, pos, dir, a, b, deep] = f, P = (q: number): V2 => (ax ? [q, pos] : [pos, q]), m = (a + b) / 2, face = toward(k, P(a), P(b), ax ? [m, pos + dir * 5] : [pos + dir * 5, m]); return { f: face, w: face.len, deep: deep - 0.1, y: YB[i], top, shop, n, floor: i ? 2 : 3 }; }
/** A wire mesh stood up or hung, seen from both sides. */
export const mesh = (k: Kit, P: (u: number, y: number) => V3, w: number, h: number, c: RGB, id = 'b_mesh', m = 1.4) => { for (let y = 0; y < h - 0.01; y += m) for (let u = 0; u < w - 0.01; u += m) { const a = Math.min(w, u + m), b = Math.min(h, y + m); card(k, id, P(u, y), P(a, y), P(a, b), P(u, b), c, 0.2, [0, 0, (a - u) / m, (b - y) / m]); } };
/** A round table on one foot. */
export function roundTable(k: Kit, at: At, q: number, c: RGB, leg: RGB = INK, h = 0.74) { loft(k, at, [[h - 0.03, 0, 0, q, q], [h, 0, 0, q, q]], 12, c, { top: true, g: 0.26 }), stick(k, at(0, 0, 0), at(0, h - 0.03, 0), 0.07, L2(leg, 0.1)), loft(k, at, [[0, 0, 0, 0.24, 0.24], [0.03, 0, 0, 0.2, 0.2]], 8, leg, { top: true }); }
/** A chair of cane with its curved back; a stool. */
export function cane(k: Kit, at: At, c: RGB = ONE) { const s = L2(rgb(190, 184, 140), 0.22), L = L2(rgb(170, 132, 62), 0.16); qd(k, at(-0.22, 0.45, 0.22), at(0.22, 0.45, 0.22), at(0.2, 0.45, -0.2), at(-0.2, 0.45, -0.2), s), qd(k, at(-0.22, 0.4, 0.22), at(0.22, 0.4, 0.22), at(0.22, 0.45, 0.22), at(-0.22, 0.45, 0.22), L); card(k, 'b_cane', at(-0.23, 0.45, -0.2), at(0.23, 0.45, -0.2), at(0.21, 0.9, -0.3), at(-0.21, 0.9, -0.3), c, 0.24); for (const [a, b] of [[-0.19, 0.19], [0.19, 0.19], [-0.19, -0.19], [0.19, -0.19]]) qd(k, at(a * 1.12 - 0.02, 0, b * 1.12), at(a * 1.12 + 0.02, 0, b * 1.12), at(a + 0.02, 0.45, b), at(a - 0.02, 0.45, b), L); }
export function stool(k: Kit, at: At, c: RGB, leg: RGB = INK, h = 0.46, q = 0.17) { loft(k, at, [[h - 0.05, 0, 0, q, q], [h, 0, 0, q * 0.94, q * 0.94]], 9, c, { top: true }); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) stick(k, at(a * q * 0.95, 0, b * q * 0.95), at(a * q * 0.6, h - 0.05, b * q * 0.6), 0.024, L2(leg, 0.12)); }
/** A bench of boards. */
export function bench(k: Kit, at: At, w: number, c: RGB, id = 'tx_oak', h = 0.44) { pb(k, at, -w / 2, w / 2, h - 0.07, h, -0.19, 0.19, id, 1, c); for (const e of [-1, 1]) bx(k, at, e * (w / 2 - 0.18) - 0.05, e * (w / 2 - 0.18) + 0.05, 0, h - 0.07, -0.15, 0.15, shade(c, 0.7)); }
/** Grass in rows, rods of light among it. */
export function reeds(k: Kit, o0: number, o1: number, v0: number, v1: number, y: number, r: R, h = 1) { const n = Math.round((o1 - o0) * (v1 - v0) * 2.2); for (let i = 0; i < n; i++) { const o = o0 + (o1 - o0) * r(), v = v0 + (v1 - v0) * r(), q = h * (0.8 + 0.5 * r()); upright(k, onP(o, y, v, r() * 3.1), 'b_reed', q * 1.25, 0, q, 0, pick(r, [ONE, rgb(214, 222, 196), rgb(226, 226, 206)]), 0.3); if (i % 5 === 0) { const a = onP(o, y, v, r() * 3), t = 0.1 * (r() - 0.5); stick(k, a(0, 0, 0), a(t, q * 0.9, 0), 0.05, L2(rgb(226, 240, 236), 1.5)); } } }
/** Leaves that hang from a mesh under the ceiling, bulbs among them. */
export function hanging(k: Kit, o0: number, o1: number, v0: number, v1: number, y: number, r: R, n: number, bulbs = 8) { const D = L2(rgb(38, 42, 40), 0.1); for (let o = o0; o <= o1 + 0.01; o += (o1 - o0) / Math.max(2, Math.round((o1 - o0) / 1.1))) stick(k, P3(o, y, v0), P3(o, y, v1), 0.03, D); for (let v = v0; v <= v1 + 0.01; v += (v1 - v0) / Math.max(2, Math.round((v1 - v0) / 1.1))) stick(k, P3(o0, y, v), P3(o1, y, v), 0.03, D); for (let i = 0; i < n; i++) { const a = onP(o0 + (o1 - o0) * r(), y, v0 + (v1 - v0) * r(), r() * 3.1), h = 0.7 + 0.8 * r(), w = 1 + 0.6 * r(); upright(k, a, 'pl_hang', w, -h, 0.12, 0, shade(rgb(214, 226, 200), 0.8 + 0.3 * r()), 0.3); } for (let i = 0; i < bulbs; i++) { const p = P3(o0 + (o1 - o0) * r(), y - 0.35 - 0.5 * r(), v0 + (v1 - v0) * r()); stick(k, p, [p[0], y, p[2]], 0.012, D), loft(k, atOf(p, 0), [[-0.12, 0, 0, 0.03, 0.03], [-0.06, 0, 0, 0.06, 0.06], [0.02, 0, 0, 0.03, 0.03]], 6, rgb(255, 206, 128), { g: 2.2, top: true }); } }
/** Boxes of shop front round an opening: a board over it, two jambs; the name on it. */
export function frontOf(b: Bay, lintel: number, top: number, c: RGB, name: string, o: { h?: number; g?: number; jamb?: number; id?: string; m?: number; line?: RGB; d?: number } = {}) { const { f, w, y } = b, j = o.jamb ?? 0.3, d = o.d ?? 0.12; fbox(f, 0, w, y + lintel, y + top, -0.3, d, L2(c, 0.2), true); for (const u of [0, w - j]) fbox(f, u, u + j, y, y + lintel, -0.35, d - 0.02, L2(c, 0.18), true); if (o.id) { clad(f, 0, w, y + lintel, y + top, d + 0.006, o.id, o.m ?? 1.2, o.m ?? 1.2, c, 0.22); for (const u of [0, w - j]) clad(f, u, u + j, y, y + lintel, d - 0.014, o.id, o.m ?? 1.2, o.m ?? 1.2, c, 0.2); } if (name) { const h = o.h ?? 0.42; sign(f, name, w / 2, y + lintel + (top - lintel - h) / 2, h, d + 0.03, o.g ?? 1.2); } if (o.line) f.rect('inn', j, w - j, y + lintel - 0.05, y + lintel, d, L2(o.line, 1.8)); }
/** The inside of such a shop: back and sides in a wall of the page, a floor of its own, its ceiling or none. */
export function roomOf(b: Bay, wall: string, m: number, c: RGB, floor: [string, number, RGB] | null, H: number, ceil: RGB | null) { const { f, w, deep: D, y } = b, k = f.k, back = new Face(k, f.xz(0, -D), f.xz(w, -D)), sides = [0, w].map((u) => { const g = new Face(k, f.xz(u, 0), f.xz(u, -D)), q = (g.n[0] * f.t[0] + g.n[1] * f.t[1]) * (u ? -1 : 1) > 0; return q ? g : new Face(k, g.b, g.a); }); clad(back, 0, w, y, y + H, 0.01, wall, m, m, c, 0.22); for (const s of sides) clad(s, 0, D, y, y + H, 0.06, wall, m, m, shade(c, 0.92), 0.2), fbox(s, 0, D, y, y + H, -0.02, 0.05, L2(shade(c, 0.8), 0.14)); if (floor) for (let u = 0; u < w; u += floor[1]) for (let d = 0; d < D; d += floor[1]) { const a = Math.min(w, u + floor[1]), e = Math.min(D, d + floor[1]); const s = k.page.at(floor[0]), U = s.u0 + ((s.u1 - s.u0) * (a - u)) / floor[1], V = s.v0 + ((s.v1 - s.v0) * (e - d)) / floor[1]; lay(k, 'pic', f.at(u, y + 0.014, -d), f.at(a, y + 0.014, -d), f.at(a, y + 0.014, -e), f.at(u, y + 0.014, -e), { col: dull(floor[2]), aux: [0.16, 4, 1] }, [[s.u0, s.v0], [U, s.v0], [U, V], [s.u0, V]]); } if (ceil) qd(k, f.at(0, y + H, 0), f.at(w, y + H, 0), f.at(w, y + H, -D), f.at(0, y + H, -D), L2(ceil, 0.14)); return { back, sides }; }
export { disc, onF, onP, rng };
