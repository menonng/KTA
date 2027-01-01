// 합정·상수·망원: what stands at the foot of its buildings and hangs on their walls, each as its photographs
// show it: shop fronts with doors, meters, pipes, cameras, boards, chairs, planters, drains, bicycles.
// Walls are `Face`s (u along, y up, d out); things on the ground take map metres and a turn.
import { disc, I } from '../../indoors';
import { rgb, rng, shade, type Face, type Hole, type Kit, type Look, type Mat, type RGB, type V2, type V3 } from '../../kit';
import { fitOut, type Trade } from '../../trades';
import { DARK, L } from './parts';

export const INK = L(DARK), ALU = L(rgb(150, 153, 155)), IRON = L(rgb(54, 56, 59)), YELLOW = L(rgb(190, 158, 58)), OAK = L(rgb(136, 94, 62));

/** `fitOut`, and the party walls one sees looking along to the right (indoors.ts `room` only shows the left ones). */
export function fit(k: Kit, f: Face, u0: number, u1: number, y0: number, y1: number, d: number, trades: readonly Trade[], seed: number, tint?: RGB) {
  fitOut(k, f, u0, u1, y0, y1, d, trades, seed, tint);
  const n = Math.max(1, Math.round((u1 - u0) / 7)), s = (u1 - u0) / n, H = y1 - y0;
  for (let i = 0; i < n; i++) {
    const u = u0 + (i + 1) * s - (i < n - 1 ? 0.06 : 0.01), deep = trades[(seed + i) % trades.length] === 'office' ? 5.5 : 6.5, c = tint ?? rgb(206, 196, 182), D = [0, 1.1, 2.6, deep];
    for (let j = 0; j < 3; j++) k.quad('inn', f.at(u, y0, d - 0.06 - D[j + 1]), f.at(u, y0, d - 0.06 - D[j]), f.at(u, y1, d - 0.06 - D[j]), f.at(u, y1, d - 0.06 - D[j + 1]), I(shade(c, 0.9), (D[j] + D[j + 1]) / 2, 0, 1), [[2000 + D[j + 1], 0], [2000 + D[j], 0], [2000 + D[j], H], [2000 + D[j + 1], H]]);
  }
}
/** A glazed door leaf: stiles, rails, a long pull, a closer, hinges, its threshold. */
export function leaf(k: Kit, f: Face, u0: number, u1: number, y0: number, y1: number, d: number, l: Look = INK, hinge: 'l' | 'r' = 'l', plain = false) {
  k.detail(() => {
    const t = d + 0.1;
    f.frame({ u0, u1, y0: y0 + 0.02, y1 }, d, 0.065, 0.1, l);
    f.box('metal', u0 + 0.065, u1 - 0.065, y0 + 0.085, y0 + 0.24, d, t - 0.01, l);
    const h = hinge === 'l' ? u1 - 0.13 : u0 + 0.13, g = hinge === 'l' ? u0 + 0.03 : u1 - 0.03;
    f.box('metal', h - 0.016, h + 0.016, y0 + 0.75, y0 + 1.5, t + 0.04, t + 0.07, ALU, true);
    if (plain) return;
    for (const y of [0.84, 1.4]) f.box('metal', h - 0.012, h + 0.012, y0 + y, y0 + y + 0.025, t, t + 0.045, ALU);
    f.box('metal', h - 0.03, h + 0.03, y0 + 0.62, y0 + 0.7, t, t + 0.02, ALU); // lock
    for (const y of [0.3, 1.1, y1 - y0 - 0.25]) f.box('metal', g - 0.022, g + 0.022, y0 + y, y0 + y + 0.11, t, t + 0.025, ALU);
    f.box('metal', hinge === 'l' ? u0 + 0.1 : u1 - 0.36, hinge === 'l' ? u0 + 0.36 : u1 - 0.1, y1 - 0.13, y1 - 0.07, t, t + 0.06, ALU);
    f.box('metal', u0, u1, y0 - 0.01, y0 + 0.02, d - 0.05, d + 0.22, ALU);
  });
}
export interface Front {
  /** Glass behind the wall. */
  d?: number;
  trades: Trade[];
  seed: number;
  /** Door leaves (u0, u1, hinge). */
  doors?: [number, number, 'l' | 'r'][];
  posts?: number[];
  bars?: number[];
  l?: Look;
  tint?: RGB;
  /** What the opening is lined with. */
  m?: Mat;
  lining?: Look;
}
/** A shop behind glass in a hole of the wall: the room and its people, frame, posts, doors, sill. */
export function shopfront(k: Kit, f: Face, h: Hole, o: Front) {
  const d = o.d ?? -0.25, l = o.l ?? INK;
  if (d < 0) f.reveal(o.m ?? 'conc', h, -d, o.lining ?? L(rgb(104, 104, 101)));
  fit(k, f, h.u0, h.u1, h.y0, h.y1, d, o.trades, o.seed, o.tint);
  k.detail(() => {
    f.frame(h, d, 0.055, 0.1, l, { u: o.posts, y: o.bars });
    f.box('metal', h.u0, h.u1, h.y0 - 0.03, h.y0 + 0.03, d, d + 0.16, ALU);
  });
  for (const [a, b, s] of o.doors ?? []) {
    leaf(k, f, a, b, h.y0, Math.min(h.y1, h.y0 + 2.35), d, l, s);
    if (h.y1 - h.y0 > 2.5) k.detail(() => f.box('metal', a, b, h.y0 + 2.35, h.y0 + 2.42, d, d + 0.1, l));
    k.detail(() => f.box('conc', a - 0.05, b + 0.05, h.y0 - 0.03, h.y0 + 0.015, d + 0.18, d + 0.95, L(rgb(52, 53, 54)))); // mat
  }
}
/** A printed sheet from the page (signs.ts) on the wall, `h` high, with a rim. */
export function sheetOf(k: Kit, f: Face, id: string, u: number, y: number, h: number, d: number, o: { night?: number; rim?: Look | null; col?: RGB } = {}) {
  const s = k.page.at(id), w = h * s.w, a = u - w / 2, b = u + w / 2;
  k.detail(() => {
    if (o.rim !== null) f.box('metal', a - 0.025, b + 0.025, y - 0.025, y + h + 0.025, d, d + 0.03, o.rim ?? IRON);
    const e = d + (o.rim === null ? 0.006 : 0.036);
    k.quad('sign', f.at(a, y, e), f.at(b, y, e), f.at(b, y + h, e), f.at(a, y + h, e), { col: o.col ?? [0.78, 0.78, 0.78], aux: [o.night ?? 0.06, 0, 0] }, [[s.u0, s.v0], [s.u1, s.v0], [s.u1, s.v1], [s.u0, s.v1]]);
  });
}
/** A rain pipe down the wall, its clamps and shoe. */
export function pipe(k: Kit, f: Face, u: number, y0: number, y1: number, d = 0, l: Look = ALU, r = 0.045) {
  k.detail(() => {
    const p = f.xz(u, d + r + 0.03);
    k.tube('metal', p[0], p[1], r, y0 + 0.14, y1, l, 8);
    k.bar('metal', f.at(u, y0 + 0.16, d + r + 0.03), f.at(u, y0 + 0.05, d + r + 0.16), r * 2, r * 2, l);
    for (let y = y0 + 0.8; y < y1; y += 1.9) f.box('metal', u - r - 0.02, u + r + 0.02, y, y + 0.04, d, d + r * 2 + 0.045, IRON);
  });
}
/** Gas meters in a row on their yellow pipe. */
export function gas(k: Kit, f: Face, u: number, y: number, n: number, d = 0, top = y + 1.6) {
  k.detail(() => {
    for (let i = 0; i < n; i++) {
      const a = u + i * 0.36, c = L(rgb(178, 180, 176));
      f.box('metal', a - 0.11, a + 0.11, y, y + 0.27, d + 0.06, d + 0.2, c, true);
      f.box('metal', a - 0.07, a + 0.07, y + 0.15, y + 0.21, d + 0.2, d + 0.206, L(rgb(36, 40, 44)));
      f.box('metal', a - 0.05, a + 0.05, y + 0.04, y + 0.09, d + 0.2, d + 0.205, L(rgb(206, 204, 196)));
      for (const s of [-0.07, 0.07]) k.bar('metal', f.at(a + s, y + 0.27, d + 0.12), f.at(a + s, y + (s < 0 ? 0.44 : 0.56), d + 0.12), 0.03, 0.03, YELLOW);
    }
    const e = u + (n - 1) * 0.36;
    for (const [q, s] of [[0.44, -0.07], [0.56, 0.07]]) k.bar('metal', f.at(u + s - 0.12, y + q, d + 0.12), f.at(e + s + 0.05, y + q, d + 0.12), 0.035, 0.035, YELLOW);
    k.bar('metal', f.at(u - 0.19, 0.02, d + 0.12), f.at(u - 0.19, y + 0.44, d + 0.12), 0.045, 0.045, YELLOW);
    k.bar('metal', f.at(u - 0.05, y + 0.56, d + 0.1), f.at(u - 0.05, top, d + 0.1), 0.035, 0.035, YELLOW);
  });
}
/** The electricity company's box with its round windows, a conduit up from it. */
export function power(k: Kit, f: Face, u: number, y: number, n = 2, d = 0, top = y + 2) {
  k.detail(() => {
    const w = n * 0.24 + 0.1;
    f.box('metal', u, u + w, y, y + 0.5, d, d + 0.17, L(rgb(166, 169, 168)), true);
    f.box('metal', u - 0.02, u + w + 0.02, y + 0.5, y + 0.52, d, d + 0.2, ALU);
    for (let i = 0; i < n; i++) f.plate('metal', Array.from({ length: 10 }, (_, j) => [u + 0.17 + i * 0.24 + Math.cos(j * 0.6283) * 0.085, y + 0.3 + Math.sin(j * 0.6283) * 0.085] as V2), d + 0.17, d + 0.2, L(rgb(70, 82, 86)), IRON);
    k.bar('metal', f.at(u + w / 2, y + 0.5, d + 0.06), f.at(u + w / 2, top, d + 0.06), 0.045, 0.045, ALU);
  });
}
/** A bullet camera on its arm. */
export function camera(k: Kit, f: Face, u: number, y: number, d = 0, aim = 1) {
  k.detail(() => {
    const w = L(rgb(198, 199, 196));
    f.box('metal', u - 0.05, u + 0.05, y - 0.05, y + 0.05, d, d + 0.03, w);
    k.bar('metal', f.at(u, y, d + 0.02), f.at(u + aim * 0.04, y - 0.04, d + 0.14), 0.03, 0.03, w);
    k.bar('metal', f.at(u - aim * 0.05, y - 0.05, d + 0.13), f.at(u + aim * 0.17, y - 0.12, d + 0.24), 0.08, 0.08, w);
    k.bar('metal', f.at(u + aim * 0.17, y - 0.12, d + 0.24), f.at(u + aim * 0.175, y - 0.122, d + 0.243), 0.06, 0.06, INK);
  });
}
/** A round vent's hood. */
export function vent(k: Kit, f: Face, u: number, y: number, d = 0, r = 0.09, l: Look = ALU) {
  k.detail(() => {
    const c = (q: number, s = 1): V2[] => Array.from({ length: 10 }, (_, j) => [u + Math.cos(j * 0.6283) * q, y + s * Math.sin(j * 0.6283) * q] as V2);
    f.plate('metal', c(r * 1.25), d, d + 0.015, l), f.plate('metal', c(r), d + 0.015, d + 0.1, l);
    f.box('metal', u - r, u + r, y - r * 0.9, y - r * 0.1, d + 0.1, d + 0.104, INK);
  });
}
/** Louvres in a frame. */
export function louvre(k: Kit, f: Face, u0: number, u1: number, y0: number, y1: number, d = 0, l: Look = IRON) {
  f.rect('metal', u0, u1, y0, y1, d + 0.006, INK);
  k.detail(() => {
    f.frame({ u0, u1, y0, y1 }, d, 0.05, 0.07, l);
    for (let y = y0 + 0.08; y < y1 - 0.06; y += 0.1) k.quad('metal', f.at(u0 + 0.05, y, d + 0.06), f.at(u1 - 0.05, y, d + 0.06), f.at(u1 - 0.05, y + 0.08, d + 0.01), f.at(u0 + 0.05, y + 0.08, d + 0.01), l);
  });
}
/** A can lamp on the wall throwing light down it (and up). */
export function can(k: Kit, f: Face, u: number, y: number, d = 0, o: { down?: number; up?: number; col?: RGB; l?: Look } = {}) {
  const c = o.col ?? rgb(120, 82, 42), l = o.l ?? INK;
  k.detail(() => {
    const p = f.xz(u, d + 0.1);
    k.tube('metal', p[0], p[1], 0.05, y - 0.12, y + 0.12, l, 8);
    f.box('metal', u - 0.02, u + 0.02, y - 0.02, y + 0.02, d, d + 0.06, l);
    k.box('lamp', p[0], y - 0.128, p[1], 0.035, 0.006, 0.035, 0, L(rgb(255, 218, 164)), true);
    f.wash(u - 0.45, u + 0.45, y - 0.15, y - (o.down ?? 1.9), d + 0.012, c);
    if (o.up) f.wash(u - 0.4, u + 0.4, y + 0.15, y + o.up, d + 0.012, c);
  });
}
/** A row of spots in a soffit facing down. */
export function spots(k: Kit, P: V3[], r = 0.07) {
  k.detail(() => P.forEach((p) => {
    const n = 8;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.2832, b = ((i + 1) / n) * 6.2832;
      k.tri('lamp', p, [p[0] + Math.cos(a) * r, p[1], p[2] + Math.sin(a) * r], [p[0] + Math.cos(b) * r, p[1], p[2] + Math.sin(b) * r], L(rgb(255, 228, 184)));
    }
  }));
}

/** Map metres from a thing's own: x to its right, z to its front. */
const own = (x: number, z: number, yaw: number) => { const c = Math.cos(yaw), s = Math.sin(yaw); return (a: number, y: number, b: number): V3 => [x + a * c + b * s, y, z - a * s + b * c]; };
/** A folding board on the pavement, a printed sheet on both sides. */
export function aboard(k: Kit, x: number, z: number, yaw: number, pic: string | null, l: Look = OAK, h = 0.95, y = 0) {
  const P = own(x, z, yaw), w = 0.29;
  k.detail(() => {
    for (const s of [1, -1]) {
      const q = (a: number, t: number, o = 0): V3 => P(a * s, y + t * h, s * (0.26 - t * 0.23 + o));
      for (const a of [-w, w]) k.bar('conc', q(a, 0), q(a, 1), 0.045, 0.035, l);
      for (const t of [0.1, 0.98]) k.bar('conc', q(-w, t), q(w, t), 0.05, 0.03, l);
      k.quad('conc', q(-w, 0.1), q(w, 0.1), q(w, 0.98), q(-w, 0.98), l), k.quad('conc', q(w, 0.1, -0.012), q(-w, 0.1, -0.012), q(-w, 0.98, -0.012), q(w, 0.98, -0.012), l);
      if (!pic) continue;
      const g = k.page.at(pic);
      k.quad('sign', q(-w + 0.03, 0.14, 0.014), q(w - 0.03, 0.14, 0.014), q(w - 0.03, 0.95, 0.014), q(-w + 0.03, 0.95, 0.014), { col: [0.8, 0.8, 0.8], aux: [0.04, 0, 0] }, [[g.u0, g.v0], [g.u1, g.v0], [g.u1, g.v1], [g.u0, g.v1]]);
    }
  });
}
/** A wire chair of steel rod. */
export function chair(k: Kit, x: number, z: number, yaw: number, l: Look = IRON, y = 0) {
  const P = own(x, z, yaw), b = (p: V3, q: V3, w = 0.022) => k.bar('metal', p, q, w, w, l);
  k.detail(() => {
    for (const a of [-0.2, 0.2]) {
      b(P(a, y, 0.2), P(a * 0.95, y + 0.45, 0.18)), b(P(a * 1.1, y, -0.24), P(a * 0.95, y + 0.45, -0.18)), b(P(a * 0.95, y + 0.45, -0.18), P(a, y + 0.86, -0.27));
      b(P(a * 1.15, y + 0.64, 0.14), P(a, y + 0.66, -0.22)), b(P(a * 1.15, y + 0.64, 0.14), P(a * 0.95, y + 0.45, 0.16));
    }
    for (let i = 0; i < 5; i++) { const t = -0.19 + i * 0.095; k.quad('metal', P(t - 0.03, y + 0.465, 0.19), P(t + 0.03, y + 0.465, 0.19), P(t + 0.03, y + 0.465, -0.18), P(t - 0.03, y + 0.465, -0.18), l); if (i % 2 === 0) b(P(t, y + 0.47, -0.18), P(t, y + 0.86, -0.27), 0.016); }
    b(P(-0.2, y + 0.86, -0.27), P(0.2, y + 0.86, -0.27)), b(P(-0.2, y + 0.45, 0.19), P(0.2, y + 0.45, 0.19));
  });
}
/** A small round table outside. */
export function stand(k: Kit, x: number, z: number, r = 0.36, l: Look = IRON, y = 0) {
  k.detail(() => {
    k.tube('metal', x, z, r, y + 0.7, y + 0.725, l, 14), k.tube('metal', x, z, 0.03, y + 0.02, y + 0.7, l, 6);
    for (let i = 0; i < 3; i++) { const a = i * 2.094; k.bar('metal', [x, y + 0.1, z], [x + Math.cos(a) * r * 0.75, y + 0.02, z + Math.sin(a) * r * 0.75], 0.035, 0.03, l); }
    k.tube('conc', x + 0.1, z - 0.06, 0.035, y + 0.725, y + 0.82, L(rgb(206, 202, 194)), 7);
  });
}
/** A pot of leaves: round, wider at its rim. */
export function pot(k: Kit, x: number, z: number, r: number, h: number, seed: number, l: Look = L(rgb(112, 108, 102)), y = 0, green = 1) {
  k.detail(() => {
    const n = 10, P = (q: number, i: number, v: number): V3 => [x + Math.cos((i / n) * 6.2832) * q, y + v, z + Math.sin((i / n) * 6.2832) * q];
    for (let i = 0; i < n; i++) {
      k.quad('conc', P(r * 0.72, i + 1, 0), P(r * 0.72, i, 0), P(r, i, h), P(r, i + 1, h), l);
      k.quad('conc', P(r * 1.06, i + 1, h - 0.04), P(r * 1.06, i, h - 0.04), P(r * 1.06, i, h + 0.02), P(r * 1.06, i + 1, h + 0.02), l);
      k.tri('conc', [x, y + h, z], P(r * 1.06, i + 1, h + 0.02), P(r * 1.06, i, h + 0.02), L(rgb(66, 54, 44)));
    }
    k.shrub(x, y + h - 0.02, z, r * 1.5 * green, seed);
    if (green > 1.2) k.shrub(x + 0.05, y + h + r * 1.2, z, r * 1.2, seed + 5);
  });
}
/** A walled bed with its coping, earth and shrubs, along a wall. */
export function bed(k: Kit, f: Face, u0: number, u1: number, d0: number, d1: number, h: number, seed: number, o: { l?: Look; m?: Mat; r?: number; gap?: number; y?: number } = {}) {
  const l = o.l ?? L(rgb(150, 148, 142), 0.9, 0), m = o.m ?? 'conc', y = o.y ?? 0, R = rng(seed), r = o.r ?? Math.min(0.55, (d1 - d0) * 0.55), q = (a: number): V2[] => [f.xz(u0 - a, d0), f.xz(u1 + a, d0), f.xz(u1 + a, d1 + a), f.xz(u0 - a, d1 + a)], i: V2[] = [f.xz(u0 + 0.1, d0 + 0.02), f.xz(u1 - 0.1, d0 + 0.02), f.xz(u1 - 0.1, d1 - 0.1), f.xz(u0 + 0.1, d1 - 0.1)];
  k.ring(m, q(0), y, y + h, l), k.cap(m, q(0), y + h, l, false, [i]), k.cap('conc', i, y + h - 0.03, L(rgb(70, 58, 46)));
  k.detail(() => {
    for (let u = u0 + r * 0.7; u < u1 - r * 0.4; u += (o.gap ?? 1.25) * r) k.shrub(...f.at(u + (R() - 0.5) * 0.15, y + h - 0.05, (d0 + d1) / 2 + (R() - 0.5) * (d1 - d0) * 0.3), r * (0.8 + R() * 0.45), seed * 13 + Math.round(u * 10));
  });
}
/** A bench of boards on steel legs. */
export function bench(k: Kit, x: number, z: number, yaw: number, w = 1.6, y = 0, back = false) {
  const P = own(x, z, yaw);
  k.detail(() => {
    for (let i = 0; i < 4; i++) k.bar('conc', P(-w / 2, y + 0.43, -0.18 + i * 0.12), P(w / 2, y + 0.43, -0.18 + i * 0.12), 0.1, 0.04, OAK);
    if (back) for (const h of [0.62, 0.76]) k.bar('conc', P(-w / 2, y + h, -0.27), P(w / 2, y + h, -0.29), 0.035, 0.1, OAK, [0, 1, 0]);
    for (const a of [-w / 2 + 0.2, w / 2 - 0.2]) k.bar('metal', P(a, y + 0.39, -0.2), P(a, y + 0.39, 0.2), 0.05, 0.05, IRON), [-0.17, 0.17].forEach((b) => k.bar('metal', P(a, y, b), P(a, y + 0.39, b), 0.05, 0.05, IRON)), back && k.bar('metal', P(a, y + 0.39, -0.2), P(a, y + 0.82, -0.3), 0.04, 0.05, IRON);
  });
}
/** A steel bollard with its bright band. */
export function bollard(k: Kit, x: number, z: number, y = 0, h = 0.85) {
  k.detail(() => { k.tube('metal', x, z, 0.057, y, y + h, ALU, 9), k.tube('metal', x, z, 0.061, y + h - 0.2, y + h - 0.1, L(rgb(186, 156, 66)), 9), k.tube('metal', x, z, 0.09, y, y + 0.03, IRON, 9); });
}
/** A bicycle leaning a little. */
export function bike(k: Kit, x: number, z: number, yaw: number, col: RGB, y = 0) {
  const P = own(x, z, yaw), T = (a: number, h: number): V3 => P(a, y + h, h * 0.1), b = (p: V3, q: V3, w: number, l: Look) => k.bar('metal', p, q, w, w, l), c = L(col);
  k.detail(() => {
    for (const a of [-0.52, 0.52]) {
      const n = 14, w = (i: number, r: number) => T(a + Math.cos((i / n) * 6.2832) * r, 0.34 + Math.sin((i / n) * 6.2832) * r);
      for (let i = 0; i < n; i++) b(w(i, 0.32), w(i + 1, 0.32), 0.035, INK);
      for (let i = 0; i < n; i += 2) b(w(i, 0.02), w(i, 0.31), 0.006, ALU);
      const g = (r: number, h: number) => b(T(a - r, 0.5), T(a + r, 0.5), h, c);
      g(0.01, 0.01);
    }
    const s = T(-0.16, 0.86), h = T(0.34, 0.88), q = T(-0.08, 0.3);
    b(q, s, 0.034, c), b(q, T(0.33, 0.76), 0.038, c), b(T(-0.14, 0.76), T(0.33, 0.8), 0.034, c), b(T(-0.52, 0.34), q, 0.024, c), b(T(-0.52, 0.34), T(-0.14, 0.76), 0.022, c), b(T(0.52, 0.34), h, 0.03, c);
    k.bar('metal', P(-0.28, y + 0.9, 0.09), P(-0.02, y + 0.89, 0.09), 0.13, 0.05, INK), k.bar('metal', P(0.34, y + 0.96, -0.18), P(0.34, y + 0.96, 0.36), 0.025, 0.025, INK), b(h, P(0.34, y + 0.96, 0.09), 0.025, ALU);
    k.bar('metal', P(-0.08, y + 0.3, -0.07), P(-0.08, y + 0.3, 0.13), 0.14, 0.02, ALU);
  });
}
/** Steel hoops to chain bicycles to. */
export function hoops(k: Kit, x: number, z: number, yaw: number, n: number, gap = 0.8, y = 0) {
  const P = own(x, z, yaw);
  k.detail(() => { for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * gap; for (const [p, q] of [[[0, -0.35], [0.78, -0.35]], [[0.78, -0.35], [0.78, 0.35]], [[0.78, 0.35], [0, 0.35]]] as const) k.bar('metal', P(a, y + p[0], p[1]), P(a, y + q[0], q[1]), 0.05, 0.05, ALU); } });
}
/** A drain's grating let into the ground. */
export function grate(k: Kit, x: number, z: number, yaw: number, w: number, t = 0.3, y = 0.05) {
  const P = own(x, z, yaw);
  k.detail(() => {
    k.quad('metal', P(-w / 2, y + 0.004, t / 2), P(w / 2, y + 0.004, t / 2), P(w / 2, y + 0.004, -t / 2), P(-w / 2, y + 0.004, -t / 2), INK);
    for (let a = -w / 2 + 0.03; a < w / 2; a += 0.055) k.quad('metal', P(a - 0.012, y + 0.013, t / 2), P(a + 0.012, y + 0.013, t / 2), P(a + 0.012, y + 0.013, -t / 2), P(a - 0.012, y + 0.013, -t / 2), IRON);
    for (const b of [-t / 2, t / 2]) k.bar('metal', P(-w / 2, y + 0.008, b), P(w / 2, y + 0.008, b), 0.03, 0.014, IRON);
  });
}
/** A cast lid in the ground. */
export function manhole(k: Kit, x: number, z: number, r = 0.33, y = 0.05, l: Look = L(rgb(112, 92, 62))) {
  k.detail(() => { k.tube('metal', x, z, r * 1.1, y - 0.02, y + 0.006, IRON, 18), k.tube('metal', x, z, r, y, y + 0.012, l, 18); for (let i = -2; i <= 2; i++) k.box('metal', x + i * r * 0.32, y + 0.01, z, r * 0.09, 0.008, r * 0.75 * Math.sqrt(1 - (i * 0.32) ** 2), 0, IRON); });
}
/** A slim tree: trunk, boughs, a crown of leaf clumps. */
export function tree(k: Kit, x: number, z: number, h: number, seed: number, y = 0, o: { r?: number; bark?: RGB } = {}) {
  const R = rng(seed * 31 + 7), bk = L(o.bark ?? rgb(92, 82, 70)), r = o.r ?? h * 0.26;
  k.detail(() => {
    const top: V3 = [x + (R() - 0.5) * 0.3, y + h * 0.58, z + (R() - 0.5) * 0.3], t = h * 0.014;
    k.bar('conc', [x, y - 0.05, z], top, t * 2.2, t * 2.2, bk);
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4 + R(), q = 0.45 + R() * 0.3, e: V3 = [x + Math.cos(a) * r * q, y + h * (0.6 + 0.045 * i), z + Math.sin(a) * r * q];
      k.bar('conc', [x + (top[0] - x) * 0.85, y + h * (0.42 + i * 0.02), z + (top[2] - z) * 0.85], e, t, t, bk);
      k.shrub(e[0], e[1] - r * 0.25, e[2], r * (0.52 + R() * 0.2), seed * 17 + i);
    }
    k.shrub(top[0], y + h * 0.72, top[2], r * 0.72, seed * 17 + 31);
  });
}
/** Bamboo in a strip: thin stems and light clumps up them. */
export function bamboo(k: Kit, a: V2, b: V2, n: number, h: number, seed: number, y = 0) {
  const R = rng(seed);
  k.detail(() => {
    for (let i = 0; i < n; i++) {
      const t = (i + R()) / n, x = a[0] + (b[0] - a[0]) * t + (R() - 0.5) * 0.15, z = a[1] + (b[1] - a[1]) * t + (R() - 0.5) * 0.15, q = h * (0.7 + R() * 0.4), c: V3 = [x + (R() - 0.5) * 0.4, y + q, z + (R() - 0.5) * 0.4];
      k.bar('conc', [x, y, z], c, 0.022, 0.022, L(rgb(108, 122, 62)));
      // (leaves: narrow blades hanging from the upper two thirds)
      for (let j = 0; j < 46; j++) {
        const s = 0.28 + 0.72 * Math.sqrt(R()), g = R() * 6.2832, w = 0.05 + R() * 0.24, px = x + (c[0] - x) * s + Math.cos(g) * w, pz = z + (c[2] - z) * s + Math.sin(g) * w, py = y + q * s + (R() - 0.4) * 0.15, e = 0.1 + R() * 0.09, sx = -Math.sin(g) * 0.017, sz = Math.cos(g) * 0.017, lf = L(R() < 0.3 ? rgb(112, 128, 62) : R() < 0.5 ? rgb(74, 98, 46) : rgb(90, 112, 52));
        const A: V3 = [px - sx, py, pz - sz], B: V3 = [px + sx, py, pz + sz], C: V3 = [px + Math.cos(g) * e, py - e * 0.7, pz + Math.sin(g) * e];
        k.tri('conc', A, B, C, lf), k.tri('conc', B, A, C, lf);
      }
    }
  });
}
/** A cable from wall to wall or along one, sagging. */
export function cable(k: Kit, a: V3, b: V3, sag = 0.2, w = 0.018, l: Look = INK, n = 8) {
  const P = (t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t];
  k.detail(() => { for (let i = 0; i < n; i++) k.bar('metal', P(i / n), P((i + 1) / n), w, w, l); });
}
/** A litter and ash bin. */
export function bin(k: Kit, x: number, z: number, y = 0) {
  k.detail(() => { k.tube('metal', x, z, 0.17, y, y + 0.72, L(rgb(96, 98, 98)), 12), k.tube('metal', x, z, 0.185, y + 0.72, y + 0.76, INK, 12), k.tube('metal', x, z, 0.13, y + 0.76, y + 0.775, L(rgb(150, 142, 126)), 12); });
}
/** Two cases of coolers in a steel cage on a roof, as on the offices here; `f`'s way is their front. */
export function caged(k: Kit, f: Face, u: number, y: number, d: number, w = 1.05, h = 1.55, t = 0.85) {
  f.box('metal', u, u + w, y + 0.12, y + h, d - t, d, L(rgb(158, 160, 158)), true);
  k.detail(() => {
    for (let v = y + 0.22; v < y + h - 0.1; v += 0.075) f.box('metal', u + 0.05, u + w - 0.05, v, v + 0.03, d, d + 0.03, IRON);
    f.rect('metal', u + 0.05, u + w - 0.05, y + 0.2, y + h - 0.08, d + 0.004, INK);
    const p = f.xz(u + w / 2, d - t / 2);
    k.tube('metal', p[0], p[1], 0.33, y + h, y + h + 0.13, L(rgb(136, 138, 138)), 14), k.tube('metal', p[0], p[1], 0.28, y + h + 0.13, y + h + 0.135, INK, 14);
    for (const e of [0.08, w - 0.08]) f.box('metal', u + e - 0.05, u + e + 0.05, y, y + 0.12, d - t, d, IRON);
  });
}
/** Roof rail: posts, two rails. */
export function guard(k: Kit, p: V3[], h = 1.1, l: Look = ALU, step = 1.5, rows = 3) {
  k.detail(() => {
    for (let i = 0; i + 1 < p.length; i++) {
      const a = p[i], b = p[i + 1], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / step));
      for (let r = 0; r < rows; r++) { const y = h * (1 - r / rows); k.bar('metal', [a[0], a[1] + y, a[2]], [b[0], b[1] + y, b[2]], r ? 0.025 : 0.045, r ? 0.025 : 0.045, l); }
      for (let j = i ? 1 : 0; j <= n; j++) { const t = j / n, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, z = a[2] + (b[2] - a[2]) * t; k.bar('metal', [x, y, z], [x, y + h, z], 0.035, 0.035, l); }
    }
  });
}
/** A round lamp flat in an indoor ceiling. */
export const glow = (k: Kit, p: V3, r = 0.1) => disc(k, p, r, I(rgb(255, 236, 204), 2, 3.2), 10);
export const tone = (c: RGB, s: number): Look => L(shade(c, s));
