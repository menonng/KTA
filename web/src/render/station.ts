// Hongik Univ. station (Line 2) underground: concourse (B1) with gate lines and ticket machines,
// island platform (B2) with full-height screen doors, tracks and tunnel, street stairs, platform
// stairs with escalators. Layout and collision come from the Rust core (kta_core::subway); this
// file only draws it.
//
// Spaces are oriented rectangles (flat floors, or ramps drawn as steps). Floors and ceilings are
// laid out on a 1 m grid in each space so holes (stair and escalator wells through the concourse
// slab, street stair openings) can be cut cell by cell; wall pieces come from the core's wall list.

import { buildShopsSteps, planShops, type ShopClerk, type ShopPoint, type ShopSet, type ShopUnit } from './stationshops';
import { bakedGeometry, loadBaked, type Baked } from './stationbaked';
import { meshStats, type MeshStats } from './stationdump';
import { dropTreeAfterUpload } from './lean';
import type { Walker } from './humans';
import * as THREE from 'three';
import { STATION_GLASS, glassMaterial, tapGlassBuilder } from '../play/glass';
import { edgeOf, inOf, runDir, sidePlat } from '../sim/platform';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Game } from '../wasm/kta_wasm.js';
import { drawShape, frameOf, readShape, type PlanFile, type Shape, type ShapeOut } from './stationshape';
import { boxToWorld, type BoxAxis } from '../sim/boxline';
import { ENT, tactileLineTex, tactileTex } from './entrance';
import { Trains, type TrainEvent } from './subwaytrain';
import { detail } from './detail';
import { objTex, TEX } from './objtex';
import { furnish, AREX, GJ } from './stationkit';
import { nextStep, paint, paintOrQueue } from './paintlater';
import { LINES, LINE_LOOP, MAP_SHOPS, seqOf, stationDef, stationShops, type LineDef, type StationDef, type StationLine } from '../sim/stations';
import { CEILS, VAULTED, WALLS, lookOf, passLook, type CeilKind, type ColumnLook, type Finish, type FloorKind, type Look, type PassLook } from '../sim/stationlooks';
import { ceilMaterial, finishMaterial, floorMaterial, inlayMaterial, lampMaterial, lineBanded, releaseMaps } from './stationfinish';
import { adUv, beltFace, columnFace, exitFace, headerFace, pylonFace, transferFace, cornerFace, domeTex, floorFace, fittingsTex, FITTINGS, MURAL, muralStrip, muralTex, passBandFace, wallAds, wayFace, WALL_ADS, type BoardLine } from './stationsigns';
import { contactStripMaterial, contactPadMaterial, withPool } from './stationlook';
import { buildFareGates, readPieces, type FareGatesView } from './faregates';
import { markSurface } from './viewcull';
import { escalators, palletMaterial, postMaterial, runBelts, shaft, treadMaterial, walkway, wallRail, type PassageMats } from './stationpassage';

const CONCOURSE = 0, CORRIDOR = 1, EXIT_STAIR = 2, PLATFORM = 3, PLAT_STAIR = 4, SHOP = 5, LANDING = 6;
const F_STATION = 0, F_GATES = 1, F_MACHINES = 2, F_EXIT_SIGN = 3, F_ESCALATOR = 4, F_SHUTTER = 5;
// transfers (kta-core station_links.rs): escalators and moving walkways one rides, and a shaft's opening in the street
/** Tag of a planned station's spaces (kta-core station_shape.rs). */
const FORM_PLAN = 9;
const F_RIDE = 8, F_WALKWAY = 9, F_PORTAL = 10;
/** Transfer passage half width (subway.rs TRANSFER_HALF_W). */
// (each box's halls stand at its own levels: every height comes from the core's spaces)
const H_PLATFORM = 4.4;
/**
 * Platform flights (subway.rs WELL_RISE, WELL_HEAD): one of up to WELL_RISE of rise opens through
 * the floor at its top along its whole length (a well); a longer one is an inclined tunnel under a
 * sloped soffit, opening into the floor at its top only for its last WELL_HEAD of rise, and into
 * the hall at its foot only where its soffit would rise through that hall's ceiling.
 */
const WELL_RISE = 9.0, WELL_HEAD = 3.3, STAIR_CLEAR = 3.0;
// Track centre: the car side runs ~0.3 m outside the screen doors, as on the real line.
const TRACK_OFFSET = 6.85;
/** Platform edge to track centre. */
const EDGE_TRACK = 1.85;
/** Vaulted platform ceilings: half width of the vault, and how far the flat sides hang below its crown. */
const VAULT_HW = 2.0, VAULT_DROP = 0.75;
/** The pitched ceiling of 종로3가 Line 5: half width, rise. */
const GABLE_HW = 2, GABLE = 1.25;
/** Rise of the barrel over 녹사평's upper hall. */
const BARREL = 2.9, DOWN = [0, -1, 0];
/** Rise of the arch over a passage. */
const ARCH = 0.62;

interface Space {
  kind: number; cx: number; cz: number; yaw: number; hx: number; hz: number;
  y0: number; y1: number; clear: number; level: number; open: boolean;
  /** A transfer's space (Game.under_space_tags): its look, and the unit way from line a's side to line b's. */
  /** Part of a station with a plan of its real shape: drawn by stationshape.ts. */
  plan?: boolean;
  /** A platform from a plan: its form, how far its doors stand off its middle line, the line where it is curved, and the only track with a platform (sim/platform.ts, sim/boxline.ts). */
  side?: boolean;
  edge?: number;
  axis?: BoxAxis | null;
  one?: number;
  pass?: { look: PassLook; a: number; b: number; link: number; dx: number; dz: number };
}

/** Oriented rectangle helpers (same axes as kta_core::subway::Space). */
const axes = (yaw: number) => ({ ax: [Math.cos(yaw), -Math.sin(yaw)], az: [Math.sin(yaw), Math.cos(yaw)] });
// cos / sin of a frame's yaw, kept on the object the first time (frames never turn once made):
// the whole map's halls ask millions of times while they are built.
type Framed = { cx: number; cz: number; yaw: number; _c?: number; _s?: number; _y?: number };
function cosSin(s: Framed): [number, number] {
  if (s._y !== s.yaw) {
    s._c = Math.cos(s.yaw);
    s._s = Math.sin(s.yaw);
    s._y = s.yaw;
  }
  return [s._c!, s._s!];
}
function toWorld(s: Framed, lx: number, lz: number): [number, number] {
  const [c, n] = cosSin(s);
  return [s.cx + c * lx + n * lz, s.cz - n * lx + c * lz];
}
function toLocal(s: Framed, x: number, z: number): [number, number] {
  const [c, n] = cosSin(s);
  const dx = x - s.cx, dz = z - s.cz;
  return [dx * c - dz * n, dx * n + dz * c];
}
const floorAt = (s: Space, lz: number) => s.y0 + (s.y1 - s.y0) * Math.min(1, Math.max(0, (lz + s.hz) / (2 * s.hz)));

/** Rectangle in a frame (hole / footprint). */
interface Rect { cx: number; cz: number; yaw: number; hx: number; hz: number }
const inRect = (r: Rect, x: number, z: number, m = 0) => {
  const [lx, lz] = toLocal(r, x, z);
  return Math.abs(lx) <= r.hx + m && Math.abs(lz) <= r.hz + m;
};
/**
 * The rectangles of `list` that may hold (x, z) within MARGIN, in list order (so `find` returns
 * what it did over the whole list): a 32 m grid, each rectangle in every cell its bounds reach.
 */
const RECT_MARGIN = 1.5;
export function rectIndex<T extends Rect>(list: T[]): (x: number, z: number) => T[] {
  const C = 32;
  const g = new Map<number, T[]>();
  const key = (i: number, j: number) => (i + 4096) * 8192 + (j + 4096);
  for (const r of list) {
    const [c, n] = cosSin(r);
    const ex = Math.abs(c) * r.hx + Math.abs(n) * r.hz + RECT_MARGIN;
    const ez = Math.abs(n) * r.hx + Math.abs(c) * r.hz + RECT_MARGIN;
    for (let i = Math.floor((r.cx - ex) / C); i <= Math.floor((r.cx + ex) / C); i++) {
      for (let j = Math.floor((r.cz - ez) / C); j <= Math.floor((r.cz + ez) / C); j++) {
        const k = key(i, j);
        const v = g.get(k);
        if (v) v.push(r);
        else g.set(k, [r]);
      }
    }
  }
  const none: T[] = [];
  return (x, z) => g.get(key(Math.floor(x / C), Math.floor(z / C))) ?? none;
}

// ------------------------------------------------------------------ textures
export function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, srgb = true, repeat = true) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const t = new THREE.CanvasTexture(c);
  // (in a hall build: drawn later, a slice at a time)
  paintOrQueue(t, draw);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}
export function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

/** Rolling shutter (texture spans the 3.6 m x 2.8 m door): galvanised slats, bottom rail, lock. */
function shutterTex() {
  return canvasTex(512, 400, (g) => {
    const r = rng(23);
    g.fillStyle = '#a9adb0';
    g.fillRect(0, 0, 512, 400);
    for (let y = 0; y < 400; y += 12) {
      g.fillStyle = 'rgba(255,255,255,0.35)';
      g.fillRect(0, y, 512, 3);
      g.fillStyle = 'rgba(40,44,48,0.45)';
      g.fillRect(0, y + 9, 512, 3);
    }
    for (let i = 0; i < 260; i++) {
      g.fillStyle = `rgba(${r() < 0.5 ? '80,70,60' : '30,30,30'},${r() * 0.12})`;
      g.fillRect(r() * 512, r() * 400, 2 + r() * 30, 1 + r() * 3);
    }
    g.fillStyle = '#55595c';
    g.fillRect(0, 380, 512, 20);
    g.fillStyle = '#2b2d2f';
    g.fillRect(244, 360, 24, 14);
  });
}

/** Anti-slip stair nosing: grooved dark rubber insert (texture spans 0.3 m along the edge). */
function nosingTex() {
  return canvasTex(128, 32, (g) => {
    const r = rng(17);
    g.fillStyle = '#5b5e60';
    g.fillRect(0, 0, 128, 32);
    for (let i = 0; i < 6; i++) {
      g.fillStyle = 'rgba(28,30,32,0.75)';
      g.fillRect(0, 3 + i * 5, 128, 2);
    }
    for (let i = 0; i < 400; i++) {
      const c = 70 + r() * 60;
      g.fillStyle = `rgba(${c},${c},${c + 2},0.35)`;
      g.fillRect(r() * 128, r() * 32, 2, 1);
    }
  });
}

/** Concrete (track bed, tunnel). */
function concreteTex(shade: number, seed: number) {
  return canvasTex(256, 256, (g) => {
    const r = rng(seed);
    g.fillStyle = `rgb(${shade},${shade},${shade - 3})`;
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 3000; i++) {
      const c = shade * (0.7 + r() * 0.5);
      g.fillStyle = `rgba(${c},${c},${c},0.5)`;
      g.fillRect(r() * 256, r() * 256, 1 + r() * 3, 1 + r() * 3);
    }
  });
}

function signTex(w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void) {
  const t = canvasTex(w, h, (g) => draw(g, w, h), true, false);
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}
const FONT = '"Pretendard", "Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';

// ------------------------------------------------------------------ geometry builder
let unitBoxCache: { p: Float32Array; n: Float32Array } | null = null;
/** The corners and normals of THREE.BoxGeometry(1, 1, 1), unindexed (36 corners). */
function unitBox() {
  if (!unitBoxCache) {
    const g = new THREE.BoxGeometry(1, 1, 1).toNonIndexed();
    unitBoxCache = { p: g.getAttribute('position').array as Float32Array, n: g.getAttribute('normal').array as Float32Array };
  }
  return unitBoxCache;
}

/** A growable list of floats (the builders write millions of these: no JS arrays of numbers). */
/** Arrays a grown buffer left behind, by length: the next buffer grows into them (outgrown ones only, nobody else holds them). */
const spare = new Map<number, Float32Array[]>();
class FloatBuf {
  a = spare.get(1024)?.pop() ?? new Float32Array(1024);
  n = 0;
  room(k: number) {
    if (this.n + k <= this.a.length) return;
    let len = this.a.length * 2;
    while (len < this.n + k) len *= 2;
    const b = spare.get(len)?.pop() ?? new Float32Array(len), old = this.a;
    b.set(this.n === old.length ? old : old.subarray(0, this.n));
    this.a = b;
    const v = spare.get(old.length);
    if (!v) spare.set(old.length, [old]);
    else if (v.length < 12) v.push(old);
  }
  /** The floats written (a view: whoever keeps it as it is trims it, see `trim`). */
  take() {
    return this.a.subarray(0, this.n);
  }
}

/** A geometry whose attributes are views into larger buffers, given arrays of their own size. */
function trim(g: THREE.BufferGeometry) {
  for (const name of Object.keys(g.attributes)) {
    const a = g.getAttribute(name) as THREE.BufferAttribute;
    const arr = a.array as Float32Array;
    if (arr.byteLength < arr.buffer.byteLength) g.setAttribute(name, new THREE.BufferAttribute(arr.slice(), a.itemSize));
  }
  return g;
}

/** Box geometry laid in a row, kept apart from the quads (their order in the mesh as before). */
interface BoxRun { g: THREE.BufferGeometry; pos: FloatBuf; nrm: FloatBuf; uv: FloatBuf }

export class Builder {
  private P = new FloatBuf();
  private N = new FloatBuf();
  private U = new FloatBuf();
  /** Per vertex: ceiling light-line reference (stationSurface), zeros where there is none. */
  private R = new FloatBuf();
  withRef = false;
  extra: THREE.BufferGeometry[];
  /**
   * `discard`: keeps nothing (the stations' data run lays every hall out for its solid boxes and
   * panes without drawing it): quads, boxes and extra geometries are dropped as they come.
   */
  constructor(readonly discard = false) {
    this.extra = discard ? Object.assign([] as THREE.BufferGeometry[], { push: () => 0 }) : [];
  }
  /** Quad a b c d (counter-clockwise seen from the front), uv per corner; r = aRef per corner. */
  quad(a: number[], b: number[], c: number[], d: number[], ua: number[], ub: number[], uc: number[], ud: number[], r?: number[][], nrm?: number[][]) {
    if (this.discard) return;
    // (no lists made per call: the whole map's halls make millions of these)
    const e10 = b[0] - a[0], e11 = b[1] - a[1], e12 = b[2] - a[2], e20 = c[0] - a[0], e21 = c[1] - a[1], e22 = c[2] - a[2];
    let n0 = e11 * e22 - e12 * e21, n1 = e12 * e20 - e10 * e22, n2 = e10 * e21 - e11 * e20;
    const l = Math.hypot(n0, n1, n2) || 1;
    n0 /= l; n1 /= l; n2 /= l;
    const { P, N, U, R } = this;
    P.room(18);
    N.room(18);
    U.room(12);
    R.room(24);
    // corners a b c a c d
    const put = (p: number[], u: number[], k: number) => {
      const pa = P.a, na = N.a;
      pa[P.n] = p[0]; pa[P.n + 1] = p[1]; pa[P.n + 2] = p[2];
      P.n += 3;
      if (nrm) { const q = nrm[k]; na[N.n] = q[0]; na[N.n + 1] = q[1]; na[N.n + 2] = q[2]; }
      else { na[N.n] = n0; na[N.n + 1] = n1; na[N.n + 2] = n2; }
      N.n += 3;
      U.a[U.n] = u[0]; U.a[U.n + 1] = u[1];
      U.n += 2;
      const ra = R.a;
      if (r) { const q = r[k]; ra[R.n] = q[0]; ra[R.n + 1] = q[1]; ra[R.n + 2] = q[2]; ra[R.n + 3] = q[3]; }
      else ra[R.n] = ra[R.n + 1] = ra[R.n + 2] = ra[R.n + 3] = 0;
      R.n += 4;
    };
    put(a, ua, 0);
    put(b, ub, 1);
    put(c, uc, 2);
    put(a, ua, 0);
    put(c, uc, 2);
    put(d, ud, 3);
  }
  /** Box (size sx, sy, sz) centred at x, y, z, turned by yaw; uv in metres / uvScale. */
  box(x: number, y: number, z: number, yaw: number, sx: number, sy: number, sz: number, uvScale = 1, uvScaleV = uvScale) {
    if (this.discard) return;
    // (the unit box's 36 corners, scaled, turned and moved here: a BoxGeometry per box cost
    // seconds for the whole map. Boxes in a row share one geometry in `extra`, in its place.)
    const T = unitBox();
    let run = this.boxRun;
    if (!run || this.extra[this.extra.length - 1] !== run.g) {
      run = this.boxRun = { g: new THREE.BufferGeometry(), pos: new FloatBuf(), nrm: new FloatBuf(), uv: new FloatBuf() };
      this.extra.push(run.g);
      this.runs.push(run);
    }
    const c = Math.cos(yaw), sn = Math.sin(yaw);
    const { pos, nrm, uv } = run;
    pos.room(108);
    nrm.room(108);
    uv.room(72);
    const pa = pos.a, na = nrm.a, ua = uv.a;
    let pi = pos.n, ui = uv.n;
    for (let i = 0; i < 36; i++) {
      const px = T.p[i * 3] * sx, py = T.p[i * 3 + 1] * sy, pz = T.p[i * 3 + 2] * sz;
      const nx = T.n[i * 3], ny = T.n[i * 3 + 1], nz = T.n[i * 3 + 2];
      const ax = Math.abs(nx), ay = Math.abs(ny);
      // side faces: v is height (walls map 3.2 m of height where they map 2.4 m of run)
      const u = ax > 0.5 ? pz : px, v = ax > 0.5 ? py : ay > 0.5 ? pz : py;
      ua[ui] = u / uvScale;
      ua[ui + 1] = v / (ay > 0.5 ? uvScale : uvScaleV);
      ui += 2;
      pa[pi] = c * px + sn * pz + x;
      pa[pi + 1] = py + y;
      pa[pi + 2] = -sn * px + c * pz + z;
      na[pi] = c * nx + sn * nz;
      na[pi + 1] = ny;
      na[pi + 2] = -sn * nx + c * nz;
      pi += 3;
    }
    pos.n = nrm.n = pi;
    uv.n = ui;
  }
  private boxRun: BoxRun | null = null;
  private runs: BoxRun[] = [];
  /** Everything built, as separate unindexed geometries in mesh order (see `geometry`). */
  parts(): THREE.BufferGeometry[] {
    for (const r of this.runs) {
      if (r.g.getAttribute('position')) continue;
      r.g.setAttribute('position', new THREE.BufferAttribute(r.pos.take(), 3));
      r.g.setAttribute('normal', new THREE.BufferAttribute(r.nrm.take(), 3));
      r.g.setAttribute('uv', new THREE.BufferAttribute(r.uv.take(), 2));
    }
    this.runs = [];
    this.boxRun = null;
    const parts = this.extra.map((g) => (g.index ? g.toNonIndexed() : g));
    const main = this.P.n > 0;
    if (main) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(this.P.take(), 3));
      g.setAttribute('normal', new THREE.BufferAttribute(this.N.take(), 3));
      g.setAttribute('uv', new THREE.BufferAttribute(this.U.take(), 2));
      parts.push(g);
    }
    if (this.withRef) {
      for (const g of parts) {
        if (g.getAttribute('aRef')) continue;
        const n = g.getAttribute('position').count;
        g.setAttribute('aRef', new THREE.BufferAttribute(g === parts[parts.length - 1] && main ? this.R.take() : new Float32Array(n * 4), 4));
      }
    }
    return parts;
  }
  /** Everything built, merged into one geometry (null when nothing was). */
  geometry(): THREE.BufferGeometry | null {
    const parts = this.parts();
    if (!parts.length) return null;
    return mergeGeometries(parts, false);
  }
  /** Let the lists go (they are many times the size of the meshes made from them). */
  free() {
    this.P = new FloatBuf();
    this.N = new FloatBuf();
    this.U = new FloatBuf();
    this.R = new FloatBuf();
    if (!this.discard) this.extra = [];
  }
}

/** One station box: its platform, the station and line it serves, its identity colour. */
interface Hall { plat: Space; def: StationDef; ln: StationLine; L: LineDef; pair: boolean; color: string; look: Look; group: THREE.Group }

export interface Station {
  group: THREE.Group;
  /** Every built station: name, line, where its platform and concourse (its top hall, where the street exits land) are. */
  stops: { name: string; line: number; platform: { x: number; z: number; yaw: number; y: number }; concourse: { x: number; z: number; yaw: number; y: number } }[];
  /** Ground openings over the street stairs (inside the canopies): cx, cz, cos, sin / hx, hz. */
  holes: Rect[];
  /** The doorways of planned exits on to a road off the ground: `y` their floor. */
  doors: (Rect & { y: number })[];
  /** Under the canopy (street stair top): the camera may rise above the ground there. */
  openAt(x: number, z: number): boolean;
  /** Platform centre (debug teleport). */
  platform: { x: number; z: number; yaw: number; y: number } | null;
  concourse: { x: number; z: number; yaw: number; y: number } | null;
  /** `up`: the player's height above the pavement (from a roof the stair wells are seen from farther). */
  update(dt: number, playerUnder: boolean, px?: number, pz?: number, up?: number): void;
  /** Debug views from below the street set this: every hall in range shows wherever the player stands. */
  showAll?: boolean;
  /** Solid furniture for the core: per box level, top, four corners (Underground::add_boxes). */
  solids: number[];
  /** The solids are in the core's walls already (handed over a slice at a time by the build). */
  solidsInCore?: boolean;
  /** Train sounds since the last frame (drained by main). */
  events: TrainEvent[];
  /** Shops in the halls: counters that sell, the clerks behind them, and the list (debug, docs). */
  shops: { points: ShopPoint[]; clerks: ShopClerk[]; list: { station: string; trade: string; name: string; x: number; z: number; y: number; nx: number; nz: number; w: number; d: number }[] };
  /** Debug: set the train timeline (s). */
  setTrainTime(t: number): void;
  /** Every platform box, for riding the trains (metro.ts). */
  boxes: StopBox[];
  /** Box b's train on track i: seconds into its cycle, local z of its middle (null: away), doors 0..1. */
  train(b: number, i: number): { t: number; z: number | null; door: number };
  /** Set box b's clock so that track i is `tt` seconds into its cycle. */
  trainPhase(b: number, i: number, tt: number): void;
  /** The clock of box b's track i stands still but for what `trainPhase` sets (the player drives its train). */
  trainHold(b: number, i: number, on: boolean): void;
  /** Trains run at this hour or not; `flow`: the clock came here by itself (a last train still comes). */
  serve(run: boolean, flow: boolean): void;
  /** A train is still to come on box b's track i. */
  due(b: number, i: number): boolean;
  /** The train on box b's track i (there or about to come) is the day's last. */
  lastTrain(b: number, i: number): boolean;
  /** The name board of box b (the texture on its screen-door headers). */
  nameBoard(b: number): THREE.Texture;
  /** Leave car c of box b's train on track i out (the ride draws it); b = -1: none. */
  hideCar(b: number, i: number, c: number, c2?: number): void;
  /** The black ends beyond each platform's track (hidden while riding through them). */
  mouths(show: boolean): void;
  /** The fare gates' leaves and indicators (play/gates.ts swings them); null until built. */
  fareGates: FareGatesView | null;
  /**
   * Halls are drawn only near the player (`update` builds them a slice at a time and lets far ones
   * go). Set by main: compile a newly built hall's programs before it is shown.
   */
  compile?: (o: THREE.Object3D) => Promise<unknown>;
  /** Finish now the halls whose platform centre is within r of (x, z) (debug views, teleports). */
  ensure(x: number, z: number, r?: number): void;
  /** Debug: hall h built afresh and measured (render/stationdump.ts), then let go. */
  hallStats?: (h: number) => MeshStats;
  /** Debug: which halls are built, building, and how long builds took. */
  lazy?: () => LazyStats;
  /** A station drawn in its real shape: the core's chunks for it, and its plan file. */
  addPlan(shape: Shape, plan: PlanFile): void;
  /** The stations laid from a plan, in the core's order (Game.under_shape). */
  shapes: Shape[];
  planStats(): object[];
}

/** What the hall builder has done (debug, docs). */
export interface LazyStats {
  built: number[];
  building: number[];
  compiling: number[];
  builds: number;
  drops: number;
  /** Per finished build: hall, total ms of its slices, its longest slice (ms), slices. */
  log: [number, number, number, number][];
  /** Longest station work in one frame (manage + slices) outside forced builds, ms. */
  frameMax: number;
  /** Forced (synchronous) builds: count and the longest, ms. */
  forced: number;
  forcedMax: number;
  /** The start's slices: the most one ran past the time asked for, ms (its longest unbroken step). */
  dataOver?: number;
  /** The start's slices: their time in all, ms (the work the stations cost before they open). */
  dataBusy?: number;
  /** The longest unbroken build steps, ms, by where they began (and ended, if elsewhere). */
  steps?: Record<string, number>;
}

/** A platform box as the ride sees it. */
export interface StopBox {
  name: string;
  line: number;
  color: string;
  /** Platform space: centre, yaw, half sizes, floor. */
  cx: number;
  cz: number;
  yaw: number;
  hx: number;
  hz: number;
  y0: number;
  /** Side platforms (상대식). */
  side: boolean;
  /** A station from a plan: how far its doors stand off its middle line, that line where it is curved, and the only track with a platform (0: local +x, 1: -x). */
  edge?: number;
  axis?: BoxAxis | null;
  one?: number;
  /** Where a stopped train's middle stands (local z), and its cars. */
  stopZ: number;
  ncar: number;
  /** Track centre line distance from the axis. */
  track: number;
  /** Way each track's trains run (+1: towards local +z). */
  run: [number, number];
  /** The line's stations in order (for the strip map). */
  stops: string[];
  /** The trains' livery band colour. */
  band: string;
}

/** The end of the current build slice (performance.now() ms): the builder yields once past it. */
let sliceEnd = Infinity;
const late = () => sliceEnd !== Infinity && performance.now() > sliceEnd;
/** Where the build is (debug): the longest unbroken steps are kept by where they began and ended. */
let phase = '';
const stepMax: Record<string, number> = {};
/** One step of a build generator, timed by phase (`station.lazy().steps`). */
function timedNext<T>(gen: Generator<void, T, void>): IteratorResult<void, T> {
  const from = phase, t = performance.now();
  const r = gen.next();
  const ms = performance.now() - t;
  const k = from === phase ? phase : `${from}>${phase}`;
  if (ms > (stepMax[k] ?? 0)) stepMax[k] = Math.round(ms * 10) / 10;
  return r;
}

/** Every station built at once (tests and tools; the game uses startStation). */
export function buildStation(game: Game, scene: THREE.Scene): Station {
  const b = startStation(game, scene);
  b.step(Infinity);
  return b.station;
}

/** The lazy halls as the sliced start sees them (set at the end of the data run). */
interface LazyCtl {
  /** Build the halls asked for until the slice ends. */
  pump(): void;
  pending(): boolean;
  /** `update` has run since the data run (the player's place is known). */
  seen(): boolean;
  /** The stations open: from now on a hall in view is finished at once. */
  open(): void;
}

/**
 * The stations built a slice at a time: `step(ms)` works for about that long and says whether the
 * build is done. The station object is live from the start (stops, platform, concourse, holes are
 * set by the first slice); its trains, shops and solid boxes are only there once the data run is
 * done, so the street stairs must stay shut (holes, under boxes, set_under_enabled) until then.
 * The halls' meshes are not part of it: after the data run, the halls near the player (asked for
 * by `update`) are built before `step` says done, and every other one when the player comes near.
 */
/** `plans`: the files of the stations with a plan of their real shape (public/data/stations), those the core was given. */
export function startStation(game: Game, scene: THREE.Scene, plans: PlanFile[] = []): { station: Station; step(ms: number): boolean; slowest: number } {
  const station: Station = {
    group: new THREE.Group(), stops: [], holes: [], doors: [], openAt: () => false, platform: null, concourse: null, update: () => {}, solids: [], events: [], setTrainTime: () => {}, shops: { points: [], clerks: [], list: [] },
    boxes: [], train: () => ({ t: 0, z: null, door: 0 }), trainPhase: () => {}, trainHold: () => {}, serve: () => {}, due: () => true, lastTrain: () => false, nameBoard: () => new THREE.Texture(),
    hideCar: () => {}, mouths: () => {}, fareGates: null, ensure: () => {}, addPlan: () => {}, shapes: [], planStats: () => [],
  };
  station.group.name = 'station';
  const ctl: { lazy?: LazyCtl; over: number; busy: number } = { over: 0, busy: 0 };
  const gen = stationSteps(game, scene, station, ctl, plans);
  let dataDone = false;
  let done = false;
  return {
    station,
    /** The longest slice so far (ms) asked for less than Infinity: how long a frame waited on it. */
    slowest: 0,
    step(ms: number) {
      if (done) return true;
      const t = performance.now();
      sliceEnd = t + ms;
      try {
        if (!dataDone) {
          dataDone = !!(ms === Infinity ? gen.next() : timedNext(gen)).done;
          if (!dataDone || (ms !== Infinity && late())) return false;
        }
        const L = ctl.lazy;
        if (!L) return (done = true);
        // (the halls round the player first: `update` asks for them once it knows where he is)
        if (ms !== Infinity && !L.seen()) return false;
        L.pump();
        if (L.pending()) return false;
        L.open();
        return (done = true);
      } finally {
        sliceEnd = Infinity;
        if (ms !== Infinity) {
          const now = performance.now();
          this.slowest = Math.max(this.slowest, now - t);
          // past the slice asked for: the longest stretch between two of the build's yields
          ctl.over = Math.max(ctl.over, now - t - ms);
          ctl.busy += now - t;
        }
      }
    },
  };
}

/** Placeholder material for the data run (nothing is drawn with it). */
const NOMAT = new THREE.MeshBasicMaterial();

/** Materials shared by every hall (made with the first hall built, kept for good). */
/** Satin stainless of posts, rails and door frames: fine close brushing on an even grey. */
function steelTex() {
  const t = canvasTex(256, 256, (g) => {
    const r = rng(173);
    g.fillStyle = '#a7abad';
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1400; i++) {
      const c = r() < 0.5 ? 70 : 235, x = r() * 256, w = 40 + r() * 200;
      g.fillStyle = `rgba(${c},${c},${c},0.05)`;
      g.fillRect(x, r() * 256, w, 1);
      g.fillRect(x - 256, r() * 256, w, 1);
    }
  });
  t.repeat.set(3, 3);
  return t;
}

function makeMats() {
  const tex = {
    bed: concreteTex(70, 11),
    tunnel: concreteTex(96, 13),
  };
  const M = {
    // hanging fluorescent lines under an open ceiling
    lamp: lampMaterial(),
    slab: detail(new THREE.MeshStandardMaterial({ color: 0x9c9fa1, roughness: 0.8 }), { kind: 'concrete', scale: 1.2 }),
    // the track box is unlit in reality: keep it dark behind the screen-door glass
    bed: new THREE.MeshStandardMaterial({ map: tex.bed, color: 0x4a4a4a, roughness: 0.95 }),
    tunnel: new THREE.MeshStandardMaterial({ map: tex.tunnel, color: 0x3c3c3c, roughness: 0.9 }),
    // (nothing for a full metal to mirror down here: it would come out black)
    steel: new THREE.MeshStandardMaterial({ map: steelTex(), roughness: 0.34, metalness: 0.35 }),
    rail: objTex(new THREE.MeshStandardMaterial({ color: 0x8a8580, roughness: 0.35, metalness: 0.9 }), { layer: TEX.HAIRLINE, scale: 2 }),
    dark: objTex(new THREE.MeshStandardMaterial({ color: 0x26282a, roughness: 0.6 }), { layer: TEX.PAINT, scale: 2, amount: 0.8 }),
    tactile: new THREE.MeshStandardMaterial({ map: tactileTex(), roughness: 0.75 }),
    nosing: new THREE.MeshStandardMaterial({ map: nosingTex(), roughness: 0.8 }),
    glass: new THREE.MeshStandardMaterial({ color: 0xa8c4c0, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.22, depthWrite: false }),
    shutter: new THREE.MeshStandardMaterial({ map: shutterTex(), roughness: 0.55, metalness: 0.5 }),
    screen: detail(new THREE.MeshStandardMaterial({ color: 0x0e1a26, emissive: new THREE.Color(0.18, 0.42, 0.75), emissiveIntensity: 1.2, roughness: 0.2 }), { kind: 'plastic', scale: 6, amount: 0.5 }),
    void: new THREE.MeshBasicMaterial({ color: 0x050505 }),
    // contact shade on the floor: along walls, around column bases
    ao: contactStripMaterial(),
    aoPad: contactPadMaterial(0.7, 0.45),
  };
  M.ao.side = THREE.DoubleSide;
  M.aoPad.side = THREE.DoubleSide;
  // (a hall let go disposes what it made for itself, never these)
  for (const m of Object.values(M)) m.userData.keep = true;
  // Breakable glass (play/glass.ts): the data run registers every pane, this material shows the damage.
  glassMaterial(M.glass, STATION_GLASS);
  return M;
}
type Mats = ReturnType<typeof makeMats>;
/** How a line is marked on the boards. */
const lineMark = (n: number) => {
  const L = LINES[n] ?? LINES[2];
  return { color: n === 31 ? AREX : n === 30 ? GJ : L.color, badge: L.badge, to: L.ko, en: L.en, ends: L.ends };
};
type MatKey = keyof Mats;

/** Let go of what a hall built for itself: geometries, and its own materials and textures (not the shared ones). */
function disposeTree(root: THREE.Object3D) {
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    m.geometry.dispose();
    for (const mat of Array.isArray(m.material) ? m.material : [m.material]) {
      if (mat.userData.keep) continue;
      const s = mat as THREE.MeshStandardMaterial;
      for (const t of [s.map, s.emissiveMap]) if (t && !t.userData.keep) t.dispose();
      mat.dispose();
    }
  });
}

/** What one run of the hall builder made: the hall's meshes (none in the data run), its kit, the shops. */
interface RunOut {
  g: THREE.Group | null;
  kit: ReturnType<typeof furnish> | null;
  shops: ShopSet;
}

function* stationSteps(game: Game, scene: THREE.Scene, station: Station, ctl: { lazy?: LazyCtl; over: number; busy: number }, plansOf: PlanFile[]): Generator<void, void, void> {
  // (`all`: every space of the core's; `spaces`: those drawn here. Of a station with a plan of its
  // real shape, render/stationshape.ts, only the platforms stay in it, for the stops and the trains)
  const all: Space[] = [], spaces: Space[] = [];
  const readSpaces = () => {
    const S = game.under_spaces(), T = game.under_space_tags();
    for (let i = all.length * 11; i < S.length; i += 11) {
      const plan = T[(i / 11) * 7 + 3] === FORM_PLAN;
      all.push({ kind: S[i], cx: S[i + 1], cz: S[i + 2], yaw: S[i + 3], hx: S[i + 4], hz: S[i + 5], y0: S[i + 6], y1: S[i + 7], clear: S[i + 8], level: S[i + 9], open: S[i + 10] > 0.5, plan });
      if (!plan || S[i] === PLATFORM) spaces.push(all[all.length - 1]);
    }
  };
  phase = 'prelude';
  readSpaces();
  if (late()) yield;
  let W = game.under_walls();
  // (the calls for planned stations are new in the core: without them there are none)
  const planner = game as Game & { under_wall_of?(): Uint32Array; under_shapes?(): number; under_shape?(k: number): Float32Array };
  let wallOf = planner.under_wall_of?.();
  const ofPlan = (w: number) => !!(wallOf && all[wallOf[w]]?.plan);
  const F = game.under_features();
  if (late()) yield;
  const group = station.group;
  if (!spaces.length) return;

  // The transfers: which spaces belong to one, between which lines, and which way line b lies.
  {
    const T = game.under_space_tags(), L = game.under_links(), P = game.under_link_paths();
    const first: number[] = [];
    for (let i = 0, o = 0; i < L.length; i += 8) { first.push(o); o += L[i + 7]; }
    for (let i = 0; i * 7 < T.length; i++) {
      const [line, other, use, , , link, name] = T.subarray(i * 7, i * 7 + 7), s = all[i];
      if (s?.plan || use !== 2 || !link || !name || !s) continue;
      const k = link - 1, n = L[k * 8 + 7], a = L[k * 8 + 1], b = L[k * 8 + 2];
      let best = Infinity, dx = 0, dz = 1;
      for (let j = first[k]; j + 1 < first[k] + n; j++) {
        const [x0, y0, z0, x1, y1, z1] = P.subarray(j * 3, j * 3 + 6), ex = x1 - x0, ez = z1 - z0, l2 = ex * ex + ez * ez;
        if (l2 < 0.25) continue;
        const t = Math.max(0, Math.min(1, ((s.cx - x0) * ex + (s.cz - z0) * ez) / l2));
        const d = Math.hypot(x0 + ex * t - s.cx, z0 + ez * t - s.cz) + 2 * Math.abs(y0 + (y1 - y0) * t - (s.y0 + s.y1) / 2);
        if (d < best) { best = d; dx = ex / Math.sqrt(l2); dz = ez / Math.sqrt(l2); }
      }
      s.pass = { look: passLook(stationDef(game.map_name(name - 1)).name, line, other), a, b, link, dx, dz };
    }
  }

  const plats = spaces.filter((s) => s.kind === PLATFORM);
  const shapes = station.shapes;
  for (let k = 0, n = planner.under_shapes?.() ?? 0; k < n; k++) {
    if (late()) yield;
    const S = readShape(planner.under_shape!(k));
    shapes.push(S);
    for (const q of S.platforms) {
      const p = plats.find((s) => s.plan && Math.hypot(s.cx - q.cx, s.cz - q.cz) < 0.01 && Math.abs(s.y0 - q.y) < 0.01);
      if (p) Object.assign(p, { side: q.side, edge: q.edge, axis: frameOf(q).axis, one: q.one });
    }
  }
  /**
   * Over the street (an elevated station, kta-core subway.rs F_ABOVE): its platform, concourse,
   * bridges and the street exits that climb to them. Their shell (roof, windows, cladding,
   * structure) is render/aboveground.ts'; here the floors, stairs, screen doors, tracks, gates,
   * signs and the concourse's inside, as underground.
   */
  const aloft = (q: { y0: number; y1: number }) => Math.max(q.y0, q.y1) > 0.3 && Math.min(q.y0, q.y1) > -0.05;
  /** Somewhere to stand on a platform: its middle, or the middle of one of two side platforms. */
  const standOn = (p: Rect & { y0: number }) => {
    const off = sidePlat(p) ? (edgeOf(p) + p.hx) / 2 - 0.6 : 0;
    return { x: p.cx + Math.cos(p.yaw) * off, z: p.cz - Math.sin(p.yaw) * off, yaw: p.yaw, y: p.y0 };
  };
  const concs = spaces.filter((s) => s.kind === CONCOURSE), allConcs = all.filter((s) => s.kind === CONCOURSE);
  const plat = plats[0], conc = allConcs[0];
  const nearest = <T extends Rect>(list: T[], x: number, z: number) => {
    let best = list[0], bd = Infinity;
    for (const q of list) {
      const d = (q.cx - x) ** 2 + (q.cz - z) ** 2;
      if (d < bd) { bd = d; best = q; }
    }
    return best;
  };
  // Each platform's station (F_STATION nearest its centre): name, line, finish.
  const feats: { x: number; z: number; line: number; name: number }[] = [];
  for (let i = 0; i < F.length; i += 7) if (F[i] === F_STATION) feats.push({ x: F[i + 1], z: F[i + 3], line: F[i + 5], name: F[i + 6] });
  const halls: Hall[] = plats.map((p) => {
    const f = feats.length ? feats.reduce((a, b) => (Math.hypot(b.x - p.cx, b.z - p.cz) < Math.hypot(a.x - p.cx, a.z - p.cz) ? b : a)) : null;
    const def = stationDef(f ? game.map_name(f.name) : '', f?.line);
    // the box's own line (a transfer station has one box per line); 서울역's first box is Line 4
    const code = f && def.lines.some((l) => l.n === f.line) ? f.line : def.box ?? f?.line ?? 2;
    const rail = code === 30 || code === 31;
    // The AREX / Gyeongui-Jungang hall of a station both call at: one line per track (unless
    // each has a platform of its own there).
    const both = f && [30, 31].every((n) => feats.some((q) => q.line === n && stationDef(game.map_name(q.name)).name === def.name && Math.hypot(q.x - f.x, q.z - f.z) < 600));
    const pair = rail && !both && def.lines.some((l) => l.n === 30) && def.lines.some((l) => l.n === 31);
    const ln = def.lines.find((l) => l.n === code) ?? (rail ? def.lines.find((l) => l.n === 30 || l.n === 31) : undefined) ?? def.lines[0];
    const L = LINES[ln.n] ?? LINES[2];
    const g = new THREE.Group();
    g.name = `hall ${def.name}`;
    return { plat: p, def, ln, L, pair, color: pair ? AREX : L.color, look: lookOf(def.name, ln.n), group: g };
  });
  const platIndex = new Map(plats.map((p, i) => [p, i] as [Space, number]));
  const hallAt = (x: number, z: number) => halls[platIndex.get(nearest(plats, x, z))!];
  /** A box's top hall (its halls stack under one another; the street exits land on the top one). */
  const topHall = (p: Rect) => allConcs.filter((q) => inRect(q, p.cx, p.cz, 0)).sort((a, b) => b.y0 - a.y0)[0] ?? nearest(allConcs, p.cx, p.cz);
  /** The place on a planned station's floor nearest a point (a hall's middle may lie outside its outline, or in a wall). */
  const standing = (p: { x: number; z: number; yaw: number; y: number }) => {
    for (let k = 0; k < 900; k++) {
      const a = k * 2.399963, d = 0.9 * Math.sqrt(k), x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d, [u, v, f] = game.under_point(x, z, p.y + 0.3, 0.9);
      if (Math.abs(f - p.y) < 0.3 && Math.hypot(u - x, v - z) < 0.01) return { ...p, x, z };
    }
    return p;
  };
  station.stops = halls.map((h) => {
    const c = topHall(h.plat);
    const p = standOn(h.plat), q = { x: c.cx, z: c.cz, yaw: c.yaw, y: c.y0 };
    return { name: h.def.name, line: h.ln.n, platform: h.plat.plan ? standing(p) : p, concourse: c.plan ? standing(q) : q };
  });
  if (late()) yield;
  // Shops: each box's units from the lease register (its own line's; lines with no box of their
  // own go to the station's first box), laid along the free hall walls: boxes built out from
  // the wall into the hall, as in the photographs of the real ones. A station the register has nothing for,
  // or whose official map was read and has no room for one (MAP_SHOPS), gets none, and never more than there.
  const shopPlan = planShops(spaces, W, F, halls.map((h) => {
    const same = halls.filter((o) => o.def.name === h.def.name);
    const data = [...stationShops(h.def.name)];
    let list = data.filter(([n]) => n === h.ln.n);
    if (MAP_SHOPS.get(h.def.name) === 0) data.length = list.length = 0;
    if (same[0] === h) list = list.concat(data.filter(([n]) => !same.some((o) => o.ln.n === n)));
    let seed = 2166136261;
    for (const ch of h.def.name + h.ln.no) seed = Math.imul(seed ^ ch.charCodeAt(0), 16777619) >>> 0;
    const R = rng(seed);
    const units: ShopUnit[] = list.slice(0, MAP_SHOPS.get(h.def.name) ?? list.length).map(([, trade, area]) => ({ trade, area }));
    // mix the trades along the hall
    for (let i = units.length - 1; i > 0; i--) {
      const j = Math.floor(R() * (i + 1));
      [units[i], units[j]] = [units[j], units[i]];
    }
    return { x: h.plat.cx, z: h.plat.cz, seed, units: h.plat.plan ? [] : [{ trade: 'vending', area: 0 }, ...units, { trade: 'locker', area: 0 }] };
  }));
  station.platform = standOn(plat);
  station.concourse = { x: conc.cx, z: conc.cz, yaw: conc.yaw, y: conc.y0 };
  // A solid box in space s's frame: centre (lx, lz), half sizes, top height. Only the data run
  // registers them (a hall built later for its meshes lays the same boxes out again).
  let registering = true;
  const solid = (s: Rect, level: number, lx: number, lz: number, hx: number, hz: number, top: number) => {
    if (!registering) return;
    station.solids.push(level, top);
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) station.solids.push(...toWorld(s, lx + a * hx, lz + b * hz));
  };

  if (late()) yield;
  // Street stair openings: the stair from its open end to the portal (entrance.ts walls it);
  // a deep exit's further flights are underground.
  const CANOPY = ENT.OPEN;
  for (const s of all.filter((q) => q.kind === EXIT_STAIR && q.open && !aloft(q))) {
    const [x, z] = toWorld(s, 0, -s.hz + CANOPY / 2);
    station.holes.push({ cx: x, cz: z, yaw: s.yaw, hx: s.hx + 0.02, hz: CANOPY / 2 });
  }
  for (let i = 0; i < F.length; i += 7) if (F[i] === F_PORTAL) station.holes.push({ cx: F[i + 1], cz: F[i + 3], yaw: F[i + 4], hx: F[i + 5], hz: F[i + 6] });
  // flights that come up through the street onto a planned station's platform in the open
  for (const p of plansOf) for (const s of p.stairs ?? []) {
    const top = p.floors.find((f) => f.id === s.to);
    if (!top?.open) continue;
    const at = (h: number) => {
      const i = s.path.findIndex((q, k) => k + 1 < s.path.length && Math.min(q[2], s.path[k + 1][2]) <= h && Math.max(q[2], s.path[k + 1][2]) > h);
      if (i < 0) return null;
      const [a, b] = [s.path[i], s.path[i + 1]], t = (h - a[2]) / (b[2] - a[2]);
      return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    };
    const a = at(-2.6) ?? s.path[0], b = at(0.1);
    if (!b) continue;
    station.holes.push({ cx: (a[0] + b[0]) / 2, cz: (a[1] + b[1]) / 2, yaw: Math.atan2(b[0] - a[0], b[1] - a[1]), hx: s.w / 2 + 0.05, hz: Math.hypot(b[0] - a[0], b[1] - a[1]) / 2 });
  }
  for (const p of plansOf) for (const e of p.exits ?? []) {
    if (!e.road) continue;
    const [b, a] = e.path.slice(-2);
    station.doors.push({ cx: a[0], cz: a[1], yaw: Math.atan2(a[0] - b[0], a[1] - b[1]), hx: e.w / 2, hz: 0.5, y: a[2] });
  }
  const holesAt = rectIndex(station.holes);
  /** The escalators one rides (F_RIDE) and the walkways: middle, floor, half length. */
  const rides: number[][] = [], belts: number[][] = [];
  for (let i = 0; i < F.length; i += 7) if (F[i] === F_RIDE || F[i] === F_WALKWAY) (F[i] === F_RIDE ? rides : belts).push([F[i + 1], F[i + 2], F[i + 3], F[i + 5] / 2]);
  station.openAt = (x, z) => holesAt(x, z).some((h) => inRect(h, x, z, 0.4));
  // Wells through the floors: platform stairs and escalators, each from its foot (y0) up to the
  // floor at its top (y1); `head`: how far below that floor it opens into it (see WELL_RISE).
  interface Well extends Rect { y0: number; y1: number; head: number; esc: boolean }
  const wells: Well[] = [];
  const headOf = (rise: number) => (Math.abs(rise) <= WELL_RISE ? Infinity : WELL_HEAD);
  for (const s of spaces.filter((q) => q.kind === PLAT_STAIR)) wells.push({ cx: s.cx, cz: s.cz, yaw: s.yaw, hx: s.hx, hz: s.hz, y0: s.y0, y1: s.y1, head: headOf(s.y1 - s.y0), esc: false });
  for (let i = 0; i < F.length; i += 7) {
    if (F[i] !== F_ESCALATOR) continue;
    wells.push({ cx: F[i + 1], cz: F[i + 3], yaw: F[i + 4], hx: 1.15, hz: F[i + 5] / 2, y0: F[i + 2], y1: F[i + 2] + F[i + 6], head: headOf(F[i + 6]), esc: true });
  }
  const wellsAt = rectIndex(wells);
  const spacesAt = rectIndex(spaces);
  const wellY = (w: Well, lz: number) => w.y0 + (w.y1 - w.y0) * Math.min(1, Math.max(0, (lz + w.hz) / (2 * w.hz)));
  /** The floor at y has an opening here: a flight comes down through it. */
  const topHole = (x: number, z: number, y: number) =>
    wellsAt(x, z).some((w) => Math.abs(w.y1 - y) < 0.4 && inRect(w, x, z, -0.05) && wellY(w, toLocal(w, x, z)[1]) > y - w.head) ||
    // an elevated station's street stair coming up into its concourse (Underground::under_flight)
    (y > 0.3 && spacesAt(x, z).some((q) => {
      if (!(q.kind === EXIT_STAIR || (q.kind === CORRIDOR && q.y1 - q.y0 > 3)) || Math.abs(q.y1 - y) > 0.1 || !inRect(q, x, z, -0.05)) return false;
      const f = floorAt(q, toLocal(q, x, z)[1]);
      return f < y - 0.2 && f > y - q.clear;
    }));
  /** The ceiling of a hall (floor y, clear height c) is open here: a flight rises out of it. */
  const footOpen = (x: number, z: number, y: number, c: number) =>
    wellsAt(x, z).some((w) => Math.abs(w.y0 - y) < 0.4 && inRect(w, x, z, -0.05) && (w.head === Infinity || wellY(w, toLocal(w, x, z)[1]) + STAIR_CLEAR > y + c - 0.05));
  /** Ceiling of the hall a flight comes down into (a platform, or a landing of a deep station's stack). */
  const footCeil = (w: Well) => {
    const [fx, fz] = toWorld(w, 0, -w.hz + 0.5);
    const q = spacesAt(fx, fz).find((o) => (o.kind === PLATFORM || o.kind === LANDING) && Math.abs(o.y0 - w.y0) < 0.4 && inRect(o, fx, fz, 0.05));
    return w.y0 + (q ? q.clear : H_PLATFORM);
  };
  /**
   * Top of the wall (else `top`) that passes (x, z) beside a platform flight: it stops at the floor
   * the flight climbs to, and beside an open well it goes all the way up there, so the well is lined
   * with one wall from the steps to the balustrade.
   */
  const stairTop = (x: number, z: number, top: number) => {
    const q = spacesAt(x, z).find((o) => o.kind === PLAT_STAIR && inRect(o, x, z, 0.05));
    if (!q) return top;
    const up = Math.max(q.y0, q.y1);
    return headOf(q.y1 - q.y0) === Infinity ? up : Math.min(top, up);
  };
  // A street stair (or a transfer ramp rising out of a hall) that comes down through a passage
  // or hall (crosses it below its slab): the flat space has no ceiling over the flight (matches
  // Underground::stair_through).
  const streetStairs = spaces.filter((q) => q.kind === EXIT_STAIR);
  const throughs = spaces.filter((q) => q.kind === EXIT_STAIR || (q.kind === CORRIDOR && q.y0 !== q.y1));
  const throughsAt = rectIndex(throughs);
  const streetStairsAt = rectIndex(streetStairs);
  const stairThrough = (s: Space, x: number, z: number) =>
    s.level === 0 && s.y0 === s.y1 && s.kind !== EXIT_STAIR && s.kind !== PLAT_STAIR &&
    throughsAt(x, z).some((t) => {
      if (!inRect(t, x, z, 0.05)) return false;
      const f = floorAt(t, toLocal(t, x, z)[1]);
      return f > s.y0 + 0.4 && f < s.y0 + s.clear + 0.6;
    });

  // ---------------------------------------------------------------- which hall owns what
  if (late()) yield;
  // Every triangle and sign belongs to the box whose platform centre is nearest (ties to the lower
  // index): each hall's meshes are built on their own, when the player comes near it (`run`).
  const PC = 560;
  const platCells = new Map<number, number[]>();
  const cellKey = (i: number, j: number) => (i + 4096) * 8192 + (j + 4096);
  plats.forEach((p, h) => {
    const k = cellKey(Math.floor(p.cx / PC), Math.floor(p.cz / PC));
    const v = platCells.get(k);
    if (v) v.push(h);
    else platCells.set(k, [h]);
  });
  /** The box whose platform centre is nearest (x, z): rings of PC-sized cells outwards. */
  const ownerOf = (x: number, z: number) => {
    let best = -1, bd = Infinity;
    const ci = Math.floor(x / PC), cj = Math.floor(z / PC);
    for (let k = 0; k < 40; k++) {
      // (a cell k rings out is at least (k - 1) PC away)
      if (best >= 0 && (k - 1) * PC > Math.sqrt(bd)) break;
      for (let i = ci - k; i <= ci + k; i++) {
        const edge = i === ci - k || i === ci + k;
        for (let j = cj - k; j <= cj + k; j += edge ? 1 : 2 * k) {
          const v = platCells.get(cellKey(i, j));
          if (!v) continue;
          // (squared distances: Math.hypot per triangle was most of the time spent here)
          for (const h of v) {
            const dx = plats[h].cx - x, dz = plats[h].cz - z, d = dx * dx + dz * dz;
            if (d < bd || (d === bd && h < best)) { bd = d; best = h; }
          }
        }
      }
    }
    if (best < 0) {
      plats.forEach((p, h) => {
        const d = (p.cx - x) ** 2 + (p.cz - z) ** 2;
        if (d < bd) { bd = d; best = h; }
      });
    }
    return best;
  };
  /** The other platforms from the nearest to platform h outwards. */
  const others: { h: number; x: number; z: number; d: number }[][] = [];
  const around = (h: number) => (others[h] ??= plats.map((p, k) => ({ h: k, x: p.cx, z: p.cz, d: Math.hypot(p.cx - plats[h].cx, p.cz - plats[h].cz) })).filter((o) => o.h !== h).sort((a, b) => a.d - b.d));
  /** `ownerOf(x, z) === only`: a platform more than twice as far from `only` as the point is cannot be nearer. */
  const owned = (only: number, x: number, z: number) => {
    const p = plats[only], dx = p.cx - x, dz = p.cz - z, d2 = dx * dx + dz * dz, reach = 2 * Math.sqrt(d2) + 0.01;
    const O = around(only);
    for (let i = 0; i < O.length && O[i].d <= reach; i++) {
      const o = O[i], ex = o.x - x, ez = o.z - z, e2 = ex * ex + ez * ez;
      if (e2 < d2 || (e2 === d2 && o.h < only)) return false;
    }
    return true;
  };
  /**
   * Could anything within r of (x, z) belong to box `only` (a point there nearer its platform
   * centre than any other's)? Conservative: by the triangle inequality. `only` < 0: the data run.
   */
  const may = (only: number, x: number, z: number, r: number) => {
    if (only < 0) return true;
    const p = plats[only];
    const dh = Math.hypot(p.cx - x, p.cz - z);
    if (dh <= 2 * r) return true;
    // (nearest platform at least dh - 2r - 1 cm away)
    const lim = dh - 2 * r - 0.01, l2 = lim * lim;
    if (lim <= 0) return true;
    for (const o of around(only)) {
      if (o.d > 2 * dh) break;
      if ((o.x - x) ** 2 + (o.z - z) ** 2 < l2) return false;
    }
    return true;
  };
  const rad = (s: { hx: number; hz: number }) => Math.hypot(s.hx, s.hz);

  // ---------------------------------------------------------------- layout helpers (no drawing)
  const tile = 2.4;
  // Ceiling light-line reference of a point in a flat space (stationlook aRef): distance across
  // the lines, the across axis in world x / z, clear height. Lines run along the long axis.
  const flat = spaces.filter((q) => q.kind !== EXIT_STAIR && q.kind !== PLAT_STAIR);
  const flatAt = rectIndex(flat);
  const refOf = (q: Space, x: number, z: number): number[] => {
    const [lx, lz] = toLocal(q, x, z);
    const { ax, az } = axes(q.yaw);
    return q.hz >= q.hx ? [lx, ax[0], ax[1], q.clear] : [lz, az[0], az[1], q.clear];
  };
  // (halls stack: the one whose floor is at y there; any, for y on a flight)
  const spaceAt = (x: number, z: number, level: number, y?: number) =>
    flatAt(x, z).find((q) => q.level === level && inRect(q, x, z, 0.02) && (y === undefined || Math.abs(floorAt(q, toLocal(q, x, z)[1]) - y) < 0.45));
  const NOREF = [0, 0, 0, 0];
  /** Tube round (x, z) from y0 to y1: smooth normals, the cladding's uv, the ceiling reference. */
  const tube = (BW: Builder, q: Space | null, x: number, z: number, r: number, y0: number, y1: number, seg = 24, v0 = 0, piece = 0) => {
    if (BW.discard) return;
    // (whole pieces round the column: no cut tile where the cladding closes)
    const round = 2 * Math.PI * r, fit = piece ? (Math.max(1, Math.round(round / piece)) * piece) / round : 1;
    for (let i = 0; i < seg; i++) {
      const a0 = (i / seg) * Math.PI * 2, a1 = ((i + 1) / seg) * Math.PI * 2;
      const n0 = [Math.sin(a0), 0, Math.cos(a0)], n1 = [Math.sin(a1), 0, Math.cos(a1)];
      const p0 = [x + n0[0] * r, z + n0[2] * r], p1 = [x + n1[0] * r, z + n1[2] * r];
      const u0 = (a0 * r * fit) / tile, u1 = (a1 * r * fit) / tile;
      const r0 = q ? refOf(q, p0[0], p0[1]) : NOREF, r1 = q ? refOf(q, p1[0], p1[1]) : NOREF;
      const va = v0, vb = v0 + (y1 - y0) / 3.2;
      BW.quad([p0[0], y0, p0[1]], [p1[0], y0, p1[1]], [p1[0], y1, p1[1]], [p0[0], y1, p0[1]], [u0, va], [u1, va], [u1, vb], [u0, vb], [r0, r1, r1, r0], [n0, n1, n1, n0]);
    }
  };
  /** Half extent of a column for collision (its seats included). */
  const colHalf = (c: ColumnLook) => c.d / 2 + (c.seat ? 0.45 : 0.02);
  const onPlatEdge = (x: number, z: number) =>
    plats.some((p) => {
      const [lx, lz] = toLocal(p, x, z);
      return !sidePlat(p) && Math.abs(Math.abs(lx) - p.hx) < 0.05 && Math.abs(lz) <= p.hz + 0.05;
    });
  const wallTop = (x: number, z: number, floor: number, clear: number, level: number) => {
    let top = floor + clear;
    if (level === 1) top = stairTop(x, z, top); // platform stairs: the well's balustrade takes over above
    if (level === 0 && top > ENT.SOFFIT && floor < 0) top = holesAt(x, z).some((h) => inRect(h, x, z, 0.02)) ? 0 : ENT.SOFFIT;
    return Math.max(top, floor + 0.05);
  };
  if (late()) yield;
  const gateRects: Rect[] = [];
  for (let i = 0; i < F.length; i += 7) if (F[i] === F_GATES) gateRects.push({ cx: F[i + 1], cz: F[i + 3], yaw: F[i + 4], hx: F[i + 5] / 2, hz: 1.5 });
  const gatesAt = rectIndex(gateRects);
  const gateAt = (x: number, z: number) => gatesAt(x, z).some((r) => inRect(r, x, z, 0));
  // Adverts, maps, arrival boards, door numbers, benches, bins, stair LED strips (stationkit.ts).
  // One kit and one pair of trains per platform; each stair furnishes with its nearest platform.
  const allStairs = spaces.filter((q) => q.kind === EXIT_STAIR || q.kind === PLAT_STAIR);
  // each stair under the platform nearest it (worked out once, not once per platform)
  const stairsOf = new Map<Space, Space[]>();
  for (const st of allStairs) {
    const p = nearest(plats, st.cx, st.cz);
    const v = stairsOf.get(p);
    if (v) v.push(st);
    else stairsOf.set(p, [st]);
  }
  // Which way along each box lies its line's next station: from where that station's box (or its
  // map point) really is, so the direction boards and the trains agree with the map.
  const stationAt = (name: string, line: number): [number, number] | null => {
    if (!name) return null;
    const hs = halls.filter((h) => h.def.name === name);
    const h = hs.find((q) => q.ln.n === line) ?? hs[0];
    if (h) return [h.plat.cx, h.plat.cz];
    const f = feats.find((q) => stationDef(game.map_name(q.name)).name === name);
    return f ? [f.x, f.z] : null;
  };
  const zNext = halls.map((h) => {
    const ax = Math.sin(h.plat.yaw), az = Math.cos(h.plat.yaw);
    const nx = stationAt(h.ln.next, h.ln.n), pv = stationAt(h.ln.prev, h.ln.n);
    if (nx) return (nx[0] - h.plat.cx) * ax + (nx[1] - h.plat.cz) * az >= 0 ? 1 : -1;
    if (pv) return (pv[0] - h.plat.cx) * ax + (pv[1] - h.plat.cz) * az >= 0 ? -1 : 1;
    return 1;
  });
  const lineStops = (hl: Hall) => {
    const q = seqOf(hl.pair ? 31 : hl.ln.n, hl.def.name);
    return q.length ? q : [hl.def.name];
  };
  const runOf = (hl: Hall): [number, number] => {
    if (hl.pair) return [runDir(0, 31), runDir(1, 30)];
    const n = hl.ln.n, p = hl.plat;
    if (p.one !== undefined) {
      // one track beside this platform: round Line 6's loop the way it is run; of two such in one
      // station (응암, 새절) each keeps to the right of the other's; else as its own side runs
      const seq = seqOf(n, hl.def.name), i = seq.indexOf(hl.def.name), loop = LINE_LOOP[n] ?? [];
      const to = loop.indexOf(hl.def.name) > 0 ? stationAt(seq[i - 1] ?? loop[0], n) : null;
      if (to) {
        const d = (to[0] - p.cx) * Math.sin(p.yaw) + (to[1] - p.cz) * Math.cos(p.yaw) >= 0 ? 1 : -1;
        return [d, d];
      }
      const mate = halls.find((h) => h !== hl && h.plat.one !== undefined && h.ln.n === n && h.def.name === hl.def.name);
      if (!mate) return [runDir(p.one, n), runDir(p.one, n)];
      const track = (h: Hall) => toWorld(h.plat, (h.plat.one === 0 ? 1 : -1) * ((h.plat.edge ?? h.plat.hx) + 1.5), 0);
      const [ax, az] = track(hl), [bx, bz] = track(mate);
      const d = (bz - az) * Math.sin(p.yaw) - (bx - ax) * Math.cos(p.yaw) <= 0 ? 1 : -1;
      return [d, d];
    }
    return [runDir(0, n), runDir(1, n)];
  };

  // ---------------------------------------------------------------- sign faces (canvas)
  const nameBoardFor = (hl: Hall) => signTex(1024, 256, (g, w, h) => {
    const single = !hl.pair;
    g.fillStyle = '#f4f4f2';
    g.fillRect(0, 0, w, h);
    // line badges: 239 (Line 2), or A03 (AREX) and K314 (Gyeongui-Jungang)
    const no = (n: number) => hl.def.lines.find((l) => l.n === n)?.no ?? '';
    const badges: [string, string][] = single ? [[hl.color, hl.ln.no]] : [[AREX, no(31)], [GJ, no(30)]];
    badges.forEach(([col, ref], i) => {
      const bx = 110 + i * 150;
      g.fillStyle = col;
      g.beginPath();
      g.arc(bx, h / 2, single ? 82 : 66, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#fff';
      g.font = `bold ${ref.length > 3 ? 46 : 60}px ${FONT}`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(ref, bx, h / 2 + 4);
    });
    const tx = single ? 240 : 380;
    g.fillStyle = '#1b1c1d';
    g.textAlign = 'left';
    g.font = `bold ${single ? (hl.def.name.length > 4 ? 96 : 108) : 96}px ${FONT}`;
    g.fillText(hl.def.name, tx, h / 2 - 22);
    if (hl.def.sub) {
      // the sub-name in brackets after the name, smaller (충정로 (무악대 조양캠입구))
      const nw = g.measureText(hl.def.name).width;
      const t = `(${hl.def.sub})`, room = w - 24 - (tx + nw + 16);
      let px = single ? 46 : 40;
      do g.font = `bold ${px}px ${FONT}`;
      while (g.measureText(t).width > room && (px -= 2) > 22);
      g.fillText(t, tx + nw + 16, h / 2 - 22);
    }
    g.font = `${single ? 48 : 40}px ${FONT}`;
    g.fillStyle = '#4a4c4e';
    g.fillText(`${hl.def.en}  ${hl.def.hanja}`, tx + 4, h / 2 + 70);
  });
  /**
   * What the boards of a hall say. `line`: another of its lines (the pair hall has one per track).
   */
  const boardLine = (hl: Hall, line = hl.ln.n): BoardLine => {
    const l = hl.def.lines.find((q) => q.n === line) ?? hl.ln, L = LINES[l.n] ?? hl.L;
    const en = (n: string) => (n ? stationDef(n).en : '');
    return { color: hl.pair ? (l.n === 30 ? GJ : AREX) : L.color, badge: L.badge, no: l.no, name: hl.def.name, sub: hl.def.sub, en: hl.def.en, hanja: hl.def.hanja, prev: l.prev, prevEn: en(l.prev), next: l.next, nextEn: en(l.next) };
  };
  /** The same with the neighbours swapped where a reader facing `yaw + PI` has the next station on his left. */
  const facing = (b: BoardLine, pi: number, yaw: number): BoardLine => {
    const p = plats[pi];
    const right = Math.cos(yaw) * Math.sin(p.yaw) - Math.sin(yaw) * Math.cos(p.yaw);
    return right * zNext[pi] >= 0 ? b : { ...b, prev: b.next, prevEn: b.nextEn, next: b.prev, nextEn: b.prevEn };
  };
  /** Transfer boards: x, floor y, z, the reader's way, line ahead, line behind. At a bend the boards of two ways
   *  would hang through each other: a later one comes nearer its reader until it is clear. */
  let xferBoards: number[][] | null = null;
  const placeBoards = () => {
    const TS = game.under_transfer_signs(), L: number[][] = [];
    for (let i = 0; i < TS.length; i += 8) {
      const [bx, y, bz, yaw, line, from, place] = TS.subarray(i, i + 7), [ux, uz] = [Math.sin(yaw), Math.cos(yaw)];
      const hits = (x: number, z: number) => L.some((b) => {
        if (Math.abs(b[1] - y) > 1 || Math.hypot(b[0] - x, b[2] - z) > 3.6) return false;
        const [vx, vz] = [Math.sin(b[3]), Math.cos(b[3])], d = ux * vz - uz * vx, rx = b[0] - x, rz = b[2] - z;
        if (Math.abs(d) < 0.15) return Math.abs(rx * ux + rz * uz) < 1;
        // (boards lie across the ways: along (uz, -ux) and (vz, -vx))
        const t = (rx * vx + rz * vz) / (uz * vx - ux * vz), w = -(rx * ux + rz * uz) / (vz * ux - vx * uz);
        return Math.abs(t) < 1.8 && Math.abs(w) < 1.8;
      });
      let back = place === 2 ? 1.9 : 0;
      for (let k = 0; k < 8 && hits(bx - ux * back, bz - uz * back); k++) back += 0.6;
      L.push([bx - ux * back, y, bz - uz * back, yaw, Math.round(line), Math.round(from)]);
    }
    return L;
  };
  /** Colours of the other lines that call at a hall's station (transfer belts and column rings). */
  const othersOf = (hl: Hall) => [...new Set(hl.def.lines.filter((l) => l.n !== hl.ln.n && !(hl.pair && l.n >= 30)).map((l) => LINES[l.n]?.color).filter((c): c is string => !!c && c !== hl.color))].slice(0, 2);
  const closedTexMake = () => signTex(512, 192, (g, w, h) => {
    g.fillStyle = '#f4f4f2';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#c8281e';
    g.fillRect(0, 0, w, 16);
    g.fillStyle = '#1b1c1d';
    g.font = `bold 56px ${FONT}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('출입 통제', w / 2, 64);
    g.font = `30px ${FONT}`;
    g.fillStyle = '#4a4c4e';
    g.fillText('연결 통로 공사 중 · No entry', w / 2, 130);
  });
  /** Way-out numbers of each hall (its exit boards), low to high. */
  const exitsOf = halls.map(() => new Set<number>());
  for (let i = 0; i < F.length; i += 7) if (F[i] === F_EXIT_SIGN) exitsOf[platIndex.get(nearest(plats, F[i + 1], F[i + 3]))!]?.add(Math.round(F[i + 5]));

  // ---------------------------------------------------------------- the hall builder
  /** Made once, shared by every hall run. */
  let mats: Mats | null = null;
  let mouthsShown = true;
  const getMats = () => {
    if (!mats) {
      mats = makeMats();
      mats.void.visible = mouthsShown;
    }
    return mats;
  };
  /** Finishes that differ by station (sim/stationlooks.ts): one material per key, kept. */
  const dynMats = new Map<string, THREE.Material>();
  /** Per platform: index of its first name-board column in the data run (boards alternate faces map-wide). */
  const nameColStart: number[] = [];
  /** Per shop: the random state its build starts from (stationshops.ts). */
  const shopRng: number[] = [];
  const DISCARD = new Builder(true);
  /** Finish materials by when a hall last asked for them; past KEEP_FINISHES, those no hall wears are let go. */
  const dynUsed = new Map<string, number>(), KEEP_FINISHES = 28;
  let dynTick = 0;

  /**
   * One run over every station's layout. `only` < 0, the data run (once, at the start): nothing
   * is drawn; the solid boxes, the breakable panes, the shops' points and clerks are registered.
   * `only` = h: hall h's meshes: every piece that could have a triangle nearest platform h is laid
   * out (the rest skipped), and only those triangles kept; nothing is registered.
   * Canvas faces made by a hall run are drawn a slice at a time near its end; a run let go before
   * then still draws them (some are kept and shared by later halls).
   */
  function* run(only: number): Generator<void, RunOut, void> {
    const paints: (() => void)[] = [];
    try {
      return yield* runBody(only, paints);
    } finally {
      paint.queue = null;
      while (paints.length) paints.shift()!();
    }
  }
  /** Run `f` with canvas drawing queued on `q` (render/paintlater.ts; never across a yield: runs interleave). */
  const queued = <T,>(q: (() => void)[], f: () => T): T => {
    paint.queue = q;
    try {
      return f();
    } finally {
      paint.queue = null;
    }
  };
  function* runBody(only: number, paints: (() => void)[]): Generator<void, RunOut, void> {
    const vis = only >= 0;
    const M = vis ? queued(paints, getMats) : null;
    let B: Record<MatKey, Builder>;
    if (M) B = Object.fromEntries(Object.keys(M).map((k) => [k, new Builder()])) as Record<MatKey, Builder>;
    else {
      // every pane of the shared glass registers (its builder draws nothing)
      STATION_GLASS.clear();
      const glass = new Builder(true);
      tapGlassBuilder(glass, STATION_GLASS);
      B = new Proxy({} as Record<MatKey, Builder>, { get: (_, k) => (k === 'glass' ? glass : DISCARD) });
    }
    // Finishes that differ by station (sim/stationlooks.ts): claddings, floors, ceilings, colours.
    const dyn = new Map<string, Builder>();
    const dynB = (key: string, make: () => THREE.Material, withRef = false) => {
      if (!vis) return DISCARD;
      let b = dyn.get(key);
      if (!b) {
        dynUsed.set(key, ++dynTick);
        if (!dynMats.has(key)) {
          const m = queued(paints, make);
          m.userData.keep = true;
          dynMats.set(key, m);
        }
        b = new Builder();
        b.withRef = withRef;
        dyn.set(key, b);
      }
      return b;
    };
    // Banded tiles carry the line's colour; the other claddings are shared by every box.
    const finOf = (h: Hall, f: Finish) => {
      const band = lineBanded(f) ? h.color : '';
      return dynB(`fin|${f}|${band}`, () => finishMaterial(f, band), true);
    };
    // A floor mirrors continuous light lines whole; rows of troffers, a vault or hung tubes less,
    // and each kind of ceiling lights it more or less evenly (kinds of equal light share a floor).
    const floorOf = (k: FloorKind, ck: CeilKind) => {
      const { sheen, pool } = CEILS[ck];
      return dynB(`floor|${k}|${sheen}|${pool}`, () => withPool(pool, () => floorMaterial(k, sheen)), true);
    };
    const ceilOf = (k: CeilKind) => dynB(`ceil|${k}`, () => ceilMaterial(k));
    const inlayB = () => dynB('inlay', inlayMaterial, true);
    const paintB = (key: string, color: THREE.ColorRepresentation, rough = 0.45, layer: number = TEX.SEAT, amount = 1) => dynB(`paint|${key}`, () => objTex(new THREE.MeshStandardMaterial({ color, roughness: rough }), { layer, scale: 2, amount }));
    /** Painted plaster: undersides of the flights, shaft faces, slab edges. */
    const plaster = () => paintB('plaster', 0xc6c5c0, 0.72, TEX.RENDER, 0.12);
    /** A stripe or belt of a line's colour (even paint; the header's enamel panels are bandOf). */
    const stripeOf = (color: string) => paintB(`stripe${color}`, color, 0.42, TEX.SEAT, 0.35);
    /** Escalators, walkways, their posts (render/stationpassage.ts). */
    const fittings = (): PassageMats => ({
      steel: B.steel, glass: B.glass,
      rubber: dynB('rubber', () => objTex(new THREE.MeshStandardMaterial({ color: 0x1c1d1e, roughness: 0.55 }), { layer: TEX.CABLE, scale: 2 })),
      tread: dynB('tread', treadMaterial, true), pallet: dynB('pallet', palletMaterial), post: dynB('post', postMaterial),
    });
    const bandOf = (color: string) => dynB(`band|${color}`, () => objTex(new THREE.MeshStandardMaterial({ color, roughness: 0.5 }), { layer: TEX.ENAMEL, scale: 0.8 }));

    /**
     * Column of a box (sim/stationlooks.ts): square or round, in its cladding, with its contact
     * shade; round ones stand in a steel shoe, and may carry a ring of seats or a band of dark tiles.
     */
    const column = (hl: Hall, c: ColumnLook, q: Space, x: number, z: number, y0: number, h: number, accent = false) => {
      if (!vis) return;
      const fin = accent && c.accent ? c.accent : c.finish;
      const BW = finOf(hl, fin);
      const piece = fin in WALLS ? WALLS[fin as keyof typeof WALLS].w : 0;
      const { ax, az } = axes(q.yaw);
      const w = c.d;
      if (c.round) {
        const r = w / 2;
        tube(BW, q, x, z, r, y0, y0 + h, 24, 0, piece);
        tube(B.steel, null, x, z, r + 0.02, y0, y0 + 0.14);
        tube(B.steel, null, x, z, r + 0.015, y0 + h - 0.1, y0 + h);
        if (c.cap) tube(paintB('capTile', 0x1d1b1a, 0.3, TEX.TILE), null, x, z, r + 0.006, y0 + h - 0.62, y0 + h - 0.34);
        if (c.seat) {
          // a steel ring on a dark drum, eight moulded seats facing outwards
          const R = r + 0.34;
          tube(B.dark, null, x, z, r + 0.1, y0, y0 + 0.36);
          const ring = new THREE.CylinderGeometry(R + 0.08, R + 0.08, 0.045, 28).toNonIndexed();
          ring.translate(x, y0 + 0.385, z);
          B.steel.extra.push(ring);
          const seat = paintB('seatBlue', 0x2a62a8, 0.35);
          for (let i = 0; i < 8; i++) {
            const a = (i / 8) * Math.PI * 2 + q.yaw + Math.PI / 8;
            const [dx, dz] = [Math.sin(a), Math.cos(a)];
            seat.box(x + dx * R, y0 + 0.44, z + dz * R, a, 0.44, 0.07, 0.4);
            seat.box(x + dx * (r + 0.1), y0 + 0.62, z + dz * (r + 0.1), a, 0.44, 0.36, 0.06);
          }
        }
      } else {
        const cs = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [x + (ax[0] * i + az[0] * j) * (w / 2), z + (ax[1] * i + az[1] * j) * (w / 2)]);
        for (let i = 0; i < 4; i++) {
          const a = cs[(i + 1) % 4], b = cs[i];
          const ra = refOf(q, a[0], a[1]), rb = refOf(q, b[0], b[1]);
          const u0 = i * (w / tile), u1 = u0 + w / tile, v1 = h / 3.2;
          BW.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y0 + h, b[1]], [a[0], y0 + h, a[1]], [u0, 0], [u1, 0], [u1, v1], [u0, v1], [ra, rb, rb, ra]);
        }
        // a black plinth where the mop goes
        B.dark.box(x, y0 + 0.06, z, q.yaw, w + 0.02, 0.12, w + 0.02);
      }
      // rings of the lines' colours above head height
      if (c.bands && h > 2.9) {
        (c.bands === true ? [hl.color, ...othersOf(hl)] : c.bands.map((n) => LINES[n].color)).forEach((col, i) => {
          const a = y0 + 2.62 - i * 0.17, e = a + (i ? 0.13 : 0.15);
          if (c.round) tube(stripeOf(col), null, x, z, w / 2 + 0.006, a, e);
          else stripeOf(col).box(x, (a + e) / 2, z, q.yaw, w + 0.012, e - a, w + 0.012);
        });
      }
      const k = ((0.7 + 0.9) * (c.seat ? w + 0.9 : w)) / 0.7 / 2;
      const ps = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [x + (ax[0] * i + az[0] * j) * k, y0 + 0.009, z + (ax[1] * i + az[1] * j) * k]);
      B.aoPad.quad(ps[0], ps[3], ps[2], ps[1], [0, 0], [0, 1], [1, 1], [1, 0]);
    };
    /** A flat strip on a floor, in the frame of space q (inlays: mirrors the lights like the slabs). */
    const strip = (BF: Builder, q: Space, lx0: number, lz0: number, lx1: number, lz1: number, y: number) => {
      if (BF.discard) return;
      const c = [toWorld(q, lx0, lz0), toWorld(q, lx1, lz0), toWorld(q, lx1, lz1), toWorld(q, lx0, lz1)];
      const P = c.map(([x, z]) => [x, y, z]);
      const U = [[lx0, lz0], [lx1, lz0], [lx1, lz1], [lx0, lz1]].map(([a, b]) => [a / tile, b / tile]);
      const R = c.map(([x, z]) => refOf(q, x, z));
      BF.quad(P[0], P[3], P[2], P[1], U[0], U[3], U[2], U[1], [R[0], R[3], R[2], R[1]]);
    };

    /** A stretch of a passage's vault: an arch between the walls, a tube along each springing, the ends closed over it. */
    const archOver = (q: Space, BC: Builder, z0: number, dz: number, end0: boolean, end1: boolean) => {
      // curved shoulders over the ledges and a nearly flat crown between them
      const top = q.y0 + q.clear, A = Math.min(0.85, q.hx * 0.4), pts: [number, number, number, number][] = [];
      for (let k = 0; k <= 6; k++) { const a = (k / 6) * (Math.PI / 2); pts.push([-q.hx + 0.16 + A * (1 - Math.cos(a)), top - ARCH + (ARCH - 0.05) * Math.sin(a), Math.cos(a) / A, -Math.sin(a) / ARCH]); }
      pts.push([0, top, 0, -1]);
      for (let k = 6; k >= 0; k--) pts.push([-pts[k][0], pts[k][1], -pts[k][2], pts[k][3]]);
      const n = pts.length - 1, len = [0];
      for (let i = 0; i < n; i++) len.push(len[i] + Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]));
      const { ax } = axes(q.yaw), nm = pts.map(([, , a, b]) => { const m = Math.hypot(a, b); return [(ax[0] * a) / m, b / m, (ax[1] * a) / m]; });
      for (let i = 0; i < n; i++) {
        const [xa, ya] = pts[i], [xb, yb] = pts[i + 1], c = [toWorld(q, xa, z0), toWorld(q, xb, z0), toWorld(q, xb, z0 + dz), toWorld(q, xa, z0 + dz)], Y = [ya, yb, yb, ya];
        const P = c.map(([x, z], k) => [x, Y[k], z]);
        // (u: metres from the nearer foot, where the tubes are)
        const [ua, ub] = [Math.min(len[i], len[n] - len[i]) / tile, Math.min(len[i + 1], len[n] - len[i + 1]) / tile];
        BC.quad(P[0], P[1], P[2], P[3], [ua, z0 / tile], [ub, z0 / tile], [ub, (z0 + dz) / tile], [ua, (z0 + dz) / tile], undefined, [nm[i], nm[i + 1], nm[i + 1], nm[i]]);
      }
      for (const [on, zz] of [[end0, z0], [end1, z0 + dz]] as const) if (on) overArch(q, [[-q.hx, pts[0][1]], ...pts, [q.hx, pts[0][1]]] as [number, number][], zz, top);
      for (const e of [-1, 1]) {
        // the ledge the tubes lie on
        const [x, z] = toWorld(q, e * (q.hx - 0.13), z0 + dz / 2), [lx, lz] = toWorld(q, e * (q.hx - 0.2), z0 + dz / 2);
        B.steel.box(x, top - ARCH - 0.015, z, q.yaw, 0.26, 0.03, dz);
        B.lamp.box(lx, top - ARCH + 0.045, lz, q.yaw, 0.05, 0.05, dz - 0.06);
      }
    };
    /** 녹사평's upper hall: a barrel over its whole width, and in the middle a drum of green glass under a dome of daylight. */
    const barrelOver = function* (q: Space, BC: Builder) {
      const top = q.y0 + q.clear, R = Math.min(4.6, q.hx - 1), bay = R + 0.6, N = 20, P: [number, number][] = [];
      for (let i = 0; i <= N; i++) { const x = -q.hx + (2 * q.hx * i) / N; P.push([x, top + BARREL * Math.sqrt(1 - Math.min(1, (x / q.hx) ** 2 * 0.985))]); }
      P[0][1] = P[N][1] = top;
      const len = [0];
      for (let i = 0; i < N; i++) len.push(len[i] + Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]));
      const { ax } = axes(q.yaw), nm = P.map(([x, y]) => { const a = -x / (q.hx * q.hx), b = -(y - top) / (BARREL * BARREL) - 1e-3, m = Math.hypot(a, b); return [(ax[0] * a) / m, b / m, (ax[1] * a) / m]; });
      for (const [z0, z1] of [[-q.hz, -bay], [bay, q.hz]]) {
        const n = Math.ceil((z1 - z0) / 2), d = (z1 - z0) / n;
        for (let j = 0; j < n; j++) {
          if (late()) yield;
          for (let i = 0; i < N; i++) {
            const za = z0 + j * d, zb = za + d, c = [toWorld(q, P[i][0], za), toWorld(q, P[i + 1][0], za), toWorld(q, P[i + 1][0], zb), toWorld(q, P[i][0], zb)], Y = [P[i][1], P[i + 1][1], P[i + 1][1], P[i][1]];
            const V = c.map(([x, z], k) => [x, Y[k], z]), [ua, ub] = [0.5 + (len[i] - len[N] / 2) / tile, 0.5 + (len[i + 1] - len[N] / 2) / tile];
            BC.quad(V[0], V[1], V[2], V[3], [ua, za / tile], [ub, za / tile], [ub, zb / tile], [ua, zb / tile], undefined, [nm[i], nm[i + 1], nm[i + 1], nm[i]]);
          }
        }
        for (const zz of [z0, z1]) overArch(q, P, zz, top);
      }
      // the middle bay: flat boards round the ring, the drum, the dome
      const M = 40, flat = ceilOf('cream'), DR = dynB('domeDrum', () => finishMaterial('enamelTeal', '#000000')), DO = dynB('dome', () => new THREE.MeshBasicMaterial({ map: domeTex(), color: new THREE.Color(1.5, 1.5, 1.5) }));
      const h = 1.7, rise = 1.5, at = (r: number, a: number) => toWorld(q, Math.sin(a) * r, Math.cos(a) * r);
      const edge = (a: number): [number, number] => { const s = Math.sin(a), c = Math.cos(a), k = Math.min(q.hx / Math.max(1e-6, Math.abs(s)), bay / Math.max(1e-6, Math.abs(c))); return [s * k, c * k]; };
      // (the corners of the bay are among the rays)
      const A = Array.from({ length: M }, (_, k) => (k / M) * 2 * Math.PI), cor = Math.atan2(q.hx, bay);
      A.push(cor, Math.PI - cor, Math.PI + cor, 2 * Math.PI - cor);
      A.sort((a, b) => a - b);
      for (let k = 0; k < A.length; k++) {
        const a = A[k], b = k + 1 < A.length ? A[k + 1] : A[0] + 2 * Math.PI, ea = edge(a), eb = edge(b), ia: [number, number] = [Math.sin(a) * R, Math.cos(a) * R], ib: [number, number] = [Math.sin(b) * R, Math.cos(b) * R];
        const W = [ia, ea, eb, ib].map(([x, z]) => { const [wx, wz] = toWorld(q, x, z); return [wx, top, wz]; }), U = [ia, ea, eb, ib].map(([x, z]) => [x / tile + 0.5, z / tile]);
        flat.quad(W[0], W[1], W[2], W[3], U[0], U[1], U[2], U[3], undefined, [DOWN, DOWN, DOWN, DOWN]);
        flat.quad(W[3], W[2], W[1], W[0], U[3], U[2], U[1], U[0], undefined, [DOWN, DOWN, DOWN, DOWN]);
      }
      for (let k = 0; k < M; k++) {
        const a = (k / M) * 2 * Math.PI, b = ((k + 1) / M) * 2 * Math.PI, m = (a + b) / 2, w = 2 * R * Math.sin(Math.PI / M);
        const [x, z] = at(R, m), yaw = q.yaw + m;
        DR.box(x, top + h / 2, z, yaw, w + 0.02, h, 0.1, tile, 3.2);
        B.steel.box(x, top + 0.02, z, yaw, w + 0.03, 0.14, 0.18);
        B.lamp.box(...((([lx, lz]) => [lx, top + h - 0.12, lz]) (at(R - 0.12, m)) as [number, number, number]), yaw, w, 0.05, 0.05);
        for (let i = 0; i < 6; i++) {
          const [ta, tb] = [i / 6, (i + 1) / 6].map((t) => (t * Math.PI) / 2), p = (t: number, g: number) => { const [px, pz] = at(R * Math.cos(t), g); return [px, top + h + rise * Math.sin(t), pz]; };
          const uv = (t: number, g: number) => [0.5 + 0.5 * Math.cos(t) * Math.sin(g), 0.5 + 0.5 * Math.cos(t) * Math.cos(g)];
          DO.quad(p(ta, b), p(ta, a), p(tb, a), p(tb, b), uv(ta, b), uv(ta, a), uv(tb, a), uv(tb, b));
        }
      }
    };
    /** Closes the end of a raised ceiling: plaster from its line `L` ([across, y]) up to `top`, or down to it. */
    const overArch = (q: Space, L: [number, number][], zz: number, top: number) => {
      const PL = plaster();
      for (let i = 0; i + 1 < L.length; i++) {
        const [a, b] = [toWorld(q, L[i][0], zz), toWorld(q, L[i + 1][0], zz)];
        for (const f of [0, 1]) {
          const [p, u] = f ? [b, a] : [a, b], g = Math.hypot(u[0] - p[0], u[1] - p[1]) || 1, N = [(p[1] - u[1]) / g, 0, (u[0] - p[0]) / g];
          const [yp, yu] = f ? [L[i + 1][1], L[i][1]] : [L[i][1], L[i + 1][1]];
          const [y0, y1, y2, y3] = [Math.min(yp, top), Math.min(yu, top), Math.max(yu, top), Math.max(yp, top)], [up, uu] = f ? [-L[i + 1][0], -L[i][0]] : [L[i][0], L[i + 1][0]];
          PL.quad([p[0], y0, p[1]], [u[0], y1, u[1]], [u[0], y2, u[1]], [p[0], y3, p[1]], [up / tile, y0 / tile], [uu / tile, y1 / tile], [uu / tile, y2 / tile], [up / tile, y3 / tile], undefined, [N, N, N, N]);
        }
      }
    };

    // -------------------------------------------------------------- floors and ceilings
    const P = vis ? 'hall ' : 'data ';
    phase = P + 'floors';
    if (vis) for (const s of spaces) {
      if (late()) yield;
      if (s.plan) continue;
      if (s.kind === SHOP) continue; // floor, ceiling and walls of a bay are the shop's own (stationshops.ts)
      if (!may(only, s.cx, s.cz, rad(s) + 2)) continue;
      // (a transfer passage steeper than 1:4 is a stair: subway.rs TRANSFER_STAIR)
      const steep = s.kind === CORRIDOR && Math.abs(s.y1 - s.y0) > 0.5 * s.hz;
      const stair = s.kind === EXIT_STAIR || s.kind === PLAT_STAIR || steep;
      const lk = hallAt(s.cx, s.cz).look;
      const onPlat = s.kind === PLATFORM;
      // stair flights are granite whatever the hall is paved with
      const pk = s.pass?.look;
      const fk = pk?.floor ?? (onPlat ? lk.pfloor ?? lk.floor : lk.floor);
      const ck = s.kind === PLAT_STAIR ? lk.ceil : pk?.ceil ?? (onPlat ? lk.pceil ?? lk.ceil : lk.ceil);
      const fm = floorOf(stair && fk === 'setts' ? 'granite' : fk, ck);
      const cm = ceilOf(ck);
      // (two arms of a passage lie over each other at a bend: the first of them floors and roofs it)
      const si = spaces.indexOf(s), arms = s.pass && Math.abs(s.y1 - s.y0) < 0.01 ? spaces.filter((q, k) => k < si && q.pass && Math.abs(q.y1 - q.y0) < 0.01 && Math.abs(q.y0 - s.y0) < 0.05 && Math.hypot(q.cx - s.cx, q.cz - s.cz) < rad(q) + rad(s)) : [];
      const lift = s.kind === CORRIDOR ? 0.004 : 0; // overlaps at the concourse mouths
      // (the end of an arm reaches a little over the flight that goes down beside it: open there)
      const down = s.pass && Math.abs(s.y1 - s.y0) < 0.01 ? spaces.filter((q) => q.pass && Math.abs(q.y1 - q.y0) > 0.1 && Math.abs(Math.max(q.y0, q.y1) - s.y0) < 0.1 && Math.hypot(q.cx - s.cx, q.cz - s.cz) < rad(q) + rad(s)) : [];
      /** A cell of floor or ceiling less what an earlier arm (and, on the floor, a flight going down) covers: convex pieces. */
      const parts = (x0: number, z0: number, w: number, d: number, floor: boolean): [number, number][][] => {
        let L: [number, number][][] = [[[x0, z0], [x0 + w, z0], [x0 + w, z0 + d], [x0, z0 + d]]];
        for (const q of floor ? [...arms, ...down] : arms) {
          const [mx, mz] = toWorld(s, x0 + w / 2, z0 + d / 2), [u, v] = toLocal(q, mx, mz), far = Math.hypot(w, d) / 2;
          if (Math.abs(u) > q.hx + far || Math.abs(v) > q.hz + far) continue;
          const next: [number, number][][] = [];
          for (let P of L) {
            for (const [k, sg, h] of [[0, 1, q.hx], [0, -1, q.hx], [1, 1, q.hz], [1, -1, q.hz]] as const) {
              // cut along one side of q: the outer piece stays, the inner one goes on
              const out: [number, number][] = [], inn: [number, number][] = [];
              const D = P.map(([a, b]) => { const [x, z] = toWorld(s, a, b); return sg * toLocal(q, x, z)[k] - h; });
              for (let i = 0; i < P.length; i++) {
                const m = (i + 1) % P.length;
                if (D[i] >= 0) out.push(P[i]);
                if (D[i] <= 0) inn.push(P[i]);
                if (D[i] * D[m] < 0) { const t = D[i] / (D[i] - D[m]), c: [number, number] = [P[i][0] + (P[m][0] - P[i][0]) * t, P[i][1] + (P[m][1] - P[i][1]) * t]; out.push(c); inn.push(c); }
              }
              if (area(out) > 1e-5) next.push(out);
              P = inn;
              if (area(P) <= 1e-5) break;
            }
          }
          L = next;
        }
        return L;
      };
      const area = (P: [number, number][]) => { let a = 0; for (let i = 0; i < P.length; i++) { const [p, q] = [P[i], P[(i + 1) % P.length]]; a += p[0] * q[1] - q[0] * p[1]; } return Math.abs(a) / 2; };
      /** Lays a convex piece of floor (`up`) or ceiling; `y` by the place along the space. */
      const lay = (BF: Builder, P: [number, number][], up: boolean, y: (lz: number) => number, uv: (lx: number, lz: number) => number[]) => {
        const Q = up ? [P[0], ...P.slice(1).reverse()] : P, C = Q.map(([a, b]) => { const [x, z] = toWorld(s, a, b); return [x, y(b), z]; }), U = Q.map(([a, b]) => uv(a, b)), R = up ? C.map(([x, , z]) => refOf(s, x, z)) : null;
        for (let k = 1; k + 1 < Q.length; k += 2) { const e = Math.min(k + 2, Q.length - 1); BF.quad(C[0], C[k], C[k + 1], C[e], U[0], U[k], U[k + 1], U[e], R ? [R[0], R[k], R[k + 1], R[e]] : undefined); }
      };
      if (stair) {
        // Steps of ~0.16 m rise; tread + dark nosing strip. Each tread sits on the collision ramp
        // at its centre, so feet neither float nor sink on average.
        const rise = s.y1 - s.y0;
        const n = Math.max(2, Math.round(Math.abs(rise) / 0.16));
        const run = (2 * s.hz) / n;
        const h = Math.abs(rise) / n;
        // (beside the escalators one rides, where a flight has them)
        const treads: [number, number][] = [[-s.hx + 0.01, s.hx - 0.01]];
        if (s.pass) for (const [ex, ey, ez] of rides) {
          if (Math.abs(ey - Math.min(s.y0, s.y1)) > 0.3 || !inRect(s, ex, ez, 0)) continue;
          const u = toLocal(s, ex, ez)[0];
          treads.splice(0, 1, [-s.hx + 0.01, u - 1.17], [u + 1.17, s.hx - 0.01]);
        }
        for (let i = treads.length; i--;) if (treads[i][1] - treads[i][0] < 0.12) treads.splice(i, 1);
        const x0 = treads[0]?.[0] ?? -s.hx, x1 = treads[treads.length - 1]?.[1] ?? s.hx;
        for (let k = 0; k < n; k++) {
          const lz = -s.hz + (k + 0.5) * run;
          const yt = s.y0 + (rise * (k + 0.5)) / n;
          for (const [u0, u1] of treads) {
            const [tx, tz] = toWorld(s, (u0 + u1) / 2, lz);
            fm.box(tx, yt - h / 2, tz, s.yaw, u1 - u0, h + 0.01, run + 0.01, tile);
            const [nx, nz] = toWorld(s, (u0 + u1) / 2, lz + (rise > 0 ? -run / 2 + 0.04 : run / 2 - 0.04));
            B.nosing.box(nx, yt + 0.003, nz, s.yaw, u1 - u0 - 0.08, 0.008, 0.05, 0.3);
          }
        }
        // sloped soffit under the flight (seen from the platform below the concourse well; a
        // climbing street stair's is aboveground.ts', seen from the street)
        if (!(s.kind === EXIT_STAIR && aloft(s))) {
          const len = Math.hypot(2 * s.hz, rise);
          const g = new THREE.BoxGeometry(s.hx * 2, 0.25, len).toNonIndexed();
          const [x, z] = toWorld(s, 0, 0);
          g.rotateX(-Math.atan2(rise, 2 * s.hz)).rotateY(s.yaw).translate(x, (s.y0 + s.y1) / 2 - h - 0.14, z);
          plaster().extra.push(g);
        }
        // handrails along both sides
        for (const hx of [x0 + 0.08, x1 - 0.08]) {
          const a = toWorld(s, hx, -s.hz), b = toWorld(s, hx, s.hz);
          const ya = s.y0 + 0.9, yb = s.y1 + 0.9;
          const len = Math.hypot(b[0] - a[0], b[1] - a[1], yb - ya);
          const g = new THREE.CylinderGeometry(0.025, 0.025, len, 8).toNonIndexed();
          const dir = new THREE.Vector3(b[0] - a[0], yb - ya, b[1] - a[1]).normalize();
          g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir));
          g.translate((a[0] + b[0]) / 2, (ya + yb) / 2, (a[1] + b[1]) / 2);
          B.steel.extra.push(g);
        }
      } else {
        // Flat floor on a 1 m grid; concourse cells over a well are cut. (A transfer ramp's floor
        // slopes along it.)
        // (side platforms: a strip either side of the track trench)
        const strips = onPlat && sidePlat(s) ? [[-s.hx, -edgeOf(s)], [edgeOf(s), s.hx]] : [[-s.hx, s.hx]];
        const nz = Math.max(1, Math.ceil((2 * s.hz) / 1)), dz = (2 * s.hz) / nz;
        for (const [sx0, sx1] of strips) {
        const nx = Math.max(1, Math.ceil((sx1 - sx0) / 1));
        const dx = (sx1 - sx0) / nx;
        for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
          if (j === 0 && late()) yield;
          const lx0 = sx0 + i * dx, lz0 = -s.hz + j * dz;
          const [mx, mz] = toWorld(s, lx0 + dx / 2, lz0 + dz / 2);
          if (topHole(mx, mz, floorAt(s, lz0 + dz / 2))) continue;
          // joints run with the space, not with the map's north
          if (!arms.length && !down.length) {
            const ya = floorAt(s, lz0) + lift, yb = floorAt(s, lz0 + dz) + lift, a = toWorld(s, lx0, lz0), b = toWorld(s, lx0 + dx, lz0), c = toWorld(s, lx0 + dx, lz0 + dz), d = toWorld(s, lx0, lz0 + dz);
            fm.quad([a[0], ya, a[1]], [d[0], yb, d[1]], [c[0], yb, c[1]], [b[0], ya, b[1]], [lx0 / tile, lz0 / tile], [lx0 / tile, (lz0 + dz) / tile], [(lx0 + dx) / tile, (lz0 + dz) / tile], [(lx0 + dx) / tile, lz0 / tile], [refOf(s, a[0], a[1]), refOf(s, d[0], d[1]), refOf(s, c[0], c[1]), refOf(s, b[0], b[1])]);
          } else for (const P of parts(lx0, lz0, dx, dz, true)) lay(fm, P, true, (lz) => floorAt(s, lz) + lift, (a, b) => [a / tile, b / tile]);
        }
        }
      }
      // Ceiling (not over platform stairs: they open into the concourse well; nor over an
      // elevated platform or a climbing street stair: aboveground.ts roofs them).
      if (s.kind === PLAT_STAIR) continue;
      if (aloft(s) && (s.kind === PLATFORM || s.kind === EXIT_STAIR)) continue;
      const zc0 = s.kind === EXIT_STAIR && s.open ? -s.hz + CANOPY : -s.hz;
      const nzc = Math.max(1, Math.ceil(s.hz - zc0)), dzc = (s.hz - zc0) / nzc;
      const nxc = Math.max(1, Math.ceil(2 * s.hx)), dxc = (2 * s.hx) / nxc;
      // (a vault stops where another arm of the passage crosses: flat trays over the crossing)
      const crossed = (j: number) => [0.02, 0.5, 0.98].some((f) => [-1, -0.5, 0, 0.5, 1].some((e) => {
        const [x, z] = toWorld(s, e * (s.hx - 0.05), zc0 + (j + f) * dzc);
        return spacesAt(x, z).some((q) => q !== s && q.pass && Math.abs(q.y0 - s.y0) < 0.05 && Math.abs(q.y1 - s.y0) < 0.05 && inRect(q, x, z));
      }));
      // (whether the pitched ceiling is open to a stair at slice j)
      const cut = (j: number) => { const [x, z] = toWorld(s, 0.5, zc0 + (j + 0.5) * dzc); return j < 0 || j >= nzc || footOpen(x, z, s.y0, s.clear); };
      // (a barrel only where nothing lies over the hall; the others have plain cream boards)
      const barrel = ck === 'barrel' && s.kind === CONCOURSE && s.y0 + s.clear + BARREL < -1 && !spaces.some((q) => q !== s && q.y0 > s.y0 + 1 && q.y0 < s.y0 + s.clear + BARREL + 0.5 && Math.hypot(q.cx - s.cx, q.cz - s.cz) < 20);
      if (barrel) yield* barrelOver(s, cm);
      const cb = pk?.vault ? ceilOf('beige') : ck === 'barrel' && !barrel ? ceilOf('cream') : cm;
      for (let j = 0; j < nzc; j++) for (let i = 0; i < nxc; i++) {
        if (i === 0 && (j & 7) === 7 && late()) yield;
        const lz0 = zc0 + j * dzc, lx0 = -s.hx + i * dxc;
        const [mx, mz] = toWorld(s, lx0 + dxc / 2, lz0 + dzc / 2);
        if (barrel) break;
        if (!stair && footOpen(mx, mz, s.y0, s.clear)) continue; // ceiling open to the wells rising out of the hall
        if (stairThrough(s, mx, mz)) continue;
        if (onPlat && sidePlat(s) && Math.abs(lx0 + dxc / 2) + dxc / 2 < edgeOf(s) + 0.02) continue; // over the tracks (a panel that reaches the platform's edge is kept: no gap over the doors): the tunnel soffit
        let ya = floorAt(s, lz0) + s.clear, yb = floorAt(s, lz0 + dzc) + s.clear;
        if (s.kind === EXIT_STAIR) {
          ya = Math.min(ya, ENT.SOFFIT);
          yb = Math.min(yb, ENT.SOFFIT);
        }
        if (pk?.vault && s.hz > 4 && Math.abs(s.y1 - s.y0) < 0.01 && !crossed(j)) {
          if (i === 0) archOver(s, cm, lz0, dzc, j === 0 || crossed(j - 1), j === nzc - 1 || crossed(j + 1));
          continue;
        }
        if (ck === 'gable' && onPlat) {
          // a pitched roof between the column rows, into the empty height over the platform; flat boards beside it
          const flat = s.y0 + s.clear - 0.45, gy = (x: number) => flat + GABLE * (1 - Math.min(1, Math.abs(x) / GABLE_HW)), lxm = lx0 + dxc / 2, up = Math.abs(lxm) < GABLE_HW;
          const c = [toWorld(s, lx0, lz0), toWorld(s, lx0 + dxc, lz0), toWorld(s, lx0 + dxc, lz0 + dzc), toWorld(s, lx0, lz0 + dzc)], y = up ? [gy(lx0), gy(lx0 + dxc), gy(lx0 + dxc), gy(lx0)] : [flat, flat, flat, flat];
          // (u from the middle of a slope: its fitting lies there)
          const ur = (x: number) => 0.5 + ((Math.abs(x) - GABLE_HW / 2) * Math.hypot(1, GABLE / GABLE_HW)) / tile, U = [[lx0, lz0], [lx0 + dxc, lz0], [lx0 + dxc, lz0 + dzc], [lx0, lz0 + dzc]].map(([a, b]) => [up ? ur(a) : a / tile, b / tile]);
          (up ? cm : ceilOf('plasterVault')).quad([c[0][0], y[0], c[0][1]], [c[1][0], y[1], c[1][1]], [c[2][0], y[2], c[2][1]], [c[3][0], y[3], c[3][1]], U[0], U[1], U[2], U[3]);
          if (lx0 <= 0.5 && lx0 + dxc > 0.5) {
            const [x, z] = toWorld(s, 0, lz0 + dzc / 2);
            B.steel.box(x, flat + GABLE - 0.1, z, s.yaw, 0.16, 0.09, dzc);
            for (const e of [-1, 1]) { const [ex, ez] = toWorld(s, e * GABLE_HW, lz0 + dzc / 2); B.steel.box(ex, flat - 0.03, ez, s.yaw, 0.12, 0.1, dzc); }
            for (const [on, zz] of [[cut(j - 1), lz0], [cut(j + 1), lz0 + dzc]] as const) if (on) overArch(s, [[-GABLE_HW, flat], [0, flat + GABLE], [GABLE_HW, flat]], zz, flat);
          }
          continue;
        }
        if (VAULTED(ck) && onPlat) {
          // a barrel vault between the column rows, flat panels beside it
          const lxm = lx0 + dxc / 2;
          if (Math.abs(lxm) > VAULT_HW) {
            const y = s.y0 + s.clear - VAULT_DROP;
            const c = [toWorld(s, lx0, lz0), toWorld(s, lx0 + dxc, lz0), toWorld(s, lx0 + dxc, lz0 + dzc), toWorld(s, lx0, lz0 + dzc)];
            const U = [[lx0, lz0], [lx0 + dxc, lz0], [lx0 + dxc, lz0 + dzc], [lx0, lz0 + dzc]].map(([a, b]) => [a / tile + 0.5, b / tile]);
            ceilOf(VAULTED(lk.ceil) ? 'panelLong' : lk.ceil).quad([c[0][0], y, c[0][1]], [c[1][0], y, c[1][1]], [c[2][0], y, c[2][1]], [c[3][0], y, c[3][1]], U[0], U[1], U[2], U[3]);
          } else {
            const vy = (lx: number) => s.y0 + s.clear - VAULT_DROP + VAULT_DROP * Math.cos((Math.PI / 2) * Math.min(1, Math.abs(lx) / VAULT_HW));
            for (let h2 = 0; h2 < 2; h2++) {
              const a0 = lx0 + (h2 * dxc) / 2, a1 = a0 + dxc / 2;
              const c = [toWorld(s, a0, lz0), toWorld(s, a1, lz0), toWorld(s, a1, lz0 + dzc), toWorld(s, a0, lz0 + dzc)];
              const U = [[a0, lz0], [a1, lz0], [a1, lz0 + dzc], [a0, lz0 + dzc]].map(([a, b]) => [a / tile, b / tile]);
              cm.quad([c[0][0], vy(a0), c[0][1]], [c[1][0], vy(a1), c[1][1]], [c[2][0], vy(a1), c[2][1]], [c[3][0], vy(a0), c[3][1]], U[0], U[1], U[2], U[3]);
            }
            // light lines along the springing
            for (const e of [lx0, lx0 + dxc]) {
              if (Math.abs(Math.abs(e) - VAULT_HW) > 0.01) continue;
              const [x, z] = toWorld(s, e, lz0 + dzc / 2);
              B.lamp.box(x, s.y0 + s.clear - VAULT_DROP - 0.03, z, s.yaw, 0.14, 0.05, dzc - 0.04);
            }
          }
          continue;
        }
        // ceiling uv: light lines run along the space's long axis
        if (!arms.length) {
          const a = toWorld(s, lx0, lz0), b = toWorld(s, lx0 + dxc, lz0), c = toWorld(s, lx0 + dxc, lz0 + dzc), d = toWorld(s, lx0, lz0 + dzc), x1 = lx0 + dxc, z1 = lz0 + dzc;
          const uv = (p: number, q: number) => (s.hz >= s.hx ? [p / tile + 0.5, q / tile] : [q / tile + 0.5, p / tile]);
          cb.quad([a[0], ya, a[1]], [b[0], ya, b[1]], [c[0], yb, c[1]], [d[0], yb, d[1]], uv(lx0, lz0), uv(x1, lz0), uv(x1, z1), uv(lx0, z1));
        } else for (const P of parts(lx0, lz0, dxc, dzc, false)) lay(cb, P, false, (lz) => ya + ((yb - ya) * (lz - lz0)) / dzc, (a, b) => (s.hz >= s.hx ? [a / tile + 0.5, b / tile] : [b / tile + 0.5, a / tile]));
      }
      // Open ceiling: fluorescent lines hung under the slab every 2.4 m, a duct and pipes above them.
      if (ck === 'open' && !stair) {
        const along = s.hz >= s.hx;
        const L = along ? s.hz : s.hx, Wd = along ? s.hx : s.hz;
        const at = (across: number, run: number) => (along ? toWorld(s, across, run) : toWorld(s, run, across));
        const yaw = along ? s.yaw : s.yaw + Math.PI / 2;
        const top = s.y0 + s.clear;
        const seg = 4, n = Math.max(1, Math.round((2 * L) / seg)), dl = (2 * L) / n;
        for (let j = 0; j < n; j++) {
          const run = -L + (j + 0.5) * dl;
          const clear = (across: number) => {
            const [x, z] = at(across, run);
            return !footOpen(x, z, s.y0, s.clear);
          };
          for (let across = -Math.floor((Wd - 0.3) / 2.4) * 2.4; across <= Wd - 0.3; across += 2.4) {
            if (!clear(across)) continue;
            const [x, z] = at(across, run);
            B.lamp.box(x, top - 0.52, z, yaw, 0.05, 0.05, dl - 0.25);
            B.dark.box(x, top - 0.47, z, yaw, 0.1, 0.05, dl - 0.05);
            B.steel.box(x, top - 0.22, z, yaw, 0.015, 0.45, 0.015);
          }
          for (const [across, w, hgt, drop] of [[-1.2, 0.7, 0.36, 0.2], [1.2, 0.16, 0.16, 0.12], [1.5, 0.1, 0.1, 0.1], [3.6, 0.5, 0.3, 0.18]] as const) {
            if (Math.abs(across) > Wd - 0.5 || !clear(across)) continue;
            const [x, z] = at(across, run);
            B.steel.box(x, top - drop - hgt / 2, z, yaw, w, hgt, dl + 0.01, 1.2);
          }
        }
      }
    }

    // -------------------------------------------------------------- walls
    phase = P + 'walls';
    // Platform long edges are screen doors (drawn below), not walls.
    // Every box and its passages wear the finish of their station.
    const wallFor = (x: number, z: number, onStair = false, platform = false) => {
      const h = hallAt(x, z);
      return finOf(h, onStair ? h.look.stair ?? h.look.wall : platform ? h.look.pwall ?? h.look.wall : h.look.wall);
    };
    // Printed faces: planes merged per sheet (a hall's boards are a few draw calls, not one each).
    const faces = new Map<THREE.Texture, { b: Builder; m: THREE.MeshStandardMaterial }>();
    const faceB = (t: THREE.Texture, glow = 0.4) => {
      let f = faces.get(t);
      if (!f) faces.set(t, (f = { b: new Builder(), m: new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: new THREE.Color(glow, glow, glow), roughness: 0.4 }) }));
      return f.b;
    };
    /** A face w x h centred at (x, y, z), looking along yaw; `bow`: bent round a column of that radius behind it. */
    const plane = (BF: Builder, w: number, h: number, x: number, y: number, z: number, yaw: number, uv: readonly number[] = [0, 0, 1, 1], bow = 0) => {
      const n = bow ? 6 : 1, sx = Math.sin(yaw), cz = Math.cos(yaw);
      const at = (t: number): [number, number, number[]] => {
        if (!bow) return [x + cz * (t - 0.5) * w, z - sx * (t - 0.5) * w, [sx, 0, cz]];
        const a = yaw + ((t - 0.5) * w) / bow;
        return [x + (Math.sin(a) - sx) * bow, z + (Math.cos(a) - cz) * bow, [Math.sin(a), 0, Math.cos(a)]];
      };
      const [u0, v0, u1, v1] = uv;
      for (let i = 0; i < n; i++) {
        const [ax, az, na] = at(i / n), [bx, bz, nb] = at((i + 1) / n);
        const ua = u0 + ((u1 - u0) * i) / n, ub = u0 + ((u1 - u0) * (i + 1)) / n;
        BF.quad([ax, y - h / 2, az], [bx, y - h / 2, bz], [bx, y + h / 2, bz], [ax, y + h / 2, az], [ua, v0], [ub, v0], [ub, v1], [ua, v1], undefined, [na, nb, nb, na]);
      }
    };
    const adsB = () => dynB('ads', () => {
      const t = wallAds();
      return new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: new THREE.Color(0.85, 0.85, 0.85), roughness: 0.35 });
    });
    /** A lit advert box on a wall: steel frame, print; `lean`: tipped towards the reader (over the doors). */
    const adBox = (w: number, h: number, x: number, y: number, z: number, yaw: number, i: number, lean = 0) => {
      const [sx, cz] = [Math.sin(yaw), Math.cos(yaw)];
      if (!lean) {
        B.steel.box(x + sx * 0.04, y, z + cz * 0.04, yaw, w + 0.1, h + 0.1, 0.08);
        plane(adsB(), w, h, x + sx * 0.083, y, z + cz * 0.083, yaw, adUv(i));
        return;
      }
      const gb = new THREE.BoxGeometry(w + 0.08, h + 0.08, 0.1).toNonIndexed(), gf = new THREE.PlaneGeometry(w, h).toNonIndexed();
      const uv = gf.getAttribute('uv') as THREE.BufferAttribute, [u0, v0, u1, v1] = adUv(i);
      for (let k = 0; k < uv.count; k++) uv.setXY(k, u0 + uv.getX(k) * (u1 - u0), v0 + uv.getY(k) * (v1 - v0));
      gf.translate(0, 0, 0.053);
      for (const g of [gb, gf]) g.rotateX(lean).rotateY(yaw).translate(x, y, z);
      B.steel.extra.push(gb);
      adsB().extra.push(gf);
    };
    /** Name plate sheets of a hall, by which neighbour stands on the right. */
    const beltTexs = new Map<string, THREE.Texture>();
    const beltTex = (hl: Hall, pi: number, yaw: number, line?: number) => {
      const b = facing(boardLine(hl, line), pi, yaw);
      const k = `${pi}|${b.color}|${b.next}`;
      let t = beltTexs.get(k);
      if (!t) beltTexs.set(k, (t = queued(paints, () => beltFace(b, hl.look.belt === 'wing'))));
      return t;
    };
    const BELT_Y = 2.3, BELT_H = 0.28;
    /** The name plate of the belt and the neighbours' captions either side, on a wall facing yaw at (x, z), floor y. */
    const namePlate = (hl: Hall, pi: number, x: number, y: number, z: number, yaw: number, line?: number) => {
      const BF = faceB(beltTex(hl, pi, yaw, line), 0.05), [sx, cz] = [Math.sin(yaw), Math.cos(yaw)];
      const off = (d: number, u = 0): [number, number] => [x + sx * d + cz * u, z + cz * d - sx * u];
      const Y = y + BELT_Y;
      if (hl.look.belt === 'wing') {
        // a blade with one upright edge and a point, the striped tips narrowing (sheet: left 3/8)
        const w = 0.78, h = 1.5, pts: [number, number][] = [[1, 0], [1, 1], [0.58, 1], [0, 0.54], [0, 0.4], [0.62, 0]];
        const P = pts.map(([u, v]) => { const [px, pz] = off(0.03, (u - 0.5) * w); return [px, Y + (v - 0.5) * h, pz]; });
        const U = pts.map(([u, v]) => [u * 0.375, v]);
        BF.quad(P[0], P[1], P[2], P[3], U[0], U[1], U[2], U[3]);
        BF.quad(P[0], P[3], P[4], P[5], U[0], U[3], U[4], U[5]);
        for (const [e, v0] of [[-1, 0.83], [1, 0.66]] as const) {
          const [px, pz] = off(0.022, e * (w / 2 + 0.9));
          plane(BF, 1.7, BELT_H, px, Y, pz, yaw, [0.385, v0, 0.995, v0 + 0.15]);
        }
      } else {
        // a rounded plate on a rim of the line's colour
        const w = 2.1, h = 0.62, n = 8;
        const edge: [number, number][] = [];
        for (const e of [1, -1]) for (let i = 0; i <= n; i++) {
          const a = -Math.PI / 2 + (i / n) * Math.PI;
          edge.push([e * (w / 2 - h / 2 + Math.cos(a) * (h / 2)), e * Math.sin(a) * (h / 2)]);
        }
        const at = ([u, v]: [number, number], d: number) => { const [px, pz] = off(d, u); return [px, Y + v, pz]; };
        const uv = ([u, v]: [number, number]) => [u / w + 0.5, 0.25 + 0.75 * (v / h + 0.5)];
        for (let i = 1; i + 1 < edge.length; i++) {
          const [a, b, c] = [edge[0], edge[i], edge[i + 1]];
          BF.quad(at(a, 0.045), at(b, 0.045), at(c, 0.045), at(c, 0.045), uv(a), uv(b), uv(c), uv(c));
        }
        // its edge
        const BE = stripeOf(boardLine(hl, line).color);
        for (let i = 0; i < edge.length; i++) {
          const a = edge[i], b = edge[(i + 1) % edge.length];
          BE.quad(at(a, 0), at(b, 0), at(b, 0.045), at(a, 0.045), [0, 0], [0.1, 0], [0.1, 0.05], [0, 0.05]);
        }
        for (const e of [-1, 1]) {
          const [px, pz] = off(0.022, e * (w / 2 + 0.72));
          plane(BF, 1.4, BELT_H, px, Y, pz, yaw, e < 0 ? [0, 0.005, 0.5, 0.245] : [0.5, 0.005, 1, 0.245]);
        }
      }
    };
    /** The belt along a wall from a to b (its face looks along yaw), floor y: the line's own band, the transfer lines' thinner ones over it. */
    const belt = (hl: Hall, a: [number, number], b: [number, number], y: number, yaw: number, line?: number) => {
      if (hl.look.belt === 'capsule') return; // (its plate and captions stand alone)
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]), mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, along = Math.atan2(b[0] - a[0], b[1] - a[1]);
      stripeOf(boardLine(hl, line).color).box(mx, y + BELT_Y, mz, along, 0.036, BELT_H, len);
      othersOf(hl).forEach((c, i) => stripeOf(c).box(mx, y + BELT_Y + BELT_H / 2 + 0.075 + i * 0.13, mz, along, 0.03, 0.11, len));
      void yaw;
    };
    let adI = 0;
    // The panels at the bends of the passages (in the colour of the line ahead, an arrow the way
    // it turns), on the wall the walker comes up to; found first, for the adverts to keep off them.
    const bends: { x: number; z: number; y: number; yaw: number; line: number; right: boolean }[] = [];
    if (vis) {
      const L = game.under_links(), P = game.under_link_paths();
      for (let k = 0, o = 0; k * 8 < L.length; k++) {
        const [a, b, n] = [L[k * 8 + 1], L[k * 8 + 2], L[k * 8 + 7]];
        const pt = (j: number) => P.subarray((o + j) * 3, (o + j) * 3 + 3);
        for (let j = 1; j + 1 < n; j++) for (const back of [false, true]) {
          const [p0, p, p1] = back ? [pt(j + 1), pt(j), pt(j - 1)] : [pt(j - 1), pt(j), pt(j + 1)];
          const l0 = Math.hypot(p[0] - p0[0], p[2] - p0[2]), l1 = Math.hypot(p1[0] - p[0], p1[2] - p[2]);
          if (l0 < 4 || l1 < 1 || Math.abs(p[1] - p0[1]) > 0.1 || !may(only, p[0], p[2], 8)) continue;
          const [dx, dz] = [(p[0] - p0[0]) / l0, (p[2] - p0[2]) / l0], turn = (dx * (p1[2] - p[2]) - dz * (p1[0] - p[0])) / l1;
          if (Math.abs(turn) < 0.6) continue;
          const q = spaceAt(p[0], p[2], 0, p[1]);
          if (!q?.pass) continue;
          // How far the wall ahead lies, `u` to the right; the panel goes where it is flat over its width.
          const ahead = (u: number) => {
            for (let t = 0; t < 9; t += 0.05) {
              const x = p[0] + dx * t - dz * u, z = p[2] + dz * t + dx * u;
              if (!spacesAt(x, z).some((c) => c.level === 0 && Math.abs(c.y0 - p[1]) < 0.1 && Math.abs(c.y1 - p[1]) < 0.1 && inRect(c, x, z, 0.01))) return t;
            }
            return 9;
          };
          for (const u of [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.6, -1.6]) {
            const D = [-0.7, -0.35, 0, 0.35, 0.7].map((e) => ahead(u + e)), t = Math.min(...D);
            if (t > 8 || Math.max(...D) - t > 0.12) continue;
            bends.push({ x: p[0] + dx * (t - 0.13) - dz * u, z: p[2] + dz * (t - 0.13) + dx * u, y: p[1], yaw: Math.atan2(-dx, -dz), line: back ? a : b, right: turn > 0 });
            break;
          }
        }
        o += n;
      }
    }
    const passTexs = new Map<string, THREE.Texture>();
    const passTex = (k: string, make: () => THREE.Texture) => passTexs.get(k) ?? passTexs.set(k, queued(paints, make)).get(k)!;
    for (const b of bends) {
      if (!may(only, b.x, b.z, 2)) continue;
      const [sx, sz] = [Math.sin(b.yaw), Math.cos(b.yaw)], low = spaceAt(b.x + sx * 0.5, b.z + sz * 0.5, 0, b.y)?.pass?.look.rail;
      // (over a handrail the panel's lower part is left off)
      const h = low ? 1.5 : 2.4, y = b.y + (low ? 1.75 : 1.32), v0 = low ? 1 - 1.5 / 2.4 : 0;
      B.steel.box(b.x, y, b.z, b.yaw, 1.24, h + 0.04, 0.11);
      plane(faceB(passTex(`c${b.line}${b.right}`, () => cornerFace(lineMark(b.line), b.right)), 0.12), 1.2, h, b.x + sx * 0.058, y, b.z + sz * 0.058, b.yaw, [0, v0, 1, 1]);
    }
    /** A printed strip along a wall in 2.5 m lengths (each hall keeps its own part), its picture `period` metres long and read from the way side. */
    const ribbon = (BF: Builder, p: [number, number], r: [number, number], y: number, h: number, ex: number, ez: number, period: number) => {
      // (left to right as the reader sees it, who looks along -e)
      const L = Math.hypot(r[0] - p[0], r[1] - p[1]), flip = (r[0] - p[0]) * ez - (r[1] - p[1]) * ex < 0, [a, b] = flip ? [r, p] : [p, r], n = Math.ceil(L / 2.5);
      for (let i = 0; i < n; i++) {
        const t0 = i / n, t1 = (i + 1) / n, X = (t: number) => a[0] + (b[0] - a[0]) * t, Z = (t: number) => a[1] + (b[1] - a[1]) * t, u0 = (t0 * L) / period, u1 = (t1 * L) / period;
        BF.quad([X(t0), y, Z(t0)], [X(t1), y, Z(t1)], [X(t1), y + h, Z(t1)], [X(t0), y + h, Z(t0)], [u0, 0], [u1, 0], [u1, 1], [u0, 1]);
      }
    };
    const ownerHall = (q: Space) => hallAt(q.cx, q.cz);
    const dressPass = (q: Space, sg: number, x0: number, z0: number, x1: number, z1: number, f0: number, f1: number, nx: number, nz: number, len: number) => {
      const pass = q.pass!, pk = pass.look, flat = Math.abs(f1 - f0) < 0.01;
      const [ex, ez] = [nx * sg, nz * sg], yaw = Math.atan2(ex, ez), ux = (x1 - x0) / len, uz = (z1 - z0) / len, along = Math.atan2(ux, uz);
      const on = (t: number, d: number): [number, number] => [x0 + ux * t + ex * d, z0 + uz * t + ez * d];
      if (!flat || len < 0.4) return;
      // a black skirting
      const [kx, kz] = on(len / 2, 0.008);
      B.dark.box(kx, f0 + 0.06, kz, along, 0.016, 0.12, len);
      if (pk.arches) return;
      // (a wall across the way has neither band nor rail)
      const side = ex * -pass.dz + ez * pass.dx; // > 0: on the left of who walks to line b
      const lengthways = Math.abs(side) > 0.7, mark = lineMark(side < 0 ? pass.b : pass.a), BY = f0 + (pk.vault ? 2.28 : 2.4);
      // Piers of the wall's own brick, and over them a ledge whose face is the band.
      const deep = pk.piers ? 0.2 : 0.018;
      if (pk.piers) {
        const BP = finOf(ownerHall(q), pk.wall), n = Math.max(1, Math.round(len / pk.piers));
        for (let i = 0; i <= n; i++) { const [px, pz] = on(Math.min(len - 0.18, Math.max(0.18, (i * len) / n)), 0.09); BP.box(px, f0 + 1.07, pz, along, 0.18, 2.14, 0.36, tile, 3.2); }
        if (!pk.belt || !lengthways) { const [px, pz] = on(len / 2, 0.09); BP.box(px, BY, pz, along, 0.18, 0.28, len, tile, 3.2); }
      }
      if (pk.belt && lengthways) {
        const [bx, bz] = on(len / 2, deep / 2);
        stripeOf(mark.color).box(bx, BY, bz, along, deep, 0.28, len);
        const n = Math.floor(len / 5) ? Math.max(1, Math.round(len / 16)) : 0;
        for (let i = 0; i < n; i++) {
          const [px, pz] = on(((i + 0.5) * len) / n, deep + 0.004);
          plane(faceB(passTex(`b${mark.badge}`, () => passBandFace(mark)), 0.05), 4.2, 0.28, px, BY, pz, yaw);
        }
      }
      if (pk.rail && lengthways && len > 1) wallRail(B.steel, x0, z0, x1, z1, f0, ex, ez);
      const nearBend = (px: number, pz: number, r: number) => bends.some((b) => Math.abs(b.y - f0) < 0.3 && Math.hypot(b.x - px, b.z - pz) < r);
      // The mural: on the wall behind the walkway, as long as the walkway.
      const taken: [number, number][] = [];
      if (pk.mural && lengthways) for (const w of belts) {
        if (Math.abs(w[1] - f0) > 0.3 || !inRect(q, w[0], w[2], 0)) continue;
        const t = (w[0] - x0) * ux + (w[2] - z0) * uz, a = Math.max(0.3, t - w[3]), b = Math.min(len - 0.3, t + w[3]);
        // (the walkers have the other side: see the guide strips)
        const wallX = ez * Math.sin(q.yaw) - ex * Math.cos(q.yaw), wu = toLocal(q, w[0], w[2])[0];
        if (wallX > 0 !== wu > 0 || b - a < 4) continue;
        taken.push([a, b]);
        ribbon(faceB(passTex('mural', muralTex), 0.1), on(a, 0.03), on(b, 0.03), f0 + 0.72, MURAL[1], ex, ez, MURAL[0]);
        for (const y of [0.7, 0.72 + MURAL[1] + 0.02]) { const [px, pz] = on((a + b) / 2, 0.02); B.steel.box(px, f0 + y, pz, along, 0.04, 0.04, b - a); }
      }
      if (pk.ads && len > 4) {
        const n = Math.max(1, Math.floor((len - 1) / pk.ads));
        for (let i = 0; i < n; i++) {
          const t = ((i + 0.5) * len) / n, [px, pz] = on(t, 0);
          if (nearBend(px, pz, 2.2)) continue;
          taken.push([t - 1.4, t + 1.4]);
          adBox(2.4, 1.2, px, f0 + 1.58, pz, yaw, adI++);
        }
      }
      // Steel doors, cabinets, hose boxes and notices, a group every dozen metres.
      if (lengthways && len > 7 && !pk.piers) for (let k = 0, n = Math.round(len / 13) || 1; k < n; k++) {
        const kind = (k + (side < 0 ? 1 : 0)) % 3, group: [keyof typeof FITTINGS, number][] = kind === 0 ? [['hose', -0.5], ['plate', -0.5], ['poster', 0.6]] : kind === 1 ? [['cabinet', -0.48], ['cabinet', 0.48]] : [['door', 0], ['power', 1.1]];
        const t = ((k + 0.5) * len) / n + 2.6;
        if (t > len - 1.5 || taken.some(([a, b]) => t + 1.3 > a && t - 1.3 < b) || nearBend(...on(t, 0), 2.4)) continue;
        for (const [f, u] of group) {
          const [u0, v0, u1, v1, w, h, foot] = FITTINGS[f], [px, pz] = on(t + u, 0.02);
          if (f !== 'poster' && f !== 'plate') B.steel.box(px, f0 + foot + h / 2, pz, along, 0.04, h + 0.05, w + 0.05);
          const [fx, fz] = on(t + u, 0.043);
          plane(dynB('fittings', () => new THREE.MeshStandardMaterial({ map: fittingsTex(), roughness: 0.36, metalness: 0.25 })), w, h, fx, f0 + foot + h / 2, fz, yaw, [u0, v0, u1, v1]);
        }
      }
    };
    if (vis) for (let i = 0; i < W.length; i += 8) {
      if (late()) yield;
      if (ofPlan(i / 8)) continue;
      const [x0, z0, x1, z1, f0, f1, clear, level] = [W[i], W[i + 1], W[i + 2], W[i + 3], W[i + 4], W[i + 5], W[i + 6], W[i + 7]];
      const len = Math.hypot(x1 - x0, z1 - z0);
      const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
      if (!may(only, mx, mz, len / 2 + 1.5)) continue;
      // The hall on either side of the wall (front face looks along (-dz, dx)).
      const nx = -(z1 - z0) / (len || 1), nz = (x1 - x0) / (len || 1);
      const fmid = Math.abs(f1 - f0) < 0.01 ? f0 : undefined;
      const sides = [spaceAt(mx + nx * 0.3, mz + nz * 0.3, level, fmid), spaceAt(mx - nx * 0.3, mz - nz * 0.3, level, fmid)];
      if (sides.some((q) => q?.kind === SHOP)) continue;
      // contact shade on the floor along the wall's foot (flat floors)
      if (Math.abs(f1 - f0) < 0.01) {
        sides.forEach((q, i) => {
          if (!q) return;
          const sg = i === 0 ? 0.5 : -0.5, y = f0 + 0.009;
          B.ao.quad([x0, y, z0], [x1, y, z1], [x1 + nx * sg, y, z1 + nz * sg], [x0 + nx * sg, y, z0 + nz * sg], [0, 0], [1, 0], [1, 1], [0, 1]);
        });
      }
      if (level === 1 && onPlatEdge(mx, mz)) continue;
      // Over the street the platform's outer walls and the climbing exits' sides are the shell's
      // (aboveground.ts: cladding, windows, glazed balustrades).
      if (f0 > -0.05 && f1 > -0.05 && Math.max(f0, f1) > 0.3 && (level === 1 || sides.some((q) => q && (q.kind === EXIT_STAIR || q.kind === PLATFORM)) || Math.abs(f1 - f0) > 0.01 || sides.every((q) => !q || q.y0 < topHall(hallAt(mx, mz).plat).y0 - 0.1))) continue;
      // Platform walls: the line's belt with its name plates over the benches.
      if (level === 1 && Math.abs(f1 - f0) < 0.01 && len > 1) sides.forEach((q, si) => {
        if (q?.kind !== PLATFORM || Math.abs(q.y0 - f0) > 0.1 || aloft(q)) return;
        const pi = plats.indexOf(q), hl = halls[pi];
        if (!hl?.look.belt) return;
        const sg = si === 0 ? 1 : -1, yaw = Math.atan2(nx * sg, nz * sg);
        const [la, za] = toLocal(q, x0, z0), [lb, zb] = toLocal(q, x1, z1);
        const line = hl.pair ? (la + lb > 0 ? 31 : 30) : undefined;
        belt(hl, [x0, z0], [x1, z1], f0, yaw, line);
        if (Math.abs(la - lb) > 0.3) return; // (an end wall)
        const lo = Math.min(za, zb), hi = Math.max(za, zb);
        for (let lz = -q.hz + 11; lz < q.hz - 4; lz += 20) {
          if (lz - 2.4 < lo || lz + 2.4 > hi) continue;
          const [px, pz] = toWorld(q, la, lz);
          namePlate(hl, pi, px, f0, pz, yaw, line);
        }
      });
      // Passages: lit adverts along the walls, every 7 m, side by side in turn.
      if (level === 0 && Math.abs(f1 - f0) < 0.01 && len > 4.5) sides.forEach((q, si) => {
        if (q?.kind !== CORRIDOR || q.clear < 2.5 || q.pass) return;
        const sg = si === 0 ? 1 : -1, yaw = Math.atan2(nx * sg, nz * sg), k = Math.floor((len - 1) / 7) || 1;
        for (let i = 0; i < k; i++) {
          const t = (i + 0.5) / k;
          adBox(2.4, 1.2, x0 + (x1 - x0) * t, f0 + 1.6, z0 + (z1 - z0) * t, yaw, adI++);
        }
      });
      // Brick arches along the hall walls (시청 Line 2): piers every 3.6 m, a segmental arch between
      // each pair, the wall itself the back of the niche.
      const wh = hallAt(mx, mz);
      const arched = sides.some((q) => q?.pass) ? sides.some((q) => q?.pass?.look.arches) : wh.look.arches;
      if (arched && level === 0 && Math.abs(f1 - f0) < 0.01 && len >= 3 && f0 + clear <= ENT.SOFFIT + 0.01) {
        const BA = finOf(wh, sides.find((q) => q?.pass)?.pass!.look.wall ?? wh.look.wall);
        const ux = (x1 - x0) / len, uz = (z1 - z0) / len, wyaw = Math.atan2(ux, uz);
        const D = 0.16, top = f0 + clear, nb = Math.max(1, Math.round(len / 3.6)), bl = len / nb;
        sides.forEach((q, si) => {
          if (!q) return;
          const sg = si === 0 ? 1 : -1;
          const at = (t: number): [number, number] => [x0 + ux * t + nx * sg * (D / 2), z0 + uz * t + nz * sg * (D / 2)];
          for (let b = 0; b <= nb; b++) {
            const [px, pz] = at(Math.min(len - 0.25, Math.max(0.25, b * bl)));
            BA.box(px, f0 + clear / 2, pz, wyaw, D, clear, 0.5, tile, 3.2);
          }
          for (let b = 0; b < nb; b++) {
            const t0 = b * bl + 0.25, span = bl - 0.5, n = 10;
            for (let i = 0; i < n; i++) {
              const xi = ((i + 0.5) / n - 0.5) * 2;
              const ya = f0 + 1.95 + 0.6 * Math.sqrt(1 - xi * xi * 0.92);
              const [px, pz] = at(t0 + ((i + 0.5) / n) * span);
              BA.box(px, (ya + top) / 2, pz, wyaw, D, top - ya, span / n + 0.002, tile, 3.2);
            }
          }
        });
      }
      // Transfer passages: the bands of the lines ahead, handrail, skirting, adverts.
      if (level === 0) for (const [si, q] of sides.entries()) if (q?.pass && q.kind === CORRIDOR) dressPass(q, si ? -1 : 1, x0, z0, x1, z1, f0, f1, nx, nz, len);
      const BH = wallFor((x0 + x1) / 2, (z0 + z1) / 2, Math.abs(f1 - f0) > 0.01, level === 1);
      // (a wall between a passage and a hall wears each one's own cladding)
      const [BW, BV] = [0, 1].map((i) => {
        const q = sides[i] ?? sides[1 - i];
        if (!q?.pass || q.kind !== CORRIDOR) return BH;
        const e = i ? -1 : 1, pk = q.pass.look;
        return finOf(wh, pk.wallL && e * (nz * q.pass.dx - nx * q.pass.dz) > 0.7 ? pk.wallL : pk.wall);
      });
      const n = Math.max(1, Math.ceil(len / 1));
      let u = 0;
      for (let k = 0; k < n; k++) {
        const t0 = k / n, t1 = (k + 1) / n;
        const a = [x0 + (x1 - x0) * t0, z0 + (z1 - z0) * t0], b = [x0 + (x1 - x0) * t1, z0 + (z1 - z0) * t1];
        // In a street opening the granite parapet faces (entrance.ts) are the walls.
        if (level === 0 && holesAt((a[0] + b[0]) / 2, (a[1] + b[1]) / 2).some((h) => inRect(h, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0.02))) { u += len / n / tile; continue; }
        // ramps (stairs): start the wall below the step corners
        const drop = Math.abs(f1 - f0) > 0.01 ? 0.3 : 0;
        const fa = f0 + (f1 - f0) * t0 - drop, fb = f0 + (f1 - f0) * t1 - drop;
        const ta = wallTop(a[0], a[1], fa + drop, clear, level), tb = wallTop(b[0], b[1], fb + drop, clear, level);
        const du = len / n / tile;
        // Panels hang from a fixed datum so the dado band stays level on ramps.
        const v = (y: number, f: number) => (y - f) / 3.2;
        // both faces (walls separate spaces; seen from either side)
        const rf = sides.map((q) => (q ? [refOf(q, a[0], a[1]), refOf(q, b[0], b[1])] : [NOREF, NOREF]));
        BW.quad([a[0], fa, a[1]], [b[0], fb, b[1]], [b[0], tb, b[1]], [a[0], ta, a[1]], [u, v(fa, fa)], [u + du, v(fb, fb)], [u + du, v(tb, fb)], [u, v(ta, fa)], [rf[0][0], rf[0][1], rf[0][1], rf[0][0]]);
        BV.quad([b[0], fb, b[1]], [a[0], fa, a[1]], [a[0], ta, a[1]], [b[0], tb, b[1]], [u + du, 0], [u, 0], [u, v(ta, fa)], [u + du, v(tb, fb)], [rf[1][1], rf[1][0], rf[1][0], rf[1][1]]);
        u += du;
      }
    }

    // Tunnel flights (deeper than a well): a sloped soffit between the hall at the foot and the
    // opening at the top, the escalators' own side walls, and the slab edge at the opening's low end.
    // (the data run too: the balustrade glass registers its panes)
    for (const w of wells) {
      if (late()) yield;
      if (w.head === Infinity || !may(only, w.cx, w.cz, rad(w) + 2)) continue;
      const rise = w.y1 - w.y0;
      const lzAt = (y: number) => -w.hz + (2 * w.hz * (y - w.y0)) / rise;
      const lzT = Math.max(-w.hz, Math.min(w.hz, lzAt(w.y1 - w.head)));
      if (vis) {
        const cb = footCeil(w);
        const lzB = Math.max(-w.hz, Math.min(w.hz, lzAt(cb - STAIR_CLEAR)));
        const n = Math.max(1, Math.ceil(lzT - lzB));
        const dz = (lzT - lzB) / n;
        for (let j = 0; j < n; j++) {
          const za = lzB + j * dz, zb = za + dz;
          const ya = wellY(w, za) + STAIR_CLEAR, yb = wellY(w, zb) + STAIR_CLEAR;
          const a0 = toWorld(w, -w.hx, za), a1 = toWorld(w, w.hx, za), b1 = toWorld(w, w.hx, zb), b0 = toWorld(w, -w.hx, zb);
          const U = [[-w.hx, za], [w.hx, za], [w.hx, zb], [-w.hx, zb]].map(([u, v]) => [u / tile + 0.5, v / tile]);
          ceilOf(hallAt(w.cx, w.cz).look.ceil).quad([a0[0], ya, a0[1]], [a1[0], ya, a1[1]], [b1[0], yb, b1[1]], [b0[0], yb, b0[1]], U[0], U[1], U[2], U[3]);
        }
        if (w.esc) {
          // the stair beside it has walls from the core; the escalator's own sides, foot to soffit
          const BW = wallFor(w.cx, w.cz, true);
          const m = Math.max(1, Math.ceil(2 * w.hz));
          for (const sx of [-1, 1]) {
            for (let j = 0; j < m; j++) {
              const za = -w.hz + (2 * w.hz * j) / m, zb = -w.hz + (2 * w.hz * (j + 1)) / m;
              const a = toWorld(w, sx * w.hx, za), b = toWorld(w, sx * w.hx, zb);
              const fa = wellY(w, za) - 0.3, fb = wellY(w, zb) - 0.3;
              const ta = Math.min(wellY(w, za) + STAIR_CLEAR, w.y1), tb = Math.min(wellY(w, zb) + STAIR_CLEAR, w.y1);
              const du = (zb - za) / tile;
              BW.quad([a[0], fa, a[1]], [b[0], fb, b[1]], [b[0], tb, b[1]], [a[0], ta, a[1]], [0, 0], [du, 0], [du, (tb - fb) / 3.2], [0, (ta - fa) / 3.2]);
              BW.quad([b[0], fb, b[1]], [a[0], fa, a[1]], [a[0], ta, a[1]], [b[0], tb, b[1]], [du, 0], [0, 0], [0, (ta - fa) / 3.2], [du, (tb - fb) / 3.2]);
            }
          }
        }
      }
      // the opening: slab edge and balustrade across its low end, balustrades along its sides
      const o0 = toWorld(w, -w.hx, lzT), o1 = toWorld(w, w.hx, lzT);
      const len = 2 * w.hx;
      plaster().quad([o0[0], w.y1 - 0.3, o0[1]], [o1[0], w.y1 - 0.3, o1[1]], [o1[0], w.y1, o1[1]], [o0[0], w.y1, o0[1]], [0, 0], [len, 0], [len, 1], [0, 1]);
      plaster().quad([o1[0], w.y1 - 0.3, o1[1]], [o0[0], w.y1 - 0.3, o0[1]], [o0[0], w.y1, o0[1]], [o1[0], w.y1, o1[1]], [0, 0], [len, 0], [len, 1], [0, 1]);
      const rails: [number[], number[]][] = [[o0, o1], [toWorld(w, -w.hx, lzT), toWorld(w, -w.hx, w.hz)], [toWorld(w, w.hx, lzT), toWorld(w, w.hx, w.hz)]];
      for (const [a, b] of rails) {
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (l < 0.05) continue;
        const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, yaw = Math.atan2(b[0] - a[0], b[1] - a[1]);
        B.glass.box(mx, w.y1 + 0.55, mz, yaw, 0.02, 1.1, l);
        B.steel.box(mx, w.y1 + 1.12, mz, yaw, 0.06, 0.05, l);
      }
    }

    // Wells: shaft faces between the ceiling of the hall at the foot and the floor at the top,
    // glass balustrades round the opening.
    for (const w of wells) {
      if (late()) yield;
      if (w.head !== Infinity || !may(only, w.cx, w.cz, rad(w) + 2)) continue;
      const c = [toWorld(w, -w.hx, -w.hz), toWorld(w, w.hx, -w.hz), toWorld(w, w.hx, w.hz), toWorld(w, -w.hx, w.hz)];
      const yb = vis ? footCeil(w) : 0, yt = w.y1;
      // (the shaft's own faces stand just behind the wall lining a stair, clear of its plane: the
      // stair's outside it, the escalator's inside its own half)
      const out = w.esc ? -0.015 : 0.015;
      const shaft = [toWorld(w, -w.hx - out, -w.hz - 0.015), toWorld(w, w.hx + out, -w.hz - 0.015), toWorld(w, w.hx + out, w.hz + 0.015), toWorld(w, -w.hx - out, w.hz + 0.015)];
      for (let e = 0; e < 4; e++) {
        let a = shaft[e], b = shaft[(e + 1) % 4];
        const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
        plaster().quad([a[0], yb, a[1]], [b[0], yb, b[1]], [b[0], yt, b[1]], [a[0], yt, a[1]], [0, 0], [len, 0], [len, 1], [0, 1]);
        plaster().quad([b[0], yb, b[1]], [a[0], yb, a[1]], [a[0], yt, a[1]], [b[0], yt, b[1]], [0, 0], [len, 0], [len, 1], [0, 1]);
        // balustrade on the concourse: sides and the low end (e = 0 is the -z end... both ends get one
        // except where the stair arrives: the high end, +z for these rectangles)
        if (e === 2) continue;
        a = c[e];
        b = c[(e + 1) % 4];
        const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
        const yaw = Math.atan2(b[0] - a[0], b[1] - a[1]);
        B.glass.box(mx, yt + 0.55, mz, yaw, 0.02, 1.1, len);
        B.steel.box(mx, yt + 1.12, mz, yaw, 0.06, 0.05, len);
      }
    }

    /** Platform columns that carry a name board: hall, space, local position, half size, place in the map-wide list. */
    const nameCols: { hl: Hall; s: Space; sx: number; lz: number; r: number; gi: number }[] = [];
    /** Fret (번개무늬) of black granite bars round (lx, lz), half sizes a across and b along. */
    const fret = (q: Space, lx: number, lz: number, a: number, b: number, y: number) => {
      const w = 0.26, BF = inlayB();
      // a squared spiral: each bar from the last corner to the next, as fractions of the half sizes
      const pts: [number, number][] = [[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -0.45], [0.45, -0.45], [0.45, 0.45], [-0.4, 0.45]];
      for (let i = 0; i + 1 < pts.length; i++) {
        const [x0, z0] = pts[i], [x1, z1] = pts[i + 1];
        const ax0 = Math.min(x0, x1) * a - w / 2, ax1 = Math.max(x0, x1) * a + w / 2;
        const bz0 = Math.min(z0, z1) * b - w / 2, bz1 = Math.max(z0, z1) * b + w / 2;
        strip(BF, q, lx + ax0, lz + bz0, lx + ax1, lz + bz1, y + i * 0.0004);
      }
    };

    // -------------------------------------------------------------- platform: screen doors, tracks, tunnel
    phase = P + 'platforms';
    for (const [pi, s] of plats.entries()) {
      if (late()) yield;
      if (!vis) nameColStart[pi] = nameCols.length;
      if (s.plan) continue;
      // (the track bed and the tunnel run 30 m past the platform ends, the tunnel walls 5.6 m out)
      if (!may(only, s.cx, s.cz, Math.hypot(s.hx + 7, s.hz + 32))) continue;
      let gi = nameColStart[pi];
      const hall = halls[pi];
      const len = 2 * s.hz;
      const E = edgeOf(s), IN = inOf(s), sideP = sidePlat(s);
      for (const side of [-1, 1]) {
        const ex = side * E;
        // door modules: 4 doors per 20 m car, glass with steel frames, header with the line band
        const car = 20, ncar = Math.floor(len / car);
        for (let c = 0; c < ncar; c++) {
          for (let d = 0; d < 4; d++) {
            const lz = -s.hz + c * car + (d + 0.5) * (car / 4);
            // fixed glass panels either side of the opening (the sliding leaves are subwaytrain.ts')
            for (const e of [-1, 1]) {
              const [gx, gz] = toWorld(s, ex, lz + e * 1.67);
              B.glass.box(gx, s.y0 + 1.15, gz, s.yaw, 0.03, 2.3, 1.54);
            }
            if (!vis) continue;
            const [px, pz] = toWorld(s, ex, lz - car / 8);
            B.steel.box(px, s.y0 + 1.3, pz, s.yaw, 0.12, 2.6, 0.12);
            const [dx0, dz0] = toWorld(s, ex, lz - 0.9), [dx1, dz1] = toWorld(s, ex, lz + 0.9);
            B.steel.box(dx0, s.y0 + 1.15, dz0, s.yaw, 0.08, 2.3, 0.05);
            B.steel.box(dx1, s.y0 + 1.15, dz1, s.yaw, 0.08, 2.3, 0.05);
            // yellow tactile line in front of the doors
            const [tx, tz] = toWorld(s, ex - side * IN * 0.55, lz);
            B.tactile.box(tx, s.y0 + 0.006, tz, s.yaw, 0.3, 0.012, car / 4 - 0.1, 0.6);
          }
        }
        if (!vis) continue;
        // header over the doors, full length
        const [hx, hz] = toWorld(s, ex, 0);
        // AREX hall: AREX on one track, Gyeongui-Jungang on the other
        const lk = hall.look, trackLine = hall.pair ? (side > 0 ? 31 : 30) : hall.ln.n;
        const lineCol = hall.pair ? (side > 0 ? AREX : GJ) : hall.color;
        const inYaw = s.yaw + (side * IN > 0 ? -Math.PI / 2 : Math.PI / 2); // towards the platform
        const head = (d: number, lz: number) => toWorld(s, ex - side * IN * d, lz);
        bandOf(lk.fascia).box(hx, s.y0 + 2.9, hz, s.yaw, 0.2, 0.6, len);
        // the frame between the glass and the header
        B.steel.box(hx, s.y0 + 2.45, hz, s.yaw, 0.1, 0.3, len);
        if (lk.stripe) stripeOf(lineCol).box(hx, s.y0 + 2.64, hz, s.yaw, 0.215, 0.05, len);
        // the print on it: the station between its neighbours, an arrow the way this track runs
        {
          const right = Math.cos(inYaw) * Math.sin(s.yaw) - Math.sin(inYaw) * Math.cos(s.yaw);
          const dir = runOf(hall)[side > 0 ? 0 : 1];
          const b = boardLine(hall, trackLine), fwd = dir * zNext[pi] > 0;
          const [to, toEn, from, fromEn] = fwd ? [b.next, b.nextEn, b.prev, b.prevEn] : [b.prev, b.prevEn, b.next, b.nextEn];
          const lum = new THREE.Color(lk.fascia).getHSL({ h: 0, s: 0, l: 0 }, THREE.SRGBColorSpace).l;
          const HF = faceB(queued(paints, () => headerFace(b, lk.fascia, lum > 0.62 ? '#1b1d1f' : '#fff', { to, toEn, from, fromEn }, dir * right > 0)), 0.03);
          for (let lz = -s.hz + 5; lz < s.hz - 2; lz += 10) {
            const [px, pz] = head(0.104, lz);
            plane(HF, 4.8, 0.3, px, s.y0 + 3.0, pz, inYaw);
          }
        }
        // the wall over it, up to the ceiling, and the light trough along its foot
        {
          const top = s.y0 + s.clear, y0 = s.y0 + 3.2, BU = finOf(hall, lk.upper);
          const nq = Math.max(1, Math.round(len / 5));
          for (let i = 0; i < nq; i++) {
            const za = -s.hz + (len * i) / nq, zb = za + len / nq;
            const [p, q] = side * IN > 0 ? [za, zb] : [zb, za];
            const a = head(0.06, p), b = head(0.06, q);
            const ra = refOf(s, a[0], a[1]), rb = refOf(s, b[0], b[1]);
            BU.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], top, b[1]], [a[0], top, a[1]], [p / tile, 1], [q / tile, 1], [q / tile, 1 + (top - y0) / 3.2], [p / tile, 1 + (top - y0) / 3.2], [ra, rb, rb, ra]);
          }
          B.slab.box(hx, (y0 + top) / 2, hz, s.yaw, 0.1, top - y0, len);
          if (lk.glow) {
            const [gx, gz] = head(0.2, 0);
            B.lamp.box(gx, s.y0 + 3.3, gz, s.yaw, 0.09, 0.05, len - 0.4);
            B.steel.box(gx, s.y0 + 3.255, gz, s.yaw, 0.2, 0.03, len - 0.3);
          }
          if (lk.upads && top - s.y0 > 3.9) for (let lz = -s.hz + 10; lz < s.hz - 4; lz += 10) {
            const [px, pz] = head(0.32, lz);
            adBox(1.5, 0.75, px, s.y0 + 3.78, pz, inYaw, adI++, 0.24);
          }
        }
        // track bed, rails, tunnel wall and soffit
        const tc = side * (E + IN * EDGE_TRACK);
        // the way from the doors to the track: outwards from an island, inwards between side platforms
        const bedW = sideP ? E : 5.5, bedC = side * (sideP ? E / 2 : E + 2.75);
        const L2 = len + 60;
        const [bx, bz] = toWorld(s, bedC, 0);
        B.bed.box(bx, s.y0 - 1.15, bz, s.yaw, bedW, 0.1, L2, 3);
        for (const r of [-0.7175, 0.7175]) {
          const [rx, rz] = toWorld(s, tc + r, 0);
          B.rail.box(rx, s.y0 - 0.98, rz, s.yaw, 0.07, 0.15, L2);
        }
        for (let k = -L2 / 2; k < L2 / 2; k += 0.6) {
          const [sx, sz] = toWorld(s, tc, k);
          B.bed.box(sx, s.y0 - 1.07, sz, s.yaw, 2.4, 0.08, 0.24, 3);
        }
        // platform edge face down to the track bed
        const [fx, fz] = toWorld(s, ex + side * IN * 0.15, 0);
        B.slab.box(fx, s.y0 - 0.55, fz, s.yaw, 0.3, 1.1, len);
        if (aloft(s)) {
          // in the open: no tunnel (the viaduct's deck and parapets are aboveground.ts')
        } else if (!sideP) {
          const [wx, wz] = toWorld(s, side * (s.hx + 5.6), 0);
          B.tunnel.box(wx, s.y0 + 1.6, wz, s.yaw, 0.3, 5.6, L2, 3);
          // along the station the wall across the track is finished too, its belt seen through the doors
          const wl = side * (s.hx + 5.43), wyaw = s.yaw + (side > 0 ? -Math.PI / 2 : Math.PI / 2);
          const BT = finOf(hall, lk.pwall ?? lk.wall), y0 = s.y0 - 1.1, y1 = s.y0 + s.clear, nq = Math.max(1, Math.round(len / 5));
          for (let i = 0; i < nq; i++) {
            const za = -s.hz + (len * i) / nq, zb = za + len / nq;
            const [p, q] = side > 0 ? [za, zb] : [zb, za];
            const a = toWorld(s, wl, p), b = toWorld(s, wl, q);
            BT.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], [p / tile, -1.1 / 3.2], [q / tile, -1.1 / 3.2], [q / tile, s.clear / 3.2], [p / tile, s.clear / 3.2]);
          }
          if (lk.belt) {
            belt(hall, toWorld(s, wl, -s.hz), toWorld(s, wl, s.hz), s.y0, wyaw, trackLine);
            for (let lz = -s.hz + 11; lz < s.hz - 4; lz += 20) {
              const [px, pz] = toWorld(s, wl - side * 0.02, lz);
              namePlate(hall, pi, px, s.y0, pz, wyaw, trackLine);
            }
          }
        } else {
          // beyond the platform ends the running tunnel's own walls
          for (const end of [-1, 1]) {
            const [wx, wz] = toWorld(s, side * (E + 0.15), end * (s.hz + 15));
            B.tunnel.box(wx, s.y0 + 1.6, wz, s.yaw, 0.3, 5.6, 30, 3);
          }
        }
        const [cx2, cz2] = toWorld(s, bedC, 0);
        if (!aloft(s)) B.tunnel.box(cx2, s.y0 + s.clear + 0.05, cz2, s.yaw, bedW + 0.3, 0.1, L2, 3);
      }
      // tunnel mouths: black beyond the station box
      if (vis && !aloft(s)) {
        for (const end of [-1, 1]) {
          for (const side of [-1, 1]) {
            const [x, z] = toWorld(s, side * (sideP ? E / 2 : E + 2.75), end * (s.hz + 30));
            B.void.box(x, s.y0 + 1.6, z, s.yaw, (sideP ? E : 5.5) + 0.1, 5.6, 0.1);
          }
        }
      }
      // platform columns every 10 m (clear of the stair zones), station name boards on the doors
      // and on the columns
      for (let lz = -s.hz + 6; lz < s.hz - 4; lz += 10) {
        if (wells.some((w) => {
          if (Math.abs(w.y0 - s.y0) > 0.4) return false; // (only the flights that land on this platform)
          const [wx, wz] = [w.cx, w.cz];
          const [, wl] = toLocal(s, wx, wz);
          return Math.abs(lz - wl) < w.hz + 1.2;
        })) continue;
        const hl = hall, pc = hl.look.col;
        // (an elevated platform's columns carry its roof along the outer walls: aboveground.ts)
        if (aloft(s)) continue;
        if (sideP) {
          // side platforms: one row of columns between the two tracks
          const [x, z] = toWorld(s, 0, lz);
          column(hl, { ...pc, round: false, d: 0.6, seat: false }, s, x, z, s.y0 - 1.1, s.clear + 1.1);
          continue;
        }
        for (const sx of [-2.6, 2.6]) {
          const [x, z] = toWorld(s, sx, lz);
          column(hl, pc, s, x, z, s.y0, s.clear, (Math.round((lz + s.hz) / 10) + (sx > 0 ? 2 : 0)) % 4 === 1);
          solid(s, 1, sx, lz, colHalf(pc), colHalf(pc), s.y0 + s.clear);
          nameCols.push({ hl, s, sx, lz, r: pc.d / 2, gi: gi++ });
        }
        // Black granite let into the floor between the columns: a fret, and a guide line along each edge.
        if (vis && hl.look.fret && lz + 10 < s.hz - 4) {
          for (const sx of [-2.6, 2.6]) fret(s, sx, lz + 5, 1.1, 2.0, s.y0 + 0.004);
        }
      }
      // dark stone let into the floor: a border along the platform edges, a square round each column
      if (vis && hall.look.border) {
        const BF = inlayB();
        for (const side of [-1, 1]) {
          const at = side * (E - IN * 1.45);
          strip(BF, s, at - 0.12, -s.hz, at + 0.12, s.hz, s.y0 + 0.004);
        }
        if (!sideP && !aloft(s)) for (const c of nameCols) if (c.s === s) {
          const k = c.r + 0.42;
          strip(BF, s, c.sx - k, c.lz - k, c.sx + k, c.lz + k, s.y0 + 0.005);
        }
      }
      if (vis && hall.look.fret && !sideP) {
        for (const sx of [-1, 1]) strip(inlayB(), s, sx * 3.95 - 0.08, -s.hz, sx * 3.95 + 0.08, s.hz, s.y0 + 0.004);
      }
    }

    // concourse columns (the narrower AREX hall has one row down the middle)
    phase = P + 'columns';
    for (const s of concs) {
      if (late()) yield;
      if (!may(only, s.cx, s.cz, rad(s) + 2)) continue;
      const rows = s.hx > 9 ? [-5.5, 5.5] : [0];
      for (let lz = -s.hz + 8; lz < s.hz - 4; lz += 8) {
        for (const sx of rows) {
          const [x, z] = toWorld(s, sx, lz);
          // (nor under a street stair that comes down into the hall)
          // (nor in a flight standing in this hall at its foot, from a hall stacked over it)
          if (topHole(x, z, s.y0) || wellsAt(x, z).some((w) => (Math.abs(w.y1 - s.y0) < 0.4 || Math.abs(w.y0 - s.y0) < 0.4) && inRect(w, x, z, 1.0)) || gateAt(x, z) || streetStairsAt(x, z).some((t) => inRect(t, x, z, 0.8))) continue;
          const hl = hallAt(x, z), cc = hl.look.ccol ?? hl.look.col;
          column(hl, cc, s, x, z, s.y0, s.clear);
          solid(s, 0, sx, lz, colHalf(cc), colHalf(cc), s.y0 + s.clear);
        }
      }
    }

    // -------------------------------------------------------------- features and signs (drawn only)
    phase = P + 'signs';
    if (vis) {
      // Signs: a face, or two back to back (hanging boards read the same from both sides) on a dark
      // box. A sheet is only drawn if one of this hall's boards carries it.
      const signMesh = (tex: THREE.Texture | (() => THREE.Texture), w: number, h: number, x: number, y: number, z: number, yaw: number, twoSided = true, bow = 0) => {
        const flips = twoSided ? [0, Math.PI] : [0];
        const off = twoSided ? 0.02 : 0;
        for (const f of flips) {
          const px = x + Math.sin(yaw + f) * off, pz = z + Math.cos(yaw + f) * off;
          if (!owned(only, px, pz)) continue;
          plane(faceB(typeof tex === 'function' ? queued(paints, tex) : tex), w, h, px, y, pz, yaw + f, undefined, bow);
        }
        if (twoSided) B.dark.box(x, y, z, yaw, w + 0.04, h + 0.04, 0.027);
      };
      const colBoards = new Map<string, THREE.Texture>();
      for (const c of nameCols) {
        if (late()) yield;
        // every other column pair, on the faces that look along the platform
        if (Math.round((c.lz + c.s.hz) / 10) % 2) continue;
        const dir = c.gi % 2 ? 1 : -1;
        const [x, z] = toWorld(c.s, c.sx, c.lz + dir * (c.r + 0.03)), pi = plats.indexOf(c.s);
        // each names the next stop of the nearer track
        const yaw = c.s.yaw + (dir > 0 ? 0 : Math.PI), tr = c.sx > 0 ? 0 : 1;
        const line = c.hl.pair ? (tr ? 30 : 31) : c.hl.ln.n, fwd = runOf(c.hl)[tr] * zNext[pi] > 0;
        const key = `${pi}|${line}|${fwd}`;
        signMesh(() => {
          const b = boardLine(c.hl, line);
          return colBoards.get(key) ?? colBoards.set(key, columnFace(fwd ? b : { ...b, prev: b.next, prevEn: b.nextEn, next: b.prev, nextEn: b.prevEn }, c.hl.look.board, c.hl.look.board === 'line' ? c.hl.color : c.hl.look.frame ?? b.color)).get(key)!;
        }, 0.72, 1.01, x, c.s.y0 + 1.7, z, yaw, false, c.hl.look.col.round ? c.r + 0.03 : 0);
      }
      let closed: THREE.Texture | null = null;
      const exitTex = new Map<number, THREE.Texture>();
      const exitBoard = (no: number) => exitTex.get(no) ?? exitTex.set(no, exitFace(no)).get(no)!;
      const wayTexs = new Map<string, THREE.Texture>();
      const wayTexFor = (hl: Hall) => wayTexs.get(hl.def.name + hl.ln.n) ?? wayTexs.set(hl.def.name + hl.ln.n, wayFace(hl.pair ? [[AREX, 'A'], [GJ, '경의']] : [[hl.color, hl.L.badge]], hl.pair ? '' : hl.L.ends.join('\n'), [...exitsOf[halls.indexOf(hl)]].sort((a, b) => a - b))).get(hl.def.name + hl.ln.n)!;

      /** Old escalators and walkways have steel sides, the later ones glass. */
      const steelSides = (x: number, z: number) => !!spacesAt(x, z).find((q) => q.pass && inRect(q, x, z, 0))?.pass!.look.steel;
      // Transfer passages: guidance blocks, inlays and printed strips on the floor.
      if (vis) for (const q of spaces) {
        if (!q.pass || q.kind !== CORRIDOR || Math.abs(q.y1 - q.y0) > 0.01 || !may(only, q.cx, q.cz, rad(q) + 1)) continue;
        if (late()) yield;
        // (each hall keeps the triangles that lie in its own part: the finish pass)
        const { look: pk, a, b, dx, dz } = q.pass, y = q.y0 + 0.012;
        // the walkers keep to what a walkway leaves free
        const w = belts.find((e) => Math.abs(e[1] - q.y0) < 0.3 && inRect(q, e[0], e[2], 0)), wu = w ? toLocal(q, w[0], w[2])[0] : 0;
        const mid = w ? (wu > 0 ? (-q.hx + wu - 1.6) / 2 : (q.hx + wu + 1.6) / 2) : pk.runner ? q.hx * 0.45 : 0;
        const ds = Math.sin(q.yaw) * dx + Math.cos(q.yaw) * dz; // along local z towards line b
        if (pk.mural && w) {
          // the same airline along the walkway's side
          const lz = toLocal(q, w[0], w[2])[1];
          for (const sg of [-1, 1]) {
            const x = wu + sg * 1.525, [ex, ez] = [Math.cos(q.yaw) * sg, -Math.sin(q.yaw) * sg];
            ribbon(faceB(passTex('strip', muralStrip), 0.06), toWorld(q, x, lz - w[3]), toWorld(q, x, lz + w[3]), y + 0.28, 0.62, ex, ez, 10);
          }
        }
        if (pk.runner) strip(floorOf('granite', pk.ceil), q, -0.3, -q.hz, 0.3, q.hz, y - 0.004);
        if (pk.guide) {
          const n = Math.max(1, Math.round((2 * q.hz) / 2.4)), dl = (2 * q.hz) / n, BG = pk.guide === 'stone' ? dynB('guideStone', () => new THREE.MeshStandardMaterial({ map: tactileLineTex(true), roughness: 0.6 })) : dynB('guide', () => new THREE.MeshStandardMaterial({ map: tactileLineTex(), roughness: 0.7 }));
          for (let k = 0; k < n; k++) {
            const z0 = -q.hz + k * dl, [gx, gz] = toWorld(q, mid, z0 + dl / 2);
            // (not out over the flight that goes down from the end of an arm)
            if (spacesAt(gx, gz).some((f) => f.pass && Math.abs(f.y1 - f.y0) > 0.1 && inRect(f, gx, gz) && Math.abs(Math.max(f.y0, f.y1) - q.y0) < 0.1)) continue;
            const c = [toWorld(q, mid - 0.15, z0 + dl), toWorld(q, mid + 0.15, z0 + dl), toWorld(q, mid + 0.15, z0), toWorld(q, mid - 0.15, z0)].map(([x, z]) => [x, y, z]);
            BG.quad(c[0], c[1], c[2], c[3], [0, (z0 + dl) / 0.6], [0.5, (z0 + dl) / 0.6], [0.5, z0 / 0.6], [0, z0 / 0.6]);
          }
        }
        if (pk.inlay) {
          strip(inlayB(), q, -q.hx * 0.35 - 0.12, -q.hz, -q.hx * 0.35 + 0.12, q.hz, y - 0.004);
          for (let z = -q.hz + 3; z < q.hz - 1; z += 7) strip(inlayB(), q, -q.hx + 0.02, z - 0.1, q.hx - 0.02, z + 0.1, y - 0.003);
        }
        if (pk.prints && q.hz > 5) for (let k = 0, n = Math.max(1, Math.round(q.hz / 11)); k < n; k++) for (const e of [1, -1]) {
          // (each on the right of who walks its way; its top is ahead)
          const f = e * ds > 0 ? 1 : -1, line = e > 0 ? b : a, lz = -q.hz + ((k + 0.5) * 2 * q.hz) / n + f * 2.2, lx = mid - f * (w ? 0.75 : Math.min(1.5, q.hx * 0.45));
          const at = (u: number, v: number) => { const [x, z] = toWorld(q, lx - f * u, lz + f * v); return [x, y + 0.002, z]; };
          faceB(passTex(`f${line}`, () => floorFace(lineMark(line))), 0.03).quad(at(-0.3, -1.5), at(0.3, -1.5), at(0.3, 1.5), at(-0.3, 1.5), [0, 0], [1, 0], [1, 1], [0, 1]);
        }
      }
      for (let i = 0; i < F.length; i += 7) {
        if (late()) yield;
        const [kind, x, y, z, yaw, a, b] = [F[i], F[i + 1], F[i + 2], F[i + 3], F[i + 4], F[i + 5], F[i + 6]];
        const { ax, az } = axes(yaw);
        const at = (u: number, v: number): [number, number] => [x + ax[0] * u + az[0] * v, z + ax[1] * u + az[1] * v];
        if (kind === F_GATES) {
          // (drawn from the core's gate pieces: faregates.ts, below)
        } else if (kind === F_MACHINES) {
          // (card machines: faregates.ts, with the gates)
        } else if (kind === F_EXIT_SIGN) {
          signMesh(() => exitBoard(Math.round(a)), 1.2, 0.6, x, y, z, yaw);
        } else if (kind === F_WALKWAY) {
          if (!may(only, x, z, a / 2 + 2)) continue;
          walkway(fittings(), at, y, yaw, a, steelSides(x, z), b);
        } else if (kind === F_PORTAL) {
          // The shaft from an elevated concourse, where it stands over the street: panels either
          // side from the ground up past the flight's roof, and the roof.
          const c = spaces.find((q) => q.kind === CORRIDOR && Math.abs(q.y0) < 0.01 && q.y1 > 3 && inRect(q, ...at(0, b + 0.5), 0));
          if (!c || !may(only, x, z, 20)) continue;
          shaft({ panel: finOf(hallAt(x, z), 'panelMetal'), glass: B.glass, frame: B.dark }, at, yaw, a, b, b, b + 2 * c.hz - 0.5, (c.y1 - c.y0) / (2 * c.hz), c.y1 - 0.4);
        } else if (kind === F_ESCALATOR || kind === F_RIDE) {
          if (!may(only, x, z, a / 2 + 2.5)) continue;
          // Escalator pair: centre on (x, z), rises by b over the run a along yaw.
          escalators(fittings(), at, y, yaw, a, b, steelSides(x, z));
        } else if (kind === F_STATION) {
          // (the headers' print: with the platforms, above)
        } else if (kind === F_SHUTTER) {
          if (!may(only, x, z, a / 2 + 1.5)) continue;
          // Another station's exit: a rolling shutter closes the passage just past the landing.
          B.shutter.box(x, y + 1.4, z, yaw, a, 2.8, 0.06);
          B.dark.box(x, y + 2.9, z, yaw, a + 0.2, 0.3, 0.4);
          signMesh(() => (closed ??= closedTexMake()), 1.4, 0.5, x - Math.sin(yaw) * 0.05, y + 1.75, z - Math.cos(yaw) * 0.05, yaw + Math.PI, false);
        }
      }
      // hanging way-finding boards over each concourse axis (every 20 m, clear of the gate lines)
      const hang = (t: () => THREE.Texture, s: Space, lx: number, lz: number, yaw: number) => {
        const [x, z] = toWorld(s, lx, lz);
        signMesh(t, 3.2, 0.45, x, s.y0 + 2.68, z, yaw);
        // Hung from the ceiling on two rods.
        for (const r of [-1.3, 1.3]) {
          const [rx, rz] = [x + Math.cos(yaw) * r, z - Math.sin(yaw) * r];
          B.steel.box(rx, s.y0 + (2.9 + s.clear) / 2, rz, yaw, 0.03, s.clear - 2.9, 0.03);
        }
      };
      for (const c of concs) {
        if (late()) yield;
        if (!may(only, c.cx, c.cz, rad(c) + 2)) continue;
        const hl = hallAt(c.cx, c.cz);
        const zs = !hl.pair ? [-30, -10, 10, 30] : Array.from({ length: Math.floor((2 * c.hz - 20) / 20) + 1 }, (_, k) => -c.hz + 10 + k * 20);
        for (const lz of zs) {
          const [x, z] = toWorld(c, 0, lz);
          // (not in a well's opening, nor over a flight coming up through the floor)
          if (gateAt(x, z) || topHole(x, z, c.y0) || footOpen(x, z, c.y0, c.clear)) continue;
          hang(() => wayTexFor(hl), c, 0, lz, c.yaw);
        }
      }
      // Transfer boards: one at every sign point of the core's (Game.under_transfer_signs, 8 floats
      // a sign: x, floor y, z, the reader's way, line, the line he comes from, place, link).
      const xfer = new Map<string, THREE.Texture>();
      const xferTex = (ns: number[]) => () => xfer.get(ns.join()) ?? xfer.set(ns.join(), transferFace(ns.map(lineMark))).get(ns.join())!;
      const rods = (x: number, z: number, yf: number, clear: number, yaw: number) => {
        for (const r of [-1.3, 1.3]) B.steel.box(x + Math.cos(yaw) * r, yf + (2.9 + clear) / 2, z - Math.sin(yaw) * r, yaw, 0.03, clear - 2.9, 0.03);
      };
      for (const [x, y, z, yaw, line, from] of (xferBoards ??= placeBoards())) {
        if (!may(only, x, z, 2)) continue;
        // (its face towards the walker, who comes along yaw)
        signMesh(xferTex([line]), 3.2, 0.45, x - Math.sin(yaw) * 0.025, y + 2.68, z - Math.cos(yaw) * 0.025, yaw + Math.PI, false);
        // (the back serves who comes the other way: straight on past it to the line it hangs nearest)
        signMesh(xferTex([from]), 3.2, 0.45, x + Math.sin(yaw) * 0.025, y + 2.68, z + Math.cos(yaw) * 0.025, yaw, false);
        B.dark.box(x, y + 2.68, z, yaw, 3.24, 0.49, 0.04);
        const q = spaceAt(x, z, 0, y);
        if (q && q.clear > 2.95) rods(x, z, y, q.clear, yaw);
      }

      // Warning blocks (점형블록) across the landing at the foot and head of every flight below the
      // street (the street end has its own at the entrance).
      for (const st of allStairs) {
        if (!may(only, st.cx, st.cz, Math.hypot(st.hx, st.hz + 1) + 1)) continue;
        for (const [end, y] of [[-1, st.y0], [1, st.y1]] as const) {
          if (y > -1) continue;
          const [x, z] = toWorld(st, 0, end * (st.hz + 0.35));
          B.tactile.box(x, y + 0.006, z, st.yaw, 2 * st.hx - 0.2, 0.012, 0.6, 0.6);
        }
      }
    }

    // -------------------------------------------------------------- kits (stationkit.ts)
    phase = P + 'kits';
    // The data run lays every kit out bare for its solid boxes; a hall run furnishes its own
    // platform in full, and lays out bare (shared steel and dark only) the neighbours whose
    // pieces could come nearest its platform.
    let kit: ReturnType<typeof furnish> | null = null;
    for (const [pi, p] of plats.entries()) {
      if (late()) yield;
      if (p.plan) continue;
      const hl = halls[pi];
      const c = topHall(p);
      const stairs = stairsOf.get(p) ?? [];
      if (vis) {
        let r = rad(p);
        for (const q of [c, ...stairs]) r = Math.max(r, Math.hypot(q.cx - p.cx, q.cz - p.cz) + rad(q));
        if (!may(only, p.cx, p.cz, r + 2)) continue;
      }
      const k = queued(paints, () => furnish({
        plat: p, conc: c, wells, toWorld,
        stairs,
        yPlatform: p.y0, hPlatform: p.clear, yConcourse: c.y0,
        steel: B.steel, dark: B.dark, slats: hl.look.bench === 'wood' ? paintB('timber', 0x9a6a3c, 0.42, TEX.WOOD) : undefined,
        solid, info: { def: hl.def, ln: hl.ln, L: hl.L, pair: hl.pair, run: runOf(hl), toNext: [runOf(hl)[0] * zNext[pi] > 0, runOf(hl)[1] * zNext[pi] > 0] },
        colRows: c.hx > 9 ? undefined : [0],
        platColR: hl.look.col.d / 2, concColR: (hl.look.ccol ?? hl.look.col).d / 2,
        skip: gateAt,
        bare: pi !== only,
      }));
      if (pi === only) kit = k;
    }
    // Shops along the hall walls (stationshops.ts).
    phase = P + 'shops';
    if (late()) yield;
    const shops = yield* buildShopsSteps(shopPlan, { steel: M?.steel ?? NOMAT, dark: M?.dark ?? NOMAT, glass: M?.glass ?? NOMAT, solid }, vis ? { only, rngAt: shopRng, paints } : { bare: true, rngAt: shopRng }, late);
    if (!M) return { g: null, kit: null, shops };
    // the faces queued above, one at a time
    phase = P + 'paint';
    while (paints.length) {
      if (late()) yield;
      const f = nextStep(paints, sliceEnd === Infinity);
      // (all that is left is with the worker: on with it next frame)
      if (!f) { sliceEnd = 0; yield; continue; }
      const t = performance.now();
      f();
      const k = `paint ${f.label ?? '?'}`, ms = Math.round((performance.now() - t) * 10) / 10;
      if (ms > (stepMax[k] ?? 0)) stepMax[k] = ms;
    }

    // -------------------------------------------------------------- meshes
    phase = P + 'meshes';
    // One mesh per material: the triangles whose centre is nearest this hall's platform.
    const g = new THREE.Group();
    g.name = 'hall meshes';
    function* mine(parts: THREE.BufferGeometry[]): Generator<void, THREE.BufferGeometry | null, void> {
      if (!parts.length) return null;
      let n = 0;
      const owns: Uint8Array[] = [];
      for (const q of parts) {
        const a = (q.getAttribute('position') as THREE.BufferAttribute).array as Float32Array;
        const nt = a.length / 9;
        const own = new Uint8Array(nt);
        for (let t = 0, o = 0; t < nt; t++, o += 9) {
          if ((t & 2047) === 2047 && late()) yield;
          if (owned(only, (a[o] + a[o + 3] + a[o + 6]) / 3, (a[o + 2] + a[o + 5] + a[o + 8]) / 3)) {
            own[t] = 1;
            n++;
          }
        }
        owns.push(own);
      }
      if (!n) return null;
      if (late()) yield;
      if (parts.length === 1 && n === owns[0].length) return trim(parts[0]);
      const out = new THREE.BufferGeometry();
      for (const name of Object.keys(parts[0].attributes)) {
        const sz = parts[0].getAttribute(name).itemSize, n3 = 3 * sz;
        const to = new Float32Array(n * n3);
        let w = 0;
        parts.forEach((q, pi) => {
          const from = (q.getAttribute(name) as THREE.BufferAttribute).array as Float32Array;
          const own = owns[pi];
          // (runs of kept triangles copied at once)
          for (let t = 0; t < own.length; ) {
            if (!own[t]) { t++; continue; }
            let e = t + 1;
            while (e < own.length && own[e]) e++;
            to.set(from.subarray(t * n3, e * n3), w);
            w += (e - t) * n3;
            t = e;
          }
        });
        out.setAttribute(name, new THREE.BufferAttribute(to, sz));
      }
      return out;
    }
    function* addMeshes(parts: THREE.BufferGeometry[], mat: THREE.Material, order = 0) {
      const geo = yield* mine(parts);
      if (!geo) return;
      geo.computeBoundingSphere();
      const mesh = new THREE.Mesh(geo, mat);
      mesh.matrixAutoUpdate = false;
      mesh.receiveShadow = false;
      mesh.castShadow = false;
      if (order) mesh.renderOrder = order;
      g.add(mesh);
    }
    for (const k of Object.keys(B) as MatKey[]) {
      if (late()) yield;
      yield* addMeshes(B[k].parts(), M[k], k === 'glass' ? 3 : 0);
      // (the builders' number lists are many times the size of the meshes made from them)
      B[k].free();
    }
    for (const [key, b] of dyn) {
      if (late()) yield;
      yield* addMeshes(b.parts(), dynMats.get(key)!);
      b.free();
    }
    for (const { b, m } of faces.values()) {
      if (late()) yield;
      yield* addMeshes(b.parts(), m);
      b.free();
    }
    for (const m of kit?.meshes ?? []) g.add(m);
    for (const m of shops.meshes.get(only) ?? []) g.add(m);
    return { g, kit, shops };
  }

  // ---------------------------------------------------------------- the data run
  const data = yield* run(-1);
  registering = false;
  station.shops = { points: data.shops.points, clerks: data.shops.clerks, list: shopPlan.map((q) => ({ station: halls[q.hall].def.name, trade: q.trade, name: q.name, x: q.x, z: q.z, y: q.y, nx: q.nx, nz: q.nz, w: q.w, d: q.d })) };
  // One pair of trains per platform, always running (their meshes only while the hall is built).
  phase = 'trains';
  const trains = plats.map((p, pi) => {
    const hl = halls[pi];
    const livery = hl.pair ? { band: AREX, led: 'A  공항철도' } : hl.ln.n === 2 ? undefined : { band: hl.color, led: `${hl.L.badge}  ${hl.L.dest[1].replace(/행$/, '')}` };
    const tr = new Trains(p, p.axis ? boxToWorld : toWorld, p.y0, edgeOf(p) + inOf(p) * EDGE_TRACK, livery, runOf(hl), false);
    // every box runs on its own timetable
    tr.t += 37 * pi;
    hl.group.add(tr.group);
    return tr;
  });
  phase = 'gates';
  // Fare gates (faregates.ts), from the core's pieces, into each box's hall group: few instanced
  // meshes per hall, built for every hall now (play/gates.ts swings their leaves).
  {
    const fg: { view: FareGatesView | null } = { view: null };
    const machines: { x: number; y: number; z: number; yaw: number; n: number }[] = [];
    for (let i = 0; i < F.length; i += 7) if (F[i] === F_MACHINES) machines.push({ x: F[i + 1], y: F[i + 2], z: F[i + 3], yaw: F[i + 4], n: Math.round(F[i + 5]) });
    yield* buildFareGates(readPieces(game.under_gate_pieces()), machines, halls.map((h) => ({ group: h.group, cx: h.plat.cx, cz: h.plat.cz, color: h.color })), late, fg);
    station.fareGates = fg.view;
  }
  // The solid boxes into the core's walls a part at a time (one call took 0.6-0.9 s on the
  // whole map); the walls before stay in use until the new grids are done.
  phase = 'boxes';
  if (station.solids.length) {
    const S = station.solids, PER = 10 * 1500;
    for (let i = 0; i < S.length; i += PER) {
      if (late()) yield;
      game.push_under_boxes(new Float32Array(S.slice(i, i + PER)));
    }
    game.begin_under_rebuild();
    phase = 'grids';
    for (;;) {
      if (late()) yield;
      if (game.under_rebuild_step(6000)) break;
    }
    station.solidsInCore = true;
  }
  station.boxes = halls.map((hl, i) => {
    const p = hl.plat, tr = trains[i];
    return {
      name: hl.def.name, line: hl.pair ? 31 : hl.ln.n, color: hl.color,
      cx: p.cx, cz: p.cz, yaw: p.yaw, hx: p.hx, hz: p.hz, y0: p.y0, side: sidePlat(p), edge: p.edge, axis: p.axis, one: p.one,
      stopZ: tr.stopZ, ncar: tr.ncar, track: tr.track, run: runOf(hl),
      stops: lineStops(hl),
      band: hl.pair ? AREX : hl.ln.n === 2 ? '#2f9a48' : hl.color,
    };
  });
  let hidden = [-1, -1, -1, -1];
  station.hideCar = (b, i, c, c2 = -1) => {
    if (hidden[0] === b && hidden[1] === i && hidden[2] === c && hidden[3] === c2) return;
    const was = hidden[0];
    hidden = [b, i, c, c2];
    for (const k of [was, b]) {
      if (k < 0 || !trains[k]) continue;
      trains[k].hide = k === b ? [i, c, c2] : [-1, -1, -1];
      trains[k].update(0);
    }
  };
  station.mouths = (show) => {
    mouthsShown = show;
    if (mats) mats.void.visible = show;
  };
  station.train = (b, i) => {
    const tr = trains[b], st = tr.state(i);
    return { t: tr.cycle(i), z: st.z, door: st.door };
  };
  station.serve = (run, flow) => trains.forEach((tr) => tr.serve(run, flow));
  station.due = (b, i) => trains[b].due(i);
  station.lastTrain = (b, i) => trains[b].last[i];
  station.trainHold = (b, i, on) => {
    trains[b].held[i] = on;
  };
  station.trainPhase = (b, i, tt) => {
    trains[b].phase(i, tt);
    trains[b].update(0, false);
  };
  const boards = new Map<number, THREE.Texture>();
  station.nameBoard = (b) => {
    let t = boards.get(b);
    if (!t) boards.set(b, (t = nameBoardFor(halls[b])));
    return t;
  };
  station.setTrainTime = (t) => {
    trains.forEach((tr, i) => {
      tr.setClock(t + i * 37);
      tr.update(0);
    });
  };
  // (an elevated station's halls stand over the street: a layer of the street's, seen from it and
  // hidden from underground with it, render/viewcull.ts)
  const high = plats.map((p) => p.y0 > 0.5);
  const above = markSurface(new THREE.Group(), 'stations-above');
  halls.forEach((h, i) => (high[i] ? above : group).add(h.group));
  scene.add(group);
  if (high.some(Boolean) || plansOf.some((p) => p.floors.some((f) => f.open))) scene.add(above);

  // ---------------------------------------------------------------- halls built near the player
  // Ceiling lights are emissive; the hall light itself is a cool-white fill while underground
  // (main.ts dims the sun and sky there). A few point lights would cost every pixel: none.
  // From the street a hall is seen only down its own stair wells. With none of them within PEEK
  // metres its meshes are not even handed to the renderer; below the street every hall within
  // SHOW metres is shown. A hall's meshes exist only near the player: from the street, while one
  // of its stair openings is within PEEK + AHEAD (built a slice at a time, ready before it can be
  // seen), and below it within SHOW of its platform. Within PEEK (street) or MUST (below) a hall
  // not yet built is finished at once: a long frame rather than an empty hall. Farther than the
  // building distance plus DROP, and not wanted for LINGER ms, it is let go.
  const PEEK = 90, SHOW = 700, AHEAD = 130, DROP = 90, MUST = 420, LINGER = 15000;
  /** From the street an elevated hall not built by this distance is finished at once. */
  const ABOVE_MUST = 260;
  /** Station work per frame for the halls built a slice at a time, ms. */
  const BUDGET = 6;
  const holeOwner = station.holes.map((h) => ownerOf(h.cx, h.cz));
  const holesOf = halls.map(() => [] as Rect[]);
  station.holes.forEach((h, i) => holesOf[holeOwner[i]].push(h));
  interface Built { g: THREE.Group; kit: ReturnType<typeof furnish> | null }
  const built: (Built | null)[] = halls.map(() => null);
  const jobs = new Map<number, { gen: Generator<void, RunOut, void>; d: number; ms: number; worst: number; slices: number }>();
  const compiling = new Map<number, RunOut>();
  const wantedAt = new Float64Array(halls.length);
  const stats: LazyStats = { built: [], building: [], compiling: [], builds: 0, drops: 0, log: [], frameMax: 0, forced: 0, forcedMax: 0 };
  let seen = false, opened = false;

  // Stations in their real shape (render/stationshape.ts), built and let go as the halls are: the
  // plan's floors, not a hall's, say how near they are.
  interface Planned { /** What its first build has for the counters and the core's walls, and whether they have it. */ open_for?: { stock: ShopSet; solids: number[]; list: ShapeOut['shops'] }; registered?: boolean; /** The openings of its street exits. */ holes: Rect[]; S: ReturnType<typeof readShape>; plan: PlanFile; box: [number, number, number, number]; color: string; g: THREE.Group | null; /** Has platforms in the open: what stands over the street is a layer of the street's (`up`, in `above`), seen from afar. */ open: boolean; up: THREE.Group | null; gen: Generator<void, THREE.Group, void> | null; /** Built, its programs compiling. */ wait?: boolean; ms: number; worst: number; slices: number; /** What a build in one go spent on each part (ms). */ parts: Record<string, number>; /** Each picture painted: its size and what it took (ms). */ painted: [string, number][]; /** Its geometry made at build time (stationbaked.ts), `undefined` until it is asked for, a promise on its way. */ baked?: Baked | Promise<void> | null }
  const planned: Planned[] = [];
  /** Side of the cells a planned station's meshes are parted into (so that a view draws what is near it). */
  const PLAN_CELL = 64;
  function* planRun(P: Planned): Generator<void, THREE.Group, void> {
    const paints: (() => void)[] = [], own = new Map<string, Builder>();
    // (the geometry from its file: the drawing then only names the materials and finds the shops)
    const baked = P.baked && !(P.baked instanceof Promise) ? P.baked : null;
    let part = 'start', since = performance.now();
    P.parts = {};
    P.painted = [];
    const at = (k: string) => {
      const t = performance.now();
      P.parts[part] = (P.parts[part] ?? 0) + t - since;
      phase = `plan ${(part = k)}`;
      since = t;
    };
    try {
      phase = 'plan start';
      const M = queued(paints, getMats), B = Object.fromEntries(Object.keys(M).map((k) => [k, new Builder(!!baked)])) as Record<MatKey, Builder>;
      const dyn = (key: string, make: () => THREE.Material, withRef = false) => {
        let b = own.get(key);
        if (!b) {
          dynUsed.set(key, ++dynTick);
          if (!dynMats.has(key)) {
            const m = queued(paints, make);
            m.userData.keep = true;
            dynMats.set(key, m);
          }
          own.set(key, (b = new Builder(!!baked)));
          b.withRef = withRef;
        }
        return b;
      };
      const out: ShapeOut = { shops: [] };
      if (late()) yield;
      at('draw');
      yield* drawShape(P.S, P.plan, { B, dyn, tex: (f) => queued(paints, f), late, mark: at }, out);
      at('shops');
      // (those of a hall over the street apart from those under it, where the station has both)
      const shopRuns: [boolean, THREE.Mesh[]][] = [], stock: ShopSet = { meshes: new Map(), points: [], clerks: [] }, solids: number[] = [];
      for (let i = 0, q = out.solids ?? []; i < q.length; i += 10) solids.push(...q.slice(i, i + 10));
      for (const high of P.open ? [false, true] : [false]) {
        const some = P.open ? out.shops.filter((q) => (q.y > 0) === high) : out.shops;
        const r = yield* buildShopsSteps(some, { steel: M.steel, dark: M.dark, glass: M.glass, solid: () => undefined }, { only: 0, paints, rngAt: some.map((q) => 7331 + out.shops.indexOf(q) * 977) }, late);
        const own = (k: number) => out.shops.indexOf(some[k]);
        // (a shop's room is no floor to the core: it serves at its front)
        stock.points.push(...r.points.map((q) => { const k = some[q.shop], at = k.d > 0 ? { x: k.x - k.nx * 0.7, z: k.z - k.nz * 0.7 } : {}; return { ...q, ...at, shop: own(q.shop) }; }));
        stock.clerks.push(...r.clerks.map((q) => ({ ...q, shop: own(q.shop) })));
        shopRuns.push([high, (r.meshes.get(0) ?? []) as THREE.Mesh[]]);
      }
      at('paint');
      while (paints.length) {
        if (late()) yield;
        const f = nextStep(paints, sliceEnd === Infinity);
        if (!f) { sliceEnd = 0; yield; continue; }
        const t = performance.now();
        f();
        P.painted.push([f.label ?? '', performance.now() - t]);
      }
      at('meshes');
      const g = new THREE.Group();
      g.name = `station ${P.plan.name}`;
      const up = P.open ? new THREE.Group() : g;
      if (P.open) up.name = `station ${P.plan.name} over the street`;
      const place = function* (b: Builder, mat: THREE.Material, name: string, order = 0) {
        // triangles sorted into cells, one mesh each
        const parts = b.parts(), cells = new Map<number, number[][]>();
        for (let k = 0; k < parts.length; k++) {
          const a = (parts[k].getAttribute('position') as THREE.BufferAttribute).array as Float32Array;
          for (let o = 0, t = 0; o < a.length; o += 9, t++) {
            if ((t & 2047) === 2047 && late()) yield;
            const c = (Math.floor(a[o] / PLAN_CELL) * 4096 + Math.floor(a[o + 2] / PLAN_CELL)) * 2 + (P.open && a[o + 1] + a[o + 4] + a[o + 7] > 0 ? 1 : 0);
            const L = cells.get(c) ?? cells.set(c, []).get(c)!;
            const last = L[L.length - 1];
            if (last && last[0] === k && last[2] === t) last[2]++;
            else L.push([k, t, t + 1]);
          }
        }
        for (const [c, L] of cells) {
          if (late()) yield;
          let n = 0;
          for (const r of L) n += r[2] - r[1];
          const geo = new THREE.BufferGeometry();
          for (const name of Object.keys(parts[0].attributes)) {
            const w = parts[0].getAttribute(name).itemSize * 3, to = new Float32Array(n * w);
            let o = 0;
            for (const [k, t0, t1] of L) {
              to.set(((parts[k].getAttribute(name) as THREE.BufferAttribute).array as Float32Array).subarray(t0 * w, t1 * w), o);
              o += (t1 - t0) * w;
            }
            geo.setAttribute(name, new THREE.BufferAttribute(to, w / 3));
          }
          geo.computeBoundingSphere();
          const m = new THREE.Mesh(geo, mat);
          m.name = name;
          m.matrixAutoUpdate = false;
          if (order) m.renderOrder = order;
          (c & 1 ? up : g).add(m);
        }
        b.free();
      };
      if (baked) {
        for (const q of baked.head.meshes) {
          if (late()) yield;
          const mat = (M as Record<string, THREE.Material>)[q.n] ?? dynMats.get(q.n);
          if (!mat) { console.warn('baked station: no material', q.n); continue; }
          const geo = bakedGeometry(baked, q);
          geo.computeBoundingSphere();
          const m = new THREE.Mesh(geo, mat);
          m.name = q.n;
          m.matrixAutoUpdate = false;
          if (q.o) m.renderOrder = q.o;
          (q.u ? up : g).add(m);
        }
      } else {
        for (const k of Object.keys(B) as MatKey[]) yield* place(B[k], M[k], k, k === 'glass' ? 3 : 0);
        for (const [k, b] of own) yield* place(b, dynMats.get(k)!, k);
      }
      for (const [high, ms] of shopRuns) for (const m of ms) (high ? up : g).add(m);
      at('gates');
      const gates: { view: FareGatesView | null } = { view: null };
      const mine = P.plan.pieces ? readPieces(P.plan.pieces) : [];
      for (const to of P.open ? [g, up] : [g]) {
        const some = P.open ? mine.filter((q) => (q.y > 0) === (to === up)) : mine;
        if (some.length) yield* buildFareGates(some, [], [{ group: to, cx: 0, cz: 0, color: P.color }], late, gates);
      }
      if (P.open) P.up = up;
      P.open_for = { stock, solids, list: out.shops };
      at('');
      return g;
    } finally {
      paint.queue = null;
      while (paints.length) paints.shift()!();
    }
  }
  station.addPlan = (S, plan) => {
    const box: Planned['box'] = [Infinity, Infinity, -Infinity, -Infinity];
    for (const q of S.floors.values()) for (let i = 0; i < q.tris.length; i += 2) {
      box[0] = Math.min(box[0], q.tris[i]);
      box[1] = Math.min(box[1], q.tris[i + 1]);
      box[2] = Math.max(box[2], q.tris[i]);
      box[3] = Math.max(box[3], q.tris[i + 1]);
    }
    const holes = station.holes.filter((h) => h.cx > box[0] - 30 && h.cx < box[2] + 30 && h.cz > box[1] - 30 && h.cz < box[3] + 30);
    planned.push({ S, plan, box, holes, color: LINES[S.platforms[0]?.line ?? 2].color, g: null, open: plan.floors.some((f) => f.open), up: null, gen: null, ms: 0, worst: 0, slices: 0, parts: {}, painted: [], baked: typeof plan.baked === 'object' ? plan.baked : undefined });
  };
  station.planStats = () => planned.map((p) => ({ name: p.plan.name, x: (p.box[0] + p.box[2]) / 2, z: (p.box[1] + p.box[3]) / 2, built: !!p.g, ms: Math.round(p.ms), worst: Math.round(p.worst * 10) / 10, slices: p.slices, parts: p.parts, painted: p.painted, ...(p.g ? meshStats(p.g) : {}) }));
  for (const S of shapes) {
    if (late()) yield;
    const name = stationDef(game.map_name(S.name)).name, ln = S.platforms[0]?.line;
    // (two stations may bear one name, each with a plan: Sinchon's on line 2 and on the Gyeongui line)
    const plan = plansOf.find((p) => stationDef(p.name).name === name && (ln === undefined || p.floors.some((f) => f.line === ln)));
    if (plan) station.addPlan(S, plan);
  }
  /** The trains of a planned station's platforms: their cars stand only while it is built. */
  const trainsAt = (P: Planned, on: boolean) => {
    const mine = stationDef(P.plan.name).name;
    plats.forEach((q, h) => { if (q.plan && halls[h].def.name === mine && P.S.platforms.some((l) => l.line === halls[h].ln.n)) on ? trains[h].show() : trains[h].drop(); });
  };
  let regrid = false;
  const plans = (street: boolean, px: number, pz: number, reach: number, now = 0) => {
    // (the walls a walker meets, made anew a part a frame; the ones before stay in use until then)
    if (regrid && game.under_rebuild_step(sliceEnd === Infinity && now ? 4294967295 : 6000)) regrid = false;
    for (const P of planned) {
      const d = Math.hypot(Math.max(P.box[0] - px, 0, px - P.box[2]), Math.max(P.box[1] - pz, 0, pz - P.box[3]));
      const far = street && !P.open ? reach + AHEAD : SHOW;
      if (P.g) {
        P.g.visible = !street || d < reach;
        if (d > far + DROP) {
          P.g.removeFromParent();
          disposeTree(P.g);
          P.g = null;
          if (P.up) {
            P.up.removeFromParent();
            disposeTree(P.up);
            P.up = null;
          }
          trainsAt(P, false);
        }
        continue;
      }
      if (d >= far) {
        // (left behind half built)
        if (P.gen && d > far + DROP) { P.gen.return(undefined as never); P.gen = null; }
        continue;
      }
      // (from the street only on one of its exit stairs: standing over it, it is built in slices)
      const force = now ? d < now : opened && (street ? P.holes.some((h) => (h.cx - px) ** 2 + (h.cz - pz) ** 2 < 9) : d < MUST), was = sliceEnd;
      if (P.wait) continue;
      if (P.baked === undefined && typeof P.plan.baked === 'string') P.baked = loadBaked(P.plan.baked).catch(() => null).then((b) => void (P.baked = b));
      if (P.baked instanceof Promise && !force) continue;
      if (!P.gen) {
        P.gen = planRun(P);
        P.ms = P.worst = P.slices = 0;
      }
      if (force) sliceEnd = Infinity;
      else if (sliceEnd === Infinity) sliceEnd = performance.now() + BUDGET;
      grow(P, force);
      sliceEnd = was;
    }
  };
  /** The planned stations asked for, on until the slice ends (the start-up, before the station opens). */
  const advance = () => {
    for (const P of planned) if (P.gen && !late()) grow(P, sliceEnd === Infinity);
  };
  /** Build on a planned station until the slice ends or it stands. */
  const grow = (P: Planned, force: boolean) => {
    // (its machines and shops sell, and stand in the way, from the first time it is built)
    const register = () => {
      const o = P.open_for;
      if (!o || P.registered) return;
      P.registered = true;
      P.open_for = undefined;
      const had = station.shops, n = had.list.length, name = P.plan.name;
      station.shops = {
        points: [...had.points, ...o.stock.points.map((q) => ({ ...q, shop: q.shop + n }))],
        clerks: [...had.clerks, ...o.stock.clerks.map((q) => ({ ...q, shop: q.shop + n }))],
        list: [...had.list, ...o.list.map((q) => ({ station: stationDef(name).name, trade: q.trade, name: q.name, x: q.x, z: q.z, y: q.y, nx: q.nx, nz: q.nz, w: q.w, d: q.d }))],
      };
      if (o.solids.length) { game.push_under_boxes_on(new Float32Array(o.solids)); game.begin_under_rebuild(); regrid = true; }
    };
    while (P.gen) {
      const t = performance.now(), r: IteratorResult<void, THREE.Group> = timedNext(P.gen), ms = performance.now() - t;
      P.ms += ms;
      P.worst = Math.max(P.worst, ms);
      P.slices++;
      if (!r.done) {
        if (late()) break;
        continue;
      }
      P.gen = null;
      const g = r.value, on = () => {
        P.wait = false;
        P.g = g;
        register();
        dropTreeAfterUpload(g);
        group.add(g);
        if (P.up) {
          dropTreeAfterUpload(P.up);
          above.add(P.up);
        }
        trainsAt(P, true);
      };
      // (its programs compiled before it is shown, as a hall's)
      if (station.compile && opened && !force) {
        P.wait = true;
        station.compile(g).then(() => P.up ? station.compile!(P.up) : undefined).catch(() => undefined).then(on);
      } else on();
    }
  };

  const attach = (h: number, o: RunOut) => {
    if (built[h]) {
      disposeTree(o.g!);
      return;
    }
    // (once drawn, the vertex data lives on the GPU only)
    dropTreeAfterUpload(o.g!);
    halls[h].group.add(o.g!);
    trains[h].show();
    built[h] = { g: o.g!, kit: o.kit };
    stats.builds++;
  };
  const sweep = () => {
    if (jobs.size || compiling.size || dynMats.size <= KEEP_FINISHES) return;
    const worn = new Set<THREE.Material>();
    for (const b of [...built.map((q) => q?.g), ...planned.flatMap((q) => [q.g, q.up])]) b?.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (m) worn.add(m); });
    const idle = [...dynMats].filter(([, m]) => !worn.has(m)).sort((a, b) => (dynUsed.get(a[0]) ?? 0) - (dynUsed.get(b[0]) ?? 0));
    for (const [k, mat] of idle.slice(0, dynMats.size - KEEP_FINISHES)) {
      const s = mat as THREE.MeshStandardMaterial;
      // (shared sheets, and the photographs bmtex.ts keeps, stay)
      if (!s.normalMap?.userData.piece) continue;
      releaseMaps(s);
      s.dispose();
      dynMats.delete(k);
    }
  };
  const drop = (h: number) => {
    const j = jobs.get(h);
    if (j) {
      j.gen.return(undefined as never);
      jobs.delete(h);
    }
    const c = compiling.get(h);
    if (c) {
      compiling.delete(h);
      disposeTree(c.g!);
    }
    const b = built[h];
    if (!b) return;
    b.g.removeFromParent();
    disposeTree(b.g);
    trains[h].drop();
    built[h] = null;
    stats.drops++;
    sweep();
  };
  /** Run hall h's build (its sliced one if started, else a fresh one) to the end now. */
  const finish = (h: number, fresh = false): RunOut => {
    const j = fresh ? undefined : jobs.get(h);
    const was = sliceEnd;
    sliceEnd = Infinity;
    const t = performance.now();
    try {
      const gen = j ? j.gen : run(h);
      let r = gen.next();
      while (!r.done) r = gen.next();
      if (!fresh) jobs.delete(h);
      return r.value;
    } finally {
      sliceEnd = was;
      if (!fresh) {
        const ms = performance.now() - t;
        stats.forced++;
        stats.forcedMax = Math.max(stats.forcedMax, ms);
        stats.log.push([h, Math.round(((j?.ms ?? 0) + ms) * 10) / 10, Math.round(ms * 10) / 10, (j?.slices ?? 0) + 1]);
      }
    }
  };
  const ready = (h: number, o: RunOut) => {
    if (station.compile && opened) {
      // its programs (mostly shared with the halls before it) compiled before it is shown
      compiling.set(h, o);
      station.compile(o.g!).catch(() => undefined).then(() => {
        if (compiling.get(h) !== o) return;
        compiling.delete(h);
        attach(h, o);
      });
    } else attach(h, o);
  };
  const manage = (street: boolean, px: number, pz: number, reach: number) => {
    seen = true;
    const now = performance.now();
    for (let h = 0; h < halls.length; h++) {
      if (plats[h].plan) continue;
      let d = Infinity;
      // (an elevated hall is seen from the street like a building: by its distance)
      const look = street && !high[h];
      if (look) for (const o of holesOf[h]) d = Math.min(d, Math.hypot(o.cx - px, o.cz - pz));
      else d = Math.hypot(plats[h].cx - px, plats[h].cz - pz);
      const want = look ? d < reach + AHEAD : d < SHOW;
      if (want) wantedAt[h] = now;
      const keep = (look ? d < reach + AHEAD + DROP : d < SHOW + DROP) || now - wantedAt[h] < LINGER;
      if (built[h]) {
        if (!keep) drop(h);
        continue;
      }
      if (opened && (look ? d < reach : d < (high[h] && street ? ABOVE_MUST : MUST))) {
        // in view, or about to be: now
        const c = compiling.get(h);
        if (c) compiling.delete(h);
        attach(h, c ?? finish(h));
        continue;
      }
      if (want) {
        const j = jobs.get(h);
        if (j) j.d = d;
        else if (!compiling.has(h)) jobs.set(h, { gen: run(h), d, ms: 0, worst: 0, slices: 0 });
      } else if (!keep) drop(h);
    }
  };
  /** Build the nearest hall asked for, then the next, until the slice ends. */
  const pump = () => {
    while (jobs.size && !late()) {
      let h = -1, bd = Infinity;
      for (const [k, j] of jobs) if (j.d < bd) { bd = j.d; h = k; }
      const j = jobs.get(h)!;
      const t = performance.now();
      const r = sliceEnd === Infinity ? j.gen.next() : timedNext(j.gen);
      const ms = performance.now() - t;
      j.ms += ms;
      j.worst = Math.max(j.worst, ms);
      j.slices++;
      if (!r.done) continue;
      jobs.delete(h);
      stats.log.push([h, Math.round(j.ms * 10) / 10, Math.round(j.worst * 10) / 10, j.slices]);
      if (stats.log.length > 400) stats.log.splice(0, 100);
      ready(h, r.value);
    }
  };
  ctl.lazy = {
    pump: () => {
      pump();
      if (!late()) advance();
    },
    pending: () => jobs.size > 0 || planned.some((P) => !!P.gen || !!P.wait),
    seen: () => seen,
    open: () => {
      opened = true;
    },
  };
  station.ensure = (x, z, r = MUST) => {
    plans(false, x, z, 0, r);
    for (let h = 0; h < halls.length; h++) {
      if (built[h] || plats[h].plan || Math.hypot(plats[h].cx - x, plats[h].cz - z) >= r) continue;
      wantedAt[h] = performance.now();
      const c = compiling.get(h);
      if (c) compiling.delete(h);
      attach(h, c ?? finish(h));
    }
  };
  station.hallStats = (h) => {
    const o = finish(h, true);
    const s = meshStats(o.g!);
    disposeTree(o.g!);
    return s;
  };
  station.lazy = () => ({
    ...stats,
    dataOver: Math.round(ctl.over * 10) / 10,
    dataBusy: Math.round(ctl.busy),
    steps: { ...stepMax },
    plans: station.planStats(),
    built: built.flatMap((b, h) => (b ? [h] : [])),
    building: [...jobs.keys()],
    compiling: [...compiling.keys()],
  });

  const peek = new Uint8Array(halls.length);
  station.update = (dt, under, px, pz, up = 0) => {
    group.visible = true;
    const street = !under && !station.showAll && px !== undefined && pz !== undefined;
    // Up on a roof the wells are seen from farther off: 6 m more for every metre up.
    const reach = PEEK + 6 * Math.max(0, up);
    if (px !== undefined && pz !== undefined) {
      const f0 = stats.forced;
      const t = performance.now();
      manage(street, px, pz, reach);
      plans(street, px, pz, reach);
      if (stats.forced === f0) stepMax.manage = Math.max(stepMax.manage ?? 0, Math.round((performance.now() - t) * 10) / 10);
      const was = sliceEnd;
      sliceEnd = performance.now() + BUDGET;
      try {
        pump();
      } finally {
        sliceEnd = was;
      }
      if (stats.forced === f0) stats.frameMax = Math.max(stats.frameMax, performance.now() - t);
    }
    if (street) {
      peek.fill(0);
      station.holes.forEach((h, i) => {
        const o = holeOwner[i];
        if (o >= 0 && !peek[o] && (h.cx - px!) ** 2 + (h.cz - pz!) ** 2 < reach * reach) peek[o] = 1;
      });
    }
    runBelts(dynMats.get('pallet'), dt);
    trains.forEach((tr, n) => {
      const near = (px === undefined || pz === undefined || Math.hypot(plats[n].cx - px, plats[n].cz - pz) < SHOW) && (!street || peek[n] === 1 || high[n]);
      halls[n].group.visible = near;
      // Instance matrices only while the player is down in this box; the timetable always runs.
      tr.update(dt, (under || high[n]) && near);
      built[n]?.kit?.update(dt, tr.arriving, [tr.due(0) || tr.on[0], tr.due(1) || tr.on[1]], tr.last);
      for (const e of tr.events) station.events.push({ ...e, x: plats[n].cx, z: plats[n].cz });
      tr.events.length = 0;
    });
  };
}
