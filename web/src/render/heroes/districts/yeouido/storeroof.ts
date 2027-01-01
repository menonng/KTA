// The roof the store hangs from: eight red trusses, each between two blocks, its outer head 9 m out over the pavement and tied
// down by four rods to red brackets at the wall's foot; its inner head holds the corners of three square shallow pyramids with a
// light in the middle of each, and strips of glass between and round them through which one looks down into the halls.
import { rgb, rng, shade, type Kit, type Look, type V2, type V3 } from '../../kit';
import { cap3, L } from './parts';
import { both, DARK, PALE, plan, q3, RED, rod, WHITE } from './storeparts';
import { C0, C1, CRANES, H, V0, V1, W0, W1, X0, X1 } from './storeplan';

const MID = 53.5, SQ = [9.4, 52, 94.6], HALF = 17.5, G = 45.2, EDGE = 45.7, TOP = 49.6, EYE = 5.2;
// (floodlit after dark: the red gives off a little of its own)
const red = L(RED), lit = { col: shade(RED, 0.92), aux: [0, 0.42, 0] as V3 }, dim = L(shade(RED, 0.78));

/** One truss. `s`: -1 towards 국제금융로, 1 towards the apartments. */
function truss(k: Kit, v: number, s: 1 | -1) {
  const p = plan(k), wall = s < 0 ? W0 : X1, U = (e: number) => wall + s * e, P = (e: number, y: number, w: number): V3 => p.p(U(e), y, v + w);
  // e: metres out of the wall. Outer head, belly (two plates, 8 m apart), inner head.
  const A = [8.6, 57], B = [-11.5, 43.6], D = [-28.6, 49.4], W = 3.9, N = 9;
  const top = (t: number): V3 => P(A[0] + (D[0] - A[0]) * t, A[1] + (D[1] - A[1]) * t, 0), tb = (A[0] - B[0]) / (A[0] - D[0]);
  const low = (t: number, g: number): V3 => t < tb ? P(A[0] + ((B[0] - A[0]) * t) / tb, A[1] - 1 + ((B[1] - A[1] + 1) * t) / tb, (g * W * t) / tb) : P(B[0] + ((D[0] - B[0]) * (t - tb)) / (1 - tb), B[1] + ((D[1] - 0.5 - B[1]) * (t - tb)) / (1 - tb), g * W * (1 - (t - tb) / (1 - tb)));
  k.bar('face', top(0), top(1), 0.62, 0.55, lit);
  for (const g of [-1, 1]) {
    // (plates deeper than wide)
    k.bar('face', low(0, g), low(tb, g), 0.45, 1.15, lit), k.bar('face', low(tb, g), low(1, g), 0.45, 1, lit);
    for (let i = 1; i < N; i++) {
      const t = i / N;
      k.bar('face', top(t), low(t, g), 0.24, 0.3, lit);
      if (i < N - 1) k.detail(() => k.bar('metal', top(t), low((i + 1) / N, g), 0.16, 0.18, red));
    }
    // the foot: four struts from the belly to the white house it stands on
    k.bar('metal', low(tb, g), P(B[0] - 3, 42.4, g * 4.4), 0.5, 0.6, red), k.bar('metal', low(tb, g), P(B[0] + 4, 42.4, g * 4.4), 0.5, 0.6, red);
    k.bar('metal', low(1, g * 0.2), P(-24.5, 43, g * 3.9), 0.4, 0.5, red);
  }
  k.detail(() => {
    for (let i = 1; i < N; i++) { const a = low(i / N, -1), b = low(i / N, 1); k.bar('metal', a, b, 0.2, 0.26, red); if (i > 1) k.bar('metal', low((i - 1) / N, i % 2 ? 1 : -1), low(i / N, i % 2 ? -1 : 1), 0.12, 0.12, dim); }
    // bolted plates at the joints of the top boom, the heads with their pins
    for (let i = 1; i < N; i++) { const q = top(i / N); k.box('metal', q[0], q[1] - 0.36, q[2], 0.42, 0.7, 0.42, p.yaw, dim, true); }
    for (const t of [0, 1]) { const q = top(t); k.box('metal', q[0], q[1] - 1.1, q[2], 0.62, 1.7, 0.55, p.yaw, red, true); k.bar('metal', p.p(U(t ? D[0] : A[0]), q[1] + 0.2, v - 0.9), p.p(U(t ? D[0] : A[0]), q[1] + 0.2, v + 0.9), 0.3, 0.3, dim); }
    // a lamp on the boom that dyes the red after dark
    const l = top(0.55); k.box('face', l[0], l[1] + 0.3, l[2], 0.22, 0.22, 0.22, p.yaw, { col: rgb(226, 150, 190), aux: [0.05, 2.4, 0] });
  });
  // rods: two pairs from a fork under the outer head to the brackets 5.4 m over the pavement
  for (const g of [-1, 1]) {
    for (const q of [-0.28, 0.28]) rod(k, P(A[0] - 0.3, A[1] - 3.2, g * 0.75 + q * 0.6), P(1.9, 5.3, g * 4.7 + q), 0.065, L(rgb(178, 74, 56)), 5);
    k.bar('metal', P(A[0], A[1] - 0.5, g * 0.35), P(A[0] - 0.3, A[1] - 3.4, g * 0.75), 0.3, 0.42, red);
    k.detail(() => { for (const q of [-0.28, 0.28]) { const a = P(A[0] - 0.3, A[1] - 3.2, g * 0.75 + q * 0.6), b = P(1.9, 5.3, g * 4.7 + q), m = (t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; for (const t of [0.01, 0.34, 0.67, 0.965]) rod(k, m(t), m(t + 0.03), 0.12, red, 6); } });
  }
  // the inner head's hangers to the corners of the two squares beside it
  for (const g of [-1, 1]) {
    const e = s < 0 ? MID - HALF : MID + HALF, c = SQ.map((m) => [m - HALF, m + HALF]).flat().filter((q) => Math.sign(q - v) === g && Math.abs(q - v) < 7)[0];
    if (c === undefined) continue;
    const h = P(D[0], D[1] - 0.4, 0), q = p.p(e, EDGE + 1, c);
    rod(k, h, q, 0.19, red, 7);
    k.detail(() => { k.box('metal', q[0], q[1] - 0.9, q[2], 0.5, 1, 0.5, p.yaw + 0.78, L(WHITE)); rod(k, [h[0] + (q[0] - h[0]) * 0.8, h[1] + (q[1] - h[1]) * 0.8, h[2] + (q[2] - h[2]) * 0.8], q, 0.34, L(WHITE), 7); });
  }
  // the slot it lies in: a deck with a stair and rails, a house for the lift
  const Y = 42.3, a = Math.min(U(-3.7), U(-26)), b = Math.max(U(-3.7), U(-26));
  k.cap('conc', p.rect(a, b, v - 5.2, v + 5.2), Y, L(rgb(122, 122, 118), 2, 2));
  k.detail(() => {
    for (let i = 0; i < 12; i++) { const q = p.p(U(-5.2 - i * 0.32), Y, v + 3.6); k.box('metal', q[0], Y + i * 0.3, q[2], 0.17, 0.05, 0.9, p.yaw, L(rgb(168, 172, 174), 0.1, 0.1), true); }
    for (const w of [2.7, 4.5]) for (const h of [0, 0.5, 1]) k.bar('metal', p.p(U(-5), Y + h, v + w), p.p(U(-9), Y + 3.7 + h, v + w), 0.05, 0.05, L(rgb(186, 190, 192)));
    for (const h of [0.55, 1.1]) for (const w of [-4.9, 4.9]) k.bar('metal', p.p(U(-10), Y + h, v + w), p.p(U(-25.5), Y + h, v + w), 0.05, 0.05, L(rgb(186, 190, 192)));
    k.box('metal', ...p.p(U(-19), Y, v), 2.2, 2.2, 1.6, p.yaw, L(PALE, 1.1, 1.1));
    for (const w of [-1.2, 0, 1.2]) { const q = p.xz(U(-23.4), v + w); k.tube('metal', q[0], q[1], 0.45, Y, Y + 2.4, L(rgb(176, 180, 182)), 12), k.tube('metal', q[0], q[1], 0.5, Y + 2.4, Y + 2.6, L(DARK), 12); }
  });
}
/** A sheet of roof glass between four points with its bars. */
function pane(k: Kit, a: V3, b: V3, c: V3, d: V3, nu: number, nv: number) {
  q3(k, 'pane', a, b, c, d, [0, 1, 0], { col: [1, 1, 1], aux: [0.16, 1.15, 0] });
  const m = (p: V3, q: V3, t: number): V3 => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t + 0.05, p[2] + (q[2] - p[2]) * t], w = L(rgb(168, 180, 180));
  k.detail(() => { for (let i = 0; i <= nu; i++) k.bar('metal', m(a, b, i / nu), m(d, c, i / nu), 0.11, 0.16, w); for (let j = 0; j <= nv; j++) k.bar('metal', m(a, d, j / nv), m(b, c, j / nv), 0.09, 0.14, w); });
}

/** Panels, turf, hatches and pipes of one block's roof. */
function block(k: Kit, u0: number, u1: number, v0: number, v1: number, inner: number, seed: number) {
  const p = plan(k), R = rng(seed), s = Math.sign(inner - (u0 + u1) / 2);
  k.roof('metal', p.rect(u0, u1, v0, v1), H, 0.7, 0.45, L(rgb(170, 174, 176), 2.9, 0), L(rgb(72, 61, 47), 0, 0));
  const y = H - 0.45, o0 = u0 + 1.6, o1 = u1 - 1.6, a = s > 0 ? o0 : o0 + 4.6, b = s > 0 ? o1 - 4.6 : o1, w = v1 - v0 - 3.2, nv = Math.max(1, Math.round(w / 7)), nu = 4, hatch = nv > 2 ? 1 + Math.floor(R() * 2) : -1;
  for (let i = 0; i < nv; i++) for (let j = 0; j < nu; j++) {
    const va = v0 + 1.6 + (i * w) / nv + 0.25, vb = v0 + 1.6 + ((i + 1) * w) / nv - 0.25, ua = a + ((b - a) * j) / nu + 0.25, ub = a + ((b - a) * (j + 1)) / nu - 0.25, white = i === hatch && j === (s > 0 ? 2 : 1);
    if (white) { k.block('metal', p.rect(ua, ub, va, vb), y - 0.2, y + 0.5, L(rgb(196, 198, 196), 3, 3)); continue; }
    cap3(k, 'metal', [p.p(ua, y + 0.25, va), p.p(ub, y + 0.25, va), p.p(ub, y + 0.6, vb), p.p(ua, y + 0.6, vb)], [0, 1, 0], L(rgb(56, 64, 78), 1.05, 1.7));
    k.detail(() => { for (const u of [ua, (ua + ub) / 2, ub]) k.bar('metal', p.p(u, y + 0.27, va), p.p(u, y + 0.62, vb), 0.07, 0.07, L(rgb(170, 176, 182))); for (const [v, h] of [[va, 0.27], [vb, 0.62]]) k.bar('metal', p.p(ua, y + h, v), p.p(ub, y + h, v), 0.07, 0.07, L(rgb(170, 176, 182))); });
  }
  k.detail(() => {
    if (nv > 2) for (let i = 0; i < 3; i++) { const q = p.p((s > 0 ? b + 1.2 : a - 1.2) + 0.2 * i, y, v0 + 6 + i * (w / 3.4) + R() * 2); k.box('metal', q[0], q[1] - 0.2, q[2], 1.1, 1.3, 1.5, p.yaw, L(rgb(190, 192, 190), 0.6, 0)), k.tube('metal', q[0], q[2], 0.5, q[1] + 1.1, q[1] + 1.6, L(rgb(168, 172, 172)), 12); }
    for (const v of [v0 + 0.25, v1 - 0.25]) for (const h of [0.5, 1]) k.bar('metal', p.p(u0, H + h, v), p.p(u1, H + h, v), 0.05, 0.05, L(rgb(164, 168, 170)));
  });
}

export function storeRoof(k: Kit) {
  const p = plan(k);
  for (const v of CRANES) truss(k, v, -1), truss(k, v, 1);
  // ten blocks
  const cut = [V0, CRANES[0] - 6, CRANES[0] + 6, CRANES[1] - 6, CRANES[1] + 6, CRANES[2] - 6, CRANES[2] + 6, CRANES[3] - 6, CRANES[3] + 6, V1];
  for (let i = 0; i < 5; i++) block(k, W0 - 0.5, W1, cut[i * 2], cut[i * 2 + 1], W1, 40 + i), block(k, X0, X1 + 0.5, cut[i * 2], cut[i * 2 + 1], X0, 50 + i);
  // flanks of the slots
  for (const c of cut.slice(1, -1)) for (const [a, b] of [[W0 - 0.5, W1], [X0, X1 + 0.5]]) both(k, 'metal', p.p(a, 40, c), p.p(b, 40, c), p.p(b, H, c), p.p(a, H, c), L(rgb(164, 168, 171), 2.9, 1.15));
  // ---- the court: strips of glass along both wings, across the ends and between the squares
  const u0 = W1, u1 = X0, a = MID - HALF, b = MID + HALF, strip = (x0: number, x1: number, v0: number, v1: number) => pane(k, p.p(x0, G, v0), p.p(x1, G, v0), p.p(x1, G, v1), p.p(x0, G, v1), Math.max(1, Math.round((x1 - x0) / 3.5)), Math.round((v1 - v0) / 1.5));
  strip(u0, a, C0, C1), strip(b, u1, C0, C1);
  const gaps: V2[] = [[C0, SQ[0] - HALF], [SQ[0] + HALF, SQ[1] - HALF], [SQ[1] + HALF, SQ[2] - HALF], [SQ[2] + HALF, C1]];
  for (const [v0, v1] of gaps) pane(k, p.p(a, G, v0), p.p(b, G, v0), p.p(b, G, v1), p.p(a, G, v1), 24, Math.max(2, Math.round((v1 - v0) / 3.5)));
  // the warmth of the lit halls that stands in the glass after dark
  { const g: Look = { col: rgb(196, 148, 72), aux: [0, 0, 0] }, glow = (x0: number, x1: number, v0: number, v1: number) => q3(k, 'wash', p.p(x0, G + 0.02, v0), p.p(x1, G + 0.02, v0), p.p(x1, G + 0.02, v1), p.p(x0, G + 0.02, v1), [0, 1, 0], g); glow(u0, a, C0, C1), glow(b, u1, C0, C1); for (const [v0, v1] of gaps) glow(a, b, v0, v1); }
  // white gutters round every sheet
  const wb = L(rgb(190, 194, 194), 3, 0);
  for (const u of [u0 + 0.3, a, b, u1 - 0.3]) k.bar('metal', p.p(u, G + 0.1, C0), p.p(u, G + 0.1, C1), 0.6, 0.55, wb);
  for (const v of [C0, C1, ...gaps.flat()]) k.bar('metal', p.p(u0, G + 0.1, v), p.p(u1, G + 0.1, v), 0.5, 0.5, wb);
  // ends of the court over the terraces: glass from there to the roof
  for (const f of [p.face(X0, C0, W1, C0), p.face(W1, C1, X0, C1)]) { const w = f.len; f.pane(0, w, 30.5, G, 0, 0.16, 1.1); for (const y of [30.5, 35.4, 40.3]) f.box('metal', 0, w, y - 0.1, y + 0.1, -0.15, 0.15, wb, true); k.detail(() => { for (let i = 0; i <= 28; i++) f.box('metal', (i * w) / 28 - 0.05, (i * w) / 28 + 0.05, 30.5, G, -0.1, 0.1, wb, true); for (const y of [33, 38, 42.7]) f.box('metal', 0, w, y - 0.05, y + 0.05, -0.08, 0.08, wb, true); }); }
  // ---- three squares: turf on shallow slopes, white ridges, a gangway up the middle of each side, the light
  for (const m of SQ) {
    const R = p.rect(a, b, m - HALF, m + HALF), Q = p.rect(MID - EYE, MID + EYE, m - EYE, m + EYE), up = (q: V2, y: number): V3 => [q[0], y, q[1]];
    for (let j = 0; j < 4; j++) {
      const r0 = R[j], r1 = R[(j + 1) % 4], s0 = Q[j], s1 = Q[(j + 1) % 4], half = (q: V2, r: V2): V2 => [(q[0] + r[0]) / 2, (q[1] + r[1]) / 2], turf = L(rgb(70, 59, 46), 0, 0);
      cap3(k, 'conc', [up(r0, EDGE), up(r1, EDGE), up(s1, TOP), up(s0, TOP)], [0, 1, 0], turf);
      // the white soffit one sees from inside, drawn in folds
      const S = (t: number, y: number, e: number): V3 => { const x = [r0[0] + (r1[0] - r0[0]) * t, r0[1] + (r1[1] - r0[1]) * t], z = [s0[0] + (s1[0] - s0[0]) * t, s0[1] + (s1[1] - s0[1]) * t]; return [x[0] + (z[0] - x[0]) * e, y, x[1] + (z[1] - x[1]) * e]; };
      for (let i = 0; i < 4; i++) q3(k, 'inn', S(0, EDGE - 1.1 + i * 0.95, i / 4), S(1, EDGE - 1.1 + i * 0.95, i / 4), S(1, EDGE - 1.1 + (i + 1) * 0.95, (i + 0.94) / 4), S(0, EDGE - 1.1 + (i + 1) * 0.95, (i + 0.94) / 4), [0, -1, 0], { col: rgb(206, 206, 202), aux: [0.12, 1.1, 1] });
      k.bar('metal', up(r0, EDGE + 0.15), up(s0, TOP + 0.15), 1, 0.35, wb), k.bar('metal', up(r0, EDGE), up(r1, EDGE), 0.7, 1.2, wb);
      k.bar('inn', up(r0, EDGE - 1.2), up(s0, TOP - 1), 0.4, 0.4, { col: shade(RED, 0.62), aux: [0.04, 1.4, 1] });
      const ma = up(half(r0, r1), EDGE + 0.2), mb = up(half(s0, s1), TOP + 0.2); k.bar('metal', ma, mb, 0.9, 0.12, L(rgb(150, 156, 158), 0.4, 0.4));
      k.detail(() => { const n: V3 = [(mb[2] - ma[2]) / 12.3, 0, -(mb[0] - ma[0]) / 12.3]; for (const g of [-0.45, 0.45]) for (const h of [0.5, 1]) k.bar('metal', [ma[0] + n[0] * g, ma[1] + h, ma[2] + n[2] * g], [mb[0] + n[0] * g, mb[1] + h, mb[2] + n[2] * g], 0.05, 0.05, L(rgb(180, 184, 186))); });
      // the light: an upstand and a low pyramid of glass
      k.bar('metal', up(s0, TOP + 0.5), up(s1, TOP + 0.5), 0.6, 1.4, wb);
      const c = p.p(MID, TOP + 2.6, m), g0 = up(s0, TOP + 1.2), g1 = up(s1, TOP + 1.2); k.tri('pane', c, g0, g1, { col: [1, 1, 1], aux: [0.16, 1.2, 0] }), k.tri('pane', c, g1, g0, { col: [1, 1, 1], aux: [0.16, 1.2, 0] }), k.bar('metal', g0, c, 0.24, 0.24, wb);
      k.detail(() => { for (let i = 1; i < 7; i++) { const t = i / 7, e: V3 = [g0[0] + (g1[0] - g0[0]) * t, g0[1], g0[2] + (g1[2] - g0[2]) * t], q = 1 - Math.abs(t - 0.5) * 2, h: V3 = [e[0] + (c[0] - (g0[0] + g1[0]) / 2) * q, e[1] + (c[1] - e[1]) * q, e[2] + (c[2] - (g0[2] + g1[2]) / 2) * q]; k.bar('metal', e, h, 0.09, 0.12, wb); } });
    }
  }
  // gangways over the glass from both wings to the squares
  k.detail(() => { for (const m of SQ) for (const [x0, x1] of [[u0, a], [b, u1]]) { k.bar('metal', p.p(x0, G + 0.7, m), p.p(x1, G + 0.7, m), 1, 0.12, L(rgb(150, 156, 158), 0.4, 0.4)); for (const g of [-0.5, 0.5]) for (const h of [1.2, 1.7]) k.bar('metal', p.p(x0, G + h, m + g), p.p(x1, G + h, m + g), 0.05, 0.05, L(rgb(180, 184, 186))); } });
}
