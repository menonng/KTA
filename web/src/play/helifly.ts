// Helicopters: standing on their pads (sim/helipads.ts), boarded with F (the pilot of one with its
// rotor turning is hauled out, play/oust.ts), flown, landed anywhere flat enough or jumped out of.
//
// The rest of the game keeps its heights above flat streets and bends only the picture
// (render/terrain.ts). A machine crossing a hill cannot rise and sink with the land under it, so
// here heights are real ones (`Y`: the picture's), turned into the local kind for the player, the
// camera and the core at the last moment: local = Y - T(x, z).
//
//   W/S  nose down (forward) / up (back)     A/D  turn (banked at speed)
//   Space  up                                Ctrl  down          F  get out (in the air: jump)
import * as THREE from 'three';
import type { Game } from '../wasm/kta_wasm.js';
import type { Play } from './play';
import type { People } from '../render/humans';
import type { Moves } from './moves';
import { boxSurface, type Climb, type Surface } from './climb';
import { Oust } from './oust';
import { HeliModel, HELI, type HeliKind } from '../render/helimodel';
import { HELIPADS, type Helipad } from '../sim/helipads';
import { padGeometry, terrainT, terrainSlope, terrainW, toLocalY } from '../render/terrain';
import { BIT } from '../platform/input';

const FLY = {
  /** Fastest level flight (m/s), backwards, sideways drag (1/s), how briskly speed follows the tilt. */
  fast: 62, back: 14, slip: 0.9, follow: 0.55,
  up: 9, down: 8, lift: 1.5,
  turn: 1.15,
  /** Rotor up to flying speed (s), and running down. */
  spool: 5.5, slow: 9,
  /** Highest over the river (m). */
  ceiling: 620,
  /** Touchdown: harmless sink (m/s), damage a m/s over it, and at which it is lost at once. */
  soft: 3.2, hurt: 14, lost: 11,
};
const ALERT_R = 16;
const BUILD = 750, SHOW = 1300, DROP_PILOT = 90;
const WATER = -8.5;

export interface HeliDeps {
  game: Game;
  play: Play;
  people: People;
  moves: Moves;
  climb: Climb;
  scene: THREE.Scene;
  /** The river: how far in (x, z) is (+ in the water), a bridge deck there under height y. */
  sdf: (x: number, z: number) => number;
  onDeck: (x: number, z: number, y: number) => boolean;
  splash: (x: number, y: number, z: number, k: number) => void;
  compile?: (g: THREE.Group) => Promise<unknown> | void;
  toast: (t: string, ms?: number) => void;
  sound: (k: string, v?: number) => void;
  look: (yaw: number, pitch: number) => void;
  /** Free to get in (on foot, no panel open, not in another vehicle). */
  free: () => boolean;
}

interface Copter {
  pad: Helipad;
  kind: HeliKind;
  x: number;
  z: number;
  /** Height of the gear, in the picture's heights. */
  Y: number;
  yaw: number;
  pitch: number;
  roll: number;
  vx: number;
  vy: number;
  vz: number;
  w: number;
  spin: number;
  hp: number;
  ground: boolean;
  /** Tail rotor gone: turning as it comes down. */
  lost: boolean;
  burnt: boolean;
  smoke: number;
  model: HeliModel | null;
  building: boolean;
  /** The pilot in the seat (made when the player comes near). */
  pilot: Oust | null;
  hasPilot: boolean;
}

type State = 'off' | 'walk' | 'oust' | 'sit' | 'fly' | 'out';
interface Roof { pts: Float32Array; top: number; pad: number; x0: number; x1: number; z0: number; z1: number }

const inPoly = (p: Float32Array, x: number, z: number) => {
  let c = false;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if (p[i + 1] > z !== p[j + 1] > z && x < ((p[j] - p[i]) * (z - p[i + 1])) / (p[j + 1] - p[i + 1]) + p[i]) c = !c;
  return c;
};
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const ss = (u: number) => ((u = Math.max(0, Math.min(1, u))), u * u * (3 - 2 * u));

export class HeliFly {
  readonly list: Copter[] = [];
  private at: Copter | null = null;
  private state: State = 'off';
  private t = 0;
  private from: [number, number, number] = [0, 0, 0];
  private hint = 0;
  private roofs: Roof[] = [];
  private roofAt = [Infinity, Infinity];
  private pads: THREE.Object3D[] = [];
  private decks: { s: Surface; x: number; z: number }[] = [];
  private bar: HTMLDivElement | null = null;
  private barAt = '';
  private scare = 0;
  private box = [-Infinity, -Infinity, Infinity, Infinity];
  private burnt: THREE.MeshStandardMaterial | null = null;
  /** This frame's heading change (the view from the seat turns with it). */
  dyaw = 0;
  /** Seconds since the mouse last turned the view. */
  private still = 9;
  private lastLook = 0;

  constructor(private d: HeliDeps, limits: [number, number, number, number]) {
    this.box = limits;
    for (const p of HELIPADS) this.addPad(p);
    d.climb.providers.push((x, z) => this.surfaces(x, z));
  }

  get active() {
    return this.state !== 'off';
  }
  /** The machines' models (their shadows are drawn anew each frame). */
  get groups() {
    return this.list.flatMap((c) => (c.model ? [c.model.group] : []));
  }
  /** In the seat, or going into it. */
  get seated() {
    return this.state === 'sit' || this.state === 'fly';
  }
  get flying() {
    return this.state === 'fly';
  }
  /** The machine being flown (the camera's distance, the sound). */
  get now() {
    return this.at;
  }

  // ---------------------------------------------------------------- pads

  private roofTop(x: number, z: number): Roof | null {
    let best: Roof | null = null;
    for (const r of this.fetch(x, z, 4)) if (inPoly(r.pts, x, z) && (!best || r.top + r.pad > best.top + best.pad)) best = r;
    return best;
  }

  private fetch(x: number, z: number, r: number): Roof[] {
    const a = this.d.game.surfaces_near(x, z, r, 600), out: Roof[] = [];
    for (let i = 0; i < a.length; i += 4 + a[i + 3] * 2) {
      const pts = a.slice(i + 4, i + 4 + a[i + 3] * 2), roof = a[i] === 0;
      if (!roof && a[i + 2] < 2.5) continue; // (kerb-high things: brushed past)
      const q: Roof = { pts, top: a[i + 2], pad: 0, x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity };
      let cx = 0, cz = 0;
      for (let k = 0; k < pts.length; k += 2) {
        q.x0 = Math.min(q.x0, pts[k]);
        q.x1 = Math.max(q.x1, pts[k]);
        q.z0 = Math.min(q.z0, pts[k + 1]);
        q.z1 = Math.max(q.z1, pts[k + 1]);
        cx += (pts[k] * 2) / pts.length;
        cz += (pts[k + 1] * 2) / pts.length;
      }
      // (a footprint's pad from a point inside it: its middle, else just in from its first edges)
      let pad = NaN;
      if (roof) {
        const G = this.d.game;
        if (inPoly(pts, cx, cz)) pad = G.pad_at(cx, cz);
        for (let k = 0; k < pts.length && !(pad === pad); k += 2) {
          const j = (k + 2) % pts.length, mx = (pts[k] + pts[j]) / 2, mz = (pts[k + 1] + pts[j + 1]) / 2, l = Math.hypot(pts[j] - pts[k], pts[j + 1] - pts[k + 1]) || 1;
          for (const s of [0.4, -0.4]) {
            const px = mx - ((pts[j + 1] - pts[k + 1]) / l) * s, pz = mz + ((pts[j] - pts[k]) / l) * s;
            if (inPoly(pts, px, pz)) pad = G.pad_at(px, pz);
          }
        }
      }
      q.pad = pad === pad ? pad : terrainT(cx, cz);
      out.push(q);
    }
    return out;
  }

  private addPad(p: Helipad) {
    const roof = p.roof ? this.roofTop(p.x, p.z) : null;
    if (p.roof && !roof) return; // (its tile is not in this map)
    if (p.x < this.box[0] || p.x > this.box[2] || p.z < this.box[1] || p.z > this.box[3]) return;
    const g = new THREE.Group();
    let Y: number;
    if (roof) {
      const top = roof.top + 0.4;
      Y = top + roof.pad;
      const deck = new THREE.CylinderGeometry(p.r, p.r, 0.14, 40, 1).translate(p.x, top - 0.07, p.z);
      const legs = new THREE.CylinderGeometry(p.r - 0.5, p.r - 0.5, 0.3, 24, 1, true).translate(p.x, top - 0.25, p.z);
      const net = new THREE.RingGeometry(p.r, p.r + 1.1, 40, 1).rotateX(-Math.PI / 2).translate(p.x, top - 0.12, p.z);
      const face = disc(p, top + 0.012);
      const M = padMats();
      for (const [geo, m] of [[deck, M.edge], [legs, M.edge], [net, M.net], [face, M.roof]] as const) {
        padGeometry(geo, roof.pad);
        g.add(new THREE.Mesh(geo, m));
      }
      g.add(...lamps(p, top + 0.06, roof.pad));
      const n = 16, pts = new Float32Array(n * 2);
      for (let k = 0; k < n; k++) (pts[k * 2] = p.x + Math.cos((k / n) * 6.2832) * p.r), (pts[k * 2 + 1] = p.z + Math.sin((k / n) * 6.2832) * p.r);
      this.decks.push({ s: { kind: 'prop', top, pts, x0: p.x - p.r, x1: p.x + p.r, z0: p.z - p.r, z1: p.z + p.r, pad: roof.pad }, x: p.x, z: p.z });
    } else {
      Y = terrainT(p.x, p.z) + Math.max(0, this.d.game.floor_under(p.x, p.z, 2)) + 0.05;
      const M = padMats();
      const ground = new THREE.Mesh(disc(p, 0.055), M.ground);
      ground.receiveShadow = true;
      g.add(ground, ...lamps(p, 0.07, null), ...sock(p));
    }
    for (const o of g.children) o.receiveShadow = true;
    g.name = `surface:helipad`;
    g.visible = false;
    this.d.scene.add(g);
    this.pads.push(Object.assign(g, { userData: { x: p.x, z: p.z } }));
    if (p.heli) {
      const c = { pad: p, kind: p.heli, model: null, building: false, pilot: null } as unknown as Copter;
      this.home(c, Y);
      this.list.push(c);
    }
  }

  private homeY = new Map<Copter, number>();
  private home(c: Copter, Y?: number) {
    if (Y !== undefined) this.homeY.set(c, Y);
    Object.assign(c, { x: c.pad.x, z: c.pad.z, Y: this.homeY.get(c)!, yaw: c.pad.yaw, pitch: 0, roll: 0, vx: 0, vy: 0, vz: 0, w: 0, spin: c.pad.pilot ? 0.55 : 0, hp: 100, ground: true, lost: false, burnt: false, smoke: 0, hasPilot: !!c.pad.pilot });
    if (c.model?.group.userData.burnt) {
      this.d.scene.remove(c.model.group);
      c.model = null;
    }
  }

  /** The body of a machine near (x, z) and the raised decks, for whoever walks there (climb.ts). */
  private surfaces(x: number, z: number): Surface[] {
    const out: Surface[] = [];
    for (const k of this.decks) if (Math.hypot(k.x - x, k.z - z) < 40) out.push(k.s);
    for (const c of this.list) {
      if (c === this.at || Math.hypot(c.x - x, c.z - z) > 14) continue;
      const F = c.kind === 'fire', base = c.Y - terrainT(c.x, c.z), s = Math.sin(c.yaw), k = Math.cos(c.yaw);
      const part = (z0: number, z1: number, hw: number, h: number, up: number) => {
        const m = (z0 + z1) / 2;
        out.push(boxSurface('prop', c.x + s * m, c.z + k * m, c.yaw, hw, (z1 - z0) / 2, base + h, { solid: h - up }));
      };
      part(F ? -2.6 : -1.7, F ? 4.9 : 2.4, F ? 1.15 : 0.95, F ? 3.1 : 2.4, 0);
      part(F ? -9.2 : -7.6, F ? -2.6 : -1.7, 0.35, F ? 3 : 2.2, F ? 1.4 : 1.1);
    }
    return out;
  }

  // ---------------------------------------------------------------- boarding

  /** World place of a point of the machine (its own axes), local height. */
  private pointOf(c: Copter, p: readonly number[]): [number, number, number] {
    const v = V.set(p[0], p[1], p[2]).applyEuler(E.set(c.pitch, c.yaw, -c.roll, 'YXZ'));
    const x = c.x + v.x, z = c.z + v.z;
    return [x, toLocalY(x, c.Y + v.y, z), z];
  }

  private near(x: number, y: number, z: number): Copter | null {
    let best: Copter | null = null, bd = 3.2;
    for (const c of this.list) {
      if (!c.model || c.burnt || c.lost || !c.ground) continue;
      const [sx, , sz] = this.pointOf(c, HELI[c.kind].seat), dd = Math.hypot(sx - x, sz - z) - (c.kind === 'fire' ? 0.6 : 0);
      if (dd < bd && Math.abs(toLocalY(c.x, c.Y, c.z) - y) < 1.6) (bd = dd), (best = c);
    }
    return best;
  }

  /** Beside the pilot's door: feet, and which way he faces to the seat. */
  private door(c: Copter): [number, number, number, number] {
    const s = HELI[c.kind].seat, w = c.kind === 'fire' ? 1.15 : 0.95;
    const [x, , z] = this.pointOf(c, [s[0] - (w + s[0]) - 0.45, 0, s[2] - 0.1]);
    return [x, toLocalY(x, c.Y, z), z, c.yaw + Math.PI / 2];
  }

  key(code: string, pv: Float32Array): boolean {
    const { play } = this.d;
    if (this.state === 'off') {
      if (code !== 'KeyF' || !this.d.free() || play.state !== 'play') return false;
      const c = this.near(pv[0], pv[1], pv[2]);
      if (!c) return false;
      this.at = c;
      this.from = [pv[0], pv[1], pv[2]];
      this.d.game.set_driving(true);
      this.go('walk');
      // (seen from behind him, on the pilot's side)
      this.d.look(c.yaw - Math.PI / 2 - 0.55, 0.2);
      return true;
    }
    if (this.state === 'fly' && code === 'KeyF') {
      this.leave();
      return true;
    }
    // (the view keys are the game's own)
    return !/^(KeyV|KeyP|F\d+|Escape|KeyT|KeyC)$/.test(code);
  }

  private go(s: State) {
    this.state = s;
    this.t = 0;
  }

  private leave() {
    const c = this.at!, { game, people, moves } = this.d;
    if (c.ground && Math.hypot(c.vx, c.vz) < 2) {
      people.heroSeat = null;
      this.from = this.pointOf(c, HELI[c.kind].seat);
      this.go('out');
      return;
    }
    // Out in the air: he falls with the speed it had (and a canopy, if there is one in the bag).
    const [x, y, z] = this.door(c);
    this.release();
    game.place_player(x, z, c.yaw, Math.hypot(c.vx, c.vz) * 0.5);
    moves.act = 'air';
    moves.t = 0;
    moves.vy = Math.min(0, c.vy);
    moves.lift = Math.max(0.5, y - Math.max(0, game.floor_under(x, z, y)));
    this.d.toast(moves.chuteReady ? '뛰어내렸습니다 · Space: 낙하산' : '뛰어내렸습니다', 1800);
  }

  /** Hands off, whatever he was doing. */
  private release() {
    const { people, game } = this.d;
    if (this.at?.pilot && this.state === 'oust') {
      if (!this.at.pilot.flung) this.at.pilot.abort();
      this.at.pilot = null;
    }
    people.heroSeat = null;
    people.heroAct = null;
    this.at = null;
    this.go('off');
    this.show(null);
    game.set_driving(false);
  }

  drop() {
    if (this.active) this.release();
  }

  // ---------------------------------------------------------------- every frame

  /** After the core's step. The player's place goes to the core and `pv`. */
  update(dt: number, pv: Float32Array, bits: number, up: boolean, down: boolean, lookYaw: number) {
    const { play, people, game } = this.d;
    this.dyaw = 0;
    const px = this.at ? this.at.x : pv[0], pz = this.at ? this.at.z : pv[2];
    for (const g of this.pads) g.visible = Math.hypot(g.userData.x - px, g.userData.z - pz) < SHOW;
    if (this.active && play.state !== 'play') this.release();
    this.still = Math.abs(wrap(lookYaw - this.lastLook)) > 0.004 ? 0 : this.still + dt;
    for (const c of this.list) this.step(dt, c, px, pz, c === this.at && this.state === 'fly' ? bits : 0, up, down);
    if (!this.active) {
      this.hint -= dt;
      const c = this.d.free() && this.near(pv[0], pv[1], pv[2]);
      if (c && this.hint <= 0) {
        this.d.toast(c.hasPilot ? 'F: 조종사를 끌어내고 헬기 타기' : 'F: 헬기 타기', 2000);
        this.hint = 8;
      }
      return;
    }
    const c = this.at!;
    this.t += dt;
    const S = HELI[c.kind], seat = this.pointOf(c, S.seat), door = this.door(c);
    const act = (x: number, y: number, z: number, yaw: number, v: number, u: number, yank?: { u: number; high: number; w: number }) => {
      people.heroAct = { x, y, z, yaw, v, seat: u, ride: false, yank };
      game.place_player(x, z, yaw, 0);
      pv[0] = x;
      pv[1] = y;
      pv[2] = z;
      pv[3] = yaw;
    };
    switch (this.state) {
      case 'walk': {
        const l = Math.hypot(door[0] - this.from[0], door[2] - this.from[2]), T = Math.max(0.25, l / 2.6), k = Math.min(1, this.t / T);
        const way = l > 0.3 ? Math.atan2(door[0] - this.from[0], door[2] - this.from[2]) : door[3];
        act(this.from[0] + (door[0] - this.from[0]) * k, this.from[1] + (door[1] - this.from[1]) * k, this.from[2] + (door[2] - this.from[2]) * k, k > 0.75 ? way + wrap(door[3] - way) * ss((k - 0.75) * 4) : way, l > 0.3 ? 2.6 * (1 - k * 0.3) : 0, 0);
        if (k < 1) break;
        this.d.sound('doorOpen', 0.8);
        this.go(c.pilot ? 'oust' : 'sit');
        if (!c.hasPilot) play.crime(1, '헬기 절도');
        break;
      }
      case 'oust': {
        const o = c.pilot!, was = o.gripped, p = o.step(dt);
        act(p.x, p.y, p.z, p.yaw, 0, 0, p.yank);
        if (o.gripped && !was) {
          c.hasPilot = false;
          play.crime(2, '헬기 탈취');
          play.onViolence?.(c.x, c.z, 'fist');
        }
        if (o.done) {
          if (!o.flung) o.abort();
          c.pilot = null;
          this.go('sit');
        }
        break;
      }
      case 'sit': {
        const k = ss(this.t / 0.8), hip = seat[1] - 0.5;
        act(door[0] + (seat[0] - door[0]) * k, door[1] + (hip - door[1]) * k, door[2] + (seat[2] - door[2]) * k, door[3] + wrap(c.yaw - door[3]) * k, 0, k);
        if (this.t < 0.85) break;
        people.heroAct = null;
        this.go('fly');
        this.d.sound('doorClose', 0.8);
        this.d.look(c.yaw + Math.PI, 0.22);
        this.d.toast('W/S 전진·후진 · A/D 방향 · Space 상승 · Ctrl 하강 · V 시점 · F 내리기', 6500);
      }
      // falls through
      case 'fly': {
        people.heroSeat = { x: seat[0], y: seat[1], z: seat[2], yaw: c.yaw, pitch: c.pitch, lean: -c.roll };
        game.place_player(c.x, c.z, c.yaw, Math.hypot(c.vx, c.vz));
        pv[0] = c.x;
        pv[1] = toLocalY(c.x, c.Y, c.z);
        pv[2] = c.z;
        pv[3] = c.yaw;
        pv[4] = Math.hypot(c.vx, c.vz);
        this.show(c);
        if (c.burnt) this.release(); // (the blast has done for him)
        break;
      }
      case 'out': {
        const k = ss(this.t / 0.7), hip = this.from[1] - 0.5;
        act(this.from[0] + (door[0] - this.from[0]) * k, hip + (door[1] - hip) * k, this.from[2] + (door[2] - this.from[2]) * k, c.yaw, 0, 1 - k);
        if (this.t < 0.75) break;
        this.release();
        // (on whatever is under him: a deck, a roof, the ground)
        this.d.climb.put(door[0], door[2]);
        this.hint = 5;
      }
    }
  }

  /** The follow camera: swings in behind the machine once the mouse has been still a while. */
  chase(camYaw: number, dt: number) {
    const c = this.at;
    if (c && this.state === 'fly') {
      camYaw += this.dyaw * 0.6;
      if (this.still > 1.4) camYaw += wrap(c.yaw + Math.PI - camYaw) * Math.min(1, dt * 1.6);
    }
    this.lastLook = camYaw;
    return camYaw;
  }

  /** What is under (x, z) for something at local height y: its height, and whether it is water. */
  private floor(x: number, z: number, y: number): [number, boolean] {
    const { game } = this.d;
    let f = Math.max(0, game.floor_under(x, z, y)), wet = false;
    if (this.d.sdf(x, z) > 0.8 && !this.d.onDeck(x, z, y + 1)) (f = WATER), (wet = true);
    const T = terrainT(x, z);
    for (const r of this.roofs) {
      if (x < r.x0 || x > r.x1 || z < r.z0 || z > r.z1) continue;
      const top = r.top + r.pad - T;
      if (top > f && top < y + 1.2 && inPoly(r.pts, x, z)) (f = top), (wet = false);
    }
    for (const k of this.decks) {
      const top = k.s.top + k.s.pad! - T;
      if (top > f && top < y + 1.2 && Math.hypot(k.x - x, k.z - z) < k.s.x1 - k.x) (f = top), (wet = false);
    }
    return [f, wet];
  }

  private hurt(c: Copter, n: number) {
    if (n <= 0 || c.burnt) return;
    c.hp -= n;
    if (c === this.at) this.d.play.shake = Math.max(this.d.play.shake, Math.min(1, n / 40));
    this.d.sound('crash', Math.min(1, 0.3 + n / 60));
    if (c.hp <= 0 && !c.ground) c.lost = true;
    else if (c.hp <= 0) this.blow(c);
  }

  private blow(c: Copter) {
    if (c.burnt) return;
    const mine = c === this.at;
    c.burnt = true;
    c.lost = false;
    c.spin = 0;
    c.vx = c.vy = c.vz = 0;
    if (c.pilot) (c.pilot.abort(), (c.pilot = null));
    c.hasPilot = false;
    const y = toLocalY(c.x, c.Y, c.z);
    if (mine) {
      this.release();
      this.d.climb.put(c.x, c.z);
    }
    this.d.play.explode(c.x, y + 1, c.z, 1.5, mine, '헬기 추락');
    if (mine) this.d.play.execute();
    if (c.model) {
      this.burnt ??= new THREE.MeshStandardMaterial({ map: sootTex(), roughness: 1, metalness: 0.1, side: THREE.DoubleSide });
      c.model.group.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.isMesh) (m.material as THREE.Material).transparent ? (m.visible = false) : (m.material = this.burnt!);
      });
      c.model.group.userData.burnt = true;
    }
  }

  private step(dt: number, c: Copter, px: number, pz: number, bits: number, up: boolean, down: boolean) {
    const mine = c === this.at, fly = mine && this.state === 'fly';
    const far = Math.hypot(c.x - px, c.z - pz), S = HELI[c.kind];
    if (!mine && far > 420 && Math.hypot(c.pad.x - px, c.pad.z - pz) > 420 && (c.burnt || Math.hypot(c.x - c.pad.x, c.z - c.pad.z) > 25)) this.home(c);
    if (far < BUILD && !c.model && !c.building) {
      c.building = true;
      const m = new HeliModel(c.kind);
      const show = () => {
        c.building = false;
        c.model = m;
        this.d.scene.add(m.group);
      };
      Promise.resolve(this.d.compile?.(m.group)).then(show, show);
    }
    // The pilot, once the player is near enough to see one.
    if (c.hasPilot && !c.pilot && far < DROP_PILOT * 0.8 && c.model) {
      const seed = 0.15 + 0.7 * Math.abs(Math.sin(c.pad.x)), [x, y, z] = this.pointOf(c, S.seat);
      const who = this.d.play.victims.adopt({ x, y, z, yaw: c.yaw, v: 0, u: 0, seed, civ: true, ...(this.d.people.driverLook(seed) ?? { scale: 0.97 }) }, true);
      who.stay = true;
      c.pilot = new Oust(this.d.play.victims, {
        who,
        clip: 'drive',
        seat: () => [...this.pointOf(c, S.seat), c.yaw],
        stand: () => this.door(c),
        fling: () => c.yaw - Math.PI / 2 - 0.5,
        speed: 2.6,
      });
    }
    if (c.pilot && !mine) {
      const w = c.pilot.p.who as { down?: boolean; hp?: number };
      if (w.down) (c.pilot = null), (c.hasPilot = false);
      else c.pilot.wait();
    } else if (c.pilot && this.state === 'walk') c.pilot.wait();
    if (far > SHOW && !mine) {
      if (c.model) c.model.group.visible = false;
      return;
    }
    // ---- the rotor
    const want = c.burnt || c.lost ? 0.35 : fly ? 1 : c.hasPilot ? 0.55 : 0;
    if (!c.burnt) c.spin += Math.max(-dt / FLY.slow, Math.min(dt / FLY.spool, want - c.spin));
    c.spin = Math.max(0, c.spin);

    if (!c.ground || fly) this.flight(dt, c, fly ? bits : 0, fly && up, fly && down, fly);

    if (c.model) {
      const g = c.model.group;
      g.visible = true;
      g.position.set(c.x, c.Y, c.z);
      g.rotation.set(c.pitch, c.yaw, -c.roll);
      // (lifted off its wheels a hair at speed on the ground: the hull trembles)
      if (c.spin > 0.4 && c.ground) g.position.y += 0.004 * Math.sin(this.d.play.shake + performance.now() * 0.09);
      c.model.spin = c.spin;
      c.model.update(dt);
    }
    if (c.spin > 0.6 && (this.scare -= dt) <= 0 && this.floorGap(c) < 14) {
      this.scare = 0.8;
      if (c.ground ? fly : true) this.d.game.scare_pedestrians(c.x, c.z, ALERT_R, 4);
    }
  }

  private floorGap(c: Copter) {
    const y = toLocalY(c.x, c.Y, c.z);
    return y - this.floor(c.x, c.z, y)[0];
  }

  private flight(dt: number, c: Copter, bits: number, up: boolean, down: boolean, fly: boolean) {
    const S = HELI[c.kind], heavy = c.kind === 'fire' ? 0.85 : 1;
    if (Math.hypot(c.x - this.roofAt[0], c.z - this.roofAt[1]) > 24) {
      this.roofAt = [c.x, c.z];
      this.roofs = this.fetch(c.x, c.z, 24 + S.rotor + 10);
    }
    const power = c.lost ? 0 : Math.max(0, Math.min(1, (c.spin - 0.8) / 0.19));
    const fwd = (bits & BIT.FWD ? 1 : 0) - (bits & BIT.BACK ? 1 : 0), side = (bits & BIT.LEFT ? 1 : 0) - (bits & BIT.RIGHT ? 1 : 0);
    const s = Math.sin(c.yaw), k = Math.cos(c.yaw);
    let vf = c.vx * s + c.vz * k, vs = c.vx * k - c.vz * s;
    const gap = fly && down ? Math.max(0, this.floorGap(c)) : 99;
    const steps = Math.max(1, Math.ceil(dt / 0.02)), h = dt / steps;
    for (let i = 0; i < steps; i++) {
      if (c.lost) {
        c.w += (5.2 - c.w) * Math.min(1, h * 1.5);
        c.vy = Math.max(-28, c.vy - 7.5 * h);
        c.pitch += (0.35 - c.pitch) * h;
        c.roll += (0.3 - c.roll) * h;
      } else if (!fly) {
        // nobody at the stick: it noses over and goes down
        c.vy = Math.max(-26, c.vy - 5.5 * h);
        c.roll += (0.7 - c.roll) * h * 0.5;
        c.pitch += (0.4 - c.pitch) * h * 0.5;
        c.w += (1.2 - c.w) * h;
      } else {
        // The nose goes down to go forward; the speed follows the tilt.
        const air = c.ground ? 0 : power;
        const top = fwd > 0 ? FLY.fast * heavy : fwd < 0 ? -FLY.back : 0;
        const wantP = air * Math.max(-0.34, Math.min(0.42, (top - vf) * 0.011 + (top / FLY.fast) * 0.1));
        c.pitch += (wantP - c.pitch) * Math.min(1, h * 2.6);
        const spd = Math.min(1, Math.abs(vf) / 30);
        c.w += (side * FLY.turn * air * heavy * (1 - 0.35 * spd) - c.w) * Math.min(1, h * 2.8);
        // (a left turn drops the left side: roll is to the left positive)
        const wantR = c.w * (0.1 + 0.42 * spd) * air - vs * 0.012;
        c.roll += (wantR - c.roll) * Math.min(1, h * 3);
        vf += air * (top - vf) * FLY.follow * h * (fwd ? 1 : 0.5);
        vs -= vs * (air * FLY.slip + 0.05) * h;
        // Held at its height by itself; settles gently with the rotor slowing.
        const wantV = power < 1 ? -6 * (1 - power) : up ? FLY.up * heavy : down ? -Math.min(FLY.down, 1.4 + 0.55 * gap) : 0; // (it flares by itself near the ground)
        const lift = down && gap < 12 ? 3 : up || down ? FLY.lift : 2.4;
        if (c.ground) {
          if (up && power > 0.97) (c.ground = false), (c.vy = 0.6);
        } else c.vy += (wantV - c.vy) * Math.min(1, h * lift);
      }
      const dy = c.w * h;
      c.yaw += dy;
      if (fly) this.dyaw += dy;
      const s1 = Math.sin(c.yaw), k1 = Math.cos(c.yaw);
      // (the way it was going carries on as the nose turns; the drag above brings it round)
      if (!c.lost && fly) {
        const a = Math.sin(dy), b = Math.cos(dy);
        vs = vs * b - vf * a * 0.55;
        vf *= b;
      }
      c.vx = s1 * vf + k1 * vs;
      c.vz = k1 * vf - s1 * vs;
      if (c.ground) {
        const drag = Math.max(0, 1 - h * 4);
        c.vx *= drag;
        c.vz *= drag;
        vf *= drag;
        vs *= drag;
      }
      c.x += c.vx * h;
      c.z += c.vz * h;
      if (!c.ground) c.Y += c.vy * h;
      this.collide(c, S.rotor, S.hub);
      vf = c.vx * s1 + c.vz * k1;
      vs = c.vx * k1 - c.vz * s1;
      // ---- the ground, a roof, a deck, the water
      const y = toLocalY(c.x, c.Y, c.z), [f, wet] = this.floor(c.x, c.z, y);
      if (c.ground) {
        if (y > f + 0.35) c.ground = false;
      }
      if (!c.ground && y <= f) {
        const sink = -c.vy, slide = Math.hypot(c.vx, c.vz);
        c.Y = f + terrainW(c.x, f, c.z);
        if (wet) {
          this.d.splash(c.x, WATER, c.z, 1);
          this.ditch(c);
          return;
        }
        if (c.lost || !fly || sink > FLY.lost) {
          c.ground = true;
          this.blow(c);
          return;
        }
        this.hurt(c, Math.max(0, sink - FLY.soft) * FLY.hurt + Math.max(0, slide - 9) * 3 + (Math.abs(c.roll) > 0.45 ? 30 : 0));
        if (c.burnt) return;
        if (sink > 1) this.d.sound('land', Math.min(1, sink / 5));
        c.ground = true;
        c.vy = 0;
      }
      if (c.ground) {
        // on its wheels, lying as the land does (a roof is level)
        c.Y = Math.max(c.Y, f + terrainW(c.x, f, c.z));
        const street = f < 0.4, [gx, gz] = street ? terrainSlope(c.x, c.z) : [0, 0];
        const e = Math.min(1, h * 8);
        c.pitch += (-Math.atan(gx * s1 + gz * k1) - c.pitch) * e;
        c.roll += (Math.atan(-(gx * k1 - gz * s1)) - c.roll) * e;
        c.w *= 1 - e;
      }
    }
    // The edge of the map, and the top of the air.
    const [x0, z0, x1, z1] = this.box;
    if (c.x < x0 || c.x > x1 || c.z < z0 || c.z > z1) {
      c.x = Math.max(x0, Math.min(x1, c.x));
      c.z = Math.max(z0, Math.min(z1, c.z));
      c.vx *= 0.5;
      c.vz *= 0.5;
      if (fly && this.hint <= 0) {
        this.d.toast('지도의 끝입니다', 1500);
        this.hint = 4;
      }
    }
    if (c.Y > FLY.ceiling) (c.Y = FLY.ceiling), (c.vy = Math.min(0, c.vy));
    this.hint -= fly ? dt : 0;
  }

  /** Down on the water: it floats a moment, then is gone; whoever was in it swims. */
  private ditch(c: Copter) {
    const mine = c === this.at, x = c.x, z = c.z;
    c.burnt = true;
    c.ground = true;
    c.spin = 0;
    if (c.model) c.model.group.userData.burnt = true;
    c.Y -= 60;
    c.vx = c.vy = c.vz = 0;
    if (mine) {
      this.release();
      this.d.toast('헬기가 물에 가라앉았습니다', 2200);
      this.dunk(x, z);
    }
  }
  /** Set by main: the player into the water (play/swim.ts). */
  dunk: (x: number, z: number) => void = () => {};

  /** Walls beside the hull and the blades: out of them, and hurt by how hard. */
  private collide(c: Copter, R: number, hub: number) {
    const T = terrainT(c.x, c.z), y = c.Y - T;
    let nx = 0, nz = 0, deep = 0, blade = false;
    const probe = (ox: number, oz: number, low: number, bl: boolean) => {
      const x = c.x + ox, z = c.z + oz;
      for (const r of this.roofs) {
        if (x < r.x0 || x > r.x1 || z < r.z0 || z > r.z1 || r.top + r.pad - T < y + low || !inPoly(r.pts, x, z)) continue;
        const l = Math.hypot(ox, oz) || 1;
        nx -= ox / l;
        nz -= oz / l;
        deep = Math.max(deep, 0.12);
        blade ||= bl;
        return;
      }
    };
    const s = Math.sin(c.yaw), k = Math.cos(c.yaw), S = HELI[c.kind];
    probe(s * S.nose, k * S.nose, 1.3, false);
    probe(-s * S.tail, -k * S.tail, 1.8, false);
    for (const q of [-1, 1]) probe(k * S.half * q, -s * S.half * q, 1.3, false);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      probe(Math.sin(a) * (R - 0.3), Math.cos(a) * (R - 0.3), hub - 0.2, c.spin > 0.3);
    }
    if (!deep) return;
    const l = Math.hypot(nx, nz);
    if (l < 1e-3) return;
    nx /= l;
    nz /= l;
    const into = -(c.vx * nx + c.vz * nz);
    c.x += nx * deep;
    c.z += nz * deep;
    if (into > 0) {
      c.vx += nx * into * 1.35;
      c.vz += nz * into * 1.35;
      this.hurt(c, into > 1.5 ? (into - 1) * (blade ? 5 : 3.2) : 0);
    }
  }

  // ---------------------------------------------------------------- the strip at the foot of the screen

  private show(c: Copter | null) {
    if (!c) {
      if (this.bar) this.bar.style.display = 'none';
      this.barAt = '';
      return;
    }
    if (!this.bar) {
      const b = (this.bar = document.createElement('div'));
      b.style.cssText = 'position:fixed;left:50%;bottom:26px;transform:translateX(-50%);display:flex;gap:22px;align-items:center;padding:10px 20px;border-radius:10px;background:rgba(18,22,24,.78);color:#edf0ec;font:600 15px Pretendard,sans-serif;pointer-events:none;z-index:20;white-space:nowrap';
      document.body.append(b);
    }
    this.bar.style.display = 'flex';
    const kmh = Math.round(Math.hypot(c.vx, c.vz) * 3.6), gap = Math.max(0, Math.round(this.floorGap(c)));
    const what = c.spin < 0.98 ? `시동 ${Math.round(c.spin * 100)}%` : c.ground ? 'Space: 이륙' : c.vy > 0.5 ? `상승 ${c.vy.toFixed(0)} m/s` : c.vy < -0.5 ? `하강 ${(-c.vy).toFixed(0)} m/s` : '고도 유지';
    const s = `<span style="font-size:24px;min-width:88px;text-align:right">${kmh}<small style="font-size:12px;opacity:.7"> km/h</small></span><span style="min-width:92px">지면에서 ${gap} m</span><span style="min-width:88px">${what}</span><span style="opacity:.85${c.hp < 45 ? ';color:#f0a08a' : ''}">기체 ${Math.max(0, Math.round(c.hp))}%</span>`;
    if (s === this.barAt) return;
    this.barAt = s;
    this.bar.innerHTML = s;
  }

  /** Nearest running rotor to (x, y local, z): distance and how fast it turns (the sound). */
  heard(x: number, y: number, z: number): { d: number; spin: number } | null {
    let best: { d: number; spin: number } | null = null;
    const Y = y + terrainW(x, y, z);
    for (const c of this.list) {
      if (c.spin < 0.05 || c.burnt) continue;
      const d = Math.hypot(c.x - x, c.Y - Y, c.z - z);
      if (!best || d < best.d) best = { d, spin: c.spin };
    }
    return best;
  }

  pins() {
    return this.list.map((c) => ({ x: c.pad.x, z: c.pad.z, k: 'heli', name: c.pad.name }));
  }

  // ---- debug (__kta.heli)
  stats() {
    return { state: this.state, list: this.list.map((c) => ({ pad: c.pad.name, x: +c.x.toFixed(1), z: +c.z.toFixed(1), Y: +c.Y.toFixed(1), y: +toLocalY(c.x, c.Y, c.z).toFixed(1), yaw: +c.yaw.toFixed(2), v: +Math.hypot(c.vx, c.vz).toFixed(1), vy: +c.vy.toFixed(1), spin: +c.spin.toFixed(2), hp: Math.round(c.hp), ground: c.ground, pilot: c.hasPilot, burnt: c.burnt, model: !!c.model })) };
  }
  /** Beside the door of number i. */
  stand(i: number) {
    const [x, z] = this.spotBy(i);
    return this.d.climb.put(x, z);
  }
  spotBy(i: number) {
    const c = this.list[i], s = HELI[c.kind].seat;
    const [x, , z] = this.pointOf(c, [s[0] - 2.2, 0, s[2]]);
    return [x, z] as const;
  }
}

const V = new THREE.Vector3(), E = new THREE.Euler();

// -------------------------------------------------------------------- pads' looks

let PM: { roof: THREE.MeshStandardMaterial; ground: THREE.MeshStandardMaterial; edge: THREE.MeshStandardMaterial; net: THREE.MeshStandardMaterial; lamp: THREE.MeshBasicMaterial; sock: THREE.MeshStandardMaterial; pole: THREE.MeshStandardMaterial } | null = null;

/** The circle and the H, white on worn green (a roof's coating, crazed) or on grey asphalt. */
function padTex(green: boolean) {
  const N = 1024, c = document.createElement('canvas');
  c.width = c.height = N;
  const g = c.getContext('2d')!;
  g.fillStyle = green ? '#3d6b52' : '#5b5d5c';
  g.fillRect(0, 0, N, N);
  let seed = 7;
  const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 9000; i++) {
    const v = r();
    g.fillStyle = v < 0.5 ? 'rgba(18,24,22,0.10)' : 'rgba(226,230,220,0.07)';
    g.fillRect(r() * N, r() * N, 1 + r() * 3, 1 + r() * 3);
  }
  for (let i = 0; i < 26; i++) {
    const x = r() * N, y = r() * N, q = 40 + r() * 150, w = g.createRadialGradient(x, y, 0, x, y, q);
    w.addColorStop(0, `rgba(${green ? '24,40,32' : '30,31,31'},0.16)`);
    w.addColorStop(1, 'rgba(30,31,31,0)');
    g.fillStyle = w;
    g.fillRect(x - q, y - q, q * 2, q * 2);
  }
  const white = '#dcdcd2';
  g.strokeStyle = g.fillStyle = white;
  g.lineWidth = N * 0.03;
  g.beginPath();
  g.arc(N / 2, N / 2, N * 0.47, 0, 7);
  g.stroke();
  g.lineWidth = N * 0.045;
  g.beginPath();
  g.arc(N / 2, N / 2, N * 0.29, 0, 7);
  g.stroke();
  const h = N * 0.3, w = N * 0.2, t = N * 0.045;
  g.fillRect(N / 2 - w / 2, N / 2 - h / 2, t, h);
  g.fillRect(N / 2 + w / 2 - t, N / 2 - h / 2, t, h);
  g.fillRect(N / 2 - w / 2, N / 2 - t / 2, w, t);
  // crazing in the paint
  g.strokeStyle = green ? 'rgba(30,48,40,0.5)' : 'rgba(52,53,52,0.5)';
  g.lineWidth = 1.3;
  for (let i = 0; i < 460; i++) {
    let x = r() * N, y = r() * N, a = r() * 6.28;
    g.beginPath();
    g.moveTo(x, y);
    for (let k = 0; k < 5; k++) {
      a += (r() - 0.5) * 1.6;
      g.lineTo((x += Math.cos(a) * 14), (y += Math.sin(a) * 14));
    }
    g.stroke();
  }
  // where skids and wheels have stood
  g.fillStyle = 'rgba(20,21,21,0.13)';
  for (let i = 0; i < 14; i++) g.fillRect(N * (0.4 + r() * 0.2), N * (0.32 + r() * 0.2), 6, N * (0.08 + r() * 0.1));
  const q = new THREE.CanvasTexture(c);
  q.colorSpace = THREE.SRGBColorSpace;
  q.anisotropy = 8;
  return q;
}

function smallTex(draw: (g: CanvasRenderingContext2D, n: number) => void, rep = 1) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  draw(c.getContext('2d')!, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rep, 1);
  return t;
}

const sootTex = () =>
  smallTex((g, n) => {
    g.fillStyle = '#201f1e';
    g.fillRect(0, 0, n, n);
    for (let i = 0; i < 500; i++) {
      g.fillStyle = i % 3 ? 'rgba(92,60,42,0.22)' : 'rgba(120,118,112,0.14)';
      g.fillRect((i * 53.7) % n, (i * 29.3) % n, 2 + (i % 6), 1 + (i % 4));
    }
  });

function padMats() {
  if (PM) return PM;
  const flat = (m: THREE.MeshStandardMaterial) => Object.assign(m, { polygonOffset: true, polygonOffsetFactor: -12, polygonOffsetUnits: -12 }); // (over the parks' lawns and paths, which are pulled forward too)
  return (PM = {
    roof: flat(new THREE.MeshStandardMaterial({ map: padTex(true), roughness: 0.85 })),
    ground: flat(new THREE.MeshStandardMaterial({ map: padTex(false), roughness: 0.92 })),
    edge: new THREE.MeshStandardMaterial({
      map: smallTex((g, n) => {
        g.fillStyle = '#8d9290';
        g.fillRect(0, 0, n, n);
        g.fillStyle = 'rgba(40,44,44,0.35)';
        for (let i = 0; i < 8; i++) g.fillRect(i * 16, 0, 2, n);
        g.fillStyle = 'rgba(120,82,52,0.25)';
        for (let i = 0; i < 40; i++) g.fillRect((i * 37) % n, n - ((i * 13) % 40), 2, 30);
      }, 12),
      roughness: 0.6, metalness: 0.4,
    }),
    net: new THREE.MeshStandardMaterial({
      map: smallTex((g, n) => {
        g.clearRect(0, 0, n, n);
        g.strokeStyle = '#a4a8a4';
        g.lineWidth = 5;
        for (let i = -1; i < 9; i++) {
          g.beginPath();
          g.moveTo(i * 16, 0), g.lineTo(i * 16 + n, n);
          g.moveTo(i * 16 + n, 0), g.lineTo(i * 16, n);
          g.moveTo(i * 16 - n, 0), g.lineTo(i * 16, n);
          g.moveTo(i * 16, 0), g.lineTo(i * 16 - n, n);
          g.stroke();
        }
      }, 40),
      alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.7, metalness: 0.3,
    }),
    lamp: new THREE.MeshBasicMaterial({ map: smallTex((g, n) => ((g.fillStyle = '#d9c169'), g.fillRect(0, 0, n, n), (g.fillStyle = '#efe3b2'), g.fillRect(0, 0, n, n / 3))) }),
    sock: new THREE.MeshStandardMaterial({ map: smallTex((g, n) => { for (let i = 0; i < 5; i++) (g.fillStyle = i % 2 ? '#e4e0d4' : '#c8562a'), g.fillRect(0, (i * n) / 5, n, n / 5 + 1); }), roughness: 0.9, side: THREE.DoubleSide }),
    pole: new THREE.MeshStandardMaterial({ map: smallTex((g, n) => { for (let i = 0; i < 4; i++) (g.fillStyle = i % 2 ? '#dcdad0' : '#b0462c'), g.fillRect(0, (i * n) / 4, n, n / 4); }), roughness: 0.6 }),
  });
}

/** A round face with rings enough to lie on the land. */
function disc(p: Helipad, y: number) {
  const g = new THREE.RingGeometry(0.01, p.r, 40, 6).rotateX(-Math.PI / 2).rotateY(p.yaw + Math.PI).translate(p.x, y, p.z);
  return g;
}

function lamps(p: Helipad, y: number, pad: number | null) {
  const n = 12, out: THREE.Mesh[] = [];
  const m = padMats();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + p.yaw, g = new THREE.CylinderGeometry(0.07, 0.11, 0.12, 8).translate(p.x + Math.sin(a) * (p.r - 0.25), y + 0.06, p.z + Math.cos(a) * (p.r - 0.25));
    if (pad !== null) padGeometry(g, pad);
    out.push(new THREE.Mesh(g, m.lamp));
  }
  return out;
}

/** The windsock on its banded pole, off the pad's edge. */
function sock(p: Helipad) {
  const x = p.x + Math.sin(p.yaw + 2.2) * (p.r + 2.5), z = p.z + Math.cos(p.yaw + 2.2) * (p.r + 2.5), m = padMats();
  const pole = new THREE.CylinderGeometry(0.05, 0.07, 5.5, 8).translate(x, 2.75, z);
  const cone = new THREE.CylinderGeometry(0.14, 0.32, 2.2, 12, 6, true).rotateZ(-Math.PI / 2 + 0.35);
  cone.rotateY(0.9).translate(x + 1.05 * Math.cos(0.9), 5.0, z - 1.05 * Math.sin(0.9));
  return [new THREE.Mesh(pole, m.pole), new THREE.Mesh(cone, m.sock)].map((o) => ((o.castShadow = true), o));
}
