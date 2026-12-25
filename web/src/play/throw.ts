// Things thrown (loaded the first time one is carried, see play/acts.ts):
//
//   수류탄   a hand grenade: bounces and rolls, goes off 3 s after the throw (play.explode, a blast
//            of 5.5 m: cars, people, glass, debris, and the wanted level of an explosive)
//   화염병   a petrol bomb in a soju bottle: breaks where it lands and spreads a burning pool
//            (Fires) that sets people running alight and cars on fire, then burns out
//   빈 병    an empty bottle: breaks on what it strikes (a pane, a car window, someone's head) and
//            its noise draws the eyes (people near look up; police with a wanted player search there)
//   돌멩이   a stone: harder on glass than a bottle, drops where it lands
//
// The flight is a ballistic arc in small steps; each step is tested against the people (play.strike),
// the cars (their boxes), registered glass panels and the core's walls (camera_clear) and the
// ground. While aiming (right mouse) the arc is drawn ahead with a ring where it comes down.
// Bottles, stones and now and then a pipe or a bat lie about the pavements (Pickups): E picks them up.
import * as THREE from 'three';
import type { Game } from '../wasm/kta_wasm.js';
import type { Play } from './play';
import type { Glass } from './glass';
import { CAR_HALF, type CarInst, type CarLayer, type Traffic } from '../render/traffic';
import { addDamage } from '../render/damage';
import { extraModel } from '../render/heldextra';
import { canvasTexture } from '../render/bmtex';
import { WEAPONS, type ThrownId, type WeaponId } from './arsenal';
import { DURABLE } from './durable';
import { level } from './level';

export interface ThrowDeps {
  game: Game;
  play: Play;
  scene: THREE.Scene;
  traffic: Traffic;
  cars: CarLayer;
  glass: Glass;
  toast: (t: string, ms?: number) => void;
  /** A glass clip at a point (audio/glass.ts). */
  glassSound: (name: string, x: number, y: number, z: number, vol: number) => void;
}

/** Launch speed (m/s) and what each thing does to glass (energy factor on play/glass.ts 'thrown'). */
const SPEC: Record<ThrownId, { v: number; glass: number; bounce: number }> = {
  grenade: { v: 15, glass: 2, bounce: 0.35 },
  molotov: { v: 14, glass: 3, bounce: 0 },
  bottle: { v: 17, glass: 2.4, bounce: 0 },
  brick: { v: 16, glass: 5, bounce: 0.15 },
};
const G = 9.8;
const FUSE = 3;
const STEP = 1 / 120;

interface Shot {
  w: ThrownId;
  p: THREE.Vector3;
  v: THREE.Vector3;
  t: number;
  m: THREE.Group;
  spin: THREE.Vector3;
  /** Resting (a grenade rolled to a stop, a stone dropped): no more tests. */
  rest: boolean;
  /** Who it already struck (once per person). */
  struck: number;
}

/** Height of a vehicle's top above its wheels. */
const topOf = (t: number) => (t === 5 ? 3.1 : t === 4 || t === 8 ? 2.1 : t >= 10 ? 1.2 : 1.5);

export class Throws {
  readonly fires: Fires;
  private shots: Shot[] = [];
  private models = new Map<ThrownId, THREE.Group>();
  private arc: THREE.Line;
  private ring: THREE.Mesh;
  private arcPts = new Float32Array(3 * 160);
  /** The hero's x, z at the last update. */
  private hero = [0, 0];
  readonly count = { thrown: 0, glass: 0, people: 0, cars: 0, fires: 0, booms: 0 };

  constructor(private d: ThrowDeps) {
    this.fires = new Fires(d);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.arcPts, 3));
    this.arc = new THREE.Line(geo, new THREE.LineDashedMaterial({ color: 0xf3ead2, dashSize: 0.35, gapSize: 0.25, transparent: true, opacity: 0.85, depthWrite: false }));
    this.arc.frustumCulled = false;
    this.arc.visible = false;
    this.arc.renderOrder = 5;
    // the landing ring: a painted dashed circle
    const tex = canvasTexture(128, 128, (g) => {
      g.strokeStyle = 'rgba(243,234,210,0.95)';
      g.lineWidth = 7;
      g.setLineDash([14, 9]);
      g.beginPath();
      g.arc(64, 64, 52, 0, Math.PI * 2);
      g.stroke();
      g.setLineDash([]);
      g.fillStyle = 'rgba(243,234,210,0.5)';
      g.beginPath();
      g.arc(64, 64, 8, 0, Math.PI * 2);
      g.fill();
    });
    this.ring = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }));
    this.ring.visible = false;
    this.ring.renderOrder = 5;
    d.scene.add(this.arc, this.ring);
  }

  private model(w: ThrownId) {
    let m = this.models.get(w);
    if (!m) this.models.set(w, (m = extraModel(w)!));
    return m.clone();
  }

  /** Where the hand lets go for a hero at `pv` facing `face`, and the launch velocity along `dir`. */
  launch(w: ThrownId, pv: ArrayLike<number>, face: number, dir: THREE.Vector3) {
    const o = new THREE.Vector3(pv[0] + Math.sin(face) * 0.35 - Math.cos(face) * 0.2, pv[1] + 1.65, pv[2] + Math.cos(face) * 0.35 + Math.sin(face) * 0.2);
    // a throw goes a little above the line looked along (an overarm lob)
    const d = dir.clone();
    d.y += 0.22;
    d.normalize();
    return { o, v: d.multiplyScalar(SPEC[w].v) };
  }

  /** Throw one `w` from `o` at velocity `v`. */
  throw(w: ThrownId, o: THREE.Vector3, v: THREE.Vector3) {
    const m = this.model(w);
    m.position.copy(o);
    this.d.scene.add(m);
    this.shots.push({ w, p: o.clone(), v: v.clone(), t: 0, m, spin: new THREE.Vector3(6 + Math.random() * 6, Math.random() * 3, Math.random() * 2), rest: false, struck: 0 });
    this.count.thrown++;
    this.d.play.events.push({ k: 'swing' });
  }

  private floorAt(x: number, z: number, under: boolean, py: number) {
    // (the floor of the level it was thrown on; over the edge of a deck or a roof, the one below)
    return level.floorAt(x, z, under ? py : Math.max(py, 0));
  }

  /** Cars that could be in the way near (x, z). */
  private carsNear(x: number, z: number, r: number): CarInst[] {
    const out: CarInst[] = [];
    const pick = (c: CarInst) => {
      if (Math.abs(c.x - x) < r && Math.abs(c.z - z) < r) out.push(c);
    };
    for (const c of this.d.traffic.cars) pick(c);
    for (const c of this.d.play.solids()) pick(c);
    for (const c of this.d.cars.parkedCars) pick(c);
    return out;
  }

  private inCar(c: CarInst, p: THREE.Vector3) {
    const [hw, hl] = CAR_HALF[c.t];
    const dx = p.x - c.x, dz = p.z - c.z, cs = Math.cos(c.yaw), sn = Math.sin(c.yaw);
    const lx = dx * cs - dz * sn, lz = dx * sn + dz * cs;
    const base = c.y ?? this.d.game.ground_y(c.x, c.z);
    return Math.abs(lx) < hw && Math.abs(lz) < hl && p.y > base + 0.15 && p.y < base + topOf(c.t);
  }

  update(dt: number, pv: ArrayLike<number>) {
    const { game, play } = this.d;
    const under = game.underground();
    this.hero[0] = pv[0];
    this.hero[1] = pv[2];
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const s = this.shots[i];
      s.t += dt;
      if (s.w === 'grenade' && s.t >= FUSE) {
        this.d.scene.remove(s.m);
        this.shots.splice(i, 1);
        this.count.booms++;
        play.explode(s.p.x, s.p.y, s.p.z, 0.55, true, '수류탄 투척');
        continue;
      }
      if (!s.rest) {
        let done = false;
        for (let k = 0, n = Math.ceil(dt / STEP); k < n && !done && !s.rest; k++) done = this.step(s, Math.min(STEP, dt / n), under, pv[1]);
        if (done) {
          this.d.scene.remove(s.m);
          this.shots.splice(i, 1);
          continue;
        }
        s.m.rotation.x += s.spin.x * dt;
        s.m.rotation.y += s.spin.y * dt;
        s.m.rotation.z += s.spin.z * dt;
      }
      s.m.position.copy(s.p);
      // what lies still for good goes after a while (a stone, a dud)
      if (s.rest && s.w !== 'grenade' && s.t > 30) {
        this.d.scene.remove(s.m);
        this.shots.splice(i, 1);
      }
    }
    this.fires.update(dt, pv);
  }

  /** One step of flight; true when the thing is gone (broke, went off). */
  private step(s: Shot, h: number, under: boolean, py: number): boolean {
    const { game, play, glass } = this.d;
    const a = s.p.clone();
    s.v.y -= G * h;
    s.p.addScaledVector(s.v, h);
    const sp = s.v.length();
    const along = Math.atan2(s.v.x, s.v.z);
    const sp0 = SPEC[s.w];
    // someone in the way (once each throw; a grenade only knocks)
    if (s.struck < 1 && sp > 4) {
      const dmg = s.w === 'grenade' ? 4 : WEAPONS[s.w].dmg;
      const n = play.strike(s.p.x, s.p.y, s.p.z, 0.42, dmg, along, { shove: 1.4 + sp * 0.06, lethal: false }, s.w, s.w === 'grenade' ? null : '폭행');
      if (n) {
        s.struck++;
        this.count.people += n;
        play.events.push({ k: 'punchHit' });
        if (s.w === 'bottle' || s.w === 'molotov') return this.shatter(s, under, py);
        s.v.multiplyScalar(-0.2);
        return false;
      }
    }
    // back at the thrower (off a wall): DURABLE.struck
    if ((s.w === 'bottle' || s.w === 'brick') && s.t > 0.3 && sp > 5 && Math.hypot(s.p.x - this.hero[0], s.p.z - this.hero[1]) < 0.4 && s.p.y > py + 0.2 && s.p.y < py + 1.9) {
      play.jolt(DURABLE.struck[s.w], along, 0);
      if (s.w === 'bottle') return this.shatter(s, under, py);
      s.v.multiplyScalar(-0.2);
      return false;
    }
    // a car: its window (from the side or the front) or its body
    for (const c of this.carsNear(s.p.x, s.p.z, 8)) {
      if (!this.inCar(c, s.p)) continue;
      this.count.cars++;
      glass.carShot(c, a, s.p, 'thrown', sp0.glass * Math.min(1.5, sp / 12));
      // (a small dent: addDamage reads a closing speed; 2.5 m/s and under bends nothing)
      addDamage(c, CAR_HALF[c.t], s.p.x, s.p.z, s.w === 'brick' ? 3.4 : s.w === 'grenade' ? 2.8 : 2.9, 0.3);
      if (s.w === 'bottle' || s.w === 'molotov') {
        if (s.w === 'molotov') play.ignite(c);
        return this.shatter(s, under, py);
      }
      // bounce off the body
      s.p.copy(a);
      s.v.set(-s.v.x * 0.3, Math.abs(s.v.y) * 0.3 + 0.5, -s.v.z * 0.3);
      return false;
    }
    // glass panels standing free (screen doors, balustrades) and walls (a façade's panes)
    const clr = game.camera_clear(a.x, a.y, a.z, s.p.x, s.p.y, s.p.z);
    const wall = clr < 0.999;
    const end = wall ? a.clone().lerp(s.p, clr) : s.p;
    const r = glass.shot(a, end, 'thrown', wall, sp0.glass * Math.min(1.5, sp / 12));
    if (r === 'break' || r === 'crack') this.count.glass++;
    if (r === 'break' && s.w !== 'molotov') {
      // through a pane that gave way: on, slower
      s.v.multiplyScalar(0.6);
      if (s.w === 'bottle') return this.shatter(s, under, py);
      return false;
    }
    if (wall || r === 'knock' || r === 'crack') {
      s.p.copy(end);
      if (s.w === 'bottle' || s.w === 'molotov') return this.shatter(s, under, py, true);
      // off the wall: the horizontal part turned back (the wall's normal is not known: straight back)
      const back = new THREE.Vector3(s.v.x, 0, s.v.z).setLength(0.25);
      s.p.sub(back);
      s.v.set(-s.v.x * sp0.bounce, s.v.y * 0.5, -s.v.z * sp0.bounce);
      play.events.push({ k: 'punchHit' });
      return false;
    }
    // the ground
    const fy = this.floorAt(s.p.x, s.p.z, under, py) + (s.w === 'brick' ? 0.04 : 0.035);
    if (s.p.y <= fy) {
      s.p.y = fy;
      if (s.w === 'bottle' || s.w === 'molotov') return this.shatter(s, under, py);
      if (Math.abs(s.v.y) > 2) {
        s.v.y = -s.v.y * sp0.bounce;
        s.v.x *= 0.6;
        s.v.z *= 0.6;
      } else {
        // rolling / sliding to a stop
        s.v.y = 0;
        const k = Math.max(0, 1 - h * (s.w === 'brick' ? 14 : 3));
        s.v.x *= k;
        s.v.z *= k;
        if (Math.hypot(s.v.x, s.v.z) < 0.15) s.rest = true;
      }
    }
    return false;
  }

  /** A bottle breaks at its point: the sound, the startle; a petrol bomb's pool catches. */
  private shatter(s: Shot, under: boolean, py: number, wall = false): boolean {
    const { game, play } = this.d;
    const p = s.p;
    this.d.glassSound('glass_break_small', p.x, p.y, p.z, 0.8);
    if (p.y > -1) game.scare_pedestrians(p.x, p.z, 9, 4);
    if (s.w === 'molotov') {
      // the pool runs down to the floor below the point it broke on
      const fx = wall ? p.x - Math.sin(Math.atan2(s.v.x, s.v.z)) * 0.6 : p.x, fz = wall ? p.z - Math.cos(Math.atan2(s.v.x, s.v.z)) * 0.6 : p.z;
      this.fires.ignite(fx, this.floorAt(fx, fz, under, py), fz, 2.0, 0);
      this.count.fires++;
      play.events.push({ k: 'boom', v: 0.12 });
      if (play.stars < 2) play.crime(2 - play.stars, '화염병 투척');
      else play.crime(1, '방화');
    } else {
      // the noise draws eyes: a hunting patrol goes to look where it broke
      if (play.stars > 0 && Math.hypot(p.x - this.hero[0], p.z - this.hero[1]) > 15) play.tipOff(p.x, p.z);
    }
    return true;
  }

  /** The arc a throw of `w` from the hero would take (while aiming), and the ring where it lands. */
  preview(w: ThrownId | null, pv: ArrayLike<number>, face: number, dir: THREE.Vector3) {
    if (!w) {
      this.arc.visible = this.ring.visible = false;
      return;
    }
    const { game } = this.d;
    const under = game.underground();
    const { o, v } = this.launch(w, pv, face, dir);
    const p = o.clone();
    let n = 0;
    const h = 1 / 30;
    const pts = this.arcPts;
    let landed = false;
    for (; n < 159; n++) {
      pts[n * 3] = p.x;
      pts[n * 3 + 1] = p.y;
      pts[n * 3 + 2] = p.z;
      const a = p.clone();
      v.y -= G * h;
      p.addScaledVector(v, h);
      const clr = game.camera_clear(a.x, a.y, a.z, p.x, p.y, p.z);
      if (clr < 0.999) {
        p.copy(a.lerp(p, clr));
        landed = true;
        n++;
        break;
      }
      const fy = this.floorAt(p.x, p.z, under, pv[1]);
      if (p.y <= fy) {
        p.y = fy;
        landed = true;
        n++;
        break;
      }
    }
    pts[n * 3] = p.x;
    pts[n * 3 + 1] = p.y;
    pts[n * 3 + 2] = p.z;
    const geo = this.arc.geometry;
    geo.setDrawRange(0, n + 1);
    geo.getAttribute('position').needsUpdate = true;
    this.arc.computeLineDistances();
    this.arc.visible = true;
    this.ring.visible = landed;
    if (landed) {
      this.ring.position.set(p.x, p.y + 0.04, p.z);
      const r = w === 'grenade' ? 5.5 : w === 'molotov' ? 2.4 : 0.7;
      this.ring.scale.set(r * 2, 1, r * 2);
    }
  }

  stats() {
    return { ...this.count, flying: this.shots.length, burning: this.fires.patches.length, alight: this.fires.alight.length };
  }
}

// ------------------------------------------------------------------ fire

interface Patch {
  x: number;
  y: number;
  z: number;
  r: number;
  /** Seconds burning, how long it burns, generation (a spread patch spreads less). */
  t: number;
  life: number;
  gen: number;
  spread: number;
  m: THREE.Mesh;
  tick: number;
  puff: number;
}

/** Someone burning (a victim of play/victims.ts), or the player (`v` null). */
interface Alight {
  v: { x: number; y: number; z: number; dead?: boolean; st?: string } | null;
  t: number;
  tick: number;
}

/**
 * Burning pools: a painted flame disc on the ground under rising flame and smoke puffs (the
 * explosion layer's billboards, play.smoke), spreading to a few smaller pools in its first moments,
 * burning ten-odd seconds and leaving a scorch. People in a pool catch fire and run burning for a
 * few seconds; vehicles over one catch fire (play.ignite). No light is added (the bloom carries
 * the glow).
 */
export class Fires {
  readonly patches: Patch[] = [];
  readonly alight: Alight[] = [];
  private flameM: THREE.MeshBasicMaterial | null = null;
  private scorchM: THREE.MeshBasicMaterial | null = null;
  private scorch: { m: THREE.Mesh; t: number }[] = [];
  private geo = new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2);
  private playerFireT = 0;

  constructor(private d: ThrowDeps) {}

  private mats() {
    if (!this.flameM) {
      // licking flame tongues round a white-hot middle, petrol blue at the rim
      const t = canvasTexture(128, 128, (g) => {
        const r = g.createRadialGradient(64, 64, 4, 64, 64, 64);
        r.addColorStop(0, 'rgba(255,240,200,1)');
        r.addColorStop(0.35, 'rgba(255,150,40,0.95)');
        r.addColorStop(0.75, 'rgba(200,60,10,0.6)');
        r.addColorStop(0.92, 'rgba(60,70,160,0.35)');
        r.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = r;
        g.fillRect(0, 0, 128, 128);
        for (let i = 0; i < 60; i++) {
          const a = Math.random() * Math.PI * 2, d = 10 + Math.random() * 44;
          g.fillStyle = `rgba(255,${120 + Math.random() * 100},20,${0.2 + Math.random() * 0.3})`;
          g.beginPath();
          g.ellipse(64 + Math.cos(a) * d, 64 + Math.sin(a) * d, 3 + Math.random() * 6, 1.5 + Math.random() * 3, a, 0, Math.PI * 2);
          g.fill();
        }
      });
      this.flameM = new THREE.MeshBasicMaterial({ map: t, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, color: new THREE.Color(2.2, 1.6, 1.1), polygonOffset: true, polygonOffsetFactor: -5 });
      const st = canvasTexture(128, 128, (g) => {
        const r = g.createRadialGradient(64, 64, 6, 64, 64, 64);
        r.addColorStop(0, 'rgba(10,9,8,0.85)');
        r.addColorStop(0.7, 'rgba(18,15,12,0.5)');
        r.addColorStop(1, 'rgba(20,18,16,0)');
        g.fillStyle = r;
        g.fillRect(0, 0, 128, 128);
        for (let i = 0; i < 90; i++) {
          g.fillStyle = `rgba(${Math.random() < 0.5 ? '5,5,5' : '60,50,40'},${Math.random() * 0.3})`;
          g.beginPath();
          g.arc(Math.random() * 128, Math.random() * 128, 1 + Math.random() * 5, 0, Math.PI * 2);
          g.fill();
        }
      });
      this.scorchM = new THREE.MeshBasicMaterial({ map: st, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 });
    }
    return { flame: this.flameM, scorch: this.scorchM! };
  }

  /** A pool catches at (x, y, z), radius `r`. */
  ignite(x: number, y: number, z: number, r: number, gen: number) {
    if (this.patches.length >= 14) return;
    const m = new THREE.Mesh(this.geo, this.mats().flame);
    m.position.set(x, y + 0.05, z);
    m.scale.setScalar(0.3);
    m.renderOrder = 4;
    this.d.scene.add(m);
    this.patches.push({ x, y, z, r, t: 0, life: 9 + Math.random() * 5 - gen * 2, gen, spread: 0, m, tick: 0, puff: 0 });
  }

  update(dt: number, pv: ArrayLike<number>) {
    const { game, play } = this.d;
    for (let i = this.patches.length - 1; i >= 0; i--) {
      const p = this.patches[i];
      p.t += dt;
      const grow = Math.min(1, p.t / 0.8), fade = Math.max(0, Math.min(1, (p.life - p.t) / 3));
      const r = p.r * grow * (0.6 + 0.4 * fade);
      p.m.scale.setScalar(Math.max(0.05, r * (0.95 + 0.08 * Math.sin(p.t * 17 + i))));
      p.m.rotation.y += dt * 0.6;
      // flames and smoke rising from the pool (fewer as it dies)
      p.puff -= dt;
      if (p.puff <= 0 && fade > 0.05) {
        p.puff = 0.07 / Math.max(0.3, fade);
        const a = Math.random() * Math.PI * 2, d = Math.sqrt(Math.random()) * r * 0.8;
        play.smoke.push({ x: p.x + Math.cos(a) * d, y: p.y + 0.2, z: p.z + Math.sin(a) * d, k: Math.random() < 0.8 ? 2 : 1 });
      }
      // the petrol runs: a couple of smaller pools in its first moment
      if (p.gen < 2 && p.t > 0.4 && p.spread < 2 - p.gen && Math.random() < dt * 3) {
        p.spread++;
        const a = Math.random() * Math.PI * 2, d = p.r * (0.9 + Math.random() * 0.6);
        const nx = p.x + Math.cos(a) * d, nz = p.z + Math.sin(a) * d;
        const q = game.resolve_circle(nx, nz, 0.3);
        if (Math.abs(q[0] - nx) + Math.abs(q[1] - nz) < 0.05 && game.camera_clear(p.x, p.y + 0.3, p.z, nx, p.y + 0.3, nz) > 0.99) this.ignite(nx, p.y, nz, p.r * 0.65, p.gen + 1);
      }
      // what is in the pool burns (four times a second)
      p.tick -= dt;
      if (p.tick <= 0 && fade > 0.15) {
        p.tick = 0.25;
        const n = play.strike(p.x, p.y + 0.5, p.z, r, 3, Math.random() * Math.PI * 2, { shove: 0.3, lethal: true }, 'molotov', '방화');
        if (n) this.catchNear(p.x, p.z, r);
        for (const c of [...this.d.traffic.cars, ...play.solids(), ...this.d.cars.parkedCars]) {
          if (Math.abs(c.x - p.x) > r + 3 || Math.abs(c.z - p.z) > r + 3 || (c.y && Math.abs(c.y - p.y) > 3)) continue;
          const [hw, hl] = CAR_HALF[c.t];
          const dx = p.x - c.x, dz = p.z - c.z, cs = Math.cos(c.yaw), sn = Math.sin(c.yaw);
          if (Math.abs(dx * cs - dz * sn) < hw + r * 0.7 && Math.abs(dx * sn + dz * cs) < hl + r * 0.7 && !(c as { burnt?: boolean }).burnt) play.ignite(c);
        }
        // the player standing in it
        if (!play.driving && Math.hypot(pv[0] - p.x, pv[2] - p.z) < r && Math.abs(pv[1] - p.y) < 1.5) this.playerFireT = Math.max(this.playerFireT, DURABLE.fire.burnS);
      }
      if (p.t >= p.life) {
        this.d.scene.remove(p.m);
        this.patches.splice(i, 1);
        const sm = new THREE.Mesh(this.geo, this.mats().scorch.clone());
        sm.position.set(p.x, p.y + 0.03, p.z);
        sm.scale.setScalar(p.r * 1.1);
        this.d.scene.add(sm);
        this.scorch.push({ m: sm, t: 0 });
        if (this.scorch.length > 24) this.dropScorch(this.scorch.shift()!);
      }
    }
    // people on fire run with flames on them; it wears off or they go down
    for (let i = this.alight.length - 1; i >= 0; i--) {
      const a = this.alight[i];
      a.t -= dt;
      a.tick -= dt;
      const v = a.v!;
      if (a.tick <= 0) {
        a.tick = 0.12;
        play.smoke.push({ x: v.x + (Math.random() - 0.5) * 0.3, y: v.y + 0.6 + Math.random() * 0.9, z: v.z + (Math.random() - 0.5) * 0.3, k: 2 });
      }
      if (a.t <= 0 || v.dead) this.alight.splice(i, 1);
    }
    if (this.playerFireT > 0 && play.state === 'play') {
      this.playerFireT -= dt;
      if ((this.playerFireT * 8) % 1 < dt * 8) play.smoke.push({ x: pv[0], y: pv[1] + 0.8 + Math.random() * 0.6, z: pv[2], k: 2 });
      // (half-second bites of DURABLE.fire.perSec)
      if ((this.playerFireT * 2) % 1 < dt * 2) play.jolt(DURABLE.fire.perSec * 0.5, Math.random() * Math.PI * 2, 0);
    }
    for (let i = this.scorch.length - 1; i >= 0; i--) {
      const s = this.scorch[i];
      s.t += dt;
      (s.m.material as THREE.MeshBasicMaterial).opacity = 1 - Math.min(1, Math.max(0, (s.t - 50) / 40));
      if (s.t > 90) {
        this.dropScorch(s);
        this.scorch.splice(i, 1);
      }
    }
  }

  /** The people a pool just burned are alight for a few seconds (flames on them as they run). */
  private catchNear(x: number, z: number, r: number) {
    for (const v of this.d.play.victims.list) {
      if (v.dead || Math.hypot(v.x - x, v.z - z) > r + 0.5) continue;
      const had = this.alight.find((a) => a.v === v);
      if (had) had.t = Math.max(had.t, 4);
      else this.alight.push({ v, t: 4 + Math.random() * 2, tick: 0 });
      // running from the flames, burning: a few more hurts while it lasts
      if (v.st !== 'down' && v.st !== 'fall' && v.st !== 'fly') this.d.play.victims.scare(v, x, z);
      v.hp -= 4;
      if (v.hp <= 0 && !v.went) this.d.play.victims.hit(v, 1, Math.random() * 6.28, { tx: x, tz: z, lethal: true, drop: true });
    }
  }

  get playerBurning() {
    return this.playerFireT > 0;
  }

  private dropScorch(s: { m: THREE.Mesh; t: number }) {
    this.d.scene.remove(s.m);
    (s.m.material as THREE.Material).dispose();
  }
}

// ------------------------------------------------------------------ pickups

/** What lies about (weights per pick): mostly bottles by the bins and stones off broken kerbs. */
const LOOSE: [WeaponId, number][] = [['bottle', 50], ['brick', 34], ['pipe', 7], ['bat', 4], ['umbrella', 5]];
const CELL = 48;

export interface Loose {
  w: WeaponId;
  x: number;
  y: number;
  z: number;
  yaw: number;
  key: number;
  m: THREE.Group | null;
}

/**
 * Things to pick up on the pavement near the player: up to two per 48 m cell where a seeded spot
 * beside a lane is clear of walls, the same every game; once taken they stay gone for the session.
 */
export class Pickups {
  readonly near: Loose[] = [];
  private cells = new Map<number, Loose[]>();
  private taken = new Set<number>();
  private models = new Map<WeaponId, THREE.Group>();
  private at = { x: 1e9, z: 1e9 };
  /** Spots tried and given up (debug): off the cell, inside a wall. */
  readonly rejected = { cell: 0, wall: 0 };

  constructor(private game: Game, private scene: THREE.Scene, private lanes: Traffic['lanes'], private laneIdx: Map<number, number[]>) {}

  private model(w: WeaponId) {
    let m = this.models.get(w);
    if (!m) this.models.set(w, (m = extraModel(w)!));
    return m.clone();
  }

  private cell(ci: number, cj: number): Loose[] {
    const key = ci * 73856093 ^ cj * 19349663;
    let list = this.cells.get(key);
    if (list) return list;
    list = [];
    let seed = (key >>> 0) || 1;
    const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
    const lanes = this.laneIdx.get(ci * 100003 + cj) ?? [];
    for (let k = 0; k < 2 && lanes.length; k++) {
      if (rnd() < 0.35) continue;
      const L = this.lanes[lanes[Math.floor(rnd() * lanes.length)]];
      // a segment of it that starts in this cell (a lane can run through many cells)
      const segs: number[] = [];
      for (let q = 0; q + 1 < L.pts.length / 2; q++) if (Math.floor(L.pts[q * 2] / CELL) === ci && Math.floor(L.pts[q * 2 + 1] / CELL) === cj) segs.push(q);
      if (!segs.length) continue;
      const j = segs[Math.floor(rnd() * segs.length)];
      const ax = L.pts[j * 2], az = L.pts[j * 2 + 1], bx = L.pts[j * 2 + 2], bz = L.pts[j * 2 + 3];
      const u = rnd(), dl = Math.hypot(bx - ax, bz - az) || 1;
      // on the kerb side, beyond the lane: by a wall or a bin
      const off = 3.2 + rnd() * 3;
      const x0 = ax + (bx - ax) * u - ((bz - az) / dl) * off, z0 = az + (bz - az) * u + ((bx - ax) / dl) * off;
      if (Math.floor(x0 / CELL) !== ci || Math.floor(z0 / CELL) !== cj) {
        this.rejected.cell++;
        continue;
      }
      // nudged off a pole or a bin is fine; pushed far (inside a building) is not
      const r = this.game.resolve_circle(x0, z0, 0.35);
      const x = r[0], z = r[1];
      if (Math.hypot(x - x0, z - z0) > 0.8) {
        this.rejected.wall++;
        continue;
      }
      let q = rnd() * 100, w: WeaponId = 'bottle';
      for (const [id, wt] of LOOSE) {
        if (q < wt) {
          w = id;
          break;
        }
        q -= wt;
      }
      const id = key * 4 + k;
      if (this.taken.has(id)) continue;
      list.push({ w, x, y: this.game.ground_y(x, z), z, yaw: rnd() * 6.28, key: id, m: null });
    }
    this.cells.set(key, list);
    return list;
  }

  update(px: number, pz: number, under: boolean) {
    if (Math.hypot(px - this.at.x, pz - this.at.z) < 8) return;
    this.at = { x: px, z: pz };
    const keep = new Set<Loose>();
    if (!under) {
      const ci = Math.floor(px / CELL), cj = Math.floor(pz / CELL);
      for (let j = cj - 1; j <= cj + 1; j++) for (let i = ci - 1; i <= ci + 1; i++) for (const l of this.cell(i, j)) if (!this.taken.has(l.key)) keep.add(l);
    }
    for (const l of this.near) if (!keep.has(l) && l.m) {
      this.scene.remove(l.m);
      l.m = null;
    }
    this.near.length = 0;
    for (const l of keep) {
      if (!l.m) {
        l.m = this.model(l.w);
        // lying on its side
        l.m.position.set(l.x, l.y + (l.w === 'brick' ? 0.04 : 0.032), l.z);
        l.m.rotation.set(0, l.yaw, 0);
        if (l.w !== 'brick') l.m.rotateZ(Math.PI / 2).rotateX(Math.PI / 2);
        this.scene.add(l.m);
      }
      this.near.push(l);
    }
  }

  /** The loose thing within reach of (x, z), if any. */
  within(x: number, z: number, r = 1.3): Loose | null {
    let best: Loose | null = null, bd = r;
    for (const l of this.near) {
      const d = Math.hypot(l.x - x, l.z - z);
      if (d < bd && level.with(l.y, 1.5)) [bd, best] = [d, l];
    }
    return best;
  }

  take(l: Loose) {
    this.taken.add(l.key);
    if (l.m) this.scene.remove(l.m);
    l.m = null;
    const i = this.near.indexOf(l);
    if (i >= 0) this.near.splice(i, 1);
  }
}

/** Lanes binned by Pickups' cells (built once, the first time pickups load). */
export function laneCells(lanes: Traffic['lanes']) {
  const m = new Map<number, number[]>();
  lanes.forEach((L, i) => {
    if (L.busOnly || L.tunnel) return;
    const seen = new Set<number>();
    for (let k = 0; k < L.pts.length; k += 2) {
      const key = Math.floor(L.pts[k] / CELL) * 100003 + Math.floor(L.pts[k + 1] / CELL);
      if (seen.has(key)) continue;
      seen.add(key);
      let a = m.get(key);
      if (!a) m.set(key, (a = []));
      a.push(i);
    }
  });
  return m;
}
