// Stations at ground level (kta-core surface_station.rs): the core's table of them, and what
// render/station.ts (solid boxes) and render/surfacestation.ts (drawing) must agree on.
import type { Game } from '../wasm/kta_wasm.js';

export interface SurfaceExit { no: number; foot: number[]; dir: number[]; hw: number; flights: number; run: number; landing: number; way: number[][]; bridge: number }
export interface SurfaceRow {
  name: string;
  at: number[];
  yaw: number;
  /** Concourse floor and clear height; its middle and half width along the tracks (u), its ends (v). */
  yc: number;
  clear: number;
  hall: number[];
  gates: number[];
  /** line, u, v, half length of each pair of tracks. */
  pairs: number[][];
  /** v0, v1, u0, u1, floor. */
  decks: number[][];
  /** v, side, floor, half width, escalator, run. */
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

export interface Platform { v0: number; v1: number; u0: number; u1: number; y: number }
/** The real platforms: the decks and the trains' boxes' sides put together. */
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
  return out;
}

/** The part of the building over the tracks at u, if any (its underside). */
export const slabAt = (s: SurfaceRow, u: number) => s.parts.find((p) => p[4] > 0 && u > p[0] && u < p[1] && (p[0] > -140 || u > -138) && (p[1] < 195 || u < 194));

export interface Column { u: number; v: number; y0: number; y1: number; half: number; slab: boolean }
/** The columns on the platforms: white square ones under the building, steel posts under a canopy. */
export function columnsOf(s: SurfaceRow): Column[] {
  const out: Column[] = [];
  const [hu, hx] = s.hall;
  for (const p of platformsOf(s)) {
    const v = (p.v0 + p.v1) / 2;
    for (let u = Math.ceil((p.u0 + 5) / 12) * 12; u < p.u1 - 4; u += 12) {
      const near = Math.abs(u - hu);
      if (near > hx - 3 && near < hx + 16) continue; // the stairs
      const part = slabAt(s, u) ?? (near <= hx - 3 ? [0, 0, 0, 0, s.yc - 1.1] : null);
      out.push({ u, v, y0: p.y, y1: part ? part[4] : p.y + 4.4, half: part ? 0.4 : 0.14, slab: !!part });
    }
  }
  return out;
}

/** Whether an overhead line's mast at (x, z) would stand on a platform or in the building over the tracks. */
export function noMast(rows: SurfaceRow[], x: number, z: number): boolean {
  for (const s of rows) {
    const dx = x - s.at[0], dz = z - s.at[1];
    if (Math.abs(dx) > 400 || Math.abs(dz) > 400) continue;
    const sn = Math.sin(s.yaw), c = Math.cos(s.yaw), u = dx * sn + dz * c, v = -dx * c + dz * sn;
    const P = platformsOf(s);
    if (P.some((p) => u > p.u0 - 0.5 && u < p.u1 + 0.5 && v > p.v0 - 0.3 && v < p.v1 + 0.3)) return true;
    if (slabAt(s, u) && v > P[0].v0 && v < P[P.length - 1].v1) return true;
  }
  return false;
}
