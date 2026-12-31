// Plinths (기초 받침) under buildings on sloping ground. A building is lifted by one height, its pad
// (render/terrain.ts padOf, kta_core::terrain::Terrain::pad_on): the ground at the walls on its
// street, so that doors and shop fronts are not under the land; its downhill side stands clear
// of it. The core
// lists every wall whose ground falls below the pad (`Game.plinths`); each gets a wall from the
// building's foot down into the ground, lifted by the same pad (no seam with the facade above).
//
// Two faces, chosen by how tall the plinth is and a hash of the wall, after what Seoul's hillside
// blocks stand on (looked at only, street photographs of 북아현동·아현동·충현동):
//   concrete  cast-in-place foundation concrete: grey, form-panel joints, tie holes, damp streaks
//             at the foot (low plinths, most of them)
//   granite   rough-faced grey granite blocks in courses (견치석 쌓기 look; taller plinths)
//   storeys   over 2.8 m the drop is a storey or more, and on Seoul's slopes that is where the
//             building's lower floors look out: a glazed shop front at the pavement, stepping
//             down the slope with it bay by bay, windows over it on level floors,
//             in render or tile of the wall's own shade (never under a public building, a station
//             or a works, which have no shop: granite there)
// A public building's or an office's glazed hall over falling ground gets stone steps down from
// its doors (`Game.door_steps`; drawn only, as the ground is flat to the physics).
// Nothing is drawn across a front one walks in by (openings.ts) or an open side of a piloti car park
// built in 3D (piloti.ts, pilotimask.ts): the building may stand up to 0.5 m over the ground there.
// All are painted on canvases the first time they are drawn (bmtex.ts lazyCanvasTexture).
import { boxOf } from './occlusion';
import { Pool } from './pool';
import * as THREE from 'three';
import type { Game } from '../wasm/kta_wasm.js';
import { lazyCanvasTexture } from './bmtex';
import { SURVEYED } from './fronts/data';
import { dropAfterUpload } from './lean';
import { heroes, heroFloor, heroNear, HEROES } from './heroes/places';
import { HILL_TEX_M, hillTextures } from './hilltex';
import { OPENINGS, OPENINGS_HEAD } from './openings';
import { PILOTI_MASK, PILOTI_OPEN_HEAD } from './pilotimask';
import { PAD_ON, terrainT } from './terrain';
import { backAt } from './streetstyle';

function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
}
const rgb = (r: number, g: number, b: number) => `rgb(${Math.round(r)},${Math.round(g)},${Math.round(b)})`;
function grain(g: CanvasRenderingContext2D, w: number, h: number, r: () => number, n: number, a: number) {
  for (let i = 0; i < n; i++) {
    const v = (r() - 0.5) * 2 * a;
    g.fillStyle = v > 0 ? `rgba(255,255,255,${v})` : `rgba(0,0,0,${-v})`;
    g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2);
  }
}

/** Texture repeat (m): concrete 2.4 m x 1.2 m (one form panel 1.2 x 0.6 m, four of them). */
const CONC_M: [number, number] = [2.4, 1.2];
/** Granite: 2 m x 1.2 m (courses of 0.4 m). */
const GRAN_M: [number, number] = [2.0, 1.2];

function concrete(g: CanvasRenderingContext2D) {
  const W = 512, H = 256, r = rng(71);
  g.fillStyle = '#86837c';
  g.fillRect(0, 0, W, H);
  // panels a shade apart
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 2; i++) {
      const k = 0.94 + r() * 0.1;
      g.fillStyle = rgb(134 * k, 131 * k, 124 * k);
      g.fillRect(i * (W / 2) + 1, j * (H / 2) + 1, W / 2 - 2, H / 2 - 2);
    }
  grain(g, W, H, r, 9000, 0.06);
  // panel joints and the tie holes on a 0.6 m grid
  g.fillStyle = 'rgba(60,58,54,0.55)';
  g.fillRect(0, 0, W, 2);
  g.fillRect(0, H / 2 - 1, W, 2);
  g.fillRect(0, 0, 2, H);
  g.fillRect(W / 2 - 1, 0, 2, H);
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 4; i++) {
      const x = (i + 0.5) * (W / 4), y = (j + 0.5) * (H / 2);
      g.fillStyle = 'rgba(50,48,45,0.7)';
      g.beginPath();
      g.arc(x, y, 4, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = 'rgba(200,196,186,0.25)';
      g.beginPath();
      g.arc(x - 1, y - 1, 2, 0, Math.PI * 2);
      g.fill();
    }
  // damp running down from the top joint and rising at the foot (the texture's v = 0 is the foot)
  for (let k = 0; k < 40; k++) {
    g.fillStyle = `rgba(52,50,44,${0.04 + r() * 0.08})`;
    const x = r() * W;
    g.fillRect(x, 0, 2 + r() * 5, 8 + r() * 60);
  }
  const lg = g.createLinearGradient(0, H, 0, H * 0.55);
  lg.addColorStop(0, 'rgba(58,62,48,0.38)');
  lg.addColorStop(1, 'rgba(58,62,48,0)');
  g.fillStyle = lg;
  g.fillRect(0, 0, W, H);
}

function granite(g: CanvasRenderingContext2D) {
  const W = 512, H = 307, r = rng(89);
  g.fillStyle = '#4d4a45';
  g.fillRect(0, 0, W, H);
  const rows = 3, rh = H / rows;
  for (let j = 0; j < rows; j++) {
    let x = -r() * 80;
    while (x < W) {
      const bw = 70 + r() * 70;
      const k = 0.82 + r() * 0.28, warm = r() * 10;
      for (const dx of [-W, 0, W]) {
        const x0 = x + dx + 3, y0 = j * rh + 3, w = bw - 6, h = rh - 6;
        g.fillStyle = rgb(150 * k + warm, 146 * k + warm * 0.6, 138 * k);
        g.fillRect(x0, y0, w, h);
        // rough-split face: a lighter crown and a shadowed lower edge
        const fg = g.createLinearGradient(0, y0, 0, y0 + h);
        fg.addColorStop(0, 'rgba(255,255,255,0.10)');
        fg.addColorStop(0.6, 'rgba(255,255,255,0)');
        fg.addColorStop(1, 'rgba(0,0,0,0.22)');
        g.fillStyle = fg;
        g.fillRect(x0, y0, w, h);
      }
      x += bw;
    }
  }
  // feldspar specks and lichen
  grain(g, W, H, r, 12000, 0.09);
  for (let k = 0; k < 26; k++) {
    g.fillStyle = `rgba(78,86,60,${0.05 + r() * 0.08})`;
    g.beginPath();
    g.ellipse(r() * W, H - r() * H * 0.5, 6 + r() * 20, 3 + r() * 8, 0, 0, Math.PI * 2);
    g.fill();
  }
}

/** Flamed pale granite of entrance steps: slabs 1.2 m long, fine speckle, no courses. */
function stepStone(g: CanvasRenderingContext2D) {
  const W = 512, H = 256, r = rng(131);
  g.fillStyle = '#b7b3aa';
  g.fillRect(0, 0, W, H);
  for (let i = 0; i < 2; i++) {
    const k = 0.97 + r() * 0.05;
    g.fillStyle = rgb(184 * k, 180 * k, 171 * k);
    g.fillRect(i * (W / 2) + 1, 0, W / 2 - 2, H);
  }
  grain(g, W, H, r, 14000, 0.1);
  g.fillStyle = 'rgba(70,68,62,0.55)';
  g.fillRect(0, 0, 2, H);
  g.fillRect(W / 2 - 1, 0, 2, H);
}

/** Lower storeys: one bay (LOW_M wide) of a ground floor's glazed front (v 0..0.5) and of a
 *  window floor (v 0.5..1). */
const LOW_FROM = 2.8, LOW_M = 3.3;
function storeys(g: CanvasRenderingContext2D) {
  const W = 512, H = 1024, r = rng(103), S = W / LOW_M;
  // the wall: light render, tinted per wall (vertex colours)
  g.fillStyle = '#c9c5bc';
  g.fillRect(0, 0, W, H);
  grain(g, W, H, r, 16000, 0.05);
  // small mosaic tile joints, hardly there
  g.fillStyle = 'rgba(70,66,60,0.10)';
  for (let y = 0; y < H; y += 16) g.fillRect(0, y, W, 1);
  for (let x = 0; x < W; x += 32) g.fillRect(x, 0, 1, H);
  const pane = (x: number, y: number, w: number, h: number, deep: number) => {
    const lg = g.createLinearGradient(x, y, x + w * 0.4, y + h);
    lg.addColorStop(0, rgb(112 - deep, 124 - deep, 130 - deep));
    lg.addColorStop(0.45, rgb(64 - deep * 0.4, 72 - deep * 0.4, 76 - deep * 0.4));
    lg.addColorStop(1, rgb(38, 42, 44));
    g.fillStyle = lg;
    g.fillRect(x, y, w, h);
    // a slanting reflection
    g.save();
    g.beginPath();
    g.rect(x, y, w, h);
    g.clip();
    g.fillStyle = 'rgba(210,222,228,0.13)';
    g.beginPath();
    g.moveTo(x + w * 0.15, y);
    g.lineTo(x + w * 0.5, y);
    g.lineTo(x + w * 0.2, y + h);
    g.lineTo(x - w * 0.15, y + h);
    g.fill();
    g.restore();
  };
  // -- the window floor (upper half of the canvas): a two-leaf sliding window, sill and stain
  {
    const x = 0.62 * S, w = 2.05 * S, y = 0.75 * S, h = 1.35 * S;
    g.fillStyle = 'rgba(30,28,26,0.5)';
    g.fillRect(x - 7, y - 9, w + 14, h + 16);
    g.fillStyle = '#dcdcd6';
    g.fillRect(x - 4, y - 4, w + 8, h + 8);
    pane(x + 6, y + 6, w / 2 - 10, h - 12, 0);
    pane(x + w / 2 + 4, y + 6, w / 2 - 10, h - 12, 8);
    g.fillStyle = '#aaa79e';
    g.fillRect(x - 12, y + h + 5, w + 24, 9);
    for (let k = 0; k < 9; k++) {
      g.fillStyle = `rgba(60,56,48,${0.05 + r() * 0.08})`;
      g.fillRect(x - 10 + r() * (w + 20), y + h + 14, 2 + r() * 4, 30 + r() * 90);
    }
  }
  // the floor line between the two
  g.fillStyle = 'rgba(60,56,50,0.35)';
  g.fillRect(0, H / 2 - 5, W, 3);
  // -- the ground floor (lower half): aluminium shop front from the floor to a fascia
  {
    const top = H / 2 + 0.72 * S, foot = H - 0.12 * S, x0 = 0.16 * S, x1 = W - 0.16 * S;
    g.fillStyle = '#3a3c3d';
    g.fillRect(x0, top, x1 - x0, foot - top);
    const n = 3, bw = (x1 - x0) / n;
    for (let i = 0; i < n; i++) {
      pane(x0 + i * bw + 6, top + 8, bw - 12, 0.42 * S, 6);
      pane(x0 + i * bw + 6, top + 0.42 * S + 16, bw - 12, foot - top - 0.42 * S - 0.34 * S, 0);
      g.fillStyle = '#6d6f6e';
      g.fillRect(x0 + i * bw + 6, foot - 0.28 * S, bw - 12, 0.24 * S);
    }
    // the door's pull on the middle leaf
    g.fillStyle = '#c9cbc9';
    g.fillRect(x0 + bw * 1.14, top + 1.15 * S, 5, 0.55 * S);
    g.fillStyle = '#8b887f';
    g.fillRect(0, foot, W, H - foot);
  }
}
/** The walls' shades (linear multipliers of the light render): cream, grey, pinkish tile, brown, white. */
const LOW_TINT: [number, number, number][] = [[0.92, 0.84, 0.7], [0.66, 0.67, 0.67], [0.78, 0.62, 0.53], [0.5, 0.38, 0.3], [1, 0.99, 0.95], [0.72, 0.68, 0.6]];

function tex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const t = lazyCanvasTexture(w, h, draw);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** One program for the three faces: the wall left undrawn in the openings. (The shadow keeps the
 * whole wall, as the façade's does over it: a shop or a car park is in the building's shade.) */
function cutOpenings(s: THREE.WebGLProgramParametersWithUniforms) {
  Object.assign(s.uniforms, OPENINGS, PILOTI_MASK);
  s.vertexShader = s.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec4 vKP;\nflat varying vec3 vKN;')
    // (every plinth's mesh stands at the origin: its positions are the map's)
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvKP = vec4(position, ktaPad.x);\nvKN = normal;');
  s.fragmentShader = s.fragmentShader
    .replace('#include <common>', `#include <common>\nvarying vec4 vKP;\nflat varying vec3 vKN;\n${OPENINGS_HEAD}\n${PILOTI_OPEN_HEAD}`)
    .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (kOpening(vKP.xyz, vKP.w, vKN) || kPilotiOpen(vKP.xz - vKN.xz * 0.6)) discard;');
}
function material(map: THREE.Texture, roughness: number) {
  // (vertex colours on all three, white but for the storeys: the same program)
  const m = new THREE.MeshStandardMaterial({ map, roughness, metalness: 0, vertexColors: true });
  m.onBeforeCompile = cutOpenings;
  m.customProgramCacheKey = () => 'kta-plinth';
  return m;
}

/** Plinths taller than this (m, the most of a wall) are faced in granite, a hash of the rest too. */
const GRANITE_FROM = 2.2;

/** Side of the map cells the plinths are cut into (m): one pair of meshes each, built a few per frame. */
const CELL = 512;
/** Main-thread time for building cells per frame (ms). */
const SLICE = 6;

/** Every wall of a cell this near the player (m), only those over TALL further out, none past FAR:
 * a slit of a hand's height is not to be seen from there, and there are 420,000 walls. */
const NEAR = 500, FAR = 2600, TALL = 1.6;

/** Values a wall in `Game.plinths`, a flight in `Game.door_steps`; the steps as kta_core::groundfloor has them (m). */
const W = 7, F = 8, RISE = 0.15, RUN = 0.32, LANDING = 1.6;

type Cell = { sig: number; meshes: THREE.Mesh[]; offs: number[]; steps: number[]; x: number; z: number; full: boolean; done: boolean };

export class Plinths {
  group = new THREE.Group();
  walls = 0;
  ms = 0;
  private cells = new Map<number, Cell>();
  private pending = 0;
  private d = new Float32Array(0);
  private s = new Float32Array(0);
  flights = 0;
  private at: [number, number] = [0, 0];
  private busy = false;
  private mats = {
    concrete: material(tex(512, 256, concrete), 0.93),
    granite: material(tex(512, 307, granite), 0.93),
    // (ivy over the top of a tall one: render/hilltex.ts)
    ivy: Object.assign(material(hillTextures().ivy, 0.9), { alphaTest: 0.45 }),
    storeys: material(tex(512, 1024, storeys), 0.62),
    steps: material(tex(512, 256, stepStone), 0.8),
  };
  /** The programs are in (`load`'s compile): nothing goes into the scene before. */
  private ready: Promise<unknown> = Promise.resolve();
  private laid = false;

  /**
   * Lay out every plinth the core lists, once the first frames are drawn. `build` again once the
   * hillside pilot is in (its houses then stand on their own platforms and are left out): only
   * the cells whose walls changed are built again.
   */
  static load(game: Game, scene: THREE.Scene, compile?: (o: THREE.Object3D) => Promise<unknown>) {
    const p = new Plinths();
    p.ready = compile?.(p.samples()) ?? p.ready;
    p.group.name = 'plinths';
    scene.add(p.group);
    void p.build(game);
    return p;
  }

  /** One wall in each material, as the cells' meshes are made (only to compile the program). */
  private samples() {
    const g = new THREE.Group(), d = new Float32Array([0, 0, 2, 0, 0, -0.6, 0, 0, 0, 2, 0, 0, -2.8, 0, 0, 0, 2, 0, 0, -4, 0]);
    for (const m of this.cell(d, [0, W, 2 * W])) g.add(m);
    return g;
  }

  async build(game: Game) {
    const d = (this.d = new Float32Array(game.plinths()));
    const n = Math.floor(d.length / W);
    this.walls = n;
    // (the buildings built by hand stand on their pavement: what is under them ends at their own floor)
    if (heroes.on) {
      // (every wall asks only the few within reach of it)
      const R = 60, near = new Map<string, { x: number; z: number; own: number; pad: number }[]>();
      for (const h of HEROES) {
        const [x, z] = h.at[0], own = heroFloor(h, terrainT), e = { x, z, own, pad: game.pad_at(x, z) };
        if (!Number.isFinite(own)) continue;
        for (let i = -1; i < 2; i++)
          for (let j = -1; j < 2; j++) {
            const k = `${Math.floor(x / R) + i},${Math.floor(z / R) + j}`, l = near.get(k);
            if (l) l.push(e);
            else near.set(k, [e]);
          }
      }
      for (let i = 0, o = 0; i < n; i++, o += W)
        for (const h of near.get(`${Math.floor(d[o] / R)},${Math.floor(d[o + 1] / R)}`) ?? [])
          if (Math.abs(d[o + 4] - h.pad) < 1e-3 && Math.hypot(d[o] - h.x, d[o + 1] - h.z) < R) {
            d[o + 5] = Math.min(-0.05, d[o + 5] + h.pad - h.own);
            d[o + 4] = h.own;
            break;
          }
    }
    const by = new Map<number, number[]>();
    for (let i = 0; i < n; i++) {
      const o = i * W;
      if (SURVEYED.near((d[o] + d[o + 2]) / 2, (d[o + 1] + d[o + 3]) / 2, 0.1)) continue;
      const k = Math.floor((d[o] + d[o + 2]) / 2 / CELL) * 65536 + Math.floor((d[o + 1] + d[o + 3]) / 2 / CELL);
      let l = by.get(k);
      if (!l) by.set(k, (l = []));
      l.push(o);
    }
    const s = (this.s = new Float32Array(game.door_steps())), stepsBy = new Map<number, number[]>();
    this.flights = s.length / F;
    for (let o = 0; o < s.length; o += F) {
      if (SURVEYED.near(s[o], s[o + 1], 0.5)) continue;
      const k = Math.floor(s[o] / CELL) * 65536 + Math.floor(s[o + 1] / CELL);
      const l = stepsBy.get(k);
      if (l) l.push(o);
      else stepsBy.set(k, [o]);
      if (!by.has(k)) by.set(k, []);
    }
    for (const [k, c] of this.cells)
      if (!by.has(k)) {
        this.drop(c);
        this.cells.delete(k);
      }
    for (const [k, offs] of by) {
      const steps = stepsBy.get(k) ?? [];
      let sig = offs.length;
      for (const o of steps) for (let j = 0; j < F; j++) sig = (Math.imul(sig, 31) + Math.round(s[o + j] * 100)) | 0;
      for (const o of offs) for (let j = 0; j < W; j++) sig = (Math.imul(sig, 31) + Math.round(d[o + j] * 100)) | 0;
      const old = this.cells.get(k);
      if (old && old.sig === sig) {
        old.offs = offs;
        old.steps = steps;
        continue;
      }
      if (old) this.drop(old);
      const j = ((k % 65536) + 65536 + 32768) % 65536 - 32768;
      this.cells.set(k, { sig, meshes: [], offs, steps, x: ((k - j) / 65536 + 0.5) * CELL, z: (j + 0.5) * CELL, full: false, done: false });
    }
    await this.ready;
    this.laid = true;
    await this.lay();
  }

  /** Where the player is: cells come and go with the distance. */
  update(x: number, z: number) {
    if (Math.hypot(x - this.at[0], z - this.at[1]) < 60) return;
    this.at = [x, z];
    if (this.laid) void this.lay();
  }

  /** Build what the distance asks for, nearest first, SLICE ms a frame. */
  private async lay() {
    if (this.busy) return;
    this.busy = true;
    for (;;) {
      const t = performance.now();
      let left = false;
      const list = [...this.cells.values()].map((c) => ({ c, r: Math.max(Math.abs(c.x - this.at[0]), Math.abs(c.z - this.at[1])) - CELL / 2 })).sort((p, q) => p.r - q.r);
      this.pending = 0;
      for (const { c, r } of list) {
        if (r > FAR + 200) {
          if (c.done) this.drop(c);
          continue;
        }
        const full = r < NEAR || (c.full && r < NEAR + 150);
        if (r > FAR || (c.done && c.full === full)) continue;
        if (left) {
          this.pending++;
          continue;
        }
        this.drop(c);
        c.meshes = this.cell(this.d, full ? c.offs : c.offs.filter((o) => -this.d[o + 5] - 0.4 > TALL));
        if (full && c.steps.length) c.meshes.push(this.flight(c.steps));
        c.full = full;
        c.done = true;
        for (const m of c.meshes) this.group.add(m);
        left = performance.now() - t > SLICE;
      }
      this.ms += performance.now() - t;
      if (!left) break;
      await new Promise<void>((r) => requestAnimationFrame(() => r()));
    }
    this.busy = false;
  }

  private drop(c: Cell) {
    for (const m of c.meshes) {
      this.group.remove(m);
      if (!this.pools.get(m.material as THREE.Material)?.drop(m)) m.geometry.dispose();
    }
    c.meshes = [];
    c.done = false;
  }

  private readonly pools = new Map<THREE.Material, Pool>();
  /** A cell's walls of one material: in shared buffers, all cells' in one draw (render/pool.ts). */
  private mesh(name: string, mat: THREE.Material, pos: Float32Array, nrm: Float32Array, uv: Float32Array, pad: Float32Array, col: Uint8Array, idx: ArrayLike<number>): THREE.Mesh {
    let pool = this.pools.get(mat);
    if (!pool) this.pools.set(mat, (pool = new Pool({ position: { size: 3, array: 'f32' }, normal: { size: 3, array: 'f32' }, uv: { size: 2, array: 'f32' }, ktaPad: { size: 2, array: 'f32' }, color: { size: 4, array: 'u8', norm: true } }, 1 << 15)));
    let g = pool.put({ position: pos, normal: nrm, uv, ktaPad: pad, color: col }, idx);
    if (!g) {
      g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
      g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      g.setAttribute('ktaPad', new THREE.BufferAttribute(pad, 2));
      g.setAttribute('color', new THREE.BufferAttribute(col, 4, true));
      g.setIndex(pos.length / 3 < 65536 ? new THREE.Uint16BufferAttribute(idx, 1) : new THREE.Uint32BufferAttribute(idx, 1));
      g.computeBoundingSphere();
      dropAfterUpload(g);
    } else {
      const b = new THREE.Box3(), v = new THREE.Vector3();
      for (let i = 0; i < pos.length; i += 3) b.expandByPoint(v.set(pos[i], pos[i + 1], pos[i + 2]));
      const s = (g.boundingSphere = b.getBoundingSphere(new THREE.Sphere()));
      let r = 0;
      for (let i = 0; i < pos.length; i += 3) r = Math.max(r, v.set(pos[i], pos[i + 1], pos[i + 2]).distanceToSquared(s.center));
      s.radius = Math.sqrt(r);
      g.boundingBox = b;
    }
    g.userData.noSplit = true; // lifted by the pad: nothing to bend
    const mesh = new THREE.Mesh(g, mat);
    mesh.name = `plinth-${name}`;
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false;
    const lift = new Float32Array(pad.length / 2);
    for (let i = 0; i < lift.length; i++) lift[i] = pad[i * 2];
    mesh.userData.drawnBox = boxOf(pos, lift); // (walls in front hide it: render/occlusion.ts)
    pool.join(mesh);
    return mesh;
  }

  /** The meshes of one cell's walls (offsets into `d`). */
  private cell(d: Float32Array, offs: number[]): THREE.Mesh[] {
    const parts = { concrete: [] as number[], granite: [] as number[], ivy: [] as number[] }, low: number[] = [];
    for (const o of offs) {
      const tall = -d[o + 5] - 0.4;
      if (tall > LOW_FROM && !d[o + 6] && Math.hypot(d[o + 2] - d[o], d[o + 3] - d[o + 1]) > 1.8) {
        low.push(o);
        continue;
      }
      const h = Math.imul(Math.round(d[o] * 3) ^ Math.imul(Math.round(d[o + 1] * 3), 73856093), 19349663) >>> 0;
      const shops = backAt(d[o], d[o + 1])?.style === 3; // (명동's shop fronts: dressed stone, nothing growing on it)
      (tall > GRANITE_FROM || shops || (tall > 1.2 && h % 5 === 0) ? parts.granite : parts.concrete).push(o);
      if (tall > 1.2 && !shops && (h >>> 4) % 6 === 0 && !heroNear(d[o], d[o + 1], 60)) parts.ivy.push(o);
    }
    const out: THREE.Mesh[] = [];
    const mk = (offs: number[], m: [number, number], mat: THREE.Material, name: string, out0 = 0) => {
      if (!offs.length) return;
      const k = offs.length;
      const pos = new Float32Array(k * 12), nrm = new Float32Array(k * 12), uv = new Float32Array(k * 8), pad = new Float32Array(k * 8);
      const idx = k * 4 < 65536 ? new Uint16Array(k * 6) : new Uint32Array(k * 6);
      offs.forEach((o, q) => {
        const ax = d[o], az = d[o + 1], bx = d[o + 2], bz = d[o + 3], pd = d[o + 4], foot = d[o + 5];
        const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz);
        const nx = dz / len, nz = -dx / len, ex = nx * out0, ez = nz * out0;
        // the wall's frame, as kta_core::mesh's walls: b0 (a, foot), t0 (a, 0), t1 (b, 0), b1 (b, foot)
        pos.set([ax + ex, foot, az + ez, ax + ex, 0, az + ez, bx + ex, 0, bz + ez, bx + ex, foot, bz + ez], q * 12);
        for (let j = 0; j < 4; j++) nrm.set([nx, 0, nz], q * 12 + j * 3);
        const u0 = ((ax * 0.37 + az * 0.61) % 7) / m[0], u1 = u0 + len / m[0];
        uv.set([u0, foot / m[1], u0, 0, u1, 0, u1, foot / m[1]], q * 8);
        for (let j = 0; j < 4; j++) pad.set([pd, PAD_ON], q * 8 + j * 2);
        idx.set([q * 4, q * 4 + 1, q * 4 + 2, q * 4, q * 4 + 2, q * 4 + 3], q * 6);
      });
      out.push(this.mesh(name, mat, pos, nrm, uv, pad, new Uint8Array(k * 16).fill(255), idx));
    };
    mk(parts.concrete, CONC_M, this.mats.concrete, 'concrete');
    mk(parts.granite, GRAN_M, this.mats.granite, 'granite');
    mk(parts.ivy, HILL_TEX_M.ivy, this.mats.ivy, 'ivy', 0.06);
    this.lower(d, low, out);
    return out;
  }

  /** The steps up to entrance halls: a landing and treads the hall's width, closed at the sides. */
  private flight(offs: number[]): THREE.Mesh {
    const s = this.s, pos: number[] = [], nrm: number[] = [], uv: number[] = [], pad: number[] = [], col: number[] = [], idx: number[] = [];
    for (const o of offs) {
      const x = s[o], z = s[o + 1], nx = s[o + 2], nz = s[o + 3], h = s[o + 4], pd = s[o + 5], n = s[o + 6], foot = s[o + 7];
      // a quad by its corners (across, up, out), its normal and where its texture runs (m)
      const quad = (c: [number, number, number][], nn: [number, number, number], shade: number, t: (q: [number, number, number]) => [number, number]) => {
        const k = pos.length / 3;
        for (const q of c) {
          pos.push(x + nz * q[0] + nx * q[2], q[1], z - nx * q[0] + nz * q[2]);
          nrm.push(nz * nn[0] + nx * nn[2], nn[1], -nx * nn[0] + nz * nn[2]);
          const [u, v] = t(q);
          uv.push(u / CONC_M[0], v / CONC_M[1]);
          pad.push(pd, PAD_ON);
          col.push(shade, shade, Math.round(shade * 0.98), 255);
        }
        idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
      };
      let out = LANDING;
      quad([[-h, 0, 0], [-h, 0, out], [h, 0, out], [h, 0, 0]], [0, 1, 0], 255, (q) => [q[0], q[2]]);
      for (const e of [-h, h]) this.side(quad, e, 0, out, 0, foot);
      for (let i = 0; i < n; i++) {
        const y = -i * RISE, y1 = y - RISE, o1 = out + RUN;
        quad([[-h, y, out], [-h, y1, out], [h, y1, out], [h, y, out]], [0, 0, 1], 205, (q) => [q[0], 0.3 + (q[1] + i * RISE)]);
        quad([[-h, y1, out], [-h, y1, o1], [h, y1, o1], [h, y1, out]], [0, 1, 0], 255, (q) => [q[0], 0.3 + q[2] - out]);
        for (const e of [-h, h]) this.side(quad, e, out, o1, y1, foot);
        out = o1;
      }
      // (the last tread's edge, down into the ground)
      quad([[-h, -n * RISE, out], [-h, foot, out], [h, foot, out], [h, -n * RISE, out]], [0, 0, 1], 205, (q) => [q[0], q[1]]);
    }
    return this.mesh('steps', this.mats.steps, new Float32Array(pos), new Float32Array(nrm), new Float32Array(uv), new Float32Array(pad), new Uint8Array(col), idx);
  }

  /** The closed side of a landing or tread, `e` across, from `a` to `b` out, `y` down to `foot`. */
  private side(quad: (c: [number, number, number][], n: [number, number, number], shade: number, t: (q: [number, number, number]) => [number, number]) => void, e: number, a: number, b: number, y: number, foot: number) {
    const c: [number, number, number][] = [[e, y, a], [e, foot, a], [e, foot, b], [e, y, b]];
    quad(e > 0 ? c.reverse() : c, [Math.sign(e), 0, 0], 225, (q) => [q[2], q[1]]);
  }

  /** Walls a storey or more tall: rows of bays on the building's level floor lines. The shop front
   * stands on the pavement of its own bay (the signs hang from there too: terrain.ts wallBase),
   * up to the floor line over it when that fits, else with plain wall between; where the ground has
   * come up to within a storey of the pad, plain wall. */
  private lower(d: Float32Array, offs: number[], out: THREE.Mesh[]) {
    if (!offs.length) return;
    const pos: number[] = [], nrm: number[] = [], uv: number[] = [], pad: number[] = [], col: number[] = [], idx: number[] = [];
    for (const o of offs) {
      const ax = d[o], az = d[o + 1], bx = d[o + 2], bz = d[o + 3], pd = d[o + 4], foot = d[o + 5];
      const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz), nx = dz / len, nz = -dx / len;
      const base = foot + 0.4, rows = Math.max(1, Math.round(-base / 3.4)), rh = -base / rows;
      const bays = Math.max(1, Math.round(len / LOW_M));
      // one shade a building: they share its pad
      const tint = LOW_TINT[(Math.imul(Math.round(pd * 1000), 2654435761 | 0) >>> 0) % LOW_TINT.length];
      const quad = (u0: number, u1: number, y0: number, y1: number, v0: number, v1: number) => {
        const k = pos.length / 3, x0 = ax + (dx * u0) / bays, z0 = az + (dz * u0) / bays, x1 = ax + (dx * u1) / bays, z1 = az + (dz * u1) / bays;
        pos.push(x0, y0, z0, x0, y1, z0, x1, y1, z1, x1, y0, z1);
        for (let j = 0; j < 4; j++) nrm.push(nx, 0, nz), pad.push(pd, PAD_ON), col.push(...tint.map((c) => Math.round(c * 255)), 255);
        uv.push(u0, v0, u0, v1, u1, v1, u1, v0);
        idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
      };
      // (runs of bays alike are one quad a storey)
      let from = 0, last: [number, number, number, boolean] | null = null;
      const flush = (to: number) => {
        if (!last || to === from) return;
        const [g, top, line, front] = last;
        quad(from, to, foot, g, 0.002, 0.01); // the front's own foot stretched down into the ground
        if (front) quad(from, to, g, top, 0.002, 0.498);
        if (line - (front ? top : g) > 0.01) quad(from, to, front ? top : g, line, 0.9, 0.998); // plain wall
        for (let q = Math.round((line - base) / rh); q < rows; q++) quad(from, to, base + q * rh, base + (q + 1) * rh, 0.502, 0.998);
      };
      for (let i = 0; i < bays; i++) {
        // the ground at the bay (to 5 cm), in the building's frame
        const t = terrainT(ax + (dx * (i + 0.5)) / bays, az + (dz * (i + 0.5)) / bays) - pd;
        const g = Math.min(0, Math.max(base, Math.round(t * 20) / 20)), front = -g > LOW_FROM - 0.2;
        let q = Math.min(rows, Math.max(1, Math.round((g + 3.3 - base) / rh)));
        let top = base + q * rh;
        if (top - g < 2.6 || top - g > 4.2) {
          top = Math.min(0, g + 3.3);
          q = Math.min(rows, Math.ceil((top - base) / rh - 1e-3));
        }
        const now: [number, number, number, boolean] = front ? [g, top, base + q * rh, true] : [g, g, 0, false];
        if (last && now.every((v, j) => v === last![j])) continue;
        flush(i);
        from = i;
        last = now;
      }
      flush(bays);
    }
    out.push(this.mesh('storeys', this.mats.storeys, new Float32Array(pos), new Float32Array(nrm), new Float32Array(uv), new Float32Array(pad), new Uint8Array(col), idx));
  }

  stats() {
    return { walls: this.walls, flights: this.flights, cells: this.cells.size, meshes: this.group.children.length, pending: this.pending, ms: Math.round(this.ms) };
  }
}
