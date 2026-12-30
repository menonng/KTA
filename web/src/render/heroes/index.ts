// Twenty buildings between 홍대입구역 and the university that people know the place by, each built
// by hand after photographs (docs/implementation-plan.md (136); list and sources there). They stand
// in for the map's own buildings: the core drops the signs and roof things of those at once
// (`Game.clear_buildings`) and stops drawing them when these are up (`Game.hide_buildings`); the
// walls one walks into stay the map's. Loaded after the first frames, put together in a worker,
// nearest first, and shown one by one.
import * as THREE from 'three';
import type { Game } from '../../wasm/kta_wasm';
import { dropAfterUpload } from '../lean';
import { padTree, terrainOn, terrainT } from '../terrain';
import type { Ask, Built } from './build';
import type { Arrays, Mat } from './kit';
import { geometryOf, HERO_U, heroMaterials, SignPage } from './mats';
import { heroFloor, HEROES } from './places';
import { drawSigns } from './signs';

/** What throws no shadow: thin or inside. */
const FLAT = new Set<Mat>(['sign', 'lamp', 'inn', 'pic', 'pane', 'wash', 'pit']);
/** The small parts (fins, frames, rails, planters) are drawn this near (m). */
const NEAR = 380;

export interface HeroDeps {
  game: Game;
  scene: THREE.Object3D;
  /** Buildings the core meshes again, and the layers that read its facades. */
  refresh: (ids: ArrayLike<number>) => void;
  reload: () => void;
  compile?: (o: THREE.Object3D) => Promise<unknown>;
}

/** The buildings, as they come out of the worker (or, where there is none, of this thread). */
async function* made(ask: Ask): AsyncGenerator<Built> {
  if (typeof Worker !== 'undefined') {
    const w = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
    const got: Built[] = [];
    let wake = () => {}, failed = false;
    w.onmessage = (e: MessageEvent<Built>) => (got.push(e.data), wake());
    w.onerror = (e) => ((failed = true), console.warn('heroes worker', e.message), wake());
    w.postMessage(ask);
    let n = 0;
    while (n < ask.list.length && (got.length || !failed)) {
      if (!got.length) await new Promise<void>((r) => (wake = r));
      else n++, yield got.shift()!;
    }
    w.terminate();
    ask = { ...ask, list: ask.list.slice(n) };
  }
  if (!ask.list.length) return;
  const { build } = await import('./build');
  for (const q of ask.list) yield build(q.id, q.x, q.z, ask.signs);
}

export class Heroes {
  readonly group = new THREE.Group();
  private fine: { g: THREE.Object3D; x: number; z: number }[] = [];
  /** Triangles always drawn and near by only, and what each took to put together (ms). */
  stats: Record<string, { tris: number; fine: number; ms: number }> = {};

  /** `up`: called with it before the first building is built (its buildings then come one by one). */
  static async load(d: HeroDeps, x: number, z: number, up?: (h: Heroes) => void): Promise<Heroes> {
    const h = new Heroes(), page = new SignPage();
    up?.(h);
    const rest = () => new Promise<void>((r) => setTimeout(r, 0));
    await (document.fonts?.ready ?? Promise.resolve());
    drawSigns(page);
    await page.done(rest);
    const mats = heroMaterials(page);
    h.group.name = 'heroes';
    h.group.matrixAutoUpdate = false;
    d.scene.add(h.group);
    const near = (p: [number, number]) => Math.hypot(p[0] - x, p[1] - z);
    const list = [...HEROES].sort((a, b) => near(a.at[0]) - near(b.at[0])).map((q) => ({ id: q.id, x: q.at[0][0], z: q.at[0][1] }));
    for await (const b of made({ signs: page.rects, list })) {
      const it = HEROES.find((q) => q.id === b.id)!, [cx, cz] = it.at[0];
      const site = new THREE.Group();
      site.name = `hero-${it.id}`;
      site.position.set(cx, 0, cz);
      const fine = new THREE.Group();
      const add = (set: [Mat, Arrays][], to: THREE.Object3D, cast: boolean) => {
        let n = 0;
        for (const [m, a] of set) {
          const mesh = new THREE.Mesh(geometryOf(a), mats[m]);
          mesh.castShadow = cast && !FLAT.has(m);
          mesh.receiveShadow = true;
          if (m === 'pane') mesh.renderOrder = 2;
          mesh.matrixAutoUpdate = false;
          to.add(mesh);
          n += a.p.length / 9;
        }
        return n;
      };
      h.stats[it.id] = { tris: add(b.base, site, true), fine: add(b.fine, fine, true), ms: b.ms };
      site.add(fine);
      const own = terrainOn() ? heroFloor(it, terrainT) : NaN, pad = Number.isFinite(own) ? own : d.game.pad_at(cx, cz);
      const root = new THREE.Group();
      root.add(site);
      padTree(root, h.group, Number.isFinite(pad) ? pad : undefined);
      site.traverse((o) => {
        const g = (o as THREE.Mesh).geometry;
        if (g) dropAfterUpload(g);
      });
      if (d.compile) await d.compile(root);
      h.group.add(site);
      site.updateMatrixWorld(true);
      h.fine.push({ g: fine, x: cx, z: cz });
      const dirty = d.game.hide_buildings(new Float32Array(it.at.flat()));
      if (dirty.length) d.refresh(dirty);
      await rest();
    }
    d.reload();
    return h;
  }

  update(x: number, z: number, night: number) {
    HERO_U.uHeroNight.value = night;
    for (const f of this.fine) f.g.visible = Math.hypot(f.x - x, f.z - z) < NEAR;
  }
}
