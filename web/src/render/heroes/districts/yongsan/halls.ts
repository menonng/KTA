// Two public halls in the park: the war memorial's symmetrical stone front with its colonnades (이태원로 29), and the
// national museum's long wall with the open court under its roof (서빙고로 137).
import { Face, type Kit, type V2 } from '../../kit';
import { inset, L, railing, rgb, STEEL } from './parts';
import { between } from './towers';

const HALL: V2[] = [[4495.25, 2294.75], [4485.15, 2283.25], [4483.85, 2258.9], [4474.8, 2256.35], [4473.85, 2235.35], [4484.55, 2234.9], [4481.1, 2207.8], [4535.6, 2206.6], [4534.8, 2171], [4568.4, 2169.25], [4569.7, 2203.35], [4625.75, 2200.25], [4629.05, 2211], [4634.75, 2225.95], [4636.65, 2240.35], [4634.9, 2255.05], [4629.6, 2270.4], [4629.85, 2276.25], [4620.65, 2288.6]];
const SW: V2 = [4495.25, 2294.75], SE: V2 = [4620.65, 2288.6];

export function memorial(k: Kit) {
  const stone = L(182, 175, 167, 1.5, 0.75), pale = L(191, 185, 177, 2, 1), rough = L(168, 160, 150, 1.1, 0.55), copper = L(136, 168, 158, 0.6, 0), teal = rgb(70, 112, 118), black = rgb(30, 36, 42);
  const f = new Face(k, SW, SE), top = 19.5;
  // --- body
  for (const g of k.faces(HALL)) {
    const front = g.len > 100;
    g.rect('stone', 0, g.len, 0, top, 0, stone);
    if (!front && g.len > 14) {
      const n = Math.floor(g.len / 6.4);
      for (let i = 0; i < n; i++) g.glass((g.len * (i + 0.5)) / n - 2, (g.len * (i + 0.5)) / n + 2, 14.2, 16.8, 0.03, { nu: 3, nv: 1, col: teal, line: 0.06, use: 0 });
    }
    g.box('stone', 0, g.len, top - 0.9, top + 0.3, -0.5, 0.25, pale, true);
  }
  k.cap('conc', HALL, top - 0.5, L(158, 154, 146, 6, 6));
  // --- the front: tall black slots below, a broken row of green windows above, the steps up to the middle
  for (const s of [-1, 1]) {
    const U = (u: number) => (s < 0 ? u : f.len - u);
    for (let i = 0; i < 10; i++) {
      const u = U(3 + i * 3.25);
      f.rect('glass', u - 0.55, u + 0.55, 0.7, 6.9, 0.03, { col: black, aux: [0, 0, 0] });
      f.box('stone', u - 0.9, u - 0.55, 0.3, 7.2, 0, 0.3, pale);
      f.box('stone', u + 0.55, u + 0.9, 0.3, 7.2, 0, 0.3, pale);
      if (i < 8) f.glass(u + s * -2.5 - 1.25 + (s < 0 ? 5 : 0), u + s * -2.5 + 1.25 + (s < 0 ? 5 : 0), 14, 17, 0.03, { nu: 2, nv: 1, col: teal, line: 0.06, use: 0 });
    }
  }
  const mass = (u0: number, u1: number, d0: number, d1: number, y: number) => {
    const r: V2[] = [f.xz(u0, d1), f.xz(u1, d1), f.xz(u1, d0), f.xz(u0, d0)];
    k.block('stone', r, 0, y, stone, false, L(158, 154, 146, 4, 4));
    for (const g of k.faces(r)) g.box('stone', 0, g.len, y - 0.8, y + 0.3, -0.5, 0.2, pale, true);
  };
  mass(35.5, 47, -14, 1.2, 22);
  mass(78.6, 90, -14, 1.2, 22);
  mass(42.5, 50, -16, 2.2, 26.6);
  mass(75.6, 83, -16, 2.2, 26.6);
  k.block('stone', [f.xz(50, 2), f.xz(75.6, 2), f.xz(75.6, -14), f.xz(50, -14)], 14, 23.4, stone);
  // the porch: two rough piers, a copper-green awning with a round belly, dark glass deep behind
  for (const [a, b] of [[47, 51.8], [73.8, 78.6]]) {
    const r: V2[] = [f.xz(a, 9.6), f.xz(b, 9.6), f.xz(b, 0), f.xz(a, 0)];
    k.block('stone', r, 0, 19, rough, false, pale);
  }
  f.box('stone', 51.8, 73.8, 17.8, 19, 1, 9.4, pale, true);
  f.glass(51.8, 73.8, 0.2, 14, 1.6, { nu: 14, nv: 9, col: rgb(48, 58, 66), line: 0.05, use: 3 });
  f.rect('metal', 51.8, 73.8, 14, 17.8, 1.62, L(52, 60, 62));
  const n = 14, U = (i: number) => 52 + (21.6 * i) / n, Y = (i: number) => 14.6 - 3.9 * Math.sin((Math.PI * i) / n) ** 0.8;
  f.box('metal', 51.9, 73.7, 14.6, 16.9, 7.6, 9.9, copper, true);
  f.box('metal', 51.8, 73.8, 16.9, 17.3, 6.8, 10.2, L(120, 152, 142));
  for (let i = 0; i < n; i++) {
    const a = U(i), b = U(i + 1), p = Y(i), q = Y(i + 1);
    k.quad('metal', f.at(a, p, 8.9), f.at(b, q, 8.9), f.at(b, 14.6, 9.7), f.at(a, 14.6, 9.7), copper);
    k.quad('metal', f.at(a, p, 3), f.at(b, q, 3), f.at(b, q, 8.9), f.at(a, p, 8.9), L(116, 150, 140, 1.5, 1.5));
  }
  f.box('stone', 51.8, 73.8, 0, 0.2, 1.6, 9.6, L(170, 164, 154, 1, 1));
  // --- the low dome behind the middle, on a ring of small square windows
  const c = f.xz(62.8, -26);
  k.tube('stone', c[0], c[1], 15.5, top - 1, 28.6, pale, 40);
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI) / 12, p: V2 = [c[0] + Math.cos(a) * 15.42, c[1] + Math.sin(a) * 15.42], q: V2 = [-Math.sin(a), Math.cos(a)];
    new Face(k, [p[0] + q[0] * 0.55, p[1] + q[1] * 0.55], [p[0] - q[0] * 0.55, p[1] - q[1] * 0.55]).rect('glass', 0, 1.1, 24.6, 25.8, 0.12, { col: black, aux: [0, 0, 0] });
  }
  const ring = (r: number, y: number, i: number): [number, number, number] => [c[0] + Math.cos((i * Math.PI) / 20) * r, y, c[1] + Math.sin((i * Math.PI) / 20) * r];
  for (const [r0, y0, r1, y1, l] of [[15.9, 28.6, 13.4, 29.9, L(112, 116, 112, 2, 1)], [13.4, 29.9, 8.4, 31.3, L(120, 124, 120, 2, 1)], [8.4, 31.3, 0.01, 32, L(128, 132, 128, 2, 1)]] as const)
    for (let i = 0; i < 40; i++) k.quad('metal', ring(r0, y0, i + 1), ring(r0, y0, i), ring(r1, y1, i), ring(r1, y1, i + 1), l);
  k.tube('metal', c[0], c[1], 0.1, 32, 41, STEEL, 8);
  // --- the colonnades down both sides of the court: a rough base, square piers, a deep head
  for (const [a, b, c2, d] of [[[4494.6, 2286.8], [4485.5, 2287.15], [4491.3, 2398], [4500.55, 2397.45]], [[4629.6, 2279.8], [4620.3, 2280.3], [4625.4, 2391.25], [4635.45, 2390.85]]] as V2[][]) {
    const r = [a, b, c2, d], w = 1.5;
    k.block('stone', r, 0, 3.6, rough, false, L(176, 170, 158, 1.2, 1.2));
    k.block('stone', r, 13.4, 18, stone, true, L(158, 154, 146, 4, 4));
    for (const g of k.faces(r)) {
      g.box('stone', 0, g.len, 17.3, 18.3, -0.4, 0.35, pale, true);
      g.box('stone', 0, g.len, 13.4, 14, -0.4, 0.22, pale, true);
      if (g.len < 20) {
        // the ends: corner blocks with a pair of steel-clad round columns between
        for (const u of [0, g.len - 1.9]) g.box('stone', u, u + 1.9, 3.6, 13.4, -1.9, 0, stone);
        for (const u of [3.1, g.len - 3.1]) { const p = g.xz(u, -0.9); k.tube('metal', p[0], p[1], 0.55, 3.6, 13.4, L(172, 175, 176, 0, 1.6), 16); }
        continue;
      }
      const m = Math.round(g.len / 5);
      for (let i = 0; i <= m; i++) {
        const u = Math.min(g.len - w, Math.max(0, (g.len * i) / m - w / 2));
        g.box('stone', u, u + w, 3.6, 13.4, -1.3, 0, stone, true);
        if (i < m) k.detail(() => g.box('stone', u + w + 1, u + w + 2.4, 4.2, 9.4, -1.1, -0.8, L(40, 41, 43), true));
      }
      railing(k, [g.xz(0, -0.3), g.xz(g.len, -0.3)], 3.6, 1);
    }
    for (let i = 1; i < 22; i++) {
      const t = i / 22, p: V2 = [b[0] + (c2[0] - b[0]) * t, b[1] + (c2[1] - b[1]) * t], q: V2 = [a[0] + (d[0] - a[0]) * t, a[1] + (d[1] - a[1]) * t];
      k.detail(() => k.bar('conc', [p[0], 13.1, p[1]], [q[0], 13.1, q[1]], 0.5, 0.7, L(150, 142, 130)));
    }
  }
}

const LONG: V2[] = [[4637.9, 3680.05], [4646.4, 3680.05], [4647.25, 3663.55], [4638.7, 3661.85], [4640.3, 3639.6], [4646, 3635.2], [4734.15, 3633.15], [4733.5, 3648.75], [4853.75, 3652.75], [4854.55, 3640.55], [4924.85, 3642], [4925.8, 3632.15], [4936.9, 3628.15], [4973.7, 3627.4], [4972.5, 3648.05], [4997.05, 3650.2], [4996.25, 3663.2], [5016.95, 3667.85], [5016.8, 3673.2], [5034.6, 3679.6], [5033.55, 3693.3], [5017.35, 3696.7], [5017.25, 3709.2], [5042.5, 3714.35], [5041.8, 3729.25], [4752.95, 3717.4], [4753.1, 3708.65], [4656.05, 3711.25], [4657.05, 3693.1], [4637.2, 3689.3]];
export function museum(k: Kit) {
  const wall = L(190, 186, 178, 1.8, 0.9), pale = L(197, 194, 186, 1.8, 0.9), top = 43, y0 = 8.6, y1 = 34.4, x0 = 4758, x1 = 4818, glass = rgb(86, 110, 110);
  const roof = L(150, 150, 146, 3, 3);
  for (const r of [between(LONG, 4600, x0), between(LONG, x1, 5100)]) {
    for (const f of k.faces(r)) {
      if (f.len < 0.2) continue;
      f.rect('stone', 0, f.len, 0, top, 0, wall);
      f.box('stone', 0, f.len, top - 0.4, top + 0.15, -0.6, 0.08, pale);
    }
    k.cap('conc', r, top - 0.6, roof);
  }
  // --- the court: a floor above the park, the roof over it, the drum of the entrance hall
  const gap = between(LONG, x0, x1);
  k.cap('stone', gap, y0, L(168, 164, 156, 1.2, 1.2));
  k.cap('conc', gap, top - 0.6, roof);
  k.cap('metal', inset(gap, 0.1), y1, L(150, 152, 150, 0.9, 0.9), true);
  for (const f of k.faces(gap)) if (Math.abs(f.b[1] - f.a[1]) < 6 && f.len > 30) {
    f.rect('stone', 0, f.len, y1, top, 0, wall);
    const b = new Face(k, f.xz(f.len, -1.4), f.xz(0, -1.4));
    b.rect('stone', 0, b.len, y1 - 0.02, y1 + 0.4, 0, wall);
    f.box('stone', 0, f.len, top - 0.4, top + 0.15, -0.6, 0.08, pale);
    // the terraces before it: level strips of pale stone, lit between by night
    for (let i = 0; i < 7; i++) {
      f.box('stone', 0, f.len, i * 1.23, i * 1.23 + 0.95, -1.2 - i * 0.5, -i * 0.5, pale, true);
      f.rect('sign', 0, f.len, i * 1.23 + 0.95, i * 1.23 + 1.23, -0.15 - i * 0.5, { col: rgb(196, 186, 160), aux: [0.9, 0, 0] });
    }
    railing(k, [f.xz(0, -4), f.xz(f.len, -4)], y0);
  }
  for (const f of k.faces(gap)) if (Math.abs(f.b[1] - f.a[1]) > 30) new Face(k, f.b, f.a).wash(0, f.len, y0, y1 - 1, 0.3, rgb(120, 104, 74));
  // square lamps in the grid of the ceiling
  k.detail(() => { for (let i = 0; i < 11; i++) for (let j = 0; j < 9; j++) k.quad('lamp', [4762 + i * 5.2, y1 - 0.05, 3657 + j * 6.6], [4762.9 + i * 5.2, y1 - 0.05, 3657 + j * 6.6], [4762.9 + i * 5.2, y1 - 0.05, 3657.9 + j * 6.6], [4762 + i * 5.2, y1 - 0.05, 3657.9 + j * 6.6], { col: rgb(214, 204, 178), aux: [0, 0, 0] }); });
  const c: V2 = [4797, 3680], N = 36, P = (i: number, r: number, y: number): [number, number, number] => [c[0] + Math.cos((i * 2 * Math.PI) / N) * r, y, c[1] + Math.sin((i * 2 * Math.PI) / N) * r];
  k.tube('stone', c[0], c[1], 18.6, y0, y0 + 5, pale, N);
  for (let i = 0; i < N; i++) {
    k.quad('glass', P(i + 1, 16.6, y0 + 5), P(i, 16.6, y0 + 5), P(i, 18.4, y1 - 1), P(i + 1, 18.4, y1 - 1), { col: glass, aux: [0.05, 0.03, 3] }, [[0, 0], [2, 0], [2, 7], [0, 7]]);
    k.quad('metal', P(i + 1, 19.2, y1 - 1), P(i, 19.2, y1 - 1), P(i, 19.2, y1), P(i + 1, 19.2, y1), STEEL);
    k.quad('metal', P(i + 1, 18.4, y1 - 1), P(i, 18.4, y1 - 1), P(i, 19.2, y1 - 1), P(i + 1, 19.2, y1 - 1), STEEL);
  }
  const g = new Face(k, [c[0] - 5, c[1] + 18.4], [c[0] + 5, c[1] + 18.4]);
  g.glass(0, 10, y0 + 0.1, y0 + 3, 0.35, { nu: 6, nv: 1, col: rgb(60, 72, 74), line: 0.05, use: 3 });
  k.detail(() => g.letters('yongsan_exh', 5, y0 + 3.4, 0.8, { col: rgb(60, 62, 62), d: 0.4, t: 0.06 }));
  // the same drum stands out of the roof
  k.tube('metal', c[0], c[1], 20, top - 0.6, top + 2.6, L(104, 116, 118, 1.6, 0.8), N);
  k.tube('metal', c[0], c[1], 21.4, top + 2.6, top + 3.4, L(120, 128, 128), N);
  // --- the long front to the pond: one square opening, one green glass bay, a row of slots under the edge
  const f = new Face(k, [4752.95, 3717.4], [5041.8, 3729.25]);
  const hole = (u0: number, u1: number, a: number, b: number) => {
    f.rect('metal', u0, u1, a, b, 0.03, L(70, 78, 80, 0, 0));
    f.glass(u0 + 0.6, u1 - 0.3, a + 0.4, b - 1.6, 0.05, { nu: Math.round((u1 - u0) / 1.6), nv: Math.max(1, Math.round((b - a) / 2.4)), col: rgb(56, 78, 82), line: 0.04, use: 0 });
  };
  hole(98, 116, 11, 26);
  f.box('metal', 166, 172, 6, 36, 0, 1.6, STEEL, true);
  f.glass(166.2, 171.8, 6.3, 35.6, 1.63, { nu: 3, nv: 12, col: rgb(78, 122, 116), line: 0.05, use: 3 });
  for (let i = 0; i < 22; i++) f.rect('metal', 206 + i * 2.6, 207.3 + i * 2.6, 35.5, 39, 0.03, L(74, 78, 78));
  for (let i = 0; i < 9; i++) hole(196 + i * 9.4, 201 + i * 9.4, 1, 5.4);
  const w = new Face(k, [4656.05, 3711.25], [4753.1, 3708.65]);
  w.glass(58, 92, 0.6, 9, 0.05, { nu: 20, nv: 4, col: glass, line: 0.04, use: 3 });
  w.rect('metal', 20, 40, 24, 30, 0.03, L(74, 78, 78, 1.6, 0));
}
