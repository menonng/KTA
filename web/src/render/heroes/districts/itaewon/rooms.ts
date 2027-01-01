// 이태원·연남: rooms of its shops that the trades of ../../trades.ts do not have: a hair salon, a gallery, a ticket hall, a wine bar.
// Each is a real room behind clear glass: d is the depth of the glass, `deep` the room's.
import { ball, disc, guest, I, room, table } from '../../indoors';
import { rgb, rng, shade, type Face, type Kit, type RGB, type V3 } from '../../kit';

export const COAT: RGB[] = [rgb(38, 42, 52), rgb(120, 104, 88), rgb(70, 86, 74), rgb(168, 160, 148), rgb(96, 50, 50), rgb(54, 72, 104)];
const HAIR = rgb(28, 24, 23);
type R4 = [number, number, number, number];

/** What one puts things into a room with: boxes and people in metres along the wall, over the floor, in from the glass. */
export function inside(k: Kit, f: Face, y0: number, d: number) {
  const z = (v: number) => d - 0.06 - v;
  return {
    box: (u0: number, u1: number, h0: number, h1: number, v0: number, v1: number, c: RGB, glow = 0) => f.box('inn', u0, u1, y0 + h0, y0 + h1, z(v1), z(v0), I(c, v0, glow), true),
    who: (u: number, v: number, turn = 0, sits = false, seat = 0.44, coat = 0) => { const p = f.at(u, y0 + (sits ? seat : 0), z(v)); guest(k, p[0], p[1], p[2], Math.atan2(f.n[0], f.n[1]) + turn, sits, COAT[Math.abs(Math.round(coat + u * 3 + v)) % 6], HAIR, v); },
    at: (u: number, h: number, v: number): V3 => f.at(u, y0 + h, z(v)),
    /** Something flat on the wall at the back (v: how far in). */
    flat: (u0: number, u1: number, h0: number, h1: number, v: number, c: RGB, glow = 0) => f.rect('inn', u0, u1, y0 + h0, y0 + h1, z(v), I(c, v, glow)),
    table: (u: number, v: number, r: number, h: number, c: RGB) => { const p = f.xz(u, z(v)); table(k, p[0], y0, p[1], r, h, c, v); },
    /** A lamp on its wire. */
    drop: (u: number, h: number, v: number, top: number, r = 0.11, c: RGB = rgb(255, 224, 170), glow = 3) => { const p = f.at(u, y0 + h, z(v)); ball(k, 'inn', p, r, I(c, v, glow), 8); k.bar('inn', p, [p[0], y0 + top, p[2]], 0.012, 0.012, I(rgb(20, 20, 20), v)); },
  };
}
export type Inside = ReturnType<typeof inside>;

/** A chair: seat, back, legs; `turn` which way its back is (0 to the back of the room, 1 to the glass, 2/3 left/right). */
export function chair(q: Inside, u: number, v: number, turn: number, c: RGB, seat = 0.44) {
  q.box(u - 0.2, u + 0.2, seat - 0.04, seat, v - 0.2, v + 0.2, c);
  if (turn < 2) q.box(u - 0.2, u + 0.2, seat, seat + 0.4, turn ? v - 0.22 : v + 0.18, turn ? v - 0.18 : v + 0.22, c);
  else q.box(turn === 2 ? u - 0.22 : u + 0.18, turn === 2 ? u - 0.18 : u + 0.22, seat, seat + 0.4, v - 0.2, v + 0.2, c);
  for (const a of [-0.17, 0.17]) for (const b of [-0.17, 0.17]) q.box(u + a - 0.012, u + a + 0.012, 0, seat - 0.04, v + b - 0.012, v + b + 0.012, rgb(40, 38, 36));
}

/** A hair salon: lit mirrors along the back, a chair before each, a desk by the door, seats to wait on. */
export function salon(k: Kit, f: Face, [u0, u1, y0, y1]: R4, d: number, seed: number, deep = 5.4) {
  const R = rng(seed), q = inside(k, f, y0, d), H = y1 - y0;
  room(k, f, u0, u1, y0, y1, d - 0.06, deep, { floor: rgb(146, 140, 132), wall: rgb(190, 184, 176), ceil: rgb(206, 204, 198), lamps: 'spots' });
  k.detail(() => {
    for (let u = u0 + 2.2, i = 0; u < u1 - 0.7; u += 1.45, i++) {
      q.box(u - 0.45, u + 0.45, 0.85, 2.15, deep - 0.06, deep - 0.02, rgb(70, 56, 46));
      q.flat(u - 0.4, u + 0.4, 0.9, 2.1, deep - 0.065, rgb(150, 162, 166), 0.25);
      for (const s of [-0.43, 0.43]) q.box(u + s - 0.02, u + s + 0.02, 0.95, 2.05, deep - 0.09, deep - 0.06, rgb(255, 240, 214), 1.8);
      q.box(u - 0.5, u + 0.5, 0.74, 0.8, deep - 0.4, deep - 0.06, rgb(176, 150, 118));
      for (let j = 0; j < 5; j++) q.box(u - 0.4 + j * 0.18, u - 0.34 + j * 0.18, 0.8, 0.92 + R() * 0.12, deep - 0.25, deep - 0.18, [rgb(190, 180, 160), rgb(80, 96, 104), rgb(150, 92, 76), rgb(44, 44, 46)][j % 4]);
      // (the chair with its step and arms, somebody in it and somebody behind)
      const v = deep - 1.25; q.box(u - 0.28, u + 0.28, 0.42, 0.54, v - 0.25, v + 0.25, rgb(44, 42, 44)), q.box(u - 0.28, u + 0.28, 0.54, 1.0, v - 0.33, v - 0.25, rgb(44, 42, 44)), q.box(u - 0.05, u + 0.05, 0.05, 0.42, v - 0.05, v + 0.05, rgb(150, 152, 154)), q.box(u - 0.25, u + 0.25, 0, 0.05, v - 0.25, v + 0.25, rgb(150, 152, 154));
      for (const s of [-0.31, 0.31]) q.box(u + s - 0.03, u + s + 0.03, 0.66, 0.72, v - 0.25, v + 0.2, rgb(44, 42, 44));
      if (i % 2 === 0) q.who(u, v, Math.PI, true, 0.54), i % 4 === 0 && q.who(u - 0.35, v - 0.6, 3.5, false);
    }
    q.box(u0 + 0.25, u0 + 1.5, 0, 1.05, deep - 1.6, deep - 1.0, rgb(92, 74, 60)), q.box(u0 + 0.2, u0 + 1.55, 1.05, 1.1, deep - 1.65, deep - 0.95, rgb(200, 196, 188)), q.box(u0 + 0.6, u0 + 1.0, 1.15, 1.42, deep - 1.3, deep - 1.27, rgb(30, 32, 36)), q.who(u0 + 0.85, deep - 0.6);
    for (let y = 1.4; y < Math.min(2.3, H - 0.4); y += 0.35) { q.box(u0 + 0.25, u0 + 1.5, y, y + 0.03, deep - 0.28, deep - 0.02, rgb(120, 96, 74)); for (let i = 0; i < 9; i++) q.box(u0 + 0.3 + i * 0.13, u0 + 0.38 + i * 0.13, y + 0.03, y + 0.18 + R() * 0.08, deep - 0.2, deep - 0.1, [rgb(206, 196, 178), rgb(112, 130, 120), rgb(60, 58, 62), rgb(168, 110, 90)][Math.floor(R() * 4)]); }
    // seats by the window, magazines, a plant
    for (let i = 0; i < 3; i++) chair(q, u1 - 0.7 - i * 0.62, 0.9, 1, rgb(122, 96, 72));
    q.who(u1 - 0.7, 0.95, Math.PI, true), q.table(u1 - 2.5, 1.0, 0.26, 0.45, rgb(160, 130, 96));
    const p = q.at(u0 + 0.5, 0, 0.8); k.tube('inn', p[0], p[2], 0.17, p[1], p[1] + 0.4, I(rgb(170, 160, 146), 0.8), 10), k.shrub(p[0], p[1] + 0.4, p[2], 0.36, seed);
  });
}

/** A white room for pictures: framed fields of colour on the walls, a plinth or two, a rail of spots, people looking. */
export function gallery(k: Kit, f: Face, [u0, u1, y0, y1]: R4, d: number, seed: number, o: { deep?: number; floor?: RGB; wall?: RGB; ceil?: RGB; people?: number; plinths?: boolean; lit?: number; bench?: boolean } = {}) {
  const R = rng(seed), deep = o.deep ?? 7, q = inside(k, f, y0, d), H = y1 - y0, w = u1 - u0;
  room(k, f, u0, u1, y0, y1, d - 0.06, deep, { floor: o.floor ?? rgb(140, 132, 120), wall: o.wall ?? rgb(206, 204, 198), ceil: o.ceil ?? rgb(176, 176, 172), lamps: 'none', lit: o.lit ?? 1 });
  k.detail(() => {
    const ink = [rgb(70, 82, 96), rgb(150, 96, 70), rgb(178, 160, 120), rgb(84, 92, 74), rgb(110, 60, 56), rgb(196, 188, 172), rgb(44, 44, 48)];
    for (let u = u0 + 0.9; u < u1 - 1.3; ) {
      const a = 0.9 + R() * 1.1, h = Math.min(H - 1.3, 0.9 + R() * 0.9), y = 1.5 - h * 0.32;
      if (u + a > u1 - 0.5) break;
      q.box(u - 0.04, u + a + 0.04, y - 0.04, y + h + 0.04, deep - 0.07, deep - 0.01, R() < 0.5 ? rgb(52, 46, 42) : rgb(190, 180, 160));
      q.flat(u, u + a, y, y + h, deep - 0.075, ink[Math.floor(R() * 7)], 0.12);
      const n = 2 + Math.floor(R() * 3); // (bands of colour, nobody's picture)
      for (let i = 0, yy = y; i < n; i++) { const t = (h / n) * (0.5 + R() * 0.5); q.flat(u + a * 0.06, u + a * 0.94, yy + 0.04, yy + t, deep - 0.078, ink[Math.floor(R() * 7)], 0.12); yy += h / n; }
      const s = q.at(u + a / 2, H - 0.12, deep - 1.1); disc(k, s, 0.06, I(rgb(255, 242, 220), 9, 4), 8);
      u += a + 0.7 + R() * 0.8;
    }
    for (const v of [1.2, deep - 1.1]) q.box(u0 + 0.3, u1 - 0.3, H - 0.1, H - 0.06, v - 0.02, v + 0.02, rgb(44, 44, 46));
    for (let u = u0 + 0.8; u < u1 - 0.4; u += 1.3) q.box(u - 0.04, u + 0.04, H - 0.26, H - 0.1, 1.15, 1.25, rgb(44, 44, 46)), disc(k, q.at(u, H - 0.27, 1.2), 0.05, I(rgb(255, 242, 220), 9, 4), 8);
    if (o.plinths !== false) for (let i = 0; i < Math.max(1, Math.round(w / 4)); i++) {
      const u = u0 + ((i + 0.5 + (R() - 0.5) * 0.4) * w) / Math.max(1, Math.round(w / 4)), v = 2 + R() * (deep - 4), c = ink[Math.floor(R() * 7)];
      q.box(u - 0.24, u + 0.24, 0, 0.95, v - 0.24, v + 0.24, rgb(212, 210, 204));
      if (i % 2) ball(k, 'inn', q.at(u, 1.15, v), 0.19, I(c, v), 10, 1.1);
      else for (let j = 0; j < 4; j++) q.box(u - 0.16 + j * 0.02, u + 0.16 - j * 0.04, 0.95 + j * 0.12, 1.05 + j * 0.12, v - 0.12 + j * 0.02, v + 0.12 - j * 0.02, shade(c, 0.8 + j * 0.12));
    }
    if (o.bench) q.box(u0 + w * 0.4, u0 + w * 0.6, 0.38, 0.45, deep * 0.5, deep * 0.5 + 0.45, rgb(150, 116, 82)), q.box(u0 + w * 0.42, u0 + w * 0.44, 0, 0.38, deep * 0.5, deep * 0.5 + 0.45, rgb(60, 50, 42)), q.box(u0 + w * 0.56, u0 + w * 0.58, 0, 0.38, deep * 0.5, deep * 0.5 + 0.45, rgb(60, 50, 42));
    for (let i = 0; i < (o.people ?? 2); i++) q.who(u0 + w * (0.15 + 0.7 * R()), deep - 1.8 - R() * (deep - 3.2), R() < 0.7 ? Math.PI + (R() - 0.5) : R() * 6);
  });
}

/** A coffee bar seen close: a long counter with its machine, cups and cakes, shelves and a board behind it, tables, lamps on wires. */
export function coffee(k: Kit, f: Face, [u0, u1, y0, y1]: R4, d: number, seed: number, o: { deep?: number; wall?: RGB; floor?: RGB; ceil?: RGB; wood?: RGB; top?: RGB; bar?: [number, number]; lamp?: number; people?: number; shelves?: boolean } = {}) {
  const R = rng(seed), deep = o.deep ?? 6, q = inside(k, f, y0, d), H = y1 - y0, w = u1 - u0, wood = o.wood ?? rgb(128, 92, 64), top = o.top ?? rgb(198, 192, 182), [b0, b1] = o.bar ?? [u0 + w * 0.42, u1 - 0.3], V = deep - 1.9, wall = o.wall ?? rgb(176, 166, 152);
  room(k, f, u0, u1, y0, y1, d - 0.06, deep, { floor: o.floor ?? rgb(124, 110, 96), wall, ceil: o.ceil ?? rgb(96, 92, 88), lamps: 'spots' });
  k.detail(() => {
    q.box(b0, b1, 0, 1.0, V, V + 0.62, wood), q.box(b0 - 0.05, b1 + 0.05, 1.0, 1.06, V - 0.06, V + 0.66, top);
    for (let u = b0 + 0.05; u < b1; u += 0.16) q.box(u, u + 0.1, 0.08, 0.98, V - 0.02, V, shade(wood, 0.85 + R() * 0.3));
    // the machine with its groups, a grinder, cups on it; a case of cakes; the till
    const m = b0 + (b1 - b0) * 0.45, st = rgb(176, 178, 180);
    q.box(m, m + 0.85, 1.12, 1.52, V + 0.1, V + 0.55, st), q.box(m + 0.04, m + 0.81, 1.06, 1.12, V + 0.14, V + 0.5, rgb(40, 40, 42));
    for (const s of [0.2, 0.55]) q.box(m + s, m + s + 0.07, 1.18, 1.26, V + 0.0, V + 0.1, rgb(36, 36, 38));
    for (let i = 0; i < 12; i++) q.box(m + 0.05 + (i % 6) * 0.13, m + 0.13 + (i % 6) * 0.13, 1.52, 1.6, V + 0.2 + Math.floor(i / 6) * 0.14, V + 0.28 + Math.floor(i / 6) * 0.14, rgb(206, 200, 190));
    q.box(m + 1.0, m + 1.16, 1.06, 1.35, V + 0.2, V + 0.4, rgb(38, 38, 40)), q.box(m + 1.02, m + 1.14, 1.35, 1.55, V + 0.22, V + 0.38, rgb(112, 84, 58));
    const c = b0 + 0.1, cw = Math.min(1.1, m - b0 - 0.2);
    if (cw > 0.4) { q.box(c, c + cw, 1.06, 1.1, V, V + 0.45, rgb(120, 96, 72)), q.box(c, c + cw, 1.48, 1.51, V, V + 0.45, rgb(120, 96, 72)), q.flat(c + 0.02, c + cw - 0.02, 1.1, 1.48, V + 0.44, rgb(230, 206, 160), 0.5); for (let i = 0; i < 7; i++) for (const y of [1.1, 1.29]) q.box(c + 0.05 + (i * (cw - 0.12)) / 7, c + 0.05 + ((i + 0.75) * (cw - 0.12)) / 7, y, y + 0.07 + R() * 0.05, V + 0.1, V + 0.3, [rgb(196, 150, 92), rgb(120, 74, 48), rgb(214, 198, 168), rgb(160, 84, 66)][Math.floor(R() * 4)]); }
    q.box(b1 - 0.5, b1 - 0.2, 1.12, 1.34, V + 0.3, V + 0.32, rgb(30, 32, 36));
    // behind: shelves of bottles, cups and tins, a board
    const back = deep - 0.04;
    if (o.shelves !== false) for (const y of [1.45, 1.85, 2.25]) if (y < H - 0.5) {
      q.box(b0 + 0.1, b0 + (b1 - b0) * 0.5, y, y + 0.035, back - 0.28, back, shade(wood, 1.1));
      for (let u = b0 + 0.15; u < b0 + (b1 - b0) * 0.5 - 0.1; u += 0.1 + R() * 0.06) q.box(u, u + 0.075, y + 0.035, y + 0.14 + R() * 0.16, back - 0.2, back - 0.1, [rgb(196, 190, 178), rgb(70, 52, 40), rgb(104, 118, 104), rgb(168, 128, 84), rgb(52, 56, 62)][Math.floor(R() * 5)]);
    }
    f.pic('menu', b0 + (b1 - b0) * 0.55, b1 - 0.05, y0 + Math.min(1.6, H - 1.2), y0 + Math.min(2.4, H - 0.4), d - 0.06 - back + 0.01, 0.55, deep);
    q.who(m + 0.3, deep - 0.75, 0), q.who(b1 - 0.5, deep - 0.8, 0.3);
    if (R() < 0.8) q.who(b1 - 0.7, V - 0.5, Math.PI);
    for (let u = b0 + 0.5; u < b1; u += 1.1) q.drop(u, Math.min(2.15, H - 0.45), V + 0.2, H, 0.1, rgb(255, 222, 168), o.lamp ?? 3);
    // tables by the glass and along the free wall
    const spots: [number, number][] = [];
    for (let u = u0 + 0.95; u < u1 - 0.7; u += 1.95) spots.push([u, 1.0]);
    if (b0 - u0 > 1.9) for (let v = 2.7; v < deep - 0.8; v += 1.6) spots.push([u0 + 0.95, v]);
    spots.forEach(([u, v], i) => {
      q.table(u, v, 0.33, 0.73, shade(wood, 1.25));
      q.box(u - 0.12, u - 0.05, 0.73, 0.82, v - 0.05, v + 0.02, rgb(206, 202, 194)), i % 2 === 0 && q.box(u + 0.05, u + 0.2, 0.73, 0.745, v, v + 0.1, rgb(44, 48, 56));
      for (const s of [-1, 1]) { chair(q, u + s * 0.6, v, s < 0 ? 2 : 3, shade(wood, 0.55)); if (R() < (o.people ?? 0.5)) q.who(u + s * 0.58, v, -s * 1.57, true, 0.44, i); }
      if (i % 2 === 0) q.drop(u, Math.min(1.95, H - 0.5), v, H, 0.12, rgb(255, 222, 168), o.lamp ?? 3);
    });
  });
}
