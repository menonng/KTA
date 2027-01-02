// 신논현역 crossing (docs/districts/gangnam.md 4, 5): 생명보험타워, two slabs of red brick and a third between them, cut by
// slits a floor apart, with black glass high up and white arches of steel on the roof; and 시티하이브, a white concrete box
// whose walls are all round holes, with tall three-cornered ways in at its foot.
import { inset, rgb, rng, shade, type Face, type Kit, type V2, type V3 } from '../../kit';
import { apron, bench, bollards, L, lobby, roofRow, strip, topGear, tree } from './parts';

const KQ: V2[] = [[8692.25, 5953.25], [8684.65, 5932.8], [8729.1, 5916.4], [8736.75, 5936.85]];
const RED = rgb(108, 56, 46), BR = L(RED, 0.2, 0.067, 2), INK = rgb(30, 34, 40);
export function lifeBrick(k: Kit) {
  const H = 118, G = 13.5, N = 24, FL = (H - G - 3) / N, F = k.faces(KQ);
  for (const f of F) {
    const l = f.len, long = l > 30;
    f.rect('brick', 0, l, G, H, 0, BR);
    if (long) {
      const z: [number, number][] = [[0.8, 14.4], [15.8, l - 15.8], [l - 14.4, l - 0.8]];
      // the two slots from foot to top
      for (const u of [14.4, l - 15.8]) f.box('glass', u + 0.05, u + 1.35, G, H - 1, -1.2, -1.2, { col: INK, aux: [0.03, 0.03, 0] }), f.rect('metal', u, u + 1.4, G, H, 0.02, L(rgb(26, 26, 28)));
      for (let j = 0; j < N; j++) {
        const y = G + j * FL + FL * 0.42, high = j >= N - 5;
        z.forEach(([a, b], q) => {
          if (high && q !== 1) return; if (high && j >= N - 3) return;
          const mid = q === 1, inn = mid ? (high ? 5.2 : j % 4 === 3 ? 0.8 : j % 2 ? 2.4 : 1.4) : 1.3;
          f.glass(a + inn, b - inn, y, y + 0.95, 0.02, { nu: Math.max(2, Math.round((b - a - 2 * inn) / 1.3)), nv: 1, col: INK, line: 0.03, use: 0 });
          k.detail(() => { f.box('brick', a + inn - 0.1, b - inn + 0.1, y - 0.12, y, 0, 0.1, L(shade(RED, 0.8), 0.2, 0.067, 2)); });
        });
      }
      // black glass high up: an oblong on each slab, a T between them
      const y0 = G + (N - 5) * FL, y1 = H - 3.2;
      for (const [a, b] of [z[0], z[2]]) { f.glass(a + 2.4, b - 2.4, y0, y1, 0.03, { nu: 6, nv: 5, col: INK, line: 0.04, use: 0 }); k.detail(() => { for (let q = 1; q < 5; q++) f.box('metal', a + 2.4, b - 2.4, y0 + (q * (y1 - y0)) / 5 - 0.1, y0 + (q * (y1 - y0)) / 5 + 0.1, 0.03, 0.2, L(rgb(196, 198, 196))); }); }
      { const [a, b] = z[1], c = (a + b) / 2; f.glass(a + 1.2, b - 1.2, y0 + 2 * FL, y1, 0.03, { nu: 9, nv: 3, col: INK, line: 0.04 }); f.rect('brick', c - 2.2, c + 2.2, y0 + 2 * FL, y0 + 3.4 * FL, 0.05, BR); }
    } else {
      // the ends: plain brick, a slit in the middle, courses that stand out every floor
      f.glass(l / 2 - 0.7, l / 2 + 0.7, G + 4, H - 6, 0.02, { nu: 1, nv: N - 2, col: INK, line: 0.03 });
      k.detail(() => { for (let j = 0; j < N; j++) f.box('brick', 0, l, G + j * FL, G + j * FL + 0.14, 0, 0.08, L(shade(RED, 0.85), 0.2, 0.067, 2)); });
    }
    // battlements and the coping
    f.box('brick', 0, l, H, H + 1.6, -0.6, 0, BR, true); for (let u = 0.2; u < l - 1; u += 2.4) f.box('brick', u, u + 1.2, H + 1.6, H + 2.5, -0.6, 0, BR, true);
    // the foot: three storeys between brick piers, the hall behind
    const n = Math.round(l / 7.9), w = l / n; for (let i = 0; i <= n; i++) { const u = Math.min(l - 1.1, Math.max(1.1, i * w)); f.box('brick', u - 1.1, u + 1.1, 0, G, -0.8, 0.25, BR); }
    f.box('brick', 0, l, G - 1.6, G, -0.8, 0.12, BR);
    lobby(k, f.part(1.1, l - 1.1, -0.1), { seed: 201 + Math.round(l), door: long && f.n[1] < 0, top: G - 1.6, name: long && f.n[1] < 0 ? 'gn_lifetower' : undefined, stone: RED, board: true, piers: 0 });
    apron(k, f, 6, rgb(130, 122, 114), 0.5);
    if (long) strip(k, f, 3, l * 0.3, 4.4, 5.6, 203, { trees: 2, th: 7.5 }), strip(k, f, l * 0.7, l - 3, 4.4, 5.6, 204, { trees: 2, th: 7.5 }); else k.detail(() => bollards(k, f.xz(2, 5.6), f.xz(l - 2, 5.6), 8));
  }
  k.cap('conc', KQ, H, L(rgb(118, 112, 106)));
  // the lower tower before its north side, and the two low wings beside that: the bookshop's halls
  const AQ: V2[] = [[8714.7, 5921.7], [8698.65, 5927.65], [8692.3, 5910.75], [8708.4, 5904.8]], HA = 90.5, NA = 18, FA = (HA - G - 2) / NA;
  for (const f of k.faces(AQ)) {
    const l = f.len; if (f.n[1] > 0.5) continue;
    f.rect('brick', 0, l, G, HA, 0, BR); f.box('brick', 0, l, HA, HA + 1.4, -0.6, 0, BR, true);
    for (let j = 0; j < NA; j++) { const y = G + j * FA + FA * 0.42, inn = j % 3 === 2 ? 1 : 2.6; f.glass(inn, l - inn, y, y + 0.95, 0.02, { nu: Math.max(2, Math.round((l - 2 * inn) / 1.3)), nv: 1, col: INK, line: 0.03 }); }
    for (const u of [0, l - 1.6]) f.box('brick', u, u + 1.6, 0, G, -0.8, 0.25, BR); f.box('brick', 0, l, G - 1.6, G, -0.8, 0.12, BR);
    lobby(k, f.part(1.6, l - 1.6, -0.1), { seed: 211 + Math.round(l), door: f.n[1] < -0.5, top: G - 1.6, name: f.n[1] < -0.5 ? 'gn_books' : undefined, stone: RED, piers: 0 }); apron(k, f, 5, rgb(130, 122, 114), 0.5);
  }
  k.cap('conc', AQ, HA, L(rgb(118, 112, 106)));
  for (const [wi, W] of ([[[8729.1, 5916.4], [8714.7, 5921.7], [8708.4, 5904.8], [8722.85, 5899.45]], [[8698.65, 5927.65], [8684.65, 5932.8], [8678.3, 5915.95], [8692.3, 5910.75]]] as V2[][]).entries()) {
    for (const f of k.faces(W)) {
      const l = f.len, out = wi ? f.n[0] < -0.5 || f.n[1] < -0.5 : f.n[0] > 0.5 || f.n[1] < -0.5; if (!out) continue;
      const n = Math.max(1, Math.round(l / 5)); for (let i = 0; i <= n; i++) { const u = Math.min(l - 0.6, Math.max(0.6, (i * l) / n)); f.box('brick', u - 0.6, u + 0.6, 0, 14, -0.6, 0.2, BR); }
      f.box('brick', 0, l, 11.8, 14, -0.6, 0.1, BR); f.glass(0.6, l - 0.6, 5.2, 11.8, -0.4, { nu: Math.round(l / 1.5), nv: 2, col: rgb(52, 60, 64), use: 2 });
      lobby(k, f.part(0.6, l - 0.6, -0.1), { seed: 215 + wi * 3 + Math.round(l), door: false, top: 5.2, stone: RED, piers: 0 }); apron(k, f, 5, rgb(130, 122, 114), 0.5);
      if (f.n[1] < -0.5) k.detail(() => f.letters(wi ? 'gn_cafe' : 'gn_books2', l / 2, 12.4, 0.8, { col: rgb(226, 222, 212), d: 0.12, t: 0.08, night: 1.5 }));
    }
    k.cap('conc', W, 14, L(rgb(118, 112, 106)));
  }
  // white arches of lattice over each slab's head, the plant between them
  const N0 = F.find((f) => f.len > 30 && f.n[1] < 0)!, D = 21.8;
  for (const [a, b] of [[0.8, 14.4], [N0.len - 14.4, N0.len - 0.8]]) for (const u of [a + 0.3, (a + b) / 2, b - 0.3]) {
    let p: V3 | null = null; for (let i = 0; i <= 10; i++) { const t = i / 10, q = N0.at(u, H + 1.6 + Math.sin(t * Math.PI) * 4.2, -0.3 - t * (D - 0.6)); if (p) k.bar('metal', p, q, 0.22, 0.22, L(rgb(196, 198, 196))); p = q; }
  }
  k.detail(() => { for (const [a, b] of [[0.8, 14.4], [N0.len - 14.4, N0.len - 0.8]]) for (let i = 1; i < 10; i++) { const t = i / 10, y = H + 1.6 + Math.sin(t * Math.PI) * 4.2; k.bar('metal', N0.at(a + 0.3, y, -0.3 - t * (D - 0.6)), N0.at(b - 0.3, y, -0.3 - t * (D - 0.6)), 0.12, 0.12, L(rgb(196, 198, 196))); } });
  topGear(k, inset(KQ, 6).map((p, i, r) => { const c = [(r[0][0] + r[2][0]) / 2, (r[0][1] + r[2][1]) / 2]; return [c[0] + (p[0] - c[0]) * 0.35, c[1] + (p[1] - c[1]) * 0.8] as V2; }), H, 205, { h: 3.6, col: RED });
  k.detail(() => { for (let i = 0; i < 5; i++) { const p = N0.xz(18 + i * 2.8, -4); tree(k, p[0], p[1], 3.4, 206 + i, { y: H }); } });
}

const HQ: V2[] = [[8774.2, 5804.8], [8752.85, 5812.1], [8745.25, 5790.0], [8766.6, 5782.7]];
const CHALK = rgb(190, 186, 176), WOOD = rgb(128, 96, 62);
export function hive(k: Kit) {
  const H = 69, PX = 1.58, PY = 1.37, R = 0.53, G = 11.2, c = L(CHALK, 3.16, 2.74), rows = Math.floor((H - 1.2) / PY);
  for (const [fi, f] of k.faces(HQ).entries()) {
    const l = f.len, mid = l / 2 + (fi % 2 ? 2.2 : -2.2), half = 4.6, ap = G, rn = rng(220 + fi);
    // the wall, open at its foot in a tall triangle and a lower one
    const tris: [number, number, number][] = [[mid, half, ap], [mid + (fi % 2 ? -9 : 9), 2.6, 6.2]];
    f.rect('conc', 0, l, G, H, 0, c);
    { const P = (u: number, y: number) => f.at(u, y, 0), T = [...tris].sort((a, b) => a[0] - a[1] - (b[0] - b[1])); let u = 0; for (const [m, h, a] of T) { k.quad('conc', P(u, 0), P(m - h, 0), P(m - h, G), P(u, G), c); k.tri('conc', P(m - h, 0), P(m, a), P(m - h, G), c); k.tri('conc', P(m, a), P(m + h, 0), P(m + h, G), c); k.tri('conc', P(m - h, G), P(m, a), P(m + h, G), c); u = m + h; } k.quad('conc', P(u, 0), P(l, 0), P(l, G), P(u, G), c); }
    for (const [m, h, a] of tris) {
      // the thickness of the wall round the way in, timber and glass behind it
      const P = (u: number, y: number, d: number) => f.at(u, y, d), s = L(shade(CHALK, 0.86)), d = -2.6;
      k.quad('conc', P(m - h, 0, 0), P(m - h, 0, -0.5), P(m, a, -0.5), P(m, a, 0), s), k.quad('conc', P(m, a, 0), P(m, a, -0.5), P(m + h, 0, -0.5), P(m + h, 0, 0), s);
      f.rect('metal', m - h, m + h, 0, a, d, L(WOOD, 0.9, 0)); if (a > 8) { f.glass(m - 1.6, m + 1.6, 0.1, 2.9, d + 0.05, { nu: 2, nv: 1, col: rgb(60, 66, 68), use: 2 }); k.detail(() => { f.letters('gn_hive', m - 2.1, a * 0.5, 0.34, { col: rgb(70, 66, 60), d: d + 0.02, t: 0.03, night: 0.6, align: 'right' }); f.wash(m - h + 1, m + h - 1, 0.2, 4, d + 0.03, rgb(90, 74, 50)); }); }
      k.quad('conc', P(m - h, 0.03, d), P(m + h, 0.03, d), P(m + h, 0.03, 0), P(m - h, 0.03, 0), L(rgb(120, 118, 112)));
    }
    // the holes: dark glass set in the wall, six-cornered from afar, round with a shaded rim near by
    const inTri = (u: number, y: number) => tris.some(([m, h, a]) => y < a + R + 0.25 && Math.abs(u - m) < h * (1 - (y - R - 0.25) / a) + R + 0.35);
    const disc = (u: number, y: number, n: number, r: number, d: number, col: [number, number, number], i: number, j: number) => { for (let q = 0; q < n - 2; q++) { const A = (t: number): V3 => f.at(u + Math.cos((t / n) * 6.2832 + 0.5236) * r, y + Math.sin((t / n) * 6.2832 + 0.5236) * r, d), uv = (t: number): V2 => [i + 0.5 + Math.cos((t / n) * 6.2832 + 0.5236) * 0.5, j + 0.5 + Math.sin((t / n) * 6.2832 + 0.5236) * 0.5]; k.tri('glass', A(0), A(q + 1), A(q + 2), { col, aux: [0, 0, 0] }, [uv(0), uv(q + 1), uv(q + 2)]); } };
    const o = fi * 40;
    for (let j = 0; j < rows; j++) for (let i = 0; i * PX + (j % 2 ? PX : PX / 2) < l - 0.5; i++) { const u = i * PX + (j % 2 ? PX : PX / 2), y = 1.1 + j * PY; if (u < 0.75 || inTri(u, y)) continue; const g = shade(rgb(44, 50, 56), 0.8 + 0.4 * rn()); disc(u, y, 6, R * 1.03, 0.02, g, o + i, j); k.detail(() => { disc(u, y, 10, R, 0.03, g, o + i, j); for (let q = 0; q < 5; q++) { const A = (t: number, r: number): V3 => f.at(u + Math.cos((t / 12) * 6.2832 + 0.5236) * r, y + Math.sin((t / 12) * 6.2832 + 0.5236) * r, 0.035); k.quad('conc', A(q, R), A(q + 1, R), A(q + 1, R * 1.12), A(q, R * 1.12), L(shade(CHALK, 0.62))); } }); }
    f.box('conc', 0, l, H, H + 1.1, -0.45, 0, c, true); apron(k, f, 5, rgb(136, 134, 128), 0.6);
    k.detail(() => { bench(k, f.xz(mid + 6, 3.4), f.xz(mid + 8.4, 3.4)); bollards(k, f.xz(1, 4.6), f.xz(l - 1, 4.6), 8); }); { const p = f.xz(mid - 7.5, 3.2); tree(k, p[0], p[1], 8.5, 230 + fi); }
  }
  // the garden on the roof: lawn, a frame of dark steel along one side, young trees
  k.cap('conc', HQ, H, L(rgb(120, 118, 112))); k.cap('conc', inset(HQ, 3.2), H + 0.05, L(rgb(84, 104, 70)));
  const f = k.faces(HQ)[0]; for (let u = 2; u < f.len - 1; u += 3.1) { f.box('metal', u - 0.08, u + 0.08, H, H + 2.9, -2.6, -2.44, L(rgb(50, 52, 54))); k.detail(() => f.box('metal', u - 0.06, u + 0.06, H + 2.8, H + 2.95, -2.6, -0.5, L(rgb(50, 52, 54)))); }
  f.box('metal', 1.9, f.len - 1, H + 2.9, H + 3.05, -2.7, -2.4, L(rgb(50, 52, 54)));
  k.detail(() => { for (let i = 0; i < 6; i++) { const p = f.xz(3 + i * 3.2, -19.5); tree(k, p[0], p[1], 3.2, 240 + i, { y: H }); } });
  roofRow(k, k.faces(HQ)[2], 3, 18, H, -1.5, 241, { units: 6, tank: 0 });
}
