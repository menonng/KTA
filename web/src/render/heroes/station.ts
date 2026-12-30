// The buildings round 홍대입구역 that one knows the place by, built one by one after street
// photographs (docs/implementation-plan.md (136) lists them; looked at only, never used as images):
// the mass, the bands and panes of each front, the lower floors, the roof and where the signs are.
// Outlines are the map's; heights inside them were counted in storeys on the pictures.
import { fitOut } from './trades';
import { shelves } from './indoors';
import { lampHall, oakStore } from './halls';
import { Face, inset, Kit, outward, rgb, rng, shade, type Hole, type Look, type RGB, type V2, type V3 } from './kit';

const PALE = rgb(206, 207, 204), WHITE = rgb(224, 225, 222), DARK = rgb(44, 47, 50), BLACK = rgb(24, 25, 27);
const L = (col: RGB, x = 0, y = 0, z = 0): Look => ({ col, aux: [x, y, z] });

/** A number 0..1 that goes with n. */
const hash = (n: number) => rng(n * 977 + 13)();

/** Plant on a flat roof: a stair head, chillers in a row, a tank. */
export function plant(k: Kit, ring: V2[], y: number, seed: number, col: RGB = rgb(170, 172, 170)) {
  const r = rng(seed), c: V2 = [ring.reduce((a, p) => a + p[0], 0) / ring.length, ring.reduce((a, p) => a + p[1], 0) / ring.length];
  const f = [...k.faces(ring)].sort((a, b) => b.len - a.len)[0], yaw = Math.atan2(-f.t[1], f.t[0]);
  const at = (i: number, j: number): V2 => [c[0] + f.t[0] * i - f.n[0] * j, c[1] + f.t[1] * i - f.n[1] * j];
  const s = at(-f.len * 0.16, 1.5);
  k.box('metal', s[0], y, s[1], f.len * 0.13, 3.4, f.len * 0.09, yaw, L(col, 1.2, 0));
  k.detail(() => {
    for (let i = 0; i < 4; i++) {
      const q = at(f.len * (0.06 + i * 0.08), -1 + r());
      k.box('metal', q[0], y + 0.3, q[1], f.len * 0.03, 1.5 + r() * 0.5, f.len * 0.035, yaw, L(rgb(188, 190, 188), 0.16, 0));
      k.tube('metal', q[0], q[1], f.len * 0.022, y + 1.8, y + 2.1 + r() * 0.3, L(DARK));
    }
    const m = at(-f.len * 0.16, 1.5);
    k.tube('metal', m[0], m[1], 0.06, y + 3.4, y + 9, L(rgb(190, 60, 50)), 6);
  });
}

/** A glass front in storeys: a band of panel at each floor, panes over it. */
function banded(f: Face, u0: number, u1: number, y0: number, floors: number, fh: number, band: number, glass: RGB, wall: Look, o: { pane?: number; out?: number; use?: 0 | 1 | 2; m?: 'stone' | 'metal' } = {}) {
  const n = Math.max(1, Math.round((u1 - u0) / (o.pane ?? 1.5)));
  for (let i = 0; i < floors; i++) {
    const y = y0 + i * fh;
    f.box(o.m ?? 'metal', u0, u1, y, y + band, 0, o.out ?? 0.12, wall);
    f.glass(u0, u1, y + band, y + fh, 0, { nu: n, nv: 1, col: glass, line: 0.03, use: o.use ?? 0 });
  }
}

/** Is p inside the ring? */
const within = (p: V2, r: V2[]) => {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > p[1] !== r[j][1] > p[1] && p[0] < ((r[j][0] - r[i][0]) * (p[1] - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) c = !c;
  return c;
};

/**
 * 양화로 144: a white frame hung before a dark tower, eight pleated blades in it that swell and shrink by turns
 * before a window wall folded in and out; a glass store below that juts over the lane at its left.
 * Measured from a photograph taken across the road (tools/photo/yanghwa.py): storeys 3.35 m, blades 3.09 m apart,
 * swellings 6.65 m tall, the frame 22.0 to 72.6 m up; u runs from the map's corner, d out of the map's front.
 */
export function waveHotel(k: Kit) {
  const ring: V2[] = [[-294.5, 215.85], [-274.75, 199.75], [-252.35, 228.3], [-269.85, 244.0]];
  const f = new Face(k, [-274.75, 199.75], [-294.5, 215.85]), deep = 32;
  const cream = L(rgb(216, 209, 194), 0, 0), panel = L(rgb(216, 209, 194), 1.6, 1.5), beige = L(rgb(188, 176, 158), 1.6, 1.1), brown = L(rgb(92, 80, 73), 1.6, 1.1), slate = L(rgb(62, 60, 65), 0, 0);
  const at = (a: number, b: number, d0: number, d1: number): V2[] => [f.xz(a, d1), f.xz(b, d1), f.xz(b, d0), f.xz(a, d0)];
  const S0 = -4.8, S1 = 25.6, roof = 17.6, F0 = 23.3, F1 = 71.1, FH = 3.35, IL = -3.3, IR = 23.9;
  // the tower: dark behind the frame, pale stone at its sides; the lifts' slab, set back at its left, sunk panels up it
  const tower = at(-3.6, 24.1, -deep + 4, -1.9);
  for (const g of k.faces(tower)) {
    const front = g.n[0] * f.n[0] + g.n[1] * f.n[1] > 0.9;
    g.rect('stone', 0, g.len, roof, F1 + 1, 0, front ? brown : beige);
    if (front) continue;
    const n = Math.round(g.len / 4.4);
    for (let i = 0; i < 14; i++)
      for (let j = 0; j < n; j++) {
        const h = { u0: (j + 0.32) * (g.len / n), u1: (j + 0.62) * (g.len / n), y0: F0 + 0.9 + i * FH, y1: F0 + 2.7 + i * FH };
        g.glass(h.u0, h.u1, h.y0, h.y1, 0.02, { nu: 1, nv: 1, col: rgb(58, 68, 80), use: 1 });
        k.detail(() => g.frame(h, 0.02, 0.07, 0.07, L(DARK)));
      }
  }
  k.roof('stone', tower, F1 + 1, 1.3, 0.4, beige);
  k.block('metal', at(-11.2, -3.6, -21, -7), 10, 67.7, slate);
  k.cap('conc', at(-11.2, -3.6, -21, -7), 67.72, L(rgb(140, 138, 134)));
  const s = f.part(-11.2, -3.6, -7);
  for (let y = 17.5; y < 66; y += FH) {
    // a sunk panel: its rim stands out of the wall
    s.box('metal', 0, 0.75, y, y + FH, 0, 0.32, slate);
    s.box('metal', 0.75, s.len, y, y + 0.62, 0, 0.32, slate);
  }
  s.box('metal', 0, s.len, 66, 67.7, 0, 0.32, slate);
  // the window wall: at every storey a brown ledge runs in and out, out where a blade is slim and in where it swells
  const c = (i: number) => (i === 0 ? IL - 0.1 : i === 9 ? IR + 0.1 : -0.8 + 3.09 * (i - 1)), at0 = (i: number) => (i % 2 ? 26.5 : 29.8);
  const dep = (i: number, j: number) => ((i + j) % 2 ? -1.55 : -0.62);
  for (let j = 0; j < 14; j++) {
    const y = F0 + j * FH, top = j === 13;
    for (let i = 0; i < 9; i++) {
      const g = new Face(k, f.xz(c(i), dep(i, j)), f.xz(c(i + 1), dep(i + 1, j)));
      // (one half of a bay clear, the other with the blinds down, as they are)
      const shut = hash(i * 7 + j * 31) > 0.62, half = g.len / 2;
      if (top) g.glass(0, g.len, y, F1, -0.2, { nu: 5, nv: 5, col: rgb(58, 52, 58), line: 0.035, use: -1 });
      else {
        g.glass(0, half, y, y + FH, -0.2, { nu: 1, nv: 1, col: rgb(52, 74, 104), line: 0.05, use: 1 });
        g.glass(half, g.len, y, y + FH, -0.2, { nu: 1, nv: 1, col: shut ? rgb(196, 196, 192) : rgb(44, 58, 78), line: 0.05, use: 1 });
      }
      if (j) {
        g.box('stone', -0.12, g.len + 0.12, y - 0.3, y + 0.3, -0.7, 0.2, L(rgb(112, 92, 82)), true);
        k.detail(() => g.box('metal', half - 0.06, half + 0.06, y - 0.06, y + 0.06, 0.2, 0.26, L(DARK)));
      }
    }
  }
  // the frame
  const D0 = -1.9, D1 = 0.8;
  f.box('metal', -3.8, 24.4, 22.0, F0, D0, D1, panel, true);
  f.box('metal', -3.8, 24.4, F1, 72.6, D0, D1, panel, true);
  f.box('metal', -3.8, IL, F0, F1, D0, D1, panel, true);
  f.box('metal', IR, 24.4, F0, F1, D0, D1, panel, true);
  // the blades: a slim pilaster folded down its middle, six swellings on each, every other one half a swelling higher
  for (let i = 0; i <= 9; i++) {
    const side = i === 0 || i === 9, slim = side ? 0.06 : 0.42, wide = side ? 1.1 : 1.32, y0 = at0(i), rows: V3[] = [[F0, slim, 0]];
    for (let q = 0; q < 6; q++) rows.push([y0 + q * 6.65, slim, 0], [y0 + q * 6.65 + 3.4, wide, 1]);
    rows.push([y0 + 6 * 6.65, slim, 0], [F1, slim, 0]);
    const u = side ? (i ? IR : IL) : c(i), seam = L(rgb(178, 171, 157));
    // (the ridge in front, the edges further in where the leaf is wide)
    const edge = (w: number, t: number): number => (side ? 0.45 - w * 0.75 : 0.02 - t * 0.62);
    for (let r = 0; r + 1 < rows.length; r++) {
      const [ya, wa, ta] = rows[r], [yb, wb, tb] = rows[r + 1];
      for (const e of [-1, 1]) {
        if (side && e === (i ? 1 : -1)) continue;
        const R: V3 = f.at(u, ya, 0.52), Q: V3 = f.at(u, yb, 0.52), A: V3 = f.at(u + e * wa, ya, edge(wa, ta)), B: V3 = f.at(u + e * wb, yb, edge(wb, tb));
        // (and its back, seen from the rooms' side and from below)
        const A2: V3 = f.at(u + e * wa, ya, edge(wa, ta) - 0.09), B2: V3 = f.at(u + e * wb, yb, edge(wb, tb) - 0.09), R2: V3 = f.at(u, ya, 0.1), Q2: V3 = f.at(u, yb, 0.1);
        if (e > 0) k.quad('metal', R, A, B, Q, cream), k.quad('metal', A, A2, B2, B, L(rgb(236, 231, 218))), k.quad('metal', A2, R2, Q2, B2, L(rgb(150, 144, 132)));
        else k.quad('metal', A, R, Q, B, cream), k.quad('metal', A2, A, B, B2, L(rgb(236, 231, 218))), k.quad('metal', R2, A2, B2, Q2, L(rgb(150, 144, 132)));
        // the joints between its sheets
        k.detail(() => {
          const n = Math.max(1, Math.round((yb - ya) / 1.1));
          for (let q = 1; q <= n; q++) {
            const t = q / (n + 0.0001), y = ya + (yb - ya) * t, w = wa + (wb - wa) * t, d = edge(wa, ta) + (edge(wb, tb) - edge(wa, ta)) * t;
            k.bar('metal', f.at(u, y, 0.522), f.at(u + e * w, y, d + 0.002), 0.012, 0.02, seam);
          }
        });
      }
    }
  }
  // the floor between: brown piers, dark glass, the hotel's name
  const m = f.part(-3.3, 23.9, -1.2);
  m.glass(0, m.len, roof, 22, 0, { nu: 17, nv: 2, col: rgb(48, 58, 66), use: 2 });
  for (const [a, b] of [[-0.9, 0.05], [8, 9.9], [17.5, 19.25], [26.4, 27.6]]) m.box('stone', a, b, roof, 22, 0, 0.35, brown);
  f.sign('cure', 20, 21.2, 1.3, -0.85, [1, 1, 1], 0.4);
  // the store. (behind its rooms, and the sides the map gives it)
  k.block('stone', at(0.4, 25.4, -deep + 1, -7.4), 0, roof, brown);
  for (const g of k.faces(ring)) {
    if (g.n[0] * f.n[0] + g.n[1] * f.n[1] > 0.9) continue;
    g.rect('metal', 0, g.len, 0, roof, 0, L(rgb(178, 178, 174), 2.2, 2.4));
  }
  k.cap('conc', inset(ring, 0.1), roof, L(rgb(150, 148, 142)));
  const pale = L(rgb(190, 192, 192), 2.2, 2.4), grey = L(rgb(136, 132, 131), 0, 0), wing = at(S0, 0.1, -13, -0.02);
  k.cap('conc', wing, roof, L(rgb(150, 148, 142)));
  k.cap('metal', at(S0, 7.8, -3, 0.2), 3.74, L(rgb(206, 206, 202)), true);
  const left = new Face(k, f.xz(S0, -13), f.xz(S0, 0));
  left.rect('metal', 0, 13, 0, 3.74, 0, L(rgb(168, 166, 162), 1.2, 1.2));
  left.rect('metal', 0, 13, 3.74, 11.48, 0, grey);
  left.glass(0, 13, 11.48, roof, 0, { nu: 7, nv: 3, col: rgb(74, 116, 168), line: 0.03 });
  // grey panels over its left half, seven across and three up, pale joints standing out
  for (const [a, b] of [[3.74, 6.41], [6.41, 9.06], [9.06, 11.48]]) f.box('metal', S0, 7.76, a, b, -0.3, 0.2, grey, true);
  k.detail(() => {
    for (let i = 0; i <= 7; i++) f.box('metal', S0 + i * 1.794 - (i ? 0.05 : 0), S0 + i * 1.794 + 0.05, 3.74, 11.48, 0.2, 0.27, L(rgb(196, 194, 190)));
    for (const y of [3.76, 6.41, 9.06, 11.44]) f.box('metal', S0, 7.76, y - 0.03, y + 0.03, 0.2, 0.24, L(rgb(196, 194, 190)));
  });
  // under them, a step back: a grey wall with a door, a bright shop, a tall screen, a dark entrance, a white pier
  const g0 = f.part(S0, 7.9, -1);
  const stone = L(rgb(150, 147, 142), 1.2, 1.24), door = { u0: 1.0, u1: 1.9, y0: 0.1, y1: 2.35 };
  g0.wall('stone', 0, 2.1, 0, 3.74, [door], stone);
  g0.reveal('stone', door, 0.25, stone);
  g0.rect('metal', door.u0, door.u1, door.y0, door.y1, -0.25, L(rgb(84, 34, 30)));
  k.detail(() => {
    g0.box('metal', door.u1 - 0.16, door.u1 - 0.1, 0.9, 1.4, -0.25, -0.18, L(rgb(190, 190, 186)));
    g0.box('metal', 2.25, 2.6, 1.5, 1.75, 0, 0.03, L(rgb(70, 50, 44)));
  });
  g0.sign('skin', 1.1, 3.35, 0.5, 0.1);
  fitOut(k, g0, 2.1, 8.0, 0.1, 3.7, 0, ['clothes'], 1, rgb(228, 206, 140));
  g0.box('metal', 8.0, 9.75, 0, 3.74, -0.3, 0.5, L(BLACK));
  g0.pic('ad_face3', 8.1, 9.65, 0.5, 3.55, 0.51, 0.7, 0, 'sign');
  fitOut(k, g0, 9.75, 12.65, 0.1, 3.7, 0, ['lobby'], 2);
  f.box('conc', 7.85, 9.4, 0, 3.74, -1, 0.05, L(rgb(214, 212, 206)));
  // clear glass in a black grid to the right of them and over them
  const X = (a: number, b: number, y0: number, y1: number, p: { col: RGB; nv?: number; use?: number }) => f.glass(a, b, y0, y1, 0, { nu: Math.max(1, Math.round((b - a) / 1.85)), nv: p.nv ?? 1, col: p.col, line: 0.03, use: p.use ?? -1 });
  fitOut(k, f, 9.4, S1, 0.1, 3.74, 0, ['shoes', 'beauty', 'clothes'], 1);
  X(7.76, S1, 4.7, 6.3, { col: rgb(104, 106, 104) });
  f.box('metal', 9.4, S1, 3.74, 4.7, -0.25, 0.02, L(rgb(58, 58, 60)));
  f.box('metal', 7.76, 9.4, 3.74, 4.7, -0.25, 0.02, L(rgb(58, 58, 60)));
  fitOut(k, f, 7.76, S1, 6.3, 9.0, 0, ['shoes', 'clothes'], 3);
  f.box('lamp', 7.76, S1, 9.0, 9.18, -0.2, 0.03, L(rgb(206, 208, 206)));
  X(7.76, S1, 9.18, 11.95, { col: rgb(112, 114, 112), nv: 2 });
  X(S0, 0.2, 11.48, roof, { col: rgb(74, 116, 168), nv: 3 });
  X(0.2, 5.8, 11.48, roof, { col: rgb(196, 190, 190), nv: 3 });
  fitOut(k, f, 5.8, S1, 11.95, 15.2, 0, ['office', 'lobby'], 4, rgb(226, 206, 150));
  X(5.8, S1, 15.2, roof, { col: rgb(66, 78, 90), use: 1 });
  k.detail(() => {
    for (let u = S0; u < S1 + 0.1; u += 1.79) f.box('metal', u - 0.045, u + 0.045, u < 7.7 ? 11.48 : u < 9.3 ? 3.74 : 0.1, 18.8, 0, 0.14, L(BLACK));
    for (const y of [2.18, 4.7, 6.3, 8.0, 9.6, 11.95, 13.7, 15.2, roof]) f.box('metal', y > 11 ? S0 : y < 3 ? 9.4 : 7.76, S1, y - 0.04, y + 0.04, 0, 0.12, L(BLACK));
    f.glass(S0, S1, roof, 18.75, 0, { nu: 17, nv: 1, col: rgb(150, 172, 184), line: 0.02, dark: false, use: -1 });
    f.box('metal', S0, S1, 18.75, 18.83, -0.04, 0.1, L(BLACK));
    // two runs of light inside the third floor
    f.box('lamp', 6.2, S1 - 1.2, 14.4, 14.55, -0.5, -0.4, L(rgb(244, 220, 140)));
    f.box('lamp', 6.2, S1 - 1.2, 14.9, 15.0, -0.5, -0.4, L(rgb(244, 220, 140)));
  });
  f.sign('tien', 10.6, 17.95, 1.75, 0.2, [1, 1, 1], 0.9);
  f.sign('shoes', 17.4, 5.5, 1.2, 0.2, [1, 1, 1], 0.7);
  f.box('metal', 16.4, 19.3, 0.2, 3.7, 0.02, 0.4, L(BLACK));
  f.pic('ad_face2', 16.55, 19.15, 0.45, 3.5, 0.41, 0.8, 0, 'sign');
  // the low wing over the lane at its left: a white wall on a lit café, blue glass above
  const low = at(-10.3, S0, -13, -3), w = f.part(-10.3, S0, -3), end = new Face(k, f.xz(-10.3, -13), f.xz(-10.3, -3));
  fitOut(k, w, 0.9, 5.4, 0.1, 2.4, -0.9, ['cafe'], 1, rgb(214, 190, 96));
  w.box('conc', 0, 0.9, 0, 2.4, -1, 0, L(rgb(176, 178, 178)));
  w.rect('conc', 0, 5.5, 2.4, 10.7, 0, pale);
  k.cap('conc', at(-10.3, S0, -4, -3), 2.4, L(rgb(196, 198, 198)), true);
  w.glass(0, 5.5, 10.7, 16.9, 0, { nu: 4, nv: 3, col: rgb(74, 108, 150), line: 0.03 });
  end.rect('conc', 0, 10, 0, 10.7, 0, pale);
  end.glass(0, 10, 10.7, 16.9, 0, { nu: 6, nv: 3, col: rgb(74, 108, 150), line: 0.03 });
  k.cap('conc', low, 16.9, L(rgb(150, 148, 142)));
  plant(k, at(6, 19, -24, -10), F1 - 0.4, 144);
}

/** 양화로 140: two glass boxes on a clear store, the upper one shifted; pale fins, a white edge every other floor. */
export function yanghwa140(k: Kit) {
  const A: V2 = [-299.2, 219.45], B: V2 = [-286.95, 232.15], C: V2 = [-293.65, 238.55], D: V2 = [-278.35, 254.35], E: V2 = [-300.45, 275.5], F: V2 = [-328.05, 247.0];
  const ring = [A, B, C, D, E, F], glass = rgb(92, 122, 146), edge = L(WHITE);
  // the store: a rounded glass corner under a thin white brow, a dark gap over it
  const r = outward(ring), fi = r.findIndex((p) => p === F);
  const round = (p: V2, a: V2, b: V2, R: number, n: number): V2[] => {
    const u = [(a[0] - p[0]) / Math.hypot(a[0] - p[0], a[1] - p[1]), (a[1] - p[1]) / Math.hypot(a[0] - p[0], a[1] - p[1])], v = [(b[0] - p[0]) / Math.hypot(b[0] - p[0], b[1] - p[1]), (b[1] - p[1]) / Math.hypot(b[0] - p[0], b[1] - p[1])];
    return Array.from({ length: n + 1 }, (_, i) => {
      const t = i / n, s = 1 - t;
      return [p[0] + u[0] * R * s * s + v[0] * R * t * t, p[1] + u[1] * R * s * s + v[1] * R * t * t] as V2;
    });
  };
  const prev = r[(fi + r.length - 1) % r.length], next = r[(fi + 1) % r.length];
  const base = r.flatMap((p, i) => (i === fi ? round(p, prev, next, 7, 8) : [p]));
  const store = inset(base, 1.6);
  k.faces(store).forEach((f) => {
    const mid = f.xz(f.len / 2), front = Math.hypot(mid[0] - F[0], mid[1] - F[1]) < 34;
    if (!front) return f.rect('metal', 0, f.len, 0, 6.6, 0, L(PALE, 1.5, 3));
    if (f.len < 3) return f.pane(0, f.len, 0.1, 6.6, 0, 0.04, 1);
    // white piers at the far ends, clear panes between
    const far = Math.hypot(f.a[0] - F[0], f.a[1] - F[1]) > Math.hypot(f.b[0] - F[0], f.b[1] - F[1]) ? 0 : 1;
    const a = far === 0 ? 4 : 0, b = far === 1 ? f.len - 4 : f.len;
    f.rect('metal', far ? b : 0, far ? f.len : a, 0, 6.6, 0, L(WHITE));
    f.pane(a, b, 0.1, 6.6, 0, 0.04, 1);
    k.detail(() => {
      const n = Math.round((b - a) / 3.4);
      for (let i = 0; i <= n; i++) f.box('metal', a + ((b - a) * i) / n - 0.03, a + ((b - a) * i) / n + 0.03, 0, 6.6, 0, 0.12, L(BLACK));
    });
  });
  oakStore(k, F, A, E, 1.62, 6.58, 34, 34);
  // (the pavement falls away to the corner: granite steps round it, the ground hides those it reaches)
  {
    const m: V2 = [(A[0] + E[0]) / 2 - F[0], (A[1] + E[1]) / 2 - F[1]], l = Math.hypot(...m), c: V2 = [F[0] + (m[0] / l) * 4.6, F[1] + (m[1] / l) * 4.6];
    for (let i = 0; i < 10; i++) k.block('stone', Array.from({ length: 24 }, (_, q) => [c[0] + Math.cos(q * 0.2618) * (4.3 + i * 0.36), c[1] + Math.sin(q * 0.2618) * (4.3 + i * 0.36)] as V2), -0.18 - i * 0.16, -0.02 - i * 0.16, L(rgb(168, 166, 160), 1.2, 0), true);
  }
  k.block('metal', inset(base, 1.1), 6.6, 7.3, edge, true);
  k.block('metal', inset(base, 1.9), 7.3, 8.5, L(BLACK, 0.12, 0));
  // the lower box: a notch at the corner, fins, a white slab edge every other floor
  const box = (pts: V2[], y0: number, floors: number, fh: number, fins: boolean, tint: RGB) => {
    const h = floors * fh, i = inset(pts, 0.5);
    for (const f of k.faces(i)) {
      const n = Math.max(1, Math.round(f.len / 1.3));
      f.glass(0, f.len, y0, y0 + h, 0, { nu: n, nv: floors * 2, col: tint, line: 0.025, dark: !fins });
      if (fins && f.len > 6)
        k.detail(() => {
          for (let j = 0; j <= n; j++) f.box('metal', (f.len * j) / n - 0.05, (f.len * j) / n + 0.05, y0, y0 + h, 0.05, 0.42, L(rgb(196, 200, 203)));
        });
    }
    for (let j = 0; j <= floors; j += 2) k.block('metal', pts, y0 + j * fh - (j ? 0.32 : 0.6), y0 + j * fh + 0.32, edge, true);
  };
  const lower = r.flatMap((p, i) => {
    if (i !== fi) return [p];
    // the corner bay set back three metres
    const s = (q: V2, d: number): V2 => {
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      return [((q[0] - p[0]) / l) * d, ((q[1] - p[1]) / l) * d];
    };
    const a = s(prev, 5), b = s(next, 5);
    return [[p[0] + a[0], p[1] + a[1]], [p[0] + (a[0] + b[0]) * 0.62, p[1] + (a[1] + b[1]) * 0.62], [p[0] + b[0], p[1] + b[1]]] as V2[];
  });
  box(lower, 9.1, 6, 3.8, true, glass);
  // a floor set back under the upper box
  k.block('metal', inset(ring, 2.6), 32.2, 32.6, L(DARK));
  for (const f of k.faces(inset(ring, 2.6))) f.glass(0, f.len, 32.6, 36.2, 0, { nu: Math.max(1, Math.round(f.len / 1.5)), nv: 1, col: rgb(60, 74, 86) });
  // the upper box, moved over towards 양화로 and out past the wall below
  const nx = (A[0] - F[0]) / 40, nz = (A[1] - F[1]) / 40;
  const up = [A, B, D, E, F].map(([x, z]) => [x + nx * 1.4 - (z - F[1] > 20 ? 1.0 : 0), z + nz * 1.4] as V2);
  box(up, 36.8, 6, 3.7, false, rgb(142, 166, 184));
  k.block('metal', inset(up, 0.2), 59, 60.4, L(PALE, 2.6, 0));
  k.roof('metal', inset(up, 0.2), 60.4, 1.2, 0.4, L(PALE));
  plant(k, inset(up, 6), 59.2, 140);
}

/**
 * The red mesh wrap on 양화로 with the big screen: three glass shop floors, rounded corners, a crown with holes let
 * into it. Heights measured on the same photograph as waveHotel's (tools/photo/yanghwa.py).
 */
export function redWrap(k: Kit) {
  const ring: V2[] = [[-231.7, 182.1], [-254.15, 203.05], [-266.4, 190.0], [-266.1, 188.45], [-246.55, 169.9], [-243.25, 169.8]];
  const red = rgb(176, 30, 34), H = 33.3, base = 11.3;
  const front = new Face(k, [-246.55, 169.9], [-266.1, 188.45]);
  // the beige body behind it
  const body = inset(ring, 0.7);
  k.ring('stone', body, base, 27.5, L(rgb(196, 184, 164), 1.2, 0.8));
  k.roof('stone', body, 27.5, 0.9, 0.35, L(rgb(196, 184, 164)));
  for (const f of k.faces(body)) {
    if (f.len < 12) continue;
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < Math.floor(f.len / 5); j++) {
        const h = { u0: 2 + j * 5, u1: 3.5 + j * 5, y0: base + 1.4 + i * 4, y1: base + 3.2 + i * 4 };
        f.glass(h.u0, h.u1, h.y0, h.y1, 0.02, { nu: 1, nv: 1, col: rgb(48, 56, 64), use: 0 });
        k.detail(() => f.frame(h, 0.02, 0.07, 0.08, L(DARK)));
      }
  }
  // shop floors
  for (const f of k.faces(inset(ring, 1.0))) {
    if (f.n[0] * front.n[0] + f.n[1] * front.n[1] < 0.2) {
      f.rect('stone', 0, f.len, 0, base, 0, L(rgb(196, 184, 164), 1.2, 0.8));
      continue;
    }
    fitOut(k, f, 0, f.len, 0.15, 3.2, 0, ['cafe', 'shoes', 'clothes', 'bank'], 1);
    fitOut(k, f, 0, f.len, 4.55, 7.25, 0, ['shoes', 'clothes'], 2);
    fitOut(k, f, 0, f.len, 8.7, base, 0, ['office', 'bank'], 5);
    for (const [a, b] of [[3.2, 4.55], [7.25, 8.7]]) f.box('metal', 0, f.len, a, b, 0, 0.2, L(rgb(38, 42, 50), 2.6, 0));
    k.detail(() => {
      const n = Math.max(1, Math.round(f.len / 2.6));
      for (let i = 0; i <= n; i++) f.box('metal', (f.len * i) / n - 0.05, (f.len * i) / n + 0.05, 0, base, 0, 0.14, L(BLACK));
    });
  }
  // the wrap: the front, both rounded corners, and on the sides stepping up to the top only
  const path: V2[] = [];
  const arc = (c: V2, a0: number, a1: number, r: number) => {
    for (let i = 0; i <= 8; i++) path.push([c[0] + Math.cos(a0 + ((a1 - a0) * i) / 8) * r, c[1] + Math.sin(a0 + ((a1 - a0) * i) / 8) * r]);
  };
  const R = 2.6, out = 0.5, t = front.t, n = front.n;
  const A: V2 = [front.a[0] + t[0] * R + n[0] * (out - R), front.a[1] + t[1] * R + n[1] * (out - R)], B: V2 = [front.b[0] - t[0] * R + n[0] * (out - R), front.b[1] - t[1] * R + n[1] * (out - R)];
  const ang = Math.atan2(n[1], n[0]);
  path.push([A[0] - n[0] * 15 - t[0] * R, A[1] - n[1] * 15 - t[1] * R]);
  arc(A, ang + Math.PI / 2, ang, R);
  arc(B, ang, ang - Math.PI / 2, R);
  path.push([B[0] - n[0] * 15 + t[0] * R, B[1] - n[1] * 15 + t[1] * R]);
  let s = 0;
  for (let i = 0; i + 1 < path.length; i++) {
    const f = new Face(k, path[i], path[i + 1]);
    const side = i === 0 || i === path.length - 2, y0 = side ? 21.5 : base;
    f.rect('metal', 0, f.len, y0, 26.8, 0, L(red, 0.62, 0.42), s);
    f.rect('metal', 0, f.len, 26.8, H - 0.5, 0, L(red, 0.62, 0.42, 1), s);
    // (every other row of its plates is solid, so the crown reads red with the sky let through)
    for (let y = 27.1; y < H - 0.6; y += 0.84) f.rect('metal', 0, f.len, y, y + 0.44, 0.015, L(red, 0.62, 0.42), s);
    f.box('metal', 0, f.len, H - 0.5, H, -0.25, 0.05, L(shade(red, 0.8)), true);
    f.box('metal', 0, f.len, y0 - 0.25, y0, -0.7, 0.05, L(shade(red, 0.55)), true);
    s += f.len;
  }
  k.detail(() => {
    // the frame that carries it, seen through the crown
    for (let i = 0; i <= 9; i++) front.box('metal', (front.len * i) / 9 - 0.07, (front.len * i) / 9 + 0.07, 26.8, H - 0.3, -0.4, -0.2, L(shade(red, 0.6)), true);
  });
  // the screen, the shop's own band and its neighbours'
  front.box('metal', front.len * 0.5, front.len * 0.94, base + 0.7, base + 17.6, 0.45, 0.95, L(BLACK));
  front.sign('ad_drink', front.len * 0.72, base + 9.15, 16.1, 0.98, [1, 1, 1], 0.9);
  // (from the far end: two small shops, the sport shop's long white band, the bank)
  const strip = (a: number, b: number, c: RGB, d = 0.5) => front.box('metal', front.len * a, front.len * b, 3.16, 4.55, 0.1, d, L(c), true);
  strip(0.79, 0.985, rgb(30, 48, 96));
  front.sign('bank', front.len * 0.885, 3.86, 1.1, 0.53);
  strip(0.28, 0.775, rgb(206, 208, 208), 0.6);
  front.sign('sport', front.len * 0.53, 3.86, 1.25, 0.63, rgb(40, 42, 46), 0.4);
  strip(0.13, 0.27, rgb(116, 92, 96));
  strip(0.005, 0.12, rgb(140, 112, 114));
  front.sign('skin', front.len * 0.065, 3.86, 0.7, 0.53);
  // the bright window of the second floor, two tall pictures in it
  front.box('lamp', front.len * 0.3, front.len * 0.74, 7.1, 7.22, -1, -0.9, L(rgb(240, 226, 170)));
  front.sign('dental', front.len * 0.45, base - 0.45, 0.8, 0.62);
  front.sign('eye', front.len * 0.72, base - 0.45, 0.8, 0.62);
}

/** 양화로 156: blue glass in pale stone bands, round bays at its north end, gardens on the stepped top, a gable with a round window. */
export function palace156(k: Kit) {
  const ring: V2[] = [[-167.25, 99.3], [-145.55, 122.65], [-182.5, 158.45], [-195.7, 163.2], [-209.85, 147.95], [-205.8, 133.55], [-174.3, 104.1]];
  const stone = rgb(206, 190, 176), blue = rgb(70, 118, 158), S = L(stone, 1.3, 0.9), fh = 3.7;
  const r = outward(ring);
  // four commercial floors on heavy piers
  for (const f of k.faces(r)) {
    const n = Math.max(1, Math.round(f.len / 6)), w = f.len / n;
    const holes = Array.from({ length: n }, (_, i) => [{ u0: i * w + 0.8, u1: (i + 1) * w - 0.8, y0: 0, y1: 4.6 }, ...[0, 1, 2].map((j) => ({ u0: i * w + 0.8, u1: (i + 1) * w - 0.8, y0: 6 + j * 3.7, y1: 8.5 + j * 3.7 }))]).flat();
    f.wall('stone', 0, f.len, 0, 17, holes, S);
    for (const h of holes) {
      f.reveal('stone', h, 0.5, S);
      if (h.y0 === 0) fitOut(k, f, h.u0, h.u1, 0.05, h.y1, -0.5, ['cafe', 'beauty', 'market', 'bakery'], Math.round(h.u0));
      else f.glass(h.u0, h.u1, h.y0, h.y1, -0.5, { nu: 3, nv: 1, col: rgb(74, 96, 116), use: 2 });
    }
    f.box('stone', 0, f.len, 16.4, 17.1, 0, 0.5, S);
  }
  // the body, storey by storey: each a band of stone and one of glass; the upper ones step back
  // from both ends of the front and leave gardens
  const front = [...k.faces(r)].sort((a, b) => b.len - a.len).find((f) => f.n[0] < 0 && f.n[1] < 0)!;
  const cut = (d0: number, d1: number): V2[] => {
    // the ring kept between two lines square to the front
    let p = r;
    for (const [d, s] of [[d0, 1], [front.len - d1, -1]] as const) {
      const side = (q: V2) => ((q[0] - front.a[0]) * front.t[0] + (q[1] - front.a[1]) * front.t[1] - d) * s;
      const o: V2[] = [];
      for (let i = 0; i < p.length; i++) {
        const a = p[i], b = p[(i + 1) % p.length], x = side(a), y = side(b);
        if (x >= 0) o.push(a);
        if (x >= 0 !== y >= 0) o.push([a[0] + ((b[0] - a[0]) * x) / (x - y), a[1] + ((b[1] - a[1]) * x) / (x - y)]);
      }
      p = o;
    }
    return p;
  };
  const floors = 14;
  let was = r;
  for (let i = 0; i < floors; i++) {
    const y = 17 + i * fh, up = Math.max(0, i - 8);
    const p = up ? cut(up * 1.6 - 1, -6 + up * 5) : r;
    if (up) {
      k.cap('conc', was, y + 0.02, L(rgb(132, 128, 118)));
      k.detail(() => {
        const g = new Face(k, front.xz(front.len + 6 - (up - 1) * 5, 0), front.xz(front.len + 6 - up * 5, 0));
        for (let j = 0; j < 4; j++) {
          const q = g.xz(1.2 + j * 0.2, -1.6 - j * 4.2);
          if (within(q, was)) k.shrub(q[0], y, q[1], 1.3 + ((j * 7 + i) % 3) * 0.35, i * 31 + j);
        }
      });
    }
    was = p;
    for (const f of k.faces(p)) {
      const n = Math.max(1, Math.round(f.len / 1.5));
      f.box('stone', 0, f.len, y, y + 1.55, 0, 0.14, S);
      f.glass(0, f.len, y + 1.55, y + fh, -0.02, { nu: n, nv: 1, col: blue, line: 0.025, dark: false, use: 1 });
      // round bays up the north half of the front
      if (f.n[0] * front.n[0] + f.n[1] * front.n[1] > 0.99 && f.len > 12) {
        const from = front.len * 0.42 - ((f.a[0] - front.a[0]) * front.t[0] + (f.a[1] - front.a[1]) * front.t[1]);
        for (let u = Math.max(1, from); u + 5.4 < f.len - 0.5; u += 6.2) {
          const N = 6, w = 5.4, d = 1.5;
          const q = Array.from({ length: N + 1 }, (_, j) => f.xz(u + (w * j) / N, Math.sin((Math.PI * j) / N) * d + 0.1));
          for (let j = 0; j < N; j++) {
            const b = new Face(k, q[j], q[j + 1]);
            b.rect('stone', 0, b.len, y, y + 1.55, 0.05, S);
            b.glass(0, b.len, y + 1.55, y + fh, 0, { nu: 1, nv: 1, col: blue, line: 0.03, dark: false, use: 1 });
          }
          k.cap('stone', q, y + 1.55, S);
          k.cap('stone', q, y, S, true);
        }
      }
    }
  }
  const top = 17 + floors * fh;
  k.ring('stone', was, top, top + 1.1, S);
  k.roof('stone', was, top + 1.1, 1.0, 0.4, S);
  // the gable over the south end of the front, a round window in it
  const g0 = front.len * 0.16, g1 = front.len * 0.46, gm = (g0 + g1) / 2, y0 = 17 + 9 * fh, y1 = top + 6.5;
  const P = (u: number, y: number, d: number): V3 => front.at(u, y, d);
  for (const [d, flip] of [[0.5, false], [-1.2, true]] as const) {
    const q = [P(g0, y0, d), P(g1, y0, d), P(g1, top + 1, d), P(gm, y1, d), P(g0, top + 1, d)];
    if (flip) q.reverse();
    for (let i = 1; i + 1 < q.length; i++) k.tri('stone', q[0], q[i], q[i + 1], S);
  }
  k.quad('stone', P(g0, y0, -1.2), P(g0, y0, 0.5), P(g0, top + 1, 0.5), P(g0, top + 1, -1.2), S);
  k.quad('stone', P(g1, y0, 0.5), P(g1, y0, -1.2), P(g1, top + 1, -1.2), P(g1, top + 1, 0.5), S);
  k.quad('stone', P(g0, top + 1, 0.5), P(gm, y1, 0.5), P(gm, y1, -1.2), P(g0, top + 1, -1.2), S);
  k.quad('stone', P(gm, y1, 0.5), P(g1, top + 1, 0.5), P(g1, top + 1, -1.2), P(gm, y1, -1.2), S);
  const cy = top - 1.2, R = 2.3;
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2, b = ((i + 1) / 24) * Math.PI * 2;
    k.tri('metal', P(gm, cy, 0.53), P(gm + Math.cos(a) * R, cy + Math.sin(a) * R, 0.53), P(gm + Math.cos(b) * R, cy + Math.sin(b) * R, 0.53), L(rgb(38, 44, 52)));
    const e = (x: number, q: number, d: number) => P(gm + Math.cos(x) * q, cy + Math.sin(x) * q, d);
    k.quad('stone', e(a, R + 0.45, 0.72), e(b, R + 0.45, 0.72), e(b, R, 0.72), e(a, R, 0.72), L(shade(stone, 1.08)));
    k.quad('stone', e(b, R + 0.45, 0.5), e(b, R + 0.45, 0.72), e(a, R + 0.45, 0.72), e(a, R + 0.45, 0.5), S);
  }
  // blue bands across the gable below the window
  for (let i = 9; i < 12; i++) front.glass(g0 + 0.8, g1 - 0.8, 17 + i * fh + 1.55, 17 + (i + 1) * fh, 0.52, { nu: 6, nv: 1, col: blue, dark: false, use: 1 });
  front.sign('lz', gm, 18.4, 1.2, 0.3, [1, 1, 1], 0.3);
  front.sign('eye', front.len * 0.7, 9.7, 0.8, 0.12);
  front.sign('oriental', front.len * 0.3, 13.4, 0.8, 0.12);
  plant(k, inset(was, 5), top + 0.1, 156);
}

/**
 * The metal-clad building on 양화로 beside 양화로 140, as it stood in January 2024. Its plan and heights were
 * solved together from one photograph (tools/photo/metal.py): a panelled front 22 m long and 9.0 to 20.9 m up,
 * hung over the shops; behind it a taller sheet, 23.9 m, sweeping out to a sharp edge at the right.
 */
export function metalCorner(k: Kit) {
  const ring: V2[] = [[-327.75, 272.55], [-331.75, 276.05], [-338.0, 275.65], [-347.95, 284.2], [-358.85, 273.3], [-347.65, 263.45], [-335.65, 263.45]];
  // (u along 양화로 from the plot's near corner, d towards the road)
  const f = new Face(k, [-335.65, 263.45], [-351.15, 276.09]), at = (u: number, d: number): V2 => f.xz(u, d);
  const skin = rgb(190, 192, 194), P = L(skin, 0.55, 1.1), edge = L(shade(skin, 1.08)), under = L(shade(skin, 0.55), 1.2, 1.2), B = 9, H1 = 20.9, H2 = 23.9;
  /** A sheet of panels along a line of points (u, d), its outside towards the road. */
  const sheet = (p: V2[], y0: number, y1: number, look: Look, holes?: (s: number) => Hole[]) => {
    let s = 0;
    for (let i = 0; i + 1 < p.length; i++) {
      const w = new Face(k, at(...p[i]), at(...p[i + 1]));
      if (holes) w.wall('metal', 0, w.len, y0, y1, holes(s), look);
      else w.rect('metal', 0, w.len, y0, y1, 0, look, s);
      s += w.len;
    }
  };
  const bent = (a: V2, m: V2, b: V2, n: number): V2[] => Array.from({ length: n + 1 }, (_, i) => {
    // (through the middle point)
    const t = i / n, q: V2 = [2 * m[0] - (a[0] + b[0]) / 2, 2 * m[1] - (a[1] + b[1]) / 2];
    return [a[0] * (1 - t) ** 2 + 2 * q[0] * t * (1 - t) + b[0] * t * t, a[1] * (1 - t) ** 2 + 2 * q[1] * t * (1 - t) + b[1] * t * t];
  });
  const plan = (p: V2[]) => p.map((q) => at(...q));
  // the front: bowed a little, its great window eight panes across
  const front = bent([-2.6, 6.5], [8.6, 7.1], [19.1, 5.95], 11), win = { u0: 4.3, u1: 16.05, y0: 10.85, y1: 19.12 };
  for (let i = 0; i + 1 < front.length; i++) {
    const w = new Face(k, at(...front[i]), at(...front[i + 1])), a = front[i][0], b = front[i + 1][0], g = w.len / (b - a), u0 = Math.max(0, (win.u0 - a) * g), u1 = Math.min(w.len, (win.u1 - a) * g);
    if (u1 > u0) {
      const h = { u0, u1, y0: win.y0, y1: win.y1 };
      w.wall('metal', 0, w.len, B, H1, [h], P);
      const n = Math.max(1, Math.round((u1 - u0) / 1.47));
      w.glass(u0, u1, h.y0, h.y1, -0.22, { nu: n, nv: 8, col: rgb(66, 116, 128), line: 0.012, dark: false, use: 0 });
      k.quad('metal', w.at(u0, h.y0, 0), w.at(u1, h.y0, 0), w.at(u1, h.y0, -0.22), w.at(u0, h.y0, -0.22), edge);
      k.quad('metal', w.at(u0, h.y1, -0.22), w.at(u1, h.y1, -0.22), w.at(u1, h.y1, 0), w.at(u0, h.y1, 0), under);
      if (a < win.u0) k.quad('metal', w.at(u0, h.y0, 0), w.at(u0, h.y0, -0.22), w.at(u0, h.y1, -0.22), w.at(u0, h.y1, 0), edge);
      if (b > win.u1) k.quad('metal', w.at(u1, h.y0, -0.22), w.at(u1, h.y0, 0), w.at(u1, h.y1, 0), w.at(u1, h.y1, -0.22), edge);
      k.detail(() => {
        for (let q = 0; q <= n; q++) w.box('metal', u0 + ((u1 - u0) * q) / n - 0.045, u0 + ((u1 - u0) * q) / n + 0.045, h.y0, h.y1, -0.22, -0.13, edge);
      });
    } else w.rect('metal', 0, w.len, B, H1, 0, P, a);
    w.box('metal', 0, w.len, H1, H1 + 0.12, -0.5, 0.05, edge);
  }
  const body: V2[] = [...front, [19.1, 3.2], [9.6, 3.2], [9.6, -8], [4.9, -12], [-0.4, -12], [-2.6, 0]];
  sheet([[-2.6, 0], [-2.6, 6.5]], B, H1, P);
  sheet([[19.1, 5.95], [19.1, 3.2]], B, H1, P);
  sheet([[9.6, -8], [4.9, -12], [-0.4, -12], [-0.4, 0], [-2.6, 0]], B, H1, L(shade(skin, 0.94), 0.55, 1.1));
  k.cap('conc', plan(body), H1 - 0.5, L(rgb(122, 122, 118)));
  k.cap('metal', plan(body), B, under, true);
  // the sheet behind: from the roof it sweeps out over the way in, thin at its edge
  const blade = bent([11.4, 3.4], [18.6, 5.85], [25.3, 8.45], 9), slit: Hole = { u0: 0, u1: 0, y0: 10.8, y1: 19.4 };
  for (let i = 0; i + 1 < blade.length; i++) {
    const w = new Face(k, at(...blade[i]), at(...blade[i + 1])), a = blade[i][0], b = blade[i + 1][0];
    // (a tall dark window in the fold between the two)
    const on = a > 18.9 && a < 20.3;
    if (on) {
      const h = { ...slit, u0: 0.12, u1: w.len };
      w.wall('metal', 0, w.len, B, H2, [h], P);
      w.reveal('metal', h, 0.3, under);
      w.glass(h.u0, h.u1, h.y0, h.y1, -0.3, { nu: 1, nv: 8, col: rgb(38, 54, 58), line: 0.03 });
    } else w.rect('metal', 0, w.len, b < 19.1 ? H1 - 0.6 : B, H2, 0, P, a);
    // its back, and the edge along its top
    k.quad('metal', w.at(w.len, B, -0.45), w.at(0, B, -0.45), w.at(0, H2, -0.45), w.at(w.len, H2, -0.45), P);
    k.quad('metal', w.at(0, H2, 0), w.at(w.len, H2, 0), w.at(w.len, H2, -0.45), w.at(0, H2, -0.45), edge);
  }
  const tip = blade[blade.length - 1];
  sheet([tip, [25.15, 8.0]], B, H2, edge);
  // behind the edge a deep fold with a strip of glass, then the side wall running back
  const Q: V2 = [24.5, 4.2], R: V2 = [23.2, -6.4], fold = new Face(k, at(24.0, 7.4), at(23.75, 4.2));
  fold.rect('metal', 0, fold.len, B, H2 - 0.4, 0, under);
  fold.glass(fold.len * 0.35, fold.len * 0.8, 10.6, 20.6, 0.03, { nu: 1, nv: 9, col: rgb(50, 88, 92), line: 0.03 });
  sheet([[23.75, 4.2], Q], B, H2, edge);
  const side = new Face(k, at(...Q), at(...R)), hs: Hole = { u0: 0.95, u1: 1.6, y0: 10.9, y1: 20.4 };
  side.wall('metal', 0, side.len, B, H2, [hs], P);
  side.reveal('metal', hs, 0.18, under);
  side.glass(hs.u0, hs.u1, hs.y0, hs.y1, -0.18, { nu: 1, nv: 9, col: rgb(60, 112, 118), line: 0.03 });
  k.detail(() => {
    for (let i = 0; i < 4; i++) side.box('metal', 3.6, 3.8, 12.4 + i * 2.6, 12.6 + i * 2.6, 0, 0.1, L(DARK));
  });
  const tall: V2[] = [...blade.filter((_, i) => i % 3 === 0), [24.0, 7.4], [23.75, 4.2], Q, R, [22.6, -8.3], [9.6, -8], [9.6, 3.2]];
  sheet([R, [22.6, -8.3], [9.6, -8], [9.6, 3.2], [11.4, 3.4]], B, H2, L(shade(skin, 0.94), 0.55, 1.1));
  k.cap('conc', plan(tall), H2 - 0.7, L(rgb(122, 122, 118)));
  k.cap('metal', plan(tall), B, under, true);
  // the shops under it: ground floor, two more in dark stone and glass
  const low = inset(ring, 0.5), dark = L(rgb(58, 56, 56), 1.1, 0.6);
  for (const g of k.faces(low)) {
    const street = g.n[0] * f.n[0] + g.n[1] * f.n[1] > 0.5, n = Math.max(1, Math.round(g.len / 3.6)), w = g.len / n;
    if (!street) {
      g.rect('stone', 0, g.len, 0, B, 0, dark);
      continue;
    }
    const holes: Hole[] = [];
    for (let j = 0; j < n; j++) holes.push({ u0: j * w + 0.3, u1: (j + 1) * w - 0.3, y0: 0.12, y1: 3.05 }, { u0: j * w + 0.55, u1: (j + 1) * w - 0.55, y0: 4.25, y1: 6.25 }, { u0: j * w + 0.55, u1: (j + 1) * w - 0.55, y0: 6.95, y1: 8.7 });
    g.wall('stone', 0, g.len, 0, B, holes, dark);
    for (const [i, h] of holes.entries()) {
      g.reveal('stone', h, 0.25, dark);
      fitOut(k, g, h.u0, h.u1, h.y0, h.y1, -0.25, i % 3 ? ['cafe', 'office', 'clothes'] : ['beauty', 'bakery', 'clothes', 'cafe'], i + Math.round(g.len));
      k.detail(() => g.frame(h, -0.25, 0.06, 0.1, L(BLACK), { u: [(h.u0 + h.u1) / 2] }));
      if (i % 3 === 0) g.box('metal', h.u0 - 0.1, h.u1 + 0.1, 3.08, 3.95, 0, 0.35, L([rgb(158, 34, 56), rgb(30, 30, 33), rgb(44, 40, 38), rgb(30, 30, 33)][(i / 3) % 4]), true);
    }
  }
  const nw = new Face(k, at(9.3, 7.1), at(24.2, 6.5)), ne = new Face(k, at(0, -0.5), at(9.3, 7.1));
  ne.sign('mwo', 2.2, 3.5, 0.55, 0.4);
  ne.sign('steak', 6.8, 3.5, 0.6, 0.4);
  nw.sign('black', 2.2, 3.5, 0.6, 0.4);
  nw.sign('mc', 8.4, 3.5, 0.85, 0.4);
  // names in a row along the front's foot, the cinema-side sign high at its left end
  const wall = new Face(k, at(-2.6, 6.55), at(19.1, 6.55));
  wall.sign('dental', 9.2, 10.05, 0.72, 0.55);
  wall.sign('eye', 13.4, 10.05, 0.72, 0.58);
  wall.sign('oriental', 17.8, 10.05, 0.72, 0.42);
  wall.sign('shoes', 3.6, 19.9, 1.15, 0.3, [1, 1, 1], 0.4);
  // the outside stair at the right: white parapets, a landing, down again the other way
  k.detail(() => {
    const st = new Face(k, at(17.4, 7.3), at(24.2, 7.3)), white = L(rgb(206, 208, 208), 1.1, 0), W = 1.5;
    const flight = (a: number, ya: number, b: number, yb: number, d: number) => {
      const lo = a < b, P4 = (u: number, y: number, e: number) => st.at(u, y, d + e);
      // the slab, and a parapet at each side of it
      for (const e of [0, W]) {
        const q: V3[] = lo ? [P4(a, ya - 0.35, e), P4(b, yb - 0.35, e), P4(b, yb + 1, e), P4(a, ya + 1, e)] : [P4(b, yb - 0.35, e), P4(a, ya - 0.35, e), P4(a, ya + 1, e), P4(b, yb + 1, e)];
        k.quad('metal', q[0], q[1], q[2], q[3], white);
        k.quad('metal', q[1], q[0], q[3], q[2], white);
      }
      const l = Math.min(a, b), h = Math.max(a, b), yl = lo ? ya : yb, yh = lo ? yb : ya;
      k.quad('metal', P4(l, yl - 0.35, 0), P4(h, yh - 0.35, 0), P4(h, yh - 0.35, W), P4(l, yl - 0.35, W), L(rgb(120, 122, 124)));
      const n = Math.round(Math.abs(yb - ya) / 0.17);
      for (let i = 0; i < n; i++) {
        const u0 = a + ((b - a) * i) / n, u1 = a + ((b - a) * (i + 1)) / n, y = ya + ((yb - ya) * (i + 1)) / n;
        st.box('conc', Math.min(u0, u1), Math.max(u0, u1), y - 0.17, y, d, d + W, L(rgb(150, 150, 148)));
      }
    };
    flight(0.4, 6.95, 5.3, 4.05, 0.1);
    st.box('metal', 5.3, 6.6, 3.7, 4.05, 0.1, 3.3, L(rgb(150, 150, 148)), true);
    st.box('metal', 6.5, 6.6, 4.05, 5.05, 0.1, 3.3, white, true);
    st.box('metal', 5.3, 6.6, 4.05, 5.05, 3.2, 3.3, white, true);
    flight(5.3, 4.05, 0.4, 0.15, 1.75);
    st.box('metal', -0.9, 0.4, 6.6, 6.95, 0.1, 1.6, L(rgb(150, 150, 148)), true);
    for (const [u, d] of [[6.4, 3.1], [6.4, 0.3], [-0.7, 1.5]] as const) {
      const p = st.xz(u, d);
      k.tube('metal', p[0], p[1], 0.11, 0, u < 0 ? 6.6 : 3.7, L(rgb(170, 172, 172)), 10);
    }
  });
  // the mast with its crown of aerials
  const m = at(23.2, 2.4);
  k.detail(() => {
    for (const [x, z] of [[-0.3, -0.3], [0.3, -0.3], [0, 0.35]]) k.bar('metal', [m[0] + x, 23, m[1] + z], [m[0] + x * 0.6, 26.6, m[1] + z * 0.6], 0.07, 0.07, L(rgb(150, 152, 152)));
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2, x = m[0] + Math.cos(a) * 1.15, z = m[1] + Math.sin(a) * 1.15;
      k.box('metal', x, 26.0, z, 0.1, 1.9, 0.07, a, L(rgb(206, 208, 206)));
      k.bar('metal', [m[0], 25.4, m[1]], [x, 26.4, z], 0.05, 0.05, L(rgb(150, 152, 152)));
    }
  });
  plant(k, plan([[1, -10], [8, -10], [8, 2], [1, 2]]), H1 - 0.5, 77);
}

/**
 * The glass box at the crossing behind a veil of white dots, a phone maker's shop. Measured from a photograph
 * (tools/photo/dotted.py): eleven bays of 3.5 m, storeys at 5.98, 11.15, 15.9 and 20.67 m; clear glass at its right.
 */
export function dottedBox(k: Kit) {
  const ring: V2[] = [[-150.8, -21.95], [-140.0, -34.55], [-121.55, -49.75], [-103.75, -30.75], [-132.35, -4.9], [-137.2, -7.6]];
  const H = 25.4, frit = rgb(150, 154, 151), rows = [0, 5.98, 11.15, 15.9, 20.67, H - 0.4], bar = L(rgb(158, 164, 162));
  const front = new Face(k, [-132.35, -4.9], [-103.75, -30.75]);
  for (const f of k.faces(ring)) {
    const isF = f.n[0] * front.n[0] + f.n[1] * front.n[1] > 0.95 && f.len > 20, n = isF ? 11 : Math.max(1, Math.round(f.len / 3.5)), w = f.len / n;
    const street = f.n[0] * front.n[0] + f.n[1] * front.n[1] > -0.3;
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < n; j++) {
        const clear = isF && j >= 8 - (i === 1 ? 0 : i === 4 ? -1 : 0) && i > 0;
        if (isF && i === 0 && j >= n - 4) continue;
        if (!street) f.rect('metal', j * w, (j + 1) * w, rows[i], rows[i + 1], 0, L(rgb(168, 170, 168), 1.5, 0));
        else if (clear) {
          // (a floor of the shop behind it, its lamps on)
          f.glass(j * w, (j + 1) * w, rows[i], rows[i + 1], 0, { nu: 1, nv: 1, col: i < 3 ? rgb(150, 142, 116) : rgb(134, 144, 150), line: 0.02, dark: false, use: 2 });
        } else f.glass(j * w, (j + 1) * w, rows[i], rows[i + 1], 0, { nu: 1, nv: 1, col: shade(frit, 0.88 + ((i * 3 + j * 5) % 4) * 0.07), line: 0.02, dark: false, use: 4 });
      }
    k.detail(() => {
      // slim steel fins on the joints, and a glass hinge plate where they cross
      for (let j = 0; j <= n; j++) {
        const y0 = isF && j > n - 4 && j < n ? rows[1] : 0;
        f.box('metal', j * w - 0.045, j * w + 0.045, y0, H - 0.4, 0, 0.2, bar);
        for (let i = 1; i < 5; i++) if (rows[i] > y0) f.box('metal', j * w - 0.11, j * w + 0.11, rows[i] - 0.11, rows[i] + 0.11, 0, 0.09, bar);
      }
      for (let i = 1; i < 5; i++) f.box('metal', 0, f.len, rows[i] - 0.05, rows[i] + 0.05, 0, 0.13, bar);
    });
    if (isF) {
      const a = (n - 4) * w, b = (n - 2) * w + 0.12;
      lampHall(k, f, a, b - 0.12, 5.93);
      // the white portal at the corner, the entrance set back in it
      f.box('metal', b, f.len, 5.42, 5.93, -2.6, 0.14, L(WHITE), true);
      f.box('metal', b - 0.22, b + 0.06, 0, 5.93, -2.6, 0.14, L(WHITE), true);
      f.box('metal', f.len - 1.9, f.len - 0.35, 0, 5.42, -2.6, 0.1, L(WHITE), true);
      lampHall(k, f, b, f.len - 1.9, 5.42, -2.5);
      // two cases by the door: one white with a picture, one dark with things on lit shelves
      f.box('metal', b + 0.3, b + 1.5, 0.1, 2.7, -2.3, -1.7, L(WHITE));
      f.pic('dev_a', b + 0.38, b + 1.42, 0.7, 2.4, -1.695, 0.8, 0.2);
      f.box('metal', b + 1.7, b + 3.1, 0.1, 3.0, -2.3, -1.9, L(BLACK));
      shelves(k, f, b + 1.8, b + 3.0, 0.5, 2.7, -1.89, 5, 'g_game', 71, rgb(210, 214, 216), 0.8, 0.3);
      // the maker's name in deep letters over the top row, the new telephone right across three bays: solid, folded
      // half open, its other half behind it, a pale card at its back
      f.letters('elec', 33.1, 22.55, 1.0, { col: rgb(246, 247, 248), side: rgb(120, 124, 128), d: 0.24, t: 0.3, day: 0.12, night: 1.2, fit: 6 });
      f.letters('phone_ad', 27, 18.05, 1.25, { col: rgb(250, 250, 252), side: rgb(170, 172, 176), d: 0.16, t: 0.06, day: 0.25, night: 1.2, align: 'left', fit: 7.4 });
      f.plate('metal', [[27.35, 9.4], [30.7, 9.4], [29.9, 16.75], [27.45, 17]], 0.12, 0.15, L(rgb(214, 206, 226)));
      const slab = (q: V2[], d: number, id: string, rim: RGB) => {
        f.plate('metal', q, d, d + 0.26, L(rgb(20, 21, 25)), L(rim));
        const s = k.page.at(id), m: V2 = [(q[0][0] + q[2][0]) / 2, (q[0][1] + q[2][1]) / 2], p = q.map(([u, y]) => f.at(m[0] + (u - m[0]) * 0.965, m[1] + (y - m[1]) * 0.965, d + 0.268));
        k.quad('sign', p[0], p[1], p[2], p[3], { col: [1, 1, 1], aux: [0.55, 0, 0] }, [[s.u0, s.v0], [s.u1, s.v0], [s.u1, s.v1], [s.u0, s.v1]]);
      };
      slab([[29.6, 6.35], [33.62, 8.85], [31.2, 13.6], [26.85, 11.6]], 0.16, 'ad_fold', rgb(190, 194, 200));
      slab([[29.95, 6.52], [33.89, 9.26], [31.44, 13.98], [27.08, 11.95]], 0.45, 'ad_phone', rgb(206, 210, 216));
      slab([[30.75, 13.7], [31.95, 15.7], [30.25, 16.85], [28.75, 15.0]], 0.3, 'ad_fold', rgb(60, 62, 68));
    }
  }
  k.ring('metal', inset(ring, -0.1), H - 0.4, H + 0.05, L(rgb(204, 206, 204), 3.5, 0));
  k.roof('metal', inset(ring, -0.1), H + 0.05, 1.0, 0.35, L(rgb(204, 206, 204)));
  plant(k, inset(ring, 6), H - 0.8, 165);
}

/** The blue glass tower beside it: a pale strip up its south-west side with a screen, a hollow hood on top, an open frame round the roof. */
export function hoodTower(k: Kit) {
  const ring: V2[] = [[-101.55, -66.8], [-94.6, -60.7], [-87.35, -59.0], [-79.35, -53.4], [-101.2, -33.45], [-107.55, -40.4], [-110.8, -45.35], [-117.3, -52.45]];
  const H = 61, blue = rgb(66, 100, 138), pale = L(rgb(204, 204, 200), 1.6, 1.2), fh = 3.4, base = 7.2;
  const sw = new Face(k, [-117.3, -52.45], [-101.2, -33.45]);
  for (const f of k.faces(ring)) {
    const toSw = f.n[0] * sw.n[0] + f.n[1] * sw.n[1] > 0.8, se = f.n[0] > 0 && f.n[1] > 0 && f.len > 20;
    fitOut(k, f, 0, f.len, 0.1, 4.4, 0, ['cafe', 'lobby', 'bank'], Math.round(f.len));
    f.box('metal', 0, f.len, 4.4, base, 0, 0.25, L(rgb(64, 66, 70), 1.4, 0));
    if (se) banded(f, 0, f.len, base, 16, fh, 0.6, blue, L(rgb(112, 132, 152)), { pane: 1.3, out: 0.06 });
    else if (toSw) {
      f.glass(0, f.len, base, base + 16 * fh, 0, { nu: Math.max(1, Math.round(f.len / 1.4)), nv: 32, col: shade(blue, 0.8), line: 0.03, dark: false });
    } else f.rect('metal', 0, f.len, base, base + 16 * fh, 0, pale);
    f.rect('metal', 0, f.len, base + 16 * fh, H + 1.2, 0, pale);
  }
  k.roof('metal', ring, H + 1.2, 1.1, 0.35, pale);
  // the strip: stone from the screen up to the hood
  const a = sw.len * 0.5, b = sw.len * 0.88;
  sw.box('stone', a, b, base, H + 3, -1.5, 1.4, L(rgb(214, 212, 204), 1.5, 1.0), true);
  // balconies cut in its edge
  k.detail(() => {
    for (let i = 0; i < 9; i++) sw.box('metal', b - 2.6, b - 0.4, 9.4 + i * fh * 0.62, 10.9 + i * fh * 0.62, 1.4, 1.46, L(rgb(52, 60, 68)));
  });
  sw.box('metal', a - 0.3, b - 0.1, 31, 53.4, 1.0, 1.9, L(BLACK), true);
  sw.sign('ad_tour', (a + b) / 2 - 0.2, 42.2, 21, 1.95, [1, 1, 1], 0.9);
  // the hood: a slab dished like a saddle over the strip
  const N = 10, u0 = a - 2.4, u1 = b + 2.4, hy = (t: number) => H + 6.4 - 2.6 * Math.sin(Math.PI * t);
  for (let i = 0; i < N; i++) {
    const t = i / N, s = (i + 1) / N, p = u0 + (u1 - u0) * t, q = u0 + (u1 - u0) * s, y = hy(t), z = hy(s), W2 = L(rgb(220, 221, 218));
    k.quad('metal', sw.at(p, y - 0.5, 2.2), sw.at(q, z - 0.5, 2.2), sw.at(q, z, 2.2), sw.at(p, y, 2.2), W2);
    k.quad('metal', sw.at(p, y, 2.2), sw.at(q, z, 2.2), sw.at(q, z, -5), sw.at(p, y, -5), W2);
    k.quad('metal', sw.at(p, y - 0.5, -5), sw.at(q, z - 0.5, -5), sw.at(q, z - 0.5, 2.2), sw.at(p, y - 0.5, 2.2), L(rgb(170, 172, 170)));
    k.quad('metal', sw.at(q, z - 0.5, -5), sw.at(p, y - 0.5, -5), sw.at(p, y, -5), sw.at(q, z, -5), W2);
  }
  for (const u of [a + 0.8, b - 0.8]) k.bar('metal', sw.at(u, H + 1, 0.4), sw.at(u, H + 5, 0.4), 0.5, 0.5, L(rgb(206, 207, 204)));
  // the open frame on the other sides
  k.detail(() => {
    for (const f of k.faces(inset(ring, 0.4))) {
      if (f.len < 6) continue;
      const n = Math.round(f.len / 2.2);
      for (let i = 0; i <= n; i++) k.bar('metal', f.at((f.len * i) / n, H + 1), f.at((f.len * i) / n, H + 4.5), 0.14, 0.14, L(rgb(188, 190, 190)));
      for (const y of [H + 2.8, H + 4.5]) k.bar('metal', f.at(0, y), f.at(f.len, y), 0.16, 0.16, L(rgb(188, 190, 190)));
    }
  });
  k.faces(ring).filter((f) => f.len > 20).forEach((f) => {
  });
}

/** The white-panelled cinema and mall: few small windows on its south-west side, a tall glass front cut on the slant, open frames on the roof. */
export function cinemaMall(k: Kit) {
  const ring: V2[] = [[-14.75, -2.05], [-7.95, 4.45], [-46.45, 41.15], [-76.25, 8.65], [-38.7, -27.85]];
  const H = 56.4, white = L(rgb(214, 216, 216), 1.8, 1.1), glass = rgb(64, 78, 92);
  const front = new Face(k, [-38.7, -27.85], [-76.25, 8.65]), sw = new Face(k, [-76.25, 8.65], [-46.45, 41.15]);
  const same = (f: Face, g: Face) => f.n[0] * g.n[0] + f.n[1] * g.n[1] > 0.98;
  for (const f of k.faces(ring)) {
    if (same(f, front)) {
      fitOut(k, f, 0, f.len, 0.1, 5.2, 0, ['clothes', 'lobby', 'beauty', 'cafe'], Math.round(f.len));
      f.box('metal', 0, f.len, 5.2, 6.4, 0, 0.5, L(rgb(196, 198, 198), 1.8, 0));
      // dark glass in white frames, floor by floor
      for (let i = 0; i < 10; i++) {
        const y = 6.4 + i * 4.6, n = 8, w = f.len / n;
        for (let j = 0; j < n; j++) {
          f.glass(j * w + 0.35, (j + 1) * w - 0.35, y + 0.7, y + 4.6, -0.3, { nu: 3, nv: 2, col: glass, line: 0.03 });
          f.box('metal', j * w - 0.35, j * w + 0.35, y, y + 4.6, -0.3, 0.1, white);
        }
        f.box('metal', 0, f.len, y, y + 0.7, -0.3, 0.1, white);
      }
      f.box('metal', 0, f.len, 52.4, H, -0.3, 0.1, white);
      f.sign('latte', f.len * 0.3, 54.4, 2.0, 0.2);
    } else if (same(f, sw)) {
      const holes = [];
      for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) if (!(i > 4 && j > 2)) holes.push({ u0: f.len * 0.42 + j * 6.2, u1: f.len * 0.42 + j * 6.2 + 1.9, y0: 17 + i * 6.0, y1: 19.2 + i * 6.0 });
      holes.push({ u0: 5.4, u1: 10.4, y0: 48, y1: 52.4 });
      f.wall('metal', 0, f.len, 0, H, holes, white);
      for (const h of holes) {
        f.reveal('metal', h, 0.35, L(rgb(170, 172, 172)));
        if (h.u1 - h.u0 > 3) f.rect('metal', h.u0, h.u1, h.y0, h.y1, -0.3, L(rgb(90, 94, 98), 0.2, 0));
        else f.glass(h.u0, h.u1, h.y0, h.y1, -0.35, { nu: 2, nv: 1, col: rgb(44, 52, 60) });
      }
      // the slanting edge of glass where it meets the front
      const G = (u: number, y: number): V3 => f.at(u, y, 0.06);
      const l: Look = { col: rgb(96, 108, 118), aux: [-0.03, 0.03, 0] };
      k.quad('glass', G(0, 5), G(4.6, 5), G(2.2, H - 4), G(0, H - 4), l, [[0, 0], [2, 0], [1, 24], [0, 24]]);
      f.sign('latte', f.len * 0.36, 50.6, 3.2, 0.1);
      // panel posts standing over the parapet
      for (const [a, b, h] of [[0.52, 0.55, 3], [0.66, 0.69, 3.4], [0.8, 0.83, 3], [0.94, 0.98, 3.6]]) f.box('metal', f.len * a, f.len * b, H - 4, H + h, -0.4, 0.12, white, true);
    } else f.rect('metal', 0, f.len, 0, H, 0, white);
  }
  k.roof('metal', ring, H, 1.4, 0.5, white);
  k.detail(() => {
    for (let i = 0; i < 5; i++) {
      const u = sw.len * (0.55 + i * 0.1);
      k.bar('metal', sw.at(u, H - 1, -2.5), sw.at(u, H + 3, -2.5), 0.2, 0.2, white);
      k.bar('metal', sw.at(u, H + 3, -2.5), sw.at(u, H + 3, -0.4), 0.2, 0.2, white);
    }
  });
  plant(k, inset(ring, 8), H - 1.4, 176);
}

/** Pale stone in a deep square grid of windows beside it. */
export function squareGrid(k: Kit) {
  const ring: V2[] = [[-97.0, 32.9], [-76.15, 13.45], [-65.4, 24.95], [-86.25, 44.35]];
  const H = 27, st = rgb(176, 178, 176), S = L(st, 1.2, 1.2), base = 5;
  for (const f of k.faces(ring)) {
    const n = Math.max(2, Math.round(f.len / 3.5)), w = f.len / n, holes = [];
    for (let i = 0; i < 6; i++) for (let j = 0; j < n; j++) holes.push({ u0: j * w + 0.5, u1: (j + 1) * w - 0.5, y0: base + 0.8 + i * 3.5, y1: base + 3.3 + i * 3.5 });
    f.wall('stone', 0, f.len, base, H, holes, S);
    for (const h of holes) {
      f.reveal('stone', h, 0.6, L(shade(st, 0.88)));
      f.glass(h.u0, h.u1, h.y0, h.y1, -0.6, { nu: 2, nv: 1, col: rgb(50, 60, 68), line: 0.04 });
    }
    fitOut(k, f, 0, f.len, 0.1, 4.2, -0.1, ['market', 'cafe', 'bakery', 'shoes'], Math.round(f.len));
    f.box('metal', 0, f.len, 4.2, base, -0.1, 0.3, L(DARK));
    for (let j = 0; j <= n; j += 2) f.box('stone', Math.max(0, j * w - 0.35), Math.min(f.len, j * w + 0.35), 0, base, -0.1, 0.12, S);
  }
  k.roof('stone', ring, H, 1.1, 0.4, S);
  plant(k, inset(ring, 4), H - 1, 170);
}
