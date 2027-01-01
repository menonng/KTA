// Inside the mall over 용산역, storey by storey (mallplan.ts holds its plan, mallthings.ts what stands in it): floors, ceilings with their
// lamps, walls, rails round the holes, moving stairs, the shops' heads and backs, and what each storey has of its own in photographs
// (docs/districts/yongsan.md 11). Drawn from near only (places.ts): each storey of each block is a thing of its own.
import { disc, I } from '../../indoors';
import { Face, rgb, rng, shade, type Kit, type Look, type RGB, type V2, type V3 } from '../../kit';
import { P } from './land';
import { CINE, DOORS, DRUM, F1, F4, F5, F6, fixtures, FLIGHTS, FOOT, FLOORS, lanes, pieces, PORCH, PORCH_Y, rails, type Floor, type Q, type R4, type Unit } from './mallplan';
import { deepOf, front, robot, someone, thing } from './mallthings';

const In = (c: RGB, glow = 0, deep = 6): Look => I(c, deep, glow);
const WHITE = rgb(208, 208, 204), LAMP = rgb(255, 246, 232), WARM = rgb(255, 226, 184), BLACK = rgb(30, 31, 34), STEEL = rgb(150, 153, 155), CYAN = rgb(70, 196, 210);
/** Floor, walls, ceiling; its second floor colour for the walks. */
const LOOK: Record<Floor['look'], { floor: RGB; wall: RGB; ceil: RGB; trim: RGB }> = {
  white: { floor: rgb(178, 174, 166), wall: rgb(188, 185, 178), ceil: rgb(194, 192, 187), trim: rgb(164, 163, 158) },
  wood: { floor: rgb(122, 100, 78), wall: rgb(186, 176, 160), ceil: rgb(58, 52, 46), trim: rgb(92, 74, 56) },
  dark: { floor: rgb(146, 142, 136), wall: rgb(116, 114, 112), ceil: rgb(34, 35, 38), trim: rgb(60, 62, 66) },
  bright: { floor: rgb(190, 190, 187), wall: rgb(194, 195, 193), ceil: rgb(184, 186, 187), trim: rgb(176, 178, 178) },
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
  const foot = q.back ? q.r[2] : q.r[0], head = q.back ? q.r[0] : q.r[2], dir = Math.sign(head - foot), l = Math.abs(head - foot), R = rng(seed), Y = (d: number) => q.y0 + (q.y1 - q.y0) * Math.max(0, Math.min(1, (d - 1.3) / (l - 2.6))), at = (d: number, t: number, y: number) => V([foot + dir * d, t], y);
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
      const r = 1 + Math.floor(R() * (l > 20 ? 4 : 2)); // riders on the right, looking ahead
      for (let i = 0; i < r; i++) { const d = 2 + (l - 4) * ((i + R() * 0.8) / r), p = P(foot + dir * d, n.t1 - 0.35), u = Y(d) + 0.15, go = n.up ? dir : -dir; someone(k, p, u, Math.atan2(0.7388 * go, -0.674 * go), false, Math.floor(R() * 6)); }
    }
  });
}
/** A shop's shell: its back and sides, its head with the name, lamps, somebody in it. */
function shop(k: Kit, u: Unit, f: Floor, seed: number) {
  const q = front(k, u.r, u.o), W = q.len, D = deepOf(u.r, u.o), y = f.y, c = rgb(...u.c), L = LOOK[f.look], top = Math.min(3.35, f.h), R = rng(seed), dark = f.look === 'dark' || u.k === 'food' || u.k === 'cafe', wall = u.k === 'cafe' || u.k === 'book' ? rgb(140, 108, 78) : u.k === 'food' ? shade(c, 0.9) : u.k === 'model' ? rgb(150, 160, 170) : dark ? rgb(146, 142, 136) : rgb(190, 187, 180);
  const uv = (a: number, b: number, lo: number, hi: number) => [[2000 + a, lo], [2000 + b, lo], [2000 + b, hi], [2000 + a, hi]] as [V2, V2, V2, V2];
  k.quad('inn', q.at(0, y, -D + 0.04), q.at(W, y, -D + 0.04), q.at(W, y + top, -D + 0.04), q.at(0, y + top, -D + 0.04), In(wall), uv(0, W, 0, top));
  for (const e of [0, W]) { const a = e ? e - 0.05 : 0.05; k.quad('inn', q.at(a, y, -D), q.at(a, y, -0.45), q.at(a, y + top, -0.45), q.at(a, y + top, -D), In(shade(wall, 0.92)), uv(0, D, 0, top)), q.box('inn', e ? e - 0.09 : 0, e ? e : 0.09, y, y + top, -0.5, -0.42, In(c), true); }
  if (D > 4) k.detail(() => { for (const e of [0, W]) { const g = e ? new Face(k, q.xz(W + 0.02, -0.7), q.xz(W + 0.02, -D)) : new Face(k, q.xz(-0.02, -D), q.xz(-0.02, -0.7)), m = g.len / 2, h = rng(seed * 3 + (e ? 1 : 0)), id = h() < 0.5 ? 'yongsan_i_films' : 'yongsan_ads', s = k.page.at(id), i = Math.floor(h() * 4), x = s.u0 + ((s.u1 - s.u0) * i) / 4, z = x + (s.u1 - s.u0) / 4 - 0.001; if (id === 'yongsan_ads') g.box('inn', m - 1.5, m + 1.5, y + 1.1, y + 2.3, 0, 0.05, In(BLACK)), k.quad('pic', g.at(m - 1.44, y + 1.16, 0.06), g.at(m + 1.44, y + 1.16, 0.06), g.at(m + 1.44, y + 2.24, 0.06), g.at(m - 1.44, y + 2.24, 0.06), { col: [1, 1, 1], aux: [0.8, 6, 1] }, [[x, s.v0], [z, s.v0], [z, s.v1], [x, s.v1]]); else g.box('inn', m - 0.85, m + 0.85, y + 0.5, y + 2.8, 0, 0.05, In(BLACK)), k.quad('pic', g.at(m - 0.8, y + 0.55, 0.06), g.at(m + 0.8, y + 0.55, 0.06), g.at(m + 0.8, y + 2.75, 0.06), g.at(m - 0.8, y + 2.75, 0.06), { col: [1, 1, 1], aux: [0.7, 6, 1] }, [[x, s.v0], [z, s.v0], [z, s.v1], [x, s.v1]]); } });
  const fl = u.k === 'cloth' || u.k === 'book' || u.k === 'cafe' ? rgb(146, 112, 78) : u.k === 'food' ? rgb(110, 104, 98) : L.floor;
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
    else if (u.k === 'cloth' && D > 4 && R() < 0.45) { const p = q.xz(0.75, -0.95), yaw = Math.atan2(q.n[0], q.n[1]); q.box('inn', 0.4, 1.1, y, y + 0.12, -1.3, -0.6, In(WHITE), true), someone(k, p, y + 0.12, yaw, false, Math.floor(R() * 8), true); }
    if (D > 4 && R() < 0.4) { const p = q.xz(W * (0.42 + R() * 0.2), -1.4 - R() * 1.2); someone(k, p, y, R() * 6.28, false, Math.floor(R() * 6)); }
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
  for (const p of pieces(f)) level(k, p, f.y, In(id === 'cine' ? rgb(62, 52, 46) : L.floor), 1);
  const open = f.open ?? [], parts = pieces(f, open);
  for (const p of parts) level(k, p, f.y + f.h, In(L.ceil, f.look === 'dark' ? 0 : 0.06), f.look === 'white' ? 3 : 0, true);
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
  EXTRA[id]?.(k, f);
};

const sign = (k: Kit, q: Face, id: 'yongsan_i_mallin', u: number, y: number, h: number, col: RGB, d = 0.02, glow = 0.9) => void k.detail(() => q.letters(id, u, y, h, { col, d, t: 0.05, day: glow, night: glow, m: 'inn', ms: 'inn' }));
/** A board of directions hung from above: dark, white letters. */
function way(k: Kit, a: Q, b: Q, y: number, top: number, id: string) { k.detail(() => { const q = face(k, a, b), r = face(k, b, a); for (const e of [q, r]) e.box('inn', 0, e.len, y, y + 0.5, -0.06, 0, In(rgb(38, 42, 50), 0.2)), e.letters(id as 'yongsan_i_way3', e.len / 2, y + 0.14, 0.24, { col: rgb(224, 222, 214), d: 0.005, t: 0.01, day: 0.8, night: 0.8, m: 'inn', ms: 'inn' }); for (const u of [0.3, q.len - 0.3]) k.bar('inn', q.at(u, y + 0.5, 0), q.at(u, top, 0), 0.03, 0.03, In(STEEL)); }); }

const EXTRA: Partial<Record<string, (k: Kit, f: Floor) => void>> = {
  // the drum's door: a ramp up from the pavement inside the glass, the name over the counter, mats
  c1: (k, f) => {
    const q = face(k, [DRUM[0] - 2.6, 74.9], [DRUM[0] + 2.6, 74.9]); k.quad('inn', q.at(0, 0.36, 0), q.at(5.2, 0.36, 0), q.at(5.2, F1 + 0.01, -3.4), q.at(0, F1 + 0.01, -3.4), In(rgb(120, 118, 114)), [[1000, 0], [1005.2, 0], [1005.2, 3.4], [1000, 3.4]]);
    k.detail(() => { for (let i = 0; i < 2; i++) { const s = DRUM[0] - 7.4 + i * 14.8 - 0.6; thing(k, { k: 'plant', r: [s, 64, s + 1.2, 65.2], o: 't+', h: 1 }, f.y, 70 + i); } });
    way(k, [-18, 58.1], [-12.4, 58.1], f.y + 2.7, f.y + 4, 'yongsan_i_way3');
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
  },
  e4: (k, f) => way(k, [19.6, 47], [19.6, 50], f.y + 2.7, f.y + f.h, 'yongsan_i_garden4'),
  // the garden's storey: a lantern of books on brass hung in the drum, ivy, a long table of plants
  c4: (k, f) => {
    lantern(k, V([-24.4, 51.2], f.y + 2.75), 2.4); way(k, [-49, 40.4], [-44, 40.4], f.y + 2.7, f.y + f.h, 'yongsan_i_garden4');
    k.detail(() => { const q = face(k, [-33.6, 45.7], [-29.6, 45.7]); for (let i = 0; i < 7; i++) { const p = q.xz(0.3 + i * 0.57, -0.4 - (i % 2) * 0.5); k.tube('inn', p[0], p[1], 0.12, f.y + 0.8, f.y + 1.02, In([rgb(190, 184, 172), rgb(150, 96, 66), rgb(96, 104, 96)][i % 3]), 8), k.shrub(p[0], f.y + 1, p[1], 0.3 + (i % 3) * 0.08, 800 + i); } });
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
    // pillars wrapped in red and blue, as the makers of games have them
    for (const [s0, c2] of [[-94.5, rgb(138, 56, 52)], [-85, rgb(62, 86, 124)]] as [number, RGB][]) { const p = P(s0, 50.4); k.tube('inn', p[0], p[1], 0.44, y, y + 3, In(c2, 0.15), 16); }
    way(k, [-60, 47.2], [-60, 52], y + 3.5, y + f.h, 'yongsan_i_arcade');
  },
  w5: (k, f) => lantern(k, V([-101.3, 46.9], f.y + 2.75), 2.6),
  // the model makers' floor: rings of light over the round counter, arches of cyan at the front of the robots' shop
  w6: (k, f) => {
    const c: Q = [-101.2, 49.2], n = 44, at = (i: number, r: number, h: number): V3 => V([c[0] + Math.cos((i / n) * 6.2832) * r, c[1] + Math.sin((i / n) * 6.2832) * r], f.y + h);
    for (let i = 0; i < n; i++) { k.quad('inn', at(i, 2.2, 3.1), at(i + 1, 2.2, 3.1), at(i + 1, 3.5, 3.1), at(i, 3.5, 3.1), In(rgb(206, 180, 150), 0.3)), k.quad('inn', at(i, 3.5, 3.1), at(i + 1, 3.5, 3.1), at(i + 1, 3.5, 3.35), at(i, 3.5, 3.35), In(STEEL)), k.quad('inn', at(i, 2.2, 3.1), at(i + 1, 2.2, 3.1), at(i + 1, 2.2, 3.35), at(i, 2.2, 3.35), In(CYAN, 1.2)); k.detail(() => { for (const r of [4.3, 5.1]) k.quad('inn', at(i, r, 3.6), at(i + 1, r, 3.6), at(i + 1, r + 0.1, 3.6), at(i, r + 0.1, 3.6), In(LAMP, 3, 9)); }); }
  },
  // the cinema: a tall dark hall, slanting screens on both sides, the popcorn bar under the largest, posters, a stair up to the screens
  cine: (k, f) => {
    const [s0, t0, s1, t1] = CINE, y = F6, w = s1 - s0, back = face(k, [s0, t0 + 0.05], [s1, t0 + 0.05]), left = face(k, [s1 - 0.05, t0], [s1 - 0.05, t1]), right = face(k, [s0 + 0.05, t1], [s0 + 0.05, t0]);
    back.pic('yongsan_i_cine', 1, w - 4, y + 3.3, y + 8.6, 0.5, 0.75, 6), back.box('inn', 0.8, w - 3.8, y + 3.1, y + 8.8, 0, 0.45, In(BLACK), true), back.box('inn', 0, w, y + 2.6, y + 3, 0, 1.2, In(rgb(92, 62, 44)), true), back.box('inn', 0, w, y + 2.56, y + 2.6, 0, 1.2, In(WARM, 2), true);
    k.detail(() => { for (let u = 1.6; u < 23; u += 2.5) back.pic('menu', u, u + 2.2, y + 1.7, y + 2.45, 0.06, 1, 6); back.box('inn', 1, 24, y, y + 1, 0.02, 0.6, In(rgb(120, 124, 126)), true); for (let u = 1.4; u < 23; u += 1.9) back.box('inn', u, u + 1.1, y + 1, y + 1.6, 0.08, 0.5, In(rgb(196, 160, 84), 0.9), true); });
    sign(k, back, 'yongsan_i_popcorn' as never, 12, y + 2.68, 0.26, WARM, 1.22), sign(k, back, 'yongsan_i_soda' as never, 32, y + 2.68, 0.26, rgb(206, 110, 90), 1.22), sign(k, back, 'yongsan_czv' as never, w / 2, y + 9, 0.5, rgb(196, 52, 46), 0.3);
    k.detail(() => { for (let u = 27; u < 38; u += 1.1) back.box('inn', u, u + 0.9, y + 0.5, y + 2, 0, 0.6, In(rgb(60, 62, 66)), true), back.rect('inn', u + 0.12, u + 0.78, y + 1.25, y + 1.85, 0.61, In(rgb(190, 90, 60), 1)); });
    for (const [q, a, b, n] of [[right, 6, 30, 1], [left, 8, 34, 2]] as [Face, number, number, number][]) { // (a screen that leans out over the hall, posters under it)
      const p = k.page.at('yongsan_i_cine'); k.quad('pic', q.at(a, y + 3.6, 0.3), q.at(b, y + 4.8, 0.3), q.at(b, y + 8.4, 1.5), q.at(a, y + 8.6, 1.5), { col: [1, 1, 1], aux: [0.75, 6, 1] }, [[p.u0, p.v0], [p.u1, p.v0], [p.u1, p.v1], [p.u0, p.v1]]); k.quad('inn', q.at(b, y + 4.7, 0.2), q.at(a, y + 3.5, 0.2), q.at(a, y + 8.7, 1.4), q.at(b, y + 8.5, 1.4), In(BLACK));
      const o = k.page.at('yongsan_i_films'); for (let i = 0; i < 6; i++) { const u = a + i * 3.9 + 0.4, e = (i + n) % 4, x = o.u0 + ((o.u1 - o.u0) * e) / 4, z = x + (o.u1 - o.u0) / 4 - 0.001; q.box('inn', u - 0.1, u + 2, y + 0.5, y + 3.3, 0, 0.1, In(BLACK)), k.quad('pic', q.at(u, y + 0.6, 0.12), q.at(u + 1.9, y + 0.6, 0.12), q.at(u + 1.9, y + 3.2, 0.12), q.at(u, y + 3.2, 0.12), { col: [1, 1, 1], aux: [0.8, 6, 1] }, [[x, o.v0], [z, o.v0], [z, o.v1], [x, o.v1]]); }
    }
    k.detail(() => { const R = rng(5); for (let i = 0; i < 90; i++) { const s = s0 + 2 + (i % 10) * 4.2, t = t0 + 2 + Math.floor(i / 10) * 4.5; disc(k, V([s, t], y + f.h - 0.05), 0.07 + R() * 0.03, In(WARM, 5, 9), 6); } for (let t = t0 + 4; t < t1; t += 5) k.bar('inn', V([s0, t], y + f.h - 0.5), V([s1, t], y + f.h - 0.5), 0.3, 0.5, In(rgb(44, 42, 42))); [[30, 12], [31, 12.6], [38, 4], [37, -3], [24, 24], [48, 8], [40, 26]].forEach(([s, t], i) => someone(k, P(s, t), y, i * 1.7, false, i)); });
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
