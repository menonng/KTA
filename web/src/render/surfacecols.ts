// Stations at ground level (kta-core surface_station.rs): the core's table of them, and what
// render/station.ts (solid boxes) and render/surfacestation.ts (drawing) must agree on.
import type { Game } from '../wasm/kta_wasm.js';

export interface SurfaceExit { no: number; foot: number[]; dir: number[]; hw: number; flights: number; run: number; landing: number; way: number[][]; bridge: number }
export interface SurfaceRow {
  name: string;
  at: number[];
  yaw: number;
  /** Concourse floor; its rooms: u0, u1, v0, v1, clear height, inside the gates, a hall (not a passage). */
  yc: number;
  rooms: number[][];
  /** Gate lines: u, v, the way into the paid part (du, dv), width. */
  gates: number[][];
  /** The platforms inside the gates lie between these v. */
  paid: number[];
  /** Lift shafts: u, v, platform floor. */
  lifts: number[][];
  /** The great hall's glass roof lies over these v; its round columns (u, v). */
  vault: number[];
  columns: number[][];
  /** Platforms that are no rectangle. */
  outlines: { y: number; poly: number[][] }[];
  /** line, u, v, half length of each pair of tracks. */
  pairs: number[][];
  /** v0, v1, u0, u1, floor. */
  decks: number[][];
  /** u of the head, v, side it goes down to, floor, half width, escalator, run. */
  flights: number[][];
  exits: SurfaceExit[];
  shut: number[][];
  walls: number[][];
  /** The building's parts: u0, u1, v0, v1, underside. */
  parts: number[][];
}
export const SIDE_EDGE = 3.8, SIDE_HALF_W = 8.6, HIGH = 1.365;

export const surfaceRows = (game: Game): SurfaceRow[] => JSON.parse(game.surface_stations());

/** (u, v) of a row's frame on the map. */
export const onMap = (s: SurfaceRow, u: number, v: number): [number, number] => {
  const sn = Math.sin(s.yaw), c = Math.cos(s.yaw);
  return [s.at[0] + sn * u - c * v, s.at[1] + c * u + sn * v];
};

export interface Platform { v0: number; v1: number; u0: number; u1: number; y: number; poly?: number[][] }
/** The real platforms: the decks and the trains' boxes' sides put together, and the outlines. */
export function platformsOf(s: SurfaceRow): Platform[] {
  const parts: Platform[] = s.decks.map(([v0, v1, u0, u1, y]) => ({ v0, v1, u0, u1, y }));
  for (const [, u, v, l] of s.pairs) {
    parts.push({ v0: v - SIDE_HALF_W, v1: v - SIDE_EDGE, u0: u - l, u1: u + l, y: HIGH });
    parts.push({ v0: v + SIDE_EDGE, v1: v + SIDE_HALF_W, u0: u - l, u1: u + l, y: HIGH });
  }
  const out: Platform[] = [];
  for (const p of parts.sort((a, b) => a.v0 - b.v0)) {
    const q = out[out.length - 1];
    if (q && p.v0 < q.v1 + 0.05 && p.y === q.y) {
      q.v1 = Math.max(q.v1, p.v1);
      q.u0 = Math.min(q.u0, p.u0);
      q.u1 = Math.max(q.u1, p.u1);
    } else out.push({ ...p });
  }
  for (const { y, poly } of s.outlines) {
    const us = poly.map((p) => p[0]), vs = poly.map((p) => p[1]);
    out.push({ u0: Math.min(...us), u1: Math.max(...us), v0: Math.min(...vs), v1: Math.max(...vs), y, poly });
  }
  return out.sort((a, b) => a.v0 - b.v0);
}
/** A platform's edges (v) at u. */
export function edgesAt(p: Platform, u: number): [number, number] {
  if (!p.poly) return [p.v0, p.v1];
  let a = Infinity, b = -Infinity;
  p.poly.forEach((q, i) => {
    const r = p.poly![(i + 1) % p.poly!.length];
    if ((q[0] - u) * (r[0] - u) > 0 || q[0] === r[0]) return;
    const v = q[1] + ((r[1] - q[1]) * (u - q[0])) / (r[0] - q[0]);
    a = Math.min(a, v);
    b = Math.max(b, v);
  });
  return a < b ? [a, b] : [p.v0, p.v1];
}

/** Underside of what lies over the platforms: the concourse's slab and the building's lowest storey. */
export const underside = (s: SurfaceRow) => s.yc - 1.36;
/** From where to where (u) the platforms lie under the building. */
export function coverOf(s: SurfaceRow): [number, number] {
  const over = s.parts.filter((p) => p[4] > 0);
  return [Math.max(Math.min(...over.map((p) => p[0])), -138), Math.min(Math.max(...over.map((p) => p[1])), 194)];
}

export interface Well { u: number; v: number; side: number; y: number; hw: number; esc: boolean; run: number; v0: number; v1: number; u0: number; u1: number; f0: number; f1: number }
/** Head height over the flights. */
export const HEAD = 3;
/** The flights: their wells in the soffit (u0..u1) and what they cover on the way down (f0..f1), v0..v1. */
export function wellsOf(s: SurfaceRow): Well[] {
  return s.flights.map(([u, v, side, y, hw, esc, run]) => {
    const l = ((s.yc + HEAD - underside(s)) / (s.yc - y)) * run, e = u + side * Math.min(l, run), f = u + side * run;
    return { u, v, side, y, hw, esc: !!esc, run, v0: v - hw - (esc ? 1.3 : 0) - 0.12, v1: v + hw + (esc ? 1.25 : 0) + 0.12, u0: Math.min(u, e), u1: Math.max(u, e), f0: Math.min(u, f), f1: Math.max(u, f) };
  });
}
/** Half sizes of a lift shaft along the tracks and across them. */
export const LIFT = [1.2, 1.15];

export interface Column { u: number; v: number; y0: number; y1: number; half: number; kind: 'slab' | 'post' | 'round' | 'lift' | 'desk' }
/** What stands in the way: white square columns under the building, steel posts under a platform's own roof, the hall's round columns, lift shafts. */
export function columnsOf(s: SurfaceRow): Column[] {
  const out: Column[] = [];
  const [c0, c1] = coverOf(s), W = wellsOf(s);
  for (const p of platformsOf(s)) for (let u = Math.ceil((p.u0 + 5) / 12) * 12; u < p.u1 - 4; u += 12) {
    const [a, b] = edgesAt(p, u), v = (a + b) / 2, slab = u > c0 && u < c1;
    // (not on a stair, nor within a walker's way at its foot or a lift's doors)
    if (W.some((w) => u > w.f0 - (w.side < 0 ? 4 : 1) && u < w.f1 + (w.side > 0 ? 4 : 1) && w.v0 < b && w.v1 > a)) continue;
    if (s.lifts.some((l) => Math.abs(l[0] - u) < 3.5 && l[1] > a && l[1] < b)) continue;
    out.push({ u, v, y0: p.y, y1: slab ? underside(s) : p.y + 4.4, half: slab ? 0.4 : 0.14, kind: slab ? 'slab' : 'post' });
  }
  const top = s.yc + s.rooms[0][4];
  for (const [u, v] of s.columns) out.push({ u, v, y0: s.yc, y1: top, half: 0.7, kind: 'round' });
  const desk = deskOf(s);
  if (desk) out.push({ u: desk[0], v: desk[1], y0: s.yc, y1: s.yc + 1.1, half: desk[2] * 0.89, kind: 'desk' });
  for (const [u, v, y] of s.lifts) out.push({ u, v, y0: y, y1: s.yc + 4.2, half: LIFT[0], kind: 'lift' });
  return out;
}

export interface Leg { a: number[]; b: number[]; h: number; stair: boolean }
/** The covered ways in the open: footbridges leg by leg, the passages beyond the building, narrow exit stairs. */
export function legsOf(s: SurfaceRow): Leg[] {
  const out: Leg[] = [];
  for (const x of s.exits) {
    const len = x.flights * x.run + (x.flights - 1) * x.landing, head = [x.foot[0] + x.dir[0] * len, x.foot[1] + x.dir[1] * len];
    if (x.hw < 4) out.push({ a: x.foot, b: head, h: x.hw + 0.3, stair: true });
    x.way.forEach((w, k) => out.push({ a: k ? x.way[k - 1] : head, b: w, h: x.bridge, stair: false }));
  }
  const v0 = s.rooms[0][2];
  for (const r of s.rooms) if (!r[6] && r[2] <= v0 && r[4] < 6) out.push({ a: [r[0], (r[2] + r[3]) / 2], b: [r[1], (r[2] + r[3]) / 2], h: (r[3] - r[2]) / 2, stair: false });
  return out;
}
/** Whether what stands at (x, z), at a concourse's height, belongs to a way in the open (its walls and roof are surfacestation.ts'). */
export function onOpenWay(rows: SurfaceRow[], x: number, z: number): boolean {
  for (const s of rows) {
    const dx = x - s.at[0], dz = z - s.at[1];
    if (Math.abs(dx) > 450 || Math.abs(dz) > 450) continue;
    const sn = Math.sin(s.yaw), c = Math.cos(s.yaw), u = dx * sn + dz * c, v = -dx * c + dz * sn;
    if (v > s.rooms[0][2] + 0.1 && v < s.rooms[0][3]) continue;
    for (const e of legsOf(s)) {
      const l = Math.hypot(e.b[0] - e.a[0], e.b[1] - e.a[1]), t = [(e.b[0] - e.a[0]) / l, (e.b[1] - e.a[1]) / l];
      const q = [u - e.a[0], v - e.a[1]], al = q[0] * t[0] + q[1] * t[1];
      if (al > -e.h - 0.2 && al < l + e.h + 0.2 && Math.abs(q[1] * t[0] - q[0] * t[1]) < e.h + 0.2) return true;
    }
  }
  return false;
}
/** The round information desk in the great hall (u, v, radius), as the guide map draws it. */
export const deskOf = (s: SurfaceRow): number[] | null => (s.name === '용산' ? [-1, 3, 2.2] : null);

/** Whether a point of the concourse's floor or the platforms is inside the gates (`y`: feet). */
export function paidAt(s: SurfaceRow, x: number, y: number, z: number): boolean {
  const dx = x - s.at[0], dz = z - s.at[1];
  if (Math.abs(dx) > 400 || Math.abs(dz) > 400) return false;
  const sn = Math.sin(s.yaw), c = Math.cos(s.yaw), u = dx * sn + dz * c, v = -dx * c + dz * sn;
  if (y > s.yc - 1.2) {
    return y < s.yc + 1.2 && s.rooms.some((r) => r[5] && u > r[0] - 0.05 && u < r[1] + 0.05 && v > r[2] - 0.05 && v < r[3] + 0.05) &&
      s.gates.every((g) => Math.abs((u - g[0]) * g[3] - (v - g[1]) * g[2]) > g[4] / 2 + 0.5 || (u - g[0]) * g[2] + (v - g[1]) * g[3] > 0 || (u - g[0]) * g[2] + (v - g[1]) * g[3] < -8);
  }
  return y > 1.1 && v > s.paid[0] && v < s.paid[1] && Math.abs(u) < 240;
}

/** Whether an overhead line's mast at (x, z) would stand on a platform or in the building over the tracks. */
export function noMast(rows: SurfaceRow[], x: number, z: number): boolean {
  for (const s of rows) {
    const dx = x - s.at[0], dz = z - s.at[1];
    if (Math.abs(dx) > 400 || Math.abs(dz) > 400) continue;
    const sn = Math.sin(s.yaw), c = Math.cos(s.yaw), u = dx * sn + dz * c, v = -dx * c + dz * sn;
    const P = platformsOf(s);
    if (P.some((p) => u > p.u0 - 0.5 && u < p.u1 + 0.5 && v > p.v0 - 0.3 && v < p.v1 + 0.3)) return true;
    const [c0, c1] = coverOf(s);
    if (u > c0 && u < c1 && v > P[0].v0 && v < P[P.length - 1].v1) return true;
  }
  return false;
}
