// 상암: the newspaper's media centre: a tall slab patched from panes of every blue, behind it a stone-grey one; over the
// street a lower front that ends in a bent rib, and on the park side ribs that swell out into a canopy like a skirt.
import { type Kit, rgb, rng, type V2, type V3 } from '../../kit';
import { DARK, every, face, FOOT, L, lobby, sheet, shops, skin, STEEL, top } from './parts';
import { planter } from '../itaewon/extras';
import { landFrom } from './land';
import { ON } from './pavements';

const W: V2 = [-2870.35, -2304.24], T: V2 = [-2835.19, -2348.01], X: V2 = [-2887.9, -2318.04], X2: V2 = [-2852.5, -2361.9], P: V2 = [-2907.05, -2343.36], Q: V2 = [-2871.53, -2387.39], R: V2 = [-2860.59, -2378.42], S: V2 = [-2865.41, -2372.28];
const BLUES = [rgb(80, 106, 120), rgb(88, 116, 128), rgb(72, 98, 114), rgb(98, 126, 134), rgb(78, 104, 119), rgb(64, 87, 103)];
export function press(k: Kit) {
  const H = 83.8, H2 = 69, F = face(k, W, T), B = face(k, X, W), G = face(k, T, X2), rnd = rng(77), rib = L(rgb(88, 92, 92), 0, 2), land = landFrom(ON.press);
  /** Panes of three widths set storey by storey, each its own blue. */
  const patch = (f: typeof F, u0: number, u1: number, y0: number, y1: number, d: number) => {
    const n = Math.round((y1 - y0) / 4), h = (y1 - y0) / n;
    for (let i = 0; i < n; i++) for (let u = u0; u < u1 - 0.01; ) { const m = Math.min(u1, u + 1.1 + Math.floor(rnd() * 3) * 1.1), e = u1 - m < 1.2 ? u1 : m, y = y0 + i * h; (y < 14 ? (...q: Parameters<typeof f.glass>) => f.glass(...q) : (...q: Parameters<typeof f.glass>) => sheet(f, ...q))(u, e, y, y + h, d, { nu: Math.max(1, Math.round((e - u) / 1.1)), nv: i % 3 ? 1 : 2, col: BLUES[Math.floor(rnd() * 6)], line: 0.02, dark: true }); u = e; }
  };
  // ---- the blue slab
  patch(F, 0, F.len, 46, H, 0), patch(F, 34, F.len, 7, 46, 0), patch(F, 0, 9, 30, 46, 0);
  skin(G, 0, G.len, 7, H, 0, { fh: 4, band: 0.9, pane: 1.5, col: rgb(74, 112, 128), mix: 0.2 }, 3);
  // ---- the grey slab behind, windows one by one in flat stone
  const st = L(rgb(138, 139, 137), 1.2, 0.8);
  for (const [a, b] of [[X2, S], [S, R], [R, Q], [Q, P], [P, X]] as [V2, V2][]) {
    const f = face(k, a, b);
    if (a === P) { skin(f, 0, f.len, 7, H2, 0, { fh: 4, band: 1, pane: 1.5, col: rgb(82, 120, 132), mix: 0.16 }, 5); for (const u of every(0.3, f.len - 0.3, 10)) f.box('metal', u - 0.15, u + 0.15, 7, H2 + 0.5, 0, 0.7, rib); continue; }
    f.rect('stone', 0, f.len, -1.5, H2, 0, st);
    if (f.len < 5) continue;
    for (let y = 9; y < H2 - 3; y += 4) for (let u = 2; u < f.len - 1.6; u += a === Q ? 3 : 3.6) { const h = { u0: u, u1: u + (a === Q ? 2.1 : 1.1), y0: y, y1: y + 2.2 }; sheet(f, h.u0, h.u1, h.y0, h.y1, 0.03, { nu: a === Q ? 2 : 1, nv: 1, col: rgb(64, 84, 96), line: 0.05 }); if (y < 30) k.detail(() => f.frame(h, 0, 0.07, 0.09, L(DARK))); }
    shops(k, f, 1, f.len - 1, 4.6, ['office', 'cafe', 'market'], 60 + Math.round(f.len), { d: 0.03, door: 14 });
  }
  { const f = face(k, X2, X); skin(f, 0, f.len, H2, H, 0, { fh: 4, band: 1, pane: 1.5, col: rgb(70, 104, 118) }, 6); }
  top(k, [W, T, X2, X], H, 41, { plant: 7, col: rgb(116, 138, 146) }), top(k, [X, X2, S, R, Q, P], H2, 42, { plant: 8, col: rgb(138, 139, 137) });
  k.tube('metal', -2872, -2341, 7.5, H - 1.4, H - 0.2, L(rgb(120, 122, 120), 1, 1), 24), k.box('metal', -2859, H - 1.4, -2330, 7, 4.2, 4.5, 0.9, L(rgb(132, 140, 142), 0.24, 0));
  // ---- the lower front: a skin 4 m before the slab, ends in the bent rib
  const D = 4, L0 = 9, yT = 45, rx = (y: number) => (y > 13.4 ? 43.2 - (y - 13.4) * 0.37 : 43.2);
  for (let i = 0; i < 10; i++) { const y = 7 + i * 3.8, y1 = y + 3.8, a = rx(y), b = rx(y1); patch(F, L0, Math.min(a, b) - 0.01, y, y1, D); k.quad('glass', F.at(Math.min(a, b) - 0.01, y, D), F.at(a, y, D), F.at(b, y1, D), F.at(Math.min(a, b) - 0.01, y1, D), L(BLUES[i % 6], 0, 0, -1)); }
  k.quad('metal', F.at(L0, yT, D), F.at(rx(yT), yT, D), F.at(rx(yT), yT, 0), F.at(L0, yT, 0), L(rgb(120, 126, 126), 1.5, 1.5)), k.quad('metal', F.at(L0, 7, 0), F.at(43.2, 7, 0), F.at(43.2, 7, D), F.at(L0, 7, D), L(rgb(108, 112, 112), 1.5, 1.5));
  { const f = face(k, F.xz(L0, 0), F.xz(L0, D)); f.glass(0, D, 7, yT, 0, { nu: 3, nv: 20, col: rgb(74, 116, 132), line: 0.05 }); }
  for (let i = 0; i < 16; i++) { const y = i < 13 ? 13.4 + i * 2.43 : 13.4, u = (v: number) => rx(v) - 0.01; if (i < 13) k.quad('glass', F.at(u(y), y, D), F.at(u(y) + 0.01, y, 0), F.at(u(y + 2.43) + 0.01, y + 2.43, 0), F.at(u(y + 2.43), y + 2.43, D), L(rgb(64, 96, 110), 0.05, 0.05, -1)); }
  for (const d of [D + 0.1, 0.4]) k.bar('metal', F.at(rx(13.4), -1.3, d), F.at(rx(13.4), 13.5, d), 0.5, 0.7, rib), k.bar('metal', F.at(rx(13.4), 13.3, d), F.at(rx(yT + 0.5), yT + 0.5, d), 0.5, 0.7, rib);
  k.detail(() => { for (let y = 15; y < yT; y += 2.4) k.bar('metal', F.at(rx(y), y, 0.4), F.at(rx(y), y, D + 0.1), 0.14, 0.14, L(STEEL)); for (const [u, y] of [[11.5, 34], [14.1, 34], [29, 30], [31.6, 30]] as const) F.box('metal', u, u + 1.9, y - 3.6, y + 0.8, D, D + 0.14, L(rgb(64, 60, 54), 0.14, 0)); });
  // posts of pale stone-coloured steel before the two lower storeys of glass
  for (let u = L0 + 0.5; u < 43; u += 3.05) F.box('metal', u - 0.07, u + 0.07, -1.3, 13, D + 0.02, D + 0.3, rib);
  // ---- street storey
  shops(k, F, L0, 42.6, 6.9, ['cafe', 'market', 'bakery', 'bank', 'cafe', 'lobby'], 12, { d: D - 0.6, door: 8, post: 1.52, col: rgb(150, 154, 152) });
  F.rect('metal', 43.5, F.len, -1.5, 7, -7, L(rgb(44, 46, 48), 1.5, 1.5)), k.quad('conc', F.at(43.5, 0.03, 0.2), F.at(F.len, 0.03, 0.2), F.at(F.len, 0.03, -7), F.at(43.5, 0.03, -7), L(rgb(84, 84, 82))), F.box('metal', F.len - 1, F.len, -1.5, 7, -7, 0, st), k.quad('metal', F.at(43.5, 7, -7), F.at(F.len, 7, -7), F.at(F.len, 7, 0), F.at(43.5, 7, 0), L(DARK, 1.5, 1.5)), (() => { const f = face(k, F.xz(43.5, 0), F.xz(43.5, -7)); f.rect('stone', 0, 7, -1.5, 7, 0, st); })();
  k.detail(() => {
    F.letters('sangam_burger', 30, 7.1, 0.75, { col: rgb(206, 190, 150), d: D + 0.6, t: 0.1, night: 1.2 }), F.letters('sangam_noodle', 21, 7.1, 0.7, { col: rgb(206, 204, 196), d: D + 0.6, t: 0.1, night: 1.1 }), F.letters('sangam_bank', 12.5, 7.1, 0.75, { col: rgb(206, 180, 110), d: D + 0.6, t: 0.1, night: 1.1 });
    // the way down to the cars: kerb stripes, a barrier, the pale green post with its P
    for (let i = 0; i < 6; i++) F.box('metal', 44.2, 44.5, 0.1 + i * 0.3, 0.4 + i * 0.3, -6, -5.7, L(i % 2 ? rgb(196, 160, 60) : DARK)); F.box('metal', 45, 53.5, 1, 1.1, -5.9, -5.8, L(rgb(200, 198, 190))), F.box('lamp', 47, 52, 6.9, 6.95, -4, -3.7, { col: rgb(255, 244, 222) }, true);
    { const p = F.xz(41.5, D + 3), y = land(p[0], p[1]); k.box('metal', p[0], y, p[1], 0.65, 3.6, 0.2, 0.9, L(rgb(158, 168, 140), 0, 1.2)); face(k, F.xz(40.9, D + 3.22), F.xz(42.1, D + 3.22)).letters('sangam_p', 0.6, y + 2.5, 0.7, { col: rgb(206, 208, 198), d: 0.01, t: 0.03, night: 0.8 }); }
    for (let i = 0; i < 4; i++) { const u = 10 + i * 8; planter(k, F, u, u + 4, D + 3.4, D + 4.4, land(...F.xz(u, 7)), 0.45, L(rgb(142, 140, 134), 1.2, 0), 500 + i * 15); }
  });
  // ---- the park side: eight upright ribs that come down, swell out and turn back under as a canopy
  { const sw = (t: number): [number, number] => { // (out, up) along the swelling from 26 m down to the canopy's inner edge
      const Z: [number, number][] = [[0.3, 30], [0.5, 25], [1.2, 20.5], [2.8, 16.6], [5.2, 13.6], [7.2, 11.2], [7.9, 9], [7.3, 7.2], [5.4, 6.2], [2.4, 5.9], [0, 5.9]], i = Math.min(Z.length - 2, Math.floor(t * (Z.length - 1))), f = t * (Z.length - 1) - i; return [Z[i][0] + (Z[i + 1][0] - Z[i][0]) * f, Z[i][1] + (Z[i + 1][1] - Z[i][1]) * f]; };
    skin(B, 0, B.len, 30, H, 0, { fh: 4, band: 0.8, pane: 1.4, col: rgb(96, 132, 138), mix: 0.14 }, 9);
    const M = 20, E0 = -0.4, E1 = 8.9;
    // (round the corner: along this side as far as the swelling stands out, and the same distance back on the street's)
    const P = (side: 0 | 1, e: 0 | 1, q: [number, number], o = 0): V3 => (side ? F.at(e ? E1 : -q[0] - o, q[1], q[0] + o) : B.at(e ? B.len + q[0] + o : E0, q[1], q[0] + o));
    for (let i = 0; i < M; i++) {
      const a = sw(i / M), b = sw((i + 1) / M), g = L(i < 12 ? rgb(78, 98, 102) : rgb(54, 64, 66), -0.012, 0.02, i < 12 ? 2 : -1);
      for (const side of [0, 1] as const) k.quad('glass', P(side, 0, b), P(side, 1, b), P(side, 1, a), P(side, 0, a), g, [[0, -i - 1], [side ? 6 : 16, -i - 1], [side ? 6 : 16, -i], [0, -i]]);
      k.quad('glass', B.at(E0, a[1], 0), B.at(E0, b[1], 0), P(0, 0, b), P(0, 0, a), L(rgb(60, 84, 88), 0, 0, -1)), k.quad('glass', F.at(E1, a[1], 0), P(1, 1, a), P(1, 1, b), F.at(E1, b[1], 0), L(rgb(60, 84, 88), 0, 0, -1));
      for (const u of every(E0, B.len, 8)) k.bar('metal', B.at(u, a[1], a[0] + 0.25), B.at(u, b[1], b[0] + 0.25), 0.3, 0.6, rib, [B.n[0], 0, B.n[1]]);
      for (const u of [3, 6, E1]) k.bar('metal', F.at(u, a[1], a[0] + 0.25), F.at(u, b[1], b[0] + 0.25), 0.3, 0.6, rib, [F.n[0], 0, F.n[1]]);
      k.bar('metal', P(0, 1, a, 0.15), P(0, 1, b, 0.15), 0.35, 0.5, rib);
    }
    for (const u of every(0, B.len - 0.3, 8)) B.box('metal', u, u + 0.3, 30, H + 0.6, 0, 0.75, rib);
    lobby(k, F, 0, 9, 0.05, 5.9, -0.3, 16), F.rect('stone', 0, 9, -1.5, 0.05, -0.28, L(FOOT, 1.2, 0));
    lobby(k, B, 0, B.len, 0.05, 5.9, -0.3, 15), B.rect('stone', 0, B.len, -1.5, 0.05, -0.28, L(FOOT, 1.2, 0));
    k.detail(() => { for (const u of every(2, B.len - 2, 5)) B.box('lamp', u - 0.15, u + 0.15, 5.84, 5.88, 2.5, 2.8, { col: rgb(255, 236, 200) }, true), B.wash(u - 1, u + 1, 5.7, 1, -0.2, rgb(96, 82, 58)); }); }
  // posts that stand free before the front by the steps to the park
  for (const [u, h] of [[6.4, 37], [3.6, 33]] as const) { const p = F.xz(u, 9.5); k.box('metal', p[0], -1, p[1], 0.2, h, 0.2, 0.9, rib); }
  F.letters('sangam_press', 47, H - 3.6, 1.7, { col: rgb(206, 208, 206), side: rgb(70, 92, 104), d: 0.1, t: 0.18, night: 1.2 }), B.letters('sangam_press', B.len / 2, H - 3.4, 1.5, { col: rgb(206, 208, 206), side: rgb(70, 92, 104), d: 0.8, t: 0.18, night: 1.2 });
}
