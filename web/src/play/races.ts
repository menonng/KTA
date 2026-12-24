// 야행: late-night races on real arterials (loaded with the other side activities, sidejobs.ts).
// The courses are drives along the game's own lanes (public/data/seoul.races.json, baked by
// tools/world/race_courses.mjs), 2.5-4.5 km. From 22:00 to 05:00 a light gate stands at each
// start: stop in it with a car, G enters the race (a fee, four rivals, prize money), R times the
// course alone. The rivals are cars of the game's own handling (play/handling.ts) steered along
// the course: they brake for bends, change lanes round the traffic and can be knocked about
// (Play.guests). The light gates are additive meshes, no lights: nothing recompiles.
import * as THREE from 'three';
import type { Game } from '../wasm/kta_wasm.js';
import type { Play } from './play';
import { level } from './level';
import { CAR_HALF, type CarInst, type Traffic } from '../render/traffic';
import { JobLine, glow, paint, toLocal, won, wrap } from './jobkit';
import { records } from './jobrecords';

export interface RaceDeps {
  game: Game;
  play: Play;
  scene: THREE.Scene;
  traffic: Traffic;
  hours: () => number;
  toast: (t: string, ms?: number) => void;
  /** A mark on the minimap (no route: the gates show the way). */
  mark: (p: { x: number; z: number } | null) => void;
}

/** Every number of the races in one place. */
export const RACE = {
  open: 22,
  close: 5,
  /** The entry fee, the winner's prize per metre, shares of it for second and third, a new best time. */
  fee: 20000,
  prize: 32,
  share: [1, 0.45, 0.25],
  record: 20000,
  rivals: 4,
  /** Metres between checkpoints, how far to the side a gate still counts. */
  gate: 320,
  wide: 13,
  /** A rival's top speed (m/s, by rank), sideways grip used in bends and braking (m/s2). */
  top: [25.5, 24, 22.8, 21.5],
  side: 5.2,
  brake: 4.6,
  /** From here a car draws the police's eye (km/h), and the chance per second at 40 km/h over. */
  loud: 95,
  notice: 0.035,
};

interface Course { id: string; name: string; loop: boolean; m: number; pts: number[] }
/** The course resampled every STEP metres: place, heading, bend (1/m), the speed the bends allow. */
interface Line { c: Course; n: number; x: Float32Array; /** the road's height: a bridge deck, a flyover */ y: Float32Array; z: Float32Array; yaw: Float32Array; k: Float32Array; gates: number[] }
type Rival = Play['guests'][number];
interface Runner { car: Rival; s: number; side: number; want: number; top: number; name: string; done: number; seenS: number; stillT: number }

const STEP = 4;
const NAMES = ['망원 번개', '합정 두꺼비', '연남 그림자', '공덕 막차', '신촌 야식', '문래 용접공'];
const COLORS = [0x9b1c22, 0x1f4e79, 0xd8d5cc, 0x2b2d31, 0x3f6b4a, 0xb8862b];
const TYPES = [0, 6, 1, 7, 0, 6];
const mmss = (t: number) => `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, '0')}`;

export class Races {
  courses: Line[] = [];
  state: 'idle' | 'grid' | 'race' | 'after' = 'idle';
  trial = false;
  cur: Line | null = null;
  t = 0;
  gate = 0;
  place = 1;
  runners: Runner[] = [];
  private s = 0;
  private hold: { x: number; z: number; yaw: number } | null = null;
  private outT = 0;
  private afterT = 0;
  private at: Line | null = null;
  private told = false;
  /** The player is at other work (a taxi shift): the starts say nothing. */
  quiet = false;
  private nearT = 0;
  private near: Line | null = null;
  private policeT = 0;
  private missed = false;
  private line = new JobLine();
  private hud: HTMLDivElement | null = null;
  private big: HTMLDivElement | null = null;
  private hudTxt = '';
  private arches: { group: THREE.Group; mats: THREE.MeshBasicMaterial[] }[] = [];
  private startArch: { group: THREE.Group; mats: THREE.MeshBasicMaterial[] } | null = null;
  private clock = 0;
  /** The last result (debug, the records page). */
  last: { id: string; t: number; place: number; prize: number; best: boolean; trial: boolean } | null = null;

  constructor(private d: RaceDeps, placed: (list: { x: number; z: number; name: string }[]) => void) {
    void fetch('data/seoul.races.json')
      .then((r) => (r.ok ? (r.json() as Promise<{ courses: Course[] }>) : { courses: [] }))
      .then((j) => {
        this.courses = j.courses.map((c) => resample(c, d.game)).filter((l) => this.onMap(l));
        placed(this.courses.map((l) => ({ x: l.x[0], z: l.z[0], name: l.c.name })));
      })
      .catch(() => undefined);
  }

  /** A course counts only where the loaded map has its road (the light test map holds a few tiles). */
  private onMap(l: Line) {
    let hit = 0;
    const tries = 6;
    for (let k = 0; k < tries; k++) {
      const i = Math.floor((k / tries) * l.n);
      if (this.d.traffic.lanes.some((L) => Math.abs(L.pts[0] - l.x[i]) < L.len + 12 && Math.abs(L.pts[1] - l.z[i]) < L.len + 12)) hit++;
    }
    return hit === tries;
  }

  open(h = this.d.hours()) {
    return h >= RACE.open || h < RACE.close;
  }

  get racing() {
    return this.state === 'grid' || this.state === 'race';
  }

  prize(l: Line) {
    return Math.round((l.c.m * RACE.prize) / 1000) * 1000;
  }

  // ------------------------------------------------------------------ in and out
  key(code: string): boolean {
    if (this.racing) {
      if (code === 'KeyG') {
        this.quit('기권했습니다');
        return true;
      }
      return this.state === 'grid' && code === 'KeyF';
    }
    if (!this.at || !this.usable() || !this.open()) return false;
    if (code === 'KeyG' || code === 'KeyR') {
      this.enter(this.at, code === 'KeyR');
      return true;
    }
    return false;
  }

  private usable() {
    const c = this.d.play.car;
    return !!c && c.t !== 5 && c.t !== 4 && c.t !== 12 && c.t !== 13 && !this.d.play.boarding && !c.under;
  }

  enter(l: Line, trial: boolean): boolean {
    const { play, traffic, toast } = this.d;
    const c = play.car;
    if (!c || this.racing) return false;
    if (play.stars > 0) {
      toast('경찰을 달고 온 차는 받아 주지 않습니다 · 수배를 푼 뒤에 오세요', 2600);
      return true;
    }
    if (!trial && play.money < RACE.fee) {
      toast(`참가비 ${won(RACE.fee)}이 모자랍니다 · R: 혼자 기록 재기`, 2600);
      return true;
    }
    this.cleanup();
    if (!trial) {
      play.money -= RACE.fee;
      play.events.push({ k: 'cash' });
    }
    this.cur = l;
    this.trial = trial;
    this.state = 'grid';
    this.t = 0;
    this.gate = 0;
    this.s = 0;
    this.place = trial ? 1 : RACE.rivals + 1;
    this.outT = 0;
    this.policeT = 6;
    this.missed = false;
    this.leaveStart();
    // The grid: the player on the line, the others ahead of him two by two.
    const put = (i: number, off: number): { x: number; z: number; yaw: number } => ({ x: l.x[i] + Math.cos(l.yaw[i]) * off, z: l.z[i] - Math.sin(l.yaw[i]) * off, yaw: l.yaw[i] });
    this.hold = put(0, 0);
    if (!trial) {
      const inner = this.d.game.ground_y(...pair(put(2, 3.2))) < 0.09 ? 3.2 : -3.2;
      for (let k = 0; k < RACE.rivals; k++) {
        const i = 2 + k, off = k % 2 ? 0 : inner, p = put(i, off);
        const car: Rival = { t: TYPES[(k + l.c.id.length) % TYPES.length], ...p, color: COLORS[(k + l.c.id.length) % COLORS.length], seed: (0.137 + k * 0.231 + l.c.m * 0.01) % 1, v: 0, steer: 0, stuck: 0, back: 0 };
        this.runners.push({ car, s: i * STEP, side: off, want: off, top: RACE.top[k], name: NAMES[(k + l.c.id.length) % NAMES.length], done: 0, seenS: 0, stillT: 0 });
        play.guests.push(car);
      }
    }
    // Whatever stands on the grid moves off.
    for (const o of [...traffic.cars]) {
      const [lx, lz] = toLocal(this.hold, o.x, o.z);
      if (Math.abs(lx) < 5.5 && lz > -9 && lz < 34) traffic.take(o);
    }
    Object.assign(c, this.hold, { v: 0, vx: 0, vz: 0, w: 0, steer: 0 });
    this.mark();
    this.showHud(true);
    return true;
  }

  private quit(why: string) {
    this.d.toast(why, 2400);
    this.finishUp();
  }

  private finishUp() {
    this.state = this.runners.length ? 'after' : 'idle';
    this.afterT = 0;
    this.d.mark(null);
    this.line.set(null);
    this.showHud(false);
    this.bigText('');
    for (const a of this.arches) a.group.visible = false;
    this.cur = this.runners.length ? this.cur : null;
  }

  private cleanup() {
    const gone = new Set<unknown>(this.runners.map((r) => r.car));
    this.d.play.guests = this.d.play.guests.filter((g) => !gone.has(g));
    this.runners = [];
  }

  private finish() {
    const l = this.cur!, { play } = this.d;
    const r = (records.race[l.c.id] ??= { best: 0, runs: 0, wins: 0, prize: 0 });
    const place = this.trial ? 1 : 1 + this.runners.filter((q) => q.done > 0).length;
    const best = r.best === 0 || this.t < r.best;
    let prize = this.trial ? 0 : Math.round((this.prize(l) * (RACE.share[place - 1] ?? 0)) / 1000) * 1000;
    // (the bonus for a new best time is for staked races, not for free runs alone)
    if (best && r.best > 0 && !this.trial) prize += RACE.record;
    r.runs++;
    if (!this.trial && place === 1) r.wins++;
    if (best) r.best = this.t;
    r.prize += prize;
    if (prize > 0) {
      play.money += prize;
      play.events.push({ k: 'cash' });
    }
    this.last = { id: l.c.id, t: this.t, place, prize, best, trial: this.trial };
    this.d.toast(`${l.c.name} · ${mmss(this.t)}${best ? ' · 최고 기록' : ` · 최고 ${mmss(r.best)}`}${this.trial ? '' : ` · ${place}위`}${prize ? ` · 상금 ${won(prize)}` : ''}`, 6000);
    this.finishUp();
    this.bigText(this.trial ? '도착' : `${place}위`, 2.5);
  }

  // ------------------------------------------------------------------ each frame
  update(dt: number, pv: ArrayLike<number>) {
    this.clock += dt;
    if (this.bigT > 0 && (this.bigT -= dt) <= 0) this.bigText('');
    if (this.state === 'idle') return this.idle(dt, pv);
    if (this.startArch && this.racing) this.startArch.group.visible = false;
    const { play } = this.d;
    const c = play.car;
    if (this.state === 'grid') {
      if (!c || play.state !== 'play') return this.quit('경주가 취소되었습니다');
      // Held on the line until the start.
      Object.assign(c, this.hold!, { v: 0, vx: 0, vz: 0, w: 0 });
      const n = 3 - Math.floor(this.t);
      if (n > 0) this.bigText(String(n));
      this.t += dt;
      this.showGates();
      this.renderHud();
      if (this.t >= 3) {
        this.state = 'race';
        this.t = 0;
        this.bigText('출발', 1);
      }
      return;
    }
    if (this.state === 'race') {
      this.t += dt;
      if (play.state !== 'play') this.finishUp();
      else if (!c) {
        this.outT += dt;
        this.line.set(`차로 돌아가세요 · ${Math.max(0, Math.ceil(12 - this.outT))}초`, true);
        if (this.outT > 12) {
          this.line.set(null);
          this.quit('차에서 내려 실격했습니다');
        }
      } else {
        if (this.outT > 0) this.line.set(null);
        this.outT = 0;
        this.race(dt, c);
      }
    } else {
      // Over: the others roll home, and are gone once out of sight.
      this.afterT += dt;
      const far = this.runners.every((r) => Math.hypot(r.car.x - pv[0], r.car.z - pv[2]) > 130);
      if (far || this.afterT > 75) {
        this.cleanup();
        this.state = 'idle';
        this.cur = null;
        return;
      }
      // The starts are open again meanwhile (a loop ends at its own).
      this.idle(dt, pv);
    }
    if (this.cur) for (const r of this.runners) this.drive(dt, r, this.cur);
  }

  private race(dt: number, c: CarInst & { v: number }) {
    const l = this.cur!;
    // Where along the course: the nearest sample near the last one (a shortcut jumps ahead only at gates).
    let bi = -1, bd = 60;
    const i0 = Math.floor(this.s / STEP);
    for (let i = Math.max(0, i0 - 12); i < Math.min(l.n, i0 + 60); i++) {
      const q = Math.hypot(l.x[i] - c.x, l.z[i] - c.z);
      if (q < bd) {
        bd = q;
        bi = i;
      }
    }
    if (bi >= 0) this.s = bi * STEP;
    const g = l.gates[this.gate];
    const [lx, lz] = toLocal({ x: l.x[g], z: l.z[g], yaw: l.yaw[g] }, c.x, c.z);
    if (Math.abs(lx) < RACE.wide && lz > -1 && lz < 18) {
      this.gate++;
      this.missed = false;
      if (this.gate >= l.gates.length) return this.finish();
      this.d.play.events.push({ k: 'cash' });
      this.mark();
    } else if (!this.missed && this.s > g * STEP + 45) {
      this.missed = true;
      this.d.toast('체크포인트를 지나쳤습니다 · 돌아가서 빛의 문을 지나세요', 2600);
    }
    // Never ahead of the gate still to be taken.
    const mine = Math.min(this.s, g * STEP);
    this.place = 1 + this.runners.filter((r) => r.done > 0 || r.s > mine).length;
    // Fast and loud through the night: sooner or later someone calls it in.
    this.policeT -= dt;
    const over = Math.abs(c.v) * 3.6 - RACE.loud;
    const { play } = this.d;
    if (over > 0 && this.policeT <= 0 && play.stars === 0 && Math.random() < dt * RACE.notice * Math.min(2, over / 40 + 0.25) * (1 + 0.4 * Math.min(5, play.watchers(c.x, c.z, 30)))) {
      this.policeT = 45;
      play.report(1, '심야 폭주 신고');
    }
    if (this.t > l.c.m / 5) return this.quit('제한 시간이 지났습니다');
    this.showGates();
    this.renderHud();
  }

  /** A rival: pure pursuit along the course, speed by the bends ahead, round whatever is in the way. */
  private drive(dt: number, r: Runner, l: Line) {
    const { play, traffic, game } = this.d;
    const c = r.car;
    if (c.burnt || c.sinkT !== undefined) {
      play.guests = play.guests.filter((g) => g !== c);
      this.runners = this.runners.filter((q) => q !== r);
      if (!play.wrecks.includes(c)) {
        (c as { wreckT?: number }).wreckT = 0;
        play.wrecks.push(c);
      }
      return;
    }
    // place on the line
    let bi = Math.floor(r.s / STEP), bd = 1e9;
    for (let i = Math.max(0, bi - 4), e = Math.min(l.n, bi + 14); i < e; i++) {
      const q = Math.hypot(l.x[i] - c.x, l.z[i] - c.z);
      if (q < bd) {
        bd = q;
        bi = i;
      }
    }
    const end = bi >= l.n - 2;
    r.s = bi * STEP;
    if (end && !r.done && this.state === 'race') r.done = this.t;
    const v = Math.max(0, c.v);
    const hx = Math.sin(l.yaw[bi]), hz = Math.cos(l.yaw[bi]);
    // a free lane: cars ahead in the way of the present one, then the ones beside it
    const blocked = (side: number): number => {
      let m = 99;
      const look = 14 + v * 1.7;
      const px = l.x[bi] + hz * side, pz = l.z[bi] - hx * side;
      const test = (o: { x: number; z: number; v?: number; t: number }) => {
        if ((o as unknown) === c) return;
        const dx = o.x - px, dz = o.z - pz, al = dx * hx + dz * hz, si = Math.abs(dx * hz - dz * hx);
        if (al > -4 && al < look && si < 1.1 + CAR_HALF[o.t][0]) m = Math.min(m, Math.max(0, al - CAR_HALF[o.t][1] - 2.4));
      };
      for (const o of traffic.cars) test(o);
      for (const q of this.runners) if (q !== r) test(q.car);
      if (play.car) test(play.car);
      for (const o of play.wrecks) test(o);
      return m;
    };
    const free = blocked(r.want);
    if (free < 10 + v * 1.1) {
      let bestS = r.want, bestM = free + 4;
      for (const off of [0, 3.2, -3.2, 6.4]) {
        if (off === r.want) continue;
        // on the carriageway there and a little further on
        const j = Math.min(l.n - 1, bi + 3 + Math.floor(v / STEP));
        const ok = [bi, j].every((i) => {
          const x = l.x[i] + Math.cos(l.yaw[i]) * off, z = l.z[i] - Math.sin(l.yaw[i]) * off;
          if (game.ground_y(x, z) > 0.09) return false;
          const q = game.resolve_circle(x, z, 1);
          return Math.abs(q[0] - Math.fround(x)) + Math.abs(q[1] - Math.fround(z)) < 0.01;
        });
        const m = ok ? blocked(off) - Math.abs(off) * 0.5 : -1;
        if (m > bestM) {
          bestM = m;
          bestS = off;
        }
      }
      r.want = bestS;
    } else if (r.want !== 0 && l.k[bi] < 0.004 && blocked(0) > 45) r.want = 0;
    r.side += Math.max(-dt * 3.4, Math.min(dt * 3.4, r.want - r.side));
    const ahead = Math.min(l.n - 1, bi + Math.max(2, Math.round((5 + v * 0.55) / STEP)));
    const tx = l.x[ahead] + Math.cos(l.yaw[ahead]) * r.side, tz = l.z[ahead] - Math.sin(l.yaw[ahead]) * r.side;
    const err = wrap(Math.atan2(tx - c.x, tz - c.z) - c.yaw);
    // The bends within braking distance.
    let vt = r.top * (this.state === 'race' ? this.band(r) : 0.45);
    for (let i = bi; i < Math.min(l.n, bi + 4 + Math.ceil((v * v) / (2 * RACE.brake) / STEP)); i++) {
      const vb = Math.sqrt(RACE.side / Math.max(l.k[i], 0.001));
      vt = Math.min(vt, Math.sqrt(vb * vb + 2 * RACE.brake * Math.max(0, (i - bi - 1) * STEP)));
    }
    const gap = blocked(r.want);
    if (gap < 60) vt = Math.min(vt, Math.sqrt(2 * RACE.brake * 1.2 * Math.max(0, gap - 1)) + this.paceAhead(c, hx, hz, r, l, bi));
    if (Math.abs(err) > 0.6) vt = Math.min(vt, 5);
    if (end) vt = 0;
    if (c.back > 0) {
      c.back -= dt;
      play.guestStep(c, dt, -1, -Math.sign(err), false);
    } else {
      const th = c.v < vt - 0.4 ? 1 : c.v > vt + 0.8 ? -1 : 0;
      play.guestStep(c, dt, end && c.v < 1 ? 0 : th, Math.max(-1, Math.min(1, err * 2.6)), end && Math.abs(c.v) < 3);
      r.stillT = !end && Math.abs(c.v) < 0.8 && vt > 2 ? r.stillT + dt : 0;
      if (r.stillT > 1.6) {
        r.stillT = 0;
        c.back = 1.2;
      }
    }
    // Hopelessly caught (a bus across the road): set down again further along, out of the player's sight.
    r.seenS = r.s > r.seenS + 3 ? r.s : r.seenS;
    r.car.stuck = r.s > r.seenS - 1 && Math.abs(c.v) > 2 ? 0 : r.car.stuck + dt;
    const p = play.car;
    if (r.car.stuck > 9 && this.state === 'race' && p && Math.hypot(p.x - c.x, p.z - c.z) > 90) {
      const j = Math.min(l.n - 3, bi + 8);
      Object.assign(c, { x: l.x[j], y: l.y[j], z: l.z[j], yaw: l.yaw[j], v: 6, vx: undefined, vz: undefined, w: 0, stuck: 0 });
      r.want = r.side = 0;
    }
  }

  /** Speed of the slowest thing just ahead in the rival's lane (to follow, not to stop behind). */
  private paceAhead(c: CarInst, hx: number, hz: number, r: Runner, l: Line, bi: number) {
    let v = 0, m = 99;
    const px = l.x[bi] + hz * r.want, pz = l.z[bi] - hx * r.want;
    for (const o of [...this.d.traffic.cars, ...this.runners.map((q) => q.car), ...(this.d.play.car ? [this.d.play.car] : [])]) {
      if (o === c) continue;
      const dx = o.x - px, dz = o.z - pz, al = dx * hx + dz * hz;
      if (al > 0 && al < m && Math.abs(dx * hz - dz * hx) < 2) {
        m = al;
        v = Math.max(0, (o as { v: number }).v * Math.cos(o.yaw - l.yaw[bi]));
      }
    }
    return v;
  }

  /** The field stays together a little: up to 7 % slower far ahead of the player, faster behind. */
  private band(r: Runner) {
    return 1 + Math.max(-0.07, Math.min(0.07, (this.s - r.s) / 1800));
  }

  // ------------------------------------------------------------------ the starts
  private idle(dt: number, pv: ArrayLike<number>) {
    if ((this.nearT -= dt) <= 0) {
      this.nearT = 0.5;
      this.near = null;
      let bd = 260;
      for (const l of this.courses) {
        const q = Math.hypot(l.x[0] - pv[0], l.z[0] - pv[2]);
        if (q < bd) {
          bd = q;
          this.near = l;
        }
      }
    }
    const l = this.near;
    if (!l || !level.same(pv[1], 0, 4) || this.quiet) {
      if (this.startArch) this.startArch.group.visible = false;
      if (this.at) this.leaveStart();
      return;
    }
    const open = this.open();
    const a = (this.startArch ??= this.makeArch('출발'));
    a.group.visible = true;
    a.group.position.set(l.x[0], 0, l.z[0]);
    a.group.rotation.y = l.yaw[0];
    for (const m of a.mats) m.opacity = (open ? 0.85 + 0.15 * Math.sin(this.clock * 3) : 0.16) * (m.userData.k as number);
    const [lx, lz] = toLocal({ x: l.x[0], z: l.z[0], yaw: l.yaw[0] }, pv[0], pv[2]);
    const inside = Math.abs(lx) < 9 && Math.abs(lz) < 9;
    if (!inside) {
      if (this.at) this.leaveStart();
      return;
    }
    if (this.at !== l) {
      this.at = l;
      this.told = false;
    }
    if (this.d.play.car && Math.abs(this.d.play.car.v) > 12) return;
    // (the result of the race just run is not talked over)
    if (this.state === 'after' && this.afterT < 6) this.told = true;
    const r = records.race[l.c.id];
    const head = `야행 · ${l.c.name} ${(l.c.m / 1000).toFixed(1)} km`;
    if (!open) {
      this.line.set(`${head} · 밤 ${RACE.open}시부터 새벽 ${RACE.close}시까지 엽니다`);
      if (!this.told) this.d.toast(`밤 ${RACE.open}시에 문을 엽니다 · 지금은 출발할 수 없습니다`, 2600);
    } else if (!this.usable()) this.line.set(`${head} · 승용차나 오토바이를 타고 오세요`);
    else {
      this.line.set(`${head}${r?.best ? ` · 최고 ${mmss(r.best)}` : ''} · G: 참가 (${won(RACE.fee)}) · R: 혼자 기록 재기`);
      if (!this.told) this.d.toast(`1등 상금 ${won(this.prize(l))} · 상대 ${RACE.rivals}명`, 3000);
    }
    this.told = true;
  }

  private leaveStart() {
    this.at = null;
    this.line.set(null);
  }

  // ------------------------------------------------------------------ what is shown
  private mark() {
    const l = this.cur!, i = l.gates[Math.min(this.gate, l.gates.length - 1)];
    this.d.mark({ x: l.x[i], z: l.z[i] });
  }

  private showGates() {
    const l = this.cur!;
    for (let k = 0; k < 2; k++) {
      const a = (this.arches[k] ??= this.makeArch(''));
      const gi = this.gate + k;
      const on = gi < l.gates.length;
      a.group.visible = on;
      if (!on) continue;
      const i = l.gates[gi];
      a.group.position.set(l.x[i], l.y[i], l.z[i]);
      a.group.rotation.y = l.yaw[i];
      const last = gi === l.gates.length - 1;
      for (const m of a.mats) {
        m.opacity = (k ? 0.3 : 0.88 + 0.12 * Math.sin(this.clock * 6)) * (m.userData.k as number);
        if (last) m.color.setRGB(0.75, 1, 0.82);
        else m.color.setRGB(1, 1, 1);
      }
    }
  }

  /** Two posts of light, a band of chevrons between them overhead, their shine on the road. */
  private makeArch(word: string) {
    const post = paint(64, 256, (g) => {
      const v = g.createLinearGradient(0, 0, 0, 256);
      v.addColorStop(0, 'rgba(190,226,255,0)');
      v.addColorStop(0.35, 'rgba(190,226,255,0.55)');
      v.addColorStop(1, 'rgba(226,242,255,1)');
      g.fillStyle = v;
      g.fillRect(26, 0, 12, 256);
      const h = g.createLinearGradient(0, 0, 64, 0);
      h.addColorStop(0, 'rgba(120,180,255,0)');
      h.addColorStop(0.5, 'rgba(120,180,255,0.42)');
      h.addColorStop(1, 'rgba(120,180,255,0)');
      g.fillStyle = h;
      g.fillRect(0, 40, 64, 216);
      g.fillStyle = 'rgba(255,255,255,0.5)';
      for (let y = 24; y < 256; y += 24) g.fillRect(22, y, 20, 3);
    });
    const band = paint(1024, 128, (g) => {
      const v = g.createLinearGradient(0, 0, 0, 128);
      v.addColorStop(0, 'rgba(110,170,250,0.05)');
      v.addColorStop(0.5, 'rgba(110,170,250,0.28)');
      v.addColorStop(1, 'rgba(110,170,250,0.05)');
      g.fillStyle = v;
      g.fillRect(0, 0, 1024, 128);
      g.strokeStyle = 'rgba(228,242,255,0.95)';
      g.lineWidth = 9;
      g.lineJoin = 'miter';
      for (let k = 0; k < 16; k++) {
        const x = 32 + k * 64;
        if (word && x > 372 && x < 652) continue;
        g.beginPath();
        g.moveTo(x - 17, 82);
        g.lineTo(x, 46);
        g.lineTo(x + 17, 82);
        g.stroke();
      }
      g.fillStyle = 'rgba(200,226,255,0.9)';
      g.fillRect(0, 6, 1024, 4);
      g.fillRect(0, 118, 1024, 4);
      if (word) {
        g.font = '700 84px Pretendard, sans-serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillStyle = 'rgba(245,250,255,1)';
        g.fillText(word, 512, 68);
      }
    });
    const floor = paint(512, 128, (g) => {
      const r = g.createRadialGradient(256, 64, 6, 256, 64, 250);
      r.addColorStop(0, 'rgba(150,196,255,0.5)');
      r.addColorStop(1, 'rgba(150,196,255,0)');
      g.fillStyle = r;
      g.fillRect(0, 0, 512, 128);
      g.fillStyle = 'rgba(228,242,255,0.85)';
      for (let x = 6; x < 512; x += 32) g.fillRect(x, 60, 18, 8);
    });
    const mats = [glow(post, 1), glow(band, 1), glow(floor, 1)];
    mats[0].userData.k = 0.95;
    mats[1].userData.k = 0.9;
    mats[2].userData.k = 0.55;
    const group = new THREE.Group();
    group.name = 'surface:racegate';
    const W = 7.4, H = 5.6;
    for (const sx of [-1, 1]) {
      // crossed cards, so a post has width from every side
      for (const a of [0, Math.PI / 2]) {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(1.1, H + 1.4), mats[0]);
        m.position.set(sx * W, (H + 1.4) / 2, 0);
        m.rotation.y = a;
        group.add(m);
      }
    }
    // (front face against the way of travel, so its words read right to who comes)
    const b = new THREE.Mesh(new THREE.PlaneGeometry(W * 2, 1.75), mats[1]);
    b.position.y = H;
    b.rotation.y = Math.PI;
    const f = new THREE.Mesh(new THREE.PlaneGeometry(W * 2, 3.4).rotateX(-Math.PI / 2), mats[2]);
    f.position.y = 0.05;
    group.add(b, f);
    group.visible = false;
    this.d.scene.add(group);
    return { group, mats };
  }

  private bigT = 0;
  private bigText(t: string, secs = 0) {
    if (!t && !this.big) return;
    if (!this.big) {
      this.big = document.createElement('div');
      this.big.style.cssText = 'position:absolute;left:50%;top:32%;transform:translate(-50%,-50%);font:800 92px/1 Pretendard,sans-serif;color:#f3f7ff;text-shadow:0 0 26px rgba(120,176,255,0.75),0 2px 6px rgba(0,0,0,0.6);pointer-events:none;z-index:7';
      (document.getElementById('hud') ?? document.body).appendChild(this.big);
    }
    if (this.big.textContent !== t) this.big.textContent = t;
    this.big.style.display = t ? 'block' : 'none';
    this.bigT = secs;
  }

  private showHud(on: boolean) {
    if (on && !this.hud) {
      this.hud = document.createElement('div');
      this.hud.style.cssText = 'position:absolute;right:18px;top:168px;padding:9px 14px;background:rgba(12,16,24,0.86);border:1px solid #3d4a60;border-radius:6px;color:#dfe7f3;font:600 12px/1.4 Pretendard,sans-serif;pointer-events:none;z-index:6;min-width:172px;font-variant-numeric:tabular-nums';
      (document.getElementById('hud') ?? document.body).appendChild(this.hud);
    }
    if (this.hud) this.hud.style.display = on ? 'block' : 'none';
  }

  private renderHud() {
    const l = this.cur!, r = records.race[l.c.id];
    const t = this.state === 'grid' ? 0 : this.t;
    const s =
      `<div style="color:#9fb0c8">${l.c.name}${this.trial ? ' · 기록 재기' : ''}</div>` +
      `<div style="display:flex;justify-content:space-between;align-items:baseline;gap:14px">${this.trial ? '' : `<span style="font-size:26px;color:#f3f7ff">${this.place}<small style="font-size:14px;color:#9fb0c8">/${this.runners.length + 1}위</small></span>`}<span style="font-size:20px">${mmss(t)}</span></div>` +
      `<div style="color:#9fb0c8">문 ${this.gate}/${l.gates.length}${r?.best ? ` · 최고 ${mmss(r.best)}` : ''} · G: 기권</div>`;
    if (s !== this.hudTxt) this.hud!.innerHTML = this.hudTxt = s;
  }

  report() {
    const c = this.d.play.car;
    return {
      state: this.state, open: this.open(), at: this.at?.c.id ?? null, near: this.near?.c.id ?? null, cur: this.cur?.c.id ?? null,
      t: +this.t.toFixed(2), s: this.s, gate: this.gate, gates: this.cur?.gates.length ?? 0, place: this.place, last: this.last, line: this.line.text,
      v: c ? +c.v.toFixed(1) : null,
      runners: this.runners.map((r) => ({ name: r.name, s: r.s, v: +r.car.v.toFixed(1), side: +r.side.toFixed(1), done: +r.done.toFixed(1), x: +r.car.x.toFixed(1), z: +r.car.z.toFixed(1), y: +(r.car.y ?? 0).toFixed(2), dmg: !!r.car.dmg })),
      courses: this.courses.map((q) => ({ id: q.c.id, m: q.c.m, x: q.x[0], z: q.z[0], yaw: q.yaw[0], gates: q.gates.length })),
    };
  }
}

const pair = (p: { x: number; z: number }): [number, number] => [p.x, p.z];

function resample(c: Course, game: Game): Line {
  const p = c.pts;
  const cum = [0];
  for (let i = 2; i < p.length; i += 2) cum.push(cum[cum.length - 1] + Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]));
  const total = cum[cum.length - 1], n = Math.floor(total / STEP) + 1;
  const rx = new Float32Array(n), rz = new Float32Array(n);
  for (let i = 0, k = 0; i < n; i++) {
    const s = i * STEP;
    while (k < cum.length - 2 && cum[k + 1] < s) k++;
    const u = (s - cum[k]) / Math.max(1e-6, cum[k + 1] - cum[k]);
    rx[i] = p[2 * k] + (p[2 * k + 2] - p[2 * k]) * u;
    rz[i] = p[2 * k + 1] + (p[2 * k + 3] - p[2 * k + 1]) * u;
  }
  // The corners rounded over 16 m, as a car takes them.
  const x = new Float32Array(n), z = new Float32Array(n), W = [1, 2, 3, 2, 1];
  for (let i = 0; i < n; i++) {
    let sx = 0, sz = 0, w = 0;
    for (let k = -2; k <= 2; k++) {
      const j = i + k;
      if (j < 0 || j >= n) continue;
      sx += rx[j] * W[k + 2];
      sz += rz[j] * W[k + 2];
      w += W[k + 2];
    }
    x[i] = i === 0 || i === n - 1 ? rx[i] : sx / w;
    z[i] = i === 0 || i === n - 1 ? rz[i] : sz / w;
  }
  const yaw = new Float32Array(n), k = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1);
    yaw[i] = Math.atan2(x[b] - x[a], z[b] - z[a]);
  }
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1);
    k[i] = Math.abs(wrap(yaw[b] - yaw[a])) / ((b - a) * STEP);
  }
  // Up onto the bridges with the road, step by step (one place can have a street and a deck over it).
  const y = new Float32Array(n);
  for (let i = 1; i < n; i++) {
    const h = game.level_y(x[i], z[i], y[i - 1], 1);
    y[i] = Number.isNaN(h) ? 0 : h;
  }
  // Gates evenly along it, the last at the end; each on the straightest bit near its place.
  const gates: number[] = [], ng = Math.max(4, Math.round(total / RACE.gate));
  for (let q = 1; q < ng; q++) {
    const m = Math.round((q / ng) * (n - 1));
    let best = m;
    for (let j = m - 12; j <= m + 12; j++) if (k[j] + Math.abs(j - m) * 0.0004 < k[best] + Math.abs(best - m) * 0.0004) best = j;
    gates.push(best);
  }
  gates.push(n - 2);
  return { c, n, x, y, z, yaw, k, gates };
}
