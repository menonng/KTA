// The main hall of the university at the head of its avenue: a long white front on tall piers with brown brick between, a white
// tower of five more storeys over its middle, three openings four storeys high to go in by; the glass hall of the graduates
// at its western end; the professors' wing with a round end behind; the stairs with stone balls before it all.
import { disc, guest, I } from '../../indoors';
import { Face, rgb, rng, shade, type Kit, type V2, type V3 } from '../../kit';
import { door } from '../yeouido/parts';
import { landFrom } from './land';
import { MAIN_ON } from './spots';
import { at, balustrade, DARK, drape, foot, gear, grow, hall, L, lamp, PANE, STEEL, terraceWall, WHITE } from './parts';

const T = landFrom(MAIN_ON), W = L(WHITE, 2.1, 0.9), BRICK = L(rgb(82, 54, 46), 0.22, 0.07, 2);
/** The front's plan: u from its western end (the map's corner) to the east, d out of it to the south. */
const A: V2 = [3416.15, 1212.1], B: V2 = [3510.9, 1202.85];

export function mainHall(k: Kit) {
  const f = new Face(k, A, B), l = f.len, n = 22, b = l / n, y0 = 0.9, fl = 3.7, y4 = y0 + 4 * fl, top = y4 + 4.1, lo = foot(f, T) - 0.6, back = -17;
  const P0 = 9, P1 = 12; // (the way in takes three bays, where the avenue comes up)
  // body: sides, back, roof
  const g = [f.xz(0, 0), f.xz(l, 0), f.xz(l, back), f.xz(0, back)], E = new Face(k, g[1], g[2]), N = new Face(k, g[2], g[3]), S = new Face(k, g[3], g[0]);
  for (const q of [E, N, S]) {
    const w = q.len, m = Math.floor(w / 4.2), h = Array.from({ length: m * 5 }, (_, i) => { const c = ((i % m) + 0.5) * (w / m), y = y0 + Math.floor(i / m) * fl; return { u0: c - 1.2, u1: c + 1.2, y0: y + 1, y1: y + 2.7 }; }).filter((v) => v.y0 > at(q, T, (v.u0 + v.u1) / 2) + 0.4);
    q.wall('conc', 0, w, foot(q, T) - 0.6, top, h, W); k.detail(() => { for (const v of h) q.reveal('conc', v, 0.25, L(shade(WHITE, 0.85))); }); for (const v of h) q.glass(v.u0, v.u1, v.y0, v.y1, -0.24, { nu: 2, nv: 1, col: PANE, line: 0.045 });
  }
  // ---- the front: brick and dark glass set back 1.5 m between the piers, the white band of the top storey over them
  for (let i = 0; i < n; i++) {
    const a = i * b, e = a + b; if (i >= P0 && i < P1) continue;
    const gy = at(f, T, a + b / 2);
    f.rect('brick', a, e, lo, y4, -1.5, BRICK);
    for (let j = 0; j < 4; j++) { const y = y0 + j * fl; if (y + 1.1 < gy + 0.3) continue; f.glass(a + 0.45, e - 0.45, y + 1.1, y + fl - 0.35, -1.46, { nu: 3, nv: 1, col: rgb(70, 84, 92), line: 0.05 }); f.box('metal', a + 0.35, e - 0.35, y + fl - 0.3, y + fl + 0.05, -1.5, -1.3, L(rgb(82, 74, 68))); }
    k.detail(() => { if (i % 4 === 1) { const u = a + b / 2; f.box('metal', u - 0.45, u + 0.45, y0 + 2 * fl + 0.15, y0 + 2 * fl + 0.85, -1.5, -1.1, L(rgb(196, 198, 194))); } });
  }
  k.quad('conc', f.at(0, y4, -1.5), f.at(l, y4, -1.5), f.at(l, y4, 0), f.at(0, y4, 0), L(shade(WHITE, 0.72), 2, 0));
  for (let i = 0; i <= n; i++) if (i <= P0 || i >= P1) { const u = Math.min(l - 0.4, Math.max(0.4, i * b)); f.box('conc', u - 0.4, u + 0.4, lo, y4, -1.5, 0.05, L(WHITE, 0, 1.85)); }
  const hs = Array.from({ length: n * 2 }, (_, i) => ({ u0: (i * b) / 2 + 0.28, u1: ((i + 1) * b) / 2 - 0.28, y0: y4 + 1.15, y1: y4 + 2.9 }));
  f.wall('conc', 0, l, y4, top, hs, L(WHITE, 2.15, 0)); for (const h of hs) f.reveal('conc', h, 0.3, L(shade(WHITE, 0.84))), f.glass(h.u0, h.u1, h.y0, h.y1, -0.28, { nu: 2, nv: 1, col: PANE, line: 0.045 });
  f.box('conc', -0.1, l + 0.1, top - 0.3, top + 0.35, -0.4, 0.22, L(WHITE, 4.3, 0)), f.box('conc', 0, l, y4 - 0.15, y4 + 0.2, 0, 0.14, L(WHITE, 4.3, 0));
  // the roof: a garden along the front, the dark ribs of a long skylight, railings
  k.cap('conc', g, top - 0.1, L(rgb(122, 120, 112), 2, 2));
  const G = f.part(1, l - 1, -1.2); G.box('stone', 0, 32, top - 0.1, top + 0.35, -5, 0, L(rgb(150, 146, 138), 1, 0)); k.cap('conc', [G.xz(0.2, -0.2), G.xz(31.8, -0.2), G.xz(31.8, -4.8), G.xz(0.2, -4.8)], top + 0.36, L(rgb(78, 74, 48)));
  k.detail(() => { const R = rng(5); for (let i = 0; i < 46; i++) { const q = G.at(0.8 + R() * 30.4, top + 0.3, -0.8 - R() * 3.6); k.shrub(q[0], q[1], q[2], 0.4 + 0.4 * R(), 50 + i); } for (const h of [0.75, 1.1]) f.box('metal', 0, l, top + h - 0.02, top + h + 0.02, -0.3, -0.26, L(STEEL)); for (let u = 0.3; u < l; u += 1.8) f.box('metal', u - 0.02, u + 0.02, top + 0.3, top + 1.1, -0.3, -0.26, L(STEEL)); });
  // ---- the tower: 27.5 m of it from u 38, five rows of paired windows, a turret for its stair at the western corner
  const t0 = 38, t1 = 65.5, TT = top + 5 * 3.5 + 1.2, tb = -15, tr = [f.xz(t0, -0.3), f.xz(t1, -0.3), f.xz(t1, tb), f.xz(t0, tb)];
  for (const [q, w] of [[new Face(k, tr[0], tr[1]), 8], [new Face(k, tr[1], tr[2]), 4], [new Face(k, tr[2], tr[3]), 8], [new Face(k, tr[3], tr[0]), 4]] as [Face, number][]) {
    const s = q.len / w, h = Array.from({ length: w * 5 }, (_, i) => { const c = ((i % w) + 0.5) * s, y = top + 0.9 + Math.floor(i / w) * 3.5; return { u0: c - 1.15, u1: c + 1.15, y0: y + 0.5, y1: y + 2.1 }; });
    q.wall('conc', 0, q.len, top - 0.2, TT, h, L(WHITE, s / 2, 1.75)); for (const v of h) q.reveal('conc', v, 0.35, L(shade(WHITE, 0.82))), q.glass(v.u0, v.u1, v.y0, v.y1, -0.33, { nu: 2, nv: 1, col: rgb(84, 100, 110), line: 0.06 }), k.detail(() => q.box('conc', v.u0 - 0.15, v.u1 + 0.15, v.y0 - 0.16, v.y0, 0, 0.12, L(WHITE)));
    q.box('conc', 0, q.len, TT, TT + 0.9, -0.3, 0.05, L(WHITE, s, 0));
  }
  k.cap('conc', tr, TT, L(rgb(120, 120, 114), 2, 2));
  { const q = [f.xz(t0 - 0.2, 0.15), f.xz(t0 + 3.4, 0.15), f.xz(t0 + 3.4, -5), f.xz(t0 - 0.2, -5)]; k.block('conc', q, top, TT + 4.2, L(WHITE, 1.8, 1.75)); k.detail(() => { const z = new Face(k, q[0], q[1]); for (let y = top + 2; y < TT + 2; y += 3.5) z.glass(1.3, 2.2, y, y + 1.4, 0.03, { nu: 1, nv: 2, col: PANE, line: 0.05 }); k.tube('metal', ...f.xz(t0 + 1.6, -2.4), 0.05, TT + 4.2, TT + 10, L(rgb(190, 190, 186)), 8); }); }
  { const m = (u: number, d: number) => f.xz(u, d), yw = Math.atan2(-f.t[1], f.t[0]), p = [m(50, -6), m(55, -9), m(60, -5)]; gear(k, p.map((q) => [q[0], q[1], 3, 2.2]), TT, yw), gear(k, [...[6, 74, 80, 88].map((u) => m(u, -11))].map((q) => [q[0], q[1], 3.4, 2.4]), top - 0.1, yw); }
  // ---- the way in: two broad white piers, dark glass and a black board high up with the name in gold, doors in a real hall
  const p0 = P0 * b, p1 = P1 * b, w = p1 - p0, H = f.part(p0, p1, 0), my = y0 + 0.02;
  for (const q of [b, 2 * b]) H.box('conc', q - 0.75, q + 0.75, lo, y4 + 0.1, -1.3, 0.35, L(WHITE, 0, 1.85));
  H.rect('metal', 0, w, y4 - 4.4, y4, -1.35, L(rgb(40, 43, 46), 2.2, 2.2)), H.pane(0, w, my + 3, y4 - 4.4, -1.35, 0.35, 1.3), H.pane(0, w, my, my + 3, -1.35, 0.1, 1.1);
  const Q = (u: number, y: number, d: number): V3 => H.at(u, y, d), inn = (c: [number, number, number], d: number, gl = 0.12) => I(c, d, gl);
  k.quad('inn', Q(0, my, -1.4), Q(w, my, -1.4), Q(w, my, -10), Q(0, my, -10), inn(rgb(164, 156, 144), 3)), k.quad('inn', Q(0, my, -10), Q(w, my, -10), Q(w, y4 - 4.4, -10), Q(0, y4 - 4.4, -10), inn(rgb(196, 186, 168), 6, 0.2)), k.quad('inn', Q(0, my, -1.4), Q(0, my, -10), Q(0, y4 - 4.4, -10), Q(0, y4 - 4.4, -1.4), inn(rgb(178, 170, 156), 4)), k.quad('inn', Q(w, my, -10), Q(w, my, -1.4), Q(w, y4 - 4.4, -1.4), Q(w, y4 - 4.4, -10), inn(rgb(178, 170, 156), 4)), k.quad('inn', Q(0, y4 - 4.4, -10), Q(w, y4 - 4.4, -10), Q(w, y4 - 4.4, -1.4), Q(0, y4 - 4.4, -1.4), inn(rgb(212, 208, 198), 3, 0.3));
  k.detail(() => {
    for (let u = 0; u <= w + 0.01; u += w / 9) H.box('metal', u - 0.05, u + 0.05, my, y4 - 4.4, -1.42, -1.26, L(DARK)); for (const y of [my + 3, my + 5.8, my + 8.4]) H.box('metal', 0, w, y - 0.07, y + 0.07, -1.42, -1.24, L(DARK));
    for (const u of [b * 0.5, b * 1.5, b * 2.5]) door(H, u, my, -1.28, 2.2, 2.7); H.box('face', b * 1.5 - 1.1, b * 1.5 + 1.1, my + 3.15, my + 3.75, -1.25, -1.15, { col: rgb(36, 36, 36), aux: [0, 0.1, 0] }); H.letters('sd_main', b * 1.5, my + 3.28, 0.34, { col: rgb(206, 176, 104), d: -1.14, t: 0.04, day: 0.2, night: 1.3 });
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) disc(k, Q(1.6 + i * 3.1, y4 - 4.45, -2.6 - j * 2.6), 0.28, I(rgb(255, 242, 218), 3, 2.4), 12);
    { const q = Q(w * 0.72, my, -7.6); k.box('inn', q[0], my, q[2], 1.9, 1.1, 0.45, 0.1, I(rgb(92, 72, 56), 5)), guest(k, q[0], my, q[2] - 0.9, 0, false, rgb(60, 66, 84), rgb(28, 24, 22), 5); } const R = rng(9); for (let i = 0; i < 6; i++) guest(k, ...Q(1 + R() * (w - 2), my, -2.6 - R() * 5), R() * 6.28, false, rgb(70 + R() * 120, 70 + R() * 100, 76 + R() * 90), rgb(28, 24, 22), 3);
    H.wash(0.4, w - 0.4, my + 3.2, my + 11, -1.3, rgb(70, 62, 48));
  });
  H.letters('sd_name', w / 2, y4 - 2.5, 0.46, { col: rgb(214, 214, 208), d: -1.33, t: 0.08, day: 0.2, night: 1.6, fit: b - 1.75 });
  // ---- behind: the professors' wing with its round end and a garden on its roof, the lower eastern block
  const RW: V2[] = [[3447.8, 1174.1], [3447, 1163.9], [3417.5, 1165.65], [3413.7, 1168.2], [3410, 1170], [3407.2, 1173.8], [3407.2, 1177.6], [3410.5, 1181.2], [3418.8, 1184.1], [3445.35, 1181.6]];
  hall(k, T, RW, { y: 2.2, n: 7, fl: 3.5, bay: 3.1, w: 1.9, h: 1.7, col: rgb(192, 182, 164), joint: [1.5, 0.75] }); hall(k, T, [[3447.8, 1174.1], [3501.7, 1168.9], [3503, 1182.2], [3474.3, 1185.4], [3448.8, 1187.2]], { y: 2.2, n: 6, fl: 3.6, bay: 3.4, w: 2.2, h: 1.7, col: rgb(190, 188, 182), joint: [1.7, 0.9] });
  k.detail(() => { const R = rng(13); for (let i = 0; i < 26; i++) { const a = R() * 6.28, r = R() * 7; k.shrub(3432 + Math.cos(a) * r, 26.5, 1173.5 + Math.sin(a) * r * 0.8, 0.5 + R() * 0.5, 90 + i); } });
  // ---- before it: terraces of low white wall, ginkgos in a row, the stairs in two flights laid on the slope, lamps
  const seat = L(rgb(172, 170, 164), 1.5, 0);
  terraceWall(k, T, f.xz(1, 9), f.xz(p0 - 3, 9), 0.75, 0.35, seat), terraceWall(k, T, f.xz(p1 + 3, 9), f.xz(l - 1, 9), 0.75, 0.35, seat);
  grow(k, T, Array.from({ length: 6 }, (_, i) => { const q = f.xz(3 + i * 5.6, 6.4); return [q[0], q[1], 9 + (i % 3)] as [number, number, number]; }).filter((_, i) => i < 8), 300, 0.2), grow(k, T, Array.from({ length: 7 }, (_, i) => { const q = f.xz(p1 + 5 + i * 6.4, 6.4); return [q[0], q[1], 8.6 + (i % 3)] as [number, number, number]; }), 330, 0.2);
  const c = (p0 + p1) / 2, step = L(rgb(158, 150, 134), 1.4, 0);
  for (const [d0, d1, hw] of [[3.2, 10.5, 6.2], [14, 25, 8.4]]) {
    // (each step lies where the slope has climbed its height: one walks up them as up the map's path)
    const N0 = Math.round((d1 - d0) / 0.42);
    for (let i = 0; i < N0; i++) { const d = d1 - ((i + 1) * (d1 - d0)) / N0, e = d1 - (i * (d1 - d0)) / N0, y = T(...f.xz(c, d)) + 0.1, q = T(...f.xz(c, e)) + 0.1; for (const [u0, u1] of [[c - hw, c - 0.9], [c + 0.9, c + hw]]) k.quad('stone', f.at(u0, y, e), f.at(u1, y, e), f.at(u1, y, d), f.at(u0, y, d), step), k.quad('stone', f.at(u0, q - 0.1, e), f.at(u1, q - 0.1, e), f.at(u1, y, e), f.at(u0, y, e), L(shade(step.col, 0.72))); }
    // the clipped hedge in a trough up the middle
    terraceWall(k, T, f.xz(c - 0.8, d0), f.xz(c - 0.8, d1), 0.45, 0.16, seat), terraceWall(k, T, f.xz(c + 0.8, d0), f.xz(c + 0.8, d1), 0.45, 0.16, seat); k.detail(() => { for (let d = d0 + 0.4; d < d1; d += 0.6) { const q = f.xz(c, d); k.shrub(q[0], T(...q) + 0.15, q[1], 0.62, Math.round(d * 10)); } });
    for (const s of [-1, 1]) balustrade(k, T, f.xz(c + s * (hw + 0.3), d1), f.xz(c + s * (hw + 0.3), d0), Math.max(3, Math.round((d1 - d0) / 2.4)));
  }
  drape(k, T, f.xz(c - 11, 14), f.xz(c + 11, 14), f.xz(c + 11, 10.5), f.xz(c - 11, 10.5), L(rgb(140, 134, 122), 0.6, 0.6)), drape(k, T, f.xz(c - 7, 3.2), f.xz(c + 7, 3.2), f.xz(c + 7, 0.3), f.xz(c - 7, 0.3), L(rgb(140, 134, 122), 0.6, 0.6), 0.08);
  for (const [u, d] of [[c - 10, 13], [c + 10, 13], [c - 9.6, 24.5], [c + 9.6, 24.5]]) { const q = f.xz(u, d); lamp(k, T, q[0], q[1]); }
}

/** The graduates' hall: seven storeys of pale green glass in a white frame, its brick-brown ends. */
export function glassHall(k: Kit) {
  const ring: V2[] = [[3356.5, 1215.25], [3410.05, 1210.6], [3408.15, 1194.4], [3355.05, 1199.5]], F = k.faces(ring), y0 = 0.9, n = 7, fl = 3.6, top = y0 + n * fl, wf = L(WHITE, 3.6, 1.2);
  F.forEach((f) => {
    const l = f.len, lo = foot(f, T) - 0.6, long = l > 30, gl = rgb(112, 140, 136);
    if (long) {
      const nb = Math.round(l / 4.2), u = (i: number) => 1.6 + (i * (l - 3.2)) / nb;
      f.rect('stone', 0, l, lo, y0 + 0.4, 0, L(rgb(140, 138, 132), 1.2, 0.6)), f.glass(1.6, l - 1.6, y0 + 0.4, top - 0.9, -0.5, { nu: nb * 3, nv: n * 2, col: gl, line: 0.04, use: 0 });
      for (const [a, b] of [[0, 1.6], [l - 1.6, l]]) f.box('conc', a, b, lo, top + 0.9, -0.6, 0.35, wf); f.box('conc', 0, l, top - 0.9, top + 0.9, -0.6, 0.35, wf);
      for (let i = 0; i <= nb; i++) f.box('metal', u(i) - 0.11, u(i) + 0.11, y0 + 0.4, top - 0.9, -0.5, 0.05, L(rgb(170, 176, 174)));
      for (let j = 1; j < n; j++) f.box('metal', 1.6, l - 1.6, y0 + j * fl - 0.28, y0 + j * fl + 0.22, -0.5, -0.3, L(rgb(150, 166, 162)));
      k.detail(() => { for (let i = 0; i < nb; i++) for (const t of [1, 2]) { const q = u(i) + ((u(i + 1) - u(i)) * t) / 3; f.box('metal', q - 0.03, q + 0.03, y0 + 0.4, top - 0.9, -0.5, -0.36, L(rgb(176, 182, 180))); } for (let i = 1; i < nb; i += 2) f.box('metal', u(i) + 0.3, u(i) + 1.3, y0 + 4.5 * fl, y0 + 4.5 * fl + 0.06, -0.48, -0.1, L(STEEL)); });
    } else {
      const h = Array.from({ length: n * 3 }, (_, i) => ({ u0: 2.2 + (i % 3) * 4.6, u1: 4.4 + (i % 3) * 4.6, y0: y0 + Math.floor(i / 3) * fl + 1, y1: y0 + Math.floor(i / 3) * fl + 2.7 })).filter((v) => v.y0 > at(f, T, v.u0) + 0.3);
      f.wall('conc', 0, l, lo, top + 0.9, h, wf); for (const v of h) f.reveal('conc', v, 0.25, L(shade(WHITE, 0.84))), f.glass(v.u0, v.u1, v.y0, v.y1, -0.24, { nu: 2, nv: 1, col: PANE, line: 0.045 });
    }
  });
  k.cap('conc', ring, top + 0.5, L(rgb(120, 118, 108), 2, 2)), gear(k, [[3366, 1206, 5, 3], [3376, 1205, 3, 3], [3398, 1203, 4, 3]], top + 0.5, 0.09);
  // the ground floor's porch in the middle of its front, a real room behind
  const f = F.find((q) => q.n[1] > 0.8)!, m = f.len * 0.62, g = f.part(m - 4.5, m + 4.5, 0.05), y = Math.max(at(f, T, m), y0 - 0.2) + 0.05;
  g.rect('inn', 0, 9, y, y + 3, -0.42, I(rgb(190, 180, 160), 2, 0.3)), g.pane(0, 9, y, y + 3, 0.06, 0.1, 1.1), g.box('metal', -0.3, 9.3, y + 3, y + 3.35, -0.4, 2.3, L(rgb(168, 172, 170), 1.5, 0)); k.detail(() => { for (let u = 0; u <= 9; u += 1.5) g.box('metal', u - 0.05, u + 0.05, y, y + 3, 0, 0.12, L(DARK)); for (const u of [3, 6]) door(g, u, y, 0.1); g.letters('sd_grad', 4.5, y + 3.05, 0.26, { col: rgb(60, 62, 66), d: 2.3, t: 0.04, night: 1.1, day: 0 }); for (const u of [1, 3.3, 5.7, 8]) g.box('lamp', u - 0.15, u + 0.15, y + 2.97, y + 3, 1, 1.3, L(rgb(255, 240, 214)), true); });
  grow(k, T, Array.from({ length: 9 }, (_, i) => { const q = f.xz(4 + i * 5.4, 7.5); return [q[0], q[1], 8 + (i % 3)] as [number, number, number]; }), 360, 0.21);
}
