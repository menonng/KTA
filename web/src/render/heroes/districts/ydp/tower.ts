// 영등포·문래·당산·대림: the higher office tower of the mall (docs/districts/ydp.md).
import { Face, inset, rgb, rng, shade, type Kit, type RGB, type V2, type V3 } from '../../kit';
import { I } from '../../indoors';
import { chamber, camera, doors, inside } from './fittings';
import { DARK, L, louvres, ROOF, run, STEEL } from './parts';

/**
 * Seventeen storeys of glass over the third block, 93 m: panes half a storey high, clear and fritted by turns without order, white
 * ones up the corners, tubes of white metal up the narrow sides. Its west side alone comes down to the ground: a field of level
 * tubes in three parts that sweeps out at its foot over a steel canopy and the drive, a lobby behind (aerial and ground photographs of 2009).
 */
export function officeNorth(k: Kit) {
  const r: V2[] = [[-1982.9, 4398.4], [-2026.35, 4393.9], [-2028.75, 4420.9], [-1985.8, 4425.9]], H = 93.4, fh = 4.15, half = fh / 2, R = rng(501);
  const clear = rgb(74, 96, 102), pale = [rgb(126, 152, 145), rgb(112, 142, 135), rgb(144, 164, 159)], white = rgb(176, 182, 181), alu = L(rgb(188, 193, 195)), F = run(k, [...r, r[0]]), foot = 20.8, T = foot + Math.floor((H - 4 - foot) / half) * half, low = T - Math.floor((T - 5.4) / half) * half, west = F[1];
  F.forEach((f, q) => {
    const n = Math.round(f.len / 1.36), w = f.len / n, y0 = q === 1 ? low : foot, rows = Math.round((T - y0) / half);
    f.glass(0, f.len, y0, T, 0, { nu: n, nv: rows, col: clear, line: 0.03, dark: false, use: 0 });
    for (let i = 0; i < n; i++)
      for (let j = 0, m = 0; j < rows; j += m + 1) {
        const end = i < 1 || i === n - 1;
        for (m = 0; j + m < rows && m < 3 && R() < (end ? 0.5 : 0.44); m++);
        if (m) f.glass(i * w + 0.03, (i + 1) * w - 0.03, y0 + j * half + 0.03, y0 + (j + m) * half - 0.03, 0.015, { nu: 1, nv: m, col: end ? white : pale[Math.floor(R() * 3)], line: 0.03, dark: false, use: -1 });
      }
    // the top storey runs on into the air as a screen on a frame
    for (let i = 0; i < n; i++) f.glass(i * w + 0.02, (i + 1) * w - 0.02, T, H - (R() < 0.3 ? 2 : 0), 0, { nu: 1, nv: 2, col: R() < 0.4 ? rgb(176, 181, 181) : pale[1], line: 0.04, dark: false, use: -1 });
    f.box('metal', 0, f.len, H - 0.15, H, -0.15, 0.1, L(STEEL), true);
    k.detail(() => {
      // the edge of each floor, sashes tipped out at the foot, the frame behind the screen, hooks for the cleaners' ropes
      for (let y = y0 + fh; y < T; y += fh) f.box('metal', 0, f.len, y - 0.05, y + 0.05, 0.02, q % 2 ? 0.09 : 0.14, L(rgb(140, 148, 149)));
      for (let c = 0; c < 26; c++) {
        const i = Math.floor(R() * n), y = y0 + Math.floor(R() * ((T - y0) / fh)) * fh + half;
        if (q === 1 && y < 34) continue;
        k.quad('metal', f.at(i * w + 0.07, y + 0.08, 0.34), f.at((i + 1) * w - 0.07, y + 0.08, 0.34), f.at((i + 1) * w - 0.07, y + 0.95, 0.04), f.at(i * w + 0.07, y + 0.95, 0.04), L(rgb(44, 55, 60)));
      }
      for (let u = 0.6; u < f.len; u += w * 3) f.box('metal', u - 0.06, u + 0.06, H - 4, H - 0.2, -0.35, -0.2, alu), k.bar('metal', f.at(u, H - 1, -0.3), f.at(u, H - 4, -1.7), 0.1, 0.1, alu);
      for (const y of [H - 2.1, H - 0.5]) f.box('metal', 0, f.len, y, y + 0.1, -0.3, -0.18, alu);
      for (let u = w * 2; u < f.len; u += w * 6) f.box('metal', u - 0.05, u + 0.05, H - 5, H - 4.85, 0, 0.16, L(DARK));
    });
    // tubes up the narrow sides, no two ending together
    if (q === 3 || q === 1) k.detail(() => { for (let i = 0; i <= n; i++) { const a = q === 1 ? 32 + Math.floor(R() * 5) * half : foot + Math.floor(R() * 3) * fh, b = H + 1.2 - Math.floor(R() * 2) * 2; f.box('metal', i * w - 0.06, i * w + 0.06, a, b, 0.25, 0.47, alu); for (let y = a + 1; y < b; y += fh * 2) f.box('metal', i * w - 0.03, i * w + 0.03, y, y + 0.08, 0, 0.25, L(rgb(130, 134, 136))); } });
  });
  F[0].letters('ydp_mall', F[0].len / 2, H - 5.6, 2.9, { col: rgb(206, 211, 214), side: rgb(70, 78, 86), day: 0.1, night: 1.2, d: 0.3, t: 0.3 });
  // ---- the field of tubes before the west side, sweeping out over the canopy at its foot
  const W = west.len, flds: V2[] = [[2.2, 9.2], [10.2, 17.2], [18.2, 25.2]], tube = L(rgb(178, 183, 186)), post = L(rgb(122, 127, 130));
  const out = (y: number) => 0.34 + (y < 12 ? ((12 - y) / 6.4) ** 2 * 1.5 : 0);
  for (const [a, b] of flds) {
    k.detail(() => {
      for (let y = 5.9; y < 31; y += 0.44) { const d = out(y); west.box('metal', a, b, y, y + 0.15, d, d + 0.17, tube); }
      for (const x of [a + 0.5, (a + b) / 2, b - 0.5]) for (let y = 5.8; y < 31; y += y < 12 ? 1.05 : 6.35) { const e = Math.min(31.3, y + (y < 12 ? 1.05 : 6.35)); k.bar('metal', west.at(x, y, out(y) - 0.06), west.at(x, e, out(e) - 0.06), 0.09, 0.14, post); }
      for (const x of [a + 0.5, b - 0.5]) for (const y of [14, 20, 26]) west.box('metal', x - 0.04, x + 0.04, y, y + 0.08, 0, 0.3, post);
    });
    west.wash(a, b, 6, 24, 0.03, rgb(40, 46, 44));
  }
  // ---- the foot: the lobby set back behind steel columns, its soffit, the walls at either end
  const back = -2.6, top = 5.2, sof = low;
  k.cap('metal', [west.xz(0), west.xz(W), west.xz(W, back), west.xz(0, back)], sof - 0.02, L(rgb(160, 162, 160), 1.5, 1.5), true);
  west.box('metal', 0, W, top, sof + 0.1, back, back + 0.1, L(rgb(78, 82, 84))), west.box('metal', 0, W, sof - 0.3, sof + 0.05, -0.2, 0.1, L(rgb(168, 172, 173), 2.7, 0));
  for (const [a, b] of [[west.xz(0, 0), west.xz(0, back)], [west.xz(W, back), west.xz(W, 0)]]) new Face(k, a, b).rect('stone', 0, 2.6, 0, sof, 0, L(rgb(104, 98, 94), 1.6, 0.8));
  k.cap('stone', [west.xz(0, back), west.xz(W, back), west.xz(W, 0.75), west.xz(0, 0.75)], 0.1, L(rgb(134, 131, 125), 0.9, 0.6)), west.box('stone', 0, W, 0, 0.1, 0.6, 0.75, L(rgb(120, 118, 113), 1.2, 0));
  for (let i = 0; i < 4; i++) { const p = west.xz(1.6 + i * ((W - 3.2) / 3), -0.55); k.tube('metal', p[0], p[1], 0.42, 0.1, sof, L(rgb(158, 163, 166), 0, 2.6), 18); }
  {
    const f = west, d = back, a0 = 3, a1 = W - 3, m = W / 2, q = inside(k, f, 0.12, d - 0.05, 83), stone = rgb(150, 142, 128), wood = rgb(120, 86, 58), dark = rgb(44, 42, 42);
    f.rect('stone', 0, a0, 0.1, top, back, L(rgb(112, 106, 100), 1.5, 0.8)), f.rect('stone', a1, W, 0.1, top, back, L(rgb(112, 106, 100), 1.5, 0.8));
    chamber(k, f, a0, a1, 0.12, top, d - 0.05, 11, { floor: rgb(158, 152, 140), wall: stone, ceil: rgb(204, 202, 196), lamps: 'spots' });
    k.detail(() => {
      // a wall of timber slats behind the desk, the mall's name on it, two people at the desk
      q.box(m - 5.2, m + 1.4, 0, 3.6, 7.6, 7.75, shade(wood, 0.6)); for (let u = m - 5.15; u < m + 1.35; u += 0.24) q.box(u, u + 0.12, 0, 3.6, 7.5, 7.6, wood);
      q.box(m - 5.3, m + 1.5, 3.6, 3.68, 7.3, 7.6, rgb(255, 224, 170), 1.3), f.letters('ydp_mall', m - 1.9, 2.55, 0.5, { col: rgb(232, 226, 210), d: d - 7.5, t: 0.04, m: 'inn', ms: 'inn', day: 0.7, night: 7.4, fit: 5 });
      q.box(m - 4.3, m + 0.5, 0, 1.05, 5.3, 5.9, rgb(66, 62, 60)), q.box(m - 4.4, m + 0.6, 1.05, 1.1, 5.2, 6.1, rgb(206, 202, 194)), q.box(m - 4.2, m + 0.4, 0.2, 0.26, 5.28, 5.3, rgb(255, 216, 150), 1.6);
      for (const u of [m - 3.2, m - 0.8]) q.who(u, 6.6, false, 0.1), q.box(u + 0.3, u + 0.8, 1.12, 1.44, 5.75, 5.79, dark);
      // the gates to the lifts at the right, a screen over them, lift doors down the end wall
      for (let i = 0; i < 5; i++) { const u = a1 - 5.4 + i * 1.05; q.box(u - 0.09, u + 0.09, 0, 1, 5, 6.5, rgb(176, 180, 182)), q.box(u - 0.06, u + 0.06, 1, 1.02, 5.1, 6.4, dark), q.box(u - 0.03, u + 0.03, 0.85, 0.9, 4.98, 5, i % 2 ? rgb(120, 200, 150) : rgb(210, 110, 80), 1.5); if (i < 4) for (const s of [0.1, 0.57]) q.box(u + s, u + s + 0.38, 0.2, 0.95, 5.7, 5.72, rgb(150, 176, 182), 0.15); }
      for (let i = 0; i < 3; i++) { const u = a1 - 5.2 + i * 1.75; q.box(u, u + 1.35, 0, 2.5, 10.88, 10.97, rgb(140, 136, 128)), q.box(u + 0.1, u + 1.25, 0, 2.38, 10.84, 10.88, rgb(182, 180, 174)), q.box(u + 0.67, u + 0.69, 0, 2.38, 10.82, 10.84, dark), q.box(u + 0.45, u + 0.9, 2.62, 2.8, 10.86, 10.95, rgb(206, 120, 70), 1.4); }
      q.box(a1 - 5.5, a1 - 1.1, 3.0, 3.9, 5.1, 5.2, dark), q.box(a1 - 5.3, a1 - 1.3, 3.1, 3.8, 5.08, 5.1, rgb(70, 110, 150), 0.9); for (const u of [a1 - 5.2, a1 - 1.4]) q.bar([u, 3.9, 5.15], [u, 5.05, 5.15], 0.03, rgb(120, 122, 124));
      // sofas round a low table at the left, plants, people crossing the floor
      for (const [u, v, w, e] of [[a0 + 0.6, 3.2, 2.2, 0.85], [a0 + 0.6, 6, 2.2, 0.85]]) q.box(u, u + w, 0.12, 0.42, v, v + e, rgb(104, 96, 86)), q.box(u, u + w, 0.42, 0.8, v < 4 ? v : v + e - 0.2, v < 4 ? v + 0.2 : v + e, rgb(92, 84, 76));
      q.box(a0 + 1, a0 + 2.4, 0.32, 0.38, 4.5, 5.3, rgb(190, 184, 172)), q.box(a0 + 1.1, a0 + 2.3, 0, 0.32, 4.6, 5.2, dark), q.who(a0 + 1.2, 6.4, true, 0), q.who(a0 + 2.2, 6.4, true, 0.2);
      for (const [u, v, t] of [[m + 2.4, 3.6, 2.6], [m + 3.1, 3.3, 3.4], [a1 - 3.8, 4.1, 3.14], [a1 - 2.2, 7.9, 0.2], [m - 2, 3, 3], [m + 1.2, 1.4, 0.4]]) q.who(u, v, false, t);
      for (const u of [a0 + 0.5, a1 - 0.5, m + 2.2]) { const p = q.at(u, 0, u === m + 2.2 ? 6.8 : 1); k.tube('inn', p[0], p[2], 0.3, 0.12, 0.75, I(rgb(70, 68, 66), 1), 14), k.shrub(p[0], 0.7, p[2], 0.75, 500 + Math.round(u)); }
      for (const u of [m - 4.8, m + 3.2]) { const p = q.at(u, 0, 4.4); k.tube('inn', p[0], p[2], 0.36, 0.12, top, I(rgb(188, 184, 174), 4), 16); }
    });
    f.pane(a0, a1, 0.12, top, d, 0.14, 1.2);
    const fr = L(rgb(112, 117, 120)), n = 12, s = (a1 - a0) / n;
    for (let i = 0; i <= n; i++) f.box('metal', a0 + i * s - 0.04, a0 + i * s + 0.04, 0.1, top, d - 0.04, d + 0.12, fr);
    for (const y of [0.1, 2.75, top - 0.06]) f.box('metal', a0, a1, y, y + 0.06, d - 0.04, d + 0.11, fr);
    for (const i of [3, 7]) doors(f, a0 + i * s + 0.05, a0 + (i + 2) * s - 0.05, 0.13, 2.75, d + 0.02);
    // the drum of a turning door between the two pairs
    { const c = f.xz(a0 + 6 * s, d + 0.55), P = (i: number): V2 => [c[0] + Math.cos(i * 0.5236) * 1.15, c[1] + Math.sin(i * 0.5236) * 1.15]; for (let i = 0; i < 12; i++) { const g = new Face(k, P(i + 1), P(i)); k.detail(() => { if (i % 3) g.pane(0, g.len, 0.12, 2.6, 0, 0.12, 1); g.box('metal', -0.03, 0.03, 0.12, 2.7, -0.03, 0.03, fr), g.box('metal', 0, g.len, 2.55, 2.95, -0.05, 0.05, fr); }); } k.cap('metal', Array.from({ length: 12 }, (_, i) => P(i)), 2.95, fr); k.detail(() => { for (let i = 0; i < 4; i++) { const a = i * 1.5708 + 0.6; k.bar('metal', [c[0], 0.2, c[1]], [c[0] + Math.cos(a) * 1.08, 0.2, c[1] + Math.sin(a) * 1.08], 0.04, 0.1, fr), k.bar('metal', [c[0] + Math.cos(a) * 1.08, 0.2, c[1] + Math.sin(a) * 1.08], [c[0] + Math.cos(a) * 1.08, 2.5, c[1] + Math.sin(a) * 1.08], 0.04, 0.04, fr); } }); }
    k.detail(() => { f.rect('face', a0, a1, 1.45, 1.53, d + 0.006, { col: rgb(190, 194, 192), aux: [0.05, 0.12, 0] }); for (let u = 1.5; u < W; u += 2.2) k.quad('lamp', f.at(u - 0.12, sof - 0.03, -1.5), f.at(u + 0.12, sof - 0.03, -1.5), f.at(u + 0.12, sof - 0.03, -1.26), f.at(u - 0.12, sof - 0.03, -1.26), L(rgb(255, 238, 208))); f.letters('ydp_mall', 1.5, 2.4, 0.34, { col: rgb(206, 204, 196), d: back, t: 0.03, day: 0.05, night: 0.6, fit: 2.4 }); });
    f.wash(0, a0, 0.1, 4.6, back + 0.02, rgb(52, 46, 36)), f.wash(a1, W, 0.1, 4.6, back + 0.02, rgb(52, 46, 36)), camera(f, a0 - 0.6, 4.6, back), camera(f, a1 + 0.6, 4.6, back);
  }
  // ---- the canopy over the drive: fat posts of steel, a frame open to the sky between two broad beams
  {
    const f = west, c0 = 11.2, c1 = 25.7, e = L(rgb(178, 183, 185), 1.5, 0), st = L(rgb(150, 156, 160), 0, 1.7), y0 = 4.5, y1 = 5.35;
    for (const [d0, d1] of [[0.25, 1.1], [5.9, 6.9]]) f.box('metal', c0, c1, y0, y1, d0, d1, e, true);
    for (const [u0, u1] of [[c0, c0 + 1], [c1 - 1, c1]]) f.box('metal', u0, u1, y0, y1, 1.1, 5.9, e, true);
    for (let i = 1; i < 6; i++) { const u = c0 + (i * (c1 - c0)) / 6; f.box('metal', u - 0.14, u + 0.14, y0 + 0.15, y1 - 0.1, 1.1, 5.9, e, true); }
    f.box('glass', c0 + 1, c1 - 1, y1 - 0.06, y1 - 0.02, 1.1, 5.9, { col: rgb(146, 160, 160), aux: [0.02, 0.02, -1] });
    for (const u of [12.7, 24.2]) { const p = f.xz(u, 6.4), q = f.xz(u, 0.45); k.tube('metal', p[0], p[1], 0.44, 0.1, y0, st, 20), k.tube('metal', p[0], p[1], 0.5, 0, 0.14, L(rgb(110, 112, 112)), 20), k.tube('metal', q[0], q[1], 0.3, 0.1, y0, st, 16); }
    k.detail(() => {
      for (let i = 0; i < 6; i++) { const u = c0 + ((i + 0.5) * (c1 - c0)) / 6; for (const d of [0.68, 6.4]) k.quad('lamp', f.at(u - 0.15, y0 - 0.01, d - 0.15), f.at(u + 0.15, y0 - 0.01, d - 0.15), f.at(u + 0.15, y0 - 0.01, d + 0.15), f.at(u - 0.15, y0 - 0.01, d + 0.15), L(rgb(255, 240, 214))); }
      // the island behind the outer posts: a kerb, clipped azalea, young pines beyond the drive
      const isl: V2[] = []; for (let i = 0; i < 20; i++) { const a = (i / 20) * 6.2832; isl.push(f.xz(18 + Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.6 * 7.6, 8.5 + Math.sin(a) * 1.15)); }
      k.block('stone', isl, 0, 0.16, L(rgb(156, 154, 148), 1, 0), true), k.cap('conc', inset(k.faces(isl).map((g) => g.a), 0.2), 0.2, L(rgb(70, 60, 48)));
      for (let i = 0; i < 48; i++) { const p = f.xz(11.3 + (i % 24) * 0.56 + (i > 23 ? 0.28 : 0), i > 23 ? 8.95 : 8.1); k.shrub(p[0], 0.1, p[1], 0.6 + R() * 0.08, 600 + i); }
      for (const [u, h] of [[10.9, 6.4], [25.1, 7]]) k.pine(...(([x, z]: V2): V3 => [x, 0, z])(f.xz(u, 8.5)), h, 30 + Math.round(u));
      for (const u of [1, 4.2, 7.4, 10.2]) { const p = f.xz(u, 0.5); k.tube('metal', p[0], p[1], 0.07, 0.1, 0.9, L(STEEL), 10); }
    });
  }
  // ---- the roof: behind the screen a house of machines, cooling towers in a row, the round landing deck, the cleaners' crane on its rail
  const ry = H - 4, box = inset(r, 7);
  k.cap('conc', r, ry, ROOF);
  const M = L(rgb(138, 144, 146), 1.2, 2.4);
  k.block('metal', [box[0], [(box[0][0] + box[1][0]) / 2, (box[0][1] + box[1][1]) / 2], [(box[2][0] + box[3][0]) / 2, (box[2][1] + box[3][1]) / 2], box[3]], ry, ry + 4.6, M, false, ROOF);
  const P0: V2 = [-2015.5, 4408.6], oc = (rr: number, n = 8): V2[] => Array.from({ length: n }, (_, i) => [P0[0] + Math.cos(((i + 0.5) / n) * 6.2832) * rr, P0[1] + Math.sin(((i + 0.5) / n) * 6.2832) * rr]);
  k.block('conc', oc(7.4), ry + 2.6, ry + 3.1, L(rgb(96, 118, 98)), true, L(rgb(84, 112, 88)));
  for (let i = 0; i < 4; i++) { const a = i * 1.5708 + 0.78; k.tube('metal', P0[0] + Math.cos(a) * 5, P0[1] + Math.sin(a) * 5, 0.28, ry, ry + 2.6, L(STEEL), 10); }
  k.detail(() => {
    const top = ry + 3.11, wh = L(rgb(190, 192, 188)), ring = (r0: number, r1: number) => { for (let i = 0; i < 40; i++) { const p = (q: number, j: number): V3 => [P0[0] + Math.cos(j * 0.15708) * q, top + 0.004, P0[1] + Math.sin(j * 0.15708) * q]; k.quad('conc', p(r0, i), p(r0, i + 1), p(r1, i + 1), p(r1, i), wh); } };
    ring(4.9, 5.25);
    for (const [x0, x1, z0, z1] of [[-1.7, -1.1, -2.2, 2.2], [1.1, 1.7, -2.2, 2.2], [-1.1, 1.1, -0.3, 0.3]]) k.cap('conc', [[P0[0] + x0, P0[1] + z0], [P0[0] + x1, P0[1] + z0], [P0[0] + x1, P0[1] + z1], [P0[0] + x0, P0[1] + z1]], top + 0.006, wh);
    for (const g of k.faces(oc(7.4))) { g.wire('metal', [[0, top - 0.3, 0], [0, top - 0.1, 0.9], [g.len, top - 0.1, 0.9]], 0.05, L(STEEL)); g.box('lamp', g.len / 2 - 0.08, g.len / 2 + 0.08, top, top + 0.12, -0.2, -0.05, L(rgb(190, 214, 150))); }
    for (let i = 0; i < 6; i++) { const x = -1991 - (i % 3) * 3.4, z = 4405.5 + (i > 2 ? 9 : 0), y = ry + 4.6; k.box('metal', x, y, z, 1.4, 2.3, 1.6, 0.1, L(rgb(158, 164, 164), 0.14, 0), true), k.tube('metal', x, z, 1, y + 2.3, y + 2.75, L(rgb(120, 126, 128)), 18), k.tube('metal', x, z, 0.2, y + 2.75, y + 2.85, L(DARK), 8); }
    // rail, carriage and folded arm
    const G = k.faces(inset(r, 2.2)); for (const g of G) for (const d of [0, -0.9]) g.box('metal', 0, g.len, ry + 0.1, ry + 0.22, d - 0.05, d + 0.05, L(rgb(120, 124, 124)));
    const g = [...G].sort((a, b) => b.len - a.len)[0], u = g.len * 0.3; g.box('metal', u, u + 2.6, ry + 0.3, ry + 1.9, -1.2, 0.3, L(rgb(178, 156, 92)), true), k.bar('metal', g.at(u + 1.3, ry + 2, -0.4), g.at(u + 7.5, ry + 3.6, -0.6), 0.35, 0.45, L(rgb(178, 156, 92)));
    louvres(new Face(k, box[3], box[0]), 1, 10, ry + 0.6, ry + 4, 0.04, 0.3, L(rgb(112, 118, 120)), 0.1, 0.12);
    for (let i = 0; i < 3; i++) { const x = -1988 - i * 6, z = 4411; k.tube('metal', x, z, 0.03, ry + 4.6, ry + 9 - i, L(rgb(190, 192, 190)), 6); }
    k.box('lamp', -2026, H, 4396, 0.15, 0.3, 0.15, 0, L(rgb(206, 60, 44))), k.box('lamp', -1985, H, 4424, 0.15, 0.3, 0.15, 0, L(rgb(206, 60, 44)));
    // the grove on the third block's roof between the tower and the round hall, lamps among it
    const Z = rng(77), soil: RGB = rgb(74, 82, 52);
    k.cap('conc', [[-1981.6, 4399.5], [-1974, 4396.4], [-1973.4, 4422], [-1984.2, 4423.6]], foot + 0.35, L(soil)); k.block('stone', [[-1981.4, 4399.2], [-1973.8, 4396.1], [-1973.2, 4422.3], [-1984.4, 4423.9]], foot, foot + 0.34, L(rgb(120, 114, 108), 1.2, 0));
    for (let i = 0; i < 15; i++) { const x = -1975 - (i % 3) * 2.4 - Z() * 0.7, z = 4400 + Math.floor(i / 3) * 4.9 + Z(), h = 3 + Z() * 1.5; k.tube('conc', x, z, 0.08, foot + 0.3, foot + h, L(rgb(84, 70, 60)), 6); for (const [dx, dy, dz, rr] of [[0, 0, 0, 1.3], [0.6, 0.5, 0.3, 1], [-0.5, 0.7, -0.4, 1]]) k.shrub(x + dx, foot + h - 0.6 + dy, z + dz, rr, 700 + i * 3 + Math.round(dy * 10)); }
  });
}
