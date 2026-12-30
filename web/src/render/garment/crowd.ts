// The crowd's clothes (2026-12-10; by season and weather 2026-12-11), from the same table as the
// protagonist's (play/clothes.ts).
//
// Every crowd body (a people model variant) gets one wardrobe mesh holding eight pieces cut from
// its own body (shell.ts), the eight of one of two wardrobes (clothes.ts CROWD_SETS):
//   cold   trousers, a long-sleeved top, a short jacket (padding, quilted vest), a long padded
//          coat, a wool coat, an apron, a scarf, a beanie
//   warm   trousers, shorts, a tee, a long-sleeved shirt, a light jacket (denim, windbreaker,
//          cardigan, blazer), an apron, a cap, a trench coat
// It is drawn as children of the body's near meshes (LOD 0 and 1: the same instances, one more
// draw call each) and each person's aWear picks which pieces are on and the colourway of each, a
// column of one shared cloth atlas (cold looks in columns 0-7, warm in 8-15; every look of a
// shape has its own tile, drawn like the protagonist's textures). Further off (LOD 2, and every
// LOD on the low tier) there is no cloth mesh: the covered body is painted in the piece's colour
// (humans.ts uWearPal). Under shorts and below a tee's sleeves the model's own trousers and sleeves
// are painted as skin (shell.ts crowdBare, wear bits 8 and 9).
//
// What a person wears is seeded per person (the same pedestrian dressed the same each time at the
// same weather) by build, age group and role (clerks wear aprons, police officers nothing over
// their vest), by the hour (suits and coats at commuting hours, beanies at night) and by the
// temperature they feel (sim/weatherlife.ts `Dress`, plus a few degrees of their own: some feel
// the cold more than others, the elderly most). The wardrobe follows the season and is rebuilt a
// body at a time in idle moments when it turns (twice a year); people in view keep their clothes
// until they are out of sight when the temperature moves.
//
// Built after the start, one body at a time in idle moments: nothing of it is in the first frame.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CLOTH_U, type People, type HumanLayer, COOL, WARM_BODY } from '../humans';
import { Q } from '../../settings';
import { CLOTHES, CROWD_SETS, type Cloth, type CrowdShape, type WearSet } from '../../play/clothes';
import { Body } from './body';
import { fields, shellPiece, partPieces, metrics, crowdBare, type Fields, type Piece } from './shell';
import { coverAt, lofted, loftPieces } from './loft';
import { paintCloth, details } from './clothTex';
import { clothMaterial, clothDepth } from './material';
import { pieceGeometry, bodyCover, attach, at } from './assemble';

/** Atlas columns: the cold wardrobe's looks in 0-7, the warm one's in 8-15. */
const COLS = 16;
const ROWS = 8;
const SETS: readonly WearSet[] = ['cold', 'warm'];
/** (the hanbok visitors' looks have an atlas of their own, painted when somebody comes to the palace) */
const COL0: Record<WearSet, number> = { cold: 0, warm: 8, hanbok: 0 };
const HAN_COLS = 8, HAN_T = 160;
/** The looks of each shape in each wardrobe (atlas columns), in table order; the first is the cut. */
const LOOKS: Record<WearSet, Partial<Record<CrowdShape, Cloth[]>>> = { cold: {}, warm: {}, hanbok: {} };
for (const set of [...SETS, 'hanbok'] as WearSet[])
  for (const s of CROWD_SETS[set]) LOOKS[set][s] = Object.values(CLOTHES).filter((c) => c.crowd === s && (!c.wear || c.wear.includes(set))).slice(0, 8);
const looksOf = (set: WearSet, s: CrowdShape) => LOOKS[set][s] ?? [];
/** Slot of a shape in a wardrobe. */
const slotOf = (set: WearSet, s: CrowdShape) => CROWD_SETS[set].indexOf(s);

/** Wear mask bits past the eight slots: bare legs (shorts) and bare arms (a tee alone). */
const BARE_LEGS = 1 << 8, BARE_ARMS = 1 << 9;
/** With BARE_LEGS: dark tights on the legs under a skirt. */
const TIGHTS = 1 << 10;
/** Gloves in the cold (the hands painted, no mesh). */
const GLOVES = 1 << 11;

/** Rough lightness (0..1) of a '#rrggbb' colour. */
const lum = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return (0.3 * ((n >> 16) & 255) + 0.59 * ((n >> 8) & 255) + 0.11 * (n & 255)) / 255;
};
const sstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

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
const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

interface Dressed {
  set: WearSet;
  /** Shape in each slot this body can wear (null: not this body). */
  slots: (CrowdShape | null)[];
}

export interface CrowdCtx {
  hour(): number;
  /** The wardrobe of the season and the temperature people feel (sim/weatherlife.ts); winter at 4 °C when absent. */
  dress?(): { set: WearSet; temp: number };
  /** Somebody is at the palace, or near it: hanbok visitors are wanted. */
  palace?(): boolean;
  /** Only these bodies (a tool's page of a few people). */
  only?: readonly string[];
}

interface Atlas {
  cv: HTMLCanvasElement | null;
  hv: HTMLCanvasElement | null;
  atlas: THREE.CanvasTexture | null;
  bump: THREE.CanvasTexture | null;
}

export class CrowdWardrobe {
  private day: Atlas = { cv: null, hv: null, atlas: null, bump: null };
  private han: Atlas = { cv: null, hv: null, atlas: null, bump: null };
  private painted = new Set<WearSet>();
  /** An adult body the textures are drawn to. */
  private ref?: Body;
  private ready = new Map<number, Dressed>();
  private memo = new Map<string, readonly [number, number, number] | null>();
  private stopped = false;
  private skirtOf = new Map<number, boolean>();
  private tBucket = NaN;
  /** Wardrobe rebuilds done after the first dressing (the season turned). */
  private rebuilt = 0;

  constructor(private people: People, private renderer: THREE.WebGLRenderer, private scene: THREE.Scene, private camera: THREE.Camera, private ctx: CrowdCtx) {}

  private dress() {
    return this.ctx.dress?.() ?? { set: 'cold' as WearSet, temp: 4 };
  }

  /** Build everything, a little at a time, then follow the season. */
  async start() {
    const t0 = performance.now();
    this.palette();
    const set0 = this.dress().set;
    await this.paintAtlas(set0);
    this.ms.atlas = Math.round(performance.now() - t0);
    const layers = this.people.crowdLayers;
    this.people.wornOver = (mask) => this.over(mask);
    // On a cool day the bodies made in summer clothes first: they wait for it (humans.ts waitWarm).
    const last = (k: number) => (this.dress().temp < COOL && WARM_BODY.test(layers[k].kind.variant) ? 1 : 0);
    for (const k of layers.map((_, k) => k).sort((a, b) => last(a) - last(b) || a - b)) {
      if (this.stopped) break;
      const layer = layers[k];
      if (this.ctx.only && !this.ctx.only.includes(layer.kind.variant)) continue;
      while (!layer.kind.ready) await sleep(500);
      await idle();
      try {
        const t1 = performance.now();
        const d = await this.dressKind(layer, set0);
        this.ms.bodies.push(Math.round(performance.now() - t1));
        if (d) this.ready.set(k, d);
        (this.people.dressed ??= new Set()).add(k);
      } catch (e) {
        console.warn('[clothes] crowd body', layer.kind.variant, e);
      }
      // Picks change once a body has its wardrobe.
      this.memo.clear();
      this.people.resetWear();
      if (!this.people.wearFn) this.people.wearFn = (kind, seed, role) => this.pick(kind, seed, role);
    }
    this.ms.total = Math.round(performance.now() - t0);
    void this.follow();
  }

  /**
   * After the first dressing: every two seconds, re-pick the people out of view when the felt
   * temperature has moved a degree, and when the season's wardrobe changes rebuild the bodies one
   * at a time (the new wardrobe's atlas columns painted first).
   */
  private async follow() {
    const layers = this.people.crowdLayers;
    while (!this.stopped) {
      await sleep(2000);
      const d = this.dress();
      const tb = Math.round(d.temp);
      if (tb !== this.tBucket) {
        this.tBucket = tb;
        if (this.memo.size > 30000) this.memo.clear();
        this.people.resetWearHidden();
      }
      if (!this.han.atlas && this.ctx.palace?.()) await this.visitors();
      const k = [...this.ready.keys()].find((i) => !layers[i].costume && this.ready.get(i)!.set !== d.set);
      if (k === undefined) continue;
      try {
        if (!this.painted.has(d.set)) await this.paintAtlas(d.set);
        const t1 = performance.now();
        const got = await this.dressKind(layers[k], d.set);
        this.ms.rebuild.push(Math.round(performance.now() - t1));
        if (got) this.ready.set(k, got);
        else this.ready.delete(k);
        this.rebuilt++;
      } catch (e) {
        console.warn('[clothes] crowd rebuild', layers[k].kind.variant, e);
        this.ready.delete(k);
      }
      this.people.resetWear();
    }
  }

  /** The palace's visitors in hanbok: the same bodies again in a wardrobe of their own. */
  async visitors() {
    await this.paintAtlas('hanbok');
    const pal = new THREE.DataTexture(new Uint8Array(16 * 8 * 4), 16, 8);
    this.palette(pal, ['hanbok']);
    for (const k of this.people.addCostume('hanbok', pal)) {
      const layer = this.people.crowdLayers[k];
      while (!layer.kind.ready) await sleep(500);
      try {
        const d = await this.dressKind(layer, 'hanbok');
        if (d) this.ready.set(k, d), this.people.dressed!.add(k);
      } catch (e) {
        console.warn('[clothes] hanbok', layer.kind.variant, e);
      }
    }
  }

  /** Debug timings (ms, wall clock with the game running): atlas, each body, all, rebuilds. */
  readonly ms = { atlas: 0, bodies: [] as number[], total: 0, rebuild: [] as number[] };

  stop() {
    this.stopped = true;
  }

  /** The far-off colours: one per look, by slot (row) and column (both wardrobes). */
  private palette(tex = CLOTH_U.uWearPal.value as THREE.DataTexture, sets = SETS) {
    const d = tex.image.data as Uint8Array;
    for (const set of sets)
      CROWD_SETS[set].forEach((s, r) =>
        looksOf(set, s).forEach((c, i) => {
          const n = parseInt(c.col.slice(1), 16);
          const o = (r * 16 + COL0[set] + i) * 4;
          d[o] = Math.max(2, (n >> 16) & 255);
          d[o + 1] = Math.max(2, (n >> 8) & 255);
          d[o + 2] = Math.max(2, n & 255);
          // (how far it stands off the body: 0.25 mm a step)
          d[o + 3] = Math.min(255, Math.round((c.shape.thick + c.shape.loose * 0.75) * 4000));
        }),
      );
    tex.needsUpdate = true;
  }

  /** Tile size of the atlas (px). */
  private get T() {
    return Q.minLod >= 1 ? 128 : 192;
  }

  /** One wardrobe's tiles in the shared atlas (a look per column, a slot per row), drawn in idle moments. */
  private async paintAtlas(set: WearSet) {
    const at = set === 'hanbok' ? this.han : this.day;
    const T = set === 'hanbok' ? HAN_T : this.T;
    const W = T * (set === 'hanbok' ? HAN_COLS : COLS), H = T * ROWS;
    if (!at.cv) {
      at.cv = document.createElement('canvas');
      at.cv.width = W;
      at.cv.height = H;
      at.hv = document.createElement('canvas');
      at.hv.width = W;
      at.hv.height = H;
    }
    const g = at.cv.getContext('2d')!, gh = at.hv!.getContext('2d')!;
    // Measures from an adult body (the hero's proportions are close to the crowd's adults).
    const ref = (this.ref ??= new Body(this.people.heroLayer.kind, 2));
    for (let r = 0; r < ROWS; r++) {
      const looks = looksOf(set, CROWD_SETS[set][r]);
      for (let i = 0; i < looks.length; i++) {
        await idle();
        const c = looks[i], m = metrics(ref, c);
        const ci = g.createImageData(T, T), hi = gh.createImageData(T, T);
        paintCloth(c, m, ci.data, hi.data, T, 0, 0, T, T);
        const ox = (COL0[set] + i) * T, oy = H - (r + 1) * T;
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
    this.painted.add(set);
    if (!at.atlas) {
      at.atlas = new THREE.CanvasTexture(at.cv);
      at.atlas.colorSpace = THREE.SRGBColorSpace;
      at.atlas.anisotropy = 4;
      at.bump = new THREE.CanvasTexture(at.hv!);
    } else {
      at.atlas.needsUpdate = true;
      at.bump!.needsUpdate = true;
    }
  }

  /** Which pieces this body can take in a wardrobe (no trousers over a skirt, no coat over a padded coat). */
  private slotsFor(k: number, layer: HumanLayer, body: Body, set: WearSet): (CrowdShape | null)[] {
    const v = layer.kind.variant, child = layer.kind.style === 'child';
    const bulky = /padding|coat/.test(v);
    // A skirt: cloth between the legs well below the crotch (mid-thigh to above the knee).
    let skirt = this.skirtOf.get(k);
    if (skirt === undefined) {
      let between = 0;
      for (let i = 0; i < body.nw; i++) {
        const x = body.pos[i * 3], y = body.pos[i * 3 + 1];
        if (Math.abs(x) < 0.018 && y < body.hipY - 0.22 && y > body.kneeY + 0.06) between++;
      }
      this.skirtOf.set(k, (skirt = between > 4));
    }
    const f = layer.kind.sex === 'f';
    return CROWD_SETS[set].map((s) => {
      if (set === 'hanbok') return (f ? s === 'chima' || s === 'jeogori' || s === 'bolero' : s !== 'chima' && s !== 'bolero') ? s : null;
      if ((s === 'pants' || s === 'shorts') && skirt) return null;
      if (bulky && s !== 'pants' && s !== 'apron' && s !== 'cap' && s !== 'beanie' && s !== 'scarf') return null;
      if ((s === 'coat' || s === 'apron' || s === 'trench') && child) return null;
      return looksOf(set, s).length ? s : null;
    });
  }

  private async dressKind(layer: HumanLayer, set: WearSet): Promise<Dressed | null> {
    const kind = layer.kind;
    const k = this.people.crowdLayers.indexOf(layer);
    const lodS = Math.min(1, kind.lods.length - 1);
    const body = new Body(kind, lodS);
    const slots = this.slotsFor(k, layer, body, set);
    const paint = set === 'hanbok' ? this.han : this.day;
    if (!slots.some(Boolean) || !paint.atlas) return null;
    const cut = (s: CrowdShape) => looksOf(set, s)[0];
    const fl: (Fields | null)[] = new Array(ROWS).fill(null);
    const pieces: Piece[][] = new Array(ROWS).fill(null).map(() => []);
    for (let i = 0; i < ROWS; i++) {
      const s = slots[i];
      if (!s) continue;
      await idle();
      const c = cut(s);
      const f = fields(body, c);
      fl[i] = f;
      const rings = lofted(c);
      if (rings) pieces[i].push(...loftPieces(body, c, metrics((this.ref ??= new Body(this.people.heroLayer.kind, 2)), c)));
      else {
        const sp = shellPiece(body, c, f, 0.02);
        if (sp) pieces[i].push(sp);
      }
      pieces[i].push(...partPieces(body, c, rings));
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
          (a, b, t, out, spot) => {
            for (let j = 0; j < 8; j++) out[j] = over[j] ? ((spot && coverAt(body, cut(slots[j]!), spot)) ?? at(over[j]!.hide, a, b, t)) : -1;
          },
          (u, v) => [Math.min(0.999, Math.max(0, u)), (i + v) / ROWS],
        ),
      );
    }
    if (!geos.length) return null;
    const geo = mergeGeometries(geos)!;
    for (const g of geos) g.dispose();
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 1.3);
    const mat = clothMaterial(kind, paint.atlas, paint.bump!, set === 'hanbok' ? 0.6 : 0.92, set === 'hanbok' ? HAN_COLS : COLS, 1.2, ROWS);
    const depth = clothDepth(kind, true);
    // The skin left bare by the warm wardrobe's shorts and tees (gated per person in the shader).
    const bareOf = (b: Body) => {
      let out: Float32Array | null = set === 'cold' && this.skirtOf.get(k) ? crowdBare(b, { ...looksOf('warm', 'shorts')[0], shape: { leg: 0.05, thick: 0, loose: 0 } }, 0.97) : null;
      for (let i = 0; i < ROWS; i++) {
        const s = slots[i];
        if (s !== 'shorts' && s !== 'tee') continue;
        const f = crowdBare(b, cut(s));
        if (!f) continue;
        if (!out) out = f;
        else for (let v = 0; v < f.length; v++) out[v] = Math.max(out[v], f[v]);
      }
      return out;
    };
    // The body's cover on every LOD (each LOD has its own vertices).
    for (let l = 0; l < layer.meshes.length; l++) {
      await idle();
      const b = l === lodS ? body : new Body(kind, l);
      const f8: (Float32Array | null)[] = new Array(8).fill(null);
      for (let i = 0; i < ROWS; i++) if (slots[i]) f8[i] = l === lodS ? fl[i]!.hide : fields(b, cut(slots[i]!)).hide;
      const cov = bodyCover(b, f8, bareOf(b));
      const g = layer.meshes[l].geometry;
      g.setAttribute('aCov', cov.c1);
      g.setAttribute('aCov2', cov.c2);
      g.setAttribute('aBare', cov.bare);
    }
    // Cloth meshes with the near LODs (not on the low tier: colour only there); a rebuilt body's
    // old wardrobe is taken off first.
    const near = Q.minLod >= 2 ? [] : [0, 1].filter((l) => l < layer.meshes.length && l >= Q.minLod);
    const old = new Set<THREE.Material>();
    for (const l of near) {
      for (const m of layer.cloth[l] ?? []) {
        layer.meshes[l].remove(m);
        m.geometry.dispose();
        old.add(m.material as THREE.Material);
        if (m.customDepthMaterial) old.add(m.customDepthMaterial);
      }
    }
    near.forEach((l, i) => {
      let g = geo;
      if (i > 0) {
        g = new THREE.BufferGeometry();
        for (const key of ['position', 'normal', 'uv', 'aBones', 'aWeights', 'aCov', 'aCov2']) g.setAttribute(key, geo.getAttribute(key));
        g.setIndex(geo.getIndex());
        g.boundingSphere = geo.boundingSphere;
      }
      const m = attach(layer.meshes[l], g, mat, depth);
      layer.cloth[l] = [m];
    });
    for (const m of old) m.dispose();
    if (near.length) {
      try {
        await this.renderer.compileAsync(layer.meshes[near[0]], this.camera, this.scene);
      } catch {
        /* compiled on first draw instead */
      }
    }
    return { set, slots };
  }

  private overs = new Map<number, [hat: boolean, thick: number]>();
  /** Whether a wear mask has a hat in it, and how thick the outer layer is on the back (m). */
  private over(mask: number): [hat: boolean, thick: number] {
    const set = this.dress().set, key = (mask & 255) + (set === 'warm' ? 256 : 0);
    let o = this.overs.get(key);
    if (!o) {
      const on = CROWD_SETS[set].filter((_, i) => mask & (1 << i));
      o = [on.some((s) => s === 'cap' || s === 'beanie'), Math.max(0, ...on.filter((s) => s !== 'scarf').map((s) => (looksOf(set, s)[0]?.shape.thick ?? 0) * 1.4))];
      this.overs.set(key, o);
    }
    return o;
  }

  /** What a person wears: slot mask (with the bare-skin bits) and colourway picks (4 bits per slot). */
  pick(kind: number, seed: number, role?: string): readonly [number, number, number] | null {
    const d = this.ready.get(kind);
    if (!d) return null;
    const dr = this.dress();
    const tb = Math.round(dr.temp);
    const clerk = role === 'clerk';
    const key = `${kind}|${Math.floor((seed % 1) * 1e6)}|${clerk ? 1 : 0}|${d.set}|${tb}`;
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
    // The temperature this person feels: the street's (rounded to a degree, so picks hold), a
    // few degrees of their own either way, the elderly colder, the young warmer.
    const t = tb + (R(30) - 0.5) * 6 + (age === 'old' ? -2.5 : student ? 1.5 : 0) + (sex === 'f' ? -0.5 : 0);
    const has = (s: CrowdShape) => d.slots.includes(s);
    const on: CrowdShape[] = [];
    const choose = (opts: [CrowdShape, number][], r: number) => {
      const ok = opts.filter(([s, w]) => has(s) && w > 0);
      const tot = ok.reduce((a, [, w]) => a + w, 0);
      let x = r * tot;
      for (const [s, w] of ok) if ((x -= w) <= 0) return s;
      return null;
    };
    if (d.set === 'hanbok') {
      on.push('jeogori', sex === 'f' ? 'chima' : 'baji');
      if (has('bolero') && R(4) < 0.6 * (1 - sstep(6, 14, t))) on.push('bolero');
      if (has('kwaeja') && R(5) < 0.9) on.push(R(6) < 0.6 ? 'kwaeja' : 'dopo');
    } else if (d.set === 'cold') {
      if (clerk) {
        if (has('apron') && R(2) < 0.75) on.push('apron');
        if (has('top') && R(3) < 0.5) on.push('top');
      } else {
        // Nearly all in an outer layer below about 8 °C; long padding when it is freezing.
        if (R(4) < lerp(0.97, 0.2, sstep(7, 18, t))) {
          const wLong = (student ? 0.3 : age === 'old' ? 0.24 : 0.16) * 1.5 * (1 - sstep(-1, 9, t));
          const wCoat = (office ? 0.45 : age === 'old' ? 0.2 : age === 'adult' ? 0.24 : 0.08) * (0.4 + 0.6 * sstep(-8, 0, t));
          const s = choose([['longpad', wLong], ['coat', wCoat], ['jacket', 0.32]], R(5));
          if (s) on.push(s);
        }
        const outer = on.find((s) => s === 'longpad' || s === 'coat' || s === 'jacket');
        // (the bodies were made in summer things: below COOL a long-sleeved top over those, whatever
        // goes over it, unless the body's own are for the cold)
        const cold = tb < COOL && !WARM_BODY.test(this.people.crowdLayers[kind].kind.variant);
        if (has('top') && R(6) < (cold ? 1 : outer && outer !== 'jacket' ? 0.15 : 0.55 + 0.2 * sstep(8, 16, t))) on.push('top');
        if (has('pants') && R(7) < (office ? 0.85 : 0.75)) on.push('pants');
        if (has('scarf') && R(10) < (0.62 * (1 - sstep(-1, 9, t)) + (sex === 'f' ? 0.08 : 0)) * (outer ? 1 : 0.5)) on.push('scarf');
        if (has('beanie') && R(8) < ((night ? 0.3 : 0.2) + (age === 'old' && sex === 'm' ? 0.15 : 0) + (student ? 0.08 : 0)) * (1 - sstep(5, 13, t)) + 0.03) on.push('beanie');
      }
    } else {
      if (clerk) {
        if (has('apron') && R(2) < 0.75) on.push('apron');
        if (R(3) < 0.6) on.push(t > 22 && has('tee') ? 'tee' : 'shirt');
      } else {
        // Shorts in the heat (fewer in offices and among the elderly), trousers otherwise.
        const pShorts = sstep(22, 29, t) * (office ? 0.12 : age === 'old' ? 0.4 : student ? 0.85 : 0.7) * (sex === 'f' ? 0.8 : 1);
        if (has('shorts') && R(7) < pShorts) on.push('shorts');
        else if (has('pants') && R(17) < (office ? 0.75 : 0.55)) on.push('pants');
        // A light jacket or a trench coat when it is cool.
        let outer: CrowdShape | null = null;
        if (R(4) < 0.88 * (1 - sstep(13, 21, t))) {
          outer = choose([['trench', (office ? 0.55 : age === 'old' ? 0.3 : 0.22) * (1 - 0.5 * sstep(14, 19, t))], ['light', 0.6]], R(5));
          if (outer) on.push(outer);
        }
        const pTee = sstep(17, 24, t) * (office ? 0.5 : 0.95) * (outer ? 0.3 : 1);
        if (has('tee') && R(6) < pTee) on.push('tee');
        else if (has('shirt') && R(16) < (tb < COOL && !WARM_BODY.test(this.people.crowdLayers[kind].kind.variant) ? 1 : 0.85)) on.push('shirt');
        if (has('cap') && R(8) < 0.07 + 0.12 * sstep(23, 30, t) * (night ? 0.3 : 1) + (night ? 0.05 : 0)) on.push('cap');
      }
    }
    const tights = d.set === 'cold' && tb < COOL && !!this.skirtOf.get(kind);
    if (!on.length && !tights) {
      this.memo.set(key, null);
      return null;
    }
    let mask = 0, p1 = 0, p2 = 0;
    for (const s of on) {
      const i = slotOf(d.set, s);
      mask |= 1 << i;
      // A look that suits the person (tags), else any.
      const looks = looksOf(d.set, s);
      const fit = looks.map((c, j) => [c, j] as const).filter(([c]) => !c.tags || c.tags.includes(age === 'child' ? 'young' : age) || c.tags.includes(role ?? '') || (office && c.tags.includes('office')));
      const sexFit = fit.filter(([c]) => !c.tags || !(c.tags.includes('m') || c.tags.includes('f')) || c.tags.includes(sex));
      const pool = sexFit.length ? sexFit : fit.length ? fit : looks.map((c, j) => [c, j] as const);
      // A winter street is mostly dark (black, charcoal, navy: about 60% in street photos of Hongdae
      // and Myeongdong, clothes-ref.md part 2 F), light and coloured pieces dotted in; in the warm
      // half of the year lighter colours come out (an estimate).
      const wt = pool.map(([c]) => (d.set === 'hanbok' ? 1 : d.set === 'cold' ? (lum(c.col) < 0.2 ? (s === 'pants' ? 5 : 3) : 1) : lum(c.col) > 0.45 ? 2 : 1));
      let r = R(20 + i) * wt.reduce((a, b) => a + b, 0), j = pool[pool.length - 1][1];
      for (let q = 0; q < pool.length; q++)
        if ((r -= wt[q]) <= 0) {
          j = pool[q][1];
          break;
        }
      j += COL0[d.set];
      if (i < 4) p1 += j * 16 ** i;
      else p2 += j * 16 ** (i - 4);
    }
    // Bare legs under shorts; bare arms under a tee with nothing over it.
    if (on.includes('shorts')) mask |= BARE_LEGS;
    if (tights) mask |= BARE_LEGS | TIGHTS;
    // Gloves near and below freezing (few: a phone wants bare fingers; an estimate).
    if (d.set === 'cold' && !clerk && R(12) < (age === 'old' ? 0.45 : age === 'child' ? 0.5 : 0.22) * (1 - sstep(-3, 7, t))) mask |= GLOVES;
    if (on.includes('tee') && !on.some((s) => s === 'shirt' || s === 'light' || s === 'trench')) mask |= BARE_ARMS;
    const r = [mask, p1, p2] as const;
    this.memo.set(key, r);
    return r;
  }

  /**
   * Debug: what the crowd wears now, sampled (60 seeds on each dressed body, no role), and the
   * bodies' wardrobes.
   */
  stats() {
    const shapes: Record<string, number> = {};
    let people = 0, bare = 0, legs = 0, arms = 0;
    for (const [kind, d] of this.ready)
      for (let n = 0; n < 60; n++) {
        const r = this.pick(kind, n * 0.6180339 + 0.137);
        people++;
        if (!r) {
          bare++;
          continue;
        }
        CROWD_SETS[d.set].forEach((s, i) => {
          if (r[0] & (1 << i)) shapes[s] = (shapes[s] ?? 0) + 1;
        });
        if (r[0] & BARE_LEGS) legs++;
        if (r[0] & BARE_ARMS) arms++;
      }
    const sets: Record<string, number> = {};
    for (const d of this.ready.values()) sets[d.set] = (sets[d.set] ?? 0) + 1;
    return { bodies: this.ready.size, of: this.people.crowdLayers.length, sets, dress: this.dress(), atlas: [...this.painted], skirts: [...this.skirtOf.values()].filter(Boolean).length, swapped: this.people.swapped, people, nothing: bare, bareLegs: legs, bareArms: arms, shapes, rebuilt: this.rebuilt, ms: this.ms };
  }
}

/** Start dressing the crowd (main.ts calls this once the crowd's textures are in). */
export function dressCrowd(people: People, renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera, ctx: CrowdCtx): CrowdWardrobe {
  const w = new CrowdWardrobe(people, renderer, scene, camera, ctx);
  w.start().catch((e) => console.warn('[clothes] crowd', e));
  return w;
}
