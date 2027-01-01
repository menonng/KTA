// 상암: the egg on the square. A shell of silver plates lies with its blunt end cut off and glazed (shops in two storeys) and
// its nose held up off the ground, so that one walks under it. Round it paving, a bed of shrubs, round seats.
import { I, room } from '../../indoors';
import { type Kit, rgb, rng, type V2, type V3 } from '../../kit';
import { bed, bollard, face, fitOut, FOOT, L, DARK, notice } from './parts';
import { landFrom } from './land';
import { ON } from './pavements';

/** The cut: its two ends from OpenStreetMap's outline, turned 8 degrees after the photograph of the square; the nose lies north-east of it. */
const A: V2 = [-3007.8, -2474.05], B: V2 = [-3030.8, -2517.27];
export function shell(k: Kit) {
  const M = face(k, B, A), W = M.len / 2, LEN = 41, land = landFrom(ON.shell);
  // along the axis s (0 at the cut, 1 at the nose), round it a: half width, height of the middle, half height
  const prof = (s: number) => { const t = (s - 0.27) / 0.73; return s < 0.27 ? 1 - 0.11 * ((0.27 - s) / 0.27) ** 2 : Math.sqrt(Math.max(0, 1 - Math.abs(t) ** 2.7)); };
  const at = (s: number, a: number): V3 => { const p = prof(s), y = 3.7 + 5.2 * s, r = 12.3 * p, w = (W + 1.6) * p, q = M.xz(W + Math.cos(a) * w, -s * LEN + 0.3); return [q[0], y + Math.sin(a) * r, q[1]]; };
  const NS = 22, NA = 44, rim = (s: number) => 10.4 * Math.max(0, (s - 0.36) / 0.64) ** 0.72; // (the shell ends over the walk along this line)
  const skin = L(rgb(164, 168, 171), 0, 0), seam = L(rgb(66, 69, 72));
  const nrm = (s: number, a: number): V3 => { const e = 0.01, p = at(Math.min(0.999, s + e), a), q = at(Math.max(0, s - e), a), u = at(s, a + e), v = at(s, a - e), x = [p[0] - q[0], p[1] - q[1], p[2] - q[2]], y = [u[0] - v[0], u[1] - v[1], u[2] - v[2]], n = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]], l = Math.hypot(n[0], n[1], n[2]) || 1, c = at(s, 0), d = at(s, Math.PI), o = at(s, a), g = (o[0] - (c[0] + d[0]) / 2) * n[0] + (o[1] - (c[1] + d[1]) / 2) * n[1] + (o[2] - (c[2] + d[2]) / 2) * n[2] < 0 ? -1 : 1; return [(n[0] / l) * g, (n[1] / l) * g, (n[2] / l) * g]; };
  // the angle at which the shell meets the ground or the rim
  const foot = (s: number) => { const y = 3.7 + 5.2 * s, r = 12.3 * prof(s), g = Math.max(-0.6, rim(s)); return r < 0.05 ? -Math.PI / 2 : Math.asin(Math.max(-1, Math.min(1, (g - y) / r))); };
  const S = Array.from({ length: NS + 1 }, (_, i) => (i === NS ? 0.9995 : 1 - (1 - i / NS) ** 1.35));
  const ang = (s: number, j: number) => { const f = foot(s); return f + ((Math.PI - 2 * f) * j) / NA; };
  for (let i = 0; i < NS; i++)
    for (let j = 0; j < NA; j++) {
      const q = [[S[i], ang(S[i], j)], [S[i + 1], ang(S[i + 1], j)], [S[i + 1], ang(S[i + 1], j + 1)], [S[i], ang(S[i], j + 1)]] as V2[], P = q.map((v) => at(...v)), N = q.map((v) => nrm(Math.min(v[0], 0.985), v[1]));
      // (whichever way round shows its front outside)
      const e = [P[1][0] - P[0][0], P[1][1] - P[0][1], P[1][2] - P[0][2]], f = [P[2][0] - P[0][0], P[2][1] - P[0][1], P[2][2] - P[0][2]], d = (e[1] * f[2] - e[2] * f[1]) * N[0][0] + (e[2] * f[0] - e[0] * f[2]) * N[0][1] + (e[0] * f[1] - e[1] * f[0]) * N[0][2];
      const IN = P.map((v, n) => v.map((c, m) => c - N[n][m] * 0.35) as V3);
      const o = d > 0 ? [0, 1, 2, 3] : [3, 2, 1, 0];
      for (const [a, b, c] of [[0, 1, 2], [0, 2, 3]]) k.tri('metal', P[o[a]], P[o[b]], P[o[c]], skin, undefined, [N[o[a]], N[o[b]], N[o[c]]]);
      // the same from within, dark, where one walks under it
      if (S[i] > 0.36) for (const [a, b, c] of [[0, 2, 1], [0, 3, 2]]) k.tri('metal', IN[o[a]], IN[o[b]], IN[o[c]], L(rgb(74, 77, 80), 1.6, 1.2));
    }
  // open joints between the plates: rings about the axis, and lines along it
  k.detail(() => {
    const out = (s: number, a: number): V3 => { const p = at(s, a), n = nrm(Math.min(s, 0.985), a); return [p[0] + n[0] * 0.015, p[1] + n[1] * 0.015, p[2] + n[2] * 0.015]; };
    const line = (p: V3, q: V3, n: V3) => { const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = Math.hypot(d[0], d[1], d[2]) || 1, w = 0.035, s: V3 = [((d[1] * n[2] - d[2] * n[1]) / l) * w, ((d[2] * n[0] - d[0] * n[2]) / l) * w, ((d[0] * n[1] - d[1] * n[0]) / l) * w]; k.quad('metal', [p[0] + s[0], p[1] + s[1], p[2] + s[2]], [p[0] - s[0], p[1] - s[1], p[2] - s[2]], [q[0] - s[0], q[1] - s[1], q[2] - s[2]], [q[0] + s[0], q[1] + s[1], q[2] + s[2]], seam), k.quad('metal', [q[0] + s[0], q[1] + s[1], q[2] + s[2]], [q[0] - s[0], q[1] - s[1], q[2] - s[2]], [p[0] - s[0], p[1] - s[1], p[2] - s[2]], [p[0] + s[0], p[1] + s[1], p[2] + s[2]], seam); };
    for (let i = 1; i < NS; i++) for (let j = 0; j < NA; j++) line(out(S[i], ang(S[i], j)), out(S[i], ang(S[i], j + 1)), nrm(Math.min(S[i], 0.985), ang(S[i], j)));
    for (let j = 0; j <= NA; j += 2) for (let i = 0; i < NS - 1; i++) line(out(S[i], ang(S[i], j)), out(S[i + 1], ang(S[i + 1], j)), nrm(Math.min(S[i], 0.985), ang(S[i], j)));
  });
  // the two round lights in its back
  for (const [s, a, r] of [[0.34, 1.25, 1.7], [0.58, 1.5, 1.2]] as const) { const p = at(s, a), n = nrm(s, a), h = Math.hypot(n[0], n[2]) || 1, u: V3 = [-n[2] / h, 0, n[0] / h], v: V3 = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]], q = (t: number, R: number, o: number): V3 => [0, 1, 2].map((i) => p[i] + n[i] * o + (Math.cos(t) * u[i] + Math.sin(t) * v[i]) * R) as V3; for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.2832, b = ((i + 1) / 18) * 6.2832; for (const [x, y] of [[a, b], [b, a]]) k.tri('glass', q(0, 0, 0.3), q(x, r, 0.3), q(y, r, 0.3), L(rgb(34, 46, 54), 0, 0, -1)), k.quad('metal', q(x, r, 0.3), q(y, r, 0.3), q(y, r + 0.25, -0.2), q(x, r + 0.25, -0.2), L(rgb(140, 143, 145))); } }
  // ---- the rim: a band of plates along the edge over the walk and round the cut
  const rimL = L(rgb(150, 153, 155));
  for (const e of [0, NA]) for (let i = 0; i < NS; i++) if (S[i + 1] > 0.4) { const p = at(S[i], ang(S[i], e)), q = at(S[i + 1], ang(S[i + 1], e)); Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) > 0.05 && k.bar('metal', p, q, 0.3, 0.3, rimL); }
  for (let j = 0; j < NA; j++) { const p = at(0, ang(0, j)), q = at(0, ang(0, j + 1)); k.bar('metal', p, q, 0.5, 0.9, rimL, [M.n[0], 0, M.n[1]]); }
  // ---- the cut: glass in panes, two storeys of shops behind it, the letters over the door
  { const edge = (u: number) => { const c = (u - W) / ((W + 1.6) * prof(0)); return Math.abs(c) >= 1 ? 0 : 3.7 + 12.3 * prof(0) * Math.sqrt(1 - c * c); }, D = -1.4;
    for (let i = 0; i < 20; i++) { const a = 1.5 + ((2 * W - 3) * i) / 20, b = 1.5 + ((2 * W - 3) * (i + 1)) / 20, ya = edge(a) - 0.3, yb = edge(b) - 0.3, y0 = 8.4; if (Math.min(ya, yb) < y0 + 0.2) continue; const q = (u: number, y: number): V2 => [u / 2.1, y / 2.1], g = L(rgb(62, 82, 90), -0.03, 0.03, 2); k.quad('glass', M.at(a, y0, D), M.at(b, y0, D), M.at(b, yb, D), M.at(a, ya, D), g, [q(a, y0), q(b, y0), q(b, yb), q(a, ya)]); }
    fitOut(k, M, 2, 2 * W - 2, 0.05, 4.1, D, ['beauty', 'cafe', 'bakery', 'market', 'cafe', 'beauty', 'books'], 4);
    fitOut(k, M, 3, 2 * W - 3, 4.6, 8.3, D, ['cafe', 'lobby', 'cafe', 'cafe', 'books'], 9);
    M.rect('stone', 0, 2 * W, -1.5, 0.05, D, L(FOOT, 1.2, 0)), M.box('metal', 1, 2 * W - 1, 4.1, 4.6, D - 0.2, D + 0.3, L(rgb(96, 100, 102), 2, 0)), M.box('metal', 2, 2 * W - 2, 8.28, 8.5, D - 0.2, D + 0.16, L(rgb(120, 124, 126), 2, 0));
    k.detail(() => {
      for (let u = 2; u <= 2 * W - 2; u += 1.9) M.box('metal', u - 0.045, u + 0.045, 0, Math.max(4, edge(u) - 0.3), D, D + 0.14, L(rgb(180, 184, 185)));
      for (let u = 6; u < 2 * W - 5; u += 7.6) M.box('metal', u, u + 2, 2.55, 2.63, D, D + 1, L(STEELY), true), M.box('metal', u + 0.95, u + 1, 0.9, 1.9, D + 0.14, D + 0.2, L(STEELY)), notice(k, M, u + 2.4, 1.4, 0.3, 0.42, D + 0.04);
      const n = ['sangam_beauty', 'sangam_cafe', 'sangam_garlic', 'sangam_wine', 'sangam_store'];
      n.forEach((t, i) => M.letters(t as never, 7 + i * 8.8, 4.2, 0.34, { col: rgb(206, 204, 196), d: D + 0.32, t: 0.06, night: 1.1 }));
      M.wash(2, 2 * W - 2, 4.05, 0.4, D + 0.05, rgb(70, 62, 48));
      // what stands before it: tables, parasols' feet, menu boards
      for (let i = 0; i < 6; i++) { const p = M.xz(8 + i * 6.4, 2.4), y = land(p[0], p[1]); k.tube('metal', p[0], p[1], 0.34, y + 0.7, y + 0.74, L(rgb(150, 124, 92)), 12), k.tube('metal', p[0], p[1], 0.03, y, y + 0.7, L(DARK), 6); for (const e of [0.7, -0.7]) k.box('metal', p[0] + M.t[0] * e, y + 0.42, p[1] + M.t[1] * e, 0.2, 0.04, 0.2, 0.9, L(rgb(70, 74, 78)), true), k.tube('metal', p[0] + M.t[0] * e, p[1] + M.t[1] * e, 0.025, y, y + 0.42, L(DARK), 5); }
    });
    void I, room; }
  // ---- at its foot: the bed of shrubs on the south side, round wooden seats and lamps under the nose
  k.detail(() => {
    const q = (u: number, d: number) => M.xz(u, d), r: V2[] = [q(2 * W + 1, -3), q(2 * W + 4.6, -5), q(2 * W + 3.6, -15), q(2 * W - 1, -22), q(2 * W - 4, -20), q(2 * W - 0.4, -12)];
    bed(k, r, land, 0.75, 0.55, 5);
    for (let i = 0; i < r.length - 2; i++) for (let j = 0; j < 5; j++) { const x = r[i][0] + ((r[i + 1][0] - r[i][0]) * j) / 5, z = r[i][1] + ((r[i + 1][1] - r[i][1]) * j) / 5; k.tube('conc', x, z, 0.06, land(x, z), land(x, z) + 0.45, L(rgb(120, 96, 70)), 6); }
    for (const [u, d] of [[W - 6, -29], [W + 5, -31], [W, -36]] as const) { const p = q(u, d), y = land(p[0], p[1]); k.tube('metal', p[0], p[1], 1.5, y + 0.3, y + 0.46, L(rgb(120, 82, 56), 0.12, 0), 20), k.tube('conc', p[0], p[1], 1.25, y, y + 0.3, L(rgb(92, 92, 90)), 16); }
    for (const [u, d] of [[W + 9, -33], [W - 10, -33]] as const) { const p = q(u, d), y = land(p[0], p[1]); k.tube('metal', p[0], p[1], 0.07, y, y + 4.6, L(rgb(120, 124, 126)), 8), k.tube('lamp', p[0], p[1], 0.26, y + 4.6, y + 4.7, { col: rgb(255, 240, 214) }, 10); }
    for (let i = 0; i < 7; i++) { const p = q(4 + i * 6.6, 4.6); bollard(k, p[0], land(p[0], p[1]), p[1], { h: 0.8 }); }
    const R = rng(3); void R;
  });
}
const STEELY = rgb(176, 180, 181);
