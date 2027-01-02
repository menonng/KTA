// Inside the mall over 용산역, storey by storey (mallplan.ts holds its plan, mallthings.ts what stands in it): floors, ceilings with their
// lamps, walls, rails round the holes, moving stairs, the shops' heads and backs, and what each storey has of its own in photographs
// (docs/districts/yongsan.md 11). Drawn from near only (places.ts): each storey of each block is a thing of its own.
import { ball, disc, I } from '../../indoors';
import { Face, rgb, rng, shade, type Kit, type Look, type RGB, type V2, type V3 } from '../../kit';
import { P } from './land';
import { CINE, DOORS, DRUM, F1, F4, F5, F6, fixtures, FLIGHTS, FOOT, FLOORS, LAID, lanes, pieces, PORCH, PORCH_Y, rails, type Floor, type Q, type R4, type Unit } from './mallplan';
import { along, board, bush, card, flat, manne, poster, tiles } from './mallgoods';
import type { Cell } from './mallprints';
import { art } from './mallpop';
import { deepOf, front, robot, thing } from './mallthings';

const In = (c: RGB, glow = 0, deep = 6): Look => I(c, deep, glow);
const WHITE = rgb(208, 208, 204), LAMP = rgb(255, 246, 232), WARM = rgb(255, 226, 184), BLACK = rgb(30, 31, 34), STEEL = rgb(150, 153, 155), CYAN = rgb(70, 196, 210);
/** Floor, walls, ceiling; its second floor colour for the walks. */
const LOOK: Record<Floor['look'], { floor: RGB; wall: RGB; ceil: RGB; trim: RGB }> = {
  white: { floor: rgb(166, 163, 156), wall: rgb(186, 183, 177), ceil: rgb(194, 192, 187), trim: rgb(164, 163, 158) },
  wood: { floor: rgb(138, 116, 90), wall: rgb(178, 170, 156), ceil: rgb(58, 52, 46), trim: rgb(92, 74, 56) },
  dark: { floor: rgb(148, 146, 141), wall: rgb(124, 120, 115), ceil: rgb(34, 35, 38), trim: rgb(60, 62, 66) },
  slat: { floor: rgb(140, 134, 125), wall: rgb(184, 178, 168), ceil: rgb(40, 38, 36), trim: rgb(112, 92, 70) },
  raft: { floor: rgb(137, 132, 125), wall: rgb(188, 185, 178), ceil: rgb(38, 39, 42), trim: rgb(150, 148, 143) },
  bright: { floor: rgb(170, 169, 164), wall: rgb(194, 195, 193), ceil: rgb(184, 186, 187), trim: rgb(176, 178, 178) },
};
const V = ([s, t]: Q, y: number): V3 => { const p = P(s, t); return [p[0], y, p[1]]; };
const face = (k: Kit, a: Q, b: Q) => new Face(k, P(...a), P(...b));
const inRect = (r: R4, s: number, t: number, m = 0) => s > r[0] - m && s < r[2] + m && t > r[1] - m && t < r[3] + m;
const inPoly = (p: Q[], s: number, t: number) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > t !== p[j][1] > t && s < ((p[j][0] - p[i][0]) * (t - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
/** A level convex piece at y; `part` 1 a floor, 3 a ceiling, 0 plain. */
function level(k: Kit, q: Q[], y: number, l: Look, part: number, down = false) {
  for (let i = 1; i + 1 < q.length; i++) { const t = (down ? [q[0], q[i], q[i + 1]] : [q[0], q[i + 1], q[i]]) as [Q, Q, Q]; k.tri('inn', V(t[0], y), V(t[1], y), V(t[2], y), l, t.map(([s, v]) => [part * 1000 + (part ? s + 200 : s), v]) as [V2, V2, V2]); }
}
/** The height of what lies over a hole: the floor it is cut in. */
const over = (f: Floor, h: R4) => FLOORS.filter((g) => g.y > f.y + 1 && g.id[0] === f.id[0] && g.holes.some((q) => Math.abs(q[0] - h[0]) < 2 && Math.abs(q[1] - h[1]) < 2)).sort((a, b) => a.y - b.y)[0]?.y;

/** A rail of glass from a to b on y. */
function rail(k: Kit, a: Q, b: Q, y: number, h = 1.1) {
  const f = face(k, a, b), n = Math.max(1, Math.round(f.len / 1.7));
  f.pane(0, f.len, y + 0.06, y + h - 0.05, 0, 0.1, 0.8), f.box('inn', 0, f.len, y + h - 0.05, y + h, -0.03, 0.03, In(STEEL), true), f.box('inn', 0, f.len, y, y + 0.06, -0.05, 0.05, In(STEEL), true);
  for (let i = 0; i <= n; i++) f.box('inn', (f.len * i) / n - 0.02, (f.len * i) / n + 0.02, y, y + h, -0.02, 0.02, In(STEEL), true);
}
/** A flight of two moving stairs, its sides clad, its treads one by one. */
function flight(k: Kit, q: (typeof FLIGHTS)[number], seed: number) {
  const foot = q.back ? q.r[2] : q.r[0], head = q.back ? q.r[0] : q.r[2], dir = Math.sign(head - foot), l = Math.abs(head - foot), Y = (d: number) => q.y0 + (q.y1 - q.y0) * Math.max(0, Math.min(1, (d - 1.3) / (l - 2.6))), at = (d: number, t: number, y: number) => V([foot + dir * d, t], y);
  const cut = [0, 1.3, l - 1.3, l], clad = In(rgb(176, 178, 178)), tread = In(rgb(92, 95, 98)), rise = In(rgb(52, 54, 57)), yel = In(rgb(176, 142, 66)), black = In(rgb(24, 25, 27));
  for (let i = 0; i < 3; i++) {
    const a = cut[i], b = cut[i + 1]; // (the box it runs in: both flanks and the belly)
    for (const t of [q.r[1], q.r[3]]) k.quad('inn', at(a, t, Y(a) - 0.95), at(b, t, Y(b) - 0.95), at(b, t, Y(b) + 0.12), at(a, t, Y(a) + 0.12), clad);
    k.quad('inn', at(a, q.r[1], Y(a) - 0.95), at(b, q.r[1], Y(b) - 0.95), at(b, q.r[3], Y(b) - 0.95), at(a, q.r[3], Y(a) - 0.95), clad);
    k.detail(() => { const t = (q.r[1] + q.r[3]) / 2; k.quad('inn', at(a, t - 0.05, Y(a) - 0.97), at(b, t - 0.05, Y(b) - 0.97), at(b, t + 0.05, Y(b) - 0.97), at(a, t + 0.05, Y(a) - 0.97), In(LAMP, 2)); });
  }
  k.detail(() => {
    for (const n of lanes(q)) {
      const N = Math.round((l - 2.6) / 0.4);
      for (const [a, b] of [[0, 1.3], [l - 1.3, l]]) k.quad('inn', at(a, n.t0, Y(a) + 0.015), at(b, n.t0, Y(b) + 0.015), at(b, n.t1, Y(b) + 0.015), at(a, n.t1, Y(a) + 0.015), tread);
      for (let i = 0; i < N; i++) { const a = 1.3 + ((l - 2.6) * i) / N, b = 1.3 + ((l - 2.6) * (i + 1)) / N, y = Y(a) + 0.01, z = Y(b) + 0.01; k.quad('inn', at(a, n.t0, y), at(a, n.t1, y), at(a, n.t1, z), at(a, n.t0, z), rise), k.quad('inn', at(a, n.t0, z), at(a, n.t1, z), at(b, n.t1, z), at(b, n.t0, z), tread), i % 2 || k.quad('inn', at(a, n.t0, z + 0.004), at(a, n.t1, z + 0.004), at(a + 0.04, n.t1, z + 0.004), at(a + 0.04, n.t0, z + 0.004), yel); }
      for (const t of [n.t0 - 0.1, n.t1 + 0.1]) for (let i = 0; i < 3; i++) {
        const a = cut[i], b = cut[i + 1]; k.quad('pane', at(a, t, Y(a) + 0.12), at(b, t, Y(b) + 0.12), at(b, t, Y(b) + 0.92), at(a, t, Y(a) + 0.92), { col: [1, 1, 1], aux: [0.12, 0.8, 0] });
        k.bar('inn', at(a, t, Y(a) + 0.95), at(b, t, Y(b) + 0.95), 0.08, 0.07, black), k.bar('inn', at(a, t, Y(a) + 0.13), at(b, t, Y(b) + 0.13), 0.16, 0.05, In(STEEL));
      }
    }
  });
}
/** A shop's shell: its back and sides, its head with the name, lamps, somebody in it. */
function shop(k: Kit, u: Unit, f: Floor, seed: number) {
  const q = front(k, u.r, u.o), W = q.len, D = deepOf(u.r, u.o), y = f.y, c = rgb(...u.c), L = LOOK[f.look], top = Math.min(3.35, f.h), R = rng(seed), dark = f.look === 'dark' || u.k === 'food' || u.k === 'cafe', wall = u.k === 'cafe' || u.k === 'book' ? rgb(128, 110, 90) : u.k === 'food' ? shade(c, 0.9) : u.k === 'model' ? rgb(150, 160, 170) : dark ? rgb(146, 142, 136) : rgb(190, 187, 180);
  const uv = (a: number, b: number, lo: number, hi: number) => [[2000 + a, lo], [2000 + b, lo], [2000 + b, hi], [2000 + a, hi]] as [V2, V2, V2, V2];
  k.quad('inn', q.at(0, y, -D + 0.04), q.at(W, y, -D + 0.04), q.at(W, y + top, -D + 0.04), q.at(0, y + top, -D + 0.04), In(wall), uv(0, W, 0, top));
  for (const e of [0, W]) { const a = e ? e - 0.05 : 0.05; k.quad('inn', q.at(a, y, -D), q.at(a, y, -0.45), q.at(a, y + top, -0.45), q.at(a, y + top, -D), In(shade(wall, 0.92)), uv(0, D, 0, top)), q.box('inn', e ? e - 0.09 : 0, e ? e : 0.09, y, y + top, -0.5, -0.42, In(c), true); }
  if (D > 3.4) k.detail(() => { for (const e of [0, W]) { const g = e ? new Face(k, q.xz(W + 0.02, -0.7), q.xz(W + 0.02, -D)) : new Face(k, q.xz(-0.02, -D), q.xz(-0.02, -0.7)), m = g.len / 2, h = rng(seed * 3 + (e ? 1 : 0)), id = h() < 0.5 || u.k === 'flora' || u.k === 'tech' ? 'yongsan_i_films' : 'yongsan_ads', s = k.page.at(id), i = Math.floor(h() * 4), x = s.u0 + ((s.u1 - s.u0) * i) / 4, z = x + (s.u1 - s.u0) / 4 - 0.001; if (id === 'yongsan_ads') g.box('inn', m - 1.5, m + 1.5, y + 1.1, y + 2.3, 0, 0.05, In(BLACK)), k.quad('pic', g.at(m - 1.44, y + 1.16, 0.06), g.at(m + 1.44, y + 1.16, 0.06), g.at(m + 1.44, y + 2.24, 0.06), g.at(m - 1.44, y + 2.24, 0.06), { col: [1, 1, 1], aux: [0.8, 6, 1] }, [[x, s.v0], [z, s.v0], [z, s.v1], [x, s.v1]]); else g.box('inn', m - 0.85, m + 0.85, y + 0.5, y + 2.8, 0, 0.05, In(BLACK)), k.quad('pic', g.at(m - 0.8, y + 0.55, 0.06), g.at(m + 0.8, y + 0.55, 0.06), g.at(m + 0.8, y + 2.75, 0.06), g.at(m - 0.8, y + 2.75, 0.06), { col: [1, 1, 1], aux: [0.7, 6, 1] }, [[x, s.v0], [z, s.v0], [z, s.v1], [x, s.v1]]); } });
  const fl = u.k === 'cloth' || u.k === 'book' || u.k === 'cafe' ? rgb(140, 116, 90) : u.k === 'food' ? rgb(126, 120, 113) : L.floor;
  if (fl !== L.floor) { const s = [q.at(0.05, y + 0.012, -D), q.at(W - 0.05, y + 0.012, -D), q.at(W - 0.05, y + 0.012, -0.3), q.at(0.05, y + 0.012, -0.3)]; k.quad('inn', s[0], s[3], s[2], s[1], In(fl), [[1000, 0], [1000, D], [1000 + W, D], [1000 + W, 0]]); }
  // the head over its front, lit along the lower edge; names cut out of it
  if (D > 2.5) q.box('inn', 0, W, y + 2.62, y + top, -0.5, -0.3, In(c, 0.05), true), q.box('inn', 0, W, y + 2.58, y + 2.62, -0.5, -0.29, In(WARM, 1.6), true); else q.box('inn', 0, W, y + 2.62, y + 3.2, -D, -D + 0.3, In(c, 0.05), true);
  k.detail(() => {
    const d = D > 2.5 ? -0.29 : -D + 0.31;
    if (u.n) q.letters(u.n as 'yongsan_i_holm', W / 2, y + 2.76, Math.min(0.42, top - 2.95), { col: u.c[0] + u.c[1] + u.c[2] > 540 ? rgb(40, 42, 46) : rgb(226, 222, 212), d, t: 0.03, day: 0.75, night: 0.9, m: 'inn', ms: 'inn' });
    for (let a = 1; a < W - 0.5; a += 1.9) for (const v of D > 4 ? [1.3, D - 1.6] : [D - 1]) disc(k, q.at(a, y + top - 0.02, -v), 0.09, In(LAMP, 4, 9), 6);
    if (u.k === 'food' || u.k === 'cafe') {
      // behind the counter: a lit bill of fare, hoods and shelves
      for (let a = W * 0.12; a < W * 0.85; a += 2.5) q.pic('menu', a, Math.min(W - 0.3, a + 2.2), y + 1.75, y + 2.5, -D + 0.07, 1, 6);
      q.box('inn', 0.4, W - 0.4, y, y + 0.95, -D + 0.04, -D + 0.6, In(rgb(150, 153, 155))); for (let a = 0.6; a < W - 0.8; a += 0.55) if (R() < 0.7) q.box('inn', a, a + 0.3, y + 0.95, y + 1.15 + R() * 0.35, -D + 0.1, -D + 0.45, In(R() < 0.5 ? STEEL : rgb(90, 70, 56)));
      for (let a = 1; a < W; a += 2.2) { const p = q.at(a, y + 2.15, -Math.min(1.75, D - 1.6)); k.tube('inn', p[0], p[2], 0.14, p[1], p[1] + 0.16, In(WARM, 1.8), 8), k.bar('inn', p, [p[0], y + top, p[2]], 0.015, 0.015, In(BLACK)); }
    } else if (u.k === 'model' || u.k === 'toy') { q.box('inn', 0.2, W - 0.2, y + 2.5, y + 2.56, -D + 0.05, -D + 0.5, In(CYAN, 1.5), true); if (u.k === 'model') for (let a = 1; a < W - 0.6; a += 1.5) robot(k, q.at(a, y + 2.57, -D + 0.32), Math.atan2(q.n[0], q.n[1]) + R() - 0.5, 0.55, R() < 0.5 ? [rgb(196, 198, 198), rgb(50, 80, 142)] : [rgb(150, 46, 44), rgb(70, 70, 74)]); }
    else if (u.k === 'cloth' && D > 4 && R() < 0.45) { const p = q.xz(0.75, -0.95), yaw = Math.atan2(q.n[0], q.n[1]); q.box('inn', 0.4, 1.1, y, y + 0.12, -1.3, -0.6, In(WHITE), true), manne(k, p, y + 0.12, yaw, seed); }
    if (D > 4 && u.k !== 'food' && u.k !== 'cafe') { // pictures over the goods, a track of lamps along the front
      const top2 = y + (u.k === 'book' ? 2.85 : u.k === 'model' ? 99 : 2.35); if (top2 + 0.6 < y + top) for (let a = W * 0.2; a < W - 1; a += W * 0.3) q.box('inn', a - 0.62, a + 0.62, top2, top2 + 0.66, -D + 0.05, -D + 0.08, In(BLACK)), u.k === 'toy' || u.k === 'game' ? flat(q, 'folk', 0, a - 0.58, a + 0.58, top2 + 0.04, top2 + 0.62, -D + 0.085, 0.6) : u.k === 'book' ? flat(q, 'name', 2, a - 0.58, a + 0.58, top2 + 0.1, top2 + 0.53, -D + 0.085, 0.6) : [-0.38, 0, 0.38].forEach((e, i) => flat(q, 'post', [3, 2, 3][i], a + e - 0.18, a + e + 0.18, top2 + 0.04, top2 + 0.57, -D + 0.085, 0.5));
      q.box('inn', 0.3, W - 0.3, y + top - 0.14, y + top - 0.1, -1.1, -1.06, In(BLACK), true); for (let a = 0.9; a < W - 0.4; a += 1.5) k.bar('inn', q.at(a, y + top - 0.14, -1.08), q.at(a, y + top - 0.27, -1.2), 0.08, 0.08, In(BLACK)), disc(k, q.at(a, y + top - 0.275, -1.2), 0.045, In(LAMP, 4), 5);
    }
  });
  fixtures(u).forEach((t, i) => k.detail(() => thing(k, t, y, seed * 7 + i)));
}
/** A wall from a to b with its doorways: both sides, a skirting, a lintel over each gap. */
function wall(k: Kit, w: Floor['walls'][number], f: Floor) {
  const q = face(k, w.a, w.b), h = w.h ?? f.h, L = f.id === 'cine' ? { ...LOOK.dark, wall: rgb(50, 43, 40) } : LOOK[f.look], y = f.y, hi = 2.85; let u = 0;
  if (w.h === 1.1) return k.detail(() => rail(k, w.a, w.b, y));
  for (const [a, b] of [...(w.gaps ?? []), [q.len, q.len]] as Q[]) {
    if (w.glass) {
      if (a - u > 0.05) { q.box('inn', u, a, y, y + 0.35, -0.12, 0.06, In(L.trim), true), q.box('inn', u, a, y + h - 0.3, y + h + 0.5, -0.12, 0.06, In(L.trim), true); k.detail(() => { const n = Math.max(1, Math.round((a - u) / 2.3)); for (let i = 0; i <= n; i++) { const e = u + ((a - u) * i) / n; q.box('inn', Math.max(u, e - 0.04), Math.min(a, e + 0.04), y + 0.35, y + h - 0.3, -0.12, 0.04, In(rgb(150, 156, 160)), true); } q.box('inn', u, a, y + 1.05, y + 1.1, -0.08, 0.04, In(STEEL), true), q.box('inn', u, a, y + 2.5, y + 2.56, -0.08, 0.02, In(rgb(150, 156, 160)), true); }); }
      if (b - a > 0.1) q.box('inn', a, b, y + hi, y + h + 0.5, -0.12, 0.06, In(L.trim), true);
    } else {
      const uv = (p: number, r: number, lo: number, up: number) => [[2000 + p, lo], [2000 + r, lo], [2000 + r, up], [2000 + p, up]] as [V2, V2, V2, V2];
      if (a - u > 0.05) k.quad('inn', q.at(u, y), q.at(a, y), q.at(a, y + h), q.at(u, y + h), In(L.wall), uv(u, a, 0, h));
      if (b - a > 0.1) k.quad('inn', q.at(a, y + hi), q.at(b, y + hi), q.at(b, y + h), q.at(a, y + h), In(L.wall), uv(a, b, hi, h));
    }
    if (b - a > 0.1) { for (const e of [a, b]) q.box('inn', e - 0.07, e + 0.07, y, y + hi, -0.16, 0.16, In(BLACK), true); q.box('inn', a, b, y + hi - 0.1, y + hi + 0.06, -0.16, 0.16, In(BLACK), true); }
    u = b;
  }
}
/** Lamps and what hangs under a ceiling, by the storey's kind. */
function ceiling(k: Kit, f: Floor, parts: Q[][]) {
  const y = f.y + f.h, ok = (s: number, t: number) => parts.some((p) => inPoly(p, s, t)), b = f.polys.flat(), s0 = Math.min(...b.map((p) => p[0])), s1 = Math.max(...b.map((p) => p[0])), t0 = Math.min(...b.map((p) => p[1])), t1 = Math.max(...b.map((p) => p[1]));
  const strip = (s: number, t: number, l: number, w: number, d: number, c: RGB, g: number, along = true) => { const a = along ? [s - l / 2, t - w / 2, s + l / 2, t + w / 2] : [s - w / 2, t - l / 2, s + w / 2, t + l / 2]; level(k, [[a[0], a[1]], [a[2], a[1]], [a[2], a[3]], [a[0], a[3]]], y - d, In(c, g, 9), 0, true); };
  k.detail(() => {
    if (f.look === 'white') { for (let t = t0 + 1.5; t < t1; t += 3) for (let s = s0 + 1.5; s < s1; s += 3) if (ok(s, t)) disc(k, V([s, t], y - 0.02), 0.13, In(LAMP, 3, 9), 7); for (let t = t0 + 6; t < t1; t += 9) for (let s = s0 + 3; s < s1; s += 6) if (ok(s, t)) strip(s, t, 4.6, 0.14, 0.03, LAMP, 2.4); }
    else if (f.look === 'wood') { for (let t = t0 + 0.3; t < t1; t += 0.42) for (let s = s0; s < s1; s += 6) if (ok(s + 3, t) && ok(s + 0.2, t) && ok(s + 5.8, t)) strip(s + 3, t, 6, 0.17, 0.25, rgb(136, 108, 80), 0.1); for (let t = t0 + 2; t < t1; t += 4) for (let s = s0 + 2; s < s1; s += 4) if (ok(s, t)) disc(k, V([s, t], y - 0.27), 0.14, In(WARM, 3, 9), 7); }
    else if (f.look === 'slat') { // slats of pale wood under the dark, lines of light let in between them
      for (let t = t0 + 0.2, i = 0; t < t1; t += 0.3, i++) for (let s = s0; s < s1; s += 5) if (ok(s + 2.5, t) && ok(s + 0.2, t) && ok(s + 4.8, t)) { if (i % 11 === 5) strip(s + 2.5, t, 5, 0.07, 0.2, LAMP, 3); else strip(s + 2.5, t, 5, 0.09, 0.22, rgb(168, 130, 84), 0.14), k.quad('inn', V([s, t + 0.045], y - 0.22), V([s + 5, t + 0.045], y - 0.22), V([s + 5, t + 0.045], y - 0.08), V([s, t + 0.045], y - 0.08), In(rgb(124, 94, 60), 0.06)); }
      for (let t = t0 + 2; t < t1; t += 3) for (let s = s0 + 2; s < s1; s += 4) if (ok(s, t)) disc(k, V([s, t], y - 0.24), 0.11, In(WARM, 4, 9), 7);
    } else if (f.look === 'raft') { // the dark with ducts and lamps in tubes; the white rafts are its own (EXTRA)
      for (let t = t0 + 1.7; t < t1; t += 3.4) for (let s = s0 + 1.6; s < s1; s += 3.2) if (ok(s, t) && !f.units.some((u) => inRect(u.r, s, t))) { const a = V([s, t], y - 0.12); k.box('inn', a[0], y - 0.3, a[2], 0.06, 0.25, 0.06, 0.74, In(rgb(150, 151, 150))), disc(k, [a[0], y - 0.302, a[2]], 0.055, In(LAMP, 5, 9), 6); }
    }
    else if (f.id === 'cine') return;
    else if (f.look === 'dark') { for (let t = t0 + 2; t < t1; t += 4) for (let s = s0 + 2.5; s < s1; s += 5) if (ok(s, t)) strip(s, t, 4.4, 0.1, 0.5, LAMP, 3), ok(s + 2, t + 2) && disc(k, V([s + 2, t + 2], y - 0.45), 0.1, In(WARM, 4, 9), 6); }
    else { // pale pipes and ducts under an open slab, tracks of lamps
      for (let t = t0 + 2; t < t1; t += 6) for (let s = s0; s < s1; s += 5) if (ok(s + 0.1, t) && ok(s + 4.9, t)) { const a = V([s, t], y - 0.5), e = V([s + 5, t], y - 0.5); k.bar('inn', a, e, 0.55, 0.45, In(rgb(190, 193, 194), 0.06)); if (ok(s + 0.1, t + 1.3) && ok(s + 4.9, t + 1.3)) k.bar('inn', V([s, t + 1.3], y - 0.3), V([s + 5, t + 1.3], y - 0.3), 0.14, 0.14, In(rgb(172, 176, 178))); }
      for (let t = t0 + 4.6; t < t1; t += 3) for (let s = s0 + 2; s < s1; s += 4) if (ok(s, t)) strip(s, t, 3.2, 0.12, 0.6, LAMP, 3);
    }
  });
}

/** One storey of one block. */
export const inside = (id: string) => (k: Kit) => {
  const f = FLOORS.find((q) => q.id === id)!, L = LOOK[f.look], n = FLOORS.indexOf(f) * 40 + 11;
  for (const p of pieces(f)) level(k, p, f.y, In(id === 'cine' ? rgb(121, 119, 116) : L.floor), 1);
  for (const z of LAID[id] ?? []) { // (laid on the floor's own stone, a narrow rim round it)
    const c = rgb(...z.c), b = (q: R4): Q[] => [[q[0], q[1]], [q[2], q[1]], [q[2], q[3]], [q[0], q[3]]], put = (q: R4, y: number, col: RGB) => { for (const p of pieces({ ...f, polys: [b(q)] })) level(k, p, f.y + y, In(col), 1); };
    k.detail(() => { put(z.r, 0.006, shade(c, 0.62)), put([z.r[0] + 0.07, z.r[1] + 0.07, z.r[2] - 0.07, z.r[3] - 0.07], 0.012, c); if (z.k) for (let i = 0; i * 0.6 < z.r[2] - z.r[0] - 0.3; i++) for (let j = i % 2; j * 0.6 < z.r[3] - z.r[1] - 0.3; j += 2) { const s = z.r[0] + 0.07 + i * 0.6, t = z.r[1] + 0.07 + j * 0.6; level(k, b([s, t, Math.min(s + 0.6, z.r[2] - 0.07), Math.min(t + 0.6, z.r[3] - 0.07)]), f.y + 0.016, In(rgb(58, 58, 62)), 0); } });
  }
  const open = f.open ?? [], parts = pieces(f, open);
  for (const p of parts) level(k, p, f.y + f.h, In(L.ceil, L.ceil[0] < 0.1 ? 0 : 0.06), f.look === 'white' ? 3 : 0, true);
  ceiling(k, f, parts);
  for (const h of open) { // what one sees up there: the edges of the slab, lit from below; where nothing is cut, the next floor's underside
    const y0 = f.y + f.h, up = over(f, h), y1 = up ?? y0 + 0.9, c: Q[] = [[h[0], h[1]], [h[2], h[1]], [h[2], h[3]], [h[0], h[3]]];
    if (h[1] >= 58) continue; if (id === 'c3') continue;
    c.forEach((a, i) => { const q = face(k, c[(i + 1) % 4], a); q.rect('inn', 0, q.len, y0, y1, 0, In(L.trim)), k.detail(() => q.box('inn', 0, q.len, y0 - 0.06, y0 + 0.02, -0.03, 0.06, In(WARM, 1.8), true)); });
  }
  for (const w of f.walls) wall(k, w, f);
  for (const h of f.holes) for (const [a, b] of rails(f, h)) k.detail(() => rail(k, a, b, f.y));
  for (const [s, t] of f.pillars) { const p = P(s, t), c = f.look === 'dark' ? rgb(70, 72, 76) : f.look === 'wood' ? rgb(96, 88, 80) : rgb(200, 199, 194); k.tube('inn', p[0], p[1], 0.38, f.y, f.y + f.h, In(c), 14); k.detail(() => { k.tube('inn', p[0], p[1], 0.41, f.y, f.y + 0.2, In(STEEL), 14), k.tube('inn', p[0], p[1], 0.42, f.y + f.h - 0.1, f.y + f.h - 0.04, In(WARM, 1.4), 14); }); }
  FLIGHTS.forEach((q, i) => { const s = (q.r[0] + q.r[2]) / 2, t = (q.r[1] + q.r[3]) / 2; if (Math.abs(q.y0 - f.y) < 0.01 && f.polys.some((p) => inPoly(p, s, t))) flight(k, q, i + 3); });
  f.units.forEach((u, i) => shop(k, u, f, n + i));
  f.things.forEach((t, i) => k.detail(() => thing(k, t, f.y, n * 3 + i)));
  k.detail(() => (bare(k, f, n), overhead(k, f, parts, n)));
  EXTRA[id]?.(k, f);
};

/** Walls nobody has a shop at: panels between slats, lit pictures, a fire cabinet, a clock; pillars with pictures on them. */
function bare(k: Kit, f: Floor, n: number) {
  const inside = (s: number, t: number) => f.polys.some((p) => inPoly(p, s, t)), free = (s: number, t: number, m = 0.3) => !f.units.some((u) => inRect(u.r, s, t, 0.15)) && !f.things.some((q) => q.h > 1.3 && inRect(q.r, s, t, m)), dark = f.look === 'dark';
  for (const [j, w] of f.walls.entries()) {
    if (w.glass || w.h === 1.1 || f.id === 'cine') continue;
    const L = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]), u: Q = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L]; if (L < 2.4) continue;
    for (const e of [1, -1]) {
      const q = e > 0 ? face(k, w.a, w.b) : face(k, w.b, w.a), ok = (d: number) => { const a = e > 0 ? d : L - d, s = w.a[0] + u[0] * a - u[1] * 0.5 * e, t = w.a[1] + u[1] * a + u[0] * 0.5 * e; return inside(s, t) && free(s, t) && !(w.gaps ?? []).some(([g, h]) => a > g - 0.9 && a < h + 0.9); };
      for (let d = 1.2, i = j; d < L - 1; d += 2.4, i++) { if (!ok(d) || !ok(d - 0.9) || !ok(d + 0.9)) continue;
        const c = dark ? rgb(96, 88, 78) : rgb(160, 148, 130); for (const z of [-1.14, 1.06]) for (let m = 0; m < 2; m++) q.box('inn', d + z + m * 0.08 - 0.02, d + z + m * 0.08 + 0.02, f.y + 0.1, f.y + Math.min(3.3, f.h - 0.1), 0, 0.05, In(c)); q.box('inn', d - 1.2, d + 1.2, f.y, f.y + 0.14, 0, 0.03, In(shade(c, 0.5)));
        if (i % 4 === 3) q.box('inn', d - 0.36, d + 0.36, f.y + 0.7, f.y + 1.6, 0, 0.06, In(rgb(150, 50, 46), 0.05)), q.rect('inn', d - 0.3, d + 0.3, f.y + 1.16, f.y + 1.54, 0.065, In(rgb(196, 192, 184), 0.1)), q.box('inn', d - 0.1, d + 0.1, f.y + 1.9, f.y + 2, 0, 0.05, In(rgb(180, 50, 46), 1.2)), q.box('inn', d + 0.5, d + 0.66, f.y + 0.1, f.y + 0.62, 0.05, 0.2, In(rgb(150, 44, 42)));
        else if (i % 4 === 1) q.box('inn', d - 0.9, d + 0.9, f.y + 1, f.y + 2.5, 0, 0.05, In(BLACK)), along(q, 'folk', 0, d - 0.86, d + 0.86, f.y + 1.04, f.y + 2.46, 0.056, 3.9, i * 0.21, 0.7); else for (const z of i % 4 ? [0] : [-0.5, 0.5]) poster(q, d + z, f.y + (i % 4 ? 0.8 : 1.05), i % 4 ? 1.1 : 0.78, (i + n + (z > 0 ? 2 : 0)) % 6, 0, 0.75, i % 4 ? BLACK : c);
        for (const z of [-0.5, 0.5]) q.box('inn', d + z - 0.05, d + z + 0.05, f.y + 3, f.y + 3.05, 0, 0.3, In(LAMP, 3)); }
    }
  }
  f.pillars.forEach(([s, t], i) => { if (f.things.some((q) => q.k === 'clad' && inRect(q.r, s, t))) return; for (const [e, o] of [[0, 1], [0, -1], [1, 0], [-1, 0]].entries()) { if ((e + i) % 2) continue; const q = face(k, [s + o[0] * 0.4 - o[1] * 0.3, t + o[1] * 0.4 + o[0] * 0.3].map((v) => v) as Q, [s + o[0] * 0.4 + o[1] * 0.3, t + o[1] * 0.4 - o[0] * 0.3]); const g = (q.n[0] * (P(s + o[0], t + o[1])[0] - P(s, t)[0]) + q.n[1] * (P(s + o[0], t + o[1])[1] - P(s, t)[1])) > 0 ? q : face(k, [s + o[0] * 0.4 + o[1] * 0.3, t + o[1] * 0.4 - o[0] * 0.3], [s + o[0] * 0.4 - o[1] * 0.3, t + o[1] * 0.4 + o[0] * 0.3]); poster(g, g.len / 2, f.y + 1, 0.56, (i * 2 + e + n) % 6, 0, 0.7); } });
}
/** What hangs under every ceiling: air outlets, sprinklers, loudspeakers, cameras, printed hangings along the walks, green signs at the doors. */
function overhead(k: Kit, f: Floor, parts: Q[][], n: number) {
  const top = f.y + f.h, b = f.polys.flat(), s0 = Math.min(...b.map((p) => p[0])), s1 = Math.max(...b.map((p) => p[0])), t0 = Math.min(...b.map((p) => p[1])), t1 = Math.max(...b.map((p) => p[1])), ok = (s: number, t: number) => parts.some((p) => inPoly(p, s, t)) && !f.units.some((u) => inRect(u.r, s, t)), dark = f.look === 'dark' || f.look === 'raft' || f.look === 'slat', rim = In(dark ? rgb(70, 72, 76) : rgb(168, 168, 164)); let i = 0;
  const tall = f.id === 'cine'; if (!tall) for (let s = s0 + 3; s < s1; s += 6) for (let t = t0 + 3.2; t < t1; t += 6, i++) { if (!ok(s, t)) continue;
    const c = V([s, t], top - (f.h > 5 ? 0.9 : 0.05)); disc(k, c, 0.36, rim, 10), disc(k, [c[0], c[1] - 0.02, c[2]], 0.24, In(dark ? rgb(44, 46, 50) : rgb(190, 190, 186)), 8), disc(k, [c[0], c[1] - 0.03, c[2]], 0.1, rim, 5);
    const q = V([s + 1.4, t + 1.1], top - 0.14); k.bar('inn', q, [q[0], top, q[2]], 0.03, 0.03, In(STEEL)), disc(k, q, 0.05, In(rgb(150, 60, 50)), 6);
    if (i % 3 === 0) { const e = V([s - 1.5, t + 1.5], top - 0.2); k.box('inn', e[0], e[1] - 0.1, e[2], 0.1, 0.2, 0.08, 0.7, In(BLACK)), k.bar('inn', e, [e[0], top, e[2]], 0.02, 0.02, In(BLACK)); } if (i % 5 === 1) { const e = V([s + 1.5, t - 1.5], top - 0.16); disc(k, [e[0], e[1] + 0.01, e[2]], 0.11, In(rgb(176, 176, 172)), 8), k.tube('inn', e[0], e[2], 0.07, e[1] - 0.07, e[1] + 0.1, In(rgb(30, 32, 36)), 7); } }
  if (f.look !== 'slat' && (dark || f.look === 'bright')) for (let t = t0 + 3.4; t < t1; t += 6) for (let s = s0; s < s1 - 4; s += 4) if (ok(s + 0.1, t) && ok(s + 3.9, t) && !tall) { const y = top - (dark ? 0.34 : 0.95); if (dark) k.bar('inn', V([s, t], y), V([s + 4, t], y), 0.34, 0.26, In(rgb(58, 60, 65))), k.bar('inn', V([s, t + 0.5], y + 0.14), V([s + 4, t + 0.5], y + 0.14), 0.09, 0.09, In(rgb(90, 60, 52))); if (f.look !== 'raft') for (const e of [0.9, 2.9]) { const a = V([s + e, t - 0.8], y); k.bar('inn', a, [a[0] + 0.05, a[1] - 0.17, a[2] + 0.04], 0.1, 0.1, In(dark ? rgb(34, 35, 38) : rgb(190, 190, 188))), disc(k, [a[0] + 0.05, a[1] - 0.175, a[2] + 0.04], 0.05, In(LAMP, 4), 5); } k.bar('inn', V([s, t - 0.8], y + 0.02), V([s + 4, t - 0.8], y + 0.02), 0.04, 0.04, In(BLACK)); }
  const L = HANG[f.id] ?? [[s0 + (s1 - s0) * 0.35, 47.8, 't'], [s0 + (s1 - s0) * 0.62, 47.8, 't'], [s0 + (s1 - s0) * 0.8, 47.8, 't']]; L.forEach(([s, t, o], j) => { if (ok(s, t)) hang(k, [s, t], o as 's' | 't', f.h > 5 ? f.y + 3.4 : top - 0.98, top, 'way', (j + n) % 3, 1.7); });
  for (const w of f.walls) for (const [a, c] of w.gaps ?? []) { const l = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]), m = (a + c) / 2, p: Q = [w.a[0] + ((w.b[0] - w.a[0]) * m) / l, w.a[1] + ((w.b[1] - w.a[1]) * m) / l], q = face(k, w.a, w.b), e = q.len * (m / l); void p; for (const d of [0.19, -0.19]) q.box('inn', e - 0.24, e + 0.24, f.y + 2.58, f.y + 2.76, Math.min(d, 0), Math.max(d, 0), In(rgb(50, 140, 96), 0.9), true); }
}
/** Printed boards across a walk: where they hang, along which way they are read. */
const HANG: Partial<Record<string, [number, number, string][]>> = { w3: [[-70, 42, 't'], [-84, 42, 't'], [-98, 42, 't'], [-60.4, 50, 's']], w5: [[-90, 42.9, 't'], [-90, 56, 't'], [-72, 42.9, 't']], w6: [[-90, 42.9, 't'], [-72, 44, 't'], [-76, 56, 't']], c6: [[-17.6, 50, 's'], [2, 44, 't'], [-40, 44, 't'], [-17.6, 68.6, 't']], w4: [[-90, 42.9, 't'], [-74, 44, 't']] };
/** A board hung on two rods at p, read from both sides; `t`: across the way along s. */
function hang(k: Kit, p: Q, o: 's' | 't', y: number, top: number, c: Cell, i: number, w: number) {
  const a: Q = o === 't' ? [p[0], p[1] - w / 2] : [p[0] - w / 2, p[1]], b: Q = o === 't' ? [p[0], p[1] + w / 2] : [p[0] + w / 2, p[1]], h = w * (c === 'tag' ? 0.36 : 0.19);
  for (const q of [face(k, a, b), face(k, b, a)]) q.box('inn', 0, w, y, y + h, 0, 0.03, In(BLACK)), flat(q, c, i, 0.03, w - 0.03, y + 0.02, y + h - 0.02, 0.035, 0.8); const q = face(k, a, b); for (const u of [0.2, w - 0.2]) k.bar('inn', q.at(u, y + h, 0), q.at(u, top, 0), 0.02, 0.02, In(STEEL));
}

const sign = (k: Kit, q: Face, id: 'yongsan_i_mallin', u: number, y: number, h: number, col: RGB, d = 0.02, glow = 0.9) => void k.detail(() => q.letters(id, u, y, h, { col, d, t: 0.05, day: glow, night: glow, m: 'inn', ms: 'inn' }));
/** A board of directions hung from above: dark, white letters. */
function way(k: Kit, a: Q, b: Q, y: number, top: number, id: string) { k.detail(() => { const q = face(k, a, b), r = face(k, b, a); for (const e of [q, r]) e.box('inn', 0, e.len, y, y + 0.5, -0.06, 0, In(rgb(38, 42, 50), 0.2)), e.letters(id as 'yongsan_i_way3', e.len / 2, y + 0.14, 0.24, { col: rgb(224, 222, 214), d: 0.005, t: 0.01, day: 0.8, night: 0.8, m: 'inn', ms: 'inn' }); for (const u of [0.3, q.len - 0.3]) k.bar('inn', q.at(u, y + 0.5, 0), q.at(u, top, 0), 0.03, 0.03, In(STEEL)); }); }

/** What hangs over the eastern block's ground floor and its way in, drawn as a thing of its own (build.ts). */
export const overGround = (k: Kit) => k.detail(() => { const f = FLOORS.find((q) => q.id === 'e1')!; porch(k, f.y), groundFloor(k, f.y, f.h); });
/** A white raft under the dark: its belly, its edge, a line of light round it. */
function raft(k: Kit, c: Q, a: number, b: number, y: number, n = 40, pow = 0.62) {
  const at = (i: number, m: number, v: number): V3 => { const t = (i / n) * 6.2832, C = Math.cos(t), S = Math.sin(t); return V([c[0] + Math.sign(C) * Math.abs(C) ** pow * (a + m), c[1] + Math.sign(S) * Math.abs(S) ** pow * (b + m)], v); }, w = In(rgb(192, 190, 184), 0.1);
  for (let i = 0; i < n; i++) k.tri('inn', at(i, 0, y), at(i + 1, 0, y), V(c, y), w), k.quad('inn', at(i + 1, 0, y), at(i, 0, y), at(i, 0, y + 0.24), at(i + 1, 0, y + 0.24), w), k.quad('inn', at(i, 0.02, y - 0.012), at(i + 1, 0.02, y - 0.012), at(i + 1, -0.07, y - 0.012), at(i, -0.07, y - 0.012), In(LAMP, 3, 9));
  for (let s = c[0] - a + 1.2; s < c[0] + a - 0.8; s += 1.9) for (let t = c[1] - b + 0.9; t < c[1] + b - 0.6; t += 1.7) { const p = V([s, t], y - 0.02); k.box('inn', p[0], p[1], p[2], 0.1, 0.03, 0.1, 0.74, In(BLACK), true), disc(k, [p[0], p[1] - 0.005, p[2]], 0.06, In(LAMP, 5, 9), 6); }
}
/** A lamp of paper on its wire. */
const paper = (k: Kit, s: number, t: number, y: number, r: number, top: number) => { const p = V([s, t], y); ball(k, 'inn', p, r, In(rgb(226, 204, 160), 0.75), r > 0.24 ? 10 : 8), k.bar('inn', [p[0], y + r, p[2]], [p[0], top, p[2]], 0.01, 0.01, In(BLACK)); };
/** The ground floor of the eastern block over one's head: rafts and the name of the clothes' floor, white ducts and paper lamps over the bread, stars of tubes over the burgers. */
function groundFloor(k: Kit, y: number, h: number) {
  const top = y + h; raft(k, [35, 54.5], 9.8, 4.9, y + 2.92), raft(k, [28.4, 65.4], 3.8, 3.2, y + 2.92, 30), raft(k, [45.9, 70.6], 2.5, 4.4, y + 2.92, 30);
  for (const [a, b] of [[[29.4, 59.7], [40.6, 59.7]], [[24.9, 49.6], [24.9, 59.4]]] as [Q, Q][]) { const q = face(k, a, b); q.box('inn', 0, q.len, y + 2.46, y + 2.5, -0.05, 0, In(BLACK), true), void q.letters('yongsan_i_fashion', q.len / 2 - 0.3, y + 2.5, q.len > 10.5 ? 0.5 : 0.44, { col: rgb(220, 220, 214), d: 0.02, t: 0.05, day: 1.1, night: 1.1, m: 'inn', ms: 'inn' }); for (let u = 0.5; u < q.len; u += 1.6) k.bar('inn', q.at(u, y + 2.48, -0.02), q.at(u, top, -0.02), 0.012, 0.012, In(STEEL)); const m = q.len - 1; q.plate('inn', [[m, y + 2.5], [m + 0.5, y + 2.5], [m + 0.44, y + 2.82], [m + 0.58, y + 2.78], [m + 0.62, y + 2.9], [m + 0.36, y + 3], [m + 0.14, y + 3], [m - 0.12, y + 2.9], [m - 0.08, y + 2.78], [m + 0.06, y + 2.82]], 0.02, 0.05, In(rgb(220, 220, 214), 1.1)); }
  for (const s of [50.2, 54.4, 58.4]) { for (let t = 61.4; t < 75; t += 2.6) k.bar('inn', V([s, t], top - 0.3), V([s, t + 2.56], top - 0.3), s === 54.4 ? 0.9 : 0.55, 0.42, In(rgb(178, 177, 172), 0.07)); for (const t of [64, 69, 73.4]) { const p = V([s, t], top - 0.56); k.tube('inn', p[0], p[2], 0.17, p[1] - 0.1, p[1] + 0.1, In(rgb(170, 170, 166)), 9), disc(k, [p[0], p[1] - 0.101, p[2]], 0.14, In(rgb(52, 53, 56)), 9); } }
  const R = rng(91); for (let i = 0; i < 36; i++) paper(k, 48.9 + ((i * 0.618) % 1) * 10.4, 61.6 + (i / 36) * 13.6, y + 2.42 + R() * 0.55, [0.15, 0.2, 0.27][i % 3], top);
  for (const [s, t] of [[52, 51.6], [54.8, 53.6], [52.2, 55.8], [55, 57.8], [58.6, 52.6], [58.8, 56.6]]) for (let i = 0; i < 7; i++) { const a = i * 0.9, e = 0.45 + (i % 3) * 0.16, v = y + 2.66 + i * 0.07, c = Math.cos(a) * e, d = Math.sin(a) * e; k.bar('inn', V([s - c, t - d], v), V([s + c, t + d], v + (i % 2 ? 0.12 : -0.08)), 0.035, 0.035, In(LAMP, 3)); if (!i) k.bar('inn', V([s, t], v), V([s, t], top), 0.02, 0.02, In(BLACK)); }
  { const q = face(k, [60.9, 46.2], [60.9, 56.8]); for (let i = 0; i < 8; i++) q.box('inn', 0, q.len, y + 1.98 + i * 0.08, y + 2.045 + i * 0.08, -0.06, 0.02, In(rgb(196, 196, 192), 0.1), true); for (let i = 0; i < 5; i++) { const u = 1.2 + i * 2.05, p = q.at(u, y + 1.8, 0.1); k.tube('inn', p[0], p[2], 0.1, p[1], p[1] + 0.14, In(WARM, 2), 7); } }
  { const q = face(k, [60.28, 46.2], [60.28, 56.8]), g = In(rgb(176, 206, 160), 1), o = (u: number, v: number): V2 => [8.3 + u, y + 2.7 + v]; // (the sign of the burgers: a bun, leaves in a wave, meat, a bun)
    q.plate('inn', [o(-0.3, 0.36), o(0.3, 0.36), o(0.27, 0.46), o(0.16, 0.55), o(0, 0.58), o(-0.16, 0.55), o(-0.27, 0.46)], 0.02, 0.05, g), q.plate('inn', [o(-0.28, 0), o(0.28, 0), o(0.3, 0.1), o(-0.3, 0.1)], 0.02, 0.05, g), q.plate('inn', [o(-0.3, 0.14), o(0.3, 0.14), o(0.3, 0.19), o(-0.3, 0.19)], 0.02, 0.05, g); for (let i = 0; i < 8; i++) q.plate('inn', [o(-0.32 + i * 0.08, i % 2 ? 0.24 : 0.28), o(-0.24 + i * 0.08, i % 2 ? 0.28 : 0.24), o(-0.24 + i * 0.08, i % 2 ? 0.32 : 0.28), o(-0.32 + i * 0.08, i % 2 ? 0.28 : 0.32)], 0.02, 0.05, g); }
  // steamers of bamboo in stacks on the counter of the dumplings, one with its lid off
  for (let i = 0; i < 9; i++) { const p = V([61.75 + (i % 2) * 0.1, 67.2 + i * 0.94], 0), n = 2 + ((i * 7) % 4); for (let j = 0; j < n; j++) k.tube('inn', p[0], p[2], 0.17, y + 1.1 + j * 0.1, y + 1.19 + j * 0.1, In(shade(rgb(176, 140, 92), 0.9 + (j % 2) * 0.16), 0.05), 10); if (i % 3 === 1) for (let j = 0; j < 4; j++) ball(k, 'inn', [p[0] + Math.cos(j * 1.57) * 0.07, y + 1.12 + n * 0.1, p[2] + Math.sin(j * 1.57) * 0.07], 0.045, In(rgb(204, 198, 184), 0.1), 6, 0.8); }
}
/** The way in through the arcade: pictures in frames between slats, a counter of lamps along the foot, mats, leaves of glass folded back. */
function porch(k: Kit, y: number) {
  const [s0, t0, s1, t1] = PORCH; for (const q of [face(k, [s0 + 0.02, t1], [s0 + 0.02, t0]), face(k, [s1 - 0.02, t0], [s1 - 0.02, t1])]) { for (let u = 0.2; u < q.len; u += 0.14) if (Math.abs(((u + 0.35) % 2.4) - 1.2) > 0.72) q.box('inn', u - 0.025, u + 0.025, y + 0.1, y + 3.1, 0, 0.05, In(rgb(146, 116, 80), 0.04)); for (let i = 0; i < 3; i++) poster(q, 0.85 + i * 2.4 + (q.len - 6.6) / 2, y + 0.75, 1.2, (i * 2 + (q.n[0] > 0 ? 1 : 0)) % 6, 0, 0.9); q.box('inn', 0, q.len, y + 3.02, y + 3.06, 0, 0.08, In(WARM, 2.4), true), q.box('inn', 0, q.len, y, y + 0.1, 0, 0.06, In(rgb(70, 66, 60))); }
  for (const s of [s0 + 0.1, s1 - 0.1]) for (const t of [t0 + 0.5, t1 - 1.4]) { const q = face(k, [s, t], [s, t + 1]); q.pane(0, 1, y + 0.05, y + 2.7, 0, 0.1, 1), q.box('inn', 0, 1, y + 1, y + 1.05, -0.04, 0.04, In(STEEL), true); }
  for (let i = 0; i < 2; i++) { const t = t0 - 0.5 - i * 1.5; level(k, [[s0 + 0.5, t - 1.3], [s1 - 0.5, t - 1.3], [s1 - 0.5, t], [s0 + 0.5, t]], y + 0.014, In(i ? rgb(96, 92, 86) : rgb(70, 70, 72)), 0); }
}
/** The drum: long hangings in a ring, a ring of running words over the counter, paper and gilt balls under the lamps' rings, round lamps on a wire along the glass. */
function drumFair(k: Kit, y: number) {
  const top = 9.68, c = DRUM, at = (a: number, r: number, v: number): V3 => V([c[0] + Math.sin(a) * r, c[1] + Math.cos(a) * r], v);
  for (let i = 0; i < 8; i++) { const a = -1.75 + i * 0.5, r = 8.3, w = 0.095, lo = 4.55, hi = lo + 4.72; for (const e of [1, -1]) art(k, [at(a + w * e, r, lo), at(a - w * e, r, lo), at(a - w * e, r, hi), at(a + w * e, r, hi)], 'tall', i % 4, 0.35); for (const v of [lo, hi]) k.bar('inn', at(a - w - 0.01, r, v), at(a + w + 0.01, r, v), 0.05, 0.05, In(rgb(120, 92, 62))); for (const e of [-1, 1]) k.bar('inn', at(a + e * w, r, hi), at(a + e * w, r, top), 0.01, 0.01, In(STEEL)); }
  const m: Q = [c[0], 62.4], N = 36, e = (i: number, r: number, v: number): V3 => V([m[0] + Math.cos((i / N) * 6.2832) * r, m[1] + Math.sin((i / N) * 6.2832) * r], v); for (let i = 0; i < N; i++) { const a = (i % 6) / 6; card(k, [e(i + 1, 3.3, y + 3.5), e(i, 3.3, y + 3.5), e(i, 3.3, y + 4.05), e(i + 1, 3.3, y + 4.05)], 'tick', 0, 1, [1, 1, 1], 1 - a - 0.1666, 1 - a), k.quad('inn', e(i, 3.0, y + 3.5), e(i + 1, 3.0, y + 3.5), e(i + 1, 3.0, y + 4.05), e(i, 3.0, y + 4.05), In(STEEL, 0.1)), k.quad('inn', e(i, 3.3, y + 3.5), e(i + 1, 3.3, y + 3.5), e(i + 1, 3.0, y + 3.5), e(i, 3.0, y + 3.5), In(WARM, 1.6)), i % 9 === 0 && k.bar('inn', e(i, 3.15, y + 4.05), e(i, 3.15, top), 0.018, 0.018, In(STEEL)); }
  { const q = face(k, [m[0] - 1, m[1] + 2.6], [m[0] + 1, m[1] + 2.6]); void q.letters('yongsan_info', 1, y + 0.42, 0.4, { col: rgb(150, 92, 58), d: 0.02, t: 0.03, day: 0.3, night: 0.4, m: 'inn', ms: 'inn' }); for (let i = 0; i < 10; i++) { const a = i * 0.63 + 0.3, p = V([m[0] + Math.cos(a) * 2.28, m[1] + Math.sin(a) * 2.28], y + 1.1), w = V([m[0] + Math.cos(a) * 3.28, m[1] + Math.sin(a) * 3.28], 0), l = Math.hypot(w[0] - p[0], w[2] - p[2]), n: Q = [(w[0] - p[0]) / l, (w[2] - p[2]) / l]; k.box('inn', p[0], p[1], p[2], 0.12, 0.03, 0.08, Math.atan2(n[0], n[1]), In(BLACK)); for (let j = 0; j < 2; j++) { const u = j ? 0.02 : -0.11, e2 = (x: number, v: number, z: number): V3 => [p[0] + n[1] * x - n[0] * z, p[1] + v, p[2] - n[0] * x - n[1] * z]; card(k, [e2(u, 0.02, -0.04), e2(u + 0.09, 0.02, -0.04), e2(u + 0.09, 0.2, 0.04), e2(u, 0.2, 0.04)], i % 3 === 2 ? 'cover' : 'post', (i + j * 2) % 6, 0.25); } } for (const a of [0.9, 3.4, 5.4]) { const p = V([m[0] + Math.cos(a) * 2.2, m[1] + Math.sin(a) * 2.2], y + 1.1); k.tube('inn', p[0], p[2], 0.09, p[1], p[1] + 0.16, In(WHITE), 8), bush(k, p[0], p[1] + 0.12, p[2], 0.22, Math.round(a * 9)); } }
  const R = rng(12); for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 0.5 + 0.52 * Math.sqrt(i) * 1.05, p = V([m[0] + Math.cos(a) * r, m[1] + Math.sin(a) * r], 6.6 + R() * 2.3), q = 0.17 + R() * 0.24; ball(k, 'inn', p, q, i % 3 ? In(rgb(206, 196, 176), 0.35) : In(rgb(168, 128, 62), 0.12), 10), k.bar('inn', [p[0], p[1] + q, p[2]], [p[0], top, p[2]], 0.01, 0.01, In(STEEL)); }
  const W = (i: number): V3 => { const a = -1.72 + (i / 34) * 3.44; return at(a, 10, y + 3.1 + 0.28 * Math.sin(i * 1.3)); }; for (let i = 0; i < 34; i++) k.bar('inn', W(i), W(i + 1), 0.014, 0.014, In(BLACK)), Math.abs(i - 16.5) > 2 && ball(k, 'inn', W(i), 0.11, In(LAMP, 2.2), 7);
  // (the fair's picture laid on the floor where one turns to the moving stairs)
  art(k, [V([-1.9, 48.9], y + 0.018), V([2.7, 48.9], y + 0.018), V([2.7, 47.54], y + 0.018), V([-1.9, 47.54], y + 0.018)], 'fest', 0, 0.02, 0, 1, [0.72, 0.72, 0.72]);
  // (a mat and rows of pale stone on the way from the doors, a round of darker stone under the counter)
  for (const [r0, r1, l] of [[3.2, 3.5, rgb(122, 96, 68)], [5.4, 5.6, rgb(150, 128, 98)], [7.6, 7.7, rgb(122, 116, 108)]] as [number, number, RGB][]) for (let i = 0; i < N; i++) k.quad('inn', e(i, r0, y + 0.012), e(i, r1, y + 0.012), e(i + 1, r1, y + 0.012), e(i + 1, r0, y + 0.012), In(l)); level(k, [[c[0] - 2.4, 69.4], [c[0] + 2.4, 69.4], [c[0] + 2.4, 71.4], [c[0] - 2.4, 71.4]], y + 0.014, In(rgb(78, 76, 74)), 0);
}
/** How far back a small shop's counter stands on the food floor. */
const D1 = 1;
const EXTRA: Partial<Record<string, (k: Kit, f: Floor) => void>> = {
  // the drum's door: a ramp up from the pavement inside the glass, the name over the counter, mats
  c1: (k, f) => {
    const q = face(k, [DRUM[0] - 2.6, 74.9], [DRUM[0] + 2.6, 74.9]); k.quad('inn', q.at(0, 0.36, 0), q.at(5.2, 0.36, 0), q.at(5.2, F1 + 0.01, -3.4), q.at(0, F1 + 0.01, -3.4), In(rgb(120, 118, 114)), [[1000, 0], [1005.2, 0], [1005.2, 3.4], [1000, 3.4]]);
    k.detail(() => drumFair(k, f.y)), way(k, [-18, 58.1], [-12.4, 58.1], f.y + 2.7, f.y + 4, 'yongsan_i_way3'), way(k, [1.4, 47.2], [1.4, 50.6], f.y + 2.62, f.y + f.h, 'yongsan_i_eat');
  },
  c2: (k, f) => { // the slab's edge and the ceiling over the door's two storeys, rings of lamps in it
    const fr = face(k, [-20, 58.15], [0, 58.15]); fr.rect('inn', 0, 20, f.y + f.h, 9.8, 0, In(rgb(170, 168, 162))), level(k, FOOT, 9.72, In(rgb(186, 182, 174), 0.05), 0, true);
    const y = 9.4, c: V3 = V([DRUM[0], 64], y - 0.04); for (const [r, g] of [[6, 1.5], [3.6, 1.5]]) for (let i = 0; i < 40; i++) { const a = (i / 40) * 6.2832, b = ((i + 1) / 40) * 6.2832, e = (q: number, m: number): V3 => [c[0] + Math.cos(q) * m, c[1], c[2] + Math.sin(q) * m]; k.quad('inn', e(a, r), e(b, r), e(b, r + 0.16), e(a, r + 0.16), In(LAMP, g * 1.6, 9)); }
    way(k, [-18, 50.9], [-15, 50.9], f.y + 2.6, f.y + f.h, 'yongsan_i_way3');
  },
  // the hall's level: the tall room with the long moving stair, doors in black steel to the station, a screen along it
  c3: (k, f) => {
    const y = f.y, y0 = y + f.h, top = F4 - 0.9, R: R4 = [-20, 38.4, 15, 43];
    for (const [a, b, lo] of [[[15, 43], [-20, 43], y0], [[-20, 43], [-20, 38.4], y0], [[-20, 38.4], [15, 38.4], y0], [[15, 38.4], [15, 43], y0]] as [Q, Q, number][]) { const q = face(k, a, b); q.rect('inn', 0, q.len, lo, top + 0.9, 0, In(rgb(150, 132, 112))); k.detail(() => { for (let u = 1; u < q.len; u += 2.4) q.box('inn', u - 0.06, u + 0.06, lo, top, 0, 0.12, In(rgb(112, 92, 72)), true); }); }
    for (const p of pieces({ ...f, polys: [[[R[0], R[1]], [R[2], R[1]], [R[2], R[3]], [R[0], R[3]]]] }, [[-15.6, 38.9, 3, 42.7]])) level(k, p, top, In(rgb(84, 70, 56)), 0, true);
    const q = face(k, [13, 42.94], [-15, 42.94]); q.pic('yongsan_led', 1, 15, y0 + 0.9, y0 + 4.4, -0.14, 1, 6), k.detail(() => q.box('inn', 0, q.len, y0 - 0.1, y0, -0.06, 0.06, In(WARM, 1.8), true));
    k.detail(() => { for (let s = 4; s < 14; s += 3) disc(k, V([s, 41], top - 0.03), 0.3, In(LAMP, 2.4, 9), 12); });
    arch(k, [-7.2, 38.45], [-13.8, 38.45], y); for (const u of [0.6, 5.2]) { const g = face(k, [-7 + u, 38.45], [-3.4 + u, 38.45]); g.pic('yongsan_dopa', 0.4, 2.6, y + 0.9, y + 4.6, 0.06, 0.9, 6), g.box('inn', 0.3, 2.7, y + 0.8, y + 4.7, 0, 0.05, In(BLACK), true); } { const h = face(k, [-19.94, 53.4], [-19.94, 44.4]); h.pic('yongsan_led', 1, 8, y + 2.4, y + 4.2, 0.06, 0.8, 6); } way(k, [-4.6, 45], [0.8, 45], y + 3.6, y0, 'yongsan_i_garden4');
  },
  // the way in through the arcade
  e1: (k, f) => {
    const [s0, t0, s1, t1] = PORCH, y = PORCH_Y[1]; const q = face(k, [s0, t1], [s1, t1]); k.quad('inn', q.at(0, y + 0.01, 0), q.at(q.len, y + 0.01, 0), q.at(q.len, F1 + 0.01, -(t1 - t0)), q.at(0, F1 + 0.01, -(t1 - t0)), In(rgb(122, 118, 112)), [[1000, 0], [1004, 0], [1004, 7], [1000, 7]]);
    for (const s of [s0, s1]) face(k, [s, t0], [s, t1]).rect('inn', 0, t1 - t0, -0.3, f.y + 0.02, 0, In(rgb(96, 92, 86)));
    level(k, [[s0, t0], [s1, t0], [s1, t1], [s0, t1]], f.y + 3.2, In(rgb(200, 190, 172), 0.1), 0, true); k.detail(() => { for (let t = t0 + 1; t < t1; t += 1.6) disc(k, V([(s0 + s1) / 2, t], f.y + 3.17), 0.22, In(WARM, 3, 9), 10); });
    way(k, [44.4, 60.2], [48.2, 60.2], f.y + 2.62, f.y + f.h, 'yongsan_i_eat'), way(k, [24.4, 45.9], [24.4, 49.4], f.y + 2.62, f.y + f.h, 'yongsan_i_square');
  },
  // the second storey of clothes: its name in light under a frame of steel, read from both ways in, ribs of steel over the racks
  e2: (k, f) => k.detail(() => { const y = f.y, top = y + f.h; for (const [a, b] of [[[40, 59.4], [28, 59.4]], [[24.9, 49.8], [24.9, 58.8]], [[48.4, 59.4], [58, 59.4]]] as [Q, Q][]) { const q = a[0] === 40 ? face(k, b, a) : face(k, a, b); void q.letters('yongsan_i_musin', q.len / 2, y + 2.52, 0.5, { col: rgb(206, 222, 224), d: 0.02, t: 0.05, day: 1.1, night: 1.1, m: 'inn', ms: 'inn' }), q.box('inn', 0, q.len, y + 3.1, y + 3.14, -0.03, 0.01, In(STEEL), true), q.box('inn', 0, q.len, y + 2.44, y + 2.47, -0.03, 0.01, In(STEEL), true); for (const u of [0.1, q.len - 0.1]) k.bar('inn', q.at(u, y + 2.44, -0.01), q.at(u, top, -0.01), 0.03, 0.03, In(STEEL)); }
    for (const [s0, s1] of [[25.4, 42], [48.2, 59.6]]) { for (let t = 50; t < 59.2; t += 1.5) k.bar('inn', V([s0, t], top - 0.62), V([s1, t], top - 0.62), 0.05, 0.05, In(rgb(110, 114, 118))); for (let s = s0; s < s1 + 0.1; s += 2.1) k.bar('inn', V([s, 49.8], top - 0.57), V([s, 59.1], top - 0.57), 0.05, 0.05, In(rgb(110, 114, 118))); for (let s = s0 + 1.05, i = 0; s < s1; s += 2.1, i++) for (let t = 50.75 + 1.5 * (i % 2); t < 59; t += 3) level(k, [[s - 0.5, t - 0.2], [s + 0.5, t - 0.2], [s + 0.5, t + 0.2], [s - 0.5, t + 0.2]], top - 0.64, In(LAMP, 2.6, 9), 0, true); } }),
  e4: (k, f) => way(k, [19.6, 47], [19.6, 50], f.y + 2.7, f.y + f.h, 'yongsan_i_garden4'),
  // the garden's storey: a lantern of books on brass hung in the drum, ivy, a long table of plants
  c4: (k, f) => {
    lantern(k, V([-24.4, 51.2], f.y + 2.75), 2.4); way(k, [-49, 40.4], [-44, 40.4], f.y + 2.7, f.y + f.h, 'yongsan_i_garden4');
    k.detail(() => { const top = f.y + f.h, R = rng(44); for (const [s0, s1, t0, t1, n] of [[-27, -19.4, 53, 68.6, 9], [-0.8, 7, 56, 66, 7], [-15, -5.6, 68.4, 78, 9]]) for (let i = 0; i < n; i++) paper(k, s0 + ((i * 0.618) % 1) * (s1 - s0), t0 + ((i + 0.5) / n) * (t1 - t0), f.y + 2.5 + R() * 0.6, [0.17, 0.24, 0.3][i % 3], top); for (const [s, t] of [[-18.4, 52], [-3.4, 52], [-18.2, 69.6], [-2.6, 67], [2, 54], [-26.6, 51.4]]) { const p = V([s, t], f.y + 2.9); k.tube('inn', p[0], p[2], 0.22, p[1], p[1] + 0.22, In(rgb(120, 98, 74)), 9), bush(k, p[0], p[1] - 0.12, p[2], 0.5, Math.round(s * 7)), bush(k, p[0], p[1] + 0.1, p[2], 0.42, Math.round(t * 5)); for (const e of [-0.2, 0.2]) k.bar('inn', [p[0] + e, p[1] + 0.2, p[2]], [p[0] + e * 0.1, top, p[2]], 0.012, 0.012, In(BLACK)); } });
    k.detail(() => { const q = face(k, [-33.6, 45.7], [-29.6, 45.7]); for (let i = 0; i < 7; i++) { const p = q.xz(0.3 + i * 0.57, -0.4 - (i % 2) * 0.5); k.tube('inn', p[0], p[1], 0.12, f.y + 0.8, f.y + 1.02, In([rgb(190, 184, 172), rgb(150, 96, 66), rgb(96, 104, 96)][i % 3]), 8), bush(k, p[0], f.y + 1, p[1], 0.3 + (i % 3) * 0.08, 800 + i); } });
  },
  c5: (k, f) => lantern(k, V([-22.4, 52], f.y + 2.8), 2),
  // the joyful station: a wall of light, its name, a band of cakes round the bakery
  w3: (k, f) => {
    const y = f.y, q = face(k, [-57.2, 60.9], [-62.4, 60.9]), a = face(k, [-57.3, 41.3], [-57.3, 47]), m = face(k, [-91, 60.94], [-106, 60.94]); void q;
    m.pic('yongsan_i_media', 0.5, 14.5, y + 0.4, y + 3.9, -0.1, 1, 6), m.box('inn', 0.3, 14.7, y + 0.2, y + 4.1, -0.2, -0.12, In(BLACK), true); void a;
    const c: Q = [-71, 48.6], n = 30, at = (i: number, r: number, h: number): V3 => V([c[0] + Math.cos((i / n) * 6.2832) * r * 1.35, c[1] + Math.sin((i / n) * 6.2832) * r], y + h), s = k.page.at('yongsan_i_cake');
    for (let i = 0; i < n; i++) for (const g of [0, 1]) { const u = s.u0 + ((s.u1 - s.u0) * ((i * 3) % n)) / n, v = u + ((s.u1 - s.u0) * 3) / n, e = g ? [i + 1, i] : [i, i + 1], r = g ? 4.6 : 4.55; k.quad('pic', at(e[0], r, 3.2), at(e[1], r, 3.2), at(e[1], r, 4), at(e[0], r, 4), { col: [1, 1, 1], aux: [0.9, 6, 1] }, g ? [[v, s.v0], [u, s.v0], [u, s.v1], [v, s.v1]] : [[v, s.v0], [u, s.v0], [u, s.v1], [v, s.v1]]); }
    k.detail(() => { for (let i = 0; i < n; i += 5) k.bar('inn', at(i, 4.58, 4), at(i, 4.58, f.h), 0.03, 0.03, In(STEEL)); });
    const w = face(k, [-57.2, 36.9], [-48.2, 36.9]); void w; const e = face(k, [-48.3, 41.02], [-57, 41.02]); e.box('inn', 0, 2.1, y, y + 3.4, 0, 0.05, In(rgb(74, 64, 54))), e.box('inn', 4.9, 8.7, y, y + 3.4, 0, 0.05, In(rgb(74, 64, 54)));
    sign(k, e, 'yongsan_i_joy' as 'yongsan_i_mallin', 6.8, y + 2.4, 0.42, rgb(222, 220, 214), 0.06), sign(k, e, 'yongsan_i_joyen' as 'yongsan_i_mallin', 6.8, y + 2.05, 0.2, rgb(222, 220, 214), 0.06);
    (['yongsan_i_fivef', 'yongsan_i_amor', 'yongsan_i_ninten', 'yongsan_i_plays'] as const).forEach((id, i) => sign(k, e, id as never, 6.8, y + 1.65 - i * 0.3, 0.17, [rgb(196, 74, 60), rgb(96, 160, 112), rgb(196, 156, 84), rgb(110, 146, 206)][i], 0.06));
    k.detail(() => {
      // a band of running words in a long ring over the round counter; the lottery shop's scalloped awning; the consoles' curved glass with its blue band
      const C2: Q = [-90, 46], N = 32, e = (i: number, m: number, h: number): V3 => V([C2[0] + Math.cos((i / N) * 6.2832) * (5 + m), C2[1] + Math.sin((i / N) * 6.2832) * (2.3 + m)], y + h); for (let i = 0; i < N; i++) { const a = (i % 4) / 4; card(k, [e(i + 1, 0, 3.3), e(i, 0, 3.3), e(i, 0, 3.72), e(i + 1, 0, 3.72)], 'tick', 0, 1, [1, 1, 1], 1 - a - 0.25, 1 - a), k.quad('inn', e(i, -0.35, 3.3), e(i + 1, -0.35, 3.3), e(i + 1, -0.35, 3.72), e(i, -0.35, 3.72), In(STEEL, 0.1)), k.quad('inn', e(i, 0, 3.3), e(i + 1, 0, 3.3), e(i + 1, -0.35, 3.3), e(i, -0.35, 3.3), In(rgb(176, 180, 182), 0.2)), i % 8 === 0 && k.bar('inn', e(i, -0.1, 3.72), e(i, -0.1, f.h), 0.025, 0.025, In(STEEL)); }
      const aw = face(k, [-78.8, 40.62], [-68, 40.62]); for (let i = 0; i < 24; i++) { const a = i * 0.45, c = i % 2 ? rgb(196, 190, 180) : rgb(146, 44, 46); k.quad('inn', aw.at(a, y + 3, 0.55), aw.at(a + 0.45, y + 3, 0.55), aw.at(a + 0.45, y + 3.5, 0.02), aw.at(a, y + 3.5, 0.02), In(c, 0.05)), aw.plate('inn', [[a, y + 3], [a + 0.45, y + 3], [a + 0.36, y + 2.84], [a + 0.09, y + 2.84]], 0.55, 0.55, In(c, 0.05)); }
      const ps = Array.from({ length: 8 }, (_, i): Q => { const a = (i / 8) * 1.5708; return [-90.2 - 2 + Math.sin(a) * 2, 38.7 + Math.cos(a) * 2]; }); ps.slice(1).forEach((b, i) => { const q = face(k, ps[i], b); q.pane(0, q.len, y + 0.1, y + 2.6, 0, 0.1, 1), q.box('inn', 0, q.len, y + 2.2, y + 2.42, 0, 0.02, In(rgb(48, 84, 152), 0.6), true); });
      for (const [s, t, h, r] of [[-89.4, 41.4, 2.7, 0.3], [-89, 41.2, 2.35, 0.24], [-89.8, 41.3, 2.2, 0.26]]) { const p = V([s, t], y + h); ball(k, 'inn', p, r, In(rgb(200, 200, 196), 0.1), 8), k.bar('inn', p, V([-89.3, 41], y + 0.9), 0.008, 0.008, In(rgb(180, 180, 176))); }
    });
    way(k, [-60, 47.2], [-60, 52], y + 3.5, y + f.h, 'yongsan_i_arcade');
  },
  w5: (k, f) => { // the letters of the shelves hung before them, pale panels under the black ceiling, a wall of shelves to the ceiling in the south
    lantern(k, V([-101.3, 46.9], f.y + 2.75), 2.6); k.detail(() => { [[-103.4, 44.5, 0], [-103.4, 49.3, 1], [-103.4, 54.1, 2]].forEach(([s, t, i]) => hang(k, [s, t], 't', f.y + 2.3, f.y + f.h, 'tag', i, 0.95)), hang(k, [-79.3, 50.2], 's', f.y + 2.3, f.y + f.h, 'tag', 3, 0.95), hang(k, [-76, 53.4], 's', f.y + 2.3, f.y + f.h, 'tag', 4, 0.95), hang(k, [-71, 50.4], 's', f.y + 2.3, f.y + f.h, 'tag', 5, 1.1);
      for (const [s0, s1, t0, t1] of [[-110, -99, 42, 57], [-83, -66, 42.4, 56]]) for (let t = t0; t < t1; t += 2.2) level(k, [[s0, t], [s1, t], [s1, t + 1.6], [s0, t + 1.6]], f.y + f.h - 0.16, In(rgb(182, 177, 166), 0.08), 0, true), level(k, [[s0, t + 1.68], [s1, t + 1.68], [s1, t + 1.74], [s0, t + 1.74]], f.y + f.h - 0.17, In(WARM, 1.6), 0, true);
      const w = face(k, [-58.2, 61], [-106, 61]); for (const [a, b] of [[40.4, 47.4]]) { for (let u = a; u < b - 0.2; u += 1.17) for (let i = 0; i < 7; i++) board(w, u + 0.03, u + 1.14, f.y + 0.3 + i * 0.44, 0.44, -0.3, 0.26, i % 3 === 2 ? 'cover' : 'spine', i * 7 + Math.round(u * 3), 0.1, rgb(130, 112, 90), false), i || w.box('inn', u - 0.03, u + 0.03, f.y, f.y + 3.5, 0, 0.32, In(rgb(118, 100, 80))); for (let i = 1; i < 8; i++) w.rect('inn', a, b, f.y + 0.23 + i * 0.44, f.y + 0.26 + i * 0.44, 0.04, In(WARM, 1)); } });
  },
  // the model makers' floor: rings of light over the round counter, arches of cyan at the front of the robots' shop
  w6: (k, f) => {
    const c: Q = [-101.2, 49.2], n = 44, at = (i: number, r: number, h: number): V3 => V([c[0] + Math.cos((i / n) * 6.2832) * r, c[1] + Math.sin((i / n) * 6.2832) * r], f.y + h);
    for (let i = 0; i < n; i++) { k.quad('inn', at(i, 2.2, 3.1), at(i + 1, 2.2, 3.1), at(i + 1, 3.5, 3.1), at(i, 3.5, 3.1), In(rgb(206, 180, 150), 0.3)), k.quad('inn', at(i, 3.5, 3.1), at(i + 1, 3.5, 3.1), at(i + 1, 3.5, 3.35), at(i, 3.5, 3.35), In(STEEL)), k.quad('inn', at(i, 2.2, 3.1), at(i + 1, 2.2, 3.1), at(i + 1, 2.2, 3.35), at(i, 2.2, 3.35), In(CYAN, 1.2)); k.detail(() => { if (!i) { const g = face(k, [-80.4, 56.9], [-97.6, 56.9]); for (let u = 0.6; u < g.len; u += 1.35) { const p = g.xz(u, 0.05); bush(k, p[0], f.y + 2.35 + 0.35 * (Math.round(u * 3) % 2), p[1], 0.62, 300 + Math.round(u * 9)); } Array.from({ length: 10 }, (_, j) => { const a = at(j * 4.4, 2.9, 3.08); k.bar('inn', a, [a[0], a[1] - 0.2, a[2]], 0.1, 0.1, In(rgb(176, 176, 172))), disc(k, [a[0], a[1] - 0.205, a[2]], 0.05, In(LAMP, 4), 5); }); } for (const r of [4.3, 5.1]) k.quad('inn', at(i, r, 3.6), at(i + 1, r, 3.6), at(i + 1, r + 0.1, 3.6), at(i, r + 0.1, 3.6), In(LAMP, 3, 9)); }); }
  },
  // the food floor: lamps of every stall's tables, baskets of green hung between them, curtains over the small shops' counters
  c6: (k, f) => {
    k.detail(() => {
      const top = f.y + f.h, lamp = (s: number, t: number, h: number, c: RGB, r: number) => { const p = V([s, t], f.y + h); for (let i = 0; i < 10; i++) { const a = (q: number, m: number, v: number): V3 => [p[0] + Math.cos((q / 10) * 6.2832) * m, p[1] + v, p[2] + Math.sin((q / 10) * 6.2832) * m]; k.quad('inn', a(i, r, 0), a(i + 1, r, 0), a(i + 1, r * 0.3, r * 0.8), a(i, r * 0.3, r * 0.8), In(c, 0.15)); } disc(k, [p[0], p[1] + 0.02, p[2]], r * 0.8, In(WARM, 2.4), 10), k.bar('inn', [p[0], p[1] + r * 0.8, p[2]], [p[0], top, p[2]], 0.012, 0.012, In(BLACK)); };
      for (const [s0, s1, t, n] of [[-26.4, -20.4, 55.6, 4], [-26.4, -20.6, 59.7, 5], [-26.6, -20.6, 63.8, 4], [0, 6, 56.2, 4], [0.2, 6.2, 60.3, 5], [0.2, 6.2, 64.2, 5], [-13.4, -7.4, 75.4, 5], [-14.6, -6.6, 50, 5]]) for (let i = 0; i < n; i++) lamp(s0 + ((s1 - s0) * i) / (n - 1), t, 2.25 + 0.12 * (i % 2), [rgb(150, 96, 60), rgb(74, 92, 82), rgb(170, 148, 112)][Math.round(t) % 3], 0.24);
      for (const [s, t] of [[-29, 51], [-23.6, 61.2], [-17.8, 70.4], [3.2, 58.6], [-3.4, 73.8]]) { const p = V([s, t], f.y + 2.9); k.tube('inn', p[0], p[2], 0.22, p[1], p[1] + 0.22, In(rgb(120, 98, 74)), 9), bush(k, p[0], p[1] - 0.12, p[2], 0.5, Math.round(s * 7)), bush(k, p[0], p[1] + 0.1, p[2], 0.42, Math.round(s * 5)); for (const e of [-0.2, 0.2]) k.bar('inn', [p[0] + e, p[1] + 0.2, p[2]], [p[0] + e * 0.1, top, p[2]], 0.012, 0.012, In(BLACK)); }
      for (const u of f.units) { const q = front(k, u.r, u.o), c = rgb(...u.c); for (let a = 0.3; a < q.len - 0.8; a += 0.72) q.box('inn', a, a + 0.66, f.y + 2.08, f.y + 2.6, -0.52, -0.5, In(shade(c, 0.9 + 0.15 * (Math.round(a) % 2)), 0.05), true); for (let a = 1; a < q.len - 0.6; a += 1.5) { const p = q.xz(a, -0.35); k.tube('inn', p[0], p[1], 0.18, f.y + 0.62, f.y + 0.68, In(rgb(150, 112, 78)), 9), k.tube('inn', p[0], p[1], 0.025, f.y, f.y + 0.62, In(BLACK), 5), flat(q, 'dish', Math.round(a) % 5, a - 0.3, a + 0.3, f.y + 0.3, f.y + 0.84, -D1 + 0.01, 0.5); } }
    });
  },
  // the cinema: a tall dark hall, slanting screens on both sides, the popcorn bar under the largest, posters, a stair up to the screens
  cine: (k, f) => {
    const [s0, t0, s1, t1] = CINE, y = F6, w = s1 - s0, back = face(k, [s0, t0 + 0.05], [s1, t0 + 0.05]), left = face(k, [s1 - 0.05, t0], [s1 - 0.05, t1]), right = face(k, [s0 + 0.05, t1], [s0 + 0.05, t0]);
    back.pic('yongsan_i_cine', 1, w - 4, y + 3.3, y + 8.6, 0.5, 0.75, 6), back.box('inn', 0.8, w - 3.8, y + 3.1, y + 8.8, 0, 0.45, In(BLACK), true), back.box('inn', 0, w, y + 2.6, y + 3, 0, 1.2, In(rgb(92, 62, 44)), true), back.box('inn', 0, w, y + 2.56, y + 2.6, 0, 1.2, In(WARM, 2), true);
    k.detail(() => { for (let u = 1.6; u < 23; u += 2.5) back.pic('menu', u, u + 2.2, y + 1.7, y + 2.45, 0.06, 1, 6); back.box('inn', 1, 24, y, y + 1, 0.02, 0.6, In(rgb(120, 124, 126)), true); for (let u = 1.4; u < 23; u += 1.9) back.box('inn', u, u + 1.1, y + 1, y + 1.6, 0.08, 0.5, In(rgb(196, 160, 84), 0.9), true); });
    sign(k, back, 'yongsan_i_popcorn' as never, 12, y + 2.68, 0.26, WARM, 1.22), sign(k, back, 'yongsan_i_soda' as never, 32, y + 2.68, 0.26, rgb(206, 110, 90), 1.22), sign(k, back, 'yongsan_czv' as never, w / 2, y + 9, 0.5, rgb(196, 52, 46), 0.3);
    k.detail(() => { for (let u = 27; u < 38; u += 1.1) back.box('inn', u, u + 0.9, y + 0.5, y + 2, 0, 0.6, In(rgb(60, 62, 66)), true), back.rect('inn', u + 0.12, u + 0.78, y + 1.25, y + 1.85, 0.61, In(rgb(190, 90, 60), 1)); });
    for (const [q, a, b, n] of [[right, 6, 22, 1], [left, 20, 41, 2]] as [Face, number, number, number][]) { // (a screen that leans out over the hall, posters under it)
      const p = k.page.at('yongsan_i_cine'); k.quad('pic', q.at(a, y + 3.6, 0.3), q.at(b, y + 4.8, 0.3), q.at(b, y + 8.4, 1.5), q.at(a, y + 8.6, 1.5), { col: [1, 1, 1], aux: [0.75, 6, 1] }, [[p.u0, p.v0], [p.u1, p.v0], [p.u1, p.v1], [p.u0, p.v1]]); k.quad('inn', q.at(b, y + 4.7, 0.2), q.at(a, y + 3.5, 0.2), q.at(a, y + 8.7, 1.4), q.at(b, y + 8.5, 1.4), In(BLACK));
      const o = k.page.at('yongsan_i_films'); for (let i = 0; i < 5; i++) { const u = a + i * 3.9 + 0.4; if (q === right && i < 4) continue; const e = (i + n) % 4, x = o.u0 + ((o.u1 - o.u0) * e) / 4, z = x + (o.u1 - o.u0) / 4 - 0.001; q.box('inn', u - 0.1, u + 2, y + 0.5, y + 3.3, 0, 0.1, In(BLACK)), k.quad('pic', q.at(u, y + 0.6, 0.12), q.at(u + 1.9, y + 0.6, 0.12), q.at(u + 1.9, y + 3.2, 0.12), q.at(u, y + 3.2, 0.12), { col: [1, 1, 1], aux: [0.8, 6, 1] }, [[x, o.v0], [z, o.v0], [z, o.v1], [x, o.v1]]); }
    }
    k.detail(() => { const R = rng(5); for (let i = 0; i < 90; i++) { const s = s0 + 2 + (i % 10) * 4.2, t = t0 + 2 + Math.floor(i / 10) * 4.5; disc(k, V([s, t], y + f.h - 0.05), 0.07 + R() * 0.03, In(WARM, 5, 9), 6); } for (let t = t0 + 4; t < t1; t += 5) k.bar('inn', V([s0, t], y + f.h - 0.5), V([s1, t], y + f.h - 0.5), 0.3, 0.5, In(rgb(44, 42, 42))); });
    k.detail(() => {
      // bricks between planks on the walls, a grid of black beams with bulbs at the crossings, tall screens hung in a row, a gallery over the stair
      for (const q of [back, left, right]) for (let u = 0.2; u < q.len - 1; u += 6.4) tiles(q, 'brick', u, Math.min(q.len, u + 5.4), y + (q === back ? 9 : 0.1), y + f.h - 0.1, 0.03, 2.7, 1.35, 0.03, [0.56, 0.54, 0.54]), q.box('inn', u + 5.5, u + 6.3, y, y + f.h, 0, 0.1, In(rgb(66, 59, 51)));
      { const q = face(k, [s1, t1 - 0.05], [s0, t1 - 0.05]); tiles(q, 'brick', 0, q.len, y + 3.2, y + f.h - 0.1, 0.03, 2.7, 1.35, 0.03, [0.56, 0.54, 0.54]), q.pic('yongsan_i_cine', 12, 30, y + 4.1, y + 8.2, 0.3, 0.7, 6), q.box('inn', 11.8, 30.2, y + 4, y + 8.3, 0.04, 0.28, In(BLACK)); for (const [u, i] of [[3, 0], [6, 2], [9, 4], [32.6, 3], [36, 1], [39, 5]]) poster(q, u, y + 4.2, 2, i, 0.05, 0.8); }
      for (let s = s0 + 2.1; s < s1; s += 4.2) k.bar('inn', V([s, t0], y + f.h - 0.42), V([s, t1], y + f.h - 0.42), 0.12, 0.3, In(rgb(38, 37, 38))); for (let t = t0 + 2; t < t1; t += 2.5) k.bar('inn', V([s0, t], y + f.h - 0.36), V([s1, t], y + f.h - 0.36), 0.06, 0.16, In(rgb(44, 42, 42)));
      for (let i = 0; i < 8; i++) { const t = 30 - i * 3.4; for (const [a, b] of [[[44.5, t], [46.2, t]], [[46.2, t], [44.5, t]]] as [Q, Q][]) { const q = face(k, a, b); q.box('inn', -0.06, q.len + 0.06, y + 4.5, y + 7.3, -0.06, 0, In(BLACK)), flat(q, 'post', [0, 2, 4, 1][i % 4], 0, q.len, y + 4.58, y + 7.1, 0.01, 0.95); } for (const s of [44.7, 46]) k.bar('inn', V([s, t], y + 7.3), V([s, t], y + f.h), 0.03, 0.03, In(BLACK)); }
      { const q = face(k, [55.2, 8], [55.2, -8.9]); q.box('inn', 12, 16.9, y + 4.6, y + 4.9, -4.7, 0, In(rgb(46, 44, 44)), true), q.box('inn', 12, 16.9, y + 4.56, y + 4.6, -0.05, 0.02, In(WARM, 1.6), true); for (let u = 12; u < 16.9; u += 0.16) q.box('inn', u, u + 0.03, y + 4.9, y + 5.9, -0.03, 0, In(BLACK)); q.box('inn', 12, 16.9, y + 5.9, y + 5.96, -0.06, 0.03, In(BLACK), true), hang(k, [57.4, -5.2], 's', y + 6.2, y + f.h, 'way', 2, 3); }
      // a film printed on the floor of the way in, tactile strips before the stair
      const fl = (s: number, t: number, w: number, h: number, c: Cell, i: number, a = 0, b = 1) => card(k, [V([s, t], y + 0.014), V([s + w, t], y + 0.014), V([s + w, t - h], y + 0.014), V([s, t - h], y + 0.014)], c, i, 0.1, [0.72, 0.72, 0.74], a, b); fl(26.4, 20.4, 5, 7.4, 'post', 0), fl(20, 9.6, 5.4, 2, 'folk', 0), level(k, [[55.4, 9.1], [59.4, 9.1], [59.4, 9.7], [55.4, 9.7]], y + 0.013, In(rgb(170, 140, 74)), 1);
      for (let t = -2; t < 31; t += 3.3) for (const s of [s0 + 0.3, s1 - 0.3]) { const p = V([s, t], y + 2.9); k.tube('inn', p[0], p[2], 0.05, p[1], p[1] + 0.26, In(WARM, 3), 6); }
    });
    const q = face(k, [33, 9], [41, 9]); k.detail(() => void q.letters('yongsan_i_ticket', 3.6, y + 2.6, 0.34, { col: WARM, d: 0, t: 0.05, day: 1, night: 1, m: 'inn', ms: 'inn' }));
  },
};
/** The mall's door in the station's wall: an arch of black steel, its name, folded leaves of glass. */
export function arch(k: Kit, a: Q, b: Q, y: number, lit = true) {
  const q = face(k, b, a), W = q.len, dk = In(rgb(28, 29, 32)), n = 12;
  for (const u of [0.12, W - 0.12]) q.box('inn', u - 0.16, u + 0.16, y, y + 3.6, 0, 0.3, dk, true); q.box('inn', 0, W, y + 2.85, y + 3.05, 0, 0.3, dk, true), q.box('inn', -0.2, W + 0.2, y + 4.9, y + 5.15, 0, 0.5, dk, true), q.rect('inn', 0, W, y + 3.05, y + 4.9, 0.02, In(rgb(196, 152, 92), lit ? 0.8 : 0.5));
  for (let i = 0; i < n; i++) { const e = (j: number): V3 => [W / 2 - Math.cos((j / n) * Math.PI) * (W / 2 - 0.3), y + 3.05 + Math.sin((j / n) * Math.PI) * 1.6, 0.16]; q.wire('inn', [e(i), e(i + 1)], 0.1, dk); }
  for (let i = 1; i < 6; i++) q.box('inn', (W * i) / 6 - 0.025, (W * i) / 6 + 0.025, y + 3.05, y + 4.9, 0.03, 0.12, dk);
  k.detail(() => void q.letters('yongsan_i_mallin', W / 2, y + 3.25, 0.5, { col: rgb(228, 228, 222), d: 0.3, t: 0.08, day: 1, night: 1, m: 'inn', ms: 'inn' }));
}
/** Three rows of lit shelves in a ring hung from the ceiling, books and bottles on them, a rim of wood. */
function lantern(k: Kit, c: V3, r: number) {
  const n = 24, h = 1, at = (i: number, e: number, y: number): V3 => [c[0] + Math.cos((i / n) * 6.2832) * e * 1.25, c[1] + y, c[2] + Math.sin((i / n) * 6.2832) * e], br = rgb(116, 90, 62), R = rng(Math.round(c[0]));
  for (let i = 0; i < n; i++) { k.quad('inn', at(i + 1, r - 0.3, 0), at(i, r - 0.3, 0), at(i, r - 0.3, h), at(i + 1, r - 0.3, h), In(rgb(196, 152, 96), 0.5)); for (const y of [0, 0.34, 0.67, 1]) k.quad('inn', at(i, r - 0.3, y), at(i + 1, r - 0.3, y), at(i + 1, r, y), at(i, r, y), In(br, 0.08)), k.quad('inn', at(i + 1, r, y - 0.03), at(i, r, y - 0.03), at(i, r, y + 0.03), at(i + 1, r, y + 0.03), In(br, 0.08)); if (i % 3 === 0) k.bar('inn', at(i, r - 0.05, 0), at(i, r - 0.05, h), 0.06, 0.06, In(br, 0.2)); k.detail(() => { for (const y of [0.03, 0.37, 0.7]) if (R() < 0.7) { const a = i + 0.2, b = i + 0.4 + R() * 0.4; k.quad('inn', at(b, r - 0.12, y), at(a, r - 0.12, y), at(a, r - 0.12, y + 0.22), at(b, r - 0.12, y + 0.22), In([rgb(66, 82, 64), rgb(128, 52, 44), rgb(190, 168, 126), rgb(50, 54, 62)][Math.floor(R() * 4)], 0.15)); } }); }
}
/** In the station's own hall: the mall's two doors as one sees them from there (their rooms painted: the wall behind is the station's). */
export function hallDoors(k: Kit, y: number) {
  DOORS.forEach(([a, b], i) => {
    const o: Q = i ? [-0.68, 0] : [0, 0.68], A: Q = [a[0] + o[0], a[1] + o[1]], B: Q = [b[0] + o[0], b[1] + o[1]], q = face(k, A, B), W = q.len;
    arch(k, B, A, y);
    q.rect('room', 0.2, W - 0.2, y, y + 2.85, 0.03, { col: rgb(236, 226, 206), aux: [W, 2.9, 1] });
    k.detail(() => { for (const u of [0.28, W * 0.3, W * 0.7, W - 0.28]) q.box('inn', u - 0.04, u + 0.04, y, y + 2.85, 0.04, 0.14, In(rgb(28, 29, 32)), true); for (const u of [W * 0.3 - 0.5, W * 0.7 + 0.5]) q.box('inn', u - 0.02, u + 0.02, y + 0.9, y + 1.8, 0.14, 0.18, In(STEEL), true); q.pane(0.3, W * 0.3, y, y + 2.8, 0.1, 0.1, 1), q.pane(W * 0.7, W - 0.3, y, y + 2.8, 0.1, 0.1, 1); });
    if (i) k.detail(() => void q.letters('yongsan_i_joy', W / 2, y + 2.95, 0.26, { col: rgb(214, 176, 90), d: 0.3, t: 0.04, day: 1, night: 1, m: 'inn', ms: 'inn' }));
  });
}
void F5, void inRect;
