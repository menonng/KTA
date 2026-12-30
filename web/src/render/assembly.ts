// The grounds of the National Assembly in 여의도: the wall with its gates, the walks between the
// lawns, hedges, the fountain's basin and pillar, the two guardian lions on their pedestals, the
// flagpoles and the lamps, from data/<region>.assembly.json (tools/world/assembly_geo.py: places
// from OpenStreetMap, ODbL). The buildings are landmark models (render/landmarks.ts), the lawns
// and woods render/parks.ts's. Measures are read off photographs (estimates); the sculptures of
// the fountain are left out and the lions are plain shapes: works of art are not copied.
import * as THREE from 'three';
import type { Game } from '../wasm/kta_wasm.js';
import { canvasTexture } from './bmtex';
import { dropAfterUpload } from './lean';
import { Bag, Buf, cutByGrid } from './palace';
import { lawnCanvas } from './parks';
import { vegGround } from './seasonveg';
import { snowTop } from './topsnow';
import { snowFloor } from './snowtracks';
import { drawFlags } from './uses';

const CELL = 150, BUILD = 620, DROP = 900, MS = 1.5;
type V3 = [number, number, number];
type P2 = [number, number];
type G = CanvasRenderingContext2D;
type Mat = 'granite' | 'lattice' | 'metal' | 'walk' | 'edge' | 'hedge' | 'water' | 'lion' | 'flag' | 'glass' | 'lawn' | 'kerb';
interface Doc {
  /** Centre and turn of the hall: the frame of the walks (x right, y back, as its model). */
  hall: [number, number, number];
  ring: P2[];
  fence: P2[][];
  /** x, z, along the wall, half width. */
  gates: [number, number, number, number, number][];
  fountain: [number, number, number];
  lawns: P2[][];
  lions: P2[];
  flags: P2[];
}
interface Deps { game: Game; scene: THREE.Scene; compile?: (o: THREE.Object3D) => Promise<unknown> }

const rng = (a: number) => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const wrap = (t: THREE.Texture) => {
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
};
const speck = (g: G, w: number, h: number, n: number, seed: number, dark: string, pale: string, a: number, s = 2) => {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    g.fillStyle = `rgba(${r() < 0.55 ? dark : pale},${r() * a})`;
    g.fillRect(r() * w, r() * h, 1 + r() * s, 1 + r() * s);
  }
};

/** Rough-faced granite in courses, 1.6 m a repeat (four courses). */
const graniteTex = () =>
  wrap(
    canvasTexture(512, 512, (g) => {
      const r = rng(7);
      g.fillStyle = '#7d776c';
      g.fillRect(0, 0, 512, 512);
      for (let j = 0; j < 4; j++)
        for (let i = -1; i < 3; i++) {
          const x = i * 256 + (j % 2) * 128 + 4, y = j * 128 + 4, k = 0.92 + r() * 0.12;
          g.fillStyle = `rgb(${190 * k},${182 * k},${168 * k})`;
          g.fillRect(x, y, 248, 120);
          // the broken face: pale upper chips, shaded lower ones
          const q = rng(j * 7 + ((i + 3) % 3 === 2 ? 1 : (i + 3) % 3) + 20);
          for (let n = 0; n < 34; n++) {
            const cx = x + 14 + q() * 216, cy = y + 12 + q() * 94, w = 10 + q() * 26, up = cy < y + 60;
            g.fillStyle = up ? `rgba(236,229,214,${0.12 + q() * 0.2})` : `rgba(74,66,54,${0.08 + q() * 0.16})`;
            g.beginPath();
            g.moveTo(cx - w, cy);
            g.lineTo(cx - w * 0.2, cy - 5 - q() * 9);
            g.lineTo(cx + w * 0.8, cy - q() * 5);
            g.lineTo(cx + w * 0.3, cy + 4 + q() * 8);
            g.fill();
          }
        }
      speck(g, 512, 512, 9000, 8, '52,46,38', '245,240,228', 0.22);
    }),
  );

/** One panel of the wall, 2.6 by 2 m: cream castings, a band of small stars over linked octagons. */
const latticeTex = () =>
  canvasTexture(512, 384, (g) => {
    g.clearRect(0, 0, 512, 384);
    const c = '#d9d0bb', d = '#9d947f';
    const bar = (x: number, y: number, w: number, h: number) => {
      g.fillStyle = d;
      g.fillRect(x, y, w, h);
      g.fillStyle = c;
      g.fillRect(x + 1, y, w - 3, h - 3);
    };
    const line = (pts: number[][], w: number) => {
      for (const [col, ww, o] of [[d, w + 3, 1.5], [c, w, 0]] as [string, number, number][]) {
        g.strokeStyle = col;
        g.lineWidth = ww;
        g.beginPath();
        pts.forEach(([x, y], i) => (i ? g.lineTo(x + o, y + o) : g.moveTo(x + o, y + o)));
        g.closePath();
        g.stroke();
      }
    };
    const oct = (x: number, y: number, s: number) => line(Array.from({ length: 8 }, (_, k) => [x + s * Math.cos((k + 0.5) * (Math.PI / 4)), y + s * Math.sin((k + 0.5) * (Math.PI / 4))]), 7);
    for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) {
      const x = 46 + i * 84, y = 152 + j * 80;
      oct(x, y, 38);
      line([[x - 14, y], [x, y - 14], [x + 14, y], [x, y + 14]], 6);
      bar(x - 40, y - 3, 26, 7);
      bar(x + 14, y - 3, 26, 7);
      bar(x - 3, y - 40, 7, 26);
      bar(x - 3, y + 14, 7, 26);
    }
    for (let i = 0; i < 14; i++) line([[20 + i * 36, 62], [38 + i * 36, 34], [56 + i * 36, 62], [38 + i * 36, 90]], 5);
    for (const y of [6, 96, 366]) bar(0, y, 512, 15);
    bar(0, 0, 14, 384);
    bar(498, 0, 14, 384);
  });

/** Painted metal, 1 m a repeat: brush marks and a little rust at the foot. */
const metalTex = () =>
  wrap(
    canvasTexture(128, 128, (g) => {
      g.fillStyle = '#c9c0ab';
      g.fillRect(0, 0, 128, 128);
      const r = rng(12);
      for (let i = 0; i < 260; i++) {
        g.fillStyle = `rgba(${r() < 0.5 ? '255,250,236' : '96,84,64'},${r() * 0.14})`;
        g.fillRect(r() * 128, r() * 128, 1, 5 + r() * 26);
      }
    }),
  );

/** The walks, 4 m a repeat: grey-green slabs with paler bands of small stones laid across. */
const walkTex = () =>
  wrap(
    canvasTexture(512, 512, (g) => {
      const r = rng(41);
      g.fillStyle = '#5d6058';
      g.fillRect(0, 0, 512, 512);
      for (let j = 0; j < 16; j++)
        for (let i = 0; i < 16; i++) {
          const u = i % 8, v = j % 8, pale = (u === 1 || u === 6 ? v > 0 && v < 7 : false) || ((v === 1 || v === 6) && u > 0 && u < 7) || (u > 2 && u < 5 && v > 2 && v < 5), k = 0.9 + r() * 0.18;
          g.fillStyle = pale ? `rgb(${172 * k},${168 * k},${156 * k})` : `rgb(${120 * k},${126 * k},${114 * k})`;
          g.fillRect(i * 32 + 1, j * 32 + 1, 30, 30);
        }
      speck(g, 512, 512, 6000, 42, '30,32,26', '230,230,216', 0.2);
    }),
  );

/** Reddish edge stones, 1 m a repeat. */
const edgeTex = () =>
  wrap(
    canvasTexture(128, 128, (g) => {
      const r = rng(47);
      g.fillStyle = '#4f3a34';
      g.fillRect(0, 0, 128, 128);
      for (let j = 0; j < 4; j++) for (let i = 0; i < 2; i++) {
        const k = 0.86 + r() * 0.24;
        g.fillStyle = `rgb(${134 * k},${86 * k},${76 * k})`;
        g.fillRect(i * 64 + 2, j * 32 + 2, 60, 28);
      }
      speck(g, 128, 128, 900, 48, '40,22,18', '220,190,176', 0.2, 1);
    }),
  );

/** Clipped evergreen (회양목·주목), 1.5 m a repeat. */
const hedgeTex = () =>
  wrap(
    canvasTexture(256, 256, (g) => {
      const r = rng(52);
      g.fillStyle = '#1f2a16';
      g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 5200; i++) {
        const k = i / 5200, a = r() * 6.28, x = r() * 256, y = r() * 256, l = 2 + r() * 4;
        g.fillStyle = `rgb(${40 + k * 62 + r() * 22},${54 + k * 66 + r() * 24},${24 + k * 30 + r() * 12})`;
        for (const o of [0, -256]) {
          g.beginPath();
          g.ellipse(x + o + (o ? 256 * +(x < 6) : 0), y, l, l * 0.45, a, 0, 6.28);
          g.fill();
        }
      }
    }),
  );

const waterTex = () =>
  wrap(
    canvasTexture(256, 256, (g) => {
      const r = rng(63);
      g.fillStyle = '#4d8fa0';
      g.fillRect(0, 0, 256, 256);
      g.fillStyle = 'rgba(20,50,64,0.35)';
      for (let i = 0; i < 8; i++) (g.fillRect(i * 32, 0, 1.5, 256), g.fillRect(0, i * 32, 256, 1.5));
      for (let i = 0; i < 300; i++) {
        g.strokeStyle = `rgba(214,238,240,${r() * 0.3})`;
        g.lineWidth = 1 + r() * 1.6;
        g.beginPath();
        g.ellipse(r() * 256, r() * 256, 6 + r() * 16, 2 + r() * 5, r(), 0, 2 + r() * 3);
        g.stroke();
      }
    }),
  );

/** Dressed pale granite with shallow cut curls (the lions' coats), 1 m a repeat. */
const lionTex = () =>
  wrap(
    canvasTexture(256, 256, (g) => {
      g.fillStyle = '#cfc5ae';
      g.fillRect(0, 0, 256, 256);
      for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) {
        const x = i * 51 + 25, y = j * 51 + 25;
        g.lineWidth = 3;
        for (const [o, c] of [[0, 'rgba(92,80,60,0.42)'], [1.6, 'rgba(255,250,236,0.5)']] as [number, string][]) {
          g.strokeStyle = c;
          g.beginPath();
          for (let a = 0; a < 8.6; a += 0.3) g.lineTo(x + o + Math.cos(a + i) * (19 - a * 2), y + o + Math.sin(a + i) * (19 - a * 2));
          g.stroke();
        }
      }
      speck(g, 256, 256, 3600, 71, '80,70,54', '250,246,234', 0.24);
    }),
  );

const glassTex = () =>
  canvasTexture(32, 64, (g) => {
    const q = g.createRadialGradient(16, 30, 2, 16, 32, 34);
    q.addColorStop(0, '#fffaf0');
    q.addColorStop(1, '#d9cba9');
    g.fillStyle = q;
    g.fillRect(0, 0, 32, 64);
  });

/** Left: the national flag; right: a plain blue house flag with a gold ring (not the real emblem). */
const flagTex = () =>
  canvasTexture(512, 340, (g) => {
    drawFlags(g);
    g.fillStyle = '#24458f';
    g.fillRect(256, 0, 256, 170);
    g.strokeStyle = '#d9b34c';
    g.lineWidth = 10;
    g.beginPath();
    g.arc(384, 85, 34, 0, 6.3);
    g.stroke();
    g.fillStyle = '#d9b34c';
    g.beginPath();
    g.arc(384, 85, 12, 0, 6.3);
    g.fill();
  });

class Mats {
  private m = new Map<Mat, THREE.MeshStandardMaterial>();
  private night = 0;
  get(k: Mat) {
    let m = this.m.get(k);
    if (!m) this.m.set(k, (m = this.make(k)));
    if (k === 'glass') m.emissiveIntensity = 0.12 + 2.2 * this.night;
    return m;
  }
  private make(k: Mat) {
    const pic = (map: THREE.Texture, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ map, roughness: 0.9, envMapIntensity: 0.5, vertexColors: true, ...o });
    // (under the park layer's lawns, which lie at 2 and 3)
    const off = (n: number) => ({ polygonOffset: true, polygonOffsetFactor: -n, polygonOffsetUnits: -n });
    switch (k) {
      case 'granite': return snowFloor(pic(graniteTex()));
      case 'lattice': return pic(latticeTex(), { alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.6 });
      case 'metal': return snowTop(pic(metalTex(), { roughness: 0.55 }));
      case 'walk': return snowFloor(pic(walkTex(), off(1)));
      case 'lawn': {
        // (laid over the park layer's, whose metre-wide cells leave stepped edges)
        const t = pic(wrap(canvasTexture(256, 256, lawnCanvas)), { roughness: 1, ...off(4) });
        t.color.setRGB(0.84, 0.88, 0.96);
        vegGround(t, 0.8, 0.2);
        return t;
      }
      case 'kerb': return snowTop(pic(lionTex(), off(8))); // (over the lawn and edge stones beside it)
      case 'edge': return snowFloor(pic(edgeTex(), off(4)));
      case 'hedge': return snowTop(pic(hedgeTex(), { roughness: 1 }));
      case 'water': return pic(waterTex(), { roughness: 0.1, envMapIntensity: 1.1 });
      case 'lion': return snowTop(pic(lionTex()));
      case 'flag': return pic(flagTex(), { side: THREE.DoubleSide });
      case 'glass': {
        const t = glassTex();
        return pic(t, { emissiveMap: t, emissive: new THREE.Color(0xffd79a), roughness: 0.3 });
      }
    }
  }
  setNight(n: number) {
    this.night = n;
    if (this.m.has('glass')) this.get('glass');
  }
}

type B = Bag<Mat>;

/** A smooth lump: half sizes r about c, turned `yaw` and tipped `tilt` about the cross axis. */
function lump(b: B, m: Mat, c: V3, r: V3, tilt = 0, n = 12, tile = 1.1) {
  const ct = Math.cos(tilt), st = Math.sin(tilt), rows = Math.max(5, Math.round(n * 0.6));
  const at = (i: number, j: number): [V3, V3, number[]] => {
    const a = (i / n) * Math.PI * 2, e = (j / rows - 0.5) * Math.PI, d: V3 = [Math.cos(e) * Math.cos(a), Math.sin(e), -Math.cos(e) * Math.sin(a)];
    const q: V3 = [d[0] * r[0], d[1] * r[1], d[2] * r[2]], N: V3 = [d[0] / r[0], d[1] / r[1], d[2] / r[2]], l = Math.hypot(...N);
    const t = (v: V3): V3 => [v[0] * ct - v[1] * st, v[0] * st + v[1] * ct, v[2]];
    const p = t(q);
    return [[p[0] + c[0], p[1] + c[1], p[2] + c[2]], t([N[0] / l, N[1] / l, N[2] / l]), [(a * Math.max(r[0], r[2])) / tile, (e * r[1]) / tile]];
  };
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < n; i++) {
      const [A, a, ua] = at(i, j), [Q, q, uq] = at(i + 1, j), [C, c1, uc] = at(i + 1, j + 1), [D, d, ud] = at(i, j + 1);
      b.quad(m, A, Q, C, D, ua, uq, uc, ud, 1, [a, q, c1, d]);
    }
}

/** An n-sided drum about (x, z), radius r0 at y0 to r1 at y1; `cap`: closed on top. */
function drum(b: B, m: Mat, x: number, z: number, r0: number, r1: number, y0: number, y1: number, n: number, tile: number, cap: boolean, inner = false) {
  for (let i = 0; i < n; i++) {
    const [a, c] = [i, i + 1].map((k) => -((k + 0.5) / n) * Math.PI * 2), s = ((2 * Math.PI) / n) * r0;
    const p = (t: number, r: number, y: number): V3 => [x + Math.cos(t) * r, y, z + Math.sin(t) * r];
    const u0 = (i * s) / tile, u1 = ((i + 1) * s) / tile, v0 = y0 / tile, v1 = v0 + Math.hypot(y1 - y0, r1 - r0) / tile;
    if (inner) b.quad(m, p(c, r0, y0), p(a, r0, y0), p(a, r1, y1), p(c, r1, y1), [u1, v0], [u0, v0], [u0, v1], [u1, v1]);
    else b.quad(m, p(a, r0, y0), p(c, r0, y0), p(c, r1, y1), p(a, r1, y1), [u0, v0], [u1, v0], [u1, v1], [u0, v1]);
    if (cap) b.tri(m, [x, y1, z], p(a, r1, y1), p(c, r1, y1), [0, 0], [(Math.cos(a) * r1) / tile, (Math.sin(a) * r1) / tile], [(Math.cos(c) * r1) / tile, (Math.sin(c) * r1) / tile]);
  }
}

/** A guardian lion standing on its stepped pedestal, looking along +x. */
function lion(b: B) {
  // the pedestal: battered courses, a step, a waist and the slab
  const step = (y0: number, y1: number, a0: number, c0: number, a1: number, c1: number, m: Mat) => {
    const q = (a: number, c: number, y: number): V3[] => [[-a, y, c], [a, y, c], [a, y, -c], [-a, y, -c]], L = q(a0, c0, y0), H = q(a1, c1, y1), t = 1.6;
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4, w = (i % 2 ? c0 : a0) * 2;
      b.quad(m, L[i], L[j], H[j], H[i], [0, y0 / t], [w / t, y0 / t], [w / t, y1 / t], [0, y1 / t]);
    }
    b.quad(m, L[3], L[2], L[1], L[0], [0, 0], [(2 * a0) / t, 0], [(2 * a0) / t, (2 * c0) / t], [0, (2 * c0) / t], 0.8); // (its underside, where it overhangs)
    b.quad(m, H[0], H[1], H[2], H[3], [0, 0], [(2 * a1) / t, 0], [(2 * a1) / t, (2 * c1) / t], [0, (2 * c1) / t]);
  };
  step(-0.3, 2, 2.4, 1.7, 2.2, 1.5, 'granite');
  step(2, 2.45, 1.95, 1.28, 1.85, 1.18, 'granite');
  step(2.45, 2.85, 1.6, 0.98, 1.6, 0.98, 'lion');
  step(2.85, 3.25, 1.95, 1.25, 1.95, 1.25, 'lion');
  const y = 3.25;
  lump(b, 'lion', [-0.25, y + 1.05, 0], [1.2, 0.52, 0.5], 0.06, 16);
  lump(b, 'lion', [0.7, y + 1.2, 0], [0.62, 0.68, 0.52], 0.5, 14);
  lump(b, 'lion', [-1.05, y + 1, 0], [0.55, 0.56, 0.52], 0, 14);
  for (const s of [-1, 1]) {
    lump(b, 'lion', [0.88, y + 0.5, s * 0.3], [0.21, 0.58, 0.2], -0.08, 10);
    lump(b, 'lion', [1.02, y + 0.13, s * 0.3], [0.32, 0.15, 0.23], 0, 10);
    lump(b, 'lion', [-1.12, y + 0.62, s * 0.3], [0.32, 0.46, 0.22], 0.2, 10);
    lump(b, 'lion', [-1.02, y + 0.13, s * 0.3], [0.34, 0.15, 0.23], 0, 10);
    lump(b, 'lion', [1.02, y + 2.28, s * 0.36], [0.12, 0.17, 0.08], 0, 8); // ears
    lump(b, 'lion', [1.4, y + 2.12, s * 0.19], [0.09, 0.1, 0.11], 0, 8); // eyes
  }
  lump(b, 'lion', [1.02, y + 1.95, 0], [0.45, 0.46, 0.43], 0, 14); // head
  lump(b, 'lion', [1.36, y + 1.8, 0], [0.24, 0.2, 0.33], 0, 12); // muzzle
  lump(b, 'lion', [1.34, y + 1.58, 0], [0.2, 0.1, 0.27], 0, 10); // jaw
  lump(b, 'lion', [-1.62, y + 1.15, 0], [0.16, 0.42, 0.18], 0.25, 10); // tail
}

export class AssemblyGrounds {
  readonly group = new THREE.Group();
  readonly mats = new Mats();
  stats = { tris: 0, maxMs: 0, meshes: 0 };
  private box: [number, number, number, number];
  private job: Generator<void> | null = null;
  private built = false;
  private night = -1;

  constructor(readonly doc: Doc, private d: Deps) {
    this.group.name = 'surface:assembly';
    d.scene.add(this.group);
    const xs = doc.ring.map((p) => p[0]), zs = doc.ring.map((p) => p[1]);
    this.box = [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)];
    this.solids();
  }

  static async load(region: string, d: Deps) {
    const doc = await fetch(`data/${region}.assembly.json`).then((r) => (r.ok ? (r.json() as Promise<Doc>) : null)).catch(() => null);
    return doc && new AssemblyGrounds(doc, d);
  }

  /** The hall's own metres (x right, y back) to the map. */
  private at = (x: number, y: number): P2 => {
    const [X, Z, a] = this.doc.hall, c = Math.cos(a), s = Math.sin(a);
    return [X + x * c - y * s, Z - x * s - y * c];
  };

  /** Hedges (x0, x1, y0, y1 in the hall's frame): the strip between the walks, and along them. */
  private hedges: [number, number, number, number][] = [
    [-2.9, 2.5, -302, -250], [-2.9, 2.5, -196, -145],
    [-10.4, -8.7, -296, -250], [8.7, 10.4, -296, -250], [-10.4, -8.7, -196, -150], [8.7, 10.4, -196, -150],
  ];

  private solids() {
    const o: number[] = [];
    const wall = (a: P2, b: P2, half: number, h: number) => o.push((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.atan2(-(b[1] - a[1]), b[0] - a[0]), Math.hypot(b[0] - a[0], b[1] - a[1]) / 2, half, h);
    for (const f of this.doc.fence) for (let i = 0; i + 1 < f.length; i++) wall(f[i], f[i + 1], 0.2, 2.4);
    for (const g of this.doc.gates) for (const [x, z] of this.piers(g)) o.push(x, z, Math.atan2(-g[3], g[2]), 0.85, 0.8, 3.2);
    const yaw = this.doc.hall[2];
    for (const [x0, x1, y0, y1] of this.hedges) o.push(...this.at((x0 + x1) / 2, (y0 + y1) / 2), yaw, (x1 - x0) / 2, (y1 - y0) / 2, 0.75);
    const [fx, fz, r] = this.doc.fountain;
    for (let k = 0; k < 16; k++) {
      const a = ((k + 0.5) / 16) * Math.PI * 2;
      o.push(fx + Math.cos(a) * (r - 0.3), fz + Math.sin(a) * (r - 0.3), Math.atan2(-Math.cos(a), -Math.sin(a)), r * Math.tan(Math.PI / 16), 0.3, 0.55);
    }
    o.push(fx, fz, 0, 2.6, 2.6, 9);
    this.doc.lions.forEach((p, i) => o.push(...p, this.lionYaw(i), 2.4, 1.7, 5.5));
    for (const p of this.doc.flags) o.push(...p, 0, 0.12, 0.12, 15);
    this.d.game.add_obstacles(new Float32Array(o));
  }

  /** The two piers of a gate, on the ends of its opening. */
  private piers([x, z, ux, uz, h]: Doc['gates'][number]): P2[] {
    return [-1, 1].map((s) => [x + ux * (h + 0.6) * s, z + uz * (h + 0.6) * s]);
  }

  /** They face each other across the walk, turned a little to whoever comes in. */
  private lionYaw(i: number) {
    const [a, b] = [this.doc.lions[i], this.doc.lions[1 - i]], f = this.at(0, -330), dx = b[0] - a[0], dz = b[1] - a[1], ex = f[0] - a[0], ez = f[1] - a[1], l = Math.hypot(dx, dz), m = Math.hypot(ex, ez);
    return Math.atan2(-(dz / l + (0.4 * ez) / m), dx / l + (0.4 * ex) / m);
  }

  private *build(): Generator<void> {
    const cells = new Map<string, B>();
    const cell = (x: number, z: number) => {
      const k = `${Math.floor(x / CELL)},${Math.floor(z / CELL)}`;
      let b = cells.get(k);
      if (!b) cells.set(k, (b = new Bag<Mat>()));
      return b;
    };
    // ---- the wall: a low granite foot, cream panels between metal posts, a granite pier now and then
    let run = 0;
    for (const f of this.doc.fence)
      for (let i = 0; i + 1 < f.length; i++) {
        const [a, c] = [f[i], f[i + 1]], L = Math.hypot(c[0] - a[0], c[1] - a[1]);
        if (L < 0.05) continue;
        const ux = (c[0] - a[0]) / L, uz = (c[1] - a[1]) / L, n = Math.max(1, Math.round(L / 2.6)), w = L / n;
        for (let k = 0; k < n; k++) {
          const s = (k + 0.5) * w, x = a[0] + ux * s, z = a[1] + uz * s, b = cell(x, z);
          b.frame(x, z, ux, uz, null);
          b.box('granite', 0, 0, w / 2 + 0.02, 0.17, -0.4, 0.42, 1.6);
          b.quad('lattice', [-w / 2, 0.42, 0], [w / 2, 0.42, 0], [w / 2, 2.2, 0], [-w / 2, 2.2, 0], [0, 0], [w / 2.6, 0], [w / 2.6, 1], [0, 1]);
          if (w > 1 && run++ % 10 === 0) this.pier(b, -w / 2, 0, 0.42, 0.42, 2.45, false);
          else b.box('metal', -w / 2, 0, 0.05, 0.05, 0.4, 2.26, 1);
        }
        if (i % 8 === 7) yield;
      }
    for (const g of this.doc.gates) {
      const [x, z, ux, uz, h] = g, b = cell(x, z);
      b.frame(x, z, ux, uz, null);
      for (const s of [-1, 1]) this.pier(b, s * (h + 0.6), 0, 0.85, 0.8, 3, true);
      // the leaf, rolled back along the inside of the wall
      const side = this.inside(x - uz * 3, z + ux * 3) ? 1 : -1, x0 = h + 1.6, x1 = x0 + 2 * h, zl = side * 0.95;
      const m = Math.max(2, Math.round((2 * h) / 2.6));
      for (let k = 0; k < m; k++) {
        const p = x0 + ((x1 - x0) * k) / m, q = x0 + ((x1 - x0) * (k + 1)) / m;
        b.quad('lattice', [p, 0.15, zl], [q, 0.15, zl], [q, 2, zl], [p, 2, zl], [0, 0], [1, 0], [1, 1], [0, 1]);
      }
      for (const y of [0.08, 1.98]) b.box('metal', (x0 + x1) / 2, zl, h, 0.05, y, y + 0.09, 1);
      yield;
    }
    // ---- the walks between the lawns, the cross walk and the ring round the fountain (under the lawns)
    const [fx, fz, fr] = this.doc.fountain;
    const rect = (x0: number, x1: number, y0: number, y1: number): P2[] => [this.at(x0, y0), this.at(x1, y0), this.at(x1, y1), this.at(x0, y1)];
    const flat = (m: Mat, ring: P2[], y: number, tile: number) => {
      const V = ring.map(([x, z]) => new THREE.Vector2(x, z));
      if (THREE.ShapeUtils.isClockWise(V)) V.reverse();
      const [X, Z, t] = this.doc.hall, c = Math.cos(t), s = Math.sin(t);
      for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(V, []))
        for (const p of cutByGrid([V[i], V[k], V[j]].map((q) => [q.x, q.y]))) {
          const mid = p[0], b = cell(mid[0], mid[1]);
          let f = b.b.get(m);
          if (!f) b.b.set(m, (f = new Buf()));
          for (let n = 1; n + 1 < p.length; n++)
            for (const q of [p[0], p[n], p[n + 1]]) {
              f.p.push(q[0], y, q[1]);
              f.n.push(0, 1, 0);
              const dx = q[0] - X, dz = q[1] - Z;
              f.t.push((dx * c - dz * s) / tile, (dx * s + dz * c) / tile);
              f.c.push(1, 1, 1);
              f.pad.push(0, 0);
            }
        }
    };
    flat('walk', rect(-8.4, 8.4, -312, -131), 0.055, 4);
    yield;
    flat('walk', rect(-96, 96, -226, -219), 0.055, 4);
    flat('walk', Array.from({ length: 24 }, (_, k) => [fx + 21 * Math.cos((k / 24) * 6.2832), fz + 21 * Math.sin((k / 24) * 6.2832)] as P2), 0.055, 4);
    yield;
    for (const x of [-8.2, -3.6, 3.2, 8.2]) for (const [y0, y1] of [[-312, -244], [-201, -132]]) flat('edge', rect(x - 0.22, x + 0.22, y0, y1), 0.075, 1);
    yield;
    // ---- the lawns by their true edges, a pale kerb round each
    for (const ring of this.doc.lawns) {
      flat('lawn', ring, 0.07, 3);
      ring.forEach((a, i) => {
        const c = ring[(i + 1) % ring.length], L = Math.hypot(c[0] - a[0], c[1] - a[1]), n = Math.max(1, Math.ceil(L / 4));
        if (L < 0.1) return;
        const ux = (c[0] - a[0]) / L, uz = (c[1] - a[1]) / L;
        for (let k = 0; k < n; k++) {
          const s = ((k + 0.5) * L) / n, x = a[0] + ux * s, z = a[1] + uz * s, b = cell(x, z);
          b.frame(x, z, ux, uz, null);
          b.box('kerb', 0, 0, L / n / 2, 0.09, -0.15, 0.15, 1);
        }
      });
      yield;
    }
    // ---- hedges: rounded, in short lengths that follow the land
    const yaw = this.doc.hall[2];
    for (const [x0, x1, y0, y1] of this.hedges) {
      const n = Math.round((y1 - y0) / 3), w = (x1 - x0) / 2, prof: P2[] = [[-w, 0], [-w * 0.98, 0.42], [-w * 0.72, 0.68], [0, 0.76], [w * 0.72, 0.68], [w * 0.98, 0.42], [w, 0]];
      for (let k = 0; k < n; k++) {
        const [x, z] = this.at((x0 + x1) / 2, y0 + ((k + 0.5) * (y1 - y0)) / n), b = cell(x, z), h = ((y1 - y0) / n / 2) * 1.01;
        b.frame(x, z, Math.cos(yaw), -Math.sin(yaw), null);
        for (let i = 0; i + 1 < prof.length; i++) {
          const [p, q] = [prof[i], prof[i + 1]];
          b.quad('hedge', [p[0], p[1], -h], [p[0], p[1], h], [q[0], q[1], h], [q[0], q[1], -h], [k * 2, i * 0.4], [k * 2 + (2 * h) / 1.5, i * 0.4], [k * 2 + (2 * h) / 1.5, i * 0.4 + 0.4], [k * 2, i * 0.4 + 0.4]);
        }
        for (const s of [-1, 1]) for (let i = 1; i + 2 < prof.length; i++) {
          const f = (q: P2): V3 => [q[0], q[1], s * h], t = (q: P2) => [q[0] / 1.5, q[1] / 1.5], T = s > 0 ? [prof[0], prof[i + 1], prof[i]] : [prof[0], prof[i], prof[i + 1]];
          b.tri('hedge', f(T[0]), f(T[1]), f(T[2]), t(T[0]), t(T[1]), t(T[2]));
        }
      }
      yield;
    }
    // ---- the fountain: basin, inner tier, the pillar with its flared head (its sculptures left out)
    {
      const b = cell(fx, fz);
      b.frame(fx, fz, 1, 0, null);
      drum(b, 'granite', 0, 0, fr, fr, -0.3, 0.55, 24, 1.6, false);
      drum(b, 'granite', 0, 0, fr - 0.6, fr - 0.6, 0, 0.55, 24, 1.6, false, true);
      drum(b, 'granite', 0, 0, fr, fr - 0.6, 0.55, 0.551, 24, 1.6, false);
      drum(b, 'water', 0, 0, fr - 0.6, fr - 0.6, 0.36, 0.361, 24, 3, true);
      drum(b, 'lion', 0, 0, 4.2, 4, 0, 0.8, 16, 1.6, true);
      drum(b, 'lion', 0, 0, 2.1, 1.65, 0.8, 1.5, 8, 1.6, true);
      drum(b, 'lion', 0, 0, 1.45, 1.3, 1.5, 6.6, 8, 1.6, false);
      drum(b, 'lion', 0, 0, 1.3, 2.55, 6.6, 7.6, 8, 1.6, false);
      drum(b, 'lion', 0, 0, 2.55, 2.55, 7.6, 8.2, 8, 1.6, true);
      yield;
    }
    this.doc.lions.forEach((p, i) => {
      const a = this.lionYaw(i), b = cell(...p);
      b.frame(p[0], p[1], Math.cos(a), -Math.sin(a), null);
      lion(b);
    });
    yield;
    // ---- flagpoles: 15 m, the cloth in a light wind
    this.doc.flags.forEach(([x, z], k) => {
      const b = cell(x, z);
      b.frame(x, z, Math.cos(yaw), -Math.sin(yaw), null);
      drum(b, 'granite', 0, 0, 0.7, 0.6, -0.2, 0.45, 8, 1.6, true);
      drum(b, 'metal', 0, 0, 0.1, 0.05, 0.4, 15, 8, 1, true);
      lump(b, 'metal', [0, 15.05, 0], [0.12, 0.12, 0.12], 0, 8);
      const N = 12, at = (i: number, t: number): V3 => {
        const u = i / N;
        return [0.08 + 3.3 * u, 14.8 - 2.4 * t - 0.5 * u * u, 0.32 * Math.sin(u * 7 + t) * u];
      };
      for (let i = 0; i < N; i++) {
        const u = (k * 0.5) + (i / N) * 0.5, v = u + 0.5 / N;
        b.quad('flag', at(i, 1), at(i + 1, 1), at(i + 1, 0), at(i, 0), [u, 0.5], [v, 0.5], [v, 1], [u, 1]);
      }
    });
    // ---- lamps along the walks: a post with a pair of globes
    for (let y = -300; y <= -140; y += 20) {
      if (y > -246 && y < -199) continue;
      for (const s of [-1, 1]) {
        const [x, z] = this.at(s * 11.2, y), b = cell(x, z);
        b.frame(x, z, Math.cos(yaw), -Math.sin(yaw), null);
        drum(b, 'metal', 0, 0, 0.17, 0.12, 0, 0.5, 8, 1, true);
        drum(b, 'metal', 0, 0, 0.06, 0.05, 0.5, 3.3, 8, 1, true);
        b.box('metal', 0, 0, 0.42, 0.03, 3.1, 3.16, 1);
        for (const q of [-1, 1]) lump(b, 'glass', [q * 0.42, 3.36, 0], [0.2, 0.2, 0.2], 0, 10, 4);
      }
    }
    yield;
    const all = new THREE.Group();
    for (const [k, c] of cells) {
      const g = new THREE.Group();
      g.name = `assembly:${k}`;
      for (const [m, b] of c.b) {
        g.add(this.mesh(m, b));
        yield;
      }
      all.add(g);
    }
    const add = () => {
      for (const g of [...all.children]) this.group.add(g);
      this.group.traverse((o) => (o as THREE.Mesh).isMesh && dropAfterUpload((o as THREE.Mesh).geometry));
    };
    if (this.d.compile) void this.d.compile(all).catch(() => undefined).then(add);
    else add();
  }

  private pier(b: B, x: number, z: number, hx: number, hz: number, h: number, lamp: boolean) {
    b.box('granite', x, z, hx, hz, -0.4, h - 0.3, 1.6);
    b.box('granite', x, z, hx + 0.12, hz + 0.12, h - 0.3, h, 1.6, 1.12);
    const X = hx + 0.12, Z = hz + 0.12, y = h - 0.3;
    b.quad('granite', [x - X, y, z - Z], [x + X, y, z - Z], [x + X, y, z + Z], [x - X, y, z + Z], [0, 0], [X, 0], [X, Z], [0, Z], 0.8);
    if (!lamp) return;
    for (const s of [-1, 1]) {
      const zl = z + s * (hz + 0.2);
      b.box('metal', x, z + s * (hz + 0.08), 0.03, 0.12, 2.02, 2.08, 1, 0.25);
      b.box('glass', x, zl, 0.11, 0.11, 1.62, 1.96, 0.5, 1, null);
      b.box('metal', x, zl, 0.15, 0.15, 1.96, 2.03, 1, 0.25);
      b.box('metal', x, zl, 0.13, 0.13, 1.56, 1.62, 1, 0.25);
    }
  }

  /** The lawns, the way between them and the drives before the hall: nobody leaves a bike there. */
  forecourt(x: number, z: number) {
    const [X, Z, t] = this.doc.hall, c = Math.cos(t), s = Math.sin(t), u = (x - X) * c - (z - Z) * s, v = -((x - X) * s + (z - Z) * c);
    return Math.abs(u) < 100 && v > -325 && v < -62;
  }

  private inside(x: number, z: number) {
    const r = this.doc.ring;
    let c = false;
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > z !== r[j][1] > z && x < ((r[j][0] - r[i][0]) * (z - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) c = !c;
    return c;
  }

  private mesh(m: Mat, b: Buf) {
    const g = new THREE.BufferGeometry();
    for (const [n, a, s] of [['position', b.p, 3], ['normal', b.n, 3], ['uv', b.t, 2], ['color', b.c, 3], ['ktaPad', b.pad, 2]] as [string, number[], number][]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, s));
    g.computeBoundingSphere();
    const mesh = new THREE.Mesh(g, this.mats.get(m));
    mesh.castShadow = m !== 'walk' && m !== 'lawn' && m !== 'kerb' && m !== 'edge' && m !== 'water';
    mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false;
    this.stats.tris += b.p.length / 9;
    this.stats.meshes++;
    return mesh;
  }

  update(px: number, pz: number, night: number) {
    if (Math.abs(night - this.night) > 0.01) this.mats.setNight((this.night = night));
    const [x0, z0, x1, z1] = this.box, d = Math.hypot(Math.max(x0 - px, 0, px - x1), Math.max(z0 - pz, 0, pz - z1));
    this.group.visible = d < DROP;
    if (!this.built && d < BUILD) (this.built = true), (this.job = this.build());
    if (!this.job) return;
    const t0 = performance.now();
    while (this.job && performance.now() - t0 < MS) if (this.job.next().done) this.job = null;
    this.stats.maxMs = Math.max(this.stats.maxMs, performance.now() - t0);
  }

  /** All of it, now (debug, pictures). */
  buildNow() {
    this.update(...this.doc.lions[0], Math.max(0, this.night));
    while (this.job) if (this.job.next().done) this.job = null;
    return this.stats;
  }
}
