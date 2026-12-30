// Places filled from photographs: whatever stands, grows, waits and walks in one picture of the city
// that the street's own rules do not bring (docs/implementation-plan.md; the inventories were made
// item by item from the photographs, which are looked at only). One scene, one file; its code comes
// on approach, it is built a slice a frame and let go again far away. ?nodress turns it off.
import * as THREE from 'three';
import type { Game } from '../../wasm/kta_wasm';
import { ACT_CLIP, ACT_PROP } from '../acts';
import { markSurface } from '../viewcull';
import type { Walker } from '../humans';
import type { ModelInst } from '../models';
import type { CarInst } from '../traffic';
import type { PlatformPlan } from './platform';
import { heading, onMap, type Frame } from './kit';

/** Somebody of a scene, in its frame (l, o). */
export interface Folk {
  /** Where they stand, or the way they walk there and back. */
  at: [number, number][];
  /** Which way they look (standing). */
  to?: [number, number];
  /** Pace (m/s), and how far along they are at first (0..1). */
  v?: number;
  start?: number;
  seed: number;
  /** Height of the seat they sit on. */
  sit?: number;
  /** Bent over something; height of the feet when it is not the ground's. */
  stoop?: boolean;
  y?: number;
  /** What the hands do (render/acts.ts ACT). */
  act?: keyof typeof ACT_OF;
  look?: boolean;
  child?: boolean;
  /** How much of the light reaches them (under a roof). */
  shade?: number;
  /** Hours they are there (default 6.5 to 24). */
  hours?: [number, number];
}
const ACT_OF = { text1: 1, text: 2, call: 3, talk: 6, smoke: 12, read: 10, photo: 18, bag: 11 } as const;

export interface SceneParts {
  group: THREE.Group;
  /** Solid boxes: x, z, yaw, half sizes, top. */
  hard: number[];
  /** Solid on a level of a station: level, top, four corners (x, z). */
  under?: number[];
  birds?: { geo: THREE.BufferGeometry; mat: THREE.Material; at: [number, number, number, number][] };
}
interface SceneCode {
  FRAME: Frame;
  build(ground: (l: number, o: number) => number, high: boolean): Generator<void, SceneParts, void>;
  stepY?(l: number, o: number): number;
  folk: Folk[];
  /** The whole scene stands on this level (a platform). */
  floorY?: number;
  /** How far the soles stand over the pavement where the scene lays its own paving. */
  lift?: number;
  /** Height over the land where something of the scene is stood on (undefined: the pavement). */
  over?(x: number, z: number): number | undefined;
  cars?: { t: number; at: [number, number]; to: [number, number]; color: number; route?: number }[];
  trees?: Record<string, number[][]>;
}
interface Site { id: string; x: number; z: number; load(plan: (name: string) => unknown): Promise<SceneCode | null> }
export const SITES: Site[] = [
  { id: 'yongsan', x: 3500, z: 3140, load: () => import('./yongsan') },
  { id: 'museum', x: 4790, z: 3740, load: () => import('./museum') },
  { id: 'noryangjin', x: 1460, z: 4768, load: (plan) => import('./platform').then((m) => { const p = plan('노량진'); return p ? m.platformScene(p as PlatformPlan, m.NORYANGJIN) : null; }) },
  ...([['대방', 40, 4860], ['신길', -600, 4478], ['남영', 4041, 1855], ['영등포', -1680, 4645], ['신도림', -2950, 5300]] as [string, number, number][]).map(([name, x, z]): Site => ({
    id: name, x, z, load: (plan) => import('./platform').then((m) => { const p = plan(name); return p ? m.platformScene(p as PlatformPlan, m.PLATFORMS[name]) : null; }),
  })),
];

const NEAR = 330, FAR = 470, FOLK = 150, SLICE = 1.5;

interface Live {
  code: SceneCode | null;
  /** Its station has no plan here. */
  none?: boolean;
  job: Generator<void, SceneParts, void> | null;
  parts: SceneParts | null;
  walkers: { w: Walker; f: Folk; len: number; s: number; dir: number; wait: number; path: [number, number][] }[];
  birds: THREE.InstancedMesh | null;
}

export interface DressingDeps {
  game: Game;
  scene: THREE.Scene;
  models: { set(key: string, list: ModelInst[]): void; remove(key: string): void };
  model: Record<string, number>;
  cars: { addParked(c: CarInst): void };
  /** A station's plan by its name (public/data/stations). */
  plan(name: string): unknown;
  hour(): number;
  high: boolean;
}

export class Dressing {
  readonly group = markSurface(new THREE.Group(), 'dressing');
  private live = new Map<string, Live>();
  private t = 0;
  /** What stays once put there: solid boxes, parked cars. */
  private once = new Set<string>();
  stats = { built: 0, dropped: 0, ms: 0, folk: 0 };

  constructor(private d: DressingDeps) {
    this.group.matrixAutoUpdate = false;
    d.scene.add(this.group);
  }

  private ground(c: SceneCode, l: number, o: number) {
    const p = onMap(c.FRAME, l, o);
    return this.d.game.ground_y(p[0], p[1]);
  }

  update(dt: number, x: number, z: number, budget = SLICE) {
    this.t += dt;
    for (const s of SITES) {
      const far = Math.hypot(s.x - x, s.z - z);
      let q = this.live.get(s.id);
      if (!q && far < NEAR) {
        const n: Live = { code: null, job: null, parts: null, walkers: [], birds: null };
        this.live.set(s.id, (q = n));
        void s.load(this.d.plan).then((c) => { if (!c) return void (n.none = true); n.code = c; n.job = c.build((l, o) => this.ground(c, l, o), this.d.high); });
      }
      if (!q) continue;
      if (far > FAR) { this.drop(s, q); continue; }
      if (q.job) {
        const t = performance.now();
        let r = q.job.next();
        while (!r.done && performance.now() - t < budget) r = q.job.next();
        this.stats.ms = Math.max(this.stats.ms, performance.now() - t);
        if (r.done) { q.job = null; this.place(s, q, r.value); }
      }
      if (q.parts) this.walk(q, dt, far);
    }
  }

  private place(s: Site, q: Live, parts: SceneParts) {
    const c = q.code!, F = c.FRAME, { game, model } = this.d;
    q.parts = parts;
    parts.group.name = `dressing ${s.id}`;
    this.group.add(parts.group);
    this.stats.built++;
    if (parts.birds) {
      const b = parts.birds, m = new THREE.InstancedMesh(b.geo, b.mat, b.at.length);
      m.name = 'pigeons';
      m.castShadow = true;
      m.frustumCulled = false;
      this.group.add((q.birds = m));
    }
    const trees: ModelInst[] = [];
    for (const [k, list] of Object.entries(c.trees ?? {})) for (const [l, o, h, a] of list) {
      const p = onMap(F, l, o);
      trees.push({ m: model[k === 'pine' ? 'tree_pine' : 'tree_zelkova'], x: p[0], y: game.ground_y(p[0], p[1]), z: p[1], yaw: a, sx: h, sy: h, sz: h });
    }
    if (trees.length) this.d.models.set(`dress-${s.id}`, trees);
    if (!this.once.has(s.id)) {
      this.once.add(s.id);
      const hard = [...parts.hard];
      for (const [l, o] of (c.trees?.pine ?? []).concat(c.trees?.bare ?? [])) hard.push(...onMap(F, l, o), 0, 0.2, 0.2, 5);
      for (const k of c.cars ?? []) {
        const p = onMap(F, ...k.at);
        this.d.cars.addParked({ t: k.t, x: p[0], z: p[1], yaw: heading(F, k.to[0], k.to[1]), color: k.color, seed: ((k.at[0] * 7.31 + k.at[1] * 3.17) % 1 + 1) % 1, route: k.route } as CarInst);
      }
      if (hard.length) game.add_obstacles(new Float32Array(hard));
      if (parts.under?.length) game.add_under_boxes(new Float32Array(parts.under));
    }
    q.walkers = c.folk.map((f) => {
      const path = f.at.length > 1 ? f.at : [], len = path.slice(1).reduce((a, p, i) => a + Math.hypot(p[0] - path[i][0], p[1] - path[i][1]), 0), act = f.act ? ACT_OF[f.act] : 0;
      const w: Walker = { x: 0, y: 0, z: 0, yaw: 0, v: 0, u: f.seed, seed: f.seed, scale: f.child ? 0.66 : 0.94 + 0.09 * ((f.seed * 17.3) % 1), civ: true, role: 'passenger', shade: f.shade };
      if (f.sit !== undefined) w.act = { clip: 'sit', u: f.seed, w: 1 };
      else if (act && ACT_CLIP[act]) { w.upper = { clip: ACT_CLIP[act]!, u: f.seed, w: 1 }; w.prop = ACT_PROP[act]; }
      if (f.stoop) w.cower = 0.42;
      const e = { w, f, len, s: (f.start ?? 0) * len, dir: f.seed * 10 % 1 < 0.5 ? 1 : -1, wait: 0, path };
      if (!path.length) this.stand(c, e);
      return e;
    });
  }

  private feet(c: SceneCode, l: number, o: number) {
    const p = onMap(c.FRAME, l, o);
    if (c.floorY !== undefined) return c.floorY;
    if (c.over) return c.over(p[0], p[1]) ?? this.d.game.ground_y(p[0], p[1]);
    return l > 0 && Math.abs(o) < 7.6 && c.stepY ? c.stepY(l, o) : this.d.game.ground_y(p[0], p[1]);
  }

  private stand(c: SceneCode, e: Live['walkers'][number]) {
    const { w, f } = e, p = onMap(c.FRAME, ...f.at[0]);
    w.x = p[0];
    w.z = p[1];
    // (seated: the hips 7 cm over the seat; the clip has them 0.5 over the feet)
    w.y = f.sit !== undefined ? f.sit + (c.over ? this.feet(c, ...f.at[0]) : 0) + 0.07 - 0.5 * w.scale : f.y ?? this.feet(c, ...f.at[0]) + (c.lift ?? 0);
    w.yaw = heading(c.FRAME, ...(f.to ?? [1, 0]));
  }

  private walk(q: Live, dt: number, far: number) {
    const c = q.code!;
    if (far < FOLK) for (const e of q.walkers) {
      const { w } = e;
      if (w.upper) w.upper.u = (w.upper.u + dt / 5) % 1;
      if (e.f.look) w.look = [0.5 * Math.sin(this.t * 0.4 + e.f.seed * 9), 0];
      if (!e.path.length) continue;
      if (e.wait > 0) { e.wait -= dt; w.v = 0; continue; }
      w.v = e.f.v ?? 1.2;
      e.s += e.dir * w.v * dt;
      if (e.s < 0 || e.s > e.len) { e.s = Math.min(e.len, Math.max(0, e.s)); e.dir = -e.dir; e.wait = 2 + 6 * ((e.f.seed * 31) % 1); }
      let s = e.s, i = 0;
      while (i + 2 < e.path.length) { const L = Math.hypot(e.path[i + 1][0] - e.path[i][0], e.path[i + 1][1] - e.path[i][1]); if (s <= L) break; s -= L; i++; }
      const [a, b] = [e.path[i], e.path[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), l = a[0] + ((b[0] - a[0]) * s) / L, o = a[1] + ((b[1] - a[1]) * s) / L, p = onMap(c.FRAME, l, o);
      w.x = p[0];
      w.z = p[1];
      const y = this.feet(c, l, o) + (c.lift ?? 0);
      w.y += (y - w.y) * (Math.abs(y - w.y) > 0.6 ? 1 : Math.min(1, dt * 9));
      const yaw = heading(c.FRAME, (b[0] - a[0]) * e.dir, (b[1] - a[1]) * e.dir);
      let t = yaw - w.yaw;
      t -= Math.round(t / (2 * Math.PI)) * 2 * Math.PI;
      w.yaw += t * Math.min(1, dt * 5);
    }
    // pigeons peck, look about and turn
    if (q.birds && q.parts!.birds) {
      q.birds.visible = far < 90;
      if (q.birds.visible) {
        const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1);
        q.parts!.birds.at.forEach(([l, y, o, a], i) => {
          const u = this.t * 0.35 + i * 1.7, peck = Math.max(0, Math.sin(u * 5) - 0.2) * (Math.sin(u * 0.9 + i) > 0.35 ? 1 : 0), p = onMap(c.FRAME, l, o);
          E.set(0, a + 0.7 * Math.sin(u * 0.3 + i), -0.75 * peck, 'YXZ');
          q.birds!.setMatrixAt(i, M.compose(new THREE.Vector3(p[0], y > 0.1 ? y : this.feet(c, l, o) + (c.lift ?? 0.02), p[1]), Q.setFromEuler(E), one));
        });
        q.birds.instanceMatrix.needsUpdate = true;
      }
    }
  }

  /** People of the scenes round here (render/humans.ts draws them). */
  walkers(x: number, z: number): Walker[] {
    const out: Walker[] = [], h = this.d.hour();
    for (const s of SITES) {
      const q = this.live.get(s.id);
      if (!q?.parts || Math.hypot(s.x - x, s.z - z) > FOLK) continue;
      for (const { w, f } of q.walkers) { const [a, b] = f.hours ?? [6.5, 24]; if (h >= a && h < b) out.push(w); }
    }
    return out;
  }

  private drop(s: Site, q: Live) {
    this.live.delete(s.id);
    this.d.models.remove(`dress-${s.id}`);
    if (!q.parts) return;
    this.stats.dropped++;
    for (const o of [q.parts.group, q.birds]) {
      o?.removeFromParent();
      o?.traverse((c) => { const m = c as THREE.Mesh; m.geometry?.dispose(); for (const n of ([] as THREE.Material[]).concat(m.material ?? [])) { (n as THREE.MeshStandardMaterial).map?.dispose(); n.dispose(); } });
    }
  }

  /** Build what stands within reach now (pictures). */
  async ensure(x: number, z: number) {
    this.update(0, x, z);
    for (let i = 0; i < 200 && [...this.live.values()].some((q) => !q.parts && !q.none); i++) { await new Promise((r) => setTimeout(r, 50)); this.update(0, x, z, Infinity); }
    return this.stats;
  }
}
