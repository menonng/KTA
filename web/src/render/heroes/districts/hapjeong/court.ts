// The mall over 합정역 between its towers: the round court under its lattice and umbrellas, the pavilion with a lawn on its
// back, the hall of dark timber slats, and the paved ground round them (docs/districts/hapjeong.md).
import { ball, disc, guest, I, room, shelves, table } from '../../indoors';
import { Face, inset, outward, rgb, rng, shade, type Kit, type Look, type RGB, type V2, type V3 } from '../../kit';
import { DARK, L, mix } from './parts';
import { garden, ribbon } from './mall';
import { ALU, bed, bench, bin, bollard, camera, chair, grate, INK, IRON, leaf, manhole, OAK, sheetOf, spots, stand, tree } from './street';

const TAN = rgb(172, 163, 148), STONE = L(TAN, 1.2, 0.6, 2), CAP = L(shade(TAN, 1.03), 1.2, 0.6), SOFFIT = L(rgb(66, 54, 46), 0.14, 0), PAVE = L(rgb(156, 149, 136), 0.9, 0.45), BLACK = L(rgb(52, 54, 56), 0.9, 0.45);
const COATS = [rgb(92, 84, 78), rgb(70, 82, 92), rgb(140, 70, 62), rgb(150, 142, 128), rgb(64, 66, 70), rgb(98, 108, 84)], HAIR = [rgb(24, 21, 20), rgb(44, 33, 28)];
export const person = (k: Kit, p: V3, yaw: number, i: number, deep = 0.5, sits = false) => guest(k, p[0], p[1], p[2], yaw, sits, COATS[i % 6], HAIR[i % 2], deep);

/** A shop of the mall: a room as deep as there is room for, goods at its back, racks and tables, somebody; glass, doors, its lit name. */
export function shop(k: Kit, f: Face, y0: number, y1: number, deep: number, seed: number, o: { u0?: number; u1?: number; name?: string; people?: boolean; l?: Look; lite?: boolean } = {}) {
  const u0 = o.u0 ?? 0.12, u1 = o.u1 ?? f.len - 0.12, w = u1 - u0, R = rng(seed * 31 + 5), kind = seed % 4, head = y1 - 0.62, l = o.l ?? INK;
  const wall = [rgb(196, 189, 176), rgb(154, 138, 116), rgb(182, 184, 182), rgb(134, 108, 86)][kind], floor = [rgb(150, 142, 130), rgb(128, 96, 66), rgb(168, 166, 160), rgb(104, 84, 68)][kind];
  room(k, f, u0, u1, y0, y1, -0.06, deep, { floor, wall, ceil: kind % 2 ? rgb(64, 60, 56) : rgb(188, 186, 180), lamps: 'spots', lamp: rgb(255, 236, 206) });
  k.quad('inn', f.at(u1 - 0.005, y0, -deep), f.at(u1 - 0.005, y0, -0.06), f.at(u1 - 0.005, y1, -0.06), f.at(u1 - 0.005, y1, -deep), I(shade(wall, 0.9), deep / 2, 0, 1), [[2000 + deep, 0], [2000, 0], [2000, y1 - y0], [2000 + deep, y1 - y0]]);
  f.pane(u0, u1, y0 + 0.04, head, -0.03, 0.06, 1);
  f.box('metal', u0, u1, head, y1, -0.06, 0.06, l);
  const g = (a: number): RGB => [rgb(96, 104, 98), rgb(150, 120, 84), rgb(128, 72, 62), rgb(176, 170, 156), rgb(62, 66, 76), rgb(134, 128, 108)][a % 6];
  // (`lite`: upper floors seen from below: no racks or tables, fewer boards)
  k.detail(() => shelves(k, f, u0 + 0.3, u1 - 0.3, y0 + 0.35, head - 0.2, -deep - 0.04, o.lite ? 2 : 3, (['g_beauty', 'g_game', 'g_beauty', 'g_bakery'] as const)[kind], seed + 40, shade(wall, 0.85), 0.5, deep));
  k.detail(() => {
    const n = Math.max(2, Math.round(w / (o.lite ? 3 : 1.6))), m = n >> 1, at = (i: number) => u0 + (w * i) / n;
    f.frame({ u0, u1, y0, y1: head }, -0.04, 0.05, 0.09, l, { u: Array.from({ length: n - 1 }, (_, i) => at(i + 1)) });
    if (y0 < 1) leaf(k, f, at(m), at(m + 1) - 0.0, y0, Math.min(head, y0 + 2.4), -0.05, l, seed % 2 ? 'l' : 'r', true);
    if (o.name) { const s = k.page.at(o.name), h = Math.min(0.5, (w * 0.62) / s.w); sheetOf(k, f, o.name, (u0 + u1) / 2, head + (y1 - head - h) / 2, h, 0.06, { night: 0.95, rim: l }); }
    if (o.lite) { /* */ } else if (kind === 0 || kind === 2) for (const t of [0.24, 0.76]) { // clothes on rails
      const c = u0 + w * t, d = -deep * 0.45;
      f.box('inn', c - 0.75, c + 0.75, y0 + 1.42, y0 + 1.45, d - 0.02, d + 0.02, I(rgb(60, 60, 62), 1.4));
      for (const e of [-0.72, 0.72]) f.box('inn', c + e - 0.015, c + e + 0.015, y0, y0 + 1.43, d - 0.02, d + 0.02, I(rgb(60, 60, 62), 1.4));
      for (let i = 0; i < 9; i++) { // (front edge and the two sides of each garment: no other side is seen)
        const e = c - 0.64 + i * 0.16, a = y0 + 1.4 - 0.62 - R() * 0.25, b = y0 + 1.38, q = I(g(Math.floor(R() * 6)), 1.4, 0.12);
        f.rect('inn', e - 0.035, e + 0.035, a, b, d + 0.22, q);
        k.quad('inn', f.at(e - 0.035, a, d - 0.22), f.at(e - 0.035, a, d + 0.22), f.at(e - 0.035, b, d + 0.22), f.at(e - 0.035, b, d - 0.22), q), k.quad('inn', f.at(e + 0.035, a, d + 0.22), f.at(e + 0.035, a, d - 0.22), f.at(e + 0.035, b, d - 0.22), f.at(e + 0.035, b, d + 0.22), q);
      }
    } else for (const t of [0.26, 0.74]) { // tables, or a counter with its lamp
      const p = f.at(u0 + w * t, y0, -deep * 0.5);
      table(k, p[0], y0, p[2], 0.38, 0.74, rgb(146, 104, 68), 1.5), ball(k, 'inn', [p[0], y0 + 2.1, p[2]], 0.12, I(rgb(255, 220, 160), 1.5, 3), 8), k.bar('inn', [p[0], y0 + 2.2, p[2]], [p[0], y1, p[2]], 0.012, 0.012, I(rgb(50, 48, 46), 1.5));
    }
    if (o.people ?? true) { const p = f.at(u0 + w * (0.38 + R() * 0.24), y0, -deep * (0.35 + R() * 0.4)); person(k, p, R() * 6, seed, deep * 0.5); }
  });
}
/** An open umbrella hanging from a thread. */
function brolly(k: Kit, c: V3, r: number, col: RGB, tilt: number) {
  const n = 8, P = (i: number): V3 => [c[0] + Math.cos((i / n) * 6.2832) * r, c[1] - r * 0.42 + Math.sin((i / n) * 6.2832 + tilt) * 0.06, c[2] + Math.sin((i / n) * 6.2832) * r], l = L(col), d = L(shade(col, 0.78));
  for (let i = 0; i < n; i++) k.tri('conc', c, P(i + 1), P(i), i % 2 ? l : L(shade(col, 0.93))), k.tri('conc', c, P(i), P(i + 1), d);
  k.bar('metal', [c[0], c[1] - r * 0.95, c[2]], [c[0], c[1] + 0.06, c[2]], 0.02, 0.02, INK);
}
/** A parasol, its table and chairs, people at it. */
function parasol(k: Kit, x: number, z: number, seed: number, y = 0.05, col = rgb(118, 52, 46)) {
  k.detail(() => {
    const n = 8, P = (r: number, h: number, i: number): V3 => [x + Math.cos((i / n) * 6.2832) * r, y + h, z + Math.sin((i / n) * 6.2832) * r];
    for (let i = 0; i < n; i++) {
      const l = L(shade(col, i % 2 ? 1 : 0.92));
      k.tri('conc', [x, y + 2.75, z], P(1.35, 2.28, i + 1), P(1.35, 2.28, i), l), k.tri('conc', [x, y + 2.75, z], P(1.35, 2.28, i), P(1.35, 2.28, i + 1), L(shade(col, 0.7)));
      k.quad('conc', P(1.35, 2.1, i + 1), P(1.35, 2.1, i), P(1.35, 2.28, i), P(1.35, 2.28, i + 1), l), k.quad('conc', P(1.35, 2.1, i), P(1.35, 2.1, i + 1), P(1.35, 2.28, i + 1), P(1.35, 2.28, i), L(shade(col, 0.7)));
      k.bar('metal', [x, y + 2.68, z], P(1.34, 2.25, i), 0.016, 0.016, ALU);
    }
    k.tube('metal', x, z, 0.024, y, y + 2.8, ALU, 8), k.tube('conc', x, z, 0.27, y, y + 0.09, L(rgb(96, 94, 90)), 12);
  });
  stand(k, x, z, 0.4, IRON, y);
  for (let i = 0; i < 3; i++) {
    const a = seed + i * 2.1, px = x + Math.sin(a) * 0.78, pz = z + Math.cos(a) * 0.78;
    chair(k, px, pz, a + Math.PI, IRON, y);
    if ((i + seed) % 3 !== 1 && (i || seed < 3)) k.detail(() => person(k, [px, y + 0.47, pz], a + Math.PI, seed + i, 0.5, true));
  }
}
/** A pair of moving stairs going up `rise` along their own x from (x, z): steps, glass sides with black rails, steel cladding. */
function escalators(k: Kit, x: number, y: number, z: number, yaw: number, rise: number) {
  const c = Math.cos(yaw), s = Math.sin(yaw), P = (a: number, h: number, b: number): V3 => [x + a * c + b * s, y + h, z - a * s + b * c], n = Math.round(rise / 0.2), go = 0.346, run = n * go, e0 = 1.5, L1 = e0 + run + 1.5, clad = L(rgb(150, 153, 152), 1.1, 0), comb = L(rgb(122, 126, 126)), st = L(rgb(74, 77, 79));
  const h = (a: number) => (a < e0 ? 0 : a > e0 + run ? rise : ((a - e0) / run) * rise);
  const pane = (b: number) => { for (const [p, q] of [[0.15, e0], [e0, e0 + run], [e0 + run, L1 - 0.15]]) for (const f of [1, -1]) { const v = [P(p, h(p) + 0.12, b), P(q, h(q) + 0.12, b), P(q, h(q) + 0.86, b), P(p, h(p) + 0.86, b)] as [V3, V3, V3, V3]; if (f < 0) v.reverse(); k.quad('pane', ...v, { col: [1, 1, 1], aux: [0.14, 0.9, 0] }); } };
  // (cladding down the two outer sides and under)
  for (const b of [-1.42, 1.42]) {
    const q = [P(0, 0.1, b), P(e0, 0.1, b), P(e0 + run, rise + 0.1, b), P(L1, rise + 0.1, b), P(L1, rise - 0.75, b), P(e0 + run + 0.35, rise - 0.75, b), P(e0 + 1.2, -0.05, b), P(0, -0.05, b)];
    for (const [i, j, m, o] of [[0, 1, 6, 7], [1, 2, 5, 6], [2, 3, 4, 5]]) b < 0 ? k.quad('metal', q[i], q[j], q[m], q[o], clad) : k.quad('metal', q[j], q[i], q[o], q[m], clad);
  }
  k.quad('metal', P(e0 + 1.2, -0.05, -1.42), P(e0 + run + 0.35, rise - 0.75, -1.42), P(e0 + run + 0.35, rise - 0.75, 1.42), P(e0 + 1.2, -0.05, 1.42), clad);
  k.quad('metal', P(e0 + run + 0.35, rise - 0.75, -1.42), P(L1, rise - 0.75, -1.42), P(L1, rise - 0.75, 1.42), P(e0 + run + 0.35, rise - 0.75, 1.42), clad);
  for (const b of [-0.72, 0.72]) {
    k.detail(() => {
      for (let i = 0; i < n; i++) {
        const a = e0 + i * go, y1 = (i + 1) * 0.2 * (rise / (n * 0.2)), y0 = y1 - rise / n;
        k.quad('metal', P(a, y0, b + 0.5), P(a, y0, b - 0.5), P(a, y1, b - 0.5), P(a, y1, b + 0.5), { col: rgb(96, 100, 102), aux: [0.05, 0, 0] });
        k.quad('metal', P(a, y1, b + 0.5), P(a, y1, b - 0.5), P(a + go, y1, b - 0.5), P(a + go, y1, b + 0.5), { ...st, aux: [0, 0.03, 0] });
        k.quad('metal', P(a + 0.0, y1 + 0.003, b + 0.5), P(a, y1 + 0.003, b - 0.5), P(a + 0.035, y1 + 0.003, b - 0.5), P(a + 0.035, y1 + 0.003, b + 0.5), L(rgb(182, 152, 62)));
      }
      for (const [p, q, v] of [[0, e0, 0.02], [e0 + run, L1, rise + 0.005]]) k.quad('metal', P(p, v, b + 0.5), P(p, v, b - 0.5), P(q, v, b - 0.5), P(q, v, b + 0.5), { ...comb, aux: [0.06, 0, 0] });
      for (const t of [-0.56, 0.56]) {
        const r: V3[] = [P(0.0, 0.5, b + t), P(0.05, 0.84, b + t), P(0.3, 0.97, b + t), P(e0, 0.97, b + t), P(e0 + run, rise + 0.97, b + t), P(L1 - 0.3, rise + 0.97, b + t), P(L1 - 0.05, rise + 0.84, b + t), P(L1, rise + 0.5, b + t)];
        for (let i = 0; i + 1 < r.length; i++) k.bar('metal', r[i], r[i + 1], 0.09, 0.05, INK);
        for (const [p, q] of [[0.1, e0], [e0, e0 + run], [e0 + run, L1 - 0.1]]) k.bar('metal', P(p, h(p) + 0.06, b + t), P(q, h(q) + 0.06, b + t), 0.2, 0.14, ALU), k.bar('metal', P(p, h(p) + 0.89, b + t), P(q, h(q) + 0.89, b + t), 0.045, 0.05, ALU);
      }
    });
    pane(b - 0.56), pane(b + 0.56);
  }
  k.detail(() => { person(k, P(e0 + go * 7.5, (rise / n) * 8, -0.9), yaw + 1.57, 2), person(k, P(e0 + go * 14.5, (rise / n) * 15, -0.6), yaw + 1.57, 3); });
  return L1;
}

/** The kidney-shaped pavilion with a lawn on it, and the round court with its lattice roof and umbrellas. */
export function mallCourt(k: Kit) {
  const P: V2[] = [[-1083, 732.15], [-1086.05, 733.3], [-1091.8, 721], [-1094.55, 713.25], [-1092, 716.5], [-1078.6, 720.95], [-1072.55, 719.6], [-1067.15, 719.15], [-1060.1, 719.95], [-1053.6, 722.55], [-1049.6, 726.25], [-1047, 731.2], [-1046.35, 735.1], [-1047.6, 738.95], [-1050.4, 740.65], [-1054, 741.2], [-1059.2, 740.05], [-1061.8, 737.75], [-1063.15, 730.75], [-1065.9, 726.15], [-1070.85, 724.85], [-1079.9, 730.3]];
  const r = outward(P), g = inset(r, 0.9), rim = L(rgb(66, 60, 54));
  // shops on the ground and eating places over them wherever the wall runs long enough, plain glass round the bends
  let s = 0;
  k.faces(g).forEach((f) => {
    const deep = f.len > 7 ? 2.6 : 2;
    if (f.len > 3) shop(k, f, 0.08, 3.5, deep, 3 + s, { people: s % 4 === 0, name: `hj_f${(s % 8) + 1}` }), shop(k, f, 5.65, 7.7, deep, 8 + s * 3, { people: false, l: ALU, lite: true }), s++;
    else f.glass(0, f.len, 0.08, 3.5, 0, { nu: Math.max(1, Math.round(f.len / 1.4)), nv: 1, col: rgb(52, 62, 62), line: 0.05, use: 2 }), f.glass(0, f.len, 5.65, 7.7, 0, { nu: Math.max(1, Math.round(f.len / 1.4)), nv: 1, col: rgb(58, 66, 64), line: 0.05, use: 2 });
    f.box('stone', 0, f.len, 0, 0.1, -0.02, 0.12, L(rgb(84, 82, 78)));
    // (tubs of green on the ledge of the upper floor, its glass rail)
    k.detail(() => { for (let u = 0.7; u < f.len; u += 3.4) k.shrub(...f.at(u, 5.6, 0.62), 0.33, Math.round(u * 7 + f.a[0])); });
  });
  k.cap('metal', r, 3.6, SOFFIT, true), k.ring('stone', r, 3.6, 5.6, STONE), k.cap('stone', r, 5.6, CAP, false, [g]);
  k.cap('metal', r, 7.7, SOFFIT, true), k.ring('stone', r, 7.7, 11.2, STONE), k.cap('stone', r, 11.2, CAP, false, [inset(r, 0.5)]);
  for (const y of [4.55, 9.4]) k.ring('metal', inset(r, -0.012), y, y + 0.07, rim);
  for (const [y, h] of [[3.56, 0.1], [7.66, 0.1], [5.56, 0.08], [11.16, 0.1]]) k.ring('metal', inset(r, -0.03), y, y + h, L(rgb(96, 90, 82)));
  garden(k, inset(r, 0.45), 10.7, 60, 0.75, 12);
  k.detail(() => {
    // fins of steel waving along the stone, lamps under both edges, a rail before the upper floor, young trees on the roof
    k.faces(r).forEach((f, j) => {
      if (f.len > 3.4) for (let u = 0.15; u < f.len; u += 0.32) { const w = 0.1 + 0.16 * (0.5 + 0.5 * Math.sin(u * 1.5 + j)), a = 3.85 + 0.5 * Math.sin(u * 0.9 + j * 2); const q = L(rgb(142, 144, 142)); f.rect('metal', u - 0.018, u + 0.018, a, 5.3, w, q), k.quad('metal', f.at(u - 0.018, a, 0), f.at(u - 0.018, a, w), f.at(u - 0.018, 5.3, w), f.at(u - 0.018, 5.3, 0), q), k.quad('metal', f.at(u + 0.018, a, w), f.at(u + 0.018, a, 0), f.at(u + 0.018, 5.3, 0), f.at(u + 0.018, 5.3, w), q); }
      const n = Math.max(1, Math.round(f.len / 1.4));
      for (let i = 0; i < n; i++) { const u = ((i + 0.5) * f.len) / n; for (const y of [3.585, 7.685]) { const p = f.at(u, y, -0.45); k.quad('lamp', [p[0] - 0.07, y, p[2] - 0.07], [p[0] + 0.07, y, p[2] - 0.07], [p[0] + 0.07, y, p[2] + 0.07], [p[0] - 0.07, y, p[2] + 0.07], L(rgb(255, 226, 180))); } f.box('metal', u - 0.015, u + 0.015, 5.6, 6.55, -0.1, -0.07, ALU); }
      f.box('metal', 0, f.len, 6.53, 6.58, -0.11, -0.06, ALU), f.pane(0, f.len, 5.68, 6.5, -0.085, 0.05, 0.8), f.wash(0, f.len, 3.6, 2.7, -0.88, rgb(110, 82, 48));
    });
  });
  for (const [x, z, h] of [[-1054, 731, 3.4], [-1051, 735.5, 2.8], [-1083, 725, 2.8]]) tree(k, x, z, h, Math.round(x + z), 10.7, { r: h * 0.3 });

  // the round court: shops all round on two floors, sea-green fascias under glass, pale and timber columns, a lattice over it
  const c: V2 = [-1032.9, 680.35], N = 14, ring = (a: number, n = 56): V2[] => Array.from({ length: n }, (_, i) => [c[0] + Math.cos((i / n) * 6.28319) * a, c[1] + Math.sin((i / n) * 6.28319) * a]);
  const o = ring(16.8), i14 = ring(15.3, N), hole = ring(10.5), jade = L(rgb(98, 122, 113), 1.4, 0), jg = { col: rgb(112, 142, 132), aux: [0.02, 0.02, 4] as V3 };
  k.faces(i14).forEach((f, j) => {
    shop(k, f, 0.08, 3.65, 4.1, j, { u0: 0.3, u1: f.len - 0.3, people: j % 4 === 0, name: `hj_f${(j % 8) + 1}` }), shop(k, f, 4.35, 8.35, 4.1, j * 3 + 2, { u0: 0.3, u1: f.len - 0.3, name: `hj_f${((j + 3) % 8) + 1}`, people: j === 3, lite: true });
    for (const [a, b] of [[0, 0.3], [f.len - 0.3, f.len]]) for (const [y0, y1] of [[0, 3.7], [4.3, 8.4]]) f.box('stone', a, b, y0, y1, -0.2, 0.08, STONE);
    f.box('stone', 0, f.len, 0, 0.08, -0.02, 0.14, L(rgb(84, 82, 78)));
  });
  // (where the moving stairs land the balustrade is open)
  const gate = (f: Face, y: number) => y < 6 && Math.abs(f.a[0] * 0.5 + f.b[0] * 0.5 - (c[0] - 2.2)) < 1.9 && f.a[1] > c[1];
  for (const y of [3.7, 8.4]) for (const f of k.faces(o)) {
    f.rect('metal', 0, f.len, y, y + 0.95, 0, jade), f.box('metal', 0, f.len, y - 0.03, y + 0.05, -0.05, 0.05, ALU), f.box('metal', 0, f.len, y + 0.9, y + 0.98, -0.08, 0.05, ALU);
    if (gate(f, y)) continue;
    f.pane(0, f.len, y + 0.98, y + 1.72, -0.02, 0.06, 0.9), k.detail(() => (f.box('metal', 0, f.len, y + 1.7, y + 1.76, -0.06, 0.02, ALU), f.rect('metal', -0.02, 0.02, y + 0.95, y + 1.72, 0.01, ALU)));
  }
  for (const y of [3.7, 8.4]) k.cap('metal', o, y, SOFFIT, true, [i14]);
  k.cap('stone', o, 9.35, L(TAN, 0.6, 0.6), false, [hole]), k.cap('stone', o, 4.34, L(TAN, 0.6, 0.6), false, [i14]);
  spots(k, Array.from({ length: 28 }, (_, j) => { const a = ((j + 0.5) / 28) * 6.2832; return [3.69, 8.39].map((y) => [c[0] + Math.cos(a) * 15.95, y, c[1] + Math.sin(a) * 15.95] as V3); }).flat(), 0.09);
  // down inside: decks of shops again, rings of pale and dark stone, a chequered stage
  const down = [...hole].reverse(), q = outward(down), back = (y0: number, y1: number, m: 'glass' | 'stone' | 'metal', l: Look) => down.forEach((_, j) => new Face(k, q[(j + 1) % down.length], q[j]).rect(m, 0, 2 * 10.5 * Math.sin(Math.PI / down.length), y0, y1, 0, l));
  back(8.5, 9.4, 'metal', jade), back(9.4, 10.3, 'glass', jg), back(4.9, 8.5, 'glass', { col: rgb(86, 78, 62), aux: [0.001, 0.02, 2] }), back(4, 4.9, 'metal', jade), back(0.1, 4, 'glass', { col: rgb(86, 78, 62), aux: [0.001, 0.02, 2] });
  k.cap('stone', hole, 0.1, PAVE, false, [ring(8)]), k.cap('stone', ring(8), 0.1, BLACK, false, [ring(6.2)]), k.cap('stone', ring(6.2), 0.1, PAVE, false, [ring(4)]), k.cap('stone', ring(4), 0.1, BLACK);
  k.detail(() => {
    for (let a = 0; a < 5; a++) for (let b = 0; b < 3; b++) k.box('conc', c[0] - 2.4 + a * 1.2, 0.1, c[1] - 7.6 + b * 1.2, 0.6, 0.5, 0.6, 0, (a + b) % 2 ? L(rgb(172, 170, 164)) : L(rgb(48, 50, 54)));
    for (let j = 0; j < 3; j++) { const a = 0.3 + j * 0.9, d = 2 + (j % 3) * 1.1; person(k, [c[0] + Math.cos(a) * d * 1.3, 0.1, c[1] + Math.sin(a) * d], 3.14 + (j % 5) * 0.1, j); }
  });
  for (let j = 0; j < 12; j++) {
    const a = ((j + 0.5) / 12) * 6.28319, x = c[0] + Math.cos(a) * 16.15, z = c[1] + Math.sin(a) * 16.15, wood = j % 3 === 0;
    k.tube('conc', x, z, 0.34, 0, 12.5, wood ? L(rgb(118, 80, 52), 0.16, 0) : L(rgb(158, 160, 156), 0, 2.4), 12);
    k.detail(() => { k.tube('metal', x, z, 0.38, 0, 0.16, INK, 12), k.tube('metal', x, z, 0.37, 3.2, 3.3, ALU, 12), k.tube('metal', x, z, 0.37, 12.1, 12.5, ALU, 12); });
  }
  const pipe = L(rgb(188, 192, 190)), seg = (q: V3[], w: number) => { for (let j = 0; j + 1 < q.length; j++) k.bar('metal', q[j], q[j + 1], w, w * 1.3, pipe); };
  const arc = (a: number, y: number, n = 48): V3[] => Array.from({ length: n + 1 }, (_, j) => [c[0] + Math.cos((j / n) * 6.28319) * a, y, c[1] + Math.sin((j / n) * 6.28319) * a]);
  seg(arc(16.6, 12.9), 0.42), seg(arc(17.2, 12.5), 0.2), seg(arc(9, 12.9, 32), 0.22);
  for (let j = -4; j <= 4; j++) {
    const t = j * 3.6, h = Math.sqrt(Math.max(0, 16.5 ** 2 - t * t));
    seg([[c[0] - h, 12.8, c[1] + t], [c[0] + h, 12.8, c[1] + t]], 0.2);
    seg(Array.from({ length: 13 }, (_, q) => { const v = -h + (2 * h * q) / 12; return [c[0] + t + Math.sin(v * 0.33 + j) * 1.7 * (1 - (v / 16.6) ** 2), 12.95, c[1] + v] as V3; }), 0.24);
  }
  k.detail(() => {
    const R = rng(77), cols = [rgb(152, 62, 54), rgb(176, 138, 58), rgb(96, 122, 72), rgb(168, 92, 54), rgb(150, 84, 98), rgb(84, 112, 124)];
    for (let j = 0; j < 44; j++) { const a = j * 2.39996, d = 15.4 * Math.sqrt((j + 0.5) / 44), y = 11.75 + R() * 0.75; brolly(k, [c[0] + Math.cos(a) * d, y, c[1] + Math.sin(a) * d], 0.84, cols[j % 6], R() * 6), k.bar('metal', [c[0] + Math.cos(a) * d, y, c[1] + Math.sin(a) * d], [c[0] + Math.cos(a) * d, 12.8, c[1] + Math.sin(a) * d], 0.01, 0.01, ALU); }
  });

  // moving stairs up to the upper deck along the south side, a landing into it
  const ez = c[1] + 19.2, ex = c[0] + 8.6, el = escalators(k, ex, 0.05, ez, Math.PI, 4.29), lx = ex - el;
  k.block('stone', [[lx + 0.05, ez - 1.5], [lx + 0.05, ez + 1.5], [lx - 2, ez + 1.5], [lx - 2, c[1] + 16.5], [lx + 3.6, c[1] + 16.4], [lx + 3.6, ez - 1.5]], 3.75, 4.335, STONE, true, L(TAN, 0.6, 0.6));
  { const A = new Face(k, [lx - 2, ez + 1.5], [lx, ez + 1.5]), B = new Face(k, [lx - 2, c[1] + 16.5], [lx - 2, ez + 1.5]); for (const f of [A, B]) f.pane(0, f.len, 4.4, 5.38, -0.05, 0.06, 0.9), k.detail(() => (f.box('metal', 0, f.len, 5.38, 5.44, -0.08, -0.02, ALU), f.box('metal', 0, 0.04, 4.34, 5.38, -0.07, -0.03, ALU), f.box('metal', f.len - 0.04, f.len, 4.34, 5.38, -0.07, -0.03, ALU))); }
  k.tube('conc', lx - 1, ez + 0.4, 0.28, 0, 3.75, L(rgb(118, 80, 52), 0.16, 0), 16), k.tube('conc', lx - 1, ez + 0.4, 0.33, 0, 0.14, INK, 16);

  // the ground between: pale stone with a dark winding band, a long pool like a leaf, tables under red parasols
  const yard: V2[] = [[-1051.5, 697.5], [-1047.5, 722.5], [-1041, 727.5], [-1031, 727.5], [-1024.8, 722], [-1024.6, 709.5], [-1021, 704], [-1017.5, 690], ...Array.from({ length: 12 }, (_, j) => { const a = 0.45 + (j / 11) * 2.2; return [c[0] + Math.cos(a) * 15.2, c[1] + Math.sin(a) * 15.2] as V2; })];
  k.cap('stone', outward(yard), 0.05, PAVE), k.cap('stone', ring(18.6), 0.045, L(shade(PAVE.col, 0.94), 0.6, 0.3), false, [ring(15)]);
  const leafOf = (w: number, y: number, e: number): V2[] => Array.from({ length: 24 }, (_, j) => { const a = (j / 24) * 6.2832, t = Math.cos(a), v = Math.sin(a) * (1 - 0.35 * t); return [-1037.4 + Math.sin(t * 1.3) * 1.6 + v * w, 713.6 + t * e] as V2; });
  k.block('stone', leafOf(2.25, 0, 9.4), 0.05, 0.42, L(rgb(66, 66, 66), 1, 0), false), k.cap('glass', leafOf(1.95, 0, 9.0), 0.424, { col: rgb(34, 44, 46), aux: [0.001, 0.001, -1] });
  k.detail(() => {
    for (const [x, z] of [[-1037.8, 708], [-1037, 713], [-1036.6, 718.6]]) k.tube('metal', x, z, 0.06, 0.4, 0.5, ALU, 10), k.tube('glass', x, z, 0.025, 0.5, 1.15, { col: rgb(176, 190, 190), aux: [0.02, 0.02, -1] }, 6);
    for (let t = -1; t < 1; t += 0.14) k.bar('conc', [-1034.3 + Math.sin(t * 1.3) * 1.6, 0.055, 713.6 + t * 10.5], [-1034.3 + Math.sin((t + 0.14) * 1.3) * 1.6, 0.055, 713.6 + (t + 0.14) * 10.5], 0.5, 0.006, L(rgb(70, 70, 70)), [0, 1, 0]);
  });
  for (const [x, z, n] of [[-1029.6, 707.5, 1], [-1028.6, 713.6, 2], [-1043.6, 708.6, 4], [-1043.4, 713.2, 5]]) parasol(k, x, z, n);
  for (const [x, z, a] of [[-1041.4, 719.6, 1.4], [-1032.2, 721.5, -1.4], [-1046.3, 703.4, 0.9]]) bench(k, x, z, a, 1.8, 0.05, true);
  for (const [a, b, n] of [[[-1049.3, 704], [-1047.9, 712.6], 1], [[-1030.8, 726.9], [-1039.8, 726.9], 2]] as [V2, V2, number][]) { const f = new Face(k, a, b); bed(k, f, 0.3, f.len - 0.3, -0.55, 0.55, 0.55, 90 + n, { l: STONE, m: 'stone', r: 0.5 }); }
  for (const [x, z, h] of [[-1048.7, 706, 5.4], [-1048.2, 710.8, 6], [-1033, 726.9, 5.8], [-1037.6, 726.9, 5.2]]) tree(k, x, z, h, Math.round(h * 10), 0.5);
  k.detail(() => {
    // the board of floors, a banner of the concert, lamps on slim posts
    const f = new Face(k, [-1026.7, 704.1], [-1027.7, 704.6]);
    f.box('metal', 0, 1.12, 0.05, 2.25, -0.16, 0, L(rgb(54, 58, 60)), true);
    for (const [x, z] of [[-1046.3, 699.6], [-1026.4, 720.4], [-1042.6, 723.2]]) k.tube('metal', x, z, 0.055, 0.05, 4.2, IRON, 8), k.box('metal', x, 4.2, z, 0.3, 0.08, 0.12, 0.6, IRON, true), k.box('lamp', x, 4.19, z, 0.26, 0.012, 0.09, 0.6, L(rgb(255, 228, 186)), true);
    [[-1036, 702.6, 1, 0.4], [-1035.3, 702.9, 2, -2.2], [-1031.4, 704.4, 0, 2.8], [-1040.6, 704, 3, 1], [-1031.2, 719.8, 4, 3.3]].forEach(([x, z, n, y]) => person(k, [x, 0.05, z], y, n));
  });
  { const f = new Face(k, [-1026.7, 704.1], [-1027.7, 704.6]); sheetOf(k, f, 'hj_map', 0.56, 0.55, 1.55, 0.0, { night: 0.9 }); const g = new Face(k, [-1044.6, 700.6], [-1045.6, 700.2]); g.box('metal', 0.1, 0.94, 0.05, 1.9, -0.05, 0, IRON, true), sheetOf(k, g, 'hj_p1', 0.52, 0.55, 1.15, 0, { night: 0.5 }); }
  bin(k, -1045.2, 706.4, 0.05), bin(k, -1030.6, 723.6, 0.05), manhole(k, -1040.2, 701.8, 0.33, 0.05), manhole(k, -1027, 717.2, 0.33, 0.05);
  for (let j = 0; j < 7; j++) { const a = 0.5 + j * 0.34; if (j !== 3 && j !== 2) grate(k, c[0] + Math.cos(a) * 17.6, c[1] + Math.sin(a) * 17.6, Math.PI / 2 - a, 3, 0.22, 0.05); }
  void disc, void ribbon, void camera, void bollard, void mix, void DARK;
}

/** The hall behind dark timber slats: a foyer on two floors round an inner wall of warm boards, a sloping lawn over it. */
export function mallHall(k: Kit) {
  const p: V2[] = [[-987.85, 696.5], [-992.35, 696.85], [-995.45, 696.45], [-997.65, 695.5], [-999.35, 694], [-1000.6, 691.95], [-1002.9, 687.85], [-1004.55, 685.65], [-1007.35, 683.95], [-1011.35, 682.65], [-1008.8, 678.35], [-1001.7, 669.85], [-994.8, 663.95], [-986.65, 658.9], [-979.6, 655.95], [-974.85, 661.5], [-971.35, 666.15], [-968.65, 671], [-967.05, 674.8], [-965.1, 681.1], [-963.7, 686.75], [-969.75, 690.5], [-975, 692.9], [-982.1, 695.45]];
  const top = (x: number, z: number) => 10.5 + 5.5 * Math.min(1, Math.max(0, ((x + 1010) * 0.7 + (700 - z) * 0.7) / 60)), r = outward(p), g = inset(r, 1.1), core = inset(r, 5.6), lip = inset(r, 2.4);
  const near = (f: Face, q: V2) => Math.hypot((f.a[0] + f.b[0]) / 2 - q[0], (f.a[1] + f.b[1]) / 2 - q[1]) < 2.2, door = (f: Face) => near(f, [-964.4, 683.9]) || near(f, [-1001.7, 689.9]);
  // the foyer: boards of warm wood round the auditorium, two floors of stone, lamps, pictures of what is on
  const warm = rgb(142, 108, 76);
  for (const f of k.faces(core)) {
    f.rect('inn', 0, f.len, 0.1, 4.5, 0, I(warm, 3, 0.35, 1), 2000), f.rect('inn', 0, f.len, 4.75, 9.7, 0, I(shade(warm, 0.95), 3, 0.5, 1), 2000);
    k.detail(() => {
      for (let u = 0.3; u < f.len; u += 0.6) for (const [a, b] of [[0.1, 4.5], [4.75, 9.7]]) f.box('inn', u - 0.02, u + 0.02, a, b, 0, 0.05, I(rgb(92, 66, 46), 3, 0.1));
      for (let u = 1.4; u < f.len - 1; u += 2.6) f.box('inn', u - 0.05, u + 0.05, 2.9, 3.2, 0, 0.12, I(rgb(255, 214, 150), 2.5, 3)), f.box('inn', u - 0.05, u + 0.05, 7.4, 7.8, 0, 0.12, I(rgb(255, 214, 150), 2.5, 3));
    });
  }
  const marble = (d: number) => I(rgb(168, 158, 142), d, 0.15, 1), dark = (d: number) => I(rgb(92, 72, 54), d, 0.1, 1);
  k.cap('inn', g, 0.1, marble(1.5), false, [core]), k.cap('inn', g, 4.5, dark(1.5), true, [core]), k.cap('inn', lip, 4.75, marble(2), false, [core]), k.cap('inn', g, 9.7, dark(1.5), true, [core]);
  for (const f of k.faces(lip)) f.rect('inn', 0, f.len, 4.5, 4.75, 0, I(rgb(70, 62, 54), 1.3)), f.rect('pane', 0, f.len, 4.75, 5.7, 0, { col: [1, 1, 1], aux: [0.05, 0.5, 0] }), k.detail(() => f.box('inn', 0, f.len, 5.7, 5.76, -0.04, 0.03, I(rgb(150, 150, 146), 1.3)));
  k.detail(() => {
    let j = 0;
    for (const f of k.faces(inset(r, 3.3))) for (let u = 0.9; u < f.len; u += 1.9, j++) {
      disc(k, f.at(u, 4.47, 0), 0.11, I(rgb(255, 226, 176), 1, 3.4), 8), disc(k, f.at(u, 9.67, 0), 0.13, I(rgb(255, 226, 176), 1, 3.4), 8);
      if (j % 3 === 0) person(k, f.at(u, 0.1, (j % 4) * 0.3 - 0.5), j * 1.7, j, 2);
      if (j % 5 === 2) person(k, f.at(u, 4.75, -0.3), j * 2.3, j + 2, 2);
      if (j % 7 === 4) for (const t of [-0.5, 0, 0.5]) f.box('inn', u + t - 0.22, u + t + 0.22, 0.1, 0.52, -0.5, 0.1, I([rgb(112, 52, 44), rgb(92, 84, 76)][j % 2], 2)); // seats
    }
    // (the desk where tickets are torn, its screen)
    for (const f of k.faces(core)) if (f.len > 3 && (near(f, [-969.5, 683]) || near(f, [-997, 687]))) f.box('inn', 0.4, f.len - 0.4, 0.1, 1.15, 0.7, 1.3, I(rgb(90, 62, 44), 2, 0.1)), f.box('inn', 0.35, f.len - 0.35, 1.15, 1.2, 0.65, 1.38, I(rgb(184, 176, 160), 2, 0.3)), f.box('inn', 0.5, f.len - 0.5, 2.3, 3.1, 0.06, 0.14, I(rgb(46, 52, 58), 2, 0.4)), f.letters('hapjeong_hall_ko', f.len / 2, 2.45, 0.45, { col: rgb(226, 214, 190), d: 0.15, t: 0, day: 0.5, night: 1 }), person(k, f.at(f.len / 2, 0.1, 0.4), Math.atan2(f.n[0], f.n[1]), 4, 2.5);
  });
  // tall clear glass in dark frames behind the slats
  const post = L(rgb(42, 38, 35)), wood = L(rgb(60, 47, 39), 0, 0), wood2 = L(rgb(50, 40, 34), 0, 0);
  for (const f of k.faces(g)) {
    f.pane(0, f.len, 0.1, 9.7, 0, 0.08, 0.9), f.box('stone', 0, f.len, 0, 0.12, -0.05, 0.1, L(rgb(72, 70, 66)));
    const n = Math.max(1, Math.round(f.len / 1.9));
    k.detail(() => f.frame({ u0: 0, u1: f.len, y0: 0.1, y1: 9.7 }, -0.03, 0.05, 0.1, INK, { u: Array.from({ length: n - 1 }, (_, i) => ((i + 1) * f.len) / n), y: [3, 4.6, 7.2] }));
  }
  for (const f of k.faces(r)) {
    const a = top(...f.a), b = top(...f.b), at = door(f), w = Math.atan2(f.n[0], f.n[1]);
    // slats: thick ones always, one between them near by (none across the two ways in)
    const row = (i: number) => { const t = i / 34; if (t * a < (at ? 3.55 : 1.15)) return; k.bar('metal', f.at(-0.06, a * t, (i % 4) * 0.03), f.at(f.len + 0.06, b * t, (i % 4) * 0.03), 0.17, 0.2, i % 3 ? wood : wood2); };
    for (let i = 0; i < 34; i += 2) row(i);
    k.detail(() => { for (let i = 1; i < 34; i += 2) row(i); });
    for (let u = 0.02; u < f.len - 0.4; u += 2.6) k.bar('metal', f.at(u, at && u > 0.5 ? 3.4 : 0, -0.35), f.at(u, mix(a, b, u / f.len), -0.35), 0.2, 0.3, post), k.detail(() => { for (let t = 2; t < 34; t += 4) f.box('metal', u - 0.06, u + 0.06, (a * t) / 34 - 0.06, (a * t) / 34 + 0.06, -0.3, -0.05, IRON); });
    k.quad('metal', f.at(0, a - 0.5, 0.15), f.at(f.len, b - 0.5, 0.15), f.at(f.len, b + 0.25, 0.15), f.at(0, a + 0.25, 0.15), L(rgb(96, 82, 68), 2.4, 0)), k.quad('metal', f.at(f.len, b + 0.25, 0.15), f.at(f.len, b + 0.25, -0.5), f.at(0, a + 0.25, -0.5), f.at(0, a + 0.25, 0.15), L(rgb(120, 112, 100)));
    if (!at) {
      // (a low kerb with gravel and lamps shining up the slats)
      f.box('stone', 0, f.len, 0, 0.18, -0.95, 0.12, L(rgb(96, 94, 88), 1.2, 0), true);
      k.detail(() => { for (let u = 0.9; u < f.len; u += 1.8) f.box('lamp', u - 0.09, u + 0.09, 0.18, 0.22, -0.2, -0.06, L(rgb(255, 214, 150)), true); });
      continue;
    }
    // a way in: a dark canopy with the name on its edge, glass doors, show bills in lit cases, ropes, a mat
    f.box('metal', -0.2, f.len + 0.2, 3.0, 3.4, -1.1, 2.1, L(rgb(44, 42, 42)), true), f.letters('hapjeong_hall', f.len / 2, 3.46, 0.42, { col: rgb(216, 208, 190), side: rgb(120, 112, 98), d: 1.95, t: 0.08, day: 0.1, night: 1 }), f.box('lamp', 0, f.len, 2.99, 3.005, 1.9, 1.96, L(rgb(255, 220, 168)), true);
    spots(k, [0.15, 0.4, 0.6, 0.85].flatMap((t) => [f.at(f.len * t, 2.99, 1), f.at(f.len * t, 2.99, -0.3)]), 0.08);
    const m = f.len / 2;
    for (const [q, h] of [[-1.9, 'l'], [-0.95, 'r'], [0.05, 'l'], [1.0, 'r']] as const) leaf(k, f, m + q, m + q + 0.9, 0.12, 2.6, -1.1, INK, h);
    k.block('stone', [f.xz(-0.4, 3), f.xz(f.len + 0.4, 3), f.xz(f.len, -1.1), f.xz(0, -1.1)], 0, 0.11, PAVE);
    k.detail(() => {
      f.box('conc', m - 1.9, m + 1.9, 0.11, 0.13, -0.9, 0.5, L(rgb(54, 52, 50)));
      for (const [u, n] of [[0.35, 1], [f.len - 0.35, 3]]) f.box('metal', u - 0.42, u + 0.42, 0.11, 2.3, 0.18, 0.3, IRON, true), sheetOf(k, f, `hj_p${n}`, u, 0.85, 1.05, 0.3, { night: 0.9 });
      for (const u of [m - 1.1, m + 1.1]) { for (const d of [1.1, 2.5]) { const q = f.xz(u, d); k.tube('metal', q[0], q[1], 0.03, 0.12, 1.05, ALU, 8), k.tube('metal', q[0], q[1], 0.15, 0.11, 0.14, ALU, 12), ball(k, 'metal', [q[0], 1.08, q[1]], 0.045, ALU, 6); } const A = f.at(u, 1, 1.1), B = f.at(u, 1, 2.5); for (let i = 0; i < 6; i++) { const s = (v: number): V3 => [mix(A[0], B[0], v), 1 - 0.8 * v * (1 - v), mix(A[2], B[2], v)]; k.bar('conc', s(i / 6), s((i + 1) / 6), 0.035, 0.035, L(rgb(112, 46, 44))); } }
      person(k, f.at(m - 0.4, 0.11, 1.5), w + 3.1, 1), person(k, f.at(m + 0.3, 0.11, 2.3), w + 2.7, 3), person(k, f.at(0.7, 0.11, 1.4), w + 0.4, 0);
    });
    camera(k, f, f.len - 0.1, 2.75, 0.1);
  }
  // the lawn on its slope, a stone edge, shrubs, hatches for smoke
  const m = r.reduce((s, q) => [s[0] + q[0] / r.length, s[1] + q[1] / r.length] as V2, [0, 0] as V2), lawn = L(rgb(70, 78, 46));
  r.forEach((q, i) => { const n = r[(i + 1) % r.length]; k.tri('conc', [m[0], top(...m) + 0.6, m[1]], [q[0], top(...q) + 0.2, q[1]], [n[0], top(...n) + 0.2, n[1]], lawn), k.tri('conc', [m[0], top(...m) + 0.6, m[1]], [n[0], top(...n) + 0.2, n[1]], [q[0], top(...q) + 0.2, q[1]], lawn); });
  k.detail(() => {
    const R = rng(8), h = (x: number, z: number, t: number) => top(x, z) + 0.2 + 0.4 * (1 - t);
    for (let i = 0; i < 46; i++) { const q = r[i % r.length], t = 0.35 + R() * 0.55, x = mix(m[0], q[0], t), z = mix(m[1], q[1], t); k.shrub(x, h(x, z, t) - 0.1, z, 0.35 + R() * 0.5, 300 + i); }
    for (const [a, t] of [[2, 0.3], [9, 0.35], [15, 0.4]]) { const q = r[a], x = mix(m[0], q[0], t), z = mix(m[1], q[1], t); k.box('metal', x, h(x, z, t) - 0.3, z, 1, 0.9, 0.7, 0.6, L(rgb(140, 142, 140))), k.box('glass', x, h(x, z, t) + 0.6, z, 0.9, 0.12, 0.6, 0.6, { col: rgb(60, 72, 76), aux: [0.02, 0.02, 0] }); }
  });
  // outside: benches and planters along the lane, bollards at the avenue
  const E = k.faces(r).find((f) => near(f, [-966.1, 677.9]))!, S = k.faces(r).find((f) => near(f, [-978.5, 694.2]))!;
  bed(k, E, 0.4, E.len - 1.2, 1.2, 2.1, 0.5, 71, { l: STONE, m: 'stone', r: 0.46 }), bed(k, S, 0.6, S.len - 0.6, 1.2, 2.1, 0.5, 73, { l: STONE, m: 'stone', r: 0.46 }), tree(k, ...E.xz(2, 1.65), 5.2, 12, 0.4), tree(k, ...S.xz(3.4, 1.65), 5, 13, 0.4);
  for (const u of [0.5, 2, 3.5, 5]) { const f = k.faces(r).find((q) => near(q, [-964.4, 683.9]))!; bollard(k, ...f.xz(u, 3.4)); }
  void OAK;
}
