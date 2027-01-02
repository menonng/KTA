// Buildings people know a place by, each built by hand after photographs, a district at a time
// (districts/, docs/districts/; the first of them round 홍대입구역: docs/implementation-plan.md (136),
// (141)). They stand in for the map's own buildings: the core drops the signs and roof things of those
// at once (`Game.clear_buildings`) and stops drawing them when these are up (`Game.hide_buildings`);
// the walls one walks into stay the map's. Those within HERO_SHOW of the player are put together in a
// worker, nearest first, and let go again far off (then the map's own are drawn as before). What
// is of one material in all of them is one draw (render/pool.ts).
import * as THREE from 'three';
import type { Game } from '../../wasm/kta_wasm';
import { dropAfterUpload } from '../lean';
import { Pool } from '../pool';
import type { TextureSet } from '../textures';
import { PAD_ON, padTree, terrainOn, terrainT } from '../terrain';
import type { Ask, Built } from './build';
import { PAINTERS } from './districts';
import type { Arrays, Mat } from './kit';
import { pageOf } from './common';
import { geometryOf, HERO_U, heroMaterials, type HeroMats, signMaterials, type SignPage } from './mats';
import { heroFloor, HEROES, type HeroPlace } from './places';

/** What throws no shadow: thin or inside. */
const FLAT = new Set<Mat>(['sign', 'lamp', 'inn', 'pic', 'pane', 'wash', 'pit']);
/** What keeps a draw of its own: a district's page of signs, and what is blended. */
const ALONE = new Set<Mat>(['sign', 'pic', 'pane', 'wash', 'pit']);
/** The small parts (fins, frames, rails, planters) are drawn this near (m). */
const NEAR = 380;
/** Built this near, and let go this many times as far. */
export const HERO_SHOW = 1100;
const KEEP = 1.4;

export interface HeroDeps {
  game: Game;
  scene: THREE.Object3D;
  /** The city's wall photos, shared (they turn to the 2K set by themselves). */
  tex: TextureSet['u'];
  /** Buildings the core meshes again, and the layers that read its facades. */
  refresh: (ids: ArrayLike<number>) => void;
  reload: () => void;
  compile?: (o: THREE.Object3D) => Promise<unknown>;
}

/** The builder: a worker, or this thread where there is none. */
class Yard {
  private w: Worker | null = null;
  private got: ((b: Built | null) => void) | null = null;
  constructor() {
    if (typeof Worker === 'undefined') return;
    this.w = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
    this.w.onmessage = (e: MessageEvent<Built>) => this.got?.(e.data);
    this.w.onerror = (e) => {
      console.warn('heroes worker', e.message);
      this.w?.terminate();
      this.w = null;
      this.got?.(null);
    };
  }
  /** (one at a time) */
  async build(q: Ask, page: SignPage): Promise<Built> {
    if (this.w) {
      const b = await new Promise<Built | null>((r) => {
        this.got = r;
        this.w!.postMessage(q);
      });
      this.got = null;
      if (b) return b;
    }
    return (await import('./build')).build({ ...q, signs: page.rects });
  }
}

/** Are there trees' leaves among the cut-out pictures (kit.ts `leaf`)? */
const trees = (a: Arrays) => {
  for (let i = 1; i < a.x.length; i += 9) if (a.x[i] < -1.5) return true;
  return false;
};

interface Site {
  h: HeroPlace;
  g: THREE.Group;
  fine: THREE.Object3D;
  /** From and to what height (in the scene) its small parts stand. */
  span: [number, number];
}
interface District {
  page: SignPage;
  mats: Pick<HeroMats, 'sign' | 'pic'>;
  /** The worker has its page. */
  told: boolean;
}

export class Heroes {
  readonly group = new THREE.Group();
  /** Triangles always drawn and near by only, and what each took to put together (ms). */
  stats: Record<string, { tris: number; fine: number; ms: number }> = {};
  /** Those that could not be built, and why. */
  failed: Record<string, string> = {};
  private readonly mats: Omit<HeroMats, 'sign' | 'pic'>;
  private readonly pools = new Map<Mat, Pool>();
  private readonly up = new Map<string, Site>();
  private readonly districts = new Map<string, District>();
  private readonly yard = new Yard();
  private busy = false;
  private at: [number, number];
  private stale = false;

  private constructor(private readonly d: HeroDeps, x: number, z: number) {
    this.at = [x, z];
    this.mats = heroMaterials(d.tex);
    this.group.name = 'heroes';
    this.group.matrixAutoUpdate = false;
    d.scene.add(this.group);
  }

  static load(d: HeroDeps, x: number, z: number): Heroes {
    const h = new Heroes(d, x, z);
    void h.work();
    return h;
  }

  private far(h: HeroPlace) {
    return Math.min(...h.at.map((p) => Math.hypot(p[0] - this.at[0], p[1] - this.at[1]))) / (h.show ?? HERO_SHOW);
  }

  /** Build what has come near, let go what is far, until nothing is left to do. */
  private async work() {
    if (this.busy) return;
    this.busy = true;
    try {
      for (const s of [...this.up.values()]) if (this.far(s.h) > KEEP) this.drop(s);
      for (const [id] of this.districts) if (![...this.up.values()].some((s) => s.h.of === id)) this.close(id);
      for (;;) {
        let best: HeroPlace | null = null, bd = 1;
        for (const h of HEROES) {
          if (this.up.has(h.id) || this.failed[h.id]) continue;
          const f = this.far(h);
          if (f < bd) (bd = f), (best = h);
        }
        if (!best) break;
        // (what hangs on facades comes off those round the player before the far ones are put up)
        if (this.stale && bd * (best.show ?? HERO_SHOW) > 160 && this.near()) (this.stale = false), this.d.reload();
        try {
          await this.raise(best);
        } catch (e) {
          this.failed[best.id] = String(e);
          console.warn('heroes', best.id, e);
        }
      }
      if (this.stale) (this.stale = false), (this.fresh.length = 0), this.d.reload();
    } finally {
      this.busy = false;
    }
  }

  /** Has one near the player gone up since the last reload? */
  private near() {
    return this.fresh.splice(0).some((h) => Math.hypot(h.at[0][0] - this.at[0], h.at[0][1] - this.at[1]) < 220);
  }
  private fresh: HeroPlace[] = [];

  private async open(id: string): Promise<District> {
    const known = this.districts.get(id);
    if (known) return known;
    const p = await PAINTERS[id]();
    await (document.fonts?.ready ?? Promise.resolve());
    const page = pageOf(p);
    await page.done(rest);
    const d = { page, mats: signMaterials(page), told: false };
    this.districts.set(id, d);
    return d;
  }

  private close(id: string) {
    const d = this.districts.get(id)!;
    d.page.tex.dispose();
    for (const m of Object.values(d.mats)) m.dispose();
    this.districts.delete(id);
  }

  private mesh(m: Mat, a: Arrays, mats: HeroMats, x: number, z: number, pad: number): THREE.Mesh {
    let g: THREE.BufferGeometry | null = null, pool: Pool | null = null;
    const n = a.p.length / 3;
    if (!ALONE.has(m)) {
      pool = this.pools.get(m) ?? null;
      if (!pool)
        this.pools.set(m, (pool = new Pool({ position: { size: 3, array: 'f32' }, normal: { size: 3, array: 'i8', norm: true }, uv: { size: 2, array: 'f32' }, color: { size: 3, array: 'u16', norm: true }, aux: { size: 3, array: 'f32' }, ktaPad: { size: 2, array: 'f32' } }, 1 << 16)));
      const pos = new Float32Array(a.p.length), pads = new Float32Array(n * 2), idx = new Uint32Array(n), b = a.box;
      for (let i = 0; i < n; i++) {
        pos[i * 3] = a.p[i * 3] + x;
        pos[i * 3 + 1] = a.p[i * 3 + 1];
        pos[i * 3 + 2] = a.p[i * 3 + 2] + z;
        pads[i * 2] = pad;
        pads[i * 2 + 1] = terrainOn() ? PAD_ON : 0;
        idx[i] = i;
      }
      g = pool.put({ position: pos, normal: a.n, uv: a.t, color: a.c, aux: a.x, ktaPad: pads }, idx);
      if (g) {
        g.boundingBox = new THREE.Box3(new THREE.Vector3(b[0] + x, b[1], b[2] + z), new THREE.Vector3(b[3] + x, b[4], b[5] + z));
        g.boundingSphere = g.boundingBox.getBoundingSphere(new THREE.Sphere());
      }
    }
    const pooled = !!g;
    const mesh = new THREE.Mesh(g ?? geometryOf(a), mats[m]);
    if (pooled) pool!.join(mesh);
    else {
      mesh.position.set(x, 0, z);
      mesh.updateMatrix();
    }
    mesh.receiveShadow = true;
    if (m === 'pane') mesh.renderOrder = 2;
    mesh.matrixAutoUpdate = false;
    mesh.userData.pooled = pooled;
    return mesh;
  }

  private async raise(h: HeroPlace) {
    const d = await this.open(h.of!), [cx, cz] = h.at[0];
    const b = await this.yard.build({ id: h.id, of: h.of!, x: cx, z: cz, signs: d.told ? undefined : d.page.rects }, d.page);
    d.told = true;
    if (b.err) throw new Error(b.err);
    const own = terrainOn() ? heroFloor(h, terrainT) : NaN, pad = Number.isFinite(own) ? own : this.d.game.pad_at(cx, cz);
    const g = new THREE.Group(), fine = new THREE.Group(), mats = { ...this.mats, ...d.mats };
    g.name = `hero-${h.id}`;
    const add = (set: [Mat, Arrays][], to: THREE.Object3D) => {
      let n = 0;
      for (const [m, a] of set) {
        if (!a.p.length) continue;
        const mesh = this.mesh(m, a, mats, cx, cz, Number.isFinite(pad) ? pad : 0);
        mesh.castShadow = !FLAT.has(m) || (m === 'sign' && trees(a));
        to.add(mesh);
        n += a.p.length / 9;
      }
      return n;
    };
    this.stats[h.id] = { tris: add(b.base, g), fine: add(b.fine, fine), ms: b.ms };
    g.add(fine);
    // (those with buffers of their own stand on their pad as the pooled ones do)
    const loose = new THREE.Group();
    const back: [THREE.Object3D, THREE.Object3D][] = [];
    g.traverse((o) => {
      if ((o as THREE.Mesh).isMesh && !o.userData.pooled) back.push([o, o.parent!]);
    });
    for (const [o] of back) loose.add(o);
    if (back.length) padTree(loose, this.group, Number.isFinite(pad) ? pad : undefined);
    for (const [o, p] of back) p.add(o), dropAfterUpload((o as THREE.Mesh).geometry);
    if (this.d.compile) await this.d.compile(g);
    for (const o of [g, fine]) (o.matrixAutoUpdate = false);
    fine.visible = this.fineNear(h);
    this.group.add(g);
    g.updateMatrixWorld(true);
    const at = Number.isFinite(pad) ? pad : 0;
    const span: [number, number] = [at + Math.min(...b.fine.map(([, a]) => a.box[1])), at + Math.max(...b.fine.map(([, a]) => a.box[4]))];
    this.up.set(h.id, { h, g, fine, span });
    const dirty = this.d.game.hide_buildings(new Float32Array(h.at.flat()));
    if (dirty.length) this.d.refresh(dirty);
    this.stale = true;
    this.fresh.push(h);
    await rest();
  }

  private drop(s: Site) {
    this.group.remove(s.g);
    s.g.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      let pooled = false;
      if (m.userData.pooled) for (const p of this.pools.values()) if ((pooled = p.drop(m))) break;
      if (!pooled) m.geometry.dispose();
    });
    this.up.delete(s.h.id);
    delete this.stats[s.h.id];
    // (an inside, drawn from near only, stands in for nothing: its shell does, which is still there)
    if ((s.h.show ?? HERO_SHOW) < 120) return;
    const dirty = this.d.game.show_buildings(new Float32Array(s.h.at.flat()));
    if (dirty.length) this.d.refresh(dirty);
  }

  private fineNear(h: HeroPlace) {
    return Math.hypot(h.at[0][0] - this.at[0], h.at[0][1] - this.at[1]) < NEAR;
  }

  private last = [Infinity, Infinity];
  update(x: number, z: number, night: number, high = 0) {
    HERO_U.uHeroNight.value = night;
    this.at = [x, z];
    // (the goods of an inside: his own storey's and the next ones', up and down)
    const y = high + terrainT(x, z);
    // (where there are floors under the street, one sees another storey through the wells of the stairs only: what of it is near)
    const deep = terrainT(x, z) - 2, far = (s: Site) => Math.min(y, s.span[0]) < deep && (y > s.span[1] - 0.3 || y < s.span[0] - 4.5) && s.h.at.every((q) => Math.hypot(q[0] - x, q[1] - z) > 34);
    for (const s of this.up.values()) s.fine.visible = this.fineNear(s.h) && ((s.h.show ?? HERO_SHOW) >= 120 || (y > s.span[0] - 11.5 && y < s.span[1] + 4.5 && !far(s)));
    if (!this.busy && Math.hypot(x - this.last[0], z - this.last[1]) > 40) (this.last = [x, z]), void this.work();
  }

  /** Those near the player all stand (tools). */
  async settled() {
    while (this.busy) await rest();
  }
}

const rest = () => new Promise<void>((r) => setTimeout(r, 0));
