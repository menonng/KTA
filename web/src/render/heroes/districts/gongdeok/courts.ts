// The law court and the prosecutors' office beside it, north of 공덕 crossing, set back from 마포대로 behind a fence with stone gates.
import { ball, disc, I } from '../../indoors';
import { Face, inset, rgb, rng, type Hole, type Kit, type Look, type RGB, type V2 } from '../../kit';
import type { NameId } from '../../letters';
import { fitOut } from '../../trades';
import { camera, condenser, doors, drain, inside } from '../ydp/fittings';
import { back, coping, DARK, fin, floors, grid, L, roofRow, spans, STEEL, topGear, WARM, WHITE, type Span } from './parts';

const BLUE = rgb(52, 62, 108), N = (id: string) => `gongdeok_${id}` as NameId;
/** A wall with windows let into it: reveals, glass, a sill under each. */
function pierced(f: Face, u0: number, u1: number, y0: number, y1: number, holes: Hole[], l: Look, r: number, col: RGB, o: { nu?: number; nv?: number; sill?: Look; use?: number; m?: 'stone' | 'conc' } = {}) {
  const m = o.m ?? 'stone';
  f.wall(m, u0, u1, y0, y1, holes, l);
  for (const h of holes) {
    f.reveal(m, h, r, l), f.glass(h.u0, h.u1, h.y0, h.y1, -r, { nu: o.nu ?? 2, nv: o.nv ?? 1, col, line: 0.045, use: o.use ?? 0 });
    if (o.sill) f.k.detail(() => f.box(m, h.u0 - 0.06, h.u1 + 0.06, h.y0 - 0.1, h.y0, -0.02, 0.07, o.sill!));
  }
}
const win = (cols: Span[], rows: Span[]): Hole[] => cols.flatMap(([a, b]) => rows.map(([c, d]) => ({ u0: a, u1: b, y0: c, y1: d })));
/** A clipped tree: a bare stem and round heads of leaves. */
function clipped(k: Kit, f: Face, u: number, d: number, h: number, seed: number, y = 0) {
  const p = f.xz(u, d), r = rng(seed);
  k.detail(() => { k.tube('conc', p[0], p[1], 0.09, y, y + h * 0.6, L(rgb(84, 70, 58)), 8); for (let i = 0; i < 5; i++) { const a = i * 1.257 + r(), e = i < 4 ? h * 0.2 : 0; k.shrub(p[0] + Math.cos(a) * e, y + h * (i < 4 ? 0.34 + 0.12 * (i % 2) : 0.6), p[1] + Math.sin(a) * e, h * 0.27, seed * 7 + i); } });
}
/** A gate pier of coursed granite with a cap, d its thickness out of the line. */
function gate(f: Face, u0: number, u1: number, h: number, d0: number, d1: number, l: Look) {
  f.box('stone', u0, u1, 0, h, d0, d1, l, true), f.box('stone', u0 - 0.1, u1 + 0.1, h, h + 0.22, d0 - 0.1, d1 + 0.1, L(rgb(168, 168, 160), 1.2, 0), true), f.box('stone', u0 - 0.06, u1 + 0.06, 0, 0.3, d0 - 0.06, d1 + 0.06, L(rgb(120, 120, 114), 1.2, 0), true);
  for (const u of [u0, u1 - 0.55]) f.box('stone', u, u + 0.55, 0, h + 0.1, d1, d1 + 0.14, l);
}
/** Black iron bars on a low wall of brick, a post every 2.6 m. */
function fence(f: Face, u0: number, u1: number, d: number) {
  const k = f.k, iron = L(rgb(38, 40, 43)), n = Math.round((u1 - u0) / 2.6), w = (u1 - u0) / n;
  f.box('brick', u0, u1, 0, 0.62, d - 0.14, d + 0.14, L(rgb(134, 108, 94), 0.21, 0.07, 0.5), true), f.box('stone', u0, u1, 0.62, 0.7, d - 0.18, d + 0.18, L(rgb(150, 146, 138), 1.2, 0), true);
  for (const y of [0.85, 1.85]) f.box('metal', u0, u1, y, y + 0.05, d - 0.025, d + 0.025, iron, true);
  for (let i = 0; i <= n; i++) f.box('stone', u0 + i * w - 0.16, u0 + i * w + 0.16, 0, 2.1, d - 0.17, d + 0.17, L(rgb(58, 58, 60), 0, 0.5), true);
  k.detail(() => { for (let u = u0 + 0.14; u < u1; u += 0.145) k.quad('metal', f.at(u - 0.011, 0.72, d), f.at(u + 0.011, 0.72, d), f.at(u + 0.011, 2, d), f.at(u - 0.011, 2, d), iron), k.quad('metal', f.at(u + 0.011, 0.72, d), f.at(u - 0.011, 0.72, d), f.at(u - 0.011, 2, d), f.at(u + 0.011, 2, d), iron); });
}
/** A flag hanging in folds from the head of its pole. */
function flag(k: Kit, f: Face, u: number, d: number, h: number, paint: ((a: number, b: number) => RGB) | null) {
  const p = f.xz(u, d);
  k.tube('metal', p[0], p[1], 0.085, 0, h, L(rgb(178, 182, 184)), 8), k.tube('stone', p[0], p[1], 0.42, 0, 0.3, L(rgb(150, 148, 142)), 12), k.detail(() => k.tube('metal', p[0], p[1], 0.13, h, h + 0.16, L(rgb(176, 150, 86)), 8));
  if (!paint) return;
  k.detail(() => { const n = 12, m = 9, at = (i: number, j: number) => f.at(u + 0.1 + (i / n) * 1.25, h - 0.3 - (j / m) * 1.5 - (i / n) * 0.62, d + Math.sin((i / n) * 11 + j * 0.2) * 0.13 * (0.4 + i / n)); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const l = L(paint((i + 0.5) / n, (j + 0.5) / m)), q = [at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), at(i, j)]; k.quad('metal', q[0], q[1], q[2], q[3], l), k.quad('metal', q[1], q[0], q[3], q[2], l); } });
}

/** 마포대로 174: a broad base of rosy tile with a row of slits, the pale block above it all dark glass between long stone fins; its top storey a screen with the sky behind.
 * Heights and bays from 119539224302067 and 654252802852986 (the yard stands about at the camera's eye). */
export function court(k: Kit) {
  const A0: V2 = [2638.1, 870.75], S: V2 = [2620, 919.3], E1: V2 = [2659.15, 933.45], E0: V2 = [2677.35, 884.9], ring = [A0, S, E1, E0];
  const F = new Face(k, A0, S), w = F.len, P = 20, T = 47.5, rose = L(rgb(140, 120, 111), 0.9, 0.3), band = L(rgb(150, 130, 120), 1.2, 0), pale = L(rgb(164, 158, 150), 0.9, 0.45), pane = rgb(36, 44, 58), stone = L(rgb(150, 148, 140), 1.2, 0.6), iron = L(DARK);
  const SS = new Face(k, S, E1), NN = new Face(k, E0, A0), EE = new Face(k, E1, E0);
  // ---- the base: fifteen slits over a deep porch, small windows one over the other at both ends
  const u0 = 7.7, u1 = 44.1, slits = spans(u0, u1, 15, 1.5), side: Span[] = [[5.1, 6.7], [45.1, 46.7]], rows: Span[] = [[5, 6.6], [9.5, 11.2], [14.2, 15.9]], p0 = 7.7, p1 = 44, PY = 6.6, PD = -5;
  F.wall('stone', 0, w, 0, P, [{ u0: p0, u1: p1, y0: 0, y1: PY }, ...slits.map(([a, b]) => ({ u0: a, u1: b, y0: 9.5, y1: 15.9 })), ...win(side, rows)], rose);
  for (const [a, b] of slits) {
    F.reveal('stone', { u0: a, u1: b, y0: 9.5, y1: 15.9 }, 0.55, rose);
    for (const [y, e, c] of [[9.5, 12.1, pane], [12.1, 12.55, rgb(30, 36, 48)], [12.55, 15.9, pane]] as [number, number, RGB][]) F.glass(a, b, y, e, -0.55, { nu: 1, nv: 1, col: c, line: 0.05, use: c === pane ? 0 : -1 });
    k.detail(() => { F.box('stone', a - 0.05, b + 0.05, 9.4, 9.5, -0.3, 0.06, band); for (const y of [12.1, 12.55, 15.1]) F.box('metal', a, b, y - 0.035, y + 0.035, -0.55, -0.46, L(rgb(96, 100, 106))); });
  }
  for (const h of win(side, rows)) F.reveal('stone', h, 0.3, rose), F.glass(h.u0, h.u1, h.y0, h.y1, -0.3, { nu: 2, nv: 1, col: pane, line: 0.05 }), k.detail(() => F.box('stone', h.u0 - 0.06, h.u1 + 0.06, h.y0 - 0.1, h.y0, -0.02, 0.07, band));
  F.reveal('stone', { u0: p0, u1: p1, y0: 0, y1: PY }, -PD, rose);
  k.detail(() => { for (const y of [PY + 0.1, 8.6, P - 1.1]) F.box('stone', 0, w, y, y + 0.14, 0, 0.07, band); });
  const pairs = (n: number, len: number): Span[] => spans(2.2, len - 2.2, n, 3.3).flatMap(([a, b]): Span[] => [[a, a + 1.45], [b - 1.45, b]]);
  for (const [f, n] of [[SS, 5], [NN, 5], [EE, 7]] as [Face, number][]) grid(k, f, 0, f.len, 0, P, pairs(n, f.len), [...rows.map(([a, b]): Span => [a, b])], { look: rose, r: 0.3, out: 0, glass: () => ({ nu: 2, nv: 1, col: pane, line: 0.045 }) });
  for (const f of [F, SS, EE, NN]) f.box('stone', 0, f === F ? p0 : f.len, 0, 0.7, 0, 0.06, stone), coping(f, P, L(rgb(168, 158, 148)), 0.5);
  F.box('stone', p1, w, 0, 0.7, 0, 0.06, stone);

  // ---- the porch: round drums under a canopy in three stripes, behind them the hall of glass with its desk, gates and number boards
  { const g = F.part(p0, p1, PD), l = g.len, H = 4.3, y = 0.45, mid = l / 2;
    F.box('stone', p0, p1, 0, y, PD, -0.1, L(rgb(136, 132, 124), 0.9, 0.9)), F.box('stone', p0, p1, H + 0.15, PY, PD - 0.3, PD, rose), F.rect('glass', p0 + 0.6, p1 - 0.6, H + 0.5, PY - 0.35, PD + 0.01, { col: pane, aux: [-0.03, 0.03, 0] });
    for (let i = 0; i < 3; i++) F.box('stone', 11.5, p1 - 3.5, 0, y - i * 0.15, -0.1, 0.25 + i * 0.35, L(rgb(146, 142, 134), 1.2, 0));
    fitOut(k, g, 0, 11.5, y + 0.05, H, 0, ['bank', 'office'], 0), fitOut(k, g, l - 11.5, l, y + 0.05, H, 0, ['office', 'bank'], 0);
    const q = inside(k, g, y + 0.05, 0, 17);
    fitOut(k, g, 11.56, l - 11.56, y + 0.05, H, 0, ['lobby', 'lobby'], 0);
    k.detail(() => { // metal detector arches, a belt with its box, red running letters over the doors
      for (const u of [mid - 2.6, mid + 1.6]) q.box(u, u + 0.12, 0, 2.15, 1.5, 2.1, rgb(176, 180, 182)), q.box(u + 0.88, u + 1, 0, 2.15, 1.5, 2.1, rgb(176, 180, 182)), q.box(u, u + 1, 2.05, 2.3, 1.5, 2.1, rgb(66, 70, 76));
      q.box(mid - 1.3, mid + 1.2, 0.4, 0.62, 1.6, 2.2, rgb(70, 74, 80)), q.box(mid - 0.6, mid + 0.5, 0.62, 1.35, 1.5, 2.3, rgb(172, 174, 170)), q.who(mid - 2.9, 2.4, false, 0.4), q.who(mid + 2.2, 0.9, false, 3);
      for (const [a, b] of [[mid - 7.2, mid - 2.4], [mid + 2.4, mid + 7.2]]) g.box('metal', a, b, 3.2, 3.85, 0.3, 0.45, L(rgb(28, 26, 28)), true), g.letters(N('led'), (a + b) / 2, 3.38, 0.3, { col: rgb(214, 74, 52), d: 0.46, t: 0, day: 0.5, night: 1.3, track: 0.3 });
      for (let u = 0; u <= l + 0.01; u += l / 24) g.box('metal', Math.max(0, u - 0.035), Math.min(l, u + 0.035), y, H + 0.15, -0.02, 0.1, iron);
      for (const e of [y + 0.05, y + 2.5, H]) g.box('metal', 0, l, e, e + 0.07, -0.02, 0.09, iron);
      for (const u of [mid - 1.5, mid]) doors(g, u, u + 1.5, y + 0.05, y + 2.45, 0.06, L(STEEL));
      for (const s of [-1, 1]) g.box('metal', mid + s * 3.2 - 0.5, mid + s * 3.2 + 0.5, y, y + 0.03, 0.4, 1.8, L(rgb(52, 54, 56)));
      // a ramp's handrails, a stand of notices, benches, ash stands, lamps in the porch's ceiling
      for (const d of [0.5, 2]) F.wire('metal', [[p0 + 0.6, 1.35, d - 3.5], [p0 + 3.4, 1.35, d - 3.5]], 0.05, L(STEEL)), F.wire('metal', [[p0 + 0.6, 1.0, d - 3.5], [p0 + 3.4, 1.0, d - 3.5]], 0.04, L(STEEL));
      for (const u of [p0 + 0.6, p0 + 2, p0 + 3.4]) for (const d of [-3, -1.5]) F.box('metal', u - 0.025, u + 0.025, y, 1.35, d - 0.025, d + 0.025, L(STEEL), true);
      for (const u of [14, 36]) F.box('metal', u - 0.9, u + 0.9, y + 0.4, y + 0.48, PD + 0.6, PD + 1.1, L(rgb(112, 84, 62)), true), F.box('metal', u - 0.7, u - 0.62, y, y + 0.4, PD + 0.65, PD + 1.05, iron, true), F.box('metal', u + 0.62, u + 0.7, y, y + 0.4, PD + 0.65, PD + 1.05, iron, true);
      for (let u = p0 + 1.6; u < p1 - 1; u += 2.9) { const c = F.at(u, PY - 0.03, -2.6); disc(k, c, 0.16, I(WARM, 9, 3), 10); }
    });
    k.quad('conc', F.at(p0, PY - 0.01, PD), F.at(p1, PY - 0.01, PD), F.at(p1, PY - 0.01, 0), F.at(p0, PY - 0.01, 0), L(rgb(150, 142, 134), 1.2, 1.2));
    for (const [a] of spans(p0, p1, 6, 0)) { const p = F.xz(a, -1); k.tube('stone', p[0], p[1], 0.5, y, PY, L(rgb(164, 158, 148), 0, 0.9), 16), k.detail(() => k.tube('stone', p[0], p[1], 0.6, y, y + 0.25, stone, 16)); }
    // the canopy
    for (const [y0, y1, d, c] of [[4.1, 4.45, 5, band], [4.45, 5.0, 4.85, L(rgb(118, 86, 78), 1.5, 0)], [5.0, 5.4, 5.1, band]] as [number, number, number, Look][]) F.box('stone', 12.6, 38.6, y0, y1, -0.6, d, c);
    for (const u of [14, 21.8, 29.4, 37.2]) { const p = F.xz(u, 4); k.tube('stone', p[0], p[1], 0.42, 0, 4.1, L(rgb(164, 158, 148), 0, 0.9), 16), k.tube('stone', p[0], p[1], 0.58, 0, 0.35, stone, 16); }
    k.detail(() => { for (let u = 15; u < 38; u += 3.2) for (const d of [1.4, 3]) k.quad('lamp', F.at(u - 0.14, 4.09, d - 0.14), F.at(u + 0.14, 4.09, d - 0.14), F.at(u + 0.14, 4.09, d + 0.14), F.at(u - 0.14, 4.09, d + 0.14), L(WARM)); for (let u = 13.5; u < 38; u += 2.45) F.box('metal', u, u + 0.03, 4.47, 4.98, 4.85, 4.87, L(rgb(84, 62, 56))); });
    F.wash(p0 + 0.3, p1 - 0.3, H + 0.2, 0.5, PD + 0.06, rgb(46, 40, 30)); }

  // ---- the terrace on the base: gravel, clipped shrubs and young trees, a rail, a barrel of glass at either end
  k.cap('conc', ring, P - 0.9, L(rgb(112, 110, 100), 1.2, 1.2)), k.ring('stone', inset(ring, 0.5), P - 0.9, P, rose);
  for (const [i, a] of inset(ring, 0.5).entries()) { const b = inset(ring, 0.5)[(i + 1) % 4], f = new Face(k, b, a); f.rect('stone', 0, f.len, P - 0.9, P, 0, rose); }
  k.detail(() => {
    const r = rng(31);
    for (let u = 5.6; u < 43; u += 1.15) { const p = F.xz(u, -1.55 - r() * 0.5); k.shrub(p[0], P - 0.8, p[1], 0.55 + r() * 0.35, 40 + Math.floor(u * 3)); }
    for (const f of [F, SS]) { f.box('metal', 0.3, f.len - 0.3, P + 0.62, P + 0.66, -0.3, -0.26, L(STEEL)), f.box('metal', 0.3, f.len - 0.3, P + 0.36, P + 0.39, -0.3, -0.27, L(STEEL)); for (let u = 0.3; u < f.len; u += 1.6) f.box('metal', u, u + 0.04, P + 0.1, P + 0.64, -0.3, -0.26, L(STEEL)); }
  });
  for (const [i, u] of [7.2, 15, 23, 30.5, 38].entries()) clipped(k, F, u, -2.1, 2.8 + (i % 2) * 0.7, 60 + i, P - 0.9);
  for (const c of [3, 42.6]) { const R = 2.1, n = 10, at = (i: number, d: number) => F.at(c - R * Math.cos((i * Math.PI) / n), P - 0.5 + R * Math.sin((i * Math.PI) / n), d), g: Look = { col: rgb(56, 76, 82), aux: [-0.04, 0.04, 0] };
    F.box('stone', c - R - 0.1, c + R + 0.1, P - 0.9, P - 0.45, -3.3, -0.9, rose);
    for (let i = 0; i < n; i++) k.quad('metal', at(i, -1), at(i + 1, -1), at(i + 1, -3.4), at(i, -3.4), L(rgb(74, 92, 94), 0.6, 0)), k.tri('glass', F.at(c, P - 0.5, -1), at(i + 1, -1), at(i, -1), g, [[0, 0], [1, 1], [1, 0]]);
    k.detail(() => { for (let i = 0; i <= n; i += 2) k.bar('metal', F.at(c, P - 0.48, -0.97), at(i, -0.97), 0.06, 0.06, L(rgb(140, 146, 146))); for (let i = 0; i < n; i++) k.bar('metal', at(i, -0.97), at(i + 1, -0.97), 0.09, 0.09, L(rgb(140, 146, 146))); }); }

  // ---- the block above, held in from the base on three sides
  const q = [F.xz(1.1, -3), F.xz(44.3, -3), F.xz(44.3, -33), F.xz(1.1, -33)], A = new Face(k, q[0], q[1]), B = new Face(k, q[1], q[2]), C = new Face(k, q[2], q[3]), D = new Face(k, q[3], q[0]);
  const m = A.len, g0 = 6.9, pt = 1.97, sl = Array.from({ length: 15 }, (_, i): Span => [g0 + i * pt, g0 + i * pt + 1.38]), ends: Span[] = [[4.75, 6.15], [m - 6.15, m - 4.75]], FL = 3.65, y0 = P - 0.9, y1 = 38.1, er: Span[] = Array.from({ length: 6 }, (_, j): Span => [j < 5 ? 21.3 + j * FL - (j ? 0.15 : 0) : 35.9, j < 5 ? 22.9 + j * FL - (j ? 0.15 : 0) : 38.1]).filter((r, j, a) => !j || r[0] > a[j - 1][1]);
  const sky = Array.from({ length: 17 }, (_, i): Span => [5.02 + i * pt + 0.1, 5.02 + i * pt + 1.12]).map(([a, b]): Span => [a - 0.05, b - 0.05]), S0 = 41.3, S1 = 43.9, open = (i: number) => i > 3 && i < 13, o0 = sky[4][0] - 0.55, o1 = sky[12][1] + 0.55, DK = 40.5, TH = 0.6, OD = -9;
  A.wall('stone', 0, m, y0, T, [...sl.map(([a, b]) => ({ u0: a, u1: b, y0: P, y1 })), ...win(ends, er), ...sky.map(([a, b]) => ({ u0: a, u1: b, y0: S0, y1: S1 }))], pale);
  for (const [i, [a, b]] of sl.entries()) {
    A.reveal('stone', { u0: a, u1: b, y0: P, y1 }, 0.8, pale);
    for (let j = 0; j < 5; j++) { const y = P + j * FL, e = j < 4 ? y + FL : y1; A.glass(a, b, y, y + 1, -0.8, { nu: 1, nv: 1, col: rgb(28, 31, 40), line: 0.05, use: -1 }), A.glass(a, b, y + 1, e, -0.8, { nu: 1, nv: 1, col: pane, line: 0.05 }); }
    k.detail(() => { for (let j = 0; j < 5; j++) for (const y of [P + j * FL + 1, P + j * FL + 1.5, P + (j + 1) * FL]) if (y < y1) A.box('metal', a, b, y - 0.035, y + 0.035, -0.8, -0.7, L(rgb(104, 108, 114))); if (i % 4 === 1) A.box('metal', a + 0.2, b - 0.2, P + 9.1, P + 9.4, -0.8, -0.72, L(rgb(168, 170, 170))); });
  }
  for (const h of win(ends, er)) A.reveal('stone', h, 0.3, pale), A.glass(h.u0, h.u1, h.y0, h.y1, -0.3, { nu: 1, nv: h.y1 - h.y0 > 2 ? 2 : 1, col: pane, line: 0.05 }), k.detail(() => A.box('stone', h.u0 - 0.06, h.u1 + 0.06, h.y0 - 0.1, h.y0, -0.02, 0.06, pale));
  const X = new Face(k, A.xz(o1, -TH), A.xz(o0, -TH)), ow = o1 - o0;
  X.wall('stone', 0, ow, DK, T, sky.filter((_, i) => open(i)).map(([a, b]) => ({ u0: o1 - b, u1: o1 - a, y0: S0, y1: S1 })), pale);
  sky.forEach(([a, b], i) => {
    A.reveal('stone', { u0: a, u1: b, y0: S0, y1: S1 }, TH, pale);
    if (!open(i)) A.glass(a, b, S0, S1, -TH, { nu: 1, nv: 1, col: pane, line: 0.05 });
    k.detail(() => { // a splayed jamb at the right, carved panels below
      A.box('stone', b, b + 0.16, S0 - 0.05, S1 + 0.05, 0, 0.09, L(rgb(178, 172, 164)));
      A.box('stone', a - 0.12, b + 0.12, 38.55, 40.1, 0, 0.05, L(rgb(156, 150, 142))), A.box('stone', a + 0.05, b - 0.05, 39.0, 39.85, 0.05, 0.13, L(rgb(170, 164, 156))), A.box('stone', a - 0.02, b + 0.02, 38.62, 38.86, 0.05, 0.15, L(rgb(170, 164, 156)));
    });
  });
  // the other three: a stair's long slot of glass on the north side, paired windows, a plain back
  { const H = floors(P, 7, FL, 0.95, 2.55).filter((r) => r[1] < T - 1);
    pierced(D, 0, D.len, y0, T, [...win([[3, 4.9], [5.7, 7.6], [18, 19.9], [20.7, 22.6]], H), { u0: 24.6, u1: 26, y0: P, y1: 44 }], pale, 0.3, pane, { sill: pale });
    pierced(B, 0, B.len, y0, T, win(spans(2, B.len - 2, 6, 1.9), H), pale, 0.3, pane, { sill: pale }), back(k, C, y0, T, 7, pale, pane); }
  // roof: two solid ends and the back, the court open to the sky behind the screen
  const hole: V2[] = [A.xz(o0, -TH), A.xz(o1, -TH), A.xz(o1, OD), A.xz(o0, OD)], R0 = T - 1.1, deck = L(rgb(118, 118, 112), 1.5, 1.5), i1 = inset(q, 0.5);
  k.cap('stone', q, T, pale, false, [i1]), k.cap('conc', i1, R0, deck, false, [hole]), k.cap('conc', hole, DK, deck);
  for (let i = 0; i < 4; i++) new Face(k, i1[(i + 1) % 4], i1[i]).rect('stone', 0, Math.hypot(i1[i][0] - i1[(i + 1) % 4][0], i1[i][1] - i1[(i + 1) % 4][1]), R0, T, 0, pale);
  for (const [a, b, e, g] of [[o0, o0, -TH, OD], [o0, o1, OD, OD], [o1, o1, OD, -TH]]) { const f = new Face(k, A.xz(a, e), A.xz(b, g)); f.rect('stone', 0, f.len, DK, R0 + 0.4, 0, pale); }
  k.detail(() => { const f = new Face(k, A.xz(o0, OD), A.xz(o1, OD)); for (let u = 2; u < f.len - 2; u += 4) f.glass(u, u + 2.2, DK + 0.1, DK + 2.5, 0.02, { nu: 2, nv: 1, col: pane, line: 0.05 }); });
  for (const f of [A, B, C, D]) coping(f, T, L(rgb(150, 150, 144)), 0.55);
  topGear(k, [A.xz(8, -14), A.xz(36, -14), A.xz(36, -28), A.xz(8, -28)], R0, 8, { col: rgb(150, 146, 138), h: 3, mast: 5 }), roofRow(k, B, 9, 27, R0, -2.6, 174), roofRow(k, D, 3, 18, R0, -2.6, 175, { tank: 0, vents: 3 });
  // ribbed glass roofs slope away from both ends
  for (const [a, b, h] of [[0.9, 6.2, 1.7], [m - 11.5, m - 2.6, 2.2]]) {
    const g = L(rgb(66, 84, 82), 0.5, 0), Q = (u: number, y: number, d: number) => A.at(u, y, d);
    k.quad('metal', Q(a, T + h, -1.2), Q(b, T, -1.2), Q(b, T, -9), Q(a, T + h, -9), g, [[0, 0], [b - a, 0], [b - a, 8], [0, 8]]), k.tri('metal', Q(a, T, -1.2), Q(b, T, -1.2), Q(a, T + h, -1.2), g), k.tri('metal', Q(b, T, -9), Q(a, T, -9), Q(a, T + h, -9), g), k.quad('metal', Q(a, T, -9), Q(a, T, -1.2), Q(a, T + h, -1.2), Q(a, T + h, -9), g);
    k.detail(() => { for (let d = -1.2; d >= -9.1; d -= 0.78) k.bar('metal', Q(a, T + h + 0.05, d), Q(b, T + 0.05, d), 0.07, 0.1, L(rgb(122, 138, 134))); });
  }
  A.letters('gongdeok_court', m * 0.58, T - 4, 1.85, { col: BLUE, side: rgb(40, 48, 78), d: 0.06, t: 0.2, day: 0, night: 0.5, fit: 15.6 });
  A.plate('metal', Array.from({ length: 20 }, (_, i) => [m * 0.36 + Math.cos(i * 0.31416) * 1.05, T - 3.1 + Math.sin(i * 0.31416) * 1.05] as V2), 0.05, 0.22, L(BLUE), L(rgb(40, 48, 78)));
  k.detail(() => A.plate('metal', Array.from({ length: 20 }, (_, i) => [m * 0.36 + Math.cos(i * 0.31416) * 0.7, T - 3.1 + Math.sin(i * 0.31416) * 0.7] as V2), 0.22, 0.27, L(rgb(156, 152, 142)), L(rgb(120, 118, 112))));
  A.wash(m * 0.36 - 1.5, m * 0.58 + 8.5, T - 4.4, T - 1, 0.03, rgb(50, 46, 38));

  // ---- the yard: a bed with clipped trees before the canopy, lamp posts, flags, the fence with its two gate piers by the pavement
  F.box('stone', 15.5, 25, 0, 0.5, 5.7, 7.7, stone, true), k.quad('conc', F.at(15.7, 0.51, 7.5), F.at(24.8, 0.51, 7.5), F.at(24.8, 0.51, 5.9), F.at(15.7, 0.51, 5.9), L(rgb(72, 66, 48)));
  k.detail(() => { for (let i = 0; i < 12; i++) { const p = F.xz(16.2 + i * 0.75, 6.9 + (i % 2) * 0.25); k.shrub(p[0], 0.45, p[1], 0.42, 700 + i); } for (const [u, s] of [[22.6, 0.55], [23.3, 0.36]]) { const p = F.xz(u, 6.5); ball(k, 'conc', [p[0], 0.5 + s * 0.45, p[1]], s, L(rgb(120, 118, 110)), 8, 0.85); } });
  for (const [i, [u, d, h]] of ([[17.5, 6.5, 3.1], [20.2, 6.6, 2.7], [33, 6.6, 3.2], [43, 2.2, 2.8], [47.5, 2, 3], [3, 2, 2.9], [1, 1.9, 2.3]] as [number, number, number][]).entries()) clipped(k, F, u, d, h, 90 + i, u > 15 && u < 25 ? 0.5 : 0);
  k.pine(...F.at(49.5, 0, 24.8), 6.5, 11), k.pine(...F.at(45.5, 0, 24.6), 5.6, 12);
  for (const u of [4, 47]) k.detail(() => { const p = F.xz(u, 8.2); k.tube('metal', p[0], p[1], 0.07, 0, 4.6, L(rgb(168, 172, 172)), 8), F.box('metal', u - 0.12, u + 0.12, 4.6, 4.72, 8, 9, L(rgb(168, 172, 172)), true), k.quad('lamp', F.at(u - 0.09, 4.59, 8.4), F.at(u + 0.09, 4.59, 8.4), F.at(u + 0.09, 4.59, 8.95), F.at(u - 0.09, 4.59, 8.95), L(rgb(244, 240, 226))); });
  const taegeuk = (a: number, b: number): RGB => { const x = (a - 0.5) * 1.25, y = (b - 0.5) * 1.5, r = Math.hypot(x, y); return r < 0.33 ? (y - 0.12 * Math.sin(x * 9) < 0 ? rgb(158, 48, 52) : rgb(44, 62, 112)) : Math.abs(r - 0.68) < 0.1 && Math.abs(Math.abs(x) - Math.abs(y)) < 0.14 ? rgb(44, 44, 48) : rgb(196, 196, 190); };
  flag(k, F, 27, 25.8, 12.5, taegeuk), flag(k, F, 24.8, 25.8, 11.5, (a, b) => (Math.hypot((a - 0.5) * 1.25, (b - 0.5) * 1.5) < 0.3 ? rgb(190, 190, 184) : rgb(48, 60, 104))), flag(k, F, 29.2, 25.8, 11.5, (a, b) => (Math.hypot((a - 0.5) * 1.25, (b - 0.5) * 1.5) < 0.3 ? rgb(66, 92, 140) : rgb(186, 188, 184)));
  const gs = L(rgb(150, 154, 148), 0.95, 0.72);
  gate(F, 3.9, 7, 4.1, 26.6, 27.4, gs), gate(F, 8.7, 10.5, 2.9, 26.6, 27.4, gs), fence(F, 10.5, 51.6, 27);
  F.box('stone', 5.1, 5.75, 1.15, 3.2, 27.4, 27.47, L(rgb(186, 184, 174))), F.letters('gongdeok_court', 5.42, 2.9, 0.19, { col: rgb(50, 50, 52), d: 27.475, t: 0.01, down: 1.28, day: 0, night: 0.12 });
  k.detail(() => {
    const p = F.part(0, 52, 27.54); p.plate('metal', Array.from({ length: 20 }, (_, i) => [9.6 + Math.cos(i * 0.31416) * 0.3, 2.3 + Math.sin(i * 0.31416) * 0.3] as V2), 0, 0.03, L(rgb(52, 82, 130))), p.letters(N('no174'), 9.6, 2.2, 0.2, { col: WHITE, d: 0.03, t: 0.005, day: 0.03, night: 0.15 });
    // the court's notice case and a bank's blue machine booth stand against the fence
    p.box('metal', 11.6, 13.9, 0.85, 2.35, 0, 0.16, L(rgb(40, 50, 76))), p.rect('metal', 11.72, 13.78, 0.97, 2.1, 0.165, L(rgb(168, 166, 152))); for (let i = 0; i < 6; i++) p.box('metal', 11.85 + (i % 3) * 0.64, 12.35 + (i % 3) * 0.64, i < 3 ? 1.6 : 1.05, i < 3 ? 2.02 : 1.48, 0.165, 0.17, L([rgb(196, 194, 186), rgb(182, 170, 122), rgb(190, 192, 192)][i % 3]));
    p.letters('gongdeok_court', 12.75, 2.17, 0.1, { col: WHITE, d: 0.165, t: 0, day: 0.05, night: 0.3 });
    p.box('metal', 15.6, 16.9, 0.1, 2.1, 0, 0.8, L(rgb(46, 84, 132)), true), p.letters(N('neohui'), 16.25, 1.45, 0.24, { col: WHITE, d: 0.81, t: 0.01, day: 0.08, night: 0.6 }), p.box('metal', 15.75, 16.75, 0.35, 1.1, 0.8, 0.82, L(rgb(168, 176, 184))), p.letters(N('365'), 16.25, 0.85, 0.11, { col: BLUE, d: 0.825, t: 0, day: 0.02, night: 0.2 });
  });
  // ---- service gear: pipes, units, cameras
  for (const u of [0.35, w - 0.35]) drain(F, u, 0, P - 0.3, 0, rgb(120, 104, 96)); for (const u of [0.4, NN.len - 0.4]) drain(NN, u, 0, P - 0.3, 0, rgb(120, 104, 96));
  for (let i = 0; i < 4; i++) condenser(EE, 4 + i * 1.3, 0.1, 0.1, true); camera(F, 6.9, 7.4), camera(F, 45, 7.4), camera(NN, 20, 7), camera(SS, 2, 7);
  k.detail(() => { EE.box('metal', 24, 26.4, 0.05, 2.5, 0.01, 0.07, L(rgb(112, 118, 120), 0.6, 0)), EE.box('stone', 23.6, 26.8, 2.7, 2.9, 0, 1, band); });
}

/** 마포대로 174: eight floors of paired windows between ribs and broad piers of grey-white tile, over two storeys of glass set back between the piers; a dark canopy in the middle.
 * Heights and bays from 119539224302067 and 654252802852986 (the top is cut off in both). */
export function prosecutors(k: Kit) {
  const A0: V2 = [2658.95, 814.25], S: V2 = [2640.15, 862.15], E1: V2 = [2666.4, 872.35], E0: V2 = [2685.25, 824.45], ring = [A0, S, E1, E0];
  const F = new Face(k, A0, S), SS = new Face(k, S, E1), EE = new Face(k, E1, E0), NN = new Face(k, E0, A0), w = F.len;
  const st = L(rgb(158, 158, 152), 0.9, 0.3), pier = L(rgb(166, 166, 160), 0, 2.05), slab = L(rgb(150, 150, 144), 1.2, 0.6), pane = rgb(34, 40, 50), sill = L(rgb(40, 42, 46)), dark = L(rgb(46, 48, 52), 1.5, 0), iron = L(DARK);
  const G = 9, Y0 = 11, H = 4.1, n = 8, T = 47.5, W = 2.7, g = 0.8, pair = 2 * W + g;
  const rows: Span[] = Array.from({ length: n }, (_, j) => [Y0 + j * H, Y0 + j * H + 1.85]);
  const front = (f: Face, c: number, foot: boolean) => {
    const p = f.len / c, at = (i: number) => (i + 0.5) * p - pair / 2, cols = Array.from({ length: c }, (_, i): Span[] => [[at(i), at(i) + W], [at(i) + W + g, at(i) + pair]]).flat();
    grid(k, f, 0, f.len, G, T, cols, rows.map(([a, b]): Span => [a + 0.28, b]), { look: st, r: 0.35, out: 0, glass: () => ({ nu: 3, nv: 1, col: pane, line: 0.05 }) });
    for (let i = 0; i <= c; i++) { const u = i * p, h = i === 0 || i === c ? 1.1 : 0.55, a = Math.max(-0.02, u - h), b = Math.min(f.len + 0.02, u + h); f.box('stone', a, b, 0, T - 2.9, foot ? -1.5 : 0, 0.32, pier), k.detail(() => f.box('stone', a - 0.05, b + 0.05, 0, 0.5, -0.1, 0.38, slab)); }
    for (let i = 0; i < c; i++) fin(f, at(i) + W + g / 2, 0.44, Y0 - 0.25, Y0 + n * H - 1.6, 0, 0.2, pier, 'stone');
    k.detail(() => {
      for (const [a, b] of cols) for (const [y] of rows) f.box('metal', a, b, y, y + 0.28, -0.34, -0.06, sill), f.box('stone', a - 0.06, b + 0.06, y - 0.09, y, -0.05, 0.08, pier);
      // stepped corbels over each pair, a row of small square holes in the wall above
      for (let i = 0; i < c; i++) { for (let q = 0; q < 3; q++) f.box('stone', at(i) - 0.15, at(i) + pair + 0.15, Y0 + n * H - 1.65 + q * 0.2, Y0 + n * H - 1.45 + q * 0.2, 0, 0.1 + q * 0.09, pier); for (const u of [1.35, 3.1, 4.85]) f.box('metal', at(i) + u - 0.22, at(i) + u + 0.22, T - 3.2, T - 2.76, 0, 0.012, L(rgb(96, 98, 98))); }
    });
    f.box('stone', -0.05, f.len + 0.05, T - 0.35, T, 0, 0.12, pier), coping(f, T, L(rgb(140, 142, 138)), 0.5);
    return { p, at };
  };
  const { p } = front(F, 6, true);
  front(SS, 3, false), front(EE, 6, false), front(NN, 3, false);

  // ---- the foot. Front: glass a step and a half back between the piers, a band of the floor between, brown blinds above it
  const B = -1.5;
  F.rect('stone', 0, w, G - 0.02, G, 0, st), k.quad('conc', F.at(0, G, B), F.at(w, G, B), F.at(w, G, 0), F.at(0, G, 0), L(rgb(132, 132, 126), 1.2, 1.2));
  for (let i = 0; i < 6; i++) {
    const h0 = i === 0 ? 1.1 : 0.55, h1 = i === 5 ? 1.1 : 0.55, a = i * p + h0, b = (i + 1) * p - h1, mid = i === 2 || i === 3, y = 0.3;
    fitOut(k, F, a, b, y, 4.6, B, [(['office', 'office', 'lobby', 'lobby', 'bank', 'bank'] as const)[i]], i), F.pane(a, b, y, 4.6, B + 0.012, mid ? 0.1 : 0.35, 1.7);
    F.rect('metal', a, b, 4.6, 6.6, B, L(rgb(38, 40, 44), 1.5, 0)), F.glass(a, b, 6.6, G - 0.1, B, { nu: 5, nv: 1, col: rgb(66, 58, 48), line: 0.05, use: 0 });
    F.box('stone', a, b, 0, y, B - 0.1, B + 0.2, slab);
    k.detail(() => { const c = 5; for (let j = 0; j <= c; j++) { const u = a + ((b - a) * j) / c; F.box('metal', Math.max(a, u - 0.04), Math.min(b, u + 0.04), y, 6.6, B, B + 0.11, iron); } for (const e of [y + 0.04, 2.7, 4.6, 5.6, 6.6]) F.box('metal', a, b, e - 0.04, e + 0.04, B, B + 0.1, iron); });
  }
  for (const f of [SS, NN]) for (let i = 0; i < 3; i++) { const q = f.len / 3, a = i * q + (i ? 0.55 : 1.1), b = (i + 1) * q - (i < 2 ? 0.55 : 1.1); f.rect('stone', i * q, (i + 1) * q, 6.6, G, 0, st), pierced(f, i * q, (i + 1) * q, 0, 6.6, [{ u0: a + 0.3, u1: b - 0.3, y0: 1, y1: 2.9 }, { u0: a + 0.3, u1: b - 0.3, y0: 4.4, y1: 6.2 }], st, 0.3, pane, { nu: 4, sill: pier }); }
  EE.rect('stone', 0, EE.len, 0, G, 0, st);
  // the canopy: a dark slab with cut corners, on two piers; steps, doors, the gate through which one is let in
  { const a = 17.6, b = 33.9, y0 = 5.3, y1 = 7, D = 5.4, c = 1.6, pl: V2[] = [F.xz(a, 0), F.xz(a, D - c), F.xz(a + c, D), F.xz(b - c, D), F.xz(b, D - c), F.xz(b, 0)], m = (a + b) / 2;
    k.block('metal', pl, y0, y1, dark, true), k.detail(() => { for (const [q, e] of [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5]]) { const f = new Face(k, pl[q], pl[e]); for (const y of [y0 + 0.1, y0 + 0.95, y1 - 0.12]) f.box('metal', 0, f.len, y, y + 0.05, 0, 0.05, L(rgb(84, 86, 90))); }
      for (let u = a + 1.6; u < b - 1; u += 2.6) for (const d of [1.2, 3.4]) k.quad('lamp', F.at(u - 0.16, y0 - 0.01, d - 0.16), F.at(u + 0.16, y0 - 0.01, d - 0.16), F.at(u + 0.16, y0 - 0.01, d + 0.16), F.at(u - 0.16, y0 - 0.01, d + 0.16), L(WARM)); });
    for (const u of [a + 1.9, b - 1.9]) F.box('stone', u - 0.45, u + 0.45, 0, y0, 3.6, 4.5, pier, true), F.box('stone', u - 0.55, u + 0.55, 0, 0.4, 3.5, 4.6, slab, true);
    for (let i = 0; i < 2; i++) F.box('stone', a + 0.4, b - 0.4, 0, 0.3 - i * 0.15, B, 0.6 + i * 0.4, L(rgb(140, 140, 134), 1.2, 0));
    for (const u of [m - 3.4, m + 0.9]) doors(F, u, u + 2.5, 0.32, 2.68, B + 0.1, L(STEEL));
    k.detail(() => { for (const u of [m - 2.15, m + 2.15]) F.box('conc', u - 1.3, u + 1.3, 0.3, 0.32, -1.2, 0.2, L(rgb(54, 56, 58)));
      for (const u of [a + 0.8, b - 0.8]) { F.wire('metal', [[u, 0, 1.3], [u, 1.05, 1.2], [u, 1.2, -0.6]], 0.05, L(STEEL)); const q = F.xz(u, -0.9); k.tube('conc', q[0], q[1], 0.28, 0.3, 0.85, L(rgb(120, 118, 112)), 12), k.shrub(q[0], 0.82, q[1], 0.5, Math.round(u * 9)); } });
    F.letters('gongdeok_pros', m, y0 + 0.5, 0.62, { col: rgb(176, 176, 170), side: rgb(70, 72, 76), d: D + 0.01, t: 0.06, day: 0.02, night: 0.8, track: 0.1 });
    F.wash(a + 0.4, b - 0.4, y0, 0.4, B + 0.12, rgb(44, 38, 28)); }
  // the small glass porch of the public office at the south end, its blue board down the corner pier
  { const a = 44.6, b = 47.8, d0 = 0.1, d1 = 3, h = 2.9, gl = (f: Face, door = false) => { f.pane(0, f.len, 0.12, h, 0, 0.14, 1.3); k.detail(() => { for (let u = 0; u <= f.len + 0.01; u += f.len / 3) f.box('metal', Math.max(0, u - 0.035), Math.min(f.len, u + 0.035), 0, h, -0.03, 0.05, L(STEEL)); f.box('metal', 0, f.len, 2.25, 2.33, -0.03, 0.05, L(STEEL)); }); if (door) doors(f, f.len * 0.2, f.len * 0.8, 0.12, 2.25, 0.04, L(STEEL)); };
    F.box('stone', a - 0.15, b + 0.15, 0, 0.12, d0, d1 + 0.6, slab), F.box('metal', a - 0.25, b + 0.25, h, h + 0.3, d0, d1 + 0.25, L(rgb(168, 170, 168)));
    { const c = F.at((a + b) / 2, h + 1.15, 1.5), q = [F.at(a - 0.25, h + 0.3, d1 + 0.25), F.at(b + 0.25, h + 0.3, d1 + 0.25), F.at(b + 0.25, h + 0.3, d0), F.at(a - 0.25, h + 0.3, d0)]; for (let i = 0; i < 4; i++) k.tri('metal', q[i], q[(i + 1) % 4], c, L(rgb(150, 154, 152), 0.5, 0)); }
    gl(new Face(k, F.xz(a, d1), F.xz(b, d1)), true), gl(new Face(k, F.xz(a, d0), F.xz(a, d1))), gl(new Face(k, F.xz(b, d1), F.xz(b, d0)));
    k.detail(() => k.quad('lamp', F.at(a + 1, h - 0.02, 1), F.at(b - 1, h - 0.02, 1), F.at(b - 1, h - 0.02, 2), F.at(a + 1, h - 0.02, 2), L(rgb(244, 240, 226))));
    F.box('metal', w - 0.95, w - 0.25, 1.5, 5.1, 0.33, 0.45, L(rgb(44, 74, 118))), F.letters(N('civil'), w - 0.6, 4.35, 0.46, { col: WHITE, d: 0.455, t: 0.02, down: 1.35, day: 0.06, night: 0.9 }); }
  F.letters('gongdeok_pros', w / 2, T - 2.35, 1.7, { col: rgb(84, 88, 92), side: rgb(60, 62, 66), d: 0.06, t: 0.2, day: 0, night: 0.5, track: 0.12 });
  // ---- roof and back
  k.roof('stone', ring, T, 1.2, 0.45, st, L(rgb(118, 120, 116), 1.5, 1.5));
  topGear(k, inset(ring, 5), T - 1.2, 19, { col: rgb(150, 150, 146), h: 4, mast: 6 }), roofRow(k, SS, 3, 22, T - 1.2, -2.6, 191), roofRow(k, F, 6, 20, T - 1.2, -2.4, 192, { tank: 0 });
  const low: V2[] = [E1, [2681.75, 877.4], [2697.4, 834.75], [2681.9, 828.5]];
  for (const [i, a] of low.entries()) if (i < 3) {
    const f = new Face(k, a, low[i + 1]);
    grid(k, f, 0, f.len, 0, 13.8, spans(1, f.len - 1, Math.max(2, Math.round(f.len / 4.6)), 2.6), [[1.2, 3], [5.1, 6.9], [9.2, 11]], { look: st, r: 0.25, out: 0, glass: () => ({ nu: 3, nv: 1, col: pane, line: 0.05 }) });
    coping(f, 13.8, L(rgb(140, 142, 138)), 0.4), drain(f, 0.3, 0, 13.6, 0, rgb(140, 142, 138));
    if (i === 1) for (let j = 0; j < 4; j++) condenser(f, 3 + j * 1.3, 0.1, 0.1, true);
  }
  k.cap('conc', low, 13.8, L(rgb(112, 114, 110), 1.5, 1.5)), roofRow(k, new Face(k, low[1], low[2]), 4, 24, 13.9, -3, 193);
  for (const u of [1.3, w - 1.3]) drain(F, u, 0, T - 3, 0.32, rgb(150, 150, 146), 0.045);
  camera(F, 9, 8.2), camera(F, 42, 8.2), camera(SS, 3, 7), camera(NN, 20, 7);

  // ---- the yard: a bank of shrubs and pines beside the doors (this side of the drive that goes round the house), the long fence and the gate with its guard's niche by the pavement
  for (const [a, b] of [[7.5, 16.8], [34.6, 43.2]]) {
    F.box('stone', a, b, 0, 0.45, 2.5, 4.6, slab, true), k.quad('conc', F.at(a + 0.2, 0.46, 4.4), F.at(b - 0.2, 0.46, 4.4), F.at(b - 0.2, 0.46, 2.7), F.at(a + 0.2, 0.46, 2.7), L(rgb(72, 66, 48)));
    k.detail(() => { const r = rng(Math.round(a * 10)); for (let u = a + 0.6; u < b - 0.4; u += 0.95) for (const d of [3.1, 4]) { const q = F.xz(u + r() * 0.2, d + r() * 0.2); k.shrub(q[0], 0.4, q[1], 0.5 + r() * 0.3, Math.round(u * 31 + d)); } });
  }
  k.pine(...F.at(36.3, 0.4, 3.5), 4.6, 5), k.pine(...F.at(40.6, 0.4, 3.6), 3.8, 6), k.pine(...F.at(11, 0.4, 3.5), 5, 7);
  const gs = L(rgb(150, 154, 148), 0.95, 0.72), q = F.part(0, w, 0);
  gate(q, 46, 50.2, 4.1, 26.2, 27.5, gs), gate(q, 42.4, 44.2, 2.9, 26.7, 27.5, gs), fence(q, 2, 42.4, 27.1);
  q.box('stone', 47.8, 48.45, 1.0, 3.3, 27.5, 27.57, L(rgb(186, 184, 174))), q.letters('gongdeok_pros', 48.12, 3.02, 0.18, { col: rgb(50, 50, 52), d: 27.575, t: 0.01, down: 1.25, day: 0, night: 0.12 });
  { const s = new Face(k, F.xz(50.2, 27.5), F.xz(50.2, 26.2)), arc = (r: number): V2[] => [[0.65 - r, 0.02], ...Array.from({ length: 9 }, (_, i): V2 => [0.65 - r * Math.cos((i * Math.PI) / 8), 1.75 + r * Math.sin((i * Math.PI) / 8)]), [0.65 + r, 0.02]]; k.detail(() => { s.plate('metal', arc(0.56), 0, 0.14, L(rgb(84, 82, 74))), s.plate('metal', arc(0.44), 0.14, 0.15, L(rgb(36, 38, 42))); }); }
  for (const [i, [u, d, h]] of ([[6, 24.9, 3.2], [12, 25.1, 2.8], [26, 25, 3.3], [33, 24.9, 2.9], [38.5, 25.1, 3.1]] as [number, number, number][]).entries()) clipped(k, F, u, d, h, 190 + i);
  k.detail(() => { for (let u = 3; u < 42; u += 1.3) { const c = F.xz(u, 26.1); k.shrub(c[0], 0, c[1], 0.6, 800 + Math.round(u * 3)); } });
}
