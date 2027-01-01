// Two public halls in the park: the war memorial's symmetrical stone front with its colonnades (이태원로 29), and the
// national museum's long wall with the open court under its roof (서빙고로 137).
import { Face, type Kit, type V2 } from '../../kit';
import { inset, L, railing, rgb, STEEL } from './parts';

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
