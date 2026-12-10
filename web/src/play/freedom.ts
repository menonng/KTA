// Freedom of movement wired into the game in one place (main.ts calls only these hooks):
// climbing and standing on things (play/climb.ts), the roofs one can go up onto
// (render/rooftops.ts), the street shops one walks into (play/stores.ts) and the bikes and
// scooters one rides (sim/twowheel.ts). Each part loads when first needed.
import type * as THREE from 'three';
import type { Game } from '../wasm/kta_wasm.js';
import type { Moves } from './moves';
import type { Play } from './play';
import type { CarInst, Traffic } from '../render/traffic';
import type { BusRide } from '../sim/busride';
import { Climb } from './climb';
import type { Rooftops } from '../render/rooftops';

export interface FreedomDeps {
  game: Game;
  moves: Moves;
  play: Play;
  traffic: Traffic;
  busRide: BusRide;
  scene: THREE.Scene;
  /** Something else has the player (a train ride, a black market, a shop's panel). */
  busy: () => boolean;
}

export function freedom(d: FreedomDeps) {
  const { game, moves, play, traffic, busRide } = d;
  const free = () => !play.driving && !play.boarding && play.state === 'play' && play.stunT <= 0 && !busRide.aboard && busRide.seat < 0 && !d.busy();
  const climb = new Climb(
    game,
    moves,
    {
      free,
      cars: () => traffic.cars,
      hurt: (n) => play.jolt(n, 0, 0),
      kill: () => play.execute(),
      shift: (dy) => busRide.shift(dy),
      event: (k) => moves.events.push(k),
    },
    new Float32Array(game.parked_cars()),
  );
  // The roofs' stairs and furniture: loaded a few seconds in (nothing of it on the first screen).
  let roofs: Rooftops | null = null;
  let t = 0, loading = false;
  const at = [0, 0];
  return {
    climb,
    get roofs() {
      return roofs;
    },
    /** Before the jump layer and the core step. */
    pre(dt: number, pv: Float32Array) {
      t += dt;
      at[0] = pv[0];
      at[1] = pv[2];
      if (!loading && t > 5) {
        loading = true;
        void import('../render/rooftops').then((m) => (roofs = new m.Rooftops(d.scene, game, climb)));
      }
      roofs?.update(dt, pv[0], pv[2]);
      climb.pre(dt, pv);
      busRide.above = climb.feet > 2.4;
    },
    /** After the core step. */
    post(_dt: number, pv: Float32Array) {
      climb.post(pv);
    },
    /** A street vehicle the player is above (or climbing onto): not solid to him. */
    above: (c: CarInst) => climb.above(c),
    /** Height of the player's feet above the pavement (what the station's stair wells are seen from). */
    get up() {
      return climb.feet;
    },
    api: {
      climb: {
        surfaces: () => climb.surfaces().map((s) => ({ kind: s.kind, top: +s.top.toFixed(2), x: +((s.x0 + s.x1) / 2).toFixed(1), z: +((s.z0 + s.z1) / 2).toFixed(1), w: +(s.x1 - s.x0).toFixed(1), d: +(s.z1 - s.z0).toFixed(1), tag: s.tag ?? null })),
        state: () => climb.state(),
        put: (x: number, z: number) => climb.put(x, z),
        climb,
      },
      roof: {
        near: () => roofs?.near(at[0], at[1]) ?? [],
        goto: (i: number) => {
          const s = roofs?.sites[i];
          if (!s) return null;
          climb.put(s.foot.x, s.foot.z);
          return { foot: s.foot, head: s.head, top: s.top, floors: s.floors };
        },
        get roofs() {
          return roofs;
        },
      },
    },
  };
}

export type Freedom = ReturnType<typeof freedom>;
