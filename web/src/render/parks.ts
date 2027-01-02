// Parks and green areas (공원·녹지) all over the map: data/<region>.parks.json, written offline by
// crates/kta-core/examples/park_geo.rs from OpenStreetMap (tools/world/park_osm.py), loaded after
// the first frames. The tiles hold no parks outside school grounds, so without this every
// neighbourhood park, children's park, forest trail and wooded hillside was bare asphalt.
//
// The map is cut into 250 m blocks. A block holds its ground classes (1 m raster, cut back from the
// buildings, roads and paths of the tiles), its park furniture and its park trees; the blocks
// within BUILD m of the player are built one at a time and dropped beyond DROP:
//   - the ground: dry late-November lawn, decomposed granite (마사토), leaf litter under the woods,
//     planting beds along the streets with low shrubs, rubber under the playgrounds and the outdoor
//     gyms, red brick paving, green courts; the raster is cut by marching squares (as the
//     apartment complexes' grounds, render/complexes.ts) into layers a few millimetres apart,
//     all under the footways (road_y 0.046), so nothing fights the street layer
//   - park trees on the street-tree models (render/models.ts, bare deciduous kinds in this season),
//     the woods as crossed cards (bare oaks and pines) drawn from the ground classes by one rule
//     the offline tool shares (`forestTrees`, park_geo.rs `forest_trees`)
//   - benches, park lamps, pergolas (퍼걸러), pavilions (정자), outdoor gym machines (야외 운동기구),
//     playgrounds, toilets, drinking fountains, name boards (fictional names, docs/brand-bible.md
//     3.8), low log fences and the tall net round the courts
// Furniture, fences and tree trunks become solid (Game.add_obstacles) the first time a block is
// built; they stay for good, as the complexes' fences do. No light is added (the lamp heads glow).
// Places other layers draw are left out offline: the Han's parks, school grounds, apartment
// complexes, the plazas, 청계천, 덕수궁 and the start of the forest trail by 애겸타워 (render/aqsite.ts).
import { openWells } from './world';
import { HELIPADS } from '../sim/helipads';
import * as THREE from 'three';
import { clearOverStream, offStream, overStream } from './streamclear';
import type { Game } from '../wasm/kta_wasm.js';
import { bmMaterial, lazyCanvasTexture, type BmTexId } from './bmtex';
import { sharedMat } from './grounds';
import { b64bytes, decodeGround, laidElsewhere } from './parkground';
import { snowTop } from './topsnow';
import { vegCards, vegGround } from './seasonveg';
import { Acc, noise, tileUV } from './complexes';
import { MODEL, ModelLayer, type ModelInst } from './models';

/** Ground classes (park_geo.rs). */
const G = { OUT: 0, LAWN: 1, DIRT: 2, FOREST: 3, BED: 4, RUBBER: 5, PAVE: 6, COURT: 7, PAD: 8 };
/** Items (park_geo.rs): kind, x, z, yaw, a, b (fences: kind, x0, z0, x1, z1, height). */
const I = { BENCH: 1, LAMP: 2, PERGOLA: 3, PAVILION: 4, FIT: 5, PLAY: 6, TOILET: 7, DRINK: 8, SIGN: 9, FENCE: 10, NET: 11, TABLE: 12 };

/** Fictional park names (docs/brand-bible.md 3.8) and the endings by kind of park. */
export const NAMES = [
  '솔바람', '느티마루', '들꽃향', '가온들', '새솔', '햇살마루', '물푸레', '꽃내음',
  '도래솔', '너울', '산들', '들국화', '별빛', '노을빛', '푸른마을', '두레',
  '이음', '버들잎', '은행골', '모과나무', '바람꽃', '박새', '종달새', '미리내',
];
export const ENDINGS = ['어린이공원', '소공원', '근린공원', '숲길', '숲공원'];

const BLOCK = 250;
/** Blocks are built within BUILD m of the player (nearest first) and dropped beyond DROP. */
const BUILD = 380, DROP = 520;
/** A block is built over several frames, this many ms of work a frame (at least one step). */
const STEP_MS = 1.5;

interface Block {
  bi: number;
  bj: number;
  x0: number;
  z0: number;
  g: string;
  t: string;
  o: number[];
  group: THREE.Group | null;
  forest: Float32Array | null;
  solid: boolean;
  tris: number;
}

// ------------------------------------------------------------------------------ shared rules

/** The hash park_geo.rs uses (`hash2`): integer cell coordinates to 32 bits. */
export function hash2(a: number, b: number) {
  let h = (Math.imul(a | 0, 0x9e3779b1 | 0) ^ Math.imul(b | 0, 0x85ebca77 | 0)) >>> 0;
  h = (h ^ (h >>> 15)) >>> 0;
  h = Math.imul(h, 0x2c1b3c6d) >>> 0;
  h = (h ^ (h >>> 12)) >>> 0;
  h = Math.imul(h, 0x297a2d39) >>> 0;
  h = (h ^ (h >>> 15)) >>> 0;
  return h;
}

const FS = 5;
/**
 * The woods' trees of a block (park_geo.rs `forest_trees`): one per 5 m cell of the world grid,
 * jittered, where the ground 1.5 m round is all forest floor. x, z, pine 0/1, scale.
 */
/** Clearings other layers keep in the woods (render/campus.ts: the spire's plaza, the name stones); set before the blocks are built. */
/** Squares other layers furnish after photographs (render/placebok.ts: the fountain): no park furniture there. */
const TAKEN = [{ x: 4900, z: -456.5, r: 17.5 }];
const keepOff = (o: number[]) => {
  const out: number[] = [];
  for (let k = 0; k + 5 < o.length; k += 6) if ((o[k] >= 10 || !TAKEN.some((t) => Math.hypot(o[k + 1] - t.x, o[k + 2] - t.z) < t.r)) && !laidElsewhere(o[k + 1], o[k + 2])) for (let i = 0; i < 6; i++) out.push(o[k + i]);
  return out;
};
export const forestClear: { x: number; z: number; r: number }[] = HELIPADS.filter((p) => !p.roof).map((p) => ({ x: p.x, z: p.z, r: p.r + 6 }));

export function forestTrees(bi: number, bj: number, cls: (x: number, z: number) => number): Float32Array {
  const out: number[] = [];
  const n = BLOCK / FS;
  for (let gj = 0; gj < n; gj++)
    for (let gi = 0; gi < n; gi++) {
      const wi = bi * n + gi, wj = bj * n + gj;
      const h = hash2(wi, wj);
      const jx = (h & 1023) / 1023 - 0.5, jz = ((h >>> 10) & 1023) / 1023 - 0.5;
      const x = Math.fround((wi + 0.5 + jx * 0.8) * FS), z = Math.fround((wj + 0.5 + jz * 0.8) * FS);
      if (cls(x, z) !== G.FOREST || cls(x + 1.5, z) !== G.FOREST || cls(x - 1.5, z) !== G.FOREST || cls(x, z + 1.5) !== G.FOREST || cls(x, z - 1.5) !== G.FOREST) continue;
      if (forestClear.length && forestClear.some((c) => Math.hypot(x - c.x, z - c.z) < c.r)) continue;
      out.push(x, z, ((h >>> 20) & 255) < 110 ? 1 : 0, 0.8 + ((h >>> 28) & 15) / 15 * 0.5);
    }
  return new Float32Array(out);
}

/** Collision boxes of an item: x, z, yaw, half width, half depth, height each (park_geo.rs `item_solid`). */
export function solidOf(it: ArrayLike<number>, out: number[]) {
  const [k, x, z, yaw] = [it[0], it[1], it[2], it[3]];
  const s = Math.sin(yaw), c = Math.cos(yaw);
  const box = (lx: number, lz: number, hw: number, hd: number, h: number) => out.push(x + c * lx + s * lz, z - s * lx + c * lz, yaw, hw, hd, h);
  switch (k) {
    case I.BENCH: box(0, 0, 0.8, 0.25, 0.5); break;
    case I.LAMP: box(0, 0, 0.09, 0.09, 4); break;
    case I.PERGOLA:
      for (const [u, v] of [[-2.3, -1.8], [2.3, -1.8], [2.3, 1.8], [-2.3, 1.8]]) box(u, v, 0.1, 0.1, 2.6);
      for (const v of [-1.1, 1.1]) box(0, v, 0.8, 0.25, 0.5);
      box(0, 0, 0.6, 0.35, 0.75);
      break;
    case I.PAVILION:
      box(0, 0, 2.2, 2.2, 0.45);
      for (const [u, v] of [[-1.8, -1.8], [1.8, -1.8], [1.8, 1.8], [-1.8, 1.8]]) box(u, v, 0.11, 0.11, 2.8);
      break;
    case I.FIT: box(0, 0, 0.45, 0.6, 1.7); break;
    case I.PLAY:
      box(-2.5, 0, 1.2, 1.2, 2.9);
      for (const u of [1.1, 4.9]) box(u, 2.6, 0.06, 0.45, 2.3);
      for (const [u, v] of [[2.2, -2.5], [4.0, -2.0]]) box(u, v, 0.18, 0.4, 0.75);
      break;
    case I.TOILET: box(0, 0, 2.0, 1.5, 3.0); break;
    case I.DRINK: box(0, 0, 0.22, 0.22, 0.95); break;
    case I.SIGN: box(0, 0, 0.9, 0.12, 1.6); break;
    case I.TABLE: box(0, 0, 0.9, 0.8, 0.75); break;
    case I.FENCE:
    case I.NET: {
      const [ax, az, bx, bz, h] = [it[1], it[2], it[3], it[4], it[5]];
      const len = Math.hypot(bx - ax, bz - az);
      if (len > 0.2) out.push((ax + bx) / 2, (az + bz) / 2, Math.atan2(bx - ax, bz - az), 0.05, len / 2, h);
      break;
    }
  }
}

// ------------------------------------------------------------------------------ textures

/** Park atlas tiles (8 x 8 of 128 px, the layout of render/complexes.ts so `tileUV` serves). */
const T = { PAINT: 0, TIMBER: 1, SLATS: 2, CONC: 3, TILEWALL: 4, ROOF: 5, POLE: 6, GLOBE: 7, BOARD: 8, STEEL: 9, PLAYWOOD: 10, PANEL: 11, STONE: 12, RUBBER: 13, LOG: 14, GIWA: 15, DOOR: 16 };

const rnd = (seed: number) => {
  let s = seed >>> 0 || 1;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
};

function drawAtlas(g: CanvasRenderingContext2D) {
  const S = 128;
  const at = (t: number): [number, number] => [(t % 8) * S, Math.floor(t / 8) * S];
  const grain = (x: number, y: number, base: [number, number, number], seed: number, vertical = false) => {
    noise(g, x, y, S, S, base, 24, seed, 300);
    const r = rnd(seed * 7 + 1);
    for (let k = 0; k < 60; k++) {
      g.fillStyle = `rgba(40,22,10,${0.06 + r() * 0.12})`;
      const p = r() * S;
      if (vertical) g.fillRect(x + p, y, 1 + r() * 1.5, S);
      else g.fillRect(x, y + p, S, 1 + r() * 1.5);
    }
  };
  let [x, y] = at(T.PAINT);
  // painted steel of the gym machines: light, tinted by the vertex colour, a little scuffed
  noise(g, x, y, S, S, [226, 226, 222], 18, 21, 500);
  for (let k = 0; k < 14; k++) {
    g.fillStyle = 'rgba(90,80,70,0.25)';
    g.fillRect(x + ((k * 37) % S), y + ((k * 53) % S), 3 + (k % 4), 1 + (k % 2));
  }
  [x, y] = at(T.TIMBER);
  grain(x, y, [104, 70, 44], 22, true);
  [x, y] = at(T.SLATS);
  grain(x, y, [150, 104, 64], 23);
  g.fillStyle = 'rgba(20,12,6,0.85)';
  for (let k = 0; k < 4; k++) g.fillRect(x, y + k * 32 + 28, S, 4);
  [x, y] = at(T.CONC);
  noise(g, x, y, S, S, [184, 180, 172], 40, 24);
  [x, y] = at(T.TILEWALL);
  noise(g, x, y, S, S, [214, 200, 176], 16, 25, 300);
  g.strokeStyle = 'rgba(90,80,64,0.45)';
  g.lineWidth = 1.5;
  for (let k = 0; k <= S; k += 16) {
    g.beginPath();
    g.moveTo(x, y + k);
    g.lineTo(x + S, y + k);
    g.moveTo(x + k, y);
    g.lineTo(x + k, y + S);
    g.stroke();
  }
  [x, y] = at(T.ROOF);
  noise(g, x, y, S, S, [70, 76, 80], 14, 26, 200);
  for (let k = 0; k < S; k += 16) {
    g.fillStyle = 'rgba(200,210,214,0.18)';
    g.fillRect(x + k, y, 3, S);
  }
  [x, y] = at(T.POLE);
  noise(g, x, y, S, S, [58, 62, 64], 12, 27, 200);
  [x, y] = at(T.GLOBE);
  const gr = g.createRadialGradient(x + S / 2, y + S / 2, 4, x + S / 2, y + S / 2, S / 1.6);
  gr.addColorStop(0, '#fffdf2');
  gr.addColorStop(1, '#d8d6cc');
  g.fillStyle = gr;
  g.fillRect(x, y, S, S);
  [x, y] = at(T.BOARD);
  grain(x, y, [74, 54, 38], 28);
  [x, y] = at(T.STEEL);
  const sg = g.createLinearGradient(x, 0, x + S, 0);
  sg.addColorStop(0, '#8d9396');
  sg.addColorStop(0.5, '#e4e8ea');
  sg.addColorStop(1, '#7f8488');
  g.fillStyle = sg;
  g.fillRect(x, y, S, S);
  [x, y] = at(T.PLAYWOOD);
  grain(x, y, [196, 156, 104], 29, true);
  [x, y] = at(T.PANEL);
  noise(g, x, y, S, S, [236, 236, 232], 10, 30, 160);
  g.fillStyle = 'rgba(0,0,0,0.12)';
  g.beginPath();
  g.arc(x + S / 2, y + S / 2, 26, 0, Math.PI * 2);
  g.fill();
  [x, y] = at(T.STONE);
  noise(g, x, y, S, S, [150, 146, 138], 50, 31, 2400);
  [x, y] = at(T.RUBBER);
  noise(g, x, y, S, S, [30, 30, 32], 10, 32, 200);
  [x, y] = at(T.LOG);
  grain(x, y, [140, 104, 70], 33);
  [x, y] = at(T.GIWA);
  noise(g, x, y, S, S, [58, 64, 66], 20, 34, 200);
  for (let k = 0; k < 8; k++) {
    g.fillStyle = 'rgba(0,0,0,0.35)';
    g.fillRect(x, y + k * 16 + 12, S, 4);
    for (let j = 0; j < 8; j++) {
      g.fillStyle = 'rgba(255,255,255,0.08)';
      g.fillRect(x + j * 16 + 2, y + k * 16, 6, 12);
    }
  }
  [x, y] = at(T.DOOR);
  noise(g, x, y, S, S, [120, 132, 128], 12, 35, 200);
  g.fillStyle = 'rgba(0,0,0,0.25)';
  g.fillRect(x + S / 2 - 1, y, 2, S);
  g.fillStyle = '#f2f2ee';
  g.beginPath();
  g.arc(x + 32, y + 30, 8, 0, Math.PI * 2);
  g.arc(x + 96, y + 30, 8, 0, Math.PI * 2);
  g.fill();
  g.fillRect(x + 26, y + 42, 12, 30);
  g.beginPath();
  g.moveTo(x + 96, y + 40);
  g.lineTo(x + 84, y + 74);
  g.lineTo(x + 108, y + 74);
  g.fill();
}

/** Late-November leaf litter under the woods: oak and pine needles over dark soil. */
function litterCanvas(g: CanvasRenderingContext2D) {
  noise(g, 0, 0, 256, 256, [92, 78, 62], 26, 41, 600);
  const r = rnd(42);
  for (let k = 0; k < 2600; k++) {
    const l = r();
    g.fillStyle = l < 0.55 ? `rgba(${112 + r() * 36},${82 + r() * 24},${56 + r() * 16},0.9)` : l < 0.8 ? `rgba(${84 + r() * 26},${68 + r() * 18},${50},0.85)` : `rgba(${132 + r() * 30},${112 + r() * 24},${80},0.8)`;
    g.beginPath();
    g.ellipse(r() * 256, r() * 256, 2 + r() * 4, 1 + r() * 2.2, r() * 3.2, 0, Math.PI * 2);
    g.fill();
  }
  g.strokeStyle = 'rgba(150,110,60,0.5)';
  for (let k = 0; k < 500; k++) {
    const x = r() * 256, y = r() * 256, a = r() * 6.3;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(a) * 6, y + Math.sin(a) * 6);
    g.stroke();
  }
}

/**
 * Late-November lawn: dormant zoysia (잔디) gone straw-coloured, short blades in tufts, a little
 * green left low down and bare patches where people walk (the forest trail's winter photos).
 */
export function lawnCanvas(g: CanvasRenderingContext2D) {
  noise(g, 0, 0, 256, 256, [112, 106, 84], 24, 81, 900);
  const r = rnd(82);
  for (let k = 0; k < 9; k++) {
    // worn patches of soil and greener hollows (faint: the tile is 3 m and shows from a roof)
    const worn = k < 5;
    const gr = g.createRadialGradient(0, 0, 2, 0, 0, 40);
    gr.addColorStop(0, worn ? 'rgba(128,104,74,0.14)' : 'rgba(112,124,70,0.12)');
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.save();
    g.translate(r() * 256, r() * 256);
    g.scale(1, 0.6 + r() * 0.8);
    g.fillStyle = gr;
    g.fillRect(-40, -40, 80, 80);
    g.restore();
  }
  g.lineWidth = 1;
  for (let k = 0; k < 5200; k++) {
    const x = r() * 256, y = r() * 256, a = -Math.PI / 2 + (r() - 0.5) * 1.6, l = 2 + r() * 4;
    const t = r();
    g.strokeStyle = t < 0.5 ? `rgba(${142 + r() * 26},${128 + r() * 22},${104 + r() * 18},0.7)` : t < 0.85 ? `rgba(${98 + r() * 20},${86 + r() * 16},${68},0.6)` : `rgba(${76 + r() * 24},${92 + r() * 22},${54},0.6)`;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
    g.stroke();
  }
}

/** Planting beds: dark mulched soil with fallen leaves. */
function bedCanvas(g: CanvasRenderingContext2D) {
  noise(g, 0, 0, 256, 256, [70, 52, 38], 36, 51, 1400);
  const r = rnd(52);
  for (let k = 0; k < 900; k++) {
    g.fillStyle = `rgba(${120 + r() * 60},${80 + r() * 40},${40 + r() * 20},0.75)`;
    g.beginPath();
    g.ellipse(r() * 256, r() * 256, 1.5 + r() * 3, 1 + r() * 1.6, r() * 3, 0, Math.PI * 2);
    g.fill();
  }
}

/** Shrubs (회양목, 철쭉 in late autumn): dense small leaves, dark green with rusty patches. */
function shrubCanvas(g: CanvasRenderingContext2D) {
  noise(g, 0, 0, 128, 128, [36, 58, 30], 0, 61, 0);
  const r = rnd(62);
  for (let k = 0; k < 1700; k++) {
    const rust = r() < 0.22;
    const l = 30 + r() * 60;
    g.fillStyle = rust ? `rgba(${110 + r() * 50},${50 + r() * 20},${30},0.9)` : `rgba(${l * 0.55},${l * 1.05 + 24},${l * 0.4},0.9)`;
    g.beginPath();
    g.ellipse(r() * 128, r() * 128, 1.4 + r() * 1.8, 1 + r() * 1.2, r() * 3, 0, Math.PI * 2);
    g.fill();
  }
}

/** Woods as cards: left half a bare oak (dead leaves hanging on), right half a pine (소나무). */
function forestCanvas(g: CanvasRenderingContext2D) {
  // (drawn in units of 512, on 1024 texels)
  g.setTransform(2, 0, 0, 2, 0, 0);
  g.clearRect(0, 0, 512, 512);
  const r = rnd(71);
  // bare oak: trunk, forking limbs, twigs, a few brown leaves
  const limb = (x: number, y: number, a: number, len: number, w: number, d: number) => {
    const x1 = x + Math.cos(a) * len, y1 = y - Math.sin(a) * len;
    g.strokeStyle = `rgb(${84 + d * 8},${74 + d * 6},${64 + d * 5})`;
    g.lineWidth = w;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x1, y1);
    g.stroke();
    if (w > 2) {
      // round: a shaded and a lit flank, and the bark's furrows along it
      const ox = Math.sin(a) * w, oy = Math.cos(a) * w;
      for (const [k, c] of [[0.32, 'rgba(30,26,22,0.45)'], [-0.26, 'rgba(176,164,146,0.35)']] as [number, string][]) {
        g.strokeStyle = c;
        g.lineWidth = w * 0.34;
        g.beginPath();
        g.moveTo(x + ox * k, y + oy * k);
        g.lineTo(x1 + ox * k * 0.8, y1 + oy * k * 0.8);
        g.stroke();
      }
      for (let k = 0; k < len * w * 0.05; k++) {
        const t = r(), o = (r() - 0.5) * 0.8, l = 3 + r() * 7;
        g.strokeStyle = r() < 0.7 ? 'rgba(34,28,24,0.55)' : 'rgba(150,140,124,0.4)';
        g.lineWidth = 0.6 + r() * 0.8;
        g.beginPath();
        g.moveTo(x + (x1 - x) * t + ox * o, y + (y1 - y) * t + oy * o);
        g.lineTo(x + (x1 - x) * t + ox * o + Math.cos(a) * l, y + (y1 - y) * t + oy * o - Math.sin(a) * l);
        g.stroke();
      }
    }
    if (d >= 6 || w < 0.6) {
      if (r() < 0.5) {
        g.fillStyle = `rgba(${140 + r() * 40},${92 + r() * 30},${48},0.9)`;
        g.fillRect(x1 - 1.5, y1 - 1.5, 3, 3);
      }
      return;
    }
    const n = d < 2 ? 2 : 2 + (r() < 0.4 ? 1 : 0);
    for (let k = 0; k < n; k++) limb(x1, y1, a + (r() - 0.5) * 1.3 + (k - (n - 1) / 2) * 0.5, len * (0.62 + r() * 0.2), w * 0.66, d + 1);
  };
  limb(128, 512, Math.PI / 2, 150, 14, 0);
  limb(128, 400, Math.PI / 2 + 0.6, 90, 7, 2);
  limb(128, 380, Math.PI / 2 - 0.55, 90, 7, 2);
  // pine: a leaning red-brown trunk, branches, dark clumped needle masses in the upper part
  const tx = 384;
  g.strokeStyle = '#7a4a30';
  g.lineWidth = 11;
  g.beginPath();
  g.moveTo(tx, 512);
  g.quadraticCurveTo(tx - 20, 330, tx + 10, 120);
  g.stroke();
  for (const [o, c] of [[3.4, 'rgba(38,20,12,0.5)'], [-2.8, 'rgba(206,142,98,0.4)']] as [number, string][]) {
    g.strokeStyle = c;
    g.lineWidth = 3.6;
    g.beginPath();
    g.moveTo(tx + o, 512);
    g.quadraticCurveTo(tx - 20 + o, 330, tx + 10 + o, 120);
    g.stroke();
  }
  // the plates of old pine bark, greyer and coarser towards the foot
  for (let k = 0; k < 240; k++) {
    const t = r(), cx = tx * (1 - t) * (1 - t) + 2 * t * (1 - t) * (tx - 20) + t * t * (tx + 10);
    const yy = 512 * (1 - t) * (1 - t) + 2 * t * (1 - t) * 330 + t * t * 120;
    g.fillStyle = r() < 0.6 ? 'rgba(44,26,18,0.55)' : `rgba(${150 - 30 * (1 - t)},${100},${76},0.45)`;
    g.fillRect(cx + (r() - 0.5) * 9, yy, 1 + r() * 2, 2 + r() * 5);
  }
  for (let k = 0; k < 14; k++) {
    const cy = 90 + r() * 230, cx = tx + (r() - 0.5) * (60 + (cy - 90) * 0.55);
    g.strokeStyle = '#5e3a26';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(tx + (cy - 120) * -0.05, cy + 20);
    g.lineTo(cx, cy);
    g.stroke();
    for (let j = 0; j < 70; j++) {
      const l = 24 + r() * 40;
      g.fillStyle = `rgba(${l * 0.6},${l * 1.05 + 16},${l * 0.55},0.95)`;
      g.beginPath();
      g.ellipse(cx + (r() - 0.5) * 52, cy + (r() - 0.5) * 22, 4 + r() * 6, 2 + r() * 3, (r() - 0.5) * 0.6, 0, Math.PI * 2);
      g.fill();
    }
  }
}

/** Chain-link of the court fences (white wires on clear, tinted green by the material). */
function netCanvas(g: CanvasRenderingContext2D) {
  g.clearRect(0, 0, 128, 128);
  g.strokeStyle = '#fff';
  g.lineWidth = 2;
  for (let k = -128; k < 256; k += 16) {
    g.beginPath();
    g.moveTo(k, 0);
    g.lineTo(k + 128, 128);
    g.moveTo(k + 128, 0);
    g.lineTo(k, 128);
    g.stroke();
  }
  g.fillRect(0, 0, 128, 5);
}

const off = (k: number) => ({ polygonOffset: true, polygonOffsetFactor: -k, polygonOffsetUnits: -k });
const repeat = (t: THREE.Texture) => ((t.wrapS = t.wrapT = THREE.RepeatWrapping), t);

const grass = (m: THREE.MeshStandardMaterial, toGreen: number, toStraw: number) => (vegGround(m, toGreen, toStraw), openWells(m));

/** The woods' cards on the season (render/seasonveg.ts): left half an oak, right half a pine. */
function forestMat() {
  const m = new THREE.MeshStandardMaterial({ map: lazyCanvasTexture(1024, 1024, forestCanvas), alphaTest: 0.5, roughness: 0.9 });
  vegCards(m, { cells: [2, 1], grid: [50, 75], lod: 4, kinds: [8, 5], snow: 0.45 });
  return m;
}

const DRAW = [G.FOREST, G.LAWN, G.BED, G.DIRT, G.PAVE, G.COURT, G.PAD, G.RUBBER];
function groundMats(): Record<number, THREE.Material> {
  const bm = (k: string, id: BmTexId, tint: number) => sharedMat(`park.${k}`, () => openWells(bmMaterial(id, 1, 1, tint, off(3))));
  return {
    // zoysia lawns are straw-coloured from November (the site photos of the forest trail in winter)
    // (greened in the growing season, render/seasonveg.ts; snow lies on all three)
    [G.LAWN]: sharedMat('park.lawn', () => grass(new THREE.MeshStandardMaterial({ map: repeat(lazyCanvasTexture(256, 256, lawnCanvas)), roughness: 1, ...off(3) }), 0.8, 0.2)),
    [G.DIRT]: bm('dirt', 'baseball_playground', 0xe8dcc8),
    [G.FOREST]: sharedMat('park.litter', () => grass(new THREE.MeshStandardMaterial({ map: repeat(lazyCanvasTexture(256, 256, litterCanvas)), roughness: 1, ...off(3) }), 0.25, 0)),
    [G.BED]: sharedMat('park.bed', () => grass(new THREE.MeshStandardMaterial({ map: repeat(lazyCanvasTexture(256, 256, bedCanvas)), roughness: 1, ...off(3) }), 0, 0)),
    [G.RUBBER]: bm('rubber', 'rubber_tiles', 0x7aa08c),
    // red brick paving of the park plazas (적벽돌)
    [G.PAVE]: bm('pave', 'patterned_concrete_pavers', 0xc89480),
    [G.COURT]: bm('court', 'painted_concrete', 0x5a8a70),
    [G.PAD]: bm('pad', 'rubberized_track', 0x8a7068),
  };
}
/** Metres per texture repeat on the ground, by class. */
const TILE: Record<number, number> = { [G.LAWN]: 3, [G.DIRT]: 4, [G.FOREST]: 3, [G.BED]: 2, [G.RUBBER]: 2, [G.PAVE]: 2, [G.COURT]: 4, [G.PAD]: 3 };

let pm: ReturnType<typeof makeMats> | null = null;
function makeMats() {
  const atlas = lazyCanvasTexture(1024, 1024, drawAtlas);
  return {
    obj: snowTop(new THREE.MeshStandardMaterial({ map: atlas, vertexColors: true, roughness: 0.8 })),
    glow: new THREE.MeshStandardMaterial({ map: atlas, color: 0xffffff, emissive: 0xfff2d0, emissiveIntensity: 0.45, roughness: 0.4 }),
    cards: [cardGeo(false), cardGeo(true)],
    net: new THREE.MeshStandardMaterial({ map: repeat(lazyCanvasTexture(128, 128, netCanvas)), color: 0x4a7a54, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.6, metalness: 0.3 }),
    shrub: new THREE.MeshStandardMaterial({ map: repeat(lazyCanvasTexture(128, 128, shrubCanvas)), roughness: 0.95 }),
    forest: forestMat(),
    ground: groundMats(),
  };
}
const mats = () => (pm ??= makeMats());

const boardTex = new Map<string, THREE.MeshStandardMaterial>();
/** The name board's face: a dark wooden board, a yellow border, the name in white (the photos). */
function boardMat(name: number, ending: number) {
  const key = `${name}:${ending}`;
  let m = boardTex.get(key);
  if (m) return m;
  const text = NAMES[name % NAMES.length], end = ENDINGS[ending % ENDINGS.length];
  m = new THREE.MeshStandardMaterial({
    map: lazyCanvasTexture(512, 176, (g) => {
      g.fillStyle = '#3e2e22';
      g.fillRect(0, 0, 512, 176);
      g.strokeStyle = '#e8c23a';
      g.lineWidth = 10;
      g.strokeRect(12, 12, 488, 152);
      g.fillStyle = '#f4f1e8';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = `bold ${text.length > 4 ? 46 : 54}px sans-serif`;
      g.fillText(text, 256, 66);
      g.font = 'bold 40px sans-serif';
      g.fillText(end, 256, 124);
    }),
    roughness: 0.7,
    ...off(2),
  });
  boardTex.set(key, m);
  return m;
}

// ------------------------------------------------------------------------------ geometry

const shrubGeo = (() => {
  let g: THREE.BufferGeometry | null = null;
  return () => {
    if (g) return g;
    const s = new THREE.SphereGeometry(0.5, 7, 4, 0, Math.PI * 2, 0, Math.PI / 2);
    s.scale(1, 1.1, 1);
    const uv = s.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 3, uv.getY(i) * 1.5);
    return (g = s);
  };
})();

/** Two crossed upright quads, 1 m wide, 1 m tall, the uvs on one half of the forest atlas; each
 *  twice, facing either way, all lit from above (a two-sided material turns the normal of the far
 *  side down: half of the woods stood black, the other half burnt out). */
function cardGeo(pine: boolean) {
  const u0 = pine ? 0.5 : 0, u1 = pine ? 1 : 0.5;
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let k = 0; k < 2; k++) {
    const a = k * Math.PI / 2 + 0.3, c = Math.cos(a) * 0.5, s = Math.sin(a) * 0.5, o = pos.length / 3;
    pos.push(-c, 0, -s, c, 0, s, c, 1, s, -c, 1, -s);
    uv.push(u0, 0, u1, 0, u1, 1, u0, 1);
    idx.push(o, o + 1, o + 2, o, o + 2, o + 3, o, o + 2, o + 1, o, o + 3, o + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(Array.from({ length: 8 }, () => [0, 1, 0]).flat(), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

/**
 * The ground mesh of a block from its 1 m raster, on the grid of cell centres: rectangles where all
 * four corners agree, marching squares along the borders (render/complexes.ts `ground`, one layer
 * per class, each covering its own class and every higher one, a few mm apart).
 */
export interface GroundOpt { w: number; cell: number; draw: number[]; tile: Record<number, number>; mats: Record<number, THREE.Material> }

export function groundMesh(cls: Uint8Array, x0: number, z0: number, opt?: GroundOpt) {
  const { w, cell, draw: DR, tile: TL, mats: M } = opt ?? { w: BLOCK, cell: 1, draw: DRAW, tile: TILE, mats: mats().ground };
  const h = w;
  const rank = new Int8Array(16).fill(-1);
  DR.forEach((c, k) => (rank[c] = k));
  const R = (i: number, j: number) => rank[cls[j * w + i]];
  const W = w - 1, H = h - 1;
  const full = new Uint8Array(W * H);
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      const a = R(i, j), b = R(i + 1, j), c = R(i + 1, j + 1), d = R(i, j + 1);
      full[j * W + i] = a === b && b === c && c === d ? a + 1 : a < 0 && b < 0 && c < 0 && d < 0 ? 0 : 255;
    }
  const tris: number[][] = DR.map(() => []);
  const X = (i: number) => x0 + (i + 0.5) * cell, Z = (j: number) => z0 + (j + 0.5) * cell;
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
          const key = (i * 4096 + e) * 16 + v;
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
        for (let q = 2; q < poly.length / 2; q++) t.push(poly[0], poly[1], poly[q * 2], poly[q * 2 + 1], poly[q * 2 - 2], poly[q * 2 - 1]);
      }
    }
  const nv = tris.reduce((t, a) => t + a.length / 2, 0);
  const pos = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), nrm = new Float32Array(nv * 3);
  const geo = new THREE.BufferGeometry();
  let v = 0;
  const mlist: THREE.Material[] = [];
  DR.forEach((c, k) => {
    // all under the footways (0.046) and over the ground plane
    const tl = TL[c], y = 0.012 + 0.0042 * k, t = tris[k], start = v;
    for (let q = 0; q < t.length; q += 2, v++) {
      pos[v * 3] = t[q];
      pos[v * 3 + 1] = y;
      pos[v * 3 + 2] = t[q + 1];
      nrm[v * 3 + 1] = 1;
      uv[v * 2] = t[q] / tl;
      uv[v * 2 + 1] = -t[q + 1] / tl;
    }
    if (v > start) geo.addGroup(start, v - start, mlist.length), mlist.push(M[c]);
  });
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.computeBoundingSphere();
  const mesh = new THREE.Mesh(geo, mlist);
  mesh.receiveShadow = true;
  mesh.matrixAutoUpdate = false;
  mesh.updateMatrix();
  return mesh;
}

// ------------------------------------------------------------------------------ furniture

const FIT_COL = [0xe2b42a, 0x3f8a52, 0x2f62a2, 0xc8c8c4];

function furnish(o: number[], acc: { obj: Acc; glow: Acc; net: Acc; boards: Map<THREE.Material, Acc> }) {
  const { obj, glow, net } = acc;
  for (let k = 0; k + 5 < o.length; k += 6) {
    const kind = o[k], x = o[k + 1], z = o[k + 2], yaw = o[k + 3], a = o[k + 4], b = o[k + 5];
    const s_ = Math.sin(yaw), c_ = Math.cos(yaw);
    const L = (u: number, v: number): [number, number] => [x + c_ * u + s_ * v, z - s_ * u + c_ * v];
    const bench = (bx: number, bz: number, by: number) => {
      // wooden slats on cast-iron ends, the back on the local -z side
      obj.color(0xffffff).box(bx, by + 0.42, bz, yaw, 1.6, 0.07, 0.44, T.SLATS);
      obj.box(bx - s_ * 0.21, by + 0.5, bz - c_ * 0.21, yaw, 1.6, 0.42, 0.05, T.SLATS);
      for (const u of [-0.68, 0.68]) obj.color(0x2a2c2e).box(bx + c_ * u, by, bz - s_ * u, yaw, 0.07, 0.42, 0.46, T.POLE);
    };
    switch (kind) {
      case I.BENCH:
        bench(x, z, 0);
        break;
      case I.TABLE: {
        obj.color(0xffffff).box(x, 0.72, z, yaw, 1.8, 0.06, 0.8, T.SLATS);
        for (const v of [-0.62, 0.62]) {
          const [px, pz] = L(0, v);
          obj.box(px, 0.42, pz, yaw, 1.8, 0.05, 0.3, T.SLATS);
        }
        for (const u of [-0.75, 0.75]) {
          const [px, pz] = L(u, 0);
          obj.color(0x2a2c2e).box(px, 0, pz, yaw, 0.08, 0.72, 1.5, T.POLE);
        }
        break;
      }
      case I.LAMP: {
        // park lamp (공원등): a dark pole, a short arm, a round glowing head
        obj.color(0xffffff).cyl(x, 0, z, 0.075, 3.6, T.POLE, 8);
        obj.cyl(x, 0, z, 0.13, 0.5, T.POLE, 8);
        obj.box(x, 3.6, z, 0, 0.36, 0.08, 0.36, T.POLE);
        glow.color(0xffffff).cyl(x, 3.68, z, 0.2, 0.36, T.GLOBE, 10);
        obj.box(x, 4.04, z, 0, 0.46, 0.06, 0.46, T.POLE);
        break;
      }
      case I.PERGOLA: {
        // 퍼걸러: four stained posts, beams on the long sides, slats across, two benches and a table
        for (const [u, v] of [[-2.3, -1.8], [2.3, -1.8], [2.3, 1.8], [-2.3, 1.8]]) {
          const [px, pz] = L(u, v);
          obj.color(0xffffff).box(px, 0, pz, yaw, 0.2, 2.6, 0.2, T.TIMBER);
          obj.color(0xb8b4ac).box(px, 0, pz, yaw, 0.32, 0.25, 0.32, T.CONC);
        }
        for (const v of [-1.8, 1.8]) {
          const [px, pz] = L(0, v);
          obj.color(0xffffff).box(px, 2.5, pz, yaw, 5.4, 0.24, 0.14, T.TIMBER);
        }
        for (let u = -2.6; u <= 2.61; u += 0.4) {
          const [px, pz] = L(u, 0);
          obj.box(px, 2.74, pz, yaw, 0.08, 0.14, 4.4, T.TIMBER);
        }
        for (const v of [-1.1, 1.1]) {
          const [px, pz] = L(0, v);
          const sv = v < 0 ? 0 : Math.PI;
          // benches face the table in the middle
          const by = yaw + sv;
          const sb = Math.sin(by), cb = Math.cos(by);
          obj.color(0xffffff).box(px, 0.42, pz, by, 1.6, 0.07, 0.44, T.SLATS);
          obj.box(px - sb * 0.21, 0.5, pz - cb * 0.21, by, 1.6, 0.42, 0.05, T.SLATS);
          for (const u of [-0.68, 0.68]) obj.color(0x2a2c2e).box(px + cb * u, 0, pz - sb * u, by, 0.07, 0.42, 0.46, T.POLE);
        }
        obj.color(0xffffff).box(x, 0.72, z, yaw, 1.2, 0.06, 0.7, T.SLATS);
        obj.color(0x2a2c2e).box(x, 0, z, yaw, 0.12, 0.72, 0.5, T.POLE);
        break;
      }
      case I.PAVILION: {
        // 정자: raised wooden floor, four posts, a hipped tile roof
        obj.color(0xffffff).box(x, 0, z, yaw, 4.4, 0.45, 4.4, T.TIMBER);
        for (const [u, v] of [[-1.8, -1.8], [1.8, -1.8], [1.8, 1.8], [-1.8, 1.8]]) {
          const [px, pz] = L(u, v);
          obj.box(px, 0.45, pz, yaw, 0.22, 2.35, 0.22, T.TIMBER);
        }
        obj.box(x, 2.75, z, yaw, 4.2, 0.18, 4.2, T.TIMBER);
        const e = 2.8, y0 = 2.9, y1 = 4.1;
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
      case I.FIT: {
        // 야외 운동기구: a grey post, the working parts in one of four colours (the photos)
        const col = FIT_COL[Math.round(a) % 4], kind2 = Math.round(a) % 6;
        obj.color(0xb4b8bc).box(x, 0, z, yaw, 0.14, 1.65, 0.14, T.PAINT);
        obj.color(0x9a9c9e).box(x, 0, z, yaw, 0.36, 0.08, 0.36, T.PAINT);
        obj.color(0x3a3c3e).box(x, 1.45, z, yaw, 0.2, 0.2, 0.06, T.PANEL);
        if (kind2 === 0) {
          // air walker: two swinging legs with foot plates
          obj.color(col).box(x, 1.35, z, yaw, 0.9, 0.08, 0.08, T.PAINT);
          for (const u of [-0.32, 0.32]) {
            const [px, pz] = L(u, 0.1);
            obj.color(col).box(px, 0.3, pz, yaw, 0.06, 1.05, 0.06, T.PAINT);
            obj.color(0x2a2a2a).box(px, 0.28, pz + 0.02, yaw, 0.2, 0.04, 0.32, T.RUBBER);
          }
        } else if (kind2 === 1) {
          // waist twister: a round turntable before the post, handles
          const [px, pz] = L(0, 0.55);
          obj.color(col).cyl(px, 0.12, pz, 0.32, 0.06, T.PAINT, 12);
          obj.color(col).box(x, 1.05, z, yaw, 0.7, 0.05, 0.05, T.PAINT);
        } else if (kind2 === 2) {
          // shoulder wheels: two discs high on each side
          for (const u of [-0.32, 0.32]) {
            const [px, pz] = L(u, 0);
            obj.color(col).box(px, 1.0, pz, yaw, 0.04, 0.6, 0.6, T.STEEL);
          }
        } else if (kind2 === 3) {
          // sit-up bench: a sloping board
          const [p0x, p0z] = L(0, 0.1), [p1x, p1z] = L(0, 1.3);
          const w = 0.22, nx = c_ * w, nz = -s_ * w;
          obj.color(col).quad([p0x - nx, 0.7, p0z - nz], [p0x + nx, 0.7, p0z + nz], [p1x + nx, 0.3, p1z + nz], [p1x - nx, 0.3, p1z - nz], tileUV(T.PAINT));
          obj.quad([p1x - nx, 0.3, p1z - nz], [p1x + nx, 0.3, p1z + nz], [p0x + nx, 0.7, p0z + nz], [p0x - nx, 0.7, p0z - nz], tileUV(T.PAINT));
        } else if (kind2 === 4) {
          // back stretcher: an arch of bars
          for (let q = 0; q < 5; q++) {
            const t = q / 4, [px, pz] = L(0, 0.2 + t * 0.6);
            obj.color(col).box(px, 0.9 + Math.sin(t * Math.PI) * 0.3, pz, yaw, 0.5, 0.05, 0.12, T.PAINT);
          }
        } else {
          // rider: a seat and two handles on arms
          const [px, pz] = L(0, 0.5);
          obj.color(col).box(px, 0.5, pz, yaw, 0.4, 0.06, 0.34, T.PAINT);
          obj.color(col).box(px, 0, pz, yaw, 0.08, 0.5, 0.08, T.PAINT);
          for (const u of [-0.3, 0.3]) {
            const [hx, hz] = L(u, 0.2);
            obj.color(col).box(hx, 0.8, hz, yaw, 0.05, 0.5, 0.05, T.PAINT);
          }
        }
        break;
      }
      case I.PLAY: {
        // wooden play tower with a pitched roof, a slide, swings, two spring riders
        const cols = [0xd8502c, 0x2a74c0, 0xe8b820, 0x3a9a52, 0x6ab0c8];
        const ci = Math.abs(Math.round(x * 3 + z)) % cols.length;
        const [tx, tz] = L(-2.5, 0);
        for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
          const [px, pz] = L(-2.5 + u * 1.05, v * 1.05);
          obj.color(0xffffff).box(px, 0, pz, yaw, 0.14, 2.7, 0.14, T.PLAYWOOD);
        }
        obj.color(0xffffff).box(tx, 1.38, tz, yaw, 2.3, 0.1, 2.3, T.PLAYWOOD);
        for (const v of [-1.1, 1.1]) {
          const [px, pz] = L(-2.5, v);
          obj.color(cols[(ci + 1) % cols.length]).box(px, 1.48, pz, yaw, 2.2, 0.6, 0.05, T.PANEL);
        }
        {
          // the roof: two slopes and their gables
          const C = (u: number, v: number, y: number) => {
            const [px, pz] = L(-2.5 + u, v);
            return [px, y, pz];
          };
          const g = tileUV(T.PANEL);
          obj.color(cols[ci]);
          obj.quad(C(-1.3, -1.3, 2.7), C(1.3, -1.3, 2.7), C(1.3, 0, 3.5), C(-1.3, 0, 3.5), g);
          obj.quad(C(1.3, 1.3, 2.7), C(-1.3, 1.3, 2.7), C(-1.3, 0, 3.5), C(1.3, 0, 3.5), g);
          obj.quad(C(-1.3, 0, 3.5), C(1.3, 0, 3.5), C(1.3, -1.3, 2.7), C(-1.3, -1.3, 2.7), g);
          obj.quad(C(1.3, 0, 3.5), C(-1.3, 0, 3.5), C(-1.3, 1.3, 2.7), C(1.3, 1.3, 2.7), g);
        }
        {
          const [s0x, s0z] = L(-2.5, 1.2), [s1x, s1z] = L(-2.5, 4.4);
          const w = 0.5, nx = c_ * w, nz = -s_ * w;
          const sc = cols[(ci + 2) % cols.length];
          obj.color(sc).quad([s0x - nx, 1.42, s0z - nz], [s0x + nx, 1.42, s0z + nz], [s1x + nx, 0.25, s1z + nz], [s1x - nx, 0.25, s1z - nz], tileUV(T.PANEL));
          obj.quad([s1x - nx, 0.25, s1z - nz], [s1x + nx, 0.25, s1z + nz], [s0x + nx, 1.42, s0z + nz], [s0x - nx, 1.42, s0z - nz], tileUV(T.PANEL));
          for (const sd of [-1, 1]) {
            const ex = nx * sd * 1.05, ez = nz * sd * 1.05;
            obj.quad([s0x + ex, 1.42, s0z + ez], [s1x + ex, 0.25, s1z + ez], [s1x + ex, 0.45, s1z + ez], [s0x + ex, 1.62, s0z + ez], tileUV(T.PANEL));
          }
        }
        const sw = (u: number, v: number) => L(3.0 + u, 2.6 + v);
        for (const u of [-1.9, 1.9]) {
          const [px, pz] = sw(u, 0);
          obj.color(0x3c5a6c).box(px, 0, pz, yaw, 0.1, 2.3, 0.9, T.PAINT);
        }
        {
          const [bx, bz] = sw(0, 0);
          obj.color(0x3c5a6c).box(bx, 2.22, bz, yaw, 3.9, 0.1, 0.1, T.PAINT);
          for (const u of [-0.9, 0.9]) {
            const [px, pz] = sw(u, 0);
            obj.color(0x9a9ea2).box(px - c_ * 0.2, 0.55, pz + s_ * 0.2, yaw, 0.02, 1.67, 0.02, T.STEEL);
            obj.color(0x9a9ea2).box(px + c_ * 0.2, 0.55, pz - s_ * 0.2, yaw, 0.02, 1.67, 0.02, T.STEEL);
            obj.color(0xffffff).box(px, 0.48, pz, yaw, 0.5, 0.06, 0.22, T.RUBBER);
          }
        }
        for (const [u, v] of [[2.2, -2.5], [4.0, -2.0]]) {
          const [px, pz] = L(u, v);
          obj.color(0x8a3a2c).cyl(px, 0, pz, 0.08, 0.35, T.PAINT, 6);
          obj.color(cols[(ci + 3) % cols.length]).box(px, 0.35, pz, yaw, 0.3, 0.45, 0.75, T.PANEL);
        }
        break;
      }
      case I.TOILET: {
        // 공중화장실: a tiled block on a concrete plinth, a flat roof with an overhang, two doors
        obj.color(0xb0aca4).box(x, 0, z, yaw, 4.1, 0.2, 3.1, T.CONC);
        obj.color(0xffffff).box(x, 0.2, z, yaw, 4.0, 2.6, 3.0, T.TILEWALL, T.CONC);
        obj.color(0xffffff).box(x, 2.8, z, yaw, 4.6, 0.25, 3.6, T.ROOF);
        const [dx, dz] = L(0, 1.52);
        obj.color(0xffffff).box(dx, 0.2, dz, yaw, 2.2, 2.1, 0.04, T.DOOR);
        break;
      }
      case I.DRINK: {
        // 음수대: a stainless column with a basin on top
        obj.color(0xffffff).cyl(x, 0, z, 0.15, 0.82, T.STEEL, 10);
        obj.cyl(x, 0.82, z, 0.24, 0.1, T.STEEL, 12);
        obj.color(0x9a9ea2).box(x, 0, z, 0, 0.44, 0.06, 0.44, T.CONC);
        break;
      }
      case I.SIGN: {
        // name board on two posts, its face to the street (local -z)
        for (const u of [-0.8, 0.8]) {
          const [px, pz] = L(u, 0);
          obj.color(0xffffff).box(px, 0, pz, yaw, 0.12, 1.6, 0.12, T.TIMBER);
        }
        obj.color(0xffffff).box(x, 0.86, z, yaw, 1.8, 0.66, 0.08, T.BOARD);
        const m = boardMat(Math.round(a), Math.round(b));
        let ac = acc.boards.get(m);
        if (!ac) acc.boards.set(m, (ac = new Acc()));
        // both faces carry the name
        for (const sd of [-1, 1]) {
          // (wound to face outwards: local +x to the right of a viewer on that side)
          const fx = s_ * 0.045 * sd, fz = c_ * 0.045 * sd, rx = c_ * 0.86 * sd, rz = -s_ * 0.86 * sd;
          const cx = x + fx, cz = z + fz;
          ac.quad([cx - rx, 0.9, cz - rz], [cx + rx, 0.9, cz + rz], [cx + rx, 1.48, cz + rz], [cx - rx, 1.48, cz - rz], [0, 0, 1, 1]);
        }
        break;
      }
      case I.FENCE: {
        // low log fence (통나무 울타리): posts every 2 m, two rails
        const [ax, az, bx, bz, hh] = [x, z, yaw, a, b];
        const len = Math.hypot(bx - ax, bz - az);
        if (len < 0.3) break;
        const ux = (bx - ax) / len, uz = (bz - az) / len, fy = Math.atan2(ux, uz);
        const n = Math.max(1, Math.round(len / 2));
        for (let q = 0; q <= n; q++) {
          const t = (q / n) * len;
          obj.color(0xffffff).cyl(ax + ux * t, 0, az + uz * t, 0.06, hh, T.LOG, 6);
        }
        for (const ry of [hh * 0.45, hh * 0.85]) obj.color(0xffffff).box((ax + bx) / 2, ry, (az + bz) / 2, fy, 0.08, 0.08, len, T.LOG);
        break;
      }
      case I.NET: {
        // the courts' tall chain-link on posts
        const [ax, az, bx, bz, hh] = [x, z, yaw, a, b];
        const len = Math.hypot(bx - ax, bz - az);
        if (len < 0.3) break;
        net.quad([ax, 0, az], [bx, 0, bz], [bx, hh, bz], [ax, hh, az], [0, 0, len / 1.2, hh / 1.2]);
        const ux = (bx - ax) / len, uz = (bz - az) / len;
        const n = Math.max(1, Math.round(len / 2.5));
        for (let q = 0; q <= n; q++) {
          const t = (q / n) * len;
          obj.color(0x3e5a46).cyl(ax + ux * t, 0, az + uz * t, 0.04, hh + 0.05, T.PAINT, 6);
        }
        break;
      }
    }
  }
}

// ------------------------------------------------------------------------------ the layer

/** The woods' cards of a list (x, z, scale each): 0 bare oaks, 1 pines. */
export function woods(l: number[], pine: number) {
  const M = mats(), n = l.length / 3;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), s = new THREE.Vector3();
  const im = new THREE.InstancedMesh(M.cards[pine], M.forest, n);
  for (let k = 0; k < n; k++) {
    const sc = l[k * 3 + 2], w = pine ? 6.5 : 7.5, h = pine ? 10.5 : 11;
    q.setFromAxisAngle(up, ((l[k * 3] * 7.3 + l[k * 3 + 1] * 3.1) % 6.283));
    im.setMatrixAt(k, m4.compose(p.set(l[k * 3], 0, l[k * 3 + 1]), q, s.set(w * sc, h * sc, w * sc)));
  }
  im.matrixAutoUpdate = false;
  im.receiveShadow = true;
  im.computeBoundingSphere();
  return im;
}

/** The parks' ground materials by class, for the other ground layers (render/plains.ts). */
export const parkGround = () => mats().ground;

export interface ParkDeps {
  game: Game;
  scene: THREE.Scene;
  models: ModelLayer;
  /** Compiles an object's programs for every light combination before it is shown (main.ts
   *  lms.onModel); a block waits for it, so a new material never compiles in the middle of a frame. */
  compile?: (o: THREE.Object3D) => Promise<unknown>;
}

/** The tiles the game loaded (?tiles=N&tc=ix,iz keeps a few, main.ts loadRegion). */
export function tileFilter(): (ix: number, iz: number) => boolean {
  const p = new URLSearchParams(location.search);
  const tr = p.get('tiles');
  if (tr === null) return () => true;
  const [tx, tz] = (p.get('tc') ?? '0,0').split(',').map(Number);
  return (ix, iz) => Math.max(Math.abs(ix - tx), Math.abs(iz - tz)) <= Number(tr);
}

export class Parks {
  blocks: Block[] = [];
  private wait = 0;
  private t = 0;
  built = 0;
  lastMs = 0;
  maxMs = 0;
  solids = 0;
  private forest: THREE.InstancedMesh[] = [];
  private forestDirty = false;
  private shrubs = new Map<Block, THREE.InstancedMesh>();

  constructor(private d: ParkDeps) {}

  static async load(region: string, d: ParkDeps): Promise<Parks | null> {
    const r = await fetch(`data/${region}.parks.json`).catch(() => null);
    if (!r || !r.ok) return null;
    const doc = (await r.json()) as { v: number; blocks: { b: [number, number]; g: string; t: string; o: number[] }[] };
    const p = new Parks(d);
    const ok = tileFilter();
    for (const b of doc.blocks) {
      const [bi, bj] = b.b;
      if (!ok(Math.floor((bi * BLOCK) / 1000), Math.floor((bj * BLOCK) / 1000))) continue;
      p.blocks.push({ bi, bj, x0: bi * BLOCK, z0: bj * BLOCK, g: b.g, t: b.t, o: keepOff(b.o), group: null, forest: null, solid: false, tris: 0 });
    }
    return p;
  }

  /** Distance from (x, z) to a block's square. */
  private dist(b: Block, x: number, z: number) {
    const dx = Math.max(b.x0 - x, 0, x - b.x0 - BLOCK), dz = Math.max(b.z0 - z, 0, z - b.z0 - BLOCK);
    return Math.hypot(dx, dz);
  }

  update(dt: number, px: number, pz: number) {
    this.t += dt;
    if (this.job) {
      // a block is built a step at a time, within STEP_MS a frame (at least one step)
      const t0 = performance.now();
      do {
        if (this.job.next().done) {
          this.job = null;
          break;
        }
      } while (performance.now() - t0 < STEP_MS);
      this.lastMs += performance.now() - t0;
      return;
    }
    if (this.t >= this.wait) {
      this.wait = this.t + 0.4;
      for (const b of this.blocks) if (b.group && this.dist(b, px, pz) > DROP) this.drop(b);
      let best: Block | null = null, bd = BUILD;
      for (const b of this.blocks) {
        if (b.group) continue;
        const dd = this.dist(b, px, pz);
        if (dd < bd) (bd = dd), (best = b);
      }
      if (best) {
        this.lastMs = 0;
        this.job = this.steps(best);
        return;
      }
    }
    if (this.forestDirty) this.rebuildForest();
  }

  private drop(b: Block) {
    if (!b.group) return;
    this.d.scene.remove(b.group);
    // (the shrubs' geometry is shared by every block: only their instance buffers go)
    b.group.traverse((o) => ((o as THREE.InstancedMesh).isInstancedMesh ? (o as THREE.InstancedMesh).dispose() : (o as THREE.Mesh).geometry?.dispose()));
    b.group = null;
    b.forest = null;
    this.shrubs.delete(b);
    this.d.models.remove(`park${b.bi},${b.bj}`);
    this.forestDirty = true;
  }

  /** The block being built, a step at a time (update). */
  private job: Generator<void, void> | null = null;

  /** Build one block at once (tests). */
  build(b: Block) {
    this.lastMs = 0;
    const t0 = performance.now();
    for (const _ of this.steps(b));
    this.lastMs = performance.now() - t0;
  }

  /** Build one block: ground, shrubs, furniture, park trees, the woods' cards, its solids; yields between the parts. */
  private *steps(b: Block): Generator<void, void> {
    const M = mats();
    const cls = decodeGround(b.g);
    if (b.bi === 17 && b.bj < 0 && b.bj > -3) for (let i = 0; i < cls.length; i++) if (cls[i] && laidElsewhere(b.x0 + (i % BLOCK) + 0.5, b.z0 + Math.floor(i / BLOCK) + 0.5)) cls[i] = G.OUT;
    yield;
    // (the streams' channels are open: nothing of the park lies or stands over them)
    const wet = yield* clearOverStream(this.d.game, cls, BLOCK, 1, b.x0, b.z0);
    const items = wet ? offStream(this.d.game, b.o, 6, 1) : b.o;
    const at = (x: number, z: number) => {
      const i = Math.floor(x - b.x0), j = Math.floor(z - b.z0);
      return i < 0 || j < 0 || i >= BLOCK || j >= BLOCK ? G.OUT : cls[j * BLOCK + i];
    };
    const group = new THREE.Group();
    group.name = `park${b.bi},${b.bj}`;
    group.matrixAutoUpdate = false;
    group.add(groundMesh(cls, b.x0, b.z0));
    yield;

    // shrubs on the planting beds: a jittered 1.3 m grid
    const sh: number[] = [];
    for (let j = 0; j < BLOCK / 1.3; j++) {
      if (j % 48 === 47) yield;
      for (let i = 0; i < BLOCK / 1.3; i++) {
        const h = hash2(b.bi * 1000 + i, b.bj * 1000 + j);
        const x = b.x0 + (i + 0.5 + ((h & 255) / 255 - 0.5) * 0.6) * 1.3, z = b.z0 + (j + 0.5 + (((h >>> 8) & 255) / 255 - 0.5) * 0.6) * 1.3;
        if (at(x, z) !== G.BED || at(x + 0.6, z) !== G.BED || at(x - 0.6, z) !== G.BED || at(x, z + 0.6) !== G.BED || at(x, z - 0.6) !== G.BED) continue;
        sh.push(x, z, 0.9 + ((h >>> 16) & 255) / 255 * 0.6, 0.5 + ((h >>> 24) & 255) / 255 * 0.4, (h % 628) / 100);
      }
    }
    yield;
    if (sh.length) {
      const n = sh.length / 5;
      const im = new THREE.InstancedMesh(shrubGeo(), M.shrub, n);
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), s = new THREE.Vector3();
      for (let k = 0; k < n; k++) {
        q.setFromAxisAngle(up, sh[k * 5 + 4]);
        im.setMatrixAt(k, m4.compose(p.set(sh[k * 5], 0.02, sh[k * 5 + 1]), q, s.set(sh[k * 5 + 2], sh[k * 5 + 3], sh[k * 5 + 2])));
      }
      im.receiveShadow = true;
      im.matrixAutoUpdate = false;
      im.computeBoundingSphere();
      group.add(im);
      this.shrubs.set(b, im);
    }

    yield;
    // furniture
    const acc = { obj: new Acc(), glow: new Acc(), net: new Acc(), boards: new Map<THREE.Material, Acc>() };
    furnish(items, acc);
    if (!acc.obj.empty) group.add(acc.obj.mesh(M.obj, true));
    if (!acc.glow.empty) group.add(acc.glow.mesh(M.glow));
    if (!acc.net.empty) group.add(acc.net.mesh(M.net));
    for (const [m, a] of acc.boards) group.add(a.mesh(m));

    yield;
    // park trees: x, z (dm from the block's corner), species | scale step << 4
    const tb = b64bytes(b.t);
    const trees: ModelInst[] = [];
    for (let k = 0; k + 4 < tb.length + 0; k += 5) {
      const x = b.x0 + (tb[k] | (tb[k + 1] << 8)) / 10, z = b.z0 + (tb[k + 2] | (tb[k + 3] << 8)) / 10;
      if ((wet && overStream(this.d.game, [x, z])[0]) || laidElsewhere(x, z)) continue;
      const sp = tb[k + 4] & 15, sc = 0.72 + (tb[k + 4] >> 4) * 0.03;
      trees.push(...ModelLayer.fromFlat([MODEL.tree + Math.min(8, sp), x, 0, z, hash2(x * 10, z * 10) / 683565275, sc, sc, sc]));
    }
    if (trees.length) this.d.models.set(`park${b.bi},${b.bj}`, trees);

    yield;
    // the woods
    b.forest = forestTrees(b.bi, b.bj, at);
    yield;
    this.forestDirty = true;

    // solids, once: furniture, fences, trunks
    if (!b.solid) {
      const s: number[] = [];
      for (let k = 0; k + 5 < items.length; k += 6) solidOf(items.slice(k, k + 6), s);
      for (const t of trees) s.push(t.x, t.z, 0, 0.2, 0.2, 3);
      for (let k = 0; k < b.forest.length; k += 4) s.push(b.forest[k], b.forest[k + 1], 0, 0.2, 0.2, 3);
      if (s.length) this.d.game.add_obstacles(new Float32Array(s));
      this.solids += s.length / 6;
      b.solid = true;
    }

    // shown once its programs are ready (cached after the first blocks, so this is quick)
    if (this.d.compile) {
      this.d.compile(group).catch(() => undefined).then(() => {
        if (b.group === group) this.d.scene.add(group);
      });
    } else this.d.scene.add(group);
    b.group = group;
    b.tris = 0;
    group.traverse((o) => {
      const g = (o as THREE.Mesh).geometry;
      if (!g) return;
      const n = (g.index ? g.index.count : g.attributes.position.count) / 3;
      b.tris += (o as THREE.InstancedMesh).isInstancedMesh ? n * (o as THREE.InstancedMesh).count : n;
    });
    this.built++;
    this.maxMs = Math.max(this.maxMs, this.lastMs);
  }

  /** The woods of every built block in two instanced meshes (bare oaks, pines). */
  private rebuildForest() {
    this.forestDirty = false;
    for (const m of this.forest) {
      this.d.scene.remove(m);
      m.dispose();
    }
    this.forest = [];
    const lists: number[][] = [[], []];
    for (const b of this.blocks) {
      if (!b.group || !b.forest) continue;
      for (let k = 0; k < b.forest.length; k += 4) lists[b.forest[k + 2]].push(b.forest[k], b.forest[k + 1], b.forest[k + 3]);
    }
    lists.forEach((l, pine) => {
      if (!l.length) return;
      const im = woods(l, pine);
      im.name = pine ? 'park-pines' : 'park-oaks';
      this.forest.push(im);
      // the cards' programs (instanced, alpha-tested) once, before the first woods are shown
      if (this.d.compile && !this.forestWarm[pine]) {
        this.d.compile(im).catch(() => undefined).then(() => {
          this.forestWarm[pine] = true;
          if (this.forest.includes(im)) this.d.scene.add(im);
        });
      } else this.d.scene.add(im);
    });
  }
  private forestWarm = [false, false];

  /** Debug (window.__kta.parks). */
  stats() {
    const built = this.blocks.filter((b) => b.group);
    return {
      blocks: this.blocks.length,
      built: built.length,
      everBuilt: this.built,
      lastBuildMs: +this.lastMs.toFixed(1),
      maxBuildMs: +this.maxMs.toFixed(1),
      tris: built.reduce((t, b) => t + b.tris, 0),
      meshes: built.reduce((t, b) => t + (b.group?.children.length ?? 0), 0),
      forestTrees: this.forest.reduce((t, m) => t + m.count, 0),
      solids: this.solids,
    };
  }

  /** Items of a kind (name as in `I`, e.g. 'PLAY') nearest (x, z), for tests and photos. */
  find(kind: keyof typeof I, x = 0, z = 0, n = 5) {
    const out: { x: number; z: number; yaw: number; d: number }[] = [];
    for (const b of this.blocks)
      for (let k = 0; k + 5 < b.o.length; k += 6) if (b.o[k] === I[kind]) out.push({ x: b.o[k + 1], z: b.o[k + 2], yaw: b.o[k + 3], d: Math.round(Math.hypot(b.o[k + 1] - x, b.o[k + 2] - z)) });
    return out.sort((a, b) => a.d - b.d).slice(0, n);
  }
}
