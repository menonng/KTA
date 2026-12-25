// The outside of a planned ground-level station's passages in the air (a footbridge, a gallery along
// the front) where no block of the building holds them: side walls, roof, underside and piers round
// the floor's outline. What is inside is stationshape.ts'. The thickness of deck and roof and the
// spacing of the piers are estimates.
import type { SurfacePlan } from './surfaceplan';

type P2 = [number, number];
type Floor = SurfacePlan['floors'][number];
/** Deck under the floor, roof over the ceiling, the wall's face outside the outline (m). */
const DECK = 0.75, ROOF = 0.35, OUT = 0.14;
const PITCH = 24, PIER = 0.55;

const inPoly = (P: P2[], x: number, z: number) => {
  let on = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > z !== P[j][1] > z && x < ((P[j][0] - P[i][0]) * (z - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) on = !on;
  return on;
};
const segDist = (x: number, z: number, a: P2, b: P2) => {
  const d = [b[0] - a[0], b[1] - a[1]], t = Math.max(0, Math.min(1, ((x - a[0]) * d[0] + (z - a[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2 || 1)));
  return Math.hypot(a[0] + d[0] * t - x, a[1] + d[1] * t - z);
};
/** Height of the floor at (x, z). */
const at = (f: Floor, x: number, z: number) => {
  if (!f.grade) return f.y;
  const [a, b] = f.grade, d = [b[0] - a[0], b[1] - a[1]], t = Math.max(0, Math.min(1, ((x - a[0]) * d[0] + (z - a[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2 || 1)));
  return a[2] + (b[2] - a[2]) * t;
};

/** The passages that hang outside every block. */
export function skyways(p: SurfacePlan): Floor[] {
  const blocks = (p.surface.building?.parts ?? []).filter((q) => q.under > 0);
  return p.floors.filter((f) => {
    if (f.open || f.role !== 'passage' || f.y < 3) return false;
    const n = f.outline.length, out = f.outline.filter((a, i) => { const b = f.outline[(i + 1) % n], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; return !blocks.some((q) => inPoly(q.poly, m[0], m[1]) || inPoly(q.poly, a[0], a[1])); }).length;
    return out * 2 >= n;
  });
}

/** Where its piers stand: x, z, yaw, half sizes, height each (as Game.add_obstacles takes boxes). */
export function pierBoxes(p: SurfacePlan, f: Floor, roads: Float32Array): number[] {
  // (along the two longest edges' middle line)
  const n = f.outline.length, E = f.outline.map((a, i) => ({ a, b: f.outline[(i + 1) % n], l: Math.hypot(f.outline[(i + 1) % n][0] - a[0], f.outline[(i + 1) % n][1] - a[1]) })).sort((s, t) => t.l - s.l);
  const [s, t] = E, a: P2 = [(s.a[0] + t.b[0]) / 2, (s.a[1] + t.b[1]) / 2], b: P2 = [(s.b[0] + t.a[0]) / 2, (s.b[1] + t.a[1]) / 2], L = Math.hypot(b[0] - a[0], b[1] - a[1]), yaw = Math.atan2(b[0] - a[0], b[1] - a[1]), out: number[] = [];
  const free = (x: number, z: number) => {
    if (p.floors.some((q) => q.open && (inPoly(q.outline, x, z) || q.outline.some((c, i) => segDist(x, z, c, q.outline[(i + 1) % q.outline.length]) < 4)))) return false;
    if (p.stairs.some((q) => q.path.some((c, i) => i > 0 && segDist(x, z, [c[0], c[1]], [q.path[i - 1][0], q.path[i - 1][1]]) < q.w / 2 + 1))) return false;
    for (let i = 0; i < roads.length; ) {
      const w = roads[i + 1], k = roads[i + 2];
      for (let j = 0; j + 1 < k; j++) if (segDist(x, z, [roads[i + 3 + j * 2], roads[i + 4 + j * 2]], [roads[i + 5 + j * 2], roads[i + 6 + j * 2]]) < w / 2 + 1.2) return false;
      i += 3 + k * 2;
    }
    return true;
  };
  const k = Math.max(1, Math.round(L / PITCH));
  for (let i = 0; i < k; i++) {
    // (moved along by up to a third of the span to stand clear of what passes under)
    for (const o of [0, 2, -2, 4, -4, 6, -6, 8, -8]) {
      const u = (L * (i + 0.5)) / k + o, x = a[0] + ((b[0] - a[0]) * u) / L, z = a[1] + ((b[1] - a[1]) * u) / L;
      if (u < 1 || u > L - 1 || !free(x, z)) continue;
      out.push(x, z, yaw, PIER, PIER, at(f, x, z) - DECK);
      break;
    }
  }
  return out;
}

export interface SkyDraw {
  /** Upright strip a -> b, its own heights at each end. */
  strip(k: 'wall' | 'edge', a: P2, b: P2, a0: number, b0: number, a1: number, b1: number): void;
  /** Level or sloping sheet over the outline; `up`: seen from above. */
  lid(k: 'roof' | 'soffit', ring: P2[], y: (x: number, z: number) => number, up: boolean): void;
  box(x: number, z: number, yaw: number, y0: number, y1: number, hx: number, hz: number): void;
}

export function drawSkyway(p: SurfacePlan, f: Floor, piers: number[], D: SkyDraw) {
  const O = f.outline, n = O.length, sg = Math.sign(O.reduce((s, a, i) => { const b = O[(i + 1) % n]; return s + a[0] * b[1] - b[0] * a[1]; }, 0));
  const halls = p.floors.filter((q) => q !== f && !q.open && Math.abs(q.y - f.y) < 3);
  const top = (x: number, z: number) => at(f, x, z) + f.clear + ROOF, low = (x: number, z: number) => at(f, x, z) - DECK;
  O.forEach((a, i) => {
    const b = O[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (l < 0.05) return;
    // e along the edge, m away from the floor
    const e: P2 = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], m: P2 = [e[1] * sg, -e[0] * sg], N = Math.ceil(l / 0.5);
    const q = (u: number, o = OUT): P2 => [a[0] + e[0] * u + m[0] * o, a[1] + e[1] * u + m[1] * o];
    // 0: another hall goes on; 1: a way out (deck and roof only); 2: wall
    const kind = (k: number) => {
      const u = ((k + 0.5) * l) / N, c = q(u, 0.6), d = q(u, 0);
      if (halls.some((h) => inPoly(h.outline, c[0], c[1]))) return 0;
      return p.exits.some((x) => Math.hypot(x.path[0][0] - d[0], x.path[0][1] - d[1]) < x.w / 2 + 0.1 && Math.abs(x.path[0][2] - at(f, d[0], d[1])) < 0.6) ? 1 : 2;
    };
    for (let k = 1, s = 0, c = kind(0); k <= N; k++) {
      const t = k < N ? kind(k) : -1;
      if (t === c) continue;
      if (c) {
        const [g, h] = [q((s * l) / N - (s ? 0 : OUT)), q((k * l) / N + (k < N ? 0 : OUT))], y = (o: number) => [at(f, g[0], g[1]) + o, at(f, h[0], h[1]) + o] as const;
        const [d0, d1] = y(-DECK), [e0, e1] = y(0.02), [r0, r1] = y(f.clear), [t0, t1] = y(f.clear + ROOF);
        D.strip('edge', g, h, d0, d1, e0, e1);
        if (c === 2) D.strip('wall', g, h, e0, e1, r0, r1);
        D.strip('edge', g, h, r0, r1, t0, t1);
      }
      [s, c] = [k, t];
    }
  });
  // (a little wider than the floor, to the walls' outer face)
  const wide = O.map((c, i): P2 => {
    const a = O[(i + n - 1) % n], b = O[(i + 1) % n], la = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, lb = Math.hypot(b[0] - c[0], b[1] - c[1]) || 1;
    const m = [((c[1] - a[1]) / la) * sg, (-(c[0] - a[0]) / la) * sg], w = [((b[1] - c[1]) / lb) * sg, (-(b[0] - c[0]) / lb) * sg], k = OUT / Math.max(0.4, 1 + m[0] * w[0] + m[1] * w[1]);
    return [c[0] + (m[0] + w[0]) * k, c[1] + (m[1] + w[1]) * k];
  });
  D.lid('roof', wide, top, true);
  D.lid('soffit', wide, low, false);
  for (let i = 0; i < piers.length; i += 6) D.box(piers[i], piers[i + 1], piers[i + 2], 0, piers[i + 5] + 0.02, piers[i + 3], piers[i + 4]);
}
