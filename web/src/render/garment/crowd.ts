// The crowd's clothes (2026-12-10), from the same table as the protagonist's (play/clothes.ts).
//
// Every crowd body (a people model variant) gets one wardrobe mesh holding eight pieces cut from
// its own body (shell.ts): trousers, a long-sleeved top, a short jacket (padding, quilted vest,
// fleece), a long padded coat, a wool coat, an apron, a cap, a beanie. It is drawn as children of
// the body's near meshes (LOD 0 and 1: the same instances, one more draw call each) and each
// person's aWear picks which pieces are on and the colourway of each, a column of one shared
// cloth atlas (every look of a shape has its own tile, drawn like the protagonist's textures).
// Further off (LOD 2, and every LOD on the low tier) there is no cloth mesh: the covered body is
// painted in the piece's colour (humans.ts uWearPal). The picks are seeded per person, so the
// same pedestrian is dressed the same each time they are seen, by build, age group and role
// (clerks wear aprons, police officers nothing over their vest) and by the hour: suits and coats
// at commuting hours, students' long padding, beanies and caps out at night.
//
// Built after the start, one body at a time in idle moments: nothing of it is in the first frame.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CLOTH_U, type People, type HumanLayer } from '../humans';
import { Q } from '../../settings';
import { CLOTHES, CROWD_SHAPES, type Cloth, type CrowdShape } from '../../play/clothes';
import { Body } from './body';
import { fields, shellPiece, partPieces, metrics, type Fields, type Piece } from './shell';
import { paintCloth, details } from './clothTex';
import { clothMaterial, clothDepth } from './material';
import { pieceGeometry, bodyCover, attach, at } from './assemble';

const COLS = 8;
const ROWS = CROWD_SHAPES.length; // 8
/** The looks of each shape (atlas columns), in table order. */
const LOOKS: Record<CrowdShape, Cloth[]> = Object.fromEntries(CROWD_SHAPES.map((s) => [s, Object.values(CLOTHES).filter((c) => c.crowd === s).slice(0, COLS)])) as Record<CrowdShape, Cloth[]>;
const SLOT: Record<CrowdShape, number> = Object.fromEntries(CROWD_SHAPES.map((s, i) => [s, i])) as Record<CrowdShape, number>;

/** Rough lightness (0..1) of a '#rrggbb' colour. */
const lum = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return (0.3 * ((n >> 16) & 255) + 0.59 * ((n >> 8) & 255) + 0.11 * (n & 255)) / 255;
};

const hash = (a: number, b: number) => {
  let h = Math.imul((a * 1e6) | 0, 2654435761) ^ Math.imul(b + 1, 2246822519);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
};

// Work in slices of a few milliseconds between frames (a task boundary lets the frame in).
let sliceT = 0;
const idle = async () => {
  const now = performance.now();
  if (now - sliceT < 6) return;
  await new Promise<void>((r) => setTimeout(r, 0));
  sliceT = performance.now();
};

interface Dressed {
  shapes: Set<CrowdShape>;
}

export interface CrowdCtx {
  hour(): number;
}

export class CrowdWardrobe {
  private atlas: THREE.CanvasTexture | null = null;
  private bump: THREE.CanvasTexture | null = null;
  private ready = new Map<number, Dressed>();
  private memo = new Map<number, readonly [number, number, number] | null>();
  private stopped = false;
  private skirts = 0;

  constructor(private people: People, private renderer: THREE.WebGLRenderer, private scene: THREE.Scene, private camera: THREE.Camera, private ctx: CrowdCtx) {}

  /** Build everything, a little at a time. */
  async start() {
    const t0 = performance.now();
    this.palette();
    await this.paintAtlas();
    this.ms.atlas = Math.round(performance.now() - t0);
    const layers = this.people.crowdLayers;
    for (let k = 0; k < layers.length && !this.stopped; k++) {
      const layer = layers[k];
      while (!layer.kind.ready) await new Promise((r) => setTimeout(r, 500));
      await idle();
      try {
        const t1 = performance.now();
        const d = await this.dressKind(layer);
        this.ms.bodies.push(Math.round(performance.now() - t1));
        if (d) this.ready.set(k, d);
      } catch (e) {
        console.warn('[clothes] crowd body', layer.kind.variant, e);
      }
      // Picks change once a body has its wardrobe.
      this.memo.clear();
      this.people.resetWear();
      if (k === 0) this.people.wearFn = (kind, seed, role) => this.pick(kind, seed, role);
    }
    this.ms.total = Math.round(performance.now() - t0);
  }

  /** Debug timings (ms, wall clock with the game running): atlas, each body, all. */
  readonly ms = { atlas: 0, bodies: [] as number[], total: 0 };

  stop() {
    this.stopped = true;
  }

  /** The far-off colours: one per look, by shape (row) and column. */
  private palette() {
    const tex = CLOTH_U.uWearPal.value as THREE.DataTexture;
    const d = tex.image.data as Uint8Array;
    CROWD_SHAPES.forEach((s, r) =>
      LOOKS[s].forEach((c, i) => {
        const n = parseInt(c.col.slice(1), 16);
        const o = (r * 16 + i) * 4;
        d[o] = Math.max(2, (n >> 16) & 255);
        d[o + 1] = Math.max(2, (n >> 8) & 255);
        d[o + 2] = Math.max(2, n & 255);
        d[o + 3] = 255;
      }),
    );
    tex.needsUpdate = true;
  }

  /** The shared atlas: a tile per look (columns) and shape (rows), drawn in idle moments. */
  private async paintAtlas() {
    const T = Q.minLod >= 1 ? 128 : 256;
    const W = T * COLS, H = T * ROWS;
    const cv = document.createElement('canvas');
    cv.width = W;
    cv.height = H;
    const hv = document.createElement('canvas');
    hv.width = W;
    hv.height = H;
    const g = cv.getContext('2d')!, gh = hv.getContext('2d')!;
    // Measures from an adult body (the hero's proportions are close to the crowd's adults).
    const ref = new Body(this.people.heroLayer.kind, 2);
    for (let r = 0; r < ROWS; r++) {
      const looks = LOOKS[CROWD_SHAPES[r]];
      for (let i = 0; i < looks.length; i++) {
        await idle();
        const c = looks[i], m = metrics(ref, c);
        const ci = g.createImageData(T, T), hi = gh.createImageData(T, T);
        paintCloth(c, m, ci.data, hi.data, T, 0, 0, T, T);
        const ox = i * T, oy = H - (r + 1) * T;
        g.putImageData(ci, ox, oy);
        gh.putImageData(hi, ox, oy);
        g.save();
        g.beginPath();
        g.rect(ox, oy, T, T);
        g.clip();
        details(c, m, g, ox, oy, T, T);
        g.restore();
      }
    }
    this.atlas = new THREE.CanvasTexture(cv);
    this.atlas.colorSpace = THREE.SRGBColorSpace;
    this.atlas.anisotropy = 4;
    this.bump = new THREE.CanvasTexture(hv);
  }

  /** Which pieces this body can take (no trousers over a skirt, no coat over a padded coat). */
  private shapesFor(layer: HumanLayer, body: Body): CrowdShape[] {
    const v = layer.kind.variant, child = layer.kind.style === 'child';
    const bulky = /padding|coat/.test(v);
    // A skirt: cloth between the legs well below the crotch (mid-thigh to above the knee).
    let between = 0;
    for (let i = 0; i < body.nw; i++) {
      const x = body.pos[i * 3], y = body.pos[i * 3 + 1];
      if (Math.abs(x) < 0.018 && y < body.hipY - 0.22 && y > body.kneeY + 0.06) between++;
    }
    const skirt = between > 4;
    this.skirts += skirt ? 1 : 0;
    const out: CrowdShape[] = [];
    for (const s of CROWD_SHAPES) {
      if (s === 'pants' && skirt) continue;
      if ((s === 'top' || s === 'jacket' || s === 'longpad' || s === 'coat') && bulky) continue;
      if ((s === 'coat' || s === 'apron') && child) continue;
      out.push(s);
    }
    return out;
  }

  private async dressKind(layer: HumanLayer): Promise<Dressed | null> {
    const kind = layer.kind;
    const lodS = Math.min(1, kind.lods.length - 1);
    const body = new Body(kind, lodS);
    const shapes = this.shapesFor(layer, body);
    if (!shapes.length || !this.atlas) return null;
    const fl: (Fields | null)[] = new Array(ROWS).fill(null);
    const pieces: Piece[][] = new Array(ROWS).fill(null).map(() => []);
    for (const s of shapes) {
      await idle();
      const c = LOOKS[s][0];
      const f = fields(body, c);
      fl[SLOT[s]] = f;
      const sp = shellPiece(body, c, f, 0.02);
      if (sp) pieces[SLOT[s]].push(sp);
      pieces[SLOT[s]].push(...partPieces(body, c));
    }
    await idle();
    // One geometry: every piece, its slot in the bone attribute; covered by the slots over it.
    const geos: THREE.BufferGeometry[] = [];
    for (let i = 0; i < ROWS; i++) {
      if (!pieces[i].length) continue;
      const over = fl.map((f, j) => (j > i ? f : null));
      geos.push(
        pieceGeometry(
          pieces[i],
          i,
          (a, b, t, out) => {
            for (let j = 0; j < 8; j++) out[j] = over[j] ? at(over[j]!.hide, a, b, t) : -1;
          },
          (u, v) => [Math.min(0.999, Math.max(0, u)), (i + v) / ROWS],
        ),
      );
    }
    if (!geos.length) return null;
    const geo = mergeGeometries(geos)!;
    for (const g of geos) g.dispose();
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 1.3);
    const mat = clothMaterial(kind, this.atlas, this.bump!, 0.92, COLS, 1.2);
    const depth = clothDepth(kind);
    // The body's cover on every LOD (each LOD has its own vertices).
    for (let l = 0; l < layer.meshes.length; l++) {
      await idle();
      const b = l === lodS ? body : new Body(kind, l);
      const f8: (Float32Array | null)[] = new Array(8).fill(null);
      for (const s of shapes) f8[SLOT[s]] = l === lodS ? fl[SLOT[s]]!.hide : fields(b, LOOKS[s][0]).hide;
      const cov = bodyCover(b, f8, null);
      const g = layer.meshes[l].geometry;
      g.setAttribute('aCov', cov.c1);
      g.setAttribute('aCov2', cov.c2);
    }
    // Cloth meshes with the near LODs (not on the low tier: colour only there).
    const near = Q.minLod >= 2 ? [] : [0, 1].filter((l) => l < layer.meshes.length && l >= Q.minLod);
    near.forEach((l, i) => {
      let g = geo;
      if (i > 0) {
        g = new THREE.BufferGeometry();
        for (const k of ['position', 'normal', 'uv', 'aBones', 'aWeights', 'aCov', 'aCov2']) g.setAttribute(k, geo.getAttribute(k));
        g.setIndex(geo.getIndex());
        g.boundingSphere = geo.boundingSphere;
      }
      const m = attach(layer.meshes[l], g, mat, depth);
      layer.cloth[l] = [m];
    });
    if (near.length) {
      try {
        await this.renderer.compileAsync(layer.meshes[near[0]], this.camera, this.scene);
      } catch {
        /* compiled on first draw instead */
      }
    }
    return { shapes: new Set(shapes) };
  }

  /** What a person wears: slot mask and colourway picks (4 bits per slot). */
  pick(kind: number, seed: number, role?: string): readonly [number, number, number] | null {
    const d = this.ready.get(kind);
    if (!d) return null;
    const key = kind * 1e7 + Math.floor((seed % 1) * 1e6) + (role === 'clerk' ? 0.5 : 0);
    const hit = this.memo.get(key);
    if (hit !== undefined) return hit;
    const info = this.people.kindInfo(kind);
    const sex = info?.sex ?? 'm', style = info?.style ?? 'adult';
    const age = style === 'child' ? 'child' : style === 'young' ? 'young' : style === 'old' ? 'old' : 'adult';
    const h = this.ctx.hour();
    const commute = (h >= 7 && h < 10) || (h >= 17 && h < 20);
    const night = h >= 20 || h < 5;
    const R = (k: number) => hash(seed, kind * 31 + k);
    const office = age === 'adult' && R(1) < (commute ? 0.55 : 0.3);
    const student = age === 'young' || age === 'child';
    const has = (s: CrowdShape) => d.shapes.has(s);
    const on: CrowdShape[] = [];
    if (role === 'clerk') {
      if (has('apron') && R(2) < 0.75) on.push('apron');
      if (has('top') && R(3) < 0.5) on.push('top');
    } else {
      // Winter street (the game's season): most people in an outer layer.
      const outerP = age === 'old' ? 0.8 : student ? 0.78 : 0.7;
      if (R(4) < outerP) {
        const wLong = student ? 0.5 : age === 'old' ? 0.4 : 0.28;
        const wCoat = office ? 0.45 : age === 'old' ? 0.2 : age === 'adult' ? 0.18 : 0.04;
        const wJacket = 0.32;
        const opts: [CrowdShape, number][] = ([['longpad', wLong], ['coat', wCoat], ['jacket', wJacket]] as [CrowdShape, number][]).filter(([s]) => has(s));
        const tot = opts.reduce((a, [, w]) => a + w, 0);
        let r = R(5) * tot;
        for (const [s, w] of opts) {
          if ((r -= w) <= 0) {
            on.push(s);
            break;
          }
        }
      }
      const outer = on.find((s) => s === 'longpad' || s === 'coat' || s === 'jacket');
      if (has('top') && R(6) < (outer && outer !== 'jacket' ? 0.15 : 0.55)) on.push('top');
      if (has('pants') && R(7) < (office ? 0.7 : 0.5)) on.push('pants');
      const hatP = (night ? 0.3 : 0.16) + (age === 'old' && sex === 'm' ? 0.15 : 0);
      if (R(8) < hatP) {
        const beanie = student || night ? R(9) < 0.65 : R(9) < 0.35;
        const s: CrowdShape = beanie ? 'beanie' : 'cap';
        if (has(s)) on.push(s);
      }
    }
    if (!on.length) {
      this.memo.set(key, null);
      return null;
    }
    let mask = 0, p1 = 0, p2 = 0;
    for (const s of on) {
      const i = SLOT[s];
      mask |= 1 << i;
      // A look that suits the person (tags), else any.
      const looks = LOOKS[s];
      const fit = looks.map((c, j) => [c, j] as const).filter(([c]) => !c.tags || c.tags.includes(age === 'child' ? 'young' : age) || c.tags.includes(role ?? '') || (office && c.tags.includes('office')));
      const sexFit = fit.filter(([c]) => !c.tags || !(c.tags.includes('m') || c.tags.includes('f')) || c.tags.includes(sex));
      const pool = sexFit.length ? sexFit : fit.length ? fit : looks.map((c, j) => [c, j] as const);
      // A winter street is mostly dark (black, charcoal, navy: about 60% in street photos of Hongdae
      // and Myeongdong, clothes-ref.md part 2 F), light and coloured pieces dotted in.
      const wt = pool.map(([c]) => (lum(c.col) < 0.2 ? 3 : 1));
      let r = R(20 + i) * wt.reduce((a, b) => a + b, 0), j = pool[pool.length - 1][1];
      for (let q = 0; q < pool.length; q++)
        if ((r -= wt[q]) <= 0) {
          j = pool[q][1];
          break;
        }
      if (i < 4) p1 += j * 16 ** i;
      else p2 += j * 16 ** (i - 4);
    }
    const r = [mask, p1, p2] as const;
    this.memo.set(key, r);
    return r;
  }

  /** Debug: which looks are worn by how many of the people drawn, and which bodies are dressed. */
  stats() {
    const shapes: Record<string, number> = {};
    let people = 0, bare = 0;
    for (const r of this.memo.values()) {
      people++;
      if (!r) {
        bare++;
        continue;
      }
      CROWD_SHAPES.forEach((s, i) => {
        if (r[0] & (1 << i)) shapes[s] = (shapes[s] ?? 0) + 1;
      });
    }
    return { bodies: this.ready.size, of: this.people.crowdLayers.length, atlas: !!this.atlas, skirts: this.skirts, people, bare, shapes, ms: this.ms };
  }
}

/** Start dressing the crowd (main.ts calls this once the crowd's textures are in). */
export function dressCrowd(people: People, renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera, ctx: CrowdCtx): CrowdWardrobe {
  const w = new CrowdWardrobe(people, renderer, scene, camera, ctx);
  w.start().catch((e) => console.warn('[clothes] crowd', e));
  return w;
}
