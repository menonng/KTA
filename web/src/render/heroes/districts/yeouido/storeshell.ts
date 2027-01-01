// The store above its ground floor: five blocks a side hung between the eight trusses, each a screen of white blades (10 to 28 m), a
// terrace of glass behind bars, a recess lit from above, a grey box with louvres; between them white walls, a glass lift at each head.
import { guest } from '../../indoors';
import { rgb, rng, shade, type Face, type Kit, type V3 } from '../../kit';
import { L } from './parts';
import { camera } from './street';
import { DARK, FRAME, front, glassRail, GREY, PALE, plan, q3, rear, SLAT, WHITE, ends, type Side } from './storeparts';
import { C0, C1, CRANES, H, V0, V1, W1, X0, Y1, Y2, Y3, Y4 } from './storeplan';

const ROWS = 13;
/** One screen: a pale wall with a band of windows high up, blades standing out of it every 1.3 m. `w`: windows at its head (share of its length from, to). */
function screen(k: Kit, f: Face, a: number, b: number, w: [number, number] | null) {
  const h = (Y2 - Y1) / ROWS, yw = Y1 + h * 10, u0 = w ? a + (b - a) * w[0] : b, u1 = w ? a + (b - a) * w[1] : b;
  f.box('metal', a, b, Y1, Y2, -2.6, 0.25, L(rgb(176, 179, 181), 2.9, h));
  if (w) f.glass(u0, u1, yw + 0.1, yw + 2 * h - 0.05, 0.27, { nu: Math.max(1, Math.round((u1 - u0) / 1.45)), nv: 1, col: rgb(104, 124, 130), line: 0.04, use: 3 });
  for (let i = 0; i <= ROWS; i++) {
    const y = Y1 + i * h;
    // (a blade: its flat top, its slope below, and the lip that catches the light)
    k.quad('metal', f.at(a, y + 0.05, 1), f.at(b, y + 0.05, 1), f.at(b, y + 0.16, 0.25), f.at(a, y + 0.16, 0.25), L(SLAT));
    f.rect('metal', a, b, y - 0.03, y + 0.05, 1, L(SLAT));
    k.quad('metal', f.at(a, y - 0.2, 0.25), f.at(b, y - 0.2, 0.25), f.at(b, y - 0.03, 1), f.at(a, y - 0.03, 1), L(shade(SLAT, 0.8)));
  }
  k.detail(() => {
    const n = Math.max(2, Math.round((b - a) / 2.9));
    for (let i = 0; i <= n; i++) f.box('metal', a + ((b - a) * i) / n - 0.03, a + ((b - a) * i) / n + 0.03, Y1, Y2, 0.25, 0.42, L(rgb(168, 172, 174)));
    // cheeks at both ends, a three-cornered plate under every blade
    for (const [u, s] of [[a, -1], [b, 1]] as const) for (let i = 0; i <= ROWS; i++) { const y = Y1 + i * h, A = f.at(u, y - 0.34, 0.25), B = f.at(u, y - 0.04, 1), C = f.at(u, y + 0.16, 0.25); if (s > 0) k.tri('metal', B, A, C, L(SLAT)), k.tri('metal', A, B, C, L(SLAT)); else k.tri('metal', A, B, C, L(SLAT)), k.tri('metal', B, A, C, L(SLAT)); }
    // white cloth on the lower rows lets a grey weave through
    for (let i = 0; i < ROWS; i++) if (!w || i < 9) f.rect('metal', a + 0.06, b - 0.06, Y1 + i * h + 0.2, Y1 + (i + 1) * h - 0.3, 0.28, L(rgb(200, 203, 204), 0.7, 0.28));
  });
}
/** The terrace over the screens: glass, blades on posts before it, tables and people. */
function terrace(k: Kit, f: Face, a: number, b: number, seed: number) {
  const R = rng(seed), n = Math.max(1, Math.round((b - a) / 4.05)), c = L(rgb(132, 137, 141));
  q3(k, 'stone', f.at(a, Y2 + 0.06, -2.6), f.at(b, Y2 + 0.06, -2.6), f.at(b, Y2 + 0.06, 1), f.at(a, Y2 + 0.06, 1), [0, 1, 0], L(rgb(138, 136, 132), 0.6, 0.6));
  f.box('metal', a, b, Y2 - 0.1, Y2 + 0.1, 0.9, 1.08, L(SLAT));
  f.glass(a + 0.4, b - 0.4, Y2 + 0.1, Y3, -2.5, { nu: Math.max(1, Math.round((b - a) / 1.5)), nv: 2, col: rgb(98, 124, 130), line: 0.05, use: 3 });
  f.box('metal', a, b, Y3, Y3 + 0.5, -2.7, -1.6, L(PALE, 2.9, 0));
  for (let i = 0; i <= n; i++) { const u = a + ((b - a) * i) / n; f.box('metal', Math.max(a, u - 0.09), Math.min(b, u + 0.09), Y2, Y3 + 0.45, 0.35, 0.75, c); k.quad('metal', f.at(u - 0.09, Y3 + 0.45, 0.75), f.at(u + 0.09, Y3 + 0.45, 0.75), f.at(u + 0.09, Y3 + 0.95, 0.95), f.at(u - 0.09, Y3 + 0.95, 0.95), c); }
  for (const y of [Y3 - 0.1, Y3 - 1.1, Y3 - 2.1]) f.box('metal', a, b, y - 0.05, y + 0.05, 0.3, 0.8, c);
  k.detail(() => {
    for (let y = Y2 + 2.4; y < Y3; y += 0.5) f.box('metal', a, b, y - 0.03, y + 0.03, 0.45, 0.85, L(rgb(150, 155, 158)));
    for (let i = 0; i <= n; i++) { const u = a + ((b - a) * i) / n; k.bar('metal', f.at(u, Y3 + 0.2, 0.4), f.at(u, Y3 + 0.2, -1.7), 0.09, 0.14, c); }
    for (let u = a + 3, i = 0; u < b - 2; u += 5.2 + R() * 2, i++) {
      const p = f.at(u, Y2 + 0.06, -1.1), yaw = Math.atan2(f.n[0], f.n[1]);
      k.tube('metal', p[0], p[2], 0.42, p[1] + 0.7, p[1] + 0.74, L(rgb(150, 140, 122)), 12), k.tube('metal', p[0], p[2], 0.04, p[1], p[1] + 0.7, L(DARK), 6);
      for (const s of [-1, 1]) { const q = f.at(u + s * 0.85, Y2 + 0.5, -1.1); k.box('metal', q[0], q[1] - 0.05, q[2], 0.22, 0.05, 0.22, yaw, L(rgb(96, 84, 70)), true), k.box('metal', q[0], Y2 + 0.06, q[2], 0.04, 0.4, 0.04, yaw, L(DARK)); if (R() < 0.12) guest(k, ...f.at(u + s * 0.85, Y2 + 0.5, -1.1), yaw - s * 1.57, true, rgb(70 + R() * 90, 72 + R() * 70, 80 + R() * 60), rgb(28, 24, 22), 0.4); }
      if (i % 2) { const s = f.at(u + 2.4, Y2 + 0.06, -0.5); k.box('stone', s[0], s[1], s[2], 0.34, 0.5, 0.34, yaw, L(rgb(108, 106, 102))), k.shrub(s[0], s[1] + 0.45, s[2], 0.5, seed * 7 + i); }
    }
  });
  glassRail(k, [f.at(a + 0.1, Y2 + 0.1, 0.1), f.at(b - 0.1, Y2 + 0.1, 0.1)], 1.15);
}
/** The grey box under the roof over its lit recess. `bays`: how many ribs divide it. */
function crown(k: Kit, f: Face, a: number, b: number, bays: number, full = false) {
  const g = L(GREY, 0, 1.15), w = (b - a) / bays;
  // the recess: a white wall, louvres in the middle of it, lamps behind its edge
  f.rect('metal', a, b, Y3 + 0.4, Y4, -2.5, L(PALE, 2.9, 1.2));
  f.rect('metal', a + (b - a) * 0.26, b - (b - a) * 0.26, Y3 + 0.9, Y4 - 0.5, -2.46, L(rgb(70, 74, 76), 0, 0.2));
  f.box('lamp', a + 0.5, b - 0.5, Y4 - 0.16, Y4 - 0.08, -2.3, -2.1, L(rgb(255, 218, 150)), true);
  k.detail(() => f.wash(a + 0.2, b - 0.2, Y4 - 0.1, Y3 + 0.5, -2.44, rgb(196, 152, 84)));
  // its underside slopes out to the front
  q3(k, 'metal', f.at(a, Y4, -2.6), f.at(b, Y4, -2.6), f.at(b, Y4 + 0.25, -0.9), f.at(a, Y4 + 0.25, -0.9), [0, -1, 0], L(shade(PALE, 0.9), 3, 3));
  q3(k, 'metal', f.at(a, Y4 + 0.25, -0.9), f.at(b, Y4 + 0.25, -0.9), f.at(b, Y4 + 1.4, 0.55), f.at(a, Y4 + 1.4, 0.55), [f.n[0], -1, f.n[1]], L(rgb(128, 131, 135), 3, 0));
  f.rect('metal', a, b, Y4 + 1.4, H, 0.55, g);
  for (const [u, s] of [[a, -1], [b, 1]] as const) { const P = (y: number, d: number) => f.at(u, y, d), n: V3 = [f.t[0] * s, 0, f.t[1] * s]; q3(k, 'metal', P(Y4, -2.6), P(Y4 + 1.4, 0.55), P(H, 0.55), P(H, -2.6), n, L(PALE, 2.9, 1.15)), k.tri('metal', s > 0 ? P(Y4 + 0.25, -0.9) : P(Y4, -2.6), s > 0 ? P(Y4, -2.6) : P(Y4 + 0.25, -0.9), P(Y4 + 1.4, 0.55), L(PALE)); }
  for (let i = 0; i < bays; i++) {
    const c = a + i * w, x = 0.55;
    // sunk panels: a plain one over a grille
    f.rect('metal', c + x, c + w - x, Y4 + (full ? 2.6 : 1.7), Y4 + (full ? 7 : 5.3), 0.57, L(rgb(66, 70, 73), 0, 0.32));
    f.box('metal', c + 0.02, c + 0.5, Y4 + 1.3, H, 0.55, 0.95, L(rgb(172, 175, 178), 0, 2.3));
    k.detail(() => { for (let y = Y4 + (full ? 2.7 : 1.8); y < Y4 + (full ? 6.9 : 5.2); y += 0.42) k.quad('metal', f.at(c + x, y, 0.84), f.at(c + w - x, y, 0.84), f.at(c + w - x, y + 0.3, 0.58), f.at(c + x, y + 0.3, 0.58), L(rgb(158, 162, 165))); });
  }
  f.box('metal', b - 0.5, b, Y4 + 1.3, H, 0.55, 0.95, L(rgb(172, 175, 178), 0, 2.3)), f.box('metal', a, b, H - 0.3, H + 0.12, 0.5, 1.02, L(rgb(168, 172, 175), 2.9, 0));
  k.detail(() => { for (const y of [0.55, 1.1]) f.box('metal', a, b, H + y - 0.02, H + y + 0.02, 0.2, 0.24, L(FRAME)); for (let u = a; u <= b; u += 1.9) f.box('metal', u - 0.02, u + 0.02, H, H + 1.1, 0.2, 0.24, L(FRAME)); });
}
/** What stands between two blocks under a truss: the white wall, the louvres in it, the lift of glass hung from its head. `c`: its middle, `o`: towards which end the lift stands. */
function pier(k: Kit, f: Face, c: number, o: number) {
  f.rect('metal', c - 5.2, c + 5.2, 0, 43.2, -2.6, L(WHITE, 2.6, 1.3));
  f.rect('metal', c - 5, c + 5, 43.2, H - 0.5, -3.6, L(shade(PALE, 0.8), 2.6, 1.3));
  q3(k, 'metal', f.at(c - 5.2, 43.2, -2.6), f.at(c + 5.2, 43.2, -2.6), f.at(c + 5.2, 43.2, -3.6), f.at(c - 5.2, 43.2, -3.6), [0, 1, 0], L(PALE));
  const u = c + o * 0.95, a = u - 2.25, b = u + 2.25, dk = L(rgb(70, 75, 80)), g = rgb(96, 128, 136);
  const y0 = 31.2, y1 = 43.9, d1 = 1.3;
  f.box('metal', a, b, y0, y1 + 0.9, -2.6, d1 - 0.1, dk, true);
  f.glass(a + 0.1, b - 0.1, y0 + 0.7, y1, d1, { nu: 3, nv: 5, col: g, line: 0.05, use: 3 });
  for (const s of [-1, 1]) { const P = (y: number, d: number) => f.at(s < 0 ? a - 0.02 : b + 0.02, y, d); q3(k, 'glass', P(y0 + 0.7, -2.4), P(y0 + 0.7, d1), P(y1, d1), P(y1, -2.4), [f.t[0] * s, 0, f.t[1] * s], { col: g, aux: [-0.04, 0.02, 3] }, [[0, 0], [2, 0], [2, 5], [0, 5]]); }
  k.quad('metal', f.at(a, y0 - 0.9, -1.2), f.at(b, y0 - 0.9, -1.2), f.at(b, y0 + 0.5, d1 + 0.02), f.at(a, y0 + 0.5, d1 + 0.02), dk), f.box('metal', a, b, y0 - 0.9, y0, -2.6, -1.2, dk, true);
  f.box('metal', a - 0.15, b + 0.15, y1 + 0.9, y1 + 1.1, -2.6, d1 + 0.5, L(rgb(104, 110, 115)), true);
  k.detail(() => {
    // dark grilles low in the wall, a door to the gallery of the roof, a pipe, a camera
    f.rect('metal', c - 4.6, c + 4.6, 11.2, 15.6, -2.57, L(rgb(62, 65, 68), 0, 0.3));
    for (let y = 11.3; y < 15.5; y += 0.3) k.quad('metal', f.at(c - 4.6, y, -2.3), f.at(c + 4.6, y, -2.3), f.at(c + 4.6, y + 0.2, -2.55), f.at(c - 4.6, y + 0.2, -2.55), L(rgb(112, 116, 119)));
    for (const y of [19.5, 24.6]) f.rect('metal', c - o * 4.9 - 0.2 * o - (o > 0 ? 0 : 1.6), c - o * 4.9 - 0.2 * o + (o > 0 ? 1.6 : 0), y, y + 1.2, -2.57, L(rgb(78, 82, 85), 0, 0.2));
    f.box('metal', c - o * 3.4 - 0.08, c - o * 3.4 + 0.08, 0.3, 43, -2.6, -2.44, L(rgb(168, 171, 173)));
    f.box('metal', c - o * 1.9 - 0.5, c - o * 1.9 + 0.5, 43.3, 45.4, -3.6, -3.5, L(rgb(120, 126, 130)));
    camera(f, c - 3.6, 9.4, -2.6);
    f.wash(c - 4.6, c + 4.6, 0.3, 9, -2.55, rgb(146, 138, 122)), f.wash(c - 4.6, c + 4.6, 16, 30, -2.55, rgb(70, 68, 62));
  });
}
/** Both long fronts: five blocks and four piers. */
function long(k: Kit, sd: Side, seed: number) {
  const { f, s } = sd, c = CRANES.map(s).sort((p, q) => p - q), L0 = f.len;
  const B: [number, number][] = [[0, c[0] - 5], [c[0] + 5, c[1] - 5], [c[1] + 5, c[2] - 5], [c[2] + 5, c[3] - 5], [c[3] + 5, L0]];
  B.forEach(([a, b], i) => {
    const m = (a + b) / 2, end = i === 0 || i === 4;
    q3(k, 'metal', f.at(a, Y1, -2.6), f.at(b, Y1, -2.6), f.at(b, Y1, 1), f.at(a, Y1, 1), [0, -1, 0], L(rgb(164, 166, 166), 1.5, 1.5));
    if (end) screen(k, f, a, b, null);
    else { screen(k, f, a, m - 0.5, i === 1 ? null : [0, 1]), screen(k, f, m + 0.5, b, i === 3 ? null : [0, 1]); f.box('metal', m - 0.5, m + 0.5, Y1, Y2, -2.6, 0.5, L(PALE, 0, 1.34)); }
    terrace(k, f, a, b, seed + i * 11);
    if (end) crown(k, f, i ? a + 1 : a, i ? b : b - 1, 2); else crown(k, f, a + 1, b - 1, 4);
  });
  c.forEach((u, i) => pier(k, f, u, i < 2 ? -1 : 1));
  return { B, c };
}

/** The store's walls from the head of its ground floor to the roof. */
export function storeShell(k: Kit) {
  const p = plan(k), F = front(p), R = rear(p);
  long(k, F, 31), long(k, R, 67);
  for (const [i, f] of ends(p).entries()) {
    q3(k, 'metal', f.at(0, Y1, -2.6), f.at(26, Y1, -2.6), f.at(26, Y1, 1), f.at(0, Y1, 1), [0, -1, 0], L(rgb(164, 166, 166), 1.5, 1.5));
    screen(k, f, 0, f.len, null), terrace(k, f, 0, f.len, 101 + i * 7), crown(k, f, 0, f.len, 1, true);
  }
  // the great picture over the grey box at the corner by the plaza, changed with the seasons
  { const f = F.f, a = F.s(121.4), b = F.s(135.9); f.box('metal', a, b, Y4 + 1.2, H - 0.1, 0.95, 1.1, L(DARK)), f.pic('store_banner', a + 0.1, b - 0.1, Y4 + 1.3, H - 0.2, 1.11, 0.4, 0.1); k.detail(() => f.wash(a, b, H - 0.1, Y4 + 2, 1.13, rgb(90, 84, 70))); }
  // corners where two screens meet: a white post
  for (const [u, v] of [[3, V0], [3, V1], [104, V0], [104, V1]]) { const q = p.xz(u, v); k.box('metal', q[0], Y1, q[1], 0.95, Y2 - Y1, 0.95, p.yaw, L(WHITE, 0, 1.34)), k.box('metal', q[0], Y2, q[1], 0.5, Y3 - Y2, 0.5, p.yaw, L(rgb(150, 154, 157))); }
  // the wings' ends towards the court, and the lower middle between them (terraces of green)
  for (const [v0, v1, vc, s] of [[V0 + 4, C0, V0, -1], [C1, V1 - 4, V1, 1]] as const) {
    const o = s < 0 ? v0 : v1, f = s < 0 ? p.face(X0, o, W1, o) : p.face(W1, o, X0, o), w = f.len;
    f.rect('metal', 0, w, Y1, 24, 0, L(PALE, 2.9, 1.34)), f.rect('metal', 0, w, 24, 30.4, 0, L(WHITE, 2.9, 1.34));
    f.glass(3, w - 3, 13, 22.6, 0.04, { nu: 28, nv: 4, col: rgb(98, 124, 128), line: 0.05, use: 3 });
    k.cap('conc', p.rect(W1, X0, v0, v1), 29.6, L(rgb(104, 92, 70), 0, 0));
    f.box('metal', 0, w, 29.4, 30.5, -0.4, 0.3, L(WHITE, 2.9, 0));
    for (const u of [W1, X0]) { const g = u === W1 ? (s < 0 ? p.face(u, C0, u, vc + 0) : p.face(u, vc, u, C1)) : s < 0 ? p.face(u, vc, u, C0) : p.face(u, C1, u, vc); g.rect('metal', 0, g.len, 24, H, 0, L(WHITE, 2.9, 1.3)); }
    k.detail(() => {
      bed3(k, p.rect(W1 + 4, 50, v0 + 1.5, v1 - 2), 29.6, 301 + s), bed3(k, p.rect(57, X0 - 4, v0 + 1.5, v1 - 2), 29.6, 331 + s);
      for (let i = 0; i < 5; i++) { const q = p.p(40 + i * 7, 29.6, (v0 + v1) / 2 + (s < 0 ? -4 : 4)); k.box('metal', q[0], q[1], q[2], 1.3, 1.1, 0.8, p.yaw, L(rgb(176, 178, 176), 0.5, 0)); }
    });
  }
  // the name on both long fronts
  const nm = (f: Face, u: number, h: number, y: number) => f.letters('yeouido_store_en', u, y, h, { col: rgb(222, 222, 218), d: 1, t: 0.34, day: 0.1, night: 1.9, track: 0.05, side: rgb(120, 124, 128) });
  nm(F.f, F.s(52), 2.9, 41), nm(R.f, R.s(52), 2.9, 41);
}
/** A flat bed on a roof. */
function bed3(k: Kit, pts: [number, number][], y: number, seed: number) { const R = rng(seed + 400); k.ring('metal', pts, y, y + 0.35, L(rgb(150, 152, 150))), k.cap('conc', pts, y + 0.3, L(rgb(82, 74, 50))); for (let i = 0; i < 16; i++) { const a = R(), b = R(), x = pts[0][0] + (pts[1][0] - pts[0][0]) * (0.06 + 0.88 * a) + (pts[3][0] - pts[0][0]) * (0.1 + 0.8 * b), z = pts[0][1] + (pts[1][1] - pts[0][1]) * (0.06 + 0.88 * a) + (pts[3][1] - pts[0][1]) * (0.1 + 0.8 * b); k.shrub(x, y + 0.25, z, 0.4 + 0.4 * R(), seed * 3 + i); } }
