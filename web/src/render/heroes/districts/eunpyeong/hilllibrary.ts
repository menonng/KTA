// 은평: the library at the foot of 비단산, a green grating wedge high over the street that runs down into the hill.
import * as THREE from 'three';
import { Face, rgb, rng, shade, type Kit, type V2, type V3 } from '../../kit';
import { DARK, G, L, tree } from './parts';

/**
 * One slope from the street's edge down to the wood behind, cut open for a court with a tree and for a flight of
 * sitting steps; under it a band of glass on a white base with the garage; east of it the folded white roof of the
 * children's room. Plan from the map; heights from the published 13.25 m and four of the architect's photographs.
 * The hill (5 m over the street behind it) is the game's own land: the walls run down into it.
 */
export function hillLibrary(k: Kit) {
  const A: V2 = [-1554.85, -3791.55], B: V2 = [-1537.15, -3781.75], NW: V2 = [-1555.5, -3815.05], NE: V2 = [-1529.9, -3810.1];
  const mix = (a: V2, b: V2, t: number): V2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  /** s: along the street west to east, v: from the street into the hill. */
  const P = (s: number, v: number) => mix(mix(A, B, s), mix(NW, NE, s), v), Y = (v: number) => 15.4 - 8.6 * v;
  const at = (s: number, v: number, up = 0): V3 => { const p = P(s, v); return [p[0], Y(v) + up, p[1]]; };
  const green = rgb(150, 176, 148), white = rgb(196, 197, 195), con = rgb(158, 157, 151), C = L(con, 2.4, 1.2), W = L(white, 3, 0), R = rng(4171);
  const Q = 'metal', gr = (n = 1) => L(shade(green, (0.86 + R() * 0.13) * n), 2.35, 1.18);
  /** A wall between two points of the plan whose top runs from t0 to t1, laid in grating panels (or plain). */
  const slope = (a: V2, b: V2, y0: number, t0: number, t1: number, panels = true, l = C) => {
    const f = new Face(k, a, b), n = f.len, top = (u: number) => t0 + ((t1 - t0) * u) / n;
    const pw = panels ? 2.35 : n, ph = panels ? 1.18 : 99;
    for (let u = 0; u < n - 0.01; u += pw)
      for (let y = y0; y < Math.max(t0, t1); y += ph) {
        const u1 = Math.min(n, u + pw), y1 = y + ph;
        // (the cell cut off at the slope)
        let r: V2[] = [[u, y], [u1, y], [u1, y1], [u, y1]];
        const out: V2[] = [];
        r.forEach((p, i) => {
          const q = r[(i + 1) % 4], dp = top(p[0]) - p[1], dq = top(q[0]) - q[1];
          if (dp >= 0) out.push(p);
          if (dp >= 0 !== dq >= 0) { const m = dp / (dp - dq); out.push([p[0] + (q[0] - p[0]) * m, p[1] + (q[1] - p[1]) * m]); }
        });
        r = out;
        const look = panels ? gr() : l;
        for (let i = 1; i + 1 < r.length; i++) k.tri(panels ? Q : 'conc', f.at(...r[0]), f.at(...r[i]), f.at(...r[i + 1]), look, [r[0], r[i], r[i + 1]]);
      }
    return f;
  };
  const wall = (s0: number, v0: number, s1: number, v1: number, y0: number, panels = true) => slope(P(s0, v0), P(s1, v1), y0, Y(v0), Y(v1), panels);
  const G0 = 6.2, BASE = 3.6, NK = 0.3, NV = 0.15;
  // ---- the green body: street front, its step back in the west, both flanks, the back
  wall(NK, 0, 1, 0, G0), wall(NK, NV, NK, 0, G0), wall(0, NV, NK, NV, 0.4), wall(0, 1, 0, NV, 0.4), wall(1, 0, 1, 1, G0);
  wall(1, 1, 0.64, 1, 2), wall(0.2, 1, 0, 1, 2);
  // its underside, over the street and the playground
  { const u = (s: number, v: number): V3 => { const p = P(s, v); return [p[0], G0, p[1]]; }; k.quad('conc', u(NK, 0.09), u(1, 0.09), u(1, 0), u(NK, 0), L(shade(white, 0.62))), k.quad('conc', u(0.94, 0.9), u(1, 0.9), u(1, 0.05), u(0.94, 0.05), L(shade(white, 0.62))); }
  // ---- the slope on top, open at the court (a triangle down to the back) and the look-out behind the front
  const COURT = 6.3, deck: V2[] = [[0.5, 0.15], [0.93, 0.15], [0.93, 0.34], [0.5, 0.34]], ring: V2[] = [[NK, 0], [1, 0], [1, 1], [0.64, 1], [0.64, 0.5], [0.2, 1], [0, 1], [0, NV], [NK, NV]];
  const v2 = (r: V2[]) => r.map(([x, y]) => new THREE.Vector2(x, y)), all = [...ring, ...deck];
  for (const t of THREE.ShapeUtils.triangulateShape(v2(ring), [v2(deck)])) {
    let [a, b, c] = t.map((i) => at(...all[i]));
    if ((b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]) < 0) [b, c] = [c, b];
    k.tri(Q, a, b, c, L(shade(green, 0.98), 1.2, 1.2));
  }
  // look-out: a level deck with walls up to the slope
  const DK = Y(0.34), dk = (s: number, v: number): V3 => { const p = P(s, v); return [p[0], DK, p[1]]; };
  k.quad('conc', dk(0.5, 0.15), dk(0.93, 0.15), dk(0.93, 0.34), dk(0.5, 0.34), C);
  for (const [a, b, c, d] of [[0.93, 0.15, 0.5, 0.15], [0.5, 0.15, 0.5, 0.34], [0.93, 0.34, 0.93, 0.15]] as const) slope(P(a, b), P(c, d), DK, Y(b), Y(d), false, W);
  { const f = new Face(k, P(0.93, 0.15), P(0.5, 0.15)); f.glass(1, f.len - 1, DK + 0.1, DK + 1.35, 0.03, { nu: 6, nv: 1, col: rgb(64, 84, 84), line: 0.05 }); }
  // court: paving, the glazed room at its head, bare concrete under the slope's edge
  { const c = (s: number, v: number): V3 => { const p = P(s, v); return [p[0], COURT, p[1]]; };
    k.tri('conc', c(0.2, 1), c(0.64, 0.5), c(0.64, 1), L(rgb(172, 170, 163), 0.6, 0.6));
    const e = slope(P(0.64, 0.5), P(0.2, 1), COURT, Y(0.5), Y(1), false), w = slope(P(0.64, 1), P(0.64, 0.5), COURT, Y(1), Y(0.5), false, L(rgb(150, 128, 100), 0.12, 0));
    e.glass(0.5, 6.4, COURT + 0.05, COURT + 2.5, 0.03, { nu: 5, nv: 1, col: rgb(60, 78, 80), line: 0.05, use: 3 });
    w.glass(w.len - 3.4, w.len - 0.4, COURT + 0.05, COURT + 2.6, 0.03, { nu: 3, nv: 1, col: rgb(60, 78, 80), line: 0.05, use: 3 });
    k.bar('conc', at(0.2, 1, 0.1), at(0.64, 0.5, 0.1), 0.5, 0.7, C);
    const back = new Face(k, P(0.64, 1), P(0.2, 1)); back.rect('conc', 0, back.len, 2, COURT, 0, C);
    const p = P(0.52, 0.82), rust = L(rgb(92, 56, 40)); k.box('metal', p[0], COURT, p[1], 0.85, 0.8, 0.85, 0.5, rust), tree(k, p[0], COURT + 0.75, p[1], 4.6, 77); }
  // ---- sitting steps down the east side of the slope, glass rails on both sides
  { const S0 = 0.68, S1 = 0.93, n = 12, v0 = 0.34, v1 = 0.95;
    for (let i = 0; i < n; i++) {
      const a = v0 + ((v1 - v0) * i) / n, b = v0 + ((v1 - v0) * (i + 1)) / n, y = Y(a) + 0.12, q = (s: number, v: number, h: number): V3 => { const p = P(s, v); return [p[0], h, p[1]]; };
      const l = L(i % 2 ? rgb(166, 164, 157) : rgb(150, 138, 116));
      k.quad('conc', q(S0, a, y), q(S1, a, y), q(S1, b, y), q(S0, b, y), l), k.quad('conc', q(S1, b, Y(b) - 0.1), q(S0, b, Y(b) - 0.1), q(S0, b, y), q(S1, b, y), L(shade(con, 0.8)));
      for (const [s, o] of [[S0, 1], [S1, -1]] as const) { const p = [q(s, a, y), q(s, b, y), q(s, b, Y(b) - 0.1), q(s, a, Y(a) - 0.1)]; k.quad('conc', ...((o > 0 ? p : [p[1], p[0], p[3], p[2]]) as [V3, V3, V3, V3]), C); }
    }
    const pale = rgb(168, 190, 184);
    for (const s of [S0 - 0.01, S1 + 0.01]) {
      const a = at(s, 0.17, 0.05), b = at(s, v1, 0.05), up = (p: V3): V3 => [p[0], p[1] + 1.1, p[2]], g = { col: pale, aux: [0.02, 0.02, -1] as V3 };
      k.quad('glass', a, b, up(b), up(a), g, [[0, 0], [14, 0], [14, 1], [0, 1]]), k.quad('glass', b, a, up(a), up(b), g, [[0, 0], [14, 0], [14, 1], [0, 1]]);
      k.bar('metal', up(a), up(b), 0.06, 0.05, L(rgb(170, 174, 172)));
    } }
  // the slanting roof light along the west edge: glass under crossed beams
  { const s0 = 0.025, s1 = 0.17, a = 0.24, b = 0.93, n = 7, gl = { col: rgb(70, 92, 86), aux: [-0.02, 0.02, 3] as V3 };
    k.quad('glass', at(s0, a, 0.04), at(s1, a, 0.04), at(s1, b, 0.04), at(s0, b, 0.04), gl, [[0, 0], [3, 0], [3, 12], [0, 12]]);
    const bm = L(shade(green, 1.06));
    for (let i = 0; i < n; i++) { const p = a + ((b - a) * i) / n, q = a + ((b - a) * (i + 1)) / n; k.bar('metal', at(i % 2 ? s1 : s0, p, 0.18), at(i % 2 ? s0 : s1, q, 0.18), 0.22, 0.26, bm), k.bar('metal', at(i % 2 ? s0 : s1, p, 0.14), at(i % 2 ? s1 : s0, q, 0.14), 0.14, 0.18, bm); }
    for (const s of [s0, s1]) k.bar('metal', at(s, a, 0.15), at(s, b, 0.15), 0.24, 0.28, bm); }
  // (edges of the slope: a folded sheet)
  for (const [a, b, c, d] of [[NK, 0, 1, 0], [1, 0, 1, 1], [0, NV, 0, 1], [0, NV, NK, NV], [NK, 0, NK, NV]] as const) k.bar('metal', at(a, b, 0.02), at(c, d, 0.02), 0.14, 0.14, L(shade(green, 0.86)));
  // ---- the band of glass, and the white base with the garage
  const gf = new Face(k, P(0.22, 0.045), P(0.95, 0.045)), ge = new Face(k, P(0.95, 0.045), P(0.95, 0.96));
  for (const f of [gf, ge]) {
    f.room(0, f.len, BASE, G0, 0, 5, G0 - BASE, 0, rgb(232, 230, 222));
    k.detail(() => { for (let u = 0; u < f.len; u += 1.6) f.box('metal', u, u + 0.06, BASE, G0, 0, 0.1, L(DARK)); f.box('metal', 0, f.len, BASE + 1.9, BASE + 1.95, 0, 0.08, L(DARK)); });
  }
  const bf = new Face(k, P(0.2, 0), P(1, 0)), be = new Face(k, P(1, 0), P(1, 1)), bw = new Face(k, P(0.2, NV), P(0.2, 0)), n = bf.len, door = { u0: 5.4, u1: 11.6, y0: 0, y1: 2.7 };
  bf.wall('conc', 0, n, 0, BASE + 0.8, [door], W), bf.reveal('conc', door, 5.5, L(shade(white, 0.7))), be.rect('conc', 0, be.len, 0, BASE, 0, W), bw.rect('conc', 0, bw.len, 0, BASE + 0.8, 0, W);
  bf.rect('conc', door.u0, door.u1, 0, 2.7, -5.5, L(rgb(70, 70, 70))), k.quad('conc', bf.at(door.u0, 0.03, 0), bf.at(door.u1, 0.03, 0), bf.at(door.u1, 0.03, -5.5), bf.at(door.u0, 0.03, -5.5), L(rgb(96, 96, 94)));
  { const q = (s: number, v: number): V3 => { const p = P(s, v); return [p[0], BASE, p[1]]; }; k.quad('conc', q(0.2, 0), q(1, 0), q(1, 0.06), q(0.2, 0.06), C), k.quad('conc', q(0.95, 0), q(1, 0), q(1, 1), q(0.95, 1), C); }
  bf.rect('lamp', 7, 10, 2.62, 2.68, -2.5, L(rgb(250, 244, 226)));
  bf.wall('conc', n - 3.4, n - 1.2, 0, 2.5, [{ u0: n - 3.3, u1: n - 1.3, y0: 0, y1: 2.4 }], W, 0.03), bf.glass(n - 3.3, n - 1.3, 0.05, 2.4, 0.02, { nu: 2, nv: 1, col: rgb(72, 84, 84), line: 0.05, use: 3 });
  bf.letters('eunpyeong_hill', 8.4, 3.35, 0.5, { col: rgb(58, 128, 62), d: 0.03, t: 0.06, day: 0.05, night: 0.7 });
  k.detail(() => { // rail of the ramp, a book drop, hedges at the west end
    for (const y of [0.45, 0.95]) bf.box('metal', 11.9, 15, y, y + 0.04, 1.2, 1.24, L(rgb(176, 178, 178)));
    for (const u of [11.9, 13.4, 14.96]) bf.box('metal', u, u + 0.05, 0, 0.98, 1.2, 1.25, L(rgb(176, 178, 178)));
    bf.box('metal', 12.4, 13.1, 0, 1.35, 0.05, 0.6, L(rgb(70, 120, 84)));
    const h = new Face(k, A, P(0.2, 0)); for (let i = 0; i < 5; i++) { const p = h.xz(0.4 + i * 0.8, -0.9 - (i % 2) * 0.5); k.shrub(p[0], 0.2, p[1], 0.7 + R() * 0.3, 31 + i); }
  });
  // ---- the children's room: a white slab folded over a glass gable that looks on the playground
  { const F = new Face(k, [-1523.3, -3798], [-1516.1, -3805.65]), D = -9, FL = 4.4, TH = 1.0;
    const top: V2[] = [[-7.6, 3.2], [4.6, 9.5], [10.6, 5.3]], low: V2[] = [[-5.5, 3.2], [4.7, 9.5 - TH * 1.12], [9.75, 4.9]];
    for (let i = 0; i < 2; i++) {
      const [a, b, c, d] = [low[i], low[i + 1], top[i + 1], top[i]];
      k.quad('conc', F.at(...a), F.at(...b), F.at(...c), F.at(...d), W), k.quad('conc', F.at(...d), F.at(...c), F.at(...c, D), F.at(...d, D), L(rgb(188, 189, 188), 3, 3));
      k.quad('conc', F.at(...b), F.at(...a), F.at(...a, D), F.at(...b, D), L(shade(white, 0.8)));
      // (the second, thinner fold inside the first)
      const s = 0.93, z = (p: V2): V2 => [4.6 + (p[0] - 4.6) * s, p[1] - 0.28]; k.quad('conc', F.at(...z(a), -0.45), F.at(...z(b), -0.45), F.at(...b, -0.45), F.at(...a, -0.45), L(shade(white, 0.7)));
    }
    k.quad('conc', F.at(10.6, 5.3, 0), F.at(10.6, 5.3, D), F.at(9.75, 4.9, D), F.at(9.75, 4.9, 0), W);
    k.tri('conc', F.at(10.6, 0, D), F.at(-4, 0, D), F.at(4.6, 9.5, D), C), k.tri('conc', F.at(10.6, 5.3, D), F.at(10.6, 0, D), F.at(4.6, 9.5, D), C);
    const roofAt = (u: number) => (u < 4.7 ? 3.2 + ((u + 5.5) / 10.2) * (low[1][1] - 3.2) : low[1][1] + ((u - 4.7) / 5.05) * (4.9 - low[1][1])) - 0.05, u0 = -3.4, u1 = 9.75;
    const g: V2[] = [[u0, FL], [u1, FL], [u1, roofAt(u1)], [4.7, roofAt(4.7)]], dG = -1.1;
    for (const t of [[0, 1, 2], [0, 2, 3]]) { const p = t.map((i) => g[i]); k.tri('pane', F.at(...p[0], dG), F.at(...p[1], dG), F.at(...p[2], dG), { col: rgb(150, 164, 164), aux: [0.1, 1, 0] }, p as [V2, V2, V2]); }
    for (let u = -2; u < u1 + 0.1; u += 1.45) F.box('metal', u - 0.03, u + 0.03, FL, roofAt(u), dG - 0.06, dG + 0.06, L(DARK));
    F.box('metal', -0.4, u1, FL + 2.1, FL + 2.16, dG - 0.05, dG + 0.05, L(DARK));
    F.rect('conc', -7.6, 10.6, 0, FL, 0, L(rgb(176, 177, 175), 2.4, 1.2));
    k.quad('conc', F.at(-4, FL, dG), F.at(10.6, FL, dG), F.at(10.6, FL, 0), F.at(-4, FL, 0), C);
    const e = new Face(k, F.xz(10.6, 0), F.xz(10.6, D)); e.rect('conc', 0, 9, 0, FL, 0, W), e.glass(0.6, 8.6, FL, 5.1, -0.3, { nu: 6, nv: 1, col: rgb(74, 88, 88), line: 0.05, use: 3 });
    // floor, back wall, shelves with books, low tables: lit from within
    const inn = (c: [number, number, number], glow = 0.35, deep = 5) => ({ col: rgb(...c), aux: [glow * 0.5, deep, 0.45] as V3 });
    k.quad('inn', F.at(-4, FL + 0.02, dG - 0.1), F.at(u1, FL + 0.02, dG - 0.1), F.at(u1, FL + 0.02, -8), F.at(-4, FL + 0.02, -8), inn([206, 200, 186], 0.3, 3));
    for (let i = 0; i < 2; i++) k.quad('inn', F.at(low[i + 1][0], low[i + 1][1] - 0.05, dG - 0.1), F.at(low[i][0], low[i][1] - 0.05, dG - 0.1), F.at(low[i][0], low[i][1] - 0.05, -8), F.at(low[i + 1][0], low[i + 1][1] - 0.05, -8), inn([226, 224, 216], 0.42, 4));
    for (const t of [[0, 1, 2], [0, 2, 3]]) { const p = t.map((i) => g[i]); k.tri('inn', F.at(...p[0], -8), F.at(...p[1], -8), F.at(...p[2], -8), inn([222, 219, 208], 0.38, 7)); }
    k.detail(() => {
      const ink: [number, number, number][] = [[168, 72, 58], [66, 104, 142], [204, 170, 84], [88, 132, 96], [220, 214, 200], [124, 88, 120]];
      for (const [d, a, b, h] of [[-7.6, 0.5, 9, 2.2], [-4.6, 3.2, 8.4, 1.3]] as const) {
        F.box('inn', a, b, FL, FL + h, d - 0.3, d, inn([226, 222, 212], 0.34, -d));
        for (let y = FL + 0.15; y < FL + h - 0.3; y += 0.4) for (let u = a + 0.1; u < b - 0.3; ) { const w = 0.12 + R() * 0.4; if (R() < 0.85) F.rect('inn', u, u + w, y, y + 0.2 + R() * 0.08, d + 0.012, inn(ink[Math.floor(R() * ink.length)], 0.34, -d)); u += w + 0.03; }
      }
      for (const u of [1.2, 3.6]) { const p = F.xz(u, -2.8); k.tube('inn', p[0], p[1], 0.55, FL, FL + 0.5, inn([150, 146, 140], 0.3, 2), 10); }
      for (let u = -5; u < 9.5; u += 0.85) { const p = F.xz(u, 0.55); k.shrub(p[0], 3.4, p[1], 0.62 + R() * 0.2, 60 + Math.round(u * 10)); }
    });
    F.rect('face', 5.4, 6.6, FL + 2.3, FL + 2.6, dG + 0.08, G(rgb(214, 212, 204), 0.1, 0.5)); }
}
