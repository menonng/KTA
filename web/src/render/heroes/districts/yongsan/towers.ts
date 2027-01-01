// The towers round the square before 용산역: the stepped white one with ribbon windows, the pair with bowed fronts on a
// pierced white podium, the dark glass one, the beige flats, the blue office slab (docs/districts/yongsan.md).
import { Face, type Kit, type RGB, type V2, type V3 } from '../../kit';
import { dir, hedge, inset, L, plant, rgb, shops, STEEL } from './parts';

/** What of a ring lies east of x0 and west of x1. */
export function between(r: V2[], x0: number, x1: number): V2[] {
  let p = r;
  for (const [x, s] of [[x0, 1], [x1, -1]] as const) {
    const q: V2[] = [];
    p.forEach((a, i) => {
      const b = p[(i + 1) % p.length], da = (a[0] - x) * s, db = (b[0] - x) * s;
      if (da >= 0) q.push(a);
      if (da * db < 0) q.push([x, a[1] + ((b[1] - a[1]) * da) / (da - db)]);
    });
    p = q;
  }
  return p;
}
const POD: V2[] = [[3634.75, 3094], [3652.65, 3078.15], [3688.95, 3031.85], [3738.3, 3071.55], [3642.15, 3198.1], [3589.1, 3160.4]];
/** One of the pair: `e` its east corner, 58 m along the short side of the block, 27 deep. */
function bowed(k: Kit, e: V2, top: number, low: [number, number], seed: number) {
  const s: V2 = dir([3738.3, 3071.55], [3688.95, 3031.85]), b: V2 = dir([3738.3, 3071.55], [3642.15, 3198.1]), at = (u: number, v: number): V2 => [e[0] + s[0] * u + b[0] * v, e[1] + s[1] * u + b[1] * v];
  const U = 58, V = 27, n = 14, y0 = 17, blue = rgb(74, 108, 132), white = L(196, 200, 203), dark = rgb(38, 56, 70), roof = top - 9;
  const sag = (t: number) => 3.4 * (1 - (2 * t - 1) ** 2);
  const line = (v: number, sgn: number): V2[] => Array.from({ length: n + 1 }, (_, i) => at((U * i) / n, v + sgn * sag(i / n)));
  // Faces look out when built with their left end first: the north-east front runs from its east corner
  const front = line(0, 1), back = line(V, -1).reverse(), storeys = Math.round((roof - y0) / 3.55), h = (roof - y0) / storeys;
  const run = (pts: V2[]) => pts.slice(1).map((q, i) => new Face(k, pts[i], q));
  for (const [q, wall] of [[run(front), 0], [run(back), 1]] as const) q.forEach((f, i) => {
    f.glass(0, f.len, y0, roof, 0, { nu: 3, nv: storeys, col: blue, line: 0.035, use: 1 });
    for (let j = 0; j <= storeys; j++) f.rect('metal', 0, f.len, y0 + j * h - 0.42, y0 + j * h + 0.42, 0.14, white);
    // (two upright breaks in the bow)
    if (i === 5 || i === 11) f.box('metal', -0.35, 0.35, y0, roof - (wall ? 4 : 10), 0, 0.75, white);
    // the open lattice over the last storey
    f.rect('metal', 0, f.len, top - 0.6, top, 0.1, white);
    k.detail(() => {
      for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) {
        const u = (f.len * (c + (r % 2) * 0.5)) / 3, y = roof + 1.2 + r * 1.45;
        f.rect('metal', u, Math.min(f.len, u + f.len / 4.2), y, y + 0.5, -0.05, L(150, 112, 96));
      }
    });
    f.rect('metal', 0, f.len, roof, top - 0.6, -0.9, L(92, 96, 98, 1.4, 1.4));
  });
  // the two ends, blue glass between pale piers
  for (const f of [new Face(k, at(U, 0), at(U, V)), new Face(k, at(0, V), at(0, 0))]) {
    f.glass(0, f.len, y0, top, 0, { nu: 14, nv: storeys, col: rgb(60, 92, 116), line: 0.05, dark: false, use: 1 });
    for (const u of [0, 5.2, f.len - 5.2, f.len]) f.box('metal', Math.max(-0.5, u - 0.5), Math.min(f.len + 0.5, u + 0.5), y0, top + 0.6, -0.4, 0.6, white);
  }
  const ring: V2[] = [...front, ...back];
  k.cap('conc', ring, roof + 1, L(146, 148, 146));
  k.cap('conc', ring, y0, L(176, 178, 178), true);
  // the dark wave on the roof
  const wv = 12, wave = (t: number) => top + 1.6 + 2.2 * Math.sin(t * 7.6 + 0.4);
  for (let i = 0; i < wv; i++) {
    const [t0, t1] = [i / wv, (i + 1) / wv], p = (t: number, v: number, y: number): V3 => { const q = at(16 + 26 * t, v); return [q[0], y, q[1]]; };
    const D = L(52, 58, 64, 1, 0);
    k.quad('metal', p(t0, 8, wave(t0)), p(t0, 19, wave(t0)), p(t1, 19, wave(t1)), p(t1, 8, wave(t1)), D);
    k.quad('metal', p(t0, 8, roof), p(t1, 8, roof), p(t1, 8, wave(t1)), p(t0, 8, wave(t0)), D);
    k.quad('metal', p(t1, 19, roof), p(t0, 19, roof), p(t0, 19, wave(t0)), p(t1, 19, wave(t1)), D);
  }
  // the darker office blocks that stand out of the lower half, on tall columns
  for (const [u0, u1, v0, v1, t] of [[6, 34, -5, 0.5, low[0]], [16, 46, -9, -5, low[1]], [8, 48, V - 0.5, V + 6, low[1]]] as const) {
    const r = [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)];
    for (const f of k.faces(r)) f.glass(0, f.len, y0 + 5, t, 0, { nu: Math.max(2, Math.round(f.len / 1.4)), nv: Math.round((t - y0 - 5) / 3.6) * 2, col: dark, line: 0.05, use: 0 });
    k.cap('metal', r, t, STEEL);
    k.cap('metal', r, y0 + 5, L(150, 153, 155), true);
    for (const [u, v] of [[u0 + 1, v0 + 1], [u1 - 1, v0 + 1]]) { const p = at(u, v); k.tube('metal', p[0], p[1], 0.7, y0 - 3, y0 + 5, white, 14); }
  }
  plant(k, [at(4, 5), at(14, 5), at(14, 20), at(4, 20)], roof + 1, seed, 3);
}
export function pair(k: Kit) {
  const white = L(200, 201, 199, 2.1, 2.1), F = k.faces(POD), y0 = 6.2, y1 = 16;
  F.forEach((f, i) => {
    const n = Math.floor(f.len / 1.55), s = f.len / n;
    // a pierced white wall hung over a glass ground floor
    f.rect('metal', 0, f.len, y0, y1, 0, white);
    f.box('metal', 0, f.len, y1 - 0.1, y1 + 0.5, -0.4, 0.1, L(196, 197, 195));
    k.cap('metal', [f.xz(0), f.xz(f.len), f.xz(f.len, -3), f.xz(0, -3)], y0, L(150, 152, 152), true);
    for (let c = 0; c < n; c++) for (let r = 0; r < 6; r++) {
      // (windows in drifts, blind squares between them)
      if (Math.sin(c * 0.21 + i * 2) + Math.cos(r * 0.9 + c * 0.13) * 0.8 < -0.35) continue;
      const u = s * (c + 0.5), y = y0 + 1.1 + r * 1.55;
      f.rect('glass', u - 0.48, u + 0.48, y - 0.48, y + 0.48, 0.02, { col: rgb(50, 60, 68), aux: [0, 0, 0] });
    }
    const g = f.part(0, f.len, -3), big = f.len > 60;
    if (big) {
      const m = f.len > 120 ? 28 : 21;
      shops(k, g, 6, 6 + m, 0.1, 4.6, 0, ['cafe', 'clothes', 'beauty', 'bank', 'bakery'], 520 + i, STEEL);
      g.room(0, 6, 0.1, 4.6, 0, 6, 4.5, 1);
      g.room(6 + m, g.len, 0.1, 4.6, 0, 7, 4.5, 2);
      k.detail(() => { for (let u = 6 + m; u < g.len; u += 1.7) g.box('metal', u - 0.04, u + 0.04, 0.1, 4.6, 0, 0.08, STEEL); });
    } else g.glass(0, g.len, 0.1, 4.6, 0, { nu: Math.round(g.len / 1.7), nv: 2, col: rgb(60, 70, 76), line: 0.045, use: 2 });
    g.box('metal', 0, g.len, 4.6, y0, -0.2, 0.3, L(74, 78, 82));
    for (let u = 4; u < f.len - 3; u += 9.2) { const p = f.xz(u, -0.8); k.tube('conc', p[0], p[1], 0.5, 0, y0, L(190, 190, 186), 12); }
    if (big) for (let u = 12, j = 0; u < f.len - 8; u += 17, j++) k.detail(() => g.letters((['yongsan_s1', 'yongsan_s2', 'yongsan_s3', 'yongsan_s4'] as const)[j % 4], u, 4.95, 0.75, { col: rgb(218, 218, 214), d: 0.32, t: 0.08, day: 0.12 }));
  });
  k.cap('stone', POD, y1 - 0.4, L(150, 150, 144, 1, 1));
  hedge(k, [3660, 3150], [3684, 3118], y1 - 0.4, 1.7, 540, 3);
  hedge(k, [3626, 3150], [3650, 3116], y1 - 0.4, 1.7, 560, 3);
  bowed(k, [3722, 3090], 151, [81, 70], 21);
  bowed(k, [3674, 3154.5], 151, [80, 69], 22);
}
