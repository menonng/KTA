// The Han up close: everything past the bank's guard rail and off the bridge decks. Loaded with
// the river (after the first frames), it takes the player over from the core whenever they are
// on the bank's slope, walk and steps, in the air over them or in the water (the core's single
// ground level has no such place: the core is put in "driving" mode and only told where the
// player is, as for a car).
//
//   on the bank   walking on the 1:2 slope, the riverside walk and the steps (render/hanriver.ts
//                 bankFloor), jumping; Space by the rail climbs back over it onto the land.
//   falling       off a bridge deck or the bank's top (vaulting the parapet or rail): hurt by the
//                 height on landing on concrete, much less going into the water.
//   swimming      at the surface: WASD (with the camera), Shift to swim hard while stamina lasts;
//                 a front crawl, treading water when still. Bridge piers are in the way.
//   diving        Ctrl goes under (held: deeper), Space comes up; breath runs down under water and
//                 then health. The screen turns murky green under the surface.
//   climbing out  at the bank's steps, the islands' shelving shores or any low edge: swim into it.
//   a car         driven off where the bank has no rail (the docks) runs down the slope into the
//                 water, floats for a few seconds, then goes down; F gets out (into the water),
//                 staying in costs breath once it is under. A car that sinks is lost.
//
// While in the water no weapon but a handgun at the surface can be used. The police lose sight
// of a swimmer (play.ts counts anyone 2 m below the street as hidden) and wait where they last
// saw them.
import * as THREE from 'three';
import type { Game } from '../wasm/kta_wasm.js';
import { BANK_EDGE, DOCK_TOP, Y_WATER, bankFloor, type HanRiver } from '../render/hanriver';
import { BIT } from '../platform/input';
import { addSwimClips } from '../render/swimclips';
import { WaterFx } from '../render/splash';
import { WaterAudio } from '../audio/water';
import type { Play } from './play';
import type { Moves } from './moves';
import type { People } from '../render/humans';
import type { Audio } from '../audio/audio';
import type { Hud } from '../hud/hud';
import type { WeaponId } from './arsenal';
import { Boats } from '../sim/boats';
import { fallDamage, waterDamage } from './durable';

type Mode = 'off' | 'bank' | 'air' | 'swim' | 'dive' | 'climb' | 'boat';

/** Feet while swimming at the surface (the head and shoulders out). */
const FLOAT = Y_WATER - 1.1;
const G = 9.8;
const SWIM_V = 1.25, SPRINT_V = 2.1, DIVE_V = 1.1, DIVE_FAST = 1.7;
/** Seconds of breath under water, of hard swimming. */
const BREATH_S = 32, STAMINA_S = 22;
const BODY_R = 0.35;
/** Shallower than this (floor above the feet of someone standing) the swimmer stands up. */
const STAND_DEPTH = 1.25;

interface Deps {
  game: Game;
  han: HanRiver;
  play: Play;
  moves: Moves;
  people: People;
  audio: Audio;
  hud: Hud;
  scene: THREE.Scene;
}

interface Sink {
  /** the player's car (while they are in it) or the car left sinking */
  car: { x: number; z: number; yaw: number; v: number; y?: number; pitch?: number; t: number };
  x: number;
  z: number;
  vx: number;
  vz: number;
  y: number;
  vy: number;
  /** seconds since it reached the water (-1: still on the slope) */
  wet: number;
}

export class River {
  mode: Mode = 'off';
  x = 0;
  z = 0;
  /** feet height */
  y = 0;
  vy = 0;
  vx = 0;
  vz = 0;
  yaw = 0;
  breath = 1;
  stamina = 1;
  /** 0..1: the camera is under the water (screen tint) */
  under = 0;
  /** the player's car going into the water, or null */
  sink: Sink | null = null;
  readonly fx: WaterFx;
  readonly snd: WaterAudio;
  /** the boats at the landings (sim/boats.ts) */
  readonly boats: Boats;
  /** Extra control from outside (boats board / leave the water through these). */
  suspended = false;
  private strokeU = 0;
  private strokeT = 0;
  private bubbleT = 0;
  private hurtT = 0;
  private topY = 0;
  private climb = { t: 0, dur: 0.7, x0: 0, z0: 0, y0: 0, x1: 0, z1: 0, y1: 0, land: false, over: false };
  private moveK = 0;
  private divePitch = 0;
  private gauge: HTMLDivElement;
  private bars: [HTMLDivElement, HTMLDivElement];
  private veil: HTMLDivElement;
  private ceiling: THREE.Mesh;
  private wantDive = false;
  private log: string[] = [];

  constructor(private d: Deps) {
    this.fx = new WaterFx(d.scene);
    this.snd = new WaterAudio(d.audio);
    this.boats = new Boats(d.han, d.scene, this.fx, this.snd);
    // Breath and stamina: two thin bars above the minimap's corner, only while they matter.
    this.gauge = document.createElement('div');
    Object.assign(this.gauge.style, { position: 'fixed', left: '50%', bottom: '92px', transform: 'translateX(-50%)', width: '180px', display: 'none', zIndex: '20', pointerEvents: 'none', font: '11px sans-serif', color: '#e8eef0', textShadow: '0 1px 2px #000' });
    const bar = (label: string, col: string) => {
      const row = document.createElement('div');
      Object.assign(row.style, { display: 'flex', alignItems: 'center', gap: '6px', margin: '3px 0' });
      const l = document.createElement('span');
      l.textContent = label;
      l.style.width = '34px';
      const track = document.createElement('div');
      Object.assign(track.style, { flex: '1', height: '6px', background: 'rgba(10,16,20,0.55)', borderRadius: '3px', overflow: 'hidden' });
      const fill = document.createElement('div');
      Object.assign(fill.style, { height: '100%', width: '100%', background: col });
      track.appendChild(fill);
      row.append(l, track);
      this.gauge.appendChild(row);
      return fill;
    };
    this.bars = [bar('숨', '#8fd0e0'), bar('지구력', '#d9be72')];
    document.body.appendChild(this.gauge);
    // Under water: a murky green-brown veil, darker towards the edges (no new shader).
    this.veil = document.createElement('div');
    Object.assign(this.veil.style, { position: 'fixed', inset: '0', pointerEvents: 'none', display: 'none', zIndex: '4', background: 'radial-gradient(ellipse at 50% 30%, rgba(52,86,70,0.55) 0%, rgba(22,44,38,0.82) 60%, rgba(8,20,18,0.95) 100%)', backdropFilter: 'blur(2px)' });
    document.body.appendChild(this.veil);
    // The surface seen from below: a dim, rippled ceiling that follows the camera.
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d')!;
    g.fillStyle = '#3d6a5c';
    g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 60; i++) {
      g.strokeStyle = `rgba(150,196,170,${0.08 + (i % 5) * 0.03})`;
      g.lineWidth = 1 + (i % 3);
      g.beginPath();
      const x = (i * 37) % 128, y = (i * 53) % 128;
      g.ellipse(x, y, 10 + (i % 7) * 3, 5 + (i % 4) * 2, i, 0, Math.PI * 2);
      g.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(30, 30);
    tex.colorSpace = THREE.SRGBColorSpace;
    this.ceiling = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false, transparent: true, opacity: 0.9, depthWrite: false }));
    this.ceiling.rotation.x = -Math.PI / 2;
    this.ceiling.visible = false;
    d.scene.add(this.ceiling);
  }

  get active() {
    return this.mode !== 'off';
  }

  get inWater() {
    return this.mode === 'swim' || this.mode === 'dive';
  }

  // ------------------------------------------------------------------------------------------

  private floorAt(x: number, z: number) {
    const s = this.d.han.mouthFloor(x, z), h = bankFloor(this.d.han.sdf(x, z));
    const b = s < h ? s : h; // (a stream's channel opening into the river; NaN: none)
    const i = this.d.han.islandFloor(x, z);
    const f = i === null ? b : Math.max(b, i);
    return this.d.han.dockAt(x, z) ? Math.max(f, DOCK_TOP) : f;
  }

  /** Is the rail between the land and (x, z)? (inside its line, not where a deck crosses) */
  private railAt(x: number, z: number) {
    return this.d.han.sdf(x, z) < 0.75 && !(this.d.han.mouthFloor(x, z) < 0) && !this.d.han.onDeck(x, z, 0.4, undefined, 0);
  }

  /** Unit vector pointing up the field (towards the river); [0, 0] where it is flat. */
  private grad(x: number, z: number): [number, number] {
    const h = this.d.han;
    const gx = h.sdf(x + 1, z) - h.sdf(x - 1, z), gz = h.sdf(x, z + 1) - h.sdf(x, z - 1);
    const l = Math.hypot(gx, gz);
    return l > 1e-4 ? [gx / l, gz / l] : [0, 0];
  }

  private hurt(n: number) {
    if (n <= 0) return;
    (this.d.play as unknown as { damage(n: number, soak: number): void }).damage(n, 0);
  }

  private note(s: string) {
    this.log.push(s);
    if (this.log.length > 30) this.log.shift();
  }

  private enter(pv: Float32Array, lift: number, vy: number) {
    const { game, moves } = this.d;
    addSwimClips((this.d.people as unknown as { hero: { kind: Parameters<typeof addSwimClips>[0] } }).hero.kind);
    this.x = pv[0];
    this.z = pv[2];
    this.y = pv[1] + lift;
    this.vy = vy;
    this.yaw = pv[3];
    this.vx = Math.sin(pv[3]) * pv[4];
    this.vz = Math.cos(pv[3]) * pv[4];
    this.topY = this.y;
    moves.act = 'none';
    moves.lift = 0;
    moves.vy = 0;
    game.set_player_air(0, false, 0, 0);
    game.set_driving(true);
    const f = this.floorAt(this.x, this.z);
    this.mode = this.y > f + 0.05 ? 'air' : 'bank';
    this.note(`enter ${this.mode} y=${this.y.toFixed(2)} sdf=${this.d.han.sdf(this.x, this.z).toFixed(1)}`);
  }

  /** Let go of the player, wherever he is put next (play/testmode.ts). */
  drop() {
    if (this.mode === 'boat') this.boats.leave();
    if (this.mode !== 'off') this.exit(null);
  }

  /** Back to the core: on the land at (x, z) (spawn), or just let go (teleported, respawned). */
  private exit(spawnAt: [number, number] | null) {
    const { game } = this.d;
    this.mode = 'off';
    game.set_driving(false);
    if (spawnAt) game.spawn(spawnAt[0], spawnAt[1]);
    this.under = 0;
    this.note('exit');
  }

  /** Put the player into the water at (x, z) (debug dunk, out of a sinking car or a boat). */
  dunk(x: number, z: number, pv: Float32Array, y = FLOAT) {
    if (this.mode === 'off') {
      pv[0] = x;
      pv[2] = z;
      this.enter(pv, 0, 0);
    }
    this.x = x;
    this.z = z;
    this.y = y;
    this.vy = 0;
    this.vx = this.vz = 0;
    this.mode = 'swim';
    this.d.game.place_player(x, z, this.yaw, 0);
    pv[1] = y;
  }

  // ------------------------------------------------------------------------------------------

  /** Keys while in the river: true when taken. */
  key(code: string, pv: Float32Array): boolean {
    if (this.suspended) return false;
    const { play } = this.d;
    if (this.sink && play.car && code === 'KeyF') {
      this.leaveCar(pv);
      return true;
    }
    if (this.mode === 'off') return code === 'Space' && this.vault(pv);
    if (code === 'KeyF') {
      if (this.mode === 'boat') {
        this.leaveBoat(pv);
        return true;
      }
      const b = (this.mode === 'bank' || this.mode === 'swim') && this.boats.near(this.x, this.z);
      if (b) {
        this.boats.board(b);
        this.mode = 'boat';
        this.vx = this.vz = this.vy = 0;
        this.d.hud.toast(`${b.name} · W/S 가속·후진 · A/D 방향 · F 내리기`, 2600);
        this.note(`board ${b.i}`);
        return true;
      }
    }
    if (this.mode === 'boat') return code === 'Space' || code === 'ControlLeft' || code === 'KeyC' || code === 'Tab';
    if (code === 'Space') {
      if (this.mode === 'bank') {
        if (!this.tryClimbOver()) {
          this.vy = 3.7;
          this.mode = 'air';
          this.topY = this.y;
          this.d.moves.events.push('jump');
        }
      } else if (this.mode === 'swim') this.tryClimbOut(true);
      return true;
    }
    if (code === 'ControlLeft' || code === 'KeyC') {
      if (this.mode === 'swim') this.wantDive = true;
      return this.mode !== 'bank';
    }
    if (code === 'KeyF' || code === 'Tab') return this.inWater;
    return false;
  }

  /** Swimmers keep their hands for swimming: a handgun at the surface at most. */
  blocksWeapon(w: WeaponId) {
    if (this.mode === 'off' || this.mode === 'bank' || this.suspended) return false;
    if (this.mode === 'boat') return !(w === 'pistol' || w === 'revolver' || w === 'smg');
    if (this.mode === 'swim' && (w === 'pistol' || w === 'revolver')) return false;
    return true;
  }

  /**
   * Space on the land by the bank's rail, or on a bridge deck by its edge, facing the river: over
   * the rail onto the slope, or over the parapet and down into the water (the core's walls stop
   * anyone walking through either; its jump does not clear 1.1 m).
   */
  private vault(pv: Float32Array): boolean {
    const { game, han, play } = this.d;
    if (play.driving || play.state !== 'play' || game.underground() || pv[1] < -1) return false;
    const x = pv[0], z = pv[2], fx = Math.sin(pv[3]), fz = Math.cos(pv[3]);
    let tx = 0, tz = 0;
    // (a deck counts at the feet's height: one overhead has no edge here)
    const on = (x: number, z: number, pad = 0) => han.onDeck(x, z, pad, undefined, pv[1]);
    const deck = on(x, z);
    if (deck) {
      // the edge within 1.6 m ahead, and the river field (not the park under an approach) beyond it
      let d = 0;
      while (d < 1.6 && on(x + fx * d, z + fz * d)) d += 0.1;
      if (d >= 1.6) return false;
      tx = x + fx * (d + 0.7);
      tz = z + fz * (d + 0.7);
      if (on(tx, tz) || han.sdf(tx, tz) < 0.8) return false;
    } else {
      const s = han.sdf(x, z);
      if (s < -1.3 || s > 0.8 || on(x, z, 0.4)) return false;
      const [gx, gz] = this.grad(x, z);
      if (fx * gx + fz * gz < 0.5) return false;
      // to just past the coping, on the slope
      const k = 1.6 - s;
      tx = x + gx * k;
      tz = z + gz * k;
      if (on(tx, tz, 0.4)) return false;
    }
    this.enter(pv, 0, 0);
    this.yaw = Math.atan2(tx - x, tz - z);
    this.startClimb(tx, tz, Math.max(this.floorAt(tx, tz), deck ? this.y : Math.min(this.y, 0)), false, 0.7, true);
    this.d.moves.events.push('jump');
    this.note(`vault ${deck ? 'parapet' : 'rail'}`);
    return true;
  }

  /** Space by the rail on the river side: over it onto the land. */
  private tryClimbOver() {
    const s = this.d.han.sdf(this.x, this.z);
    if (s > 1.8 || this.y < -0.6) return false;
    const [gx, gz] = this.grad(this.x, this.z);
    if (!gx && !gz) return false;
    // to 0.9 m inside the bank top
    const k = s + 0.9;
    this.startClimb(this.x - gx * k, this.z - gz * k, 0, true, 0.85);
    return true;
  }

  /** At a low edge (a step, a shelving shore): out onto it. */
  private tryClimbOut(asked: boolean): boolean {
    const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
    for (const reach of [0.7, 1.1]) {
      const x = this.x + fx * reach, z = this.z + fz * reach;
      const f = this.floorAt(x, z);
      const up = f - this.y;
      if (up > 0.3 && up < 1.55 && f > Y_WATER - 0.6) {
        // a little further on, so the feet are on it
        const x1 = this.x + fx * (reach + 0.4), z1 = this.z + fz * (reach + 0.4);
        const f1 = Math.max(f, this.floorAt(x1, z1));
        if (f1 - this.y > 1.7) continue;
        this.startClimb(x1, z1, f1, false, 0.75);
        return true;
      }
    }
    if (asked) this.d.hud.toast('여기서는 올라갈 수 없습니다 · 계단이나 낮은 물가로 헤엄쳐 가세요', 1500);
    return false;
  }

  /** `over`: a vault from the land over the rail or a bridge's parapet (higher arc, then the air). */
  private startClimb(x1: number, z1: number, y1: number, land: boolean, dur: number, over = false) {
    this.climb = { t: 0, dur, x0: this.x, z0: this.z, y0: this.y, x1, z1, y1, land, over };
    this.mode = 'climb';
    this.vx = this.vz = this.vy = 0;
    this.d.moves.events.push('clamber');
    if (!land && this.y < Y_WATER) this.snd.stroke(1.4);
  }

  // ------------------------------------------------------------------------------------------

  /**
   * Once a frame after the core's step. `bits`/`fx, fz`: movement keys and the camera's forward;
   * `ctrl`, `space`: held. Returns nothing; the player's place is written to the core and `pv`.
   */
  update(dt: number, pv: Float32Array, bits: number, fx: number, fz: number, ctrl: boolean, space: boolean, rideBusy: boolean, camera: THREE.Camera) {
    const { game, han, play } = this.d;
    this.fx.update(dt, camera);
    if (this.suspended) return;
    this.carStep(dt, pv);
    if (this.mode === 'off') {
      this.boats.update(dt, 0, pv[0], pv[2]);
      if (play.driving || play.state !== 'play' || rideBusy || game.underground()) return;
      // (out of a stream's channel into the river, on foot or wading)
      if (pv[1] < -1 && !(han.mouthFloor(pv[0], pv[2]) < pv[1] + 0.6)) return;
      if (han.sdf(pv[0], pv[2]) <= 0.8 || han.onDeck(pv[0], pv[2], 0.15, undefined, pv[1])) return;
      this.enter(pv, Math.max(0, this.d.moves.lift), this.d.moves.act === 'air' ? this.d.moves.vy : 0);
    }
    // Moved by something else (a teleport, a respawn, a car taken): let go.
    if (play.driving || play.state !== 'play' || Math.hypot(pv[0] - this.x, pv[2] - this.z) > 2.5) {
      if (this.mode === 'boat') this.boats.leave();
      this.d.people.heroSeat = null;
      this.exit(null);
      this.boats.update(dt, 0, pv[0], pv[2]);
      return;
    }
    if (this.mode === 'boat') {
      const knock = this.boats.update(dt, bits, this.x, this.z);
      if (knock > 7) this.hurt((knock - 7) * 3);
      const b = this.boats.aboard!;
      const s = this.boats.seat(b);
      this.x = s.x;
      this.z = s.z;
      this.y = s.y;
      this.yaw = s.yaw;
      game.place_player(s.x, s.z, s.yaw, 0);
      pv[1] = s.y;
      this.d.people.heroSeat = { x: s.x, y: s.y, z: s.z, yaw: s.yaw, sit: b.kind === 'duck', lean: -b.roll, pitch: b.pitch };
      this.showGauge();
      return;
    }
    this.boats.update(dt, 0, pv[0], pv[2]);
    let mx = 0, mz = 0;
    if (bits & BIT.FWD) (mx += fx), (mz += fz);
    if (bits & BIT.BACK) (mx -= fx), (mz -= fz);
    if (bits & BIT.RIGHT) (mx -= fz), (mz += fx);
    if (bits & BIT.LEFT) (mx += fz), (mz -= fx);
    const ml = Math.hypot(mx, mz);
    if (ml > 1e-4) (mx /= ml), (mz /= ml);
    const run = (bits & BIT.RUN) !== 0 && ml > 0;
    switch (this.mode) {
      case 'bank':
        this.bankStep(dt, mx, mz, run);
        break;
      case 'air':
        this.airStep(dt, mx, mz);
        break;
      case 'swim':
        this.swimStep(dt, mx, mz, run);
        break;
      case 'dive':
        this.diveStep(dt, mx, mz, run, ctrl, space);
        break;
      case 'climb':
        this.climbStep(dt);
        break;
    }
    if (this.mode === 'off') return;
    // breath: down under water, back at the surface; out of it, health goes
    const submerged = this.mode === 'dive';
    if (submerged) this.breath = Math.max(0, this.breath - dt / BREATH_S * (run ? 1.6 : 1));
    else if (!this.sink || !play.car) this.breath = Math.min(1, this.breath + dt / 4);
    if (this.breath <= 0) {
      this.hurtT += dt;
      if (this.hurtT > 0.5) {
        this.hurtT = 0;
        this.hurt(5);
        this.snd.bubbles(3);
      }
    }
    const sp = Math.hypot(this.vx, this.vz);
    game.place_player(this.x, this.z, this.yaw, this.mode === 'bank' ? sp : 0);
    pv[1] = this.y;
    // swimming noises and ripples
    if (this.inWater) {
      const moving = sp > 0.3;
      this.strokeU = (this.strokeU + dt * (moving ? sp / 1.65 : 0.7)) % 1;
      this.strokeT -= dt;
      if (this.mode === 'swim' && this.strokeT <= 0) {
        this.strokeT = moving ? 0.66 / Math.max(0.8, sp / SWIM_V) : 1.3;
        if (moving) this.snd.stroke(sp > 1.6 ? 1.2 : 0.8);
        this.fx.ring(this.x + Math.sin(this.yaw) * 0.6, Y_WATER + 0.03, this.z + Math.cos(this.yaw) * 0.6, 0.3, moving ? 1.6 : 1.0, moving ? 1.4 : 1.8, moving ? 0.5 : 0.3);
        if (moving && sp > 1.6) this.fx.splash(this.x + Math.sin(this.yaw) * 0.7, Y_WATER + 0.05, this.z + Math.cos(this.yaw) * 0.7, 0.12);
      }
      if (submerged && (this.bubbleT -= dt) <= 0) {
        this.bubbleT = 1.2 + Math.random() * 1.5;
        this.snd.bubbles(2 + Math.round(Math.random() * 3));
      }
    }
    this.showGauge();
  }

  private bankStep(dt: number, mx: number, mz: number, run: boolean) {
    const f0 = this.floorAt(this.x, this.z);
    // wading where the floor is under water
    const wet = Math.max(0, Y_WATER - f0);
    const sp = (run ? 3.4 : 1.4) * (wet > 0.3 ? 0.55 : 1);
    this.vx += (mx * sp - this.vx) * Math.min(1, dt * 8);
    this.vz += (mz * sp - this.vz) * Math.min(1, dt * 8);
    // walking into a low face (from the water's edge up onto the bottom step): up onto it
    if (this.moveXZ(dt, wet > 0.3) && (mx || mz) && this.y < Y_WATER + 0.5 && this.tryClimbOut(false)) return;
    const f = this.floorAt(this.x, this.z);
    if (f < this.y - 0.62) {
      // off the edge of the walk or the last step
      this.mode = 'air';
      this.vy = 0;
      this.topY = this.y;
    } else {
      this.y += (f - this.y) * Math.min(1, dt * 14);
      if (Math.abs(f - this.y) < 0.01) this.y = f;
    }
    // back over the rail where a bridge crosses (no rail there), onto the land
    const s = this.d.han.sdf(this.x, this.z);
    if (s < 0.55 && this.d.han.mouthFloor(this.x, this.z) < 0) {
      // up a stream: on its bed or terrace, the core's again
      this.exit(null);
      this.d.game.place_player(this.x, this.z, this.yaw, Math.hypot(this.vx, this.vz));
      return;
    }
    if (s < 0.55 && this.y > -0.4) return this.exit([this.x, this.z]);
    // deep enough to swim
    if (Y_WATER - this.floorAt(this.x, this.z) > STAND_DEPTH && this.y <= Y_WATER) this.toSwim(0);
    if (Math.hypot(this.vx, this.vz) > 0.2) this.turn(Math.atan2(this.vx, this.vz), dt, 12);
  }

  private airStep(dt: number, mx: number, mz: number) {
    this.vx += mx * dt * 0.8;
    this.vz += mz * dt * 0.8;
    this.vy -= G * dt;
    const y0 = this.y;
    this.y += this.vy * dt;
    this.topY = Math.max(this.topY, this.y);
    this.moveXZ(dt, true);
    const f = this.floorAt(this.x, this.z);
    const deep = Y_WATER - f > STAND_DEPTH;
    if (deep && this.y <= Y_WATER && y0 > Y_WATER - 0.01) {
      // into the water: hurt only from a real height
      const h = this.topY - Y_WATER, v = -this.vy;
      this.fx.splash(this.x, Y_WATER + 0.05, this.z, Math.min(2, 0.4 + h * 0.12), this.vx, this.vz);
      this.snd.splash(Math.min(1, 0.25 + h * 0.08));
      this.hurt(waterDamage(h));
      this.note(`water h=${h.toFixed(1)} v=${v.toFixed(1)}`);
      this.toSwim(v);
      return;
    }
    if (this.y <= f) {
      const h = this.topY - f;
      this.y = f;
      this.vy = 0;
      this.mode = 'bank';
      if (h > 3.2) {
        this.hurt(fallDamage(h));
        this.d.moves.events.push('landHard');
        this.d.play.shake = Math.max(this.d.play.shake, Math.min(0.6, h * 0.05));
      } else if (h > 0.4) this.d.moves.events.push('land');
      this.note(`land h=${h.toFixed(1)}`);
      if (f < Y_WATER) this.snd.splash(0.2);
    }
  }

  private toSwim(plunge: number) {
    this.mode = 'swim';
    // a plunge carries the body under; it bobs back up (swimStep's buoyancy)
    this.vy = -Math.min(6, plunge * 0.45);
    this.vx *= 0.3;
    this.vz *= 0.3;
  }

  private swimStep(dt: number, mx: number, mz: number, run: boolean) {
    const can = run && this.stamina > 0.02;
    this.stamina = can ? Math.max(0, this.stamina - dt / STAMINA_S) : Math.min(1, this.stamina + dt / 10);
    const sp = can ? SPRINT_V : SWIM_V;
    this.vx += (mx * sp - this.vx) * Math.min(1, dt * 2.2);
    this.vz += (mz * sp - this.vz) * Math.min(1, dt * 2.2);
    // buoyancy: a damped spring to the floating height
    this.vy += ((FLOAT - this.y) * 9 - this.vy * 4.5) * dt;
    this.y += this.vy * dt;
    this.y = Math.max(this.y, this.floorAt(this.x, this.z) + 0.2);
    if (this.moveXZ(dt, true) && mx * Math.sin(this.yaw) + mz * Math.cos(this.yaw) > 0.5) this.tryClimbOut(false);
    if (Math.hypot(this.vx, this.vz) > 0.15) this.turn(Math.atan2(this.vx, this.vz), dt, 4);
    // standing depth (a shelving island shore)
    const f = this.floorAt(this.x, this.z);
    if (Y_WATER - f < STAND_DEPTH - 0.1 && this.mode === 'swim') {
      this.mode = 'bank';
      this.y = Math.max(this.y, f);
    }
    if (this.wantDive) {
      this.wantDive = false;
      if (Y_WATER - f > 2.4) {
        this.mode = 'dive';
        this.vy = -1.2;
        this.snd.splash(0.15);
        this.fx.splash(this.x, Y_WATER + 0.05, this.z, 0.2);
      }
    }
  }

  private diveStep(dt: number, mx: number, mz: number, run: boolean, ctrl: boolean, space: boolean) {
    const can = run && this.stamina > 0.02;
    this.stamina = can ? Math.max(0, this.stamina - dt / STAMINA_S) : Math.min(1, this.stamina + dt / 14);
    const sp = can ? DIVE_FAST : DIVE_V;
    this.vx += (mx * sp - this.vx) * Math.min(1, dt * 2);
    this.vz += (mz * sp - this.vz) * Math.min(1, dt * 2);
    const want = space ? 1.4 : ctrl ? -1.0 : 0.3;
    this.vy += (want - this.vy) * Math.min(1, dt * 2.5);
    this.y += this.vy * dt;
    const f = this.floorAt(this.x, this.z);
    if (this.y < f + 0.25) {
      this.y = f + 0.25;
      this.vy = Math.max(0, this.vy);
    }
    this.moveXZ(dt, true);
    if (Math.hypot(this.vx, this.vz) > 0.15) this.turn(Math.atan2(this.vx, this.vz), dt, 3);
    this.divePitch += (Math.max(-0.7, Math.min(0.7, -this.vy * 0.5)) - this.divePitch) * Math.min(1, dt * 4);
    if (this.y >= FLOAT) {
      this.y = FLOAT;
      this.mode = 'swim';
      this.vy = 0.4;
      if (this.breath < 0.7) this.snd.gasp();
      this.fx.splash(this.x, Y_WATER + 0.05, this.z, 0.15);
    }
  }

  private climbStep(dt: number) {
    const c = this.climb;
    c.t += dt;
    const u = Math.min(1, c.t / c.dur);
    const e = u * u * (3 - 2 * u);
    this.x = c.x0 + (c.x1 - c.x0) * e;
    this.z = c.z0 + (c.z1 - c.z0) * e;
    const peak = Math.max(c.y0, c.y1) + (c.land || c.over ? 1.25 : 0.25);
    this.y = u < 0.5 ? c.y0 + (peak - c.y0) * Math.sin(u * Math.PI) : c.y1 + (peak - c.y1) * Math.sin(u * Math.PI);
    if (u >= 1) {
      this.y = c.y1;
      if (c.land) return this.exit([c.x1, c.z1]);
      if (c.over) {
        // over the top: whatever is below (the slope, or the river from a deck) is fallen onto
        this.mode = 'air';
        this.topY = this.y;
        this.vy = 0;
        this.vx = Math.sin(this.yaw) * 1.2;
        this.vz = Math.cos(this.yaw) * 1.2;
        return;
      }
      this.mode = 'bank';
      if (c.y0 < Y_WATER) this.fx.ring(c.x0, Y_WATER + 0.03, c.z0, 0.3, 1.8, 1.4, 0.5);
    }
  }

  /** Move by the velocity, kept out of piers, the rail (from the river side) and walls of the bank. Returns true if blocked. */
  private moveXZ(dt: number, inWater: boolean): boolean {
    const nx = this.x + this.vx * dt, nz = this.z + this.vz * dt;
    const s0 = this.d.han.sdf(this.x, this.z);
    const ok = (x: number, z: number) => {
      // the rail stops anyone going back towards the land (never someone already past it)
      if (this.y < 1.3 && this.railAt(x, z) && this.d.han.sdf(x, z) < s0) return false;
      if (this.d.han.pierAt(x, z, BODY_R) && this.y < Y_WATER + 1.5) return false;
      if (this.y < Y_WATER + 0.3 && this.boats.hullAt(x, z, BODY_R)) return false;
      const f = this.floorAt(x, z);
      // a face too high to step up (the bank's last step from the water, the slope's toe); a
      // swimmer floats over anything that stays under the surface
      if (this.mode === 'swim') return f < Y_WATER - 0.2;
      if (f > this.y + (inWater ? 0.3 : 0.65)) return false;
      return true;
    };
    if (ok(nx, nz)) {
      this.x = nx;
      this.z = nz;
      return false;
    }
    if (ok(nx, this.z)) this.x = nx;
    else if (ok(this.x, nz)) this.z = nz;
    else {
      this.vx *= 0.5;
      this.vz *= 0.5;
    }
    return true;
  }

  private turn(want: number, dt: number, rate: number) {
    let e = want - this.yaw;
    e = Math.atan2(Math.sin(e), Math.cos(e));
    this.yaw += e * Math.min(1, dt * rate);
  }

  // ------------------------------------------------------------------------------------------
  // The player's car going into the water

  private carStep(dt: number, pv: Float32Array) {
    const { han, play } = this.d;
    const c = play.car as unknown as Sink['car'] & { under?: boolean } | null;
    if (!this.sink) {
      if (!c || play.state !== 'play' || c.under) return;
      if (han.sdf(c.x, c.z) < 1.0 || han.onDeck(c.x, c.z, 0, undefined, c.y ?? 0)) return;
      const sp = c.v;
      this.sink = { car: c, x: c.x, z: c.z, vx: Math.sin(c.yaw) * sp, vz: Math.cos(c.yaw) * sp, y: c.y ?? 0, vy: 0, wet: -1 };
      addSwimClips((this.d.people as unknown as { hero: { kind: Parameters<typeof addSwimClips>[0] } }).hero.kind);
      this.note('car over the edge');
    }
    const s = this.sink;
    const inside = play.car === (s.car as unknown);
    if (play.state !== 'play') return;
    // down the slope, across the walk, off the steps; then afloat, then down
    const f = this.floorAt(s.x, s.z);
    if (s.wet < 0) {
      s.vy -= G * dt;
      s.y += s.vy * dt;
      if (s.y <= f) {
        // on the slope: rolling down it, gaining speed
        s.y = f;
        s.vy = 0;
        const [gx, gz] = this.grad(s.x, s.z);
        const slope = f < -0.2 && f > -6.1 ? 4.4 : 0;
        s.vx += gx * slope * dt;
        s.vz += gz * slope * dt;
        s.vx *= 1 - Math.min(1, dt * 0.4);
        s.vz *= 1 - Math.min(1, dt * 0.4);
      }
      s.x += s.vx * dt;
      s.z += s.vz * dt;
      if (han.pierAt(s.x, s.z, 1.5)) (s.vx *= -0.3), (s.vz *= -0.3);
      if (s.y < Y_WATER + 0.2 && Y_WATER - f > 1.6) {
        s.wet = 0;
        this.fx.splash(s.x, Y_WATER + 0.05, s.z, 2, s.vx, s.vz);
        this.snd.splash(1);
        s.vy = Math.min(0, s.vy) * 0.3;
        if (inside) this.d.hud.toast('물에 빠졌습니다 · F: 차에서 빠져나오기', 3200);
      }
    } else {
      s.wet += dt;
      // afloat a few seconds (bobbing, nose going down), then filling and sinking to the bed
      const floatY = Y_WATER - 0.55 + 0.06 * Math.sin(s.wet * 2.3);
      const want = s.wet < 6 ? floatY : Math.max(f + 0.6, floatY - 0.12 * (s.wet - 6) * (s.wet - 6));
      s.y += (want - s.y) * Math.min(1, dt * 2);
      s.vx *= 1 - Math.min(1, dt * 0.9);
      s.vz *= 1 - Math.min(1, dt * 0.9);
      s.x += s.vx * dt;
      s.z += s.vz * dt;
      if (Math.random() < dt * (s.wet < 6 ? 3 : 6)) this.fx.ring(s.x + (Math.random() - 0.5) * 3, Y_WATER + 0.03, s.z + (Math.random() - 0.5) * 3, 0.2, 1.5, 1.2, 0.5);
      if (Math.random() < dt * 2 && s.wet > 4) this.snd.bubbles(2);
      if (inside && s.y < Y_WATER - 1.3) this.breath = Math.max(0, this.breath - dt / (BREATH_S * 0.8));
    }
    c && inside && Object.assign(c, { x: s.x, z: s.z, v: 0, y: s.y, pitch: s.wet < 0 ? Math.max(-0.45, Math.min(0.45, ((c.pitch ?? 0) * 0.9 + (f < -0.2 ? -0.42 : 0) * 0.1))) : Math.min(0.35, s.wet * 0.05) });
    if (inside) {
      this.d.game.place_player(s.x, s.z, (c as Sink['car']).yaw, 0);
      pv[1] = s.y;
      if (this.breath <= 0) {
        this.hurtT += dt;
        if (this.hurtT > 0.5) {
          this.hurtT = 0;
          this.hurt(6);
        }
      }
      this.showGauge();
    } else if (s.wet >= 0 && s.y <= f + 0.7) {
      this.sink = null;
    }
  }

  /** F in a car in the water: out through the window, into the water beside it. */
  private leaveCar(pv: Float32Array) {
    const { play } = this.d;
    const s = this.sink!;
    if (s.wet < 0) return this.d.hud.toast('아직 물에 닿지 않았습니다', 900);
    const c = s.car;
    const side = c.yaw + Math.PI / 2;
    const x = s.x + Math.sin(side) * 1.8, z = s.z + Math.cos(side) * 1.8;
    // off the vehicle as play.ts does, then the parked copy it leaves is taken away and sinks
    const p = play as unknown as { finishExit(x: number, z: number): void; left: Sink['car'][]; sinking: { c: Sink['car'] & { sinkT?: number }; y0: number }[]; d: { cars: { takeParked(c: unknown): void } } };
    p.finishExit(x, z);
    const parked = p.left.pop();
    if (parked) {
      p.d.cars.takeParked(parked);
      parked.y = s.y;
      (parked as { sinkT?: number }).sinkT = 0;
      p.sinking.push({ c: parked, y0: s.y });
    }
    this.d.hud.toast('차가 가라앉습니다 · 이 차는 잃었습니다', 2400);
    this.sink = null;
    this.dunk(x, z, pv, Math.min(FLOAT, s.y));
    this.mode = s.y < FLOAT - 0.4 ? 'dive' : 'swim';
    this.fx.splash(x, Y_WATER + 0.05, z, 0.4);
    this.snd.splash(0.35);
  }

  // ------------------------------------------------------------------------------------------

  /** Debug: straight to the helm of boat i. */
  boardAt(i: number, pv: Float32Array) {
    const b = this.boats.list[i];
    if (!b) return false;
    if (this.mode === 'boat') this.boats.leave();
    this.dunk(b.x, b.z, pv);
    this.boats.board(b);
    this.mode = 'boat';
    return true;
  }

  /** F at the helm: onto a pontoon or a step within reach, else over the side into the water. */
  private leaveBoat(pv: Float32Array) {
    const b = this.boats.leave()!;
    this.d.people.heroSeat = null;
    const hb = b.mesh.userData.beam / 2;
    const ca = Math.cos(b.yaw), sa = Math.sin(b.yaw);
    let to: [number, number, number] | null = null;
    for (const [lx, lz] of [[hb + 0.7, 0], [-hb - 0.7, 0], [hb + 1.2, 0.8], [-hb - 1.2, 0.8], [0, b.mesh.userData.len / 2 + 0.8]]) {
      const x = b.x + lx * ca + lz * sa, z = b.z - lx * sa + lz * ca;
      const f = this.floorAt(x, z);
      if (f > Y_WATER - 0.3 && f < Y_WATER + 1.8 && !this.boats.hullAt(x, z, 0.2)) {
        to = [x, z, f];
        break;
      }
    }
    if (to) {
      this.x = to[0];
      this.z = to[1];
      this.y = to[2];
      this.mode = 'bank';
      this.d.game.place_player(this.x, this.z, this.yaw, 0);
      pv[1] = this.y;
      this.d.moves.events.push('land');
    } else {
      const x = b.x + (hb + 0.8) * ca, z = b.z - (hb + 0.8) * sa;
      this.dunk(x, z, pv);
      this.fx.splash(x, Y_WATER + 0.05, z, 0.35);
      this.snd.splash(0.3);
    }
    this.note(`left boat ${b.i} -> ${this.mode}`);
  }

  /** The hero's pose for this frame (after main has set its own heroAction). */
  pose() {
    const { people, moves } = this.d;
    if (this.mode === 'off' || this.suspended) return;
    const p = moves.pose;
    const sp = Math.hypot(this.vx, this.vz);
    if (this.mode === 'swim') {
      this.moveK += ((sp > 0.35 ? 1 : 0) - this.moveK) * 0.12;
      const prone = this.moveK > 0.5;
      people.heroAction = { clip: prone ? 'swim' : 'tread', u: this.strokeU, w: 1 };
      p.pitch = prone ? 1.38 : 0.12;
      // the back at the surface when flat, the chin at it when upright
      p.lift = prone ? Y_WATER - 0.12 - 0.72 - this.y : Y_WATER - 1.42 - this.y;
      p.tuck = 0;
      p.freeze = null;
    } else if (this.mode === 'dive') {
      people.heroAction = { clip: 'dive', u: this.strokeU, w: 1 };
      p.pitch = 1.5 + this.divePitch;
      p.lift = 0;
      p.tuck = 0;
    } else if (this.mode === 'air') {
      const fall = this.topY - this.y;
      if (fall > 1.2) people.heroAction = { clip: 'flail', u: (performance.now() / 900) % 1, w: Math.min(1, (fall - 1.2) * 0.5) };
      p.pitch = 0;
      p.lift = 0;
    } else if (this.mode === 'climb') {
      const u = Math.min(1, this.climb.t / this.climb.dur);
      p.tuck = 0.55 * Math.sin(u * Math.PI);
      p.pitch = 0.3 * Math.sin(u * Math.PI);
      p.lift = 0;
    }
  }

  /** The view under the water: veil, the surface overhead, thicker air (after main's own settings). */
  atmo(post: { density: number; glow: THREE.Color; fogScale: number }, camera: THREE.Camera) {
    const cy = camera.position.y;
    const u = this.mode !== 'off' && !this.suspended && cy < Y_WATER - 0.05 ? 1 : 0;
    this.under = u;
    this.veil.style.display = u ? 'block' : 'none';
    this.ceiling.visible = !!u;
    if (u) {
      this.ceiling.position.set(camera.position.x, Y_WATER - 0.02, camera.position.z);
      // thick, dark olive-green water (the sky's colour is taken out of the haze)
      post.density = 0.09;
      post.fogScale = 0.03;
      post.glow.setRGB(0.012, 0.03, 0.024);
    }
  }

  private showGauge() {
    const show = (this.inWater || (this.sink && this.d.play.car)) && (this.breath < 0.999 || this.stamina < 0.999 || this.mode === 'dive');
    this.gauge.style.display = show ? 'block' : 'none';
    if (!show) return;
    this.bars[0].style.width = `${(this.breath * 100).toFixed(1)}%`;
    this.bars[0].style.background = this.breath < 0.25 ? '#d0705a' : '#8fd0e0';
    this.bars[1].style.width = `${(this.stamina * 100).toFixed(1)}%`;
  }

  /** Debug / test view. */
  state() {
    return {
      mode: this.mode,
      x: +this.x.toFixed(2),
      z: +this.z.toFixed(2),
      y: +this.y.toFixed(2),
      sdf: +this.d.han.sdf(this.x, this.z).toFixed(2),
      floor: +this.floorAt(this.x, this.z).toFixed(2),
      breath: +this.breath.toFixed(3),
      stamina: +this.stamina.toFixed(3),
      under: this.under,
      hp: Math.round(this.d.play.hp),
      stars: this.d.play.stars,
      car: this.sink ? { y: +this.sink.y.toFixed(2), wet: +this.sink.wet.toFixed(1), inside: this.d.play.car === (this.sink.car as unknown) } : null,
      edge: BANK_EDGE,
      log: this.log.slice(-8),
    };
  }
}
