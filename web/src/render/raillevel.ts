// The rail level of the metro's track in the open, from the core's railway table (Game.rail_tracks:
// kta_core::raillevel lays a viaduct on its own grade over the land's bumps), and of its bridges
// over the Han between the viaducts on the banks, which the table leaves out (the core's
// `river_spans`): what the trains run on (sim/metroroute.ts) and the river's rail decks stand at
// (render/hanriver.ts).

import { terrainT } from './terrain';

const SUBWAY = 3;
const BRIDGE = 1;
const C = 32;

interface End {
  x: number;
  y: number;
  z: number;
  /** Heading out of the track. */
  dx: number;
  dz: number;
}

/** A bridge from bank to bank: ends (x, y, z) with y the rail level. */
export interface RailSpan {
  a: End;
  b: End;
}

export class RailLevels {
  /** ax, ay, az, bx, by, bz per segment. */
  private seg: number[] = [];
  private grid = new Map<number, number[]>();
  readonly spans: RailSpan[] = [];

  constructor(t: Float32Array) {
    const uses = new Map<string, number>();
    const key = (x: number, z: number) => `${Math.round(x * 2)},${Math.round(z * 2)}`;
    const ends: End[] = [];
    for (let i = 0; i < t.length; ) {
      const [kind, flags, n, ns] = [t[i], t[i + 3], t[i + 4] | 0, t[i + 5] | 0];
      const o = i + 6;
      i = o + n * 4 + ns * 3;
      if (kind !== SUBWAY || n < 2) continue;
      for (let k = 0; k < n; k++) {
        const a = o + k * 4;
        const q = key(t[a], t[a + 2]);
        uses.set(q, (uses.get(q) ?? 0) + 1);
        if (k) this.add(t[a - 4], t[a - 3], t[a - 2], t[a], t[a + 1], t[a + 2]);
      }
      if (!(flags & BRIDGE)) continue;
      for (const [a, b] of [[o + 4, o], [o + (n - 2) * 4, o + (n - 1) * 4]]) {
        const dx = t[b] - t[a], dz = t[b + 2] - t[a + 2], l = Math.hypot(dx, dz) || 1;
        ends.push({ x: t[b], y: t[b + 1], z: t[b + 2], dx: dx / l, dz: dz / l });
      }
    }
    // the loose end straight across the water from each
    const loose = ends.filter((e) => uses.get(key(e.x, e.z)) === 1);
    const used = new Set<End>();
    for (const a of loose) {
      if (used.has(a)) continue;
      let best: End | null = null, off = Infinity;
      for (const b of loose) {
        if (b === a || used.has(b)) continue;
        const l = Math.hypot(b.x - a.x, b.z - a.z);
        if (l < 200 || l >= 2000) continue;
        const ca = (a.dx * (b.x - a.x) + a.dz * (b.z - a.z)) / l, cb = -(b.dx * (b.x - a.x) + b.dz * (b.z - a.z)) / l;
        if (ca > 0.94 && cb > 0.94 && 2 - ca - cb < off) (off = 2 - ca - cb), (best = b);
      }
      if (!best) continue;
      used.add(a).add(best);
      this.spans.push({ a, b: best });
    }
  }

  private add(ax: number, ay: number, az: number, bx: number, by: number, bz: number) {
    const id = this.seg.length;
    this.seg.push(ax, ay, az, bx, by, bz);
    const c = (v: number) => Math.floor(v / C);
    for (let i = c(Math.min(ax, bx) - 4); i <= c(Math.max(ax, bx) + 4); i++)
      for (let j = c(Math.min(az, bz) - 4); j <= c(Math.max(az, bz) + 4); j++) {
        const k = i * 65536 + j;
        const l = this.grid.get(k);
        if (l) l.push(id);
        else this.grid.set(k, [id]);
      }
  }

  /** Rail level (m over the street) of the track within `r` m (4 at most) of (x, z) running along
   *  (dx, dz), NaN where there is none. */
  at(x: number, z: number, dx: number, dz: number, r = 2.5): number {
    let y = NaN, best = r;
    for (const i of this.grid.get(Math.floor(x / C) * 65536 + Math.floor(z / C)) ?? []) {
      const S = this.seg;
      const ex = S[i + 3] - S[i], ez = S[i + 5] - S[i + 2], l2 = ex * ex + ez * ez || 1;
      if (Math.abs(ex * dx + ez * dz) < 0.94 * Math.sqrt(l2)) continue;
      const u = Math.max(0, Math.min(1, ((x - S[i]) * ex + (z - S[i + 2]) * ez) / l2));
      const d = Math.hypot(x - S[i] - ex * u, z - S[i + 2] - ez * u);
      if (d < best) (best = d), (y = S[i + 1] + (S[i + 4] - S[i + 1]) * u);
    }
    return Number.isNaN(y) ? this.over(x, z) : y;
  }

  /** Rail level (over the street plane) on a bridge over the Han at (x, z) (within `r` m of the
   *  straight line across), else NaN: straight from bank to bank as it is seen, whatever the land
   *  under it does (a road deck beside it lifts the field over the river). */
  over(x: number, z: number, r = 12): number {
    for (const { a, b } of this.spans) {
      const ex = b.x - a.x, ez = b.z - a.z, l2 = ex * ex + ez * ez;
      const u = ((x - a.x) * ex + (z - a.z) * ez) / l2;
      if (u < 0 || u > 1 || Math.abs((x - a.x) * ez - (z - a.z) * ex) > r * Math.sqrt(l2)) continue;
      const ya = a.y + terrainT(a.x, a.z), yb = b.y + terrainT(b.x, b.z);
      return ya + (yb - ya) * u - terrainT(x, z);
    }
    return NaN;
  }
}
