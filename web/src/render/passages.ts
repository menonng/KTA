// The insides of the streets that run through buildings (kta_core::passage). The core meshes the
// storeys over the street with their building; here is what one sees driving or walking under
// them: the soffit with its panel joints and light fittings, the stone-and-tile walls along the
// building's parts, the fascia with the height limit over each mouth, striped guards on the
// corners, and the posts that carry a wide span between two carriageways. All of it stands level
// on the building's pad; only the lamps' pools lie on the street and bend with it.
//
// Four surfaces with textures of their own (painted when first uploaded), one mesh per surface
// and 512 m of map. Off: ?nopassages. Debug: __kta.passages.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Game } from '../wasm/kta_wasm.js';
import type { Climb, Surface } from '../play/climb';
import { lazyCanvasTexture } from './bmtex';
import { rng } from './intex';
import { dropAfterUpload, splitByCell } from './lean';
import { padGeometry, terrainOn, terrainT } from './terrain';
import { markSurface } from './viewcull';

type G = CanvasRenderingContext2D;
type V3 = [number, number, number];

const WALL = 0, MOUTH = 1;
/** Side of a post (kta_core::passage::POST). */
const POST = 0.6;
/** How far the street may rise over the pad inside (kta_core::passage::SINK): off the height signs. */
const SINK = 0.4;
/** Metres of wall in its texture, across and down from the soffit. */
const WALL_W = 4, WALL_H = 4.8;
/** Metres of soffit in its texture. */
const SOF = 4.8;

interface Passage {
  pts: [number, number][];
  kind: number[];
  posts: [number, number][];
  h: number;
  /** The soffit over the pad (under the street's clearance where the building stands high on a hill). */
  clear: number;
  pad: number;
  flat: Float32Array;
  x0: number; z0: number; x1: number; z1: number;
}

// ---- textures ----------------------------------------------------------------------------------

function grime(g: G, r: () => number, w: number, h: number, n: number, col: string, a: number, rad: number) {
  for (let i = 0; i < n; i++) {
    const x = r() * w, y = r() * h, R = rad * (0.4 + r());
    const gr = g.createRadialGradient(x, y, 0, x, y, R);
    gr.addColorStop(0, col);
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.globalAlpha = a * r();
    g.fillStyle = gr;
    g.fillRect(x - R, y - R, 2 * R, 2 * R);
  }
  g.globalAlpha = 1;
}

/** Painted aluminium ceiling panels 0.6 x 1.2 m, exhaust-darkened, a sprinkler and a vent among them. */
function soffitTex(g: G) {
  const r = rng(6107), n = 512, p = n / 8;
  g.fillStyle = '#b9b7ae';
  g.fillRect(0, 0, n, n);
  for (let i = 0; i < 8; i++)
    for (let j = 0; j < 4; j++) {
      const k = Math.round(178 + r() * 16);
      g.fillStyle = `rgb(${k},${k - 2},${k - 10})`;
      g.fillRect(i * p + 1.5, j * p * 2 + 1.5, p - 3, p * 2 - 3);
      g.fillStyle = 'rgba(255,255,250,0.18)';
      g.fillRect(i * p + 2, j * p * 2 + 2, p - 4, 1.5);
    }
  g.fillStyle = '#55534d';
  for (let i = 0; i <= 8; i++) g.fillRect(i * p - 1, 0, 2, n);
  for (let j = 0; j <= 4; j++) g.fillRect(0, j * p * 2 - 1, n, 2);
  // a slotted vent
  g.fillStyle = '#6d6b64';
  g.fillRect(p * 5 + 8, p * 3 + 16, p - 16, p - 24);
  g.fillStyle = '#33322e';
  for (let k = 0; k < 6; k++) g.fillRect(p * 5 + 11, p * 3 + 19 + k * 6, p - 22, 2.5);
  // sprinkler heads
  for (const [x, y] of [[1.5, 1], [5.5, 6.9]]) {
    g.fillStyle = '#e4e2da';
    g.beginPath();
    g.arc(x * p, y * p, 6, 0, 7);
    g.fill();
    g.fillStyle = '#8c3a30';
    g.beginPath();
    g.arc(x * p, y * p, 2.4, 0, 7);
    g.fill();
  }
  grime(g, r, n, n, 26, '#2c2a25', 0.3, 80);
}

/** The side wall, from the soffit down: cream tile, a dark rail, a flamed granite dado scraped by cars. */
function wallTex(g: G) {
  const r = rng(6121), W = 512, H = 614, m = W / WALL_W;
  g.fillStyle = '#8f8a7e';
  g.fillRect(0, 0, W, H);
  // tiles 0.4 x 0.2 m in running bond, 0 to 3.0 m down
  const tw = 0.4 * m, th = 0.2 * m;
  for (let j = 0; j < 15; j++)
    for (let i = -1; i < 10; i++) {
      const k = (r() - 0.5) * 16;
      g.fillStyle = `rgb(${205 + k},${198 + k},${182 + k})`;
      g.fillRect(i * tw + (j % 2) * tw * 0.5 + 1, j * th + 1, tw - 2, th - 2);
    }
  // the rail, then the dado in slabs of 0.8 m
  const y0 = 3.0 * m;
  g.fillStyle = '#4c4f52';
  g.fillRect(0, y0 - 5, W, 9);
  g.fillStyle = 'rgba(255,255,255,0.25)';
  g.fillRect(0, y0 - 5, W, 2);
  for (let i = 0; i < 5; i++) {
    const k = r() * 14;
    g.fillStyle = `rgb(${128 + k},${124 + k},${120 + k})`;
    g.fillRect(i * 0.8 * m + 1, y0 + 5, 0.8 * m - 2, H - y0);
  }
  for (let i = 0; i < 5200; i++) {
    g.fillStyle = r() < 0.5 ? 'rgba(45,43,42,0.35)' : 'rgba(225,220,212,0.3)';
    g.fillRect(r() * W, y0 + 5 + r() * (H - y0), 1 + r() * 1.6, 1 + r() * 1.6);
  }
  // scrapes at bumper height, drips under the rail and from the soffit, splashed dirt at the foot
  for (let i = 0; i < 12; i++) {
    g.fillStyle = r() < 0.6 ? 'rgba(235,232,225,0.35)' : 'rgba(30,30,32,0.4)';
    g.fillRect(r() * W, y0 + (0.15 + r() * 0.4) * m, 20 + r() * 90, 1 + r() * 2);
  }
  for (let i = 0; i < 26; i++) {
    const x = r() * W, top = r() < 0.5 ? 0 : y0 + 4, h = 30 + r() * 110;
    const gr = g.createLinearGradient(0, top, 0, top + h);
    gr.addColorStop(0, 'rgba(48,44,36,0.3)');
    gr.addColorStop(1, 'rgba(48,44,36,0)');
    g.fillStyle = gr;
    g.fillRect(x, top, 1 + r() * 4, h);
  }
  const gr = g.createLinearGradient(0, H - 90, 0, H);
  gr.addColorStop(0, 'rgba(52,47,40,0)');
  gr.addColorStop(1, 'rgba(52,47,40,0.65)');
  g.fillStyle = gr;
  g.fillRect(0, H - 90, W, 90);
}

// The fittings' atlas, 512 x 512: fascia panels (top quarter, repeating across), height signs
// (4 x 4 of 64 px), striped guard, post concrete.
const AT = 512;
const LIMITS = Array.from({ length: 16 }, (_, i) => 2.8 + i * 0.1);
function fitTex(g: G) {
  const r = rng(6133);
  // fascia: brushed panels 1.2 m wide with a drip edge
  for (let i = 0; i < 4; i++) {
    const k = 96 + r() * 10;
    g.fillStyle = `rgb(${k},${k + 4},${k + 7})`;
    g.fillRect(i * 128, 0, 128, 128);
    g.fillStyle = '#34383b';
    g.fillRect(i * 128, 0, 2, 128);
  }
  for (let i = 0; i < 500; i++) {
    g.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '0,0,0'},0.05)`;
    g.fillRect(r() * AT, r() * 128, 30 + r() * 80, 1);
  }
  g.fillStyle = '#c9cdce';
  g.fillRect(0, 0, AT, 5);
  g.fillStyle = '#2b2e30';
  g.fillRect(0, 118, AT, 10);
  // signs: the red ring, the height between two wedges
  LIMITS.forEach((v, i) => {
    const x = (i % 4) * 64 + 32, y = 128 + (i >> 2) * 64 + 32;
    g.fillStyle = '#d9dcdc';
    g.fillRect(x - 32, y - 32, 64, 64);
    g.fillStyle = '#c0202c';
    g.beginPath();
    g.arc(x, y, 30, 0, 7);
    g.fill();
    g.fillStyle = '#f4f3ee';
    g.beginPath();
    g.arc(x, y, 23, 0, 7);
    g.fill();
    g.fillStyle = '#17191b';
    g.font = 'bold 19px "Pretendard", "Malgun Gothic", "Noto Sans KR", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(`${v.toFixed(1)}m`, x, y + 1);
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(x - 6, y + s * 20);
      g.lineTo(x + 6, y + s * 20);
      g.lineTo(x, y + s * 12);
      g.fill();
    }
  });
  // guard: yellow and black at a slant (x 256..320, y 128..384)
  g.save();
  g.beginPath();
  g.rect(256, 128, 64, 256);
  g.clip();
  g.fillStyle = '#e0ac1c';
  g.fillRect(256, 128, 64, 256);
  g.fillStyle = '#1d1d1e';
  for (let y = 60; y < 420; y += 64) {
    g.beginPath();
    g.moveTo(256, y + 64);
    g.lineTo(320, y);
    g.lineTo(320, y + 32);
    g.lineTo(256, y + 96);
    g.fill();
  }
  for (let i = 0; i < 40; i++) {
    g.fillStyle = 'rgba(120,112,98,0.35)';
    g.fillRect(256 + r() * 64, 128 + r() * 256, 1 + r() * 14, 1 + r() * 2);
  }
  g.restore();
  // post: board-marked concrete, painted pale (x 320..448, y 128..512)
  g.fillStyle = '#b3b0a6';
  g.fillRect(320, 128, 192, 384);
  for (let y = 128; y < 512; y += 24) {
    g.fillStyle = `rgba(70,68,62,${0.08 + r() * 0.12})`;
    g.fillRect(320, y, 192, 1.5);
  }
  for (let i = 0; i < 1400; i++) {
    g.fillStyle = r() < 0.5 ? 'rgba(240,238,228,0.1)' : 'rgba(50,48,44,0.12)';
    g.fillRect(320 + r() * 190, 128 + r() * 384, 1 + r() * 3, 1 + r() * 3);
  }
}

/** A lamp's face: a steel tray with two tubes behind a ribbed cover. */
function lampTex(g: G) {
  g.fillStyle = '#9b9d9c';
  g.fillRect(0, 0, 256, 64);
  g.fillStyle = '#efeee2';
  g.fillRect(8, 8, 240, 48);
  g.fillStyle = '#fffdf2';
  g.fillRect(8, 15, 240, 12);
  g.fillRect(8, 37, 240, 12);
  g.fillStyle = 'rgba(120,120,110,0.28)';
  for (let x = 12; x < 248; x += 6) g.fillRect(x, 8, 1.5, 48);
}

/** The pool a lamp throws on the street. */
function poolTex(g: G) {
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgb(150,146,130)');
  gr.addColorStop(0.45, 'rgb(74,72,64)');
  gr.addColorStop(1, 'rgb(0,0,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);
}

// ---- geometry ----------------------------------------------------------------------------------

class Buf {
  private pos: number[] = [];
  private nor: number[] = [];
  private uv: number[] = [];
  /** a, b, c, d counter-clockwise as seen from the side it faces. */
  quad(a: V3, b: V3, c: V3, d: V3, u0: number, v0: number, u1: number, v1: number) {
    const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    const n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
    const l = Math.hypot(n[0], n[1], n[2]) || 1;
    this.pos.push(...a, ...b, ...c, ...a, ...c, ...d);
    for (let i = 0; i < 6; i++) this.nor.push(n[0] / l, n[1] / l, n[2] / l);
    this.uv.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1);
  }
  down(a: number[], b: number[], c: number[], y: number, uv: (p: number[]) => [number, number]) {
    const t = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0 ? [a, b, c] : [a, c, b];
    for (const p of t) {
      this.pos.push(p[0], y, p[1]);
      this.nor.push(0, -1, 0);
      this.uv.push(...uv(p));
    }
  }
  take(pad: number | null) {
    if (!this.pos.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    if (pad !== null && terrainOn()) padGeometry(g, pad);
    return g;
  }
}

const inside = (p: Passage, x: number, z: number) => {
  let c = false;
  for (let i = 0, j = p.pts.length - 1; i < p.pts.length; j = i++) {
    const [ax, az] = p.pts[i], [bx, bz] = p.pts[j];
    if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) c = !c;
  }
  return c;
};

const at = (x0: number, y0: number, x1: number, y1: number): [number, number, number, number] => [x0 / AT, 1 - y1 / AT, x1 / AT, 1 - y0 / AT];

export class Passages {
  readonly list: Passage[] = [];
  readonly group = new THREE.Group();
  /** Lamps hung (for the debug list). */
  lamps = 0;
  private lit: THREE.MeshStandardMaterial;
  private rooms: THREE.MeshStandardMaterial[];
  private pool: THREE.MeshBasicMaterial;
  private night = -1;

  constructor(game: Game, scene: THREE.Scene, climb: Climb) {
    const d = game.passages();
    for (let o = 0; o < d.length; ) {
      const n = d[o], np = d[o + 1];
      const p: Passage = { pts: [], kind: [], posts: [], h: d[o + 2], clear: d[o + 3], pad: d[o + 4], flat: new Float32Array(n * 2), x0: Infinity, z0: Infinity, x1: -Infinity, z1: -Infinity };
      o += 6;
      for (let i = 0; i < n; i++, o += 3) {
        const x = d[o], z = d[o + 1];
        p.pts.push([x, z]);
        p.kind.push(d[o + 2]);
        p.flat.set([x, z], i * 2);
        p.x0 = Math.min(p.x0, x);
        p.x1 = Math.max(p.x1, x);
        p.z0 = Math.min(p.z0, z);
        p.z1 = Math.max(p.z1, z);
      }
      for (let i = 0; i < np; i++, o += 2) p.posts.push([d[o], d[o + 1]]);
      this.list.push(p);
    }
    const tile = (t: THREE.Texture, v: boolean) => ((t.wrapS = THREE.RepeatWrapping), v && (t.wrapT = THREE.RepeatWrapping), t);
    const mk = (map: THREE.Texture, roughness: number, glow: number) => new THREE.MeshStandardMaterial({ map, roughness, metalness: 0.02, emissive: new THREE.Color(0xffffff), emissiveMap: map, emissiveIntensity: glow });
    const soffit = mk(tile(lazyCanvasTexture(512, 512, soffitTex), true), 0.85, 0.1);
    const wall = mk(tile(lazyCanvasTexture(512, 614, wallTex), false), 0.6, 0.1);
    const fit = mk(lazyCanvasTexture(AT, AT, fitTex), 0.6, 0.05);
    this.lit = mk(lazyCanvasTexture(256, 64, lampTex), 0.4, 0.8);
    this.rooms = [soffit, wall];
    this.pool = new THREE.MeshBasicMaterial({ map: lazyCanvasTexture(128, 128, poolTex), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
    const by: [THREE.Material, THREE.BufferGeometry[]][] = [[soffit, []], [wall, []], [fit, []], [this.lit, []], [this.pool, []]];
    const boxes: number[] = [];
    for (const p of this.list) this.build(p, by.map((b) => b[1]), boxes);
    this.group.name = 'surface:passages';
    markSurface(this.group);
    for (const [mat, geos] of by) {
      if (!geos.length) continue;
      for (const g of splitByCell(mergeGeometries(geos)!)) {
        const m = new THREE.Mesh(g, mat);
        m.matrixAutoUpdate = false;
        m.receiveShadow = mat !== this.pool && mat !== this.lit;
        m.castShadow = mat === fit;
        if (mat === this.pool) m.renderOrder = 3;
        g.computeBoundingSphere();
        dropAfterUpload(g);
        this.group.add(m);
      }
    }
    this.group.matrixAutoUpdate = false;
    scene.add(this.group);
    if (boxes.length) game.add_obstacles(new Float32Array(boxes));
    // The roof over the street is stood on like the rest of the building's.
    const tops: Surface[] = this.list.map((p) => ({ kind: 'roof', top: p.h, pts: p.flat, x0: p.x0, z0: p.z0, x1: p.x1, z1: p.z1, tag: -1, ...(terrainOn() ? { pad: p.pad } : {}) }));
    climb.providers.push((x, z) => tops.filter((s) => x > s.x0 - 12 && x < s.x1 + 12 && z > s.z0 - 12 && z < s.z1 + 12));
    this.update(0);
  }

  private build(p: Passage, out: THREE.BufferGeometry[][], boxes: number[]) {
    const [sof, wal, fit, lit, pool] = [new Buf(), new Buf(), new Buf(), new Buf(), new Buf()];
    const n = p.pts.length, y = p.clear;
    let area = 0;
    for (let i = 0; i < n; i++) area += p.pts[i][0] * p.pts[(i + 1) % n][1] - p.pts[(i + 1) % n][0] * p.pts[i][1];
    const sg = area > 0 ? 1 : -1;
    // The way through: along the longest wall.
    let ax = [1, 0], best = 0;
    for (let i = 0; i < n; i++) {
      const [a, b] = [p.pts[i], p.pts[(i + 1) % n]], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (p.kind[i] !== MOUTH && l > best) (best = l), (ax = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]);
    }
    const along = (q: number[]) => q[0] * ax[0] + q[1] * ax[1], across = (q: number[]) => -q[0] * ax[1] + q[1] * ax[0];
    for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(p.pts.map(([x, z]) => new THREE.Vector2(x, z)), []))
      sof.down(p.pts[i], p.pts[j], p.pts[k], y + 0.01, (q) => [across(q) / SOF, along(q) / SOF]);
    let u = 0;
    for (let i = 0; i < n; i++) {
      const a = p.pts[i], b = p.pts[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (l < 0.05) continue;
      const t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], out2 = [sg * t[1], -sg * t[0]];
      // a quad on this edge, `off` metres outside it, facing out (s = 1) or in (s = -1)
      const face = (buf: Buf, s0: number, s1: number, y0: number, y1: number, off: number, s: number, uv: [number, number, number, number]) => {
        const P = (k: number, h: number): V3 => [a[0] + t[0] * k + out2[0] * off, h, a[1] + t[1] * k + out2[1] * off];
        const flip = sg * s > 0;
        const [e, f] = flip ? [s1, s0] : [s0, s1];
        buf.quad(P(e, y0), P(f, y0), P(f, y1), P(e, y1), uv[0], uv[1], uv[2], uv[3]);
      };
      if (p.kind[i] === WALL) {
        // down to the lowest ground along it
        let low = 0;
        if (terrainOn()) for (let s = 0; s <= 8; s++) low = Math.min(low, terrainT(a[0] + (t[0] * l * s) / 8, a[1] + (t[1] * l * s) / 8) - p.pad);
        low -= 0.3;
        face(wal, 0, l, low, y, -0.05, -1, [u / WALL_W, 1 - (y - low) / WALL_H, (u + l) / WALL_W, 1]);
        // guards where the wall meets a mouth
        const [prev, next] = [p.kind[(i + n - 1) % n], p.kind[(i + 1) % n]];
        const g0 = terrainOn() ? Math.max(low, terrainT(a[0], a[1]) - p.pad) : 0, g1 = terrainOn() ? Math.max(low, terrainT(b[0], b[1]) - p.pad) : 0;
        const G = at(258, 130, 318, 382);
        if (prev !== WALL && l > 0.6) face(fit, 0, 0.18, g0 + 0.1, g0 + 1.3, -0.075, -1, G);
        if (next !== WALL && l > 0.6) face(fit, l - 0.18, l, g1 + 0.1, g1 + 1.3, -0.075, -1, G);
        u += l;
        continue;
      }
      // The fascia over an open side: 0.5 m of metal panel, its under edge, and the height sign.
      for (let s = 0; s < l - 0.01; s += 4.8) {
        const e = Math.min(l, s + 4.8), k = (e - s) / 4.8, F = at(1, 1, 1 + 510 * k, 127);
        face(fit, s, e, y - 0.02, y + 0.5, 0.07, 1, F);
        const P = (m: number, off: number, h: number): V3 => [a[0] + t[0] * m + out2[0] * off, h, a[1] + t[1] * m + out2[1] * off];
        const q: V3[] = [P(s, -0.03, y - 0.02), P(e, -0.03, y - 0.02), P(e, 0.07, y - 0.02), P(s, 0.07, y - 0.02)];
        const top: V3[] = [P(s, 0, y + 0.5), P(s, 0.07, y + 0.5), P(e, 0.07, y + 0.5), P(e, 0, y + 0.5)];
        if (sg < 0) q.reverse(), top.reverse();
        fit.quad(q[0], q[1], q[2], q[3], 0.01, 1 - 126 / AT, 0.9, 1 - 120 / AT);
        fit.quad(top[0], top[1], top[2], top[3], 0.01, 1 - 4 / AT, 0.9, 1 - 1 / AT);
      }
      if (p.kind[i] === MOUTH && l > 2) {
        const limit = y - SINK - 0.1;
        let k = 0;
        LIMITS.forEach((v, j) => v <= limit + 1e-3 && (k = j));
        const sx = (k % 4) * 64, sy = 128 + (k >> 2) * 64;
        // (over the right-hand lane as one drives in)
        const c = l > 9 ? (sg > 0 ? l * 0.3 : l * 0.7) : l / 2;
        face(fit, c - 0.3, c + 0.3, y - 0.05, y + 0.55, 0.1, 1, at(sx + 1, sy + 1, sx + 63, sy + 63));
      }
    }
    // Posts, a guard round each foot.
    for (const [x, z] of p.posts) {
      const g = terrainOn() ? terrainT(x, z) - p.pad : 0;
      const h = POST / 2;
      const ring = (r: number, y0: number, y1: number, uv: [number, number, number, number]) => {
        const c = [[-r, -r], [r, -r], [r, r], [-r, r]].map(([s, q]) => [x + s * ax[0] - q * ax[1], z + s * ax[1] + q * ax[0]]);
        for (let i = 0; i < 4; i++) {
          const [a, b] = [c[(i + 1) % 4], c[i]];
          fit.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], ...uv);
        }
      };
      ring(h, g - 0.3, y + 0.05, at(322, 130, 446, 510));
      ring(h + 0.02, g + 0.1, g + 1.2, at(258, 130, 318, 382));
      boxes.push(x, z, Math.atan2(-ax[1], ax[0]), h, h, y);
    }
    // Lamps along the way, one row (two over a wide street), clear of the mouths.
    let t0 = Infinity, t1 = -Infinity;
    for (const q of p.pts) (t0 = Math.min(t0, along(q))), (t1 = Math.max(t1, along(q)));
    const m = Math.max(1, Math.round((t1 - t0) / 5));
    for (let i = 0; i < m; i++) {
      const s = t0 + ((i + 0.5) * (t1 - t0)) / m;
      const cut: number[] = [];
      for (let k = 0; k < n; k++) {
        const a = p.pts[k], b = p.pts[(k + 1) % n], da = along(a) - s, db = along(b) - s;
        if (da > 0 !== db > 0) cut.push(across(a) + ((across(b) - across(a)) * da) / (da - db));
      }
      cut.sort((a, b) => a - b);
      for (let k = 0; k + 1 < cut.length; k += 2) {
        const w = cut[k + 1] - cut[k];
        if (w < 1.2) continue;
        for (const c of w > 9 ? [0.27, 0.73] : [0.5]) {
          const o = cut[k] + w * c;
          const P = (l: number, q: number, h: number): V3 => [ax[0] * (s + l) - ax[1] * (o + q), h, ax[1] * (s + l) + ax[0] * (o + q)];
          const L = 0.62, W = 0.14, h = y - 0.07;
          lit.quad(P(-L, -W, h), P(L, -W, h), P(L, W, h), P(-L, W, h), 0, 0, 1, 1);
          const cs: [number, number][] = [[-L, -W], [L, -W], [L, W], [-L, W]];
          for (let e = 0; e < 4; e++) {
            const [a, b] = [cs[(e + 1) % 4], cs[e]];
            lit.quad(P(a[0], a[1], y + 0.01), P(b[0], b[1], y + 0.01), P(b[0], b[1], h), P(a[0], a[1], h), 0.01, 0.94, 0.9, 0.99);
          }
          const R = 3.4, Q = Math.min(3, w * (w > 9 ? 0.25 : 0.5));
          pool.quad(P(-R, Q, 0.05), P(R, Q, 0.05), P(R, -Q, 0.05), P(-R, -Q, 0.05), 0, 0, 1, 1);
          this.lamps++;
        }
      }
    }
    [sof, wal, fit, lit].forEach((b, i) => {
      const g = b.take(p.pad);
      if (g) out[i].push(g);
    });
    const g = pool.take(null);
    if (g) out[4].push(g);
  }

  /** Lamps and their light by the hour (0 day .. 1 night): they burn all day, as such lamps do. */
  update(night: number) {
    if (night === this.night) return;
    this.night = night;
    for (const m of this.rooms) m.emissiveIntensity = 0.1 + 0.08 * night;
    this.lit.emissiveIntensity = 0.8 + 0.9 * night;
    this.pool.color.setScalar(0.22 + 0.5 * night);
  }

  /** Keep the camera under the soffit while what it looks at is under it (or beside it on the street). */
  cameraCeil(cam: THREE.Vector3, target: THREE.Vector3) {
    for (const p of this.list) {
      if (cam.x < p.x0 || cam.x > p.x1 || cam.z < p.z0 || cam.z > p.z1 || !inside(p, cam.x, cam.z)) continue;
      const top = p.clear - 0.3 + (terrainOn() ? p.pad - terrainT(cam.x, cam.z) : 0);
      if (cam.y > top && target.y < top + 0.5) cam.y = top;
      return;
    }
  }

  stats() {
    return { passages: this.list.length, posts: this.list.reduce((a, p) => a + p.posts.length, 0), lamps: this.lamps, meshes: this.group.children.length };
  }
}
