// 한강대로 410: the police station. A pale granite podium with a railed terrace, a blue glass box standing back on it, a tile
// stair tower with the badge, a second glass box behind (docs/districts/seoulstn.md: photographs, measures).
import { Face, rgb, type Hole, type Kit, type V2 } from '../../kit';
import { ashtray, bench, camera, condenserUnit, flag, mast, pipe, racks, sconce, win } from './bits';
import { DARK, DECK, L, STEEL, every, fins, front, kerb, rail, rect, roofTop } from './parts';

export function police(k: Kit) {
  const gran = L(rgb(184, 182, 175), 1.25, 0.62), dark = L(rgb(150, 147, 140), 1.25, 0.62), tile = L(rgb(182, 138, 122), 0.9, 0.45), mull = L(rgb(172, 188, 194));
  const blue = rgb(92, 142, 168), mint = rgb(150, 184, 172), pane = rgb(138, 160, 156), H = 8, BACK = 297;
  const P: V2[] = [[4221.2, 252.6], [4221.2, 307.8], [4236.3, 307.8], [4236.3, 303.6], [4243.5, 303.6], [4243.5, BACK - 0.4], [4258, BACK - 0.4], [4258, 252.6]];
  // ---- the podium
  for (const f of k.faces(P)) {
    if (f.n[0] < -0.9 && f.len > 40) {
      // the road: eleven bays of posts, a hall set back behind them, a row of windows with cut corners over it
      const n = 11, w = f.len / n, hs: Hole[] = Array.from({ length: n }, (_, i) => ({ u0: i * w + 0.85, u1: (i + 1) * w - 0.85, y0: 4.1, y1: 5.9 }));
      f.wall('stone', 0, f.len, 3.05, H, hs, gran);
      k.quad('stone', f.at(0, 3.05, -3), f.at(f.len, 3.05, -3), f.at(f.len, 3.05, 0), f.at(0, 3.05, 0), L(rgb(168, 165, 156), 1.25, 1.25));
      front(k, f, 0, f.len, 0, 3.05, n, 0.5, dark, ['lobby', 'office', 'office'], 2, { d: -3, door: [3, 7] });
      for (let i = 0; i <= n; i++) f.box('stone', i * w - (i ? 0.62 : 0), i * w + (i < n ? 0.62 : 0), 0, H + 0.1, -0.7, 0.34, gran);
      for (const h of hs) win(k, f, h, { deep: 0.28, wall: gran, col: pane, nu: 3, use: 0, sill: dark });
      k.detail(() => {
        for (const h of hs) for (const [u, e] of [[h.u0, 1], [h.u1, -1]] as const) for (const [y, g] of [[h.y0, 1], [h.y1, -1]] as const) f.plate('stone', [[u, y], [u + e * 0.24, y], [u, y + g * 0.24]], -0.2, 0.01, gran);
        for (let i = 0; i < n; i++) f.box('stone', i * w + 0.62, (i + 1) * w - 0.62, 3.05, 3.3, 0, 0.1, dark);
      });
      // a running text board and lamps over the doors, flags from the terrace, pipes down from its gutters
      f.box('metal', 17, 24, 3.3, 4.05, 0.36, 0.6, L(rgb(30, 32, 34)), true);
      f.letters('seoulstn_police_text', 20.5, 3.5, 0.34, { col: rgb(190, 74, 58), d: 0.61, t: 0.02, night: 1.6 });
      for (const [u, c] of [[14, rgb(206, 206, 202)], [15.4, rgb(48, 62, 116)], [12.6, rgb(48, 62, 116)]] as const) flag(k, f, u, H - 0.8, c);
      for (const i of [2, 5, 8]) pipe(k, f, i * w + 0.74, 0.05, H - 0.1, { d: 0.06, col: rgb(150, 148, 142) });
      for (const i of [3, 4, 7, 8]) sconce(k, f, i * w, 2.7, { d: 0.34, w: 0.07, warm: 0.9 });
      for (const i of [0, 5, 10]) camera(k, f, i * w + 0.3, 3.5, 0.34, i % 2 ? -0.6 : 0.6);
      // before it: troughs of box, round pines, a bench and a bin by the doors, racks, posts where cars could come up
      kerb(k, f, 0, f.len, 3, { beds: [[1.2, 4.2], [6.2, 9.2], [26.2, 29.2], [31.2, 34.2], [46.2, 49.2], [51.2, 54.2]], d: 0.5, post: 2.2, gap: 2.8, l: dark });
      k.detail(() => { for (const [u, h, s] of [[2.7, 4.6, 3], [27.7, 5.2, 7], [47.7, 4.8, 11], [52.7, 4.4, 15]]) { const p = f.xz(u, 0.8); k.pine(p[0], 0.3, p[1], h, s); } });
      bench(k, f, 21.3, 23.4, 1, 0), racks(k, f, 41, 0.9, 5), ashtray(k, ...f.at(25, 0, 0.9));
    } else if (f.n[1] > 0.9 && f.a[0] < 4222) {
      // the south end towards the crossing: two long windows upstairs with a pier between them, smaller ones below
      const hs: Hole[] = [{ u0: 1.1, u1: 6.1, y0: 4.1, y1: 5.9 }, { u0: 7.3, u1: 14.3, y0: 4.1, y1: 5.9 }, { u0: 2, u1: 5.2, y0: 1, y1: 2.6 }, { u0: 7.6, u1: 13.6, y0: 1, y1: 2.6 }];
      f.wall('stone', 0, f.len, 0, H, hs, gran);
      for (const h of hs) win(k, f, h, { deep: 0.28, wall: gran, col: pane, nu: Math.round((h.u1 - h.u0) / 1.5), nv: h.u1 - h.u0 > 4.5 ? 2 : 1, use: 0, sill: dark });
      f.box('stone', 6.35, 7.05, 0, H + 0.1, 0, 0.3, gran), f.box('stone', f.len - 0.5, f.len, 0, H + 0.1, 0, 0.3, gran), f.box('stone', 0, 0.5, 0, H + 0.1, 0, 0.3, gran);
      kerb(k, f, 0, f.len, 9, { beds: [[1, 6], [7.4, 14]], d: 0.35, l: dark });
      pipe(k, f, 6.2, 0.05, H, { col: rgb(150, 148, 142) }), camera(k, f, 14.6, 5, 0.3);
      for (const u of [0.25, 6.7]) sconce(k, f, u, 3.1, { d: 0.3, w: 0.07 });
    } else {
      const n = Math.floor(f.len / 3.4), hs: Hole[] = f.len > 6 ? Array.from({ length: n }, (_, i) => [4.3, 1.1].map((y) => ({ u0: ((i + 0.5) * f.len) / n - 1, u1: ((i + 0.5) * f.len) / n + 1, y0: y, y1: y + 1.5 }))).flat() : [];
      f.wall('stone', 0, f.len, 0, H, hs, gran);
      for (const h of hs) win(k, f, h, { deep: 0.25, wall: gran, col: pane, nu: 2, use: 0, sill: dark });
      if (f.len > 10) for (const u of [0.5, f.len - 0.5]) pipe(k, f, u, 0, H, { col: rgb(150, 148, 142) });
      if (f.len > 10) for (let i = 0; i < 4; i++) condenserUnit(f, ((i + 1) * f.len) / n, 0.1);
    }
    f.box('stone', 0, f.len, H, H + 0.16, -0.4, 0.14, dark);
    // the terrace's low railing between its stubs
    k.detail(() => {
      const m = Math.max(1, Math.round(f.len / 2.5));
      for (const u of every(0.15, f.len - 0.15, m)) f.box('stone', u - 0.15, u + 0.15, H + 0.16, H + 0.72, -0.36, -0.06, gran, true);
      for (const y of [0.36, 0.54, 0.7]) f.box('metal', 0.3, f.len - 0.3, H + y - 0.05, H + y, -0.24, -0.18, L(rgb(120, 118, 110)), true);
    });
  }
  k.cap('conc', P, H, L(rgb(132, 130, 124), 0.9, 0.9));
  // ---- the glass box on it: its top falls in a long slope towards the south
  const X0 = 4227.6, X1 = 4236.6, Z0 = 253.2, Z1 = 302, B = 8.9, prof: V2[] = [[0, 25.6], [15.5, 25.4], [24, 23.1], [48.8, 22.2]], cut = prof.map((p) => p[0]);
  const yAt = (u: number) => { const i = u <= 15.5 ? 0 : u <= 24 ? 1 : 2, [a, b] = [prof[i], prof[i + 1]]; return a[1] + ((b[1] - a[1]) * (u - a[0])) / (b[0] - a[0]); };
  const W = new Face(k, [X0, Z0], [X0, Z1]), E = new Face(k, [X1, Z1], [X1, Z0]), So = new Face(k, [X0, Z1], [X1, Z1]), No = new Face(k, [X1, Z0], [X0, Z0]);
  const mintL = L(mint, 1.12, 0.84), rim = (f: Face, u0: number, u1: number, y: number, h = 0.28) => f.box('metal', u0, u1, y, y + h, -0.2, 0.17, mull);
  for (const f of [W, E])
    for (let c = 0; c < 3; c++) {
      const a = cut[c], b = cut[c + 1], A = f === W ? a : 48.8 - b, C = f === W ? b : 48.8 - a, ya = yAt(f === W ? a : b), yb = yAt(f === W ? b : a), lo = Math.min(ya, yb), nv = Math.round((lo - B) / 1.7);
      f.glass(A, C, B, lo, 0, { nu: Math.round((b - a) / 1.12), nv, col: blue, line: 0.022, use: 0 });
      k.tri('glass', f.at(A, lo, 0), f.at(C, lo, 0), ya > yb ? f.at(A, ya, 0) : f.at(C, yb, 0), { col: blue, aux: [0, 0, 0] }, [[0, 0], [1, 0], [0, 1]]);
      k.bar('metal', f.at(A, ya, 0), f.at(C, yb, 0), 0.4, 0.28, mull);
      // the strip of opening lights at each floor: darker, a few of them pushed open
      for (let y = B + 2.4; f === W && y < lo - 1; y += 3.4) f.rect('metal', A, C, y, y + 0.42, 0.012, L(rgb(58, 82, 98), 1.12, 0));
      if (f === W) k.detail(() => { for (const u of [a + 3.36, a + 7.84]) for (const y of [B + 5.8, B + 9.2]) if (y < lo - 1 && u + 1 < b) k.quad('metal', f.at(u, y, 0.34), f.at(u + 1, y, 0.34), f.at(u + 1, y + 0.42, 0.03), f.at(u, y + 0.42, 0.03), L(rgb(112, 146, 162))), f.box('metal', u, u + 1, y - 0.02, y + 0.02, 0.32, 0.36, mull); });
    }
  k.detail(() => { for (const u of every(0, 48.8, 44)) fins('metal', W, [u], 0.05, B, yAt(u), 0, 0.14, mull); });
  // the pale stripe that runs down the front and up again, and the blind panels at its south end
  const stripe: V2[] = [[0, 18.9], [7, 18.7], [30, 15.1], [37, 17.9], [48.8, 17.6]];
  stripe.slice(1).forEach((q, i) => W.plate('metal', [stripe[i], q, [q[0], q[1] - 1.3], [stripe[i][0], stripe[i][1] - 1.3]], 0.02, 0.03, mintL));
  W.rect('metal', 40, 45, B + 0.2, 16.4, 0.03, mintL);
  // both ends: bands of pale panels storey by storey behind white posts
  const end = (f: Face, t: number, n: number, a: number, b: number, rows: number, head = 0) => {
    const s = f.len / n;
    f.glass(0, f.len, B, t, 0, { nu: n, nv: Math.round((t - B) / 1.68), col: blue, line: 0.022, use: 0 });
    fins('metal', f, every(0, f.len, n), 0.07, B, t, 0, 0.14, mull);
    for (let i = 0; i < rows; i++) { const y = t - head - (0.155 + (i * 0.655) / (rows - 1)) * (t - head - B); f.rect('metal', a * s, b * s, y - 1.7, y, 0.03, L(mint, s, 0.85)), f.rect('metal', a * s, b * s, y - 1.05, y - 0.8, 0.034, L(rgb(122, 158, 154), s, 0)); }
    if (head) f.rect('metal', 0, f.len, t - head, t, 0.02, L(rgb(62, 78, 84), s, 0));
    rim(f, 0, f.len, t - 0.16), rim(f, 0, f.len, B - 0.3, 0.3), rim(f, -0.08, 0.1, B, t - B), rim(f, f.len - 0.1, f.len + 0.08, B, t - B);
  };
  end(So, 22.2, 11, 4, 9, 4), end(No, 25.6, 11, 3, 8, 4);
  rim(W, 0, 48.8, B - 0.3, 0.3), rim(E, 0, 48.8, B - 0.3, 0.3);
  const box = rect(X0, Z0, X1, Z1);
  k.cap('metal', box, B - 0.3, L(rgb(150, 156, 158), 1.2, 1.2), true);
  for (let c = 0; c < 3; c++) k.quad('conc', W.at(cut[c], yAt(cut[c]) - 0.5, 0), W.at(cut[c + 1], yAt(cut[c + 1]) - 0.5, 0), W.at(cut[c + 1], yAt(cut[c + 1]) - 0.5, -9), W.at(cut[c], yAt(cut[c]) - 0.5, -9), L(DECK));
  // under the box: its shadowed foot on the terrace; lamps along the soffit
  k.ring('metal', rect(X0 + 1.2, Z0 + 1, X1, Z1 - 1.2), H, B - 0.3, L(rgb(70, 74, 76), 1.2, 0));
  k.detail(() => { for (let u = 3; u < 48; u += 4.4) W.box('lamp', u - 0.2, u + 0.2, B - 0.34, B - 0.3, -0.7, -0.5, { col: rgb(255, 234, 200) }, true); });
  // ---- the stair tower with its slit of glass, its lower part before it, and the second box
  const T = 23.5, LOW = 12.9, Z = 303.6, st = rect(X1 + 0.35, 268.5, 4243.5, Z), sf = new Face(k, [X1 + 0.35, Z], [4243.5, Z]), slit: Hole = { u0: 5, u1: 6.1, y0: LOW + 0.2, y1: T - 1.9 };
  for (const f of k.faces(st)) f.n[1] > 0.9 ? f.wall('stone', 0, f.len, 0, T, [slit], tile) : f.rect('stone', 0, f.len, 0, T, 0, tile);
  win(k, sf, slit, { deep: 0.25, wall: tile, col: rgb(74, 122, 152), nu: 1, nv: 7, use: 0, frame: rgb(150, 168, 176), sill: null });
  k.roof('stone', st, T + 0.15, 0.5, 0.35, tile);
  const low = rect(4238.4, 294, 4245.4, 304.6), lf = new Face(k, [4238.4, 304.6], [4245.4, 304.6]), lh: Hole = { u0: 4.6, u1: 5.6, y0: 1.2, y1: 11.2 };
  for (const f of k.faces(low)) f.n[1] > 0.9 ? f.wall('stone', 0, f.len, 0, LOW, [lh, { u0: 1.1, u1: 3.3, y0: 0, y1: 2.5 }], tile) : f.rect('stone', 0, f.len, 0, LOW, 0, tile);
  win(k, lf, lh, { deep: 0.25, wall: tile, col: rgb(74, 122, 152), nu: 1, nv: 7, use: 0, frame: rgb(150, 168, 176), sill: null });
  k.cap('conc', low, LOW - 0.3, L(DECK)), k.faces(low).forEach((f) => f.box('stone', 0, f.len, LOW, LOW + 0.14, -0.3, 0.06, tile));
  // (its steel door, the stone steps to it, a hood, a lamp, spikes against pigeons)
  lf.reveal('stone', { u0: 1.1, u1: 3.3, y0: 0, y1: 2.5 }, 0.3, tile), lf.rect('metal', 1.1, 3.3, 0, 2.5, -0.3, L(rgb(86, 92, 96), 1.1, 0));
  k.detail(() => {
    for (const u of [1.95, 2.35]) lf.box('metal', u, u + 0.05, 0.9, 1.3, -0.3, -0.2, L(STEEL));
    lf.box('metal', 0.8, 3.6, 2.7, 2.8, 0, 1, L(rgb(120, 124, 126)), true), lf.box('lamp', 2, 2.4, 2.66, 2.7, 0.4, 0.5, { col: rgb(255, 232, 194) }, true);
    for (let u = 0.1; u < 7; u += 0.35) k.bar('metal', lf.at(u, LOW + 0.14, -0.05), lf.at(u + 0.08, LOW + 0.38, -0.02), 0.02, 0.02, L(DARK));
  });
  camera(k, lf, 3.9, 3.2), pipe(k, lf, 6.7, 0, LOW, { col: rgb(140, 112, 102) });
  { const p = lf.xz(6.1, 1.2); k.detail(() => k.pine(p[0], 0, p[1], 4, 21)); }
  const X2 = 4258, TOP = 23.9, S2 = new Face(k, [4243.5, BACK], [X2, BACK]), E2 = new Face(k, [X2, BACK], [X2, 250.5]), N2 = new Face(k, [X2, 250.5], [4243.5, 250.5]), W2 = new Face(k, [4243.5, 250.5], [4243.5, BACK]);
  end(S2, TOP, 12, 2, 9, 5, 1.3), end(N2, TOP, 12, 2, 9, 5, 1.3);
  for (const f of [E2, W2]) f.glass(0, f.len, B, TOP, 0, { nu: Math.round(f.len / 1.2), nv: 9, col: blue, line: 0.022, use: 0 }), rim(f, 0, f.len, TOP - 0.16), rim(f, 0, f.len, B - 0.3, 0.3);
  const two = rect(4243.5, 250.5, X2, BACK);
  k.cap('metal', two, B - 0.3, L(rgb(150, 156, 158), 1.2, 1.2), true), k.cap('conc', two, TOP - 1.2, L(DECK));
  k.detail(() => k.ring('metal', rect(4243.7, 250.7, X2 - 0.2, BACK - 0.2).reverse(), TOP - 1.2, TOP - 0.05, L(rgb(110, 116, 118), 1.2, 0)));
  // ---- roofs: the screen to the square, aerials, a camera mast, coolers; rails
  roofTop(k, two, TOP + 0.02, TOP - 1.2, 9, { gear: 6, rail: true });
  { const s = new Face(k, W.xz(27.5, -1.2), W.xz(37.5, -1.2)), y = 23;
    s.box('metal', 0, 10, y, y + 6.6, -1.1, 0, L(rgb(54, 56, 62), 1.6, 1.6), true), s.rect('face', 0.35, 9.65, y + 0.35, y + 6.25, 0.02, { col: rgb(62, 78, 118), aux: [0.5, 1, 0] }), s.rect('face', 0.35, 9.65, y + 0.35, y + 1.9, 0.03, { col: rgb(176, 184, 190), aux: [0.45, 0.9, 0] });
    s.letters('seoulstn_police_led', 5, y + 3, 1.7, { col: rgb(226, 228, 224), d: 0.03, t: 0.01, day: 0.7, night: 1.3, fit: 8.6 }), s.letters('seoulstn_police_ban2', 5, y + 0.75, 0.75, { col: rgb(54, 66, 100), d: 0.04, t: 0.01, day: 0.3, night: 0.6 });
    for (const u of [1, 5, 9]) s.box('metal', u - 0.12, u + 0.12, y - 1.2, y, -0.9, -0.5, L(DARK)), k.detail(() => k.bar('metal', s.at(u, y - 1, -3.4), s.at(u, y + 5, -1), 0.14, 0.14, L(DARK))); }
  for (const u of [44.6, 45.6, 46.8, 47.4]) mast(k, W.xz(u, -1.4), yAt(u) - 0.5, 3.1 - (u % 1));
  mast(k, W.xz(40.5, -1), 21.8, 4.6, true);
  rail(W, 1, 26.5, 24.9, -0.9, 0.7, L(STEEL), 3);
  // ---- the badge on the tower, badge and name on the road front (the eagle of the police, much simplified)
  const eagle = (f: Face, u: number, y: number, s: number, d: number) => {
    const g = { col: rgb(206, 160, 62), aux: [0.12, 1.1, 0] as [number, number, number] }, side = L(rgb(70, 56, 30)), X = (p: number[][], e = 1): V2[] => p.map(([a, b]) => [u + a * e * s, y + b * s]);
    for (const e of [-1, 1]) for (let i = 0; i < 5; i++) { const a = 0.62 - i * 0.2, r = 1.32 - i * 0.13; f.plate('face', X([[0.12, 0.08 - i * 0.07], [0.12, -0.02 - i * 0.07], [0.5, -0.06 - i * 0.09], [Math.cos(a) * r, Math.sin(a) * r * 0.9 - 0.08], [Math.cos(a) * r - 0.06, Math.sin(a) * r * 0.9 + 0.03]], e), d + i * 0.02, d + 0.1 + i * 0.02, g, side); }
    f.plate('face', X([[-0.17, 0.05], [-0.13, 0.3], [0, 0.42], [0.1, 0.36], [0.24, 0.27], [0.12, 0.24], [0.17, 0.05], [0.12, -0.2], [-0.12, -0.2]]), d, d + 0.22, g, side);
    const ro = (r: number, n: number, t: number, c: typeof g) => f.plate('face', X(Array.from({ length: n * 2 }, (_, i) => { const a = (i * Math.PI) / n, q = i % 2 ? r * 0.86 : r; return [Math.cos(a) * q, Math.sin(a) * q - 0.46]; })), d, d + t, c, side);
    ro(0.44, 10, 0.16, g), ro(0.2, 12, 0.2, { col: rgb(160, 62, 56), aux: [0.1, 0.7, 0] });
    f.plate('face', X([[-0.2, -0.47], [-0.1, -0.42], [0.1, -0.5], [0.2, -0.45], [0.14, -0.6], [0, -0.66], [-0.14, -0.6]]), d + 0.2, d + 0.21, { col: rgb(56, 76, 130), aux: [0.1, 0.7, 0] }, side);
  };
  eagle(sf, 2.5, 21.3, 1.15, 0.05), eagle(W, 3.2, 23.3, 1.4, 0.16);
  W.letters('seoulstn_police', 6.4, 22.3, 1.7, { col: rgb(108, 116, 130), side: rgb(70, 76, 84), d: 0.18, t: 0.2, night: 1.1, day: 0.2, align: 'left' });
  W.letters('seoulstn_police_ban2', 12.6, 20.7, 1, { col: rgb(206, 170, 84), side: rgb(120, 92, 40), d: 0.18, t: 0.14, night: 1.1, day: 0.1 });
}
