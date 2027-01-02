// Freedom of movement wired into the game in one place (main.ts calls only these hooks):
// climbing and standing on things (play/climb.ts), the roofs one can go up onto
// (render/rooftops.ts), the street shops one walks into (play/stores.ts: the convenience stores,
// play/walkin.ts: every other trade), the tall buildings' lifts to their roofs (play/towers.ts),
// the BASE canopy off them (play/chute.ts) and the bikes and scooters one rides
// (sim/twowheel.ts). Each part loads when first needed.
import { SURVEYED } from '../render/fronts/data';
import type * as THREE from 'three';
import type { Game } from '../wasm/kta_wasm.js';
import type { Moves } from './moves';
import type { Play } from './play';
import type { CarInst, Traffic } from '../render/traffic';
import type { BusRide } from '../sim/busride';
import { Climb } from './climb';
import { heroLift } from './herowalk';
import type { Rooftops } from '../render/rooftops';
import type { Stores } from './stores';
import type { Shopping } from './shopping';
import type { StreetCvs } from '../render/storefront';
import type { Walker } from '../render/humans';
import { AQ } from '../render/aqsite';
import { AlleyBikes } from '../sim/twowheel';
import { WallGaps } from './gaps';
import type { ShopSign, Walkin } from './walkin';
import type { Towers } from './towers';
import type { Mall } from './mall';
import type { Chute } from './chute';
import type { Piloti } from '../render/piloti';
import type { Passages } from '../render/passages';
import type { DayType } from '../sim/regions';
import { GOODS, won } from './goods';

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
  /** The ground-floor shops with their hours (main.ts `shops`): play/walkin.ts. */
  shops?: readonly ShopSign[];
  /** A sign's text (the atlas). */
  signText?: (label: number) => string;
  /** The game's hour and the kinds of day (sim/hours.ts). */
  clock?: () => { hour: number; today: DayType; yesterday: DayType };
  /** The movement keys held (platform/input.ts BIT): steering the canopy. */
  bits?: () => number;
  /** ?prof: time the part just done under this name. */
  prof?: (name: string) => void;
}

/** The canopy at the black market: dearer than the outdoor shop (cash, no questions). */
const BM_CHUTE = 240000;
/** `?nomall`: 애겸타워 stays shut (compare). */
const NO_MALL = typeof location !== 'undefined' && new URLSearchParams(location.search).has('nomall');
/** `?eager`: the street stores' layer at once, not 6 s in (tests under the software renderer). */
/** `?nopassages`: the streets through buildings stay bare inside (compare). */
const NO_PASSAGES = typeof location !== 'undefined' && new URLSearchParams(location.search).has('nopassages');
/** `?nopiloti`: the piloti car parks stay painted (compare). */
const NO_PILOTI = typeof location !== 'undefined' && new URLSearchParams(location.search).has('nopiloti');
const EAGER = typeof location !== 'undefined' && new URLSearchParams(location.search).has('eager');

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
  // The doorways in the core's walls: the stores', the shops', the lobbies' (play/gaps.ts).
  const gaps = new WallGaps(game);
  // Every other shop, the tall buildings' lifts, the canopy: a little later still.
  let walkin: Walkin | null = null;
  /** A hand-built place's lift (play/herowalk.ts). */
  const lift = () => { const say = heroLift(game, climb, at[0], at[1]); if (say) d.toast(say, 2200), d.sound('psd_open', 0.35); return !!say; };
  let towers: Towers | null = null;
  // The mall inside 애겸타워 (render/aqmall.ts): loaded when he comes near it.
  let mall: Mall | null = null, loadingMall = false;
  let chute: Chute | null = null;
  // The villas' piloti car parks near the player, built in 3D (render/piloti.ts).
  let piloti: Piloti | null = null;
  // The insides of the streets that run through buildings (render/passages.ts).
  let passages: Passages | null = null, loadingPassages = NO_PASSAGES;
  const bag = d.shopping.bag;
  let t = 0, loading = false, loadingStores = false, loadingMore = false;
  const at = [0, 0];
  return {
    climb,
    gaps,
    bikes,
    get roofs() {
      return roofs;
    },
    /** Before the jump layer and the core step. */
    pre(dt: number, pv: Float32Array) {
      t += dt;
      at[0] = pv[0];
      at[1] = pv[2];
      if (!loadingPassages && t > 1) {
        loadingPassages = true;
        void import('../render/passages').then((m) => (passages = new m.Passages(game, d.scene, climb)));
      }
      if (!loading && t > 5) {
        loading = true;
        void import('../render/rooftops').then((m) => (roofs = new m.Rooftops(d.scene, game, climb)));
      }
      if (!loadingStores && (t > 6 || EAGER) && d.cvs.length) {
        loadingStores = true;
        void import('./stores').then(
          (m) => (stores = new m.Stores({ game, scene: d.scene, play, shopping: d.shopping, climb, list: d.cvs, aiming: d.aiming, panes: d.panes, toast: d.toast, sound: d.sound, gaps: (g) => gaps.set('cvs', g) })),
        );
      }
      if (!loadingMore && t > 7) {
        loadingMore = true;
        if (!NO_PILOTI)
          void import('../render/piloti').then(
            (m) => (piloti = new m.Piloti({ game, scene: d.scene, cars: d.cars, gaps: (g) => gaps.set('piloti', g), taken: (x, z, r) => SURVEYED.near(x, z, r * 0.6) || (walkin?.blocks(x, z, r) ?? false) || (towers?.blocks(x, z, r) ?? false) })),
          );
        void import('./chute').then(
          (m) =>
            (chute = new m.Chute({
              game, scene: d.scene, moves, climb, free,
              have: () => bag.count('parachute'),
              take: () => bag.take('parachute'),
              bits: () => d.bits?.() ?? 0,
              toast: d.toast, sound: d.sound,
            })),
        );
        void import('./towers').then(
          (m) =>
            (towers = new m.Towers({
              game, scene: d.scene, climb, free,
              signs: () => d.shops?.map((s) => s.g) ?? [],
              taken: (x, z, r) => SURVEYED.near(x, z, r * 0.6) || (walkin?.blocks(x, z, r) ?? false) || (piloti?.blocks(x, z, r) ?? false),
              gaps: (g) => gaps.set('tower', g),
              toast: d.toast, sound: d.sound,
              hour: () => d.clock?.().hour ?? 13,
            })),
        );
        if (d.shops?.length && d.clock)
          void import('./walkin').then(
            (m) =>
              (walkin = new m.Walkin({
                game, scene: d.scene, play, shopping: d.shopping, climb,
                list: d.shops!, text: d.signText ?? (() => ''), cvs: d.cvs, clock: d.clock!,
                aiming: d.aiming, panes: d.panes,
                gaps: (g) => gaps.set('shop', g),
                taken: (x, z, r) => SURVEYED.near(x, z, 0.5) || (towers?.blocks(x, z, r) ?? false) || (piloti?.blocks(x, z, r) ?? false),
                toast: d.toast, sound: d.sound,
              })),
          );
      }
      if (!loadingMall && t > 7 && !NO_MALL && Math.hypot(pv[0] - AQ.x, pv[2] - AQ.z) < 190) {
        loadingMall = true;
        void import('./mall').then((m) => (mall = new m.Mall({ game, scene: d.scene, climb, free, hour: () => d.clock?.().hour ?? 13, toast: d.toast, sound: d.sound })));
      }
      const P = d.prof ?? (() => undefined);
      P('pre.free.load');
      roofs?.update(dt, pv[0], pv[2]);
      P('pre.free.roofs');
      if (t > 4) bikes.update(pv[0], pv[2]);
      P('pre.free.bikes');
      // thrown off a two-wheeler by last frame's crash
      if (play.thrown) {
        if (play.driving) play.throwOff();
        else play.thrown = 0;
      }
      chute?.update(dt, pv);
      towers?.update(dt, pv, d.camera);
      P('pre.free.towers');
      mall?.update(dt, pv, d.camera);
      P('pre.free.mall');
      climb.pre(dt, pv);
      P('pre.free.climb');
      stores?.update(dt, pv, d.camera);
      P('pre.free.stores');
      walkin?.update(dt, pv, d.camera);
      P('pre.free.walkin');
      if (piloti || passages) {
        const h = d.clock?.().hour ?? 13;
        const night = h < 6 || h > 19.5 ? 1 : h < 7 || h > 18 ? 0.5 : 0;
        piloti?.update(dt, pv[0], pv[2], night);
        passages?.update(night);
      }
      P('pre.free.piloti');
      gaps.tick(dt);
      busRide.above = climb.feet > 2.4;
    },
    /** After the core step. */
    post(_dt: number, pv: Float32Array) {
      climb.post(pv);
    },
    /** E on foot: the canopy in the air, a lift, a seat or a shop's counter (false: none here). */
    interact: () => chute?.deploy() || lift() || towers?.interact(at[0], at[1]) || mall?.interact() || walkin?.interact(at[0], at[1]) || stores?.interact() || false,
    /** The shops' staff and customers, the lobbies' guards, for the people layer. */
    walkers: (): Walker[] => [...(stores?.walkers(at[0], at[1]) ?? []), ...(walkin?.walkers(at[0], at[1]) ?? []), ...(towers?.walkers(at[0], at[1]) ?? []), ...(mall?.walkers() ?? [])],
    /** The shop's room the player is in (audio/street.ts): 0 none, 1 a shop, 2 a convenience store. */
    room: () => (stores?.entered ? 2 : walkin?.entered || (mall && mall.here !== null) ? 1 : 0),
    /** The camera kept inside a shop, a lobby or a lift car (distance from the target to the camera). */
    cameraClamp: (cam: THREE.Vector3, target: THREE.Vector3) => Math.min(stores?.cameraClamp(cam, target) ?? Infinity, walkin?.cameraClamp(cam, target) ?? Infinity, towers?.cameraClamp(cam, target) ?? Infinity, mall?.cameraClamp(cam, target) ?? Infinity),
    /** The camera held under the soffit of a piloti car park or of a street through a building. */
    ceiling: (cam: THREE.Vector3, target: THREE.Vector3) => {
      piloti?.cameraCeil(cam);
      passages?.cameraCeil(cam, target);
    },
    /** The player sat on a shop's chair (hip and heading), or null. */
    seatPose: () => walkin?.seatPose() ?? null,
    /** The customers sat in the shops near (riders' buffer, 6 floats each): the count after. */
    riders: (out: Float32Array, n: number) => {
      const k = walkin?.riders(out, n, at[0], at[1]) ?? n;
      return mall?.riders(out, k) ?? k;
    },
    /** The black market's extra goods (the canopy), and buying one (null: the money is short). */
    bmGoods: () => [{ id: 'parachute', name: GOODS.parachute?.name ?? 'BASE 낙하산', note: '공중에서 Space 또는 E로 펼침 · 한 번 쓰면 끝', price: BM_CHUTE, have: bag.count('parachute') ? `${bag.count('parachute')}개 있음` : '' }],
    bmBuy: (id: string): string | null => {
      if (id !== 'parachute') return null;
      if (play.money < BM_CHUTE) return null;
      if (!bag.fits(id)) return '가방이 가득 찼습니다';
      play.money -= BM_CHUTE;
      bag.add(id);
      return `${GOODS.parachute?.name ?? '낙하산'} · ${won(BM_CHUTE)}`;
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
      walkin: {
        list: (r?: number) => walkin?.list(at[0], at[1], r) ?? [],
        planAll: () => walkin?.planAll() ?? null,
        enter: (k: number) => walkin?.enter(k) ?? null,
        find: (kind: Parameters<Walkin['find']>[0]) => walkin?.find(kind, at[0], at[1]) ?? -1,
        rob: () => walkin?.rob() ?? false,
        state: () => walkin?.state() ?? null,
        get walkin() {
          return walkin;
        },
      },
      tower: {
        list: (r?: number) => towers?.list(at[0], at[1], r) ?? [],
        planAll: (r?: number) => towers?.planAll(at[0], at[1], r) ?? null,
        goto: (k: number) => towers?.goto(k) ?? null,
        board: (k: number) => towers?.board(k) ?? null,
        state: () => towers?.state() ?? null,
        get towers() {
          return towers;
        },
      },
      /** The mall inside 애겸타워 (play/mall.ts). */
      mall: {
        state: () => mall?.state() ?? null,
        get mall() {
          return mall;
        },
      },
      chute: {
        state: () => chute?.state() ?? null,
        deploy: () => chute?.deploy() ?? false,
        give: (n = 1) => {
          for (let i = 0; i < n; i++) bag.add('parachute');
          return bag.count('parachute');
        },
        get chute() {
          return chute;
        },
      },
      gaps: () => gaps.count,
      /** The streets through buildings (render/passages.ts). */
      passages: { stats: () => passages?.stats() ?? null },
      /** The piloti car parks (render/piloti.ts): stats, list(r), buildNow() after a teleport. */
      piloti: {
        stats: () => piloti?.stats() ?? null,
        list: (r?: number) => piloti?.list(r) ?? [],
        inside: (x: number, z: number) => piloti?.inside(x, z) ?? false,
        buildNow: () => (piloti?.buildNow(at[0], at[1]), gaps.tick(1), piloti?.stats() ?? null),
        probe: (i?: number) => {
          const r = piloti?.probe(i) ?? null;
          gaps.set('piloti', []);
          piloti?.buildNow(at[0], at[1]);
          gaps.tick(1);
          return r;
        },
        get piloti() {
          return piloti;
        },
      },
      /** Debug: load the late layers (shops, towers, parachute) on the next frame (slow renderers). */
      hurry: () => void (t = Math.max(t, 7.5)),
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
