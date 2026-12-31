// Apartment complexes (아파트 단지): the sites the offline tool found (crates/kta-core/src/complex.rs,
// data/<region>.complexes.json), loaded after the first frames.
//
// Handing them to the core repaints their blocks (one era and one paint scheme per complex, the
// facade shader's apartment branch), gives the small buildings their looks and makes the fences
// solid, open at every road and path through them and at the gates. The chunks whose buildings
// changed are meshed again in place (ChunkStream.refresh).
//
// Near the player each site is laid out by the core (World::complex_layout) and dressed here:
//   - the ground: lawn, block paving round the blocks and along the paths, asphalt drives and
//     parking, rubber under the playgrounds, planting strips along the fence (1 m raster merged
//     into rectangles, the shared CC0 photo textures)
//   - the fence by era: a low wall with mesh over it (1970s-80s), a steel railing (1990s-2000s),
//     a railing in front of a clipped hedge (2010s)
//   - the main gate: name pillars (문주), the guard booth, the barrier arm, a speed bump
//   - parking bays with their lines and parked cars (the core holds the cars solid), the ramp
//     down to the car park of the newer complexes
//   - playgrounds, a pavilion (정자), benches, bin stores, trees by era
//   - the block numbers high on the gable ends (and the complex's name over them on the newer
//     blocks), water tanks on the old roofs, the crowns and machine rooms of the new
// Everything a site needs is built into a few meshes on materials shared by all sites; the
// procedural canvases (atlas, grille, hedge, digits, names) are drawn the first time a site is
// built. Sites are thrown away again once the player is far: nothing here covers the whole map.
import * as THREE from 'three';
import type { Game } from '../wasm/kta_wasm.js';
import { bmMaterial } from './bmtex';
import { vegGround } from './seasonveg';
import { MODEL, ModelLayer } from './models';
import type { CarInst } from './traffic';
import { PAD_ON, terrainOn } from './terrain';
import { CAR_TYPES, paintFor } from './cars';
import { dongAt, loadDongs } from '../sim/dongs';
import { packed } from '../net';
import { HELIPADS } from '../sim/helipads';

/** Fictional complex names (docs/brand-bible.md 3.7): eight per era, the core's `name_set`. */
export const NAMES = [
  '가람맨션', '새벼리아파트', '버들맨션', '은솔아파트', '미르맨션', '솔뫼아파트', '고운뜰아파트', '해든맨션',
  '늘봄타운', '아라솔빌', '별마루파크', '온새미타운', '소담파크', '이든뷰', '하람타운', '모람빌',
  '벨로아', '아벨리아', '시에나힐', '그랑볼레', '오르펠', '테라스윈', '노블렌', '클레아',
];
const ERA_NAMES = ['1970~80년대 판상', '1990~2000년대', '2010년대 탑상', '복도식'];

// kta_core::complex::{ground, item}
const G = { OUT: 0, GRASS: 1, PAVE: 2, ASPHALT: 3, RUBBER: 4, BUILDING: 5, ROAD: 6, BED: 7 };
const I = { FENCE: 1, STALL: 2, TREE: 3, PLAY: 4, PAVILION: 5, BENCH: 6, BOOTH: 7, BARRIER: 8, BUMP: 9, PILLAR: 10, LABEL: 11, RAMP: 12, RECYCLE: 13, ROOF: 14 };
const ERA = { SLAB: 0, PANEL: 1, TOWER: 2, CORRIDOR: 3 };

/** Sites are dressed within BUILD m of the player (nearest first) and dropped beyond DROP. */
const BUILD = 380, DROP = 520;

interface Site {
  i: number;
  era: number;
  seed: number;
  name: number;
  /** The whole name, no other complex has it: 북아현 별마루파크 3단지. */
  full: string;
  phase: number;
  year: number;
  outline: number[];
  cx: number;
  cz: number;
  r: number;
  dongs: number;
  group: THREE.Group | null;
  /** Its parked cars went to the car layer (they stay: the core holds them solid for good). */
  cars: boolean;
  tris: number;
}

// ------------------------------------------------------------------------------ textures

/** Atlas tiles (8 x 8 of 128 px): what each box face shows. */
export const T = { CONC: 0, STONE: 1, BOOTHWIN: 2, STRIPE_RW: 3, STRIPE_YK: 4, WOOD: 5, GIWA: 6, PLASTIC: 7, STEEL: 8, TANK: 9, GLASS: 10, MESH: 11, CONC_DARK: 12, LOUVRE: 13, PANEL: 14, DARK: 15, SIGN: 16 };

const rnd = (seed: number) => {
  let s = seed >>> 0 || 1;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
};

export function noise(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, base: [number, number, number], amp: number, seed: number, n = 900) {
  g.fillStyle = `rgb(${base[0]},${base[1]},${base[2]})`;
  g.fillRect(x, y, w, h);
  const r = rnd(seed);
  for (let k = 0; k < n; k++) {
    const v = (r() - 0.5) * amp;
    g.fillStyle = `rgba(${v > 0 ? 255 : 0},${v > 0 ? 255 : 0},${v > 0 ? 255 : 0},${Math.abs(v) / 255})`;
    const s = 1 + r() * 3;
    g.fillRect(x + r() * w, y + r() * h, s, s);
  }
}

function drawAtlas(g: CanvasRenderingContext2D) {
  const S = 128;
  const at = (t: number): [number, number] => [(t % 8) * S, Math.floor(t / 8) * S];
  let [x, y] = at(T.CONC);
  noise(g, x, y, S, S, [196, 192, 184], 40, 1);
  [x, y] = at(T.STONE);
  noise(g, x, y, S, S, [150, 140, 128], 60, 2, 2200);
  g.strokeStyle = 'rgba(40,36,30,0.55)';
  g.lineWidth = 2;
  for (let k = 0; k <= 4; k++) {
    g.beginPath();
    g.moveTo(x, y + k * 32);
    g.lineTo(x + S, y + k * 32);
    g.stroke();
    for (let j = 0; j < 2; j++) {
      const xx = x + ((k % 2) * 32 + j * 64);
      g.beginPath();
      g.moveTo(xx, y + k * 32);
      g.lineTo(xx, y + k * 32 + 32);
      g.stroke();
    }
  }
  [x, y] = at(T.BOOTHWIN);
  noise(g, x, y, S, S, [214, 214, 208], 20, 3);
  g.fillStyle = '#1c2a33';
  g.fillRect(x + 10, y + 14, S - 20, S - 40);
  g.fillStyle = 'rgba(160,190,205,0.35)';
  g.fillRect(x + 14, y + 18, 40, S - 48);
  g.fillStyle = '#9aa0a4';
  g.fillRect(x + S / 2 - 3, y + 14, 6, S - 40);
  [x, y] = at(T.STRIPE_RW);
  for (let k = 0; k < 8; k++) {
    g.fillStyle = k % 2 ? '#f2f0ea' : '#c8262a';
    g.fillRect(x + k * 16, y, 16, S);
  }
  [x, y] = at(T.STRIPE_YK);
  for (let k = 0; k < 8; k++) {
    g.fillStyle = k % 2 ? '#1b1b1b' : '#e3b51c';
    g.fillRect(x + k * 16, y, 16, S);
  }
  [x, y] = at(T.WOOD);
  noise(g, x, y, S, S, [132, 92, 58], 30, 5, 300);
  for (let k = 0; k < S; k += 3) {
    g.fillStyle = `rgba(60,36,18,${0.08 + 0.1 * Math.sin(k * 0.7) ** 2})`;
    g.fillRect(x, y + k, S, 1);
  }
  [x, y] = at(T.GIWA);
  noise(g, x, y, S, S, [58, 64, 66], 20, 6, 200);
  for (let k = 0; k < 8; k++) {
    g.fillStyle = 'rgba(0,0,0,0.35)';
    g.fillRect(x, y + k * 16 + 12, S, 4);
    for (let j = 0; j < 8; j++) {
      g.fillStyle = 'rgba(255,255,255,0.08)';
      g.fillRect(x + j * 16 + 2, y + k * 16, 6, 12);
    }
  }
  [x, y] = at(T.PLASTIC);
  noise(g, x, y, S, S, [236, 236, 232], 14, 7, 200);
  [x, y] = at(T.STEEL);
  noise(g, x, y, S, S, [120, 124, 128], 26, 8, 600);
  [x, y] = at(T.TANK);
  const gr = g.createLinearGradient(x, 0, x + S, 0);
  gr.addColorStop(0, '#8d9296');
  gr.addColorStop(0.45, '#e6e9ea');
  gr.addColorStop(1, '#7b8084');
  g.fillStyle = gr;
  g.fillRect(x, y, S, S);
  for (let k = 0; k < 4; k++) {
    g.fillStyle = 'rgba(0,0,0,0.25)';
    g.fillRect(x, y + 14 + k * 30, S, 3);
  }
  [x, y] = at(T.GLASS);
  noise(g, x, y, S, S, [38, 52, 60], 14, 10, 200);
  g.fillStyle = 'rgba(200,220,230,0.2)';
  g.fillRect(x, y, S, 18);
  [x, y] = at(T.MESH);
  noise(g, x, y, S, S, [64, 108, 72], 20, 11, 200);
  g.strokeStyle = 'rgba(20,40,24,0.7)';
  g.lineWidth = 1;
  for (let k = -S; k < S; k += 8) {
    g.beginPath();
    g.moveTo(x + k, y);
    g.lineTo(x + k + S, y + S);
    g.moveTo(x + k + S, y);
    g.lineTo(x + k, y + S);
    g.stroke();
  }
  [x, y] = at(T.CONC_DARK);
  noise(g, x, y, S, S, [128, 126, 120], 46, 12);
  [x, y] = at(T.LOUVRE);
  noise(g, x, y, S, S, [70, 72, 76], 16, 13, 200);
  for (let k = 0; k < S; k += 8) {
    g.fillStyle = 'rgba(210,214,218,0.35)';
    g.fillRect(x, y + k, S, 2);
  }
  [x, y] = at(T.PANEL);
  noise(g, x, y, S, S, [176, 178, 180], 14, 14, 300);
  g.fillStyle = 'rgba(0,0,0,0.3)';
  for (let k = 0; k < S; k += 32) g.fillRect(x + k, y, 2, S);
  [x, y] = at(T.DARK);
  noise(g, x, y, S, S, [26, 26, 28], 12, 15, 200);
  [x, y] = at(T.SIGN);
  g.fillStyle = '#20513a';
  g.fillRect(x, y, S, S);
  g.fillStyle = '#f4f2ea';
  g.font = 'bold 30px sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('분리수거', x + S / 2, y + S / 2);
}

/** Uv rect of an atlas tile (a hair inside, against bleeding). */
export function tileUV(t: number): [number, number, number, number] {
  const u0 = (t % 8) / 8, v0 = Math.floor(t / 8) / 8, e = 1 / 1024;
  // canvas rows run down, uv v up (flipY)
  return [u0 + e, 1 - v0 - 1 / 8 + e, u0 + 1 / 8 - e, 1 - v0 - e];
}

function grilleCanvas(g: CanvasRenderingContext2D) {
  // 1 m wide x 1 m tall: four vertical bars, rails at top and bottom
  g.clearRect(0, 0, 128, 128);
  g.fillStyle = '#fff';
  for (let k = 0; k < 8; k++) g.fillRect(k * 16 + 6, 0, 4, 128);
  g.fillRect(0, 4, 128, 7);
  g.fillRect(0, 116, 128, 7);
}

function hedgeCanvas(g: CanvasRenderingContext2D) {
  noise(g, 0, 0, 128, 128, [52, 88, 40], 0, 1, 0);
  const r = rnd(77);
  for (let k = 0; k < 1400; k++) {
    const l = 30 + r() * 60;
    g.fillStyle = `rgba(${l * 0.6},${l * 1.1 + 30},${l * 0.4},0.85)`;
    g.beginPath();
    g.ellipse(r() * 128, r() * 128, 1.5 + r() * 2, 1 + r() * 1.5, r() * 3, 0, Math.PI * 2);
    g.fill();
  }
}

/** Digits 0-9 and 동 on one strip (128 px a glyph, white on clear: tinted by vertex colour). */
function digitsCanvas(g: CanvasRenderingContext2D) {
  g.clearRect(0, 0, 1408, 128);
  g.fillStyle = '#fff';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (let k = 0; k < 11; k++) {
    g.font = k < 10 ? 'bold 118px "Arial Narrow", Arial, sans-serif' : 'bold 92px sans-serif';
    g.fillText(k < 10 ? String(k) : '동', k * 128 + 64, 70);
  }
}

let shared: ReturnType<typeof makeShared> | null = null;
export function lazyCanvas(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, repeat = false) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
const veg = (m: THREE.MeshStandardMaterial, toGreen: number, toStraw: number) => (vegGround(m, toGreen, toStraw), m);

function makeShared() {
  const atlas = lazyCanvas(1024, 1024, drawAtlas);
  const grille = lazyCanvas(128, 128, grilleCanvas, true);
  const hedge = lazyCanvas(128, 128, hedgeCanvas, true);
  const digits = lazyCanvas(1408, 128, digitsCanvas);
  const off = (k: number) => ({ polygonOffset: true, polygonOffsetFactor: -k, polygonOffsetUnits: -k });
  return {
    obj: new THREE.MeshStandardMaterial({ map: atlas, vertexColors: true, roughness: 0.82 }),
    fence: new THREE.MeshStandardMaterial({ map: grille, vertexColors: true, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.5, metalness: 0.3 }),
    hedge: new THREE.MeshStandardMaterial({ map: hedge, roughness: 0.95 }),
    wall: bmMaterial('concrete_wall_006', 1, 1, 0xd8d4cc),
    digits: new THREE.MeshStandardMaterial({ map: digits, vertexColors: true, alphaTest: 0.5, roughness: 0.7, ...off(2) }),
    lines: new THREE.MeshStandardMaterial({ color: 0xe8e6de, roughness: 0.9, ...off(6) }),
    ground: {
      // (straw in winter, deeper green in summer, snow lying: render/seasonveg.ts)
      [G.GRASS]: veg(bmMaterial('sparse_grass', 1, 1, 0xf4fbe8, off(3)), 0.35, 0.85),
      [G.PAVE]: bmMaterial('patterned_concrete_pavers', 1, 1, 0xd6d0c4, off(3)),
      [G.ASPHALT]: bmMaterial('damaged_concrete_floor', 1, 1, 0x5c5e62, off(3)),
      [G.RUBBER]: bmMaterial('rubber_tiles', 1, 1, 0xc0705c, off(3)),
      [G.BED]: veg(bmMaterial('sparse_grass', 1, 1, 0xa89a76, off(3)), 0.5, 0.3),
    } as Record<number, THREE.Material>,
    /** Metres per texture repeat on the ground, by class. */
    tile: { [G.GRASS]: 3, [G.PAVE]: 2, [G.ASPHALT]: 5, [G.RUBBER]: 2, [G.BED]: 2.5 } as Record<number, number>,
  };
}
/** The materials shared by every site (made when the first site is built). */
export const mats = () => (shared ??= makeShared());

/** Name textures, drawn when a pillar or gable first shows the name (vertical for the pillars). */
const nameTex = new Map<string, THREE.MeshStandardMaterial>();
function nameMat(name: number, phase: number, vertical: boolean, era: number) {
  const key = `${name}:${phase}:${vertical ? 1 : 0}:${vertical && era >= ERA.TOWER ? 1 : 0}`;
  let m = nameTex.get(key);
  if (m) return m;
  const text = NAMES[name % NAMES.length] + (phase > 0 ? (vertical ? '' : ` ${phase}단지`) : '');
  const t = vertical
    ? lazyCanvas(128, 512, (g) => {
        // engraved on the stone: dark letters, one under another, the phase at the foot
        g.clearRect(0, 0, 128, 512);
        g.fillStyle = era >= ERA.TOWER ? '#c9a45c' : '#1d1d1f';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        const chars = [...NAMES[name % NAMES.length]];
        const step = Math.min(84, 430 / chars.length);
        g.font = `bold ${Math.floor(step * 0.9)}px serif`;
        chars.forEach((ch, k) => g.fillText(ch, 64, 30 + step * (k + 0.5)));
        if (phase > 0) {
          g.font = 'bold 40px sans-serif';
          g.fillText(`${phase}단지`, 64, 482);
        }
      })
    : lazyCanvas(512, 96, (g) => {
        g.clearRect(0, 0, 512, 96);
        g.fillStyle = '#ffffff';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.font = `bold ${text.length > 7 ? 54 : 68}px sans-serif`;
        g.fillText(text, 256, 50);
      });
  m = new THREE.MeshStandardMaterial({ map: t, transparent: false, alphaTest: 0.5, vertexColors: !vertical, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  nameTex.set(key, m);
  return m;
}

// ------------------------------------------------------------------------------ geometry

export class Acc {
  pos: number[] = [];
  nrm: number[] = [];
  uv: number[] = [];
  col: number[] = [];
  idx: number[] = [];
  /** The building's pad per run of vertices (first vertex, pad), for what hangs on a building. */
  private pads: [number, number][] = [];
  private c = [1, 1, 1];
  /** What is added from here on goes up with a building of this pad (render/terrain.ts). */
  on(pad: number) {
    if (terrainOn() && pad === pad) this.pads.push([this.pos.length / 3, pad]);
    return this;
  }
  color(hex: number) {
    this.c = [((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255];
    return this;
  }
  /** A quad a b c d (counter-clockwise seen from its front) with uvs. */
  quad(a: number[], b: number[], c: number[], d: number[], uv: [number, number, number, number], n?: number[]) {
    const o = this.pos.length / 3;
    if (!n) {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const l = Math.hypot(nx, ny, nz) || 1;
      n = [nx / l, ny / l, nz / l];
    }
    this.pos.push(...a, ...b, ...c, ...d);
    for (let k = 0; k < 4; k++) this.nrm.push(n[0], n[1], n[2]), this.col.push(this.c[0], this.c[1], this.c[2]);
    this.uv.push(uv[0], uv[1], uv[2], uv[1], uv[2], uv[3], uv[0], uv[3]);
    this.idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  /** A box: centre (x, z), from y0 to y0 + sy, turned by yaw (local +z to (sin, cos)); faces show `tile`. */
  box(x: number, y0: number, z: number, yaw: number, sx: number, sy: number, sz: number, tile: number, topTile = tile) {
    const s = Math.sin(yaw), c = Math.cos(yaw);
    const P = (lx: number, ly: number, lz: number) => [x + c * lx + s * lz, y0 + ly, z - s * lx + c * lz];
    const hx = sx / 2, hz = sz / 2;
    const uvS = tileUV(tile), uvT = tileUV(topTile);
    // sides
    this.quad(P(-hx, 0, hz), P(hx, 0, hz), P(hx, sy, hz), P(-hx, sy, hz), uvS);
    this.quad(P(hx, 0, -hz), P(-hx, 0, -hz), P(-hx, sy, -hz), P(hx, sy, -hz), uvS);
    this.quad(P(hx, 0, hz), P(hx, 0, -hz), P(hx, sy, -hz), P(hx, sy, hz), uvS);
    this.quad(P(-hx, 0, -hz), P(-hx, 0, hz), P(-hx, sy, hz), P(-hx, sy, -hz), uvS);
    // top
    this.quad(P(-hx, sy, hz), P(hx, sy, hz), P(hx, sy, -hz), P(-hx, sy, -hz), uvT);
  }
  /** An upright cylinder (n sides) from y0, height h. */
  cyl(x: number, y0: number, z: number, r: number, h: number, tile: number, n = 10) {
    const uv = tileUV(tile);
    for (let k = 0; k < n; k++) {
      const a0 = (k / n) * Math.PI * 2, a1 = ((k + 1) / n) * Math.PI * 2;
      const p0 = [x + Math.sin(a0) * r, z + Math.cos(a0) * r], p1 = [x + Math.sin(a1) * r, z + Math.cos(a1) * r];
      const u0 = uv[0] + ((uv[2] - uv[0]) * k) / n, u1 = uv[0] + ((uv[2] - uv[0]) * (k + 1)) / n;
      this.quad([p0[0], y0, p0[1]], [p1[0], y0, p1[1]], [p1[0], y0 + h, p1[1]], [p0[0], y0 + h, p0[1]], [u0, uv[1], u1, uv[3]]);
      const o = this.pos.length / 3;
      this.pos.push(x, y0 + h, z, p0[0], y0 + h, p0[1], p1[0], y0 + h, p1[1]);
      for (let j = 0; j < 3; j++) this.nrm.push(0, 1, 0), this.col.push(...this.c);
      this.uv.push((uv[0] + uv[2]) / 2, (uv[1] + uv[3]) / 2, uv[2], uv[3], uv[0], uv[3]);
      this.idx.push(o, o + 1, o + 2);
    }
  }
  get empty() {
    return this.idx.length === 0;
  }
  mesh(mat: THREE.Material, cast = false) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nrm, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    if (this.pads.length) {
      const n = this.pos.length / 3, p = new Float32Array(n * 2);
      this.pads.forEach(([from, pad], k) => {
        for (let v = from; v < (this.pads[k + 1]?.[0] ?? n); v++) (p[v * 2] = pad), (p[v * 2 + 1] = PAD_ON);
      });
      g.setAttribute('ktaPad', new THREE.BufferAttribute(p, 2));
    }
    g.setIndex(this.idx.length > 65000 ? new THREE.Uint32BufferAttribute(this.idx, 1) : new THREE.Uint16BufferAttribute(this.idx, 1));
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat);
    m.castShadow = cast;
    m.receiveShadow = true;
    m.matrixAutoUpdate = false;
    m.updateMatrix();
    return m;
  }
}

/** Parse the flat list (crates/kta-core/src/complex.rs `to_flat`). */
export function parseFlat(f: ArrayLike<number>): Site[] {
  const out: Site[] = [];
  let i = 0;
  while (i + 6 <= f.length) {
    const s: Site = { i: out.length, era: f[i] & 3, seed: f[i + 1], name: f[i + 2], full: '', phase: f[i + 3], year: f[i + 4], outline: [], cx: 0, cz: 0, r: 0, dongs: 0, group: null, cars: false, tris: 0 };
    let n = f[i + 5];
    i += 6;
    for (let k = 0; k < n; k++, i += 2) s.outline.push(f[i], f[i + 1]);
    n = f[i++];
    i += n * 6;
    s.dongs = f[i++];
    i += s.dongs * 3;
    n = f[i++];
    i += n * 3;
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let k = 0; k < s.outline.length; k += 2) (x0 = Math.min(x0, s.outline[k])), (x1 = Math.max(x1, s.outline[k])), (z0 = Math.min(z0, s.outline[k + 1])), (z1 = Math.max(z1, s.outline[k + 1]));
    s.cx = (x0 + x1) / 2;
    s.cz = (z0 + z1) / 2;
    s.r = Math.hypot(x1 - x0, z1 - z0) / 2;
    if (s.outline.length >= 6) out.push(s);
  }
  return out;
}

/**
 * Whole names: as in the city the brand comes after its 동 (북아현 별마루파크), and a name goes to one
 * complex. Where the 동 has the brand already, another of the era's eight that it lacks; when it has
 * them all, a number (2차).
 */
export function nameSites(sites: Site[]) {
  const used = new Set<string>(), brands = new Set<string>();
  for (const s of sites) {
    const dong = dongAt(s.cx, s.cz).replace(/제?[\d·]*가?동$/, '');
    const set = Math.floor((s.name % NAMES.length) / 8) * 8;
    const make = (b: number, extra = '') => `${dong} ${NAMES[b]}${extra}${s.phase ? ` ${s.phase}단지` : ''}`;
    // (the numbered parts of one complex share its brand)
    const free = (b: number) => !used.has(make(b)) && (s.phase > 0 || !brands.has(`${dong}:${b}`));
    let b = s.name % NAMES.length, full = '';
    for (let k = 0; k < 8 && !full; k++) {
      const q = set + ((b - set + k) % 8);
      if (free(q)) (full = make(q)), (b = q);
    }
    for (let k = 2; !full; k++) if (!used.has(make(b, ` ${k}차`))) full = make(b, ` ${k}차`);
    used.add(full);
    brands.add(`${dong}:${b}`);
    s.name = b;
    s.full = full;
  }
}

export interface ComplexDeps {
  game: Game;
  scene: THREE.Scene;
  models: ModelLayer;
  cars: { addParked(c: CarInst): void };
  /** Mesh these building chunks again (ChunkStream.refresh). */
  refresh: (ids: Uint32Array) => void;
  /** The facade kit and the glass read the buildings again. */
  reload: () => void;
}

export class Complexes {
  sites: Site[] = [];
  private wait = 0;
  private t = 0;
  built = 0;
  lastMs = 0;
  setMs = 0;

  constructor(private d: ComplexDeps) {}

  static async load(region: string, d: ComplexDeps): Promise<Complexes | null> {
    const r = await fetch(packed(`data/${region}.complexes.json`)).catch(() => null);
    if (!r || !r.ok) return null;
    const doc = (await r.json()) as { v: number; flat: number[] };
    await loadDongs(region);
    const c = new Complexes(d);
    c.init(new Float32Array(doc.flat));
    return c;
  }

  private init(flat: Float32Array) {
    const t0 = performance.now();
    const dirty = this.d.game.set_complexes(flat);
    this.setMs = performance.now() - t0;
    this.sites = parseFlat(flat);
    nameSites(this.sites);
    this.d.refresh(dirty);
    this.d.reload();
  }

  update(dt: number, px: number, pz: number) {
    this.t += dt;
    if (this.t < this.wait) return;
    this.wait = this.t + 0.5;
    for (const s of this.sites) if (s.group && Math.hypot(s.cx - px, s.cz - pz) - s.r > DROP) this.drop(s);
    let best: Site | null = null, bd = BUILD;
    for (const s of this.sites) {
      if (s.group) continue;
      const dd = Math.hypot(s.cx - px, s.cz - pz) - s.r;
      if (dd < bd) (bd = dd), (best = s);
    }
    if (best) this.build(best);
  }

  private drop(s: Site) {
    if (!s.group) return;
    this.d.scene.remove(s.group);
    s.group.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
    s.group = null;
    this.d.models.remove(`complex${s.i}`);
  }

  /** Lay out and dress one site. */
  build(s: Site) {
    const t0 = performance.now();
    const M = mats();
    const items = this.d.game.complex_layout(s.i);
    const fr = this.d.game.complex_ground_frame();
    const cls = this.d.game.complex_ground();
    const group = new THREE.Group();
    group.name = `complex${s.i}`;
    if (fr.length === 5) group.add(this.ground(fr, cls));

    const obj = new Acc(), fence = new Acc(), hedge = new Acc(), wall = new Acc(), digits = new Acc(), roof = new Acc();
    const lines: number[] = [];
    const names = new Map<THREE.Material, Acc>();
    const nameAcc = (m: THREE.Material) => {
      let a = names.get(m);
      if (!a) names.set(m, (a = new Acc()));
      return a;
    };
    const trees: number[] = [];
    const cars: CarInst[] = [];
    const era = s.era;
    const old = era === ERA.SLAB || era === ERA.CORRIDOR;
    const fenceCol = era === ERA.TOWER ? 0x26282a : era === ERA.PANEL ? 0x3c5a48 : 0x8a8e90;
    const numCol = era === ERA.TOWER ? 0x2a2b2d : era === ERA.PANEL ? [0x23466e, 0x2c5a48, 0x7a3a2c, 0x45454e][s.seed % 4] : [0x3a2a1e, 0x23303e, 0x5a2a1e][s.seed % 3];
    for (let k = 0; k + 7 < items.length; k += 8) {
      const kind = items[k], x = items[k + 1], z = items[k + 2], yaw = items[k + 3], a = items[k + 4], b = items[k + 5], c = items[k + 6], dd = items[k + 7];
      switch (kind) {
        case I.FENCE: {
          const bx = a, bz = b, h = c, style = dd;
          const len = Math.hypot(bx - x, bz - z);
          if (len < 0.3) break;
          const ux = (bx - x) / len, uz = (bz - z) / len;
          const base = style === 0 ? 0.6 : 0;
          if (style === 0) {
            // the low wall: a box along the stretch, its uvs in metres
            const o = wall.pos.length / 3;
            wall.box((x + bx) / 2, 0, (z + bz) / 2, Math.atan2(ux, uz), 0.2, base, len, T.CONC);
            for (let v = o; v < wall.pos.length / 3; v++) {
              const px = wall.pos[v * 3], py = wall.pos[v * 3 + 1], pz = wall.pos[v * 3 + 2];
              wall.uv[v * 2] = ((px - x) * ux + (pz - z) * uz) / 2;
              wall.uv[v * 2 + 1] = py / 2;
            }
          }
          // the grille: one quad, repeated a metre at a time
          fence.color(fenceCol).quad([x, base, z], [bx, base, bz], [bx, h, bz], [x, h, z], [0, 0, len, (h - base) / 1]);
          // posts every 2.5 m
          for (let t = 0; t <= len + 0.01; t += 2.5) obj.color(fenceCol).box(x + ux * Math.min(t, len), 0, z + uz * Math.min(t, len), Math.atan2(ux, uz), 0.07, h + 0.05, 0.07, T.STEEL);
          if (style === 2 && len > 1.2) {
            // the hedge inside the railing
            const nx = -uz, nz = ux;
            const hx = (x + bx) / 2 + nx * 0.65, hz = (z + bz) / 2 + nz * 0.65;
            const o = hedge.pos.length / 3;
            hedge.box(hx, 0, hz, Math.atan2(ux, uz), 0.7, 1.0, Math.max(0.2, len - 0.6), T.CONC);
            for (let v = o; v < hedge.pos.length / 3; v++) {
              const px = hedge.pos[v * 3], py = hedge.pos[v * 3 + 1], pz = hedge.pos[v * 3 + 2];
              hedge.uv[v * 2] = ((px - x) * ux + (pz - z) * uz + (px - x) * nx + (pz - z) * nz) / 1.2;
              hedge.uv[v * 2 + 1] = py / 1.2;
            }
          }
          break;
        }
        case I.STALL: {
          // white lines on three sides of a 2.5 x 5 m bay, the open end on the drive
          const fx = Math.sin(yaw), fz = Math.cos(yaw), sx = Math.cos(yaw), sz = -Math.sin(yaw);
          const P = (u: number, v: number): [number, number] => [x + sx * u + fx * v, z + sz * u + fz * v];
          const seg = (p: [number, number], q: [number, number]) => lines.push(p[0], p[1], q[0], q[1]);
          seg(P(-1.25, -2.5), P(-1.25, 2.5));
          seg(P(1.25, -2.5), P(1.25, 2.5));
          seg(P(-1.25, 2.5), P(1.25, 2.5));
          if (a > 0.5 && !s.cars) {
            const r = b;
            const t = r < 0.4 ? 0 : r < 0.55 ? 1 : r < 0.8 ? 2 : r < 0.92 ? 7 : r < 0.97 ? 8 : 9;
            // nose in or tail in, as people park
            const flip = Math.floor(r * 997) % 3 === 0 ? Math.PI : 0;
            cars.push({ t, x, z, yaw: yaw + flip, color: paintFor(CAR_TYPES[t], r * 31.7), seed: Math.floor(r * 1e6) });
          }
          break;
        }
        case I.TREE:
          trees.push(MODEL.tree + Math.min(8, Math.max(0, Math.round(a))), x, 0, z, yaw, b, b, b);
          break;
        case I.PLAY: {
          const s_ = Math.sin(yaw), c_ = Math.cos(yaw);
          const L = (u: number, v: number): [number, number] => [x + c_ * u + s_ * v, z - s_ * u + c_ * v];
          const cols = [0xd8402c, 0x2a74c0, 0xf0c020, 0x3aa050];
          const ci = s.seed % 4;
          // slide tower: four posts, a deck at 1.5 m, a roof, the slide down one side
          const [tx, tz] = L(-2.5, 0);
          for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
            const [px, pz] = L(-2.5 + u * 1.05, v * 1.05);
            obj.color(cols[ci]).box(px, 0, pz, yaw, 0.12, 2.6, 0.12, T.PLASTIC);
          }
          obj.color(0xe9e4da).box(tx, 1.45, tz, yaw, 2.3, 0.12, 2.3, T.PLASTIC);
          obj.color(cols[(ci + 1) % 4]).box(tx, 2.55, tz, yaw, 2.5, 0.35, 2.5, T.PLASTIC);
          {
            const [s0x, s0z] = L(-2.5, 1.2), [s1x, s1z] = L(-2.5, 4.4);
            const w = 0.55, nx = c_ * w, nz = -s_ * w;
            obj.color(cols[(ci + 2) % 4]).quad([s0x - nx, 1.5, s0z - nz], [s0x + nx, 1.5, s0z + nz], [s1x + nx, 0.25, s1z + nz], [s1x - nx, 0.25, s1z - nz], tileUV(T.PLASTIC));
            obj.quad([s1x - nx, 0.25, s1z - nz], [s1x + nx, 0.25, s1z + nz], [s0x + nx, 1.5, s0z + nz], [s0x - nx, 1.5, s0z - nz], tileUV(T.PLASTIC));
          }
          // swings: an A-frame each end, the beam, two seats on chains
          const sw = (u: number, v: number) => L(3.0 + u, 2.6 + v);
          for (const u of [-1.9, 1.9]) {
            const [px, pz] = sw(u, 0);
            obj.color(0x5a6a74).box(px, 0, pz, yaw, 0.1, 2.35, 0.9, T.STEEL);
          }
          {
            const [bx, bz] = sw(0, 0);
            obj.color(0x5a6a74).box(bx, 2.25, bz, yaw, 3.9, 0.1, 0.1, T.STEEL);
            for (const u of [-0.9, 0.9]) {
              const [px, pz] = sw(u, 0);
              obj.color(0x9a9ea2).box(px - c_ * 0.2, 0.55, pz + s_ * 0.2, yaw, 0.02, 1.7, 0.02, T.STEEL);
              obj.color(0x9a9ea2).box(px + c_ * 0.2, 0.55, pz - s_ * 0.2, yaw, 0.02, 1.7, 0.02, T.STEEL);
              obj.color(cols[(ci + 3) % 4]).box(px, 0.48, pz, yaw, 0.5, 0.06, 0.22, T.PLASTIC);
            }
          }
          // spring riders
          for (const [u, v] of [[2.2, -2.5], [4.0, -2.0]]) {
            const [px, pz] = L(u, v);
            obj.color(0x7a7e80).cyl(px, 0, pz, 0.06, 0.35, T.STEEL, 6);
            obj.color(cols[(ci + 2) % 4]).box(px, 0.35, pz, yaw, 0.35, 0.4, 0.8, T.PLASTIC);
          }
          break;
        }
        case I.PAVILION: {
          const s_ = Math.sin(yaw), c_ = Math.cos(yaw);
          const L = (u: number, v: number): [number, number] => [x + c_ * u + s_ * v, z - s_ * u + c_ * v];
          obj.color(0xffffff).box(x, 0, z, yaw, 4.4, 0.45, 4.4, T.WOOD);
          for (const [u, v] of [[-1.8, -1.8], [1.8, -1.8], [1.8, 1.8], [-1.8, 1.8]]) {
            const [px, pz] = L(u, v);
            obj.box(px, 0.45, pz, yaw, 0.22, 2.35, 0.22, T.WOOD);
          }
          obj.box(x, 2.75, z, yaw, 4.2, 0.18, 4.2, T.WOOD);
          // hipped tile roof: four slopes to a short ridge
          const e = 2.7, y0 = 2.9, y1 = 4.1;
          const C = (u: number, v: number, y: number) => {
            const [px, pz] = L(u, v);
            return [px, y, pz];
          };
          const g = tileUV(T.GIWA);
          obj.color(0xffffff);
          obj.quad(C(-e, e, y0), C(e, e, y0), C(0.6, 0, y1), C(-0.6, 0, y1), g);
          obj.quad(C(e, -e, y0), C(-e, -e, y0), C(-0.6, 0, y1), C(0.6, 0, y1), g);
          obj.quad(C(e, e, y0), C(e, -e, y0), C(0.6, 0, y1), C(0.6, 0, y1), g);
          obj.quad(C(-e, -e, y0), C(-e, e, y0), C(-0.6, 0, y1), C(-0.6, 0, y1), g);
          break;
        }
        case I.BENCH: {
          const s_ = Math.sin(yaw), c_ = Math.cos(yaw);
          obj.color(0xffffff).box(x, 0.42, z, yaw, 1.6, 0.06, 0.42, T.WOOD);
          obj.box(x - s_ * 0.2, 0.48, z - c_ * 0.2, yaw, 1.6, 0.4, 0.05, T.WOOD);
          for (const u of [-0.65, 0.65]) obj.color(0x3a3c3e).box(x + c_ * u, 0, z - s_ * u, yaw, 0.06, 0.42, 0.42, T.STEEL);
          break;
        }
        case I.BOOTH: {
          // 경비실: a white hut, windows all round, a flat roof with an overhang
          obj.color(0xf2f0ea).box(x, 0, z, yaw, 2.3, 1.0, 2.3, T.CONC);
          obj.color(0xffffff).box(x, 1.0, z, yaw, 2.3, 1.25, 2.3, T.BOOTHWIN, T.CONC);
          obj.color(old ? 0x6a5a4a : 0x404448).box(x, 2.25, z, yaw, 2.8, 0.22, 2.8, T.CONC_DARK);
          break;
        }
        case I.BARRIER: {
          const s_ = Math.sin(yaw), c_ = Math.cos(yaw);
          obj.color(0xe3b51c).box(x, 0, z, yaw, 0.38, 1.0, 0.38, T.PANEL);
          obj.color(0xffffff).box(x + s_ * (a / 2), 0.88, z + c_ * (a / 2), yaw, 0.08, 0.08, a, T.STRIPE_RW);
          break;
        }
        case I.BUMP:
          obj.color(0xffffff).box(x, 0, z, yaw, 0.5, 0.07, a, T.STRIPE_YK);
          break;
        case I.PILLAR: {
          // 문주: a stone pillar each side of the gate, the name cut into its street face
          const s_ = Math.sin(yaw), c_ = Math.cos(yaw);
          const H = era === ERA.TOWER ? 4.2 : 3.4;
          obj.color(era === ERA.TOWER ? 0x8a8278 : 0xc8c0b0).box(x, 0, z, yaw, 1.3, H, 1.3, T.STONE);
          obj.color(era === ERA.TOWER ? 0x2a2a2c : 0x9a9488).box(x, H, z, yaw, 1.5, 0.25, 1.5, T.STONE);
          const nm = nameMat(s.name, s.phase, true, era);
          const fx = -s_ * 0.66, fz = -c_ * 0.66, rx = c_ * 0.5, rz = -s_ * 0.5;
          const cx = x + fx, cz = z + fz;
          nameAcc(nm).quad([cx + rx, 0.5, cz + rz], [cx - rx, 0.5, cz - rz], [cx - rx, H - 0.25, cz - rz], [cx + rx, H - 0.25, cz + rz], [0, 0, 1, 1]);
          break;
        }
        case I.LABEL: {
          // the block number high on the gable end: three digits and 동, painted
          const num = String(Math.round(b));
          const hgt = c, w = hgt * 0.62;
          const glyphs = [...num].map((ch) => +ch);
          if (era !== ERA.TOWER) glyphs.push(10);
          const total = glyphs.reduce((t, g) => t + (g === 10 ? w * 1.25 : w), 0);
          const nx = Math.sin(yaw), nz = Math.cos(yaw);
          const rx = Math.cos(yaw), rz = -Math.sin(yaw);
          // reading left to right as one faces the wall
          let u = -total / 2;
          const pad = this.d.game.pad_at(x - nx * 0.6, z - nz * 0.6);
          digits.on(pad).color(numCol);
          for (const g of glyphs) {
            const gw = g === 10 ? w * 1.25 : w;
            const u0 = u, u1 = u + gw;
            const p0x = x + rx * u0 + nx * 0.02, p0z = z + rz * u0 + nz * 0.02, p1x = x + rx * u1 + nx * 0.02, p1z = z + rz * u1 + nz * 0.02;
            digits.quad([p0x, a - hgt / 2, p0z], [p1x, a - hgt / 2, p1z], [p1x, a + hgt / 2, p1z], [p0x, a + hgt / 2, p0z], [(g * 128 + 4) / 1408, 0, (g * 128 + 124) / 1408, 1]);
            u = u1;
          }
          if (!old) {
            // the complex's name over the number (newer blocks carry the brand up there)
            const nm = nameMat(s.name, s.phase, false, era);
            const nw = hgt * 3.6, nh = hgt * 0.68, y = a + hgt * 0.95;
            const p0x = x - rx * (nw / 2) + nx * 0.02, p0z = z - rz * (nw / 2) + nz * 0.02, p1x = x + rx * (nw / 2) + nx * 0.02, p1z = z + rz * (nw / 2) + nz * 0.02;
            nameAcc(nm).on(pad).color(numCol).quad([p0x, y, p0z], [p1x, y, p1z], [p1x, y + nh, p1z], [p0x, y + nh, p0z], [0, 0, 1, 1]);
          }
          break;
        }
        case I.RAMP: {
          // the covered ramp down to the car park: walls, a dark mouth, a glass canopy on posts
          const s_ = Math.sin(yaw), c_ = Math.cos(yaw);
          for (const u of [-3.4, 3.4]) obj.color(0xffffff).box(x + c_ * u, 0, z - s_ * u, yaw, 0.25, 1.2, 13, T.CONC_DARK);
          const L = (u: number, v: number) => [x + c_ * u + s_ * v, 0.085, z - s_ * u + c_ * v];
          obj.color(0xffffff).quad(L(-3.3, -6.4), L(3.3, -6.4), L(3.3, 6.4), L(-3.3, 6.4), tileUV(T.DARK), [0, 1, 0]);
          obj.color(0xe3b51c).box(x - s_ * 6.4, 0, z - c_ * 6.4, yaw, 6.6, 0.06, 0.3, T.STRIPE_YK);
          for (const v of [-6, 0, 6]) for (const u of [-3.4, 3.4]) obj.color(0x55585c).box(x + c_ * u + s_ * v, 1.2, z - s_ * u + c_ * v, yaw, 0.12, 1.7, 0.12, T.STEEL);
          obj.color(0xffffff).box(x, 2.9, z, yaw, 7.4, 0.12, 13.4, T.GLASS);
          break;
        }
        case I.RECYCLE: {
          const s_ = Math.sin(yaw), c_ = Math.cos(yaw);
          obj.color(0xffffff).box(x - s_ * 0.85, 0, z - c_ * 0.85, yaw, 3.2, 2.0, 0.08, T.MESH);
          for (const u of [-1.6, 1.6]) obj.box(x + c_ * u, 0, z - s_ * u, yaw, 0.08, 2.0, 1.8, T.MESH);
          obj.color(0x6a7074).box(x, 2.0, z, yaw, 3.5, 0.1, 2.1, T.STEEL);
          obj.color(0xffffff).box(x + s_ * 0.92, 1.55, z + c_ * 0.92, yaw, 1.4, 0.4, 0.04, T.SIGN);
          // the bins inside: green, blue, grey
          [0x2c7a3c, 0x2a5aa0, 0x707478].forEach((col, j) => obj.color(col).box(x + c_ * (j - 1) * 0.95, 0, z - s_ * (j - 1) * 0.95, yaw, 0.7, 1.0, 0.7, T.PLASTIC));
          break;
        }
        case I.ROOF: {
          // (not on a landing deck: sim/helipads.ts)
          if (HELIPADS.some((p) => p.roof && Math.hypot(p.x - x, p.z - z) < p.r + 1.5)) break;
          const kind = b;
          roof.on(this.d.game.pad_at(x, z));
          if (kind === 0) {
            // old slabs: two stainless tanks on a steel frame
            roof.color(0xffffff).box(x, a, z, yaw, c, 0.5, dd, T.STEEL);
            const s_ = Math.sin(yaw), c_ = Math.cos(yaw);
            for (const u of [-c / 4, c / 4]) roof.color(0xffffff).cyl(x + c_ * u, a + 0.5, z - s_ * u, Math.min(0.75, dd / 2.4), 2.0, T.TANK, 12);
          } else if (kind === 1) {
            // tower crown: a louvred machine-room box with a cap
            const w = Math.max(4, c * 0.5), dep = Math.max(4, dd * 0.5);
            roof.color(0xffffff).box(x, a, z, yaw, w, 4.6, dep, T.LOUVRE, T.CONC_DARK);
            roof.color(0x3a3b3d).box(x, a + 4.6, z, yaw, w + 0.6, 0.35, dep + 0.6, T.PANEL);
          } else {
            roof.color(0xffffff).box(x, a, z, yaw, c, 3.2, dd, T.PANEL, T.CONC_DARK);
          }
          break;
        }
      }
    }
    if (!obj.empty) group.add(obj.mesh(M.obj, true));
    if (!roof.empty) group.add(roof.mesh(M.obj, true));
    if (!fence.empty) group.add(fence.mesh(M.fence));
    if (!wall.empty) group.add(wall.mesh(M.wall, true));
    if (!hedge.empty) group.add(hedge.mesh(M.hedge, true));
    if (!digits.empty) group.add(digits.mesh(M.digits));
    for (const [m, a] of names) group.add(a.mesh(m));
    if (lines.length) {
      const L = new Acc();
      for (let k = 0; k < lines.length; k += 4) {
        const [x0, z0, x1, z1] = [lines[k], lines[k + 1], lines[k + 2], lines[k + 3]];
        const l = Math.hypot(x1 - x0, z1 - z0) || 1, ox = (-(z1 - z0) / l) * 0.06, oz = ((x1 - x0) / l) * 0.06;
        L.quad([x0 + ox, 0.075, z0 + oz], [x1 + ox, 0.075, z1 + oz], [x1 - ox, 0.075, z1 - oz], [x0 - ox, 0.075, z0 - oz], [0, 0, 1, 1], [0, 1, 0]);
      }
      group.add(L.mesh(M.lines));
    }
    if (trees.length) this.d.models.set(`complex${s.i}`, ModelLayer.fromFlat(trees));
    if (!s.cars) {
      for (const c of cars) this.d.cars.addParked(c);
      s.cars = true;
    }
    this.d.scene.add(group);
    s.group = group;
    s.tris = 0;
    group.traverse((o) => {
      const g = (o as THREE.Mesh).geometry;
      if (g) s.tris += (g.index ? g.index.count : g.attributes.position.count) / 3;
    });
    this.built++;
    this.lastMs = performance.now() - t0;
  }

  /**
   * The site's ground from the core's 1 m class raster, on the grid of cell centres: where all four
   * corners agree the cells merge into rectangles; along the borders each class is cut by marching
   * squares, so edges run diagonally instead of in 1 m steps. Classes lie in layers a centimetre
   * apart (lawn lowest, rubber highest) and each layer covers its own class and every higher one,
   * so a border cell has no holes whatever classes meet in it.
   */
  private ground(fr: Float32Array, cls: Uint8Array) {
    const M = mats();
    const [x0, z0, cell, w, h] = [fr[0], fr[1], fr[2], fr[3] | 0, fr[4] | 0];
    const DRAW = [G.GRASS, G.BED, G.PAVE, G.ASPHALT, G.RUBBER];
    const rank = new Int8Array(8).fill(-1);
    DRAW.forEach((c, k) => (rank[c] = k));
    const R = (i: number, j: number) => rank[cls[j * w + i]];
    const W = w - 1, H = h - 1;
    // per dual cell: rank + 1 when all four corners are that drawn class, 0 when none is drawn, 255 on a border
    const full = new Uint8Array(Math.max(0, W * H));
    for (let j = 0; j < H; j++)
      for (let i = 0; i < W; i++) {
        const a = R(i, j), b = R(i + 1, j), c = R(i + 1, j + 1), d = R(i, j + 1);
        full[j * W + i] = a === b && b === c && c === d ? a + 1 : a < 0 && b < 0 && c < 0 && d < 0 ? 0 : 255;
      }
    const tris: number[][] = DRAW.map(() => []);
    const X = (i: number) => x0 + (i + 0.5) * cell, Z = (j: number) => z0 + (j + 0.5) * cell;
    // rectangles of full cells, merged along rows and then down
    let open = new Map<number, [number, number, number, number]>();
    const close = (r: [number, number, number, number], j1: number) => {
      const ax = X(r[0]), az = Z(r[2]), bx = X(r[1] + 1), bz = Z(j1);
      tris[r[3]].push(ax, az, ax, bz, bx, bz, ax, az, bx, bz, bx, az);
    };
    for (let j = 0; j <= H; j++) {
      const next = new Map<number, [number, number, number, number]>();
      if (j < H) {
        let i = 0;
        while (i < W) {
          const v = full[j * W + i];
          let e = i;
          while (e + 1 < W && full[j * W + e + 1] === v) e++;
          if (v > 0 && v < 255) {
            const key = (i * 4096 + e) * 8 + v;
            const prev = open.get(key);
            if (prev) {
              next.set(key, prev);
              open.delete(key);
            } else next.set(key, [i, e, j, v - 1]);
          }
          i = e + 1;
        }
      }
      for (const r of open.values()) close(r, j);
      open = next;
    }
    // border cells: corners a (i, j), b (i+1, j), c (i+1, j+1), d (i, j+1); walk the square's rim
    const poly: number[] = [];
    for (let j = 0; j < H; j++)
      for (let i = 0; i < W; i++) {
        if (full[j * W + i] !== 255) continue;
        const r = [R(i, j), R(i + 1, j), R(i + 1, j + 1), R(i, j + 1)];
        const xa = X(i), xb = X(i + 1), za = Z(j), zb = Z(j + 1), xm = (xa + xb) / 2, zm = (za + zb) / 2;
        const cx = [xa, xb, xb, xa], cz = [za, za, zb, zb];
        const mx = [xm, xb, xm, xa], mz = [za, zm, zb, zm];
        let seen = 0;
        for (const k of r) {
          if (k < 0 || seen & (1 << k)) continue;
          seen |= 1 << k;
          poly.length = 0;
          for (let q = 0; q < 4; q++) {
            const inA = r[q] >= k, inB = r[(q + 1) % 4] >= k;
            if (inA) poly.push(cx[q], cz[q]);
            if (inA !== inB) poly.push(mx[q], mz[q]);
          }
          const t = tris[k];
          // fan, wound to face up (the rim runs a b c d: +x then +z, so reverse each triangle)
          for (let q = 2; q < poly.length / 2; q++) t.push(poly[0], poly[1], poly[q * 2], poly[q * 2 + 1], poly[q * 2 - 2], poly[q * 2 - 1]);
        }
      }
    const nv = tris.reduce((t, a) => t + a.length / 2, 0);
    const pos = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), nrm = new Float32Array(nv * 3);
    const geo = new THREE.BufferGeometry();
    let v = 0;
    DRAW.forEach((c, k) => {
      const tl = M.tile[c], y = 0.025 + 0.01 * k, t = tris[k], start = v;
      for (let q = 0; q < t.length; q += 2, v++) {
        pos[v * 3] = t[q];
        pos[v * 3 + 1] = y;
        pos[v * 3 + 2] = t[q + 1];
        nrm[v * 3 + 1] = 1;
        uv[v * 2] = t[q] / tl;
        uv[v * 2 + 1] = -t[q + 1] / tl;
      }
      if (v > start) geo.addGroup(start, v - start, k);
    });
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.computeBoundingSphere();
    const mesh = new THREE.Mesh(geo, DRAW.map((c) => M.ground[c]));
    mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    return mesh;
  }

  /** Debug (window.__kta.complexes). */
  stats() {
    const built = this.sites.filter((s) => s.group);
    return {
      sites: this.sites.length,
      built: built.length,
      everBuilt: this.built,
      lastBuildMs: +this.lastMs.toFixed(1),
      setMs: +this.setMs.toFixed(1),
      tris: built.reduce((t, s) => t + s.tris, 0),
      meshes: built.reduce((t, s) => t + (s.group?.children.length ?? 0), 0),
    };
  }
  list(x = 0, z = 0, n = 10) {
    return [...this.sites]
      .sort((a, b) => Math.hypot(a.cx - x, a.cz - z) - Math.hypot(b.cx - x, b.cz - z))
      .slice(0, n)
      .map((s) => ({ i: s.i, name: s.full, era: ERA_NAMES[s.era], year: s.year, dongs: s.dongs, x: Math.round(s.cx), z: Math.round(s.cz), r: Math.round(s.r), built: !!s.group }));
  }
}
