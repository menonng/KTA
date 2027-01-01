// The department store's inside, the part one sees from far: six storeys of white balconies round a boat-shaped island, their ceilings,
// the walls of the shops (what stands in them: storegoods.ts), cores, piers, moving stairs, rails. All measures from storefloors.ts, which
// the walker uses too (walk.ts).
import * as THREE from 'three';
import { disc } from '../../indoors';
import { Face, rgb, rng, shade, type Kit, type Look, type RGB, type V2, type V3 } from '../../kit';
import { escalator } from '../seoulstn/station';
import { both, plan, q3, qd } from './storeparts';
import { A0, A5, B6, BANKS, CAFE, CEIL, CORES, E6, F6, FL, GREAT, H6, holes, LIFTS, LOBBY, MID, outline, ov, PIERS, POSTS, S, SIX, T6, VOIDS, WAY, Z0 } from './storefloors';
import { bays, toward } from './storeshops';
import { C0, C1, V1, W1, X0 } from './storeplan';

export const lit = (c: RGB, deep = 0.9, glow = 0.34): Look => ({ col: c, aux: [glow, deep, 1] });
export const WHITE = rgb(216, 214, 209), OAK = rgb(188, 134, 84), STEEL = rgb(150, 154, 156);
/** A point of the plan at height y. */
export const P3 = (o: number, y: number, v: number): V3 => { const q = ov(o, v); return [q[0], y, q[1]]; };
export const ring = (r: V2[]): V2[] => r.map(([o, v]) => ov(o, v));
/** The turn of things that stand square in the plan (Kit.box: first half size along u). */
export const YAW = (() => { const a = ov(0, 0), b = ov(1, 0); return Math.atan2(-(b[1] - a[1]), b[0] - a[0]); })();
/** A floor laid in slabs in the building's own directions (mats.ts: 1000 a floor). */
export function paved(k: Kit, pts: V2[], y: number, l: Look, hs: V2[][] = [], big = 2) {
  const v2 = (r: V2[], cw: boolean) => { const q = r.map(([o, v]) => new THREE.Vector2(o, v)); if (THREE.ShapeUtils.isClockWise(q) !== cw) q.reverse(); return q; }, c = v2(pts, false), h = hs.map((r) => v2(r, true)), all = [...c, ...h.flat()];
  for (const t of THREE.ShapeUtils.triangulateShape(c, h)) {
    const q = t.map((i) => P3(all[i].x, y, all[i].y)) as [V3, V3, V3], uv = t.map((i) => [1000 + (all[i].x + 60) / big, (all[i].y + 60) / big]) as [V2, V2, V2], up = (q[1][2] - q[0][2]) * (q[2][0] - q[0][0]) - (q[1][0] - q[0][0]) * (q[2][2] - q[0][2]) > 0;
    if (up) k.tri('inn', q[0], q[1], q[2], l, uv); else k.tri('inn', q[0], q[2], q[1], l, [uv[0], uv[2], uv[1]]);
  }
}
/** The white band of a storey round an opening: it swells over the hall and runs back to the ceiling below. `r` in map points, `mid` a point of the opening. */
export function band(k: Kit, r: V2[], y: number, low: number, mid: (i: number) => V2, closed = true, l = lit(WHITE, 0.7, 0.46)) {
  for (let i = 0; i + (closed ? 0 : 1) < r.length; i++) {
    const a = r[i], b = r[(i + 1) % r.length], m = mid(i);
    let f = new Face(k, a, b);
    if ((m[0] - a[0]) * f.n[0] + (m[1] - a[1]) * f.n[1] < 0) f = new Face(k, b, a);
    const h = y - low, n = (e: number): V3 => [f.n[0], e, f.n[1]], Q = (y0: number, d0: number, y1: number, d1: number, e: number, q = l) => q3(k, 'inn', f.at(-0.02, y0, d0), f.at(f.len + 0.02, y0, d0), f.at(f.len + 0.02, y1, d1), f.at(-0.02, y1, d1), n(e), q);
    Q(y + 0.14, 0.16, y + 0.14, -0.14, 8), Q(y - 0.3, 0.3, y + 0.14, 0.16, 0.3), Q(y - h * 0.68, 0.36, y - 0.3, 0.3, 0), Q(low, 0.02, y - h * 0.68, 0.36, -0.8, lit(WHITE, 1.1, 0.4));
  }
}
/** Glass on the band and a rail on it: of oak on the floors below, of dark steel with posts round the garden. */
export function rail(k: Kit, r: V2[], y: number, closed = true, steel = false) {
  const c = steel ? lit(rgb(62, 74, 80), 1, 0.06) : lit(OAK, 0.8, 0.12);
  for (let i = 0; i + (closed ? 0 : 1) < r.length; i++) {
    const a = r[i], b = r[(i + 1) % r.length], A = (h: number): V3 => [a[0], y + h, a[1]], B = (h: number): V3 => [b[0], y + h, b[1]], l = Math.hypot(a[0] - b[0], a[1] - b[1]);
    both(k, 'pane', A(0.12), B(0.12), B(1.06), A(1.06), { col: [1, 1, 1], aux: [0.07, 0.22, 0] }); { const n = [(b[1] - a[1]) / l, (a[0] - b[0]) / l], e = (q: V2, h: number, t: number): V3 => [q[0] + n[0] * t, y + h, q[1] + n[1] * t]; qd(k, e(a, 1.13, -0.04), e(b, 1.13, -0.04), e(b, 1.13, 0.04), e(a, 1.13, 0.04), c), qd(k, e(a, 1.06, 0.04), e(b, 1.06, 0.04), e(b, 1.13, 0.04), e(a, 1.13, 0.04), c), qd(k, e(a, 1.06, -0.04), e(b, 1.06, -0.04), e(b, 1.13, -0.04), e(a, 1.13, -0.04), c); }
    if (steel && l > 0.8) k.bar('inn', A(0.1), A(1.1), 0.05, 0.05, c);
  }
}
/** A bank lane with its white skirt below (one sees them from the halls). */
function lane(k: Kit, a: V3, b: V3) {
  escalator(k, a, b, 1.05);
  const d = [b[0] - a[0], b[2] - a[2]], l = Math.hypot(d[0], d[1]), t = [d[0] / l, d[1] / l], s = [-t[1], t[0]], P = (e: number, u: number, y: number): V3 => [a[0] + t[0] * u + s[0] * e, y, a[2] + t[1] * u + s[1] * e], e = 0.72, line: V2[] = [[0, a[1]], [1.2, a[1]], [l - 1.4, b[1]], [l, b[1]]];
  for (let i = 0; i < 3; i++) { const [u, y] = line[i], [v, z] = line[i + 1]; for (const g of [-1, 1]) q3(k, 'inn', P(g * e, u, y - 1.15), P(g * e, v, z - 1.15), P(g * e, v, z + 0.14), P(g * e, u, y + 0.14), [s[0] * g, 0, s[1] * g], lit(WHITE, 0.9, 0.36)); q3(k, 'inn', P(-e, u, y - 1.15), P(e, u, y - 1.15), P(e, v, z - 1.15), P(-e, v, z - 1.15), [0, -1, 0], lit(WHITE, 1.4, 0.34)); }
  q3(k, 'inn', P(-0.1, 1.4, a[1] - 1.17), P(0.1, 1.4, a[1] - 1.17), P(0.1, l - 1.4, b[1] - 1.17), P(-0.1, l - 1.4, b[1] - 1.17), [0, -1, 0], lit(rgb(255, 244, 222), 2, 1.5));
}
/** Colours of the storeys: floor, ceiling over the mall, ceiling over the shops, walls between them. */
const TONE: [RGB, RGB, RGB, RGB][] = [
  [rgb(208, 198, 184), rgb(216, 207, 192), rgb(206, 198, 184), rgb(196, 182, 160)],
  [rgb(196, 189, 179), rgb(216, 210, 200), rgb(210, 207, 200), rgb(204, 200, 192)],
  [rgb(184, 181, 175), rgb(212, 209, 203), rgb(54, 57, 62), rgb(150, 152, 152)],
  [rgb(196, 184, 166), rgb(212, 208, 200), rgb(70, 70, 70), rgb(192, 180, 160)],
  [rgb(188, 176, 168), rgb(214, 208, 196), rgb(90, 88, 84), rgb(206, 196, 180)],
  [rgb(186, 177, 165), rgb(198, 188, 172), rgb(84, 78, 72), rgb(150, 128, 104)],
];
const WARM = rgb(255, 240, 214);
/** A wall with its skirting and joints (mats.ts: 2000 a wall), from the floor y0 up. */
const panel = (f: Face, u0: number, u1: number, y0: number, y1: number, d: number, l: Look) => f.k.quad('inn', f.at(u0, y0, d), f.at(u1, y0, d), f.at(u1, y1, d), f.at(u0, y1, d), l, [[2001 + u0, 0], [2001 + u1, 0], [2001 + u1, y1 - y0], [2001 + u0, y1 - y0]]);
/** A slim tree of several stems with thin boughs, leaves only at their ends: one sees through it. */
export function slim(k: Kit, p: V3, h: number, seed: number) {
  const r = rng(seed * 31), bark: Look = { col: rgb(118, 104, 90), aux: [0.08, 0.8, 1] };
  for (let s = 0; s < 3; s++) {
    const a = s * 2.1 + r(), e: V3 = [p[0] + Math.cos(a) * 0.35, p[1] + h * (0.5 + 0.12 * r()), p[2] + Math.sin(a) * 0.35], t: V3 = [e[0] + Math.cos(a) * 0.45, p[1] + h * (0.86 + 0.1 * r()), e[2] + Math.sin(a) * 0.45];
    k.bar('inn', [p[0] + Math.cos(a) * 0.08, p[1], p[2] + Math.sin(a) * 0.08], e, 0.075, 0.075, bark), k.bar('inn', e, t, 0.045, 0.045, bark), k.shrub(t[0], t[1] - 0.15, t[2], 0.42, seed * 9 + s);
    for (let j = 0; j < 3; j++) { const w = a + (j - 1) * 1.1 + r() * 0.5, m = 0.3 + 0.6 * (j / 3), b: V3 = [e[0] + (t[0] - e[0]) * m, e[1] + (t[1] - e[1]) * m, e[2] + (t[2] - e[2]) * m], q: V3 = [b[0] + Math.cos(w) * h * 0.17, b[1] + h * 0.1, b[2] + Math.sin(w) * h * 0.17]; k.bar('inn', b, q, 0.03, 0.03, bark); k.detail(() => k.shrub(q[0], q[1] - 0.12, q[2], 0.34 + 0.12 * r(), seed * 9 + 5 + s * 3 + j)); }
  }
}

export function storeInside(k: Kit) {
  const p = plan(k), R = rng(77), mid = (r: V2[]): V2 => r.reduce((q, c) => [q[0] + c[0] / r.length, q[1] + c[1] / r.length] as V2, [0, 0] as V2);
  // ---- floors and ceilings
  for (let i = 0; i < 5; i++) {
    const day = i === 4 ? 0.7 : 1.5;
    paved(k, outline(i, true), FL[i], lit(TONE[i][0], day, i === 4 ? 0.2 : 0.3), holes(i), i === 4 ? 0.55 : 2);
    if (i < 4) {
      // (the ceiling follows the openings of the floor above; over the first strip there is a roof)
      k.cap('inn', ring(outline(i + 1, false)), CEIL[i], lit(TONE[i][1], 2.4, 0.3), true, holes(i + 1).map(ring));
      if (i === 3) k.cap('inn', ring([[-S(A0), A0], [S(A0), A0], [S(A5), A5], [-S(A5), A5]]), CEIL[i], lit(TONE[i][1], 2.4, 0.3), true);
    }
  }
  for (const q of LOBBY) paved(k, q, FL[0], lit(TONE[0][0], 1.5, 0.3)), k.cap('inn', ring(q), CEIL[0], lit(TONE[0][1], 2.4, 0.34), true);
  // (the first floor's marble: long slabs of other veins laid among the pale ones)
  k.detail(() => { const q = rng(19); for (let i = 0; i < 110; i++) { const v = A0 + 2 + q() * 143, o = (q() * 2 - 1) * (S(v) - 1.6), a = 0.7 + q() * 1.1, b = 0.28 + (i % 2) * 0.3; if (CORES.some(([e, c, d]) => Math.abs(o) < e + 1.9 && v > c - 1 && v < d + 1)) continue; paved(k, [[o - a, v - b], [o + a, v - b], [o + a, v + b], [o - a, v + b]], FL[0] + 0.012, lit([rgb(178, 160, 140), rgb(190, 178, 162), rgb(214, 206, 194), rgb(164, 150, 134)][i % 4], 1.5, 0.28), [], 5); } });
  // ---- the bands round the openings, the plain skirts of the stair wells
  for (let i = 1; i < 5; i++) {
    for (const h of VOIDS) { const r = ring(h), c = mid(r); band(k, r, FL[i], CEIL[i - 1], (j) => (h === GREAT ? ov(h[j][0] > 3 ? 11 : h[j][0] < -3 ? -11 : 0, Math.abs(h[j][0]) < 8.1 && h[j][1] > 104 ? 102 : 101) : c)); }
    for (const h of holes(i).slice(VOIDS.length)) { const r = ring(h), c = mid(r); for (let j = 0; j < 4; j++) { const f = new Face(k, r[j], r[(j + 1) % 4]), g = (c[0] - r[j][0]) * f.n[0] + (c[1] - r[j][1]) * f.n[1] > 0 ? f : new Face(k, f.b, f.a); g.rect('inn', 0, g.len, CEIL[i - 1], FL[i], 0, lit(WHITE, 1.5, 0.3)); } }
  }
  k.detail(() => {
    for (let i = 1; i < 5; i++) {
      for (const h of VOIDS) { const r = ring(h); if (h !== GREAT) { rail(k, r, FL[i], true, i === 4); continue; } const cut = h.findIndex((q, j) => q[0] === 8 && h[(j + 1) % h.length][0] === -8); rail(k, [...r.slice(cut + 1), ...r.slice(0, cut + 1)].slice(1, -1), FL[i], false, i === 4), rail(k, [r[cut], r[cut + 1]], FL[i], false, i === 4); }
      for (const b of [BANKS[0], ...(i < 4 ? [BANKS[1]] : [])]) for (const v of [b.v0, b.v1]) rail(k, [ov(-8, v), ov(8, v)], FL[i], false, i === 4);
    }
    // moving stairs
    for (const b of BANKS) for (let f = b.from; f < b.to; f++) for (const v of b.lanes) lane(k, P3(-8, FL[f], v), P3(8, FL[f + 1], v));
    for (const o of CAFE.o) lane(k, P3(o, FL[4], CAFE.v0), P3(o, FL[5], CAFE.v1));
  });
  // ---- the shops' walls, their ceilings, the dark board over each front with the name on it
  for (let i = 0; i < 6; i++) {
    const [, , dark, wall] = TONE[i];
    for (const b of bays(k, i)) {
      const { f, w, deep, y, top } = b, tint = shade(i === 5 ? [wall, rgb(104, 112, 102), rgb(128, 78, 62), rgb(84, 78, 74), rgb(176, 160, 138), rgb(166, 130, 90)][Math.floor(R() * 6)] : [wall, rgb(170, 160, 146), rgb(204, 198, 188), rgb(150, 146, 138), rgb(176, 184, 180), rgb(196, 176, 158)][Math.floor(R() * 6)], 0.9 + 0.2 * R());
      panel(f, -0.2, w + 0.2, y, top, -deep, lit(tint, 3, 0.34));
      for (const u of [0, w]) q3(k, 'inn', f.at(u, y, 0), f.at(u, y, -deep), f.at(u, top, -deep), f.at(u, top, 0), [f.t[0] * (u ? -1 : 1), 0, f.t[1] * (u ? -1 : 1)], lit(shade(tint, 0.94), 3, 0.28));
      const C = top - 0.05; q3(k, 'inn', f.at(-0.3, C, 0), f.at(w + 0.3, C, 0), f.at(w + 0.3, C, -deep), f.at(-0.3, C, -deep), [0, -1, 0], lit(dark, 3, 0.2));
      const lintel = i === 0 ? 4.3 : 3.5, face = i === 0 ? [rgb(40, 38, 38), rgb(196, 184, 164), rgb(58, 50, 44), rgb(206, 202, 194), rgb(30, 34, 40)][b.n % 5] : i === 5 ? rgb(66, 58, 52) : i === 2 ? rgb(96, 98, 100) : rgb(200, 196, 188);
      f.box('inn', 0, w, y + lintel, top, -0.35, 0.06, lit(face, 2.2, 0.26));
      for (const u of [0, w - 0.35]) f.box('inn', u, u + 0.35, y, y + lintel, -0.4, 0.05, lit(i === 0 ? face : TONE[i][3], 2.2, 0.28));
      // a picture on the wall one comes to first
      if (i && deep > 6) k.detail(() => { const g = new Face(k, f.xz(w - 0.01, 0), f.xz(w - 0.01, -deep)), h = g.n[0] * f.t[0] + g.n[1] * f.t[1] < 0 ? g : new Face(k, g.b, g.a), id = i === 5 ? (b.n % 2 ? 'store_art1' : 'store_art2') : ['store_led1', 'store_art2', 'store_led2', 'store_cos'][b.n % 4], m = h.len / 2, e = i === 5 ? 0.6 : 1; h.box('inn', m - e - 0.06, m + e + 0.06, y + 0.94, y + 3.06, 0, 0.05, lit(rgb(52, 48, 46), 3, 0.1)), h.pic(id, m - e, m + e, y + 1, y + 3, 0.06, 0.6, 2); });
      // (two lines of lamps in each: what lights it, by night too)
      for (const d of [-2.2, -5]) if (-d < deep - 0.4) q3(k, 'inn', f.at(0.9, C - 0.03, d), f.at(w - 0.9, C - 0.03, d), f.at(w - 0.9, C - 0.03, d - 0.14), f.at(0.9, C - 0.03, d - 0.14), [0, -1, 0], lit(WARM, 3, 2.2));
      if (b.shop[0]) k.detail(() => {
        const dk = face[0] < 0.2;
        if (i) { const q = k.page.at(`store_n${i}_${b.n}`), h = 0.62, e = Math.min(w - 1, h * q.w) / 2; f.pic(`store_n${i}_${b.n}`, w / 2 - e, w / 2 + e, y + lintel + 0.14, y + lintel + 0.14 + h, 0.07, i === 5 || i === 2 ? 0.9 : 0.1, 1.5); }
        else f.letters(`yeouido_s_0_${b.n}`, w / 2, y + lintel + 0.62, 0.52, { col: dk ? rgb(226, 206, 168) : rgb(44, 42, 42), d: 0.09, t: 0, day: dk ? 0.75 : 0.25, night: dk ? 1.1 : 0.25, track: 0.06 });
      });
    }
  }
  // the lobbies of the lifts: two doors of steel in a stone wall
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) for (const [a, b] of LIFTS) {
    const e = S((a + b) / 2) + 7.6, y = FL[i], f = toward(k, [s * e, a], [s * e, b], [0, (a + b) / 2]), w = f.len;
    f.rect('inn', 0, w, y, CEIL[i], 0, lit(rgb(176, 168, 156), 3, 0.34)), q3(k, 'inn', P3(s * S(a), CEIL[i] - 0.02, a), P3(s * S(a), CEIL[i] - 0.02, b), P3(s * e, CEIL[i] - 0.02, b), P3(s * e, CEIL[i] - 0.02, a), [0, -1, 0], lit(WHITE, 3, 0.34));
    for (const v of [a, b]) { const g = toward(k, [s * S(v), v], [s * e, v], [s * e, (a + b) / 2]); g.rect('inn', 0, g.len, y, CEIL[i], 0.01, lit(rgb(188, 180, 168), 3, 0.3)); }
    k.detail(() => { for (const u of [w * 0.27, w * 0.73]) { f.box('inn', u - 0.62, u + 0.62, y, y + 2.45, 0, 0.06, lit(rgb(96, 98, 100), 3, 0.1)), f.rect('inn', u - 0.52, u - 0.01, y + 0.02, y + 2.3, 0.07, lit(rgb(176, 180, 182), 2, 0.26)), f.rect('inn', u + 0.01, u + 0.52, y + 0.02, y + 2.3, 0.07, lit(rgb(170, 174, 176), 2, 0.26)), f.box('inn', u - 0.25, u + 0.25, y + 2.6, y + 2.75, 0, 0.05, lit(rgb(255, 170, 90), 2, 0.9)); } f.letters('yeouido_s_f' + (i + 1), w / 2, y + 3.2, 0.7, { col: rgb(70, 66, 62), d: 0.02, t: 0, day: 0.2, night: 0.3 }); });
  }
  // ---- the island's cores, piers of stone, white posts
  for (let i = 0; i < 4; i++) for (const [n, [o, a, b]] of CORES.entries()) {
    const r = ring([[-o, a], [o, a], [o, b], [-o, b]]), c = [rgb(190, 180, 164), rgb(206, 202, 196), rgb(168, 172, 176), rgb(176, 158, 134)][i];
    k.ring('inn', r, FL[i], CEIL[i], lit(i === 0 && n === 2 ? rgb(34, 34, 36) : c, 2.6, 0.34));
  }
  k.detail(() => { for (const [o, v] of PIERS) for (let i = 0; i < 4; i++) { const q = P3(o, FL[i], v); k.box('inn', q[0], q[1], q[2], 0.5, CEIL[i] - FL[i], 0.5, YAW, lit(rgb(178, 172, 162), 2, 0.26)); } });
  for (const [o, v] of POSTS) { const q = ov(o, v); k.ring('inn', Array.from({ length: 12 }, (_, j): V2 => [q[0] + Math.cos(j * 0.5236) * 0.3, q[1] + Math.sin(j * 0.5236) * 0.3]), FL[0], CEIL[4], lit(WHITE, 1.2, 0.36)); }
  // the walls at both ends of the storeys
  for (let i = 0; i < 5; i++) {
    const v = i === 4 ? A5 + 0.08 : A0 + 0.08, e = S(v), f = toward(k, [-e - 5.6, v], [e + 5.6, v], [0, 20]), y = FL[i];
    if (i) f.rect('inn', 0, f.len, y, i === 4 ? 30.5 : CEIL[i], 0, lit(WHITE, 1.6, 0.34)); else for (const [a, b] of [[0, f.len / 2 - 7.2], [f.len / 2 + 7.2, f.len]]) f.rect('inn', a, b, y, CEIL[i], 0, lit(rgb(186, 176, 160), 2, 0.34));
    if (i === 4) toward(k, [-18.5, Z0 - 0.08], [18.5, Z0 - 0.08], [0, 20]).rect('inn', 0, 37, y, 30.5, 0, lit(WHITE, 1.6, 0.34));
    if (i) for (const s of [-1, 1]) { const g = toward(k, [s * 18.5, 114.4], [s * 18.5, Z0], [0, 117]); g.rect('inn', 0, g.len, y, CEIL[i], 0, lit(WHITE, 1.6, 0.34)); }
  }
  // the white wall with windows at the end of the great hall, on the side of the flats (2F to 4F)
  { const a: V2 = [S(86) - 4.3, 86.4], b: V2 = [S(103) - 4.3, 103]; for (const f of [new Face(k, ov(...a), ov(...b)), new Face(k, ov(...b), ov(...a))]) f.wall('inn', 0, f.len, FL[1] - 0.2, FL[4] - 0.2, [1, 2, 3].flatMap((i) => [0.06, 0.55].map((t) => ({ u0: f.len * t, u1: f.len * (t + 0.38), y0: FL[i] + 0.14, y1: FL[i] + 3.1 }))), lit(WHITE, 0.8, 0.42), 0.38); }
  // ---- the first floor's ways in: stone walls, lamps like discs under the ceiling
  for (const s of [-1, 1]) {
    const e = S(45.6);
    for (const v of WAY) { const f = toward(k, [s * 44, v], [s * e, v], [s * 40, 52]); panel(f, 0, f.len, FL[0], CEIL[0], 0.02, lit(rgb(198, 184, 164), 2.4, 0.38)); k.detail(() => { for (let u = 0; u < f.len; u += 2.4) f.box('inn', u - 0.02, u + 0.02, FL[0], CEIL[0], 0.02, 0.035, lit(rgb(146, 132, 112), 3, 0.2)); f.box('inn', 1.2, 4.2, FL[0] + 0.5, FL[0] + 3.4, 0.03, 0.16, lit(rgb(30, 30, 32), 2, 0.1)), f.pic(v < 50 ? 'store_led1' : 'store_led2', 1.3, 4.1, FL[0] + 0.6, FL[0] + 3.3, 0.17, 1.1, 2); f.box('inn', 6.2, 8, FL[0] + 0.9, FL[0] + 2.4, 0.03, 0.1, lit(rgb(60, 58, 56), 2, 0.1)), f.pic('store_guide', 6.3, 7.9, FL[0] + 1, FL[0] + 2.3, 0.11, 0.9, 2); }); }
    for (const v of [42.35, 61.65]) { const f = toward(k, [s * 50.6, v], [s * 44, v], [s * 47, 52]); f.rect('inn', 0, f.len, 0, CEIL[0], 0, lit(rgb(194, 180, 158), 1.6, 0.34)); }
    for (const [v, w] of [[42.3, 45.6], [61.7, 58.6]]) { const f = toward(k, [s * 44, v], [s * 44, w], [s * 50, 52]); f.rect('inn', 0, f.len, 0, CEIL[0], 0, lit(rgb(194, 180, 158), 1.6, 0.34)); }
    k.cap('inn', ring([[s * 44, 42.3], [s * 50.9, 42.3], [s * 50.9, 61.7], [s * 44, 61.7]]), CEIL[0], lit(TONE[0][1], 2, 0.34), true);
    // the slanting way to the corner by the hotel
    const A: [V2, V2][] = [[[18.4, 122.4], [24.35, 129.4]], [[24.35, 129.4], [24.35, 135.6]], [[18.5, 114.5], [33.7, 129.5]], [[33.7, 129.5], [35.5, 131.3]], [[35.5, 131.3], [35.5, 135.6]]];
    for (const [a, b] of A) { const f = toward(k, [s * a[0], a[1]], [s * b[0], b[1]], [s * 27, 128]); f.rect('inn', 0, f.len, -0.1, CEIL[0], 0, lit(rgb(194, 180, 158), 2, 0.36)); k.detail(() => { if (f.len > 8) for (let u = 1; u < f.len - 3; u += 5) f.box('inn', u, u + 3.6, 0.6, 3.6, 0, 0.1, lit(rgb(40, 38, 38), 2, 0.1)), f.pic(u < 5 ? 'store_led2' : 'store_led1', u + 0.1, u + 3.5, 0.7, 3.5, 0.11, 0.9, 2); }); }
    k.cap('inn', ring([[s * 24.4, 129.4], [s * 33.7, 129.4], [s * 35.5, 131.3], [s * 35.5, 135.9], [s * 24.4, 135.9]]), CEIL[0], lit(TONE[0][1], 2, 0.34), true);
    const r0 = P3(s * 24.4, FL[0], 129.6), r1 = P3(s * 35.4, FL[0], 129.6), r2 = P3(s * 35.4, -0.08, 136.2), r3 = P3(s * 24.4, -0.08, 136.2); q3(k, 'inn', r0, r1, r2, r3, [0, 1, 0], lit(TONE[0][0], 1, 0.26));
  }
  q3(k, 'inn', P3(-44, FL[0], 42.3), P3(-44, FL[0], 61.7), P3(-50.8, 0.02, 61.7), P3(-50.8, 0.02, 42.3), [0, 1, 0], lit(TONE[0][0], 1, 0.28));
  q3(k, 'inn', P3(-7.2, FL[0], -28.3), P3(7.2, FL[0], -28.3), P3(7.2, 0.18, -33), P3(-7.2, 0.18, -33), [0, 1, 0], lit(rgb(150, 142, 132), 0.6, 0.1)), paved(k, [[-16, -28.4], [16, -28.4], [16, A0], [-16, A0]], FL[0], lit(TONE[0][0], 1, 0.28));
  // lamps: round discs hung over the first floor, small lights in the ceilings of the others
  k.detail(() => {
    const open = (o: number, v: number, hs: V2[][]) => !hs.some((h) => { let c = false; for (let i = 0, j = h.length - 1; i < h.length; j = i++) if (h[i][1] > v !== h[j][1] > v && o < ((h[j][0] - h[i][0]) * (v - h[i][1])) / (h[j][1] - h[i][1]) + h[i][0]) c = !c; return c; });
    for (let i = 0; i < 5; i++) {
      const hs = i < 4 ? holes(i + 1) : [], big = i === 0, st = big ? 3.3 : 3.6;
      for (let v = A0 + 3; v < Z0; v += st) for (let o = -24; o <= 24; o += st) {
        if (i === 4 && (v < A5 || Math.abs(o) < E6(v) + 0.5)) continue;
        if (Math.abs(o) > S(v) - 0.7 || !open(o, v, hs) || !open(o + 0.9, v, hs) || !open(o - 0.9, v, hs) || (i < 4 && CORES.some(([e, a, b]) => Math.abs(o) < e + 0.6 && v > a - 0.6 && v < b + 0.6))) continue;
        const c = P3(o, CEIL[i] - (big ? 0.42 + 0.3 * R() : 0.02), v);
        if (big) disc(k, c, 0.5, lit(WARM, 3, 1.5), 9); else disc(k, c, 0.11, lit(WARM, 3, 3), 5);
      }
    }
    for (const s of [-1, 1]) for (let o = 30; o < 50; o += 3.4) for (let v = 47.3; v < 58; v += 3.2) disc(k, P3(s * o, CEIL[0] - 0.5, v), 0.55, lit(WARM, 3, 1.5), 10);
  });
  // ---- the sixth floor: decks, their white edge, the wall of white folds over its rooms
  const y6 = FL[5], sl = (r: V2[]) => { paved(k, r, y6, lit(TONE[5][0], 0.8, 0.22)), k.cap('inn', ring(r), CEIL[4], lit(WHITE, 1.4, 0.34), true); };
  for (const r of [...SIX.wings, SIX.towers, SIX.hotel, SIX.bridge]) sl(r);
  const edge = (r: V2[], to: V2, closed = false) => band(k, ring(r), y6, CEIL[4], () => ov(...to), closed, lit(WHITE, 0.6, 0.42));
  for (const s of [-1, 1]) {
    const e = SIX.edges[s < 0 ? 0 : 1]; for (let i = 0; i + 1 < e.length; i++) edge([e[i], e[i + 1]], [0, e[i][1]]);
    edge([[s * 5, T6], [s * E6(T6), T6]], [s * 8, 30]), edge([[s * 5, T6], [s * 5, 4.1]], [s * 20, 0]), edge([[s * 8, H6], [s * E6(H6), H6]], [s * 8, 60]), edge([[s * 8, H6], [s * 8, 109.6]], [0, 107]);
    k.detail(() => { rail(k, ring(e), y6, false), rail(k, ring([[s * 5, 4.1], [s * 5, T6], [s * E6(T6), T6]]), y6, false), rail(k, ring([[s * E6(H6), H6], [s * 8, H6]]), y6, false); });
    // the wall over the fronts: white blades, grey panels where the trusses come through
    const f = toward(k, [s * 24.5, C0], [s * 24.5, C1], [0, 50]), w = f.len; f.rect('inn', 0, w, CEIL[5], 44.9, 0, lit(rgb(212, 213, 211), 0.9, 0.3));
    q3(k, 'inn', P3(s * 24.5, CEIL[5], C0), P3(s * 24.5, CEIL[5], C1), P3(s * F6, CEIL[5], C1), P3(s * F6, CEIL[5], C0), [0, -1, 0], lit(TONE[5][1], 1.6, 0.34));
    k.detail(() => {
      for (let q = 0.6; q < w; q += 1.2) if (![4, 47, 89, 132].some((c) => Math.abs(q - c) < 4)) f.box('inn', q - 0.1, q + 0.1, CEIL[5] + 0.15, 44.7, 0, 0.16, lit(rgb(222, 224, 222), 0.8, 0.34));
      for (const c of [4, 47, 89, 132]) { f.box('inn', c - 3.6, c + 3.6, CEIL[5] + 0.1, 44.7, 0, 0.05, lit(rgb(186, 190, 190), 1, 0.24)); for (const q of [-1.7, 1.7]) f.box('inn', c + q - 0.9, c + q + 0.9, 41.5, 43.4, 0.05, 0.09, lit(rgb(70, 78, 82), 1, 0.1)); }
      f.rect('inn', 0, w, CEIL[5], CEIL[5] + 0.12, 0.18, lit(WARM, 1, 0.9));
    });
  }
  edge([[-8, 109.6], [8, 109.6]], [0, 100]); k.detail(() => rail(k, [ov(-8, 109.6), ov(8, 109.6)], y6, false));
  for (const [v, t] of [[A5 + 0.06, 20], [Z0 - 0.06, 20]]) { for (const s of [-1, 1]) { const f = toward(k, [s * 24.5, v], [s * B6, v], [s * 26, t]); f.rect('inn', 0, f.len, y6, CEIL[5], 0, lit(WHITE, 1.4, 0.34)); } }
  // what one sees through the glass towards the hotel: a wall of stone with pictures, a floor
  { const v = V1 - 7.9, f = toward(k, [-23.8, v], [23.8, v], [0, 140]); f.rect('inn', 0, f.len, 0, CEIL[0] + 3, 0, lit(rgb(190, 176, 154), 1.4, 0.36)), k.cap('inn', p.rect(W1, X0, V1 - 8, V1 - 4.3), 0.05, lit(TONE[0][0], 1, 0.28)); k.detail(() => { for (let u = 3; u < f.len - 4; u += 6.4) f.box('inn', u, u + 4, 0.5, 4, 0, 0.12, lit(rgb(44, 42, 42), 1, 0.1)), f.pic(Math.round(u) % 2 ? 'store_led1' : 'store_led2', u + 0.1, u + 3.9, 0.6, 3.9, 0.13, 0.9, 1); }); }
  void MID, void SIX.cafe;
}
