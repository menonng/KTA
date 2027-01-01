// What the banks, ironworks and shops of 영등포 have standing in them and hung on their walls: a banking hall with its counters,
// cash machines and people, workshops with lathes, press brakes, racks and steel, and the small gear of old street walls.
import { ball, disc, guest, I, room, type Room } from '../../indoors';
import { Face, rgb, rng, shade, type Kit, type Look, type Mat, type RGB, type V2, type V3 } from '../../kit';
import type { NameId } from '../../letters';
import { fitOut, type Trade } from '../../trades';

const L = (col: RGB, x = 0, y = 0, z = 0): Look => ({ col, aux: [x, y, z] });
export const RUST = rgb(98, 66, 50), IRON = rgb(86, 88, 92), ZINC = rgb(158, 163, 164), BLACK = rgb(30, 31, 34), BRIGHT = rgb(186, 190, 192);
const WOOD = rgb(176, 138, 96), HAIR: RGB[] = [rgb(24, 21, 20), rgb(44, 33, 28), rgb(120, 116, 112)], COAT: RGB[] = [rgb(38, 42, 52), rgb(120, 104, 88), rgb(54, 72, 110), rgb(150, 144, 136)];

/** A room with the wall at its u1 end as well, which `room` turns away from who looks in. */
export function chamber(k: Kit, f: Face, u0: number, u1: number, y0: number, y1: number, d: number, deep: number, r: Room) {
  room(k, f, u0, u1, y0, y1, d, deep, r);
  const H = y1 - y0, cuts = [0, 1.1, 2.6, deep];
  for (let i = 0; i < 3; i++) { const a = cuts[i], b = cuts[i + 1], P = (v: number, y: number) => f.at(u1, y, d - v); k.quad('inn', P(b, y0), P(a, y0), P(a, y1), P(b, y1), I(shade(r.wall, 0.9), (a + b) / 2, 0, -(r.lit ?? 1)), [[2000 + b, 0], [2000 + a, 0], [2000 + a, H], [2000 + b, H]]); }
}
/** ../../trades.ts fitOut with the wall at each shop's u1 end, which its rooms leave open to who looks in. */
export function shops(k: Kit, f: Face, u0: number, u1: number, y0: number, y1: number, d: number, trades: readonly Trade[], seed: number, wall: RGB) {
  fitOut(k, f, u0, u1, y0, y1, d, trades, seed, wall);
  const n = Math.max(1, Math.round((u1 - u0) / 7)), s = (u1 - u0) / n, cuts = [0, 1.1, 2.6, 6.5], H = y1 - y0;
  for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { const u = u0 + (i + 1) * s - (i < n - 1 ? 0.06 : 0), a = cuts[j], b = cuts[j + 1], P = (v: number, y: number) => f.at(u, y, d - 0.06 - v); k.quad('inn', P(b, y0), P(a, y0), P(a, y1), P(b, y1), I(shade(wall, 0.9), (a + b) / 2, 0, -1), [[2000 + b, 0], [2000 + a, 0], [2000 + a, H], [2000 + b, H]]); }
}
/** A round bar between two points, closed at both ends. */
export function roll(k: Kit, m: Mat, a: V3, b: V3, r: number, l: Look, seg = 10, cap: Look = l) {
  const un = (v: V3): V3 => { const q = Math.hypot(...v) || 1; return [v[0] / q, v[1] / q, v[2] / q]; }, x = (p: V3, q: V3): V3 => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
  const d = un([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), s = un(x(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), t = x(s, d);
  const N = (i: number): V3 => { const c = Math.cos((i / seg) * 6.2832), e = Math.sin((i / seg) * 6.2832); return [s[0] * c + t[0] * e, s[1] * c + t[1] * e, s[2] * c + t[2] * e]; }, P = (p: V3, n: V3): V3 => [p[0] + n[0] * r, p[1] + n[1] * r, p[2] + n[2] * r];
  for (let i = 0; i < seg; i++) {
    const n = N(i), o = N(i + 1);
    k.tri(m, P(a, o), P(a, n), P(b, n), l, undefined, [o, n, n]), k.tri(m, P(a, o), P(b, n), P(b, o), l, undefined, [o, n, o]);
    k.tri(m, b, P(b, o), P(b, n), cap), k.tri(m, a, P(a, n), P(a, o), cap);
  }
}
/** Things in a room behind `f`, its floor at y0, its glass at d: boxes by how far along, up and in they stand; people. */
export function inside(k: Kit, f: Face, y0: number, d: number, seed: number, lit = 1) {
  const R = rng(seed), at = (u: number, h: number, v: number): V3 => f.at(u, y0 + h, d - v), l = (c: RGB, v: number, g = 0) => I(c, v, g, lit);
  return {
    R, at, l,
    box: (a: number, b: number, h0: number, h1: number, v0: number, v1: number, c: RGB, g = 0) => f.box('inn', a, b, y0 + h0, y0 + h1, d - v1, d - v0, l(c, v0, g)),
    /** turn 0 faces the street, 3.14 away from it. */
    who: (u: number, v: number, sits = false, turn = 0, seat = 0.44) => { const p = at(u, sits ? seat : 0, v); guest(k, p[0], p[1], p[2], Math.atan2(f.n[0], f.n[1]) + turn, sits, COAT[Math.floor(R() * 4)], HAIR[Math.floor(R() * 3)], v); },
    bar: (a: V3, b: V3, w: number, c: RGB, g = 0) => k.bar('inn', at(...a), at(...b), w, w, l(c, a[2], g)),
    rod: (a: V3, b: V3, r: number, c: RGB, seg = 8, g = 0) => roll(k, 'inn', at(...a), at(...b), r, l(c, a[2], g), seg),
    dial: (u: number, h: number, v: number, r: number, c: RGB, g = 0, t = 0.02) => f.plate('inn', Array.from({ length: 10 }, (_, i) => [u + Math.cos(i * 0.6283) * r, y0 + h + Math.sin(i * 0.6283) * r] as V2), d - v, d - v + t, l(c, v, g), l(shade(c, 0.6), v), 'inn'),
  };
}

export interface Bank {
  deep: number;
  /** The bank's colour, its name over the counter, how wide the room of cash machines is and on which side. */
  col: RGB;
  name?: string;
  atm: number;
  right?: boolean;
  seed: number;
  posters?: [string, string];
}
/** A banking hall: cash machines in a glazed room at one end, a counter of desks with their clerks, seats, a ticket stand. */
export function bankHall(k: Kit, f: Face, u0: number, u1: number, y0: number, y1: number, d: number, o: Bank) {
  const H = y1 - y0, D = o.deep, { R, at, l, box, who, bar } = inside(k, f, y0, d, o.seed), pale = rgb(206, 206, 202), desk = rgb(196, 192, 182);
  chamber(k, f, u0, u1, y0, y1, d, D, { floor: rgb(172, 170, 164), wall: rgb(212, 210, 202), ceil: rgb(226, 226, 222), lamps: 'grid' });
  const a0 = o.right ? u1 - o.atm : u0, a1 = o.right ? u1 : u0 + o.atm, h0 = o.right ? u0 : a1, h1 = o.right ? a0 : u1, part = o.right ? a0 : a1;
  k.detail(() => {
    // ---- the cash machines: a pale wall with the bank's colour over it, each between two frosted screens
    const wv = 2.3, n = Math.max(1, Math.floor((o.atm - 0.3) / 0.92)), w = (o.atm - 0.3) / n;
    box(a0, a1, 0, H, wv, wv + 0.12, rgb(222, 222, 218)), box(a0, a1, 2.06, 2.5, wv - 0.16, wv, o.col, 0.45), box(a0, a1, 2.02, 2.06, wv - 0.18, wv, rgb(240, 240, 236), 1.2);
    for (let i = 0; i < n; i++) {
      const u = a0 + 0.15 + (i + 0.5) * w;
      box(u - 0.34, u + 0.34, 0, 0.84, wv - 0.34, wv, rgb(188, 192, 196)), box(u - 0.34, u + 0.34, 0.84, 0.9, wv - 0.5, wv, rgb(64, 68, 74)), box(u - 0.34, u + 0.34, 0.9, 1.72, wv - 0.16, wv, rgb(204, 207, 210));
      box(u - 0.24, u + 0.1, 1.02, 1.34, wv - 0.175, wv - 0.16, rgb(70, 130, 180), 1.1), box(u - 0.2, u + 0.06, 1.22, 1.29, wv - 0.182, wv - 0.175, rgb(226, 232, 236), 1.1);
      box(u + 0.16, u + 0.3, 1.2, 1.24, wv - 0.18, wv - 0.16, BLACK), box(u + 0.16, u + 0.3, 1.26, 1.275, wv - 0.18, wv - 0.16, rgb(120, 200, 140), 1.6), box(u + 0.16, u + 0.3, 1.02, 1.12, wv - 0.18, wv - 0.16, BLACK);
      for (let p = 0; p < 9; p++) box(u - 0.06 + (p % 3) * 0.045, u - 0.025 + (p % 3) * 0.045, 0.9, 0.912, wv - 0.44 + Math.floor(p / 3) * 0.05, wv - 0.41 + Math.floor(p / 3) * 0.05, BRIGHT);
      box(u - 0.34, u + 0.34, 1.72, 1.98, wv - 0.12, wv, shade(o.col, 1.1), 0.5), box(u - w / 2 - 0.015, u - w / 2 + 0.015, 0.5, 1.9, wv - 0.75, wv, rgb(176, 192, 196), 0.1);
      if (i !== 1 && R() < 0.6) who(u, wv - 1, false, 3.14);
    }
    // the glazed partition, its door, a bin for slips
    box(part - 0.04, part + 0.04, 2.3, H, 0.1, 6, pale);
    for (const v of [0.1, 1.1, 2.2, 3.4]) box(part - 0.03, part + 0.03, 0, 2.3, v, v + 0.06, IRON);
    k.quad('pane', at(part, 0, 0.1), at(part, 0, 3.4), at(part, 2.3, 3.4), at(part, 2.3, 0.1), { col: [1, 1, 1], aux: [0.08, 0.5, 0] });
    box(part - 0.02, part + 0.02, 0, H, wv + 0.1, D, rgb(200, 198, 190)), box(a0 + 0.1, a0 + 0.36, 0, 0.7, 1.2, 1.5, IRON);
    // ---- the counter: low desks with a screen between every two, a clerk behind, the number called over each
    const cv = D - 2.5, m = Math.max(2, Math.round((h1 - h0 - 0.6) / 1.75)), c = (h1 - h0 - 0.6) / m;
    box(h0 + 0.3, h1 - 0.3, 0, 0.72, cv, cv + 0.1, WOOD), box(h0 + 0.3, h1 - 0.3, 0.72, 0.77, cv - 0.25, cv + 0.75, desk), box(h0 + 0.3, h1 - 0.3, 0.08, 0.13, cv - 0.01, cv, o.col, 0.35);
    for (let i = 0; i <= m; i++) { const u = h0 + 0.3 + i * c; box(u - 0.02, u + 0.02, 0, 1.45, cv - 0.25, cv + 0.75, rgb(190, 200, 202), 0.08); }
    for (let i = 0; i < m; i++) {
      const u = h0 + 0.3 + (i + 0.5) * c;
      box(u + 0.1, u + 0.6, 0.9, 1.22, cv + 0.5, cv + 0.53, BLACK), box(u + 0.32, u + 0.38, 0.77, 0.9, cv + 0.48, cv + 0.56, BLACK), box(u - 0.55, u - 0.2, 0.77, 0.86, cv + 0.3, cv + 0.6, rgb(206, 206, 200));
      box(u - 0.1, u + 0.06, 0.77, 0.82, cv, cv + 0.2, rgb(60, 62, 66)), box(u - 0.6, u - 0.5, 0.77, 1.0, cv - 0.15, cv - 0.1, rgb(232, 228, 214), 0.2);
      // a board on two wires with the number called
      box(u - 0.3, u + 0.3, 2.0, 2.24, cv + 0.1, cv + 0.16, BLACK), box(u - 0.2, u + 0.06, 2.06, 2.18, cv + 0.094, cv + 0.1, rgb(226, 112, 62), 1.8), box(u + 0.12, u + 0.22, 2.06, 2.18, cv + 0.094, cv + 0.1, rgb(220, 224, 226), 0.9);
      for (const s of [-0.25, 0.25]) bar([u + s, 2.24, cv + 0.13], [u + s, H, cv + 0.13], 0.012, IRON);
      if (R() < 0.85) who(u - 0.05, cv + 1.15, true, 0, 0.46), box(u - 0.27, u + 0.17, 0.4, 0.46, cv + 0.95, cv + 1.4, BLACK), box(u - 0.27, u + 0.17, 0.46, 1.02, cv + 1.4, cv + 1.44, BLACK);
      // the customer's chair, somebody in some of them
      box(u - 0.25, u + 0.25, 0.4, 0.46, cv - 0.95, cv - 0.5, shade(o.col, 0.8)), box(u - 0.25, u + 0.25, 0.5, 0.86, cv - 1, cv - 0.95, shade(o.col, 0.8));
      for (const s of [-0.2, 0.2]) box(u + s - 0.015, u + s + 0.015, 0, 0.4, cv - 0.75, cv - 0.7, IRON);
      if (R() < 0.45) who(u, cv - 0.72, true, 3.14);
    }
    // behind: cupboards, the name in the bank's colour
    box(h0 + 0.1, h1 - 0.1, 0, 1.3, D - 0.45, D - 0.02, rgb(214, 208, 196)), box(h0 + 0.1, h1 - 0.1, 2.25, Math.min(2.8, H - 0.1), D - 0.12, D - 0.02, o.col, 0.35);
    for (let u = h0 + 0.9; u < h1 - 0.2; u += 0.8) box(u - 0.006, u + 0.006, 0.05, 1.28, D - 0.46, D - 0.45, shade(WOOD, 0.6));
    if (o.name) f.letters(o.name as NameId, (h0 + h1) / 2, y0 + 2.36, 0.3, { col: rgb(236, 236, 232), d: d - D + 0.13, t: 0.02, day: 0.7, night: D - 0.2, m: 'inn', ms: 'inn' });
    // seats in rows of four facing the counter, a few people waiting
    for (let u = h0 + 1.9; u + 2.3 < h1 - 0.4; u += 3.1) {
      box(u, u + 2.24, 0.3, 0.34, 2.05, 2.12, IRON);
      for (let i = 0; i < 4; i++) { const q = u + 0.28 + i * 0.56; box(q - 0.25, q + 0.25, 0.4, 0.46, 1.85, 2.3, rgb(66, 82, 104)), box(q - 0.25, q + 0.25, 0.48, 0.88, 1.8, 1.85, rgb(66, 82, 104)); if (R() < 0.36) who(q, 2.05, true, 3.14); }
      for (const q of [u + 0.3, u + 1.9]) box(q, q + 0.05, 0, 0.4, 1.9, 2.25, BRIGHT);
    }
    // the ticket stand by the door, a writing desk with forms, a stand of leaflets, a screen on the wall
    { const u = h0 + 0.85; box(u - 0.2, u + 0.2, 0, 1.15, 1.6, 1.9, rgb(218, 220, 220)), box(u - 0.15, u + 0.15, 0.95, 1.12, 1.57, 1.6, rgb(90, 150, 190), 1), who(u + 0.1, 1.05, false, 2.8); }
    { const u = h1 - 1.1; box(u - 0.6, u + 0.6, 1.02, 1.06, 1.2, 1.7, desk), box(u - 0.04, u + 0.04, 0, 1.02, 1.42, 1.48, IRON); for (let i = 0; i < 5; i++) box(u - 0.5 + i * 0.22, u - 0.34 + i * 0.22, 1.06, 1.1 + R() * 0.03, 1.5, 1.66, [pale, rgb(206, 196, 150), rgb(170, 196, 206)][i % 3]); }
    { const u = h1 - 0.4; for (let j = 0; j < 4; j++) for (let i = 0; i < 2; i++) box(u - 0.3 + i * 0.24, u - 0.1 + i * 0.24, 0.5 + j * 0.3, 0.74 + j * 0.3, 2.9, 2.93, [o.col, rgb(196, 120, 84), rgb(112, 150, 112), rgb(206, 188, 120)][(i + j) % 4], 0.15); box(u - 0.33, u + 0.2, 0, 1.75, 2.93, 2.97, rgb(160, 160, 158)); }
    if (o.posters) o.posters.forEach((id, i) => { const u = i ? part + (o.right ? -0.95 : 0.3) : (h0 + h1) / 2; if (i) f.pic(id, u, u + 0.6, y0 + 1, y0 + 1.85, d - 2.35, 0.5, 2.2); else box(u - 0.72, u + 0.72, 1.4, 2.2, D - 0.16, D - 0.12, BLACK), f.pic(id, u - 0.68, u + 0.68, y0 + 1.44, y0 + 2.16, d - D + 0.17, 1, 4); });
    // a plant in a tub at each end of the counter
    for (const u of [h0 + 0.5, h1 - 0.45]) { const p = at(u, 0, cv - 0.8); k.tube('inn', p[0], p[2], 0.17, y0, y0 + 0.38, l(rgb(196, 192, 184), 3), 10); for (let i = 0; i < 9; i++) { const a = i * 2.4; bar([u, 0.35, cv - 0.8], [u + Math.cos(a) * 0.3, 0.85 + (i % 4) * 0.2, cv - 0.8 + Math.sin(a) * 0.3], 0.07, rgb(66, 96, 58)); } }
  });
}

/** Two leaves of a glass door: rails, long pulls, a closer, the mat before it. */
export function doors(f: Face, u0: number, u1: number, y0: number, y1: number, d: number, l: Look = L(BRIGHT)) {
  const m = (u0 + u1) / 2;
  f.k.detail(() => {
    for (const [a, b] of [[u0, m - 0.01], [m + 0.01, u1]]) {
      f.box('metal', a + 0.02, b - 0.02, y0, y0 + 0.12, d, d + 0.05, l), f.box('metal', a + 0.02, b - 0.02, y1 - 0.09, y1, d, d + 0.05, l), f.box('metal', a + 0.02, a + 0.06, y0, y1, d, d + 0.05, l), f.box('metal', b - 0.06, b - 0.02, y0, y1, d, d + 0.05, l);
      const h = a === u0 ? m - 0.16 : m + 0.12;
      f.box('metal', h, h + 0.035, y0 + 0.75, y0 + 1.45, d + 0.1, d + 0.135, L(BRIGHT)); for (const y of [0.8, 1.36]) f.box('metal', h, h + 0.035, y0 + y, y0 + y + 0.035, d, d + 0.1, L(BRIGHT));
      f.rect('face', a + 0.14, b - 0.14, y0 + 1.55, y0 + 1.63, d + 0.012, { col: rgb(196, 200, 200), aux: [0.05, 0.1, 0] });
    }
    f.box('conc', u0, u1, y0 - 0.06, y0 + 0.012, d + 0.12, d + 1, L(rgb(58, 60, 60)));
  });
}

export type Work = 'lathe' | 'press' | 'stock' | 'weld' | 'parts';
/** A workshop open to the street: oily floor, stained walls, its machines and who works them, steel in racks, tubes of light on chains. */
export function workshop(k: Kit, f: Face, u0: number, u1: number, y0: number, y1: number, d: number, deep: number, kind: Work, seed: number) {
  const w = u1 - u0, H = y1 - y0, { R, at, l, box, who, bar, rod, dial } = inside(k, f, y0, d, seed, 0.8), flip = R() < 0.5;
  /** (the plan of half the rooms is the other way round) */
  const U = (q: number) => (flip ? u1 - q : u0 + q), B = (a: number, b: number, ...r: [number, number, number, number, RGB, number?]) => box(Math.min(U(a), U(b)), Math.max(U(a), U(b)), ...r);
  chamber(k, f, u0, u1, y0, y1, d, deep, { floor: rgb(84, 80, 76), wall: rgb(128, 124, 114), ceil: rgb(86, 84, 80), lamps: 'none', lit: 0.62 });
  k.detail(() => {
    // dark oil on the floor, a dado painted green long ago, pipes and a hoist's beam under the ceiling
    for (let i = 0; i < 7; i++) { const a = 0.4 + R() * (w - 1.4), v = 0.3 + R() * (deep - 1.5); k.cap('inn', Array.from({ length: 8 }, (_, j) => { const p = at(U(a + 0.4 + Math.cos(j * 0.785) * (0.25 + R() * 0.3)), 0, v + 0.4 + Math.sin(j * 0.785) * (0.2 + R() * 0.3)); return [p[0], p[2]] as V2; }), y0 + 0.004 + i * 0.001, l(rgb(50, 47, 45), v)); }
    box(u0 + 0.01, u1 - 0.01, 0, 1.15, deep - 0.03, deep - 0.01, rgb(92, 106, 96));
    for (let v = 1.1; v < deep; v += 2) { box(u0 + 0.5, u1 - 0.5, H - 0.42, H - 0.36, v, v + 0.16, rgb(190, 192, 190)), box(u0 + 0.55, u1 - 0.55, H - 0.45, H - 0.42, v + 0.04, v + 0.12, rgb(236, 244, 240), 2.6); for (const u of [u0 + 0.9, u1 - 0.9]) bar([u, H - 0.36, v + 0.08], [u, H, v + 0.08], 0.014, BLACK); }
    box(u0, u1, H - 0.24, H - 0.22, 2.3, 2.46, rgb(150, 116, 50)), box(u0, u1, H - 0.1, H - 0.08, 2.3, 2.46, rgb(150, 116, 50)), box(u0, u1, H - 0.22, H - 0.1, 2.37, 2.39, rgb(150, 116, 50));
    { const u = U(w * 0.62); box(u - 0.16, u + 0.16, H - 0.56, H - 0.26, 2.22, 2.54, rgb(176, 138, 56)), bar([u, H - 0.56, 2.38], [u, 1.75, 2.38], 0.03, IRON), box(u - 0.05, u + 0.05, 1.6, 1.75, 2.34, 2.42, rgb(150, 60, 44)); }
    for (const q of [0.5, 0.62]) rod([u0 + 0.06, H - q, 0.3], [u0 + 0.06, H - q, deep - 0.1], 0.03, q > 0.55 ? RUST : rgb(150, 152, 146), 6);

    // ---- a rack of long stock along one side, ends to the street
    const rack = (a: number, n: number, top: number) => {
      for (const v of [0.45, 2.2, 3.95]) if (v < deep - 0.2) { B(a, a + 0.07, 0, top, v, v + 0.07, rgb(70, 92, 106)); for (let j = 0; j < n; j++) B(a, a + 0.85, 0.3 + j * 0.46, 0.35 + j * 0.46, v, v + 0.06, rgb(70, 92, 106)), B(a + 0.8, a + 0.85, 0.35 + j * 0.46, 0.45 + j * 0.46, v, v + 0.06, rgb(70, 92, 106)); }
      for (let j = 0; j < n; j++) for (let i = 0, q = a + 0.12; q < a + 0.76; i++) {
        const r = 0.022 + R() * 0.034, c = shade([RUST, ZINC, IRON, BRIGHT][Math.floor(R() * 4)], 0.7 + R() * 0.5), h = 0.35 + j * 0.46, v0 = 0.1 + R() * 0.5, v1 = Math.min(4.2, deep - 0.4) + R() * 0.3;
        if (j % 2) rod([U(q + r), h + r, v0], [U(q + r), h + r, v1], r, c, 6); else B(q, q + r * 1.8, h, h + r * 1.8, v0, v1, c);
        if (i % 2) B(q, q + r * 1.6, h + r * 2, h + r * 3.6, v0 + 0.3, v1, shade(c, 0.9));
        q += r * 2 + 0.006;
      }
    };
    const lathe = (a: number, v: number, c: RGB) => {
      const x = (q: number) => a + q;
      B(x(0), x(0.75), 0, 0.7, v, v + 0.72, shade(c, 0.75)), B(x(0), x(0.7), 0.7, 1.34, v + 0.04, v + 0.68, c), B(x(0.02), x(0.68), 1.34, 1.38, v + 0.06, v + 0.66, shade(c, 0.6));
      for (const [q, h, r] of [[0.16, 1.16, 0.06], [0.34, 1.2, 0.045], [0.16, 0.96, 0.045], [0.34, 0.97, 0.06], [0.54, 1.08, 0.07]]) dial(U(x(q)), h, v + 0.04, r, rgb(60, 62, 66)), dial(U(x(q)), h, v + 0.015, r * 0.45, BRIGHT, 0, 0.03);
      rod([U(x(0.7)), 1.1, v + 0.36], [U(x(0.88)), 1.1, v + 0.36], 0.25, rgb(112, 116, 118), 16), rod([U(x(0.88)), 1.1, v + 0.36], [U(x(0.95)), 1.1, v + 0.36], 0.12, rgb(70, 72, 76), 10), rod([U(x(0.95)), 1.1, v + 0.36], [U(x(1.9)), 1.1, v + 0.36], 0.05, BRIGHT, 10, 0.1);
      B(x(0.7), x(2.7), 0.46, 0.7, v + 0.14, v + 0.6, shade(c, 0.6)), B(x(2.3), x(2.66), 0, 0.46, v + 0.08, v + 0.66, shade(c, 0.7)), B(x(0.72), x(2.68), 0.7, 0.75, v + 0.16, v + 0.24, BRIGHT), B(x(0.72), x(2.68), 0.7, 0.75, v + 0.5, v + 0.58, BRIGHT);
      B(x(1.3), x(1.66), 0.75, 0.94, v + 0.02, v + 0.68, rgb(92, 96, 98)), B(x(1.4), x(1.56), 0.94, 1.14, v + 0.2, v + 0.4, rgb(64, 66, 70)), dial(U(x(1.36)), 0.82, v, 0.1, rgb(130, 134, 136)), B(x(1.3), x(1.66), 0.44, 0.75, v, v + 0.05, rgb(92, 96, 98));
      B(x(2.15), x(2.5), 0.75, 1.26, v + 0.14, v + 0.56, c), rod([U(x(1.92)), 1.1, v + 0.36], [U(x(2.2)), 1.1, v + 0.36], 0.045, BRIGHT, 8), rod([U(x(2.5)), 1.1, v + 0.36], [U(x(2.58)), 1.1, v + 0.36], 0.1, rgb(130, 134, 136), 10);
      B(x(0.72), x(2.3), 0.16, 0.2, v - 0.05, v + 0.7, shade(c, 0.5)); for (let i = 0; i < 26; i++) { const q = x(0.8 + R() * 1.4), e = v + R() * 0.6; B(q, q + 0.05, 0.2, 0.22 + R() * 0.05, e, e + 0.05, i % 3 ? BRIGHT : rgb(170, 130, 70)); }
      bar([U(x(1)), 1.34, v + 0.66], [U(x(1.25)), 1.8, v + 0.55], 0.022, BLACK), bar([U(x(1.25)), 1.8, v + 0.55], [U(x(1.45)), 1.62, v + 0.36], 0.022, BLACK), rod([U(x(1.42)), 1.66, v + 0.38], [U(x(1.47)), 1.56, v + 0.35], 0.06, rgb(255, 226, 170), 8, 2.6);
      who(U(x(1.45)), v - 0.38, false, 3.14);
    };
    const press = (a: number, v: number, l0: number) => { // a press brake, table and ram the width of a sheet
      const g = rgb(74, 102, 90), x = (q: number) => a + q * l0;
      for (const q of [0.02, 0.9]) B(x(q), x(q) + 0.12, 0, 2.15, v + 0.35, v + 1.15, g), B(x(q), x(q) + 0.12, 1.25, 2.15, v, v + 0.4, g), B(x(q), x(q) + 0.12, 0, 0.8, v, v + 0.4, g);
      B(x(0), x(0) + l0, 1.3, 2.05, v + 0.02, v + 0.16, shade(g, 1.15)), B(x(0.02), x(0.98), 1.02, 1.3, v + 0.06, v + 0.12, BRIGHT), B(x(0), x(0) + l0, 0.1, 0.8, v + 0.02, v + 0.16, shade(g, 1.1)), B(x(0.02), x(0.98), 0.8, 0.86, v + 0.04, v + 0.16, BRIGHT);
      for (let q = 0, i = 0; q < l0 - 0.1; q += 0.14, i++) B(a + q, a + q + 0.14, 0.68, 0.78, v, v + 0.02, i % 2 ? rgb(44, 42, 40) : rgb(190, 152, 62));
      B(x(0.1), x(0.66), 0.86, 0.875, v - 0.7, v + 0.1, ZINC), B(x(1) + 0.02, x(1) + 0.3, 1.0, 1.5, v + 0.1, v + 0.3, rgb(176, 178, 174)), dial(U(x(1) + 0.1), 1.38, v + 0.1, 0.03, rgb(150, 50, 40), 0.3), dial(U(x(1) + 0.2), 1.38, v + 0.1, 0.03, rgb(70, 140, 90), 0.5);
      rod([U(x(0.3)), 2.05, v + 0.3], [U(x(0.3)), 2.45, v + 0.3], 0.1, shade(g, 0.8), 10), rod([U(x(0.7)), 2.05, v + 0.3], [U(x(0.7)), 2.45, v + 0.3], 0.1, shade(g, 0.8), 10);
      who(U(x(0.4)), v - 0.55, false, 3.14);
    };
    const bench = (a: number, b: number, v: number) => {
      B(a, b, 0.82, 0.88, v, v + 0.65, rgb(110, 84, 62)), B(a + 0.05, b - 0.05, 0.2, 0.24, v + 0.05, v + 0.6, IRON); for (const q of [a + 0.04, b - 0.1]) for (const e of [v + 0.03, v + 0.55]) B(q, q + 0.06, 0, 0.82, e, e + 0.06, IRON);
      B(a + 0.2, a + 0.38, 0.88, 1.06, v + 0.05, v + 0.3, rgb(64, 84, 110)), rod([U(a + 0.29), 1, v + 0.05], [U(a + 0.29), 1, v - 0.16], 0.014, BRIGHT, 6), rod([U(a + 0.2), 1, v - 0.15], [U(a + 0.38), 1, v - 0.15], 0.01, BRIGHT, 6);
      for (let i = 0; i < 9; i++) { const q = a + 0.5 + R() * Math.max(0.1, b - a - 0.9), e = v + 0.08 + R() * 0.4, h = 0.05 + R() * 0.16; B(q, q + 0.06 + R() * 0.2, 0.88, 0.88 + h, e, e + 0.1, [RUST, IRON, rgb(150, 62, 46), rgb(70, 92, 124), BRIGHT, rgb(180, 148, 70)][Math.floor(R() * 6)]); }
      for (let i = 0; i < 5; i++) { const q = a + 0.15 + i * 0.3; if (q < b - 0.3) B(q, q + 0.26, 0.24, 0.42 + R() * 0.1, v + 0.15, v + 0.5, [rgb(160, 120, 60), IRON, rgb(64, 90, 120)][i % 3]); }
    };
    const bottles = (a: number, v: number) => {
      [[rgb(66, 104, 84), 1.35], [rgb(150, 122, 58), 1.1], [rgb(128, 134, 138), 1.35]].forEach(([c, h], i) => { const u = U(a + i * 0.27), p = at(u, 0, v); k.tube('inn', p[0], p[2], 0.115, y0, y0 + (h as number), l(c as RGB, v), 12), ball(k, 'inn', at(u, h as number, v), 0.113, l(c as RGB, v), 10), rod([u, (h as number) + 0.08, v], [u, (h as number) + 0.24, v], 0.03, rgb(176, 148, 84), 6), dial(u + 0.06, (h as number) + 0.2, v - 0.05, 0.035, BRIGHT); });
      bar([U(a - 0.15), 0.9, v - 0.14], [U(a + 0.7), 0.9, v - 0.14], 0.02, IRON);
      for (let i = 0; i < 10; i++) { const q = i * 0.6; bar([U(a + 0.1 + Math.cos(q) * 0.16), 0.55 + Math.sin(q) * 0.16, v - 0.16], [U(a + 0.1 + Math.cos(q + 0.6) * 0.16), 0.55 + Math.sin(q + 0.6) * 0.16, v - 0.16], 0.02, i % 2 ? rgb(150, 52, 42) : rgb(58, 92, 74)); }
    };
    const plates = (a: number, v: number, n: number, l0 = 1.3) => { B(a, a + l0, 0, 0.1, v, v + 0.08, WOOD), B(a, a + l0, 0, 0.1, v + 0.8, v + 0.88, WOOD); for (let i = 0; i < n; i++) B(a + R() * 0.06, a + l0 - R() * 0.1, 0.1 + i * 0.03, 0.124 + i * 0.03, v + R() * 0.05, v + 0.9, shade(R() < 0.6 ? IRON : RUST, 0.7 + R() * 0.7)); };
    const shelf = (a: number, b: number, rows: number) => {
      const v = deep - 0.42; for (const q of [a, b - 0.05]) B(q, q + 0.05, 0, rows * 0.42 + 0.1, v, v + 0.36, rgb(88, 100, 110));
      for (let j = 0; j < rows; j++) { B(a, b, 0.14 + j * 0.42, 0.17 + j * 0.42, v, v + 0.36, rgb(88, 100, 110)); for (let q = a + 0.06; q < b - 0.22; ) { const s = 0.13 + R() * 0.16; B(q, q + s, 0.17 + j * 0.42, 0.26 + j * 0.42 + R() * 0.16, v + 0.02, v + 0.32, [rgb(150, 120, 84), rgb(60, 86, 120), IRON, rgb(150, 64, 46), rgb(176, 148, 74), rgb(190, 188, 180)][Math.floor(R() * 6)]); q += s + 0.02; } }
    };
    // by what it does, filled from one side to the other
    if (kind === 'stock') { rack(0.12, 5, 2.5); if (w > 3.4) rack(w - 1.05, 5, 2.5); plates(w * 0.5 - 0.65, 2.9, 16); if (w > 2.6) bench(w * 0.5 - 0.7, w * 0.5 + 0.7, deep - 0.75), who(U(w * 0.5), 1.5, false, flip ? 1.1 : -1.1); }
    else if (kind === 'lathe') { if (w > 4) rack(0.1, 4, 2.2), lathe(1.45, 1.5, rgb(176, 178, 168)); else lathe(Math.max(0.1, (w - 2.7) / 2), 1.5, rgb(128, 148, 138)); bench(0.4, Math.min(w - 0.4, 2.3), deep - 1.1); if (w > 3.4) shelf(w - 1.4, w - 0.1, 5); }
    else if (kind === 'press') { press(Math.max(0.2, w - Math.min(2.6, w - 0.6) - 0.5), Math.min(2, deep - 1.45), Math.min(2.6, w - 0.8)), plates(0.25, 0.6, 22, Math.min(1.5, w * 0.5)), bottles(0.3, deep - 0.5); if (w > 4 && deep > 4) shelf(1.4, w - 0.3, 4); }
    else if (kind === 'weld') {
      bottles(0.35, 0.75), bench(w * 0.4, w - 0.3, 3), plates(w * 0.45, 0.5, 9, Math.min(1.4, w * 0.4)), shelf(0.3, Math.min(w - 0.3, 2.2), 5);
      // somebody welding behind a screen of red strips; a little of its light
      const u = U(w * 0.68); who(u, 4.1, false, 0), ball(k, 'inn', at(u, 0.96, 3.55), 0.035, l(rgb(214, 236, 255), 3, 9), 8), disc(k, at(u, 0.885, 3.4), 0.22, l(rgb(150, 180, 214), 3, 0.5), 10);
      for (let i = 0; i < 16; i++) { const a = i * 2.4, s = 0.1 + R() * 0.3; bar([u + Math.cos(a) * s, 0.95 - R() * 0.1, 3.5 + Math.sin(a) * s * 0.5], [u + Math.cos(a) * (s + 0.06), 0.9 - R() * 0.15, 3.5 + Math.sin(a) * (s + 0.05) * 0.5], 0.008, rgb(255, 190, 90), 5); }
    } else { shelf(0.15, w - 0.15, 6), bench(0.2, Math.min(w - 0.9, 2.6), 1.5), who(U(0.9), 2.5, false, 0.2); for (let i = 0; i < 3; i++) { const c = [rgb(58, 86, 124), rgb(158, 62, 46), rgb(168, 148, 92)][i]; B(w - 0.75, w - 0.15, i * 0.34, 0.3 + i * 0.34, 0.5, 0.95, c), B(w - 0.77, w - 0.13, 0.28 + i * 0.34, 0.33 + i * 0.34, 0.48, 0.97, shade(c, 1.2)); } }
    // the back wall: fuse box, tools on a board, a calendar from the steel dealer, a clock
    { const v = deep - 0.05, p = (q: number) => U(q), a = Math.min(p(w * 0.36), p(w * 0.36 + 1.1)); if (kind !== 'parts') f.pic('ydp_tools', a, a + 1.1, y0 + 1.5, y0 + 2.2, d - v + 0.01, 0.12, deep); const c = Math.min(p(w * 0.78), p(w * 0.78 + 0.5)); f.pic('ydp_cal', c, c + 0.42, y0 + 1.45, y0 + 2.05, d - v + 0.012, 0.15, deep);
      B(0.15, 0.55, 1.4, 1.95, v - 0.14, v, rgb(168, 170, 164)), B(0.3, 0.34, 1.95, H, v - 0.06, v, rgb(150, 152, 148)), dial(p(w * 0.64), 2.25, v - 0.02, 0.15, rgb(226, 224, 214), 0.2), dial(p(w * 0.64), 2.25, v, 0.17, BLACK); }
    // at the mouth: an extinguisher, a broom, a drum of swarf
    { const a = at(U(w - 0.2), 0, 0.35); k.tube('inn', a[0], a[2], 0.075, y0, y0 + 0.5, l(rgb(160, 44, 36), 0.3), 10), rod([U(w - 0.2), 0.5, 0.35], [U(w - 0.2), 0.6, 0.35], 0.03, BLACK, 6); }
    if (w > 3) { const a = at(U(w - 0.55), 0, 0.5); k.tube('inn', a[0], a[2], 0.27, y0, y0 + 0.82, l(rgb(66, 84, 104), 0.4), 14), k.tube('inn', a[0], a[2], 0.28, y0 + 0.4, y0 + 0.43, l(rgb(54, 70, 88), 0.4), 14); for (let i = 0; i < 18; i++) { const q = i * 2.4, s = 0.2 * R(); bar([U(w - 0.55) + Math.cos(q) * s, 0.82, 0.5 + Math.sin(q) * s], [U(w - 0.55) + Math.cos(q + 1) * s * 1.2, 0.88 + R() * 0.12, 0.5 + Math.sin(q + 1) * s * 1.2], 0.018, i % 3 ? BRIGHT : rgb(170, 128, 72)); } }
  });
}

/** A rolled-down or half-raised shutter: slats bowed one by one, side rails, a case, a bottom bar with its lock and two pulls. */
export function shut(f: Face, u0: number, u1: number, y0: number, y1: number, d: number, col: RGB, seed: number, o: { pic?: string; full?: number } = {}) {
  const k = f.k, R = rng(seed), a = u0 + 0.08, b = u1 - 0.08, P = (u: number, y: number, e: number) => f.at(u, y, e), n = Math.max(1, Math.round((y1 - y0) / 0.1)), h = (y1 - y0) / n;
  for (const [p, q] of [[u0, a], [b, u1]]) f.box('metal', p, q, 0, y1, d, d + 0.12, L(shade(IRON, 1.1)));
  if (o.pic) {
    const s = k.page.at(o.pic), lo = o.full ?? y0, v = (y: number) => s.v0 + ((s.v1 - s.v0) * (y - lo)) / (y1 - lo);
    k.quad('sign', P(a, y0, d + 0.032), P(b, y0, d + 0.032), P(b, y1, d + 0.032), P(a, y1, d + 0.032), { col: [0.62, 0.62, 0.62], aux: [0, 0, 0] }, [[s.u0, v(y0)], [s.u1, v(y0)], [s.u1, v(y1)], [s.u0, v(y1)]]);
    k.detail(() => { for (let i = 1; i < n; i++) k.quad('metal', P(a, y0 + i * h - 0.006, d + 0.036), P(b, y0 + i * h - 0.006, d + 0.036), P(b, y0 + i * h + 0.006, d + 0.034), P(a, y0 + i * h + 0.006, d + 0.034), L(rgb(52, 54, 56))); });
  } else {
    f.rect('metal', a, b, y0, y1, d + 0.02, L(shade(col, 0.8), 0, h));
    // (each slat of two faces, so that the sun draws it)
    k.detail(() => { for (let i = 0; i < n; i++) { const y = y0 + i * h, c = L(shade(col, 0.92 + R() * 0.16)); k.quad('metal', P(a, y, d + 0.022), P(b, y, d + 0.022), P(b, y + h * 0.55, d + 0.05), P(a, y + h * 0.55, d + 0.05), c), k.quad('metal', P(a, y + h * 0.55, d + 0.05), P(b, y + h * 0.55, d + 0.05), P(b, y + h, d + 0.022), P(a, y + h, d + 0.022), c); } });
  }
  f.box('metal', a, b, y0 - 0.02, y0 + 0.07, d, d + 0.075, L(shade(col, 0.62)));
  k.detail(() => {
    for (const q of [0.3, 0.7]) f.box('metal', a + (b - a) * q - 0.07, a + (b - a) * q + 0.07, y0 + 0.08, y0 + 0.1, d + 0.07, d + 0.1, L(BRIGHT));
    f.box('metal', (a + b) / 2 - 0.04, (a + b) / 2 + 0.04, y0 + 0.12, y0 + 0.2, d + 0.05, d + 0.07, L(BRIGHT));
    // rust and grime at its foot
    for (let i = 0; i < 12; i++) { const u = a + R() * (b - a - 0.4), h = 0.04 + R() * 0.06, w = 0.06 + R() * 0.2, c = L(shade(R() < 0.5 ? rgb(92, 78, 66) : rgb(104, 82, 66), 0.85 + R() * 0.3)); f.plate('metal', [[u, y0 + 0.07], [u + w, y0 + 0.07], [u + w * 0.8, y0 + 0.07 + h * 0.6], [u + w * 0.35, y0 + 0.07 + h]], d + 0.05, d + 0.055, c); }
  });
}

/** A drain pipe down a wall: collars, a bend out at its foot. */
export function drain(f: Face, u: number, y0: number, y1: number, d: number, col: RGB, r = 0.05) {
  const p = f.xz(u, d + r + 0.02), l = L(col);
  f.k.detail(() => {
    f.k.tube('metal', p[0], p[1], r, y0 + 0.12, y1, l, 10);
    for (let y = y0 + 1; y < y1; y += 2.2) f.box('metal', u - r - 0.02, u + r + 0.02, y, y + 0.05, d, d + r * 2 + 0.03, L(shade(col, 0.7)));
    f.wire('metal', [[u, y0 + 0.16, d + r + 0.02], [u, y0 + 0.06, d + r + 0.14]], r * 1.8, l);
  });
}
/** Electric meters in their grey cases, a fuse box, the conduits that feed them. */
export function meters(f: Face, u: number, y: number, n: number, d = 0) {
  const c = L(rgb(178, 180, 174)), g = L(rgb(112, 118, 120));
  f.k.detail(() => {
    for (let i = 0; i < n; i++) { const q = u + i * 0.34; f.box('metal', q, q + 0.27, y, y + 0.4, d, d + 0.16, c, true), f.box('metal', q + 0.05, q + 0.22, y + 0.17, y + 0.34, d + 0.16, d + 0.165, L(rgb(60, 66, 70))), f.box('metal', q + 0.12, q + 0.15, y - 0.5, y, d, d + 0.04, g), f.box('metal', q + 0.12, q + 0.15, y + 0.4, y + 0.75, d, d + 0.04, g); }
    f.box('metal', u - 0.05, u + n * 0.34, y + 0.75, y + 0.8, d, d + 0.05, g);
  });
}
/** A gas meter on its yellow pipe. */
export function gas(f: Face, u: number, y: number, top: number, d = 0) {
  const l = L(rgb(178, 148, 62));
  f.k.detail(() => {
    f.wire('metal', [[u, 0.05, d + 0.07], [u, y, d + 0.07]], 0.035, l), f.wire('metal', [[u + 0.26, y, d + 0.07], [u + 0.26, top, d + 0.07], [u + 0.26, top, d - 0.05]], 0.035, l);
    f.box('metal', u - 0.05, u + 0.31, y, y + 0.3, d + 0.02, d + 0.2, L(rgb(186, 184, 174)), true), f.box('metal', u + 0.04, u + 0.22, y + 0.18, y + 0.25, d + 0.2, d + 0.205, L(BLACK));
  });
}
/** A camera in a small dome or a case on its arm. */
export function camera(f: Face, u: number, y: number, d = 0) {
  f.k.detail(() => { f.box('metal', u - 0.05, u + 0.05, y - 0.05, y + 0.05, d, d + 0.05, L(rgb(200, 202, 202))), f.wire('metal', [[u, y, d + 0.05], [u, y - 0.06, d + 0.2]], 0.03, L(rgb(200, 202, 202))), f.wire('metal', [[u - 0.05, y - 0.07, d + 0.16], [u + 0.05, y - 0.13, d + 0.42]], 0.085, L(rgb(206, 208, 208))), f.wire('metal', [[u + 0.05, y - 0.13, d + 0.42], [u + 0.053, y - 0.132, d + 0.43]], 0.06, L(BLACK)); });
}
/** A lamp on a bent arm over a board; its light on the wall. */
export function boardLamp(f: Face, u: number, y: number, d: number, out = 0.55) {
  f.k.detail(() => { f.wire('metal', [[u, y, d], [u, y + 0.16, d + out * 0.5], [u, y + 0.05, d + out]], 0.025, L(BLACK)), f.box('metal', u - 0.13, u + 0.13, y - 0.03, y + 0.07, d + out - 0.06, d + out + 0.08, L(BLACK), true), f.k.quad('lamp', f.at(u - 0.1, y - 0.035, d + out - 0.04), f.at(u + 0.1, y - 0.035, d + out - 0.04), f.at(u + 0.1, y - 0.035, d + out + 0.06), f.at(u - 0.1, y - 0.035, d + out + 0.06), L(rgb(255, 238, 206))); });
}
/** Black cables along a wall, sagging from hook to hook, a coil where somebody left the rest. */
export function cables(f: Face, u0: number, u1: number, y: number, d: number, n = 3, seed = 1) {
  const R = rng(seed);
  f.k.detail(() => {
    for (let i = 0; i < n; i++) { const m = Math.max(2, Math.round((u1 - u0) / 2.2)), p: V3[] = []; for (let j = 0; j <= m * 4; j++) { const t = j / 4, s = t % 1; p.push([u0 + ((u1 - u0) * t) / m, y + i * 0.05 - 4 * s * (1 - s) * (0.06 + 0.05 * ((i * 7 + Math.floor(t)) % 3)), d + 0.03 + i * 0.015]); } f.wire('metal', p, 0.018, L(rgb(28, 28, 30))); }
    const u = u0 + (u1 - u0) * (0.25 + R() * 0.5); f.wire('metal', Array.from({ length: 12 }, (_, i) => [u + Math.cos(i * 0.5236) * 0.17, y - 0.12 + Math.sin(i * 0.5236) * 0.17, d + 0.06] as V3), 0.03, L(rgb(28, 28, 30)), true);
  });
}
/** The same out on a roof, where nobody stands by it: a case, its grille, the ring of its fan. */
export function roofUnit(f: Face, u: number, y: number, d: number) {
  const c = L(rgb(156, 160, 158)), p = f.xz(u + 0.5, d + 0.42);
  f.box('metal', u, u + 1, y + 0.12, y + 1.6, d, d + 0.84, c, true), f.box('metal', u + 0.05, u + 0.95, y, y + 0.12, d + 0.1, d + 0.74, L(rgb(72, 76, 78)));
  f.rect('metal', u + 0.08, u + 0.92, y + 0.25, y + 1.3, d + 0.845, L(rgb(84, 90, 92), 0, 0.09)), f.k.tube('metal', p[0], p[1], 0.34, y + 1.6, y + 1.72, L(rgb(96, 102, 104)), 12);
}
/** An outdoor unit with its grille of rings, feet and pipes. */
export function condenser(f: Face, u: number, y: number, d = 0, big = false, feet = true) {
  const w = big ? 0.95 : 0.8, h = big ? 1.3 : 0.58, col = L(rgb(186, 186, 180)), g = L(rgb(40, 42, 44));
  f.k.detail(() => {
    f.box('metal', u - w / 2, u + w / 2, y, y + h, d + 0.06, d + 0.38, col, true);
    for (const c of big ? [0.34, 0.95] : [0.29]) {
      const r = big ? 0.28 : 0.24, O = (q: number, e: number) => Array.from({ length: 14 }, (_, i) => [u - 0.08 + Math.cos(i * 0.4488) * q, y + c + Math.sin(i * 0.4488) * q, d + e] as V3);
      f.plate('metal', O(r, 0).map((p) => [p[0], p[1]] as V2), d + 0.38, d + 0.384, g, g);
      for (const q of [0.34, 0.67, 1]) f.wire('metal', O(r * q, 0.4), 0.012, L(rgb(150, 152, 150)), true);
      for (let i = 0; i < 4; i++) f.wire('metal', [[u - 0.08 + Math.cos(i * 0.785) * r, y + c + Math.sin(i * 0.785) * r, d + 0.41], [u - 0.08 - Math.cos(i * 0.785) * r, y + c - Math.sin(i * 0.785) * r, d + 0.41]], 0.01, L(rgb(150, 152, 150)));
    }
    if (feet) for (const s of [-1, 1]) f.box('metal', u + s * w * 0.36 - 0.03, u + s * w * 0.36 + 0.03, y - 0.06, y, d + 0.02, d + 0.42, L(IRON));
    f.wire('metal', [[u + w / 2, y + 0.2, d + 0.2], [u + w / 2 + 0.1, y + 0.12, d + 0.12], [u + w / 2 + 0.1, y - 0.6, d + 0.05]], 0.05, L(rgb(196, 192, 180)));
  });
}
/** A bicycle standing at x, z, its front wheel towards yaw, leaning a little. */
export function bicycle(k: Kit, x: number, z: number, yaw: number, col: RGB, lean = 0.12) {
  const C = Math.cos(yaw), S = Math.sin(yaw), at = (a: number, h: number, s = 0): V3 => { const q = s + h * lean; return [x + a * C - q * S, h, z + a * S + q * C]; }, b = (p: V3, q: V3, w: number, c: RGB) => k.bar('metal', p, q, w, w, L(c)), T = rgb(26, 27, 29);
  k.detail(() => {
    for (const a of [-0.52, 0.52]) {
      for (let i = 0; i < 18; i++) { const p = i * 0.349, q = p + 0.349; b(at(a + Math.cos(p) * 0.32, 0.34 + Math.sin(p) * 0.32), at(a + Math.cos(q) * 0.32, 0.34 + Math.sin(q) * 0.32), 0.042, T); if (i % 2) b(at(a, 0.34), at(a + Math.cos(p) * 0.3, 0.34 + Math.sin(p) * 0.3), 0.005, BRIGHT); }
      b(at(a, 0.34, -0.05), at(a, 0.34, 0.05), 0.05, IRON);
    }
    const P = at(-0.05, 0.32), St = at(-0.2, 0.84), H = at(0.36, 0.86), F = at(0.52, 0.34), R0 = at(-0.52, 0.34);
    b(P, at(-0.17, 0.74), 0.035, col), b(P, at(0.39, 0.72), 0.042, col), b(at(-0.15, 0.7), at(0.37, 0.8), 0.036, col), b(R0, P, 0.022, col), b(R0, at(-0.16, 0.7), 0.02, col), b(H, F, 0.034, col), b(at(-0.17, 0.72), St, 0.026, BRIGHT), b(at(-0.34, 0.86), at(-0.1, 0.86), 0.09, T), b(H, at(0.34, 0.98), 0.03, T), b(at(0.36, 0.98, -0.28), at(0.36, 0.98, 0.28), 0.026, T), b(at(-0.05, 0.32, 0.03), at(0.03, 0.18, 0.06), 0.02, IRON), b(at(0.0, 0.18, 0.05), at(0.06, 0.18, 0.15), 0.03, T), b(at(-0.05, 0.32, -0.05), at(-0.05, 0.32, 0.06), 0.13, IRON);
  });
}
/** A plastic chair with arms, as before every corner shop. */
export function chair(k: Kit, x: number, z: number, yaw: number, col: RGB) {
  const C = Math.cos(yaw), S = Math.sin(yaw), at = (a: number, h: number, b: number): V3 => [x + a * C - b * S, h, z + a * S + b * C], l = L(col), q = (a: V3, b: V3, w: number, t: number) => k.bar('metal', a, b, w, t, l);
  k.detail(() => {
    for (const s of [-1, 1]) q(at(s * 0.25, 0, 0.22), at(s * 0.21, 0.42, 0.18), 0.05, 0.035), q(at(s * 0.25, 0, -0.27), at(s * 0.21, 0.42, -0.2), 0.05, 0.035), q(at(s * 0.24, 0.42, 0.18), at(s * 0.26, 0.64, 0.15), 0.045, 0.03), q(at(s * 0.26, 0.64, 0.17), at(s * 0.23, 0.66, -0.25), 0.055, 0.03), q(at(s * 0.21, 0.42, -0.2), at(s * 0.2, 0.84, -0.3), 0.05, 0.03);
    q(at(0, 0.42, 0.22), at(0, 0.41, -0.22), 0.44, 0.03); for (let i = -2; i <= 2; i++) q(at(i * 0.08, 0.42, -0.21), at(i * 0.08, 0.84, -0.31), 0.045, 0.018);
    q(at(-0.22, 0.84, -0.31), at(0.22, 0.84, -0.31), 0.08, 0.03);
  });
}
/** A traffic cone. */
export function cone(k: Kit, x: number, z: number) {
  k.detail(() => { k.box('metal', x, 0, z, 0.19, 0.03, 0.19, 0.4, L(rgb(40, 40, 42))); const c = rgb(140, 72, 50), w = rgb(180, 182, 178); [[0.03, 0.22, 0.14, 0.115, c], [0.22, 0.32, 0.115, 0.095, w], [0.32, 0.46, 0.095, 0.065, c], [0.46, 0.54, 0.065, 0.05, w], [0.54, 0.7, 0.05, 0.025, c]].forEach(([a, b, r, s, q]) => { const n = 12; for (let i = 0; i < n; i++) { const p = (i / n) * 6.2832, e = ((i + 1) / n) * 6.2832, P = (t: number, y: number, v: number): V3 => [x + Math.cos(t) * v, y, z + Math.sin(t) * v]; k.quad('metal', P(e, a as number, r as number), P(p, a as number, r as number), P(p, b as number, s as number), P(e, b as number, s as number), L(q as RGB)); } }); });
}
/** Steel out on the pavement against the wall: lengths leaning, a bundle on two trestles, a pallet of cut pieces. */
export function steel(f: Face, u0: number, u1: number, d: number, seed: number, o: { lean?: number; high?: number; bundle?: boolean; pallet?: number } = {}) {
  const k = f.k, R = rng(seed), m = o.high ?? 2.6, C = [RUST, ZINC, IRON, BRIGHT];
  k.detail(() => {
    for (let i = 0; i < (o.lean ?? 0); i++) { const u = u0 + 0.1 + R() * 0.9, h = m * (0.7 + 0.3 * R()), r = 0.016 + R() * 0.026, c = L(shade(C[Math.floor(R() * 4)], 0.75 + R() * 0.45)), a = f.at(u, 0.02, d + 0.42 + R() * 0.2), b = f.at(u + (R() - 0.5) * 0.5, h, d + 0.05 + r); if (i % 2) roll(k, 'metal', a, b, r, c, 7); else k.bar('metal', a, b, r * 2, r * 1.6, c); }
    if (o.bundle) {
      for (const u of [u0 + 0.5, u1 - 0.5]) { f.box('metal', u - 0.03, u + 0.03, 0.42, 0.48, d + 0.1, d + 0.85, L(rgb(70, 92, 106)), true); for (const e of [0.14, 0.78]) f.wire('metal', [[u - 0.16, 0, d + e], [u, 0.44, d + e], [u + 0.16, 0, d + e]], 0.04, L(rgb(70, 92, 106))); }
      for (let i = 0; i < 22; i++) { const r = 0.02 + R() * 0.02, e = d + 0.16 + (i % 11) * 0.058, y = 0.5 + Math.floor(i / 11) * 0.055 + r, c = L(shade(C[Math.floor(R() * 4)], 0.75 + R() * 0.45)), a = R() * 0.3, b = R() * 0.5; roll(k, 'metal', f.at(u0 + a, y, e), f.at(u1 - b, y, e), r, c, 6, L(shade(IRON, 0.4))); }
    }
    if (o.pallet !== undefined) {
      const u = o.pallet; for (let i = 0; i < 5; i++) f.box('conc', u, u + 1.05, 0.1, 0.125, d + 0.1 + i * 0.19, d + 0.22 + i * 0.19, L(rgb(140, 112, 80))); for (const q of [0, 0.48, 0.95]) f.box('conc', u + q, u + q + 0.1, 0, 0.1, d + 0.1, d + 0.98, L(rgb(122, 96, 68)));
      for (let i = 0; i < 9; i++) { const a = u + 0.06 + (i % 3) * 0.33, e = d + 0.14 + Math.floor(i / 3) * 0.28, h = 0.08 + R() * 0.3, c = L(shade([IRON, RUST, ZINC][Math.floor(R() * 3)], 0.8 + R() * 0.4)); if (i % 2) roll(k, 'metal', f.at(a + 0.13, 0.126, e + 0.12), f.at(a + 0.13, 0.126 + h, e + 0.12), 0.11, c, 12); else f.box('metal', a, a + 0.28, 0.126, 0.126 + h, e, e + 0.24, c); }
    }
  });
}
