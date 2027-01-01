// 홍익로6길 57: the beauty store's glass corner.
import { ball, deckOf, disc, I, shelves } from '../indoors';
import { Face, inset, outward, rgb, rng, type Kit, type RGB, type V2, type V3 } from '../kit';
import { plant } from '../station';
import { BLACK, cables, camera, condenser, doors, drain, G, L, meters, put, roofUnit, STEEL } from './parts';

const WHITE = rgb(206, 207, 204);
/** The glass corner of the beauty store: a white cap round clear glass in 1.8 m panes, green rooms behind it, a dark band with the name. */
export function oliveCorner(k: Kit) {
  // the map cuts the corner off too deeply: 2.74 m in the photograph
  const A0: V2 = [-94.15, 63.45], A1: V2 = [-85.25, 72.9], B0: V2 = [-85.05, 77.2], B1: V2 = [-94.65, 85.35];
  const cross = (p: V2, q: V2, r: V2, s: V2): V2 => {
    const a = q[0] - p[0], b = q[1] - p[1], c = s[0] - r[0], d = s[1] - r[1], t = ((r[0] - p[0]) * d - (r[1] - p[1]) * c) / (a * d - b * c);
    return [p[0] + a * t, p[1] + b * t];
  };
  const X = cross(A0, A1, B0, B1), near = (p: V2): V2 => [X[0] + (p[0] - X[0]) * 0.637, X[1] + (p[1] - X[1]) * 0.637];
  const C0 = near(A1), C1 = near(B0), ring: V2[] = [C1, B1, [-105.15, 73.1], A0, C0];
  const y2 = 2.72, y3 = 3.7, y4 = 6.4, y5 = 7.35, y6 = 10.1, y7 = 11.2, y8 = 14.05, H = 15.9;
  const green = rgb(42, 166, 92), dk = L(rgb(38, 44, 50)), band = L(rgb(66, 60, 58), 2.4, 0), cap = L(rgb(204, 208, 214), 2.7, 0);
  const sash = rgb(150, 178, 190), glassY: [number, number][] = [[0.12, y2], [y3, y4], [y5, y6], [y7, y8]];
  const strips: { f: Face; near: number; len: number }[] = [];
  for (const f of k.faces(ring)) {
    if (f.n[0] < -0.2) {
      // the two walls towards its neighbours: sheet metal, a door for goods, louvres, machines on brackets, pipes
      const long = f.len > 12.7;
      f.rect('metal', 0, f.len, 0, H - 0.05, 0, L(rgb(164, 167, 168), 1.2, 2.4));
      k.detail(() => {
        f.box('metal', 1.2, 3.2, 0, 2.3, 0, 0.06, L(rgb(112, 118, 120), 1, 0)), f.box('metal', 2.1, 2.14, 0.95, 1.15, 0.06, 0.13, L(STEEL)), f.box('metal', 1.05, 3.35, 2.42, 2.5, 0, 0.9, L(rgb(140, 144, 146)), true), f.box('lamp', 2.05, 2.35, 2.36, 2.42, 0.3, 0.42, L(rgb(255, 236, 206)));
        for (const y of [4.2, 8, 11.8]) f.box('metal', f.len - 2.6, f.len - 1.2, y, y + 0.9, 0, 0.08, L(rgb(96, 102, 104), 0, 0.1));
        for (const y of [3.7, 7.4, 11.1]) f.box('metal', 0, f.len, y - 0.03, y + 0.03, 0, 0.04, L(rgb(120, 124, 126)));
      });
      for (let j = 0; j < (long ? 4 : 2); j++) condenser(f, 5 + j * 1.25, 3.0, 0, true);
      drain(f, 0.35, 0, H - 0.4, 0, rgb(132, 136, 138)), drain(f, f.len - 0.4, 0, H - 0.4, 0, rgb(132, 136, 138)), cables(f, 3.4, f.len - 0.6, 2.7, 0, 3, 5), camera(f, 3.6, 2.7), meters(f, 3.7, 1.1, 3);
      continue;
    }
    const cut = f.len < 6, n = cut ? 2 : 8, w = f.len / n;
    for (const [i, [a, b]] of glassY.entries()) if (!(cut && i === 0)) f.pane(0, f.len, a, b, 0, i === 3 ? 0.04 : 0.16, i === 0 ? 1.8 : 2.2);
    // painted glass over the slabs
    for (const [a, b] of [[y4, y5], [y6, y7]]) f.glass(0, f.len, a, b, 0, { nu: n, nv: 1, col: sash, line: 0.012, use: -1 });
    k.detail(() => {
      for (let j = 0; j <= n; j++) f.box('metal', j * w - 0.028, j * w + 0.028, y3, y8, -0.12, 0.045, dk);
      if (!cut) for (let j = 0; j <= n; j++) f.box('metal', j * w - 0.02, j * w + 0.02, 0.1, y2, -0.12, 0.03, dk);
      for (const y of [y3, y4, y5, y6, y7, y8]) f.box('metal', 0, f.len, y - 0.025, y + 0.025, -0.1, 0.045, dk);
    });
    // the band with the name, the corner of it steel
    f.box('metal', 0, f.len, y2, y3, -0.4, 0.14, cut ? L(rgb(168, 170, 168), 0.92, 0) : band);
    // the cap stands out over the glass and comes down the far end
    f.box('metal', -0.1, f.len + 0.1, y8, H, -0.6, 0.3, cap);
    if (cut) {
      const s = L(rgb(168, 170, 168), 0, 1.1), d0 = 0.57, d1 = 2.05;
      for (const [a, b] of [[0, d0], [d1, f.len]]) f.box('metal', a, b, 0, y2, -0.5, 0.14, s);
      f.box('metal', d0, d1, 2.3, y2, -0.5, 0.14, s);
      k.detail(() => {
        f.box('metal', d0, d1, 2.03, 2.3, -0.4, 0.05, L(BLACK));
        f.pic('town', d0 + 0.02, d1 - 0.02, 2.05, 2.28, 0.053, 0.5, 0, 'sign');
        const m = (d0 + d1) / 2;
        for (const [a, b] of [[d0, m], [m, d1]]) {
          f.frame({ u0: a, u1: b, y0: 0.05, y1: 2.03 }, -0.12, 0.07, 0.07, L(rgb(150, 152, 150)));
          f.rect('metal', a + 0.24, a + 0.5, 1.25, 1.62, -0.085, L(rgb(196, 196, 190)));
        }
        f.box('metal', m - 0.1, m - 0.06, 0.8, 1.5, -0.05, 0, L(rgb(200, 202, 204)));
        f.box('metal', m + 0.06, m + 0.1, 0.8, 1.5, -0.05, 0, L(rgb(200, 202, 204)));
      });
      f.pane(d0, d1, 0.05, 2.03, -0.1, 0.1);
      continue;
    }
    const at0 = f.n[1] < 0; // (is the corner at its left end?)
    strips.push({ f, near: at0 ? 1 : -1, len: f.len });
    k.detail(() => {
      const s = (v: number) => (at0 ? v : f.len - v), R = (a: number, b: number) => [Math.min(s(a), s(b)), Math.max(s(a), s(b))] as const;
      // green light: a thin stick by the corner, a broad sheet further on
      for (const [y0, y1] of glassY) {
        const [a, b] = R(0.34, 0.5), [c, d] = R(7.05, 8.1);
        f.box('inn', a, b, y0, y1, -0.35, -0.2, I(green, 0.4, 1.3));
        f.rect('inn', c, d, y0, y1, -0.3, I(green, 0.4, y0 > 11 ? 1.1 : 0.9));
      }
      // the top floor: green walls a step back from the glass, silver balloons before them
      for (let j = 0; j < 7; j++) {
        const [a, b] = R(0.7 + j * 1.8, 0.7 + j * 1.8 + (j === 4 ? 0.7 : 1.35));
        f.rect('inn', a, b, y7 + 0.02, y8 - 0.3 - (j % 3) * 0.35, -1.0 - (j % 2) * 0.35, I(green, 1, 0.95));
      }
      const q = rng(57 + f.len * 10);
      for (let j = 0; j < 11; j++) {
        const u = s(0.8 + q() * 11), r = 0.16 + q() * 0.32;
        ball(k, 'inn', f.at(u, y7 + r + 0.1 + q() * 1.9, -0.5 - q() * 0.35), r, I([rgb(206, 220, 216), rgb(150, 220, 170), rgb(232, 238, 120)][Math.floor(q() * 3)], 0.4, 0.3), 12);
      }
    });
    // the name: white letters with the round mark between them, a small framed word after
    const from = at0 ? 5.2 : f.len - 7.9, h = 0.42, yo = 3.0, look = { col: rgb(244, 244, 240), side: rgb(110, 110, 108), d: 0.17, t: 0.09, day: 0.4, night: 1.4, lean: 0.12, wide: 1.42 };
    const o = f.letters('olive_a', from, yo, h, { ...look, align: 'left' });
    const rc = o.left + o.w + 0.36, y0 = yo + h / 2 + 0.02;
    for (const [rad, d, c] of [[0.27, 0.24, rgb(150, 200, 40)], [0.25, 0.3, rgb(96, 170, 40)]] as const) f.wire('face', Array.from({ length: 20 }, (_, i) => [rc + rad * 0.82 * Math.cos(i * 0.31416), y0 + rad * Math.sin(i * 0.31416), d + 0.03 * Math.cos(i * 0.31416)] as V3), 0.075, G(c, 0.3, 1), true);
    ball(k, 'face', f.at(rc, y0 - 0.03, 0.24), 0.12, G(rgb(120, 180, 40), 0.25, 0.9), 10, 1.3);
    const p = f.letters('olive_b', rc + 0.34, yo, h, { ...look, align: 'left' });
    const g = p.left + p.w + 0.24;
    const hd = f.letters('hongdae', g + 0.05, yo + 0.1, 0.23, { col: rgb(244, 244, 240), d: 0.16, t: 0.03, day: 0.4, night: 1.4, align: 'left' });
    for (const y of [yo - 0.01, yo + 0.4]) f.box('face', g, g + hd.w + 0.1, y, y + 0.025, 0.14, 0.18, G(rgb(244, 244, 240), 0.4, 1.4));
  }
  // a pair of doors at the far end of the left front, its mat; steel plates and the yellow dots before the corner door; posts along the kerb
  for (const { f, near } of strips) {
    if (near < 0) { doors(f, 1.75, 3.35, 0.1, 2.35, 0.01, L(rgb(168, 172, 174))), k.detail(() => f.box('metal', 1.7, 3.4, 2.35, 2.45, -0.02, 0.06, dk)); }
    for (let j = 0; j < 3; j++) { const p = f.xz(near > 0 ? f.len - 0.9 - j * 1.5 : 0.9 + (j ? 3 + j * 1.4 : 0), 1.1); k.detail(() => (k.tube('metal', p[0], p[1], 0.055, -0.1, 0.85, L(rgb(150, 154, 156)), 10), k.tube('metal', p[0], p[1], 0.058, 0.66, 0.74, L(rgb(170, 138, 62)), 10))); }
    f.wash(f.len * 0.1, f.len * 0.9, y3, y3 + 1.1, 0.06, rgb(34, 36, 38)), f.wash(0.4, f.len - 0.4, y8 + 0.1, H, 0.31, rgb(40, 48, 44));
    k.detail(() => { for (let j = 0; j < 8; j++) f.box('lamp', (j + 0.5) * (f.len / 8) - 0.05, (j + 0.5) * (f.len / 8) + 0.05, y2 - 0.03, y2 - 0.005, 0.02, 0.1, L(rgb(255, 244, 226))); });
  }
  { const f = new Face(k, C0, C1).n[0] > 0 ? new Face(k, C0, C1) : new Face(k, C1, C0), m = (0.57 + 2.05) / 2;
    k.detail(() => {
      f.box('metal', m - 0.85, m + 0.85, 0, 0.02, 0.14, 0.75, L(rgb(132, 136, 138), 0.06, 0.06)); for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) f.box('conc', m - 0.9 + i * 0.3 + 0.01, m - 0.61 + i * 0.3, 0, 0.022, 0.78 + j * 0.3, 1.07 + j * 0.3, L(rgb(168, 136, 58), 0.05, 0.05));
      camera(f, 2.45, 2.55, 0.14);
    }); }
  const cr = inset(ring, -0.3);
  k.cap('metal', cr, y8, cap, true, [inset(ring, 0.02)]);
  k.roof('metal', cr, H, 1.1, 0.6, cap);
  // the storey on the roof, behind the cap: pale clear glass in the same panes, posts and a sheet of blinds seen through it
  { const up = inset(ring, (i) => { const r = outward(ring), a = r[i], b = r[(i + 1) % r.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return l < 6 ? 4.2 : a[0] - b[0] !== 0 && -(b[1] - a[1]) < -0.2 * l ? 0.5 : 1.3; }), T = 20.3;
    for (const f of k.faces(up)) {
      const n = Math.max(1, Math.round(f.len / 1.6));
      if (f.n[0] < -0.2) { f.rect('metal', 0, f.len, H - 1.1, T, 0, L(rgb(164, 167, 168), 1.2, 2.4)); continue; }
      f.glass(0, f.len, H - 1.1, H + 0.9, 0, { nu: n, nv: 1, col: rgb(132, 158, 174), line: 0.02, use: 0 }), f.glass(0, f.len, H + 0.9, H + 3.4, 0, { nu: n, nv: 1, col: rgb(140, 164, 178), line: 0.02, use: 0 }), f.glass(0, f.len, H + 3.4, T, 0, { nu: n, nv: 1, col: rgb(132, 158, 174), line: 0.02, use: -1 });
    }
    k.roof('metal', up, T, 0.5, 0.25, L(rgb(190, 194, 198))), plant(k, inset(up, 2), T - 0.5, 57);
    k.detail(() => { const f = k.faces(cr).find((q) => q.n[1] > 0.3 && q.n[0] > -0.2)!; for (let i = 0; i < 2; i++) roofUnit(f, 1.2 + i * 1.3, H - 1.1, -1.55); }); }


  // ---- the floors
  const slab = rgb(168, 170, 166), core = inset(ring, 6);
  const F = (c: RGB, g = 0) => (deep: number) => I(c, deep, g);
  deckOf(k, ring, 0.1, 0.05, F(rgb(110, 106, 100)));
  deckOf(k, ring, y2 + 0.35, 0.1, F(rgb(66, 66, 66)), true);
  deckOf(k, ring, y3 + 0.05, 0.1, F(rgb(150, 146, 138)));
  deckOf(k, ring, y4 - 0.02, 0.1, F(rgb(58, 60, 60)), true);
  deckOf(k, ring, y5 + 0.03, 0.1, F(rgb(176, 174, 168)));
  deckOf(k, ring, y6 - 0.02, 0.1, F(rgb(120, 124, 124)), true);
  deckOf(k, ring, y7 + 0.03, 0.1, F(rgb(120, 190, 130)));
  deckOf(k, ring, y8 - 0.02, 0.1, F(rgb(120, 200, 140)), true);
  k.ring('inn', core, 0, y3, I(rgb(70, 72, 70), 6));
  k.ring('inn', core, y3, y8, I(slab, 6));
  k.detail(() => {
    for (const { f, near } of strips) {
      const s = (v: number) => (near > 0 ? v : f.len - v), R = (a: number, b: number) => [Math.min(s(a), s(b)), Math.max(s(a), s(b))] as const;
      // ground floor: a painted wall behind the glass, shelves with lit backs, a counter
      const [a0, a1] = R(1.7, 4.9);
      f.pic('mural', a0, a1, 0.15, 2.6, -0.75, 0.35, 0.8);
      for (let i = 0; i < 4; i++) {
        const [a, b] = R(5.2 + i * 1.9, 6.8 + i * 1.9);
        shelves(k, f, a, b, 0.15, 2.3, -2.6, 5, 'g_beauty', 60 + i, rgb(120, 122, 118), 0.22);
      }
      for (let i = 0; i < 3; i++) f.box('inn', s(6 + i * 2.4) - 0.7, s(6 + i * 2.4) + 0.7, 0.1, 1.0, -1.7, -1.0, I(rgb(120, 118, 112), 1.3));
      // second floor: a ceiling of glowing squares on one side, rows of tubes on the other, racks
      if (near < 0)
        for (let i = 0; i < 7; i++) for (let j = 0; j < 3; j++) {
          const u = s(1.0 + i * 1.02);
          k.quad('inn', f.at(u - 0.46, y4 - 0.08, -1.5 - j * 1.02), f.at(u + 0.46, y4 - 0.08, -1.5 - j * 1.02), f.at(u + 0.46, y4 - 0.08, -0.6 - j * 1.02), f.at(u - 0.46, y4 - 0.08, -0.6 - j * 1.02), I(rgb(238, 232, 180), 9, 1.5));
        }
      for (const [y, from] of [[y4, near < 0 ? 8.4 : 0.8], [y6, 0.8]] as const)
        for (let i = 0; i < 5; i++) {
          const [a, b] = R(from, f.len - 0.6), d = -0.9 - i * 1.0;
          k.quad('inn', f.at(a, y - 0.1, d), f.at(b, y - 0.1, d), f.at(b, y - 0.1, d + 0.06), f.at(a, y - 0.1, d + 0.06), I(rgb(250, 250, 244), 9, 3));
          f.rect('inn', a, b, y - 0.12, y - 0.08, d + 0.03, I(rgb(250, 250, 244), 9, 2));
        }
      for (let i = 0; i < 6; i++) {
        const [a, b] = R(1.4 + i * 2.0, 2.9 + i * 2.0);
        shelves(k, f, a, b, y3 + 0.1, y3 + 1.75, -2.4 - (i % 2) * 0.8, 4, 'g_beauty', 80 + i, rgb(60, 60, 62), 0.05);
        if (i % 2) shelves(k, f, a, b, y5 + 0.1, y5 + 1.5, -2.8, 4, 'g_beauty', 90 + i, rgb(236, 236, 230), 0.4);
      }
    }
    // a word drawn in white neon on the second floor's glass
    // people: some at the shelves, two at the till, a few up each flight; the till's wall lit green with the name on it
    for (const { f, near } of strips) {
      const s = (v: number) => (near > 0 ? v : f.len - v);
      for (const [y, l] of [[0.1, [[2.2, 1.7, 0.4], [4.4, 1.9, 3.3], [6.9, 2.0, 2.6], [8.8, 2.1, 3.4], [10.6, 1.4, 1]]], [y3 + 0.05, [[1.8, 1.6, 3], [3.9, 1.2, 2.7], [7.4, 1.5, 3.5], [10.1, 1.3, 0.5]]], [y5 + 0.03, [[2.6, 1.3, 2.9], [5.9, 1.5, 0.6], [9.4, 1.6, 3.2]]]] as [number, V3[]][]) {
        const q = put(k, f, y, 0); l.forEach(([u, v, t], i) => q.who(s(u), v, t, false, 0, i + (near > 0 ? 0 : 3)));
      }
      const q = put(k, f, 0.1, 0);
      q.box(Math.min(s(2.2), s(5.2)), Math.max(s(2.2), s(5.2)), 0, 0.95, 4.2, 4.8, rgb(52, 120, 84)), q.box(Math.min(s(2.1), s(5.3)), Math.max(s(2.1), s(5.3)), 0.95, 1.0, 4.15, 4.85, rgb(190, 192, 190));
      q.box(Math.min(s(1.6), s(5.8)), Math.max(s(1.6), s(5.8)), 1.45, 2.1, 5.86, 5.95, green, 0.9);
      for (const v of [3, 4.2]) q.who(s(v), 5.3, 0, false, 0, Math.round(v));
      f.letters('olive_a', s(3.7) - 0.5, 1.72, 0.26, { col: rgb(206, 214, 208), d: -5.85, t: 0.02, day: 1, night: 5.8, m: 'inn', ms: 'inn', lean: 0.12 }), f.letters('olive_b', s(3.7) + 0.55, 1.72, 0.26, { col: rgb(206, 214, 208), d: -5.85, t: 0.02, day: 1, night: 5.8, m: 'inn', ms: 'inn', lean: 0.12 });
      // broad sheets of light over the tills, rails of spots, goods piled on low stands
      for (let i = 0; i < 2; i++) { const [a, b] = [s(2 + i * 4.4), s(5.6 + i * 4.4)].sort((x, y) => x - y); k.quad('inn', f.at(a, y2 + 0.3, -4.9), f.at(b, y2 + 0.3, -4.9), f.at(b, y2 + 0.3, -3.3), f.at(a, y2 + 0.3, -3.3), I(rgb(255, 250, 236), 9, 1.5)); }
      for (let i = 0; i < 10; i++) { const u = s(1.1 + i * 1.15), p = f.at(u, y2 + 0.12, -1.3); k.tube('inn', p[0], p[2], 0.04, p[1], p[1] + 0.2, I(rgb(40, 42, 44), 1.3), 8), disc(k, [p[0], p[1] - 0.004, p[2]], 0.036, I(rgb(255, 246, 228), 1.3, 4), 8); }
      for (let i = 0; i < 3; i++) for (let j = 0; j < 14; j++) { const u = s(6 + i * 2.4) - 0.6 + (j % 7) * 0.18; f.box('inn', u, u + 0.12, 1.0, 1.08 + ((j * 7 + i) % 4) * 0.05, -1.62 + Math.floor(j / 7) * 0.3, -1.44 + Math.floor(j / 7) * 0.3, I([rgb(182, 112, 74), rgb(190, 192, 184), rgb(96, 140, 110), rgb(160, 90, 110)][(i + j) % 4], 1.4, 0.1)); }
      // the stair between the second and the third floor, seen against the glass at the far end
      if (near > 0) { const q3 = put(k, f, y3, 0); for (let i = 0; i < 17; i++) q3.box(f.len - 5.2 + i * 0.27, f.len - 4.9 + i * 0.27, 0.1 + i * 0.212, 0.24 + i * 0.212, 4.0, 5.3, rgb(150, 152, 150)); q3.bar([f.len - 5.2, 1.0, 4.0], [f.len - 0.6, 4.6, 4.0], 0.05, rgb(60, 62, 64)); }
    }
    const f = strips.find((q) => q.near < 0)!.f;
    f.pic('neon_town', f.len - 5.65, f.len - 1.24, 4.1, 4.88, -0.18, 1.5, 0.2);
  });
}
