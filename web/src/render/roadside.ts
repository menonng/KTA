// Roadside barriers along expressways, their ramps and raised roads (kta_core::roadside, decided
// per road side by `kta-datatool --patch-roads`): where a road has no pavement it gets
//
//   guardrail  W-beam steel rail on posts every 2 m (가드레일, galvanised)
//   barrier    precast concrete safety barrier, New Jersey profile 0.81 m (콘크리트 방호벽)
//   noise      the barrier with a 4 m noise screen on H posts by housing (방음벽): steel louvre
//              panels below, clear acrylic above
//
// Built after the first frames from the core's lines (x, y, z per point: y is the road surface,
// a deck's parapet stands on it); every part has a procedural texture of its own, drawn when
// this is built, so nothing is downloaded and the first screen compiles nothing new. The core
// already holds the same lines as solid boxes (contact BARRIER). Grouped in 400 m cells, each a
// LOD that drops out past 700 m.
import * as THREE from 'three';
import { snowTop } from './topsnow';

type Game = { roadside(): Float32Array };

const CELL = 400;
const FAR = 700;

export function canvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return { c, g: c.getContext('2d')! };
}

export function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

export function tex(c: HTMLCanvasElement) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

/** Speckle: n small dots of random grey around `base` (alpha a). */
export function speckle(g: CanvasRenderingContext2D, w: number, h: number, n: number, r: () => number, lo: number, hi: number, a: number) {
  for (let i = 0; i < n; i++) {
    const v = Math.round(lo + (hi - lo) * r());
    g.fillStyle = `rgba(${v},${v},${v},${a})`;
    g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2);
  }
}

/** Precast concrete barrier, 4 m along (u) by its full section (v up): segment joint, grime at
 *  the foot, tyre scuffs low on the road face, rain streaks from the top. */
export function barrierTexture() {
  const W = 256, H = 128;
  const { c, g } = canvas(W, H);
  const r = rng(71);
  g.fillStyle = '#b4b0a6';
  g.fillRect(0, 0, W, H);
  speckle(g, W, H, 2600, r, 140, 205, 0.35);
  // rain streaks down from the top
  for (let i = 0; i < 40; i++) {
    const x = r() * W, l = 20 + r() * 70;
    const gr = g.createLinearGradient(0, 0, 0, l);
    gr.addColorStop(0, 'rgba(70,68,62,0.22)');
    gr.addColorStop(1, 'rgba(70,68,62,0)');
    g.fillStyle = gr;
    g.fillRect(x, 0, 1 + r() * 3, l);
  }
  // grime and road dust at the foot (canvas y grows down: the foot is at the bottom)
  const foot = g.createLinearGradient(0, H, 0, H * 0.55);
  foot.addColorStop(0, 'rgba(52,48,42,0.75)');
  foot.addColorStop(1, 'rgba(52,48,42,0)');
  g.fillStyle = foot;
  g.fillRect(0, 0, W, H);
  // tyre scuffs
  for (let i = 0; i < 6; i++) {
    g.strokeStyle = `rgba(25,25,25,${0.15 + r() * 0.25})`;
    g.lineWidth = 1 + r() * 2;
    const y = H * (0.72 + r() * 0.18), x = r() * W;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + 20 + r() * 60, y + (r() - 0.5) * 4);
    g.stroke();
  }
  // the joint between precast units, and a lighter chamfer line along the top
  g.fillStyle = 'rgba(40,38,34,0.8)';
  g.fillRect(0, 0, 2, H);
  g.fillStyle = 'rgba(230,228,220,0.35)';
  g.fillRect(0, 2, W, 3);
  return tex(c);
}

/** Galvanised W-beam, 4 m along: two ridges and the valley between them, splice bolts at the
 *  joint, dull zinc spangle, a little rust at the lower edge. */
function guardrailTexture() {
  const W = 256, H = 64;
  const { c, g } = canvas(W, H);
  const r = rng(29);
  // rows across the beam: light on the ridges, dark in the valley and the edges
  const prof = [0.55, 0.75, 0.95, 0.85, 0.55, 0.45, 0.6, 0.9, 0.95, 0.75, 0.5];
  for (let y = 0; y < H; y++) {
    const f = prof[Math.min(prof.length - 1, Math.floor((y / H) * prof.length))];
    const v = Math.round(90 + 110 * f);
    g.fillStyle = `rgb(${v},${v + 2},${v + 4})`;
    g.fillRect(0, y, W, 1);
  }
  speckle(g, W, H, 1400, r, 120, 220, 0.25);
  for (let i = 0; i < 30; i++) {
    g.fillStyle = `rgba(120,72,40,${0.1 + r() * 0.2})`;
    g.fillRect(r() * W, H - 3 - r() * 6, 2 + r() * 6, 1 + r() * 3);
  }
  // splice: overlap edge and eight bolts
  g.fillStyle = 'rgba(40,42,44,0.7)';
  g.fillRect(0, 0, 2, H);
  for (const by of [0.22, 0.4, 0.6, 0.78])
    for (const bx of [6, 14]) {
      g.fillStyle = '#4b4d4f';
      g.beginPath();
      g.arc(bx, by * H, 2.2, 0, Math.PI * 2);
      g.fill();
    }
  return tex(c);
}

/** Guardrail post and noise-wall H post: galvanised steel, darker, with weld seams and specks. */
function postTexture() {
  const W = 64, H = 128;
  const { c, g } = canvas(W, H);
  const r = rng(13);
  g.fillStyle = '#7d8083';
  g.fillRect(0, 0, W, H);
  speckle(g, W, H, 500, r, 90, 170, 0.35);
  g.fillStyle = 'rgba(30,30,30,0.35)';
  g.fillRect(W * 0.48, 0, 2, H);
  const foot = g.createLinearGradient(0, H, 0, H * 0.7);
  foot.addColorStop(0, 'rgba(60,50,40,0.6)');
  foot.addColorStop(1, 'rgba(60,50,40,0)');
  g.fillStyle = foot;
  g.fillRect(0, 0, W, H);
  return tex(c);
}

/** Noise screen panel, 2 m wide (u) by 3.2 m (v up): green-grey steel louvre panels in the lower
 *  third, clear acrylic above with a darker frame and pale reflections, bird-strike dots. */
function noiseTexture() {
  const W = 128, H = 256;
  const { c, g } = canvas(W, H);
  const r = rng(53);
  const split = H * 0.62; // canvas y of the acrylic / louvre line
  // acrylic (upper part of the panel, top of the canvas)
  const sky = g.createLinearGradient(0, 0, W, split);
  sky.addColorStop(0, '#8ea3a6');
  sky.addColorStop(0.5, '#a9bbbb');
  sky.addColorStop(1, '#7f9496');
  g.fillStyle = sky;
  g.fillRect(0, 0, W, split);
  g.strokeStyle = 'rgba(235,245,245,0.35)';
  g.lineWidth = 6;
  for (let i = 0; i < 3; i++) {
    const x = r() * W;
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x + 50, split);
    g.stroke();
  }
  g.fillStyle = 'rgba(40,52,52,0.35)';
  for (let y = 10; y < split; y += 14) for (let x = 6 + ((y / 14) % 2) * 7; x < W; x += 14) g.fillRect(x, y, 2, 2);
  // louvres (lower part)
  for (let y = split; y < H; y += 8) {
    g.fillStyle = '#5b6f60';
    g.fillRect(0, y, W, 5);
    g.fillStyle = '#40513f';
    g.fillRect(0, y + 5, W, 3);
  }
  speckle(g, W, H - split, 400, r, 60, 130, 0.25);
  // frame
  g.fillStyle = '#3f4a46';
  g.fillRect(0, 0, W, 4);
  g.fillRect(0, split - 3, W, 6);
  g.fillRect(0, 0, 4, H);
  g.fillRect(W - 4, 0, 4, H);
  return tex(c);
}

// ---------------------------------------------------------------------------------------------

export class Geo {
  pos: number[] = [];
  nrm: number[] = [];
  uv: number[] = [];
  idx: number[] = [];
  vert(x: number, y: number, z: number, nx: number, ny: number, nz: number, u: number, v: number) {
    this.pos.push(x, y, z);
    this.nrm.push(nx, ny, nz);
    this.uv.push(u, v);
    return this.pos.length / 3 - 1;
  }
  /** The quad a, b (across) and c, d (across, further on), wound to be seen from the side its normal
   *  points to (a line's sides are mirrored: the order of the points alone does not say). */
  quad(a: number, b: number, c: number, d: number) {
    const P = this.pos, N = this.nrm;
    let dot = 0;
    // (both halves: one of them may have no area)
    for (const [i, j, k] of [[a, b, c], [c, b, d]]) {
      const ux = P[j * 3] - P[i * 3], uy = P[j * 3 + 1] - P[i * 3 + 1], uz = P[j * 3 + 2] - P[i * 3 + 2];
      const vx = P[k * 3] - P[i * 3], vy = P[k * 3 + 1] - P[i * 3 + 1], vz = P[k * 3 + 2] - P[i * 3 + 2];
      dot += (uy * vz - uz * vy) * N[a * 3] + (uz * vx - ux * vz) * N[a * 3 + 1] + (ux * vy - uy * vx) * N[a * 3 + 2];
    }
    if (dot >= 0) this.idx.push(a, b, c, c, b, d);
    else this.idx.push(a, c, b, c, d, b);
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nrm, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.idx);
    g.computeBoundingSphere();
    return g;
  }
}

export type Line = { x: number[]; y: number[]; z: number[]; s: number[]; nx: number[]; nz: number[] };

/** A barrier line: points, metres along, outward normals (towards `side` of the road). */
export function lineOf(pts: number[], side: number): Line {
  const n = pts.length / 3;
  const L: Line = { x: [], y: [], z: [], s: [], nx: [], nz: [] };
  let s = 0;
  for (let i = 0; i < n; i++) {
    const x = pts[i * 3], y = pts[i * 3 + 1], z = pts[i * 3 + 2];
    if (i > 0) s += Math.hypot(x - L.x[i - 1], z - L.z[i - 1]);
    const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1);
    let tx = pts[b * 3] - pts[a * 3], tz = pts[b * 3 + 2] - pts[a * 3 + 2];
    const tl = Math.hypot(tx, tz) || 1;
    tx /= tl;
    tz /= tl;
    // the road's left normal is (tz, -tx); the barrier stands on `side` of it
    L.x.push(x);
    L.y.push(y);
    L.z.push(z);
    L.s.push(s);
    L.nx.push(tz * side);
    L.nz.push(-tx * side);
  }
  return L;
}

/** Sweep a closed or open section (o out from the line, y up) along a line. u: metres / uLen. */
export function sweep(G: Geo, L: Line, sec: [number, number][], closed: boolean, uLen: number, vLen: number) {
  const n = L.x.length, m = sec.length;
  const edges = closed ? m : m - 1;
  for (let e = 0; e < edges; e++) {
    const [o0, y0] = sec[e], [o1, y1] = sec[(e + 1) % m];
    // face normal in the section plane (outward for a counter-clockwise section)
    const dl = Math.hypot(o1 - o0, y1 - y0) || 1;
    const no = (y1 - y0) / dl, ny = -(o1 - o0) / dl;
    const v0 = y0 / vLen, v1 = y1 / vLen;
    let prev = -1;
    for (let i = 0; i < n; i++) {
      const nx = L.nx[i], nz = L.nz[i];
      const a = G.vert(L.x[i] + nx * o0, L.y[i] + y0, L.z[i] + nz * o0, nx * no, ny, nz * no, L.s[i] / uLen, v0);
      G.vert(L.x[i] + nx * o1, L.y[i] + y1, L.z[i] + nz * o1, nx * no, ny, nz * no, L.s[i] / uLen, v1);
      if (prev >= 0) G.quad(prev, prev + 1, a, a + 1);
      prev = a;
    }
  }
}

/** Points every `step` m along a line (for posts). */
export function along(L: Line, step: number, f: (x: number, y: number, z: number, nx: number, nz: number) => void) {
  const n = L.x.length;
  const total = L.s[n - 1];
  let i = 0;
  for (let s = step * 0.5; s < total; s += step) {
    while (i < n - 2 && L.s[i + 1] < s) i++;
    const t = (s - L.s[i]) / Math.max(1e-4, L.s[i + 1] - L.s[i]);
    f(L.x[i] + (L.x[i + 1] - L.x[i]) * t, L.y[i] + (L.y[i + 1] - L.y[i]) * t, L.z[i] + (L.z[i + 1] - L.z[i]) * t, L.nx[i], L.nz[i]);
  }
}

// New Jersey profile, road face toward -o (the road is on the other side of `side`).
export const JERSEY: [number, number][] = [[0.3, 0], [0.25, 0.08], [0.1, 0.33], [0.075, 0.81], [-0.075, 0.81], [-0.1, 0.33], [-0.25, 0.08], [-0.3, 0]];

export class Roadside {
  readonly group = new THREE.Group();
  stats = { lines: 0, km: 0, posts: 0, cells: 0 };

  build(game: Game, scene: THREE.Scene) {
    const data = game.roadside();
    if (!data.length) return;
    const mats = {
      barrier: snowTop(new THREE.MeshStandardMaterial({ map: barrierTexture(), roughness: 0.92 })),
      rail: snowTop(new THREE.MeshStandardMaterial({ map: guardrailTexture(), roughness: 0.45, metalness: 0.55 })),
      post: new THREE.MeshStandardMaterial({ map: postTexture(), roughness: 0.6, metalness: 0.4 }),
      noise: new THREE.MeshStandardMaterial({ map: noiseTexture(), roughness: 0.4, side: THREE.DoubleSide }),
    };
    type Cell = { barrier: Geo; rail: Geo; noise: Geo; posts: THREE.Matrix4[]; hposts: THREE.Matrix4[] };
    const cells = new Map<string, Cell>();
    const cellOf = (x: number, z: number) => {
      const k = `${Math.floor(x / CELL)},${Math.floor(z / CELL)}`;
      let c = cells.get(k);
      if (!c) cells.set(k, (c = { barrier: new Geo(), rail: new Geo(), noise: new Geo(), posts: [], hposts: [] }));
      return c;
    };
    const q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), sc = new THREE.Vector3();
    for (let i = 0; i < data.length; ) {
      const kind = data[i], side = data[i + 1], n = data[i + 2];
      const pts = Array.from(data.subarray(i + 3, i + 3 + n * 3));
      i += 3 + n * 3;
      const L = lineOf(pts, side);
      const mid = Math.floor(n / 2);
      const c = cellOf(L.x[mid], L.z[mid]);
      this.stats.lines++;
      this.stats.km += L.s[n - 1] / 1000;
      if (kind === 1) {
        // W-beam on the road side of the posts (the road is at -o), posts every 2 m
        sweep(c.rail, L, [[-0.12, 0.45], [-0.12, 0.76]], false, 4, 0.31);
        sweep(c.rail, L, [[-0.08, 0.76], [-0.08, 0.45]], false, 4, 0.31);
        along(L, 2, (x, y, z, nx, nz) => {
          q.setFromAxisAngle(up, Math.atan2(nx, nz));
          c.posts.push(new THREE.Matrix4().compose(v.set(x, y + 0.375, z), q, sc.set(0.15, 0.75, 0.12)));
          this.stats.posts++;
        });
      } else {
        sweep(c.barrier, L, JERSEY, false, 4, 0.81);
        if (kind === 3) {
          // screen on the barrier's top, H posts every 2 m
          sweep(c.noise, L, [[0, 0.81], [0, 4.0]], false, 2, 3.19);
          along(L, 2, (x, y, z, nx, nz) => {
            q.setFromAxisAngle(up, Math.atan2(nx, nz));
            c.hposts.push(new THREE.Matrix4().compose(v.set(x, y + 2.4, z), q, sc.set(0.2, 3.2, 0.2)));
          });
        }
      }
    }
    const box = new THREE.BoxGeometry(1, 1, 1);
    for (const [k, c] of cells) {
      const [cx, cz] = k.split(',').map(Number);
      const g = new THREE.Group();
      for (const [geo, mat] of [[c.barrier, mats.barrier], [c.rail, mats.rail], [c.noise, mats.noise]] as [Geo, THREE.Material][]) {
        if (geo.idx.length) g.add(new THREE.Mesh(geo.build(), mat));
      }
      for (const list of [c.posts, c.hposts]) {
        if (!list.length) continue;
        const im = new THREE.InstancedMesh(box, mats.post, list.length);
        list.forEach((m, j) => im.setMatrixAt(j, m));
        im.computeBoundingSphere();
        g.add(im);
      }
      const lod = new THREE.LOD();
      lod.position.set((cx + 0.5) * CELL, 0, (cz + 0.5) * CELL);
      g.position.set(-lod.position.x, 0, -lod.position.z);
      lod.addLevel(g, 0);
      lod.addLevel(new THREE.Object3D(), FAR);
      this.group.add(lod);
      this.stats.cells++;
    }
    this.group.name = 'roadside';
    scene.add(this.group);
  }
}
