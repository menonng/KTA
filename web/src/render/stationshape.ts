// Stations drawn in their real shape: halls, platforms and passages of any outline, from the plan
// the core walks on (Game.under_shape; the layout is described at `readShape`), in the finishes of
// sim/stationlooks.ts. What is drawn here is what stops the player: floors, ceilings, walls,
// openings, wells and flights come triangulated and cut from the core; this file dresses them and
// adds what hangs, stands and is printed there.
//
// Frames: a floor has one or more legs (the pieces of a passage between its bends), each with a
// direction; slabs, ceiling trays and lamp rows run along the leg. Walls carry their courses round
// every corner: u is the metres along the run, v the metres above the floor.
//
// A generator: `late()` is asked between small pieces, as in the box halls (station.ts).
import * as THREE from 'three';
import { Builder } from './station';
import { TEX, objTex } from './objtex';
import { CEILS, WALLS, canopyOf, lookOf, passLook, type CeilKind, type ColumnLook, type Finish, type FloorKind, type Look, type PassLook } from '../sim/stationlooks';
import { LINES, stationDef, stationShops } from '../sim/stations';
import { boxAxis, boxToLocal, boxToWorld, doorLz, planModules, type BoxAxis, type BoxDoors } from '../sim/boxline';
import { ceilMaterial, finishMaterial, floorMaterial, inlayMaterial, lineBanded } from './stationfinish';
import { withPool } from './stationlook';
import { escalators, palletMaterial, postMaterial, treadMaterial, walkway, wallRail, type PassageMats } from './stationpassage';
import { Clutter } from './stationclutter';
import { ALONG, DRESS, MOST, STANDS, dressTex, type Fitting } from './stationdress';
import { FITTINGS, adUv, beltFace, columnFace, exitFace, outFace, fittingsTex, floorFace, headerFace, passBandFace, transferFace, pillarFace, wallAds, wayFace, type BoardLine } from './stationsigns';
import { tactileLineTex } from './entrance';
import { HEAD_FACE, HEAD_Y, doorSheet, openDoors, queueSheet, railHead, thingsSheet, type OpenDoors } from './opendoors';
import { NAMES, type Shop } from './stationshops';
import type { Baked } from './stationbaked';

type P2 = [number, number];
type P3 = [number, number, number];

// ------------------------------------------------------------------ the plan
export interface ShapeWall { f: number; kind: number; pts: { x: number; z: number; y0: number; y1: number }[] }
export interface ShapeFlight { stair: number; piece: number; form: number; a: P3; b: P3; w: number; clear: number; strips: [number, number, number][] }
export interface Shape {
  /** The station's name in the map (Game.map_name). */
  name: number;
  floors: Map<number, { line: number; role: number; y: number; clear: number; tris: Float32Array }>;
  ceils: { f: number; form: number; rise: number; y: number; tris: Float32Array }[];
  walls: ShapeWall[];
  flights: ShapeFlight[];
  landings: { stair: number; y: number; clear: number; poly: P2[] }[];
  gates: { a: P2; b: P2; y: number; line: number; lanes: number; into: P2; transfer: boolean }[];
  lifts: { x: number; z: number; yaw: number; y0: number; y1: number; ys: number[] }[];
  rooms: { f: number; kind: number; door: P2; clear: number; poly: P2[] }[];
  columns: { f: number; x: number; z: number; round: boolean; size: number; y0: number; y1: number }[];
  platforms: { line: number; side: boolean; cx: number; cz: number; yaw: number; half: number; edge: number; y: number; floors: number[]; /** Its middle line where that is curved, and the only side with doors (0: local +x, 1: -x) where the other is a wall. */ curve: BoxAxis | null; one?: number }[];
  exits: { no: number; sub: number; top: P2; yaw: number; foot: P3 }[];
  covers: { stair: number; tris: Float32Array }[];
  /** Moving walkways, a single belt each. */
  belts: { a: P3; b: P3; w: number }[];
}
/** What the drawing reads from the station's own file besides (public/data/stations/<key>.json), by the same floor numbers. */
export interface PlanFile {
  name: string;
  /** (?baked) The file of its geometry made at build time (stationbaked.ts), or what was in it. */
  baked?: string | Baked;
  /** Its fare gates' pieces (Game.under_gate_pieces, those of this station). */
  pieces?: ArrayLike<number>;
  floors: { id: string; line: number; role: string; y?: number; outline?: P2[]; /** In the open: no ceiling, no walls. */ open?: boolean; axis?: P2; spine?: P2[]; /** A floor that falls: [x, z, y] at two places, level across and beyond. */ grade?: [P3, P3]; wall?: string; floor?: string; ceil?: string; lines?: [number, number] }[];
  /** (render/surfaceplan.ts) A hall whose roof is drawn there. */
  surface?: { great?: { floor: string } };
  stairs?: { from: string; to: string; path: P3[]; w: number }[];
  /** `road`: opens on a road off the ground (a deck, an underpass), not on the street. */
  exits?: { no: string | number; path: P3[]; w: number; road?: boolean }[];
  /** What a room is for: `trade`, `units` of a shop, `desk` of an office that is the information desk. */
  rooms?: { floor: string; kind: string; door: P2; trade?: string; units?: number; desk?: boolean }[];
  /** Its shops were gone through one by one: nothing is worked out here any more. */
  shops_done?: boolean;
  /** Machines that a map or a photograph shows: the middle of the back, the way they face. */
  stands?: { floor: string; at: P2; yaw: number; what: 'vending' | 'locker' | 'atm' | 'photo' }[];
  /** Moving walkways: +1 from a to b. */
  moving?: { way: number }[];
}

const pairs = (a: ArrayLike<number>, from: number, to: number) => {
  const out: P2[] = [];
  for (let i = from; i + 1 < to; i += 2) out.push([a[i], a[i + 1]]);
  return out;
};

/** The plans' trades as the shops one can build, with the names that go with them. */
const TRADES: Record<string, [Shop['trade'], RegExp?]> = {
  convenience: ['cvs'], bakery: ['food', /빵|제과|브레드/], cafe: ['food', /커피/], food: ['food', /^(?!.*(빵|제과|브레드|커피)).*$/], clothes: ['fashion'], cosmetics: ['beauty'],
  accessory: ['misc', /시계|액세/], phone: ['misc', /폰/], flower: ['flower'], pharmacy: ['pharmacy'], print: ['print'], goods: ['misc'],
};

/** The floors' numbers from `i` on (the corners of the platform's axis follow them). */
const ids = (d: Float32Array, i: number, n: number) => {
  const out: number[] = [];
  for (; i < d.length && Number.isInteger(d[i]) && d[i] >= 0 && d[i] < n; i++) out.push(d[i]);
  return out;
};

/** The core's chunks [type, n, ...n floats] as objects. Unknown types are passed over. */
export function readShape(C: Float32Array): Shape {
  const S: Shape = { name: 0, floors: new Map(), ceils: [], walls: [], flights: [], landings: [], gates: [], lifts: [], rooms: [], columns: [], platforms: [], exits: [], covers: [], belts: [] };
  let floors = 0;
  for (let i = 0; i + 1 < C.length; i += 2 + C[i + 1]) {
    const n = C[i + 1], d = C.subarray(i + 2, i + 2 + n);
    switch (C[i]) {
      case 1: S.name = d[0]; floors = d[5]; break;
      case 2: S.floors.set(d[0], { line: d[1], role: d[2], y: d[3], clear: d[4], tris: d.subarray(5) }); break;
      case 3: S.ceils.push({ f: d[0], form: d[1], rise: d[2], y: d[3], tris: d.subarray(4) }); break;
      case 4: {
        const pts: ShapeWall['pts'] = [];
        for (let k = 2; k + 3 < n; k += 4) {
          const p = { x: d[k], z: d[k + 1], y0: d[k + 2], y1: d[k + 3] }, q = pts[pts.length - 1];
          if (!q || Math.hypot(p.x - q.x, p.z - q.z) > 0.004) pts.push(p);
        }
        if (pts.length > 1) S.walls.push({ f: d[0], kind: d[1], pts });
        break;
      }
      case 5: {
        const strips: [number, number, number][] = [];
        for (let k = 11; k + 3 < n; k += 4) strips.push([d[k], d[k + 1], d[k + 2]]);
        S.flights.push({ stair: d[0], piece: d[1], form: d[2], a: [d[3], d[5], d[4]], b: [d[6], d[8], d[7]], w: d[9], clear: d[10], strips });
        break;
      }
      case 6: S.landings.push({ stair: d[0], y: d[1], clear: d[2], poly: pairs(d, 3, n) }); break;
      case 7: S.gates.push({ a: [d[0], d[1]], b: [d[2], d[3]], y: d[4], line: d[5], lanes: d[6], into: [d[7], d[8]], transfer: d[9] > 0 }); break;
      case 8: S.lifts.push({ x: d[0], z: d[1], yaw: d[2], y0: d[3], y1: d[4], ys: [...d.subarray(5)] }); break;
      case 9: S.rooms.push({ f: d[0], kind: d[1], door: [d[2], d[3]], clear: d[4], poly: pairs(d, 5, n) }); break;
      case 10: S.columns.push({ f: d[0], x: d[1], z: d[2], round: d[3] === 0, size: d[4], y0: d[5], y1: d[6] }); break;
      case 11: {
        const fl = ids(d, 8, floors);
        S.platforms.push({ line: d[0], side: d[1] === 1, cx: d[2], cz: d[3], yaw: d[4], half: d[5], edge: d[6], y: d[7], floors: fl, curve: boxAxis(d.subarray(8 + fl.length)) });
        break;
      }
      case 12: S.exits.push({ no: d[0], sub: d[1], top: [d[2], d[3]], yaw: d[4], foot: [d[5], d[7], d[6]] }); break;
      case 14: S.covers.push({ stair: d[0], tris: d.subarray(1) }); break;
      case 15: S.belts.push({ a: [d[1], d[3], d[2]], b: [d[4], d[6], d[5]], w: d[7] }); break;
    }
  }
  for (const p of S.platforms) {
    // the sides its screen doors stand on
    const on = [false, false];
    for (const w of S.walls) if (w.kind === 3 && p.floors.includes(w.f)) for (let i = 1; i < w.pts.length; i++) {
      const [u, z] = boxToLocal(frameOf(p), (w.pts[i - 1].x + w.pts[i].x) / 2, (w.pts[i - 1].z + w.pts[i].z) / 2);
      if (Math.abs(Math.abs(u) - p.edge) < 0.3 && Math.abs(z) < p.half) on[u > 0 ? 0 : 1] = true;
    }
    if (on[0] !== on[1]) p.one = on[0] ? 0 : 1;
  }
  return S;
}

/** A platform as the frame of its trains and doors (sim/boxline.ts). */
export const frameOf = (p: Shape['platforms'][number]): BoxDoors => ({ cx: p.cx, cz: p.cz, yaw: p.yaw, hz: p.half, axis: p.curve });

// ------------------------------------------------------------------ what the caller lends
export type ShapeMat = 'steel' | 'dark' | 'lamp' | 'glass' | 'tactile' | 'nosing' | 'slab' | 'bed' | 'rail' | 'tunnel' | 'void' | 'ao' | 'aoPad';
export interface ShapeHost {
  /** Builders of the stations' shared materials. */
  B: Record<ShapeMat, Builder>;
  /** Builder of a material of this station (made once per key, its canvases queued). */
  dyn(key: string, make: () => THREE.Material, withRef?: boolean): Builder;
  /** Draws a sheet with its canvas queued for later. */
  tex<T>(make: () => T): T;
  late(): boolean;
  /** Which way along +z the trains at the platform's side (+1, -1) run, and whether +z is towards the next station. */
  runs?(line: number, side: number): number;
  /** Names the part being drawn (the build steps are timed by it). */
  mark?(part: string): void;
  zNext?(line: number): number;
}
/** What the caller builds with its own machinery. */
export interface ShapeOut { shops: Shop[]; /** What stands on the floors: foot, top and four corners x, z each. */ solids?: number[] }

const T = 2.4, NOREF = [0, 0, 0, 0];
/** Head of the walls' band in the line's colour on platforms (centre), and in passages. */
const BELT_Y = 2.3, BELT_H = 0.28, BAND_Y = 1.75;

interface Leg { ox: number; oz: number; /** along */ dx: number; dz: number; /** half width, half length of what lies in it */ W: number; L: number; /** cut from the leg before: keep n.p >= d */ cut?: [number, number, number] }
interface Lvl {
  f: number; line: number; role: number; y: number; clear: number; tris: Float32Array; look: Look; pass: PassLook | null; lines: [number, number] | null;
  legs: Leg[]; wall: Finish; floor: FloorKind; ceil: CeilKind; form: number; rise: number; color: string;
  /** Height of the floor at a place (`y` where it is level). */
  at(x: number, z: number): number;
}

const area2 = (P: P2[]) => { let a = 0; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; a += p[0] * q[1] - q[0] * p[1]; } return a; };
/** A convex polygon either side of the line n.p = d: [below, above]. */
function split(P: P2[], nx: number, nz: number, d: number): [P2[], P2[]] {
  const lo: P2[] = [], hi: P2[] = [], D = P.map((p) => p[0] * nx + p[1] * nz - d);
  for (let i = 0; i < P.length; i++) {
    const j = (i + 1) % P.length;
    if (D[i] <= 1e-6) lo.push(P[i]);
    if (D[i] >= -1e-6) hi.push(P[i]);
    if ((D[i] < -1e-6 && D[j] > 1e-6) || (D[i] > 1e-6 && D[j] < -1e-6)) {
      const t = D[i] / (D[i] - D[j]), c: P2 = [P[i][0] + (P[j][0] - P[i][0]) * t, P[i][1] + (P[j][1] - P[i][1]) * t];
      lo.push(c);
      hi.push(c);
    }
  }
  return [Math.abs(area2(lo)) > 1e-4 ? lo : [], Math.abs(area2(hi)) > 1e-4 ? hi : []];
}
const segDist = (x: number, z: number, a: P2, b: P2) => {
  const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
};

/** How far a formed ceiling stands over its springing at `c` across a leg of half width W, and its slope there. */
function crown(form: number, rise: number, W: number, c: number): [number, number] {
  if (!form || rise <= 0) return [0, 0];
  const t = Math.min(1, Math.abs(c) / W);
  if (form === 2) return [rise * (1 - t), (-Math.sign(c) * rise) / W];
  if (form === 3) return [t < 0.6 ? rise : 0, 0];
  const h = Math.min(rise, W * 0.98), R = (W * W + h * h) / (2 * h), q = Math.sqrt(Math.max(1e-4, R * R - c * c));
  return [Math.max(0, q - (R - h)), -c / q];
}

/** Draws the station into the host's builders. */
export function* drawShape(S: Shape, plan: PlanFile, K: ShapeHost, out: ShapeOut): Generator<void, void, void> {
  const { B, dyn, late } = K;
  const name = plan.name, def = stationDef(name);

  // ---------------------------------------------------------------- materials (keys shared with station.ts)
  K.mark?.('mats');
  const fin = (f: Finish, color: string) => { const band = lineBanded(f) ? color : ''; return dyn(`fin|${f}|${band}`, () => finishMaterial(f, band), true); };
  const floorB = (k: FloorKind, ck: CeilKind) => { const { sheen, pool } = CEILS[ck]; return dyn(`floor|${k}|${sheen}|${pool}`, () => withPool(pool, () => floorMaterial(k, sheen)), true); };
  const ceilB = (k: CeilKind) => dyn(`ceil|${k}`, () => ceilMaterial(k));
  const paint = (key: string, color: THREE.ColorRepresentation, rough = 0.45, layer: number = TEX.SEAT, amount = 1) => dyn(`paint|${key}`, () => objTex(new THREE.MeshStandardMaterial({ color, roughness: rough }), { layer, scale: 2, amount }));
  const plaster = () => paint('plaster', 0xc6c5c0, 0.72, TEX.RENDER, 0.12);
  /** The underside of a flight or a landing over a floor: the ceiling of that floor goes on under it, its row of lights in the middle. */
  const under = (k: CeilKind) => ceilB('lamp' in CEILS[k] ? k : 'panel');
  const skirt = () => paint('skirt', 0x3b3b3a, 0.4, TEX.GRANITE, 0.9);
  const stripe = (c: string) => paint(`stripe${c}`, c, 0.42, TEX.SEAT, 0.35);
  const bandB = (c: string) => dyn(`band|${c}`, () => objTex(new THREE.MeshStandardMaterial({ color: c, roughness: 0.5 }), { layer: TEX.ENAMEL, scale: 0.8 }));
  const adsB = () => dyn('ads', () => { const t = wallAds(); return new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: new THREE.Color(0.85, 0.85, 0.85), roughness: 0.35 }); });
  const dressB = () => dyn('dress', () => { const T = dressTex(); return new THREE.MeshStandardMaterial({ map: T, emissiveMap: T, emissive: new THREE.Color(0.22, 0.22, 0.22), roughness: 0.38 }); });
  const guideB = () => dyn('guide', () => new THREE.MeshStandardMaterial({ map: tactileLineTex(), roughness: 0.7 }));
  const M: PassageMats = {
    steel: B.steel, glass: B.glass,
    rubber: dyn('rubber', () => objTex(new THREE.MeshStandardMaterial({ color: 0x1c1d1e, roughness: 0.55 }), { layer: TEX.CABLE, scale: 2 })),
    tread: dyn('tread', treadMaterial, true), pallet: dyn('pallet', palletMaterial), post: dyn('post', postMaterial),
  };
  /** A printed sheet's builder, by what is printed. */
  const face = (key: string, make: () => THREE.Texture, glow = 0.4) => dyn(`shape|${name}|${key}`, () => { const t = make(); return new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: new THREE.Color(glow, glow, glow), roughness: 0.4 }); });

  /** An upright sheet w x h centred at (x, y, z) facing along yaw. */
  const plane = (BF: Builder, w: number, h: number, x: number, y: number, z: number, yaw: number, uv: readonly number[] = [0, 0, 1, 1]) => {
    const cx = Math.cos(yaw) * (w / 2), cz = -Math.sin(yaw) * (w / 2), [u0, v0, u1, v1] = uv;
    BF.quad([x - cx, y - h / 2, z - cz], [x + cx, y - h / 2, z + cz], [x + cx, y + h / 2, z + cz], [x - cx, y + h / 2, z - cz], [u0, v0], [u1, v0], [u1, v1], [u0, v1]);
  };
  const more = new Clutter({ dyn, plane, steel: B.steel, dark: B.dark, lamp: B.lamp, get red() { return paint('extinguisher', 0xb3221c, 0.35, TEX.ENAMEL); } });
  /** A convex polygon as pairs of triangles, seen from above (`up`) or from below. */
  const lay = (BF: Builder, P: P2[], up: boolean, y: (p: P2) => number, uv: (p: P2) => number[], ref: ((p: P2) => number[]) | null, nrm: ((p: P2) => number[]) | null = null) => {
    const Q = (area2(P) > 0) === up ? [P[0], ...P.slice(1).reverse()] : P;
    const C = Q.map((p) => [p[0], y(p), p[1]]), U = Q.map(uv), R = ref ? Q.map(ref) : null, N = nrm ? Q.map(nrm) : null;
    for (let k = 1; k + 1 < Q.length; k += 2) {
      const e = Math.min(k + 2, Q.length - 1), I = [0, k, k + 1, e];
      BF.quad(C[0], C[k], C[k + 1], C[e], U[0], U[k], U[k + 1], U[e], R ? I.map((i) => R[i]) : undefined, N ? I.map((i) => N[i]) : undefined);
    }
  };
  const boxAlong = (BF: Builder, a: P3, b: P3, w: number, h: number) => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), run = Math.hypot(b[0] - a[0], b[2] - a[2]);
    if (len < 0.01) return;
    BF.extra.push(new THREE.BoxGeometry(w, h, len).toNonIndexed().rotateX(-Math.atan2(b[1] - a[1], run)).rotateY(Math.atan2(b[0] - a[0], b[2] - a[2])).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2));
  };
  const rod = (BF: Builder, a: P3, b: P3, r: number) => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), run = Math.hypot(b[0] - a[0], b[2] - a[2]);
    BF.extra.push(new THREE.CylinderGeometry(r, r, len, 8, 1).toNonIndexed().rotateX(Math.PI / 2).rotateX(-Math.atan2(b[1] - a[1], run)).rotateY(Math.atan2(b[0] - a[0], b[2] - a[2])).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2));
  };

  // ---------------------------------------------------------------- floors: looks and legs
  K.mark?.('legs');
  const across = (l: Leg, x: number, z: number) => (x - l.ox) * l.dz - (z - l.oz) * l.dx;
  const along = (l: Leg, x: number, z: number) => (x - l.ox) * l.dx + (z - l.oz) * l.dz;
  const refOf = (v: Lvl, l: Leg, x: number, z: number) => [across(l, x, z), l.dz, -l.dx, v.clear];
  const levels = new Map<number, Lvl>();
  for (const [f, q] of S.floors) {
    const j = plan.floors[f];
    const two = j?.lines ? ([j.lines[0], j.lines[1] ?? j.lines[0]] as [number, number]) : null; // a passage may lead to one line only
    const look = lookOf(name, q.line), pass = two ? passLook(name, two[0], two[1]) : null, plat = q.role === 1, c = S.ceils.find((k) => k.f === f);
    const v: Lvl = {
      f, line: q.line, role: q.role, y: q.y, clear: q.clear, tris: q.tris, look, pass, lines: two, legs: [],
      wall: ((j?.wall as Finish | undefined) ?? pass?.wall ?? (plat ? look.pwall ?? look.wall : look.wall)),
      floor: ((j?.floor as FloorKind | undefined) ?? pass?.floor ?? (plat ? look.pfloor ?? look.floor : look.floor)),
      ceil: ((j?.ceil as CeilKind | undefined) ?? pass?.ceil ?? (plat ? look.pceil ?? look.ceil : look.ceil)),
      form: c?.form ?? 0, rise: c?.rise ?? 0, color: LINES[q.line]?.color ?? '#888888', at: () => q.y,
    };
    if (j?.grade) {
      const [a, b] = j.grade, dx = b[0] - a[0], dz = b[1] - a[1], n = dx * dx + dz * dz || 1;
      v.at = (x, z) => a[2] + (b[2] - a[2]) * Math.min(1, Math.max(0, ((x - a[0]) * dx + (z - a[1]) * dz) / n));
    }
    // the way it runs: given, or the platform's, or that of most of its walls
    const spine = j?.spine;
    if (spine && spine.length > 1) {
      for (let i = 0; i + 1 < spine.length; i++) {
        const [a, b] = [spine[i], spine[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, l: Leg = { ox: (a[0] + b[0]) / 2, oz: (a[1] + b[1]) / 2, dx: (b[0] - a[0]) / L, dz: (b[1] - a[1]) / L, W: 0, L: 0 };
        const p = v.legs[i - 1];
        if (p) {
          // (cut along the bisector of the bend)
          const nx = p.dx + l.dx, nz = p.dz + l.dz, n = Math.hypot(nx, nz) || 1;
          l.cut = [nx / n, nz / n, (a[0] * nx + a[1] * nz) / n];
        }
        v.legs.push(l);
      }
    } else {
      let d: P2 | null = j?.axis ?? null;
      const pl = S.platforms.find((p) => p.floors.includes(f));
      if (!d && pl) d = [Math.sin(pl.yaw), Math.cos(pl.yaw)];
      if (!d) {
        const bins = new Map<number, number>();
        for (const w of S.walls) if (w.f === f && w.kind < 6) for (let i = 1; i < w.pts.length; i++) {
          const [p, r] = [w.pts[i - 1], w.pts[i]], a = Math.round((((Math.atan2(r.x - p.x, r.z - p.z) * 180) / Math.PI + 360) % 180) / 3) % 60;
          bins.set(a, (bins.get(a) ?? 0) + Math.hypot(r.x - p.x, r.z - p.z));
        }
        const a = (([...bins].sort((p, r) => r[1] - p[1])[0]?.[0] ?? 0) * 3 * Math.PI) / 180;
        d = [Math.sin(a), Math.cos(a)];
      }
      const n = Math.hypot(d[0], d[1]) || 1;
      v.legs.push({ ox: q.tris[0] ?? 0, oz: q.tris[1] ?? 0, dx: d[0] / n, dz: d[1] / n, W: 0, L: 0 });
    }
    levels.set(f, v);
  }
  /** The leg of a floor a place belongs to. */
  const legAt = (v: Lvl, x: number, z: number) => {
    let k = 0;
    while (k + 1 < v.legs.length && x * v.legs[k + 1].cut![0] + z * v.legs[k + 1].cut![1] > v.legs[k + 1].cut![2]) k++;
    return v.legs[k];
  };
  /** Triangles of a floor or ceiling cut at the bends: convex pieces with their legs. */
  /** The two lines across a falling floor where its fall begins and ends. */
  const folds = (v: Lvl): P3[] => {
    const g = plan.floors[v.f]?.grade;
    if (!g) return [];
    const [a, b] = g, L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[0] - a[0]) / L, nz = (b[1] - a[1]) / L;
    return [a, b].map((p): P3 => [nx, nz, p[0] * nx + p[1] * nz]);
  };
  // (walls bend there too, or their tops leave the ceiling between two corners)
  for (const w of S.walls) {
    const v = levels.get(w.f);
    if (!v) continue;
    for (const [nx, nz, d] of folds(v)) {
      const R: typeof w.pts = [];
      w.pts.forEach((q, i) => {
        const p = w.pts[i - 1];
        if (p) {
          const D = p.x * nx + p.z * nz - d, E = q.x * nx + q.z * nz - d;
          if (D * E < 0 && Math.min(Math.abs(D), Math.abs(E)) > 0.02) {
            const t = D / (D - E), x = p.x + (q.x - p.x) * t, z = p.z + (q.z - p.z) * t, h = v.at(x, z);
            const off = (o: 'y0' | 'y1') => h + (p[o] - v.at(p.x, p.z)) * (1 - t) + (q[o] - v.at(q.x, q.z)) * t;
            R.push({ x, z, y0: off('y0'), y1: off('y1') });
          }
        }
        R.push(q);
      });
      w.pts = R;
    }
  }
  const pieces = (v: Lvl, t: Float32Array): [P2[], Leg][] => {
    let res = byLeg(v, t);
    for (const [nx, nz, d] of folds(v)) res = res.flatMap(([P, l]) => split(P, nx, nz, d).filter((q) => q.length > 2).map((q): [P2[], Leg] => [q, l]));
    return res;
  };
  const byLeg = (v: Lvl, t: Float32Array): [P2[], Leg][] => {
    const res: [P2[], Leg][] = [];
    for (let i = 0; i + 5 < t.length; i += 6) {
      let P: P2[] = [[t[i], t[i + 1]], [t[i + 2], t[i + 3]], [t[i + 4], t[i + 5]]];
      if (Math.abs(area2(P)) < 1e-5) continue;
      for (let k = 0; k < v.legs.length && P.length; k++) {
        const nx = v.legs[k + 1]?.cut;
        if (!nx) { res.push([P, v.legs[k]]); break; }
        const [lo, hi] = split(P, nx[0], nx[1], nx[2]);
        if (lo.length) res.push([lo, v.legs[k]]);
        P = hi;
      }
    }
    return res;
  };
  // the legs' middles and widths, from what lies in them (their ceilings: whole over wells)
  const cut = new Map<number, [P2[], Leg][]>();
  for (const v of levels.values()) {
    const P = pieces(v, v.tris);
    cut.set(v.f, P);
    const spined = v.legs.length > 1 || !!plan.floors[v.f]?.spine;
    for (const l of v.legs) {
      let [a, b, c, d] = [1e9, -1e9, 1e9, -1e9];
      for (const [Q, m] of P) if (m === l) for (const p of Q) { const u = across(l, p[0], p[1]), w = along(l, p[0], p[1]); a = Math.min(a, u); b = Math.max(b, u); c = Math.min(c, w); d = Math.max(d, w); }
      if (a > b) continue;
      const mu = spined ? 0 : (a + b) / 2, mv = (c + d) / 2;
      l.ox += l.dz * mu + l.dx * mv;
      l.oz += -l.dx * mu + l.dz * mv;
      l.W = Math.max(b - mu, mu - a, 0.5);
      l.L = Math.max((d - c) / 2, 0.5);
    }
  }
  if (late()) yield;
  const crownAt = (v: Lvl, x: number, z: number) => { if (!v.form) return 0; const l = legAt(v, x, z); return crown(v.form, v.rise, l.W, across(l, x, z))[0]; };
  /** Whether a floor goes on at height y beside a well (or another well opens it there). */
  const floorBy = (x: number, y: number, z: number) => [...levels.values()].some((v) => Math.abs(v.at(x, z) - y) < 0.35 && inside(v, x, z)) || wellRings.some((r) => Math.abs(r.y - y) < 0.35 && inRing(r.P, x, z));
  const wellRings = S.walls.filter((w) => w.kind === 6).map((w) => ({ y: Math.max(...w.pts.map((p) => p.y1)), P: w.pts.map((p): P2 => [p.x, p.z]) }));
  const inRing = (P: P2[], x: number, z: number) => {
    let c = false;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < ((P[j][0] - P[i][0]) * (z - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) c = !c;
    return c;
  };
  /** Where a place lies along a flight: metres from its foot, its tread's height there, metres off its middle line. */
  const alongOf = (q: ShapeFlight, x: number, z: number) => {
    const ex = q.b[0] - q.a[0], ez = q.b[2] - q.a[2], L = Math.hypot(ex, ez) || 1, s = ((x - q.a[0]) * ex + (z - q.a[2]) * ez) / L;
    return { s, y: q.a[1] + ((q.b[1] - q.a[1]) * Math.min(L, Math.max(0, s))) / L, off: Math.abs(((x - q.a[0]) * ez - (z - q.a[2]) * ex) / L) };
  };
  /** A floor's triangles by 6 m cells. */
  const bins = new Map<Lvl, Map<number, number[]>>();
  const cellsOf = (v: Lvl) => {
    let m = bins.get(v);
    if (m) return m;
    bins.set(v, (m = new Map()));
    const t = v.tris;
    for (let i = 0; i + 5 < t.length; i += 6) {
      const x0 = Math.floor((Math.min(t[i], t[i + 2], t[i + 4]) - 0.01) / 6), x1 = Math.floor((Math.max(t[i], t[i + 2], t[i + 4]) + 0.01) / 6), z0 = Math.floor((Math.min(t[i + 1], t[i + 3], t[i + 5]) - 0.01) / 6), z1 = Math.floor((Math.max(t[i + 1], t[i + 3], t[i + 5]) + 0.01) / 6);
      for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) { const k = x * 8192 + z, c = m.get(k); if (c) c.push(i); else m.set(k, [i]); }
    }
    return m;
  };
  /** Whether a place lies on a floor (its wells, rooms, columns' shafts and holes are not floor). */
  const inside = (v: Lvl, x: number, z: number) => {
    const t = v.tris;
    for (const i of cellsOf(v).get(Math.floor(x / 6) * 8192 + Math.floor(z / 6)) ?? []) {
      const ax = t[i], az = t[i + 1], bx = t[i + 2], bz = t[i + 3], cx = t[i + 4], cz = t[i + 5];
      const p = (bx - ax) * (z - az) - (bz - az) * (x - ax), q = (cx - bx) * (z - bz) - (cz - bz) * (x - bx), r = (ax - cx) * (z - cz) - (az - cz) * (x - cx);
      if ((p >= -1e-4 && q >= -1e-4 && r >= -1e-4) || (p <= 1e-4 && q <= 1e-4 && r <= 1e-4)) return true;
    }
    return false;
  };
  /** The floor at height y under a place. */
  const levelAt = (x: number, y: number, z: number) => { for (const v of levels.values()) if (Math.abs(v.at(x, z) - y) < 0.35 && inside(v, x, z)) return v; return null; };

  // ---------------------------------------------------------------- floors and ceilings
  K.mark?.('floors');
  for (const v of levels.values()) {
    const BF = floorB(v.floor, v.ceil);
    for (const [P, l] of cut.get(v.f)!) {
      if (late()) yield;
      lay(BF, P, true, (p) => v.at(p[0], p[1]), (p) => [across(l, p[0], p[1]) / T, along(l, p[0], p[1]) / T], (p) => refOf(v, l, p[0], p[1]));
    }
  }
  for (const c of S.ceils) {
    const v = levels.get(c.f);
    if (!v || (plan.surface?.great && plan.floors[v.f]?.id === plan.surface.great.floor)) continue;
    const BC = ceilB(v.ceil);
    for (const [P0, l] of pieces(v, c.tris)) {
      if (late()) yield;
      const uv = (p: P2) => [0.5 + across(l, p[0], p[1]) / T, along(l, p[0], p[1]) / T];
      const dy = (p: P2) => v.at(p[0], p[1]) - v.y;
      if (!c.form || c.rise <= 0) { lay(BC, P0, false, (p) => c.y + dy(p), uv, null); continue; }
      // cut across the way so that the pieces follow the arch, the ridge or the edge of the raised field
      const n = c.form === 1 ? 14 : 2, cuts: number[] = c.form === 3 ? [-0.6 * l.W, 0.6 * l.W] : Array.from({ length: n - 1 }, (_, i) => (-1 + (2 * (i + 1)) / n) * l.W);
      const n0 = l.dz * l.ox - l.dx * l.oz;
      let P = P0;
      for (let k = 0; k <= cuts.length && P.length; k++) {
        const [lo, hi] = k < cuts.length ? split(P, l.dz, -l.dx, n0 + cuts[k]) : [P, []];
        P = hi;
        if (!lo.length) continue;
        const mid = ((k ? cuts[k - 1] : -l.W) + (k < cuts.length ? cuts[k] : l.W)) / 2;
        const h = (u: number) => (c.form === 3 ? crown(3, c.rise, l.W, mid)[0] : crown(c.form, c.rise, l.W, u)[0]);
        lay(BC, lo, false, (p) => c.y + h(across(l, p[0], p[1])), uv, null, c.form === 1 ? (p) => { const s = crown(1, c.rise, l.W, across(l, p[0], p[1]))[1], q = Math.hypot(1, s); return [(s * l.dz) / q, -1 / q, (-s * l.dx) / q]; } : null);
        // the upright sides of a raised field, with a light line along their foot
        if (c.form === 3 && k === 1) for (let i = 0; i < lo.length; i++) {
          const [p, q] = [lo[i], lo[(i + 1) % lo.length]], [a, b] = [across(l, p[0], p[1]), across(l, q[0], q[1])];
          if (Math.abs(a - b) > 0.01 || Math.abs(Math.abs(a) - 0.6 * l.W) > 0.02) continue;
          const [s, e] = (along(l, p[0], p[1]) < along(l, q[0], q[1])) === a < 0 ? [p, q] : [q, p], len = Math.hypot(e[0] - s[0], e[1] - s[1]);
          plaster().quad([e[0], c.y, e[1]], [s[0], c.y, s[1]], [s[0], c.y + c.rise, s[1]], [e[0], c.y + c.rise, e[1]], [0, 0], [len / T, 0], [len / T, 1], [0, 1]);
          B.lamp.box((s[0] + e[0]) / 2 - Math.sign(a) * l.dz * 0.12, c.y + 0.06, (s[1] + e[1]) / 2 + Math.sign(a) * l.dx * 0.12, Math.atan2(l.dx, l.dz), 0.07, 0.05, Math.max(0.05, len - 0.05));
        }
      }
    }
    // a bare slab: tubes in rows under it, ducts and trays along
    if (v.ceil === 'open') for (const l of v.legs) {
      const yaw = Math.atan2(l.dx, l.dz), t = c.tris;
      const rows = function* (u: number, m: number): Generator<[number, number]> {
        // where a line along the leg runs under this ceiling, in 3 m pieces
        const on: [number, number][] = [];
        for (let i = 0; i + 5 < t.length; i += 6) {
          let P: P2[] = [[t[i], t[i + 1]], [t[i + 2], t[i + 3]], [t[i + 4], t[i + 5]]];
          const s = P.map((p) => across(l, p[0], p[1]) - u);
          if (Math.min(...s) > 0 || Math.max(...s) < 0) continue;
          P = [...P];
          const w: number[] = [];
          for (let k = 0; k < 3; k++) { const j = (k + 1) % 3; if (s[k] * s[j] < 0 || s[k] === 0) { const q = s[k] === 0 ? 0 : s[k] / (s[k] - s[j]); w.push(along(l, P[k][0] + (P[j][0] - P[k][0]) * q, P[k][1] + (P[j][1] - P[k][1]) * q)); } }
          if (w.length > 1) on.push([Math.min(...w), Math.max(...w)]);
        }
        on.sort((p, q) => p[0] - q[0]);
        let cur: [number, number] | null = null;
        for (const q of [...on, [1e9, 1e9] as [number, number]]) {
          if (cur && q[0] <= cur[1] + 0.02) { cur[1] = Math.max(cur[1], q[1]); continue; }
          if (cur) for (let k = 0, n = Math.max(1, Math.round((cur[1] - cur[0]) / m)), d = (cur[1] - cur[0]) / n; k < n; k++) yield [cur[0] + (k + 0.5) * d, d];
          cur = [q[0], q[1]];
        }
      };
      const at = (u: number, w: number): P2 => [l.ox + l.dz * u + l.dx * w, l.oz - l.dx * u + l.dz * w];
      for (let u = -Math.floor((l.W - 0.3) / T) * T; u <= l.W - 0.3; u += T) for (const [w, d] of rows(u, 4)) {
        if (late()) yield;
        const [x, z] = at(u, w);
        if (d < 0.6 || legAt(v, x, z) !== l) continue;
        B.lamp.box(x, c.y - 0.52, z, yaw, 0.05, 0.05, d - 0.25);
        B.dark.box(x, c.y - 0.47, z, yaw, 0.1, 0.05, d - 0.05);
        B.steel.box(x, c.y - 0.22, z, yaw, 0.015, 0.45, 0.015);
      }
      for (const [u, w0, h, drop] of [[-1.2, 0.7, 0.36, 0.2], [1.2, 0.16, 0.16, 0.12], [1.5, 0.1, 0.1, 0.1], [3.6, 0.5, 0.3, 0.18]]) if (Math.abs(u) < l.W - 0.5) for (const [w, d] of rows(u, 8)) {
        const [x, z] = at(u, w);
        B.steel.box(x, c.y - drop - h / 2, z, yaw, w0, h, d + 0.01, 1.2);
      }
    }
  }

  // ---------------------------------------------------------------- walls
  K.mark?.('walls');
  type Pt = ShapeWall['pts'][number];
  /** The run moved `off` into the room, mitred at its corners. */
  const inset = (P: Pt[], closed: boolean, off: number): P2[] => P.map((p, i) => {
    const a = i ? P[i - 1] : closed ? P[P.length - 2] : null, b = i + 1 < P.length ? P[i + 1] : closed ? P[1] : null;
    const nrm = (s: Pt, e: Pt): P2 => { const L = Math.hypot(e.x - s.x, e.z - s.z) || 1; return [(e.z - s.z) / L, -(e.x - s.x) / L]; };
    const n0 = a ? nrm(a, p) : nrm(p, b!), n1 = b ? nrm(p, b) : n0, k = 1 + n0[0] * n1[0] + n0[1] * n1[1], m = off / Math.max(k, 0.35);
    return [p.x + (n0[0] + n1[0]) * m, p.z + (n0[1] + n1[1]) * m];
  });
  /** A strip that stands `off` out from a run between lo and hi over its foot, with its two ledges. */
  const mould = (BF: Builder, P: Pt[], closed: boolean, off: number, lo: number, hi: number, abs = false) => {
    const O = inset(P, closed, off);
    let s = 0;
    for (let i = 1; i < P.length; i++) {
      const [a, b, p, q] = [P[i - 1], P[i], O[i - 1], O[i]], L = Math.hypot(b.x - a.x, b.z - a.z), u0 = -s / T, u1 = -(s + L) / T;
      const [ya, yb] = abs ? [0, 0] : [a.y0, b.y0];
      BF.quad([q[0], yb + lo, q[1]], [p[0], ya + lo, p[1]], [p[0], ya + hi, p[1]], [q[0], yb + hi, q[1]], [u1, 0], [u0, 0], [u0, (hi - lo) / 3.2], [u1, (hi - lo) / 3.2]);
      BF.quad([q[0], yb + hi, q[1]], [p[0], ya + hi, p[1]], [a.x, ya + hi, a.z], [b.x, yb + hi, b.z], [u1, 0], [u0, 0], [u0, off / T], [u1, off / T]);
      if (lo > 0.3 || abs) BF.quad([b.x, yb + lo, b.z], [a.x, ya + lo, a.z], [p[0], ya + lo, p[1]], [q[0], yb + lo, q[1]], [u1, 0], [u0, 0], [u0, off / T], [u1, off / T]);
      s += L;
    }
    if (!closed) for (const [i, e] of [[0, 1], [P.length - 1, 0]] as const) {
      // (its cut ends)
      const a = P[i], p = O[i], y = abs ? 0 : a.y0, [m, n] = e ? [[a.x, a.z], p] : [p, [a.x, a.z]];
      BF.quad([n[0], y + lo, n[1]], [m[0], y + lo, m[1]], [m[0], y + hi, m[1]], [n[0], y + hi, n[1]], [0, 0], [off / T, 0], [off / T, 0.1], [0, 0.1]);
    }
  };
  /** Clads a run. `y`: the height its courses are counted from; `v`: the floor whose ceiling it meets. */
  const clad = (BF: Builder, P: Pt[], closed: boolean, y: number, v: Lvl | null) => {
    const n = P.length - 1, N: P2[] = [];
    for (let i = 0; i < n; i++) { const L = Math.hypot(P[i + 1].x - P[i].x, P[i + 1].z - P[i].z); N.push([(P[i + 1].z - P[i].z) / L, -(P[i + 1].x - P[i].x) / L]); }
    // round walls: one shading over their short pieces
    const soft = (i: number, j: number): number[] => {
      const a = N[i], b = j >= 0 && j < n ? N[j] : closed ? N[(j + n) % n] : a, c = a[0] * b[0] + a[1] * b[1];
      return c > 0.86 && c < 0.9999 ? [(a[0] + b[0]) / Math.sqrt(2 + 2 * c), 0, (a[1] + b[1]) / Math.sqrt(2 + 2 * c)] : [a[0], 0, a[1]];
    };
    let s = 0;
    for (let i = 0; i < n; i++) {
      const a = P[i], b = P[i + 1], L = Math.hypot(b.x - a.x, b.z - a.z), na = soft(i, i - 1), nb = soft(i, i + 1);
      const arch = !!v?.form && Math.max(a.y1, b.y1) > v.y + v.clear - 0.05, m = arch ? Math.max(1, Math.ceil(L / 0.8)) : 1;
      for (let k = 0; k < m; k++) {
        const t0 = k / m, t1 = (k + 1) / m, mix = (p: number, q: number, t: number) => p + (q - p) * t;
        const A = [mix(a.x, b.x, t0), mix(a.z, b.z, t0)], C = [mix(a.x, b.x, t1), mix(a.z, b.z, t1)];
        const ya = mix(a.y0, b.y0, t0), yb = mix(a.y0, b.y0, t1), ta = mix(a.y1, b.y1, t0) + (arch ? crownAt(v!, A[0], A[1]) : 0), tb = mix(a.y1, b.y1, t1) + (arch ? crownAt(v!, C[0], C[1]) : 0);
        const wa = v ? v.at(A[0], A[1]) - v.y + y : y, wb = v ? v.at(C[0], C[1]) - v.y + y : y, u0 = -(s + L * t0) / T, u1 = -(s + L * t1) / T, l = v && legAt(v, (A[0] + C[0]) / 2, (A[1] + C[1]) / 2), ra = l ? refOf(v!, l, A[0], A[1]) : NOREF, rb = l ? refOf(v!, l, C[0], C[1]) : NOREF;
        BF.quad([C[0], yb, C[1]], [A[0], ya, A[1]], [A[0], ta, A[1]], [C[0], tb, C[1]], [u1, (yb - wb) / 3.2], [u0, (ya - wa) / 3.2], [u0, (ta - wa) / 3.2], [u1, (tb - wb) / 3.2], [rb, ra, ra, rb], [nb, na, na, nb]);
      }
      s += L;
    }
  };
  /** Straight stretches of plain wall on a floor, for what hangs on it or stands against it. */
  const stretches: { v: Lvl; a: P2; b: P2; n: P2; len: number; used: [number, number][] }[] = [];
  const nearLift = (w: ShapeWall) => S.lifts.some((l) => w.pts.every((p) => Math.hypot(p.x - l.x, p.z - l.z) < 2));
  const mark = (line: number, other: number) => { const L = LINES[line]; return { color: L.color, badge: L.badge, to: line >= 30 ? L.ko : `${L.badge}호선`, en: `Line ${L.badge}`, ends: L.ends, other }; };
  /** The flights whose head is an exit's street end. */
  const toStreet = new Set(S.flights.filter((q) => S.exits.some((e) => Math.hypot(e.top[0] - q.b[0], e.top[1] - q.b[2]) < 1.5)).map((q) => q.stair));
  // (broad outdoor steps under a front canopy, render/greathall.ts: dark stone, no walls beside them, no rail down the middle)
  const outer = plan as unknown as { surface?: { portal?: { exit: string }; drum?: boolean }; exits?: { no: string; path: P3[] }[] }, broad = outer.surface?.drum ? outer.exits?.find((e) => e.no === outer.surface!.portal?.exit)?.path : undefined;
  const steps = new Set(broad ? S.flights.filter((q) => broad.some((p) => Math.hypot(p[0] - q.a[0], p[1] - q.a[2]) < 0.3) && broad.some((p) => Math.hypot(p[0] - q.b[0], p[1] - q.b[2]) < 0.3)).map((q) => q.stair) : []);
  for (const w of S.walls) {
    if (w.kind === 7 && steps.has(w.f)) continue;
    if (late()) yield;
    const P = w.pts, last = P[P.length - 1], closed = Math.hypot(P[0].x - last.x, P[0].z - last.z) < 0.01;
    if (w.kind === 7) {
      // the side of a flight in its own tunnel: level courses, a stone skirting that climbs with the steps
      const lk = lookOf(name, [...levels.values()][0]?.line ?? 2);
      // (in a well it ends at the floor above, where the balustrade stands)
      const R: (Pt & { open?: boolean })[] = [];
      for (let i = 1; i < P.length; i++) {
        const [a, b] = [P[i - 1], P[i]], L = Math.hypot(b.x - a.x, b.z - a.z), nx = ((b.z - a.z) / (L || 1)) * 0.06, nz = (-(b.x - a.x) / (L || 1)) * 0.06;
        const well = wellRings.filter((r) => r.y > Math.min(a.y0, b.y0) - 0.1 && r.y < Math.max(a.y1, b.y1) && r.P.some((p) => Math.hypot(p[0] - a.x, p[1] - a.z) < 30));
        // (an exit's ends at the street: the entrance's own parapet and glass stand above it, render/entrance.ts)
        const street = toStreet.has(w.f) && Math.max(a.y1, b.y1) > 0 && Math.min(a.y0, b.y0) < 0.3;
        const n = well.length || street || L > 0.6 ? Math.max(1, Math.ceil(L / 0.25)) : 1;
        for (let k = i > 1 ? 1 : 0; k <= n; k++) {
          const t = k / n, x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t, y0 = a.y0 + (b.y0 - a.y0) * t;
          let y1 = a.y1 + (b.y1 - a.y1) * t;
          for (const r of well) if (r.y < y1 && inRing(r.P, x + nx, z + nz) && floorBy(x - nx * 3, r.y, z - nz * 3)) y1 = Math.max(y0 - 0.21, r.y);
          // (before its well begins the flight is still under that floor: the wall ends under it)
          for (const v of levels.values()) { const o = v.at(x, z); if (o > y0 + 0.6 && o < y1 && inside(v, x + nx, z + nz) && inside(v, x - nx * 3, z - nz * 3)) y1 = o - 0.02; }
          if (street) y1 = Math.min(y1, Math.max(y0 - 0.21, 0));
          // (beside a stair that comes up out of a hall it begins at that hall's ceiling)
          let lid = -1e9;
          const m = L > 0.6 ? Math.max(0.3 / L, Math.min(1 - 0.3 / L, t)) : 0.5, ox = a.x + (b.x - a.x) * m - nx * 1.7, oz = a.z + (b.z - a.z) * m - nz * 1.7; // (as far out as the core looks)
          for (const v of levels.values()) { const o = v.at(ox, oz), c = o + v.clear + crownAt(v, x, z); if (o < y0 + 0.1 && c > y0 && c < y1 && inside(v, ox, oz)) lid = Math.max(lid, c); }
          R.push({ x, z, y0: Math.max(y0 - 0.22, lid), y1, open: lid > y0 });
        }
      }
      clad(fin(lk.stair ?? lk.wall, ''), R, closed, Math.min(...P.map((p) => p.y0)), null);
      if (!R.some((p) => p.open)) mould(skirt(), P, closed, 0.015, -0.2, 0.24);
      else for (let i = 1; i < R.length; i++) if (!R[i - 1].open && !R[i].open) mould(skirt(), [R[i - 1], R[i]].map((p) => ({ ...p, y0: p.y0 + 0.22 })), false, 0.015, -0.2, 0.24);
      // (its ends are finished with a jamb of the same cladding)
      if (!closed) for (const [p, q] of [[R[0], R[1]], [R[R.length - 1], R[R.length - 2]]]) {
        const L = Math.hypot(q.x - p.x, q.z - p.z) || 1, dx = (q.x - p.x) / L, dz = (q.z - p.z) / L, e = p === R[0] ? 1 : -1;
        if (!p.open && p.y1 - p.y0 > 0.4 && q.y1 - q.y0 > 0.4) fin(lk.stair ?? lk.wall, '').box(p.x + dx * 0.05 - dz * e * 0.065, (p.y0 + p.y1) / 2, p.z + dz * 0.05 + dx * e * 0.065, Math.atan2(dx, dz), 0.12, p.y1 - p.y0, 0.3, T);
      }
      continue;
    }
    if (w.kind === 6) {
      // (a sloping floor may lie below the ceiling the flight comes from: only the floor's own edge there)
      if (P.every((p) => p.y1 < p.y0 + 0.02)) { clad(skirt(), P.map((p) => ({ ...p, y0: p.y1 - 0.25 })), closed, P[0].y1, null); continue; }
      // (under a vault or a gable it reaches up to where that is cut)
      const low = [...levels.values()].find((q) => q.form && Math.abs(q.y + q.clear - P[0].y0) < 0.05), R: Pt[] = [];
      if (low) for (let i = 1; i < P.length; i++) { const [a, b] = [P[i - 1], P[i]], n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.6)); for (let k = i > 1 ? 1 : 0; k <= n; k++) { const x = a.x + ((b.x - a.x) * k) / n, z = a.z + ((b.z - a.z) * k) / n; R.push({ x, z, y0: Math.min(a.y0 + crownAt(low, x, z), a.y1 - 0.02), y1: a.y1 }); } }
      // (through a thick slab the flight goes on in a tunnel of its own: only what is over its
      // ceiling, or over its treads at the sides, is there)
      if (P[0].y1 - P[0].y0 > 1.2) {
        const own = S.flights.find((q) => P.every((p) => alongOf(q, p.x, p.z).off < q.w / 2 + 0.3) && Math.abs(q.b[1] - P[0].y1) < 0.6);
        const O = own && low ? R : P;
        if (own) for (let i = 1; i < O.length; i++) {
          const [a, b] = [O[i - 1], O[i]], sa = alongOf(own, a.x, a.z), sb = alongOf(own, b.x, b.z), across = Math.abs(sa.s - sb.s) < 0.1, up = across ? own.clear : 0, len = Math.hypot(b.x - a.x, b.z - a.z);
          if (len < 0.01) continue;
          // (where no floor goes on beside the opening, the flight's own walls stand up to its ceiling)
          if (!across && !floorBy((a.x + b.x) / 2 - ((b.z - a.z) / len) * 0.2, P[0].y1, (a.z + b.z) / 2 + ((b.x - a.x) / len) * 0.2) && !floorBy((a.x + b.x) / 2 + ((b.z - a.z) / len) * 0.2, P[0].y1, (a.z + b.z) / 2 - ((b.x - a.x) / len) * 0.2)) continue;
          // (a finger behind the flight's own side walls, where those stand)
          const cx = (own.a[0] + own.b[0]) / 2 - a.x, cz = (own.a[2] + own.b[2]) / 2 - a.z, sg = (cx * (b.z - a.z) - cz * (b.x - a.x)) / len > 0 ? -0.02 : 0.02, bx = across ? 0 : ((b.z - a.z) / len) * sg, bz = across ? 0 : (-(b.x - a.x) / len) * sg;
          const back = (p: Pt, k: number): Pt => { const o = across ? 0 : (k ? 0.05 : -0.05) / len; return { ...p, x: p.x + bx + (b.x - a.x) * o, z: p.z + bz + (b.z - a.z) * o }; };
          const e = [a, b].map((p, k) => ({ ...back(p, k), y0: Math.min(p.y1 - 0.02, Math.max(p.y0, (k ? sb : sa).y + up)) }));
          clad(fin((levels.get(w.f) ?? [...levels.values()][0]).look.wall, ''), e, false, levels.get(w.f)?.y ?? 0, null);
          // (and the pocket under the flight, over the ceiling below)
          const lo = [a, b].map((p, k) => ({ ...back(p, k), y1: Math.min(p.y1, Math.max(p.y0, (k ? sb : sa).y - 0.02)) }));
          if (lo.some((p) => p.y1 > p.y0 + 0.02)) clad(plaster(), lo, false, P[0].y0, null);
        }
        if (own) { mould(B.steel, P, closed, 0.012, Math.max(...P.map((p) => p.y1)) - 0.1, Math.max(...P.map((p) => p.y1)) - 0.005, true); continue; }
      }
      // (a finger behind the flights' own side walls, as above)
      const o = low ? R : P, gx = o.reduce((q, p) => q + p.x, 0) / o.length, gz = o.reduce((q, p) => q + p.z, 0) / o.length;
      clad(plaster(), o.map((p) => { const d = Math.hypot(p.x - gx, p.z - gz) || 1; return { ...p, x: p.x + ((p.x - gx) / d) * 0.03, z: p.z + ((p.z - gz) / d) * 0.03 }; }), closed, P[0].y0, null);
      const top = Math.max(...P.map((p) => p.y1));
      mould(B.steel, P, closed, 0.012, top - 0.1, top - 0.005, true);
      continue;
    }
    const v = levels.get(w.f);
    if (!v || w.kind === 3) continue; // (screen doors: at the platforms below)
    if (w.kind === 2 || w.kind === 8) {
      // glass between steel posts round a well, on a stone kerb
      if (w.kind === 2) mould(skirt(), P, closed, 0.06, 0, 0.12);
      for (let i = 1; i < P.length; i++) {
        const [a, b] = [P[i - 1], P[i]], L = Math.hypot(b.x - a.x, b.z - a.z), yaw = Math.atan2(b.x - a.x, b.z - a.z), n = Math.max(1, Math.round(L / 1.2)), mixy = (t: number) => a.y0 + (b.y0 - a.y0) * t;
        for (let k = 0; k <= n; k++) B.steel.box(a.x + ((b.x - a.x) * k) / n, mixy(k / n) + 0.56, a.z + ((b.z - a.z) * k) / n, yaw, 0.04, 1.1, 0.04);
        for (let k = 0; k < n; k++) B.glass.box(a.x + ((b.x - a.x) * (k + 0.5)) / n, mixy((k + 0.5) / n) + 0.58, a.z + ((b.z - a.z) * (k + 0.5)) / n, yaw, 0.02, 0.84, L / n - 0.08);
        rod(B.steel, [a.x, a.y0 + 1.12, a.z], [b.x, b.y0 + 1.12, b.z], 0.03);
      }
      continue;
    }
    if (w.kind === 5 && nearLift(w)) continue;
    const mx = (P[0].x + P[1].x) / 2, mz = (P[0].z + P[1].z) / 2, l0 = legAt(v, mx, mz);
    const f = v.pass?.wallL && w.kind === 0 && across(l0, mx, mz) > 0 ? v.pass.wallL : v.wall;
    clad(fin(f, v.color), P, closed, v.y, v);
    const full = P.every((p) => Math.abs(p.y0 - v.at(p.x, p.z)) < 0.05);
    if (!full || w.kind === 4) continue;
    mould(skirt(), P, closed, 0.014, 0, 0.13);
    if (!P.every((p) => p.y1 > v.at(p.x, p.z) + v.clear - 0.15)) continue; // (under a flight)
    // the shadow gap under the ceiling
    if (!v.form) mould(B.dark, P, closed, 0.012, v.clear - 0.05, v.clear + 0.03);
    // guards of folded steel on the corners that stand out into the way
    for (let i = closed ? 0 : 1; i < P.length - 1; i++) {
      const p = P[i], a = i ? P[i - 1] : P[P.length - 2], b = P[i + 1], la = Math.hypot(p.x - a.x, p.z - a.z), lb = Math.hypot(b.x - p.x, b.z - p.z);
      const da: P2 = [(p.x - a.x) / la, (p.z - a.z) / la], db: P2 = [(b.x - p.x) / lb, (b.z - p.z) / lb];
      if (da[0] * db[1] - da[1] * db[0] < 0.45 || la < 0.1 || lb < 0.1) continue;
      mould(B.steel, [{ ...p, x: p.x - da[0] * 0.05, z: p.z - da[1] * 0.05 }, p, { ...p, x: p.x + db[0] * 0.05, z: p.z + db[1] * 0.05 }], false, 0.006, 0.13, 1.6);
    }
    // the line's belt along a platform, the bands of a transfer passage
    if (v.role === 1 && v.look.belt && v.look.belt !== 'capsule') mould(stripe(v.color), P, closed, 0.018, BELT_Y - BELT_H / 2, BELT_Y + BELT_H / 2);
    if (v.pass?.belt && v.lines) {
      const right = across(l0, mx, mz) < 0, to = right ? v.lines[1] : v.lines[0];
      mould(stripe(LINES[to].color), P, closed, 0.018, BAND_Y - 0.14, BAND_Y + 0.14);
    }
    for (let i = 1; i < P.length; i++) {
      const a: P2 = [P[i - 1].x, P[i - 1].z], b: P2 = [P[i].x, P[i].z], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (len < 0.4) continue;
      const n: P2 = [(b[1] - a[1]) / len, -(b[0] - a[0]) / len], ya = P[i - 1].y0 + 0.009, yb = P[i].y0 + 0.009, k = 0.5;
      B.ao.quad([b[0], yb, b[1]], [a[0], ya, a[1]], [a[0] + n[0] * k, ya, a[1] + n[1] * k], [b[0] + n[0] * k, yb, b[1] + n[1] * k], [0, 0], [1, 0], [1, 1], [0, 1]);
      if (v.pass?.rail && len > 1 && Math.abs(ya - yb) < 0.02) wallRail(B.steel, a[0], a[1], b[0], b[1], v.y, n[0], n[1]);
      if ((len > 1.2 && w.kind === 0) || (len > 3.4 && w.kind === 5)) stretches.push({ v, a, b, n, len, used: [] });
    }
  }

  // ---------------------------------------------------------------- flights
  K.mark?.('flights');
  /** Whether a wall of its own runs along this side of a flight. */
  const walled = (stair: number, x: number, z: number) => S.walls.some((w) => {
    if (w.kind !== 7 && w.kind !== 0 && w.kind !== 5) return false;
    if (w.kind === 7 && w.f !== stair) return false;
    for (let i = 1; i < w.pts.length; i++) if (segDist(x, z, [w.pts[i - 1].x, w.pts[i - 1].z], [w.pts[i].x, w.pts[i].z]) < 0.2) return true;
    return false;
  });
  /** The floor a stair starts from (its steps wear one stone from foot to head). */
  const feet = new Map<number, Lvl | null>();
  const footOf = (stair: number) => {
    let v = feet.get(stair);
    if (v === undefined) {
      const q = S.flights.filter((k) => k.stair === stair).reduce((p, k) => (k.a[1] < p.a[1] || (k.a[1] === p.a[1] && k.piece < p.piece) ? k : p)), L = Math.hypot(q.b[0] - q.a[0], q.b[2] - q.a[2]) || 1;
      feet.set(stair, (v = levelAt(q.a[0] - ((q.b[0] - q.a[0]) / L) * 0.4, q.a[1], q.a[2] - ((q.b[2] - q.a[2]) / L) * 0.4)));
    }
    return v;
  };
  for (const q of S.flights) {
    if (late()) yield;
    const [a, b] = [q.a, q.b], run = Math.hypot(b[0] - a[0], b[2] - a[2]), rise = b[1] - a[1];
    if (run < 0.02) continue;
    const dx = (b[0] - a[0]) / run, dz = (b[2] - a[2]) / run, yaw = Math.atan2(dx, dz);
    // (u to the right going up; the box frames' own x is to the left)
    const at = (u: number, s: number): P2 => [a[0] - dz * u + dx * s, a[2] + dx * u + dz * s];
    const base = levelAt(a[0] - dx * 0.4, a[1], a[2] - dz * 0.4) ?? footOf(q.stair) ?? levelAt(b[0] + dx * 0.4, b[1], b[2] + dz * 0.4) ?? [...levels.values()][0];
    const fk = steps.has(q.stair) ? 'stepsDark' : base.floor === 'setts' ? 'granite' : base.floor, BF = floorB(fk, base.ceil), wall = fin(base.look.stair ?? base.look.wall, '');
    const steel = !!base.pass?.steel;
    if (q.form & 32) {
      const c = [at(-q.w / 2, 0), at(q.w / 2, 0), at(q.w / 2, run), at(-q.w / 2, run)];
      lay(BF, c, true, () => a[1], (p) => [((p[0] - a[0]) * dz - (p[1] - a[2]) * dx) / T, ((p[0] - a[0]) * dx + (p[1] - a[2]) * dz) / T], () => NOREF);
      const [mx, mz] = at(0, run / 2);
      plaster().box(mx, a[1] - 0.17, mz, yaw, q.w, 0.3, run);
      lay(under(base.ceil), c, false, () => a[1] - 0.325, (p) => [0.5 + ((p[0] - a[0]) * dz - (p[1] - a[2]) * dx) / T, ((p[0] - a[0]) * dx + (p[1] - a[2]) * dz) / T], null);
    }
    for (const [u0, u1, kind] of q.strips) {
      const um = (u0 + u1) / 2, w = u1 - u0;
      if (q.form & 32) continue;
      if (kind === 1) {
        const n = Math.max(1, Math.round(rise / 0.16)), h = rise / n, d = run / n;
        for (let k = 0; k < n; k++) {
          const [x, z] = at(um, (k + 0.5) * d), y = a[1] + (k + 0.5) * h, [nx, nz] = at(um, k * d + 0.04);
          BF.box(x, y - h / 2, z, yaw, w - 0.02, h + 0.01, d + 0.01, T);
          B.nosing.box(nx, y + 0.003, nz, yaw, w - 0.1, 0.008, 0.05, 0.3);
        }
        // a rail down the middle of a broad stair
        if (w > 3.4 && !steps.has(q.stair)) {
          const p = at(um, 0.15), r = at(um, run - 0.15);
          rod(B.steel, [p[0], a[1] + 0.92, p[1]], [r[0], b[1] + 0.92, r[1]], 0.025);
          for (let k = 0, m = Math.max(1, Math.round(run / 1.6)); k <= m; k++) { const s = 0.15 + ((run - 0.3) * k) / m, [x, z] = at(um, s); B.steel.box(x, a[1] + (rise * s) / run + 0.45, z, yaw, 0.04, 0.95, 0.04); }
        }
      } else if (kind === 2 || kind === 4) {
        escalators(M, (u, s) => { const c = at(um, run / 2); return [c[0] + dz * u + dx * s, c[1] - dx * u + dz * s]; }, a[1], yaw, run, rise, steel, [[0, kind === 2]]);
      } else if (q.form & 8 && rise < 0.2) {
        const c = at(um, run / 2);
        walkway(M, (u, s) => [c[0] + dz * u + dx * s, c[1] - dx * u + dz * s], a[1], yaw, Math.max(2, run - 2.6), steel);
      } else {
        const c = [at(u0, 0), at(u1, 0), at(u1, run), at(u0, run)], y = (p: P2) => a[1] + (rise * ((p[0] - a[0]) * dx + (p[1] - a[2]) * dz)) / run;
        lay(BF, c, true, y, (p) => [((p[0] - a[0]) * dz - (p[1] - a[2]) * dx) / T, ((p[0] - a[0]) * dx + (p[1] - a[2]) * dz) / T], () => NOREF);
      }
    }
    if (q.form & 32) continue;
    // its underside, and the sides one sees from the floor below
    {
      // (under escalators one clad soffit below their trusses)
      const p = at(0, 0), r = at(0, run), d = q.strips.some((t) => t[2] === 2 || t[2] === 4) ? 0.98 / Math.cos(Math.atan2(rise, run)) : 0.3;
      for (const k of d > 0.5 ? [0.3, d] : [d]) boxAlong(plaster(), [p[0], a[1] - k, p[1]], [r[0], b[1] - k, r[1]], q.w, 0.24);
      const sl = Math.hypot(run, rise) / run, c = [at(-q.w / 2, 0), at(q.w / 2, 0), at(q.w / 2, run), at(-q.w / 2, run)], s = (p: P2) => (p[0] - a[0]) * dx + (p[1] - a[2]) * dz;
      lay(under(base.ceil), c, false, (p) => a[1] + (rise * s(p)) / run - d - 0.125 * sl, (p) => [0.5 + ((p[0] - a[0]) * dz - (p[1] - a[2]) * dx) / T, (s(p) * sl) / T], null);
    }
    const deep = q.strips.some((t) => t[2] === 2 || t[2] === 4) ? 1.36 : 0.5;
    for (const e of [-1, 1]) {
      const [mx, mz] = at(e * (q.w / 2 + 0.05), run / 2), own = !steps.has(q.stair) && walled(q.stair, mx, mz), i = e * (q.w / 2);
      const kind = (e < 0 ? q.strips[0] : q.strips[q.strips.length - 1])?.[2];
      if (own) {
        // the rail on the wall beside the steps
        if (kind === 1 || kind === 16) { const p = at(i - e * 0.08, 0), r = at(i - e * 0.08, run); rod(B.steel, [p[0], a[1] + 0.9, p[1]], [r[0], b[1] + 0.9, r[1]], 0.022); }
        continue;
      }
      const s = (t: number, o = 0): P3 => { const [x, z] = at(i + e * o, run * t); return [x, a[1] + rise * t, z]; }, up = (p: P3, h: number): P3 => [p[0], p[1] + h, p[2]];
      boxAlong(plaster(), up(s(0, 0.03), 0.13 - deep / 2), up(s(1, 0.03), 0.13 - deep / 2), 0.1, deep);
      if ((kind === 1 || kind === 16) && !steps.has(q.stair)) {
        rod(B.steel, up(s(0, -0.05), 1.0), up(s(1, -0.05), 1.0), 0.028);
        for (let k = 0, m = Math.max(1, Math.round(run / 1.2)); k <= m; k++) { const p = s(k / m, -0.05); B.steel.box(p[0], p[1] + 0.5, p[2], yaw, 0.04, 1.0, 0.04); }
        boxAlong(B.glass, up(s(0, -0.05), 0.55), up(s(1, -0.05), 0.55), 0.02, 0.66);
      }
    }
    // closed in below where nobody can stand
    if (Math.abs(base.y - a[1]) < 0.05 && rise > 0.5) {
      const lim = Math.min(run, (2.3 * run) / rise), y1 = a[1] + (rise * lim) / run - 0.35, v1 = Math.max(0, y1 - a[1]) / 3.2, L = lim / T;
      for (const e of [-1, 1]) {
        const i = e * (q.w / 2);
        if (walled(q.stair, ...at(i + e * 0.05, lim * 0.5))) continue;
        const [px, pz] = at(i + e * 0.02, 0), [rx, rz] = at(i + e * 0.02, lim), tri = e < 0 ? [[px, pz], [rx, rz]] : [[rx, rz], [px, pz]], hi = e < 0 ? [0.01, v1 * 3.2] : [v1 * 3.2, 0.01];
        boxAlong(skirt(), [px, a[1] + 0.06, pz], [rx, a[1] + 0.06, rz], 0.03, 0.12);
        wall.quad([tri[1][0], a[1], tri[1][1]], [tri[0][0], a[1], tri[0][1]], [tri[0][0], a[1] + hi[0], tri[0][1]], [tri[1][0], a[1] + hi[1], tri[1][1]], [-L, 0], [0, 0], [0, hi[0] / 3.2], [-L, hi[1] / 3.2]);
      }
      if (lim < run) {
        const c0 = at(-q.w / 2 - 0.02, lim), c1 = at(q.w / 2 + 0.02, lim);
        boxAlong(skirt(), [c0[0], a[1] + 0.06, c0[1]], [c1[0], a[1] + 0.06, c1[1]], 0.03, 0.12);
        wall.quad([c1[0], a[1], c1[1]], [c0[0], a[1], c0[1]], [c0[0], y1, c0[1]], [c1[0], y1, c1[1]], [0, 0], [q.w / T, 0], [q.w / T, v1], [0, v1]);
      }
    }
  }
  for (const [i, q] of S.belts.entries()) {
    // laid level, then tilted with the floor
    const [a, b] = [q.a, q.b], len = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, dx = (b[0] - a[0]) / len, dz = (b[2] - a[2]) / len, k = (b[1] - a[1]) / len, mx = (a[0] + b[0]) / 2, mz = (a[2] + b[2]) / 2;
    const T = { ...M } as PassageMats, own = Object.keys(M) as (keyof PassageMats)[], tmp = own.map(() => new Builder());
    own.forEach((n, j) => { T[n] = tmp[j]; });
    walkway(T, (u, s) => [mx + dz * u + dx * s, mz - dx * u + dz * s], (a[1] + b[1]) / 2, Math.atan2(dx, dz), Math.max(2, len - 2), !!levelAt(mx, (a[1] + b[1]) / 2, mz)?.pass?.steel, 3, [[0, plan.moving?.[i]?.way ?? 1]]);
    own.forEach((n, j) => {
      for (const g of tmp[j].parts()) {
        const p = g.getAttribute('position');
        for (let e = 0; e < p.count; e++) p.setY(e, p.getY(e) + k * ((p.getX(e) - mx) * dx + (p.getZ(e) - mz) * dz));
        (M[n] as Builder).extra.push(g);
      }
    });
    yield;
  }
  for (const l of S.landings) {
    const base = footOf(l.stair) ?? [...levels.values()][0], area = area2(l.poly), P = area < 0 ? l.poly : [...l.poly].reverse();
    const tri = THREE.ShapeUtils.triangulateShape(P.map((p) => new THREE.Vector2(p[0], p[1])), []);
    // (the trays under it lie as those under the flight that comes up to it)
    const fl = S.flights.find((q) => q.stair === l.stair), fr = fl ? Math.hypot(fl.b[0] - fl.a[0], fl.b[2] - fl.a[2]) || 1 : 1, ux = fl ? (fl.b[0] - fl.a[0]) / fr : 0, uz = fl ? (fl.b[2] - fl.a[2]) / fr : 1, o0 = fl ? fl.a : [0, 0, 0];
    const along2 = (p: P2): P2 => [(p[0] - o0[0]) * uz - (p[1] - o0[2]) * ux, (p[0] - o0[0]) * ux + (p[1] - o0[2]) * uz];
    for (const t of tri) {
      const Q = t.map((i) => P[i]);
      lay(floorB(base.floor, base.ceil), Q, true, () => l.y, (p) => [p[0] / T, p[1] / T], () => NOREF);
      lay(under(base.ceil), Q, false, () => l.y - 0.3, (p) => [0.5 + along2(p)[0] / T, along2(p)[1] / T], null);
    }
  }
  const DOWNN = [0, -1, 0];
  /** Whether a stair's own clad side wall stands along a stretch, as high as it. */
  const sides = S.walls.filter((w) => w.kind === 7);
  const tiled = (stair: number, a: Pt, b: Pt) => {
    const x = (a.x + b.x) / 2, z = (a.z + b.z) / 2, top = (a.y1 + b.y1) / 2;
    return sides.some((w) => w.f === stair && w.pts.some((q, i) => {
      if (!i) return false;
      const o = w.pts[i - 1], L2 = (q.x - o.x) ** 2 + (q.z - o.z) ** 2 || 1, t = ((x - o.x) * (q.x - o.x) + (z - o.z) * (q.z - o.z)) / L2;
      return t > -0.02 && t < 1.02 && Math.hypot(x - o.x - (q.x - o.x) * t, z - o.z - (q.z - o.z) * t) < 0.2 && o.y1 + (q.y1 - o.y1) * t > top - 0.15;
    }));
  };
  /** Whether a floor's ceiling could lie over a place (its triangles, wells and all, by their bounds within 8 m). */
  const inRingOf = (v: Lvl, x: number, z: number) => { for (let k = 0; k < 9; k++) if (inside(v, x + ((k % 3) - 1) * 4, z + (Math.floor(k / 3) - 1) * 4)) return true; return false; };
  const within = (p: P2[], x: number, z: number) => {
    let r = false;
    p.forEach((a, i) => { const b = p[(i || p.length) - 1]; if (a[1] > z !== b[1] > z && x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0]) r = !r; });
    return r;
  };
  /** What of these triangles lies under height `high`, or beside the platform (`deck`) under the street. */
  const underOf = (t: ArrayLike<number>, high: number, deck: (x: number, z: number) => boolean): number[] => {
    const out: number[] = [];
    for (let i = 0; i + 8 < t.length; i += 9) {
      const V = [0, 3, 6].map((k) => [t[i + k], t[i + k + 1], t[i + k + 2]]), P: number[][] = [], cap = deck((V[0][0] + V[1][0] + V[2][0]) / 3, (V[0][2] + V[1][2] + V[2][2]) / 3) ? high : -0.05;
      V.forEach((a, k) => {
        const b = V[(k + 1) % 3];
        if (a[1] <= cap) P.push(a);
        if (a[1] <= cap !== b[1] <= cap) { const f = (cap - a[1]) / (b[1] - a[1]); P.push([a[0] + (b[0] - a[0]) * f, cap, a[2] + (b[2] - a[2]) * f]); }
      });
      for (let k = 2; k < P.length; k++) out.push(...P[0], ...P[k - 1], ...P[k]);
    }
    return out;
  };
  for (const c of S.covers) {
    const fl = S.flights.filter((q) => q.stair === c.stair), v = [...levels.values()].find((q) => q.role === 0) ?? [...levels.values()][0], BC = ceilB(v.ceil);
    // (a flight up to a platform in the open has no ceiling but as far as the well in that platform)
    const hi = Math.max(...fl.map((q) => q.b[1])), cap = [...levels.values()].some((l) => plan.floors[l.f]?.open && Math.abs(l.y - hi) < 0.1) ? hi - 0.05 : 1e9, t = cap > 1e8 ? c.tris : underOf(c.tris, cap, (x, z) => plan.floors.some((f) => f.open && Math.abs((f.y ?? 1e9) - hi) < 0.1 && within(f.outline ?? [], x, z)));
    for (let i = 0; i + 8 < t.length; i += 9) {
      const V: P3[] = [0, 3, 6].map((k) => [t[i + k], t[i + k + 1], t[i + k + 2]]), mx = (V[0][0] + V[1][0] + V[2][0]) / 3, mz = (V[0][2] + V[1][2] + V[2][2]) / 3;
      let q = fl[0], bd = 1e9;
      for (const g of fl) { const d = segDist(mx, mz, [g.a[0], g.a[2]], [g.b[0], g.b[2]]); if (d < bd) { bd = d; q = g; } }
      if (!q) continue;
      const L = Math.hypot(q.b[0] - q.a[0], q.b[2] - q.a[2]) || 1, dx = (q.b[0] - q.a[0]) / L, dz = (q.b[2] - q.a[2]) / L;
      const U = V.map((p) => [0.5 + ((p[0] - q.a[0]) * dz - (p[2] - q.a[2]) * dx) / T, ((p[0] - q.a[0]) * dx + (p[2] - q.a[2]) * dz) / T]);
      const e1 = [V[1][0] - V[0][0], V[1][2] - V[0][2]], e2 = [V[2][0] - V[0][0], V[2][2] - V[0][2]], down = e1[1] * e2[0] - e1[0] * e2[1] < 0;
      const I = down ? [0, 1, 2] : [0, 2, 1];
      BC.quad(V[I[0]], V[I[1]], V[I[2]], V[I[2]], U[I[0]], U[I[1]], U[I[2]], U[I[2]]);
    }
    // where it stands higher than the ceiling the flight comes up through: the sides and the end between the two
    const high = (x: number, z: number) => {
      for (let i = 0; i + 8 < t.length; i += 9) {
        const D = (t[i + 5] - t[i + 8]) * (t[i] - t[i + 6]) + (t[i + 6] - t[i + 3]) * (t[i + 2] - t[i + 8]);
        const m = ((t[i + 5] - t[i + 8]) * (x - t[i + 6]) + (t[i + 6] - t[i + 3]) * (z - t[i + 8])) / D, n = ((t[i + 8] - t[i + 2]) * (x - t[i + 6]) + (t[i] - t[i + 6]) * (z - t[i + 8])) / D;
        if (m > -1e-3 && n > -1e-3 && m + n < 1.001) return m * t[i + 1] + n * t[i + 4] + (1 - m - n) * t[i + 7];
      }
      return null;
    };
    for (const q of fl) {
      if (late()) yield;
      const run = Math.hypot(q.b[0] - q.a[0], q.b[2] - q.a[2]), dx = (q.b[0] - q.a[0]) / run, dz = (q.b[2] - q.a[2]) / run, n = Math.ceil(run / 0.5);
      const lie = (l: Lvl) => l.at(q.a[0], q.a[2]); // (a sloping hall: as high as it lies at the foot)
      const from = [...levels.values()].filter((l) => lie(l) + l.clear > q.a[1] && lie(l) + l.clear < q.b[1] + 2.4 && lie(l) <= q.a[1] + 0.3 && q.b[1] > lie(l) + 0.5 && [run / 2, Math.min(1, run / 2), Math.min(2.5, run / 2)].some((s) => inRingOf(l, q.a[0] + dx * s, q.a[2] + dz * s))).sort((p, r) => lie(r) - lie(p))[0];
      if (run < 0.5 || !from) continue;
      const T0 = lie(from) + from.clear, W: Pt[][] = [[], []], pt = (u: number, s: number): P2 => [q.a[0] - dz * u + dx * s, q.a[2] + dx * u + dz * s];
      // (from the ceiling below, along its vault)
      const under = (p: P2, h: number) => Math.min(h, T0 + crownAt(from, p[0], p[1]));
      let foot = -1, out = false;
      for (let k = 0; k <= n && !out; k++) {
        const s = Math.min(run - 0.02, Math.max(0.02, (run * k) / n)), [mx, mz] = pt(0, s), h = high(mx, mz), y = q.a[1] + ((q.b[1] - q.a[1]) * s) / run;
        if (h === null || h < T0 + 0.02 || y + 1 > T0) continue;
        // (beyond that floor's wall it has walls of its own)
        out = foot >= 0 && !inRingOf(from, mx, mz);
        if (foot < 0) foot = s;
        // (the open side of either face is over the flight: left along the points)
        const r = pt(q.w / 2, s), l = pt(-q.w / 2, s);
        W[0].push({ x: r[0], z: r[1], y0: under(r, h), y1: h });
        W[1].unshift({ x: l[0], z: l[1], y0: under(l, h), y1: h });
      }
      const M2 = plaster();
      // (the opening begins a little before the higher ceiling does: a level lid between)
      const up = q.b[1] - q.a[1], s0 = up < 0.05 ? 0 : Math.max(0, ((T0 - 2.4 - q.a[1]) * run) / up);
      if (foot > s0 + 0.02) {
        const r = pt(q.w / 2, s0), l = pt(-q.w / 2, s0), h = W[0][0].y1, r1 = W[0][0], l1 = W[1][W[1].length - 1];
        const V = [[l[0], h, l[1]], [l1.x, h, l1.z], [r1.x, h, r1.z], [r[0], h, r[1]]], U = V.map((_, k) => [k > 1 ? q.w / T : 0, k % 3 ? (foot - s0) / T : 0]);
        BC.quad(V[0], V[1], V[2], V[3], U[0], U[1], U[2], U[3], undefined, [DOWNN, DOWNN, DOWNN, DOWNN]);
        BC.quad(V[3], V[2], V[1], V[0], U[3], U[2], U[1], U[0], undefined, [DOWNN, DOWNN, DOWNN, DOWNN]);
        W[0].unshift({ x: r[0], z: r[1], y0: under(r, h), y1: h });
        W[1].push({ x: l[0], z: l[1], y0: under(l, h), y1: h });
      }
      // (none where the flight's own clad wall stands already: two faces in one place tear)
      for (const w0 of W) for (let i = 1, on: Pt[] = [], w = w0.flatMap((p, k): Pt[] => k ? [0.25, 0.5, 0.75, 1].map((t) => { const o = w0[k - 1], m = (a: number, b: number) => a + (b - a) * t; return { x: m(o.x, p.x), z: m(o.z, p.z), y0: m(o.y0, p.y0), y1: m(o.y1, p.y1) }; }) : [p]); i <= w.length; i++) {
        const free = i < w.length && w[i - 1].y1 - w[i - 1].y0 + w[i].y1 - w[i].y0 > 0.02 && !tiled(q.stair, w[i - 1], w[i]);
        if (free) { if (!on.length) on.push(w[i - 1]); on.push(w[i]); }
        else if (on.length) { clad(M2, on, false, T0, null); on = []; }
      }
      if (foot >= 0 && s0 > 0) { const r = W[0][0], l = W[1][W[1].length - 1]; clad(M2, [l, r], false, T0, null); }
    }
  }

  // ---------------------------------------------------------------- lifts: glass shafts in steel frames
  K.mark?.('lifts');
  for (const l of S.lifts) {
    if (late()) yield;
    const q = { ...l, ys: [...l.ys].sort((a, b) => a - b) };
    const R = 1.2, c = Math.cos(q.yaw), s = Math.sin(q.yaw), at = (u: number, w: number): P2 => [q.x + c * u + s * w, q.z - s * u + c * w];
    const tops = q.ys.map((y) => { const v = [...levels.values()].find((l) => Math.abs(l.y - y) < 0.3); return v ? v.y + v.clear : y > -0.5 ? y + 2.6 : Math.min(y + 2.6, -0.3); }), y0 = q.y0, y1 = Math.max(...tops), h = y1 - y0;
    if (h < 0.5) continue;
    for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) B.steel.box(...xyz(at(i * (R - 0.06), j * (R - 0.06)), y0 + h / 2), q.yaw, 0.12, h, 0.12, 0.7);
    for (const [u, w, su, sw] of [[-R + 0.05, 0, 0.02, 2 * R - 0.24], [R - 0.05, 0, 0.02, 2 * R - 0.24], [0, -R + 0.05, 2 * R - 0.24, 0.02]]) {
      B.glass.box(...xyz(at(u, w), y0 + h / 2), q.yaw, su, h, sw);
      for (let y = y0 + 0.06; y < y1; y += 1.3) B.steel.box(...xyz(at(u, w), y), q.yaw, su + 0.05, 0.1, sw + 0.05, 0.7);
    }
    q.ys.forEach((y, k) => {
      const top = tops[k];
      if (top - y < 2) return;
      // two leaves in a steel portal, the car behind them on the lowest floor
      for (const e of [-1, 1]) {
        B.steel.box(...xyz(at(e * 0.79, R - 0.05), y + 1.2), q.yaw, 0.58, 2.4, 0.08, 0.7);
        B.glass.box(...xyz(at(e * 0.23, R - 0.06), y + 1.1), q.yaw, 0.44, 2.1, 0.03);
        B.steel.box(...xyz(at(e * 0.46, R - 0.06), y + 1.05), q.yaw, 0.05, 2.1, 0.05);
      }
      B.steel.box(...xyz(at(0, R - 0.05), y + (2.1 + top - y) / 2), q.yaw, 2 * R - 0.2, top - y - 2.1, 0.08, 0.7);
      const [px, pz] = at(0.62, R + 0.0);
      B.dark.box(px, y + 1.05, pz, q.yaw, 0.12, 0.26, 0.03);
      const [sx, sz] = at(0, R + 0.0);
      plane(face('lift', () => liftFace(), 0.4), 1.0, 0.3, sx, y + 2.38, sz, q.yaw);
      B.tactile.box(...xyz(at(0, R + 0.45), y + 0.006), q.yaw, 0.9, 0.012, 0.6, 0.6);
    });
    // the shaft's own walls between a ceiling and the floor over it, and its head
    for (const [k, y] of q.ys.entries()) {
      const lo = tops[k], hi = k + 1 < q.ys.length ? q.ys[k + 1] : lo + 0.12;
      for (const [nu, nw] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
        const [x, z] = at(nu * (R + 0.03), nw * (R + 0.03)), side = nu ? [0.14, 2 * R + 0.2] : [2 * R + 0.2, 0.14];
        if (hi - lo > 0.05) (lo > -0.5 ? B.steel : B.tunnel).box(x, (lo + hi) / 2, z, q.yaw, side[0], hi - lo, side[1], 3);
        // (past a floor it does not stop at: faced like that floor's walls)
        for (const v of levels.values()) {
          const [ox, oz] = at(nu * (R + 0.6), nw * (R + 0.6));
          if (v.at(ox, oz) < lo - 0.6 || v.at(ox, oz) > hi - 0.6 || !inside(v, ox, oz)) continue;
          const e = R + 0.13, c1 = at(nu * e - nw * e, nw * e + nu * e), c2 = at(nu * e + nw * e, nw * e - nu * e), out = (c2[1] - c1[1]) * (ox - x) - (c2[0] - c1[0]) * (oz - z) > 0;
          const Q = (out ? [c1, c2] : [c2, c1]).map((p): Pt => { const f = v.at(p[0], p[1]); return { x: p[0], z: p[1], y0: f, y1: f + v.clear }; });
          clad(fin(v.wall, v.color), Q, false, v.y, v);
        }
        // (where its glass looks at the bare ground)
        if (y < -0.5 && nw < 1 && [0.6, 1.6, 3, 4.5].every((d) => !levelAt(...xyz(at(nu * (R + d), nw * (R + d)), y)))) B.tunnel.box(x, (y + lo) / 2, z, q.yaw, side[0], lo - y, side[1], 3);
      }
      if (k === q.ys.length - 1 || y + 2.6 > hi) (lo > -0.5 ? B.steel : B.tunnel).box(...xyz(at(0, 0), Math.max(lo, hi) + 0.03), q.yaw, 2 * R + 0.2, 0.06, 2 * R + 0.2, 3);
    }
    B.tunnel.box(...xyz(at(0, 0), y0 - 0.06), q.yaw, 2 * R + 0.2, 0.1, 2 * R + 0.2, 3);
    const y = q.ys[0];
    B.steel.box(...xyz(at(0, 0), y + 0.05), q.yaw, 1.9, 0.1, 1.9, 0.7);
    B.steel.box(...xyz(at(0, 0), y + 2.4), q.yaw, 1.9, 0.12, 1.9, 0.7);
    B.lamp.box(...xyz(at(0, 0), y + 2.32), q.yaw, 1.2, 0.03, 0.3);
    B.steel.box(...xyz(at(0, -0.94), y + 1.2), q.yaw, 1.9, 2.3, 0.04, 0.7);
  }

  // ---------------------------------------------------------------- columns
  K.mark?.('columns');
  for (const c of S.columns) {
    if (late()) yield;
    const v = levels.get(c.f);
    // (a roof's posts in the open air: render/surfaceplan.ts)
    if (!v || (plan.floors[c.f]?.open && c.size < 0.6)) continue;
    const cl: ColumnLook = v.role === 1 ? v.look.col : v.look.ccol ?? v.look.col, l = legAt(v, c.x, c.z);
    drawColumn({ fin: (f) => fin(f, v.color), stripe, B, seat: () => paint('seatBlue', 0x2a62a8, 0.35), cap: () => paint('capTile', 0x1d1b1a, 0.3, TEX.TILE) }, { ...cl, round: c.round, d: c.size, seat: cl.seat && c.round && v.role === 1 }, (x, z) => refOf(v, l, x, z), Math.atan2(l.dx, l.dz), c.x, c.z, c.y0, c.y1 - c.y0 + crownAt(v, c.x, c.z), cl.bands ? [v.color] : []);
  }

  // ---------------------------------------------------------------- platforms: doors, track, walls across it
  K.mark?.('platforms');
  const board = (line: number): BoardLine => {
    const l = def.lines.find((q) => q.n === line) ?? def.lines[0], L = LINES[line] ?? LINES[l.n], en = (n: string) => (n ? stationDef(n).en : '');
    return { color: L.color, badge: L.badge, no: l.no, name: def.name, sub: def.sub, en: def.en, hanja: def.hanja, prev: l.prev, prevEn: en(l.prev), next: l.next, nextEn: en(l.next) };
  };
  /** The doors' edges of a platform, a point every 5 m from the middle out (the trains stop with their doors at the same places, sim/boxline.ts), two car lengths of plain tunnel beyond either end; the platform on the left going along. And where the platform itself ends. */
  const edges = (p: Shape['platforms'][number]): { node: P2[]; ends: [P2, P2] }[] => {
    const F = frameOf(p), n = planModules(p.half, 0).n;
    return [0, 1].filter((i) => p.one === undefined || p.one === i).map((i) => {
      const e = (i === 0 ? 1 : -1) * p.edge, out: P2[] = [];
      for (let k = -6; k <= n + 6; k++) out.push(boxToWorld(F, e, doorLz(F, e, (k - n / 2) * 5)));
      const lo = boxToWorld(F, e, -p.half), hi = boxToWorld(F, e, p.half);
      return i === 0 === !p.side ? { node: out.reverse(), ends: [hi, lo] } : { node: out, ends: [lo, hi] };
    });
  };
  /** On each platform's floor, whether a board read with the back to the trains names the next stop on its left. */
  const outward = new Map<number, boolean>();
  for (const p of S.platforms) {
    if (late()) yield;
    const v = levels.get(p.floors[0]);
    if (!v) continue;
    const lk = v.look, y = p.y, top = y + v.clear, b = board(p.line), ax = Math.sin(p.yaw), az = Math.cos(p.yaw);
    for (const { node, ends } of edges(p)) {
      const n = node.length - 13;
      if (n < 1) continue;
      // (moved `d` towards the platform, mitred so that the pieces of a curve meet)
      const off = (d: number) => inset(node.map(([x, z]) => ({ x, z, y0: 0, y1: 0 })), false, d);
      const O = new Map<number, P2[]>(), at = (d: number, k: number) => (O.get(d) ?? O.set(d, off(d)).get(d)!)[k + 6];
      /** A bar along module k at `d` from the edge. */
      const bar = (BF: Builder, d: number, k: number, yy: number, w: number, h: number, scale = 1, short = 0) => { const a = at(d, k), c = at(d, k + 1); BF.box((a[0] + c[0]) / 2, yy, (a[1] + c[1]) / 2, Math.atan2(c[0] - a[0], c[1] - a[1]), w, h, Math.hypot(c[0] - a[0], c[1] - a[1]) - short, scale); };
      const e0 = node[6], e1 = node[n + 6], fw = (e1[0] - e0[0]) * ax + (e1[1] - e0[1]) * az > 0 ? 1 : -1, side = -fw;
      const dir = K.runs?.(p.line, side) ?? side, fwd = dir * (K.zNext?.(p.line) ?? 1) > 0, lum = new THREE.Color(lk.fascia).getHSL({ h: 0, s: 0, l: 0 }, THREE.SRGBColorSpace).l;
      const [to, toEn, from, fromEn] = fwd ? [b.next, b.nextEn, b.prev, b.prevEn] : [b.prev, b.prevEn, b.next, b.nextEn];
      // (a reader on the platform has the way of the run on his left)
      const HF = face(`head${p.line}|${side}`, () => headerFace(b, lk.fascia, lum > 0.62 ? '#1b1d1f' : '#fff', { to, toEn, from, fromEn }, dir * fw < 0), 0.03);
      const PF = face(`belt${p.line}|${side}`, () => beltFace((K.zNext?.(p.line) ?? 1) * fw < 0 ? b : { ...b, prev: b.next, prevEn: b.nextEn, next: b.prev, nextEn: b.prevEn }, false), 0.05);
      const sky = !!plan.floors[v.f]?.open;
      // (the railway's own doors in the open air: render/opendoors.ts)
      const rail: OpenDoors | null = sky && canopyOf(name, p.line)?.doors ? { frame: paint('raildoor', 0xbfc2c1, 0.35, TEX.ENAMEL, 0.6), sheet: dyn('raildoor|sheet', doorSheet), queue: dyn('raildoor|queue', queueSheet), things: dyn('raildoor|things', thingsSheet), head: bandB(lk.fascia), stripe: stripe(b.color), glass: B.glass, tactile: B.tactile } : null;
      const RF = rail && face(`railhead${p.line}|${side}`, () => railHead(b, { to, toEn, from, fromEn }, dir * fw < 0), 0.03);
      // (a platform in the open: slate frames, and glass one sees the dark of the tracks in)
      const air = !!plan.floors[v.f]?.open, post = air ? dyn('psdSlate', () => objTex(new THREE.MeshStandardMaterial({ color: 0x4b525b, roughness: 0.42, metalness: 0.45 }), { layer: TEX.ENAMEL, scale: 1.2 })) : B.steel;
      const pane = air ? dyn('psdOpen', () => new THREE.MeshStandardMaterial({ color: 0x2a3332, transparent: true, opacity: 0.4, roughness: 0.06, metalness: 0.35, depthWrite: false })) : lum < 0.4 ? dyn('psdDark', () => new THREE.MeshStandardMaterial({ color: 0x20282c, transparent: true, opacity: 0.68, roughness: 0.07, metalness: 0.3, depthWrite: false })) : B.glass;
      outward.set(v.f, (K.zNext?.(p.line) ?? 1) * fw < 0);
      for (let k = 0; k < n; k++) {
        if (late()) yield;
        const a = at(0, k), c = at(0, k + 1), L = Math.hypot(c[0] - a[0], c[1] - a[1]), dx = (c[0] - a[0]) / L, dz = (c[1] - a[1]) / L, yaw = Math.atan2(dx, dz), inYaw = Math.atan2(dz, -dx);
        const m = (s: number, d = 0): P2 => [(a[0] + c[0]) / 2 + dx * s + dz * d, (a[1] + c[1]) / 2 + dz * s - dx * d];
        if (rail) {
          openDoors(rail, k, y, m, at, yaw, inYaw);
          if (k % 2 === 1) plane(RF!, 2.72, 0.34, ...xyz(m(0, HEAD_FACE), y + HEAD_Y), inYaw);
          bar(B.slab, -0.15, k, y - 0.55, 0.3, 1.1);
          continue;
        }
        for (const e of [-1, 1]) {
          pane.box(...xyz(m(e * 1.67), y + 1.15), yaw, 0.03, 2.3, 1.54);
          post.box(...xyz(m(e * 0.9), y + 1.15), yaw, 0.08, 2.3, 0.05);
          // (the leaves' own stiles, and the rail along the foot of the fixed panes)
          if (air) { for (const q of [0.03, 0.85]) post.box(...xyz(m(e * q), y + 1.12), yaw, 0.045, 2.2, 0.045); post.box(...xyz(m(e * 1.67), y + 0.09), yaw, 0.07, 0.18, 1.54); post.box(...xyz(m(e * 0.44), y + 0.07), yaw, 0.045, 0.14, 0.84); }
          pane.box(...xyz(m(e * 0.44), y + 1.12), yaw, 0.035, 2.2, 0.84);
        }
        post.box(...xyz(a, y + 1.3), yaw, 0.12, 2.6, 0.12);
        // (one unbroken line: its pieces meet in the mitre)
        { const w = k * 5, Q = [at(0.4, k), at(0.7, k), at(0.7, k + 1), at(0.4, k + 1)]; B.tactile.quad(...([3, 2, 1, 0].map((i) => [Q[i][0], y + 0.008, Q[i][1]]) as [number[], number[], number[], number[]]), [0, (w + 5) / 0.6], [0.5, (w + 5) / 0.6], [0.5, w / 0.6], [0, w / 0.6], undefined, Array(4).fill([0, 1, 0])); }
        bar(bandB(lk.fascia), 0, k, y + 2.9, 0.2, 0.6);
        bar(post, 0, k, y + 2.45, 0.1, 0.3);
        if (lk.stripe) bar(stripe(b.color), 0, k, y + 2.64, 0.215, 0.05);
        if (k % 2 === 1) plane(HF, 4.8, 0.3, ...xyz(m(0, 0.104), y + 3.0), inYaw);
        if (lk.glow) { bar(B.lamp, 0.2, k, y + 3.3, 0.09, 0.05); bar(B.steel, 0.2, k, y + 3.255, 0.2, 0.03); }
        if (lk.upads && v.clear > 3.9 && k % 2) plane(adsB(), 1.5, 0.75, ...xyz(m(0, 0.1), y + 3.72), inYaw, adUv(k + 1));
        bar(B.slab, -0.15, k, y - 0.55, 0.3, 1.1);
        more.doors(k, y, inYaw, yaw, lum < 0.4, !!plan.floors[v.f]?.open, m);
        const chg = def.lines.map((q) => q.n).filter((q) => q !== p.line);
        if (air && k % 4 === 2) { const [x, z] = m(-1.67, 0.17); more.stick('led', x, y + 2.62, z, inYaw, 0.62); for (const u of [-0.12, 0, 0.12]) B.steel.box(...xyz(m(-1.05 + u, 0.17), y + 2.62), yaw, 0.02, 0.07, 0.07); }
        if (air && k % 5 === 3) { const [x, z] = m(1.67, 0.055); for (const e of [0, 1]) plane(adsB(), 1.42, 0.71, x, y + 0.86 + e * 0.73, z, inYaw, adUv(k + e * 3)); }
        if (!air && chg.length && k % 4 === 1) { const [x, z] = m(-1.67, 0.055); plane(face(`plat${p.line}t`, () => transferFace(chg.slice(0, 2).map((q) => mark(q, p.line)))), 1.5, 0.21, x, y + 2.12, z, inYaw); }
      }
      // (a platform in the open, render/surfaceplan.ts: its tracks are the railway's, over it is the sky)
      // the wall over the doors to the ceiling
      const over = Array.from({ length: n + 1 }, (_, k) => at(0.06, k)).map(([x, z]) => ({ x, z, y0: y + 3.2, y1: top }));
      if (top > y + 3.25 && !sky) {
        clad(fin(lk.upper, v.color), over, false, y, v);
        for (let k = 0; k < n; k++) bar(B.slab, 0, k, (y + 3.2 + top) / 2, 0.1, top - y - 3.2);
      }
      // (the ceiling's edge goes on behind them, and the floor's: they end on the platform's curve, the doors are straight)
if (!sky) for (let k = 0; k < n; k++) { const Q = [at(-0.05, k), at(0.9, k), at(0.9, k + 1), at(-0.05, k + 1)]; lay(ceilB(v.ceil), Q, false, () => top + 0.006, (p) => { const l = legAt(v, p[0], p[1]) ?? v.legs[0]; return [0.5 + across(l, p[0], p[1]) / T, along(l, p[0], p[1]) / T]; }, null); }
      if (!sky) for (let k = 0; k < n; k++) { const Q = [at(-0.05, k), at(0.9, k), at(0.9, k + 1), at(-0.05, k + 1)]; lay(ceilB(v.ceil), Q, false, () => top + 0.006, (p) => { const l = legAt(v, p[0], p[1]) ?? v.legs[0]; return [0.5 + across(l, p[0], p[1]) / T, along(l, p[0], p[1]) / T]; }, null); }
      for (let k = 0; k < n; k++) { const l = legAt(v, ...at(0.3, k)) ?? v.legs[0]; lay(floorB(v.floor, v.ceil), [at(0, k), at(0.9, k), at(0.9, k + 1), at(0, k + 1)], true, () => y - 0.004, (p) => [across(l, p[0], p[1]) / T, along(l, p[0], p[1]) / T], (p) => refOf(v, l, p[0], p[1])); }
      // (the ends of the edge the modules do not fill: plain metal)
      if (Math.hypot(ends[0][0] - node[6][0], ends[0][1] - node[6][1]) > 0.05) for (const [q, r] of [[ends[0], at(0, 0)], [at(0, n), ends[1]]]) B.steel.box((q[0] + r[0]) / 2, y + 1.6, (q[1] + r[1]) / 2, Math.atan2(r[0] - q[0], r[1] - q[1]), 0.12, 3.2, Math.hypot(r[0] - q[0], r[1] - q[1]) + 0.05, 0.7);
      if (sky) continue;
      // (`across2`: another platform stands over the tracks)
      // track bed, rails and sleepers; the tunnel wall across it wears the platform's cladding
      const across2 = p.side && p.one === undefined, bw = across2 ? p.edge : 5.5;
      // (beyond the ends it goes on for two cars, or to where another floor of the station lies across it)
      const meets = (k: number) => { const a = at(-bw / 2, k), c = at(-bw / 2, k + 1); return [0.1, 0.5, 0.9].some((t) => [-0.35, 0, 0.35].some((e) => { const x = a[0] + (c[0] - a[0]) * t + dirx(k) * e * bw, z = a[1] + (c[1] - a[1]) * t + dirz(k) * e * bw; for (const l of levels.values()) if (!p.floors.includes(l.f) && l.at(x, z) < top + 0.2 && l.at(x, z) + l.clear > y - 1.2 && inside(l, x, z)) return true; return false; })); };
      const dirx = (k: number) => { const a = at(-bw / 2, k), c = at(-bw / 2, k + 1); return (c[1] - a[1]) / Math.hypot(c[0] - a[0], c[1] - a[1]); }, dirz = (k: number) => { const a = at(-bw / 2, k), c = at(-bw / 2, k + 1); return -(c[0] - a[0]) / Math.hypot(c[0] - a[0], c[1] - a[1]); };
      // (the tunnel's walls end at its ceiling: another floor may lie close over it)
      const wy0 = y - 1.2, wh = Math.min(y + 4.4, top + 0.1) - wy0;
      let k0 = -6, k1 = n + 6;
      for (let k = -1; k >= -6; k--) if (meets(k)) { k0 = k + 1; break; }
      for (let k = n; k < n + 6; k++) if (meets(k)) { k1 = k; break; }
      for (let k = k0; k < k1; k++) {
        if (late()) yield;
        bar(B.bed, -bw / 2, k, y - 1.15, bw, 0.1, 3);
        for (const r of [-0.7175, 0.7175]) bar(B.rail, -1.85 + r, k, y - 0.98, 0.07, 0.15);
        const a = at(-1.85, k), c = at(-1.85, k + 1), yaw = Math.atan2(c[0] - a[0], c[1] - a[1]);
        for (let q = 0; q < 8; q++) B.bed.box(a[0] + ((c[0] - a[0]) * (q + 0.5)) / 8, y - 1.07, a[1] + ((c[1] - a[1]) * (q + 0.5)) / 8, yaw, 2.4, 0.08, 0.24, 3);
        bar(B.tunnel, -bw / 2 - 0.02, k, top + 0.05, bw - 0.04, 0.1, 3);
        if (!across2) bar(B.tunnel, -5.6, k, wy0 + wh / 2, 0.3, wh, 3);
        if (k < 0 || k >= n) bar(B.tunnel, -0.15, k, wy0 + wh / 2, 0.3, wh, 3);
        if (!across2 && k >= 0 && k < n) {
          if (lk.belt && lk.belt !== 'capsule') bar(stripe(b.color), -5.42, k, y + BELT_Y, 0.036, BELT_H);
          if (k % 4 === 2) { const e = at(-5.39, k), f = at(-5.39, k + 1); plane(PF, 2.1, 0.62, (e[0] + f[0]) / 2, y + BELT_Y, (e[1] + f[1]) / 2, Math.atan2(f[1] - e[1], -(f[0] - e[0])), [0, 0.25, 1, 1]); }
        }
      }
      if (!across2) clad(fin(lk.pwall ?? lk.wall, v.color), Array.from({ length: n + 1 }, (_, k) => at(-5.43, k)).map(([x, z]) => ({ x, z, y0: y - 1.1, y1: top })), false, y, null);
      for (const k of [k0, k1]) { const q = at(-bw / 2, k), r = at(-bw / 2, k === k0 ? k + 1 : k - 1); B.void.box(q[0], wy0 + wh / 2, q[1], Math.atan2(r[0] - q[0], r[1] - q[1]), bw + 0.1, wh, 0.1); }
    }
    // name plates on the columns
    for (const q of S.columns) if (p.floors.includes(q.f)) for (const e of [-1, 1]) {
      const yaw = p.yaw + (e * Math.PI) / 2, r = q.size / 2 + 0.03;
      const x = q.x + Math.sin(yaw) * r, z = q.z + Math.cos(yaw) * r;
      if (q.round) B.steel.box(x - Math.sin(yaw) * 0.03, y + 1.95, z - Math.cos(yaw) * 0.03, yaw, 0.44, 0.62, 0.05);
      plane(face(`col${p.line}`, () => columnFace(b, lk.board, lk.frame ?? b.color), 0.05), 0.42, 0.59, x, y + 1.95, z, yaw);
    }
  }

  // ---------------------------------------------------------------- the ways people walk, kept clear
  K.mark?.('ways');
  const ends = new Map<number, P2[]>(), addEnd = (x: number, y: number, z: number) => { const v = levelAt(x, y, z); if (v) (ends.get(v.f) ?? ends.set(v.f, []).get(v.f)!).push([x, z]); };
  const byStair = new Map<number, ShapeFlight[]>();
  for (const q of S.flights) (byStair.get(q.stair) ?? byStair.set(q.stair, []).get(q.stair)!).push(q);
  /** Where each stair is stepped on and off: place, floor height, the way away from it, width. */
  const mouths: { x: number; y: number; z: number; dx: number; dz: number; w: number; stair: number; top: boolean; strips: [number, number, number][] }[] = [];
  for (const [no, L] of byStair) {
    L.sort((p, q) => p.piece - q.piece);
    const [p, q] = [L[0], L[L.length - 1]];
    for (const [f, e, o, top] of [[p, p.a, p.b, false], [q, q.b, q.a, true]] as const) {
      const n = Math.hypot(e[0] - o[0], e[2] - o[2]) || 1, dx = (e[0] - o[0]) / n, dz = (e[2] - o[2]) / n;
      mouths.push({ x: e[0], y: e[1], z: e[2], dx, dz, w: f.w, stair: no, top, strips: f.strips });
      addEnd(e[0] + dx * 1.2, e[1], e[2] + dz * 1.2);
    }
  }
  for (const g of S.gates) { const m: P2 = [(g.a[0] + g.b[0]) / 2, (g.a[1] + g.b[1]) / 2], L = Math.hypot(g.b[0] - g.a[0], g.b[1] - g.a[1]) || 1, n: P2 = [(g.b[1] - g.a[1]) / L, -(g.b[0] - g.a[0]) / L]; for (const e of [-1.4, 1.4]) addEnd(m[0] + n[0] * e, g.y, m[1] + n[1] * e); }
  for (const w of S.walls) if (w.kind === 1) { const v = levels.get(w.f), P = w.pts, a = P[0], b = P[P.length - 1]; if (v) { const L = Math.hypot(b.x - a.x, b.z - a.z) || 1, x = (a.x + b.x) / 2 + (b.z - a.z) / L, z = (a.z + b.z) / 2 - (b.x - a.x) / L; addEnd(x, v.at(x, z), z); } }
  const seen = (v: Lvl, a: P2, b: P2) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(L / 0.7); for (let k = 1; k < n; k++) if (!inside(v, a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n)) return false; return true; };
  const gateCross = (v: Lvl, a: P2, b: P2) => S.gates.some((g) => { if (Math.abs(g.y - v.y) > 0.3) return false; const s = (p: P2) => (g.b[0] - g.a[0]) * (p[1] - g.a[1]) - (g.b[1] - g.a[1]) * (p[0] - g.a[0]), t = (p: P2) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]); return s(a) * s(b) < 0 && t(g.a) * t(g.b) < 0; });
  /** Clear ways: every end to those it sees. */
  const ways: { f: number; a: P2; b: P2 }[] = [];
  for (const [f, L] of ends) {
    const v = levels.get(f)!;
    for (let i = 0; i < L.length; i++) for (let k = i + 1; k < L.length; k++) {
      if (late()) yield;
      if (seen(v, L[i], L[k]) && !gateCross(v, L[i], L[k])) ways.push({ f, a: L[i], b: L[k] });
    }
  }
  const taken: [number, number, number, number][] = S.columns.map((c) => [c.f, c.x, c.z, c.size * 0.7]);
  /** Room for something of radius r at a place on a floor, out of the ways. */
  const free = (v: Lvl, x: number, z: number, r: number, way = 0.9) => {
    for (let k = 0; k < 8; k++) if (!inside(v, x + Math.cos(k * 0.785) * r * 0.9, z + Math.sin(k * 0.785) * r * 0.9)) return false;
    if (taken.some((t) => t[0] === v.f && Math.hypot(t[1] - x, t[2] - z) < r + t[3])) return false;
    if (mouths.some((m) => Math.abs(m.y - v.at(m.x + m.dx * 0.6, m.z + m.dz * 0.6)) < 0.3 && Math.hypot(m.x + m.dx - x, m.z + m.dz - z) < m.w / 2 + r + 1)) return false;
    return !ways.some((w) => w.f === v.f && segDist(x, z, w.a, w.b) < way + r * 0.6);
  };

  // guidance blocks: from each end along the hall, then across it, joined into the nearest way
  const strips: { a: P2; b: P2; f: number }[] = [];
  const guide = (v: Lvl, a: P2, b: P2) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (L < 0.35) return;
    const dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L, n = Math.max(1, Math.round(L / 6)), h = 0.15;
    for (let k = 0; k < n; k++) {
      const s0 = (L * k) / n, s1 = (L * (k + 1)) / n, p = (u: number, s: number) => [a[0] + dx * s + dz * u, v.at(a[0] + dx * s, a[1] + dz * s) + 0.008, a[1] + dz * s - dx * u];
      guideB().quad(p(-h, s1), p(h, s1), p(h, s0), p(-h, s0), [0, s1 / 0.6], [0.5, s1 / 0.6], [0.5, s0 / 0.6], [0, s0 / 0.6]);
    }
  };
  for (const [f, L] of ends) {
    const v = levels.get(f)!;
    if (v.role === 1) continue;
    const done: P2[] = [];
    for (const e of L) {
      if (late()) yield;
      // the nearest end already joined that can be reached by two straight pieces along the hall's directions
      let best: P2[] | null = null, bd = 1e9;
      const l = legAt(v, e[0], e[1]);
      for (const q of done) {
        const w = along(l, q[0], q[1]) - along(l, e[0], e[1]), m1: P2 = [e[0] + l.dx * w, e[1] + l.dz * w], m2: P2 = [q[0] - l.dx * w, q[1] - l.dz * w];
        const d = Math.abs(w) + Math.hypot(q[0] - m1[0], q[1] - m1[1]);
        if (d >= bd) continue;
        for (const m of [m1, m2]) if (inside(v, m[0], m[1]) && seen(v, e, m) && seen(v, m, q) && !gateCross(v, e, m) && !gateCross(v, m, q) && ![[e, m], [m, q]].some(([a, b]) => S.columns.some((c) => c.f === f && segDist(c.x, c.z, a, b) < c.size / 2 + 0.2))) { best = [e, m, q]; bd = d; break; }
      }
      done.push(e);
      if (!best) continue;
      for (let i = 1; i < 3; i++) if (Math.hypot(best[i][0] - best[i - 1][0], best[i][1] - best[i - 1][1]) > 0.3 && !strips.some((s) => s.f === f && segDist(best![i - 1][0], best![i - 1][1], s.a, s.b) < 0.05 && segDist(best![i][0], best![i][1], s.a, s.b) < 0.05)) { strips.push({ f, a: best[i - 1], b: best[i] }); guide(v, best[i - 1], best[i]); }
      B.tactile.box(best[1][0], v.at(best[1][0], best[1][1]) + 0.005, best[1][1], Math.atan2(l.dx, l.dz), 0.6, 0.012, 0.6, 0.6);
    }
  }
  // warning blocks before every stair
  for (const m of mouths) {
    const v = levelAt(m.x + m.dx * 0.6, m.y, m.z + m.dz * 0.6);
    if (!v) continue;
    const sg = m.top ? 1 : -1;
    for (const [u0, u1, k] of m.strips) {
      if (k !== 1 && k !== 16) continue;
      // (u is to the right going up: at the foot the way away from the stair turns it round)
      const um = (u0 + u1) / 2, ux = -m.dz * sg, uz = m.dx * sg;
      B.tactile.box(m.x + ux * um + m.dx * 0.6, m.y + 0.006, m.z + uz * um + m.dz * 0.6, Math.atan2(m.dx, m.dz), u1 - u0 - 0.1, 0.012, 0.6, 0.6);
    }
  }

  // ---------------------------------------------------------------- hanging boards
  K.mark?.('boards');
  const hang = (key: string, make: () => THREE.Texture, w: number, h: number, x: number, z: number, yaw: number, v: Lvl, two?: { key: string; make: () => THREE.Texture }) => {
    const fy = v.at(x, z), y = fy + Math.min(2.62 + h / 2, v.clear - h / 2 - 0.08), top = fy + v.clear + crownAt(v, x, z), s = Math.sin(yaw), c = Math.cos(yaw);
    B.dark.box(x, y, z, yaw, w + 0.06, h + 0.06, 0.14);
    plane(face(key, make, 0.55), w, h, x + s * 0.074, y, z + c * 0.074, yaw);
    if (two) plane(face(two.key, two.make, 0.55), w, h, x - s * 0.074, y, z - c * 0.074, yaw + Math.PI);
    for (const e of [-1, 1]) B.steel.box(x + c * e * w * 0.36, (y + h / 2 + top) / 2, z - s * e * w * 0.36, yaw, 0.03, Math.max(0.02, top - y - h / 2), 0.03);
  };
  const lines = [...new Set([...levels.values()].filter((v) => v.role !== 2).map((v) => v.line))];
  // (a floor without a way to the street of its own names every exit of the station)
  const exitNos = (v: Lvl) => {
    const all = S.exits.filter((e) => e.no > 0), own = all.filter((e) => Math.abs(e.foot[1] - v.y) < 0.5 && levelAt(e.foot[0], e.foot[1], e.foot[2]));
    return [...new Set((own.length ? own : all).map((e) => e.no))].sort((a, b) => a - b);
  };
  for (const m of mouths) {
    if (late()) yield;
    const v = levelAt(m.x + m.dx * 0.6, m.y, m.z + m.dz * 0.6);
    if (!v) continue;
    const yaw = Math.atan2(m.dx, m.dz);
    if (m.stair >= 1000 && !m.top) {
      const e = S.exits.reduce((p, q) => (Math.hypot(q.foot[0] - m.x, q.foot[2] - m.z) < Math.hypot(p.foot[0] - m.x, p.foot[2] - m.z) ? q : p), S.exits[0]);
      if (e) hang(`exit${e.no}`, () => exitFace(e.no), 1.2, 0.6, m.x + m.dx * 0.5, m.z + m.dz * 0.5, yaw, v);
    } else if (m.stair < 1000 && v.role !== 1 && m.top) {
      const L = LINES[v.line];
      hang(`way${v.line}f${v.f}`, () => wayFace([[L.color, L.badge]], L.ends.join('\n'), exitNos(v)), 3.2, 0.45, m.x + m.dx * 1.6, m.z + m.dz * 1.6, yaw, v, { key: `out${v.f}`, make: () => outFace(exitNos(v)) });
    }
  }
  for (const g of S.gates) {
    const v = levelAt((g.a[0] + g.b[0]) / 2, g.y, (g.a[1] + g.b[1]) / 2) ?? levelAt(g.into[0], g.y, g.into[1]);
    if (!v) continue;
    const mx = (g.a[0] + g.b[0]) / 2, mz = (g.a[1] + g.b[1]) / 2, L = Math.hypot(g.b[0] - g.a[0], g.b[1] - g.a[1]);
    let yaw = Math.atan2(g.b[1] - g.a[1], -(g.b[0] - g.a[0]));
    if (Math.sin(yaw) * (g.into[0] - mx) + Math.cos(yaw) * (g.into[1] - mz) > 0) yaw += Math.PI; // faces those who come in
    const J = LINES[g.line] ?? LINES[v.line], w = Math.min(3.2, L - 0.4);
    hang(`way${g.line}f${v.f}`, () => wayFace([[J.color, J.badge]], J.ends.join('\n'), exitNos(v)), w, (w * 0.45) / 3.2, mx, mz, yaw, v, { key: `out${v.f}`, make: () => outFace(exitNos(v)) });
    // the glowing beam over the line of gates
    B.steel.box(mx, g.y + 2.5, mz, yaw, L - 0.1, 0.09, 0.12, 0.7);
    B.lamp.box(mx, g.y + 2.448, mz, yaw, L - 0.3, 0.015, 0.05);
  }
  // over the openings to another line's floors, and where a passage begins
  for (const w of S.walls) if (w.kind === 1) {
    const v = levels.get(w.f), P = w.pts, a = P[0], b = P[P.length - 1], L = Math.hypot(b.x - a.x, b.z - a.z);
    if (!v || L < 1.6) continue;
    const n: P2 = [(b.z - a.z) / L, -(b.x - a.x) / L], x = (a.x + b.x) / 2, z = (a.z + b.z) / 2;
    const beyond = levelAt(x - n[0] * 0.5, v.at(x, z), z - n[1] * 0.5), to = (beyond?.lines ?? (beyond ? [beyond.line] : [])).filter((l) => l !== v.line);
    if (!to.length || v.role === 2) continue;
    const ls = to.map((l) => mark(l, v.line));
    hang(`to${to.join('-')}`, () => transferFace(ls), 3.2, 0.45, x + n[0] * 0.7, z + n[1] * 0.7, Math.atan2(n[0], n[1]), v);
  }

  // along the walk: in a passage every 24 m which line lies ahead, in a long hall the exit one walks to
  for (const v of levels.values()) if (v.pass && v.lines) for (const l of v.legs) for (let k = 1, c = Math.floor((2 * l.L) / 24); k <= c; k++) {
    const w = -l.L + (2 * l.L * k) / (c + 1), x = l.ox + l.dx * w, z = l.oz + l.dz * w;
    if (!inside(v, x, z)) continue;
    // (who walks along the leg reads the side that faces back)
    const to = (n: number) => transferFace([mark(v.lines![n], v.lines![1 - n])]);
    hang(`on${v.lines[1]}`, () => to(1), 3.2, 0.45, x, z, Math.atan2(-l.dx, -l.dz), v, { key: `on${v.lines[0]}`, make: () => to(0) });
  }
  for (const m of mouths) if (m.stair >= 1000 && !m.top) {
    const v = levelAt(m.x + m.dx * 0.6, m.y, m.z + m.dz * 0.6), e = S.exits.reduce((p, q) => (Math.hypot(q.foot[0] - m.x, q.foot[2] - m.z) < Math.hypot(p.foot[0] - m.x, p.foot[2] - m.z) ? q : p), S.exits[0]);
    if (!v || v.role === 1 || !e) continue;
    let far: P2 | null = null, D = 22;
    for (const w of ways) if (w.f === v.f) for (const [p, q] of [[w.a, w.b], [w.b, w.a]]) if (Math.hypot(p[0] - m.x, p[1] - m.z) < 1.6) { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d > D && d < 90) { D = d; far = q; } }
    if (!far) continue;
    const dx = (far[0] - m.x) / D, dz = (far[1] - m.z) / D;
    for (let t = 13; t < D - 8; t += 18) hang(`exit${e.no}`, () => exitFace(e.no), 1.2, 0.6, m.x + dx * t, m.z + dz * t, Math.atan2(dx, dz), v);
  }

  // down the platforms: the way out and the change overhead
  for (const p of S.platforms) {
    const v0 = levels.get(p.floors[0]), other = def.lines.map((l) => l.n).filter((n) => n !== p.line);
    if (!v0) continue;
    const c = Math.cos(p.yaw), s = Math.sin(p.yaw);
    // (over an island's middle, or over each side platform)
    for (const u of p.side ? [p.edge + 2.4, -p.edge - 2.4] : [0]) for (let w = -p.half + 14, i = 0; w < p.half - 10; w += 26, i++) {
      if (late()) yield;
      const x = p.cx + c * u + s * w, z = p.cz - s * u + c * w, v = levelAt(x, v0.at(x, z), z);
      if (!v || v.role !== 1 || v.clear < 2.9 || S.columns.some((k) => k.f === v.f && Math.hypot(k.x - x, k.z - z) < k.size / 2 + 1.8)) continue;
      const out1 = () => outFace(exitNos(v)), L = other.slice(0, 2), change = () => transferFace(L.map((l) => mark(l, v.line)));
      if (i % 2 && L.length) hang(`plat${v.line}t`, change, 3.2, 0.45, x, z, p.yaw, v, { key: `plat${v.line}t`, make: change });
      else hang(`out${v.f}`, out1, 2.6, 0.45, x, z, p.yaw, v, { key: `out${v.f}`, make: out1 });
      if (!plan.floors[v.f]?.open) more.dome(x + s * 1.1, v.at(x, z) + v.clear + crownAt(v, x, z), z + c * 1.1, Math.max(0, Math.min(0.5, v.clear - 2.7)));
    }
  }
  // the columns: way signs wrapped round them, escape lamps low, extinguishers, loudspeakers and cameras
  K.mark?.('columns dressed');
  { let i = 0;
    for (const q of S.columns) {
      const v = levels.get(q.f);
      if (!v || v.pass || plan.floors[q.f]?.open || q.size < 0.4) continue;
      if (late()) yield;
      const n = i++, l = v.legs.length ? legAt(v, q.x, q.z) : null, yaw0 = l ? Math.atan2(l.dx, l.dz) : 0, y = v.at(q.x, q.z), r = q.size / 2, other = def.lines.map((k) => k.n).filter((k) => k !== v.line), big = q.size >= 0.8;
      const at = (yaw: number, d: number): P2 => [q.x + Math.sin(yaw) * (r + d), q.z + Math.cos(yaw) * (r + d)];
      for (const e of [0, 1]) {
        const yaw = yaw0 + e * Math.PI, side = yaw + Math.PI / 2;
        if (big && n % 2 === 0) {
          const L = other.length ? mark(other[(n >> 1) % other.length], v.line) : null;
          const k = L && n % 4 === 0 ? face(`pillar${L.badge}`, () => pillarFace(L, []), 0.18) : face(`pillarx${v.f}`, () => pillarFace(null, exitNos(v)), 0.18);
          more.wrap(k, q.x, y + 1.55, q.z, r, 1.9, Math.min(2.2, 1.52 / r), yaw, q.round);
        } else if (big && n % 4 === 1) { const [x, z] = at(yaw, q.round ? 0.05 : 0.02); more.stick(e ? 'notice' : 'evac', x, y + 1.5, z, yaw, e ? 1 : 0.8); }
        if (n % 2) { const [x, z] = at(yaw, 0.05); B.steel.box(x - Math.sin(yaw) * 0.03, y + 0.42, z - Math.cos(yaw) * 0.03, yaw, 0.28, 0.28, 0.06); more.stick('escape', x + Math.sin(yaw) * 0.004, y + 0.42, z + Math.cos(yaw) * 0.004, yaw); }
        const hi = y + Math.min(3.1, v.clear - 0.45);
        if (v.clear > 2.8) (n + e) % 2 ? more.speaker(...xyz(at(side, 0), hi), side) : n % 3 === 0 && more.camera(...xyz(at(side, 0), hi), side);
        if (n % 3 === 2 && e) { const [x, z] = at(side, 0.14); more.extinguisher(x, y, z, side); const [sx, sz] = at(side, 0.03); more.stick('extinguisher', sx, y + 1.05, sz, side); }
      }
    }
  }
  // set in the ceilings
  K.mark?.('ceilings dressed');
  for (const cl of S.ceils) {
    const v = levels.get(cl.f);
    if (!v || v.ceil === 'open' || (cl.form && cl.rise > 0) || plan.surface?.great) continue;
    const t = cl.tris, under1 = (x: number, z: number) => { for (let i = 0; i + 5 < t.length; i += 6) if (inRing([[t[i], t[i + 1]], [t[i + 2], t[i + 3]], [t[i + 4], t[i + 5]]], x, z)) return true; return false; };
    for (const l of v.legs) {
      const yaw = Math.atan2(l.dx, l.dz);
      let i = 0;
      // (between the rows of lamps, which run every T metres)
      for (let w = -l.L + 1.8; w < l.L - 0.5; w += 3.6) for (let u = -T * Math.floor((l.W + T / 2) / T) + T / 2; u < l.W - 0.5; u += T) {
        if (late()) yield;
        const m = i++, W = w + ((m * 7) % 5) * 0.3, x = l.ox + l.dz * u + l.dx * W, z = l.oz - l.dx * u + l.dz * W;
        if (m % 2 && l.W > 4) continue;
        if (legAt(v, x, z) !== l || !under1(x, z)) continue;
        more.over(m >> (l.W > 4 ? 1 : 0), x, cl.y + v.at(x, z) - v.y, z, yaw);
      }
    }
  }

  // ---------------------------------------------------------------- rooms and shops
  K.mark?.('rooms');
  const doorSide = (r: Shape['rooms'][number]) => { let k = 0, bd = 1e9; for (let i = 0; i < r.poly.length; i++) { const d = segDist(r.door[0], r.door[1], r.poly[i], r.poly[(i + 1) % r.poly.length]); if (d < bd) { bd = d; k = i; } } return k; };
  const frontOf = (r: Shape['rooms'][number]) => { const k = doorSide(r), a = r.poly[k], b = r.poly[(k + 1) % r.poly.length]; return Math.hypot(b[0] - a[0], b[1] - a[1]); };
  // Shops only where the map shows them. Of the offices the one nearest each line of gates is the
  // information desk, the others are doors.
  const lease = stationShops(def.name), front = S.rooms.reduce((q, r) => q + (r.kind === 3 ? frontOf(r) : 0), 0), desks = new Set<Shape['rooms'][number]>();
  let units = 0;
  const gates = S.gates.map((g) => { const x = (g.a[0] + g.b[0]) / 2, z = (g.a[1] + g.b[1]) / 2; return { x, z, f: levelAt(x, g.y, z)?.f }; });
  for (const g of gates) {
    let best: Shape['rooms'][number] | null = null, bd = 30;
    for (const r of S.rooms) if (r.kind === 2 && r.f === g.f && frontOf(r) > 2.4) { const d = Math.hypot(r.door[0] - g.x, r.door[1] - g.z); if (d < bd) { bd = d; best = r; } }
    if (best) desks.add(best);
  }
  const told = plan.rooms?.filter((q) => q.desk);
  if (told?.length || plan.shops_done) { desks.clear(); for (const r of S.rooms) if (told?.some((q) => Math.hypot(q.door[0] - r.door[0], q.door[1] - r.door[1]) < 0.05)) desks.add(r); }
  for (const r of S.rooms) {
    if (late()) yield;
    const v = levels.get(r.f);
    if (!v) continue;
    // the side with the door
    let k = 0, bd = 1e9;
    for (let i = 0; i < r.poly.length; i++) { const d = segDist(r.door[0], r.door[1], r.poly[i], r.poly[(i + 1) % r.poly.length]); if (d < bd) { bd = d; k = i; } }
    const a = r.poly[k], b = r.poly[(k + 1) % r.poly.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), t: P2 = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], sg = area2(r.poly) > 0 ? 1 : -1, n: P2 = [t[1] * sg, -t[0] * sg];
    const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, yaw = Math.atan2(n[0], n[1]);
    let depth = 0;
    for (const p of r.poly) depth = Math.max(depth, -((p[0] - mx) * n[0] + (p[1] - mz) * n[1]));
    const seed = Math.abs(Math.round(mx * 3 + mz * 7));
    const shop = (trade: Shop['trade'], nm: string, sub: string, x: number, z: number, w: number, d: number) => out.shops.push({ hall: 0, trade, name: nm, sub, x, z, y: v.at(mx, mz), nx: -n[0], nz: -n[1], yaw: Math.atan2(-n[0], -n[1]), w, d, clear: r.clear || v.clear });
    if (r.kind === 3) {
      // (a row drawn as one room: as many units as the plan says or the lease register has for that length, else 7 m each)
      const own = plan.rooms?.find((q) => q.kind === 'shop' && Math.hypot(q.door[0] - r.door[0], q.door[1] - r.door[1]) < 0.05);
      const each = lease.length && front / lease.length >= 3.5 && front / lease.length <= 12 ? front / lease.length : 7, n1 = own?.units ?? (plan.shops_done ? 1 : Math.max(1, Math.round(L / each))), w = L / n1;
      for (let i = 0; i < n1; i++) {
        // (what it sells: from the plan, else from the register; else a shop of small goods)
        const [tr, re] = own?.trade ? TRADES[own.trade] ?? ['misc'] : [lease.length && !plan.shops_done ? lease[units % lease.length][1] : 'misc'], N = re ? NAMES[tr].filter((q) => re.test(q[0] + q[1])) : NAMES[tr], [nm, sub] = (N.length ? N : NAMES[tr])[(seed + i * 3) % (N.length || NAMES[tr].length)], u = (i + 0.5) * w - L / 2;
        units++;
        shop(tr, nm, sub, mx + t[0] * u, mz + t[1] * u, w, Math.min(depth, 5));
      }
    } else if (desks.has(r)) shop('office', '고객안내센터', '', mx, mz, Math.min(L, 6), 0);
    else {
      // a doorway set back in the wall: dark beyond, a steel frame, the sign over it
      const w = r.kind === 1 ? 1.3 : 1.0, dx = r.door[0], dz = r.door[1], ox = n[0] * 0.012, oz = n[1] * 0.012;
      const fy = v.at(dx + n[0] * 0.3, dz + n[1] * 0.3), spots = r.kind === 1 && L > 4 ? [-1.1, 1.1] : [0];
      for (const u of spots) {
        const x = dx + t[0] * u, z = dz + t[1] * u;
        if (r.kind === 1) paint('doorway', 0x6f7472, 0.6, TEX.TILE).box(x + ox, fy + 1.06, z + oz, yaw, w, 2.12, 0.02);
        else B.steel.box(x + ox, fy + 1.06, z + oz, yaw, w, 2.12, 0.04, 0.7);
        for (const e of [-1, 1]) B.steel.box(x + t[0] * e * (w / 2 + 0.04) + n[0] * 0.03, fy + 1.09, z + t[1] * e * (w / 2 + 0.04) + n[1] * 0.03, yaw, 0.08, 2.18, 0.08);
        B.steel.box(x + n[0] * 0.03, fy + 2.16, z + n[1] * 0.03, yaw, w + 0.16, 0.08, 0.08);
      }
      if (r.kind === 1) plane(face('toilet', toiletFace, 0.5), 1.8, 0.45, dx + n[0] * 0.04, fy + 2.48, dz + n[1] * 0.04, yaw);
    }
  }

  // ---------------------------------------------------------------- along the walls and on the floors
  K.mark?.('fittings');
  // the machines the plan names, nothing else
  for (const q of plan.stands ?? []) {
    const f = plan.floors.find((k) => k.id === q.floor), v = [...levels.values()].find((l) => f && Math.abs(l.y - (f as unknown as { y: number }).y) < 0.3 && inside(l, q.at[0] + Math.sin(q.yaw) * 0.5, q.at[1] + Math.cos(q.yaw) * 0.5));
    if (!v) continue;
    const [nx, nz] = [Math.sin(q.yaw), Math.cos(q.yaw)], [x, z] = q.at, y = v.at(x + nx * 0.5, z + nz * 0.5);
    taken.push([v.f, x + nx * 0.5, z + nz * 0.5, q.what === 'locker' ? 1.7 : 1.1]);
    if (q.what === 'vending' || q.what === 'locker') { out.shops.push({ hall: 0, trade: q.what, name: q.what === 'locker' ? '물품보관함' : '', sub: '', x, z, y, nx: -nx, nz: -nz, yaw: Math.atan2(-nx, -nz), w: q.what === 'locker' ? 3.4 : 2.3, d: 0, clear: v.clear }); continue; }
    const w = q.what === 'atm' ? 0.75 : 1.5, h = q.what === 'atm' ? 1.7 : 2, d = q.what === 'atm' ? 0.7 : 0.8;
    B.steel.box(x + (nx * d) / 2, y + h / 2, z + (nz * d) / 2, q.yaw, w, h, d, 0.7);
    B.dark.box(x + nx * d, y + h * 0.7, z + nz * d, q.yaw, w * 0.7, h * 0.24, 0.02);
    B.lamp.box(x + nx * d, y + h - 0.1, z + nz * d, q.yaw, w * 0.8, 0.12, 0.02);
  }
  let ad = 3;
  const nth = new Map<number, number>(), count = new Map<string, number>();
  // in the open the core has no wall (aloftplan.ts draws it round the platform): the stretches of it,
  // off the doors' edge and the arms, not where another floor goes on nor at a way out
  for (const p of S.platforms) for (const id of p.floors) {
    const v = levels.get(id), f = plan.floors[id];
    if (!v || !f?.open) continue;
    const R = f.outline as P2[], over = (q: P2) => Math.abs((q[0] - p.cx) * Math.cos(p.yaw) - (q[1] - p.cz) * Math.sin(p.yaw));
    // (an arm lies further out than the longest wall)
    const wide = R.map((a, i) => { const b = R[(i + 1) % R.length], o = (over(a) + over(b)) / 2; return [o < p.edge + 0.6 ? 0 : Math.hypot(b[0] - a[0], b[1] - a[1]), o]; }).sort((a, b) => b[0] - a[0])[0][1] + 1.5;
    for (let i = 0; i < R.length; i++) {
      const a = R[i], b = R[(i + 1) % R.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (len < 2.2 || (over(a) + over(b)) / 2 < p.edge + 0.6 || Math.max(over(a), over(b)) > wide) continue;
      const d: P2 = [(b[0] - a[0]) / len, (b[1] - a[1]) / len], e: P2 = [d[1], -d[0]], m: P2 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], n: P2 = inside(v, m[0] + e[0] * 0.3, m[1] + e[1] * 0.3) ? e : [-e[0], -e[1]];
      const at = (t: number, o: number): P2 => [a[0] + d[0] * t + n[0] * o, a[1] + d[1] * t + n[1] * o];
      let from = -1;
      for (let t = 0.25; t < len + 0.5; t += 0.5) {
        const q = at(t, 0), o = at(t, -0.3);
        const free = t < len && ![...levels.values()].some((l) => l !== v && Math.abs(l.y - v.y) < 0.3 && inside(l, ...o)) && !mouths.some((k) => Math.abs(k.y - v.y) < 0.4 && Math.hypot(k.x - q[0], k.z - q[1]) < k.w / 2 + 0.6);
        if (free && from < 0) from = t - 0.25;
        if (!free && from >= 0) { const to = Math.min(len, t - 0.25); if (to - from > 2.2) stretches.push({ v, a: at(from, 0), b: at(to, 0), n, len: to - from, used: [] }); from = -1; }
      }
    }
  }
  /** Whether something `w` long and `d` deep can stand against a stretch of wall at `t`, out of everyone's way. */
  const against = (s: (typeof stretches)[number], t: number, w: number, d: number) => {
    const { v, a, b, n, len } = s;
    if (t - w / 2 < 0.25 || t + w / 2 > len - 0.25) return false;
    for (const e of [-0.5, -0.25, 0, 0.25, 0.5]) {
      const q = t + e * w, p = (o: number): P2 => [a[0] + ((b[0] - a[0]) * q) / len + n[0] * o, a[1] + ((b[1] - a[1]) * q) / len + n[1] * o], f = p(d), g = p(d + 1.4);
      if (!inside(v, ...p(0.1)) || !inside(v, ...f) || !inside(v, ...g)) return false;
      if (taken.some((k) => k[0] === v.f && Math.hypot(k[1] - f[0], k[2] - f[1]) < k[3] + 0.9)) return false;
      if (mouths.some((m) => Math.abs(m.y - v.at(m.x + m.dx * 0.6, m.z + m.dz * 0.6)) < 0.3 && Math.hypot(m.x + m.dx - f[0], m.z + m.dz - f[1]) < m.w / 2 + 1.6)) return false;
      if (ways.some((k) => k.f === v.f && segDist(f[0], f[1], k.a, k.b) < 1.1) || strips.some((k) => k.f === v.f && segDist(f[0], f[1], k.a, k.b) < 0.8)) return false;
      if (S.gates.some((k) => Math.abs(k.y - v.y) < 0.3 && segDist(f[0], f[1], k.a, k.b) < 2.2) || S.rooms.some((k) => k.f === v.f && Math.hypot(k.door[0] - f[0], k.door[1] - f[1]) < 1.8)) return false;
      if (v.role === 1 && S.platforms.some((k) => k.floors.includes(v.f) && Math.abs(Math.abs((f[0] - k.cx) * Math.cos(k.yaw) - (f[1] - k.cz) * Math.sin(k.yaw)) - k.edge) < 1.9)) return false;
    }
    return true;
  };
  for (const s of stretches) {
    if (late()) yield;
    const { v, a, b, n, len } = s, yaw = Math.atan2(n[0], n[1]), on = (t: number, d: number): P2 => [a[0] + ((b[0] - a[0]) * t) / len + n[0] * d, a[1] + ((b[1] - a[1]) * t) / len + n[1] * d];
    if (len < 2.2) continue;
    const open = plan.floors[v.f]?.open, where = v.pass ? 'passage' : v.role === 1 ? 'platform' : 'hall', pitch = v.pass ? 7 : 5.2, m = Math.max(1, Math.floor(len / pitch));
    const L = ALONG[where], n0 = nth.get(v.f) ?? 0, bandOver = v.pass?.belt ? -0.35 : 0;
    for (let k = 0; k < m; k++) {
      const t = ((k + 0.5) * len) / m, [x, z] = on(t, 0);
      if (mouths.some((q) => Math.abs(q.y - v.at(q.x + q.dx * 0.6, q.z + q.dz * 0.6)) < 0.4 && Math.hypot(q.x - x, q.z - z) < 1.6)) continue;
      // (a passage photographed with adverts has them by turns with the rest)
      let kind: Fitting = v.pass?.ads && k % 2 === 0 ? 'ad' : L[(n0 + k) % L.length];
      // (lockers: so many a station)
      const key = `${kind === 'locker' ? '' : v.f}${kind}`, had = count.get(key) ?? 0, st = STANDS[kind];
      if (open && kind !== 'bench' && kind !== 'vending' && kind !== 'fit') continue;
      // no room on the floor, or enough of them there: something flat instead
      if (had >= (MOST[kind] ?? 99) || (st && !against(s, t, st[0], st[1])) || (kind === 'route' && len / m < 2.4)) kind = v.pass && !v.pass.ads ? 'torch' : k % 2 ? 'ad' : 'fit';
      else count.set(key, had + 1);
      const fy = v.at(x, z), st2 = STANDS[kind];
      if (st2) {
        const [w, d, h] = st2, q = [on(t - w / 2, 0.02), on(t + w / 2, 0.02), on(t + w / 2, d), on(t - w / 2, d)];
        for (const e of [-w / 3, 0, w / 3]) { const c = on(t + e, d / 2); taken.push([v.f, c[0], c[1], Math.max(d / 2, w / 6)]); }
        (out.solids ??= []).push(fy, fy + h, ...q.flat());
      }
      if (kind === 'ad') {
        if (len / m <= 3) continue;
        const w = 2.4, h = 1.2, y = fy + 1.6;
        B.steel.box(x + n[0] * 0.04, y + bandOver, z + n[1] * 0.04, yaw, w + 0.1, h + 0.1, 0.08);
        plane(adsB(), w, h, x + n[0] * 0.083, y + bandOver, z + n[1] * 0.083, yaw, adUv(ad++));
      } else if (kind === 'fit') {
        for (const [q, u] of [['hose', -0.5], ['plate', -0.5], ['poster', 0.6]] as const) {
          const [u0, v0, u1, v1, w, h, foot] = FITTINGS[q], [px, pz] = on(t + u, 0.02);
          B.dark.box(px, fy + foot + h / 2, pz, yaw, w, h, 0.04);
          plane(dyn('fittings', () => new THREE.MeshStandardMaterial({ map: fittingsTex(), roughness: 0.36, metalness: 0.25 })), w, h, px + n[0] * 0.022, fy + foot + h / 2, pz + n[1] * 0.022, yaw, [u0, v0, u1, v1]);
        }
        // the extinguisher the plate speaks of
        if (!v.pass && inside(v, ...on(t - 1.15, 0.35))) {
          const [px, pz] = on(t - 1.15, 0.16), red = paint('extinguisher', 0xb3221c, 0.35, TEX.ENAMEL);
          red.extra.push(new THREE.CylinderGeometry(0.075, 0.075, 0.42, 14).toNonIndexed().translate(px, fy + 0.27, pz), new THREE.SphereGeometry(0.075, 14, 5, 0, Math.PI * 2, 0, Math.PI / 2).toNonIndexed().translate(px, fy + 0.48, pz));
          B.dark.box(px, fy + 0.03, pz, yaw, 0.24, 0.06, 0.24);
          B.dark.box(px, fy + 0.6, pz, yaw, 0.05, 0.1, 0.12);
        }
      } else if (kind === 'vending' || kind === 'locker') {
        out.shops.push({ hall: 0, trade: kind, name: kind === 'locker' ? '물품보관함' : '', sub: '', x: x + n[0] * 0.02, z: z + n[1] * 0.02, y: fy, nx: -n[0], nz: -n[1], yaw: Math.atan2(-n[0], -n[1]), w: kind === 'locker' ? 3.4 : 2.3, d: 0, clear: v.clear });
      } else if (kind === 'bench') {
        const slats = v.look.bench === 'wood' ? paint('benchWood', 0x9a6b3f, 0.6, TEX.WOOD) : B.steel;
        for (let i = 0; i < 4; i++) { const [px, pz] = on(t, 0.09 + i * 0.1); slats.box(px, fy + 0.43, pz, yaw, 1.8, 0.035, 0.085); }
        for (const e of [-0.7, 0.7]) { const [px, pz] = on(t + e, 0.24); B.dark.box(px, fy + 0.205, pz, yaw, 0.06, 0.41, 0.4); }
      } else {
        const [u0, v0, u1, v1, w, h] = DRESS[kind], y = fy + (kind === 'torch' ? 1.35 : kind === 'route' || kind === 'quarter' ? 1.55 : h / 2 + 0.08), d = STANDS[kind]?.[1] ?? (kind === 'torch' ? 0.14 : 0.06);
        const body = kind === 'hoods' ? paint('hoods', 0x23538f, 0.45, TEX.ENAMEL) : kind === 'cooler' ? paint('cooler', 0xd8dad7, 0.5, TEX.ENAMEL) : kind === 'torch' ? paint('extinguisher', 0xb3221c, 0.35, TEX.ENAMEL) : B.steel;
        const [px, pz] = on(t, d / 2), dy = kind === 'torch' ? 0 : bandOver;
        body.box(px, y + dy, pz, yaw, w + 0.05, h + 0.05, d);
        if (STANDS[kind]) B.dark.box(px, fy + 0.03, pz, yaw, w, 0.06, d - 0.05);
        const [fx, fz] = on(t, d + 0.004);
        plane(dressB(), w, h, fx, y + dy, fz, yaw, [u0, v0, u1, v1]);
      }
    }
    nth.set(v.f, n0 + m);
    // in the open the band in the line's colour runs along the windows on posts, the station's name on it
    if (open && v.role === 1 && len > 9) {
      const b0 = board(v.line), other = outward.get(v.f) ? { ...b0, prev: b0.next, prevEn: b0.nextEn, next: b0.prev, nextEn: b0.prevEn } : b0, BF = face(`belto${v.f}`, () => beltFace(other, true), 0.05), nP = Math.max(2, Math.round(len / 4));
      const [cx, cz] = on(len / 2, 0.24);
      stripe(b0.color).box(cx, v.at(cx, cz) + 1.95, cz, yaw, len - 0.5, 0.22, 0.035);
      for (let k = 0; k <= nP; k++) { const [x, z] = on(0.3 + ((len - 0.6) * k) / nP, 0.21); B.steel.box(x, v.at(x, z) + 1.05, z, yaw, 0.06, 2.1, 0.05); }
      for (let q = 6; q < len - 3; q += 14) { const [x, z] = on(q, 0.262); plane(BF, 4.4, 0.62, x, v.at(x, z) + 1.95, z, yaw); }
      for (let q = 3.2, k = 0; q < len - 1; q += 4.7, k++) {
        const [x, z] = on(q, 0.05), fy = v.at(x, z);
        if (k % 3 === 0) { B.dark.box(x, fy + 0.72, z, yaw, 0.62, 1.0, 0.03); more.stick('poem', x + n[0] * 0.018, fy + 0.72, z + n[1] * 0.018, yaw, 0.8); }
        else if (k % 3 === 1) { B.steel.box(x + n[0] * 0.08, fy + 0.62, z + n[1] * 0.08, yaw, 0.42, 0.56, 0.16); more.stick('extinguisher', x + n[0] * 0.02 + n[1] * 0.5, fy + 0.95, z + n[1] * 0.02 - n[0] * 0.5, yaw); const [ex, ez] = on(q + 0.5, 0.18); if (inside(v, ex, ez)) more.extinguisher(ex, fy, ez, yaw); }
        else { more.speaker(x, fy + 3.1, z, yaw); more.camera(...xyz(on(q + 0.7, 0.05), fy + 3.0), yaw); }
      }
    }
    // words on the bands of a transfer passage, for who walks on this side
    if (v.pass?.belt && v.lines && len > 6) {
      const l = legAt(v, on(len / 2, 0)[0], on(len / 2, 0)[1]), mid = on(len / 2, 0), to = across(l, mid[0], mid[1]) < 0 ? v.lines[1] : v.lines[0], q = mark(to, 0);
      for (let k = 0, c = Math.max(1, Math.floor(len / 14)); k < c; k++) { const [x, z] = on(((k + 0.5) * len) / c, 0.021); plane(face(`band${to}`, () => passBandFace(q), 0.05), 4.2, 0.28, x, v.at(x, z) + BAND_Y, z, yaw); }
    }
  }
  // benches and bins down the platforms, between the columns
  let benches = 0;
  for (const p of S.platforms) {
    const v = levels.get(p.floors[0]);
    if (!v || p.side) continue;
    if (v.look.bench === 'box') {
      // three by three, timber laid on closed steel boxes
      const wood = paint('benchWood', 0x9a6b3f, 0.6, TEX.WOOD), box = paint('benchBox', 0x6f6a66, 0.5, TEX.ENAMEL), s = Math.sin(p.yaw), c = Math.cos(p.yaw);
      for (let w = -p.half + 6; w < p.half - 5; w += 2.3) {
        if (late()) yield;
        if (Math.floor((w + p.half) / 2.3) % 6 > 2) continue;
        for (const u of [-0.75, 0.75]) {
          const at = (a: number, b: number): P2 => [p.cx + c * (u + a) + s * (w + b), p.cz - s * (u + a) + c * (w + b)], [x, z] = at(0, 0);
          if (![-0.8, 0, 0.8].every((b) => free(v, ...at(0, b), 0.42, 0.5) || taken.some((k) => k[3] === 0.37 && Math.hypot(k[1] - x, k[2] - z) < 0.1))) continue;
          box.box(x, v.y + 0.2, z, p.yaw, 0.5, 0.4, 1.9, 0.6);
          for (let k = 0; k < 5; k++) wood.box(...xyz(at(-0.22 + k * 0.11, 0), v.y + 0.425), p.yaw, 0.1, 0.05, 1.94);
          (out.solids ??= []).push(v.y, v.y + 0.45, ...[at(-0.27, -0.97), at(0.27, -0.97), at(0.27, 0.97), at(-0.27, 0.97)].flat());
          for (const b of [-0.7, 0, 0.7]) taken.push([v.f, ...at(0, b), 0.12]);
        }
      }
      continue;
    }
    for (let w = -p.half + 7.5; w < p.half - 4; w += 15) {
      if (late()) yield;
      const x = p.cx + Math.sin(p.yaw) * w, z = p.cz + Math.cos(p.yaw) * w, slats = v.look.bench === 'wood' ? paint('benchWood', 0x9a6b3f, 0.6, TEX.WOOD) : B.steel;
      if (!free(v, x, z, 0.9, 0.2)) continue;
      const nb = benches++;
      if (nb % 3 === 2 && !plan.floors[v.f]?.open) {
        const kind = nb % 6 === 2 ? 'hoods' : 'cooler', [u0, v0, u1, v1, bw, bh] = DRESS[kind], dz = Math.cos(p.yaw), dx = Math.sin(p.yaw), wide = 0.62;
        (kind === 'hoods' ? paint('hoods', 0x23538f, 0.45, TEX.ENAMEL) : paint('cooler', 0xd8dad7, 0.5, TEX.ENAMEL)).box(x, v.y + bh / 2 + 0.08, z, p.yaw, bw + 0.05, bh + 0.05, wide);
        B.dark.box(x, v.y + 0.03, z, p.yaw, bw, 0.06, wide - 0.06);
        for (const e of [-1, 1]) plane(dressB(), bw, bh, x + dx * e * (wide / 2 + 0.004), v.y + bh / 2 + 0.08, z + dz * e * (wide / 2 + 0.004), p.yaw + (e < 0 ? Math.PI : 0), [u0, v0, u1, v1]);
        const q = (u: number, w: number): P2 => [x + dz * u + dx * w, z - dx * u + dz * w];
        (out.solids ??= []).push(v.y, v.y + bh + 0.1, ...[q(-bw / 2, -wide / 2), q(bw / 2, -wide / 2), q(bw / 2, wide / 2), q(-bw / 2, wide / 2)].flat());
        taken.push([v.f, x, z, 0.8]);
        continue;
      }
      const c = Math.cos(p.yaw), s = Math.sin(p.yaw), at = (u: number, q: number): P2 => [x + c * u + s * q, z - s * u + c * q];
      for (const e of [-1, 1]) for (let k = 0; k < 4; k++) slats.box(...xyz(at(e * (0.14 + k * 0.1), 0), v.y + 0.44), p.yaw, 0.085, 0.035, 1.8);
      for (const e of [-0.7, 0.7]) B.dark.box(...xyz(at(0, e), v.y + 0.21), p.yaw, 0.8, 0.42, 0.06);
      for (const e of [-1, 1]) { const [bx, bz] = at(e * 0.24, 1.55); B.steel.extra.push(new THREE.CylinderGeometry(0.19, 0.19, 0.8, 18).toNonIndexed().translate(bx, v.y + 0.4, bz)); B.dark.extra.push(new THREE.CylinderGeometry(0.195, 0.195, 0.05, 18).toNonIndexed().translate(bx, v.y + 0.82, bz)); }
      taken.push([v.f, x, z, 1]);
      (out.solids ??= []).push(v.y, v.y + 0.46, ...[at(-0.45, -0.9), at(0.45, -0.9), at(0.45, 0.9), at(-0.45, 0.9)].flat());
    }
    if (v.look.border) { /* dark stone along the doors, as in the photographs */
      const BI = dyn('inlay', inlayMaterial, true), l = v.legs[0];
      for (const e of [-1, 1]) { const u0 = e * (p.edge - 1.45), P = ([[u0 - 0.12, -p.half], [u0 + 0.12, -p.half], [u0 + 0.12, p.half], [u0 - 0.12, p.half]] as P2[]).map(([u, w]): P2 => [p.cx + Math.cos(p.yaw) * u + Math.sin(p.yaw) * w, p.cz - Math.sin(p.yaw) * u + Math.cos(p.yaw) * w]); lay(BI, P, true, () => v.y + 0.004, (q) => [across(l, q[0], q[1]) / T, along(l, q[0], q[1]) / T], (q) => refOf(v, l, q[0], q[1])); }
    }
  }
  // printed strips on a passage's floor
  for (const v of levels.values()) if (v.pass?.prints && v.lines) for (const l of v.legs) for (const [e, line] of [[1, v.lines[1]], [-1, v.lines[0]]] as const) if (l.L > 5) {
    // (each on the right of who walks its way: local x is to the left of the leg's direction)
    const q = mark(line, 0), u = -e * Math.min(1.5, l.W * 0.45), at = (du: number, w: number) => { const uu = u - e * du, ww = e * (w + 2); const X = l.ox + l.dz * uu + l.dx * ww, Z = l.oz - l.dx * uu + l.dz * ww; return [X, v.at(X, Z) + 0.012, Z]; };
    const m = at(0, 0);
    if (inside(v, m[0], m[2])) face(`print${line}`, () => floorFace(q), 0.03).quad(at(-0.3, -1.5), at(0.3, -1.5), at(0.3, 1.5), at(-0.3, 1.5), [0, 0], [1, 0], [1, 1], [0, 1]);
  }
}

const xyz = (p: P2, y: number): [number, number, number] => [p[0], y, p[1]];

function sheet(w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
const FONT = 'Pretendard, "Noto Sans KR", sans-serif';
function person(g: CanvasRenderingContext2D, x: number, y: number, h: number, skirt: boolean) {
  g.beginPath(); g.arc(x, y - h * 0.38, h * 0.1, 0, 7); g.fill();
  if (skirt) { g.beginPath(); g.moveTo(x, y - h * 0.26); g.lineTo(x + h * 0.2, y + h * 0.16); g.lineTo(x - h * 0.2, y + h * 0.16); g.fill(); } else g.fillRect(x - h * 0.13, y - h * 0.25, h * 0.26, h * 0.42);
  for (const e of [-1, 1]) g.fillRect(x + e * h * 0.065 - h * 0.045, y + h * 0.12, h * 0.09, h * 0.32);
}
const toiletFace = () => sheet(512, 128, (g, w, h) => {
  g.fillStyle = '#23405c'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#ffffff';
  person(g, 60, 66, 96, false); person(g, 130, 66, 96, true);
  g.font = `bold 52px ${FONT}`; g.textBaseline = 'middle'; g.fillText('화장실', 200, 48);
  g.font = `24px ${FONT}`; g.fillText('Toilets   化粧室', 202, 98);
});
const liftFace = () => sheet(384, 115, (g, w, h) => {
  g.fillStyle = '#23405c'; g.fillRect(0, 0, w, h);
  g.strokeStyle = g.fillStyle = '#ffffff'; g.lineWidth = 5; g.strokeRect(20, 18, 74, 80);
  person(g, 44, 62, 54, false); person(g, 72, 62, 54, true);
  g.font = `bold 38px ${FONT}`; g.textBaseline = 'middle'; g.fillText('엘리베이터', 116, 44);
  g.font = `21px ${FONT}`; g.fillText('Elevator', 118, 86);
});

// ------------------------------------------------------------------ columns
export interface ColumnKit { fin(f: Finish): Builder; stripe(c: string): Builder; B: Record<'steel' | 'dark' | 'aoPad', Builder>; seat(): Builder; cap(): Builder }
/** A round shaft with one shading, `v0` where its courses begin, `piece` the width of a tile (none is cut where the cladding closes). */
export function tube(BW: Builder, ref: ((x: number, z: number) => number[]) | null, x: number, z: number, r: number, y0: number, y1: number, piece = 0, seg = 24) {
  const round = 2 * Math.PI * r, fit = piece ? (Math.max(1, Math.round(round / piece)) * piece) / round : 1;
  for (let i = 0; i < seg; i++) {
    const a0 = (i / seg) * Math.PI * 2, a1 = ((i + 1) / seg) * Math.PI * 2, n0 = [Math.sin(a0), 0, Math.cos(a0)], n1 = [Math.sin(a1), 0, Math.cos(a1)];
    const p0 = [x + n0[0] * r, z + n0[2] * r], p1 = [x + n1[0] * r, z + n1[2] * r], u0 = (a0 * r * fit) / T, u1 = (a1 * r * fit) / T, v = (y1 - y0) / 3.2;
    const r0 = ref ? ref(p0[0], p0[1]) : NOREF, r1 = ref ? ref(p1[0], p1[1]) : NOREF;
    BW.quad([p0[0], y0, p0[1]], [p1[0], y0, p1[1]], [p1[0], y1, p1[1]], [p0[0], y1, p0[1]], [u0, 0], [u1, 0], [u1, v], [u0, v], [r0, r1, r1, r0], [n0, n1, n1, n0]);
  }
}
/** A column in its cladding: steel shoe and collar or black plinth, rings of colour, a ring of seats, its contact shade. */
export function drawColumn(K: ColumnKit, c: ColumnLook, ref: (x: number, z: number) => number[], yaw: number, x: number, z: number, y0: number, h: number, rings: string[]) {
  const w = c.d, BW = K.fin(c.finish), cx = Math.cos(yaw), sx = Math.sin(yaw), at = (i: number, j: number): P2 => [x + cx * i + sx * j, z - sx * i + cx * j];
  if (c.round) {
    const r = w / 2;
    tube(BW, ref, x, z, r, y0, y0 + h, c.finish in WALLS ? WALLS[c.finish as keyof typeof WALLS].w : 0);
    tube(K.B.steel, null, x, z, r + 0.02, y0, y0 + 0.14);
    tube(K.B.steel, null, x, z, r + 0.015, y0 + h - 0.1, y0 + h);
    if (c.cap) tube(K.cap(), null, x, z, r + 0.006, y0 + h - 0.62, y0 + h - 0.34);
    if (c.seat) {
      const R = r + 0.34;
      tube(K.B.dark, null, x, z, r + 0.1, y0, y0 + 0.36);
      K.B.steel.extra.push(new THREE.CylinderGeometry(R + 0.08, R + 0.08, 0.045, 28).toNonIndexed().translate(x, y0 + 0.385, z));
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + yaw + Math.PI / 8, dx = Math.sin(a), dz = Math.cos(a);
        K.seat().box(x + dx * R, y0 + 0.44, z + dz * R, a, 0.44, 0.07, 0.4);
        K.seat().box(x + dx * (r + 0.1), y0 + 0.62, z + dz * (r + 0.1), a, 0.44, 0.36, 0.06);
      }
    }
  } else {
    const q = [at(-w / 2, -w / 2), at(w / 2, -w / 2), at(w / 2, w / 2), at(-w / 2, w / 2)];
    for (let i = 0; i < 4; i++) {
      const a = q[(i + 1) % 4], b = q[i], ra = ref(a[0], a[1]), rb = ref(b[0], b[1]), u0 = (i * w) / T, u1 = u0 + w / T, v = h / 3.2;
      BW.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y0 + h, b[1]], [a[0], y0 + h, a[1]], [u0, 0], [u1, 0], [u1, v], [u0, v], [ra, rb, rb, ra]);
    }
    K.B.dark.box(x, y0 + 0.06, z, yaw, w + 0.02, 0.12, w + 0.02);
  }
  if (h > 2.9) rings.forEach((col, i) => {
    const a = y0 + 2.62 - i * 0.17, e = a + (i ? 0.13 : 0.15);
    if (c.round) tube(K.stripe(col), null, x, z, w / 2 + 0.006, a, e);
    else K.stripe(col).box(x, (a + e) / 2, z, yaw, w + 0.012, e - a, w + 0.012);
  });
  const k = ((0.7 + 0.9) * (c.seat ? w + 0.9 : w)) / 0.7 / 2, p = [at(-k, -k), at(k, -k), at(k, k), at(-k, k)].map((q) => [q[0], y0 + 0.009, q[1]]);
  K.B.aoPad.quad(p[0], p[3], p[2], p[1], [0, 0], [0, 1], [1, 1], [1, 0]);
}
