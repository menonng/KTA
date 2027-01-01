// Three office towers by 여의도역: the pension fund's dark shaft with its flared crown, the post office's two white slabs drawn
// in at the waist, the teachers' fund in bronze fins (docs/districts/yeouido.md section 9).
import { disc, I } from '../../indoors';
import { fitOut } from '../../trades';
import { Face, rgb, shade, type Kit, type V2, type V3 } from '../../kit';
import { bed, bench, bollards, camera, canopy, crane, hall, paving, post, racks } from './street';
import { curtain, pad, punch, top, tree } from './blocks';
import { cap3, DARK, L, Plan, roofKit, STEEL } from './parts';

const BRONZE = rgb(88, 79, 65), UMBER = rgb(72, 66, 58);

/** 42 storeys, 220 m: dark glass behind bronze fins, a strip of pale glass up the middle of each side, notched corners, two clear storeys under a crown that spreads as it rises. */
export function pension(k: Kit) {
  const p = new Plan(k, [-200.7, 3950.6], [-237.1, 3904.8]), U = 58.5, V = 40.8, FOOT = 15.2, SH = 191, GL = 206.5, H = 220, ring = p.rect(0, U, -V, 0), DK = rgb(17, 22, 24), CLEAR = rgb(96, 124, 130);
  const cut = 2.3, skinRing: V2[] = [[cut, 0], [U - cut, 0], [U, -cut], [U, -V + cut], [U - cut, -V], [cut, -V], [0, -V + cut], [0, -cut]].map(([u, v]) => p.xz(u, v));
  for (const f of k.faces(skinRing)) {
    if (f.len < 5) {
      // the corner: a small loggia of pale glass on every storey
      f.glass(0, f.len, FOOT, GL, -0.1, { nu: 2, nv: Math.round((GL - FOOT) / 4.2), col: CLEAR, line: 0.05 });
      const n = Math.round((SH - FOOT) / 4.2), h = (SH - FOOT) / n; for (let j = 0; j <= n; j++) f.box('metal', 0.05, f.len - 0.05, FOOT + j * h - 0.3, FOOT + j * h + 0.3, -0.1, 0.55, L(UMBER));
      k.detail(() => { for (let j = 0; j < n; j++) f.box('metal', 0.2, f.len - 0.2, FOOT + j * h + 1.3, FOOT + j * h + 1.36, 0.42, 0.48, L(STEEL)); });
      continue;
    }
    const m = f.len / 2, s = 2.6;
    for (const [a, b] of [[0, m - s], [m + s, f.len]]) curtain(f, a, b, FOOT, SH, 0, { w: 1.52, h: 4.2, col: DK, fin: [0.16, 0.34], rail: [0.34, 0.16], finCol: BRONZE, railCol: UMBER });
    // (far off the fins are what gives it its stripes)
    for (const [a, b] of [[0, m - s], [m + s, f.len]]) { const n = Math.round((b - a) / 3.04); for (let i = 0; i <= n; i++) { const u = a + ((b - a) * i) / n; f.rect('metal', u - 0.13, u + 0.13, FOOT, SH, 0.3, L(BRONZE)); } }
    curtain(f, m - s, m + s, FOOT, SH, -0.5, { w: 1.3, h: 2.1, col: CLEAR, fin: [0.06, 0.12], rail: [0.1, 0.1], finCol: rgb(150, 158, 158) });
    for (const e of [-1, 1]) f.box('metal', m + e * s - 0.16, m + e * s + 0.16, FOOT, SH, -0.5, 0.4, L(BRONZE));
    curtain(f, 0, f.len, SH, GL - 3.4, -0.25, { w: 1.52, h: 2.95, col: CLEAR, fin: [0.07, 0.12], rail: [0.12, 0.1], finCol: rgb(150, 158, 158) });
    f.box('metal', 0, f.len, SH - 0.3, SH + 0.5, -0.3, 0.3, L(UMBER)), f.box('metal', 0, f.len, GL - 3.6, GL - 3.1, -0.4, 0.15, L(rgb(140, 146, 146)));
    // a screen of glass round the deck under the crown
    f.rect('glass', 0, f.len, GL - 3.1, GL, 0, { col: shade(CLEAR, 0.8), aux: [0, 0, -1] });
  }
  k.cap('metal', skinRing, GL - 3.1, L(rgb(120, 122, 118), 1.2, 1.2));
  // the crown: four leaning fields of louvres, mitred, and their inside
  const B = p.rect(6.5, U - 6.5, -V + 6.5, -6.5), T = p.rect(-0.4, U + 0.4, -V - 0.4, 0.4), y0 = GL - 3.1, fb = k.faces(B), ft = k.faces(T);
  fb.forEach((f, i) => { const g = ft[i], a = f.at(0, y0 + 2.2), b = f.at(f.len, y0 + 2.2), c = g.at(g.len, H), d = g.at(0, H); k.quad('metal', a, b, c, d, L(UMBER, 0, 0.42)), k.quad('metal', [b[0], b[1] + 0.3, b[2]], [a[0], a[1] + 0.3, a[2]], [d[0], H - 0.1, d[2]], [c[0], H - 0.1, c[2]], L(rgb(60, 56, 50), 0, 0.42)); k.bar('metal', b, c, 0.3, 0.3, L(BRONZE)), k.bar('metal', d, c, 0.35, 0.35, L(BRONZE)); f.rect('metal', 0, f.len, y0, y0 + 2.2, 0, L(rgb(44, 42, 40), 1.5, 0)); k.detail(() => { const t = 26; for (let j = 1; j < t; j++) { const q = j / t, e = (x: V3, y: V3): V3 => [x[0] + (y[0] - x[0]) * q + f.n[0] * 0.08, x[1] + (y[1] - x[1]) * q, x[2] + (y[2] - x[2]) * q + f.n[1] * 0.08]; k.bar('metal', e(a, d), e(b, c), 0.16, 0.1, L(shade(UMBER, 1.15))); } }); });
  k.cap('conc', B, y0 + 2.4, L(rgb(110, 112, 108))), roofKit(p, 9, 50, -32, -9, y0 + 2.4, 19), pad(k, p.xz(44, -20), 6.4, H - 2.4, p.yaw); k.detail(() => { for (const f of fb) f.wash(0.2, f.len - 0.2, y0 + 0.2, y0 + 2.4, 0.05, rgb(170, 130, 78)); });
  // the foot: bronze pilasters two storeys high, glass and halls between them, a lower band of louvres over it
  for (const f of k.faces(ring)) {
    const n = Math.round(f.len / 5.8), w = f.len / n, m = (Math.floor(n / 2) + (n % 2 ? 0.5 : 0)) * w, main = f.n[0] > 0.4 && f.n[1] < 0, back = f.n[0] < 0 && f.n[1] > 0;
    for (let i = 0; i <= n; i++) f.box('metal', Math.max(0, i * w - 0.55), Math.min(f.len, i * w + 0.55), 0, FOOT - 2.6, -1.2, 0.3, L(BRONZE, 1.1, 2.6));
    f.box('metal', 0, f.len, FOOT - 2.6, FOOT, -0.9, 0.3, L(UMBER, 2.9, 0)), f.rect('metal', 0, f.len, FOOT - 2.1, FOOT - 0.5, 0.31, L(rgb(52, 48, 44), 0, 0.2));
    hall(f, 0.3, f.len - 0.3, 0.05, 6, { d: -1.1, deep: 7.5, open: [true, true], floor: rgb(140, 134, 126), wall: rgb(150, 136, 116), ceil: rgb(190, 180, 164), lights: main ? 'zigzag' : 'lines', col: rgb(92, 80, 62), pane: 1.93, bars: [4.3], turn: main ? [m - 1.4, m + 1.4] : [], doors: main ? [m - w, m + w] : [w * 1.5, f.len - w * 1.5], seed: 300 + Math.round(f.len), people: main ? 5 : 3, desk: main ? m + 9 : NaN, lifts: main ? 4 : 0, gates: main ? 6 : 0, seats: back ? [w * 2.5] : main ? [m - 12] : [] });
    f.glass(0.3, f.len - 0.3, 6.1, FOOT - 2.6, -1.1, { nu: Math.round(f.len / 1.93), nv: 2, col: rgb(58, 62, 60), use: 3 });
    k.detail(() => { for (let i = 0; i < n; i++) { const u = i * w + 0.55, v = (i + 1) * w - 0.55; f.box('metal', u, v, 5.9, 6.5, -1.15, -0.8, L(UMBER)); f.wash(i * w - 0.5, i * w + 0.5, 0.2, 9, 0.33, rgb(150, 112, 62)); disc(k, f.at((u + v) / 2, FOOT - 2.62, -0.2), 0.13, I(rgb(255, 232, 190), 0.2, 4), 8); } camera(f, m - w, 5.4, 0.3); });
    if (main) { f.box('metal', m - w, m + w, 4.1, 4.9, -0.8, 1.7, L(BRONZE, 1.5, 0), true); f.letters('yeouido_pension', m, 4.2, 0.55, { col: rgb(224, 214, 194), d: 1.72, t: 0.06, night: 1.6, day: 0.15 }); paving(k, [f.xz(2, 0.3), f.xz(f.len - 2, 0.3), f.xz(f.len - 2, 11), f.xz(2, 11)], rgb(138, 134, 128), 0.7, { lines: Array.from({ length: 11 }, (_, i): [V2, V2] => [f.xz(m + (i - 5) * 1.5, 0.4), f.xz(m + (i - 5) * 3.6, 10.9)]), col: rgb(176, 172, 164), w: 0.55 }); for (const [a, b] of [[3, 17], [f.len - 17, f.len - 3]]) { bed(k, [f.xz(a, 4.6), f.xz(b, 4.6), f.xz(b, 8), f.xz(a, 8)], { seed: 400 + Math.round(a), h: 0.45, col: rgb(120, 112, 102) }); for (const q of [3, 7.5, 11.5]) { const c = f.xz(a + q, 6.3); tree(k, c[0], c[1], 6.4, 41 + Math.round(a + q), { y: 0.3, props: true }); } k.detail(() => bench(k, f.xz(a + 3, 9), f.xz(a + 6, 9), { wood: true })); } k.detail(() => bollards(k, f.xz(m - 9, 10.6), f.xz(m + 9, 10.6), 9, 0.07, 0.8, true)); }
    else if (f.n[1] > 0.4 && f.n[0] > 0) { f.letters('yeouido_pension_en', m, FOOT - 1.75, 0.85, { col: rgb(214, 204, 184), d: 0.33, t: 0.1, night: 1.6, day: 0.1 }); k.detail(() => racks(k, f.xz(4, 2.2), f.xz(10, 2.2), 8)); }
  }
}

/**
 * The post office, 33 storeys, 172 m: two slabs of white blades with dark glass between them, both drawn in at the waist; over a
 * curving line the blades run up unbroken, under it they are cut at each storey and shifted by half a step.
 */
export function postTower(k: Kit) {
  const p = new Plan(k, [42.5, 3869.3], [81.0, 3839.2]), U = 48.7, V = 36.2, H = 172, FOOT = 10.5, WH = rgb(178, 184, 188), GL = rgb(34, 46, 56), ST = 4.6, N = Math.round((H - FOOT - 4) / ST), h = (H - 4 - FOOT) / N;
  const bend = (y: number) => { const t = (y - FOOT) / (H - FOOT), s = (a: number, b: number) => { const q = Math.min(1, Math.max(0, (t - a) / (b - a))); return q * q * (3 - 2 * q); }; return 1.5 + 1.6 * (1 - s(0, 0.5)) * 0.4 + 5 * s(0.5, 0.72); };
  const edge = (y: number) => { const t = (y - FOOT) / (H - FOOT), q = Math.min(1, Math.max(0, (t - 0.5) / 0.2)); return 1.5 * (1 - q * q * (3 - 2 * q)); };
  const C = U / 2, hs = Array.from({ length: N + 1 }, (_, j) => FOOT + j * h);
  // each side of the plan as a strip whose two ends move with the height
  const side = (end: (y: number) => [V3, V3], wave: number, seed: number) => {
    for (let j = 0; j < N; j += 1) {
      const y = hs[j], y1 = hs[j + 1], [a, b] = end(y), [d, c] = end(y1), w = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(2, Math.round(w / 1.9)), o = 100 * seed;
      k.quad('glass', a, b, c, d, { col: GL, aux: [-0.03 / 1.5, 0.03 / (h / 2), 0] }, [[o, j * 2], [o + n, j * 2], [o + n, j * 2 + 2], [o, j * 2 + 2]]);
      const nn: V3 = [-(b[2] - a[2]) / w, 0, (b[0] - a[0]) / w], at = (t: number, up: number, e: number): V3 => { const m = (i: 0 | 1 | 2) => a[i] + (b[i] - a[i]) * t + (d[i] - a[i] + (c[i] - b[i] - d[i] + a[i]) * t) * up; return [m(0) + nn[0] * e, m(1), m(2) + nn[2] * e]; };
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n, line = 0.56 + 0.11 * Math.sin(t * 2.6 + wave), hi = j / N > line, s = hi ? 0 : (((j * 0.36) % 1) - 0.5) / n, q = (hi ? 0.14 : 0.25) / n, lo = 0, up = 1;
        const A = [at(t + s - q, lo, 0.3), at(t + s + q, lo, 0.3), at(t + s + q, up, 0.3), at(t + s - q, up, 0.3)] as const; k.quad('metal', ...A, L(WH));
        k.detail(() => { const P = [at(t + s - q, lo, 0), at(t + s + q, lo, 0), at(t + s + q, up, 0), at(t + s - q, up, 0)] as const; k.quad('metal', P[0], A[0], A[3], P[3], L(WH)), k.quad('metal', A[1], P[1], P[2], A[2], L(WH)); });
      }
      k.detail(() => k.bar('metal', at(0, 0, 0.06), at(1, 0, 0.06), 0.14, 0.18, L(rgb(120, 126, 130))));
    }
    for (const t of [0, 1]) for (let j = 0; j < N; j += 4) k.bar('metal', end(hs[j])[t], end(hs[Math.min(N, j + 4)])[t], 0.5, 0.5, L(shade(WH, 1.03)));
  };
  const P = (u: number, y: number, v: number) => p.p(u, y, v);
  side((y) => [P(C - bend(y), y, 0), P(edge(y), y, 0)], 0.4, 1), side((y) => [P(U - edge(y), y, 0), P(C + bend(y), y, 0)], 2.2, 2);
  side((y) => [P(edge(y), y, 0), P(edge(y), y, V)], 1.2, 3), side((y) => [P(U - edge(y), y, V), P(U - edge(y), y, 0)], 0.1, 4);
  side((y) => [P(edge(y), y, V), P(C - bend(y), y, V)], 2, 5), side((y) => [P(C + bend(y), y, V), P(U - edge(y), y, V)], 0.8, 6);
  // the cleft: flanks of dark glass running in to the core
  for (const [v0, v1, s] of [[0, 7, 1], [V, V - 7, -1]] as const) for (let j = 0; j < N; j += 2) {
    const y = hs[j], y1 = hs[Math.min(N, j + 2)], g = { col: rgb(30, 44, 50), aux: [-0.02, 0.02, 0] as V3 }, uv: [V2, V2, V2, V2] = [[j * 7, 0], [j * 7 + 4, 0], [j * 7 + 4, 4], [j * 7, 4]];
    const L0 = [P(C - bend(y), y, v0), P(C - 1.2, y, v1), P(C - 1.2, y1, v1), P(C - bend(y1), y1, v0)] as const, R0 = [P(C + 1.2, y, v1), P(C + bend(y), y, v0), P(C + bend(y1), y1, v0), P(C + 1.2, y1, v1)] as const;
    // (the front cleft is seen from the other side than the rear one)
    if (s > 0) k.quad('glass', L0[1], L0[0], L0[3], L0[2], g, uv), k.quad('glass', R0[1], R0[0], R0[3], R0[2], g, uv), k.quad('glass', P(C + 1.2, y, v1), P(C - 1.2, y, v1), P(C - 1.2, y1, v1), P(C + 1.2, y1, v1), g, uv);
    else k.quad('glass', ...L0, g, uv), k.quad('glass', ...R0, g, uv), k.quad('glass', P(C - 1.2, y, v1), P(C + 1.2, y, v1), P(C + 1.2, y1, v1), P(C - 1.2, y1, v1), g, uv);
  }
  // the head: the blades rise past the roof, beams across it, the white core
  const Y = H - 4;
  for (const r of [[[0, 0], [C - 6.5, 0], [C - 6.5, V], [0, V]], [[C + 6.5, 0], [U, 0], [U, V], [C + 6.5, V]]] as V2[][]) { const q = r.map(([u, v]) => p.xz(u, v)); for (const f of k.faces(q)) { const n = Math.round(f.len / 1.5); for (let i = 0; i <= n; i++) f.box('metal', Math.max(0, (i * f.len) / n - 0.14), Math.min(f.len, (i * f.len) / n + 0.14), Y, H, -0.1, 0.3, L(WH), true); f.box('metal', 0, f.len, H - 0.5, H, -0.3, 0.3, L(WH), true); } for (let v = 1.6; v < V; v += 2.1) k.bar('metal', P(r[0][0], H - 0.3, v), P(r[1][0], H - 0.3, v), 0.3, 0.35, L(WH)); }
  k.cap('conc', p.rect(0, U, 0, V), Y + 0.05, L(rgb(122, 124, 122)));
  { const q = p.xz(C + 1, 19); k.box('metal', q[0], Y, q[1], 7.4, 7.2, 11, p.yaw, L(rgb(200, 203, 204), 1.5, 1.8)); k.detail(() => { const g = p.xz(C + 2, 13); k.box('metal', g[0], Y + 7.2, g[1], 3.4, 2.2, 3.6, p.yaw, L(rgb(190, 194, 196), 1.2, 0)); const c = p.xz(C - 8, 8); crane(k, c[0], Y, c[1], [-p.t[0], -p.t[1]], 15, 8); }); }
  // the foot
  const R = p.rect(1.8, U - 1.8, 0.6, V - 0.6);
  k.cap('metal', p.rect(0, U, 0, V), FOOT, L(rgb(176, 180, 182), 1.5, 1.5), true);
  for (const f of k.faces(R)) {
    const road = f.n[0] < -0.4 && f.n[1] < -0.4, m = f.len / 2, n = Math.round(f.len / 7), w = f.len / n;
    if (road) {
      // the post office itself on the left of the way in, the lobby on its right
      fitOut(k, f, 0.4, m - 5, 0.05, 4.6, 0, ['bank'], 9), hall(f, m - 5, f.len - 0.4, 0.05, 6.2, { deep: 9, floor: rgb(170, 168, 164), wall: rgb(190, 188, 182), ceil: rgb(214, 214, 210), lights: 'zigzag', col: rgb(110, 116, 120), pane: 1.9, bars: [4.4], turn: [m - 1.5], doors: [m + 1.8], seed: 77, people: 6, desk: m + 11, lifts: 4, gates: 5, seats: [m + 6.5] });
      f.glass(0.4, m - 5, 4.7, 6.2, 0, { nu: 9, nv: 1, col: GL }), f.box('metal', 0.4, m - 5, 4.5, 4.8, -0.1, 0.1, L(rgb(110, 116, 120)));
      k.detail(() => { const u1 = m - 5, c = L(rgb(110, 116, 120)); for (let i = 0; i <= 9; i++) f.box('metal', 0.4 + ((u1 - 0.4) * i) / 9 - 0.03, 0.4 + ((u1 - 0.4) * i) / 9 + 0.03, 0, 4.5, -0.05, 0.08, c); f.box('metal', 0.4, u1, 0.02, 0.16, -0.05, 0.08, c); });
      canopy(f, m - 6, m + 6, 4.9, 4, rgb(176, 180, 182), { d: 0.1 }), f.box('metal', 1, m - 6.5, 6.3, 7.8, 0.05, 0.62, L(rgb(168, 60, 44), 3, 0));
      f.letters('yeouido_post', 1 + (m - 7.5) / 2, 6.62, 0.86, { col: rgb(226, 224, 216), d: 0.64, t: 0.08, night: 1.6, day: 0.2 }), f.letters('yeouido_post_en', m + 12, 7.1, 0.8, { col: rgb(206, 210, 210), d: 0.1, t: 0.12, night: 1.5, day: 0.1 });
      // the letter box by the door
      k.detail(() => { const q = f.xz(m - 8, 1.5); k.box('metal', q[0], 0, q[1], 0.28, 1.25, 0.24, p.yaw, L(rgb(170, 54, 40))), k.box('metal', q[0], 1.25, q[1], 0.31, 0.12, 0.27, p.yaw, L(rgb(150, 46, 36))), k.box('metal', q[0], 0.02, q[1], 0.31, 0.12, 0.27, p.yaw, L(rgb(60, 58, 56))); const g = f.part(m - 8.28, m - 7.72, 1.75); g.box('metal', 0.1, 0.46, 0.95, 1.01, 0, 0.02, L(DARK)); camera(f, m - 4.4, 5.6, 0.05); });
    } else hall(f, 0.1, f.len - 0.1, 0.05, 6.2, { deep: 6, open: [f.len > 40, f.len > 40], floor: rgb(170, 168, 164), wall: rgb(190, 188, 182), ceil: rgb(214, 214, 210), lights: 'lines', col: rgb(110, 116, 120), pane: 1.9, bars: [4.4], doors: [m], seed: 80 + Math.round(f.len), people: 3, desk: NaN, lifts: 0, gates: 0, seats: [m * 0.5, m * 1.5] });
    f.glass(0.2, f.len - 0.2, 6.3, FOOT, 0, { nu: Math.round(f.len / 1.9), nv: 2, col: GL });
    for (let i = 0; i <= n; i++) f.box('metal', Math.max(0, i * w - 0.35), Math.min(f.len, i * w + 0.35), 0, FOOT, -0.3, 0.5, L(rgb(170, 174, 176), 0, 2.6));
    k.detail(() => f.wash(0.3, f.len - 0.3, FOOT - 0.1, 5, 0.52, rgb(92, 96, 100)));
  }
  // two skirts of glass that swing out round the corners of the front
  for (const [u, s, r] of [[1.5, -1, 9.5], [U - 1.5, 1, 7]] as const) {
    const n = 9, at = (i: number, q: number, y: number): V3 => { const a = (i / n) * 1.5708; return P(u + s * Math.sin(a) * r * q * 0.72, y, 2 - Math.cos(a) * r * q * 0.62 + Math.sin(a) * 9 * q); }, c = L(rgb(186, 190, 192));
    for (let i = 0; i < n; i++) { const q = [at(i, 0.12, 8.6), at(i, 1, 5.1), at(i + 1, 1, 5.1), at(i + 1, 0.12, 8.6)]; cap3(k, 'glass', q, [0, 1, 0], { col: rgb(120, 140, 146), aux: [0, 0, -1] }), cap3(k, 'metal', q.map((v) => [v[0], v[1] - 0.12, v[2]] as V3), [0, -1, 0], L(rgb(150, 156, 158))); k.bar('metal', at(i, 1, 5.1), at(i + 1, 1, 5.1), 0.3, 0.3, c); k.detail(() => { k.bar('metal', at(i, 0.12, 8.65), at(i, 1, 5.18), 0.1, 0.14, c); for (const e of [0.4, 0.7]) k.bar('metal', at(i, e, 8.65 - 3.95 * (e - 0.12)), at(i + 1, e, 8.65 - 3.95 * (e - 0.12)), 0.08, 0.1, c); }); }
    for (const i of [1, 5, 8]) { const q = at(i, 0.94, 0); k.tube('metal', q[0], q[2], 0.12, 0, 5.2, c, 10); }
  }
  // before it: paving in squares of beds and trees, as one sees from above
  const A = (a: number, b: number, c: number, d: number) => p.rect(a, b, c, d); paving(k, A(-3, U + 3, -16, 0), rgb(140, 138, 134), 0.8, { lines: Array.from({ length: 9 }, (_, i): [V2, V2] => [p.xz(i * 6, -15.8), p.xz(i * 6, -7)]), col: rgb(108, 106, 102), w: 0.4 });
  for (const u of [1, 7.4, 13.8, 32, 38.4, 44.6]) { bed(k, A(u, u + 4, -14, -10.6), { seed: 500 + Math.round(u), h: 0.4, col: rgb(126, 122, 116), dense: 1.1 }); const q = p.xz(u + 2, -12.3); tree(k, q[0], q[1], 5.6, 60 + Math.round(u), { y: 0.25, props: true }); }
  k.detail(() => { for (const u of [12, 36]) { const q = p.xz(u, -8.6); post(k, q[0], q[1], 5, p.yaw); } bollards(k, p.xz(19, -15.2), p.xz(30, -15.2), 7, 0.07, 0.8, true); racks(k, p.xz(40, -4.4), p.xz(46, -4.4), 8); });
}

/** The teachers' fund, 27 storeys, 120 m: thin bronze fins along both long sides, broad ones at the ends with a loggia of green glass, beams over the roof. */
export function teachers(k: Kit) {
  const p = new Plan(k, [30.5, 3882.9], [-23.2, 3925.2]), U = 68.4, V = 42.2, H = 120, FOOT = 7.6, MID = 17.6, BR = rgb(116, 105, 86), GR = rgb(40, 52, 50), T = H - 5.4;
  // (v is out of the front towards the road: the body lies behind it)
  const ring: V2[] = [[0, 0], [U, 0], [U, -V], [8.6, -V], [8.6, -24.2], [0, -23]].map(([u, v]) => p.xz(u, v));
  for (const f of k.faces(ring)) {
    const long = f.len > 50, main = long && f.n[1] < 0, end = f.len > 17 && !long, m = f.len / 2;
    if (long) {
      curtain(f, 0, f.len, MID, T, 0, { w: 1.5, h: 4.05, col: GR, fin: [0.13, 0.42], rail: [0.16, 0.2], finCol: BR, railCol: rgb(92, 86, 76) });
      for (let i = 0, n = Math.round(f.len / 1.5); i <= n; i += 2) { const u = (i * f.len) / n; f.rect('metal', u - 0.11, u + 0.11, MID, H, 0.4, L(BR)); }
      f.box('metal', 0, f.len, H - 0.5, H, -0.3, 0.44, L(BR), true), f.box('metal', 0, f.len, T - 0.3, T + 0.3, -0.2, 0.3, L(rgb(92, 86, 76)));
      // the lowest storeys: the same fins further apart and deeper
      curtain(f, 0, f.len, FOOT, MID, -0.5, { w: 1.5, h: 5, col: rgb(54, 62, 58) }); for (let i = 0, n = Math.round(f.len / 3); i <= n; i++) { const u = (i * f.len) / n; f.box('metal', Math.max(0, u - 0.22), Math.min(f.len, u + 0.22), FOOT, MID - 0.4, -0.5, 0.5, L(shade(BR, 1.12))); } f.box('metal', 0, f.len, MID - 0.5, MID + 0.2, -0.5, 0.55, L(shade(BR, 1.1), 3, 0));
    } else {
      punch(f, 0, f.len, FOOT, T, { w: 3, h: 4.05, pier: end ? 1.15 : 0.9, band: 0.5, deep: 0.8, mat: 'metal', col: shade(BR, 1.25), joint: [0, 4.05], glass: GR, nu: 2, nv: 2, back: 0.5, bandCol: rgb(88, 82, 72) });
      for (let i = 0, n = Math.round(f.len / 3); i <= n; i++) { const u = (i * f.len) / n; f.box('metal', Math.max(0, u - 0.4), Math.min(f.len, u + 0.4), T, H, -0.6, 0, L(shade(BR, 1.25)), true); } f.box('metal', 0, f.len, H - 0.5, H, -0.6, 0.02, L(BR), true);
      if (end && f.n[0] > 0) { const a = f.len * 0.52, b = f.len * 0.94; for (const [y, t] of [[50, 20], [26, 9]]) { f.box('metal', a, b, y, y + t, -0.2, 0.06, L(rgb(44, 54, 52))), f.glass(a + 0.2, b - 0.2, y + 0.2, y + t - 0.2, 0.08, { nu: 4, nv: Math.round(t / 2), col: rgb(78, 124, 116) }); } }
    }
    const n = Math.max(1, Math.round(f.len / 6)), w = f.len / n;
    for (let i = 0; i <= n; i++) f.box('stone', Math.max(0, i * w - 0.5), Math.min(f.len, i * w + 0.5), 0, FOOT, -0.6, 0.2, L(rgb(128, 120, 106), 1, 0.9));
    f.box('metal', 0, f.len, FOOT - 1, FOOT, -0.6, 0.1, L(rgb(70, 66, 58), 3, 0));
    if (f.len < 6) { f.rect('stone', 0, f.len, 0, FOOT, -0.2, L(rgb(128, 120, 106), 1, 0.9)); continue; }
    hall(f, 0.3, f.len - 0.3, 0.05, FOOT - 1, { d: -0.55, deep: 7.4, open: [long, long], floor: rgb(158, 152, 142), wall: rgb(172, 158, 136), ceil: rgb(206, 198, 184), lights: main ? 'zigzag' : 'lines', col: rgb(96, 88, 74), pane: 2, bars: [4.3], turn: main ? [m - 3.2, m, m + 3.2] : [], doors: main ? [m - 9, m + 9] : [m], seed: 600 + Math.round(f.len), people: main ? 6 : 2, desk: main ? m + 15 : NaN, lifts: main ? 4 : 0, gates: main ? 6 : 0, seats: main ? [m - 17, m + 24] : f.len > 17 ? [m * 0.5] : [] });
    if (main) { canopy(f, m - 7, m + 7, 4.6, 4.4, rgb(104, 96, 82), { d: 0.2 }), f.letters('yeouido_teach', m, 5.1, 0.7, { col: rgb(224, 216, 200), d: 4.66, t: 0.08, night: 1.6, day: 0.15 }); k.detail(() => { f.box('metal', m - 7, m + 7, 4.94, 5.1, 4.5, 4.64, L(rgb(70, 66, 58))); camera(f, m - 8, 5, 0.2), camera(f, m + 8, 5, 0.2); }); }
    k.detail(() => f.wash(0.3, f.len - 0.3, FOOT - 1, 0.5, 0.22, rgb(112, 92, 62)));
  }
  // the roof: a deck behind the fins, beams both ways over it, tanks and the cleaners' crane
  k.cap('conc', ring, T, L(rgb(120, 122, 116))); roofKit(p, 14, 52, -34, -8, T, 23, rgb(176, 176, 170));
  for (let u = 2.6; u < U; u += 3) k.bar('metal', p.p(u, H - 0.3, 0), p.p(u, H - 0.3, u > 8.6 ? -V : -23), 0.22, 0.4, L(shade(BR, 1.3))); for (let v = -2.6; v > -V; v -= 7.4) k.bar('metal', p.p(v > -23 ? 0 : 8.6, H - 0.35, v), p.p(U, H - 0.35, v), 0.3, 0.5, L(shade(BR, 1.3)));
  k.detail(() => { const g = p.xz(60, -20); crane(k, g[0], T, g[1], [p.t[0], p.t[1]], 11, 8, rgb(150, 150, 144)); });
  for (const f of k.faces(ring)) if (f.len > 50 && f.n[1] < 0) f.letters('yeouido_teach', f.len - 8, H - 4.2, 2.2, { col: rgb(214, 212, 204), d: 0.5, t: 0.25, night: 1.6, day: 0.1 });
  // the forecourt: paving, two long beds, trees along the road
  const A = (a: number, b: number, c: number, d: number) => p.rect(a, b, c, d); paving(k, A(0, U, 0.2, 13), rgb(146, 141, 132), 0.9, { lines: [4.4, 8.8].map((v): [V2, V2] => [p.xz(0.5, v), p.xz(U - 0.5, v)]), col: rgb(110, 104, 96), w: 0.35 });
  for (const [a, b] of [[3, 23], [45, 65]]) { bed(k, A(a, b, 7.4, 11), { seed: 700 + a, h: 0.5, col: rgb(126, 118, 106), pines: [6.4, 5.6, 6.8], dense: 0.7 }); k.detail(() => bench(k, p.xz(a + 6, 5.9), p.xz(a + 9, 5.9), { wood: true })); }
  k.detail(() => { bollards(k, p.xz(26, 12.4), p.xz(42, 12.4), 8, 0.07, 0.8, true); for (const u of [24.5, 43.5]) { const q = p.xz(u, 11); post(k, q[0], q[1], 5, p.yaw); } racks(k, p.xz(50, 2.6), p.xz(57, 2.6), 8); });
}
