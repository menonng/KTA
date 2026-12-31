// The lower end of 마포대로: the hotel by the bridge, the blue glass bank on a red stone base, the clinics over arches.
import { Face, inset, rgb, rng, type Kit, type Look, type V2, type V3 } from '../../kit';
import { fitOut } from '../../trades';
import { awning, back, fin, floors, grid, L, parapet, skin, slat, spans, topGear, WHITE } from './parts';

/** 마포대로 8: a tall blade of glass and white fins, slit open below its crown, the crown's round end lying over a lower white wing. */
export function riverHotel(k: Kit) {
  const A: V2 = [1649.8, 2184.3], B: V2 = [1638.85, 2239.05], round: V2[] = [[1639.25, 2242], [1640.75, 2244.65], [1643, 2246.65], [1645.85, 2247.7]], SE: V2 = [1675.75, 2253.6], NE: V2 = [1686.05, 2202.2], n3: V2 = [1682.2, 2197.9], n2: V2 = [1678, 2194.4], n1: V2 = [1665.05, 2191.8], n0: V2 = [1665.9, 2187.5];
  const F = new Face(k, A, B), w = F.len, T = 100, P = 21.5, y0 = 82.4, y1 = 86.2, v0 = 10.8, q0 = 38, FL = 3.32;
  const sky = rgb(112, 136, 158), white = L(rgb(204, 206, 206)), panel = L(rgb(202, 202, 198), 1.3, 0.8), dk = L(rgb(72, 80, 88));
  /** Glass by the storey with a white fin at each bay. */
  const wall = (f: Face, u0: number, u1: number, a: number, b: number, step = 3) => {
    const c = Math.max(1, Math.round((u1 - u0) / step));
    skin(f, u0, u1, a, b, (u1 - u0) / c, FL, sky, { d: -0.25, use: 1, line: 0.05, dark: false });
    for (let i = 0; i <= c; i++) fin(f, Math.max(u0 + 0.08, Math.min(u1 - 0.08, u0 + ((u1 - u0) * i) / c)), 0.16, a, b, -0.25, 0.32, white);
    k.detail(() => {
      for (let i = 0; i < c; i++) fin(f, u0 + ((u1 - u0) * (i + 0.5)) / c, 0.07, a, b, -0.25, 0.08, white);
      for (let y = a + FL; y < b - 0.5; y += FL) slat(f, u0, u1, y - 0.32, y + 0.05, -0.24, -0.1, dk);
    });
  };
  wall(F, 0, v0, P, T);
  wall(F, v0, q0, P, y0);
  wall(F, v0, w, y1, T);
  // the crown carried round the end
  const ends = [B, ...round].slice(0, -1).map((p, i) => new Face(k, p, [B, ...round][i + 1])), last = new Face(k, round[3], SE);
  for (const f of ends) wall(f, 0, f.len, y1, T, 2.6);
  wall(last, 0, last.len, y1, T);
  const lid = [F.xz(v0), B, ...round, SE, [SE[0] + (NE[0] - SE[0]) * 0.32, SE[1] + (NE[1] - SE[1]) * 0.32] as V2, F.xz(v0, -28)];
  k.cap('metal', lid, y1, L(rgb(150, 140, 130)), true);
  // the open storey: a floor, lit round posts, the core behind
  k.cap('stone', [F.xz(v0), F.xz(w), last.a, last.b, F.xz(v0, -28)], y0, L(rgb(134, 128, 122), 1.2, 0.8));
  F.part(v0, w, -8).rect('face', 0, w - v0, y0, y1, 0, { col: rgb(120, 104, 120), aux: [0, 0.7, 0] });
  new Face(k, F.xz(v0, -8), F.xz(v0, 0)).rect('metal', 0, 8, y0, y1, 0, dk);
  for (let i = 0; i < 6; i++) {
    const p = F.xz(v0 + 4 + i * 6.8, -1.6);
    k.tube('metal', p[0], p[1], 0.42, y0, y1, { col: rgb(186, 178, 188), aux: [0, 0.8, 0] }, 12);
  }
  k.detail(() => F.pane(v0, w, y0, y0 + 1.2, -0.3, 0.05, 1));

  // the white wing under the crown, a step proud of the glass
  const W: V2[] = [F.xz(q0 + 1.2, 1.3), F.xz(w - 1, 1.3), [1644, 2248.9], SE, [SE[0] + (NE[0] - SE[0]) * 0.4, SE[1] + (NE[1] - SE[1]) * 0.4], F.xz(q0 + 1.2, -26)];
  for (let i = 0; i < 5; i++) {
    const f = new Face(k, W[i], W[i + 1]), c = Math.max(1, Math.round(f.len / 6.4));
    grid(k, f, 0, f.len, 15.6, y0 - 1.2, f.len < 9 && i !== 0 ? [] : spans(0.7, f.len - 0.7, c * 2, 2.5), floors(16.4, 20, FL - 0.06, 0.9, 2.5), { m: 'stone', look: panel, r: 0.22, out: 0, glass: () => ({ nu: 1, nv: 1, col: rgb(66, 82, 98), line: 0.06, use: 1 }) });
    f.box('stone', -0.1, f.len + 0.1, y0 - 1.2, y0 - 0.6, -0.4, 0.25, panel);
    if (i < 4) {
      f.glass(0, f.len, 9.4, 15, -0.4, { nu: Math.max(2, Math.round(f.len / 2)), nv: 1, col: rgb(92, 110, 122), use: 3, line: 0.05 });
      f.box('metal', -0.2, f.len + 0.2, 15, 15.6, -0.6, 0.5, white);
      f.box('metal', -0.2, f.len + 0.2, 8.8, 9.4, -0.6, 0.5, white);
    }
  }
  new Face(k, W[5], W[0]).rect('stone', 0, 27.3, P, y0 - 0.6, 0, panel);
  k.cap('conc', W, y0 - 0.6, L(rgb(140, 138, 134)));
  k.cap('stone', W, 15.6, panel, true);

  // the north edge: the glass lift shaft, then a plain return and the back in white panels
  const N0 = new Face(k, n0, A);
  skin(N0, 0, N0.len, 0, T + 2.5, 2, FL, rgb(88, 122, 142), { d: 0.05, use: 3, line: 0.05, dark: false });
  k.detail(() => {
    for (let y = FL; y < T; y += FL) slat(N0, 0, N0.len, y - 0.1, y + 0.1, 0.05, 0.25, white);
  });
  for (const [a, b] of [[n1, n0], [n2, n1], [n3, n2], [NE, n3], [SE, NE]] as [V2, V2][]) {
    const f = new Face(k, a, b), top = b === NE ? T : T, c = Math.round(f.len / 4.4);
    if (c < 2) f.rect('stone', 0, f.len, 0, top, 0, panel);
    else grid(k, f, 0, f.len, 0, top, spans(0.8, f.len - 0.8, c, 2.4), floors(P, 23, FL, 0.9, 2.5), { look: panel, r: 0.2, out: 0, glass: () => ({ nu: 1, nv: 1, col: rgb(66, 82, 98), line: 0.05, use: 1 }) });
  }
  const top = [A, B, ...round, SE, NE, n3, n2, n1, n0];
  topGear(k, inset(parapet(k, 'metal', top, T, 1.4, 0.4, white), 5), T - 1.4, 44, { col: rgb(170, 174, 176), h: 4 });
  F.box('metal', 2, 16, T, T + 3, -9, -2.4, L(rgb(150, 160, 166)));

  // the podium: a tall glazed hall, white ribs bending out over it like staves, a slab on top
  fitOut(k, F, 0.6, q0, 0.1, 4.4, -1.4, ['lobby', 'cafe', 'lobby', 'cafe', 'lobby'], 1);
  F.glass(0.6, q0, 4.4, 9, -1.3, { nu: 18, nv: 1, col: rgb(120, 112, 96), use: 3, line: 0.05 });
  F.rect('metal', 0, 0.6, 0, 9, 0, white);
  F.box('metal', 0, q0, 9, 9.6, -1.6, 0.9, white);
  skin(F, 0, q0, 9.6, P - 0.8, 2, 5.6, rgb(96, 116, 128), { d: -0.3, use: 1, line: 0.05, dark: false });
  F.box('metal', -0.2, q0 + 1.2, P - 0.8, P, -0.6, 2.3, white);
  F.rect('metal', 0, q0, 15, 15.5, -0.2, white);
  for (let i = 0; i <= 15; i++) {
    const u = 0.3 + (i * (q0 - 0.6)) / 15, r: [number, number][] = [[9.6, 0.5], [12.6, 0.62], [15.4, 1.05], [P - 0.8, 2.1]];
    for (let j = 0; j < 3; j++) {
      const [a, d] = r[j], [b, e] = r[j + 1];
      for (const s of [-0.13, 0.13]) {
        const c: V3[] = [F.at(u + s, a, -0.2), F.at(u + s, a, d), F.at(u + s, b, e), F.at(u + s, b, -0.2)];
        if (s > 0) c.reverse();
        k.quad('metal', c[0], c[1], c[2], c[3], white);
      }
      k.quad('metal', F.at(u - 0.13, a, d), F.at(u + 0.13, a, d), F.at(u + 0.13, b, e), F.at(u - 0.13, b, e), white);
    }
  }
  // the ground floor under the wing, all glass, a porch over its doors
  for (let i = 0; i < 5; i++) {
    const p = [F.xz(q0, 0), B, round[1], round[3], SE, NE][i], r = [B, round[1], round[3], SE, NE][i], f = new Face(k, p, r);
    if (i === 4) continue;
    fitOut(k, f, 0, f.len, 0.1, 4.4, -1.2, ['lobby', 'cafe', 'lobby'], 2);
    f.glass(0, f.len, 4.4, 8.8, -1.1, { nu: Math.max(2, Math.round(f.len / 2)), nv: 1, col: rgb(120, 112, 96), use: 3, line: 0.05 });
    f.box('metal', 0, 0.4, 0, 8.8, -1.2, -0.1, white);
  }
  awning(k, F, 40, 52, 5, 0.6, 3, white, 1);
  F.part(0, q0, 0.95).letters('gongdeok_yeoul', 8, 9.05, 0.5, { col: rgb(72, 76, 82), d: 0, t: 0.08, day: 0, night: 0.8 });
  F.letters('gongdeok_yeoul', 5.4, T - 3, 1.5, { col: WHITE, side: rgb(140, 144, 148), d: 0.35, t: 0.2, day: 0.14, night: 1.3 });
}

/** 마포대로 38: sheer blue glass ruled with one pale line a storey, on two floors of red-brown granite. */
export function blueBank(k: Kit) {
  const N: V2 = [1873.6, 1954.4], W: V2 = [1850.6, 1977.2], S0: V2 = [1854.6, 1986.1], S1: V2 = [1865.45, 1997.2], E1: V2 = [1879.75, 1982.05], E0: V2 = [1880.7, 1959.55], N2: V2 = [1876.15, 1953.65], ring = [N, W, S0, S1, E1, E0, N2];
  const F = new Face(k, N, W), w = F.len, G = 10.6, H = 3.95, n = 12, T = G + 0.6 + n * H, red = L(rgb(116, 80, 70), 1.05, 0.7), trim = L(rgb(166, 140, 122), 1.4, 0), pane = rgb(50, 82, 138), line = L(rgb(204, 208, 210));
  const fs = k.faces(ring);
  for (const [i, f] of fs.entries()) {
    const back0 = i === 3 || i === 4;
    skin(f, 0, f.len, G + 0.6, T, 3, H, pane, { line: 0.012, dark: false });
    for (let j = 1; j <= n; j++) slat(f, 0, f.len, G + 0.6 + j * H - 0.09, G + 0.6 + j * H + 0.09, 0, 0.13, line);
    if (back0) k.detail(() => {
      for (let u = 3; u < f.len; u += 3) fin(f, u, 0.08, G + 0.6, T, 0, 0.06, L(rgb(70, 84, 104)));
    });
    // the granite foot: a moulded cornice over it
    f.box('stone', -0.15, f.len + 0.15, G - 0.5, G, -0.1, 0.35, trim);
    f.box('stone', -0.3, f.len + 0.3, G, G + 0.6, -0.3, 0.6, trim);
  }
  // a dark groove down the front, a bay in from its left end; a few lights stand open
  F.rect('metal', 2.4, 3.3, G + 0.6, T, 0.02, L(rgb(30, 38, 52)));
  k.detail(() => {
    const r = rng(6);
    for (let i = 0; i < 9; i++) {
      const u = 4.5 + Math.floor(r() * 16) * 1.5, y = G + 1.2 + Math.floor(r() * n) * H + 2;
      k.quad('metal', F.at(u, y, 0.4), F.at(u + 1.4, y, 0.4), F.at(u + 1.4, y + 0.7, 0.03), F.at(u, y + 0.7, 0.03), L(rgb(36, 48, 70)));
    }
  });
  const bays = (f: Face, c: number, sd: number, door: boolean) => {
    const cols = spans(0, f.len, c, f.len / c - 1.1);
    f.wall('stone', 0, f.len, 0, G - 0.5, cols.flatMap(([a, b]) => [{ u0: a, u1: b, y0: 0, y1: 4.3 }, { u0: a, u1: b, y0: 5, y1: 9 }]), red);
    for (const [i, [a, b]] of cols.entries()) {
      f.reveal('stone', { u0: a, u1: b, y0: 5, y1: 9 }, 0.45, red);
      f.reveal('stone', { u0: a, u1: b, y0: 0, y1: 4.3 }, 0.45, red);
      f.glass(a, b, 5, 9, -0.45, { nu: 4, nv: 3, col: rgb(48, 60, 78), line: 0.05, use: 3 });
      const lobby = door && i === c - 1;
      fitOut(k, f, a, b, 0.1, 4.3, -0.45, [lobby ? 'lobby' : i === 2 ? 'bank' : (['office', 'books', 'bank', 'office'] as const)[(i + sd) % 4]], lobby || i === 2 ? 2 : 0);
    }
    k.detail(() => {
      for (const [a, b] of cols) f.box('stone', a - 0.14, b + 0.14, 4.35, 4.6, 0, 0.1, trim);
    });
    return cols;
  };
  const cols = bays(F, 5, 0, true);
  bays(fs[1], 2, 1, false);
  bays(fs[2], 3, 2, false);
  bays(fs[5], 1, 0, false);
  bays(fs[6], 1, 0, false);
  for (const i of [3, 4]) grid(k, fs[i], 0, fs[i].len, 0, G - 0.5, spans(1, fs[i].len - 1, 4, 2.4), [[1.4, 3.4], [5.4, 8.4]], { look: red, r: 0.3, out: 0, glass: () => ({ nu: 2, nv: 1, col: rgb(48, 60, 78), line: 0.05 }) });
  topGear(k, inset(parapet(k, 'metal', ring, T, 1.2, 0.35, L(rgb(108, 120, 136))), 3), T - 1.2, 72, { col: rgb(132, 140, 150), h: 3.4, mast: 4 });
  const c2 = (cols[2][0] + cols[2][1]) / 2, c4 = (cols[4][0] + cols[4][1]) / 2;
  F.box('metal', cols[2][0], cols[2][1], 4.45, 5.25, 0.05, 0.3, L(rgb(70, 64, 58)));
  F.letters('gongdeok_neohui', c2, 4.6, 0.5, { col: rgb(236, 196, 92), d: 0.3, t: 0.05, day: 0.14, night: 1.2 });
  F.box('stone', cols[4][0] - 0.3, cols[4][1] + 0.3, 4, 4.9, 0, 0.9, trim);
  F.letters('gongdeok_ilsaem', c4, 4.16, 0.5, { col: rgb(196, 158, 92), side: rgb(120, 92, 50), d: 0.9, t: 0.08, day: 0, night: 0.6 });
}

/** 마포대로 47: tall strips of blue glass between beige piers, over three storeys of arches carrying a clinic each; a round corner with a café. */
export function archClinics(k: Kit) {
  const N: V2 = [1911.15, 1901.25], W: V2 = [1888.6, 1921.6], arc: V2[] = [[1917.3, 1901.95], [1915.9, 1901], [1914.55, 1900.55], [1913, 1900.6], N], E: V2 = [1924.6, 1910.2], S0: V2 = [1908.65, 1925.15], S1: V2 = [1902.3, 1927.15], w1: V2[] = [[1899.35, 1929.1], [1895.75, 1928.9], [1894.25, 1927.9]];
  const F = new Face(k, N, W), w = F.len, G = 13.4, H = 3.65, n = 12, T = G + n * H, beige = L(rgb(194, 176, 148), 1.5, 0.9), grey = L(rgb(158, 142, 130), 1.25, 0.6), cor = L(rgb(172, 156, 142), 1.6, 0), blue = rgb(70, 92, 136), dk = rgb(58, 60, 74);
  const strips = (f: Face, u0: number, u1: number, c: number, ww: number) => {
    const cols = spans(u0, u1, c, ww);
    f.wall('stone', u0, u1, G, T, cols.map(([a, b]) => ({ u0: a, u1: b, y0: G, y1: T - 2 })), beige);
    for (const [i, [a, b]] of cols.entries()) {
      f.reveal('stone', { u0: a, u1: b, y0: G, y1: T - 2 }, 0.3, beige);
      for (let j = 0; j < n; j++) {
        const y = G + j * H, z = Math.min(y + H, T - 2);
        if (y > T - 3) break;
        f.glass(a, b, y, y + 1.3, -0.3, { nu: 1, nv: 1, col: (i * 5 + j * 3) % 13 ? dk : rgb(94, 74, 68), use: 0, dark: true, line: 0.06 });
        f.glass(a, b, y + 1.3, z, -0.3, { nu: 1, nv: 1, col: blue, line: 0.07 });
      }
    }
    k.detail(() => {
      for (const [a, b] of cols) for (let j = 0; j < n; j++) f.box('metal', a, b, G + j * H + 1.26, G + j * H + 1.36, -0.3, -0.2, L(rgb(120, 122, 128)));
    });
  };
  strips(F, 0, w, 9, 1.75);
  // the round corner: glass bent about it between two slim piers
  for (const [i, p] of arc.slice(0, -1).entries()) {
    const f = new Face(k, p, arc[i + 1]), o = i === 1 || i === 2;
    if (o) {
      for (let j = 0; j < n; j++) {
        if (G + j * H > T - 3) break;
        f.glass(0, f.len, G + j * H, G + j * H + 1.3, 0, { nu: 1, nv: 1, col: dk, line: 0.03, dark: true });
        f.glass(0, f.len, G + j * H + 1.3, Math.min(G + (j + 1) * H, T - 2), 0, { nu: 1, nv: 1, col: blue, line: 0.03 });
      }
      f.rect('stone', 0, f.len, T - 2, T, 0, beige);
    } else f.rect('stone', 0, f.len, G, T, 0, beige);
    fitOut(k, f, 0, f.len, 0.1, 3.9, 0, ['cafe'], o ? 2 : 0);
    f.glass(0, f.len, 4.9, 7.6, 0, { nu: 1, nv: 1, col: rgb(104, 112, 112), use: 3, line: 0.05 });
    f.glass(0, f.len, 8.8, 11.4, 0, { nu: 1, nv: 1, col: rgb(120, 140, 160), use: 2, line: 0.05 });
    f.rect('stone', 0, f.len, 11.4, G, 0, grey);
    for (const [a, b] of [[3.9, 4.9], [7.6, 8.8]]) f.box('metal', -0.06, f.len + 0.06, a, b, -0.1, 0.3, L(rgb(44, 44, 48)));
    f.box('stone', -0.08, f.len + 0.08, G - 0.9, G - 0.5, 0, 0.4, cor);
    f.box('stone', -0.12, f.len + 0.12, G - 0.5, G, 0, 0.65, cor);
  }
  // 삼개로's side: plain stone with a column of small windows
  const NE = new Face(k, E, arc[0]);
  grid(k, NE, 0, NE.len, 0, T, spans(1, NE.len - 1, 2, 1.3), [[5, 7], [9, 11], ...floors(G, n - 1, H, 1.2, 2.9)], { look: beige, r: 0.22, out: 0, glass: () => ({ nu: 1, nv: 1, col: blue, line: 0.06 }) });
  const rest = [W, ...[...w1].reverse(), S1, S0, E];
  for (let i = 0; i + 1 < rest.length; i++) {
    const f = new Face(k, rest[i], rest[i + 1]);
    if (f.len > 7) back(k, f, 0, T, Math.round(f.len / 4), beige, blue);
    else f.rect('stone', 0, f.len, 0, T, 0, beige);
  }
  const ring = [...arc.slice().reverse().reverse(), W, ...[...w1].reverse(), S1, S0, E];
  topGear(k, inset(parapet(k, 'stone', ring, T, 1.2, 0.4, beige), 3), T - 1.2, 47, { col: rgb(176, 162, 140), h: 3.2, mast: 3 });

  // the arcade: four bays, each an arch at the third floor; a plain end bay with its own door
  const b0 = 0.4, bw = 6.1, end = b0 + bw * 4, r0 = 9.9, rise = 1.5, s = 12;
  for (let i = 0; i < 4; i++) {
    const a = b0 + i * bw + 0.6, b = b0 + (i + 1) * bw - 0.6, c = (a + b) / 2, h = (b - a) / 2, pt = (j: number): [number, number] => [c - h * Math.cos((j * Math.PI) / s), r0 + rise * Math.sin((j * Math.PI) / s)];
    for (let j = 0; j < s; j++) {
      const [x0, p0] = pt(j), [x1, p1] = pt(j + 1);
      k.quad('stone', F.at(x0, p0, 0), F.at(x1, p1, 0), F.at(x1, G - 0.9, 0), F.at(x0, G - 0.9, 0), grey);
      k.quad('stone', F.at(x1, p1, 0), F.at(x0, p0, 0), F.at(x0, p0, -0.5), F.at(x1, p1, -0.5), cor);
      k.detail(() => {
        const o = 0.3, e0 = [x0 + (x0 - c) * 0.1, p0 + o], e1 = [x1 + (x1 - c) * 0.1, p1 + o];
        k.quad('stone', F.at(x0, p0, 0.1), F.at(x1, p1, 0.1), F.at(e1[0], e1[1], 0.1), F.at(e0[0], e0[1], 0.1), cor);
      });
    }
    F.box('stone', c - 0.25, c + 0.25, r0 + rise - 0.05, r0 + rise + 0.75, 0, 0.24, cor);
    F.glass(a, b, 8.6, r0 + rise, -0.5, { nu: 3, nv: 1, col: rgb(112, 134, 158), line: 0.05, use: 2 });
    F.glass(a, b, 4.7, 7.4, -0.5, { nu: 3, nv: 1, col: rgb(112, 122, 118), line: 0.05, use: 2 });
    fitOut(k, F, a, b, 0.1, 3.7, -0.5, [(['cafe', 'beauty', 'bakery', 'lobby'] as const)[i]], 2);
    F.box('stone', a, b, 7.4, 8.6, -0.55, -0.3, grey);
    F.box('stone', a, b, 3.7, 4.7, -0.55, -0.3, grey);
  }
  for (let i = 0; i <= 4; i++) {
    const a = i ? b0 + i * bw - 0.6 : 0, b = i === 4 ? end + 0.6 : b0 + i * bw + 0.6;
    F.rect('stone', a, b, 0, G - 0.9, 0, grey);
    for (const u of [a, b]) new Face(k, u === a ? F.xz(u, -0.5) : F.xz(u, 0), u === a ? F.xz(u, 0) : F.xz(u, -0.5)).rect('stone', 0, 0.5, 0, r0, 0, grey);
    k.detail(() => {
      F.box('stone', a - 0.06, b + 0.06, r0 - 0.25, r0, 0, 0.14, cor);
      F.box('stone', a - 0.05, b + 0.05, 0, 0.7, 0, 0.1, cor);
    });
  }
  F.wall('stone', end + 0.6, w, 0, G - 0.9, [{ u0: end + 1.4, u1: w - 0.8, y0: 0, y1: 2.9 }], beige);
  F.glass(end + 1.4, w - 0.8, 0.05, 2.9, -0.4, { nu: 3, nv: 1, col: rgb(96, 92, 84), use: 3, line: 0.06 });
  F.box('stone', 0, w, G - 0.9, G - 0.5, 0, 0.4, cor);
  F.box('stone', 0, w, G - 0.5, G, 0, 0.65, cor);

  // (nothing shows through past the rooms)
  F.rect('inn', 0, w, 0, G, -9, { col: rgb(120, 112, 102), aux: [0, 3, 1] });

  // boards
  const at = (i: number) => b0 + (i + 0.5) * bw, black: Look = L(rgb(46, 46, 50));
  const board = (i: number, y: number, h: number, id: 'gongdeok_ent', col = WHITE, face: Look = black, ww = 5.3) => {
    F.box('metal', at(i) - ww / 2, at(i) + ww / 2, y, y + h, -0.3, 0.22, face);
    F.letters(id, at(i), y + h * 0.22, h * 0.56, { col, d: 0.22, t: 0.05, day: face === black ? 0.14 : 0, night: 1.1 });
  };
  type Id = 'gongdeok_ent';
  board(0, 7.5, 0.95, 'gongdeok_b1' as Id, WHITE);
  board(1, 7.5, 0.95, 'gongdeok_b2' as Id, WHITE);
  board(2, 7.5, 0.95, 'gongdeok_b3' as Id, rgb(178, 212, 150));
  board(3, 7.5, 0.95, 'gongdeok_oriental' as Id, WHITE);
  board(0, 3.75, 0.9, 'gongdeok_b4' as Id, WHITE);
  board(1, 3.75, 0.9, 'gongdeok_b5' as Id, rgb(74, 68, 60), L(rgb(206, 194, 164)));
  board(2, 3.75, 0.9, 'gongdeok_b6' as Id, WHITE, L(rgb(80, 60, 48)));
  F.letters('gongdeok_mokryeon', end + 3, 3.4, 0.5, { col: rgb(120, 92, 48), side: rgb(90, 70, 40), d: 0.02, t: 0.08, day: 0, night: 0.5 });
  for (const [i, id, col] of [[0, 'gongdeok_w2', rgb(94, 140, 86)], [2, 'gongdeok_ent', rgb(84, 76, 68)]] as [number, 'gongdeok_ent', typeof WHITE][]) F.letters(id, at(i) + 1, G - 0.44 + 0.62, 0.85, { col, side: rgb(90, 84, 76), d: 0.4, t: 0.12, day: 0, night: 1 });
  k.detail(() => {
    for (const [i, id] of [[0, 'gongdeok_w1'], [1, 'gongdeok_w5'], [2, 'gongdeok_w4'], [3, 'gongdeok_w3']] as [number, 'gongdeok_w1'][]) F.letters(id, at(i), 9.2, 0.9, { col: rgb(232, 236, 238), d: -0.49, t: 0, day: 0, night: 0.4 });
  });
  const mid = new Face(k, arc[1], arc[3]);
  mid.letters('gongdeok_cafe', mid.len / 2, 7.9, 0.6, { col: WHITE, d: 0.55, t: 0.05, day: 0.14, night: 1.2 });
}

