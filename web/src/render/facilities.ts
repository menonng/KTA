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
//   - university: fence round the campus (open where its roads cross), the main gate: the
//     gate building the campus road runs through (홍문관; the datatool splits it into two wings
//     and a block over the road, built here) or else the arched gate over the road nearest the
//     station; paving, the pitches, stands, courts, lawns, parking and trees OSM maps inside it
//     (render/grounds.ts), sculpture in the plazas, a campus map by the gate
//   - other colleges: their grounds, without a gate or a name
// Names are the game's own: public ones follow the 동 (서교치안센터, 서교초등학교), private ones
// are made up (한빛병원), and the university is the fictional 홍예대학교.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Game } from '../wasm/kta_wasm';
import { bmMaterial, canvasTexture, type BmTexId } from './bmtex';
import { dongAt, fireNameAt } from '../sim/dongs';
import { areaAt } from '../world/areas';
import { edgeDist, flat, frame, hoopGeometry, Lines, metricUV, obb, pitchMarkings, pitchSurface, portalMeshes, standGeometry, area, type GroundFeat, type Portal } from './grounds';
import { MODEL, type ModelInst } from './models';

export type PlaceKind = 'police' | 'fire' | 'hospital' | 'school' | 'university';
interface RawPlace {
  k: PlaceKind;
  n: string;
  x: number;
  z: number;
  poly: number[];
  /** What OSM maps inside the grounds: pitches, stands, lawns, parking. */
  g?: GroundFeat[];
  /** The campus's buildings (height, outline), for the map board. */
  b?: { h: number; p: number[] }[];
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

/** An outline without its closing point. */
function open(p: number[]) {
  const n = p.length;
  return n >= 4 && p[0] === p[n - 2] && p[1] === p[n - 1] ? p.slice(0, n - 2) : p;
}

function scaleUV(g: THREE.BufferGeometry, k: number) {
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / k, uv.getY(i) / k);
  return g;
}

/** Stable pseudo-random in [0, 1) from a position. */
function hash(x: number, z: number, k = 0) {
  const s = Math.sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453;
  return s - Math.floor(s);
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
  /** Trees planted on the grounds, drawn by the instanced model layer (main sets them). */
  readonly trees: ModelInst[] = [];
  private portals: Portal[] = [];
  private portalFaces = new Map<Portal, ReturnType<typeof portalMeshes>>();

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

  /** Inside some building's footprint (collision only pushes out near the walls). */
  private inBuilding(x: number, z: number) {
    const b = this.buildings;
    for (let i = 0; i < b.length; ) {
      const n = b[i++];
      const i0 = i;
      i += n * 2;
      if (n >= 3 && Math.abs(b[i0] - x) < 150 && Math.abs(b[i0 + 1] - z) < 150 && inPoly(x, z, b, i0, n)) return true;
    }
    return false;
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
    type Raw = { places: RawPlace[]; portals?: Portal[] };
    const [raw] = await Promise.all([
      fetch(`data/${region}.places.json`).then((r) => (r.ok ? (r.json() as Promise<Raw>) : ({ places: [] } as Raw))).catch(() => ({ places: [] }) as Raw),
      ...MODELS.map(async (id) => {
        const g = await new GLTFLoader().loadAsync(`models/fac_${id}.glb`);
        this.models.set(id, g.scene);
      }),
    ]);
    // Gate buildings: the blocks over the roads through them (the wings are ordinary buildings).
    this.portals = raw.portals ?? [];
    for (const pt of this.portals) this.portal(pt);
    for (const p of raw.places) {
      if (p.k === 'school' && (!p.n || /학원/.test(p.n)) && !p.poly.length) continue;
      // The fictional campus is Hongdae's; other colleges get their grounds and no gate or name.
      if (p.k === 'university' && region !== 'hongdae' && !(region === 'seoul' && areaAt(p.x, p.z).id === 'hongdae')) {
        if (p.poly.length < 6 || !p.g?.length) continue;
        const site = new THREE.Group();
        this.loadRoads(p.x, p.z, 420);
        this.grounds(p, open(p.poly), site, 0.012, true);
        this.addSite(p.x, p.z, p.poly, site);
        continue;
      }
      const site = new THREE.Group();
      this.loadRoads(p.x, p.z, p.poly.length ? 420 : 90);
      let door: Facility['door'] | null = null;
      const name = this.nameOf(p);
      if (p.k === 'police' || p.k === 'fire' || p.k === 'hospital') door = this.front(p, name, site);
      else if (p.k === 'school' && p.poly.length) door = this.school(p, name, site);
      else if (p.k === 'university' && p.poly.length) door = this.university(p, site);
      if (!door) continue;
      this.addSite(p.x, p.z, p.poly, site);
      const bay = this.bayOf.get(p) ?? undefined;
      this.list.push({ k: p.k, name, x: p.x, z: p.z, door, bay });
    }
    if (this.obstacles.length) this.game.add_obstacles(new Float32Array(this.obstacles));
    return this.list;
  }

  private addSite(x: number, z: number, poly: number[], site: THREE.Group) {
    let r = 40;
    for (let i = 0; i < poly.length; i += 2) r = Math.max(r, Math.hypot(poly[i] - x, poly[i + 1] - z));
    this.sites.push({ x, z, r, g: site });
    site.visible = false;
    this.group.add(site);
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

  // ---------------------------------------------------------------- gate buildings
  /** Glass of a gate block: tinted, reflective, with the rooms behind lit at night (one tile = 8 bays by 4 storeys). */
  private glassMat() {
    const W = 256, H = 256, cw = W / 8, rh = H / 4;
    const cells: { lit: boolean; warm: boolean; blind: number }[] = [];
    for (let r = 0; r < 4; r++) for (let c = 0; c < 8; c++) {
      const h = hash(c, r, 3);
      cells.push({ lit: h < 0.45, warm: hash(c, r, 5) < 0.55, blind: hash(c, r, 7) < 0.35 ? 0.2 + hash(c, r, 9) * 0.5 : 0 });
    }
    // The glass of each storey is the lower 3.1 of its 4 m (the spandrel covers the rest).
    const cell = (g: CanvasRenderingContext2D, fill: (i: number, x: number, y: number, w: number, h: number) => void) => {
      for (let r = 0; r < 4; r++) for (let c = 0; c < 8; c++) {
        const y1 = H - r * rh, y0 = y1 - rh * 0.78;
        fill(r * 8 + c, c * cw, y0, cw, y1 - y0);
      }
    };
    const map = canvasTexture(W, H, (g) => {
      g.fillStyle = '#26343a';
      g.fillRect(0, 0, W, H);
      cell(g, (i, x, y, w, h) => {
        const k = cells[i];
        g.fillStyle = k.lit ? '#33454c' : '#223035';
        g.fillRect(x + 1, y, w - 2, h);
        if (k.blind) {
          // a roller blind part way down
          g.fillStyle = '#8f8a7e';
          g.fillRect(x + 1, y, w - 2, h * k.blind);
        }
      });
    });
    const em = canvasTexture(W, H, (g) => {
      g.fillStyle = '#000';
      g.fillRect(0, 0, W, H);
      cell(g, (i, x, y, w, h) => {
        const k = cells[i];
        if (!k.lit) return;
        g.fillStyle = k.warm ? '#ffd9a0' : '#e4ecff';
        g.fillRect(x + 1, y + h * k.blind, w - 2, h * (1 - k.blind));
        if (k.blind) {
          g.fillStyle = k.warm ? '#7a5c38' : '#5d6370';
          g.fillRect(x + 1, y, w - 2, h * k.blind);
        }
      });
    });
    for (const t of [map, em]) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    const m = new THREE.MeshStandardMaterial({ map, emissiveMap: em, emissive: 0xffffff, emissiveIntensity: 0, metalness: 0.55, roughness: 0.1, envMapIntensity: 1.25 });
    this.lit.push({ m, day: 0, night: 0.85 });
    return m;
  }

  /** The block over the road of a gate building, standing on its two wings. */
  private portal(pt: Portal) {
    const m = portalMeshes(pt);
    this.portalFaces.set(pt, m);
    const site = new THREE.Group();
    const add = (g: THREE.BufferGeometry | null, mat: THREE.Material, cast = true) => {
      if (!g) return;
      const mesh = new THREE.Mesh(g, mat);
      mesh.castShadow = cast;
      mesh.receiveShadow = true;
      site.add(mesh);
    };
    const stone = this.material('granite_tile');
    add(m.glass, this.glassMat());
    if (m.stone) add(metricUV(m.stone, 1.4), stone);
    add(m.mullions, new THREE.MeshStandardMaterial({ color: 0x3b3f43, metalness: 0.6, roughness: 0.42 }));
    add(m.soffit, stone, false);
    add(scaleUV(m.roof, 3), bmMaterial('brushed_concrete', 1, 1, 0x9c9a94));
    if (m.lights) {
      const e = new THREE.MeshStandardMaterial({ color: 0xdedede, emissive: 0xfff4e2, emissiveIntensity: 0.5, roughness: 0.5 });
      this.lit.push({ m: e, day: 0.5, night: 2.8 });
      add(m.lights, e, false);
    }
    // The wing walls along the opening, faced in stone from the road up to the soffit.
    const jg: THREE.BufferGeometry[] = [];
    for (const j of m.jambs) {
      const dx = j.x1 - j.x0, dz = j.z1 - j.z0, len = Math.hypot(dx, dz);
      if (len < 0.5) continue;
      // The opening lies on +n of the low cut and on -n of the high one.
      const off = -j.side * 0.06;
      jg.push(new THREE.BoxGeometry(len, pt.y0, 0.1).rotateY(Math.atan2(-dz, dx)).translate((j.x0 + j.x1) / 2 + m.frame.nx * off, pt.y0 / 2, (j.z0 + j.z1) / 2 + m.frame.nz * off));
    }
    if (jg.length) add(metricUV(mergeGeometries(jg), 1.4), stone);
    let cx = 0, cz = 0;
    const n = pt.p.length / 2;
    for (let i = 0; i < n; i++) (cx += pt.p[i * 2] / n), (cz += pt.p[i * 2 + 1] / n);
    this.addSite(cx, cz, pt.p, site);
  }

  /** The campus name down the outer pier of the gate building (弘藝大學校), on a stone panel. */
  private gateLetters(pt: Portal, out: [number, number], site: THREE.Group) {
    const m = this.portalFaces.get(pt);
    if (!m) return;
    let best: (typeof m.faces)[number] | null = null, bd = 0.4;
    for (const f of m.faces) {
      const dx = f.x1 - f.x0, dz = f.z1 - f.z0, l = Math.hypot(dx, dz);
      // a face across the road: along the cut direction
      const along = Math.abs((dx * m.frame.nx + dz * m.frame.nz) / l);
      const mx = (f.x0 + f.x1) / 2, mz = (f.z0 + f.z1) / 2;
      const side = (mx - (pt.a[0] + pt.b[0]) / 2) * out[0] + (mz - (pt.a[1] + pt.b[1]) / 2) * out[1];
      if (along > 0.8 && side > bd) (bd = side), (best = f);
    }
    if (!best) return;
    // Past the end of the face onto the wing, on whichever side there is wall.
    const dx = best.x1 - best.x0, dz = best.z1 - best.z0, l = Math.hypot(dx, dz);
    const ex = dx / l, ez = dz / l;
    let nx = ez, nz = -ex;
    if (nx * out[0] + nz * out[1] < 0) (nx = -nx), (nz = -nz);
    for (const [px, pz, sx, sz] of [[best.x0, best.z0, -ex, -ez], [best.x1, best.z1, ex, ez]]) {
      const x = px + sx * 1.9, z = pz + sz * 1.9;
      if (!this.inBuilding(x - nx * 0.6, z - nz * 0.6)) continue;
      const yaw = Math.atan2(nx, nz);
      const h = pt.y0 - 2.6;
      const panel = new THREE.Mesh(metricUV(new THREE.BoxGeometry(2.3, h, 0.14).rotateY(yaw).translate(x + nx * 0.07, 1.4 + h / 2, z + nz * 0.07), 1.4), this.material('granite_tile'));
      panel.castShadow = panel.receiveShadow = true;
      site.add(panel);
      const tex = canvasTexture(128, 640, (g) => {
        g.clearRect(0, 0, 128, 640);
        g.fillStyle = '#fff';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.font = `700 108px 'Noto Serif KR', 'Noto Serif CJK KR', serif`;
        [...'弘藝大學校'].forEach((ch, i) => g.fillText(ch, 64, 64 + i * 128));
      });
      const letters = new THREE.Mesh(
        new THREE.PlaneGeometry(1.7, Math.min(h - 0.6, 8.5)),
        new THREE.MeshStandardMaterial({ color: 0xb08d57, alphaMap: tex, transparent: false, alphaTest: 0.5, metalness: 0.85, roughness: 0.35 }),
      );
      letters.position.set(x + nx * 0.15, 1.4 + h - 0.3 - Math.min(h - 0.6, 8.5) / 2, z + nz * 0.15);
      letters.rotation.y = yaw;
      site.add(letters);
      return;
    }
  }

  // ---------------------------------------------------------------- grounds
  /**
   * What OSM maps inside school or campus grounds: paving over the campus, running tracks,
   * parking with its bays, playgrounds, pitches with their markings, goals and hoops, stands
   * stepping up from the pitch they face, lawns with trees. `y` is the height of the ground
   * they are laid on.
   */
  private grounds(p: RawPlace, poly: number[], site: THREE.Group, y: number, campus: boolean) {
    const feats = (p.g ?? []).filter((f) => f.p.length >= 6);
    const taken: number[][] = [];
    if (campus) site.add(flat(poly, 'patterned_concrete_pavers', 2.2, y, 0xd8d4cc, 1));
    for (const f of feats) {
      if (f.t === 'track') site.add(flat(f.p, 'rubberized_track', 2.5, y + 0.006, 0xffffff, 2));
      else if (f.t === 'play') site.add(flat(f.p, 'rubber_tiles', 1.2, y + 0.006, 0xffffff, 2));
      else if (f.t === 'parking') this.parking(f, site, y + 0.006);
      else continue;
      taken.push(f.p);
    }
    const pitches = feats.filter((f) => f.t === 'pitch' && area(f.p) > 60);
    for (const f of pitches) {
      const pm = pitchMarkings(f);
      const surf = pitchSurface(f, pm.kind);
      site.add(flat(f.p, surf.tex, surf.tile, y + 0.012, surf.tint, 3));
      site.add(pm.lines.mesh(y + 0.018, 0xe9e6dc, 5));
      for (const g of pm.goals) {
        const { g: k } = this.kit('goal');
        k.position.set(g.x, y + 0.012, g.z);
        k.rotation.y = g.yaw;
        k.scale.set(g.w, g.w > 1 ? 1.22 : 1, 1);
        site.add(k);
      }
      for (const h of pm.hoops) this.hoop(h.x, h.z, h.yaw, site);
      taken.push(f.p);
    }
    for (const f of feats) {
      if (f.t !== 'stand') continue;
      // The pitch it faces: the one nearest its outline.
      let P: GroundFeat | null = null, bd = 30;
      for (const q of pitches) {
        let d = Infinity;
        for (let i = 0; i < f.p.length; i += 2) d = Math.min(d, edgeDist(f.p[i], f.p[i + 1], q.p));
        if (d < bd) (bd = d), (P = q);
      }
      if (!P) continue;
      const st = standGeometry(f.p, P.p);
      const mesh = new THREE.Mesh(st.geo, this.standMat());
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.position.y = y;
      site.add(mesh);
      for (const b of st.boxes) this.addBox(...b);
      taken.push(f.p);
    }
    const kinds = campus ? [MODEL.tree_zelkova, MODEL.tree_cherry, MODEL.tree_pine, MODEL.tree_maple, MODEL.tree_zelkova] : [MODEL.tree_zelkova, MODEL.tree_cherry, MODEL.tree_plane, MODEL.tree];
    for (const f of feats) {
      if (f.t !== 'green' || area(f.p) < 25) continue;
      site.add(flat(f.p, 'sparse_grass', 3, y + 0.008, 0xf2f5ea, 2));
      this.plant(f.p, area(f.p) > 1500 ? 6.5 : 8, taken, kinds);
      this.benches(f.p, taken, site, y);
    }
    // Trees along the inside of the campus outline, clear of roads and buildings.
    if (campus) {
      const n = poly.length / 2;
      for (let i = 0; i < n; i++) {
        const ax = poly[i * 2], az = poly[i * 2 + 1], bx = poly[((i + 1) % n) * 2], bz = poly[((i + 1) % n) * 2 + 1];
        const len = Math.hypot(bx - ax, bz - az);
        let nx = -(bz - az) / len, nz = (bx - ax) / len;
        if (!inPoly((ax + bx) / 2 + nx * 2, (az + bz) / 2 + nz * 2, poly)) (nx = -nx), (nz = -nz);
        for (let s = 4; s < len - 4; s += 8) {
          const x = ax + ((bx - ax) * s) / len + nx * 2.6, z = az + ((bz - az) * s) / len + nz * 2.6;
          this.tree(x, z, kinds, taken);
        }
      }
    }
    return { pitches, taken };
  }

  private standMat() {
    let m = this.mats.get('_stand');
    if (!m) {
      m = bmMaterial('brushed_concrete', 1, 1, 0xcdcac2);
      (m as THREE.MeshStandardMaterial).envMapIntensity = 0.3;
      this.mats.set('_stand', m);
    }
    return m;
  }

  /** A tree at (x, z) if it is clear of buildings, paths and roads and of what else is laid out there. */
  private tree(x: number, z: number, kinds: number[], taken: number[][], gap = 1.1) {
    if (taken.some((t) => inPoly(x, z, t) || edgeDist(x, z, t) < 1)) return false;
    if (!this.free(x, z, gap) || this.roadDist(x, z, true) < 1.8) return false;
    const sc = 0.85 + hash(x, z, 1) * 0.35;
    const m = kinds[Math.floor(hash(x, z, 2) * kinds.length)];
    this.trees.push({ m, x, y: 0, z, yaw: hash(x, z, 4) * Math.PI * 2, sx: sc, sy: sc, sz: sc });
    this.addBox(x, z, 0, 0.14 * sc, 0.14 * sc, 3);
    return true;
  }

  /** Trees over a lawn on a jittered grid, clear of its edge. */
  private plant(p: number[], step: number, taken: number[][], kinds: number[]) {
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let i = 0; i < p.length; i += 2) (x0 = Math.min(x0, p[i])), (x1 = Math.max(x1, p[i])), (z0 = Math.min(z0, p[i + 1])), (z1 = Math.max(z1, p[i + 1]));
    for (let z = z0 + step / 2; z < z1; z += step)
      for (let x = x0 + step / 2; x < x1; x += step) {
        const jx = x + (hash(x, z, 6) - 0.5) * step * 0.7, jz = z + (hash(x, z, 8) - 0.5) * step * 0.7;
        if (!inPoly(jx, jz, p) || edgeDist(jx, jz, p) < 1.4) continue;
        this.tree(jx, jz, kinds, taken);
      }
  }

  /** Concrete-footed wooden benches along the edge of a lawn, facing out over the paving. */
  private benches(p: number[], taken: number[][], site: THREE.Group, y: number) {
    const n = p.length / 2;
    let placed = 0;
    for (let i = 0; i < n && placed < 6; i++) {
      const ax = p[i * 2], az = p[i * 2 + 1], bx = p[((i + 1) % n) * 2], bz = p[((i + 1) % n) * 2 + 1];
      const len = Math.hypot(bx - ax, bz - az);
      if (len < 9) continue;
      let nx = -(bz - az) / len, nz = (bx - ax) / len;
      if (inPoly((ax + bx) / 2 + nx, (az + bz) / 2 + nz, p)) (nx = -nx), (nz = -nz);
      for (let s = len / 2 - Math.floor(len / 24) * 12; s < len - 3; s += 24) {
        const x = ax + ((bx - ax) * s) / len + nx * 0.9, z = az + ((bz - az) * s) / len + nz * 0.9;
        if (!this.free(x, z, 1.0) || this.roadDist(x, z, true) < 1.2 || taken.some((t) => inPoly(x, z, t))) continue;
        this.bench(x, z, Math.atan2(nx, nz), site, y);
        placed++;
      }
    }
  }
  private benchGeo: { legs: THREE.BufferGeometry; slats: THREE.BufferGeometry } | null = null;

  /** A basketball post at (x, z) facing `yaw`. */
  private hoop(x: number, z: number, yaw: number, site: THREE.Group) {
    let geo = this.hoopGeo;
    if (!geo) geo = this.hoopGeo = hoopGeometry();
    const parts: [THREE.BufferGeometry, THREE.Material][] = [
      [geo.metal, this.material('paint_dark')],
      [geo.board, new THREE.MeshStandardMaterial({ color: 0xe8ebec, roughness: 0.35, metalness: 0.05 })],
      [geo.ring, new THREE.MeshStandardMaterial({ color: 0xd2552a, roughness: 0.5, metalness: 0.4 })],
    ];
    for (const [g, mat] of parts) {
      const mesh = new THREE.Mesh(g, mat);
      mesh.position.set(x, 0.03, z);
      mesh.rotation.y = yaw;
      mesh.castShadow = true;
      site.add(mesh);
    }
    this.addBox(x - Math.sin(yaw) * 0.55, z - Math.cos(yaw) * 0.55, yaw, 0.12, 0.12, 3.6);
  }
  private hoopGeo: ReturnType<typeof hoopGeometry> | null = null;

  /** Parking: dark concrete with white bay lines in rows along its long side. */
  private parking(f: GroundFeat, site: THREE.Group, y: number) {
    site.add(flat(f.p, 'brushed_concrete', 4, y, 0x8c8b87, 2));
    const b = obb(f.p);
    const at = frame(b);
    const L = new Lines(0.12);
    const rows: [number, number][] = [];
    if (b.hw * 2 >= 10) rows.push([-b.hw + 0.4, 1]);
    if (b.hw * 2 >= 17) rows.push([b.hw - 0.4, -1]);
    for (const [v0, dir] of rows) {
      const v1 = v0 + dir * 5;
      let last: number | null = null;
      for (let u = -b.hl + 1; u <= b.hl - 1; u += 2.5) {
        const [ax, az] = at(u, v0), [bx, bz] = at(u, v1);
        if (!inPoly(ax, az, f.p) || !inPoly(bx, bz, f.p)) continue;
        L.seg(ax, az, bx, bz);
        if (last !== null && u - last < 2.6) L.seg(...at(last, v0), ...at(u, v0));
        last = u;
      }
    }
    site.add(L.mesh(y + 0.004, 0xe6e4dc, 4));
  }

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
    // Yard: sand over the grounds; what OSM maps there (pitch, track, stands, lawns), or else a
    // track and goals in the most open part.
    const shape = new THREE.Shape();
    for (let i = 0; i < n; i++) (i ? shape.lineTo(poly[i * 2], poly[i * 2 + 1]) : shape.moveTo(poly[i * 2], poly[i * 2 + 1]));
    site.add(this.surface(shape, 'playground_sand', 5, 0.03, 0xd9cbb0));
    const mapped = this.grounds(p, poly, site, 0.03, false);
    const field = mapped.pitches.reduce<GroundFeat | null>((b, f) => (!b || area(f.p) > area(b.p) ? f : b), null);
    const clear = field && area(field.p) > 500 ? null : this.clearing(poly, [30, 26, 22, 18, 14, 11], 5, (x, z, r) => !mapped.taken.some((t) => edgeDist(x, z, t) < r || inPoly(x, z, t)))[0];
    if (field && area(field.p) > 500) {
      const b = obb(field.p);
      this.yards.push({ x: b.cx, z: b.cz, name });
      this.podium(b.cx, b.cz, -b.uz, b.ux, b.hw + 1, poly, site, name);
    }
    if (clear) {
      const [cx, cz] = clear;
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
      this.podium(cx, cz, vx, vz, short >= 12 ? rT + 2 : 2, poly, site, name);
    }
    return gate ? { x: gate.x + gate.nx * 3.5, z: gate.z + gate.nz * 3.5, nx: gate.nx, nz: gate.nz } : { x: p.x, z: p.z };
  }

  /** The roofed podium (구령대) at the side of a yard centred at (cx, cz), `d` out along ±(vx, vz), facing it. */
  private podium(cx: number, cz: number, vx: number, vz: number, d0: number, poly: number[], site: THREE.Group, name: string) {
    for (const s of [1, -1]) {
      const d = d0 + 4.5;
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
      return;
    }
  }

  private university(p: RawPlace, site: THREE.Group) {
    const poly = open(p.poly);
    let gate: { x: number; z: number; dx: number; dz: number; s: number } | null = null;
    // The gate building the campus road runs through (홍문관) is the main gate.
    const pg = this.portals.find((pt) => {
      const cx = (pt.a[0] + pt.b[0]) / 2, cz = (pt.a[1] + pt.b[1]) / 2;
      return inPoly(cx, cz, poly) || edgeDist(cx, cz, poly) < 30;
    });
    if (pg) {
      const cx = (pg.a[0] + pg.b[0]) / 2, cz = (pg.a[1] + pg.b[1]) / 2;
      let dx = pg.b[0] - pg.a[0], dz = pg.b[1] - pg.a[1];
      const l = Math.hypot(dx, dz) || 1;
      (dx /= l), (dz /= l);
      // Into the campus: the way that ends up inside it, or nearer its middle.
      const ins = (s: number) => [30, 60].filter((d) => inPoly(cx + dx * d * s, cz + dz * d * s, poly)).length;
      const nearer = Math.hypot(cx + dx * 40 - p.x, cz + dz * 40 - p.z) < Math.hypot(cx - dx * 40 - p.x, cz - dz * 40 - p.z);
      if (ins(-1) > ins(1) || (ins(-1) === ins(1) && !nearer)) (dx = -dx), (dz = -dz);
      gate = { x: cx, z: cz, dx, dz, s: 0 };
      this.gateLetters(pg, [-dx, -dz], site);
    } else {
      // Otherwise an arched gate where a road crosses the outline, the crossing nearest the station (origin).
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
      if (gate) this.archGate(gate, site);
    }
    const gaps: [number, number, number][] = [];
    if (gate) {
      gaps.push([gate.x, gate.z, pg ? 26 : 16]);
      this.campus = { x: gate.x, z: gate.z, yaw: Math.atan2(-gate.dx, -gate.dz) };
    }
    this.fence(poly, site, gaps);
    const { taken } = this.grounds(p, poly, site, 0.012, true);
    // Sculpture on granite plinths in the open plazas, benches round them.
    const spots = this.clearing(poly, [9, 7, 5.5], 6, (x, z, r) => this.roadDist(x, z, true) > r + 1 && !taken.some((t) => inPoly(x, z, t) || edgeDist(x, z, t) < r) && (!gate || Math.hypot(gate.x - x, gate.z - z) > r + 24));
    const picked: [number, number, number][] = [];
    for (const s of spots) {
      if (picked.length >= 3) break;
      if (picked.some((q) => Math.hypot(q[0] - s[0], q[1] - s[1]) < 60)) continue;
      picked.push(s);
    }
    const stone = this.material('granite_tile');
    picked.forEach(([x, z], i) => {
      const sc = i === 0 ? 1.5 : 1.1;
      const plinth = new THREE.Mesh(metricUV(new THREE.BoxGeometry(2.9 * sc, 0.45, 2.9 * sc).rotateY(i * 1.3).translate(x, 0.225, z), 1.2), stone);
      plinth.castShadow = plinth.receiveShadow = true;
      site.add(plinth);
      const { g, signs } = this.kit('sculpture');
      g.position.set(x, 0.45, z);
      g.rotation.y = i * 1.3;
      g.scale.setScalar(sc);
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
      this.addBox(x, z, i * 1.3, 1.45 * sc, 1.45 * sc, 1.4);
      // a ring of four benches facing the piece
      const bench: number[] = [];
      for (let k = 0; k < 4; k++) {
        const a = i * 1.3 + (k * Math.PI) / 2 + Math.PI / 4;
        bench.push(x + Math.sin(a) * 4.6 * sc, z + Math.cos(a) * 4.6 * sc);
      }
      this.benchRing(bench, x, z, site);
    });
    if (gate) this.mapBoard(p, poly, gate, site);
    return gate ? { x: gate.x - gate.dx * 14, z: gate.z - gate.dz * 14, nx: -gate.dx, nz: -gate.dz } : { x: p.x, z: p.z };
  }

  /** Benches at the given points, each facing (cx, cz). */
  private benchRing(pts: number[], cx: number, cz: number, site: THREE.Group) {
    for (let i = 0; i < pts.length; i += 2) {
      const x = pts[i], z = pts[i + 1];
      if (!this.free(x, z, 1.0) || this.roadDist(x, z, true) < 1.2) continue;
      this.bench(x, z, Math.atan2(cx - x, cz - z), site, 0.012);
    }
  }

  private bench(x: number, z: number, yaw: number, site: THREE.Group, y: number) {
    let geo = this.benchGeo;
    if (!geo) {
      const legs = mergeGeometries([new THREE.BoxGeometry(0.14, 0.42, 0.42).translate(-0.7, 0.21, 0), new THREE.BoxGeometry(0.14, 0.42, 0.42).translate(0.7, 0.21, 0)]);
      const slats = mergeGeometries([-0.15, -0.05, 0.05, 0.15].map((o) => new THREE.BoxGeometry(1.8, 0.05, 0.085).translate(0, 0.445, o)));
      geo = this.benchGeo = { legs: scaleUV(legs, 1), slats };
    }
    let wood = this.mats.get('_wood');
    if (!wood) this.mats.set('_wood', (wood = bmMaterial('old_planks_02', 1, 1, 0xc9a77c)));
    const legMat = this.material('brushed_concrete');
    for (const [g, mat] of [[geo.legs, legMat], [geo.slats, wood]] as const) {
      const mesh = new THREE.Mesh(g, mat);
      mesh.position.set(x, y, z);
      mesh.rotation.y = yaw;
      mesh.castShadow = mesh.receiveShadow = true;
      site.add(mesh);
    }
    this.addBox(x, z, yaw, 0.9, 0.22, 0.47);
  }

  /** The arched brick gate (Blender kit) over a road into the campus. */
  private archGate(gate: { x: number; z: number; dx: number; dz: number }, site: THREE.Group) {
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
    const at = (lx: number, lz: number) => [gate.x + lx * Math.cos(yaw) + lz * Math.sin(yaw), gate.z - lx * Math.sin(yaw) + lz * Math.cos(yaw)] as const;
    for (const lx of [-10.75, 10.75]) this.addBox(...at(lx, 0), yaw, 4.3, 2.2, 18);
    this.addBox(...at(-10.8, 4.4), yaw, 1.3, 1.3, 2.4);
  }

  /**
   * The campus map by the gate: the outline, its buildings numbered by size with made-up
   * names, the pitches and lawns, and where you stand.
   */
  private mapBoard(p: RawPlace, poly: number[], gate: { x: number; z: number; dx: number; dz: number }, site: THREE.Group) {
    // A clear spot just inside, beside the road, facing the way in.
    let spot: [number, number] | null = null;
    for (const d of [16, 20, 24, 12, 28])
      for (const o of [9, -9, 12, -12, 7, -7]) {
        const x = gate.x + gate.dx * d - gate.dz * o, z = gate.z + gate.dz * d + gate.dx * o;
        if (!spot && this.free(x, z, 1.8) && this.roadDist(x, z) > 1.2 && inPoly(x, z, poly)) spot = [x, z];
      }
    if (!spot) return;
    const [bx, bz] = spot;
    const yaw = Math.atan2(-gate.dx, -gate.dz);
    // Map frame: up on the board is into the campus.
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    const rx = -gate.dz, rz = gate.dx; // board right, in the world (seen from outside, looking in)
    const toB = (x: number, z: number): [number, number] => [(x - bx) * rx + (z - bz) * rz, (x - bx) * gate.dx + (z - bz) * gate.dz];
    for (let i = 0; i < poly.length; i += 2) {
      const [u, v] = toB(poly[i], poly[i + 1]);
      (x0 = Math.min(x0, u)), (x1 = Math.max(x1, u)), (z0 = Math.min(z0, v)), (z1 = Math.max(z1, v));
    }
    const names = ['본관', '중앙도서관', '미술대학', '공학관', '학생회관', '조형관', '경영관', '인문관', '제2공학관', '사범관', '디자인관', '체육관', '대학원', '국제관', '음악관', '기숙사'];
    const blds = (p.b ?? []).map((b) => ({ ...b, a: area(b.p) })).sort((a, b) => b.a - a.a);
    const W = 1024, H = 640, mapW = 640;
    const sc = Math.min((mapW - 40) / (x1 - x0), (H - 60) / (z1 - z0));
    const P = (x: number, z: number): [number, number] => {
      const [u, v] = toB(x, z);
      return [20 + (u - x0) * sc + ((mapW - 40) - (x1 - x0) * sc) / 2, H - 20 - (v - z0) * sc - ((H - 60) - (z1 - z0) * sc) / 2];
    };
    const path = (g: CanvasRenderingContext2D, pts: number[]) => {
      g.beginPath();
      for (let i = 0; i < pts.length; i += 2) {
        const [x, y] = P(pts[i], pts[i + 1]);
        i ? g.lineTo(x, y) : g.moveTo(x, y);
      }
      g.closePath();
    };
    const tex = canvasTexture(W, H, (g) => {
      g.fillStyle = '#f4f2ec';
      g.fillRect(0, 0, W, H);
      g.fillStyle = '#5a1f1b';
      g.fillRect(0, 0, W, 54);
      g.fillStyle = '#f4f2ec';
      g.textBaseline = 'middle';
      fit(g, `${UNI} 캠퍼스 안내도`, 22, 28, 560, 34);
      g.textAlign = 'right';
      fit(g, 'CAMPUS MAP', W - 22, 29, 300, 24, 600);
      g.textAlign = 'left';
      g.save();
      g.translate(0, 34);
      g.fillStyle = '#e1ddd2';
      path(g, poly);
      g.fill();
      for (const f of p.g ?? []) {
        g.fillStyle = f.t === 'green' ? '#b9cfa3' : f.t === 'pitch' ? (f.s === 'basketball' ? '#a9c0b0' : '#d8c3a0') : f.t === 'parking' ? '#c4c4c0' : '#cfcac0';
        path(g, f.p);
        g.fill();
      }
      blds.forEach((b, i) => {
        g.fillStyle = i < names.length ? '#8a4a3c' : '#a59a90';
        path(g, b.p);
        g.fill();
      });
      g.fillStyle = '#fff';
      g.textAlign = 'center';
      blds.slice(0, names.length).forEach((b, i) => {
        let cx = 0, cz = 0;
        const n = b.p.length / 2;
        for (let k = 0; k < n; k++) (cx += b.p[k * 2] / n), (cz += b.p[k * 2 + 1] / n);
        const [x, y] = P(cx, cz);
        g.beginPath();
        g.fillStyle = '#2b2a28';
        g.arc(x, y, 11, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = '#fff';
        g.font = `700 13px Pretendard, sans-serif`;
        g.fillText(String(i + 1), x, y + 1);
      });
      // you are here
      const [hx, hy] = P(bx, bz);
      g.fillStyle = '#d23b2a';
      g.beginPath();
      g.arc(hx, hy, 9, 0, Math.PI * 2);
      g.fill();
      g.restore();
      g.textAlign = 'left';
      g.fillStyle = '#d23b2a';
      fit(g, '● 현위치', 22, H - 18, 200, 18, 700);
      // the index
      g.fillStyle = '#2b2a28';
      const col = Math.ceil(Math.min(names.length, blds.length) / 2);
      names.slice(0, blds.length).forEach((nm, i) => {
        const x = mapW + 24 + Math.floor(i / col) * 180, y = 90 + (i % col) * 34;
        g.font = `700 20px Pretendard, sans-serif`;
        g.fillText(`${i + 1}`, x, y);
        g.font = `600 20px Pretendard, sans-serif`;
        g.fillText(nm, x + 30, y);
      });
    });
    const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.05 });
    this.lit.push({ m: mat, day: 0.05, night: 0.7 });
    const face = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.0), mat);
    face.position.set(bx, 1.75, bz);
    face.rotation.y = yaw;
    site.add(face);
    const body = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.2, 0.14), new THREE.MeshStandardMaterial({ color: 0x2b2d30, roughness: 0.5, metalness: 0.5 }));
    body.position.set(bx - Math.sin(yaw) * 0.08, 1.75, bz - Math.cos(yaw) * 0.08);
    body.rotation.y = yaw;
    body.castShadow = true;
    site.add(body);
    for (const o of [-1.45, 1.45]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.7, 0.12), body.material);
      post.position.set(bx + Math.cos(yaw) * o - Math.sin(yaw) * 0.08, 0.35, bz - Math.sin(yaw) * o - Math.cos(yaw) * 0.08);
      post.rotation.y = yaw;
      site.add(post);
    }
    this.addBox(bx, bz, yaw, 1.7, 0.15, 2.9);
  }

}
