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
import * as THREE from 'three';
import type { Game } from '../wasm/kta_wasm';
import { CAR_HALF, SEATS, type CarInst, type CarLayer, type Traffic } from '../render/traffic';
import type { People, Walker } from '../render/humans';
import type { Hud } from '../hud/hud';
import { BIT } from '../platform/input';
import { STATIONS_PLACED } from '../render/bikes';

type Car = CarInst & { v: number; steer: number; stuck: number; back: number; seen?: number; hitT?: number; crewT?: number };
/** A police officer on foot, from car `car` (its door at side `side`). */
type Officer = Walker & { car: Car; side: number; home: boolean };
/** Officers' running speed: faster than the player's run off the mark (3.4 m/s), slower than a
 * full sprint (6.6 m/s): only a sustained sprint gets away. */
const OFFICER_RUN = 4.8;
const TTAREUNGI = 13;
/** 또롱이 fares: the one-hour pass, and the overtime charge per started 5 minutes (game time). */
const RENT_FEE = 1000, RENT_MIN = 60, OVER_FEE = 200;
/** Within this distance of a station's middle a 또롱이 is at the station (rent / return). */
const STATION_R = 9;

/**
 * Per type (sedan, compact, SUV, taxi, truck, bus, large, small SUV, van, boxy, scooter,
 * motorbike, bicycle, 또롱이): top speed m/s, acceleration m/s².
 */
const TOP = [36, 30, 34, 36, 26, 20, 38, 32, 30, 26, 22, 34, 9, 7];
const ACC = [5.5, 4.5, 5, 5.5, 3.5, 2.2, 6, 4.8, 4.2, 4, 4.5, 7.5, 2.4, 1.9];
const TWO = 10;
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
}

export class Play {
  car: Car | null = null;
  hp = 100;
  stars = 0;
  money = 52000;
  /** Slow motion during the death / arrest screens. */
  timeScale = 1;
  /** One-shot happenings for sound and voice (the audio layer drains it each frame). */
  events: { k: string; v?: number }[] = [];
  /** Driver input this frame (engine and tyre sounds). */
  throttle = 0;
  brakeHeld = false;
  steerIn = 0;
  state: 'play' | 'wasted' | 'busted' = 'play';
  private stateT = 0;
  police: Car[] = [];
  /** Cars the player left: solid, and traffic stops for them. */
  private left: CarInst[] = [];
  private unseen = 0;
  private hurtT = 99;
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

  constructor(private d: PlayDeps) {
    // Police light bars: two lamps per car, red and blue, alternating.
    this.bar = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.13, 0.26), new THREE.MeshBasicMaterial({ toneMapped: false }), 12);
    this.bar.count = 0;
    this.bar.frustumCulled = false;
    this.bar.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(12 * 3), 3);
    d.scene.add(this.bar);
  }

  /** Officers on foot, for the people renderer. */
  walkers(): readonly Walker[] {
    return this.officers;
  }

  get driving() {
    return this.car !== null;
  }

  /** Vehicles outside the traffic that must be solid / avoided (left cars, police). */
  solids(): CarInst[] {
    return [...this.left, ...this.police];
  }

  /** Moving vehicles to draw on top of the traffic. */
  movers(): CarInst[] {
    return this.car ? [this.car, ...this.police] : this.police;
  }

  // ------------------------------------------------------------------ crimes
  crime(stars: number, why: string) {
    const before = this.stars;
    this.events.push({ k: 'crime', v: stars });
    this.stars = Math.min(5, Math.max(this.stars, Math.min(5, this.stars + stars)));
    this.unseen = 0;
    if (this.stars > before) this.d.hud.toast(`${why} · 수배 ${'★'.repeat(this.stars)}`);
  }

  private witnesses(x: number, z: number, cv: Float32Array, r = 14) {
    let n = 0;
    for (let i = 0; i < cv.length; i += 4) if (Math.abs(cv[i] - x) < r && Math.abs(cv[i + 1] - z) < r && Math.hypot(cv[i] - x, cv[i + 1] - z) < r) n++;
    return n;
  }

  // ------------------------------------------------------------------ enter / exit
  /** F pressed. `p` = player x, z. */
  use(px: number, pz: number, cv: Float32Array) {
    if (this.state !== 'play') return;
    if (this.car) return this.exit();
    let best: { c: CarInst; d: number; moving: boolean } | null = null;
    const consider = (c: CarInst, moving: boolean) => {
      const [hw, hl] = CAR_HALF[c.t];
      const [lx, lz] = local(c, px, pz);
      if (Math.abs(lx) > hw + 1.5 || Math.abs(lz) > hl + 0.6) return;
      const dd = Math.hypot(c.x - px, c.z - pz);
      if (!best || dd < best.d) best = { c, d: dd, moving };
    };
    for (const c of this.d.cars.parkedCars) consider(c, false);
    for (const c of this.d.traffic.cars) if ((c as unknown as Car).v < 8) consider(c, true);
    if (!best) return this.d.hud.toast('근처에 탈 수 있는 차가 없습니다', 1500);
    const { c, moving } = best as { c: CarInst; moving: boolean };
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
      this.board(c, false);
      return;
    }
    if (moving) {
      this.d.traffic.take(c as never);
      this.events.push({ k: 'jack' });
      this.crime(1, '차량 강탈');
    } else {
      this.d.cars.takeParked(c);
      if (mine) this.left.splice(this.left.indexOf(c), 1);
      // Parked cars from the map are part of the collision grid: drop this one's footprint.
      else if (c.t < TWO) this.d.game.clear_footprint(c.x, c.z, CAR_HALF[c.t][1] + 0.35);
      if (!mine && this.witnesses(c.x, c.z, cv) >= 2) this.crime(1, '차량 절도 목격됨');
      else if (!mine) this.d.hud.toast('차를 훔쳤습니다', 1500);
    }
    this.board(c, moving);
  }

  private board(c: CarInst, moving: boolean) {
    this.events.push({ k: 'enter', v: c.t });
    this.car = { t: c.t, x: c.x, z: c.z, yaw: c.yaw, color: c.color, route: c.route, seed: c.seed, player: true, v: moving ? (c as unknown as Car).v * 0.3 : 0, steer: 0, stuck: 0, back: 0, roll: c.roll ?? 0, y: c.y, pitch: c.pitch, under: c.under };
    this.d.game.set_driving(true);
    this.d.traffic.playerBox = CAR_HALF[c.t];
  }

  private stationAt(x: number, z: number) {
    return STATIONS_PLACED.find((s) => Math.hypot(s.x - x, s.z - z) < STATION_R) ?? null;
  }

  /** Overtime charge for `min` minutes ridden. */
  private overFee(min: number) {
    return Math.ceil(Math.max(0, min - RENT_MIN) / 5) * OVER_FEE;
  }

  private exit() {
    this.events.push({ k: 'exit' });
    const c = this.car!;
    if (Math.abs(c.v) > 4) return this.d.hud.toast('멈춘 뒤에 내리세요', 1200);
    const parked: CarInst = { t: c.t, x: c.x, z: c.z, yaw: c.yaw, color: c.color, route: c.route, seed: c.seed, y: c.y, pitch: c.pitch, under: c.under };
    const st = c.t === TTAREUNGI && this.rent ? this.stationAt(c.x, c.z) : null;
    // Returned at a station: into the first free dock.
    const slot = st?.slots.find((q) => !this.d.cars.parkedCars.some((o) => Math.hypot(o.x - q.x, o.z - q.z) < 0.4));
    if (st && slot && this.rent) {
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
    const [x, z] = world(c, hw + (c.t >= TWO ? 0.45 : 0.6), SEATS[c.t].d[2]);
    this.car = null;
    this.d.people.heroSeat = null;
    this.d.game.set_driving(false);
    // In the station: step off onto its floor (beside the vehicle, or where it stands).
    if (c.under) {
      if (!this.d.game.place_under(x, z, c.y ?? 0)) this.d.game.place_under(c.x, c.z, c.y ?? 0);
    } else this.d.game.spawn(x, z);
    this.d.traffic.playerBox = [0.4, 0.4];
  }

  /** Debug: put the player in a new car of type `t` where they stand. */
  give(t: number, x: number, z: number, yaw: number) {
    if (this.car) this.exit();
    this.car = { t, x, z, yaw, color: 0x8a8d91, seed: 0.5, player: true, v: 0, steer: 0, stuck: 0, back: 0, roll: 0 };
    this.d.game.set_driving(true);
    this.d.traffic.playerBox = CAR_HALF[t];
  }

  // ------------------------------------------------------------------ vehicle dynamics
  /** Box-vs-box push for car `c` against another car `o` (sampled as three circles along it). */
  private bump(c: Car, o: CarInst): number {
    const [hw, hl] = CAR_HALF[c.t];
    const [ow, ol] = CAR_HALF[o.t];
    if (Math.abs(o.x - c.x) > hl + ol + 1 || Math.abs(o.z - c.z) > hl + ol + 1) return 0;
    let hit = 0;
    for (const k of [-0.6, 0, 0.6]) {
      const [sx, sz] = world(o, 0, k * ol);
      const [lx, lz] = local(c, sx, sz);
      const cx = Math.max(-hw, Math.min(hw, lx)), cz = Math.max(-hl, Math.min(hl, lz));
      const dx = lx - cx, dz = lz - cz;
      const dd = Math.hypot(dx, dz);
      if (dd >= ow) continue;
      // Push c away from the sample point.
      const pen = ow - dd;
      const nx = dd > 1e-4 ? dx / dd : lx >= 0 ? 1 : -1, nz = dd > 1e-4 ? dz / dd : 0;
      const [wx, wz] = world({ x: 0, z: 0, yaw: c.yaw }, -nx * pen, -nz * pen);
      c.x += wx;
      c.z += wz;
      hit = Math.max(hit, Math.abs(c.v));
    }
    return hit;
  }

  /** Walls and parked cars (core grid): three circles along the car. Returns impact speed. */
  private walls(c: Car): number {
    const [hw, hl] = CAR_HALF[c.t];
    let ox = 0, oz = 0, n = 0;
    for (const k of [-1, 0, 1]) {
      const lz = k * (hl - hw * 0.9);
      const [x, z] = world(c, 0, lz);
      const r = this.d.game.resolve_circle(x, z, hw * 0.95);
      if (Math.abs(r[0] - x) + Math.abs(r[1] - z) > 1e-4) {
        ox += r[0] - x;
        oz += r[1] - z;
        n++;
      }
    }
    if (!n) return 0;
    c.x += ox / n;
    c.z += oz / n;
    // Speed into the wall is lost; along it is kept in part.
    const len = Math.hypot(ox, oz) || 1;
    const into = Math.abs((Math.sin(c.yaw) * ox + Math.cos(c.yaw) * oz) / len);
    const imp = Math.abs(c.v) * into;
    c.v *= 1 - 0.85 * into;
    return imp;
  }

  private drive(c: Car, dt: number, throttle: number, steerIn: number, handbrake: boolean) {
    const top = TOP[c.t], acc = ACC[c.t];
    if (throttle > 0) c.v += (c.v < 0 ? acc * 2.2 : acc * (1 - Math.max(0, c.v) / top)) * dt;
    else if (throttle < 0) c.v -= (c.v > 0.5 ? 11 : acc * 0.7 * (1 + c.v / 7)) * dt;
    else c.v -= Math.sign(c.v) * Math.min(Math.abs(c.v), (1.2 + 0.012 * c.v * c.v) * dt);
    if (handbrake) c.v -= Math.sign(c.v) * Math.min(Math.abs(c.v), 9 * dt);
    c.v = Math.max(-7, Math.min(top, c.v));
    // Steering lock tightens with speed; the handbrake lets the rear step out.
    const two = c.t >= TWO;
    const lock = (two ? 0.75 : 0.6) / (1 + Math.abs(c.v) / (two ? 7 : 11));
    c.steer += (steerIn * lock - c.steer) * Math.min(1, dt * 6);
    const wb = CAR_HALF[c.t][1] * 1.2;
    c.yaw += (c.v * Math.tan(c.steer)) / wb * dt * (handbrake ? 1.6 : 1);
    c.x += Math.sin(c.yaw) * c.v * dt;
    c.z += Math.cos(c.yaw) * c.v * dt;
    c.roll = (c.roll ?? 0) + c.v * dt;
    // Two-wheelers lean into the turn (lateral acceleration v²·κ against gravity).
    if (two) {
      const want = Math.atan((c.v * c.v * Math.tan(c.steer)) / wb / 9.81);
      c.lean = (c.lean ?? 0) + (Math.max(-0.5, Math.min(0.5, want)) - (c.lean ?? 0)) * Math.min(1, dt * 5);
    }
  }

  // ------------------------------------------------------------------ police
  private spawnPolice(px: number, pz: number) {
    // A lane point in a ring round the player (out of sight, not too far to arrive).
    const spots: [number, number, number][] = [];
    for (const L of this.d.traffic.lanes) {
      if (L.busOnly) continue;
      for (let i = 0; i + 3 < L.pts.length; i += 2) {
        const x = L.pts[i], z = L.pts[i + 1];
        const dd = Math.hypot(x - px, z - pz);
        if (dd > 55 && dd < 120) spots.push([x, z, Math.atan2(L.pts[i + 2] - x, L.pts[i + 3] - z)]);
      }
    }
    if (!spots.length) return;
    const [x, z, yaw] = spots[Math.floor(Math.random() * spots.length)];
    this.police.push({ t: 0, x, z, yaw, color: POLICE_COLOR, route: 1, v: 6, steer: 0, stuck: 0, back: 0, seen: 0, seed: Math.random() });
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
      const stopAt = Math.max(0, dist - 5.5);
      let vt = Math.min(24, Math.sqrt(2 * 6 * stopAt));
      vt *= 1 - Math.min(0.75, Math.abs(err) / 2.4);
      // Facing away and close: stop where it is rather than circling.
      if (Math.abs(err) > 2.2 && dist < 12) vt = 0;
      const th = p.v < vt - 0.5 ? 1 : p.v > vt + 0.5 ? -1 : 0;
      this.drive(p, dt, th, Math.max(-1, Math.min(1, err * 2)), vt === 0 && Math.abs(p.v) > 2);
    }
    this.walls(p);
    for (const o of this.d.traffic.cars) this.bump(p, o);
    for (const o of this.police) if (o !== p) this.bump(p, o);
    for (const o of this.left) this.bump(p, o);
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
    // ---- the player's car
    const c = this.car;
    if (c) {
      const throttle = (bits & BIT.FWD ? 1 : 0) - (bits & BIT.BACK ? 1 : 0);
      const steer = (bits & BIT.LEFT ? 1 : 0) - (bits & BIT.RIGHT ? 1 : 0);
      this.throttle = throttle;
      this.steerIn = steer;
      this.brakeHeld = keys.brake;
      const x0 = c.x, z0 = c.z, y0 = c.y ?? 0;
      this.drive(c, dt, throttle, steer, keys.brake);
      // Street stairs lead into the station with the vehicle too.
      const [hw0] = CAR_HALF[c.t];
      const u = game.vehicle_under(x0, z0, c.x, c.z, y0, c.t >= TWO ? 0.35 : hw0 * 0.95);
      let imp = 0;
      if (u[3] > 0) {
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
        if (c.under) Object.assign(c, { under: false, y: 0, pitch: 0 });
        imp = this.walls(c);
      }
      if (!c.under) for (const o of this.d.traffic.cars) imp = Math.max(imp, this.bump(c, o) * 0.6);
      for (const o of this.police) {
        const h = this.bump(c, o);
        if (h > 6) this.crime(1, '경찰차 들이받음');
        imp = Math.max(imp, h * 0.6);
      }
      for (const o of this.left) imp = Math.max(imp, this.bump(c, o) * 0.5);
      if (imp > 3) {
        if (imp > 4) this.events.push({ k: 'crash', v: imp });
        c.v *= 0.5;
      }
      if (imp > 11) this.hurt((imp - 11) * 2.2);
      // Pedestrians in the way: knocked down if hit hard enough.
      if (Math.abs(c.v) > 3) {
        const [hw, hl] = CAR_HALF[c.t];
        for (let i = 0, k = 0; k < cv.length; i++, k += 4) {
          if (Math.abs(cv[k] - c.x) > hl + 1 || Math.abs(cv[k + 1] - c.z) > hl + 1) continue;
          const [lx, lz] = local(c, cv[k], cv[k + 1]);
          if (Math.abs(lx) < hw + 0.25 && Math.abs(lz) < hl + 0.25) {
            people.knockDown(i, cv[k], crowdY[i] ?? 0, cv[k + 1], c.yaw + Math.PI / 2);
            game.knock_pedestrian(i);
            c.v *= 0.85;
            this.events.push({ k: 'pedHit' });
            this.crime(1, '보행자 사고');
          }
        }
      }
      game.place_player(c.x, c.z, c.yaw, Math.abs(c.v));
      const st = SEATS[c.t].d;
      // The rider leans with the bike (about the ground contact line): hip and body origin.
      const a = -(c.lean ?? 0), ca = Math.cos(a), sa = Math.sin(a);
      const hx = st[0] * ca - st[1] * sa, hy = st[0] * sa + st[1] * ca;
      const [sx, sz] = world(c, hx + 0.5 * sa, st[2]);
      people.heroSeat = { x: sx, y: hy - 0.5 * ca + 0.5 + (c.y ?? 0), z: sz, yaw: c.yaw, ride: c.t >= TWO, lean: a, pitch: c.pitch ?? 0 };
    } else {
      // ---- on foot: cars hitting the player
      for (const o of this.d.traffic.cars as unknown as Car[]) {
        if (Math.abs(o.v) < 4) continue;
        const [hw, hl] = CAR_HALF[o.t];
        const [lx, lz] = local(o, pv[0], pv[2]);
        if (Math.abs(lx) < hw + 0.35 && Math.abs(lz) < hl + 0.35 && this.clock - (o.hitT ?? -9) > 1.5) {
          o.hitT = this.clock;
          this.hurt((Math.abs(o.v) - 3) * 9);
          hud.toast('차에 치였습니다', 1200);
          this.events.push({ k: 'hitByCar', v: Math.abs(o.v) });
        }
      }
    }
    if (this.rent) this.rentStep(dt);
    if (this.hurtT > 8 && this.hp < 50) this.hp = Math.min(50, this.hp + dt * 1.5);
    hud.setHealth(this.hp);
    if (this.hp <= 0) return this.begin('wasted');

    // ---- wanted level and police
    const px = pv[0], pz = pv[2];
    const wantN = this.stars;
    if (this.police.length < wantN && Math.random() < dt * 0.8) this.spawnPolice(px, pz);
    let seen = false;
    for (let i = this.police.length - 1; i >= 0; i--) {
      const p = this.police[i];
      const far = Math.hypot(p.x - px, p.z - pz);
      if (p.crew) {
        // Officers out: the car waits where it stopped (it can still be pushed about).
        this.drive(p, dt, 0, 0, true);
        this.walls(p);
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
        this.walls(p);
        if (far > 140) this.police.splice(i, 1);
        continue;
      }
      this.policeAI(p, dt, px, pz);
      if (far < 70 && game.camera_clear(p.x, 1.3, p.z, px, 1.3, pz) > 0.98) seen = true;
      // Stopped close to the player: the crew gets out (not again right after getting back in).
      if (Math.abs(p.v) < 1.5 && far < 16 && (p.crewT ?? 99) > 6 && (!c || Math.abs(c.v) < 3)) this.crewOut(p);
    }
    if (this.officersStep(dt, px, pz, c)) seen = true;
    if (this.stars > 0) {
      this.unseen = seen ? 0 : this.unseen + dt;
      if (this.unseen > 10 + this.stars * 4) {
        this.stars--;
        this.unseen = 0;
        hud.toast(this.stars ? `수배 ${'★'.repeat(this.stars)}` : '수배 해제');
      }
      // Arrest: a police car stopped right beside a stopped (or walking) player.
      const slow = c ? Math.abs(c.v) < 1.5 : pv[4] < 2.5;
      const near = this.police.some((p) => !p.crew && Math.abs(p.v) < 1.5 && Math.hypot(p.x - px, p.z - pz) < 8.5);
      // An officer's hand on the player (on foot), or at the driver's door of a stopped car.
      const [dx, dz] = c ? world(c, CAR_HALF[c.t][0] + 0.5, SEATS[c.t].d[2]) : [px, pz];
      const grab = this.officers.some((o) => !o.home && Math.hypot(o.x - dx, o.z - dz) < (c ? 1.3 : 1.15));
      if (grab && (!c || Math.abs(c.v) < 1.5)) this.arrestT += dt * (c ? 1.6 : 2.6);
      else this.arrestT = slow && near ? this.arrestT + dt : Math.max(0, this.arrestT - dt * 2);
      if (this.arrestT > (c ? 3.5 : 2.5)) return this.begin('busted');
    } else this.arrestT = 0;
    hud.setWanted(this.stars, seen);
    this.d.traffic.obstacles = this.solids().map((o) => ({ x: o.x, z: o.z, hw: CAR_HALF[o.t][0], hl: CAR_HALF[o.t][1] }));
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
  private crewOut(p: Car) {
    const n = this.stars >= 2 ? 2 : 1;
    const [hw] = CAR_HALF[p.t];
    for (let k = 0; k < n; k++) {
      // Driver out of the left door, partner out of the right.
      const side = k === 0 ? 1 : -1;
      const [x, z] = world(p, side * (hw + 0.45), 0.25);
      const r = this.d.game.resolve_circle(x, z, 0.3);
      this.officers.push({ x: r[0], y: this.d.game.ground_y(r[0], r[1]), z: r[1], yaw: p.yaw + side * Math.PI / 2, v: 0, u: Math.random(), seed: (p.seed ?? 0.5) * 7 + k * 0.37, scale: 0.94 + 0.05 * k, car: p, side, home: false });
    }
    p.crew = n;
    p.v = 0;
  }

  /** Officers chase, or walk back and get in. Returns true if one can see the player. */
  private officersStep(dt: number, px: number, pz: number, c: Car | null): boolean {
    const { game } = this.d;
    let seen = false;
    // Their target when the player is in a car: its driver's door.
    const [tx, tz] = c ? world(c, CAR_HALF[c.t][0] + 0.5, SEATS[c.t].d[2]) : [px, pz];
    for (let i = this.officers.length - 1; i >= 0; i--) {
      const o = this.officers[i];
      const car = o.car;
      const dist = Math.hypot(tx - o.x, tz - o.z);
      // Give up when the player is far ahead (or no longer wanted); come back if they return.
      if (!o.home && (this.stars === 0 || dist > 42)) o.home = true;
      else if (o.home && this.stars > 0 && dist < 18) o.home = false;
      const [gx, gz] = o.home ? world(car, o.side * (CAR_HALF[car.t][0] + 0.45), 0.25) : [tx, tz];
      const gd = Math.hypot(gx - o.x, gz - o.z);
      if (o.home && gd < 0.6) {
        this.officers.splice(i, 1);
        car.crew = Math.max(0, (car.crew ?? 1) - 1);
        if (!car.crew) car.crewT = 0;
        continue;
      }
      const want = o.home ? 1.5 : gd > 2.2 ? OFFICER_RUN : gd > 0.9 ? 1.4 : 0;
      o.v += Math.max(-6 * dt, Math.min(4 * dt, want - o.v));
      if (gd > 0.3) {
        const err = wrap(Math.atan2(gx - o.x, gz - o.z) - o.yaw);
        o.yaw = wrap(o.yaw + Math.max(-7 * dt, Math.min(7 * dt, err)));
      }
      o.x += Math.sin(o.yaw) * o.v * dt;
      o.z += Math.cos(o.yaw) * o.v * dt;
      // Out of cars (traffic, police, the player's) and walls.
      const cars: CarInst[] = [...this.d.traffic.cars, ...this.police, ...this.left];
      if (c) cars.push(c);
      for (const k of cars) {
        const [hw, hl] = CAR_HALF[k.t];
        if (Math.abs(k.x - o.x) > hl + 1 || Math.abs(k.z - o.z) > hl + 1) continue;
        const [lx, lz] = local(k, o.x, o.z);
        const ex = hw + 0.3 - Math.abs(lx), ez = hl + 0.3 - Math.abs(lz);
        if (ex <= 0 || ez <= 0) continue;
        const [wx, wz] = ex < ez ? world(k, Math.sign(lx || 1) * (hw + 0.3), lz) : world(k, lx, Math.sign(lz || 1) * (hl + 0.3));
        o.x = wx;
        o.z = wz;
      }
      const r = game.resolve_circle(o.x, o.z, 0.3);
      o.x = r[0];
      o.z = r[1];
      o.y = game.ground_y(o.x, o.z);
      if (!o.home && dist < 35) seen = true;
    }
    return seen;
  }

  private drawBars() {
    let n = 0;
    const blink = Math.floor(this.clock * 6) % 2;
    for (const p of this.police) {
      if (n + 2 > 12) break;
      const [, hl] = CAR_HALF[p.t];
      for (const side of [-1, 1]) {
        const [x, z] = world(p, side * 0.27, -hl * 0.1);
        this.q.setFromAxisAngle(this.v3.set(0, 1, 0), p.yaw);
        this.m.compose(this.s3.set(x, 1.6, z), this.q, this.v3.set(1, 1, 1));
        this.bar.setMatrixAt(n, this.m);
        const red = (side > 0) === (blink === 0) && this.stars > 0;
        this.col.setRGB(red ? 3 : 0.15, 0.1, red ? 0.15 : this.stars > 0 ? 3 : 0.3);
        this.bar.setColorAt(n, this.col);
        n++;
      }
    }
    this.bar.count = n;
    this.bar.instanceMatrix.needsUpdate = true;
    if (this.bar.instanceColor) this.bar.instanceColor.needsUpdate = true;
  }

  private hurt(n: number) {
    if (n <= 0) return;
    this.hp -= n;
    this.hurtT = 0;
  }

  // ------------------------------------------------------------------ death / arrest
  private begin(kind: 'wasted' | 'busted') {
    this.events.push({ k: kind });
    this.state = kind;
    this.stateT = 0;
    this.d.canvas.style.filter = 'grayscale(1) contrast(1.08)';
    if (kind === 'wasted') this.d.people.heroDown = !this.car;
    const fee = kind === 'wasted' ? Math.min(this.money, 30000) : Math.min(this.money, 50000);
    this.money -= fee;
    this.d.hud.overlay(kind, kind === 'wasted' ? `병원비 ₩${fee.toLocaleString('ko-KR')}이 청구되었습니다` : `벌금 ₩${fee.toLocaleString('ko-KR')} · 지구대에서 풀려납니다`);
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
    if (this.car) {
      const c = this.car;
      this.car.v = 0;
      this.exit();
      void c;
    }
    const at = this.state === 'wasted' ? this.d.hospital : this.d.station;
    this.d.game.set_driving(false);
    this.d.game.spawn(at.x, at.z);
    this.d.people.heroDown = false;
    this.d.people.heroSeat = null;
    this.hp = 100;
    this.stars = 0;
    this.arrestT = 0;
    this.officers = [];
    this.police = [];
    this.unseen = 0;
    this.timeScale = 1;
    this.state = 'play';
    this.d.canvas.style.filter = '';
    this.d.hud.overlay(null);
    this.d.hud.setWanted(0, false);
    this.d.hud.toast(at === this.d.hospital ? '병원 앞에서 정신을 차렸습니다' : '지구대에서 풀려났습니다', 3000);
  }
}

