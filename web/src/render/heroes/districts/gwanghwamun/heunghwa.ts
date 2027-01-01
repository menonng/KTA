// 신문로: 흥화문, the main gate of 경희궁 (1616; back on the palace's ground since 1988), three bays by two under one great hipped roof
// (docs/districts/gwanghwamun.md section 9).
import { Face, rgb, rng, shade, type Kit, type V3 } from '../../kit';
import { brackets, painted } from '../jongno/old';
import { facing, tiled, turned } from '../jongno/parts';
import { drape, yard } from '../jongno/downtown';
import { landOf } from '../jongno/downland';
import { tree } from '../yeouido/blocks';
import { L, Plan } from '../yeouido/parts';
import { camera, post } from '../yeouido/street';
import { GATE_ON } from './pavements';

const RED = rgb(108, 46, 40), GRAN = rgb(168, 162, 150), TILE = rgb(74, 78, 80), GREEN = rgb(58, 92, 82);

export function heunghwamun(k: Kit) {
  const x = 3895, z = -1351.9, yaw = 0.608, HX = 6.9, HZ = 3.1, Y = 0.62, y1 = 5.15, body = turned(x, z, HX, HZ, yaw), F = k.faces(body), S = facing(F, 0.57, 0.82), N = facing(F, -0.57, -0.82), land = landOf('history', GATE_ON);
  // ---- the terrace: two courses of granite, a ramp of stone before the middle bay
  k.block('stone', turned(x, z, 8.3, 4.6, yaw), -1.5, 0.3, L(GRAN, 1.2, 0.3)), k.block('stone', turned(x, z, 7.9, 4.2, yaw), 0.3, Y, L(rgb(176, 170, 158), 1.1, 0.5), false, L(rgb(160, 154, 142), 0.6, 0.6));
  for (const f of [S, N]) f.box('stone', f.len / 2 - 2.2, f.len / 2 + 2.2, -0.8, 0.32, 1, 2.2, L(GRAN, 1.1, 0.3));
  const U = [0, 4.4, 9.4, 13.8];
  for (const f of [S, N]) {
    for (const u of U) { const p = f.xz(u); k.tube('stone', p[0], p[1], 0.46, Y, Y + 0.28, L(GRAN), 12), k.tube('conc', p[0], p[1], 0.31, Y + 0.25, y1, L(RED), 14), brackets(f, u, y1 + 0.2, 1.15, 0.08, 1.25, true); }
    for (let i = 0; i < 3; i++) { painted(f, U[i], U[i + 1], y1 - 0.62, 0.42, 0.1, 0.3), painted(f, U[i], U[i + 1], y1 - 0.12, 0.3, 0.2, 0.44); k.detail(() => { const n = i === 1 ? 3 : 2; for (let q = 1; q <= n; q++) brackets(f, U[i] + ((U[i + 1] - U[i]) * q) / (n + 1), y1 + 0.2, 1.1, 0.08, 1.15, false); }); }
    f.box('conc', -1, f.len + 1, y1 + 1.35, y1 + 1.6, -0.3, 0.3, L(shade(GREEN, 0.9))), f.rect('conc', 0, f.len, y1 + 0.18, y1 + 1.35, -0.1, L(rgb(140, 116, 88), 0.9, 0));
  }
  for (const f of [facing(F, 0.82, -0.57), facing(F, -0.82, 0.57)]) {
    // the ends: a wall of red boards on a granite sill between three posts
    const m = f.len / 2, p = f.xz(m); k.tube('conc', p[0], p[1], 0.31, Y, y1, L(RED), 14), f.box('stone', 0.2, f.len - 0.2, Y, Y + 0.5, -0.2, 0.2, L(GRAN, 1, 0.25)), f.box('conc', 0.2, f.len - 0.2, Y + 0.5, y1 - 0.6, -0.08, 0.08, L(shade(RED, 0.9), 0.32, 0), true); painted(f, 0, f.len, y1 - 0.62, 0.42, 0.1, 0.3), painted(f, 0, f.len, y1 - 0.12, 0.3, 0.2, 0.44), f.rect('conc', 0, f.len, y1 + 0.18, y1 + 1.35, -0.1, L(rgb(140, 116, 88), 0.9, 0)); k.detail(() => { for (const u of [0, m, f.len]) brackets(f, u, y1 + 0.2, 1.1, 0.08, 1.15, true); for (const y of [Y + 1.3, Y + 2.6]) f.box('conc', 0.3, f.len - 0.3, y, y + 0.14, -0.12, 0.12, L(RED), true); });
  }
  // ---- the middle row: three pairs of board doors with iron bands, open in the middle, a row of red spears over the lintel
  const D = new Face(k, S.xz(0, -HZ), S.xz(S.len, -HZ));
  D.box('conc', 0, S.len, 3.7, 4, -0.16, 0.16, L(RED), true), D.box('conc', 0, S.len, y1 - 0.5, y1, -0.14, 0.14, L(GREEN), true); for (const u of U) D.box('conc', u - 0.24, u + 0.24, Y, y1, -0.24, 0.24, L(RED), true);
  const leaf = (f: Face, a: number, b: number) => { f.box('conc', a, b, Y + 0.1, 3.68, -0.06, 0.06, L(shade(RED, 0.82), 0.36, 0), true); k.detail(() => { for (const y of [Y + 0.5, Y + 1.5, Y + 2.5]) for (const d of [0.06, -0.09]) f.box('metal', a + 0.05, b - 0.05, y, y + 0.1, d, d + 0.03, L(rgb(44, 44, 46)), true); }); };
  for (const [a, b] of [[U[0], U[1]], [U[2], U[3]]]) leaf(D, a + 0.26, (a + b) / 2 - 0.02), leaf(D, (a + b) / 2 + 0.02, b - 0.26);
  for (const [u, t] of [[U[1] + 0.3, 1], [U[2] - 0.3, -1]] as const) { const a = D.xz(u, 0), b = D.xz(u, -2.1); leaf(t > 0 ? new Face(k, a, b) : new Face(k, b, a), 0.02, 2.1); }
  k.detail(() => { for (let u = 0.45; u < S.len; u += 0.34) if (U.every((q) => Math.abs(q - u) > 0.28)) D.box('conc', u - 0.04, u + 0.04, 4, y1 - 0.5, -0.04, 0.04, L(RED), true); });
  // ---- the ceiling's green boards, the roof, the little beasts on its hips
  k.cap('conc', turned(x, z, HX + 0.1, HZ + 0.1, yaw), y1 + 1.3, L(shade(GREEN, 0.75), 0.3, 0), true);
  tiled(k, x, z, yaw, { hx: 9.9, hz: 6.5, eave: y1 + 1.55, ridge: 10.9, rx: 4.9, lift: 0.95, out: 0.7, tile: TILE, paint: GREEN });
  k.detail(() => { const C = Math.cos(yaw), Q = Math.sin(yaw), W = (a: number, y: number, b: number): V3 => [x + a * C + b * Q, y, z - a * Q + b * C]; for (const a of [-1, 1]) for (const b of [-1, 1]) for (let i = 0; i < 5; i++) { const t = 0.1 + i * 0.06, v = 1 - t, q = v * v, h = y1 + 1.55 + 4 * (0.62 * t + 0.38 * t * t) + 0.95 * q; k.box('stone', ...W(a * (9.9 - 5 * t + 0.7 * q), h + 0.3, b * (6.5 * v + 0.7 * q)), 0.09, 0.42, 0.13, yaw + (a * b > 0 ? 0.6 : -0.6), L(rgb(96, 92, 86))); } });
  // ---- the board with its name, right to left
  const P = new Face(k, S.xz(S.len / 2 - 1.6, 1.5), S.xz(S.len / 2 + 1.6, 1.5)); P.box('conc', -0.12, 3.32, y1 + 0.02, y1 + 1.24, -0.12, -0.02, L(rgb(70, 92, 82)), true), P.box('conc', 0, 3.2, y1 + 0.13, y1 + 1.13, -0.04, 0, L(rgb(26, 26, 28)), true), P.letters('gwanghwamun_heung', 1.6, y1 + 0.26, 0.74, { col: rgb(206, 204, 196), d: 0.005, t: 0.03, day: 0.02, night: 0.2, fit: 2.6 });
  S.wash(0.4, S.len - 0.4, Y + 0.1, y1 + 1.2, 0.4, rgb(110, 92, 58)), N.wash(0.4, S.len - 0.4, Y + 0.1, y1 + 1.2, 0.4, rgb(80, 68, 44));
  // ---- before it: slabs, five bowls of green on feet, the keeper's box, trees on both sides
  const p = new Plan(k, S.xz(-3.5, 1.3), S.xz(S.len + 3.5, 1.3)); yard(p, 0, 20.8, 0, 4.6, land, rgb(150, 144, 132), { slab: 0.9 });
  drape(k, land, () => {
    k.detail(() => { for (const u of [4.2, 7.3, 13.4, 16.5, 1.4]) { const q = p.xz(u, 2); k.tube('conc', q[0], q[1], 0.3, 0, 0.3, L(rgb(96, 88, 78)), 10), k.tube('conc', q[0], q[1], 0.62, 0.3, 0.72, L(rgb(108, 98, 86)), 14), k.shrub(q[0], 0.66, q[1], 0.62, Math.round(u * 13)); } });
    const b = p.xz(23.4, -2); k.box('metal', b[0], 0, b[1], 0.9, 2.5, 0.9, yaw, L(rgb(118, 136, 132), 0.6, 2.4)), k.box('metal', b[0], 2.5, b[1], 1.1, 0.16, 1.1, yaw, L(rgb(70, 74, 74))); const r = rng(8); for (const [i, [u, v]] of ([[-3, -4], [-2.6, -10], [24.4, -7], [25, -12.5]] as const).entries()) tree(k, ...p.xz(u, v), 8 + 2 * r(), 520 + i); k.pine(...p.p(27.4, 0, -3.4), 7.5, 524); k.detail(() => { post(k, ...p.xz(-1.6, 2.6), 4.4, yaw + 1.57); }), camera(N, 1, y1 - 1.1, 0.1);
  });
}
