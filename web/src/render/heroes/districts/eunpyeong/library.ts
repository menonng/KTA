// 은평: the public library on the hill of 불광공원, terraces of bare concrete facing the evening sun.
import { guest, table } from '../../indoors';
import { Face, rgb, rng, shade, type Hole, type Kit, type Look, type V2, type V3 } from '../../kit';
import { bench, books, cctv, chair, DARK, flag, hanging, In, inWall, ivyPost, L, landOf, louvre, notice, picket, pipe, rack, rail, roofGear, row, strip, who, windows } from './parts';

/** The hill over the floor of its hall (the game's land). */
const land = landOf(180, -6880, [[-6.56, -5.04, -0.68, 3.34, 4.18, 6, 11.34], [-6.48, -4.3, -0.74, 2.82, 4.18, 11.12, 18.14], [-7.56, -4.18, -0.9, 0.38, 2.42, 11.58, 19.26], [-8.96, -4.14, -0.18, 0.36, 1.2, 7.74, 16.2], [-9.84, -5.96, -0.56, 1.38, 2.88, 8.36, 15.82], [-9.78, -7.18, -1.9, 2.14, 5.08, 10.02, 17.78], [-9.52, -5.72, -1.34, 2.5, 5.54, 10.5, 19.24]]);

/**
 * Three terraces of framed concrete bays to either side of a leaning glass hall, two towers over them, and before them a court on
 * a wall with the name, five posts grown over with ivy, stairs up both sides. Plan from the map; the steps, bays and heights are
 * measured against the map's length and height in a frontal picture from the air. The hill behind is the game's land: the walls
 * run down into it. The court stands nearer the land than it does in truth (the hill there is gentler on the map).
 */
export function library(k: Kit) {
  const con = rgb(160, 151, 137), C = L(con, 2.4, 1.2), CI = L(shade(con, 0.62)), pn = rgb(48, 58, 60), W = 43.1, R = rng(6021), groove = L(shade(con, 0.45)), iron = L(rgb(52, 56, 58)), steel = L(rgb(150, 154, 155)), teal = rgb(52, 98, 86), dk = L(DARK);
  const o: V2 = [215.85, -6834.7], ux: V2 = [0.38, 0.925], tx: V2 = [0.929, -0.371], P = (u: number, t: number): V2 => [o[0] + ux[0] * u + tx[0] * t, o[1] + ux[1] * u + tx[1] * t];
  /** A wall facing the front at depth t. */
  const F = (u0: number, u1: number, t: number) => new Face(k, P(u0, t), P(u1, t));
  const Q = (u: number, t: number, y: number): V3 => { const p = P(u, t); return [p[0], y, p[1]]; }, hill = (u: number, t: number) => { const p = P(u, t); return land(p[0], p[1]); };
  /** A level piece, seen from above. */
  const flat = (u0: number, u1: number, t0: number, t1: number, y: number, l: Look) => k.quad('conc', Q(u0, t0, y), Q(u1, t0, y), Q(u1, t1, y), Q(u0, t1, y), l);
  const back: V2[] = [[280.3, -6814.2], [275.75, -6826.3], [268.7, -6823.4], [268.65, -6826.75], [268.1, -6830.6], [266.8, -6834], [264.5, -6837.4], [262.2, -6839.7], [268.4, -6842], [263.6, -6853.75]];
  const H = [6.0, 11.4, 16.6], T = [0, 10.4, 20.6], roof = L(rgb(122, 116, 106), 1.2, 1.2), HT = 23, DN = -2.6;
  const holeDots = (f: Face, u0: number, u1: number, y0: number, y1: number, d = 0.006) => { for (const u of [u0 + 0.5, (u0 + u1) / 2, u1 - 0.5]) for (let y = y0 + 0.55; y < y1 - 0.3; y += 1.15) f.rect('conc', u - 0.032, u + 0.032, y - 0.032, y + 0.032, d, groove); };
  // ---- four framed bays in a row: a slab hung before the wall, an opening with two bars at its head, windows at its foot
  const bays = (u0: number, t: number, y0: number, y1: number, ground: boolean) => {
    const n = 4, s = 13.1 / n, top = y1 + 1.5, f = F(u0, u0 + 13.1, t), b = F(u0, u0 + 13.1, t + 1.5), foot = y0 + 2.45;
    for (let i = 0; i < n; i++) {
      const a = i * s + 0.05, c = a + s - 0.42, hole: Hole = { u0: a + 0.34, u1: c - 0.34, y0: top - 1.75, y1: top - 0.42 }, mid = foot + 2.35;
      f.wall('conc', a, c, foot, top, [hole], C), f.reveal('conc', hole, 0.4, CI);
      const r = new Face(k, f.xz(c, -0.4), f.xz(a, -0.4)), w = c - a; // inner side of the head, seen from the terrace behind
      r.wall('conc', 0, w, y1 - 0.4, top, [{ u0: 0.34, u1: w - 0.34, y0: hole.y0, y1: hole.y1 }], C);
      f.box('conc', a, c, top - 0.02, top + 0.02, -0.42, 0.015, L(shade(con, 0.9)), true);
      for (const [p, q] of [[a, a + 0.34], [c - 0.34, c]] as const) f.box('conc', p, q, top - 0.42, top, -1.5, -0.4, C, true);
      for (const u of [a, c]) { // the slab's returns, with the side opening of the last one
        const l = u === a ? new Face(k, f.xz(u, -1.5), f.xz(u, 0)) : new Face(k, f.xz(u, 0), f.xz(u, -1.5)), end = (u === a && i === 0) || (u === c && i === n - 1), h: Hole = { u0: 0.45, u1: 1.15, y0: top - 1.6, y1: top - 0.5 };
        l.wall('conc', 0, 1.5, foot, top, end ? [h] : [], C);
        k.detail(() => l.box('conc', 0, 1.5, mid - 0.02, mid + 0.02, 0, 0.004, groove));
      }
      k.quad('conc', f.at(a, foot, -1.5), f.at(c, foot, -1.5), f.at(c, foot, 0), f.at(a, foot, 0), CI);
      b.rect('conc', c, a + s, foot, y1, 0.02, L(shade(con, 0.5), 2.4, 1.2));
      b.box('conc', a - 0.06, a + 0.3, y0 - (ground ? 2 : 0), foot, 0, 0.75, C), b.rect('conc', a, a + s, y0 - (ground ? 2 : 0), y0 + 0.75, 0.01, C);
      const g: Hole = { u0: a + 0.3, u1: a + s - 0.1, y0: y0 + 0.75, y1: foot };
      if (!ground) b.glass(g.u0, g.u1, g.y0, g.y1, -0.12, { nu: 4, nv: 1, col: pn, line: 0.045, use: 0, dark: true }), b.reveal('conc', g, 0.12, CI);
      k.detail(() => {
        f.rect('conc', a, c, mid - 0.018, mid + 0.018, 0.005, groove), holeDots(f, a, c, foot, mid), holeDots(f, a, c, mid, hole.y0);
        f.box('metal', hole.u0, hole.u1, hole.y0 + 0.36, hole.y0 + 0.4, -0.22, -0.18, iron), f.box('metal', hole.u0, hole.u1, hole.y0 + 0.66, hole.y0 + 0.71, -0.23, -0.17, iron);
        for (let j = 1; j < 3; j++) { const u = hole.u0 + ((hole.u1 - hole.u0) * j) / 3; f.box('metal', u - 0.018, u + 0.018, hole.y0, hole.y0 + 0.7, -0.22, -0.18, iron); }
        // a beam lamp in the soffit, water stains below the head
        f.rect('conc', hole.u0 + 0.1, hole.u0 + 0.14, hole.y0 - 1.1, hole.y0, 0.004, L(shade(con, 0.86)));
        if (ground) {
          b.pane(g.u0, g.u1, g.y0, g.y1, -0.1, 0.2, 1.15), b.reveal('conc', g, 0.12, CI);
          for (let j = 0; j <= 4; j++) { const u = g.u0 + ((g.u1 - g.u0) * j) / 4; b.box('metal', u - 0.028, u + 0.028, g.y0, g.y1, -0.14, -0.04, dk); }
          for (const y of [g.y0 + 0.03, g.y0 + 0.55, g.y1 - 0.03]) b.box('metal', g.u0, g.u1, y - 0.025, y + 0.025, -0.13, -0.05, dk);
        }
      });
    }
    if (ground) for (let i = 0; i < n; i++) b.rect('conc', i * s + s - 0.05, i * s + s + 0.35, y0, foot, 0, C); else b.rect('conc', 0, 13.1, y0, y1, -0.2, C);
    k.quad('conc', f.at(0, y1, -1.5), f.at(13.1, y1, -1.5), f.at(13.1, y1, 0), f.at(0, y1, 0), CI), b.rect('conc', 0, 13.1, foot, y1 + 0.02, 0, C);
    for (let i = 0; i < n; i++) k.quad('conc', f.at(i * s + 0.06, y1 + 0.02, 0), f.at((i + 1) * s - 0.36, y1 + 0.02, 0), f.at((i + 1) * s - 0.36, y1 + 0.02, -1.5), f.at(i * s + 0.06, y1 + 0.02, -1.5), roof);
  };
  for (const u of [0, W - 13.1]) H.forEach((h, i) => bays(u, T[i], i ? H[i - 1] : 0, h, !i));
  // ---- reading rooms behind the lowest windows: books on the back wall, tables, people
  k.detail(() => {
    for (const u0 of [0, W - 13.1]) {
      const b = F(u0, u0 + 13.1, 1.5), y = 0.08, top = 3, wd = rgb(176, 132, 84), D = -5.6;
      k.quad('inn', b.at(0.1, y, -0.16), b.at(13, y, -0.16), b.at(13, y, D), b.at(0.1, y, D), In(rgb(150, 128, 98), 3), [[1000, 0], [1013, 0], [1013, 5.4], [1000, 5.4]]), k.quad('inn', b.at(0.1, top, D), b.at(13, top, D), b.at(13, top, -0.16), b.at(0.1, top, -0.16), In(rgb(224, 220, 210), 3), [[3000, 0], [3013, 0], [3013, 5.4], [3000, 5.4]]);
      inWall(k, b, 0.1, 13, y, top, D, rgb(214, 206, 190), 5), inWall(k, new Face(k, b.xz(0.1, -0.16), b.xz(0.1, D)), 0, 5.4, y, top, 0, rgb(214, 206, 190), 3), inWall(k, new Face(k, b.xz(13, D), b.xz(13, -0.16)), 0, 5.4, y, top, 0, rgb(206, 180, 120), 3);
      books(k, b, 0.5, 6.4, y, 6, D + 0.02, 5, 21 + u0, wd), books(k, b, 7, 12.6, y, 6, D + 0.02, 5, 23 + u0, wd);
      for (let i = 0; i < 4; i++) { const u = 1.9 + i * 3.1; b.box('inn', u - 0.95, u + 0.95, y + 0.7, y + 0.74, -2.5, -1.3, In(wd, 1.8)), b.box('inn', u - 0.9, u - 0.84, y, y + 0.7, -2.4, -1.4, In(shade(wd, 0.7), 1.8)), b.box('inn', u + 0.84, u + 0.9, y, y + 0.7, -2.4, -1.4, In(shade(wd, 0.7), 1.8)); for (const q of [-0.45, 0.45]) { chair(k, b, u + q, y, -2.85, 0, rgb(70, 84, 92)), chair(k, b, u + q, y, -0.95, Math.PI, rgb(70, 84, 92), 1); if ((i * 2 + (q > 0 ? 1 : 0) + (u0 ? 1 : 0)) % 3 === 0) who(k, b, u + q, y, -2.8, 0, true, 2.5); } }
      who(k, b, 4.6, y, -4.6, 2.7, false, 4.5), who(k, b, 9.7, y, -4.3, 3.4, false, 4.2);
      for (const d of [-1.4, -3.4]) strip(k, b.at(0.5, top - 0.06, d), b.at(12.6, top - 0.06, d), 0.12);
    }
  });
  // ---- the bodies behind them, down into the hill
  const side = (f: Face, y0: number, y1: number, kind: number, lo: number) => {
    const n = Math.max(1, Math.round((f.len - 2) / (kind === 2 ? 1.5 : 2.5))), hs = f.len < 3 ? [] : kind === 2 ? row(1, f.len - 1, n, 0.45, y0 + 2, y0 + 4.2) : row(1.4, f.len - 1.4, n, 1.15, y0 + 1.7, y0 + 3.1), m = (h: Hole) => { const p = f.xz((h.u0 + h.u1) / 2, 0.5); return land(p[0], p[1]) < h.y0 - 0.3; };
    windows(k, f, 'conc', 0, f.len, lo, y1, hs.filter(m), C, { r: 0.35, nu: kind === 2 ? 1 : 2, nv: 1, col: pn, inner: CI });
    k.detail(() => { f.rect('conc', 0, f.len, y1 - 1.25, y1 - 1.21, 0.006, groove), f.box('conc', 0, f.len, y1, y1 + 0.05, -0.3, 0.05, L(shade(con, 0.84)), true); for (const h of hs.filter(m)) f.box('conc', h.u0 - 0.04, h.u1 + 0.04, h.y0 - 0.06, h.y0, 0, 0.06, L(shade(con, 0.8))); if (f.len > 6) pipe(k, f, f.len - 0.6, lo, y1, L(rgb(132, 128, 118))); });
  };
  for (let i = 0; i < 3; i++) {
    const y0 = i ? H[i - 1] : 0, t = T[i] + 1.5, ring: V2[] = [P(0, t), P(W, t), ...back];
    k.faces(ring).forEach((f) => { if (f.n[0] * tx[0] + f.n[1] * tx[1] > -0.95) side(f, y0, H[i] + (i < 2 ? 1 : 1.2), Math.abs(f.n[0] * ux[0] + f.n[1] * ux[1]) > 0.95 ? (i === 2 ? 2 : 1) : 0, i ? y0 : DN); });
  }
  const L2 = 8.9;
  k.cap('conc', [P(0, 1.5), P(13.1, 1.5), P(13.1, 4.2), P(17.1, 4.2), P(17.1, 20.6), P(25.7, 20.6), P(25.7, 4.2), P(30, 4.2), P(30, 1.5), P(W, 1.5), P(W, 22), P(0, 22)], H[0], roof);
  k.cap('conc', [P(0, 11.9), P(13.1, 11.9), P(13.1, 20.6), P(30, 20.6), P(30, 11.9), P(W, 11.9), P(W, 24), P(0, 24)], H[1], roof);
  k.cap('conc', [P(0, 22.1), P(W, 22.1), ...back], H[2], roof);
  // ---- between bays and hall: a block to either side, a stair climbing its flank to the terraces
  for (const [a, b, s] of [[13.1, 17.1, 1], [25.7, 30, -1]] as const) {
    const f = F(a, b, 4.2), w = b - a, du = s > 0 ? 0.3 : w - 1.5, door: Hole = { u0: du, u1: du + 1.2, y0: 0.05, y1: 2.35 };
    f.wall('conc', 0, w, DN, H[0] + 1, [door], C), f.reveal('conc', door, 0.5, CI), f.rect('metal', door.u0, door.u1, door.y0, door.y1, -0.5, L(rgb(64, 70, 72), 0.6, 0));
    F(a, b, 11).rect('conc', 0, w, H[0], H[1] - 0.9, 0, C), k.cap('conc', [P(a, 11), P(b, 11), P(b, 20.6), P(a, 20.6)], H[1] - 0.9, roof);
    k.detail(() => {
      f.rect('conc', 0, w, 3.6, 3.64, 0.006, groove), holeDots(f, 0, w, 2.6, 6.6), f.box('metal', door.u0 + 0.95, door.u0 + 1.05, 1, 1.16, -0.5, -0.42, steel), f.box('metal', du - 0.1, du + 1.3, 2.5, 2.58, 0, 0.7, L(teal));
      // the flight, its solid cheek rising from terrace to terrace
      const u0 = s > 0 ? a + 0.2 : b - 1.7, n = 15, rise = (H[1] - 0.9 - H[0]) / n, run = 0.36, t0 = 5.4;
      for (let i = 0; i < n; i++) F(u0, u0 + 1.5, t0 + i * run).box('conc', 0, 1.5, H[0], H[0] + (i + 1) * rise, -run, 0, L(shade(con, 0.96), 1.5, 0));
      const c = s > 0 ? u0 + 1.6 : u0 - 0.1; k.bar('conc', Q(c, t0 - 0.2, H[0] + 0.55), Q(c, t0 + n * run, H[1] - 0.35), 0.16, 1.5, C), k.bar('metal', Q(c, t0 - 0.2, H[0] + 1.5), Q(c, t0 + n * run, H[1] + 0.6), 0.05, 0.05, iron);
    });
  }
  const walls: [number, number, number, number, number, number][] = [[13.1, 1.5, 13.1, 4.2, DN, 7], [30, 4.2, 30, 1.5, DN, 7], [17.1, 4.2, 17.1, 17.4, DN, L2 + 0.9], [25.7, 17.4, 25.7, 4.2, DN, L2 + 0.9], [13.1, 11.9, 13.1, 13, 0, 12.3], [30, 13, 30, 11.9, 0, 12.3]];
  for (const [a, b, c, d, y0, y1] of walls) { const f = new Face(k, P(a, b), P(c, d)); f.rect('conc', 0, f.len, y0, y1, 0, C); if (f.len > 9) { const g = new Face(k, P(c, d), P(a, b)); g.rect('conc', 0, g.len, H[0], y1, 0.3, C), k.bar('conc', [...Q(a + (a < 20 ? -0.15 : 0.15), 4.2, y1)] as V3, Q(a + (a < 20 ? -0.15 : 0.15), 17.4, y1), 0.34, 0.05, L(shade(con, 0.88))), new Face(k, P(a < 20 ? a - 0.3 : a, 4.2), P(a < 20 ? a : a + 0.3, 4.2)).rect('conc', 0, 0.3, DN, y1, 0, C); } }
  // ---- the leaning glass over the hall: pale panes, some with the blinds down, in grey steel
  const YB = 0.5, YT = L2 - 0.15, T0 = 6.4, LEAN = 10.2, q = (u: number, v: number, d = 0): V3 => { const p = P(17.1 + u, T0 + LEAN * v); return [p[0] - tx[0] * d, YB + (YT - YB) * v + d, p[1] - tx[1] * d]; }, NU = 8, NV = 8, pu = 8.6 / NU;
  // (the lowest rows stand open in the middle, where the porch goes in)
  const open = (i: number, j: number) => i > 0 && i < 7 && j < 3, V = 3 / NV, parts = [[0, 8.6, V, 1], [0, pu, 0, V], [8.6 - pu, 8.6, 0, V]];
  for (const [a, b, v0, v1] of parts) k.quad('inn', q(a, v0, -0.5), q(b, v0, -0.5), q(b, v1, -0.5), q(a, v1, -0.5), In(rgb(112, 118, 116), 2.5)), k.quad('pane', q(a, v0, 0.03), q(b, v0, 0.03), q(b, v1, 0.03), q(a, v1, 0.03), { col: [1, 1, 1], aux: [0.16, 1.5, 0] });
  for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) { const c = R(); if (c < 0.24 || open(i, j)) continue; k.quad('inn', q(i * pu, j / NV, -0.16), q((i + 1) * pu, j / NV, -0.16), q((i + 1) * pu, (j + 1) / NV, -0.16), q(i * pu, (j + 1) / NV, -0.16), In(shade(rgb(172, 176, 172), 0.86 + 0.16 * R()), 0.6)); }
  const mul = L(rgb(112, 116, 116));
  for (let i = 0; i <= NU; i++) k.bar('metal', q(i * pu, i > 1 && i < 7 ? V : 0, 0.05), q(i * pu, 1, 0.05), 0.09, 0.14, mul);
  k.detail(() => { for (let j = 0; j <= NV; j++) for (const [a, b] of j < 3 ? [[0, pu], [8.6 - pu, 8.6]] : [[0, 8.6]]) k.bar('metal', q(a, j / NV, 0.05), q(b, j / NV, 0.05), 0.06, 0.1, mul); for (let j = 1; j < NV; j += 2) for (let i = 0; i < NU; i += 1) if (R() < 0.12) k.bar('metal', q(i * pu + 0.1, j / NV + 0.02, 0.09), q((i + 1) * pu - 0.1, j / NV + 0.02, 0.09), 0.04, 0.05, steel); });
  [[0, pu], [8.6 - pu, 8.6]].forEach(([a, b]) => F(17.1, 25.7, T0).box('conc', a, b, DN, YB, -0.4, 0.06, C)), flat(17.1, 25.7, 16.6, 20.6, L2, roof), F(17.1, 25.7, 16.6).box('conc', 0, 8.6, YT - 0.1, L2 + 0.12, -0.5, 0.2, C, true);
  // ---- the door in its glazed porch, the hall within: a desk, shelves of new books, people
  { const d = F(18.6, 24.2, 4.2), w = 5.6, h = 2.95;
    d.box('metal', -0.1, w + 0.1, h, h + 0.32, -2.9, 0.6, L(rgb(70, 76, 76)), true);
    for (const [a, b] of [[new Face(k, P(18.6, 7), P(18.6, 4.2)), 0], [new Face(k, P(24.2, 4.2), P(24.2, 7)), 0]] as const) a.pane(0.1, 2.75, 0.05, h, b, 0.2, 1.1), [0.03, 1.4, 2.77].forEach((u) => a.box('metal', u - 0.03, u + 0.03, 0, h, -0.05, 0.05, dk));
    d.pane(0, w, 0.04, h, 0, 0.1, 1.1);
    k.detail(() => {
      const y = 0.03, D = -9, lo = -1.5, hi = w + 1.5, oak = rgb(182, 140, 92);
      k.quad('inn', d.at(0, y, 0), d.at(w, y, 0), d.at(w, y, -2.8), d.at(0, y, -2.8), In(rgb(150, 146, 138), 2)), k.quad('inn', d.at(lo, y, -2.8), d.at(hi, y, -2.8), d.at(hi, y, D), d.at(lo, y, D), In(rgb(160, 154, 144), 5)), k.quad('inn', d.at(lo, 3.6, D), d.at(hi, 3.6, D), d.at(hi, 3.6, -2.8), d.at(lo, 3.6, -2.8), In(rgb(226, 222, 212), 5));
      inWall(k, d, lo, hi, 0, 3.6, D, rgb(212, 204, 190), 7), inWall(k, new Face(k, d.xz(lo, -2.8), d.xz(lo, D)), 0, 6.2, 0, 3.6, 0, rgb(212, 204, 190), 5), inWall(k, new Face(k, d.xz(hi, D), d.xz(hi, -2.8)), 0, 6.2, 0, 3.6, 0, rgb(206, 186, 140), 5);
      books(k, d, lo + 0.2, 1.6, y, 6, D + 0.02, 8, 61, oak), books(k, d, 4.2, hi - 0.2, y, 6, D + 0.02, 8, 62, oak);
      d.box('inn', 1.9, 4, y, y + 1.05, -8, -7.3, In(oak, 7)), d.box('inn', 1.8, 4.1, y + 1.05, y + 1.1, -8.05, -7.2, In(rgb(226, 222, 212), 7)), who(k, d, 2.5, y, -8.3, 0, false, 7), who(k, d, 3.5, y, -8.3, 0.3, false, 7), who(k, d, 3.1, y, -6.5, 3, false, 6), who(k, d, 0.9, y, -4.4, 1.2, false, 4), who(k, d, 4.9, y, -5.4, 5.4, false, 5);
      const tp = d.xz(0.4, -5.6); table(k, tp[0], y, tp[1], 0.6, 0.72, oak, 5), guest(k, tp[0] + 0.8, 0.45, tp[1], 1.9, true, rgb(70, 86, 74), rgb(24, 21, 20), 5);
      for (const u of [0.6, 2.8, 5]) strip(k, d.at(u, 3.54, -3), d.at(u, 3.54, D + 0.4), 0.12);
      // leaves of the door with bars to push, a mat, notices on the glass, pots
      for (let i = 0; i <= 5; i++) d.box('metal', (w * i) / 5 - 0.03, (w * i) / 5 + 0.03, 0, h, -0.05, 0.05, dk);
      d.box('metal', 0, w, 2.3, 2.38, -0.05, 0.05, dk), d.box('metal', 0, w, 0, 0.1, -0.05, 0.05, dk);
      for (const u of [2.12, 2.36, 3.24, 3.48]) if (u !== 2.12 && u !== 3.48) d.box('metal', u - 0.014, u + 0.014, 0.8, 1.5, 0.06, 0.1, steel);
      const pt = (id: string, u: number, y0: number, wd: number) => { const s = k.page.at(id); d.pic(id, u - wd / 2, u + wd / 2, y0, y0 + wd / s.w, 0.02, 0.05, 0.2, 'sign'); };
      pt('eunpyeong_hours', 0.56, 1.15, 0.5), pt('eunpyeong_event', 5.05, 1.1, 0.6);
      k.quad('conc', d.at(1.3, 0.035, 0.2), d.at(4.3, 0.035, 0.2), d.at(4.3, 0.035, -0.0), d.at(1.3, 0.035, -0.0), L(rgb(58, 56, 52)));
      for (const u of [-1.1, -0.5, w + 0.5, w + 1.1]) { const p = d.xz(u, 0.4); k.tube('conc', p[0], p[1], 0.22, 0, 0.42, L(rgb(66, 78, 92)), 10), k.shrub(p[0], 0.4, p[1], 0.34, 31 + u * 10); }
      for (const u of [1, 2.8, 4.6]) d.box('inn', u - 0.12, u + 0.12, h - 0.012, h, 0.2, 0.42, In(rgb(255, 240, 214), 1, 2.4));
      d.wash(-1, w + 1, 0, h, 0.02, rgb(120, 104, 80));
    }); }
  // ---- on the hall's roof: two glazed sheds of green steel a side, a flight between them up to the slit of the towers
  for (const s of [0, 1]) for (const [t, y1, a, b] of [[17.6, 10.55, 0, 3.3], [19.2, 11.7, 0.9, 3.3]] as const) {
    const f = s ? F(25.7 - b + a * 0, 25.7 + 3, t) : F(17.1 - 3, 17.1 + b, t), w = f.len, gl = L(teal), y0 = L2, e = y1 - 0.25, out = 0.5;
    f.glass(0.1, w - 0.1, y0 + 0.05, e, 0, { nu: Math.round(w / 0.9), nv: 1, col: rgb(56, 84, 78), line: 0.05, use: 0 });
    k.quad('metal', f.at(-0.1, e, out), f.at(w + 0.1, e, out), f.at(w + 0.1, y1 + 0.35, -1.6), f.at(-0.1, y1 + 0.35, -1.6), L(shade(teal, 1.12), 0.45, 0)), f.box('metal', -0.1, w + 0.1, e - 0.16, e, 0, out + 0.02, gl, true);
    k.detail(() => { for (let i = 0; i <= 5; i++) f.box('metal', (w * i) / 5 - 0.04, (w * i) / 5 + 0.04, y0, e, 0.02, 0.1, gl); f.box('metal', 0, w, y0, y0 + 0.3, 0.02, 0.08, gl); });
  }
  { const n = 22, t0 = 17.4, run = 0.37, y1 = 14.2, rise = (y1 - L2) / n;
    for (const u of [20.2, 22.5]) { const a = Q(u + 0.12, t0 - 0.1, L2 + 0.45), b = Q(u + 0.12, t0 + n * run, y1 + 0.45); k.bar('conc', a, b, 0.24, 1.3, C), k.bar('metal', [a[0], a[1] + 0.95, a[2]], [b[0], b[1] + 0.95, b[2]], 0.05, 0.05, iron); }
    k.quad('conc', Q(20.3, t0, L2), Q(22.6, t0, L2), Q(22.6, t0 + n * run, y1 - 0.02), Q(20.3, t0 + n * run, y1 - 0.02), C);
    k.detail(() => { for (let i = 0; i < n; i++) { const t = t0 + i * run, y = L2 + i * rise; F(20.3, 22.6, t).rect('conc', 0, 2.3, y, y + rise, 0, L(shade(con, 0.8))), flat(20.3, 22.6, t, t + run, y + rise, L(shade(con, 1.02))); } }); }
  // ---- the towers, nine square holes in each, the bridge between, the door at the head of the flight
  for (const u of [13.4, 23.5]) {
    const r: V2[] = [P(u, 20.6), P(u + 6.3, 20.6), P(u + 6.3, 29), P(u, 29)];
    for (const f of k.faces(r)) {
      const fr = f.n[0] * tx[0] + f.n[1] * tx[1] < -0.9, hs: Hole[] = [];
      if (fr) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) hs.push({ u0: 2.05 + i * 0.85, u1: 2.55 + i * 0.85, y0: 19.1 + j * 0.85, y1: 19.6 + j * 0.85 });
      else hs.push({ u0: f.len / 2 - 1.3, u1: f.len / 2 - 0.4, y0: 18.6, y1: 21.6 }, { u0: f.len / 2 + 0.4, u1: f.len / 2 + 1.3, y0: 18.6, y1: 21.6 });
      f.wall('conc', 0, f.len, H[1] - 0.9, HT, hs, C);
      for (const h of hs) f.reveal('conc', h, 0.4, CI), fr ? f.rect('metal', h.u0, h.u1, h.y0, h.y1, -0.4, L(rgb(44, 50, 54))) : f.glass(h.u0, h.u1, h.y0, h.y1, -0.4, { nu: 1, nv: 2, col: pn, line: 0.05, use: 0 });
      k.detail(() => { for (const y of [14.6, 18]) f.rect('conc', 0, f.len, y - 0.022, y + 0.022, 0.006, groove); if (fr) for (const [a, b] of [[11.2, 14.4], [14.8, 17.8]]) holeDots(f, 0, 3.15, a, b), holeDots(f, 3.15, 6.3, a, b); f.box('conc', 0, f.len, HT + 0.28, HT + 0.34, -0.3, 0.05, L(shade(con, 0.8)), true); });
    }
    k.roof('conc', r, HT, 0.4, 0.3, C);
    k.detail(() => { const p = P(u + 5, 24); k.tube('metal', p[0], p[1], 0.03, HT, HT + 5, L(rgb(120, 122, 124)), 6), F(u + 1, u + 2.4, 23).box('metal', 0, 1.4, HT, HT + 0.7, -1, 0, L(rgb(140, 142, 138)), true); });
  }
  { const g = F(19.7, 23.5, 25.6), dr: Hole = { u0: 1.2, u1: 2.6, y0: 14.2, y1: 16.5 }; g.wall('conc', 0, 3.8, L2, 18.4, [dr], L(shade(con, 0.8), 2.4, 1.2)), g.reveal('conc', dr, 0.3, CI), g.glass(dr.u0, dr.u1, dr.y0, dr.y1, -0.3, { nu: 2, nv: 1, col: pn, line: 0.06, use: 3 }), g.box('conc', 0, 3.8, 17.2, 18.2, 0, 2.8, C, true), flat(19.7, 23.5, 25.4, 29, 18.4, roof); k.detail(() => rail(k, g, [[0, 18.4, 0], [3.8, 18.4, 0]], 1, iron, 2, 1.2)); }

  // ---- wisteria over every terrace: a steel frame behind the bays, leaves hanging over their heads
  k.detail(() => {
    for (const u0 of [0, W - 13.1]) for (let i = 0; i < 3; i++) {
      const f = F(u0, u0 + 13.1, T[i]), y = H[i] + 1.5, full = [1, 0.75, 0.6][i];
      for (let j = 0; j <= 4; j++) f.box('metal', j * 3.25, j * 3.25 + 0.07, H[i], y + 0.45, -3.6, -3.53, iron), f.box('metal', j * 3.25, j * 3.25 + 0.07, y + 0.4, y + 0.48, -3.6, -0.5, iron);
      for (const d of [-0.6, -2, -3.5]) f.box('metal', 0, 13.1, y + 0.45, y + 0.5, d, d + 0.06, iron);
      hanging(k, f, 0, 13, y, full, 90 + i * 7 + u0);
      rail(k, F(u0, u0 + 13.1, T[i] + 7.6), [[0, H[i], 0], [13.1, H[i], 0]], 1, iron, 2, 2.2);
    }
    // a long banner hung on the last bay of the left, one on the first of the right
    for (const [f, u, id] of [[F(0, 13.1, 0), 10.5, 'eunpyeong_show'], [F(30, W, 0), 0.9, 'eunpyeong_show2']] as const) notice(k, f, id, u + 0.5, 3.1, id === 'eunpyeong_show' ? 1.3 : 0.85, 0.05, 0, rgb(120, 118, 110));
    roofGear(k, F(0, W, 40), 9, 0, H[2], 5), roofGear(k, F(0, W, 34), 33, 0, H[2], 4);
    const s = new Face(k, P(0, 48), P(0, 1.5)); louvre(s, 20, 22, H[0] + 4.1, H[0] + 4.9, L(rgb(132, 128, 118))), louvre(s, 8, 9.6, H[1] + 4, H[1] + 4.7, L(rgb(132, 128, 118)));
    for (const [f, u] of [[F(13.1, 17.1, 4.2), 2.9], [F(25.7, 30, 4.2), 0.8]] as const) cctv(f, u, 4.4);
  });

  // ---- before the house: broad steps, the court on its wall with the name, ivy posts, flags, stairs up both sides
  const PL = -1, TW = -19, U0 = 8.4, U1 = 25.4, pave = L(rgb(158, 150, 138), 1.2, 1.2);
  for (let i = 0; i < 7; i++) { const y = PL + ((i + 1) * -PL) / 7, t = -9 + i * 0.78; F(11.5, 29.5, t).rect('conc', 0, 18, i ? y + PL / 7 : DN, y, 0, L(shade(con, 0.82), 1.5, 0)), flat(11.5, 29.5, t, i < 6 ? t + 0.78 : 4.2, y, pave); k.detail(() => F(11.5, 29.5, t).box('metal', 0, 18, y, y + 0.006, -0.07, -0.02, L(rgb(92, 88, 82)))); }
  flat(U0, U1, TW, -9, PL, pave);
  { // (paving on the land to both sides of the steps, and round the foot of the bays)
    const g = (u: number, t: number): V3 => Q(u, t, Math.max(hill(u, t), -9) + 0.05), strip2 = (u0: number, u1: number, t0: number, t1: number) => { const n = Math.ceil((u1 - u0) / 4), m = Math.ceil((t1 - t0) / 4); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = u0 + ((u1 - u0) * i) / n, b = u0 + ((u1 - u0) * (i + 1)) / n, c = t0 + ((t1 - t0) * j) / m, d = t0 + ((t1 - t0) * (j + 1)) / m; k.tri('conc', g(a, c), g(b, c), g(b, d), pave), k.tri('conc', g(a, c), g(b, d), g(a, d), pave); } };
    strip2(1, 11.5, -9, 1.5), strip2(29.5, 36, -9, 1.5), strip2(4.6, U0, -20, -9), strip2(U1, 29.2, -20, -9);
    for (const [a, b] of [[4.8, 8.1], [25.7, 29]] as const) for (let i = 0; i < 16; i++) { const t = -19.6 + i * 0.68, y = Math.max(hill(a, t + 0.68), hill(b, t + 0.68)) + 0.06; F(a, b, t).rect('conc', 0, b - a, y - 0.5, y, 0, L(shade(con, 0.82), 1.5, 0)), flat(a, b, t, t + 0.68, y, pave); }
  }
  const nw = F(U0, U1, TW), W2 = L(shade(con, 1.02), 2.4, 1.2);
  nw.box('conc', -0.3, U1 - U0 + 0.3, -6.5, PL + 0.28, -0.35, 0, W2, true);
  for (const [a, b] of [[U0, TW], [U1, TW]] as const) { const w = a === U0 ? new Face(k, P(a, -9), P(a, b)) : new Face(k, P(a, b), P(a, -9)); w.box('conc', 0, 10, -6.5, PL + 0.28, -0.3, 0, W2, true); }
  for (const u of [4.5, 29.3]) { const a = Q(u, -19.8, hill(u, -19.8) + 0.35), b = Q(u, -8.8, hill(u, -8.8) + 0.5); k.bar('conc', a, b, 0.28, 1.2, C); k.detail(() => k.bar('metal', [a[0], a[1] + 0.95, a[2]], [b[0], b[1] + 0.95, b[2]], 0.05, 0.05, iron)); }
  for (const [a, b, t] of [[1, 11, -6.2], [30, 41, -5]] as const) { const f = F(a, b, t), y = Math.max(hill(a, t), hill(b, t)); f.box('conc', 0, b - a, -4, y + 1.05, -0.24, 0, C, true), f.box('conc', 0, b - a, y + 1.05, y + 1.1, -0.28, 0.04, L(shade(con, 0.86)), true); }
  nw.letters('eunpyeong_lib', (U1 - U0) / 2 - 0.6, -2.35, 0.72, { col: rgb(74, 64, 54), d: 0.02, t: 0.05, day: 0.02, night: 0.5, fit: 6 });
  k.detail(() => {
    nw.box('metal', 4.8, 11, -2.6, -2.56, 0, 0.05, L(rgb(150, 96, 54))), nw.letters('eunpyeong_lib_en', (U1 - U0) / 2 - 0.6, -2.92, 0.24, { col: rgb(74, 64, 54), d: 0.015, t: 0.03, day: 0.02, night: 0.4, fit: 6 }), nw.wash(0, 17, -6, -1.2, 0.01, rgb(64, 52, 36));
    nw.rect('conc', 0, 17, -2.02 - 1.2, -2 - 1.2, 0.006, groove); for (let u = 0.8; u < 17; u += 1.5) for (const y of [-1.5, -3.6]) nw.rect('conc', u, u + 0.06, y, y + 0.06, 0.006, groove);
    for (const u of [0.9, 2.6, 13.4, 15.8]) { const p = nw.at(u, -2.3, 0.06); nw.box('metal', u - 0.1, u + 0.1, -2.38, -2.2, 0, 0.1, L(rgb(214, 210, 200))), void p; }
    for (let i = 0; i < 3; i++) { const p = P(14.4 + i * 1.7, -16.8); k.tube('conc', p[0], p[1], 0.35, PL, PL + 0.2, C, 12); }
    flag(k, ...P(14.4, -16.8), 9, rgb(214, 214, 208), rgb(66, 116, 96), 2.2, PL), flag(k, ...P(16.1, -16.8), 9.6, rgb(216, 216, 212), rgb(150, 74, 78), 2.2, PL), flag(k, ...P(17.8, -16.8), 9, rgb(214, 214, 208), rgb(74, 98, 130), 2.2, PL);
    rack(k, F(1, 11, -7.4), 5, 0.6, 5, Math.max(hill(6, -7), hill(9, -7)) + 0.05, 0.7, 5);
    for (const [u, t, y] of [[10.4, -12, PL], [10.4, -15.5, PL], [24, -12.5, PL]] as const) bench(k, new Face(k, P(u, t - 1), P(u, t + 1)), 1, 0, y, 1.8);
    for (const u of [12, 23]) { const p = P(u, -17.6); k.tube('metal', p[0], p[1], 0.06, PL, PL + 3.6, L(rgb(70, 74, 76)), 8), k.tube('metal', p[0], p[1], 0.2, PL + 3.6, PL + 3.68, L(rgb(70, 74, 76)), 10), k.bar('lamp', [p[0], PL + 3.4, p[1]], [p[0], PL + 3.6, p[1]], 0.22, 0.22, { col: rgb(255, 226, 180), aux: [1.6, 0, 0] }); }
    { const f = F(9, 11, -16.5); f.box('metal', 0, 1.3, PL, PL + 2, -0.08, 0, L(rgb(64, 72, 72)), true), f.pic('eunpyeong_hours', 0.15, 1.15, PL + 0.55, PL + 1.88, 0.01, 0.1, 0.1, 'sign'); }
    picket(k, [Q(4.5, -8.6, hill(4.5, -8.6)), Q(1.2, -8.6, hill(1.2, -8.6))], 1, iron, 0.14);
    // pines and clipped shrubs on the slope to the right, a hedge under the bays
    for (const [u, t, h, s] of [[32, -13, 7.5, 3], [37, -9, 6, 8], [31, -18, 5.6, 12], [1, -14, 6.6, 15], [-2.5, -8, 5.2, 21]] as const) { const p = P(u, t); k.pine(p[0], hill(u, t) - 0.15, p[1], h, s); }
    for (let i = 0; i < 20; i++) { const u = 30.4 + (i % 7) * 1.55 + R() * 0.5, t = -7 - Math.floor(i / 7) * 2.2 - R(), p = P(u, t); k.shrub(p[0], hill(u, t) - 0.1, p[1], 0.7 + R() * 0.5, 500 + i); }
    for (let i = 0; i < 14; i++) { const u = 30.6 + i * 0.85, p = P(u, -0.75); k.shrub(p[0], hill(u, -0.75) - 0.15, p[1], 0.55 + R() * 0.1, 540 + i); }
    for (let i = 0; i < 9; i++) { const u = -1 + (i % 5) * 1.0, t = -10 - Math.floor(i / 5) * 2.4 - R(), p = P(u, t); k.shrub(p[0], hill(u, t) - 0.1, p[1], 0.7 + R() * 0.5, 560 + i); }
  });
  for (let i = 0; i < 5; i++) { const p = P(12.5 + i * 3.2, -9.9); ivyPost(k, p[0], p[1], PL, 6.3, 0.8, 200 + i); }
}
