// The cosmetics company's white cube (한강대로 100): four finned blocks one on another, a garden cut into three of its
// sides that opens on the court in its middle. Measured in ArchDaily's pictures against its 93.5 m side and 110 m height.
import { Face, type Kit, type V2 } from '../../kit';
import { hedge, inset, L, railing, rgb, STEEL } from './parts';

// corners as the map has them: east, north, west, south, so that each Face looks out
const E: V2 = [3872.45, 3141.85], N: V2 = [3796, 3085.5], W: V2 = [3740.3, 3160.45], S: V2 = [3816.8, 3216.5];
const SEAM = [7, 23, 51.6, 79, 110], FLOORS = [3, 6, 6, 5], SCREEN = 103.2, O = [28.6, 64.9];
const FIN = L(204, 206, 206), SLAB = L(198, 200, 200), PALE = L(202, 203, 201, 1.4, 4.5), GLASS = rgb(112, 132, 136);

export function cube(k: Kit) {
  // which wall is cut open, from where to where: NE at the top, SE low, NW between, none to the south-west
  const sides: [V2, V2, number, number][] = [[E, N, SEAM[3] + 0.6, 102.4], [S, E, SEAM[1] + 0.3, SEAM[2] - 0.2], [W, S, 0, 0], [N, W, 53.2, SEAM[3] - 0.2]];
  const faces = sides.map(([a, b]) => new Face(k, a, b));
  /** One finned wall: glass with pale lines, floor plates before it, fins near by. */
  const skin = (f: Face, u0: number, u1: number, y0: number, y1: number, rows: number, seed: number) => {
    if (u1 - u0 < 0.1 || y1 - y0 < 0.1) return;
    const n = Math.max(1, Math.round((u1 - u0) / 0.72));
    f.glass(u0, u1, y0, y1, 0, { nu: n, nv: rows, col: GLASS, line: 0.075, dark: false, use: 0 });
    for (let i = 0; i <= rows; i++) {
      const y = y0 + ((y1 - y0) * i) / rows;
      f.rect('metal', u0, u1, Math.max(y0, y - 0.22), Math.min(y1, y + 0.22), 0.5, SLAB);
    }
    k.detail(() => {
      for (let i = 0; i < n; i++) {
        const u = u0 + ((u1 - u0) * (i + 0.5)) / n, w = 0.07 + ((i * 37 + seed * 11) % 5) * 0.025, P = (e: number, y: number, d: number) => f.at(u + e, y, d);
        k.quad('metal', P(-w, y0, 0.42), P(w, y0, 0.42), P(w, y1, 0.42), P(-w, y1, 0.42), FIN);
        k.quad('metal', P(-w, y0, 0.02), P(-w, y0, 0.42), P(-w, y1, 0.42), P(-w, y1, 0.02), FIN);
        k.quad('metal', P(w, y0, 0.42), P(w, y0, 0.02), P(w, y1, 0.02), P(w, y1, 0.42), FIN);
      }
    });
  };
  const len = 93.5;
  faces.forEach((f, i) => {
    const [, , h0, h1] = sides[i];
    for (let v = 0; v < 4; v++) {
      const y0 = SEAM[v] + 0.35, y1 = SEAM[v + 1] - (v < 3 ? 0.15 : 0), top = v === 3 ? SCREEN : y1, rows = FLOORS[v];
      if (h1 > y0 && h0 < y1) {
        const step = (top - y0) / rows;
        skin(f, 0, O[0], y0, top, rows, i + v);
        skin(f, O[1], len, y0, top, rows, i + v + 7);
        if (h0 - y0 > 0.4) skin(f, O[0], O[1], y0, h0, 1, i);
        if (top - h1 > 0.4) skin(f, O[0], O[1], h1, top, 1, i);
        void step;
      } else skin(f, 0, len, y0, top, rows, i + v * 3);
      if (v === 3) skin(f, 0, len, SCREEN, 110, 1, i + 5);
      // the shadow line between two blocks, a pale lip over it
      f.rect('metal', 0, len, SEAM[v] - 0.15, SEAM[v] + 0.35, -0.3, L(70, 74, 76));
      f.box('metal', -0.35, len + 0.35, SEAM[v] + 0.33, SEAM[v] + 0.6, 0, 0.62, SLAB);
    }
    f.box('metal', -0.3, len + 0.3, 109.6, 110.2, -0.6, 0.55, SLAB, true);
  });
  // --- the court in the middle and the three gardens that lead to it
  const court = [faces[0].xz(O[0], -28.6), faces[0].xz(O[1], -28.6), faces[0].xz(O[1], -64.9), faces[0].xz(O[0], -64.9)] as V2[];
  const wood = L(96, 84, 66), lawn = L(84, 90, 58), pale = L(186, 184, 176, 0.9, 0.9);
  faces.forEach((f, i) => {
    const [, , h0, h1] = sides[i], a = f.xz(O[0], -28.6), b = f.xz(O[1], -28.6), g = new Face(k, b, a), w = g.len;
    // the court's wall over and under the garden, seen from inside
    const wall = (y0: number, y1: number) => skin(g, 0, w, y0, y1, Math.max(1, Math.round((y1 - y0) / 4.6)), i + 20);
    if (h1 > 0) {
      wall(SEAM[1], h0);
      wall(h1, 110);
      for (const [p, q] of [[f.xz(O[0], 0), f.xz(O[0], -28.6)], [f.xz(O[1], -28.6), f.xz(O[1], 0)]] as [V2, V2][]) {
        const s = new Face(k, p, q);
        skin(s, 0, s.len, h0, h1, Math.round((h1 - h0) / 4.6), i + 30);
      }
      const r: V2[] = [f.xz(O[0], 0), f.xz(O[1], 0), f.xz(O[1], -28.6), f.xz(O[0], -28.6)];
      k.cap('metal', r, h1, PALE, true);
      k.cap('stone', r, h0, pale);
      f.rect('metal', O[0], O[1], h0 - 0.5, h0 + 0.15, 0.36, SLAB);
      railing(k, [f.xz(O[0], -0.4), f.xz(O[1], -0.4)], h0 + 0.1);
      const bed = inset(r, 4.5);
      k.cap('conc', bed, h0 + 0.2, lawn);
      k.ring('metal', bed, h0, h0 + 0.2, wood);
      hedge(k, f.xz(O[0] + 6, -9), f.xz(O[1] - 6, -12), h0, 2.6, 300 + i * 30, 4.6);
      hedge(k, f.xz(O[0] + 8, -17), f.xz(O[1] - 12, -20), h0, 2.1, 310 + i * 30, 5.5);
    } else wall(SEAM[1], 110);
  });
  k.cap('stone', court, SEAM[1], pale);
  k.cap('glass', inset(court, 5), SEAM[1] + 0.06, { col: rgb(56, 74, 82), aux: [0, 0, -1] });
  hedge(k, court[0], court[2], SEAM[1], 2.2, 401, 9);
  // --- the roof behind its screen
  const ring = [E, N, W, S];
  k.cap('conc', ring, 104.4, L(150, 151, 148), false, [court]);
  for (const f of faces) {
    const b = new Face(k, f.xz(len, -0.4), f.xz(0, -0.4));
    b.rect('metal', 0, b.len, 104.4, 109.7, 0, PALE);
  }
  for (const [u, d] of [[14, -14], [47, -14], [79, -14], [79, -46], [14, -46], [47, -79]]) {
    const p = faces[0].xz(u, d);
    k.box('metal', p[0], 104.4, p[1], 6.5, 3.6, 4.2, 0.63, L(172, 174, 172, 1.2, 1));
  }
  // --- the open ground floor: round columns under the edge, tall glass, the lit hall
  k.cap('conc', ring, SEAM[0] - 0.15, L(186, 186, 182, 1.4, 1.4), true);
  const hall = inset(ring, 4.6);
  k.faces(hall).forEach((g, i) => {
    g.glass(0, g.len, 0.25, SEAM[0] - 0.15, 0, { nu: Math.round(g.len / 2.4), nv: 2, col: rgb(92, 100, 100), line: 0.045, use: 3 });
    g.rect('stone', 0, g.len, 0, 0.25, 0.05, L(150, 148, 142));
    // the ways in: a pair of revolving doors under a thin head
    k.detail(() => {
      for (const u of [g.len / 2 - 4, g.len / 2 + 4]) {
        const p = g.xz(u, 0.3);
        k.tube('metal', p[0], p[1], 1.55, 2.75, 3.1, STEEL, 18);
        for (let j = 0; j < 4; j++) { const a = (j * Math.PI) / 2 + 0.4 + i; k.bar('metal', [p[0], 1.4, p[1]], [p[0] + Math.cos(a) * 1.45, 1.4, p[1] + Math.sin(a) * 1.45], 0.05, 2.5, L(60, 64, 66)); }
      }
      if (i === 0 || i === 3) g.letters('yongsan_haeon', g.len / 2 + 14, 4.4, 0.7, { col: rgb(214, 214, 210), side: rgb(120, 120, 118), t: 0.08, day: 0.12, night: 1 });
    });
  });
  for (const f of k.faces(inset(ring, 1.5))) for (let j = 0; j < 10; j++) {
    const p = f.xz((f.len * j) / 10);
    k.tube('conc', p[0], p[1], 0.52, 0, SEAM[0] - 0.15, L(184, 183, 177, 0, 2.4), 14);
  }
}
