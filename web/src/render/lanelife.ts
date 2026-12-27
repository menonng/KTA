// What fills a lane of shops, made for every such lane by rule: the kitchens' silver ducts up the
// sides of the houses, the slack bundles and house drops hung off each pole, strings of bulbs from
// wall to wall, paintings on the blank ground floors. 어울마당로 had them by hand (render/redroad.ts);
// here they follow from the shops, the walls and the poles, so nothing names a street, but for how
// often a wall is painted (MURALS).
//
// After photographs, looked at only (docs (127)): the clothes street in the rain (cables as thick
// as an arm, a pole with three boxes and its coil), the painted lane below the university
// (cement-block walls painted from the kerb to the coping), the crossing at night (bulbs along the
// eaves and over the street). How often each thing comes is an estimate.
//
// A square of 48 m is worked out once, about a millisecond a frame, and drawn as one mesh; the
// cables go with the kit's own (kit/wires.ts). 높음·최상; `?nolanelife`: off.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Game } from '../wasm/kta_wasm.js';
import type { AlleyKit } from './kit/alley';
import { look, walls, type Bld, type Look, type Wall } from './kit/facade';
import { STRIDE, type KitLayer } from './kit/layer';
import { T as KT } from './kit/parts';
import { groundClear, groundPlanAt } from './groundfloor';
import { massesOf, topAt } from './massing';
import { BLD_HEAD, storeysAt } from './storey';
import { padGeometry, padOf } from './terrain';
import { MURAL_N, paintMurals } from './murals';

const CELL = 48;
const HUGE = 512; // the core's ground cells (facade_cell)

/** Lanes known for their painted walls: middle line, reach, share of the blank walls painted.
 * 와우산로22길 ("홍대 벽화거리"): city news 2026-09 with its photographs. */
const MURALS: { line: [number, number][]; reach: number; share: number }[] = [
  { line: [[-118, 927], [-118, 822], [-113, 744], [-113, 657], [-126, 574]], reach: 13, share: 0.9 },
];
/** Round the university the odd wall is painted too; elsewhere hardly any. */
const QUARTER = { x: -200, z: 560, r: 520, share: 0.3 };
const ELSEWHERE = 0.03;

/** Trades with a kitchen under a duct, and those that hang bulbs over the street. */
const KITCHEN = new Set(['restaurant', 'baekban', 'korean', 'gukbap', 'food', 'chinese', 'mala', 'noodle', 'snack', 'tteokbokki', 'burger', 'bbq', 'pocha', 'hof', 'izakaya', 'chicken', 'pizza', 'japanese', 'ramen', 'vietnamese', 'thai', 'western', 'italian', 'mexican']);
const EVENING = new Set(['bbq', 'pocha', 'hof', 'bar', 'izakaya', 'chicken', 'club', 'pizza', 'mexican', 'western', 'italian', 'brunch', 'cafe']);

export interface LaneShop { g: { x: number; z: number; yaw: number; w: number; y?: number; h?: number }; cat: string }
interface House extends Bld { w: Wall[]; lk: Look }
interface Seg { kind: number; half: number; ax: number; az: number; bx: number; bz: number; road: number }

const frac = (v: number) => v - Math.floor(v);
const hash = (x: number, z: number, s: number) => frac(Math.sin(x * 12.9898 + z * 78.233 + s * 37.719) * 43758.5453);
const UPY = new THREE.Vector3(0, 1, 0);
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const toLine = (x: number, z: number, ax: number, az: number, bx: number, bz: number) => {
  const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
  const t = l2 > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)) : 0;
  return Math.hypot(ax + dx * t - x, az + dz * t - z);
};
const inside = (x: number, z: number, p: ArrayLike<number>) => {
  let c = false;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if (p[i + 1] > z !== p[j + 1] > z && x < ((p[j] - p[i]) * (z - p[i + 1])) / (p[j + 1] - p[i + 1]) + p[i]) c = !c;
  return c;
};

/** The picture, 512 x 128: the duct's rings, painted steel, black rubber; tarpaulins. */
const TILES = { duct: [0, 0, 128, 128], steel: [128, 0, 64, 128], dark: [192, 0, 64, 128], blue: [256, 0, 64, 128], grey: [320, 0, 64, 128], stripe: [384, 0, 64, 128], orange: [448, 0, 64, 128] } as const;
type Tile = keyof typeof TILES;
function metal() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const g = c.getContext('2d')!;
  let s = 11;
  const rnd = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
  g.fillStyle = 'rgb(166,170,172)';
  g.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 8) {
    g.fillStyle = 'rgba(66,70,74,0.5)';
    g.fillRect(0, y, 128, 1.5);
    g.fillStyle = 'rgba(236,239,241,0.55)';
    g.fillRect(0, y + 1.5, 128, 1.5);
  }
  g.fillStyle = 'rgb(118,122,124)';
  g.fillRect(128, 0, 64, 128);
  g.fillStyle = 'rgb(30,30,32)';
  g.fillRect(192, 0, 64, 128);
  // tarpaulins: worn blue, grey green, awning stripes, the orange hem of a wind screen
  (['rgb(44,82,122)', 'rgb(98,108,102)', 'rgb(206,200,186)', 'rgb(206,98,34)'] as const).forEach((col, k) => {
    g.fillStyle = col;
    g.fillRect(256 + k * 64, 0, 64, 128);
    if (k === 2) for (let x = 0; x < 64; x += 16) (g.fillStyle = 'rgb(122,46,38)'), g.fillRect(384 + x, 0, 8, 128);
    for (let i = 0; i < 26; i++) {
      g.fillStyle = `rgba(${rnd() < 0.55 ? '20,20,22' : '240,238,230'},${0.04 + rnd() * 0.09})`;
      g.fillRect(256 + k * 64 + rnd() * 60, 0, 1 + rnd() * 5, 128);
    }
  });
  for (let i = 0; i < 170; i++) {
    const x = rnd() * 512, y = rnd() * 128, r = 3 + rnd() * 16, q = g.createRadialGradient(x, y, 0, x, y, r);
    q.addColorStop(0, `rgba(92,72,50,${0.4 * rnd()})`);
    q.addColorStop(1, 'rgba(92,72,50,0)');
    g.fillStyle = q;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
function on(g: THREE.BufferGeometry, t: Tile) {
  const q = g.index ? g.toNonIndexed() : g;
  const [x, y, w, h] = TILES[t], uv = q.getAttribute('uv') as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (x + 1 + frac(uv.getX(i) * 0.999) * (w - 2)) / 512, 1 - (y + 1 + (1 - uv.getY(i)) * (h - 2)) / 128);
  return q;
}
const rod = (r: number, a: THREE.Vector3, b: THREE.Vector3, seg = 10, open = false) => {
  const d = b.clone().sub(a), l = d.length();
  return new THREE.CylinderGeometry(r, r, l, seg, 1, open).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UPY, d.normalize())).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
};

/** Who sits under a tarpaulin on a steel frame, and how often (을지로; docs (129)). */
const TARP: Record<string, number> = { hof: 0.34, pocha: 0.45, bbq: 0.18, chicken: 0.12, print: 0.4, tools: 0.6, lighting: 0.35, fabric: 0.3, kitchen: 0.45, mart: 0.35 };

interface Cell { group: THREE.Group; n: { ducts: number; murals: number; strings: number; tarps: number } }

export class LaneLife {
  readonly group = new THREE.Group();
  /** Where things were put (debug): kind, x, z and the way they face. */
  readonly spots: [string, number, number, number, number][] = [];
  readonly stats = { cells: 0, ducts: 0, murals: 0, strings: 0, tarps: 0, poles: 0, drops: 0, buildMs: 0, maxSliceMs: 0, tris: 0 };
  private big = new Map<string, Map<string, House[]>>();
  private shops = new Map<string, LaneShop[]>();
  private done = new Map<string, Cell>();
  private shown = new Set<string>();
  private queue: string[] = [];
  private work: Generator<void, Cell, void> | null = null;
  private workKey = '';
  private at = [Infinity, Infinity];
  private frame = 0;
  private poles = new Map<string, [number, number, number]>();
  private ways = new Map<string, Seg[]>();
  private iron: THREE.MeshStandardMaterial;
  private bulbs: THREE.MeshStandardMaterial;
  private vinyl: THREE.MeshStandardMaterial;
  private paint: THREE.MeshStandardMaterial | null = null;

  constructor(private game: Game, scene: THREE.Scene, private night: { value: number }, shops: readonly LaneShop[], private kit: { layer: KitLayer; alley: AlleyKit }, private o: { ring: number; shadows: boolean; mural: number }) {
    this.group.name = 'surface:lanelife';
    for (const s of shops) {
      const k = this.key(s.g.x, s.g.z), a = this.shops.get(k);
      if (a) a.push(s);
      else this.shops.set(k, [s]);
    }
    this.iron = new THREE.MeshStandardMaterial({ map: metal(), roughness: 0.55, metalness: 0.35 });
    this.vinyl = new THREE.MeshStandardMaterial({ color: 0xdfe6e6, transparent: true, opacity: 0.2, roughness: 0.12, metalness: 0, side: THREE.DoubleSide, depthWrite: false });
    this.bulbs = new THREE.MeshStandardMaterial({ color: 0xe8dcc2, emissive: 0xffc27a, emissiveIntensity: 0, roughness: 0.3 });
    void paintMurals(o.mural).then((map) => (this.paint = new THREE.MeshStandardMaterial({ map, alphaTest: 0.5, roughness: 0.88, metalness: 0 })));
    scene.add(this.group);
  }

  private key = (x: number, z: number) => `${Math.floor(x / CELL)},${Math.floor(z / CELL)}`;

  /** The houses whose middle lies in a square. */
  private houses(cx: number, cz: number): House[] {
    const out: House[] = [];
    // (a square may lie across two of the core's cells)
    const seen = new Set<string>();
    for (const x of [cx * CELL, (cx + 1) * CELL - 0.1])
      for (const z of [cz * CELL, (cz + 1) * CELL - 0.1]) {
        const k = `${Math.floor(x / HUGE)},${Math.floor(z / HUGE)}`;
        if (seen.has(k)) continue;
        seen.add(k);
        out.push(...(this.bigCell(k).get(`${cx},${cz}`) ?? []));
      }
    return out;
  }
  private bigCell(k: string) {
    let m = this.big.get(k);
    if (m) return m;
    m = new Map();
    const [gx, gz] = k.split(',').map(Number);
    const d = this.game.facade_cell(gx, gz), rd = this.game.wall_roads(gx, gz), masses = massesOf(this.game, gx, gz);
    for (let o = 0, wi = 0; o < d.length; ) {
      const id = d[o], n = d[o + 1];
      const b = { id, n, road: new Uint8Array(n), h: d[o + 2], seed: d[o + 3], zone: Math.floor(d[o + 3] / 8192), kind: d[o + 4], style: d[o + 5], ...storeysAt(d, o), gf: groundPlanAt(d, o), pts: new Float32Array(n * 2), shop: new Uint8Array(n), mass: masses.get(id), cx: 0, cz: 0, r: 0 } as unknown as House;
      o += BLD_HEAD;
      for (let i = 0; i < n; i++, o += 3) {
        b.pts[i * 2] = d[o];
        b.pts[i * 2 + 1] = d[o + 1];
        b.shop[i] = d[o + 2];
        b.road![i] = rd[wi++] & 7;
        b.cx += d[o] / n;
        b.cz += d[o + 1] / n;
      }
      const key = this.key(b.cx, b.cz), a = m.get(key);
      if (a) a.push(b);
      else m.set(key, [b]);
    }
    this.big.set(k, m);
    return m;
  }
  private houseAt(x: number, z: number): House | null {
    const cx = Math.floor(x / CELL), cz = Math.floor(z / CELL);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const b of this.houses(cx + i, cz + j)) if (inside(x, z, b.pts)) return b;
    return null;
  }

  private roads(key: string): Seg[] {
    let s = this.ways.get(key);
    if (s) return s;
    const [cx, cz] = key.split(',').map(Number);
    const a = this.game.roads_near((cx + 0.5) * CELL, (cz + 0.5) * CELL, 170);
    s = [];
    for (let i = 0; i < a.length; ) {
      const kind = a[i] & 15, half = a[i + 1] / 2, n = a[i + 2], p = i + 3;
      i += 3 + n * 2;
      const road = hash(a[p] + a[p + n * 2 - 2], a[p + 1] + a[p + n * 2 - 1], 1); // (the same number from every square)
      for (let q = 0; q + 1 < n; q++) s.push({ kind, half, ax: a[p + q * 2], az: a[p + q * 2 + 1], bx: a[p + q * 2 + 2], bz: a[p + q * 2 + 3], road });
    }
    this.ways.set(key, s);
    return s;
  }
  private shopsBy(x: number, z: number, r: number, f: (s: LaneShop) => boolean) {
    const cx = Math.floor(x / CELL), cz = Math.floor(z / CELL), out: LaneShop[] = [];
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const s of this.shops.get(`${cx + i},${cz + j}`) ?? []) if (Math.hypot(s.g.x - x, s.g.z - z) < r && f(s)) out.push(s);
    return out;
  }

  private *build(key: string): Generator<void, Cell, void> {
    const [cx, cz] = key.split(',').map(Number);
    const cell: Cell = { group: new THREE.Group(), n: { ducts: 0, murals: 0, strings: 0, tarps: 0 } };
    const clear: THREE.BufferGeometry[] = [];
    const segs = this.roads(key);
    const iron: THREE.BufferGeometry[] = [], glow: THREE.BufferGeometry[] = [], art: THREE.BufferGeometry[] = [];
    const lane = (x: number, z: number) => {
      let best = 99, kind = 0;
      for (const s of segs) {
        const d = toLine(x, z, s.ax, s.az, s.bx, s.bz) - s.half;
        if (d < best) (best = d), (kind = s.kind);
      }
      return { d: best, kind };
    };
    const kitchens = this.shopsBy((cx + 0.5) * CELL, (cz + 0.5) * CELL, 60, (s) => KITCHEN.has(s.cat));
    for (const b of this.houses(cx, cz)) {
      const pad = padOf(b.pts);
      const add = (g: THREE.BufferGeometry, t: Tile) => {
        const q = on(g, t);
        padGeometry(q, pad);
        iron.push(q);
      };
      // ---- ducts, one for a kitchen or two
      if (b.h < 27) {
        let want = 0;
        for (const s of kitchens) {
          const nx = Math.sin(s.g.yaw), nz = Math.cos(s.g.yaw);
          if ((inside(s.g.x - nx, s.g.z - nz, b.pts) || inside(s.g.x + nx, s.g.z + nz, b.pts)) && hash(s.g.x, s.g.z, 5) < 0.62) want++;
        }
        if (want) {
          b.w ??= walls(b);
          const spots: { w: Wall; u: number; v: number }[] = [];
          for (const w of b.w) {
            if (w.len < 1.9 || w.gable) continue;
            const shop = b.shop[w.i] === 1;
            for (const u of w.len > 7 && !shop ? [0.45, w.len / 2, w.len - 0.45] : [0.45, w.len - 0.45]) {
              // (the projecting signs keep the first end of a shop front, and both on a pedestrian one)
              if (shop && (u < 1 || b.road![w.i] === 5 || w.len < 6)) continue;
              const x = w.ax + ((w.bx - w.ax) * u) / w.len, z = w.az + ((w.bz - w.az) * u) / w.len;
              if (this.game.contact_at(x + w.nx * 0.55, z + w.nz * 0.55, 0.2)[0] === 1) continue;
              const l = lane(x + w.nx, z + w.nz);
              spots.push({ w, u, v: (shop ? 0.45 : 1) + (l.d < 7 ? 1.1 : 0) + 0.8 * hash(x, z, 7) });
            }
          }
          spots.sort((p, q) => q.v - p.v);
          for (const { w, u } of spots.slice(0, Math.min(3, want))) {
            const tx = (w.bx - w.ax) / w.len, tz = (w.bz - w.az) / w.len, x0 = w.ax + tx * u, z0 = w.az + tz * u;
            const r = 0.13 + 0.11 * hash(x0, z0, 9), off = r + 0.1, turn = u < w.len / 2 ? 1 : -1;
            const at = (y: number, o = off, a = 0) => V(x0 + tx * a * turn + w.nx * o, y, z0 + tz * a * turn + w.nz * o);
            const foot = 2.75 + 0.7 * hash(x0, z0, 10), top = topAt(b.mass, b.pts, b.h, x0 - w.nx * 0.4, z0 - w.nz * 0.4) + 0.6 + 0.8 * hash(x0, z0, 11);
            if (top - foot < 1.5) continue;
            // the fan's box under it, the pipe with its straps, the cowl bent over the roof's edge
            add(new THREE.BoxGeometry(0.52, 0.5, 0.42).rotateY(Math.atan2(w.nx, w.nz)).translate(at(foot, 0.24).x, foot - 0.2, at(foot, 0.24).z), 'steel');
            for (let y = foot; y < top; y += 1.9) {
              add(rod(r, at(y), at(Math.min(top, y + 1.9)), 12, true), 'duct');
              if (y > foot) add(rod(r * 1.09, at(y - 0.03), at(y + 0.03), 12, true), 'steel');
            }
            add(rod(r, at(top - 0.03), at(top + 0.27, off, 0.33), 10, true), 'duct');
            add(rod(r * 1.14, at(top + 0.2, off, 0.25), at(top + 0.23, off, 0.6), 10, true), 'duct');
            cell.n.ducts++;
            this.spots.push(['duct', x0, z0, w.nx, w.nz]);
          }
          yield;
        }
      }
      // ---- paintings on the blank ground floors
      if (!this.paint) continue;
      const named = MURALS.find((q) => q.line.some((p, i) => i > 0 && toLine(b.cx, b.cz, ...q.line[i - 1], ...p) < q.reach + 10));
      const share = named ? named.share : Math.hypot(b.cx - QUARTER.x, b.cz - QUARTER.z) < QUARTER.r ? QUARTER.share : ELSEWHERE;
      b.w ??= walls(b);
      for (const w of b.w) {
        if (b.shop[w.i] !== 0 || w.len < 3.4 || hash(w.ax, w.az, 22) > share) continue;
        const mx = (w.ax + w.bx) / 2, mz = (w.az + w.bz) / 2, l = lane(mx + w.nx, mz + w.nz);
        if (l.d > 4 || (l.kind !== 4 && l.kind !== 5 && l.kind !== 6)) continue;
        if (named && !named.line.some((p, i) => i > 0 && toLine(mx, mz, ...named.line[i - 1], ...p) < named.reach)) continue;
        b.lk ??= look(b);
        // the longest stretch without a window or a door
        let u0 = 0, best = [0, 0];
        for (let u = 0.15; u <= w.len - 0.15 + 0.01; u += 0.25) {
          if (groundClear(b, b.lk, { i: w.i, shop: false }, w.u0 + u, 0.22) && this.game.contact_at(w.ax + ((w.bx - w.ax) * u) / w.len + w.nx * 0.35, w.az + ((w.bz - w.az) * u) / w.len + w.nz * 0.35, 0.1)[0] !== 1) {
            if (u - u0 > best[1] - best[0]) best = [u0, u];
          } else u0 = u + 0.25;
        }
        const len = Math.min(best[1] - best[0], 9.5), top = Math.min(b.lk.groundH - 0.3, b.h - 0.3, 3.1);
        if (len < 2 || top < 1.6) continue;
        const um = (best[0] + best[1]) / 2, x = w.ax + ((w.bx - w.ax) * um) / w.len, z = w.az + ((w.bz - w.az) * um) / w.len;
        const y0 = Math.max(0, this.game.ground_y(x + w.nx * 0.5, z + w.nz * 0.5)) + 0.06, hgt = top - y0;
        const g = new THREE.PlaneGeometry(len, hgt), n = Math.floor(hash(x, z, 23) * MURAL_N), uv = g.getAttribute('uv') as THREE.BufferAttribute;
        // (cut, not squeezed: the pictures are three times as wide as high)
        const cut = Math.min(1, len / (hgt * 3)), off = (1 - cut) * hash(x, z, 24), cy = Math.min(1, (hgt * 3) / len);
        for (let i = 0; i < 4; i++) uv.setXY(i, off + uv.getX(i) * cut, 1 - (n + 1 - uv.getY(i) * cy) / MURAL_N);
        g.rotateY(Math.atan2(w.nx, w.nz)).translate(x + w.nx * 0.035, y0 + hgt / 2, z + w.nz * 0.035);
        padGeometry(g, pad);
        art.push(g.toNonIndexed());
        cell.n.murals++;
        this.spots.push(['mural', x, z, w.nx, w.nz]);
      }
      yield;
    }
    if (this.paint) yield* this.yardWall(cx, cz, segs, iron, art, cell);
    // ---- tarpaulins on steel frames over the pavement, with clear wind screens at the bars' ends
    for (const s of this.shops.get(key) ?? []) {
      const p = TARP[s.cat];
      if (!p || hash(s.g.x, s.g.z, 51) > p || s.g.w < 2) continue;
      const g = s.g;
      let nx = Math.sin(g.yaw), nz = Math.cos(g.yaw);
      if (this.game.contact_at(g.x + nx * 0.7, g.z + nz * 0.7, 0.3)[0] !== 0) (nx = -nx), (nz = -nz);
      const l = lane(g.x + nx * 1.7, g.z + nz * 1.7);
      if (l.kind !== 4 && l.kind !== 5 && l.kind !== 6) continue;
      let wall = 0.6;
      while (wall > -0.6 && this.game.contact_at(g.x + nx * (wall - 0.05), g.z + nz * (wall - 0.05), 0.04)[0] !== 1) wall -= 0.05;
      const pub = s.cat === 'hof' || s.cat === 'pocha' || s.cat === 'bbq' || s.cat === 'chicken';
      // (as far out as the lane leaves a van its way)
      const out = Math.min(pub ? 1.9 : 1.5, l.kind === 6 ? 1.9 : l.d + 1.7 + 0.9), half = Math.min(g.w / 2, 3.2), yaw = Math.atan2(nx, nz);
      if (wall <= -0.6 || out < 0.9) continue;
      const tx = nz, tz = -nx;
      let free = true;
      for (const u of [-half, 0, half]) for (const d of [0.4, out]) free &&= this.game.contact_at(g.x + tx * u + nx * (wall + d), g.z + tz * u + nz * (wall + d), 0.12)[0] !== 1;
      if (!free) continue;
      const gy = Math.max(0, this.game.ground_y(g.x + nx * (wall + 0.5), g.z + nz * (wall + 0.5)));
      const yt = Math.min(3.5, Math.max(2.65, (g.y ?? 3.3) - (g.h ?? 0.8) / 2 - 0.06)), yb = Math.max(2.2, yt - 0.16 - out * 0.22) , cloth: Tile = pub ? (hash(g.x, g.z, 52) < 0.4 ? 'stripe' : 'grey') : hash(g.x, g.z, 52) < 0.65 ? 'blue' : 'grey';
      const ox = g.x + nx * wall, oz = g.z + nz * wall;
      const put = (q: THREE.BufferGeometry, t: Tile) => {
        const m = on(q.rotateY(yaw).translate(ox, gy, oz), t);
        padGeometry(m, 0, false);
        iron.push(m);
      };
      // the cloth sags between its rafters; seen from above and from below
      const nu = Math.max(2, Math.round(half * 2 / 0.35)), nv = 4, sheet = new THREE.PlaneGeometry(half * 2, 1, nu, nv), sp = sheet.getAttribute('position') as THREE.BufferAttribute;
      const bays = Math.max(1, Math.round((half * 2) / 1.4));
      for (let i = 0; i < sp.count; i++) {
        const u = sp.getX(i), v = 0.5 - sp.getY(i), sag = 0.07 * Math.abs(Math.sin(((u + half) / (half * 2)) * bays * Math.PI)) * Math.sin(v * Math.PI);
        sp.setXYZ(i, u, yt + (yb - yt) * v - sag + 0.03, 0.02 + out * v);
      }
      sheet.computeVertexNormals();
      const under = sheet.clone(), ix = under.index!;
      for (let i = 0; i < ix.count; i += 3) {
        const a = ix.getX(i);
        ix.setX(i, ix.getX(i + 1));
        ix.setX(i + 1, a);
      }
      const un = under.getAttribute('normal') as THREE.BufferAttribute;
      for (let i = 0; i < un.count; i++) un.setXYZ(i, -un.getX(i), -un.getY(i), -un.getZ(i));
      put(sheet, cloth);
      put(under.translate(0, -0.008, 0), cloth);
      put(new THREE.BoxGeometry(half * 2, 0.14, 0.012).translate(0, yb - 0.04, out + 0.025), cloth);
      for (let i = 0; i <= bays; i++) {
        const u = -half + (i * half * 2) / bays;
        put(rod(0.014, V(u, yt - 0.03, 0.02), V(u, yb - 0.03, out), 6), 'steel');
        put(rod(0.012, V(u, Math.max(2.1, yb - 0.55), 0.02), V(u, yt + (yb - yt) * 0.6 - 0.03, out * 0.6), 6), 'steel');
      }
      put(rod(0.016, V(-half, yb - 0.03, out), V(half, yb - 0.03, out), 6), 'steel');
      if (pub && hash(g.x, g.z, 53) < 0.7) {
        // the front screen rolled up under the edge, the two ends let down
        put(rod(0.06, V(-half + 0.05, yb - 0.14, out - 0.03), V(half - 0.05, yb - 0.14, out - 0.03), 10), 'orange');
        for (const u of [-half, half]) {
          const shape = new THREE.Shape([new THREE.Vector2(0.05, 0.45), new THREE.Vector2(out - 0.05, 0.45), new THREE.Vector2(out - 0.05, yb - 0.05), new THREE.Vector2(0.05, yt - 0.08)]);
          const q = new THREE.ShapeGeometry(shape).rotateY(-Math.PI / 2).translate(u, 0, 0).rotateY(yaw).translate(ox, gy, oz).toNonIndexed();
          padGeometry(q, 0, false);
          clear.push(q);
          put(new THREE.BoxGeometry(0.012, 0.42, out - 0.1).translate(u, 0.25, out / 2), 'orange');
          put(rod(0.014, V(u, 0, out - 0.03), V(u, yb, out - 0.03), 6), 'steel');
        }
      }
      cell.n.tarps++;
      this.spots.push(['tarp', g.x, g.z, nx, nz]);
      yield;
    }
    // ---- strings of bulbs from wall to wall over the lanes of bars
    const x0 = cx * CELL, z0 = cz * CELL;
    for (const s of segs) {
      if ((s.kind !== 4 && s.kind !== 5 && s.kind !== 6) || s.half > 5 || s.road > 0.75) continue;
      const l = Math.hypot(s.bx - s.ax, s.bz - s.az);
      if (l < 6) continue;
      const tx = (s.bx - s.ax) / l, tz = (s.bz - s.az) / l;
      let last: THREE.Vector3 | null = null, k = 0;
      for (let d = 2.5; d < l - 2; d += 6.5, k++) {
        const x = s.ax + tx * d, z = s.az + tz * d;
        if (this.shopsBy(x, z, 20, (q) => EVENING.has(q.cat)).length < 2) {
          last = null;
          continue;
        }
        const side = k & 1 ? 1 : -1, nx = -tz * side, nz = tx * side;
        let r = 1;
        while (r < 9 && this.game.contact_at(x + nx * r, z + nz * r, 0.05)[0] !== 1) r += 0.25;
        const hx = x + nx * (r + 0.3), hz = z + nz * (r + 0.3), b = r < 9 ? this.houseAt(hx, hz) : null;
        if (!b || b.h < 4) {
          last = null;
          continue;
        }
        const p = V(x + nx * (r - 0.1), Math.min(b.h - 0.2, 4.7 + 0.5 * hash(x, z, 31)) + Math.max(0, this.game.ground_y(x, z)), z + nz * (r - 0.1));
        // (each stretch belongs to the square its end lies in)
        if (last && x >= x0 && x < x0 + CELL && z >= z0 && z < z0 + CELL) {
          const a = last, span = a.distanceTo(p), n = Math.max(4, Math.round(span / 0.55)), sag = 0.05 * span;
          const P = (q: number) => a.clone().lerp(p, q).setY(a.y + (p.y - a.y) * q - sag * 4 * q * (1 - q));
          const t = on(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 9 }, (_, q) => P(q / 8))), 8, 0.009, 3), 'dark');
          padGeometry(t, 0, false);
          iron.push(t);
          for (let q = 1; q < n; q++) {
            const c = P(q / n), g = new THREE.IcosahedronGeometry(0.042, 0).translate(c.x, c.y - 0.06, c.z);
            padGeometry(g, 0, false);
            glow.push(g);
          }
          cell.n.strings++;
          this.spots.push(['string', x, z, tx, tz]);
        }
        last = p;
      }
      yield;
    }
    for (const [list, m, shadow] of [[iron, this.iron, this.o.shadows], [glow, this.bulbs, false], [art, this.paint, false], [clear, this.vinyl, false]] as const) {
      if (!list.length || !m) continue;
      yield;
      const g = mergeGeometries(list, false)!;
      list.forEach((q) => q.dispose());
      const mesh = new THREE.Mesh(g, m);
      mesh.castShadow = shadow;
      mesh.receiveShadow = m !== this.bulbs;
      mesh.matrixAutoUpdate = false;
      this.stats.tris += g.getAttribute('position').count / 3;
      cell.group.add(mesh);
    }
    return cell;
  }

  /** Along a lane known for its paintings, where no house stands at its edge: the yard's wall of
   * cement blocks, 2.3 m with its coping and a wire fence over it, painted end to end. */
  private *yardWall(cx: number, cz: number, segs: Seg[], iron: THREE.BufferGeometry[], art: THREE.BufferGeometry[], cell: Cell): Generator<void, void, void> {
    const x0 = cx * CELL, z0 = cz * CELL, STEP = 2;
    for (const m of MURALS) {
      if (!m.line.some((p, i) => i > 0 && toLine(x0 + CELL / 2, z0 + CELL / 2, ...m.line[i - 1], ...p) < CELL)) continue;
      for (const s of segs) {
        const l = Math.hypot(s.bx - s.ax, s.bz - s.az), mx = (s.ax + s.bx) / 2, mz = (s.az + s.bz) / 2;
        if (l < 6 || (s.kind !== 4 && s.kind !== 5) || !m.line.some((p, i) => i > 0 && toLine(mx, mz, ...m.line[i - 1], ...p) < 1.5)) continue;
        const tx = (s.bx - s.ax) / l, tz = (s.bz - s.az) / l;
        for (const side of [1, -1]) {
          const nx = -tz * side, nz = tx * side, off = s.half + 0.75;
          let run: number[] = [];
          const flush = () => {
            const d0 = run[0] - STEP / 2, d1 = run[run.length - 1] + STEP / 2, len = d1 - d0;
            const got = run.length;
            run = [];
            if (got < 3) return;
            const dm = (d0 + d1) / 2, x = s.ax + tx * dm + nx * off, z = s.az + tz * dm + nz * off, yaw = Math.atan2(-nx, -nz);
            const y = Math.max(0, this.game.ground_y(x, z));
            const put = (g: THREE.BufferGeometry, t: Tile) => {
              const q = on(g.rotateY(yaw).translate(x, y, z), t);
              padGeometry(q, 0, false);
              iron.push(q);
            };
            put(new THREE.BoxGeometry(len, 2.2, 0.18).translate(0, 1.1, 0), 'steel');
            put(new THREE.BoxGeometry(len + 0.06, 0.1, 0.26).translate(0, 2.25, 0), 'steel');
            for (let u = -len / 2 + 0.3; u < len / 2; u += 2) put(new THREE.BoxGeometry(0.04, 0.6, 0.04).translate(u, 2.6, 0), 'dark');
            for (const h of [2.55, 2.72, 2.88]) put(new THREE.BoxGeometry(len, 0.012, 0.012).translate(0, h, 0), 'dark');
            // one painting after another, each cut where the wall ends
            for (let u = 0; u < len - 0.4; u += 6.6) {
              const w = Math.min(6.5, len - u), n = Math.floor(hash(x + u, z, 23) * MURAL_N), g = new THREE.PlaneGeometry(w, 2.14);
              const uv = g.getAttribute('uv') as THREE.BufferAttribute;
              for (let i = 0; i < 4; i++) uv.setXY(i, (uv.getX(i) * w) / 6.5, 1 - (n + 1 - uv.getY(i)) / MURAL_N);
              g.translate(-len / 2 + u + w / 2, 1.12, 0.1).rotateY(yaw).translate(x, y, z);
              padGeometry(g, 0, false);
              art.push(g.toNonIndexed());
              cell.n.murals++;
              this.spots.push(['mural', x, z, -nx, -nz]);
            }
            const key = `${x.toFixed(0)},${z.toFixed(0)}`;
            if (!this.solid.has(key)) {
              this.solid.add(key);
              this.game.add_obstacles(new Float32Array([x, z, yaw, len / 2, 0.1, 2.3]));
            }
          };
          for (let d = 1.5; d < l - 1; d += STEP) {
            const x = s.ax + tx * d + nx * off, z = s.az + tz * d + nz * off;
            let ok = x >= x0 && x < x0 + CELL && z >= z0 && z < z0 + CELL;
            // (nothing of the core's there, no other way crossing, no shop looking out behind it)
            for (const q of [-0.8, 0, 0.8]) ok &&= this.game.contact_at(x + tx * q, z + tz * q, 0.35)[0] === 0;
            for (const o of segs) ok &&= o === s || toLine(x, z, o.ax, o.az, o.bx, o.bz) > o.half + 0.5;
            ok &&= !this.shopsBy(x + nx * 2.5, z + nz * 2.5, 4.5, () => true).length;
            if (ok) run.push(d);
            if (run.length && (!ok || run.length >= 11 || d + STEP >= l - 1)) flush();
          }
          yield;
        }
      }
    }
  }
  private solid = new Set<string>();

  /** The kit's poles in a lane of shops: more bundles from pole to pole, drops to the houses. */
  private hang() {
    const [d, n] = this.kit.layer.records(KT.POLE);
    if (!d) return;
    const now = new Map<string, [number, number, number]>();
    for (let i = 0; i < n; i++) {
      const o = i * STRIDE;
      now.set(`${d[o].toFixed(1)},${d[o + 2].toFixed(1)}`, [d[o], d[o + 1], d[o + 2]]);
    }
    for (const k of this.poles.keys())
      if (!now.has(k)) {
        this.poles.delete(k);
        this.kit.alley.hang(k, null);
      }
    let left = 3;
    for (const [k, p] of now) {
      if (this.poles.has(k)) continue;
      if (!left--) return;
      this.poles.set(k, p);
      const [x, y, z] = p, near = this.shopsBy(x, z, 16, () => true).length;
      if (near < 2) continue;
      const out: number[] = [];
      const clear = (qx: number, qz: number) => {
        const l = Math.hypot(qx - x, qz - z);
        for (let t = 1; t < l - 0.5; t += 0.8) if (this.game.contact_at(x + ((qx - x) * t) / l, z + ((qz - z) * t) / l, 0.05)[0] === 1) return false;
        return true;
      };
      // three slack bundles to the next pole each way
      for (const [kq, q] of now) {
        const l = Math.hypot(q[0] - x, q[2] - z);
        if (kq <= k || l < 8 || l > 42 || !clear(q[0], q[2])) continue;
        for (const [h, sg] of [[6.05, 0.018], [5.75, 0.026], [5.5, 0.021]]) out.push(x, y + h, z, q[0], q[1] + h + 0.1 * hash(x, h, 41), q[2], l * sg);
      }
      // and drops to the walls around, more where the shops are thick
      const m = Math.min(9, 4 + Math.floor(near / 2));
      for (let i = 0; i < m; i++) {
        const a = ((i + 0.8 * hash(x + i, z, 43)) / m) * Math.PI * 2, dx = Math.cos(a), dz = Math.sin(a);
        let r = 1.2;
        while (r < 20 && this.game.contact_at(x + dx * r, z + dz * r, 0.05)[0] !== 1) r += 0.4;
        if (r >= 20 || r < 2) continue;
        const b = this.houseAt(x + dx * (r + 0.6), z + dz * (r + 0.6));
        if (!b) continue;
        const to = Math.min(b.h - 0.25, 4.3 + 2.6 * hash(x, z + i, 44));
        out.push(x, y + 6.6 + 0.3 * hash(i, x, 45), z, x + dx * r, to, z + dz * r, 0.025 * r + 0.1);
        this.stats.drops++;
      }
      this.stats.poles++;
      this.kit.alley.hang(k, new Float32Array(out));
    }
  }

  private plan(px: number, pz: number) {
    this.at = [px, pz];
    const R = this.o.ring, n = Math.ceil(R / CELL) + 1, cx = Math.floor(px / CELL), cz = Math.floor(pz / CELL);
    const want: [number, string][] = [];
    for (let i = cx - n; i <= cx + n; i++)
      for (let j = cz - n; j <= cz + n; j++) {
        const d = Math.hypot(Math.max(0, Math.abs((i + 0.5) * CELL - px) - CELL / 2), Math.max(0, Math.abs((j + 0.5) * CELL - pz) - CELL / 2));
        if (d < R) want.push([d, `${i},${j}`]);
      }
    want.sort((a, b) => a[0] - b[0]);
    const next = new Set(want.map((w) => w[1]));
    for (const k of this.shown) if (!next.has(k)) this.show(k, false);
    for (const k of next) if (!this.shown.has(k)) this.show(k, true);
    this.shown = next;
    this.queue = want.map((w) => w[1]).filter((k) => !this.done.has(k));
    // what is far behind goes
    for (const [k, c] of this.done) {
      const [i, j] = k.split(',').map(Number);
      if (Math.hypot((i + 0.5) * CELL - px, (j + 0.5) * CELL - pz) < R + 300) continue;
      c.group.children.forEach((m) => ((this.stats.tris -= (m as THREE.Mesh).geometry.getAttribute('position').count / 3), (m as THREE.Mesh).geometry.dispose()));
      this.done.delete(k);
      this.ways.delete(k);
    }
    for (const k of this.big.keys()) {
      const [i, j] = k.split(',').map(Number);
      if (Math.hypot((i + 0.5) * HUGE - px, (j + 0.5) * HUGE - pz) > 1200) this.big.delete(k);
    }
  }
  private show(k: string, yes: boolean) {
    const c = this.done.get(k);
    if (!c) return;
    if (yes) this.group.add(c.group);
    else this.group.remove(c.group);
  }
  private finish(k: string, c: Cell) {
    this.done.set(k, c);
    this.stats.cells++;
    this.stats.ducts += c.n.ducts;
    this.stats.murals += c.n.murals;
    this.stats.strings += c.n.strings;
    this.stats.tarps += c.n.tarps;
    if (this.shown.has(k)) this.show(k, true);
  }

  update(cam: THREE.Vector3) {
    if (!this.paint) return;
    this.bulbs.emissiveIntensity = 0.15 + 3.2 * this.night.value;
    if (Math.hypot(cam.x - this.at[0], cam.z - this.at[1]) > 12) this.plan(cam.x, cam.z);
    const t0 = performance.now();
    while (performance.now() - t0 < 1) {
      if (!this.work) {
        const k = this.queue.shift();
        if (k === undefined) break;
        this.workKey = k;
        this.work = this.build(k);
      }
      const t = performance.now(), r = this.work.next();
      if (r.done) {
        this.finish(this.workKey, r.value);
        this.work = null;
      }
      const ms = performance.now() - t;
      this.stats.buildMs += ms;
      this.stats.maxSliceMs = Math.max(this.stats.maxSliceMs, +ms.toFixed(2));
    }
    if (++this.frame % 20 === 0) this.hang();
  }
  /** Everything near the camera at once (debug, after a jump). */
  flush(cam: THREE.Vector3) {
    if (!this.paint) return;
    this.plan(cam.x, cam.z);
    if (this.work) {
      let r = this.work.next();
      while (!r.done) r = this.work.next();
      this.finish(this.workKey, r.value);
      this.work = null;
    }
    for (const k of this.queue.splice(0)) {
      if (this.done.has(k)) continue;
      const w = this.build(k);
      let r = w.next();
      while (!r.done) r = w.next();
      this.finish(k, r.value);
    }
    for (let i = 0; i < 80; i++) this.hang();
  }
}
