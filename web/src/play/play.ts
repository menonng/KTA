// Core play systems: taking and driving vehicles, the wanted level (★) with police, health,
// and the death (wasted) and arrest (busted) screens.
//
//  - F next to a car: get in. A parked car is simply stolen (a crime if someone sees it); a
//    car in traffic that is slow enough is carjacked (always reported). F again to get out.
//  - Driving: arcade bicycle model (throttle, brake/reverse, steering that tightens at low
//    speed, Space handbrake). Walls and parked cars come from the core's collision grid;
//    traffic and police are boxes. Pedestrians hit hard enough are knocked down.
//  - Wanted level 0..5: crimes add stars; police cars (one per star) chase and ram, and an
//    arrest happens when one is stopped beside the player long enough. A police car that
//    stops near the player lets its officers out (navy suit, neon vest): they run after the
//    player and arrest on contact, and walk back to the car once the player has got away.
//    Stars fade once no police car or officer has seen the player for a while.
//  - Health 0..100: cars hitting the player on foot and hard crashes hurt; it regenerates
//    slowly up to half. At 0: slow motion, grey, "wasted", then the hospital (with a bill).
import { terrainOn, terrainT, terrainW, toLocalY, viewLift } from '../render/terrain';
import * as THREE from 'three';
import type { Game } from '../wasm/kta_wasm';
import { CAR_HALF, SEATS, crankOf, lifted, passengersOf, type CarInst, type CarLayer, type Traffic } from '../render/traffic';
import type { People, Walker } from '../render/humans';
import type { Hud } from '../hud/hud';
import { BIT } from '../platform/input';
import { STATIONS_PLACED } from '../render/bikes';
import { PoliceGear } from '../render/policegear';
import { CarDoor, hasDoor } from '../render/doorfx';
import { addDamage, damageTotal, HARD, IMPACT } from '../render/damage';
import { Victims, type Victim, type HitOpts } from './victims';
import { CRASHLOG, crashLog, contactName, CRASH_COOLDOWN } from './crashlog';
import { MASS, TWO, KNOCK, drive as driveStep, slide, knock, wallKnock, restitution, body as bodyOf, sync as syncOf } from './handling';
import { BUS_FLOOR, DOORS } from '../render/businterior';
import { Oust, YANK, stepLeavers, type Leaver, type Thrown } from './oust';
import { DURABLE, curveAt, carDamage, blastDamage } from './durable';
import type { Tumble } from './tumble';
import { level } from './level';

/** What a blow does to whoever it lands on (Victims.hit without the striker's place). */
type Blow = Omit<HitOpts, 'tx' | 'tz'>;
import type { Commuters, Commuter } from '../sim/commuters';
import type { TrainFolk } from './resist';
import type { Clerks, Clerk } from './clerks';
import { Arsenal, WEAPONS, ITEM_NAMES, BM_PRICES, AMMO_BOX, type Goods, type ItemId, type WeaponId } from './arsenal';

type Car = CarInst & { v: number; steer: number; stuck: number; back: number; seen?: number; hitT?: number; crewT?: number; vx?: number; vz?: number; w?: number; vf?: number; slip?: number; wreckT?: number;
  /** Engine damage from rounds and blasts (the crush adds to it), seconds on fire, burnt out. */
  eng?: number; fireT?: number; burnt?: boolean; smokeT?: number;
  /** The player had a hand in this vehicle's damage (their rounds, a ram, a blast they set off):
   * only then do its fire and blast count against them. */
  blame?: boolean;
  /** Being cleared away: seconds into sinking out of sight. */
  sinkT?: number };
/** A police officer on foot, from car `car` (its door at side `side`). */
type Officer = Walker & { held?: boolean; car: Car; side: number; home: boolean; cd?: number; blank?: boolean; aim?: number; hp?: number; stun?: number; downT?: number; looted?: boolean };
/** Someone a round or a blow can land on. */
type Body = { k: 'officer'; o: Officer } | { k: 'ped'; i: number } | { k: 'fled'; f: Victim } | { k: 'com'; c: Commuter } | { k: 'clerk'; c: Clerk } | { k: 'rider'; id: number } | { k: 'corpse'; w: Walker };
/** What a round ended on (render/bulletfx.ts picks the puff by it). */
export type RoundHit = 'air' | 'wall' | 'ground' | 'car' | 'body';
/** Guns one hand can fire from the driver's seat. */
export const DRIVE_BY: ReadonlySet<WeaponId> = new Set<WeaponId>(['revolver', 'pistol', 'smg']);
/** Officers' running speed: faster than the player's run off the mark (3.4 m/s), slower than a
 * full sprint (6.6 m/s): only a sustained sprint gets away. */
const OFFICER_RUN = 4.8;
const TTAREUNGI = 13;
/** 또롱이 fares: the one-hour pass, and the overtime charge per started 5 minutes (game time). */
const RENT_FEE = 1000, RENT_MIN = 60, OVER_FEE = 200;
/** Within this distance of a station's middle a 또롱이 is at the station (rent / return). */
const STATION_R = 9;

// Top speeds, power, brakes, tyres, masses: one table per vehicle type in play/handling.ts.
/** What a fence pays per type in good condition (won): about a tenth of the used price. */
const FENCE = [520000, 380000, 700000, 300000, 450000, 0, 950000, 560000, 480000, 340000, 90000, 260000, 30000, 0];
const POLICE_COLOR = 0xf2f2f0;

const wrap = (a: number) => {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
};
/** World -> car frame (lx across to the left, lz along). */
const local = (c: { x: number; z: number; yaw: number }, x: number, z: number) => {
  const dx = x - c.x, dz = z - c.z;
  const cs = Math.cos(c.yaw), sn = Math.sin(c.yaw);
  return [dx * cs - dz * sn, dx * sn + dz * cs];
};
const world = (c: { x: number; z: number; yaw: number }, lx: number, lz: number): [number, number] => {
  const cs = Math.cos(c.yaw), sn = Math.sin(c.yaw);
  return [c.x + lx * cs + lz * sn, c.z - lx * sn + lz * cs];
};

export interface PlayDeps {
  game: Game;
  traffic: Traffic;
  cars: CarLayer;
  people: People;
  hud: Hud;
  scene: THREE.Scene;
  canvas: HTMLCanvasElement;
  /** Where the player wakes up after dying / is released after an arrest. */
  hospital: { x: number; z: number };
  station: { x: number; z: number };
  /** The nearest real hospital / police box, once the facilities are in (overrides the two above). */
  facility?: (k: 'hospital' | 'police', x: number, z: number) => { name: string; door: { x: number; z: number } } | null;
  /** The nearest place out in the open to (x, z) (a wake-up point never inside a building). */
  safe?: (x: number, z: number) => { x: number; z: number };
}

export class Play {
  car: Car | null = null;
  hp = 100;
  stars = 0;
  /** The test mode (play/testmode.ts): no harm and no police; flying as the camera alone. */
  god = false;
  ghost = false;
  money = 52000;
  /** Slow motion during the death / arrest screens. */
  timeScale = 1;
  /** The player is walking about inside a moving city bus (sim/busride.ts): cars don't hit him. */
  onBus = false;
  /** At the stick of a helicopter (play/helifly.ts): nobody on the ground gets hold of him. */
  aloft = false;
  /** One-shot happenings for sound and voice (the audio layer drains it each frame). */
  events: { k: string; v?: number }[] = [];
  /** Driver input this frame (engine and tyre sounds). */
  throttle = 0;
  brakeHeld = false;
  steerIn = 0;
  state: 'play' | 'wasted' | 'busted' = 'play';
  private stateT = 0;
  police: Car[] = [];
  /** Traffic cars knocked out of their lanes: free bodies sliding to a stop, then left standing. */
  wrecks: Car[] = [];
  /** Some policeman had the player in sight in the last frame. */
  sighted = false;
  /** Cars someone else in the game drives (the rivals of play/races.ts, by guestStep): drawn and solid. */
  guests: Car[] = [];
  /** Wrecks being cleared away: sinking into the ground, drawn but no longer solid. */
  private sinking: { c: Car; y0: number }[] = [];
  /** Cars the player left: solid, and traffic stops for them. */
  private left: CarInst[] = [];
  /** Vehicles standing at their stations (patrol car, ambulance, fire engine): solid, and there for the taking. */
  private fleet: CarInst[] = [];
  private unseen = 0;
  private hurtT = 99;
  // The player's car this frame: the hardest scrape (m/s into the wall), what and where it last
  // touched; when its last crash was raised and how hard (one knock, one crash: crashlog.ts).
  private scrapeV = 0;
  private scrapeSoundT = -9;
  private knockWhat = '';
  private knockAt: [number, number] = [0, 0];
  private crashT = -9;
  private crashV = 0;
  /** A crash hard enough to throw the rider off a two-wheeler or out through the windscreen (play/freedom.ts calls throwOff next frame). */
  thrown = 0;
  /** The protagonist thrown about as a ragdoll (play/tumble.ts; set by main). */
  tumble: Tumble | null = null;
  private arrestT = 0;
  private officers: Officer[] = [];
  /** The 또롱이 rental running: game minutes ridden, warnings given. */
  private rent: { min: number; warned: number } | null = null;
  private bar: THREE.InstancedMesh;
  private m = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  private v3 = new THREE.Vector3();
  private s3 = new THREE.Vector3();
  private col = new THREE.Color();
  private clock = 0;

  /** Body armour 0..100 (방탄복): soaks most of a live round and some of a baton. */
  armor = 0;
  /** C4 charges set and waiting for the detonator. */
  charges: { x: number; y: number; z: number; yaw: number }[] = [];
  /** Explosions this frame, for the renderer (drained by main); `car` and its `paint` before the
   * fire when a vehicle blew up (its debris and the heave of its body: render/debris.ts, jolt.ts). */
  blasts: { x: number; y: number; z: number; r: number; car?: CarInst; paint?: number }[] = [];
  /** Camera shake 0..1 (decays). */
  shake = 0;
  /** Smoke and flames to draw this frame: position and kind (0 grey smoke, 1 black smoke, 2 fire). */
  smoke: { x: number; y: number; z: number; k: number }[] = [];
  /** On a train (or anywhere else weapons stay put away): no weapons, no police. */
  sheltered = false;
  /**
   * Tyre grip of the road under the cars this frame, 1 dry .. about 0.3 on black ice (wet, puddles,
   * snow and ice: sim/weatherlife.ts `traction`). Scales grip, brakes and how much drive the tyres take.
   */
  traction = 1;
  /**
   * Down a black market's stair or in its basement: a click with a weapon is not a fight but an
   * offence the dealer answers (play/bmguard.ts): 'swing' a fist or a stun gun, 'fire' a gun (the
   * round goes off), 'place' a C4 charge.
   */
  inMarket = false;
  onMarketOffense: ((how: 'swing' | 'fire' | 'place') => void) | null = null;
  /** Breakable glass (play/glass.ts): a round from `o` to `end` (`wall`: stopped by a wall), a blow
   * at arm's reach that hit no one, a car against a wall at closing speed `dv`. */
  onGlassShot: ((o: THREE.Vector3, end: THREE.Vector3, w: WeaponId, wall: boolean, car?: CarInst) => void) | null = null;
  /** A round in flight from `from` to where it ended at `to` (render/bulletfx.ts draws it). */
  onRound: ((from: THREE.Vector3, to: THREE.Vector3, hit: RoundHit) => void) | null = null;
  onGlassBlow: ((x: number, y: number, z: number, face: number, w: WeaponId, reach: number) => void) | null = null;
  onGlassRam: ((x: number, z: number, nx: number, nz: number, dv: number) => void) | null = null;
  /** A swing of a melee weapon or a fist landed or not (play/acts.ts: car glass, street furniture). */
  onSwing: ((x: number, y: number, z: number, face: number, w: WeaponId, hit: boolean) => void) | null = null;
  /** The player holds someone in front of him (play/grab.ts): officers hold their fire. */
  shielded: (() => boolean) | null = null;
  /** Riding a subway car (sheltered too, but a fist fight can still break out). */
  riding = false;
  /** Where the police last saw the player (they search there while the player is out of sight below ground). */
  private lastSeen = { x: 0, y: 0, z: 0 };
  /** Where the helicopter's searchlight points. */
  heliAim = { x: 0, z: 0 };
  /** Tased: on the ground, unable to move, for this long (s). */
  stunT = 0;
  /** Held by a bystander who stepped in (play/provoke.ts): no walking for this long (s). */
  heldT = 0;
  /** Knocked off balance by a small blow (a cane, a drunk's swing): seconds left of the stagger. */
  staggerT = 0;
  /** A 112 call is fresh: police come sooner and from closer for this long (s). */
  rushT = 0;
  /**
   * What the arrest screen says if the player is caught for the current wanted level (set by
   * provoke.ts when the player hit back at someone who started it; cleared once the stars are gone).
   */
  arrestNote: string | null = null;
  /** Police helicopter from four stars: position, heading, orbit angle. */
  heli: { x: number; y: number; z: number; yaw: number; a: number; leaving: boolean; hp: number; fall?: number; blame?: boolean } | null = null;
  readonly gear: PoliceGear;
  readonly door: CarDoor;
  /** Weapons and items carried. */
  readonly arsenal = new Arsenal();
  /** Seconds left before the next attack; the punch in progress (seconds into it, -1: none). */
  private atkCd = 0;
  /** Rounds lately fired (cools off in time): how far gunfire alone raises the wanted level. */
  private gunHeat = 0;
  punchT = -1;
  /** Last frame's player and crowd state (attacks happen between frames, on a click). */
  private pv = new Float32Array(6);
  private cv: Float32Array = new Float32Array(0);
  private crowdY: Float32Array = new Float32Array(0);
  /**
   * Getting in ('in') or out ('out'): seconds into it, the walk to the door (s), where the walk
   * started, and whether the car was taken from its driver (who is pulled out and runs off).
   */
  private anim: { dir: 'in' | 'out'; t: number; walk: number; sx: number; sz: number; jack: boolean; pulled: boolean; aboard?: boolean } | null = null;
  /** The driver being hauled out of the vehicle he takes, and the others in it getting out. */
  private oust: Oust | null = null;
  private leavers: Leaver[] = [];
  /** The bus he is taking and how far its doors stand open (sim/busride.ts draws them). */
  busTaken: { c: CarInst; open: number } | null = null;
  /** Civilians hit, frightened or pulled out of their cars (see victims.ts). */
  readonly victims: Victims;
  /** The station's commuters (set by main): they can be hit like anyone else. */
  commuters: Commuters | null = null;
  /** The station shops' clerks (set by main): people like anyone else (play/clerks.ts). */
  clerks: Clerks | null = null;
  /** The train car's passengers (set by main): struck and shot like anyone else while riding. */
  train: TrainFolk | null = null;
  /** Called when the player's violence lands or a shot is fired (play/resist.ts: bystanders react). */
  onViolence: ((x: number, z: number, w: WeaponId) => void) | null = null;
  private vests: { x: number; z: number; y: number; back: number }[] = [];
  private wireT = 0;
  private lastSpeed = 0;
  private wireFrom: Officer | null = null;

  constructor(private d: PlayDeps) {
    // Police light bars: two lamps per car, red and blue, alternating.
    this.bar = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.13, 0.26), new THREE.MeshBasicMaterial({ toneMapped: false }), 24);
    this.bar.count = 0;
    this.bar.frustumCulled = false;
    this.bar.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(24 * 3), 3);
    d.scene.add(this.bar);
    // Body armour lying about: a few pavement spots far apart (seeded, the same every game).
    let seed = 7741;
    const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
    const lanes = d.traffic.lanes.filter((l) => !l.busOnly && !l.tunnel && l.len > 40);
    for (let tries = 0; tries < 400 && this.vests.length < 5 && lanes.length; tries++) {
      const L = lanes[Math.floor(rnd() * lanes.length)];
      const k = 2 * Math.floor(rnd() * (L.pts.length / 2 - 1));
      const x0 = L.pts[k], z0 = L.pts[k + 1];
      const hx = L.pts[k + 2] - x0, hz = L.pts[k + 3] - z0, hl = Math.hypot(hx, hz) || 1;
      const x = x0 - (hz / hl) * 6.2, z = z0 + (hx / hl) * 6.2;
      const r = d.game.resolve_circle(x, z, 0.7);
      if (Math.abs(r[0] - Math.fround(x)) + Math.abs(r[1] - Math.fround(z)) > 1e-3) continue;
      if (this.vests.some((v) => Math.hypot(v.x - x, v.z - z) < 120)) continue;
      this.vests.push({ x, z, y: d.game.ground_y(x, z), back: 0 });
    }
    this.gear = new PoliceGear(d.scene, this.vests);
    this.door = new CarDoor(d.scene);
    this.victims = new Victims({ game: d.game, lookOf: (i: number) => d.people.lookOf(i) });
  }

  /**
   * Crowd pedestrian `i` is struck (see Victims.hit): they leave the crowd and react. Returns
   * the victim, or null when `i` is not out on the street.
   */
  /** A station commuter is struck: the station lets go of them and they react like anyone. */
  private hitCommuter(c: Commuter, dmg: number, from: number, o: Blow) {
    this.commuters?.release(c);
    const v = this.victims.adopt(c, true);
    v.st = 'stagger';
    this.victims.hit(v, dmg, from, { ...o, tx: this.pv[0], tz: this.pv[2] });
  }

  /** A shop clerk is struck: the shop lets go of them and they react like anyone. */
  private hitClerk(c: Clerk, dmg: number, from: number, o: Blow) {
    this.clerks?.release(c);
    const v = this.victims.adopt(c as unknown as Victim, true);
    v.st = 'stagger';
    this.victims.hit(v, dmg, from, { ...o, tx: this.pv[0], tz: this.pv[2] });
  }

  /** A passenger of the train car is struck (id from TrainFolk.targets): out of their place, and they react. */
  private hitRider(id: number, dmg: number, from: number, o: Blow) {
    const t = this.train;
    const w = t?.takeOut(id);
    if (!t || !w) return null;
    const v = this.victims.adopt(w, true);
    v.stay = true;
    v.keep = (x, z) => t.keepIn(x, z);
    v.y = t.floorY;
    v.st = 'stagger';
    this.victims.hit(v, dmg, from, { ...o, tx: this.pv[0], tz: this.pv[2] });
    return v;
  }

  /** The crowd as last seen (positions and floor heights), for the bystanders' module. */
  get crowdNow() {
    return { cv: this.cv, y: this.crowdY };
  }

  /** Held down by bystanders: on the ground for at least `t` s (the police cuff a player held down). */
  pin(t: number) {
    if (this.state !== 'play' || this.car) return;
    this.stunT = Math.max(this.stunT, t);
  }

  /** Handed over to the police by citizens who held the player down (the arrest screen says why). */
  citizenArrest(note: string) {
    if (this.state !== 'play') return;
    this.arrestNote = note;
    this.begin('busted');
  }

  /** A line on the HUD. */
  toast(msg: string, ms = 2600) {
    this.d.hud.toast(msg, ms);
  }

  private hitPed(i: number, dmg: number, from: number, o: Blow) {
    const k = i * 4, cv = this.cv;
    let v = this.victims.of(i);
    if (!v) {
      if (!(cv[k] < 1e5)) return null;
      v = this.victims.take(i, cv[k], this.crowdY[i] ?? this.pv[1], cv[k + 1], cv[k + 2]);
      // Out of this frame's crowd too (the core only moves them on its next step).
      cv[k] = cv[k + 1] = 1e6;
    }
    this.victims.hit(v, dmg, from, { ...o, tx: this.pv[0], tz: this.pv[2] });
    return v;
  }

  /** Debug (__kta.ragdoll.drop): crowd pedestrian `i` knocked flat where they stand. */
  dropPed(i: number, dead = false) {
    return this.hitPed(i, dead ? 999 : 1, 0, { drop: true, lethal: dead, shove: 0.01 });
  }

  /** Debug: armour spots. */
  vestSpots() {
    return this.vests.map((v) => ({ x: v.x, z: v.z, taken: v.back > 0 }));
  }

  /** Officers on foot, for the people renderer. */
  walkers(): readonly Walker[] {
    return this.victims.list.length ? [...this.officers, ...this.victims.list] : this.officers;
  }

  /** Getting in or out of a vehicle (controls are locked meanwhile). */
  get boarding() {
    return this.anim !== null;
  }

  get driving() {
    return this.car !== null;
  }

  /** Vehicles outside the traffic that must be solid / avoided (left cars, police). */
  solids(): CarInst[] {
    return [...this.left, ...this.fleet, ...this.police, ...this.wrecks, ...this.guests];
  }

  /** Stand a service vehicle at its station. */
  addFleet(c: CarInst) {
    this.d.cars.addParked(c);
    this.fleet.push(c);
  }

  /** Moving vehicles to draw on top of the traffic. */
  movers(): CarInst[] {
    const out: CarInst[] = this.car ? [this.car, ...this.police, ...this.wrecks] : [...this.police, ...this.wrecks];
    for (const s of this.sinking) out.push(s.c);
    out.push(...this.guests);
    return out;
  }

  // ------------------------------------------------------------------ crimes
  // ------------------------------------------------------------------ fighting
  /**
   * Left click: punch / stun at arm's length ahead, or fire along the aim ray (camera centre).
   * `ray` = origin and unit direction of the aim (camera), `face` = the hero's heading.
   */
  attack(ray: { o: THREE.Vector3; d: THREE.Vector3; hip?: boolean } | null, face: number) {
    if (this.state !== 'play' || this.stunT > 0 || this.anim || this.atkCd > 0) return;
    const ars = this.arsenal, w = ars.cur, spec = WEAPONS[w];
    // At the wheel only a gun that one hand can hold fires (out of the window).
    if (this.car && !DRIVE_BY.has(w)) return;
    const { game, people, hud } = this.d;
    const pv = this.pv;
    const px = pv[0], py = pv[1], pz = pv[2];
    if (this.inMarket) {
      const how = w === 'c4' ? 'place' : spec.ranged ? 'fire' : 'swing';
      this.atkCd = Math.max(0.3, spec.cd);
      if (how === 'swing') {
        this.punchT = 0;
        this.events.push({ k: w === 'stungun' ? 'zap' : 'swing' });
      } else if (how === 'fire') {
        if (!ars.fire()) {
          // An empty gun still pointed and clicked: as bad as drawing it.
          this.events.push({ k: 'dry' });
          this.onMarketOffense?.('swing');
          return;
        }
        this.events.push({ k: 'pshot', v: spec.snd ?? 0 });
      }
      this.onMarketOffense?.(how);
      return;
    }
    // In the train car every weapon works, a C4 brick too (play/track.ts: the train stops at the next station).
    if (this.sheltered && !this.riding) {
      this.atkCd = 1;
      hud.toast('여기서는 무기를 꺼내지 않는 게 좋겠습니다', 1600);
      return;
    }
    if (w === 'c4') {
      // Set a brick at the hero's feet, a little ahead.
      this.atkCd = spec.cd;
      if (ars.c4 <= 0) return hud.toast('C4가 없습니다', 1200);
      if (this.charges.length >= 5) return hud.toast('한 번에 5개까지 설치할 수 있습니다', 1400);
      ars.reserve.c4 = ars.c4 - 1;
      const x = px + Math.sin(face) * 0.45, z = pz + Math.cos(face) * 0.45;
      // (on the floor he stands on: the street, a station, a deck, a roof; not on the one under it)
      this.charges.push({ x, y: level.place === 'roof' ? py : level.floorAt(x, z, py), z, yaw: face });
      this.events.push({ k: 'c4place' });
      hud.toast(`C4 설치 · ${this.charges.length}개 대기 · X 기폭`, 1600);
      return;
    }
    if (!spec.ranged) {
      // Melee: everyone within reach in a 70° cone ahead.
      this.atkCd = spec.cd;
      this.punchT = 0;
      this.events.push({ k: w === 'stungun' ? 'zap' : 'swing' });
      const fx = Math.sin(face), fz = Math.cos(face);
      const inReach = (x: number, z: number, y = py) => {
        if (Math.abs(y - py) > 1.6) return false;
        const dx = x - px, dz = z - pz, d = Math.hypot(dx, dz);
        return d < spec.range + 0.3 && d > 0.05 && (dx * fx + dz * fz) / d > 0.55;
      };
      let hit = false;
      for (const o of this.officers) {
        if (o.down || !inReach(o.x, o.z, o.y)) continue;
        hit = true;
        this.hitOfficer(o, spec.dmg, spec.stun, face);
        // The blow lands on the chest: the ragdoll takes it when the officer goes down.
        (o.kicks ??= []).push({ x: o.x, y: o.y + 1.3, z: o.z, vx: fx * 2, vy: 0.3, vz: fz * 2, r: 0.45, all: 0.35 });
      }
      const blow = { shove: 2.2, stun: spec.stun || undefined };
      let struck = false;
      for (const f of this.victims.list) if (!f.dead && f.st !== 'down' && inReach(f.x, f.z, f.y)) {
        this.victims.hit(f, spec.dmg, face, { ...blow, tx: px, tz: pz });
        struck = true;
      }
      for (let i = 0, k = 0; k < this.cv.length; i++, k += 4) {
        if (!inReach(this.cv[k], this.cv[k + 1], this.crowdY[i] ?? py)) continue;
        if (this.hitPed(i, spec.dmg, face, blow)) struck = true;
      }
      for (const c of [...(this.commuters?.list ?? [])]) if (inReach(c.x, c.z, c.y)) {
        this.hitCommuter(c, spec.dmg, face, blow);
        struck = true;
      }
      for (const c of this.clerks?.targets ?? []) if (inReach(c.x, c.z, c.y)) {
        this.hitClerk(c, spec.dmg, face, blow);
        struck = true;
      }
      // Passengers of the car (their places shift as they leave them: highest id first).
      const riders = (this.riding && this.train?.targets().filter((t) => inReach(t.x, t.z, t.y)).sort((a, b) => b.id - a.id)) || [];
      for (const t of riders) if (this.hitRider(t.id, spec.dmg, face, blow)) struck = true;
      if (struck) this.onViolence?.(px, pz, w);
      if (struck && py < -1) this.commuters?.panic(px, pz, py);
      if (struck) this.clerks?.alarm(px, pz, py, 1);
      if (struck) {
        hit = true;
        if (this.witnesses(px, pz, this.cv) >= 2) this.crime(1, w === 'stungun' ? '전기충격기 사용' : '폭행');
        // Those close by see it and back off.
        if (level.with(0)) game.scare_pedestrians(px, pz, 7, 5);
      }
      if (!struck) this.onGlassBlow?.(px, py, pz, face, w, spec.range + 0.35);
      if (hit) this.events.push({ k: 'punchHit' });
      this.onSwing?.(px, py, pz, face, w, hit);
      return;
    }
    if (ars.reloadT > 0) return;
    if (!ars.fire()) {
      this.atkCd = 0.3;
      this.events.push({ k: 'dry' });
      if (!ars.reload()) hud.toast('탄약이 없습니다', 1200);
      return;
    }
    this.atkCd = spec.cd;
    // The round leaves the muzzle, not the camera: `eye` is where its path starts (just ahead of
    // the hero's chest, or the driver's window), `hand` where the flash and the streak begin.
    const seat = this.car ? -0.3 : 0;
    const reach = this.car ? 1.15 : 0.6;
    const hand = new THREE.Vector3(px + Math.sin(face) * reach - Math.cos(face) * 0.06, py + 1.38 + seat, pz + Math.cos(face) * reach + Math.sin(face) * 0.06);
    const o = new THREE.Vector3(px + Math.sin(face) * 0.15, py + 1.38 + seat, pz + Math.cos(face) * 0.15);
    const aim = this.aimDir(ray, face, o, hand, spec.range);
    const gas = w === 'gasgun';
    let anyHit = false;
    // Each pellet (one for most guns) scatters inside the weapon's cone.
    for (let p = 0, np = spec.pellets ?? 1; p < np; p++) {
      const d = aim.clone();
      const sp = spec.spread ?? 0;
      if (sp > 0) {
        const r = sp * Math.sqrt(Math.random()), a = Math.random() * Math.PI * 2;
        const side = new THREE.Vector3(d.z, 0, -d.x).normalize();
        const up = side.clone().cross(d).normalize();
        d.addScaledVector(side, Math.cos(a) * r).addScaledVector(up, Math.sin(a) * r).normalize();
      }
      anyHit = this.shootRay(o, d, hand, spec, face, gas, p === 0) || anyHit;
    }
    this.events.push({ k: gas ? 'gas' : 'pshot', v: spec.snd ?? 0 });
    this.shake = Math.max(this.shake, [0.05, 0.04, 0.16, 0.07][spec.snd ?? 0] ?? 0.05);
    // A gunshot in a Korean street: everyone hears it.
    if (!gas) {
      // A shot is heard: two stars. Only a long burst makes it three on its own; what the
      // rounds do to people (a wounding, a killing) is counted where it happens.
      this.gunHeat = Math.min(30, this.gunHeat + 1);
      const want = this.gunHeat >= 12 ? 3 : 2;
      if (this.stars < want) this.crime(want - this.stars, '총기 발포');
      else this.unseen = 0;
    }
    else if (anyHit) this.crime(1, '가스총 사용');
    // Gunfire empties the street: everyone in earshot runs, those near enough to see freeze or bolt.
    if (!gas) {
      // (from a roof or a deck the street hears it too; from a station it does not)
      if (py > -1 && !this.riding) game.scare_pedestrians(px, pz, 45, 9);
      for (const v of this.victims.list) if (Math.hypot(v.x - px, v.z - pz) < 30 && (level.with(v.y, 4) || (py > -1 && v.y > -1))) this.victims.scare(v, px, pz);
      if (py < -1) this.commuters?.panic(px, pz, py);
      this.clerks?.alarm(px, pz, py, 2);
    }
    // After the general fright above, so those who take a part keep it.
    if (!gas || anyHit) this.onViolence?.(px, pz, w);
  }

  /** One round (or pellet) along `d` from `o`; returns true if it hit someone. */
  private shootRay(o: THREE.Vector3, d: THREE.Vector3, hand: THREE.Vector3, spec: (typeof WEAPONS)[WeaponId], face: number, gas: boolean, tracer: boolean) {
    const { game } = this.d;
    const px = this.pv[0], py = this.pv[1], pz = this.pv[2];
    // Nearest body along the ray (a 0.45 m wide target from the knees to the head), in range and
    // not behind a wall.
    let best = spec.range;
    let target: Body | null = null;
    // Where on the body the round passes: above the shoulders is the head.
    let head = false;
    this.eachBody((x, y, z, lying, b) => {
      const c = new THREE.Vector3(x, y + (lying ? 0.25 : 1.0), z).sub(o);
      const t = c.dot(d);
      if (t < 0.2 || t >= best) return;
      const perp = c.clone().sub(d.clone().multiplyScalar(t));
      const r = Math.hypot(perp.x, perp.z);
      if (lying ? r > 0.8 || Math.abs(perp.y) > 0.3 : r > 0.45 || Math.abs(perp.y) > 0.75) return;
      if (Math.hypot(x - px, z - pz) > spec.range) return;
      [best, target, head] = [t, b, !lying && perp.y < -0.48 && r < 0.2];
    }, true);
    let ground = false;
    // The ground stops a round aimed down (the floor he stands on, not the street over or under it),
    // the ceiling one aimed up below ground; a car in the way takes it; the helicopter can be hit.
    if (d.y < -0.01) {
      const g = Math.max(0.5, level.rayFloor(o, d, best));
      if (g < best) {
        best = g;
        target = null;
        ground = true;
      }
    } else if (d.y > 0.01 && level.place === 'station') {
      const top = game.under_ceiling(px, pz, py);
      const g = top !== 0 ? Math.max(0.5, (top - o.y) / d.y) : Infinity;
      if (g < best) {
        best = g;
        target = null;
        ground = true;
      }
    }
    const h = this.heli;
    let heliT = Infinity;
    if (h && h.fall === undefined) {
      const c = new THREE.Vector3(h.x, h.y + 0.4, h.z).sub(o);
      const t = c.dot(d);
      if (t > 0 && t < spec.range * 1.5 && c.clone().sub(d.clone().multiplyScalar(t)).length() < 2.6) heliT = t;
    }
    const car = this.carOnRay(o, d, Math.min(best, spec.range), this.car);
    if (car && car.t < best) {
      best = car.t;
      target = null;
      ground = false;
    }
    let end = o.clone().add(d.clone().multiplyScalar(best));
    if (heliT < best || (heliT < Infinity && !target && !car)) {
      // Rounds strike the helicopter's body (rifle-calibre hurts it most).
      const e = o.clone().add(d.clone().multiplyScalar(heliT));
      if (game.camera_clear(hand.x, hand.y, hand.z, e.x, e.y, e.z) > 0.98) {
        if (!gas) this.round(hand, e, 'car', tracer);
        this.hitHeli(spec.dmg * (spec.snd === 3 ? 1.4 : 1));
        return true;
      }
    }
    if (car && !target && car.t <= best + 1e-3) {
      const clear = game.camera_clear(hand.x, hand.y, hand.z, end.x, end.y, end.z);
      if (clear > 0.97) {
        if (!gas) addDamage(car.c, CAR_HALF[car.c.t], end.x, end.z, 5.5, 0.6);
        if (!gas) this.round(hand, end, 'car', tracer);
        this.carHit(car.c, spec.dmg);
        if (!gas) this.onGlassShot?.(hand, end, this.arsenal.cur, false, car.c);
        return false;
      }
    }
    let wallHit = false;
    if (target) {
      const clear = game.camera_clear(hand.x, hand.y, hand.z, end.x, end.y, end.z);
      if (clear < 0.97) {
        end = hand.clone().lerp(end, clear);
        target = null;
        wallHit = true;
      }
    } else {
      // Nobody in the way: on to the ground (if it was aimed down) or the first wall.
      const far = o.clone().add(d.clone().multiplyScalar(Math.min(best, spec.range)));
      const clr = game.camera_clear(hand.x, hand.y, hand.z, far.x, far.y, far.z);
      end = hand.clone().lerp(far, clr);
      wallHit = clr < 0.999;
    }
    if (!gas) this.onGlassShot?.(hand, end, this.arsenal.cur, wallHit);
    if (!gas) this.round(hand, end, target ? 'body' : wallHit ? 'wall' : ground ? 'ground' : 'air', tracer);
    // A round through the head counts two and a half times. Anyone a bullet leaves at half or
    // less goes down where they stand (`wound`).
    const dmg = spec.dmg * (head ? 2.5 : 1), along = Math.atan2(d.x, d.z);
    // Where the round lands and which way it travels: the body takes the push at that part.
    const at: [number, number, number] = [end.x, end.y, end.z], dir: [number, number, number] = [d.x, d.y, d.z];
    const blow: Blow = { shove: gas ? 0.4 : 1.2 + spec.dmg * 0.03, lethal: !gas, wound: !gas, stun: spec.stun || undefined, at, dir };
    const tg = target as Body | null;
    if (tg && !gas && (tg.k === 'officer' || tg.k === 'corpse')) {
      const w = tg.k === 'officer' ? tg.o : tg.w;
      (w.kicks ??= []).push(this.victims.roundKick(at, dir, dmg));
    }
    if (tg?.k === 'officer') this.hitOfficer(tg.o, dmg, spec.stun, face);
    else if (tg?.k === 'fled') this.victims.hit(tg.f, dmg, along, { ...blow, tx: px, tz: pz });
    else if (tg?.k === 'ped') this.hitPed(tg.i, dmg, along, blow);
    else if (tg?.k === 'com') this.hitCommuter(tg.c, dmg, along, blow);
    else if (tg?.k === 'clerk') this.hitClerk(tg.c, dmg, along, blow);
    else if (tg?.k === 'rider') this.hitRider(tg.id, dmg, along, blow);
    return tg !== null;
  }

  /** A round fired from `from` that ended at `to`: the muzzle flash (once a shot) and its streak. */
  private round(from: THREE.Vector3, to: THREE.Vector3, hit: RoundHit, flash = true) {
    if (flash) this.gear.shot(from, to, false);
    this.onRound?.(from, to, hit);
  }

  // ------------------------------------------------------------------ for play/acts.ts
  /**
   * A blow that is not a swing or a round (a thrown bottle or stone, a fire, a shove): everyone
   * standing within `r` m of (x, y, z) takes `dmg` from direction `from`. `w` is what it counts as
   * for the bystanders. Returns how many it struck (corpses not counted).
   */
  strike(x: number, y: number, z: number, r: number, dmg: number, from: number, o: Blow, w: WeaponId, crime: string | null = null): number {
    const hits: Body[] = [];
    this.eachBody((bx, by, bz, _lying, b) => {
      if (Math.abs(by + 0.9 - y) > 1.6 && Math.abs(by - y) > 1.2) return;
      if (Math.hypot(bx - x, bz - z) <= r) hits.push(b);
    });
    // passengers' places shift as they leave them: highest id first
    hits.sort((a, b) => (a.k === 'rider' && b.k === 'rider' ? b.id - a.id : 0));
    for (const b of hits) {
      if (b.k === 'officer') this.hitOfficer(b.o, dmg, o.stun ?? 0, from);
      else if (b.k === 'fled') this.victims.hit(b.f, dmg, from, { ...o, tx: x, tz: z });
      else if (b.k === 'ped') this.hitPed(b.i, dmg, from, o);
      else if (b.k === 'com') this.hitCommuter(b.c, dmg, from, o);
      else if (b.k === 'clerk') this.hitClerk(b.c, dmg, from, o);
      else if (b.k === 'rider') this.hitRider(b.id, dmg, from, o);
    }
    if (hits.length) {
      this.onViolence?.(this.pv[0], this.pv[2], w);
      if (crime && this.witnesses(x, z, this.cv, 14, y) >= 1) this.crime(1, crime);
      if (y > -1) this.d.game.scare_pedestrians(x, z, 8, 5);
    }
    return hits.length;
  }

  /** Crowd people within `r` m of (x, z) (who saw it). */
  watchers(x: number, z: number, r = 14) {
    return this.witnesses(x, z, this.cv, r);
  }

  /**
   * A vehicle catches fire (a petrol bomb, a burning patch under it): a traffic car is abandoned
   * and burns, a parked one is knocked loose first; the fuel goes up some seconds later (stepFire).
   */
  ignite(c: CarInst, byPlayer = true) {
    if (c.t >= 12) return;
    const parked = this.d.cars.parkedCars.includes(c);
    if (parked) {
      this.d.cars.takeParked(c);
      const mine = this.left.indexOf(c), fl = this.fleet.indexOf(c);
      if (mine >= 0) this.left.splice(mine, 1);
      else if (fl >= 0) this.fleet.splice(fl, 1);
      else this.d.game.clear_footprint(c.x, c.z, CAR_HALF[c.t][1] + 0.35);
      const m = c as Car;
      m.v = 0;
      m.steer = m.stuck = m.back = 0;
      m.wreckT = 0;
      this.body(m);
      m.vx = m.vz = 0;
      this.wrecks.push(m);
    }
    const m = c as Car;
    m.eng = Math.max(m.eng ?? 0, 101);
    if (byPlayer) m.blame = true;
  }

  /** Everyone a round or a blow could land on, with where they are (`lying`: on the ground). */
  private eachBody(f: (x: number, y: number, z: number, lying: boolean, b: Body) => void, corpses = false) {
    const py = this.pv[1];
    for (const o of this.officers) {
      if (!o.down) f(o.x, o.y, o.z, false, { k: 'officer', o });
      else if (corpses && o.rag) f(o.x, o.y, o.z, true, { k: 'corpse', w: o });
    }
    for (const v of this.victims.list) {
      if (!v.dead) f(v.x, v.y, v.z, v.st === 'down', { k: 'fled', f: v });
      else if (corpses && v.rag) f(v.x, v.y, v.z, true, { k: 'corpse', w: v });
    }
    for (let i = 0, k = 0; k < this.cv.length; i++, k += 4) {
      if (this.cv[k] < 1e5) f(this.cv[k], this.crowdY[i] ?? py, this.cv[k + 1], false, { k: 'ped', i });
    }
    for (const c of this.commuters?.list ?? []) f(c.x, c.y, c.z, false, { k: 'com', c });
    for (const c of this.clerks?.targets ?? []) f(c.x, c.y, c.z, false, { k: 'clerk', c });
    if (this.riding) for (const r of this.train?.targets() ?? []) f(r.x, r.y - (r.seated ? 0.45 : 0), r.z, false, { k: 'rider', id: r.id });
  }

  /**
   * Who a gun fired from the hip goes to: the person nearest the heading `face`, within a
   * narrow band ahead and in plain sight (the lock GTA: San Andreas gives its handguns). Returns
   * the point on their chest, or null when nobody is there.
   */
  hipTarget(face: number, range: number): THREE.Vector3 | null {
    const { game } = this.d;
    const px = this.pv[0], py = this.pv[1], pz = this.pv[2];
    const fx = Math.sin(face), fz = Math.cos(face), far = Math.min(range, 45);
    const found: { s: number; p: THREE.Vector3 }[] = [];
    this.eachBody((x, y, z, lying) => {
      const dx = x - px, dz = z - pz;
      const ahead = dx * fx + dz * fz;
      // (below ground nobody through the slab; from a deck or a roof those down in the street too)
      if (ahead < 0.5 || ahead > far || Math.abs(y - py) > (py < -1 ? 3 : 7) || (y < -1.5 && py > -0.5)) return;
      const side = Math.abs(dx * fz - dz * fx);
      if (side > Math.max(0.9, ahead * 0.17)) return;
      found.push({ s: side / (0.9 + ahead * 0.17) + ahead * 0.012 + (lying ? 0.5 : 0), p: new THREE.Vector3(x, y + (lying ? 0.25 : 1.15), z) });
    });
    found.sort((a, b) => a.s - b.s);
    for (const c of found.slice(0, 5)) {
      if (game.camera_clear(px, py + 1.38, pz, c.p.x, c.p.y, c.p.z) > 0.97) return c.p;
    }
    return null;
  }

  /**
   * The way a round goes. Aimed (right mouse held), it goes to the first thing under the
   * crosshair beyond the hero, so muzzle and camera agree. From the hip (or the driver's seat)
   * it goes to `hipTarget`, else level along the camera's heading, and up when the camera looks up.
   */
  private aimDir(ray: { o: THREE.Vector3; d: THREE.Vector3; hip?: boolean } | null, face: number, o: THREE.Vector3, hand: THREE.Vector3, range: number): THREE.Vector3 {
    const flat = new THREE.Vector3(Math.sin(face), 0, Math.cos(face));
    if (!ray) return flat;
    const { game } = this.d;
    if (ray.hip) {
      const t = this.hipTarget(face, range);
      if (t) return t.sub(o).normalize();
      flat.y = Math.max(0, ray.d.y);
      return flat.normalize();
    }
    // Along the camera's ray, from just past the hero: the nearest body, car, wall or the ground.
    // The ray is the one drawn (render/terrain.ts): from the lifted eye through the bent world;
    // what it meets is put back in the local frame, where the round flies.
    if (terrainOn()) return this.aimBent(ray, o, range);
    const start = Math.max(0.5, o.clone().sub(ray.o).dot(ray.d) + 0.4);
    const from = ray.o.clone().addScaledVector(ray.d, start);
    let best = range;
    this.eachBody((x, y, z, lying) => {
      const c = new THREE.Vector3(x, y + (lying ? 0.25 : 1.0), z).sub(from);
      const t = c.dot(ray.d);
      if (t < 0 || t >= best) return;
      const perp = c.sub(ray.d.clone().multiplyScalar(t));
      const r = Math.hypot(perp.x, perp.z);
      if (lying ? r > 0.8 || Math.abs(perp.y) > 0.3 : r > 0.45 || Math.abs(perp.y) > 0.75) return;
      best = t;
    });
    best = Math.min(best, Math.max(0, level.rayFloor(from, ray.d, best)));
    const car = this.carOnRay(from, ray.d, best, this.car);
    if (car) best = Math.min(best, car.t);
    const far = from.clone().addScaledVector(ray.d, best);
    const at = from.clone().lerp(far, game.camera_clear(from.x, from.y, from.z, far.x, far.y, far.z));
    const dir = at.sub(o);
    // Something right at the muzzle: the crosshair's own direction will do.
    return dir.length() < 1.2 ? ray.d.clone() : dir.normalize();
  }

  /** aimDir on the land's heights: the crosshair's ray marched through the drawn (bent) world. */
  private aimBent(ray: { o: THREE.Vector3; d: THREE.Vector3 }, o: THREE.Vector3, range: number): THREE.Vector3 {
    const { game } = this.d;
    const h = viewLift();
    const ow = ray.o.clone();
    ow.y += h;
    const ol = o.clone();
    ol.y += terrainW(o.x, o.y, o.z);
    const start = Math.max(0.5, ol.sub(ow).dot(ray.d) + 0.4);
    const from = ow.clone().addScaledVector(ray.d, start);
    let best = range;
    this.eachBody((x, y, z, lying) => {
      const by = y + (lying ? 0.25 : 1.0);
      const c = new THREE.Vector3(x, by + terrainW(x, by, z), z).sub(from);
      const t = c.dot(ray.d);
      if (t < 0 || t >= best) return;
      const perp = c.sub(ray.d.clone().multiplyScalar(t));
      const r = Math.hypot(perp.x, perp.z);
      if (lying ? r > 0.8 || Math.abs(perp.y) > 0.3 : r > 0.45 || Math.abs(perp.y) > 0.75) return;
      best = t;
    });
    // the drawn ground (the floor he stands on, lifted as the world is there; past the edge of a deck
    // or a roof the one below it)
    let gy = level.floorAt(this.pv[0], this.pv[2]);
    for (let t = 0; t < best; t += t < 40 ? 0.5 : 2) {
      const x = from.x + ray.d.x * t, z = from.z + ray.d.z * t;
      if (from.y + ray.d.y * t >= gy + terrainW(x, gy, z)) continue;
      const g = level.floorAt(x, z, gy);
      if (g > gy - 0.4) {
        best = t;
        break;
      }
      gy = g;
    }
    const fromL = from.clone();
    fromL.y = toLocalY(fromL.x, fromL.y, fromL.z);
    const toL = (t: number) => {
      const p = from.clone().addScaledVector(ray.d, t);
      p.y = toLocalY(p.x, p.y, p.z);
      return p;
    };
    let far = toL(best);
    const dl = far.clone().sub(fromL);
    const len = dl.length();
    if (len > 1e-3) {
      const car = this.carOnRay(fromL, dl.clone().divideScalar(len), len, this.car);
      if (car) far = fromL.clone().addScaledVector(dl, car.t / len);
    }
    const at = fromL.clone().lerp(far, game.camera_clear(fromL.x, fromL.y, fromL.z, far.x, far.y, far.z));
    const dir = at.sub(o);
    return dir.length() < 1.2 ? far.sub(o).normalize() : dir.normalize();
  }

  /**
   * The first vehicle a ray passes through (its box, up to roof height), skipping `skip`.
   * Marched in 0.25 m steps along the ray: exact enough for car-sized boxes.
   */
  private carOnRay(o: THREE.Vector3, d: THREE.Vector3, len: number, skip: CarInst | null): { c: CarInst; t: number } | null {
    let best: { c: CarInst; t: number } | null = null;
    const cars: CarInst[] = [...this.d.traffic.cars, ...this.solids()];
    // Parked cars near the ray's start take rounds too (their windows break: play/glass.ts carShot).
    const reach = Math.min(len, 140) + 6;
    for (const c of this.d.cars.parkedCars) if (Math.abs(c.x - o.x) < reach && Math.abs(c.z - o.z) < reach && !cars.includes(c)) cars.push(c);
    for (const c of cars) {
      if (c === skip) continue;
      const h = CAR_HALF[c.t];
      const r = Math.hypot(h[0], h[1]);
      // Closest approach of the ray to the car's centre, then march through its circle.
      const tc = (c.x - o.x) * d.x + (c.z - o.z) * d.z;
      const dh = Math.hypot(d.x, d.z) || 1;
      const mid = tc / (dh * dh);
      const cx = o.x + d.x * mid - c.x, cz = o.z + d.z * mid - c.z;
      if (cx * cx + cz * cz > r * r) continue;
      const top = ((c as { y?: number }).y ?? this.d.game.ground_y(c.x, c.z)) + (c.t === 5 ? 3.1 : c.t === 4 || c.t === 8 ? 2.1 : 1.5);
      for (let t = Math.max(0, mid - r / dh); t <= Math.min(len, mid + r / dh); t += 0.25) {
        if (best && t >= best.t) break;
        const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t;
        if (y > top || y < top - 3.6) continue; // (over it, or under the deck it is on)
        const [lx, lz] = local(c, x, z);
        if (Math.abs(lx) < h[0] && Math.abs(lz) < h[1]) {
          best = { c, t };
          break;
        }
      }
    }
    return best;
  }

  /** The player's rounds into a vehicle: engine damage builds up (see stepFire). */
  private carHit(c: CarInst, dmg: number) {
    const k = c as Car;
    k.eng = (k.eng ?? 0) + dmg * 0.25;
    k.blame = true;
  }

  /**
   * Engines: a vehicle's engine health is 100 less its engine damage (rounds, blasts) and the crush
   * over the engine bay (front; the bus's is at the back). Under 45 it smokes, under 20 black
   * smoke, at 0 it catches fire and after six seconds the fuel goes up. Bicycles have no engine.
   */
  private stepFire(dt: number) {
    const list: Car[] = [...(this.d.traffic.cars as unknown as Car[]), ...(this.solids() as Car[])];
    if (this.car) list.push(this.car);
    for (const c of list) {
      if (c.t >= 12) continue;
      const d = c.dmg;
      if (c.burnt) {
        // Burnt out: flames die down to a smoulder.
        c.fireT = (c.fireT ?? 0) + dt;
        if (c.fireT < 40) this.emitSmoke(c, dt, c.fireT < 15 ? 2 : 1, 0.25);
        continue;
      }
      if (!d && !c.eng) continue;
      const bay = d ? (c.t === 5 ? d[1] : d[0]) : 0;
      const side = d ? (c.t === 5 ? d[0] : d[1]) + d[2] + d[3] : 0;
      const eh = 100 - bay * (c.t >= TWO ? 400 : 150) - side * 25 - (c.eng ?? 0);
      if (eh <= 0) {
        if (c.fireT === undefined) {
          c.fireT = 0;
          if (c === this.car) this.d.hud.toast('차에 불이 붙었습니다! 빨리 내리세요 (F)', 2600);
          // A driver in traffic stops and abandons it.
          else if ((this.d.traffic.cars as unknown as Car[]).includes(c)) {
            c.v = 0;
            this.wreck(c);
            c.vx = c.vz = 0;
          }
        }
        c.fireT += dt;
        this.emitSmoke(c, dt, 2, 0.06);
        if (c.fireT > 6) this.explodeCar(c);
      } else if (eh < 45) this.emitSmoke(c, dt, eh < 20 ? 1 : 0, eh < 20 ? 0.12 : 0.3);
    }
  }

  private emitSmoke(c: Car, dt: number, k: number, every: number) {
    c.smokeT = (c.smokeT ?? 0) - dt;
    if (c.smokeT > 0) return;
    c.smokeT = every;
    const hl = CAR_HALF[c.t][1];
    const [x, z] = world(c, 0, c.t === 5 ? -hl * 0.8 : hl * 0.65);
    this.smoke.push({ x, y: (c.y ?? this.d.game.ground_y(c.x, c.z)) + (c.t === 5 ? 2.6 : 1.0), z, k });
  }

  /** The fuel goes up: a blast at the car, which is left a charred shell. */
  private explodeCar(c: Car) {
    const paint = c.color;
    c.burnt = true;
    c.fireT = 0;
    c.color = 0x1d1c1a;
    c.v = 0;
    // Whoever was at the wheel is gone.
    if (c !== this.car) c.empty = true;
    const y = c.y ?? this.d.game.ground_y(c.x, c.z);
    if (c === this.car) {
      // Still inside: the blast is survivable only with luck and armour.
      this.damage(150, 0.25);
    }
    const pi = this.police.indexOf(c);
    if (pi >= 0) {
      this.police.splice(pi, 1);
      this.officers = this.officers.filter((o) => o.car !== c || (o.down = true));
      this.wrecks.push(c);
    }
    // The player's doing only if they shot it, rammed it or blew it up (see Car.blame): a car
    // that the police shot up, or that caught from someone else's blast, is not their crime.
    this.explode(c.x, y, c.z, 0.8, !!c.blame, '차량 폭파');
    const b = this.blasts[this.blasts.length - 1];
    if (b) Object.assign(b, { car: c, paint });
  }

  /** The helicopter is hit: at zero it loses its tail rotor and comes down. */
  private hitHeli(dmg: number, byPlayer = true) {
    const h = this.heli;
    if (!h || h.fall !== undefined) return;
    h.hp -= dmg;
    this.events.push({ k: 'punchHit' });
    if (h.hp <= 0) {
      h.fall = 0;
      h.blame = byPlayer;
      this.d.hud.toast('경찰 헬기 격추!', 2200);
      if (byPlayer) this.crime(1, '경찰 헬기 격추');
    }
  }

  private hitOfficer(o: Officer, dmg: number, stun: number, from: number) {
    o.yaw = from + Math.PI;
    if (stun) o.stun = Math.max(o.stun ?? 0, stun);
    else {
      o.hp = (o.hp ?? 100) - dmg;
      if (o.hp <= 0) o.downT = 60;
      else o.stun = Math.max(o.stun ?? 0, dmg > 30 ? 1.5 : 0.35);
    }
    o.down = (o.downT ?? 0) > 0 || (o.stun ?? 0) > 0;
    this.crime(o.downT ? 2 : 1, o.downT ? '경찰관 제압' : '공무집행방해');
  }

  /** Detonator: every charge set goes off, nearest first (a short ripple). Returns how many. */
  detonate(): number {
    if (!this.charges.length || this.state !== 'play') return 0;
    const n = this.charges.length;
    for (const c of this.charges.splice(0)) this.explode(c.x, c.y, c.z, 1, true);
    this.events.push({ k: 'c4beep' });
    if (!this.arsenal.c4 && this.arsenal.cur === 'c4') this.arsenal.cycle(1);
    return n;
  }

  /**
   * A blast at (x, y, z), `k` = strength (1: a brick of C4). Vehicles within 10 m are crushed on
   * the side facing it and thrown; people within 13 m are knocked flat; the player within 8 m is
   * hurt (armour soaks a third). Heard across the district: three stars, but only when the
   * player set it off (`byPlayer`: their charge, or a car they shot, rammed or blew up). Someone
   * else's blast is no crime of theirs, and neither is what it does: the cars it sets alight and
   * the people it kills are not put down to them.
   */
  explode(x: number, y: number, z: number, k = 1, byPlayer = false, why = '폭발물 사용') {
    const { game, people, traffic } = this.d;
    const R = 10 * k;
    this.blasts.push({ x, y, z, r: R });
    const px = this.pv[0], py = this.pv[1], pz = this.pv[2];
    const dp = Math.hypot(px - x, py - y, pz - z);
    this.shake = Math.max(this.shake, Math.min(1, 1.6 - dp / 40));
    this.events.push({ k: 'boom', v: Math.max(0.15, Math.min(1, 1.3 - dp / 120)) });
    // Parked cars near the blast are knocked loose (out of the collision grid) and join the wrecks.
    for (const c of [...this.d.cars.parkedCars]) {
      if (Math.hypot(c.x - x, c.z - z) > R * 0.9 || c.t >= TWO || !level.same(c.y, y, 4)) continue;
      this.knockLoose(c, byPlayer);
    }
    // Vehicles: crush and fling (traffic leaves its lane as a wreck).
    for (const c of [...traffic.cars, ...this.solids(), ...(this.car ? [this.car] : [])]) {
      const dx = c.x - x, dz = c.z - z, d = Math.hypot(dx, dz);
      if (d > R || Math.abs(((c as { y?: number }).y ?? game.ground_y(c.x, c.z)) - y) > 4) continue;
      const f = 1 - d / R;
      const h = CAR_HALF[c.t];
      // The contact point: where the blast meets the body (pulled onto its outline).
      const tx = x + (dx / (d || 1)) * Math.max(0, d - Math.min(h[0], h[1])), tz = z + (dz / (d || 1)) * Math.max(0, d - Math.min(h[0], h[1]));
      addDamage(c, h, tx, tz, 8 + 34 * f, HARD.wall * 1.2);
      (c as Car).eng = ((c as Car).eng ?? 0) + 110 * f;
      const m = c === this.car ? (c as Car) : this.wreck(c);
      if (byPlayer) m.blame = true;
      if (m.vx === undefined) this.body(m);
      const push = (14 * f * f * 1500) / MASS[c.t];
      m.vx = (m.vx ?? 0) + (dx / (d || 1)) * push;
      m.vz = (m.vz ?? 0) + (dz / (d || 1)) * push;
      m.w = (m.w ?? 0) + (Math.random() - 0.5) * 3 * f;
      if (m === this.car) {
        this.sync(m);
        this.damage(70 * f * f, 0.33);
      }
    }
    if (this.heli && Math.hypot(this.heli.x - x, this.heli.y - y, this.heli.z - z) < R * 0.8) this.hitHeli(999, byPlayer);
    // People: everyone near is thrown flat (bodies already lying are thrown too: the ragdolls).
    this.victims.onBlast?.(x, y, z, R);
    for (const o of this.officers) {
      if (Math.hypot(o.x - x, o.z - z) > R * 1.1 || Math.abs(o.y - y) > 4) continue;
      o.hp = 0;
      o.downT = 60;
      o.down = true;
    }
    // Thrown outwards and up, hurt by how close they were: 220 at the centre, nothing at the
    // edge. The blast catches the whole body, so it tumbles either way.
    const blast = (dx: number, dz: number) => {
      const f = Math.max(0, 1 - Math.hypot(dx, dz) / (R * 1.3));
      const turn = (Math.sin(dx * 12.9898 + dz * 78.233) * 43758.5453) % 1;
      return { dmg: 220 * f * f, from: Math.atan2(dx, dz), o: { shove: 3 + 9 * f, drop: true, lethal: true, lift: f > 0.15 ? 2.5 + 6 * f : 0, spin: (turn < 0 ? -1 : 1) * (2 + 5 * f), world: !byPlayer, blast: true } };
    };
    for (const f of this.victims.list) {
      const dx = f.x - x, dz = f.z - z;
      if (f.dead || dx * dx + dz * dz > (R * 1.3) ** 2 || Math.abs(f.y - y) > 4) continue;
      const b = blast(dx, dz);
      this.victims.hit(f, b.dmg, b.from, { ...b.o, tx: x, tz: z });
    }
    for (let i = 0, j = 0; j < this.cv.length; i++, j += 4) {
      const dx = this.cv[j] - x, dz = this.cv[j + 1] - z;
      if (dx * dx + dz * dz > (R * 1.3) ** 2 || Math.abs((this.crowdY[i] ?? y) - y) > 4) continue;
      const b = blast(dx, dz);
      this.hitPed(i, b.dmg, b.from, b.o);
    }
    for (const c of [...(this.commuters?.list ?? [])]) {
      const dx = c.x - x, dz = c.z - z;
      if (dx * dx + dz * dz > (R * 1.3) ** 2 || Math.abs(c.y - y) > 4) continue;
      const b = blast(dx, dz);
      this.hitCommuter(c, b.dmg, b.from, b.o);
    }
    for (const c of this.clerks?.targets ?? []) {
      const dx = c.x - x, dz = c.z - z;
      if (dx * dx + dz * dz > (R * 1.3) ** 2 || Math.abs(c.y - y) > 4) continue;
      const b = blast(dx, dz);
      this.hitClerk(c, b.dmg, b.from, b.o);
    }
    // Passengers of the car the player rides (room coordinates, as the blast's while aboard).
    if (this.riding) {
      const rs = (this.train?.targets() ?? []).filter((t) => (t.x - x) ** 2 + (t.z - z) ** 2 < (R * 1.3) ** 2 && Math.abs(t.y - y) < 4).sort((a, b) => b.id - a.id);
      for (const t of rs) {
        const b = blast(t.x - x, t.z - z);
        this.hitRider(t.id, b.dmg, b.from, b.o);
      }
    }
    if (y < -1) this.commuters?.panic(x, z, y);
    this.clerks?.alarm(x, z, y, 2);
    // (from down in a station the street feels it only right over it)
    game.scare_pedestrians(x, z, y < -3 ? 20 : 70, 12);
    for (const v of this.victims.list) if (y > -3 === v.y > -3) this.victims.scare(v, x, z);
    if (!this.car && dp < R * DURABLE.blast.reach) {
      const f = 1 - dp / (R * DURABLE.blast.reach);
      this.damage(blastDamage(f), 0.33);
      if (!this.tumble?.blast(f, (px - x) / (dp || 1), (pz - z) / (dp || 1), px, py, pz)) this.stunT = Math.max(this.stunT, 0.8 + 1.6 * f);
      this.events.push({ k: 'hitByCar' });
    }
    // in a train or a station: terror on the subway, as high as it goes at once
    const inStation = !this.riding && Math.abs(y) > 0.5 && level.isStation(x, z, y);
    if (byPlayer) this.crime(this.riding || inStation ? 4 : Math.max(1, 3 - this.stars), this.riding ? '열차 내 폭발물 사용' : inStation ? '역사 내 폭발물 사용' : why);
  }

  /**
   * A black-market purchase at `k` times the list price (1.5 for one visit after the dealer had
   * to shoot). Returns the dealer's toast line, or null when the money is short.
   */
  buy(what: 'pistol' | 'smg' | 'shotgun' | 'rifle' | 'c4' | 'grenade' | 'molotov' | 'vest' | `ammo:${WeaponId}`, k = 1): string | null {
    const a = this.arsenal;
    const price = Math.round((what.startsWith('ammo:') ? BM_PRICES.ammo[what.slice(5) as WeaponId] ?? 0 : BM_PRICES[what as 'c4']) * k);
    if (this.money < price) return null;
    this.money -= price;
    this.events.push({ k: 'cash' });
    if (what === 'vest') {
      this.armor = 100;
      this.events.push({ k: 'armor' });
      return '방탄복 착용 · 방어 100';
    }
    if (what === 'grenade' || what === 'molotov') {
      a.give(what, what === 'grenade' ? 2 : 3);
      return `${WEAPONS[what].name} · 지금 ${a.reserve[what]}개 (우클릭 궤적, 좌클릭 투척)`;
    }
    if (what === 'c4') {
      a.give('c4', 1);
      return `C4 폭약 1개 · 지금 ${a.c4}개 (좌클릭 설치, X 기폭)`;
    }
    if (what.startsWith('ammo:')) {
      const w = what.slice(5) as WeaponId;
      a.reserve[w] = (a.reserve[w] ?? 0) + (AMMO_BOX[w] ?? 0);
      return `${WEAPONS[w].name} 탄약 ${AMMO_BOX[w]}발`;
    }
    const w = what as WeaponId;
    const had = a.owned.includes(w);
    a.give(w, WEAPONS[w].mag * 2);
    return had ? `${WEAPONS[w].name} 탄창 두 개분 추가` : `${WEAPONS[w].name} · ${WEAPONS[w].mag * 2}발${WEAPONS[w].auto ? ' (좌클릭 누르고 있으면 연사)' : ''}`;
  }

  /** R: reload the gun in hand. */
  reload() {
    if (this.arsenal.reload()) this.events.push({ k: 'reload' });
  }

  /**
   * E near an officer who is out cold: take his revolver (five rounds). Returns true if done.
   */
  loot(): boolean {
    const px = this.pv[0], pz = this.pv[2];
    const o = this.officers.find((q) => (q.downT ?? 0) > 0 && !q.looted && Math.hypot(q.x - px, q.z - pz) < 1.6 && level.with(q.y));
    if (!o) return false;
    o.looted = true;
    this.arsenal.give('revolver', 5);
    this.d.hud.toast('경찰관의 38구경 리볼버를 빼앗았습니다 · 5발', 2400);
    this.crime(2, '경찰 총기 탈취');
    return true;
  }

  /** The nearest knocked-out officer with a gun to take (for the on-screen hint). */
  lootable() {
    const px = this.pv[0], pz = this.pv[2];
    return this.officers.some((q) => (q.downT ?? 0) > 0 && !q.looted && Math.hypot(q.x - px, q.z - pz) < 1.6 && level.with(q.y));
  }

  /** Goods handed over by a 가지마켓 deal. Returns the toast line. */
  grant(g: Goods): string {
    const a = this.arsenal;
    switch (g) {
      case 'revolver':
        a.give('revolver', 5);
        return '38구경 리볼버 · 5발 (우클릭 조준, 좌클릭 사격, R 재장전)';
      case 'ammo':
        a.reserve.revolver = (a.reserve.revolver ?? 0) + 12;
        return '38구경 실탄 12발';
      case 'gasgun':
        a.give('gasgun', 12);
        return '가스총 · 12발 (맞으면 4초 쓰러짐)';
      case 'stungun':
        a.give('stungun');
        return '전기충격기 (근접, 5초 기절)';
      case 'vest':
        this.armor = 100;
        return '방탄복 착용 · 방어 100';
      case 'burner':
      case 'plates':
        a.items[g] = (a.items[g] ?? 0) + 1;
        return `${ITEM_NAMES[g]} · M 소지품에서 사용`;
      case 'box': {
        const r = Math.random();
        if (r < 0.4) {
          this.money += 1500000;
          return '상자 안에 현금 다발이... ₩1,500,000';
        }
        if (r < 0.7) {
          a.give('revolver', 3);
          return '상자 안에 녹슨 리볼버 · 3발';
        }
        this.crime(3, '상자에 GPS 추적기가 들어 있었습니다');
        return '상자 안에 경찰 GPS 추적기가... 함정이었습니다';
      }
      default:
        return '';
    }
  }

  /** M menu: use an item. Returns the toast line. */
  useItem(it: ItemId): string {
    const a = this.arsenal;
    if (!a.items[it]) return '가진 게 없습니다';
    if (it === 'burner') {
      if (this.stars === 0) return '지금은 쓸 일이 없습니다';
      a.items[it]!--;
      this.stars = Math.max(0, this.stars - 1);
      this.d.hud.setWanted(this.stars, true);
      return '대포폰으로 허위 신고 · 수배 한 단계 낮아짐';
    }
    if (!this.car || this.car.t >= TWO) return '차에 탄 상태에서만 쓸 수 있습니다';
    if (this.stars > 3) return '수배가 너무 높아 소용없습니다 (★3 이하)';
    a.items[it]!--;
    this.stars = 0;
    this.d.hud.setWanted(0, true);
    return '번호판을 바꿔 달았습니다 · 수배 해제';
  }

  /** The description the police have fits no one any more (play/bodyshop.ts). */
  loseHeat() {
    this.stars = 0;
    this.unseen = 0;
    this.rushT = 0;
    this.d.hud.setWanted(0, true);
  }

  crime(stars: number, why: string) {
    if (this.god || this.ghost) return;
    const before = this.stars;
    this.events.push({ k: 'crime', v: stars });
    this.stars = Math.min(5, Math.max(this.stars, Math.min(5, this.stars + stars)));
    this.unseen = 0;
    if (this.stars > before) this.d.hud.toast(`${why} · 수배 ${'★'.repeat(this.stars)}`);
  }

  /**
   * Someone called 112 about the player: the wanted level goes to at least `stars` at once (no
   * adding up with what the same blow already counted) and the police hurry.
   */
  report(stars: number, why: string) {
    if (this.god || this.ghost) return;
    const before = this.stars;
    this.stars = Math.min(5, Math.max(this.stars, stars));
    this.unseen = 0;
    this.rushT = 60;
    this.events.push({ k: 'crime', v: this.stars });
    if (this.stars > before) this.d.hud.toast(`${why} · 수배 ${'★'.repeat(this.stars)}`, 3200);
  }

  /** The police are told where the player is (or is heading) while out of their sight. */
  tipOff(x: number, z: number) {
    this.lastSeen = { x, y: 0, z };
    this.unseen = 0;
  }

  /**
   * A small blow to the player on foot (a cane, an umbrella, a drunk's swing, a shove): `dmg`
   * health, a stagger and a push of `push` metres along `from` (radians, the way the force goes).
   */
  jolt(dmg: number, from: number, push: number) {
    if (this.state !== 'play' || this.car) return;
    if (dmg > 0) this.damage(dmg, 0.5);
    this.staggerT = 0.45;
    this.shake = Math.max(this.shake, 0.06 + push * 0.05);
    const { game } = this.d;
    const px = this.pv[0], pz = this.pv[2];
    // Pushed as far as the walls of the level he is on let him, and never over an edge.
    if (push > 0 && !this.riding) {
      const y = this.pv[1];
      const r = level.put(px + Math.sin(from) * push, pz + Math.cos(from) * push, y, 0.3);
      if (Math.abs(r[2] - y) < 0.8 || level.place === 'street' || level.place === 'roof') game.place_player(r[0], r[1], this.pv[3], this.pv[4]);
    }
  }

  /**
   * Glass the player broke (play/glass.ts): those near hear it and shy away; a shop front is
   * property damage when anyone saw (`loud` 1 for a break, less for a crack).
   */
  glassBroken(x: number, y: number, z: number, shop: boolean, loud: number) {
    const { game } = this.d;
    if (y > -1) game.scare_pedestrians(x, z, 6 + 10 * loud, 3 + 3 * loud);
    else this.commuters?.panic(x, z, y);
    if (shop && loud >= 1) this.clerks?.alarm(x, z, y, 1);
    if (loud >= 1 && this.witnesses(x, z, this.cv, 14, y) >= (shop ? 1 : 2)) this.crime(1, '재물손괴');
  }

  /** How many people within `r` of (x, z) see what happens at height `y`: those of that level (the
   * street's, or the station's; nobody in the street sees down into a station). */
  private witnesses(x: number, z: number, cv: Float32Array, r = 14, y = this.pv[1]) {
    let n = 0;
    for (let i = 0; i < cv.length; i += 4) if (Math.abs(cv[i] - x) < r && Math.abs(cv[i + 1] - z) < r && level.same(this.crowdY[i >> 2], y, 4) && Math.hypot(cv[i] - x, cv[i + 1] - z) < r) n++;
    for (const c of this.commuters?.list ?? []) if (level.same(c.y, y) && Math.hypot(c.x - x, c.z - z) < r) n++;
    return n;
  }

  // ------------------------------------------------------------------ enter / exit
  /** F pressed. `p` = player x, z. */
  use(px: number, pz: number, cv: Float32Array, py = this.pv[1]) {
    if (this.state !== 'play' || this.anim) return;
    if (this.car) return this.exit();
    let best: { c: CarInst; d: number; moving: boolean } | null = null;
    const consider = (c: CarInst, moving: boolean) => {
      if ((c as Car).burnt || (c as Car).sinkT !== undefined) return;
      if (!level.same(c.y, py)) return; // (on the street over a station, on a deck over the player, in a tunnel under)
      const [hw, hl] = CAR_HALF[c.t];
      const [lx, lz] = local(c, px, pz);
      if (Math.abs(lx) > hw + 1.5 || Math.abs(lz) > hl + 0.6) return;
      const dd = Math.hypot(c.x - px, c.z - pz);
      if (!best || dd < best.d) best = { c, d: dd, moving };
    };
    for (const c of this.d.cars.parkedCars) consider(c, false);
    for (const c of this.d.traffic.cars) if ((c as unknown as Car).v < 10) consider(c, true);
    // Nothing is off limits: a police car (its crew is dragged out) or a car knocked off the road.
    for (const c of this.police) if (Math.abs(c.v) < 10) consider(c, false);
    for (const c of this.wrecks) if (Math.abs(c.v) < 10) consider(c, false);
    if (!best) return this.d.hud.toast('근처에 탈 수 있는 차가 없습니다', 1500);
    const { c, moving } = best as { c: CarInst; moving: boolean };
    const pi = this.police.indexOf(c as Car), wi = this.wrecks.indexOf(c as Car);
    if (pi >= 0 || wi >= 0) {
      let driver: Officer | undefined;
      if (pi >= 0) {
        const p = this.police[pi];
        // (with its crew still in it: the partner is out at once, the driver goes the way of any other)
        if (!p.crew) driver = this.crewOut(p, true);
        this.police.splice(pi, 1);
        this.events.push({ k: 'jack' });
        this.crime(2, '경찰차 탈취');
      } else {
        this.wrecks.splice(wi, 1);
        this.d.hud.toast('버려진 차를 탔습니다', 1500);
      }
      this.board(c, false, px, pz, driver);
      return;
    }
    const mine = this.left.includes(c);
    // A 또롱이 in a station dock is rented, not stolen (one-hour pass from the balance).
    if (!moving && c.t === TTAREUNGI && this.rent && !mine && this.stationAt(c.x, c.z)) return this.d.hud.toast('이미 또롱이를 빌려 타는 중입니다', 1600);
    const docked = !moving && c.t === TTAREUNGI && !this.rent && this.stationAt(c.x, c.z);
    if (docked) {
      if (this.money < RENT_FEE) return this.d.hud.toast(`잔액이 부족합니다 · 또롱이 1시간권 ₩${RENT_FEE.toLocaleString('ko-KR')}`, 2000);
      this.money -= RENT_FEE;
      this.rent = { min: 0, warned: 0 };
      this.d.cars.takeParked(c);
      if (mine) this.left.splice(this.left.indexOf(c), 1);
      this.d.hud.toast(`또롱이 대여 · 1시간권 ₩${RENT_FEE.toLocaleString('ko-KR')} · 아무 대여소에나 반납하세요`, 2600);
      this.board(c, false, px, pz);
      return;
    }
    if (moving) {
      this.d.traffic.take(c as never);
      this.events.push({ k: 'jack' });
      this.crime(1, '차량 강탈');
    } else {
      this.d.cars.takeParked(c);
      const fl = this.fleet.indexOf(c);
      if (mine) this.left.splice(this.left.indexOf(c), 1);
      else if (fl >= 0) this.fleet.splice(fl, 1);
      // Parked cars from the map are part of the collision grid: drop this one's footprint.
      else if (c.t < TWO) this.d.game.clear_footprint(c.x, c.z, CAR_HALF[c.t][1] + 0.35);
      // Taken from in front of its own station: someone always notices.
      if (fl >= 0) this.crime(2, c.t === 0 ? '순찰차 절도' : c.route === 3 ? '소방차 절도' : '구급차 절도');
      else if (!mine && this.witnesses(c.x, c.z, cv) >= 2) this.crime(1, '차량 절도 목격됨');
      else if (!mine) this.d.hud.toast('차를 훔쳤습니다', 1500);
    }
    this.board(c, moving, px, pz);
  }

  /**
   * F by the cab of the bus the player rides inside (sim/busride.ts): taken from its driver as from
   * the street (the driver is pulled out at the front door and runs off; a crime like any carjack).
   */
  jackFrom(c: CarInst, px: number, pz: number) {
    if (this.state !== 'play' || this.anim || this.car || !this.d.traffic.cars.includes(c as never)) return;
    this.d.traffic.take(c as never);
    this.events.push({ k: 'jack' });
    this.crime(1, '차량 강탈');
    this.board(c, true, px, pz, undefined, true);
  }

  /** `who`: an officer at the wheel (a police car); `aboard`: he already stands inside, by the cab. */
  private board(c: CarInst, moving: boolean, px: number, pz: number, who?: Officer, aboard = false) {
    const k = c as Car;
    this.car = { t: c.t, x: c.x, z: c.z, yaw: c.yaw, color: c.color, route: c.route, seed: c.seed, player: true, v: moving ? k.v * 0.5 : 0, steer: 0, stuck: 0, back: 0, roll: c.roll ?? 0, y: c.y, pitch: c.pitch, under: c.under, dmg: c.dmg, eng: k.eng, fireT: k.fireT, blame: k.blame };
    this.d.game.set_driving(true);
    this.d.traffic.playerBox = CAR_HALF[c.t];
    // Walk (or, taking it from its driver, run) to the door first.
    const jack = moving || !!who;
    const [dx, dz] = aboard ? this.pullSpot(this.car) : this.doorSpot(this.car);
    const dist = Math.hypot(dx - px, dz - pz);
    this.anim = { dir: 'in', t: 0, walk: Math.min(1.4, Math.max(0.15, dist / (jack ? 4.2 : 2.4))), sx: px, sz: pz, jack, pulled: false, aboard };
    if (jack) this.pullOut(this.car, who);
  }

  /** Where he stands to drag the driver out: close in at the open door, beside a bike, in a bus by the cab. */
  private pullSpot(c: CarInst): [number, number] {
    if (c.t === 5) return world(c, -0.02, (DOORS[0][0] + DOORS[0][1]) / 2);
    return this.doorSpot(c, c.t >= TWO ? 0 : -0.2);
  }

  /** The driver of `c` (as drawn at its wheel) about to be hauled out and thrown (play/oust.ts); the passengers get out. */
  private pullOut(c: Car, who?: Officer) {
    const { people } = this.d;
    const seed = (c.seed ??= Math.random());
    const st = SEATS[c.t], bus = c.t === 5, two = c.t >= TWO;
    const floor = (x: number, z: number) => (c.under ? (c.y ?? 0) : level.floorAt(x, z, c.y ?? 0));
    const seat = (lx: number, ly: number, lz: number): [number, number, number, number] => {
      const [x, z] = world(c, lx, lz);
      return [x, ly + (c.y ?? 0) + lz * Math.tan(c.pitch ?? 0), z, c.yaw];
    };
    let drv: Thrown | undefined = who;
    if (!drv) {
      const look = people.driverLook(seed);
      const v = this.victims.adopt({ x: c.x, y: c.y ?? 0, z: c.z, yaw: c.yaw, v: 0, u: 0, seed, civ: true, ...(look ?? { scale: 0.97 }) });
      v.tx = c.x;
      v.tz = c.z;
      drv = v;
    }
    this.oust?.abort();
    this.oust = new Oust(this.victims, {
      who: drv,
      clip: two ? 'ride' : 'drive',
      through: c,
      seat: () => seat(st.d[0], st.d[1], st.d[2]),
      stand: () => {
        const [x, z] = this.pullSpot(c);
        return [x, bus ? (c.y ?? 0) + BUS_FLOOR : floor(x, z), z, c.yaw + (bus ? Math.PI / 2 : -Math.PI / 2)];
      },
      // Out of the driver's door and back along the car; out of a bus through its front door.
      fling: () => c.yaw + (bus ? -Math.PI / 2 : Math.PI / 2 + 0.5),
      speed: bus ? 2.6 : 1.8,
    });
    const [hw] = CAR_HALF[c.t];
    // The others: by the door next to them (a bus: by both doors, one after another).
    const queue = [0, 0];
    for (const [lx, ly, lz, sd, stands] of passengersOf(c).slice(0, 12)) {
      const look = people.riderLook(sd);
      const d = bus ? (lz > 2.4 ? 0 : 1) : 0;
      const v = this.victims.adopt({ x: c.x, y: c.y ?? 0, z: c.z, yaw: c.yaw, v: 0, u: 0, seed: sd, civ: true, role: 'rider', ...(look ?? { scale: 0.97 }) });
      v.held = true;
      const side = bus || lx < 0 ? -1 : 1;
      const [ox, oz] = bus ? [-(hw + 0.6), (DOORS[d][0] + DOORS[d][1]) / 2] : [side * (hw + 0.55), lz - 0.2];
      this.leavers.push({
        v, c, t: 0, secs: bus ? 1.1 + Math.abs(lz - oz) * 0.25 : 0.7,
        // (behind him, once he has let go of the driver)
        delay: bus ? 0.5 + 0.35 * queue[d]++ : side > 0 ? 2.2 : 0.7 + 0.5 * (sd * 7.7 % 1),
        from: () => {
          const s = seat(lx, stands ? ly + 0.5 * v.scale : ly, lz);
          return s;
        },
        via: bus ? () => {
          const [x, z] = world(c, -0.55, oz);
          return [x, (c.y ?? 0) + BUS_FLOOR, z];
        } : undefined,
        to: () => {
          const [x, z] = world(c, ox, oz);
          return [x, floor(x, z), z];
        },
      });
    }
  }

  /** Where one stands to get in: beside the driver's door (left), the bus's front door (right), a bike's side. */
  private doorSpot(c: CarInst, out = 0): [number, number] {
    const [hw, hl] = CAR_HALF[c.t];
    const st = SEATS[c.t].d;
    if (c.t === 5) return world(c, -(hw + 0.45 + out), hl - 0.9 - out * 0.3);
    if (c.t >= TWO) return world(c, hw + 0.35 + out, st[2] - 0.05);
    return world(c, hw + 0.45 + out, st[2] - 0.2 - out * 0.4);
  }

  /** Seated body origin for the hero (as drawn by People: hip less half a metre). */
  private seatPose(c: CarInst): [number, number, number] {
    const st = SEATS[c.t].d;
    const [sx, sz] = world(c, st[0], st[2]);
    return [sx, st[1] - 0.5 + (c.y ?? 0), sz];
  }

  /**
   * One frame of getting in or out: where the hero is drawn, how far the door is open.
   * Cars: walk to the door → open it → slide in and turn to face forward → pull it shut.
   * Out: open → swing out and stand up → step away while the door shuts. Bikes: mount / dismount.
   */
  private animStep(dt: number, c: CarInst) {
    const a = this.anim!;
    a.t += dt;
    const people = this.d.people;
    const gy = (x: number, z: number) => (c.under ? (c.y ?? 0) : level.floorAt(x, z, c.y ?? 0));
    const sm = (e0: number, e1: number, x: number) => {
      const u = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
      return u * u * (3 - 2 * u);
    };
    const lerpA = (p: number, q: number, u: number) => p + wrap(q - p) * u;
    const [dx, dz] = this.doorSpot(c);
    const [sx, sy, sz] = this.seatPose(c);
    const two = c.t >= TWO;
    const door = hasDoor(c.t);
    // Facing the car side from the door spot, and facing away from it.
    const toCar = c.t === 5 ? c.yaw + Math.PI / 2 : c.yaw - Math.PI / 2;
    const away = toCar + Math.PI;
    let open = 0;
    let done = false;
    if (a.dir === 'in') {
      const W = a.walk;
      const o = a.jack ? this.oust : null;
      const bus = c.t === 5;
      // Taking it: the door torn open (or up the bus's step), then the driver out (play/oust.ts).
      const R = W + (o ? (a.aboard ? 0 : bus ? 0.35 : door ? 0.28 : 0.05) : 0);
      if (o) (c as Car).v *= Math.max(0, 1 - 7 * dt);
      const [px, pz] = o ? this.pullSpot(c) : [dx, dz];
      const py = o && bus ? (c.y ?? 0) + BUS_FLOOR : gy(px, pz);
      const E = o ? R + YANK.secs * 0.92 : W;
      const T1 = o ? E : W + (door ? 0.4 : two ? 0 : 0.15); // door open
      const T2 = T1 + (two ? 0.45 : 0.65); // seated
      const T3 = T2 + (door ? 0.35 : o && bus ? 0.8 : 0); // door shut
      if (o && bus) this.busTaken = { c, open: Math.min(sm(0, 0.35, a.t), 1 - sm(T2, T2 + 0.8, a.t)) };
      if (o && a.t < R) o.wait();
      if (a.t < W) {
        const [ex, ez] = a.aboard ? [px, pz] : [dx, dz];
        const u = a.t / W;
        const x = a.sx + (ex - a.sx) * u, z = a.sz + (ez - a.sz) * u;
        const hd = Math.atan2(ex - a.sx, ez - a.sz), far = Math.hypot(ex - a.sx, ez - a.sz);
        people.heroAct = { x, y: a.aboard ? py : gy(x, z), z, yaw: far > 0.2 ? hd : toCar, v: far / W, seat: 0, ride: two };
      } else if (o && a.t < R) {
        const u = (a.t - W) / (R - W);
        const x = dx + (px - dx) * u, z = dz + (pz - dz) * u, y0 = gy(dx, dz);
        people.heroAct = { x, y: y0 + (py - y0) * u, z, yaw: toCar, v: bus ? 2.2 : 0.8, seat: 0, ride: two };
        open = door ? sm(W, R, a.t) : 0;
      } else if (o && a.t < E) {
        people.heroAct = { ...o.step(dt), v: 0, seat: 0, ride: two };
        a.pulled = true;
        open = door ? 1 : 0;
      } else {
        const u = sm(T1, T2, a.t);
        // (from where the swing left him, round to face the vehicle again)
        const face = o && a.t < T1 + 0.4 ? lerpA(o.yaw, toCar, sm(T1, T1 + 0.25, a.t)) : toCar;
        const x = px + (sx - px) * u, z = pz + (sz - pz) * u;
        const y = py + (sy - py) * u;
        people.heroAct = { x, y, z, yaw: lerpA(face, c.yaw, sm(T1 + (o ? 0.1 : 0), T2 - 0.1, a.t)), v: 0, seat: u, ride: two };
        open = door ? (a.t < T1 ? sm(W, T1, a.t) : 1 - sm(T2, T3, a.t)) : 0;
      }
      if (a.t >= T3) done = true;
    } else {
      const T1 = door ? 0.35 : two ? 0 : 0.15;
      const T2 = T1 + (two ? 0.4 : 0.6);
      const T3 = T2 + 0.4;
      const [ox, oz] = this.doorSpot(c, two ? 0.2 : 0.55);
      const u = sm(T1, T2, a.t);
      if (a.t < T2) {
        const x = sx + (dx - sx) * u, z = sz + (dz - sz) * u;
        const y = sy + (gy(dx, dz) - sy) * u;
        people.heroAct = { x, y, z, yaw: lerpA(c.yaw, away, sm(T1, T2, a.t)), v: 0, seat: 1 - u, ride: two };
      } else {
        const w = (a.t - T2) / (T3 - T2);
        const x = dx + (ox - dx) * w, z = dz + (oz - dz) * w;
        people.heroAct = { x, y: gy(x, z), z, yaw: Math.atan2(ox - dx, oz - dz), v: Math.hypot(ox - dx, oz - dz) / (T3 - T2), seat: 0, ride: two };
      }
      open = door ? (a.t < T2 ? sm(0, T1, a.t) : 1 - sm(T2 + 0.05, T3, a.t)) : 0;
      if (a.t >= T3) done = true;
    }
    this.door.set(c, open);
    if (!done) return;
    const dir = a.dir;
    this.anim = null;
    people.heroAct = null;
    this.door.set(null, 0);
    // The door slams shut (cars); bikes just get going.
    if (door || c.t === 5) this.events.push({ k: dir === 'in' ? 'enter' : 'exit', v: c.t });
    if (dir === 'out') {
      const [ox, oz] = this.doorSpot(c, two ? 0.2 : 0.55);
      this.finishExit(ox, oz);
    }
  }

  private stationAt(x: number, z: number) {
    return STATIONS_PLACED.find((s) => Math.hypot(s.x - x, s.z - z) < STATION_R) ?? null;
  }

  /** Overtime charge for `min` minutes ridden. */
  private overFee(min: number) {
    return Math.ceil(Math.max(0, min - RENT_MIN) / 5) * OVER_FEE;
  }

  private exit(now = false) {
    const c = this.car!;
    if (!now) {
      if (Math.abs(c.v) > 4) return this.d.hud.toast('멈춘 뒤에 내리세요', 1200);
      this.anim = { dir: 'out', t: 0, walk: 0, sx: 0, sz: 0, jack: false, pulled: false };
      return;
    }
    this.finishExit();
  }

  /**
   * What a fence pays for the vehicle the player is in: by type, less for bodywork and engine
   * damage. 0: not wanted (a bus, a rental bike, a police car is too hot).
   */
  fenceQuote() {
    const c = this.car;
    if (!c || c.burnt || c.t === TTAREUNGI || c.t === 5 || ((c.t === 0 && (c.route ?? 0) >= 1) || (c.t === 4 && (c.route ?? 0) >= 2))) return 0;
    const wear = Math.min(0.8, damageTotal(c) * 0.35 + (c.eng ?? 0) / 160);
    return Math.round((FENCE[c.t] * (1 - wear)) / 10000) * 10000;
  }

  /** Sell the vehicle to the fence: the player is left on foot. Returns the price (0: no deal). */
  fence() {
    const q = this.fenceQuote();
    if (!q || !this.car || Math.abs(this.car.v) > 1.5 || this.anim) return 0;
    this.finishExit();
    const sold = this.left.pop();
    if (sold) this.d.cars.takeParked(sold);
    this.money += q;
    this.events.push({ k: 'cash' });
    return q;
  }

  /**
   * Thrown in a crash: off a two-wheeler (left lying on its side where it stopped) over the bars,
   * or out of a car through the windscreen (the car left where it stopped). With play/tumble.ts
   * the body flies on as a ragdoll from the seat; without it, put down on the road ahead.
   */
  throwOff() {
    const imp = this.thrown;
    this.thrown = 0;
    const c = this.car;
    if (!c || this.anim || c.under || this.state !== 'play') return false;
    const bike = c.t >= TWO;
    if (!bike && !this.tumble) return false;
    if (this.tumble) {
      const d = bike ? 0.45 : CAR_HALF[c.t][1] + 0.3;
      const r = level.put(c.x + Math.sin(c.yaw) * d, c.z + Math.cos(c.yaw) * d, c.y ?? 0, 0.3);
      const yaw = c.yaw;
      this.finishExit(r[0], r[1], bike ? (c.steer >= 0 ? 1 : -1) : 0);
      this.damage(bike ? curveAt(DURABLE.bike.curve, imp) : curveAt(DURABLE.eject.curve, imp * 3.6), 0.3);
      this.tumble.thrown(imp, yaw, r[0], r[1], bike ? 0.45 : 0.85 + (c.y ?? 0), !bike);
      if (!bike) this.d.hud.toast('앞유리 밖으로 튕겨 나갔습니다', 1800);
      return true;
    }
    const d = 0.7 + Math.min(2.4, imp * 0.13);
    const r = level.put(c.x + Math.sin(c.yaw) * d, c.z + Math.cos(c.yaw) * d, c.y ?? 0, 0.3);
    this.finishExit(r[0], r[1], c.steer >= 0 ? 1 : -1);
    this.damage(Math.min(45, (imp - 5) * 3.2), 0.6);
    this.stunT = Math.max(this.stunT, 1.3 + Math.min(2.2, imp * 0.09));
    return true;
  }

  /** Off the vehicle: leave it parked (or docked) and put the player at (x, z) or by the driver's door. */
  private finishExit(fx?: number, fz?: number, lying = 0) {
    const c = this.car!;
    // The damage stays with it: dents, a failing engine, a fire that is still burning.
    const parked: Car = { t: c.t, x: c.x, z: c.z, yaw: c.yaw, color: c.color, route: c.route, seed: c.seed, y: c.y, pitch: c.pitch, under: c.under, dmg: c.dmg, eng: c.eng, fireT: c.fireT, blame: c.blame, v: 0, steer: 0, stuck: 0, back: 0, ...(lying ? { lean: lying * 1.38 } : {}) };
    const st = c.t === TTAREUNGI && this.rent ? this.stationAt(c.x, c.z) : null;
    // Returned at a station: into the first free dock.
    const slot = st?.slots.find((q) => !this.d.cars.parkedCars.some((o) => Math.hypot(o.x - q.x, o.z - q.z) < 0.4));
    // Burnt out: not parked but left lying as a wreck, cleared away in time like any other.
    if (c.burnt && !c.under) {
      c.player = false;
      c.empty = true;
      c.wreckT = 0;
      this.body(c);
      this.wrecks.push(c);
    } else if (st && slot && this.rent) {
      Object.assign(parked, { x: slot.x, z: slot.z, yaw: slot.yaw });
      this.d.cars.addParked(parked);
      const min = Math.ceil(this.rent.min);
      const fee = Math.min(this.money, this.overFee(this.rent.min));
      this.money -= fee;
      this.rent = null;
      this.d.hud.setRent(null);
      this.d.hud.toast(`또롱이 반납 완료 · ${min}분 이용${fee ? ` · 추가 요금 ₩${fee.toLocaleString('ko-KR')}` : ''}`, 2600);
    } else {
      this.d.cars.addParked(parked);
      this.left.push(parked);
      if (this.left.length > 6) this.d.cars.takeParked(this.left.shift()!);
      if (c.t === TTAREUNGI && this.rent) this.d.hud.toast(st ? '빈 거치대가 없습니다 · 다른 대여소에 반납하세요' : '대여소 밖에 세웠습니다 · 반납 전까지 대여 시간이 계속 흐릅니다', 2600);
    }
    const [hw] = CAR_HALF[c.t];
    // Out of the driver's door (left side; Korea drives on the right).
    const [x, z] = fx !== undefined && fz !== undefined ? [fx, fz] : world(c, hw + (c.t >= TWO ? 0.45 : 0.6), SEATS[c.t].d[2]);
    this.car = null;
    this.d.people.heroSeat = null;
    this.d.game.set_driving(false);
    // In the station: step off onto its floor (beside the vehicle, or where it stands).
    if (c.under) {
      if (!this.d.game.place_under(x, z, c.y ?? 0)) this.d.game.place_under(c.x, c.z, c.y ?? 0);
    } else {
      // On the level the car stands on: up on a deck he gets out up there (past its edge: by the car).
      const y = c.y ?? 0, far = Math.abs(level.put(x, z, y)[2] - y) > 0.8;
      this.d.game.spawn_at(far ? c.x : x, far ? c.z : z, y);
    }
    level.update();
    this.d.traffic.playerBox = [0.4, 0.4];
  }

  /** Out of the vehicle at once, moving or not (play/testmode.ts). */
  leaveNow() {
    if (!this.car) return;
    this.anim = null;
    this.door.set(null, 0);
    this.d.people.heroAct = null;
    this.finishExit();
  }

  /** Whole again and not wanted. */
  heal() {
    this.hp = 100;
    this.stars = 0;
    this.d.hud.setWanted(0, false);
  }

  /** Debug: put the player in a new car of type `t` where they stand. */
  give(t: number, x: number, z: number, yaw: number) {
    if (this.car) this.exit(true);
    this.car = { t, x, z, yaw, color: 0x8a8d91, seed: 0.5, player: true, v: 0, steer: 0, stuck: 0, back: 0, roll: 0 };
    this.d.game.set_driving(true);
    this.d.traffic.playerBox = CAR_HALF[t];
  }

  // ------------------------------------------------------------------ vehicle dynamics
  // Rigid bodies with a world velocity (vx, vz) and a yaw rate (w), stepped by play/handling.ts:
  // a single-track tyre model with weight transfer and a stability assist, locked-wheel slides
  // for wrecks, and knocks as impulses at the contact (masses, yaw inertia, restitution by speed,
  // friction along the contact). `c.v` stays the forward speed for the rest of the game (AI,
  // sounds, camera): code that scales it scales the velocity.

  /** Make sure a car has a velocity vector (traffic and parked cars only have a forward speed). */
  private body(c: Car) {
    bodyOf(c);
  }

  private sync(c: Car) {
    syncOf(c);
  }

  /** A traffic car hit hard leaves its lane: it becomes a free body (a wreck) until it stops. */
  private wreck(o: CarInst): Car {
    const m = o as Car;
    if (this.wrecks.includes(m) || this.police.includes(m) || m === this.car) return m;
    if (this.d.traffic.cars.includes(o as never)) {
      this.d.traffic.take(o as never);
      this.body(m);
      m.steer = 0;
      m.stuck = 0;
      m.back = 0;
      m.wreckT = 0;
      this.wrecks.push(m);
    }
    return m;
  }

  /**
   * Car `c` against another vehicle `o`: separate them and exchange momentum (masses, restitution,
   * spin from where they touch). Traffic cars hit hard are knocked out of their lanes (wrecks); a
   * parked car only gives way a little. Returns the closing speed at the contact.
   */
  private bump(c: Car, o: CarInst): number {
    const [hw, hl] = CAR_HALF[c.t];
    const [ow, ol] = CAR_HALF[o.t];
    if (Math.abs(o.x - c.x) > hl + ol + 1 || Math.abs(o.z - c.z) > hl + ol + 1) return 0;
    // One on a deck, the other on the street under it (render/overpass.ts).
    if (Math.abs((c.y ?? 0) - (o.y ?? 0)) > 2) return 0;
    // Deepest of three circles sampled along o against c's box.
    let best: { pen: number; nx: number; nz: number; px: number; pz: number } | null = null;
    for (const k of [-0.6, 0, 0.6]) {
      const [sx, sz] = world(o, 0, k * ol);
      const [lx, lz] = local(c, sx, sz);
      const cx = Math.max(-hw, Math.min(hw, lx)), cz = Math.max(-hl, Math.min(hl, lz));
      const dx = lx - cx, dz = lz - cz;
      const dd = Math.hypot(dx, dz);
      if (dd >= ow) continue;
      let pen = ow - dd, nx: number, nz: number;
      if (dd > 1e-4) {
        nx = dx / dd;
        nz = dz / dd;
      } else if (hw - Math.abs(lx) < hl - Math.abs(lz)) {
        // Sample inside the box: push out along the shallower axis.
        nx = lx >= 0 ? 1 : -1;
        nz = 0;
        pen = ow + hw - Math.abs(lx);
      } else {
        nx = 0;
        nz = lz >= 0 ? 1 : -1;
        pen = ow + hl - Math.abs(lz);
      }
      if (!best || pen > best.pen) {
        // Normal from c towards o, in world space; contact point on c's box.
        const [wx, wz] = world({ x: 0, z: 0, yaw: c.yaw }, nx, nz);
        const [px, pz] = world(c, cx, cz);
        best = { pen, nx: wx, nz: wz, px, pz };
      }
    }
    if (!best) return 0;
    const mc = MASS[c.t], mo = MASS[o.t];
    const isTraffic = this.d.traffic.cars.includes(o as never);
    const parked = !isTraffic && !this.police.includes(o as Car) && !this.wrecks.includes(o as Car) && !this.guests.includes(o as Car) && o !== this.car;
    this.body(c);
    const ob = o as Car;
    // Closing speed along the normal (a traffic car moves along its heading).
    const ovx = isTraffic || parked ? Math.sin(o.yaw) * (ob.v ?? 0) : ob.vx ?? Math.sin(o.yaw) * (ob.v ?? 0);
    const ovz = isTraffic || parked ? Math.cos(o.yaw) * (ob.v ?? 0) : ob.vz ?? Math.cos(o.yaw) * (ob.v ?? 0);
    const vn0 = (c.vx! - ovx) * best.nx + (c.vz! - ovz) * best.nz;
    // A car in traffic, or one standing parked, is held by its driver or its handbrake: a touch
    // leaves it where it is. Only a knock that would change its speed by more than a few km/h
    // sends it off as a free body (a wreck sliding to a stop).
    let other: Car | null = isTraffic || parked ? null : ob;
    if (!other && vn0 > 0) {
      const dv = ((1 + restitution(vn0)) * vn0 * mc) / (mc + mo);
      if (isTraffic && dv > KNOCK.trafficLoose) other = this.wreck(o);
      else if (parked && dv > KNOCK.parkedLoose) other = this.knockLoose(o, c === this.car || !!c.blame);
    }
    if (other) this.body(other);
    // Separate by mass share.
    const share = other ? mo / (mc + mo) : 1;
    c.x -= best.nx * best.pen * share;
    c.z -= best.nz * best.pen * share;
    if (other) {
      other.x += best.nx * best.pen * (1 - share);
      other.z += best.nz * best.pen * (1 - share);
    }
    const held = isTraffic ? KNOCK.trafficHeld : KNOCK.parkedHeld;
    const r = knock(c, mc, other ? { body: other, m: mo } : { body: ob, m: mo * held, vx: ovx, vz: ovz }, best.nx, best.nz, best.px, best.pz, { applyB: !!other });
    if (r.vn > 0) {
      // A ram by the player's car, or by a wreck they set going, is theirs (see Car.blame).
      // (Side by side in a race they rub: only a real knock makes a rival's later fire the player's doing.)
      if ((c === this.car || c.blame) && (r.vn > 4 || !this.guests.includes(o as Car))) (o as Car).blame = true;
      // Both bodies bend; the lighter one more (hardness scaled by the mass share).
      addDamage(c, CAR_HALF[c.t], best.px, best.pz, r.vn, IMPACT[o.t] * Math.min(1.4, (2 * mo) / (mc + mo)));
      addDamage(o, CAR_HALF[o.t], best.px, best.pz, r.vn, IMPACT[c.t] * Math.min(1.4, (2 * mc) / (mc + mo)));
    }
    return r.vn;
  }

  /**
   * A parked car shoved hard enough to move (a ram, a blast): out of its place (the core's
   * collision grid, or the player's own parked list) and a free body from now on, sliding to a
   * stop like any wreck. A two-wheeler goes over on its side.
   */
  private knockLoose(c: CarInst, byPlayer: boolean): Car {
    this.d.cars.takeParked(c);
    const mine = this.left.indexOf(c), fl = this.fleet.indexOf(c);
    if (mine >= 0) this.left.splice(mine, 1);
    else if (fl >= 0) this.fleet.splice(fl, 1);
    else this.d.game.clear_footprint(c.x, c.z, CAR_HALF[c.t][1] + 0.35);
    const m = c as Car;
    m.v = 0;
    m.vx = m.vz = m.vf = undefined;
    m.steer = m.stuck = m.back = 0;
    m.wreckT = 0;
    if (c.t >= TWO) m.lean = m.lean || 1.38;
    if (byPlayer) m.blame = true;
    this.body(m);
    this.wrecks.push(m);
    return m;
  }

  /**
   * Walls and parked cars, swept: a fast car (or one long frame) covers more than its own
   * collision radius in a step and would pass straight through a wall, so the way from where
   * it was last checked is walked in steps of under half the radius.
   */
  private walls(c: Car): number {
    const last = this.lastAt.get(c);
    const x1 = c.x, z1 = c.z;
    let hit = 0;
    const d = last ? Math.hypot(x1 - last[0], z1 - last[1]) : 0;
    const stride = CAR_HALF[c.t][0] * 0.45;
    if (last && d > stride && d < 12) {
      const n = Math.ceil(d / stride);
      for (let i = 1; i <= n; i++) {
        const x = last[0] + ((x1 - last[0]) * i) / n, z = last[1] + ((z1 - last[1]) * i) / n;
        c.x = x;
        c.z = z;
        hit = this.wallsAt(c);
        // Stopped by something: the rest of the step is lost.
        if (Math.abs(c.x - x) + Math.abs(c.z - z) > 1e-4) break;
      }
    } else hit = this.wallsAt(c);
    if (last) (last[0] = c.x), (last[1] = c.z);
    else this.lastAt.set(c, [c.x, c.z]);
    return hit;
  }
  private lastAt = new WeakMap<Car, [number, number]>();

  /** Walls and parked cars (core grid): three circles along the car. Returns impact speed. */
  private wallsAt(c: Car): number {
    const [hw, hl] = CAR_HALF[c.t];
    // (the end circles flush with the bumpers, not a few centimetres past them)
    const r0 = hw * 0.95;
    let ox = 0, oz = 0, n = 0, cx = 0, cz = 0, deep = 0, dx = 0, dz = 0;
    for (const k of [-1, 0, 1]) {
      const lz = k * (hl - r0);
      const [x, z] = world(c, 0, lz);
      // (the core works in f32: compare with the rounded input, or far from the origin the
      // round trip alone reads as a push of a millimetre — a phantom wall every frame)
      const xf = Math.fround(x), zf = Math.fround(z);
      const r = this.d.game.resolve_circle(xf, zf, r0);
      const m = Math.abs(r[0] - xf) + Math.abs(r[1] - zf);
      if (m > 1e-4) {
        ox += r[0] - xf;
        oz += r[1] - zf;
        cx += x;
        cz += z;
        n++;
        if (m > deep) [deep, dx, dz] = [m, x, z];
      }
    }
    if (!n) return 0;
    cx /= n;
    cz /= n;
    c.x += ox / n;
    c.z += oz / n;
    this.body(c);
    // The velocity into the wall is lost (a little bounce); along it, scraped down.
    const len = Math.hypot(ox, oz) || 1;
    const nx = ox / len, nz = oz / len;
    const vn = c.vx! * nx + c.vz! * nz;
    if (vn >= 0) return 0;
    const into = -vn;
    const px = cx - nx * hw, pz = cz - nz * hw;
    let kind = -1;
    const what = () => (c === this.car && CRASHLOG ? contactName(kind >= 0 ? kind : this.d.game.contact_at(dx, dz, r0)[0]) : '');
    // A car parked in the street gives way to a hard enough ram: out of its place and shoved
    // (bump() exchanges the momentum once the two touch again, next frame).
    if (into > KNOCK.parkedLoose && !c.under) {
      kind = this.d.game.contact_at(dx, dz, r0)[0];
      if (kind === 3) {
        const p = this.parkedAt(dx, dz, r0);
        if (p && ((1 + restitution(into)) * into * MASS[c.t]) / (MASS[c.t] + MASS[p.t]) > KNOCK.parkedLoose) {
          this.knockLoose(p, c === this.car || !!c.blame);
          return 0;
        }
      }
    }
    const k = wallKnock(c, nx, nz, px, pz);
    // A glance (slow into it, or a shallow angle at town speeds): the paint grinds along it, the
    // car keeps going a little slower. No dent, no bounce, no knock (see crashlog.ts).
    if (!k.hard) {
      // (leaning on a wall at a crawl, throttle held, is silent: only a real knock or slide grinds)
      if (c === this.car && (into > 1.0 || Math.hypot(c.vx!, c.vz!) > 1.5)) {
        this.scrapeV = Math.max(this.scrapeV, into);
        this.knockWhat = what();
        this.knockAt = [px, pz];
      }
      return 0;
    }
    if (c === this.car) {
      this.knockWhat = what();
      this.knockAt = [px, pz];
    }
    // Bodywork: crushed where it met the wall (a circle radius beyond the colliding circles' centre).
    addDamage(c, CAR_HALF[c.t], px, pz, into, HARD.wall);
    if (c === this.car) this.onGlassRam?.(px, pz, nx, nz, into);
    return into;
  }

  /** The parked car of the core's list whose footprint holds (x, z) (give or take r). */
  private parkedAt(x: number, z: number, r: number): CarInst | null {
    for (const p of this.d.cars.parkedCars) {
      const [hw, hl] = CAR_HALF[p.t];
      if (Math.abs(p.x - x) > hl + r + 1 || Math.abs(p.z - z) > hl + r + 1) continue;
      const [lx, lz] = local(p, x, z);
      if (Math.abs(lx) < hw + r + 0.2 && Math.abs(lz) < hl + r + 0.2) return p;
    }
    return null;
  }

  /**
   * The front wheel up (Shift on a two-wheeler, moving, on the straight): pulled up to the point of
   * balance, held there for a moment longer the steadier the speed, then let down. The rider's
   * hands and feet go with the bicycle (render/traffic.ts lifted). To the eye only: grip is as ever.
   */
  private wheelie(c: Car, dt: number, want: boolean) {
    const v = c.v, top = c.t >= 12 ? 0.62 : 0.5;
    const may = want && v > 1.4 && v < 13 && Math.abs(c.lean ?? 0) < 0.22 && this.wheelT < 2.2;
    let u = c.up ?? 0;
    if (may) {
      this.wheelT += dt;
      u += (top + 0.05 * Math.sin(this.wheelT * 5.3) - u) * Math.min(1, dt * 5);
      this.wheelV = 0;
    } else if (u > 0) {
      this.wheelV += 4.5 * dt;
      u -= this.wheelV * dt;
      if (u <= 0) {
        u = 0;
        this.events.push({ k: 'scrape', v: 1 });
      }
    } else if (!want) this.wheelT = 0;
    c.up = u > 0.001 ? u : 0;
  }
  private wheelT = 0;
  private wheelV = 0;

  private drive(c: Car, dt: number, throttle: number, steerIn: number, handbrake: boolean) {
    // A crushed front loses power (radiator, engine mounts); a bent side pulls the steering.
    const dm = c.dmg;
    // (Kept mild: a few scrapes in a back street must not leave a car that crawls and veers.)
    const hurt = dm ? Math.min(0.4, dm[0] * 0.45 + (dm[0] + dm[1] + dm[2] + dm[3]) * 0.07) : 0;
    const pull = dm ? Math.max(-0.08, Math.min(0.08, (dm[3] - dm[2]) * 0.12)) : 0;
    // On a wet, snowy or icy road (`traction`) every tyre force shrinks with the grip.
    driveStep(c, dt, throttle, steerIn, handbrake, this.traction, hurt, pull);
  }

  /**
   * Debug: stopping distance (m) and time (s) of vehicle type `t` braking hard from `kmh` on a
   * road of grip `traction` (default: this frame's), stepping the same `drive` as the player's car
   * at 60 Hz on a private copy (no world, no collisions).
   */
  brakeTest(kmh: number, traction = this.traction, t = 0, handbrake = false): { m: number; s: number } {
    const keep = this.traction;
    this.traction = traction;
    const c = { t, x: 0, z: 0, yaw: 0, v: kmh / 3.6, steer: 0, stuck: 0, back: 0 } as unknown as Car;
    let s = 0;
    try {
      while (c.v > 0.05 && s < 60) {
        this.drive(c, 1 / 60, handbrake ? 0 : -1, 0, handbrake);
        s += 1 / 60;
      }
    } finally {
      this.traction = keep;
    }
    return { m: Math.round(Math.hypot(c.x, c.z) * 10) / 10, s: Math.round(s * 100) / 100 };
  }

  /**
   * Knocked-out traffic: the driver stands on the brakes while the car slides and spins to a stop.
   * Wrecks are cleared away where the player will not see it happen: far off at once; a burnt-out
   * shell once its fire is out and the player has moved off (or after a few minutes unless they
   * stand right by it), and any other wreck after a while; near the player they sink slowly into
   * the road instead of vanishing.
   */
  private stepWrecks(dt: number, px: number, pz: number) {
    for (let i = this.wrecks.length - 1; i >= 0; i--) {
      const w = this.wrecks[i];
      w.wreckT = (w.wreckT ?? 0) + dt;
      const moving = Math.hypot(w.vx ?? 0, w.vz ?? 0) > 0.05 || Math.abs(w.w ?? 0) > 0.02;
      if (moving) {
        slide(w, dt, this.traction);
        this.walls(w);
        // Chain reactions: a sliding wreck knocks into the traffic it reaches.
        for (const o of [...this.d.traffic.cars]) this.bump(w, o);
        for (const o of this.wrecks) if (o !== w) this.bump(w, o);
      }
      const d = Math.hypot(w.x - px, w.z - pz);
      const ft = w.fireT ?? 0;
      let gone = false, sink = false;
      if ((d > 150 && w.wreckT > 5) || this.wrecks.length > 24) gone = true;
      else if (!moving && w.burnt && ((ft > 40 && d > 35) || (ft > 150 && d > 8))) sink = true;
      else if (!moving && !w.burnt && w.wreckT > 150 && d > 40) sink = true;
      else if (this.wrecks.length > 14 && i === 0 && d > 15) sink = true;
      if (gone || sink) {
        this.wrecks.splice(i, 1);
        if (sink) {
          w.sinkT = 0;
          this.sinking.push({ c: w, y0: w.y ?? this.d.game.ground_y(w.x, w.z) });
        }
      }
    }
    for (let i = this.sinking.length - 1; i >= 0; i--) {
      const { c, y0 } = this.sinking[i];
      c.sinkT = (c.sinkT ?? 0) + dt;
      // Slow at first, about 2.5 m down after six and a half seconds.
      c.y = y0 - 0.06 * c.sinkT * c.sinkT;
      if (c.sinkT > 6.5) this.sinking.splice(i, 1);
    }
  }

  // ------------------------------------------------------------------ police
  private spawnPolice(px: number, pz: number, near = false) {
    // A lane point in a ring round the player (out of sight, not too far to arrive); after a
    // fresh 112 call the nearest patrol is already close by.
    // On his level: a chase along an elevated expressway starts on it, not in the street below
    // (from the street when his has no lane near: a roof, a footbridge).
    const spots: [number, number, number, number][] = [];
    const onDeck: typeof spots = [];
    const r0 = near ? 30 : 55, r1 = near ? 75 : 120;
    for (const L of this.d.traffic.lanes) {
      if (L.busOnly || L.tunnel) continue;
      for (let i = 0; i + 3 < L.pts.length; i += 2) {
        const x = L.pts[i], z = L.pts[i + 1];
        const dd = Math.hypot(x - px, z - pz);
        if (dd < r0 || dd > r1) continue;
        const y = L.ys?.[i >> 1] ?? 0;
        if (Math.abs(y) < 0.3) spots.push([x, z, Math.atan2(L.pts[i + 2] - x, L.pts[i + 3] - z), 0]);
        else if (level.same(y, this.lastSeen.y)) onDeck.push([x, z, Math.atan2(L.pts[i + 2] - x, L.pts[i + 3] - z), y]);
      }
    }
    const from = Math.abs(this.lastSeen.y) > 2.5 && onDeck.length ? onDeck : spots;
    if (!from.length) return;
    const [x, z, yaw, y] = from[Math.floor(Math.random() * from.length)];
    this.police.push({ t: 0, x, y, z, yaw, color: POLICE_COLOR, route: 1, v: 6, steer: 0, stuck: 0, back: 0, seen: 0, seed: Math.random() });
  }

  /** What holds a police car: the walls of the street, or of the ramp or deck it is on. */
  private holdPolice(p: Car) {
    const last = this.lastAt.get(p) ?? [p.x, p.z];
    const k = this.d.game.vehicle_deck(last[0], last[1], p.x, p.z, p.y ?? 0, CAR_HALF[p.t][0] * 0.95);
    if (!(k[3] > 0)) {
      if (p.y) Object.assign(p, { y: 0, pitch: 0 });
      this.walls(p);
      return;
    }
    const want = Math.hypot(p.x - last[0], p.z - last[1]), got = Math.hypot(k[0] - last[0], k[1] - last[1]);
    if (got > 0.01) p.pitch = Math.max(-0.3, Math.min(0.3, Math.atan2((k[2] - (p.y ?? 0)) * Math.sign(p.v || 1), got)));
    if (want - got > 0.02) p.v *= 1 - 0.85 * Math.min(1, (want - got) / want);
    [p.x, p.z, p.y] = [k[0], k[1], k[2]];
    this.lastAt.set(p, [p.x, p.z]);
  }

  private policeAI(p: Car, dt: number, tx: number, tz: number) {
    const dx = tx - p.x, dz = tz - p.z;
    const dist = Math.hypot(dx, dz);
    const err = wrap(Math.atan2(dx, dz) - p.yaw);
    const x0 = p.x, z0 = p.z;
    if (p.back > 0) {
      // Backing out of a wall: reverse with the wheel turned the other way.
      p.back -= dt;
      this.drive(p, dt, -1, -Math.sign(err), false);
    } else {
      // Target speed: brake in time to stop about 6 m short, slow for sharp turns.
      // From three stars on, police drive into a fleeing car instead of stopping short of it.
      const ram = this.stars >= 3 && this.car !== null && Math.abs(this.car.v) > 3;
      const stopAt = ram ? dist + 10 : Math.max(0, dist - 5.5);
      let vt = Math.min(24, Math.sqrt(2 * 6 * stopAt));
      vt *= 1 - Math.min(0.75, Math.abs(err) / 2.4);
      // Facing away and close: stop where it is rather than circling.
      if (Math.abs(err) > 2.2 && dist < 12) vt = 0;
      const th = p.v < vt - 0.5 ? 1 : p.v > vt + 0.5 ? -1 : 0;
      this.drive(p, dt, th, Math.max(-1, Math.min(1, err * 2)), vt === 0 && Math.abs(p.v) > 2);
    }
    this.holdPolice(p);
    for (const o of [...this.d.traffic.cars]) this.bump(p, o);
    for (const o of this.wrecks) this.bump(p, o);
    for (const o of this.police) if (o !== p) this.bump(p, o);
    for (const o of this.left) this.bump(p, o);
    for (const o of this.fleet) this.bump(p, o);
    // Stuck: wants to move but has not (a wall or a car in the way) -> back off.
    if (p.back <= 0) {
      const moved = Math.hypot(p.x - x0, p.z - z0) / Math.max(dt, 1e-3);
      if (moved < 0.8 && dist > 9) p.stuck += dt;
      else p.stuck = Math.max(0, p.stuck - dt);
      if (p.stuck > 1.5) {
        p.stuck = 0;
        p.back = 1.3;
      }
    }
  }

  /** One frame of a guest car: its wheels, the walls and the other cars, the deck it stands on. */
  guestStep(c: Car, dt: number, throttle: number, steer: number, handbrake: boolean) {
    this.drive(c, dt, throttle, steer, handbrake);
    this.walls(c);
    for (const list of [[...this.d.traffic.cars], this.wrecks, this.police, this.guests, this.left, this.fleet]) for (const o of list) if (o !== c) this.bump(c, o);
    const y = this.d.game.level_y(c.x, c.z, c.y ?? 0, 1);
    c.y = Number.isNaN(y) ? 0 : y;
  }

  // ------------------------------------------------------------------ frame
  /**
   * One frame of play before the core step. `pv` = player view (x, y, z, yaw, speed),
   * `cv` = crowd positions (x, z, yaw, phase per person).
   */
  update(dt: number, bits: number, keys: { brake: boolean }, pv: Float32Array, cv: Float32Array, crowdY: Float32Array) {
    this.clock += dt;
    const { game, people, hud } = this.d;
    if (this.state !== 'play') return this.endScreen(dt, pv);
    this.hurtT += dt;
    // People who were hit or frightened; what they dropped; what happened to them.
    if (this.oust && this.anim?.dir !== 'in') {
      // (over, or broken off half-way: knocked out, arrested, thrown out of the car)
      if (!this.oust.flung) this.oust.abort();
      this.oust = null;
      this.busTaken = null;
    }
    if (this.leavers.length) stepLeavers(this.leavers, dt);
    this.victims.update(dt, pv[0], pv[2]);
    for (const v of this.victims.released.splice(0)) {
      if (this.clerks?.owns(v)) this.clerks.resume(v);
      else this.commuters?.resume(v as unknown as Commuter, pv[0], pv[2], pv[1]);
    }
    for (const e of this.victims.events.splice(0)) {
      // A body in the air makes its thud where it lands, not a moment after the blow.
      if (e.k === 'thud') this.events.push({ k: 'pedThud', v: e.v });
      else if (!e.air) this.events.push({ k: e.k === 'scream' ? 'pedHit' : 'pedDown' });
      // (not a death from someone else's blast)
      if (e.k === 'dead' && !e.world) this.crime(this.witnesses(e.x, e.z, cv, 25) >= 1 ? 2 : 1, '살인');
    }
    if (!this.car) {
      const got = this.victims.collect(pv[0], pv[1], pv[2]);
      if (got > 0) {
        this.money += got;
        this.events.push({ k: 'cash' });
        hud.toast(`현금 ₩${got.toLocaleString('ko-KR')} 주움`, 1500);
        if (this.witnesses(pv[0], pv[2], cv) >= 3) this.crime(1, '금품 갈취 목격됨');
      }
    }
    // ---- the player's car
    const c = this.car;
    if (c) {
      const lock = this.anim !== null;
      const throttle = lock ? 0 : (bits & BIT.FWD ? 1 : 0) - (bits & BIT.BACK ? 1 : 0);
      const steer = lock ? 0 : (bits & BIT.LEFT ? 1 : 0) - (bits & BIT.RIGHT ? 1 : 0);
      this.throttle = throttle;
      this.steerIn = steer;
      this.brakeHeld = lock || keys.brake;
      const x0 = c.x, z0 = c.z, y0 = c.y ?? 0;
      this.drive(c, dt, throttle, steer, this.brakeHeld);
      this.d.traffic.playerYaw = c.yaw;
      // Street stairs lead into the station with the vehicle too.
      const [hw0] = CAR_HALF[c.t];
      // On (or onto) a ramp, deck or cutting: that level's walls hold it (kta_core::roadlevel).
      const dk = c.under ? null : game.vehicle_deck(x0, z0, c.x, c.z, y0, c.t >= TWO ? 0.35 : hw0 * 0.95);
      const u = dk && dk[3] > 0 ? dk : game.vehicle_under(x0, z0, c.x, c.z, y0, c.t >= TWO ? 0.35 : hw0 * 0.95);
      let imp = 0;
      if (dk && dk[3] > 0) {
        const want = Math.hypot(c.x - x0, c.z - z0), got = Math.hypot(dk[0] - x0, dk[1] - z0);
        c.x = dk[0];
        c.z = dk[1];
        const tgt = got > 0.01 ? Math.atan2((dk[2] - y0) * Math.sign(c.v || 1), got) : (c.pitch ?? 0);
        c.pitch = (c.pitch ?? 0) + (Math.max(-0.3, Math.min(0.3, tgt)) - (c.pitch ?? 0)) * Math.min(1, dt * 6);
        c.y = dk[2];
        if (want - got > 0.02) {
          const f = Math.min(1, (want - got) / Math.max(want, 1e-3));
          imp = Math.abs(c.v) * f;
          c.v *= 1 - 0.85 * f;
          this.knockWhat = '고가 난간';
          this.knockAt = [c.x, c.z];
        }
      } else if (u[3] > 0) {
        const want = Math.hypot(c.x - x0, c.z - z0);
        const got = Math.hypot(u[0] - x0, u[1] - z0);
        c.x = u[0];
        c.z = u[1];
        c.under = true;
        // Pitch follows the stair slope (eased); bumping a wall costs speed.
        const run = Math.max(got, 1e-3);
        const tgt = got > 0.01 ? Math.atan2((u[2] - y0) * Math.sign(c.v || 1), run) : (c.pitch ?? 0);
        c.pitch = (c.pitch ?? 0) + (Math.max(-0.6, Math.min(0.6, tgt)) - (c.pitch ?? 0)) * Math.min(1, dt * 10);
        c.y = u[2];
        if (want - got > 0.02) {
          imp = Math.abs(c.v) * Math.min(1, (want - got) / Math.max(want, 1e-3));
          c.v *= 1 - 0.85 * Math.min(1, (want - got) / Math.max(want, 1e-3));
        }
      } else {
        if (c.under || c.y) Object.assign(c, { under: false, y: 0, pitch: 0 });
        this.scrapeV = 0;
        imp = this.walls(c);
      }
      let what = imp > 0 ? this.knockWhat : c.under ? '역 안 벽' : '';
      const veh = (h: number, name: string, o: CarInst) => {
        if (h > imp) {
          imp = h;
          what = name;
          this.knockAt = [(c.x + o.x) / 2, (c.z + o.z) / 2];
        }
      };
      if (!c.under) for (const o of [...this.d.traffic.cars]) veh(this.bump(c, o) * 0.6, '차량(교통)', o);
      // Underground (a bike down a station stair) nothing on the street can touch it.
      if (!c.under) {
        for (const o of this.wrecks) veh(this.bump(c, o) * 0.6, '부서진 차', o);
        for (const o of this.police) {
          const h = this.bump(c, o);
          if (h > 6) this.crime(1, '경찰차 들이받음');
          veh(h * 0.6, '경찰차', o);
        }
        for (const o of this.guests) veh(this.bump(c, o) * 0.6, '경주 차', o);
        for (const o of this.left) veh(this.bump(c, o) * 0.5, '세워 둔 차', o);
        for (const o of this.fleet) veh(this.bump(c, o) * 0.5, '차량', o);
      }
      // One knock, one crash: a car pressed along a wall (or into another car) frame after frame
      // raises it once, unless it then hits a good deal harder (crashlog.ts).
      if (imp > 4 && (this.clock - this.crashT > CRASH_COOLDOWN || imp > this.crashV * 1.5)) {
        this.events.push({ k: 'crash', v: imp });
        if (c.t >= TWO && imp > 9) this.thrown = Math.max(this.thrown, imp);
        // no seat belt: out through the windscreen now and then, only in a really fast crash
        else if (this.tumble && imp * 3.6 > DURABLE.eject.kmh && Math.random() < curveAt(DURABLE.eject.chance, imp * 3.6)) this.thrown = Math.max(this.thrown, imp);
        else if (imp > 11) this.hurt((imp - 11) * 2.2);
        this.crashT = this.clock;
        this.crashV = imp;
        if (CRASHLOG) crashLog.add({ t: performance.now() / 1000, x: this.knockAt[0], z: this.knockAt[1], what: what || '?', v: imp, crash: true });
      } else if (this.scrapeV > 0 && this.clock - this.scrapeSoundT > 0.35) {
        this.events.push({ k: 'scrape', v: this.scrapeV });
        this.scrapeSoundT = this.clock;
        if (CRASHLOG) crashLog.add({ t: performance.now() / 1000, x: this.knockAt[0], z: this.knockAt[1], what: this.knockWhat || '?', v: this.scrapeV, crash: false });
      }
      // Pedestrians in the way: knocked down if hit hard enough.
      if (Math.abs(c.v) > 3) {
        const [hw, hl] = CAR_HALF[c.t];
        for (let i = 0, k = 0; k < cv.length; i++, k += 4) {
          if (Math.abs(cv[k] - c.x) > hl + 1 || Math.abs(cv[k + 1] - c.z) > hl + 1) continue;
          if (Math.abs((crowdY[i] ?? 0) - (c.y ?? 0)) > 2) continue;
          const [lx, lz] = local(c, cv[k], cv[k + 1]);
          if (Math.abs(lx) < hw + 0.25 && Math.abs(lz) < hl + 0.25) {
            // Thrown ahead and aside, hurt by the speed: about 30 km/h puts most people down for
            // good. Above about 22 km/h the bumper takes the legs and the body goes up over the
            // bonnet: about 0.5 m into the air at 30 km/h, 1.2 m at 60 (2026-12-19: a light knock
            // no longer sends anyone flying).
            const sp = Math.abs(c.v), dir = c.yaw + (c.v < 0 ? Math.PI : 0) + Math.sign(lx || 1) * 0.5;
            this.hitPed(i, (sp - 2) * 14, dir, { shove: 1.4 + sp * 0.5, drop: sp > 6, lethal: true, lift: sp > 6 ? 0.6 + sp * 0.24 : 0 });
            c.v *= 0.85;
            this.events.push({ k: 'pedHit' });
            this.crime(1, '보행자 사고');
          }
        }
        // People already out of the crowd (running away, getting up) are hit the same way.
        for (const f of this.victims.list) {
          if (f.under || f.st === 'fly' || f.st === 'fall' || f.st === 'down' || (f.st === 'stagger' && f.t < 0.6) || Math.abs(f.y - (c.y ?? 0)) > 2) continue;
          const [lx, lz] = local(c, f.x, f.z);
          if (Math.abs(lx) >= hw + 0.25 || Math.abs(lz) >= hl + 0.25) continue;
          const sp = Math.abs(c.v), dir = c.yaw + (c.v < 0 ? Math.PI : 0) + Math.sign(lx || 1) * 0.5;
          this.victims.hit(f, (sp - 2) * 14, dir, { shove: 1.4 + sp * 0.5, drop: sp > 6, lethal: true, lift: sp > 6 ? 0.6 + sp * 0.24 : 0, tx: c.x, tz: c.z });
          c.v *= 0.85;
          this.events.push({ k: 'pedHit' });
          this.crime(1, '보행자 사고');
        }
      }
      // (at the car's own height: what he drives on, not the street under it)
      if (c.y) game.carry_player(c.x, c.z, c.y, c.yaw, Math.abs(c.v));
      else game.carry_player(c.x, c.z, game.ground_y(c.x, c.z), c.yaw, Math.abs(c.v));
      const st = SEATS[c.t].d;
      // The rider leans with the bike (about the ground contact line): hip and body origin.
      const a = -(c.lean ?? 0), ca = Math.cos(a), sa = Math.sin(a);
      if (c.t >= TWO) this.wheelie(c, dt, !lock && (bits & BIT.RUN) !== 0 && throttle >= 0 && !this.brakeHeld && imp === 0);
      const nose = c.t >= TWO ? (c.up ?? 0) : 0;
      const [s1, s2] = nose ? lifted(c.t, nose, st[1], st[2]) : [st[1], st[2]];
      const hx = st[0] * ca - s1 * sa, hy = st[0] * sa + s1 * ca;
      const [sx, sz] = world(c, hx + 0.5 * sa, s2);
      people.heroSeat = { x: sx, y: hy - 0.5 * ca + 0.5 + (c.y ?? 0), z: sz, yaw: c.yaw, ride: c.t >= TWO, lean: a, pitch: (c.pitch ?? 0) + nose, crank: c.t >= 12 ? crankOf(c) : undefined };
      if (this.anim) this.animStep(dt, c);
    } else {
      // ---- on foot: cars hitting the player (not while he stands inside a city bus: sim/busride.ts)
      for (const o of this.d.traffic.cars as unknown as Car[]) {
        if (Math.abs(o.v) < 4 || this.onBus || this.ghost) continue;
        const [hw, hl] = CAR_HALF[o.t];
        const [lx, lz] = local(o, pv[0], pv[2]);
        if (Math.abs(lx) < hw + 0.35 && Math.abs(lz) < hl + 0.35 && this.clock - (o.hitT ?? -9) > 1.5 && Math.abs(pv[1] - ((o as { y?: number }).y || this.d.game.ground_y(o.x, o.z))) < 2) {
          o.hitT = this.clock;
          this.hurt(carDamage(Math.abs(o.v) * 3.6));
          hud.toast('차에 치였습니다', 1200);
          this.events.push({ k: 'hitByCar', v: Math.abs(o.v) });
          // Hard enough to take the legs: down as a ragdoll, the bumper's push on the shins and
          // the bonnet's on the hips.
          const sp = Math.abs(o.v);
          const s = Math.sign(o.v);
          if (this.tumble?.carHit(sp, Math.sin(o.yaw) * s, Math.cos(o.yaw) * s, pv[0], pv[1], pv[2])) {
            // thrown as a ragdoll (play/tumble.ts)
          } else if (sp > 7) {
            this.stunT = Math.max(this.stunT, 1.2 + sp * 0.08);
            const fx = Math.sin(o.yaw) * s * sp, fz = Math.cos(o.yaw) * s * sp, kb = people.heroBody;
            (kb.kicks ??= []).push(
              { x: pv[0], y: pv[1] + 0.5, z: pv[2], vx: fx * 0.9, vy: 1 + sp * 0.12, vz: fz * 0.9, r: 0.5, all: 0.3 },
              { x: pv[0], y: pv[1] + 1.0, z: pv[2], vx: fx * 0.3, vy: 1.5 + sp * 0.2, vz: fz * 0.3, r: 0.6, all: 0.5 },
            );
          }
        }
      }
    }
    if (this.rent) this.rentStep(dt);
    if (this.hurtT > 8 && this.hp < 50) this.hp = Math.min(50, this.hp + dt * 1.5);
    hud.setHealth(this.hp);
    if (this.hp <= 0) return this.begin('wasted');

    // ---- wanted level and police
    const px = pv[0], pz = pv[2];
    this.lastSpeed = pv[4];
    this.pv.set(pv.subarray(0, 6));
    this.cv = cv;
    this.crowdY = crowdY;
    this.atkCd -= dt;
    this.gunHeat = Math.max(0, this.gunHeat - dt * 0.4);
    this.arsenal.update(dt);
    this.stepFire(dt);
    this.shake = Math.max(0, this.shake - dt * 1.8);
    if (this.punchT >= 0) {
      this.punchT += dt;
      if (this.punchT > 0.6) this.punchT = -1;
    }
    // Below ground (station, black market) the street police cannot see or reach the player:
    // they search where they last saw them, and the stars fade as usual.
    const hidden = this.d.game.underground() || this.sheltered || pv[1] < -2;
    if (!hidden) this.lastSeen = { x: px, y: this.car ? (this.car.y ?? 0) : pv[1], z: pz };
    const qx = hidden ? this.lastSeen.x : px, qz = hidden ? this.lastSeen.z : pz;
    const wantN = this.stars;
    const rush = this.rushT > 0;
    this.rushT = Math.max(0, this.rushT - dt);
    if (this.police.length < wantN && Math.random() < dt * (rush ? 3 : 0.8)) this.spawnPolice(qx, qz, rush);
    let seen = false;
    for (let i = this.police.length - 1; i >= 0; i--) {
      const p = this.police[i];
      const far = Math.hypot(p.x - px, p.z - pz);
      if (p.crew) {
        // Officers out: the car waits where it stopped (it can still be pushed about).
        this.drive(p, dt, 0, 0, true);
        this.holdPolice(p);
        p.crewT = (p.crewT ?? 0) + dt;
        if (far > 160) {
          // Left far behind: the crew is simply gone with the car.
          this.officers = this.officers.filter((o) => o.car !== p);
          this.police.splice(i, 1);
        }
        continue;
      }
      if (this.stars === 0 || i >= Math.max(wantN, 0) + 1) {
        // Off duty: drive away and vanish out of range.
        this.drive(p, dt, 0.6, 0, false);
        this.holdPolice(p);
        if (far > 140) this.police.splice(i, 1);
        continue;
      }
      this.policeAI(p, dt, qx, qz);
      if (!hidden && far < 70 && game.camera_clear(p.x, (p.y ?? 0) + 1.3, p.z, px, (c ? (c.y ?? 0) : pv[1]) + 1.3, pz) > 0.98) seen = true;
      // Stopped close to the player: the crew gets out (not again right after getting back in).
      if (!hidden && Math.abs(p.v) < 1.5 && far < 16 && level.same(p.y, c ? (c.y ?? 0) : pv[1], 6) && (p.crewT ?? 99) > 6 && (!c || Math.abs(c.v) < 3)) this.crewOut(p);
    }
    if (this.officersStep(dt, px, pz, c, hidden)) seen = true;
    if (this.gearStep(dt, px, pz, !c, hidden)) seen = true;
    // Tased on the ground with an officer at hand: the cuffs go on fast.
    const py = c ? (c.y ?? 0) : pv[1]; // (nobody lays a hand on him from under the deck he stands on)
    if (!hidden && this.stunT > 0 && this.officers.some((o) => !o.home && !o.down && level.same(o.y, py, 2) && Math.hypot(o.x - px, o.z - pz) < 2.2)) this.arrestT += dt * 2;
    if (this.stars > 0) {
      this.unseen = seen ? 0 : this.unseen + dt;
      if (this.unseen > 10 + this.stars * 4 + (rush ? 20 : 0)) {
        this.stars--;
        this.unseen = 0;
        hud.toast(this.stars ? `수배 ${'★'.repeat(this.stars)}` : '수배 해제');
      }
      // Arrest: a police car stopped right beside a stopped (or walking) player.
      const slow = c ? Math.abs(c.v) < 1.5 : pv[4] < 2.5;
      const near = !hidden && !this.aloft && this.police.some((p) => !p.crew && Math.abs(p.v) < 1.5 && level.same(p.y, py) && Math.hypot(p.x - px, p.z - pz) < 8.5);
      // An officer's hand on the player (on foot), or at the driver's door of a stopped car.
      const [dx, dz] = c ? world(c, CAR_HALF[c.t][0] + 0.5, SEATS[c.t].d[2]) : [px, pz];
      const grab = !hidden && !this.aloft && this.officers.some((o) => !o.home && !o.down && level.same(o.y, py, 2) && Math.hypot(o.x - dx, o.z - dz) < (c ? 1.3 : 1.15));
      if (grab && (!c || Math.abs(c.v) < 1.5)) this.arrestT += dt * (c ? 1.6 : 2.6);
      else this.arrestT = slow && near ? this.arrestT + dt : Math.max(0, this.arrestT - dt * 2);
      if (this.arrestT > (c ? 3.5 : 2.5)) return this.begin('busted');
    } else {
      this.arrestT = 0;
      this.arrestNote = null;
    }
    this.heldT = Math.max(0, this.heldT - dt);
    this.staggerT = Math.max(0, this.staggerT - dt);
    this.sighted = seen;
    hud.setWanted(this.stars, seen);
    this.stepWrecks(dt, px, pz);
    this.d.traffic.obstacles = this.solids().map((o) => ({ x: o.x, z: o.z, hw: CAR_HALF[o.t][0], hl: CAR_HALF[o.t][1], y: o.y ?? 0 }));
    this.drawBars();
  }

  // ------------------------------------------------------------------ 또롱이 rental
  private rentStep(dt: number) {
    const r = this.rent!;
    // 2 real seconds = 1 game minute (main.ts).
    r.min += dt / 2;
    if (r.warned < 1 && r.min > RENT_MIN - 10) {
      r.warned = 1;
      this.d.hud.toast('또롱이 대여 시간이 10분 남았습니다', 2200);
    } else if (r.warned < 2 && r.min > RENT_MIN) {
      r.warned = 2;
      this.d.hud.toast(`대여 시간 초과 · 5분마다 ₩${OVER_FEE}이 추가됩니다`, 2400);
    }
    const left = RENT_MIN - r.min;
    const fee = this.overFee(r.min);
    const mm = (m: number) => `${Math.floor(m / 60) ? `${Math.floor(m / 60)}시간 ` : ''}${Math.floor(m % 60)}분`;
    this.d.hud.setRent(left > 0 ? `또롱이 <b>${mm(left)}</b> 남음` : `또롱이 초과 ${mm(-left)} · <b>₩${fee.toLocaleString('ko-KR')}</b>`);
  }

  // ------------------------------------------------------------------ officers on foot
  /** Where a policeman at (x, z), feet at `y`, stands: [x, z, floor] on the deck or ramp he is on, else in the street. */
  private footing(x: number, z: number, y: number): ArrayLike<number> {
    const { game } = this.d;
    if (Math.abs(game.level_y(x, z, y, 0.8)) > 0.2) return level.put(x, z, y);
    const r = game.resolve_circle(x, z, 0.3);
    return [r[0], r[1], game.ground_y(r[0], r[1])];
  }

  /** `keep`: the driver stays at the wheel (returned: he is about to be dragged out). */
  private crewOut(p: Car, keep = false): Officer | undefined {
    let at: Officer | undefined;
    const n = this.stars >= 2 ? 2 : 1;
    const [hw] = CAR_HALF[p.t];
    for (let k = 0; k < n; k++) {
      // Driver out of the left door, partner out of the right.
      const side = k === 0 ? 1 : -1;
      const [x, z] = world(p, side * (hw + 0.45), 0.25);
      const r = this.footing(x, z, p.y ?? 0);
      const o: Officer = { x: r[0], y: r[2], z: r[1], yaw: p.yaw + side * Math.PI / 2, v: 0, u: Math.random(), seed: (p.seed ?? 0.5) * 7 + k * 0.37, scale: 0.94 + 0.05 * k, car: p, side, home: false };
      this.officers.push(o);
      if (keep && k === 0) at = o;
    }
    p.crew = n;
    p.v = 0;
    return at;
  }

  /** Officers chase, or walk back and get in. Returns true if one can see the player. */
  private officersStep(dt: number, px: number, pz: number, c: Car | null, hidden: boolean): boolean {
    const { game } = this.d;
    let seen = false;
    // Their target when the player is in a car: its driver's door.
    const [tx, tz] = c ? world(c, CAR_HALF[c.t][0] + 0.5, SEATS[c.t].d[2]) : [px, pz];
    for (let i = this.officers.length - 1; i >= 0; i--) {
      const o = this.officers[i];
      const car = o.car;
      if (o.held) continue; // (in the player's hands)
      // Knocked out (lies for a minute, then is gone) or stunned (gets up again).
      if ((o.downT ?? 0) > 0 || (o.stun ?? 0) > 0) {
        o.v = 0;
        o.down = true;
        if ((o.downT ?? 0) > 0) {
          o.downT! -= dt;
          if (o.downT! <= 0) {
            this.officers.splice(i, 1);
            car.crew = Math.max(0, (car.crew ?? 1) - 1);
          }
        } else {
          o.stun! -= dt;
          if (o.stun! <= 0) o.down = false;
        }
        continue;
      }
      const dist = Math.hypot(tx - o.x, tz - o.z);
      // Give up when the player is far ahead (or no longer wanted); come back if they return.
      if (!o.home && (this.stars === 0 || dist > 42 || hidden)) o.home = true;
      else if (o.home && this.stars > 0 && dist < 18 && !hidden) o.home = false;
      const [gx, gz] = o.home ? world(car, o.side * (CAR_HALF[car.t][0] + 0.45), 0.25) : [tx, tz];
      const gd = Math.hypot(gx - o.x, gz - o.z);
      if (o.home && gd < 0.6) {
        this.officers.splice(i, 1);
        car.crew = Math.max(0, (car.crew ?? 1) - 1);
        if (!car.crew) car.crewT = 0;
        continue;
      }
      let want = o.home ? 1.5 : gd > 2.2 ? OFFICER_RUN : gd > 0.9 ? 1.4 : 0;
      if (!o.home && this.stars > 0 && this.useWeapon(o, dt, dist, tx, tz, c)) want = 0;
      o.v += Math.max(-6 * dt, Math.min(4 * dt, want - o.v));
      if (gd > 0.3) {
        const err = wrap(Math.atan2(gx - o.x, gz - o.z) - o.yaw);
        o.yaw = wrap(o.yaw + Math.max(-7 * dt, Math.min(7 * dt, err)));
      }
      o.x += Math.sin(o.yaw) * o.v * dt;
      o.z += Math.cos(o.yaw) * o.v * dt;
      // Out of cars (traffic, police, the player's) and walls.
      const cars: CarInst[] = [...this.d.traffic.cars, ...this.police, ...this.left, ...this.fleet];
      if (c) cars.push(c);
      for (const k of cars) {
        const [hw, hl] = CAR_HALF[k.t];
        if (Math.abs(k.x - o.x) > hl + 1 || Math.abs(k.z - o.z) > hl + 1 || !level.same(k.y, o.y)) continue;
        const [lx, lz] = local(k, o.x, o.z);
        const ex = hw + 0.3 - Math.abs(lx), ez = hl + 0.3 - Math.abs(lz);
        if (ex <= 0 || ez <= 0) continue;
        const [wx, wz] = ex < ez ? world(k, Math.sign(lx || 1) * (hw + 0.3), lz) : world(k, lx, Math.sign(lz || 1) * (hl + 0.3));
        o.x = wx;
        o.z = wz;
      }
      const r = this.footing(o.x, o.z, o.y);
      [o.x, o.z, o.y] = [r[0], r[1], r[2]];
      if (!o.home && dist < 35) seen = true;
    }
    return seen;
  }

  /**
   * Police use of force, stepped by the wanted level as Korean police do: 삼단봉 (extendable baton)
   * at arm's length from one star, 테이저 from two, the .38 revolver from three, whose first round
   * is a blank (공포탄, a warning) and the rest live. Returns true while the officer stands to aim.
   */
  private useWeapon(o: Officer, dt: number, dist: number, tx: number, tz: number, c: Car | null): boolean {
    const { game, hud } = this.d;
    o.cd = (o.cd ?? 0.8) - dt;
    // (his real height: on a roof or a deck he may be seen and shot at, not touched)
    const ty = c ? (c.y ?? 0) : this.pv[1], near = level.same(o.y, ty, 2);
    const los = game.camera_clear(o.x, o.y + 1.3, o.z, tx, ty + 1.3, tz) > 0.98;
    const hand = new THREE.Vector3(o.x + Math.sin(o.yaw) * 0.45, o.y + 1.35, o.z + Math.cos(o.yaw) * 0.45);
    const body = new THREE.Vector3(tx, ty + 1.1, tz);
    const speed = c ? Math.abs(c.v) : this.lastSpeed;
    if (!c && dist > 1.5 && this.shielded?.()) {
      // A hostage in front of him: they hold their fire and shout (play/grab.ts).
      o.aim = 0;
      if (o.cd <= 0 && los && dist < 24) {
        o.cd = 5 + Math.random() * 3;
        hud.toast(['경찰: "그 사람 놔줘! 당장!"', '경찰: "인질 풀어! 쏘지 마, 쏘지 마!"', '경찰: "진정해! 천천히 내려놔!"'][Math.floor(Math.random() * 3)], 2000);
      }
      return los && dist < 24;
    }
    if (this.stars >= 3 && dist < 24 && dist > 2.5 && los) {
      // Revolver: stop, aim for a moment, fire.
      o.aim = (o.aim ?? 0) + dt;
      if (o.cd <= 0 && o.aim > 0.6) {
        if (!o.blank) {
          o.blank = true;
          o.cd = 2.2;
          this.gear.shot(hand, body, false);
          this.events.push({ k: 'blank' });
          hud.toast('경찰: "멈춰! 안 멈추면 쏜다!" · 공포탄 발사', 2200);
        } else {
          o.cd = 1.3 + Math.random() * 0.7;
          let p = Math.max(0.15, Math.min(0.7, 0.75 - dist * 0.025)) * (speed > 4 ? 0.5 : 1);
          if (this.stunT > 0) p = 0.9;
          if (c) p *= 0.6;
          let hit = Math.random() < p;
          const miss = hit ? new THREE.Vector3() : new THREE.Vector3((Math.random() - 0.5) * 2.5, (Math.random() - 0.3) * 1.2, (Math.random() - 0.5) * 2.5);
          let end = body.clone().add(miss);
          // A car (other than the player's) in the line of fire takes the round.
          const dir = end.clone().sub(hand);
          const len = dir.length();
          dir.divideScalar(len || 1);
          const blk = this.carOnRay(hand, dir, len - 0.3, c);
          if (blk) {
            hit = false;
            end = hand.clone().addScaledVector(dir, blk.t);
            addDamage(blk.c, CAR_HALF[blk.c.t], end.x, end.z, 5.5, 0.6);
          } else if (!hit) {
            // A miss flies on until a wall or the ground stops it.
            const far = hand.clone().addScaledVector(dir, 30);
            end = hand.clone().lerp(far, game.camera_clear(hand.x, hand.y, hand.z, far.x, far.y, far.z));
            if (dir.y < -0.01) end = hand.clone().addScaledVector(dir, Math.min(hand.distanceTo(end), (level.floorAt(o.x, o.z, o.y) - hand.y) / dir.y));
          }
          this.round(hand, end, hit ? 'body' : blk ? 'car' : 'wall');
          this.events.push({ k: 'shot', v: hit ? 1 : 0 });
          if (hit) this.damage(c ? 5 : 18, c ? 0 : 0.7);
        }
      }
      return true;
    }
    o.aim = 0;
    if (this.stars >= 2 && !c && dist < 7 && dist > 2.0 && near && los && o.cd <= 0) {
      // Taser: two darts on wires; a hit drops the player, rigid, for a few seconds.
      o.cd = 6;
      const hit = Math.random() < (speed > 4 ? 0.35 : 0.65);
      this.wireT = 0.9;
      this.wireFrom = o;
      this.gear.setWires(hand, hit ? body : body.clone().add(new THREE.Vector3(0.8, -0.6, 0.5)));
      this.events.push({ k: 'taser', v: hit ? 1 : 0 });
      if (hit) {
        this.stunT = 2.8;
        hud.toast('테이저에 맞았습니다!', 1600);
      }
      return true;
    }
    if (!c && dist < 1.5 && near && o.cd <= 0) {
      // Baton swing.
      o.cd = 1.1;
      this.events.push({ k: 'baton' });
      this.damage(7, 0.3);
    }
    return false;
  }

  /** Damage to the player; armour takes `soak` of it while it lasts. */
  private damage(n: number, soak: number) {
    const a = Math.min(this.armor, n * soak);
    this.armor -= a;
    this.hurt(n - a);
  }

  /** Taser stun timer, armour pickups and the helicopter. Returns true if the helicopter sees the player. */
  private gearStep(dt: number, px: number, pz: number, onFoot: boolean, hidden = false): boolean {
    const { hud, people } = this.d;
    // Stun: on the ground; wires stay on while the charge runs.
    if (this.stunT > 0) {
      this.stunT -= dt;
      people.heroDown = this.stunT > 0 && onFoot;
    }
    this.wireT -= dt;
    if (this.wireT <= 0) this.gear.setWires(null);
    else if (this.wireFrom) {
      const o = this.wireFrom;
      this.gear.setWires(new THREE.Vector3(o.x + Math.sin(o.yaw) * 0.45, o.y + 1.35, o.z + Math.cos(o.yaw) * 0.45), new THREE.Vector3(px, this.pv[1] + (this.stunT > 0 ? 0.25 : 1.1), pz));
    }
    // Armour: walk over a vest to put it on; it comes back after a few game hours.
    this.vests.forEach((v, i) => {
      if (v.back > 0) {
        v.back -= dt;
        if (v.back <= 0) this.gear.setVest(i, true);
      } else if (onFoot && Math.hypot(v.x - px, v.z - pz) < 1.1 && this.armor < 100 && level.with(v.y, 1.5)) {
        this.armor = 100;
        v.back = 600;
        this.gear.setVest(i, false);
        hud.toast('방탄복을 입었습니다', 1800);
        this.events.push({ k: 'armor' });
      }
    });
    hud.setArmor(this.armor);
    // Helicopter from four stars: flies in, circles the player at 38 m, leaves when the heat drops.
    let seen = false;
    if (this.stars >= 4 && !this.heli) {
      const a = Math.random() * Math.PI * 2;
      this.heli = { x: px + Math.sin(a) * 170, y: 55, z: pz + Math.cos(a) * 170, yaw: 0, a, leaving: false, hp: 500 };
      hud.toast('경찰 헬기 출동', 2000);
    }
    const h = this.heli;
    if (h && h.fall !== undefined) {
      // Shot down: spins on its axis and drops, exploding where it hits the ground.
      h.fall += dt;
      h.yaw += dt * (2 + h.fall * 3);
      h.y -= (2 + h.fall * 9) * dt;
      h.x += Math.sin(h.a) * 6 * dt;
      h.z += Math.cos(h.a) * 6 * dt;
      const gy = this.d.game.ground_y(h.x, h.z);
      if (h.y <= gy + 1.2) {
        this.heli = null;
        this.explode(h.x, gy, h.z, 1.5, h.blame !== false, '경찰 헬기 추락');
      }
      return false;
    }
    if (h) {
      h.leaving = this.stars < 4;
      // While the player is out of sight below ground it circles where they vanished.
      const cx = hidden ? this.lastSeen.x : px, cz = hidden ? this.lastSeen.z : pz;
      let gx: number, gz: number, gy: number;
      if (h.leaving) {
        const d = Math.hypot(h.x - cx, h.z - cz) || 1;
        gx = h.x + ((h.x - cx) / d) * 50;
        gz = h.z + ((h.z - cz) / d) * 50;
        gy = 70;
      } else {
        h.a += dt * 0.22;
        gx = cx + Math.sin(h.a) * 28;
        gz = cz + Math.cos(h.a) * 28;
        gy = 38;
      }
      // Searchlight: on the player, or sweeping the streets round the last sighting.
      const t = this.clock;
      this.heliAim = hidden ? { x: cx + Math.sin(t * 0.7) * 14, z: cz + Math.cos(t * 0.53) * 14 } : { x: px, z: pz };
      const dx = gx - h.x, dz = gz - h.z;
      const d = Math.hypot(dx, dz);
      const v = Math.min(22, d * 0.8);
      if (d > 0.01) {
        h.x += (dx / d) * v * dt;
        h.z += (dz / d) * v * dt;
      }
      h.y += (gy - h.y) * Math.min(1, dt * 0.5);
      // Nose towards where it is going when moving fast, else towards the player.
      const look = v > 10 ? Math.atan2(dx, dz) : Math.atan2(cx - h.x, cz - h.z);
      h.yaw += wrap(look - h.yaw) * Math.min(1, dt * 1.5);
      const hd = Math.hypot(h.x - px, h.z - pz);
      if (!h.leaving && !hidden && hd < 90) seen = true;
      if (h.leaving && hd > 260) this.heli = null;
    }
    return seen;
  }

  private drawBars() {
    let n = 0;
    const blink = Math.floor(this.clock * 6) % 2;
    const px = this.pv[0], pz = this.pv[2];
    const bars: CarInst[] = [...this.police];
    for (const c of this.d.cars.parkedCars) if (c.t === 0 && c.route === 1 && Math.abs(c.x - px) < 120 && Math.abs(c.z - pz) < 120) bars.push(c);
    if (this.car && this.car.t === 0 && this.car.route === 1) bars.push(this.car);
    for (const p of bars) {
      if (n + 2 > 24) break;
      const [, hl] = CAR_HALF[p.t];
      const chase = this.police.includes(p as Car), live = chase ? this.stars > 0 : p === this.car;
      for (const side of [-1, 1]) {
        const [x, z] = world(p, side * 0.27, -hl * 0.1);
        this.q.setFromAxisAngle(this.v3.set(0, 1, 0), p.yaw);
        this.m.compose(this.s3.set(x, (p.y ?? 0) + 1.6, z), this.q, this.v3.set(1, 1, 1));
        this.bar.setMatrixAt(n, this.m);
        const red = (side > 0) === (blink === 0) && live;
        this.col.setRGB(red ? 3 : 0.15, 0.1, red ? 0.15 : live ? 3 : 0.3);
        this.bar.setColorAt(n, this.col);
        n++;
      }
    }
    this.bar.count = n;
    this.bar.instanceMatrix.needsUpdate = true;
    if (this.bar.instanceColor) this.bar.instanceColor.needsUpdate = true;
  }

  private hurt(n: number) {
    if (n <= 0 || this.god || this.ghost) return;
    this.hp -= n;
    this.hurtT = 0;
  }

  // ------------------------------------------------------------------ death / arrest
  /** Arrested on the spot (the police followed the player into a black market): `note` on the screen. */
  bust(note: string) {
    if (this.state !== 'play' || this.god || this.ghost) return;
    this.arrestNote = note;
    this.begin('busted');
  }

  /** Shot dead on the spot, armour or not (the black-market dealer's submachine gun). */
  execute() {
    if (this.state !== 'play' || this.god || this.ghost) return;
    this.armor = 0;
    this.hp = 0;
    this.hurtT = 0;
    this.d.hud.setHealth(0);
    this.begin('wasted');
  }

  private begin(kind: 'wasted' | 'busted') {
    this.events.push({ k: kind });
    this.state = kind;
    this.stateT = 0;
    this.d.canvas.style.filter = 'grayscale(1) contrast(1.08)';
    if (kind === 'wasted') this.d.people.heroDown = !this.car;
    const fee = kind === 'wasted' ? Math.min(this.money, 30000) : Math.min(this.money, 50000);
    this.money -= fee;
    const note = kind === 'busted' ? this.arrestNote : null;
    this.arrestNote = null;
    this.d.hud.overlay(kind, kind === 'wasted' ? `병원비 ₩${fee.toLocaleString('ko-KR')}이 청구되었습니다` : note ? `${note}\n벌금 ₩${fee.toLocaleString('ko-KR')} · 지구대에서 풀려납니다` : `벌금 ₩${fee.toLocaleString('ko-KR')} · 지구대에서 풀려납니다`);
  }

  private endScreen(dt: number, pv: Float32Array) {
    // dt arrives slowed down: count the screen's length in real time.
    this.stateT += dt / this.timeScale;
    this.timeScale = this.stateT < 2.5 ? 0.3 : 1;
    if (this.car) this.car.v *= 1 - Math.min(1, dt * 2);
    if (this.car) this.d.game.place_player(this.car.x, this.car.z, this.car.yaw, 0);
    void pv;
    if (this.stateT < 4.5) return;
    // Respawn.
    this.victims.clear();
    if (this.car) {
      const c = this.car;
      this.car.v = 0;
      this.anim = null;
      this.d.people.heroAct = null;
      this.door.set(null, 0);
      this.exit(true);
      void c;
    }
    const wasted = this.state === 'wasted';
    const real = this.d.facility?.(wasted ? 'hospital' : 'police', pv[0], pv[2]) ?? null;
    const at0 = real?.door ?? (wasted ? this.d.hospital : this.d.station);
    const at = this.d.safe?.(at0.x, at0.z) ?? at0;
    this.d.game.set_driving(false);
    this.d.game.spawn(at.x, at.z);
    this.d.people.heroDown = false;
    this.d.people.heroSeat = null;
    this.hp = 100;
    this.stars = 0;
    this.arrestT = 0;
    this.stunT = 0;
    this.heldT = 0;
    this.staggerT = 0;
    this.rushT = 0;
    this.heli = null;
    this.gear.setWires(null);
    this.officers = [];
    this.police = [];
    this.unseen = 0;
    this.timeScale = 1;
    this.state = 'play';
    this.d.canvas.style.filter = '';
    this.d.hud.overlay(null);
    this.d.hud.setWanted(0, false);
    this.d.hud.toast(wasted ? `${real?.name ?? '병원'} 앞에서 정신을 차렸습니다` : `${real?.name ?? '지구대'}에서 풀려났습니다`, 3000);
  }
}

