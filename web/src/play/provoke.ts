// Provocations: now and then somebody else starts it. Seoul's own versions of the street scene
// where the protagonist is the one being hit, nobody cares, and the moment he hits back the whole
// street (and the police) turn on him:
//
//   elder   the player barges into, or stands in the way of, an elderly pedestrian: a scolding
//           (경로사상 — "어디 어른 앞을!"), then umbrella / cane jabs
//   seat    on a subway ride the player sits (or stands) at the 노약자석 (priority seats): an
//           elderly passenger comes over, scolds and jabs
//   drunk   late at night near a night-life street, a drunk middle-aged man picks a fight
//
// Nobody is picked or treated differently for how they look: who starts it is chosen only by age
// group (elders), sex and age (the drunk 아저씨) and the situation; bystanders and police react
// to what happened, never to who it happened to.
//
// While the other one hits the player it is not a crime: no wanted level, passers-by walk on, a
// few stop and film it on their phones. The blows are small and comic (no or little damage, a
// stagger), the aggressor gives up when ignored, and walking away always works.
//
// If the player hits back (any damage to the aggressor: fist, gun, car, blast), the aggressor is
// the victim: witnesses shout and step in to grab or shove, someone calls 112 and the wanted level
// starts at once with the police coming faster than usual (the existing wanted / police / crowd
// panic systems in play.ts). Caught afterwards, the arrest screen reads 쌍방폭행 (both charged;
// being hit first counts for nothing, as it so often does in Korea). If anyone filmed it, a little
// later the clip turns up on the phone — and it starts right at the player's punch.
import * as THREE from 'three';
import type { Play } from './play';
import type { People, Walker } from '../render/humans';
import type { Victim } from './victims';

export type ProvokeKind = 'elder' | 'seat' | 'drunk';

/** The train car the player rides in, in world terms (null when not riding). */
export interface TrainInfo {
  /** Car centre and floor (world), half width and half length (m). */
  cx: number;
  cz: number;
  y: number;
  hw: number;
  hl: number;
  /** Where the player sits: a priority seat (true), an ordinary one (false), standing (null). */
  seat: boolean | null;
  /** Standing in front of the priority benches at one end of the car. */
  standPriority: boolean;
  /** Line name for the news ('2호선'), and where the train is on the map (for the police). */
  line: string;
  map: { x: number; z: number } | null;
}

/** A clip that went round the internet (the phone app shows it). */
export interface ViralClip {
  title: string;
  place: string;
  kind: ProvokeKind;
  views: number;
  /** A still of the moment the player struck (a JPEG data URL), when one could be taken. */
  snap: string | null;
  /** Game time it happened ('23:14'). */
  at: string;
}

export interface ProvokeDeps {
  game: {
    underground(): boolean;
    scare_pedestrians(x: number, z: number, r: number, secs: number): number;
    ground_y(x: number, z: number): number;
    resolve_circle(x: number, z: number, r: number): Float32Array | number[];
  };
  play: Play;
  people: People;
  scene: THREE.Scene;
  /** Where speech bubbles go (the HUD layer). */
  hudEl: HTMLElement;
  /** Plays one named voice take (see voice.ts clip); returns its length, 0 when not loaded. */
  voice(name: string, o?: { vol?: number; delay?: number; pan?: number }): number;
  /** How the news names a place ('홍대입구역', '연남동'). */
  place(x: number, z: number): string;
  /** Game hour 0..24. */
  hours(): number;
  /** Near a night-life street (bars, clubs): where drunks are about at night. */
  nightlife(x: number, z: number): boolean;
  /** The train car while riding, else null. */
  train(): TrainInfo | null;
  /** Deliver a viral clip (phone notification and the app's feed). */
  viral(c: ViralClip): void;
  /** The fellow passengers of the train car (sim/metro.ts Ride), while riding. */
  passengers: Passengers;
}

/** A fellow passenger handed over from the car (world position). */
export interface Passenger {
  x: number;
  z: number;
  yaw: number;
  seed: number;
  /** The seat they got up from (-1: they were standing). */
  seat: number;
  look: { kind: number; scale: number; shade: number };
}

export interface Passengers {
  /**
   * Take the passenger nearest along the car to `z` (world), at most `maxD` m from it, whose body
   * `ok` accepts: standing ones first, then seated. They are no longer the car's to draw.
   */
  take(ok: (kind: number) => boolean, z: number, maxD: number): Passenger | null;
  /** Give one back: they walk to `seat` if it is still free, else stand where they are. */
  give(x: number, z: number, yaw: number, seed: number, seat: number): void;
  /** Keep a point clear of the standing passengers (world): the point pushed out of them. */
  clear(x: number, z: number): [number, number];
  /** The body the car draws a passenger with this seed in (people.riderLook). */
  look(seed: number): { kind: number; scale: number; shade: number } | null;
}

/** A bystander's phone: raised, held up filming, lowered (to walk, or when it is over). */
interface Film {
  v: Victim;
  /** Filming one-handed (right hand) rather than with both. */
  one: boolean;
  s: 'still' | 'up' | 'hold' | 'down' | 'walk';
  /** How far up the phone is (0 at the side, 1 held up), and the pose's weight over the stance. */
  p: number;
  w: number;
  /** Seconds into the hold (the drift loop). */
  t: number;
  /** A spot to walk to first, phone down (passengers coming from further down the car). */
  go: { x: number; z: number } | null;
}

type Phase = 'come' | 'scold' | 'jab' | 'leave' | 'struck';

interface Helper {
  v: Victim;
  t: number;
  /** Seconds before the next grab or shove. */
  cd: number;
  /** The shove in progress (s into it, -1 none). */
  push: number;
  done: boolean;
}

interface Incident {
  kind: ProvokeKind;
  agg: Victim;
  /** Carries an umbrella or a walking stick to jab with. */
  stick: boolean;
  phase: Phase;
  t: number;
  total: number;
  jabT: number;
  /** Swing in progress: seconds into it (-1 none), and whether it has landed. */
  swing: number;
  landed: boolean;
  jabs: number;
  away: number;
  lineT: number;
  filmers: Victim[];
  helpers: Helper[];
  /** Walkers made up for the train car (dropped when the ride ends). */
  extras: Victim[];
  filmed: boolean;
  /** Where it happened, as the news would put it. */
  place: string;
  under: boolean;
  /** 112 call and its follow-up lines, seconds after the blow. */
  callT: number;
  called: number;
  /** Started by the debug hook: bystanders are fetched from further away (a thin test crowd). */
  forced?: boolean;
}

// ------------------------------------------------------------------ lines (spoken and shown)
/** A line over someone's head, and its recorded take: voice group and index in tools/voice/lines.json. */
interface Line {
  say: string;
  g: string;
  n: number;
}
const V = (g: string, say: string[], from = 0): Line[] => say.map((t, i) => ({ say: t, g, n: from + i }));
const L = {
  elderScold: V('old_scold', ['어허! 눈을 어디다 두고 다녀!', '요즘 젊은 것들은 어른을 몰라봐!', '사과를 해야지, 사과를!']),
  elderJab: V('old_jab', ['이 녀석이!', '버릇없는 놈 같으니!']),
  elderQuit: V('old_quit', ['에잉, 말세야 말세.', '어이구, 내가 참는다.']),
  seatScold: V('seat_scold', ['젊은 사람이 노약자석에 앉아 있어?', '거기 노약자석이야! 일어나!']),
  seatStand: V('seat_scold', ['노약자석 앞을 떡 막고 서서는!'], 2),
  seatYield: V('seat_yield', ['진작 그럴 것이지.']),
  drunkPick: V('drunk', ['어이, 뭘 봐?', '너 지금 나 쳤냐?', '내가 누군 줄 알아? 어?']),
  drunkJab: V('drunk', ['어쭈?', '한 판 붙어?'], 3),
  drunkQuit: V('drunk', ['에이, 재미없네… 2차 가자!', '딸꾹… 오늘은 봐준다.'], 5),
  aggHitElder: V('old_hurt', ['아이고, 사람 죽네!', '아이고, 허리야!']),
  aggHitDrunk: V('drunk', ['어? 쳤어? 지금 쳤지?!', '폭행이야, 폭행!'], 7),
  witElder: V('wit_elder', ['어디 어르신한테!', '노인을 때려요? 미쳤어요?']),
  witDrunk: V('wit_drunk', ['왜 사람을 때려요!']),
  grab: V('grab', ['어딜 도망가!', '경찰 올 때까지 못 가요!']),
  shove: V('grab', ['가만히 있어요!', '이 사람 잡아!'], 2),
  filmStart: V('film_start', ['어, 저거 뭐야?', '찍어 찍어.']),
  filmAfter: V('film_after', ['다 찍었어요!', '방금 때리는 거 다 찍혔어요!']),
  heroJabbed: V('hero_jabbed', ['아, 왜 이러세요!', '아니, 잠깐만요!', '제가 뭘 했다고요!']),
};
/** Which recorded voice a man or a woman speaks a group's lines in (the voices of lines.json). */
const VOICES: Record<string, { m: string; f: string }> = {
  wit_elder: { m: 'm1', f: 'f2' },
  wit_drunk: { m: 'm3', f: 'f4' },
  grab: { m: 'm3', f: 'f4' },
  call112: { m: 'm1', f: 'f2' },
  film_start: { m: 'm1', f: 'f2' },
  film_after: { m: 'm1', f: 'f2' },
};

/** Voice takes whose words match a line (see tools/voice/lines.json: group_voice_index). */
const SEIZE = { m: 'ped_snatch_m5_2', f: 'ped_snatch_f3_2' } as const; // "저 사람 잡아요!"
const CALL_COPS = { m: ['ped_shot_m1_3', 'ped_shot_m3_3'], f: ['ped_shot_f2_3', 'ped_shot_f4_3'] } as const; // "경찰 불러요!"
const HERO_OUCH: [string, string][] = [['hero_hit_hero_1', '으아, 아파라.'], ['hero_hit_hero_2', '아, 씨, 허리야.']];

const pickOf = <T>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)];
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** Seconds between incidents (after one ends), and before the first. */
const COOLDOWN = 200;
const FIRST = 75;

/** Something a line can be said from: a walker, or a spot in the crowd. */
type Spot = { x: number; y: number; z: number; scale: number };

interface Bubble {
  who: Spot | null;
  text: string;
  t: number;
  life: number;
  el: HTMLDivElement;
  tone: string;
}

export class Provocations {
  cur: Incident | null = null;
  /** Seconds before another incident may start. */
  private cool = FIRST;
  /** Crowd pedestrians already given their one chance (each person rolls once). */
  private tried = new Set<number>();
  private checkT = 0;
  private filmT = 0;
  /** Seated / standing at the priority seats this ride (s), and whether this ride already had one. */
  private seatT = 0;
  private rideUsed = false;
  /** A clip on its way to going viral: seconds left. */
  private pending: { at: number; c: ViralClip } | null = null;
  /** Take a still of the next rendered frame (main reads it after drawing). */
  wantSnap = false;
  private snap: string | null = null;
  private bubbles: Bubble[] = [];
  private layer: HTMLDivElement;
  private phones: THREE.InstancedMesh;
  private screens: THREE.InstancedMesh;
  private sticks: THREE.InstancedMesh;
  private m4 = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  private v3 = new THREE.Vector3();
  private v4 = new THREE.Vector3();
  private s3 = new THREE.Vector3(1, 1, 1);
  private up = new THREE.Vector3(0, 1, 0);
  private pv = new Float32Array(6);
  private clock = 0;
  /** Filmers' phones, and those still being lowered after they were let go. */
  private film = new Map<Victim, Film>();
  private lowering: { st: Film; c: Incident }[] = [];
  /** Passengers taken from the car: the seat they got up from (-1: standing, or from the next car). */
  private from = new Map<Victim, number>();
  /** Passengers getting up from their seat: seconds into it, from and to (x across the car). */
  private rise = new Map<Victim, { t: number; x0: number; x1: number }>();
  /** Finished incidents, for the debug hook. */
  log: { kind: ProvokeKind; struck: boolean; filmed: boolean; place: string }[] = [];

  constructor(private d: ProvokeDeps) {
    this.layer = document.createElement('div');
    this.layer.className = 'say-layer';
    d.hudEl.appendChild(this.layer);
    // Phones held up to film: a dark slab and its lit screen facing the one filming.
    this.phones = new THREE.InstancedMesh(new THREE.BoxGeometry(0.075, 0.15, 0.012), new THREE.MeshStandardMaterial({ color: 0x1b1d22, roughness: 0.35, metalness: 0.4 }), 8);
    this.screens = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.066, 0.135), new THREE.MeshBasicMaterial({ color: 0xbfd8ff, toneMapped: false }), 8);
    // Umbrella / walking stick.
    this.sticks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.012, 0.012, 1, 6).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: 0x2a2622, roughness: 0.6 }), 2);
    for (const m of [this.phones, this.screens, this.sticks]) {
      m.count = 0;
      m.frustumCulled = false;
      d.scene.add(m);
    }
  }

  get active() {
    return this.cur !== null;
  }

  // ------------------------------------------------------------------ triggers
  /** Look for a believable reason for someone to start it (rare: see the rolls below). */
  private look(dt: number, cv: Float32Array, crowdY: Float32Array) {
    const { play, people } = this.d;
    const px = this.pv[0], py = this.pv[1], pz = this.pv[2], speed = this.pv[4];
    const train = this.d.train();
    if (!train) {
      this.seatT = 0;
      this.rideUsed = false;
    }
    if (this.cool > 0 || play.state !== 'play' || play.driving || play.boarding || play.stars > 0 || play.stunT > 0 || (play.sheltered && !train)) return;
    if (train) {
      // 노약자석: sitting there for a while (or standing in front of it) during a ride.
      if (this.rideUsed) return;
      const there = train.seat === true || (train.seat === null && train.standPriority);
      this.seatT = there ? this.seatT + dt : 0;
      this.checkT -= dt;
      if (this.seatT > 15 && this.checkT <= 0) {
        this.checkT = 5;
        if (Math.random() < (train.seat ? 0.2 : 0.06)) {
          this.rideUsed = true;
          this.start('seat');
        }
      }
      return;
    }
    if (py < -1 || this.d.game.underground()) return;
    const night = this.d.hours() >= 21 || this.d.hours() < 4;
    const drunkHere = night && this.d.nightlife(px, pz);
    for (let i = 0, k = 0; k < cv.length; i++, k += 4) {
      const dx = cv[k] - px, dz = cv[k + 1] - pz;
      if (Math.abs(dx) > 2.6 || Math.abs(dz) > 2.6 || !(cv[k] < 1e5)) continue;
      if (Math.abs((crowdY[i] ?? py) - py) > 1.2 || this.tried.has(i) || play.victims.of(i) || people.sitW[i] > 0) continue;
      const dd = Math.hypot(dx, dz);
      const p = people.profileOf(i);
      const elderly = p.style === 'old' || p.age === '70up';
      if (elderly && dd < 0.9) {
        // Barged into (running hurts most) or stood squarely in their way.
        this.tried.add(i);
        const towards = Math.sin(cv[k + 2]) * -dx + Math.cos(cv[k + 2]) * -dz > 0.6 * dd;
        const chance = speed > 3 ? 0.25 : speed > 1 ? 0.08 : towards ? 0.06 : 0;
        if (Math.random() < chance) return this.start('elder', i, cv, crowdY);
      } else if (drunkHere && p.sex === 'm' && (p.age === '40s' || p.age === '50s') && p.style !== 'child' && dd < 2.4) {
        this.tried.add(i);
        if (Math.random() < 0.02) return this.start('drunk', i, cv, crowdY);
      }
    }
  }

  /**
   * Start an incident: `i` is the crowd pedestrian who starts it (none for the train, where an
   * elderly passenger comes from the next car). Returns false if it could not start.
   */
  start(kind: ProvokeKind, i = -1, cv?: Float32Array, crowdY?: Float32Array): boolean {
    if (this.cur) return false;
    const { play, people } = this.d;
    const px = this.pv[0], pz = this.pv[2];
    let agg: Victim;
    let extras: Victim[] = [];
    const train = this.d.train();
    if (kind === 'seat') {
      if (!train) return false;
      // An elderly passenger of this car gets up and comes over; with none aboard, one comes in
      // from the next car through the end door nearer the player and down the aisle.
      const old = (k: number) => people.kindInfo(k)?.style === 'old';
      const got = this.passenger(train, old, pz, train.hl * 2, pz > train.cz ? 1 : -1);
      if (!got) return false;
      agg = got;
      extras = [agg];
    } else {
      if (i < 0 || !cv || !crowdY) return false;
      const k = i * 4;
      agg = play.victims.take(i, cv[k], crowdY[i] ?? this.pv[1], cv[k + 1], cv[k + 2]);
    }
    agg.held = true;
    agg.st = 'cower';
    agg.cower = 0;
    agg.flinch = 0;
    agg.v = 0;
    agg.life = 14;
    const stick = kind !== 'drunk' && (agg.seed * 37.1) % 1 < 0.75;
    this.cur = {
      kind,
      agg,
      stick,
      phase: kind === 'seat' ? 'come' : 'scold',
      t: 0,
      total: 0,
      jabT: 2.2,
      swing: -1,
      landed: false,
      jabs: 0,
      away: 0,
      lineT: 4,
      filmers: [],
      helpers: [],
      extras,
      filmed: false,
      place: train ? `${train.line} 열차` : this.d.place(px, pz),
      under: !!train,
      callT: -1,
      called: 0,
    };
    if (kind !== 'seat') {
      agg.yaw = Math.atan2(px - agg.x, pz - agg.z);
      this.say(agg, kind === 'drunk' ? pickOf(L.drunkPick) : pickOf(L.elderScold), 'agg');
    }
    return true;
  }

  /**
   * A passenger of the car for a part: the nearest fitting one within `maxD` m along the car of z
   * (standing ones first; the seated get up), else someone from the next car coming in through
   * the end door at `end` (+1: the car's +z end) and down the aisle. Null if neither can be had.
   */
  private passenger(train: TrainInfo, ok: (kind: number) => boolean, z: number, maxD: number, end: number): Victim | null {
    const P = this.d.passengers;
    const p = P.take(ok, z, maxD);
    if (p) {
      const v = this.extra({ x: p.x, y: train.y, z: p.z, yaw: p.yaw, seed: p.seed, ...p.look });
      this.from.set(v, p.seat);
      // Up from the seat (0.9 s) to the edge of the aisle in front of it.
      if (p.seat >= 0) this.rise.set(v, { t: 0, x0: train.cx + Math.sign(p.x - train.cx) * 1.05, x1: train.cx + Math.sign(p.x - train.cx) * 0.7 });
      return v;
    }
    // A body the car itself would draw for this seed, so they look the same once given back.
    for (let k = 0; k < 400; k++) {
      const seed = 0.001 + Math.random() * 0.998;
      const look = P.look(seed);
      if (!look || !ok(look.kind)) continue;
      const v = this.extra({ x: train.cx, y: train.y, z: train.cz + end * (train.hl - 0.35), yaw: end > 0 ? Math.PI : 0, seed, ...look });
      this.from.set(v, -1);
      return v;
    }
    return null;
  }

  /** A walker made up on the spot (train passengers), handed to the victims as one of theirs. */
  private extra(w: { x: number; y: number; z: number; yaw: number; seed: number; kind: number; scale: number; shade: number }): Victim {
    const base: Walker = { x: w.x, y: w.y, z: w.z, yaw: w.yaw, v: 0, u: w.seed, seed: w.seed, scale: w.scale, kind: w.kind, shade: w.shade, civ: true };
    const v = this.d.play.victims.adopt(base, true);
    v.stay = true;
    v.held = true;
    v.st = 'cower';
    v.cower = 0;
    v.cash = 0;
    return v;
  }

  // ------------------------------------------------------------------ frame
  update(dt: number, pv: Float32Array, cv: Float32Array, crowdY: Float32Array) {
    this.pv.set(pv.subarray(0, 6));
    this.lastCv = cv;
    this.lastY = crowdY;
    this.clock += dt;
    this.cool = Math.max(0, this.cool - dt);
    const { play } = this.d;
    // People who were held and got hit or frightened since the last frame.
    for (const e of play.victims.unheld.splice(0)) this.unheld(e.v, e.k);
    // Passengers getting up: the seated pose eased out as they rise and step into the aisle.
    for (const [v, r] of this.rise) {
      r.t += dt;
      const k = Math.min(1, r.t / 0.9), e = k * k * (3 - 2 * k);
      v.x = r.x0 + (r.x1 - r.x0) * e;
      v.act = k < 1 ? { clip: 'sit', u: 0.25, w: 1 - e } : undefined;
      if (k >= 1 || !play.victims.list.includes(v)) this.rise.delete(v);
    }
    const c = this.cur;
    if (!c) this.look(dt, cv, crowdY);
    else this.step(c, dt, cv, crowdY);
    // Phones going back down before their owners walk off.
    for (let n = this.lowering.length - 1; n >= 0; n--) {
      const { st, c: ci } = this.lowering[n];
      const gone = !play.victims.list.includes(st.v) || (ci.under && !this.d.train());
      if (!gone) this.stepFilm(st, dt, st.v.x + Math.sin(st.v.yaw), st.v.z + Math.cos(st.v.yaw), ci.under);
      if (gone || st.w <= 0) {
        this.lowering.splice(n, 1);
        this.film.delete(st.v);
        this.letGo(st.v, ci);
      }
    }
    // The clip going round: delivered once the player is back on their feet.
    if (this.pending && (this.pending.at -= dt) <= 0 && play.state === 'play') {
      const c2 = this.pending.c;
      this.pending = null;
      if (!c2.snap) c2.snap = this.snap;
      this.d.viral(c2);
    }
    for (let n = this.bubbles.length - 1; n >= 0; n--) {
      const b = this.bubbles[n];
      const gone = b.who && 'seed' in b.who && !this.d.play.victims.list.includes(b.who as Victim);
      if ((b.t += dt) > b.life || gone) {
        b.el.remove();
        this.bubbles.splice(n, 1);
      }
    }
  }

  private unheld(v: Victim, k: 'hit' | 'scare') {
    const c = this.cur;
    if (!c) return;
    if (v === c.agg) {
      if (k === 'hit' && c.phase !== 'struck') this.struck(c);
      else if (k === 'scare' && c.phase !== 'struck') this.end(c, false);
      return;
    }
    // A filmer or a helper struck or frightened: no longer ours (the usual crime rules apply).
    v.act = undefined;
    this.film.delete(v);
    c.filmers = c.filmers.filter((f) => f !== v);
    c.helpers = c.helpers.filter((h) => h.v !== v);
  }

  private step(c: Incident, dt: number, cv: Float32Array, crowdY: Float32Array) {
    const { play } = this.d;
    const px = this.pv[0], pz = this.pv[2];
    const a = c.agg;
    c.t += dt;
    c.total += dt;
    const train = this.d.train();
    if (c.under && !train) {
      // Off the train (or a new game): the car and everyone in it is gone from here.
      return this.end(c, true);
    }
    if (play.state !== 'play' && c.phase !== 'struck') return this.end(c, false);
    const dist = Math.hypot(px - a.x, pz - a.z);
    if (c.phase !== 'struck') {
      a.flinch = 0;
      // Somebody else's fight now (the player got wanted for something), a car, or a gun out.
      if (play.driving || (play.stars > 0 && c.phase !== 'leave')) return this.leave(c);
      if (c.phase !== 'leave') this.recruitFilmers(c, cv, crowdY, dt);
    }
    switch (c.phase) {
      case 'come': {
        // The elderly passenger walks down the car to the player.
        const tx = train ? train.cx + (px - train.cx) * 0.35 : px, tz = pz;
        // An elderly pace, slower still in a swaying car.
        if (this.walkTo(a, tx, tz, 0.9, dt, 0.7)) {
          c.phase = 'scold';
          c.t = 0;
          this.say(a, train?.seat ? pickOf(L.seatScold) : pickOf(L.seatStand), 'agg');
        }
        if (c.t > 25) this.leave(c);
        break;
      }
      case 'scold':
      case 'jab': {
        a.yaw = turn(a.yaw, Math.atan2(px - a.x, pz - a.z), dt * 5);
        // The player gave up the priority seat: satisfied, they move on.
        if (c.kind === 'seat' && train && train.seat === null && !train.standPriority && c.total > 2) {
          this.say(a, pickOf(L.seatYield), 'agg');
          return this.leave(c);
        }
        const slow = c.kind === 'drunk' ? 1.25 : 0.85;
        if (dist > 1.15) this.walkTo(a, px, pz, 1.0, dt, slow, c.kind === 'drunk');
        else a.v = Math.max(0, a.v - dt * 4);
        if (c.phase === 'scold' && c.t > 2.4) {
          c.phase = 'jab';
          c.t = 0;
          c.jabT = 0.6;
        }
        // Ignored and left behind, or simply run out of steam.
        c.away = dist > 6 ? c.away + dt : 0;
        if (c.away > 3 || c.total > 40 || c.jabs >= 8) {
          this.say(a, c.kind === 'drunk' ? pickOf(L.drunkQuit) : pickOf(L.elderQuit), 'agg');
          return this.leave(c);
        }
        if (c.phase === 'jab') this.jab(c, dt, dist);
        // Following a player who keeps stepping back: more scolding on the way.
        c.lineT -= dt;
        if (c.lineT <= 0 && dist > 1.8) {
          c.lineT = 5 + Math.random() * 3;
          this.say(a, c.kind === 'drunk' ? pickOf(L.drunkPick) : c.kind === 'seat' ? pickOf(L.seatScold) : pickOf(L.elderScold), 'agg');
        }
        break;
      }
      case 'leave': {
        a.act = undefined;
        if (c.under && train) {
          // Down the car and through the end door.
          const end = a.z - train.cz >= 0 ? 1 : -1;
          if (this.walkTo(a, train.cx, train.cz + end * (train.hl - 0.3), 0.3, dt, 0.8)) this.end(c, false);
        } else this.end(c, false);
        break;
      }
      case 'struck':
        this.aftermath(c, dt, train);
        break;
    }
    this.poseFilmers(c, dt);
  }

  /** A jab every couple of seconds while the player is within reach. */
  private jab(c: Incident, dt: number, dist: number) {
    const { play } = this.d;
    const a = c.agg;
    if (c.swing >= 0) {
      c.swing += dt;
      const u = c.swing / 0.6;
      a.act = { clip: 'punch', u: Math.min(0.999, u), w: 1 };
      if (!c.landed && u > 0.45) {
        c.landed = true;
        const px = this.pv[0], pz = this.pv[2];
        const facing = Math.cos(Math.atan2(px - a.x, pz - a.z) - a.yaw) > 0.5;
        if (dist < (c.stick ? 1.45 : 1.15) && facing) {
          const from = Math.atan2(px - a.x, pz - a.z);
          // Comic, not dangerous: the elders do no damage, the drunk a scratch.
          play.jolt(c.kind === 'drunk' ? 2 : 0, from, c.kind === 'drunk' ? 0.35 : 0.22);
          play.events.push({ k: 'poke' });
          const r = Math.random();
          if (r < 0.3) {
            const [take, words] = pickOf(HERO_OUCH);
            this.d.voice(take, { vol: 0.75, delay: 0.1 });
            this.say(null, words, 'hero', 0.1);
          } else if (r < 0.55) this.say(null, pickOf(L.heroJabbed), 'hero');
          c.jabs++;
        }
      }
      if (u >= 1) {
        c.swing = -1;
        a.act = undefined;
      }
      return;
    }
    c.jabT -= dt;
    if (c.jabT <= 0 && dist < 1.8) {
      c.swing = 0;
      c.landed = false;
      c.jabT = 1.5 + Math.random() * 1.0;
      play.events.push({ k: 'swing' });
      if (Math.random() < 0.55) this.say(a, c.kind === 'drunk' ? pickOf(L.drunkJab) : pickOf(L.elderJab), 'agg');
    }
  }

  /** Walk `w` towards (x, z) at up to `top` m/s; true once within `near` m. */
  private walkTo(w: Victim, x: number, z: number, near: number, dt: number, top: number, sway = false) {
    if (this.rise.has(w)) {
      // Still getting up.
      w.v = 0;
      return false;
    }
    const train = w.stay ? this.d.train() : null;
    if (train && Math.abs(z - w.z) > 1.2) {
      // In the car: down the middle of the aisle between the standing passengers at the straps,
      // stepping aside only near the end.
      x = train.cx + Math.max(-0.3, Math.min(0.3, x - train.cx));
      top = Math.min(top, 2.2);
    }
    const dx = x - w.x, dz = z - w.z, d = Math.hypot(dx, dz);
    if (d < near) {
      w.v = Math.max(0, w.v - dt * 4);
      return true;
    }
    let want = Math.atan2(dx, dz);
    // A drunk's line wanders.
    if (sway) want += Math.sin(this.clock * 1.7 + w.seed * 9) * 0.45;
    w.yaw = turn(w.yaw, want, dt * 6);
    w.v = Math.min(top, w.v + dt * 3);
    const step = Math.min(d - near * 0.9, w.v * dt);
    this.move(w, Math.sin(w.yaw) * step, Math.cos(w.yaw) * step);
    return false;
  }

  private move(w: Victim, dx: number, dz: number) {
    const train = this.d.train();
    if (w.stay && train) {
      // Inside the car: in the aisle (clear of the seated passengers' knees), between the end
      // walls, round the standing passengers.
      const [x, z] = this.d.passengers.clear(w.x + dx, w.z + dz);
      w.x = Math.max(train.cx - 0.75, Math.min(train.cx + 0.75, x));
      w.z = Math.max(train.cz - train.hl + 0.25, Math.min(train.cz + train.hl - 0.25, z));
      w.y = train.y;
      return;
    }
    // On the street: slid along walls like everyone else.
    const r = this.d.game.resolve_circle(w.x + dx, w.z + dz, 0.3);
    w.x = r[0];
    w.z = r[1];
    w.y = this.d.game.ground_y(w.x, w.z);
  }

  // ------------------------------------------------------------------ bystanders
  /** A few passers-by stop to film it instead of helping (the rest walk on). */
  private recruitFilmers(c: Incident, cv: Float32Array, crowdY: Float32Array, dt: number) {
    if (c.filmers.length >= 3 || c.phase === 'come' || c.phase === 'leave') return;
    if (c.t < 1 && c.phase === 'scold') return;
    this.filmT -= dt;
    if (this.filmT > 0) return;
    this.filmT = 2;
    const { play, people } = this.d;
    const a = c.agg, px = this.pv[0], pz = this.pv[2];
    const mx = (a.x + px) / 2, mz = (a.z + pz) / 2;
    const train = this.d.train();
    if (train) {
      // Passengers of this car a few steps away take out their phones (standing ones first; the
      // seated get up). With nobody fitting aboard, someone from the next car walks in to film.
      if (c.filmers.length >= 2 || Math.random() > 0.5) return;
      const adult = (k: number) => {
        const s = people.kindInfo(k)?.style;
        return s === 'young' || s === 'adult' || s === 'heavy';
      };
      // The end of the car away from the player (towards its middle) when someone walks in.
      const toward = pz > train.cz ? -1 : 1;
      const f = this.passenger(train, adult, pz, 9, toward);
      if (!f) return;
      c.extras.push(f);
      c.filmers.push(f);
      const st = this.filmOf(f);
      if (Math.abs(f.z - pz) > 7) {
        // Walked in: stops 3-5 m down the aisle from the player, beside it.
        const z = Math.max(train.cz - train.hl + 1, Math.min(train.cz + train.hl - 1, pz + toward * (3 + c.filmers.length * 1.5 + Math.random())));
        st.go = { x: train.cx + (c.filmers.length % 2 ? 0.45 : -0.45), z };
        st.s = 'walk';
      }
      if (Math.random() < 0.5) this.say(f, pickOf(L.filmStart), 'film');
      return;
    }
    let best = -1, bd = Infinity;
    const R = c.forced ? 80 : 16;
    for (let i = 0, k = 0; k < cv.length; i++, k += 4) {
      const dx = cv[k] - mx, dz = cv[k + 1] - mz;
      if (Math.abs(dx) > R || Math.abs(dz) > R || !(cv[k] < 1e5) || play.victims.of(i) || people.sitW[i] > 0) continue;
      const dd = Math.hypot(dx, dz);
      if (dd < 4 || dd > R || Math.abs((crowdY[i] ?? 0) - this.pv[1]) > 1.5) continue;
      const p = people.profileOf(i);
      if (p.style === 'child' || p.style === 'old') continue;
      // Not everyone films: about a third of those who pass would.
      if (((i * 0.7548776662) % 1) > 0.36) continue;
      if (dd < bd) (bd = dd), (best = i);
    }
    if (best < 0) return;
    const k = best * 4;
    const f = play.victims.take(best, cv[k], crowdY[best] ?? this.pv[1], cv[k + 1], cv[k + 2]);
    f.held = true;
    f.st = 'cower';
    f.cower = 0;
    f.v = 0;
    this.filmOf(f);
    if (c.forced && bd > 14) this.fetch(f, mx, mz, 7 + Math.random() * 4);
    c.filmers.push(f);
    if (Math.random() < 0.4) this.say(f, pickOf(L.filmStart), 'film');
  }

  /** Debug: bring a bystander from far off to `r` m from (x, z). */
  private fetch(v: Victim, x: number, z: number, r: number) {
    const a = Math.random() * Math.PI * 2;
    const q = this.d.game.resolve_circle(x + Math.sin(a) * r, z + Math.cos(a) * r, 0.3);
    v.x = q[0];
    v.z = q[1];
    v.y = this.d.game.ground_y(v.x, v.z);
  }

  /** The phone state of a filmer (made on first use: one in three films one-handed). */
  private filmOf(v: Victim): Film {
    let st = this.film.get(v);
    if (!st) {
      st = { v, one: (v.seed * 53.3) % 1 < 0.33, s: 'still', p: 0, w: 0, t: (v.seed * 17.1) % 4, go: null };
      this.film.set(v, st);
    }
    return st;
  }

  /**
   * Filmers stand and film: turned to the scene, the phone raised (0.5 s) and held up, following
   * it. To get closer they lower the phone first and walk with it down (nobody films mid-stride
   * here), then raise it again.
   */
  private poseFilmers(c: Incident, dt: number) {
    const a = c.agg, px = this.pv[0], pz = this.pv[2];
    const mx = (a.x + px) / 2, mz = (a.z + pz) / 2;
    for (const f of c.filmers) {
      const st = this.filmOf(f);
      // Edging closer for a better shot after the blow (on the street), never right into it.
      if (!st.go && !c.under && c.phase === 'struck' && Math.hypot(mx - f.x, mz - f.z) > 7) st.go = { x: mx, z: mz };
      this.stepFilm(st, dt, mx, mz, c.under);
    }
  }

  private stepFilm(st: Film, dt: number, mx: number, mz: number, under: boolean) {
    const f = st.v;
    if (this.rise.has(f)) return;
    if (st.go) {
      if (st.s === 'up' || st.s === 'hold') st.s = 'down';
      if (st.s === 'still' && st.w <= 0.02) st.s = 'walk';
      if (st.s === 'walk') {
        const near = under ? 0.3 : 5.5;
        if (this.walkTo(f, st.go.x, st.go.z, near, dt, under ? 1.0 : 0.9)) {
          st.go = null;
          st.s = 'still';
        }
      }
    } else {
      f.v = Math.max(0, f.v - dt * 4);
      if ((st.s === 'still' || st.s === 'walk') && f.v < 0.15) {
        st.s = 'up';
        st.p = 0;
      }
    }
    // Turned to the scene (slowly, following it, while the phone is up).
    if (st.s !== 'walk') f.yaw = turn(f.yaw, Math.atan2(mx - f.x, mz - f.z), dt * (st.s === 'hold' ? 1.4 : 3));
    const up = st.one ? 'phoneup1' : 'phoneup';
    switch (st.s) {
      case 'up':
        st.w = Math.min(1, st.w + dt * 6);
        st.p = Math.min(1, st.p + dt / 0.5);
        if (st.p >= 1) {
          st.s = 'hold';
          st.t = 0;
        }
        f.act = { clip: up, u: st.p, w: st.w, once: true };
        break;
      case 'hold':
        st.t += dt;
        f.act = { clip: st.one ? 'phone1' : 'phone', u: (st.t / 4) % 1, w: 1 };
        break;
      case 'down':
        st.p = Math.max(0, st.p - dt / 0.45);
        if (st.p <= 0) st.w = Math.max(0, st.w - dt * 6);
        f.act = st.w > 0 ? { clip: up, u: st.p, w: st.w, once: true } : undefined;
        if (st.w <= 0) st.s = 'still';
        break;
      default:
        f.act = undefined;
    }
  }

  // ------------------------------------------------------------------ hitting back
  private struck(c: Incident) {
    const { play, game } = this.d;
    const px = this.pv[0], pz = this.pv[2];
    c.phase = 'struck';
    c.t = 0;
    c.callT = 0;
    c.agg.act = undefined;
    // Whoever started it hobbles off afterwards; nobody that age sprints away.
    c.agg.limp = true;
    const elder = c.kind !== 'drunk';
    // Whoever started it is now simply the victim.
    this.say(c.agg, elder ? pickOf(L.aggHitElder) : pickOf(L.aggHitDrunk), 'agg');
    // The camera rolls on the punch: the clip starts here.
    c.filmed = c.filmers.some((f) => Math.hypot(f.x - px, f.z - pz) < 25);
    if (c.filmed) this.wantSnap = true;
    // 112 at once; police hurry; the record will say 쌍방폭행.
    const what = elder ? '노인 폭행' : '취객 폭행';
    play.report(elder ? 3 : 2, `목격자 112 신고 · ${what}`);
    play.arrestNote = c.filmed
      ? '쌍방폭행으로 입건 — 먼저 맞았다는 진술은 영상에 없어 참작되지 않았습니다'
      : '쌍방폭행으로 입건 — 먼저 맞았다는 진술은 증거가 없어 참작되지 않았습니다';
    const train = this.d.train();
    if (train?.map) play.tipOff(train.map.x, train.map.z);
    // Those further off start to get out of the way (the usual crowd panic).
    if (!c.under) game.scare_pedestrians(px, pz, 9, 4);
    // Witnesses step in: more of them, and harder, for an elder.
    this.recruitHelpers(c, elder ? 3 : 1);
    if (c.filmed) {
      const views = Math.round((c.kind === 'seat' ? 510000 : elder ? 380000 : 120000) * (0.6 + Math.random() * 0.8) / 1000) * 1000;
      const who = c.kind === 'seat' ? '노약자석 노인 폭행 남성' : elder ? '노인 폭행 남성' : '취객 폭행 남성';
      const h = this.d.hours();
      const at = `${String(Math.floor(h) % 24).padStart(2, '0')}:${String(Math.floor((h % 1) * 60)).padStart(2, '0')}`;
      this.pending = { at: 35 + Math.random() * 20, c: { title: `[영상] ${c.place} ${who}… 조회수 ${manWon(views)}`, place: c.place, kind: c.kind, views, snap: null, at } };
    }
  }

  private recruitHelpers(c: Incident, n: number) {
    const { play, people } = this.d;
    const px = this.pv[0], pz = this.pv[2];
    const train = this.d.train();
    const taken: Victim[] = [];
    if (train) {
      // A man of this car steps in (from the next car if there is none).
      const man = (k: number) => {
        const i = people.kindInfo(k);
        return !!i && i.sex === 'm' && (i.style === 'adult' || i.style === 'young' || i.style === 'heavy');
      };
      const h = this.passenger(train, man, pz, train.hl * 2, pz > train.cz ? 1 : -1);
      if (h) {
        c.extras.push(h);
        taken.push(h);
      }
    } else {
      const cv = this.lastCv, crowdY = this.lastY;
      const cand: [number, number][] = [];
      for (let i = 0, k = 0; k < cv.length; i++, k += 4) {
        const dx = cv[k] - px, dz = cv[k + 1] - pz;
        const R = c.forced ? 80 : 14;
        if (Math.abs(dx) > R || Math.abs(dz) > R || !(cv[k] < 1e5) || play.victims.of(i) || people.sitW[i] > 0) continue;
        const p = people.profileOf(i);
        if (p.style === 'child' || p.style === 'old') continue;
        if (Math.abs((crowdY[i] ?? 0) - this.pv[1]) > 1.5) continue;
        cand.push([i, Math.hypot(dx, dz)]);
      }
      cand.sort((a, b) => a[1] - b[1]);
      for (const [i, d] of cand) {
        if (taken.length >= n) break;
        if (Math.random() > 0.7) continue;
        const k = i * 4;
        const v = play.victims.take(i, cv[k], crowdY[i] ?? this.pv[1], cv[k + 1], cv[k + 2]);
        if (c.forced && d > 12) this.fetch(v, px, pz, 6 + Math.random() * 3);
        v.held = true;
        v.st = 'cower';
        v.cower = 0;
        taken.push(v);
      }
    }
    const elder = c.kind !== 'drunk';
    taken.forEach((v, j) => {
      c.helpers.push({ v, t: 0, cd: 0.6 + j * 0.5, push: -1, done: false });
      // The first one shouts what everyone thinks.
      if (j === 0) {
        this.say(v, elder ? pickOf(L.witElder) : pickOf(L.witDrunk), 'wit');
      } else if (j === 1) {
        this.d.voice(SEIZE[this.profileOfWalker(v)], { vol: 0.6, delay: 0.5, pan: 0.3 });
        this.say(v, '저 사람 잡아요!', 'wit', 0.5);
      }
    });
    // Nobody stepped in: the shout still comes from somewhere in the crowd.
    if (!taken.length) this.say(this.someone(), elder ? pickOf(L.witElder) : pickOf(L.witDrunk), 'wit', 0.4);
  }

  /** Somewhere in the crowd near the player (a voice without a face of its own). */
  private someone(): Spot {
    const cv = this.lastCv, px = this.pv[0], pz = this.pv[2];
    let bx = px + 4, bz = pz, bd = Infinity;
    for (let k = 0; k < cv.length; k += 4) {
      const d = Math.abs(cv[k] - px) + Math.abs(cv[k + 1] - pz);
      if (d > 3 && d < bd) (bd = d), (bx = cv[k]), (bz = cv[k + 1]);
    }
    return { x: bx, y: this.pv[1], z: bz, scale: 1 };
  }

  private profileOfWalker(v: Victim): 'm' | 'f' {
    if (v.i >= 0) return this.d.people.profileOf(v.i).sex;
    const k = v.kind !== undefined ? this.d.people.kindInfo(v.kind) : null;
    if (k) return k.sex;
    return (v.seed * 13.7) % 1 < 0.5 ? 'm' : 'f';
  }

  /** This frame's crowd view (kept by update; used when helpers are picked on a blow). */
  private lastCv: Float32Array = new Float32Array(0);
  private lastY: Float32Array = new Float32Array(0);

  /** After the blow: the 112 call, helpers grabbing and shoving, filmers saying they got it all. */
  private aftermath(c: Incident, dt: number, train: TrainInfo | null) {
    const { play } = this.d;
    const px = this.pv[0], pz = this.pv[2];
    c.callT += dt;
    if (c.called === 0 && c.callT > 0.9) {
      c.called = 1;
      const who = c.filmers[0] ?? c.helpers[0]?.v ?? null;
      const sex = who ? this.profileOfWalker(who) : 'f';
      this.d.voice(pickOf(CALL_COPS[sex]), { vol: 0.6, pan: -0.3 });
      this.say(who ?? this.someone(), '경찰 불러요!', 'wit');
    } else if (c.called === 1 && c.callT > 2.6) {
      c.called = 2;
      const who = c.filmers[0] ?? c.helpers[1]?.v ?? c.helpers[0]?.v ?? c.agg;
      const where = train ? `지금 ${train.line} 열차 안인데요` : `여기 ${c.place} 앞인데요`;
      const victim = c.kind === 'drunk' ? '아저씨를' : '어르신을';
      // Spoken without the place's name ("여기 역 앞인데요"); the bubble names it.
      const n = train ? 2 : c.kind === 'drunk' ? 1 : 0;
      this.say(who, { say: `여보세요, 112죠? ${where}, 젊은 남자가 ${victim} 때렸어요!`, g: 'call112', n }, 'call', 0, 4.5);
    } else if (c.called === 2 && c.callT > 5.5 && c.filmers.length) {
      c.called = 3;
      this.say(c.filmers[c.filmers.length - 1], pickOf(L.filmAfter), 'film');
    }
    // Helpers: run at the player, then grab (hold for a moment) or shove.
    for (const h of c.helpers) {
      if (h.done) continue;
      const v = h.v;
      h.t += dt;
      h.cd -= dt;
      const d = Math.hypot(px - v.x, pz - v.z);
      if (h.push >= 0) {
        h.push += dt;
        v.act = { clip: 'punch', u: Math.min(0.999, h.push / 0.5), w: 1 };
        if (h.push >= 0.5) {
          h.push = -1;
          v.act = undefined;
        }
      }
      // Given up: left far behind, the player got away (or was caught), or long enough.
      if (d > 18 || h.t > 16 || play.stars === 0 || play.state !== 'play' || play.driving) {
        h.done = true;
        v.act = undefined;
        this.release(v, c);
        continue;
      }
      // Running at the player (in a moving car, hurrying down the aisle: walkTo caps it).
      if (d > 0.8) this.walkTo(v, px, pz, 0.75, dt, c.kind === 'drunk' ? 3.0 : 3.5);
      else {
        v.v = Math.max(0, v.v - dt * 6);
        v.yaw = turn(v.yaw, Math.atan2(px - v.x, pz - v.z), dt * 8);
        if (h.cd <= 0 && play.heldT <= 0) {
          h.cd = 3.2 + Math.random();
          if (Math.random() < 0.55) {
            play.heldT = 0.9;
            play.events.push({ k: 'poke' });
            if (Math.random() < 0.6) this.say(v, pickOf(L.grab), 'wit');
          } else {
            h.push = 0;
            play.jolt(0, Math.atan2(px - v.x, pz - v.z), 0.6);
            play.events.push({ k: 'poke' });
            if (Math.random() < 0.5) this.say(v, pickOf(L.shove), 'wit');
          }
        }
      }
    }
    // Over once the helpers are done and the player is away (or the stars are gone).
    const far = Math.hypot(px - c.agg.x, pz - c.agg.z);
    if ((c.t > 7 && c.helpers.every((h) => h.done) && (far > 30 || play.stars === 0)) || c.t > 60 || (c.under && !train)) this.end(c, true);
  }

  /** Let a held person go about their business (a phone up is lowered first). */
  private release(v: Victim, c: Incident) {
    const st = this.film.get(v);
    if (st && st.w > 0.02 && this.d.play.victims.list.includes(v)) {
      st.go = null;
      st.s = 'down';
      if (!this.lowering.some((l) => l.st === st)) this.lowering.push({ st, c });
      return;
    }
    this.film.delete(v);
    this.letGo(v, c);
  }

  /** Walking off (not running); passengers go back to their seat or a place to stand. */
  private letGo(v: Victim, c: Incident) {
    const { play } = this.d;
    v.act = undefined;
    if (c.extras.includes(v)) {
      c.extras = c.extras.filter((e) => e !== v);
      const train = this.d.train();
      if (train && play.victims.list.includes(v)) this.d.passengers.give(v.x, v.z, v.yaw, v.seed, this.from.get(v) ?? -1);
      this.from.delete(v);
      play.victims.drop(v);
      return;
    }
    if (!v.held || !play.victims.list.includes(v)) return;
    v.held = false;
    v.st = 'flee';
    v.t = 0;
    v.limp = true;
    v.life = 8;
    v.tx = this.pv[0];
    v.tz = this.pv[2];
  }

  /** The aggressor gives up and goes (no harm done: nothing comes of it). */
  private leave(c: Incident) {
    if (c.phase === 'leave' || c.phase === 'struck') return;
    c.phase = 'leave';
    c.t = 0;
    c.agg.act = undefined;
    if (!c.under) this.end(c, false);
  }

  private end(c: Incident, struck: boolean) {
    const { play } = this.d;
    if (this.cur !== c) return;
    this.cur = null;
    this.cool = COOLDOWN;
    // Everyone gets a fresh chance by the next one.
    this.tried.clear();
    this.log.push({ kind: c.kind, struck: c.phase === 'struck' || struck, filmed: c.filmed, place: c.place });
    for (const f of c.filmers) this.release(f, c);
    for (const h of c.helpers) this.release(h.v, c);
    // Gone through the end door into the next car, or back among the passengers.
    if (c.phase === 'leave' && c.under) {
      c.extras = c.extras.filter((e) => e !== c.agg);
      this.from.delete(c.agg);
      play.victims.drop(c.agg);
    } else if (c.agg.held) this.release(c.agg, c);
    // Anyone else made up for the car goes back to it (or with it, off the train).
    for (const v of c.extras.slice()) if (!this.lowering.some((l) => l.st.v === v)) this.letGo(v, c);
    this.sticks.count = 0;
  }

  // ------------------------------------------------------------------ talk
  /** A passer-by's word, shown over them (sim/regard.ts). */
  remark(who: Spot, text: string) {
    this.say(who, text, 'film');
  }

  /**
   * A line over someone's head (null: the protagonist), `delay` s before it shows. A Line is also
   * spoken in the speaker's voice: elders in the old man's or woman's, the drunk in his own,
   * bystanders by sex (VOICES), the protagonist in his.
   */
  private say(who: Spot | null, line: string | Line, tone: string, delay = 0, life = 2.8) {
    const text = typeof line === 'string' ? line : line.say;
    if (typeof line !== 'string') {
      const sex = who && 'seed' in who ? this.profileOfWalker(who as Victim) : Math.random() < 0.5 ? 'm' : 'f';
      const voice = tone === 'hero' ? 'hero' : line.g === 'drunk' ? 'dk' : tone === 'agg' ? (sex === 'm' ? 'om' : 'of') : VOICES[line.g]?.[sex];
      if (voice) {
        const d = who ? Math.hypot(who.x - this.pv[0], who.z - this.pv[2]) : 0;
        this.d.voice(`${line.g}_${voice}_${line.n}`, { vol: (tone === 'hero' ? 0.8 : 0.75) * Math.max(0.3, 1 - d / 35), delay });
      }
    }
    // One line per speaker at a time.
    for (const b of this.bubbles) if (b.who === who && b.t >= 0) b.life = Math.min(b.life, b.t + 0.05);
    const el = document.createElement('div');
    el.className = `say say-${tone}`;
    el.textContent = text;
    this.layer.appendChild(el);
    this.bubbles.push({ who, text, t: -delay, life: life + Math.min(2, text.length * 0.04), el, tone });
    if (this.bubbles.length > 6) {
      const b = this.bubbles.shift()!;
      b.el.remove();
    }
  }

  /**
   * Per rendered frame: speech bubbles over the speakers' heads, phones in the filmers' hands and
   * the aggressor's umbrella. `w`, `h`: the canvas size in CSS pixels.
   */
  draw(camera: THREE.Camera, w: number, h: number) {
    const px = this.pv[0], py = this.pv[1], pz = this.pv[2];
    for (const b of this.bubbles) {
      const p = b.who;
      const x = p ? p.x : px, y = p ? p.y + 1.95 * p.scale : py + 2.0, z = p ? p.z : pz;
      this.v3.set(x, y, z).project(camera);
      const vis = b.t >= 0 && this.v3.z < 1 && Math.abs(this.v3.x) < 1.1 && Math.abs(this.v3.y) < 1.1 && Math.hypot(x - camera.position.x, z - camera.position.z) < 45;
      b.el.style.display = vis ? '' : 'none';
      if (!vis) continue;
      b.el.style.transform = `translate(${((this.v3.x + 1) / 2) * w}px, ${((1 - this.v3.y) / 2) * h}px) translate(-50%, -100%)`;
      b.el.style.opacity = String(Math.min(1, (b.life - b.t) * 3, (b.t + 0.15) * 6));
    }
    const c = this.cur;
    let np = 0;
    // In the hands as the pose has them (people.phoneOf), screen to the eyes.
    const holders = [...(c ? c.filmers : []), ...this.lowering.map((l) => l.st.v)];
    for (const f of holders) {
      if (np >= 8 || !this.d.people.phoneOf(f, this.v3, this.q)) continue;
      this.m4.compose(this.v3, this.q, this.s3);
      this.phones.setMatrixAt(np, this.m4);
      // The lit screen just proud of the front face.
      this.v3.add(this.v4.set(0, 0, 0.0065).applyQuaternion(this.q));
      this.m4.compose(this.v3, this.q, this.s3);
      this.screens.setMatrixAt(np, this.m4);
      np++;
    }
    this.phones.count = this.screens.count = np;
    this.phones.instanceMatrix.needsUpdate = this.screens.instanceMatrix.needsUpdate = true;
    // The umbrella: carried point-down like a cane, swung forward at chest height in a jab.
    let ns = 0;
    if (c && c.stick && c.phase !== 'struck' && c.agg.held) {
      const a = c.agg, s = a.scale, fx = Math.sin(a.yaw), fz = Math.cos(a.yaw);
      const e = c.swing >= 0 ? Math.sin(Math.min(1, c.swing / 0.6) * Math.PI) : 0;
      const sx = Math.cos(a.yaw), sz = -Math.sin(a.yaw);
      // Hand: at the side when carried, in front of the chest in the jab.
      const hx = a.x + fx * (0.12 + 0.35 * e) * s - sx * 0.22 * s * (1 - e);
      const hy = a.y + (0.82 + 0.45 * e) * s;
      const hz = a.z + fz * (0.12 + 0.35 * e) * s - sz * 0.22 * s * (1 - e);
      const dir = this.v3.set(fx * (0.15 + 0.85 * e), -(1 - e) + 0.05 * e, fz * (0.15 + 0.85 * e)).normalize();
      this.q.setFromUnitVectors(this.up, dir);
      const len = 0.86 * s;
      const start = new THREE.Vector3(hx, hy, hz).addScaledVector(dir, -0.08);
      this.m4.compose(start, this.q, new THREE.Vector3(1, len, 1));
      this.sticks.setMatrixAt(ns++, this.m4);
    }
    this.sticks.count = ns;
    this.sticks.instanceMatrix.needsUpdate = true;
  }

  /** Main calls this right after drawing a frame when wantSnap is set: a still for the clip. */
  takeSnap(canvas: HTMLCanvasElement) {
    this.wantSnap = false;
    try {
      const c = document.createElement('canvas');
      c.width = 320;
      c.height = 180;
      const g = c.getContext('2d')!;
      const k = Math.max(320 / canvas.width, 180 / canvas.height);
      const w = canvas.width * k, h = canvas.height * k;
      g.drawImage(canvas, (320 - w) / 2, (180 - h) / 2, w, h);
      this.snap = c.toDataURL('image/jpeg', 0.72);
      if (this.pending) this.pending.c.snap = this.snap;
    } catch {
      this.snap = null;
    }
  }

  // ------------------------------------------------------------------ debug
  /** Debug: start one now next to the player (the nearest fitting pedestrian is brought over). */
  force(kind: ProvokeKind, cv: Float32Array, crowdY: Float32Array): string {
    if (this.cur) this.end(this.cur, false);
    this.cool = 0;
    if (kind === 'seat') {
      if (!this.start('seat')) return '열차 안에서만 됩니다 (__kta.ride.board 후)';
      this.cur!.forced = true;
      return '노약자석 시비 시작';
    }
    const { people, play } = this.d;
    const px = this.pv[0], pz = this.pv[2];
    let best = -1, bd = Infinity, any = -1, ad = Infinity;
    for (let i = 0, k = 0; k < cv.length; i++, k += 4) {
      if (!(cv[k] < 1e5) || play.victims.of(i) || people.sitW[i] > 0) continue;
      const d = Math.hypot(cv[k] - px, cv[k + 1] - pz);
      if (d > 60) continue;
      const p = people.profileOf(i);
      const fits = kind === 'elder' ? p.style === 'old' || p.age === '70up' : p.sex === 'm' && p.style !== 'child' && p.style !== 'old';
      if (fits && d < bd) (bd = d), (best = i);
      if (p.style !== 'child' && d < ad) (ad = d), (any = i);
    }
    const i = best >= 0 ? best : any;
    if (i < 0) return '근처에 사람이 없습니다';
    const yaw = this.pv[3];
    const k = i * 4;
    // Brought to just ahead of the player.
    const x = px + Math.sin(yaw) * 1.1, z = pz + Math.cos(yaw) * 1.1;
    const tmp = new Float32Array(cv.length);
    tmp.set(cv);
    tmp[k] = x;
    tmp[k + 1] = z;
    // On the player's floor too (a station hall is below the street the crowd walks).
    const tmpY = new Float32Array(crowdY);
    tmpY[i] = this.pv[1];
    if (!this.start(kind, i, tmp, tmpY)) return '시작하지 못했습니다';
    this.cur!.forced = true;
    return `${kind === 'elder' ? '노인' : '취객'} 시비 시작`;
  }

  /** Debug: deliver the clip that is on its way now. */
  viralNow() {
    if (!this.pending) return false;
    this.pending.at = 0;
    return true;
  }

  /** The quarrel going on now (for bystanders such as the shop clerks): where, and whether it came to blows. */
  get scene(): { x: number; z: number; y: number; struck: boolean } | null {
    const c = this.cur;
    return c ? { x: c.agg.x, z: c.agg.z, y: c.agg.y, struck: c.phase === 'struck' } : null;
  }

  state() {
    const c = this.cur;
    return {
      cool: +this.cool.toFixed(1),
      pending: this.pending ? +this.pending.at.toFixed(1) : null,
      // Who films from where (x, y, z, heading), the phone's state, and whether they came from the car.
      film: c ? c.filmers.map((f) => ({ x: +f.x.toFixed(2), y: +f.y.toFixed(2), z: +f.z.toFixed(2), yaw: +f.yaw.toFixed(2), s: this.film.get(f)?.s, one: this.film.get(f)?.one, p: +(this.film.get(f)?.p ?? 0).toFixed(2), from: this.from.get(f) })) : [],
      cur: c ? { kind: c.kind, phase: c.phase, jabs: c.jabs, filmers: c.filmers.length, helpers: c.helpers.filter((h) => !h.done).length, filmed: c.filmed, place: c.place, agg: { x: +c.agg.x.toFixed(1), z: +c.agg.z.toFixed(1), from: this.from.get(c.agg) }, helpersAt: c.helpers.map((h) => ({ x: +h.v.x.toFixed(1), z: +h.v.z.toFixed(1), from: this.from.get(h.v) })) } : null,
      log: this.log,
    };
  }
}

/** Turn `a` towards `b` by at most `k` radians. */
function turn(a: number, b: number, k: number) {
  const e = wrap(b - a);
  return a + Math.max(-k, Math.min(k, e));
}

/** 380000 -> '38만', 1250000 -> '125만'. */
export function manWon(n: number) {
  return n >= 10000 ? `${Math.round(n / 10000)}만` : n.toLocaleString('ko-KR');
}
