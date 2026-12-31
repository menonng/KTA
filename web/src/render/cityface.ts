// What a wide street of tall buildings has beyond its walls, by rule for the whole city: the firm's
// name in letters along the top of a tower, big printed or lit panels on the shop blocks, cloth
// hung down a side wall, telephone masts and landing decks on the roofs; on the pavement below the
// newsstands and shoe-repair boxes of the city's own make, granite cubes to sit on, flower baskets
// on their stands, and before the big offices a sculpture (by law one per cent of a large
// building's cost goes into art).
//
// After photographs, looked at only (docs (128)): 연세로 and the roofs of 신촌 (서울사랑, 2019-07), the
// glass department store at its corner (its architects' night views), the two glass towers at
// 을지로 100, 의사당대로 82 in 여의도. What stands where is drawn from hashes of the places: the shares
// are estimates. Names are those of docs/brand-bible.md.
//
// Squares of 96 m, worked out once, about a millisecond a frame. What stands on the ground comes
// within `near` metres, the rest within `far`, so the skyline has it too. 높음·최상; `?nocityface`: off.
import { HELIPADS } from '../sim/helipads';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Game } from '../wasm/kta_wasm.js';
import { massesOf, topAt, type Mass } from './massing';
import { BLD_HEAD } from './storey';
import { padGeometry, padOf } from './terrain';
import { heroes } from './heroes/places';
import { ART, NAMES, NAME_SHEET, paintCity, paintNames, SHEET } from './citytex';

const CELL = 96, HUGE = 512;
const OTHER = 0, HOUSE = 1, SHOPS = 2, FLATS = 5, OFFICE = 6;

/** Streets with seats, stands and baskets of their own all along: 연세로, the bus-only street. */
const PROMENADES: { line: [number, number][]; half: number }[] = [{ line: [[1002, 191], [1005, 111], [1008, 12], [1007, -42], [1007, -136]], half: 3.75 }];

interface B { h: number; kind: number; zone: number; pts: number[]; shop: number[]; road: number[]; cx: number; cz: number; area: number; out: number; mass?: Mass }
interface Seg { kind: number; half: number; ax: number; az: number; bx: number; bz: number }
type Tint = [number, number, number];

const frac = (v: number) => v - Math.floor(v);
const hash = (x: number, z: number, s: number) => frac(Math.sin(x * 12.9898 + z * 78.233 + s * 37.719) * 43758.5453);
const inside = (x: number, z: number, p: ArrayLike<number>) => {
  let c = false;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if (p[i + 1] > z !== p[j + 1] > z && x < ((p[j] - p[i]) * (z - p[i + 1])) / (p[j + 1] - p[i + 1]) + p[i]) c = !c;
  return c;
};
const line = (x: number, z: number, ax: number, az: number, bx: number, bz: number) => {
  const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
  const t = l2 > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)) : 0;
  return Math.hypot(ax + dx * t - x, az + dz * t - z);
};
/** Distance from a point in a footprint to its walls. */
const room = (x: number, z: number, p: number[]) => {
  let d = 1e9;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) d = Math.min(d, line(x, z, p[j], p[j + 1], p[i], p[i + 1]));
  return d;
};

const STEEL: Tint = [0.52, 0.54, 0.55], WHITE: Tint = [0.78, 0.78, 0.75], DARK: Tint = [0.05, 0.05, 0.055], GRANITE: Tint = [0.29, 0.285, 0.27], WOOD: Tint = [0.2, 0.11, 0.055];
const BRONZE: Tint = [0.2, 0.13, 0.07], REDDISH: Tint = [0.42, 0.055, 0.045], GREEN: Tint = [0.05, 0.13, 0.07], BOX: Tint = [0.13, 0.12, 0.11], ROOF: Tint = [0.12, 0.27, 0.16], PINK: Tint = [0.62, 0.12, 0.27];

/** Pieces of one square, in lists by what they are drawn with. */
class Heap {
  solid: THREE.BufferGeometry[] = [];
  art: THREE.BufferGeometry[] = [];
  /** Letters, blended (cut out they vanish with the distance). */
  words: THREE.BufferGeometry[] = [];
  /** `pad`: metres a whole piece is lifted by; null: it goes with the land. */
  constructor(public pad: number | null) {}
  add(g: THREE.BufferGeometry, t: Tint) {
    const q = g.index ? g.toNonIndexed() : g, n = q.getAttribute('position').count, c = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) c.set(t, i * 3);
    q.deleteAttribute('uv');
    q.setAttribute('color', new THREE.BufferAttribute(c, 3));
    padGeometry(q, this.pad ?? 0, this.pad !== null);
    this.solid.push(q);
  }
  /** A picture w x h, its middle at (x, y, z), facing (nx, nz); `r` its place on the sheet (px). */
  show(r: readonly number[], w: number, h: number, x: number, y: number, z: number, nx: number, nz: number, words = false) {
    const g = new THREE.PlaneGeometry(w, h), uv = g.getAttribute('uv') as THREE.BufferAttribute;
    const [sw, sh] = words ? NAME_SHEET : [SHEET, SHEET];
    for (let i = 0; i < 4; i++) uv.setXY(i, (r[0] + 1 + uv.getX(i) * (r[2] - 2)) / sw, 1 - (r[1] + 1 + (1 - uv.getY(i)) * (r[3] - 2)) / sh);
    g.rotateY(Math.atan2(nx, nz)).translate(x, y, z);
    padGeometry(g, this.pad ?? 0, this.pad !== null);
    (words ? this.words : this.art).push(g.toNonIndexed());
  }
}
const box = (w: number, h: number, d: number, x: number, y: number, z: number) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
const cyl = (r0: number, r1: number, h: number, x: number, y: number, z: number, n = 10) => new THREE.CylinderGeometry(r1, r0, h, n).translate(x, y + h / 2, z);

/** Towers with a make of their own that shows from across the river: a point inside, the red columns
 * at the corners, the deck on its flared trusses (radius, height over the roof). After the press
 * photograph of the skyline (2024-09, docs (130)); sizes read off it. */
const TOWERS: { at: [number, number]; red?: true; deck?: [number, number] }[] = [
  { at: [154, 3387], red: true, deck: [13.5, 13] },
  { at: [214, 3350], red: true, deck: [12, 9] },
  { at: [35, 3570], deck: [17, 12] },
];
const RED: Tint = [0.36, 0.024, 0.05];

interface Cell { far: THREE.Group; near: THREE.Group | null; ground: boolean }

export class CityFace {
  readonly group = new THREE.Group();
  readonly stats = { names: 0, panels: 0, cloths: 0, masts: 0, decks: 0, stands: 0, cubes: 0, baskets: 0, art: 0, buildMs: 0, maxSliceMs: 0, tris: 0 };
  /** Where things were put (debug). */
  readonly spots: [string, number, number, number, number][] = [];
  private big = new Map<string, Map<string, B[]>>();
  private cells = new Map<string, Cell>();
  private queue: { k: string; ground: boolean }[] = [];
  private work: Generator<void, void, void> | null = null;
  private at = [Infinity, Infinity];
  private paint: THREE.MeshStandardMaterial;
  private sheet: THREE.MeshStandardMaterial | null = null;
  private words: THREE.MeshStandardMaterial;
  private solid = new Set<string>();

  constructor(private game: Game, private scene: THREE.Scene, private night: { value: number }, private o: { near: number; far: number; shadows: boolean; px: number }) {
    this.group.name = 'surface:cityface';
    this.paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.15 });
    // (its picture holds colours times alpha: added over what is behind, thinned by the alpha)
    const names = paintNames();
    this.words = new THREE.MeshStandardMaterial({ map: names, emissiveMap: names, emissive: 0xffffff, emissiveIntensity: 0.1, roughness: 0.5, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
    void paintCity(o.px).then((map) => {
      this.sheet = new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: 0.1, alphaTest: 0.5, roughness: 0.5 });
      this.towers();
      this.scene.add(this.group);
    });
  }

  private houses(k: string): B[] {
    const [cx, cz] = k.split(',').map(Number), out: B[] = [], seen = new Set<string>();
    for (const x of [cx * CELL, (cx + 1) * CELL - 0.1])
      for (const z of [cz * CELL, (cz + 1) * CELL - 0.1]) {
        const q = `${Math.floor(x / HUGE)},${Math.floor(z / HUGE)}`;
        if (!seen.has(q)) seen.add(q), out.push(...(this.bigCell(q).get(k) ?? []));
      }
    return out;
  }
  private bigCell(k: string) {
    let m = this.big.get(k);
    if (m) return m;
    m = new Map();
    const [gx, gz] = k.split(',').map(Number), d = this.game.facade_cell(gx, gz), rd = this.game.wall_roads(gx, gz), masses = massesOf(this.game, gx, gz);
    for (let o = 0, w = 0; o < d.length; ) {
      const id = d[o], n = d[o + 1], b: B = { h: d[o + 2], zone: Math.floor(d[o + 3] / 8192), kind: d[o + 4], pts: [], shop: [], road: [], cx: 0, cz: 0, area: 0, out: 1, mass: masses.get(id) };
      o += BLD_HEAD;
      for (let i = 0; i < n; i++, o += 3) {
        b.pts.push(d[o], d[o + 1]);
        b.shop.push(d[o + 2]);
        b.road.push(rd[w++] & 7);
        b.cx += d[o] / n;
        b.cz += d[o + 1] / n;
      }
      for (let i = 0, j = n - 1; i < n; j = i++) b.area += (b.pts[j * 2] * b.pts[i * 2 + 1] - b.pts[i * 2] * b.pts[j * 2 + 1]) / 2;
      b.out = b.area > 0 ? 1 : -1;
      b.area = Math.abs(b.area);
      if (b.h < 8.5) continue;
      const key = `${Math.floor(b.cx / CELL)},${Math.floor(b.cz / CELL)}`, a = m.get(key);
      if (a) a.push(b);
      else m.set(key, [b]);
    }
    this.big.set(k, m);
    return m;
  }
  /** The walls of a building: start, direction, length, outward normal, what they face. */
  private walls(b: B) {
    const n = b.pts.length / 2;
    return b.shop.map((shop, i) => {
      const j = (i + 1) % n, ax = b.pts[i * 2], az = b.pts[i * 2 + 1], dx = b.pts[j * 2] - ax, dz = b.pts[j * 2 + 1] - az, len = Math.hypot(dx, dz) || 1e-6;
      return { i, ax, az, tx: dx / len, tz: dz / len, len, nx: (dz / len) * b.out, nz: (-dx / len) * b.out, shop, road: b.road[i] };
    });
  }
  /** Is there open air before a wall at height y (no neighbour within d m)? */
  private open(x: number, z: number, nx: number, nz: number, d: number) {
    for (let t = 1; t <= d; t += 1.5) if (this.game.contact_at(x + nx * t, z + nz * t, 0.1)[0] === 1) return false;
    return true;
  }

  // ---- on the buildings ---------------------------------------------------------------------
  private roof(b: B, H: Heap) {
    const flat = b.area > 45;
    if (!flat) return;
    const at = (x: number, z: number) => topAt(b.mass, b.pts, b.h, x, z);
    // the landing deck of a tower: a round of steel on legs, over the plant
    const r = Math.min(10.5, room(b.cx, b.cz, b.pts) - 1.2);
    if (!TOWERS.some((T) => inside(T.at[0], T.at[1], b.pts)) && !HELIPADS.some((p) => p.roof && inside(p.x, p.z, b.pts)) && b.h > 42 && b.kind !== FLATS && r > 6 && inside(b.cx, b.cz, b.pts) && hash(b.cx, b.cz, 1) < 0.55) {
      const y = b.h + 4.4;
      H.add(new THREE.CylinderGeometry(r, r, 0.35, 28).translate(b.cx, y, b.cz), STEEL);
      H.add(new THREE.CylinderGeometry(r + 1.1, r + 0.2, 0.08, 28, 1, true).translate(b.cx, y - 0.1, b.cz), DARK);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + 0.2;
        H.add(cyl(0.14, 0.14, 4.4, b.cx + Math.cos(a) * r * 0.78, b.h, b.cz + Math.sin(a) * r * 0.78, 6), STEEL);
      }
      const g = new THREE.CircleGeometry(r - 0.05, 28), uv = g.getAttribute('uv') as THREE.BufferAttribute, q = ART.deck;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, (q[0] + 2 + uv.getX(i) * (q[2] - 4)) / SHEET, 1 - (q[1] + 2 + (1 - uv.getY(i)) * (q[3] - 4)) / SHEET);
      g.rotateX(-Math.PI / 2).rotateY(hash(b.cx, b.cz, 2) * 6).translate(b.cx, y + 0.19, b.cz);
      padGeometry(g, H.pad ?? 0, true);
      H.art.push(g.toNonIndexed());
      this.stats.decks++;
      this.spots.push(['deck', b.cx, b.cz, b.h, r]);
    }
    // the telephone companies' masts at a corner, with their cabinets
    const p = b.kind === HOUSE ? 0.05 : b.kind === FLATS ? 0.1 : b.h < 14 ? 0.12 : b.h < 60 ? 0.3 : 0.12;
    if (hash(b.cx, b.cz, 3) < p) {
      const i = Math.floor(hash(b.cx, b.cz, 4) * (b.pts.length / 2)), vx = b.pts[i * 2], vz = b.pts[i * 2 + 1], l = Math.hypot(b.cx - vx, b.cz - vz) || 1;
      const ux = (b.cx - vx) / l, uz = (b.cz - vz) / l, x = vx + ux * 2.1, z = vz + uz * 2.1;
      if (l > 4.5 && inside(x, z, b.pts) && room(x, z, b.pts) > 0.9) {
        const y = at(x, z), n = 1 + Math.floor(hash(x, z, 5) * 3);
        for (let k = 0; k < n; k++) {
          const mx = x + ux * k * 0.3 - uz * (k - (n - 1) / 2) * 1.5, mz = z + uz * k * 0.3 + ux * (k - (n - 1) / 2) * 1.5;
          if (!inside(mx, mz, b.pts) || room(mx, mz, b.pts) < 0.4) continue;
          const tall = 3.4 + 2.4 * hash(mx, mz, 6), a0 = hash(mx, mz, 7) * 6;
          H.add(cyl(0.07, 0.05, tall, mx, y, mz, 7), STEEL);
          H.add(box(0.9, 0.1, 0.9, mx, y + 0.05, mz), GRANITE);
          for (let q = 0; q < 3; q++) {
            // (a panel a sector, a second smaller one under it, the radio box behind)
            const a = a0 + (q * Math.PI * 2) / 3, c = Math.sin(a), s = Math.cos(a);
            const put = (w: number, h: number, d: number, out: number, up: number, t: Tint) => H.add(new THREE.BoxGeometry(w, h, d).rotateY(a).translate(mx + c * out, y + up, mz + s * out), t);
            put(0.3, 1.5, 0.12, 0.42, tall - 0.75, WHITE);
            if (hash(mx + q, mz, 8) < 0.6) put(0.26, 0.8, 0.1, 0.36, tall - 2.1, WHITE);
            put(0.2, 0.34, 0.14, 0.18, tall - 1.9, STEEL);
            put(0.05, 0.05, 0.4, 0.22, tall - 0.4, STEEL);
          }
        }
        const kx = x + ux * 1.6, kz = z + uz * 1.6;
        if (inside(kx, kz, b.pts)) H.add(new THREE.BoxGeometry(0.8, 1.5, 0.65).rotateY(Math.atan2(ux, uz)).translate(kx, y + 0.75, kz), WHITE);
        this.stats.masts++;
        this.spots.push(['mast', x, z, y, n]);
      }
    }
  }
  /** The towers of TOWERS, in one mesh that is always drawn. */
  private towers() {
    const H = new Heap(0);
    if (heroes.on) return; // (built whole in heroes/districts/yeouido, frames and decks and all)
    for (const T of TOWERS) {
      const k = `${Math.floor(T.at[0] / HUGE)},${Math.floor(T.at[1] / HUGE)}`;
      const b = [...this.bigCell(k).values()].flat().find((q) => q.h > 60 && inside(T.at[0], T.at[1], q.pts));
      if (!b) continue;
      const P = new Heap(padOf(b.pts));
      if (T.red)
        for (const w of this.walls(b)) {
          if (w.len < 20) continue;
          // two uprights at each end of a wall, tied every few storeys, on over the roof
          const yaw = Math.atan2(w.nx, w.nz), top = b.h + 5;
          for (const s of [0, 1])
            for (const u of [0.9, 4.6]) {
              const t = s ? w.len - u : u;
              P.add(new THREE.BoxGeometry(1.5, top, 1.3).rotateY(yaw).translate(w.ax + w.tx * t + w.nx * 0.55, top / 2, w.az + w.tz * t + w.nz * 0.55), RED);
            }
          for (const s of [0, 1])
            for (let y = 22; y < top; y += 22) {
              const t = s ? w.len - 2.75 : 2.75;
              P.add(new THREE.BoxGeometry(2.4, 1.1, 0.9).rotateY(yaw).translate(w.ax + w.tx * t + w.nx * 0.5, y, w.az + w.tz * t + w.nz * 0.5), RED);
            }
        }
      if (T.deck) {
        const [r, up] = T.deck, y = b.h + up, cx = b.cx, cz = b.cz;
        P.add(new THREE.CylinderGeometry(r, r, 0.5, 36).translate(cx, y, cz), STEEL);
        P.add(new THREE.CylinderGeometry(r + 1.4, r + 0.3, 0.1, 36, 1, true).translate(cx, y - 0.15, cz), DARK);
        const bar = (a: THREE.Vector3, c: THREE.Vector3, q: number) => {
          const d = c.clone().sub(a), l = d.length();
          P.add(new THREE.CylinderGeometry(q, q, l, 6).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).translate((a.x + c.x) / 2, (a.y + c.y) / 2, (a.z + c.z) / 2), WHITE);
        };
        const N = 14, ring = (i: number, q: number, h: number) => new THREE.Vector3(cx + Math.cos((i / N) * Math.PI * 2) * q, h, cz + Math.sin((i / N) * Math.PI * 2) * q);
        for (let i = 0; i < N; i++) {
          bar(ring(i, r * 0.5, b.h), ring(i + 0.5, r * 0.94, y - 0.3), 0.2);
          bar(ring(i + 1, r * 0.5, b.h), ring(i + 0.5, r * 0.94, y - 0.3), 0.2);
          bar(ring(i + 0.5, r * 0.94, y - 0.4), ring(i + 1.5, r * 0.94, y - 0.4), 0.18);
          bar(ring(i, r * 0.7, b.h + up * 0.48), ring(i + 1, r * 0.7, b.h + up * 0.48), 0.15);
        }
      }
      H.solid.push(...P.solid);
    }
    this.mesh(this.group, H.solid, [], false);
  }
  private face(b: B, H: Heap) {
    const W = this.walls(b), offices = b.kind === OFFICE || b.kind === SHOPS || (b.kind === OTHER && b.zone >= 2);
    if (!offices) return;
    const mid = (w: (typeof W)[number], t: number, o = 0) => [w.ax + w.tx * w.len * t + w.nx * o, w.az + w.tz * w.len * t + w.nz * o] as const;
    // the name along the top: the wall to the main road and the longest one round the corner
    if (b.h > 34 && hash(b.cx, b.cz, 11) < (b.kind === OFFICE ? 0.7 : 0.5)) {
      const n = NAMES[Math.floor(hash(b.cx, b.cz, 12) * NAMES.length)], asp = n.r[2] / n.r[3];
      const sides = W.filter((w) => w.len > 9).sort((p, q) => (q.road === 3 ? 40 : 0) + q.len - (p.road === 3 ? 40 : 0) - p.len);
      const done: (typeof W)[number][] = [];
      for (const w of sides) {
        if (done.length === 2 || done.some((q) => q.nx * w.nx + q.nz * w.nz > 0.5)) continue;
        const h = Math.min(2.2 + b.h * 0.026, (w.len * 0.7) / asp, 7), lw = h * asp;
        if (h < 1.2) continue;
        // (towards one end of the wall, as they are; in the middle of a short one)
        const t = w.len > lw * 2.2 ? (hash(w.ax, w.az, 13) < 0.5 ? (lw / 2 + 1.5) / w.len : 1 - (lw / 2 + 1.5) / w.len) : 0.5;
        const [x, z] = mid(w, t), top = topAt(b.mass, b.pts, b.h, x - w.nx * 0.5, z - w.nz * 0.5);
        if (top < b.h - 0.5) continue;
        if (!this.open(x, z, w.nx, w.nz, 5) && b.h < 55) continue;
        H.show(n.r, lw, h, x + w.nx * 0.42, top - h / 2 - 0.7, z + w.nz * 0.42, w.nx, w.nz, true);
        done.push(w);
        this.stats.names++;
        this.spots.push(['name', x, z, w.nx, w.nz]);
      }
    }
    // printed and lit panels on the shop blocks, over the third floor
    if (b.kind !== OFFICE && b.zone === 2 && b.h > 19)
      for (const w of W) {
        if (w.len < 11 || w.road !== 3) continue;
        const n = w.len > 26 ? 2 : 1;
        for (let k = 0; k < n; k++) {
          if (hash(w.ax + k, w.az, 15) > 0.45) continue;
          const s = (b.h > 40 ? 1.1 : 0.75) + 0.45 * hash(w.ax, w.az + k, 16), pw = 8.4 * s, ph = 4.7 * s;
          const y = 14 + ph / 2 + hash(w.az, w.ax + k, 17) * Math.max(0, Math.min(b.h * 0.6, b.h - 18 - ph));
          const [x, z] = mid(w, n === 2 ? 0.27 + 0.46 * k : 0.3 + 0.4 * hash(w.ax, w.az, 18));
          if (y + ph / 2 > topAt(b.mass, b.pts, b.h, x - w.nx * 0.5, z - w.nz * 0.5) - 0.8 || pw > w.len - 2) continue;
          H.add(new THREE.BoxGeometry(pw + 0.3, ph + 0.3, 0.32).rotateY(Math.atan2(w.nx, w.nz)).translate(x + w.nx * 0.3, y, z + w.nz * 0.3), DARK);
          H.show(ART.wide[Math.floor(hash(x, z, 19) * ART.wide.length)], pw, ph, x + w.nx * 0.475, y, z + w.nz * 0.475, w.nx, w.nz);
          this.stats.panels++;
          this.spots.push(['panel', x, z, w.nx, w.nz]);
        }
      }
    // cloth down a blank side wall
    if (b.h > 15 && b.h < 60)
      for (const w of W) {
        if (w.len < 7 || w.len > 30 || w.shop === 1 || w.road === 3 || hash(w.ax, w.az, 21) > 0.07) continue;
        const h = Math.min(b.h - 7, 15), cw = Math.min(h / 2.4, w.len - 1.5), ch = cw * 2.4, [x, z] = mid(w, 0.5);
        if (ch < 7 || !this.open(x, z, w.nx, w.nz, 7)) continue;
        const y = Math.min(topAt(b.mass, b.pts, b.h, x - w.nx * 0.5, z - w.nz * 0.5), b.h) - 1 - ch / 2;
        if (y - ch / 2 < 4.5) continue;
        H.show(ART.tall[Math.floor(hash(x, z, 22) * ART.tall.length)], cw, ch, x + w.nx * 0.14, y, z + w.nz * 0.14, w.nx, w.nz);
        this.stats.cloths++;
        this.spots.push(['cloth', x, z, w.nx, w.nz]);
      }
  }

  private *buildFar(k: string): Generator<void, void, void> {
    const group = new THREE.Group(), c: Cell = { far: group, near: null, ground: false };
    const solid: THREE.BufferGeometry[] = [], art: THREE.BufferGeometry[] = [], words: THREE.BufferGeometry[] = [];
    let n = 0;
    for (const b of this.houses(k)) {
      const H = new Heap(padOf(b.pts));
      this.roof(b, H);
      this.face(b, H);
      solid.push(...H.solid);
      art.push(...H.art);
      words.push(...H.words);
      if (++n % 6 === 0) yield;
    }
    yield;
    this.mesh(group, solid, art, false, words);
    this.cells.set(k, c);
    this.group.add(group);
  }
  private mesh(to: THREE.Group, solid: THREE.BufferGeometry[], art: THREE.BufferGeometry[], shadow: boolean, words: THREE.BufferGeometry[] = []) {
    for (const [list, m] of [[solid, this.paint], [art, this.sheet], [words, this.words]] as const) {
      if (!list.length || !m) continue;
      const g = mergeGeometries(list, false)!;
      list.forEach((q) => q.dispose());
      const mesh = new THREE.Mesh(g, m);
      mesh.castShadow = shadow && m === this.paint;
      mesh.receiveShadow = m === this.paint;
      mesh.matrixAutoUpdate = false;
      this.stats.tris += g.getAttribute('position').count / 3;
      to.add(mesh);
    }
  }

  // ---- on the pavement ----------------------------------------------------------------------
  private roads(x: number, z: number): Seg[] {
    const a = this.game.roads_near(x, z, 190), out: Seg[] = [];
    for (let i = 0; i < a.length; ) {
      const kind = a[i] & 15, half = a[i + 1] / 2, n = a[i + 2], p = i + 3;
      i += 3 + n * 2;
      for (let q = 0; q + 1 < n; q++) out.push({ kind, half, ax: a[p + q * 2], az: a[p + q * 2 + 1], bx: a[p + q * 2 + 2], bz: a[p + q * 2 + 3] });
    }
    return out;
  }
  private *buildNear(k: string): Generator<void, void, void> {
    const cell = this.cells.get(k);
    if (!cell) return;
    const [cx, cz] = k.split(',').map(Number), x0 = cx * CELL, z0 = cz * CELL;
    const segs = this.roads(x0 + CELL / 2, z0 + CELL / 2), H = new Heap(null), group = new THREE.Group(), boxes: number[] = [];
    const taken: [number, number, number][] = [];
    /** Room for a thing of radius r on the pavement: nothing there, off every road, and a way past. */
    const fits = (x: number, z: number, r: number, off: number) => {
      if (x < x0 || x >= x0 + CELL || z < z0 || z >= z0 + CELL || this.game.contact_at(x, z, r)[0] !== 0) return false;
      if (taken.some((q) => Math.hypot(q[0] - x, q[1] - z) < q[2] + r + 0.4)) return false;
      return !segs.some((s) => s.kind !== 7 && line(x, z, s.ax, s.az, s.bx, s.bz) < s.half + r + off);
    };
    const stand = (x: number, z: number, yaw: number, hw: number, hd: number, h: number) => {
      taken.push([x, z, Math.max(hw, hd)]);
      const key = `${x.toFixed(1)},${z.toFixed(1)}`;
      if (!this.solid.has(key)) this.solid.add(key), boxes.push(x, z, yaw, hw, hd, h);
    };
    const basket = (x: number, z: number, g: number) => {
      // a green steel stand with two tiers of petunias hanging over their bowls
      H.add(cyl(0.05, 0.05, 1.9, x, g, z, 7), GREEN);
      H.add(cyl(0.24, 0.2, 0.08, x, g, z, 10), GREEN);
      for (const [y, r] of [[1.05, 0.42], [1.75, 0.34]]) {
        const f = new THREE.IcosahedronGeometry(r, 3), p = f.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i < p.count; i++) {
          const q = 0.8 + 0.4 * hash(Math.round(p.getX(i) * 50) + x, Math.round(p.getZ(i) * 50) + Math.round(p.getY(i) * 50) * 3, 31);
          p.setXYZ(i, p.getX(i) * q, p.getY(i) * q * (p.getY(i) < 0 ? 1.15 : 0.7), p.getZ(i) * q);
        }
        f.computeVertexNormals();
        f.translate(x, g + y, z);
        const m = f.getAttribute('position').count;
        H.add(f, PINK);
        // (one face in three is leaf, one in six a white flower)
        const col = H.solid[H.solid.length - 1].getAttribute('color') as THREE.BufferAttribute;
        for (let i = 0; i < m; i += 3) {
          const q = hash(i, x + y, 32), t: Tint = q < 0.36 ? [0.06, 0.16, 0.05] : q < 0.5 ? [0.72, 0.66, 0.68] : [0.62 * (0.7 + q * 0.4), 0.12, 0.27 + 0.1 * q];
          for (let j = 0; j < 3; j++) col.setXYZ(i + j, ...t);
        }
      }
      stand(x, z, 0, 0.24, 0.24, 1.9);
      this.stats.baskets++;
    };
    const cube = (x: number, z: number, g: number, yaw: number) => {
      H.add(new THREE.BoxGeometry(0.62, 0.36, 0.5).rotateY(yaw).translate(x, g + 0.18, z), GRANITE);
      H.add(new THREE.BoxGeometry(0.64, 0.06, 0.52).rotateY(yaw).translate(x, g + 0.4, z), WOOD);
      stand(x, z, yaw, 0.32, 0.26, 0.43);
      this.stats.cubes++;
    };
    /** The city's street stall: a dark box with a rounded lid, its hatch to the walkers. */
    const stall = (x: number, z: number, g: number, nx: number, nz: number) => {
      const yaw = Math.atan2(nx, nz), put = (q: THREE.BufferGeometry, t: Tint) => H.add(q.rotateY(yaw).translate(x, g, z), t);
      const shoe = hash(x, z, 41) < 0.35;
      put(box(2.3, 2.15, 1.35, 0, 1.13, 0), BOX);
      put(new THREE.CylinderGeometry(0.86, 0.86, 2.56, 14, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2).scale(1, 0.42, 1).translate(0, 2.2, 0), ROOF);
      put(box(2.5, 0.07, 1.6, 0, 2.2, 0), STEEL);
      put(box(2.1, 0.06, 0.7, 0, 0.98, 0.85), STEEL);
      put(box(2.2, 0.05, 0.75, 0, 2.06, 0.98), ROOF);
      const s = Math.sin(yaw), c = Math.cos(yaw), at = (u: number, o: number) => [x + c * u + s * o, z - s * u + c * o] as const;
      H.show(shoe ? ART.shoes : ART.news, 2.08, 1.0, ...((q) => [q[0], g + 1.54, q[1]] as const)(at(0, 0.69)), nx, nz);
      H.show(ART.back, 1.9, 1.5, ...((q) => [q[0], g + 1.3, q[1]] as const)(at(0, -0.69)), -nx, -nz);
      stand(x, z, yaw, 1.2, 0.72, 2.5);
      this.stats.stands++;
      this.spots.push(['stall', x, z, nx, nz]);
    };
    const promenade = (x: number, z: number) => PROMENADES.find((p) => p.line.some((q, i) => i > 0 && line(x, z, ...p.line[i - 1], ...q) < 2));
    let n = 0;
    for (const s of segs) {
      const major = s.kind >= 1 && s.kind <= 3;
      const l = Math.hypot(s.bx - s.ax, s.bz - s.az);
      if (!major || l < 4) continue;
      const tx = (s.bx - s.ax) / l, tz = (s.bz - s.az) / l, prom = promenade((s.ax + s.bx) / 2, (s.az + s.bz) / 2);
      for (const side of [1, -1]) {
        const nx = -tz * side, nz = tx * side;
        for (let d = 3; d < l; d += prom ? 6 : 13) {
          const h = hash(Math.round(s.ax + tx * d), Math.round(s.az + tz * d) + side, 51);
          if (prom ? h > 0.72 : h > 0.2) continue;
          const big = prom ? h < 0.16 : h < 0.09, off = s.half + (big ? 1.75 : 1.05), x = s.ax + tx * d + nx * off, z = s.az + tz * d + nz * off;
          const g = this.game.ground_y(x, z);
          // (on the raised pavement, level, with two metres for walkers behind it)
          if (!fits(x, z, big ? 1.35 : 0.42, 0.25) || Math.abs(this.game.ground_y(x + tx, z + tz) - g) > 0.05 || g < 0.05) continue;
          let way = true;
          for (const o of [big ? 2.1 : 1.1, big ? 2.9 : 1.9]) way &&= this.game.contact_at(x + nx * o, z + nz * o, 0.35)[0] === 0;
          if (!way) continue;
          if (big) stall(x, z, g, nx, nz);
          else if (h < (prom ? 0.44 : 0.15)) cube(x, z, g, Math.atan2(nx, nz));
          else basket(x, z, g);
          if (++n % 8 === 0) yield;
        }
      }
    }
    // a sculpture on the forecourt of a big building
    for (const b of this.houses(k)) {
      if (b.h < 45 || b.area < 500 || b.kind === HOUSE || b.kind === FLATS || hash(b.cx, b.cz, 61) > 0.7) continue;
      const W = this.walls(b).filter((w) => w.len > 8).sort((p, q) => (q.road === 3 ? 30 : 0) + q.len - (p.road === 3 ? 30 : 0) - p.len);
      let put = false;
      for (const w of W.slice(0, 3))
        for (const t of [0.2, 0.8, 0.5, 0.35, 0.65])
          for (const o of [4.5, 6.5, 9]) {
            const x = w.ax + w.tx * w.len * t + w.nx * o, z = w.az + w.tz * w.len * t + w.nz * o;
            if (put || !fits(x, z, 1.7, 1.2)) continue;
            this.sculpture(H, x, this.game.ground_y(x, z), z, hash(x, z, 62), Math.atan2(w.nx, w.nz));
            stand(x, z, 0, 1.1, 1.1, 3);
            this.stats.art++;
            this.spots.push(['art', x, z, w.nx, w.nz]);
            put = true;
          }
      yield;
    }
    if (boxes.length) this.game.add_obstacles(new Float32Array(boxes));
    this.mesh(group, H.solid, H.art, this.o.shadows);
    cell.near = group;
    cell.ground = true;
    cell.far.add(group);
  }
  /** Five of our own: rings, a twisted post, piled stones, a leaning frame, leaves of steel. */
  private sculpture(H: Heap, x: number, y: number, z: number, h: number, yaw: number) {
    const put = (g: THREE.BufferGeometry, t: Tint) => H.add(g.rotateY(yaw + 0.4).translate(x, y, z), t);
    put(box(2.1, 0.45, 2.1, 0, 0.22, 0), GRANITE);
    put(box(0.5, 0.3, 0.02, 0, 0.24, 1.06), BRONZE);
    const k = Math.floor(h * 5), metal = frac(h * 5) < 0.4 ? STEEL : frac(h * 5) < 0.7 ? REDDISH : BRONZE;
    if (k === 0) for (let i = 0; i < 4; i++) put(new THREE.TorusGeometry(1.15 - i * 0.17, 0.09, 8, 28).rotateY(i * 0.7).rotateX(i * 0.25).translate(0, 1.75 + i * 0.42, 0), metal);
    else if (k === 1) for (let i = 0; i < 18; i++) put(box(0.95 - i * 0.02, 0.21, 0.95 - i * 0.02, 0, 0, 0).rotateY(i * 0.16).translate(0, 0.56 + i * 0.215, 0), metal);
    else if (k === 2) for (const [r, a, b, c] of [[0.85, 0, 1.15, 0], [0.62, 0.15, 2.3, 0.1], [0.44, -0.1, 3.15, 0.05]]) put(new THREE.IcosahedronGeometry(r, 2).scale(1, 0.78, 0.92).translate(a, b, c), GRANITE);
    else if (k === 3) for (let i = 0; i < 3; i++) for (const [w, e, a, b] of [[2, 0.2, 0, 1.7], [2, 0.2, 0, -0.1], [0.2, 2, 0.9, 0.8], [0.2, 2, -0.9, 0.8]]) put(box(w, e, 0.2, a, b, 0).rotateZ(0.12 + i * 0.22).rotateY(i * 0.5).translate(0, 0.85 + i * 0.2, (i - 1) * 0.35), metal);
    else for (let i = 0; i < 7; i++) put(new THREE.CylinderGeometry(0.02, 0.24, 3.2 - (i % 3) * 0.6, 4).scale(1, 1, 0.3).translate(0, 1.6 - (i % 3) * 0.3, 0).rotateZ((i - 3) * 0.16).rotateY(i * 0.9).translate(0, 0.45, 0), metal);
  }

  // ---- as the camera goes --------------------------------------------------------------------
  private plan(px: number, pz: number) {
    this.at = [px, pz];
    const n = Math.ceil(this.o.far / CELL) + 1, cx = Math.floor(px / CELL), cz = Math.floor(pz / CELL), want: [number, string][] = [];
    for (let i = cx - n; i <= cx + n; i++)
      for (let j = cz - n; j <= cz + n; j++) {
        const d = Math.hypot(Math.max(0, Math.abs((i + 0.5) * CELL - px) - CELL / 2), Math.max(0, Math.abs((j + 0.5) * CELL - pz) - CELL / 2));
        if (d < this.o.far) want.push([d, `${i},${j}`]);
      }
    want.sort((a, b) => a[0] - b[0]);
    this.queue = [];
    for (const [d, k] of want) {
      const c = this.cells.get(k);
      if (!c) this.queue.push({ k, ground: false });
      if (d < this.o.near && !c?.ground) this.queue.push({ k, ground: true });
      if (c?.near) c.near.visible = d < this.o.near + 30;
    }
    const keep = this.o.far + 250;
    for (const [k, c] of this.cells) {
      const [i, j] = k.split(',').map(Number), d = Math.hypot((i + 0.5) * CELL - px, (j + 0.5) * CELL - pz);
      c.far.visible = d < this.o.far + 100;
      if (d < keep) continue;
      c.far.traverse((m) => m instanceof THREE.Mesh && ((this.stats.tris -= m.geometry.getAttribute('position').count / 3), m.geometry.dispose()));
      this.group.remove(c.far);
      this.cells.delete(k);
    }
    for (const k of this.big.keys()) {
      const [i, j] = k.split(',').map(Number);
      if (Math.hypot((i + 0.5) * HUGE - px, (j + 0.5) * HUGE - pz) > this.o.far + 900) this.big.delete(k);
    }
  }
  private next() {
    if (this.work) {
      if (this.work.next().done) this.work = null;
      return true;
    }
    const q = this.queue.shift();
    if (!q) return false;
    this.work = q.ground ? this.buildNear(q.k) : this.buildFar(q.k);
    return true;
  }
  update(cam: THREE.Vector3) {
    if (!this.sheet) return;
    this.sheet.emissiveIntensity = 0.1 + 0.95 * this.night.value;
    this.words.emissiveIntensity = 0.12 + 0.95 * this.night.value;
    if (Math.hypot(cam.x - this.at[0], cam.z - this.at[1]) > 24 && !this.work) this.plan(cam.x, cam.z);
    const t0 = performance.now();
    while (performance.now() - t0 < 1) {
      const t = performance.now();
      if (!this.next()) break;
      const ms = performance.now() - t;
      this.stats.buildMs += ms;
      this.stats.maxSliceMs = Math.max(this.stats.maxSliceMs, +ms.toFixed(2));
    }
  }
  /** Everything round the camera at once (debug, after a jump). */
  flush(cam: THREE.Vector3) {
    if (!this.sheet) return;
    while (this.work) this.next();
    this.plan(cam.x, cam.z);
    while (this.next());
  }
}
