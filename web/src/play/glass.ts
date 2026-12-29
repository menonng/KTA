// Breakable glass: what kind of glass a pane is, how hard it is, how it fails, and what is broken
// now. The drawing (façade marks, panel cut-outs, falling shards, the crack atlas) is
// render/glassfx.ts; this module finds the pane a blow or a round meets and keeps its damage.
//
// Kinds (one table, used by every glass surface):
//   annealed  ordinary float glass of old windows and corner shops: weakest; a crack or two, then
//             it falls out in long sharp shards, jagged teeth left in the frame;
//   tempered  shop doors and fronts, screen doors, train windows, bus shelters: shrugs off fists
//             and kicks, then goes all at once into small cubes, the frame left empty;
//   laminated high-rise curtain walls, balustrades: cracks in a spider web round every blow and
//             stays in the frame; rounds leave holes with radial cracks; only after many blows
//             does the sheet sag and tear;
//   wired     factory and stairwell glass with a wire mesh inside: cracks, held by the wire, gives
//             way only where it is struck;
//   security  thick laminated glass of banks and jewellers: chips, takes rifle rounds to mark.
// Each pane collects damage: a hit below the kind's threshold only sounds (laminated glass chips);
// above it the energy adds up until the pane's strength is spent.
//
// Where: building windows and shop fronts (the façade shader's panes, found from the hit point by
// the same bay / storey maths as render/kit/facade.ts), and free-standing panels that register
// themselves: station screen doors, balustrades and gate glass, the subway car's side windows.
// Panes stay broken for the session while the player is near: a pane is repaired 10 minutes after
// its last damage, or at once when the player is more than 350 m away (the glazier came).
import * as THREE from 'three';
import type { Game } from '../wasm/kta_wasm.js';
import { CAR_HALF, type CarInst } from '../render/traffic';
import { blankBay, homeWin, kHs, look, walls, type Bld, type Wall } from '../render/kit/facade';
import { FACADE_ROWS } from '../render/facadetable';
import { FACADE_GLASS, FACADE_GLASS_N, GlassDebris, GK, GS, PANEL_GLASS_N, breakableGlass, ensureCrackAtlas, panelUniforms, type PanelUniforms } from '../render/glassfx';
import { massesOf, topAt, zoneAt } from '../render/massing';
import { BLD_HEAD, storeyOf, storeysAt, storeyY } from '../render/storey';
import { groundClass, groundPlanAt, groundWin } from '../render/groundfloor';

export interface GlassKind {
  name: string;
  /** Energy (arbitrary units, a punch is 9) below which a hit does nothing but sound. */
  threshold: number;
  /** Energy the pane takes in all before it fails. */
  hp: number;
  /** Share of a cause's energy that counts against this glass (rounds pass through laminated glass). */
  f: Record<CauseClass, number>;
  /** How it fails. */
  fail: 'shards' | 'cubes' | 'web' | 'wired';
}

type CauseClass = 'blunt' | 'bullet' | 'car' | 'blast';

/** The glass table (index = GK). */
export const KINDS: GlassKind[] = [
  { name: '일반 판유리', threshold: 5, hp: 9, f: { blunt: 1, bullet: 1, car: 1, blast: 1 }, fail: 'shards' },
  { name: '강화유리', threshold: 18, hp: 26, f: { blunt: 1, bullet: 1, car: 1, blast: 1 }, fail: 'cubes' },
  { name: '접합유리', threshold: 8, hp: 200, f: { blunt: 1, bullet: 0.35, car: 1, blast: 0.6 }, fail: 'web' },
  { name: '망입유리', threshold: 11, hp: 64, f: { blunt: 1, bullet: 0.6, car: 1, blast: 0.8 }, fail: 'wired' },
  { name: '방범 접합유리', threshold: 30, hp: 650, f: { blunt: 1, bullet: 0.25, car: 1, blast: 0.4 }, fail: 'web' },
];

export type Cause = 'fist' | 'kick' | 'stun' | 'bat' | 'thrown' | 'revolver' | 'pistol' | 'smg' | 'shotgun' | 'rifle' | 'car' | 'blast';
/** Energy of each cause (cars: per m/s of closing speed; blasts: at the centre). */
export const CAUSES: Record<Cause, { e: number; c: CauseClass }> = {
  fist: { e: 9, c: 'blunt' },
  kick: { e: 14, c: 'blunt' },
  stun: { e: 3, c: 'blunt' },
  bat: { e: 32, c: 'blunt' },
  thrown: { e: 6, c: 'blunt' },
  revolver: { e: 50, c: 'bullet' },
  pistol: { e: 60, c: 'bullet' },
  smg: { e: 45, c: 'bullet' },
  shotgun: { e: 22, c: 'bullet' },
  rifle: { e: 120, c: 'bullet' },
  car: { e: 4, c: 'car' },
  blast: { e: 420, c: 'blast' },
};

interface Mark {
  u: number;
  v: number;
  st: GS;
  size: number;
  seed: number;
}

/** A free-standing pane (mesh space of its set): centre, unit axes along and up, half sizes. */
export interface Panel {
  c: THREE.Vector3;
  U: THREE.Vector3;
  V: THREE.Vector3;
  hw: number;
  hh: number;
  kind: GK;
  tag: string;
}

/** Panels sharing one material: their marks, and how hits reach their space. */
export class PanelSet {
  panels: Panel[] = [];
  private grid = new Map<string, number[]>();
  readonly uni: PanelUniforms = panelUniforms();
  /** Hit coordinates (world, or the room while riding) to the panels' space; null: identity. */
  toLocal: ((p: THREE.Vector3, out: THREE.Vector3) => THREE.Vector3) | null = null;
  /** Panels' space to the world as drawn (shards, sound). */
  toWorld: ((p: THREE.Vector3, out: THREE.Vector3) => THREE.Vector3) | null = null;
  /** Shown at all (a set whose meshes are out of the scene is not tested). */
  live: () => boolean = () => true;
  /** The materials drawing these panels, and whether their shaders show damage yet. */
  mats: THREE.MeshStandardMaterial[] = [];
  patched = false;
  private done = new WeakSet<THREE.Material>();
  patch() {
    this.patched = true;
    for (const m of this.mats) {
      if (this.done.has(m)) continue;
      this.done.add(m);
      breakableGlass(m, this.uni);
      m.needsUpdate = true;
    }
  }
  constructor(readonly name: string) {}
  clear() {
    this.panels.length = 0;
    this.grid.clear();
  }
  add(p: Panel) {
    const i = this.panels.length;
    this.panels.push(p);
    const k = `${Math.floor(p.c.x / 8)},${Math.floor(p.c.z / 8)}`;
    let a = this.grid.get(k);
    if (!a) this.grid.set(k, (a = []));
    a.push(i);
  }
  /** Panels near the segment a-b (mesh space). */
  near(a: THREE.Vector3, b: THREE.Vector3): number[] {
    if (this.panels.length < 64) return this.panels.map((_, i) => i);
    const out = new Set<number>();
    const n = Math.ceil(a.distanceTo(b) / 4) + 1;
    for (let s = 0; s <= n; s++) {
      const x = a.x + ((b.x - a.x) * s) / n, z = a.z + ((b.z - a.z) * s) / n;
      const cx = Math.floor(x / 8), cz = Math.floor(z / 8);
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const k of this.grid.get(`${cx + i},${cz + j}`) ?? []) out.add(k);
    }
    return [...out];
  }
}

/** The stations' glass (render/station.ts registers its panes; world space). */
export const STATION_GLASS = new PanelSet('station');
/** The subway car's side windows (render/traininterior.ts; the car's own frame). */
export const TRAIN_GLASS = new PanelSet('train');
/**
 * Let `mat` show the damage of `set`'s panels (render/glassfx.ts). The shader is patched only when
 * the first pane of the set is damaged: no other program at the start.
 */
export function glassMaterial(mat: THREE.MeshStandardMaterial, set: PanelSet) {
  if (!set.mats.includes(mat)) set.mats.push(mat);
  if (set.patched) set.patch();
}

interface Pane {
  key: string;
  kind: GK;
  /** World centre, tangent (+u / along), outward normal, half sizes. */
  c: THREE.Vector3;
  t: THREE.Vector3;
  n: THREE.Vector3;
  hw: number;
  hh: number;
  floor: number;
  shop: boolean;
  dmg: number;
  broken: boolean;
  marks: Mark[];
  /** The mark of the failure (broken / sagged). */
  fail: Mark | null;
  last: number;
  // façade panes
  seed: number;
  /** Facade u, v of the pane's middle (marks are in facade u, v too). */
  uc: number;
  vc: number;
  // panels
  set: PanelSet | null;
  pi: number;
}

/** What a pane lookup found. */
interface Found {
  key: string;
  kind: GK;
  c: THREE.Vector3;
  t: THREE.Vector3;
  n: THREE.Vector3;
  hw: number;
  hh: number;
  shop: boolean;
  seed: number;
  uc: number;
  vc: number;
  /** The hit in pane coordinates: facade u, v (façade) or along, up from the centre (panel). */
  hu: number;
  hv: number;
  set: PanelSet | null;
  pi: number;
}

export interface GlassDeps {
  game: Game;
  scene: THREE.Scene;
  /** Bystanders hear it; shop glass is property damage (Play.glassBroken). */
  onNoise?: (x: number, y: number, z: number, shop: boolean, loud: number) => void;
  /** Glass sounds (audio/glass.ts). */
  sound?: (name: string, x: number, y: number, z: number, vol: number, rate?: number) => void;
  alarm?: (x: number, y: number, z: number) => void;
}

const SECURE_CATS = /^(bank|jewelry|jewellery|jeweller|gold|pawn|watch)$/;
const REPAIR_S = 600;
const REPAIR_FAR = 350;
const MAX_PANES = 300;
const f32 = Math.fround;

export class Glass {
  readonly debris: GlassDebris;
  private panes = new Map<string, Pane>();
  private blasts: { x: number; y: number; z: number; r: number; seed: number; t: number }[] = [];
  private cells = new Map<string, Bld[]>();
  private cellOrder: string[] = [];
  private wallsOf = new Map<number, Wall[]>();
  private cs: number;
  private time = 0;
  private dirty = true;
  private camAt = new THREE.Vector3(1e9, 0, 0);
  private shops: { x: number; z: number; w: number; cat: string }[] = [];
  readonly sets: PanelSet[] = [];
  /** Counters (debug). */
  readonly count = { hits: 0, knocks: 0, cracks: 0, breaks: 0, repaired: 0, lookups: 0, lookupMs: 0 };
  private v1 = new THREE.Vector3();
  private v2 = new THREE.Vector3();
  private v3 = new THREE.Vector3();

  constructor(private d: GlassDeps) {
    this.debris = new GlassDebris(d.scene);
    this.cs = d.game.ground_cell_size();
    this.sets.push(STATION_GLASS, TRAIN_GLASS);
  }

  /** Ground-floor shops with their trade (banks and jewellers get security glass). */
  setShops(list: { x: number; z: number; w: number; cat: string }[]) {
    this.shops = list.filter((s) => SECURE_CATS.test(s.cat));
  }

  /** Read the buildings from the core again (the apartment complexes changed their seeds). */
  reloadFacades() {
    this.cells.clear();
    this.cellOrder.length = 0;
    this.wallsOf.clear();
  }


  // ------------------------------------------------------------------ façade panes
  private loadCell(cx: number, cz: number): Bld[] {
    const key = `${cx},${cz}`;
    let list = this.cells.get(key);
    if (list) return list;
    this.d.game.facade_whole(true); // (as the facade kit does)
    const d = this.d.game.facade_cell(cx, cz);
    this.d.game.facade_whole(false);
    list = [];
    const masses = massesOf(this.d.game, cx, cz);
    let o = 0;
    while (o < d.length) {
      const id = d[o], n = d[o + 1];
      const b: Bld = { id, n, h: d[o + 2], seed: d[o + 3], zone: Math.floor(d[o + 3] / 8192), kind: d[o + 4], style: d[o + 5], ...storeysAt(d, o), gf: groundPlanAt(d, o), pts: new Float32Array(n * 2), shop: new Uint8Array(n), mass: masses.get(id), cx: 0, cz: 0, r: 0 };
      o += BLD_HEAD;
      let sx = 0, sz = 0;
      for (let i = 0; i < n; i++) {
        b.pts[i * 2] = d[o];
        b.pts[i * 2 + 1] = d[o + 1];
        b.shop[i] = d[o + 2];
        sx += d[o];
        sz += d[o + 1];
        o += 3;
      }
      b.cx = sx / n;
      b.cz = sz / n;
      for (let i = 0; i < n; i++) b.r = Math.max(b.r, Math.hypot(b.pts[i * 2] - b.cx, b.pts[i * 2 + 1] - b.cz));
      list.push(b);
    }
    this.cells.set(key, list);
    this.cellOrder.push(key);
    if (this.cellOrder.length > 24) {
      const old = this.cellOrder.shift()!;
      for (const b of this.cells.get(old) ?? []) this.wallsOf.delete(b.id);
      this.cells.delete(old);
    }
    return list;
  }

  /** The building wall at a point (within `reach` m of it, met from outside along dx, dz if given). */
  private wallAt(x: number, y: number, z: number, reach: number, dx = 0, dz = 0) {
    const cs = this.cs, cx = Math.floor(x / cs), cz = Math.floor(z / cs);
    let best: { b: Bld; w: Wall; t: number; dist: number } | null = null;
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++)
        for (const b of this.loadCell(cx + i, cz + j)) {
          if (Math.abs(b.cx - x) > b.r + reach || Math.abs(b.cz - z) > b.r + reach || y > b.h + 0.5 || y < -0.5) continue;
          let ws = this.wallsOf.get(b.id);
          if (!ws) this.wallsOf.set(b.id, (ws = walls(b)));
          for (const w of ws) {
            const ex = w.bx - w.ax, ez = w.bz - w.az;
            const t = Math.max(0, Math.min(1, ((x - w.ax) * ex + (z - w.az) * ez) / (w.len * w.len)));
            const px = w.ax + ex * t, pz = w.az + ez * t;
            const out = (x - px) * w.nx + (z - pz) * w.nz;
            const dist = Math.hypot(x - px, z - pz);
            if (dist > reach || out < -0.35) continue;
            if ((dx || dz) && dx * w.nx + dz * w.nz > 0.05) continue;
            if (!best || dist < best.dist) best = { b, w, t, dist };
          }
        }
    return best;
  }

  /**
   * The façade pane at a wall point, as the shader draws it (world.ts FACADE: shop row, lobby,
   * curtain wall, punched / ribbon / fin windows), or null where the wall is solid there.
   */
  private facadePane(b: Bld, w: Wall, t: number, y: number): Found | null {
    const L = look(b);
    const s = b.seed, z = b.zone, k = b.kind;
    const row = FACADE_ROWS.get(b.id);
    const type = Math.floor(s / 256) % 32;
    const fen = row ? row.fen : type >> 3;
    const fH = L.fH, floorH = L.floorH, gr = L.groundH, colW = L.colW;
    const u = w.u0 + (w.u1 - w.u0) * t, v = y;
    if (v > fH - 0.05 || v < 0.05) return null;
    // (the other stretches of wall and what the terraces took away have no panes of their own)
    const top = topAt(b.mass, b.pts, fH, w.ax + (w.bx - w.ax) * t - w.nx * 0.3, w.az + (w.bz - w.az) * t - w.nz * 0.3);
    if (v > top - 0.05 || (v >= gr && zoneAt(b.mass, w.i, u - w.u0, v, fH))) return null;
    const shop = w.shop;
    // apartment blocks (world.ts fAptGab, aptCorr): blank gable ends, open corridors, flats on
    // the ground floor
    if (k === 5 && (w.gable || (Math.floor((s % 256) / 64) === 3 && w.nz < -0.3))) return null;
    const podAuto = (z === 3 || k === 6 || fen >= (z === 5 ? 3 : 2)) && (fH > 20 || fen === 3) && k !== 5 && z < 5.5;
    const podK = row ? row.podium : podAuto ? (kHs(s, 359) < f32(0.3) ? 3 : 1) : 0;
    const podH = podK > 0 ? storeyY(L, L.podStoreys) : 0;
    const fBase = k === 5 ? 0 : Math.max(gr, podH);
    const lobby = !shop && v < podH;
    let kind: GK, u0: number, u1: number, v0: number, v1: number, cu: number, cv: number, branch: string;
    if ((v < gr && shop) || lobby) {
      const mw = lobby ? 2.4 + kHs(s, 77) * 1.2 : L.mw;
      const gTop = lobby ? podH - 0.55 : 2.7, gBot = lobby ? 0.08 : 0.35;
      const pier = lobby && podK < 2.5 ? 0.16 : 0.07;
      const mx = u / mw;
      if (v < gBot || v > gTop || mx - Math.floor(mx) < pier) return null;
      cu = Math.floor(mx);
      cv = 0;
      u0 = (cu + pier) * mw;
      u1 = (cu + 1) * mw;
      v0 = gBot;
      v1 = gTop;
      branch = 's';
      kind = lobby ? (fH > 60 ? GK.LAMINATED : GK.TEMPERED) : z < 1.5 && fH <= 12 && kHs(s, 617) < 0.5 ? GK.ANNEALED : GK.TEMPERED;
      if (shop && !lobby) {
        // banks and jewellers: security glass behind their sign
        const px = w.ax + (w.bx - w.ax) * t, pz = w.az + (w.bz - w.az) * t;
        if (this.shops.some((q) => Math.hypot(q.x - px, q.z - pz) < q.w / 2 + 2)) kind = GK.SECURITY;
      }
    } else if (v < 2.7 && L.piloti) {
      return null;
    } else if (v < gr && !row && groundClass(b.gf, w.i, shop)) {
      // the ground floor of a wall with no shop (render/groundfloor.ts)
      cu = Math.floor(u / colW);
      cv = 0;
      const g = groundWin(b, L, groundClass(b.gf, w.i, shop), cu);
      if (!g) return null;
      u0 = (cu + 0.5 - g.w * 0.5) * colW;
      u1 = (cu + 0.5 + g.w * 0.5) * colW;
      v0 = g.sill;
      v1 = g.sill + g.h;
      if (u < u0 || u > u1 || v < v0 || v > v1) return null;
      branch = 'g';
      kind = k === 7 ? GK.WIRED : z < 1.5 || z === 4 || (z === 2 && fH <= 15) ? GK.ANNEALED : fH > 40 ? GK.LAMINATED : GK.TEMPERED;
    } else if (v >= fBase && fen === 3) {
      const pv = kHs(s, 127);
      const pw = row?.bay ? colW : pv < 0.2 ? 0.9 + pv : pv < 0.75 ? 1.2 + (pv - 0.2) * 0.8 : 1.5 + (pv - 0.75) * 1.2;
      const flags = row?.flags ?? 0;
      const capW = (row ? flags & 1 : kHs(s, 137) < f32(0.3)) ? 0.09 : 0.035;
      const spanOn = (row ? flags & 2 : kHs(s, 133) < f32(0.35)) ? 0 : 1;
      const g0 = spanOn ? 0.265 : 0.03;
      const cx = u / pw, cy = (v - gr) / floorH;
      if (cx - Math.floor(cx) < capW || cy - Math.floor(cy) < g0) return null;
      if (L.crown === 3 && v > fH - floorH * 0.8) return null;
      cu = Math.floor(cx);
      cv = Math.floor(cy);
      u0 = (cu + capW) * pw;
      u1 = (cu + 1) * pw;
      v0 = gr + floorH * (cv + g0);
      v1 = gr + floorH * (cv + 1);
      branch = 'c';
      kind = GK.LAMINATED;
    } else if (v >= fBase) {
      let winW = L.winW, winH = L.winH;
      const gx = u / colW;
      const stair = L.stairOK && Math.floor(gx) <= 0.5;
      let gy = storeyOf(L, v);
      if (stair) {
        gy += 0.5;
        winW = 0.26;
        winH = 0.62;
      }
      const fx = gx - Math.floor(gx), fy = gy - Math.floor(gy);
      let wS = 0.3;
      if (!stair && blankBay(s, L, Math.floor(gx))) return null;
      if (L.home && !stair) {
        const g = homeWin(s, L, groundClass(b.gf, w.i, shop) === 1, Math.floor(gx));
        if (!g || storeyY(L, Math.floor(gy)) + g.sill + g.h > fH - 0.9 + 1e-3) return null;
        winW = g.w;
        winH = g.h / floorH;
        wS = g.sill / floorH;
      }
      if (Math.abs(fx - 0.5) > winW * 0.5 || fy < wS || fy > wS + winH || fH - v < 0.9) return null;
      if (L.crown === 3 && v > fH - floorH * 0.8) return null;
      cu = Math.floor(gx);
      cv = Math.floor(gy);
      const off = (stair ? 0.5 * floorH : 0) - (gr - floorH);
      u0 = (cu + 0.5 - winW * 0.5) * colW;
      u1 = (cu + 0.5 + winW * 0.5) * colW;
      v0 = (cv + wS) * floorH - off;
      v1 = (cv + wS + winH) * floorH - off;
      branch = 'p';
      kind = k === 7 || stair ? GK.WIRED : z < 1.5 || z === 4 || (z === 2 && fH <= 15) ? GK.ANNEALED : fH > 40 ? GK.LAMINATED : GK.TEMPERED;
    } else return null;
    const uc = (u0 + u1) / 2, vc = (v0 + v1) / 2;
    const tc = (uc - w.u0) / Math.max(w.u1 - w.u0, 1e-4);
    const tx = (w.bx - w.ax) / w.len, tz = (w.bz - w.az) / w.len;
    return {
      key: `${b.id}|${branch}|${cu}|${cv}`,
      kind,
      c: new THREE.Vector3(w.ax + (w.bx - w.ax) * tc + w.nx * 0.02, vc, w.az + (w.bz - w.az) * tc + w.nz * 0.02),
      t: new THREE.Vector3(tx, 0, tz),
      n: new THREE.Vector3(w.nx, 0, w.nz),
      hw: (u1 - u0) / 2,
      hh: (v1 - v0) / 2,
      shop: shop && !lobby && branch === 's',
      seed: s,
      uc,
      vc,
      // the hit pulled inside the glass a little (so the shader puts it in the same pane)
      hu: Math.max(u0 + 0.04, Math.min(u1 - 0.04, u)),
      hv: Math.max(v0 + 0.04, Math.min(v1 - 0.04, v)),
      set: null,
      pi: -1,
    };
  }

  /** The façade pane at a point on (or just off) a wall. */
  paneAt(x: number, y: number, z: number, reach = 0.6, dx = 0, dz = 0): Found | null {
    const t0 = performance.now();
    const wh = this.wallAt(x, y, z, reach, dx, dz);
    const f = wh ? this.facadePane(wh.b, wh.w, wh.t, y) : null;
    this.count.lookups++;
    this.count.lookupMs += performance.now() - t0;
    return f;
  }

  // ------------------------------------------------------------------ panels
  /** First registered panel the segment a-b passes through (a, b in hit coordinates). */
  private panelOnSegment(a: THREE.Vector3, b: THREE.Vector3): { f: Found; t: number } | null {
    let best: { f: Found; t: number } | null = null;
    for (const set of this.sets) {
      if (!set.panels.length || !set.live()) continue;
      const la = set.toLocal ? set.toLocal(a, new THREE.Vector3()) : a.clone();
      const lb = set.toLocal ? set.toLocal(b, new THREE.Vector3()) : b.clone();
      const dir = lb.clone().sub(la);
      const len = dir.length();
      if (len < 1e-4) continue;
      dir.divideScalar(len);
      for (const i of set.near(la, lb)) {
        const p = set.panels[i];
        const nx = p.U.y * p.V.z - p.U.z * p.V.y, ny = p.U.z * p.V.x - p.U.x * p.V.z, nz = p.U.x * p.V.y - p.U.y * p.V.x;
        const dn = dir.x * nx + dir.y * ny + dir.z * nz;
        if (Math.abs(dn) < 1e-4) continue;
        const t = ((p.c.x - la.x) * nx + (p.c.y - la.y) * ny + (p.c.z - la.z) * nz) / dn;
        if (t < 0 || t > len || (best && t / len >= best.t)) continue;
        const qx = la.x + dir.x * t - p.c.x, qy = la.y + dir.y * t - p.c.y, qz = la.z + dir.z * t - p.c.z;
        const hu = qx * p.U.x + qy * p.U.y + qz * p.U.z, hv = qx * p.V.x + qy * p.V.y + qz * p.V.z;
        if (Math.abs(hu) > p.hw || Math.abs(hv) > p.hh) continue;
        best = { f: this.panelFound(set, i, hu, hv, dn > 0 ? -1 : 1), t: t / len };
      }
    }
    return best;
  }

  private panelFound(set: PanelSet, i: number, hu: number, hv: number, side: number): Found {
    const p = set.panels[i];
    const c = set.toWorld ? set.toWorld(p.c, new THREE.Vector3()) : p.c.clone();
    const e = set.toWorld ? set.toWorld(this.v1.copy(p.c).add(p.U), new THREE.Vector3()) : p.c.clone().add(p.U);
    const t = e.sub(c).normalize();
    // outward: away from the side the hit came from
    const n = new THREE.Vector3(-t.z, 0, t.x).multiplyScalar(-side);
    return { key: `${set.name}|${i}`, kind: p.kind, c, t, n, hw: p.hw, hh: p.hh, shop: false, seed: 0, uc: 0, vc: 0, hu, hv, set, pi: i };
  }

  // ------------------------------------------------------------------ damage
  private paneOf(f: Found): Pane {
    let p = this.panes.get(f.key);
    if (!p) {
      p = {
        key: f.key,
        kind: f.kind,
        c: f.c,
        t: f.t,
        n: f.n,
        hw: f.hw,
        hh: f.hh,
        floor: f.set ? f.c.y - f.hh - 0.05 : this.d.game.ground_y(f.c.x + f.n.x * 0.8, f.c.z + f.n.z * 0.8),
        shop: f.shop,
        dmg: 0,
        broken: false,
        marks: [],
        fail: null,
        last: this.time,
        seed: f.seed,
        uc: f.uc,
        vc: f.vc,
        set: f.set,
        pi: f.pi,
      };
      // inside a recent blast: already gone
      for (const b of this.blasts) if (!f.set && p.c.distanceTo(this.v1.set(b.x, b.y, b.z)) < b.r * 0.6) p.broken = true;
      this.panes.set(f.key, p);
    }
    return p;
  }

  /** Apply a hit of `cause` (energy scaled by `k`) to a found pane; returns what happened. */
  private apply(f: Found, cause: Cause, k = 1): 'none' | 'knock' | 'crack' | 'break' {
    ensureCrackAtlas();
    if (f.set && !f.set.patched) f.set.patch();
    const p = this.paneOf(f);
    if (p.broken) return 'none';
    const K = KINDS[p.kind], C = CAUSES[cause];
    const e = C.e * k * K.f[C.c];
    const bullet = C.c === 'bullet';
    p.last = this.time;
    this.count.hits++;
    this.dirty = true;
    const big = Math.min(1, (p.hw * p.hh * 4) / 4);
    const seed = Math.random();
    if (e < K.threshold) {
      this.count.knocks++;
      // laminated (and security) glass chips where it is struck
      if (p.kind === GK.LAMINATED || p.kind === GK.SECURITY) this.addMark(p, { u: f.hu, v: f.hv, st: GS.CRACK, size: bullet ? 0.07 : 0.035 + e * 0.002, seed });
      this.snd(bullet ? 'glass_ping' : 'glass_knock', p.c, 0.5 + Math.min(0.5, e / 30), p.kind === GK.SECURITY || p.kind === GK.TEMPERED ? 0.85 : 1);
      return 'knock';
    }
    p.dmg += e;
    if (p.dmg < K.hp) {
      this.count.cracks++;
      // still in the frame: the kind's own crack (tempered glass shows nothing until it goes)
      if (p.kind !== GK.TEMPERED) {
        const size = bullet ? 0.13 + Math.random() * 0.08 : p.kind === GK.ANNEALED ? 0.35 + Math.random() * 0.2 : p.kind === GK.WIRED ? 0.22 + e * 0.004 : Math.min(0.42, 0.08 + e * 0.006);
        this.addMark(p, { u: f.hu, v: f.hv, st: bullet ? GS.BULLET : GS.CRACK, size, seed });
      }
      this.snd(bullet ? 'glass_bullet' : 'glass_crack', p.c, 0.7, 1 + (Math.random() - 0.5) * 0.15);
      this.d.onNoise?.(p.c.x, p.c.y, p.c.z, p.shop, 0.35);
      return 'crack';
    }
    // it fails
    this.count.breaks++;
    p.broken = true;
    const out = this.v1.copy(p.n), along = this.v2.copy(p.t);
    const area = p.hw * p.hh * 4;
    if (K.fail === 'shards') {
      p.fail = { u: f.hu, v: f.hv, st: GS.BROKEN, size: 0.3, seed };
      this.debris.spawn('shard', Math.round(Math.min(26, 6 + area * 9)), p.c, along, out, p.hw * 0.9, p.hh * 0.9, p.floor, 1.6, [0.06, 0.32]);
      this.debris.spawn('shard', Math.round(Math.min(30, 8 + area * 10)), p.c, along, out, p.hw, p.hh, p.floor, 1.2, [0.02, 0.07]);
      this.snd(big > 0.5 ? 'glass_break' : 'glass_break_small', p.c, 1, 1 + (Math.random() - 0.5) * 0.12);
    } else if (K.fail === 'cubes') {
      p.fail = { u: f.hu, v: f.hv, st: GS.BROKEN, size: 0.3, seed };
      this.debris.spawn('cube', Math.round(Math.min(320, 40 + area * 70)), p.c, along, out, p.hw, p.hh, p.floor, 1.1, [0.012, 0.022]);
      this.snd('glass_tempered', p.c, 1, 1 + (Math.random() - 0.5) * 0.1);
    } else if (K.fail === 'wired') {
      p.fail = { u: f.hu, v: f.hv, st: GS.BROKEN, size: 0.32, seed };
      this.debris.spawn('shard', 5, p.c, along, out, 0.2, 0.2, p.floor, 0.8, [0.03, 0.09]);
      this.snd('glass_crack', p.c, 1, 0.8);
    } else {
      p.fail = { u: f.hu, v: f.hv, st: GS.SAG, size: 0.3, seed };
      this.debris.spawn('flake', 3, p.c, along, out, p.hw * 0.4, p.hh * 0.4, p.floor, 0.6, [0.12, 0.28]);
      this.debris.spawn('cube', 30, p.c, along, out, p.hw * 0.5, p.hh * 0.5, p.floor, 0.7, [0.006, 0.012]);
      this.snd('glass_crack', p.c, 1, 0.7);
      this.snd('glass_knock', p.c, 0.8, 0.6);
    }
    if (p.shop) this.d.alarm?.(p.c.x, p.c.y, p.c.z);
    this.d.onNoise?.(p.c.x, p.c.y, p.c.z, p.shop, 1);
    return 'break';
  }

  private addMark(p: Pane, m: Mark) {
    p.marks.push(m);
    // a pane keeps its four biggest marks
    if (p.marks.length > 4) {
      p.marks.sort((a, b) => b.size - a.size);
      p.marks.length = 4;
    }
  }

  private snd(name: string, c: THREE.Vector3, vol: number, rate = 1) {
    this.d.sound?.(name, c.x, c.y, c.z, vol, rate);
  }

  // ------------------------------------------------------------------ hits from play
  /**
   * A round (or pellet) from `o` to `end`: the first registered panel it passes, and the façade
   * pane at `end` when it stopped at a wall. `w` names the weapon.
   */
  shot(o: THREE.Vector3, end: THREE.Vector3, w: Cause, wall: boolean, k = 1): 'none' | 'knock' | 'crack' | 'break' {
    // the core walls glass lines (screen doors, balustrades) on its grid, so a round stopped by a
    // wall may have stopped a little short of the pane itself: look 0.6 m on
    const far = wall ? end.clone().sub(o).setLength(end.distanceTo(o) + 0.6).add(o) : end;
    const p = this.panelOnSegment(o, far);
    let r: 'none' | 'knock' | 'crack' | 'break' = 'none';
    if (p) {
      r = this.apply(p.f, w, k);
      // a round passes through glass that gives way or is holed; stopped by what holds
      if (r === 'knock') return r;
    }
    if (!wall) return r;
    const dx = end.x - o.x, dz = end.z - o.z, l = Math.hypot(dx, dz) || 1;
    const f = this.paneAt(end.x, end.y, end.z, 0.5, dx / l, dz / l);
    return f ? this.apply(f, w, k) : r;
  }

  /**
   * A blow at arm's reach (fist, kick, melee weapon) from (x, y, z) along heading `face`, or a car
   * meeting a wall at (x, z) with closing speed `k` m/s (cause 'car', heights 0.4-1.2 m).
   */
  blow(x: number, y: number, z: number, face: number, cause: Cause, reach: number, k = 1): boolean {
    const fx = Math.sin(face), fz = Math.cos(face);
    const hy = cause === 'car' ? y + 0.8 : y + (cause === 'kick' ? 0.7 : 1.3);
    const a = new THREE.Vector3(x, hy, z), b = new THREE.Vector3(x + fx * reach, hy, z + fz * reach);
    const p = this.panelOnSegment(a, b);
    if (p) return this.apply(p.f, cause, k) !== 'none';
    // the wall ahead, as the camera ray finds it (the core grid), then the pane there
    const clear = this.d.game.camera_clear(a.x, a.y, a.z, b.x, b.y, b.z);
    if (clear > 0.999 && cause !== 'car') return false;
    const t = cause === 'car' ? reach : reach * clear;
    const f = this.paneAt(x + fx * t, hy, z + fz * t, cause === 'car' ? 1.2 : 0.45, fx, fz);
    return f ? this.apply(f, cause, k) !== 'none' : false;
  }

  /** A car against a wall at (x, z): closing speed `dv` m/s. */
  ram(x: number, y: number, z: number, nx: number, nz: number, dv: number) {
    if (dv < 3) return;
    for (const h of [0.5, 1.1]) {
      const f = this.paneAt(x, y + h, z, 1.2, -nx, -nz);
      if (f) this.apply(f, 'car', dv);
    }
  }

  /** An explosion at (x, y, z), reach `r` m: every pane in reach (laminated may hold). */
  blast(x: number, y: number, z: number, r: number) {
    ensureCrackAtlas();
    const R = Math.max(6, r * 1.6);
    const seed = Math.random() * 100;
    this.blasts.push({ x, y, z, r: R, seed, t: this.time });
    if (this.blasts.length > 4) this.blasts.shift();
    this.dirty = true;
    // registered panels within reach: each takes the blast's energy falling off with distance
    for (const set of this.sets) {
      if (!set.live()) continue;
      const c = set.toLocal ? set.toLocal(this.v3.set(x, y, z), new THREE.Vector3()) : new THREE.Vector3(x, y, z);
      set.panels.forEach((p, i) => {
        const dd = p.c.distanceTo(c);
        if (dd < R) this.apply(this.panelFound(set, i, 0, 0, 1), 'blast', (1 - dd / R) ** 2);
      });
    }
    // shards out of the façade panes in reach: sample the walls round the blast (up to 40 panes)
    let n = 0;
    const seen = new Set<string>();
    const outer = this.wallsNear(x, z, R);
    for (const { b, w } of outer) {
      for (let u = 0; u < w.len && n < 40; u += 1.2) {
        const tt = u / w.len;
        const px = w.ax + (w.bx - w.ax) * tt, pz = w.az + (w.bz - w.az) * tt;
        for (let yy = 1.4; yy < Math.min(b.h, y + R) && n < 40; yy += 1.6) {
          if (Math.hypot(px - x, yy - y, pz - z) > R * 0.6) continue;
          const f = this.facadePane(b, w, tt, yy);
          if (!f || seen.has(f.key)) continue;
          seen.add(f.key);
          const p = this.paneOf(f);
          if (p.broken && p.fail) continue;
          p.broken = true;
          p.last = this.time;
          n++;
          const K = KINDS[p.kind];
          if (K.fail === 'cubes') this.debris.spawn('cube', 30, p.c, p.t, p.n, p.hw, p.hh, p.floor, 3, [0.012, 0.022]);
          else if (K.fail === 'shards') this.debris.spawn('shard', 8, p.c, p.t, p.n, p.hw, p.hh, p.floor, 3.5, [0.04, 0.25]);
          else this.debris.spawn('flake', 1, p.c, p.t, p.n, p.hw * 0.5, p.hh * 0.5, p.floor, 2, [0.1, 0.25]);
          if (p.shop) this.d.alarm?.(p.c.x, p.c.y, p.c.z);
        }
      }
    }
    if (n) this.snd('glass_break', this.v1.set(x, y + 3, z), 1, 0.85);
    this.count.breaks += n;
  }

  private wallsNear(x: number, z: number, r: number) {
    const out: { b: Bld; w: Wall }[] = [];
    const cs = this.cs, c0x = Math.floor((x - r) / cs), c1x = Math.floor((x + r) / cs), c0z = Math.floor((z - r) / cs), c1z = Math.floor((z + r) / cs);
    for (let cx = c0x; cx <= c1x; cx++)
      for (let cz = c0z; cz <= c1z; cz++)
        for (const b of this.loadCell(cx, cz)) {
          if (Math.hypot(b.cx - x, b.cz - z) > b.r + r) continue;
          let ws = this.wallsOf.get(b.id);
          if (!ws) this.wallsOf.set(b.id, (ws = walls(b)));
          for (const w of ws) {
            const ex = w.bx - w.ax, ez = w.bz - w.az;
            const t = Math.max(0, Math.min(1, ((x - w.ax) * ex + (z - w.az) * ez) / (w.len * w.len)));
            if (Math.hypot(w.ax + ex * t - x, w.az + ez * t - z) < r && (x - w.ax) * w.nx + (z - w.az) * w.nz > -0.5) out.push({ b, w });
          }
        }
    return out;
  }

  // ------------------------------------------------------------------ vehicles
  // Side and rear windows are tempered (gone in cubes once broken), the windscreen laminated (a web
  // round each hit that never falls out). Drawn by the vehicle damage shader (render/damage.ts)
  // from CarInst.glassBits / glassWeb; repaired with the façade panes' rule.
  private cars = new Map<CarInst, { e: number[]; last: number }>();

  private carGlass(c: CarInst, face: number, across: number, y: number, cause: Cause, k: number) {
    if (c.t >= 10) return 'none'; // scooters, motorbikes, bicycles: no glazing
    const [hw, hl] = CAR_HALF[c.t];
    const bus = hl > 3;
    let st = this.cars.get(c);
    if (!st) {
      if (this.cars.size >= 40) return 'none';
      this.cars.set(c, (st = { e: [0, 0, 0, 0], last: this.time }));
    }
    st.last = this.time;
    const kind = face === 0 ? GK.LAMINATED : GK.TEMPERED;
    const K = KINDS[kind], C = CAUSES[cause];
    const e = C.e * k * K.f[C.c];
    const cs = Math.cos(c.yaw), sn = Math.sin(c.yaw);
    const base = c.y ?? this.d.game.ground_y(c.x, c.z);
    // the pane's centre in the world (for sound and cubes)
    const lx = face === 2 ? hw : face === 3 ? -hw : across, lz = face === 0 ? hl * (bus ? 0.97 : 0.25) : face === 1 ? -hl * (bus ? 0.97 : 0.62) : across;
    const ctr = new THREE.Vector3(c.x + lx * cs + lz * sn, base + y, c.z - lx * sn + lz * cs);
    const out = face >= 2 ? new THREE.Vector3(cs * (face === 2 ? 1 : -1), 0, -sn * (face === 2 ? 1 : -1)) : new THREE.Vector3(sn * (face === 0 ? 1 : -1), 0, cs * (face === 0 ? 1 : -1));
    const along = new THREE.Vector3(-out.z, 0, out.x);
    if (e < K.threshold) {
      this.snd(kind === GK.LAMINATED ? 'glass_ping' : 'glass_knock', ctr, 0.5, 1.2);
      return 'knock';
    }
    if (face === 0) {
      st.e[0] += e;
      const hits = Math.min(9, Math.floor((c.glassWeb ?? 0)) + 1);
      const a = Math.max(-1, Math.min(1, across / (hw * 0.5)));
      c.glassWeb = hits + (a + 1) / 2.01;
      ensureCrackAtlas();
      this.snd(C.c === 'bullet' ? 'glass_bullet' : 'glass_crack', ctr, 0.8);
      this.debris.spawn('cube', 12, ctr, along, out, 0.2, 0.15, base, 0.6, [0.004, 0.009]);
      this.count.cracks++;
      return 'crack';
    }
    const bit = face === 1 ? 4 : face === 2 ? 1 : 2;
    const bits = c.glassBits ?? 0;
    if (bits & bit) return 'none';
    st.e[face] += e;
    if (st.e[face] < K.hp) {
      this.snd('glass_knock', ctr, 0.6);
      return 'crack';
    }
    c.glassBits = bits | bit;
    const hwP = face === 1 ? hw * 0.75 : (bus ? hl * 0.8 : hl * 0.38), hhP = bus ? 0.55 : 0.22;
    this.debris.spawn('cube', bus ? 220 : 110, ctr, along, out, hwP, hhP, base, 1.0, [0.01, 0.018]);
    this.snd('glass_tempered', ctr, 0.9);
    this.d.onNoise?.(ctr.x, ctr.y, ctr.z, false, 0.35);
    this.count.breaks++;
    return 'break';
  }

  /** A round that struck car `c` at `end` (from `o`). */
  carShot(c: CarInst, o: THREE.Vector3, end: THREE.Vector3, cause: Cause, k = 1): void {
    const [hw, hl] = CAR_HALF[c.t] ?? [1, 2];
    const cs = Math.cos(c.yaw), sn = Math.sin(c.yaw);
    const dx = end.x - c.x, dz = end.z - c.z;
    const lx = dx * cs - dz * sn, lz = dx * sn + dz * cs;
    const y = end.y - (c.y ?? this.d.game.ground_y(c.x, c.z));
    const bus = hl > 3;
    if (y < (bus ? 1.0 : 0.85) || y > (bus ? 2.9 : 1.55)) return; // bodywork, wheels or roof
    // the face the round came in by: where its line enters the car's footprint (slab test)
    const ox = o.x - c.x, oz = o.z - c.z;
    const lox = ox * cs - oz * sn, loz = ox * sn + oz * cs;
    const ldx = lx - lox, ldz = lz - loz;
    const tx = Math.abs(ldx) > 1e-6 ? (-Math.sign(ldx) * hw - lox) / ldx : -Infinity;
    const tz = Math.abs(ldz) > 1e-6 ? (-Math.sign(ldz) * hl - loz) / ldz : -Infinity;
    const endFace = tz >= tx;
    // the windscreen sits behind the bonnet: a car's nose below it is metal
    if (endFace && ldz < 0 && !bus && y < 1.0) return;
    if (endFace) this.carGlass(c, ldz < 0 ? 0 : 1, lx, y, cause, k);
    else this.carGlass(c, ldx < 0 ? 2 : 3, lz, y, cause, k);
  }

  /** A crash (render/damage.ts addDamage): closing speed `dv`, face 0 front .. 3 -x side. */
  carCrash(c: CarInst, face: number, along: number, dv: number, hard: number) {
    const k = dv * hard;
    if (face === 0) {
      // the windscreen crazes from about 35 km/h into something hard
      if (k > 9.5) this.carGlass(c, 0, along * 0.5, 1.15, 'car', k);
    } else if (face === 1) {
      if (k > 12) this.carGlass(c, 1, 0, 1.1, 'car', k);
    } else if (k > 7) this.carGlass(c, face, along, 1.1, 'car', k * 1.4); // the door caves in on the window
  }

  // ------------------------------------------------------------------ per frame
  update(dt: number, cam: THREE.Vector3, px: number, pz: number) {
    this.time += dt;
    for (const [c, st] of this.cars) {
      if (this.time - st.last > REPAIR_S || Math.hypot(c.x - px, c.z - pz) > REPAIR_FAR) {
        c.glassBits = 0;
        c.glassWeb = 0;
        this.cars.delete(c);
        this.count.repaired++;
      }
    }
    this.debris.update(dt);
    if (this.debris.landed > 0 && Math.random() < 0.3) this.d.sound?.('glass_tinkle', cam.x, cam.y, cam.z, 0.12, 1.2);
    // repairs: ten minutes after the last damage, or once the player is far off
    for (const [k, p] of this.panes) {
      if (this.time - p.last > REPAIR_S || (!p.set && Math.hypot(p.c.x - px, p.c.z - pz) > REPAIR_FAR)) {
        this.panes.delete(k);
        this.count.repaired++;
        this.dirty = true;
      }
    }
    if (this.panes.size > MAX_PANES) {
      const far = [...this.panes.values()].sort((a, b) => Math.hypot(b.c.x - px, b.c.z - pz) - Math.hypot(a.c.x - px, a.c.z - pz));
      for (const p of far.slice(0, this.panes.size - MAX_PANES)) this.panes.delete(p.key);
      this.dirty = true;
    }
    this.blasts = this.blasts.filter((b) => this.time - b.t < REPAIR_S && Math.hypot(b.x - px, b.z - pz) < REPAIR_FAR);
    if (!this.dirty && cam.distanceToSquared(this.camAt) < 9) return;
    this.dirty = false;
    this.camAt.copy(cam);
    this.upload(cam);
  }

  /** Marks nearest the camera into the shaders' uniforms. */
  private upload(cam: THREE.Vector3) {
    // façade: blasts first, then pane marks by distance
    const A = FACADE_GLASS.uGlA.value, B = FACADE_GLASS.uGlB.value;
    let n = 0;
    for (const b of this.blasts) {
      if (n >= FACADE_GLASS_N) break;
      A[n].set(b.x, b.y, b.z, 8 * GS.BLAST);
      B[n].set(b.r, 0, 0, b.seed);
      n++;
    }
    const fac = [...this.panes.values()].filter((p) => !p.set && (p.broken ? p.fail : p.marks.length)).sort((a, b) => a.c.distanceToSquared(cam) - b.c.distanceToSquared(cam));
    for (const p of fac) {
      const list = p.broken ? (p.fail ? [p.fail] : []) : p.marks;
      for (const m of list) {
        if (n >= FACADE_GLASS_N) break;
        A[n].set(p.seed, m.u, m.v, p.kind + 8 * m.st);
        B[n].set(p.c.x, p.c.z, m.size, m.seed);
        n++;
      }
    }
    FACADE_GLASS.uGlN.value = n;
    // panels, per set
    for (const set of this.sets) {
      const U = set.uni;
      let k = 0;
      const ps = [...this.panes.values()].filter((p) => p.set === set).sort((a, b) => a.c.distanceToSquared(cam) - b.c.distanceToSquared(cam));
      for (const p of ps) {
        const P = set.panels[p.pi];
        if (!P) continue;
        const list = p.broken ? (p.fail ? [p.fail] : []) : p.marks;
        for (const m of list) {
          if (k >= PANEL_GLASS_N) break;
          U.uPgA.value[k].set(P.c.x, P.c.y, P.c.z, p.kind + 8 * m.st);
          U.uPgB.value[k].set(P.U.x, P.U.y, P.U.z, P.hw);
          U.uPgC.value[k].set(P.V.x, P.V.y, P.V.z, P.hh);
          U.uPgD.value[k].set(m.u, m.v, m.size, m.seed);
          k++;
        }
      }
      U.uPgN.value = k;
    }
  }

  /** Everything whole again (debug). */
  repairAll() {
    this.panes.clear();
    for (const c of this.cars.keys()) c.glassBits = c.glassWeb = 0;
    this.cars.clear();
    this.blasts.length = 0;
    this.debris.clear();
    this.dirty = true;
  }

  stats() {
    let broken = 0, cracked = 0;
    for (const p of this.panes.values()) p.broken ? broken++ : p.marks.length && cracked++;
    return { panes: this.panes.size, broken, cracked, blasts: this.blasts.length, debris: this.debris.count, marks: FACADE_GLASS.uGlN.value, panels: this.sets.map((s) => `${s.name}:${s.panels.length}`), cars: [...this.cars.keys()].map((c) => ({ t: c.t, bits: c.glassBits ?? 0, web: c.glassWeb ?? 0 })), ...this.count };
  }

  /** Debug: the panes, their kind and state. */
  list() {
    return [...this.panes.values()].map((p) => ({ key: p.key, kind: KINDS[p.kind].name, dmg: Math.round(p.dmg), broken: p.broken, marks: p.marks.length, x: +p.c.x.toFixed(2), y: +p.c.y.toFixed(2), z: +p.c.z.toFixed(2), nx: +p.n.x.toFixed(2), nz: +p.n.z.toFixed(2), hw: +p.hw.toFixed(2), hh: +p.hh.toFixed(2) }));
  }

  /**
   * Debug: hit whatever glass is at (x, y, z) with `cause` (`n` times), coming along heading
   * `face` (radians, the way the hitter looks). Façade panes are found within 0.6 m of a wall,
   * panels along a 1.5 m line through the point.
   */
  hit(x: number, y: number, z: number, face: number, cause: Cause = 'fist', n = 1) {
    const fx = Math.sin(face), fz = Math.cos(face);
    const out: string[] = [];
    for (let i = 0; i < n; i++) {
      const a = new THREE.Vector3(x - fx * 0.75, y, z - fz * 0.75), b = new THREE.Vector3(x + fx * 0.75, y, z + fz * 0.75);
      const p = this.panelOnSegment(a, b);
      const f = p?.f ?? this.paneAt(x, y, z, 0.6, fx, fz);
      out.push(f ? `${KINDS[f.kind].name}:${this.apply(f, cause)}` : 'no glass');
    }
    return out;
  }

  /** Debug: what glass (if any) is at a wall point. */
  probe(x: number, y: number, z: number, face?: number) {
    const f = face === undefined ? this.paneAt(x, y, z, 0.6) : this.paneAt(x, y, z, 0.6, Math.sin(face), Math.cos(face));
    return f ? { key: f.key, kind: KINDS[f.kind].name, shop: f.shop, c: [f.c.x, f.c.y, f.c.z].map((v) => +v.toFixed(2)), n: [f.n.x, f.n.z].map((v) => +v.toFixed(2)), hw: +f.hw.toFixed(2), hh: +f.hh.toFixed(2) } : null;
  }

  /**
   * Debug: façade panes of each kind near (x, z): per kind, `n` neighbouring panes of one storey of
   * one wall (centre, facing heading, half sizes), nearest walls first.
   */
  samples(x: number, z: number, r = 60, n = 3) {
    type S = { x: number; y: number; z: number; face: number; key: string; hw: number; hh: number };
    const out: Record<string, S[]> = {};
    const ws = this.wallsNear(x, z, r).sort((a, b) => Math.hypot((a.w.ax + a.w.bx) / 2 - x, (a.w.az + a.w.bz) / 2 - z) - Math.hypot((b.w.ax + b.w.bx) / 2 - x, (b.w.az + b.w.bz) / 2 - z));
    for (const { b, w } of ws) {
      // a wall facing another building's wall close by (a party wall) is no use for a picture
      const mx = (w.ax + w.bx) / 2 + w.nx * 2.5, mz = (w.az + w.bz) / 2 + w.nz * 2.5;
      if (this.d.game.camera_clear((w.ax + w.bx) / 2 + w.nx * 0.3, 2, (w.az + w.bz) / 2 + w.nz * 0.3, mx, 2, mz) < 0.99) continue;
      for (let y = 1.3; y < Math.min(b.h, 24); y += 0.55) {
        const row = new Map<string, S & { kind: string }>();
        for (let u = 0.3; u < w.len; u += 0.25) {
          const f = this.facadePane(b, w, u / w.len, y);
          if (!f || row.has(f.key)) continue;
          row.set(f.key, { kind: KINDS[f.kind].name + (f.shop ? '(상점)' : ''), x: f.c.x, y: f.vc, z: f.c.z, face: Math.atan2(-f.n.x, -f.n.z), key: f.key, hw: f.hw, hh: f.hh });
        }
        const byKind = new Map<string, S[]>();
        for (const v of row.values()) {
          let a = byKind.get(v.kind);
          if (!a) byKind.set(v.kind, (a = []));
          a.push(v);
        }
        for (const [k, a] of byKind) if (!out[k] && a.length >= n) out[k] = a.slice(0, n);
      }
    }
    return out;
  }

}

/**
 * Register every box of a station builder's glass as a panel of `set` (the thin side is the
 * pane's thickness): screen doors (2 m and taller) and gate glass tempered, balustrades laminated.
 */
export function tapGlassBuilder(builder: { box: (x: number, y: number, z: number, yaw: number, sx: number, sy: number, sz: number, ...r: number[]) => void }, set: PanelSet) {
  const box = builder.box.bind(builder);
  builder.box = (x, y, z, yaw, sx, sy, sz, ...r) => {
    box(x, y, z, yaw, sx, sy, sz, ...r);
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const thinX = sx < sz;
    if (Math.min(sx, sz) > 0.06 || sy < 0.2) return;
    const U = thinX ? new THREE.Vector3(s, 0, c) : new THREE.Vector3(c, 0, -s);
    const hw = (thinX ? sz : sx) / 2;
    const kind = sy >= 2 ? GK.TEMPERED : sy >= 0.9 && hw > 1.2 ? GK.LAMINATED : GK.TEMPERED;
    set.add({ c: new THREE.Vector3(x, y, z), U, V: new THREE.Vector3(0, 1, 0), hw, hh: sy / 2, kind, tag: sy >= 2 ? 'psd' : 'rail' });
  };
}

/** Weapon id to glass cause. */
export function causeOf(w: string): Cause {
  return w === 'revolver' || w === 'pistol' || w === 'smg' || w === 'shotgun' || w === 'rifle'
    ? w
    : w === 'stungun' ? 'stun' : w === 'gasgun' || w === 'bottle' || w === 'brick' ? 'thrown' : w === 'bat' || w === 'pipe' ? 'bat' : w === 'umbrella' ? 'kick' : 'fist';
}
