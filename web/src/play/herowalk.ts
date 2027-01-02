// Walking on what a hand-built place has above the street: its decks, stairs and halls (render/heroes/walk.ts), as surfaces for
// play/climb.ts; its walls are the core's.
import { terrainT } from '../render/terrain';
import { WALK as SEOULSTN } from '../render/heroes/districts/seoulstn/walk';
import { WALK as YONGSAN } from '../render/heroes/districts/yongsan/walk';
import { WALK as STORE } from '../render/heroes/districts/yeouido/walk';
import { WALK as JAMSIL } from '../render/heroes/districts/jamsil/walk';
import type { HeroWalk } from '../render/heroes/walk';
import type { Game } from '../wasm/kta_wasm.js';
import { polySurface, type Climb, type Surface } from './climb';

const WALKS: HeroWalk[] = [SEOULSTN, YONGSAN, STORE, JAMSIL];

export function openHeroes(game: Game) {
  for (const w of WALKS) {
    for (const [x, z] of w.open) game.open_building(x, z);
    game.add_obstacles(new Float32Array(w.walls));
  }
}

/** The wells of their lower floors, for the ground's shader (render/world.ts setGroundHoles). */
export const heroHoles = () => WALKS.flatMap((w) => (w.pits ?? []).map(([cx, cz, yaw, hx, hz]) => ({ cx, cz, yaw, hx, hz })));

const near = (w: HeroWalk, x: number, z: number, m = 0) => x > w.box[0] - m && x < w.box[2] + m && z > w.box[1] - m && z < w.box[3] + m;

export function walkHeroes(climb: Climb) {
  for (const w of WALKS) {
    let all: Surface[] | null = null;
    for (const [cx, cz, yaw, hx, hz] of w.pits ?? []) {
      const c = Math.cos(yaw), s = Math.sin(yaw);
      climb.pits.push((x, z) => Math.abs((x - cx) * c - (z - cz) * s) < hx && Math.abs((x - cx) * s + (z - cz) * c) < hz);
    }
    climb.providers.push((x, z) => {
      if (!near(w, x, z)) return [];
      if (!all) {
        // (made once the land is in: a floor is level, whatever the pavement under it)
        const pad = terrainT(...(w.base as [number, number]));
        all = w.plans.filter((p) => !p.roof).map((p) => polySurface(p.slope ? 'stair' : 'roof', new Float32Array(p.poly.flat()), p.y, { pad, move: p.move, shiny: p.shiny, slope: p.slope && { ox: p.slope.o[0], oz: p.slope.o[1], ux: p.slope.u[0], uz: p.slope.u[1], len: p.slope.len, rise: p.slope.rise } }));
        const u = w.upper ?? [];
        for (let i = 0; i < u.length; i += 7) all.push(polySurface('prop', corners(u, i), u[i + 6], { pad, solid: u[i + 6] - u[i + 5] }));
      }
      return all.filter((s) => x > s.x0 - 3 && x < s.x1 + 3 && z > s.z0 - 3 && z < s.z1 + 3);
    });
  }
}

/** Past the line of a doorway by this much he changes over (both ways: he cannot flicker on it); by more than `FAR` he came another way. */
const PAST = 0.3, FAR = 1.5;
/** Through the doorways between a place's floors and a station's (HeroWalk.doors): before Climb.pre, while he walks. True: he changed over. */
export function heroDoors(game: Game, climb: Climb, pv: Float32Array): boolean {
  const x = pv[0], z = pv[2];
  for (const w of WALKS) {
    if (!w.doors || !near(w, x, z)) continue;
    const under = game.underground(), up = terrainT(...(w.base as [number, number])) - terrainT(x, z);
    for (const { a, b, y0, y } of w.doors) {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], u = (x - a[0]) * t[0] + (z - a[1]) * t[1], d = (z - a[1]) * t[0] - (x - a[0]) * t[1];
      if (u < 0 || u > l || Math.abs(d) > FAR) continue;
      if (under && d < -PAST && Math.abs(pv[1] - y0) < 0.8) {
        const yaw = pv[3], speed = pv[4];
        game.spawn_at(x, z, 0);
        // (the street's own walls down there pushed him: back to where he was)
        game.place_player(x, z, yaw, speed);
        climb.arrive(x, z, y + up);
        return true;
      }
      if (!under && d > PAST && Math.abs(climb.floor - y - up) < 0.8 && game.place_under(x, z, y0)) return true;
    }
  }
  return false;
}

/** E in a lift's car (HeroWalk.lifts): to its other floor. What it says, or null when he stands in none. */
export function heroLift(game: Game, climb: Climb, x: number, z: number): string | null {
  if (game.underground()) return null;
  for (const w of WALKS) {
    if (!w.lifts || !near(w, x, z)) continue;
    const up = terrainT(...(w.base as [number, number])) - terrainT(x, z);
    for (const l of w.lifts) {
      if (Math.hypot(x - l.at[0], z - l.at[1]) > l.r) continue;
      const i = l.y.findIndex((y) => Math.abs(climb.floor - y - up) < 1);
      if (i < 0) continue;
      climb.settle(x, z, l.y[1 - i] + up + 0.5);
      return l.say[i];
    }
  }
  return null;
}

/** The four corners of a box (boxAt's numbers from `i`). */
function corners(b: number[], i: number) {
  const c = Math.cos(b[i + 2]), s = Math.sin(b[i + 2]), o = new Float32Array(8);
  for (const [k, [p, q]] of [[-1, -1], [1, -1], [1, 1], [-1, 1]].entries()) (o[k * 2] = b[i] + p * b[i + 3] * c + q * b[i + 4] * s), (o[k * 2 + 1] = b[i + 1] - p * b[i + 3] * s + q * b[i + 4] * c);
  return o;
}
const inPoly = (p: readonly (readonly number[])[], x: number, z: number) => {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > z !== p[j][1] > z && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) c = !c;
  return c;
};
/** How far along a..b (heights over the pavement at each place, as the player's) a camera sees before a floor or a wall of an upper storey: 0..1. */
export function heroClear(ax: number, ay: number, az: number, bx: number, by: number, bz: number): number {
  let best = 1;
  for (const w of WALKS) {
    if (!near(w, ax, az)) continue;
    const pad = terrainT(...(w.base as [number, number])), y0 = ay + terrainT(ax, az) - pad, y1 = by + terrainT(ax, az) - pad;
    for (const p of w.plans) {
      if (p.slope || p.thin) continue;
      // (a floor: its top from above, its underside half a metre lower from below)
      const y = y0 > p.y ? p.y + 0.1 : p.y - 0.6, t = (y - y0) / (y1 - y0);
      if (t > 0 && t < best && inPoly(p.poly, ax + (bx - ax) * t, az + (bz - az) * t)) best = t;
    }
    const u = w.upper ?? [];
    for (let i = 0; i < u.length; i += 7) {
      const c = Math.cos(u[i + 2]), s = Math.sin(u[i + 2]), px = ax - u[i], pz = az - u[i + 1], dx = bx - ax, dz = bz - az;
      // (in the box's own frame: entering its two slabs and its heights; rails are looked over)
      if (u[i + 6] - u[i + 5] < 1.6) continue;
      const P = [px * c - pz * s, px * s + pz * c, y0], D = [dx * c - dz * s, dx * s + dz * c, y1 - y0], lo = [-u[i + 3], -u[i + 4], u[i + 5]], hi = [u[i + 3], u[i + 4], u[i + 6]];
      let t0 = 0, t1 = best;
      for (let k = 0; k < 3 && t0 < t1; k++) {
        if (Math.abs(D[k]) < 1e-6) { if (P[k] < lo[k] || P[k] > hi[k]) t1 = -1; continue; }
        const a = (lo[k] - P[k]) / D[k], b = (hi[k] - P[k]) / D[k];
        (t0 = Math.max(t0, Math.min(a, b))), (t1 = Math.min(t1, Math.max(a, b)));
      }
      if (t0 > 0 && t0 < t1) best = t0;
    }
  }
  return best;
}
