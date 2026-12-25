// The taxi driver's shift (loaded with the other side activities, play/sidejobs.ts). In any taxi the
// player drives, R opens the shift: the roof sign shows 빈차 and people along the kerb ahead put a
// hand up. They are pedestrians of the street where there are any near the spot (the crowd's own
// walker is taken over, same body and clothes). Stopped beside one, the passenger walks to the rear
// door, sits in the back, names a place, and the navigation shows the way. The meter runs on the
// same Seoul tariff as the cabs the player rides (sim/taxi.ts TAXI_FARE), a quick and gentle ride
// earns a tip, knocks and rough driving cost it, and now and then someone runs off without paying
// (catch them on foot). With nobody on the kerb, 도토리콜 offers a pick-up further off: the sign
// then shows 예약.
import * as THREE from 'three';
import { carParts } from '../render/cars';
import type { Game } from '../wasm/kta_wasm.js';
import type { Play } from './play';
import type { People, Walker } from '../render/humans';
import { CAR_HALF, SEATS, type CarInst, type Traffic } from '../render/traffic';
import { TAXI_FARE, nearestLane, route } from '../sim/taxi';
import { dongAt } from '../sim/dongs';
import { Bubbles, JobLine, glow, kerbSpot, laneUnder, lanesAhead, paint, toLocal, toWorld, won, wrap, type KerbSpot } from './jobkit';
import { records } from './jobrecords';
import { level } from './level';

export interface TaxiJobDeps {
  game: Game;
  play: Play;
  scene: THREE.Scene;
  camera: THREE.Camera;
  traffic: Traffic;
  people: People;
  hours: () => number;
  toast: (t: string, ms?: number) => void;
  /** The way shown on the map, the minimap and the road (null: none). */
  waypoint: (p: { x: number; z: number } | null) => void;
  /** Named places on the map (landmarks, facilities). */
  places: () => readonly { x: number; z: number; name: string }[];
  bubbles: Bubbles;
}

/** Every number of the job in one place. */
export const JOB = {
  taxi: 3,
  /** Hailers: metres ahead, how many at once, seconds between one and the next. */
  ahead: [55, 260] as [number, number],
  waiting: 2,
  every: [5, 12] as [number, number],
  /** Stopped for a passenger: metres from them, m/s, seconds. */
  near: 7.5,
  slow: 1.2,
  hold: 0.5,
  /** The trip: metres as the crow flies. */
  trip: [650, 3400] as [number, number],
  /** Expected driving speed for the tip (m/s) and the slack on top (s). */
  pace: 8.2,
  slack: 25,
  /** Way round about: this many times the way or the time expected, and the content lost per second then. */
  detour: 2.2,
  late: 3,
  bored: 2,
  /** The largest tip, as a share of the fare. */
  tip: 0.3,
  /** What lowers a passenger's content (100 to start with). */
  crash: 9,
  perMs: 2.4,
  scrape: 5,
  person: 45,
  rough: 9,
  speeding: 2.2,
  police: 3,
  /** Speed that worries a passenger (km/h): the town's limit with some grace. */
  limit: 72,
  /** Longitudinal and sideways acceleration that feels rough (m/s2). */
  gLong: 6.2,
  gSide: 6.6,
  /** Share of passengers who run off without paying. */
  dodge: 0.045,
  /** A call from 도토리콜 comes after this long with nobody aboard (s). */
  call: 32,
};

type Mood = 'day' | 'late' | 'hurry';
interface Fare {
  w: Walker;
  spot: KerbSpot;
  /** walk: to the kerb; wait: there; come: to the door; in: aboard; out: getting out; run: fleeing the fare. */
  st: 'walk' | 'wait' | 'come' | 'in' | 'out' | 'run' | 'gone';
  t: number;
  /** A crowd pedestrian taken over (kept parked in the core meanwhile), or -1. */
  i: number;
  /** The door they use: -1 the car's right (the kerb), 1 its left. */
  side: 1 | -1;
  arm: number;
  mood: Mood;
  patience: number;
  dodger: boolean;
  owed: number;
  /** Ordered through 도토리콜. */
  called: boolean;
  /** Has called out to the cab. */
  hailed: boolean;
  angry: boolean;
  dest?: { x: number; z: number; name: string; m: number };
}

const HAIL = ['택시!', '택시, 여기요!', '기사님, 여기요!'];
const GO: Record<Mood, string[]> = {
  day: ['안녕하세요, {}으로 가 주세요.', '{} 부탁드려요.', '기사님, {} 부탁합니다.'],
  late: ['늦게까지 고생하시네요. {} 부탁드려요.', '아이고 피곤하다… {} 부탁드립니다.', '막차를 놓쳐서요. {} 부탁합니다.'],
  hurry: ['{}요! 늦어서 그런데 조금만 서둘러 주세요.', '급해요, {} 부탁드려요!', '{} 부탁드려요, 약속에 늦었어요.'],
};
const CRASH = ['어머, 지금 부딪쳤잖아요!', '기사님! 앞을 보고 운전하셔야죠!', '저 목 삐끗한 것 같은데요…', '이거 사고 난 거 아니에요?'];
const SCRAPE = ['방금 긁혔는데요?', '조심 좀 해 주세요.'];
const ROUGH = ['살살 좀 가 주세요, 멀미 나요.', '급출발 급정거 좀 하지 마세요.', '으악, 너무 확 꺾으시는 거 아니에요?'];
const FAST = ['너무 빨라요, 무서워요!', '여기 제한 속도가 있잖아요…', '천천히 가셔도 돼요!'];
const PERSON = ['사람을 쳤어요! 세워 주세요!', '방금 사람… 저 내릴래요!'];
const DETOUR = ['기사님, 이 길이 맞아요? 너무 돌아가는데요.', '아까 지나온 길 아니에요?', '왜 이렇게 오래 걸려요?'];
const COPS = ['뒤에 경찰차, 우리 따라오는 거예요?', '저기요, 경찰이 부르는데요?'];
const QUIT = ['더는 못 타겠어요, 세워 주세요!', '됐어요, 여기서 내릴게요. 당장요!'];
const THANKS = ['감사합니다, 덕분에 편하게 왔어요.', '잔돈은 됐어요. 수고하세요!', '운전 정말 편하게 하시네요.'];
const OKAY = ['네, 감사합니다.', '수고하세요.', '여기 맞아요, 고맙습니다.'];
const BAD = ['다음부터는 살살 좀 가세요.', '휴, 살아서 왔네요…'];
const DODGE = ['어… 지갑을 두고 왔네요. 죄송합니다!', '잠깐만요, 금방 가지고 올게요!'];
const pick = <T>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)];
/** The right form of 으로 / 로 after a name. */
const euro = (s: string) => {
  const c = s.charCodeAt(s.length - 1) - 0xac00;
  const f = c >= 0 && c < 11172 ? c % 28 : 0;
  return f === 0 || f === 8 ? '로' : '으로';
};

type Cab = CarInst & { v: number; vx?: number; vz?: number };

export class TaxiJob {
  on = false;
  fares: Fare[] = [];
  aboard: Fare | null = null;
  meterM = 0;
  meterS = 0;
  fare = 0;
  comfort = 100;
  private tripT = 0;
  private nextT = 1;
  private idleT = 0;
  private offer: { spot: KerbSpot; m: number; t: number } | null = null;
  private holdT = 0;
  private awayT = 0;
  /** Where the cab stood last with the player at its wheel. */
  private cabAt = { x: 0, z: 0 };
  private sayT = 0;
  private roughT = 0;
  private v0 = { x: 0, z: 0 };
  private acc = { l: 0, s: 0 };
  private line = new JobLine();
  private meterEl: HTMLDivElement | null = null;
  private meterTxt = '';
  /** Where the sign ended up on the roof: width, depth, height, place (debug). */
  signAt: number[] = [];
  private sign: { group: THREE.Group; mats: Record<'free' | 'call' | 'busy', THREE.Material[]>; box: THREE.Mesh; halo: THREE.Mesh } | null = null;
  private pin: THREE.Group | null = null;
  private pinT = 0;
  private hinted = false;
  private session = { rides: 0, sum: 0 };
  /** Debug and tests: what is about to happen is fixed. */
  force: { dodge?: boolean; dest?: { x: number; z: number; name?: string } } = {};

  constructor(private d: TaxiJobDeps) {}

  private car(): Cab | null {
    const c = this.d.play.car;
    return c && c.t === JOB.taxi ? (c as Cab) : null;
  }

  key(code: string): boolean {
    if (!this.car() || this.d.play.boarding) return false;
    if (code === 'KeyR') {
      if (!this.on) this.start();
      else if (this.aboard) this.d.toast('손님을 내려 드린 뒤에 영업을 마칠 수 있습니다', 1800);
      else this.stop('영업을 마쳤습니다');
      return true;
    }
    if (code === 'KeyG' && this.on && this.offer) {
      this.accept();
      return true;
    }
    return false;
  }

  start() {
    this.on = true;
    this.awayT = 0;
    this.holdT = 0;
    this.nextT = 0.5;
    this.idleT = 0;
    this.session = { rides: 0, sum: 0 };
    records.taxi.shifts++;
    this.d.toast('택시 영업을 시작합니다 · 빈차등을 켰습니다 · 손 든 손님 옆에 세우세요', 4200);
  }

  stop(why: string) {
    if (!this.on) return;
    this.on = false;
    this.offer = null;
    for (const f of this.fares) if (f.st === 'wait' || f.st === 'walk' || f.st === 'come') f.st = 'gone';
    this.d.waypoint(null);
    this.line.set(null);
    this.showMeter(false);
    const s = this.session;
    this.d.toast(s.rides ? `${why} · ${s.rides}명 · 번 돈 ${won(s.sum)}` : why, 3200);
  }

  // ------------------------------------------------------------------ people
  /** Someone at a kerb spot: the nearest free pedestrian of the crowd walks over, else a new face. */
  private spawn(spot: KerbSpot, called: boolean): Fare {
    const { game, people, play } = this.d;
    const { cv, y } = play.crowdNow;
    let bi = -1, bd = 24;
    for (let i = 0, k = 0; k < cv.length; i++, k += 4) {
      const dd = Math.hypot(cv[k] - spot.x, cv[k + 1] - spot.z);
      if (dd >= bd || Math.abs(y[i] ?? 9) > 0.5 || play.victims.of(i) || this.fares.some((f) => f.i === i) || people.profileOf(i).style === 'child') continue;
      // a clear way to the kerb
      if (game.camera_clear(cv[k], 1, cv[k + 1], spot.x, 1, spot.z) < 0.97) continue;
      bi = i;
      bd = dd;
    }
    const seed = Math.random();
    let w: Walker;
    if (bi >= 0) {
      const l = people.lookOf(bi), k = bi * 4;
      w = { x: cv[k], y: y[bi], z: cv[k + 1], yaw: cv[k + 2], v: 0, u: 0, seed, civ: true, scale: l.scale, kind: l.kind, shade: l.shade, crowdI: bi };
      game.park_pedestrian(bi, 30);
    } else {
      const look = people.riderLook(seed);
      w = { x: spot.x, y: game.ground_y(spot.x, spot.z), z: spot.z, yaw: spot.yaw, v: 0, u: 0, seed, civ: true, scale: look?.scale ?? 0.95, kind: look?.kind, shade: look?.shade };
    }
    const h = this.d.hours();
    const late = h >= 22 || h < 5;
    const f: Fare = {
      w, spot, st: bi >= 0 ? 'walk' : 'wait', t: 0, i: bi, side: -1, arm: 0,
      mood: Math.random() < 0.22 ? 'hurry' : late ? 'late' : 'day',
      patience: 75,
      dodger: this.force.dodge ?? Math.random() < JOB.dodge * (late ? 1.6 : 1),
      owed: 0, called, hailed: false, angry: false,
    };
    this.fares.push(f);
    return f;
  }

  /** A free kerb spot ahead of the car, not beside another hailer. */
  private find(lo: number, hi: number, tries = 14): { spot: KerbSpot; m: number } | null {
    const c = this.car();
    if (!c) return null;
    const { game, traffic } = this.d;
    const at = laneUnder(traffic.lanes, c.x, c.z, c.yaw, 14) ?? nearestLane(traffic.lanes, c.x, c.z, 40);
    if (!at) return null;
    const st = lanesAhead(traffic.lanes, at, lo, hi);
    for (let k = 0; k < tries && st.length; k++) {
      const q = pick(st);
      const s = q.s0 + Math.random() * (q.s1 - q.s0);
      const spot = kerbSpot(game, traffic.lanes, q.lane, s);
      if (!spot || Math.hypot(spot.x - c.x, spot.z - c.z) < Math.min(35, lo) || this.fares.some((f) => Math.hypot(f.spot.x - spot.x, f.spot.z - spot.z) < 25)) continue;
      return { spot, m: q.m + s - q.s0 };
    }
    return null;
  }

  private accept() {
    const o = this.offer;
    if (!o) return;
    this.offer = null;
    for (const f of this.fares) if (f.st === 'wait' || f.st === 'walk') f.st = 'gone';
    this.spawn(o.spot, true).patience = 60 + o.m / 5;
    this.d.waypoint({ x: o.spot.x, z: o.spot.z });
    this.d.toast(`도토리콜 수락 · ${dongAt(o.spot.x, o.spot.z)} 손님에게 갑니다`, 2600);
  }

  // ------------------------------------------------------------------ the trip
  /** Somewhere to go: a named place or a street of another 동, that a car can drive to. */
  private destination(from: { x: number; z: number }): Fare['dest'] {
    const { game, traffic, places } = this.d;
    const ls = traffic.lanes;
    const start = nearestLane(ls, from.x, from.z, 30);
    if (!start) return undefined;
    const reach = (x: number, z: number, name?: string): NonNullable<Fare['dest']> | null => {
      const e = nearestLane(ls, x, z, 60, true) ?? nearestLane(ls, x, z, 60);
      if (!e) return null;
      let spot: KerbSpot | null = null;
      for (const ds of [0, 8, -8, 18, -18, 30, -30]) {
        const s = e.s + ds;
        if (s < 4 || s > ls[e.lane].len - 4) continue;
        if ((spot = kerbSpot(game, ls, e.lane, s, 9))) break;
      }
      if (!spot) return null;
      const same = start.lane === e.lane && spot.s > start.s;
      const p = same ? [] : route(ls, start.lane, e.lane, 60000);
      if (!p) return null;
      let m = same ? spot.s - start.s : ls[start.lane].len - start.s + spot.s;
      for (let k = 0; k < p.length - 1; k++) m += ls[p[k]].len;
      const dong = dongAt(spot.x, spot.z);
      return { x: spot.x, z: spot.z, name: name ? `${dong} ${name}` : `${dong} 큰길`, m };
    };
    const f = this.force.dest;
    if (f) {
      const r = reach(f.x, f.z, f.name);
      if (r) return r;
    }
    const [lo, hi] = JOB.trip;
    const near = places().filter((p) => {
      const q = Math.hypot(p.x - from.x, p.z - from.z);
      return q > lo && q < hi;
    });
    for (let k = 0; k < 8 && near.length; k++) {
      const p = near.splice(Math.floor(Math.random() * near.length), 1)[0];
      const r = reach(p.x, p.z, p.name);
      if (r && r.m < hi * 2.2) return r;
    }
    for (let k = 0; k < 40; k++) {
      const a = Math.random() * Math.PI * 2, q = lo + Math.random() * (hi - lo) * (k < 25 ? 1 : 0.4);
      const r = reach(from.x + Math.sin(a) * q, from.z + Math.cos(a) * q);
      if (r && r.m < hi * 2.2) return r;
    }
    return undefined;
  }

  private say(f: Fare, text: string, tone = '') {
    this.d.bubbles.say(f, text, () => (f.st === 'gone' ? null : { x: f.w.x, y: f.w.y + 2.0 * f.w.scale, z: f.w.z }), tone);
  }

  private complain(f: Fare, lines: readonly string[], cost: number, gap = 3.5) {
    this.comfort = Math.max(0, this.comfort - cost);
    if (this.sayT > 0) return;
    this.sayT = gap;
    this.say(f, pick(lines), 'agg');
  }

  private boardIn(f: Fare, c: CarInst) {
    f.st = 'in';
    f.t = 0;
    this.d.play.events.push({ k: 'enter' });
    this.aboard = f;
    for (const o of this.fares) if (o !== f && (o.st === 'wait' || o.st === 'walk')) o.st = 'gone';
    this.offer = null;
    this.meterM = this.meterS = this.tripT = 0;
    this.comfort = 100;
    this.roughT = this.holdT = 0;
    this.acc.l = this.acc.s = 0;
    this.v0.x = Math.sin(c.yaw) * ((c as Cab).v ?? 0);
    this.v0.z = Math.cos(c.yaw) * ((c as Cab).v ?? 0);
    this.sayT = 4;
    f.dest = this.destination(c);
    if (!f.dest) {
      this.say(f, '아, 죄송해요. 그냥 걸어갈게요.');
      this.fare = 0;
      this.aboard = null;
      f.st = 'out';
      return;
    }
    const n = f.dest.name;
    this.say(f, pick(GO[f.mood]).replace('{}으로', n + euro(n)).replace('{}', n));
    this.d.waypoint({ x: f.dest.x, z: f.dest.z });
    this.d.toast(`${n} · 약 ${(f.dest.m / 1000).toFixed(1)} km · 부드럽고 빠르게 가면 팁을 받습니다`, 4200);
  }

  /** At the kerb: what they pay. */
  private settle(f: Fare, c: CarInst) {
    const { play } = this.d;
    const r = records.taxi;
    f.side = f.dest && !f.angry ? this.doorSide(c, f.dest) : -1;
    f.st = 'out';
    f.t = 0;
    this.aboard = null;
    this.d.waypoint(null);
    this.idleT = 0;
    this.nextT = 4;
    this.d.play.events.push({ k: 'exit' });
    if (f.angry) {
      // Out in anger: half the meter, no tip.
      const pay = Math.round(this.fare / 200) * 100;
      play.money += pay;
      play.events.push({ k: 'cash' });
      r.angry++;
      this.book(pay, 0);
      this.d.toast(`손님이 화를 내고 내렸습니다 · 요금 절반 ${won(pay)}`, 3400);
      return;
    }
    if (f.dodger) {
      f.owed = this.fare;
      r.dodged++;
      this.say(f, pick(DODGE));
      this.d.toast(`요금 ${won(this.fare)}을 내지 않고 달아납니다 · 내려서 붙잡으세요`, 3600);
      return;
    }
    // A tip for a gentle ride, more when it was quicker than expected; none after a bad one.
    const mood = this.comfort / 100;
    const spare = 1 - this.tripT / (f.dest!.m / JOB.pace + JOB.slack);
    const quick = Math.max(0, Math.min(1, spare * 1.6 + 0.25));
    const k = (Math.max(0, mood - 0.45) / 0.55) * (0.45 + 0.55 * quick) * (f.mood === 'hurry' && spare > 0.2 ? 1.25 : 1);
    const tip = Math.round((this.fare * JOB.tip * k) / 100) * 100;
    play.money += this.fare + tip;
    play.events.push({ k: 'cash' });
    this.book(this.fare, tip);
    this.say(f, pick(mood < 0.5 ? BAD : tip > 0 ? THANKS : OKAY));
    this.d.toast(`요금 ${won(this.fare)}${tip ? ` + 팁 ${won(tip)}` : ''} · ${(this.meterM / 1000).toFixed(1)} km · 만족도 ${Math.round(this.comfort)}`, 4200);
  }

  private book(fare: number, tip: number) {
    const r = records.taxi;
    r.rides++;
    r.fares += fare;
    r.tips += tip;
    r.bestFare = Math.max(r.bestFare, fare);
    r.bestTip = Math.max(r.bestTip, tip);
    this.session.rides++;
    this.session.sum += fare + tip;
  }

  /** The rear door on the side of a point (-1 the kerb side, the car's right). */
  private doorSide(c: CarInst, p: { x: number; z: number }): 1 | -1 {
    return toLocal(c, p.x, p.z)[0] > 0 ? 1 : -1;
  }

  private door(c: CarInst, side: number): [number, number] {
    return toWorld(c, side * (CAR_HALF[c.t][0] + 0.5), -0.72);
  }

  /** Between the door (e 0) and the back seat (e 1). */
  private seat(f: Fare, c: CarInst, e: number) {
    const w = f.w, r = SEATS[c.t].r!;
    const [sx, sz] = toWorld(c, f.side * 0.38, r[0]);
    const [dx, dz] = this.door(c, f.side);
    w.x = dx + (sx - dx) * e;
    w.z = dz + (sz - dz) * e;
    w.y = (c.y ?? 0) + (r[1] - 0.5 * w.scale) * e;
    w.yaw = c.yaw - f.side * (1 - e) * 1.2;
    w.v = 0;
    w.upper = undefined;
    w.act = { clip: 'sit', u: (this.pinT / 10) % 1, w: Math.max(0.02, e) };
  }

  /** On foot straight at a point, turned that way, kept out of walls. Returns the metres left. */
  private walkTo(w: Walker, x: number, z: number, sp: number, dt: number): number {
    const dx = x - w.x, dz = z - w.z, d = Math.hypot(dx, dz);
    if (d < 0.05) {
      w.v = 0;
      return 0;
    }
    w.yaw += Math.max(-7 * dt, Math.min(7 * dt, wrap(Math.atan2(dx, dz) - w.yaw)));
    const st = Math.min(d, sp * dt);
    const r = this.d.game.resolve_circle(w.x + (dx / d) * st, w.z + (dz / d) * st, 0.28);
    w.x = r[0];
    w.z = r[1];
    w.y = this.d.game.ground_y(w.x, w.z);
    w.v = sp;
    return d - st;
  }

  // ------------------------------------------------------------------ each frame
  update(dt: number, pv: ArrayLike<number>) {
    const c = this.car();
    if (!this.on && !this.fares.length) {
      if (c && !this.hinted && !this.d.play.boarding) {
        this.hinted = true;
        this.d.toast('택시입니다 · R: 택시 영업 시작', 2800);
      } else if (!c) this.hinted = false;
      if (this.sign) this.sign.group.visible = false;
      if (this.pin) this.pin.visible = false;
      return;
    }
    const { play, game } = this.d;
    this.pinT += dt;
    this.sayT = Math.max(0, this.sayT - dt);
    if (this.on) {
      // Off the wheel (or the taxi gone): a passenger leaves soon, the shift ends after a while.
      this.awayT = c ? 0 : this.awayT + dt;
      const f = this.aboard;
      // (another taxi than the one the passenger sits in, or that one burnt out: they are gone)
      const lost = !!f && !!c && (!!(c as { burnt?: boolean }).burnt || (f.t > 1 && Math.hypot(c.x - this.cabAt.x, c.z - this.cabAt.z) > 25));
      if (c) this.cabAt = { x: c.x, z: c.z };
      if (this.awayT > (f ? 12 : 40) || lost || play.state !== 'play') {
        this.aboard = null;
        if (f) f.st = 'gone';
        this.stop(f ? '손님이 다른 택시로 갔습니다 · 영업을 마쳤습니다' : '영업을 마쳤습니다');
      } else if (c) {
        if (f) this.ride(dt, c, f);
        else this.cruise(dt, c);
      }
    }
    for (const f of this.fares) this.step(dt, f, c, pv);
    if (this.fares.some((f) => f.st === 'gone')) {
      for (const f of this.fares) if (f.st === 'gone') this.d.bubbles.hush(f);
      this.fares = this.fares.filter((f) => f.st !== 'gone');
    }
    for (const f of this.fares) if (f.i >= 0) game.park_pedestrian(f.i, 30);
    this.drawSign(c);
    this.drawPin();
    if (this.on) this.hudLine(c, pv);
  }

  private cruise(dt: number, c: Cab) {
    this.showMeter(true);
    this.fare = 0;
    this.renderMeter('빈차');
    const open = this.fares.filter((f) => f.st === 'wait' || f.st === 'walk' || f.st === 'come');
    const called = open.some((f) => f.called);
    if ((this.nextT -= dt) <= 0 && !called) {
      this.nextT = JOB.every[0] + Math.random() * (JOB.every[1] - JOB.every[0]);
      if (open.length < JOB.waiting) {
        const q = this.find(...JOB.ahead);
        if (q) this.spawn(q.spot, false);
        else this.nextT = 2;
      }
    }
    // 도토리콜: a pick-up further off when it has been quiet.
    this.idleT += dt;
    if (this.offer) {
      this.offer.t -= dt;
      if (this.offer.t <= 0) this.offer = null;
    } else if (!called && this.idleT > JOB.call) {
      this.idleT = 8;
      const q = this.find(280, 900, 24);
      if (q) {
        this.offer = { ...q, t: 12 };
        this.d.toast(`도토리콜 · ${dongAt(q.spot.x, q.spot.z)} 손님 · ${Math.round(q.m / 10) * 10} m · G: 수락`, 5000);
      }
    }
    // Stopped beside someone waiting: they come over.
    const near = open.find((f) => (f.st === 'wait' || f.st === 'walk') && level.same(f.w.y, c.y) && Math.hypot(f.w.x - c.x, f.w.z - c.z) < JOB.near);
    if (near && Math.abs(c.v) < JOB.slow && !open.some((f) => f.st === 'come')) {
      if ((this.holdT += dt) > JOB.hold) {
        near.st = 'come';
        near.t = 0;
        near.side = this.doorSide(c, near.w);
        this.holdT = 0;
      }
    } else this.holdT = 0;
  }

  private ride(dt: number, c: Cab, f: Fare) {
    const { play } = this.d;
    const v = Math.abs(c.v);
    this.tripT += dt;
    if (v > TAXI_FARE.slow) this.meterM += v * dt;
    else this.meterS += dt;
    const raw = TAXI_FARE.base + Math.floor(Math.max(0, this.meterM - TAXI_FARE.baseM) / TAXI_FARE.stepM) * TAXI_FARE.step + Math.floor(this.meterS / TAXI_FARE.stepS) * TAXI_FARE.step;
    this.fare = Math.round((raw * TAXI_FARE.night(this.d.hours())) / 100) * 100;
    this.renderMeter('주행');
    // What the passenger feels: knocks, a person hit, hard pedals and corners, speed, the police.
    for (const e of play.events) {
      if (e.k === 'crash') this.complain(f, CRASH, JOB.crash + (e.v ?? 5) * JOB.perMs, 2);
      else if (e.k === 'scrape') this.complain(f, SCRAPE, JOB.scrape);
      else if (e.k === 'pedHit') this.complain(f, PERSON, JOB.person, 4);
    }
    const vx = c.vx ?? Math.sin(c.yaw) * c.v, vz = c.vz ?? Math.cos(c.yaw) * c.v;
    if (dt > 0) {
      const ax = (vx - this.v0.x) / dt, az = (vz - this.v0.z) / dt, k = Math.min(1, dt * 5);
      const hx = Math.sin(c.yaw), hz = Math.cos(c.yaw);
      this.acc.l += (Math.min(30, Math.abs(ax * hx + az * hz)) - this.acc.l) * k;
      this.acc.s += (Math.min(30, Math.abs(ax * hz - az * hx)) - this.acc.s) * k;
    }
    this.v0.x = vx;
    this.v0.z = vz;
    this.roughT = this.acc.l > JOB.gLong || this.acc.s > JOB.gSide ? this.roughT + dt : Math.max(0, this.roughT - dt * 0.5);
    const calm = f.mood === 'hurry' ? 0.45 : 1;
    if (this.roughT > 0.45) {
      this.roughT = 0;
      this.complain(f, ROUGH, JOB.rough * calm, 6);
    }
    const kmh = v * 3.6;
    if (kmh > JOB.limit) {
      this.comfort = Math.max(0, this.comfort - JOB.speeding * dt * calm * (1 + (kmh - JOB.limit) / 40));
      if (kmh > JOB.limit + 18) this.complain(f, FAST, 0, 9);
    }
    if (play.stars > 0) this.complain(f, COPS, JOB.police * dt, 9);
    // Round and round with the meter running, or standing about: they notice.
    const d = f.dest;
    if (d && (this.meterM > d.m * JOB.detour + 500 || this.tripT > (d.m / JOB.pace + JOB.slack) * JOB.late + 60)) this.complain(f, DETOUR, JOB.bored * dt, 9);
    if ((c as { fireT?: number }).fireT !== undefined) this.comfort = 0;
    if (this.comfort <= 0 && !f.angry) {
      f.angry = true;
      this.sayT = 4;
      this.say(f, pick(QUIT), 'wit');
      this.d.waypoint(null);
    }
    // Stopped: anywhere when angry, else at the place asked for.
    const there = f.angry || (f.dest !== undefined && level.same(c.y) && Math.hypot(c.x - f.dest.x, c.z - f.dest.z) < 13);
    if (there && v < JOB.slow) {
      if ((this.holdT += dt) > 0.6) {
        this.holdT = 0;
        this.settle(f, c);
      }
    } else this.holdT = 0;
  }

  private step(dt: number, f: Fare, c: Cab | null, pv: ArrayLike<number>) {
    const { game, play } = this.d;
    const w = f.w;
    f.t += dt;
    const far = Math.hypot(w.x - pv[0], w.z - pv[2]);
    // Run down or frightened off by the player's driving: they are no fare any more.
    // (not in the moment they step out beside a cab already moving off)
    if (f.st !== 'in' && f.st !== 'gone' && !(f.st === 'out' && f.t < 1.6) && c && Math.abs(c.v) > 3) {
      const [lx, lz] = toLocal(c, w.x, w.z), [hw, hl] = CAR_HALF[c.t];
      if (Math.abs(lx) < hw + 0.2 && Math.abs(lz) < hl + 0.2) {
        this.runDown(f, c, Math.sign(lx || 1));
        return;
      }
    }
    const arm = (want: number) => {
      f.arm += Math.max(-dt * 4, Math.min(dt * 3.2, want - f.arm));
      // a hand up, waved a little
      w.upper = f.arm > 0.01 ? { clip: 'strap', u: (f.t * 0.3) % 1, w: f.arm * (0.92 + 0.08 * Math.sin(f.t * 7)) } : undefined;
    };
    switch (f.st) {
      case 'walk':
        arm(0);
        if (this.walkTo(w, f.spot.x, f.spot.z, 1.35, dt) < 0.15 || f.t > 22) {
          f.st = 'wait';
          f.t = 0;
          w.v = 0;
        }
        break;
      case 'wait': {
        w.v = 0;
        // Looking down the road for a cab; the hand goes up as the free one comes near.
        const see = !!c && far < 95 && this.on && !this.aboard;
        const to = Math.atan2(pv[0] - w.x, pv[2] - w.z);
        const want = see ? f.spot.yaw + Math.max(-0.9, Math.min(0.9, wrap(to - f.spot.yaw))) : f.spot.yaw;
        w.yaw += Math.max(-3 * dt, Math.min(3 * dt, wrap(want - w.yaw)));
        w.look = see ? [Math.max(-0.7, Math.min(0.7, wrap(to - w.yaw))), 0] : undefined;
        arm(see ? 1 : 0);
        if (see && far < 55 && f.arm > 0.9 && !f.hailed) {
          f.hailed = true;
          this.say(f, f.called ? '콜 부른 사람이에요, 여기요!' : pick(HAIL));
        }
        f.patience -= dt;
        if (f.patience < 0 || far > (f.called ? 1400 : 330)) {
          if (f.called) {
            this.d.toast('손님이 기다리다 콜을 취소했습니다', 2400);
            this.d.waypoint(null);
          }
          f.st = 'gone';
        }
        break;
      }
      case 'come': {
        arm(0);
        w.look = undefined;
        if (!c || Math.abs(c.v) > 2.5) {
          // Pulled away while they were getting in.
          f.st = 'walk';
          f.t = 0;
          this.say(f, '어, 기사님! 저 타야 되는데요!', 'agg');
          break;
        }
        const [dx, dz] = this.door(c, f.side);
        if (this.walkTo(w, dx, dz, 1.7, dt) < 0.12 || (f.t > 6 && Math.hypot(dx - w.x, dz - w.z) < 1.2)) this.boardIn(f, c);
        else if (f.t > 14) f.st = 'gone';
        break;
      }
      case 'in': {
        if (!c) break;
        const u = Math.min(1, f.t / 0.7);
        this.seat(f, c, u * u * (3 - 2 * u));
        break;
      }
      case 'out': {
        if (c && f.t < 0.7) {
          const u = 1 - f.t / 0.7;
          this.seat(f, c, u * u * (3 - 2 * u));
          break;
        }
        w.act = undefined;
        w.y = game.ground_y(w.x, w.z);
        if (f.owed > 0) {
          f.st = 'run';
          f.t = 0;
          break;
        }
        // On to the pavement, and away when nobody watches.
        const to = f.dest ?? f.spot;
        if (this.walkTo(w, to.x, to.z, 1.4, dt) < 0.3 || f.t > 9) {
          w.v = 0;
          if (f.t > 25 || far > 45) f.st = 'gone';
        }
        break;
      }
      case 'run': {
        // Away from the driver, round whatever is in the way.
        const away = Math.atan2(w.x - pv[0], w.z - pv[2]);
        let best = w.yaw, score = -9;
        for (let k = -4; k <= 4; k++) {
          const a = away + k * 0.45, tx = w.x + Math.sin(a) * 1.4, tz = w.z + Math.cos(a) * 1.4;
          const r = game.resolve_circle(tx, tz, 0.3);
          const q = (1 - Math.min(1, Math.hypot(r[0] - tx, r[1] - tz))) * 2 - Math.abs(k) * 0.16 - Math.abs(wrap(a - w.yaw)) * 0.25;
          if (q > score) {
            score = q;
            best = a;
          }
        }
        const sp = f.t < 0.5 ? 2.4 : 4.7 - Math.min(1.2, f.t * 0.05);
        this.walkTo(w, w.x + Math.sin(best) * 3, w.z + Math.cos(best) * 3, sp, dt);
        if (!play.driving && far < 1.5) {
          play.money += f.owed;
          play.events.push({ k: 'cash' });
          records.taxi.caught++;
          this.book(f.owed, 0);
          this.d.toast(`붙잡았습니다 · 요금 ${won(f.owed)}을 받았습니다`, 3000);
          this.say(f, '죄송합니다… 여기 요금이요.');
          f.owed = 0;
          f.st = 'out';
          f.t = 1;
          f.dest = undefined;
          f.spot = { ...f.spot, x: w.x, z: w.z };
        } else if (far > 60 || f.t > 40) {
          this.d.toast('손님을 놓쳤습니다 · 요금을 받지 못했습니다', 2400);
          f.st = 'gone';
        }
        break;
      }
    }
  }

  /** Hit by the player's own cab: handed to the game's victims like any pedestrian. */
  private runDown(f: Fare, c: Cab, side: number) {
    const { play } = this.d;
    const sp = Math.abs(c.v), dir = c.yaw + (c.v < 0 ? Math.PI : 0) + side * 0.5;
    f.w.upper = f.w.act = f.w.look = undefined;
    const v = play.victims.adopt(f.w);
    play.victims.hit(v, (sp - 2) * 14, dir, { shove: 1.4 + sp * 0.5, drop: sp > 6, lethal: true, lift: sp > 6 ? 0.6 + sp * 0.24 : 0, tx: c.x, tz: c.z });
    play.events.push({ k: 'pedHit' });
    play.crime(1, '보행자 사고');
    this.d.bubbles.hush(f);
    this.fares = this.fares.filter((q) => q !== f);
    if (f.called) this.d.waypoint(null);
  }

  walkers(): Walker[] {
    return this.fares.map((f) => f.w);
  }

  // ------------------------------------------------------------------ what is shown
  /** The roof sign: a cover lit with 빈차 / 예약 / 주행 over the model's own lamp. */
  private drawSign(c: CarInst | null) {
    if (!c || !this.on) {
      if (this.sign) this.sign.group.visible = false;
      return;
    }
    const s = (this.sign ??= this.makeSign());
    const st = this.aboard ? 'busy' : this.fares.some((f) => f.called && (f.st === 'wait' || f.st === 'walk' || f.st === 'come')) ? 'call' : 'free';
    s.group.visible = true;
    s.group.position.set(c.x, c.y ?? 0, c.z);
    // (c.roll is the way the wheels have turned, not a lean)
    s.group.rotation.set(-(c.pitch ?? 0), c.yaw, 0, 'YXZ');
    if (s.box.material !== s.mats[st]) s.box.material = s.mats[st];
    s.halo.visible = st !== 'busy';
  }

  private makeSign() {
    const face = (text: string, ink: string, back: string) =>
      paint(256, 96, (g) => {
        g.fillStyle = back;
        g.fillRect(0, 0, 256, 96);
        // the lamp behind the diffuser, and the diffuser's ribs
        const r = g.createRadialGradient(128, 48, 10, 128, 48, 150);
        r.addColorStop(0, 'rgba(255,246,220,0.55)');
        r.addColorStop(1, 'rgba(40,30,10,0.25)');
        g.fillStyle = r;
        g.fillRect(0, 0, 256, 96);
        g.fillStyle = 'rgba(0,0,0,0.08)';
        for (let y = 0; y < 96; y += 6) g.fillRect(0, y, 256, 2);
        g.strokeStyle = 'rgba(30,26,20,0.8)';
        g.lineWidth = 6;
        g.strokeRect(3, 3, 250, 90);
        g.font = '700 62px Pretendard, sans-serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillStyle = ink;
        g.fillText(text, 128, 52);
      });
    const mk = (text: string, ink: string, back: string, dim = 1) => {
      const m = new THREE.MeshBasicMaterial({ map: face(text, ink, back), toneMapped: false });
      m.color.setScalar(dim);
      const side = new THREE.MeshBasicMaterial({ map: face('', ink, back), toneMapped: false });
      side.color.setScalar(dim * 0.85);
      return [side, side, side, side, m, m];
    };
    const group = new THREE.Group();
    group.name = 'surface:taxisign';
    const mats = { free: mk('빈차', '#a81616', '#ffe9b0'), call: mk('예약', '#0f5a34', '#e6f6d8'), busy: mk('주행', '#3a3832', '#8f887a', 0.45) };
    // Just over the lamp the car model has on its roof, wherever that is: the topmost 12 cm of it.
    const at = new THREE.Box3(), v = new THREE.Vector3();
    const parts = carParts({ value: 0 }).get('taxi')!.near;
    let top = 0;
    for (const q of parts) top = Math.max(top, (q.geo.boundingBox ?? (q.geo.computeBoundingBox(), q.geo.boundingBox!)).max.y);
    for (const q of parts) {
      if (q.geo.boundingBox!.max.y < top - 0.12) continue;
      const a = q.geo.attributes.position;
      for (let k = 0; k < a.count; k++) if (a.getY(k) > top - 0.12) at.expandByPoint(v.set(a.getX(k), a.getY(k), a.getZ(k)));
    }
    const sx = Math.min(0.9, at.max.x - at.min.x + 0.06), sz = Math.min(0.5, at.max.z - at.min.z + 0.05), z = (at.max.z + at.min.z) / 2, y = top - 0.1;
    const box = new THREE.Mesh<THREE.BufferGeometry, THREE.Material | THREE.Material[]>(new THREE.BoxGeometry(sx, 0.25, sz), mats.free);
    box.position.set(0, y, z);
    const flare = paint(128, 64, (g) => {
      const r = g.createRadialGradient(64, 32, 2, 64, 32, 32);
      r.addColorStop(0, 'rgba(255,214,140,0.5)');
      r.addColorStop(0.35, 'rgba(255,196,110,0.16)');
      r.addColorStop(1, 'rgba(255,190,100,0)');
      g.fillStyle = r;
      g.fillRect(0, 0, 128, 64);
    });
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.7), glow(flare, 0.4));
    halo.position.set(0, y, z - sz / 2 - 0.02);
    group.add(box, halo);
    this.d.scene.add(group);
    this.signAt = [sx, sz, y, z].map((n) => +n.toFixed(2));
    return { group, mats, box: box as THREE.Mesh, halo };
  }

  /** A lit marker over whoever is wanted: the nearest hailer or the call, then the destination's kerb. */
  private drawPin() {
    const f = this.aboard;
    let at: { x: number; z: number; person: boolean } | null = null;
    if (f?.dest && !f.angry) at = { x: f.dest.x, z: f.dest.z, person: false };
    else if (this.on && !f) {
      const q = this.nearest();
      if (q && q.st !== 'come') at = { x: q.w.x, z: q.w.z, person: true };
    }
    if (!at) {
      if (this.pin) this.pin.visible = false;
      return;
    }
    const p = (this.pin ??= this.makePin());
    p.visible = true;
    p.position.set(at.x, this.d.game.ground_y(at.x, at.z), at.z);
    const cam = this.d.camera.position;
    p.children[0].position.y = (at.person ? 4.3 : 2.4) + Math.sin(this.pinT * 3) * 0.12;
    p.children[0].rotation.y = Math.atan2(cam.x - at.x, cam.z - at.z);
    p.children[1].rotation.y = this.pinT * 0.3;
    p.children[1].scale.setScalar(at.person ? 1 : 1.6);
  }

  private makePin() {
    const g = new THREE.Group();
    g.name = 'surface:taxipin';
    const chev = paint(64, 256, (c) => {
      // a column of soft chevrons pointing down, fading out upwards
      // (edged in dark: seen against a bright sky as well as at night)
      c.lineJoin = c.lineCap = 'round';
      for (const [w, rgb] of [[15, '58,38,8'], [9, '255,214,120']] as const)
        for (let k = 0; k < 6; k++) {
          const y = 236 - k * 40;
          c.lineWidth = w;
          c.strokeStyle = `rgba(${rgb},${1 - k / 6.5})`;
          c.beginPath();
          c.moveTo(12, y - 16);
          c.lineTo(32, y);
          c.lineTo(52, y - 16);
          c.stroke();
        }
    });
    const ring = paint(128, 128, (c) => {
      c.setLineDash([26, 11]);
      for (const [w, col] of [[12, 'rgba(58,38,8,0.75)'], [7, 'rgba(255,214,120,1)']] as const) {
        c.strokeStyle = col;
        c.lineWidth = w;
        c.beginPath();
        c.arc(64, 64, 52, 0, Math.PI * 2);
        c.stroke();
      }
    });
    const lit = (map: THREE.Texture) => {
      const m = glow(map, 0.95);
      m.blending = THREE.NormalBlending;
      return m;
    };
    const col = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 4.0), lit(chev));
    const disc = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4).rotateX(-Math.PI / 2), lit(ring));
    disc.position.y = 0.06;
    g.add(col, disc);
    this.d.scene.add(g);
    return g;
  }

  /** The nearest of those who still want the cab. */
  private nearest(): Fare | null {
    const c = this.d.play.car;
    let bd = 1e9, b: Fare | null = null;
    for (const q of this.fares) {
      if (q.st !== 'wait' && q.st !== 'walk' && q.st !== 'come') continue;
      const dd = c ? Math.hypot(q.w.x - c.x, q.w.z - c.z) : 0;
      if (dd < bd) {
        bd = dd;
        b = q;
      }
    }
    return b;
  }

  private hudLine(c: CarInst | null, pv: ArrayLike<number>) {
    const f = this.aboard;
    if (!c) return this.line.set(`택시로 돌아가세요${f ? ' · 손님이 기다립니다' : ''}`, true);
    if (f?.angry) return this.line.set('손님이 내리겠다고 합니다 · 차를 세우세요', true);
    if (f?.dest) return this.line.set(`${f.dest.name} · ${Math.round(Math.hypot(f.dest.x - pv[0], f.dest.z - pv[2]))} m · 만족도 ${Math.round(this.comfort)}`, this.comfort < 45);
    const b = this.nearest();
    if (b?.st === 'come') return this.line.set('손님이 타는 중입니다 · 잠시 기다리세요');
    if (this.offer) return this.line.set(`도토리콜 · ${Math.round(this.offer.m / 10) * 10} m · G: 수락 (${Math.ceil(this.offer.t)})`);
    if (!b) return this.line.set('빈차 · 손님을 찾아 큰길을 도세요 · R: 영업 끝');
    const [lx, lz] = toLocal(c, b.w.x, b.w.z), m = Math.hypot(lx, lz);
    const way = lz > Math.abs(lx) * 0.8 ? '앞쪽' : lz < -Math.abs(lx) * 0.8 ? '뒤쪽' : lx > 0 ? '왼쪽' : '오른쪽';
    this.line.set(m < 14 ? '손님 옆에 멈추세요' : `${b.called ? '예약' : '빈차'} · ${way} ${Math.round(m)} m에 손님`);
  }

  private showMeter(on: boolean) {
    if (on && !this.meterEl) {
      const el = document.createElement('div');
      el.style.cssText = 'position:absolute;right:18px;top:168px;padding:8px 12px;background:rgba(14,16,18,0.88);border:1px solid #5a5648;border-radius:6px;color:#e9e3c8;font:600 12px/1.35 Pretendard,sans-serif;pointer-events:none;z-index:6;min-width:158px;font-variant-numeric:tabular-nums';
      (document.getElementById('hud') ?? document.body).appendChild(el);
      this.meterEl = el;
    }
    if (this.meterEl) this.meterEl.style.display = on ? 'block' : 'none';
  }

  private renderMeter(state: '빈차' | '주행') {
    const el = this.meterEl;
    if (!el) return;
    const k = TAXI_FARE.night(this.d.hours()), free = state === '빈차', s = this.session;
    const mm = `${Math.floor(this.tripT / 60)}:${String(Math.floor(this.tripT % 60)).padStart(2, '0')}`;
    const t =
      `<div style="display:flex;justify-content:space-between;gap:12px"><span style="color:${free ? '#f0a08a' : '#b9d3a0'}">${state}</span><span style="color:#a39d88">${k > 1 ? `심야 ${Math.round((k - 1) * 100)}%` : '일반'}</span></div>` +
      `<div style="font-size:26px;letter-spacing:0.02em;text-align:right;color:#ffdf9c">${won(this.fare)}</div>` +
      `<div style="color:#a39d88;text-align:right">${free ? `이번 영업 ${s.rides}명 · ${won(s.sum)}` : `${(this.meterM / 1000).toFixed(2)} km · ${mm}`}</div>`;
    if (t !== this.meterTxt) el.innerHTML = this.meterTxt = t;
  }

  state() {
    const r1 = (v: number) => +v.toFixed(1);
    return {
      on: this.on, fare: this.fare, meterM: Math.round(this.meterM), meterS: Math.round(this.meterS), tripT: r1(this.tripT), comfort: r1(this.comfort),
      acc: { l: r1(this.acc.l), s: r1(this.acc.s) },
      dest: this.aboard?.dest ?? null,
      line: this.line.text,
      offer: this.offer ? { m: Math.round(this.offer.m), x: this.offer.spot.x, z: this.offer.spot.z } : null,
      fares: this.fares.map((f) => ({ st: f.st, x: r1(f.w.x), z: r1(f.w.z), arm: r1(f.arm), i: f.i, t: r1(f.t), called: f.called, dodger: f.dodger, spot: f.spot })),
      session: { ...this.session },
    };
  }

  /** Debug: a passenger at the kerb `lo`..`hi` metres ahead now. */
  callHere(lo = 30, hi = 80) {
    const q = this.find(lo, hi, 60);
    return q ? this.spawn(q.spot, false).spot : null;
  }
}
