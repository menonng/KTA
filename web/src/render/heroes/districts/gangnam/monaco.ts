// 부띠크 모나카 (docs/districts/gangnam.md 3): a block of blue-green glass in small panes, some of them pale, out of which boxes
// two to four storeys high are missing (a tree stands in each); its five shop floors behind white boughs that fork like trees.
import { rgb, rng, shade, type Face, type Kit, type V2 } from '../../kit';
import { fitOut } from '../../trades';
import { apron, frame, L, rect, roofRow, strip, topGear, tree } from './parts';

const P: V2[] = [[8748.0, 6595.45], [8760.75, 6590.75], [8764.05, 6599.35], [8761.9, 6600.05], [8763.9, 6605.7], [8766.25, 6604.9], [8765.5, 6602.75], [8769.7, 6601.3], [8776.35, 6619.15], [8771.75, 6620.9], [8770.3, 6617.1], [8763.7, 6619.6], [8765.2, 6623.6], [8768.25, 6622.55], [8769.75, 6626.8], [8753.45, 6633.05], [8751.65, 6628.5], [8744.55, 6631.2], [8746.3, 6635.75], [8730.2, 6642.15], [8726.8, 6633.25], [8729.5, 6632.2], [8727.45, 6626.95], [8725.25, 6627.8], [8725.8, 6629.3], [8721.4, 6631.0], [8714.7, 6613.25], [8720.6, 6611.1], [8719.5, 6608.05], [8717.4, 6608.8], [8715.55, 6603.8], [8726.85, 6599.35], [8729.75, 6607.1], [8749.6, 6599.65]];
const AX: V2 = [0.3545, 0.935], M = frame([8714.7, 6613.25], AX), H = 117, Y = 22.5, N = 27, FL = (H - Y) / (N - 5), SEA = rgb(48, 68, 84), WOOD = rgb(116, 84, 56), BONE = rgb(170, 168, 160);
/** Boxes missing from a wall: from u (share of its length), so wide (m), from floor j, n floors. */
type Gap = [number, number, number, number];
function wall(k: Kit, f: Face, gaps: Gap[], seed: number) {
  const l = f.len, R = rng(seed), G = gaps.map(([s, w, j, n]) => ({ a: Math.max(0, s * l - w / 2), b: Math.min(l, s * l + w / 2), y0: Y + j * FL, y1: Y + (j + n) * FL }));
  for (let j = 0; j < N - 5; j++) {
    const y = Y + j * FL, cuts = G.filter((g) => y >= g.y0 - 0.01 && y < g.y1 - 0.01).sort((p, q) => p.a - q.a); let u = 0;
    for (const g of [...cuts, { a: l, b: l }]) { if (g.a - u > 0.3) f.glass(u, g.a, y, y + FL, 0, { nu: Math.max(1, Math.round((g.a - u) / 1.2)), nv: 2, col: shade(SEA, 0.92 + 0.16 * R()), line: 0.011, use: 1 }); u = Math.max(u, g.b); }
  }
  // pale panes here and there, as the flats' own blinds and panels
  if (l > 4) for (let i = 0; i < l * 2.2; i++) { const a = Math.floor(R() * (l / 1.2 - 1)) * 1.2 + 0.06, y = Y + Math.floor(R() * (N - 5) * 2) * (FL / 2) + 0.08; if (G.some((g) => a + 1.1 > g.a && a < g.b && y + 1.5 > g.y0 && y < g.y1)) continue; f.rect('metal', a, a + 1.08, y, y + FL / 2 - 0.16, 0.03, L(R() < 0.5 ? rgb(150, 170, 172) : rgb(40, 56, 62), 0, 0)); }
  for (const g of G) {
    // the missing box: timber soffit and sides, a floor, glass at the back, a rail and a tree
    const d = -Math.min(5, l * 0.3), A = (u: number, y: number, e: number) => f.at(u, y, e), w = L(WOOD, 0.14, 0);
    f.glass(g.a, g.b, g.y0, g.y1, d, { nu: Math.max(1, Math.round((g.b - g.a) / 1.5)), nv: Math.round((g.y1 - g.y0) / FL), col: rgb(40, 50, 54), use: 1 });
    k.quad('metal', A(g.a, g.y1, 0), A(g.b, g.y1, 0), A(g.b, g.y1, d), A(g.a, g.y1, d), w), k.quad('conc', A(g.a, g.y0, d), A(g.b, g.y0, d), A(g.b, g.y0, 0), A(g.a, g.y0, 0), L(rgb(120, 118, 112)));
    if (g.a > 0.1) k.quad('metal', A(g.a, g.y0, 0), A(g.a, g.y0, d), A(g.a, g.y1, d), A(g.a, g.y1, 0), w); if (g.b < l - 0.1) k.quad('metal', A(g.b, g.y0, d), A(g.b, g.y0, 0), A(g.b, g.y1, 0), A(g.b, g.y1, d), w);
    const p = f.xz((g.a + g.b) / 2 + 0.8, d / 2); tree(k, p[0], p[1], Math.min(6.5, (g.y1 - g.y0) * 0.72), seed + Math.round(g.y0), { y: g.y0 });
    k.detail(() => { f.rect('glass', g.a, g.b, g.y0, g.y0 + 1.1, -0.06, { col: rgb(120, 150, 150), aux: [0.02, 0.02, -1] }); f.box('metal', g.a, g.b, g.y0 + 1.1, g.y0 + 1.15, -0.1, -0.02, L(rgb(150, 152, 154))); const q = f.xz(g.a + 1.2, d / 2); k.shrub(q[0], g.y0 + 0.1, q[1], 0.7, seed + 3); });
  }
}
/** White boughs before a front: trunks that fork twice, a beam over them. */
function boughs(k: Kit, f: Face, seed: number) {
  const l = f.len, n = Math.max(1, Math.round(l / 11)), w = l / n, R = rng(seed), c = L(BONE, 0, 0), e = 1.3;
  f.box('conc', -e, l + e, Y - 1.2, Y, 0.5, e, c, true);
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) * w + (R() - 0.5) * 2, fork = 6.5 + R() * 2.5, B = (a: [number, number], b: [number, number], t: number) => k.bar('conc', f.at(a[0], a[1], e - 0.35), f.at(b[0], b[1], e - 0.35), t, 0.7, c, [f.n[0], 0, f.n[1]]);
    B([u, 0], [u + (R() - 0.5), fork], 1.25);
    const m = 4; for (let j = 0; j < m; j++) { const x = i * w + ((j + 0.5) * w) / m, mid: [number, number] = [(u + x) / 2 + (R() - 0.5) * 1.5, fork + (Y - 1.2 - fork) * (0.4 + 0.2 * R())]; B([u, fork - 0.3], mid, 0.85), B(mid, [x, Y - 1.1], 0.6); if (R() < 0.7) B(mid, [x + (R() < 0.5 ? -1 : 1) * w * 0.14, Y - 1.1], 0.45); }
    k.detail(() => { const x0 = i * w, x1 = (i + 1) * w; B([x0 + 0.2, Y * 0.42 + R() * 2], [x0 + w * 0.22, Y - 1.1], 0.4), B([x1 - 0.2, Y * 0.36 + R() * 2], [x1 - w * 0.2, Y - 1.1], 0.4); });
  }
}
export function monaca(k: Kit) {
  // its outer oblong in the streets' own axes
  const st = P.map(([x, z]) => { const dx = x - 8714.7, dz = z - 6613.25; return [dx * AX[0] + dz * AX[1], dx * AX[1] - dz * AX[0]]; }), s0 = Math.min(...st.map((p) => p[0])), s1 = Math.max(...st.map((p) => p[0])), t0 = Math.min(...st.map((p) => p[1])), t1 = Math.max(...st.map((p) => p[1]));
  const hull = rect(M, s0, s1, t0, t1), names = ['gn_cafe', 'gn_bank', 'gn_monaca2', 'gn_salad', 'gn_gg24'] as const;
  // shop floors: glass set back behind the boughs, the shops' rooms at the ground
  for (const [i, f] of k.faces(hull).entries()) {
    const l = f.len, n = Math.round(l / 8), street = f.n[1] > 0.3;
    f.glass(0, l, 5, Y, -0.3, { nu: Math.round(l / 1.6), nv: 4, col: rgb(74, 98, 104), line: 0.035, use: 2 });
    for (let q = 0; q < n; q++) { const a = (q * l) / n + 0.4, b = ((q + 1) * l) / n - 0.4; if (street && q === Math.floor(n / 2)) { fitOut(k, f, a, b, 0.1, 4.2, -0.5, ['lobby'], 170 + i); k.detail(() => f.letters('gn_monaca', (a + b) / 2, 4.38, 0.42, { col: rgb(60, 62, 64), d: -0.2, t: 0.05, night: 1.2, fit: b - a - 1.5 })); } else { fitOut(k, f, a, b, 0.1, 4.2, -0.5, [(['cafe', 'bank', 'clothes', 'bakery', 'beauty', 'market'] as const)[(q + i * 2) % 6]], 171 + q + i * 9); k.detail(() => f.letters(names[(q + i) % 5], (a + b) / 2, 4.38, 0.4, { col: rgb(226, 226, 220), d: -0.2, t: 0.05, night: 1.5, fit: Math.min(4.5, b - a - 1.4) })); } f.box('metal', a - 0.8, a, 0, 4.2, -0.6, -0.3, L(rgb(70, 74, 76))); }
    f.box('metal', 0, l, 4.2, 5, -0.6, -0.25, L(rgb(64, 68, 70), 1.6, 0)); k.detail(() => f.wash(0.5, l - 0.5, 4.15, 1.2, -0.48, rgb(76, 70, 58)));
    boughs(k, f, 180 + i); apron(k, f, 4.5, rgb(140, 138, 132), 0.5);
    if (street) strip(k, f, 2, l - 2, 3.2, 4.3, 185, { trees: 5, th: 6.5 });
  }
  k.cap('conc', hull, Y, L(rgb(118, 118, 112)));
  // the tower on the map's own outline, with what is missing from it
  const F = k.faces(P), big = F.map((f, i) => [f.len, i]).filter(([l]) => l > 9).sort((a, b) => b[0] - a[0]).map(([, i]) => i), GAPS: Gap[][] = [[[0.12, 11, 2, 4], [0.86, 10, 10, 5], [0.45, 11, 17, 3], [0.1, 8, 18, 4]], [[0.86, 10, 4, 5], [0.16, 10, 13, 4], [0.6, 8, 0, 3]], [[0.5, 11, 7, 5], [0.12, 8, 17, 4], [0.9, 7, 1, 3]], [[0.14, 9, 1, 4], [0.84, 10, 11, 5]], [[0.5, 7, 4, 3], [0.5, 7, 15, 4]], [[0.4, 7, 9, 4]], [[0.5, 6, 3, 3], [0.5, 6, 16, 3]], [[0.5, 6, 10, 3]]];
  F.forEach((f, i) => { const g = big.indexOf(i); wall(k, f, g >= 0 && g < GAPS.length ? GAPS[g].filter(([, w]) => w < f.len * 0.8) : [], 190 + i); f.box('metal', -0.05, f.len + 0.05, H, H + 1.2, -0.5, 0.1, L(rgb(120, 136, 138), 2.4, 0), true); });
  k.cap('conc', P, H, L(rgb(112, 112, 108)));
  topGear(k, rect(M, s0 + 12, s1 - 12, t0 + 14, t1 - 14), H, 195, { h: 4.2, mast: 4 }); roofRow(k, F[big[0]], 3, F[big[0]].len - 3, H, -3, 196, { units: 8 });
  k.detail(() => { for (let i = 0; i < 6; i++) { const p = M(s0 + 6 + i * 5, t0 + 4); tree(k, p[0], p[1], 3.6, 197 + i, { y: H }); } });
}
