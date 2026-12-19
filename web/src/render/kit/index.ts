// The kitbash ring: real geometry for the façade and alley detail around the camera.
//
//   tex.ts     the code-drawn texture layers (one array texture)
//   mesh.ts    the part builder (stretch anchors, part masks, uv modes)
//   parts.ts   the parts and their LOD chains
//   layer.ts   instanced drawing: one InstancedMesh per part type and LOD, dithered fades
//   facade.ts  window surrounds, bars, outdoor units, balconies, bay windows, entrances, base
//              bands, fascias, copings and cornices, pipes ... per building
//   alley.ts   poles, corner mirrors, CCTV, hydrants, clutter, rooftop tanks from the core
//   wires.ts   the overhead cables near the camera as sagging tubes
//
// Tiers (settings.ts Q.kit / Q.clutter): low and basic draw only the poles and the rooftop tanks
// and towers at their simplest (the core no longer bakes those into the prop cells); high has
// a 60 m ring, ultra 90 m with all the clutter.

import * as THREE from 'three';
import { Q } from '../../settings';
import type { Game } from '../../wasm/kta_wasm.js';
import { KIT_RING } from '../world';
import { bakeMs as layerMs, sharedKitTexture, startKitTexture } from './tex';
import { partTypes, disposeParts } from './parts';
import { KitLayer } from './layer';
import { FacadeKit } from './facade';
import { AlleyKit } from './alley';
import { WireTubes } from './wires';
import type { KitSink } from '../props';

export interface KitStats {
  ring: number;
  calls: number;
  shadowCalls: number;
  tris: number;
  wireTris: number;
  buildings: number;
  near: number;
  /** Longest single building plan and instance assembly so far (ms). */
  planMaxMs: number;
  assembleMaxMs: number;
  /** Longest planning pass of a frame (ms; budget 1.5). */
  frameMaxMs: number;
  /** The whole kit update per frame (planning, alley kit, instance commits), last 600 frames. */
  updateMs: { n: number; p50: number; p99: number; max: number };
  types: Record<string, number>;
}

export class Kit {
  readonly group = new THREE.Group();
  readonly ring: number;
  readonly layer: KitLayer;
  readonly facade: FacadeKit | null;
  readonly alley: AlleyKit;
  readonly wires: WireTubes | null;
  /** Prop cells hand their kit records here (PropStreamer.kit). */
  readonly sink: KitSink;
  private tex: THREE.DataArrayTexture;
  private texBake: ReturnType<typeof startKitTexture>;
  /** Milliseconds the texture's layers took to paint, all told. */
  get bakeMs() {
    return layerMs.reduce((a, b) => a + b, 0);
  }
  /** Paint the texture's layers for about `ms`; true once all are painted. */
  bake(ms: number) {
    return this.texBake.step(ms);
  }

  /** `far`: reach of the big parts' last LODs (the prop streaming radius). */
  constructor(game: Game, far: number, night?: { value: number }) {
    this.group.name = 'kit';
    const ring = Q.kit;
    const low = ring <= 0;
    this.ring = ring;
    // (painted a few layers at a time once the game is up: bake())
    this.texBake = sharedKitTexture();
    this.tex = this.texBake.tex;
    this.tex.anisotropy = Math.min(4, Q.aniso);
    const types = partTypes(Math.max(ring, 40), far, low);
    this.layer = new KitLayer(types, this.tex, Q.shadow > 0 && !low, night);
    this.group.add(this.layer.group);
    this.facade = low ? null : new FacadeKit(game, this.layer, ring, Math.min(far, ring * 2.2));
    this.wires = low ? null : new WireTubes(ring);
    if (this.wires) this.group.add(this.wires.mesh);
    // (the core answers where the refuse piles, the shop-front seats and scooters can stand)
    this.alley = new AlleyKit(this.layer, this.wires, low ? 0 : Q.clutter, low, low ? null : game);
    this.sink = this.alley;
    // the painted sills, bars and outdoor units give way across the ring's outer fade band
    if (!low) KIT_RING.value.set(ring - 6, ring);
    // clutter solid where it is drawn
    game.set_kit_density(low ? 0 : Q.clutter);
  }

  update(cam: THREE.Vector3, dt: number) {
    const t0 = performance.now();
    this.facade?.update(cam.x, cam.z, dt);
    this.alley.update(cam.x, cam.z, dt);
    this.layer.update(cam, 3);
    this.times[this.ti] = performance.now() - t0;
    this.ti = (this.ti + 1) % this.times.length;
    this.tn = Math.min(this.times.length, this.tn + 1);
  }
  /** Milliseconds the kit's update took, the last 600 frames. */
  private times = new Float32Array(600);
  private ti = 0;
  private tn = 0;
  /** The kit's update per frame: median, 99th percentile and longest of the last 600 frames. */
  frameMs() {
    const a = Array.from(this.times.subarray(0, this.tn)).sort((x, y) => x - y);
    const q = (f: number) => +(a[Math.min(a.length - 1, Math.floor(f * a.length))] ?? 0).toFixed(2);
    return { n: a.length, p50: q(0.5), p99: q(0.99), max: q(1) };
  }
  /** Bring everything around the camera in at once (start, teleport). */
  flush(cam: THREE.Vector3) {
    this.facade?.flush(cam.x, cam.z);
    this.alley.flush(cam.x, cam.z);
    this.layer.flush(cam);
  }

  stats(): KitStats {
    const s = this.layer.stats();
    const f = this.facade?.stats();
    return {
      ring: this.ring,
      calls: s.calls + (this.wires?.mesh.visible ? 1 : 0),
      shadowCalls: s.shadowCalls,
      tris: s.tris,
      wireTris: this.wires?.tris ?? 0,
      buildings: f?.buildings ?? 0,
      near: f?.near ?? 0,
      planMaxMs: f?.planMaxMs ?? 0,
      assembleMaxMs: f?.assembleMaxMs ?? 0,
      frameMaxMs: f?.frameMaxMs ?? 0,
      updateMs: this.frameMs(),
      types: s.types,
    };
  }
  lodTris() {
    return this.layer.lodTris();
  }

  dispose() {
    KIT_RING.value.set(0, 0);
    this.wires?.dispose();
    disposeParts(this.layer.types);
    this.tex.dispose();
  }
}
