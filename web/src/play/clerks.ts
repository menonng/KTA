// The people who work in the station shops (render/stationshops.ts places one behind each
// staffed counter). They are people like everyone else in the game:
//
//   - they keep their shop's hours (sim/hours.ts, the category's real spread of opening times,
//     never past the station's own closing): walking in from the concourse to open up and out
//     again to go home, so a shut shop has nobody in it and sells nothing;
//   - between customers they do the small jobs of the trade: wipe the counter, set the shelves
//     or the rails straight, look at their phone, look round the hall;
//   - they greet the player coming in (a bow, "어서 오세요") and thank him for buying;
//   - violence is the same for them as for anyone (play/victims.ts: stagger, cower, flee, fall,
//     knocked out or dead): struck or shot they leave this module's hands. Seeing the player hit
//     someone they shout and call 112 (play.report); gunfire sends them under the counter or
//     running. A shop whose clerk ran off stays shut for a few hours, one whose clerk was hurt or
//     killed for the rest of the day (the next day somebody else opens up);
//   - someone picking a fight with the player nearby (play/provoke.ts) draws their eyes and a
//     word; if the player hits back they call it in.
//
// Purchases go through serve(): no clerk at the counter, no sale (vending machines and the
// unstaffed meal-kit shops excepted).
import * as THREE from 'three';
import type { People } from '../render/humans';
import type { ShopClerk, ShopPoint } from '../render/stationshops';
import { hoursFor, isOpen, metroState } from '../sim/hours';
import type { DayType } from '../sim/regions';
import { hoursCat } from './goods';
import type { Victim } from './victims';
import { level } from './level';

export interface ShopInfo { station: string; trade: string; name: string; x: number; z: number; y: number; nx: number; nz: number; w: number; d: number }

type Duty = 'off' | 'arrive' | 'work' | 'leave' | 'out' | 'flee';
type Job = 'idle' | 'wipe' | 'shelf' | 'phone' | 'face' | 'call' | 'watch';

export type Clerk = ShopClerk & {
  duty: Duty;
  job: Job;
  jobT: number;
  jobLen: number;
  /** Where they stand to work, and their heading there. */
  homeX: number;
  homeZ: number;
  homeYaw: number;
  /** Heading for the current job (the shelf behind, the rail at the side). */
  faceYaw: number;
  path: { x: number; z: number }[];
  /** Game minute (absolute) before which the shop stays shut (ran off, hurt, dead). */
  hold: number;
  why: string;
  greetT: number;
  near: boolean;
  saidT: number;
  /** Seconds left of a bow (act clip). */
  bowT: number;
  /** Seen violence: seconds since, and where. */
  alarmT: number;
  alarmN: number;
  reportT: number;
  /** Set by victims.ts once they have been hurt. */
  dead?: boolean;
  hp?: number;
  limp?: boolean;
};

export interface ClerkDeps {
  people: People;
  scene: THREE.Scene;
  hudEl: HTMLElement;
  victims: { list: Victim[]; adopt(w: Victim, under?: boolean): Victim; scare(v: Victim, x: number, z: number): void };
  report(stars: number, why: string): void;
  /** Game time: hour 0..24, today's and yesterday's day type, absolute game minutes. */
  clock(): { hour: number; today: DayType; yesterday: DayType; abs: number };
  voice(name: string, o?: { vol?: number; delay?: number }): number;
}

/** Trades with nobody behind the counter: the machine or the kiosk sells. */
const UNSTAFFED = new Set(['vending', 'mealkit']);
const GREET: Record<string, string[]> = {
  food: ['어서 오세요!', '어서 오세요, 뭐 드릴까요?', '네, 어서 오세요~'],
  cvs: ['어서 오세요~', '어서 오세요!'],
  pharmacy: ['어서 오세요. 어디가 불편하세요?', '네, 어서 오세요.'],
  fashion: ['어서 오세요~ 편하게 보세요.', '구경하세요, 다 입어 보셔도 돼요!'],
  beauty: ['어서 오세요~ 테스터 써 보셔도 돼요.', '어서 오세요!'],
  flower: ['어서 오세요. 선물하실 거예요?', '어서 오세요~'],
  misc: ['어서 오세요.', '네, 찾으시는 거 있으세요?'],
};
const THANKS: Record<string, string[]> = {
  food: ['감사합니다, 맛있게 드세요!', '맛있게 드세요~', '감사합니다!'],
  cvs: ['감사합니다~ 안녕히 가세요.', '봉투 필요하세요? 감사합니다!'],
  pharmacy: ['식후에 드세요. 감사합니다.', '감사합니다, 몸조리 잘하세요.'],
  fashion: ['잘 어울리실 거예요! 감사합니다~', '감사합니다, 또 오세요!'],
  beauty: ['감사합니다~ 샘플 하나 넣어 드렸어요.', '감사합니다!'],
  flower: ['예쁘게 쌌어요. 감사합니다!', '감사합니다~'],
  misc: ['감사합니다.', '감사합니다, 또 오세요.'],
};
const pick = <T>(a: T[]) => a[Math.floor(Math.random() * a.length)];
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** Jobs of each trade between customers: [job, weight]. */
const JOBS: Record<string, [Job, number][]> = {
  food: [['idle', 3], ['wipe', 3], ['phone', 2], ['face', 1]],
  cvs: [['idle', 2], ['wipe', 2], ['shelf', 3], ['phone', 2]],
  pharmacy: [['idle', 3], ['shelf', 3], ['wipe', 1], ['phone', 1]],
  fashion: [['idle', 2], ['shelf', 4], ['phone', 3]],
  beauty: [['idle', 2], ['shelf', 3], ['wipe', 1], ['phone', 2]],
  flower: [['idle', 2], ['shelf', 3], ['wipe', 2], ['phone', 1]],
  misc: [['idle', 3], ['phone', 3], ['shelf', 1], ['face', 1]],
};

export class Clerks {
  readonly list: Clerk[] = [];
  private shops: ShopInfo[] = [];
  private points: ShopPoint[] = [];
  private src: unknown = null;
  private px = 1e9;
  private py = 0;
  private pz = 1e9;
  private more = false;
  /** A station just taken: the clerks of open shops are already at work (nobody walks in at once). */
  private fresh = false;
  // Speech over their heads (same look as provoke.ts's).
  private layer: HTMLElement;
  private bubbles: { who: Clerk; el: HTMLElement; t: number; life: number }[] = [];
  private v3 = new THREE.Vector3();
  private q = new THREE.Quaternion();
  private m4 = new THREE.Matrix4();
  private s3 = new THREE.Vector3(1, 1, 1);
  private phones: THREE.InstancedMesh | null = null;
  private screens: THREE.InstancedMesh | null = null;
  /** A fight the player was picked into nearby (provoke.ts): where, and whether he hit back. */
  scene: { x: number; z: number; y: number; struck: boolean } | null = null;

  constructor(private d: ClerkDeps) {
    this.layer = document.createElement('div');
    this.layer.className = 'say-layer';
    d.hudEl.appendChild(this.layer);
    if (!document.getElementById('kta-clerk-css')) {
      const st = document.createElement('style');
      st.id = 'kta-clerk-css';
      st.textContent = '.say-clerk { background: #f2f6ee; color: #23401c; font-weight: 600; } .say-clerk.alarm { background: #ffe6d8; color: #6b230b; }';
      document.head.appendChild(st);
    }
  }

  /** Take the station's shops (call every frame: rebuilt only when the station's set changes). */
  sync(set: { points: ShopPoint[]; clerks: ShopClerk[]; list: ShopInfo[] }) {
    if (set === this.src) return;
    this.src = set;
    this.shops = set.list;
    this.points = set.points;
    this.list.length = 0;
    this.fresh = true;
    for (const c0 of set.clerks) {
      const c = c0 as Clerk;
      Object.assign(c, {
        duty: 'off', job: 'idle', jobT: 0, jobLen: 4, homeX: c.x, homeZ: c.z, homeYaw: c.yaw, faceYaw: c.yaw,
        path: [], hold: 0, why: '', greetT: 0, near: false, saidT: 0, bowT: 0, alarmT: 99, alarmN: 0, reportT: 0,
      } satisfies Partial<Clerk>);
      this.list.push(c);
    }
  }

  private shopOf(c: Clerk) {
    return this.shops[c.shop];
  }

  private week(shop: number) {
    const s = this.shops[shop];
    let h = 0;
    for (let i = 0; i < s.name.length; i++) h = (h * 31 + s.name.charCodeAt(i)) | 0;
    return hoursFor(hoursCat(s.trade, s.name), shop * 7919 + h);
  }

  /** The shop keeps its hours now (and the station is open). */
  hoursOpen(shop: number) {
    const s = this.shops[shop];
    if (!s) return false;
    const k = this.d.clock();
    if (!metroState(k.hour, k.today, k.yesterday).open) return false;
    if (s.trade === 'vending') return true;
    return isOpen(this.week(shop), k.hour, k.today, k.yesterday);
  }

  /** The clerk of a shop (null: an unstaffed one, or none placed). */
  clerkOf(shop: number) {
    return this.list.find((c) => c.shop === shop) ?? null;
  }

  /**
   * Can the player buy here now? `ok`, or why not (shut, nobody there, the clerk hurt). Staffed
   * shops need their clerk at work behind the counter.
   */
  serve(shop: number): { ok: boolean; why: string; staffed: boolean } {
    const s = this.shops[shop];
    if (!s) return { ok: false, why: '', staffed: false };
    const staffed = !UNSTAFFED.has(s.trade);
    const c = staffed ? this.clerkOf(shop) : null;
    if (c && c.hold > this.d.clock().abs && c.why) return { ok: false, why: c.why, staffed };
    if (!this.hoursOpen(shop)) return { ok: false, why: '영업시간이 아닙니다 · 셔터가 내려가 있습니다', staffed };
    if (!staffed) return { ok: true, why: '', staffed };
    if (!c) return { ok: false, why: '점원이 없습니다', staffed };
    if (c.duty === 'out') return { ok: false, why: c.dead ? '점원이 쓰러져 있습니다 · 영업 중단' : '점원이 겁에 질려 있습니다', staffed };
    if (c.duty !== 'work') return { ok: false, why: c.duty === 'arrive' ? '점원이 막 출근하는 중입니다' : '점원이 자리에 없습니다', staffed };
    return { ok: true, why: '', staffed };
  }

  /** The player bought something: a bow and a thank-you. */
  thank(shop: number) {
    const c = this.clerkOf(shop);
    if (!c || c.duty !== 'work') return;
    const s = this.shopOf(c);
    this.say(c, pick(THANKS[s.trade] ?? THANKS.misc));
    c.bowT = 1.6;
    c.act = { clip: 'bow', u: 0, w: 1, once: true };
  }

  /** Everyone the station walks (not the ones handed to victims.ts, not those off duty). */
  walkers(px: number, py: number, pz: number): ShopClerk[] {
    const out: ShopClerk[] = [];
    for (const c of this.list) {
      if (c.duty === 'off' || c.duty === 'out') continue;
      if (Math.abs(c.x - px) < 70 && Math.abs(c.z - pz) < 70 && Math.abs(c.y - py) < 12) out.push(c);
    }
    return out;
  }

  /** Clerks that can be struck or shot (at work, walking in or out). */
  get targets(): Clerk[] {
    return this.list.filter((c) => (c.duty === 'work' || c.duty === 'arrive' || c.duty === 'leave' || c.duty === 'flee') && Math.abs(c.x - this.px) < 60 && Math.abs(c.z - this.pz) < 60);
  }

  /** Struck or shot: from now on victims.ts has them (the same object). */
  release(c: Clerk) {
    c.duty = 'out';
    c.act = undefined;
    c.v = 0;
    const k = this.d.clock();
    c.hold = k.abs + 24 * 60;
    c.why = '점원이 다쳐서 영업을 중단했습니다';
  }

  owns(v: unknown): v is Clerk {
    return this.list.includes(v as Clerk);
  }

  /** Back on their feet and running (victims.ts let go of them underground): out of the station. */
  resume(v: Victim) {
    const c = v as unknown as Clerk;
    c.duty = 'flee';
    c.fall = 0;
    c.flinch = 0;
    c.cower = 0;
    c.down = false;
    c.act = undefined;
    c.prone = undefined;
    const s = this.shopOf(c);
    // Away along the hall, from the player.
    const tx = s.nz, tz = -s.nx;
    const side = (c.x - this.px) * tx + (c.z - this.pz) * tz >= 0 ? 1 : -1;
    // Out of the bay by its opening (not through the counter), then along the hall.
    const inBay = (c.x - s.x) * s.nx + (c.z - s.z) * s.nz > 0;
    c.path = [...(inBay ? [{ x: s.x + s.nx * 0.5, z: s.z + s.nz * 0.5 }, this.hallPoint(s, 0)] : []), { x: s.x - s.nx * 1.5 + tx * side * 30, z: s.z - s.nz * 1.5 + tz * side * 30 }];
    const k = this.d.clock();
    c.hold = Math.max(c.hold, k.abs + 150 + ((c.seed * 977) % 1) * 120);
    c.why = '점원이 도망가서 가게가 비었습니다';
  }

  /**
   * The player struck someone (level 1) or fired / set off a blast (level 2) at (x, y, z):
   * clerks who see it react. Gunfire sends those near under their counters or running.
   */
  alarm(x: number, z: number, y: number, level: 1 | 2) {
    for (const c of this.list) {
      if (c.duty !== 'work' && c.duty !== 'arrive' && c.duty !== 'leave') continue;
      if (Math.abs(c.y - y) > 3) continue;
      const dist = Math.hypot(c.x - x, c.z - z);
      if (dist > (level === 2 ? 30 : 16)) continue;
      const again = c.alarmT < 12;
      c.alarmT = 0;
      c.alarmN++;
      if (level === 2 || (again && dist < 7) || c.alarmN >= 3) {
        // Too close, or a gun: hide or run (victims.ts takes over).
        this.release(c);
        c.why = '점원이 겁에 질려 자리를 비웠습니다';
        const v = this.d.victims.adopt(c as unknown as Victim, true);
        this.d.victims.scare(v, x, z);
        // Behind a counter most duck down rather than run past the gun.
        if ((c.seed * 37.3) % 1 < 0.6) v.st = 'cower';
        if (dist < 22) this.call(c, level === 2 ? 3 : 2, level === 2 ? '총소리' : '폭행');
        this.say(c, level === 2 ? pick(['꺄악! 총이에요!', '엎드려요!', '살려 주세요!']) : pick(['그만해요! 경찰 불렀어요!', '사람 살려요!']), true);
        if (level === 2) this.d.voice(`ped_shot_${(c.seed * 13.7) % 1 < 0.5 ? 'm1' : 'f2'}_${Math.floor((c.seed * 7) % 4)}`, { vol: 0.7 });
      } else {
        // Seen from behind the counter: a shout and the phone to the ear.
        c.job = 'call';
        c.jobT = 0;
        c.jobLen = 6;
        c.faceYaw = Math.atan2(x - c.x, z - c.z);
        this.say(c, pick(['저기요! 그만하세요!', '지금 뭐 하시는 거예요!', '경찰 부를 거예요!']), true);
        this.call(c, 1, '폭행');
      }
    }
  }

  /** A 112 call from a clerk (once in a while: one call covers what they saw). */
  private call(c: Clerk, stars: number, what: string) {
    if (c.reportT > 0) return;
    c.reportT = 40;
    const s = this.shopOf(c);
    setTimeout(() => {
      this.say(c, `여보세요, 경찰이죠? ${s.station.replace(/역.*$/, '')}역 ${s.name || '가게'}인데요, ${what === '총소리' ? '총 쏘는 사람이 있어요!' : '사람을 때리고 있어요!'}`, true);
      this.d.report(stars, `${s.name || '역 상가'} 점원이 112에 신고`);
    }, 2200);
  }

  private say(c: Clerk, text: string, alarm = false) {
    if (Math.hypot(c.x - this.px, c.z - this.pz) > 30) return;
    for (const b of this.bubbles) if (b.who === c) b.life = Math.min(b.life, b.t + 0.05);
    const el = document.createElement('div');
    el.className = `say say-clerk${alarm ? ' alarm' : ''}`;
    el.textContent = text;
    this.layer.appendChild(el);
    this.bubbles.push({ who: c, el, t: 0, life: 2.6 + Math.min(2.5, text.length * 0.05) });
    if (this.bubbles.length > 6) this.bubbles.shift()!.el.remove();
    c.saidT = 0;
  }

  private pickJob(c: Clerk) {
    const s = this.shopOf(c);
    const jobs = JOBS[s.trade] ?? JOBS.misc;
    const total = jobs.reduce((a, j) => a + j[1], 0);
    let r = Math.random() * total;
    let job: Job = 'idle';
    for (const [j, w] of jobs) if ((r -= w) <= 0) {
      job = j;
      break;
    }
    c.job = job;
    c.jobT = 0;
    c.jobLen = job === 'phone' ? 8 + Math.random() * 10 : job === 'idle' ? 4 + Math.random() * 6 : 6 + Math.random() * 8;
    // The shelf behind them (cvs, pharmacy: across the counter is the customer), the rails at the side.
    c.faceYaw = c.homeYaw;
    if (job === 'shelf') c.faceYaw = c.homeYaw + (s.trade === 'cvs' || s.trade === 'pharmacy' ? Math.PI : s.trade === 'fashion' ? ((c.seed * 9.1) % 1 < 0.5 ? 1 : -1) * Math.PI * 0.5 : Math.PI * 0.75);
    if (job === 'face') c.faceYaw = c.homeYaw + (Math.random() - 0.5) * 1.6;
  }

  /** Out on the hall floor at the shop front, `k` m along the wall. */
  private hallPoint(s: ShopInfo, k: number): { x: number; z: number } {
    return { x: s.x - s.nx * 1.4 + s.nz * k, z: s.z - s.nz * 1.4 - s.nx * k };
  }

  private walk(c: Clerk, dt: number, speed: number) {
    const p = c.path[0];
    if (!p) {
      c.v = Math.max(0, c.v - dt * 4);
      return true;
    }
    const dx = p.x - c.x, dz = p.z - c.z, dd = Math.hypot(dx, dz);
    if (dd < 0.15) {
      c.path.shift();
      return c.path.length === 0;
    }
    c.v = Math.min(speed, c.v + dt * 3, dd * 3);
    const want = Math.atan2(dx, dz);
    c.yaw += Math.max(-6 * dt, Math.min(6 * dt, wrap(want - c.yaw)));
    const step = Math.min(dd, c.v * dt);
    c.x += Math.sin(c.yaw) * step;
    c.z += Math.cos(c.yaw) * step;
    return false;
  }

  update(dt: number, px: number, py: number, pz: number) {
    this.px = px;
    this.py = py;
    this.pz = pz;
    const k = this.d.clock();
    const victims = this.d.victims.list;
    let anyNear = false;
    const fresh = this.fresh;
    this.fresh = false;
    for (const c of this.list) {
      c.reportT = Math.max(0, c.reportT - dt);
      c.alarmT += dt;
      c.saidT += dt;
      if (c.alarmT > 30) c.alarmN = 0;
      const far = Math.abs(c.x - px) > 60 || Math.abs(c.z - pz) > 60 || Math.abs(c.y - py) > 12;
      if (c.duty === 'out') {
        // victims.ts has them; gone from its list: dead and cleared, or run off out of sight.
        if (!victims.includes(c as unknown as Victim)) {
          c.duty = 'off';
          c.why = c.dead ? '점원이 숨졌습니다 · 오늘은 영업하지 않습니다' : c.why;
          if (c.dead) c.hold = Math.max(c.hold, k.abs + 24 * 60);
        }
        continue;
      }
      const s = this.shopOf(c);
      const open = this.hoursOpen(c.shop) && c.hold <= k.abs;
      if (fresh) {
        if (open) this.reset(c, 'work');
        continue;
      }
      if (far) {
        // Out of sight: simply where the hours say.
        if (c.duty === 'flee') c.duty = 'off';
        if (open && c.duty !== 'work') this.reset(c, 'work');
        else if (!open && c.duty !== 'off') c.duty = 'off';
        continue;
      }
      anyNear = true;
      switch (c.duty) {
        case 'off':
          if (open) {
            // Coming in to open up: from a few metres down the hall.
            this.reset(c, 'arrive');
            const a = this.hallPoint(s, ((c.seed * 5.3) % 1 < 0.5 ? -1 : 1) * 14);
            c.x = a.x;
            c.z = a.z;
            const front = this.hallPoint(s, 0);
            c.path = [front, { x: s.x + s.nx * 0.6, z: s.z + s.nz * 0.6 }, { x: c.homeX, z: c.homeZ }];
          }
          break;
        case 'arrive':
          if (this.walk(c, dt, 1.25)) {
            c.duty = 'work';
            c.yaw = c.homeYaw;
            this.pickJob(c);
          }
          break;
        case 'leave':
          if (this.walk(c, dt, 1.3)) c.duty = 'off';
          break;
        case 'flee':
          if (this.walk(c, dt, 4.2)) c.duty = 'off';
          break;
        case 'work':
          if (!open) {
            // Closing time: lights off, out to the hall and home.
            c.duty = 'leave';
            c.act = undefined;
            const b = this.hallPoint(s, ((c.seed * 3.1) % 1 < 0.5 ? -1 : 1) * 16);
            c.path = [{ x: s.x + s.nx * 0.6, z: s.z + s.nz * 0.6 }, this.hallPoint(s, 0), b];
            break;
          }
          this.work(c, dt, s, px, py, pz);
          break;
      }
    }
    if (anyNear && !this.more && (py < -2 || level.place === 'aloft')) {
      this.more = true;
      void this.d.people.more();
    }
    // Bubbles age.
    for (let i = this.bubbles.length - 1; i >= 0; i--) {
      const b = this.bubbles[i];
      b.t += dt;
      if (b.t > b.life) {
        b.el.remove();
        this.bubbles.splice(i, 1);
      }
    }
  }

  private reset(c: Clerk, duty: Duty) {
    if (c.dead || c.hp !== undefined) {
      // A new person opens up after a death; the one who ran comes back as they were.
      if (c.dead) c.seed = (c.seed * 7.31 + 0.37) % 1;
      c.dead = undefined;
      c.hp = undefined;
      (c as Partial<Victim>).st = undefined;
      c.fall = undefined;
      c.flinch = c.cower = 0;
      c.down = false;
      c.limp = undefined;
      c.kind = undefined;
    }
    c.why = '';
    c.duty = duty;
    c.x = c.homeX;
    c.z = c.homeZ;
    c.yaw = c.homeYaw;
    c.v = 0;
    c.path = [];
    c.act = undefined;
    c.job = 'idle';
    c.jobT = 0;
  }

  private work(c: Clerk, dt: number, s: ShopInfo, px: number, py: number, pz: number) {
    c.jobT += dt;
    // Back to the spot (a job may have turned them).
    if (Math.hypot(c.x - c.homeX, c.z - c.homeZ) > 0.05) {
      c.x += (c.homeX - c.x) * Math.min(1, dt * 3);
      c.z += (c.homeZ - c.z) * Math.min(1, dt * 3);
    }
    c.v = 0;
    const dxp = px - c.x, dzp = pz - c.z, dp = Math.hypot(dxp, dzp);
    // The player in the shop or at its front, on this floor.
    const sx = px - s.x, sz = pz - s.z;
    const along = Math.abs(sx * s.nz - sz * s.nx), depth = sx * s.nx + sz * s.nz;
    const near = Math.abs(py - c.y) < 1.6 && along < s.w / 2 + 0.6 && depth > -1.8 && depth < s.d + 0.5 && dp < 6;
    c.greetT = Math.max(0, c.greetT - dt);
    if (near && !c.near && c.greetT <= 0 && c.job !== 'call') {
      c.greetT = 40;
      this.say(c, pick(GREET[s.trade] ?? GREET.misc));
      c.bowT = 1.6;
      c.act = { clip: 'bow', u: 0, w: 1, once: true };
    }
    c.near = near;
    // A fight someone else started nearby (provoke.ts): eyes on it, a word, a call if he hits back.
    const sc = this.scene;
    if (sc && Math.abs(sc.y - c.y) < 3 && Math.hypot(sc.x - c.x, sc.z - c.z) < 16 && c.job !== 'call') {
      if (c.job !== 'watch') {
        c.job = 'watch';
        c.jobT = 0;
        c.jobLen = 30;
        if (c.saidT > 6) this.say(c, pick(['아이고, 왜들 그러세요…', '저기요, 여기서 이러시면 안 돼요.', '어머, 저 어르신 왜 저러셔…']));
      }
      c.faceYaw = Math.atan2(sc.x - c.x, sc.z - c.z);
      if (sc.struck && c.reportT <= 0) {
        this.say(c, pick(['어머, 때렸어! 경찰 불러야겠다.', '저기요! 사람을 때리면 어떡해요!']), true);
        this.call(c, 2, '폭행');
      }
    } else if (c.job === 'watch') c.jobT = c.jobLen;

    // What the body does.
    let want = c.faceYaw;
    if (c.bowT > 0) {
      c.bowT -= dt;
      want = near ? Math.atan2(dxp, dzp) : c.homeYaw;
      c.act = { clip: 'bow', u: 1 - Math.max(0, c.bowT) / 1.6, w: 1, once: true };
      if (c.bowT <= 0) c.act = undefined;
    } else if (near && c.job !== 'call') {
      // Serving: turned to the customer, hands still.
      want = Math.atan2(dxp, dzp);
      c.act = undefined;
    } else {
      if (c.jobT > c.jobLen && c.job !== 'call') this.pickJob(c);
      if (c.job === 'call' && c.jobT > c.jobLen) this.pickJob(c);
      const ph = (c.jobT / 3 + c.seed) % 1;
      switch (c.job) {
        case 'wipe':
          c.act = { clip: 'wipe', u: ph, w: Math.min(1, c.jobT * 2, (c.jobLen - c.jobT) * 2) };
          break;
        case 'shelf':
          c.act = { clip: 'shelf', u: (c.jobT / 4 + c.seed) % 1, w: Math.min(1, c.jobT * 1.5, (c.jobLen - c.jobT) * 1.5) };
          break;
        case 'phone':
        case 'call': {
          // Raised (phoneup1), held (phone1), lowered at the end.
          const up = Math.min(1, c.jobT / 0.5), down = Math.min(1, Math.max(0, c.jobLen - c.jobT) / 0.5);
          c.act = up < 1 ? { clip: 'phoneup1', u: up, w: 1, once: true } : down < 1 ? { clip: 'phoneup1', u: down, w: 1, once: true } : { clip: 'phone1', u: (c.jobT / 4) % 1, w: 1 };
          break;
        }
        default:
          c.act = undefined;
      }
    }
    c.yaw += Math.max(-3 * dt, Math.min(3 * dt, wrap(want - c.yaw)));
  }

  /** Per rendered frame: speech bubbles and the phones in their hands. */
  draw(camera: THREE.Camera, w: number, h: number) {
    for (const b of this.bubbles) {
      const p = b.who;
      this.v3.set(p.x, p.y + 1.95 * p.scale, p.z).project(camera);
      const vis = this.v3.z < 1 && Math.abs(this.v3.x) < 1.1 && Math.abs(this.v3.y) < 1.1 && Math.hypot(p.x - camera.position.x, p.z - camera.position.z) < 40;
      b.el.style.display = vis ? '' : 'none';
      if (!vis) continue;
      b.el.style.transform = `translate(${((this.v3.x + 1) / 2) * w}px, ${((1 - this.v3.y) / 2) * h}px) translate(-50%, -100%)`;
      b.el.style.opacity = String(Math.min(1, (b.life - b.t) * 3, b.t * 6 + 0.1));
    }
    let np = 0;
    for (const c of this.list) {
      if (c.duty !== 'work' || (c.job !== 'phone' && c.job !== 'call') || Math.abs(c.x - camera.position.x) > 30 || Math.abs(c.z - camera.position.z) > 30) continue;
      if (!this.phones) this.makePhones();
      if (np >= 12 || !this.d.people.phoneOf(c, this.v3, this.q)) continue;
      this.m4.compose(this.v3, this.q, this.s3);
      this.phones!.setMatrixAt(np, this.m4);
      this.v3.add(new THREE.Vector3(0, 0, 0.0065).applyQuaternion(this.q));
      this.m4.compose(this.v3, this.q, this.s3);
      this.screens!.setMatrixAt(np, this.m4);
      np++;
    }
    if (this.phones && this.screens) {
      this.phones.count = this.screens.count = np;
      this.phones.instanceMatrix.needsUpdate = this.screens.instanceMatrix.needsUpdate = true;
    }
  }

  /** A phone: dark case with a camera bump texture, a lit screen with a chat app on it. */
  private makePhones() {
    const cv = document.createElement('canvas');
    cv.width = 64;
    cv.height = 128;
    const g = cv.getContext('2d')!;
    g.fillStyle = '#eef1f5';
    g.fillRect(0, 0, 64, 128);
    g.fillStyle = '#3b6fb0';
    g.fillRect(0, 0, 64, 14);
    for (let i = 0; i < 6; i++) {
      const me = i % 2 === 1;
      g.fillStyle = me ? '#f7e36a' : '#ffffff';
      g.fillRect(me ? 22 : 6, 20 + i * 17, 36, 11);
      g.fillStyle = '#9aa0a8';
      g.fillRect(me ? 26 : 10, 24 + i * 17, 24, 3);
    }
    const screen = new THREE.CanvasTexture(cv);
    screen.colorSpace = THREE.SRGBColorSpace;
    const cc = document.createElement('canvas');
    cc.width = cc.height = 32;
    const c2 = cc.getContext('2d')!;
    c2.fillStyle = '#23262c';
    c2.fillRect(0, 0, 32, 32);
    c2.fillStyle = '#121418';
    c2.fillRect(4, 3, 10, 10);
    c2.fillStyle = '#3a3e46';
    c2.beginPath();
    c2.arc(9, 8, 3, 0, 7);
    c2.fill();
    const caseTex = new THREE.CanvasTexture(cc);
    caseTex.colorSpace = THREE.SRGBColorSpace;
    this.phones = new THREE.InstancedMesh(new THREE.BoxGeometry(0.072, 0.148, 0.01), new THREE.MeshStandardMaterial({ map: caseTex, roughness: 0.35, metalness: 0.3 }), 12);
    this.screens = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.064, 0.134), new THREE.MeshBasicMaterial({ map: screen, toneMapped: false }), 12);
    for (const m of [this.phones, this.screens]) {
      m.count = 0;
      m.frustumCulled = false;
      this.d.scene.add(m);
    }
  }

  /** Debug: who works where and what they are doing. */
  state(px: number, pz: number, r = 40) {
    return this.list
      .filter((c) => Math.hypot(c.x - px, c.z - pz) < r)
      .map((c) => ({ shop: this.shops[c.shop]?.name, trade: this.shops[c.shop]?.trade, duty: c.duty, job: c.job, jobT: +c.jobT.toFixed(1), act: c.act?.clip, actW: c.act ? +c.act.w.toFixed(2) : 0, x: +c.x.toFixed(2), z: +c.z.toFixed(2), why: c.why, serve: this.serve(c.shop) }));
  }

  /** Shop points near (x, z) with their shop info. */
  pointNear(x: number, z: number, r: number): { p: ShopPoint; s: ShopInfo } | null {
    let best: ShopPoint | null = null, bd = r;
    for (const q of this.points) {
      const d = Math.hypot(q.x - x, q.z - z);
      if (d < bd) (bd = d), (best = q);
    }
    return best ? { p: best, s: this.shops[best.shop] } : null;
  }
}
