// The house of dark boards on white piers, its shop windows papered over with printed sheets (docs/districts/yeonnam.md). Measured on v-b1, v-n1..n3
// (1450589879708860, 3202969319858124, 1781718802420181). The sheets' drawings are our own.
import { Face, outward, rgb, rng, shade, type Hole, type Kit, type RGB, type V2 } from '../../kit';
import { bollard, camera, coping, door, grille, meters, notice, number, pipe, pot, roofKit, sconce, unit, win } from '../itaewon/extras';
import { inside, room } from '../itaewon/rooms';
import { DARK, G, L } from './parts';

/** The face between two corners of a ring, looking out. */
const between = (k: Kit, ring: V2[], a: V2, b: V2) => {
  const near = (p: V2, q: V2) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.3;
  const r = outward(ring), i = r.findIndex((p, j) => { const q = r[(j + 1) % r.length]; return (near(p, a) && near(q, b)) || (near(p, b) && near(q, a)); });
  return new Face(k, r[i], r[(i + 1) % r.length]);
};
/**
 * The boarded house at the sharp corner: dark red-brown boards laid flat over the upper floor, four tall strips of upright slats let into them; under it
 * white roughcast piers with a coloured sheet over every window.
 */
export function boardHouse(k: Kit) {
  const ring: V2[] = [[-681.9, -202.25], [-688.85, -192.6], [-697.9, -202.8], [-692.65, -210.6], [-688.05, -207.55], [-688.6, -206.65]];
  const wd = rgb(70, 42, 36), W = L(wd, 40, 0.17), S = L(shade(wd, 0.8)), st = L(rgb(164, 160, 150), 2.2, 3.05), H = 8.3, y1 = 3.05;
  const f = between(k, ring, [-688.85, -192.6], [-697.9, -202.8]), lane = between(k, ring, [-681.9, -202.25], [-688.85, -192.6]);
  // u counted from the sharp corner
  const first = Math.hypot(f.a[0] + 688.85, f.a[1] + 192.6) < 0.5, U = (a: number, b: number): V2 => (first ? [a, b] : [f.len - b, f.len - a]);
  const strips = [2.0, 5.0, 8.0, 11.2].map((a) => U(a, a + 1.25)), wins = [U(0.95, 3.6), U(4.3, 6.2), U(6.9, 9.0), U(9.8, 13.0)];
  f.wall('metal', 0, f.len, y1, H, strips.map(([a, b]) => ({ u0: a, u1: b, y0: y1 + 0.1, y1: H - 0.9 })), W, 0.12);
  f.wall('conc', 0, f.len, 0, y1, wins.map(([a, b]) => ({ u0: a, u1: b, y0: 0.32, y1: y1 - 0.05 })), st);
  k.quad('metal', f.at(0, y1, -0.05), f.at(f.len, y1, -0.05), f.at(f.len, y1, 0.12), f.at(0, y1, 0.12), S);
  for (const [a, b] of strips) {
    f.reveal('metal', { u0: a, u1: b, y0: y1 + 0.1, y1: H - 0.9 }, 0.13, S, 0.12);
    f.rect('metal', a, b, y1 + 0.1, y1 + 1.0, 0.0, L(shade(wd, 0.5))), f.rect('metal', a, b, H - 1.6, H - 0.9, 0.0, L(shade(wd, 0.5)));
    // the studio behind the slats: white, lamps, somebody at a table
    room(k, f, a - 0.3, b + 0.3, y1 + 0.35, H - 1.45, -0.06, 4.2, { floor: rgb(132, 108, 84), wall: rgb(176, 172, 164), ceil: rgb(184, 182, 176), lamps: 'lines', lit: 1.3 });
    f.pane(a, b, y1 + 1.0, H - 1.6, 0.0, 0.1, 0.7), k.detail(() => {
      f.frame({ u0: a, u1: b, y0: y1 + 1.0, y1: H - 1.6 }, 0.0, 0.05, 0.06, L(DARK), { u: [(a + b) / 2] });
      const q = inside(k, f, y1 + 0.35, -0.06); q.box(a + 0.1, b - 0.1, 0.72, 0.76, 1.2, 1.9, rgb(160, 128, 92)), q.box(a + 0.15, a + 0.2, 0, 0.72, 1.25, 1.85, rgb(60, 60, 62)), q.box(b - 0.2, b - 0.15, 0, 0.72, 1.25, 1.85, rgb(60, 60, 62)), q.who((a + b) / 2, 2.2, 0, true, 0.44);
      for (let y = 0.3; y < 2.4; y += 0.42) { q.box(a - 0.2, b + 0.2, y, y + 0.03, 3.9, 4.15, rgb(150, 118, 84)); for (let u = a - 0.1; u < b + 0.1; u += 0.13) q.box(u, u + 0.09, y + 0.03, y + 0.2 + ((u * 37) % 1) * 0.15, 3.95, 4.1, [rgb(150, 84, 66), rgb(84, 98, 116), rgb(190, 180, 156), rgb(120, 130, 104)][Math.floor(Math.abs(u * 23)) % 4]); }
    });
    for (let u = a + 0.05; u < b - 0.02; u += 0.15) f.box('metal', u, u + 0.05, y1 + 0.1, H - 0.9, 0.02, 0.13, S);
  }
  const R = rng(2798);
  // the boards one by one: some are paler, some stand proud, where they have been out in the rain longest they are grey
  const planks = (g: Face, free: V2[], d: number) => k.detail(() => {
    for (let y = y1 + 0.02, r = 0; y < H - 0.1; y += 0.17, r++) for (const [a, b] of (y > H - 1.05 ? [[0, g.len] as V2] : free)) for (let u = a + (r % 3) * 0.4; u < b - 0.5; u += 2.4) {
      const t = R(); if (t > 0.42) continue;
      const e = Math.min(b, u + 2.36), c = t < 0.08 ? rgb(78, 54, 47) : shade(wd, 0.78 + R() * 0.42);
      g.box('metal', u, e, y + 0.012, y + 0.155, d, d + 0.008 + R() * 0.008, L(c));
    }
  });
  { const e = [0, ...strips.flat().sort((a, b) => a - b), f.len], free: V2[] = []; for (let i = 0; i < e.length; i += 2) free.push([e[i], e[i + 1]]); planks(f, free, 0.12); }
  for (const [a, b] of wins) f.pane(a, b, 0.32, y1 - 0.05, -0.2, 0.02, 0.9), f.box('stone', a - 0.05, b + 0.05, 0.22, 0.32, -0.3, 0.1, L(rgb(150, 146, 138), 1.2, 0.3), true);
  for (const [i, [a, b]] of wins.entries()) {
    const c = [rgb(54, 70, 118), rgb(158, 108, 70), rgb(146, 66, 98), rgb(42, 98, 114)][i], h = { u0: a, u1: b, y0: 0.32, y1: y1 - 0.05 }, m = (a + b) / 2, r = Math.min(0.72, (b - a) * 0.36);
    f.reveal('conc', h, 0.3, st);
    f.rect('face', a, b, h.y0, h.y1, -0.24, G(c, 0.04, 0.4));
    k.detail(() => {
      f.frame(h, -0.26, 0.06, 0.08, L(DARK));
      // a pale disc and a little town of blocks on it, each sheet its own
      const disc = (q: number, col: RGB, d: number) => f.plate('face', Array.from({ length: 20 }, (_, j) => [m + Math.cos(j * 0.314) * q, 1.55 + Math.sin(j * 0.314) * q] as V2), d, d + 0.003, G(col, 0.1, 0.5));
      disc(r * 1.12, shade(c, 1.12), -0.236);
      disc(r * 0.92, shade(c, 1.25), -0.231);
      // a little room seen from above on a tilted floor: two walls, furniture, plants and people no taller than a thumb
      const S0 = r * 0.5, P = (x: number, y: number, z: number): V2 => [m + (x - z) * 0.866 * S0, 1.28 + (x + z) * 0.5 * S0 + y * S0];
      let d = -0.226;
      const face = (q: V2[], col: RGB) => { d += 0.0006; f.plate('face', q, d, d + 0.0004, G(col, 0.05, 0.4)); };
      const bit = (x: number, z: number, w: number, l: number, y: number, h: number, col: RGB) => {
        face([P(x, y, z), P(x, y, z + l), P(x, y + h, z + l), P(x, y + h, z)], shade(col, 0.78)), face([P(x, y, z), P(x + w, y, z), P(x + w, y + h, z), P(x, y + h, z)], shade(col, 0.92)), face([P(x, y + h, z), P(x + w, y + h, z), P(x + w, y + h, z + l), P(x, y + h, z + l)], col);
      };
      const pale = rgb(176, 174, 168), T = [rgb(150, 92, 78), rgb(84, 92, 122), rgb(168, 140, 86), rgb(84, 116, 96)];
      face([P(0, 0, 0), P(1, 0, 0), P(1, 0, 1), P(0, 0, 1)], shade(pale, 0.86));
      face([P(0, 0, 1), P(1, 0, 1), P(1, 0.55, 1), P(0, 0.55, 1)], pale), face([P(1, 0, 0), P(1, 0, 1), P(1, 0.55, 1), P(1, 0.55, 0)], shade(pale, 0.94));
      const at = [[0.72, 0.72], [0.4, 0.74], [0.74, 0.4], [0.42, 0.42], [0.1, 0.66], [0.66, 0.1], [0.12, 0.3], [0.32, 0.08]] as V2[];
      for (const [j, [x, z]] of at.entries()) {
        const q = T[(j + i) % 4], t = (j * 3 + i) % 4;
        if (t === 0) bit(x, z, 0.2, 0.14, 0, 0.1, q), bit(x + 0.05, z + 0.03, 0.08, 0.06, 0.1, 0.06, pale);
        else if (t === 1) bit(x, z, 0.08, 0.08, 0, 0.06, rgb(132, 86, 64)), bit(x - 0.02, z - 0.02, 0.12, 0.12, 0.06, 0.13, T[3]);
        else if (t === 2) bit(x, z, 0.05, 0.05, 0, 0.1, rgb(56, 60, 76)), bit(x - 0.01, z - 0.01, 0.07, 0.07, 0.1, 0.1, q), bit(x + 0.005, z + 0.005, 0.045, 0.045, 0.2, 0.05, rgb(170, 130, 106));
        else bit(x, z, 0.06, 0.22, 0, 0.16, q), bit(x + 0.06, z, 0.1, 0.22, 0, 0.07, shade(q, 1.1));
      }
      f.letters('y_soon', m, h.y1 - 0.42, 0.16, { col: rgb(236, 234, 228), d: -0.232, t: 0.004, day: 0.15, night: 0.6 });
    });
  }
  // over the pavement: lamps under the boards' edge, a strip of stone at the foot, pots, a camera, bollards at the sharp corner
  for (let u = 1; u < f.len; u += 2.9) k.detail(() => { f.box('lamp', u - 0.05, u + 0.05, y1 - 0.012, y1, 0.02, 0.1, { col: rgb(255, 228, 184) }, true), f.wash(u - 0.6, u + 0.6, y1 - 0.02, 1.0, 0.012, rgb(54, 42, 26)); });
  f.box('stone', 0, f.len, 0, 0.12, 0, 0.16, L(rgb(118, 116, 112), 1.2, 0.3));
  for (const [i, q] of [3.95, 6.55, 9.4, 13.25].entries()) { const [u] = U(q, q + 0.01), p = f.xz(u, 0.48); pot(k, p[0], 0, p[1], 0.2, 0.4, 41 + i, { col: [rgb(132, 92, 72), rgb(96, 96, 94)][i % 2], green: 0.4, tall: 0 }); }
  camera(k, f, U(0.5, 0.51)[0], 2.8, 0), notice(k, f, U(9.38, 9.39)[0], 1.6, 0.3, 0.42, 0.01), number(k, f, U(3.95, 3.96)[0], 2.0, 0.01);
  for (const a of [0.7, 2.1]) { const p = f.xz(U(a, a + 0.01)[0], 1.5); bollard(k, p[0], 0, p[1], { h: 0.8, r: 0.06, col: rgb(74, 76, 78), band: rgb(188, 160, 84) }); }
  // the lane: the boards go on, one door under them
  const hall = (g: Face, h: Hole) => { // the stair up to the studio behind a steel door with glass in it
    room(k, g, h.u0, h.u1, h.y0, h.y1, -0.26, 3.6, { floor: rgb(112, 108, 102), wall: rgb(168, 164, 156), ceil: rgb(170, 168, 162), lamps: 'spots', lit: 1.2 });
    g.pane(h.u0, h.u1, h.y0, h.y1, -0.2, 0.08, 0.8), door(k, g, h.u0 + 0.06, h.u1 - 0.06, h.y0, h.y1 - 0.06, -0.18, { leaves: 1, kick: 0.5 });
    k.detail(() => { const q = inside(k, g, h.y0, -0.26); for (let i = 0; i < 10; i++) q.box(h.u0 + 0.2, h.u1 - 0.02, i * 0.18, (i + 1) * 0.18, 0.9 + i * 0.27, 3.55, rgb(128, 122, 114)); q.box(h.u0 + 0.14, h.u0 + 0.18, 0.9, 0.94, 0.9, 1.2, rgb(60, 44, 36)); });
  };
  for (const g of k.faces(ring)) {
    if (Math.hypot(g.a[0] - f.a[0], g.a[1] - f.a[1]) < 0.1) continue;
    const is = Math.hypot(g.a[0] - lane.a[0], g.a[1] - lane.a[1]) < 0.1, near = Math.hypot(g.a[0] + 688.85, g.a[1] + 192.6) < 0.5, D: Hole[] = is ? [near ? { u0: 1.6, u1: 2.8, y0: 0.1, y1: 2.5 } : { u0: g.len - 2.8, u1: g.len - 1.6, y0: 0.1, y1: 2.5 }, { u0: g.len / 2 - 0.7, u1: g.len / 2 + 0.7, y0: 1.1, y1: 2.3 }] : [];
    g.wall('conc', 0, g.len, 0, y1, D, st);
    g.rect('metal', 0, g.len, y1, H, is ? 0.12 : 0, W);
    for (const [i, h] of D.entries()) g.reveal('conc', h, 0.2, st), i ? win(k, g, h, { deep: 0.2, m: 'conc', wall: st, col: rgb(58, 66, 70), nu: 2, use: 0 }) : hall(g, h);
    if (is) {
      planks(g, [[0, g.len]], 0.12), g.box('metal', 0, g.len, y1 - 0.03, y1, 0, 0.13, S, true);
      unit(k, g, g.len / 2 + 2.2, 0.1), unit(k, g, g.len / 2 + 2.2, 1.05), meters(k, g, g.len / 2 + 3.2, 1.0, 2), pipe(k, g, near ? g.len - 0.3 : 0.3, 0, H, { col: rgb(88, 62, 54), d: 0.13 });
      sconce(k, g, D[0].u0 - 0.3, 2.3), grille(k, g, g.len / 2 - 2.0, g.len / 2 - 1.4, 2.5, 2.8, 0);
      const p = g.xz((D[0].u0 + D[0].u1) / 2 + 1.1, 0.35); pot(k, p[0], 0, p[1], 0.2, 0.42, 77, { col: rgb(132, 92, 72), tall: 0, green: 0.4 });
    } else if (g.len > 2.5) pipe(k, g, 0.4, 0, H, { col: rgb(88, 62, 54) }), unit(k, g, g.len * 0.6, 3.4), grille(k, g, g.len * 0.3, g.len * 0.3 + 0.6, 4.6, 5.0, 0);
  }
  { // the boards meet at the corners: what stands proud of two walls is closed between them
    const r = outward(ring), n = r.length, off = (a: V2) => ([f, lane].some((g) => Math.hypot(g.a[0] - a[0], g.a[1] - a[1]) < 0.1) ? 0.12 : 0);
    for (let i = 0; i < n; i++) {
      const a = new Face(k, r[(i + n - 1) % n], r[i]), b = new Face(k, r[i], r[(i + 1) % n]), da = off(a.a), db = off(b.a), P = r[i];
      if (da + db < 0.1) continue;
      const det = a.n[0] * b.n[1] - a.n[1] * b.n[0], X: V2 = [(da * b.n[1] - db * a.n[1]) / det, (db * a.n[0] - da * b.n[0]) / det];
      k.block('metal', [P, [P[0] + a.n[0] * da, P[1] + a.n[1] * da], [P[0] + X[0], P[1] + X[1]], [P[0] + b.n[0] * db, P[1] + b.n[1] * db]].filter((q, j, l) => j === 0 || Math.hypot(q[0] - l[j - 1][0], q[1] - l[j - 1][1]) > 0.01) as V2[], y1, H, S, true);
    }
  }
  k.roof('metal', ring, H, 0.35, 0.12, S, L(rgb(104, 106, 104), 2, 1));
  for (const g of k.faces(ring)) coping(k, g, H, { col: rgb(58, 44, 40), out: 0.14 });
  roofKit(k, f, 3, 9, -7, -3, H - 0.35, 91, 4);
  k.detail(() => {
    const [s0] = U(0.35, 0.75);
    f.box('metal', s0, s0 + 0.55, 3.45, 3.7, 0.13, 0.2, L(rgb(60, 84, 130))), f.letters('y_soonb', s0 + 0.275, 3.52, 0.11, { col: rgb(206, 206, 200), d: 0.205, t: 0.004, day: 0.1, night: 0.4, fit: 0.48 });
    const [a, c] = U(0.15, 0.7); // the yellow board that asks nobody to park here
    f.box('metal', a, c, 1.75, 2.1, 0, 0.02, L(rgb(190, 156, 66)), true), f.box('metal', a, c, 1.62, 1.74, 0, 0.02, L(rgb(140, 56, 48)), true), f.letters('y_nopark', (a + c) / 2, 1.87, 0.1, { col: rgb(54, 46, 36), d: 0.022, t: 0.003, day: 0, night: 0, fit: 0.48 });
  });
}
