// 을지로·명동·시청: what several of its buildings have in common.
import * as THREE from 'three';
import { Face, rgb, shade, type Hole, type Kit, type LetterLook, type Look, type Mat, type RGB, type V2, type V3 } from '../../kit';
import { disc, I, room, shelves } from '../../indoors';
import { fitOut, type Trade } from '../../trades';
import { doors as leaves, inside, roofUnit } from '../ydp/fittings';
import names from './names.json';

const NAMES = names as Record<string, { t: string; f: string }>;

export const L = (col: RGB, x = 0, y = 0, z = 0): Look => ({ col, aux: [x, y, z] });
export const G = (col: RGB, day = 0.14, night = 0.9): Look => ({ col, aux: [day, night, 0] });
export const DARK = rgb(36, 38, 41), STEEL = rgb(158, 161, 163), PALE = rgb(206, 207, 204);

/** A cut-out name of names.json on a wall. */
export const put = (f: Face, id: string, u: number, y: number, h: number, o: Partial<LetterLook> = {}) => f.letters(NAMES[`euljiro_${id}`], u, y, h, { col: rgb(244, 245, 244), day: 0.14, night: 1.1, ...o });

/** The same for what takes the name of a shared one (ydp/fittings.ts bankHall). */
export const nameOf = (id: string) => NAMES[`euljiro_${id}`] as never;

/** Mirror glass of any outline on a wall, its panes pw x ph metres counted from (u, y) = (0, y0). */
export function glassPlate(k: Kit, f: Face, pts: V2[], d: number | ((u: number, y: number) => number), pw: number, ph: number, col: RGB, o: { line?: number; dark?: boolean; use?: number; y0?: number } = {}) {
  const s = o.dark === false ? 1 : -1, lw = o.line ?? 0.03, D = typeof d === 'number' ? () => d : d;
  const e = Math.floor(Math.abs(f.a[0] * 7.3 + f.a[1] * 3.1)) % 997;
  let a = 0;
  pts.forEach((p, i) => (a += p[0] * pts[(i + 1) % pts.length][1] - pts[(i + 1) % pts.length][0] * p[1]));
  const r = a > 0 ? pts : [...pts].reverse();
  for (const t of THREE.ShapeUtils.triangulateShape(r.map(([x, y]) => new THREE.Vector2(x, y)), [])) {
    const q = t.map((i) => r[i]);
    k.tri('glass', f.at(...q[0], D(...q[0])), f.at(...q[1], D(...q[1])), f.at(...q[2], D(...q[2])), { col, aux: [(s * lw) / pw, lw / ph, o.use ?? 0] }, q.map(([u, y]) => [e + u / pw, (y - (o.y0 ?? 0)) / ph]) as [V2, V2, V2]);
  }
}

/** A flat many-sided piece of sheet standing in the world, both of its sides seen. */
export function sheet(k: Kit, m: Mat, p: V3[], l: Look) {
  for (let i = 1; i + 1 < p.length; i++) k.tri(m, p[0], p[i], p[i + 1], l), k.tri(m, p[0], p[i + 1], p[i], l);
}

/** A round column of brushed metal, or of stone. */
export const column = (k: Kit, p: V2, r: number, y0: number, y1: number, l: Look = L(rgb(172, 174, 172)), m: Mat = 'metal') => k.tube(m, p[0], p[1], r, y0, y1, l, 16);

/** Doors of glass in a dark frame: `n` leaves from u0 to u1. */
export function doors(k: Kit, f: Face, u0: number, u1: number, y0: number, y1: number, d: number, n: number) {
  k.detail(() => {
    const w = (u1 - u0) / n;
    f.box('metal', u0 - 0.08, u1 + 0.08, y1, y1 + 0.12, d, d + 0.1, L(STEEL));
    for (let i = 0; i <= n; i++) f.box('metal', u0 + i * w - 0.03, u0 + i * w + 0.03, y0, y1, d, d + 0.08, L(STEEL));
    for (let i = 0; i < n; i++) {
      const h = u0 + (i + (i % 2 ? 0.14 : 0.86)) * w;
      f.box('metal', h - 0.018, h + 0.018, y0 + 0.7, y0 + 1.6, d + 0.05, d + 0.1, L(rgb(196, 198, 196)));
    }
  });
}

/** A trough of low shrubs along a wall. */
export function hedge(k: Kit, f: Face, u0: number, u1: number, d0: number, d1: number, h: number, seed: number, l: Look = L(rgb(168, 164, 158), 1.2, 0), m: Mat = 'stone') {
  f.box(m, u0, u1, 0, h, d0, d1, l);
  k.detail(() => {
    const n = Math.max(1, Math.round((u1 - u0) / 0.75)), r = (d1 - d0) * 0.62;
    for (let i = 0; i < n; i++) {
      const p = f.xz(u0 + ((i + 0.5) * (u1 - u0)) / n, (d0 + d1) / 2);
      k.shrub(p[0], h, p[1], Math.max(0.42, r), seed + i);
    }
  });
}

/** Glass whose frames are only painted on it: for windows so high that nobody sees them stand out. */
export function paintedPanes(f: Face, h: Hole, d: number, nu: number, nv: number, col: RGB, line: number, use: number) {
  const w = (h.u1 - h.u0) / nu, t = (h.y1 - h.y0) / nv, o = (Math.floor(Math.abs(f.a[0] * 7.3 + f.a[1] * 3.1 + h.u0 * 1.7)) % 997) * 6, v = Math.round(h.y0 / 2.4);
  f.k.quad('glass', f.at(h.u0, h.y0, d), f.at(h.u1, h.y0, d), f.at(h.u1, h.y1, d), f.at(h.u0, h.y1, d), { col, aux: [-line / w, line / t, use] }, [[o, v], [o + nu, v], [o + nu, v + nv], [o, v + nv]]);
}

/** A wall from y0 to y1 with sunk windows in panes about pw wide; their reveals and frames near by only. */
export function sunk(k: Kit, f: Face, m: 'stone' | 'conc' | 'metal' | 'brick', y0: number, y1: number, holes: Hole[], l: Look, o: { col: RGB; pw?: number; ph?: number; deep?: number; use?: number; frame?: RGB | null; u0?: number; u1?: number; line?: number; d?: number; /** above this height the frames are only painted */ flat?: number }) {
  const deep = o.deep ?? 0.18, d = o.d ?? 0;
  f.wall(m, o.u0 ?? 0, o.u1 ?? f.len, y0, y1, holes, l, d);
  for (const h of holes) {
    const nu = Math.max(1, Math.round((h.u1 - h.u0) / (o.pw ?? 1.3))), nv = Math.max(1, Math.round((h.y1 - h.y0) / (o.ph ?? 9)));
    if (h.y0 > (o.flat ?? 1e9)) paintedPanes(f, h, d - deep, nu, nv, o.col, o.line ?? 0.04, o.use ?? 0);
    else f.glass(h.u0, h.u1, h.y0, h.y1, d - deep, { nu, nv, col: o.col, line: o.line ?? 0.04, use: o.use ?? 0 });
    k.detail(() => {
      f.reveal(m, h, deep, l, d);
      if (o.frame) f.frame(h, d - deep, 0.06, 0.06, L(o.frame));
    });
  }
}

/** The arc of a round wall: points from a0 to a1 (radians, x = cos, z = sin) about c, set so that Faces along them look out. */
export function arc(c: V2, r: number, a0: number, a1: number, n: number): V2[] {
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / n;
    return [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r] as V2;
  });
}
/** Faces along an open line of points, left to right as seen from outside. */
export const along = (k: Kit, p: V2[]): Face[] => p.slice(1).map((q, i) => new Face(k, p[i], q));

/** A plain oblong of the map, west, east, south and north edge: its walls S, E, N, W, each left to right from outside. */
export function oblong(k: Kit, w: number, e: number, s: number, n: number): [Face, Face, Face, Face] {
  const p: V2[] = [[w, s], [e, s], [e, n], [w, n]];
  return [new Face(k, p[0], p[1]), new Face(k, p[1], p[2]), new Face(k, p[2], p[3]), new Face(k, p[3], p[0])];
}
export const ringOf = (w: number, e: number, s: number, n: number): V2[] => [[w, s], [e, s], [e, n], [w, n]];

/** A glazed ground floor with rooms behind it: posts and a transom before the glass, doors in the middle of some bay. */
export function hall(k: Kit, f: Face, u0: number, u1: number, y0: number, y1: number, d: number, trades: Trade[], seed: number, tint: RGB, o: { bay?: number; bar?: number; col?: RGB; door?: number; fill?: number } = {}) {
  // real rooms for `fill` metres round the doors, the drawn ones (kit.ts `room`) either side of them
  const w0 = Math.min(o.fill ?? 21, u1 - u0), m = Math.max(u0 + w0 / 2, Math.min(u1 - w0 / 2, u0 + (o.door ?? (u1 - u0) / 2)));
  const h = Math.min(y1 - y0, 5);
  if (w0 > 1) fitOut(k, f, m - w0 / 2, m + w0 / 2, y0, y1, d, trades, seed, tint);
  for (const [a, b] of [[u0, w0 > 1 ? m - w0 / 2 : u1], [w0 > 1 ? m + w0 / 2 : u1, u1]]) if (b - a > 0.2) f.room(a, b, y0, y1, d, 7, h, 0, tint);
  const n = Math.max(1, Math.round((u1 - u0) / (o.bay ?? 2))), w = (u1 - u0) / n, l = L(o.col ?? rgb(58, 61, 64));
  k.detail(() => {
    for (let i = 0; i <= n; i++) f.box('metal', u0 + i * w - 0.035, u0 + i * w + 0.035, y0, y1, d, d + 0.12, l);
    f.box('metal', u0, u1, y0 + (o.bar ?? 2.6), y0 + (o.bar ?? 2.6) + 0.08, d, d + 0.14, l);
  });
  if (o.door !== undefined) doors(k, f, u0 + o.door, u0 + o.door + 3.6, y0, y0 + 2.4, d + 0.02, 4);
}

/** Letters of an advertisement or a tenant's name one after another in a row; back plates left out. */
export const rowOf = (f: Face, ids: string[], u: number, y: number, h: number, gap: number, o: Partial<LetterLook> = {}) => {
  for (const id of ids) u += put(f, id, u, y, h, { align: 'left', ...o }).w + gap;
  return u;
};

/** A room of nothing but cash machines behind a front, each between frosted screens, somebody at some of them; its glass is the caller's. */
export function atmRoom(k: Kit, f: Face, u0: number, u1: number, y0: number, y1: number, d: number, col: RGB, seed: number, deep = 3) {
  const q = inside(k, f, y0, d, seed), H = y1 - y0, n = Math.max(1, Math.floor((u1 - u0 - 0.2) / 1)), w = (u1 - u0 - 0.2) / n, v = deep - 0.35;
  room(k, f, u0, u1, y0, y1, d, deep, { floor: rgb(150, 148, 144), wall: rgb(206, 205, 200), ceil: rgb(214, 214, 210), lamps: 'spots' });
  k.detail(() => {
    q.box(u0, u1, 2.06, 2.56, v - 0.18, v, col, 0.5), q.box(u0, u1, 2.02, 2.06, v - 0.2, v, rgb(236, 236, 230), 1.2);
    for (let i = 0; i < n; i++) {
      const u = u0 + 0.1 + (i + 0.5) * w;
      q.box(u - 0.35, u + 0.35, 0, 0.84, v - 0.36, v, rgb(176, 180, 184)), q.box(u - 0.35, u + 0.35, 0.84, 0.9, v - 0.52, v, rgb(64, 68, 74)), q.box(u - 0.35, u + 0.35, 0.9, 1.74, v - 0.16, v, rgb(196, 199, 202)), q.box(u - 0.35, u + 0.35, 1.76, 1.98, v - 0.13, v, col, 0.5);
      q.box(u - 0.25, u + 0.1, 1.03, 1.35, v - 0.175, v - 0.16, rgb(70, 124, 168), 1), q.box(u - 0.2, u + 0.06, 1.23, 1.3, v - 0.182, v - 0.175, rgb(222, 228, 232), 1), q.box(u + 0.17, u + 0.3, 1.2, 1.25, v - 0.18, v - 0.16, DARK), q.box(u + 0.17, u + 0.3, 1.02, 1.12, v - 0.18, v - 0.16, DARK);
      for (let p = 0; p < 9; p++) q.box(u - 0.06 + (p % 3) * 0.045, u - 0.025 + (p % 3) * 0.045, 0.9, 0.912, v - 0.44 + Math.floor(p / 3) * 0.05, v - 0.41 + Math.floor(p / 3) * 0.05, rgb(186, 190, 192));
      q.box(u - w / 2 - 0.015, u - w / 2 + 0.015, 0.5, 1.95, v - 0.8, v, rgb(168, 184, 188), 0.1);
      if (q.R() < 0.45) q.who(u, v - 1, false, 3.14);
    }
    q.box(u1 - 0.4, u1 - 0.12, 0, 0.72, 0.5, 0.78, DARK), q.box(u0 + 0.1, u0 + 0.7, 1.0, 1.05, 0.4, 0.8, rgb(150, 120, 88)), q.box(u0 + 0.36, u0 + 0.44, 0, 1, 0.56, 0.64, DARK);
    q.box(u0 + w, u0 + w + 0.16, H - 0.16, H, 1, 1.16, rgb(40, 42, 44));
  });
}

/** What stands on a flat roof: a run of outdoor units on rails, a water tank on legs, a stair house with its door, vents, pipes. `y` is the deck. */
export function roofGear(k: Kit, f: Face, y: number, o: { units?: [number, number, number]; tank?: V2; house?: [number, number, number, number]; vents?: V2[]; duct?: [number, number, number] }) {
  if (o.units) { const [u, d, n] = o.units; for (let i = 0; i < n; i++) k.detail(() => roofUnit(f, u + i * 1.25, y + 0.1, d)); k.detail(() => { for (const e of [0.16, 0.66]) f.box('metal', u - 0.2, u + n * 1.25, y, y + 0.1, d + e, d + e + 0.08, L(rgb(96, 100, 102))); f.wire('metal', [[u - 0.2, y + 0.3, d - 0.12], [u + n * 1.25 + 0.6, y + 0.3, d - 0.12], [u + n * 1.25 + 0.6, y + 0.02, d - 0.12]], 0.09, L(rgb(170, 170, 162))); }); }
  if (o.house) { const [u0, u1, d0, d1] = o.house; f.box('conc', u0, u1, y, y + 2.7, d0, d1, L(rgb(134, 132, 126), 1.8, 0.9), true), f.box('conc', u0 - 0.15, u1 + 0.15, y + 2.7, y + 2.88, d0 - 0.15, d1 + 0.15, L(rgb(116, 115, 110)), true); k.detail(() => { f.box('metal', u0 + 0.5, u0 + 1.45, y + 0.1, y + 2.1, d1, d1 + 0.05, L(rgb(84, 96, 100))), f.box('metal', u0 + 1.3, u0 + 1.36, y + 1, y + 1.12, d1 + 0.05, d1 + 0.1, L(STEEL)); }); }
  if (o.tank) { const [u, d] = o.tank, p = f.xz(u, d); k.tube('metal', p[0], p[1], 1.05, y + 0.5, y + 2.5, L(rgb(150, 156, 158), 0, 0.5), 14); k.detail(() => { for (const [a, b] of [[-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7]]) f.box('metal', u + a - 0.06, u + a + 0.06, y, y + 0.5, d + b - 0.06, d + b + 0.06, L(rgb(90, 94, 96)), true); k.tube('metal', p[0], p[1], 0.3, y + 2.5, y + 2.66, L(rgb(120, 126, 128)), 10), f.wire('metal', [[u + 1.1, y + 0.05, d], [u + 1.1, y + 2.3, d]], 0.07, L(rgb(160, 160, 154))); }); }
  k.detail(() => { for (const [u, d] of o.vents ?? []) { const p = f.xz(u, d); k.tube('metal', p[0], p[1], 0.16, y, y + 0.8, L(rgb(168, 172, 172)), 8), k.tube('metal', p[0], p[1], 0.28, y + 0.8, y + 1.05, L(rgb(150, 154, 154)), 10); } });
  if (o.duct) { const [u0, u1, d] = o.duct; f.box('metal', u0, u1, y + 0.35, y + 0.95, d, d + 0.7, L(rgb(160, 164, 164), 1.2, 0), true); k.detail(() => { for (let u = u0 + 0.4; u < u1; u += 2.2) f.box('metal', u, u + 0.08, y, y + 0.35, d + 0.05, d + 0.65, L(rgb(90, 94, 96)), true); }); }
}

/** A band of sheet along points of a wall (u, y), `half` of its breadth to either side, its face at d, going `deep` back. */
export function band(k: Kit, f: Face, way: V2[], half: number, d: number, deep: number, l: Look, side: Look = l, m: Mat = 'metal') {
  const e = way.map((p, i) => { const a = way[Math.max(0, i - 1)], b = way[Math.min(way.length - 1, i + 1)], q = Math.hypot(b[0] - a[0], b[1] - a[1]), x = (-(b[1] - a[1]) / q) * half, y = ((b[0] - a[0]) / q) * half; return [[p[0] + x, p[1] + y], [p[0] - x, p[1] - y]] as [V2, V2]; });
  let r0 = 0;
  for (let i = 0; i + 1 < way.length; i++) {
    const [a, b] = e[i], [c, g] = e[i + 1], r1 = r0 + Math.hypot(way[i + 1][0] - way[i][0], way[i + 1][1] - way[i][1]), w = half * 2;
    k.quad(m, f.at(...b, d), f.at(...g, d), f.at(...c, d), f.at(...a, d), l, [[r0, 0], [r1, 0], [r1, w], [r0, w]]);
    k.quad(m, f.at(...a, d), f.at(...c, d), f.at(...c, d - deep), f.at(...a, d - deep), side, [[r0, 0], [r1, 0], [r1, deep], [r0, deep]]), k.quad(m, f.at(...g, d), f.at(...b, d), f.at(...b, d - deep), f.at(...g, d - deep), side, [[r1, 0], [r0, 0], [r0, deep], [r1, deep]]);
    r0 = r1;
  }
}

/** An evergreen clipped to a cone, h tall. */
export function cone(k: Kit, x: number, y: number, z: number, h: number, seed: number) {
  k.tube('conc', x, z, h * 0.02, y, y + h * 0.3, L(rgb(70, 54, 42)), 6);
  for (let i = 0, n = Math.round(h * 2.4); i < n; i++) { const t = i / n; k.shrub(x, y + h * 0.04 + t * h * 0.9, z, h * (0.27 * (1 - t) + 0.05), seed + i); }
}

/** A turning door of glass before (or in) a wall at u, its middle d out: four wings under a drum. */
export function turning(k: Kit, f: Face, u: number, d: number, l: Look = L(rgb(178, 182, 184)), top: Look = L(rgb(176, 180, 182), 0.6, 0)) {
  const c = f.xz(u, d), r = 1.55, ring = (i: number, h: number): V3 => [c[0] + Math.cos((i * Math.PI) / 8) * r, h, c[1] + Math.sin((i * Math.PI) / 8) * r];
  k.tube('metal', c[0], c[1], r + 0.06, 2.45, 2.95, top, 24), k.cap('metal', Array.from({ length: 16 }, (_, i) => [ring(i, 0)[0], ring(i, 0)[2]] as V2), 2.46, L(rgb(120, 122, 124)), true), k.cap('metal', Array.from({ length: 16 }, (_, i) => [ring(i, 0)[0], ring(i, 0)[2]] as V2), 0.07, L(rgb(70, 72, 74), 0.05, 0));
  k.detail(() => {
    for (const g of [6, 7, 8, 9, 14, 15, 0, 1]) { k.quad('pane', ring(g + 1, 0.1), ring(g, 0.1), ring(g, 2.45), ring(g + 1, 2.45), { col: [1, 1, 1], aux: [0.05, 0.9, 0] }); for (const i of [g, g + 1]) k.bar('metal', ring(i, 0.06), ring(i, 2.46), 0.04, 0.04, l); }
    for (let i = 0; i < 4; i++) { const a = 0.4 + (i * Math.PI) / 2, x = c[0] + Math.cos(a) * 1.45, z = c[1] + Math.sin(a) * 1.45; k.quad('pane', [c[0], 0.12, c[1]], [x, 0.12, z], [x, 2.4, z], [c[0], 2.4, c[1]], { col: [1, 1, 1], aux: [0.05, 0.9, 0] }), k.quad('pane', [x, 0.12, z], [c[0], 0.12, c[1]], [c[0], 2.4, c[1]], [x, 2.4, z], { col: [1, 1, 1], aux: [0.05, 0.9, 0] }); for (const h of [0.14, 1.05, 2.38]) k.bar('metal', [c[0], h, c[1]], [x, h, z], 0.05, 0.05, l); k.bar('metal', [x, 0.1, z], [x, 2.42, z], 0.05, 0.05, l); }
    k.tube('metal', c[0], c[1], 0.05, 0.06, 2.45, l, 8);
  });
}

export interface Foyer { floor: RGB; wall: RGB; ceil: RGB; /** the cladding of its back wall: upright ribs of wood or broad slabs of stone */ panel: RGB; ribs?: boolean; /** slats of wood under the ceiling */ slats?: RGB; desk: RGB; seat: RGB; name?: string; /** how many people: 1 a good many, 0 nobody */ crowd?: number }
/**
 * The hall of an office tower behind glass from u0 to u1, H high: every 26 m or so a desk before a clad wall with lifts and gates beside it, seats
 * on carpets, screens, plants, people about. Its glass is `curtain`'s.
 */
export function foyer(k: Kit, f: Face, u0: number, u1: number, H: number, d: number, deep: number, o: Foyer, seed: number) {
  const q = inside(k, f, 0.06, d, seed), R = q.R, w = u1 - u0, V = deep - 0.05, many = o.crowd ?? 1;
  room(k, f, u0, u1, 0.06, H, d - 0.05, deep, { floor: o.floor, wall: o.wall, ceil: o.ceil, lamps: 'none' });
  k.detail(() => {
    const top = H - 0.15, step = o.ribs ? 0.6 : 2.4;
    for (let u = u0 + 0.1; u < u1 - 0.1; u += step) for (const [a, b] of o.ribs ? [[0, top]] : [[0, 2.7], [2.74, Math.min(5.4, top)], [5.44, top]]) if (b - a > 0.3) q.box(u, Math.min(u1 - 0.05, u + (o.ribs ? 0.34 : step - 0.03)), a, b, V - 0.12, V - 0.06, shade(o.panel, 0.9 + R() * 0.2), 0.03);
    if (o.slats) for (let v = 0.3; v < deep - 0.2; v += 0.42) q.box(u0, u1, H - 0.34, H - 0.12, v, v + 0.16, o.slats, 0.12);
    for (let u = u0 + 1.4; u < u1 - 0.5; u += 2.7) for (let v = 1.2; v < deep; v += 2.6) disc(k, f.at(u, H - (o.slats ? 0.36 : 0.02), d - v), 0.15, I(rgb(255, 242, 216), 9, 2.8), 8);
    const m = Math.max(1, Math.round(w / 26)), s = w / m;
    for (let i = 0; i < m; i++) {
      const c = u0 + (i + 0.5) * s, wide = Math.min(6, s * 0.3);
      // the desk, the board behind it, lifts to one side with gates before them
      if (s > 8) {
        q.box(c - wide / 2, c + wide / 2, 0, 1.06, V - 3.2, V - 2.4, o.desk), q.box(c - wide / 2 - 0.1, c + wide / 2 + 0.1, 1.06, 1.12, V - 3.3, V - 2.3, rgb(206, 204, 196), 0.15), q.box(c - wide / 2 - 0.4, c + wide / 2 + 0.4, 0, Math.min(4.2, top), V - 0.3, V - 0.12, shade(o.desk, 1.25), 0.06);
        for (const e of [-0.25, 0.25]) { if (e < 0 ? many > 0.1 : many > 0.6) q.who(c + e * wide, V - 1.7); q.box(c + e * wide - 0.5, c + e * wide - 0.05, 1.12, 1.42, V - 2.7, V - 2.67, DARK); }
        if (o.name) f.letters(nameOf(o.name), c, Math.min(3.1, top - 0.8), 0.5, { col: rgb(226, 226, 220), d: d - V + 0.31, t: 0.04, day: 0.6, night: 8, m: 'inn', ms: 'inn' });
        if (many > 0.4) q.who(c + 0.6, V - 4.2, false, 3.1);
        for (let j = 0; j < 3; j++) { const u = c + wide / 2 + 1.6 + j * 2.2; if (u > u1 - 1) break; q.box(u - 0.8, u + 0.8, 0, 2.6, V - 0.16, V - 0.1, rgb(160, 162, 162), 0.2), q.box(u - 0.01, u + 0.01, 0, 2.6, V - 0.17, V - 0.16, DARK), q.box(u - 0.18, u + 0.18, 2.72, 2.84, V - 0.16, V - 0.1, rgb(206, 110, 66), 1.6); }
        for (let j = 0; j < 6; j++) { const u = c + wide / 2 + 0.9 + j * 1.05; if (u > u1 - 0.5) break; q.box(u, u + 0.22, 0, 1, V - 4, V - 2.6, rgb(150, 154, 156)), q.box(u + 0.03, u + 0.19, 1, 1.02, V - 3.9, V - 2.7, rgb(90, 170, 130), 0.9); }
      }
      // seats facing each other, a low table, a plant in a tub; a screen on a stand
      for (const g of [-0.34, 0.33]) {
        const u = c + g * s; if (w < 5 && g > 0) continue;
        q.box(u - 2, u + 2, 0, 0.012, 1.4, 4.6, shade(o.seat, 0.8));
        for (const [v, t] of [[1.9, 1], [4, 0]] as const) { q.box(u - 1.1, u + 1.1, 0.12, 0.43, v - 0.38, v + 0.38, o.seat), q.box(u - 1.1, u + 1.1, 0.43, 0.8, t ? v - 0.4 : v + 0.26, t ? v - 0.26 : v + 0.4, shade(o.seat, 0.9)); if (R() < 0.55 * many) q.who(u + (R() - 0.5) * 1.2, v, true, t ? 3.14 : 0); }
        q.box(u - 0.55, u + 0.55, 0.34, 0.39, 2.65, 3.25, rgb(150, 148, 142)), q.box(u - 0.4, u + 0.4, 0, 0.34, 2.8, 3.1, DARK);
        const p = q.at(u + 1.8, 0, 2); k.tube('inn', p[0], p[2], 0.28, 0.06, 0.6, I(rgb(176, 174, 166), 2), 10), k.shrub(p[0], 0.55, p[2], 0.55, seed + i * 7 + Math.round(g * 10));
      }
      if (s > 12) { const u = c - s * 0.16; q.box(u - 0.5, u + 0.5, 0.2, 2, 2.2, 2.3, rgb(34, 36, 38)), q.box(u - 0.44, u + 0.44, 0.3, 1.92, 2.17, 2.2, rgb(120, 146, 164), 0.9); if (many > 0.2) q.who(c + s * 0.14, 2.4, false, R() * 6); }
    }
  });
}
/** Tall clear glass before such a hall: slim posts, level bars, doors at some places (their middles), a sill. */
export function curtain(k: Kit, f: Face, u0: number, u1: number, H: number, d: number, o: { bay?: number; bars?: number[]; col?: RGB; gates?: number[]; dark?: number; mirror?: number } = {}) {
  const l = L(o.col ?? rgb(58, 61, 64)), n = Math.max(1, Math.round((u1 - u0) / (o.bay ?? 2))), w = (u1 - u0) / n;
  f.pane(u0, u1, 0.06, H, d, o.dark ?? 0.1, o.mirror ?? 1.3);
  for (const g of o.gates ?? []) leaves(f, g - 0.95, g + 0.95, 0.08, 2.5, d + 0.02);
  k.detail(() => {
    for (let i = 0; i <= n; i++) { const u = u0 + i * w; if ((o.gates ?? []).some((g) => Math.abs(g - u) < 0.9)) { f.box('metal', u - 0.035, u + 0.035, 2.5, H, d - 0.05, d + 0.1, l); continue; } f.box('metal', u - 0.035, u + 0.035, 0.06, H, d - 0.05, d + 0.1, l); }
    for (const y of [0.1, 2.58, ...(o.bars ?? []), H - 0.05]) f.box('metal', u0, u1, y - 0.04, y + 0.04, d - 0.04, d + 0.09, l);
  });
}
/** Halls round a tower's foot from its four walls: full length behind the two long ones (`long` 0 or 1: which of the first two), between them behind the others. */
export function foyers(k: Kit, fs: Face[], long: 0 | 1, H: number, deep: number, o: Foyer, seed: number, g: { bay?: number; bars?: number[]; col?: RGB; gates?: Record<number, number[]>; dark?: number; mirror?: number; crowd?: number[] } = {}) {
  fs.forEach((f, i) => {
    if (i % 2 === long) foyer(k, f, 0.05, f.len - 0.05, H, 0, deep, { ...o, crowd: g.crowd?.[i] }, seed + i);
    else if (f.len - 2 * deep > 3) foyer(k, f, deep + 0.1, f.len - deep - 0.1, H, 0, deep, { ...o, name: undefined, crowd: g.crowd?.[i] }, seed + i);
    curtain(k, f, 0, f.len, H, 0, { ...g, gates: g.gates?.[i] });
  });
}
/** A birch: a white stem with dark scars, a loose crown. */
export function birch(k: Kit, x: number, z: number, h: number, seed: number) {
  const a = seed * 1.7;
  k.tube('conc', x, z, 0.075, 0, h * 0.75, L(rgb(168, 166, 158)), 8);
  k.detail(() => { for (let i = 0; i < 9; i++) { const y = 0.3 + i * h * 0.075, t = i * 2.1 + a; k.box('conc', x + Math.cos(t) * 0.066, y, z + Math.sin(t) * 0.066, 0.02, 0.035 + (i % 3) * 0.02, 0.045, -t, L(rgb(52, 50, 46)), true); } });
  k.detail(() => { for (let i = 0; i < 9; i++) { const t = i / 9, b = i * 2.4 + a, r = h * (0.03 + 0.062 * Math.sin(0.5 + t * 2.4)); k.shrub(x + Math.cos(b) * r, h * (0.4 + 0.5 * t), z + Math.sin(b) * r, h * (0.1 - 0.03 * t), seed * 20 + i); } });
}
/** Plain rooms behind a side street's glass, one every 8 m or so: a counter and its board, tables, desks or shelves, here and there somebody. */
export function quiet(k: Kit, g: Face, u0: number, u1: number, H: number, kinds: ('eat' | 'desk' | 'shelf')[], seed: number, y0 = 0.06) {
  const n = Math.max(1, Math.round((u1 - u0) / 8)), w = (u1 - u0) / n, deep = 6.4;
  for (let i = 0; i < n; i++) {
    const a = u0 + i * w + 0.05, b = a + w - 0.1, t = kinds[i % kinds.length], q = inside(k, g, y0, 0, seed + i), wall = { eat: rgb(146, 116, 88), desk: rgb(168, 166, 158), shelf: rgb(176, 172, 162) }[t], wood = rgb(120, 92, 66), R = q.R;
    room(k, g, a, b, y0, H, -0.05, deep, { floor: t === 'eat' ? rgb(112, 96, 82) : rgb(132, 132, 128), wall, ceil: t === 'eat' ? rgb(58, 55, 52) : rgb(198, 198, 192), lamps: 'none' });
    k.detail(() => {
      for (const v of [1.2, 3, 4.8]) q.box(a + 0.5, b - 0.5, H - y0 - 0.12, H - y0 - 0.06, v, v + 0.14, rgb(255, 242, 214), 2.6);
      q.box(a + 0.1, b - 0.1, 2.5, 3.5, deep - 0.14, deep - 0.06, shade(wall, 0.55), 0.05);
      if (t === 'eat') {
        q.box(a + w * 0.45, b - 0.3, 0, 1.06, 4.4, 5, wood), q.box(a + w * 0.45 - 0.05, b - 0.25, 1.06, 1.11, 4.34, 5.05, rgb(196, 190, 178)), g.pic('menu', a + w * 0.5, b - 0.5, y0 + 2.54, y0 + 3.34, -deep + 0.16, 0.9, deep), R() < 0.7 && q.who(a + w * 0.7, 5.5);
        for (let j = 0; j < Math.floor(w / 2.5); j++) { const u = a + 1.3 + j * 2.5, v = 1.3 + (j % 2) * 1.5; q.box(u - 0.4, u + 0.4, 0.7, 0.74, v - 0.36, v + 0.36, rgb(170, 136, 98)), q.box(u - 0.04, u + 0.04, 0, 0.7, v - 0.04, v + 0.04, DARK); for (const s of [-0.72, 0.72]) q.box(u + s - 0.2, u + s + 0.2, 0.4, 0.45, v - 0.2, v + 0.2, DARK), q.box(u + s * 1.24 - 0.02, u + s * 1.24 + 0.02, 0, 0.84, v - 0.2, v + 0.2, DARK); if (R() < 0.14) q.who(u - 0.72, v, true, -1.57); }
      } else if (t === 'desk') {
        for (const v of [1.5, 4]) for (let u = a + 0.9; u + 1.5 < b; u += 2.3) { q.box(u, u + 1.5, 0.7, 0.74, v, v + 0.7, rgb(176, 170, 158)), q.box(u, u + 1.5, 0.3, 1.15, v + 0.7, v + 0.73, rgb(104, 114, 120)), q.box(u + 0.45, u + 1, 0.88, 1.2, v + 0.45, v + 0.48, DARK), q.box(u + 0.5, u + 0.96, 0.4, 0.95, v - 0.55, v - 0.45, rgb(50, 54, 60)); }
        if (R() < 0.6) q.who(a + 1.63, 1.1, true, 0), q.box(a + 1.4, a + 1.86, 0.38, 0.44, 0.95, 1.4, rgb(50, 54, 60)), q.box(a + 1.6, a + 1.66, 0, 0.38, 1.1, 1.16, DARK);
        q.box(b - 1.5, b - 0.2, 0, 2, deep - 0.6, deep - 0.15, rgb(150, 152, 150));
      } else {
        shelves(k, g, a + 0.3, b - 0.3, y0 + 0.24, y0 + 2.34, -deep + 0.12, 4, 'g_game', seed + i, rgb(170, 168, 160), 0.25, deep), q.box(b - 2.2, b - 0.5, 0, 1, 1.6, 2.2, rgb(150, 146, 138)), R() < 0.6 && q.who(b - 1.3, 2.7);
        for (let j = 0; j < 2; j++) { const u = a + 0.6 + j * 2.4; q.box(u, u + 1.9, 0.1, 1.3, 2.9, 3.5, rgb(140, 138, 132)); for (let h = 0; h < 3; h++) for (let m = 0; m < 3; m++) q.box(u + 0.08 + m * 0.6, u + 0.62 + m * 0.6, 0.2 + h * 0.4, 0.42 + h * 0.4, 2.8, 2.9, shade([rgb(150, 66, 50), rgb(70, 96, 120), rgb(170, 140, 80)][(h + m) % 3], 0.7 + R() * 0.4)); }
      }
    });
  }
  g.pane(u0, u1, y0, H, 0, 0.1, 1.15);
}
/** A small maple: three stems from one foot, a loose low crown in layers; `col` its bark, the leaves are the shrubs'. */
export function maple(k: Kit, x: number, y: number, z: number, h: number, seed: number, col: RGB) {
  for (let i = 0; i < 3; i++) { const a = seed + i * 2.1, t: V3 = [x + Math.cos(a) * h * 0.2, y + h * 0.62, z + Math.sin(a) * h * 0.2], m: V3 = [x + Math.cos(a) * h * 0.06, y + h * 0.3, z + Math.sin(a) * h * 0.06]; k.bar('conc', [x, y - 0.1, z], m, 0.1, 0.1, L(shade(col, 0.6))), k.bar('conc', m, t, 0.065, 0.065, L(shade(col, 0.6))); }
  for (let i = 0; i < 9; i++) { const a = i * 2.4 + seed, r = h * (0.16 + 0.15 * ((i * 7) % 3) * 0.5); k.shrub(x + Math.cos(a) * r, y + h * (0.46 + 0.05 * (i % 5)), z + Math.sin(a) * r, h * 0.21, seed * 30 + i); }
}
