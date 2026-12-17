// On-foot moves beyond walking: jump, running leap, vault / clamber over low obstacles, dodge roll,
// landing (soft, hard, roll after a long fall) and the sprint's feel (camera kick, FOV, bob).
//
// The core keeps the player on the ground (x, z and ground height); this layer adds the height
// above the ground (`lift`), tells the core when the player is airborne (no steering, low walls
// under the feet are passed over) and gives the renderer the body pose: a tuck towards the
// crouched pose, a frozen gait phase in the air, and a whole-body pitch about the hips (roll).
import type { Game } from '../wasm/kta_wasm.js';

const G = 9.8;
/** Jump take-off speed (m/s): an apex of about 0.7 m, a running leap carries 2-3 m. */
const JUMP_V = 3.7;
/** Highest obstacle top (above the ground) the player vaults / clambers over. */
const VAULT_MAX = 1.65;

type Act = 'none' | 'crouch' | 'air' | 'land' | 'hard' | 'roll' | 'vault' | 'climb';

/** A move driven from outside (play/climb.ts: hauling up onto a ledge): the pose and travel it sets. */
export interface ExtMove {
  lift: number;
  tuck: number;
  pitch: number;
  freeze: number | null;
  vx: number;
  vz: number;
}

export interface HeroPose {
  /** Feet above the ground (m). */
  lift: number;
  /** Blend towards the crouched (seated) pose, 0..1. */
  tuck: number;
  /** Gait cycle frozen at this phase (0..1) while airborne, or null. */
  freeze: number | null;
  /** Whole-body pitch about the hips (rad, + forward). */
  pitch: number;
}

export class Moves {
  act: Act = 'none';
  t = 0;
  lift = 0;
  vy = 0;
  /** Peak height of the current flight (for the landing kind). */
  private peak = 0;
  private fromSprint = false;
  /** Vault: start height, obstacle top, duration. */
  private vault = { top: 0, dur: 0.5 };
  readonly pose: HeroPose = { lift: 0, tuck: 0, freeze: null, pitch: 0 };
  /** Camera effects (main.ts reads them): extra FOV (deg), vertical bob, roll (rad), kick (m). */
  fov = 0;
  bob = 0;
  camRoll = 0;
  kick = 0;
  /** One-shot events for sound / voice (cleared by the reader). */
  events: string[] = [];
  private wasSprint = 0;
  /** Forced travel during a vault / roll. */
  private dir = 0;
  private pushSpeed = 0;
  /** What the feet stand on, above the pavement (a roof, a car's roof: play/climb.ts sets it). */
  base = 0;
  /** Extra clearance over walls while airborne (a roof's parapet in a running leap). */
  pass = 0;
  /** Extra clearance over walls whatever the move (a stair's top landing over the roof's parapet). */
  gate = 0;
  /** Space on foot goes here first (play/climb.ts: a ledge to haul up onto): true when taken,
   * 'leap' for a plain jump whatever is ahead (off a roof's edge at a run). */
  onSpace: ((px: number, py: number, pz: number, yaw: number, speed: number) => boolean | 'leap') | null = null;
  /** The move while `act` is 'climb'. */
  ext: ExtMove | null = null;
  /** Space while in the air (play/chute.ts: the canopy out); true when taken. */
  onAirSpace: (() => boolean) | null = null;
  /**
   * Under a canopy (play/chute.ts): the fall held to `sink` m/s and the travel set to (vx, vz)
   * every frame; play/tumble.ts lets the body be while it is set.
   */
  glide: { sink: number; vx: number; vz: number } | null = null;
  /** A canopy in the bag: a long fall does not go limp before it could be opened (play/tumble.ts). */
  chuteReady = false;

  constructor(private game: Game) {}

  get busy() {
    return this.act !== 'none';
  }

  /** Space on foot: vault when a low obstacle is right ahead, otherwise jump. */
  jump(px: number, py: number, pz: number, yaw: number, speed: number) {
    if (this.act === 'air' && this.onAirSpace?.()) return;
    if (this.act !== 'none' && this.act !== 'land') return;
    const took = this.onSpace?.(px, py, pz, yaw, speed) ?? false;
    if (took === true) return;
    const top = took === 'leap' ? null : this.obstacleAhead(px, py, pz, yaw, speed);
    if (top !== null) {
      this.act = 'vault';
      this.t = 0;
      this.dir = yaw;
      this.pushSpeed = Math.max(speed, 2.6);
      // Waist-high: a quick speed vault; chest-high (parked car roof): a slower clamber.
      this.vault = { top, dur: top < 1.1 ? 0.5 : 0.85 };
      this.events.push(top < 1.1 ? 'vault' : 'clamber');
      return;
    }
    this.act = 'crouch';
    this.t = 0;
    this.fromSprint = speed > 4.5;
  }

  /** Dodge roll (C / Ctrl) while moving. */
  roll(speed: number, yaw: number) {
    if (this.act !== 'none' || speed < 1.0) return;
    this.act = 'roll';
    this.t = 0;
    this.pushSpeed = Math.max(speed, 4.2);
    this.dir = yaw;
    this.events.push('roll');
  }

  /** Low obstacle top within reach ahead (m above the ground), or null. */
  private obstacleAhead(px: number, py: number, pz: number, yaw: number, speed: number): number | null {
    const reach = 0.9 + Math.min(speed, 6) * 0.12;
    const dx = Math.sin(yaw), dz = Math.cos(yaw);
    const hit = (h: number) => this.game.camera_clear(px, py + h, pz, px + dx * reach, py + h, pz + dz * reach) < 0.999;
    if (!hit(0.35)) return null;
    // Find the top: the first height at which the way ahead is clear.
    for (let h = 0.5; h <= VAULT_MAX + 0.01; h += 0.15) {
      if (!hit(h)) {
        // Room to land on the far side (not a wall face behind a low sill).
        const far = this.game.camera_clear(px + dx * reach, py + h, pz + dz * reach, px + dx * (reach + 1.2), py + h, pz + dz * (reach + 1.2));
        return far > 0.95 ? h : null;
      }
    }
    return null;
  }

  update(dt: number, speed: number, boost: number, heroU: number, onFoot: boolean, yaw: number) {
    const p = this.pose;
    if (!onFoot) {
      this.act = 'none';
      this.lift = 0;
      this.vy = 0;
    }
    this.t += dt;
    switch (this.act) {
      case 'crouch': {
        // A short anticipation dip, then take off.
        const d = this.fromSprint ? 0.06 : 0.12;
        p.tuck = 0.3 * Math.min(1, this.t / d);
        if (this.t >= d) {
          this.act = 'air';
          this.t = 0;
          this.vy = JUMP_V + (this.fromSprint ? 0.3 : 0);
          this.peak = 0;
          this.events.push('jump');
        }
        break;
      }
      case 'air': {
        this.vy -= G * dt;
        // under a canopy: the sink eases to the glide's
        if (this.glide) this.vy += (-this.glide.sink - this.vy) * Math.min(1, dt * 3);
        this.lift += this.vy * dt;
        this.peak = Math.max(this.peak, this.lift);
        if (this.lift <= 0) {
          const fall = -this.vy;
          this.lift = 0;
          this.vy = 0;
          this.t = 0;
          // Long falls end in a roll when moving, a heavy crouch when standing.
          if (fall > 7.5) this.act = speed > 2 ? 'roll' : 'hard';
          else this.act = 'land';
          this.pushSpeed = Math.max(speed, 4.2);
          this.dir = yaw;
          this.kick = Math.min(0.25, fall * 0.03);
          this.events.push(fall > 7.5 ? 'landHard' : 'land');
        }
        // Knees come up at the top of the flight; a running leap keeps the stride phase.
        const up = Math.max(0, Math.min(1, this.vy / JUMP_V));
        p.tuck = this.fromSprint ? 0.12 + 0.15 * (1 - up) : 0.25 + 0.2 * (1 - Math.abs(this.vy) / JUMP_V);
        p.freeze = this.fromSprint ? 0.3 : 0.12;
        p.pitch = this.fromSprint ? 0.12 : 0.04;
        break;
      }
      case 'land': {
        const d = 0.22;
        const k = 1 - this.t / d;
        p.tuck = 0.32 * Math.max(0, k) * (speed > 3 ? 0.6 : 1);
        p.freeze = null;
        p.pitch = 0.06 * Math.max(0, k);
        if (this.t >= d) this.act = 'none';
        break;
      }
      case 'hard': {
        const d = 0.7;
        p.tuck = 0.55 * Math.sin(Math.min(1, this.t / d) * Math.PI) + 0.1 * (1 - this.t / d);
        p.pitch = 0.15 * Math.sin(Math.min(1, this.t / d) * Math.PI);
        if (this.t >= d) this.act = 'none';
        break;
      }
      case 'roll': {
        // Shoulder roll: drop, tuck tight, one full turn about the hips, come up running.
        const d = 0.75;
        const u = Math.min(1, this.t / d);
        const turn = u < 0.12 ? 0 : u > 0.88 ? 1 : (u - 0.12) / 0.76;
        p.pitch = turn * Math.PI * 2;
        p.tuck = Math.sin(Math.min(1, u * 1.15) * Math.PI) * 0.85;
        p.freeze = 0.1;
        // The hips stay near the ground while upside down.
        this.lift = -0.12 * Math.sin(turn * Math.PI);
        if (this.t >= d) {
          this.act = 'none';
          this.lift = 0;
        }
        break;
      }
      case 'vault': {
        const d = this.vault.dur;
        const u = Math.min(1, this.t / d);
        // Up over the top (hands on it), across, and down the other side.
        const arc = Math.sin(u * Math.PI);
        this.lift = (this.vault.top + 0.08) * Math.min(1, arc * 1.4);
        p.tuck = 0.55 * arc;
        p.freeze = 0.2;
        p.pitch = 0.25 * arc;
        if (this.t >= d) {
          this.act = 'none';
          this.lift = 0;
          this.events.push('land');
        }
        break;
      }
      case 'climb': {
        const e = this.ext;
        if (!e) {
          this.act = 'none';
          break;
        }
        this.lift = e.lift;
        p.tuck = e.tuck;
        p.pitch = e.pitch;
        p.freeze = e.freeze;
        break;
      }
      default:
        p.tuck = 0;
        p.freeze = null;
        p.pitch = 0;
        this.lift = 0;
    }
    if (this.act === 'none') {
      p.tuck = 0;
      p.freeze = null;
      p.pitch = 0;
    }
    p.lift = this.lift;
    // Over a vault the core must let the player through the obstacle; in the air, keep the momentum.
    const air = this.act === 'air' || this.act === 'vault' || this.act === 'climb';
    let clear = this.act === 'vault' ? this.vault.top + 0.1 : Math.max(0, this.lift);
    // Up on something: walls up to the feet are passed over (the edge one stands by included).
    if (this.base > 0.01) clear += this.base + 0.03 + (this.act === 'air' ? this.pass : 0) + this.gate;
    if (this.act === 'climb' && this.ext) this.game.set_player_air(clear, true, this.ext.vx, this.ext.vz);
    else {
      const forced = this.act === 'vault' || this.act === 'roll';
      const ps = forced ? this.pushSpeed * (this.act === 'roll' ? 1 - 0.4 * Math.min(1, this.t / 0.75) : 1) : 0;
      if (this.glide && this.act === 'air') this.game.set_player_air(clear, true, this.glide.vx || 1e-4, this.glide.vz);
      else this.game.set_player_air(clear, air, Math.sin(this.dir) * ps, Math.cos(this.dir) * ps);
    }

    // Sprint feel: the camera widens and drops into a shoulder-heavy bob in step with the stride.
    const sprint = this.act === 'none' || this.act === 'land' ? boost * Math.min(1, speed / 4) : this.wasSprint;
    this.wasSprint = sprint;
    this.fov += (sprint * 10 - this.fov) * Math.min(1, dt * 3);
    const step = heroU * Math.PI * 4; // two footfalls per gait cycle
    this.bob = sprint * 0.055 * Math.abs(Math.sin(step)) - sprint * 0.03;
    this.camRoll = sprint * 0.012 * Math.sin(heroU * Math.PI * 2);
    this.kick *= Math.max(0, 1 - dt * 8);
  }
}
