// 연남·연희·홍대 나머지: the bank on 월드컵북로 with leaning orange strips between its windows, a deep canopy over four steps, a ramp along
// its bed of shrubs. Measured on the 360° walk of 2025-06-13 (docs/districts/yeonnam.md).
import { I } from '../../indoors';
import { rgb, shade, type Face, type Hole, type Kit, type RGB, type V2, type V3 } from '../../kit';
import { bollard, camera, coping, door, easel, grille, meters, notice, number, pipe, roofKit, sconce, unit, win } from '../itaewon/extras';
import { sheet } from '../itaewon/parts';
import { chair, inside, room } from '../itaewon/rooms';
import { blade, G, L, rail } from './parts';

const PAN = rgb(160, 164, 166), OR = rgb(178, 118, 44), BASE = L(rgb(126, 126, 123), 1.2, 0.9), DK = rgb(44, 46, 51), FRAME = L(rgb(40, 42, 46)), LETTER = rgb(226, 226, 222);
type Strip = [number, number, number, number, 'o' | 'g' | 'p'];
// (a0..a1 at the foot, b0..b1 at the head)
const LOW: Strip[] = [[0, 0.7, 0, 0.45, 'o'], [0.7, 3.2, 0.45, 2.7, 'g'], [3.2, 4.4, 2.7, 3.6, 'o'], [4.4, 8.0, 3.6, 7.3, 'g'], [8.0, 9.0, 7.3, 8.2, 'o'], [9.0, 11.5, 8.2, 11.5, 'p']];
const HIGH: Strip[] = [[0, 0.9, 0, 0.9, 'o'], [0.9, 3.0, 0.9, 3.4, 'p'], [3.0, 3.9, 3.4, 4.3, 'o'], [3.9, 7.2, 4.3, 7.7, 'g'], [7.2, 8.5, 7.7, 9.0, 'o'], [8.5, 11.6, 9.0, 12.0, 'g'], [11.6, 12.7, 12.0, 13.1, 'o'], [12.7, 15.6, 13.1, 15.6, 'g']];
const leaning = (k: Kit, f: Face, y0: number, y1: number, parts: Strip[], clear: boolean) => {
  for (const [a0, a1, b0, b1, w] of parts) {
    const q: V2[] = [[a0, y0], [a1, y0], [b1, y1], [b0, y1]];
    if (w === 'o') { f.plate('metal', q, -0.1, 0.07, L(OR, 3, 1.5), L(shade(OR, 0.75))); continue; }
    const m = Math.max(2, Math.round((a1 - a0) / 1.7)), lo = Math.min(a0, b0), hi = Math.max(a1, b1);
    if (w === 'p') { // a printed film: haze over a skyline, nobody in it
      const sun = y0 < 4, P = (d: number) => q.map(([u, y]) => f.at(u, y, d)) as [V3, V3, V3, V3];
      k.quad('metal', ...P(-0.06), L(sun ? rgb(158, 118, 62) : rgb(158, 158, 152)));
      k.detail(() => {
        const c = sun ? [rgb(140, 100, 50), rgb(120, 82, 40), rgb(104, 70, 36)] : [rgb(136, 136, 132), rgb(118, 118, 116), rgb(98, 98, 98)];
        for (let r = 0; r < 3; r++) for (let u = lo + 0.5 + r * 0.13, i = 0; u < hi - 0.55; u += 0.24 + ((i * 7 + r) % 3) * 0.09, i++) f.rect('metal', u, u + 0.2, y0 + 0.04, y0 + 0.3 + (((i * 5 + r * 3) % 7) * 0.15 + 0.2) * (1 - r * 0.25), -0.055 + r * 0.003, L(c[r]));
        f.pane(Math.max(a0, b0), Math.min(a1, b1), y0, y1, -0.03, 0.02, 1.2);
      });
    } else if (clear) k.quad('pane', f.at(...q[0], -0.07), f.at(...q[1], -0.07), f.at(...q[2], -0.07), f.at(...q[3], -0.07), { col: [1, 1, 1], aux: [0.28, 1.5, 0] });
    else f.glass(lo, hi, y0, y1, -0.08, { nu: m, nv: 1, col: rgb(74, 112, 134), line: 0.011, use: 0 });
    k.detail(() => {
      for (let i = 0; i <= m; i++) { const t = i / m; f.wire('metal', [[a0 + (a1 - a0) * t, y0, -0.03], [b0 + (b1 - b0) * t, y1, -0.03]], 0.08, FRAME); }
      for (const y of [y0, y0 + (y1 - y0) * 0.62, y1]) { const t = (y - y0) / (y1 - y0); f.box('metal', a0 + (b0 - a0) * t, a1 + (b1 - a1) * t, y - 0.04, y + 0.04, -0.08, 0.02, FRAME, true); }
    });
  }
};
const trap = (s: Strip, y0: number, y1: number): V2[] => [[s[0], y0], [s[1], y0], [s[3], y1], [s[2], y1]];

export function slantBank(k: Kit) {
  const ring: V2[] = [[-751.7, -313.3], [-765.45, -303.1], [-778.8, -321.05], [-765.1, -331.3]], street: V2 = [-0.802, 0.597];
  const fs = k.faces(ring), f = fs.reduce((a, b) => (a.n[0] * street[0] + a.n[1] * street[1] > b.n[0] * street[0] + b.n[1] * street[1] ? a : b)), H = 9.0, P = L(PAN, 2.4, 0.86), W = f.len, end = 19.4;
  fs.forEach((g, n) => {
    if (g === f) return;
    const holes: Hole[] = [];
    for (let u = 1.6; u + 2.2 < g.len; u += 4.6) for (const y of [1.5, 5.6]) holes.push({ u0: u, u1: u + 2.2, y0: y, y1: y + 1.7 });
    g.wall('metal', 0, g.len, 0.7, H, holes, P), g.box('stone', 0, g.len, 0, 0.7, -0.1, 0.04, BASE);
    holes.forEach((h) => win(k, g, h, { deep: 0.14, m: 'metal', wall: L(DK), col: rgb(74, 106, 126), nu: 2, nv: 2, use: 0, frame: rgb(44, 46, 50), sill: L(rgb(120, 122, 122)) }));
    pipe(k, g, 0.5, 0, H, { col: rgb(128, 130, 132) }), pipe(k, g, g.len - 0.5, 0, H, { col: rgb(128, 130, 132) }), camera(k, g, 1.0, 4.4, 0, 0.5);
    for (let u = 4.5; u < g.len - 1; u += 4.6) unit(k, g, u, 4.1), n % 2 && unit(k, g, u, 0.2);
    meters(k, g, g.len - 2.6, 1.0, 3), grille(k, g, 4.3, 5.1, 3.2, 3.7, 0, rgb(120, 122, 124));
  });
  // ---- the front: a base of stone, panels, two long bands of window, orange strips leaning between them
  sheet(k, f, 'metal', [[0, 0], [15.6, 0], [15.6, 4.05], [0, 4.05]], [trap(LOW[1], 1.25, 4.05), trap(LOW[3], 1.25, 4.05), [[12.5, 0.8], [14.9, 0.8], [14.9, 3.6], [12.5, 3.6]]], L(DK), { d: -0.12, deep: 0.12 });
  f.rect('metal', 0, 15.6, 4.05, H, -0.12, L(DK)), f.box('stone', 0, 11.6, 0, 1.25, -0.12, 0.06, BASE);
  leaning(k, f, 1.25, 4.05, LOW, true), leaning(k, f, 5.75, 7.75, HIGH, false);
  for (const [a, b] of [[4.05, 5.75], [7.75, H]]) f.rect('metal', 0, 15.6, a, b, 0.02, P);
  for (const y of [4.05, 5.75, 7.75]) f.box('metal', 0, 15.6, y - 0.04, y + 0.04, -0.1, 0.05, L(shade(PAN, 0.7)), true);
  hall(k, f);
  // the plain end, black slats, the cash machines in their leaning frame
  for (const [a, b] of [[15.6, 16.7], [18.5, end]]) f.box('metal', a, b, 0, H, -0.1, 0.02, L(rgb(24, 25, 27)));
  f.box('metal', 16.7, 18.5, 3.45, H, -0.1, 0.02, L(rgb(24, 25, 27))), f.box('metal', 16.7, 18.5, 0, 0.44, -0.1, 0.02, L(rgb(24, 25, 27)));
  for (let y = 0.3; y < H - 0.1; y += 0.24) for (const [a, b] of y < 3.5 ? [[15.6, 16.5], [18.7, end]] : [[15.6, end]]) f.box('metal', a, b, y, y + 0.1, 0.02, 0.09, L(rgb(50, 45, 43)), true);
  const h: Hole = { u0: end + 0.55, u1: end + 2.0, y0: 5.7, y1: 7.5 };
  f.wall('metal', end, W, 0, H, [h], P, 0.03), win(k, f, h, { deep: 0.16, m: 'metal', wall: L(DK), col: rgb(120, 132, 134), nu: 2, nv: 2, use: 0, frame: rgb(60, 62, 66), d: 0.03 });
  machines(k, f);
  // ---- the way in: a black recess, glass doors, the grille rolled up over them, four steps, their landing, a stone pier
  for (const [a, b, c, e] of [[11.6, 12.5, 0.8, 4.3], [14.9, 15.6, 0.8, 4.3], [12.5, 14.9, 3.6, 4.3]]) f.box('stone', a, b, c, e, -0.12, 0, L(rgb(28, 28, 30), 0.9, 0.9));
  door(k, f, 12.55, 14.85, 0.82, 3.05, -0.06, { leaves: 2, col: rgb(58, 60, 64), w: 0.07, bar: 'long' });
  f.box('metal', 12.45, 14.95, 3.3, 3.62, 0, 0.3, L(rgb(132, 136, 138), 0.06, 0), true);
  k.detail(() => {
    for (let i = 0; i < 4; i++) f.box('metal', 12.56, 14.84, 3.1 + i * 0.05, 3.13 + i * 0.05, 0.08, 0.11, L(rgb(140, 144, 146)), true);
    for (const u of [12.5, 14.86]) f.box('metal', u, u + 0.05, 0.8, 3.3, 0.02, 0.12, L(rgb(132, 136, 138)), true);
    f.letters('y_bank', 13.7, 2.35, 0.12, { col: rgb(206, 160, 90), d: 0.0, t: 0.006, day: 0.1, night: 0.5 });
  });
  notice(k, f, 12.1, 2.25, 0.5, 0.8, 0.02), notice(k, f, 12.1, 1.45, 0.3, 0.42, 0.02, rgb(196, 162, 104)), camera(k, f, 11.9, 3.9, 0.02, 0.6);
  f.box('stone', 11.3, 15.8, 0, 0.8, -0.12, 1.5, L(rgb(134, 132, 128), 0.9, 0.8));
  for (let i = 0; i < 4; i++) f.box('stone', 11.5, 15.3, 0, 0.64 - i * 0.16, 1.5, 1.83 + i * 0.33, L(rgb(140, 138, 133), 1.3, 0));
  k.detail(() => {
    for (let i = -1; i < 4; i++) f.box('stone', 11.5, 15.3, 0.64 - i * 0.16, 0.646 - i * 0.16, 1.76 + i * 0.33, 1.81 + i * 0.33, L(rgb(72, 70, 68)), true);
    f.box('stone', 12.3, 15.0, 0.8, 0.815, 0.15, 0.95, L(rgb(72, 58, 46), 0.05, 0.05), true);
    for (let i = 0; i < 9; i++) f.box('stone', 11.55 + i * 0.3, 11.83 + i * 0.3, 0.8, 0.81, 1.15, 1.43, L(rgb(168, 138, 62), 0.05, 0.05), true);
  });
  rail(k, f, [[15.25, 0.8, 1.35], [15.25, 0.1, 2.9]], 0.9, L(rgb(160, 162, 164)), 2, 0.8);
  f.box('stone', 15.0, 15.75, 0.8, 4.3, 0.9, 1.65, L(rgb(134, 136, 136), 0.9, 1.2), true);
  k.detail(() => {
    f.plate('metal', Array.from({ length: 16 }, (_, i) => [15.38 + Math.cos(i * 0.3927) * 0.2, 3.3 + Math.sin(i * 0.3927) * 0.2] as V2), 1.65, 1.67, L(rgb(74, 92, 112)), L(DK));
    f.box('metal', 15.2, 15.56, 2.2, 2.75, 1.65, 1.67, L(rgb(132, 88, 52))), f.letters('y_bank', 15.38, 2.42, 0.07, { col: LETTER, d: 1.675, t: 0.004, day: 0.1, night: 0.2 });
  });
  number(k, f, 0.24, 2.4, 0.075);
  // ---- the canopy
  const c0 = 9.2, c1 = 16.9, out = 2.1;
  f.box('metal', c0, c1, 4.3, 5.75, -0.05, out, L(rgb(56, 58, 66), 1.93, 0), true), f.box('metal', c0 - 0.03, c1 + 0.03, 5.75, 5.95, -0.05, out + 0.08, L(OR), true);
  k.quad('metal', f.at(c0, 4.29, 0), f.at(c1, 4.29, 0), f.at(c1, 4.29, out), f.at(c0, 4.29, out), L(rgb(116, 108, 96), 0.6, 0.6));
  const lit = { col: LETTER, side: rgb(112, 114, 118), d: out, t: 0.14, day: 0.25, night: 1.2 };
  f.letters('y_bankgroup', 10.35, 5.0, 0.32, { ...lit, t: 0.06, fit: 1.7 });
  // (its mark: two rings that overlap, you and me)
  for (const [c, r] of [[11.98, rgb(206, 142, 52)], [12.4, rgb(222, 196, 140)]] as [number, RGB][]) for (let i = 0; i < 22; i++) {
    const A = (j: number, e: number): V2 => [c + Math.cos(j * 0.2856) * e, 5.03 + Math.sin(j * 0.2856) * e];
    f.plate('face', [A(i, 0.24), A(i, 0.36), A(i + 1, 0.36), A(i + 1, 0.24)], out + 0.02, out + (c < 12.1 ? 0.1 : 0.115), G(r, 0.15, 1.1), L(shade(OR, 0.6)), 'metal');
  }
  f.letters('y_bank', 14.6, 4.68, 0.7, { ...lit, fit: 3.4 });
  k.detail(() => {
    f.letters('y_bank_br', 16.68, 4.42, 0.14, { ...lit, t: 0.03, fit: 0.4 });
    for (let u = c0 + 0.9; u < c1; u += 1.45) f.box('metal', u - 0.17, u + 0.17, 4.27, 4.29, 0.97, 1.31, L(rgb(170, 170, 166)), true), f.box('lamp', u - 0.14, u + 0.14, 4.255, 4.27, 1.0, 1.28, L(rgb(255, 240, 214)), true);
    f.box('lamp', c0, c1, 5.95, 5.97, 0.05, 0.09, { col: rgb(255, 196, 110) }, true), f.wash(c0, c1, 5.97, 7.6, 0.06, rgb(70, 44, 16));
    f.wash(11.6, 15.6, 4.25, 1.2, 0.03, rgb(54, 46, 34));
    f.letters('y_bank', 6.2, 1.6, 0.17, { col: rgb(206, 148, 60), d: -0.05, t: 0.01, day: 0.2, night: 0.6 }), f.box('metal', 4.7, 7.7, 1.52, 1.545, -0.06, -0.05, L(OR), true);
    for (let i = 0; i < 12; i++) { const p = f.xz(0.7 + i * 0.84, 0.62 + (i % 3) * 0.16); k.shrub(p[0], 0.24, p[1], 0.38 + ((i * 5) % 4) * 0.05, 90 + i); }
    f.wash(0.3, 11, 4.0, 5.7, 0.05, rgb(20, 20, 22));
  });
  for (const u of [1.9, 5.6]) sconce(k, f, u, 1.0, { d: 0.06, warm: 0.7, h: 0.12 });
  // the bed, the ramp with its walls, steel rails on both sides of it
  f.box('stone', 0.2, 10.2, 0, 0.3, 0.1, 1.0, L(rgb(84, 76, 64))), f.box('stone', 0.1, 10.4, 0, 0.36, 1.0, 1.1, BASE, true);
  k.quad('stone', f.at(1.9, 0.02, 1.9), f.at(11.4, 0.8, 1.9), f.at(11.4, 0.8, 1.1), f.at(1.9, 0.02, 1.1), L(rgb(112, 104, 98), 0.3, 0.3));
  sheet(k, f, 'stone', [[1.9, 0], [11.4, 0], [11.4, 0.98], [1.9, 0.2]], [], BASE, { d: 1.98 }), k.quad('stone', f.at(1.9, 0.2, 1.98), f.at(11.4, 0.98, 1.98), f.at(11.4, 0.98, 1.88), f.at(1.9, 0.2, 1.88), BASE);
  rail(k, f, [[1.9, 0.2, 1.93], [11.35, 0.98, 1.93]], 0.85, L(rgb(160, 162, 164)), 4, 1.3), rail(k, f, [[1.9, 0.1, 1.05], [11.2, 0.8, 1.05]], 0.85, L(rgb(160, 162, 164)), 2, 1.5);
  for (const u of [15.9, 19.2]) { const p = f.xz(u, 1.9); bollard(k, p[0], 0, p[1], { h: 0.8, r: 0.05, col: rgb(150, 152, 154) }); }
  easel(k, f, 10.9, 2.35, 0.1, 0, { col: rgb(160, 116, 52) });
  // ---- the name again on the roof's edge, a blade at the near corner, the roof
  f.box('metal', 0, W, H, H + 0.28, -0.35, 0.12, L(rgb(146, 150, 152), 2.4, 0), true);
  for (let u = 1; u < 9.5; u += 2) f.box('metal', u, u + 0.06, H + 0.28, H + 1.2, -0.6, -0.5, L(rgb(120, 122, 124)), true);
  k.detail(() => { for (const y of [0.55, 1.05]) f.wire('metal', [[0.9, H + y, -0.5], [9.2, H + y, -0.5]], 0.04, L(rgb(120, 122, 124))); });
  f.letters('y_bank', 5.0, H + 0.4, 1.15, { col: rgb(190, 192, 192), side: rgb(112, 114, 116), d: -0.45, t: 0.2, day: 0.12, night: 1.1, fit: 7.2 });
  blade(k, f, 0.3, 5.0, 8.2, 0.25, 0.8, rgb(58, 55, 57), (s) => { s.letters('y_bank', s.len / 2, 7.45, 0.44, { col: rgb(226, 224, 216), d: 0.004, t: 0.01, day: 0.3, night: 1.2, down: 1.25 }); });
  k.roof('stone', ring, H, 0.6, 0.3, L(PAN), L(rgb(112, 116, 108), 1, 1));
  for (const g of fs) if (g !== f) coping(k, g, H, { col: rgb(140, 144, 146) });
  roofKit(k, f, 9, 19, -11, -5, H - 0.6, 2507, 4);
  f.box('conc', 3, 7, H - 0.6, H + 2, -9.5, -6, L(rgb(140, 139, 134), 1.8, 0.9), true), door(k, f, 4.4, 5.3, H - 0.58, H + 1.5, -5.99, { col: rgb(92, 98, 102), bar: 'knob', mat: false });
}
/** The banking hall: its floor at the height of the landing; counters with their screens, chairs, a number post, leaflets. */
function hall(k: Kit, f: Face) {
  const D = -0.12, Y = 0.82, q = inside(k, f, Y, D), wood = rgb(160, 122, 82), pale = rgb(190, 186, 176);
  room(k, f, 0.2, 15.5, Y, 4.05, D - 0.06, 8, { floor: rgb(142, 138, 130), wall: rgb(188, 182, 170), ceil: rgb(196, 194, 188), lamps: 'grid' });
  k.detail(() => {
    q.box(0.6, 11.4, 0, 0.74, 5.0, 5.5, wood), q.box(0.5, 11.5, 0.74, 0.79, 4.9, 5.9, pale), q.box(0.4, 15.3, 2.5, 2.85, 7.7, 7.95, rgb(168, 112, 44)), q.flat(0.4, 15.3, 0, 2.5, 7.94, rgb(150, 126, 96), 0.05);
    for (let u = 1.3, i = 0; u < 11; u += 1.85, i++) {
      q.box(u - 0.92, u - 0.89, 0.79, 1.35, 5.0, 5.9, rgb(206, 204, 196)), q.box(u + 0.2, u + 0.65, 0.86, 1.18, 5.55, 5.58, rgb(30, 32, 36)), q.box(u - 0.5, u - 0.15, 0.79, 0.82, 5.05, 5.3, rgb(206, 204, 198));
      q.box(u - 0.3, u + 0.3, 2.2, 2.42, 5.2, 5.26, rgb(36, 36, 40)), q.flat(u - 0.16, u + 0.16, 2.24, 2.38, 5.19, rgb(190, 90, 50), 1.2);
      q.who(u, 6.2, 0, true, 0.5, i), chair(q, u, 4.35, 1, rgb(64, 66, 72)), i % 2 && q.who(u, 4.35, Math.PI, true, 0.44, i + 2);
    }
    for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) { const u = 3.2 + i * 0.66; q.box(u - 0.28, u + 0.28, 0.36, 0.46, 1.5 + r * 1.1, 2.0 + r * 1.1, rgb(150, 104, 54)), q.box(u - 0.28, u + 0.28, 0.46, 0.86, 1.46 + r * 1.1, 1.52 + r * 1.1, rgb(150, 104, 54)); if ((i * 3 + r) % 4 === 1) q.who(u, 1.75 + r * 1.1, Math.PI, true, 0.46, i); }
    for (const v of [1.75, 2.85]) q.box(2.95, 5.5, 0.28, 0.36, v - 0.03, v + 0.03, rgb(120, 122, 124)), q.box(3.2, 3.26, 0, 0.28, v - 0.2, v + 0.2, rgb(120, 122, 124)), q.box(5.2, 5.26, 0, 0.28, v - 0.2, v + 0.2, rgb(120, 122, 124));
    q.box(12.0, 12.35, 0, 1.15, 2.4, 2.7, rgb(70, 72, 78)), q.flat(12.04, 12.31, 0.9, 1.1, 2.39, rgb(190, 206, 214), 1); // number post
    q.box(7.0, 8.4, 0, 1.5, 2.2, 2.5, rgb(132, 104, 76)); for (let i = 0; i < 18; i++) q.box(7.06 + (i % 6) * 0.22, 7.24 + (i % 6) * 0.22, 0.5 + Math.floor(i / 6) * 0.33, 0.77 + Math.floor(i / 6) * 0.33, 2.17, 2.2, [rgb(196, 186, 164), rgb(168, 118, 52), rgb(96, 112, 124), rgb(140, 78, 60)][(i * 3 + Math.floor(i / 6)) % 4]);
    for (const u of [1.3, 9.6]) { const p = q.at(u, 0, 1.2); k.tube('inn', p[0], p[2], 0.2, p[1], p[1] + 0.42, I(rgb(150, 146, 138), 1.2), 10), k.shrub(p[0], p[1] + 0.45, p[2], 0.45, Math.round(u * 9)); }
    q.who(12.7, 1.6, 3.4), q.who(13.9, 3.6, 2.6), q.who(14.6, 6.9, 0.5);
    q.box(12.4, 15.1, 0, 0.74, 5.4, 5.9, wood), q.box(12.3, 15.2, 0.74, 0.79, 5.3, 6, pale);
  });
}
/** A lit niche with two cash machines in a leaning frame of grey steel; a step before it. */
function machines(k: Kit, f: Face) {
  const FR = L(rgb(98, 100, 104)), q = inside(k, f, 0.44, 0.06);
  f.box('metal', 16.45, 16.75, 0, 3.7, 0.02, 0.75, FR, true), f.box('metal', 18.45, 18.75, 0, 3.7, 0.02, 0.75, FR, true), f.box('metal', 16.75, 18.45, 3.4, 3.7, 0.02, 0.75, FR, true);
  room(k, f, 16.72, 18.48, 0.44, 3.45, 0, 1.5, { floor: rgb(128, 126, 122), wall: rgb(176, 178, 180), ceil: rgb(200, 200, 196), lamps: 'lines', lit: 1.3 });
  for (let i = 0; i < 2; i++) f.box('stone', 16.3, 18.9, 0, 0.42 - i * 0.2, 0.02, 1.05 + i * 0.3, BASE, true);
  k.detail(() => {
    for (const u of [16.84, 17.68]) {
      q.box(u, u + 0.7, 0, 1.0, 0.75, 1.5, rgb(112, 116, 122)), q.box(u, u + 0.7, 1.0, 1.95, 1.05, 1.5, rgb(96, 100, 108)), q.box(u + 0.04, u + 0.66, 0.95, 1.02, 0.7, 1.1, rgb(168, 170, 172));
      q.flat(u + 0.14, u + 0.54, 1.3, 1.62, 1.045, rgb(120, 160, 190), 1.4), q.flat(u + 0.14, u + 0.54, 1.56, 1.6, 1.04, rgb(206, 160, 90), 1.2), q.flat(u + 0.05, u + 0.65, 1.72, 1.9, 1.045, rgb(168, 112, 44), 0.6);
      for (let i = 0; i < 9; i++) q.box(u + 0.24 + (i % 3) * 0.06, u + 0.28 + (i % 3) * 0.06, 1.02, 1.03, 0.78 + Math.floor(i / 3) * 0.06, 0.82 + Math.floor(i / 3) * 0.06, rgb(60, 62, 66));
      q.box(u + 0.18, u + 0.5, 1.1, 1.13, 1.0, 1.05, rgb(26, 28, 30)), q.box(u + 0.56, u + 0.64, 1.2, 1.28, 1.02, 1.05, rgb(90, 150, 110), 1);
    }
    q.box(17.6, 17.63, 0.6, 2.0, 0.5, 1.5, rgb(150, 154, 158)), q.who(17.2, 0.25, Math.PI);
    f.rect('face', 16.78, 18.42, 2.95, 3.38, 0.3, G(rgb(52, 54, 62), 0.2, 0.7));
    f.letters('y_bank', 17.6, 3.06, 0.22, { col: LETTER, d: 0.31, t: 0.01, day: 0.3, night: 1.2 });
    f.box('lamp', 16.9, 18.3, 3.38, 3.4, 0.45, 0.6, L(rgb(255, 244, 224)), true), f.wash(16.5, 18.7, 3.7, 5.2, 0.1, rgb(30, 28, 24));
  });
}
