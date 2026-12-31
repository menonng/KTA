// 쌈지길 (2004), the shopping court of 인사동 whose gallery climbs round the yard as one long ramp (docs/districts/jongno.md).
import { Face, inset, rgb, rng, shade, type Kit, type RGB, type V2, type V3 } from '../../kit';
import { plant } from '../../station';
import { fitOut } from '../../trades';
import { L } from './parts';

const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const FAIR = L(rgb(196, 192, 182), 2.4, 0), DECK = L(rgb(148, 138, 124), 1.2, 0.6), CON = L(rgb(156, 152, 142), 2.4, 1.2), IRON = L(rgb(38, 40, 42)), OAK = L(rgb(112, 76, 58));
const BRK = L(rgb(92, 82, 76)), GLASS = rgb(74, 84, 86);

/**
 * The map has the court as four outlines (the long U, the wing on the street side, two rows of one-storey shops before it); they are
 * followed below the first ramp. Storeys (3.8 m), the ramp's rise and all that is on the fronts are read off pictures of 2023 and 2025
 * by the shop doors and the people in them; the slope is laid as one storey a round.
 */
export function rampCourt(k: Kit) {
  const U: V2[] = [[5246.95, -1895.6], [5256.55, -1882.55], [5263.5, -1875.05], [5254.55, -1864.55], [5251.55, -1867.15], [5254.8, -1871.2], [5240.55, -1890.3], [5222.5, -1881.75], [5215.9, -1887.55], [5244.05, -1900.6]];
  const N: V2[] = [[5252.6, -1856.45], [5256.4, -1859.35], [5235.6, -1880.5], [5231.7, -1877.6]], S1: V2[] = [[5248.2, -1852.55], [5251.6, -1855.45], [5229.3, -1875.9], [5225.6, -1872.4]], S2: V2[] = [[5222, -1875.4], [5225, -1878.1], [5214.65, -1886.6], [5211.55, -1883.5]];
  // ---- the ramp: round the yard over the long side, the end, the street wing, the way in
  const P: V2[] = [[5222.5, -1881.75], [5240.55, -1890.3], [5254.8, -1871.2], [5251.55, -1867.15], [5256.4, -1859.35], [5235.6, -1880.5]], n = P.length, len = P.map((p, i) => Math.hypot(P[(i + 1) % n][0] - p[0], P[(i + 1) % n][1] - p[1])), all = len.reduce((a, b) => a + b, 0), fh = 3.8;
  const lift = (i: number, lap: number, t = 0) => 3.5 + fh * (lap + (len.slice(0, i).reduce((a, b) => a + b, 0) + len[i % n] * t) / all);
  // (the faces look into the yard)
  const yard = P.map((p, i) => new Face(k, p, P[(i + 1) % n]));
  const laps = 3;
  for (let lap = 0; lap < laps; lap++) for (let i = 0; i < n; i++) {
    const f = yard[i], w = f.len, bridge = i === 3 || i === 5, back = i === 2 ? 1.2 : 2.3;
    const y = (u: number) => lift(i, lap, u / w), q = (u: number, h: number, d: number): V3 => f.at(u, y(u) + h, d);
    if (lap === laps - 1 && i === 4) continue;
    k.quad('conc', q(0, -0.42, 0), q(w, -0.42, 0), q(w, 0.1, 0), q(0, 0.1, 0), FAIR);
    k.quad('conc', q(0, 0, 0), q(w, 0, 0), q(w, 0, -back), q(0, 0, -back), DECK);
    k.quad('conc', q(0, -0.42, -back), q(w, -0.42, -back), q(w, -0.42, 0), q(0, -0.42, 0), CON);
    if (bridge) {
      k.quad('conc', q(w, -0.42, -back), q(0, -0.42, -back), q(0, 0.1, -back), q(w, 0.1, -back), FAIR);
      k.bar('metal', q(0, 1.1, -back + 0.06), q(w, 1.1, -back + 0.06), 0.05, 0.05, IRON);
    }
    if (i !== 4) {
      k.bar('metal', q(0, 1.1, -0.06), q(w, 1.1, -0.06), 0.06, 0.05, IRON);
      k.detail(() => {
        k.bar('metal', q(0, 0.18, -0.06), q(w, 0.18, -0.06), 0.04, 0.03, IRON);
        for (let u = 0.12; u < w; u += 0.36) k.bar('metal', q(u, 0.12, -0.06), q(u, 1.1, -0.06), 0.022, 0.022, IRON);
        if (bridge) for (let u = 0.12; u < w; u += 0.36) k.bar('metal', q(u, 0.12, -back + 0.06), q(u, 1.1, -back + 0.06), 0.022, 0.022, IRON);
        // paper windmills on the rail
        if (lap < 2) for (let u = 0.8 + (i % 2) * 0.4; u < w - 0.5; u += 1.5) {
          const c = [rgb(70, 132, 134), rgb(84, 134, 96), rgb(196, 196, 188)][Math.floor(u * 7) % 3], h = 0.62 + 0.18 * Math.sin(u * 3);
          for (let e = 0; e < 4; e++) { const t = e * 1.5708 + u, r = 0.15; k.tri('conc', q(u, h, 0.02), q(u + Math.cos(t) * r, h + Math.sin(t) * r, 0.02), q(u + Math.cos(t + 0.8) * r, h + Math.sin(t + 0.8) * r, 0.05), L(c)), k.tri('conc', q(u, h, 0.02), q(u + Math.cos(t + 0.8) * r, h + Math.sin(t + 0.8) * r, 0.05), q(u + Math.cos(t) * r, h + Math.sin(t) * r, 0.02), L(c)); }
        }
      });
    }
    // what stands behind it: shops all glass under the next slab; on the street wing the glass hangs at the edge and leans out
    if (i === 4) {
      const m = Math.round(w / 1.25), T: RGB[] = [rgb(74, 88, 92), rgb(82, 100, 104), rgb(68, 80, 86), rgb(120, 132, 128), rgb(92, 104, 84)];
      const top = lap === laps - 2 ? 2.7 : fh - 0.42;
      for (let j = 0; j < m; j++) {
        const u0 = (j * w) / m, u1 = ((j + 1) * w) / m;
        k.quad('glass', q(u0, 0.1, 0.05), q(u1, 0.1, 0.05), q(u1, top, 0.65), q(u0, top, 0.65), { col: T[(j * 7 + lap * 3) % 5], aux: [0.03, 0.02, 2] }, [[j + lap * 60, lap], [j + 1 + lap * 60, lap], [j + 1 + lap * 60, lap + 1], [j + lap * 60, lap + 1]]);
        k.detail(() => k.bar('metal', q(u0, 0.1, 0.07), q(u0, top, 0.67), 0.05, 0.05, L(rgb(142, 146, 146))));
      }
      if (top < 3) {
        // over the roof deck the same sheet is a windbreak: pale panels with a zigzag of steel to the street
        k.quad('conc', q(w, 0.1, 0), q(0, 0.1, 0), q(0, top, 0.6), q(w, top, 0.6), L(rgb(176, 172, 160), 1.3, 0));
        k.bar('metal', q(0, top, 0.62), q(w, top, 0.62), 0.12, 0.16, IRON);
        for (let u = 0; u < w - 0.5; u += w / 14) k.bar('metal', q(u, 0.5, 0), q(u + w / 28, top, 0.5), 0.07, 0.07, IRON), k.bar('metal', q(u + w / 28, top, 0.5), q(u + w / 14, 0.5, 0), 0.07, 0.07, IRON);
      }
    } else if (!bridge && lap < laps - 1) {
      const m = Math.max(1, Math.round(w / 3.9));
      for (let j = 0; j < m; j++) {
        const u0 = (j * w) / m, u1 = ((j + 1) * w) / m, lo = Math.min(y(u0), y(u1)), hi = Math.max(y(u0), y(u1)) + fh - 0.42;
        f.glass(u0 + 0.12, u1 - 0.12, lo, hi, -back, { nu: 3, nv: 1, col: mix(GLASS, rgb(112, 96, 76), ((j * 5 + lap * 3 + i) % 4) / 5), line: 0.05, dark: false, use: 2 });
        f.box('metal', u0 - 0.12, u0 + 0.12, lo, hi, -back - 0.1, -back + 0.14, L(rgb(62, 58, 56)));
        k.detail(() => {
          f.box('metal', u0 + 0.3, u1 - 0.3, hi - 0.85, hi - 0.5, -back, -back + 0.12, L([rgb(128, 58, 50), rgb(62, 84, 92), rgb(154, 128, 74), rgb(70, 92, 72), rgb(148, 140, 128)][(j * 3 + lap * 2 + i) % 5], 1, 0));
          // shelves of small goods by the door
          for (let e = 0; e < 3; e++) f.box('conc', u0 + 0.5 + e * 0.5, u0 + 0.9 + e * 0.5, lo, lo + 0.7 + e * 0.12, -back + 0.1, -back + 0.5, L([rgb(150, 92, 66), rgb(120, 132, 110), rgb(168, 148, 112)][(e + j) % 3]));
        });
      }
    }
  }
  // ---- ground floor of the yard, behind the map's walls: shops in a row
  for (const i of [0, 1, 2, 4]) {
    const f = yard[i], m = Math.max(1, Math.round(f.len / 7.5)), w = f.len / m;
    f.box('conc', 0, f.len, 3.1, 3.5, -0.2, 0, CON);
    for (let j = 0; j < m; j++) {
      f.box('conc', Math.max(0, j * w - 0.18), j * w + 0.18, 0, 3.1, -0.4, 0.02, CON);
      if (i === 0 && j < 2) fitOut(k, f, j * w + 0.2, (j + 1) * w - 0.2, 0.05, 3.1, -0.02, [(['shoes', 'cafe', 'books', 'clothes'] as const)[(i * 2 + j) % 4]], 71 + i * 9 + j);
      else f.glass(j * w + 0.2, (j + 1) * w - 0.2, 0.05, 3.1, -0.1, { nu: 5, nv: 1, col: GLASS, line: 0.05, dark: false, use: 2 });
      k.detail(() => {
        const c = [rgb(146, 52, 48), rgb(68, 92, 88), rgb(168, 140, 84)][(i + j) % 3], a = f.at(j * w + 0.6, 2.95, 0.04), b = f.at((j + 1) * w - 0.6, 2.95, 0.04), d = f.at((j + 1) * w - 0.6, 2.35, 0.95), e = f.at(j * w + 0.6, 2.35, 0.95);
        if ((i + j) % 2 === 0) k.quad('conc', e, d, b, a, L(c, 0.4, 0)), k.quad('conc', a, b, d, e, L(shade(c, 0.6)));
      });
    }
  }
  // ---- outer walls to the alleys: brick below, fair concrete above, long windows
  const side = (f: Face, H: number, m: 'brick' | 'conc', l: typeof CON) => {
    const c = Math.max(1, Math.round(f.len / 5.2)), w = f.len / c;
    for (let s = 0; s < 3; s++) {
      const a = s ? 3.5 + (s - 1) * fh : 0, b = Math.min(H, s ? a + fh : 3.5);
      if (b <= a) break;
      const hs = f.len > 3 ? Array.from({ length: c }, (_, j) => ({ u0: j * w + 0.9, u1: (j + 1) * w - 0.9, y0: a + 1.0, y1: b - 0.7 })) : [];
      f.wall(s ? m : 'brick', 0, f.len, a, b, hs, s ? l : BRK);
      for (const h of hs) f.reveal('conc', h, 0.2, CON), f.glass(h.u0, h.u1, h.y0, h.y1, -0.2, { nu: 3, nv: 1, col: GLASS, line: 0.05, dark: false, use: 2 });
    }
    f.box('conc', -0.05, f.len + 0.05, H - 0.3, H + 0.1, -0.2, 0.08, FAIR);
  };
  const H = 11.6, inY = (f: Face) => yard.some((g) => { const p = f.xz(f.len / 2), dx = p[0] - g.a[0], dz = p[1] - g.a[1]; return Math.abs(dx * g.n[0] + dz * g.n[1]) < 0.4 && Math.abs(g.n[0] * f.n[0] + g.n[1] * f.n[1]) > 0.95; });
  for (const f of k.faces(U)) if (!inY(f) && !(f.n[0] < -0.5 && f.n[1] > 0.5)) side(f, H, 'conc', CON);
  k.cap('conc', U, H, L(rgb(140, 134, 122), 1.2, 1.2));
  k.detail(() => { for (const f of k.faces(inset(U, 0.25))) if (!inY(f) && f.len > 2) for (let u = 0; u < f.len; u += 0.3) f.box('metal', u, u + 0.025, H, H + 1.1, -0.03, 0, IRON); });
  for (const f of k.faces(inset(U, 0.25))) if (f.len > 2) f.box('metal', 0, f.len, H + 1.08, H + 1.13, -0.06, 0.02, IRON);
  plant(k, [[5248, -1892], [5254, -1883.6], [5251.6, -1881.8], [5245.4, -1890.2]], H, 31);
  // ---- the end of the long side towards 인사동길: a great blank gable of dark brick with ivy
  const E = new Face(k, U[8], U[7]), bw = E.len, top = 14.4, gable: V2[] = [E.xz(0), E.xz(bw), E.xz(bw, -1.2), E.xz(0, -1.2)];
  for (const f of k.faces(gable)) { const c = f.n[0] * E.n[0] + f.n[1] * E.n[1]; f.wall('brick', 0, f.len, c > 0.9 ? 0 : c < -0.9 ? 10 : 3, top, [], BRK); }
  k.cap('conc', gable, top, FAIR);
  k.detail(() => {
    // ivy: thick at the foot and the edges, thin in the middle
    const r = rng(97);
    for (let i = 0; i < 2200; i++) {
      const u = 0.2 + r() * (bw - 0.4), y = 4 + r() * 10.1, q = Math.min(1, Math.abs(u - bw * 0.55) / (bw * 0.6) + (10.5 - y) / 11);
      if (r() > q * 0.95) continue;
      const z = 0.09 + r() * 0.13, t = r() * 1.6, d = 0.04 + r() * 0.12, c = [rgb(58, 68, 44), rgb(68, 78, 50), rgb(84, 76, 48), rgb(48, 58, 38), rgb(98, 76, 50)][Math.floor(r() * 5)];
      const v = (e: number, h: number): V3 => E.at(u + Math.cos(t + e * 1.571) * z, y + Math.sin(t + e * 1.571) * z, d + h);
      k.quad('conc', v(0, 0.05), v(1, 0), v(2, 0), v(3, 0.05), L(c));
    }
  });
  E.letters('jongno_ssamji', bw * 0.62, 12.3, 0.95, { col: rgb(156, 62, 50), d: 0.16, t: 0.08, day: 0.05, night: 0.8 });
  E.letters('jongno_gil', bw * 0.6, 8.6, 3, { col: rgb(206, 178, 66), side: rgb(150, 126, 48), d: 0.2, t: 0.32, day: 0.06, night: 0.8 });
  // ---- the street wing behind the shops: brick below, one open gallery behind uneven slats, a roof deck; both floors follow the ramp
  const G = k.faces(N).find((f) => f.n[0] < -0.5 && f.n[1] > 0.5)!, gl = G.len;
  const gy = (u: number, lap: number) => lift(4, lap, 1 - u / gl), gq = (u: number, lap: number, h: number, d: number): V3 => G.at(u, gy(u, lap) + h, d);
  k.quad('brick', G.at(0, 0), G.at(gl, 0), gq(gl, 0, 0, 0), gq(0, 0, 0, 0), BRK, [[0, 0], [gl, 0], [gl, gy(gl, 0)], [0, gy(0, 0)]]);
  for (const f of k.faces(N)) if (Math.abs(f.n[0] * G.n[0] + f.n[1] * G.n[1]) < 0.5) { const l = gy(f.n[0] < 0 ? 0 : gl, 0); f.wall('brick', 0, f.len, 0, l, [], BRK), f.wall('conc', 0, f.len, l, l + fh, [], CON); }
  for (const lap of [0, 1]) {
    k.quad('conc', gq(0, lap, -0.42, 0.25), gq(gl, lap, -0.42, 0.25), gq(gl, lap, 0.1, 0.25), gq(0, lap, 0.1, 0.25), FAIR);
    k.quad('conc', gq(0, lap, 0.1, 0.25), gq(gl, lap, 0.1, 0.25), gq(gl, lap, 0.1, -5), gq(0, lap, 0.1, -5), DECK);
    k.quad('conc', gq(gl, lap, -0.42, 0.25), gq(0, lap, -0.42, 0.25), gq(0, lap, -0.42, -5), gq(gl, lap, -0.42, -5), CON);
    k.bar('metal', gq(0, lap, 1.15, 0.12), gq(gl, lap, 1.15, 0.12), 0.06, 0.06, IRON);
    k.detail(() => { for (let u = 0.1; u < gl; u += 0.3) k.bar('conc', gq(u, lap, 0.1, 0.14), gq(u, lap, 1.15, 0.14), 0.05, 0.05, L(rgb(82, 62, 52))); });
  }
  for (let u = 0.2, e = 0; u < gl; u += 0.5 + 0.22 * ((e * 5) % 4), e++) k.bar('conc', gq(u, 0, 0.1, 0.06), gq(u + ((e * 3) % 5 - 2) * 0.05, 1, -0.42, 0.06), 0.09, 0.09, OAK);
  for (let j = 0; j < 7; j++) {
    const a = (j * gl) / 7, b = ((j + 1) * gl) / 7;
    G.glass(a + 0.1, b - 0.1, gy(b, 0) + 0.1, gy(b, 1) - 0.42, -1.9, { nu: 3, nv: 1, col: GLASS, line: 0.05, dark: false, use: 2 });
    G.box('conc', a - 0.12, a + 0.12, gy(a, 0), gy(a, 1), -2.1, -1.8, CON);
  }
  // the pergola of dark timber over the way in and the near end of the deck
  const beam = (a: V3, b: V3, t: number) => k.bar('conc', a, b, t, t * 1.8, OAK), ph = gy(0, 1) + 2.85;
  for (const d of [0.1, -4.4]) beam(G.at(-9.5, ph, d), G.at(9.5, ph, d), 0.14);
  for (const u of [-9.2, -4.6, 0.2, 4.8, 9.3]) for (const d of [0.1, -4.4]) k.bar('metal', G.at(u, u < 0 ? ph - 3 : gy(u, 1), d), G.at(u, ph, d), 0.11, 0.11, L(rgb(96, 52, 44)));
  k.detail(() => { for (let u = -9.4; u < 9.5; u += 0.36) beam(G.at(u, ph + 0.2, 0.5), G.at(u, ph + 0.2, -4.8), 0.07); });
  // the banner over the way in
  const g = new Face(k, E.b, G.a), gm = g.len / 2;
  g.box('metal', gm - 4.1, gm + 4.1, 7.6, 11.5, 0.05, 0.1, L(rgb(190, 188, 180)));
  g.pic('jn_autumn', gm - 4.05, gm + 4.05, 7.65, 11.45, 0.12, 0.05, -0.6);
  // ---- the shops along the street: one storey, brick piers, awnings, long grass on the roofs
  for (const [ring, seed, kinds] of [[S1, 5, ['clothes', 'shoes', 'cafe', 'books']], [S2, 9, ['beauty', 'cafe']]] as const) {
    const r = ring as V2[];
    for (const f of k.faces(r)) {
      const street = f.n[0] < -0.5 && f.n[1] > 0.5;
      if (!street) {
        f.wall('brick', 0, f.len, 0, 3.9, [], BRK), f.box('conc', 0, f.len, 3.6, 4.1, -0.2, 0.08, FAIR);
        continue;
      }
      const m = kinds.length, w = f.len / m;
      f.box('brick', 0, f.len, 3.25, 4.1, -0.3, 0.06, BRK);
      for (let j = 0; j < m; j++) {
        f.box('brick', Math.max(0, j * w - 0.3), j * w + 0.3, 0, 3.25, -0.4, 0.08, BRK);
        fitOut(k, f, j * w + 0.32, Math.min(f.len, (j + 1) * w - 0.32), 0.08, 2.75, -0.05, [kinds[j]], seed * 13 + j);
        const c = [rgb(108, 50, 48), rgb(70, 92, 88), rgb(168, 146, 92), rgb(92, 78, 64), rgb(192, 186, 172), rgb(98, 76, 58)][(j + seed) % 6];
        f.box('metal', j * w + 0.32, (j + 1) * w - 0.32, 2.72, 3.25, -0.1, 0.12, L(shade(c, 0.75), 1.4, 0));
        f.letters((['jongno_s1', 'jongno_s2', 'jongno_s3', 'jongno_s4', 'jongno_s5', 'jongno_s6'] as const)[(j + (seed > 6 ? 4 : 0)) % 6], (j + 0.5) * w, 2.85, 0.27, { col: rgb(214, 206, 186), d: 0.12, t: 0.04, day: 0.06, night: 0.9 });
        const y0 = 2.7, y1 = 2.25, u0 = j * w + 0.4, u1 = (j + 1) * w - 0.4;
        k.quad('conc', f.at(u0, y1, 1.05), f.at(u1, y1, 1.05), f.at(u1, y0, 0.1), f.at(u0, y0, 0.1), L(c, 0.42, 0));
        k.quad('conc', f.at(u0, y0, 0.1), f.at(u1, y0, 0.1), f.at(u1, y1, 1.05), f.at(u0, y1, 1.05), L(shade(c, 0.55)));
        k.quad('conc', f.at(u0, y1 - 0.16, 1.05), f.at(u1, y1 - 0.16, 1.05), f.at(u1, y1, 1.05), f.at(u0, y1, 1.05), L(shade(c, 0.9), 0.3, 0));
      }
      f.box('brick', f.len - 0.35, f.len, 0, 3.25, -0.4, 0.08, BRK);
      for (let u = 0.5, e = 0; u < f.len; u += 0.95, e++) { const p = f.xz(u, -0.35); k.shrub(p[0], 4.0, p[1], 0.42 + 0.16 * ((e * 3) % 4) / 3, 11 + e); }
    }
    k.cap('conc', r, 4.05, L(rgb(92, 92, 62), 0.4, 0.4));
  }
}
