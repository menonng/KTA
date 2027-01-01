// 서울역, the station house of 2003: a crescent hall of clear glass under a wide thin roof, and north of it the block of shops with
// its round corner, both on a deck one climbs to from the square. Plan from the map and a satellite picture; heights from three
// street photographs whose cameras were fitted together (docs/districts/seoulstn.md 8). y 0 is the square at `KTX_ON`.
import { guest, I } from '../../indoors';
import { Face, rgb, rng, shade, type Kit, type Look, type RGB, type V2, type V3 } from '../../kit';
import { fitOut, type Trade } from '../../trades';
import { bench, camera, coping, door, notice, pipe, planter, tree } from '../itaewon/extras';
import { landFrom } from './land';
import { KTX_ON } from './pavements';
import { DARK, L, STEEL, every, rail } from './parts';

/** The square, the deck, the hall's floor. */
export const DECK = 4.75, FLOOR = 5.35;
const TEAL = rgb(58, 78, 82), PANEL = L(rgb(158, 163, 168), 1.8, 1.2), STEELWORK = L(rgb(188, 192, 192)), BEIGE = L(rgb(186, 178, 164), 1.5, 0), TILE = L(rgb(138, 138, 133), 0.6, 0.6), GREY = L(rgb(112, 116, 118), 1.6, 1.2);

/** Points on the circle through three, from the first to the last. */
export function arc3(a: V2, m: V2, b: V2, n: number): V2[] {
  const d = 2 * (a[0] * (m[1] - b[1]) + m[0] * (b[1] - a[1]) + b[0] * (a[1] - m[1])), s = (p: V2) => p[0] * p[0] + p[1] * p[1];
  const cx = (s(a) * (m[1] - b[1]) + s(m) * (b[1] - a[1]) + s(b) * (a[1] - m[1])) / d, cz = (s(a) * (b[0] - m[0]) + s(m) * (a[0] - b[0]) + s(b) * (m[0] - a[0])) / d, r = Math.hypot(a[0] - cx, a[1] - cz);
  const g = (p: V2) => Math.atan2(p[1] - cz, p[0] - cx), t0 = g(a), w = (v: number) => ((v % 6.283185) + 6.283185) % 6.283185;
  let t = w(g(b) - t0);
  if (w(g(m) - t0) > t) t -= 6.283185;
  return Array.from({ length: n + 1 }, (_, i) => [cx + Math.cos(t0 + (t * i) / n) * r, cz + Math.sin(t0 + (t * i) / n) * r] as V2);
}
const mix = (a: V2, b: V2, t: number): V2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const at3 = (p: V2, y: number): V3 => [p[0], y, p[1]];

/** Clear glass on a wall with its steel: posts `w` apart, rails at the heights given. */
export function clear(f: Face, u0: number, u1: number, y0: number, y1: number, w: number, ys: number[], l: Look, d = 0, dark = 0.2, mirror = 1.5) {
  const n = Math.max(1, Math.round((u1 - u0) / w));
  f.pane(u0, u1, y0, y1, d, dark, mirror);
  for (let i = 0; i <= n; i++) { const u = u0 + ((u1 - u0) * i) / n; f.box('metal', Math.max(u0, u - 0.04), Math.min(u1, u + 0.04), y0, y1, d - 0.16, d + 0.05, l, true); }
  for (const y of [y0 + 0.05, ...ys, y1 - 0.05]) f.box('metal', u0, u1, y - 0.045, y + 0.045, d - 0.1, d + 0.06, l, true);
}

/** Stone steps from a foot line a..b (left to right as one goes up them), `run` deep, between walls of concrete with a rail on them. */
export function stairway(k: Kit, a: V2, b: V2, run: number, y0: number, y1: number, land: (x: number, z: number) => number, o: { cheeks?: [boolean, boolean]; rails?: number[] } = {}) {
  const f = new Face(k, a, b), n = Math.round((y1 - y0) / 0.158), s = run / (n + 4), h = (y1 - y0) / n, st = L(rgb(156, 150, 140), 1.5, 0), W = f.len, P: V2[] = [[0, y0]];
  let d = 0;
  for (let i = 0; i < n; i++) { // (a landing half way up)
    const y = y0 + (i + 1) * h, e = d + (i === Math.floor(n / 2) ? s * 5 : s);
    f.rect('stone', 0, W, y - h, y, -d, st), k.quad('stone', f.at(0, y, -d), f.at(W, y, -d), f.at(W, y, -e), f.at(0, y, -e), st, [[0, d], [W, d], [W, e], [0, e]]);
    if (i % 2 === 0) k.detail(() => f.rect('metal', 0, W, y - 0.03, y - 0.012, -d + 0.003, L(rgb(96, 94, 90))));
    d = e, P.push([d, y]);
  }
  const up = (q: number) => { for (let i = 1; i < P.length; i++) if (q <= P[i][0]) return P[i - 1][1] + ((P[i][1] - P[i - 1][1]) * (q - P[i - 1][0])) / (P[i][0] - P[i - 1][0]); return y1; };
  (o.cheeks ?? [true, true]).forEach((on, e) => {
    if (!on) return;
    const u = e ? W : -0.4, v = u + 0.4, cut = [0, P[Math.floor(n / 2)][0], P[Math.floor(n / 2) + 1][0], run];
    for (let i = 0; i < 3; i++) {
      const p = cut[i], q = cut[i + 1], yp = up(p) + 0.95, yq = up(q) + 0.95, gp = land(...f.xz(u, -p)) - 0.4, gq = land(...f.xz(u, -q)) - 0.4;
      k.quad('conc', f.at(u, gq, -q), f.at(u, gp, -p), f.at(u, yp, -p), f.at(u, yq, -q), BEIGE), k.quad('conc', f.at(v, gp, -p), f.at(v, gq, -q), f.at(v, yq, -q), f.at(v, yp, -p), BEIGE);
      k.quad('stone', f.at(u - 0.05, yp, -p), f.at(v + 0.05, yp, -p), f.at(v + 0.05, yq, -q), f.at(u - 0.05, yq, -q), L(rgb(166, 158, 146), 0, 1.2));
    }
    f.box('conc', u, v, land(...a) - 0.4, y0 + 0.95, -0.02, 0.02, BEIGE);
  });
  k.detail(() => {
    for (const r of [0.14, W - 0.14, ...(o.rails ?? [])]) {
      const mid = r > 0.5 && r < W - 0.5, l = L(rgb(196, 199, 200)), m = P[Math.floor(n / 2)], q = P[Math.floor(n / 2) + 1];
      for (const e of mid ? [-0.22, 0.22] : [0]) {
        for (const t of [0.9, 0.68]) for (const [g, j] of [[P[0], m], [m, q], [q, P[n]]] as const) k.bar('metal', f.at(r + e, g[1] + t, -g[0]), f.at(r + e, j[1] + t, -j[0]), 0.05, 0.05, l);
        for (let i = 0; i <= 9; i++) { const g = (run * i) / 9; k.bar('metal', f.at(r + e, up(g) - 0.1, -g), f.at(r + e, up(g) + 0.9, -g), 0.04, 0.04, l); }
      }
    }
  });
  return f;
}

/** A moving stair of steel and glass from a foot p to a head q. */
export function escalator(k: Kit, p: V3, q: V3, w = 1.1) {
  const d: V2 = [q[0] - p[0], q[2] - p[2]], l = Math.hypot(...d), t: V2 = [d[0] / l, d[1] / l], s: V2 = [-t[1], t[0]], P = (e: number, u: number, y: number): V3 => [p[0] + t[0] * u + s[0] * e, y, p[2] + t[1] * u + s[1] * e];
  const line: V2[] = [[0, p[1]], [1.2, p[1]], [l - 1.4, q[1]], [l, q[1]]], st = L(rgb(150, 154, 156)), bk = L(rgb(26, 27, 29));
  for (let i = 0; i < 3; i++) {
    const [u, y] = line[i], [v, z] = line[i + 1], e = w / 2;
    k.quad('metal', P(-e, u, y + 0.02), P(e, u, y + 0.02), P(e, v, z + 0.02), P(-e, v, z + 0.02), L(rgb(64, 66, 68), 0, 0.4));
    for (const g of [-1, 1]) {
      const o = g * (e + 0.16);
      for (const c of [1, -1]) { const A = [P(o, u, y - 0.9), P(o, v, z - 0.9), P(o, v, z + 0.1), P(o, u, y + 0.1)]; if (c < 0) A.reverse(); k.quad('metal', A[0], A[1], A[2], A[3], st); const B = [P(o, u, y + 0.1), P(o, v, z + 0.1), P(o, v, z + 0.95), P(o, u, y + 0.95)]; if (c < 0) B.reverse(); k.quad('pane', B[0], B[1], B[2], B[3], { col: [1, 1, 1], aux: [0.14, 1, 0] }); }
      k.bar('metal', P(o, u, y + 0.98), P(o, v, z + 0.98), 0.09, 0.07, bk);
    }
  }
}

/** Letters one by one round a curve: middle (x, z), radius, the angle of the middle of the word, seen from outside. */
function round(k: Kit, text: string, f: string, c: V2, r: number, mid: number, y: number, h: number, wide: (ch: string) => number, o: { col: RGB; day?: number; night?: number }) {
  const w = [...text].map((q) => wide(q) * h), all = w.reduce((p, q) => p + q, 0);
  let s = -all / 2;
  [...text].forEach((q, i) => {
    const a = mid - (s + w[i] / 2) / r, p: V2 = [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r], t: V2 = [Math.sin(a), -Math.cos(a)];
    if (q !== ' ') new Face(k, [p[0] - t[0], p[1] - t[1]], [p[0] + t[0], p[1] + t[1]]).letters({ t: q, f }, 1, y, h, { col: o.col, d: 0.18, t: 0.14, day: o.day ?? 0.15, night: o.night ?? 1.2 });
    s += w[i];
  });
}

/** The hall's glass and roof in plan: outer and inner curves, sixteen bays from west to east. */
const N = 16, gO = arc3([3908.5, 357.5], [3991, 380.5], [4081, 349], N), gI = arc3([3925, 320], [3991, 340.5], [4060.3, 315.2], N), rO = arc3([3901, 361.5], [3991, 387], [4089.3, 350.2], N), rI = arc3([3922, 319], [3991, 341.5], [4057.5, 312.6], N);
const blue = rgb(40, 62, 124), fr = L(rgb(158, 166, 166)), black = L(rgb(40, 43, 46));

/** The hall. */
export function ktx(k: Kit) {
  const R = rng(405);
  // ---- the crescent hall: its glass and its roof, sixteen bays from west to east
  const LOW = 22, rows = [8.5, 11.3, 14.1, 16.9, 19.6], ROOF = [25.4, 26.9, 27.5, 27.2, 26.5];
  const south = Array.from({ length: N }, (_, i) => new Face(k, gO[i], gO[i + 1])), east = new Face(k, gO[N], gI[N]), west = new Face(k, gI[0], gO[0]);
  for (const f of [...south, east, west]) {
    const e = f === east || f === west;
    // the lower glass, a beam of steel, the upper glass further in under the roof
    clear(f, 0, f.len, e && f === east ? FLOOR : FLOOR, LOW, e ? 2.45 : f.len / 4, rows, fr, 0, 0.3, 2);
    f.box('metal', -0.15, f.len + 0.15, LOW, LOW + 0.75, -2.6, 0.22, GREY, true);
    clear(f, 0.02, f.len - 0.02, LOW + 0.75, e ? 26.2 : 26.1, f.len / (e ? 8 : 4), [], fr, -2.3, 0.3, 1.5);
    f.box('conc', 0, f.len, FLOOR - 1.5, FLOOR, -0.3, 0.12, L(rgb(150, 150, 146), 2.4, 0), true);
    for (let i = 0; i <= (e ? 5 : 1); i++) { // what holds the roof's edge: posts on the beam, slanting stays
      const u = e ? 0.6 + ((f.len - 1.2) * i) / 5 : 0.1 + i * (f.len - 0.2);
      f.box('metal', u - 0.14, u + 0.14, LOW + 0.75, 26.3, -0.3, -0.02, L(rgb(150, 146, 140)), true);
      k.detail(() => k.bar('metal', f.at(u, LOW + 1, -0.1), f.at(u, 26.1, e ? 4.5 : 4), 0.14, 0.16, L(rgb(150, 146, 140))));
    }
  }
  // the roof: pale sheet above, ribs and blue beams below, a rolled edge
  const P = (i: number, j: number, o = 0): V3 => at3(mix(rI[i], rO[i], j / 4), ROOF[j] + o), under: Look = { col: rgb(128, 134, 140), aux: [0.1, 0.42, 0] };
  for (let i = 0; i < N; i++)
    for (let j = 0; j < 4; j++) {
      const u = i * 11.5, v = j * 11;
      k.quad('metal', P(i, j), P(i, j + 1), P(i + 1, j + 1), P(i + 1, j), L(rgb(138, 141, 140), 0.6, 0), [[u, v], [u, v + 11], [u + 11.5, v + 11], [u + 11.5, v]]);
      k.quad('face', P(i + 1, j, -0.45), P(i + 1, j + 1, -0.45), P(i, j + 1, -0.45), P(i, j, -0.45), under, [[u + 3011.5, v], [u + 3011.5, v + 11], [u + 3000, v + 11], [u + 3000, v]]);
    }
  for (const [a, b] of [...Array.from({ length: N }, (_, i) => [P(i, 4, -0.2), P(i + 1, 4, -0.2)]), ...Array.from({ length: N }, (_, i) => [P(i, 0, -0.2), P(i + 1, 0, -0.2)]), ...[0, N].flatMap((i) => [0, 1, 2, 3].map((j) => [P(i, j, -0.2), P(i, j + 1, -0.2)]))] as V3[][]) k.bar('metal', a, b, 0.42, 0.62, L(rgb(128, 131, 131), 3, 0));
  const bl = L(rgb(58, 84, 132)), pale = L(rgb(198, 200, 198));
  for (let i = 0; i <= N; i++) for (let j = 0; j < 4; j++) k.bar('metal', P(i, j, -1.05), P(i, j + 1, -1.05), 0.2, 0.4, pale);
  k.detail(() => {
    for (let i = 0; i < N; i++) for (let j = 0; j < 4; j++) for (const t of [0.15, 0.5, 0.85]) { const m = (p: V3, q: V3): V3 => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t]; k.bar('metal', m(P(i, j, -0.75), P(i, j + 1, -0.75)), m(P(i + 1, j, -0.75), P(i + 1, j + 1, -0.75)), 0.1, 0.2, bl); }
    for (let i = 0; i < N; i++) for (const j of [1, 3]) { const a = P(i, j, -1.3), b = P(i + 1, j, -1.3), c: V3 = [(a[0] + b[0]) / 2, a[1] - 0.03, (a[2] + b[2]) / 2]; k.bar('lamp', [c[0] - 0.9, c[1], c[2]], [c[0] + 0.9, c[1], c[2]], 0.3, 0.06, { col: rgb(255, 250, 238) }); }
  });
  // ---- inside it: a polished floor, the shops and ticket windows along the block, screens over them, the crowd, the gates to the tracks
  for (let i = 0; i < N; i++)
    for (let j = 0; j < 3; j++) {
      const q = (a: number, b: number) => at3(mix(gI[i + a], gO[i + a], (j + b) / 3), FLOOR), deep = j === 1 ? 6 : 2.5;
      const uv = (v: V3): V2 => [1000 + (v[0] - 3900), v[2] - 300], A = q(0, 0), B = q(0, 1), C = q(1, 1), D = q(1, 0);
      k.quad('inn', A, B, C, D, I(rgb(184, 176, 166), deep, 0.16), [uv(A), uv(B), uv(C), uv(D)]);
    }
  const TR: Trade[] = ['bakery', 'cafe', 'bank', 'market', 'cafe', 'clothes', 'bakery', 'bank'], AD: [RGB, RGB][] = [[rgb(74, 52, 128), rgb(170, 70, 120)], [rgb(28, 74, 132), rgb(80, 150, 176)], [rgb(26, 28, 34), rgb(120, 90, 190)], [rgb(150, 54, 40), rgb(206, 150, 70)]];
  for (let i = 0; i < N; i++) {
    const f = new Face(k, gI[i], gI[i + 1]), w = f.len, near = i > 9;
    if (near) fitOut(k, f, 0.15, w - 0.15, FLOOR, FLOOR + 3.3, 0.02, [TR[i % 8]], i * 7 + 2);
    else f.rect('inn', 0, w, FLOOR, FLOOR + 3.3, 0.05, I(rgb(196, 176, 140), 3, 0.5));
    f.rect('inn', 0, w, FLOOR + 3.3, FLOOR + 4.3, 0.1, I(rgb(214, 214, 210), 3, 0.25)), f.rect('inn', 0, w, FLOOR + 4.3, FLOOR + 7.2, 0.2, I(rgb(20, 21, 25), 3));
    f.rect('inn', 0, w, FLOOR + 7.2, 24.2, 0.02, I(rgb(190, 191, 188), 5, 0.22)), f.box('inn', 0, w, FLOOR + 7.15, FLOOR + 7.35, 0, 1.6, I(rgb(216, 216, 212), 4, 0.1));
    k.detail(() => {
      for (let s = 0; s < 2; s++) { // the long screens over the shops, each with its picture in flat shapes
        const a = 0.15 + (s * w) / 2, b = a + w / 2 - 0.3, [c, e] = AD[(i * 2 + s * 3) % 4], y = FLOOR + 4.5;
        f.rect('face', a, b, y, y + 2.5, 0.23, { col: shade(c, 0.8), aux: [0.5, 0.75, 0] }), f.plate('face', [[a, y], [a + (b - a) * 0.5, y], [a + (b - a) * 0.8, y + 2.5], [a, y + 2.5]], 0.24, 0.24, { col: shade(e, 0.7), aux: [0.5, 0.75, 0] });
      }
      f.pane(0.1, w - 0.1, FLOOR + 7.35, FLOOR + 8.3, 1.6, 0.1, 1);
      if (i % 3 === 1) for (let t = 0; t < 5; t++) f.rect('face', 1 + t * 0.9, 1.6 + t * 0.9, FLOOR + 3.55, FLOOR + 4.05, 0.13, { col: [rgb(52, 84, 140), rgb(150, 60, 50), rgb(190, 150, 60), rgb(60, 110, 90), rgb(90, 70, 60)][t], aux: [0.3, 0.9, 0] });
    });
  }
  k.detail(() => {
    // boards of the trains, hung before the gates; the gates themselves; seats in rows; people
    for (const i of [3, 7, 11, 14]) {
      const f = new Face(k, mix(gI[i], gO[i], 0.62), mix(gI[i + 1], gO[i + 1], 0.62));
      for (const t of [1, -1]) {
        const g = t > 0 ? f : new Face(k, f.b, f.a), y = FLOOR + 5.2;
        g.box('metal', 1.5, 9, y - 0.1, y + 2.4, 0, 0.14, black, true), g.rect('face', 1.7, 8.8, y + 1.95, y + 2.3, 0.15, { col: rgb(30, 60, 120), aux: [0.4, 0.9, 0] });
        for (let r = 0; r < 7; r++) for (const [a, b, c] of [[1.9, 2.9, rgb(206, 190, 90)], [3.2, 4.8, rgb(110, 190, 120)], [5.1, 6.2, rgb(206, 190, 90)], [6.6, 8.5, rgb(200, 110, 80)]] as const) g.rect('face', a, b - ((r * 7) % 4) * 0.12, y + 0.05 + r * 0.26, y + 0.19 + r * 0.26, 0.15, { col: c, aux: [0.5, 1, 0] });
      }
      for (const u of [2, 8.5]) k.bar('metal', f.at(u, FLOOR + 7.5, 0), f.at(u, 25, 0), 0.06, 0.06, black);
    }
    for (let i = 1; i < N; i++) {
      const f = new Face(k, mix(gI[i], gO[i], 0.9), mix(gI[i + 1], gO[i + 1], 0.9)), b = new Face(k, f.b, f.a);
      b.box('inn', 0.3, b.len - 0.3, FLOOR + 2.7, FLOOR + 3.3, 0, 0.3, I(rgb(36, 60, 108), 2, 0.4)), b.rect('face', 0.8, 3.4, FLOOR + 2.8, FLOOR + 3.2, 0.32, { col: rgb(206, 166, 60), aux: [0.4, 0.9, 0] });
      for (let u = 0.9; u < b.len - 0.5; u += 1.9) b.box('inn', u - 0.12, u + 0.12, FLOOR, FLOOR + 1, -0.8, 0.8, I(rgb(170, 174, 176), 2));
      if (i % 2 && i > 6) for (let s = 0; s < 6; s++) { const u = 2 + s * 0.62; f.box('inn', u - 0.25, u + 0.25, FLOOR + 0.4, FLOOR + 0.46, -7, -6.5, I(rgb(70, 92, 120), 6)), f.box('inn', u - 0.25, u + 0.25, FLOOR + 0.46, FLOOR + 0.9, -7.05, -7, I(rgb(70, 92, 120), 6)); }
    }
    const C = [rgb(40, 44, 54), rgb(120, 104, 88), rgb(196, 190, 180), rgb(96, 44, 48), rgb(54, 72, 110), rgb(90, 100, 84)], H = [rgb(26, 22, 21), rgb(44, 33, 28), rgb(70, 52, 40)];
    // (who walks here is the street's own crowd: kta-core sim/aloft.rs; only those at the ticket machines and the seats stand for good)
    for (let i = 0; i < 5; i++) { const a = 9 + R() * 6.6, e = Math.floor(a), p = mix(mix(gI[e], gI[e + 1], a - e), mix(gO[e], gO[e + 1], a - e), 0.14 + R() * 0.72); guest(k, p[0], FLOOR, p[1], R() * 6.28, false, C[i % 6], H[i % 3], 4); }
  });
  for (let i = 1; i < N; i += 1) { const p = mix(gI[i], gO[i], 0.95); k.tube('metal', p[0], p[1], 0.3, FLOOR, 25.6, L(rgb(206, 207, 204)), 10); }
  // the names on the glass, east over the square and south-west towards 청파로
  for (const [f, u] of [[east, 18.3], [south[0], 4.6]] as const) f.letters('seoulstn_st_ko', u, 19.7, 2.5, { col: f === east ? blue : rgb(196, 200, 204), side: rgb(60, 70, 110), d: 0.2, t: 0.25, day: 0.1, night: 1.3 }), f.letters('seoulstn_st_en', u, 18, 1.15, { col: f === east ? blue : rgb(196, 200, 204), side: rgb(60, 70, 110), d: 0.2, t: 0.2, day: 0.1, night: 1.3 });
  // ---- the doors to the square: three steps, a glass roof on slanting posts, two lit frames
  {
    const f = east, u0 = 13, u1 = 31, y = FLOOR;
    for (let i = 0; i < 3; i++) f.box('stone', 2, f.len - 1, DECK - 0.3, y - i * 0.2, 0.1, 5.4 + i * 0.36, TILE);
    for (const [a, b, g, t] of [[u0 + 1.3, 21.6, rgb(206, 172, 62), 'seoulstn_st_out'], [22.4, u1 - 1.3, rgb(38, 66, 126), 'seoulstn_st_in']] as const) {
      f.box('metal', a, b, y, y + 5.1, -0.5, 1.6, L(rgb(92, 110, 112), 1.3, 0)), f.glass(a + 0.3, b - 0.3, y + 3.3, y + 4.8, 1.62, { nu: 5, nv: 1, col: TEAL, line: 0.04, use: 3 });
      f.box('lamp', a, b, y + 5.1, y + 5.2, 1.5, 1.68, { col: rgb(120, 140, 230) });
      f.box('face', a + 0.3, b - 0.3, y + 2.55, y + 3.15, 1.6, 1.8, { col: g, aux: [0.25, 1, 0] }), f.letters(t, (a + b) / 2, y + 2.68, 0.34, { col: a < 20 ? rgb(40, 38, 34) : rgb(222, 224, 226), d: 1.81, t: 0.02, day: 0.3, night: 1.2 });
      f.rect('inn', a + 0.3, b - 0.3, y, y + 2.5, 1.61, I(rgb(70, 74, 74), 2, 0.3));
      k.detail(() => { for (const u of every(a + 1.1, b - 1.1, 3)) door(k, f, u - 0.9, u + 0.9, y, y + 2.45, 1.64, { leaves: 2, col: rgb(150, 154, 156) }); });
    }
    const e = L(rgb(198, 201, 201));
    for (const u of [u0, 22, u1]) for (const s of [-1, 1]) k.bar('metal', f.at(u, y, 2.2), f.at(u + s * 0.25, y + 5.9, 4.6), 0.26, 0.26, e);
    for (const u of every(u0 - 0.6, u1 + 0.6, 12)) k.bar('metal', f.at(u, y + 6.2, 0.1), f.at(u, y + 6.35, 7.2), 0.1, 0.2, e);
    for (const d of [0.4, 4.6, 7.2]) k.bar('metal', f.at(u0 - 0.8, y + 6.3, d), f.at(u1 + 0.8, y + 6.3, d), 0.22, 0.22, e);
    for (const s of [1, -1]) { const q = [f.at(u0 - 0.8, y + 6.5, 7.4), f.at(u1 + 0.8, y + 6.5, 7.4), f.at(u1 + 0.8, y + 6.4, 0), f.at(u0 - 0.8, y + 6.4, 0)]; if (s < 0) q.reverse(); k.quad('pane', q[0], q[1], q[2], q[3], { col: [1, 1, 1], aux: [0.35, 1.2, 0] }); }
    f.wash(u0, u1, y + 5, y, 1.7, rgb(120, 110, 90)), camera(k, f, u0 - 0.4, y + 4.4), notice(k, f, 11.5, y + 1.3, 0.9, 1.3, 0.1);
    for (const u of [5, 8.4, 34.4]) k.detail(() => { f.box('metal', u - 0.6, u + 0.6, y, y + 1.9, 0.3, 0.9, L(rgb(44, 70, 120)), true), f.rect('face', u - 0.45, u + 0.45, y + 0.9, y + 1.6, 0.92, { col: rgb(120, 160, 190), aux: [0.4, 0.8, 0] }); }); // ticket machines
  }
}

const box = (k: Kit, x0: number, x1: number, z0: number, z1: number, y0: number, y1: number, l: Look, m: 'metal' | 'conc' | 'stone' = 'metal') => k.block(m, [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], y0, y1, l);
/** Cars standing in a row along x, now and then one. */
function parked(k: Kit, x0: number, x1: number, z: number, y: number, R: () => number) {
  const C = [rgb(176, 178, 180), rgb(40, 42, 46), rgb(120, 124, 130), rgb(190, 188, 182), rgb(60, 74, 100), rgb(96, 44, 42)];
  k.detail(() => {
    for (let x = x0; x < x1; x += 2.6) {
      k.cap('metal', [[x - 0.05, z - 2.6], [x + 0.05, z - 2.6], [x + 0.05, z + 2.6], [x - 0.05, z + 2.6]], y + 0.02, L(rgb(176, 176, 170)));
      if (R() < 0.4) continue;
      const q = L(C[Math.floor(R() * 6)]); box(k, x + 0.4, x + 2.2, z - 2.2, z + 2.2, y + 0.25, y + 0.85, q), box(k, x + 0.5, x + 2.1, z - 1.2, z + 1.3, y + 0.85, y + 1.45, L(rgb(36, 40, 44)));
    }
  });
}

/** The block of shops with the round corner. */
export function mall(k: Kit) {
  const R = rng(406);
  // ---- the block of shops: glass over an open storey, a round corner, a grey band and the gear of the roof
  const c: V2 = [4048.3, 265.2], r = 15.1, TOP = 23.1, LO = 9.95, BAND = 21.75, turn = (a: number, q = r): V2 => [c[0] + Math.cos(a) * q, c[1] + Math.sin(a) * q], A0 = 0.8797, A1 = -2.645, drum = Array.from({ length: 23 }, (_, i) => turn(A0 + ((A1 - A0) * i) / 22));
  const ring: V2[] = [[4060.3, 314.6], [4058, 309], ...drum, [3924.6, 258], [3925, 320], ...gI.slice(1, N)];
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length], f = new Face(k, a, b);
    if (i > 24) return f.rect('metal', 0, f.len, i === 25 ? -2.5 : 22, TOP, 0, i === 25 ? GREY : PANEL);
    const w = f.len, n = Math.max(1, Math.round(w / 2.7));
    if (i === 24) { f.rect('metal', 0, w, LO - 1.4, TOP, 0, PANEL); for (let y = 12; y < 21; y += 3.4) for (const u of every(3, w - 3, 16, true)) f.glass(u - 1.6, u + 1.6, y, y + 1.4, 0.02, { nu: 2, nv: 1, col: rgb(54, 66, 72), line: 0.05 }); return; }
    // (the glass goes by storeys so that each has its own rooms; the long side is one sheet with the tower's reflection in it)
    for (let j = 0; j < 4; j++) { const y = LO + ((BAND - LO) * j) / 4; f.glass(0, w, y, y + (BAND - LO) / 4, 0, { nu: n, nv: 1, col: shade(TEAL, 0.86 + R() * 0.2 - (j === 3 ? 0.1 : 0)), line: 0.035, use: 0 }); }
    f.box('metal', -0.06, w + 0.06, BAND, TOP, -0.3, 0.28, PANEL), f.box('metal', -0.04, w + 0.04, LO - 0.35, LO, -0.3, 0.16, L(rgb(84, 92, 94), 2.7, 0));
    if (i % 3 === 0) k.detail(() => coping(k, f, TOP, { in: 0.35, out: 0.34, col: rgb(150, 154, 158) }));
  });
  k.roof('metal', ring, TOP, 1.5, 0.35, PANEL, L(rgb(116, 116, 110), 5, 2.5));
  const roofY = TOP - 1.5;
  // planted strips, the plant wall, the white box and the sign of brick-like tiles with the name
  for (const [x0, x1, z0, z1, g] of [[3926.5, 3944, 261, 315, rgb(112, 100, 76)], [4023, 4050, 263, 311, rgb(116, 104, 80)]] as const) k.cap('conc', [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], roofY + 0.03, L(g));
  k.cap('conc', drum.map((p) => mix(p, c, 0.09)), roofY + 0.04, L(rgb(92, 116, 78)));
  box(k, 4036, 4052, 262, 304, roofY, 29.2, PANEL), box(k, 4041, 4057, 303.8, 313, roofY, 31.4, L(rgb(186, 188, 186), 2.2, 1.5)), box(k, 4053.6, 4057.7, 282.1, 294.3, TOP - 0.9, 29.9, L(rgb(182, 170, 156), 0.9, 0.22), 'stone');
  const sg = new Face(k, [4057.7, 294.3], [4057.7, 282.1]);
  sg.letters('seoulstn_st_ko', 6.1, 26.35, 2.55, { col: blue, side: rgb(44, 54, 90), d: 0.12, t: 0.3, day: 0.08, night: 1.25, wide: 1.25 }), sg.letters('seoulstn_st_en', 6.1, 24.35, 1.2, { col: blue, side: rgb(44, 54, 90), d: 0.12, t: 0.2, day: 0.08, night: 1.25 });
  k.detail(() => {
    for (let i = 0; i < 5; i++) { const x = 4044 + (i % 3) * 3; k.tube('metal', x, 306 + i * 1.3, 0.5, 31.4, 32 + (i % 2) * 0.4, L(STEEL), 12); } // cowls
    for (let i = 0; i < 9; i++) box(k, 3955 + i * 6, 3958 + i * 6, 305, 307, roofY, roofY + 1.7, L(rgb(186, 188, 186), 0.18, 0));
    rail(new Face(k, [4052.5, 302], [4052.5, 262]), 0, 40, 29.2, -0.2, 1.1, L(STEEL), 2.5);
  });
  for (const z of [267, 278, 289]) parked(k, 3949, 4020, z, roofY, R);
  // the outlet's red name on the round corner, the smaller lit one of the arcade
  round(k, 'LATTE OUTLET', 'black', c, r + 0.12, -0.22, 19.55, 1.5, (q) => (q === ' ' ? 0.45 : q === 'L' || q === 'E' ? 0.66 : 0.78), { col: rgb(158, 36, 40) });
  new Face(k, turn(0.62, r + 0.1), turn(0.2, r + 0.1)).letters('seoulstn_st_mall', 3.1, 13.9, 0.55, { col: rgb(232, 214, 158), d: 0.1, t: 0.06, day: 0.5, night: 1.3 });
  // below it: columns, a dark soffit with lamps, the way in and the shops of the deck
  const back: V2[] = [[4053.5, 311], [4051.6, 306], [4051.6, 281], [4055.2, 274], [4056.4, 264], [4052, 256], [4044, 253.4], [4035.4, 257.6]];
  k.cap('metal', [...ring.slice(0, 25), [4030, 258], [4030, 312]], LO - 0.3, L(rgb(70, 74, 76), 1.5, 1.5), true);
  const SHOP: Trade[][] = [['clothes'], ['clothes', 'beauty', 'cafe', 'clothes'], ['cafe'], ['lobby'], ['lobby'], ['bakery'], ['books']];
  back.slice(0, -1).forEach((a, i) => {
    const f = new Face(k, a, back[i + 1]), Y = DECK, y1 = Y + 3.6, w = f.len;
    fitOut(k, f, 0.2, w - 0.2, Y, y1, 0, SHOP[i], i * 5 + 1), f.box('metal', 0, w, y1, LO - 0.3, -0.2, 0.3, black), f.box('metal', 0, w, Y, Y + 0.12, -0.1, 0.06, black);
    for (const u of every(0.1, w - 0.1, Math.max(1, Math.round(w / 2)))) f.box('metal', u - 0.05, u + 0.05, Y, y1, -0.05, 0.1, black);
    k.detail(() => {
      door(k, f, w / 2 - 0.95, w / 2 + 0.95, Y, Y + 2.5, 0.02, { leaves: 2, col: rgb(60, 62, 64) });
      for (const u of every(1, w - 1, Math.max(1, Math.round(w / 3)), true)) f.box('lamp', u - 0.14, u + 0.14, LO - 0.36, LO - 0.31, 2.2, 2.48, { col: rgb(255, 238, 206) }, true);
      if (i === 1) { f.letters('seoulstn_st_cafe', 5, y1 + 0.3, 0.5, { col: rgb(214, 206, 190), d: 0.31, t: 0.05, day: 0.4, night: 1.2 }), f.letters('seoulstn_st_mart', 17, y1 + 0.28, 0.6, { col: rgb(196, 70, 62), d: 0.31, t: 0.05, day: 0.3, night: 1.2 }); }
      if (i === 3) f.letters('seoulstn_st_out2', w / 2, y1 + 0.3, 0.62, { col: rgb(226, 222, 214), d: 0.31, t: 0.05, day: 0.4, night: 1.2 });
    });
  });
  for (const p of [...[0.72, 0.28, -0.2, -0.7, -1.2, -1.75, -2.25].map((a) => turn(a, r - 1)), ...every(281, 308, 4).map((z) => [4057, z] as V2)]) k.tube('metal', p[0], p[1], 0.62, DECK, LO - 0.3, L(rgb(146, 150, 152), 0, 1.3), 16), k.detail(() => k.tube('metal', p[0], p[1], 0.68, DECK, DECK + 0.25, L(rgb(96, 98, 100)), 16));
  k.detail(() => { // tall boards with the season's goods between the columns
    for (const z of [283.5, 297.5, 304]) { const f = new Face(k, [4057.9, z + 1], [4057.9, z - 1]); f.box('face', 0, 2, DECK + 0.2, DECK + 3.1, -0.15, 0, { col: rgb(96, 128, 168), aux: [0.25, 0.8, 0] }, true), f.rect('face', 0.3, 1.7, DECK + 0.6, DECK + 2, 0.01, { col: rgb(206, 196, 186), aux: [0.25, 0.8, 0] }); }
  });
}

/** The northern block, over the old station's yard. */
export function north(k: Kit) {
  const R = rng(407);
  // ---- the northern block over the old station's yard: darker glass, a frame of concrete at its end, cars on its roof
  {
    const X = 4034.6, H = 22, e = new Face(k, [X, 241], [X, 192.9]), dk = rgb(34, 46, 48), nr: V2[] = [[X, 242.5], [X, 183], [3924.6, 178.5], [3924.6, 242.5]];
    for (let j = 0; j < 5; j++) e.glass(0, e.len, 9 + (j * 12.6) / 5, 9 + ((j + 1) * 12.6) / 5, 0, { nu: 18, nv: 1, col: shade(dk, 0.85 + R() * 0.35), line: 0.04, use: 2 });
    e.box('metal', 0, e.len, 21.6, H + 0.2, -0.3, 0.15, black), e.box('metal', 0, e.len, 8.6, 9, -0.3, 0.15, black);
    const t = new Face(k, [X, 192.9], [X, 183]), cc = L(rgb(150, 151, 148), 2.4, 3.1); // the open stair in its concrete frame
    for (let j = 0; j < 6; j++) t.box('conc', 0, t.len, 6 + j * 3.1, 6.5 + j * 3.1, -3, 0.1, cc), j < 5 && t.rect('metal', 0.4, t.len - 0.4, 6.5 + j * 3.1, 9.1 + j * 3.1, -2.6, L(rgb(62, 66, 68), 0.9, 0));
    for (const u of [0.2, 4.95, 9.7]) t.box('conc', u - 0.2, u + 0.2, -0.5, 22.2, -0.4, 0.14, cc);
    k.detail(() => { for (let j = 0; j < 5; j++) rail(t, 0.4, 9.5, 6.5 + j * 3.1, -0.1, 1, L(STEEL), 1.2); });
    for (const [a, b] of [[nr[1], nr[2]], [nr[2], nr[3]], [nr[3], nr[0]]] as const) { const f = new Face(k, a, b); f.rect('metal', 0, f.len, -2.5, H, 0, PANEL); }
    k.roof('metal', nr, H + 0.25, 1, 0.3, PANEL, L(rgb(118, 118, 114), 5, 2.5));
    // the grey wall that joins both, its bridge
    const g = new Face(k, [4036.4, 258], [4036.4, 241]); g.rect('metal', 0, g.len, 7.6, 22.4, 0, PANEL), g.box('metal', 0, g.len, 22.4, 22.9, -0.4, 0.1, PANEL), k.cap('metal', [[4036.4, 258], [4036.4, 241], [4031, 241], [4031, 258]], 22.4, PANEL), k.cap('metal', [[4036.4, 258], [4036.4, 241], [4030, 241], [4030, 258]], 7.6, GREY, true);
    box(k, 3985, 4014, 196, 212, 21.2, 23.9, PANEL), box(k, 4020, 4029, 199, 205, 21.2, 24.4, PANEL);
    // the shops under it, by name
    const s = new Face(k, [4029, 241], [4029, 190]);
    fitOut(k, s, 0, s.len, DECK, 8.5, 0, ['cafe', 'bakery', 'cafe', 'bank', 'cafe', 'market', 'cafe'], 4), k.cap('metal', [[X, 241], [X, 183], [4029, 183], [4029, 241]], 8.6, GREY, true);
    for (const u of every(0, s.len, 17)) s.box('metal', u - 0.05, u + 0.05, DECK, 8.5, -0.05, 0.1, black);
    for (const u of every(0.5, e.len - 0.5, 8)) { const p = e.xz(u, -0.5); k.tube('conc', p[0], p[1], 0.4, DECK, 8.6, L(rgb(120, 122, 122)), 12); }
    e.letters('seoulstn_st_mart', 35, 19.3, 1.25, { col: rgb(168, 44, 44), d: 0.1, t: 0.12, day: 0.15, night: 1.2 }), e.letters('seoulstn_st_plex', 42.3, 19.35, 1.15, { col: rgb(214, 216, 216), d: 0.1, t: 0.12, day: 0.25, night: 1.2 });
    k.detail(() => { [['seoulstn_st_hair', 14, 17.1], ['seoulstn_st_meal', 5, 14.5], ['seoulstn_st_pork', 15, 14.1], ['seoulstn_st_rice', 24, 13.7], ['seoulstn_st_burger', 15, 9.5], ['seoulstn_st_noodle', 6, 9.5]].forEach(([id, u, y]) => e.letters(id as never, u as number, y as number, 0.62, { col: rgb(222, 218, 206), d: 0.08, t: 0.06, day: 0.4, night: 1.3 })); });
    for (const z of [188, 217, 230]) parked(k, 3944, 4027, z, 21.25, R);
  }
}

/** The deck before them. */
export function deckOf(k: Kit) {
  const R = rng(408), T = landFrom(KTX_ON);
  // ---- the deck before them, its walls, its stairs to the square
  const S1: [V2, V2] = [[4096, 280.5], [4096, 267.5]], S2: [V2, V2] = [[4106.4, 311.2], [4102.4, 302.2]], S3: [V2, V2] = [[4079, 233], [4079, 222]];
  const deck: V2[] = [[4029, 205], [4066, 205], [4066, 238], [4062.5, 243], [4064, 262], [4072, 267.1], [4083, 267.1], [4083, 281], [4083.6, 300], [4091, 303.6], [4095.2, 313.5], [4090.3, 318], [4086.6, 321], [4092.7, 328.9], [4091, 334.3], [4098, 335.6], [4118, 334.8], [4117.8, 339.4], [4083.3, 364.6], [4069.5, 373.7], [4052, 372], [4060, 315], [4050, 309], [4050, 282], [4036, 258], [4029, 241]];
  k.cap('stone', deck, DECK, TILE);
  deck.slice(0, 17).forEach((a, i) => { const b = deck[i + 1], f = new Face(k, b, a); const g = Math.min(T(...a), T(...b)) - 0.5, shop = i === 3 ? { u0: 2.4, u1: 11, y0: -0.2, y1: 2.9 } : i === 5 ? { u0: 5.6, u1: 10.7, y0: -0.1, y1: 2.9 } : null; if (i < 13) f.wall('conc', 0, f.len, g, DECK, shop ? [shop] : [], BEIGE), f.box('stone', 0, f.len, DECK - 0.25, DECK + 0.02, -0.3, 0.06, TILE);
    if (i !== 13) return;
    // (here the way down to the cars under the deck goes in)
    const y = T(...a) - 0.3; f.rect('conc', 0, f.len, 3.3, DECK, 0, BEIGE), f.rect('conc', 0, 0.5, y, 3.3, 0, BEIGE), f.rect('conc', f.len - 0.5, f.len, y, 3.3, 0, BEIGE), f.reveal('conc', { u0: 0.5, u1: f.len - 0.5, y0: y, y1: 3.3 }, 4, L(rgb(96, 94, 90), 2, 1)), f.rect('conc', 0.5, f.len - 0.5, y, 3.3, -4, L(rgb(22, 22, 24)));
    k.detail(() => { f.box('face', 0.6, f.len - 0.6, 2.7, 2.95, -0.1, 0.1, { col: rgb(196, 156, 58), aux: [0.1, 0.6, 0] }), f.box('lamp', f.len / 2 - 0.6, f.len / 2 + 0.6, 3.2, 3.27, -2, -1.8, { col: rgb(255, 244, 220) }); });
  });
  k.detail(() => { // darker tiles here and there, the yellow line for the blind
    for (let i = 0; i < 90; i++) { const x = 4062 + Math.floor((R() * 24) / 0.6) * 0.6, z = 283 + Math.floor((R() * 45) / 0.6) * 0.6; if (x > 4059 + Math.max(0, z - 300) * 0.55 + 6 && x < 4082 + Math.min(4, Math.max(0, z - 300) * 0.3)) k.cap('stone', [[x, z], [x + 0.6, z], [x + 0.6, z + 0.6], [x, z + 0.6]], DECK + 0.006, L(shade(rgb(112, 112, 110), 0.8 + R() * 0.3))); }
    const yel = L(rgb(178, 142, 62), 0.3, 0.3); for (const [a, b] of [[[4082.6, 274], [4070, 300]], [[4070, 300], [4076, 322]], [[4070, 300], [4093.4, 309.4]]] as [V2, V2][]) { const f = new Face(k, a, b); k.quad('stone', f.at(0, DECK + 0.01, 0.15), f.at(f.len, DECK + 0.01, 0.15), f.at(f.len, DECK + 0.01, -0.15), f.at(0, DECK + 0.01, -0.15), yel); }
  });
  stairway(k, S1[0], S1[1], 13, T(4096, 274), DECK, T, { rails: [6.5] }), stairway(k, S2[0], S2[1], 11.8, T(4104.4, 306.7), DECK, T, { rails: [4.9] }), stairway(k, S3[0], S3[1], 13, T(4079, 227), DECK, T, { rails: [5.5] });
  for (const e of [0, 1]) { const o = e * 1.7; escalator(k, [4100.9 - o * 0.42, T(4101, 299), 299.6 - o * 0.9], [4088 - o * 0.42, DECK, 305.6 - o * 0.9]); }
  for (const e of [0, 1]) { const o = e * 1.7; escalator(k, [4077 - o * 0.42, T(4077, 250), 250.2 + o * 0.9], [4063.6 - o * 0.42, DECK, 256.4 + o * 0.9]); }
  // the slope of shrubs and pines between the two stairs, held by a low wall
  {
    const q: V2[] = [[4083.2, 281.8], [4096.5, 281.8], [4100, 297.5], [4083.6, 299.8]], y = (x: number) => DECK - 0.1 + ((x - 4083.2) / 14) * (T(4097, 290) + 1.1 - DECK), V = (p: V2): V3 => [p[0], y(p[0]), p[1]];
    k.quad('conc', V(q[3]), V(q[2]), V(q[1]), V(q[0]), L(rgb(74, 66, 50)));
    for (const [a, b] of [[q[2], q[1]], [q[3], q[2]]] as const) { const f = new Face(k, a, b); k.quad('conc', f.at(0, -1, 0), f.at(f.len, -1, 0), f.at(f.len, y(b[0]) + 0.25, 0), f.at(0, y(a[0]) + 0.25, 0), BEIGE), k.bar('stone', f.at(0, y(a[0]) + 0.25, -0.15), f.at(f.len, y(b[0]) + 0.25, -0.15), 0.4, 0.1, TILE); }
    for (let i = 0; i < 7; i++) { const x = 4086 + (i % 3) * 4.4 + R(), z = 284.5 + i * 2.1; k.pine(x, y(x) - 0.2, z, 5.2 + R() * 1.6, 700 + i); }
    k.detail(() => { for (let i = 0; i < 46; i++) { const x = 4084.5 + R() * 11, z = 283 + R() * 14.6; k.shrub(x, y(x) - 0.1, z, 0.55 + R() * 0.4, 800 + i); } });
  }
  // the green yard north-east of the northern block: beds, trees
  for (let i = 0; i < 5; i++) tree(k, 4042 + (i % 3) * 8, DECK, 209 + i * 5.5, 6 + R() * 1.5, 30 + i);
  k.detail(() => { const f = new Face(k, [4060, 240], [4060, 206]); for (let i = 0; i < 4; i++) planter(k, f, 2 + i * 8, 7.5 + i * 8, -3, -1.6, DECK, 0.45, L(rgb(150, 148, 142), 1.2, 0), 60 + i * 9), bench(k, f, 3 + i * 8, 5.4 + i * 8, -4, DECK); });
  // rails of glass and steel round the deck, lamps, flags, the blue post, the white lounge
  k.detail(() => {
    for (const i of [0, 1, 2, 3, 8, 10, 11, 12, 13, 14, 15]) { const f = new Face(k, deck[i + 1], deck[i]); rail(f, 0, f.len, DECK, i === 1 ? -0.1 : 0.1, 1.1, L(STEEL), 1.4); }
    for (const [x, z] of [[4081, 283], [4080, 297], [4094, 318], [4064, 222], [4083.4, 266.4], [4070, 330]]) { k.tube('metal', x, z, 0.08, DECK, DECK + 4, L(rgb(168, 170, 168)), 8), k.tube('lamp', x, z, 0.2, DECK + 4, DECK + 4.45, { col: rgb(255, 240, 210) }, 10), k.tube('metal', x, z, 0.3, DECK + 4.45, DECK + 4.52, L(rgb(150, 152, 150)), 10); }
    for (const [i, g] of [rgb(206, 208, 206), rgb(38, 92, 66), rgb(60, 84, 140)].entries()) { const x = 4079, z = 287.5 + i * 2; k.tube('metal', x, z, 0.06, DECK, 15.2, L(rgb(202, 204, 204)), 8); const f = new Face(k, [x, z], [x + 1, z - 0.55]); for (const s of [0, 1]) { const h = s ? new Face(k, f.b, f.a) : f; h.part(s ? -0.8 : 0, h.len + (s ? 0 : 0.8)).rect('metal', 0, 1.9, 13.6, 14.9, 0.01, L(g)); } }
  });
  { const f = new Face(k, [4069, 286.5], [4069, 285.1]); f.box('face', 0, 1.4, DECK, 14.5, -1.4, 0, { col: rgb(44, 88, 148), aux: [0.15, 0.5, 0] }, true), f.letters('seoulstn_st_ko', 0.7, 12.9, 0.95, { col: rgb(218, 220, 222), d: 0.02, t: 0.05, down: 1.15, day: 0.3, night: 1.2 }); }
  { const b: V2[] = [[4083.6, 332], [4087, 326.6], [4090.3, 328.8], [4086.9, 334.2]]; for (const f of k.faces(b)) f.rect('metal', 0, f.len, DECK, DECK + 3.9, 0, L(rgb(200, 201, 198), 1.5, 1.3)), f.len > 5 && (f.box('metal', 1, f.len - 1, DECK + 0.2, DECK + 2.9, -0.1, 0.05, black), f.glass(1.1, f.len - 1.1, DECK + 0.3, DECK + 2.8, 0.07, { nu: 3, nv: 1, col: rgb(60, 72, 78), line: 0.04, use: 2 }), f.letters('seoulstn_st_lounge', f.len / 2, DECK + 3.15, 0.45, { col: blue, d: 0.03, t: 0.05, night: 1.1 })); k.cap('metal', b, DECK + 3.9, L(rgb(190, 191, 188), 1.5, 1.5)); }
  // the white roof of round beams over the moving stairs from the subway
  {
    const q: V2[] = [[4063.4, 249], [4072.4, 244.6], [4076.4, 252.8], [4067.4, 257.2]], w = L(rgb(206, 208, 206)), y = 8.9;
    for (const [i, h] of [[0, DECK], [1, T(4072, 245)], [2, T(4076, 252)], [3, DECK]] as const) { const p = mix(q[i], q[(i + 2) % 4], 0.14); k.tube('metal', p[0], p[1], 0.26, h, y - 0.2, w, 14); }
    for (let i = 0; i <= 8; i++) { const a = mix(q[0], q[1], i / 8), b = mix(q[3], q[2], i / 8), e = at3(mix(a, b, -0.03), y + 0.2), g = at3(mix(a, b, 1.03), y + 0.2); k.bar('metal', e, g, 0.34, 0.34, w); }
    for (const t of [0.14, 0.86]) k.bar('metal', at3(mix(q[0], q[3], t), y - 0.18), at3(mix(q[1], q[2], t), y - 0.18), 0.4, 0.4, w);
    for (let i = 0; i < 4; i++) { const a = mix(q[0], q[1], i / 4), b = mix(q[0], q[1], (i + 0.97) / 4), cc = mix(q[3], q[2], (i + 0.97) / 4), d = mix(q[3], q[2], i / 4); for (const s of [0, 1]) { const g = [at3(a, y + 0.62), at3(d, y + 0.62), at3(cc, y + 0.62), at3(b, y + 0.62)]; if (s) g.reverse(); k.quad('pane', g[0], g[1], g[2], g[3], { col: [1, 1, 1], aux: [0.3, 1.2, 0] }); } }
    for (const [a, b] of [[q[0], q[1]], [q[3], q[2]]] as const) k.bar('metal', at3(a, y + 0.55), at3(b, y + 0.55), 0.12, 0.14, L(rgb(140, 146, 146)));
  }
  // the kiosk under the deck that faces the round roof, grilles beside it
  {
    const f = new Face(k, [4083, 267.1], [4072, 267.1]), g = new Face(k, [4064, 262], [4062.5, 243]), l = L(rgb(150, 142, 130), 1.5, 0);
    for (const u of [0.5, 2.9]) k.detail(() => f.box('metal', u, u + 1.9, 0.9, 2, 0, 0.06, L(rgb(70, 72, 74), 0, 0.14)));
    g.box('conc', 2, 17.5, 3.4, 4.6, 0, 0.5, l), fitOut(k, g, 2.4, 11, -0.2, 2.9, -0.05, ['cafe'], 3), fitOut(k, f, 5.6, 10.7, -0.1, 2.9, -0.05, ['market'], 5), f.box('face', 5.6, 10.7, 2.9, 3.75, 0, 0.5, { col: rgb(112, 62, 140), aux: [0.15, 0.85, 0] }), f.letters('seoulstn_st_cvs', 8.1, 3.05, 0.55, { col: rgb(226, 228, 222), d: 0.51, t: 0.04, day: 0.3, night: 1.2 }), f.box('metal', 5.6, 10.7, 2.5, 2.9, 0, 0.9, L(rgb(140, 84, 60), 0.3, 0), true), g.box('face', 2.4, 11, 2.9, 3.75, 0.1, 0.6, { col: rgb(70, 58, 50), aux: [0.15, 0.85, 0] }), g.letters('seoulstn_st_cafe', 6.7, 3.05, 0.55, { col: rgb(226, 228, 222), d: 0.61, t: 0.04, day: 0.3, night: 1.2 });
    pipe(k, g, 1.2, -0.3, DECK - 0.3);
  }
  // behind and below: the walls over the tracks
  for (const f of k.faces([[3908.5, 246], [3924, 246], [3924, 357], [3908.5, 357]])) f.rect('conc', 0, f.len, -3, FLOOR - 0.1, 0, L(rgb(140, 140, 134), 3, 1.5));
  k.cap('conc', [[3908.5, 246], [3925, 246], [3925, 320], [3911, 352]], FLOOR - 0.1, L(rgb(132, 132, 126), 2, 2));
}
