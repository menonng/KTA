// The dark glass block on 이태원로 round which an outside stair winds from the pavement to the roof
// (docs/districts/itaewon.md 1-2): every line is from the architects' four elevations.
import { Face, rgb, rng, shade, type Kit, type V2, type V3 } from '../../kit';
import { DARK, fitOut, flight, foot, glassRail, L, sheet } from './parts';
import { plant } from '../../station';
import { ashtray, bench, bollard, camera, door, easel, grille as vent, notice, number, pipe, planter, pot, roofKit, sconce } from './extras';
import { coffee, gallery as art, inside, storeyOf } from './rooms';

// front line along the street, then round: south-west and north-east corners of the front, the narrower back
const T: V2 = [0.698, -0.716], N: V2 = [0.716, 0.698], A: V2 = [6506.7, 2367.9];
const at = (u: number, d: number): V2 => [A[0] + T[0] * u + N[0] * d, A[1] + T[1] * u + N[1] * d];
const B = at(21.5, 0), CE = at(16.1, -16.8), CW = at(0, -16.8);
const TOP = 18.9, REC = 2.3;
const BLACK = L(rgb(42, 42, 45), 1.15, 0), EDGE = L(rgb(62, 63, 66)), MARBLE = L(rgb(46, 48, 52), 0.9, 1.2);
type Path = V2[];
const y = (p: Path, u: number) => {
  for (let i = 0; i + 1 < p.length; i++) if (u <= p[i + 1][0]) return p[i][1] + ((p[i + 1][1] - p[i][1]) * (u - p[i][0])) / Math.max(1e-6, p[i + 1][0] - p[i][0]);
  return p[p.length - 1][1];
};
const cutPath = (p: Path, a: number, b: number): Path => [[a, y(p, a)], ...p.filter(([u]) => u > a + 0.01 && u < b - 0.01), [b, y(p, b)]];

export function stairHelix(k: Kit) {
  const F = new Face(k, A, B), E = new Face(k, B, CE), W = new Face(k, CW, A), R = new Face(k, CE, CW);
  foot(k, [A, B, CE, CW]);
  const flat = (f: Face, v: number): Path => [[0, v], [f.len, v]];
  const p = (f: Face, ...q: V2[]): Path => [[0, q[0][1]], ...q, [f.len, q[q.length - 1][1]]];
  // the bands, upper and lower edge on each wall
  const Fa = [p(F, [8.64, 11.36], [15.65, 7.88]), p(F, [8.46, 10.53], [15.4, 7.0])], Fb = [p(F, [8.2, 7.88], [15.3, 4.37]), p(F, [7.9, 6.6], [14.95, 3.1])], Fc = [p(F, [3.6, 4], [11.6, 0]), p(F, [3.4, 3.1], [9.8, 0])];
  const Ea = [p(E, [1.95, 7.88], [9.8, 3.85]), p(E, [1.8, 7.0], [9.6, 2.95])], Eb = [p(E, [1.3, 4.37], [9.3, 0.2]), p(E, [1.3, 3.1], [7.7, 0])];
  const Eu: [Path, Path] = [[[4.2, TOP], [14.8, 14.7], [E.len, 14.7]], [[1.5, TOP], [14.3, 13.5], [E.len, 13.5]]], Et: [Path, Path] = [[[11.6, TOP], [14.8, 18.3], [E.len, 18.3]], [[9.5, TOP], [14.5, 17.45], [E.len, 17.45]]];
  const Rt = [p(R, [5.6, 18.3], [12.9, 14.7]), p(R, [5.4, 17.45], [12.7, 13.85])], Ru = [p(R, [5.55, 14.7], [12.4, 11.25]), p(R, [5.2, 13.5], [12.1, 9.95])];
  const Wt = [p(W, [7.4, 14.7], [14.4, 11.36]), p(W, [7.2, 13.85], [14.2, 10.53])], Wu = [p(W, [7.05, 11.25], [14.1, 7.88]), p(W, [6.75, 9.95], [13.75, 6.6])];
  const low = (f: Face) => [flat(f, 3.95), flat(f, 3.1)];
  const band = (f: Face, b: Path[], u0 = 0, u1 = f.len) => {
    const up = cutPath(b[0], Math.max(u0, b[0][0][0]), u1), dn = cutPath(b[1], Math.max(u0, b[1][0][0]), u1);
    f.plate('metal', [...dn, ...[...up].reverse()], -0.35, 0.02, BLACK, EDGE);
    for (const q of [up, dn]) f.wire('metal', q.map(([u, v]) => [u, v, 0.02] as V3), 0.09, EDGE);
  };

  /** The glass between two lines: `n` rows of leaning panes, each with its free edge out. */
  const panes = (f: Face, lo: Path | number, hi: Path | number, n: number, u0: number, u1: number, col = rgb(62, 72, 88)) => {
    const c = Math.round((u1 - u0) / 1.0), w = (u1 - u0) / c, v = (q: Path | number, u: number) => (typeof q === 'number' ? q : y(q, u)), R0 = rng(Math.round(u0 * 7 + n * 13 + f.len * 5));
    f.part(u0, u1, -0.06);
    for (let i = 0; i < c; i++) {
      const a = u0 + i * w, b = a + w, m = (a + b) / 2, l0 = v(lo, m), h0 = v(hi, m);
      if (h0 - l0 < 0.15) continue;
      const g = Math.min(v(lo, a), v(lo, b), l0), t = Math.max(v(hi, a), v(hi, b), h0);
      f.rect('metal', a, b, g, t, -0.05, L(rgb(30, 31, 34)));
      for (let r = 0; r < n; r++) {
        const q0 = r ? l0 + ((h0 - l0) * r) / n : g, q1 = r === n - 1 ? t : l0 + ((h0 - l0) * (r + 1)) / n;
        const P = (u: number, h: number, d: number) => f.at(u, h, d), o = Math.floor(R0() * 900), in0 = 0.02, out = 0.2;
        k.quad('glass', P(a + 0.17, q0 + 0.03, in0), P(b, q0 + 0.03, out), P(b, q1 - 0.03, out), P(a + 0.17, q1 - 0.03, in0), { col: shade(col, 0.88 + R0() * 0.24), aux: [-0.012, 0.012, 0] }, [[o, r], [o + 1, r], [o + 1, r + 1], [o, r + 1]]);
        k.quad('metal', P(b, q0, out), P(b, q0, -0.05), P(b, q1, -0.05), P(b, q1, out), L(rgb(36, 37, 40)));
        k.quad('metal', P(a, q0, -0.05), P(b, q0, -0.05), P(b, q0, out + 0.01), P(a, q0, 0), EDGE);
        k.quad('metal', P(a, q1, 0), P(b, q1, out + 0.01), P(b, q1, -0.05), P(a, q1, -0.05), EDGE);
      }
    }
  };
  /** The open gallery between two bands: its floor (steps where it climbs), ceiling, the wall behind, a glass rail. */
  const gallery = (f: Face, lo: Path, hi: Path, o: { u0?: number; u1?: number; door?: [number, number]; win?: V2[]; open?: number } = {}) => {
    const a = o.u0 ?? 0, b = o.u1 ?? f.len, us = [...new Set([a, ...lo.map((q) => q[0]), ...hi.map((q) => q[0]), b])].filter((u) => u >= a && u <= b).sort((x, z) => x - z);
    for (let i = 0; i + 1 < us.length; i++) {
      const u0 = us[i], u1 = us[i + 1], l0 = y(lo, u0), l1 = y(lo, u1), h0 = y(hi, u0), h1 = y(hi, u1), P = (u: number, v: number, d: number) => f.at(u, v, d);
      if (Math.abs(l1 - l0) < 0.05) k.quad('conc', P(u0, l0 - 0.02, -0.3), P(u1, l1 - 0.02, -0.3), P(u1, l1 - 0.02, -REC), P(u0, l0 - 0.02, -REC), L(rgb(92, 92, 92), 0.6, 0.6));
      else flight(f, u1, u0, l1, l0, -REC, -0.3, 'conc', L(rgb(84, 84, 86)));
      if (!(o.open !== undefined && u0 < o.open)) k.quad('metal', P(u0, h0, -REC), P(u1, h1, -REC), P(u1, h1, 0), P(u0, h0, 0), L(rgb(34, 34, 37), 1.2, 1.2));
      const c0 = Math.max(u0, a ? a : REC), c1 = Math.min(u1, b < f.len ? b : f.len - REC);
      // (the wall is left open at the door: the room behind it is real)
      const D = o.door && o.door[0] > c0 && o.door[1] < c1 ? o.door : null, wall = (a: number, b: number, up = 0) => f.plate('stone', [[a, y(lo, a) + up], [b, y(lo, b) + up], [b, y(hi, b)], [a, y(hi, a)]], -REC, -REC, MARBLE);
      if (D) wall(c0, D[0]), wall(D[1], c1), wall(D[0], D[1], 2.4); else if (c1 > c0) wall(c0, c1);
    }
    glassRail(k, f, cutPath(lo, a, b).map(([u, v]) => [u, v, -0.14] as V3), 1.12, L(rgb(128, 142, 142)), 0.2);
    k.detail(() => {
      for (let u = a + 1.2; u < b - 0.4; u += 1.3) f.box('metal', u - 0.012, u + 0.012, y(lo, u), y(lo, u) + 1.1, -0.15, -0.13, L(rgb(110, 122, 122)));
      for (let u = a + 1; u < b; u += 2.4) if (!(o.open !== undefined && u < o.open + 1)) {
        const v = y(hi, u) - 0.03, c = f.at(u, v, -1.1);
        k.box('lamp', c[0], c[1], c[2], 0.07, 0.03, 0.07, 0, { col: rgb(255, 236, 206) }, true);
      }
      if (o.door) {
        const [d0, d1] = o.door, v = y(lo, d0 + 0.1);
        art(k, f, [d0, d1, v, v + 2.4], -REC + 0.02, Math.round(d0 * 10 + f.len), { deep: 4.2, people: 2, plinths: true, lit: 1.3 });
        f.pane(d0, d1, v, v + 2.4, -REC + 0.04, 0.14, 1);
        f.box('metal', d0 + (d1 - d0) * 0.36 + 0.06, d0 + (d1 - d0) * 0.36 + 0.09, v + 0.8, v + 1.6, -REC + 0.1, -REC + 0.13, L(rgb(160, 162, 164)), true), f.box('conc', d0 + 0.9, d1 - 0.7, v, v + 0.02, -REC + 0.2, -REC + 0.9, L(rgb(48, 46, 46)));
        sconce(k, f, d0 - 0.3, v + 1.9, { d: -REC + 0.02 });
        f.frame({ u0: d0, u1: d1, y0: v, y1: v + 2.4 }, -REC + 0.02, 0.07, 0.1, L(DARK), { u: [d0 + (d1 - d0) * 0.36, d0 + (d1 - d0) * 0.72] });
      }
    });
    if (o.win) {
      const w = o.win;
      f.plate('glass', w, -REC + 0.03, -REC + 0.03, { col: rgb(120, 128, 132), aux: [0, 0, 0] });
      k.detail(() => {
        f.wire('metal', w.map(([u, v]) => [u, v, -REC + 0.06] as V3), 0.08, L(DARK), true);
        const x0 = Math.min(...w.map((q) => q[0])), x1 = Math.max(...w.map((q) => q[0])), hi1 = Math.max(...w.map((q) => q[1]));
        for (let u = x0 + 1; u < x1 - 0.3; u += 1) f.box('metal', u - 0.03, u + 0.03, y(lo, u), hi1, -REC, -REC + 0.09, L(DARK));
      });
    }
  };

  // the street front
  panes(F, Fa[0], TOP - 0.05, 4, 0, F.len);
  panes(F, Fc[0], Fb[1], 3, 0, 11.8, rgb(32, 35, 40));
  panes(F, 2.45, Fb[1], 1, 11.8, F.len, rgb(32, 35, 40));
  band(F, Fa), band(F, Fb), band(F, Fc, 0, 11.6);
  gallery(F, Fb[0], Fa[1], { door: [1.7, 4.2], win: [[10.6, 6.75], [15.3, 4.4], [18.1, 4.4], [18.1, 6.75]] });
  // the side to the lane
  panes(E, Ea[0], Eu[1], 6, 1.5, E.len);
  panes(E, Ea[0], TOP - 0.05, 4, 0, 1.5);
  panes(E, Et[0], TOP - 0.02, 1, 12, E.len);
  band(E, Eu, 1.5), band(E, Et, 9.5), band(E, Ea), band(E, Eb, 0, 7.7);
  gallery(E, Eb[0], Ea[1], { u1: 9.3 });
  gallery(E, Eu[0], Et[1], { u0: 4.2, open: 9.5, win: [[9.6, 17.3], [14.7, 14.75], [15.3, 14.75], [15.3, 17.3]] });
  // the back, over the neighbour's wall
  panes(R, Rt[0], TOP - 0.05, 3, 0, R.len);
  panes(R, 3.95, Ru[1], 4, 0, R.len);
  band(R, Rt), band(R, Ru), band(R, low(R));
  gallery(R, Ru[0], Rt[1], { door: [2.6, 4.9], win: [[8.5, 13.4], [11.9, 11.7], [13.7, 11.4], [13.7, 13.6]] });
  // the west side
  panes(W, Wt[0], TOP - 0.05, 4, 0, W.len);
  panes(W, 3.95, Wu[1], 3, 0, W.len);
  band(W, Wt), band(W, Wu), band(W, low(W));
  gallery(W, Wu[0], Wt[1], { door: [2.6, 5.2], win: [[11.2, 10.2], [13.9, 8.6], [14.4, 8.1], [14.4, 10.2]] });

  // the ground floor: the shop in the corner, the door under the stair, dark stone and louvres round the back
  const bk = L(rgb(38, 39, 42));
  // (the corner is one window round two streets: three dressed figures on a low stage, a rail behind them)
  storeyOf(k, [F.xz(19.25, -0.14), F.xz(21.4, -0.14), E.xz(2.95, -0.14), F.xz(19.25, -3.2)], 0.05, 2.5, [0, 1], { floor: rgb(120, 108, 94), wall: rgb(150, 142, 130), ceil: rgb(112, 108, 102), lit: 1.4, t: 0.02 });
  F.pane(19.2, 21.45, 0.05, 2.4, -0.1, 0.08, 1), E.pane(0.05, 2.95, 0.05, 2.9, -0.1, 0.08, 1);
  k.detail(() => {
    const q = inside(k, F, 0.05, -0.14), body = (u: number, v: number, top: [number, number, number], leg: [number, number, number]) => {
      q.box(u - 0.16, u - 0.02, 0.16, 0.95, v - 0.07, v + 0.07, leg), q.box(u + 0.02, u + 0.16, 0.16, 0.95, v - 0.07, v + 0.07, leg), q.box(u - 0.21, u + 0.21, 0.88, 1.48, v - 0.11, v + 0.11, top), q.box(u - 0.29, u - 0.21, 0.92, 1.44, v - 0.06, v + 0.06, top), q.box(u + 0.21, u + 0.29, 0.92, 1.44, v - 0.06, v + 0.06, top), q.box(u - 0.04, u + 0.04, 1.48, 1.56, v - 0.04, v + 0.04, rgb(176, 168, 156)), q.box(u - 0.08, u + 0.08, 1.56, 1.8, v - 0.1, v + 0.1, rgb(176, 168, 156));
    };
    q.box(19.35, 20.95, 0, 0.16, 0.25, 2.1, rgb(160, 150, 134));
    body(19.8, 0.7, rgb(72, 78, 88), rgb(44, 46, 50)), body(20.5, 0.95, rgb(160, 146, 122), rgb(70, 64, 58)), body(19.9, 1.7, rgb(112, 62, 54), rgb(50, 54, 62));
    for (let i = 0; i < 4; i++) q.box(19.6 + i * 0.35, 19.66 + i * 0.35, 2.38, 2.45, 0.5 + i * 0.3, 0.56 + i * 0.3, rgb(255, 238, 208), 4);
  });
  fitOut(k, F, 11.9, 19.2, 0.05, 2.4, -0.12, ['clothes', 'cafe'], 3, rgb(112, 100, 88));
  k.detail(() => {
    F.frame({ u0: 11.8, u1: 21.45, y0: 0, y1: 2.45 }, -0.12, 0.09, 0.16, bk, { u: [12.75, 13.75, 15.2, 16.2, 17.2, 18.2, 19.2, 20.3] });
    F.box('conc', 11.8, 15.3, 0, 0.14, 0, 0.9, L(rgb(70, 60, 52)));
    F.letters('itaewon_morrow', 17.7, 2.62, 0.26, { col: rgb(206, 198, 180), d: 0.22, day: 0.1, night: 1 });
  });
  k.detail(() => E.frame({ u0: 0, u1: 3, y0: 0, y1: 3 }, -0.1, 0.09, 0.14, bk, { u: [1, 2] }));
  sheet(k, E, 'metal', [[3, 0], [7.6, 0], [3, 2.2]], [], bk, { d: -0.1 });
  const dark = L(rgb(56, 57, 60), 1.1, 1.5);
  E.part(7.7, E.len, -3.2).rect('stone', 0, E.len - 7.7, 0, 3, 0, dark);
  k.quad('stone', E.at(7.7, 0, -3.2), E.at(7.7, 0, -0.1), E.at(7.7, 2.9, -0.1), E.at(7.7, 2.9, -3.2), dark);
  k.quad('metal', E.at(7.7, 3.08, -3.2), E.at(E.len, 3.08, -3.2), E.at(E.len, 3.08, 0), E.at(7.7, 3.08, 0), L(rgb(34, 34, 37), 1.2, 1.2));
  { const g = F.part(0, 9.8, -2.6); g.rect('stone', 0, 0.4, 0, 3.1, 0, dark), g.rect('stone', 5.2, 9.8, 0, 3.1, 0, dark), g.rect('stone', 0.4, 5.2, 2.7, 3.1, 0, dark); }
  k.quad('metal', F.at(0, 3.1, -2.6), F.at(3.4, 3.1, -2.6), F.at(3.4, 3.1, 0), F.at(0, 3.1, 0), L(rgb(34, 34, 37), 1.2, 1.2));
  k.quad('metal', F.at(3.4, 3.1, -2.6), F.at(9.8, 0, -2.6), F.at(9.8, 0, 0), F.at(3.4, 3.1, 0), bk);
  k.detail(() => {
    F.pane(0.4, 5.2, 0, 2.7, -2.54, 0.1, 1);
    F.frame({ u0: 0.4, u1: 5.2, y0: 0, y1: 2.7 }, -2.55, 0.08, 0.1, bk, { u: [1.5, 2.6, 3.4, 4.3] });
    for (const u of [1.6, 3.6]) { const c = F.at(u, 3.05, -1.2); k.box('lamp', c[0], c[1], c[2], 0.08, 0.03, 0.08, 0, { col: rgb(255, 236, 206) }, true); }
  });
  // under the stair a small coffee bar; doors, number, lamps, planting along the street and the lane
  coffee(k, F, [0.4, 5.2, 0.02, 2.7], -2.58, 46, { deep: 4.6, people: 0.6, bar: [2.0, 5.0], wall: rgb(96, 92, 90), floor: rgb(112, 108, 102), ceil: rgb(60, 58, 58), lamp: 3.4 });
  door(k, F, 1.56, 2.54, 0.03, 2.3, -2.5, { leaves: 1, col: rgb(38, 39, 42) }), door(k, F, 12.8, 13.7, 0.14, 2.38, -0.06, { leaves: 1, col: rgb(38, 39, 42) });
  F.letters('itaewon_morrow', 16.7, 1.35, 0.12, { col: rgb(206, 198, 180), d: -0.06, t: 0.005, day: 0.08, night: 0.6, fit: 0.86 });
  number(k, F, 5.6, 1.7, -2.58), camera(k, F, 6.6, 2.5, -2.58), notice(k, F, 6.3, 1.5, 0.3, 0.42, -2.58), sconce(k, F, 7.4, 1.9, { d: -2.58 }), ashtray(k, F.xz(5.9, -2.2)[0], 0, F.xz(5.9, -2.2)[1]);
  bench(k, F, 2.9, 4.9, -2.05, 0, rgb(110, 80, 58)), easel(k, F, 2.0, -0.6);
  for (const [i, u] of [0.35, 5.45, 16.2, 18.3].entries()) { const p = F.xz(u, i < 2 ? -1.9 : 0.42); pot(k, p[0], 0, p[1], 0.22, 0.46, 91 + i, { col: rgb(62, 64, 68), tall: i % 2 ? 0 : 1.2, green: 0.4 }); }
  planter(k, E, 8.2, 14.6, -3.1, -2.5, 0, 0.45, dark, 93), vent(k, E.part(7.7, E.len, -3.2), 2, 3, 2.2, 2.7), pipe(k, E, 7.9, 0, 3.0, { d: -3.2, col: rgb(70, 71, 74) });
  for (const u of [9.5, 12.5, 15.5]) { const p = E.xz(u, -0.3); bollard(k, p[0], 0, p[1], { h: 0.75, r: 0.05, col: rgb(66, 68, 72), lit: true }); }
  for (const u of [9, 11.5, 14]) k.detail(() => { const c = E.at(u, 3.05, -1.7); k.box('lamp', c[0], c[1], c[2], 0.07, 0.03, 0.07, 0, { col: rgb(255, 236, 206) }, true); E.wash(u - 0.9, u + 0.9, 3.0, 0.4, -3.18, rgb(40, 32, 22)); });
  R.wall('stone', 0, R.len, 0, 3.1, [{ u0: 0, u1: 7.7, y0: 0, y1: 3.1 }], dark, -0.3);
  R.part(0, 7.7, -2.4).rect('stone', 0, 7.7, 0, 3.1, 0, dark);
  W.rect('stone', 0, W.len - 1.8, 0, 3.1, -0.3, dark);
  k.detail(() => {
    for (const u of [9.5, 12, 14.5]) {
      R.box('metal', u - 0.55, u + 0.55, 0.6, 2.35, -0.3, -0.24, bk);
      for (let h = 0.7; h < 2.3; h += 0.12) R.box('metal', u - 0.5, u + 0.5, h, h + 0.05, -0.24, -0.2, EDGE);
    }
    W.glass(10, 15, 0.7, 2.8, -0.27, { nu: 5, nv: 2, col: rgb(80, 90, 98), line: 0.05 });
  });

  // the roof: a deck with a stair coming up through its open corner
  const q = (u: number, d: number) => E.xz(u, d);
  k.cap('conc', [A, B, q(4.2, 0), q(4.2, -REC), q(9.5, -REC), q(9.5, 0), CE, CW], TOP - 0.3, L(rgb(110, 108, 104), 0.6, 0.6));
  k.quad('metal', E.at(4.2, 14.7, -REC), E.at(9.5, 14.7, -REC), E.at(9.5, TOP, -REC), E.at(4.2, TOP, -REC), L(rgb(40, 41, 44)));
  for (const [f, a, b] of [[F, -0.1, F.len + 0.1], [E, -0.1, 4.2], [E, 9.5, E.len + 0.1], [R, -0.1, R.len + 0.1], [W, -0.1, W.len + 0.1]] as const) f.box('metal', a, b, TOP - 0.1, TOP + 0.06, -0.5, 0.26, EDGE, true);
  k.detail(() => {
    for (const [f, a, b] of [[F, 0.4, F.len - 0.4], [E, 0.4, 4], [E, 9.8, E.len - 0.4], [R, 0.4, R.len - 0.4], [W, 0.4, W.len - 0.4]] as const) {
      f.wire('metal', [[a, TOP + 1, -0.5], [b, TOP + 1, -0.5]], 0.045, EDGE);
      for (let u = a; u <= b; u += 1.5) f.box('metal', u - 0.02, u + 0.02, TOP, TOP + 1, -0.52, -0.48, EDGE);
    }
    for (const [u, d] of [[12, -13], [13.4, -12.6], [6, -3], [8.6, -2.4]] as const) { const c = at(u, d); k.shrub(c[0], TOP - 0.2, c[1], 0.7, Math.round(u * 11)); }
  });
  roofKit(k, F, 9.5, 15, -14, -9, TOP - 0.3, 47, 4), bench(k, F, 9.5, 12, -2.2, TOP - 0.3, rgb(128, 92, 62)), bench(k, F, 13, 15.5, -2.2, TOP - 0.3, rgb(128, 92, 62));
  plant(k, [at(1, -5), at(8, -5), at(8, -12), at(1, -12)], TOP - 0.3, 41, rgb(120, 122, 122));
}
