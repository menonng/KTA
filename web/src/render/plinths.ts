// Plinths (기초 받침) under buildings on sloping ground. A building is lifted by one height, its pad
// (render/terrain.ts padOf, kta_core::terrain::Terrain::pad): the lowest T under its corners, but
// no more than PAD_SINK below the highest, so that on steep ground its uphill side sinks no deeper
// than a half-sunk ground floor (반지하) and its downhill side stands clear of the land. The core
// lists every wall whose ground falls below the pad (`Game.plinths`); each gets a wall from the
// building's foot down into the ground, lifted by the same pad (no seam with the facade above).
//
// Two faces, chosen by how tall the plinth is and a hash of the wall, after what Seoul's hillside
// blocks stand on (looked at only, street photographs of 북아현동·아현동·충현동):
//   concrete  cast-in-place foundation concrete: grey, form-panel joints, tie holes, damp streaks
//             at the foot (low plinths, most of them)
//   granite   rough-faced grey granite blocks in courses (견치석 쌓기 look; taller plinths)
// Both are painted on canvases the first time they are drawn (bmtex.ts lazyCanvasTexture).
import * as THREE from 'three';
import type { Game } from '../wasm/kta_wasm.js';
import { lazyCanvasTexture } from './bmtex';
import { dropAfterUpload } from './lean';
import { PAD_ON } from './terrain';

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

function tex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const t = lazyCanvasTexture(w, h, draw);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** Plinths taller than this (m, the most of a wall) are faced in granite, a hash of the rest too. */
const GRANITE_FROM = 2.2;

/** Side of the map cells the plinths are cut into (m): one pair of meshes each, built a few per frame. */
const CELL = 512;
/** Main-thread time for building cells per frame (ms). */
const SLICE = 6;

type Cell = { sig: number; meshes: THREE.Mesh[] };

export class Plinths {
  group = new THREE.Group();
  walls = 0;
  ms = 0;
  private cells = new Map<number, Cell>();
  private gen = 0;
  private pending = 0;
  private mats?: { concrete: THREE.Material; granite: THREE.Material };

  /**
   * Lay out every plinth the core lists, once the first frames are drawn. `build` again once the
   * hillside pilot is in (its houses then stand on their own platforms and are left out): only
   * the cells whose walls changed are built again.
   */
  static load(game: Game, scene: THREE.Scene) {
    const p = new Plinths();
    p.group.name = 'plinths';
    scene.add(p.group);
    void p.build(game);
    return p;
  }

  async build(game: Game) {
    const gen = ++this.gen;
    let t = performance.now();
    const d = game.plinths();
    const n = Math.floor(d.length / 6);
    this.walls = n;
    const by = new Map<number, number[]>();
    for (let i = 0; i < n; i++) {
      const o = i * 6;
      const k = Math.floor((d[o] + d[o + 2]) / 2 / CELL) * 65536 + Math.floor((d[o + 1] + d[o + 3]) / 2 / CELL);
      let l = by.get(k);
      if (!l) by.set(k, (l = []));
      l.push(o);
    }
    for (const [k, c] of this.cells)
      if (!by.has(k)) {
        this.drop(c);
        this.cells.delete(k);
      }
    const todo: [number, number[], number][] = [];
    for (const [k, offs] of by) {
      let sig = offs.length;
      for (const o of offs) for (let j = 0; j < 6; j++) sig = (Math.imul(sig, 31) + Math.round(d[o + j] * 100)) | 0;
      if (this.cells.get(k)?.sig !== sig) todo.push([k, offs, sig]);
    }
    this.pending = todo.length;
    for (const [k, offs, sig] of todo) {
      if (gen !== this.gen) return;
      const old = this.cells.get(k);
      if (old) this.drop(old);
      const meshes = this.cell(d, offs);
      for (const m of meshes) this.group.add(m);
      this.cells.set(k, { sig, meshes });
      this.pending--;
      if (performance.now() - t > SLICE) {
        this.ms += performance.now() - t;
        await new Promise<void>((r) => requestAnimationFrame(() => r()));
        t = performance.now();
      }
    }
    this.ms += performance.now() - t;
  }

  private drop(c: Cell) {
    for (const m of c.meshes) {
      this.group.remove(m);
      m.geometry.dispose();
    }
  }

  /** The meshes of one cell's walls (offsets into `d`). */
  private cell(d: Float32Array, offs: number[]): THREE.Mesh[] {
    this.mats ??= {
      concrete: new THREE.MeshStandardMaterial({ map: tex(512, 256, concrete), roughness: 0.93, metalness: 0 }),
      granite: new THREE.MeshStandardMaterial({ map: tex(512, 307, granite), roughness: 0.93, metalness: 0 }),
    };
    const parts = { concrete: [] as number[], granite: [] as number[] };
    for (const o of offs) {
      const tall = -d[o + 5] - 0.4;
      const h = Math.imul(Math.round(d[o] * 3) ^ Math.imul(Math.round(d[o + 1] * 3), 73856093), 19349663) >>> 0;
      (tall > GRANITE_FROM || (tall > 1.2 && h % 5 === 0) ? parts.granite : parts.concrete).push(o);
    }
    const out: THREE.Mesh[] = [];
    const mk = (offs: number[], m: [number, number], mat: THREE.Material, name: string) => {
      if (!offs.length) return;
      const k = offs.length;
      const pos = new Float32Array(k * 12), nrm = new Float32Array(k * 12), uv = new Float32Array(k * 8), pad = new Float32Array(k * 8);
      const idx = k * 4 < 65536 ? new Uint16Array(k * 6) : new Uint32Array(k * 6);
      offs.forEach((o, q) => {
        const ax = d[o], az = d[o + 1], bx = d[o + 2], bz = d[o + 3], pd = d[o + 4], foot = d[o + 5];
        const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz);
        const nx = dz / len, nz = -dx / len;
        // the wall's frame, as kta_core::mesh's walls: b0 (a, foot), t0 (a, 0), t1 (b, 0), b1 (b, foot)
        pos.set([ax, foot, az, ax, 0, az, bx, 0, bz, bx, foot, bz], q * 12);
        for (let j = 0; j < 4; j++) nrm.set([nx, 0, nz], q * 12 + j * 3);
        const u0 = ((ax * 0.37 + az * 0.61) % 7) / m[0], u1 = u0 + len / m[0];
        uv.set([u0, foot / m[1], u0, 0, u1, 0, u1, foot / m[1]], q * 8);
        for (let j = 0; j < 4; j++) pad.set([pd, PAD_ON], q * 8 + j * 2);
        idx.set([q * 4, q * 4 + 1, q * 4 + 2, q * 4, q * 4 + 2, q * 4 + 3], q * 6);
      });
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
      g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      g.setAttribute('ktaPad', new THREE.BufferAttribute(pad, 2));
      g.setIndex(new THREE.BufferAttribute(idx, 1));
      g.computeBoundingSphere();
      g.userData.noSplit = true; // lifted by the pad: nothing to bend
      dropAfterUpload(g);
      const mesh = new THREE.Mesh(g, mat);
      mesh.name = `plinth-${name}`;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.matrixAutoUpdate = false;
      out.push(mesh);
    };
    mk(parts.concrete, CONC_M, this.mats.concrete, 'concrete');
    mk(parts.granite, GRAN_M, this.mats.granite, 'granite');
    return out;
  }

  stats() {
    return { walls: this.walls, cells: this.cells.size, meshes: this.group.children.length, pending: this.pending, ms: Math.round(this.ms) };
  }
}
