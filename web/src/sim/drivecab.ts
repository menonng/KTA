// A train taken from its driver: from the front of the first car the protagonist opens the cab's
// door, hauls the driver out of the seat and flings them back into the car (play/oust.ts), sits
// down and drives (Ride.take, control, pre). The lever stays where it is put, as the real one does.
// Out of the seat again the train brakes by itself (a dead man's handle) and opens at a platform.
import * as THREE from 'three';
import { CAB_SEAT, CAB_Z0, CabRoom } from '../render/drivecab';
import { CAR_HL } from '../render/traininterior';
import type { People } from '../render/humans';
import type { Play } from '../play/play';
import { Oust } from '../play/oust';
import { CAB_VIEWS, RIDE_X, RIDE_Z, type Ride } from './metro';

/** Where he stands to haul the driver out (car frame), facing them (+x). */
const STAND: [number, number] = [-0.27, CAB_Z0 + 0.92];
/** In the car, before the cab's door. */
const DOOR: [number, number] = [0, CAR_HL - 0.75];
/** The lever's travel: full brake to full power in so many seconds. */
const SWEEP = 1.1;
const LIMIT = 80;

type State = 'off' | 'in' | 'oust' | 'sit' | 'drive' | 'out';

interface Deps {
  ride: Ride;
  play: Play;
  people: People;
  toast(t: string, ms: number): void;
  horn(): void;
  sound(k: string, v: number): void;
  /** Turn the view (yaw in the car's room, pitch). */
  look(yaw: number, pitch: number): void;
}

const ss = (q: number) => ((q = Math.min(1, Math.max(0, q))), q * q * (3 - 2 * q));

export class DriveCab {
  state: State = 'off';
  /** Into CAB_VIEWS. */
  view = 0;
  /** The driver has been thrown out of this train. */
  private empty = false;
  private t = 0;
  private lever = -1;
  private room: CabRoom | null = null;
  private oust: Oust | null = null;
  private path: [number, number][] = [];
  private len = 0;
  private hint = 0;
  private bar: HTMLDivElement | null = null;
  private barAt = '';

  constructor(private d: Deps) {}

  /** He is out of the player's hands or driving: no walking, no shooting. */
  get active() {
    return this.state !== 'off';
  }

  get driving() {
    return this.state === 'drive';
  }

  /** The view (metro.ts placeView) while driving, else null. */
  get mode(): number | null {
    // (while the driver is hauled out: from the back of the cab, over his shoulder)
    return this.driving ? CAB_VIEWS[this.view].mode : this.inside ? 6 : null;
  }

  private inside = false;

  /** Before the cab's door, free to go in. */
  private near(pv: Float32Array) {
    const { ride, play } = this.d;
    return ride.front && !ride.busy && ride.heroSeat < 0 && play.state === 'play' && play.stunT <= 0 && Math.abs(pv[0] - RIDE_X) < 1 && pv[2] - RIDE_Z > CAR_HL - 1.8;
  }

  /** A key; true when it was for the cab. */
  key(code: string, pv: Float32Array): boolean {
    const { ride, toast } = this.d;
    if (this.state === 'off') {
      if (code !== 'KeyF' || !this.near(pv)) return false;
      this.enter(pv);
      return true;
    }
    if (this.driving) {
      if (code === 'KeyE') {
        const no = ride.doorsCmd();
        if (no) toast(no, 1800);
      } else if (code === 'KeyV') {
        this.view = (this.view + 1) % CAB_VIEWS.length;
        this.turn();
        toast(`시점: ${CAB_VIEWS[this.view].name}`, 1200);
      } else if (code === 'Space') this.lever = -1;
      else if (code === 'KeyH') this.d.horn();
      else if (code === 'KeyF') this.rise();
    }
    return /^(Key[EFVHWASDGQ]|Space|ControlLeft|Digit\d)$/.test(code);
  }

  private turn() {
    const yaw = this.d.ride.startView(CAB_VIEWS[this.view].mode);
    this.d.look(yaw ?? Math.PI, this.view === 3 ? 0.12 : this.view === 0 ? 0.16 : 0.1);
  }

  private go(s: State, path: [number, number][] = []) {
    this.state = s;
    this.t = 0;
    this.path = path;
    this.len = path.reduce((a, p, i) => (i ? a + Math.hypot(p[0] - path[i - 1][0], p[1] - path[i - 1][1]) : 0), 0);
  }

  private enter(pv: Float32Array) {
    const { ride, play, people, sound } = this.d;
    this.room ??= new CabRoom();
    ride.showCab(this.room.group, true);
    this.lever = this.empty ? -1 : 0;
    this.room.setLever(this.lever);
    if (!this.empty) {
      const seed = 0.1 + 0.8 * Math.random(), y = ride.floor;
      const who = play.victims.adopt({ x: RIDE_X + CAB_SEAT[0], y, z: RIDE_Z + CAB_SEAT[2], yaw: 0, v: 0, u: 0, seed, civ: true, ...(people.driverLook(seed) ?? { scale: 0.97 }) }, true);
      who.stay = true;
      this.oust = new Oust(play.victims, {
        who,
        clip: 'drive',
        seat: () => [RIDE_X + CAB_SEAT[0], ride.floor + CAB_SEAT[1], RIDE_Z + CAB_SEAT[2], 0],
        stand: () => [RIDE_X + STAND[0], ride.floor, RIDE_Z + STAND[1], Math.PI / 2],
        fling: () => Math.PI,
        speed: 2.4,
      });
    }
    sound('door', 0.8);
    this.go('in', [[pv[0] - RIDE_X, pv[2] - RIDE_Z], DOOR, [0, CAB_Z0 + 0.35], STAND]);
  }

  /** Up from the seat and back into the car. */
  private rise() {
    this.d.ride.control(false, -1);
    this.d.people.heroSeat = null;
    this.go('out', [[STAND[0], CAB_SEAT[2] - 0.05], [0, CAB_Z0 + 0.35], DOOR]);
    this.d.look(Math.PI, 0.15);
  }

  /** Off the train, knocked down, a new game: everything as it was. */
  drop() {
    const { ride, people } = this.d;
    if (this.oust) {
      if (!this.oust.flung) this.oust.abort();
      this.oust = null;
    }
    if (this.active) {
      people.heroAct = null;
      if (this.driving) people.heroSeat = null;
      ride.pin = null;
      if (ride.taken) ride.control(false, -1);
      this.go('off');
    }
    this.inside = false;
    this.show(false);
  }

  /** The point `m` metres along the path, and the way it goes there. */
  private along(m: number): [number, number, number] {
    const P = this.path;
    for (let i = 1; i < P.length; i++) {
      const dx = P[i][0] - P[i - 1][0], dz = P[i][1] - P[i - 1][1], l = Math.hypot(dx, dz);
      if (m <= l || i === P.length - 1) {
        const k = l > 0 ? Math.min(1, m / l) : 1;
        return [P[i - 1][0] + dx * k, P[i - 1][1] + dz * k, Math.atan2(dx, dz)];
      }
      m -= l;
    }
    return [P[0][0], P[0][1], 0];
  }

  private yaw = 0;
  private place(x: number, z: number, yaw: number, o: { y?: number; v?: number; seat?: number; yank?: { u: number; high: number; w: number } } = {}) {
    const { ride, people } = this.d;
    ride.pin = [x, z];
    this.yaw = yaw;
    const q = ride.worldOf(RIDE_X + x, ride.floor + (o.y ?? 0), RIDE_Z + z, yaw);
    people.heroAct = { x: q.x, y: q.y, z: q.z, yaw: q.yaw, v: o.v ?? 0, seat: o.seat ?? 0, ride: false, yank: o.yank };
  }

  /** Before the stations' trains move. `up`, `down`: the lever's keys held. */
  pre(dt: number, pv: Float32Array, up: boolean, down: boolean) {
    const { ride, play } = this.d;
    if (!ride.inside) {
      if (this.active || this.empty) this.drop();
      this.empty = false;
      return;
    }
    if (this.active && (play.state !== 'play' || !ride.front || play.stunT > 0)) this.drop();
    if (this.driving) {
      if (up || down) this.lever = Math.max(-1, Math.min(1, this.lever + ((up ? 1 : -1) * dt * 2) / SWEEP));
      else if (Math.abs(this.lever) < 0.07) this.lever = 0;
      ride.control(true, this.lever);
    }
    if (ride.taken) ride.pre(dt);
    ride.cabOpen = this.active || this.empty ? Math.min(1, ride.cabOpen + dt * 2.2) : 0;
    if (this.state === 'off' && this.near(pv)) {
      if ((this.hint -= dt) <= 0) {
        this.d.toast(this.empty ? 'F: 운전석에 앉기' : 'F: 운전실에 들어가 열차 빼앗기', 2200);
        this.hint = 9;
      }
    } else this.hint = Math.min(this.hint, 1);
  }

  /** After the ride has moved: his pose, the controls, the strip on the screen. */
  update(dt: number) {
    const { ride, people, play } = this.d;
    const info = ride.taken ? ride.driveInfo() : null;
    if (this.room && ride.cabOpen > 0) {
      this.room.setLever(this.lever);
      this.room.show(info ? info.kmh : ride.speed * 3.6, LIMIT, info ? info.doors === 'shut' : ride.speed > 1);
    }
    this.show(this.driving);
    if (!this.active) return;
    this.t += dt;
    const turnTo = (a: number, rate: number) => this.yaw + Math.atan2(Math.sin(a - this.yaw), Math.cos(a - this.yaw)) * Math.min(1, dt * rate);
    switch (this.state) {
      case 'in': {
        this.oust?.wait();
        // (the door first, then through it)
        const m = Math.max(0, this.t - 0.35) * 1.5, [x, z, way] = this.along(Math.min(m, this.len));
        if (this.t < 0.05) this.yaw = way;
        this.place(x, z, turnTo(m >= this.len - 0.35 ? Math.PI / 2 : way, 9), { v: m > 0 && m < this.len ? 1.5 : 0 });
        if (!this.inside && z > CAB_Z0 + 0.5) {
          this.inside = true;
          this.d.look(Math.atan2(-0.62, -0.8), 0.2);
        }
        if (m >= this.len + 0.15) this.go(this.oust ? 'oust' : 'sit');
        break;
      }
      case 'oust': {
        const o = this.oust!, was = o.gripped, p = o.step(dt);
        this.place(p.x - RIDE_X, p.z - RIDE_Z, p.yaw, { yank: p.yank });
        if (o.gripped && !was) {
          ride.take();
          play.crime(3, '열차 탈취');
          play.onViolence?.(RIDE_X, RIDE_Z + CAR_HL, 'fist');
        }
        if (o.done) {
          if (!o.flung) o.abort();
          this.oust = null;
          this.empty = true;
          this.go('sit');
        }
        break;
      }
      case 'sit': {
        if (!ride.taken) ride.take();
        const k = ss(this.t / 0.75);
        this.place(STAND[0] + (CAB_SEAT[0] - STAND[0]) * k, STAND[1] + (CAB_SEAT[2] - STAND[1]) * k, turnTo(0, 7), { y: (CAB_SEAT[1] - 0.5) * k, seat: k });
        if (this.t < 0.8) break;
        people.heroAct = null;
        this.inside = false;
        this.go('drive');
        this.lever = -1;
        this.view = 0;
        this.turn();
        this.d.toast('W/S 가속·제동 · Space 비상 제동 · E 출입문 · H 경적 · V 시점 · F 일어서기', 6000);
      }
      // falls through
      case 'drive': {
        ride.pin = [CAB_SEAT[0], CAB_SEAT[2]];
        const q = ride.worldOf(RIDE_X + CAB_SEAT[0], ride.floor + CAB_SEAT[1], RIDE_Z + CAB_SEAT[2], 0);
        people.heroSeat = { x: q.x, y: q.y, z: q.z, yaw: q.yaw };
        break;
      }
      case 'out': {
        const k = ss(this.t / 0.6), [ax, az] = this.path[0];
        if (this.t < 0.6) {
          this.yaw = this.t <= dt ? 0 : this.yaw;
          this.place(CAB_SEAT[0] + (ax - CAB_SEAT[0]) * k, CAB_SEAT[2] + (az - CAB_SEAT[2]) * k, this.yaw, { y: (CAB_SEAT[1] - 0.5) * (1 - k), seat: 1 - k });
          break;
        }
        const m = (this.t - 0.6) * 1.4, [x, z, way] = this.along(Math.min(m, this.len));
        this.place(x, z, turnTo(way, 8), { v: 1.4 });
        if (m >= this.len) {
          people.heroAct = null;
          ride.pin = null;
          this.go('off');
          this.hint = 4;
        }
      }
    }
  }

  /** The strip at the foot of the screen while driving. */
  private show(on: boolean) {
    if (!on) {
      if (this.bar) this.bar.style.display = 'none';
      this.barAt = '';
      return;
    }
    const i = this.d.ride.driveInfo();
    if (!i) return;
    if (!this.bar) {
      const b = (this.bar = document.createElement('div'));
      b.style.cssText = 'position:fixed;left:50%;bottom:26px;transform:translateX(-50%);display:flex;gap:22px;align-items:center;padding:10px 20px;border-radius:10px;background:rgba(18,22,24,.78);color:#edf0ec;font:600 15px Pretendard,sans-serif;pointer-events:none;z-index:20;white-space:nowrap';
      document.body.append(b);
    }
    this.bar.style.display = 'flex';
    const L = Math.round(i.lever * 100), kmh = Math.round(i.kmh);
    const lever = L > 0 ? `가속 ${L}%` : L < 0 ? `제동 ${-L}%` : '타행';
    const to = i.to < -0.5 ? `${Math.round(-i.to)} m 지나침` : i.to >= 1000 ? `${(i.to / 1000).toFixed(1)} km` : `${Math.max(0, Math.round(i.to))} m`;
    const doors = i.turning ? '방향을 바꾸는 중' : i.doors === 'shut' ? (i.at && kmh === 0 ? (i.served ? '출발하십시오' : 'E: 문 열기') : '문 닫힘') : i.doors === 'open' ? '문 열림 · E: 닫기' : '위치 맞추는 중';
    const s = `<span style="font-size:24px;min-width:88px;text-align:right${kmh > LIMIT ? ';color:#f0a08a' : ''}">${kmh}<small style="font-size:12px;opacity:.7"> km/h</small></span><span style="min-width:74px">${lever}</span><span>${i.name}${i.name && i.name !== '회차선' ? '역' : ''} · ${to}</span><span style="opacity:.85">${doors}</span>`;
    if (s === this.barAt) return;
    this.barAt = s;
    this.bar.innerHTML = s;
  }
}
