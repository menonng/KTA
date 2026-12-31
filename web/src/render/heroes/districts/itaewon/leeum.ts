// The museum on the hill: the terracotta drum, the rusted steel boxes and the folded black box
// (docs/districts/itaewon.md 1-7..9). Plans from the map's outlines, heights off the photographs.
import { room } from '../../indoors';
import { Face, rgb, type Kit, type V2, type V3 } from '../../kit';
import { DARK, foot, L, sheet, skin, slab } from './parts';

const run = (k: Kit, r: V2[], fn: (f: Face, i: number) => void, open = false) => r.forEach((p, i) => {
  if (open && i === r.length - 1) return;
  fn(new Face(k, p, r[(i + 1) % r.length]), i);
});

/** Drum and block of long terracotta tiles. */
export function drum(k: Kit) {
  const C: V2 = [6477, 2073], T = L(rgb(124, 78, 63)), T2 = L(rgb(108, 68, 56)), H = 15, N = 56, R = (y: number) => 11.5 + (1.9 * y) / H;
  const P = (j: number, y: number, r = R(y)): V3 => [C[0] + Math.cos((-j / N) * 6.2832) * r, y, C[1] + Math.sin((-j / N) * 6.2832) * r];
  foot(k, Array.from({ length: 28 }, (_, i) => [C[0] + Math.cos(i * 0.2244) * 11.7, C[1] + Math.sin(i * 0.2244) * 11.7] as V2), 3, L(rgb(168, 160, 146), 0.9, 0.9));
  // courses of tiles, each leaning a finger's breadth out over the one below
  const rows = 25, h = H / rows, arc = (13 * 6.2832) / N;
  for (let i = 0; i < rows; i++) {
    const y = i * h, row = (yy: number, r: number) => Array.from({ length: N }, (_, j) => P(j, yy, r));
    const uv = (v: number) => Array.from({ length: N }, (_, j) => [(j * arc) / 2.6, v] as V2);
    skin(k, 'brick', [row(y, R(y)), row(y + h, R(y + h) + 0.07)], i % 2 ? T : T2, { closed: true, uv: [uv(i * 0.22), uv(i * 0.22 + 0.2)] });
    k.detail(() => skin(k, 'brick', [row(y + h, R(y + h) + 0.07), row(y + h, R(y + h))], T2, { closed: true, flip: true }));
  }
  const top = Array.from({ length: N }, (_, j) => { const q = P(j, 0, R(H) + 0.18); return [q[0], q[2]] as V2; });
  k.block('metal', top, H, H + 0.22, L(rgb(70, 62, 58)), true, L(rgb(150, 146, 140)));
  // the block: six stepped cuts in the top of the wall, pines on the roof
  const ring: V2[] = [[6440, 2075], [6446.2, 2083.4], [6467, 2077.2], [6481.5, 2060.5], [6480.8, 2059.6]], B = 16.6;
  run(k, ring, (f, i) => {
    if (i === 2) return;
    const cuts = i === 1 ? [5.2, 8.6, 12, 15.4, 18.8] : i === 4 ? [6, 11, 16, 21, 26, 31, 36] : [];
    const w = f.len, edge: V2[] = [[0, 0], [w, 0], [w, B]];
    for (const u of [...cuts].reverse()) edge.push([u + 0.45, B], [u + 0.45, B - 1.5], [u + 0.75, B - 1.5], [u + 0.75, B - 2.6], [u + 1.1, B - 2.6], [u + 1.1, B - 3.4], [u - 1.1, B - 3.4], [u - 1.1, B - 2.6], [u - 0.75, B - 2.6], [u - 0.75, B - 1.5], [u - 0.45, B - 1.5], [u - 0.45, B]);
    edge.push([0, B]);
    sheet(k, f, 'brick', edge, [], T);
    for (const u of cuts) {
      f.rect('brick', u - 1.1, u + 1.1, B - 3.4, B, -1.5, T2);
      for (const [a, b, x] of [[B - 3.4, B - 2.6, 1.1], [B - 2.6, B - 1.5, 0.75], [B - 1.5, B, 0.45]]) for (const s of [-1, 1]) {
        const q: [V3, V3, V3, V3] = [f.at(u + s * x, a, 0), f.at(u + s * x, a, -1.5), f.at(u + s * x, b, -1.5), f.at(u + s * x, b, 0)];
        k.quad('brick', ...(s < 0 ? q : (q.reverse() as typeof q)), T2);
      }
      k.quad('brick', f.at(u - 1.1, B - 3.4, 0), f.at(u + 1.1, B - 3.4, 0), f.at(u + 1.1, B - 3.4, -1.5), f.at(u - 1.1, B - 3.4, -1.5), T);
      for (const [x, y] of [[0.75, B - 2.6], [0.45, B - 1.5]]) k.quad('brick', f.at(u - x - 0.35, y, -1.5), f.at(u + x + 0.35, y, -1.5), f.at(u + x + 0.35, y, 0), f.at(u - x - 0.35, y, 0), T2);
    }
    k.detail(() => {
      for (let y = 0.9; y < B - 3.5; y += 0.6) f.box('brick', 0, w, y, y + 0.2, 0, 0.07, y % 1.2 < 0.6 ? T : T2);
      f.wash(0, w, 1, 11, 0.09, rgb(60, 32, 18));
    });
  });
  k.cap('conc', ring, B - 0.06, L(rgb(120, 122, 104), 1.2, 1.2));
  k.detail(() => {
    const f = new Face(k, ring[1], ring[2]);
    for (let u = 3; u < 20; u += 2.9) { const q = f.xz(u, -2.2); k.shrub(q[0], B - 0.06, q[1], 1.05, Math.round(u * 31)); }
    // dusk light over the drum from its foot
    const b = k.buf('wash'), Y: [number, number][] = [[0.3, 1], [2.8, 0.55], [6.5, 0.22], [13, 0]];
    for (let j = 0; j < N; j++) for (let i = 0; i < 3; i++) {
      const [y0, a] = Y[i], [y1, c] = Y[i + 1], v = (q: number, y: number, s: number) => {
        const p = P(q, y, R(y) + 0.12);
        b.vert([p[0] - k.cx, p[1], p[2] - k.cz], [0, 1, 0], [0, 0], [0.12 * s, 0.055 * s, 0.022 * s], [0, 0, 0]);
      };
      v(j, y0, a), v(j + 1, y0, a), v(j + 1, y1, c), v(j, y0, a), v(j + 1, y1, c), v(j, y1, c);
    }
  });
}

/** Rusted steel boxes hung under a wide flat roof. */
export function rust(k: Kit) {
  const f = new Face(k, [6495.6, 2094.5], [6524.7, 2107.8]), ST = L(rgb(66, 56, 52)), RU = [rgb(80, 69, 64), rgb(74, 66, 62), rgb(92, 72, 62), rgb(68, 62, 59)], FA = L(rgb(98, 94, 90));
  const body: V2[] = [[0, -0.6], [31.2, -0.6], [30, -45], [5.5, -43], [7, -24.5], [-9.8, -19.6]], roof: V2[] = [[-1, 1.5], [35, 1.5], [33.6, -46.4], [3.2, -44.4], [5.2, -26], [-11.6, -21]];
  foot(k, body.map((p) => f.xz(...p)), 3.5, L(rgb(120, 116, 110), 0.9, 0.9));
  slab(k, f, 'metal', roof, 10.25, 1.55, FA, L(rgb(128, 128, 124)));
  // each side: glass below, a steel band, boxes above with glass between them
  const sides: { b: [number, number][]; g: [number, number][] }[] = [
    { b: [[0.3, 8.2], [10.4, 22.4]], g: [[9.3, 20.4]] },
    { b: [[3, 11], [13.4, 25], [28, 40]], g: [[4, 9], [14, 24]] },
    { b: [[2, 10], [13, 22]], g: [[3, 20]] },
    { b: [[2, 8], [10, 17]], g: [] },
    { b: [[2, 13]], g: [] },
    { b: [[1.5, 9], [11.5, 19.5]], g: [[4, 16]] },
  ];
  run(k, body.map((p) => f.xz(...p)), (s, i) => {
    const w = s.len, { b, g } = sides[i];
    s.wall('metal', 0, w, 0, 3.4, g.map(([u0, u1]) => ({ u0, u1, y0: 0.15, y1: 3.1 })), ST);
    for (const [a, c] of g) {
      s.room(a, c, 0.15, 3.1, -0.25, 4, 2.95, 2, rgb(206, 198, 182)), s.pane(a, c, 0.15, 3.1, -0.22, 0.24, 1.2);
      k.detail(() => s.frame({ u0: a, u1: c, y0: 0.15, y1: 3.1 }, -0.2, 0.07, 0.12, L(DARK), { u: Array.from({ length: Math.floor((c - a) / 1.6) }, (_, j) => a + 1.6 * (j + 1)) }));
    }
    s.box('metal', -0.35, w + 0.35, 3.4, 4.35, -0.5, 0.35, L(rgb(58, 50, 47)), true);
    s.glass(0, w, 4.35, 8.7, -0.55, { nu: Math.max(1, Math.round(w / 2.1)), nv: 1, col: rgb(116, 128, 132), line: 0.05, use: 3 });
    b.forEach(([a, c], q) => {
      const n = Math.max(1, Math.round((c - a) / 3));
      for (let j = 0; j < n; j++) s.box('metal', a + ((c - a) * j) / n + 0.02, a + ((c - a) * (j + 1)) / n - 0.02, 4.15, 8, -0.5, 1, L(RU[(j + q + i) % 4]), true);
      k.detail(() => {
        s.wash(a, c, 7.95, 4.6, 1.02, rgb(96, 56, 24));
        for (let u = a + 0.75; u < c; u += 1.5) s.box('metal', u - 0.012, u + 0.012, 4.2, 7.95, 1, 1.008, L(rgb(48, 40, 37)));
      });
    });
    if (i === 0) {
      s.box('metal', 25.2, 31.2, 4.35, 8.7, -0.6, 0.1, L(rgb(62, 56, 54)), true);
      k.detail(() => s.frame({ u0: 5.6, u1: 8.4, y0: 0.1, y1: 3.2 }, 0, 0.12, 0.25, L(DARK), { u: [7] }));
    }
  });
  k.detail(() => {
    // the open grid under the roof's edge and the seams of its face
    for (let u = 0; u < 34.5; u += 1.2) f.box('metal', u - 0.03, u + 0.03, 8.45, 8.7, -0.6, 1.3, L(rgb(50, 44, 42)), true);
    for (let u = 1; u < 35; u += 2) f.box('metal', u - 0.012, u + 0.012, 8.72, 10.24, 1.5, 1.51, L(rgb(70, 66, 63)));
    f.wire('metal', [[-1, 10.6, 1.2], [35, 10.6, 1.2]], 0.03, L(DARK));
    for (const u of [0.9, 2.4, 3.9, 23.2, 24.9, 26.6, 28.3, 30]) { const q = f.xz(u, 0.7); k.shrub(q[0], 0.35, q[1], 0.75, Math.round(u * 17)); }
    for (const [a, b] of [[0.2, 4.7], [22.3, 30.8]]) f.box('stone', a, b, 0, 0.55, 0.05, 1.3, L(rgb(116, 110, 100), 0.5, 0.28), true);
  });
}

/** Two folded white decks over a glass hall with a black concrete box hanging in it. */
export function fold(k: Kit) {
  const SW: V2 = [6428.3, 2133], SE: V2 = [6481.7, 2130.3], NE: V2 = [6485.5, 2102];
  const M = L(rgb(150, 158, 168)), WH = L(rgb(206, 205, 200));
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
  run(k, g1, (f, i) => {
    f.glass(0, f.len, 6.75, 9.35, 0, { nu: Math.max(1, Math.round(f.len / 2)), nv: 1, col: rgb(150, 166, 172), line: 0.05, use: 3 });
    if (i < 11) k.detail(() => { for (let u = 1; u < f.len; u += 7) f.box('metal', u - 0.1, u + 0.1, 6.75, 9.35, 0.05, 0.25, L(rgb(118, 124, 130)), true); });
  });
  run(k, g0, (f, i) => {
    if (i === 10) return;
    if (i > 10) f.rect('conc', 0, f.len, 0, 5.4, 0, L(rgb(134, 134, 130), 1.2, 2.4));
    else {
      f.glass(0, f.len, 0.05, 5.4, 0, { nu: Math.max(1, Math.round(f.len / 1.5)), nv: 2, col: rgb(140, 158, 160), line: 0.06, use: 3 });
      k.detail(() => f.box('metal', 0, f.len, 0, 0.12, -0.1, 0.06, L(DARK), true));
    }
  });
  // the hall seen from the terrace: white, the black box askew in it, the ramp and stair beneath
  const h = new Face(k, g0[10], g0[11]);
  room(k, h, 0, h.len, 0.05, 5.4, 0, 14, { floor: rgb(150, 136, 118), wall: rgb(214, 214, 208), ceil: rgb(224, 224, 220), lamps: 'spots', lit: 1.3 });
  const box = (u: number, y: number, d: number) => h.at(u, y, -d), bl = { col: rgb(50, 51, 56), aux: [0, 4, 1] as V3 };
  k.quad('inn', box(6, 2.2, 4), box(18, 1.1, 5.5), box(18, 5.3, 5.5), box(6, 4.3, 4), bl);
  k.quad('inn', box(6, 2.2, 13), box(6, 2.2, 4), box(6, 4.3, 4), box(6, 4.3, 13), bl);
  k.quad('inn', box(6, 2.2, 13), box(18, 1.1, 13), box(18, 1.1, 5.5), box(6, 2.2, 4), bl);
  h.pane(0, h.len, 0.05, 5.4, 0.02, 0.1, 1.2);
  k.detail(() => {
    h.frame({ u0: 0, u1: h.len, y0: 0.05, y1: 5.4 }, 0.02, 0.07, 0.12, L(rgb(96, 102, 106)), { u: Array.from({ length: Math.floor(h.len / 1.65) }, (_, i) => 1.65 * (i + 1)), y: [2.6] });
    for (const u of [9.9, 11.55, 13.2]) h.box('metal', u - 0.05, u + 0.05, 0.05, 2.6, 0.05, 0.16, L(rgb(80, 84, 88)), true);
  });
  for (const u of [6.5, 16.5]) { const q = e.xz(u, -2.4); k.tube('conc', q[0], q[1], 0.42, 0, 5.4, L(rgb(168, 166, 160), 1.2, 2.4), 18); }
  // wood stand, steps up to the upper deck between glass, a screen of thin posts
  const W = L(rgb(112, 68, 50), 0.16, 3);
  e.box('stone', 19.4, 28, 0, 2.1, -4.6, -0.5, W, true);
  e.box('stone', 8.2, 11, 0, 0.75, -1.6, -0.2, W, true);
  for (let i = 0; i < 20; i++) e.box('conc', 20.4 + i * 0.36, 20.8 + i * 0.36, 1.9 + i * 0.165, 2.1 + i * 0.165, -2.6, -0.9, WH, true);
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
}
