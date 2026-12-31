// Roofs one can go up onto: some of the low buildings (2-5 storeys) near the player get what the
// roofs of Seoul's multi-family houses have: an outside steel stair up the side wall (a flight per
// storey, turning on a landing at each), a green waterproofed roof (drawn by the city's roof
// shader), a water tank on a stand, a rooftop room (옥탑방), a washing line and a 평상 (a low
// wooden platform to sit out on).
//
// The stair is walked up for real: each flight is a sloped surface for play/climb.ts (its side
// rails keep the player on it), each landing a flat one, the top landing reaching over the parapet
// (walls up to a metre over the feet are passed there). The roof room and the tank are solid, the
// platform can be stood on. Only buildings near the player are fitted out (a few a second), and
// those left behind are thrown away again: nothing of this is kept for the whole map.
import * as THREE from 'three';
import { slice } from './slices';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Game } from '../wasm/kta_wasm.js';
import { boxSurface, polySurface, type Climb, type Surface } from '../play/climb';
import { isHero } from './heroes/places';
import { padGeometry } from './terrain';

/** Buildings with roofs in this band (m) may get a stair; this share of them does. */
const MIN_TOP = 5.5, MAX_TOP = 17.5, SHARE = 0.45;
/** Fitted out within BUILD_R of the player, thrown away beyond DROP_R. */
const BUILD_R = 45, DROP_R = 80;
/** Stair: clear width, gap to the wall, landing depth, rise per storey (m). */
const W = 0.95, GAP = 0.12, LAND = 1.05;

type Mat = 'steel' | 'plate' | 'tank' | 'panel' | 'door' | 'wood' | 'cloth' | 'styro';

interface Site {
  key: number;
  top: number;
  cx: number;
  cz: number;
  group: THREE.Group;
  surfs: Surface[];
  /** Where the stair starts (on the ground, facing up the first flight). */
  foot: { x: number; z: number; yaw: number };
  /** The top landing (on the roof's side). */
  head: { x: number; z: number };
  floors: number;
  /** The way up (for tests): foot, along each flight, each landing, the roof. */
  path: [number, number][];
}

const hash = (a: number, b: number) => {
  let h = (Math.imul(a | 0, 73856093) ^ Math.imul(b | 0, 19349663)) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
};
const rng = (seed: number) => {
  let s = seed >>> 0 || 1;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
};

const inPoly = (pts: Float32Array, x: number, z: number) => {
  let inside = false;
  const n = pts.length / 2;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const xi = pts[i * 2], zi = pts[i * 2 + 1], xj = pts[j * 2], zj = pts[j * 2 + 1];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi || 1e-9) + xi) inside = !inside;
  }
  return inside;
};
/** Distance from (x, z) to the outline. */
const edgeDist = (pts: Float32Array, x: number, z: number) => {
  let d = Infinity;
  const n = pts.length / 2;
  for (let i = 0; i < n; i++) {
    const ax = pts[i * 2], az = pts[i * 2 + 1], bx = pts[((i + 1) % n) * 2], bz = pts[((i + 1) % n) * 2 + 1];
    const ex = bx - ax, ez = bz - az, l2 = ex * ex + ez * ez || 1;
    const u = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / l2));
    d = Math.min(d, Math.hypot(x - ax - ex * u, z - az - ez * u));
  }
  return d;
};
const area = (pts: Float32Array) => {
  let a = 0;
  const n = pts.length / 2;
  for (let i = 0; i < n; i++) a += pts[i * 2] * pts[((i + 1) % n) * 2 + 1] - pts[((i + 1) % n) * 2] * pts[i * 2 + 1];
  return Math.abs(a) / 2;
};

// ------------------------------------------------------------------ textures (made on first use)
let mats: Record<Mat, THREE.MeshStandardMaterial> | null = null;
const tints = new Map<string, THREE.MeshStandardMaterial>();

function canvasTex(draw: (g: CanvasRenderingContext2D, r: () => number) => void, seed: number, size = 256) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!;
  draw(g, rng(seed));
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function speckle(g: CanvasRenderingContext2D, r: () => number, n: number, col: string, a: number, s = 2) {
  for (let i = 0; i < n; i++) {
    g.globalAlpha = r() * a;
    g.fillStyle = col;
    g.fillRect(r() * 256, r() * 256, 1 + r() * s, 1 + r() * s);
  }
  g.globalAlpha = 1;
}

function makeMats() {
  // Painted steel (tinted per building: the paint), chipped to the primer and rusting at the welds.
  const steel = canvasTex((g, r) => {
    g.fillStyle = '#d8d8d4';
    g.fillRect(0, 0, 256, 256);
    speckle(g, r, 2500, '#ffffff', 0.25);
    speckle(g, r, 1800, '#7a7a76', 0.2);
    for (let i = 0; i < 40; i++) {
      // rust runs down from joints and chips
      const x = r() * 256, y = r() * 256, h = 6 + r() * 40;
      const gr = g.createLinearGradient(x, y, x, y + h);
      gr.addColorStop(0, 'rgba(120,56,28,0.75)');
      gr.addColorStop(1, 'rgba(120,56,28,0)');
      g.fillStyle = gr;
      g.fillRect(x, y, 1.5 + r() * 3, h);
    }
    for (let i = 0; i < 70; i++) {
      g.fillStyle = r() < 0.5 ? 'rgba(146,74,40,0.8)' : 'rgba(170,150,130,0.7)';
      g.beginPath();
      g.ellipse(r() * 256, r() * 256, 1 + r() * 4, 1 + r() * 3, r() * 3, 0, 7);
      g.fill();
    }
  }, 11);
  // Checker plate (treads, landings): raised diamond lugs on grey steel, worn bright where trodden.
  const plate = canvasTex((g, r) => {
    g.fillStyle = '#77797a';
    g.fillRect(0, 0, 256, 256);
    speckle(g, r, 3000, '#4a4b4c', 0.3);
    for (let y = 0; y < 256; y += 16)
      for (let x = 0; x < 256; x += 16) {
        const o = (y / 16) % 2 ? 8 : 0;
        g.save();
        g.translate(x + o + 4, y + 8);
        g.rotate(((y / 16) % 2 ? -1 : 1) * 0.78);
        g.fillStyle = '#9a9c9d';
        g.fillRect(-5, -1.3, 10, 2.6);
        g.fillStyle = '#3e3f40';
        g.fillRect(-5, 1.3, 10, 1);
        g.restore();
      }
    for (let i = 0; i < 30; i++) {
      g.fillStyle = `rgba(122,62,30,${0.2 + r() * 0.4})`;
      g.beginPath();
      g.ellipse(r() * 256, r() * 256, 3 + r() * 14, 2 + r() * 8, r() * 3, 0, 7);
      g.fill();
    }
  }, 12);
  // Water tank: welded stainless bands (tinted ivory for the plastic ones), streaked by rain.
  const tank = canvasTex((g, r) => {
    const gr = g.createLinearGradient(0, 0, 256, 0);
    for (let i = 0; i <= 8; i++) gr.addColorStop(i / 8, i % 2 ? '#c9cccd' : '#e9ebec');
    g.fillStyle = gr;
    g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 64) {
      g.fillStyle = '#8e9192';
      g.fillRect(0, y, 256, 3);
      g.fillStyle = '#f7f8f8';
      g.fillRect(0, y + 3, 256, 2);
    }
    for (let i = 0; i < 60; i++) {
      g.fillStyle = `rgba(90,80,64,${0.05 + r() * 0.12})`;
      g.fillRect(r() * 256, r() * 256, 1 + r() * 2, 20 + r() * 80);
    }
  }, 13);
  // Sandwich panel (the rooftop room's walls): ribs every 4 cm, joints every metre, grime at the foot.
  const panel = canvasTex((g, r) => {
    g.fillStyle = '#e6e3d8';
    g.fillRect(0, 0, 256, 256);
    for (let x = 0; x < 256; x += 10) {
      g.fillStyle = '#cfccc0';
      g.fillRect(x, 0, 2, 256);
      g.fillStyle = '#f3f1ea';
      g.fillRect(x + 2, 0, 1, 256);
    }
    for (let x = 0; x < 256; x += 128) {
      g.fillStyle = '#a9a69a';
      g.fillRect(x, 0, 3, 256);
    }
    const gr = g.createLinearGradient(0, 180, 0, 256);
    gr.addColorStop(0, 'rgba(70,64,50,0)');
    gr.addColorStop(1, 'rgba(70,64,50,0.45)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 256, 256);
    speckle(g, r, 900, '#6a6658', 0.2);
  }, 14);
  // Steel door with a small wired-glass window and a lever handle.
  const door = canvasTex((g, r) => {
    g.fillStyle = '#5d6a6c';
    g.fillRect(0, 0, 256, 256);
    speckle(g, r, 2000, '#3c4546', 0.3);
    g.strokeStyle = '#3f4849';
    g.lineWidth = 4;
    g.strokeRect(14, 10, 228, 240);
    g.fillStyle = '#9fb4b8';
    g.fillRect(84, 40, 88, 60);
    g.strokeStyle = 'rgba(60,70,72,0.6)';
    g.lineWidth = 1;
    for (let i = 0; i < 88; i += 8) {
      g.beginPath();
      g.moveTo(84 + i, 40);
      g.lineTo(84 + i, 100);
      g.stroke();
    }
    g.fillStyle = '#c4c6c4';
    g.fillRect(196, 128, 30, 8);
    g.fillRect(196, 124, 8, 16);
  }, 15);
  // Wood planks (the platform), weathered grey-brown with dark gaps and nail heads.
  const wood = canvasTex((g, r) => {
    for (let y = 0; y < 256; y += 32) {
      const v = 110 + r() * 40;
      g.fillStyle = `rgb(${v + 30},${v + 8},${v - 25})`;
      g.fillRect(0, y, 256, 32);
      for (let k = 0; k < 14; k++) {
        g.strokeStyle = `rgba(70,45,25,${0.15 + r() * 0.2})`;
        g.beginPath();
        const yy = y + 3 + r() * 26;
        g.moveTo(0, yy);
        g.bezierCurveTo(80, yy + r() * 4 - 2, 170, yy + r() * 4 - 2, 256, yy);
        g.stroke();
      }
      g.fillStyle = '#2e2116';
      g.fillRect(0, y + 30, 256, 2);
      g.fillStyle = '#3a3a38';
      for (let x = 20; x < 256; x += 72) g.fillRect(x + r() * 6, y + 14, 3, 3);
    }
  }, 16);
  // Washing on the line: towels, a shirt, socks in stripes and plains.
  const cloth = canvasTex((g, r) => {
    const cols = ['#e9e6dd', '#7f9fb5', '#c7a17a', '#a4b48e', '#d9cfc0', '#5d6170', '#b98b8b', '#f2efe6'];
    for (let x = 0; x < 256; x += 32) {
      const c = cols[Math.floor(r() * cols.length)];
      g.fillStyle = c;
      g.fillRect(x, 0, 32, 256);
      if (r() < 0.45) {
        g.fillStyle = 'rgba(255,255,255,0.5)';
        for (let y = 8; y < 256; y += 18) g.fillRect(x, y, 32, 5);
      }
      g.fillStyle = 'rgba(0,0,0,0.18)';
      g.fillRect(x + 30, 0, 2, 256);
    }
    speckle(g, r, 1500, '#000000', 0.08);
  }, 17);
  // Styrofoam boxes used as planters: white beads, soil and greens on top.
  const styro = canvasTex((g, r) => {
    g.fillStyle = '#ecebe6';
    g.fillRect(0, 0, 256, 256);
    speckle(g, r, 5000, '#ffffff', 0.5, 1.5);
    speckle(g, r, 2500, '#b8b6ae', 0.35, 1.5);
    g.fillStyle = '#4a3b2b';
    g.fillRect(0, 0, 256, 40);
    for (let i = 0; i < 140; i++) {
      g.fillStyle = `rgb(${40 + r() * 40},${100 + r() * 60},${30 + r() * 30})`;
      g.beginPath();
      g.ellipse(r() * 256, r() * 40, 3 + r() * 6, 2 + r() * 4, r() * 3, 0, 7);
      g.fill();
    }
  }, 18);
  const m = (map: THREE.Texture, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ map, roughness: 0.75, metalness: 0.15, ...o });
  mats = {
    steel: m(steel, { metalness: 0.35, roughness: 0.6 }),
    plate: m(plate, { metalness: 0.45, roughness: 0.55 }),
    tank: m(tank, { metalness: 0.5, roughness: 0.4 }),
    panel: m(panel),
    door: m(door, { metalness: 0.3, roughness: 0.55 }),
    wood: m(wood, { roughness: 0.9, metalness: 0 }),
    cloth: m(cloth, { roughness: 0.95, metalness: 0, side: THREE.DoubleSide }),
    styro: m(styro, { roughness: 0.9, metalness: 0 }),
  };
}

/** Material `k`, tinted `hex` (the steel's paint, the tank's plastic): one per tint, shared. */
function mat(k: Mat, hex = 0xffffff) {
  if (!mats) makeMats();
  if (hex === 0xffffff) return mats![k];
  const key = `${k}:${hex}`;
  let t = tints.get(key);
  if (!t) {
    t = mats![k].clone();
    t.color.setHex(hex);
    tints.set(key, t);
  }
  return t;
}

/** Paint of the stair steel: the greens, greys and oxide browns of the photographs. */
const PAINTS = [0x5f7d66, 0x7b8183, 0x8a5a48, 0xc9c4b4, 0x4f6b74, 0x6e7a5a];
const TANKS = [0xffffff, 0xe9e0c6, 0xffffff, 0xa9c2cf, 0xd7d0bc];

// ------------------------------------------------------------------ geometry
/** Parts in a frame on a wall: u along it, c out from it, y up (world metres). */
class Frame {
  readonly m = new THREE.Matrix4();
  private s: number;
  constructor(
    public ox: number,
    public oz: number,
    public ax: number,
    public az: number,
    nx: number,
    nz: number,
    public base: number,
  ) {
    // X along the wall, Y up, Z = X × Y; c runs along the outward normal, which is ±Z
    this.s = -az * nx + ax * nz >= 0 ? 1 : -1;
    this.m.makeBasis(new THREE.Vector3(ax, 0, az), new THREE.Vector3(0, 1, 0), new THREE.Vector3(-az, 0, ax)).setPosition(ox, base, oz);
  }
  /** World (x, z) of local (u, c). */
  at(u: number, c: number): [number, number] {
    return [this.ox + this.ax * u - this.az * c * this.s, this.oz + this.az * u + this.ax * c * this.s];
  }
  /** A box centred at local (u, y, c), sizes along u, y, c, pitched by `a` about the c axis. */
  box(u: number, y: number, c: number, su: number, sy: number, sc: number, a = 0) {
    const g = new THREE.BoxGeometry(su, sy, sc);
    const l = new THREE.Matrix4().makeRotationZ(a).setPosition(u, y, c * this.s);
    g.applyMatrix4(this.m.clone().multiply(l));
    return g;
  }
}

/** Box UVs scaled to metres (a texture repeat per `per` m), so long parts are not smeared. */
function metreUV(g: THREE.BufferGeometry, per = 1) {
  const p = g.getAttribute('position'), n = g.getAttribute('normal'), uv = g.getAttribute('uv');
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i));
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    if (ay > 0.7) uv.setXY(i, x / per, z / per);
    else if (ax > 0.7) uv.setXY(i, z / per, y / per);
    else uv.setXY(i, x / per + z / per, y / per);
  }
  uv.needsUpdate = true;
  return g;
}

export class Rooftops {
  readonly sites: Site[] = [];
  private skip = new Set<number>();
  private t = 0;
  /** Not before this (s): the first screen draws nothing of this. */
  private wait = 8;
  built = 0;
  dropped = 0;

  constructor(
    private scene: THREE.Scene,
    private game: Game,
    private climb: Climb,
  ) {
    climb.providers.push((x, z) => this.surfaces(x, z));
  }

  private surfaces(x: number, z: number): readonly Surface[] {
    const out: Surface[] = [];
    for (const s of this.sites) if (Math.abs(s.cx - x) < 60 && Math.abs(s.cz - z) < 60) for (const q of s.surfs) out.push(q);
    return out;
  }

  /** The roof being dressed, a slice a frame. */
  private job: { key: number; g: Generator<void, Site | null> } | null = null;

  update(dt: number, px: number, pz: number) {
    this.t += dt;
    if (this.job) {
      const r = slice(this.job.g);
      if (!r) return;
      const site = r.value;
      if (site) {
        this.sites.push(site);
        this.scene.add(site.group);
        this.built++;
      } else this.skip.add(this.job.key);
      this.job = null;
      return;
    }
    if (this.t < this.wait) return;
    this.wait = this.t + 0.35;
    for (let i = this.sites.length - 1; i >= 0; i--) {
      const s = this.sites[i];
      if (Math.hypot(s.cx - px, s.cz - pz) > DROP_R) this.drop(i);
    }
    // one new building per call, the nearest first
    let best: Surface | null = null, bd = BUILD_R;
    for (const r of this.climb.roofs()) {
      if (r.top < MIN_TOP || r.top > MAX_TOP) continue;
      const key = hash(Math.round(r.pts[0] * 4), Math.round(r.pts[1] * 4));
      if (this.skip.has(key) || this.sites.some((s) => s.key === key)) continue;
      if ((key % 1000) / 1000 >= SHARE || this.climb.isBare(r.pts)) {
        this.skip.add(key);
        continue;
      }
      const d = Math.hypot((r.x0 + r.x1) / 2 - px, (r.z0 + r.z1) / 2 - pz);
      if (d < bd) {
        bd = d;
        best = r;
      }
    }
    if (!best) return;
    const key = hash(Math.round(best.pts[0] * 4), Math.round(best.pts[1] * 4));
    this.job = { key, g: this.build(best, key) };
  }

  private drop(i: number) {
    const s = this.sites[i];
    this.scene.remove(s.group);
    s.group.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
    this.sites.splice(i, 1);
    this.dropped++;
  }

  /** Roads near (x, z): centre lines with half widths. */
  private roadsNear(x: number, z: number) {
    const a = this.game.roads_near(x, z, 70);
    const out: { pts: Float32Array; hw: number }[] = [];
    for (let i = 0; i < a.length; ) {
      const n = a[i + 2];
      out.push({ pts: a.slice(i + 3, i + 3 + n * 2), hw: a[i + 1] / 2 });
      i += 3 + n * 2;
    }
    return out;
  }

  private *build(roof: Surface, key: number): Generator<void, Site | null> {
    const pts = roof.pts, top = roof.top, n = pts.length / 2;
    const A = area(pts);
    if (A < 45 || A > 900) return null;
    // (a building made by hand has its own roof: render/heroes)
    if (isHero(pts)) return null;
    const r = rng(key);
    const floors = Math.max(2, Math.round(top / 2.9));
    const rise = top / floors;
    const run = Math.min(4.4, rise * 1.22);
    const need = run + 2 * LAND + 0.3;
    let cx = 0, cz = 0;
    for (let i = 0; i < n; i++) (cx += pts[i * 2] / n), (cz += pts[i * 2 + 1] / n);
    const roads = this.roadsNear(cx, cz);
    const onRoad = (x: number, z: number) =>
      roads.some(({ pts: q, hw }) => {
        for (let i = 0; i + 3 < q.length; i += 2) {
          const ax = q[i], az = q[i + 1], ex = q[i + 2] - ax, ez = q[i + 3] - az, l2 = ex * ex + ez * ez || 1;
          const u = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / l2));
          if (Math.hypot(x - ax - ex * u, z - az - ez * u) < hw + 0.5) return true;
        }
        return false;
      });
    // An edge with room beside it for the stair: clear of other walls and of the road.
    const order = Array.from({ length: n }, (_, i) => i).sort(() => r() - 0.5);
    let fr: Frame | null = null, len = 0;
    for (const i of order) {
      const ax = pts[i * 2], az = pts[i * 2 + 1], bx = pts[((i + 1) % n) * 2], bz = pts[((i + 1) % n) * 2 + 1];
      const l = Math.hypot(bx - ax, bz - az);
      if (l < need) continue;
      const ux = (bx - ax) / l, uz = (bz - az) / l;
      let nx = uz, nz = -ux;
      if (inPoly(pts, (ax + bx) / 2 + nx * 0.3, (az + bz) / 2 + nz * 0.3)) (nx = -nx), (nz = -nz);
      const f = new Frame(ax, az, ux, uz, nx, nz, 0);
      const u0 = (l - need) / 2 + 0.15;
      let ok = true;
      for (let u = u0; u <= u0 + need - 0.3 + 1e-3 && ok; u += 0.6) {
        for (const c of [GAP + 0.3, GAP + W - 0.25]) {
          const [x, z] = f.at(u, c);
          const q = this.game.resolve_circle(x, z, 0.28);
          if (Math.abs(q[0] - Math.fround(x)) + Math.abs(q[1] - Math.fround(z)) > 1e-3 || onRoad(x, z) || this.climb.support(x, z, 0.3).top > 0.3) ok = false;
        }
      }
      // the foot of the stair must be reachable: open ground in front of the first flight
      if (ok) {
        const [x, z] = f.at(u0 - 0.6, GAP + W / 2);
        const q = this.game.resolve_circle(x, z, 0.3);
        if (Math.abs(q[0] - Math.fround(x)) + Math.abs(q[1] - Math.fround(z)) > 1e-3) ok = false;
      }
      yield;
      if (!ok) continue;
      fr = new Frame(...f.at(u0, 0), ux, uz, nx, nz, 0);
      len = need - 0.3;
      break;
    }
    if (!fr) return null;
    yield;
    const f = fr;
    const paint = PAINTS[Math.floor(r() * PAINTS.length)];
    const parts: Partial<Record<Mat | `${Mat}:${number}`, THREE.BufferGeometry[]>> = {};
    // On the land's heights (render/terrain.ts) the roof is lifted by the building's pad: what
    // stands on it is too (`onRoof`); the stairs up from the street follow the street.
    let onRoof = false;
    const pad = roof.pad ?? 0;
    const add = (k: Mat, g: THREE.BufferGeometry, hex = 0xffffff, per = 1) => {
      const id = (hex === 0xffffff ? k : `${k}:${hex}`) as Mat;
      const q = metreUV(g.index ? g.toNonIndexed() : g, per);
      padGeometry(q, pad, onRoof);
      (parts[id] ??= []).push(q);
    };
    const surfs: Surface[] = [];
    const c0 = GAP, c1 = GAP + W, cm = (c0 + c1) / 2;
    const rect = (ua: number, ub: number, ca: number, cb: number) => {
      const q = [f.at(ua, ca), f.at(ub, ca), f.at(ub, cb), f.at(ua, cb)];
      return new Float32Array(q.flat());
    };
    // Along u: [0, LAND] the near landings, [LAND, LAND + run] the flights, then the far landings.
    const uA = LAND, uB = LAND + run;
    const [ux, uz] = [f.ax, f.az];
    for (let k = 0; k < floors; k++) {
      if (k) yield;
      const up = k % 2 === 0; // even flights rise along +u
      const y0 = k * rise;
      const sa = up ? uA : uB;
      const sx = f.at(sa, cm);
      const dir = up ? 1 : -1;
      // the flight's surface: rails along both sides, open at its ends
      surfs.push(polySurface('stair', rect(uA, uB, c0, c1), y0, { slope: { ox: sx[0], oz: sx[1], ux: ux * dir, uz: uz * dir, len: run, rise }, rails: [true, false, true, false], tag: key }));
      // geometry: two stringers, treads, the outer handrail with its posts
      const ang = Math.atan2(rise, run) * dir;
      const sl = Math.hypot(run, rise);
      const um = (uA + uB) / 2, ym = y0 + rise / 2;
      add('steel', f.box(um, ym - 0.12, c0 + 0.03, sl, 0.2, 0.05, ang), paint);
      add('steel', f.box(um, ym - 0.12, c1 - 0.03, sl, 0.2, 0.05, ang), paint);
      const steps = Math.ceil(rise / 0.19);
      for (let s = 0; s < steps; s++) {
        const t = (s + 0.5) / steps;
        const u = up ? uA + run * t : uB - run * t;
        add('plate', f.box(u, y0 + rise * ((s + 1) / steps) - 0.02, cm, run / steps + 0.02, 0.04, W - 0.06), 0xffffff, 0.5);
      }
      add('steel', f.box(um, ym + 0.9, c1 - 0.02, sl, 0.045, 0.045, ang), paint);
      for (let s = 0; s <= 3; s++) {
        const u = uA + (run * s) / 3, y = y0 + (up ? rise * (s / 3) : rise * (1 - s / 3));
        add('steel', f.box(u, y + 0.45, c1 - 0.02, 0.035, 0.9, 0.035), paint);
      }
      // the landing at its top (the last one reaches over the parapet onto the roof)
      const last = k === floors - 1;
      const la = up ? uB : 0, lb = up ? uB + LAND : uA;
      const yt = y0 + rise;
      if (last) {
        const ci = -0.95;
        surfs.push(polySurface('stair', rect(la, lb, ci, c1), yt, { rails: [false, up, true, !up], gate: top > 5 ? 1.0 : 0, tag: key }));
        add('plate', f.box((la + lb) / 2, yt - 0.03, (ci + c1) / 2, LAND, 0.06, c1 - ci), 0xffffff, 0.5);
      } else {
        surfs.push(polySurface('stair', rect(la, lb, c0, c1), yt, { rails: [true, up, true, !up], tag: key }));
        add('plate', f.box((la + lb) / 2, yt - 0.03, cm, LAND, 0.06, W), 0xffffff, 0.5);
      }
      // the landing's rail on its open sides and a post down to the ground at its outer corners
      const lu = up ? lb - 0.02 : la + 0.02;
      add('steel', f.box(lu, yt + 0.9, cm, 0.045, 0.045, W), paint);
      add('steel', f.box((la + lb) / 2, yt + 0.9, c1 - 0.02, LAND, 0.045, 0.045), paint);
      add('steel', f.box(lu, yt / 2, c1 - 0.04, 0.08, yt, 0.08), paint);
      add('steel', f.box(lu, yt + 0.45, c1 - 0.02, 0.035, 0.9, 0.035), paint);
    }
    // the ground landing's two posts carrying the first flight's foot
    add('steel', f.box(uA, 0.08, c1 - 0.04, 0.08, 0.16, 0.08), paint);
    const foot = f.at(-0.6, cm);
    const headUp = (floors - 1) % 2 === 0;
    const head = f.at(headUp ? uB + LAND / 2 : LAND / 2, -0.6);
    const path: [number, number][] = [foot];
    for (let k = 0; k < floors; k++) {
      const up = k % 2 === 0;
      path.push(f.at(up ? uA + 0.3 : uB - 0.3, cm), f.at(up ? uB - 0.3 : uA + 0.3, cm), f.at(up ? uB + LAND / 2 : LAND / 2, cm));
    }
    path.push(head, f.at(headUp ? uB + LAND / 2 : LAND / 2, -2.2));

    yield;
    // ---- the roof: water tank, rooftop room, washing line, platform, planters
    onRoof = true;
    const roofSurfs = surfs.length;
    const taken: { x: number; z: number; r: number }[] = [{ x: head[0], z: head[1], r: 1.6 }];
    // the roof's own axis: its longest edge
    let yaw = 0, best = 0;
    for (let i = 0; i < n; i++) {
      const dx = pts[((i + 1) % n) * 2] - pts[i * 2], dz = pts[((i + 1) % n) * 2 + 1] - pts[i * 2 + 1];
      const l = Math.hypot(dx, dz);
      if (l > best) (best = l), (yaw = Math.atan2(dx, dz));
    }
    const sy = Math.sin(yaw), cy = Math.cos(yaw);
    const fits = (x: number, z: number, hw: number, hl: number, margin: number) => {
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0]]) {
        const qx = x + cy * hw * a + sy * hl * b, qz = z - sy * hw * a + cy * hl * b;
        if (!inPoly(pts, qx, qz) || edgeDist(pts, qx, qz) < margin) return false;
      }
      const rr = Math.hypot(hw, hl);
      return !taken.some((t) => Math.hypot(t.x - x, t.z - z) < t.r + rr);
    };
    const spots: [number, number][] = [];
    for (let x = roof.x0 + 0.5; x < roof.x1; x += 0.9) for (let z = roof.z0 + 0.5; z < roof.z1; z += 0.9) if (inPoly(pts, x, z)) spots.push([x, z]);
    spots.sort(() => r() - 0.5);
    const place = (hw: number, hl: number, margin: number) => {
      for (const [x, z] of spots)
        if (fits(x, z, hw, hl, margin)) {
          taken.push({ x, z, r: Math.hypot(hw, hl) });
          return [x, z] as [number, number];
        }
      return null;
    };
    yield;
    const g = new THREE.Group();
    const wbox = (k: Mat, x: number, y: number, z: number, sx: number, syy: number, sz: number, hex = 0xffffff, per = 1, a = yaw) => {
      const b = new THREE.BoxGeometry(sx, syy, sz);
      b.applyMatrix4(new THREE.Matrix4().makeRotationY(a).setPosition(x, y, z));
      add(k, b, hex, per);
    };
    // rooftop room (옥탑방) on the bigger roofs
    if (A > 90 && r() < 0.7) {
      const hw = 1.6 + r() * 0.8, hl = 1.4 + r() * 0.6, h = 2.35;
      const at = place(hw, hl, 0.5);
      if (at) {
        const [x, z] = at;
        wbox('panel', x, top + h / 2, z, hw * 2, h, hl * 2, 0xffffff, 1.2);
        wbox('steel', x, top + h + 0.06, z, hw * 2 + 0.3, 0.12, hl * 2 + 0.3, 0xb9b3a4);
        // the door on the side facing the stair's head, and a window
        const fx = Math.sign((head[0] - x) * cy - (head[1] - z) * sy) || 1;
        const door = new THREE.PlaneGeometry(0.9, 1.95);
        door.applyMatrix4(new THREE.Matrix4().makeRotationY(yaw + (fx > 0 ? Math.PI / 2 : -Math.PI / 2)).setPosition(x + cy * (hw + 0.01) * fx, top + 0.98, z - sy * (hw + 0.01) * fx));
        add('door', door);
        surfs.push(boxSurface('prop', x, z, yaw, hw, hl, top + h, { solid: h, tag: key }));
      }
    }
    yield;
    // water tank on a steel stand
    {
      const rad = 0.6 + r() * 0.35, h = 1.3 + r() * 0.6;
      const at = place(rad + 0.2, rad + 0.2, 0.4);
      if (at) {
        const [x, z] = at;
        const cyl = new THREE.CylinderGeometry(rad, rad, h, 18, 1);
        cyl.translate(x, top + 0.45 + h / 2, z);
        const tg = cyl.toNonIndexed();
        // wrap the bands round the drum (one turn per 2 m of circumference)
        add('tank', tg, TANKS[Math.floor(r() * TANKS.length)], 2);
        wbox('steel', x, top + 0.2, z, rad * 2 + 0.2, 0.08, rad * 2 + 0.2, 0x7b8183);
        for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) wbox('steel', x + (cy * a + sy * b) * rad * 0.8, top + 0.2, z + (-sy * a + cy * b) * rad * 0.8, 0.06, 0.4, 0.06, 0x7b8183);
        surfs.push(boxSurface('prop', x, z, yaw, rad + 0.1, rad + 0.1, top + 0.45 + h, { solid: 0.45 + h, tag: key }));
      }
    }
    yield;
    // a washing line between two T posts, washing pegged on it
    if (r() < 0.8) {
      const L = 3.2;
      const at = place(0.3, L / 2, 0.5);
      if (at) {
        const [x, z] = at;
        for (const s of [-1, 1]) {
          const px = x + sy * (L / 2) * s, pz = z + cy * (L / 2) * s;
          wbox('steel', px, top + 0.9, pz, 0.05, 1.8, 0.05, 0xa5a9a8);
          wbox('steel', px, top + 1.78, pz, 0.7, 0.04, 0.04, 0xa5a9a8);
        }
        for (const off of [-0.28, 0, 0.28]) wbox('steel', x + cy * off, top + 1.76, z - sy * off, 0.012, 0.012, L, 0xd8d8d0);
        for (let k = 0; k < 7; k++) {
          if (r() < 0.25) continue;
          const t = -L / 2 + 0.35 + (k * (L - 0.7)) / 6, off = [-0.28, 0, 0.28][Math.floor(r() * 3)];
          const w = 0.3 + r() * 0.45, h = 0.35 + r() * 0.5;
          const p = new THREE.PlaneGeometry(w, h);
          p.applyMatrix4(new THREE.Matrix4().makeRotationY(yaw + Math.PI / 2 + (r() - 0.5) * 0.2).setPosition(x + sy * t + cy * off, top + 1.76 - h / 2, z + cy * t - sy * off));
          const uv = p.getAttribute('uv');
          const u0 = Math.floor(r() * 8) / 8;
          for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + uv.getX(i) * 0.12, uv.getY(i) * h);
          add('cloth', p);
        }
      }
    }
    yield;
    // the platform (평상): stood or sat on
    if (r() < 0.75) {
      const at = place(0.75, 1.0, 0.4);
      if (at) {
        const [x, z] = at;
        wbox('wood', x, top + 0.4, z, 1.5, 0.08, 2.0, 0xffffff, 0.6);
        for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) wbox('wood', x + (cy * a * 0.68 + sy * b * 0.92), top + 0.18, z + (-sy * a * 0.68 + cy * b * 0.92), 0.08, 0.36, 0.08, 0x9a8c7a);
        surfs.push(boxSurface('prop', x, z, yaw, 0.75, 1.0, top + 0.44, { tag: key }));
      }
    }
    // styrofoam planters along the parapet (chillies, lettuce)
    const nPl = Math.floor(r() * 5);
    for (let k = 0; k < nPl; k++) {
      const at = place(0.3, 0.22, 0.25);
      if (!at) break;
      const b = new THREE.BoxGeometry(0.6, 0.3, 0.42);
      b.applyMatrix4(new THREE.Matrix4().makeRotationY(yaw + (r() - 0.5) * 0.4).setPosition(at[0], top + 0.15, at[1]));
      const uv = b.getAttribute('uv');
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i), 0.15 + uv.getY(i) * 0.85);
      parts.styro ??= [];
      parts.styro.push(b.toNonIndexed());
    }

    yield;
    for (const [id, list] of Object.entries(parts)) {
      if (!list?.length) continue;
      const [k, hex] = id.split(':');
      const m = new THREE.Mesh(mergeGeometries(list)!, mat(k as Mat, hex ? Number(hex) : 0xffffff));
      m.receiveShadow = true;
      m.castShadow = k === 'steel' || k === 'panel' || k === 'tank';
      g.add(m);
      for (const q of list) q.dispose();
      yield;
    }
    // the roof's things stand on the lifted roof (play/climb.ts topAt)
    if (roof.pad !== undefined) for (let i = roofSurfs; i < surfs.length; i++) surfs[i].pad = roof.pad;
    g.name = 'rooftop';
    return { key, top, cx, cz, group: g, surfs, foot: { x: foot[0], z: foot[1], yaw: Math.atan2(ux, uz) }, head: { x: head[0], z: head[1] }, floors, path };
  }

  /** Debug list (nearest first). */
  near(px: number, pz: number) {
    return this.sites
      .map((s, i) => ({ i, key: s.key, top: +s.top.toFixed(1), floors: s.floors, foot: [+s.foot.x.toFixed(1), +s.foot.z.toFixed(1)], head: [+s.head.x.toFixed(1), +s.head.z.toFixed(1)], d: +Math.hypot(s.cx - px, s.cz - pz).toFixed(1), surfs: s.surfs.length }))
      .sort((a, b) => a.d - b.d);
  }
}
