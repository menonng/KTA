// 상암: the media city's own showroom, a long box of ribbed grey sheet on posts, black steel horns along both eaves, a glass
// front with a round-ended canopy and red stairs up to it, the parked cars below.
import { type Kit, rgb, type V2, type V3 } from '../../kit';
import { bed, CONC, DARK, edge, every, face, L, lobby, STEEL, WHITE } from './parts';
import { landFrom } from './land';
import { ON } from './pavements';

const G: V2[] = [[-2926.55, -2231.88], [-2972.89, -2265.63], [-2961.59, -2280.57], [-2916.55, -2246.69]];
export function gallery(k: Kit) {
  const S = edge(k, G, 0), F = edge(k, G, 1), N = edge(k, G, 2), E = edge(k, G, 3), Y = 4, H = 13.2, rib = L(rgb(84, 92, 98), 0.55, 0), blk = L(rgb(40, 44, 50)), land = landFrom(ON.gallery), mid = F.len / 2;
  for (const f of [S, N]) {
    f.rect('metal', 0, f.len, Y + 1.1, H, 0, rib), f.rect('metal', 0, f.len, Y - 0.2, Y + 1.1, -0.6, L(rgb(60, 66, 70), 1.5, 0));
    k.detail(() => { for (let u = 0.3; u < f.len; u += 0.55) f.box('metal', u, u + 0.13, Y + 1.1, H, 0, 0.1, rib); });
    k.quad('metal', f.at(0, Y + 1.1, 0), f.at(f.len, Y + 1.1, 0), f.at(f.len, H - 0.1, 0.02), f.at(0, H - 0.1, 0.02), rib);
    // horns: a steel rib at each frame, thick at the eave, out to a point that turns up; a wire back to the roof
    for (const u of every(0.3, f.len - 0.3, 9)) {
      const h: [number, number, number][] = [[-5, H + 1, 0.5], [-1.2, H + 0.5, 0.7], [0.3, H + 0.3, 0.75], [1.3, H + 1.1, 0.5], [2, H + 2.4, 0.3], [2.3, H + 3.5, 0.12]];
      for (let i = 0; i + 1 < h.length; i++) k.bar('metal', f.at(u, h[i][1], h[i][0]), f.at(u, h[i + 1][1], h[i + 1][0]), 0.3, h[i][2], blk, [f.n[0], 0.3, f.n[1]]);
      f.box('metal', u - 0.16, u + 0.16, Y, H + 0.3, 0, 0.3, blk), f.box('metal', u - 0.14, u + 0.14, Y - 0.1, Y + 0.5, -0.5, 1.1, L(rgb(148, 150, 148)), true);
      k.detail(() => k.bar('metal', f.at(u, H + 3.3, 2.25), f.at(u, H + 1.1, -5), 0.03, 0.03, L(STEEL)));
      const p = f.xz(u, -1.6), y = land(p[0], p[1]); k.box('conc', p[0], y - 0.5, p[1], 0.3, Y + 0.3 - y, 0.3, 0.62, L(CONC));
    }
  }
  // roof: two slopes; floor slab
  { const c = (f: typeof F, y: number, d = 0): V3 => f.at(mid, y, d), a = c(F, H + 1.9, 0.9), b = c(E, H + 1.9, 0.9), q = (p: V2, y: number): V3 => [p[0], y, p[1]], l = L(rgb(104, 110, 114), 0.5, 0); k.quad('metal', q(G[1], H), q(G[0], H), b, a, l), k.quad('metal', q(G[3], H), q(G[2], H), a, b, l); for (const f of [F, E]) k.tri('metal', f.at(0, H), f.at(f.len, H), f.at(mid, H + 1.9, 0.02), L(rgb(70, 76, 82), 0.6, 0)), k.bar('metal', f.at(-0.3, H + 0.2, 0.7), f.at(mid, H + 2, 0.9), 0.35, 0.6, blk), k.bar('metal', f.at(f.len + 0.3, H + 0.2, 0.7), f.at(mid, H + 2, 0.9), 0.35, 0.6, blk); }
  k.cap('metal', G, Y - 0.1, L(rgb(118, 120, 118), 1.5, 1.5), true);
  E.rect('metal', 0, E.len, Y - 0.2, H, 0, rib), E.glass(3, 9, Y + 1, H - 2, 0.03, { nu: 4, nv: 4, col: rgb(80, 108, 106), line: 0.05 });
  // ---- the front: frosted glass held by steel buttons, a deep way in, the canopy on wires
  const IN0 = mid - 2.6, IN1 = mid + 3.2, g = { nu: 3, nv: 5, col: rgb(134, 158, 150), line: 0.02, use: 4 };
  F.glass(0.8, IN0, Y + 0.6, H - 1.2, 0.35, { ...g, nu: 4 }), F.glass(IN1, F.len - 0.8, Y + 0.6, H - 1.2, 0.35, { ...g, nu: 4 }), F.glass(IN0, IN1, Y + 4, H - 1.2, 0.1, { ...g, col: rgb(104, 132, 126) }), F.rect('metal', 0.5, F.len - 0.5, H - 1.2, H, 0.1, L(rgb(132, 138, 138), 0.5, 0)), F.rect('metal', 0, F.len, Y - 0.2, Y + 0.6, 0.1, L(WHITE));
  lobby(k, F, IN0, IN1, Y + 0.05, Y + 4, 0.05, 3, { wall: rgb(150, 70, 62), pane: 1.9, people: 3 });
  k.detail(() => { for (const [a, b] of [[0.8, IN0], [IN1, F.len - 0.8]]) for (let i = 1; i < 4; i++) for (let j = 0; j < 6; j++) { const p = F.at(a + ((b - a) * i) / 4, Y + 0.9 + j * 1.4, 0.35); k.box('metal', p[0], p[1], p[2], 0.07, 0.14, 0.07, 0.6, L(STEEL)); } });
  { const c = (i: number, r: number): V3 => { const t = Math.PI * (i / 14), v = 3.4 + Math.sin(t) * (3.2 * r); return F.at(mid + 0.4 + Math.cos(Math.PI - t) * 4.6 * r, Y + 5.2 + (v - 3) * 0.09, v); }, gl = L(rgb(150, 176, 168), 0, 0, 4); const q = [F.at(mid - 4.2, Y + 4.9, 0.4), F.at(mid + 5, Y + 4.9, 0.4)];
    for (let i = 0; i < 14; i++) { const o = F.at(mid + 0.4, Y + 5.2, 3.4), a = c(i, 1), b = c(i + 1, 1); k.tri('glass', o, a, b, gl), k.tri('glass', o, b, a, gl), k.bar('metal', a, b, 0.14, 0.14, L(WHITE)); } k.quad('glass', q[0], q[1], c(14, 1), c(0, 1), gl), k.quad('glass', q[1], q[0], c(0, 1), c(14, 1), gl);
    for (const u of [-3, -1, 1, 3]) k.bar('metal', F.at(mid + 0.4 + u, Y + 4.8, 0.4), F.at(mid + 0.4 + u, Y + 5.1, 5.6 - Math.abs(u) * 0.3), 0.13, 0.18, L(WHITE)); for (const u of [-3, 3]) k.bar('metal', F.at(mid + 0.4 + u, H, 0.2), F.at(mid + 0.4 + u, Y + 5.2, 5), 0.06, 0.06, L(WHITE)); }
  // ---- a landing and two flights of red stairs down, white strings and rails
  F.box('metal', IN0 - 1.5, IN1 + 1.5, Y - 0.35, Y + 0.02, 0.1, 3.2, L(WHITE), true);
  { const n = 24, u0 = mid - 2, u1 = mid + 2.6, foot = land(...F.xz(mid, 13)) ; for (let i = 0; i < n; i++) { const d = 3.2 + i * 0.36 + (i > 11 ? 1.2 : 0), y = Y - ((i + 1) * (Y - foot)) / n; F.box('conc', u0, u1, y - 0.14, y, d, d + (i === 11 ? 1.56 : 0.36), L(rgb(132, 44, 44), 0.5, 0.36), true); }
    k.detail(() => { for (const u of [u0 - 0.1, (u0 + u1) / 2, u1 + 0.1]) { const a = (d: number, y: number) => F.at(u, y, d), D1 = 3.2 + 12 * 0.36, D2 = D1 + 1.2, D3 = D2 + 12 * 0.36, ym = (Y + foot) / 2; for (const h of [0.5, 0.95]) k.bar('metal', a(3.2, Y + h), a(D1, ym + h), 0.06, 0.06, L(WHITE)), k.bar('metal', a(D1, ym + h), a(D2, ym + h), 0.06, 0.06, L(WHITE)), k.bar('metal', a(D2, ym + h), a(D3, foot + h), 0.06, 0.06, L(WHITE)), k.bar('metal', a(0.5, Y + h), a(3.2, Y + h), 0.06, 0.06, L(WHITE)); for (const [d, y] of [[0.6, Y], [3.2, Y], [5.4, (Y + ym) / 2], [D1, ym], [D2, ym], [D2 + 2.2, (ym + foot) / 2], [D3, foot]]) k.bar('metal', a(d, y - 0.1), a(d, y + 1), 0.07, 0.07, L(WHITE)); k.bar('metal', a(3.2, Y - 0.35), a(D1, ym - 0.35), 0.1, 0.34, L(WHITE)), k.bar('metal', a(D2, ym - 0.35), a(D3, foot - 0.3), 0.1, 0.34, L(WHITE)); } }); for (const u of [u0 + 0.5, u1 - 0.5]) { const p = F.xz(u, 8.1); k.box('conc', p[0], -1, p[1], 0.3, 3, 0.3, 0.6, L(CONC)); } }
  // ---- below: a wall of grey render behind, cars' bays between the posts
  { const r: V2[] = [F.xz(3, -9), F.xz(F.len - 3, -9), F.xz(F.len - 3, -22), F.xz(3, -22)]; k.ring('conc', r, -1, Y - 0.1, L(rgb(142, 142, 137), 2.4, 1.2)); k.detail(() => { const f = face(k, r[0], r[1]), v = edge(k, r, 0); void f; v.box('metal', 2, 3.1, 0, 2.2, 0, 0.06, L(rgb(96, 100, 104))), v.box('metal', 6, 6.8, 1.2, 2.2, 0, 0.14, L(rgb(120, 122, 120)), true); for (let i = 0; i < 6; i++) { const a = S.xz(S.len - 27 + i * 2.6 - 4, -2), b = S.xz(S.len - 27 + i * 2.6 - 4, -7); void a; void b; } }); }
  // ---- the shaft and zigzag fire stairs at the far end
  { const e = E.xz(E.len * 0.28, 3.2), y = -1; k.box('metal', e[0], y, e[1], 2.4, 21, 2.2, 0.62, L(rgb(78, 84, 90), 0.8, 0)); const Z = (i: number) => 3.4 * i; for (let i = 0; i < 5; i++) { const a = E.at(E.len * 0.5, Z(i), 2 + (i % 2) * 2.6), b = E.at(E.len * 0.92, Z(i + 1), 2 + (i % 2) * 2.6); i % 2 ? k.bar('metal', E.at(E.len * 0.92, Z(i), 4.6), E.at(E.len * 0.5, Z(i + 1), 4.6), 1.3, 0.3, L(WHITE)) : k.bar('metal', a, b, 1.3, 0.3, L(WHITE)); E.box('metal', E.len * 0.9, E.len + 0.5, Z(i + 1) - 0.2, Z(i + 1), 1.2, 5.4, L(WHITE), true), E.box('metal', E.len * 0.4, E.len * 0.52, Z(i + 1) - 0.2, Z(i + 1), 1.2, 5.4, L(WHITE), true); k.detail(() => { for (const h of [0.5, 1]) E.box('metal', E.len * 0.9, E.len + 0.5, Z(i + 1) + h, Z(i + 1) + h + 0.06, 5.34, 5.4, L(WHITE), true); }); } for (const u of [0.45, 0.97]) for (const d of [1.4, 5.2]) { const p = E.xz(E.len * u, d); k.box('metal', p[0], -1, p[1], 0.14, 19, 0.14, 0.62, L(WHITE)); } }
  // ---- names: on the roof over the front, and painted large along the ribs
  { const t = face(k, F.xz(2, 0.4), F.xz(F.len - 2, 0.4)); for (const u of [2, 12]) k.bar('metal', t.at(u, H + 0.5, 0), t.at(u, H + 4.4, -0.3), 0.16, 0.16, L(WHITE)); t.letters('sangam_dmc', 7, H + 2.5, 1.5, { col: rgb(168, 58, 62), side: rgb(110, 44, 46), d: 0, t: 0.16, night: 1.2 }), t.letters('sangam_dmc_en', 7, H + 1.85, 0.4, { col: rgb(64, 66, 70), d: 0, t: 0.08, night: 0.4 }); }
  N.letters('sangam_play', N.len * 0.5, Y + 2.4, 5.4, { col: rgb(70, 128, 158), side: rgb(60, 104, 130), d: 0.1, t: 0.03, day: 0.02, night: 0.3, track: 0.12 });
  k.detail(() => {
    const q = (u: number, d: number) => N.xz(u, d);
    bed(k, [q(3, 1.4), q(N.len - 6, 1.4), q(N.len - 6, 2.9), q(3, 2.9)], land, 0.55, 1.5, 4), bed(k, [S.xz(4, 1.4), S.xz(S.len - 8, 1.4), S.xz(S.len - 8, 2.6), S.xz(4, 2.6)], land, 0.55, 1.5, 9);
    for (const [u, d] of [[2, 9], [F.len - 1, 12], [-6, 14]] as const) { const p = F.xz(u, d), y = land(p[0], p[1]); k.tube('metal', p[0], p[1], 0.11, y, y + 3.6, L(rgb(118, 122, 116)), 8), k.tube('lamp', p[0], p[1], 0.3, y + 3.6, y + 3.95, { col: rgb(255, 236, 200) }, 10), k.tube('metal', p[0], p[1], 0.36, y + 3.95, y + 4.02, L(DARK), 10); }
    for (let i = 0; i < 4; i++) { const p = F.xz(-8 - (i % 2) * 7, 3 + i * 3.4), y = land(p[0], p[1]); k.box('conc', p[0], y, p[1], 1.1, 0.5, 0.55, 0.6, L(rgb(96, 62, 46), 0.12, 0)), k.shrub(p[0], y + 0.45, p[1], 0.5, 30 + i); }
    F.wash(1, IN0, Y + 0.7, H - 1, 0.4, rgb(90, 110, 104)), F.wash(IN1, F.len - 1, Y + 0.7, H - 1, 0.4, rgb(90, 110, 104));
  });
}
