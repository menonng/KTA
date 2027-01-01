// 진관사 일주문: two round red posts in one line under a tiled roof, every timber of it painted, after the photograph of 2021 (docs/districts/eunpyeong.md, 8).
import { Face, rgb, rng, shade, type Kit, type V2, type V3 } from '../../kit';
import { ball } from '../../indoors';
import { facing, leaf, roof, type Wing } from './hanok';
import { L } from './parts';

const C: V2 = [1751.2, -9036.5], ALONG: V2 = [0.8, -0.6], GREEN = rgb(44, 84, 72), RED = rgb(96, 36, 30), SKY = rgb(70, 110, 124), GOLD = rgb(176, 138, 62);
export function templeGate(k: Kit) {
  const yaw = Math.atan2(ALONG[1], ALONG[0]), at = (u: number, v: number, y: number): V3 => [C[0] + ALONG[0] * u - ALONG[1] * v, y, C[1] + ALONG[1] * u + ALONG[0] * v], post = L(RED), g = L(GREEN), R = rng(17);
  const beam = (u0: number, u1: number, v: number, y0: number, y1: number, w: number, l = g) => k.bar('metal', at(u0, v, (y0 + y1) / 2), at(u1, v, (y0 + y1) / 2), w, y1 - y0, l);
  for (const u of [-2.6, 2.6]) {
    const p = at(u, 0, 0);
    k.box('stone', p[0], -0.6, p[2], 0.75, 0.95, 0.75, -yaw, L(rgb(150, 148, 142), 1.6, 0));
    k.tube('metal', p[0], p[2], 0.34, 0.35, 5.3, post, 18), k.tube('metal', p[0], p[2], 0.37, 4.6, 5.3, g, 18), k.tube('metal', p[0], p[2], 0.42, 0.35, 0.75, L(shade(RED, 0.8)), 18);
    // the braces before and behind each post
    for (const v of [-0.62, 0.62]) k.box('metal', at(u, v, 0)[0], 0.35, at(u, v, 0)[2], 0.13, 4.2, 0.13, -yaw, post), k.bar('metal', at(u, v, 4.5), at(u, 0, 4.7), 0.24, 0.3, g);
  }
  // beams: two across between the posts, a painted board with the name, tier on tier of brackets that step out
  beam(-3.2, 3.2, 0, 4.5, 4.95, 0.34), beam(-3.4, 3.4, 0, 5.25, 5.65, 0.42), beam(-2.3, 2.3, 0, 4.98, 5.22, 0.12, L(rgb(122, 52, 40)));
  for (let t = 0; t < 4; t++) for (const e of [-1, 1]) {
    const v = e * (0.3 + t * 0.34), y = 5.65 + t * 0.3;
    beam(-3.3 - t * 0.2, 3.3 + t * 0.2, v, y + 0.14, y + 0.28, 0.14, L(t % 2 ? SKY : GREEN));
    k.detail(() => { for (let i = 0; i < 11; i++) { const u = -3.1 + i * 0.62; k.bar('metal', at(u, 0, y + 0.04), at(u, v + e * 0.34, y + 0.1), 0.13, 0.17, L([GREEN, RED, SKY][(i + t) % 3])); const q = at(u, v + e * 0.35, y + 0.1); facing(k, 'face', [[q[0] - ALONG[0] * 0.065, q[1] - 0.085, q[2] - ALONG[1] * 0.065], [q[0] + ALONG[0] * 0.065, q[1] - 0.085, q[2] + ALONG[1] * 0.065], [q[0] + ALONG[0] * 0.065, q[1] + 0.085, q[2] + ALONG[1] * 0.065], [q[0] - ALONG[0] * 0.065, q[1] + 0.085, q[2] - ALONG[1] * 0.065]], [-ALONG[1] * e, 0, ALONG[0] * e], { col: rgb(184, 172, 140), aux: [0.02, 0, 0] }); } });
  }
  for (const e of [-1, 1]) { const a = at(-3.1 * e, 0.24 * e, 0), b = at(3.1 * e, 0.24 * e, 0), f = new Face(k, [a[0], a[2]], [b[0], b[2]]); leaf(f, 'eunpyeong_dancheong', 0, 6.2, 4.52, 4.94, 0.02, 0, 4), leaf(f, 'eunpyeong_dancheong', 0, 6.2, 5.27, 5.63, 0.06, 0, 4); }
  // (boards behind the brackets and over them: no sky through the roof)
  for (const e of [-1, 1]) facing(k, 'metal', [at(-3.3, e * 0.3, 5.6), at(3.3, e * 0.3, 5.6), at(3.3, e * 1.35, 6.95), at(-3.3, e * 1.35, 6.95)], [-ALONG[1] * e, -1, ALONG[0] * e], L(rgb(58, 44, 38)));
  facing(k, 'metal', [at(-3.7, -1.55, 7.02), at(3.7, -1.55, 7.02), at(3.7, 1.55, 7.02), at(-3.7, 1.55, 7.02)], [0, -1, 0], L(rgb(44, 72, 62)));
  const w: Wing = { x: C[0], z: C[1], a: 3.7, b: 1.55, yaw, open: 0 };
  roof(k, w, 6.75, 2.15, { out: 1.25, lift: 0.6, gable: 0.42, wood: rgb(58, 92, 78), soffit: rgb(44, 72, 62) });
  // the name in gold on black under the eaves, to the road that comes up
  for (const e of [1]) {
    const a = at(1.75 * e, -1.5 * e, 0), b = at(-1.75 * e, -1.5 * e, 0), f = new Face(k, [a[0], a[2]], [b[0], b[2]]);
    f.box('metal', 0, 3.5, 5.72, 6.72, 0, 0.1, L(rgb(28, 30, 28)), true), f.box('metal', -0.1, 3.6, 5.62, 5.72, 0, 0.16, L(RED), true), f.box('metal', -0.1, 3.6, 6.72, 6.82, 0, 0.16, L(RED), true);
    f.letters('eunpyeong_ilju', 1.75, 5.94, 0.54, { col: GOLD, d: 0.1, t: 0.03, day: 0.08, night: 0.5, fit: 3.0 });
  }
  // lanterns in five colours strung along the road, lamps, a board, pines, a wall of boulders on the far side
  k.detail(() => {
    const cols = [rgb(44, 120, 92), rgb(150, 48, 40), rgb(184, 104, 44), rgb(184, 92, 120), rgb(190, 152, 62)], P: V3[] = [at(-2.7, -0.4, 4.3), at(-4.2, -6, 3.9), at(-4.6, -12, 3.9), at(-5, -18, 3.9)];
    for (let i = 0; i + 1 < P.length; i++) for (let j = 0; j < 8; j++) { const t = j / 8, s = (q: number): V3 => [P[i][0] + (P[i + 1][0] - P[i][0]) * q, P[i][1] + (P[i + 1][1] - P[i][1]) * q - 1.1 * q * (1 - q) * 2, P[i][2] + (P[i + 1][2] - P[i][2]) * q], a = s(t), b = s(t + 0.125); k.bar('conc', a, b, 0.015, 0.015, L(rgb(40, 40, 40))); ball(k, 'face', [a[0], a[1] - 0.22, a[2]], 0.17, { col: cols[(i * 8 + j) % 5], aux: [0.08, 0.9, 0] }, 8, 1.15); k.bar('face', [a[0], a[1] - 0.42, a[2]], [a[0], a[1] - 0.66, a[2]], 0.05, 0.01, { col: rgb(190, 184, 166), aux: [0.02, 0.1, 0] }); }
    for (const [u, v] of [[-4.2, -6], [-4.6, -12], [-5, -18]] as const) { const p = at(u, v, 0); k.tube('metal', p[0], p[2], 0.06, -0.8, 3.9, L(rgb(40, 42, 44)), 8), k.box('lamp', p[0], 3.95, p[2], 0.13, 0.34, 0.13, 0.5, { col: rgb(255, 226, 176) }), k.box('metal', p[0], 4.3, p[2], 0.2, 0.1, 0.2, 0.5, L(rgb(40, 42, 44))); }
    for (let i = 0; i < 14; i++) { const p = at(-4.9 - R() * 0.5, 1 - i * 1.3, 0), r = 0.42 + R() * 0.25; ball(k, 'conc', [p[0], 0.1 + (i % 2) * 0.35, p[2]], r, L(rgb(118 + R() * 24, 112 + R() * 20, 98 + R() * 20)), 7, 0.75); }
    const b = at(4.3, -1.8, 0), c = at(3.4, -2.2, 0), f = new Face(k, [b[0], b[2]], [c[0], c[2]]); f.box('metal', 0, f.len, 0, 1.75, -0.04, 0.04, L(rgb(190, 188, 178)), true); leaf(f, 'eunpyeong_templeboard', 0.04, f.len - 0.04, 0.3, 1.7, 0.045);
  });
  for (const [u, v, h, s] of [[-7, 3, 10, 3], [-7.6, -7, 11, 5], [7, -6, 10, 8], [7.5, 4, 11, 12], [-6.8, -15, 9, 14]] as const) { const p = at(u, v, 0); k.pine(p[0], -0.4, p[2], h, s); }
}
