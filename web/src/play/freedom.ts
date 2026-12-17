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
import type { Stores } from './stores';
import type { Shopping } from './shopping';
import type { StreetCvs } from '../render/storefront';
import type { Walker } from '../render/humans';
import { AlleyBikes } from '../sim/twowheel';

export interface FreedomDeps {
  game: Game;
  moves: Moves;
  play: Play;
  traffic: Traffic;
  busRide: BusRide;
  scene: THREE.Scene;
  camera: THREE.Camera;
  shopping: Shopping;
  /** The convenience stores' fascia signs on the streets (main.ts `cvs`). */
  cvs: readonly StreetCvs[];
  /** Aiming a gun (right mouse, a ranged weapon). */
  aiming: () => boolean;
  /** Breakable glass panes known so far (play/glass.ts list()). */
  panes: () => { key: string; broken: boolean; x: number; y: number; z: number; hw: number }[];
  /** The car layer's parked list (two-wheelers join it). */
  cars: ConstructorParameters<typeof AlleyBikes>[1];
  toast: (text: string, ms?: number) => void;
  sound: (name: string, vol?: number) => void;
  /** Something else has the player (a train ride, a black market, a shop's panel). */
  busy: () => boolean;
  /** A long fall came down (m): true when the ragdoll took it over (play/tumble.ts). */
  fall?: (drop: number) => boolean;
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
      fall: (drop) => d.fall?.(drop) ?? false,
    },
    new Float32Array(game.parked_cars()),
  );
  // The roofs' stairs and furniture: loaded a few seconds in (nothing of it on the first screen).
  let roofs: Rooftops | null = null;
  // The street stores (play/stores.ts, render/storefront.ts): likewise.
  let stores: Stores | null = null;
  // Bikes and scooters left in the narrow streets (sim/twowheel.ts).
  const bikes = new AlleyBikes(game, d.cars);
  let t = 0, loading = false, loadingStores = false;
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
      if (!loadingStores && t > 6 && d.cvs.length) {
        loadingStores = true;
        void import('./stores').then(
          (m) => (stores = new m.Stores({ game, scene: d.scene, play, shopping: d.shopping, climb, list: d.cvs, aiming: d.aiming, panes: d.panes, toast: d.toast, sound: d.sound })),
        );
      }
      roofs?.update(dt, pv[0], pv[2]);
      if (t > 4) bikes.update(pv[0], pv[2]);
      // thrown off a two-wheeler by last frame's crash
      if (play.thrown) {
        if (play.driving) play.throwOff();
        else play.thrown = 0;
      }
      climb.pre(dt, pv);
      stores?.update(dt, pv, d.camera);
      busRide.above = climb.feet > 2.4;
    },
    /** After the core step. */
    post(_dt: number, pv: Float32Array) {
      climb.post(pv);
    },
    /** E on foot: a street store's counter (false: not at one). */
    interact: () => stores?.interact() ?? false,
    /** The street stores' clerks, for the people layer. */
    walkers: (): Walker[] => stores?.walkers(at[0], at[1]) ?? [],
    /** The camera kept inside a street store's room (distance from the target to the camera). */
    cameraClamp: (cam: THREE.Vector3, target: THREE.Vector3) => stores?.cameraClamp(cam, target) ?? Infinity,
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
      store: {
        near: () => stores?.near(at[0], at[1]) ?? [],
        /** Every store sign on the map (nearest first). */
        signs: () => d.cvs.map((c, i) => ({ i, x: Math.round(c.x), z: Math.round(c.z), name: c.name ?? '', dist: Math.round(Math.hypot(c.x - at[0], c.z - at[1])) })).sort((a, b) => a.dist - b.dist),
        enter: (k: number) => stores?.enter(k) ?? null,
        rob: () => stores?.rob() ?? false,
        state: () => stores?.state() ?? null,
        get stores() {
          return stores;
        },
      },
      bike: {
        near: () => bikes.near(at[0], at[1]),
        /** Debug: onto two-wheeler i of near() (stood beside it, then F). */
        mount: (i: number) => {
          const c = d.cars.parkedCars[i];
          if (!c || c.t < 10) return false;
          game.place_player(c.x + Math.cos(c.yaw) * 0.6, c.z - Math.sin(c.yaw) * 0.6, c.yaw, 0);
          play.use(c.x + Math.cos(c.yaw) * 0.6, c.z - Math.sin(c.yaw) * 0.6, new Float32Array(0));
          return true;
        },
        stats: () => bikes.stats,
        bikes,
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
