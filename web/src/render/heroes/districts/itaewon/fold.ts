// The museum on the hill, its white wing: two decks folded out over a tall glass hall with a black concrete box hanging in it
// (docs/districts/itaewon.md 1-9). Plan from the map's outline, heights and the hall off ten photographs.
import { ball, I } from '../../indoors';
import { Face, rgb, type Kit, type V2, type V3 } from '../../kit';
import { bench, bollard, camera, door, grille, notice, pipe, roofKit, unit } from './extras';
import { DARK, foot, L } from './parts';
import { chair, inside, storeyOf } from './rooms';

const run = (k: Kit, r: V2[], fn: (f: Face, i: number) => void) => r.forEach((p, i) => fn(new Face(k, p, r[(i + 1) % r.length]), i));

/** Two folded white decks over a glass hall with a black concrete box hanging in it. */
export function fold(k: Kit) {
  const SW: V2 = [6428.3, 2133], SE: V2 = [6481.7, 2130.3], NE: V2 = [6485.5, 2102];
  const M = L(rgb(124, 131, 140)), WH = L(rgb(204, 202, 194), 4.8, 2.4);
  const e = new Face(k, SE, NE);
  // the street side bends in; `a` east, `s` street side: how far back of the deck's edge
  const ring = (a: number, s: number): V2[] => {
    const c: V2[] = [];
    for (let i = 0; i <= 10; i++) { const t = i / 10; c.push([SW[0] + s * 0.4 * (1 - t) + (SE[0] - a - SW[0]) * t, SW[1] + (SE[1] - SW[1]) * t - 4.2 * Math.sin(Math.PI * t) ** 1.2 - s]); }
    return [...c, [NE[0] - a, NE[1] + a * 0.25], [6474.4, 2097 + s * 0.5], [6461, 2094.6 + s * 0.5], [6449, 2097 + s * 0.5], [6428.5 + s * 0.5, 2104 + s * 0.5], [6426 + s * 0.5, 2107.5], [6424.5 + s * 0.5, 2128.7]];
  };
  const out = ring(0, 0), g0 = ring(5.4, 1.6), g1 = ring(3, 1);
  foot(k, ring(0.3, 0.3), 3.2, L(rgb(140, 132, 120), 1.2, 0.15));
  for (const [y, t] of [[6.75, 1.35], [10.75, 1.4]]) {
    k.block('metal', out, y - t, y, M, false, L(rgb(150, 152, 150)));
    k.cap('conc', out, y - t, WH, true);
    k.detail(() => run(k, out, (f) => { for (let u = 1.2; u < f.len; u += 2.4) f.box('metal', u - 0.012, u + 0.012, y - t + 0.05, y - 0.05, 0, 0.008, L(rgb(112, 120, 130))); f.box('metal', 0, f.len, y - 0.06, y + 0.03, -0.12, 0.04, L(rgb(120, 126, 134)), true); }));
  }
  // ---- the upper floor: a strip of rooms for classes behind clear glass, white, with lines of light across its ceiling
  const sheetGlass = (f: Face, y0: number, y1: number, step: number, rows: number[]) => {
    f.pane(0, f.len, y0, y1, 0, 0.13, 1.5);
    const n = Math.max(1, Math.round(f.len / step));
    k.detail(() => f.frame({ u0: 0, u1: f.len, y0, y1 }, 0.02, 0.06, 0.12, L(rgb(84, 90, 95)), { u: Array.from({ length: n - 1 }, (_, i) => (f.len * (i + 1)) / n), y: rows }));
  };
  storeyOf(k, g1, 6.77, 9.33, Array.from({ length: 11 }, (_, i) => i), { floor: rgb(150, 142, 128), wall: rgb(190, 190, 184), ceil: rgb(198, 198, 192), lit: 1.25 });
  run(k, g1, (f, i) => {
    if (i < 11) { sheetGlass(f, 6.75, 9.35, 2, []); k.detail(() => { for (let u = 1; u < f.len; u += 7) f.box('metal', u - 0.1, u + 0.1, 6.75, 9.35, 0.05, 0.25, L(rgb(100, 106, 112)), true); }); }
    else f.glass(0, f.len, 6.75, 9.35, 0, { nu: Math.max(1, Math.round(f.len / 2)), nv: 1, col: rgb(104, 118, 124), line: 0.05, use: 0 });
  });
  k.detail(() => {
    const s = new Face(k, g1[10], g1[11]), q = inside(k, s, 6.77, 0), oak = rgb(160, 124, 86), ink = [rgb(150, 76, 58), rgb(70, 92, 110), rgb(190, 156, 84), rgb(96, 118, 92)];
    for (let u = 1.2; u < s.len - 0.5; u += 2.2) q.box(u - 0.04, u + 0.04, 2.5, 2.54, 0.6, 9, rgb(255, 246, 228), 2.6);
    for (const [u, v] of [[3.5, 2.2], [8.5, 2.6], [14, 2.2], [20, 2.5]]) {
      q.box(u - 0.9, u + 0.9, 0.66, 0.7, v - 0.45, v + 0.45, oak); for (const a of [-0.85, 0.8]) for (const b of [-0.4, 0.35]) q.box(u + a, u + a + 0.05, 0, 0.66, v + b, v + b + 0.05, rgb(70, 72, 76));
      for (let i = 0; i < 5; i++) q.box(u - 0.7 + i * 0.3, u - 0.5 + i * 0.3, 0.7, 0.72 + (i % 3) * 0.05, v - 0.2 + (i % 2) * 0.2, v + (i % 2) * 0.2, ink[i % 4]);
      for (const a of [-0.5, 0.5]) chair(q, u + a, v + 0.75, 0, ink[Math.round(u + a + 9) % 4]), q.who(u + a, v + 0.75, 0, true, 0.44, a + 3);
    }
    for (let u = 1; u < s.len - 2; u += 2.6) q.box(u, u + 1.9, 0.9, 1.9, 8.9, 8.95, rgb(206, 202, 192)), q.box(u + 0.15, u + 0.8, 1.05, 1.75, 8.86, 8.9, ink[Math.round(u) % 4]), q.box(u + 0.95, u + 1.75, 1.15, 1.7, 8.86, 8.9, ink[(Math.round(u) + 2) % 4]);
    q.who(6, 4.2, 2.2), q.who(11.5, 1.3, 3.0), q.who(17, 3.4, 4);
    const t = new Face(k, g1[4], g1[6]), p = inside(k, t, 6.77, 0); for (let u = 0.8; u < t.len; u += 2.4) p.box(u - 0.04, u + 0.04, 2.5, 2.54, 0.6, 7, rgb(255, 246, 228), 2.6); p.who(2.5, 1.4, 3), p.who(7, 2, 2.4);
  });
  // ---- the hall: one tall white room behind glass on the street and the terrace; the black box askew in it, the ramp and stair beneath
  const hw = { floor: rgb(132, 96, 70), wall: rgb(188, 188, 182), ceil: rgb(198, 198, 194), lit: 1.25 };
  storeyOf(k, g0, 0.06, 5.38, Array.from({ length: 11 }, (_, i) => i), hw);
  run(k, g0, (f, i) => {
    if (i < 10) { sheetGlass(f, 0.05, 5.4, 1.5, [2.7]); k.detail(() => f.box('metal', 0, f.len, 0, 0.12, -0.1, 0.06, L(DARK), true)); return; }
    if (i === 10) return;
    f.rect('conc', 0, f.len, 0, 5.4, 0, L(rgb(118, 118, 114), 1.2, 2.4));
    if (f.len < 6) return;
    for (let u = 2.2; u < f.len - 1.5; u += 4.2) i % 2 ? unit(k, f, u, 0.1) : grille(k, f, u - 0.6, u + 0.6, 3.6, 4.2, 0, rgb(92, 94, 96));
    pipe(k, f, f.len - 0.4, 0, 5.4, { col: rgb(110, 112, 114) }), camera(k, f, 0.6, 4.4), door(k, f, f.len * 0.5 - 0.95, f.len * 0.5 + 0.95, 0.03, 2.25, 0.02, { leaves: 2, col: rgb(82, 86, 90), bar: 'push' });
  });
  const h = new Face(k, g0[10], g0[11]);
  const box = (u: number, y: number, d: number) => h.at(u, y, -d), bl = { col: rgb(58, 59, 63), aux: [0, 4, 1] as V3 };
  k.quad('inn', box(6, 2.2, 4), box(18, 1.1, 5.5), box(18, 5.3, 5.5), box(6, 4.3, 4), bl);
  k.quad('inn', box(6, 2.2, 13), box(6, 2.2, 4), box(6, 4.3, 4), box(6, 4.3, 13), bl);
  k.quad('inn', box(6, 2.2, 13), box(18, 1.1, 13), box(18, 1.1, 5.5), box(6, 2.2, 4), bl);
  k.quad('inn', box(6, 2.2, 13), box(6, 2.2, 4), box(18, 1.1, 5.5), box(18, 1.1, 13), { col: rgb(40, 41, 44), aux: [0, 4, 1] as V3 });
  sheetGlass(h, 0.05, 2.45, 1.65, []), sheetGlass(h, 2.45, 5.4, 1.65, []);
  k.detail(() => {
    const q = inside(k, h, 0.06, 0), oak = rgb(132, 92, 64);
    // the seams of its concrete, tie holes; a stair under it, a glass rail along the drop, white round posts
    for (let i = 1; i < 8; i++) { const t = i / 8, a = h.at(6 + 12 * t, 2.2 - 1.1 * t, -(4 + 1.5 * t) + 0.02), b = h.at(6 + 12 * t, 4.3 + t, -(4 + 1.5 * t) + 0.02); k.bar('inn', a, b, 0.03, 0.02, I(rgb(36, 36, 40), 4)); for (const s of [0.2, 0.5, 0.8]) ball(k, 'inn', [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s, a[2] + (b[2] - a[2]) * s], 0.035, I(rgb(26, 26, 30), 4), 6); }
    for (const [u, v] of [[3.4, 2.4], [12, 2.6], [21.5, 2.6], [3.4, 9], [21.5, 9]]) { const p = q.at(u, 0, v); k.tube('inn', p[0], p[2], 0.3, p[1], p[1] + 5.3, I(rgb(176, 174, 168), v), 14); }
    for (let i = 0; i < 9; i++) q.box(8 + i * 0.34, 8.4 + i * 0.34, 0.1 + i * 0.12, 0.2 + i * 0.12, 6.4, 8.4, rgb(186, 184, 178));
    h.pane(4.2, 20, 0.06, 1.1, -3.1, 0.1, 1), h.wire('metal', [[4.2, 1.1, -3.1], [20, 1.1, -3.1]], 0.05, L(rgb(140, 142, 144)));
    // a long wooden bench by the glass, the ticket desk, a screen on the far wall, a hanging lamp, visitors
    q.box(14.5, 19.5, 0.36, 0.46, 0.7, 1.25, oak); for (const u of [14.8, 17, 19.1]) q.box(u, u + 0.1, 0, 0.36, 0.75, 1.2, rgb(50, 46, 44));
    q.box(1.0, 1.8, 0, 1.05, 1.4, 4.6, rgb(186, 184, 178)), q.box(0.95, 1.85, 1.05, 1.1, 1.35, 4.65, oak), q.who(0.6, 2.4, 1.57), q.who(0.6, 3.8, 1.57), q.box(1.2, 1.24, 1.15, 1.45, 2.2, 2.6, rgb(28, 30, 34));
    for (let i = 0; i < 9; i++) q.who(2.6 + ((i * 7.3) % 20), 1.4 + ((i * 2.9) % 1.5), i * 1.3);
    q.who(15.4, 0.98, Math.PI, true, 0.46), q.who(16.2, 0.98, 0, true, 0.46), q.who(10.5, 7.2, 2), q.who(20.6, 5.5, 4);
    for (let u = 1.5; u < h.len; u += 2.1) for (const v of [1.2, 3.1]) ball(k, 'inn', q.at(u, 5.27, v), 0.1, I(rgb(255, 244, 222), v, 3), 8, 0.35);
    const st = new Face(k, g0[3], g0[6]), p = inside(k, st, 0.06, 0); for (let i = 0; i < 4; i++) p.who(1.5 + i * 2.6, 1.3 + (i % 2), i * 1.9); for (let u = 1; u < st.len; u += 2.1) ball(k, 'inn', p.at(u, 5.27, 1.4), 0.1, I(rgb(255, 244, 222), 1.4, 3), 8, 0.35);
  });
  door(k, h, 9.95, 13.15, 0.07, 2.42, 0.04, { leaves: 2, col: rgb(84, 88, 92), w: 0.07, bar: 'long' });
  k.detail(() => {
    h.letters('itaewon_san', 4.9, 3.1, 0.36, { col: rgb(60, 62, 66), d: 0.06, t: 0.02, day: 0.02, night: 0.1 }), h.letters('itaewon_sanen', 4.9, 2.75, 0.17, { col: rgb(60, 62, 66), d: 0.06, t: 0.01, day: 0.02, night: 0.1 });
    notice(k, h, 8.9, 1.5, 0.45, 0.65, 0.04), notice(k, h, 14.1, 1.5, 0.45, 0.65, 0.04, rgb(70, 92, 110), rgb(200, 196, 184));
    // downlights in the white underside of the deck, the light they leave on the terrace
    for (let u = 1.6; u < e.len - 1; u += 3) for (const d of [-1.2, -3.6]) e.box('lamp', u - 0.07, u + 0.07, 5.37, 5.39, d - 0.07, d + 0.07, { col: rgb(255, 244, 222) }, true);
    e.wash(0, e.len, 5.45, 6.7, 0.02, rgb(22, 24, 28));
    // the warm light of the hall on the white undersides: strongest at the glass, gone at the edge
    const g = k.buf('wash'), glow = (f: Face, y: number, d0: number, d1: number, c: V3) => { for (let u = 0; u < f.len; u += 2) for (const [a, b, s, t] of [[0, 0.4, 1, 0.55], [0.4, 1, 0.55, 0.12]]) {
      const w = Math.min(f.len, u + 2), v = (x: number, z: number, q: number) => { const r = f.at(x, y, d0 + (d1 - d0) * z); g.vert([r[0] - k.cx, r[1], r[2] - k.cz], [0, -1, 0], [0, 0], [c[0] * q, c[1] * q, c[2] * q], [0, 0, 0]); };
      v(u, a, s), v(w, b, t), v(w, a, s), v(u, a, s), v(u, b, t), v(w, b, t), v(u, a, s), v(w, a, s), v(w, b, t), v(u, a, s), v(w, b, t), v(u, b, t);
    } };
    glow(h, 5.385, 0.05, 5.1, [0.42, 0.31, 0.15]), glow(new Face(k, g1[10], g1[11]), 9.335, 0.05, 2.8, [0.3, 0.27, 0.2]);
    for (let i = 0; i < 10; i++) glow(new Face(k, g0[i], g0[i + 1]), 5.385, 0.05, 1.5, [0.3, 0.23, 0.12]), glow(new Face(k, g1[i], g1[i + 1]), 9.335, 0.05, 0.95, [0.25, 0.22, 0.16]);
    // along the street side: white screens with drawings (our own), benches, a case or two, people going round
    const ink = [rgb(150, 76, 58), rgb(70, 92, 110), rgb(190, 156, 84), rgb(96, 118, 92), rgb(52, 54, 60)];
    for (let i = 1; i < 9; i++) {
      const t = new Face(k, g0[i], g0[i + 1]), p = inside(k, t, 0.06, 0), m = t.len / 2;
      p.box(m - 1.9, m + 1.9, 0, 3.4, 3.4, 3.6, rgb(190, 188, 180));
      for (let j = 0; j < 3; j++) { const u = m - 1.25 + j * 1.25, a = 0.34 + ((i * 3 + j) % 3) * 0.07; p.box(u - a, u + a, 1.15, 2.2 - (j % 2) * 0.2, 3.35, 3.4, rgb(60, 56, 52)), p.box(u - a + 0.05, u + a - 0.05, 1.2, 2.15 - (j % 2) * 0.2, 3.34, 3.36, ink[(i + j) % 5], 0.15), p.box(u - a * 0.5, u + a * 0.2, 1.4, 1.75, 3.33, 3.345, ink[(i * 2 + j + 1) % 5], 0.2), p.box(u - 0.06, u + 0.06, 3.5, 3.6, 3.1, 3.2, rgb(255, 240, 212), 3); }
      if (i % 3 === 0) p.box(m - 0.8, m + 0.8, 0.38, 0.45, 1.5, 1.95, rgb(132, 92, 64)), p.box(m - 0.7, m - 0.62, 0, 0.38, 1.55, 1.9, rgb(50, 46, 44)), p.box(m + 0.62, m + 0.7, 0, 0.38, 1.55, 1.9, rgb(50, 46, 44)), p.who(m - 0.3, 1.72, Math.PI, true, 0.45, i);
      else p.who(m - 1 + (i % 3) * 0.8, 2.3, Math.PI + (i % 2) * 0.5, false, 0, i);
      for (let u = 0.8; u < t.len; u += 2.1) ball(k, 'inn', p.at(u, 5.27, 2.4), 0.1, I(rgb(255, 244, 222), 2.4, 3), 8, 0.35);
    }
  });
  for (const u of [6.5, 16.5]) { const q = e.xz(u, -2.4); k.tube('conc', q[0], q[1], 0.42, 0, 5.4, L(rgb(140, 138, 132), 1.2, 2.4), 18); }
  k.quad('stone', e.at(0.4, 0.045, -0.2), e.at(e.len - 0.6, 0.045, -0.2), e.at(e.len - 0.6, 0.045, -5.3), e.at(0.4, 0.045, -5.3), L(rgb(104, 76, 60), 3, 0.15));
  // wood stand, steps up to the upper deck between glass, a screen of thin posts
  const W = L(rgb(112, 68, 50), 0.16, 3);
  e.box('stone', 19.4, 28, 0, 2.1, -4.6, -0.5, W, true);
  e.box('stone', 8.2, 11, 0, 0.75, -1.6, -0.2, W, true);
  for (let i = 0; i < 20; i++) e.box('metal', 20.4 + i * 0.36, 20.44 + i * 0.36, 2.09 + i * 0.165, 2.105 + i * 0.165, -2.6, -0.9, L(rgb(90, 92, 96)), true), e.box('conc', 20.4 + i * 0.36, 20.8 + i * 0.36, 1.9 + i * 0.165, 2.1 + i * 0.165, -2.6, -0.9, WH, true);
  for (const d of [-2.65, -0.85]) {
    k.quad('pane', e.at(20.2, 2.1, d), e.at(27.7, 5.4, d), e.at(27.7, 6.4, d), e.at(20.2, 3.1, d), { col: [1, 1, 1], aux: [0.12, 1, 0] });
    e.wire('metal', [[20.2, 1.85, d], [27.7, 5.15, d]], 0.2, WH), e.wire('metal', [[20.2, 3.1, d], [27.7, 6.4, d]], 0.04, L(rgb(150, 152, 154)));
  }
  k.detail(() => {
    for (let u = 23; u < 28.6; u += 0.62) e.box('metal', u - 0.035, u + 0.035, 2.1, 8.1, -0.45, -0.38, L(rgb(168, 172, 176)), true);
    e.wire('metal', [[22.8, 8.1, -0.4], [28.4, 8.1, -0.4]], 0.09, L(rgb(168, 172, 176)));
    e.wire('metal', [[-0.2, 1.05, 0.1], [7.8, 1.05, 0.1]], 0.22, L(rgb(140, 142, 146)));
    for (const u of [0.4, 2.8, 5.2, 7.6]) e.box('metal', u - 0.05, u + 0.05, 0, 1, 0.05, 0.15, L(rgb(96, 98, 102)), true);
  });
  // benches of the same wood, steel posts with lamps, a bin for ash; on the roof skylights in a row, plant, a rope line
  for (const u of [13.2, 16.2]) bench(k, e, u, u + 1.8, -1.2, 0.05, rgb(112, 68, 50), 0.44);
  for (const u of [1.2, 4.6, 12.2]) { const p = e.xz(u, -0.25); bollard(k, p[0], 0.04, p[1], { h: 0.7, r: 0.05, col: rgb(104, 106, 110), lit: true }); }
  k.cap('stone', ring(0.9, 0.9), 10.765, L(rgb(122, 122, 118), 1, 1));
  for (let i = 0; i < 9; i++) { const q = e.xz(6, -9 - i * 3.4), y = Math.atan2(e.n[0], e.n[1]); k.box('metal', q[0], 10.76, q[1], 3.5, 0.4, 1.1, y, L(rgb(104, 108, 112)), true); k.cap('glass', [[-3.3, -0.95], [3.3, -0.95], [3.3, 0.95], [-3.3, 0.95]].map(([a, b]) => e.xz(6 + a, -9 - i * 3.4 + b)), 11.17, { col: rgb(104, 118, 124), aux: [0.05, 1.2, 0] }); }
  roofKit(k, e, 14, 24, -40, -22, 10.75, 77, 6);
}
