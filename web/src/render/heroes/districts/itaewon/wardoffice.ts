// 이태원: the ward office by 녹사평대로, a long glass body whose ends lean out and whose roof runs far over its street front;
// the stone wedge of the ward council before it, and the white hoarding round the site south of them.
import { Face, rgb, rng, shade, type Kit, type Look, type RGB, type V2, type V3 } from '../../kit';
import { fitOut } from '../../trades';
import { DARK, G, L } from './parts';

/**
 * Plan from the map (the roof's edge). Heights and leans from nine street photographs of 2025 whose cameras were
 * fitted together with the map's west edge; published: ten storeys, 44.6 m over the lowest ground.
 * y 0 is the street before it (the land stands 6 m higher along the body, 6 m lower at the hoarding's far end).
 */
export function wardOffice(k: Kit) {
  const N: V2 = [5698.05, 2700.85], S: V2 = [5740.6, 2789.4], NE: V2 = [5729.1, 2694.3], SE: V2 = [5771.85, 2770.45];
  const W = new Face(k, N, S), P = (u: number, d: number): V2 => W.xz(u, d), at = (p: V2, y: number): V3 => [p[0], y, p[1]];
  const LEN = W.len, H = 36.5, B = 9, LEAN = 10.5, R = rng(358);
  const blue = rgb(44, 84, 112), dark = rgb(38, 52, 62), brown = L(rgb(52, 45, 44)), stone = L(rgb(166, 167, 165), 1.2, 0.6), white = L(rgb(180, 181, 179), 1.8, 0.9);
  /** The land over the street before it: up the slope to the forecourt (read from the game's land, each 10 m along and 8 m out). */
  const land = (u: number, d: number) => { const A = [[5.7, 5.7, 5.9, 5.9, 5.6, 5.2, 5], [5.5, 5.3, 4.9, 4.7, 4.8, 4.7, 4.3], [4.4, 4.2, 3.3, 2.8, 2.9, 3, 3.3], [3.2, 2.6, 1.7, 1.1, 1, 1.2, 1.8], [2, 1, 0.1, 0, -0.1, -0.2, 0.6]], f = (v: number, n: number) => { const q = Math.max(0, Math.min(n - 1.001, v)); return [Math.floor(q), q % 1]; }, [i, a] = f((d - 12) / 8, 5), [j, b] = f(u / 10, 7); return (A[i][j] * (1 - b) + A[i][j + 1] * b) * (1 - a) + (A[i + 1][j] * (1 - b) + A[i + 1][j + 1] * b) * a; };
  const gl = (col: RGB, pw: number, ph: number, line = 0.04, use = 0): Look => ({ col, aux: [-line / pw, line / ph, use] });
  /** Curtain wall between two slanted edges: a..b at its foot, c..d at its head (seen from outside, a and c on the left). */
  const curtain = (a: V3, b: V3, c: V3, d: V3, rows: number, nu: number, cols: RGB[], seed: number) => {
    const m = (p: V3, q: V3, t: number): V3 => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
    for (let i = 0; i < rows; i++)
      for (const [f0, f1, sp] of [[0, 0.3, 1], [0.3, 1, 0]] as const) {
        const t0 = (i + f0) / rows, t1 = (i + f1) / rows, q: [V3, V3, V3, V3] = [m(a, c, t0), m(b, d, t0), m(b, d, t1), m(a, c, t1)];
        const n = sp ? nu : Math.round(nu / 2), o = seed * 31 + i * 7;
        k.quad('glass', ...q, { col: sp ? shade(cols[1], 0.9 + R() * 0.2) : shade(cols[0], 0.88 + R() * 0.24), aux: [-0.04, 0.025, sp ? -1 : 0] }, [[o, i], [o + n, i], [o + n, i + 1], [o, i + 1]]);
      }
  };
  // ---- the body: street front set back under the roof (2 m in the north, 8 m in the south), upright; both ends leaning
  const F = new Face(k, P(0, -2), P(LEN, -8)), lo = (y: number) => (LEAN * (H - y)) / (H - B), hi = (y: number) => F.len - lo(y), YN = 32.6, YS = 28.4, head = (u: number) => YN + ((YS - YN) * u) / F.len;
  const ST = 3.5, poly = (r: V2[], d: number, m: 'glass' | 'metal', l: Look, uv: (p: V2) => V2) => { for (let i = 1; i + 1 < r.length; i++) k.tri(m, F.at(...r[0], d), F.at(...r[i], d), F.at(...r[i + 1], d), l, [uv(r[0]), uv(r[i]), uv(r[i + 1])]); };
  for (let i = 0; B + i * ST < YN; i++)
    for (const [f0, f1, sp] of [[0, 0.24, 1], [0.24, 1, 0]] as const) {
      const y0 = B + (i + f0) * ST, y1 = B + (i + f1) * ST, uh = (y: number) => ((y - YN) / (YS - YN)) * F.len;
      if (y0 >= YN) continue;
      const r: V2[] = [[lo(y0), y0]], e = Math.min(hi(y0), uh(y0));
      r.push([e, y0]);
      if (y1 <= head(hi(y1))) r.push([hi(y1), y1]);
      else { if (e >= hi(y0) - 0.01) { const u = hi(YS + 0.35); r.push([u, head(u)]); } if (y1 < head(lo(y1))) r.push([Math.min(uh(y1), hi(y1)), y1]); }
      r.push(y1 < head(lo(y1)) ? [lo(y1), y1] : [lo(YN), head(lo(YN))]);
      poly(r, 0, sp ? 'metal' : 'glass', sp ? L(rgb(58, 84, 98), 1.5, 0) : gl(blue, 1.5, 2.66, 0.05), ([u, y]) => (sp ? [u, y] : [u / 1.5 + i * 40, i + 1 + (y - y0) / 2.66]));
    }
  // brown fins before the windows, in bunches that change places from storey to storey
  for (let i = 0; i < 6; i++) {
    const y0 = B + i * ST + 0.7, y1 = y0 + 2.75, end = Math.min(hi(y1), ((y1 - YN) / (YS - YN)) * F.len) - 1;
    for (let u = lo(y0) + 1.2 + R() * 1.5; u < end; ) {
      const n = 2 + Math.floor(R() * 5);
      for (let j = 0; j < n && u < end; j++, u += 0.78) F.box('metal', u, u + 0.34, y0, y1, 0.05, 0.42, brown);
      u += 0.9 + R() * 2.4;
    }
  }
  // the roof's dark underside, from its edge down to the head of the front
  { const a = W.at(0, H, 0), b = W.at(LEN, H, 0), c = F.at(hi(YS), YS + 0.3), d = F.at(lo(YN), YN - 0.3), l = L(rgb(46, 56, 64), 1.2, 1.2); k.quad('metal', d, c, b, a, l, [[0, 0], [LEN, 0], [LEN, 9], [0, 9]]);
    const m = (p: V3, q: V3, t: number): V3 => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t - 0.04, p[2] + (q[2] - p[2]) * t], rib = L(rgb(30, 38, 44)), gut = L(rgb(70, 84, 92));
    k.detail(() => { // its ribs, and a gutter a third of the way down
      for (let i = 1; i < 33; i++) k.bar('metal', m(a, b, i / 33), m(d, c, i / 33), 0.07, 0.12, rib);
      for (const t of [0.34, 0.67]) k.bar('metal', m(a, d, t), m(b, c, t), 0.1, 0.1, gut);
    }); }
  // ends and back
  const n0 = F.at(lo(B), B), s0 = F.at(hi(B), B), E = new Face(k, SE, NE), e1 = E.at(LEAN, B, -1.5), e0 = E.at(E.len - LEAN, B, -1.5);
  curtain(e0, n0, at(NE, H), at(N, H), 8, 34, [rgb(46, 88, 104), rgb(40, 66, 84)], 3);
  curtain(s0, e1, at(S, H), at(SE, H), 8, 36, [rgb(70, 106, 116), rgb(60, 92, 104)], 5);
  curtain(e1, e0, at(SE, H), at(NE, H), 8, 58, [rgb(46, 84, 104), rgb(40, 62, 80)], 7);
  // (the ends run on past the front: their glass from inside, on a lattice of posts)
  for (const [c, f, g] of [[N, F.at(lo(YN), YN), n0], [S, F.at(hi(YS), YS), s0]] as const) {
    const t = at(c, H), l = gl(rgb(96, 146, 150), 1.5, 1.5, 0.05, -1), uv: [V2, V2, V2] = [[0, 0], [0, 12], [6, 18]];
    k.tri('glass', g, f, t, l, uv), k.tri('glass', f, g, t, l, [uv[1], uv[0], uv[2]]);
    k.bar('metal', g, t, 0.35, 0.3, L(rgb(112, 124, 128)));
  }
  for (const [a, b] of [[N, S], [S, SE], [SE, NE], [NE, N]] as const) k.bar('metal', at(a, H + 0.05), at(b, H + 0.05), 0.5, 0.5, L(rgb(120, 130, 134)));
  k.cap('conc', [N, S, SE, NE], H, L(rgb(120, 121, 118), 1.2, 1.2));
  // on the roof: plant rooms, and a slanting frame of solar cells by the north-east corner
  W.box('metal', 34, 66, H, H + 2.6, -21, -11, L(rgb(140, 146, 148), 1.2, 0), true);
  { const q = (u: number, d: number, y: number) => W.at(u, y, d), pv = L(rgb(44, 48, 56), 1, 1.6);
    k.quad('metal', q(5, -9, H + 1.2), q(26, -9, H + 1.2), q(26, -29, H + 4.4), q(5, -29, H + 4.4), pv, [[0, 0], [21, 0], [21, 20], [0, 20]]), k.quad('metal', q(26, -9, H + 1.1), q(5, -9, H + 1.1), q(5, -29, H + 4.3), q(26, -29, H + 4.3), L(rgb(150, 156, 158), 1, 1.6), [[0, 0], [21, 0], [21, 20], [0, 20]]);
    for (const u of [6, 15.5, 25]) for (const [d, y] of [[-10, 1.3], [-28, 4.2]]) k.bar('metal', q(u, d, H), q(u, d, H + y), 0.25, 0.25, L(rgb(168, 172, 172))); }
  // ---- under it: hall of glass, stone block, posts; the pale folded sheet at the north corner
  { const u = (p: V3): V3 => [p[0], B, p[2]]; k.quad('metal', u(n0), u(e0), u(e1), u(s0), L(rgb(150, 156, 158), 1.5, 1.5), [[0, 0], [30, 0], [30, 76], [0, 76]]); }
  const X = new Face(k, F.xz(16, -1.6), F.xz(74, -1.6)), xb = new Face(k, F.xz(74, -24), F.xz(16, -24));
  // (the hall of counters behind clear glass: a desk to ask at, numbers called over each window)
  fitOut(k, X, 0, 32, 5.5, B - 0.1, 0, ['lobby', 'bank', 'bank', 'cafe', 'office'], 0), X.rect('conc', 0, 32, -4, 5.5, 0, stone);
  for (let u = 0; u <= 32; u += 1.6) X.box('metal', u - 0.035, u + 0.035, 5.5, B, -0.02, 0.14, L(DARK));
  for (const y of [5.5, 7.9, B - 0.06]) X.box('metal', 0, 32, y - 0.04, y + 0.04, -0.02, 0.12, L(DARK));
  k.detail(() => {
    for (const u of [25.6, 27.2, 28.8, 30.4]) { // two pairs of doors: rails, long handles, a mat
      X.box('metal', u + 0.05, u + 1.55, 5.56, 5.7, 0.02, 0.1, L(rgb(176, 180, 182))), X.box('metal', u + 0.05, u + 1.55, 7.72, 7.84, 0.02, 0.1, L(rgb(176, 180, 182)));
      const h = (Math.round((u - 25.6) / 1.6) % 2 ? u + 0.2 : u + 1.36); X.box('metal', h, h + 0.04, 6.2, 7.3, 0.12, 0.17, L(rgb(196, 198, 200)));
    }
    X.box('conc', 25.4, 32.2, 5.5, 5.62, 0.05, 2.2, L(rgb(64, 66, 68)));
    for (let i = 0; i < 12; i++) X.box('conc', 0.4 + i * 2.05, 2.1 + i * 2.05, 5.5, 5.95, 0.5, 1.15, L(rgb(132, 132, 128))), k.shrub(...X.at(1.25 + i * 2.05, 5.9, 0.82), 0.42, 300 + i);
    for (let i = 0; i < 9; i++) { const p = W.xz(37 + i * 2.2, 13); k.tube('metal', p[0], p[1], 0.06, 5, 6.7, L(rgb(150, 154, 156)), 8), k.tube('metal', p[0], p[1], 0.065, 6.35, 6.5, L(rgb(196, 168, 60)), 8); }
    for (const u of [18, 24, 30]) { const a = W.at(u, 6.05, 14), b = W.at(u + 2.2, 6.05, 14); k.bar('metal', a, b, 0.5, 0.07, L(rgb(122, 88, 62))); for (const t of [0.15, 0.85]) k.bar('metal', [a[0] + (b[0] - a[0]) * t, 5.4, a[2] + (b[2] - a[2]) * t], [a[0] + (b[0] - a[0]) * t, 6, a[2] + (b[2] - a[2]) * t], 0.06, 0.4, L(DARK)); }
  });
  // red pines up the slope between it and the road, a hedge at its foot
  for (let i = 0; i < 17; i++) { const u = -6 + i * 3.7 + R() * 2, d = 19 + ((i * 7) % 5) * 4.6 + R() * 2; if (u > 54 && d > 4) continue; const p = W.xz(u, d); k.pine(p[0], land(u, d) - 0.3, p[1], 8 + R() * 3.6, 40 + i); }
  for (let i = 0; i < 44; i++) { const u = -6 + i * 1.45, d = 41.5 + R() * 0.8, p = W.xz(u, d); k.shrub(p[0], land(u, d) - 0.05, p[1], 0.62 + R() * 0.25, 500 + i); }
  for (let i = 0; i < 4; i++) { const p = W.xz(94 + i * 2, 33 - i); k.tube('metal', p[0], p[1], 0.07, 0, 12, L(rgb(196, 198, 200)), 8), k.tube('metal', p[0], p[1], 0.14, 12, 12.2, L(rgb(190, 170, 110)), 8), k.tube('conc', p[0], p[1], 0.4, 0, 1.9, L(rgb(150, 150, 146)), 10); }
  X.rect('conc', 32, 58, -4, B, 0, stone);
  for (const u of [35, 41, 47, 53]) X.glass(u, u + 3.4, 6.6, 7.8, 0.02, { nu: 3, nv: 1, col: dark, line: 0.05 });
  xb.rect('conc', 0, 58, -4, B, 0, stone);
  for (const [a, b] of [[F.xz(74, -1.6), F.xz(74, -24)], [F.xz(16, -24), F.xz(16, -1.6)]] as const) { const f = new Face(k, a, b); f.glass(0, f.len, -4, B, 0, { nu: 14, nv: 5, col: rgb(52, 74, 90), line: 0.06, use: 3 }); }
  k.tri('metal', F.at(LEAN + 1.5, 5.2, 0.15), F.at(LEAN + 25, B, 0.15), F.at(LEAN, B, 0.15), L(rgb(172, 186, 190), 1.5, 0.8), [[0, 0], [24, 4], [0, 4]]);
  for (const u of [77, 82, 86]) for (const d of [-1.5, -12, -22]) { const p = F.xz(u, d); k.tube('conc', p[0], p[1], 0.55, -5, B, L(rgb(172, 170, 162)), 12); }
  // the entrance: a glass porch
  F.box('metal', 40, 50, 8.4, 8.7, -1.6, 4.5, L(rgb(180, 186, 188))), X.rect('lamp', 25, 33, 8.36, 8.4, 0.4, L(rgb(250, 244, 226)));
  for (const u of [40.6, 49.4]) { const p = F.xz(u, 4); k.tube('metal', p[0], p[1], 0.12, 0, 8.4, L(rgb(170, 174, 174)), 8); }
  // names on the front
  F.letters('itaewon_gu', 80.5, 22.6, 2.3, { col: rgb(196, 178, 128), d: 0.62, t: 0.14, day: 0.1, night: 0.95 });
  { const m = F.part(0, F.len, 0.6), g = G(rgb(92, 160, 112), 0.08, 0.7); for (const s of [-1, 1]) k.tri('face', m.at(73.4 + s * 0.15, 25.2), m.at(73.4 + s * (s < 0 ? 1.7 : 0.6), 22.6), m.at(73.4 + s * (s < 0 ? 0.6 : 1.7), 22.6), g); }

  // ---- the council's wedge and the glass hall beside it, on the slope down to the street
  const T0 = 60, T1 = 74, TOP = 7.2, V = (u: number, d: number, y: number): V3 => W.at(u, y, d);
  { const g = new Face(k, P(T0, 40), P(T1, 41.5)), n = new Face(k, P(T0, 6), P(T0, 40)), e = new Face(k, P(87, 6), P(T0, 6));
    for (const [f, w, e] of [[g, 1.5, 0], [n, 1.6, 6.9]] as const) {
      f.rect('conc', 0, f.len, -5, 0.4, 0, stone);
      for (const [a, b, t] of [[0.4, 3.5, ['cafe', 'lobby', 'books']], [3.8, 6.8, ['office', 'books', 'office']]] as const) {
        // (by the corner one looks through into the rooms of the street side)
        fitOut(k, f, 0, f.len - e, a, b, 0, t, e ? 1 : 0), e && f.pane(f.len - e, f.len, a, b, 0, 0.1, 1.15);
        f.box('metal', 0, f.len, b, b + 0.3, -0.05, 0.18, L(rgb(178, 182, 180)));
        const c = Math.round(f.len / w);
        for (let i = 0; i <= c; i++) f.box('metal', (i * f.len) / c - 0.03, (i * f.len) / c + 0.03, a, b, -0.02, 0.12, L(rgb(66, 76, 78)));
        f.box('metal', 0, f.len, a + 2.1, a + 2.15, -0.02, 0.1, L(rgb(66, 76, 78)));
      }
    }
    e.rect('conc', 0, e.len, -2, TOP, 0, stone);
    k.cap('conc', [P(T0, 40), P(T1, 41.5), P(87, 40), P(87, 6), P(T0, 6)], TOP - 0.1, L(rgb(82, 92, 62), 0, 0));
    for (let i = 0; i < 9; i++) { // pines of the terrace
      const p = P(T0 + 2.5 + (i % 3) * 4 + R(), 34 - i * 2.9 + R()), h = 4 + R() * 1.6;
      k.pine(p[0], TOP - 0.2, p[1], h * 1.25, 60 + i);
    } }
  { // stone: the street face rising to its corner, the corner leaning out, the long side with its slits
    const f = new Face(k, P(T1, 41.5), P(91, 46)), n = f.len, A = V(91, 46, 9.8), a0 = f.at(n - 3.4, -5), Z = V(87, 11, 9), z0 = V(86.2, 11.4, -3);
    const face: V2[] = [[0, 4.9], [n - 1.127, 4.9], [n, 9.8], [0, 7.4]];
    for (const t of [[0, 1, 2], [0, 2, 3]]) { const p = t.map((i) => face[i]); k.tri('conc', f.at(...p[0]), f.at(...p[1]), f.at(...p[2]), white, p as [V2, V2, V2]); }
    const leg: V2[] = [[n - 6.4, -5], [n - 3.4, -5], [n - 1.127, 4.9], [n - 4.1, 4.9]];
    for (const t of [[0, 1, 2], [0, 2, 3]]) { const p = t.map((i) => leg[i]); k.tri('conc', f.at(...p[0]), f.at(...p[1]), f.at(...p[2]), white, p as [V2, V2, V2]); }
    fitOut(k, f, 0, n - 4.6, 0.4, 4.9, -0.5, ['lobby'], 0);
    for (let i = 0; i <= 8; i++) f.box('metal', ((n - 4.6) * i) / 8 - 0.03, ((n - 4.6) * i) / 8 + 0.03, 0.4, 4.9, -0.52, -0.36, L(DARK));
    for (const y of [0.45, 2.7]) f.box('metal', 0, n - 4.6, y - 0.03, y + 0.03, -0.52, -0.38, L(DARK));
    f.rect('conc', 0, n - 5, -5, 0.4, -0.5, stone);
    k.quad('conc', a0, z0, Z, A, white, [[0, 0], [35, 0], [35, 13], [0, 14]]);
    for (let i = 0; i < 7; i++) { // slits
      const t = 0.3 + i * 0.09, m = (s: number, y: number): V3 => { const q = (y + 5) / 14.8, lx = (j: number) => a0[j] + (z0[j] - a0[j]) * s + (A[j] + (Z[j] - A[j]) * s - a0[j] - (z0[j] - a0[j]) * s) * q, o = 0.05; return [lx(0) + o * 0.9, y, lx(2) + o * 0.45]; }, y0 = 2.2 + i * 0.5, y1 = 6.6;
      const nx = (Z[2] - A[2]), nz = -(Z[0] - A[0]), s = 0.06 / Math.hypot(nx, nz), sh = (p: V3): V3 => [p[0] - nx * s, p[1], p[2] - nz * s];
      k.quad('glass', sh(m(t, y0)), sh(m(t + 0.012, y0)), sh(m(t + 0.012, y1)), sh(m(t, y1)), { col: dark, aux: [0.02, 0.02, 0] }, [[0, 0], [1, 0], [1, 1], [0, 1]]);
    }
    k.tri('conc', f.at(0, 7.4), A, Z, L(rgb(150, 148, 140), 1.2, 1.2)), k.tri('conc', f.at(0, 7.4), Z, V(T1, 11, 7.4), L(rgb(150, 148, 140), 1.2, 1.2));
    { const q = new Face(k, P(87, 11), P(T1, 11)); q.rect('conc', 0, q.len, TOP - 0.2, 7.6, 0, white); const w = new Face(k, P(T1, 11), P(T1, 41.5)); w.rect('conc', 0, w.len, TOP - 0.2, 7.4, 0, white); }
    f.letters('itaewon_council', 9.6, 6.1, 1.0, { col: rgb(70, 78, 84), d: 0.05, t: 0.1, day: 0.05, night: 0.85 });
    f.plate('metal', Array.from({ length: 12 }, (_, i) => [4.2 + Math.cos(i * 0.5236) * 0.62, 6.35 + Math.sin(i * 0.5236) * 0.62] as V2), 0.03, 0.14, L(rgb(178, 146, 74)), L(rgb(150, 122, 62)));
  }

  // ---- the hoarding round the emptied hotel plot, stepping down with the street
  const wh = L(rgb(190, 191, 191), 2.4, 0), post = L(rgb(150, 152, 152));
  for (const [a, b, y0, y1] of HOARD) {
    const f = new Face(k, a, b), n = Math.max(1, Math.round(f.len / 9.6));
    for (let i = 0; i < n; i++) { const u = (i * f.len) / n, y = y0 + ((y1 - y0) * (i + 0.5)) / n; f.box('metal', u, u + f.len / n, y - 5, y + 4.2, -0.08, 0.08, wh, true), f.box('metal', u - 0.06, u + 0.06, y - 5, y + 4.3, -0.12, 0.12, post, true); }
  }
}
/** The hoarding: from, to (street side on the outside), and the land under both ends over the street before the office. */
export const HOARD: [V2, V2, number, number][] = [
  [[5750, 2810.5], [5708, 2818], -1.5, -3.4],
  [[5708, 2818], [5743, 2888], -3.4, -6.2],
  [[5743, 2888], [5756, 2885], -6.2, -5.6],
];
