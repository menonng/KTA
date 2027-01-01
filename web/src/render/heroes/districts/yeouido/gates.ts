// The two glass gates of YFC MALL: faceted halls of clear glass on leaning steel tubes, a doorway of stainless steel
// standing out of each, moving stairs down to the mall inside, the lawn and the paved ways before them.
import { disc, guest, I } from '../../indoors';
import { Face, rgb, rng, shade, type Kit, type Look, type RGB, type V2, type V3 } from '../../kit';
import { BLACK, DARK, door, L, Plan, STEEL } from './parts';
import { bench, bollards, camera, paving, post } from './street';

const mid = (p: V3, q: V3, t: number): V3 => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
const on = (a: V3, b: V3, c: V3, d: V3, s: number, t: number) => mid(mid(a, b, s), mid(d, c, s), t);
const WHITE = rgb(184, 176, 160), inn = (c: RGB, g = 0.08): Look => ({ col: c, aux: [g, 1, 0.5] });
type Q = [V3, V3, V3, V3];

/** Clear glass between four points: panes on thin bars, clamps where they meet. */
function sheet(k: Kit, [a, b, c, d]: Q, nu: number, nv: number, o: { dark?: number; mirror?: number; col?: RGB; w?: number } = {}) {
  k.quad('pane', a, b, c, d, { col: [1, 1, 1], aux: [o.dark ?? 0.22, o.mirror ?? 2, 0] });
  const l = L(o.col ?? rgb(150, 160, 158)), w = o.w ?? 0.06;
  k.detail(() => {
    for (let i = 0; i <= nu; i++) k.bar('metal', mid(a, b, i / nu), mid(d, c, i / nu), w, w * 1.6, l);
    for (let j = 0; j <= nv; j++) k.bar('metal', mid(a, d, j / nv), mid(b, c, j / nv), w, w * 1.6, l);
  });
  // (the rim is a deeper section: it draws the building's outline)
  for (const [p, q] of [[a, b], [b, c], [c, d], [d, a]]) k.bar('metal', p, q, 0.14, 0.16, L(shade(o.col ?? rgb(150, 160, 158), 0.92)));
}
/** What carries the roof: round beams across, a second layer leaning the other way, rows of white slats under the glass. */
function roofing(k: Kit, [a, b, c, d]: Q, n: number, down: number, slats: number) {
  const low = (p: V3, e: number): V3 => [p[0], p[1] - e, p[2]];
  for (let i = 0; i <= n; i++) k.bar('inn', low(mid(a, b, i / n), down), low(mid(d, c, (i + (i % 2 ? 0.45 : -0.35)) / n), down), 0.26, 0.26, inn(WHITE));
  for (let i = 0; i < n; i++) k.bar('inn', low(mid(a, b, (i + 1) / n), down + 0.16), low(mid(d, c, i / n), down + 0.16), 0.2, 0.2, inn(shade(WHITE, 0.92)));
  for (const t of [0.34, 0.67]) k.bar('inn', low(mid(a, d, t), down + 0.1), low(mid(b, c, t), down + 0.1), 0.2, 0.2, inn(WHITE));
  k.detail(() => {
    const len = Math.hypot(a[0] - d[0], a[1] - d[1], a[2] - d[2]), m = Math.round(len / 0.62), R = rng(n * 7 + slats);
    for (let j = 1; j < m; j++) for (let i = 0; i < slats; i++) { if (R() < 0.18) continue; const s = (i + 0.12 + (j % 2) * 0.1) / slats, e = (i + 0.72 + (j % 2) * 0.1) / slats; k.bar('inn', low(on(a, b, c, d, s, j / m), 0.1), low(on(a, b, c, d, e, j / m), 0.1), 0.3, 0.03, inn(rgb(206, 206, 196), 0.1)); }
  });
}
/** Pairs of leaning tubes, foot to eaves, on a round plate. */
function legs(k: Kit, foot: (s: number) => V3, head: (s: number) => V3, n: number, w = 0.3) {
  for (let i = 0; i < n; i++) {
    const s = (i + 0.5) / n, f = foot(s), e = 0.42 / n;
    for (const g of [-1, 1]) k.bar('inn', f, head(Math.min(1, Math.max(0, s + g * e))), w, w, inn(WHITE));
    k.detail(() => k.tube('inn', f[0], f[2], 0.34, 0.05, 0.14, inn(shade(WHITE, 0.8)), 12));
  }
}
/** A rail of glass on steel posts under a hand of wood. */
function balustrade(k: Kit, a: V2, b: V2) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 1.5)), A: V3 = [a[0], 0.08, a[1]], B: V3 = [b[0], 0.08, b[1]], up = (p: V3, y: number): V3 => [p[0], y, p[2]];
  for (const [p, q] of [[A, B], [B, A]]) k.quad('pane', p, q, up(q, 1.02), up(p, 1.02), { col: [1, 1, 1], aux: [0.08, 1.2, 0] });
  k.bar('inn', up(A, 1.1), up(B, 1.1), 0.12, 0.07, inn(rgb(156, 118, 78)));
  for (let i = 0; i <= n; i++) { const p = mid(A, B, i / n); k.bar('inn', up(p, 0.02), up(p, 1.08), 0.06, 0.03, inn(rgb(130, 134, 134))); }
  k.bar('inn', up(A, 0.1), up(B, 0.1), 0.16, 0.16, inn(rgb(200, 200, 194)));
}
/**
 * The opening down to the mall, glowing from the shops below. (The ground of the map cannot be cut: the floor below is laid flat
 * in the opening, and what goes down into it ends at its surface.)
 */
function well(k: Kit, p: Plan, u0: number, u1: number, v0: number, v1: number, seed: number) {
  const P = (u: number, y: number, v: number) => p.p(u, y, v), R = rng(seed), rect = (a: number, b: number, c: number, d: number, y: number, l: Look) => k.cap('inn', p.rect(a, b, c, d), y, l);
  rect(u0, u1, v0, v1, 0.055, { col: rgb(196, 184, 162), aux: [0.12, 5, 0.8] });
  k.detail(() => {
    for (let i = 0; i < 70; i++) { const u = u0 + 1.4 + R() * (u1 - u0 - 3.4), v = v0 + 1.2 + R() * (v1 - v0 - 3), t = R() < 0.5; rect(u, u + (t ? 0.9 : 0.2), v, v + (t ? 0.2 : 0.9), 0.06, { col: R() < 0.8 ? rgb(58, 54, 50) : rgb(138, 96, 60), aux: [0, 5, 0.8] }); }
    // the lit shop fronts round the floor below
    for (const [a, b, c, d] of [[u0, u1, v0, v0 + 1], [u0, u1, v1 - 1, v1], [u0, u0 + 1, v0 + 1, v1 - 1], [u1 - 1, u1, v0 + 1, v1 - 1]]) { const n = Math.max(1, Math.round(Math.max(b - a, d - c) / 2.6)), w = b - a > d - c; for (let i = 0; i < n; i++) { const s = i / n, e = (i + 0.9) / n; rect(w ? a + (b - a) * s : a, w ? a + (b - a) * e : b, w ? c : c + (d - c) * s, w ? d : c + (d - c) * e, 0.07, { col: [rgb(216, 158, 92), rgb(206, 190, 160), rgb(150, 100, 64)][Math.floor(R() * 3)], aux: [0.9, 4, 1] }); } }
    const vs = (v0 + v1) / 2;
    const q = (u: number, v: number) => p.xz(u, v);
    balustrade(k, q(u0, v0), q(u1, v0)), balustrade(k, q(u1, v0), q(u1, v1)), balustrade(k, q(u1, v1), q(u0, v1));
    balustrade(k, q(u0, v0), q(u0, vs - 1.75)), balustrade(k, q(u0, vs + 1.75), q(u0, v1));
    // two moving stairs side by side: landing, comb, treads going under, glass sides with black hands
    for (const [e, dn] of [[-0.85, 1], [0.85, 0]]) {
      const v = vs + e;
      rect(u0 - 1.1, u0 + 0.5, v - 0.5, v + 0.5, 0.075, inn(rgb(136, 140, 140))), rect(u0 + 0.5, u0 + 0.62, v - 0.5, v + 0.5, 0.078, inn(rgb(176, 146, 74)));
      for (let i = 0; i < 9; i++) rect(u0 + 0.64 + i * 0.4, u0 + 1 + i * 0.4, v - 0.48, v + 0.48, 0.076, inn(shade(rgb(120, 124, 124), 0.95 - i * 0.07), 0.05));
      for (const g of [-0.62, 0.62]) {
        const S: [number, number][] = [[-1.2, 1], [0.7, 1], [2.5, 0]];
        for (let i = 0; i < 2; i++) { const [x0, y0] = S[i], [x1, y1] = S[i + 1]; for (const r of [0, 1]) { const A = P(u0 + (r ? x1 : x0), r ? y1 : y0, v + g), B = P(u0 + (r ? x0 : x1), r ? y0 : y1, v + g); k.quad('pane', [A[0], 0.08, A[2]], [B[0], 0.08, B[2]], B, A, { col: [1, 1, 1], aux: [0.12, 1.2, 0] }); } k.bar('inn', P(u0 + x0, y0 + 0.03, v + g), P(u0 + x1, y1 + 0.03, v + g), 0.09, 0.07, inn(rgb(26, 27, 29), 0)); }
        k.bar('inn', P(u0 - 1.2, 1.02, v + g), P(u0 - 1.2, 0.1, v + g), 0.09, 0.1, inn(rgb(26, 27, 29), 0)), k.bar('inn', P(u0 - 1.2, 0.16, v + g), P(u0 + 2.2, 0.16, v + g), 0.14, 0.2, inn(rgb(150, 154, 154)));
      }
      for (const [x, y] of dn ? [[1.5, -0.42], [2.5, -1.02]] : [[1.9, -0.66]]) { const c = P(u0 + x, y, v); guest(k, c[0], c[1], c[2], p.yaw + (dn ? 1.57 : -1.57), false, [rgb(44, 50, 62), rgb(164, 152, 138), rgb(96, 60, 54)][Math.floor(x) % 3], rgb(26, 22, 21), 3); }
    }
  });
}
/** The doorway: a frame of stainless steel, flared at its sides, a row of glass doors set back in it and another behind. */
function portal(f: Face, u: number, w: number, h: number, d0: number, d1: number, id: 'yeouido_mall', th: number, wing: number) {
  const k = f.k, s = L(rgb(176, 173, 168), 1.5, 0), dk = L(rgb(150, 148, 144), 1.5, 0), a = u - w / 2, b = u + w / 2, t = 1.05, e = d1 - 1.9;
  const at = (x: number, y: number, z: number) => f.at(x, y, z), W = wing;
  // outside sheets
  k.quad('metal', at(a, h, d0), at(a, h, d1), at(b, h, d1), at(b, h, d0), dk);
  k.quad('metal', at(a, 0, d0), at(a, 0, d1), at(a, h, d1), at(a, h, d0), dk), k.quad('metal', at(b, 0, d1), at(b, 0, d0), at(b, h, d0), at(b, h, d1), dk);
  // the front lip and the splayed insides
  f.rect('metal', a, a + 0.16, 0, h, d1, s), f.rect('metal', b - 0.16, b, 0, h, d1, s), f.rect('metal', a + 0.16, b - 0.16, h - 0.75, h, d1, s);
  const A = a + t + W, B = b - t - W, H = h - t;
  k.quad('metal', at(a + 0.16, 0, d1), at(A, 0, e), at(A, H, e), at(a + 0.16, h - 0.75, d1), s), k.quad('metal', at(B, 0, e), at(b - 0.16, 0, d1), at(b - 0.16, h - 0.75, d1), at(B, H, e), s);
  k.quad('metal', at(A, H, e), at(B, H, e), at(b - 0.16, h - 0.75, d1), at(a + 0.16, h - 0.75, d1), s);
  k.detail(() => { f.wash(a + 0.16, b - 0.16, h - 0.01, h - 1.1, d1 + 0.005, rgb(92, 84, 70)); for (let q = -2; q <= 2; q++) f.box('metal', u + q * w * 0.12 - 0.12, u + q * w * 0.12 + 0.12, h + 0.02, h + 0.1, d1 - 0.1, d1 + 0.2, L(rgb(90, 92, 94))); });
  f.letters(id, u, h - 0.62, th * 0.8, { col: rgb(38, 38, 40), d: d1 + 0.01, t: 0.06, day: 0, night: 0.1 });
  f.pane(A, B, 0.05, H, e, 0.12, 1.2);
  // the lobby between two rows of doors
  const z = e - 3.2, q = (c: RGB, g: number): Look => ({ col: c, aux: [g, 2, 1] });
  k.quad('inn', at(A, 0.06, e), at(B, 0.06, e), at(B, 0.06, z), at(A, 0.06, z), q(rgb(92, 90, 88), 0.02)), k.quad('inn', at(A, H, z), at(B, H, z), at(B, H, e), at(A, H, e), q(rgb(206, 200, 188), 0.3));
  k.detail(() => {
    const n = Math.round((B - A) / 2.15);
    for (let i = 0; i < n; i++) for (const y of [e + 0.02, z]) door(f, A + ((i + 0.5) * (B - A)) / n, 0.04, y, 2, Math.min(2.4, H - 0.2));
    f.box('metal', A, B, 2.5, 2.62, e - 0.05, e + 0.08, L(STEEL)), f.box('metal', A, B, H - 0.08, H, e - 0.05, e + 0.08, L(STEEL));
    for (let x = A + 0.8; x < B; x += 1.6) disc(k, at(x, H - 0.02, (e + z) / 2), 0.1, I(rgb(255, 238, 208), 1, 3.4), 8), disc(k, at(x, h - 0.86, d1 - 0.5), 0.05, I(rgb(255, 238, 208), 0.2, 3.2), 7);
    k.cap('stone', [f.xz(A, e - 0.3), f.xz(B, e - 0.3), f.xz(B, e + 1.5), f.xz(A, e + 1.5)], 0.055, L(rgb(50, 50, 50), 0.12, 0));
    f.wash(A, B, H, 0.1, e + 0.12, rgb(96, 82, 58));
    f.box('metal', a + 0.5, a + 0.9, 1.35, 1.62, d1, d1 + 0.02, L(BLACK)), camera(f, b - 0.5, h - 0.5, d1 - 0.1);
    for (const [x, y] of [[0.24, 2.4], [0.43, 3.3], [0.66, 2.1]] as V2[]) { const c = at(A + (B - A) * x, 0.04, e + y); guest(k, c[0], c[1], c[2], Math.atan2(f.n[0], f.n[1]) + (x > 0.5 ? 3.1 : 0.2), false, [rgb(60, 66, 78), rgb(176, 168, 154), rgb(88, 46, 44)][Math.round(x * 4) % 3], rgb(26, 22, 21), 0.2); }
  });
}
/** People about the hall. */
function folk(k: Kit, pts: V2[], seed: number) {
  const R = rng(seed), C = [rgb(40, 46, 58), rgb(170, 160, 144), rgb(110, 60, 52), rgb(70, 84, 72), rgb(198, 194, 186), rgb(84, 88, 102)];
  k.detail(() => { for (const [x, z] of pts) guest(k, x, 0.07, z, R() * 6.28, false, C[Math.floor(R() * C.length)], R() < 0.7 ? rgb(24, 21, 20) : rgb(52, 38, 30), 2); });
}
/** A dark pylon with the list of floors, lit. */
function pylon(f: Face, u: number, d: number) {
  f.box('metal', u - 0.45, u + 0.45, 0, 2.5, d, d + 0.16, L(BLACK), true);
  f.pic('yfc_floors', u - 0.4, u + 0.4, 0.75, 2.1, d + 0.165, 0.9, 0.2);
}
/** Grass: short blades are the ground's own; round it a strip of stone. */
function lawn(k: Kit, pts: V2[]) {
  k.ring('stone', pts, -0.3, 0.1, L(rgb(140, 140, 136), 1.2, 0)), k.cap('conc', pts, 0.1, L(rgb(58, 70, 38)));
  k.detail(() => pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; k.bar('stone', [p[0], 0.08, p[1]], [q[0], 0.08, q[1]], 0.18, 0.12, L(rgb(150, 150, 146), 1.2, 0)); }));
}

/**
 * The gate by the lawn: 58 m of clear glass, its edge 10 m up at the north end, 5.8 m over the doorway, 8.2 m again and
 * down to the grass at the south; heights against the 3.4 m doorway on photographs (the designers' and skyscrapercenter's).
 */
export function gateNorth(k: Kit) {
  const A: V2 = [2.45, 3475], B: V2 = [-17.55, 3529.95], p = new Plan(k, B, A), l = Math.hypot(A[0] - B[0], A[1] - B[1]);
  // (u from the south end; v into the building)
  const S = [0, 0.06, 0.34, 0.57, 1].map((s) => s * l), T = [0.5, 1.6, 8.2, 5.8, 10], D = [16, 19, 24, 25, 24];
  const fr = (i: number, y = T[i]) => p.p(S[i], y, 0), bk = (i: number, y = T[i] * 0.72 + 0.3) => p.p(S[i], y, D[i]);
  const f0 = p.face(0, 0, l, 0), flip = f0.n[0] > 0, out = flip ? p.face(l, 0, 0, 0) : f0;
  const way = (a: V3, b: V3, c: V3, d: V3): Q => (flip ? [b, a, d, c] : [a, b, c, d]), gap: V2 = [(S[2] + S[3] + 4) / 2 - 3.9, (S[2] + S[3] + 4) / 2 + 3.9];
  for (let i = 0; i + 1 < S.length; i++) {
    const n = Math.max(1, Math.round((S[i + 1] - S[i]) / 2)), hi = i > 1 ? 4 : 3;
    sheet(k, way(fr(i, 0), fr(i + 1, 0), fr(i + 1), fr(i)), n, hi);
    const R = way(fr(i), fr(i + 1), bk(i + 1), bk(i));
    sheet(k, R, n, 8, { dark: 0.3 });
    if (i) roofing(k, [fr(i), fr(i + 1), bk(i + 1), bk(i)], Math.max(2, Math.round(n / 2.4)), 0.34, n);
    sheet(k, way(bk(i + 1, 0), bk(i, 0), bk(i), bk(i + 1)), n, 2, { dark: 0.4 });
    if (i) legs(k, (s) => mid(p.p(S[i], 0.05, 1.7), p.p(S[i + 1], 0.05, 1.7), s), (s) => { const q = mid(fr(i), fr(i + 1), s), g = mid(bk(i), bk(i + 1), s); return mid([q[0], q[1] - 0.4, q[2]], [g[0], g[1] - 0.4, g[2]], 0.06); }, Math.max(1, Math.round((S[i + 1] - S[i]) / 5)));
  }
  sheet(k, [fr(4, 0), bk(4, 0), bk(4), fr(4)], 8, 4);
  legs(k, (s) => mid(p.p(l - 1, 0.05, 2), p.p(l - 1, 0.05, 22), s), (s) => mid(fr(4, 9.4), bk(4, 6.9), s), 4);
  // a floor of pale polished stone with little round lights in it, the opening with the moving stairs
  k.cap('inn', p.rect(0.5, l - 0.3, 0.3, 23), 0.05, { col: rgb(172, 160, 140), aux: [0.05, 2, 0.8] });
  k.detail(() => { const R = rng(4); for (let i = 0; i < 22; i++) { const q = p.xz(l * 0.5 + R() * l * 0.46, 1.5 + R() * 20); disc(k, [q[0], 0.06, q[1]], 0.1, I(rgb(120, 120, 116), 2, 0.1), 9); } });
  well(k, p, l * 0.16, l * 0.47, 6, 18.5, 3), well(k, p, l * 0.66, l * 0.93, 7, 19, 8);
  folk(k, [[l * 0.55, 6], [l * 0.53, 12], [l * 0.57, 14], [l * 0.3, 3.6], [l * 0.33, 3.8], [l * 0.62, 17], [l * 0.75, 4.4], [l * 0.86, 4.6], [l * 0.5, 20], [l * 0.22, 4]].map(([u, v]) => p.xz(u, v)), 17);
  const U = (gap[0] + gap[1]) / 2, X = flip ? l - U : U;
  portal(out, X, 9.4, 3.7, -0.6, 1.9, 'yeouido_mall', 0.5, 0.2);
  // ---- before it (out of the front is -v): the paved axis with its pale strips, the lawns, long low seats of black stone, low green
  const edge = (u: number) => -(25.5 - (u / l) * 15), N = (u: number, v: number) => p.xz(u, v), lines: [V2, V2][] = [];
  for (let v = -3.5; v > edge(U) + 2; v -= 4.4) lines.push([N(U - 4.6, v), N(U + 4.6, v)]);
  paving(k, [N(U - 4.6, -0.2), N(U + 4.6, -0.2), N(U + 4.6, edge(U + 4.6)), N(U - 4.6, edge(U - 4.6))], rgb(122, 118, 114), 0.6, { lines, col: rgb(182, 178, 170), w: 0.42 });
  paving(k, [N(1, -0.15), N(U - 4.7, -0.15), N(U - 4.7, -1.5), N(1, -1.5)], rgb(122, 118, 114), 0.6), paving(k, [N(U + 4.7, -0.15), N(l - 0.5, -0.15), N(l - 0.5, -1.5), N(U + 4.7, -1.5)], rgb(122, 118, 114), 0.6);
  lawn(k, [N(1, -1.7), N(U - 4.9, -1.7), N(U - 4.9, edge(U - 4.9)), N(1, edge(1))]), lawn(k, [N(U + 4.9, -1.7), N(l - 0.5, -1.7), N(l - 0.5, edge(l - 0.5)), N(U + 4.9, edge(U + 4.9))]);
  bench(k, N(U - 14.5, -7.4), N(U - 6.4, -7.4), { w: 0.75, h: 0.52, col: rgb(50, 50, 53) }), bench(k, N(U + 6.4, -7), N(U + 14.5, -7), { w: 0.75, h: 0.52, col: rgb(50, 50, 53) });
  k.detail(() => {
    const R = rng(12);
    for (let i = 0; i < 46; i++) { const u = 1.6 + R() * 13, v = -13.5 - R() * (-edge(u) - 14.5); if (v < edge(u) + 0.7) continue; const q = N(u, v); k.shrub(q[0], 0.1, q[1], 0.34 + 0.22 * R(), 300 + i); }
    for (let i = 0; i < 16; i++) { const q = N(1.6 + R() * 15, -2.3 - R() * 1.5); k.shrub(q[0], 0.1, q[1], 0.4 + 0.3 * R(), 400 + i); }
    bollards(k, N(U - 3.9, edge(U) + 1.2), N(U + 3.9, edge(U) + 1.2), 5, 0.09, 0.85, true);
    for (const u of [U - 5.6, U + 5.6]) { const q = N(u, -11); post(k, q[0], q[1], 4.6, p.yaw + (u < U ? 0 : 3.1416)); }
    for (const u of [U - 9, U + 9]) { const q = N(u, -8.4); k.box('metal', q[0], 0.1, q[1], 0.1, 0.12, 0.1, 0, L(DARK)); }
    folk(k, [N(U - 1.5, -9), N(U + 1.2, -12.5), N(U - 2.8, -6)], 23);
  });
  k.pine(...p.p(3.5, 0.1, -8), 5.4, 71), k.pine(...p.p(7.4, 0.1, -10.5), 4.6, 72), k.pine(...p.p(l - 3, 0.1, -5.5), 5, 73);
  pylon(out, X + 6.4, 1.1);
  k.block('stone', p.rect(1, l - 1, 23.4, 24), 0, 0.5, L(rgb(182, 178, 172), 1.2, 0));
}

/** The gate on the south street: a wedge of glass, 7.9 m high at its west end and 14.6 at its east, that leans out over its doorway. */
export function gateSouth(k: Kit) {
  const p = new Plan(k, [-21, 3636], [8.4, 3641.2]), l = 29.8, D = -30, f = p.face(3, 0, 26, 0), G = { col: rgb(128, 142, 136), dark: 0.34, mirror: 1.8 };
  const a = p.p(3.2, 0, -1), b = p.p(24.4, 0, -1), c = p.p(l, 14.6, 1.4), d = p.p(0.4, 7.9, 1.2);
  const e = p.p(3.5, 0, D), g = p.p(22, 0, D), h = p.p(24, 6.5, D), i = p.p(2, 4.6, D);
  sheet(k, [a, b, c, d], 12, 6, G), sheet(k, [b, g, h, c], 12, 5, G), sheet(k, [g, e, i, h], 8, 2, G), sheet(k, [e, a, d, i], 12, 4, G), sheet(k, [d, c, h, i], 12, 12, { ...G, dark: 0.28 });
  roofing(k, [d, c, h, i], 7, 0.4, 12);
  // tubes that lean after the glass, two and two, before and along both flanks
  const low = (q: V3): V3 => [q[0], q[1] - 0.5, q[2]];
  legs(k, (s) => p.p(4.4 + s * 18.6, 0.05, -6.6), (s) => low(on(d, c, h, i, s, 0.14)), 5, 0.34);
  legs(k, (s) => p.p(4.6, 0.05, -3 - s * 25), (s) => low(mid(p.p(1.9, 7.6, 0), p.p(3, 4.8, D + 0.5), s)), 5, 0.3);
  legs(k, (s) => p.p(22 - s * 1, 0.05, -3 - s * 25), (s) => low(mid(p.p(27.6, 13.6, 0), p.p(22.8, 6.5, D + 0.5), s)), 6, 0.32);
  k.cap('inn', p.rect(3.6, 23, D + 0.5, -1.4), 0.05, { col: rgb(172, 160, 140), aux: [0.05, 2, 0.8] });
  well(k, p, 6, 20.5, -25.5, -12, 5);
  folk(k, [[7, -8], [9.5, -9.2], [14, -8.4], [14.7, -8.9], [18, -7.6], [21.4, -14], [5, -18], [12, -27.4], [17, -27]].map(([u, v]) => p.xz(u, v)), 31);
  // (the doorway reaches in through the leaning glass: a case of steel over it)
  k.block('metal', p.rect(3, 20, -4.9, -0.5), 3.6, 3.95, L(rgb(150, 148, 144), 1.5, 0));
  portal(f, 10.6, 17, 4, -2, 1.4, 'yeouido_mall', 0.62, 0);
  // ---- before it: grey slabs with pale bands fanning out, a bed with young trees at the corner, the pylon, a hedge behind a low wall
  const N = (u: number, v: number) => p.xz(u, v);
  paving(k, [N(1.5, 0), N(29.4, 0), N(29.4, 14), N(17, 12), N(6, 4.2)], rgb(132, 127, 124), 0.6, { lines: [[N(10, 1.6), N(16.6, 11.7)], [N(4, 2.6), N(29.2, 3.4)], [N(20, 1.6), N(28, 13.4)]], col: rgb(188, 184, 178), w: 0.5 });
  k.block('stone', [N(0.2, -3.4), N(2.1, -3.4), N(2.1, 1.2), N(0.9, 1.2)], -0.3, 0.4, L(rgb(132, 130, 126), 1.2, 0), true, L(rgb(64, 60, 46)));
  k.block('stone', p.rect(25.6, 31, -3.6, -3.1), -0.3, 0.95, L(rgb(120, 118, 116), 1.2, 0.5), true), k.block('stone', p.rect(25.6, 31, -5.2, -3.6), -0.3, 0.7, L(rgb(120, 118, 116), 1.2, 0), true, L(rgb(64, 60, 46)));
  k.pine(...p.p(1.2, 0.35, -1.6), 4.6, 81), k.pine(...p.p(29.4, 0.6, -4.4), 4.4, 82);
  bench(k, N(23.6, 1.3), N(26, 1.3), { w: 0.55, h: 0.42, col: rgb(48, 48, 51) });
  k.detail(() => {
    for (let n = 0; n < 7; n++) { const q = N(0.9 + (n % 2) * 0.7, -3 + n * 0.62); k.shrub(q[0], 0.34, q[1], 0.42, 500 + n); }
    for (let n = 0; n < 10; n++) { const q = N(26 + n * 0.52, -4.4); k.shrub(q[0], 0.62, q[1], 0.52, 520 + n); }
    bollards(k, N(18.5, 11.6), N(28.6, 13.1), 6, 0.09, 0.85, true);
    const q = N(28.4, 6.5); post(k, q[0], q[1], 5.2, p.yaw + 3.1416);
    folk(k, [N(7.5, 3), N(16, 6), N(22, 7), N(22.8, 7.3)], 37);
  });
  pylon(f, 24.9 - 3, 1);
}
