// The open areas the map used to leave as bare paving (넓은 빈터): data/<region>.plains.json, written
// offline by tools/world/mapcheck/{plains,ground,plainsjson}.py after every such area was looked up
// in OpenStreetMap and in Sentinel-2 images of 2026. Loaded after the first frames.
//
// The same way the parks work (render/parks.ts): 250 m blocks near the player, one part a frame.
//   - the ground by class: lawn, bare soil, trees over leaf litter, planting, sports turf, asphalt
//     car parks, ballast, the graded earth of construction sites, concrete yards, still ponds
//   - construction sites: the 3 m steel hoarding (가설 울타리) along the edge, open where a road
//     crosses it, a stack of site offices, heaps of soil
//   - car parks: bays and parked cars (some 55 %, an estimate); pitches: touch lines and goals
// Plain paving stays the city's own ground. The streams and 샛강 belong to another layer.
import * as THREE from 'three';
import type { Game } from '../wasm/kta_wasm.js';
import { lazyCanvasTexture } from './bmtex';
import { CAR_TYPES, paintFor } from './cars';
import { Acc, noise, tileUV } from './complexes';
import { sharedMat } from './grounds';
import { decodeGround, PLAIN_CELL as CELL, PLAIN_N as N } from './parkground';
import { clearOverStream, overStream } from './streamclear';
import { forestTrees, groundMesh, parkGround, tileFilter, woods, type GroundOpt } from './parks';
import { vegGround } from './seasonveg';
import { snowTop } from './topsnow';
import type { CarInst } from './traffic';

/** Ground classes (tools/world/mapcheck/ground.py). */
const G = { LAWN: 1, SOIL: 2, WOODS: 3, BED: 4, TURF: 5, LOT: 7, GRAVEL: 8, SITE: 9, YARD: 10, POND: 12 };
/** Items: kind, x, z, then by kind (plainsjson.py). */
const I = { HOARDING: 1, OFFICE: 2, HEAP: 3, BAY: 4, PITCH: 5 };
const LEN: Record<number, number> = { 1: 6, 2: 6, 3: 6, 4: 6, 5: 6 };

const BLOCK = 250;
const BUILD = 380, DROP = 520, STEP_MS = 1.5;
/** The parks' forest floor class, for `forestTrees`. */
const PARK_FOREST = 3;

interface Block { bi: number; bj: number; x0: number; z0: number; g: string; o: number[]; group: THREE.Group | null; solid: boolean }

const rnd = (seed: number) => {
  let s = seed >>> 0 || 1;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
};

/** Specks: n little ellipses of a colour range. */
function specks(g: CanvasRenderingContext2D, S: number, n: number, seed: number, r0: number, r1: number, col: (r: () => number) => string) {
  const r = rnd(seed);
  for (let k = 0; k < n; k++) {
    g.fillStyle = col(r);
    g.beginPath();
    g.ellipse(r() * S, r() * S, r0 + r() * (r1 - r0), (r0 + r() * (r1 - r0)) * 0.7, r() * 3.1, 0, Math.PI * 2);
    g.fill();
  }
}

/** Graded earth of a building site: weathered granite soil, wheel ruts, stones, damp patches. */
function siteCanvas(g: CanvasRenderingContext2D) {
  // (one tile is 36 m wide and its patches are faint: from a roof a strong mark reads as a grid)
  const S = 1024, r = rnd(5);
  noise(g, 0, 0, S, S, [158, 128, 94], 30, 3, 20000);
  for (let k = 0; k < 34; k++) {
    const cx = r() * S, cy = r() * S, q = 60 + r() * 170, dark = k % 5 > 1, a = 0.05 + r() * 0.09;
    for (const x of [cx - S, cx, cx + S])
      for (const y of [cy - S, cy, cy + S]) {
        if (x + q < 0 || y + q < 0 || x - q > S || y - q > S) continue;
        const gr = g.createRadialGradient(x, y, 2, x, y, q);
        gr.addColorStop(0, dark ? `rgba(98,76,54,${a})` : `rgba(204,180,142,${a})`);
        gr.addColorStop(1, dark ? 'rgba(98,76,54,0)' : 'rgba(204,180,142,0)');
        g.fillStyle = gr;
        g.fillRect(x - q, y - q, q * 2, q * 2);
      }
  }
  for (const [y0, w1, w2, f] of [[210, 60, 26, 1], [262, 60, 26, 1], [700, 90, 34, 2], [752, 90, 34, 2]]) {
    // tracks of the excavators and trucks, running right across so that the tile repeats
    for (let x = 0; x < S; x += 5) {
      const t = (x / S) * Math.PI * 2, fade = 0.5 + 0.5 * Math.sin(t * 2 + y0 * 0.01 * f);
      g.fillStyle = `rgba(${86 + r() * 30},${68 + r() * 20},${48},${(0.04 + 0.15 * fade).toFixed(3)})`;
      g.fillRect(x, y0 + Math.sin(t) * w1 + Math.sin(t * 3 + f) * w2 * 0.5, 3, 11);
    }
  }
  specks(g, S, 2800, 9, 0.8, 2.6, (q) => `rgba(${150 + q() * 70},${140 + q() * 60},${120 + q() * 50},0.8)`);
}
/** Dry bare soil with thin weeds. */
function soilCanvas(g: CanvasRenderingContext2D) {
  noise(g, 0, 0, 256, 256, [150, 130, 100], 26, 13, 2600);
  specks(g, 256, 420, 14, 0.8, 2.2, (q) => `rgba(${100 + q() * 40},${104 + q() * 30},${62},0.5)`);
  specks(g, 256, 260, 15, 0.6, 1.8, (q) => `rgba(${170 + q() * 50},${160 + q() * 40},${140},0.7)`);
}
/** Asphalt of a car park: worn, patched, with oil spots. */
function lotCanvas(g: CanvasRenderingContext2D) {
  const S = 512, r = rnd(21);
  noise(g, 0, 0, S, S, [84, 85, 87], 26, 22, 9000);
  g.fillStyle = 'rgba(40,41,44,0.35)';
  g.fillRect(60, 210, 170, 96);
  for (let k = 0; k < 16; k++) {
    const x = r() * S, y = r() * S, q = 6 + r() * 16, gr = g.createRadialGradient(x, y, 1, x, y, q);
    gr.addColorStop(0, 'rgba(18,17,18,0.5)');
    gr.addColorStop(1, 'rgba(18,17,18,0)');
    g.fillStyle = gr;
    g.fillRect(x - q, y - q, q * 2, q * 2);
  }
  g.strokeStyle = 'rgba(26,26,28,0.6)';
  for (let k = 0; k < 9; k++) {
    let x = r() * S, y = r() * S;
    g.beginPath();
    g.moveTo(x, y);
    for (let i = 0; i < 9; i++) g.lineTo((x += (r() - 0.5) * 50), (y += (r() - 0.3) * 30));
    g.stroke();
  }
}
/** Railway ballast: crushed granite, rust-brown from brake dust. */
function ballastCanvas(g: CanvasRenderingContext2D) {
  noise(g, 0, 0, 256, 256, [92, 84, 76], 30, 31, 900);
  specks(g, 256, 2600, 32, 1.6, 4.2, (q) => {
    const l = 84 + q() * 78;
    return `rgb(${l * 1.04},${l * 0.95},${l * 0.85})`;
  });
}
/** Concrete slabs of a works yard, 4 m joints, stains. */
function yardCanvas(g: CanvasRenderingContext2D) {
  noise(g, 0, 0, 512, 512, [156, 154, 148], 24, 41, 5000);
  specks(g, 512, 40, 42, 10, 40, () => 'rgba(96,92,86,0.12)');
  g.fillStyle = 'rgba(70,68,64,0.75)';
  for (const k of [0, 256]) g.fillRect(k, 0, 3, 512), g.fillRect(0, k, 512, 3);
}
/** Artificial grass: short green pile in mown bands, rubber crumb between. */
function turfCanvas(g: CanvasRenderingContext2D) {
  noise(g, 0, 0, 256, 256, [64, 104, 58], 26, 51, 3000);
  g.fillStyle = 'rgba(120,160,96,0.14)';
  g.fillRect(0, 0, 256, 128);
  specks(g, 256, 1500, 52, 0.5, 1.3, (q) => (q() < 0.6 ? 'rgba(110,150,84,0.5)' : 'rgba(24,26,24,0.55)'));
}
/** Still pond water: dark green with faint sky streaks. */
function pondCanvas(g: CanvasRenderingContext2D) {
  noise(g, 0, 0, 256, 256, [46, 62, 54], 12, 61, 400);
  specks(g, 256, 90, 62, 6, 26, () => 'rgba(140,160,160,0.06)');
}

/** The atlas of the site's things (8 x 8 tiles, `tileUV`). */
const T = { PANEL: 0, STEEL: 1, OFFICE: 2, ROOF: 3, SOIL: 4, PAINT: 5, DOOR: 6 };
function drawAtlas(g: CanvasRenderingContext2D) {
  const S = 128, at = (t: number) => [(t % 8) * S, Math.floor(t / 8) * S];
  let [x, y] = at(T.PANEL);
  // hoarding panel: folded steel, ribs every 0.3 m, a white band of paint below, mud at the foot
  noise(g, x, y, S, S, [206, 212, 210], 12, 71, 500);
  for (let k = 0; k < 8; k++) {
    g.fillStyle = 'rgba(70,82,84,0.35)';
    g.fillRect(x + k * 16, y, 3, S);
    g.fillStyle = 'rgba(255,255,255,0.4)';
    g.fillRect(x + k * 16 + 3, y, 3, S);
  }
  const mud = g.createLinearGradient(0, y + S * 0.8, 0, y + S);
  mud.addColorStop(0, 'rgba(120,94,64,0)');
  mud.addColorStop(1, 'rgba(112,86,58,0.75)');
  g.fillStyle = mud;
  g.fillRect(x, y + S * 0.8, S, S * 0.2);
  [x, y] = at(T.STEEL);
  noise(g, x, y, S, S, [148, 152, 154], 22, 72, 500);
  [x, y] = at(T.OFFICE);
  // site office: a white sandwich panel wall with a sliding window
  noise(g, x, y, S, S, [226, 226, 220], 8, 73, 300);
  g.fillStyle = 'rgba(120,124,124,0.5)';
  for (let k = 0; k < 4; k++) g.fillRect(x + k * 32, y, 1.5, S);
  g.fillStyle = '#5c666a';
  g.fillRect(x + 34, y + 34, 60, 40);
  g.fillStyle = '#26343c';
  g.fillRect(x + 37, y + 37, 26, 34);
  g.fillRect(x + 65, y + 37, 26, 34);
  [x, y] = at(T.ROOF);
  noise(g, x, y, S, S, [92, 112, 122], 14, 74, 300);
  [x, y] = at(T.SOIL);
  noise(g, x, y, S, S, [146, 114, 80], 34, 75, 1400);
  [x, y] = at(T.PAINT);
  noise(g, x, y, S, S, [224, 222, 212], 26, 76, 900);
  [x, y] = at(T.DOOR);
  noise(g, x, y, S, S, [118, 134, 140], 10, 77, 200);
}

const off = (k: number) => ({ polygonOffset: true, polygonOffsetFactor: -k, polygonOffsetUnits: -k });
let opt: GroundOpt | null = null;
/** Ground materials: the parks' for what grows, this layer's own canvases for the rest. */
function ground(): GroundOpt {
  if (opt) return opt;
  const own = (key: string, size: number, draw: (g: CanvasRenderingContext2D) => void, rough = 1) =>
    sharedMat(`plains.${key}`, () => {
      const map = lazyCanvasTexture(size, size, draw);
      map.wrapS = map.wrapT = THREE.RepeatWrapping;
      const m = new THREE.MeshStandardMaterial({ map, roughness: rough, ...off(3) });
      if (key !== 'pond') vegGround(m, 0, 0); // (lets the snow lie, render/seasonveg.ts)
      return m;
    });
  const P = parkGround();
  return (opt = {
    w: N, cell: CELL,
    draw: [G.WOODS, G.LAWN, G.BED, G.SOIL, G.SITE, G.GRAVEL, G.YARD, G.LOT, G.TURF, G.POND],
    tile: { [G.WOODS]: 3, [G.LAWN]: 3, [G.BED]: 2, [G.SOIL]: 5, [G.SITE]: 36, [G.GRAVEL]: 2, [G.YARD]: 8, [G.LOT]: 9, [G.TURF]: 5, [G.POND]: 9 },
    mats: {
      [G.WOODS]: P[3], [G.LAWN]: P[1], [G.BED]: P[4],
      [G.SOIL]: own('soil', 256, soilCanvas), [G.SITE]: own('site', 1024, siteCanvas), [G.GRAVEL]: own('ballast', 256, ballastCanvas),
      [G.YARD]: own('yard', 512, yardCanvas), [G.LOT]: own('lot', 512, lotCanvas, 0.95), [G.TURF]: own('turf', 256, turfCanvas), [G.POND]: own('pond', 256, pondCanvas, 0.08),
    },
  });
}
let atlas: THREE.Texture | null = null;
const things = () => sharedMat('plains.things', () => snowTop(new THREE.MeshStandardMaterial({ map: (atlas ??= lazyCanvasTexture(1024, 1024, drawAtlas)), vertexColors: true, roughness: 0.75 })));
const paint = () => sharedMat('plains.paint', () => new THREE.MeshStandardMaterial({ map: (atlas ??= lazyCanvasTexture(1024, 1024, drawAtlas)), vertexColors: true, roughness: 0.85, ...off(5) }));

/** Painted hoarding colours seen round Seoul's sites: white, grey-green, pale blue-grey. */
const HOARD = [0xf2f3ef, 0xb9cbbd, 0xc3ced6];

export interface PlainDeps {
  game: Game;
  scene: THREE.Scene;
  cars: { addParked(c: CarInst): void };
  compile?: (o: THREE.Object3D) => Promise<unknown>;
}

export class Plains {
  blocks: Block[] = [];
  private t = 0;
  private wait = 0;
  private job: Generator<void, void> | null = null;
  private maxMs = 0;

  constructor(private d: PlainDeps) {}

  static async load(region: string, d: PlainDeps): Promise<Plains | null> {
    const r = await fetch(`data/${region}.plains.json`).catch(() => null);
    if (!r || !r.ok) return null;
    const doc = (await r.json()) as { blocks: { b: [number, number]; g: string; o: number[] }[] };
    const p = new Plains(d), ok = tileFilter();
    for (const { b: [bi, bj], g, o } of doc.blocks)
      if (ok(Math.floor((bi * BLOCK) / 1000), Math.floor((bj * BLOCK) / 1000))) p.blocks.push({ bi, bj, x0: bi * BLOCK, z0: bj * BLOCK, g, o, group: null, solid: false });
    return p;
  }

  private dist(b: Block, x: number, z: number) {
    return Math.hypot(Math.max(b.x0 - x, 0, x - b.x0 - BLOCK), Math.max(b.z0 - z, 0, z - b.z0 - BLOCK));
  }

  update(dt: number, px: number, pz: number) {
    this.t += dt;
    if (this.job) {
      const t0 = performance.now();
      do {
        const s0 = performance.now(), done = this.job.next().done;
        this.maxMs = Math.max(this.maxMs, performance.now() - s0);
        if (done) {
          this.job = null;
          break;
        }
      } while (performance.now() - t0 < STEP_MS);
      return;
    }
    if (this.t < this.wait) return;
    this.wait = this.t + 0.4;
    let best: Block | null = null, bd = BUILD;
    for (const b of this.blocks) {
      const q = this.dist(b, px, pz);
      if (b.group && q > DROP) this.drop(b);
      else if (!b.group && q < bd) (bd = q), (best = b);
    }
    if (best) this.job = this.steps(best);
  }

  private drop(b: Block) {
    if (!b.group) return;
    this.d.scene.remove(b.group);
    // (the cards' geometry is the parks' own: only the instance buffers go)
    b.group.traverse((o) => ((o as THREE.InstancedMesh).isInstancedMesh ? (o as THREE.InstancedMesh).dispose() : (o as THREE.Mesh).geometry?.dispose()));
    b.group = null;
  }

  private *steps(b: Block): Generator<void, void> {
    const cls = decodeGround(b.g, N * N), group = new THREE.Group();
    group.name = `surface:plain${b.bi},${b.bj}`;
    group.matrixAutoUpdate = false;
    yield;
    // (the streams' channels are open: nothing lies or stands over them)
    const wet = yield* clearOverStream(this.d.game, cls, N, CELL, b.x0, b.z0);
    if (cls.some((c) => c > 0)) group.add(groundMesh(cls, b.x0, b.z0, ground()));
    yield;
    const at = (x: number, z: number) => {
      const i = Math.floor((x - b.x0) / CELL), j = Math.floor((z - b.z0) / CELL);
      return i >= 0 && j >= 0 && i < N && j < N && cls[j * N + i] === G.WOODS ? PARK_FOREST : 0;
    };
    const trees = forestTrees(b.bi, b.bj, at), lists: number[][] = [[], []];
    for (let k = 0; k < trees.length; k += 4) lists[trees[k + 2]].push(trees[k], trees[k + 1], trees[k + 3]);
    lists.forEach((l, pine) => l.length && group.add(woods(l, pine)));
    yield;
    const obj = new Acc(), line = new Acc(), solid: number[] = [], cars: CarInst[] = [];
    let n = 0;
    for (let k = 0; k < b.o.length; k += LEN[b.o[k]] ?? 6) {
      if (!wet || !overStream(this.d.game, [b.o[k + 1], b.o[k + 2]])[0]) this.item(b.o.slice(k, k + 6), obj, line, solid, cars);
      if (++n % 24 === 0) yield;
    }
    for (let k = 0; k < trees.length; k += 4) solid.push(trees[k], trees[k + 1], 0, 0.2, 0.2, 3);
    if (!obj.empty) group.add(obj.mesh(things(), true));
    if (!line.empty) group.add(line.mesh(paint()));
    for (const m of group.children) (m.matrixAutoUpdate = false), m.updateMatrix();
    yield;
    if (!b.solid) {
      if (solid.length) this.d.game.add_obstacles(new Float32Array(solid));
      for (const c of cars) this.d.cars.addParked(c);
      b.solid = true;
    }
    b.group = group;
    if (this.d.compile) {
      this.d.compile(group).catch(() => undefined).then(() => {
        if (b.group === group) this.d.scene.add(group);
      });
    } else this.d.scene.add(group);
  }

  private item(it: number[], obj: Acc, line: Acc, solid: number[], cars: CarInst[]) {
    const [kind, x, z, a, c, e] = it;
    if (kind === I.HOARDING) {
      const len = Math.hypot(a - x, c - z), ux = (a - x) / len, uz = (c - z) / len, yaw = Math.atan2(ux, uz);
      const col = HOARD[Math.abs(Math.floor(x / 160) * 7 + Math.floor(z / 160) * 13) % HOARD.length];
      const uv = tileUV(T.PANEL), n = Math.max(1, Math.round(len / 2.4)), m = len / n;
      obj.color(col);
      for (let k = 0; k < n; k++) {
        const p = [x + ux * m * k, z + uz * m * k], q = [x + ux * m * (k + 1), z + uz * m * (k + 1)];
        for (const [s, t] of [[p, q], [q, p]]) {
          const ox = (t[1] - s[1]) / m * -0.03, oz = (t[0] - s[0]) / m * 0.03; // the two faces a little apart
          obj.quad([s[0] + ox, 0, s[1] + oz], [t[0] + ox, 0, t[1] + oz], [t[0] + ox, e, t[1] + oz], [s[0] + ox, e, s[1] + oz], uv);
        }
      }
      obj.color(0xffffff);
      for (let k = 0; k <= n; k++) obj.box(x + ux * m * k, 0, z + uz * m * k, yaw, 0.09, e + 0.06, 0.09, T.STEEL);
      obj.box((x + a) / 2, e, (z + c) / 2, yaw, 0.08, 0.06, len, T.STEEL);
      solid.push((x + a) / 2, (z + c) / 2, yaw, 0.12, len / 2, e);
    } else if (kind === I.OFFICE) {
      // stacked site offices, 6 x 2.4 x 2.6 m each, two high from the third on
      const sx = Math.cos(a), sz = -Math.sin(a);
      for (let k = 0; k < c; k++) {
        const u = (k % 2) * 2.55, y = k > 1 ? 2.68 : 0.08;
        obj.color(0xffffff).box(x + sx * u, y, z + sz * u, a, 2.4, 2.5, 6, T.OFFICE, T.ROOF);
        obj.color(0x6f7f86).box(x + sx * u, y + 2.5, z + sz * u, a, 2.5, 0.1, 6.1, T.ROOF);
      }
      const w = c > 1 ? 1 : 0;
      solid.push(x + sx * 1.275 * w, z + sz * 1.275 * w, a, 1.2 + 1.275 * w, 3, c > 2 ? 5.2 : 2.7);
    } else if (kind === I.HEAP) {
      // a heap of dug soil: an uneven cone in three rings
      const r = rnd(Math.floor(x * 13 + z * 7)), M = 12, ring = (f: number, h: number) => Array.from({ length: M }, (_, i) => {
        const w = (i / M) * Math.PI * 2, q = c * f * (0.82 + r() * 0.32);
        return [x + Math.sin(w) * q * 1.25, h * e * (h ? 0.85 + r() * 0.25 : 0), z + Math.cos(w) * q];
      });
      const R = [ring(1, 0), ring(0.66, 0.5), ring(0.3, 0.88)], top = [x, e, z], uv = tileUV(T.SOIL);
      obj.color(0xf6ead8);
      for (let i = 0; i < M; i++) {
        const j = (i + 1) % M;
        for (let k = 0; k < 2; k++) obj.quad(R[k][i], R[k][j], R[k + 1][j], R[k + 1][i], uv);
        obj.quad(R[2][i], R[2][j], top, top, uv);
      }
      solid.push(x, z, 0, c * 0.75, c * 0.6, e * 0.7);
    } else if (kind === I.BAY) {
      const fx = Math.sin(a), fz = Math.cos(a), sx = Math.cos(a), sz = -Math.sin(a), y = 0.066;
      const P = (u: number, v: number) => [x + sx * u + fx * v, y, z + sz * u + fz * v];
      const bar = (u0: number, u1: number, v0: number, v1: number) => line.quad(P(u0, v1), P(u1, v1), P(u1, v0), P(u0, v0), tileUV(T.PAINT), [0, 1, 0]);
      line.color(0xffffff);
      bar(-1.3, -1.2, -2.5, 2.5), bar(1.2, 1.3, -2.5, 2.5), bar(-1.2, 1.2, 2.4, 2.5);
      if (e > 0.5) {
        const t = c < 0.2 ? 0 : c < 0.28 ? 1 : c < 0.44 ? 2 : c < 0.5 ? 7 : 8;
        cars.push({ t, x, z, yaw: a + (Math.floor(c * 997) % 3 === 0 ? Math.PI : 0), color: paintFor(CAR_TYPES[t], c * 31.7), seed: Math.floor(c * 1e6) });
        solid.push(x, z, a, 0.93, 2.25, 1.4);
      }
    } else if (kind === I.PITCH) {
      const L = c / 2, W = e / 2, fx = Math.sin(a), fz = Math.cos(a), sx = Math.cos(a), sz = -Math.sin(a), y = 0.068;
      const P = (u: number, v: number) => [x + sx * u + fx * v, y, z + sz * u + fz * v];
      const bar = (u0: number, u1: number, v0: number, v1: number) => line.quad(P(u0, v1), P(u1, v1), P(u1, v0), P(u0, v0), tileUV(T.PAINT), [0, 1, 0]);
      const h = 0.05, box = Math.min(W * 0.55, 8), deep = Math.min(L * 0.2, 6);
      line.color(0xffffff);
      bar(-W, W, -L - h, -L + h), bar(-W, W, L - h, L + h), bar(-W - h, -W + h, -L, L), bar(W - h, W + h, -L, L), bar(-W, W, -h, h);
      for (const s of [-1, 1]) {
        bar(-box, box, s * (L - deep) - h, s * (L - deep) + h);
        for (const q of [-box, box]) bar(q - h, q + h, Math.min(s * L, s * (L - deep)), Math.max(s * L, s * (L - deep)));
        if (c * e < 700) continue;
        // small goals
        for (const q of [-1.5, 1.5]) {
          const g = P(q, s * (L + 0.1));
          obj.color(0xffffff).box(g[0], 0, g[2], a, 0.08, 2, 0.08, T.PAINT);
          solid.push(g[0], g[2], a, 0.05, 0.05, 2);
        }
        const g = P(0, s * (L + 0.1));
        obj.box(g[0], 2, g[2], a, 3.08, 0.08, 0.08, T.PAINT);
      }
    }
  }

  /** Debug (window.__kta.plains). */
  stats() {
    return { blocks: this.blocks.length, built: this.blocks.filter((b) => b.group).length, maxStepMs: +this.maxMs.toFixed(1), busy: !!this.job };
  }
}
