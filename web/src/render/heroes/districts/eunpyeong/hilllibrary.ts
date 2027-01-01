// 은평: the library at the foot of 비단산, a green grating wedge high over the street that runs down into the hill.
import * as THREE from 'three';
import { ball, disc, table } from '../../indoors';
import { Face, rgb, rng, shade, type Kit, type Look, type RGB, type V2, type V3 } from '../../kit';
import { books, cctv, chair, DARK, frosted, In, inWall, L, landOf, louvre, meadow, notice, picket, pipe, slimTree, strip, who } from './parts';

/** The hill over the street before the door (the game's land). */
const land = landOf(-1600, -3860, [[6.12, 9.24, 11.6, 14.44, 21.1, 25.26, 25.38], [4.46, 5.12, 6.74, 11.54, 15.46, 17.82, 19.5], [3.42, 4.02, 4.08, 5.64, 9.5, 12.32, 16.14], [2.32, 2.52, 2.06, 1.84, 4.26, 7.28, 11.76], [1.22, 0.7, -0.12, -0.56, 0.28, 2.2, 6], [0.54, -0.46, -0.96, -1.08, -1.46, -1.54, -0.2]]);

/**
 * One slope from the street's edge down to the wood behind, cut open for a court with a tree and for a flight of
 * sitting steps; under it the reading room behind a band of glass, on a white base with the way in; east of it the
 * folded white slab over the children's room, west of it the brick wall and the old gate; behind it a garden of
 * three-cornered beds. Plan from the map; heights from the published 13.25 m and the architect's photographs.
 * The hill (5 m over the street behind it) is the game's own land: the walls run down into it.
 */
export function hillLibrary(k: Kit) {
  const A: V2 = [-1554.85, -3791.55], B: V2 = [-1537.15, -3781.75], NW: V2 = [-1555.5, -3815.05], NE: V2 = [-1529.9, -3810.1];
  const mix = (a: V2, b: V2, t: number): V2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  /** s: along the street west to east, v: from the street into the hill. */
  const P = (s: number, v: number) => mix(mix(A, B, s), mix(NW, NE, s), v), Y = (v: number) => 15.4 - 8.6 * v;
  const at = (s: number, v: number, up = 0): V3 => { const p = P(s, v); return [p[0], Y(v) + up, p[1]]; };
  const lvl = (s: number, v: number, y: number): V3 => { const p = P(s, v); return [p[0], y, p[1]]; };
  const green = rgb(129, 147, 125), white = rgb(192, 193, 192), con = rgb(158, 157, 151), C = L(con, 2.4, 1.2), W = L(white, 0, 1.8), R = rng(4171), steel = L(rgb(166, 170, 170)), BARE = L(shade(white, 0.62), 2.4, 2.4);
  const mixc = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  /** What of a rectangle of the wall lies under a line (top at u). */
  const under = (r: V2[], top: (u: number) => number) => {
    const out: V2[] = [];
    r.forEach((p, i) => {
      const q = r[(i + 1) % r.length], dp = top(p[0]) - p[1], dq = top(q[0]) - q[1];
      if (dp >= 0) out.push(p);
      if (dp >= 0 !== dq >= 0) { const m = dp / (dp - dq); out.push([p[0] + (q[0] - p[0]) * m, p[1] + (q[1] - p[1]) * m]); }
    });
    return out;
  };
  const fan = (m: 'metal' | 'conc', f: Face, r: V2[], d: number, l: Look) => { for (let i = 1; i + 1 < r.length; i++) k.tri(m, f.at(...r[0], d), f.at(...r[i], d), f.at(...r[i + 1], d), l, [r[0], r[i], r[i + 1]]); };
  /**
   * The skin: rows of grating a metre and a quarter high, its sheets cut in widths of 0.6, 1.2 and 2.4 m and none quite the
   * green of the next. Seen with the sun on it it is a close weave; `open`, one sees through its meshes what stands behind.
   */
  const RH = 1.24, skin = (a: V2, b: V2, y0: number, t0: number, t1: number, open = false) => {
    const f = new Face(k, a, b), n = f.len, top = (u: number) => t0 + ((t1 - t0) * u) / n;
    for (let y = y0; y < Math.max(t0, t1); y += RH)
      for (let u = 0; u < n - 0.01; ) {
        let w = [0.6, 1.2, 1.2, 1.8, 2.4][Math.floor(R() * 5)];
        if (n - u - w < 0.6) w = n - u;
        const r = under([[u, y], [u + w, y], [u + w, y + RH], [u, y + RH]], top), t = R(), up = R() < 0.3, tone = shade(green, 0.84 + 0.22 * t);
        fan('metal', f, r, 0, open ? L(mixc(tone, rgb(138, 166, 150), 0.75), 0.17, 0.17, 1) : L(tone, up ? 0.075 : 0.1, up ? 0.3 : 0.1));
        u += w;
      }
    k.detail(() => { // the edge of every row, and the clips that hold it
      for (let y = y0; y < Math.max(t0, t1); y += RH) {
        const lim = t0 === t1 ? n : ((y - t0) / (t1 - t0)) * n, u0 = t1 > t0 ? Math.max(0, lim) : 0, u1 = t1 > t0 ? n : Math.min(n, lim);
        if (u1 - u0 > 0.3) f.box('metal', u0, u1, y - 0.014, y + 0.014, 0, 0.03, L(shade(green, 1.12)));
      }
    });
    return f;
  };
  const wall = (s0: number, v0: number, s1: number, v1: number, y0: number, open = false) => skin(P(s0, v0), P(s1, v1), y0, Y(v0), Y(v1), open);
  const slope = (a: V2, b: V2, y0: number, t0: number, t1: number, m: 'conc' | 'metal', l: Look) => { const f = new Face(k, a, b); fan(m, f, under([[0, y0], [f.len, y0], [f.len, 40], [0, 40]], (u) => t0 + ((t1 - t0) * u) / f.len), 0, l); return f; };
  const G0 = 6.2, BASE = 3.6, NK = 0.3, NV = 0.15;
  // ---- the green body: street front, its step back in the west, both flanks, the back
  wall(NK, 0, 1, 0, G0), wall(NK, NV, NK, 0, G0), wall(0, NV, NK, NV, 0.4), wall(0, 1, 0, NV, 0.4);
  wall(1, 1, 0.64, 1, 2), wall(0.2, 1, 0, 1, 2);
  { // the east flank is open mesh: behind it dark rooms in the upper part, the sloping hall's green wall in the lower, windows
    const f = wall(1, 0, 1, 1, G0, true), top = (u: number) => 15.4 - (8.6 * u) / f.len, d = -0.34, x = 14, line = (u: number) => G0 + 0.2 + ((top(x) - G0 - 0.2) * (u - 1)) / (x - 1);
    fan('metal', f, [[0, G0], [1, G0], [x, top(x)], [0, top(0)]], d, L(rgb(196, 184, 178), 1.2, RH)), fan('metal', f, [[1, G0], [f.len, G0], [f.len, top(f.len)], [x, top(x)]], d, L(rgb(184, 212, 190), 2.4, RH));
    for (const r of [[[0.05, 7.1], [2, 7.1], [0.5, 9.7], [0.05, 9.7]], [[1.6, 11.9], [2.7, 11.9], [2.7, 13.7]]] as V2[][]) for (let i = 1; i + 1 < r.length; i++) k.tri('inn', f.at(...r[0], d + 0.02), f.at(...r[i], d + 0.02), f.at(...r[i + 1], d + 0.02), { col: rgb(190, 180, 140), aux: [0.12, 1, 0.5] });
    k.detail(() => { for (let u = 1.2; u < f.len; u += 2.4) { const y = top(u); if (y > G0 + 0.3) f.box('metal', u - 0.03, u + 0.03, G0, y, d + 0.02, -0.03, L(rgb(70, 112, 94))); } });
    void line;
  }
  // its underside, over the street and the playground, and the sloping fillet between skin and soffit
  k.quad('conc', lvl(NK, 0.09, G0), lvl(1, 0.09, G0), lvl(1, 0, G0), lvl(NK, 0, G0), BARE), k.quad('conc', lvl(0.94, 0.9, G0), lvl(1, 0.9, G0), lvl(1, 0.05, G0), lvl(0.94, 0.05, G0), BARE);
  k.detail(() => { for (let i = 0; i < 9; i++) disc(k, lvl(0.34 + i * 0.075, 0.03, G0 - 0.01), 0.08, In(rgb(255, 240, 214), 1, 2.4), 8); });
  // ---- the slope on top, open at the court (a triangle down to the back) and the look-out behind the front
  const COURT = 6.3, deck: V2[] = [[0.5, 0.15], [0.93, 0.15], [0.93, 0.34], [0.5, 0.34]], ring: V2[] = [[NK, 0], [1, 0], [1, 1], [0.64, 1], [0.64, 0.5], [0.2, 1], [0, 1], [0, NV], [NK, NV]];
  const v2 = (r: V2[]) => r.map(([x, y]) => new THREE.Vector2(x, y)), all = [...ring, ...deck];
  for (const t of THREE.ShapeUtils.triangulateShape(v2(ring), [v2(deck)])) {
    let [a, b, c] = t.map((i) => at(...all[i]));
    if ((b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]) < 0) [b, c] = [c, b];
    k.tri('conc', a, b, c, L(shade(green, 1.02), 0.6, 2.4));
  }
  // look-out: a level deck of boards with walls up to the slope, one of them red
  const DK = Y(0.34), red = L(rgb(138, 62, 56), 2.4, 1.2);
  k.quad('conc', lvl(0.5, 0.15, DK), lvl(0.93, 0.15, DK), lvl(0.93, 0.34, DK), lvl(0.5, 0.34, DK), L(rgb(150, 132, 108), 0.14, 2.2, 2));
  for (const [a, b, c, d, l] of [[0.93, 0.15, 0.5, 0.15, W], [0.5, 0.15, 0.5, 0.34, red], [0.93, 0.34, 0.93, 0.15, W]] as const) slope(P(a, b), P(c, d), DK, Y(b), Y(d), 'conc', l);
  { const f = new Face(k, P(0.93, 0.15), P(0.5, 0.15)); f.glass(1, f.len - 1, DK + 0.1, DK + 1.35, 0.03, { nu: 6, nv: 1, col: rgb(64, 84, 84), line: 0.05 }); }
  k.detail(() => { // a bed of low planting west of the look-out, its steel edge
    const q: V2[] = [[0.32, 0.17], [0.48, 0.17], [0.48, 0.36], [0.4, 0.38]];
    for (let i = 0; i < 4; i++) k.bar('metal', at(...q[i], 0.14), at(...q[(i + 1) % 4], 0.14), 0.05, 0.3, L(rgb(92, 58, 42)));
    k.quad('conc', at(...q[3], 0.16), at(...q[2], 0.16), at(...q[1], 0.16), at(...q[0], 0.16), L(rgb(74, 82, 50)));
    for (let i = 0; i < 22; i++) { const s = 0.33 + R() * 0.14, v = 0.18 + R() * 0.17, p = at(s, v, 0.12); k.shrub(p[0], p[1], p[2], 0.3 + R() * 0.22, 700 + i); }
  });
  // court: paving, the glazed room at its head, slats and bare concrete under the slope's edges
  { const pave = L(rgb(170, 168, 161), 1.5, 1.5);
    k.tri('conc', lvl(0.2, 1, COURT), lvl(0.64, 0.5, COURT), lvl(0.64, 1, COURT), pave);
    const e = slope(P(0.64, 0.5), P(0.2, 1), COURT, Y(0.5), Y(1), 'conc', C), w = slope(P(0.64, 1), P(0.64, 0.5), COURT, Y(1), Y(0.5), 'conc', L(rgb(132, 112, 88), 0.12, 0));
    k.detail(() => { for (let u = 0.4; u < w.len - 3.5; u += 0.16) { const y = Y(1 - (0.5 * u) / w.len) - 0.35; if (y > COURT + 0.15) w.box('metal', u, u + 0.07, COURT + 0.05, y, 0, 0.07, L(shade(rgb(158, 138, 108), 0.9 + 0.2 * R()))); } });
    for (const [f, a, b, n] of [[e, 0.5, 6.4, 4], [w, w.len - 3.4, w.len - 0.4, 2]] as const) {
      // (the quiet room on the upper floor: bean bags, books, somebody reading)
      f.pane(a, b, COURT + 0.05, COURT + 2.5, 0.03, 0.15, 1.1);
      inWall(k, f, a, b, COURT, COURT + 2.55, 0.012, rgb(206, 203, 194), 2);
      k.detail(() => { books(k, f, a + 0.3, b - 0.3, COURT + 0.06, 5, 0.014, 2, 5, rgb(226, 224, 216), 0.36, 0.006); for (let i = 0; i <= n; i++) { const u = a + ((b - a) * i) / n; f.box('metal', u - 0.03, u + 0.03, COURT, COURT + 2.55, 0, 0.1, L(DARK)); } f.box('metal', a, b, COURT + 2.5, COURT + 2.58, 0, 0.12, L(DARK)), f.box('metal', a + (b - a) / n - 0.12, a + (b - a) / n - 0.08, COURT + 0.8, COURT + 1.6, 0.06, 0.1, steel); });
    }
    k.bar('conc', at(0.2, 1, 0.1), at(0.64, 0.5, 0.1), 0.5, 0.7, C), k.bar('conc', at(0.64, 1, 0.02), at(0.64, 0.5, 0.02), 0.3, 0.3, C);
    const back = new Face(k, P(0.64, 1), P(0.2, 1)); back.rect('conc', 0, back.len, 2, COURT, 0, C);
    k.detail(() => { for (const t of [0.2, 0.28]) { const p = at(0.2 + 0.44 * (1 - t), 1 - 0.5 * (1 - t), 0.5); k.box('metal', p[0], p[1], p[2], 0.07, 0.16, 0.1, 0.5, L(DARK)); } });
    const p = P(0.5, 0.86), rust = L(rgb(92, 56, 40), 0.85, 0); k.box('metal', p[0], COURT, p[1], 0.9, 0.85, 0.9, 0.5, rust), k.box('conc', p[0], COURT + 0.8, p[1], 0.82, 0.02, 0.82, 0.5, L(rgb(66, 54, 42)));
    k.detail(() => { slimTree(k, p[0], COURT + 0.8, p[1], 6.4, 77), [0, 1, 2, 3, 4].forEach((i) => k.shrub(p[0] + Math.cos(i * 1.3) * 0.55, COURT + 0.8, p[1] + Math.sin(i * 1.3) * 0.55, 0.34, 740 + i)); for (const a of [0, 2.1, 4.2]) k.bar('metal', [p[0] + Math.cos(a) * 0.55, COURT + 0.8, p[1] + Math.sin(a) * 0.55], [p[0], COURT + 2.3, p[1]], 0.05, 0.05, L(rgb(120, 96, 70))); }); }
  // ---- sitting steps down the east side of the slope, frosted glass on both sides
  { const S0 = 0.68, S1 = 0.93, n = 14, v0 = 0.34, v1 = 0.97;
    for (let i = 0; i < n; i++) {
      const a = v0 + ((v1 - v0) * i) / n, b = v0 + ((v1 - v0) * (i + 1)) / n, y = Y(a) + 0.1, yb = Y(b) + 0.1, q = lvl;
      k.quad('conc', q(S0, a, y), q(S1, a, y), q(S1, b, y), q(S0, b, y), L(rgb(160, 158, 151), 2.4, 0)), k.quad('conc', q(S1, b, yb - 0.02), q(S0, b, yb - 0.02), q(S0, b, y), q(S1, b, y), L(shade(con, 0.82), 1.2, 0));
      // (a flight for walking in the middle: two treads to a seat; boards on the seats)
      k.detail(() => {
        const h = (a + b) / 2, ya = (y + yb) / 2;
        k.quad('conc', q(0.77, h, ya), q(0.84, h, ya), q(0.84, b + 0.022, ya), q(0.77, b + 0.022, ya), L(rgb(178, 176, 169))), k.quad('conc', q(0.84, b + 0.022, yb), q(0.77, b + 0.022, yb), q(0.77, b + 0.022, ya), q(0.84, b + 0.022, ya), L(shade(con, 0.86)));
k.quad('metal', q(0.69, a + 0.0015, y + 0.006), q(0.92, a + 0.0015, y + 0.006), q(0.92, a + 0.004, y + 0.006), q(0.69, a + 0.004, y + 0.006), L(rgb(96, 96, 93)));
      });
    }
    const pale = rgb(158, 182, 173);
    for (const s of [S0 - 0.01, S1 + 0.02]) frosted(k, [at(s, 0.17, 0.05), at(s, v1, 0.05)], 1.15, pale, steel);
    frosted(k, [at(0.5, 0.15, 0), at(0.93, 0.15, 0)], 0.35, pale, steel); }
  // the slanting roof light along the west edge: glass under crossed beams
  { const s0 = 0.025, s1 = 0.17, a = 0.24, b = 0.93, n = 8, gl = { col: rgb(70, 92, 86), aux: [-0.02, 0.02, 3] as V3 };
    k.quad('glass', at(s0, a, 0.04), at(s1, a, 0.04), at(s1, b, 0.04), at(s0, b, 0.04), gl, [[0, 0], [3, 0], [3, 12], [0, 12]]);
    const bm = L(shade(green, 1.06));
    for (let i = 0; i < n; i++) { const p = a + ((b - a) * i) / n, q = a + ((b - a) * (i + 1)) / n; k.bar('metal', at(i % 2 ? s1 : s0, p, 0.2), at(i % 2 ? s0 : s1, q, 0.2), 0.2, 0.34, bm), k.bar('metal', at(i % 2 ? s0 : s1, p, 0.16), at(i % 2 ? s1 : s0, q, 0.16), 0.12, 0.22, bm), k.bar('metal', at(s0, p, 0.14), at(s1, p, 0.14), 0.1, 0.2, bm); }
    for (const s of [s0, s1]) k.bar('metal', at(s, a, 0.17), at(s, b, 0.17), 0.24, 0.34, bm); }
  // (edges of the slope: a folded sheet, and a thin rail for whoever cleans it)
  for (const [a, b, c, d] of [[NK, 0, 1, 0], [1, 0, 1, 1], [0, NV, 0, 1], [0, NV, NK, NV], [NK, 0, NK, NV]] as const) k.bar('metal', at(a, b, 0.02), at(c, d, 0.02), 0.14, 0.14, L(shade(green, 0.86)));
  k.detail(() => { for (const s of [0.004, 0.99]) { const v = s < 0.5 ? NV : 0.01; k.bar('metal', at(s, v, 0.3), at(s, 0.95, 0.3), 0.03, 0.03, steel); for (let i = 0; i <= 14; i++) { const q = v + ((0.95 - v) * i) / 14; k.bar('metal', at(s, q, 0.05), at(s, q, 0.3), 0.025, 0.025, steel); } } });

  // ---- the reading room behind the band of glass: one floor round the corner from the street to the playground
  const SI = 0.42, VI = 0.4, gf = new Face(k, P(0.22, 0.045), P(0.95, 0.045)), ge = new Face(k, P(0.95, 0.045), P(0.95, 0.96)), w1 = new Face(k, P(0.22, VI), P(SI, VI)), w2 = new Face(k, P(SI, VI), P(SI, 0.96)), gw = new Face(k, P(0.22, VI), P(0.22, 0.045)), gn = new Face(k, P(0.95, 0.96), P(SI, 0.96));
  { const uv = (o: number, p: V3): V2 => [o + p[0], p[2]], flat = (s0: number, v0: number, s1: number, v1: number, y: number, c: RGB, down: boolean) => { let q = [lvl(s0, v0, y), lvl(s1, v0, y), lvl(s1, v1, y), lvl(s0, v1, y)]; if (down) q = q.reverse(); const o = down ? 3000 : 1000; k.quad('inn', q[0], q[1], q[2], q[3], In(c, 3, 0), [uv(o, q[0]), uv(o, q[1]), uv(o, q[2]), uv(o, q[3])]); };
    for (const [y, c, dn] of [[BASE + 0.03, rgb(168, 148, 116), false], [G0 - 0.02, rgb(228, 226, 218), true]] as const) flat(0.22, 0.045, 0.95, VI, y, c, dn), flat(SI, VI, 0.95, 0.96, y, c, dn);
    for (const f of [w1, w2, gw, gn]) inWall(k, f, 0, f.len, BASE, G0, 0, rgb(222, 218, 207), 6);
    for (const f of [gf, ge]) {
      f.pane(0, f.len, BASE, G0, 0, 0.3, 1.6);
      const n = Math.round(f.len / 1.85);
      for (let i = 0; i <= n; i++) { const u = (f.len * i) / n; f.box('metal', u - 0.03, u + 0.03, BASE, G0, -0.06, 0.06, L(DARK)); }
      for (const y of [BASE + 0.03, G0 - 0.04]) f.box('metal', 0, f.len, y - 0.035, y + 0.035, -0.06, 0.06, L(DARK));
      k.detail(() => { f.box('metal', 0, f.len, BASE + 0.9, BASE + 0.935, -0.03, 0.04, L(DARK)); });
    }
    k.detail(() => {
      const oak = rgb(188, 150, 104), pale = rgb(224, 221, 211), lime = rgb(112, 132, 62), y = BASE + 0.03;
      // books on the back walls, runs of low white cases that bend as they go, an oak board along the glass with chairs
      books(k, w1, 0.2, w1.len - 0.2, y, 6, 0.02, 7, 11, pale), books(k, w2, 0.3, w2.len * 0.5, y, 6, 0.02, 6, 12, pale), books(k, w2, w2.len * 0.56, w2.len - 0.3, y, 6, 0.02, 6, 13, pale);
      for (const [c, r, a0, a1, sd] of [[P(0.62, 0.2), 3.3, 0.5, 2.1, 21], [P(0.62, 0.66), 4.2, -0.75, 0.75, 22]] as const)
        for (let i = 0, n = 5; i < n; i++) { const q = (t: number): V2 => [c[0] + Math.cos(t) * r, c[1] + Math.sin(t) * r], a = a0 + ((a1 - a0) * i) / n, b = a0 + ((a1 - a0) * (i + 1)) / n, f = new Face(k, q(b), q(a)); books(k, f, 0, f.len, y, 3, -0.3, 3.5, sd * 7 + i, pale, 0.36, 0.28); f.box('inn', -0.02, f.len + 0.02, y + 1.16, y + 1.2, -0.34, 0.02, In(oak, 3)); const g = new Face(k, q(a), q(b)); inWall(k, g, 0, g.len, y, y + 1.18, 0.31, pale, 3.5); }
      for (const f of [gf, ge]) {
        f.box('inn', 0.5, f.len - 0.5, y + 0.7, y + 0.745, -0.85, -0.25, In(oak, 1)), f.box('inn', 0.5, f.len - 0.5, y, y + 0.7, -0.3, -0.26, In(shade(oak, 0.85), 1));
        for (let i = 0, n = Math.floor(f.len / 1.15); i < n; i++) { const u = 1 + i * 1.15; chair(k, f, u, y, -1.15, 0, lime, 1.6); if ((i * 5) % 7 < 2) who(k, f, u, y, -1.12, 0, true, 1.6); else if (i % 3 === 0) f.box('inn', u - 0.16, u + 0.16, y + 0.745, y + 0.78, -0.7, -0.48, In([rgb(150, 70, 58), rgb(70, 96, 128), rgb(196, 170, 96)][i % 3], 1)); }
      }
      for (const [u, d, t] of [[5, -3.4, 2.6], [9.6, -2.6, 0.6], [12.6, -4, 4]]) who(k, gf, u, y, d, t, false, -d);
      for (const [u, d, t] of [[6, -2.9, 1.6], [12, -3.6, 3], [19.5, -2.6, 5]]) who(k, ge, u, y, d, t, false, -d);
      for (const [f, u, d] of [[gf, 3.2, -2.4], [ge, 16, -2.9], [ge, 22, -3]] as const) { const p = f.at(u, y, d); table(k, p[0], y, p[2], 0.7, 0.72, oak, -d); for (let j = 0; j < 3; j++) { const a = j * 2.1 + 0.4; chair(k, f, u + Math.sin(a) * 1.05, y, d + Math.cos(a) * 1.05, a + 3.14, lime, -d); } who(k, f, u + Math.sin(0.4) * 1.05, y, d + Math.cos(0.4) * 1.05, 3.54, true, -d); }
      for (const d of [-0.9, -2.7, -4.5]) strip(k, gf.at(0.8, G0 - 0.06, d), gf.at(gf.len - 0.8 + d * 0.3, G0 - 0.06, d)), strip(k, ge.at(1.2, G0 - 0.06, d), ge.at(ge.len - 0.8, G0 - 0.06, d));
      for (const [s, v] of [[0.8, 0.2], [0.5, 0.2], [0.8, 0.45], [0.8, 0.72]]) { const p = P(s, v); k.tube('inn', p[0], p[1], 0.3, BASE, G0, In(rgb(228, 226, 218), 3), 16); }
    }); }
  // ---- the white base: a glazed door beside the wide mouth of the way in, the name on a shelf over it
  const bf = new Face(k, P(0.2, 0), P(1, 0)), be = new Face(k, P(1, 0), P(1, 1)), bw = new Face(k, P(0.2, NV), P(0.2, 0)), n = bf.len, dr = { u0: 7.3, u1: 9.1, y0: 0, y1: 2.85 }, mouth = { u0: 9.1, u1: 13.3, y0: 0, y1: 2.85 }, TOP = BASE + 0.85;
  bf.wall('metal', 0, n, 0, TOP, [{ ...dr, u1: mouth.u1 }], W), bf.reveal('conc', { ...dr, u1: mouth.u1 }, 0.5, L(shade(white, 0.8), 1.2, 1.2));
  be.rect('metal', 0, be.len, -0.5, BASE, 0, W), bw.rect('metal', 0, bw.len, 0, TOP, 0, W);
  k.quad('metal', lvl(0.2, 0, TOP), lvl(1, 0, TOP), lvl(1, 0.012, TOP), lvl(0.2, 0.012, TOP), W);
  { const r = new Face(k, P(1, 0.012), P(0.2, 0.012)); r.rect('metal', 0, r.len, BASE, TOP, 0, W); }
  k.quad('conc', lvl(0.2, 0, BASE), lvl(1, 0, BASE), lvl(1, 0.06, BASE), lvl(0.2, 0.06, BASE), C), k.quad('conc', lvl(0.95, 0, BASE), lvl(1, 0, BASE), lvl(1, 1, BASE), lvl(0.95, 1, BASE), C);
  { // the way in runs 7 m back with the land, white walls, a stair up its left side, downlights
    const D0 = -7, q = (u: number, d: number): V3 => { const p = bf.xz(u, d); return [p[0], land(p[0], p[1]) + 0.05, p[1]]; }, a = mouth.u0, b = mouth.u1, H = mouth.y1;
    for (let i = 0; i < 4; i++) { const d0 = -i * 1.75, d1 = d0 - 1.75; k.quad('conc', q(a, d0), q(b, d0), q(b, d1), q(a, d1), L(rgb(104, 104, 101), 0.6, 0.6)); }
    bf.rect('conc', a, b, 0, H, D0, L(rgb(150, 149, 145), 2.4, 1.2));
    for (const [u, s] of [[a, 1], [b, -1]] as const) { const e = s > 0 ? new Face(k, bf.xz(u, 0), bf.xz(u, D0)) : new Face(k, bf.xz(u, D0), bf.xz(u, 0)); e.rect('conc', 0, 7, 0, H, 0, L(rgb(164, 163, 159), 2.4, 1.4)); }
    k.quad('conc', bf.at(a, H, D0), bf.at(b, H, D0), bf.at(b, H, -0.5), bf.at(a, H, -0.5), L(rgb(150, 149, 146), 1.2, 1.2));
    k.detail(() => {
      for (const u of [a + 0.9, a + 2.1, a + 3.3]) for (const d of [-0.9, -3, -5]) disc(k, bf.at(u, H - 0.01, d), 0.09, In(rgb(255, 240, 214), 1, 2.6), 10);
      // a flight up along the back wall with its solid side, a lift door, a board of the hours
      bf.plate('conc', [[a + 0.1, 0.5], [a + 0.1, 2.85], [a + 0.5, 2.85], [a + 2.7, 1.5], [a + 2.7, 0.5]], D0 + 0.02, D0 + 1.3, L(rgb(118, 117, 113), 1.2, 0), L(rgb(128, 127, 122)));
      bf.box('metal', b - 1.3, b - 0.3, 0.5, 2.5, D0, D0 + 0.05, steel), bf.box('metal', b - 0.81, b - 0.79, 0.5, 2.5, D0 + 0.05, D0 + 0.06, L(DARK));
      const e = new Face(k, bf.xz(b, D0), bf.xz(b, 0)); notice(k, e, 'eunpyeong_hours', 5.4, 1.1, 0.75), louvre(e, 3.3, 4.3, 0.75, 1.35, L(rgb(150, 152, 150)));
      // the lobby behind the glazed door: a mat, a stand of leaflets, somebody at the desk
      bf.pane(dr.u0, dr.u1, 0.06, dr.y1, -0.3, 0.15, 1.1), inWall(k, bf, dr.u0, dr.u1, 0.2, H, -3.6, rgb(206, 202, 192), 3);
      const l = new Face(k, bf.xz(dr.u0, 0), bf.xz(dr.u0, -3.6)), y = 0.42; inWall(k, l, 0, 3.6, 0, H, 0, rgb(206, 202, 192), 2), inWall(k, new Face(k, bf.xz(dr.u1 - 0.02, -3.6), bf.xz(dr.u1 - 0.02, 0)), 0, 3.6, 0, H, 0, rgb(206, 202, 192), 2);
      k.quad('inn', bf.at(dr.u0, 0.2, -0.3), bf.at(dr.u1, 0.2, -0.3), bf.at(dr.u1, y + 0.1, -3.6), bf.at(dr.u0, y + 0.1, -3.6), In(rgb(150, 148, 142), 2)), k.quad('inn', bf.at(dr.u0, H, -3.6), bf.at(dr.u1, H, -3.6), bf.at(dr.u1, H, -0.3), bf.at(dr.u0, H, -0.3), In(rgb(224, 222, 214), 2));
      bf.box('inn', dr.u0 + 0.15, dr.u1 - 0.3, y, y + 1.05, -3.1, -2.5, In(rgb(188, 150, 104), 2.6)), who(k, bf, dr.u0 + 0.8, y, -3.3, 0, false, 3), strip(k, bf.at(dr.u0 + 0.9, H - 0.05, -0.6), bf.at(dr.u0 + 0.9, H - 0.05, -3.2)), bf.pic('eunpyeong_event', dr.u0 + 1.1, dr.u0 + 1.6, 1.5, 2.2, -3.58, 0.2, 3);
      for (const u of [dr.u0 + 0.03, dr.u0 + 0.9, dr.u1 - 0.03]) bf.box('metal', u - 0.03, u + 0.03, 0.04, dr.y1, -0.33, -0.24, L(DARK));
      for (const h of [0.08, 2.2, dr.y1 - 0.04]) bf.box('metal', dr.u0, dr.u1, h - 0.035, h + 0.035, -0.33, -0.24, L(DARK));
      for (const u of [dr.u0 + 0.82, dr.u0 + 0.98]) bf.box('metal', u - 0.015, u + 0.015, 0.8, 1.5, -0.24, -0.18, steel);
    }); }
  // the name: an emblem of a hill over an open book, small dark letters and large green ones on a steel shelf
  { const y = 3.42, g = rgb(64, 120, 58), u0 = 3.3;
    bf.box('metal', u0 - 0.2, u0 + 6.2, y - 0.06, y - 0.02, 0, 0.16, L(rgb(70, 72, 74)));
    bf.plate('face', [[u0, y + 0.18], [u0 + 0.32, y + 0.62], [u0 + 0.5, y + 0.42], [u0 + 0.62, y + 0.52], [u0 + 0.86, y + 0.18]], 0.05, 0.11, { col: g, aux: [0.05, 0.6, 0] }), bf.plate('face', [[u0 - 0.04, y], [u0 + 0.42, y + 0.08], [u0 + 0.9, y], [u0 + 0.9, y + 0.13], [u0 + 0.42, y + 0.21], [u0 - 0.04, y + 0.13]], 0.05, 0.12, { col: rgb(66, 104, 138), aux: [0.05, 0.6, 0] });
    bf.letters('eunpyeong_hill_a', u0 + 1.15, y, 0.34, { col: rgb(52, 56, 58), d: 0.05, t: 0.06, day: 0.03, night: 0.5, align: 'left' }), bf.letters('eunpyeong_hill_b', u0 + 2.35, y, 0.62, { col: g, d: 0.05, t: 0.07, day: 0.05, night: 0.7, align: 'left' });
    k.detail(() => { bf.wash(u0, u0 + 6, y - 0.05, y + 0.9, 0.012, rgb(120, 110, 90)); }); }
  k.detail(() => {
    cctv(bf, 2.3, TOP - 0.35), cctv(bf, n - 0.5, TOP - 0.3), cctv(be, 1.2, BASE - 0.4);
    // a steel rail before the way in, shrubs in a strip right of it, a fire brigade's inlet, a book drop, bollards
    const g = (u: number, d: number): V3 => { const p = bf.xz(u, d); return [p[0], land(p[0], p[1]), p[1]]; }, up = (p: V3, h: number): V3 => [p[0], p[1] + h, p[2]], rl = (p: V3[], hs: number[]) => { for (const h of hs) for (let i = 0; i + 1 < p.length; i++) k.bar('metal', up(p[i], h), up(p[i + 1], h), 0.045, 0.045, steel); for (const q of p) k.bar('metal', q, up(q, 0.95), 0.05, 0.05, steel); };
    rl([g(9.5, 1.3), g(11.4, 1.3), g(13.2, 1.3), g(13.2, 0.2)], [0.95, 0.5]);
    for (let i = 0; i < 9; i++) { const p = g(13.55 + (i % 5) * 0.55, 0.35 + Math.floor(i / 5) * 0.4); k.shrub(p[0], p[1] - 0.05, p[2], 0.36 + R() * 0.1, 31 + i); }
    bf.box('metal', 6.5, 7.05, 0, 1.2, 0.06, 0.55, L(rgb(62, 104, 74))), bf.box('metal', 6.58, 6.97, 0.86, 0.98, 0.55, 0.57, L(rgb(28, 30, 30)));
    bf.box('metal', 13.9, 14.3, 0.55, 0.95, 0, 0.1, L(rgb(178, 180, 178))); for (const u of [14, 14.2]) bf.box('metal', u - 0.05, u + 0.05, 0.64, 0.74, 0.1, 0.2, L(rgb(150, 52, 44)));
    for (const u of [8.9, 13.5]) { const p = g(u, 1.9); k.tube('metal', p[0], p[2], 0.06, p[1], p[1] + 0.9, L(rgb(168, 170, 168)), 8), k.tube('metal', p[0], p[2], 0.063, p[1] + 0.6, p[1] + 0.72, L(rgb(186, 140, 60)), 8); }
  });
  // ---- the brick wall and the gate to the wood: stone piers on both sides of the lane, its leaves folded back
  { const e: V2 = [0.9026, 0.4305], c: V2 = [-1560.15, -3791.1], pt = (s: number, d = 0): V2 => [c[0] + e[0] * s + e[1] * d, c[1] + e[1] * s - e[0] * d], brick = L(rgb(124, 78, 64), 0.23, 0.075, 2), capL = L(rgb(150, 146, 138), 0.9, 0), granite = L(rgb(166, 161, 152), 0.9, 0.62), iron = L(rgb(122, 104, 88));
    for (const [s, w, h] of [[2.95, 0.42, 2.7], [-2.95, 0.42, 2.7], [-5.3, 0.28, 2.3]] as const) { const p = pt(s), y = land(p[0], p[1]); k.box('stone', p[0], y - 0.4, p[1], w, h + 0.4, w * 0.9, -0.445, granite), k.box('brick', p[0], y - 0.4, p[1], w + 0.012, 0.4 + (s > 0 ? 1.45 : s < -4 ? 1.9 : 0.5), w * 0.9 + 0.012, -0.445, brick), k.box('stone', p[0], y + h, p[1], w + 0.08, 0.16, w * 0.9 + 0.08, -0.445, capL), k.box('stone', p[0], y + h + 0.16, p[1], w - 0.1, 0.1, w * 0.9 - 0.1, -0.445, capL); }
    const line: V2[] = [pt(3.35), [A[0] - 0.1, A[1] + 0.25], bf.xz(0, 0.42), bf.xz(6.1, 0.42)];
    for (let i = 0; i < 3; i++) {
      const f = new Face(k, line[i], line[i + 1]), y = Math.min(land(...line[i]), land(...line[i + 1]));
      f.box('brick', 0, f.len, y - 0.3, 1.85, -0.24, 0, brick, true), f.box('stone', -0.02, f.len + 0.02, 1.85, 1.93, -0.27, 0.03, capL, true);
      k.detail(() => { // a green wire fence on it
        const gr = L(rgb(66, 132, 62)), m = Math.max(1, Math.round(f.len / 1.5));
        for (let j = 0; j <= m; j++) f.box('metal', (f.len * j) / m - 0.03, (f.len * j) / m + 0.03, 1.93, 2.85, -0.15, -0.09, gr);
        for (let h = 2; h < 2.85; h += 0.16) f.box('metal', 0, f.len, h, h + 0.012, -0.125, -0.113, gr);
        for (let u = 0.07; u < f.len; u += 0.07) f.rect('metal', u, u + 0.008, 1.97, 2.82, -0.12, gr);
      });
    }
    k.detail(() => {
      const gp = new Face(k, pt(2.53, -0.38), pt(3.37, -0.38)); notice(k, gp, 'eunpyeong_rules', 0.42, land(...pt(2.95)) + 1.35, 0.36, 0.03, 0, rgb(140, 116, 66));
      for (const s of [-2.45, 2.45]) { // a leaf of bars standing open along the lane
        const a = pt(s, 0.5), b = pt(s * 1.02, 3), ya = land(...a) + 0.1, yb = land(...b) + 0.1, m = (t: number, y: number): V3 => [a[0] + (b[0] - a[0]) * t, ya + (yb - ya) * t + y, a[1] + (b[1] - a[1]) * t];
        for (const h of [0.1, 0.95, 1.75]) k.bar('metal', m(0, h), m(1, h), 0.05, 0.07, iron);
        for (let j = 0; j <= 17; j++) k.bar('metal', m(j / 17, 0), m(j / 17, 1.9), 0.05, 0.035, iron);
      }
      const q: V3[] = [-3.3, -4.9].map((s) => { const p = pt(s); return [p[0], land(...p), p[1]]; }); picket(k, q, 1.7, iron, 0.14);
      // behind the wall: a young tree, conifers, shrubs up the slope beside the skin
      const t = P(0.1, 0.07); slimTree(k, t[0], land(...t) - 0.1, t[1], 5.6, 12, 1.25);
      for (let i = 0; i < 8; i++) { const p = P(0.02 + (i % 4) * 0.055, 0.03 + Math.floor(i / 4) * 0.07); k.shrub(p[0], land(...p) - 0.1, p[1], 0.7 + R() * 0.4, 330 + i); }
      for (let i = 0; i < 15; i++) { const v = NV + 0.04 + i * 0.055, p = P(0, v), x = p[0] - 0.7 - (i % 3) * 0.35; k.shrub(x, land(x, p[1]) - 0.1, p[1], 0.5 + R() * 0.35, 350 + i); }
    });
    const p = pt(-6.6, 6); k.detail(() => k.pine(p[0], land(...p) - 0.2, p[1], 7.5, 9)); }

  // ---- the broad outside stairs east of the base, white cheeks, rails
  { const U0 = n + 0.35, U1 = n + 4.6, N = 12, run = 0.86, hy = (u: number, d: number) => { const p = bf.xz(u, d); return land(p[0], p[1]); }, tread = L(rgb(178, 177, 172), 1.4, 0), rise = L(rgb(150, 149, 144), 1.4, 0), nose = L(rgb(88, 88, 86));
    const top = (i: number) => Math.max(hy(U0, -(i + 1) * run), hy(U1, -(i + 1) * run)) + 0.05;
    for (let i = 0; i < N; i++) { const y = top(i), y0 = i ? top(i - 1) : hy(U0, 0) - 0.3, d = -i * run; bf.rect('conc', U0, U1, y0, y, d, rise), k.quad('conc', bf.at(U0, y, d), bf.at(U1, y, d), bf.at(U1, y, d - run), bf.at(U0, y, d - run), tread); k.detail(() => bf.box('metal', U0, U1, y, y + 0.006, d - 0.08, d - 0.03, nose)); }
    const ch = (u: number) => { const a = bf.at(u, hy(u, 0) + 0.2, 0.25), b = bf.at(u, top(N - 1) + 0.25, -N * run); k.bar('conc', a, b, 0.26, 0.75, W); k.detail(() => { const up = (p: V3, h: number): V3 => [p[0], p[1] + h, p[2]]; for (const h of [0.72, 1.15]) k.bar('metal', up(a, h), up(b, h), 0.045, 0.045, steel); for (let i = 0; i <= 7; i++) { const t = i / 7, p: V3 = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; k.bar('metal', up(p, 0.3), up(p, 1.15), 0.04, 0.04, steel); } }); };
    ch(U0 - 0.05), ch(U1 + 0.13);
    k.detail(() => { for (let i = 0; i < 12; i++) { const v = 0.06 + i * 0.03, p = P(1, v), x = p[0] + 0.5 + i * 0.07; k.shrub(x, land(x, p[1]) - 0.05, p[1], 0.38 + R() * 0.15, 420 + i); } }); }

  // ---- the children's room: a white slab folded over a glass gable that looks on the playground
  { const F = new Face(k, [-1523.3, -3798], [-1516.1, -3805.65]), FL = 5.1, PK = 11.3, PU = 4.6, KL = 0.57, KR = 0.8, D = 9, dG = -1.7, cL = Math.hypot(1, KL), cR = Math.hypot(1, KR), UR = 10.6, UL = -10.9;
    /** The slab's outline t below its top: foot in the street's slope, ridge, eave. */
    const fold = (t: number): V2[] => { const a = PK - t * cL, b = PK - t * cR, u = PU + (b - a) / (KL + KR); return [[UL + t * 1.5, a + KL * (UL + t * 1.5 - PU)], [u, a + KL * (u - PU)], [UR - t * 0.5, b - KR * (UR - t * 0.5 - PU)]]; };
    const deep = (u: number) => Math.min(D, 4.3 + Math.max(0, u - UL) * 0.5556), T0 = fold(0), T1 = fold(0.92), T2 = fold(1.42), paint = L(rgb(186, 190, 197)), dim = L(rgb(158, 161, 168)), rf = L(rgb(150, 151, 150), 2.4, 2.4);
    const q4 = (a: V3, b: V3, c: V3, d: V3, l: Look) => k.quad(l === rf ? 'conc' : 'metal', a, b, c, d, l);
    for (let i = 0; i < 2; i++) {
      q4(F.at(...T1[i]), F.at(...T1[i + 1]), F.at(...T0[i + 1]), F.at(...T0[i]), paint); // the outer fold
      q4(F.at(...T1[i + 1]), F.at(...T1[i]), F.at(...T1[i], -0.42), F.at(...T1[i + 1], -0.42), dim);
      q4(F.at(...T2[i], -0.42), F.at(...T2[i + 1], -0.42), F.at(...T1[i + 1], -0.42), F.at(...T1[i], -0.42), paint); // the inner one
      q4(F.at(...T2[i + 1], -0.42), F.at(...T2[i], -0.42), F.at(...T2[i], i ? -D : -deep(T2[0][0])), F.at(...T2[i + 1], -D), dim);
    }
    const km = -3.1, mid: V2 = [km, PK + KL * (km - PU)];
    k.tri('conc', F.at(...T0[0]), F.at(...T0[1]), F.at(...T0[1], -D), rf), k.tri('conc', F.at(...T0[0]), F.at(...T0[1], -D), F.at(...mid, -D), rf), k.tri('conc', F.at(...T0[0]), F.at(...mid, -D), F.at(...T0[0], -4.3), rf);
    q4(F.at(...T0[1]), F.at(...T0[2]), F.at(...T0[2], -D), F.at(...T0[1], -D), rf);
    for (const [a, b] of [[T0[0], T0[1]], [T0[1], T0[2]]]) k.bar('metal', F.at(a[0], a[1] + 0.03, -0.06), F.at(b[0], b[1] + 0.03, -0.06), 0.2, 0.05, L(rgb(150, 152, 151)));
    q4(F.at(UR, 2, 0), F.at(UR, 2, -D), F.at(UR, T0[2][1], -D), F.at(UR, T0[2][1], 0), paint); // east end, mostly in the hill
    k.tri('conc', F.at(UR, 3, -D), F.at(-5.2, 3, -D), F.at(...T0[1], -D), C), k.tri('conc', F.at(...T0[2], -D), F.at(UR, 3, -D), F.at(...T0[1], -D), C);
    // base under the floor, and the trough of the hedge before the glass
    const u0 = T2[0][0] + (FL - T2[0][1]) / KL;
    F.plate('conc', [[T2[0][0], 0.5], [UR, 0.5], [UR, FL - 0.25], [u0 - 0.25 / KL, FL - 0.25], T2[0]], -0.6, -0.43, L(rgb(168, 169, 167), 2.4, 1.2)), q4(F.at(u0 - 1, FL - 0.25, dG), F.at(UR, FL - 0.25, dG), F.at(UR, FL - 0.25, -0.43), F.at(u0 - 1, FL - 0.25, -0.43), L(rgb(72, 62, 48)));
    // the glass: tall sheets under the slope, a transom, a door towards the path
    const roofAt = (u: number) => (u < T2[1][0] ? T2[1][1] + KL * (u - T2[1][0]) : T2[1][1] - KR * (u - T2[1][0])), uA = u0 + 0.7, uB = UR - 0.6, g: V2[] = [[uA, FL - 0.25], [uB, FL - 0.25], [uB, roofAt(uB)], T2[1], [uA, roofAt(uA)]];
    for (let i = 1; i + 1 < g.length; i++) k.tri('pane', F.at(...g[0], dG), F.at(...g[i], dG), F.at(...g[i + 1], dG), { col: [1, 1, 1], aux: [0.08, 1, 0] }, [g[0], g[i], g[i + 1]]);
    for (let u = uA; u < uB + 0.05; u += 1.42) F.box('metal', u - 0.032, u + 0.032, FL - 0.25, roofAt(u) + 0.03, dG - 0.07, dG + 0.06, L(DARK));
    for (const y of [FL, FL + 2.15]) { const a = Math.max(uA, T2[0][0] + (y + 0.05 - T2[0][1]) / KL), b = Math.min(uB, T2[1][0] + (T2[1][1] - y - 0.05) / KR); F.box('metal', a, b, y - 0.035, y + 0.035, dG - 0.06, dG + 0.05, L(DARK)); }
    // floor, back wall, the ceiling (the slab itself): lit from within
    const di = -8.4, inn = (i: number) => In(i ? rgb(228, 226, 220) : rgb(234, 232, 226), 4, 0.06);
    k.quad('inn', F.at(uA - 1, FL, dG - 0.1), F.at(uB, FL, dG - 0.1), F.at(uB, FL, di), F.at(uA - 1, FL, di), In(rgb(112, 124, 138), 3), [[1000, 0], [1014, 0], [1014, 7], [1000, 7]]);
    for (let i = 0; i < 2; i++) k.quad('inn', F.at(T2[i + 1][0], T2[i + 1][1] - 0.02, dG - 0.1), F.at(T2[i][0], T2[i][1] - 0.02, dG - 0.1), F.at(T2[i][0], T2[i][1] - 0.02, di), F.at(T2[i + 1][0], T2[i + 1][1] - 0.02, di), inn(i));
    for (let i = 1; i + 1 < g.length; i++) k.tri('inn', F.at(...g[0], di), F.at(...g[i], di), F.at(...g[i + 1], di), In(rgb(226, 222, 212), 6, 0.05), [[2000 + g[0][0], 0.25], [2000 + g[i][0], g[i][1] - FL + 0.25], [2000 + g[i + 1][0], g[i + 1][1] - FL + 0.25]]);
    k.detail(() => {
      const oak = rgb(206, 172, 124), pale = rgb(226, 223, 214), lime = rgb(112, 132, 62);
      // downlights in the soffit
      for (let i = 0; i < 4; i++) for (const s of [1, -1]) { const u = T2[1][0] + s * (1 + i * 1.5), K = s < 0 ? KL : -KR, y = roofAt(u) - 0.02, r = 0.1; if (y > FL + 0.5) k.quad('inn', F.at(u - r, y - r * K, -1 - r), F.at(u + r, y + r * K, -1 - r), F.at(u + r, y + r * K, -1 + r), F.at(u - r, y - r * K, -1 + r), In(rgb(255, 240, 210), 1, 2.6)); }
      // lamps along the slab, a column clad in boards to the height of a door
      for (const u of [-0.5, 1.6, 3.4, 6, 7.6]) strip(k, F.at(u, roofAt(u) - 0.1, dG - 0.5), F.at(u, roofAt(u) - 0.1, di + 0.6), 0.09);
      { const p = F.xz(2.2, -3.3); k.tube('inn', p[0], p[1], 0.34, FL, roofAt(2.2), In(rgb(236, 234, 228), 2.4), 20), k.tube('inn', p[0], p[1], 0.37, FL, FL + 2, In(rgb(208, 190, 156), 2.4), 14); }
      // white shelves bending through the room, tall ones on the wall, faces of books on a sloping stand
      books(k, F, 2.6, 8.6, FL, 6, di + 0.02, 6.5, 51, pale), books(k, F, 0.2, 2.4, FL, 4, di + 0.02, 6.5, 52, pale);
      for (let i = 0, N = 7; i < N; i++) { const q = (t: number): V2 => F.xz(5.6 + Math.sin(t) * 3.4, -7.6 + Math.cos(t) * 2.9), a = -1.15 + (2.3 * i) / N, b = -1.15 + (2.3 * (i + 1)) / N, f = new Face(k, q(a), q(b)); books(k, f, 0, f.len, FL, 3, -0.3, 3.2, 60 + i, oak, 0.36, 0.28), f.box('inn', -0.03, f.len + 0.03, FL + 1.15, FL + 1.19, -0.32, 0.02, In(oak, 3)); }
      // an oak board along the glass with green chairs, children's poufs and bags of beans, people
      F.box('inn', 1.4, uB - 0.3, FL + 0.62, FL + 0.665, dG - 0.72, dG - 0.16, In(oak, 0.8)); for (let u = 1.5; u < uB; u += 1.9) F.box('inn', u, u + 0.04, FL, FL + 0.62, dG - 0.66, dG - 0.2, In(shade(oak, 0.86), 0.8));
      for (let i = 0; i < 7; i++) { const u = 2 + i * 1.02; chair(k, F, u, FL, dG - 1.05, 0, lime, 1.2); if (i === 1 || i === 4) who(k, F, u, FL, dG - 1, 0, true, 1.2); }
      for (const [u, d, r] of [[0.2, -3.6, 0.5], [0.9, -5, 0.46], [3.5, -5.4, 0.5]]) { const p = F.at(u, FL + r * 0.55, d); ball(k, 'inn', p, r, In(rgb(156, 154, 152), -d - 1.6), 12, 0.62); }
      who(k, F, 0.2, FL + 0.12, -3.5, 0.4, true, 2), who(k, F, 6.6, FL, -5.6, 2.4, false, 4), who(k, F, 4.3, FL, -3.9, 3.4, false, 2.4), who(k, F, 8.3, FL, -4, 1.2, false, 2.4);
      // the black sign that hangs in the glass, notices on it
      F.box('metal', 3.2, 3.95, FL + 1.42, FL + 1.68, dG + 0.05, dG + 0.08, L(DARK)), F.letters('eunpyeong_kids', 3.575, FL + 1.47, 0.14, { col: rgb(206, 206, 198), d: dG + 0.085, t: 0, day: 0.1, night: 0.6 });
      for (const [id, u] of [['eunpyeong_rules', 7.1], ['eunpyeong_event', 7.7]] as const) { const s = k.page.at(id); void s; F.pic(id, u - 0.2, u + 0.2, FL + 1.1, FL + 1.1 + 0.4 / s.w, dG + 0.065, 0.1, 0.3, 'sign'); }
      for (let u = u0 - 0.2; u < UR - 0.3; u += 0.5) { const p = F.xz(u, -0.95 + 0.15 * Math.sin(u * 5)); k.shrub(p[0], FL - 0.4, p[1], 0.34 + R() * 0.14, 60 + Math.round(u * 10)); }
      for (let u = -6.5; u < UR - 3; u += 0.62) { const p = F.xz(u, -0.12 + 0.1 * Math.sin(u * 3)); k.shrub(p[0], land(p[0], p[1]) - 0.08, p[1], 0.42 + R() * 0.16, 1060 + Math.round(u * 10)); }
    });
    // over the path: a retaining wall of rough stones with a rail on it
    k.detail(() => {
      const a = F.xz(13.5, 3.2), b = F.xz(5.2, 3.2), f = new Face(k, a, b), st = [rgb(112, 106, 96), rgb(128, 122, 112), rgb(98, 94, 88), rgb(136, 126, 110)];
      for (let j = 0; j < 3; j++) for (let u = 0, i = 0; u < f.len - 0.05; i++) { const w = Math.min(f.len - u, 0.55 + R() * 0.6), p = f.xz(u + w / 2, 0), y = land(p[0], p[1]) - 0.35 + j * 0.44, o = R() * 0.1; f.box('stone', u + 0.015, u + w - 0.015, y, y + 0.42, -0.5, o, L(shade(st[Math.floor(R() * 4)], 0.9 + 0.2 * R())), false), f.box('stone', u + 0.08, u + w - 0.08, y + 0.06, y + 0.35, 0, o + 0.05, L(st[i % 4])); u += w; }
      const g2 = (u: number): V3 => { const p = f.xz(u, -0.25); return [p[0], land(p[0], p[1]) + 0.95, p[1]]; }; picket(k, [g2(0.1), g2(f.len / 2), g2(f.len - 0.1)], 1, steel, 0.14);
      for (let i = 0; i < 9; i++) { const p = f.xz(0.5 + i * 0.9, -1.1 - (i % 2) * 0.4); k.shrub(p[0], land(p[0], p[1]) + 0.3, p[1], 0.34 + R() * 0.14, 460 + i); }
    }); }

  // ---- the garden behind: three-cornered beds in edges of rusted steel between crossing paths, on the slope
  { const bk = new Face(k, NE, NW), ED = 13, GD = (u: number, d: number) => { const p = bk.xz(u, d), q = bk.xz(u, ED), t = d / ED, l = land(p[0], p[1]); return Math.max(COURT + (land(q[0], q[1]) + 0.12 - COURT) * t, l + 0.08); }, gp = (u: number, d: number, up = 0): V3 => bk.at(u, GD(u, d) + up, d);
    const nu = 13, nd = 7, pave = L(rgb(168, 166, 158), 1.3, 1.3);
    for (let i = 0; i < nu; i++) for (let j = 0; j < nd; j++) { const a = (26.07 * i) / nu, b = (26.07 * (i + 1)) / nu, c = (ED * j) / nd, d = (ED * (j + 1)) / nd; k.tri('conc', gp(a, d), gp(b, d), gp(b, c), pave), k.tri('conc', gp(a, d), gp(b, c), gp(a, c), pave); }
    const rust = L(rgb(92, 62, 48), 1.5, 0), red2 = L(rgb(122, 66, 56), 1.2, 1.2), sand = L(rgb(150, 141, 122), 2.4, 1.2), lawn = L(rgb(62, 72, 38));
    for (const [a, b] of [[[26.07, 0], [26.07, ED]], [[0, ED], [0, 0]]] as [V2, V2][]) { const p = bk.at(a[0], 0, a[1]), q = bk.at(b[0], 0, b[1]), h = (o: V2, y: number): V3 => bk.at(o[0], y, o[1]); void p, void q; const l = a[0] ? red2 : sand; k.quad('conc', h(b, 2.5), h(a, 2.5), h(a, GD(...a)), h(b, GD(...b)), l), k.quad('conc', h(a, 2.5), h(b, 2.5), h(b, GD(...b)), h(a, GD(...a)), l); }
    k.detail(() => {
      const beds: [V2[], number[]][] = [
        [[[0.3, 1.6], [0.3, 5], [9.3, 1.4]], [0.12, 0.45, 0.12]], [[[7.4, 5], [11.8, 3.2], [10, 2]], [0.1, 0.35, 0.3]], [[[11, 1.4], [12.6, 2.9], [14.5, 1.4]], [0.12, 0.3, 0.12]], [[[13.7, 3.4], [16.4, 5], [16.2, 1.8]], [0.12, 0.42, 0.15]],
        [[[8.6, 6.4], [16.6, 6.6], [16.6, 5.8], [12.6, 3.8]], [0.1, 0.5, 0.4, 0.12]], [[[17.4, 5.8], [25.4, 6.4], [23, 1.4], [16.9, 1.4]], [0.55, 0.3, 0.12, 0.12]], [[[0.3, 7.8], [0.3, 12.6], [10.6, 12.6], [12, 7.2], [6.5, 7.4]], [0.1, 0.35, 0.55, 0.12, 0.1]], [[[13, 7.2], [11.8, 12.6], [25.6, 12.6], [25.6, 7.4]], [0.12, 0.5, 0.3, 0.12]]];
      beds.forEach(([r, h], n) => {
        const P3 = r.map(([u, d], i) => gp(u, d, 0.06 + h[i] * 0.7));
        for (const t of THREE.ShapeUtils.triangulateShape(r.map(([u, d]) => new THREE.Vector2(u, d)), [])) { let [a, b, c] = t.map((i) => P3[i]); if ((b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]) < 0) [b, c] = [c, b]; k.tri('conc', a, b, c, lawn); }
        r.forEach((p, i) => { const j = (i + 1) % r.length, a = P3[i], b = P3[j], lo = (v: V3, o: V2): V3 => [v[0], GD(...o) - 0.15, v[2]], up = (v: V3): V3 => [v[0], v[1] + 0.05, v[2]]; k.quad('metal', lo(a, p), lo(b, r[j]), up(b), up(a), rust); });
        // (how high it stands at a point: the plane through its first three corners)
        const [a, b, c] = P3, ux = b[0] - a[0], uz = b[2] - a[2], vx = c[0] - a[0], vz = c[2] - a[2], de = ux * vz - uz * vx, ht = (x: number, z: number) => { const s = ((x - a[0]) * vz - (z - a[2]) * vx) / de, t = (ux * (z - a[2]) - uz * (x - a[0])) / de; return a[1] + s * (b[1] - a[1]) + t * (c[1] - a[1]); };
        meadow(k, P3.map((p) => [p[0], p[2]] as V2), ht, 8.5, 900 + n, 0.21);
      });
    });
    const e = (u: number, d: number) => gp(u, d, 0.02);
    picket(k, [e(1, 0.5), e(9.3, 0.5), e(16.2, 0.5)], 0.95, L(rgb(96, 100, 100)), 0.13), picket(k, [e(25.9, ED - 0.1), e(13, ED - 0.1), e(3, ED - 0.1)], 0.95, L(rgb(96, 100, 100)), 0.15);
    frosted(k, [e(20.8, 0.15), e(25.95, 0.3), e(25.95, 6.5), e(25.95, ED - 0.2)], 1.2, rgb(146, 176, 162), steel); }
  k.detail(() => { pipe(k, be, 2.2, 0, BASE, L(rgb(176, 178, 177))), pipe(k, be, 14, 1, BASE, L(rgb(176, 178, 177))), louvre(be, 5, 6.6, 2.4, 3.1, L(rgb(160, 162, 160))), notice(k, be, 'eunpyeong_event', 3.6, 1.3, 0.6); });
}
