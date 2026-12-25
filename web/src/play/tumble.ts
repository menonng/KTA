// The protagonist thrown about: a long fall, a car at speed, a blast close by, over a bike's bars
// or out through a windscreen. The body is handed to the ragdolls (play/ragdoll.ts, the same
// solver the passers-by fall with: People.heroBody) with the speed and spin it had or was given,
// so it somersaults, lands, bounces and rolls on; once it lies still it gets up (the ragdoll's
// get-up blend, face-down onto the knees or sitting up from the back) and he walks on. While
// down the controls are his no longer and the camera stays on the body. At no health he stays
// down (play.ts's death screen).
//
//   a fall     in the air (play/moves.ts 'air'), once the drop to what is below reaches
//              DURABLE.fall.ragFrom: the body goes limp part-way down and is hurt where it lands
//              (play/durable.ts, by the drop from the highest point). Shorter falls end in a roll
//              or a heavy crouch (play/moves.ts) and are hurt by play/climb.ts.
//   a car      play.ts's pedestrian hit, faster than DURABLE.car.ragKmh: legs swept by the bumper,
//              hips onto the bonnet (the car itself goes on pushing the body: play/ragdoll.ts).
//   a blast    play.ts's explode: the ragdolls' own blast throws every part outwards and up.
//   thrown     play.ts's throwOff: off a two-wheeler (over the bars, legs caught, a front flip)
//              or out through a car's windscreen (head first) at the crash speed.
//
// Up on a roof the body lands on the roof (the climbing surfaces, play/climb.ts) and he gets up
// there. Debug: __kta.tumble (main.ts).
import type { Game } from '../wasm/kta_wasm.js';
import type { Walker, People } from '../render/humans';
import type { Ragdoll, Kick } from './ragdoll';
import type { Moves } from './moves';
import type { Climb, Surface } from './climb';
import { level } from './level';
import { topAt } from './climb';
import { DURABLE, fallDamage, carDamage } from './durable';

export type TumbleCause = 'fall' | 'car' | 'blast' | 'bike' | 'eject';

interface PlayQ {
  state: string;
  hp: number;
  stunT: number;
  shake: number;
  events: { k: string; v?: number }[];
  driving: boolean;
  car: { t: number } | null;
  thrown: number;
  explode(x: number, y: number, z: number, k?: number, byPlayer?: boolean, why?: string): void;
}

export interface TumbleDeps {
  game: Game;
  play: PlayQ;
  people: People;
  moves: Moves;
  /** The climbing layer (roofs and boxes to land on). */
  climb: () => Climb | null;
  /** Health lost (armour soaking `soak` of it). */
  hurt: (n: number, soak: number) => void;
}

/** One time down, for the debug log. */
export interface TumbleRec {
  cause: TumbleCause;
  /** Health before and after, the fall's drop (m) and its damage (falls). */
  hp0: number;
  hp: number;
  drop?: number;
  dmg?: number;
  /** Speed it started with (m/s). */
  v: number;
  /** Seconds: landed, still, standing again (null: not yet / never). */
  landT: number | null;
  stillT: number | null;
  upT: number | null;
  dead: boolean;
  /** Furthest the pelvis got from where it started (m), and the highest it was thrown (m). */
  travel: number;
  rose: number;
  x0: number;
  z0: number;
  y0: number;
}

type Phase = 'off' | 'down' | 'rise';

const inPoly = (pts: Float32Array, x: number, z: number) => {
  let inside = false;
  const n = pts.length / 2;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const xi = pts[i * 2], zi = pts[i * 2 + 1], xj = pts[j * 2], zj = pts[j * 2 + 1];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi || 1e-9) + xi) inside = !inside;
  }
  return inside;
};

export class Tumble {
  phase: Phase = 'off';
  cause: TumbleCause | null = null;
  /** Seconds in this phase. */
  t = 0;
  private restT = 0;
  /** Where the pelvis was when it last moved (still: it stays within REST_R of it). */
  private anchor = [NaN, NaN, NaN];
  /** A fall's highest feet height (absolute), until it has landed (NaN: no landing to hurt). */
  private peak = NaN;
  /** Watching a flight: its highest feet height so far. */
  private airPeak = NaN;
  /** A start waiting for the ragdolls' turn this frame. */
  private pend: { at?: { x: number; y: number; z: number; yaw: number }; kicks: Kick[] } | null = null;
  private made = 0;
  /** Seconds the last time down lasted before getting up began. */
  private downT = 0;
  private placed = false;
  private wasOut = false;
  private cy = NaN;
  private camBack = 0;
  private cx = 0;
  private cz = 0;
  readonly log: TumbleRec[] = [];
  private rec: TumbleRec | null = null;

  constructor(private d: TumbleDeps) {}

  /** The camera is going round the body (down, getting up, and easing back). */
  get onBody() {
    return this.camBack > 0;
  }

  /** Control is taken (down, or getting up). */
  get locked() {
    return this.phase !== 'off';
  }

  private get body(): Ragdoll | null {
    const r = this.d.people.heroBody.rag as Ragdoll | undefined;
    return r && r.x ? r : null;
  }

  /** The roofs and boxes near the player a part can land on: the highest top at most `y` (absolute), or -Infinity. */
  private readonly over = (x: number, z: number, y: number): number => {
    const c = this.d.climb();
    if (!c) return -Infinity;
    const gy = this.d.game.ground_y(x, z), up = y - gy;
    let best = -Infinity;
    // (a deck, ramp or elevated station's floor under him: the street's far below)
    const deck = level.floorAt(x, z, y);
    if (deck > gy + 0.3 && deck <= y) best = deck - gy;
    for (const s of c.surfaces() as readonly Surface[]) {
      // (vehicles in traffic were where they were when he went down: not to be landed on)
      if (s.kind === 'car' || (s.solid !== undefined && !s.stand)) continue;
      if (x < s.x0 || x > s.x1 || z < s.z0 || z > s.z1 || !inPoly(s.pts, x, z)) continue;
      const t = topAt(s, x, z);
      if (t <= up && t > best) best = t;
    }
    return best === -Infinity ? best : gy + best;
  };

  private start(cause: TumbleCause, v: number, kicks: Kick[], at?: { x: number; y: number; z: number; yaw: number }) {
    const { play, people } = this.d;
    if (play.state !== 'play') return false;
    const first = this.phase !== 'down';
    this.phase = 'down';
    this.cause = cause;
    if (first) {
      this.t = 0;
      this.made = 0;
    }
    this.restT = 0;
    this.anchor[0] = NaN;
    this.placed = false;
    play.stunT = Math.max(play.stunT, 0.5);
    (people.heroBody as { limp?: number }).limp = 0.35;
    people.heroDown = true;
    this.d.climb()?.clearFall();
    if (this.pend) {
      this.pend.kicks.push(...kicks);
      if (at) this.pend.at = at;
    } else this.pend = { at, kicks };
    const hb = people.heroBody;
    this.rec = { cause, hp0: Math.round(play.hp), hp: Math.round(play.hp), v: +v.toFixed(2), landT: null, stillT: null, upT: null, dead: false, travel: 0, rose: 0, x0: at?.x ?? hb.x, z0: at?.z ?? hb.z, y0: at?.y ?? hb.y };
    this.log.push(this.rec);
    if (this.log.length > 16) this.log.shift();
    return true;
  }

  /**
   * Struck on foot by a vehicle at `sp` m/s going along (fx, fz): the bumper takes the shins, the
   * bonnet the hips (the body wraps onto it and is thrown on, turning).
   */
  carHit(sp: number, fx: number, fz: number, x: number, y: number, z: number) {
    if (sp * 3.6 <= DURABLE.car.ragKmh) return false;
    const side = (Math.random() - 0.5) * 0.3;
    const sx = fx + fz * side, sz = fz - fx * side;
    return this.start('car', sp, [
      // (2026-12-19: about two thirds of the old push; a 40 km/h hit threw him 16 m, real ones 6-10 m)
      { x, y: y + 0.45, z, vx: sx * sp * 0.62, vy: 0.8 + sp * 0.06, vz: sz * sp * 0.62, r: 0.45, all: 0.25 },
      { x, y: y + 1.0, z, vx: sx * sp * 0.28, vy: 1.1 + sp * 0.12, vz: sz * sp * 0.28, r: 0.55, all: 0.45 },
    ]);
  }

  /**
   * Caught by a blast (`f` 0 at the edge of its reach .. 1 at its centre; (ox, oz) the way out from
   * it): the ragdolls' blast throws the body; the legs, nearer the ground, are kicked out harder
   * than the head, so it turns over as it goes.
   */
  blast(f: number, ox: number, oz: number, x: number, y: number, z: number) {
    if (f < DURABLE.blast.ragFrom) return false;
    const k = 1.5 + 4 * f;
    return this.start('blast', 0, [
      { x, y: y + 0.3, z, vx: ox * k, vy: k * 0.5, vz: oz * k, r: 0.45, all: 0 },
      { x, y: y + 1.6, z, vx: -ox * k * 0.5, vy: 0, vz: -oz * k * 0.5, r: 0.45, all: 0 },
    ]);
  }

  /**
   * Thrown on as the vehicle stops under him at `imp` m/s: off a two-wheeler's seat (legs caught on
   * the bars: a front flip), or out through a car's windscreen (head first). From (x, z), the
   * feet `lift` m up, heading `yaw`.
   */
  thrown(imp: number, yaw: number, x: number, z: number, lift: number, car: boolean) {
    const sx = Math.sin(yaw), sz = Math.cos(yaw);
    const y = Math.max(level.floorAt(x, z), this.d.game.ground_y(x, z)) + lift;
    const v = imp * (car ? 0.6 : 0.55), up = car ? 1.2 + imp * 0.04 : 1.5 + imp * 0.06;
    return this.start(
      car ? 'eject' : 'bike',
      v,
      [
        // the whole body goes on
        { x, y: y + 1, z, vx: sx * v, vy: up, vz: sz * v, r: 1, all: 1 },
        // the legs are held back and kicked up, the head goes on and down: it turns over
        { x, y: y + 0.4, z, vx: -sx * imp * 0.22, vy: car ? 1.0 : 2.2, vz: -sz * imp * 0.22, r: 0.45, all: 0 },
        { x, y: y + 1.65, z, vx: sx * imp * 0.2, vy: car ? -0.4 : -1.6, vz: sz * imp * 0.2, r: 0.45, all: 0 },
      ],
      { x, y, z, yaw },
    );
  }

  /**
   * Every frame, after the play layer and before the ragdolls (main.ts, with the protagonist's
   * stand-in already at his place): a long fall going limp, a start handed to the body, the
   * landing hurt, getting up.
   */
  frame(dt: number, hb: Walker, pv: Float32Array) {
    const { play, people, moves, game } = this.d;
    if (play.state !== 'play') {
      if (this.rec && !this.wasOut && this.phase !== 'off') {
        this.rec.hp = Math.round(play.hp);
        this.rec.dead = play.hp <= 0;
      }
      this.wasOut = true;
      this.airPeak = NaN;
      return;
    }
    if (this.wasOut) {
      // back after the death or arrest screen (somewhere else): nothing of it carries on
      this.wasOut = false;
      this.reset();
    }
    (hb as { over?: Tumble['over'] }).over = this.over;
    this.t += dt;
    if (this.phase === 'off') {
      this.watchFall(pv);
      if (this.phase === 'off') return;
    }
    if (this.pend) {
      const p = this.pend;
      this.pend = null;
      if (p.at && !hb.rag) Object.assign(hb, { x: p.at.x, y: p.at.y, z: p.at.z, yaw: p.at.yaw });
      // all the speed is in the pushes (the body is not also walking on)
      if (p.at || this.cause !== 'fall') hb.v = 0;
      if (p.kicks.length) (hb.kicks ??= []).push(...p.kicks);
    }
    const r = this.body, rec = this.rec;
    if (this.phase === 'down') {
      play.stunT = Math.max(play.stunT, 0.5);
      people.heroDown = true;
      if (!r) {
        // no body to throw (the figure not loaded yet): a moment down the old way
        if (++this.made > 3) {
          this.phase = 'off';
          play.stunT = 1;
        }
        return;
      }
      const X = r.x;
      const floor = r.floorAt();
      const pelY = X[1] - floor;
      if (rec) {
        rec.travel = Math.max(rec.travel, Math.hypot(X[0] - rec.x0, X[2] - rec.z0));
        rec.rose = Math.max(rec.rose, X[1] - 0.95 - rec.y0);
      }
      // A fall is hurt where it comes down (the drop from the highest point to the floor there).
      if (!Number.isNaN(this.peak) && (pelY < 0.45 || this.t > 8)) {
        const drop = this.peak - floor;
        this.peak = NaN;
        const dmg = fallDamage(drop);
        if (dmg > 0) this.d.hurt(dmg, 0);
        play.shake = Math.max(play.shake, Math.min(0.7, 0.15 + drop * 0.02));
        play.events.push({ k: 'hitByCar', v: Math.min(20, Math.sqrt(2 * 9.8 * Math.max(0, drop))) });
        if (rec) {
          rec.drop = +drop.toFixed(2);
          rec.dmg = dmg;
          rec.landT = +this.t.toFixed(2);
          rec.hp = Math.round(play.hp);
          rec.dead = play.hp <= 0;
        }
      } else if (rec && rec.landT === null && pelY < 0.45) rec.landT = +this.t.toFixed(2);
      // Still long enough: the pelvis staying within DURABLE.rise.still m of where it last was
      // (a part pressed against a wall or a pole may twitch in place): up again (with health left).
      const a = this.anchor, moved = Number.isNaN(a[0]) || Math.hypot(X[0] - a[0], X[1] - a[1], X[2] - a[2]) > DURABLE.rise.still;
      if (moved) a.splice(0, 3, X[0], X[1], X[2]);
      if (!moved && r.t > 0.6 && Number.isNaN(this.peak)) this.restT += dt;
      else this.restT = 0;
      if (rec && rec.stillT === null && this.restT > 0) rec.stillT = +this.t.toFixed(2);
      if ((this.restT >= DURABLE.rise.after || this.t > DURABLE.rise.latest) && play.hp > 0) this.getUp(r);
      if (rec) rec.hp = Math.round(play.hp);
      return;
    }
    // Getting up: turned the way the blend faces, then standing where the body lay.
    if (play.stunT > 0) {
      // knocked down again by something else (a taser, held down): theirs to see through
      this.phase = 'off';
      return;
    }
    if (!this.placed && hb.rag) {
      this.placed = true;
      game.place_player(hb.x, hb.z, hb.yaw, 0);
    }
    if (!hb.rag || this.t > 2.5) {
      this.phase = 'off';
      if (rec) rec.upT = +(this.downT + this.t).toFixed(2);
    }
  }

  private getUp(r: Ragdoll) {
    const { play, people, game } = this.d;
    const x = r.px, z = r.pz;
    this.downT = this.t;
    this.phase = 'rise';
    this.t = 0;
    this.placed = false;
    play.stunT = 0;
    people.heroDown = false;
    // (he may lie on another level than he fell from: off a deck, down in the street)
    if (level.place === 'deck' || level.place === 'cutting') game.spawn_at(x, z, r.floorAt() + 0.1);
    game.place_player(x, z, people.heroBody.yaw, 0);
    this.d.climb()?.settle(x, z, r.floorAt() - game.ground_y(x, z) + 0.3);
  }

  /** A flight long enough to end limp: the body goes over part-way down. */
  private watchFall(pv: Float32Array) {
    const { moves } = this.d;
    if (moves.act !== 'air' || this.d.play.stunT > 0 || !this.d.climb() || this.d.game.underground()) {
      this.airPeak = NaN;
      return;
    }
    const lift = Math.max(0, moves.lift);
    const feet = pv[1] + lift;
    // under a canopy (play/chute.ts) the fall is no fall; with one in the bag there is time to open it
    if (moves.glide) {
      this.airPeak = NaN;
      return;
    }
    if (moves.chuteReady && lift > DURABLE.fall.ragFrom) {
      this.airPeak = Math.max(Number.isNaN(this.airPeak) ? feet : this.airPeak, feet);
      return;
    }
    if (Number.isNaN(this.airPeak)) this.airPeak = feet;
    this.airPeak = Math.max(this.airPeak, feet);
    if (moves.vy >= -1) return;
    const drop = this.airPeak - pv[1], fallen = this.airPeak - feet;
    const f = DURABLE.fall;
    if (drop < f.ragFrom || (fallen < f.limpAfter && lift > f.limpNear)) return;
    // the speed it had: forward with the jump (the body's own start), down as it falls; and a
    // slow turn (arms and legs thrown up as it goes over)
    const turn = Math.random() < 0.5 ? -1 : 1;
    const x = pv[0], z = pv[2], y = feet;
    const fx = Math.sin(pv[3]), fz = Math.cos(pv[3]);
    const peak = this.airPeak;
    const went = this.start('fall', -moves.vy, [
      { x, y: y + 1, z, vx: 0, vy: moves.vy, vz: 0, r: 1, all: 1 },
      { x, y: y + 1.6, z, vx: fx * 1.4 + fz * turn * 0.6, vy: 0, vz: fz * 1.4 - fx * turn * 0.6, r: 0.4, all: 0 },
      { x, y: y + 0.3, z, vx: -fx * 0.8, vy: 0.6, vz: -fz * 0.8, r: 0.4, all: 0 },
    ]);
    if (went) {
      this.peak = peak;
      if (this.rec) this.rec.y0 = y;
    }
    this.airPeak = NaN;
  }

  /** Called by the climbing layer when a long fall landed before it went limp (a big step): down where he stands. */
  landed(drop: number) {
    const { play, people } = this.d;
    if (this.phase !== 'off' || play.stunT > 0) return false;
    const hb = people.heroBody;
    const v = Math.sqrt(2 * 9.8 * drop);
    if (!this.start('fall', v, [{ x: hb.x, y: hb.y + 1, z: hb.z, vx: 0, vy: -v * 0.5, vz: 0, r: 1, all: 1 }])) return false;
    // the drop is known: hurt now
    const dmg = fallDamage(drop);
    if (dmg > 0) this.d.hurt(dmg, 0);
    if (this.rec) Object.assign(this.rec, { drop: +drop.toFixed(2), dmg, landT: 0, hp: Math.round(play.hp), dead: play.hp <= 0 });
    return true;
  }

  /**
   * Where the camera looks while he is down (the body; eased back to (x, y, z) as he gets up);
   * written into `out`.
   */
  camera(x: number, y: number, z: number, dt: number, out: { x: number; y: number; z: number }) {
    const r = this.body;
    let tx = x, ty = y, tz = z, on = false;
    if (r && (this.phase === 'down' || (this.phase === 'rise' && r.rise >= 0 && r.rise < 1))) {
      const k = this.phase === 'rise' ? Math.min(1, r.rise) : 0;
      tx = r.px + (x - r.px) * k;
      tz = r.pz + (z - r.pz) * k;
      ty = r.x[1] + 0.5 + (y - r.x[1] - 0.5) * k;
      on = true;
    }
    // Off the body: eased back for a moment, then the camera's own target again.
    if (on) this.camBack = 0.6;
    else this.camBack -= dt;
    if (Number.isNaN(this.cy) || this.camBack <= 0) {
      this.cx = tx;
      this.cy = ty;
      this.cz = tz;
    } else {
      const k = Math.min(1, dt * 7);
      this.cx += (tx - this.cx) * k;
      this.cy += (ty - this.cy) * k;
      this.cz += (tz - this.cz) * k;
    }
    out.x = this.cx;
    out.y = this.cy;
    out.z = this.cz;
  }

  reset() {
    this.phase = 'off';
    this.pend = null;
    this.peak = NaN;
    this.airPeak = NaN;
    this.cy = NaN;
  }

  /**
   * Debug (__kta.tumble): state(), log; drop(h) from h m up (in the air where he stands); car(kmh,
   * deg) struck by a car from that heading (0: from behind); blast(d, r) a blast d m ahead (r m,
   * 10 = C4); bike(kmh) / eject(kmh) thrown in a crash (riding a two-wheeler / driving a car);
   * DURABLE, the table of what he takes.
   */
  api(pvOf: () => Float32Array) {
    const { play, moves, game } = this.d;
    return {
      state: () => this.state(),
      log: this.log,
      drop: (h: number) => {
        if (play.driving || play.state !== 'play') return false;
        Object.assign(moves, { act: 'air', vy: 0, lift: h, t: 0 });
        return true;
      },
      car: (kmh = 40, deg = 0) => {
        const pv = pvOf(), a = pv[3] + (deg * Math.PI) / 180;
        this.d.hurt(carDamage(kmh), 0);
        return this.carHit(kmh / 3.6, Math.sin(a), Math.cos(a), pv[0], pv[1], pv[2]);
      },
      blast: (d = 4, r = 10) => {
        const pv = pvOf(), x = pv[0] + Math.sin(pv[3]) * d, z = pv[2] + Math.cos(pv[3]) * d;
        play.explode(x, game.ground_y(x, z), z, r / 10, false, '시험');
        return { x, z };
      },
      bike: (kmh = 45) => {
        if (!play.car || play.car.t < 10) return 'not on a two-wheeler';
        play.thrown = kmh / 3.6;
        return true;
      },
      eject: (kmh = 90) => {
        if (!play.car || play.car.t >= 10) return 'not in a car';
        play.thrown = kmh / 3.6;
        return true;
      },
      DURABLE,
      tumble: this,
    };
  }

  /** Debug state. */
  state() {
    const r = this.body;
    return {
      phase: this.phase,
      cause: this.cause,
      t: +this.t.toFixed(2),
      hp: Math.round(this.d.play.hp),
      stunT: +this.d.play.stunT.toFixed(2),
      body: r ? { x: +r.px.toFixed(2), y: +r.x[1].toFixed(2), z: +r.pz.toFixed(2), floor: +r.floorAt().toFixed(2), awake: r.awake, rise: +r.rise.toFixed(2), clear: +r.clearance().toFixed(3) } : null,
      last: this.log[this.log.length - 1] ?? null,
    };
  }
}
