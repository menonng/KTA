// 환구단's main gate (found again in Ui-dong in 2007, put up by the square in 2009) and the small square before it as it was laid out anew in 2025: three bays under
// one tiled roof with two slopes, red posts, leaves of planks, end walls of plastered stone; beds with young trees, three millstone-like drums with
// what the square is called, boards, the court behind it with its iron fence and the stairs up to 황궁우. Measures: docs/districts/sogong.md.
import { Face, rgb, rng, shade, type Kit, type V2, type V3 } from '../../kit';
import { bench, tree } from '../itaewon/extras';
import { landFrom } from './land';
import { GATE_ON } from './pavements';
import { GRANITE, IRON, L, PALE, RED, TONGUE, WING, block, drape, lathe, limb, pic, post, saddle, stick, wing } from './timber';

const T = landFrom(GATE_ON);
/** The gate's middle; `u` along it to the south, `n` out to the square. */
const C: V2 = [4724.3, -861.3], U: V2 = [-0.379, 0.925], N: V2 = [-0.925, -0.379];
const Q = (u: number, v: number): V2 => [C[0] + U[0] * u + N[0] * v, C[1] + U[1] * u + N[1] * v];
const at = (u: number, v: number, y: number): V3 => { const p = Q(u, v); return [p[0], y, p[1]]; };
/** A wall facing the square at v (or, back, the court), from u0 to u1 as one reads it. */
const face = (k: Kit, v: number, back = false) => (back ? new Face(k, Q(HL, v), Q(-HL, v)) : new Face(k, Q(-HL, v), Q(HL, v)));

const HL = 5.4, HD = 2.15, ST = L(GRANITE, 1.5, 0.5, 2), SM = L(shade(GRANITE, 1.1)), FLAG = L(shade(PALE, 0.92), 0.8, 0.8), LAWN = L(rgb(78, 96, 48)), EDGE = rgb(150, 80, 54);

export function mainGate(k: Kit) {
  const back = Math.max(T(...Q(-HL, -3)), T(...Q(HL, -3)), T(...C)), Y = Math.max(0.98, back + 0.1), low = Math.min(...[-7, 0, 7].map((u) => T(...Q(u, 4.6)))) - 0.6;
  // ---- platform and steps
  k.block('stone', [Q(-HL - 0.9, HD + 1.15), Q(HL + 0.9, HD + 1.15), Q(HL + 0.9, -HD - 0.9), Q(-HL - 0.9, -HD - 0.9)], low, Y, ST, false, FLAG);
  const f0 = new Face(k, Q(-HL - 0.3, HD + 1.15), Q(HL + 0.3, HD + 1.15)), g = T(...Q(0, HD + 2.6)), n = Math.max(2, Math.round((Y - g) / 0.17));
  for (let i = 0; i < n - 1; i++) f0.box('stone', 0, f0.len, low, Y - ((i + 1) * (Y - g)) / n, 0, 0.42 * (i + 1), L(shade(GRANITE, 1.02 + (i % 2) * 0.05), 2.1, 0));
  // ---- posts: two rows of four, those in the middle carry the leaves
  const X = [-HL, -1.85, 1.85, HL], top = Y + 3.15, hi = top + 0.95;
  for (const u of X) for (const v of [HD, 0, -HD]) { const p = Q(u, v); lathe(k, 'stone', p[0], Y - 0.02, p[1], [[0.34, 0], [0.33, 0.1], [0.24, 0.2], [0.001, 0.2]], SM, 12), k.tube('conc', p[0], p[1], v ? 0.17 : 0.15, Y + 0.15, v ? top : top + 0.7, L(shade(RED, 1.15)), 12); }
  const fr = face(k, HD), bk = face(k, -HD, true), L0 = HL * 2;
  for (const f of [fr, bk]) {
    const q = (id: string, a: number, b: number, y0: number, y1: number, d: number) => { pic(k, id, f.at(a, y0, d), f.at(b, y0, d), f.at(b, y1, d), f.at(a, y1, d)), pic(k, id, f.at(b, y0, d - 0.22), f.at(a, y0, d - 0.22), f.at(a, y1, d - 0.22), f.at(b, y1, d - 0.22), 0.85), k.quad('conc', f.at(a, y0, d - 0.22), f.at(b, y0, d - 0.22), f.at(b, y0, d), f.at(a, y0, d), L(rgb(40, 74, 56))); };
    for (let i = 0; i < 3; i++) { const a = [0, 3.55, 7.25][i], b = [3.55, 7.25, L0][i]; q('so_beam', a, b, top - 0.34, top, 0.11), q('so_lintel', a, b, top + 0.12, top + 0.3, 0.09), q('so_frieze', a, b, top + 0.3, hi - 0.2, 0.02), q('so_beam', a, b, hi - 0.24, hi + 0.08, 0.14); }
    f.box('conc', -0.5, L0 + 0.5, top, top + 0.12, -0.16, 0.18, L(rgb(36, 92, 68)), true);
    k.detail(() => {
      for (const u of [0, 3.55, 7.25, L0]) { const p = f.xz(u); wing(k, 'so_bracket', [p[0], top - 0.34, p[1]], f.n as V2, 0.14, WING, 0.95, EDGE), wing(k, 'so_bracket', [p[0], top + 0.12, p[1]], f.n as V2, 0.12, WING, 0.8, EDGE), wing(k, 'so_bracket', [p[0], top + 0.5, p[1]], f.n as V2, 0.1, TONGUE, 0.9, EDGE); for (const s of [-1, 1]) wing(k, 'so_bracket', [p[0], top - 0.62, p[1]], [f.t[0] * s, f.t[1] * s], 0.1, TONGUE, 1.0, EDGE); }
      for (const u of [1.2, 2.4, 4.8, 6.05, 8.4, 9.6]) { const p = f.xz(u); wing(k, 'so_bracket', [p[0], top + 0.14, p[1]], f.n as V2, 0.08, TONGUE, 0.72, EDGE); }
    });
  }
  // ---- leaves of planks in the middle line, all open towards the court; boards with upright bars over them
  const plank = L(shade(RED, 1.02), 0.28, 0), mid = face(k, 0), dk = L(shade(RED, 0.72));
  for (let i = 0; i < 3; i++) {
    const a = [0.15, 3.7, 7.4][i], b = [3.4, 7.1, L0 - 0.15][i];
    for (const f of [[a, b, mid], [L0 - b, L0 - a, face(k, 0, true)]] as [number, number, Face][]) {
      const [p, q, m] = f; m.box('conc', p, q, Y + 2.62, Y + 2.82, -0.02, 0.09, L(RED)), m.box('conc', p, q, top + 0.35, top + 0.6, -0.02, 0.09, L(RED)), m.box('conc', p, q, Y, Y + 0.2, -0.02, 0.1, L(RED));
      k.detail(() => { const c = Math.round((q - p) / 0.14); for (let j = 1; j < c; j++) m.box('conc', p + ((q - p) * j) / c - 0.022, p + ((q - p) * j) / c + 0.022, Y + 2.8, top + 0.36, -0.01, 0.035, L(RED)); });
      for (const e of [p, q - 0.5]) m.box('conc', e, e + 0.5, Y + 0.18, Y + 2.64, -0.02, 0.06, plank);
    }
    for (const [u, s] of [[a + 0.5, 1], [b - 0.5, -1]]) {
      const h = Q(-HL + u, 0), e: V2 = [h[0] - N[0] * 1.12 - U[0] * 0.12 * s, h[1] - N[1] * 1.12 - U[1] * 0.12 * s];
      for (const d of [new Face(k, h, e), new Face(k, e, h)]) { d.rect('conc', 0, d.len, Y + 0.16, Y + 2.58, 0.035, plank); k.detail(() => { for (const y of [0.3, 1.3, 2.3]) d.box('conc', 0.02, d.len - 0.02, Y + y, Y + y + 0.13, 0.035, 0.075, dk); for (const [y, z] of [[0.43, 1.3], [1.43, 2.3]]) d.wire('conc', [[0.06, Y + y, 0.055], [d.len - 0.06, Y + z, 0.055]], 0.08, dk); d.box('metal', d.len - 0.2, d.len - 0.12, Y + 1.5, Y + 1.66, 0.075, 0.12, L(IRON)); }); }
    }
  }
  // ---- the ends: plaster with rows of stones between posts, painted boards in the gable
  for (const s of [-1, 1]) for (const [v0, v1] of [[HD, 0], [0, -HD]]) {
    const o = s > 0 ? new Face(k, Q(HL, v0), Q(HL, v1)) : new Face(k, Q(-HL, v1), Q(-HL, v0)), i = s > 0 ? new Face(k, Q(HL, v1), Q(HL, v0)) : new Face(k, Q(-HL, v0), Q(-HL, v1));
    o.rect('stone', 0.16, HD - 0.16, Y, Y + 0.6, 0.06, L(rgb(164, 160, 150), 0.72, 0.3, 2)), o.rect('stone', 0.16, HD - 0.16, Y + 0.6, Y + 2.72, 0.05, L(rgb(178, 168, 142), 0.34, 0.24)), o.box('conc', 0, HD, Y + 2.72, Y + 2.92, -0.1, 0.1, L(RED), true), o.rect('conc', 0, HD, Y + 2.92, hi + 0.2, 0, L(rgb(168, 126, 58)));
    i.rect('conc', 0, HD, Y, Y + 2.72, 0, L(shade(RED, 1.02), 0.3, 0)), i.rect('conc', 0, HD, Y + 2.72, hi + 0.2, 0, L(rgb(168, 126, 58)));
    k.detail(() => { const r = rng(91 + s + v0), rows = 7, c = 5; for (let j = 0; j < rows; j++) for (let m = 0; m < c; m++) { const w = (HD - 0.5) / c, u = 0.25 + m * w, y = Y + 0.66 + j * 0.29; o.plate('conc', [[u + 0.03, y + 0.02 + 0.03 * r()], [u + w - 0.05, y + 0.02 * r()], [u + w - 0.03, y + 0.21 + 0.03 * r()], [u + 0.04 + 0.03 * r(), y + 0.22]], 0.05, 0.075, L(shade(rgb(172, 160, 132), 0.8 + 0.3 * r()))); } });
  }
  for (const s of [-1, 1]) { // the gable under the eaves: three cross beams, boards between, their painted ends
    const e = s * HL, P = (v: number, y: number) => at(e, v, y), t = (v: number) => hi + 0.1 + (1 - Math.abs(v) / HD) * 1.15;
    for (const [v0, v1] of [[-HD, 0], [0, HD]]) for (const fl of [0, 1]) { const q: [V3, V3, V3] = [P(v0, hi + 0.1), P(v1, hi + 0.1), v0 ? P(0, t(0)) : P(0, t(0))]; if ((s > 0) !== !!fl) q.reverse(); k.tri('conc', ...q, L(rgb(150, 112, 54), 0.25, 0)); }
    k.detail(() => { for (const v of [-HD, 0, HD]) stick(k, 'so_rafter', at(e, v, v ? hi + 0.02 : hi + 1.16), at(e + s * 1.0, v, v ? hi + 0.02 : hi + 1.16), 0.2, 0.22, 'so_fend'), wing(k, 'so_bracket', [at(e, v, 0)[0], v ? hi - 0.5 : hi + 0.62, at(e, v, 0)[2]], [U[0] * s, U[1] * s], 0.12, TONGUE, 1.25, EDGE); });
  }
  // beams across, the roof
  for (const u of X.slice(1, 3)) for (const v of [1, -1]) { const a = at(u, 0, top + 0.5), b = at(u, v * HD, top + 0.5); stick(k, 'so_beam', a, b, 0.22, 0.3); }
  k.cap('conc', [Q(-HL, HD), Q(HL, HD), Q(HL, -HD), Q(-HL, -HD)], hi + 0.02, L(rgb(70, 64, 48), 0.3, 0), true);
  const R = Q(0, 0); saddle(k, R[0], R[1], U, HL + 1.25, HD + 1.55, hi - 0.1, 2.05, { sag: 0.34, raft: 0.3, lime: true, heads: 0.72, rw: 0.36, rh: 0.5, n: 12, wall: 0.42, rows: 3, thick: 0.18 });
  for (const s of [-1, 1]) for (const v of [-1, 1]) { const P = (t: number): V3 => { const q = at(s * (HL + 1.12), v * (HD + 1.55) * (1 - t), 0); return [q[0], hi - 0.1 + 2.05 * (0.7 * t + 0.3 * t * t) + 0.36, q[2]]; }; for (let j = 0; j < 4; j++) k.bar('conc', P(0.06 + j * 0.235), P(0.06 + (j + 1) * 0.235), 0.26, 0.24, L(rgb(178, 176, 168))); k.detail(() => { const d: V2 = [N[0] * v, N[1] * v], p = P(0.05); for (let j = 0; j < 3; j++) { const q = P(0.1 + j * 0.06); limb(k, 'conc', [[q[0], q[1] + 0.1, q[2]], [q[0], q[1] + 0.36, q[2]], [q[0] + d[0] * 0.07, q[1] + 0.46, q[2] + d[1] * 0.07]], [0.09, 0.06, 0.05], L(rgb(66, 66, 66)), 6); } void p; }); }
  sideWalls(k, Y), square(k), courtyard(k);
  // floodlights: on the posts, the end walls, from the ground
  k.detail(() => { for (const f of [fr, bk]) for (const u of [0, 3.55, 7.25, L0]) f.wash(u - 0.3, u + 0.3, Y + 0.2, top, 0.19, rgb(52, 36, 22)); for (const s of [-1, 1]) { const o = s > 0 ? new Face(k, Q(HL, HD), Q(HL, -HD)) : new Face(k, Q(-HL, -HD), Q(-HL, HD)); o.wash(0.2, o.len - 0.2, Y + 0.1, Y + 2.8, 0.08, rgb(150, 122, 78)); } });
}

/** Walls of stone with pale joints and a roof of tiles from the gate's ends. */
function sideWalls(k: Kit, Y: number) {
  const run = (a: V2, b: V2, h: number) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), d: V2 = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n: V2 = [-d[1], d[0]], y0 = Math.max(T(...a), T(...b)), lo = Math.min(T(...a), T(...b)) - 0.4, o = (p: V2, s: number): V2 => [p[0] + n[0] * 0.24 * s, p[1] + n[1] * 0.24 * s];
    for (const f of [new Face(k, o(a, 1), o(b, 1)), new Face(k, o(b, -1), o(a, -1)), new Face(k, o(b, 1), o(b, -1)), new Face(k, o(a, -1), o(a, 1))]) { f.box('stone', 0, f.len, lo, y0 + 0.5, 0, 0.05, L(rgb(168, 164, 154), 0.8, 0.5)), f.rect('stone', 0, f.len, y0 + 0.5, y0 + h, 0, L(rgb(150, 142, 122), 0.3, 0.2, 2)); if (f.len > 1) f.wash(0.1, f.len - 0.1, y0 + 0.5, y0 + h, 0.02, rgb(70, 56, 36)); }
    saddle(k, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, d, l / 2 + 0.08, 0.58, y0 + h - 0.02, 0.36, { raft: 0, thick: 0.08, rows: 1, n: Math.max(2, Math.round(l / 2)), heads: 0.4, rw: 0.2, rh: 0.16 });
  };
  void Y;
  run(Q(HL + 0.25, 0.2), Q(HL + 4.4, 0.2), 2.15), run(Q(-HL - 4.6, 0.2), Q(-HL - 0.25, 0.2), 2.15), run(Q(HL + 4.4, 0.1), Q(HL + 4.4, -7.6), 2.0);
}

/** The square before it: pale slabs, beds of grass with young trees and shrubs held by low walls, the drums with its name, boards. */
function square(k: Kit) {
  drape(k, 'stone', [Q(-9.6, 12.2), Q(9.9, 12.2), Q(9.9, HD + 2.3), Q(-9.6, HD + 2.3)], T, 0.04, FLAG, 5);
  const bed = (u0: number, u1: number, v0: number, v1: number, seed: number, trees: V2[], h = 0.34) => {
    const r = [Q(u0, v0), Q(u1, v0), Q(u1, v1), Q(u0, v1)], y = Math.max(...r.map((p) => T(...p))) + h, lo = Math.min(...r.map((p) => T(...p))) - 0.3, i = [Q(u0 + 0.16, v0 + 0.16), Q(u1 - 0.16, v0 + 0.16), Q(u1 - 0.16, v1 - 0.16), Q(u0 + 0.16, v1 - 0.16)];
    k.ring('stone', r, lo, y, L(rgb(176, 172, 162), 1.4, 0)), k.cap('stone', r, y, L(rgb(180, 176, 166), 1.4, 0), false, [i]), k.cap('conc', i, y - 0.03, LAWN);
    for (const [j, p] of trees.entries()) { const q = Q(...p); tree(k, q[0], y, q[1], 3.7 + ((seed + j) % 3) * 0.4, seed + j * 7, 0.95); k.detail(() => { for (let s = 0; s < 3; s++) { const a = s * 2.1 + seed; k.bar('conc', [q[0] + Math.cos(a) * 0.55, y - 0.02, q[1] + Math.sin(a) * 0.55], [q[0], y + 1.5, q[1]], 0.05, 0.05, L(rgb(118, 84, 56))); } const e = [q[0] + 0.7, q[1] - 0.5]; k.box('lamp', e[0], y, e[1], 0.07, 0.08, 0.07, 0.5, { col: rgb(255, 220, 160) }); }); }
    k.detail(() => { const R = rng(seed), m = Math.round((u1 - u0) * (v1 - v0) * 0.55); for (let j = 0; j < m; j++) { const q = Q(u0 + 0.5 + R() * (u1 - u0 - 1), v0 + 0.4 + R() * (v1 - v0 - 0.8)); k.shrub(q[0], y - 0.06, q[1], 0.26 + 0.26 * R(), seed * 31 + j); } });
    return y;
  };
  bed(3.4, 9.2, 6.6, 9.4, 5, [[5.2, 8]]), bed(-9.2, -5.4, 8.4, 11.4, 11, [[-7.4, 10]]), bed(6.7, 9.6, HD + 0.4, 5.6, 17, [[8.2, 4.1]], 0.5);
  // the bed on the left with the three drums of stone
  const y = bed(-9.6, -6.6, HD + 0.2, 7.3, 23, [[-8.9, 3.1]], 0.55);
  for (const [i, v] of [6.5, 5.2, 4.0].entries()) {
    const r = [0.66, 0.6, 0.54][i], c = Q(-6.95, v), out: V2 = [N[0] * 0.55 + U[0] * 0.84, N[1] * 0.55 + U[1] * 0.84], s: V2 = [out[1], -out[0]], l = L(rgb(150, 147, 138)), cy = y + r - 0.06, M = 26, id = i ? 'so_words' : 'so_plaza', b = k.page.at(id);
    const p = (t: number, d: number, q = r): V3 => [c[0] + s[0] * Math.cos(t) * q + out[0] * d, cy + Math.sin(t) * q, c[1] + s[1] * Math.cos(t) * q + out[1] * d], uv = (t: number): V2 => [b.u0 + (b.u1 - b.u0) * (0.5 + 0.49 * Math.cos(t)), b.v0 + (b.v1 - b.v0) * (0.5 + 0.49 * Math.sin(t))];
    for (let j = 0; j < M; j++) { const a = (j / M) * 6.28319, e = ((j + 1) / M) * 6.28319; k.tri('sign', [c[0] + out[0] * 0.17, cy, c[1] + out[1] * 0.17], p(a, 0.17, r * 0.94), p(e, 0.17, r * 0.94), { col: [1, 1, 1], aux: [0.4, 0, 0] }, [[(b.u0 + b.u1) / 2, (b.v0 + b.v1) / 2], uv(a), uv(e)]), k.quad('conc', p(e, 0.17, r * 0.94), p(a, 0.17, r * 0.94), p(a, 0.15), p(e, 0.15), l), k.quad('conc', p(a, 0.15), p(a, -0.15), p(e, -0.15), p(e, 0.15), l), k.tri('conc', [c[0] - out[0] * 0.15, cy, c[1] - out[1] * 0.15], p(e, -0.15), p(a, -0.15), l); }
    k.detail(() => { for (let j = 0; j < 30; j++) { const a = (j / 30) * 6.28319; for (const d of [-0.1, 0.1]) lathe(k, 'conc', p(a, d)[0], p(a, d)[1] - 0.04, p(a, d)[2], [[0.001, 0], [0.04, 0.02], [0.04, 0.06], [0.001, 0.08]], l, 5); } });
  }
  k.detail(() => {
    const board = (q: V2, yaw: number, w: number, h: number, id: string, lift: number) => { const a: V2 = [q[0] - Math.cos(yaw) * w / 2, q[1] + Math.sin(yaw) * w / 2], b: V2 = [q[0] + Math.cos(yaw) * w / 2, q[1] - Math.sin(yaw) * w / 2], y0 = T(...q); for (const f of [new Face(k, a, b), new Face(k, b, a)]) f.box('metal', 0, w, y0 + lift, y0 + lift + h, -0.05, 0.05, L(rgb(44, 46, 49)), true), pic(k, id, f.at(0.03, y0 + lift + 0.05, 0.056), f.at(w - 0.03, y0 + lift + 0.05, 0.056), f.at(w - 0.03, y0 + lift + h - 0.03, 0.056), f.at(0.03, y0 + lift + h - 0.03, 0.056), 1, undefined, 0.5); if (lift) for (const s of [0.05, w - 0.05]) { const f = new Face(k, a, b); f.wire('metal', [[s, y0, 0], [s, y0 + lift + h + 0.12, 0]], 0.04, L(rgb(186, 188, 186))); } };
    const yaw = Math.atan2(-U[1], U[0]); board(Q(5.9, 5.7), yaw, 0.62, 1.95, 'so_board', 0), board(Q(-5.9, 4.7), yaw, 0.95, 0.62, 'so_guide', 0.4);
    const f = new Face(k, Q(-2.6, 11.4), Q(2.6, 11.4)); for (const u of [-2.6, 2.3]) bench(k, f, u, u + 2.1, 0, T(...Q(0, 11.4)) + 0.04);
  });
}

/** Behind it: cobbles, an iron fence with a meander, stairs up the slope to the garden of the hall. */
function courtyard(k: Kit) {
  drape(k, 'stone', [Q(-HL - 4.4, -HD - 0.9), Q(HL + 4.2, -HD - 0.9), Q(HL + 4.2, -7.5), [4737.0, -865.4], [4734.6, -872.6]], T, 0.05, L(rgb(132, 124, 110), 0.3, 0.2, 2), 5);
  const fence = (a: V2, b: V2) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 1.5)), c = L(rgb(54, 56, 60));
    for (let i = 0; i < n; i++) {
      const p = (t: number): V2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], q = p(i / n), r = p((i + 1) / n), y = Math.max(T(...q), T(...r)), f = new Face(k, q, r), w = f.len;
      new Face(k, q, r).box('stone', 0, w, Math.min(T(...q), T(...r)) - 0.3, y + 0.24, -0.16, 0.16, SM, true);
      k.detail(() => { const B = (u0: number, v0: number, u1: number, v1: number, t = 0.03) => f.wire('metal', [[u0, y + 0.24 + v0, 0], [u1, y + 0.24 + v1, 0]], t, c); B(0, 0, 0, 1.0, 0.07), B(0, 0.95, w, 0.95, 0.05), B(0, 0.1, w, 0.1, 0.05); for (const s of [0.34, 0.66]) { const u = w * s; B(u - 0.18, 0.1, u - 0.18, 0.95), B(u + 0.18, 0.1, u + 0.18, 0.95), B(u - 0.18, 0.66, u + 0.06, 0.66), B(u + 0.06, 0.66, u + 0.06, 0.38), B(u - 0.06, 0.38, u + 0.18, 0.38), B(u - 0.06, 0.38, u - 0.06, 0.8), B(u - 0.06, 0.8, u + 0.18, 0.8); } });
    }
  };
  fence([4732, -849.3], [4735.2, -859.2]), fence([4736.6, -863.2], [4738.3, -868.6]);
  const flight = (a: V2, b: V2, w: number) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), d: V2 = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], s: V2 = [-d[1], d[0]], y0 = T(...a), y1 = T(...b) + 0.05, n = Math.max(2, Math.round(l / 0.34)), P = (t: number, o: number): V2 => [a[0] + d[0] * l * t + s[0] * o, a[1] + d[1] * l * t + s[1] * o];
    let y = y0;
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, h = Math.max(y0 + ((y1 - y0) * (i + 1)) / n, T(...P(t, -w / 2)), T(...P(t, w / 2)), T(...P((i + 1) / n, 0))) + 0.03; y = Math.max(y, h); const q = P(t, 0); k.box('stone', q[0], y - 0.6, q[1], l / n / 2 + 0.01, 0.6, w / 2, Math.atan2(-d[1], d[0]), L(shade(GRANITE, 0.96 + (i % 2) * 0.05), 1.4, 0)); }
    k.detail(() => { for (const o of [-w / 2 + 0.08, w / 2 - 0.08]) { const m = Math.max(1, Math.round(l / 1.6)); for (let i = 0; i <= m; i++) { const p = P(i / m, o), g = T(...p); k.tube('metal', p[0], p[1], 0.022, g, g + 0.98, L(IRON), 6); if (i < m) { const q = P((i + 1) / m, o); for (const h of [0.96, 0.62]) k.bar('metal', [p[0], g + h, p[1]], [q[0], T(...q) + h, q[1]], 0.04, 0.04, L(IRON)); } } } });
  };
  flight([4735.9, -857.3], [4745.2, -854.2], 2.6), flight([4745.6, -855.4], [4748.7, -864.1], 2.0), flight([4745.2, -852.9], [4741.4, -841.2], 2.0);
  // shrubs on the slope, two lamps
  k.detail(() => { const R = rng(63); for (let i = 0; i < 26; i++) { const x = 4738 + R() * 7.5, z = i % 2 ? -852.5 + R() * 9 : -872 + R() * 11; k.shrub(x, T(x, z) - 0.1, z, 0.45 + 0.35 * R(), 820 + i); } });
  for (const [x, z, h, s] of [[4739.6, -868.4, 8.5, 41], [4737.6, -846, 9, 43]]) tree(k, x, T(x, z), z, h, s, 2.9);
  void block, post, lathe;
}
