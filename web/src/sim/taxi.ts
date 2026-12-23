// Taxis (loaded a few seconds in, play/acts.ts): a free cab in the traffic is hailed from the kerb
// with E (it pulls up where the player stands), F gets into the back seat, the destination is a
// click on the map (P). The cab then drives the real lanes there among the traffic (lights, queues
// and all: render/traffic.ts follows `path` at each junction and stops at `pull`); Space skips the
// ride (the meter still counts the distance and the clock moves on). At the kerb the fare is paid
// with the 티마니 card (1) or cash (2); getting out without paying (F) is fare dodging: the driver
// gets out and runs after the player, and calls 112 if he gets away.
//
// The meter follows the Seoul medium taxi tariff from 2023-02-01 (서울시 교통 누리집 '서울시의
// 택시요금 체계', news.seoul.go.kr/traffic/archives/1659): 4,800 won for the first 1.6 km, then
// 100 won per 131 m, or per 30 s while slower than 15.72 km/h (the time-distance meter), and the
// night surcharge (20 % 22-23 h and 02-04 h, 40 % 23-02 h). The olive cabs belong to the fictional
// 도토리택시 (docs/brand-bible.md); the other liveries in the traffic stay as they were.
import type { Game } from '../wasm/kta_wasm.js';
import type { Play } from '../play/play';
import { level } from '../play/level';
import { CAR_HALF, laneAt, taxiVacant, type Lane, type Traffic, type TrafficCar } from '../render/traffic';
import type { Walker } from '../render/humans';
import { DOTORI_OLIVE } from '../render/cars';

export const TAXI_FARE = {
  base: 4800,
  baseM: 1600,
  stepM: 131,
  stepS: 30,
  step: 100,
  /** Below this speed (m/s; 15.72 km/h) the meter counts time instead of distance. */
  slow: 4.367,
  /** Night surcharge by hour. */
  night: (h: number) => (h >= 23 || h < 2 ? 1.4 : h >= 22 || (h >= 2 && h < 4) ? 1.2 : 1),
};

export interface TaxiDeps {
  game: Game;
  play: Play;
  traffic: Traffic;
  /** The full map (P): clicks pick the destination, a flag marks it. */
  map: { open: boolean; onPick: ((x: number, z: number) => void) | null; mark: { x: number; z: number; label: string } | null; hint(t: string, ms?: number): void };
  card: { balance: number; charge(n: number): void };
  lookOf: (i: number) => { kind: number; scale: number; shade: number };
  hours: () => number;
  /** Move the clock on by `s` real seconds' worth (a skipped ride). */
  addTime: (s: number) => void;
  toast: (t: string, ms?: number) => void;
}

type Car = TrafficCar & { hire?: boolean; seed?: number; y?: number };
type State = 'none' | 'hailing' | 'waiting' | 'riding' | 'stopping' | 'arrived';

const won = (n: number) => `${n.toLocaleString('ko-KR')}원`;
const tmp = { x: 0, z: 0, dx: 0, dz: 0 };

/** The lane point nearest (x, z) (busways left out); `kerb`: only lanes with (x, z) on their right. */
export function nearestLane(lanes: readonly Lane[], x: number, z: number, maxD: number, kerb = false): { lane: number; s: number; d: number } | null {
  let best: { lane: number; s: number; d: number } | null = null;
  for (let li = 0; li < lanes.length; li++) {
    const L = lanes[li];
    if (L.busOnly || L.tunnel) continue;
    if (Math.abs(L.pts[0] - x) > L.len + maxD || Math.abs(L.pts[1] - z) > L.len + maxD) continue;
    for (let i = 0; i + 3 < L.pts.length; i += 2) {
      const ax = L.pts[i], az = L.pts[i + 1], dx = L.pts[i + 2] - ax, dz = L.pts[i + 3] - az;
      const l2 = dx * dx + dz * dz || 1;
      const u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
      const qx = ax + dx * u, qz = az + dz * u;
      const d = Math.hypot(qx - x, qz - z);
      if (d >= (best?.d ?? maxD)) continue;
      // (-dz, dx) is the lane's right-hand normal in this frame (render/traffic.ts setKerbStops)
      if (kerb && (x - qx) * -dz + (z - qz) * dx <= 0) continue;
      best = { lane: li, s: L.cum[i >> 1] + u * Math.sqrt(l2), d };
    }
  }
  return best;
}

/** The lanes within `maxD` with (x, z) on their right (the kerb side), nearest point of each. */
export function kerbLanes(lanes: readonly Lane[], x: number, z: number, maxD: number): { lane: number; s: number; d: number }[] {
  const out: { lane: number; s: number; d: number }[] = [];
  for (let li = 0; li < lanes.length; li++) {
    const L = lanes[li];
    if (L.busOnly || L.tunnel) continue;
    if (Math.abs(L.pts[0] - x) > L.len + maxD || Math.abs(L.pts[1] - z) > L.len + maxD) continue;
    let b: { lane: number; s: number; d: number } | null = null;
    for (let i = 0; i + 3 < L.pts.length; i += 2) {
      const ax = L.pts[i], az = L.pts[i + 1], dx = L.pts[i + 2] - ax, dz = L.pts[i + 3] - az;
      const l2 = dx * dx + dz * dz || 1;
      const u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
      const qx = ax + dx * u, qz = az + dz * u;
      const d = Math.hypot(qx - x, qz - z);
      if (d >= (b?.d ?? maxD) || (x - qx) * -dz + (z - qz) * dx <= 0) continue;
      b = { lane: li, s: L.cum[i >> 1] + u * Math.sqrt(l2), d };
    }
    if (b) out.push(b);
  }
  return out.sort((a, b) => a.d - b.d).slice(0, 4);
}

/** Lanes from `from`'s successors to `to` (A* on lane lengths); null when there is no way. */
export function route(lanes: readonly Lane[], from: number, to: number, limit = 400000): number[] | null {
  return routeAny(lanes, [{ lane: from, s: lanes[from].len, extra: 0 }], [{ lane: to, s: 0, extra: 0 }], limit)?.lanes ?? null;
}

/** A place along a lane where a drive may start or end, and what choosing it costs (metres). */
export interface RouteEnd { lane: number; s: number; extra: number }

// Search state by lane, kept between calls; `mark` says which entries belong to the running search.
let G = new Float64Array(0), PREV = new Int32Array(0), MARK = new Int32Array(0), run = 0;
const HF: number[] = [], HL: number[] = [];

/**
 * The cheapest drive from any of `starts` to any of `ends` in one A* over the lanes: which start
 * and end, and the lanes after the start's own (the end's last). Null when there is no way.
 */
export function routeAny(lanes: readonly Lane[], starts: readonly RouteEnd[], ends: readonly RouteEnd[], limit = 400000): { lanes: number[]; a: number; b: number; m: number } | null {
  if (G.length < lanes.length) {
    G = new Float64Array(lanes.length);
    PREV = new Int32Array(lanes.length);
    MARK = new Int32Array(lanes.length);
    run = 0;
  }
  run++;
  HF.length = HL.length = 0;
  let best = Infinity, bestB = -1, bestPrev = 0;
  const push = (f: number, l: number) => {
    let i = HF.length;
    HF.push(f);
    HL.push(l);
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (HF[p] <= f) break;
      HF[i] = HF[p];
      HL[i] = HL[p];
      i = p;
    }
    HF[i] = f;
    HL[i] = l;
  };
  const pop = () => {
    const top = HL[0], f = HF.pop()!, l = HL.pop()!, n = HF.length;
    if (n) {
      let i = 0;
      for (;;) {
        let a = i * 2 + 1;
        if (a >= n) break;
        if (a + 1 < n && HF[a + 1] < HF[a]) a++;
        if (HF[a] >= f) break;
        HF[i] = HF[a];
        HL[i] = HL[a];
        i = a;
      }
      HF[i] = f;
      HL[i] = l;
    }
    return top;
  };
  /** Reaching the start of lane `nx` at cost `c`, from lane `from` (or start k as -1 - k). */
  const reach = (nx: number, c: number, from: number) => {
    const N = lanes[nx];
    if (N.busOnly) return;
    if (MARK[nx] === run && c >= G[nx]) return;
    MARK[nx] = run;
    G[nx] = c;
    PREV[nx] = from;
    let h = Infinity;
    const m = N.pts.length, x = N.pts[m - 2], z = N.pts[m - 1];
    for (let k = 0; k < ends.length; k++) {
      const e = ends[k], T = lanes[e.lane].pts;
      if (e.lane === nx && c + e.s + e.extra < best) {
        best = c + e.s + e.extra;
        bestB = k;
        bestPrev = from;
      }
      h = Math.min(h, Math.hypot(x - T[0], z - T[1]) * 0.9 + e.s + e.extra);
    }
    // (the way through N itself, then as the crow flies)
    const f = c + N.len + h;
    if (f < best) push(f, nx);
  };
  starts.forEach((a, k) => {
    const L = lanes[a.lane];
    for (const nx of L.next) reach(nx, L.len - a.s + a.extra, -1 - k);
  });
  for (let n = 0; HF.length && HF[0] < best && n < limit; n++) {
    const l = pop(), c = G[l] + lanes[l].len;
    for (const nx of lanes[l].next) reach(nx, c, l);
  }
  if (bestB < 0) return null;
  const out = [ends[bestB].lane];
  let l = bestPrev;
  for (; l >= 0; l = PREV[l]) out.push(l);
  return { lanes: out.reverse(), a: -1 - l, b: bestB, m: best };
}

export class Taxi {
  state: State = 'none';
  car: Car | null = null;
  private t = 0;
  /** The last step (s): the seat is drawn this far ahead (see seatPose). */
  private lastDt = 0;
  private dest: { x: number; z: number; lane: number; s: number } | null = null;
  /** Meter: metres counted, seconds counted (slow), the fare shown. */
  private meterM = 0;
  private meterS = 0;
  fare = 0;
  private rerouteT = 0;
  private lost = 0;
  /** The driver after a fare dodger, and how long he has been at it. */
  private chaser: (Walker & { t: number; fare: number }) | null = null;
  private meterEl: HTMLDivElement | null = null;
  readonly log: string[] = [];

  constructor(private d: TaxiDeps) {}

  private say(t: string, ms = 2600) {
    this.d.toast(t, ms);
    this.log.push(t);
    if (this.log.length > 30) this.log.shift();
  }

  get riding() {
    return this.state === 'riding' || this.state === 'stopping' || this.state === 'arrived';
  }

  /** E at the kerb: the nearest free cab within 90 m is called over. */
  hail(px: number, pz: number): boolean {
    if (this.state !== 'none' || this.chaser) return false;
    const { traffic } = this.d;
    // every lane with the kerb beside the player (a wide road has several): the cab with the
    // shortest drive to any of them comes
    const spots = kerbLanes(traffic.lanes, px, pz, 11);
    if (!spots.length) return false;
    let best: { c: Car; path: number[]; spot: { lane: number; s: number }; m: number } | null = null;
    for (const c of traffic.cars as Car[]) {
      if (c.hire || !taxiVacant(c) || Math.hypot(c.x - px, c.z - pz) > 150) continue;
      for (const sp of spots) {
        // (a short search: a cab more than a few blocks away is not the one to come)
        const r = this.reach(c, sp, 4000);
        if (r && r.m < (best?.m ?? 700)) best = { c, path: r.path, spot: sp, m: r.m };
      }
    }
    if (!best) {
      this.say('손을 들었지만 근처에 빈 택시가 없습니다 · 큰길가에서 다시 해 보세요', 2200);
      return true;
    }
    const c = best.c;
    this.car = c;
    c.hire = true;
    c.path = best.path;
    // the pull-up spot: its middle beside the player, at least room enough to stop in
    c.pull = { lane: best.spot.lane, s: Math.max(4, Math.min(traffic.lanes[best.spot.lane].len - 3, best.spot.s)) };
    this.state = 'hailing';
    this.t = 0;
    this.say('손을 들어 택시를 세웁니다 · 빈차가 다가옵니다', 2200);
    return true;
  }

  /** The way for cab `c` to a lane spot: the lanes to take and the metres to drive, or null. */
  private reach(c: Car, spot: { lane: number; s: number }, limit = 60000): { path: number[]; m: number } | null {
    const ls = this.d.traffic.lanes;
    const cur = c.lane >= 0 ? c.lane : c.nextLane;
    if (cur < 0) return null;
    const here = c.lane >= 0 ? c.s : 0;
    if (cur === spot.lane && spot.s > here + 6) return { path: [], m: spot.s - here };
    const r = route(ls, cur, spot.lane, limit);
    if (!r) return null;
    let m = ls[cur].len - here + spot.s;
    for (let k = 0; k < r.length - 1; k++) m += ls[r[k]].len;
    return { path: r, m };
  }

  /** Set cab `c` on its way to a spot; false when there is no way. */
  private send(c: Car, spot: { lane: number; s: number }): boolean {
    const r = this.reach(c, spot);
    if (!r) return false;
    c.path = r.path;
    return true;
  }

  /** F beside the cab that pulled up: in at the back, on the kerb side. */
  board(px: number, pz: number): boolean {
    const c = this.car;
    if (this.state !== 'waiting' || !c) return false;
    if (Math.hypot(c.x - px, c.z - pz) > 4.5 || !level.with(c.y)) return false;
    this.state = 'riding';
    this.meterM = this.meterS = 0;
    this.fare = TAXI_FARE.base;
    this.dest = null;
    this.d.game.set_driving(true);
    this.d.play.onBus = true;
    this.showMeter(true);
    const { map } = this.d;
    map.onPick = (x, z) => this.setDest(x, z);
    this.say('기사: "어서 오세요, 어디로 모실까요?" · P 지도에서 목적지를 누르세요 · Space 빨리 가기 · F 세워 주세요', 4200);
    return true;
  }

  setDest(x: number, z: number): boolean {
    const c = this.car;
    if (!c || !this.riding) return false;
    const spot = nearestLane(this.d.traffic.lanes, x, z, 60, true) ?? nearestLane(this.d.traffic.lanes, x, z, 120);
    if (!spot) {
      this.d.map.hint('그 근처에는 차가 다니는 길이 없습니다', 2400);
      return false;
    }
    const L = this.d.traffic.lanes[spot.lane];
    const s = Math.max(5, Math.min(L.len - 3, spot.s));
    const target = { lane: spot.lane, s };
    c.pull = undefined;
    if (!this.send(c, target)) {
      this.d.map.hint('기사: "거기는 차로 못 가요."', 2400);
      return false;
    }
    c.pull = target;
    laneAt(L, s, tmp);
    this.dest = { x: tmp.x, z: tmp.z, lane: spot.lane, s };
    this.d.map.mark = { x: tmp.x, z: tmp.z, label: '택시 목적지' };
    this.state = 'riding';
    this.lost = 0;
    const km = (Math.hypot(tmp.x - c.x, tmp.z - c.z) / 1000).toFixed(1);
    this.d.map.hint(`기사: "네, 출발합니다." · 직선 ${km} km`, 2600);
    this.say(`기사: "네, 출발합니다." · 직선 ${km} km · Space 빨리 가기`, 2600);
    return true;
  }

  /** The cab's route left to go (m), along its lanes. */
  private remaining(c: Car): number {
    const ls = this.d.traffic.lanes;
    const pull = c.pull;
    if (!pull) return 0;
    if (c.lane === pull.lane) return Math.max(0, pull.s - c.s);
    let m = c.lane >= 0 ? ls[c.lane].len - c.s : c.clen * (1 - c.cu) + (c.nextLane >= 0 && c.nextLane !== pull.lane ? ls[c.nextLane].len : 0);
    for (const l of c.path ?? []) m += l === pull.lane ? pull.s : ls[l].len;
    return m;
  }

  /** Space while riding: on to the destination at once (the meter counts the way, the clock moves on). */
  skip(): boolean {
    const c = this.car;
    if (this.state !== 'riding' || !c || !this.dest || !c.pull) return false;
    const m = this.remaining(c);
    const L = this.d.traffic.lanes[c.pull.lane];
    // the remaining way as if driven at an average city 25 km/h
    this.meterM += m;
    this.d.addTime(m / 6.9);
    c.lane = c.pull.lane;
    c.s = Math.max(0, c.pull.s - 14);
    c.curve = null;
    c.path = [];
    c.v = 4;
    laneAt(L, c.s, tmp);
    c.x = tmp.x;
    c.z = tmp.z;
    c.yaw = Math.atan2(tmp.dx, tmp.dz);
    this.say(`(빨리 가기) ${(m / 1000).toFixed(1)} km · ${Math.round(m / 6.9 / 2)}분 지났습니다`, 2200);
    return true;
  }

  /** F while riding: pull over at the next safe spot. */
  stop() {
    if (this.state === 'riding' && !this.dest && this.meterM < 5) {
      // out again before going anywhere: no fare
      this.fare = 0;
      this.say('기사: "네, 안녕히 가세요."', 1600);
      this.out(true);
      return;
    }
    if (this.state === 'riding') {
      this.state = 'stopping';
      this.say('기사: "네, 여기서 세워 드릴게요."', 1800);
    }
  }

  /** Paying: 1 the card, 2 cash. */
  pay(how: 'card' | 'cash'): boolean {
    if (this.state !== 'arrived') return false;
    const f = this.fare;
    if (how === 'card') {
      if (this.d.card.balance < f) {
        this.say(`티마니 잔액이 모자랍니다 (${won(this.d.card.balance)}) · 2: 현금`, 2000);
        return true;
      }
      this.d.card.charge(f);
      this.say(`티마니 결제 ${won(f)} · 잔액 ${won(this.d.card.balance)} · 기사: "감사합니다, 안녕히 가세요."`, 2800);
    } else {
      if (this.d.play.money < f) {
        this.say(`현금이 모자랍니다 (${won(this.d.play.money)}) · 1: 티마니 카드`, 2000);
        return true;
      }
      this.d.play.money -= f;
      this.d.play.events.push({ k: 'cash' });
      this.say(`현금 ${won(f)} 냈습니다 · 기사: "감사합니다."`, 2400);
    }
    this.out(true);
    return true;
  }

  /** Out of the cab on the kerb side; `paid` false is fare dodging. */
  out(paid: boolean) {
    const c = this.car;
    const { game, play } = this.d;
    if (!c) return;
    game.set_driving(false);
    const [hw] = CAR_HALF[c.t];
    const cs = Math.cos(c.yaw), sn = Math.sin(c.yaw);
    // right side (local -x) of the cab, by the rear door
    const lx = -(hw + 0.55), lz = -0.6;
    const r = level.put(c.x + lx * cs + lz * sn, c.z - lx * sn + lz * cs, c.y ?? 0, 0.35);
    game.spawn_at(r[0], r[1], c.y ?? 0);
    game.place_player(r[0], r[1], c.yaw, 0);
    this.showMeter(false);
    if (this.d.traffic.rider === c) this.d.traffic.rider = null;
    this.d.map.onPick = null;
    this.d.map.mark = null;
    play.onBus = false;
    if (!paid && this.fare > 0) {
      // the driver gets out on his side and comes after the fare
      const dx = (hw + 0.6) * cs, dz = -(hw + 0.6) * sn;
      const look = this.d.lookOf(((c.seed ?? 0.5) * 9973) | 0);
      this.chaser = { x: c.x + dx, y: level.floorAt(c.x + dx, c.z + dz, c.y ?? 0), z: c.z + dz, yaw: c.yaw, v: 0, u: 0, seed: c.seed ?? 0.5, scale: look.scale, kind: look.kind, shade: look.shade, civ: true, t: 0, fare: this.fare };
      // (the cab waits where it stands, its driver out: none drawn inside)
      (c as Car & { crew?: number }).crew = 1;
      c.path = [];
      if (c.lane >= 0) c.pull = { lane: c.lane, s: c.s };
      this.say('기사: "손님! 요금 내셔야죠!" · 무임승차', 2400);
      this.state = 'none';
      return;
    }
    this.release();
  }

  private release() {
    const c = this.car;
    if (c) {
      if (this.d.traffic.rider === c) this.d.traffic.rider = null;
      c.hire = false;
      (c as Car & { crew?: number }).crew = undefined;
      c.pull = undefined;
      c.path = undefined;
    }
    this.car = null;
    this.dest = null;
    this.state = 'none';
  }

  /** Where the hero sits (the rear seat on the kerb side), or null. */
  seatPose(): { x: number; y: number; z: number; yaw: number } | null {
    const c = this.car;
    if (!c || !this.riding) return null;
    const cs = Math.cos(c.yaw), sn = Math.sin(c.yaw);
    // The hero's body takes this pose in the next frame's people.update, and the cab moves after
    // both (traffic.update comes late in the frame): lead the seat by two steps of its speed.
    const lx = -0.38, lz = -0.74 + c.v * this.lastDt * 2;
    return { x: c.x + lx * cs + lz * sn, y: (c.y ?? this.d.game.ground_y(c.x, c.z)) + 0.55, z: c.z - lx * sn + lz * cs, yaw: c.yaw };
  }

  update(dt: number, pv: ArrayLike<number>) {
    this.t += dt;
    this.lastDt = dt;
    const { traffic, game, play } = this.d;
    const c = this.car;
    // the cab knocked out of the traffic (a crash, a fire): the deal is off
    if (c && !traffic.cars.includes(c)) {
      if (this.riding) {
        this.say('택시가 멈춰 섰습니다 · 내립니다', 2000);
        this.out(true);
      } else this.release();
      return;
    }
    if (this.state === 'hailing' && c) {
      const at = c.pull && c.lane === c.pull.lane && Math.abs(c.s - c.pull.s) < 4 && c.v < 0.4;
      if (at) {
        this.state = 'waiting';
        this.t = 0;
        this.say('택시가 섰습니다 · F: 뒷좌석에 타기', 2400);
      } else if (this.t > 45 || Math.hypot(c.x - pv[0], c.z - pv[2]) > 160) {
        this.say('택시가 그냥 지나갔습니다', 1800);
        this.release();
      } else this.keepOnRoute(c, dt);
    } else if (this.state === 'waiting' && c) {
      if (this.t > 25 || Math.hypot(c.x - pv[0], c.z - pv[2]) > 30) {
        this.say('기다리던 택시가 떠났습니다', 1800);
        this.release();
      }
    } else if (this.riding && c) {
      // carried in the back: the core holds the player at the cab (set_driving), the camera follows
      game.carry_player(c.x, c.z, c.y ?? 0, c.yaw, Math.abs(c.v));
      play.onBus = true;
      if (this.state !== 'arrived') {
        if (c.v > TAXI_FARE.slow) this.meterM += c.v * dt;
        else this.meterS += dt;
      }
      const raw = TAXI_FARE.base + Math.floor(Math.max(0, this.meterM - TAXI_FARE.baseM) / TAXI_FARE.stepM) * TAXI_FARE.step + Math.floor(this.meterS / TAXI_FARE.stepS) * TAXI_FARE.step;
      this.fare = Math.round((raw * TAXI_FARE.night(this.d.hours())) / 100) * 100;
      if (this.state === 'stopping' && !c.pull && c.lane >= 0) {
        const L = traffic.lanes[c.lane];
        const s = c.s + Math.max(12, (c.v * c.v) / 6 + 6);
        if (s < L.len - 2) c.pull = { lane: c.lane, s };
      } else if (this.state === 'stopping' && c.pull && c.pull.lane !== c.lane && this.dest) {
        // stopping before the destination: drop the route's end
        c.pull = undefined;
        c.path = [];
      }
      if (this.state === 'riding' && this.dest) this.keepOnRoute(c, dt);
      const there = c.pull && c.lane === c.pull.lane && Math.abs(c.s - c.pull.s) < 4 && c.v < 0.4;
      // (standing where it was hailed before a destination is given is not arriving)
      if (there && this.state !== 'arrived' && (this.dest || this.state === 'stopping')) {
        const halted = this.state === 'stopping' || !this.dest;
        this.state = 'arrived';
        this.say(`${halted ? '세웠습니다' : '목적지에 도착했습니다'} · 요금 ${won(this.fare)} · 1 티마니 카드 · 2 현금 · F 그냥 내리기`, 5000);
      }
      this.renderMeter();
    }
    this.stepChaser(dt, pv);
  }

  /** A cab that missed its turn (the lanes did not allow it) is routed again. */
  private keepOnRoute(c: Car, dt: number) {
    if (!c.pull) return;
    if (c.lane === c.pull.lane || (c.lane < 0 && c.nextLane === c.pull.lane)) return;
    if ((c.path?.length ?? 0) > 0) return;
    this.rerouteT -= dt;
    if (this.rerouteT > 0) return;
    this.rerouteT = 1;
    if (!this.send(c, c.pull)) {
      if (++this.lost > 4) {
        this.say('기사: "길을 잘못 들었네요, 여기서 다시 잡아 드릴게요."', 2200);
        this.state = this.riding ? 'stopping' : this.state;
        c.pull = undefined;
        if (this.state === 'hailing') this.release();
      }
    }
  }

  private stepChaser(dt: number, pv: ArrayLike<number>) {
    const w = this.chaser;
    if (!w) return;
    const { game, play } = this.d;
    w.t += dt;
    const dx = pv[0] - w.x, dz = pv[2] - w.z, d = Math.hypot(dx, dz);
    if (d < 1.1 && !play.driving) {
      // caught: he takes the fare (cash first, then the card)
      const f = w.fare;
      if (play.money >= f) play.money -= f;
      else this.d.card.charge(f);
      play.jolt(0, Math.atan2(dx, dz), 0.4);
      this.say(`기사가 붙잡았습니다: "${won(f)}, 받아 갑니다." · 요금을 빼앗겼습니다`, 2600);
      this.chaser = null;
      this.release();
      return;
    }
    if (d > 38 || w.t > 20 || play.driving) {
      play.report(Math.max(1, play.stars), '택시 무임승차 신고');
      this.chaser = null;
      this.release();
      return;
    }
    const sp = w.t < 0.8 ? 0 : 4.6;
    const step = Math.min(d, sp * dt);
    const r = game.resolve_circle(w.x + (dx / (d || 1)) * step, w.z + (dz / (d || 1)) * step, 0.3);
    w.x = r[0];
    w.z = r[1];
    w.y = game.ground_y(w.x, w.z);
    w.yaw = Math.atan2(dx, dz);
    w.v = sp;
  }

  walkers(): Walker[] {
    return this.chaser ? [this.chaser] : [];
  }

  private showMeter(on: boolean) {
    if (on && !this.meterEl) {
      const el = document.createElement('div');
      el.style.cssText = 'position:absolute;right:18px;top:96px;padding:6px 10px;background:rgba(18,22,16,0.82);border:1px solid #6d8048;border-radius:4px;font:600 14px/1.35 Pretendard,sans-serif;color:#e9e3c8;pointer-events:none;z-index:6;min-width:150px';
      (document.getElementById('hud') ?? document.body).appendChild(el);
      this.meterEl = el;
    }
    if (this.meterEl) this.meterEl.style.display = on ? 'block' : 'none';
  }

  private renderMeter() {
    const el = this.meterEl;
    if (!el) return;
    const k = TAXI_FARE.night(this.d.hours());
    el.innerHTML = `<div style="color:#b9c98e;font-size:12px">${this.car?.color === DOTORI_OLIVE ? '도토리택시' : '택시'} · 미터기${k > 1 ? ` · 심야 ${Math.round((k - 1) * 100)}%` : ''}</div><div style="font-size:20px">${won(this.fare)}</div><div style="font-size:12px;color:#cfc8ad">${(this.meterM / 1000).toFixed(2)} km${this.dest ? ` · 남은 길 ${(this.remaining(this.car!) / 1000).toFixed(1)} km` : ' · 목적지: P 지도'}</div>`;
  }

  state_() {
    const c = this.car;
    return { state: this.state, fare: this.fare, meterM: Math.round(this.meterM), meterS: Math.round(this.meterS), dest: this.dest, car: c ? { x: +c.x.toFixed(1), z: +c.z.toFixed(1), v: +c.v.toFixed(2), lane: c.lane, s: +c.s.toFixed(1), path: c.path?.length ?? null, pull: c.pull ?? null } : null, chaser: !!this.chaser, left: c && this.riding ? Math.round(this.remaining(c)) : null };
  }
}
