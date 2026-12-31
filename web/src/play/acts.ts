// Things the player can do with his hands, wired into the game in one place (main.ts calls only
// these hooks; the parts load a few seconds in, nothing of them on the first screen):
//
//   throwing    grenades, petrol bombs, bottles and stones (play/throw.ts), the arc shown while
//               aiming; bottles, stones and now and then a pipe or a bat lie about to pick up (E)
//   melee       a bat, a pipe or an umbrella also breaks car windows (onSwing here)
//   holding     E held behind someone takes hold of them (play/grab.ts)
//   sitting     E by a bench, a shelter seat, a low wall or on a stair (play/sit.ts)
//   taxis       E at the kerb hails one, F gets in, the map picks where to (sim/taxi.ts)
//   side jobs   driving a taxi for a living, night races, the paint shop (play/sidejobs.ts)
import * as THREE from 'three';
import type { Game } from '../wasm/kta_wasm.js';
import type { Play } from './play';
import type { Glass } from './glass';
import type { Climb } from './climb';
import { level } from './level';
import type { Throws, Pickups } from './throw';
import type { Grab } from './grab';
import type { Sit } from './sit';
import type { Taxi, TaxiDeps } from '../sim/taxi';
import type { SideDeps, SideJobs } from './sidejobs';
import type { People, Walker } from '../render/humans';
import type { Parks } from '../render/parks';
import { MODEL, type ModelLayer } from '../render/models';
import { CAR_HALF, type CarInst, type CarLayer, type Traffic } from '../render/traffic';
import { addDamage } from '../render/damage';
import { isMelee, isThrown, type WeaponId } from './arsenal';

export interface ActsDeps {
  game: Game;
  play: Play;
  scene: THREE.Scene;
  camera: THREE.Camera;
  traffic: Traffic;
  cars: CarLayer;
  people: People;
  glass: Glass;
  glassSound: (name: string, x: number, y: number, z: number, vol: number) => void;
  climb: Climb;
  parks: () => Parks | null;
  models: ModelLayer;
  map: TaxiDeps['map'];
  card: TaxiDeps['card'];
  hours: () => number;
  addTime: (realSeconds: number) => void;
  /** The camera sits out along `yaw` from the hero (main.ts). */
  input: { held(code: string): boolean; readonly mouseR: boolean; yaw: number };
  toast: (t: string, ms?: number) => void;
  /** Something else has the player (a train ride, a shop's panel, the black market, the river). */
  busy: () => boolean;
  /** What the side jobs need on top (play/sidejobs.ts). */
  side: Pick<SideDeps, 'waypoint' | 'places' | 'mark' | 'pins' | 'app'>;
}

/** How long E is held to take hold of someone (s). */
const HOLD_E = 0.4;
/** The throwing motion (s): the release a third of the way in. */
const TOSS = 0.5;

export function acts(d: ActsDeps) {
  const { game, play, traffic } = d;
  let throws: Throws | null = null;
  let pickups: Pickups | null = null;
  let grab: Grab | null = null;
  let sit: Sit | null = null;
  let taxi: Taxi | null = null;
  let side: SideJobs | null = null;
  let t = 0, loading = false;
  let eHeld = 0, eDone = false, cd = 0, tossT = -1;
  const camDir = new THREE.Vector3();
  let shelters: { x: number; y: number; z: number; yaw: number; smart: boolean }[] | null = null;
  let sheltersAt = -1;
  const free = () => !play.driving && !play.boarding && play.state === 'play' && play.stunT <= 0 && !d.busy();

  const load = () => {
    if (loading) return;
    loading = true;
    void d.people.more();
    void import('./throw').then((m) => {
      throws = new m.Throws({ game, play, scene: d.scene, traffic, cars: d.cars, glass: d.glass, toast: d.toast, glassSound: d.glassSound });
      pickups = new m.Pickups(game, d.scene, traffic.lanes, m.laneCells(traffic.lanes));
    });
    void import('./grab').then((m) => (grab = new m.Grab({ game, play, toast: d.toast })));
    void import('./sit').then(
      (m) =>
        (sit = new m.Sit({
          game,
          play,
          climb: d.climb,
          parks: d.parks,
          toast: d.toast,
          shelters: () => {
            // the shelters change only when the model sets do (a stream refresh): re-read now and then
            if (!shelters || t - sheltersAt > 20) {
              sheltersAt = t;
              shelters = [
                ...d.models.list(MODEL.shelter).map((s) => ({ x: s.x, y: s.y, z: s.z, yaw: s.yaw, smart: false })),
                ...d.models.list(MODEL.smartshelter).map((s) => ({ x: s.x, y: s.y, z: s.z, yaw: s.yaw, smart: true })),
              ];
            }
            return shelters;
          },
        })),
    );
    void import('../sim/taxi').then(
      (m) => (taxi = new m.Taxi({ game, play, traffic, map: d.map, card: d.card, lookOf: (i) => d.people.lookOf(i), hours: d.hours, addTime: d.addTime, toast: d.toast })),
    );
    void import('./sidejobs').then((m) => (side = new m.SideJobs({ game, play, scene: d.scene, camera: d.camera, traffic, people: d.people, cars: d.cars, hours: d.hours, toast: d.toast, ...d.side })));
  };

  /** A bat, a pipe or an umbrella swung at a car: its window (play/glass.ts 'bat'), a small dent. */
  const carSwing = (x: number, y: number, z: number, face: number, w: WeaponId) => {
    const fx = Math.sin(face), fz = Math.cos(face);
    const reach = play.arsenal.spec.range + 0.3;
    const hy = y + 1.15;
    const cars: CarInst[] = [];
    const near = (c: CarInst) => {
      if (Math.abs(c.x - x) < 6 && Math.abs(c.z - z) < 6 && !(c.y && Math.abs(c.y - y) > 2.5) && !(c as { under?: boolean }).under) cars.push(c);
    };
    for (const c of traffic.cars) near(c);
    for (const c of play.solids()) near(c);
    for (const c of d.cars.parkedCars) if (c.t < 10) near(c);
    for (let s = 0.3; s <= reach; s += 0.1) {
      const px = x + fx * s, pz = z + fz * s;
      for (const c of cars) {
        const [hw, hl] = CAR_HALF[c.t];
        const cs = Math.cos(c.yaw), sn = Math.sin(c.yaw), dx = px - c.x, dz = pz - c.z;
        if (Math.abs(dx * cs - dz * sn) > hw || Math.abs(dx * sn + dz * cs) > hl) continue;
        const base = c.y ?? game.ground_y(c.x, c.z);
        if (hy < base + 0.3) continue;
        const o = new THREE.Vector3(x, hy, z), end = new THREE.Vector3(px, hy, pz);
        d.glass.carShot(c, o, end, w === 'umbrella' ? 'kick' : 'bat', w === 'pipe' ? 1.3 : 1);
        if (w !== 'umbrella') addDamage(c, [hw, hl], px, pz, w === 'pipe' ? 3.9 : 3.5, 0.45);
        play.events.push({ k: 'punchHit' });
        if (w !== 'umbrella' && play.watchers(x, z) >= 2) play.crime(1, '재물손괴');
        count.carSwings++;
        return;
      }
    }
  };
  const count = { carSwings: 0, throws: 0, picked: 0 };
  play.onSwing = (x, y, z, face, w, hit) => {
    if (!hit && isMelee(w)) carSwing(x, y, z, face, w);
  };
  play.shielded = () => !!grab?.shield;

  return {
    /** Keys first (true: taken). Riding a taxi, holding someone or seated, these keys are theirs. */
    key(code: string, pv: Float32Array): boolean {
      if (taxi?.riding) {
        if (code === 'Space') return taxi.skip() || true;
        if (code === 'KeyF') {
          if (taxi.state === 'arrived') taxi.out(false);
          else taxi.stop();
          return true;
        }
        if (code === 'Digit1' || code === 'Digit2') return taxi.pay(code === 'Digit1' ? 'card' : 'cash') || taxi.state === 'arrived';
        if (code === 'KeyE' || code === 'KeyG' || code === 'ControlLeft') return true;
        return false;
      }
      if (taxi?.state === 'waiting' && code === 'KeyF' && free() && taxi.board(pv[0], pv[2])) return true;
      if (side?.key(code)) return true;
      if (sit?.seat && (code === 'KeyE' || code === 'Space' || code === 'KeyF')) {
        sit.stand();
        return true;
      }
      if (grab?.v && (code === 'KeyE' || code === 'KeyF' || code === 'Space')) {
        grab.release();
        eDone = true;
        return true;
      }
      return false;
    },
    /**
     * E on foot when nothing else wanted it (a shop's counter, loot, a gate): pick up what lies
     * there, sit down, else hail a taxi. Someone within reach ahead: wait (held, E takes hold of them).
     */
    interact(pv: Float32Array): boolean {
      if (!free()) return false;
      const l = pickups?.within(pv[0], pv[2]);
      if (l) {
        pickups!.take(l);
        const a = play.arsenal;
        if (isThrown(l.w)) a.give(l.w, 1);
        else if (!a.owned.includes(l.w)) a.give(l.w);
        else a.cur = l.w;
        count.picked++;
        play.events.push({ k: 'cash' });
        d.toast(`주웠습니다: ${a.label()}`, 1400);
        return true;
      }
      if (sit?.sitDown(pv)) {
        // A seat has a wall or a shelter's back behind it, where the follow camera would be pressed
        // in and the hero hidden (main.ts heroHidden): look at him from the front, a little aside.
        d.input.yaw = sit.seat!.yaw + 0.55;
        return true;
      }
      if (grab?.near(pv)) return true;
      if (level.street && taxi?.hail(pv[0], pv[2])) return true;
      return false;
    },
    /** Left click (true: taken): throw, shove the one held, nothing from the back seat. */
    fire(face: number, dir: THREE.Vector3, pv: Float32Array): boolean {
      if (taxi?.riding) return true;
      if (sit?.seat) {
        sit.stand();
        return true;
      }
      const a = play.arsenal;
      if (grab?.v && !a.spec.ranged) {
        grab.shove(pv);
        return true;
      }
      if (!isThrown(a.cur)) return false;
      if (cd > 0 || play.driving) return true;
      if (play.riding || play.inMarket || play.sheltered) {
        d.toast('여기서는 던질 수 없습니다', 1200);
        cd = 0.6;
        return true;
      }
      if (!throws) {
        load();
        return true;
      }
      const w = a.cur;
      const n = a.reserve[w] ?? 0;
      if (n <= 0) {
        a.cur = 'fist';
        return true;
      }
      a.reserve[w] = n - 1;
      if (n - 1 <= 0) {
        a.owned = a.owned.filter((x) => x !== w);
        a.cur = 'fist';
      }
      game.place_player(pv[0], pv[2], face, pv[4]);
      const { o, v } = throws.launch(w, pv, face, dir);
      throws.throw(w, o, v);
      cd = a.spec.cd || 0.6;
      tossT = 0;
      count.throws++;
      return true;
    },
    /** Before the core's step. */
    pre(dt: number, pv: Float32Array, bits: number) {
      t += dt;
      cd = Math.max(0, cd - dt);
      if (tossT >= 0 && (tossT += dt) > TOSS) tossT = -1;
      if (t > 8) load();
      pickups?.update(pv[0], pv[2], game.underground());
      sit?.update(dt, bits);
      // E held: take hold of the person ahead
      if (d.input.held('KeyE') && free() && !sit?.seat && !taxi?.riding) {
        eHeld += dt;
        if (eHeld >= HOLD_E && !eDone && grab && !grab.v) {
          eDone = true;
          grab.take(pv);
        }
      } else {
        eHeld = 0;
        eDone = false;
      }
    },
    /** After the core's step. */
    post(dt: number, pv: Float32Array, aiming: boolean) {
      grab?.update(dt, pv);
      taxi?.update(dt, pv);
      if (taxi?.riding && taxi.car) traffic.rider = taxi.car;
      side?.update(dt, pv);
      if (throws) {
        throws.update(dt, pv);
        const w = play.arsenal.cur;
        if (aiming && isThrown(w) && !play.driving && (play.arsenal.reserve[w] ?? 0) > 0) {
          d.camera.getWorldDirection(camDir);
          throws.preview(w, pv, Math.atan2(camDir.x, camDir.z), camDir);
        } else throws.preview(null, pv, 0, camDir);
      }
    },
    /** The protagonist's action pose over main's (holding someone, the throw). */
    pose() {
      const p = d.people;
      if (tossT >= 0) p.heroAction = { clip: 'toss', u: Math.min(1, tossT / TOSS), w: Math.sin((tossT / TOSS) * Math.PI) * 0.6 + 0.4 };
      else if (grab?.v && !(d.input.mouseR && play.arsenal.spec.ranged)) p.heroAction = { clip: 'grab', u: 0.62, w: 0.85 };
    },
    /** The thing in hand: how far into a swing or a throw (-1 none), for render/handgun.ts. */
    swing(w: WeaponId): number {
      if (isThrown(w)) return tossT >= 0 ? tossT / TOSS : -1;
      return isMelee(w) && play.punchT >= 0 ? Math.min(1, play.punchT / 0.6) : -1;
    },
    /** Seated (a bench, the back of a taxi): hips and heading for the people layer. */
    seatPose(): { x: number; y: number; z: number; yaw: number } | null {
      return sit?.pose() ?? taxi?.seatPose() ?? null;
    },
    /** Off a bench, out of a taxi, hands off whoever is held (play/testmode.ts moves him next). */
    letGo() {
      sit?.stand();
      grab?.release();
      if (taxi?.riding) taxi.out(true);
    },
    /** Seated or riding in a taxi: the climbing and the street stores keep out. */
    get busy() {
      return !!sit?.seat || !!taxi?.riding;
    },
    /** Nothing in hand to show (seated in a taxi). */
    get hideHeld() {
      return !!taxi?.riding;
    },
    /** The clock's pace (seated: faster). */
    get clockK() {
      return sit?.clockK ?? 1;
    },
    /** A vehicle not solid to the player (the taxi he rides). */
    ignoreCar: (c: CarInst) => !!taxi?.riding && c === taxi.car,
    walkers: (): Walker[] => [...(taxi?.walkers() ?? []), ...(side?.walkers() ?? [])],
    api: {
      acts: {
        load,
        count,
        get throws() {
          return throws;
        },
        get pickups() {
          return pickups;
        },
        get grab() {
          return grab;
        },
        get sit() {
          return sit;
        },
        get taxi() {
          return taxi;
        },
        get side() {
          return side;
        },
        state: () => ({ loaded: !!(throws && grab && sit && taxi), ...count, throw: throws?.stats() ?? null, grab: grab?.state() ?? null, sit: sit?.state() ?? null, taxi: taxi?.state_() ?? null, pickups: pickups?.near.map((l) => ({ w: l.w, x: +l.x.toFixed(1), z: +l.z.toFixed(1) })) ?? [] }),
        /** Debug: throw `w` from the hero along (dx, dy, dz) (one is given first). */
        throwAt: (w: WeaponId, dx: number, dy: number, dz: number, pv: Float32Array) => {
          if (!throws || !isThrown(w)) return false;
          const dir = new THREE.Vector3(dx, dy, dz).normalize();
          const face = Math.atan2(dx, dz);
          const { o, v } = throws.launch(w, pv, face, dir);
          throws.throw(w, o, v);
          count.throws++;
          return true;
        },
      },
    },
  };
}

export type Acts = ReturnType<typeof acts>;
