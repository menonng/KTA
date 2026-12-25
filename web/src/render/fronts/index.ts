// The surveyed shop fronts in the game: the buildings listed in <region>.fronts.json are drawn from
// their rows (build.ts) in place of the façade shader's, near enough to matter. A stretch of street
// is built a millisecond and a half a frame once the camera is within BUILD metres, compiled, then
// put in and its old buildings taken out of the chunk meshes in the same frame
// (world.ts ChunkStream.leave). The fronts that stand open can be walked into. `?nofronts`: off.
import * as THREE from 'three';
import type { Game } from '../../wasm/kta_wasm';
import { polySurface, type Climb, type Surface } from '../../play/climb';
import { buildCell, OWN, type Cell } from './cell';
import type { Surveyed } from './data';
import { startTexture } from './tex';

const CELL = 60, BUILD = 520, DROP = 800, NEAR = 95, STEP_MS = 1.5;

interface Hooks {
  game: Game;
  scene: THREE.Scene;
  climb: Climb;
  /** Which buildings the chunk meshes leave out from now on. */
  leave(list: { h: number; pts: [number, number][] }[]): void;
  /** Openings in the core's walls (play/gaps.ts). */
  gaps(g: number[]): void;
  compile?: (g: THREE.Group) => Promise<unknown> | undefined;
  /** Texture size of a layer: 512, or 256 on the lighter settings. */
  px: number;
}
interface Slot {
  x: number;
  z: number;
  list: Surveyed[];
  state: 'none' | 'building' | 'compiling' | 'in';
  cell?: Cell;
  surfs?: { x: number; z: number; s: Surface }[];
}

export class Fronts {
  private slots: Slot[] = [];
  private tex: ReturnType<typeof startTexture> | null = null;
  private work: Generator<void, unknown> | null = null;
  readonly stats = { cells: 0, tris: 0, farTris: 0, buildMs: 0, longest: 0, over2: 0, steps: 0 };

  constructor(private d: Hooks, list: readonly Surveyed[]) {
    const by = new Map<string, Slot>();
    for (const s of list) {
      const [x, z] = s.row.at, k = `${Math.floor(x / CELL)},${Math.floor(z / CELL)}`;
      const q = by.get(k) ?? { x: 0, z: 0, list: [], state: 'none' as const };
      q.list.push(s);
      by.set(k, q);
    }
    for (const q of by.values()) {
      for (const s of q.list) (q.x += s.row.at[0] / q.list.length), (q.z += s.row.at[1] / q.list.length);
      this.slots.push(q);
    }
    d.climb.providers.push((x, z) => {
      const out: Surface[] = [];
      for (const q of this.slots) if (q.surfs && Math.abs(q.x - x) < 70 && Math.abs(q.z - z) < 70) for (const s of q.surfs) if (Math.abs(s.x - x) < 8 && Math.abs(s.z - z) < 8) out.push(s.s);
      return out;
    });
  }

  /** Once a frame. `night` 0..1, `hour` of the day: the shops' own light. */
  update(cam: { x: number; z: number }, night: number, hour: number) {
    const open = hour >= 10 && hour < 23.5 ? 1 : hour >= 9 && hour < 10 ? hour - 9 : 0.18;
    OWN.value = (0.22 + 0.26 * night) * open;
    let next: Slot | null = null, best = BUILD;
    for (const q of this.slots) {
      const r = Math.hypot(q.x - cam.x, q.z - cam.z);
      if (q.state === 'in') {
        q.cell!.near(r < NEAR + 40);
        if (r > DROP) this.drop(q);
      } else if (q.state === 'none' && r < best) (best = r), (next = q);
    }
    if (!this.work && next) this.work = this.make(next);
    if (!this.work) return;
    const t0 = performance.now();
    let t = t0;
    do {
      if (this.work.next().done) this.work = null;
      const n = performance.now();
      this.stats.steps++;
      this.stats.longest = Math.max(this.stats.longest, n - t);
      if (n - t > 2) this.stats.over2++;
      t = n;
    } while (this.work && t - t0 < STEP_MS);
    this.stats.buildMs += t - t0;
  }

  private *make(q: Slot): Generator<void, void> {
    q.state = 'building';
    if (!this.tex) {
      this.tex = startTexture(this.d.px);
      yield* this.tex.run();
    }
    const { game } = this.d;
    q.cell = yield* buildCell(q.list, this.tex.tex, this.d.px, {
      pave: (x, z) => game.ground_y(x, z),
      free: (x, z, r) => game.contact_at(x, z, r)[0] === 0,
    }, 'surface:fronts');
    q.state = 'compiling';
    void Promise.resolve(this.d.compile?.(q.cell.group)).catch(() => undefined).then(() => this.show(q));
  }

  private show(q: Slot) {
    const c = q.cell!;
    this.d.scene.add(c.group);
    q.state = 'in';
    q.surfs = c.solids.map((s) => ({
      x: s.pts[0], z: s.pts[1],
      s: polySurface('prop', new Float32Array(s.pts), s.top, { solid: s.tall ? 3 : 1.2, tag: -61, level: s.level, stand: !s.tall }),
    }));
    this.changed();
  }
  private drop(q: Slot) {
    q.cell?.dispose();
    q.cell = q.surfs = undefined;
    q.state = 'none';
    this.changed();
  }
  private changed() {
    const on = this.slots.filter((q) => q.state === 'in');
    this.d.leave(on.flatMap((q) => q.list));
    this.d.gaps(on.flatMap((q) => q.cell!.gaps));
    Object.assign(this.stats, { cells: on.length, tris: on.reduce((a, q) => a + q.cell!.tris.all, 0), farTris: on.reduce((a, q) => a + q.cell!.tris.far, 0) });
  }
  /** Debug: what is hit from `eye` along `dir`, nearest first (heights as in the geometry, before the land's lift). */
  ray(eye: number[], dir: number[], far = 40) {
    const rc = new THREE.Raycaster(new THREE.Vector3(...eye), new THREE.Vector3(...dir).normalize(), 0.1, far);
    const out: [number, string, number][] = [];
    this.d.scene.traverseVisible((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh || !m.geometry.attributes.position?.array) return;
      try {
        for (const h of rc.intersectObject(m, false).slice(0, 1)) out.push([+h.distance.toFixed(2), m.name || m.parent?.name || m.type, h.instanceId ?? -1]);
      } catch {
        // (a mesh whose arrays were let go after upload)
      }
    });
    return out.sort((a, b) => a[0] - b[0]).slice(0, 8);
  }
  /** Debug: everything within reach of (x, z) at once. */
  async flush(x: number, z: number) {
    for (const q of [...this.slots]) {
      while (this.work && !this.work.next().done);
      this.work = null;
      if (q.state === 'none' && Math.hypot(q.x - x, q.z - z) < BUILD) this.work = this.make(q);
    }
    while (this.work && !this.work.next().done);
    this.work = null;
    while (this.slots.some((q) => q.state === 'compiling')) await new Promise((r) => setTimeout(r, 50));
    return { ...this.stats };
  }
  get settled() {
    return !this.work && this.slots.every((q) => q.state === 'in');
  }
}
