// Between the two red towers, before the store: a roof of yellow steel on trees of struts over the drive, boards of pale wood
// under it, a glass pavilion with turning doors, a box of glass on each side, the booth of the parking men, the crossing.
import { disc, guest, I } from '../../indoors';
import { rgb, rng, shade, type Kit, type V2 } from '../../kit';
import { L } from './parts';
import { bollards, camera, paving, turning } from './street';
import { glassRail, plan, q3 } from './storeparts';

const YEL = rgb(206, 166, 50), Y = L(YEL), WOOD = rgb(168, 124, 78), GREYP = L(rgb(150, 142, 132), 0, 0);
const M = 54.5, W = 6.1, A = -41, Z = -69, GL = -54, TOP = 8.7;

export function storeLink(k: Kit) {
  const p = plan(k), R = rng(51), u0 = M - W, u1 = M + W, yaw = p.yaw;
  // the drive in small warm setts, the crossing, the raised yellow strips for the blind
  paving(k, p.rect(46.6, 62.3, -69, -32.6), rgb(112, 96, 84), 0.2, { lines: Array.from({ length: 8 }, (_, i) => [p.xz(51.5 - i * 0.28, -40.6 + i * 1), p.xz(57.5 + i * 0.28, -40.6 + i * 1)] as [V2, V2]).filter((_, i) => i < 7), col: rgb(196, 196, 190), w: 0.5 });
  k.cap('stone', p.rect(49, 60, -42.4, -41.5), 0.045, L(rgb(190, 148, 58), 0.3, 0.3)), k.cap('stone', p.rect(49, 60, -33.9, -33), 0.045, L(rgb(190, 148, 58), 0.3, 0.3));
  // the roof: edge beams, cross beams, boards, three turfed panels with pale bands on top
  const deck = p.rect(u0, u1, Z, A);
  k.cap('metal', deck, TOP + 0.75, L(rgb(150, 152, 150), 0.6, 0)), k.cap('inn', deck, TOP + 0.24, I(WOOD, 1.2, 0.35), true);
  for (const [a, b] of [[[u0, A], [u1, A]], [[u1, A], [u1, Z]], [[u1, Z], [u0, Z]], [[u0, Z], [u0, A]]] as [V2, V2][]) k.bar('metal', p.p(a[0], TOP + 0.35, a[1]), p.p(b[0], TOP + 0.35, b[1]), 0.34, 0.8, Y);
  for (const v of [-48, -55, -62]) k.bar('metal', p.p(u0, TOP + 0.1, v), p.p(u1, TOP + 0.1, v), 0.24, 0.46, Y);
  k.bar('metal', p.p(M, TOP + 0.1, A), p.p(M, TOP + 0.1, Z), 0.24, 0.46, Y);
  for (let i = 0; i < 3; i++) { const a = Z + 0.9 + i * 9.1, r = p.rect(u0 + 0.8, u1 - 0.8, a, a + 8.2); k.cap('conc', r, TOP + 0.8, L(rgb(92, 78, 56))); k.detail(() => { for (let j = 0; j < 5; j++) { const t = R() * 7, g = R() * 7; k.bar('metal', p.p(u0 + 0.8, TOP + 0.84, a + t), p.p(u1 - 0.8, TOP + 0.84, a + g), 0.16, 0.06, L(rgb(176, 178, 174))); } }); }
  k.detail(() => {
    for (let v = A - 0.5; v > Z; v -= 0.28) k.bar('inn', p.p(u0 + 0.3, TOP + 0.06, v), p.p(u1 - 0.3, TOP + 0.06, v), 0.13, 0.16, I(shade(WOOD, 0.85 + 0.25 * R()), 0.9, 0.3));
    for (const u of [M - 2.6, M + 2.6]) for (let v = -44; v > Z; v -= 3.4) disc(k, p.p(u, TOP - 0.03, v), 0.12, I(rgb(255, 240, 214), 0.2, 3.5), 8);
  });
  // trees of struts on round posts
  for (const v of [-50, -60.5]) for (const s of [-1, 1]) {
    const u = M + s * 3.1, q = p.xz(u, v), h = 3.5;
    k.tube('conc', q[0], q[1], 0.42, 0, h, GREYP, 18), k.tube('metal', q[0], q[1], 0.3, h, h + 0.35, Y, 12);
    for (const [a, b] of [[u0, v + 7.6], [u0, v - 5.6], [M, v + 7.6], [M, v - 5.6], [u1, v + 7.6], [u1, v - 5.6]]) if ((a - M) * s > -0.1) k.bar('metal', p.p(u, h + 0.2, v), p.p(a + (a < M ? 0.2 : a > M ? -0.2 : 0), TOP, Math.max(Z + 0.2, Math.min(A - 0.2, b))), 0.26, 0.3, Y);
    k.detail(() => { const c = p.p(u, h + 0.2, v); k.box('metal', c[0], c[1] - 0.1, c[2], 0.3, 0.4, 0.3, yaw, L(shade(YEL, 0.85)), true); });
  }
  // the pavilion: glass all round, two turning doors and an open slide between them at both ends, floor and desk inside
  const g0 = M - 5.2, g1 = M + 5.2, fr = L(rgb(56, 60, 62));
  k.cap('stone', p.rect(g0, g1, Z + 0.4, GL), 0.05, L(rgb(150, 138, 124), 0.9, 0.9));
  for (const f of [p.face(g0, GL, g1, GL), p.face(g1, Z + 0.4, g0, Z + 0.4)]) {
    const w = f.len, m = w / 2;
    f.pane(0, m - 1.25, 0.05, 2.95, 0, 0.1, 1.1), f.pane(m + 1.25, w, 0.05, 2.95, 0, 0.1, 1.1), f.pane(0, w, 2.95, TOP, 0, 0.12, 1.1);
    f.box('metal', 0, w, 2.85, 3.15, -0.12, 0.12, fr, true);
    k.detail(() => { for (const u of [0, 1.3, m - 1.25, m + 1.25, w - 1.3, w]) f.box('metal', u - 0.05, u + 0.05, 0, TOP, -0.09, 0.09, fr, true); for (const u of [2.6, m, w - 2.6]) f.box('metal', u - 0.05, u + 0.05, 3, TOP, -0.09, 0.09, fr, true); for (const y of [4.9, 6.8]) f.box('metal', 0, w, y - 0.05, y + 0.05, -0.08, 0.08, fr, true); turning(f, m - 2.65, 0, 0, rgb(150, 152, 152)), turning(f, m + 2.65, 0, 0, rgb(150, 152, 152)); f.box('face', m - 1, m + 1, 3.22, 3.62, 0.1, 0.16, { col: rgb(44, 46, 50), aux: [0, 0.1, 0] }); camera(f, m + 1.5, 3.5, 0.1); });
    f.letters('yeouido_store', m, 3.3, 0.3, { col: rgb(228, 226, 220), d: 0.17, t: 0.03, day: 0.3, night: 1.6 });
  }
  for (const f of [p.face(g0, Z + 0.4, g0, GL), p.face(g1, GL, g1, Z + 0.4)]) { f.pane(0, f.len, 0.05, TOP, 0, 0.12, 1.1); k.detail(() => { for (let u = 0; u <= f.len + 0.01; u += f.len / 6) f.box('metal', u - 0.05, u + 0.05, 0, TOP, -0.08, 0.08, fr, true); for (const y of [0.1, 3, 4.9, 6.8]) f.box('metal', 0, f.len, y - 0.05, y + 0.05, -0.07, 0.07, fr, true); }); }
  k.detail(() => {
    const d = p.p(M - 3.9, 0, -64); k.box('inn', d[0], 0.05, d[2], 0.5, 1.05, 1.6, yaw, I(rgb(84, 72, 60), 1, 0.1)), k.box('inn', d[0], 1.1, d[2], 0.56, 0.05, 1.66, yaw, I(rgb(214, 208, 196), 1, 0.2)), guest(k, ...p.p(M - 4.7, 0.05, -64), yaw + 1.57, false, rgb(44, 46, 56), rgb(26, 23, 21), 1);
    for (let i = 0; i < 5; i++) guest(k, ...p.p(M - 2 + i * 1.1, 0.05, -56 - i * 2.3), R() * 6.28, false, rgb(70 + R() * 100, 70 + R() * 90, 76 + R() * 80), rgb(28, 24, 22), 1);
  });
  // the boxes of glass at both sides, white cloth behind their panes, doors of steel in the flank
  for (const s of [-1, 1]) {
    const a = s < 0 ? 46.3 : M + 5.5, b = s < 0 ? M - 5.5 : 62.6, H = 6, ring = p.rect(a, b, -63, -52.5);
    for (const f of k.faces(ring)) { f.glass(0, f.len, 0.1, H, 0, { nu: Math.max(1, Math.round(f.len / 2.6)), nv: 3, col: rgb(122, 118, 112), line: 0.07, use: 4 }); k.detail(() => { for (const y of [0.1, 2, 4, H]) f.box('metal', 0, f.len, y - 0.06, y + 0.06, -0.02, 0.07, fr); }); }
    k.block('metal', p.rect(a - 0.3, b + 0.3, -63.4, -52), H, H + 0.22, L(rgb(178, 176, 170), 1.5, 1.5), true);
    k.detail(() => { const f = s < 0 ? p.face(b, -52.5, b, -63) : p.face(a, -63, a, -52.5), g = (f.n[0] * p.t[0] + f.n[1] * p.t[1]) * -s > 0 ? f : s < 0 ? p.face(b, -63, b, -52.5) : p.face(a, -52.5, a, -63); for (const u of [2, 5, 8]) { g.box('metal', u - 0.95, u + 0.95, 0.05, 2.5, 0.02, 0.1, L(rgb(62, 56, 52))), g.box('metal', u - 0.02, u + 0.02, 0.1, 2.4, 0.1, 0.12, L(rgb(120, 112, 104))), g.box('metal', u + 1.15, u + 1.28, 1.05, 1.3, 0.02, 0.06, L(rgb(190, 190, 186))); } });
    // the small roofs of glass on steel posts at the kerb
    const c = s < 0 ? 47.6 : 61.4, y = 2.75; for (const v of [-45.4, -49.6]) { const q = p.xz(c, v); k.tube('metal', q[0], q[1], 0.11, 0, y, L(rgb(178, 180, 180)), 12); }
    q3(k, 'metal', p.p(c - 1.2, y + 0.16, -44.2), p.p(c + 1.2, y + 0.06, -44.2), p.p(c + 1.2, y + 0.06, -50.8), p.p(c - 1.2, y + 0.16, -50.8), [0, 1, 0], L(rgb(150, 166, 168), 1.1, 1.1)), q3(k, 'metal', p.p(c - 1.2, y + 0.1, -44.2), p.p(c + 1.2, y, -44.2), p.p(c + 1.2, y, -50.8), p.p(c - 1.2, y + 0.1, -50.8), [0, -1, 0], L(rgb(176, 184, 184), 1.1, 1.1));
    k.detail(() => { k.bar('metal', p.p(c, y, -44.2), p.p(c, y, -50.8), 0.14, 0.14, L(rgb(178, 180, 180))); for (const v of [-45.4, -49.6]) for (const e of [-0.4, 0.4]) { const q = p.p(c + e, y - 0.35, v); k.bar('metal', p.p(c, y - 0.25, v), q, 0.04, 0.04, L(rgb(178, 180, 180))), k.box('lamp', q[0], q[1] - 0.07, q[2], 0.08, 0.06, 0.08, yaw, L(rgb(255, 238, 206)), true); } });
    glassRail(k, [p.p(s < 0 ? 46.8 : 62.2, 0.03, -43), p.p(s < 0 ? 46.8 : 62.2, 0.03, -51.5)], 1.05, rgb(150, 152, 150));
    k.detail(() => { for (let i = 0; i < 4; i++) { const q = p.p(s < 0 ? 46.3 : 62.7, 0, -44 - i * 2); k.shrub(q[0], 0, q[2], 0.45, 3100 + i + s); } });
  }
  // the booth: brown steel, a window, its name
  { const q = p.p(50.9, 0, -51.3), r = p.rect(50.1, 52.1, -52.1, -50.5), bz = L(rgb(118, 84, 68)); k.block('metal', r, 0.05, 0.95, bz), k.block('metal', r, 2.05, 2.5, bz, true); for (const f of k.faces(r)) { f.pane(0.06, f.len - 0.06, 0.95, 2.05, -0.03, 0.15, 1.1); k.detail(() => { for (const u of [0.04, f.len - 0.04]) f.box('metal', u - 0.05, u + 0.05, 0.95, 2.05, -0.06, 0, bz, true); }); } k.detail(() => { guest(k, q[0], 0.05, q[2], yaw, false, rgb(60, 62, 70), rgb(26, 23, 21), 0.6); p.face(50.1, -50.5, 52.1, -50.5).letters('yeouido_valet', 1, 2.16, 0.2, { col: rgb(224, 218, 206), d: 0.02, t: 0.02, day: 0.3, night: 1.4 }); }); }
  k.detail(() => bollards(k, p.xz(48.4, -43), p.xz(60.6, -43), 7, 0.06, 0.8, true));
}
