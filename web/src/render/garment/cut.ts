// The crowd's clothes cut and woven: everything between a body's vertices and the arrays of its
// wardrobe, with nothing of the page in it, so it runs in a worker (tailor.ts, cutworker.ts) while
// the game goes on. (It took a quarter of the main thread's time for the first minutes.)
import * as THREE from 'three';
import type { HumanKind } from '../humans';
import { CLOTHES, CROWD_SETS, type Cloth, type CrowdShape, type WearSet } from '../../play/clothes';
import { Body, NB } from './body';
import { fields, shellPiece, partPieces, metrics, crowdBare, type Fields, type Metrics, type Piece } from './shell';
import { coverAt, lofted, loftPieces } from './loft';
import { paintCloth } from './clothTex';
import { pieceGeometry, bodyCover, at } from './assemble';

export const ROWS = 8;
/** The looks of each shape in each wardrobe (atlas columns), in table order; the first is the cut. */
const LOOKS: Record<WearSet, Partial<Record<CrowdShape, Cloth[]>>> = { cold: {}, warm: {}, hanbok: {} };
for (const set of ['cold', 'warm', 'hanbok'] as WearSet[])
  for (const s of CROWD_SETS[set]) LOOKS[set][s] = Object.values(CLOTHES).filter((c) => c.crowd === s && (!c.wear || c.wear.includes(set))).slice(0, 8);
export const looksOf = (set: WearSet, s: CrowdShape) => LOOKS[set][s] ?? [];
/** Slot of a shape in a wardrobe. */
export const slotOf = (set: WearSet, s: CrowdShape) => CROWD_SETS[set].indexOf(s);

export interface Attr {
  array: THREE.TypedArray;
  size: number;
  norm: boolean;
}
/** What Body reads of a HumanKind, as plain arrays. */
export interface BodySrc {
  variant: string;
  style: string;
  sex: string;
  piv: number[];
  /** By LOD (those asked for). */
  lods: ({ position: Attr; aBones: Attr; aWeights: Attr; index: Attr } | null)[];
}
export interface CutAsk {
  body: BodySrc;
  ref: BodySrc;
  set: WearSet;
  /** The LOD the cloth is cut from. */
  lod: number;
}
export interface CutGeo {
  attrs: Record<string, Attr>;
  index: Attr;
}
export interface Cut {
  /** The body's own skirt. */
  skirt: boolean;
  slots: (CrowdShape | null)[];
  geos: [number, CutGeo][];
  /** aCov, aCov2, aBare of each LOD of the body. */
  covers: [Attr, Attr, Attr][];
}
export interface PaintAsk {
  ref: BodySrc;
  set: WearSet;
  row: number;
  i: number;
  T: number;
}
export interface Painted {
  m: Metrics;
  col: Uint8ClampedArray<ArrayBuffer>;
  hgt: Uint8ClampedArray<ArrayBuffer>;
}

const plain = (a: THREE.BufferAttribute): Attr => ({ array: a.array, size: a.itemSize, norm: a.normalized });

export function srcOf(kind: HumanKind, lods: number[]): BodySrc {
  const out: BodySrc = { variant: kind.variant, style: String(kind.style), sex: String(kind.sex), piv: [], lods: [] };
  for (let b = 0; b < NB; b++) out.piv.push(...kind.pivot(b).toArray());
  for (const l of lods) {
    const g = kind.lods[l], at = (k: string) => plain(g.getAttribute(k) as THREE.BufferAttribute);
    out.lods[l] = { position: at('position'), aBones: at('aBones'), aWeights: at('aWeights'), index: plain(g.getIndex()!) };
  }
  return out;
}

/** A Body from plain arrays. */
function bodyFrom(s: BodySrc, lod: number): Body {
  const q = s.lods[lod]!, g = new THREE.BufferGeometry(), at = (a: Attr) => new THREE.BufferAttribute(a.array, a.size, a.norm);
  for (const k of ['position', 'aBones', 'aWeights'] as const) g.setAttribute(k, at(q[k]));
  g.setIndex(at(q.index));
  const lods: THREE.BufferGeometry[] = [];
  lods[lod] = g;
  return new Body({ lods, pivot: (b: number) => new THREE.Vector3().fromArray(s.piv, b * 3) } as unknown as HumanKind, lod);
}

export function geometryOf(c: CutGeo): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  for (const k in c.attrs) g.setAttribute(k, new THREE.BufferAttribute(c.attrs[k].array, c.attrs[k].size, c.attrs[k].norm));
  g.setIndex(new THREE.BufferAttribute(c.index.array, 1));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 1.3);
  return g;
}

/** (one adult body is measured for every look) */
let refBody: Body | null = null;
const refOf = (s: BodySrc) => (refBody ??= bodyFrom(s, 2));

export function paint(a: PaintAsk): Painted {
  const c = looksOf(a.set, CROWD_SETS[a.set][a.row])[a.i], m = metrics(refOf(a.ref), c);
  const col = new Uint8ClampedArray(a.T * a.T * 4), hgt = new Uint8ClampedArray(a.T * a.T * 4);
  paintCloth(c, m, col, hgt, a.T, 0, 0, a.T, a.T);
  return { m, col, hgt };
}

/** A skirt: cloth between the legs well below the crotch (mid-thigh to above the knee). */
function skirted(body: Body) {
  let between = 0;
  for (let i = 0; i < body.nw; i++) {
    const x = body.pos[i * 3], y = body.pos[i * 3 + 1];
    if (Math.abs(x) < 0.018 && y < body.hipY - 0.22 && y > body.kneeY + 0.06) between++;
  }
  return between > 4;
}

/** Which pieces this body can take in a wardrobe (no trousers over a skirt, no coat over a padded coat). */
function slotsFor(src: BodySrc, skirt: boolean, set: WearSet): (CrowdShape | null)[] {
  const child = src.style === 'child', bulky = /padding|coat/.test(src.variant), f = src.sex === 'f';
  return CROWD_SETS[set].map((s) => {
    if (set === 'hanbok') return (f ? s === 'chima' || s === 'jeogori' || s === 'bolero' : s !== 'chima' && s !== 'bolero') ? s : null;
    if ((s === 'pants' || s === 'shorts') && skirt) return null;
    if (bulky && s !== 'pants' && s !== 'apron' && s !== 'cap' && s !== 'beanie' && s !== 'scarf') return null;
    if ((s === 'coat' || s === 'apron' || s === 'trench') && child) return null;
    return looksOf(set, s).length ? s : null;
  });
}

/** A body's wardrobe. `pause`: between the steps (where this has no thread of its own). */
export async function cutWardrobe(a: CutAsk, pause?: () => Promise<void>): Promise<Cut | null> {
  const { set, lod } = a;
  const body = bodyFrom(a.body, lod), skirt = skirted(body);
  const slots = slotsFor(a.body, skirt, set);
  if (!slots.some(Boolean)) return null;
  const cut = (s: CrowdShape) => looksOf(set, s)[0];
  const fl: (Fields | null)[] = new Array(ROWS).fill(null);
  const pieces: Piece[][] = new Array(ROWS).fill(null).map(() => []);
  for (let i = 0; i < ROWS; i++) {
    const s = slots[i];
    if (!s) continue;
    await pause?.();
    const c = cut(s);
    const f = fields(body, c);
    fl[i] = f;
    const rings = lofted(c);
    if (rings) pieces[i].push(...loftPieces(body, c, metrics(refOf(a.ref), c)));
    else {
      const sp = shellPiece(body, c, f, 0.02);
      if (sp) pieces[i].push(sp);
    }
    pieces[i].push(...partPieces(body, c, rings));
  }
  await pause?.();
  // A geometry a slot (its number in the bone attribute too); covered by the slots over it.
  const geos: Cut['geos'] = [];
  for (let i = 0; i < ROWS; i++) {
    if (!pieces[i].length) continue;
    const over = fl.map((f, j) => (j > i ? f : null));
    const g = pieceGeometry(
      pieces[i],
      i,
      (p, q, t, out, spot) => {
        for (let j = 0; j < 8; j++) out[j] = over[j] ? ((spot && coverAt(body, cut(slots[j]!), spot)) ?? at(over[j]!.hide, p, q, t)) : -1;
      },
      (u, v) => [Math.min(0.999, Math.max(0, u)), (i + v) / ROWS],
    );
    const attrs: Record<string, Attr> = {};
    for (const k in g.attributes) attrs[k] = plain(g.attributes[k] as THREE.BufferAttribute);
    geos.push([i, { attrs, index: plain(g.getIndex()!) }]);
  }
  if (!geos.length) return null;
  // The skin left bare by the warm wardrobe's shorts and tees (gated per person in the shader).
  const bareOf = (b: Body) => {
    let out: Float32Array | null = set === 'cold' && skirt ? crowdBare(b, { ...looksOf('warm', 'shorts')[0], shape: { leg: 0.05, thick: 0, loose: 0 } }, 0.97) : null;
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
  const covers: Cut['covers'] = [];
  for (let l = 0; l < a.body.lods.length; l++) {
    await pause?.();
    const b = l === lod ? body : bodyFrom(a.body, l);
    const f8: (Float32Array | null)[] = new Array(8).fill(null);
    for (let i = 0; i < ROWS; i++) if (slots[i]) f8[i] = l === lod ? fl[i]!.hide : fields(b, cut(slots[i]!)).hide;
    const cov = bodyCover(b, f8, bareOf(b));
    covers.push([plain(cov.c1), plain(cov.c2), plain(cov.bare)]);
  }
  return { skirt, slots, geos, covers };
}
