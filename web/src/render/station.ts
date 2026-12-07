// Hongik Univ. station (Line 2) underground: concourse (B1) with gate lines and ticket machines,
// island platform (B2) with full-height screen doors, tracks and tunnel, street stairs, platform
// stairs with escalators. Layout and collision come from the Rust core (kta_core::subway); this
// file only draws it.
//
// Spaces are oriented rectangles (flat floors, or ramps drawn as steps). Floors and ceilings are
// laid out on a 1 m grid in each space so holes (stair and escalator wells through the concourse
// slab, street stair openings) can be cut cell by cell; wall pieces come from the core's wall list.

import { bayRects, buildShops, planShops, type ShopPoint, type ShopUnit } from './stationshops';
import type { Walker } from './humans';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Game } from '../wasm/kta_wasm.js';
import { ENT, brushedTex, tactileTex } from './entrance';
import { Trains, type TrainEvent } from './subwaytrain';
import { detail } from './detail';
import { furnish, AREX, GJ } from './stationkit';
import { bmMaterial } from './bmtex';
import { LINES, stationDef, stationShops, type LineDef, type StationDef, type StationLine, type WallKind } from '../sim/stations';
import { stationSurface, contactStripMaterial, contactPadMaterial } from './stationlook';

const CONCOURSE = 0, CORRIDOR = 1, EXIT_STAIR = 2, PLATFORM = 3, PLAT_STAIR = 4, SHOP = 5;
const F_STATION = 0, F_GATES = 1, F_MACHINES = 2, F_EXIT_SIGN = 3, F_ESCALATOR = 4, F_SHUTTER = 5;
/** Transfer passage half width (subway.rs TRANSFER_HALF_W). */
const TRANSFER_HW = 3.5;
const Y_CONCOURSE = -5.6, Y_PLATFORM = -11.8, H_PLATFORM = 4.4;
// Track centre: the car side runs ~0.3 m outside the screen doors, as on the real line.
const TRACK_OFFSET = 6.85;
const LINE2 = '#00a84d'; // Seoul Metro Line 2 green (the line's own identity colour)

interface Space {
  kind: number; cx: number; cz: number; yaw: number; hx: number; hz: number;
  y0: number; y1: number; clear: number; level: number; open: boolean;
}

/** Oriented rectangle helpers (same axes as kta_core::subway::Space). */
const axes = (yaw: number) => ({ ax: [Math.cos(yaw), -Math.sin(yaw)], az: [Math.sin(yaw), Math.cos(yaw)] });
function toWorld(s: { cx: number; cz: number; yaw: number }, lx: number, lz: number): [number, number] {
  const { ax, az } = axes(s.yaw);
  return [s.cx + ax[0] * lx + az[0] * lz, s.cz + ax[1] * lx + az[1] * lz];
}
function toLocal(s: { cx: number; cz: number; yaw: number }, x: number, z: number): [number, number] {
  const { ax, az } = axes(s.yaw);
  const dx = x - s.cx, dz = z - s.cz;
  return [dx * ax[0] + dz * ax[1], dx * az[0] + dz * az[1]];
}
const floorAt = (s: Space, lz: number) => s.y0 + (s.y1 - s.y0) * Math.min(1, Math.max(0, (lz + s.hz) / (2 * s.hz)));

/** Rectangle in a frame (hole / footprint). */
interface Rect { cx: number; cz: number; yaw: number; hx: number; hz: number }
const inRect = (r: Rect, x: number, z: number, m = 0) => {
  const [lx, lz] = toLocal(r, x, z);
  return Math.abs(lx) <= r.hx + m && Math.abs(lz) <= r.hz + m;
};

// ------------------------------------------------------------------ textures
export function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, srgb = true, repeat = true) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}
export function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

/** Granite floor tiles, 4 x 4 tiles of 0.6 m (texture spans 2.4 m). */
function graniteTex(base: [number, number, number], seed: number) {
  return canvasTex(512, 512, (g) => {
    const r = rng(seed);
    const T = 128;
    for (let ty = 0; ty < 4; ty++) for (let tx = 0; tx < 4; tx++) {
      const k = 0.94 + r() * 0.1;
      g.fillStyle = `rgb(${base[0] * k},${base[1] * k},${base[2] * k})`;
      g.fillRect(tx * T, ty * T, T, T);
      for (let i = 0; i < 900; i++) {
        const v = r();
        const c = v < 0.5 ? 0.6 + r() * 0.2 : 1.05 + r() * 0.15;
        g.fillStyle = `rgba(${base[0] * c},${base[1] * c},${base[2] * c},0.7)`;
        g.fillRect(tx * T + r() * T, ty * T + r() * T, 1 + r() * 2, 1 + r() * 2);
      }
    }
    g.strokeStyle = 'rgba(60,60,58,0.55)';
    g.lineWidth = 2;
    for (let i = 0; i <= 4; i++) {
      g.beginPath(); g.moveTo(i * T, 0); g.lineTo(i * T, 512); g.stroke();
      g.beginPath(); g.moveTo(0, i * T); g.lineTo(512, i * T); g.stroke();
    }
  });
}

/** Enamel wall panels (texture spans 2.4 m wide x 3.2 m tall): pale panels over a darker dado. */
function wallTex(band = LINE2) {
  return canvasTex(512, 683, (g) => {
    const r = rng(7);
    const H = 683, dado = H - (0.9 / 3.2) * H;
    for (let py = 0; py < 4; py++) for (let px = 0; px < 2; px++) {
      const k = 0.97 + r() * 0.05;
      g.fillStyle = `rgb(${226 * k},${224 * k},${216 * k})`;
      g.fillRect(px * 256, (py * dado) / 4, 256, dado / 4);
    }
    g.fillStyle = '#6f7275';
    g.fillRect(0, dado, 512, H - dado);
    g.fillStyle = band;
    g.fillRect(0, dado - 14, 512, 10);
    g.strokeStyle = 'rgba(90,90,88,0.6)';
    g.lineWidth = 2;
    for (let i = 0; i <= 2; i++) { g.beginPath(); g.moveTo(i * 256, 0); g.lineTo(i * 256, dado); g.stroke(); }
    for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(0, (i * dado) / 4); g.lineTo(512, (i * dado) / 4); g.stroke(); }
  });
}

/** Small glazed ceramic tiles, 10 cm (texture spans 2.4 m x 3.2 m): the finish of the 1970s–80s lines. */
function tileWallTex(band: string) {
  return canvasTex(512, 683, (g) => {
    const r = rng(31);
    const H = 683, n = 32, th = H / n, tw = 512 / 24;
    for (let j = 0; j < n; j++) for (let i = 0; i < 24; i++) {
      // row 0 is the top; the dado is the bottom 0.9 m (9 rows), two band rows above it
      const fromFloor = n - 1 - j;
      const k = 0.94 + r() * 0.1;
      if (fromFloor < 9) g.fillStyle = `rgb(${118 * k},${112 * k},${104 * k})`;
      else if (fromFloor < 11 || fromFloor === 24) g.fillStyle = band;
      else g.fillStyle = `rgb(${232 * k},${226 * k},${208 * k})`;
      g.fillRect(i * tw, j * th, tw, th);
      if (fromFloor >= 9 && fromFloor < 11 || fromFloor === 24) {
        g.fillStyle = `rgba(255,255,255,${0.04 + r() * 0.1})`;
        g.fillRect(i * tw, j * th, tw, th);
      }
      // glaze highlight along the top edge of each tile
      g.fillStyle = 'rgba(255,255,255,0.16)';
      g.fillRect(i * tw + 1, j * th + 1, tw - 2, 2);
    }
    g.strokeStyle = 'rgba(70,66,60,0.75)';
    g.lineWidth = 1.5;
    for (let i = 0; i <= 24; i++) { g.beginPath(); g.moveTo(i * tw, 0); g.lineTo(i * tw, H); g.stroke(); }
    for (let j = 0; j <= n; j++) { g.beginPath(); g.moveTo(0, j * th); g.lineTo(512, j * th); g.stroke(); }
  });
}

/** Wall finish of a station box with its line's band (sim/stations.ts WallKind). */
function wallMaterial(kind: WallKind, band: string) {
  if (kind === 'brick') {
    // red brick over a dark granite dado (the photo spans 0.9 m: twelve courses)
    return stationSurface(bmMaterial('brick_wall_001', 2.4 / 0.9, 3.2 / 0.9, 0xfff2ea), 'wall', { vm: 0.9, dado: '#4f4b48', band, rough: 0.78 });
  }
  if (kind === 'stone') {
    return stationSurface(bmMaterial('granite_wall', 2.4 / 1.5, 3.2 / 1.5, 0xe9e2d4), 'wall', { vm: 1.5, dado: '#55514d', band, rough: 0.32 });
  }
  return stationSurface(new THREE.MeshStandardMaterial({ map: kind === 'tile' ? tileWallTex(band) : wallTex(band), roughness: 0.3 }), 'wall');
}

/** Ceiling: metal slats across, a continuous light line every 2.4 m (colour + emissive). */
function ceilingTex(emissive: boolean) {
  return canvasTex(256, 256, (g) => {
    g.fillStyle = emissive ? '#000' : '#c9cbcc';
    g.fillRect(0, 0, 256, 256);
    if (!emissive) {
      g.fillStyle = 'rgba(110,112,114,0.6)';
      for (let i = 0; i < 16; i++) g.fillRect(0, i * 16, 256, 2);
    }
    g.fillStyle = emissive ? '#fff' : '#f4f6f6';
    g.fillRect(118, 0, 20, 256);
  });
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
export class Builder {
  pos: number[] = [];
  nrm: number[] = [];
  uv: number[] = [];
  /** Per vertex: ceiling light-line reference (stationSurface), zeros where there is none. */
  ref: number[] = [];
  withRef = false;
  extra: THREE.BufferGeometry[] = [];
  /** Quad a b c d (counter-clockwise seen from the front), uv per corner; r = aRef per corner. */
  quad(a: number[], b: number[], c: number[], d: number[], ua: number[], ub: number[], uc: number[], ud: number[], r?: number[][]) {
    const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    const l = Math.hypot(n[0], n[1], n[2]) || 1;
    n[0] /= l; n[1] /= l; n[2] /= l;
    const Z = [0, 0, 0, 0];
    const R = r ? [r[0], r[1], r[2], r[0], r[2], r[3]] : [Z, Z, Z, Z, Z, Z];
    let k = 0;
    for (const [p, u] of [[a, ua], [b, ub], [c, uc], [a, ua], [c, uc], [d, ud]] as [number[], number[]][]) {
      this.pos.push(p[0], p[1], p[2]);
      this.nrm.push(n[0], n[1], n[2]);
      this.uv.push(u[0], u[1]);
      const q = R[k++];
      this.ref.push(q[0], q[1], q[2], q[3]);
    }
  }
  /** Box (size sx, sy, sz) centred at x, y, z, turned by yaw; uv in metres / uvScale. */
  box(x: number, y: number, z: number, yaw: number, sx: number, sy: number, sz: number, uvScale = 1) {
    const g = new THREE.BoxGeometry(sx, sy, sz).toNonIndexed();
    const uv = g.getAttribute('uv') as THREE.BufferAttribute;
    // scale box uvs to metres so tiled textures keep their size
    const p = g.getAttribute('position') as THREE.BufferAttribute;
    const n = g.getAttribute('normal') as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) {
      const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i));
      const [u, v] = ax > 0.5 ? [p.getZ(i), p.getY(i)] : ay > 0.5 ? [p.getX(i), p.getZ(i)] : [p.getX(i), p.getY(i)];
      uv.setXY(i, u / uvScale, v / uvScale);
    }
    g.rotateY(yaw).translate(x, y, z);
    this.extra.push(g);
  }
  geometry(): THREE.BufferGeometry | null {
    const parts = [...this.extra];
    if (this.pos.length) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nrm, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
      parts.push(g);
    }
    if (this.withRef) {
      for (const g of parts) {
        if (g.getAttribute('aRef')) continue;
        const n = g.getAttribute('position').count;
        g.setAttribute('aRef', new THREE.Float32BufferAttribute(g === parts[parts.length - 1] && this.pos.length ? this.ref : new Float32Array(n * 4), 4));
      }
    }
    if (!parts.length) return null;
    return mergeGeometries(parts, false);
  }
}

/** One station box: its platform, the station and line it serves, its identity colour. */
interface Hall { plat: Space; def: StationDef; ln: StationLine; L: LineDef; pair: boolean; color: string; group: THREE.Group }

export interface Station {
  group: THREE.Group;
  /** Every built station: name, line, where its platform and concourse are. */
  stops: { name: string; line: number; platform: { x: number; z: number; yaw: number }; concourse: { x: number; z: number; yaw: number } }[];
  /** Ground openings over the street stairs (inside the canopies): cx, cz, cos, sin / hx, hz. */
  holes: Rect[];
  /** Under the canopy (street stair top): the camera may rise above the ground there. */
  openAt(x: number, z: number): boolean;
  /** Platform centre (debug teleport). */
  platform: { x: number; z: number; yaw: number } | null;
  concourse: { x: number; z: number; yaw: number } | null;
  update(dt: number, playerUnder: boolean, px?: number, pz?: number): void;
  /** Solid furniture for the core: per box level, top, four corners (Underground::add_boxes). */
  solids: number[];
  /** Train sounds since the last frame (drained by main). */
  events: TrainEvent[];
  /** Shops in the halls: counters that sell, the clerks behind them, and the list (debug, docs). */
  shops: { points: ShopPoint[]; clerks: Walker[]; list: { station: string; trade: string; name: string; x: number; z: number; nx: number; nz: number; w: number; d: number }[] };
  /** Debug: set the train timeline (s). */
  setTrainTime(t: number): void;
}

export function buildStation(game: Game, scene: THREE.Scene): Station {
  const spaces: Space[] = [];
  const readSpaces = () => {
    const S = game.under_spaces();
    for (let i = spaces.length * 11; i < S.length; i += 11) {
      spaces.push({ kind: S[i], cx: S[i + 1], cz: S[i + 2], yaw: S[i + 3], hx: S[i + 4], hz: S[i + 5], y0: S[i + 6], y1: S[i + 7], clear: S[i + 8], level: S[i + 9], open: S[i + 10] > 0.5 });
    }
  };
  readSpaces();
  let W = game.under_walls();
  const F = game.under_features();
  const group = new THREE.Group();
  group.name = 'station';
  const station: Station = { group, stops: [], holes: [], openAt: () => false, platform: null, concourse: null, update: () => {}, solids: [], events: [], setTrainTime: () => {}, shops: { points: [], clerks: [], list: [] } };
  if (!spaces.length) return station;

  const plats = spaces.filter((s) => s.kind === PLATFORM);
  const concs = spaces.filter((s) => s.kind === CONCOURSE);
  const plat = plats[0], conc = concs[0];
  const nearest = <T extends Rect>(list: T[], x: number, z: number) => list.reduce((a, b) => (Math.hypot(b.cx - x, b.cz - z) < Math.hypot(a.cx - x, a.cz - z) ? b : a));
  // Each platform's station (F_STATION nearest its centre): name, line, finish.
  const feats: { x: number; z: number; line: number; name: number }[] = [];
  for (let i = 0; i < F.length; i += 7) if (F[i] === F_STATION) feats.push({ x: F[i + 1], z: F[i + 3], line: F[i + 5], name: F[i + 6] });
  const halls: Hall[] = plats.map((p) => {
    const f = feats.length ? feats.reduce((a, b) => (Math.hypot(b.x - p.cx, b.z - p.cz) < Math.hypot(a.x - p.cx, a.z - p.cz) ? b : a)) : null;
    const def = stationDef(f ? game.map_name(f.name) : '');
    const code = f?.line ?? 2;
    const rail = code === 30 || code === 31;
    // The AREX / Gyeongui-Jungang hall of a station both call at: one line per track.
    const pair = rail && def.lines.some((l) => l.n === 30) && def.lines.some((l) => l.n === 31);
    const ln = def.lines.find((l) => l.n === code) ?? (rail ? def.lines.find((l) => l.n === 30 || l.n === 31) : undefined) ?? def.lines[0];
    const L = LINES[ln.n] ?? LINES[2];
    const g = new THREE.Group();
    g.name = `hall ${def.name}`;
    return { plat: p, def, ln, L, pair, color: pair ? AREX : L.color, group: g };
  });
  const hallAt = (x: number, z: number) => halls[plats.indexOf(nearest(plats, x, z))];
  station.stops = halls.map((h) => {
    const c = concs.find((q) => inRect(q, h.plat.cx, h.plat.cz, 0)) ?? nearest(concs, h.plat.cx, h.plat.cz);
    return { name: h.def.name, line: h.ln.n, platform: { x: h.plat.cx, z: h.plat.cz, yaw: h.plat.yaw }, concourse: { x: c.cx, z: c.cz, yaw: c.yaw } };
  });
  // Shops: each box's units from the lease register (its own line's; lines with no box of their
  // own go to the station's first box), laid along the free hall walls. The bays become spaces of
  // the core, which opens the hall walls for them. Boxes of the railway operators, which the
  // register does not cover, get a composed pair (a convenience store and a snack counter).
  const shopPlan = planShops(spaces, W, F, halls.map((h) => {
    const same = halls.filter((o) => o.def.name === h.def.name);
    const data = stationShops(h.def.name);
    let list = data.filter(([n]) => n === h.ln.n);
    if (same[0] === h) list = list.concat(data.filter(([n]) => !same.some((o) => o.ln.n === n)));
    let seed = 2166136261;
    for (const ch of h.def.name + h.ln.no) seed = Math.imul(seed ^ ch.charCodeAt(0), 16777619) >>> 0;
    const R = rng(seed);
    let units: ShopUnit[] = list.map(([, trade, area]) => ({ trade, area }));
    if (!units.length) units = [{ trade: 'cvs', area: 30 }, { trade: 'food', area: 12 }];
    // mix the trades along the hall
    for (let i = units.length - 1; i > 0; i--) {
      const j = Math.floor(R() * (i + 1));
      [units[i], units[j]] = [units[j], units[i]];
    }
    return { x: h.plat.cx, z: h.plat.cz, seed, units: [{ trade: 'vending', area: 0 }, ...units, { trade: 'locker', area: 0 }] };
  }), Y_CONCOURSE);
  const bays = bayRects(shopPlan);
  if (bays.length) {
    game.add_under_bays(new Float32Array(bays));
    readSpaces();
    W = game.under_walls();
  }
  station.platform = { x: plat.cx, z: plat.cz, yaw: plat.yaw };
  station.concourse = { x: conc.cx, z: conc.cz, yaw: conc.yaw };
  // A solid box in space s's frame: centre (lx, lz), half sizes, top height.
  const solid = (s: Rect, level: number, lx: number, lz: number, hx: number, hz: number, top: number) => {
    station.solids.push(level, top);
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) station.solids.push(...toWorld(s, lx + a * hx, lz + b * hz));
  };

  // Street stair openings: the stair from its open end to the portal (entrance.ts walls it).
  const CANOPY = ENT.OPEN;
  for (const s of spaces.filter((q) => q.kind === EXIT_STAIR)) {
    const [x, z] = toWorld(s, 0, -s.hz + CANOPY / 2);
    station.holes.push({ cx: x, cz: z, yaw: s.yaw, hx: s.hx + 0.02, hz: CANOPY / 2 });
  }
  station.openAt = (x, z) => station.holes.some((h) => inRect(h, x, z, 0.4));
  // Wells through the concourse slab: platform stairs and escalators.
  const wells: Rect[] = [];
  for (const s of spaces.filter((q) => q.kind === PLAT_STAIR)) wells.push({ cx: s.cx, cz: s.cz, yaw: s.yaw, hx: s.hx, hz: s.hz });
  for (let i = 0; i < F.length; i += 7) {
    if (F[i] !== F_ESCALATOR) continue;
    wells.push({ cx: F[i + 1], cz: F[i + 3], yaw: F[i + 4], hx: 1.15, hz: F[i + 5] / 2 });
  }
  const inWell = (x: number, z: number) => wells.some((w) => inRect(w, x, z, -0.05));

  // ---------------------------------------------------------------- materials
  const tex = {
    floor: graniteTex([196, 192, 184], 3),
    plat: graniteTex([182, 180, 176], 5),
    ceil: ceilingTex(false),
    ceilE: ceilingTex(true),
    bed: concreteTex(70, 11),
    tunnel: concreteTex(96, 13),
  };
  const M = {
    // polished granite and enamel panels: mirror the ceiling light lines, wear and grime (stationlook)
    floor: stationSurface(new THREE.MeshStandardMaterial({ map: tex.floor, roughness: 0.35, metalness: 0 }), 'floor'),
    plat: stationSurface(new THREE.MeshStandardMaterial({ map: tex.plat, roughness: 0.4 }), 'floor'),
    ceil: new THREE.MeshStandardMaterial({ map: tex.ceil, emissiveMap: tex.ceilE, emissive: new THREE.Color(1.0, 0.98, 0.94), emissiveIntensity: 2.2, roughness: 0.6, metalness: 0.2 }),
    slab: detail(new THREE.MeshStandardMaterial({ color: 0x9c9fa1, roughness: 0.8 }), { kind: 'concrete', scale: 1.2 }),
    // the track box is unlit in reality: keep it dark behind the screen-door glass
    bed: new THREE.MeshStandardMaterial({ map: tex.bed, color: 0x4a4a4a, roughness: 0.95 }),
    tunnel: new THREE.MeshStandardMaterial({ map: tex.tunnel, color: 0x3c3c3c, roughness: 0.9 }),
    steel: new THREE.MeshStandardMaterial({ map: brushedTex(), roughness: 0.3, metalness: 0.85 }),
    rail: detail(new THREE.MeshStandardMaterial({ color: 0x8a8580, roughness: 0.35, metalness: 0.9 }), { kind: 'paint', scale: 4, amount: 1.4 }),
    dark: detail(new THREE.MeshStandardMaterial({ color: 0x26282a, roughness: 0.6 }), { kind: 'plastic', scale: 3 }),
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
  const B: Record<keyof typeof M, Builder> = Object.fromEntries(Object.keys(M).map((k) => [k, new Builder()])) as never;
  for (const k of ['floor', 'plat'] as const) B[k].withRef = true;
  // Finishes that differ by station: wall panels of each box, the lines' colour bands.
  const dyn = new Map<string, { m: THREE.Material; b: Builder }>();
  const dynB = (key: string, make: () => THREE.Material, withRef = false) => {
    let e = dyn.get(key);
    if (!e) {
      e = { m: make(), b: new Builder() };
      e.b.withRef = withRef;
      dyn.set(key, e);
    }
    return e.b;
  };
  const wallOf = (h: Hall) => dynB(`wall|${h.def.wall}|${h.color}`, () => wallMaterial(h.def.wall, h.color), true);
  const bandOf = (color: string) => dynB(`band|${color}`, () => detail(new THREE.MeshStandardMaterial({ color, roughness: 0.5 }), { kind: 'paint', scale: 2, amount: 0.6 }));
  M.ao.side = THREE.DoubleSide;
  M.aoPad.side = THREE.DoubleSide;

  // Ceiling light-line reference of a point in a flat space (stationlook aRef): distance across
  // the lines, the across axis in world x / z, clear height. Lines run along the long axis.
  const flat = spaces.filter((q) => q.kind !== EXIT_STAIR && q.kind !== PLAT_STAIR);
  const refOf = (q: Space, x: number, z: number): number[] => {
    const [lx, lz] = toLocal(q, x, z);
    const { ax, az } = axes(q.yaw);
    return q.hz >= q.hx ? [lx, ax[0], ax[1], q.clear] : [lz, az[0], az[1], q.clear];
  };
  const spaceAt = (x: number, z: number, level: number) => flat.find((q) => q.level === level && inRect(q, x, z, 0.02));
  const NOREF = [0, 0, 0, 0];
  /** Square column of the hall's wall finish, dado at its foot, with its contact shade. */
  const column = (BW: Builder, q: Space, x: number, z: number, y0: number, h: number, w: number) => {
    const { ax, az } = axes(q.yaw);
    const cs = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [x + (ax[0] * i + az[0] * j) * (w / 2), z + (ax[1] * i + az[1] * j) * (w / 2)]);
    for (let i = 0; i < 4; i++) {
      const a = cs[(i + 1) % 4], b = cs[i];
      const ra = refOf(q, a[0], a[1]), rb = refOf(q, b[0], b[1]);
      // the panel texture is 3.2 m tall (dado at its foot): above that, panels only
      const u1 = w / tile, h1 = Math.min(h, 3.2), v1 = h1 / 3.2;
      BW.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y0 + h1, b[1]], [a[0], y0 + h1, a[1]], [0, 0], [u1, 0], [u1, v1], [0, v1], [ra, rb, rb, ra]);
      if (h > h1) {
        const v2 = 0.3 + (h - h1) / 3.2;
        BW.quad([a[0], y0 + h1, a[1]], [b[0], y0 + h1, b[1]], [b[0], y0 + h, b[1]], [a[0], y0 + h, a[1]], [0, 0.3], [u1, 0.3], [u1, v2], [0, v2]);
      }
    }
    const k = ((0.7 + 0.9) * w) / 0.7 / 2;
    const ps = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [x + (ax[0] * i + az[0] * j) * k, y0 + 0.009, z + (ax[1] * i + az[1] * j) * k]);
    B.aoPad.quad(ps[0], ps[3], ps[2], ps[1], [0, 0], [0, 1], [1, 1], [1, 0]);
  };

  // ---------------------------------------------------------------- floors and ceilings
  const tile = 2.4;
  for (const s of spaces) {
    if (s.kind === SHOP) continue; // floor, ceiling and walls of a bay are the shop's own (stationshops.ts)
    const stair = s.kind === EXIT_STAIR || s.kind === PLAT_STAIR;
    const fm = s.kind === PLATFORM ? B.plat : B.floor;
    const lift = s.kind === CORRIDOR ? 0.004 : 0; // overlaps at the concourse mouths
    if (stair) {
      // Steps of ~0.16 m rise; tread + dark nosing strip. Each tread sits on the collision ramp
      // at its centre, so feet neither float nor sink on average.
      const rise = s.y1 - s.y0;
      const n = Math.max(2, Math.round(Math.abs(rise) / 0.16));
      const run = (2 * s.hz) / n;
      const h = Math.abs(rise) / n;
      for (let k = 0; k < n; k++) {
        const lz = -s.hz + (k + 0.5) * run;
        const yt = s.y0 + (rise * (k + 0.5)) / n;
        const [x, z] = toWorld(s, 0, lz);
        fm.box(x, yt - h / 2, z, s.yaw, s.hx * 2 - 0.02, h + 0.01, run + 0.01, tile);
        const [nx, nz] = toWorld(s, 0, lz + (rise > 0 ? -run / 2 + 0.04 : run / 2 - 0.04));
        B.nosing.box(nx, yt + 0.003, nz, s.yaw, s.hx * 2 - 0.1, 0.008, 0.05, 0.3);
      }
      // sloped soffit under the flight (seen from the platform below the concourse well)
      {
        const len = Math.hypot(2 * s.hz, rise);
        const g = new THREE.BoxGeometry(s.hx * 2, 0.25, len).toNonIndexed();
        const [x, z] = toWorld(s, 0, 0);
        g.rotateX(-Math.atan2(rise, 2 * s.hz)).rotateY(s.yaw).translate(x, (s.y0 + s.y1) / 2 - h - 0.14, z);
        B.slab.extra.push(g);
      }
      // handrails along both sides
      for (const sx of [-1, 1]) {
        const a = toWorld(s, sx * (s.hx - 0.08), -s.hz), b = toWorld(s, sx * (s.hx - 0.08), s.hz);
        const ya = s.y0 + 0.9, yb = s.y1 + 0.9;
        const len = Math.hypot(b[0] - a[0], b[1] - a[1], yb - ya);
        const g = new THREE.CylinderGeometry(0.025, 0.025, len, 8).toNonIndexed();
        const dir = new THREE.Vector3(b[0] - a[0], yb - ya, b[1] - a[1]).normalize();
        g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir));
        g.translate((a[0] + b[0]) / 2, (ya + yb) / 2, (a[1] + b[1]) / 2);
        B.steel.extra.push(g);
      }
    } else {
      // Flat floor on a 1 m grid; concourse cells over a well are cut.
      const nx = Math.max(1, Math.ceil((2 * s.hx) / 1)), nz = Math.max(1, Math.ceil((2 * s.hz) / 1));
      const dx = (2 * s.hx) / nx, dz = (2 * s.hz) / nz;
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
        const lx0 = -s.hx + i * dx, lz0 = -s.hz + j * dz;
        const [mx, mz] = toWorld(s, lx0 + dx / 2, lz0 + dz / 2);
        if (s.level === 0 && inWell(mx, mz)) continue;
        const y = s.y0 + lift;
        const c = [toWorld(s, lx0, lz0), toWorld(s, lx0 + dx, lz0), toWorld(s, lx0 + dx, lz0 + dz), toWorld(s, lx0, lz0 + dz)];
        const P = c.map(([x, z]) => [x, y, z]);
        const U = c.map(([x, z]) => [x / tile, z / tile]);
        const R = c.map(([x, z]) => refOf(s, x, z));
        fm.quad(P[0], P[3], P[2], P[1], U[0], U[3], U[2], U[1], [R[0], R[3], R[2], R[1]]);
      }
    }
    // Ceiling (not over platform stairs: they open into the concourse well).
    if (s.kind === PLAT_STAIR) continue;
    const zc0 = s.kind === EXIT_STAIR && s.open ? -s.hz + CANOPY : -s.hz;
    const nzc = Math.max(1, Math.ceil(s.hz - zc0)), dzc = (s.hz - zc0) / nzc;
    const nxc = Math.max(1, Math.ceil(2 * s.hx)), dxc = (2 * s.hx) / nxc;
    for (let j = 0; j < nzc; j++) for (let i = 0; i < nxc; i++) {
      const lz0 = zc0 + j * dzc, lx0 = -s.hx + i * dxc;
      const [mx, mz] = toWorld(s, lx0 + dxc / 2, lz0 + dzc / 2);
      if (s.level === 1 && inWell(mx, mz)) continue; // platform ceiling open to the wells
      let ya = floorAt(s, lz0) + s.clear, yb = floorAt(s, lz0 + dzc) + s.clear;
      if (s.kind === EXIT_STAIR) {
        ya = Math.min(ya, ENT.SOFFIT);
        yb = Math.min(yb, ENT.SOFFIT);
      }
      const c = [toWorld(s, lx0, lz0), toWorld(s, lx0 + dxc, lz0), toWorld(s, lx0 + dxc, lz0 + dzc), toWorld(s, lx0, lz0 + dzc)];
      const P = [[c[0][0], ya, c[0][1]], [c[1][0], ya, c[1][1]], [c[2][0], yb, c[2][1]], [c[3][0], yb, c[3][1]]];
      // ceiling uv: light lines run along the space's long axis
      const U = c.map(([x, z]) => {
        const [lx, lz] = toLocal(s, x, z);
        return s.hz >= s.hx ? [lx / tile + 0.5, lz / tile] : [lz / tile + 0.5, lx / tile];
      });
      B.ceil.quad(P[0], P[1], P[2], P[3], U[0], U[1], U[2], U[3]);
    }
  }

  // ---------------------------------------------------------------- walls
  // Platform long edges are screen doors (drawn below), not walls.
  // Every box and its passages wear the finish of their station.
  const wallFor = (x: number, z: number) => wallOf(hallAt(x, z));
  const onPlatEdge = (x: number, z: number) =>
    plats.some((p) => {
      const [lx, lz] = toLocal(p, x, z);
      return Math.abs(Math.abs(lx) - p.hx) < 0.05 && Math.abs(lz) <= p.hz + 0.05;
    });
  const wallTop = (x: number, z: number, floor: number, clear: number, level: number) => {
    let top = floor + clear;
    if (level === 1) top = Math.min(top, Y_CONCOURSE); // platform stairs: the well's balustrade takes over above
    if (level === 0 && top > ENT.SOFFIT) top = station.holes.some((h) => inRect(h, x, z, 0.02)) ? 0 : ENT.SOFFIT;
    return Math.max(top, floor + 0.05);
  };
  for (let i = 0; i < W.length; i += 8) {
    const [x0, z0, x1, z1, f0, f1, clear, level] = [W[i], W[i + 1], W[i + 2], W[i + 3], W[i + 4], W[i + 5], W[i + 6], W[i + 7]];
    const len = Math.hypot(x1 - x0, z1 - z0);
    // The hall on either side of the wall (front face looks along (-dz, dx)).
    const nx = -(z1 - z0) / (len || 1), nz = (x1 - x0) / (len || 1);
    const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
    const sides = [spaceAt(mx + nx * 0.3, mz + nz * 0.3, level), spaceAt(mx - nx * 0.3, mz - nz * 0.3, level)];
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
    const BW = wallFor((x0 + x1) / 2, (z0 + z1) / 2);
    const n = Math.max(1, Math.ceil(len / 1));
    let u = 0;
    for (let k = 0; k < n; k++) {
      const t0 = k / n, t1 = (k + 1) / n;
      const a = [x0 + (x1 - x0) * t0, z0 + (z1 - z0) * t0], b = [x0 + (x1 - x0) * t1, z0 + (z1 - z0) * t1];
      // In a street opening the granite parapet faces (entrance.ts) are the walls.
      if (level === 0 && station.holes.some((h) => inRect(h, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0.02))) { u += len / n / tile; continue; }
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
      BW.quad([b[0], fb, b[1]], [a[0], fa, a[1]], [a[0], ta, a[1]], [b[0], tb, b[1]], [u + du, 0], [u, 0], [u, v(ta, fa)], [u + du, v(tb, fb)], [rf[1][1], rf[1][0], rf[1][0], rf[1][1]]);
      u += du;
    }
  }

  // Wells: shaft faces between the platform ceiling and the concourse floor, glass balustrades.
  for (const w of wells) {
    const c = [toWorld(w, -w.hx, -w.hz), toWorld(w, w.hx, -w.hz), toWorld(w, w.hx, w.hz), toWorld(w, -w.hx, w.hz)];
    const yb = Y_PLATFORM + H_PLATFORM, yt = Y_CONCOURSE;
    for (let e = 0; e < 4; e++) {
      const a = c[e], b = c[(e + 1) % 4];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      B.slab.quad([a[0], yb, a[1]], [b[0], yb, b[1]], [b[0], yt, b[1]], [a[0], yt, a[1]], [0, 0], [len, 0], [len, 1], [0, 1]);
      B.slab.quad([b[0], yb, b[1]], [a[0], yb, a[1]], [a[0], yt, a[1]], [b[0], yt, b[1]], [0, 0], [len, 0], [len, 1], [0, 1]);
      // balustrade on the concourse: sides and the low end (e = 0 is the -z end... both ends get one
      // except where the stair arrives: the high end, +z for these rectangles)
      if (e === 2) continue;
      const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
      const yaw = Math.atan2(b[0] - a[0], b[1] - a[1]);
      B.glass.box(mx, yt + 0.55, mz, yaw, 0.02, 1.1, len);
      B.steel.box(mx, yt + 1.12, mz, yaw, 0.06, 0.05, len);
    }
  }

  // ---------------------------------------------------------------- platform: screen doors, tracks, tunnel
  for (const s of plats) {
    const hall = halls[plats.indexOf(s)];
    const len = 2 * s.hz;
    for (const side of [-1, 1]) {
      const ex = side * s.hx;
      // door modules: 4 doors per 20 m car, glass with steel frames, header with the line band
      const car = 20, ncar = Math.floor(len / car);
      for (let c = 0; c < ncar; c++) {
        for (let d = 0; d < 4; d++) {
          const lz = -s.hz + c * car + (d + 0.5) * (car / 4);
          const [x, z] = toWorld(s, ex, lz);
          // fixed glass panels either side of the opening (the sliding leaves are subwaytrain.ts')
          for (const e of [-1, 1]) {
            const [gx, gz] = toWorld(s, ex, lz + e * 1.67);
            B.glass.box(gx, Y_PLATFORM + 1.15, gz, s.yaw, 0.03, 2.3, 1.54);
          }
          void x;
          void z;
          const [px, pz] = toWorld(s, ex, lz - car / 8);
          B.steel.box(px, Y_PLATFORM + 1.3, pz, s.yaw, 0.12, 2.6, 0.12);
          const [dx0, dz0] = toWorld(s, ex, lz - 0.9), [dx1, dz1] = toWorld(s, ex, lz + 0.9);
          B.steel.box(dx0, Y_PLATFORM + 1.15, dz0, s.yaw, 0.08, 2.3, 0.05);
          B.steel.box(dx1, Y_PLATFORM + 1.15, dz1, s.yaw, 0.08, 2.3, 0.05);
          // yellow tactile line in front of the doors
          const [tx, tz] = toWorld(s, ex - side * 0.55, lz);
          B.tactile.box(tx, Y_PLATFORM + 0.006, tz, s.yaw, 0.3, 0.012, car / 4 - 0.1, 0.6);
        }
      }
      // header band over the doors, full length
      const [hx, hz] = toWorld(s, ex, 0);
      // AREX hall: AREX on one track, Gyeongui-Jungang on the other
      bandOf(hall.pair ? (side > 0 ? AREX : GJ) : hall.color).box(hx, Y_PLATFORM + 2.75, hz, s.yaw, 0.2, 0.3, len);
      B.slab.box(hx, Y_PLATFORM + 3.6, hz, s.yaw, 0.2, 1.4, len);
      // track bed, rails, tunnel wall and soffit
      const tc = side * TRACK_OFFSET;
      const L2 = len + 60;
      const [bx, bz] = toWorld(s, side * (s.hx + 2.75), 0);
      B.bed.box(bx, Y_PLATFORM - 1.15, bz, s.yaw, 5.5, 0.1, L2, 3);
      for (const r of [-0.7175, 0.7175]) {
        const [rx, rz] = toWorld(s, tc + r, 0);
        B.rail.box(rx, Y_PLATFORM - 0.98, rz, s.yaw, 0.07, 0.15, L2);
      }
      for (let k = -L2 / 2; k < L2 / 2; k += 0.6) {
        const [sx, sz] = toWorld(s, tc, k);
        B.bed.box(sx, Y_PLATFORM - 1.07, sz, s.yaw, 2.4, 0.08, 0.24, 3);
      }
      // platform edge face down to the track bed
      const [fx, fz] = toWorld(s, ex + side * 0.15, 0);
      B.slab.box(fx, Y_PLATFORM - 0.55, fz, s.yaw, 0.3, 1.1, len);
      const [wx, wz] = toWorld(s, side * (s.hx + 5.6), 0);
      B.tunnel.box(wx, Y_PLATFORM + 1.6, wz, s.yaw, 0.3, 5.6, L2, 3);
      const [cx2, cz2] = toWorld(s, side * (s.hx + 2.8), 0);
      B.tunnel.box(cx2, Y_PLATFORM + H_PLATFORM + 0.05, cz2, s.yaw, 5.8, 0.1, L2, 3);
    }
    // tunnel mouths: black beyond the station box
    for (const end of [-1, 1]) {
      for (const side of [-1, 1]) {
        const [x, z] = toWorld(s, side * (s.hx + 2.75), end * (s.hz + 30));
        B.void.box(x, Y_PLATFORM + 1.6, z, s.yaw, 5.6, 5.6, 0.1);
      }
    }
    // platform columns every 10 m (clear of the stair zones), station name boards on the doors
    for (let lz = -s.hz + 6; lz < s.hz - 4; lz += 10) {
      if (wells.some((w) => {
        const [wx, wz] = [w.cx, w.cz];
        const [, wl] = toLocal(s, wx, wz);
        return Math.abs(lz - wl) < w.hz + 1.2;
      })) continue;
      for (const sx of [-2.6, 2.6]) {
        const [x, z] = toWorld(s, sx, lz);
        column(wallFor(x, z), s, x, z, Y_PLATFORM, H_PLATFORM, 0.6);
        solid(s, 1, sx, lz, 0.32, 0.32, Y_PLATFORM + H_PLATFORM);
      }
    }
  }

  const gateAt = (x: number, z: number) => {
    for (let i = 0; i < F.length; i += 7) {
      if (F[i] !== F_GATES) continue;
      const r = { cx: F[i + 1], cz: F[i + 3], yaw: F[i + 4], hx: F[i + 5] / 2, hz: 1.5 };
      if (inRect(r, x, z, 0)) return true;
    }
    return false;
  };
  // concourse columns (the narrower AREX hall has one row down the middle)
  for (const s of concs) {
    const rows = s.hx > 9 ? [-5.5, 5.5] : [0];
    for (let lz = -s.hz + 8; lz < s.hz - 4; lz += 8) {
      for (const sx of rows) {
        const [x, z] = toWorld(s, sx, lz);
        if (inWell(x, z) || wells.some((w) => inRect(w, x, z, 1.0)) || gateAt(x, z)) continue;
        column(wallFor(x, z), s, x, z, Y_CONCOURSE, s.clear, 0.7);
        solid(s, 0, sx, lz, 0.4, 0.4, Y_CONCOURSE + s.clear);
      }
    }
  }

  // ---------------------------------------------------------------- features
  const signs: THREE.Mesh[] = [];
  // Signs: one front-facing plane, or two back to back (hanging boards read the same from both sides).
  const signMesh = (t: THREE.Texture, w: number, h: number, x: number, y: number, z: number, yaw: number, twoSided = true) => {
    const mat = new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: new THREE.Color(0.55, 0.55, 0.55), roughness: 0.5 });
    for (const flip of twoSided ? [0, Math.PI] : [0]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
      const off = twoSided ? 0.02 : 0;
      m.position.set(x + Math.sin(yaw + flip) * off, y, z + Math.cos(yaw + flip) * off);
      m.rotation.y = yaw + flip;
      m.matrixAutoUpdate = false;
      m.updateMatrix();
      signs.push(m);
    }
    if (twoSided) {
      const back = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, h + 0.04, 0.03), M.dark);
      back.position.set(x, y, z);
      back.rotation.y = yaw;
      back.scale.z = 0.9;
      back.matrixAutoUpdate = false;
      back.updateMatrix();
      signs.push(back);
    }
  };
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
    g.font = `${single ? 48 : 40}px ${FONT}`;
    g.fillStyle = '#4a4c4e';
    g.fillText(`${hl.def.en}  ${hl.def.hanja}`, tx + 4, h / 2 + 70);
  });
  const closedTex = signTex(512, 192, (g, w, h) => {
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
  const exitTex = new Map<number, THREE.Texture>();
  const exitBoard = (no: number) => {
    if (!exitTex.has(no)) {
      exitTex.set(no, signTex(512, 256, (g, w, h) => {
        g.fillStyle = '#2b2d2f';
        g.fillRect(0, 0, w, h);
        g.fillStyle = '#ffd23f';
        g.fillRect(24, 28, 200, 200);
        g.fillStyle = '#1b1c1d';
        g.font = `bold 150px ${FONT}`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(String(no), 124, 136);
        g.fillStyle = '#fff';
        g.textAlign = 'left';
        g.font = `bold 84px ${FONT}`;
        g.fillText('출구', 260, 110);
        g.font = `44px ${FONT}`;
        g.fillText('Exit', 264, 190);
      }));
    }
    return exitTex.get(no)!;
  };
  const wayTexs = new Map<string, THREE.Texture>();
  const wayTexFor = (hl: Hall) => wayTexs.get(hl.pair ? 'pair' : hl.color + hl.L.badge) ?? wayTexs.set(hl.pair ? 'pair' : hl.color + hl.L.badge, wayTexMake(hl)).get(hl.pair ? 'pair' : hl.color + hl.L.badge)!;
  const wayTexMake = (hl: Hall) => signTex(1024, 192, (g, w, h) => {
    const single = !hl.pair;
    g.fillStyle = '#2b2d2f';
    g.fillRect(0, 0, w, h);
    const badges: [string, string][] = single ? [[hl.color, hl.L.badge]] : [[AREX, 'A'], [GJ, '경의']];
    badges.forEach(([col, t], i) => {
      g.fillStyle = col;
      g.beginPath();
      g.arc(90 + i * 110, h / 2, 50, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#fff';
      g.font = `bold ${t.length > 1 ? 40 : 60}px ${FONT}`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(t, 90 + i * 110, h / 2 + 3);
    });
    const tx = single ? 180 : 290;
    g.fillStyle = '#fff';
    g.textAlign = 'left';
    g.font = `bold ${single ? 66 : 54}px ${FONT}`;
    g.fillText('타는 곳  Platform', tx, h / 2 - 8);
    const ex = Math.max(690, tx + g.measureText('타는 곳  Platform').width + 40);
    g.fillStyle = '#ffd23f';
    g.font = `bold ${single ? 48 : 42}px ${FONT}`;
    g.fillText('나가는 곳  Exit', ex, h / 2 + 4);
  });
  /** Transfer passage boards: where the passage leads, an arrow and the line badges. */
  const transferTex = (toArex: boolean) => signTex(1024, 192, (g, w, h) => {
    g.fillStyle = '#2b2d2f';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffd23f';
    g.font = `bold 60px ${FONT}`;
    g.textAlign = 'left';
    g.textBaseline = 'middle';
    g.fillText('↑', 40, h / 2);
    const badges: [string, string][] = toArex ? [[AREX, 'A'], [GJ, '경의']] : [[LINE2, '2']];
    badges.forEach(([col, t], i) => {
      g.fillStyle = col;
      g.beginPath();
      g.arc(150 + i * 110, h / 2, 48, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#fff';
      g.font = `bold ${t.length > 1 ? 38 : 58}px ${FONT}`;
      g.textAlign = 'center';
      g.fillText(t, 150 + i * 110, h / 2 + 3);
    });
    g.fillStyle = '#fff';
    g.textAlign = 'left';
    g.font = `bold 56px ${FONT}`;
    const tx = toArex ? 370 : 260;
    g.fillText(toArex ? '공항철도 · 경의중앙선 갈아타는 곳' : '2호선 갈아타는 곳', tx, h / 2 - 22);
    g.font = `34px ${FONT}`;
    g.fillStyle = '#c8c8c8';
    g.fillText(toArex ? 'Transfer to AREX · Gyeongui-Jungang Line' : 'Transfer to Line 2', tx + 2, h / 2 + 42);
  });

  for (let i = 0; i < F.length; i += 7) {
    const [kind, x, y, z, yaw, a, b] = [F[i], F[i + 1], F[i + 2], F[i + 3], F[i + 4], F[i + 5], F[i + 6]];
    const { ax, az } = axes(yaw);
    const at = (u: number, v: number): [number, number] => [x + ax[0] * u + az[0] * v, z + ax[1] * u + az[1] * v];
    if (kind === F_GATES) {
      const half = a / 2;
      for (let u0 = -half; u0 < half; u0 += 1) {
        const fence = u0 < -half + 2 || u0 > half - 3;
        const w = fence ? 1 : 0.4;
        const [cx, cz] = at(u0 + w / 2, 0);
        if (fence) {
          B.glass.box(cx, y + 0.5, cz, yaw, w, 1.0, 0.03);
          B.steel.box(cx, y + 1.0, cz, yaw, w, 0.04, 0.06);
        } else {
          B.steel.box(cx, y + 0.5, cz, yaw, w, 1.0, 1.2);
          B.dark.box(cx, y + 1.01, cz, yaw, w - 0.02, 0.02, 1.18);
          // card reader (glowing square) on top, entry side
          const [rx, rz] = at(u0 + w / 2, -0.35);
          B.screen.box(rx, y + 1.03, rz, yaw, 0.18, 0.02, 0.18);
          // flap leaves into the passage
          const [fx, fz] = at(u0 + w + 0.15, 0);
          B.glass.box(fx, y + 0.75, fz, yaw, 0.3, 0.5, 0.02);
        }
      }
    } else if (kind === F_MACHINES) {
      const n = Math.round(a);
      for (let k = 0; k < n; k++) {
        const u = (k - (n - 1) / 2) * 1.1;
        const [mx, mz] = at(u, 0);
        B.steel.box(mx, y + 0.9, mz, yaw, 1.0, 1.8, 0.7);
        const [sx, sz] = at(u, 0.36);
        B.screen.box(sx, y + 1.15, sz, yaw, 0.6, 0.45, 0.02);
        const [tx, tz] = at(u, 0.36);
        bandOf(hallAt(x, z).color).box(tx, y + 1.68, tz, yaw, 0.96, 0.14, 0.02);
      }
    } else if (kind === F_EXIT_SIGN) {
      signMesh(exitBoard(Math.round(a)), 1.2, 0.6, x, y, z, yaw);
    } else if (kind === F_ESCALATOR) {
      // Escalator pair: centre on (x, z), rises by b over the run a along yaw.
      const run = a, rise = b;
      const slope = Math.atan2(rise, run);
      const lenS = Math.hypot(run, rise);
      for (const u of [-0.6, 0.6]) {
        const [cx, cz] = at(u, 0);
        const g = new THREE.BoxGeometry(1.0, 0.1, lenS).toNonIndexed();
        g.rotateX(-slope).rotateY(yaw).translate(cx, y + rise / 2, cz);
        B.dark.extra.push(g);
        for (const side of [-0.55, 0.55]) {
          const [bx, bz] = at(u + side, 0);
          const gb = new THREE.BoxGeometry(0.04, 0.9, lenS).toNonIndexed();
          gb.rotateX(-slope).rotateY(yaw).translate(bx, y + rise / 2 + 0.5, bz);
          B.glass.extra.push(gb);
          const gh = new THREE.BoxGeometry(0.08, 0.06, lenS).toNonIndexed();
          gh.rotateX(-slope).rotateY(yaw).translate(bx, y + rise / 2 + 0.98, bz);
          B.dark.extra.push(gh);
        }
      }
      // landing plates
      for (const [v, yy] of [[-run / 2 - 0.6, y], [run / 2 + 0.6, y + rise]]) {
        const [px, pz] = at(0, v);
        B.steel.box(px, yy + 0.005, pz, yaw, 2.3, 0.01, 1.2);
      }
    } else if (kind === F_STATION) {
      // name boards on the screen-door headers, both sides, every 20 m, facing the platform
      const p = nearest(plats, x, z);
      const board = nameBoardFor(halls[plats.indexOf(p)]);
      void a;
      for (let lz = -p.hz + 10; lz < p.hz; lz += 20) {
        for (const side of [-1, 1]) {
          const [sx, sz] = toWorld(p, side * (p.hx - 0.12), lz);
          signMesh(board, 2.4, 0.6, sx, Y_PLATFORM + 3.2, sz, p.yaw + (side > 0 ? -Math.PI / 2 : Math.PI / 2), false);
        }
      }
      void b;
    } else if (kind === F_SHUTTER) {
      // Another station's exit: a rolling shutter closes the passage just past the landing.
      B.shutter.box(x, y + 1.4, z, yaw, a, 2.8, 0.06);
      B.dark.box(x, y + 2.9, z, yaw, a + 0.2, 0.3, 0.4);
      signMesh(closedTex, 1.4, 0.5, x - Math.sin(yaw) * 0.05, y + 1.75, z - Math.cos(yaw) * 0.05, yaw + Math.PI, false);
    }
  }
  // hanging way-finding boards over each concourse axis (every 20 m, clear of the gate lines)
  const hang = (t: THREE.Texture, s: Rect & { clear: number }, lx: number, lz: number, yaw: number) => {
    const [x, z] = toWorld(s, lx, lz);
    signMesh(t, 3.2, 0.6, x, Y_CONCOURSE + 2.6, z, yaw);
    // Hung from the ceiling on two rods.
    for (const r of [-1.3, 1.3]) {
      const [rx, rz] = [x + Math.cos(yaw) * r, z - Math.sin(yaw) * r];
      B.steel.box(rx, Y_CONCOURSE + (2.9 + s.clear) / 2, rz, yaw, 0.03, s.clear - 2.9, 0.03);
    }
  };
  for (const c of concs) {
    const hl = hallAt(c.cx, c.cz);
    const t = wayTexFor(hl);
    const zs = !hl.pair ? [-30, -10, 10, 30] : Array.from({ length: Math.floor((2 * c.hz - 20) / 20) + 1 }, (_, k) => -c.hz + 10 + k * 20);
    for (const lz of zs) {
      const [x, z] = toWorld(c, 0, lz);
      if (gateAt(x, z)) continue;
      hang(t, c, 0, lz, c.yaw);
    }
  }
  // Transfer passage: boards every 25 m, each side reading towards the line it leads to.
  {
    const toA = transferTex(true), toL2 = transferTex(false);
    const l2 = plat;
    for (const c of spaces.filter((q) => q.kind === CORRIDOR && Math.abs(q.hx - TRANSFER_HW) < 0.01)) {
      for (let lz = -c.hz + 8; lz < c.hz - 4; lz += 25) {
        const [x, z] = toWorld(c, 0, lz);
        // the face towards Line 2 reads "to AREX" and the other way round
        const [, l2z] = toLocal(c, l2.cx, l2.cz);
        const yaw = l2z < 0 ? c.yaw + Math.PI : c.yaw;
        const [px, pz] = [x + Math.sin(yaw) * 0.03, z + Math.cos(yaw) * 0.03];
        signMesh(toA, 3.2, 0.6, px, Y_CONCOURSE + 2.6, pz, yaw, false);
        signMesh(toL2, 3.2, 0.6, x - Math.sin(yaw) * 0.03, Y_CONCOURSE + 2.6, z - Math.cos(yaw) * 0.03, yaw + Math.PI, false);
        for (const r of [-1.3, 1.3]) {
          const [rx, rz] = [x + Math.cos(c.yaw) * r, z - Math.sin(c.yaw) * r];
          B.steel.box(rx, Y_CONCOURSE + (2.9 + c.clear) / 2, rz, c.yaw, 0.03, c.clear - 2.9, 0.03);
        }
        B.dark.box(x, Y_CONCOURSE + 2.6, z, yaw, 3.24, 0.64, 0.04);
      }
    }
  }

  // Warning blocks (점형블록) across the landing at the foot and head of every flight below the
  // street (the street end has its own at the entrance).
  for (const st of spaces.filter((q) => q.kind === EXIT_STAIR || q.kind === PLAT_STAIR)) {
    for (const [end, y] of [[-1, st.y0], [1, st.y1]] as const) {
      if (y > -1) continue;
      const [x, z] = toWorld(st, 0, end * (st.hz + 0.35));
      B.tactile.box(x, y + 0.006, z, st.yaw, 2 * st.hx - 0.2, 0.012, 0.6, 0.6);
    }
  }

  // Adverts, maps, arrival boards, door numbers, benches, bins, stair LED strips (stationkit.ts).
  // One kit and one pair of trains per platform; each stair furnishes with its nearest platform.
  const allStairs = spaces.filter((q) => q.kind === EXIT_STAIR || q.kind === PLAT_STAIR);
  const kits = plats.map((p, pi) => {
    const hl = halls[pi];
    const c = concs.find((q) => inRect(q, p.cx, p.cz, 0)) ?? nearest(concs, p.cx, p.cz);
    const k = furnish({
      plat: p, conc: c, wells, toWorld,
      stairs: allStairs.filter((st) => nearest(plats, st.cx, st.cz) === p),
      yPlatform: Y_PLATFORM, hPlatform: H_PLATFORM, yConcourse: Y_CONCOURSE,
      steel: B.steel, dark: B.dark,
      solid, info: { def: hl.def, ln: hl.ln, L: hl.L, pair: hl.pair },
      colRows: c.hx > 9 ? undefined : [0],
      skip: gateAt,
    });
    for (const m of k.meshes) hl.group.add(m);
    const livery = hl.pair ? { band: AREX, led: 'A  공항철도' } : hl.ln.n === 2 ? undefined : { band: hl.color, led: `${hl.L.badge}  ${hl.L.dest[1].replace(/행$/, '')}` };
    const tr = new Trains(p, toWorld, Y_PLATFORM, TRACK_OFFSET, livery);
    // every box runs on its own timetable
    tr.t += 37 * pi;
    hl.group.add(tr.group);
    return { k, tr };
  });
  // Shops along the hall walls (stationshops.ts).
  {
    const set = buildShops(shopPlan, { steel: M.steel, dark: M.dark, glass: M.glass, solid });
    for (const [hi, list] of set.meshes) for (const m of list) halls[hi].group.add(m);
    station.shops = { points: set.points, clerks: set.clerks, list: shopPlan.map((q) => ({ station: halls[q.hall].def.name, trade: q.trade, name: q.name, x: q.x, z: q.z, nx: q.nx, nz: q.nz, w: q.w, d: q.d })) };
  }
  station.setTrainTime = (t) => {
    kits.forEach(({ tr }, i) => {
      tr.t = t + i * 37;
      tr.update(0);
    });
  };

  // ---------------------------------------------------------------- meshes
  // One mesh per material and station box, so a box far from the player is not drawn at all.
  // Pieces far from every box (another station's stair behind its shutter) stay in the common
  // group. Triangles go to the box whose platform centre is nearest.
  const NEAR = 560, SHOW = 700;
  const ownerOf = (x: number, z: number) => {
    let best = -1, bd = NEAR;
    for (let h = 0; h < plats.length; h++) {
      const d = Math.hypot(plats[h].cx - x, plats[h].cz - z);
      if (d < bd) { bd = d; best = h; }
    }
    return best;
  };
  const split = (src: THREE.BufferGeometry): [number, THREE.BufferGeometry][] => {
    const g = src.index ? src.toNonIndexed() : src;
    const pos = g.getAttribute('position') as THREE.BufferAttribute;
    const nt = pos.count / 3;
    const own = new Int16Array(nt);
    const count = new Map<number, number>();
    for (let t = 0; t < nt; t++) {
      const o = ownerOf((pos.getX(t * 3) + pos.getX(t * 3 + 1) + pos.getX(t * 3 + 2)) / 3, (pos.getZ(t * 3) + pos.getZ(t * 3 + 1) + pos.getZ(t * 3 + 2)) / 3);
      own[t] = o;
      count.set(o, (count.get(o) ?? 0) + 1);
    }
    if (count.size === 1) return [[own[0], g]];
    const out: [number, THREE.BufferGeometry][] = [];
    for (const [o, n] of count) {
      const part = new THREE.BufferGeometry();
      for (const name of Object.keys(g.attributes)) {
        const a = g.getAttribute(name) as THREE.BufferAttribute;
        const sz = a.itemSize, from = a.array as Float32Array, to = new Float32Array(n * 3 * sz);
        let w = 0;
        for (let t = 0; t < nt; t++) {
          if (own[t] !== o) continue;
          to.set(from.subarray(t * 3 * sz, (t + 1) * 3 * sz), w);
          w += 3 * sz;
        }
        part.setAttribute(name, new THREE.BufferAttribute(to, sz));
      }
      out.push([o, part]);
    }
    return out;
  };
  const addMeshes = (src: THREE.BufferGeometry | null, mat: THREE.Material, order = 0) => {
    if (!src) return;
    for (const [o, g] of split(src)) {
      g.computeBoundingSphere();
      const mesh = new THREE.Mesh(g, mat);
      mesh.matrixAutoUpdate = false;
      mesh.receiveShadow = false;
      mesh.castShadow = false;
      if (order) mesh.renderOrder = order;
      (o < 0 ? group : halls[o].group).add(mesh);
    }
  };
  for (const k of Object.keys(B) as (keyof typeof M)[]) addMeshes(B[k].geometry(), M[k], k === 'glass' ? 3 : 0);
  for (const { m, b } of dyn.values()) addMeshes(b.geometry(), m);
  for (const s of signs) {
    const o = ownerOf(s.position.x, s.position.z);
    (o < 0 ? group : halls[o].group).add(s);
  }
  for (const h of halls) group.add(h.group);
  scene.add(group);

  // Ceiling lights are emissive; the hall light itself is a cool-white fill while underground
  // (main.ts dims the sun and sky there). A few point lights would cost every pixel: none.
  station.update = (dt, under, px, pz) => {
    group.visible = true;
    kits.forEach(({ k, tr }, n) => {
      const near = px === undefined || pz === undefined || Math.hypot(plats[n].cx - px, plats[n].cz - pz) < SHOW;
      halls[n].group.visible = near;
      // Instance matrices only while the player is down in this box; the timetable always runs.
      tr.update(dt, under && near);
      k.update(dt, tr.arriving);
      for (const e of tr.events) station.events.push({ ...e, x: plats[n].cx, z: plats[n].cz });
      tr.events.length = 0;
    });
  };
  return station;
}
