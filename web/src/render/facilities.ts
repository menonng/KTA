// Public facilities and the university campus.
//
// Where they are comes from OSM (data/<region>.places.json, written by kta-datatool): police
// boxes and stations, fire stations, hospitals, school grounds and the campus outline. What
// they look like is built in Blender (tools/asset-pipeline/blender/facilities.py): a station
// front, a fire-station front with three doors, an emergency entrance, a school gate, a yard
// podium, fences, and the campus's arched main gate. Each is dressed here:
//   - police / fire / hospital: the front is hung on the street wall of the real building
//   - school: fence round the grounds, gate on the street side, sand yard with a running
//     track, goals and the roofed podium (구령대) in the largest open space
//   - university: fence round the campus (open where its roads cross), the main gate over the
//     road nearest the station, lawns and sculpture in the open spaces
// Names are the game's own: public ones follow the 동 (서교치안센터, 서교초등학교), private ones
// are made up (한빛병원), and the university is the fictional 홍예대학교.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { Game } from '../wasm/kta_wasm';
import { bmMaterial, canvasTexture, type BmTexId } from './bmtex';
import { dongAt, fireNameAt } from '../sim/dongs';
import { areaAt } from '../world/areas';

export type PlaceKind = 'police' | 'fire' | 'hospital' | 'school' | 'university';
interface RawPlace {
  k: PlaceKind;
  n: string;
  x: number;
  z: number;
  poly: number[];
}
export interface Facility {
  k: PlaceKind;
  name: string;
  x: number;
  z: number;
  /** A clear spot in front of the entrance (respawns, map pin) and the way the front faces. */
  door: { x: number; z: number; nx?: number; nz?: number };
  /** Where the station's own vehicle stands (patrol car, ambulance, fire engine), if there is room. */
  bay?: { x: number; z: number; yaw: number };
}

const MODELS = ['gate', 'fence', 'schoolgate', 'podium', 'goal', 'police', 'fire', 'hospital', 'sculpture'] as const;
type ModelId = (typeof MODELS)[number];
/** Kit width along the wall and the clear depth it needs in front. */
const KIT: Record<'police' | 'fire' | 'hospital', { w: number; d: number }> = {
  police: { w: 6.8, d: 3.2 },
  fire: { w: 14.6, d: 6 },
  hospital: { w: 10.2, d: 7 },
};
const UNI = '홍예대학교';
const SHOW = 260;

function inPoly(x: number, z: number, p: ArrayLike<number>, i0 = 0, n = p.length / 2) {
  let inside = false;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const xi = p[i0 + i * 2], zi = p[i0 + i * 2 + 1], xj = p[i0 + j * 2], zj = p[i0 + j * 2 + 1];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

function segDist(px: number, pz: number, ax: number, az: number, bx: number, bz: number) {
  const dx = bx - ax, dz = bz - az;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(px - ax - dx * t, pz - az - dz * t);
}

/** A sign board: draw on a canvas of the board's proportions. */
function board(w: number, h: number, draw: (g: CanvasRenderingContext2D, W: number, H: number) => void, lit = 0.0) {
  const H = 256, W = Math.max(64, Math.min(2048, Math.round((H * w) / h)));
  const tex = canvasTexture(W, H, (g) => draw(g, W, H));
  const m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, metalness: 0.05, emissiveMap: lit ? tex : null, emissive: lit ? 0xffffff : 0x000000, emissiveIntensity: lit });
  return m;
}

function fit(g: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, px: number, weight = 800) {
  let s = px;
  do {
    g.font = `${weight} ${s}px Pretendard, 'Noto Sans KR', sans-serif`;
    s -= 2;
  } while (g.measureText(text).width > maxW && s > 10);
  g.fillText(text, x, y);
}

export class Facilities {
  readonly group = new THREE.Group();
  readonly list: Facility[] = [];
  /** The campus: gate position and heading, for whoever wants to point at it. */
  campus: { x: number; z: number; yaw: number } | null = null;
  /** School yards (centre of the track), for debugging and for whoever wants a field. */
  readonly yards: { x: number; z: number; name: string }[] = [];
  private mats = new Map<string, THREE.Material>();
  private lit: { m: THREE.MeshStandardMaterial; day: number; night: number }[] = [];
  private models = new Map<ModelId, THREE.Group>();
  private sites: { x: number; z: number; r: number; g: THREE.Group }[] = [];
  private beacons: THREE.MeshStandardMaterial[] = [];
  private obstacles: number[] = [];
  private roads: { k: number; w: number; p: number[] }[] = [];

  constructor(private game: Game, private buildings: Float32Array) {
    this.group.name = 'facilities';
  }

  // ---------------------------------------------------------------- materials
  private material(name: string): THREE.Material {
    name = name.replace(/\.\d+$/, '');
    let m = this.mats.get(name);
    if (m) return m;
    const vc = { vertexColors: true };
    const paint = (color: number, rough = 0.55, metal = 0.25) => {
      const p = bmMaterial('blue_metal_plate', 1, 1, color, { ...vc, metalness: metal });
      p.map = null;
      p.roughness = rough / 0.5;
      return p;
    };
    const glow = (color: number, day: number, night: number) => {
      const e = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: color, emissiveIntensity: day, roughness: 0.4 });
      this.lit.push({ m: e, day, night });
      return e;
    };
    switch (name) {
      case 'painted_metal_shutter':
        m = bmMaterial(name, 1, 1, 0xc23a2c, { ...vc, metalness: 0.2 });
        break;
      case 'brick_wall_001':
      case 'granite_tile':
      case 'brushed_concrete':
      case 'green_metal_rust':
        m = bmMaterial(name as BmTexId, 1, 1, name === 'brushed_concrete' ? 0xd9d6cf : name === 'granite_tile' ? 0xcfcdc8 : 0xffffff, vc);
        // Flamed granite and brick are matt: the sky must not wash them out.
        (m as THREE.MeshStandardMaterial).envMapIntensity = name === 'green_metal_rust' ? 0.6 : 0.3;
        break;
      case 'paint_white':
        m = paint(0xdcdad3);
        break;
      case 'paint_dark':
        m = paint(0x23262a, 0.45, 0.5);
        break;
      case 'paint_red':
        m = paint(0xb02a20);
        break;
      case 'paint_blue':
        m = paint(0x1d3f7a);
        break;
      case 'letters':
        m = new THREE.MeshStandardMaterial({ color: 0xc8ad74, metalness: 0.85, roughness: 0.38, vertexColors: true });
        break;
      case 'glass':
        m = new THREE.MeshStandardMaterial({ color: 0x1c2b31, metalness: 0.7, roughness: 0.08, envMapIntensity: 1.4 });
        break;
      case 'emit_warm':
        m = glow(0xffc27a, 0.25, 3.2);
        break;
      case 'emit_white':
        m = glow(0xf2f4ff, 0.3, 3.0);
        break;
      case 'emit_green':
        m = glow(0x35d07a, 0.9, 3.4);
        break;
      case 'emit_red':
      case 'emit_blue': {
        const e = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: name === 'emit_red' ? 0xff2a1a : 0x2a5cff, emissiveIntensity: 1, roughness: 0.3 });
        this.beacons.push(e);
        m = e;
        break;
      }
      default:
        m = new THREE.MeshStandardMaterial({ color: 0x888888, vertexColors: true });
    }
    this.mats.set(name, m);
    return m;
  }

  /** A copy of a model with the game's materials; its sign anchors by id. */
  private kit(id: ModelId) {
    const g = this.models.get(id)!.clone(true);
    const signs = new Map<string, THREE.Object3D>();
    g.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.material = this.material((mesh.material as THREE.Material).name);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
      } else if (/^sign/.test(o.name)) signs.set(o.name.replace(/^sign:?/, ''), o);
    });
    return { g, signs };
  }

  private hang(signs: Map<string, THREE.Object3D>, id: string, mat: (w: number, h: number) => THREE.Material) {
    const a = signs.get(id);
    if (!a) return;
    const p = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat(a.scale.x, a.scale.y));
    a.add(p);
  }

  // ---------------------------------------------------------------- queries
  private free(x: number, z: number, r: number) {
    const p = this.game.resolve_circle(x, z, r);
    return Math.abs(p[0] - x) + Math.abs(p[1] - z) < 1e-3;
  }

  private loadRoads(x: number, z: number, r: number) {
    const o = this.game.roads_near(x, z, r);
    this.roads = [];
    for (let i = 0; i < o.length; ) {
      const k = o[i] & 127, w = o[i + 1], n = o[i + 2];
      this.roads.push({ k, w, p: Array.from(o.subarray(i + 3, i + 3 + n * 2)) });
      i += 3 + n * 2;
    }
  }

  /** Distance to the nearest road edge (carriageways and alleys; footways when asked). */
  private roadDist(x: number, z: number, foot = false) {
    let best = 1e9;
    for (const r of this.roads) {
      if (r.k === 10 || (r.k === 7 && !foot)) continue;
      for (let i = 0; i + 3 < r.p.length; i += 2) {
        const d = segDist(x, z, r.p[i], r.p[i + 1], r.p[i + 2], r.p[i + 3]) - r.w / 2;
        if (d < best) best = d;
      }
    }
    return best;
  }

  private addBox(x: number, z: number, yaw: number, hx: number, hz: number, h: number) {
    this.obstacles.push(x, z, yaw, hx, hz, h);
  }

  // ---------------------------------------------------------------- names
  private used = new Set<string>();
  private nameOf(p: RawPlace) {
    const dong = dongAt(p.x, p.z).replace(/제?\d*동$/, '');
    const uniq = (make: (mid: string) => string) => {
      for (const mid of ['', '중앙', '제일', '새', '한']) {
        const n = make(mid);
        if (!this.used.has(n)) {
          this.used.add(n);
          return n;
        }
      }
      return make('');
    };
    switch (p.k) {
      case 'police':
        return uniq((m) => `${dong}${m}${/지구대/.test(p.n) ? '지구대' : /경찰서$/.test(p.n) ? '경찰서' : '치안센터'}`);
      case 'fire':
        return p.poly.length ? uniq((m) => `${fireNameAt(p.x, p.z)}${m}소방서`) : uniq((m) => `${dong}${m}119안전센터`);
      case 'hospital':
        return uniq((m) => `${dong}${m}${/한방/.test(p.n) ? '온누리한방병원' : '한빛병원'}`);
      case 'school': {
        const lv = /외국인|국제/.test(p.n) ? '국제학교' : /고등/.test(p.n) ? '고등학교' : /중학/.test(p.n) ? '중학교' : '초등학교';
        return uniq((m) => `${dong}${m}${lv}`);
      }
      default:
        return UNI;
    }
  }

  // ---------------------------------------------------------------- load
  async load(region: string) {
    const [raw] = await Promise.all([
      fetch(`data/${region}.places.json`).then((r) => (r.ok ? (r.json() as Promise<{ places: RawPlace[] }>) : { places: [] })).catch(() => ({ places: [] as RawPlace[] })),
      ...MODELS.map(async (id) => {
        const g = await new GLTFLoader().loadAsync(`models/fac_${id}.glb`);
        this.models.set(id, g.scene);
      }),
    ]);
    for (const p of raw.places) {
      if (p.k === 'school' && (!p.n || /학원/.test(p.n)) && !p.poly.length) continue;
      // The fictional campus is Hongdae's; other regions' colleges stay ordinary buildings.
      if (p.k === 'university' && region !== 'hongdae' && !(region === 'seoul' && areaAt(p.x, p.z).id === 'hongdae')) continue;
      const site = new THREE.Group();
      this.loadRoads(p.x, p.z, p.poly.length ? 420 : 90);
      let door: Facility['door'] | null = null;
      const name = this.nameOf(p);
      if (p.k === 'police' || p.k === 'fire' || p.k === 'hospital') door = this.front(p, name, site);
      else if (p.k === 'school' && p.poly.length) door = this.school(p, name, site);
      else if (p.k === 'university' && p.poly.length) door = this.university(p, site);
      if (!door) continue;
      let r = 40;
      for (let i = 0; i < p.poly.length; i += 2) r = Math.max(r, Math.hypot(p.poly[i] - p.x, p.poly[i + 1] - p.z));
      this.sites.push({ x: p.x, z: p.z, r, g: site });
      site.visible = false;
      this.group.add(site);
      const bay = this.bayOf.get(p) ?? undefined;
      this.list.push({ k: p.k, name, x: p.x, z: p.z, door, bay });
    }
    if (this.obstacles.length) this.game.add_obstacles(new Float32Array(this.obstacles));
    return this.list;
  }

  /** Nearest facility of a kind (respawn at a hospital, release at a police box). */
  nearest(k: PlaceKind, x: number, z: number) {
    let best: Facility | null = null, bd = Infinity;
    for (const f of this.list) {
      if (f.k !== k) continue;
      const d = Math.hypot(f.door.x - x, f.door.z - z);
      if (d < bd) (bd = d), (best = f);
    }
    return best;
  }

  update(px: number, pz: number, night: number, t: number) {
    for (const s of this.sites) s.g.visible = Math.hypot(s.x - px, s.z - pz) < s.r + SHOW;
    for (const l of this.lit) l.m.emissiveIntensity = l.day + (l.night - l.day) * night;
    // Police beacons: red and blue alternate.
    for (let i = 0; i < this.beacons.length; i++) this.beacons[i].emissiveIntensity = (Math.floor(t * 2.5) + i) % 2 ? 0.15 : 2.2 + night * 2;
  }

  // ---------------------------------------------------------------- station fronts
  private bayOf = new Map<RawPlace, { x: number; z: number; yaw: number }>();

  /** True when a vehicle (half width, half length) fits at (x, z, yaw) clear of walls and carriageways. */
  private fits(x: number, z: number, yaw: number, hw: number, hl: number) {
    const fx = Math.sin(yaw), fz = Math.cos(yaw);
    for (const t of [-1, -0.5, 0, 0.5, 1]) {
      const qx = x + fx * hl * t, qz = z + fz * hl * t;
      if (!this.free(qx, qz, hw + 0.15) || this.roadDist(qx, qz) < hw + 0.2) return false;
    }
    return true;
  }

  private front(p: RawPlace, name: string, site: THREE.Group) {
    const b = this.buildings;
    const kit = KIT[p.k as 'police' | 'fire' | 'hospital'];
    let best: { s: number; mx: number; mz: number; nx: number; nz: number; len: number } | null = null;
    for (let i = 0; i < b.length; ) {
      const n = b[i++];
      const i0 = i;
      i += n * 2;
      if (n < 3) continue;
      let near = Infinity;
      const inside = p.poly.length ? inPoly(b[i0], b[i0 + 1], p.poly) : inPoly(p.x, p.z, b, i0, n);
      for (let k = 0; k < n; k++) {
        const k2 = (k + 1) % n;
        near = Math.min(near, segDist(p.x, p.z, b[i0 + k * 2], b[i0 + k * 2 + 1], b[i0 + k2 * 2], b[i0 + k2 * 2 + 1]));
      }
      if (!inside && near > 14) continue;
      for (let k = 0; k < n; k++) {
        const ax = b[i0 + k * 2], az = b[i0 + k * 2 + 1];
        const k2 = (k + 1) % n;
        const ex = b[i0 + k2 * 2] - ax, ez = b[i0 + k2 * 2 + 1] - az;
        const len = Math.hypot(ex, ez);
        if (len < kit.w * 0.72) continue;
        const mx = ax + ex / 2, mz = az + ez / 2;
        let nx = ez / len, nz = -ex / len;
        if (inPoly(mx + nx * 0.6, mz + nz * 0.6, b, i0, n)) (nx = -nx), (nz = -nz);
        if (!this.free(mx + nx * 1.4, mz + nz * 1.4, 0.6) || !this.free(mx + nx * kit.d, mz + nz * kit.d, 0.8)) continue;
        const rd = this.roadDist(mx + nx * 2, mz + nz * 2);
        if (rd > 40) continue;
        const s = (inside ? 6 : 0) - near * 0.3 - Math.abs(rd - (kit.d + 1)) * 0.25 + Math.min(len, kit.w * 1.3) * 0.2;
        if (!best || s > best.s) best = { s, mx, mz, nx, nz, len };
      }
    }
    if (!best) return null;
    const { mx, mz, nx, nz } = best;
    const yaw = Math.atan2(nx, nz);
    const sx = Math.min(1, (best.len - 0.2) / kit.w);
    const { g, signs } = this.kit(p.k as 'police' | 'fire' | 'hospital');
    const y = this.game.ground_y(mx + nx * 1.5, mz + nz * 1.5);
    g.position.set(mx + nx * 0.03, y, mz + nz * 0.03);
    g.rotation.y = yaw;
    g.scale.set(sx, 1, 1);
    site.add(g);
    const at = (lx: number, lz: number) => [mx + lx * sx * Math.cos(yaw) + lz * Math.sin(yaw), mz - lx * sx * Math.sin(yaw) + lz * Math.cos(yaw)] as const;
    if (p.k === 'police') {
      this.hang(signs, 'main', (w, h) =>
        board(w, h, (c, W, H) => {
          c.fillStyle = '#17366e';
          c.fillRect(0, 0, W, H);
          c.fillStyle = '#f4f1e8';
          c.textBaseline = 'middle';
          fit(c, name, H * 0.35, H * 0.52, W * 0.62, H * 0.62);
          c.textAlign = 'right';
          c.fillStyle = '#e7c35a';
          fit(c, 'POLICE', W - H * 0.35, H * 0.54, W * 0.26, H * 0.44, 700);
        }, 0.35),
      );
      this.hang(signs, 'board', (w, h) =>
        board(w, h, (c, W, H) => {
          c.fillStyle = '#e9e4d6';
          c.fillRect(0, 0, W, H);
          c.fillStyle = '#17366e';
          c.fillRect(0, 0, W, H * 0.2);
          c.fillStyle = '#fff';
          c.textBaseline = 'middle';
          fit(c, '주민 안내', W * 0.05, H * 0.105, W * 0.9, H * 0.14);
          c.fillStyle = '#3a3a3a';
          const lines = ['분실물은 지구대로', '심야 순찰 강화 구역', '보이스피싱 주의', '112 신고는 문자도 됩니다'];
          lines.forEach((l, i) => fit(c, `· ${l}`, W * 0.06, H * (0.34 + i * 0.16), W * 0.88, H * 0.1, 600));
        }),
      );
      for (const lx of [-3.05, 3.05]) this.addBox(...at(lx, 1.7), yaw, 0.12, 0.12, 3);
    } else if (p.k === 'fire') {
      this.hang(signs, 'main', (w, h) =>
        board(w, h, (c, W, H) => {
          c.fillStyle = '#ece8df';
          c.fillRect(0, 0, W, H);
          c.fillStyle = '#b02a20';
          c.textBaseline = 'middle';
          c.textAlign = 'center';
          fit(c, name, W / 2, H * 0.54, W * 0.8, H * 0.7);
        }),
      );
      this.addBox(...at(7.9, 0.4), yaw, 0.12, 0.12, 7);
    } else {
      this.hang(signs, 'main', (w, h) =>
        board(w, h, (c, W, H) => {
          c.fillStyle = '#f3f1ea';
          c.fillRect(0, 0, W, H);
          c.fillStyle = '#b3261e';
          c.fillRect(0, 0, W * 0.3, H);
          c.fillStyle = '#fff';
          c.textBaseline = 'middle';
          c.textAlign = 'center';
          fit(c, '응급실', W * 0.15, H * 0.42, W * 0.26, H * 0.5);
          fit(c, 'EMERGENCY', W * 0.15, H * 0.8, W * 0.26, H * 0.2, 700);
          c.fillStyle = '#1f5a45';
          fit(c, name, W * 0.65, H * 0.54, W * 0.62, H * 0.6);
        }, 0.45),
      );
      this.hang(signs, 'pylon', (w, h) =>
        board(w, h, (c, W, H) => {
          c.fillStyle = '#f3f1ea';
          c.fillRect(0, 0, W, H);
          c.fillStyle = '#1f5a45';
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          const chars = [...name];
          const step = (H * 0.92) / chars.length;
          c.font = `800 ${Math.min(W * 0.8, step * 0.9)}px Pretendard, sans-serif`;
          chars.forEach((ch, i) => c.fillText(ch, W / 2, H * 0.04 + step * (i + 0.5)));
        }, 0.5),
      );
      for (const lx of [-4.45, 4.45]) for (const lz of [0.5, 5.0]) this.addBox(...at(lx, lz), yaw, 0.25, 0.25, 3.8);
      this.addBox(...at(6.7, 5.0), yaw, 0.8, 0.25, 6.8);
    }
    // The station's vehicle: the fire engine nose out in front of a bay door, the ambulance
    // under the canopy alongside the entrance, the patrol car beside the box or in front of it.
    const side = yaw + Math.PI / 2;
    const tries: [number, number, number, number, number][] =
      p.k === 'fire'
        ? [[4.6, 3.6, yaw, 0.88, 2.56], [-4.6, 3.6, yaw, 0.88, 2.56], [0, 3.6, yaw, 0.88, 2.56], [0, 2.2, side, 0.88, 2.56]]
        : p.k === 'hospital'
          ? [[0.6, 3.7, side, 0.88, 2.56], [0, 8.6, side, 0.88, 2.56], [7.6, 2.0, side, 0.88, 2.56], [-7.6, 2.0, side, 0.88, 2.56]]
          : [[6.6, 1.5, side, 0.93, 2.42], [-6.6, 1.5, side, 0.93, 2.42], [0, 4.6, side, 0.93, 2.42], [0, 5.6, side, 0.93, 2.42]];
    for (const [lx, lz, cy, hw, hl] of tries) {
      const [cx, cz] = at(lx, lz);
      if (!this.fits(cx, cz, cy, hw, hl)) continue;
      this.bayOf.set(p, { x: cx, z: cz, yaw: cy });
      break;
    }
    const d = kit.d + 1.5;
    return { x: mx + nx * d, z: mz + nz * d, nx, nz };
  }

  // ---------------------------------------------------------------- grounds
  /** Fence round an outline, open at roads, paths, buildings and `gaps` (x, z, radius). */
  private fence(poly: number[], site: THREE.Group, gaps: [number, number, number][]) {
    const mats: THREE.Matrix4[] = [];
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
    const n = poly.length / 2;
    for (let i = 0; i < n; i++) {
      const ax = poly[i * 2], az = poly[i * 2 + 1];
      const bx = poly[((i + 1) % n) * 2], bz = poly[((i + 1) % n) * 2 + 1];
      const len = Math.hypot(bx - ax, bz - az);
      if (len < 1.5) continue;
      const cnt = Math.max(1, Math.round(len / 3));
      const step = len / cnt;
      const ux = (bx - ax) / len, uz = (bz - az) / len;
      const yaw = Math.atan2(-uz, ux);
      let run = -1;
      const flush = (end: number) => {
        if (run < 0) return;
        const a0 = run * step, a1 = end * step;
        this.addBox(ax + (ux * (a0 + a1)) / 2, az + (uz * (a0 + a1)) / 2, yaw, (a1 - a0) / 2, 0.2, 2.0);
        run = -1;
      };
      for (let k = 0; k < cnt; k++) {
        const mx = ax + ux * step * (k + 0.5), mz = az + uz * step * (k + 0.5);
        const ok = this.free(mx, mz, 0.45) && this.roadDist(mx, mz, true) > 1.2 && !gaps.some((g) => Math.hypot(g[0] - mx, g[1] - mz) < g[2]);
        if (!ok) {
          flush(k);
          continue;
        }
        if (run < 0) run = k;
        const sx = ax + ux * step * k, sz = az + uz * step * k;
        q.setFromAxisAngle(up, yaw);
        m4.compose(new THREE.Vector3(sx, this.game.ground_y(mx, mz), sz), q, new THREE.Vector3(step / 3, 1, 1));
        mats.push(m4.clone());
      }
      flush(cnt);
    }
    if (!mats.length) return;
    this.models.get('fence')!.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      const im = new THREE.InstancedMesh(mesh.geometry, this.material((mesh.material as THREE.Material).name), mats.length);
      mats.forEach((m, i) => im.setMatrixAt(i, m));
      im.castShadow = true;
      im.receiveShadow = true;
      im.frustumCulled = false;
      site.add(im);
    });
  }

  /** Flat surface over an outline or disc, textured in metres. */
  private surface(shape: THREE.Shape, tex: BmTexId, tile: number, y: number, tint = 0xffffff) {
    const geo = new THREE.ShapeGeometry(shape, 24);
    const uv = geo.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / tile, uv.getY(i) / tile);
    geo.rotateX(Math.PI / 2);
    const m = bmMaterial(tex, 1, 1, tint, { side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.y = y;
    mesh.receiveShadow = true;
    return mesh;
  }

  /** The most open point inside an outline: [x, z, clear radius]. */
  private clearing(poly: number[], radii: number[], step: number, ok: (x: number, z: number, r: number) => boolean = () => true) {
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity, cx = 0, cz = 0;
    for (let i = 0; i < poly.length; i += 2) {
      x0 = Math.min(x0, poly[i]), x1 = Math.max(x1, poly[i]), z0 = Math.min(z0, poly[i + 1]), z1 = Math.max(z1, poly[i + 1]);
      cx += poly[i], cz += poly[i + 1];
    }
    cx /= poly.length / 2, cz /= poly.length / 2;
    const out: [number, number, number][] = [];
    for (let z = z0 + step / 2; z < z1; z += step)
      for (let x = x0 + step / 2; x < x1; x += step) {
        if (!inPoly(x, z, poly)) continue;
        for (const r of radii) {
          let edge = Infinity;
          for (let i = 0, n = poly.length / 2; i < n; i++) edge = Math.min(edge, segDist(x, z, poly[i * 2], poly[i * 2 + 1], poly[((i + 1) % n) * 2], poly[((i + 1) % n) * 2 + 1]));
          if (edge < r + 1 || !this.free(x, z, r) || !ok(x, z, r)) continue;
          out.push([x, z, r]);
          break;
        }
      }
    out.sort((a, b) => b[2] - a[2] || Math.hypot(a[0] - cx, a[1] - cz) - Math.hypot(b[0] - cx, b[1] - cz));
    return out;
  }

  private school(p: RawPlace, name: string, site: THREE.Group) {
    const poly = p.poly.slice(0, p.poly.length - (p.poly[0] === p.poly[p.poly.length - 2] && p.poly[1] === p.poly[p.poly.length - 1] ? 2 : 0));
    const n = poly.length / 2;
    // Gate: the fence point closest to a street, with room for the posts.
    let gate: { x: number; z: number; nx: number; nz: number; d: number } | null = null;
    for (let i = 0; i < n; i++) {
      const ax = poly[i * 2], az = poly[i * 2 + 1], bx = poly[((i + 1) % n) * 2], bz = poly[((i + 1) % n) * 2 + 1];
      const len = Math.hypot(bx - ax, bz - az);
      if (len < 14) continue;
      for (let s = 7; s <= len - 7; s += 3) {
        const x = ax + ((bx - ax) * s) / len, z = az + ((bz - az) * s) / len;
        let nx = (bz - az) / len, nz = -(bx - ax) / len;
        if (inPoly(x + nx * 2, z + nz * 2, poly)) (nx = -nx), (nz = -nz);
        const d = this.roadDist(x, z);
        if (d > 25 || !this.free(x, z, 1.2) || !this.free(x - nx * 4, z - nz * 4, 2) || !this.free(x + nx * 2.5, z + nz * 2.5, 1.5)) continue;
        if (!gate || d < gate.d) gate = { x, z, nx, nz, d };
      }
    }
    const gaps: [number, number, number][] = [];
    if (gate) {
      const yaw = Math.atan2(gate.nx, gate.nz);
      const { g, signs } = this.kit('schoolgate');
      g.position.set(gate.x, this.game.ground_y(gate.x, gate.z), gate.z);
      g.rotation.y = yaw;
      site.add(g);
      const plate = (text: string) => (w: number, h: number) =>
        board(w, h, (c, W, H) => {
          c.fillStyle = '#2b2a26';
          c.fillRect(0, 0, W, H);
          c.fillStyle = '#d9c48a';
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          const ch = [...text];
          const step = (H * 0.92) / ch.length;
          c.font = `800 ${Math.min(W * 0.78, step * 0.92)}px Pretendard, serif`;
          ch.forEach((s, i) => c.fillText(s, W / 2, H * 0.04 + step * (i + 0.5)));
        });
      this.hang(signs, 'post_l', plate(name));
      this.hang(signs, 'post_r', plate('꿈을키우는배움터'));
      const at = (lx: number, lz: number) => [gate!.x + lx * Math.cos(yaw) + lz * Math.sin(yaw), gate!.z - lx * Math.sin(yaw) + lz * Math.cos(yaw)] as const;
      for (const lx of [-3.9, 3.9]) this.addBox(...at(lx, 0), yaw, 0.5, 0.5, 2.8);
      this.addBox(...at(6.2, -1.8), yaw, 1.15, 1.15, 2.3);
      gaps.push([gate.x, gate.z, 4.7]);
    }
    this.fence(poly, site, gaps);
    // Yard: sand over the grounds, a track and goals in the most open part.
    const shape = new THREE.Shape();
    for (let i = 0; i < n; i++) (i ? shape.lineTo(poly[i * 2], poly[i * 2 + 1]) : shape.moveTo(poly[i * 2], poly[i * 2 + 1]));
    site.add(this.surface(shape, 'playground_sand', 5, 0.03, 0xd9cbb0));
    const open = this.clearing(poly, [30, 26, 22, 18, 14, 11], 5)[0];
    if (open) {
      const [cx, cz] = open;
      this.yards.push({ x: cx, z: cz, name });
      const reach = (a: number) => {
        const dx = Math.cos(a), dz = Math.sin(a);
        let d = 4;
        while (d < 64 && inPoly(cx + dx * d, cz + dz * d, poly) && this.free(cx + dx * d, cz + dz * d, 1.5)) d += 2;
        return d;
      };
      let ba = 0, bl = 0;
      for (let a = 0; a < Math.PI; a += Math.PI / 12) {
        const l = Math.min(reach(a), reach(a + Math.PI));
        if (l > bl) (bl = l), (ba = a);
      }
      const short = Math.min(reach(ba + Math.PI / 2), reach(ba - Math.PI / 2));
      const rT = Math.max(7, Math.min(16, short - 5));
      const half = Math.max(0, Math.min(28, bl - rT - 5));
      const ux = Math.cos(ba), uz = Math.sin(ba), vx = -uz, vz = ux;
      if (short >= 12) {
        // Stadium-shaped track, 3.6 m wide, with white edge lines.
        const path: [number, number][] = [];
        const seg = 24;
        for (let i = 0; i <= seg; i++) {
          const a = -Math.PI / 2 + (Math.PI * i) / seg;
          path.push([half + Math.cos(a) * rT, Math.sin(a) * rT]);
        }
        for (let i = 0; i <= seg; i++) {
          const a = Math.PI / 2 + (Math.PI * i) / seg;
          path.push([-half + Math.cos(a) * rT, Math.sin(a) * rT]);
        }
        path.push(path[0]);
        const ring = (off0: number, off1: number, y: number, mat: THREE.Material, tile: number) => {
          const pos: number[] = [], uv: number[] = [], idx: number[] = [];
          let along = 0;
          for (let i = 0; i < path.length; i++) {
            const [lx, lz] = path[i];
            const [px, pz] = path[Math.max(0, i - 1)], [qx, qz] = path[Math.min(path.length - 1, i + 1)];
            const tl = Math.hypot(qx - px, qz - pz) || 1;
            const ox = (qz - pz) / tl, oz = -(qx - px) / tl;
            if (i) along += Math.hypot(lx - px, lz - pz);
            for (const o of [off0, off1]) {
              const x = lx + ox * o, z = lz + oz * o;
              pos.push(cx + ux * x + vx * z, y, cz + uz * x + vz * z);
              uv.push(along / tile, (o - off0) / tile);
            }
            if (i) idx.push(i * 2 - 2, i * 2, i * 2 - 1, i * 2 - 1, i * 2, i * 2 + 1);
          }
          const geo = new THREE.BufferGeometry();
          geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
          geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
          geo.setIndex(idx);
          geo.computeVertexNormals();
          const mesh = new THREE.Mesh(geo, mat);
          mesh.receiveShadow = true;
          site.add(mesh);
        };
        // The sand is pulled towards the camera so it wins over the ground; the track and its lines have to be pulled further.
        const track = bmMaterial('rubberized_track', 1, 1, 0xffffff, { side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
        const line = new THREE.MeshStandardMaterial({ color: 0xe8e6de, roughness: 0.8, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 });
        ring(-1.8, 1.8, 0.075, track, 2.5);
        for (const o of [-1.8, -0.6, 0.6, 1.8]) ring(o - 0.04, o + 0.04, 0.085, line, 1);
        if (half >= 8)
          for (const s of [-1, 1]) {
            const { g } = this.kit('goal');
            const gx = cx + ux * (half + rT - 5) * s, gz = cz + uz * (half + rT - 5) * s;
            g.position.set(gx, 0.03, gz);
            g.rotation.y = Math.atan2(-ux * s, -uz * s);
            site.add(g);
          }
      }
      // Podium at the side of the yard, facing it.
      for (const s of [1, -1]) {
        const d = (short >= 12 ? rT + 2 : 2) + 4.5;
        const x = cx + vx * d * s, z = cz + vz * d * s;
        if (!inPoly(x + vx * 4 * s, z + vz * 4 * s, poly) || !this.free(x, z, 5)) continue;
        const { g, signs } = this.kit('podium');
        const yaw = Math.atan2(-vx * s, -vz * s);
        g.position.set(x, 0.03, z);
        g.rotation.y = yaw;
        site.add(g);
        this.hang(signs, 'main', (w, h) =>
          board(w, h, (c, W, H) => {
            c.fillStyle = '#1d3f7a';
            c.fillRect(0, 0, W, H);
            c.fillStyle = '#f1eee4';
            c.textAlign = 'center';
            c.textBaseline = 'middle';
            fit(c, name, W / 2, H * 0.55, W * 0.9, H * 0.7);
          }),
        );
        this.addBox(x, z, yaw, 4.5, 2.0, 1.1);
        break;
      }
    }
    return gate ? { x: gate.x + gate.nx * 3.5, z: gate.z + gate.nz * 3.5, nx: gate.nx, nz: gate.nz } : { x: p.x, z: p.z };
  }

  private university(p: RawPlace, site: THREE.Group) {
    const poly = p.poly.slice(0, p.poly.length - 2);
    const n = poly.length / 2;
    // Main gate: where a road crosses the outline, the crossing nearest the station (origin).
    let gate: { x: number; z: number; dx: number; dz: number; s: number } | null = null;
    for (const r of this.roads) {
      if (r.k < 1 || r.k > 5) continue;
      for (let i = 0; i + 3 < r.p.length; i += 2) {
        const ax = r.p[i], az = r.p[i + 1], bx = r.p[i + 2], bz = r.p[i + 3];
        const ia = inPoly(ax, az, poly), ib = inPoly(bx, bz, poly);
        if (ia === ib) continue;
        // Towards the inside.
        const len = Math.hypot(bx - ax, bz - az) || 1;
        const sgn = ib ? 1 : -1;
        const dx = ((bx - ax) / len) * sgn, dz = ((bz - az) / len) * sgn;
        // Crossing point by bisection.
        let lo = 0, hi = 1;
        for (let k = 0; k < 12; k++) {
          const m = (lo + hi) / 2;
          if (inPoly(ax + (bx - ax) * m, az + (bz - az) * m, poly) === ia) lo = m;
          else hi = m;
        }
        const x = ax + (bx - ax) * lo + dx * 9, z = az + (bz - az) * lo + dz * 9;
        const px = -dz, pz = dx;
        if (![-10.75, 10.75].every((o) => this.free(x + px * o, z + pz * o, 4.4))) continue;
        const s = Math.hypot(x, z) - (r.k <= 4 ? 40 : 0);
        if (!gate || s < gate.s) gate = { x, z, dx, dz, s };
      }
    }
    const gaps: [number, number, number][] = [];
    if (gate) {
      // The front faces out of the campus.
      const yaw = Math.atan2(-gate.dx, -gate.dz);
      const { g, signs } = this.kit('gate');
      g.position.set(gate.x, this.game.ground_y(gate.x, gate.z), gate.z);
      g.rotation.y = yaw;
      site.add(g);
      this.hang(signs, 'banner', (w, h) =>
        board(w, h, (c, W, H) => {
          c.fillStyle = '#f2efe6';
          c.fillRect(0, 0, W, H);
          c.fillStyle = '#7d2a22';
          c.fillRect(0, 0, W, H * 0.12);
          c.fillRect(0, H * 0.88, W, H * 0.12);
          c.fillStyle = '#26221d';
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          fit(c, '2026 미술대학 졸업작품전 · 12.08 – 12.14 · 현대미술관', W / 2, H * 0.52, W * 0.94, H * 0.5);
        }),
      );
      const at = (lx: number, lz: number) => [gate!.x + lx * Math.cos(yaw) + lz * Math.sin(yaw), gate!.z - lx * Math.sin(yaw) + lz * Math.cos(yaw)] as const;
      for (const lx of [-10.75, 10.75]) this.addBox(...at(lx, 0), yaw, 4.3, 2.2, 18);
      this.addBox(...at(-10.8, 4.4), yaw, 1.3, 1.3, 2.4);
      gaps.push([gate.x, gate.z, 16]);
      this.campus = { x: gate.x, z: gate.z, yaw };
    }
    this.fence(poly, site, gaps);
    // Lawns in the open spaces, sculpture on the first few.
    const spots = this.clearing(poly, [16, 12, 9], 8, (x, z, r) => this.roadDist(x, z, true) > r + 1 && (!gate || Math.hypot(gate.x - x, gate.z - z) > r + 20));
    const picked: [number, number, number][] = [];
    for (const s of spots) {
      if (picked.length >= 8) break;
      if (picked.some((q) => Math.hypot(q[0] - s[0], q[1] - s[1]) < 55)) continue;
      picked.push(s);
    }
    const kerb = this.material('granite_tile');
    picked.forEach(([x, z, r], i) => {
      const R = r - 1.5;
      const shape = new THREE.Shape();
      shape.absarc(x, z, R, 0, Math.PI * 2, false);
      site.add(this.surface(shape, 'sparse_grass', 4, 0.06));
      const ring = new THREE.Mesh(new THREE.TorusGeometry(R, 0.14, 6, 48).rotateX(Math.PI / 2), kerb);
      ring.position.set(x, 0.07, z);
      site.add(ring);
      if (i < 3) {
        const { g, signs } = this.kit('sculpture');
        g.position.set(x, 0.05, z);
        g.rotation.y = i * 1.3;
        g.scale.setScalar(i === 0 ? 1.5 : 1.1);
        site.add(g);
        this.hang(signs, 'plate', (w, h) =>
          board(w, h, (c, W, H) => {
            c.fillStyle = '#3a3630';
            c.fillRect(0, 0, W, H);
            c.fillStyle = '#d9c48a';
            c.textAlign = 'center';
            c.textBaseline = 'middle';
            fit(c, ['〈순환〉 조소과', '〈매듭〉 금속조형', '〈끝없는 길〉'][i], W / 2, H * 0.55, W * 0.9, H * 0.55);
          }),
        );
        this.addBox(x, z, i * 1.3, 1.4 * (i === 0 ? 1.5 : 1.1), 1.4 * (i === 0 ? 1.5 : 1.1), 1.0);
      }
    });
    return gate ? { x: gate.x - gate.dx * 14, z: gate.z - gate.dz * 14, nx: -gate.dx, nz: -gate.dz } : { x: p.x, z: p.z };
  }
}
