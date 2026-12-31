// Places of the city centre built after photographs taken in the street (looked at only, never used
// as pictures): what the general rules of the map cannot give, each at its real spot.
//
//   광화문광장   the tunnel of arching jets by 세종문화회관, the round floor fountain, the two buildings
//                beside it (render/placegwh.ts), the two bronze figures (render/placefigures.ts)
//   종각         the fronts of 종로 at the crossing (render/placejongno.ts)
//   인사동       the north entrance (render/placeinsa.ts)
//   세종대로     the buildings over the road from no. 80 (render/placesejong.ts)
//   소공로       the fountain before the old bank hall and the store's LED wall (render/placebok.ts)
//   서울광장     the flower beds along 세종대로 (render/placeplaza.ts)
//   숭례문       the square round the gate: sand, grass, stone, railing, the city wall (render/placesungnye.ts)
//   서울로 7017   the planters, glass and lamps on the old flyover (render/placeseoullo.ts)
//   명동         the police box, the food carts, the gate of the car-free lane (render/placemd.ts)
//
// Each is built when the player comes near, a slice at a time after the first frame, and let go
// again. The buildings they replace are left out of the map's own by data/<region>.campus.json
// (`hide`; kta_core::campus): the walls one bumps into are still the map's.
import * as THREE from 'three';
import type { Game } from '../wasm/kta_wasm';
import { dropAfterUpload } from './lean';
import { Kit, PlaceMats } from './placekit';
import { markSurface } from './viewcull';
import type { Climb, Surface } from '../play/climb';
import { skyReady } from './skydecks';

export interface Place {
  id: string;
  x: number;
  z: number;
  /** Seen from this far (m). */
  show: number;
  build(K: Kit, M: PlaceMats): Generator<void>;
  /** Things to bump into: x, z, yaw, half x, half z, height each. */
  boxes?: number[];
  /** What must be fetched before it can be built (once; a failed fetch is tried again later). */
  need?: () => Promise<unknown>;
}

const SLICE = 1.5;

export class PhotoPlaces {
  readonly group = new THREE.Group();
  readonly stats = { built: 0, tris: 0, maxMs: 0 };
  readonly mats = new PlaceMats();
  private at = new Map<Place, THREE.Group>();
  private job: { p: Place; it: Generator<void> } | null = null;
  private wait = new Set<Place>();
  private got = new Map<Place, 1 | 2>();
  private time = 0;

  constructor(readonly list: Place[], private d: { game: Game; compile?: (o: THREE.Object3D) => Promise<unknown>; cold?: () => boolean; climb?: Climb }) {
    this.group.name = 'surface:places';
    markSurface(this.group);
    const o = list.flatMap((p) => p.boxes ?? []);
    if (o.length) d.game.add_obstacles(new Float32Array(o));
  }

  static async load(region: string, d: ConstructorParameters<typeof PhotoPlaces>[1] & { scene: THREE.Object3D }) {
    if (region !== 'seoul') return null;
    const mods: { PLACES: Place[]; pictures?: (M: PlaceMats) => void; solids?: () => Surface[] }[] = await Promise.all([import('./placegwh'), import('./placegwhlife'), import('./placefigures'), import('./placethrone'), import('./placestreets'), import('./placepalace'), import('./placescreen'), import('./placejongno'), import('./placeinsa'), import('./placesejong'), import('./placebok'), import('./placeplaza'), import('./placemd'), import('./placesungnye'), import('./placeseoullo')]);
    const p = new PhotoPlaces(mods.flatMap((m) => m.PLACES), d);
    // (all of them now: a place may use what another one draws, whichever is walked up to first)
    for (const m of mods) m.pictures?.(p.mats);
    d.scene.add(p.group);
    // the planters on the decks are the client's to bump into (the street under them is not to be shut)
    if (d.climb) void skyReady.then(() => {
      const all = mods[mods.length - 1].solids?.() ?? [];
      d.climb!.providers.push((x, z) => (x > 3700 && x < 4450 && z > -10 && z < 260 ? all.filter((s) => x > s.x0 - 12 && x < s.x1 + 12 && z > s.z0 - 12 && z < s.z1 + 12) : []));
    });
    return p;
  }

  *make(p: Place): Generator<void> {
    const K = new Kit(), g = new THREE.Group();
    g.name = `place:${p.id}`;
    yield* p.build(K, this.mats);
    let tris = 0;
    for (const [k, b] of K.b) {
      const geo = b.geometry();
      geo.computeBoundingSphere();
      const m = new THREE.Mesh(geo, this.mats.get(k));
      const flat = this.mats.get(k).polygonOffset || k === 'beads' || k === 'spout';
      m.name = `place:${k}`;
      m.castShadow = !flat;
      m.receiveShadow = true;
      m.matrixAutoUpdate = false;
      tris += b.ni / 3;
      dropAfterUpload(geo);
      g.add(m);
      yield;
    }
    g.userData.tris = tris;
    this.mats.update(this.night);
    const show = () => {
      this.wait.delete(p);
      this.at.set(p, g);
      this.group.add(g);
      this.stats.built++;
      this.stats.tris += tris;
    };
    if (this.d.compile) {
      this.wait.add(p);
      void this.d.compile(g).catch(() => undefined).then(show);
    } else show();
  }

  private night = 0;
  update(px: number, pz: number, night: number, dt = 0) {
    const t0 = performance.now();
    this.night = night;
    this.mats.update(night);
    for (const p of this.list) {
      const g = this.at.get(p), d = Math.hypot(p.x - px, p.z - pz);
      if (g) {
        if (d > p.show * 1.25) {
          this.group.remove(g);
          g.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
          this.at.delete(p);
          this.stats.built--;
          this.stats.tris -= g.userData.tris;
        }
      } else if (d < p.show && p.need && this.got.get(p) !== 2) {
        if (!this.got.has(p)) {
          this.got.set(p, 1);
          p.need().then(() => this.got.set(p, 2), () => setTimeout(() => this.got.delete(p), 10000));
        }
      } else if (!this.job && !this.wait.has(p) && d < p.show) this.job = { p, it: this.make(p) };
    }
    // the water runs; in hard frost it is turned off
    this.time += dt;
    const beads = this.mats.pict('beads'), spout = this.mats.pict('spout');
    beads.offset.y = -((this.time * 2.6) % 1);
    spout.offset.y = 0;
    // the great screen turns to its next picture
    for (const [id, m] of [['screen', 'screen'], ['bokmedia', 'media']]) if ([...this.at.keys()].some((p) => p.id === id)) this.mats.pict(m).offset.y = Math.floor(this.time / 14) / 3;
    const off = !!this.d.cold?.();
    for (const g of this.at.values()) for (const o of g.children) if (o.name === 'place:beads' || o.name === 'place:spout') o.visible = !off;
    while (this.job && performance.now() - t0 < SLICE) if (this.job.it.next().done) this.job = null;
    this.stats.maxMs = Math.max(this.stats.maxMs, performance.now() - t0);
  }

  /** Everything within reach now (debug, pictures). */
  async buildNow(px: number, pz: number, night = this.night) {
    const near = this.list.filter((p) => p.need && this.got.get(p) !== 2 && Math.hypot(p.x - px, p.z - pz) < p.show);
    await Promise.all(near.map((p) => p.need!().then(() => this.got.set(p, 2), () => undefined)));
    for (let i = 0; i < 1e5; i++) {
      this.update(px, pz, night);
      if (!this.job && this.list.every((p) => this.at.has(p) || (p.need && this.got.get(p) !== 2) || this.wait.has(p) || Math.hypot(p.x - px, p.z - pz) >= p.show)) break;
    }
    while (this.wait.size) await new Promise((r) => setTimeout(r, 20));
    return this.stats;
  }
}
