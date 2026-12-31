// Riding the city buses by walking in and out of their open doors, as on the subway (sim/metro.ts):
// no key, no fade, no cut. A bus standing at a stop with its doors open is a place one walks into;
// it then drives on through the real traffic simulation (render/traffic.ts: turns, signals, other
// cars) with the player in it, and at the next stop he walks out.
//
// How (unlike the train, the bus is in the open city: the world round it cannot be hidden, and the
// core's player position drives streaming, the wanted level, the crowd and the map, so it must stay
// the real one):
//   - The player keeps walking in the core, in world coordinates, on the road under the bus. The bus
//     is a moving floor: before each core step the player is carried by the bus's motion since the
//     last frame (position turned and moved with it, heading, velocity and the view turned by its
//     yaw change), then the step walks him, then he is kept inside the bus (the aisle, the door
//     wells, the wheelchair bay; seats, the cab and walls are solid; out only through an open door).
//   - The bus is drawn where the player was carried to (the pose of the frame start; the traffic
//     moves it again later in the frame), so the bus, its riders, the hero and the camera agree.
//   - Heights: the core keeps him on the road; what is drawn (hero, camera) is lifted to the bus's
//     floor (low front 0.36 m, the step, raised rear 0.62 m), eased like a kerb step.
//   - Only one bus at a time can be walked into: the one nearest the player, drawn by
//     render/busshell.ts with doors that open, a whole inside and lit readers.
// Card readers: the hero taps automatically on the way in (front door) and out (middle door) through
// `onTap` (wired to the transit card, play/tcard.ts, by main). A refused card: the driver says so and
// waits a little; the player gets off or, after a short while, is let ride.
import * as THREE from 'three';
import { BUS_FLOOR, BUS_FLOOR_REAR, BUS_READERS, BUS_SEATS, BUS_STAND, DOORS, FRONT, REAR, STEP_Z, WX } from '../render/businterior';
import { BusShell } from '../render/busshell';
import { level } from '../play/level';
import { busSeated, busStanding, sizeOf, type CarInst, type Traffic, type TrafficCar } from '../render/traffic';

export type BusTapKind = 'bus-in' | 'bus-out';
export type BusTap = (kind: BusTapKind, at: { x: number; y: number; z: number }) => { ok: boolean; note?: string };

/** What the ride moves the player with (the core). */
export interface BusCore {
  place_player(x: number, z: number, yaw: number, v: number): void;
  turn_player(a: number): void;
  resolve_circle(x: number, z: number, r: number): ArrayLike<number>;
}

/** Outer half width and half length of the body (model metres). */
const HW = 1.245, HL = 5.5;
/** The player's body radius against the bus's walls, seats and posts. */
const R = 0.17;
/** Where the body's middle may be inside (model frame, x0 x1 z0 z1): the walkable floor. */
const RECTS: [number, number, number, number][] = [
  [-1.0, 0.0, 3.27, 4.72], // by the front door, up to the fare box and the cab
  [-0.05, 0.05, 1.45, 3.4], // aisle between the seats over the front wheels
  [-0.05, 0.05, -0.95, 1.6], // low-floor aisle
  [-0.05, 1.0, -2.28, -0.1], // wheelchair bay opposite the middle door
  [-1.0, 1.0, -2.28, -0.89], // by the middle door
  [-0.05, 0.05, -4.6, -2.2], // up the step, the rear aisle
];
/** Posts the body keeps clear of (x, z): the yellow ones by the doors. */
const POSTS: [number, number][] = [[-0.3, 3.38], [-0.3, 4.62], [-0.9, -1.15], [-0.9, -2.45], [0.32, -2.45], [-0.32, -2.45]];
/** Door passages (z band half width at full opening less the body). */
const DOOR_MID = DOORS.map(([a, b]) => (a + b) / 2);
const DOOR_HALF = DOORS.map(([a, b]) => (b - a) / 2);
/** Doors close this many seconds before the bus leaves; the driver's head (model). */
const CLOSE_AT = 1.8;
const DRIVER: [number, number, number] = [0.72, 1.95, 4.42];
/** Longest the driver waits for the player at one stop (s), beyond the stop's own time. */
const HOLD_MAX = 20;
/** A refused card: seconds before the driver lets the player ride anyway. */
const REFUSE_WAIT = 8;

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const smooth = (e0: number, e1: number, x: number) => {
  const u = clamp((x - e0) / (e1 - e0), 0, 1);
  return u * u * (3 - 2 * u);
};
/** Floor height at model z (the step behind the middle door in two treads). */
const floorAt = (z: number) => (z > STEP_Z + 0.31 ? BUS_FLOOR : z > STEP_Z ? (BUS_FLOOR + BUS_FLOOR_REAR) / 2 : BUS_FLOOR_REAR);

interface Pose {
  x: number;
  z: number;
  yaw: number;
  k: number;
  y: number;
}

export class BusRide {
  /** The transit card (main wires it): called with the reader's world position as the hero taps. */
  onTap: BusTap = () => ({ ok: true });
  /** The bus that can be walked into (nearest the player), or the one ridden. */
  bus: TrafficCar | null = null;
  /** The player is in the bus (past the door line). */
  aboard = false;
  /** The player is up above the bus (on its roof, play/climb.ts): its body does not push him off. */
  above = false;
  /** Seat the hero sits on (BUS_SEATS index), or -1. */
  seat = -1;
  /** Drawn height above the core's (the bus floor): added to what is drawn and the camera. */
  lift = 0;
  /** Camera roll from the bus's turning (rad). */
  sway = 0;
  /** The doors of the bus shown (front, middle): 0 shut .. 1 open. */
  readonly door: [number, number] = [0, 0];
  readonly shell: BusShell;
  /** Debug: what happened (taps, driver's words, boarding, alighting). */
  readonly log: { t: number; k: string; v?: unknown }[] = [];

  /** Pose the player was carried with this frame (drawn while aboard). */
  private pose: Pose = { x: 0, z: 0, yaw: 0, k: 1, y: 0 };
  /** Pose the bus was drawn at (camera, readers, driver). */
  private drawn: Pose = { x: 0, z: 0, yaw: 0, k: 1, y: 0 };
  private vy = NaN;
  private via = 0;
  private paid: 'none' | 'ok' | 'refused' | 'free' = 'none';
  private tappedOut = false;
  private refuseT = -1;
  private holdT = 0;
  private wasDwelling = false;
  private px = 0;
  private pz = 0;
  private time = 0;
  private yawRate = 0;
  private speed = 0;
  private stand = new Float32Array(BUS_STAND.length * 2);
  private proxy: CarInst | null = null;
  private say: { el: HTMLElement; t: number; life: number } | null = null;
  private sayLayer: HTMLElement;
  private v3 = new THREE.Vector3();
  private carry = new THREE.Matrix4();
  /** Camera: the target's side last frame, the camera on the other side (through a door), the
   * share of the along-the-bus give-back, the clock at the last clamp. */
  /** Share of the walking camera distance (0.6 aboard, eased). */
  camK = 1;
  private camTIn = false;
  private camOther = false;
  private camBus: TrafficCar | null = null;
  private flipT = -9;
  private give = 1;
  private giveT = 0;
  private retry = false;

  constructor(
    scene: THREE.Scene,
    night: { value: number },
    private traffic: Traffic,
    private d: {
      toast: (t: string, ms: number) => void;
      /** Name of the bus stop at (x, z) within 25 m, or ''. */
      stopName: (x: number, z: number) => string;
      hudEl: HTMLElement;
      /** The player is driving (no kerb stops on request then). */
      driving: () => boolean;
    },
  ) {
    this.shell = new BusShell(night);
    scene.add(this.shell.group);
    this.sayLayer = document.createElement('div');
    this.sayLayer.className = 'say-layer';
    d.hudEl.appendChild(this.sayLayer);
    // Kerb buses stop at kerb stops for the player: when he rides one, or waits at the pole.
    traffic.wantsKerb = (c, x, z) => (c === this.bus && this.aboard) || (!this.aboard && !d.driving() && level.with(c.y) && Math.hypot(this.px - x, this.pz - z) < 9);
  }

  // ------------------------------------------------------------------ frames
  private poseOf(c: TrafficCar, o: Pose): Pose {
    o.x = c.x;
    o.z = c.z;
    o.yaw = c.yaw;
    o.k = sizeOf(c as unknown as CarInst);
    o.y = (c as unknown as CarInst).y ?? 0;
    return o;
  }

  /** World (x, z) to the model frame of pose p (metres of the full-size bus). */
  private toModel(p: Pose, x: number, z: number): [number, number] {
    const c = Math.cos(p.yaw), n = Math.sin(p.yaw), dx = x - p.x, dz = z - p.z;
    return [(dx * c - dz * n) / p.k, (dx * n + dz * c) / p.k];
  }

  private toWorld(p: Pose, lx: number, lz: number): [number, number] {
    const c = Math.cos(p.yaw), n = Math.sin(p.yaw);
    lx *= p.k;
    lz *= p.k;
    return [p.x + lx * c + lz * n, p.z - lx * n + lz * c];
  }

  /** A model point (x, y, z) of the bus in the world (where it is drawn this frame). */
  worldPoint(x: number, y: number, z: number) {
    const p = this.aboard ? this.pose : this.drawn;
    const [wx, wz] = this.toWorld(p, x, z);
    return { x: wx, y: p.y + y * p.k, z: wz };
  }

  // ------------------------------------------------------------------ per frame
  /**
   * Before the core's step: pick the bus that can be walked into, carry the player with the bus he
   * rides, run its doors. `turnView(a)` turns the camera with the bus.
   */
  pre(dt: number, pv: Float32Array, core: BusCore, turnView: (a: number) => void) {
    this.time += dt;
    // the camera draws nearer inside the bus, over a second (no jump as he steps in or out)
    this.camK += ((this.aboard ? 0.6 : 1) - this.camK) * Math.min(1, dt * 1.5);
    this.px = pv[0];
    this.pz = pv[2];
    let c = this.bus;
    if (c && !this.traffic.cars.includes(c)) {
      this.lose(core, pv);
      c = null;
    }
    if (!this.aboard) c = this.bus = this.pick(pv[0], pv[2]);
    if (!c) {
      this.traffic.rider = null;
      return;
    }
    const live = this.poseOf(c, { x: 0, z: 0, yaw: 0, k: 1, y: 0 });
    if (this.aboard) {
      const moved = Math.hypot(live.x - this.pose.x, live.z - this.pose.z);
      const [lx, lz] = this.toModel(this.pose, pv[0], pv[2]);
      if (moved > 8 || Math.abs(lx) > HW + 1.5 || Math.abs(lz) > HL + 1.5) {
        // the bus jumped (moved elsewhere by the traffic) or the player did (a respawn): let go
        this.lose(core, pv, moved <= 8);
        return;
      }
      const dyaw = wrap(live.yaw - this.pose.yaw);
      const [wx, wz] = this.toWorld(live, lx, lz);
      core.place_player(wx, wz, pv[3] + dyaw, pv[4]);
      if (dyaw) {
        core.turn_player(dyaw);
        turnView(dyaw);
      }
      if (dt > 0) {
        this.yawRate += (dyaw / dt - this.yawRate) * Math.min(1, dt * 4);
        this.speed += (moved / dt - this.speed) * Math.min(1, dt * 4);
      }
    } else this.yawRate = this.speed = 0;
    // a slight roll of the view into the turn (lateral acceleration v * yaw rate)
    const sw = this.aboard ? clamp(-this.speed * this.yawRate * 0.004, -0.035, 0.035) : 0;
    this.sway += (sw - this.sway) * Math.min(1, dt * 3);
    this.pose = live;
    this.traffic.rider = this.aboard ? c : null;
    this.runDoors(dt, c, pv);
  }

  /** The bus nearest the player within 30 m (keeps the one shown unless another is 3 m nearer). */
  private pick(px: number, pz: number): TrafficCar | null {
    let best: TrafficCar | null = null;
    let bd = 30;
    for (const c of this.traffic.cars) {
      if (c.t !== 5 || Math.abs(c.x - px) > 36 || Math.abs(c.z - pz) > 36 || (!this.above && !level.with(c.y))) continue;
      const d = Math.hypot(c.x - px, c.z - pz) - (c === this.bus ? 3 : 0);
      if (d < bd) {
        bd = d;
        best = c;
      }
    }
    if (best !== this.bus) {
      // a newly shown bus: its doors as its stop has them (no visible change from the instanced bus)
      const dw = best?.dwell ?? 0;
      const open = best && dw > CLOSE_AT && best.v < 0.05 ? 1 : 0;
      this.door[0] = this.door[1] = open;
      this.holdT = 0;
      this.wasDwelling = dw > 0;
      for (let i = 0; i < this.stand.length; i++) this.stand[i] = 0;
    }
    return best;
  }

  /** Doors open at a stop, close before it leaves; the driver waits for the player (within reason). */
  private runDoors(dt: number, c: TrafficCar, pv: Float32Array) {
    const dw = c.dwell ?? 0;
    const [lx, lz] = this.toModel(this.pose, pv[0], pv[2]);
    // arriving at a stop with the player aboard: its name
    if (dw > 0 && !this.wasDwelling) {
      this.holdT = 0;
      if (this.aboard) {
        const n = this.d.stopName(c.x, c.z);
        this.d.toast(n ? `이번 정류장은 ${n}입니다 · 내리실 분은 뒷문으로` : c.terminus ? '종점입니다 · 모두 내려 주세요' : '정류장입니다 · 내리실 분은 뒷문으로', 2600);
        this.note('stop', n);
      }
    }
    this.wasDwelling = dw > 0;
    const occ = this.doorway(lx, lz);
    const hold = (s: number) => {
      if (this.holdT >= HOLD_MAX || dw <= 0) return;
      if ((c.dwell ?? 0) < s) {
        this.holdT += dt;
        c.dwell = s;
      }
    };
    if (dw > 0) {
      // someone in a doorway as the doors close: they wait (and he is eased clear, see post)
      if (occ >= 0 && dw < CLOSE_AT + 0.3) c.dwell = Math.max(dw, 1.0);
      // right at an open door outside, about to get on; at the middle door inside, about to get off;
      // just in by the front door, the card not yet tapped; refused, until the driver gives in
      const open = this.door[0] > 0.7;
      if (open && !this.aboard && lx < -HW && lx > -HW - 2.2 && DOORS.some(([a, b]) => lz > a - 1 && lz < b + 1)) hold(CLOSE_AT + 0.4);
      if (open && this.aboard && lx < -0.3 && lz > -2.7 && lz < -0.8) hold(CLOSE_AT + 0.4);
      if (open && this.aboard && this.paid === 'none' && lz > 3.0) hold(CLOSE_AT + 0.4);
      if (this.aboard && this.paid === 'refused' && this.refuseT < REFUSE_WAIT) c.dwell = Math.max(c.dwell ?? 0, CLOSE_AT + 0.4);
    }
    const target = (c.dwell ?? 0) > CLOSE_AT && c.v < 0.05 ? 1 : 0;
    for (let i = 0; i < 2; i++) {
      let t = target;
      // (doors do not shut on a body in the doorway)
      if (t === 0 && occ === i) t = 0.85;
      this.door[i] += clamp(t - this.door[i], -dt / 1.1, dt / 1.1);
    }
    // a refused card: the driver gives in after a while
    if (this.paid === 'refused' && this.aboard) {
      this.refuseT += dt;
      if (this.refuseT >= REFUSE_WAIT) {
        this.paid = 'free';
        this.talk('…이번만 그냥 타세요. 다음엔 꼭 충전하시고요.');
      }
    }
  }

  /** The door (0 front, 1 middle) whose passage the player is in, or -1 (model x, z). */
  private doorway(lx: number, lz: number) {
    if (lx > -0.95 || lx < -HW - R - 0.3) return -1;
    for (let i = 0; i < 2; i++) if (Math.abs(lz - DOOR_MID[i]) < DOOR_HALF[i] + 0.05) return i;
    return -1;
  }

  /** How far a door's passage reaches either side of its middle for the body (0: shut). */
  private passHalf(i: number) {
    return this.door[i] > 0.7 ? DOOR_HALF[i] * this.door[i] - R - 0.05 : -1;
  }

  /**
   * After the core's step: walls, seats and posts; in and out through the doors; the readers;
   * the drawn height.
   */
  post(dt: number, pv: Float32Array, core: BusCore) {
    const c = this.bus;
    if (!c) {
      this.easeLift(dt, pv, pv[1]);
      return;
    }
    const p = this.pose;
    let [lx, lz] = this.toModel(p, pv[0], pv[2]);
    const ox = lx, oz = lz;
    let yawSet: number | null = null;
    // the bus wants its doors shut (leaving, or under way)
    const shutting = (c.dwell ?? 0) <= CLOSE_AT || c.v > 0.05;
    const d = this.doorway(lx, lz);
    if (this.seat >= 0) {
      const s = BUS_SEATS[this.seat];
      lx = s.x;
      lz = s.z;
      yawSet = p.yaw;
    } else if (this.aboard) {
      if (d >= 0 && (this.passHalf(d) > 0 || shutting)) {
        // in the door well: between the door posts; while the doors close, eased in (or out if
        // already more out than in) at a walking pace
        const h = Math.max(0.05, this.passHalf(d));
        lz = DOOR_MID[d] + clamp(lz - DOOR_MID[d], -h, h);
        if (shutting) lx += (lx > -1.15 ? 1 : -1) * 1.8 * dt;
        lx = Math.min(lx, 0);
      } else [lx, lz] = this.inside(lx, lz);
      [lx, lz] = this.clearOfStanding(lx, lz);
      if (lx < -HW - 0.05) this.off(d);
    } else if (!this.above && Math.abs(lx) < HW + R && Math.abs(lz) < HL + R) {
      // outside, against the body: solid, but for an open door's passage (not as it shuts)
      let pass = -1;
      for (let i = 0; i < 2; i++) if (lx < 0 && this.passHalf(i) > 0 && Math.abs(lz - DOOR_MID[i]) < this.passHalf(i) + 0.02) pass = i;
      if (pass >= 0) {
        const h = this.passHalf(pass);
        lz = DOOR_MID[pass] + clamp(lz - DOOR_MID[pass], -h, h);
        if (shutting) lx = Math.min(lx, -HW - 0.01) - 1.8 * dt;
        else if (lx > -HW) this.on(c, pass);
      } else {
        // out along the shallowest way
        const pen = [HW + R - lx, lx + HW + R, HL + R - lz, lz + HL + R];
        const m = pen.indexOf(Math.min(...pen));
        if (m === 0) lx = HW + R;
        else if (m === 1) lx = -HW - R;
        else if (m === 2) lz = HL + R;
        else lz = -HL - R;
      }
    } else if (d >= 0 && shutting && this.door[d] > 0.05) lx -= 1.8 * dt; // stepping up as the doors shut: eased back
    if (lx !== ox || lz !== oz || yawSet !== null) {
      const [wx, wz] = this.toWorld(p, lx, lz);
      core.place_player(wx, wz, yawSet ?? pv[3], yawSet !== null ? 0 : pv[4]);
    }
    if (this.aboard) this.readers(lx, lz);
    // drawn height: the floor inside (and in the door well), stepping up from the kerb / platform
    let fy = pv[1];
    if (this.aboard || this.seat >= 0) fy = p.y + p.k * (lx < -WX + 0.02 ? BUS_FLOOR : floorAt(lz));
    else {
      const dd = this.doorway(lx, lz);
      if (dd >= 0 && this.door[dd] > 0.3) fy = pv[1] + (p.y + p.k * BUS_FLOOR - pv[1]) * smooth(-HW - 0.4, -HW, lx);
    }
    this.easeLift(dt, pv, fy);
  }

  /** The core's height jumped by `dy` on purpose (onto a roof, off an edge): no easing over it. */
  shift(dy: number) {
    this.vy += dy;
  }

  private easeLift(dt: number, pv: Float32Array, fy: number) {
    if (!(Math.abs(this.vy - fy) < 2)) this.vy = fy;
    this.vy += (fy - this.vy) * (1 - Math.exp(-dt * 18));
    this.lift = this.vy - pv[1];
    if (Math.abs(this.lift) < 1e-4) this.lift = 0;
  }

  /** Inside: onto the walkable floor (nearest point of it), clear of the posts. */
  private inside(lx: number, lz: number): [number, number] {
    let bx = lx, bz = lz, bd = Infinity;
    for (const [x0, x1, z0, z1] of RECTS) {
      const qx = clamp(lx, x0, x1), qz = clamp(lz, z0, z1);
      const d = (qx - lx) ** 2 + (qz - lz) ** 2;
      if (d < bd) {
        bd = d;
        bx = qx;
        bz = qz;
        if (d === 0) break;
      }
    }
    // the door wells while the doors are open
    for (let i = 0; i < 2; i++) {
      const h = this.passHalf(i);
      if (h <= 0) continue;
      const qx = clamp(lx, -HW - 0.6, -0.9), qz = clamp(lz, DOOR_MID[i] - h, DOOR_MID[i] + h);
      const d = (qx - lx) ** 2 + (qz - lz) ** 2;
      if (d < bd) {
        bd = d;
        bx = qx;
        bz = qz;
      }
    }
    for (const [x, z] of POSTS) {
      const dx = bx - x, dz = bz - z, dd = Math.hypot(dx, dz), r = R + 0.03;
      if (dd < r && dd > 1e-5) {
        bx = x + (dx / dd) * r;
        bz = z + (dz / dd) * r;
      }
    }
    return [bx, bz];
  }

  /** Standing riders step aside as he comes past, and are solid. */
  private clearOfStanding(lx: number, lz: number): [number, number] {
    const c = this.bus!;
    const seed = (c as unknown as CarInst).seed ?? 0;
    for (let k = 0; k < BUS_STAND.length; k++) {
      if (!busStanding(seed, k)) continue;
      const [sx, sz] = BUS_STAND[k];
      const near = Math.hypot(lx - sx, lz - sz) < 1.1;
      const side = sx > 0.3 ? 0 : sx - lx >= 0 ? 1 : -1;
      const tx = near ? side * 0.36 : 0;
      this.stand[k * 2] += clamp(tx - this.stand[k * 2], -0.04, 0.04);
      const x = sx + this.stand[k * 2], z = sz;
      const dx = lx - x, dz = lz - z, dd = Math.hypot(dx, dz), r = 0.28;
      if (dd < r && dd > 1e-5) {
        lx = x + (dx / dd) * r;
        lz = z + (dz / dd) * r;
      }
    }
    return [lx, lz];
  }

  /** Stepped in through door d. */
  private on(c: TrafficCar, d: number) {
    this.aboard = true;
    this.via = d;
    this.paid = 'none';
    this.tappedOut = false;
    this.refuseT = -1;
    this.traffic.rider = c;
    this.note('board', d);
    if (d === 1) this.talk('앞문으로 타세요! 카드는 앞에서 찍어 주세요.');
  }

  /** Stepped out through door d. */
  private off(d: number) {
    if (!this.tappedOut && this.paid === 'ok') this.tapAt(d === 0 ? 1 : this.nearReader([2, 3]), 'bus-out');
    this.aboard = false;
    this.seat = -1;
    this.paid = 'none';
    this.refuseT = -1;
    this.traffic.rider = null;
    this.note('alight', d);
  }

  /** The bus left the traffic (hijacked, knocked off the road) or jumped: the player off, safely. */
  private lose(core: BusCore, pv: Float32Array, eject = true) {
    if (this.aboard && eject) {
      // beside the bus on the door side, at the nearest door, clear of walls
      const p = this.pose;
      const lz = clamp(this.toModel(p, pv[0], pv[2])[1], -HL + 0.6, HL - 0.6);
      const [wx, wz] = this.toWorld(p, -HW - 0.6, lz);
      const q = core.resolve_circle(wx, wz, 0.3);
      core.place_player(q[0], q[1], pv[3], 0);
      this.note('eject');
    }
    this.aboard = false;
    this.seat = -1;
    this.paid = 'none';
    this.bus = null;
    this.traffic.rider = null;
  }

  /** The player took the bus from its driver (main: play.jackFrom): the ride ends where he stands. */
  hijacked() {
    this.aboard = false;
    this.seat = -1;
    this.bus = null;
    this.traffic.rider = null;
    this.note('hijack');
  }

  // ------------------------------------------------------------------ card readers
  private nearReader(list: number[]) {
    const [lx, lz] = this.toModel(this.pose, this.px, this.pz);
    let best = list[0], bd = Infinity;
    for (const r of list) {
      const d = Math.hypot(BUS_READERS[r].x - lx, BUS_READERS[r].z - lz);
      if (d < bd) [bd, best] = [d, r];
    }
    return best;
  }

  private tapAt(r: number, kind: BusTapKind) {
    const R0 = BUS_READERS[r];
    const at = this.worldPoint(R0.x, R0.y, R0.z);
    let res: { ok: boolean; note?: string };
    try {
      res = this.onTap(kind, at);
    } catch (e) {
      console.warn('bus card tap failed', e);
      res = { ok: true };
    }
    this.shell.tap(r, !res.ok ? 'no' : kind === 'bus-in' ? 'in' : 'out', res.note ?? '');
    this.note('tap', { kind, r, ok: res.ok, note: res.note, at: [at.x, at.y, at.z].map((v) => +v.toFixed(2)) });
    return res;
  }

  /** On the way in past the front readers, on the way out at the middle door: tap. */
  private readers(lx: number, lz: number) {
    const dFront = Math.min(Math.hypot(lx - BUS_READERS[1].x, lz - BUS_READERS[1].z), Math.hypot(lx - BUS_READERS[0].x, lz - BUS_READERS[0].z));
    // refused: one more try after stepping away from the readers and coming back
    if (this.paid === 'refused' && dFront > 1.3) this.retry = true;
    if (this.paid === 'refused' && this.retry && dFront < 0.7) {
      this.retry = false;
      const res = this.tapAt(this.nearReader([0, 1]), 'bus-in');
      if (res.ok) {
        this.paid = 'ok';
        this.refuseT = -1;
      } else this.talk('아직도 잔액이 부족합니다.');
    }
    if (this.paid === 'none' && ((this.via === 0 && lx > -0.95) || Math.hypot(lx - BUS_READERS[1].x, lz - BUS_READERS[1].z) < 0.75 || Math.hypot(lx - BUS_READERS[0].x, lz - BUS_READERS[0].z) < 0.6)) {
      const res = this.tapAt(this.nearReader([0, 1]), 'bus-in');
      if (res.ok) this.paid = 'ok';
      else {
        this.paid = 'refused';
        this.refuseT = 0;
        this.retry = false;
        this.talk('잔액이 부족합니다. 내리셔서 충전하고 타 주세요.');
      }
    }
    // came in by the middle door and did not come forward: the doors are about to close
    const c = this.bus!;
    if (this.paid === 'none' && this.via === 1 && (c.dwell ?? 0) > 0 && (c.dwell ?? 0) < CLOSE_AT + 0.5) {
      this.paid = 'refused';
      this.refuseT = 0;
      this.retry = true;
      this.talk('손님, 앞에 와서 카드 찍으셔야죠.');
    }
    if (!this.tappedOut && this.paid === 'ok' && lx < -0.45 && lz > -2.75 && lz < -0.75) {
      this.tappedOut = true;
      this.tapAt(this.nearReader([2, 3]), 'bus-out');
    }
  }

  // ------------------------------------------------------------------ the driver
  private talk(text: string) {
    this.say?.el.remove();
    const el = document.createElement('div');
    el.className = 'say say-clerk';
    el.textContent = text;
    this.sayLayer.appendChild(el);
    this.say = { el, t: 0, life: 2.4 + Math.min(3, text.length * 0.06) };
    this.note('say', text);
  }

  private note(k: string, v?: unknown) {
    this.log.push({ t: +this.time.toFixed(2), k, v });
    if (this.log.length > 200) this.log.shift();
  }

  /** Per rendered frame: the driver's speech bubble over his head. */
  drawSay(dt: number, camera: THREE.Camera, w: number, h: number) {
    const s = this.say;
    if (!s) return;
    s.t += dt;
    if (s.t > s.life || !this.bus) {
      s.el.remove();
      this.say = null;
      return;
    }
    const p = this.worldPoint(DRIVER[0], DRIVER[1], DRIVER[2]);
    this.v3.set(p.x, p.y, p.z).project(camera);
    const vis = this.v3.z < 1 && Math.abs(this.v3.x) < 1.1 && Math.abs(this.v3.y) < 1.1;
    s.el.style.display = vis ? '' : 'none';
    // (out of view, e.g. seen from behind: the words still reach him as a line at the bottom)
    if (!vis) {
      s.el.style.display = '';
      s.el.style.transform = `translate(${w / 2}px, ${h * 0.82}px) translate(-50%, -100%)`;
    } else s.el.style.transform = `translate(${((this.v3.x + 1) / 2) * w}px, ${((1 - this.v3.y) / 2) * h}px) translate(-50%, -100%)`;
    s.el.style.opacity = String(Math.min(1, (s.life - s.t) * 3, s.t * 6 + 0.1));
  }

  // ------------------------------------------------------------------ seats
  /** E inside: sit on a free seat within reach, or get up. Returns a hint when there is none. */
  toggleSeat(core: BusCore, pv: Float32Array): string | null {
    if (!this.aboard || !this.bus) return null;
    const p = this.pose;
    if (this.seat >= 0) {
      const s = BUS_SEATS[this.seat];
      this.seat = -1;
      // into the aisle beside the seat
      const [lx, lz] = this.inside(0, s.z + 0.3);
      const [wx, wz] = this.toWorld(p, lx, lz);
      core.place_player(wx, wz, p.yaw, 0);
      this.note('stand');
      return null;
    }
    const [lx, lz] = this.toModel(p, pv[0], pv[2]);
    const seed = (this.bus as unknown as CarInst).seed ?? 0;
    let best = -1, bd = 0.95;
    BUS_SEATS.forEach((s, k) => {
      if (busSeated(seed, k)) return;
      const d = Math.hypot(lx - s.x * 0.5, lz - (s.z + 0.3));
      if (d < bd) [bd, best] = [d, k];
    });
    if (best < 0) return '빈자리 옆에서 E: 앉기 · 문이 열렸을 때 걸어 나가면 내립니다';
    this.seat = best;
    this.note('sit', best);
    return null;
  }

  /** The card readers' screens in the world (tests). */
  readerPoints() {
    return BUS_READERS.map((r) => this.worldPoint(r.x, r.y, r.z));
  }

  /** Free seats of the bus and the aisle point E sits from (model frame; tests). */
  freeSeats() {
    const seed = ((this.bus as unknown as CarInst | null)?.seed ?? 0) as number;
    return BUS_SEATS.flatMap((s, k) => (busSeated(seed, k) ? [] : [{ k, x: +(s.x * 0.5).toFixed(2), z: +(s.z + 0.3).toFixed(2) }]));
  }

  /** The hero's seated pose (hip, heading) in the world, or null. */
  seatPose(): { x: number; y: number; z: number; yaw: number } | null {
    if (this.seat < 0 || !this.bus) return null;
    const s = BUS_SEATS[this.seat];
    const q = this.worldPoint(s.x, s.hip, s.z);
    return { x: q.x, y: q.y, z: q.z, yaw: this.pose.yaw };
  }

  // ------------------------------------------------------------------ drawing
  /**
   * The cars to draw: the walk-in bus as a stand-in at the pose the player was carried with (the
   * shell draws it; CarLayer only its shadow), its standing riders moved aside.
   */
  taken: { c: CarInst; open: number } | null = null;
  view(drawn: CarInst[], dt: number): CarInst[] {
    // (or the one the player is taking from its driver, its doors thrown open: play.ts pullOut)
    const own = this.bus ?? (this.taken?.c as unknown as NonNullable<typeof this.bus> | undefined) ?? null;
    if (!this.bus) this.door[0] = this.door[1] = this.taken?.open ?? 0;
    const c = own as unknown as CarInst | null;
    const i = c ? drawn.indexOf(c) : -1;
    if (!c || i < 0) {
      this.shell.draw(null, 0, 0, 0, this.door, dt);
      return drawn;
    }
    c.seed ??= Math.random();
    const p = this.aboard ? this.pose : this.poseOf(own!, this.drawn);
    if (p !== this.drawn) Object.assign(this.drawn, p);
    const proxy = (this.proxy = Object.assign(this.proxy ?? ({} as CarInst), c, { x: this.drawn.x, z: this.drawn.z, yaw: this.drawn.yaw, shell: true, standOff: this.stand }));
    drawn[i] = proxy;
    this.shell.draw(proxy, this.drawn.x, this.drawn.z, this.drawn.yaw, this.door, dt);
    return drawn;
  }

  /** Bus frame to world while riding (the TAA history is carried with it), else null. */
  get carryMatrix(): THREE.Matrix4 | null {
    return this.aboard ? this.carry.copy(this.shell.pose) : null;
  }

  /**
   * Keep the camera in the bus while the player is in it, and out of it while he is outside, but
   * through an open door either way. Inside it slides along the walls and keeps under the ceiling
   * and the grab rails (so it never sinks into them). Returns its distance from the target.
   */
  cameraClamp(cam: THREE.Vector3, target: THREE.Vector3): number {
    const c = this.bus;
    if (!c) return Infinity;
    const p = this.drawn;
    const want = cam.distanceTo(target);
    const toM = (v: THREE.Vector3): [number, number, number] => {
      const [x, z] = this.toModel(p, v.x, v.z);
      return [x, (v.y - p.y) / p.k, z];
    };
    const t = toM(target), m = toM(cam);
    // aboard in a door well the target can stand just past the side line: the walls count from inside
    if (this.aboard && t[0] < -HW + 0.02) t[0] = -HW + 0.02;
    const inBox = (q: number[]) => Math.abs(q[0]) < HW && q[1] > 0.2 && q[1] < 3.2 && Math.abs(q[2]) < HL;
    const tIn = this.aboard || inBox(t);
    // the camera stays on the side it is on: when the target crosses the side line (boarding,
    // alighting) it is on the other side, and may stay there through the open door until it has
    // come over; it never goes out (or in) through a door anew
    if (c !== this.camBus) {
      this.camBus = c;
      this.camOther = false;
    } else if (tIn !== this.camTIn) {
      this.camOther = !this.camOther;
      this.flipT = this.time;
    }
    // over a second or two after he crossed, the camera comes over to his side along its line
    const stay = 1 - smooth(0.8, 2.2, this.time - this.flipT);
    this.camTIn = tIn;
    // the part of the line from the target to the camera inside the body (slab method), or none
    let u0 = 0, u1 = 1;
    const lo = [-HW, 0.2, -HL], hi = [HW, 3.2, HL];
    for (let a = 0; a < 3 && u0 <= u1; a++) {
      const d = m[a] - t[a];
      if (Math.abs(d) < 1e-9) {
        if (t[a] < lo[a] || t[a] > hi[a]) u1 = -1;
        continue;
      }
      let ua = (lo[a] - t[a]) / d, ub = (hi[a] - t[a]) / d;
      if (ua > ub) [ua, ub] = [ub, ua];
      u0 = Math.max(u0, ua);
      u1 = Math.min(u1, ub);
    }
    const hit = u0 <= u1;
    if (!tIn && !hit) {
      this.camOther = false;
      return want;
    }
    // room left around the line where it passes the door side (m; <= 0: not through an open door)
    const doorRoom = (q: number[]) => (q[0] < -HW + 0.05 && q[1] > 0.4 && q[1] < 2.55 ? Math.max(...[0, 1].map((i) => DOOR_HALF[i] * this.door[i] - 0.12 - Math.abs(q[2] - DOOR_MID[i]))) : -1);
    const lerp = (f: number) => [0, 1, 2].map((j) => t[j] + (m[j] - t[j]) * f);
    const margin = 0.12 / Math.max(want, 0.1);
    let f = 1;
    if (tIn) {
      if (u1 < 1) {
        // out through the side: only through an open door, only when it is already out there;
        // a closing door draws it in smoothly
        const k = this.camOther ? clamp(doorRoom(lerp(u1)) / 0.25, 0, 1) * stay : 0;
        const g = Math.max(0, u1 - margin);
        f = g + (1 - g) * k;
        this.camOther = k > 0;
      } else this.camOther = false;
    } else {
      // the line runs into the body: up to its near side, or in through an open door when the
      // camera is already in (he has just stepped out), as far as the far wall
      const k = this.camOther ? clamp(doorRoom(lerp(u0)) / 0.25, 0, 1) * stay : 0;
      const g = Math.max(0, u0 - margin), gi = Math.min(1, u1 - margin);
      f = g + Math.max(0, gi - g) * k;
      this.camOther = k > 0;
    }
    let q: number[] = f < 1 ? lerp(f) : m;
    const dtG = clamp(this.time - this.giveT, 0, 0.1);
    this.giveT = this.time;
    if (inBox(q) && !(q[0] < -WX && doorRoom([-HW, q[1], q[2]]) > 0)) {
      // inside: within the walls and under the ceiling / clear of the rails (they run at |x| 0.45)
      const x0 = -WX + 0.12, x1 = WX - 0.12, z0 = REAR + 0.18, z1 = FRONT - 0.3;
      const x = clamp(q[0], x0, x1);
      let z = clamp(q[2], z0, z1);
      // what the walls took off the distance, given back along the bus (behind his back); eased in
      // when the camera has just come inside so it doesn't swing over at once
      const d = Math.hypot(x - t[0], q[1] - t[1], z - t[2]);
      const giving = d < want - 0.05;
      this.give += ((giving && tIn && !this.camOther ? 1 : 0) - this.give) * Math.min(1, dtG * 3);
      if (giving && this.give > 1e-3) {
        const dz = z - t[2];
        const k = Math.sqrt(Math.max(0, want * want - (x - t[0]) ** 2 - (q[1] - t[1]) ** 2));
        const zg = clamp(t[2] + (dz >= 0 ? 1 : -1) * Math.max(Math.abs(dz), Math.min(k, 1.6)), z0, z1);
        z += (zg - z) * this.give;
      }
      const rail = 1 - smooth(0.1, 0.3, Math.abs(Math.abs(x) - 0.45));
      const ymax = 2.55 - (2.55 - 1.68) * rail;
      const ymin = floorAt(z) + 0.55;
      q = [x, clamp(q[1], ymin, Math.max(ymin, ymax)), z];
    } else this.give += (0 - this.give) * Math.min(1, dtG * 3);
    const [wx, wz] = this.toWorld(p, q[0], q[2]);
    cam.set(wx, p.y + q[1] * p.k, wz);
    return cam.distanceTo(target);
  }

  // ------------------------------------------------------------------ debug
  /** Debug state for tests (`__kta.bus.state()`). */
  state(pv: Float32Array) {
    const c = this.bus;
    const [lx, lz] = c ? this.toModel(this.pose, pv[0], pv[2]) : [0, 0];
    return {
      bus: c ? this.traffic.cars.indexOf(c) : -1,
      aboard: this.aboard,
      seat: this.seat,
      paid: this.paid,
      tappedOut: this.tappedOut,
      refuseT: +this.refuseT.toFixed(2),
      door: this.door.map((v) => +v.toFixed(2)),
      dwell: c ? +(c.dwell ?? 0).toFixed(2) : 0,
      v: c ? +c.v.toFixed(2) : 0,
      kerb: !!c?.kerb,
      lift: +this.lift.toFixed(3),
      local: [+lx.toFixed(3), +lz.toFixed(3)],
      pose: c ? [+this.drawn.x.toFixed(2), +this.drawn.z.toFixed(2), +this.drawn.yaw.toFixed(4)] : null,
      sway: +this.sway.toFixed(4),
      holdT: +this.holdT.toFixed(1),
    };
  }

  /** Model frame of bus c at its live pose (tests). */
  modelOf(c: TrafficCar, x: number, z: number) {
    return this.toModel(this.poseOf(c, { x: 0, z: 0, yaw: 0, k: 1, y: 0 }), x, z);
  }

  worldOf(c: TrafficCar, lx: number, lz: number) {
    return this.toWorld(this.poseOf(c, { x: 0, z: 0, yaw: 0, k: 1, y: 0 }), lx, lz);
  }
}
