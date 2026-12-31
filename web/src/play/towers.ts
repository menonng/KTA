// Up a tall building by its lift (6 floors and more: the roofs render/rooftops.ts leaves alone).
// Some of the tall office and shop buildings near the player get a ground-floor lobby behind a
// glazed front on the side facing the nearest road (a real doorway in the core's building wall,
// play/gaps.ts): the polished stone floor, the guard's desk, the directory board and, at the back,
// the lift. The lift is a car one stands in (a floor that moves, play/climb.ts settles the player
// on it each frame), its doors slide, the indicator over the door and in the car counts the floors;
// E inside sends it up to the roof or down again, E at a landing calls it. On the roof: the lift's
// machine room (the penthouse the car opens into), the green waterproofed deck, the outdoor AC
// units, a sectional water tank on its stand, a pipe railing on the parapet and, on roofs of 11
// floors and more, the emergency landing circle (a rule for buildings that tall in Korea).
//
// On the land's heights (render/terrain.ts) the building is drawn lifted by its pad and the
// player by T under him: the lobby and the car bend with the land as the player does (their
// floors are where he stands), what stands on the roof is lifted by the pad like the roof itself
// and the car stops at the roof's local height there (`top + pad - T`).
//
// Everything is built only for a building near the player (two at a time) and thrown away when he
// has gone. The roofs over 32 m, which play/climb.ts does not fetch, are given here.
import { HELIPADS } from '../sim/helipads';
import { isHero } from '../render/heroes/places';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Game } from '../wasm/kta_wasm.js';
import type { Walker } from '../render/humans';
import { polySurface, type Climb, type Surface } from './climb';
import { level } from './level';
import { Builder, type Room } from '../render/interiors';
import { mat, glassMat, indicatorCanvas, directoryTex, nameTex, rng } from '../render/intex';
import { padGeometry, padOf, terrainOn, terrainT } from '../render/terrain';
import { levelFront, setOpening } from '../render/openings';
import { atOnce, slice } from '../render/slices';

export interface TowerDeps {
  game: Game;
  scene: THREE.Scene;
  climb: Climb;
  /** The player can act (walking about, no menu). */
  free: () => boolean;
  /** The shop signs' positions (the lobby keeps off the shop fronts). */
  signs: () => readonly { x: number; z: number; w?: number }[];
  /** Somewhere else's room already there (play/walkin.ts). */
  taken: (x: number, z: number, r: number) => boolean;
  gaps: (g: number[]) => void;
  hour: () => number;
  toast: (text: string, ms?: number) => void;
  sound: (name: string, vol?: number) => void;
}

/** Taller than render/rooftops.ts takes (5 floors), and the share of them with a way up. */
const MIN_TOP = 17.5, SHARE = 0.6;
const PLAN_R = 90, BUILD_R = 55, DROP_R = 110, MAX_BUILT = 2;
/** Above this play/climb.ts does not fetch the roof (its MAX_TOP). */
const CLIMB_MAX_TOP = 32;
/** The lobby's ceiling, the car's inside (across, deep, high), the shaft's depth behind the lobby. */
const LOBBY_H = 3.4, CAR_W = 1.6, CAR_D = 1.45, CAR_H = 2.3, SHAFT_D = 1.75, DOOR_W = 0.9;
const BODY = 0.3;

const NAMES = ['솔가람빌딩', '다솜누리타워', '한울마루빌딩', '새벽들빌딩', '너나들빌딩', '늘해랑타워', '미리내빌딩', '가온길빌딩', '도담빌딩', '하랑타워', '라온채빌딩', '여울목빌딩'];
const TENANTS = ['세무회계', '치과의원', '영어학원', '법무사 사무소', '필라테스', '공유오피스', '소프트웨어 개발', '디자인 스튜디오', '보험 지점', '한의원', '수학학원', '건축사 사무소', '피부과', '스터디카페', '여행사', '임대 문의'];

const inPoly = (pts: Float32Array, x: number, z: number) => {
  let inside = false;
  const n = pts.length / 2;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const xi = pts[i * 2], zi = pts[i * 2 + 1], xj = pts[j * 2], zj = pts[j * 2 + 1];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi || 1e-9) + xi) inside = !inside;
  }
  return inside;
};
const edgeDist = (pts: Float32Array, x: number, z: number) => {
  let best = Infinity;
  const n = pts.length / 2;
  for (let i = 0; i < n; i++) {
    const ax = pts[i * 2], az = pts[i * 2 + 1], bx = pts[((i + 1) % n) * 2], bz = pts[((i + 1) % n) * 2 + 1];
    const ex = bx - ax, ez = bz - az, l2 = ex * ex + ez * ez || 1;
    const t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / l2));
    best = Math.min(best, Math.hypot(ax + ex * t - x, az + ez * t - z));
  }
  return best;
};
const hash = (a: number, b: number) => {
  let h = Math.imul(Math.round(a * 4) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(Math.round(b * 4), 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 13), 0x27d4eb2f);
  return (h ^ (h >>> 16)) >>> 0;
};
const segDist = (x: number, z: number, ax: number, az: number, bx: number, bz: number) => {
  const ex = bx - ax, ez = bz - az, l2 = ex * ex + ez * ez || 1;
  const t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / l2));
  return Math.hypot(ax + ex * t - x, az + ez * t - z);
};

type CarState = 'open' | 'closing' | 'run' | 'opening';

interface Built {
  lobby: THREE.Group;
  roof: THREE.Group;
  car: THREE.Group;
  /** Sliding door panels: the car's (move with it), the lobby's landing, the roof's landing. */
  carDoors: THREE.Mesh[];
  lobbyDoors: THREE.Mesh[];
  roofDoors: THREE.Mesh[];
  ind: ReturnType<typeof indicatorCanvas>;
  indMat: THREE.MeshStandardMaterial;
  solids: Surface[];
  /** The car's floor (its top moves), its front while the doors are shut, the landings' shut doors. */
  carFloor: Surface;
  /** The lobby floor, level over whatever pavement the core has under it. */
  lobbyFloor: Surface;
  carFront: Surface;
  lobbyShut: Surface;
  roofShut: Surface;
  guard: Walker | null;
  /** People waiting for the lift or for somebody: there while the clock is between `from` and `to`. */
  others: { w: Walker; x: number; z: number; from: number; to: number }[];
}

interface Tower {
  key: number;
  name: string;
  pts: Float32Array;
  top: number;
  pad: number;
  floors: number;
  /** The lobby's frame (as a shop room's: u along the front, v inwards), its size, the door. */
  room: Room;
  /** The car's middle across (u) and its shaft from v0 to v0 + SHAFT_D. */
  cu: number;
  v0: number;
  /** The car's floor at the roof (local height there). */
  roofY: number;
  car: { y: number; state: CarState; doorK: number; at: 0 | 1; t: number; dur: number; from: number; to: number; queued: 0 | 1 | -1 };
  built: Built | null;
  greetT: number;
}

export class Towers {
  readonly towers: Tower[] = [];
  private seen = new Set<number>();
  private planAt = [Infinity, Infinity];
  private orderT = 0;
  private hintT = 0;
  private inCar: Tower | null = null;
  stats = { looked: 0, planned: 0, unfit: 0, built: 0, dropped: 0, rides: 0, calls: 0, sliceMs: 0 };

  constructor(private d: TowerDeps) {
    d.climb.providers.push((x, z) => this.surfacesNear(x, z));
  }

  local(T: Tower, x: number, z: number): [number, number] {
    const R = T.room, dx = x - R.x, dz = z - R.z;
    return [dx * R.tx + dz * R.tz, dx * R.nx + dz * R.nz];
  }

  world(T: Tower, u: number, v: number): [number, number] {
    const R = T.room;
    return [R.x + R.tx * u + R.nx * v, R.z + R.tz * u + R.nz * v];
  }

  /** The roof's local height at (x, z) (what the player stands on there). */
  roofAt(T: Tower, x: number, z: number) {
    return T.top + T.pad - terrainT(x, z);
  }

  /** A lobby or a shaft is within r of (x, z) (play/walkin.ts keeps its rooms off them). */
  blocks(x: number, z: number, r: number) {
    for (const T of this.towers) {
      const [u, v] = this.local(T, x, z);
      if (Math.abs(u) < T.room.hw + r && v > -r && v < T.v0 + SHAFT_D + r) return true;
    }
    return false;
  }

  // ------------------------------------------------------------------ planning
  private planNear(px: number, pz: number) {
    const a = this.d.game.surfaces_near(px, pz, PLAN_R, 400);
    for (let o = 0; o < a.length; ) {
      const kd = a[o], top = a[o + 2], n = a[o + 3];
      const pts = a.slice(o + 4, o + 4 + n * 2);
      o += 4 + n * 2;
      if (kd !== 0 || top < MIN_TOP || top > 260 || isHero(pts)) continue; // (those built by hand have fronts of their own)
      let cx = 0, cz = 0;
      for (let k = 0; k < n; k++) (cx += pts[k * 2]), (cz += pts[k * 2 + 1]);
      cx /= n;
      cz /= n;
      const key = hash(cx, cz);
      if (this.seen.has(key)) continue;
      this.seen.add(key);
      this.stats.looked++;
      if ((key % 1000) / 1000 >= SHARE || this.d.climb.isBare(pts)) continue;
      const T = this.plan(key, pts, top);
      if (T) {
        this.towers.push(T);
        this.stats.planned++;
      } else this.stats.unfit++;
    }
  }

  private plan(key: number, pts: Float32Array, top: number): Tower | null {
    const g = this.d.game, n = pts.length / 2;
    let best: { k: number; score: number; along: number; hw: number; D: number } | null = null;
    let bx0 = Infinity, bz0 = Infinity, bx1 = -Infinity, bz1 = -Infinity;
    for (let k = 0; k < n; k++) (bx0 = Math.min(bx0, pts[k * 2])), (bx1 = Math.max(bx1, pts[k * 2])), (bz0 = Math.min(bz0, pts[k * 2 + 1])), (bz1 = Math.max(bz1, pts[k * 2 + 1]));
    const signs = this.d.signs().filter((q) => q.x > bx0 - 6 && q.x < bx1 + 6 && q.z > bz0 - 6 && q.z < bz1 + 6);
    const deck = HELIPADS.find((p) => p.roof && inPoly(pts, p.x, p.z));
    for (let k = 0; k < n; k++) {
      const ax = pts[k * 2], az = pts[k * 2 + 1], bx = pts[((k + 1) % n) * 2], bz = pts[((k + 1) % n) * 2 + 1];
      const len = Math.hypot(bx - ax, bz - az);
      if (len < 5.6) continue;
      const ex = (bx - ax) / len, ez = (bz - az) / len;
      let nx = -ez, nz = ex;
      const mx = (ax + bx) / 2, mz = (az + bz) / 2;
      if (!inPoly(pts, mx + nx * 0.6, mz + nz * 0.6)) (nx = -nx), (nz = -nz);
      // the street in front: free ground, and a road near (the busier the better)
      const ox = mx - nx * 2.0, oz = mz - nz * 2.0;
      const r0 = g.resolve_circle(ox, oz, 0.3);
      if (Math.hypot(r0[0] - ox, r0[1] - oz) > 0.01) continue;
      const roads = g.roads_near(ox, oz, 30);
      let rd = Infinity;
      for (let i = 0; i < roads.length; ) {
        const w = roads[i + 1], m = roads[i + 2];
        for (let j = 0; j + 1 < m; j++) {
          const p = i + 3 + j * 2;
          rd = Math.min(rd, segDist(ox, oz, roads[p], roads[p + 1], roads[p + 2], roads[p + 3]) - w * 0.5);
        }
        i += 3 + m * 2;
      }
      if (!Number.isFinite(rd)) continue;
      // where along the edge: away from the shop signs on it
      const hw = Math.min(2.7, (len - 0.6) / 2);
      if (hw < 2.2) continue;
      let along = -1;
      for (let s = 0; s <= len / 2 - hw - 0.3; s += 0.5)
        for (const a of [len / 2 + s, len / 2 - s]) {
          if (along >= 0) break;
          const cx = ax + ex * a, cz = az + ez * a;
          // (the lift comes out on the roof beside a landing deck, not on it: either side it may take)
          if (deck && [-1, 1].some((q) => Math.hypot(cx + (nx * 5.1 + ex * q * (hw - 1.15)) - deck.x, cz + (nz * 5.1 + ez * q * (hw - 1.15)) - deck.z) < deck.r + 2.6)) continue;
          if (signs.some((q) => Math.abs((q.x - cx) * ex + (q.z - cz) * ez) < hw + 0.8 + (q.w ?? 0) / 2 && Math.abs((q.x - cx) * nx + (q.z - cz) * nz) < 2.5)) continue;
          along = a;
        }
      if (along < 0) continue;
      // deep enough for the lobby and the shaft behind it
      const tx = nz, tz = -nx;
      const fx = ax + ex * along, fz = az + ez * along;
      let D = 0;
      for (let v = 0.4; v <= 9.5; v += 0.3) {
        let ok = true;
        for (const u of [-hw + 0.1, 0, hw - 0.1]) if (!inPoly(pts, fx + tx * u + nx * v, fz + tz * u + nz * v)) ok = false;
        if (!ok) break;
        D = v;
      }
      D -= 0.3;
      if (D < 4.0 + SHAFT_D) continue;
      if (deck) D = 4.0 + SHAFT_D;
      const score = rd - (len > 12 ? 2 : 0);
      if (!best || score < best.score) best = { k, score, along, hw, D: Math.min(D, 5.2 + SHAFT_D) };
    }
    if (!best || best.score > 22) return null;
    const { k, along, hw } = best;
    const ax = pts[k * 2], az = pts[k * 2 + 1], bx = pts[((k + 1) % n) * 2], bz = pts[((k + 1) % n) * 2 + 1];
    const len = Math.hypot(bx - ax, bz - az);
    const ex = (bx - ax) / len, ez = (bz - az) / len;
    let nx = -ez, nz = ex;
    if (!inPoly(pts, ax + ex * along + nx * 0.6, az + ez * along + nz * 0.6)) (nx = -nx), (nz = -nz);
    const tx = nz, tz = -nx;
    const x = ax + ex * along, z = az + ez * along;
    const d = best.D - SHAFT_D;
    // nothing else of the core's in the lobby or the shaft, and no shop's room there
    for (const [u, v] of [[0, d / 2], [-hw + 0.5, 0.8], [hw - 0.5, 0.8], [-hw + 0.5, d - 0.5], [hw - 0.5, d - 0.5], [0, d + SHAFT_D / 2]]) {
      const qx = x + tx * u + nx * v, qz = z + tz * u + nz * v;
      const r = this.d.game.resolve_circle(qx, qz, 0.3);
      if (Math.hypot(r[0] - qx, r[1] - qz) > 0.01) return null;
    }
    const mid: [number, number] = [x + nx * (best.D / 2), z + nz * (best.D / 2)];
    if (this.d.taken(mid[0], mid[1], Math.max(hw, best.D / 2) + 0.3)) return null;
    for (const o of this.towers) if (Math.hypot(o.room.x - x, o.room.z - z) < 12) return null;
    const seed = key;
    const pad = terrainOn() ? padOf(pts) : 0;
    if (!levelFront(pad, x, z, tx, tz, hw)) return null; // (the lobby follows the land, the building stands level)
    // the floor over the highest walking surface under it (a pavement reaching in under the
    // building would otherwise show through it)
    let gy = -1e9;
    for (const u of [-hw + 0.3, 0, hw - 0.3]) for (const v of [0.6, d / 2, d - 0.4]) gy = Math.max(gy, this.d.game.ground_y(x + tx * u + nx * v, z + tz * u + nz * v));
    const y = gy + 0.06;
    // the lift at one side of the back wall, the door at the other side of the front
    const side = seed % 2 ? 1 : -1;
    const cu = side * Math.max(0, hw - 1.15);
    const du = -side * Math.max(0, hw - 1.25);
    const room: Room = { kind: 'office', name: NAMES[seed % NAMES.length], hw, d, H: LOBBY_H, du, door: 1.6, seed, x, z, y, nx, nz, tx, tz };
    const T: Tower = {
      key, name: room.name, pts, top, pad, floors: Math.max(6, Math.round(top / 3.4)), room, cu, v0: d, roofY: 0,
      car: { y: 0, state: 'open', doorK: 1, at: 0, t: 0, dur: 0, from: 0, to: 0, queued: 0 }, built: null, greetT: 0,
    };
    const [ccx, ccz] = this.world(T, cu, d + SHAFT_D / 2);
    T.roofY = this.roofAt(T, ccx, ccz);
    T.car.y = y;
    return T;
  }

  // ------------------------------------------------------------------ build / drop
  /** The tower being built, a slice a frame. */
  private job: { T: Tower; g: Generator<void, void> } | null = null;

  /** Go on with the tower under way; false when there is none. */
  private stepJob(px: number, pz: number) {
    const j = this.job;
    if (!j) return false;
    // (walked away before it stood: let it go)
    if (j.T.built || Math.hypot(j.T.room.x - px, j.T.room.z - pz) > DROP_R) {
      this.job = null;
      return false;
    }
    const t0 = performance.now();
    if (slice(j.g)) this.job = null;
    this.stats.sliceMs = Math.max(this.stats.sliceMs, +(performance.now() - t0).toFixed(1));
    return true;
  }

  /** Build the lobby, the shaft, the car and the roof; all of it goes into the scene in the last step. */
  private *build(T: Tower): Generator<void, void> {
    const R = T.room, { hw, d, H } = R, cu = T.cu, v0 = T.v0;
    const r = rng(T.key);
    // -- the lobby (bends with the land as the player does)
    const B = new Builder(R);
    B.flat('lobbyStone', -hw, hw, 0, d, 0.004, true, 1.2);
    B.flat('ceiling', -hw, hw, 0, d, H, false, 1.2);
    // the back wall either side of the landing door, the side walls (stone below, plaster above)
    const l0 = cu - DOOR_W / 2, l1 = cu + DOOR_W / 2;
    for (const [a, b] of [[-hw, l0], [l1, hw]] as [number, number][]) if (b - a > 0.02) B.sheet('lobbyStone', (a + b) / 2, H / 2, d, b - a, H, Math.PI, 1.2);
    B.sheet('lobbyStone', cu, (2.15 + H) / 2, d, DOOR_W, H - 2.15, Math.PI, 1.2);
    B.sheet('lobbyStone', -hw, H / 2, d / 2, d, H, Math.PI / 2, 1.2);
    B.sheet('lobbyStone', hw, H / 2, d / 2, d, H, -Math.PI / 2, 1.2);
    // the landing's steel frame, the call button, the indicator over the door
    B.box('doorSteel', l0 - 0.06, 0, d - 0.03, 0.12, 2.25, 0.06);
    B.box('doorSteel', l1 + 0.06, 0, d - 0.03, 0.12, 2.25, 0.06);
    B.box('doorSteel', cu, 2.15, d - 0.03, DOOR_W + 0.24, 0.1, 0.06);
    B.box('steel', l1 + 0.3, 1.0, d - 0.02, 0.1, 0.22, 0.03);
    // the guard's desk by the door's other side, the directory board on the side wall
    const ds = cu > 0 ? 1 : -1;
    B.counterBlock(ds * (hw - 1.6) - 0.6, ds * (hw - 1.6) + 0.6, 1.2, 1.75, 1.05, 'counterFront', 'woodTop');
    B.quad('monitor', ds * (hw - 1.6), 1.2, 1.5, 0.45, 0.28, Math.PI);
    B.spot(B.staff, ds * (hw - 1.6), 2.2, Math.PI);
    const rows: [string, string][] = [['R', '옥상 (관계자 외 출입 금지)']];
    for (let f = Math.min(T.floors, 12); f >= 2; f--) rows.push([`${f}F`, TENANTS[Math.floor(r() * TENANTS.length)]]);
    rows.push(['1F', '로비 · 안내']);
    yield;
    B.quad(directoryTex(T.name, rows), -ds * (hw - 0.02), 1.55, d * 0.5, Math.min(1.1, d * 0.4), 2.0, ds * (Math.PI / 2));
    yield;
    B.quad(nameTex(T.name, '#2d2f31', '#e7dcc0'), 0, H - 0.35, d - 0.02, Math.min(2.4, 2 * hw - 0.6), 0.42, Math.PI);
    yield;
    // a planter, a bench to wait on
    B.box('wallConcrete', ds * (hw - 0.45), 0, 0.7, 0.6, 0.5, 0.6);
    B.solid(ds * (hw - 0.45), 0.7, 0.3, 0.3, 0.5, true);
    B.box('woodTop', -ds * (hw - 0.4), 0.42, d - 1.4, 0.45, 0.05, 1.4);
    B.box('blackMetal', -ds * (hw - 0.4), 0, d - 1.4, 0.36, 0.42, 1.2);
    B.solid(-ds * (hw - 0.4), d - 1.4, 0.23, 0.7, 0.47, true);
    // the glazed front with its double door
    const d0 = R.du - R.door / 2, d1 = R.du + R.door / 2;
    for (const [a, b] of [[-hw, d0], [d1, hw]] as [number, number][]) {
      if (b - a < 0.15) continue;
      const m = Math.max(1, Math.round((b - a) / 1.4));
      for (let k = 0; k < m; k++) {
        const pa = a + ((b - a) * k) / m, pb = a + ((b - a) * (k + 1)) / m;
        B.box('blackMetal', pa, 0, 0.05, 0.07, H, 0.1);
        B.box('glass', (pa + pb) / 2, 0.08, 0.05, pb - pa - 0.04, H - 0.16, 0.012);
      }
    }
    B.box('blackMetal', hw, 0, 0.05, 0.07, H, 0.1);
    B.box('blackMetal', 0, 0, 0.05, 2 * hw, 0.08, 0.1);
    B.box('blackMetal', 0, H - 0.1, 0.05, 2 * hw, 0.1, 0.12);
    B.box('blackMetal', R.du, 2.3, 0.05, R.door, 0.1, 0.12);
    B.box('glass', R.du, 2.4, 0.05, R.door, H - 2.5, 0.012);
    B.lights(-hw + 0.4, hw - 0.4, 0.5, d - 0.4, H, 0.5);
    // the lobby's walls for the climb layer (the front is the core's wall with the doorway)
    B.solid(0, d + SHAFT_D + 0.12, hw + 0.2, 0.1, H);
    B.solid(-hw - 0.08, (d + SHAFT_D) / 2, 0.1, (d + SHAFT_D) / 2 + 0.1, H);
    B.solid(hw + 0.08, (d + SHAFT_D) / 2, 0.1, (d + SHAFT_D) / 2 + 0.1, H);
    for (const [a, b] of [[-hw, l0], [l1, hw]] as [number, number][]) if (b - a > 0.05) B.solid((a + b) / 2, d + 0.06, (b - a) / 2, 0.08, H);
    yield;
    const lobby = yield* B.finishSteps();
    lobby.name = `tower:${T.name}`;
    const solids = B.solids;
    // the guard
    const sp = B.staff[0];
    // Before the lift, by the directory: there for a part of the working day each.
    const others: Built['others'] = [];
    const stand: [u: number, v: number, a: number, clip: string | null, prop: Walker['prop']][] = [
      [cu - 0.45, d - 1.15, 0.1, 'text', 'phone'], [cu + 0.5, d - 1.35, -0.15, 'pockets', null], [cu - 0.1, d - 2.05, 0.05, 'text1', 'phone1'], [-ds * (hw - 1.1), d * 0.5, -ds * (Math.PI / 2), 'behind', null],
    ];
    for (const [u, v, a, clip, prop] of stand) {
      if (Math.abs(u) > hw - 0.35 || v < 1.2 || (Math.abs(u - R.du) < 0.8 && v < 1.8)) continue;
      const at: { x: number; z: number; yaw: number }[] = [], from = 8 + r() * 7;
      B.spot(at, u, v, a);
      others.push({ x: at[0].x, z: at[0].z, from, to: from + 3 + r() * 4, w: { x: at[0].x, y: R.y, z: at[0].z, yaw: at[0].yaw, v: 0, u: r(), seed: r(), scale: 0.95 + 0.07 * r(), civ: true, role: 'passenger', upper: clip ? { clip, u: r(), w: 1 } : undefined, prop } });
    }
    const guard: Walker | null = sp ? { x: sp.x, y: R.y, z: sp.z, yaw: sp.yaw, v: 0, u: 0.3, seed: r(), scale: 1.0, civ: true, role: 'clerk' } : null;

    // -- the shaft: its walls at every height, the shut landings
    const shaft = (u: number, v: number, hu: number, hv: number) => {
      const [x0, z0] = this.world(T, u - hu, v - hv), [x1, z1] = this.world(T, u + hu, v - hv);
      const [x2, z2] = this.world(T, u + hu, v + hv), [x3, z3] = this.world(T, u - hu, v + hv);
      const top = T.roofY + CAR_H + 1;
      return polySurface('prop', new Float32Array([x0, z0, x1, z1, x2, z2, x3, z3]), top, { solid: top + 2, tag: -4 });
    };
    const vc = v0 + SHAFT_D / 2;
    solids.push(shaft(cu - CAR_W / 2 - 0.12, vc, 0.08, SHAFT_D / 2), shaft(cu + CAR_W / 2 + 0.12, vc, 0.08, SHAFT_D / 2), shaft(cu, v0 + SHAFT_D + 0.05, CAR_W / 2 + 0.2, 0.08));
    const rect = (u0: number, u1: number, va: number, vb: number) => {
      const q = [this.world(T, u0, va), this.world(T, u1, va), this.world(T, u1, vb), this.world(T, u0, vb)];
      return new Float32Array(q.flat());
    };
    const carFloor = polySurface('prop', rect(cu - CAR_W / 2, cu + CAR_W / 2, v0 + 0.06, v0 + 0.06 + CAR_D), R.y, { tag: -5 });
    const lobbyFloor = polySurface('prop', rect(-hw, hw, -0.05, v0 + 0.06), 0.03, { tag: -5, level: R.y });
    const carFront = polySurface('prop', rect(cu - CAR_W / 2, cu + CAR_W / 2, v0 - 0.02, v0 + 0.1), R.y + CAR_H, { solid: CAR_H + 0.5, tag: -5 });
    const lobbyShut = polySurface('prop', rect(l0, l1, d - 0.05, d + 0.1), H, { solid: H + 1, tag: -5 });
    const roofShut = polySurface('prop', rect(l0, l1, d - 0.05, d + 0.1), T.roofY + 2.4, { solid: 3.4, tag: -5 });

    yield;
    // -- the car (built at floor 0, moved up and down)
    const CB = new Builder({ ...R, y: 0 });
    const c0 = cu - CAR_W / 2, c1 = cu + CAR_W / 2, cv0 = v0 + 0.06, cv1 = cv0 + CAR_D;
    CB.flat('floorDark', c0, c1, cv0, cv1, 0.01, true, 0.6);
    CB.flat('ceiling', c0, c1, cv0, cv1, CAR_H, false, 0.6);
    CB.flat('light', cu - 0.4, cu + 0.4, cv0 + 0.3, cv1 - 0.3, CAR_H - 0.01, false);
    CB.sheet('elevator', cu, CAR_H / 2, cv1, CAR_W, CAR_H, Math.PI, 1);
    CB.sheet('elevator', c0, CAR_H / 2, (cv0 + cv1) / 2, CAR_D, CAR_H, Math.PI / 2, 1);
    CB.sheet('elevator', c1, CAR_H / 2, (cv0 + cv1) / 2, CAR_D, CAR_H, -Math.PI / 2, 1);
    for (const [a, b] of [[c0, l0], [l1, c1]] as [number, number][]) CB.sheet('elevator', (a + b) / 2, CAR_H / 2, cv0, b - a, CAR_H, 0, 1);
    CB.sheet('elevator', cu, (2.15 + CAR_H) / 2, cv0, DOOR_W, CAR_H - 2.15, 0, 1);
    // the handrail, the mirror at the back, the panel of buttons by the door
    CB.box('steel', cu, 0.88, cv1 - 0.06, CAR_W - 0.2, 0.04, 0.04);
    CB.quad('mirror', cu, 1.45, cv1 - 0.012, CAR_W - 0.4, 1.0, Math.PI);
    CB.box('steel', c1 - 0.03, 0.9, cv0 + 0.35, 0.03, 0.6, 0.22);
    // the outside of the car (seen through the landing door as it comes)
    CB.box('blackMetal', cu, CAR_H, (cv0 + cv1) / 2, CAR_W + 0.1, 0.2, CAR_D + 0.1);
    CB.box('blackMetal', cu, -0.2, (cv0 + cv1) / 2, CAR_W + 0.1, 0.2, CAR_D + 0.1);
    yield;
    const car = yield* CB.finishSteps();
    car.position.y = T.car.y;
    // the indicators: over the landing door in the lobby, in the car over its door
    const ind = indicatorCanvas();
    const indMat = new THREE.MeshStandardMaterial({ map: ind.tex, emissive: 0xffffff, emissiveMap: ind.tex, emissiveIntensity: 0.9, roughness: 0.5 });
    const indQ = (grp: THREE.Group, u: number, y: number, v: number, a: number) => {
      const q = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.17), indMat);
      const [x, z] = this.world(T, u, v);
      q.position.set(x, y, z);
      q.rotation.y = Math.atan2(R.nx, R.nz) + a;
      grp.add(q);
    };
    indQ(lobby, cu, R.y + 2.45, d - 0.07, Math.PI);
    indQ(car, cu, 2.24, cv0 + 0.012, 0);
    // the sliding doors (two panels each)
    const doorGeo = new THREE.BoxGeometry(DOOR_W / 2, 2.12, 0.04);
    const panel = (grp: THREE.Group, y: number, v: number, padTo: number | null) => {
      const out: THREE.Mesh[] = [];
      for (const s of [-1, 1]) {
        const g = doorGeo.clone();
        if (padTo !== null) padGeometry(g, padTo);
        const m = new THREE.Mesh(g, mat('doorSteel', padTo !== null));
        m.rotation.y = Math.atan2(R.nx, R.nz);
        m.userData = { s, y, v };
        grp.add(m);
        out.push(m);
      }
      return out;
    };
    const carDoors = panel(car, 1.06, cv0 + 0.03, null);
    const lobbyDoors = panel(lobby, R.y + 1.06, d - 0.02, null);

    yield;
    // -- the roof (lifted by the building's pad, as the roof is)
    const roof = yield* this.buildRoof(T, solids, r);
    const roofDoors = panel(roof, T.top + 1.06, d - 0.02, T.pad);

    for (const o of [lobby, car, roof]) this.d.scene.add(o);
    setOpening(T, { x: R.x, z: R.z, y: R.y, tx: R.tx, tz: R.tz, hw, h: H });
    T.built = { lobby, roof, car, carDoors, lobbyDoors, roofDoors, ind, indMat, solids, carFloor, lobbyFloor, carFront, lobbyShut, roofShut, guard, others };
    this.doors(T);
    this.stats.built++;
  }

  /** The roof's deck, machine room, AC units, water tank, railing and landing circle. */
  private *buildRoof(T: Tower, solids: Surface[], r: () => number): Generator<void, THREE.Group> {
    const R = T.room, top = T.top, pts = T.pts, n = pts.length / 2;
    const parts = new Map<string, THREE.BufferGeometry[]>();
    const add = (k: string, g: THREE.BufferGeometry) => {
      const q = g.index ? g.toNonIndexed() : g;
      padGeometry(q, T.pad);
      let l = parts.get(k);
      if (!l) parts.set(k, (l = []));
      l.push(q);
    };
    const yaw = Math.atan2(R.nx, R.nz);
    const boxAt = (k: string, x: number, y0: number, z: number, sx: number, sy: number, sz: number, a = yaw, per = 1) => {
      const g = new THREE.BoxGeometry(sx, sy, sz);
      const uv = g.getAttribute('uv'), nn = g.getAttribute('normal'), p = g.getAttribute('position');
      for (let i = 0; i < p.count; i++) {
        const ax = Math.abs(nn.getX(i)), ay = Math.abs(nn.getY(i));
        if (ay > 0.7) uv.setXY(i, p.getX(i) / per, p.getZ(i) / per);
        else if (ax > 0.7) uv.setXY(i, p.getZ(i) / per, p.getY(i) / per);
        else uv.setXY(i, p.getX(i) / per, p.getY(i) / per);
      }
      g.applyMatrix4(new THREE.Matrix4().makeRotationY(a).setPosition(x, y0 + sy / 2, z));
      add(k, g);
    };
    const solidAt = (x: number, z: number, hu: number, hv: number, h: number, a: number, stand = true) => {
      const c = Math.cos(a), s = Math.sin(a);
      const q = new Float32Array(8);
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([p, w], k) => {
        q[k * 2] = x + c * hu * p + s * hv * w;
        q[k * 2 + 1] = z - s * hu * p + c * hv * w;
      });
      const base = this.roofAt(T, x, z);
      solids.push(polySurface('prop', q, base + h, { solid: h, stand, tag: -6 }));
    };
    // the deck: green urethane over the whole roof
    const shape = new THREE.Shape();
    for (let k = 0; k < n; k++) (k ? shape.lineTo(pts[k * 2], -pts[k * 2 + 1]) : shape.moveTo(pts[0], -pts[1]));
    const deck = new THREE.ShapeGeometry(shape);
    deck.rotateX(-Math.PI / 2);
    deck.translate(0, top + 0.025, 0);
    {
      const p = deck.getAttribute('position'), uv = deck.getAttribute('uv');
      for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 3, p.getZ(i) / 3);
    }
    add('roofDeck', deck);
    yield;
    // the railing along the parapet (posts every 2 m, a top rail and a mid rail)
    for (let k = 0; k < n; k++) {
      const ax = pts[k * 2], az = pts[k * 2 + 1], bx = pts[((k + 1) % n) * 2], bz = pts[((k + 1) % n) * 2 + 1];
      const len = Math.hypot(bx - ax, bz - az);
      if (len < 0.5) continue;
      const ex = (bx - ax) / len, ez = (bz - az) / len;
      let nx = -ez, nz = ex;
      if (!inPoly(pts, (ax + bx) / 2 + nx * 0.4, (az + bz) / 2 + nz * 0.4)) (nx = -nx), (nz = -nz);
      const ox = ax + nx * 0.18, oz = az + nz * 0.18;
      const a = Math.atan2(ex, ez);
      for (const h of [0.55, 1.1]) boxAt('railing', ox + ex * len * 0.5, top + h, oz + ez * len * 0.5, 0.05, 0.05, len, a);
      const m = Math.max(1, Math.round(len / 2));
      for (let i = 0; i < m; i++) boxAt('railing', ox + (ex * len * i) / m, top, oz + (ez * len * i) / m, 0.05, 1.15, 0.05, a);
      yield;
    }
    // the lift's machine room over the shaft, its door onto the roof
    const cu = T.cu, v0 = T.v0;
    const [px, pz] = this.world(T, cu, v0 + SHAFT_D / 2);
    const PW = CAR_W + 0.7, PD = SHAFT_D + 0.5, PH = 2.9;
    const pv0 = v0 - 0.1, pvc = pv0 + PD / 2;
    const at = (u: number, v: number) => this.world(T, u, v);
    {
      const [bx, bz] = at(cu, pv0 + PD - 0.06);
      boxAt('wallConcrete|out', bx, top, bz, PW, PH, 0.12);
      for (const s of [-1, 1]) {
        const [sx, sz] = at(cu + s * (PW / 2 - 0.06), pvc);
        boxAt('wallConcrete|out', sx, top, sz, 0.12, PH, PD);
        solidAt(sx, sz, 0.08, PD / 2, PH, yaw, false);
      }
      for (const s of [-1, 1]) {
        const w = (PW - DOOR_W) / 2;
        const [fx, fz] = at(cu + s * (DOOR_W / 2 + w / 2), pv0 + 0.06);
        boxAt('wallConcrete|out', fx, top, fz, w, PH, 0.12);
        solidAt(fx, fz, w / 2, 0.08, PH, yaw, false);
      }
      const [hx, hz] = at(cu, pv0 + 0.06);
      boxAt('wallConcrete|out', hx, top + 2.15, hz, DOOR_W, PH - 2.15, 0.12);
      const [rx, rz] = at(cu, pvc);
      boxAt('roofDeck', rx, top + PH, rz, PW + 0.2, 0.12, PD + 0.2);
      solidAt(...at(cu, pv0 + PD - 0.06), PW / 2, 0.08, PH, yaw, false);
      void px, void pz;
    }
    yield;
    // the water tank on its steel stand, the AC units: in the roof's open parts
    const occupied: [number, number, number][] = [[...at(cu, pvc), Math.max(PW, PD) / 2 + 1.2]];
    const place = (rad: number, tries = 40): [number, number] | null => {
      let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
      for (let k = 0; k < n; k++) (x0 = Math.min(x0, pts[k * 2])), (x1 = Math.max(x1, pts[k * 2])), (z0 = Math.min(z0, pts[k * 2 + 1])), (z1 = Math.max(z1, pts[k * 2 + 1]));
      for (let i = 0; i < tries; i++) {
        const x = x0 + r() * (x1 - x0), z = z0 + r() * (z1 - z0);
        if (!inPoly(pts, x, z) || edgeDist(pts, x, z) < rad + 0.8) continue;
        if (occupied.some(([ox, oz, or]) => Math.hypot(ox - x, oz - z) < or + rad + 0.6)) continue;
        occupied.push([x, z, rad]);
        return [x, z];
      }
      return null;
    };
    // (a landing deck of its own stands here: sim/helipads.ts)
    for (const p of HELIPADS) if (p.roof && inPoly(pts, p.x, p.z)) occupied.push([p.x, p.z, p.r + 1]);
    // the landing circle first (it wants the open middle): 11 floors and more
    let heli = false;
    if (T.floors >= 11) {
      let cx = 0, cz = 0;
      for (let k = 0; k < n; k++) (cx += pts[k * 2]), (cz += pts[k * 2 + 1]);
      cx /= n;
      cz /= n;
      const rad = Math.min(6, edgeDist(pts, cx, cz) - 1);
      if (inPoly(pts, cx, cz) && rad >= 3.5 && !occupied.some(([ox, oz, or]) => Math.hypot(ox - cx, oz - cz) < or + rad)) {
        const g = new THREE.PlaneGeometry(rad * 2, rad * 2);
        g.rotateX(-Math.PI / 2);
        g.rotateY(yaw);
        g.translate(cx, top + 0.04, cz);
        add('heli', g);
        occupied.push([cx, cz, rad]);
        heli = true;
      }
    }
    const tank = place(1.8);
    if (tank) {
      const [x, z] = tank;
      const a = yaw + (r() < 0.5 ? 0 : Math.PI / 2);
      const tw = 2 + Math.floor(r() * 2), td = 2, th = 2;
      for (const [p, q] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const lx = x + Math.cos(a) * (tw / 2 - 0.1) * p + Math.sin(a) * (td / 2 - 0.1) * q, lz = z - Math.sin(a) * (tw / 2 - 0.1) * p + Math.cos(a) * (td / 2 - 0.1) * q;
        boxAt('blackMetal|out', lx, top, lz, 0.1, 0.6, 0.1, a);
      }
      boxAt('blackMetal|out', x, top + 0.5, z, tw + 0.1, 0.1, td + 0.1, a);
      boxAt('tankPanel', x, top + 0.6, z, tw, th, td, a, 1);
      boxAt('steel|out', x + Math.cos(a) * (tw / 2 + 0.05), top, z - Math.sin(a) * (tw / 2 + 0.05), 0.04, 2.7, 0.4, a);
      solidAt(x, z, tw / 2, td / 2, 2.6, a);
    }
    yield;
    // the AC units in a row or two (the big outdoor units of the floors' systems)
    const nAC = 2 + Math.floor(r() * (T.floors > 10 ? 6 : 4));
    const spot = place(1.6);
    if (spot) {
      const a = yaw + (r() < 0.5 ? 0 : Math.PI / 2);
      for (let i = 0; i < nAC; i++) {
        const row = i % 3, col = Math.floor(i / 3);
        const lu = (row - 1) * 1.1, lv = (col - 0.5) * 1.3;
        const x = spot[0] + Math.cos(a) * lu + Math.sin(a) * lv, z = spot[1] - Math.sin(a) * lu + Math.cos(a) * lv;
        if (!inPoly(pts, x, z) || edgeDist(pts, x, z) < 0.9) continue;
        boxAt('blackMetal|out', x, top, z, 1.0, 0.12, 0.8, a);
        boxAt('acUnit', x, top + 0.12, z, 0.95, 1.5, 0.75, a, 0.95);
        solidAt(x, z, 0.5, 0.4, 1.62, a);
      }
    }
    yield;
    // a few small split units along an edge (the shops' own)
    for (let i = 0; i < 3; i++) {
      const s = place(0.6, 20);
      if (!s) continue;
      const a = yaw + r() * Math.PI;
      boxAt('acUnit', s[0], top, s[1], 0.85, 0.65, 0.32, a, 0.85);
      solidAt(s[0], s[1], 0.43, 0.17, 0.65, a);
    }
    yield;
    const group = new THREE.Group();
    for (const [k, list] of parts) {
      const geo = mergeGeometries(list)!;
      geo.computeBoundingSphere();
      if (geo.boundingSphere) geo.boundingSphere.radius += Math.abs(T.pad) + 1;
      const [key, out] = k.split('|');
      const m = new THREE.Mesh(geo, out ? mat(key, true) : mat(key));
      m.receiveShadow = true;
      m.castShadow = k !== 'roofDeck' && k !== 'heli';
      group.add(m);
      for (const q of list) q.dispose();
      yield;
    }
    group.userData.heli = heli;
    group.name = `towerRoof:${T.name}`;
    return group;
  }

  private drop(T: Tower) {
    const b = T.built;
    if (!b) return;
    setOpening(T, null);
    for (const o of [b.lobby, b.car, b.roof]) {
      this.d.scene.remove(o);
      o.traverse((q) => (q as THREE.Mesh).geometry?.dispose());
    }
    b.ind.tex.dispose();
    b.indMat.dispose();
    if (this.inCar === T) this.inCar = null;
    T.built = null;
    // the car goes back down while no one is looking
    T.car = { y: T.room.y, state: 'open', doorK: 1, at: 0, t: 0, dur: 0, from: 0, to: 0, queued: 0 };
    this.stats.dropped++;
  }

  /** The roofs over climb's reach, the lobby's and the shaft's walls, the car's floor. */
  surfacesNear(x: number, z: number): Surface[] {
    const out: Surface[] = [];
    for (const T of this.towers) {
      const b = T.built;
      if (!b || Math.abs(T.room.x - x) > 60 || Math.abs(T.room.z - z) > 60) continue;
      for (const s of b.solids) out.push(s);
      out.push(b.carFloor, b.lobbyFloor);
      if (T.car.doorK < 0.9) out.push(b.carFront);
      if (!(T.car.at === 0 && T.car.doorK > 0.9 && T.car.state === 'open')) out.push(b.lobbyShut);
      if (!(T.car.at === 1 && T.car.doorK > 0.9 && T.car.state === 'open')) out.push(b.roofShut);
      if (T.top > CLIMB_MAX_TOP) out.push(this.roofSurface(T));
    }
    return out;
  }

  private roofSurf = new Map<number, Surface>();
  private roofSurface(T: Tower) {
    let s = this.roofSurf.get(T.key);
    if (!s) {
      const pts = T.pts;
      let rise = 0;
      for (let k = 0; k < pts.length; k += 2) rise = Math.max(rise, terrainT(pts[k], pts[k + 1]) - T.pad);
      s = polySurface('roof', pts, T.top, terrainOn() ? { tag: -1, pad: T.pad, gate: rise > 0.05 ? rise + 0.1 : undefined } : { tag: -1 });
      this.roofSurf.set(T.key, s);
    }
    return s;
  }

  // ------------------------------------------------------------------ each frame
  update(dt: number, pv: Float32Array, camera: THREE.Camera) {
    const px = pv[0], pz = pv[2];
    if (Math.hypot(px - this.planAt[0], pz - this.planAt[1]) > 20) {
      this.planAt = [px, pz];
      this.planNear(px, pz);
    }
    let built = 0, want: Tower | null = null, wd = BUILD_R;
    for (const T of this.towers) {
      const dist = Math.hypot(T.room.x - px, T.room.z - pz);
      if (T.built && dist > DROP_R && this.inCar !== T) this.drop(T);
      if (T.built) built++;
      else if (dist < wd) (want = T), (wd = dist);
    }
    if (!this.stepJob(px, pz) && want) {
      if (built >= MAX_BUILT) {
        let far: Tower | null = null, fd = wd;
        for (const T of this.towers) {
          const dd = Math.hypot(T.room.x - px, T.room.z - pz);
          if (T.built && T !== this.inCar && dd > fd) (far = T), (fd = dd);
        }
        if (far) this.drop(far), built--;
      }
      if (built < MAX_BUILT) this.job = { T: want, g: this.build(want) };
    }
    // the doorways in the core's walls
    const g: number[] = [];
    for (const T of this.towers) {
      if (!T.built) continue;
      const R = T.room;
      g.push(...this.world(T, R.du - R.door / 2, 0), ...this.world(T, R.du + R.door / 2, 0), R.y + 2.25);
    }
    this.d.gaps(g);
    // the lifts
    const feet = this.d.climb.feet;
    const rode = this.inCar, below = level.y < -0.5 || level.place === 'station' || level.place === 'aloft';
    this.inCar = null;
    for (const T of this.towers) {
      if (!T.built) continue;
      // (on the car's floor as it was: at a few frames a second it moves metres in one)
      const was = T.car.y - T.room.y;
      this.stepCar(T, dt);
      const [u, v] = this.local(T, px, pz);
      const inBox = Math.abs(u - T.cu) < CAR_W / 2 && v > T.v0 && v < T.v0 + SHAFT_D;
      const inCar = inBox && !below && (rode === T || Math.abs(feet - was) < 0.6) && Math.abs(feet - was) < 1.5;
      if (inCar) this.inCar = T;
      if (inCar && T.car.state !== 'open') this.d.climb.settle(px, pz, T.car.y - T.room.y + 0.05);
      this.doors(T);
    }
    this.hints(dt, px, pz, feet);
  }

  private stepCar(T: Tower, dt: number) {
    const c = T.car, b = T.built!;
    const ground = T.room.y, roof = T.roofY + T.room.y;
    switch (c.state) {
      case 'open':
        c.doorK = Math.min(1, c.doorK + dt / 0.9);
        if (c.queued && c.doorK >= 1) {
          c.t += dt;
          if (c.t > 0.4) c.state = 'closing';
        }
        break;
      case 'closing':
        if (c.doorK === 1) this.d.sound('psd_close', 0.35);
        c.doorK = Math.max(0, c.doorK - dt / 1.0);
        if (c.doorK <= 0) {
          c.state = 'run';
          c.from = c.y;
          c.to = c.queued > 0 ? roof : ground;
          c.t = 0;
          // a short ride: a few seconds however tall (the indicator counts the floors by)
          c.dur = Math.min(9, 3 + Math.abs(c.to - c.from) / 12);
          c.queued = 0;
        }
        break;
      case 'run': {
        c.t += dt;
        const k = Math.min(1, c.t / c.dur);
        const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        c.y = c.from + (c.to - c.from) * e;
        if (k >= 1) {
          c.state = 'opening';
          c.at = c.to > ground + 1 ? 1 : 0;
          this.d.sound('psd_open', 0.35);
        }
        break;
      }
      case 'opening':
        c.doorK = Math.min(1, c.doorK + dt / 1.0);
        if (c.doorK >= 1) {
          c.state = 'open';
          c.t = 0;
        }
        break;
    }
    b.car.position.y = c.y;
    b.carFloor.top = c.y - T.room.y;
    b.carFloor.level = c.y + 0.01;
    b.carFront.top = c.y - T.room.y + CAR_H;
    const up = c.state === 'run' ? Math.sign(c.to - c.from) : 0;
    const f = c.y - ground;
    const label = c.state !== 'run' && c.at === 1 ? 'R' : String(Math.max(1, Math.min(T.floors, 1 + Math.floor((f + 0.5) / 3.4))));
    const key = `${label}${up}`;
    if (b.ind.tex.userData.k !== key) {
      b.ind.tex.userData.k = key;
      b.ind.set(label, up);
    }
  }

  /** The door panels where the car is (open by doorK), shut elsewhere. */
  private doors(T: Tower) {
    const b = T.built!, c = T.car, R = T.room;
    const slide = (list: THREE.Mesh[], k: number, y: number) => {
      for (const m of list) {
        const { s, v } = m.userData as { s: number; v: number };
        const u = T.cu + s * (DOOR_W / 4 + (k * DOOR_W) / 2 * 0.95);
        const [x, z] = this.world(T, u, v);
        m.position.set(x, y, z);
      }
    };
    slide(b.carDoors, c.doorK, 1.06);
    slide(b.lobbyDoors, c.at === 0 && c.state !== 'run' ? c.doorK : 0, R.y + 1.06);
    slide(b.roofDoors, c.at === 1 && c.state !== 'run' ? c.doorK : 0, T.top + 1.06);
  }

  private hints(dt: number, px: number, pz: number, feet: number) {
    this.hintT -= dt;
    for (const T of this.towers) {
      if (!T.built) continue;
      T.greetT -= dt;
      const [u, v] = this.local(T, px, pz);
      const inLobby = Math.abs(u) < T.room.hw && v > 0 && v < T.v0 && feet < 1 && level.room();
      if (inLobby && T.greetT <= 0) {
        T.greetT = 40;
        this.d.toast(`${T.name} · 경비: "${['어디 가세요? …네, 들어가세요.', '옥상은 관계자 외 출입 금지인데… 알아서 하세요.', '엘리베이터는 안쪽입니다.'][T.key % 3]}"`, 2400);
      }
    }
    if (this.hintT > 0) return;
    const L = this.landing(px, pz);
    if (this.inCar && this.inCar.car.state === 'open') {
      this.hintT = 6;
      this.d.toast(this.inCar.car.at === 0 ? '엘리베이터 · E: 옥상으로' : '엘리베이터 · E: 1층으로', 1800);
    } else if (L && L.T.car.at !== L.level) {
      this.hintT = 6;
      this.d.toast('엘리베이터 · E: 부르기', 1600);
    }
  }

  /** At a landing door (the lobby's or the roof's) of a built tower. */
  private landing(px: number, pz: number): { T: Tower; level: 0 | 1 } | null {
    const feet = this.d.climb.feet;
    if (level.y < -0.5 || level.place === 'station' || level.place === 'aloft') return null; // (the station's under the lobby)
    for (const T of this.towers) {
      if (!T.built) continue;
      const [u, v] = this.local(T, px, pz);
      if (Math.abs(u - T.cu) > 1.1 || v > T.v0 + 0.1 || v < T.v0 - 1.8) continue;
      if (level.room()) return { T, level: 0 };
      const [x, z] = this.world(T, T.cu, T.v0);
      if (Math.abs(feet - this.roofAt(T, x, z)) < 0.8) return { T, level: 1 };
    }
    return null;
  }

  // ------------------------------------------------------------------ E
  interact(px: number, pz: number): boolean {
    if (!this.d.free()) return false;
    const C = this.inCar;
    if (C) {
      if (C.car.state !== 'open') return true;
      C.car.queued = C.car.at === 0 ? 1 : -1;
      C.car.t = 0;
      this.stats.rides++;
      this.d.toast(C.car.at === 0 ? '옥상으로 올라갑니다' : '1층으로 내려갑니다', 1500);
      return true;
    }
    const L = this.landing(px, pz);
    if (!L) return false;
    const c = L.T.car;
    if (c.at === L.level && c.state === 'open') return true;
    if (c.state === 'open' && !c.queued) {
      c.queued = L.level === 1 ? 1 : -1;
      c.t = 0;
      this.stats.calls++;
      this.d.toast('엘리베이터를 불렀습니다', 1400);
    }
    return true;
  }

  walkers(px: number, pz: number): Walker[] {
    const out: Walker[] = [];
    for (const T of this.towers) if (T.built?.guard && Math.abs(T.room.x - px) < 50 && Math.abs(T.room.z - pz) < 50) out.push(T.built.guard);
    const h = this.d.hour(), t = performance.now() / 4000;
    for (const T of this.towers)
      for (const o of T.built?.others ?? []) {
        const r = Math.hypot(o.x - px, o.z - pz);
        if (h < o.from || h > o.to || r > 40) continue;
        // (they step aside for the player)
        const k = r < 0.65 && r > 1e-3 ? 0.65 / r : 1;
        o.w.x = px + (o.x - px) * k, o.w.z = pz + (o.z - pz) * k;
        if (o.w.upper) o.w.upper.u = (t * 0.6 + o.w.seed) % 1;
        out.push(o.w);
      }
    return out;
  }

  /** The camera kept in the car while riding, in the lobby while in it. */
  cameraClamp(cam: THREE.Vector3, target: THREE.Vector3) {
    if (level.y < -0.5 || level.place === 'station') return Infinity;
    for (const T of this.towers) {
      if (!T.built) continue;
      const [tu, tv] = this.local(T, target.x, target.z);
      const inCar = this.inCar === T;
      const inLobby = !inCar && Math.abs(tu) < T.room.hw - 0.05 && tv > 0.05 && tv < T.v0 && target.y < T.room.y + LOBBY_H;
      if (!inCar && !inLobby) continue;
      const m = 0.18;
      const [lo, hi, vlo, vhi, ytop] = inCar
        ? [T.cu - CAR_W / 2 + m, T.cu + CAR_W / 2 - m, T.v0 - 1.2, T.v0 + SHAFT_D - m, T.car.y + CAR_H - 0.15]
        : [-T.room.hw + m, T.room.hw - m, m, T.v0 - m, T.room.y + LOBBY_H - 0.2];
      const [cu, cv] = this.local(T, cam.x, cam.z);
      const du = cu - tu, dv = cv - tv, dy = cam.y - target.y;
      let k = 1;
      const lim = (a: number, d: number, l: number, h: number) => {
        if (d > 1e-6 && a + d * k > h) k = Math.max(0, (h - a) / d);
        if (d < -1e-6 && a + d * k < l) k = Math.max(0, (l - a) / d);
      };
      lim(tu, du, lo, hi);
      lim(tv, dv, vlo, vhi);
      lim(target.y, dy, -10, ytop);
      if (k < 1) cam.set(target.x + (cam.x - target.x) * k, target.y + dy * k, target.z + (cam.z - target.z) * k);
      return Math.hypot(cam.x - target.x, cam.y - target.y, cam.z - target.z);
    }
    return Infinity;
  }

  // ------------------------------------------------------------------ debug
  list(px: number, pz: number, r = 200) {
    return this.towers
      .map((T, k) => ({ k, name: T.name, top: +T.top.toFixed(1), floors: T.floors, pad: +T.pad.toFixed(2), built: !!T.built, heli: !!T.built?.roof.userData.heli, car: T.car.state, at: T.car.at, dist: Math.round(Math.hypot(T.room.x - px, T.room.z - pz)) }))
      .filter((q) => q.dist < r)
      .sort((a, b) => a.dist - b.dist);
  }

  /** Debug: plan every tall building within r of (x, z). */
  planAll(x: number, z: number, r = 1500) {
    for (let gx = -r; gx <= r; gx += PLAN_R * 1.4) for (let gz = -r; gz <= r; gz += PLAN_R * 1.4) this.planNear(x + gx, z + gz);
    return { looked: this.stats.looked, towers: this.towers.length, unfit: this.stats.unfit };
  }

  /** Debug: stood in tower k's lobby, facing the lift (built at once). */
  goto(k: number) {
    const T = this.towers[k];
    if (!T) return null;
    if (!T.built) atOnce(this.build(T));
    const [x, z] = this.world(T, T.cu, T.v0 - 1.0);
    // (on the lobby's floor: climb.put would stand him on the roof over it)
    this.d.game.place_player(x, z, Math.atan2(T.room.nx, T.room.nz), 0);
    this.d.climb.settle(x, z, 0.2);
    return { k, name: T.name, x: +x.toFixed(2), z: +z.toFixed(2), top: T.top, roofY: +T.roofY.toFixed(2), floors: T.floors, door: this.world(T, T.room.du, -1.2).map((v) => +v.toFixed(2)) };
  }

  /** Debug: into tower k's car (it must be down and open). */
  board(k: number) {
    const T = this.towers[k];
    if (!T?.built) return null;
    const [x, z] = this.world(T, T.cu, T.v0 + 0.06 + CAR_D / 2);
    this.d.game.place_player(x, z, Math.atan2(-T.room.nx, -T.room.nz), 0);
    return { x, z };
  }

  state() {
    const C = this.inCar;
    return { inCar: C ? { name: C.name, y: +(C.car.y - C.room.y).toFixed(2), state: C.car.state, at: C.car.at, roofY: +C.roofY.toFixed(2) } : null, standing: this.towers.filter((T) => T.built).length, ...this.stats };
  }
}
