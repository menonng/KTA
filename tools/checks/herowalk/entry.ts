// The player's own walking (play/climb.ts, play/moves.ts over the core) led along a way through a hand-built place.
import { initSync, Game, GameBoot } from '../../../web/src/wasm/kta_wasm';
import { Climb } from '../../../web/src/play/climb';
import { Moves } from '../../../web/src/play/moves';
import { heroDoors, openHeroes, walkHeroes } from '../../../web/src/play/herowalk';
import { OUTSIDE } from '../../../web/src/render/heroes/places';
import { loadTerrain, setTerrain, terrainForCore } from '../../../web/src/render/terrain';

/** `plans`: the stations that have one, as the game gives them to the core (a doorway leads into their halls). */
export async function open(wasm: BufferSource, tiles: Uint8Array, plans: string) {
  const ex = initSync({ module: wasm }), td = await loadTerrain('terrain'), boot = new GameBoot(tiles, 20261127, 8);
  setTerrain(td!);
  boot.set_land(...terrainForCore(td!));
  const bad = boot.set_stations(plans);
  if (bad) console.warn('station plans left out:', bad);
  while (!boot.step());
  const game: Game = boot.finish();
  game.set_terrain(...terrainForCore(td!));
  game.set_under_enabled(true);
  game.add_obstacles(new Float32Array(OUTSIDE));
  openHeroes(game);
  const moves = new Moves(game), climb = new Climb(game, moves, { free: () => true, cars: () => [], hurt: () => undefined, kill: () => undefined, shift: () => undefined, event: () => undefined }, new Float32Array(0));
  walkHeroes(climb);
  return { ex, game, moves, climb };
}
/** From the first point to the last of `way` (x, z): where he got to, the heights on the way. */
export function walk(S: Awaited<ReturnType<typeof open>>, way: [number, number][]) {
  const { game, climb, moves } = S, pv = () => new Float32Array((S.ex.memory as WebAssembly.Memory).buffer, game.player_ptr(), 6), dt = 1 / 30;
  // (by way of somewhere else: a start less than 8 m from where the last way ended, over or under it, would keep that floor)
  game.place_player(way[0][0] + 60, way[0][1], 0, 0), climb.pre(dt, pv()), game.place_player(way[0][0], way[0][1], 0, 0);
  const log: [number, number, number][] = [];
  for (let k = 1; k < way.length; k++) {
    let t = 0, best = 1e9, since = 0;
    for (; ; t += dt) {
      const p = pv(), dx = way[k][0] - p[0], dz = way[k][1] - p[2], d = Math.hypot(dx, dz);
      if (d < 0.5) break;
      if (d < best - 0.05) (best = d), (since = t);
      // (somebody may stand in the way a while)
      if (t - since > 12) return { stuck: k, at: [+p[0].toFixed(1), +p[2].toFixed(1)], floor: +(game.underground() ? p[1] : climb.floor).toFixed(2), log };
      heroDoors(game, climb, p);
      // (the first second still holds the floor of the way before)
      const was = game.underground() || t < 1 ? NaN : climb.floor;
      climb.pre(dt, p);
      // (a fall: no flight goes down a metre in a step)
      if (!game.underground() && was - climb.floor > 1) return { stuck: k, fell: +(was - climb.floor).toFixed(2), at: [+p[0].toFixed(1), +p[2].toFixed(1)], floor: +climb.floor.toFixed(2), log };
      moves.update(dt, p[4], 0, 0, true, p[3]);
      game.step(dt, 1, dx / d, dz / d);
      climb.post(pv());
    }
    const p = pv();
    log.push([+p[0].toFixed(1), +p[2].toFixed(1), +(game.underground() ? p[1] : climb.floor).toFixed(2)]);
  }
  return { stuck: 0, log };
}
