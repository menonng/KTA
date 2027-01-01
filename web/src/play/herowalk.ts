// Walking on what a hand-built place has above the street: its decks, stairs and halls (render/heroes/walk.ts), as surfaces for
// play/climb.ts; its walls are the core's.
import { terrainT } from '../render/terrain';
import { WALK as SEOULSTN } from '../render/heroes/districts/seoulstn/walk';
import type { HeroWalk } from '../render/heroes/walk';
import type { Game } from '../wasm/kta_wasm.js';
import { polySurface, type Climb, type Surface } from './climb';

const WALKS: HeroWalk[] = [SEOULSTN];

export function openHeroes(game: Game) {
  for (const w of WALKS) {
    for (const [x, z] of w.open) game.open_building(x, z);
    game.add_obstacles(new Float32Array(w.walls));
  }
}

export function walkHeroes(climb: Climb) {
  for (const w of WALKS) {
    let all: Surface[] | null = null;
    const [x0, z0, x1, z1] = w.box;
    climb.providers.push((x, z) => {
      if (x < x0 || x > x1 || z < z0 || z > z1) return [];
      // (made once the land is in: a floor is level, whatever the pavement under it)
      all ??= w.plans.map((p) => polySurface(p.slope ? 'stair' : 'roof', new Float32Array(p.poly.flat()), p.y, { pad: terrainT(...(w.base as [number, number])), slope: p.slope && { ox: p.slope.o[0], oz: p.slope.o[1], ux: p.slope.u[0], uz: p.slope.u[1], len: p.slope.len, rise: p.slope.rise } }));
      return all.filter((s) => x > s.x0 - 3 && x < s.x1 + 3 && z > s.z0 - 3 && z < s.z1 + 3);
    });
  }
}
