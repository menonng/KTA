// What the old halls of 환구단 are put together from: painted members (their pictures: signs.ts), tiled roofs of any number of sides with
// rafters in two rows, lime ridges and figures on them, wing-shaped brackets, turned stone. Beside the palaces' (render/palacefine.ts),
// whose parts stand in materials of their own.
import * as THREE from 'three';
import { rgb, shade, type Kit, type Look, type Mat, type RGB, type V2, type V3 } from '../../kit';

export const L = (col: RGB, x = 0, y = 0, z = 0): Look => ({ col, aux: [x, y, z] });
export const GRANITE = rgb(160, 147, 124), PALE = rgb(174, 166, 150), TILE = rgb(92, 90, 86), LIME = rgb(190, 188, 180), RED = rgb(112, 44, 33), IRON = rgb(46, 47, 50);
/** How much the floodlights after dark put back into what is painted. */
export const LIT = 0.3;

export const add = (a: V3, b: V3, t = 1): V3 => [a[0] + b[0] * t, a[1] + b[1] * t, a[2] + b[2] * t];
export const mid = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/** A picture of the page on four corners (from its lower left, counter-clockwise seen from before it), or the part u0..u1, v0..v1 of it. */
export function pic(k: Kit, id: string, a: V3, b: V3, c: V3, d: V3, sh = 1, part: [number, number, number, number] = [0, 1, 0, 1], glow = LIT) {
  const s = k.page.at(id), U = (t: number) => s.u0 + (s.u1 - s.u0) * t, V = (t: number) => s.v0 + (s.v1 - s.v0) * t, [u0, u1, v0, v1] = part;
  k.quad('sign', a, b, c, d, { col: [sh, sh, sh], aux: [glow, 0, 0] }, [[U(u0), V(v0)], [U(u1), V(v0)], [U(u1), V(v1)], [U(u0), V(v1)]]);
}
/** A painted stick from a to b: its two sides and its underside (and its upper side), a picture on its far end. */
export function stick(k: Kit, id: string, a: V3, b: V3, w: number, h: number, end?: string, o: { top?: boolean; sh?: number } = {}) {
  const d = unit(add(b, a, -1)), s = unit(cross(d, [0, 1, 0])), u = unit(cross(s, d)), q = (p: V3, i: number, j: number) => add(add(p, s, (i * w) / 2), u, (j * h) / 2), sh = o.sh ?? 1;
  pic(k, id, q(a, 1, -1), q(b, 1, -1), q(b, 1, 1), q(a, 1, 1), sh), pic(k, id, q(b, -1, -1), q(a, -1, -1), q(a, -1, 1), q(b, -1, 1), sh, [1, 0, 0, 1]);
  pic(k, id, q(a, -1, -1), q(b, -1, -1), q(b, 1, -1), q(a, 1, -1), sh * 0.92);
  if (o.top) pic(k, id, q(a, 1, 1), q(b, 1, 1), q(b, -1, 1), q(a, -1, 1), sh);
  if (end) pic(k, end, q(b, 1, -1), q(b, -1, -1), q(b, -1, 1), q(b, 1, 1), sh);
}
/** A flat cut-out standing upright: its outline (out, up), from p along `dir`, `t` thick, one picture over both sides. */
export function wing(k: Kit, id: string, p: V3, dir: V2, t: number, out: V2[], size: number, edge: RGB, sh = 1) {
  const s = k.page.at(id), xs = out.map((q) => q[0]), ys = out.map((q) => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), n: V3 = [-dir[1], 0, dir[0]];
  const at = (q: V2, e: number): V3 => [p[0] + dir[0] * q[0] * size + n[0] * e, p[1] + q[1] * size, p[2] + dir[1] * q[0] * size + n[2] * e], uv = (q: V2): V2 => [s.u0 + ((s.u1 - s.u0) * (q[0] - x0)) / (x1 - x0), s.v0 + ((s.v1 - s.v0) * (q[1] - y0)) / (y1 - y0)];
  let a = 0;
  for (let i = 0; i < out.length; i++) a += out[i][0] * out[(i + 1) % out.length][1] - out[(i + 1) % out.length][0] * out[i][1];
  const r = a > 0 ? out : [...out].reverse(), l: Look = { col: [sh, sh, sh], aux: [LIT, 0, 0] };
  for (const [i, j, m] of THREE.ShapeUtils.triangulateShape(r.map(([x, y]) => new THREE.Vector2(x, y)), [])) {
    k.tri('sign', at(r[i], t / 2), at(r[j], t / 2), at(r[m], t / 2), l, [uv(r[i]), uv(r[j]), uv(r[m])]), k.tri('sign', at(r[j], -t / 2), at(r[i], -t / 2), at(r[m], -t / 2), l, [uv(r[j]), uv(r[i]), uv(r[m])]);
  }
  r.forEach((q, i) => { const w = r[(i + 1) % r.length]; k.quad('conc', at(q, t / 2), at(q, -t / 2), at(w, -t / 2), at(w, t / 2), L(edge)); });
}
/** Wing-shaped brackets under the eaves (익공): the long one with its turned-up tip, a smaller one over it. */
export const WING: V2[] = [[-0.16, 0], [0.3, -0.03], [0.52, 0.03], [0.72, 0.17], [1.02, 0.29], [0.9, 0.36], [0.72, 0.34], [0.64, 0.4], [0.74, 0.5], [0.6, 0.56], [0.46, 0.46], [-0.16, 0.5]];
export const TONGUE: V2[] = [[-0.12, 0], [0.16, -0.04], [0.34, -0.12], [0.5, -0.04], [0.6, 0.14], [0.52, 0.22], [0.4, 0.12], [0.28, 0.1], [0.3, 0.26], [0.18, 0.34], [-0.12, 0.34]];
export const FIGURE: V2[] = [[-0.12, 0], [0.12, 0], [0.09, 0.1], [0.14, 0.2], [0.1, 0.3], [0.13, 0.4], [0.02, 0.46], [-0.06, 0.38], [-0.05, 0.28], [-0.13, 0.18]];
export const DRAGON: V2[] = [[-0.3, 0], [0.26, 0], [0.42, 0.16], [0.28, 0.24], [0.4, 0.42], [0.18, 0.42], [0.1, 0.6], [-0.06, 0.48], [-0.26, 0.54], [-0.2, 0.3], [-0.36, 0.2]];
/** The same outline in plain stone or clay. */
export function cutout(k: Kit, m: Mat, p: V3, dir: V2, t: number, out: V2[], size: number, l: Look) {
  const n: V3 = [-dir[1], 0, dir[0]], at = (q: V2, e: number): V3 => [p[0] + dir[0] * q[0] * size + n[0] * e, p[1] + q[1] * size, p[2] + dir[1] * q[0] * size + n[2] * e];
  for (const [i, j, w] of THREE.ShapeUtils.triangulateShape(out.map(([x, y]) => new THREE.Vector2(x, y)), [])) k.tri(m, at(out[i], t / 2), at(out[j], t / 2), at(out[w], t / 2), l), k.tri(m, at(out[j], -t / 2), at(out[i], -t / 2), at(out[w], -t / 2), l);
  out.forEach((q, i) => { const w = out[(i + 1) % out.length]; k.quad(m, at(q, t / 2), at(q, -t / 2), at(w, -t / 2), at(w, t / 2), l); });
}

/** A turned thing: [radius, height] from its foot up, smooth all round. */
export function lathe(k: Kit, m: Mat, x: number, y: number, z: number, prof: V2[], l: Look, seg = 10, turn = 0) {
  const A = (i: number) => turn + (i / seg) * 6.28319, P = (i: number, j: number): V3 => [x + Math.cos(A(i)) * prof[j][0], y + prof[j][1], z + Math.sin(A(i)) * prof[j][0]];
  for (let j = 0; j + 1 < prof.length; j++) {
    const [r, h] = prof[j], [q, g] = prof[j + 1], s = Math.hypot(g - h, r - q) || 1, N = (i: number): V3 => [(Math.cos(A(i)) * (g - h)) / s, (r - q) / s, (Math.sin(A(i)) * (g - h)) / s];
    for (let i = 0; i < seg; i++) {
      const a = P(i, j), b = P(i + 1, j), c = P(i + 1, j + 1), d = P(i, j + 1);
      if (r > 1e-3) k.tri(m, b, a, d, l, undefined, [N(i + 1), N(i), N(i)]);
      if (q > 1e-3) k.tri(m, b, d, c, l, undefined, [N(i + 1), N(i), N(i + 1)]);
    }
  }
}
/** A piece of stone with four sides, narrower (or wider) at its head. */
export function block(k: Kit, m: Mat, x: number, y: number, z: number, w0: number, w1: number, h: number, yaw: number, l: Look) {
  const c = Math.cos(yaw), s = Math.sin(yaw), at = (i: number, j: number, w: number, e: number): V3 => [x + (i * c + j * s) * w, y + e, z + (-i * s + j * c) * w], Q: V2[] = [[-1, 1], [1, 1], [1, -1], [-1, -1]];
  Q.forEach((p, i) => { const q = Q[(i + 1) % 4]; k.quad(m, at(...p, w0, 0), at(...q, w0, 0), at(...q, w1, h), at(...p, w1, h), l); });
  k.quad(m, at(-1, 1, w1, h), at(1, 1, w1, h), at(1, -1, w1, h), at(-1, -1, w1, h), l);
}

/** One slope of a roof: a point of it, e along its eave (0..1, left to right seen from outside), t from the eave up to its head;
 * how long it is at t, and which way is out of it. */
export interface Slope {
  f: (e: number, t: number) => V3;
  len: (t: number) => number;
  out: V3;
  /** Where its rafters come out of the wall, as a share of the way up. */
  wall: number;
  /** Its two ends are cut off square (a gable roof), not hips. */
  gable?: boolean;
}
/** The tiles of a slope, what is under them, its rafters. */
export function slope(k: Kit, S: Slope, o: { tile?: RGB; n?: number; m?: number; pitch?: number; /** Apart from each other, 0: none. */ raft?: number; thick?: number; rows?: number } = {}) {
  const n = o.n ?? 10, m = o.m ?? 4, tile = o.tile ?? TILE, th = o.thick ?? 0.2, low = (p: V3, d: number): V3 => [p[0], p[1] - d, p[2]], f = S.f;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < m; j++) k.quad('conc', f(i / n, j / m), f((i + 1) / n, j / m), f((i + 1) / n, (j + 1) / m), f(i / n, (j + 1) / m), L(shade(tile, 0.72)));
    const a = f(i / n, 0), b = f((i + 1) / n, 0), c = f((i + 1) / n, S.wall), d = f(i / n, S.wall);
    k.quad('conc', low(d, th + 0.05), low(c, th + 0.05), low(b, th), low(a, th), L(rgb(78, 74, 56)));
    if (o.raft === 0) k.quad('conc', low(a, th), low(b, th), low(b, 0), low(a, 0), L(shade(tile, 0.7)));
    else pic(k, 'so_edge', low(a, th), low(b, th), low(b, 0.04), low(a, 0.04), 1, [0, 1, 0, 1]);
  }
  k.detail(() => {
    const W = S.len(0), N = Math.round(W / (o.pitch ?? 0.31)), up = (p: V3, h: number): V3 => [p[0], p[1] + h, p[2]], ax = unit(add(f(0.52, 0), f(0.48, 0), -1)), w = 0.085;
    for (let i = 0; i <= N; i++) {
      // (each row goes straight up until it meets a hip)
      const x = (i / N - 0.5) * (W - 0.1);
      let end = 1;
      if (!S.gable) { end = 0; for (let t = 0.05; t <= 1; t += 0.05) if (S.len(t) / 2 > Math.abs(x)) end = t; else break; if (end < 0.1) end = 0.04; }
      const at = (t: number) => f(S.gable ? 0.5 + x / W : Math.min(1, Math.max(0, 0.5 + x / Math.max(0.05, S.len(t)))), t), M = Math.max(1, Math.round(end * (o.rows ?? 4))), c = L(shade(tile, 0.94 + 0.16 * ((i * 7) % 3)));
      for (let j = 0; j < M; j++) {
        const a = at((end * j) / M), b = at((end * (j + 1)) / M), e = [[-1, 0], [-0.55, 0.9], [0.55, 0.9], [1, 0]].map(([p, q]) => [p * w, q * w + 0.01]), P = (v: V3, r: number[]) => up(add(v, ax, r[0]), r[1]);
        for (let r = 0; r < 3; r++) k.quad('conc', P(a, e[r]), P(a, e[r + 1]), P(b, e[r + 1]), P(b, e[r]), c), 0;
      }
      const p = add(at(0), S.out, 0.03), R = (u: number, v: number): V3 => up(add(p, ax, u), v);
      pic(k, 'so_tile', R(-0.1, -0.1), R(0.1, -0.1), R(0.1, 0.1), R(-0.1, 0.1), 1, undefined, 0.1);
      if (i < N) { const g = add(f(0.5 + ((i + 0.5) / N - 0.5) * (1 - 0.1 / W), 0), S.out, 0.02), G = (u: number, v: number): V3 => up(add(g, ax, u), v); pic(k, 'so_drip', G(-0.12, -0.15), G(0.12, -0.15), G(0.12, 0.02), G(-0.12, 0.02), 1, undefined, 0.1); }
    }
    // rafters: round ones out of the wall, square ones over them to the edge, closing in towards the corners
    if (o.raft === 0) return;
    const q = o.raft ?? 0.3, K = Math.round(W / q);
    for (let i = 0; i <= K; i++) {
      const e = 0.012 + (0.976 * i) / K, b = low(f(e, S.wall * 0.42), th + 0.15), a = low(f(e, S.wall), th + 0.17), c = low(f(e, S.wall * 0.06), th + 0.03), d = low(f(e, S.wall * 0.55), th + 0.05);
      stick(k, 'so_rafter', a, b, 0.11, 0.12, 'so_rend'), stick(k, 'so_fly', d, c, 0.085, 0.09, 'so_fend');
    }
  });
}
/** A ridge laid in lime along the points, dark tiles over it. */
export function ridge(k: Kit, P: V3[], w: number, h: number, o: { lime?: RGB; cap?: boolean } = {}) {
  for (let i = 0; i + 1 < P.length; i++) {
    const a = P[i], b = P[i + 1], up = (p: V3, d: number): V3 => [p[0], p[1] + d, p[2]];
    k.bar('conc', up(a, h / 2), up(b, h / 2), w, h, L(o.lime ?? LIME));
    if (o.cap !== false) k.bar('conc', up(a, h + 0.04), up(b, h + 0.04), w * 0.62, 0.09, L(shade(TILE, 0.9)));
  }
}
/** A roof with two slopes (맞배지붕) along `dir`, its eaves `hd` from the ridge, lime or bare tiles on its ridge, tiles at its ends. */
export function saddle(k: Kit, x: number, z: number, dir: V2, hl: number, hd: number, y: number, h: number, o: { sag?: number; raft?: number; lime?: boolean; thick?: number; rows?: number; n?: number; rw?: number; rh?: number; heads?: number; wall?: number; ends?: boolean } = {}) {
  const sag = o.sag ?? 0;
  for (const s of [1, -1]) {
    // (seen from its own side the left end comes first; n is out of the wall `dir` runs along)
    const n: V2 = [-dir[1] * s, dir[0] * s], f = (e: number, t: number): V3 => { const q = (e - 0.5) * 2 * s; return [x + dir[0] * q * hl + n[0] * hd * (1 - t), y + h * (0.7 * t + 0.3 * t * t) + sag * q * q, z + dir[1] * q * hl + n[1] * hd * (1 - t)]; };
    slope(k, { f, len: () => hl * 2, out: [n[0], 0, n[1]], wall: o.wall ?? 0.45, gable: true }, { raft: o.raft, thick: o.thick, rows: o.rows, n: o.n, m: 3 });
  }
  const P = (q: number): V3 => [x + dir[0] * q * hl, y + h + sag * q * q - 0.02, z + dir[1] * q * hl], N = sag ? 8 : 2;
  ridge(k, Array.from({ length: N + 1 }, (_, i) => P(-1 + (2 * i) / N)), o.rw ?? 0.28, o.rh ?? 0.34, { lime: o.lime ? LIME : shade(TILE, 0.85) });
  for (const e of [-1, 1]) {
    if (o.heads) k.detail(() => cutout(k, 'conc', [P(e)[0] - dir[0] * e * 0.16, P(e)[1] + 0.05, P(e)[2] - dir[1] * e * 0.16], [dir[0] * e, dir[1] * e], 0.16, DRAGON, o.heads!, L(shade(TILE, 0.66))));
    // the gable's edge: boards of wind under the last tiles
    if (o.ends !== false) for (const s of [1, -1]) for (let j = 0; j < 3; j++) { const g = (t: number): V3 => [x + dir[0] * e * hl - dir[1] * s * hd * (1 - t), y + h * (0.7 * t + 0.3 * t * t) + sag - 0.16, z + dir[1] * e * hl + dir[0] * s * hd * (1 - t)]; k.bar('conc', g(j / 3), g((j + 1) / 3), 0.1, 0.34, L(o.raft === 0 ? shade(TILE, 0.7) : rgb(96, 40, 30))); }
  }
}
/** A body of changing girth along points (a beast lying on a stair, a handrail's end). */
export function limb(k: Kit, m: Mat, P: V3[], r: number[], l: Look, seg = 8, flat = 1) {
  const ring = P.map((p, i) => { const d = unit(add(P[Math.min(P.length - 1, i + 1)], P[Math.max(0, i - 1)], -1)), s = unit(cross(d, Math.abs(d[1]) > 0.97 ? [1, 0, 0] : [0, 1, 0])), u = cross(s, d); return Array.from({ length: seg + 1 }, (_, j): [V3, V3] => { const a = (j / seg) * 6.28319, n: V3 = [s[0] * Math.cos(a) + u[0] * Math.sin(a), s[1] * Math.cos(a) + u[1] * Math.sin(a), s[2] * Math.cos(a) + u[2] * Math.sin(a)]; return [[p[0] + (s[0] * Math.cos(a) * flat + u[0] * Math.sin(a)) * r[i], p[1] + (s[1] * Math.cos(a) * flat + u[1] * Math.sin(a)) * r[i], p[2] + (s[2] * Math.cos(a) * flat + u[2] * Math.sin(a)) * r[i]], n]; }); });
  for (let i = 0; i + 1 < P.length; i++) for (let j = 0; j < seg; j++) { const a = ring[i][j], b = ring[i][j + 1], c = ring[i + 1][j + 1], d = ring[i + 1][j]; k.tri(m, b[0], a[0], d[0], l, undefined, [b[1], a[1], d[1]]), k.tri(m, b[0], d[0], c[0], l, undefined, [b[1], d[1], c[1]]); }
}
/** Ground laid over the land: a flat shape cut small enough to follow it, `h` over it. */
export function drape(k: Kit, m: Mat, shape: V2[], T: (x: number, z: number) => number, h: number, l: Look, edge = 7) {
  const pt = shape.map(([x, z]) => new THREE.Vector2(x, z)), at = (p: V2): V3 => [p[0], T(p[0], p[1]) + h, p[1]], D = (a: V2, b: V2) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const go = (a: V2, b: V2, c: V2) => {
    const e = [D(a, b), D(b, c), D(c, a)], i = e.indexOf(Math.max(...e));
    if (e[i] > edge) { const [p, q, r] = i === 0 ? [a, b, c] : i === 1 ? [b, c, a] : [c, a, b], w: V2 = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; go(p, w, r), go(w, q, r); return; }
    k.tri(m, at(a), at(b), at(c), l, [a, b, c]);
  };
  for (const t of THREE.ShapeUtils.triangulateShape(pt, [])) { const [a, b, c] = t.map((i) => shape[i]); ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) < 0 ? go(a, b, c) : go(a, c, b)); }
}
/** A roof round a middle on `n` corners (팔각지붕), from its eaves in to where the next storey or the finial stands. */
export function cornered(k: Kit, at: (r: number, th: number) => V2, n: number, o: { re: number; ri: number; y: number; h: number; lift: number; out: number; wall: number; figures?: number }) {
  const A = (s: number) => ((s - 0.5) / n) * 6.28319, sin = Math.sin(Math.PI / n);
  for (let s = 0; s < n; s++) {
    const p = at(1, A(s)), q = at(1, A(s + 1)), c = at(0, 0), m = at(1, A(s + 0.5)), R = (t: number) => o.re + (o.ri - o.re) * t;
    const f = (e: number, t: number): V3 => { const b = Math.abs(2 * e - 1) ** 3 * Math.max(0, 1 - t) ** 2, r = R(t) + o.out * b; return [c[0] + ((p[0] - c[0]) * (1 - e) + (q[0] - c[0]) * e) * r, o.y + o.h * (0.66 * t + 0.34 * t * t) + o.lift * b, c[1] + ((p[1] - c[1]) * (1 - e) + (q[1] - c[1]) * e) * r]; };
    slope(k, { f, len: (t) => 2 * R(t) * sin, out: [m[0] - c[0], 0, m[1] - c[1]], wall: o.wall });
    // the hip: lime over most of it, a dark end with a dragon's head, figures in a row behind it
    const d: V2 = [p[0] - c[0], p[1] - c[1]], H = (t: number): V3 => { const v = f(0, t); return [v[0], v[1] + 0.02, v[2]]; };
    ridge(k, [0.14, 0.34, 0.56, 0.78, 1].map(H), 0.3, 0.3), ridge(k, [H(0.02), H(0.14)], 0.24, 0.16, { lime: TILE });
    k.detail(() => {
      stick(k, 'so_hip', [f(0, o.wall)[0], f(0, o.wall)[1] - 0.5, f(0, o.wall)[2]], [f(0, 0.03)[0], f(0, 0.03)[1] - 0.34, f(0, 0.03)[2]], 0.2, 0.26, 'so_fend');
      const dk = L(shade(TILE, 0.62));
      cutout(k, 'conc', add(H(0.03), [0, 0.12, 0]), d, 0.13, DRAGON, 0.62, dk), cutout(k, 'conc', add(H(0.3), [0, 0.36, 0]), d, 0.14, DRAGON, 0.6, dk);
      for (let i = 0; i < (o.figures ?? 4); i++) cutout(k, 'conc', add(H(0.1 + i * (0.16 / (o.figures ?? 4)) * 1.1), [0, i ? 0.34 : 0.24, 0]), d, 0.1, FIGURE, 0.62, dk);
    });
  }
}
/** A guardian beast sitting on a post, looking along `dir` (해태): `s` its size. */
export function beast(k: Kit, x: number, y: number, z: number, dir: V2, s: number, l: Look) {
  const P = (f: number, u: number, r = 0): V3 => [x + (dir[0] * f - dir[1] * r) * s, y + u * s, z + (dir[1] * f + dir[0] * r) * s];
  const egg = (c: V3, r: number, sy: number, n = 7) => lathe(k, 'conc', c[0], c[1] - r * sy, c[2], Array.from({ length: 6 }, (_, i) => [Math.sin((i / 5) * Math.PI) * r + 1e-4, r * sy * (1 - Math.cos((i / 5) * Math.PI))] as V2), l, n);
  egg(P(-0.1, 0.24), 0.23 * s, 1.1), egg(P(0.02, 0.44), 0.17 * s, 1.35), egg(P(0.1, 0.72), 0.16 * s, 1), egg(P(0.22, 0.67), 0.09 * s, 0.85, 6);
  for (const r of [-0.1, 0.1]) k.bar('conc', P(0.2, 0, r), P(0.1, 0.5, r), 0.085 * s, 0.1 * s, l), k.bar('conc', P(0.02, 0.84, r), P(-0.02, 0.9, r), 0.06 * s, 0.05 * s, l);
  k.bar('conc', P(-0.28, 0.06), P(-0.2, 0.5), 0.1 * s, 0.08 * s, l);
}
/** A stone post of the rails: square shaft, lotus under its head; `bud`: a closed flower, else a beast sits on it. Its head's top. */
export function post(k: Kit, x: number, y: number, z: number, h: number, w: number, yaw: number, head: 'bud' | V2, l: Look) {
  block(k, 'stone', x, y - 0.3, z, w, w * 0.96, h * 0.62 + 0.3, yaw, l);
  const t = y + h * 0.62;
  block(k, 'conc', x, t, z, w * 0.96, w * 0.66, 0.09, yaw, l), block(k, 'conc', x, t + 0.09, z, w * 0.66, w * 1.14, h * 0.2, yaw, l), block(k, 'conc', x, t + 0.09 + h * 0.2, z, w * 1.14, w * 1.1, 0.06, yaw, l);
  const u = t + 0.15 + h * 0.2;
  if (head === 'bud') k.detail(() => lathe(k, 'conc', x, u, z, [[w * 0.8, 0], [w * 1.02, 0.07], [w * 0.98, 0.16], [w * 0.55, 0.29], [0.001, 0.38]], l, 8)), 0;
  else k.detail(() => beast(k, x, u - 0.02, z, head, w * 3.5, l));
  return u;
}
/** Rails of round stone between posts, on balusters shaped like a folded lotus leaf. Points are the posts' middles, feet at y. */
export function rail(k: Kit, a: V3, b: V3, n: number, h: number, l: Look, r = 0.09) {
  k.bar('conc', [a[0], a[1] + h, a[2]], [b[0], b[1] + h, b[2]], r * 2, r * 1.8, l);
  const len = Math.hypot(b[0] - a[0], b[2] - a[2]), yaw = Math.atan2(-(b[2] - a[2]), b[0] - a[0]);
  void len;
  k.detail(() => { for (let i = 1; i <= n; i++) { const p = mid(a, b, i / (n + 1)), q = h - r; lathe(k, 'conc', p[0], p[1], p[2], [[0.19, 0], [0.2, q * 0.16], [0.13, q * 0.3], [0.1, q * 0.46], [0.13, q * 0.6], [0.22, q * 0.82], [0.2, q]], l, 8, yaw); } });
}
