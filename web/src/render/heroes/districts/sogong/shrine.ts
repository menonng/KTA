// 황궁우 (1899): a hall of eight sides under three roofs on a terrace of granite with rails and guardian beasts, a fourth of a side street's
// length away from the gate of three arches. Measured in two photographs taken on its axis (docs/districts/sogong.md): the terrace 21.8 m
// from corner to corner and 1.34 m high, the floor 2.65 m, eaves at 4.9, 7.35 and 12.4 m, the tip of the finial 18.1 m.
import { Face, rgb, rng, shade, type Kit, type V2, type V3 } from '../../kit';
import { landFrom } from './land';
import { FRONT, MID, SHRINE_ON } from './pavements';
import { GRANITE, L, LIME, RED, TILE, TONGUE, WING, add, block, cornered, lathe, mid, pic, post, rail, stick, wing } from './timber';

const T = landFrom(SHRINE_ON);
/** A point `r` from the middle, `th` round from the front towards the east. */
const at = (r: number, th: number): V2 => { const a = Math.sin(th) * r, b = Math.cos(th) * r; return [MID[0] + a * FRONT[1] + b * FRONT[0], MID[1] - a * FRONT[0] + b * FRONT[1]]; };
const A = (i: number) => ((i - 0.5) / 8) * 6.28319, ring = (r: number): V2[] => Array.from({ length: 8 }, (_, i) => at(r, A(i)));
/** The wall of side i of a ring. */
const side = (k: Kit, r: number, i: number) => new Face(k, at(r, A(i)), at(r, A(i + 1)));
const dirOf = (th: number): V2 => { const p = at(1, th); return [p[0] - MID[0], p[1] - MID[1]]; };

const ST = L(GRANITE, 1.7, 0.52, 2), DIM = L(shade(GRANITE, 0.84), 1.7, 0.52, 2), SM = L(shade(GRANITE, 1.14)), STEP = L(shade(GRANITE, 0.96), 1.3, 0);
const R0 = 10.9, TOP = 1.34, R1 = 8.1, FLOOR = 2.65, RC = 7.7, RI = 6.35;

export function shrine(k: Kit) {
  const Y = T(...MID), y = (h: number) => Y + h;
  terrace(k, Y);
  // ---- the lowest storey: posts in threes at every corner, a walk between them and the doors
  const beam = y(4.62), foot = y(FLOOR);
  k.cap('stone', ring(R1), foot, L(shade(GRANITE, 0.9), 1, 0.6)), k.cap('conc', ring(RC), y(4.6), L(rgb(64, 58, 44)), true);
  for (let i = 0; i < 8; i++) {
    const f = side(k, RC, i), w = f.len, g = side(k, RI, i), n = f.n as V2, c: V2 = dirOf(A(i));
    const column = (p: V2, r = 0.15) => { block(k, 'stone', p[0], foot - 0.02, p[1], 0.24, 0.19, 0.5, Math.atan2(-f.t[1], f.t[0]), SM), k.tube('conc', p[0], p[1], r, foot + 0.48, beam, L(RED), 10); };
    column(f.a, 0.17), column(f.xz(0.85)), column(f.xz(w - 0.85));
    // beams from post to post, the one under it with its scrolls
    const B = (u0: number, u1: number, y0: number, y1: number, d: number, id: string) => { const a = f.at(u0, (y0 + y1) / 2, 0), b = f.at(u1, (y0 + y1) / 2, 0); pic(k, id, f.at(u0, y0, d), f.at(u1, y0, d), f.at(u1, y1, d), f.at(u0, y1, d)), pic(k, id, f.at(u1, y0, -d), f.at(u0, y0, -d), f.at(u0, y1, -d), f.at(u1, y1, -d), 0.9), void a, void b; k.quad('conc', f.at(u0, y0, -d), f.at(u1, y0, -d), f.at(u1, y0, d), f.at(u0, y0, d), L(RED)); };
    B(0, w, y(4.28), y(4.62), 0.11, 'so_beam'), B(0, w, y(4.13), y(4.28), 0.08, 'so_lintel'), B(0, w, y(4.62), y(4.82), 0.13, 'so_lintel');
    f.rect('conc', 0, w, y(4.8), y(5.3), 0.02, L(rgb(40, 74, 54)));
    k.detail(() => {
      for (const [a, b] of [[0.17, 0.7], [1, w - 1], [w - 0.7, w - 0.17]]) {
        for (const s of [1, -1]) { const q = (u: number, v: number) => f.at(u, v, 0.05 * s), h = 0.17, lo = foot + 0.5, [p, r] = s > 0 ? [a, b] : [b, a], wd = Math.sign(r - p) * 0.12; pic(k, 'so_fringe', q(p, y(4.13) - h), q(r, y(4.13) - h), q(r, y(4.13)), q(p, y(4.13)), 1, [0, Math.min(1, (b - a) / 3.9), 0, 1]), pic(k, 'so_fringeV', q(p, lo), q(p + wd, lo), q(p + wd, y(4.1)), q(p, y(4.1))), pic(k, 'so_fringeV', q(r - wd, lo), q(r, lo), q(r, y(4.1)), q(r - wd, y(4.1)), 1, [1, 0, 0, 1]); }
      }
      // brackets: a pair of wings at each post, small ones over the beam between them
      for (const [p, d, s] of [[f.a, c, 1.15], [f.xz(0.85), n, 0.82], [f.xz(w - 0.85), n, 0.82]] as [V2, V2, number][]) wing(k, 'so_bracket', [p[0], y(4.2), p[1]], d, 0.12, WING, s, rgb(150, 80, 54)), wing(k, 'so_bracket', [p[0], y(4.54), p[1]], d, 0.1, TONGUE, s * 1.15, rgb(150, 80, 54));
      for (let j = 1; j <= 4; j++) { const p = f.xz(0.85 + ((w - 1.7) * j) / 5); wing(k, 'so_bracket', [p[0], y(4.5), p[1]], n, 0.09, TONGUE, 0.66, rgb(150, 80, 54)); }
      // the walk's ceiling beams
      for (const u of [0.85, w / 2, w - 0.85]) stick(k, 'so_rafter', [...g.at((g.len * u) / w, y(4.42), 0)] as V3, f.at(u, y(4.42), 0), 0.14, 0.18);
    });
    // the wall within: a sill with green lozenges, doors of four leaves and a narrow leaf on both sides
    const q = g.len, in0 = 0.62, dr = (a: number, b: number, lo: number, hi: number, part?: [number, number, number, number]) => pic(k, 'so_door', g.at(a, lo, 0), g.at(b, lo, 0), g.at(b, hi, 0), g.at(a, hi, 0), 0.9, part, 0.14);
    g.rect('conc', 0, q, foot, y(4.5), -0.04, L(RED)), dr(in0 + 0.14, q - in0 - 0.14, foot + 0.34, y(4.26)), dr(0.14, in0, foot + 0.34, y(4.26), [0, 0.25, 0, 1]), dr(q - in0, q - 0.14, foot + 0.34, y(4.26), [0.75, 1, 0, 1]);
    pic(k, 'so_sill', g.at(0.1, foot + 0.06, 0.02), g.at(q - 0.1, foot + 0.06, 0.02), g.at(q - 0.1, foot + 0.32, 0.02), g.at(0.1, foot + 0.32, 0.02)), pic(k, 'so_lintel', g.at(0, y(4.28), 0.03), g.at(q, y(4.28), 0.03), g.at(q, y(4.5), 0.03), g.at(0, y(4.5), 0.03));
    k.detail(() => { for (const u of [0, in0 + 0.07, q - in0 - 0.07]) k.tube('conc', ...(g.xz(u, 0) as [number, number]), u ? 0.08 : 0.13, foot, y(4.5), L(RED), 8); if (!i) g.box('metal', q / 2 - 0.08, q / 2 + 0.08, y(3.3), y(3.42), 0.01, 0.05, L(rgb(120, 92, 44))); });
  }
  cornered(k, at, 8, { re: 9.15, ri: 6.3, y: y(4.95), h: 1.2, lift: 0.36, out: 0.3, wall: 0.5, figures: 4 });
  storey(k, 6.1, y(6.1), y(7.32), [], Y), band(k, 6.3, y(6.12), 0.36);
  cornered(k, at, 8, { re: 8.7, ri: 4.75, y: y(7.4), h: 2.25, lift: 0.52, out: 0.3, wall: 0.56, figures: 4 });
  storey(k, 4.55, y(9.5), y(12.35), [y(9.95), y(10.95)], Y), band(k, 4.75, y(9.62), 0.4);
  cornered(k, at, 8, { re: 7.1, ri: 0.55, y: y(12.45), h: 3.75, lift: 0.56, out: 0.34, wall: 0.38, figures: 4 });
  // the finial: a dark pot of clay under a stone one
  lathe(k, 'conc', MID[0], y(16), MID[1], [[0.72, 0], [0.74, 0.22], [0.52, 0.34], [0.58, 0.46], [0.4, 0.6]], L(shade(TILE, 0.7)), 12);
  lathe(k, 'conc', MID[0], y(16.55), MID[1], [[0.3, 0], [0.42, 0.14], [0.44, 0.34], [0.3, 0.52], [0.22, 0.6], [0.3, 0.7], [0.27, 0.86], [0.15, 0.98], [0.19, 1.08], [0.13, 1.24], [0.001, 1.5]], L(rgb(176, 168, 148)), 12);
}

/** The lime laid round where a roof meets the storey over it. */
function band(k: Kit, r: number, y: number, h: number) { k.block('conc', ring(r + 0.16), y - 0.2, y + h, L(LIME)); }
/** An upper storey: painted boards, posts at its corners, windows if it has any, brackets up to the eaves. */
function storey(k: Kit, r: number, y0: number, y1: number, win: number[], Y: number) {
  void Y;
  for (let i = 0; i < 8; i++) {
    const f = side(k, r, i), w = f.len, c = dirOf(A(i)), n = f.n as V2, e = y1 + 0.1, tall = win.length > 0, b0 = tall ? win[1] + 0.06 : y0 + 0.42;
    f.rect('conc', 0, w, y0 - 0.1, e - 0.1, -0.03, L(shade(RED, 0.9))), f.rect('conc', 0, w, e - 0.1, e + 1.15, -0.02, L(rgb(40, 74, 54)));
    if (tall) pic(k, 'so_window', f.at(0.12, win[0], 0), f.at(w - 0.12, win[0], 0), f.at(w - 0.12, win[1], 0), f.at(0.12, win[1], 0));
    const q = (id: string, a: number, b: number, d: number) => pic(k, id, f.at(0, a, d), f.at(w, a, d), f.at(w, b, d), f.at(0, b, d));
    q('so_beam', b0, b0 + 0.34, 0.06), q('so_frieze', b0 + 0.34, e - 0.1, 0), q('so_lintel', e - 0.1, e + 0.12, 0.1);
    k.tube('conc', f.a[0], f.a[1], 0.14, y0, b0 + 0.5, L(RED), 8);
    k.detail(() => {
      f.box('conc', 0, w, b0 + 0.32, b0 + 0.37, 0, 0.1, L(rgb(36, 92, 68)), true);
      const s = Math.min(1.25, (e - b0) * 0.95), E = rgb(150, 80, 54);
      wing(k, 'so_bracket', [f.a[0], b0 + 0.18, f.a[1]], c, 0.13, WING, s, E), wing(k, 'so_bracket', [f.a[0], b0 + 0.18 + s * 0.38, f.a[1]], c, 0.12, WING, s * 0.92, E);
      for (const m of [-1, 1]) { const d: V2 = [c[0] * 0.8 + f.t[0] * 0.6 * m, c[1] * 0.8 + f.t[1] * 0.6 * m]; wing(k, 'so_bracket', [f.a[0], b0 + 0.3 + s * 0.3, f.a[1]], d, 0.1, TONGUE, s * 1.15, E); }
      for (const u of [w * 0.26, w / 2, w * 0.74]) { const p = f.xz(u); wing(k, 'so_bracket', [p[0], b0 + 0.36, p[1]], n, 0.1, WING, s * 0.66, E), wing(k, 'so_bracket', [p[0], b0 + 0.36 + s * 0.3, p[1]], n, 0.09, TONGUE, s * 0.8, E); }
      if (tall && !i) { const m = w / 2; f.box('conc', m - 0.52, m + 0.52, e - 0.62, e - 0.12, 0.34, 0.42, L(rgb(104, 46, 34)), true), f.rect('sign', m - 0.01, m + 0.01, e - 0.4, e - 0.39, 0.1, L([0, 0, 0])); }
    });
  }
}

/** The terrace: two courses of granite under a cap, rails on lotus balusters, a beast on every post, stairs on four sides. */
function terrace(k: Kit, Y: number) {
  const y = (h: number) => Y + h, R = rng(157);
  k.ring('stone', ring(R0 + 0.12), y(-0.6), y(0.46), ST), k.cap('stone', ring(R0 + 0.12), y(0.46), SM, false, [ring(R0)]);
  k.ring('stone', ring(R0), y(0.46), y(TOP - 0.16), ST), k.ring('stone', ring(R0 + 0.07), y(TOP - 0.16), y(TOP), L(shade(GRANITE, 1.05), 1.7, 0)), k.cap('stone', ring(R0 + 0.07), y(TOP), L(shade(GRANITE, 0.94), 1.2, 0.8)), k.cap('stone', ring(R0 + 0.07), y(TOP - 0.16), SM, true, [ring(R0)]);
  // the floor of the hall over it, a step round it
  k.block('stone', ring(R1 + 0.42), y(TOP), y(TOP + 0.42), DIM), k.block('stone', ring(R1), y(TOP + 0.42), y(FLOOR), DIM);
  for (let i = 0; i < 8; i++) {
    const f = side(k, R0 - 0.24, i), w = f.len, g = side(k, R0, i), m = g.len / 2, yaw = Math.atan2(-f.t[1], f.t[0]), out = f.n as V2, stair = i % 2 === 0, hw = 1.38, M = w / 2;
    post(k, f.a[0], y(TOP), f.a[1], 1.02, 0.17, yaw + 0.39, dirOf(A(i)), SM);
    const P = (u: number, d = 0, h = TOP): V3 => f.at(u, y(h), d);
    if (!stair) { rail(k, P(0), P(w), 6, 0.58, SM); continue; }
    for (const s of [-1, 1]) {
      post(k, P(M + s * hw)[0], y(TOP), P(M + s * hw)[2], 1.02, 0.15, yaw, out, SM);
      rail(k, P(M + (s > 0 ? hw : -M)), P(M + (s > 0 ? M : -hw)), 2, 0.58, SM);
      // the rail down the stairs, its last post with a ball of stone before its foot
      const a = P(M + s * hw, 0.3), b = P(M + s * hw, 2.0, 0.12), e = P(M + s * hw, 2.1, 0);
      k.bar('conc', [a[0], y(TOP + 0.55), a[2]], [b[0], y(0.72), b[2]], 0.18, 0.17, SM), post(k, e[0], y(0), e[2], 1.0, 0.15, yaw, out, SM);
      k.detail(() => { const c = mid(a, b, 0.5); lathe(k, 'conc', c[0], y(0.74), c[2], [[0.15, 0], [0.1, 0.18], [0.19, 0.42]], SM, 8), lathe(k, 'conc', e[0] + out[0] * 0.32, y(0), e[2] + out[1] * 0.32, [[0.06, 0], [0.19, 0.08], [0.22, 0.2], [0.17, 0.34], [0.001, 0.41]], SM, 8); });
      const q = (u: number, h: number, d: number) => g.at(u, y(h), d), u0 = m + s * (hw - 0.16), u1 = m + s * (hw + 0.16), [l, r] = u0 < u1 ? [u0, u1] : [u1, u0];
      for (const [u, flip] of [[l, 0], [r, 1]] as const) { const t = [q(u, -0.5, 0), q(u, -0.5, 1.9), q(u, 0.16, 1.9), q(u, TOP, 0)] as [V3, V3, V3, V3]; if (flip) t.reverse(); k.quad('stone', ...t, SM); }
      k.quad('stone', q(l, 0.16, 1.9), q(r, 0.16, 1.9), q(r, TOP, 0), q(l, TOP, 0), SM), k.quad('stone', q(l, -0.5, 1.9), q(r, -0.5, 1.9), q(r, 0.16, 1.9), q(l, 0.16, 1.9), SM);
    }
    const N = 7, h = TOP / N, d = 1.78 / (N - 1);
    for (let j = 0; j < N - 1; j++) g.box('stone', m - hw + 0.16, m + hw - 0.16, y(j ? j * h : -0.5), y((j + 1) * h), -0.1, 1.78 - j * d, L(shade(GRANITE, 0.93 + 0.1 * R()), 1.2, 0));
    // the upper flight, from the terrace to the doors
    const t = side(k, R1, i), c = t.len / 2, n2 = 7, h2 = (FLOOR - TOP) / n2;
    for (let j = 0; j < n2 - 1; j++) t.box('stone', c - 1.12, c + 1.12, y(TOP + j * h2), y(TOP + (j + 1) * h2), -0.05, 1.56 - j * 0.26, STEP);
    for (const s of [-1, 1]) t.box('stone', c + s * 1.27 - 0.15, c + s * 1.27 + 0.15, y(TOP), y(FLOOR - 0.1), -0.05, 0.62, SM), t.box('stone', c + s * 1.27 - 0.15, c + s * 1.27 + 0.15, y(TOP), y(TOP + 0.62), 0.6, 1.2, SM), t.box('stone', c + s * 1.27 - 0.15, c + s * 1.27 + 0.15, y(TOP), y(TOP + 0.22), 1.2, 1.62, SM);
    if (!i) k.detail(() => { for (const s of [-1, 1]) { const p = g.xz(m + s * 0.66, 1.9); k.tube('metal', p[0], p[1], 0.025, y(0), y(0.95), L(rgb(60, 56, 52)), 6); } const a = g.at(m - 0.66, y(0.88), 1.9), b = g.at(m + 0.66, y(0.88), 1.9); for (let j = 0; j < 6; j++) { const z = (v: number): V3 => add(mid(a, b, v), [0, -0.5 * v * (1 - v), 0]); k.bar('metal', z(j / 6), z((j + 1) / 6), 0.03, 0.03, L(rgb(120, 48, 40))); } });
  }
  // the floodlights along its foot, and their light on the stone
  k.detail(() => {
    for (let i = 0; i < 8; i++) for (const u of [0.2, 0.8]) {
      const g = side(k, R0 + 0.12, i), p = g.xz(g.len * u, 1.0), q = side(k, R0, i);
      k.box('metal', p[0], y(0), p[1], 0.14, 0.2, 0.09, 0, L(rgb(52, 54, 56)), true), g.box('lamp', g.len * u - 0.1, g.len * u + 0.1, y(0.06), y(0.18), 0.86, 0.9, { col: rgb(255, 226, 178) });
      q.wash(q.len * u - 1.7, q.len * u + 1.7, y(0.48), y(TOP - 0.17), 0.02, rgb(118, 94, 60));
    }
  });
}
