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

/**
 * 양화로 140, the phone maker's store under a stack of glass boxes. Measured on three photographs (the corner,
 * the front on 양화로, the avenue from the crossing: tools/photo/phone140.py): the store's glass 5.8 m high in
 * 3 m panes round a bend of 2.3 m, a white brow and a black slot over it; finned glass between white slabs at
 * 7.3, 14.6 and 21.9 m with a square bite out of its corner; a terrace; darker glass, a finned storey, and a
 * great plain box of mirror glass hung out over it all, 43.6 to 59.5 m.
 */
export function yanghwa140(k: Kit) {
  const A: V2 = [-299.2, 219.45], D: V2 = [-278.35, 254.35], E: V2 = [-300.45, 275.5], F: V2 = [-328.05, 247.0];
  const f0 = new Face(k, A, F), f1 = new Face(k, F, E), W0 = f0.len, W1 = f1.len, edge = L(WHITE), white = L(rgb(226, 227, 224));
  /** s along 양화로 from the corner, t along 홍익로. */
  const at = (s: number, t: number): V2 => {
    const p = f0.xz(W0 - s), e = f1.t;
    return [p[0] + e[0] * t, p[1] + e[1] * t];
  };
  // ---- the store: its glass 0.7 m in from the boxes, bent at the corner
  const G = 0.7, T = 5.8, bend = Array.from({ length: 7 }, (_, i) => {
    const q = i / 6, s = 1 - q;
    return at(G + 2.0 * s * s, G + 2.34 * q * q);
  });
  const g0 = new Face(k, at(31, G), at(2.7, G)), g1 = new Face(k, at(G, 3.04), at(G, 19));
  // (31 m of it on 양화로, 19 on 홍익로: a white end wall with the shop's light on it closes each)
  const endw = 4.2, endv = 3.1;
  for (const [f, a, b, w0, w1, n] of [[g0, endw, g0.len, 0, endw, 8], [g1, 0, g1.len - endv, g1.len - endv, g1.len, 5]] as const) {
    f.box('metal', w0, w1, 0, T, -0.5, 0, white);
    f.pane(a, b, 0.02, T, 0, 0.04, 1);
    k.detail(() => {
      for (let i = 0; i <= n; i++) f.box('metal', a + ((b - a) * i) / n - 0.025, a + ((b - a) * i) / n + 0.025, 0.02, T, -0.05, 0.05, L(BLACK));
      f.box('metal', a, b, 0, 0.05, -0.08, 0.04, L(rgb(120, 122, 124)));
      // the lit mark: a plain round one
      const c = (w0 + w1) / 2;
      f.plate('face', Array.from({ length: 20 }, (_, i) => [c + 0.33 * Math.cos(i * 0.31416), 2.75 + 0.36 * Math.sin(i * 0.31416)] as V2), 0.01, 0.05, { col: rgb(255, 252, 244), aux: [0.5, 1.8, 0] });
    });
  }
  // over the door the bent glass goes on, on two steel posts
  for (let i = 0; i + 1 < bend.length; i++) {
    const f = new Face(k, bend[i], bend[i + 1]);
    f.pane(0, f.len, 3.6, T, 0, 0.04, 1);
  }
  oakStore(k, F, A, E, G, T - 0.02, 30.6, 18.7);
  // the brow, the black slot with its louvres
  const ledge = (o: number): V2[] => [at(31, G - o), ...bend.map((p, i) => {
    const q = i / 6, a = 1 - q, l = Math.hypot(a, q);
    return [p[0] + ((f0.n[0] * a + f1.n[0] * q) / l) * o, p[1] + ((f0.n[1] * a + f1.n[1] * q) / l) * o] as V2;
  }), at(G - o, 19), at(12, 19), at(12, 14), at(31, 14)];
  k.block('metal', ledge(0.12), T, 6.4, edge, true);
  k.block('metal', ledge(-0.75), 6.4, 7.05, L(BLACK, 0.12, 0));
  // beyond the store on both streets: the ways in to the floors above, dark glass set back
  const e0 = new Face(k, at(W0 + 3, 2.2), at(31, 2.2)), e1 = new Face(k, at(2.2, 19), at(2.2, W1));
  for (const f of [e0, e1]) {
    fitOut(k, f, 0.2, f.len - 0.1, 0.05, 4.4, -0.1, ['lobby', 'cafe'], Math.round(f.len));
    f.glass(0, f.len, 4.5, 7.0, 0, { nu: Math.round(f.len / 1.3), nv: 1, col: rgb(56, 68, 78), line: 0.03 });
    f.box('metal', 0, f.len, 4.35, 4.55, -0.1, 0.12, L(DARK));
    k.detail(() => {
      for (let i = 0; i <= Math.round(f.len / 2.6); i++) f.box('metal', (f.len * i) / Math.round(f.len / 2.6) - 0.04, (f.len * i) / Math.round(f.len / 2.6) + 0.04, 0, 4.4, -0.1, 0.05, L(DARK));
    });
  }
  k.quad('metal', [at(31, 0)[0], 0, at(31, 0)[1]], [at(31, 2.2)[0], 0, at(31, 2.2)[1]], [at(31, 2.2)[0], 7, at(31, 2.2)[1]], [at(31, 0)[0], 7, at(31, 0)[1]], white);
  k.quad('metal', [at(2.2, 19)[0], 0, at(2.2, 19)[1]], [at(0, 19)[0], 0, at(0, 19)[1]], [at(0, 19)[0], 7, at(0, 19)[1]], [at(2.2, 19)[0], 7, at(2.2, 19)[1]], white);
  for (const f of k.faces([at(W0 + 3, 2.2), at(3, 14), at(3, W1), [D[0], D[1]], at(W0, W1 - 12)])) if (f.n[0] > 0.2 || (f.n[1] > 0.2 && f.n[0] > -0.3)) f.rect('metal', 0, f.len, 0, 7.05, 0, L(rgb(150, 152, 152), 1.5, 3));

  // ---- the boxes. A wall of panes, fins before it where it has them
  const walls = (pts: V2[], y0: number, y1: number, rows: number, col: RGB, o: { fins?: boolean; line?: number; dark?: boolean; use?: number } = {}) => {
    for (const f of k.faces(pts)) {
      const n = Math.max(1, Math.round(f.len / 1.3));
      f.glass(0, f.len, y0, y1, 0, { nu: n, nv: rows, col, line: o.line ?? 0.02, dark: o.dark ?? true, use: o.use ?? 0 });
      if (o.fins)
        k.detail(() => {
          for (let j = 0; j <= n; j++) f.box('metal', (f.len * j) / n - 0.045, (f.len * j) / n + 0.045, y0, y1, 0, 0.36, L(rgb(214, 217, 218)));
        });
    }
  };
  const bite = (o: number): V2[] => [at(1.6 + o, o), at(1.6 + o, 2.3 + o), at(o, 2.3 + o)];
  const low = (o: number): V2[] => [at(W0 + 3 - o, o), ...bite(o), at(o, W1 - o), at(W0 * 0.5, W1 - o), at(W0 + 3 - o, W1 - 14)];
  const blue = rgb(84, 116, 146), S = [7.0, 14.3, 21.6];
  walls(low(0.45), 7.6, 14.3, 2, blue, { fins: true });
  walls(low(0.45), 14.9, 21.6, 2, blue, { fins: true });
  for (const y of S) k.block('metal', low(0), y, y + 0.6, edge, true, L(rgb(150, 150, 146)));
  // the terrace on them: a glass rail, planting
  k.detail(() => {
    for (const f of k.faces(low(0.2))) f.pane(0, f.len, 22.2, 23.3, 0, 0.04, 0.5);
    for (let i = 0; i < 9; i++) {
      const p = at(6 + i * 3.6, 1.4);
      k.shrub(p[0], 22.2, p[1], 0.5, 140 + i);
    }
  });
  // a tall plain slab of mirror glass towards the hotel, its end wall of pale concrete
  const slab: V2[] = [at(W0 + 3.4, 3.6), at(W0 - 1, 3.6), at(W0 - 1, 24), at(W0 + 3.4, 24)];
  for (const f of k.faces(slab)) {
    if (f.n[0] * f0.n[0] + f.n[1] * f0.n[1] > 0.9) {
      // (storeys of 5.1 m: a tall pane, a short one before each floor)
      let y = 22.2;
      for (const h of [2.4, ...Array.from({ length: 6 }, () => [1.35, 3.75]).flat()]) f.glass(0, f.len, y, (y = Math.min(56, y + h)), 0, { nu: 4, nv: 1, col: h < 2 ? rgb(150, 178, 192) : rgb(112, 140, 172), line: 0.02 });
      f.glass(0, f.len, y, 56.6, 0, { nu: 4, nv: 1, col: rgb(130, 160, 184), line: 0.02 });
    } else f.rect('conc', 0, f.len, 7, 56.6, 0, L(rgb(206, 192, 176), 2.4, 1.2));
  }
  k.roof('conc', slab, 56.7, 0.8, 0.25, L(rgb(206, 192, 176)));
  // dark glass over the terrace, its white-edged box to the corner, then a finned storey
  const mid = (a: number, o: number): V2[] => [at(W0 - a, o), at(o, o), at(o, W1 - o - 1), at(W0 * 0.5, W1 - o - 1), at(W0 - a, W1 - 16)];
  walls(mid(3, 3), 22.2, 32.2, 4, rgb(40, 62, 78));
  walls(mid(5.4, 1.2), 24.6, 31.6, 3, rgb(48, 74, 90));
  k.block('metal', mid(5.2, 1.0), 31.6, 32.2, edge, true);
  k.block('metal', mid(5.2, 1.0), 24.2, 24.6, edge, true);
  walls(mid(2.6, 1.4), 32.2, 42.6, 2, rgb(96, 122, 142), { fins: true });
  // the plain box over all, hung out past them: panes alternately tall and short
  const top = mid(0.4, -0.35);
  k.block('metal', inset(top, 0.02), 42.8, 43.7, L(rgb(214, 208, 200)), true);
  for (const f of k.faces(top)) {
    const front = f.n[0] * f0.n[0] + f.n[1] * f0.n[1] > 0.9 || f.n[0] * f1.n[0] + f.n[1] * f1.n[1] > 0.9, n = Math.max(1, Math.round(f.len / 1.3));
    let y = 43.7;
    if (!front) {
      f.rect('conc', 0, f.len, y, 59.5, 0, L(rgb(206, 192, 176), 2.4, 1.2));
      continue;
    }
    for (const h of [3.3, 1.3, 3.6, 1.3, 3.4, 2.9]) f.glass(0, f.len, y, (y += h), 0, { nu: n, nv: 1, col: h < 2 ? rgb(150, 178, 200) : rgb(132, 158, 188), line: 0.018 });
  }
  k.roof('metal', top, 59.55, 1.2, 0.3, L(PALE));
  plant(k, inset(top, 6), 58.4, 140);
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
 * The glass box at the crossing behind a veil of white dots, a phone maker's shop. Measured from a photograph
 * (tools/photo/dotted.py), the side towards the crossing from a second: eleven bays of 3.5 m, storeys at 5.98, 11.15, 15.9 and 20.67 m; clear glass at its right.
 */
export function dottedBox(k: Kit) {
  const ring: V2[] = [[-150.8, -21.95], [-140.0, -34.55], [-121.55, -49.75], [-103.75, -30.75], [-132.35, -4.9]];
  const H = 25.4, frit = rgb(112, 121, 114), rows = [0, 5.98, 11.15, 15.9, 20.67, H - 0.4], bar = L(rgb(158, 164, 162));
  const front = new Face(k, [-132.35, -4.9], [-103.75, -30.75]);
  for (const f of k.faces(ring)) {
    const isF = f.n[0] * front.n[0] + f.n[1] * front.n[1] > 0.95 && f.len > 20, n = isF ? 11 : Math.max(1, Math.round(f.len / 3.5)), w = f.len / n;
    const street = f.n[0] * front.n[0] + f.n[1] * front.n[1] > -0.3;
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < n; j++) {
        const clear = isF && j >= 8 - (i === 1 ? 0 : i === 4 ? -1 : 0) && i > 0;
        if (isF && i === 0 && j >= n - 4) continue;
        if (!street) f.rect('metal', j * w, (j + 1) * w, rows[i], rows[i + 1], 0, L(rgb(168, 170, 168), 1.5, 0));
        else if (clear && i < 3) f.room(j * w, (j + 1) * w, rows[i], rows[i + 1], 0, w * 1.5, rows[i + 1] - rows[i], j % 2 ? 1 : 2, rgb(240, 226, 186));
        else if (clear) {
          // (a floor of the shop behind it, its lamps on)
          f.glass(j * w, (j + 1) * w, rows[i], rows[i + 1], 0, { nu: 1, nv: 1, col: rgb(134, 144, 150), line: 0.02, dark: false, use: 2 });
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
    // on the side towards the crossing the veil is left open over two bays by the corner, two storeys of it
    if (!isF && street && f.len > 24) for (const i of [1, 2]) f.room((n - 2) * w + 0.15, f.len - w * 0.24, rows[i] + 0.7, rows[i + 1] - (i === 1 ? 0.45 : 0.95), 0.014, w * 2.4, rows[i + 1] - rows[i], i === 1 ? 1 : 2, rgb(240, 226, 186));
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

/**
 * 양화로 175: a slab of blue glass, sixteen storeys on a stone foot, its corners feathered with fins near the top; at each
 * end a strip of pale siding cut on the slant, with the great screen on it, and a dished hood over the roof. Measured from
 * two photographs solved together (tools/photo/hood.py; the screen is given as 10 x 20 m): storeys 2.95 m from 12.9 m,
 * roof 60.9 m, the lower half of the south-west end 59.0 m, the screen 29.9 to 50.2 m.
 */
export function hoodTower(k: Kit) {
  const A: V2 = [-117.3, -52.45], B: V2 = [-110.8, -45.35], B2: V2 = [-107.55, -40.4], C: V2 = [-101.2, -33.45], R: V2 = [-79.35, -53.4], N1: V2 = [-87.35, -59.0], N2: V2 = [-94.6, -60.7], N3: V2 = [-101.55, -66.8];
  const H = 60.9, HA = 59, y0 = 12.9, fh = 2.95, blue = rgb(98, 132, 156), dim = rgb(74, 104, 128);
  const pale = L(rgb(192, 182, 166), 3.2, 0.62), white = L(rgb(194, 194, 190), 3.2, 0.62), st = L(rgb(178, 176, 170), 1.8, 1.2), fin = L(rgb(188, 194, 198)), dark = L(rgb(26, 29, 33), 0.15, 0), pier = L(rgb(150, 136, 120), 0, 2.95);
  const se = new Face(k, C, R), sw = new Face(k, B2, C), left = new Face(k, A, B), slot = new Face(k, B, B2), ne = new Face(k, R, N1), mid = new Face(k, N1, N2), far = new Face(k, N2, N3), nw = new Face(k, N3, A);
  const curtain = (f: Face, a: number, b: number, top: number, col: RGB) => f.glass(a, b, y0, top, 0, { nu: Math.max(1, Math.round((b - a) / 1.06)), nv: Math.round((top - y0) / (fh / 2)), col, line: 0.024 });
  /** A row of small opening lights at u (w wide), one to a storey. */
  const lights = (f: Face, u: number, w: number, from = 0, to = 15) => {
    for (let i = from; i <= to; i++) f.box('metal', u - w / 2, u + w / 2, y0 + 0.06 + i * fh, y0 + 1.42 + i * fh, 0, 0.03, dark);
  };
  /** Sashes hung open at the top. */
  const ajar = (f: Face, u: number, i: number, w = 2.1) => {
    const y = y0 + i * fh + 2.9, a = f.at(u, y, 0.03), b = f.at(u + w, y, 0.03), c = f.at(u + w, y - 0.62, 0.42), d = f.at(u, y - 0.62, 0.42);
    k.quad('metal', d, c, b, a, L(rgb(120, 150, 168), 0.2, 0));
    k.quad('metal', a, b, c, d, dark);
  };
  const fins = (f: Face, y1: number, n: number, span: (y: number) => [number, number]) => {
    for (let i = 0; i < n; i++) {
      const y = y1 - 0.5 - i * (fh / 4), [a, b] = span(y);
      f.box('metal', a, b, y - 0.035, y + 0.035, 0, 0.36, fin, true);
    }
  };
  // the long fronts
  for (const f of [se, nw]) {
    curtain(f, 0, f.len, H - 0.6, blue);
    f.box('metal', 0, f.len, H - 0.6, H, -0.05, 0.12, white);
  }
  k.detail(() => {
    for (const [u, w] of [[0.62, 0.95], [8.1, 0.95], [12.2, 0.95], [17.05, 0.95], [18.15, 0.95], [25.2, 0.95], [29.0, 0.9]] as V2[]) lights(se, u, w, 0, u < 1 || u > 28 ? 9 : 15);
    for (const [u, w] of [[1, 0.95], [7, 0.95], [12, 0.95], [17, 0.95], [nw.len - 3, 0.95]] as V2[]) lights(nw, u, w);
    for (const [u, i] of [[4.6, 14], [5.0, 13], [10.6, 14], [18.8, 14], [23.0, 13], [14.6, 12], [18.9, 11], [22.9, 9], [4.0, 9], [24.0, 6]] as V2[]) ajar(se, u, i, i === 11 ? 1 : 2.1);
    fins(se, H, 23, () => [-0.36, 2.15]);
    fins(se, H, 22, () => [se.len - 1.55, se.len + 0.36]);
    fins(nw, H, 22, () => [-0.36, 2]);
    fins(nw, HA, 20, () => [nw.len - 2, nw.len + 0.36]);
  });
  // the south-west end: siding up to a slanting edge, glass and fins beyond it to the corner
  const cut = (y: number) => 5.2 + ((H - y) * 2.4) / 10;
  const slant = (f: Face, y1: number, y2: number, at: (y: number) => number, side: 0 | 1, l: Look) => {
    const P = (u: number, y: number): V2 => [u, y], e0 = side ? f.len : 0, e1 = side ? 0 : f.len;
    const wall = [P(e0, y1), P(at(y1), y1), P(at(y2), y2), P(e0, y2)], pane = [P(at(y1), y1), P(e1, y1), P(e1, y2), P(at(y2), y2)];
    const quad = (m: 'metal' | 'glass', q: V2[], d: number, o: Look, uv: V2[]) => {
      const r = q[1][0] > q[0][0] ? [0, 1, 2, 3] : [1, 0, 3, 2];
      k.quad(m, f.at(...q[r[0]], d), f.at(...q[r[1]], d), f.at(...q[r[2]], d), f.at(...q[r[3]], d), o, [uv[r[0]], uv[r[1]], uv[r[2]], uv[r[3]]]);
    };
    quad('metal', wall, 0, l, wall);
    quad('glass', pane, 0, { col: dim, aux: [-0.024, 0.024, 0] }, pane.map(([u, y]) => [u / 1.06, y / (fh / 2)] as V2));
    for (let i = 0; i < 2; i++) k.bar('metal', f.at(at(y1), y1, 0.04), f.at(at(y2), y2, 0.04), 0.12, 0.08, white);
  };
  sw.rect('metal', 0, sw.len, y0, 49, 0, pale);
  slant(sw, 49, H, cut, 0, pale);
  sw.box('metal', 0, sw.len, H - 0.25, H, 0, 0.1, white);
  k.detail(() => fins(sw, H, 15, (y) => [cut(y) + 0.1, sw.len + 0.36]));
  // the screen on its frame
  sw.box('metal', -0.94, 9.31, 29.9, 50.2, 0, 1.5, L(rgb(30, 30, 33), 2.05, 1), true);
  sw.pic('ad_tour', -0.62, 9.0, 30.25, 49.85, 1.52, 1.1, 0, 'sign');
  k.detail(() => {
    for (let i = 0; i < 9; i++) sw.box('metal', -0.94, 9.31, 31 + i * 2.2, 31.1 + i * 2.2, 0.1, 1.44, L(rgb(60, 62, 66)));
  });
  // the lower half of that end, a post of stone, and the slot between with a ledge at each floor
  curtain(left, 0, 8.45, HA - 0.6, blue);
  left.box('metal', 0, left.len, HA - 0.6, HA, -0.05, 0.12, L(rgb(196, 164, 138)));
  left.box('stone', 8.45, left.len, y0, HA, -0.2, 0.3, pier);
  curtain(slot, 0, slot.len, 57.6, dim);
  slot.box('metal', 0, slot.len, 57.3, 57.7, -0.05, 0.1, white);
  k.quad('metal', sw.at(0, y0, 0), sw.at(0, y0, -1.2), sw.at(0, H, -1.2), sw.at(0, H, 0), pale);
  k.detail(() => {
    lights(left, 7.5, 1.5);
    lights(left, 1.05, 1.5, 0, 9);
    lights(slot, 1.1, 1.2);
    for (let i = 1; i <= 15; i++) slot.box('metal', 0, slot.len, y0 + i * fh - 0.1, y0 + i * fh + 0.06, 0, 0.45, fin, true);
    for (const [u, i] of [[5.1, 13], [2.2, 10], [3.5, 5]] as V2[]) ajar(left, u, i);
    fins(left, HA, 20, (y) => [-0.36, 3.3 - ((HA - y) * 2.1) / 14.5]);
  });
  // the north-east end, the same turned about: slant, siding, a slot of glass down the step, siding, slant
  ne.rect('metal', 0, ne.len - 0.95, y0, 49, 0, white);
  slant(ne.part(0, ne.len - 0.95), 49, H, (y) => 3.3 - ((H - y) * 1.75) / 10, 1, white);
  curtain(ne, ne.len - 0.95, ne.len, H - 3, dim);
  ne.rect('metal', ne.len - 0.95, ne.len, H - 3, H, 0, white);
  ne.box('metal', 1.0, 9.0 - 0.1, 26.2, 50.2, 0, 0.3, L(rgb(36, 36, 40)), true);
  ne.pic('ad_tour', 1.05, 8.85, 37.4, 50.0, 0.32, 0.05, 0, 'sign');
  ne.pic('ad_drink', 1.05, 8.85, 26.5, 36.6, 0.32, 0.05, 0, 'sign');
  mid.rect('metal', 0, mid.len, y0, H, 0, white);
  far.rect('metal', 0, far.len, y0, 40, 0, white);
  slant(far, 40, HA, (y) => far.len - 1.2 - ((y - 40) * 2.7) / 19, 0, white);
  k.detail(() => {
    fins(ne, H, 23, (y) => [-0.36, 3.2 - ((H - y) * 1.75) / 10]);
    fins(far, HA, 24, (y) => [far.len - 1.1 - ((y - 40) * 2.7) / 19, far.len + 0.36]);
  });
  // the foot: a cornice, a band of stone, a dark band for the shops' names, tall glass, the shops
  for (const f of [se, sw, ne, mid, far, nw, left, slot]) {
    f.box('stone', 0, f.len, 11.95, y0, 0, 0.55, st);
    f.box('stone', 0, f.len, 10.35, 11.95, -0.1, 0.12, st);
    if (f.len < 9) f.rect('stone', 0, f.len, 0, 10.35, 0, st);
  }
  for (const f of [se, sw, ne, left, far, nw]) {
    if (f.len < 9) continue;
    const n = Math.max(2, Math.round(f.len / 4.95)), w = f.len / n;
    f.box('metal', 0, f.len, 8.75, 10.35, -0.1, 0.35, L(rgb(52, 54, 58), 2.4, 0));
    for (let i = 0; i < n; i++) f.glass(i * w + 0.35, (i + 1) * w - 0.35, 5.05, 8.75, -0.12, { nu: 4, nv: 2, col: rgb(72, 88, 98), line: 0.03, use: 2 });
    fitOut(k, f, 0, f.len, 0.1, 4.3, -0.12, ['cafe', 'lobby', 'bank'], Math.round(f.len));
    f.box('metal', 0, f.len, 4.3, 5.05, -0.12, 0.3, L(rgb(64, 66, 70), 1.4, 0));
    for (let i = 0; i <= n; i++) f.box('stone', Math.max(0, i * w - 0.35), Math.min(f.len, i * w + 0.35), 0, 10.35, -0.12, 0.14, st);
  }
  k.roof('metal', [C, R, N1, N2, [-104.4, -48.6], B2], H, 1.0, 0.3, white);
  k.roof('metal', [N2, N3, A, B, [-104.4, -48.6]], HA, 0.8, 0.3, white);
  k.block('metal', [N2, [-104.4, -48.6], B2, [-107.0, -40.9], [-104.0, -48.7], [-94.4, -60.2]], HA - 0.8, H, white);
  // under the hood: a house of siding; at the other end the stair head, panelled in squares
  const P = (u: number, d: number) => sw.xz(u, d);
  k.block('metal', [P(-3.3, -3), P(2.7, -3), P(2.7, -13), P(-3.3, -13)], H - 1.2, 63.4, white);
  k.block('metal', [P(-1.2, -17), P(5.2, -17), P(5.2, -23.5), P(-1.2, -23.5)], H - 1.2, 67, L(rgb(168, 172, 170), 1.55, 1.55));
  // the hood: a trough running back over the roof, its lips turned up, closed below by green sheet
  const N = 12, a = -5.5, b = 4.7, z0 = -2.4, z1 = -15, hy = (t: number) => 65.5 - 2.3 * Math.sin(Math.PI * t), W2 = L(rgb(212, 212, 204), 1.7, 0), green = L(rgb(84, 104, 88), 1.2, 0);
  for (let i = 0; i < N; i++) {
    const t = i / N, s = (i + 1) / N, p = a + (b - a) * t, q = a + (b - a) * s, y = hy(t), z = hy(s);
    // (seen from the street: the dished face leans back to a level edge behind it)
    k.quad('metal', sw.at(p, y - 0.22, z0), sw.at(q, z - 0.22, z0), sw.at(q, z, z0), sw.at(p, y, z0), W2);
    k.quad('metal', sw.at(p, y, z0), sw.at(q, z, z0), sw.at(q, 66.2, z0 - 3.2), sw.at(p, 66.2, z0 - 3.2), W2, [[p, 0], [q, 0], [q, 3], [p, 3]]);
    k.quad('metal', sw.at(q, 66.2, z0 - 3.2), sw.at(p, 66.2, z0 - 3.2), sw.at(p, y - 0.22, z0), sw.at(q, z - 0.22, z0), W2);
    k.quad('metal', sw.at(p, 66.2, z0 - 3.2), sw.at(q, 66.2, z0 - 3.2), sw.at(q, H - 0.4, z1), sw.at(p, H - 0.4, z1), green, [[p, 0], [q, 0], [q, 12], [p, 12]]);
  }
  for (const [u, s] of [[a, 0], [b, 1]] as V2[]) {
    const t = [sw.at(u, 65.5, z0), sw.at(u, 66.2, z0 - 3.2), sw.at(u, H - 0.4, z1), sw.at(u + (s ? -2 : 2), H - 0.4, z0 - 1.5)];
    k.quad('metal', ...((s ? [t[3], t[2], t[1], t[0]] : [t[2], t[3], t[0], t[1]]) as [V3, V3, V3, V3]), green);
    k.quad('metal', ...((s ? [t[2], t[3], t[0], t[1]] : [t[3], t[2], t[1], t[0]]) as [V3, V3, V3, V3]), green);
  }
  k.bar('metal', sw.at(-3.5, H - 0.5, -2.8), sw.at(-3.5, 63.2, -2.8), 0.35, 0.35, white);
}

/**
 * 양화로 176, the cinema and mall: a wall of white panels to the south-west with few small windows; on the avenue a strip of
 * blue glass, a great panelled box hung before the halls, an open frame along the roof, and at the foot a white skin folded
 * like paper with orange edges. Heights from a photograph along the avenue whose camera the neighbours fix (tools/photo/avenue2.py):
 * the wall 63.7 m, windows 5.25 m apart, the box 36.5 m up. The foot, hidden there by trees, after the builder's own view.
 */
export function cinemaMall(k: Kit) {
  const ring: V2[] = [[-14.75, -2.05], [-7.95, 4.45], [-46.45, 41.15], [-76.25, 8.65], [-38.7, -27.85]];
  const H = 63.7, DECK = 57.6, white = L(rgb(186, 189, 190), 2.42, 1.33), plain = L(rgb(190, 193, 194)), grey = L(rgb(148, 152, 156), 0, 0.42), orange = L(rgb(206, 132, 52)), post = L(rgb(150, 154, 158)), blue = rgb(76, 106, 134);
  const front = new Face(k, [-38.7, -27.85], [-76.25, 8.65]), sw = new Face(k, [-76.25, 8.65], [-46.45, 41.15]);
  const same = (f: Face, g: Face) => f.n[0] * g.n[0] + f.n[1] * g.n[1] > 0.98;
  for (const f of k.faces(ring)) {
    if (same(f, front)) {
      // u here is measured from the street corner: X(u)
      const X = (u: number) => f.len - u, box = (m: 'metal' | 'stone', u0: number, u1: number, y0: number, y1: number, d0: number, d1: number, l: Look, back = false) => f.box(m, X(u1), X(u0), y0, y1, d0, d1, l, back);
      box('metal', 0, 0.7, 0, H, -0.4, 0.05, plain);
      f.glass(X(12.4), X(0.7), 17, 58, -0.1, { nu: 8, nv: 28, col: blue, line: 0.03 });
      box('metal', 0.7, 12.4, 58, 60.6, -0.3, 0.05, white);
      box('metal', 0.7, 12.4, H - 0.7, H, -0.4, 0.05, plain, true);
      f.glass(X(50.8), X(12.4), 17, 33, -0.1, { nu: 26, nv: 11, col: blue, line: 0.03 });
      box('metal', 50.8, f.len, 0, DECK, -0.1, 0.06, white);
      // the ribbed step beside the glass, and ribs behind the box
      box('metal', 12.4, 14.4, 33, 61, -0.3, 0.7, grey, true);
      box('metal', 14.4, 50.8, 33, 36.6, -2.6, -2.5, L(rgb(70, 76, 80), 1.4, 0));
      box('metal', 14.4, 50.8, 32.8, 33.2, -2.6, 0.1, plain, true);
      box('metal', 14.4, 50.8, 55.4, DECK, -0.4, 0.2, grey, true);
      box('metal', 14.8, 50.4, 36.5, 55.5, -0.4, 1.3, L(rgb(196, 198, 200), 1.6, 1.6), true);
      box('metal', 14.8, 50.4, 36.5, 36.9, 1.3, 1.42, post);
      box('metal', 14.8, 50.4, 55.1, 55.5, 1.3, 1.42, post);
      k.detail(() => {
        for (let i = 0; i < 9; i++) {
          box('metal', 15.2 + i * 4.35, 15.6 + i * 4.35, 33.2, 36.5, -0.6, -0.1, plain, true);
          const p = f.xz(X(17 + i * 3.9), -0.9);
          k.shrub(p[0], 33.7, p[1], 0.75, 300 + i);
        }
      });
      // two tall bills on the box, one of them yellow
      box('metal', 29.4, 34.6, 40.4, 53.6, 1.3, 1.44, L(rgb(214, 170, 62)));
      f.pic('ad_drink', X(34.3), X(29.7), 43.6, 49.6, 1.46, 0.05, 0, 'sign');
      f.letters('black', X(32), 41.4, 0.9, { col: rgb(40, 34, 28), d: 1.44, t: 0.05, fit: 4 });
      box('metal', 38.6, 43.8, 40.4, 53.6, 1.3, 1.44, L(rgb(40, 42, 46)));
      f.pic('ad_tour', X(43.6), X(38.8), 42.1, 52, 1.46, 0.05, 0, 'sign');
      f.letters('latte', X(24), 58.6, 1.5, { col: rgb(196, 48, 48), side: rgb(110, 26, 28), d: 0.24, t: 0.2 });
      // the open frame along the roof
      for (let i = 0; i <= 8; i++) {
        const u = X(14 + (i * (f.len - 14.4)) / 8);
        k.bar('metal', f.at(u, DECK - 0.5, -0.4), f.at(u, H + (i % 2 ? 1.1 : 0), -0.4), 0.34, 0.34, post);
        k.bar('metal', f.at(u, H - 0.3, -0.4), f.at(u, H - 0.3, -7), 0.24, 0.3, post);
        k.bar('metal', f.at(u, DECK - 0.5, -7), f.at(u, H - 0.3, -7), 0.26, 0.26, post);
      }
      for (const d of [-0.4, -3.6, -7]) k.bar('metal', f.at(0.2, H - 0.3, d), f.at(X(0.7), H - 0.3, d), 0.3, 0.36, post);
      // the foot
      const skin = L(rgb(222, 222, 218)), fold = (q: V2[], d0 = 0.1, d1 = 1.0) => f.plate('metal', q.map(([u, y]) => [X(u), y] as V2), d0, d1, skin, orange);
      f.rect('metal', 0, X(18), 5.2, 17, -0.4, L(rgb(120, 124, 128), 2, 2));
      f.glass(0, X(18), 5.2, 17, -0.3, { nu: 20, nv: 5, col: rgb(88, 104, 114), line: 0.03, use: 2 });
      fitOut(k, f, 0, X(18), 0.1, 5.2, -0.2, ['clothes', 'beauty', 'cafe'], 52);
      fold([[52.4, 13.2], [52.4, 15.6], [44, 16.8], [36, 15.6], [26, 16.6], [17, 15.8], [17, 12.2], [21, 12.8], [30, 12.6], [32, 13.1], [47, 12.6]]);
      fold([[17, 15.8], [8, 18.7], [0, 18.2], [-0.9, 17.8], [-0.9, 9.2], [5, 8.7], [15.5, 8.6], [17, 12.2]]);
      fold([[52.4, 7.6], [52.4, 9.4], [46, 8.9], [38, 9.6], [30, 8.8], [22, 9.5], [17.6, 9.2], [16.4, 8.1], [24, 7.7], [33, 8.3], [44, 7.6]]);
      for (const [p, q] of [[50.4, 52.4], [40.2, 41.6], [30.6, 32.2], [22.4, 23.6]] as V2[]) fold([[p + 0.4, 9], [q, 9], [q + (q > 52 ? 0 : 0.5), 13], [p - 0.3, 13]]);
      for (const [p, q] of [[50.6, 52.4], [37.4, 38.6], [26.4, 27.6], [16.2, 17.9]] as V2[]) fold([[p, 0], [q, 0], [q + (q > 52 ? 0 : 0.5), 8.4], [p - 0.5, 8.4]]);
      // the way in under it: orange soffit and piers, a tall lit hall
      const so = [f.at(X(-0.6), 8.85, 1), f.at(X(16), 8.55, 1), f.at(X(16), 8.55, -3), f.at(X(-0.6), 8.85, -3)] as [V3, V3, V3, V3];
      k.quad('metal', so[3], so[2], so[1], so[0], orange);
      k.quad('metal', so[0], so[1], so[2], so[3], orange);
      box('metal', 0.7, 17, 8.6, 17, -0.6, -0.4, L(rgb(120, 124, 128), 2, 2));
      f.glass(X(16.6), X(0.7), 0.1, 8.6, -3, { nu: 10, nv: 3, col: rgb(150, 142, 120), line: 0.03, dark: false, use: 2 });
      for (const u of [1.4, 6.2, 11, 15.6]) box('metal', u - 0.45, u + 0.45, 0, 8.7, -0.7, 0.2, L(rgb(214, 150, 66)), true);
      f.box('metal', X(17.1), X(16.6), 0, 8.6, -3, 0, L(rgb(120, 124, 128)), true);
    } else if (same(f, sw)) {
      const holes: Hole[] = [{ u0: 2.3, u1: 6.95, y0: 59.4, y1: 63.1 }];
      for (let i = 0; i < 8; i++) holes.push({ u0: 11.0, u1: 13.3, y0: 58.25 - i * 5.25, y1: 60.75 - i * 5.25 });
      for (let i = 1; i < 8; i++) for (const u of [19.85, 27.45, 35.6]) holes.push({ u0: u, u1: u + 2.3, y0: 57.75 - i * 5.25, y1: 60.4 - i * 5.25 });
      // (the parapet stops short: past 24.9 the wall ends at the deck and the frame stands open)
      f.wall('metal', 0, 24.9, 0, H, holes, white);
      f.wall('metal', 24.9, f.len, 0, 59, holes, white);
      f.rect('metal', 24.9, 24.901, 59, H, 0, plain);
      const back = new Face(k, f.xz(24.9, -0.35), f.xz(0, -0.35));
      back.wall('metal', 0, back.len, DECK - 0.5, H, [{ u0: 24.9 - 6.95, u1: 24.9 - 2.3, y0: 59.4, y1: 63.1 }], white);
      k.quad('metal', f.at(0, H, 0), f.at(24.9, H, 0), f.at(24.9, H, -0.35), f.at(0, H, -0.35), plain);
      k.quad('metal', f.at(24.9, 58, 0), f.at(24.9, 58, -0.35), f.at(24.9, H, -0.35), f.at(24.9, H, 0), plain);
      for (const h of holes) {
        f.reveal('metal', h, 0.35, L(rgb(166, 168, 168)));
        if (h.u1 - h.u0 > 3) continue;
        f.glass(h.u0, h.u1, h.y0, h.y1, -0.3, { nu: 2, nv: 2, col: rgb(58, 66, 72), line: 0.05 });
        f.box('metal', h.u0 - 0.05, h.u1 + 0.05, h.y0 - 0.1, h.y0, 0, 0.12, post);
      }
      f.rect('metal', 2.3, 6.95, 59.4, 60, -0.2, post);
      f.letters('latte', 7.0, 55.4, 1.35, { col: rgb(196, 48, 48), side: rgb(110, 26, 28), d: 0.14, t: 0.22, fit: 6.9 });
      // an empty board's frame, stained where its bill hung
      for (const [a, b, c, d] of [[2.1, 7.2, 40.3, 40.45], [2.1, 7.2, 52.25, 52.4], [2.1, 2.25, 40.3, 52.4], [7.05, 7.2, 40.3, 52.4]]) f.box('metal', a, b, c, d, 0, 0.12, post, true);
      f.rect('metal', 2.25, 7.05, 40.45, 52.25, 0.03, L(rgb(192, 194, 192), 2.4, 1.33));
      for (const u of [17.2, 22.3, 26.9, 31.6]) f.box('metal', u - 0.12, u + 0.2, 57.5, H + 1.2, 0, 0.5, post, true);
      for (const u of [26.2, 31.6, 37, 42.6]) k.bar('metal', f.at(u, DECK - 0.5, -1.8), f.at(u, H, -1.8), 0.34, 0.34, post);
      for (const d of [-1.8, -5]) k.bar('metal', f.at(25.1, H - 0.2, d), f.at(f.len - 0.6, H - 0.2, d), 0.3, 0.42, post);
      // the folded skin comes round the corner
      f.plate('metal', [[0, 9.1], [2.4, 9.6], [4.2, 12.6], [2.8, 16.2], [0, 17.9]], 0.05, 0.9, L(rgb(222, 222, 218)), orange);
    } else f.rect('metal', 0, f.len, 0, H - 4.7, 0, white);
  }
  k.roof('metal', ring, DECK, 0.1, 0.3, white);
  plant(k, inset(ring, 9), DECK, 176);
}

/**
 * 양화로 153: a tower wrapped in level bands of purple and white sheet, thirteen of each, over four storeys of glass; a red shop
 * front under them. Read off the picture whose camera ukdo.py solved (tools/photo/ilex2.py): bands from 23.4 m, 2.62 m apart.
 */
export function stripeTower(k: Kit) {
  const ring: V2[] = [[-235, 91.5], [-253.6, 107.8], [-270.1, 89.9], [-269.4, 89.2], [-270.7, 87.4], [-251, 67.8], [-248.2, 65.3], [-235.3, 79.1], [-240.9, 85]];
  const Y0 = 23.4, P = 2.62, N = 13, H = Y0 + P * N, white = L(rgb(206, 204, 212), 2.6, 0), purple = L(rgb(90, 64, 122), 2.6, 0), blue = rgb(92, 134, 172), stone = L(rgb(150, 150, 154), 1.6, 0.8), dark = L(rgb(40, 40, 46), 1.4, 0);
  const front = new Face(k, [-253.6, 107.8], [-235, 91.5]);
  for (const f of k.faces(ring)) {
    const c = f.n[0] * front.n[0] + f.n[1] * front.n[1], main = c > 0.99 && f.len > 20;
    for (let i = 0; i < N; i++) {
      f.rect('metal', 0, f.len, Y0 + i * P, Y0 + i * P + 1.42, 0, purple);
      f.box('metal', 0, f.len, Y0 + i * P + 1.42, Y0 + (i + 1) * P, -0.05, 0.14, white);
    }
    if (main) {
      // two storeys of clear glass in white frames, the red front, the doors
      const n = 5, w = f.len / n;
      for (const [y0, y1] of [[17.6, 23.1], [12.6, 17.2]] as V2[]) {
        f.glass(0.2, f.len - 0.2, y0, y1, -0.4, { nu: 10, nv: 2, col: rgb(84, 112, 122), line: 0.025, use: 2 });
        k.detail(() => { for (let j = 0; j <= n; j++) f.box('metal', Math.max(0, j * w - 0.22), Math.min(f.len, j * w + 0.22), y0, y1, -0.4, 0.1, L(rgb(208, 214, 218))); });
      }
      f.box('metal', 0, f.len, 23.1, Y0, -0.4, 0.2, L(rgb(208, 214, 218)));
      f.box('metal', 0, f.len, 17.2, 17.6, -0.4, 0.2, L(rgb(208, 214, 218)));
      f.box('metal', 0, f.len, 12.1, 12.6, -0.4, 0.5, L(rgb(226, 226, 226)));
      f.box('metal', 0, f.len, 7, 12.1, -0.4, 0.42, L(rgb(186, 28, 36), 2.47, 2.55));
      f.letters('sport', f.len / 2, 8.7, 1.5, { col: rgb(250, 248, 246), side: rgb(110, 20, 24), d: 0.46, t: 0.2, day: 0.3, night: 1.4 });
      f.box('metal', 0, f.len, 6.4, 7, -0.6, 0.9, L(rgb(52, 50, 54)), true);
      f.glass(0, f.len, 4.4, 6.4, -0.5, { nu: 12, nv: 1, col: rgb(70, 84, 92), line: 0.03, use: 2 });
      fitOut(k, f, 0, f.len, 0.1, 4.4, -0.5, ['shoes', 'clothes'], 153);
      for (let j = 0; j <= n; j++) f.box('metal', Math.max(0, j * w - 0.3), Math.min(f.len, j * w + 0.3), 0, 6.4, -0.6, 0.12, L(rgb(168, 170, 174)));
    } else if (c > -0.9 && f.len > 12) {
      f.glass(0, f.len, 7, Y0 - 0.2, 0, { nu: Math.round(f.len / 1.5), nv: 7, col: blue, line: 0.028, use: 1 });
      f.box('metal', 0, f.len, Y0 - 0.2, Y0, 0, 0.12, L(rgb(120, 128, 136)));
      f.box('metal', 0, f.len, 6.3, 7, -0.1, 0.35, dark);
      f.rect('stone', 0, f.len, 0, 6.3, 0, stone);
      k.detail(() => {
        for (let j = 0; j < 4; j++) f.box('metal', 2 + j * 5.6, 5.4 + j * 5.6, 0.2, 3.1, 0, 0.08, L(rgb(96, 100, 106), 0, 0.12));
        // the stair's windows, boxed out near the back corner
        for (let j = 0; j < 9; j++) f.box('metal', 0.5, 1.7, 10 + j * 5.24, 12 + j * 5.24, 0, 0.45, L(rgb(58, 52, 78)));
      });
      if (c > -0.5 && f.a[0] < -260) f.letters('hongdae', f.len * 0.42, 54.6, 1.15, { col: rgb(204, 34, 48), side: rgb(110, 18, 28), d: 0.5, t: 0.3, day: 0.2, night: 1.4, down: 1.12 });
    } else f.rect('stone', 0, f.len, 0, Y0, 0, stone);
  }
  k.roof('metal', ring, H, 1.0, 0.3, white);
  plant(k, inset(ring, 5), H - 1, 153);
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
