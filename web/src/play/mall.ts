// Inside 애겸타워's mall (render/aqmall.ts lays it out): walked into by its open doors, up by the
// escalators and the lifts, to the hotel's lobby by the hotel's own.
//
//   - The floors are built a slice a frame when the player is near (the first within NEAR_0, the
//     others within NEAR_UP), shown a material a frame, and let go beyond FAR. Only the floors he can see
//     are drawn: his own and the ones through the well.
//   - What he stands on: the floor plates, lifted with the tower (Surface.pad) while he goes by the
//     land under him; the first floor is the land itself. The plates are there before the shops.
//   - An escalator is a sloped surface he is carried along; its steps are one mesh moved round
//     within a tread's length.
//   - A lift is a floor that moves (as play/towers.ts): E calls it, E inside picks the floor (again
//     for the next one up), and it leaves when no more is pressed.
import { Q } from '../settings';
import * as THREE from 'three';
import type { Game } from '../wasm/kta_wasm.js';
import type { Walker } from '../render/humans';
import { polySurface, type Climb, type Surface } from './climb';
import { level } from './level';
import { setRoomLight } from '../render/lampgrid';
import { AQ, AQ_LIVE, FLOORS, HOTEL_Y, aqLocal, aqPad, aqWorld } from '../render/aqsite';
import { CAR, HOTEL, HOTEL_F, IN, LIFTS, buildFloor, buildLane, frame, lanes, plates, rectSurface, wellCap, type Built, type Lane, type LiftPlan } from '../render/aqmall';
import { Builder } from '../render/interiors';
import { indicatorCanvas, mat, setInteriorGlow } from '../render/intex';
import { shadeMat } from '../render/aqgoods';
import { padGeometry, terrainT } from '../render/terrain';
import { slice } from '../render/slices';
import { riderPose, ACT } from '../render/acts';

export interface MallDeps {
  game: Game;
  scene: THREE.Scene;
  climb: Climb;
  free: () => boolean;
  hour: () => number;
  toast: (text: string, ms?: number) => void;
  sound: (name: string, vol?: number) => void;
}

/** From the tower's outline (m): the first floor, the others, everything let go. */
const NEAR_0 = 75, NEAR_UP = 30, FAR = 120;
/** An escalator's speed along the ground (m/s). */
const ESC = 0.55;
/** People drawn at once, and how near. */
const PEOPLE = Q.shader >= 2 ? 52 : 26, PEOPLE_R = 42;
const ORDER = [0, 1, 2, 3, 4, HOTEL_F];
const CEIL: Record<number, number> = { 0: 6.0, 1: 4.1, 2: 4.1, 3: 4.1, 4: 4.5, [HOTEL_F]: 4.6 };
const yOf = (f: number) => (f === HOTEL_F ? HOTEL_Y : FLOORS[f]);
const NAME: Record<number, string> = { 0: '1층 · 뷰티 · 카페 · 편의점', 1: '2층 · 캐릭터 · 팬 굿즈', 2: '3층 · 생활 · 취미', 3: '4층 · 패션 · 전시', 4: '5층 · 만화 · 피규어 · 식당가', [HOTEL_F]: '7층 · 위크데이 인 로비' };

interface Floor extends Built {
  /** Meshes not shown yet (one a frame). */
  hidden: THREE.Object3D[];
  people: Walker[];
  taken: Map<number, number>;
}
interface Stair {
  l: Lane;
  fixed: THREE.Group;
  steps: THREE.Mesh;
  pitch: [number, number, number];
  surf: Surface;
  sides: Surface[];
  riders: { k: number; w: Walker }[];
}
interface Lift {
  p: LiftPlan;
  group: THREE.Group;
  doors: THREE.Mesh[];
  /** Per stop: the landing's two panels, its shut door. */
  landing: { panels: THREE.Mesh[]; shut: Surface; y: number }[];
  floor: Surface;
  ind: ReturnType<typeof indicatorCanvas>;
  indMat: THREE.Material;
  /** Heights over the pad. */
  y: number;
  at: number;
  to: number;
  from: number;
  want: number;
  state: 'open' | 'closing' | 'run' | 'opening';
  k: number;
  t: number;
  dur: number;
  label: string;
}

/** A quad's corners, facing up. */
const FOOT = [[-1, -1], [-1, 1], [1, 1], [-1, -1], [1, 1], [1, -1]] as const;
const rnd = (n: number) => {
  let h = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

export class Mall {
  private root = new THREE.Group();
  private floors = new Map<number, Floor>();
  private stairs: Stair[] = [];
  private lifts: Lift[] = [];
  /** The well's ceilings (render/aqmall.ts wellCap), floors 1 to 4. */
  private caps: THREE.Object3D[] = [];
  /** The upper floors to stand on, whether their shops are up yet or not. */
  private slabs: { f: number; s: Surface }[] = [];
  private job: { f: number; g: Generator<void, Built> } | null = null;
  private pad = aqPad();
  private phase = 0;
  private hintT = 0;
  private hourT = 0;
  private told = -1;
  /** The floor whose space the player is in, to draw and to keep the camera under its ceiling (null: outside;
   * on an escalator the one he leaves, then the one he comes to), and the lift he is in. */
  cur: number | null = null;
  /** The floor he stands on, by its own height (level.room): what greets and serves him. Null on an
   * escalator between two floors, in a moving lift, under or over the mall. */
  here: number | null = null;
  private car: Lift | null = null;
  private near = false;
  stats = { sliceMs: 0, sliceAt: '', builds: 0, drops: 0, rides: 0, tris: 0 };

  constructor(private d: MallDeps) {
    this.root.name = 'surface:aqmall';
    d.scene.add(this.root, this.feet);
    d.climb.providers.push((x, z) => this.surfaces(x, z));
    for (const f of ORDER.slice(1)) for (const r of f === HOTEL_F ? HOTEL : plates(f)) this.slabs.push({ f, s: rectSurface(r, yOf(f), this.pad) });
  }

  /** The soft dark under the people's feet and his own: one mesh of quads, moved each frame. */
  private feet = (() => {
    const g = new THREE.BufferGeometry(), n = PEOPLE + 14;
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 18), 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(Array.from({ length: n * 6 }, () => [0, 1, 0]).flat(), 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => FOOT.flatMap(([a, b]) => [(a + 1) / 2, (b + 1) / 2])).flat(), 2));
    const m = new THREE.Mesh(g, shadeMat());
    m.name = 'surface:aqmall-feet';
    m.frustumCulled = false;
    m.matrixAutoUpdate = false;
    m.visible = false;
    return m;
  })();
  private shadeFeet() {
    const f = this.peopled(), p = this.feet.geometry.getAttribute('position') as THREE.BufferAttribute;
    let n = 0;
    const put = (x: number, z: number, y: number) => {
      if (n + 6 > p.count) return;
      for (const [a, b] of FOOT) {
        const X = x + a * 0.4, Z = z + b * 0.4;
        // (level with the floor over the sloping land)
        p.setXYZ(n++, X, y + 0.035 + (f!.k ? terrainT(x, z) - terrainT(X, Z) : 0.05), Z);
      }
    };
    if (f && this.cur !== null) {
      for (const w of f.people) if (Math.hypot(w.x - this.at[0], w.z - this.at[1]) < PEOPLE_R) put(w.x, w.z, w.y);
      if (!this.car && level.y < this.floorAt(f.k, ...this.at) + 0.1) put(...this.at, this.floorAt(f.k, ...this.at));
    }
    this.feet.visible = n > 0;
    if (!n) return;
    this.feet.geometry.setDrawRange(0, n);
    p.needsUpdate = true;
  }

  /** He is in the station, on a stair to it or on some deck: under or over the mall, whatever his x and z. */
  private out() {
    return level.y < -1.5 || (level.place !== 'street' && level.place !== 'roof');
  }
  /** The height over the ground at (x, z) of what is y over the tower's pad. */
  private local(y: number, x: number, z: number) {
    return y + this.pad - terrainT(x, z);
  }
  private floorAt(f: number, x: number, z: number) {
    return f === 0 ? 0 : this.local(yOf(f), x, z);
  }

  // ------------------------------------------------------------------ building
  private build(dist: number) {
    if (this.job) {
      const t0 = performance.now(), f = this.job.f;
      const r = slice(this.job.g, 0.8);
      this.time(t0, `floor ${f}`);
      if (r) {
        const fl: Floor = { ...r.value, hidden: [...r.value.group.children], people: [], taken: new Map() };
        for (const o of fl.hidden) o.visible = false;
        this.floors.set(f, fl);
        this.stats.builds++;
        this.stats.tris += fl.tris;
        this.root.add(fl.group);
        this.populate(fl);
        this.job = null;
      }
      return;
    }
    // the escalators and the lifts first, one a frame
    const all = this.lanePlan;
    if (dist < NEAR_0 && this.floors.has(0)) {
      const t0 = performance.now();
      if (this.stairs.length < all.length) {
        const l = all[this.stairs.length], b = buildLane(l);
        const i = this.stairs.length, riders: Stair['riders'] = [];
        for (let k = 0; k < 2; k++) if (rnd(i * 31 + k) < 0.6) riders.push({ k: rnd(i * 57 + k), w: this.body(7000 + i * 13 + k, 'passenger') });
        this.stairs.push({ l, ...b, riders });
        this.root.add(b.fixed, b.steps);
        this.time(t0, 'lane');
        return;
      }
      if (this.caps.length < 4) {
        const c = wellCap(this.caps.length);
        this.caps.push(c);
        this.root.add(c);
        return;
      }
      if (this.lifts.length < LIFTS.length) {
        this.lifts.push(this.buildLift(LIFTS[this.lifts.length]));
        this.time(t0, 'lift');
        return;
      }
    }
    // the floor he is on, then the ones by it
    const c = this.cur ?? 0;
    const want = ORDER.filter((f) => !this.floors.has(f) && dist < (f === 0 ? NEAR_0 : NEAR_UP)).sort((a, b) => Math.abs(a - c) - Math.abs(b - c))[0];
    if (want !== undefined) this.job = { f: want, g: buildFloor(want) };
  }
  private lanePlan: Lane[] = lanes();
  private time(t0: number, at: string) {
    const ms = performance.now() - t0;
    if (ms > this.stats.sliceMs) (this.stats.sliceMs = +ms.toFixed(1)), (this.stats.sliceAt = at);
  }

  private drop() {
    this.job = null;
    if (!this.floors.size && !this.stairs.length) return;
    this.root.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
    this.root.clear();
    for (const L of this.lifts) L.ind.tex.dispose(), L.indMat.dispose();
    this.floors.clear();
    this.stairs = [];
    this.lifts = [];
    this.caps = [];
    this.car = null;
    this.stats.tris = 0;
    this.stats.drops++;
    AQ_LIVE.ground = AQ_LIVE.upper = false;
  }

  private buildLift(p: LiftPlan): Lift {
    const { hw, hd, H, door, dh } = CAR, B = new Builder(frame(0, 5)), key = 'elevator';
    const [u, v] = [p.u, p.v], sides = new Set(p.stops.map((s) => s.side));
    const g0 = p.stops[0].f;
    B.box('aqMarble', u, -0.06, v, 2 * hw, 0.07, 2 * hd, 0, 1);
    B.box('ceiling', u, H, v, 2 * hw, 0.06, 2 * hd, 0, 1);
    B.box('light', u, H - 0.02, v, 0.9, 0.02, 0.5);
    for (const s of [-1, 1]) B.sheet(key, u + s * hw, H / 2, v, 2 * hd, H, (-s * Math.PI) / 2, 1);
    for (const s of [-1, 1] as const) {
      // (a car wall faces inwards: the front one towards -v)
      const a = s > 0 ? Math.PI : 0, at = v + s * hd;
      if (!sides.has(s)) {
        B.sheet(key, u, H / 2, at, 2 * hw, H, a, 1);
        B.quad('mirror', u, 1.45, at - s * 0.01, 1.2, 1.0, a);
        B.box('steel', u, 0.88, at - s * 0.05, 1.5, 0.04, 0.04);
      } else {
        for (const q of [-1, 1]) B.sheet(key, u + (q * (hw + door / 2)) / 2, H / 2, at, hw - door / 2, H, a, 1);
        B.sheet(key, u, (dh + H) / 2, at, door, H - dh, a, 1);
        B.box('steel', u + (hw - 0.14), 0.9, at - s * 0.02, 0.18, 0.6, 0.03);
      }
    }
    const group = B.finish();
    const ind = indicatorCanvas();
    const indMat = new THREE.MeshStandardMaterial({ map: ind.tex, emissive: 0xffffff, emissiveMap: ind.tex, emissiveIntensity: 0.9, roughness: 0.5 });
    const yaw = Math.atan2(...(([ax, az], [bx, bz]) => [bx - ax, bz - az] as [number, number])(aqWorld(0, 0), aqWorld(0, 1)));
    const quad = (y: number, vv: number, a: number, parent: THREE.Object3D) => {
      const g = new THREE.PlaneGeometry(0.34, 0.17), [x, z] = aqWorld(u, vv);
      g.applyMatrix4(new THREE.Matrix4().makeRotationY(yaw + a).setPosition(x, y, z));
      padGeometry(g, this.pad);
      parent.add(new THREE.Mesh(g, indMat));
    };
    for (const s of sides) quad(2.23, v + s * (hd - 0.02), s > 0 ? Math.PI : 0, group);
    const [ux, uz] = (([ax, az], [bx, bz]) => [bx - ax, bz - az])(aqWorld(0, 0), aqWorld(1, 0));
    // a sliding panel: built where it stands shut, moved along u
    const panel = (y: number, vv: number, s: number, parent: THREE.Object3D) => {
      const g = new THREE.BoxGeometry(door / 2, dh, 0.04), [x, z] = aqWorld(u + (s * door) / 4, vv);
      g.applyMatrix4(new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y + dh / 2, z));
      padGeometry(g, this.pad);
      const m = new THREE.Mesh(g, mat('doorSteel'));
      m.userData.slide = [ux * s * (door / 2) * 0.96, uz * s * (door / 2) * 0.96];
      parent.add(m);
      return m;
    };
    for (const o of group.children) padGeometry((o as THREE.Mesh).geometry, this.pad);
    const doors: THREE.Mesh[] = [];
    for (const s of sides) for (const q of [-1, 1]) doors.push(panel(0, v + s * (hd - 0.03), q, group));
    for (const m of doors) m.userData.side = m === doors[0] || m === doors[1] ? [...sides][0] : [...sides][1];
    this.root.add(group);
    const [cx, cz] = aqWorld(u, v);
    const landing = p.stops.map((s) => {
      const y = s.f === 0 ? terrainT(cx, cz) - this.pad : yOf(s.f), wall = this.wallV(p, s);
      const panels = [-1, 1].map((q) => panel(y, wall, q, this.root));
      const shut = this.rect(u - door / 2, u + door / 2, wall - 0.06, wall + 0.06, y + 3, { solid: 3.2, pad: this.pad, tag: -65 });
      quad(y + dh + 0.42, wall + s.side * 0.09, s.side > 0 ? 0 : Math.PI, this.root);
      return { panels, shut, y };
    });
    const y0 = landing[0].y;
    const L: Lift = {
      p, group, doors, landing, ind, indMat, y: y0, at: 0, to: y0, from: y0, want: -1, state: 'open', k: 1, t: 0, dur: 0, label: '',
      floor: this.rect(u - hw - 0.1, u + hw + 0.1, v - 0.95, v + 0.95, y0, { pad: this.pad, tag: -64 }),
    };
    void g0;
    this.place(L);
    return L;
  }
  /** The line of a landing's door. */
  private wallV(p: LiftPlan, s: LiftPlan['stops'][number]) {
    return s.f === HOTEL_F ? -3.84 : s.side < 0 ? -6.06 : -3.06;
  }
  private rect(a: number, b: number, c: number, e: number, top: number, extra: Partial<Surface>) {
    return polySurface('prop', new Float32Array([...aqWorld(a, c), ...aqWorld(b, c), ...aqWorld(b, e), ...aqWorld(a, e)]), top, extra);
  }

  // ------------------------------------------------------------------ people
  private litFloor: number | null = null;
  /** The ceiling lamps' light on the people of floor k and of those seen up and down the well. */
  private lightRoom(k: number | null) {
    if (k === this.litFloor) return;
    this.litFloor = k;
    if (k === null) return setRoomLight(null);
    const [mx, mz] = aqWorld(9, 0), [ax, az] = aqWorld(1, 0), y = this.floorAt(k, mx, mz);
    setRoomLight({ x: AQ.x, z: AQ.z, ax: ax - AQ.x, az: az - AQ.z, ...(k ? { u0: IN.u0, u1: IN.u1, v0: IN.v0, v1: IN.v1, y0: y - 6, y1: y + 10 } : { u0: -36, u1: 54, v0: -14.6, v1: 12.5, y0: y - 1, y1: y + 12 }) });
  }
  private body(seed: number, role: string): Walker {
    return { x: 0, y: 0, z: 0, yaw: 0, v: 0, u: rnd(seed), seed: rnd(seed + 1), scale: 0.93 + rnd(seed + 2) * 0.12, civ: true, role };
  }
  private populate(f: Floor) {
    const h = this.d.hour(), busy = h >= 11 && h < 21 ? 1 : h >= 8 && h < 23 ? 0.5 : 0.12;
    f.people = [];
    f.taken.clear();
    const put = (p: { x: number; z: number; yaw: number }, seed: number, role: string) => {
      const w = this.body(seed, role);
      (w.x = p.x), (w.z = p.z), (w.yaw = p.yaw), (w.y = this.floorAt(f.k, p.x, p.z));
      f.people.push(w);
    };
    f.staff.forEach((p, i) => put(p, f.k * 997 + i * 7, 'clerk'));
    f.browse.forEach((p, i) => rnd(f.k * 131 + i * 11) < 0.5 * busy && put(p, f.k * 503 + i * 5 + 90001, 'passenger'));
    const acts = [ACT.talk, ACT.text, ACT.none, ACT.read, ACT.coffee];
    f.seats.forEach((q, i) => {
      if (rnd(f.k * 77 + i * 3 + 5) < 0.6 * busy) f.taken.set(i, riderPose(1, acts[Math.floor(rnd(i * 9 + f.k) * acts.length)], rnd(i * 5 + 2) < 0.7 ? 0 : 4));
    });
    f.outside.forEach((p, i) => rnd(i * 13 + 7) < 0.25 + 0.7 * busy && put(p, i * 23 + 70001, 'passenger'));
    // in from the square by the front doors and out again
    if (f.k === 0)
      for (let i = 0; i < 7; i++) {
        if (rnd(i + 900) > busy) continue;
        const w = this.body(i * 29 + 60000, 'passenger') as Walker & { walk?: object }, lane = i % 3;
        w.walk = lane < 2 ? { a: -64 + rnd(i) * 4, b: lane ? -14 : -38.5, v: lane ? -2.05 : -3.2, s: rnd(i * 7 + 3) * 90, sp: 0.95 + rnd(i + 70) * 0.45 } : { a: -30, b: 50, v: 14.6, s: rnd(i * 7 + 3) * 150, sp: 1 + rnd(i + 71) * 0.4 };
        f.people.push(w);
      }
    // strolling along the concourse, clear of its benches and of the well
    if (f.k !== HOTEL_F)
      for (let i = 0; i < 20; i++) {
        if (rnd(f.k * 17 + i) > busy) continue;
        const south = i % 3 === 2, v = south ? 1.15 + rnd(i) * 0.35 : -1.2 - rnd(i + f.k * 3) * 0.55; // (inside what the shops put out)
        const [a, b] = !south ? [-33, 47] : i % 2 ? [3, 47] : [-33, -13];
        const w = this.body(f.k * 211 + i * 19 + 50000, 'passenger') as Walker & { walk?: object };
        w.walk = { a, b, v, s: rnd(i * 3 + f.k) * 2 * (b - a), sp: 0.75 + rnd(i + 40) * 0.5 };
        f.people.push(w);
      }
  }
  private stroll(f: Floor, dt: number) {
    for (const w of f.people as (Walker & { walk?: { a: number; b: number; v: number; s: number; sp: number } })[]) {
      const q = w.walk;
      if (!q) continue;
      const L = q.b - q.a;
      q.s = (q.s + q.sp * dt) % (2 * L);
      const out = q.s < L, u = out ? q.a + q.s : q.b - (q.s - L), v = q.v + (out ? 0 : 0.35);
      const [x, z] = aqWorld(u, v), [x1, z1] = aqWorld(u + (out ? 1 : -1), v);
      (w.x = x), (w.z = z), (w.v = q.sp), (w.yaw = Math.atan2(x1 - x, z1 - z)), (w.y = this.floorAt(f.k, x, z));
    }
  }
  /** The floors whose people are seen: his own, the first from the street. */
  private peopled(): Floor | undefined {
    const f = this.cur ?? (this.out() || level.y > 6 ? null : 0);
    return this.near && f !== null ? this.floors.get(f) : undefined;
  }
  private at: [number, number] = [0, 0];
  walkers(): Walker[] {
    const f = this.peopled();
    if (!f) return [];
    const [px, pz] = this.at, out: [number, Walker][] = [];
    const add = (w: Walker) => {
      const r = Math.hypot(w.x - px, w.z - pz);
      if (r < PEOPLE_R) out.push([r, w]);
    };
    f.people.forEach(add);
    for (const s of this.stairs) {
      if (Math.abs(s.l.floor - f.k) > 1) continue;
      for (const q of s.riders) add(q.w);
    }
    return out.sort((a, b) => a[0] - b[0]).slice(0, PEOPLE).map((q) => q[1]);
  }
  riders(out: Float32Array, n: number) {
    const f = this.peopled(), cap = out.length / 6;
    if (!f) return n;
    for (const [i, pose] of f.taken) {
      const q = f.seats[i];
      if (n >= cap) break;
      if (Math.hypot(q.x - this.at[0], q.z - this.at[1]) > PEOPLE_R) continue;
      out.set([q.x, this.floorAt(f.k, q.x, q.z) + q.hip, q.z, q.yaw, rnd(f.k * 31 + i), pose], n * 6);
      n++;
    }
    return n;
  }

  // ------------------------------------------------------------------ the climb layer's surfaces
  private list: Surface[] = [];
  private surfaces(x: number, z: number): readonly Surface[] {
    const out = this.list;
    out.length = 0;
    if (!this.near || this.out()) return out;
    const R = 4, by = (s: Surface) => {
      if (x > s.x0 - R && x < s.x1 + R && z > s.z0 - R && z < s.z1 + R) out.push(s);
    };
    for (const q of this.slabs) by(q.s);
    for (const f of this.floors.values()) for (const s of f.solids) by(s);
    for (const s of this.stairs) {
      by(s.surf);
      for (const q of s.sides) by(q);
    }
    for (const L of this.lifts) {
      by(L.floor);
      L.landing.forEach((q, i) => (i !== L.at || L.state === 'run' || L.k < 0.8) && by(q.shut));
    }
    return out;
  }

  // ------------------------------------------------------------------ each frame
  update(dt: number, pv: Float32Array, camera: THREE.Camera) {
    const x = pv[0], z = pv[2], [u, v] = aqLocal(x, z);
    this.at = [x, z];
    const dist = Math.hypot(Math.max(0, -51.5 - u, u - 58.3), Math.max(0, -15.9 - v, v - 17.1));
    this.near = dist < FAR;
    if (!this.near) {
      this.drop();
      this.cur = this.here = null;
      this.lightRoom(null);
      this.feet.visible = false;
      return;
    }
    const below = this.out();
    if (!below) this.build(dist);
    // which floor he is on: the highest one not over his feet
    const h = level.y + terrainT(x, z) - this.pad;
    const inside = !below && u > IN.u0 - 1 && u < IN.u1 + 0.5 && v > IN.v0 - 1 && v < IN.v1 + 1;
    let cur: number | null = null;
    if (inside) {
      for (const f of ORDER) if (f && h > yOf(f) - 1.2) cur = f;
      if (cur === null && u > -36 && u < 54 && v > -14.6 && v < 12.5) cur = 0;
      // (over the fifth floor's ceiling and the lobby's there is the plant floor, a roof garden, the roof)
      if ((cur === 4 || cur === HOTEL_F) && !this.car && h > yOf(cur) + CEIL[cur]) cur = null;
    }
    const here = (this.here = cur !== null && !(this.car && this.car.state === 'run') && level.room(this.floorAt(cur, x, z)) && (cur === 0 || this.slabs.some((q) => q.f === cur && within(q.s, x, z, 0.3))) ? cur : null);
    if (here !== null && here !== this.told && level.y < this.floorAt(here, x, z) + 0.8 && !this.d.climb.on?.slope) {
      if (this.told !== -1 || here !== 0) this.d.toast(NAME[here], 1800);
      else this.d.toast('AQ&홍대 · ' + NAME[0], 2200);
      this.told = here;
    }
    if (cur === null && dist > 4) this.told = -1;
    this.cur = cur;
    this.lightRoom(below ? null : (cur ?? 0));
    // night and day: the lamps, how many people
    this.hourT -= dt;
    if (this.hourT <= 0) {
      this.hourT = 20;
      const q = this.d.hour();
      setInteriorGlow(q < 6 || q > 19.5 ? 1 : q < 7 || q > 18 ? 0.5 : 0);
    }
    this.show(camera, below);
    if (below) {
      this.car = null;
      this.feet.visible = false;
      return;
    }
    // the escalators
    this.phase = (this.phase + (dt * ESC) / 0.4) % 1;
    const on = this.d.climb.on;
    for (const s of this.stairs) {
      if (s.steps.visible) {
        const k = s.l.dir > 0 ? this.phase : 1 - this.phase;
        s.steps.position.set(s.pitch[0] * k, s.pitch[1] * k, s.pitch[2] * k);
        s.steps.updateMatrix();
      }
      const S = s.surf.slope!;
      for (const q of s.riders) {
        q.k = (q.k + (dt * ESC) / S.len) % 1;
        const t = (s.l.dir > 0 ? q.k : 1 - q.k) * S.len;
        q.w.x = S.ox + S.ux * t;
        q.w.z = S.oz + S.uz * t;
        q.w.y = this.local(s.l.y0 + (S.rise * t) / S.len, q.w.x, q.w.z);
        q.w.yaw = Math.atan2(S.ux * s.l.dir, S.uz * s.l.dir);
      }
      if (on === s.surf && this.d.free()) {
        const m = s.l.dir * ESC * Math.min(dt, 0.2);
        this.d.game.place_player(x + S.ux * m, z + S.uz * m, pv[3], pv[4]);
      }
    }
    // the lifts
    const rode = this.car;
    this.car = null;
    for (const L of this.lifts) {
      const was = this.local(L.y, x, z);
      this.step(L, dt);
      const du = u - L.p.u, dv = v - L.p.v, feet = level.y;
      const box = Math.abs(du) < CAR.hw + 0.1 && Math.abs(dv) < CAR.hd + 0.12;
      if (box && (rode === L || Math.abs(feet - was) < 0.6)) {
        this.car = L;
        const side = L.p.stops[L.at].side, gate = L.state === 'open' && L.k > 0.8, m = CAR.hw - 0.28, n = CAR.hd - 0.3;
        const cu = Math.max(-m, Math.min(m, du)), lo = gate && side < 0 ? -9 : -n, hi = gate && side > 0 ? 9 : n;
        const cv = Math.max(lo, Math.min(hi, dv));
        if (Math.abs(cu - du) > 0.005 || Math.abs(cv - dv) > 0.005) this.d.game.place_player(...aqWorld(L.p.u + cu, L.p.v + cv), pv[3], pv[4]);
        if (L.state !== 'open') this.d.climb.settle(x, z, this.local(L.y, x, z) + 0.05);
      }
    }
    const f = this.peopled();
    if (f) this.stroll(f, Math.min(dt, 0.25));
    this.shadeFeet();
    this.hints(dt, u, v);
  }

  /** What is drawn: his floor and the ones through the well; from the street the first, and the ones behind the big window. */
  private show(camera: THREE.Camera, below: boolean) {
    const [cu] = aqLocal(camera.position.x, camera.position.z), c = this.cur;
    const sees = (f: number) => {
      if (below) return false;
      if (f === HOTEL_F || c === HOTEL_F) return f === c || (f === HOTEL_F && this.car?.p.stops.some((s) => s.f === HOTEL_F) === true);
      if (this.car && this.car.state === 'run') return Math.abs(yOf(f) - this.car.y) < 7;
      if (c !== null) return Math.abs(f - c) <= 1;
      return f === 0 || (f < 4 && cu > 55);
    };
    for (const f of this.floors.values()) {
      f.group.visible = sees(f.k);
      if (f.group.visible && f.hidden.length) f.hidden.pop()!.visible = true;
    }
    this.caps.forEach((o, k) => (o.visible = this.floors.get(k)?.group.visible === true && !this.floors.get(k + 1)?.group.visible));
    for (const s of this.stairs) s.fixed.visible = s.steps.visible = !below && (sees(s.l.floor) || sees(s.l.floor + 1));
    for (const L of this.lifts) {
      L.group.visible = !below && c !== null;
      L.landing.forEach((q, i) => q.panels.forEach((m) => (m.visible = sees(L.p.stops[i].f))));
    }
    const up = (f: number) => this.floors.get(f)?.hidden.length === 0;
    AQ_LIVE.ground = up(0) && !below;
    AQ_LIVE.upper = up(1) && up(2) && up(3) && cu > 55;
  }

  private step(L: Lift, dt: number) {
    switch (L.state) {
      case 'open':
        L.t += dt;
        // (a moment to press again)
        if (L.want >= 0 && L.want !== L.at && L.t > 1.6) {
          L.state = 'closing';
          this.d.sound('psd_close', 0.3);
        }
        break;
      case 'closing':
        L.k = Math.max(0, L.k - dt);
        if (L.k <= 0) {
          (L.state = 'run'), (L.from = L.y), (L.to = L.landing[L.want].y), (L.t = 0);
          L.dur = 2.5 + Math.abs(L.to - L.from) / 4;
        }
        break;
      case 'run': {
        L.t += dt;
        const k = Math.min(1, L.t / L.dur), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        L.y = L.from + (L.to - L.from) * e;
        if (k >= 1) {
          (L.state = 'opening'), (L.at = L.want), (L.want = -1), (L.y = L.to);
          this.d.sound('psd_open', 0.3);
        }
        break;
      }
      case 'opening':
        L.k = Math.min(1, L.k + dt);
        if (L.k >= 1) (L.state = 'open'), (L.t = 0);
    }
    this.place(L);
  }
  private place(L: Lift) {
    L.group.position.y = L.y;
    L.floor.top = L.y;
    const side = L.p.stops[L.at].side, k = L.state === 'run' ? 0 : L.k;
    const slide = (m: THREE.Mesh, q: number) => {
      const [a, b] = m.userData.slide as [number, number];
      m.position.set(a * q, m.position.y, b * q);
    };
    for (const m of L.doors) slide(m, m.userData.side === side ? k : 0);
    L.landing.forEach((l, i) => l.panels.forEach((m) => slide(m, i === L.at ? k : 0)));
    let near = 0;
    L.landing.forEach((l, i) => Math.abs(l.y - L.y) < Math.abs(L.landing[near].y - L.y) && (near = i));
    const up = L.state === 'run' ? Math.sign(L.to - L.from) : 0, label = L.p.stops[near].label + up;
    if (label !== L.label) {
      L.label = label;
      L.ind.set(L.p.stops[near].label, up);
    }
  }

  // ------------------------------------------------------------------ E
  /** The lift whose landing he stands at, and which stop it is. */
  private landing(u: number, v: number): { L: Lift; i: number } | null {
    if (this.here === null) return null;
    let best: { L: Lift; i: number } | null = null, bd = 1.5;
    for (const L of this.lifts)
      L.p.stops.forEach((s, i) => {
        if (s.f !== this.here) return;
        const o = (v - this.wallV(L.p, s)) * s.side, r = Math.abs(u - L.p.u);
        if (o > -0.4 && o < 2 && r < bd) (bd = r), (best = { L, i });
      });
    return best;
  }
  private hints(dt: number, u: number, v: number) {
    this.hintT -= dt;
    if (this.hintT > 0) return;
    const C = this.car;
    if (C) {
      if (C.state !== 'open' || C.want >= 0) return;
      this.hintT = 6;
      this.d.toast('엘리베이터 · E: 층 고르기 (다시 누르면 다음 층)', 2200);
      return;
    }
    const l = this.landing(u, v);
    if (l && (l.L.at !== l.i || l.L.state === 'run')) {
      this.hintT = 6;
      this.d.toast('엘리베이터 · E: 부르기', 1600);
    }
  }
  interact(): boolean {
    if (!this.near || this.out() || !this.d.free()) return false;
    const C = this.car;
    if (C) {
      if (C.state !== 'open') return true;
      const n = C.p.stops.length;
      let w = ((C.want < 0 ? C.at : C.want) + 1) % n;
      if (w === C.at) w = (w + 1) % n;
      if (C.want < 0) this.stats.rides++;
      C.want = w;
      C.t = 0;
      this.d.toast(`${C.p.stops[w].label}층`, 1300);
      return true;
    }
    const l = this.landing(...aqLocal(this.at[0], this.at[1]));
    if (!l) return false;
    if (l.L.at !== l.i && l.L.state === 'open' && l.L.want < 0) {
      l.L.want = l.i;
      l.L.t = 1;
      this.d.toast('엘리베이터를 불렀습니다', 1400);
    }
    return true;
  }

  // ------------------------------------------------------------------ the camera
  /** Kept on his side of the walls and under the ceiling: the way back from the target is walked in steps. */
  cameraClamp(cam: THREE.Vector3, target: THREE.Vector3) {
    if (this.cur === null || this.out()) return Infinity;
    const f = this.floors.get(this.cur), C = this.car, dx = cam.x - target.x, dy = cam.y - target.y, dz = cam.z - target.z, len = Math.hypot(dx, dy, dz);
    if (len < 0.05) return Infinity;
    const [tu, tv] = aqLocal(target.x, target.z), open = tu > -14 && tu < 3 && tv > 0 && tv < 6.2;
    const lo = level.y + 0.3, hi = this.floorAt(this.cur, target.x, target.z) + CEIL[this.cur] - 0.25;
    const tall = f ? f.solids.filter((s) => s.solid! > 1.9 && s.x1 > Math.min(cam.x, target.x) - 0.3 && s.x0 < Math.max(cam.x, target.x) + 0.3 && s.z1 > Math.min(cam.z, target.z) - 0.3 && s.z0 < Math.max(cam.z, target.z) + 0.3) : [];
    const n = Math.ceil(len / 0.12);
    let k = 0;
    for (let i = 1; i <= n; i++) {
      const t = i / n, x = target.x + dx * t, y = target.y + dy * t, z = target.z + dz * t;
      if (!open && y > hi) break;
      if (C) {
        const [u, v] = aqLocal(x, z), s = C.p.stops[C.at].side, gate = C.state === 'open';
        if (Math.abs(u - C.p.u) > CAR.hw - 0.12 || (v - C.p.v) * -s > CAR.hd - 0.12 || (!gate && (v - C.p.v) * s > CAR.hd - 0.12) || y > level.y + CAR.H - 0.12) break;
      } else if (tall.some((s) => within(s, x, z, 0.14))) break;
      k = t;
    }
    if (k < 1) cam.set(target.x + dx * k, target.y + dy * k, target.z + dz * k);
    if (cam.y < lo) cam.y = lo;
    return Math.max(0.05, len * k);
  }

  // ------------------------------------------------------------------ debug
  /** These floors, the escalators and the lifts, all at once (slow renderers). */
  buildNow(fs: number[] = ORDER) {
    this.job = null;
    for (const f of fs)
      while (!this.floors.has(f)) {
        this.job ??= { f, g: buildFloor(f) };
        this.build(0);
      }
    while (this.floors.has(0) && this.lifts.length < LIFTS.length) this.build(0);
    for (const f of this.floors.values()) for (const o of f.hidden.splice(0)) o.visible = true;
    return this.state();
  }
  /** Put on floor f at (u, v). */
  put(f: number, u: number, v: number, yaw = 0) {
    const [x, z] = aqWorld(u, v);
    this.d.game.place_player(x, z, yaw, 0);
    this.d.climb.surfaces(); // (this frame's; the slab is found next frame)
    this.pending = { f, x, z };
  }
  private pending: { f: number; x: number; z: number } | null = null;
  /** The height put() wants, once the surfaces near are in (called by the debug script a frame later). */
  settle() {
    const p = this.pending;
    if (!p) return;
    this.d.climb.settle(p.x, p.z, this.floorAt(p.f, p.x, p.z) + 0.2);
    this.pending = null;
  }
  state() {
    const [u, v] = aqLocal(this.at[0], this.at[1]);
    return {
      cur: this.cur, here: this.here, y: +level.y.toFixed(2), place: level.place, u: +u.toFixed(2), v: +v.toFixed(2), feet: +this.d.climb.feet.toFixed(2), built: [...this.floors.keys()], hidden: [...this.floors.values()].reduce((a, f) => a + f.hidden.length, 0),
      lanes: this.stairs.length, lifts: this.lifts.map((L) => ({ at: L.at, state: L.state, y: +L.y.toFixed(2), want: L.want })), inCar: !!this.car, people: this.walkers().length, pad: +this.pad.toFixed(2), ...this.stats,
    };
  }
}

/** (x, z) within r of a surface's outline (a convex quad). */
function within(s: Surface, x: number, z: number, r: number) {
  const p = s.pts;
  if (x < s.x0 - r || x > s.x1 + r || z < s.z0 - r || z > s.z1 + r) return false;
  let sign = 0;
  for (let i = 0; i < 4; i++) {
    const j = ((i + 1) % 4) * 2, ax = p[i * 2], az = p[i * 2 + 1], ex = p[j] - ax, ez = p[j + 1] - az, l = Math.hypot(ex, ez) || 1;
    const c = (ex * (z - az) - ez * (x - ax)) / l;
    if (!sign) {
      // (which way round: from the middle)
      const mx = (p[0] + p[4]) / 2, mz = (p[1] + p[5]) / 2;
      sign = Math.sign(ex * (mz - az) - ez * (mx - ax)) || 1;
    }
    if (c * sign < -r) return false;
  }
  return true;
}

